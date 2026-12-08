// Procura bonecos 2D atravessando objetos do cenário (caminhão, mesa, prédio, poste...) ao longo de cada cena.
// Uso (da raiz do pack): node <skill>/scripts/checar_colisoes.mjs projects/<nome>
// Como funciona: o boneco é um plano de frente para a câmera; em vários instantes da cena calcula esse plano
// (posição do boneco + direção da câmera naquele instante) e testa contra a caixa de cada peça de cada objeto.
// Ignora paisagens (paisagem_*: elas já abrem espaço com liberarPaisagens), mapa/chão/rua e peças baixas (degraus < 12 cm).
// Sai com código 1 se achar colisão.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const proj = process.argv[2];
if (!proj) { console.error('uso: node checar_colisoes.mjs projects/<nome>'); process.exit(2); }
const raiz = process.cwd();
const THREE = await import(pathToFileURL(path.join(raiz, 'node_modules/three/build/three.module.js')).href);
const { makeScenery, SCENERY } = await import(pathToFileURL(path.join(raiz, 'assets/index.js')).href);
const sb = JSON.parse(fs.readFileSync(path.join(proj, 'storyboard.json'), 'utf8'));

const IGNORA = (a) => a.startsWith('paisagem_') || ['mapa2d', 'chao', 'rua_reta', 'cruzamento', 'bandeirinhas', 'rua_camadas', 'campo_futebol', 'bueiro'].includes(a);
const DEG = Math.PI / 180;
const n3 = (p, y = 0) => (!p ? [0, y, 0] : p.length === 2 ? [p[0], y, p[1]] : p);

// posição (x,y,z) e giro de um objeto no instante t, seguindo "movimentos" em linha reta
function estado(o, t) {
  const p0 = n3(o.pos);
  let x = p0[0], z = p0[2], yaw = (o.giro || 0) * DEG;
  for (const m of (o.movimentos || []).slice().sort((a, b) => a.de - b.de)) {
    const dx = m.para[0] - x, dz = m.para[1] - z;
    if (t <= m.de) break;
    if (Math.hypot(dx, dz) > 0.01) yaw = Math.atan2(dx, dz);
    const k = Math.min(1, (t - m.de) / Math.max(0.001, m.ate - m.de));
    x += dx * k; z += dz * k;
    if (k < 1) break;
  }
  return { x, y: p0[1], z, yaw };
}
// câmera no instante t (travelling de→para, fixa, ou o primeiro pos encontrado)
function camEm(c, t, cena) {
  const cam = c || {};
  if (cam.de?.pos && cam.para?.pos) {
    const k = Math.min(1, Math.max(0, (t - cena.inicio) / Math.max(0.001, cena.fim - cena.inicio)));
    return cam.de.pos.map((v, i) => v + (cam.para.pos[i] - v) * k);
  }
  if (cam.pos) return cam.pos;
  let achado = null;
  const busca = (v) => { if (achado || !v || typeof v !== 'object') return; if (Array.isArray(v.pos)) achado = v.pos; else Object.values(v).forEach(busca); };
  busca(cam);
  return achado;
}

const caixasCache = new Map();
function caixasDe(o) {
  const chave = JSON.stringify([o.asset, o.variante, o.params]);
  if (!caixasCache.has(chave)) {
    const g = makeScenery(o.asset, { ...(o.variante ? { variant: o.variante } : {}), ...(o.params || {}) });
    g.updateMatrixWorld(true);
    const lista = [];
    g.traverse((m) => {
      if (!m.isMesh || m.userData.semSombra) return;
      const b = new THREE.Box3().setFromObject(m);
      if (b.isEmpty()) return;
      lista.push({ b, nome: m.name || m.geometry?.type || 'peça' });
    });
    caixasCache.set(chave, lista);
  }
  return caixasCache.get(chave);
}
function paramsBoneco(o) {
  const def = SCENERY.boneco2d;
  const base = Object.fromEntries(Object.entries(def.params || {}).map(([k, v]) => [k, v[0]]));
  return { ...base, ...(o.variante ? def.variants?.[o.variante] : {}), ...(o.params || {}) };
}

let problemas = 0;
sb.cenas.forEach((cena, ci) => {
  const objs = cena.objetos || [];
  const bonecos = objs.filter((o) => o.asset === 'boneco2d');
  const solidos = objs.filter((o) => o.asset !== 'boneco2d' && SCENERY[o.asset] && !IGNORA(o.asset));
  if (!bonecos.length || !solidos.length) return;
  const vistos = new Set();
  const N = 14;
  for (let i = 0; i <= N; i++) {
    const t = cena.inicio + ((cena.fim - cena.inicio) * i) / N;
    const cam = camEm(cena.camera, t, cena);
    for (const b of bonecos) {
      if (b.aparece !== undefined && t < b.aparece) continue;
      const pb = paramsBoneco(b);
      const alt = pb.altura || 1.55;
      const u = alt / 1.55;
      const e = estado(b, t);
      // direção do plano: perpendicular à linha boneco→câmera
      let lx = 1, lz = 0;
      if (cam) { const dx = cam[0] - e.x, dz = cam[2] - e.z, L = Math.hypot(dx, dz) || 1; lx = -dz / L; lz = dx / L; }
      const meia = 0.34 * u;
      for (const s of solidos) {
        const es = estado(s, t);
        const esc = s.escala || 1;
        const M = new THREE.Matrix4().compose(new THREE.Vector3(es.x, es.y, es.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), es.yaw), new THREE.Vector3(esc, esc, esc));
        for (const { b: caixa0, nome } of caixasDe(s)) {
          const c = caixa0.clone().applyMatrix4(M);
          if (c.max.y < e.y + 0.12) continue; // chão/degrau: pode pisar em cima
          if (c.min.y > e.y + alt * 0.98) continue; // tudo acima da cabeça
          let bate = false;
          for (let k = -4; k <= 4 && !bate; k++) {
            const px = e.x + (lx * meia * k) / 4, pz = e.z + (lz * meia * k) / 4;
            if (px > c.min.x + 0.02 && px < c.max.x - 0.02 && pz > c.min.z + 0.02 && pz < c.max.z - 0.02) bate = true;
          }
          const chave = `${ci}|${b.id}|${s.id}`;
          if (bate && !vistos.has(chave)) {
            vistos.add(chave);
            problemas++;
            console.log(`cena ${ci + 1} (${cena.inicio}–${cena.fim}s) t=${t.toFixed(2)}s: boneco "${b.id}" em [${e.x.toFixed(2)}, ${e.z.toFixed(2)}] atravessa "${s.id}" (${s.asset}, ${nome}, caixa x ${c.min.x.toFixed(1)}..${c.max.x.toFixed(1)} z ${c.min.z.toFixed(1)}..${c.max.z.toFixed(1)})`);
          }
        }
      }
    }
  }
});
console.log(problemas ? `\n${problemas} colisão(ões). Afaste o boneco, mude o caminho ou o objeto.` : 'Nenhum boneco atravessando objetos.');
process.exit(problemas ? 1 : 0);
