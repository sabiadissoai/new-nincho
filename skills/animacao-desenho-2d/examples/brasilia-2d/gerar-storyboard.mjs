// Brasília em mil dias — versão no estilo "desenho 2D dentro do mundo 3D" (bonecos boneco2d).
// Rodar: node projects/brasilia-2d/gerar-storyboard.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { F, costurar, limitarAoIntervalo, distribuir, B2D, varre, poeiraDe, soco, paisagem, liberarPaisagens } from './ajudantes.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const DUR = 46;
const cenas = [];
const cena = (c) => cenas.push(c);

// ---------- elenco 2D ----------
const JK = { roupa: '#2b2f38', calca: '#2b2f38', detalhe: 'gravata', cor2: '#3a5a8a', chapeu: 'nenhum', oculos: true, cabelo: 'curto', corCabelo: '#2b1d14', pele: '#ecc5a0', bigode: false };
const jk = (pos, params, extra) => B2D('jk', 'politico', pos, { ...JK, ...params }, extra);
const as1 = (pos, params, extra) => B2D('as1', 'politico', pos, { roupa: '#5b4a3a', calca: '#3a3028', cor2: '#7a2a2a', corChapeu: '#2a2a2a', seed: 3, ...params }, extra);
const as2 = (pos, params, extra) => B2D('as2', 'politico', pos, { roupa: '#4a5560', calca: '#2f3540', cor2: '#c9a227', chapeu: 'nenhum', cabelo: 'grisalho', corCabelo: '#d9d9d9', bigode: true, seed: 5, ...params }, extra);
const PELES = ['#c68642', '#8d5524', '#e0ac69', '#5c3a1e', '#d9a066', '#b07a4a', '#f1c9a5'];
const ROUPAS = ['#f28c28', '#3d6fb6', '#e3b23c', '#5fae6b', '#c0392b', '#f2f2f2', '#8e5ea2'];
const CHAPEUS = [['capacete', '#ffc61a'], ['palha', '#e3c77a'], ['couro', '#8a5a2b'], ['capacete', '#f2f2f2'], ['palha', '#d9b25a'], ['boina', '#3a3a3a']];
const candango = (i, pos, params = {}, extra = {}) =>
  B2D(`cand${i}`, 'operario', pos, {
    pele: PELES[i % PELES.length], roupa: ROUPAS[i % ROUPAS.length], calca: ['#3d5a80', '#4b4a52', '#5a4030'][i % 3],
    chapeu: CHAPEUS[i % CHAPEUS.length][0], corChapeu: CHAPEUS[i % CHAPEUS.length][1], bigode: i % 3 === 1, seed: i + 2,
    cabelo: i % 4 === 3 ? 'cacheado' : 'curto', ...params,
  }, extra);

// ---------- cerrado ----------
// cerrado 3D completo: capim, árvores tortas, ipês, cupinzeiros, estrada de terra e chapadas no horizonte
const ESTRADA = [[-140, 4], [-50, 2], [-10, 0.2], [10, -1], [50, -9], [140, -32]];
function cerrado(extra = {}) {
  return [paisagem('cerrado', { estrada: ESTRADA, ...extra })];
}
const vento = (t0, t1) => [{ material: 'poeira', origem: [14, 0.2, -12], taxa: 4, tamanho: 0.7, vento: 2.5, subida: 0.3, de: t0, ate: t1 }];
const AMB = (horario, chao = 'terra', fundo = 'campo') => ({ fundo, chao, horario });
const CAM1 = { pos: [0.6, 0.95, 5.2], olha: [0.2, 1.05, 0] };

// 1. Gancho: JK aponta para o nada
cena({
  inicio: 0, fim: 3.55,
  ambiente: AMB('dia'),
  objetos: [
    ...cerrado(),
    jk([0, 0, 0], { fala: [[0.33, 3.2]], expressao: 'feliz', gestos: [[0.1, 3.55, 'aponta']], lado: 1 }),
    as1([-1.05, 0, -0.5], { expressao: 'desconfiado', emotes: [[1.6, 3.55, 'interrogacao']], lado: 1 }),
    as2([-1.9, 0, -0.9], { expressao: 'surpreso', lado: 1 }),
  ],
  fluxos: vento(0, 3.55),
  camera: { tipo: 'travelling', de: { pos: [0.9, 0.9, 6.2], olha: [0.2, 1.05, 0] }, para: CAM1 },
  textos: [{ texto: 'BRASÍLIA EM MIL DIAS', de: 0.1, ate: 3.4, estilo: 'titulo' }],
});

// 2. ...pro meio do nada (a câmera olha para onde ele aponta)
cena({
  inicio: 3.55, fim: 6.55,
  ambiente: AMB('dia'),
  objetos: [
    ...cerrado(),
    jk([0, 0, 0], { gestos: [[3.55, 6.55, 'aponta']], expressao: 'feliz', lado: 1 }),
    as1([-1.05, 0, -0.5], { expressao: 'desconfiado', gestos: [[4.6, 6.55, 'pensa']], lado: 1 }),
    as2([-1.9, 0, -0.9], { expressao: 'desconfiado', emotes: [[4.2, 6.55, 'suor']], lado: 1 }),
    F('tumbleweed', 'esfera', [12, 0.35, -2], [0.6, 0.6, 0.6], '#9c7a4a', { movimentos: [{ de: 3.55, ate: 6.55, para: [4, -2] }], anim: { gira: -300, eixo: 'z' } }),
  ],
  fluxos: vento(3.55, 6.55),
  camera: { tipo: 'travelling', de: { pos: [-1.5, 1.4, 4], olha: [0, 1.1, 0] }, para: { pos: [1, 1.3, 3.5], olha: [9, 0.8, -3] } },
  efeitos: [soco(5.9, 6.55, 1.12)],
});

// 3. Era o cerrado de Goiás (mapa de papel)
const ESTADOS = [
  { nome: 'Mato Grosso', pontos: [[-6, -6], [-1.5, -6], [-1.5, 1], [-6, 1]] },
  { nome: 'Goiás', pontos: [[-1.5, -5], [2.2, -5], [2.6, 1], [-1.5, 1]], cor: '#7fbf6a' },
  { nome: 'Bahia', pontos: [[2.2, -5], [6, -5], [6, 1], [2.6, 1]] },
  { nome: 'Minas', pontos: [[-1.5, 1], [5, 1], [4.5, 6], [-1, 6]] },
  { nome: 'São Paulo', pontos: [[-6, 1], [-1.5, 1], [-1, 6], [-6, 6]] },
];
const mapa = (extra = {}) => ({ id: 'mapa', asset: 'mapa2d', pos: [0, 0, 0], params: { largura: 12, profundidade: 12, regioes: ESTADOS, ...extra } });
cena({
  inicio: 6.55, fim: 8.36, transicao: 'flash',
  ambiente: AMB('dia', 'areia'),
  objetos: [
    ...cerrado({ estrada: [], clareira: false }),
    mapa({ manchas: [{ pos: [0.4, -1.6], raio: 0.6, cor: '#e8483b' }] }),
    jk([0.4, 0.02, -1.6], { altura: 0.8, gestos: [[6.6, 8.36, 'aponta']], expressao: 'feliz', emotes: [[7.2, 8.0, 'brilho']] }),
  ],
  camera: { tipo: 'travelling', de: { pos: [3, 8, 5], olha: [0.4, 0, -1.6] }, para: { pos: [1.6, 3.2, 1.8], olha: [0.4, 0.4, -1.6] } },
  elementos: [{ tipo: 'etiqueta', texto: 'PLANALTO CENTRAL', pos: [0.5, 0.2], ponto: '#7fbf6a' }],
});

// 4–5. 1891: a lei que ninguém cumpria (preto e branco)
// Rio de Janeiro, capital em 1891: rua de pedra, sobrados coloniais, palmeiras, mar e morros
const vila = () => [paisagem('rio_antigo', { fundo: -18 })];
cena({
  inicio: 8.36, fim: 11.2,
  ambiente: AMB('nublado', 'grama'),
  objetos: [
    ...vila(),
    { id: 'cartazL', asset: 'cartaz2d', pos: [0.85, 0, -0.8], params: { titulo: 'LEI DE 1891', linhas: ['CAPITAL NO', 'PLANALTO CENTRAL'], rosto: false, largura: 0.95 } },
    B2D('velho', 'velho', [-0.4, 0, 0], { item: 'papel', gestos: [[8.36, 11.2, 'segura']], expressao: 'desconfiado', lado: 1 }),
  ],
  fluxos: [{ material: 'fumaca', origem: [-9, 9.5, -40], taxa: 4, tamanho: 1.2, subida: 1.4, vento: 0.8, de: 8.36, ate: 11.2 }],
  camera: { tipo: 'travelling', de: { pos: [0.2, 1.2, 5.6], olha: [0.2, 1.2, 0] }, para: { pos: [0.25, 1.25, 4.6], olha: [0.25, 1.3, -0.3] } },
});
cena({
  inicio: 11.2, fim: 15.04,
  ambiente: AMB('nublado', 'grama'),
  objetos: [
    ...vila(),
    { id: 'mesa', ...F('mesa', 'caixa', [0, 0, 0], [3.2, 0.8, 1], '#7a4a2b') },
    B2D('pol1', 'politico', [-1, 0, -0.75], { expressao: 'convencido', emotes: [[13.6, 15.04, 'zzz']], seed: 2 }),
    B2D('pol2', 'politico', [0, 0, -0.75], { roupa: '#5b4a3a', chapeu: 'cartola', corChapeu: '#1b1b1f', expressao: 'desconfiado', gestos: [[13.5, 15.04, 'maos_cintura']], seed: 4 }),
    B2D('pol3', 'politico', [1, 0, -0.75], { roupa: '#3a4a3a', chapeu: 'nenhum', cabelo: 'grisalho', corCabelo: '#d9d9d9', expressao: 'rindo', fala: [[11.4, 13.4]], seed: 6 }),
  ],
  fluxos: [{ material: 'fumaca', origem: [-9, 9.5, -40], taxa: 4, tamanho: 1.2, subida: 1.4, vento: 0.8, de: 11.2, ate: 15.04 }],
  camera: { tipo: 'travelling', de: { pos: [0, 1.3, 6], olha: [0, 1.1, -0.5] }, para: { pos: [0, 1.25, 5.2], olha: [0, 1.1, -0.5] } },
  elementos: [{ tipo: 'icone', icone: 'x', pos: [0.8, 0.34], tamanho: 0.17, de: 13.6, ate: 15.04 }],
});

// ---------- obra ----------
function canteiro(prog, extra = []) {
  return [
    paisagem('obra', { progresso: prog[1] }),
    { id: 'pred1', asset: 'predio_estrutura', pos: [-6, 0, -16], etapa: [[0, prog[0]], [99, prog[1]]] },
    { id: 'pred2', asset: 'predio_estrutura', variante: 'baixo', pos: [14, 0, -20], giro: -20, etapa: [[0, Math.max(0, prog[0] - 0.2)], [99, Math.max(0, prog[1] - 0.2)]] },
    { id: 'guin', asset: 'guindaste', pos: [6, 0, -12] },
    { id: 'tij', asset: 'pilha_tijolos', pos: [3, 0, -2] },
    ...extra,
  ];
}

// 6. Faltam mil dias: caminhão chega; um candango cruza a câmera (transição)
{
  const cam = { pos: [2, 1.2, 10], olha: [-5, 1.0, 0] };
  cena({
    inicio: 15.04, fim: 16.6,
    ambiente: AMB('dia'),
    objetos: [
      ...cerrado(),
      { id: 'cam1', asset: 'caminhao_cacamba', pos: [-13, 0, 0], giro: 90, movimentos: [{ de: 15.04, ate: 16.6, para: [-3.5, 0] }] },
      jk([-2.5, 0, 3], { gestos: [[15.3, 16.6, 'acena']], expressao: 'feliz', lado: -1 }),
      varre('wipe1', cam, 15.04, 0.4, { variante: 'operario', params: { roupa: '#f28c28' } }),
    ],
    fluxos: [{ material: 'poeira', origem: { ancora: 'cam1', desloca: [0, 0.4, -4] }, taxa: 10, tamanho: 0.9, subida: 0.5, de: 15.04, ate: 16.6 }],
    camera: { tipo: 'travelling', de: cam, para: { pos: [1.6, 1.2, 9.2], olha: [-4.5, 1.0, 0] } },
  });
}

// 7a. Chegam os candangos (andando para a câmera)
{
  const grupo = [];
  for (let i = 0; i < 7; i++) {
    const x0 = -3 + i * 0.95;
    const z0 = -7 - (i % 3) * 0.8;
    grupo.push(candango(i, [x0, 0, z0], { anda: [[16.6, 18.7]], expressao: ['feliz', 'neutro', 'rindo', 'surpreso'][i % 4], emotes: i === 2 ? [[17.2, 18.7, 'suor']] : [], gestos: i === 4 ? [[16.8, 18.7, 'acena']] : [], item: i === 1 ? 'pa' : i === 5 ? 'martelo' : 'nenhum' }, { movimentos: [{ de: 16.6, ate: 18.7, para: [x0 * 0.9, z0 + 4.5] }] }));
  }
  cena({
    inicio: 16.6, fim: 18.7,
    ambiente: AMB('dia'),
    objetos: [...cerrado(), { id: 'cam1', asset: 'caminhao_cacamba', pos: [-5, 0, -9], giro: 90 }, ...grupo],
    fluxos: [poeiraDe('cand0', 16.6, 18.7), poeiraDe('cand3', 16.6, 18.7), poeiraDe('cand6', 16.6, 18.7)],
    camera: { tipo: 'travelling', de: { pos: [0, 0.8, 4], olha: [0, 1.3, -6] }, para: { pos: [0, 0.85, 3.3], olha: [0, 1.25, -5] } },
    elementos: [{ tipo: 'etiqueta', texto: 'CANDANGOS', pos: [0.5, 0.31], ponto: '#f28c28', de: 16.8, ate: 18.7 }],
  });
}

// 7b. Cavando: escavadeira + pás
cena({
  inicio: 18.7, fim: 20.72,
  ambiente: AMB('dia'),
  objetos: [
    paisagem('obra', { progresso: 0.08 }),
    { id: 'esc', asset: 'escavadeira', pos: [-3, 0, -6], giro: 30, params: { ciclo: 4 } },
    { id: 'monteE', asset: 'monte', variante: 'terra', pos: [2.5, 0, -5], etapa: [[18.7, 0.3], [20.72, 0.8]] },
    candango(1, [-0.6, 0, 0], { item: 'pa', gestos: [[18.7, 20.72, 'cava']], expressao: 'bravo', emotes: [[19.3, 20.72, 'suor']] }),
    candango(3, [0.7, 0, -0.4], { item: 'pa', gestos: [[18.8, 20.72, 'cava']], expressao: 'feliz' }),
  ],
  fluxos: [
    { material: 'terra', origem: [-0.5, 0.05, 0.1], destino: [-1.1, 0.5, -0.2], modo: 'jato', taxa: 8, tamanho: 0.035, de: 18.9, ate: 20.72 },
    { material: 'poeira', origem: [2.5, 0.3, -5], taxa: 5, tamanho: 0.7, subida: 0.4, de: 18.7, ate: 20.72 },
  ],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.0, 4.2], olha: [0, 1.0, -1] }, para: { pos: [0.1, 1.0, 3.6], olha: [0, 1.0, -1] } },
});

// 8. Faltam quinhentos: prédios subindo (tarde)
cena({
  inicio: 20.72, fim: 22.12, transicao: 'flash',
  ambiente: AMB('tarde'),
  objetos: [
    ...canteiro([0.2, 0.5]).map((o) => (o.id === 'pred1' ? { ...o, etapa: [[20.72, 0.2], [22.12, 0.5]] } : o)),
    candango(0, [-1.2, 0, 0], { item: 'martelo', gestos: [[20.72, 22.12, 'martela']], expressao: 'feliz' }),
    candango(4, [0, 0, -0.6], { gestos: [[20.72, 22.12, 'segura']], expressao: 'neutro' }),
    candango(5, [1.3, 0, 0.2], { item: 'martelo', gestos: [[20.9, 22.12, 'martela']], expressao: 'bravo' }),
  ],
  fluxos: [{ material: 'fagulha', origem: [-1.0, 1.0, 0.3], taxa: 8, tamanho: 0.025, de: 20.72, ate: 22.12 }],
  camera: { tipo: 'travelling', de: { pos: [0, 0.9, 6], olha: [-1, 3.5, -10] }, para: { pos: [0, 0.9, 5], olha: [-1, 4.5, -10] } },
});

// 9a. Betoneira de madrugada
cena({
  inicio: 22.12, fim: 23.8,
  ambiente: AMB('nublado'),
  objetos: [
    paisagem('obra', { progresso: 0.55 }),
    { id: 'bet', asset: 'betoneira', pos: [-1.5, 0, -2.5], giro: 90 },
    { id: 'poste1', asset: 'poste_luz', pos: [-5, 0, -4] },
    candango(2, [1.6, 0, 0.6], { expressao: 'triste', emotes: [[22.3, 23.8, 'zzz']], lado: -1 }),
  ],
  fluxos: [{ material: 'concreto', origem: [3.1, 1.3, -2.5], destino: [3.5, 0.2, -2.5], modo: 'jato', taxa: 20, tamanho: 0.06, de: 22.12, ate: 23.8 }],
  camera: { tipo: 'travelling', de: { pos: [3.5, 1.1, 5], olha: [0, 1.3, -1.5] }, para: { pos: [2.8, 1.1, 4.2], olha: [0.5, 1.3, -1.2] } },
});

// 9b. Martelos e faíscas
cena({
  inicio: 23.8, fim: 25.48,
  ambiente: AMB('nublado'),
  objetos: [
    paisagem('obra', { progresso: 0.6 }),
    { id: 'casaO', asset: 'casa_obra', pos: [0, 0, -5], etapa: [[23.8, 0.3], [25.48, 0.5]] },
    { id: 'poste1', asset: 'poste_luz', pos: [3, 0, -1] },
    candango(6, [-0.5, 0, 0], { item: 'martelo', gestos: [[23.8, 25.48, 'martela']], expressao: 'bravo', emotes: [[24.4, 25.48, 'suor']] }),
    candango(0, [0.7, 0, -0.5], { gestos: [[23.8, 25.48, 'segura']], expressao: 'medo' }),
  ],
  fluxos: [{ material: 'fagulha', origem: [-0.2, 1.0, 0.25], modo: 'jato', destino: [-0.2, 1.6, 1.0], taxa: 25, tamanho: 0.035, de: 23.8, ate: 25.48 }],
  camera: { tipo: 'travelling', de: { pos: [0.2, 1.1, 3.8], olha: [0, 1.0, -0.3] }, para: { pos: [0.1, 1.05, 3.1], olha: [0, 1.0, -0.3] } },
});

// 10. Faltam cem: canteiro gigante
cena({
  inicio: 25.48, fim: 26.56, transicao: 'flash',
  ambiente: AMB('tarde'),
  objetos: [
    ...canteiro([0.75, 0.85], [{ id: 'bet', asset: 'betoneira', pos: [-2, 0, -6], giro: 40 }, { id: 'esc', asset: 'escavadeira', pos: [9, 0, -4], giro: -40 }]),
    ...[0, 1, 2, 3, 4].map((i) => candango(i, [-3 + i * 1.5, 0, -1 - (i % 2)], { gestos: [[25.48, 26.56, i % 2 ? 'martela' : 'cava']], item: i % 2 ? 'martelo' : 'pa' })),
  ],
  fluxos: [{ material: 'poeira', origem: [9, 0.4, -2], taxa: 6, tamanho: 0.9, subida: 0.6, de: 25.48, ate: 26.56 }],
  camera: { tipo: 'travelling', de: { pos: [-10, 9, 16], olha: [0, 4, -8] }, para: { pos: [-8, 8, 14], olha: [0, 4, -8] } },
});

// 11. Sessenta mil correndo (câmera acompanha de lado, como na abertura do vídeo de referência)
{
  const corredores = [];
  for (let i = 0; i < 9; i++) {
    const x0 = -6.2 - (i % 3) * 1.3 - Math.floor(i / 3) * 0.6;
    const z0 = -0.6 * (i % 3) - 1.2 * Math.floor(i / 3);
    corredores.push(candango(i, [x0, 0, z0], { corre: [[26.56, 29.68]], expressao: i % 2 ? 'gritando' : 'medo', emotes: i % 3 === 0 ? [[26.8, 29.68, 'suor']] : [], item: i === 4 ? 'pa' : 'nenhum' }, { movimentos: [{ de: 26.56 + (i % 3) * 0.1, ate: 29.68, para: [x0 + 13, z0] }] }));
  }
  cena({
    inicio: 26.56, fim: 29.68,
    ambiente: AMB('tarde'),
    objetos: [...canteiro([0.85, 0.9]), ...corredores, { id: 'relogioP', asset: 'cartaz2d', pos: [2.5, 0, -3.5], params: { titulo: 'FALTAM', linhas: ['100 DIAS!'], rosto: false, largura: 0.9 } }],
    fluxos: [poeiraDe('cand0', 26.56, 29.68), poeiraDe('cand4', 26.56, 29.68), poeiraDe('cand8', 26.56, 29.68)],
    camera: { tipo: 'travelling', de: { pos: [-5.5, 1.0, 5], olha: [-5.5, 1.0, -1] }, para: { pos: [0, 1.0, 5], olha: [0, 1.0, -1] } },
    elementos: [{ tipo: 'etiqueta', texto: '60 MIL TRABALHADORES', pos: [0.5, 0.31], ponto: '#f28c28', de: 27, ate: 29.68 }],
  });
}

// ---------- capital pronta ----------
function congresso() {
  return [
    paisagem('esplanada', { congresso: [0, -38], escalaCongresso: 1.6, aves: 0 }),
    { id: 'bandA', asset: 'bandeirinhas', pos: [0, 0, 1], params: { de: [-7, 4, 0], para: [7, 4, 0] } },
    { id: 'bandB', asset: 'bandeirinhas', pos: [0, 0, 4], params: { de: [-7, 3.6, 0], para: [7, 3.6, 0], n: 14 } },
  ];
}
const confete = (t0, t1) => [
  { material: 'fagulha', origem: [-3, 6, 3], taxa: 40, tamanho: 0.06, de: t0, ate: t1 },
  { material: 'fagulha', origem: [3, 6, 3], taxa: 40, tamanho: 0.06, de: t0, ate: t1 },
  { material: 'fagulha', origem: [0, 7, 6], taxa: 40, tamanho: 0.06, de: t0, ate: t1 },
];
const povo = (n, t0, t1, z = 6, seed = 0) =>
  Array.from({ length: n }, (_, i) => {
    const base = i % 3 === 0 ? 'camponesa' : i % 3 === 1 ? 'operario' : 'velho';
    return B2D(`pv${i}`, base, [-3.2 + (i % 7) * 1.05 + (Math.floor(i / 7) % 2) * 0.5, 0, z + Math.floor(i / 7) * 1.1], {
      pele: PELES[(i + seed) % PELES.length], roupa: ROUPAS[(i * 2 + seed) % ROUPAS.length], chapeu: i % 3 === 1 ? CHAPEUS[i % CHAPEUS.length][0] : base === 'velho' ? 'palha' : 'nenhum', corChapeu: CHAPEUS[i % CHAPEUS.length][1],
      gestos: [[t0 + (i % 4) * 0.1, t1, i % 4 === 0 ? 'pula' : 'bracos_cima']], expressao: i % 3 ? 'rindo' : 'feliz', seed: i + seed, item: i === 5 ? 'bandeira' : 'nenhum',
    });
  });

// 12. Falta um
cena({
  inicio: 29.68, fim: 30.72, transicao: 'flash',
  ambiente: AMB('dia', 'grama'),
  objetos: [...congresso(), B2D('menino', 'crianca', [1.25, 0, 8.4], { expressao: 'olhos_estrela', gestos: [[29.8, 30.72, 'aponta']], lado: -1, emotes: [[29.9, 30.72, 'exclamacao']] })],
  fluxos: [{ material: 'fagulha', origem: [0, 27, -18], taxa: 20, tamanho: 0.08, de: 29.68, ate: 30.72 }],
  camera: { tipo: 'travelling', de: { pos: [1.5, 0.6, 10.6], olha: [0.5, 4.5, -14] }, para: { pos: [1.4, 0.6, 10.2], olha: [0.5, 5, -14] } },
});

// 13a. 21 de abril de 1960: festa
cena({
  inicio: 30.72, fim: 33.1,
  ambiente: AMB('dia', 'grama'),
  objetos: [...congresso(), ...povo(14, 30.72, 33.1, 5)],
  fluxos: confete(30.72, 33.1),
  camera: { tipo: 'travelling', de: { pos: [4, 2, 16], olha: [0, 2.5, 0] }, para: { pos: [2, 1.6, 13], olha: [0, 2.2, 0] } },
  elementos: [{ tipo: 'etiqueta', texto: '21 DE ABRIL DE 1960', pos: [0.5, 0.2], ponto: '#ffd60a' }],
});

// 13b. JK acena do palanque, olhos de estrela
cena({
  inicio: 33.1, fim: 35.2,
  ambiente: AMB('dia', 'grama'),
  objetos: [
    ...congresso(),
    F('palanque', 'caixa', [0, 0, 4], [2.4, 0.7, 1.6], '#a3202a'),
    jk([0, 0.7, 4], { gestos: [[33.1, 35.2, 'acena']], expressoes: [[33.1, 'rindo'], [34.0, 'olhos_estrela']], emotes: [[34.0, 35.0, 'brilho']] }),
    ...povo(6, 33.1, 35.2, 2.4, 3),
  ],
  fluxos: confete(33.1, 35.2),
  camera: { tipo: 'travelling', de: { pos: [0.2, 1.2, 9.5], olha: [0, 1.8, 4] }, para: { pos: [0.1, 1.5, 8], olha: [0, 1.9, 4] } },
  efeitos: [soco(34.0, 34.5, 1.1)],
});

// 14. Veja bem: inacabada (preto e branco)
cena({
  inicio: 35.2, fim: 37.64, transicao: 'flash',
  ambiente: AMB('nublado'),
  objetos: [
    paisagem('obra', { progresso: 0.7 }),
    { id: 'pred1', asset: 'predio_estrutura', pos: [0, 0, -12], etapa: [[0, 0.45], [99, 0.45]] },
    { id: 'guin', asset: 'guindaste', pos: [10, 0, -10] },
    { id: 'cone1', asset: 'cone', pos: [-1.3, 0, 1] },
    { id: 'barr', asset: 'barreira', pos: [1.6, 0, 0.6] },
    jk([0, 0, 0], { expressoes: [[35.2, 'surpreso'], [36.3, 'medo']], emotes: [[35.4, 37.64, 'exclamacao']], gestos: [[36.3, 37.64, 'treme']] }),
  ],
  camera: { tipo: 'travelling', de: { pos: [0, 0.8, 5.5], olha: [0, 2.6, -6] }, para: { pos: [0, 0.9, 3.6], olha: [0, 1.6, -3] } },
});

// 15. Catedral só em 1970 (colunas subindo uma a uma)
function catedral(t0, t1) {
  const out = [];
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push(F(`col${i}`, 'capsula', [+(Math.cos(a) * 3).toFixed(2), 0, +(Math.sin(a) * 3 - 7).toFixed(2)], [0.5, 9, 0.5], '#f1f1ee', { aparece: +(t0 + (i / n) * (t1 - t0) * 0.8).toFixed(2) }));
  }
  out.push(F('anel', 'cilindro', [0, 0, -7], [7.4, 0.3, 7.4], '#cfcfca'));
  return out;
}
cena({
  inicio: 37.64, fim: 41.88,
  ambiente: AMB('nublado'),
  objetos: [
    paisagem('obra', { progresso: 0.8, congresso: [-60, -200] }),
    ...catedral(37.64, 41.88),
    { id: 'guin', asset: 'guindaste', variante: 'baixo', pos: [8, 0, -11] },
    { id: 'cartazC', asset: 'cartaz2d', pos: [0.95, 0, 1.6], giro: -10, params: { titulo: 'CATEDRAL', linhas: ['PRONTA SÓ', 'EM 1970'], rosto: false, largura: 0.9 } },
    candango(6, [-0.55, 0, 1.6], { item: 'martelo', gestos: [[37.64, 41.88, 'martela']], expressao: 'triste', emotes: [[38.4, 41.88, 'suor']] }),
  ],
  fluxos: [{ material: 'fagulha', origem: [-0.6, 1.0, 1.8], modo: 'jato', destino: [-0.6, 1.5, 2.4], taxa: 10, tamanho: 0.035, de: 37.64, ate: 41.88 }],
  camera: { tipo: 'travelling', de: { pos: [0.5, 1.2, 7], olha: [0, 2.4, -5] }, para: { pos: [0, 2.2, 11], olha: [0, 3.4, -6] } },
});

// 16. Loop: volta ao cerrado e termina no mesmo quadro da cena 1
cena({
  inicio: 41.88, fim: DUR, transicao: 'fade',
  ambiente: AMB('dia'),
  objetos: [
    ...cerrado(),
    jk([0, 0, 0], { expressoes: [[41.88, 'neutro'], [44.6, 'feliz']], gestos: [[44.6, DUR, 'aponta']], lado: 1 }),
    as1([-1.05, 0, -0.5], { expressao: 'desconfiado', lado: 1 }),
    as2([-1.9, 0, -0.9], { expressao: 'neutro', lado: 1 }),
  ],
  fluxos: vento(41.88, DUR),
  camera: { tipo: 'travelling', de: { pos: [-6, 9, 12], olha: [3, 0, -4] }, para: { pos: [0.9, 0.9, 6.2], olha: [0.2, 1.05, 0] } },
});

liberarPaisagens(limitarAoIntervalo(costurar(cenas, DUR)) || cenas);
distribuir(cenas, 'textos', [
  { texto: 'FALTAM 1000 DIAS', de: 15.04, ate: 20.72, estilo: 'destaque' },
  { texto: 'FALTAM 500 DIAS', de: 20.72, ate: 25.48, estilo: 'destaque' },
  { texto: 'FALTAM 100 DIAS', de: 25.48, ate: 29.68, estilo: 'destaque' },
  { texto: 'FALTA 1 DIA', de: 29.68, ate: 30.72, estilo: 'destaque' },
]);
distribuir(cenas, 'elementos', [{ tipo: 'icone', icone: 'relogio', pos: [0.84, 0.21], tamanho: 0.14, de: 15.04, ate: 30.72 }]);
distribuir(cenas, 'efeitos', [{ tipo: 'pretoebranco', de: 8.36, ate: 15.04, zoom: 1.08 }, { tipo: 'pretoebranco', de: 35.2, ate: 41.88, zoom: 1.1 }]);

const sb = {
  versao: 1,
  titulo: 'Brasília em mil dias (estilo desenho 2D)',
  formato: { largura: 1080, altura: 1920, fps: 30 },
  duracao: DUR,
  audio: 'narracao.wav',
  palavras: 'palavras.json',
  legendas: { ativo: true, palavrasPorBloco: 2, maiusculas: true, corDestaque: '#ffd60a', posicaoY: 0.66 },
  ambiente: AMB('dia'),
  cenas,
};
fs.writeFileSync(path.join(DIR, 'storyboard.json'), JSON.stringify(sb, null, 1));
console.log(`ok: ${cenas.length} cenas`);
