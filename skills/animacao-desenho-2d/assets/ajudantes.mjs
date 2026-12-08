// Ajudantes para montar storyboards do world3d por código (copie para a pasta do projeto).
// import { F, seguidor, trilha, multidao, frasesDe, cenaVazia } from './ajudantes.mjs';
import fs from 'node:fs';
import path from 'node:path';

// Forma livre: F('id', 'caixa'|'cilindro'|'esfera'|'cone'|'capsula', [x,y,z], [w,h,d], '#cor', { params:{emissivo,brilho,apoiada}, ...outros campos })
export function F(id, tipo, pos, tamanho, cor, extra = {}) {
  const { params = {}, ...resto } = extra;
  return { id, asset: 'forma', pos, params: { tipo, tamanho, cor, ...params }, ...resto };
}

// Objeto preso às costas (mochila, capa) ou a outro ponto de um personagem.
// keys = [[t, x, y, z, rumoGraus], ...] (posição do PÉ do personagem), offset = [lado, altura, frente]
export function seguidor(id, keys, { tamanho = [0.32, 0.4, 0.17], cor = '#4f5134', offset = [0, 0.92, -0.2], tipo = 'caixa' } = {}) {
  const pos = [];
  const giro = [];
  for (const [t, x, y, z, h] of keys) {
    const r = (h * Math.PI) / 180;
    const [lx, ly, lz] = offset;
    pos.push([t, [+(x + lx * Math.cos(r) + lz * Math.sin(r)).toFixed(3), +(y + ly).toFixed(3), +(z - lx * Math.sin(r) + lz * Math.cos(r)).toFixed(3)]]);
    giro.push([t, h]);
  }
  return { id, asset: 'forma', pos: pos[0][1], params: { tipo, tamanho, cor }, anim: { pos, giro, suave: false } };
}

// Gera as chaves [t,x,y,z,rumo] de um personagem que parte de p0 e segue "movimentos" em linha reta.
export function trilha(p0, giro0, movs, t0, t1) {
  const ks = [[t0, p0[0], p0[1], p0[2], giro0]];
  let [x, y, z] = p0;
  let h = giro0;
  for (const m of movs) {
    const hNovo = (Math.atan2(m.para[0] - x, m.para[1] - z) * 180) / Math.PI;
    ks.push([m.de, x, y, z, h], [m.de + 0.01, x, y, z, hNovo]);
    h = hNovo; x = m.para[0]; z = m.para[1];
    ks.push([m.ate, x, y, z, h]);
  }
  ks.push([t1, x, y, z, h]);
  return ks.sort((a, b) => a[0] - b[0]);
}

const PRESETS = ['homem', 'mulher', 'servente', 'velhinho', 'motorista', 'mulher', 'homem', 'velhinha', 'engenheira'];
const TOPS = ['#c0392b', '#2d6fb6', '#e3b23c', '#5fae6b', '#8e5ea2', '#f2f2f2', '#d96c3a', '#3f4a5c', '#a0522d'];
const BAIXOS = ['#3d5a80', '#4b4a52', '#7a5a3a', '#2f3540', '#6a6458', '#5a6b3a'];
const PELES = ['#f1c9a5', '#e0ac69', '#c68642', '#8d5524', '#5c3a1e', '#d9a066'];
const CABELOS = ['short', 'curly', 'long', 'ponytail', 'bald', 'fringe', 'bun', 'sides'];

// Multidão variada: n pessoas espalhadas em volta de "centro" (raio), olhando para "olha" ([x,z] ou 'camera').
// acao: clip aplicado a todos (ex.: 'cheer', 'listen_react', 'surprised'), com fase variada.
export function multidao(prefixo, n, { centro = [0, 0, 0], raio = 4, olha = 'camera', acao = 'listen_react', de = 0, ate = 999, seed = 1, chapeu = null, movs = null } = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const k = (i * 7 + seed * 13) % 97;
    const a = (i / n) * Math.PI * 2 + seed;
    const r = raio * (0.35 + (k % 10) / 15);
    const pos = [+(centro[0] + Math.cos(a) * r).toFixed(2), centro[1], +(centro[2] + Math.sin(a) * r).toFixed(2)];
    const ov = {
      skin: PELES[(i + seed) % PELES.length],
      top: { color: TOPS[(i * 3 + seed) % TOPS.length], sleeves: i % 2 ? 'short' : 'long' },
      bottom: { color: BAIXOS[(i + seed * 2) % BAIXOS.length] },
      hair: { style: CABELOS[(i + seed) % CABELOS.length], color: ['#2b1d14', '#1b1411', '#6b4a2b', '#c9c9c9'][i % 4] },
      hat: chapeu ? { type: chapeu.type, color: chapeu.color } : { type: 'none' },
    };
    const p = { id: `${prefixo}${i}`, preset: PRESETS[(i + seed) % PRESETS.length], pos, overrides: ov, viraPara: [{ em: de, alvo: olha }] };
    p.acoes = [{ clip: acao, de: de + (k % 5) * 0.07, ate }];
    if (movs) p.movimentos = movs(i, pos);
    out.push(p);
  }
  return out;
}

// Roupas prontas
export const TERNO = (cor = '#2f3540') => ({ top: { color: cor, sleeves: 'long' }, bottom: { color: cor, type: 'pants' }, shoes: '#1a1a1a', hat: { type: 'none' } });
export const OPERARIO = (cor = '#f28c28') => ({ top: { color: cor, sleeves: 'short' }, bottom: { color: '#3d5a80', type: 'pants' }, hat: { type: 'hardhat', color: '#ffc61a' } });

// Lê frases.json do projeto e devolve [inicio, fim] da frase que começa com "comeco".
export function frasesDe(dir) {
  const fr = JSON.parse(fs.readFileSync(path.join(dir, 'frases.json'), 'utf8'));
  return (comeco) => {
    const f = fr.find((x) => x.texto.toLowerCase().startsWith(comeco.toLowerCase()));
    if (!f) throw new Error(`frase não encontrada: ${comeco}`);
    return [f.inicio, f.fim];
  };
}

// Junta cenas consecutivas garantindo que não haja buraco entre elas.
export function costurar(cenas, duracao) {
  cenas.sort((a, b) => a.inicio - b.inicio);
  for (let i = 0; i < cenas.length - 1; i++) cenas[i].fim = cenas[i + 1].inicio;
  cenas[0].inicio = 0;
  cenas[cenas.length - 1].fim = duracao;
  return cenas;
}

// Corta para dentro de cada cena tudo o que tem [de, ate] (ações, movimentos, textos, elementos, efeitos, fluxos).
// Assim dá para escrever "ate: 999" ou faixas longas sem gerar avisos do validador.
export function limitarAoIntervalo(cenas) {
  const corta = (lista, c) => (lista || []).forEach((x) => {
    if (x.de !== undefined && x.de < c.inicio) x.de = c.inicio;
    if (x.ate !== undefined && x.ate > c.fim) x.ate = c.fim;
  });
  for (const c of cenas) {
    corta(c.textos, c); corta(c.elementos, c); corta(c.efeitos, c); corta(c.fluxos, c);
    for (const p of c.personagens || []) { corta(p.acoes, c); corta(p.movimentos, c); }
    for (const o of c.objetos || []) corta(o.movimentos, c);
  }
  return cenas;
}

// Espalha itens com [de, ate] (textos, elementos, efeitos) por todas as cenas que eles atravessam.
// Ex.: distribuir(cenas, 'textos', [{ texto: 'FALTAM 1000 DIAS', de: 15, ate: 20.7, estilo: 'destaque' }])
// Use para o contador e o preto e branco que duram mais de uma cena. Rode depois de costurar().
export function distribuir(cenas, campo, itens) {
  for (const it of itens) {
    for (const c of cenas) {
      const de = Math.max(it.de, c.inicio);
      const ate = Math.min(it.ate, c.fim);
      if (ate - de > 0.05) (c[campo] ||= []).push({ ...it, de: +de.toFixed(3), ate: +ate.toFixed(3) });
    }
  }
  return cenas;
}

// ---------- estilo desenho 2D (asset boneco2d) ----------
// Boneco 2D: B2D('ze', 'soldado', [x,0,z], { fala:[[1,3]], gestos:[[1,3,'aponta']], expressao:'feliz' }, { movimentos:[...] })
export function B2D(id, variante, pos, params = {}, extra = {}) {
  const o = { id, asset: 'boneco2d', pos, params, ...extra };
  if (variante) o.variante = variante;
  return o;
}
// Transição "alguém passa na frente da câmera": um boneco cruza a tela bem perto da lente em "dur" segundos.
export function varre(id, cam, t0, dur = 0.4, { variante = 'operario', params = {}, dist = 1.0, lado = 1 } = {}) {
  const [px, , pz] = cam.pos;
  const [lx, , lz] = cam.olha;
  const n = Math.hypot(lx - px, lz - pz) || 1;
  const d = [(lx - px) / n, (lz - pz) / n];
  const dir = [-d[1] * lado, d[0] * lado]; // direita da tela
  const c = [px + d[0] * dist, pz + d[1] * dist];
  const a = [c[0] - dir[0] * 1.4, c[1] - dir[1] * 1.4];
  const b = [c[0] + dir[0] * 1.4, c[1] + dir[1] * 1.4];
  return B2D(id, variante, [+a[0].toFixed(3), Math.max(0, cam.pos[1] - 1.35), +a[1].toFixed(3)], { corre: [[t0, t0 + dur]], expressao: 'gritando', ...params }, { movimentos: [{ de: t0, ate: t0 + dur, para: [+b[0].toFixed(3), +b[1].toFixed(3)] }] });
}
// Nuvenzinha de poeira atrás de quem corre
export const poeiraDe = (id, de, ate, taxa = 4) => ({ material: 'vapor', origem: { ancora: id, desloca: [0, 0.08, 0] }, taxa, tamanho: 0.11, subida: 0.5, de, ate });
// "Soco" de zoom numa palavra-chave (termine no fim da cena para esconder a volta)
export const soco = (de, ate, para = 1.12) => ({ tipo: 'zoom', de, ate, para });

// ---------- paisagens 3D (assets paisagem_*) ----------
// Raio "livre" aproximado de cada asset (nada alto da paisagem nasce em cima dele).
const RAIO_ASSET = { nau: 9, acampamento_expedicao: 6, obelisco: 1.6, predio_estrutura: 11, guindaste: 5, caminhao_cacamba: 5, betoneira: 5, escavadeira: 6, casa_obra: 6, mapa2d: 9, monte: 3, casa_colonial: 7, casa_simples: 6 };
// Objeto de paisagem com livre:"auto" — preencha com liberarPaisagens(cenas) depois de montar as cenas.
export const paisagem = (tipo, params = {}, id = 'paisagem') => ({ id, asset: `paisagem_${tipo}`, pos: [0, 0, 0], params: { livre: 'auto', ...params } });
// Calcula, em cada cena, os círculos livres: o caminho da câmera até o alvo (para nada tapar a ação) e a área de cada objeto.
export function liberarPaisagens(cenas) {
  for (const c of cenas) {
    const pais = (c.objetos || []).filter((o) => String(o.asset).startsWith('paisagem_') && o.params?.livre === 'auto');
    if (!pais.length) continue;
    const livre = [];
    const cams = [];
    const junta = (v) => { if (v && typeof v === 'object') { if (Array.isArray(v.pos) && Array.isArray(v.olha)) cams.push(v); for (const k of Object.keys(v)) if (k !== 'pos' && k !== 'olha') junta(v[k]); } };
    junta(c.camera);
    for (const { pos, olha } of cams) {
      const dx = olha[0] - pos[0], dz = olha[2] - pos[2];
      const L = Math.hypot(dx, dz);
      const n = Math.max(1, Math.ceil(L / 1.5));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        livre.push([+(pos[0] + dx * t).toFixed(2), +(pos[2] + dz * t).toFixed(2), +(2.6 + Math.min(4, L * t * 0.08)).toFixed(2)]);
      }
      if (pos[1] > 4) livre.push([pos[0], pos[2], 6]); // câmera alta: limpa embaixo dela
    }
    for (const o of c.objetos || []) {
      if (String(o.asset).startsWith('paisagem_')) continue;
      const r = RAIO_ASSET[o.asset] ?? (o.asset === 'boneco2d' ? 1.2 : 2);
      if (!Array.isArray(o.pos)) continue;
      let x = o.pos[0], z = o.pos[o.pos.length - 1];
      livre.push([x, z, r]);
      // o caminho inteiro de quem anda/corre (não só o ponto final)
      for (const m of (o.movimentos || []).slice().sort((a, b) => a.de - b.de)) {
        if (!Array.isArray(m.para)) continue;
        const px = m.para[0], pz = m.para[m.para.length - 1];
        const n = Math.max(1, Math.ceil(Math.hypot(px - x, pz - z) / 1.2));
        for (let i = 1; i <= n; i++) livre.push([+(x + ((px - x) * i) / n).toFixed(2), +(z + ((pz - z) * i) / n).toFixed(2), r]);
        x = px; z = pz;
      }
    }
    for (const p of pais) p.params.livre = livre;
  }
  return cenas;
}
