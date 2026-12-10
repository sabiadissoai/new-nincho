// Estilo "desenho 2D dentro do mundo 3D" (2,5D): bonecos de papel recortado com contorno preto,
// cabeça grande, olhos grandes, corpo de batata e perninhas de palito, sempre virados para a câmera.
// Também: mapa de papel (mapa2d) e cartaz de procurado (cartaz2d).
// Tudo é desenhado em <canvas> e colado em planos; nada de motor novo: são assets comuns (register + update(t)).

import * as THREE from 'three';
import { register, CATEGORIES } from './kit.js';

CATEGORIES.pessoas2d = 'Bonecos e papéis 2D (estilo desenho)';
const BRANCO = new THREE.Color('#ffffff');
function sorteio(seed) { let x = seed >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }

const DEG = Math.PI / 180;
const TINTA = '#1b1410';
const temDOM = typeof document !== 'undefined';

function novoCanvas(w, h) {
  if (!temDOM) return null;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
function texDe(canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
// plano desenhado; "piv" = ponto do plano (em fração, 0..1 a partir do canto inferior esquerdo) que fica na origem
// Silhueta recortada do desenho (grade de retângulos onde o canvas é opaco), guardada na mesma geometria depois do
// retângulo: o passe de sombra ambiente (material trocado) desenha só ela; os outros passes desenham só o retângulo.
// Sem isso o boneco some desse passe e a sombra do que está atrás "vaza" por cima dele (boneco parece transparente).
function aplicaSilhueta(m, canvas) {
  if (!canvas || !m.geometry) return;
  const w = canvas.width, h = canvas.height;
  let data;
  try { data = canvas.getContext('2d').getImageData(0, 0, w, h).data; } catch (e) { return; }
  const g0 = m.geometry;
  g0.computeBoundingBox();
  const bb = g0.boundingBox;
  const W = bb.max.x - bb.min.x, H = bb.max.y - bb.min.y;
  const cel = Math.max(3, Math.round(Math.max(w, h) / 80));
  const nx = Math.ceil(w / cel), ny = Math.ceil(h / cel);
  const pos = [bb.min.x, bb.min.y, 0, bb.max.x, bb.min.y, 0, bb.max.x, bb.max.y, 0, bb.min.x, bb.max.y, 0];
  const uv = [0, 0, 1, 0, 1, 1, 0, 1];
  const idx = [0, 1, 2, 0, 2, 3];
  const dentro = (cx, cy) => {
    let n = 0;
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) {
      const px = Math.min(w - 1, Math.floor(cx * cel + ((a + 0.5) * cel) / 3));
      const py = Math.min(h - 1, Math.floor(cy * cel + ((b + 0.5) * cel) / 3));
      if (data[(py * w + px) * 4 + 3] > 90) n++;
    }
    return n >= 5;
  };
  const ret = (x0, x1, cy) => {
    const u0 = (x0 * cel) / w, u1 = Math.min(w, x1 * cel) / w;
    const vT = 1 - (cy * cel) / h, vB = 1 - Math.min(h, (cy + 1) * cel) / h;
    const b = pos.length / 3;
    for (const [u, v] of [[u0, vB], [u1, vB], [u1, vT], [u0, vT]]) { pos.push(bb.min.x + u * W, bb.min.y + v * H, 0); uv.push(u, v); }
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  for (let cy = 0; cy < ny; cy++) {
    let x0 = -1;
    for (let cx = 0; cx <= nx; cx++) {
      const d = cx < nx && dentro(cx, cy);
      if (d && x0 < 0) x0 = cx;
      if (!d && x0 >= 0) { ret(x0, cx, cy); x0 = -1; }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  geo.setIndex(idx);
  geo.userData.silh = idx.length - 6;
  geo.setDrawRange(0, 6);
  g0.dispose();
  m.geometry = geo;
}
// escolhe o que desenhar em cada passe (retângulo com textura ou só a silhueta)
function passeCerto(scene, geometry) {
  if (!geometry) return false;
  if (scene && scene.isScene && scene.overrideMaterial) {
    if (geometry.userData.silh) geometry.setDrawRange(6, geometry.userData.silh);
    else geometry.setDrawRange(0, 0);
    return true;
  }
  geometry.setDrawRange(0, geometry.userData.silh ? 6 : Infinity);
  return false;
}

function plano(largM, altM, canvas, piv = [0.5, 0.5]) {
  const geo = new THREE.PlaneGeometry(largM, altM);
  geo.translate((0.5 - piv[0]) * largM, (0.5 - piv[1]) * altM, 0);
  const mat = new THREE.MeshBasicMaterial({ transparent: false, alphaTest: 0.35, side: THREE.DoubleSide });
  if (canvas) mat.map = texDe(canvas);
  else mat.color.set('#888888');
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  if (canvas) m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: 0.35 });
  if (canvas) aplicaSilhueta(m, canvas);
  return m;
}
const escurece = (hex, k) => {
  const c = new THREE.Color(hex);
  c.multiplyScalar(k);
  return `#${c.getHexString()}`;
};
function traco(g, w = 10) {
  g.strokeStyle = TINTA;
  g.lineWidth = w;
  g.lineJoin = 'round';
  g.lineCap = 'round';
}
// intervalo ativo em lista [[de, ate, ...extra]]
const ativo = (lista, t) => (lista || []).find((x) => t >= x[0] && t < x[1]);
const valorEm = (lista, t, padrao) => {
  let v = padrao;
  for (const [tt, val] of lista || []) if (t >= tt) v = val;
  return v;
};

// ---------- desenho da cabeça ----------
const CAB = { w: 512, h: 640, cx: 256, cy: 400, r: 186 };
function desenhaCabeca(cv, p, expr, bocaAberta, pisca) {
  const g = cv.getContext('2d');
  g.clearRect(0, 0, CAB.w, CAB.h);
  const { cx, cy, r } = CAB;
  // cabelo atrás
  if (p.cabelo === 'longo') {
    g.fillStyle = p.corCabelo; traco(g, 12);
    g.beginPath(); g.ellipse(cx, cy + 40, r * 1.08, r * 1.1, 0, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  // rosto (furioso = rosto vermelho)
  g.fillStyle = expr === 'furioso' ? '#d9473a' : p.pele; traco(g, 13);
  g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); g.stroke();
  // sombra de desenho (meia-lua escura à direita)
  g.save(); g.beginPath(); g.arc(cx, cy, r - 7, 0, Math.PI * 2); g.clip();
  g.fillStyle = escurece(p.pele, 0.84);
  g.beginPath(); g.arc(cx + r * 0.55, cy + r * 0.2, r * 0.95, 0, Math.PI * 2); g.arc(cx - r * 0.05, cy - r * 0.05, r * 1.02, 0, Math.PI * 2, true); g.fill('evenodd');
  g.restore();
  // bochechas
  if (expr === 'feliz' || expr === 'gritando' || expr === 'convencido' || p.bochecha) {
    g.fillStyle = 'rgba(230,90,80,0.35)';
    g.beginPath(); g.ellipse(cx - 118, cy + 62, 30, 18, 0, 0, Math.PI * 2); g.ellipse(cx + 118, cy + 62, 30, 18, 0, 0, Math.PI * 2); g.fill();
  }
  // cabelo da frente
  g.fillStyle = p.corCabelo; traco(g, 11);
  if (p.cabelo === 'curto' || p.cabelo === 'longo') {
    g.beginPath(); g.arc(cx, cy - 8, r + 4, Math.PI * 1.08, Math.PI * 1.92); g.quadraticCurveTo(cx + 40, cy - r * 0.55, cx - 20, cy - r * 0.62); g.quadraticCurveTo(cx - 90, cy - r * 0.5, cx - r * 0.99, cy - r * 0.28); g.closePath(); g.fill(); g.stroke();
  } else if (p.cabelo === 'cacheado') {
    for (let i = 0; i < 9; i++) { const a = Math.PI * (1.05 + i * 0.1); g.beginPath(); g.arc(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95, 34, 0, Math.PI * 2); g.fill(); g.stroke(); }
  } else if (p.cabelo === 'coque') {
    g.beginPath(); g.arc(cx, cy - r - 20, 46, 0, Math.PI * 2); g.fill(); g.stroke();
    g.beginPath(); g.arc(cx, cy - 8, r + 4, Math.PI * 1.1, Math.PI * 1.9); g.closePath(); g.fill(); g.stroke();
  } else if (p.cabelo === 'grisalho') {
    g.fillStyle = '#d9d9d9';
    for (const [dx, rot] of [[-1, 0.3], [1, -0.3]]) { g.beginPath(); g.ellipse(cx + dx * r * 0.92, cy - 20, 34, 60, rot, 0, Math.PI * 2); g.fill(); g.stroke(); } // um caminho por lado (senão o traço liga os dois e parece óculos)
  }
  // olhos
  const ex = 70;
  const ey = cy - 12;
  const er = expr === 'surpreso' || expr === 'medo' ? 58 : 50;
  const olhar = 9;
  for (const s of [-1, 1]) {
    const x = cx + s * ex;
    g.fillStyle = '#ffffff'; traco(g, 9);
    if (pisca || expr === 'rindo' || expr === 'convencido') {
      g.beginPath(); g.moveTo(x - 36, ey + 4); g.quadraticCurveTo(x, ey - (expr === 'rindo' ? 30 : -8), x + 36, ey + 4); g.stroke();
      continue;
    }
    if (expr === 'olhos_estrela') {
      g.beginPath(); g.ellipse(x, ey, er * 0.9, er, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#f2c94c'; traco(g, 6); estrela(g, x + 4, ey + 4, 34);
      continue;
    }
    if (expr === 'furioso') { traco(g, 11); g.beginPath(); g.moveTo(x - 34, ey + 4); g.lineTo(x + 34, ey + 4); g.stroke(); continue; }
    if (expr === 'gritando') { const d = -s; g.beginPath(); g.moveTo(x - d * 30, ey - 26); g.lineTo(x + d * 30, ey); g.lineTo(x - d * 30, ey + 26); g.stroke(); continue; }
    g.beginPath(); g.ellipse(x, ey, er * 0.9, er, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    const pr = expr === 'surpreso' || expr === 'medo' ? 12 : expr === 'bravo' ? 16 : 21;
    g.fillStyle = TINTA;
    g.beginPath(); g.arc(x + olhar, ey + 6, pr, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff';
    g.beginPath(); g.arc(x + olhar - pr * 0.35, ey + 6 - pr * 0.35, pr * 0.3, 0, Math.PI * 2); g.fill();
    if (expr === 'desconfiado' || expr === 'triste') { // pálpebra
      g.fillStyle = p.pele; traco(g, 9);
      g.beginPath(); g.ellipse(x, ey, er * 0.9 + 3, er + 3, 0, Math.PI, Math.PI * 2); g.lineTo(x + er, ey - (expr === 'triste' ? 6 : 2)); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(x - er * 0.9, ey); g.lineTo(x + er * 0.9, ey); g.stroke();
    }
  }
  // sobrancelhas
  traco(g, 14);
  const sob = { furioso: [0.6, 0.6], convencido: [0.1, 0.9], olhos_estrela: [0, 1.4], bravo: [0.5, 1], medo: [-0.45, 1], triste: [-0.5, 1], surpreso: [0, 1.5], gritando: [0.55, 1], desconfiado: [0.15, 1.1] }[expr] || [0, 1];
  for (const s of [-1, 1]) {
    const x = cx + s * ex;
    const y = ey - er - 22 * sob[1];
    const xi = x - s * 40; // ponta de dentro (perto do nariz)
    const xo = x + s * 40;
    g.beginPath(); g.moveTo(xi, y + sob[0] * 26); g.lineTo(xo, y - sob[0] * 26); g.stroke();
  }
  // óculos
  if (p.oculos) {
    traco(g, 10);
    for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey, er + 10, 0, Math.PI * 2); g.stroke(); }
    g.beginPath(); g.moveTo(cx - ex + er + 10, ey); g.lineTo(cx + ex - er - 10, ey); g.stroke();
  }
  // nariz
  traco(g, 9);
  g.beginPath(); g.arc(cx + 6, cy + 52, 15, -0.3, Math.PI * 0.9); g.stroke();
  // bigode / barba
  if (p.barba) {
    g.fillStyle = p.corCabelo; traco(g, 10);
    g.beginPath(); g.arc(cx, cy + 40, r * 0.95, Math.PI * 0.12, Math.PI * 0.88); g.quadraticCurveTo(cx, cy + 150, cx + r * 0.9, cy + 95); g.closePath(); g.fill(); g.stroke();
  }
  // boca
  const by = cy + 112;
  const abre = bocaAberta || expr === 'gritando' || expr === 'surpreso' || expr === 'furioso';
  traco(g, 10);
  if (abre) {
    const bw = expr === 'gritando' || expr === 'furioso' ? 74 : expr === 'surpreso' ? 26 : 42;
    const bh = expr === 'gritando' || expr === 'furioso' ? 56 : expr === 'surpreso' ? 30 : bocaAberta === 2 ? 34 : 22;
    g.fillStyle = '#5a1a1a';
    g.beginPath(); g.ellipse(cx, by, bw, bh, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#e0605a';
    g.beginPath(); g.ellipse(cx, by + bh * 0.45, bw * 0.55, bh * 0.4, 0, 0, Math.PI * 2); g.fill();
    if (expr === 'gritando' || expr === 'bravo' || expr === 'furioso') { g.fillStyle = '#ffffff'; g.fillRect(cx - bw * 0.7, by - bh + 6, bw * 1.4, bh * 0.35); }
  } else if (expr === 'feliz' || expr === 'rindo' || expr === 'olhos_estrela') {
    g.fillStyle = '#5a1a1a';
    g.beginPath(); g.moveTo(cx - 60, by - 14); g.quadraticCurveTo(cx, by + 70, cx + 60, by - 14); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(cx - 44, by - 12, 88, 14);
  } else if (expr === 'triste' || expr === 'medo') {
    g.beginPath();
    if (expr === 'medo') { g.moveTo(cx - 44, by + 6); for (let i = 1; i <= 6; i++) g.lineTo(cx - 44 + i * 14.6, by + (i % 2 ? -6 : 6)); }
    else { g.moveTo(cx - 40, by + 14); g.quadraticCurveTo(cx, by - 22, cx + 40, by + 14); }
    g.stroke();
  } else if (expr === 'bravo') {
    g.fillStyle = '#ffffff';
    g.beginPath(); g.rect(cx - 44, by - 10, 88, 24); g.fill(); g.stroke();
    g.beginPath(); for (let i = 1; i < 4; i++) { g.moveTo(cx - 44 + i * 22, by - 10); g.lineTo(cx - 44 + i * 22, by + 14); } g.stroke();
  } else if (expr === 'convencido') {
    g.beginPath(); g.moveTo(cx - 40, by - 4); g.quadraticCurveTo(cx + 10, by + 30, cx + 52, by - 16); g.stroke();
  } else if (expr === 'desconfiado') {
    g.beginPath(); g.moveTo(cx - 36, by + 6); g.lineTo(cx + 40, by - 6); g.stroke();
  } else {
    g.beginPath(); g.moveTo(cx - 34, by); g.quadraticCurveTo(cx, by + 14, cx + 34, by); g.stroke();
  }
  if (p.bigode) {
    g.fillStyle = p.corCabelo === '#d9d9d9' ? '#cfcfcf' : TINTA;
    g.beginPath(); g.moveTo(cx, by - 30); g.bezierCurveTo(cx - 40, by - 52, cx - 92, by - 34, cx - 96, by - 4); g.bezierCurveTo(cx - 60, by - 22, cx - 30, by - 12, cx, by - 22);
    g.bezierCurveTo(cx + 30, by - 12, cx + 60, by - 22, cx + 96, by - 4); g.bezierCurveTo(cx + 92, by - 34, cx + 40, by - 52, cx, by - 30); g.fill();
  }
  // chapéu (desenhado por cima da cabeça)
  desenhaChapeu(g, p, cx, cy, r);
}

function desenhaChapeu(g, p, cx, cy, r) {
  const c = p.corChapeu;
  g.fillStyle = c; traco(g, 12);
  const topo = cy - r;
  switch (p.chapeu) {
    case 'quepe': // boné militar
      g.beginPath(); g.moveTo(cx - r * 0.95, topo + r * 0.5); g.quadraticCurveTo(cx - r, topo - 50, cx, topo - 56); g.quadraticCurveTo(cx + r, topo - 50, cx + r * 0.95, topo + r * 0.5); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = escurece(c, 0.7);
      g.beginPath(); g.ellipse(cx + 10, topo + r * 0.5, r * 1.02, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      break;
    case 'couro': { // meia-lua de couro com estrelas
      g.beginPath(); g.ellipse(cx, topo + r * 0.42, r * 1.38, 44, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(cx - r * 1.2, topo + r * 0.38); g.quadraticCurveTo(cx, topo - r * 0.95, cx + r * 1.2, topo + r * 0.38); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#f2c94c'; traco(g, 5);
      for (let i = -2; i <= 2; i++) estrela(g, cx + i * 62, topo + r * 0.05 - (2 - Math.abs(i)) * 14, 20);
      break;
    }
    case 'cartola':
      g.beginPath(); g.rect(cx - r * 0.62, topo - r * 0.95, r * 1.24, r * 1.25); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(cx, topo + r * 0.32, r * 1.05, 26, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.fillStyle = '#a3202a'; g.fillRect(cx - r * 0.62 + 6, topo + r * 0.05, r * 1.24 - 12, 30);
      break;
    case 'coco': // chapéu-coco
      g.beginPath(); g.arc(cx, topo + r * 0.3, r * 0.82, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(cx, topo + r * 0.32, r * 1.08, 24, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      break;
    case 'palha':
      g.beginPath(); g.ellipse(cx, topo + r * 0.36, r * 1.45, 40, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.arc(cx, topo + r * 0.34, r * 0.7, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#7a3b2a'; g.fillRect(cx - r * 0.7 + 6, topo + r * 0.16, r * 1.4 - 12, 22);
      break;
    case 'capacete':
      g.beginPath(); g.arc(cx, topo + r * 0.45, r * 0.98, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(cx, topo + r * 0.45, r * 1.12, 22, 0, 0, Math.PI * 2); g.fill(); g.stroke();
      break;
    case 'boina':
      g.beginPath(); g.ellipse(cx - 18, topo + r * 0.18, r * 1.0, r * 0.42, -0.12, 0, Math.PI * 2); g.fill(); g.stroke();
      break;
    case 'coroa':
      g.fillStyle = '#f2c94c';
      g.beginPath(); g.moveTo(cx - r * 0.7, topo + r * 0.3); for (let i = 0; i <= 4; i++) { g.lineTo(cx - r * 0.7 + i * r * 0.35, topo - (i % 2 ? 10 : 70)); } g.lineTo(cx + r * 0.7, topo + r * 0.3); g.closePath(); g.fill(); g.stroke();
      break;
    default:
  }
}
function estrela(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fill(); g.stroke();
}

// ---------- corpo, braços, pernas ----------
function desenhaCorpo(p) {
  const cv = novoCanvas(320, 360);
  if (!cv) return null;
  const g = cv.getContext('2d');
  const cx = 160;
  const forma = () => { g.beginPath(); g.moveTo(cx - 80, 40); g.quadraticCurveTo(cx, 10, cx + 80, 40); g.quadraticCurveTo(cx + 140, 200, cx + 108, 300); g.quadraticCurveTo(cx, 345, cx - 108, 300); g.quadraticCurveTo(cx - 140, 200, cx - 80, 40); g.closePath(); };
  g.fillStyle = p.roupa; traco(g, 11); forma(); g.fill();
  g.save(); forma(); g.clip();
  g.fillStyle = escurece(p.roupa, 0.8);
  g.beginPath(); g.ellipse(cx + 120, 210, 90, 180, 0, 0, Math.PI * 2); g.fill();
  // parte de baixo (calça) na base
  g.fillStyle = p.calca; g.fillRect(0, 270, 320, 100);
  const det = p.detalhe;
  g.fillStyle = p.cor2; traco(g, 7);
  if (det === 'botoes') { for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(cx, 110 + i * 52, 9, 0, Math.PI * 2); g.fill(); g.stroke(); } }
  if (det === 'gravata') { g.beginPath(); g.moveTo(cx - 16, 40); g.lineTo(cx + 16, 40); g.lineTo(cx + 22, 200); g.lineTo(cx, 230); g.lineTo(cx - 22, 200); g.closePath(); g.fill(); g.stroke(); }
  if (det === 'cinto' || det === 'cartucheira') { g.fillRect(0, 238, 320, 30); g.strokeRect(-10, 238, 340, 30); g.fillStyle = '#f2c94c'; g.fillRect(cx - 18, 236, 36, 34); }
  if (det === 'cartucheira') { g.fillStyle = p.cor2; g.save(); g.translate(cx, 150); g.rotate(-0.75); g.fillRect(-190, -16, 380, 32); g.strokeRect(-190, -16, 380, 32); g.fillStyle = '#f2c94c'; for (let i = -8; i <= 8; i++) g.fillRect(i * 20 - 4, -12, 8, 24); g.restore(); }
  if (det === 'lenco') { g.fillStyle = p.cor2; g.beginPath(); g.moveTo(cx - 80, 38); g.quadraticCurveTo(cx, 80, cx + 80, 38); g.lineTo(cx + 30, 130); g.lineTo(cx, 110); g.closePath(); g.fill(); g.stroke(); }
  if (det === 'avental') { g.fillStyle = p.cor2; g.fillRect(cx - 70, 120, 140, 180); g.strokeRect(cx - 70, 120, 140, 180); }
  if (det === 'colete') { g.fillStyle = p.cor2; g.fillRect(0, 40, 90, 300); g.fillRect(230, 40, 90, 300); }
  g.restore();
  traco(g, 11); forma(); g.stroke();
  return cv;
}
function desenhaMembro(cor, ponta, corPonta, comp = 200) {
  const cv = novoCanvas(80, comp + 60);
  if (!cv) return null;
  const g = cv.getContext('2d');
  traco(g, 26); g.strokeStyle = TINTA;
  g.beginPath(); g.moveTo(40, 14); g.lineTo(40, comp); g.stroke();
  traco(g, 14); g.strokeStyle = cor;
  g.beginPath(); g.moveTo(40, 14); g.lineTo(40, comp); g.stroke();
  g.fillStyle = corPonta; traco(g, 8);
  if (ponta === 'mao') { g.beginPath(); g.arc(40, comp + 10, 22, 0, Math.PI * 2); g.fill(); g.stroke(); }
  else { g.beginPath(); g.ellipse(48, comp + 18, 30, 17, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
  return cv;
}
function desenhaItem(item) {
  const cv = novoCanvas(256, 256);
  if (!cv) return null;
  const g = cv.getContext('2d');
  traco(g, 8);
  if (item === 'espingarda') {
    g.save(); g.translate(128, 128); g.rotate(-0.9);
    g.fillStyle = '#7a4a2b'; g.beginPath(); g.moveTo(-40, -14); g.lineTo(10, -10); g.lineTo(10, 18); g.lineTo(-50, 26); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#3a3b42'; g.fillRect(10, -8, 110, 14); g.strokeRect(10, -8, 110, 14);
    g.restore();
  } else if (item === 'papel') {
    g.fillStyle = '#f1e6c8'; g.beginPath(); g.rect(70, 50, 120, 150); g.fill(); g.stroke();
    g.strokeStyle = '#9a8a6a'; g.lineWidth = 5; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(88, 85 + i * 24); g.lineTo(172, 85 + i * 24); g.stroke(); }
  } else if (item === 'maleta') {
    g.fillStyle = '#6b3f22'; g.beginPath(); g.rect(60, 110, 140, 100); g.fill(); g.stroke(); g.strokeRect(105, 85, 50, 28);
  } else if (item === 'tocha') {
    g.fillStyle = '#7a4a2b'; g.fillRect(118, 90, 20, 140); g.strokeRect(118, 90, 20, 140);
    g.fillStyle = '#f28c28'; g.beginPath(); g.moveTo(128, 20); g.quadraticCurveTo(170, 70, 128, 100); g.quadraticCurveTo(86, 70, 128, 20); g.fill(); g.stroke();
  } else if (item === 'bandeira') {
    g.fillStyle = '#7a4a2b'; g.fillRect(60, 20, 12, 220);
    g.fillStyle = '#2f9e44'; g.beginPath(); g.rect(72, 24, 130, 86); g.fill(); g.stroke();
    g.fillStyle = '#f2c94c'; g.beginPath(); g.moveTo(137, 34); g.lineTo(192, 67); g.lineTo(137, 100); g.lineTo(82, 67); g.closePath(); g.fill();
  } else if (item === 'estandarte') {
    g.fillStyle = '#7a4a2b'; g.fillRect(60, 20, 12, 220);
    g.fillStyle = '#f3ead2'; g.beginPath(); g.rect(72, 24, 120, 100); g.fill(); g.stroke();
    g.fillStyle = '#c0261f'; g.fillRect(122, 34, 20, 80); g.fillRect(92, 64, 80, 20);
    g.fillStyle = '#f3ead2'; g.fillRect(129, 40, 6, 68); g.fillRect(98, 71, 68, 6);
  } else if (item === 'pa') {
    g.save(); g.translate(128, 128); g.rotate(-0.5);
    g.fillStyle = '#a9743f'; g.fillRect(-8, -110, 16, 170); g.strokeRect(-8, -110, 16, 170);
    g.fillStyle = '#8e9196'; g.beginPath(); g.moveTo(-34, 60); g.lineTo(34, 60); g.lineTo(26, 118); g.quadraticCurveTo(0, 132, -26, 118); g.closePath(); g.fill(); g.stroke();
    g.restore();
  } else if (item === 'martelo') {
    g.save(); g.translate(128, 140); g.rotate(-0.4);
    g.fillStyle = '#a9743f'; g.fillRect(-8, -40, 16, 120); g.strokeRect(-8, -40, 16, 120);
    g.fillStyle = '#4a4f57'; g.fillRect(-42, -78, 84, 40); g.strokeRect(-42, -78, 84, 40);
    g.restore();
  } else if (item === 'microfone') {
    g.fillStyle = '#3a3b42'; g.fillRect(120, 110, 16, 110); g.beginPath(); g.arc(128, 96, 26, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  return cv;
}
const EMOTES = ['brilho', 'suor', 'interrogacao', 'exclamacao', 'estrelas', 'raiva', 'coracao', 'zzz', 'lampada', 'lagrima'];
function desenhaEmote(tipo) {
  const cv = novoCanvas(256, 256);
  if (!cv) return null;
  const g = cv.getContext('2d');
  g.font = 'bold 190px Arial Black, Arial, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  traco(g, 14);
  const txt = (s, cor) => { g.strokeText(s, 128, 140); g.fillStyle = cor; g.fillText(s, 128, 140); };
  if (tipo === 'brilho') {
    const grd = g.createRadialGradient(128, 128, 2, 128, 128, 120);
    grd.addColorStop(0, 'rgba(255,250,210,1)'); grd.addColorStop(0.25, 'rgba(255,220,90,0.75)'); grd.addColorStop(1, 'rgba(255,200,60,0)');
    g.fillStyle = grd;
    g.beginPath(); g.moveTo(128, 0); g.quadraticCurveTo(140, 116, 256, 128); g.quadraticCurveTo(140, 140, 128, 256); g.quadraticCurveTo(116, 140, 0, 128); g.quadraticCurveTo(116, 116, 128, 0); g.fill();
    return cv;
  }
  if (tipo === 'interrogacao') txt('?', '#f2c94c');
  else if (tipo === 'exclamacao') txt('!', '#e8483b');
  else if (tipo === 'zzz') { g.font = 'bold 110px Arial Black, Arial'; txt('Zz', '#ffffff'); }
  else if (tipo === 'suor' || tipo === 'lagrima') {
    g.fillStyle = '#7fc8f0'; traco(g, 8);
    for (const [x, y, s] of [[90, 120, 1], [170, 80, 0.7], [160, 180, 0.6]]) { g.beginPath(); g.moveTo(x, y - 40 * s); g.quadraticCurveTo(x + 30 * s, y + 10 * s, x, y + 30 * s); g.quadraticCurveTo(x - 30 * s, y + 10 * s, x, y - 40 * s); g.fill(); g.stroke(); }
  } else if (tipo === 'estrelas') { g.fillStyle = '#f2c94c'; traco(g, 7); estrela(g, 70, 140, 40); estrela(g, 150, 90, 34); estrela(g, 200, 160, 28); }
  else if (tipo === 'raiva') {
    g.strokeStyle = '#d9342b'; g.lineWidth = 22; g.lineCap = 'round';
    for (const [a, b] of [[[80, 80], [110, 110]], [[176, 80], [146, 110]], [[80, 176], [110, 146]], [[176, 176], [146, 146]]]) { g.beginPath(); g.moveTo(...a); g.quadraticCurveTo(128, 128, ...b); g.stroke(); }
  } else if (tipo === 'coracao') {
    g.fillStyle = '#e8483b'; traco(g, 10);
    g.beginPath(); g.moveTo(128, 210); g.bezierCurveTo(20, 140, 50, 40, 128, 90); g.bezierCurveTo(206, 40, 236, 140, 128, 210); g.fill(); g.stroke();
  } else if (tipo === 'lampada') {
    g.fillStyle = '#ffe066'; traco(g, 10);
    g.beginPath(); g.arc(128, 110, 64, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#9a9a9a'; g.fillRect(100, 170, 56, 40); g.strokeRect(100, 170, 56, 40);
  }
  return cv;
}

register('boneco2d', {
  category: 'pessoas2d',
  label: 'Boneco 2D (desenho recortado)',
  description:
    'Personagem desenhado em 2D (contorno preto, cabeça e olhos grandes, corpo de batata, perninhas de palito) que vive no mundo 3D e sempre olha para a câmera. ' +
    'Anda/corre/fala/gesticula por linhas do tempo nos params: anda/corre/fala [[de,ate]], gestos [[de,ate,"aponta"|"bracos_cima"|"acena"|"treme"|"pula"|"segura"|"maos_cintura"|"cava"|"martela"|"pensa"|"cai"]], ' +
    'expressoes [[t,"feliz"]], emotes [[de,ate,"brilho"|"suor"|"interrogacao"|"exclamacao"|"estrelas"|"raiva"|"coracao"|"zzz"|"lampada"|"lagrima"]]. update(t).',
  params: {
    altura: [1.55, 'altura até o topo da cabeça (m)'],
    pele: ['#f0c8a0', 'cor da pele'],
    roupa: ['#5f6b3a', 'cor da camisa/farda'],
    calca: ['#4a4036', 'cor da calça (base do corpo e pernas)'],
    cor2: ['#a3202a', 'cor do detalhe (gravata, lenço, cinto, cartucheira, avental, colete)'],
    detalhe: ['botoes', "'nenhum' | 'botoes' | 'gravata' | 'cinto' | 'cartucheira' | 'lenco' | 'avental' | 'colete'"],
    sapato: ['#3a2618', 'cor do sapato'],
    chapeu: ['nenhum', "'nenhum' | 'quepe' | 'couro' | 'cartola' | 'coco' | 'palha' | 'capacete' | 'boina' | 'coroa'"],
    corChapeu: ['#6b5a3a', 'cor do chapéu'],
    cabelo: ['curto', "'nenhum' | 'curto' | 'longo' | 'cacheado' | 'coque' | 'grisalho'"],
    corCabelo: ['#2b1d14', 'cor do cabelo/bigode'],
    bigode: [false, 'bigode'],
    barba: [false, 'barba'],
    oculos: [false, 'óculos redondos'],
    bochecha: [false, 'bochechas rosadas sempre'],
    expressao: ['neutro', "'neutro' | 'feliz' | 'rindo' | 'convencido' | 'bravo' | 'furioso' | 'medo' | 'surpreso' | 'triste' | 'gritando' | 'desconfiado' | 'olhos_estrela'"],
    expressoes: [[], 'linha do tempo [[t, expressao]]'],
    fala: [[], 'boca mexendo [[de, ate]]'],
    anda: [[], 'andando [[de, ate]] (se vazio, anda sozinho quando se move)'],
    corre: [[], 'correndo [[de, ate]]'],
    gestos: [[], '[[de, ate, gesto]]'],
    emotes: [[], '[[de, ate, emote]]'],
    item: ['nenhum', "objeto na mão: 'nenhum' | 'espingarda' | 'papel' | 'maleta' | 'tocha' | 'bandeira' | 'estandarte' (cruz de Cristo, Portugal antigo) | 'microfone' | 'pa' | 'martelo'"],
    lado: ['auto', "'auto' (vira para onde anda) | 1 (olha p/ direita da tela) | -1 (esquerda)"],
    seed: [1, 'muda o piscar e o balanço'],
  },
  variants: {
    soldado: { roupa: '#5f6b3a', calca: '#4f5a33', chapeu: 'quepe', corChapeu: '#5f6b3a', bigode: true, detalhe: 'cinto', cor2: '#3a2a1a' },
    cangaceiro: { roupa: '#7a5a3a', calca: '#5a4030', chapeu: 'couro', corChapeu: '#8a5a2b', detalhe: 'cartucheira', cor2: '#5a3a1e', pele: '#b07a4a' },
    politico: { roupa: '#2f3540', calca: '#2f3540', detalhe: 'gravata', cor2: '#a3202a', chapeu: 'coco', corChapeu: '#1b1b1f', bigode: true },
    camponesa: { roupa: '#c0504d', calca: '#7a5aa6', detalhe: 'avental', cor2: '#f1e6c8', cabelo: 'coque', chapeu: 'nenhum' },
    velho: { roupa: '#8a7a5a', calca: '#5a5048', cabelo: 'grisalho', bigode: true, corCabelo: '#d9d9d9', oculos: true, detalhe: 'colete', cor2: '#5a4a3a' },
    crianca: { altura: 1.05, roupa: '#3d6fb6', calca: '#2f3540', cabelo: 'cacheado', bochecha: true, detalhe: 'nenhum' },
    rei: { roupa: '#7a2a8a', calca: '#3a1a40', chapeu: 'coroa', barba: true, detalhe: 'cinto', cor2: '#f2c94c' },
    operario: { roupa: '#f28c28', calca: '#3d5a80', chapeu: 'capacete', corChapeu: '#ffc61a', detalhe: 'botoes', cor2: '#ffffff' },
  },
  make(root, p) {
    const u = p.altura / 1.03; // unidade: cabeça grande, perna curta
    const bill = new THREE.Group();
    root.add(bill);
    const corpoG = new THREE.Group(); // tudo que pula/balança
    bill.add(corpoG);
    const quadril = 0.3 * u;

    // pernas
    const pernaCv = desenhaMembro(p.calca, 'pe', p.sapato, 200);
    const pernaL = 0.36 * u;
    const pernas = [-1, 1].map((s) => {
      const m = plano(pernaL * (80 / 260), pernaL, pernaCv, [0.5, 1 - 14 / 260]);
      m.position.set(s * 0.1 * u, quadril + 0.02 * u, -0.004);
      if (s < 0) m.scale.x = -1;
      corpoG.add(m);
      return m;
    });
    // corpo
    const corpoCv = desenhaCorpo(p);
    const tronco = plano(0.52 * u, 0.585 * u, corpoCv, [0.5, 0]);
    tronco.position.set(0, 0.24 * u, 0);
    corpoG.add(tronco);
    // braços (presos no ombro)
    const bracoCv = desenhaMembro(p.roupa, 'mao', p.pele, 170);
    const bracoL = 0.3 * u;
    const ombroY = 0.56 * u;
    const bracos = [-1, 1].map((s) => {
      const piv = new THREE.Group();
      piv.position.set(s * 0.2 * u, ombroY, 0.006);
      const m = plano(bracoL * (80 / 230), bracoL, bracoCv, [0.5, 1 - 14 / 230]);
      piv.add(m);
      corpoG.add(piv);
      return piv;
    });
    // item na mão direita da tela (braço s = +1)
    let itemM = null;
    if (p.item && p.item !== 'nenhum') {
      itemM = plano(0.27 * u, 0.27 * u, desenhaItem(p.item), [0.5, 0.5]);
      itemM.position.set(0, -bracoL * 0.95, 0.004);
      bracos[1].add(itemM);
    }
    // cabeça
    const cabD = 0.44 * u; // diâmetro do rosto
    const pxM = cabD / (CAB.r * 2);
    const cabPiv = new THREE.Group();
    cabPiv.position.set(0, 0.6 * u, 0.012);
    corpoG.add(cabPiv);
    const cabCv = novoCanvas(CAB.w, CAB.h);
    const cab = plano(CAB.w * pxM, CAB.h * pxM, cabCv, [0.5, 1 - (CAB.cy + CAB.r * 0.92) / CAB.h]);
    cabPiv.add(cab);
    const cacheCab = new Map();
    let chaveCab = '';
    const poeCabeca = (expr, boca, pisca) => {
      if (!cabCv) return;
      const k = `${expr}|${boca}|${pisca}`;
      if (k === chaveCab) return;
      chaveCab = k;
      let tex = cacheCab.get(k);
      if (!tex) {
        const cv = novoCanvas(CAB.w, CAB.h);
        desenhaCabeca(cv, p, expr, boca, pisca);
        tex = texDe(cv);
        cacheCab.set(k, tex);
      }
      cab.material.map = tex;
      cab.customDepthMaterial.map = tex;
      cab.material.needsUpdate = true;
      cab.customDepthMaterial.needsUpdate = true;
    };
    poeCabeca(p.expressao, 0, false);
    if (cab.material.map && cab.material.map.image) aplicaSilhueta(cab, cab.material.map.image);
    // emote acima da cabeça
    const emoteMs = {};
    for (const e of new Set((p.emotes || []).map((x) => x[2]))) {
      if (!EMOTES.includes(e)) continue;
      const m = plano(0.3 * u, 0.3 * u, desenhaEmote(e), [0.5, 0.5]);
      m.visible = false;
      const lado2 = e === 'suor' || e === 'lagrima';
      m.position.set(lado2 ? 0.26 * u : e === 'brilho' ? 0.06 * u : 0.2 * u, lado2 ? 0.82 * u : e === 'brilho' ? 1.04 * u : 1.12 * u, 0.03);
      if (e === 'brilho') m.scale.setScalar(1.4);
      bill.add(m);
      emoteMs[e] = m;
    }
    // sombra de contato (elipse escura no chão; não gira com a câmera)
    if (temDOM) {
      const sc = novoCanvas(128, 64);
      const sg = sc.getContext('2d');
      const grd = sg.createRadialGradient(64, 32, 4, 64, 32, 60);
      grd.addColorStop(0, 'rgba(0,0,0,0.45)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
      sg.fillStyle = grd; sg.fillRect(0, 0, 128, 64);
      const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.75 * u, 0.32 * u), new THREE.MeshBasicMaterial({ map: texDe(sc), transparent: true, depthWrite: false }));
      sm.rotation.x = -Math.PI / 2; sm.position.y = 0.012; sm.renderOrder = -1;
      sm.userData.semSombra = true;
      sm.onBeforeRender = (r, sc2, c, g) => g.setDrawRange(0, sc2 && sc2.isScene && sc2.overrideMaterial ? 0 : Infinity);
      root.add(sm);
    }

    const partes = [];
    bill.traverse((o) => { if (o.isMesh) partes.push(o); });
    const s0 = (p.seed || 1) * 1.37;
    let tAtual = 0;
    let anterior = null; // {x,z,t}
    let lado = p.lado === -1 || p.lado === '-1' ? -1 : 1;
    let andandoAuto = 0;
    const tmp = new THREE.Vector3();
    const tmpQ = new THREE.Quaternion();
    const qY = new THREE.Quaternion();
    const eixoY = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    let luzCache = null;

    // vira para a câmera (só no giro em Y) e acompanha a luz da cena; roda antes de desenhar cada parte
    const viraParaCamera = (renderer, scene, cam, geometry) => {
      // passe com material trocado (oclusão ambiente): só a silhueta recortada, nunca o retângulo inteiro
      if (passeCerto(scene, geometry)) return;
      if (!cam.isPerspectiveCamera) return;
      root.getWorldPosition(tmp);
      const yaw = Math.atan2(cam.position.x - tmp.x, cam.position.z - tmp.z);
      root.getWorldQuaternion(tmpQ);
      qY.setFromAxisAngle(eixoY, yaw);
      bill.quaternion.copy(tmpQ.invert().multiply(qY));
      // direção do movimento vista pela câmera -> vira o desenho (lado auto)
      if (anterior && tAtual - anterior.t > 0.001 && tAtual - anterior.t < 0.25) {
        const vx = (tmp.x - anterior.x) / (tAtual - anterior.t);
        const vz = (tmp.z - anterior.z) / (tAtual - anterior.t);
        dir.set(Math.cos(yaw), 0, -Math.sin(yaw)); // direita da tela
        const lat = vx * dir.x + vz * dir.z;
        andandoAuto = Math.hypot(vx, vz);
        if (p.lado === 'auto' && Math.abs(lat) > 0.25) lado = Math.sign(lat);
      } else if (anterior && tAtual !== anterior.t) andandoAuto = 0;
      if (!anterior || anterior.t !== tAtual) anterior = { x: tmp.x, z: tmp.z, t: tAtual };
      bill.scale.x = lado;
      // luz: escurece/aquece como o resto da cena
      if (!luzCache) { luzCache = {}; scene.traverse((o) => { if (o.isDirectionalLight && !luzCache.sol) luzCache.sol = o; if (o.isHemisphereLight && !luzCache.hemi) luzCache.hemi = o; }); }
      const sol = luzCache.sol;
      const k = sol ? 0.5 + 0.5 * Math.min(1, sol.intensity / 2.2) : 1;
      for (const m of partes) {
        if (!m.material.color) continue;
        if (sol) m.material.color.copy(sol.color).lerp(BRANCO, 0.55).multiplyScalar(k * 1.02);
      }
      bill.updateMatrixWorld(true);
    };
    for (const m of partes) m.onBeforeRender = viraParaCamera;

    root.userData.update = (t) => {
      tAtual = t;
      for (const m of partes) { m.receiveShadow = false; }
      root.traverse((o) => { if (o.userData.semSombra) { o.castShadow = false; o.receiveShadow = false; } });
      const corre = ativo(p.corre, t);
      const anda = ativo(p.anda, t) || (!(p.anda || []).length && !corre && andandoAuto > 0.3);
      const fr = corre ? 3.4 : 2.1;
      const amp = corre ? 38 * DEG : 24 * DEG;
      const fase = t * fr * Math.PI * 2;
      let pulo = 0;
      let treme = 0;
      corpoG.rotation.z = 0;
      if (corre || anda) {
        pernas[0].rotation.z = Math.sin(fase) * amp;
        pernas[1].rotation.z = -Math.sin(fase) * amp;
        bracos[0].rotation.z = -Math.sin(fase) * amp * 0.9;
        bracos[1].rotation.z = Math.sin(fase) * amp * 0.9;
        pulo = Math.abs(Math.sin(fase)) * (corre ? 0.06 : 0.03) * u;
        corpoG.rotation.z = corre ? -0.14 : -0.04;
      } else {
        pernas[0].rotation.z = 0;
        pernas[1].rotation.z = 0;
        const resp = Math.sin(t * 2.2 + s0) * 0.05;
        bracos[0].rotation.z = -0.12 - resp;
        bracos[1].rotation.z = 0.12 + resp;
      }
      // gestos (sobrepõem os braços)
      const ge = ativo(p.gestos, t);
      if (ge) {
        const k = Math.min(1, (t - ge[0]) / 0.2);
        const g = ge[2];
        if (g === 'aponta') { bracos[1].rotation.z = THREE.MathUtils.lerp(0.1, 1.65, k); }
        else if (g === 'bracos_cima') { bracos[0].rotation.z = -2.7 * k + Math.sin(t * 9) * 0.15; bracos[1].rotation.z = 2.7 * k - Math.sin(t * 9) * 0.15; pulo += Math.abs(Math.sin(t * 7)) * 0.05 * u; }
        else if (g === 'acena') { bracos[1].rotation.z = 2.5 * k + Math.sin(t * 12) * 0.35; }
        else if (g === 'segura') { bracos[0].rotation.z = -0.9 * k; bracos[1].rotation.z = 0.9 * k; }
        else if (g === 'maos_cintura') { bracos[0].rotation.z = -0.55 * k; bracos[1].rotation.z = 0.55 * k; }
        else if (g === 'treme') { treme = Math.sin(t * 70) * 0.018 * u; }
        else if (g === 'cava') { const c = Math.sin((t - ge[0]) * 5); bracos[0].rotation.z = -0.6 - c * 0.5; bracos[1].rotation.z = 0.6 + c * 0.5; corpoG.rotation.z = -0.12 - c * 0.08; }
        else if (g === 'martela') { bracos[1].rotation.z = 1.2 + Math.sin((t - ge[0]) * 11) * 0.9; }
        else if (g === 'pensa') { bracos[1].rotation.z = -2.6 * k; }
        else if (g === 'cai') { corpoG.rotation.z = -1.45 * k; pulo += -0.05 * u; }
        else if (g === 'pula') { pulo += Math.abs(Math.sin((t - ge[0]) * 6)) * 0.35 * u; }
      }
      corpoG.position.set(treme, pulo + Math.sin(t * 2.2 + s0) * 0.004 * u, 0);
      cabPiv.rotation.z = Math.sin(t * 1.7 + s0) * 0.04 + (corre ? -0.08 : 0);
      // rosto: expressão, fala e piscar
      const expr = valorEm(p.expressoes, t, p.expressao);
      const fala = ativo(p.fala, t);
      let boca = 0;
      if (fala) { const v = Math.sin(t * 19 + s0) + 0.6 * Math.sin(t * 31 + s0 * 2); boca = v > 0.9 ? 2 : v > -0.2 ? 1 : 0; }
      const ciclo = (t + s0) % 3.3;
      const pisca = ciclo < 0.12 && expr !== 'gritando';
      poeCabeca(expr, boca, pisca);
      // emotes com "pop"
      for (const [nome, m] of Object.entries(emoteMs)) {
        const e = (p.emotes || []).find((x) => x[2] === nome && t >= x[0] && t < x[1]);
        m.visible = !!e;
        if (e) {
          const k = Math.min(1, (t - e[0]) / 0.25);
          let pop = k < 1 ? 0.4 + 0.8 * Math.sin(k * Math.PI * 0.75) : 1 + Math.sin(t * 5) * 0.05;
          if (nome === 'brilho') { pop = 1.6 * Math.sin(Math.min(1, (t - e[0]) / Math.max(0.3, e[1] - e[0])) * Math.PI); m.rotation.z = (t - e[0]) * 1.5; }
          m.scale.setScalar(Math.max(0.001, pop));
        }
      }
    };
    root.userData.update(0);
  },
});

// ---------- mapa de papel ----------
register('mapa2d', {
  category: 'pessoas2d',
  label: 'Mapa de papel (2D no chão)',
  description:
    'Folha de papel envelhecido deitada no chão, com regiões de contorno tracejado e nomes. regioes: [{ nome, pontos: [[x,z],...] (em metros, centro = 0,0), cor? }]. ' +
    'Ponha bonecos 2D andando em cima e use câmera alta/inclinada. rota: [[x,z],...] desenha um caminho vermelho tracejado.',
  params: {
    largura: [12, 'largura do papel (m)'],
    profundidade: [16, 'profundidade (m)'],
    regioes: [[], 'lista de regiões'],
    rota: [[], 'caminho vermelho tracejado [[x,z],...]'],
    raios: [null, 'linhas saindo de um ponto: { centro: [x,z], n: 10 }'],
    pegadas: [[], 'trilhas de pegadas [[[x,z],[x,z],...], ...]'],
    manchas: [[], 'manchas coloridas (ex.: estados conquistados) [{ pos:[x,z], raio, cor }]'],
    papel: ['#e9d9b0', 'cor do papel'],
    resolucao: [1024, 'pixels do lado maior da textura (2048 = mapa detalhado)'],
    mar: [null, 'cor do mar (pinta o papel todo e desenha ondinhas); as regiões ficam por cima como terra'],
    grade: [false, 'linhas de latitude/longitude decorativas'],
    textos: [[], 'textos livres [{ pos:[x,z], texto, tam (m), cor, italico }]'],
    pinos: [[], 'alfinetes [{ pos:[x,z], cor, nome }]'],
    rosa: [null, 'rosa dos ventos { pos:[x,z], tam }'],
  },
  make(root, p) {
    const W = p.largura;
    const D = p.profundidade;
    const px = (p.resolucao || 1024) / Math.max(W, D);
    const cv = novoCanvas(Math.round(W * px), Math.round(D * px));
    if (cv) {
      const g = cv.getContext('2d');
      const X = (x) => (x + W / 2) * px;
      const Z = (z) => (z + D / 2) * px;
      g.fillStyle = p.papel; g.fillRect(0, 0, cv.width, cv.height);
      const R = sorteio(7);
      for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,90,40,${R() * 0.06})`; g.fillRect(R() * cv.width, R() * cv.height, 3 + R() * 20, 3 + R() * 20); }
      const bord = g.createRadialGradient(cv.width / 2, cv.height / 2, cv.width * 0.3, cv.width / 2, cv.height / 2, cv.width * 0.75);
      bord.addColorStop(0, 'rgba(0,0,0,0)'); bord.addColorStop(1, 'rgba(110,70,20,0.35)');
      g.fillStyle = bord; g.fillRect(0, 0, cv.width, cv.height);
      const k = cv.width / 1024; // espessuras proporcionais à resolução
      if (p.mar) {
        g.fillStyle = p.mar; g.globalAlpha = 0.55; g.fillRect(0, 0, cv.width, cv.height); g.globalAlpha = 1;
        g.strokeStyle = 'rgba(40,70,110,0.35)'; g.lineWidth = 2.5 * k;
        const R2 = sorteio(3);
        for (let i = 0; i < 70; i++) {
          const x0 = R2() * cv.width, y0 = R2() * cv.height, l = (18 + R2() * 22) * k;
          g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + l / 4, y0 - 6 * k, x0 + l / 2, y0); g.quadraticCurveTo(x0 + 3 * l / 4, y0 + 6 * k, x0 + l, y0); g.stroke();
        }
      }
      if (p.grade) {
        g.strokeStyle = 'rgba(90,60,30,0.22)'; g.lineWidth = 2 * k; g.setLineDash([6 * k, 8 * k]);
        const passo = Math.max(W, D) / 8;
        for (let x = -W / 2 + passo; x < W / 2; x += passo) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), cv.height); g.stroke(); }
        for (let z = -D / 2 + passo; z < D / 2; z += passo) { g.beginPath(); g.moveTo(0, Z(z)); g.lineTo(cv.width, Z(z)); g.stroke(); }
        g.setLineDash([]);
      }
      const rotulos = [];
      for (const r of p.regioes || []) {
        if (!r.pontos?.length) continue;
        const partes = Array.isArray(r.pontos[0]?.[0]) ? r.pontos : [r.pontos]; // um polígono ou vários (ilhas)
        g.beginPath();
        for (const pts of partes) { pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); }
        if (p.mar && r.terra !== false) { g.fillStyle = p.papel; g.fill(); } // terra por cima do mar (terra:false = só contorno)
        if (r.cor) { g.fillStyle = r.cor; g.globalAlpha = r.opacidade ?? 0.35; g.fill(); g.globalAlpha = 1; }
        if (r.tracejado !== false) g.setLineDash([14 * k, 10 * k]);
        g.strokeStyle = r.corLinha || '#3a2a1a'; g.lineWidth = (r.linha ?? 5) * k; g.lineJoin = 'round'; g.stroke(); g.setLineDash([]);
        if (r.rotulo === false || !r.nome) continue;
        const pts = partes.reduce((a, q) => (q.length > a.length ? q : a), partes[0]);
        const cx = pts.reduce((a, q) => a + q[0], 0) / pts.length;
        const cz = pts.reduce((a, q) => a + q[1], 0) / pts.length;
        rotulos.push({ texto: String(r.nome).toUpperCase(), x: r.rotulo?.[0] ?? cx, z: r.rotulo?.[1] ?? cz, tam: r.tamRotulo ?? 0.55, cor: '#3a2a1a' });
      }
      const escreve = (t) => {
        g.font = `${t.italico ? 'italic ' : ''}bold ${Math.round(px * t.tam)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = px * t.tam * 0.18; g.strokeStyle = 'rgba(240,228,196,0.85)'; g.strokeText(t.texto, X(t.x), Z(t.z));
        g.fillStyle = t.cor; g.fillText(t.texto, X(t.x), Z(t.z));
      };
      for (const m of p.manchas || []) { g.fillStyle = m.cor || '#d9642b'; g.globalAlpha = 0.85; g.beginPath(); g.arc(X(m.pos[0]), Z(m.pos[1]), (m.raio || 1) * px, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }
      if (p.raios) {
        const [rx, rz] = p.raios.centro || [0, 0];
        const n = p.raios.n || 10;
        g.strokeStyle = '#5a3a1e'; g.lineWidth = 6;
        for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + 0.2; g.beginPath(); g.moveTo(X(rx), Z(rz)); g.lineTo(X(rx + Math.cos(a) * 40), Z(rz + Math.sin(a) * 40)); g.stroke(); }
      }
      for (const tr of p.pegadas || []) {
        g.fillStyle = '#4a3218';
        for (let i = 0; i < tr.length - 1; i++) {
          const [x0, z0] = tr[i]; const [x1, z1] = tr[i + 1];
          const passos = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.35));
          const ang = Math.atan2(Z(z1) - Z(z0), X(x1) - X(x0));
          for (let k = 0; k < passos; k++) {
            const f = k / passos; const lado = k % 2 ? 1 : -1;
            const x = X(x0 + (x1 - x0) * f) + Math.cos(ang + Math.PI / 2) * lado * px * 0.08;
            const y = Z(z0 + (z1 - z0) * f) + Math.sin(ang + Math.PI / 2) * lado * px * 0.08;
            g.beginPath(); g.ellipse(x, y, px * 0.07, px * 0.04, ang, 0, Math.PI * 2); g.fill();
          }
        }
      }
      if ((p.rota || []).length > 1) {
        g.setLineDash([18 * k, 12 * k]); g.strokeStyle = '#b3261e'; g.lineWidth = 9 * k; g.lineCap = 'round';
        g.beginPath(); p.rota.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); g.setLineDash([]);
      }
      if (p.rosa) {
        const [rx, rz] = p.rosa.pos || [W / 2 - 1.2, D / 2 - 1.2]; const rr = (p.rosa.tam || 0.9) * px;
        const cx = X(rx), cy = Z(rz);
        g.strokeStyle = '#3a2a1a'; g.lineWidth = 3 * k; g.beginPath(); g.arc(cx, cy, rr * 0.62, 0, Math.PI * 2); g.stroke();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4 - Math.PI / 2; const L = i % 2 ? rr * 0.55 : rr; const lw = rr * 0.14;
          for (const lado of [-1, 1]) {
            g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L);
            g.lineTo(cx + Math.cos(a + lado * Math.PI / 2) * lw, cy + Math.sin(a + lado * Math.PI / 2) * lw); g.closePath();
            g.fillStyle = (lado < 0) === (i % 2 === 0) ? '#3a2a1a' : (i === 0 ? '#b3261e' : '#e9d9b0'); g.fill(); g.stroke();
          }
        }
        g.font = `bold ${Math.round(rr * 0.38)}px Georgia, serif`; g.fillStyle = '#b3261e'; g.textAlign = 'center'; g.textBaseline = 'bottom';
        g.fillText('N', cx, cy - rr - 2 * k);
      }
      for (const t of rotulos) escreve(t);
      for (const t of p.textos || []) escreve({ texto: t.texto, x: t.pos[0], z: t.pos[1], tam: t.tam ?? 0.5, cor: t.cor || '#3a2a1a', italico: t.italico });
      for (const pn of p.pinos || []) {
        const cx = X(pn.pos[0]), cy = Z(pn.pos[1]), r = px * 0.16;
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(cx + r * 0.5, cy + r * 0.3, r * 0.7, r * 0.35, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = pn.cor || '#e63946'; g.strokeStyle = '#3a2a1a'; g.lineWidth = 3 * k;
        g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy - r * 1.6, r, Math.PI * 0.75, Math.PI * 0.25); g.closePath(); g.fill(); g.stroke();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy - r * 1.6, r * 0.38, 0, Math.PI * 2); g.fill();
        if (pn.nome) escreve({ texto: String(pn.nome).toUpperCase(), x: pn.pos[0], z: pn.pos[1] + 0.32, tam: pn.tam ?? 0.32, cor: '#3a2a1a' });
      }
    }
    const geo = new THREE.PlaneGeometry(W, D);
    const mat = new THREE.MeshLambertMaterial({ color: '#ffffff' });
    if (cv) mat.map = texDe(cv);
    else mat.color.set(p.papel);
    const m = new THREE.Mesh(geo, mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.02;
    root.add(m);
  },
});

// ---------- peças de letras (jogo de palavras) ----------
register('letras2d', {
  category: 'pessoas2d',
  label: 'Peças de letras (palavra em blocos)',
  description: 'Fileira de peças quadradas com uma letra cada (estilo jogo de palavras), em pé, de frente para +Z, com espessura. ' +
    'Ótimo para mostrar palavras se transformando (aparece/some, anim pos/escala). Espaço = vão vazio.',
  params: {
    texto: ['CADÊ', 'letras (espaço = vão)'],
    cor: ['#f2c94c', 'cor da borda/lateral da peça'],
    face: ['#fbf3dc', 'cor da face'],
    letra: ['#2b1d0e', 'cor da letra'],
    tamanho: [0.5, 'lado de cada peça (m)'],
    espaco: [0.08, 'vão entre peças (m)'],
    apoiada: [true, 'base em y=0 (false = centrada no pos)'],
  },
  make(root, p) {
    const chars = [...String(p.texto)];
    const n = chars.length; const L = p.tamanho; const gap = p.espaco;
    const totalW = n * L + (n - 1) * gap;
    const y0 = p.apoiada ? L / 2 : 0;
    const lado = new THREE.MeshLambertMaterial({ color: p.cor });
    chars.forEach((ch, i) => {
      if (ch === ' ') return;
      const x = -totalW / 2 + L / 2 + i * (L + gap);
      const bloco = new THREE.Mesh(new THREE.BoxGeometry(L, L, L * 0.32), lado);
      bloco.position.set(x, y0, -L * 0.16); bloco.castShadow = true; root.add(bloco);
      const cv = novoCanvas(256, 256);
      if (cv) {
        const g = cv.getContext('2d');
        const r = 34;
        g.fillStyle = p.cor; g.beginPath(); g.roundRect(0, 0, 256, 256, r); g.fill();
        g.fillStyle = p.face; g.beginPath(); g.roundRect(14, 10, 228, 222, r * 0.8); g.fill();
        g.lineWidth = 8; g.strokeStyle = '#2b1d0e'; g.beginPath(); g.roundRect(4, 4, 248, 248, r); g.stroke();
        g.fillStyle = p.letra; g.font = 'bold 170px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(ch, 128, 132, 210);
      }
      const m = plano(L, L, cv, [0.5, 0.5]);
      m.material.side = THREE.FrontSide;
      m.position.set(x, y0, 0.002);
      root.add(m);
    });
  },
});

// ---------- cartaz de procurado / aviso ----------
register('cartaz2d', {
  category: 'pessoas2d',
  label: 'Cartaz de papel (procurado, aviso, jornal)',
  description: 'Cartaz de papel velho com título, rosto desenhado e linhas de texto, num poste de madeira (ou na parede com poste=false). Frente para +Z.',
  params: {
    titulo: ['PROCURA-SE', 'título grande'],
    linhas: [['RECOMPENSA', '50:000$000'], 'linhas de texto embaixo'],
    rosto: [true, 'desenha um rosto 2D no meio'],
    chapeu: ['couro', 'chapéu do rosto (mesmos tipos do boneco2d)'],
    poste: [true, 'em cima de um poste'],
    largura: [0.9, 'largura do cartaz (m)'],
  },
  make(root, p) {
    const L = p.largura;
    const A = L * 1.35;
    const cv = novoCanvas(512, 692);
    if (cv) {
      const g = cv.getContext('2d');
      g.fillStyle = '#e8d6a8'; g.fillRect(0, 0, 512, 692);
      const R = sorteio(11);
      for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(110,80,30,${R() * 0.08})`; g.fillRect(R() * 512, R() * 692, 4 + R() * 16, 4 + R() * 16); }
      g.strokeStyle = '#5a4020'; g.lineWidth = 10; g.strokeRect(16, 16, 480, 660);
      g.fillStyle = '#3a2410'; g.textAlign = 'center';
      g.font = 'bold 70px Georgia, serif'; g.fillText(p.titulo, 256, 104, 460);
      if (p.rosto) {
        const sub = novoCanvas(CAB.w, CAB.h);
        desenhaCabeca(sub, { pele: '#e8d6a8', cabelo: 'nenhum', corCabelo: '#3a2410', bigode: false, barba: false, oculos: true, chapeu: p.chapeu, corChapeu: '#c9b27a' }, 'desconfiado', 0, false);
        g.globalAlpha = 0.85; g.drawImage(sub, 106, 120, 300, 375); g.globalAlpha = 1;
      }
      g.font = 'bold 44px Georgia, serif';
      (p.linhas || []).forEach((s, i) => g.fillText(String(s), 256, 560 + i * 54, 460));
    }
    const m = plano(L, A, cv, [0.5, 0]);
    m.material.side = THREE.FrontSide;
    m.position.set(0, p.poste ? 1.1 : 0, 0.1);
    root.add(m);
    if (p.poste) {
      const pm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), new THREE.MeshStandardMaterial({ color: '#7a4a2b', roughness: 1 }));
      pm.position.set(0, 1.3, 0);
      root.add(pm);
    }
  },
});

// ---------- bandeirinhas de festa ----------
register('bandeirinhas', {
  category: 'pessoas2d',
  label: 'Bandeirinhas (varal de festa)',
  description: 'Varal de bandeirinhas coloridas entre dois pontos (de/para em metros, relativos ao asset), balançando com o vento. update(t).',
  params: { de: [[-5, 4, 0], 'ponta A [x,y,z]'], para: [[5, 4, 0], 'ponta B [x,y,z]'], n: [16, 'quantidade'], queda: [0.6, 'barriga do fio (m)'] },
  make(root, p) {
    const cores = ['#e8483b', '#f2c94c', '#3d6fb6', '#2f9e44', '#f28c28', '#8e5ea2'];
    const A = new THREE.Vector3(...p.de);
    const Bv = new THREE.Vector3(...p.para);
    const pts = [];
    for (let i = 0; i <= 24; i++) { const f = i / 24; const v = A.clone().lerp(Bv, f); v.y -= Math.sin(f * Math.PI) * p.queda; pts.push(v); }
    const fio = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.012, 4), new THREE.MeshBasicMaterial({ color: '#3a2a1a' }));
    root.add(fio);
    const bands = [];
    for (let i = 0; i < p.n; i++) {
      const f = (i + 0.5) / p.n;
      const v = A.clone().lerp(Bv, f); v.y -= Math.sin(f * Math.PI) * p.queda;
      const geo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.16, 0, 0), new THREE.Vector3(0.16, 0, 0), new THREE.Vector3(0, -0.36, 0)]);
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: cores[i % cores.length], side: THREE.DoubleSide }));
      const piv = new THREE.Group();
      piv.position.copy(v);
      piv.lookAt(v.clone().add(new THREE.Vector3().subVectors(Bv, A).cross(new THREE.Vector3(0, 1, 0))));
      piv.add(m);
      root.add(piv);
      bands.push(m);
    }
    root.userData.update = (t) => { bands.forEach((m, i) => { m.rotation.x = Math.sin(t * 3 + i * 0.7) * 0.35; }); };
  },
});
