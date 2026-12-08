// Paisagens 3D completas: chão com manchas e relevo, vegetação densa, construções e horizonte (chapadas, morros, lago).
// Um asset só monta o mundo inteiro em volta da ação, de 0 até ~600 m, com tudo instanciado (leve para renderizar).
// "livre": círculos [x, z, raio] (no espaço do asset) onde nada alto é colocado — a área da ação e o caminho da câmera.
// Feito para o estilo "boneco 2D em mundo 3D": o cenário é 3D de verdade; os bonecos continuam desenhados.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { register, CATEGORIES } from './kit.js';

CATEGORIES.paisagens = 'Paisagens 3D completas (com horizonte)';
const temDOM = typeof document !== 'undefined';

// ---------- sorteio e ruído ----------
function sorteio(seed) { let x = (seed * 2654435761) >>> 0 || 1; return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296); }
function ruido(seed) {
  const h = (i, j) => { let n = (i * 374761393 + j * 668265263 + seed * 982451653) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const s = (t) => t * t * (3 - 2 * t);
  const v = (x, z) => {
    const i = Math.floor(x), j = Math.floor(z), fx = s(x - i), fz = s(z - j);
    const a = h(i, j), b = h(i + 1, j), c = h(i, j + 1), d = h(i + 1, j + 1);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  };
  return (x, z) => v(x, z) * 0.55 + v(x * 2.1 + 17, z * 2.1 - 9) * 0.3 + v(x * 4.7 - 5, z * 4.7 + 3) * 0.15;
}
const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// ---------- geometria com cor por vértice ----------
const C = new THREE.Color();
const M4 = new THREE.Matrix4();
const Q = new THREE.Quaternion();
const V1 = new THREE.Vector3();
const V2 = new THREE.Vector3();
const CIMA = new THREE.Vector3(0, 1, 0);

// prepara uma peça: sem índice, sem uv, com cor, já transformada
function peca(geo, cor, { pos = [0, 0, 0], rot = [0, 0, 0], esc = [1, 1, 1], quat = null, cores = null } = {}) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  if (g.attributes.uv1) g.deleteAttribute('uv1');
  const q = quat || Q.setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2]));
  M4.compose(V1.set(pos[0], pos[1], pos[2]), q, V2.set(esc[0], esc[1], esc[2]));
  g.applyMatrix4(M4);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  const p = g.attributes.position;
  // com função de cor: uma cor por triângulo (pelo centro dele), para listras e faixas nítidas
  for (let i = 0; i < n; i += 3) {
    if (cores) {
      const cx = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, cy = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, cz = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
      C.set(cores(cx, cy, cz, i));
    } else C.set(cor);
    for (let k = i; k < i + 3 && k < n; k++) { arr[k * 3] = C.r; arr[k * 3 + 1] = C.g; arr[k * 3 + 2] = C.b; }
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}
const junta = (lista) => mergeGeometries(lista.filter(Boolean), false);
// cilindro de a até b
function haste(a, b, r0, r1, cor, seg = 6) {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const len = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(CIMA, d.normalize());
  const meio = va.clone().add(vb).multiplyScalar(0.5);
  return peca(new THREE.CylinderGeometry(r1, r0, len, seg), cor, { pos: [meio.x, meio.y, meio.z], quat: q });
}
const matV = (extra = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, ...extra });

// muitas cópias de uma geometria; lista = [{x,y,z,s,sy,ry,rx,rz,cor}]
function espalha(g, geo, lista, { sombra = true, mat = null } = {}) {
  if (!lista.length) return null;
  const im = new THREE.InstancedMesh(geo, mat || matV(), lista.length);
  const cor = new THREE.Color();
  lista.forEach((o, i) => {
    Q.setFromEuler(new THREE.Euler(o.rx || 0, o.ry || 0, o.rz || 0));
    const s = o.s ?? 1;
    M4.compose(V1.set(o.x, o.y || 0, o.z), Q, V2.set(o.sx ?? s, o.sy ?? s, o.sz ?? s));
    im.setMatrixAt(i, M4);
    im.setColorAt(i, cor.set(o.cor || '#ffffff'));
  });
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.computeBoundingSphere();
  if (!sombra) im.userData.semSombra = true;
  g.add(im);
  return im;
}

// ---------- lugar livre ----------
function criaLivre(livre, raio0) {
  const L = (livre || []).map((c) => [+c[0] || 0, +c[1] || 0, +c[2] || 3]);
  return (x, z, folga = 0, comRaio0 = true) => {
    if (comRaio0 && Math.hypot(x, z) < raio0 + folga) return false;
    for (const [lx, lz, lr] of L) if (Math.hypot(x - lx, z - lz) < lr + folga) return false;
    return true;
  };
}
// pontos num anel, mais densos perto
function pontos(r, n, rmin, rmax, ok, folga = 1, exp = 1.4) {
  const out = [];
  let tent = 0;
  while (out.length < n && tent < n * 12) {
    tent++;
    const a = r() * Math.PI * 2;
    const d = rmin + (rmax - rmin) * Math.pow(r(), exp);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (ok(x, z, folga)) out.push({ x, z, d });
  }
  return out;
}

// ---------- relevo e chão ----------
function criaRelevo(seed, plano = 55, amp = 5) {
  const n = ruido(seed + 11);
  return (x, z) => {
    const d = Math.hypot(x, z);
    if (d < plano) return 0;
    return suave(plano, plano + 110, d) * (n(x / 70, z / 70) - 0.35) * amp * 2;
  };
}
function texturaDetalhe(seed, tons) {
  if (!temDOM) return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  const r = sorteio(seed);
  for (let i = 0; i < 5000; i++) {
    const t = tons[Math.floor(r() * tons.length)];
    g.fillStyle = t; g.globalAlpha = 0.1 + r() * 0.22;
    const x = r() * 256, y = r() * 256, w = 0.6 + r() * 1.6;
    if (r() < 0.55) g.fillRect(x, y, w, w * (1 + r() * 4)); // fiapos de capim
    else { g.beginPath(); g.arc(x, y, w, 0, 7); g.fill(); }
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}
// chão grande com manchas (cores por ruído) + relevo longe + textura fina repetida
function chaoMalha(g, { seed, relevo, paleta, livre = [], clareira = null, raio = 700, seg = 170, tons = ['#6b5a3a', '#e9e1b8', '#8a7a40'], faixas = [] }) {
  const geo = new THREE.PlaneGeometry(raio * 2, raio * 2, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  const n1 = ruido(seed + 1), n2 = ruido(seed + 2);
  const cor = new Float32Array(p.count * 3);
  const ca = new THREE.Color(), cb = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, relevo(x, z));
    const v = n1(x / 28, z / 28);
    const w = n2(x / 9, z / 9);
    // paleta: [[limite, cor], ...] por ruído
    let k = 0;
    while (k < paleta.length - 1 && v > paleta[k][0]) k++;
    ca.set(paleta[k][1]);
    cb.set(paleta[Math.min(paleta.length - 1, k + 1)][1]);
    ca.lerp(cb, suave(0.35, 0.75, w) * 0.5);
    if (clareira) {
      let m = 0;
      for (const [lx, lz, lr] of livre) m = Math.max(m, 1 - suave(lr * 0.6, lr * 1.25, Math.hypot(x - lx, z - lz)));
      if (m > 0) ca.lerp(cb.set(clareira), m * 0.85);
    }
    for (const f of faixas) { const m = f(x, z); if (m) ca.lerp(cb.set(m[0]), m[1]); }
    cor[i * 3] = ca.r; cor[i * 3 + 1] = ca.g; cor[i * 3 + 2] = ca.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
  geo.computeVertexNormals();
  const tex = texturaDetalhe(seed, tons);
  if (tex) tex.repeat.set(raio / 3, raio / 3);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, map: tex }));
  m.userData.semSombraPropria = true;
  g.add(m);
  return m;
}

// ---------- vegetação do cerrado ----------
const FOLHAS = ['#6f8f3a', '#7d9c41', '#5f8034', '#8aa548', '#6a8a3c'];
function arvoreTorta(r, copa, tronco = '#5d4330') {
  const pecas = [];
  const h = 2.2 + r() * 1.4;
  const ang = r() * 6;
  const lean = 0.25 + r() * 0.35;
  const p1 = [Math.cos(ang) * lean, h * 0.55, Math.sin(ang) * lean];
  const p2 = [p1[0] - Math.cos(ang) * lean * 0.8, h, p1[2] - Math.sin(ang) * lean * 0.6];
  pecas.push(haste([0, 0, 0], p1, 0.16, 0.12, tronco), haste(p1, p2, 0.12, 0.08, tronco));
  const nG = 2 + Math.floor(r() * 3);
  for (let k = 0; k < nG; k++) {
    const a = ang + (k / nG) * Math.PI * 2 + r();
    const L = 0.8 + r() * 1.1;
    const pa = (k % 2 ? p1 : p2);
    const pt = [pa[0] + Math.cos(a) * L, pa[1] + 0.5 + r() * 0.7, pa[2] + Math.sin(a) * L];
    pecas.push(haste(pa, pt, 0.07, 0.04, tronco, 5));
    const s = 0.75 + r() * 0.6;
    pecas.push(peca(new THREE.IcosahedronGeometry(1, 0), copa[k % copa.length], { pos: [pt[0], pt[1] + 0.2, pt[2]], esc: [s * 1.25, s * 0.55, s * 1.15], rot: [0, r() * 3, 0] }));
  }
  const s = 1 + r() * 0.5;
  pecas.push(peca(new THREE.IcosahedronGeometry(1, 0), copa[0], { pos: [p2[0], p2[1] + 0.35, p2[2]], esc: [s * 1.5, s * 0.6, s * 1.4], rot: [0, r() * 3, 0] }));
  return junta(pecas);
}
function moita(r, cores) {
  const pecas = [];
  const n = 3 + Math.floor(r() * 3);
  for (let k = 0; k < n; k++) {
    const a = r() * 6, d = r() * 0.5, s = 0.35 + r() * 0.35;
    pecas.push(peca(new THREE.IcosahedronGeometry(1, 0), cores[k % cores.length], { pos: [Math.cos(a) * d, s * 0.7, Math.sin(a) * d], esc: [s, s * 0.85, s], rot: [r(), r() * 3, 0] }));
  }
  return junta(pecas);
}
function tufo(r, cores) {
  const pecas = [];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + r();
    const h = 0.35 + r() * 0.45;
    pecas.push(peca(new THREE.ConeGeometry(0.04, h, 3, 1, true), cores[k % cores.length], { pos: [Math.cos(a) * 0.06, h / 2, Math.sin(a) * 0.06], rot: [Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45] }));
  }
  return junta(pecas);
}
function cupinzeiro(r) {
  const cor = (x, y) => (y > 0.9 ? '#c97b4a' : '#a9582f');
  const pecas = [peca(new THREE.ConeGeometry(0.45, 1.5, 7), null, { pos: [0, 0.75, 0], cores: cor })];
  for (let k = 0; k < 2; k++) {
    const a = r() * 6, h = 0.6 + r() * 0.5;
    pecas.push(peca(new THREE.ConeGeometry(0.22, h, 6), null, { pos: [Math.cos(a) * 0.3, h / 2, Math.sin(a) * 0.3], cores: cor }));
  }
  return junta(pecas);
}
function buriti(r) {
  const h = 9 + r() * 3;
  const pecas = [peca(new THREE.CylinderGeometry(0.22, 0.3, h, 7), '#8a7458', { pos: [0, h / 2, 0] })];
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * Math.PI * 2;
    pecas.push(peca(new THREE.ConeGeometry(0.9, 3.2, 4), k % 2 ? '#4f8a3a' : '#5d9a44', { pos: [Math.cos(a) * 1.3, h + 0.2, Math.sin(a) * 1.3], rot: [Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25], esc: [1, 1, 0.25] }));
  }
  return junta(pecas);
}
function pedra() { return peca(new THREE.DodecahedronGeometry(1, 0), '#9a8f80'); }

// chapada (morro de topo plano) com faixas de rocha vermelha e topo verde
function chapada(r, w, d, h, topo = '#7f9b4c') {
  const geo = new THREE.CylinderGeometry(1, 1.25, 1, 11, 4).toNonIndexed();
  geo.deleteAttribute('uv');
  const p = geo.attributes.position;
  const nn = ruido(Math.floor(r() * 1000));
  const cores = new Float32Array(p.count * 3);
  const faixas = ['#b8643a', '#c97a48', '#a85a34', '#d08a55'];
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + (nn(Math.cos(a) * 2 + 3, Math.sin(a) * 2 + 3) - 0.5) * 0.35;
    x *= k; z *= k;
    p.setXYZ(i, x * w, (y + 0.5) * h, z * d);
    const yy = y + 0.5;
    C.set(yy > 0.97 ? topo : faixas[Math.floor(yy * 7 + nn(a, yy * 3) * 2) % faixas.length]);
    if (yy < 0.25) C.lerp(new THREE.Color('#8f7d4a'), 0.5);
    cores[i * 3] = C.r; cores[i * 3 + 1] = C.g; cores[i * 3 + 2] = C.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  geo.computeVertexNormals();
  // saia de encosta (talude com mato)
  const saia = peca(new THREE.CylinderGeometry(1.25, 1.9, 1, 11, 1), null, { esc: [w, h * 0.32, d], pos: [0, h * 0.16 - 0.5, 0], cores: (x, y) => (y > h * 0.25 ? '#8c8a4a' : '#7a8f45') });
  return junta([geo, saia]);
}

// ---------- horizonte: anel de chapadas + serras azuladas ----------
function horizonte(g, r, relevo, { rmin = 170, rmax = 300, n = 16, topo = '#7f9b4c', evita = null, serra = true } = {}) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.25;
    const d = rmin + r() * (rmax - rmin);
    const x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (evita && !evita(x, z)) continue;
    const w = 30 + r() * 40, dd = 18 + r() * 22, h = 22 + r() * 30;
    const m = new THREE.Mesh(chapada(r, w, dd, h, topo), matV());
    m.position.set(x, relevo(x, z) - 3, z);
    m.rotation.y = -a + Math.PI / 2 + (r() - 0.5) * 0.6;
    m.userData.semSombra = true;
    g.add(m);
  }
  if (serra) {
    const cores = ['#9db5c6', '#a9bfcd', '#94adc0'];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + r() * 0.3;
      const d = 470 + r() * 90;
      const s = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: cores[i % 3], roughness: 1, flatShading: true, fog: false }));
      s.scale.set(140 + r() * 120, 30 + r() * 35, 60 + r() * 40);
      s.position.set(Math.cos(a) * d, -4, Math.sin(a) * d);
      s.rotation.y = -a + Math.PI / 2;
      s.userData.semSombra = true;
      g.add(s);
    }
  }
}

// aves planando (urubus) — vivas e baratas
function aves(g, r, n = 5, centro = [0, -40]) {
  const lista = [];
  const geoA = new THREE.BufferGeometry();
  geoA.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.9, 0.18, -0.25, 0, 0, -0.4, 0, 0, 0, 0, 0, -0.4, 0.9, 0.18, -0.25], 3));
  geoA.computeVertexNormals();
  const mat = new THREE.MeshBasicMaterial({ color: '#2b2622', side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) {
    const a = new THREE.Mesh(geoA, mat);
    a.scale.setScalar(1.6 + r());
    a.userData.semSombra = true;
    g.add(a);
    lista.push({ m: a, raio: 18 + r() * 20, alt: 24 + r() * 16, vel: 0.12 + r() * 0.1, fase: r() * 6, cx: centro[0] + (r() - 0.5) * 30, cz: centro[1] + (r() - 0.5) * 30 });
  }
  return (t) => {
    for (const b of lista) {
      const a = b.fase + t * b.vel;
      b.m.position.set(b.cx + Math.cos(a) * b.raio, b.alt + Math.sin(t * 0.7 + b.fase) * 1.5, b.cz + Math.sin(a) * b.raio);
      b.m.rotation.set(0, -a, Math.sin(t * 3 + b.fase) * 0.15);
    }
  };
}

// estrada de terra (faixa com trilhas de pneu) seguindo pontos [x,z]
function estrada(g, pts, relevo, largura = 4, cor = '#b0613a') {
  const curva = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const N = Math.max(20, Math.round(curva.getLength() / 2));
  const faixa = (lat0, lat1, y, c) => {
    const pos = [], col = [];
    C.set(c);
    for (let i = 0; i < N; i++) {
      const a = curva.getPoint(i / N), b = curva.getPoint((i + 1) / N);
      const t = new THREE.Vector3().subVectors(b, a).normalize();
      const nx = -t.z, nz = t.x;
      const q = (pt, l) => [pt.x + nx * l, relevo(pt.x + nx * l, pt.z + nz * l) + y, pt.z + nz * l];
      const A0 = q(a, lat0), A1 = q(a, lat1), B0 = q(b, lat0), B1 = q(b, lat1);
      pos.push(...A0, ...B0, ...A1, ...A1, ...B0, ...B1);
      for (let k = 0; k < 6; k++) col.push(C.r, C.g, C.b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    return geo;
  };
  const geo = junta([
    faixa(-largura / 2 - 0.5, -largura / 2, 0.015, '#a08a50'),
    faixa(largura / 2, largura / 2 + 0.5, 0.015, '#a08a50'),
    faixa(-largura / 2, largura / 2, 0.02, cor),
    faixa(-1.05, -0.7, 0.026, '#8f4b2c'),
    faixa(0.7, 1.05, 0.026, '#8f4b2c'),
  ]);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
  g.add(m);
  return curva;
}

// mato do cerrado espalhado; devolve contagem
function cerradoMato(g, r, relevo, ok, { rmin = 0, rmax = 170, arvores = 420, moitas = 650, tufos = 3800, cupins = 70, pedras = 90, ipes = true, buritis = null } = {}) {
  // árvores tortas: 5 formatos + ipês amarelos e roxos
  const formatos = [0, 1, 2, 3, 4].map((k) => arvoreTorta(sorteio(100 + k), [FOLHAS[k], FOLHAS[(k + 2) % 5]]));
  if (ipes) {
    formatos.push(arvoreTorta(sorteio(301), ['#f2c230', '#f5d04a'], '#4a3626'));
    formatos.push(arvoreTorta(sorteio(302), ['#d46aa8', '#e07fb8'], '#4a3626'));
  }
  const pts = pontos(r, arvores, Math.max(rmin, 10), rmax, ok, 2.6, 1.15);
  const grupos = formatos.map(() => []);
  pts.forEach((p, i) => {
    const k = ipes && i % 13 === 5 ? 5 + (i % 2) : i % 5;
    const s = 0.6 + r() * 0.5 + (p.d > 60 ? 0.35 : 0);
    grupos[k].push({ x: p.x, y: relevo(p.x, p.z), z: p.z, s, sy: s * (0.85 + r() * 0.3), ry: r() * 6, cor: k < 5 ? ['#ffffff', '#f0f4e0', '#e8ecd0', '#f8f0d8'][i % 4] : '#ffffff' });
  });
  formatos.forEach((geo, k) => espalha(g, geo, grupos[k], { sombra: true }));
  // moitas
  const mo = [moita(sorteio(7), ['#6e8c3a', '#7f9a44']), moita(sorteio(8), ['#5d7d33', '#88a04a', '#9a9a4a'])];
  const mp = pontos(r, moitas, Math.max(rmin, 3), rmax * 0.8, ok, 0.8, 1.5);
  mo.forEach((geo, k) => espalha(g, geo, mp.filter((_, i) => i % 2 === k).map((p) => ({ x: p.x, y: relevo(p.x, p.z), z: p.z, s: 0.7 + r() * 0.9, ry: r() * 6, cor: ['#ffffff', '#f2e8c8', '#e0e8c8'][Math.floor(r() * 3)] })), { sombra: true }));
  // capim em tufos (não fazem sombra)
  const tf = [tufo(sorteio(21), ['#d9c46a', '#c8b056', '#e3d07c']), tufo(sorteio(22), ['#a6b552', '#c6b860', '#94a64a'])];
  const tp = pontos(r, tufos, Math.max(rmin, 1.4), Math.min(rmax, 70), (x, z, f) => ok(x, z, f, false) && Math.hypot(x, z) > 1.4, 0.15, 1.25);
  tf.forEach((geo, k) => espalha(g, geo, tp.filter((_, i) => i % 2 === k).map((p) => ({ x: p.x, y: relevo(p.x, p.z), z: p.z, s: 0.8 + r() * 0.9, ry: r() * 6 })), { sombra: false }));
  // cupinzeiros e pedras
  espalha(g, cupinzeiro(sorteio(31)), pontos(r, cupins, Math.max(rmin, 4), rmax * 0.7, ok, 1).map((p) => ({ x: p.x, y: relevo(p.x, p.z), z: p.z, s: 0.7 + r() * 0.9, ry: r() * 6 })));
  espalha(g, pedra(), pontos(r, pedras, Math.max(rmin, 3), rmax * 0.7, ok, 0.5).map((p) => ({ x: p.x, y: relevo(p.x, p.z) + 0.05, z: p.z, s: 0.25 + r() * 0.5, sy: 0.2 + r() * 0.3, ry: r() * 6, rx: r() })));
  // vereda de buritis
  if (buritis) {
    const lista = [];
    for (let i = 0; i < buritis.n; i++) {
      const t = i / buritis.n;
      const x = buritis.de[0] + (buritis.para[0] - buritis.de[0]) * t + (r() - 0.5) * 8;
      const z = buritis.de[1] + (buritis.para[1] - buritis.de[1]) * t + (r() - 0.5) * 8;
      if (ok(x, z, 3)) lista.push({ x, y: relevo(x, z), z, s: 0.8 + r() * 0.5, ry: r() * 6 });
    }
    espalha(g, buriti(sorteio(41)), lista);
  }
}

// ---------- PAISAGEM: cerrado ----------
register('paisagem_cerrado', {
  category: 'paisagens',
  label: 'Cerrado completo (até o horizonte)',
  description: 'Mundo inteiro de cerrado: chão de capim seco e terra vermelha com relevo, árvores tortas, ipês, moitas, tufos de capim, cupinzeiros, pedras, vereda de buritis, estrada de terra com cerca, urubus planando e chapadas vermelhas + serras azuladas no horizonte. livre=[[x,z,r]] deixa a área da ação e o caminho da câmera vazios.',
  params: {
    livre: [[[0, 0, 4]], 'círculos [x,z,raio] sem nada alto (ação e câmera)'],
    raio0: [5, 'raio sem árvores em volta da origem'],
    clareira: [true, 'pinta a área livre de terra vermelha'],
    estrada: [[[-60, 30], [-20, 12], [10, 8], [40, -10], [120, -40]], 'pontos [x,z] da estrada de terra (ou [] para nenhuma)'],
    cerca: [true, 'cerca de arame ao lado da estrada'],
    densidade: [1, 'multiplica a quantidade de mato'],
    aves: [4, 'urubus planando'],
    seed: [1, 'semente'],
  },
  variants: { ralo: { densidade: 0.55 }, sem_estrada: { estrada: [] } },
  make(g, p) {
    const r = sorteio(p.seed);
    const relevo = criaRelevo(p.seed, 55, 4.5);
    const ok = criaLivre(p.livre, p.raio0);
    const estradaPts = p.estrada || [];
    const naEstrada = (x, z) => {
      for (let i = 0; i + 1 < estradaPts.length; i++) {
        const [ax, az] = estradaPts[i], [bx2, bz] = estradaPts[i + 1];
        const dx = bx2 - ax, dz = bz - az, L2 = dx * dx + dz * dz;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
        if (Math.hypot(x - ax - dx * t, z - az - dz * t) < 3.8) return true;
      }
      return false;
    };
    const ok2 = (x, z, f, c) => ok(x, z, f, c) && !naEstrada(x, z);
    chaoMalha(g, {
      seed: p.seed, relevo, livre: (p.livre || []), clareira: p.clareira ? '#b5693e' : null,
      paleta: [[0.38, '#b9a456'], [0.5, '#a79a4c'], [0.62, '#8fa04a'], [0.72, '#c2a960'], [1, '#b36a3e']],
      tons: ['#5d4a2a', '#efe5b5', '#8b7b3a', '#a0522d'],
    });
    if (estradaPts.length > 1) {
      const curva = estrada(g, estradaPts, relevo);
      if (p.cerca) {
        const postes = [];
        const fios = [];
        const L = curva.getLength();
        for (let s = 0; s < L; s += 3) {
          const a = curva.getPointAt(s / L), t = curva.getTangentAt(s / L);
          const x = a.x - t.z * 3.4, z = a.z + t.x * 3.4;
          if (!ok(x, z, 0.5, false)) continue;
          postes.push({ x, y: relevo(x, z), z, s: 1, ry: r() });
          if (postes.length > 1) {
            const b = postes[postes.length - 2];
            if (Math.hypot(b.x - x, b.z - z) < 3.6) for (const h of [0.55, 0.85, 1.15]) fios.push(b.x, b.y + h, b.z, x, postes[postes.length - 1].y + h, z);
          }
        }
        espalha(g, peca(new THREE.CylinderGeometry(0.06, 0.07, 1.35, 5), '#6b4f35', { pos: [0, 0.67, 0] }), postes);
        const lg = new THREE.BufferGeometry();
        lg.setAttribute('position', new THREE.Float32BufferAttribute(fios, 3));
        g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#4a4440' })));
      }
    }
    const d = p.densidade ?? 1;
    cerradoMato(g, r, relevo, ok2, { arvores: Math.round(300 * d), moitas: Math.round(520 * d), tufos: Math.round(3200 * d), cupins: Math.round(70 * d), pedras: Math.round(90 * d), buritis: { de: [-150, -60], para: [-40, -150], n: 26 } });
    horizonte(g, r, relevo, { rmin: 150, rmax: 215, n: 26 });
    const voa = p.aves ? aves(g, r, p.aves, [10, -60]) : null;
    let pronto = false;
    g.userData.update = (t) => {
      if (!pronto) { pronto = true; g.traverse((o) => { if (o.userData.semSombra) { o.castShadow = false; o.receiveShadow = false; } if (o.userData.semSombraPropria) o.castShadow = false; }); }
      if (voa) voa(t);
    };
  },
});

// ---------- construções da obra ----------
// bloco de superquadra (6 andares sobre pilotis): progresso 0..1 sobe o esqueleto; acima de 0.75 ganha fachada
function blocoSuperquadra(r, prog, comp = 40, prof = 11, andares = 6) {
  const pecas = [];
  const pe = 3;
  const nA = Math.max(1, Math.round(andares * Math.min(1, prog / 0.75)));
  const conc = '#c9c6bd', laje = '#b9b5aa';
  const nx = Math.round(comp / 6);
  for (let i = 0; i <= nx; i++) for (const z of [-prof / 2 + 0.4, prof / 2 - 0.4]) {
    const x = -comp / 2 + (i / nx) * comp;
    pecas.push(peca(new THREE.BoxGeometry(0.5, pe * (nA + 1), 0.5), conc, { pos: [x, (pe * (nA + 1)) / 2, z] }));
  }
  for (let k = 1; k <= nA + (prog >= 0.75 ? 1 : 0); k++) pecas.push(peca(new THREE.BoxGeometry(comp + 0.6, 0.35, prof + 0.6), laje, { pos: [0, k * pe, 0] }));
  if (prog >= 0.75) {
    const fach = prog >= 0.95 ? 1 : (prog - 0.75) / 0.2;
    const nF = Math.max(1, Math.round(nA * fach));
    for (let k = 1; k <= nF; k++) {
      const y = k * pe + pe / 2;
      for (const z of [-prof / 2, prof / 2]) {
        pecas.push(peca(new THREE.BoxGeometry(comp, pe * 0.42, 0.15), '#3f6f8f', { pos: [0, y + 0.15, z] }));
        pecas.push(peca(new THREE.BoxGeometry(comp, pe * 0.5, 0.2), '#f1efe8', { pos: [0, y - pe * 0.35, z] }));
      }
    }
  } else if (nA > 1) {
    // andaime de madeira na frente
    for (let i = 0; i <= nx; i += 2) {
      const x = -comp / 2 + (i / nx) * comp;
      pecas.push(peca(new THREE.BoxGeometry(0.15, pe * nA, 0.15), '#9a7a4a', { pos: [x, (pe * nA) / 2, prof / 2 + 1.2] }));
    }
    for (let k = 1; k <= nA; k++) pecas.push(peca(new THREE.BoxGeometry(comp, 0.12, 0.9), '#a98a55', { pos: [0, k * pe - 0.2, prof / 2 + 1.2] }));
  }
  return junta(pecas);
}
function guindasteSimples(g, r, x, y, z, h, cor = '#f2c94c') {
  const base = [];
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) base.push(peca(new THREE.BoxGeometry(0.18, h, 0.18), cor, { pos: [sx * 0.75, h / 2, sz * 0.75] }));
  for (let yy = 1.4; yy < h; yy += 2.2) {
    base.push(haste([-0.75, yy, 0.75], [0.75, yy + 2.0, 0.75], 0.05, 0.05, cor, 4));
    base.push(haste([0.75, yy, -0.75], [-0.75, yy + 2.0, -0.75], 0.05, 0.05, cor, 4));
    base.push(haste([0.75, yy, 0.75], [0.75, yy + 2.0, -0.75], 0.05, 0.05, cor, 4));
    base.push(haste([-0.75, yy, -0.75], [-0.75, yy + 2.0, 0.75], 0.05, 0.05, cor, 4));
  }
  base.push(peca(new THREE.BoxGeometry(3.5, 0.8, 3.5), '#8c8a84', { pos: [0, 0.4, 0] }));
  const torre = new THREE.Mesh(junta(base), matV());
  torre.position.set(x, y, z);
  g.add(torre);
  const L = 14 + r() * 8;
  const topo = [
    peca(new THREE.BoxGeometry(L, 0.6, 0.7), cor, { pos: [L / 2 - 2, 0.6, 0] }),
    peca(new THREE.BoxGeometry(6, 0.5, 0.6), cor, { pos: [-4.5, 0.6, 0] }),
    peca(new THREE.BoxGeometry(2, 1.4, 1.4), '#6d7783', { pos: [-6.5, 0.3, 0] }),
    peca(new THREE.BoxGeometry(1.3, 1.2, 1.3), '#c0392b', { pos: [0, -0.4, 0.8] }),
    peca(new THREE.ConeGeometry(0.6, 3.2, 4), cor, { pos: [0, 2.2, 0] }),
    peca(new THREE.BoxGeometry(0.06, 9, 0.06), '#2b2f34', { pos: [L - 4, -4.2, 0] }),
    peca(new THREE.BoxGeometry(0.5, 0.6, 0.4), '#d9473a', { pos: [L - 4, -8.8, 0] }),
  ];
  const lanca = new THREE.Mesh(junta(topo), matV());
  lanca.position.set(x, y + h, z);
  const a0 = r() * 6, vel = (r() - 0.5) * 0.12;
  lanca.rotation.y = a0;
  g.add(lanca);
  return (t) => { lanca.rotation.y = a0 + t * vel; };
}
function barracao(r, w = 12, d = 6, h = 3) {
  const tab = (x, y) => (Math.floor((x + 50) / 0.45) % 2 ? '#b08250' : '#9c7044');
  const pecas = [
    peca(new THREE.BoxGeometry(w, h, d, Math.round(w / 0.45), 1, 1), null, { pos: [0, h / 2, 0], cores: (x) => tab(x) }),
    peca(new THREE.BoxGeometry(w + 0.8, 0.18, d + 1.2), '#8f9aa3', { pos: [0, h + 0.35, 0], rot: [0.12, 0, 0] }),
    peca(new THREE.BoxGeometry(1, 2, 0.1), '#5a3b22', { pos: [-w / 4, 1, d / 2 + 0.03] }),
    peca(new THREE.BoxGeometry(1.2, 0.8, 0.1), '#3d4a55', { pos: [w / 5, 1.8, d / 2 + 0.03] }),
  ];
  return junta(pecas);
}
function monteTerra() { return peca(new THREE.ConeGeometry(1, 1, 9, 2), null, { pos: [0, 0.5, 0], cores: (x, y) => (y > 0.7 ? '#c06a3e' : '#a9582f') }); }
function caixaDagua() {
  return junta([
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => haste([sx * 1.4, 0, sz * 1.4], [sx * 0.9, 9, sz * 0.9], 0.15, 0.12, '#9aa0a6', 5)),
    peca(new THREE.CylinderGeometry(2, 2, 3, 12), '#d6d9dc', { pos: [0, 10.5, 0] }),
    peca(new THREE.ConeGeometry(2.2, 1.2, 12), '#b0b5ba', { pos: [0, 12.6, 0] }),
  ]);
}
// silhueta do Congresso: duas torres e as duas cúpulas, em obra (prog<1) ou pronto
function congressoGeo(prog = 1) {
  const pecas = [];
  const h = 30 * Math.max(0.25, Math.min(1, prog));
  for (const x of [-2.2, 2.2]) {
    if (prog >= 0.98) pecas.push(peca(new THREE.BoxGeometry(3.6, h, 8), null, { pos: [x, h / 2, 0], cores: (xx, y) => (Math.floor(y / 1.6) % 2 ? '#e9edf0' : '#9fb5c4') }));
    else {
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pecas.push(peca(new THREE.BoxGeometry(0.5, h, 0.5), '#c9c6bd', { pos: [x + sx * 1.5, h / 2, sz * 3.6] }));
      for (let y = 3; y <= h; y += 3) pecas.push(peca(new THREE.BoxGeometry(3.8, 0.3, 8), '#b9b5aa', { pos: [x, y, 0] }));
    }
  }
  if (prog >= 0.98) pecas.push(peca(new THREE.BoxGeometry(8, 2.6, 4), '#e3e7ea', { pos: [0, h * 0.62, 0] }));
  pecas.push(peca(new THREE.BoxGeometry(70, 1.4, 26), '#e6e9ea', { pos: [0, 0.7, 16] }));
  pecas.push(peca(new THREE.BoxGeometry(70.2, 0.3, 26.2), '#9fb0bb', { pos: [0, 1.0, 16] }));
  if (prog >= 0.6) {
    pecas.push(peca(new THREE.SphereGeometry(7, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#f2f4f5', { pos: [-16, 1.4, 16], esc: [1, 0.7, 1] }));
    pecas.push(peca(new THREE.SphereGeometry(9, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#f2f4f5', { pos: [16, 6.4, 16], esc: [1, 0.55, 1], rot: [Math.PI, 0, 0] }));
    pecas.push(peca(new THREE.CylinderGeometry(3, 4, 5, 12), '#e3e7ea', { pos: [16, 3.9, 16] }));
  }
  return junta(pecas);
}

// ---------- PAISAGEM: canteiro de obras de Brasília ----------
register('paisagem_obra', {
  category: 'paisagens',
  label: 'Canteiro de obras gigante (Brasília em construção)',
  description: 'Mundo de obra: chão de terra vermelha com marcas de pneu, blocos de superquadra subindo (esqueleto, andaime e fachada conforme o progresso), guindastes girando, barracões de madeira, caixa d\'água, montes de terra, pilhas de madeira e o Congresso em obra no horizonte, com cerrado e chapadas em volta.',
  params: {
    livre: [[[0, 0, 4]], 'círculos [x,z,raio] sem nada alto (ação e câmera)'],
    raio0: [6, 'raio sem nada alto em volta da origem'],
    progresso: [0.5, 'quanto a cidade está pronta (0..1)'],
    congresso: [[0, -210], 'posição [x,z] do Congresso ao fundo (ou null)'],
    aves: [3, 'urubus planando'],
    seed: [2, 'semente'],
  },
  variants: { inicio: { progresso: 0.15 }, meio: { progresso: 0.5 }, quase: { progresso: 0.85 } },
  make(g, p) {
    const r = sorteio(p.seed);
    const relevo = criaRelevo(p.seed, 120, 3.5);
    const ok = criaLivre(p.livre, p.raio0);
    const rasto = ruido(p.seed + 5);
    chaoMalha(g, {
      seed: p.seed + 3, relevo, livre: p.livre || [], clareira: null,
      paleta: [[0.4, '#b5643a'], [0.6, '#a85a34'], [0.75, '#c47a4a'], [1, '#9e8a4c']],
      tons: ['#6a3420', '#e0a070', '#7a4a2a', '#d9c08a'],
      faixas: [(x, z) => { const d = Math.hypot(x, z); if (d > 200) return [ '#a59b55', suave(200, 260, d) * 0.9 ]; const v = Math.abs(rasto(x / 6, z / 40) - 0.5); return v < 0.03 ? ['#7d3f22', 0.45] : null; }],
    });
    const anima = [];
    // blocos de superquadra em grade (alinhados), com variação de progresso
    const blocos = [];
    for (let gx = -4; gx <= 4; gx++) for (let gz = -5; gz <= 3; gz++) {
      const x = gx * 52 + (r() - 0.5) * 6, z = gz * 46 + (r() - 0.5) * 6;
      if (Math.hypot(x, z) < 30 || Math.hypot(x, z) > 230 || !ok(x, z, 24)) continue;
      if (r() < 0.25) continue;
      const pr = Math.max(0.05, Math.min(1, p.progresso + (r() - 0.5) * 0.5));
      blocos.push({ x, z, pr, rot: r() < 0.5 ? 0 : Math.PI / 2 });
    }
    for (const b of blocos) {
      const m = new THREE.Mesh(blocoSuperquadra(r, b.pr), matV());
      m.position.set(b.x, relevo(b.x, b.z), b.z);
      m.rotation.y = b.rot;
      if (Math.hypot(b.x, b.z) > 110) m.userData.semSombra = true;
      g.add(m);
      if (b.pr < 0.9 && r() < 0.6) anima.push(guindasteSimples(g, r, b.x + 26 * Math.cos(b.rot), relevo(b.x, b.z), b.z + 9, 24 + r() * 8, r() < 0.3 ? '#e8452c' : '#f2c94c'));
    }
    // barracões do acampamento, montes de terra, madeira, caixas d'água
    const bar = pontos(r, 26, 18, 90, ok, 7, 1.2);
    espalha(g, barracao(r), bar.map((q) => ({ x: q.x, y: relevo(q.x, q.z), z: q.z, s: 1, ry: Math.round(r() * 4) * (Math.PI / 2) + (r() - 0.5) * 0.2, cor: ['#ffffff', '#f0e0c8', '#e8d8c0'][Math.floor(r() * 3)] })));
    espalha(g, monteTerra(), pontos(r, 45, 8, 140, ok, 3).map((q) => ({ x: q.x, y: relevo(q.x, q.z), z: q.z, sx: 2.5 + r() * 4, sy: 1.2 + r() * 2.2, sz: 2.5 + r() * 4, ry: r() * 6 })));
    espalha(g, junta([0, 1, 2, 3, 4].map((k) => peca(new THREE.BoxGeometry(4, 0.22, 0.25), k % 2 ? '#b8915a' : '#c9a36a', { pos: [0, 0.12 + Math.floor(k / 2) * 0.24, (k % 3) * 0.28 - 0.28] }))), pontos(r, 50, 6, 80, ok, 2).map((q) => ({ x: q.x, y: relevo(q.x, q.z), z: q.z, s: 1, ry: r() * 6 })));
    espalha(g, caixaDagua(), pontos(r, 3, 40, 110, ok, 6).map((q) => ({ x: q.x, y: relevo(q.x, q.z), z: q.z, s: 1 })));
    espalha(g, peca(new THREE.CylinderGeometry(0.09, 0.12, 7, 5), '#7a5a3a', { pos: [0, 3.5, 0] }), pontos(r, 30, 10, 90, ok, 2).map((q) => ({ x: q.x, y: relevo(q.x, q.z), z: q.z, s: 1, rz: (r() - 0.5) * 0.06 })));
    // Congresso em obra ao fundo
    if (p.congresso) {
      const [cx, cz] = p.congresso;
      const m = new THREE.Mesh(congressoGeo(Math.min(1, p.progresso + 0.1)), matV());
      m.position.set(cx, relevo(cx, cz), cz);
      m.userData.semSombra = true;
      g.add(m);
      if (p.progresso < 0.9) anima.push(guindasteSimples(g, r, cx + 9, relevo(cx, cz), cz - 3, 38));
    }
    // cerrado em volta e horizonte
    cerradoMato(g, r, relevo, (x, z, f) => ok(x, z, f) && Math.hypot(x, z) > 200, { rmin: 200, rmax: 300, arvores: 260, moitas: 200, tufos: 0, cupins: 10, pedras: 10, ipes: true });
    cerradoMato(g, r, relevo, ok, { rmin: 6, rmax: 60, arvores: 0, moitas: 60, tufos: 900, cupins: 0, pedras: 40, ipes: false });
    horizonte(g, r, relevo, { rmin: 215, rmax: 255, n: 24 });
    const voa = p.aves ? aves(g, r, p.aves, [0, -60]) : null;
    let pronto = false;
    g.userData.update = (t) => {
      if (!pronto) { pronto = true; g.traverse((o) => { if (o.userData.semSombra) { o.castShadow = false; o.receiveShadow = false; } if (o.userData.semSombraPropria) o.castShadow = false; }); }
      for (const f of anima) f(t);
      if (voa) voa(t);
    };
  },
});

// ---------- PAISAGEM: Esplanada pronta (inauguração) ----------
function texJanelasVidro() {
  if (!temDOM) return null;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 8; y++) { g.fillStyle = y % 2 ? '#4f8fa8' : '#5f9fb5'; g.fillRect(0, y * 16 + 3, 128, 10); }
  for (let x = 0; x < 8; x++) { g.fillStyle = '#e8ece8'; g.fillRect(x * 16, 0, 2, 128); }
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function bandeiraTex() {
  if (!temDOM) return null;
  const cv = document.createElement('canvas');
  cv.width = 140; cv.height = 98;
  const g = cv.getContext('2d');
  g.fillStyle = '#1e9a46'; g.fillRect(0, 0, 140, 98);
  g.fillStyle = '#ffd21f'; g.beginPath(); g.moveTo(70, 9); g.lineTo(131, 49); g.lineTo(70, 89); g.lineTo(9, 49); g.closePath(); g.fill();
  g.fillStyle = '#1f3f8f'; g.beginPath(); g.arc(70, 49, 21, 0, 7); g.fill();
  g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.beginPath(); g.arc(70, 70, 30, -2.3, -0.85); g.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
register('paisagem_esplanada', {
  category: 'paisagens',
  label: 'Esplanada e Congresso (capital pronta)',
  description: 'Mundo da capital inaugurada: gramado com avenidas largas, fileiras de ministérios de vidro verde, mastros com bandeiras balançando, árvores, o lago azul atrás do Congresso e cerrado/chapadas no horizonte. O Congresso (torres e cúpulas) fica em congresso=[x,z] olhando para +Z.',
  params: {
    livre: [[[0, 0, 4]], 'círculos [x,z,raio] sem nada alto'],
    congresso: [[0, -40], 'posição [x,z] do Congresso (ou null se você monta o seu)'],
    escalaCongresso: [1, 'tamanho do Congresso'],
    ministerios: [true, 'fileiras de ministérios'],
    aves: [0, 'urubus planando'],
    seed: [3, 'semente'],
  },
  variants: { sem_congresso: { congresso: null } },
  make(g, p) {
    const r = sorteio(p.seed);
    const relevo = criaRelevo(p.seed, 140, 3);
    const ok = criaLivre(p.livre, 0);
    const cz = p.congresso ? p.congresso[1] : -40;
    const avenida = (x, z) => {
      const ax = Math.abs(x);
      if (z > cz + 20 && ax > 14 && ax < 22) return ['#55585e', 0.92];
      if (z > cz + 20 && ax > 13.6 && ax < 14) return ['#e8e4d8', 0.9];
      if (z < cz - 30 && z > cz - 36) return ['#d9cfa8', 0.8];
      return null;
    };
    chaoMalha(g, {
      seed: p.seed + 4, relevo, livre: [], paleta: [[0.4, '#7fbf58'], [0.6, '#86c45e'], [0.8, '#74b452'], [1, '#93c766']],
      tons: ['#4f8a34', '#c8e6a0', '#5f9a3c'], faixas: [avenida],
    });
    // lago atrás do Congresso
    const lago = new THREE.Mesh(new THREE.PlaneGeometry(1400, 420), new THREE.MeshStandardMaterial({ color: '#3f97c9', roughness: 0.2, metalness: 0.15 }));
    lago.rotation.x = -Math.PI / 2;
    lago.position.set(0, 0.06, cz - 36 - 210);
    lago.userData.semSombra = true;
    g.add(lago);
    if (p.congresso) {
      const m = new THREE.Mesh(congressoGeo(1), matV());
      m.scale.setScalar(p.escalaCongresso);
      m.position.set(p.congresso[0], 0, p.congresso[1] - 16 * p.escalaCongresso);
      g.add(m);
    }
    if (p.ministerios) {
      const tex = texJanelasVidro();
      const geo = new THREE.BoxGeometry(34, 20, 8);
      const uv = geo.attributes.uv;
      for (let v = 0; v < uv.count; v++) { const face = Math.floor(v / 4); if (face === 2 || face === 3) uv.setXY(v, 0, 0); else uv.setXY(v, uv.getX(v) * (face < 2 ? 1 : 4), uv.getY(v) * 2.4); }
      const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, color: '#ffffff' }), 22);
      let i = 0;
      for (const lado of [-1, 1]) for (let k = 0; k < 11; k++) {
        const x = lado * 42, z = cz + 34 + k * 26;
        M4.compose(V1.set(x, 10, z), Q.identity(), V2.set(1, 1, 1));
        im.setMatrixAt(i++, M4);
      }
      g.add(im);
      // mastros com bandeiras ao longo das avenidas
      const tb = bandeiraTex();
      const mastros = [];
      for (const lado of [-1, 1]) for (let k = 0; k < 7; k++) mastros.push([lado * 24, cz + 30 + k * 14]);
      espalha(g, peca(new THREE.CylinderGeometry(0.08, 0.12, 9, 6), '#e8e8e8', { pos: [0, 4.5, 0] }), mastros.map(([x, z]) => ({ x, y: 0, z, s: 1 })));
      const bandeiras = mastros.map(([x, z], k) => {
        const b = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.47, 8, 1), new THREE.MeshStandardMaterial({ map: tb, side: THREE.DoubleSide, roughness: 0.8 }));
        b.geometry.translate(1.05, 0, 0);
        b.position.set(x, 8.2, z);
        b.userData.fase = k * 0.7;
        b.userData.semSombra = true;
        g.add(b);
        return b;
      });
      g.userData._bandeiras = bandeiras;
    }
    // árvores redondas ao longo do eixo e em grupos
    const copa = junta([peca(new THREE.CylinderGeometry(0.2, 0.28, 2.4, 6), '#7a5230', { pos: [0, 1.2, 0] }), peca(new THREE.IcosahedronGeometry(1.6, 1), '#5aa84a', { pos: [0, 3.3, 0] }), peca(new THREE.IcosahedronGeometry(1.1, 1), '#6ab255', { pos: [0.8, 3.9, 0.3] })]);
    const arv = [];
    for (const lado of [-1, 1]) for (let k = 0; k < 16; k++) { const x = lado * (30 + (k % 2) * 3), z = cz + 28 + k * 16; if (ok(x, z, 2)) arv.push({ x, y: 0, z, s: 0.9 + r() * 0.4, ry: r() * 6, cor: ['#ffffff', '#e8f4d8'][k % 2] }); }
    for (const q of pontos(r, 120, 60, 220, ok, 3)) if (q.z > cz - 30) arv.push({ x: q.x, y: relevo(q.x, q.z), z: q.z, s: 1 + r() * 0.6, ry: r() * 6 });
    espalha(g, copa, arv);
    // outra margem do lago: cerrado e chapadas
    cerradoMato(g, r, relevo, (x, z) => z < cz - 260, { rmin: 240, rmax: 330, arvores: 160, moitas: 80, tufos: 0, cupins: 0, pedras: 0 });
    horizonte(g, r, relevo, { rmin: 300, rmax: 380, n: 16 });
    const voa = p.aves ? aves(g, r, p.aves, [0, cz]) : null;
    let pronto = false;
    g.userData.update = (t) => {
      if (!pronto) { pronto = true; g.traverse((o) => { if (o.userData.semSombra) { o.castShadow = false; o.receiveShadow = false; } if (o.userData.semSombraPropria) o.castShadow = false; }); }
      for (const b of g.userData._bandeiras || []) { b.rotation.y = Math.sin(t * 1.6 + b.userData.fase) * 0.35 + 0.4; }
      if (voa) voa(t);
    };
  },
});

// ---------- PAISAGEM: Rio antigo (capital do século XIX) ----------
function sobradoColonial(r, cor, andares = 2) {
  const w = 7 + r() * 3, d = 8, h = andares * 3.6;
  const pecas = [peca(new THREE.BoxGeometry(w, h, d), cor, { pos: [0, h / 2, 0] })];
  pecas.push(peca(new THREE.BoxGeometry(w + 0.2, 0.35, d + 0.2), '#f6f2e6', { pos: [0, h, 0] }));
  pecas.push(peca(new THREE.ConeGeometry(Math.hypot(w, d) / 2 + 0.6, 2.6, 4), '#c0532f', { pos: [0, h + 1.3, 0], rot: [0, Math.PI / 4, 0], esc: [w / Math.hypot(w, d) * 1.41, 1, d / Math.hypot(w, d) * 1.41] }));
  for (const sx of [-1, 1]) pecas.push(peca(new THREE.BoxGeometry(0.35, h, 0.3), '#f6f2e6', { pos: [sx * (w / 2 - 0.1), h / 2, d / 2 + 0.05] }));
  const nj = Math.max(2, Math.floor(w / 2.3));
  for (let a = 0; a < andares; a++) for (let k = 0; k < nj; k++) {
    const x = -w / 2 + (k + 0.5) * (w / nj);
    const y = a * 3.6 + (a === 0 && k === Math.floor(nj / 2) ? 1.2 : 1.9);
    const porta = a === 0 && k === Math.floor(nj / 2);
    pecas.push(peca(new THREE.BoxGeometry(1.25, porta ? 2.4 : 1.7, 0.12), '#f6f2e6', { pos: [x, y, d / 2 + 0.03] }));
    pecas.push(peca(new THREE.BoxGeometry(0.95, porta ? 2.2 : 1.45, 0.14), porta ? '#5a3b22' : '#2f6f5a', { pos: [x, y - 0.05, d / 2 + 0.06] }));
    if (a > 0) pecas.push(peca(new THREE.BoxGeometry(1.4, 0.1, 0.5), '#2b2b2b', { pos: [x, y - 0.85, d / 2 + 0.25] }));
  }
  return junta(pecas);
}
function morroGranito(r, w, h) {
  const geo = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
  geo.deleteAttribute('uv');
  const p = geo.attributes.position;
  const cores = new Float32Array(p.count * 3);
  const nn = ruido(Math.floor(r() * 999));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (nn(x * 2 + 5, z * 2 + 5) - 0.5) * 0.25;
    p.setXYZ(i, x * w * k, y * h * (1 + (y > 0.6 ? 0.15 : 0)), z * w * 0.7 * k);
    C.set(y > 0.55 && nn(x * 4, y * 4) > 0.42 ? '#a7a39a' : y < 0.35 ? '#3f7f3f' : '#4f8f45');
    cores[i * 3] = C.r; cores[i * 3 + 1] = C.g; cores[i * 3 + 2] = C.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  geo.computeVertexNormals();
  return geo;
}
register('paisagem_rio_antigo', {
  category: 'paisagens',
  label: 'Cidade colonial à beira-mar (Rio antigo)',
  description: 'Rua de pedra com fileira de sobrados coloniais coloridos (beirais, janelas verdes, sacadas de ferro), palmeiras-imperiais, lampiões, o mar e morros de granito cobertos de mata no horizonte. A fileira de casas fica em z=fundo (fachadas olhando para +Z).',
  params: {
    livre: [[[0, 0, 4]], 'círculos [x,z,raio] sem nada alto'],
    fundo: [-12, 'z da fileira de sobrados (fachadas para +Z)'],
    seed: [4, 'semente'],
  },
  make(g, p) {
    const r = sorteio(p.seed);
    const plano = () => 0;
    const z0 = p.fundo;
    chaoMalha(g, {
      seed: p.seed, relevo: plano, livre: [], paleta: [[0.5, '#a39d90'], [1, '#b3ab9b']],
      tons: ['#6f6a60', '#d8d2c4', '#8a8478'],
      faixas: [(x, z) => (z < z0 + 6 && z > z0 + 4 ? ['#cfc8b6', 0.8] : z < z0 - 30 ? ['#7aa84f', 0.9] : null)],
    });
    const cores = ['#e9c46a', '#f4a6a0', '#a8d0e6', '#f1e3c6', '#c6e2b5', '#f2b880', '#d7b9e0'];
    const ok = criaLivre(p.livre, 0);
    let x = -70;
    while (x < 70) {
      const geo = sobradoColonial(r, cores[Math.floor(r() * cores.length)], r() < 0.35 ? 3 : 2);
      geo.computeBoundingBox();
      const w = geo.boundingBox.max.x - geo.boundingBox.min.x - 1.2;
      const m = new THREE.Mesh(geo, matV());
      m.position.set(x + w / 2, 0, z0 - 4);
      g.add(m);
      x += w + 0.05;
    }
    // segunda fileira mais alta atrás (telhados aparecendo)
    for (let k = 0; k < 14; k++) {
      const m = new THREE.Mesh(sobradoColonial(r, cores[k % cores.length], 3), matV());
      m.position.set(-65 + k * 10 + r() * 3, 0, z0 - 18 - r() * 6);
      m.userData.semSombra = true;
      g.add(m);
    }
    // igreja com torre
    const igreja = junta([
      peca(new THREE.BoxGeometry(10, 9, 14), '#f6f2e6', { pos: [0, 4.5, 0] }),
      peca(new THREE.BoxGeometry(3.2, 18, 3.2), '#f6f2e6', { pos: [-3.4, 9, 6] }),
      peca(new THREE.BoxGeometry(3.2, 18, 3.2), '#f6f2e6', { pos: [3.4, 9, 6] }),
      peca(new THREE.ConeGeometry(2.2, 3.5, 4), '#3f6f5a', { pos: [-3.4, 19.7, 6], rot: [0, Math.PI / 4, 0] }),
      peca(new THREE.ConeGeometry(2.2, 3.5, 4), '#3f6f5a', { pos: [3.4, 19.7, 6], rot: [0, Math.PI / 4, 0] }),
      peca(new THREE.BoxGeometry(2, 3.4, 0.2), '#5a3b22', { pos: [0, 1.7, 7.05] }),
    ]);
    const ig = new THREE.Mesh(igreja, matV());
    ig.position.set(22, 0, z0 - 26);
    g.add(ig);
    // palmeiras-imperiais e lampiões na calçada
    const palm = junta([
      peca(new THREE.CylinderGeometry(0.28, 0.4, 14, 8), '#cfc6b4', { pos: [0, 7, 0] }),
      peca(new THREE.CylinderGeometry(0.3, 0.3, 1.6, 8), '#7a9a4a', { pos: [0, 14.6, 0] }),
      ...Array.from({ length: 9 }, (_, k) => { const a = (k / 9) * Math.PI * 2; return peca(new THREE.ConeGeometry(0.7, 4, 4), '#4f9a44', { pos: [Math.cos(a) * 1.7, 15.3, Math.sin(a) * 1.7], rot: [Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15], esc: [1, 1, 0.25] }); }),
    ]);
    const pl = [];
    for (let k = -6; k <= 6; k++) { const xx = k * 11 + 3, zz = z0 + 3; if (ok(xx, zz, 1.5)) pl.push({ x: xx, y: 0, z: zz, s: 0.9 + r() * 0.2, ry: r() * 6 }); }
    espalha(g, palm, pl);
    const lamp = junta([peca(new THREE.CylinderGeometry(0.07, 0.1, 3.4, 6), '#2b2b2b', { pos: [0, 1.7, 0] }), peca(new THREE.CylinderGeometry(0.22, 0.12, 0.45, 6), '#f3e2a0', { pos: [0, 3.6, 0] })]);
    const lp = [];
    for (let k = -6; k <= 6; k++) { const xx = k * 11 - 2.5, zz = z0 + 3.2; if (ok(xx, zz, 1)) lp.push({ x: xx, y: 0, z: zz, s: 1 }); }
    espalha(g, lamp, lp);
    // morros de granito e mar ao fundo
    const mar = new THREE.Mesh(new THREE.PlaneGeometry(1600, 500), new THREE.MeshStandardMaterial({ color: '#3f97c9', roughness: 0.25 }));
    mar.rotation.x = -Math.PI / 2;
    mar.position.set(0, 0.05, z0 - 300);
    mar.userData.semSombra = true;
    g.add(mar);
    const morros = [[-120, -200, 45, 70], [-40, -260, 60, 55], [70, -190, 30, 85], [150, -240, 70, 60], [-200, -260, 80, 50], [10, -330, 90, 45], [240, -300, 90, 70]];
    for (const [mx, mz, w, h] of morros) {
      const m = new THREE.Mesh(morroGranito(r, w, h), matV());
      m.position.set(mx, -2, z0 + mz);
      m.userData.semSombra = true;
      g.add(m);
    }
    // mata atrás da cidade
    const mata = peca(new THREE.IcosahedronGeometry(1, 0), '#4f8f45');
    espalha(g, mata, Array.from({ length: 200 }, () => { const xx = (r() - 0.5) * 300, zz = z0 - 40 - r() * 70; return { x: xx, y: 1.5, z: zz, s: 3 + r() * 3, sy: 2.5 + r() * 2, cor: ['#ffffff', '#d8ecd0', '#c8e0c0'][Math.floor(r() * 3)] }; }), { sombra: false });
    let pronto = false;
    g.userData.update = () => {
      if (!pronto) { pronto = true; g.traverse((o) => { if (o.userData.semSombra) { o.castShadow = false; o.receiveShadow = false; } if (o.userData.semSombraPropria) o.castShadow = false; }); }
    };
  },
});
