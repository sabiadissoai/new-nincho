// Era do gelo / pré-história: paisagem com paredão de calcário e caverna, interior de caverna com pinturas,
// fogueira viva, mamute andando, forno de barro e cabana de pele. Tudo liso e redondo (nada facetado).

import * as THREE from 'three';
import { register, CATEGORIES } from './kit.js';
import { sorteio, ruido, suave, peca, junta, haste, matV, espalha, criaLivre, pontos, chaoMalha } from './paisagens3d.js';

CATEGORIES.prehistoria = 'Pré-história (era do gelo)';
const temDOM = typeof document !== 'undefined';
const C = new THREE.Color();

// ---------- rocha lisa com cor por ruído ----------
function rochaGeo(r, { w = 1, h = 1, d = 1, seg = 48, tons = ['#cbbd9f', '#b9a888', '#d8ccb2', '#a8987c'], musgo = null, neve = 0, achata = 0 } = {}) {
  const geo = new THREE.SphereGeometry(1, seg, Math.round(seg / 2));
  geo.deleteAttribute('uv');
  const p = geo.attributes.position;
  const nn = ruido(Math.floor(r() * 9999));
  const cores = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (nn(x * 1.6 + 7, z * 1.6 + y * 1.3) - 0.5) * 0.35;
    if (achata && y > 0) y *= 1 - achata * y;
    p.setXYZ(i, x * w * k, y * h * k, z * d * k);
    const faixa = Math.floor((y * 6 + nn(x * 3, z * 3) * 2.2) * 1.3);
    C.set(tons[((faixa % tons.length) + tons.length) % tons.length]);
    if (musgo && y > 0.35 && nn(x * 5 + 2, z * 5) > 0.62) C.lerp(new THREE.Color(musgo), 0.7);
    if (neve && y > 1 - neve && nn(x * 4, z * 4 + 1) > 0.35) C.set('#f4f8fb');
    cores[i * 3] = C.r; cores[i * 3 + 1] = C.g; cores[i * 3 + 2] = C.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  geo.computeVertexNormals();
  return geo;
}

// ---------- pinheiro liso com neve nas pontas ----------
function pinheiroGeo(neve = true) {
  const partes = [peca(new THREE.CylinderGeometry(0.16, 0.26, 2.2, 16), '#6b4a30', { pos: [0, 1.1, 0] })];
  for (let i = 0; i < 4; i++) {
    const rr = 1.7 - i * 0.36, hh = 2.1 - i * 0.2, y0 = 1.5 + i * 1.15;
    partes.push(peca(new THREE.ConeGeometry(rr, hh, 24, 3), null, { pos: [0, y0 + hh / 2, 0], cores: (x, y) => (neve && y > y0 + hh * 0.62 ? '#eef5f8' : i % 2 ? '#2f6b45' : '#2a5f3e') }));
  }
  return junta(partes);
}

// ---------- montanha nevada (horizonte) ----------
function montanhaGeo(r) {
  const geo = new THREE.ConeGeometry(1, 1, 48, 12);
  geo.deleteAttribute('uv');
  const p = geo.attributes.position;
  const nn = ruido(Math.floor(r() * 999));
  const cores = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i) + 0.5, z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + (nn(Math.cos(a) * 2 + 4, Math.sin(a) * 2 + y * 3) - 0.5) * 0.5;
    const topo = Math.pow(1 - y, 0.85);
    p.setXYZ(i, x * k, Math.min(1, y + (1 - topo) * 0.02) - 0.5, z * k);
    const neve = y > 0.52 - nn(a * 3, 1) * 0.18;
    C.set(neve ? '#f3f7fb' : y > 0.25 ? '#8fa3b8' : '#7e93a8');
    cores[i * 3] = C.r; cores[i * 3 + 1] = C.g; cores[i * 3 + 2] = C.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
  geo.computeVertexNormals();
  return geo;
}

// ---------- fogueira viva (pedras, lenha, brasa e chamas tremendo) ----------
function fogueira(g, r, { escala = 1, luz = true, chamas = 1 } = {}) {
  const f = new THREE.Group();
  const partes = [];
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2;
    partes.push(peca(new THREE.IcosahedronGeometry(0.17, 3), k % 2 ? '#8e877d' : '#a39b8f', { pos: [Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.55], esc: [1.2, 0.8, 1] }));
  }
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + 0.4;
    partes.push(haste([Math.cos(a) * 0.48, 0.08, Math.sin(a) * 0.48], [Math.cos(a) * 0.05, 0.42, Math.sin(a) * 0.05], 0.07, 0.06, '#5d3a1f', 16));
  }
  partes.push(peca(new THREE.SphereGeometry(0.32, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#2a1a12', { pos: [0, 0.02, 0], esc: [1, 0.35, 1] }));
  f.add(new THREE.Mesh(junta(partes), matV()));
  const brasa = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 12), new THREE.MeshStandardMaterial({ color: '#ff7a1a', emissive: '#ff5a00', emissiveIntensity: 1.4 }));
  brasa.scale.set(1, 0.4, 1); brasa.position.y = 0.1; f.add(brasa);
  const chs = [];
  // línguas de fogo: gota alongada com a ponta torta, de fora (vermelho) para dentro (amarelo)
  const lingua = (curva) => {
    const geo = new THREE.SphereGeometry(1, 24, 20);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const s = y > 0 ? Math.pow(1 - y, 1.6) : Math.sqrt(1 - y * y) ;
      const yy = y > 0 ? y * 2.6 : y * 0.5;
      p.setXYZ(i, p.getX(i) * s + curva * yy * yy * 0.12, yy, p.getZ(i) * s);
    }
    geo.computeVertexNormals();
    return geo;
  };
  const camadas = [['#ff4d1a', 0.26, 0.42, 7, 0.17], ['#ff8c1a', 0.2, 0.36, 5, 0.1], ['#ffd23f', 0.14, 0.3, 3, 0.04]];
  let ord = 0;
  for (const [cor, rr, hh, n, d] of camadas) {
    const mat = new THREE.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 1.35, transparent: true, opacity: 0.95, depthWrite: false });
    for (let k = 0; k < Math.round(n * chamas); k++) {
      const a = (k / n) * Math.PI * 2 + r();
      const m = new THREE.Mesh(lingua((r() - 0.5) * 2), mat);
      const rk = rr * (0.8 + r() * 0.4), hk = hh * (0.75 + r() * 0.5) * (k === 0 ? 1.35 : 1);
      m.position.set(Math.cos(a) * d, 0.16, Math.sin(a) * d);
      m.rotation.y = r() * 6;
      m.renderOrder = 2 + ord;
      m.userData.semSombra = true;
      m.castShadow = false;
      f.add(m);
      chs.push({ m, rr: rk, hh: hk, fase: r() * 6 });
    }
    ord++;
  }
  let L = null;
  if (luz) { L = new THREE.PointLight('#ffa64d', 6, 9, 1.6); L.position.set(0, 0.9, 0); L.castShadow = false; f.add(L); }
  f.scale.setScalar(escala);
  g.add(f);
  return (t) => {
    for (const c of chs) {
      const s = 1 + Math.sin(t * 13 + c.fase) * 0.16 + Math.sin(t * 7.3 + c.fase * 2) * 0.1;
      c.m.scale.set(c.rr * (1.05 - (s - 1) * 0.6), c.hh * s, c.rr * (1.05 - (s - 1) * 0.6));
      c.m.rotation.y = c.fase + t * 1.2;
      c.m.rotation.z = Math.sin(t * 6 + c.fase) * 0.12;
    }
    brasa.material.emissiveIntensity = 1.2 + Math.sin(t * 9) * 0.25;
    if (L) L.intensity = 5.5 + Math.sin(t * 11) * 0.8 + Math.sin(t * 4.3) * 0.5;
  };
}

// ---------- cabana de pele (tenda cônica com varas) ----------
function cabanaGeo(r, s = 1) {
  const nn = ruido(Math.floor(r() * 999));
  const cone = new THREE.ConeGeometry(2, 3.2, 40, 6, true);
  const p = cone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + Math.sin(a * 7) * 0.04 + (nn(a * 2, y) - 0.5) * 0.08;
    p.setXYZ(i, x * k, y, z * k);
  }
  cone.computeVertexNormals();
  const partes = [peca(cone, null, { pos: [0, 1.6, 0], cores: (x, y, z) => { const a = Math.atan2(z, x); return Math.floor((a + Math.PI) * 2.2) % 2 ? '#a8784a' : '#b98a58'; } })];
  // porta escura na frente (+Z)
  const porta = new THREE.SphereGeometry(1, 24, 12, -Math.PI / 2, Math.PI, 0, Math.PI / 2);
  partes.push(peca(porta, '#2e1d12', { pos: [0, 0, 1.38], esc: [0.55, 1.2, 0.12] }));
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.2;
    partes.push(haste([Math.cos(a) * 0.12, 3.0, Math.sin(a) * 0.12], [-Math.cos(a) * 0.32, 4.0, -Math.sin(a) * 0.32], 0.05, 0.04, '#6b4a2b', 10));
  }
  // costuras e pedras segurando a borda
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    if (Math.abs(a - Math.PI / 2) < 0.35) continue;
    partes.push(peca(new THREE.IcosahedronGeometry(0.2, 3), '#9a9286', { pos: [Math.cos(a) * 2.02, 0.1, Math.sin(a) * 2.02] }));
  }
  const geo = junta(partes);
  geo.scale(s, s, s);
  return geo;
}

// ---------- textura das pinturas rupestres ----------
let _texPint = null;
function texPinturas() {
  if (!temDOM) return null;
  if (_texPint) return _texPint;
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 512;
  const g = cv.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 512);
  const r = sorteio(77);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(120,90,60,${0.03 + r() * 0.06})`; g.beginPath(); g.arc(r() * 1024, r() * 512, 2 + r() * 14, 0, 7); g.fill(); }
  const animal = (x, y, s, cor, chifre) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = cor; g.strokeStyle = cor; g.lineWidth = 7; g.lineCap = 'round';
    g.beginPath(); g.ellipse(0, 0, 60, 30, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(62, -16, 22, 16, -0.3, 0, 7); g.fill();
    for (const lx of [-40, -20, 25, 42]) { g.beginPath(); g.moveTo(lx, 20); g.lineTo(lx + 4, 62); g.stroke(); }
    if (chifre) { g.beginPath(); g.moveTo(66, -28); g.quadraticCurveTo(95, -70, 60, -72); g.stroke(); }
    g.restore();
  };
  animal(250, 210, 1.3, '#9e3b1e', true);
  animal(560, 170, 1.0, '#2b1d14', false);
  animal(780, 260, 1.15, '#b4532a', true);
  animal(420, 330, 0.7, '#7a2e16', false);
  // mamute
  g.save(); g.translate(150, 360); g.fillStyle = '#5a2a14';
  g.beginPath(); g.ellipse(0, 0, 70, 45, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(60, -30, 35, 32, 0, 0, 7); g.fill();
  g.strokeStyle = '#5a2a14'; g.lineWidth = 12; g.lineCap = 'round';
  g.beginPath(); g.moveTo(85, -10); g.quadraticCurveTo(100, 40, 85, 70); g.stroke();
  for (const lx of [-45, -20, 20, 45]) { g.beginPath(); g.moveTo(lx, 30); g.lineTo(lx, 85); g.stroke(); }
  g.restore();
  // mãos em negativo
  const mao = (x, y, a, cor) => {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cor;
    g.beginPath(); g.ellipse(0, 0, 26, 32, 0, 0, 7); g.fill();
    for (const [dx, dy, ang] of [[-22, -36, -0.35], [-8, -46, -0.1], [8, -46, 0.1], [22, -38, 0.3], [32, -6, 0.9]]) { g.save(); g.translate(dx, dy); g.rotate(ang); g.beginPath(); g.ellipse(0, 0, 7, 22, 0, 0, 7); g.fill(); g.restore(); }
    g.restore();
  };
  mao(900, 120, 0.2, '#c0522a'); mao(960, 380, -0.3, '#9e3b1e'); mao(60, 120, 0.1, '#b4532a');
  for (let i = 0; i < 14; i++) { g.fillStyle = '#7a2e16'; g.beginPath(); g.arc(640 + i * 18, 420 + Math.sin(i) * 8, 6, 0, 7); g.fill(); }
  _texPint = new THREE.CanvasTexture(cv);
  _texPint.colorSpace = THREE.SRGBColorSpace;
  return _texPint;
}

// ---------- mamute ----------
function tuboAfinado(pts, r0, r1, seg = 24) {
  const curva = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
  const geo = new THREE.TubeGeometry(curva, seg, 1, 16, false);
  const p = geo.attributes.position;
  const rad = 17;
  for (let i = 0; i < p.count; i++) {
    const s = Math.floor(i / rad) / seg;
    const c = curva.getPointAt(Math.min(1, s));
    const k = r0 + (r1 - r0) * s;
    p.setXYZ(i, c.x + (p.getX(i) - c.x) * k, c.y + (p.getY(i) - c.y) * k, c.z + (p.getZ(i) - c.z) * k);
  }
  geo.computeVertexNormals();
  // tampa a ponta com uma bolinha
  const fim = curva.getPointAt(1);
  return [geo, fim, curva];
}
function mamute(g, r, { cor = '#7a4a2a', escala = 1, presas = true } = {}) {
  const raiz = new THREE.Group();
  const escuro = new THREE.Color(cor).multiplyScalar(0.72).getStyle();
  const pelo = (x, y, z) => (Math.floor((x * 7 + z * 5 + y * 3) * 1.5) % 3 === 0 ? escuro : cor);
  const corpo = [
    peca(new THREE.SphereGeometry(1, 48, 32), null, { pos: [0, 2.55, -0.2], esc: [1.45, 1.35, 2.05], cores: pelo }),
    peca(new THREE.SphereGeometry(1, 40, 24), null, { pos: [0, 3.3, 1.55], esc: [1.05, 1.15, 1.0], cores: pelo }),
    peca(new THREE.SphereGeometry(1, 32, 20), null, { pos: [0, 4.1, 1.6], esc: [0.75, 0.6, 0.7], cores: pelo }),
  ];
  // saia de pelo comprido embaixo da barriga
  const saia = new THREE.CylinderGeometry(1.35, 1.6, 1.1, 40, 2, true);
  const ps = saia.attributes.position;
  for (let i = 0; i < ps.count; i++) { if (ps.getY(i) < 0) { const a = Math.atan2(ps.getZ(i), ps.getX(i)); ps.setY(i, ps.getY(i) - Math.abs(Math.sin(a * 9)) * 0.25); } }
  saia.computeVertexNormals();
  corpo.push(peca(saia, escuro, { pos: [0, 1.75, -0.2], esc: [1, 1, 1.45] }));
  // orelhas e olhos
  for (const s of [-1, 1]) {
    corpo.push(peca(new THREE.SphereGeometry(0.42, 24, 16), escuro, { pos: [s * 0.95, 3.45, 1.35], esc: [0.35, 1, 0.8] }));
    corpo.push(peca(new THREE.SphereGeometry(0.11, 16, 12), '#ffffff', { pos: [s * 0.62, 3.55, 2.33] }));
    corpo.push(peca(new THREE.SphereGeometry(0.07, 16, 12), '#1a1a1a', { pos: [s * 0.64, 3.55, 2.41] }));
  }
  raiz.add(new THREE.Mesh(junta(corpo), matV({ roughness: 1 })));
  // tromba (balança)
  const tromba = new THREE.Group();
  tromba.position.set(0, 3.05, 2.35);
  const [tg] = tuboAfinado([[0, 0, 0], [0, -0.6, 0.35], [0, -1.5, 0.4], [0, -2.3, 0.25], [0, -2.6, 0.45]], 0.34, 0.14, 28);
  tromba.add(new THREE.Mesh(peca(tg, null, { cores: pelo }), matV({ roughness: 1 })));
  raiz.add(tromba);
  // presas curvas
  if (presas) for (const s of [-1, 1]) {
    const [pg] = tuboAfinado([[s * 0.42, 2.7, 2.2], [s * 0.55, 2.0, 2.8], [s * 0.6, 2.05, 3.6], [s * 0.35, 2.8, 3.95]], 0.16, 0.05, 24);
    raiz.add(new THREE.Mesh(peca(pg, '#f3ead6'), matV({ roughness: 0.5 })));
  }
  // pernas (giram no quadril)
  const pernas = [];
  for (const [x, z, f] of [[-0.75, 1.0, 0], [0.75, 1.0, Math.PI], [-0.75, -1.4, Math.PI], [0.75, -1.4, 0]]) {
    const piv = new THREE.Group();
    piv.position.set(x, 2.1, z);
    const geo = junta([peca(new THREE.CylinderGeometry(0.42, 0.38, 2.0, 24), null, { pos: [0, -1.0, 0], cores: pelo }), peca(new THREE.CylinderGeometry(0.42, 0.44, 0.16, 24), '#3a2a20', { pos: [0, -2.02, 0] })]);
    piv.add(new THREE.Mesh(geo, matV({ roughness: 1 })));
    raiz.add(piv);
    pernas.push({ piv, f });
  }
  // rabinho
  const rabo = new THREE.Group();
  rabo.position.set(0, 3.0, -2.25);
  rabo.add(new THREE.Mesh(haste([0, 0, 0], [0, -0.9, -0.15], 0.07, 0.05, escuro, 10), matV()));
  raiz.add(rabo);
  raiz.scale.setScalar(escala);
  g.add(raiz);
  return { raiz, update(t, andando, vel = 1) {
    const w = t * 3.2 * vel;
    for (const p of pernas) p.piv.rotation.x = andando ? Math.sin(w + p.f) * 0.32 : 0;
    raiz.position.y = andando ? Math.abs(Math.sin(w)) * 0.06 * escala : 0;
    tromba.rotation.x = Math.sin(t * 1.3) * 0.12 + (andando ? Math.sin(w) * 0.06 : 0);
    tromba.rotation.z = Math.sin(t * 0.9) * 0.1;
    rabo.rotation.z = Math.sin(t * 4) * 0.3;
  } };
}
const dentro = (lista, t) => (lista || []).some(([a, b]) => t >= a && t <= b);

// ======================= ASSETS =======================

register('fogueira_viva', {
  category: 'prehistoria',
  label: 'Fogueira viva',
  description: 'Fogueira de pedras com lenha cruzada, brasa e chamas laranja/amarelas tremendo, com luz quente em volta. ~1,3 m de diâmetro.',
  params: { escala: [1, 'tamanho'], luz: [true, 'acende uma luz quente em volta'], seed: [3, 'semente'] },
  make(g, p) {
    const up = fogueira(g, sorteio(p.seed), { escala: p.escala, luz: p.luz });
    g.userData.update = up;
  },
});

register('mamute', {
  category: 'prehistoria',
  label: 'Mamute-lanoso',
  description: 'Mamute peludo e redondo com presas curvas, tromba que balança, orelhinhas e rabo. A frente aponta para +Z (vira sozinho para onde anda). anda [[de,ate]] faz as pernas andarem. Altura ~4,3 m com escala 1.',
  params: { escala: [1, 'tamanho'], cor: ['#7a4a2a', 'cor do pelo'], anda: [[], 'andando [[de, ate]]'], sempreAnda: [false, 'pernas sempre andando'], presas: [true, 'presas'], seed: [5, 'semente'] },
  variants: { filhote: { escala: 0.55, presas: false, cor: '#8a5a32' }, ruivo: { cor: '#9a5a2e' } },
  make(g, p) {
    const m = mamute(g, sorteio(p.seed), { cor: p.cor, escala: p.escala, presas: p.presas });
    g.userData.update = (t) => m.update(t, p.sempreAnda || dentro(p.anda, t));
  },
});

register('cabana_pele', {
  category: 'prehistoria',
  label: 'Cabana de pele',
  description: 'Tenda cônica de couro costurado com varas saindo pelo topo, porta escura na frente (+Z) e pedras segurando a borda. 4 m de diâmetro, 4 m de altura.',
  params: { escala: [1, 'tamanho'], seed: [2, 'semente'] },
  make(g, p) { g.add(new THREE.Mesh(cabanaGeo(sorteio(p.seed), p.escala), matV({ roughness: 1, side: THREE.DoubleSide }))); },
});

register('forno_barro', {
  category: 'prehistoria',
  label: 'Forno de barro (fundição)',
  description: 'Forno de barro em cúpula com boca acesa na frente (+Z), brasas brilhando lá dentro, um cano de bambu soprando ar pela lateral (-X) e um potinho (cadinho) com metal derretido em cima. aceso liga o brilho. ~1,6 m de altura.',
  params: { aceso: [true, 'brasas acesas'], cadinho: [true, 'potinho com metal derretido em cima'], seed: [4, 'semente'] },
  make(g, p) {
    const r = sorteio(p.seed);
    const nn = ruido(9);
    const cup = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    const pc = cup.attributes.position;
    for (let i = 0; i < pc.count; i++) { const x = pc.getX(i), y = pc.getY(i), z = pc.getZ(i); const k = 1 + (nn(x * 3 + 2, z * 3 + y * 2) - 0.5) * 0.1; pc.setXYZ(i, x * k * 0.95, y * 1.35, z * k * 0.95); }
    cup.computeVertexNormals();
    const partes = [
      peca(cup, null, { cores: (x, y, z) => (Math.floor((y * 5 + nn(x * 4, z * 4) * 2)) % 2 ? '#b8683c' : '#c97a48') }),
      peca(new THREE.TorusGeometry(0.28, 0.1, 16, 32), '#8f4a28', { pos: [0, 1.32, 0], rot: [Math.PI / 2, 0, 0] }),
      peca(new THREE.SphereGeometry(1, 24, 12, -Math.PI / 2, Math.PI, 0, Math.PI / 2), '#2a140b', { pos: [0, 0, 0.86], esc: [0.36, 0.5, 0.12] }),
      haste([-2.2, 0.55, 0.1], [-0.82, 0.32, 0.05], 0.07, 0.07, '#c9b26a', 16),
      peca(new THREE.TorusGeometry(0.08, 0.025, 10, 20), '#9a8448', { pos: [-1.6, 0.46, 0.08], rot: [0, Math.PI / 2, 0.16] }),
    ];
    for (let k = 0; k < 6; k++) partes.push(peca(new THREE.IcosahedronGeometry(0.16, 3), '#9a9286', { pos: [Math.cos(k) * 1.05, 0.08, Math.sin(k) * 1.05 - 0.1] }));
    if (p.cadinho) {
      partes.push(peca(new THREE.CylinderGeometry(0.22, 0.16, 0.24, 24), '#6b4a35', { pos: [0, 1.5, 0] }));
    }
    g.add(new THREE.Mesh(junta(partes), matV({ roughness: 1 })));
    const objs = [];
    if (p.aceso) {
      const boca = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12, -Math.PI / 2, Math.PI, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ff8a2a', emissive: '#ff5a00', emissiveIntensity: 1.5 }));
      boca.scale.set(0.26, 0.36, 0.08); boca.position.set(0, 0.02, 0.9); g.add(boca); objs.push(boca);
      const topo = new THREE.Mesh(new THREE.CircleGeometry(0.27, 32), new THREE.MeshStandardMaterial({ color: '#ff9a3a', emissive: '#ff6a10', emissiveIntensity: 1.4 }));
      topo.rotation.x = -Math.PI / 2; topo.position.y = 1.31; g.add(topo); objs.push(topo);
      if (p.cadinho) { const met = new THREE.Mesh(new THREE.CircleGeometry(0.19, 32), new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff7a00', emissiveIntensity: 1.6 })); met.rotation.x = -Math.PI / 2; met.position.y = 1.63; g.add(met); objs.push(met); }
      const L = new THREE.PointLight('#ff9a4d', 4, 6, 1.6); L.position.set(0, 0.6, 1.3); g.add(L); objs.push(L);
    }
    g.userData.update = (t) => { for (const o of objs) { if (o.isLight) o.intensity = 3.5 + Math.sin(t * 10) * 0.7; else o.material.emissiveIntensity = 1.3 + Math.sin(t * 8 + r()) * 0.3; } };
  },
});

register('caverna_interior', {
  category: 'prehistoria',
  label: 'Interior de caverna',
  description: 'Salão de caverna em cúpula de rocha clara (~12 m de largura, 5 m de altura) com a boca aberta para +Z, pinturas rupestres coloridas na parede do fundo (-Z), estalactites, peles de bicho no chão, pedras e uma fogueira viva em fogo=[x,z]. Ponha a câmera perto da boca (z ~ 4) olhando para dentro.',
  params: { fogo: [[1.6, -1.2], 'posição [x,z] da fogueira (null = sem fogo)'], peles: [true, 'peles no chão'], seed: [12, 'semente'] },
  make(g, p) {
    const r = sorteio(p.seed);
    const nn = ruido(p.seed);
    // cúpula aberta na frente (+Z)
    const ab = 1.15;
    const geo = new THREE.SphereGeometry(1, 96, 40, Math.PI / 2 + ab / 2, Math.PI * 2 - ab, 0, Math.PI / 2);
    geo.deleteAttribute('uv');
    const pp = geo.attributes.position;
    const cores = new Float32Array(pp.count * 3);
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
      const k = 1 + (nn(x * 3 + 4, z * 3 + y * 2.5) - 0.5) * 0.16;
      pp.setXYZ(i, x * 6.2 * k, y * 4.8 * k, z * 6.2 * k);
      const faixa = Math.floor(y * 7 + nn(x * 4, z * 4) * 3);
      C.set(['#d9c8a8', '#cbb894', '#e3d4b6', '#bfa983'][((faixa % 4) + 4) % 4]);
      cores[i * 3] = C.r; cores[i * 3 + 1] = C.g; cores[i * 3 + 2] = C.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    geo.computeVertexNormals();
    const casca = new THREE.Mesh(geo, matV({ side: THREE.DoubleSide, roughness: 1 }));
    casca.userData.semSombra = true;
    casca.castShadow = false;
    g.add(casca);
    // chão
    const chao = new THREE.Mesh(new THREE.CircleGeometry(6.3, 64), new THREE.MeshStandardMaterial({ color: '#a8916c', roughness: 1 }));
    chao.rotation.x = -Math.PI / 2; chao.position.y = 0.01; chao.receiveShadow = true; g.add(chao);
    // pinturas na parede do fundo
    const tex = texPinturas();
    const pg = new THREE.PlaneGeometry(7.5, 3.0, 40, 12);
    const p2 = pg.attributes.position;
    for (let i = 0; i < p2.count; i++) { const x = p2.getX(i); p2.setZ(i, (x * x) / 14); }
    pg.computeVertexNormals();
    const pint = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: tex, color: tex ? '#e6d6b8' : '#cdb894', transparent: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 }));
    pint.position.set(0, 2.2, -5.55);
    pint.material.blending = THREE.MultiplyBlending;
    pint.material.transparent = true;
    g.add(pint);
    // estalactites e pedras
    const pedras = [];
    for (let k = 0; k < 18; k++) {
      const a = r() * Math.PI * 2, d = 1 + r() * 3.5;
      const x = Math.cos(a) * d, z = Math.sin(a) * d - 1;
      const hy = 4.8 * Math.sqrt(Math.max(0.05, 1 - (d / 6.2) ** 2)) - 0.1;
      pedras.push(peca(new THREE.ConeGeometry(0.12 + r() * 0.12, 0.5 + r() * 0.8, 16), '#c9b694', { pos: [x, hy - 0.4, z], rot: [Math.PI, 0, 0] }));
    }
    for (let k = 0; k < 14; k++) {
      const a = r() * Math.PI * 2;
      if (Math.sin(a) > 0.55) continue;
      const d = 4.6 + r() * 1.2;
      pedras.push(peca(new THREE.IcosahedronGeometry(0.3 + r() * 0.35, 3), '#b5a283', { pos: [Math.cos(a) * d, 0.15, Math.sin(a) * d], esc: [1.2, 0.7, 1] }));
    }
    if (p.peles) {
      for (const [x, z, ry, cor] of [[-2.2, -1.5, 0.4, '#8a5a32'], [-1.4, 1.1, -0.3, '#a8784a'], [2.9, 0.8, 1.2, '#6b4a30']]) {
        const pel = new THREE.CircleGeometry(1, 32);
        const q = pel.attributes.position;
        for (let i = 0; i < q.count; i++) { const a = Math.atan2(q.getY(i), q.getX(i)); const k = 1 + Math.sin(a * 5) * 0.12; q.setXY(i, q.getX(i) * k * 1.3, q.getY(i) * k * 0.85); }
        pedras.push(peca(pel, cor, { pos: [x, 0.04, z], rot: [-Math.PI / 2, 0, ry] }));
      }
    }
    g.add(new THREE.Mesh(junta(pedras), matV({ roughness: 1 })));
    // luz de dentro (mantém a caverna alegre e clara)
    const amb = new THREE.PointLight('#fff1d6', 9, 16, 1.2); amb.position.set(0, 3.6, 0.5); g.add(amb);
    let up = null;
    if (p.fogo) { const f = new THREE.Group(); f.position.set(p.fogo[0], 0, p.fogo[1]); g.add(f); up = fogueira(f, r, { escala: 1 }); }
    g.userData.update = (t) => { if (up) up(t); };
  },
});

register('paisagem_era_gelo', {
  category: 'paisagens',
  label: 'Era do gelo (paredão com caverna)',
  description: 'Mundo da era do gelo há 40 mil anos: campo de capim com manchas de neve, paredão de calcário claro em z=paredao com a boca escura da caverna em x=caverna (virada para +Z), fogueira viva em fogueira=[x,z], cabanas de pele, pedras, pinheiros nevados, rio azul em x=rio, manada de mamutes andando ao longe e montanhas nevadas no horizonte.',
  params: {
    livre: [[[0, 0, 4]], 'círculos [x,z,raio] sem nada alto'],
    paredao: [-10, 'z da base do paredão (rocha para -Z)'],
    caverna: [0, 'x da boca da caverna'],
    fogueira: [[2.6, -3], 'posição [x,z] da fogueira (null = nenhuma)'],
    cabanas: [[[-8, -4], [9, -5.5]], 'cabanas de pele [[x,z], ...]'],
    rio: [24, 'x do rio (null = sem rio)'],
    rioCongelado: [false, 'true = rio de gelo (azul-claro brilhante, com placas e rachaduras)'],
    mamutes: [[[-60, -70, 1.2], [-48, -78, 1.25], [-70, -82, 1.3]], 'mamutes ao longe [[x,z,giro], ...]'],
    neve: [0.35, 'quanto de neve no chão (0..1)'],
    seed: [21, 'semente'],
  },
  make(g, p) {
    const r = sorteio(p.seed);
    const z0 = p.paredao;
    const plano = (x, z) => {
      const d = Math.hypot(x, z);
      return d < 50 ? 0 : suave(50, 160, d) * (ruido(p.seed + 3)(x / 60, z / 60) - 0.3) * 10;
    };
    const ok = criaLivre(p.livre, 0);
    const limNeve = 0.72 - p.neve * 0.25;
    const nNeve = ruido(p.seed + 40);
    chaoMalha(g, {
      seed: p.seed, relevo: plano, livre: p.livre, clareira: '#9c8a68',
      paleta: [[0.42, '#7fa24a'], [0.58, '#8fb052'], [1, '#a3b15e']],
      tons: ['#5f6f3a', '#f2f2ea', '#8a7a50'],
      faixas: [
        (x, z) => { const d = Math.hypot(x, z); if (d < 16) return null; const v = nNeve(x / 24, z / 24); return v > limNeve ? ['#f1f5f8', suave(limNeve, limNeve + 0.04, v) * suave(16, 30, d)] : null; },
        (x, z) => (p.rio != null && Math.abs(x - (p.rio + Math.sin(z / 22) * 4)) < 6.5 ? ['#c9b98f', 0.85] : null),
        (x, z) => (z < z0 + 3 && z > z0 - 2 && Math.abs(x) < 70 ? ['#b5a283', 0.7] : null),
      ],
    });
    // paredão de calcário: blocos lisos lado a lado
    const blocos = [[0, 0, 11, 9.5, 5.5], [-15, -1.5, 9, 12, 6], [15, -1, 9, 11, 6], [-30, -3, 12, 15, 7], [31, -3, 11, 14, 7], [-50, -6, 14, 17, 8], [52, -6, 14, 16, 8], [-9, -6, 9, 14, 6], [9, -6, 8, 15, 6]];
    for (const [bx, bz, w, h, d] of blocos) {
      const m = new THREE.Mesh(rochaGeo(r, { w, h, d, musgo: '#8aa653', neve: 0.12, achata: 0.25, tons: ['#d6c4a0', '#c2ad86', '#e2d3b4', '#b39d78'] }), matV({ roughness: 1 }));
      m.position.set(p.caverna + bx, -0.6, z0 + bz - d * 0.85);
      g.add(m);
    }
    // boca da caverna (escura, com borda de pedras e estalactites)
    {
      const zf = z0 - 5.5 * 0.85 + 5.5 * 0.97 - 0.35;
      const boca = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, -Math.PI / 2, Math.PI, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2a1d16', roughness: 1 }));
      boca.scale.set(2.3, 3.1, 0.7);
      boca.position.set(p.caverna, 0, zf);
      g.add(boca);
      const borda = [];
      for (let k = 0; k <= 12; k++) {
        const a = Math.PI * (k / 12);
        borda.push(peca(new THREE.IcosahedronGeometry(0.42 + r() * 0.25, 3), ['#d3c4a6', '#bfae8c'][k % 2], { pos: [p.caverna + Math.cos(a) * 2.45, Math.sin(a) * 3.25, zf + 0.45], esc: [1, 0.85, 0.7] }));
      }
      for (let k = 0; k < 5; k++) borda.push(peca(new THREE.ConeGeometry(0.14, 0.6 + r() * 0.4, 16), '#cbbb9a', { pos: [p.caverna - 1.2 + k * 0.6, 2.85 - Math.abs(k - 2) * 0.25, zf + 0.6], rot: [Math.PI, 0, 0] }));
      g.add(new THREE.Mesh(junta(borda), matV({ roughness: 1 })));
    }
    // cabanas de pele
    for (const [cx, cz] of p.cabanas || []) {
      const m = new THREE.Mesh(cabanaGeo(r, 1), matV({ roughness: 1, side: THREE.DoubleSide }));
      m.position.set(cx, 0, cz); m.rotation.y = Math.atan2(-cx, 6 - cz) * 0.8; g.add(m);
    }
    // fogueira
    let upFogo = null;
    if (p.fogueira) {
      const f = new THREE.Group(); f.position.set(p.fogueira[0], 0, p.fogueira[1]); g.add(f);
      upFogo = fogueira(f, r, { escala: 1.1 });
      // toras para sentar
      g.add(new THREE.Mesh(junta([
        haste([p.fogueira[0] - 1.9, 0.22, p.fogueira[1] - 0.6], [p.fogueira[0] - 1.6, 0.22, p.fogueira[1] + 0.9], 0.22, 0.22, '#7a5230', 20),
        haste([p.fogueira[0] + 0.6, 0.22, p.fogueira[1] - 1.9], [p.fogueira[0] + 1.8, 0.22, p.fogueira[1] - 1.0], 0.22, 0.22, '#6b4a2b', 20),
      ]), matV()));
    }
    // pedras soltas
    const pedra = new THREE.IcosahedronGeometry(1, 3);
    const pedrasL = pontos(r, 120, 8, 120, (x, z, f) => ok(x, z, f) && z > z0 + 1 && (p.rio == null || Math.abs(x - p.rio) > 9), 1.5).map((q) => ({ x: q.x, y: 0.1, z: q.z, s: 0.3 + r() * 0.8, sy: 0.25 + r() * 0.4, ry: r() * 6, cor: ['#c9c2b4', '#b3ab9c', '#d8d0c0'][Math.floor(r() * 3)] }));
    espalha(g, peca(pedra, '#ffffff'), pedrasL);
    // pinheiros nevados
    const pin = pinheiroGeo(true);
    const pinL = pontos(r, 520, 16, 260, (x, z, f) => ok(x, z, f) && !(z > z0 - 14 && z < z0 + 2 && Math.abs(x - p.caverna) < 60) && (p.rio == null || Math.abs(x - p.rio) > 10), 2, 1.25)
      .map((q) => ({ x: q.x, y: plano(q.x, q.z) - 0.1, z: q.z, s: 0.9 + r() * 0.9, sy: 1 + r() * 0.8, ry: r() * 6 }));
    for (let k = 0; k < 60; k++) { const x = p.caverna + (r() - 0.5) * 130, z = z0 - 18 - r() * 30; pinL.push({ x, y: 4 + r() * 6, z, s: 1 + r(), sy: 1.2 + r(), ry: r() * 6 }); }
    espalha(g, pin, pinL);
    // rio
    if (p.rio != null) {
      const rg = new THREE.PlaneGeometry(9, 700, 1, 200);
      rg.rotateX(-Math.PI / 2);
      const q = rg.attributes.position;
      for (let i = 0; i < q.count; i++) { const z = q.getZ(i); q.setX(i, q.getX(i) + p.rio + Math.sin(z / 22) * 4); q.setY(i, Math.max(0.06, plano(q.getX(i), z) + 0.06)); }
      rg.computeVertexNormals();
      const rio = new THREE.Mesh(rg, new THREE.MeshStandardMaterial(p.rioCongelado ? { color: '#bfe3f2', roughness: 0.08, metalness: 0.1 } : { color: '#4aa8dc', roughness: 0.25, metalness: 0.05 }));
      rio.userData.semSombra = true;
      g.add(rio);
      const gelo = [];
      if (p.rioCongelado) for (let k = 0; k < 70; k++) { const z = -60 + r() * 120; const zz = z; gelo.push(peca(new THREE.BoxGeometry(0.04, 0.02, 1.2 + r() * 2.5), '#8fc9e0', { pos: [p.rio + Math.sin(zz / 22) * 4 + (r() - 0.5) * 7, 0.075, zz], rot: [0, r() * 3, 0] })); }
      for (let k = 0; k < (p.rioCongelado ? 40 : 16); k++) { const z = -80 + r() * 160; gelo.push(peca(new THREE.CylinderGeometry(0.5 + r() * 0.6, 0.6 + r() * 0.6, 0.12, 20), '#f2f8fb', { pos: [p.rio + Math.sin(z / 22) * 4 + (r() - 0.5) * 5, 0.1, z] })); }
      g.add(new THREE.Mesh(junta(gelo), matV({ roughness: 0.3 })));
    }
    // montanhas nevadas no horizonte
    const mg = [];
    for (let k = 0; k < 22; k++) {
      const a = (k / 22) * Math.PI * 2 + r() * 0.2;
      const d = 320 + r() * 160;
      const m = new THREE.Mesh(montanhaGeo(r), matV({ roughness: 1, fog: false }));
      const h = 90 + r() * 110;
      m.scale.set(110 + r() * 90, h, 90 + r() * 60);
      m.position.set(Math.cos(a) * d, h / 2 - 6, Math.sin(a) * d);
      m.userData.semSombra = true;
      g.add(m);
      mg.push(m);
    }
    // mamutes ao longe
    const ms = (p.mamutes || []).map(([x, z, giro], i) => { const grupo = new THREE.Group(); grupo.position.set(x, 0, z); grupo.rotation.y = giro ?? 0; g.add(grupo); return { m: mamute(grupo, r, { escala: 1 + (i % 2) * 0.15 }), grupo, x, z, giro: giro ?? 0, fase: i * 0.7 }; });
    let pronto = false;
    g.userData.update = (t) => {
      if (!pronto) { pronto = true; g.traverse((o) => { if (o.userData.semSombra) { o.castShadow = false; o.receiveShadow = false; } if (o.userData.semSombraPropria) o.castShadow = false; }); }
      if (upFogo) upFogo(t);
      for (const o of ms) {
        o.m.update(t + o.fase, true, 0.7);
        const d = t * 0.9;
        o.grupo.position.set(o.x + Math.sin(o.giro) * d, 0, o.z + Math.cos(o.giro) * d);
      }
    };
  },
});

register('roda_pedra', {
  category: 'prehistoria',
  label: 'Roda de pedra',
  description: 'Roda grossa de pedra com furo no meio e um galho de eixo, em pé (rola para +Z). Gira sozinha quando se move (movimentos). Diâmetro ~1 m.',
  params: { raio: [0.5, 'raio (m)'], eixo: [true, 'galho atravessando o furo'] },
  make(g, p) {
    const R = p.raio;
    const roda = new THREE.Group();
    roda.position.y = R;
    roda.userData.wheelRadius = R;
    const corpo = new THREE.TorusGeometry(R * 0.62, R * 0.38, 24, 64);
    const nn = ruido(5);
    const q = corpo.attributes.position;
    for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i); const k = 1 + (nn(x * 4 + 3, y * 4 + z * 3) - 0.5) * 0.06; q.setXYZ(i, x * k, y * k, z * 1.15); }
    corpo.computeVertexNormals();
    corpo.rotateY(Math.PI / 2);
    const partes = [peca(corpo, null, { cores: (x, y, z) => (nn(y * 6 + 1, z * 6) > 0.52 ? '#9a9286' : '#b3ab9c') })];
    if (p.eixo) partes.push(haste([-R * 1.1, 0, 0], [R * 1.1, 0, 0], 0.06, 0.06, '#6b4a2b', 16));
    roda.add(new THREE.Mesh(junta(partes), matV({ roughness: 1 })));
    g.add(roda);
  },
});

register('brinquedo_rodas', {
  category: 'prehistoria',
  label: 'Brinquedo de rodinhas (cachorrinho de barro)',
  description: 'Cachorrinho de barro pintado sobre quatro rodinhas, como os brinquedos com rodas da América Central antiga. Rodinhas giram quando se move (frente para +Z). ~45 cm.',
  params: { escala: [1, 'tamanho'], cor: ['#d98a4a', 'cor do barro'] },
  make(g, p) {
    const s = p.escala;
    const corpo = new THREE.Group();
    corpo.scale.setScalar(s);
    const partes = [
      peca(new THREE.CapsuleGeometry(0.11, 0.22, 12, 32), p.cor, { pos: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0] }),
      peca(new THREE.SphereGeometry(0.1, 32, 20), p.cor, { pos: [0, 0.3, 0.2] }),
      peca(new THREE.CapsuleGeometry(0.04, 0.06, 8, 16), p.cor, { pos: [0, 0.27, 0.3], rot: [Math.PI / 2, 0, 0] }),
      peca(new THREE.ConeGeometry(0.035, 0.08, 16), '#a85a2a', { pos: [-0.06, 0.4, 0.18] }),
      peca(new THREE.ConeGeometry(0.035, 0.08, 16), '#a85a2a', { pos: [0.06, 0.4, 0.18] }),
      peca(new THREE.CylinderGeometry(0.015, 0.01, 0.12, 12), p.cor, { pos: [0, 0.26, -0.2], rot: [-0.9, 0, 0] }),
      peca(new THREE.SphereGeometry(0.018, 12, 8), '#1a1a1a', { pos: [-0.045, 0.33, 0.29] }),
      peca(new THREE.SphereGeometry(0.018, 12, 8), '#1a1a1a', { pos: [0.045, 0.33, 0.29] }),
    ];
    // pintinhas
    for (let k = 0; k < 6; k++) partes.push(peca(new THREE.SphereGeometry(0.025, 12, 8), '#7a2e16', { pos: [(k % 2 ? 1 : -1) * 0.1, 0.22 + (k % 3) * 0.03, -0.12 + k * 0.05], esc: [0.4, 1, 1] }));
    corpo.add(new THREE.Mesh(junta(partes), matV({ roughness: 0.8 })));
    for (const [x, z] of [[-0.13, 0.12], [0.13, 0.12], [-0.13, -0.12], [0.13, -0.12]]) {
      const r = new THREE.Group();
      r.position.set(x, 0.06, z);
      r.userData.wheelRadius = 0.06 * s;
      r.add(new THREE.Mesh(peca(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 32), '#c97a3a', { rot: [0, 0, Math.PI / 2] }), matV()));
      corpo.add(r);
    }
    corpo.add(new THREE.Mesh(junta([haste([-0.16, 0.06, 0.12], [0.16, 0.06, 0.12], 0.012, 0.012, '#6b4a2b', 8), haste([-0.16, 0.06, -0.12], [0.16, 0.06, -0.12], 0.012, 0.012, '#6b4a2b', 8)]), matV()));
    g.add(corpo);
  },
});
