// Assets DETALHADOS e arredondados: carro com carroceria curva, vidro, faróis, rodas com aro e
// bancos por dentro; casa com cômodos mobiliados (corte de casa de boneca) e móveis avulsos.
// Convenções do pack: metros, base em y = 0, frente para +Z. Tudo liso (sem facetas).

import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { register, CATEGORIES, rbox, sphere, cylinder } from './kit.js';

CATEGORIES.moveis = 'Móveis e interiores (detalhados)';
const temDOM = typeof document !== 'undefined';

// ---------- materiais ----------
const MC = new Map();
function M(cor, o = {}) {
  const k = cor + JSON.stringify(o);
  if (!MC.has(k)) {
    const { fisico, ...r } = o;
    const Cls = fisico ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    MC.set(k, new Cls({ color: cor, roughness: 0.6, metalness: 0, ...r }));
  }
  return MC.get(k);
}
const mm = (c) => (typeof c === 'string' ? M(c) : c);
const PINTURA = (c) => M(c, { fisico: true, roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.12 });
const VIDRO = () => M('#a9cfe0', { fisico: true, transparent: true, opacity: 0.32, roughness: 0.04, metalness: 0.1, depthWrite: false });
const VIDRO_CARRO = () => M('#22303c', { fisico: true, transparent: true, opacity: 0.5, roughness: 0.05, metalness: 0.2, clearcoat: 1, depthWrite: false });
const CROMO = () => M('#dfe3e8', { roughness: 0.2, metalness: 0.85 });
const LUZ = (c, i = 0.8) => M(c, { emissive: c, emissiveIntensity: i, roughness: 0.25 });

function add(par, geo, mat, pos = [0, 0, 0], rot = [0, 0, 0], esc) {
  const o = new THREE.Mesh(geo, mm(mat));
  o.position.set(...pos);
  o.rotation.set(...rot);
  if (esc) o.scale.set(...esc);
  o.castShadow = true;
  o.receiveShadow = true;
  par.add(o);
  return o;
}
// caixa arredondada com a BASE em y
const cx = (par, mat, w, h, d, x = 0, y = 0, z = 0, r = 0.03, rot) => add(par, rbox(w, h, d, Math.max(0.004, r)), mat, [x, y + h / 2, z], rot);
// cilindro vertical com a base em y
const ci = (par, mat, rt, rb, h, x = 0, y = 0, z = 0, seg = 40) => add(par, cylinder(rt, rb, h, seg), mat, [x, y + h / 2, z]);
const bola = (par, mat, r, x, y, z, esc) => add(par, sphere(1, 40, 28), mat, [x, y, z], [0, 0, 0], esc ? esc.map((e) => e * r) : [r, r, r]);
const toro = (par, mat, R, t, pos, rot, arco = Math.PI * 2) => add(par, new THREE.TorusGeometry(R, t, 20, 64, arco), mat, pos, rot);

// Perfil lateral (x do Shape = comprimento → z do mundo) extrudado na largura (x do mundo), liso.
function extrudaLado(shape, largura, bisel = 0.08) {
  const prof = Math.max(0.01, largura - 2 * bisel);
  let geo = new THREE.ExtrudeGeometry(shape, {
    depth: prof, bevelEnabled: true, bevelThickness: bisel, bevelSize: bisel, bevelSegments: 8, curveSegments: 40,
  });
  geo.translate(0, 0, -prof / 2);
  geo.rotateY(-Math.PI / 2);
  geo.deleteAttribute('uv');
  geo.deleteAttribute('normal');
  geo = mergeVertices(geo, 1e-4);
  geo.computeVertexNormals();
  return geo;
}

// ---------- texturas de canvas ----------
const TX = new Map();
function tex(chave, w, h, pinta, rep) {
  if (!temDOM) return null;
  if (!TX.has(chave)) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    pinta(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    TX.set(chave, t);
  }
  return TX.get(chave);
}
function texMadeira(cor = '#b07a48') {
  return tex('madeira' + cor, 512, 512, (g, w, h) => {
    const base = new THREE.Color(cor);
    const tab = 8;
    for (let i = 0; i < tab; i++) {
      const c = base.clone().offsetHSL(0, 0, (((i * 37) % 7) - 3) * 0.018);
      g.fillStyle = '#' + c.getHexString();
      g.fillRect(0, (i * h) / tab, w, h / tab);
      g.strokeStyle = 'rgba(60,35,15,0.10)';
      g.lineWidth = 2;
      for (let k = 0; k < 5; k++) {
        const y = (i * h) / tab + 8 + k * 11;
        g.beginPath();
        g.moveTo(0, y);
        for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin((x + i * 90) / 60 + k) * 3);
        g.stroke();
      }
      g.fillStyle = 'rgba(50,28,10,0.45)';
      g.fillRect(0, (i * h) / tab, w, 2);
      const corte = ((i * 173) % 5) * 90 + 40;
      g.fillRect(corte, (i * h) / tab, 2, h / tab);
    }
  }, true);
}
function texPiso(c1 = '#eef0f2', c2 = '#dfe4ea') {
  return tex('piso' + c1 + c2, 256, 256, (g, w, h) => {
    const n = 4;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      g.fillStyle = (i + j) % 2 ? c1 : c2;
      g.fillRect((i * w) / n, (j * h) / n, w / n, h / n);
    }
    g.strokeStyle = 'rgba(120,120,130,0.55)';
    g.lineWidth = 3;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo((i * w) / n, 0); g.lineTo((i * w) / n, h); g.stroke();
      g.beginPath(); g.moveTo(0, (i * h) / n); g.lineTo(w, (i * h) / n); g.stroke();
    }
  }, true);
}
function texTela() {
  return tex('tela', 320, 180, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#5ec8ff'); gr.addColorStop(0.62, '#bfe9ff'); gr.addColorStop(0.63, '#6cc04a'); gr.addColorStop(1, '#3f9a34');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffd84a'; g.beginPath(); g.arc(250, 45, 22, 0, 7); g.fill();
    g.fillStyle = '#ffffff';
    for (const [x, y] of [[70, 40], [110, 52], [150, 34]]) { g.beginPath(); g.arc(x, y, 20, 0, 7); g.fill(); }
    g.fillStyle = '#2f7a2a'; g.beginPath(); g.moveTo(0, 120); g.quadraticCurveTo(90, 70, 190, 118); g.fill();
  });
}
function texQuadro(sem = 0) {
  const pal = [['#ffcf56', '#ff6b6b', '#4ecdc4', '#1a535c'], ['#f4a261', '#2a9d8f', '#e9c46a', '#264653'], ['#ff99c8', '#a9def9', '#fcf6bd', '#d0f4de']][sem % 3];
  return tex('quadro' + sem, 256, 192, (g, w, h) => {
    g.fillStyle = pal[3]; g.fillRect(0, 0, w, h);
    g.fillStyle = pal[0]; g.beginPath(); g.arc(w * 0.68, h * 0.35, 38, 0, 7); g.fill();
    g.fillStyle = pal[1]; g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.35, h * 0.3, w * 0.7, h); g.fill();
    g.fillStyle = pal[2]; g.beginPath(); g.moveTo(w * 0.4, h); g.quadraticCurveTo(w * 0.75, h * 0.45, w, h * 0.8); g.lineTo(w, h); g.fill();
  });
}
const MAT_TEX = new Map();
function matTex(t, rx = 1, ry = 1, o = {}) {
  if (!t) return M(o.cor || '#c8a070', o);
  const k = t.uuid + rx + ':' + ry;
  if (!MAT_TEX.has(k)) {
    const c = t.clone();
    c.needsUpdate = true;
    c.repeat.set(rx, ry);
    MAT_TEX.set(k, new THREE.MeshStandardMaterial({ map: c, roughness: o.roughness ?? 0.7, emissive: o.emissive ? '#ffffff' : '#000000', emissiveMap: o.emissive ? c : null, emissiveIntensity: o.emissive || 0 }));
  }
  return MAT_TEX.get(k);
}

// =====================================================================================
// CARRO DETALHADO
// =====================================================================================

function roda(par, x, y, z, r, larg, lado, corAro) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.userData.wheelRadius = r;
  par.add(g);
  const t = r * 0.19;
  // pneu: toro achatado no eixo (perfil oval e liso)
  add(g, new THREE.TorusGeometry(r - t, t, 24, 72), '#1f2024', [0, 0, 0], [0, Math.PI / 2, 0], [1, 1, larg / (2 * t)]);
  const rIn = r - 2 * t + 0.01;
  add(g, cylinder(rIn, rIn, larg * 0.9, 48), '#2b2d31', [0, 0, 0], [0, 0, Math.PI / 2]);
  const fx = lado * larg * 0.36;
  add(g, cylinder(rIn * 0.78, rIn * 0.78, 0.03, 40), '#7a7f86', [fx - lado * 0.03, 0, 0], [0, 0, Math.PI / 2]); // disco de freio
  toro(g, mm(corAro), rIn - 0.015, 0.022, [fx, 0, 0], [0, Math.PI / 2, 0]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const rr = rIn * 0.5;
    add(g, rbox(0.035, rIn * 0.95, 0.075, 0.016), mm(corAro), [fx, Math.sin(a) * rr, Math.cos(a) * rr], [-a + Math.PI / 2, 0, 0]);
  }
  add(g, cylinder(rIn * 0.24, rIn * 0.26, 0.06, 32), mm(corAro), [fx, 0, 0], [0, 0, Math.PI / 2]);
  add(g, sphere(1, 24, 16), '#5b6068', [fx + lado * 0.03, 0, 0], [0, 0, 0], [0.02, rIn * 0.1, rIn * 0.1]);
  return g;
}

const PERFIS = {
  //       comprimento, cinta, porta-malas, capô, teto, cabine [traseira-base, traseira-topo, frente-topo, frente-base], eixos [dianteiro, traseiro], largura, raio da roda, portas
  sedan: { L: 4.5, belt: 0.96, cauda: 0.93, capo: 0.77, teto: 1.44, cab: [-1.28, -0.82, 0.36, 1.1], eixos: [1.42, -1.38], W: 1.8, rr: 0.33, yb: 0.3, portas: 4 },
  hatch: { L: 3.95, belt: 0.96, cauda: 0.98, capo: 0.8, teto: 1.47, cab: [-1.86, -1.68, 0.22, 0.98], eixos: [1.26, -1.24], W: 1.76, rr: 0.32, yb: 0.3, portas: 2 },
  suv: { L: 4.6, belt: 1.16, cauda: 1.14, capo: 1.0, teto: 1.8, cab: [-2.12, -1.98, 0.48, 1.12], eixos: [1.48, -1.42], W: 1.92, rr: 0.4, yb: 0.4, portas: 4 },
};

function carroDetalhado(g, p) {
  const P = PERFIS[p.tipo] || PERFIS.sedan;
  const { L, belt, cauda, capo, teto, cab, eixos, W, rr, yb } = P;
  const h = L / 2;
  const B = 0.08; // bisel da lataria
  const R = rr + 0.15; // caixa de roda (o bisel come 0,08)
  const tinta = PINTURA(p.cor);
  const [eF, eT] = eixos;

  // --- lataria de baixo (perfil com caixas de roda) ---
  const s = new THREE.Shape();
  s.moveTo(h - 0.12, yb);
  s.lineTo(eF + R, yb);
  s.absarc(eF, rr, R, 0, Math.PI, false);
  s.lineTo(eT + R, yb);
  s.absarc(eT, rr, R, 0, Math.PI, false);
  s.lineTo(-h + 0.12, yb);
  s.quadraticCurveTo(-h, yb, -h, yb + 0.16);
  s.lineTo(-h + 0.02, cauda - 0.14);
  s.quadraticCurveTo(-h + 0.04, cauda, -h + 0.24, cauda);
  s.lineTo(cab[0] - 0.02, belt);
  s.lineTo(cab[3], belt);
  s.quadraticCurveTo(h - 0.45, capo + 0.06, h - 0.1, capo - 0.08);
  s.quadraticCurveTo(h + 0.02, capo - 0.12, h + 0.02, capo - 0.3);
  s.lineTo(h + 0.02, yb + 0.14);
  s.quadraticCurveTo(h + 0.02, yb, h - 0.12, yb);
  add(g, extrudaLado(s, W, B), tinta);

  // --- cabine de vidro + teto ---
  const tw = W - 0.2;
  const c = new THREE.Shape();
  c.moveTo(cab[0], belt - 0.06);
  c.lineTo(cab[1], teto - 0.06);
  c.quadraticCurveTo(cab[1] + 0.04, teto, cab[1] + 0.3, teto);
  c.lineTo(cab[2] - 0.24, teto);
  c.quadraticCurveTo(cab[2] + 0.02, teto, cab[2] + 0.06, teto - 0.05);
  c.lineTo(cab[3] + 0.04, belt - 0.06);
  add(g, extrudaLado(c, tw, 0.06), VIDRO_CARRO());
  // teto pintado por cima do vidro
  const yr = teto - 0.11;
  const fr = (yr - belt) / (teto - belt);
  const zr = cab[0] + (cab[1] - cab[0]) * fr;
  const zf = cab[3] + (cab[2] - cab[3]) * fr;
  const t = new THREE.Shape();
  t.moveTo(zr + 0.02, yr);
  t.lineTo(cab[1] + 0.02, teto - 0.04);
  t.quadraticCurveTo(cab[1] + 0.06, teto + 0.012, cab[1] + 0.3, teto + 0.012);
  t.lineTo(cab[2] - 0.24, teto + 0.012);
  t.quadraticCurveTo(cab[2] + 0.02, teto + 0.012, cab[2] + 0.04, teto - 0.04);
  t.lineTo(zf - 0.02, yr);
  add(g, extrudaLado(t, tw + 0.04, 0.05), tinta);
  // colunas A, B, C
  const xc = tw / 2 + 0.035;
  const coluna = (z1, y1, z2, y2, larg = 0.09) => {
    const dz = z2 - z1, dy = y2 - y1;
    const len = Math.hypot(dz, dy);
    for (const sx of [-1, 1]) add(g, rbox(0.05, len, larg, 0.02), tinta, [sx * xc, (y1 + y2) / 2, (z1 + z2) / 2], [Math.atan2(dz, dy), 0, 0]);
  };
  coluna(cab[3] + 0.04, belt - 0.02, cab[2] + 0.04, teto - 0.04);
  coluna(cab[0], belt - 0.02, cab[1] + 0.02, teto - 0.04, p.tipo === 'hatch' ? 0.18 : 0.12);
  const zB = P.portas === 4 ? (cab[1] + cab[2]) / 2 - 0.05 : cab[3] - 1.3;
  coluna(zB, belt - 0.02, zB - 0.02, teto - 0.04, 0.1);

  // --- interior (aparece pelo vidro) ---
  const inter = p.interior;
  const xs = W / 2 - 0.5;
  cx(g, '#2b2e34', W - 0.3, 0.16, 0.4, 0, belt - 0.12, cab[3] - 0.42, 0.06); // painel
  const zBanco = (cab[2] + cab[3]) / 2 - 0.75;
  for (const sx of [-1, 1]) {
    add(g, rbox(0.5, 0.6, 0.15, 0.07), inter, [sx * xs * 0.82, belt + 0.0, zBanco], [-0.18, 0, 0]);
    add(g, rbox(0.3, 0.15, 0.12, 0.05), inter, [sx * xs * 0.82, belt + 0.33, zBanco - 0.06], [-0.18, 0, 0]);
  }
  if (P.portas === 4 || p.tipo === 'hatch') {
    const zt = zBanco - 0.78;
    add(g, rbox(W - 0.5, 0.56, 0.16, 0.07), inter, [0, belt - 0.02, zt], [-0.2, 0, 0]);
    for (const sx of [-1, 1]) add(g, rbox(0.26, 0.14, 0.11, 0.05), inter, [sx * xs * 0.8, belt + 0.3, zt - 0.06], [-0.2, 0, 0]);
  }
  const vol = new THREE.Group();
  vol.position.set(xs * 0.82, belt + 0.1, cab[3] - 0.5);
  vol.rotation.x = -0.45;
  g.add(vol);
  toro(vol, '#1b1c20', 0.17, 0.026, [0, 0, 0], [0, 0, 0]);
  add(vol, rbox(0.3, 0.035, 0.03, 0.012), '#1b1c20', [0, 0, 0]);
  add(vol, cylinder(0.035, 0.035, 0.3, 16), '#1b1c20', [0, 0, 0.15], [Math.PI / 2, 0, 0]);

  // --- frente ---
  const yF = capo - 0.2;
  for (const sx of [-1, 1]) {
    bola(g, CROMO(), 1, sx * (W / 2 - 0.34), yF, h + 0.05, [0.25, 0.1, 0.08]);
    bola(g, LUZ('#fff7d6', 0.9), 1, sx * (W / 2 - 0.34), yF, h + 0.08, [0.21, 0.075, 0.075]);
    add(g, rbox(0.3, 0.025, 0.03, 0.01), LUZ('#ffffff', 1.2), [sx * (W / 2 - 0.36), yF - 0.1, h + 0.11]); // luz diurna
    bola(g, LUZ('#ffe08a', 0.6), 1, sx * (W / 2 - 0.3), yb + 0.2, h + 0.1, [0.06, 0.04, 0.03]); // farol de neblina
  }
  cx(g, '#1d1f23', W * 0.46, 0.16, 0.06, 0, yF - 0.12, h + 0.1, 0.05); // grade
  for (let i = 0; i < 3; i++) cx(g, CROMO(), W * 0.44, 0.012, 0.03, 0, yF - 0.1 + i * 0.05, h + 0.13, 0.005);
  cx(g, '#25272b', W * 0.6, 0.1, 0.05, 0, yb + 0.12, h + 0.1, 0.04); // entrada de ar
  // --- traseira ---
  const yT = cauda - 0.17;
  for (const sx of [-1, 1]) {
    cx(g, LUZ('#e0262c', 0.7), 0.42, 0.12, 0.06, sx * (W / 2 - 0.3), yT, -h - 0.07, 0.05);
    cx(g, LUZ('#ffb347', 0.5), 0.12, 0.05, 0.065, sx * (W / 2 - 0.2), yT - 0.04, -h - 0.075, 0.02);
  }
  cx(g, '#25272b', W * 0.7, 0.1, 0.05, 0, yb + 0.1, -h - 0.08, 0.04); // para-choque
  for (const sx of [-1, 1]) add(g, cylinder(0.035, 0.035, 0.1, 20), CROMO(), [sx * 0.5, yb + 0.06, -h - 0.1], [Math.PI / 2, 0, 0]);
  // placas (Mercosul)
  for (const [z, y] of [[h + 0.13, yb + 0.26], [-h - 0.1, yb + 0.34]]) {
    cx(g, '#f7f7f4', 0.5, 0.13, 0.02, 0, y, z, 0.012);
    cx(g, '#1d4fa8', 0.5, 0.03, 0.022, 0, y + 0.1, z, 0.006);
    for (let i = 0; i < 6; i++) cx(g, '#222', 0.035, 0.05, 0.024, -0.15 + i * 0.06, y + 0.035, z, 0.005);
  }
  // --- laterais ---
  const zD = (cab[3] + zB) / 2;
  const zTr = (zB + cab[0]) / 2;
  for (const sx of [-1, 1]) {
    const xe = sx * (W / 2 + 0.005);
    // retrovisor
    add(g, rbox(0.14, 0.05, 0.08, 0.02), tinta, [sx * (W / 2 + 0.03), belt + 0.02, cab[3] - 0.16]);
    add(g, rbox(0.16, 0.12, 0.09, 0.04), tinta, [sx * (W / 2 + 0.12), belt + 0.1, cab[3] - 0.18]);
    add(g, rbox(0.15, 0.1, 0.01, 0.01), CROMO(), [sx * (W / 2 + 0.12), belt + 0.1, cab[3] - 0.228]);
    // maçanetas
    add(g, rbox(0.03, 0.035, 0.15, 0.012), CROMO(), [xe, belt - 0.14, zD - 0.25]);
    if (P.portas === 4) add(g, rbox(0.03, 0.035, 0.15, 0.012), CROMO(), [xe, belt - 0.14, zTr - 0.2]);
    // frisos das portas
    const hp = belt - yb - 0.12;
    const fz = [eF - R + 0.02, zB];
    if (P.portas === 4) fz.push(eT + R - 0.02);
    for (const z of fz) add(g, rbox(0.012, hp, 0.014, 0.005), '#1a1b1f', [xe, yb + 0.08 + hp / 2, z]);
    // saia preta entre as rodas e frisos cromados da janela
    add(g, rbox(0.04, 0.09, eF - eT - 2 * R + 0.1, 0.03), '#26282c', [sx * (W / 2 + 0.0), yb + 0.02, (eF + eT) / 2]);
    add(g, rbox(0.025, 0.02, cab[3] - cab[0] - 0.1, 0.008), CROMO(), [sx * (tw / 2 + 0.03), belt - 0.03, (cab[3] + cab[0]) / 2]);
    // pisca lateral
    add(g, rbox(0.02, 0.03, 0.08, 0.01), LUZ('#ffb347', 0.5), [xe, capo - 0.12, eF - 0.1 + R]);
  }
  // rodas
  const corAro = p.aro;
  for (const sx of [-1, 1]) for (const ez of [eF, eT]) roda(g, sx * (W / 2 - 0.13), rr, ez, rr, 0.24, sx, corAro);
  // extras
  if (p.tipo === 'suv') for (const sx of [-1, 1]) cx(g, '#2b2d31', 0.05, 0.05, cab[2] - cab[1] - 0.3, sx * (tw / 2 - 0.1), teto, (cab[1] + cab[2]) / 2, 0.02);
  if (p.taxi) {
    cx(g, LUZ('#fff3b0', 0.4), 0.55, 0.16, 0.22, 0, teto + 0.01, (cab[1] + cab[2]) / 2, 0.06);
  }
  if (p.policia) {
    cx(g, '#1f2a44', 0.9, 0.08, 0.24, 0, teto + 0.01, (cab[1] + cab[2]) / 2, 0.04);
    cx(g, LUZ('#ff3344', 1.2), 0.32, 0.09, 0.2, -0.24, teto + 0.06, (cab[1] + cab[2]) / 2, 0.04);
    cx(g, LUZ('#3388ff', 1.2), 0.32, 0.09, 0.2, 0.24, teto + 0.06, (cab[1] + cab[2]) / 2, 0.04);
  }
  // sombra de contato (deixa o carro "pousado" no chão)
  const sombra = add(g, new THREE.CircleGeometry(1, 48), M('#000000', { transparent: true, opacity: 0.22, depthWrite: false }), [0, 0.012, 0], [-Math.PI / 2, 0, 0], [W * 0.6, L * 0.52, 1]);
  sombra.castShadow = false;
}

register('carro_detalhado', {
  category: 'veiculos',
  label: 'Carro detalhado',
  description: 'Carro de lataria curva e lisa: para-brisa e janelas de vidro com bancos e volante por dentro, faróis acesos, lanternas, grade cromada, retrovisores, maçanetas, placa Mercosul e rodas com aro de 5 raios (giram ao mover). tipo: sedan 4,5 m, hatch 3,9 m, suv 4,6 m.',
  params: {
    tipo: ['sedan', 'sedan | hatch | suv'],
    cor: ['#d62828', 'cor da pintura'],
    interior: ['#3a3d44', 'cor dos bancos'],
    aro: ['#cfd4da', 'cor das rodas'],
    taxi: [false, 'luminoso de táxi no teto'],
    policia: [false, 'giroflex de polícia no teto'],
  },
  variants: {
    vermelho: { cor: '#d62828' },
    azul: { cor: '#1d6fd6' },
    branco: { cor: '#f2f2ef', interior: '#c9b38f' },
    preto: { cor: '#1c1d21', aro: '#2b2d31' },
    amarelo_hatch: { tipo: 'hatch', cor: '#ffc300' },
    verde_hatch: { tipo: 'hatch', cor: '#2a9d8f', interior: '#d9c7a3' },
    suv_prata: { tipo: 'suv', cor: '#aeb6bf' },
    suv_laranja: { tipo: 'suv', cor: '#f77f00' },
    taxi: { cor: '#ffffff', taxi: true },
    policia: { cor: '#f4f4f4', policia: true, aro: '#2b2d31' },
  },
  make(g, p) { carroDetalhado(g, p); },
});

// =====================================================================================
// MÓVEIS (cada um também é um asset avulso, categoria "moveis")
// =====================================================================================

function sofa(g, p) {
  const c = p.cor, w = p.largura;
  for (const sx of [-1, 1]) add(g, cylinder(0.035, 0.025, 0.12, 16), '#5a3d26', [sx * (w / 2 - 0.12), 0.06, 0.3]);
  for (const sx of [-1, 1]) add(g, cylinder(0.035, 0.025, 0.12, 16), '#5a3d26', [sx * (w / 2 - 0.12), 0.06, -0.3]);
  cx(g, c, w, 0.2, 0.9, 0, 0.12, 0, 0.08);
  cx(g, c, w, 0.62, 0.24, 0, 0.18, -0.36, 0.1);
  for (const sx of [-1, 1]) cx(g, c, 0.2, 0.44, 0.9, sx * (w / 2 - 0.1), 0.18, 0, 0.09);
  const n = Math.max(2, Math.round((w - 0.4) / 0.75));
  const lw = (w - 0.42) / n;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + 0.21 + lw * (i + 0.5);
    cx(g, p.almofada, lw - 0.03, 0.16, 0.66, x, 0.31, 0.08, 0.07);
    cx(g, p.almofada, lw - 0.05, 0.44, 0.16, x, 0.42, -0.2, 0.07, [-0.12, 0, 0]);
  }
  cx(g, p.detalhe, 0.36, 0.34, 0.12, -w / 2 + 0.45, 0.5, -0.1, 0.06, [-0.2, 0, 0.15]);
  cx(g, '#ffd166', 0.32, 0.3, 0.12, w / 2 - 0.45, 0.5, -0.1, 0.06, [-0.2, 0, -0.12]);
}
function mesaCentro(g) {
  add(g, cylinder(0.5, 0.5, 0.05, 48), M('#8d5b34', { roughness: 0.4 }), [0, 0.42, 0], [0, 0, 0], [1.3, 1, 0.8]);
  for (const [x, z] of [[-0.45, -0.22], [0.45, -0.22], [-0.45, 0.22], [0.45, 0.22]]) add(g, cylinder(0.025, 0.018, 0.4, 16), '#5a3d26', [x, 0.2, z]);
  ci(g, '#ffffff', 0.05, 0.04, 0.12, -0.15, 0.445, 0.05); // caneca
  cx(g, '#e63946', 0.3, 0.03, 0.22, 0.2, 0.445, -0.05, 0.01); // livro
  bola(g, '#7cb518', 0.07, 0.2, 0.52, -0.04);
}
function tvRack(g, p) {
  cx(g, M('#7a5230', { roughness: 0.45 }), 1.8, 0.45, 0.42, 0, 0.08, 0, 0.04);
  for (const sx of [-1, 1]) add(g, cylinder(0.03, 0.02, 0.08, 16), '#333', [sx * 0.8, 0.04, 0]);
  for (const x of [-0.6, 0, 0.6]) cx(g, '#5e3d22', 0.56, 0.34, 0.02, x, 0.13, 0.21, 0.01);
  cx(g, '#111317', 1.5, 0.86, 0.06, 0, 0.62, -0.05, 0.03);
  add(g, new THREE.PlaneGeometry(1.42, 0.78), matTex(texTela(), 1, 1, { emissive: p.ligada ? 0.55 : 0 }), [0, 1.05, -0.015]);
  cx(g, '#222', 0.4, 0.02, 0.18, 0, 0.53, -0.05, 0.01);
  cx(g, '#222', 0.06, 0.1, 0.04, 0, 0.53, -0.05, 0.01);
  ci(g, '#2a9d8f', 0.08, 0.06, 0.18, 0.75, 0.53, 0);
  bola(g, '#4caf50', 0.12, 0.75, 0.8, 0, [1, 1.2, 1]);
}
function planta(g, p) {
  ci(g, p.vaso, 0.2, 0.15, 0.4, 0, 0, 0);
  ci(g, '#5a3d26', 0.19, 0.19, 0.02, 0, 0.38, 0);
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const f = new THREE.Group();
    f.position.set(0, 0.4, 0);
    f.rotation.set(0, a, 0);
    g.add(f);
    add(f, cylinder(0.012, 0.015, 0.5 + (i % 3) * 0.12, 8), '#3d7a2a', [0, 0.25, 0.08], [0.25, 0, 0]);
    bola(f, M(i % 2 ? '#2e8b3a' : '#4caf50'), 1, 0, 0.55 + (i % 3) * 0.12, 0.2, [0.12, 0.04, 0.24]).rotation.x = -0.6;
  }
}
function luminaria(g, p) {
  ci(g, '#2b2b2b', 0.16, 0.18, 0.03, 0, 0, 0);
  ci(g, '#2b2b2b', 0.015, 0.015, 1.4, 0, 0.03, 0);
  add(g, cylinder(0.14, 0.24, 0.3, 40, 1, true), M(p.cupula, { side: THREE.DoubleSide, emissive: p.cupula, emissiveIntensity: 0.25 }), [0, 1.5, 0]);
  bola(g, LUZ('#fff4d0', 1.4), 0.07, 0, 1.45, 0);
}
function estante(g) {
  const madeira = M('#9c6b3f', { roughness: 0.5 });
  for (const sx of [-1, 1]) cx(g, madeira, 0.04, 1.9, 0.34, sx * 0.48, 0, 0, 0.01);
  cx(g, madeira, 1.0, 1.9, 0.02, 0, 0, -0.16, 0.005);
  const cores = ['#e63946', '#457b9d', '#f4a261', '#2a9d8f', '#ffd166', '#8338ec', '#1d3557', '#fb8500'];
  for (let k = 0; k < 5; k++) {
    const y = k * 0.45;
    cx(g, madeira, 0.96, 0.03, 0.32, 0, y, 0, 0.008);
    if (k === 4) break;
    let x = -0.44;
    let i = k * 3;
    while (x < 0.36) {
      const lw = 0.04 + ((i * 7) % 4) * 0.012;
      const lh = 0.26 + ((i * 5) % 4) * 0.03;
      if ((i + k) % 6 === 5) { bola(g, cores[(i + 3) % 8], 0.07, x + 0.08, y + 0.1, 0.02); x += 0.2; i++; continue; }
      cx(g, cores[i % 8], lw, lh, 0.22, x + lw / 2, y + 0.03, 0.02, 0.008);
      x += lw + 0.006;
      i++;
    }
  }
}
function tapete(g, p) {
  add(g, cylinder(1, 1, 0.012, 64), p.cor, [0, 0.006, 0], [0, 0, 0], [p.largura / 2, 1, p.fundo / 2]);
  add(g, new THREE.TorusGeometry(0.82, 0.02, 8, 64), p.borda, [0, 0.013, 0], [-Math.PI / 2, 0, 0], [p.largura / 2, p.fundo / 2, 0.3]);
}
function quadro(g, p) {
  cx(g, p.moldura, p.largura + 0.08, p.altura + 0.08, 0.04, 0, -(p.altura + 0.08) / 2, 0, 0.015);
  add(g, new THREE.PlaneGeometry(p.largura, p.altura), matTex(texQuadro(p.estilo)), [0, 0, 0.022]);
}
function cama(g, p) {
  const mad = M('#8a5a36', { roughness: 0.45 });
  cx(g, mad, 1.7, 0.3, 2.1, 0, 0.08, 0, 0.05);
  for (const [x, z] of [[-0.78, -0.98], [0.78, -0.98], [-0.78, 0.98], [0.78, 0.98]]) ci(g, '#5a3d26', 0.04, 0.04, 0.08, x, 0, z);
  cx(g, p.cabeceira, 1.8, 1.0, 0.1, 0, 0.08, -1.06, 0.06);
  for (let i = 0; i < 4; i++) cx(g, p.cabeceira, 0.4, 0.5, 0.06, -0.66 + i * 0.44, 0.45, -1.0, 0.05);
  cx(g, '#f4f1ea', 1.6, 0.22, 2.0, 0, 0.38, 0, 0.08); // colchão
  cx(g, p.edredom, 1.66, 0.12, 1.35, 0, 0.53, 0.33, 0.06);
  cx(g, p.edredom, 1.68, 0.36, 0.04, 0, 0.3, 1.0, 0.02);
  cx(g, '#ffffff', 1.62, 0.06, 0.3, 0, 0.6, -0.2, 0.03);
  for (const sx of [-1, 1]) cx(g, '#ffffff', 0.62, 0.16, 0.36, sx * 0.4, 0.6, -0.74, 0.08, [-0.25, 0, 0]);
  cx(g, p.manta, 1.72, 0.03, 0.4, 0, 0.64, 0.7, 0.015);
}
function criadoMudo(g, p) {
  const mad = M('#a0703f', { roughness: 0.45 });
  cx(g, mad, 0.48, 0.5, 0.4, 0, 0.06, 0, 0.03);
  for (const [x, z] of [[-0.2, -0.16], [0.2, -0.16], [-0.2, 0.16], [0.2, 0.16]]) ci(g, '#5a3d26', 0.02, 0.015, 0.06, x, 0, z, 12);
  cx(g, '#8a5a36', 0.42, 0.18, 0.02, 0, 0.32, 0.2, 0.01);
  bola(g, '#d4a373', 0.025, 0, 0.41, 0.22);
  if (p.abajur) {
    ci(g, '#e9c46a', 0.08, 0.1, 0.04, 0.05, 0.56, -0.03);
    bola(g, '#e9c46a', 0.09, 0.05, 0.68, -0.03, [1, 1.3, 1]);
    add(g, cylinder(0.1, 0.16, 0.2, 40, 1, true), M('#fdf0d5', { side: THREE.DoubleSide, emissive: '#ffe8b0', emissiveIntensity: 0.45 }), [0.05, 0.88, -0.03]);
  }
}
function guardaRoupa(g, p) {
  cx(g, p.cor, 1.6, 2.1, 0.6, 0, 0.04, 0, 0.04);
  for (const x of [-0.4, 0.4]) {
    cx(g, M(p.cor, { roughness: 0.4 }), 0.76, 1.98, 0.02, x, 0.1, 0.3, 0.02);
    cx(g, CROMO(), 0.02, 0.3, 0.03, x + (x < 0 ? 0.32 : -0.32), 0.95, 0.33, 0.01);
  }
  for (const [x, z] of [[-0.75, -0.25], [0.75, -0.25], [-0.75, 0.25], [0.75, 0.25]]) ci(g, '#333', 0.025, 0.025, 0.04, x, 0, z, 12);
}
function geladeira(g, p) {
  cx(g, M(p.cor, { roughness: 0.25, metalness: 0.35 }), 0.75, 1.85, 0.7, 0, 0.02, 0, 0.08);
  cx(g, M(p.cor, { roughness: 0.2, metalness: 0.35 }), 0.73, 0.6, 0.04, 0, 1.24, 0.35, 0.04);
  cx(g, M(p.cor, { roughness: 0.2, metalness: 0.35 }), 0.73, 1.16, 0.04, 0, 0.06, 0.35, 0.04);
  for (const [y, hh] of [[1.33, 0.4], [0.55, 0.55]]) add(g, rbox(0.03, hh, 0.04, 0.012), CROMO(), [0.3, y + hh / 2, 0.4]);
  // ímãs coloridos
  bola(g, '#e63946', 0.03, -0.2, 1.6, 0.38, [1, 1, 0.5]);
  bola(g, '#ffd166', 0.03, -0.1, 1.5, 0.38, [1, 1, 0.5]);
  cx(g, '#ffffff', 0.14, 0.18, 0.01, -0.15, 0.9, 0.375, 0.004);
}
function fogao(g) {
  cx(g, M('#e9ecef', { roughness: 0.3, metalness: 0.2 }), 0.6, 0.86, 0.6, 0, 0.02, 0, 0.03);
  cx(g, M('#1b1d21', { roughness: 0.15 }), 0.58, 0.02, 0.58, 0, 0.88, 0, 0.01);
  for (const [x, z] of [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]]) {
    toro(g, '#3a3c40', 0.07, 0.012, [x, 0.91, z], [-Math.PI / 2, 0, 0]);
    ci(g, '#2a2c30', 0.04, 0.04, 0.02, x, 0.9, z, 24);
  }
  cx(g, M('#2a2d33', { roughness: 0.15 }), 0.48, 0.42, 0.02, 0, 0.2, 0.3, 0.02); // porta do forno
  add(g, rbox(0.42, 0.025, 0.03, 0.01), CROMO(), [0, 0.66, 0.33]);
  for (let i = 0; i < 4; i++) add(g, cylinder(0.022, 0.022, 0.03, 16), '#222', [-0.2 + i * 0.13, 0.76, 0.31], [Math.PI / 2, 0, 0]);
  // panela
  ci(g, '#d62828', 0.12, 0.11, 0.12, 0.14, 0.92, 0.13);
  add(g, rbox(0.18, 0.02, 0.03, 0.01), '#222', [0.3, 1.0, 0.13]);
}
function balcao(g, p) {
  const w = p.largura;
  cx(g, p.cor, w, 0.82, 0.6, 0, 0.06, 0, 0.03);
  cx(g, '#2a2a2a', w - 0.04, 0.06, 0.52, 0, 0, -0.02, 0.01);
  cx(g, M(p.tampo, { roughness: 0.25 }), w + 0.04, 0.05, 0.64, 0, 0.88, 0.01, 0.015);
  const n = Math.max(1, Math.round(w / 0.5));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w / n) * (i + 0.5);
    cx(g, p.cor, w / n - 0.03, 0.74, 0.02, x, 0.1, 0.3, 0.015);
    add(g, rbox(0.12, 0.02, 0.03, 0.008), CROMO(), [x, 0.76, 0.32]);
  }
  if (p.pia) {
    cx(g, M('#c9ced4', { roughness: 0.2, metalness: 0.6 }), 0.56, 0.02, 0.42, 0, 0.92, 0.0, 0.01);
    cx(g, M('#9aa1a9', { roughness: 0.2, metalness: 0.6 }), 0.46, 0.015, 0.32, 0, 0.925, 0.0, 0.008);
    ci(g, CROMO(), 0.022, 0.022, 0.32, 0, 0.93, -0.22, 16);
    add(g, cylinder(0.018, 0.018, 0.18, 16), CROMO(), [0, 1.24, -0.14], [Math.PI / 2, 0, 0]);
  }
  if (p.armarios) {
    add(g, new THREE.PlaneGeometry(w + 0.04, 0.62), matTex(texPiso('#ffffff', '#cdeefa'), (w + 0.04) / 0.3, 0.62 / 0.3, { roughness: 0.3 }), [0, 1.24, -0.29]);
    cx(g, p.cor, w + 0.04, 0.03, 0.62, 0, 0.9, -0.29, 0.01).scale.set(1, 1, 0.05);
    cx(g, p.cor, w, 0.7, 0.34, 0, 1.55, -0.13, 0.03);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (w / n) * (i + 0.5);
      cx(g, p.cor, w / n - 0.03, 0.64, 0.02, x, 1.58, 0.05, 0.015);
      add(g, rbox(0.1, 0.02, 0.03, 0.008), CROMO(), [x, 1.64, 0.07]);
    }
  }
  {
    // utensílios no balcão
    ci(g, '#f4a261', 0.09, 0.08, 0.22, w / 2 - 0.25, 0.93, -0.05);
    bola(g, '#e63946', 0.05, -w / 2 + 0.3, 0.98, 0.05);
    bola(g, '#ffd166', 0.05, -w / 2 + 0.38, 0.98, 0.1);
    bola(g, '#7cb518', 0.05, -w / 2 + 0.24, 0.98, 0.14);
    ci(g, '#ffffff', 0.13, 0.08, 0.05, -w / 2 + 0.31, 0.93, 0.08);
  }
}
function cadeira(g, p, x = 0, z = 0, giro = 0) {
  const c = new THREE.Group();
  c.position.set(x, 0, z);
  c.rotation.y = giro;
  g.add(c);
  for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) ci(c, p.madeira, 0.02, 0.018, 0.45, a, 0, b, 14);
  cx(c, p.assento, 0.44, 0.05, 0.44, 0, 0.45, 0, 0.02);
  cx(c, p.assento, 0.4, 0.06, 0.4, 0, 0.49, 0.01, 0.03);
  for (const a of [-0.18, 0.18]) ci(c, p.madeira, 0.018, 0.018, 0.48, a, 0.48, -0.19, 14);
  cx(c, p.madeira, 0.42, 0.16, 0.03, 0, 0.78, -0.19, 0.015);
}
function mesaJantar(g, p) {
  add(g, cylinder(0.55, 0.55, 0.05, 64), M(p.madeira, { roughness: 0.4 }), [0, 0.76, 0]);
  ci(g, p.madeira, 0.05, 0.06, 0.72, 0, 0.03, 0, 24);
  add(g, cylinder(0.25, 0.3, 0.04, 40), p.madeira, [0, 0.02, 0]);
  add(g, cylinder(0.3, 0.3, 0.005, 48), '#ffffff', [0, 0.79, 0], [0, 0, 0], [1, 1, 0.55]);
  ci(g, '#f4a261', 0.13, 0.08, 0.06, 0, 0.79, 0);
  bola(g, '#e63946', 0.045, -0.04, 0.88, 0.02);
  bola(g, '#7cb518', 0.045, 0.05, 0.88, -0.02);
  bola(g, '#ffd166', 0.045, 0.01, 0.9, 0.05);
  for (let i = 0; i < p.cadeiras; i++) {
    const a = (i / p.cadeiras) * Math.PI * 2 + Math.PI / 4;
    cadeira(g, p, Math.sin(a) * 0.72, Math.cos(a) * 0.72, a + Math.PI);
  }
}

const MOVEIS = {
  sofa: { label: 'Sofá', d: 'Sofá estofado com almofadas, braços arredondados e pés de madeira. Frente +Z.', fn: sofa, params: { cor: ['#3d5a80', 'estofado'], almofada: ['#4a6d99', 'assento e encosto'], detalhe: ['#ee6c4d', 'almofada decorativa'], largura: [2.2, 'largura (m)'] }, variants: { verde: { cor: '#386641', almofada: '#4c7a50' }, cinza: { cor: '#6c757d', almofada: '#868e96', detalhe: '#ffd166' }, mostarda: { cor: '#d39e00', almofada: '#e0ac16', detalhe: '#3d5a80' } } },
  mesa_centro: { label: 'Mesa de centro', d: 'Mesa oval de madeira com caneca, livro e fruta.', fn: mesaCentro },
  tv_rack: { label: 'TV com rack', d: 'Rack de madeira com TV de tela fina ligada (paisagem colorida), planta e enfeite.', fn: tvRack, params: { ligada: [true, 'tela acesa'] } },
  planta_vaso: { label: 'Planta no vaso', d: 'Planta de folhas largas num vaso redondo.', fn: planta, params: { vaso: ['#e76f51', 'cor do vaso'] }, variants: { branco: { vaso: '#f1f1f1' }, azul: { vaso: '#457b9d' } } },
  luminaria: { label: 'Luminária de chão', d: 'Luminária alta com cúpula acesa.', fn: luminaria, params: { cupula: ['#fefae0', 'cor da cúpula'] } },
  estante_livros: { label: 'Estante de livros', d: 'Estante de madeira com livros coloridos e enfeites. Fundo em -Z.', fn: estante },
  tapete: { label: 'Tapete', d: 'Tapete oval com borda.', fn: tapete, params: { cor: ['#e9c46a', 'cor'], borda: ['#e76f51', 'cor da borda'], largura: [2.6, 'largura'], fundo: [1.8, 'profundidade'] } },
  quadro: { label: 'Quadro', d: 'Quadro de parede com pintura colorida. O topo fica em y = 0 (posicione na altura da parede).', fn: quadro, params: { largura: [0.9, 'largura'], altura: [0.6, 'altura'], moldura: ['#2b2b2b', 'cor da moldura'], estilo: [0, '0, 1 ou 2'] } },
  cama_casal: { label: 'Cama de casal', d: 'Cama com cabeceira estofada, colchão, edredom, travesseiros e manta. Cabeceira em -Z.', fn: cama, params: { cabeceira: ['#b08968', 'cabeceira'], edredom: ['#8ecae6', 'edredom'], manta: ['#ffb703', 'manta nos pés'] }, variants: { rosa: { edredom: '#ffafcc', manta: '#cdb4db' }, verde: { edredom: '#95d5b2', manta: '#f4a261' } } },
  criado_mudo: { label: 'Criado-mudo', d: 'Mesinha de cabeceira com gaveta e abajur aceso.', fn: criadoMudo, params: { abajur: [true, 'abajur em cima'] } },
  guarda_roupa: { label: 'Guarda-roupa', d: 'Armário de duas portas com puxadores. Frente +Z.', fn: guardaRoupa, params: { cor: ['#f1e3d3', 'cor'] } },
  geladeira: { label: 'Geladeira', d: 'Geladeira duplex com puxadores, ímãs e bilhete. Frente +Z.', fn: geladeira, params: { cor: ['#e9ecef', 'cor'] }, variants: { inox: { cor: '#adb5bd' }, vermelha: { cor: '#d62828' } } },
  fogao: { label: 'Fogão', d: 'Fogão de 4 bocas com forno, botões e panela. Frente +Z.', fn: fogao },
  balcao_cozinha: { label: 'Balcão de cozinha', d: 'Balcão com portas, tampo de pedra, pia com torneira, armários de parede e frutas. Fundo em -Z.', fn: balcao, params: { largura: [2.4, 'largura'], cor: ['#90be6d', 'cor dos armários'], tampo: ['#f1f1ee', 'cor do tampo'], pia: [true, 'pia com torneira'], armarios: [true, 'armários de parede'] }, variants: { azul: { cor: '#7fb3d5' }, madeira: { cor: '#b08968', tampo: '#3a3a3a' } } },
  mesa_jantar: { label: 'Mesa de jantar', d: 'Mesa redonda com fruteira e cadeiras em volta.', fn: mesaJantar, params: { madeira: ['#9c6b3f', 'madeira'], assento: ['#e76f51', 'assento das cadeiras'], cadeiras: [4, 'número de cadeiras'] } },
};
for (const [id, m] of Object.entries(MOVEIS)) {
  register(id, { category: 'moveis', label: m.label, description: m.d, params: m.params || {}, variants: m.variants || {}, make(g, p) { m.fn(g, p); } });
}
const padrao = (id, extra = {}) => ({ ...Object.fromEntries(Object.entries(MOVEIS[id].params || {}).map(([k, v]) => [k, v[0]])), ...extra });
function movel(par, id, x, z, giro = 0, extra = {}, y = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = giro;
  par.add(g);
  MOVEIS[id].fn(g, padrao(id, extra));
  return g;
}

// =====================================================================================
// CASA COM INTERIOR (corte de casa de boneca)
// =====================================================================================

// Parede reta de (x1,z1) a (x2,z2) com vãos [{ c: centro ao longo da parede, w, base, h, tipo: 'porta'|'janela' }].
function parede(par, mat, x1, z1, x2, z2, H, esp, vaos = [], opt = {}) {
  const len = Math.hypot(x2 - x1, z2 - z1);
  const g = new THREE.Group();
  g.position.set((x1 + x2) / 2, opt.y || 0, (z1 + z2) / 2);
  g.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
  par.add(g);
  const vs = [...vaos].sort((a, b) => a.c - b.c);
  let ini = -len / 2;
  const peca = (a, b, y0, y1) => { if (b - a > 0.005 && y1 - y0 > 0.005) cx(g, mat, b - a, y1 - y0, esp, (a + b) / 2, y0, 0, 0.012); };
  for (const v of vs) {
    const a = v.c - v.w / 2, b = v.c + v.w / 2;
    peca(ini, a, 0, H);
    peca(a, b, v.base + v.h, H);
    peca(a, b, 0, v.base);
    ini = b;
    const moldura = opt.moldura || '#ffffff';
    // moldura dos dois lados
    for (const sz of [-1, 1]) {
      const zz = sz * (esp / 2 + 0.012);
      cx(g, moldura, v.w + 0.12, 0.06, 0.03, v.c, v.base + v.h, zz, 0.01);
      for (const sx of [-1, 1]) cx(g, moldura, 0.06, v.h, 0.03, v.c + sx * (v.w / 2 + 0.03), v.base, zz, 0.01);
      if (v.tipo === 'janela') cx(g, moldura, v.w + 0.2, 0.05, 0.1, v.c, v.base - 0.05, sz * (esp / 2 + 0.04), 0.015);
    }
    if (v.tipo === 'janela') {
      add(g, rbox(v.w, v.h, 0.02, 0.005), VIDRO(), [v.c, v.base + v.h / 2, 0]);
      cx(g, moldura, 0.04, v.h, 0.05, v.c, v.base, 0, 0.01);
      cx(g, moldura, v.w, 0.04, 0.05, v.c, v.base + v.h * 0.55, 0, 0.01);
      if (opt.cortina) for (const sx of [-1, 1]) {
        const ct = new THREE.Group();
        ct.position.set(v.c + sx * (v.w / 2 + 0.06), v.base - 0.12, -(esp / 2 + 0.08) * (opt.cortinaLado || 1));
        g.add(ct);
        for (let k = 0; k < 4; k++) add(ct, cylinder(0.05, 0.06, v.h + 0.32, 20), opt.cortina, [k * 0.07 * -sx, (v.h + 0.32) / 2, 0]);
      }
    } else if (v.tipo === 'porta' && opt.folha) {
      const f = new THREE.Group();
      const abre = v.abre ?? 1.2;
      f.position.set(v.c - v.w / 2, v.base, 0);
      f.rotation.y = abre;
      g.add(f);
      cx(f, opt.folha, v.w - 0.04, v.h - 0.02, 0.045, v.w / 2, 0, 0, 0.015);
      for (const y of [0.25, 1.15]) cx(f, M(opt.folha, { roughness: 0.4 }), v.w - 0.25, 0.75, 0.055, v.w / 2, y, 0, 0.02);
      bola(f, CROMO(), 0.035, v.w - 0.12, 1.0, 0.05);
    }
  }
  peca(ini, len / 2, 0, H);
  return g;
}

function casaInterior(g, p) {
  const W = 11, D = 7, H = 2.75, e = 0.16, yF = 0.22;
  const x0 = -W / 2, x1 = W / 2, z0 = -D / 2, z1 = D / 2;
  const xQ = -2.0, xC = 2.6; // paredes internas: quarto | sala | cozinha
  const corte = p.corte;
  const ext = M(p.parede, { roughness: 0.85 });
  const intM = M(p.paredeInterna, { roughness: 0.9 });

  // base e calçada
  cx(g, '#c9c2b3', W + 0.5, yF, D + 0.5, 0, 0, 0, 0.04);
  cx(g, '#d8d2c4', 2.2, 0.12, 1.4, (xQ + xC) / 2, 0, z1 + 0.9, 0.03);
  // pisos com textura
  const piso = (mat, xa, xb) => add(g, new THREE.PlaneGeometry(xb - xa, D), mat, [(xa + xb) / 2, yF + 0.004, 0], [-Math.PI / 2, 0, 0]);
  piso(matTex(texMadeira('#c08a55'), (xQ - x0) / 1.6, D / 1.6, { roughness: 0.55 }), x0, xQ);
  piso(matTex(texMadeira('#b5794a'), (xC - xQ) / 1.6, D / 1.6, { roughness: 0.5 }), xQ, xC);
  piso(matTex(texPiso('#f4f1ea', '#a8dadc'), (x1 - xC) / 1.2, D / 1.2, { roughness: 0.35 }), xC, x1);

  const G = new THREE.Group();
  G.position.y = yF;
  g.add(G);
  const op = { moldura: p.moldura, folha: p.porta };
  // parede do fundo (com janelas)
  parede(G, ext, x0, z0, x1, z0, H, e, [
    { c: (xC + x1) / 2 - 0.3, w: 1.2, base: 1.15, h: 0.95, tipo: 'janela' },
  ], { ...op, cortina: p.cortina, cortinaLado: -1 });
  // laterais
  parede(G, ext, x0, z1, x0, z0, H, e, [{ c: -0.6, w: 1.2, base: 0.95, h: 1.2, tipo: 'janela' }], { ...op, cortina: p.cortina, cortinaLado: -1 });
  parede(G, ext, x1, z0, x1, z1, H, e, [{ c: 0.8, w: 0.9, base: 0, h: 2.1, tipo: 'porta', abre: -1.0 }], op);
  // internas com portas
  parede(G, intM, xQ, z1, xQ, z0, H, e * 0.8, [{ c: -2.2, w: 0.85, base: 0, h: 2.1, tipo: 'porta', abre: 1.3 }], op);
  parede(G, intM, xC, z0, xC, z1, H, e * 0.8, [{ c: -1.9, w: 1.0, base: 0, h: 2.15, tipo: 'porta' }], op);
  // frente (some no corte)
  if (corte === 'nenhum' || corte === 'teto') {
    parede(G, ext, x1, z1, x0, z1, H, e, [
      { c: -(x1 + xC) / 2 + 0.0, w: 1.2, base: 0.95, h: 1.2, tipo: 'janela' },
      { c: -((xQ + xC) / 2) - 0.6, w: 1.0, base: 0, h: 2.15, tipo: 'porta', abre: -0.9 },
      { c: -((xQ + xC) / 2) + 0.9, w: 1.3, base: 0.9, h: 1.25, tipo: 'janela' },
      { c: -(x0 + xQ) / 2, w: 1.3, base: 0.95, h: 1.2, tipo: 'janela' },
    ], op);
    // floreiras na frente
    for (const x of [(x0 + xQ) / 2, (xC + x1) / 2]) {
      cx(g, '#9c6644', 1.4, 0.3, 0.3, x, yF, z1 + 0.32, 0.04);
      for (let i = 0; i < 5; i++) bola(g, ['#ff5d8f', '#ffd166', '#ffffff', '#ff8fab', '#f77f00'][i], 0.09, x - 0.5 + i * 0.25, yF + 0.38, z1 + 0.32);
    }
  } else {
    // borda do corte: mureta baixa com rodapé só para "fechar" o piso
    cx(G, ext, W, 0.12, e, 0, 0, z1, 0.02);
  }
  // pintura de destaque (parede do fundo da sala) e rodapés
  cx(G, p.destaque, xC - xQ - e, H - 0.02, 0.02, (xQ + xC) / 2, 0, z0 + e / 2 + 0.012, 0.005);
  for (const [xa, xb] of [[x0, xQ], [xQ, xC], [xC, x1]]) cx(G, '#ffffff', xb - xa - e, 0.1, 0.025, (xa + xb) / 2, 0, z0 + e / 2 + 0.03, 0.008);

  // teto / telhado
  if (corte === 'nenhum') {
    cx(G, '#f7f3ea', W + 0.1, 0.12, D + 0.1, 0, H, 0, 0.03);
    const tel = new THREE.Group();
    tel.position.y = H + 0.12;
    G.add(tel);
    const over = 0.45, alt = 1.6;
    const sh = new THREE.Shape();
    sh.moveTo(-D / 2, 0);
    sh.lineTo(D / 2, 0);
    sh.lineTo(0, alt);
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: W - 0.02, bevelEnabled: false });
    geo.translate(0, 0, -(W - 0.02) / 2);
    geo.rotateY(Math.PI / 2);
    add(tel, geo, ext);
    const a = Math.atan2(alt, D / 2);
    const lado = (D / 2 + over) / Math.cos(a);
    const telha = M(p.telhado, { roughness: 0.7 });
    const corFileira = M('#' + new THREE.Color(p.telhado).offsetHSL(0, 0, -0.07).getHexString(), { roughness: 0.6 });
    for (const sz of [-1, 1]) {
      const agua = new THREE.Group();
      agua.position.set(0, alt + 0.06, 0);
      agua.rotation.x = sz * a;
      tel.add(agua);
      cx(agua, telha, W + 2 * over, 0.1, lado, 0, -0.05, sz * lado / 2, 0.04);
      for (let i = 1; i < 8; i++) add(agua, rbox(W + 2 * over, 0.035, 0.07, 0.016), corFileira, [0, 0.055, sz * (lado * i) / 8]);
    }
    cx(tel, telha, W + 2 * over, 0.14, 0.3, 0, alt + 0.02, 0, 0.06);
    cx(tel, '#b04a2e', 0.7, 1.3, 0.7, -W / 4, 0.4, -D / 6, 0.05); // chaminé
  }

  // ----- QUARTO -----
  const xq = (x0 + xQ) / 2;
  movel(G, 'cama_casal', xq + 0.2, z0 + e / 2 + 1.12, 0, { edredom: p.edredom });
  movel(G, 'criado_mudo', xq + 0.2 - 1.2, z0 + 0.35, 0);
  movel(G, 'criado_mudo', xq + 0.2 + 1.2, z0 + 0.35, 0, { abajur: true });
  movel(G, 'guarda_roupa', x0 + e / 2 + 0.32, z1 - 1.3, Math.PI / 2);
  movel(G, 'tapete', xq + 0.2, z0 + 2.6, 0, { cor: '#cdb4db', borda: '#ffafcc', largura: 2.2, fundo: 1.3 });
  movel(G, 'quadro', xq + 0.2, z0 + e / 2 + 0.03, 0, { largura: 1.0, altura: 0.55, estilo: 2 }, 2.45);
  movel(G, 'planta_vaso', xQ - 0.4, z1 - 0.5, 0, { vaso: '#f1f1f1' });
  // ----- SALA -----
  const xs = (xQ + xC) / 2;
  movel(G, 'sofa', xs + 0.15, z0 + e / 2 + 0.5, 0, { cor: p.sofa, almofada: new THREE.Color(p.sofa).offsetHSL(0, 0, 0.07).getStyle(), largura: 2.4 });
  movel(G, 'tapete', xs + 0.15, z0 + 2.1, 0, { largura: 2.8, fundo: 1.9 });
  movel(G, 'mesa_centro', xs + 0.15, z0 + 2.05, 0);
  movel(G, 'tv_rack', xQ + e / 2 + 0.25, z0 + 2.3, Math.PI / 2);
  movel(G, 'luminaria', xC - 0.45, z0 + 0.45, 0);
  movel(G, 'planta_vaso', xs - 1.35, z0 + 0.4, 0);
  movel(G, 'quadro', xs - 0.45, z0 + e / 2 + 0.04, 0, { largura: 0.75, altura: 0.55, estilo: 0 }, 2.35);
  movel(G, 'quadro', xs + 0.6, z0 + e / 2 + 0.04, 0, { largura: 0.55, altura: 0.7, estilo: 1 }, 2.45);
  movel(G, 'estante_livros', xC - e / 2 - 0.2, z1 - 1.2, -Math.PI / 2);
  // ----- COZINHA -----
  const xk = (xC + x1) / 2;
  movel(G, 'balcao_cozinha', xk - 0.3, z0 + e / 2 + 0.31, 0, { largura: 1.9, cor: p.cozinha, armarios: false });
  movel(G, 'fogao', xk + 0.95, z0 + e / 2 + 0.31, 0);
  movel(G, 'geladeira', x1 - e / 2 - 0.4, z0 + 1.55, -Math.PI / 2);
  movel(G, 'mesa_jantar', xk, z0 + 3.4, 0, { cadeiras: 3, assento: p.cozinha });
  // luzes de teto (pendentes) só quando há teto
  if (corte === 'nenhum') {
    for (const x of [xq, xs, xk]) bola(G, LUZ('#fff4d0', 1.2), 0.12, x, H - 0.25, 0);
  }
}

register('casa_interior', {
  category: 'casas',
  label: 'Casa com interior',
  description: 'Casa térrea de 11 × 7 m com quarto (cama, criados-mudos, guarda-roupa, quadro), sala (sofá, TV ligada, tapete, mesa de centro, estante, luminária, plantas) e cozinha (balcão com pia, fogão, geladeira, mesa redonda). Pisos de madeira e azulejo, janelas de vidro com cortina, portas com folha. corte: "frente" (casa de boneca: sem parede da frente e sem telhado, câmera em +Z vê tudo por dentro), "teto" (sem telhado: vista de cima) ou "nenhum" (casa fechada com telhado). Paredes internas: quarto x < -2, sala -2..2,6, cozinha x > 2,6; piso em y = 0,22.',
  params: {
    corte: ['frente', 'frente | teto | nenhum'],
    parede: ['#fdf0d5', 'parede externa'],
    paredeInterna: ['#fffaf0', 'paredes internas'],
    destaque: ['#a8dadc', 'parede de destaque da sala'],
    telhado: ['#c8553d', 'telhas'],
    moldura: ['#ffffff', 'portas e janelas'],
    porta: ['#8d5b34', 'folha das portas'],
    cortina: ['#ffd6a5', 'cortinas'],
    sofa: ['#3d5a80', 'sofá'],
    edredom: ['#8ecae6', 'edredom'],
    cozinha: ['#90be6d', 'armários da cozinha'],
  },
  variants: {
    fechada: { corte: 'nenhum' },
    vista_de_cima: { corte: 'teto' },
    rosa: { parede: '#ffe5ec', destaque: '#ffc8dd', sofa: '#6d597a', cozinha: '#f4a261' },
    azul: { parede: '#e0f0ff', destaque: '#ffd166', sofa: '#e76f51', cozinha: '#7fb3d5', telhado: '#7b8794' },
  },
  make(g, p) { casaInterior(g, p); },
});

// Os carros antigos (carro_sedan, carro_hatch) passam a usar o modelo detalhado, com os mesmos parâmetros.
register('carro_sedan', {
  category: 'veiculos',
  label: 'Carro sedã',
  description: 'Carro de passeio detalhado (mesmo modelo do carro_detalhado tipo sedan). Rodas giram ao mover.',
  params: { color: ['#d9473a', 'cor da carroceria'], taxi: [false, 'luminoso de táxi no teto'] },
  variants: { azul: { color: '#3d6fb6' }, branco: { color: '#f2f2f2' }, taxi: { color: '#f2c94c', taxi: true }, verde: { color: '#4f9d5a' } },
  make(g, p) { carroDetalhado(g, { tipo: 'sedan', cor: p.color, interior: '#3a3d44', aro: '#cfd4da', taxi: p.taxi, policia: false }); },
});
register('carro_hatch', {
  category: 'veiculos',
  label: 'Carro hatch',
  description: 'Carro compacto detalhado (mesmo modelo do carro_detalhado tipo hatch).',
  params: { color: ['#3d6fb6', 'cor da carroceria'] },
  variants: { vermelho: { color: '#d9473a' }, amarelo: { color: '#f2c94c' }, preto: { color: '#2f3338' } },
  make(g, p) { carroDetalhado(g, { tipo: 'hatch', cor: p.color, interior: '#3a3d44', aro: '#cfd4da', taxi: false, policia: false }); },
});
