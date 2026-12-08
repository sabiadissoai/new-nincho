// As 3 capitais do Brasil — estilo "desenho 2D dentro do mundo 3D" (bonecos boneco2d + paisagens 3D).
// Rodar: node projects/capitais-2d/gerar-storyboard.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { F, costurar, limitarAoIntervalo, distribuir, B2D, varre, soco, paisagem, liberarPaisagens } from './ajudantes.mjs';
// poeirinha baixa nos pés (pequena, cor de terra)
const poeiraDe = (id, de, ate, taxa = 3) => ({ material: 'poeira', origem: { ancora: id, desloca: [0, 0.04, 0] }, taxa, tamanho: 0.14, subida: 0.25, de, ate });

const DIR = path.dirname(fileURLToPath(import.meta.url));
const DUR = 76.0;
const cenas = [];
const cena = (c) => cenas.push(c);
const AMB = (horario, chao = 'terra', fundo = 'campo') => ({ fundo, chao, horario });

// ---------- elenco (cada um com a sua voz) ----------
const tome = (pos, params, extra) => B2D('tome', null, pos, { roupa: '#3a2a3a', calca: '#2a2028', detalhe: 'cinto', cor2: '#c9a227', chapeu: 'boina', corChapeu: '#1b1b1f', barba: true, bigode: true, corCabelo: '#4a3020', item: 'estandarte', seed: 11, ...params }, extra);
const djoao = (pos, params, extra) => B2D('djoao', 'rei', pos, { roupa: '#2a4a7a', calca: '#f2ead8', cor2: '#f2c94c', barba: false, bigode: false, cabelo: 'curto', corCabelo: '#e8e0d0', bochecha: true, seed: 12, ...params }, extra);
const bonif = (pos, params, extra) => B2D('bonif', 'velho', pos, { roupa: '#2f3540', calca: '#2f3540', detalhe: 'gravata', cor2: '#f2f2f2', oculos: false, bigode: false, item: 'papel', seed: 13, ...params }, extra);
const cruls = (pos, params, extra) => B2D('cruls', 'velho', pos, { roupa: '#8a7a55', calca: '#5a4a38', detalhe: 'cinto', cor2: '#3a2a1a', chapeu: 'coco', corChapeu: '#5a4a3a', barba: true, oculos: true, corCabelo: '#c9c9c9', seed: 14, ...params }, extra);
const eleitor = (pos, params, extra) => B2D('eleitor', null, pos, { roupa: '#efe6cf', calca: '#5a4030', detalhe: 'botoes', cor2: '#8a6a4a', chapeu: 'palha', corChapeu: '#e3c77a', bigode: true, pele: '#d9a066', seed: 15, ...params }, extra);
const JK = { roupa: '#2b2f38', calca: '#2b2f38', detalhe: 'gravata', cor2: '#3a5a8a', chapeu: 'nenhum', oculos: false, cabelo: 'curto', corCabelo: '#2b1d14', pele: '#ecc5a0', bigode: false };
const jk = (pos, params, extra) => B2D('jk', 'politico', pos, { ...JK, ...params }, extra);
const PELES = ['#c68642', '#8d5524', '#e0ac69', '#5c3a1e', '#d9a066', '#b07a4a', '#f1c9a5'];
const ROUPAS = ['#f28c28', '#3d6fb6', '#e3b23c', '#5fae6b', '#c0392b', '#f2f2f2', '#8e5ea2'];
const CHAPEUS = [['capacete', '#ffc61a'], ['palha', '#e3c77a'], ['couro', '#8a5a2b'], ['capacete', '#f2f2f2'], ['palha', '#d9b25a'], ['boina', '#3a3a3a']];
const candango = (i, pos, params = {}, extra = {}) =>
  B2D(`cand${i}`, 'operario', pos, {
    pele: PELES[i % PELES.length], roupa: ROUPAS[i % ROUPAS.length], calca: ['#3d5a80', '#4b4a52', '#5a4030'][i % 3],
    chapeu: CHAPEUS[i % CHAPEUS.length][0], corChapeu: CHAPEUS[i % CHAPEUS.length][1], bigode: i % 3 === 1, seed: i + 2,
    cabelo: i % 4 === 3 ? 'cacheado' : 'curto', ...params,
  }, extra);
// colonos e gente do século XVI–XIX
const colono = (i, pos, params = {}, extra = {}) =>
  B2D(`col${i}`, null, pos, {
    pele: PELES[(i + 3) % PELES.length], roupa: ['#efe6cf', '#c9b38a', '#a3c4d9', '#d98b6a', '#e8e0c8'][i % 5], calca: ['#6b5a44', '#4a4036', '#7a6a50'][i % 3],
    detalhe: i % 2 ? 'lenco' : 'cinto', cor2: ['#a3202a', '#3d6fb6', '#5a3a1e'][i % 3], chapeu: i % 3 === 0 ? 'palha' : 'nenhum', corChapeu: '#e3c77a', seed: 30 + i, ...params,
  }, extra);
const POL = (i, pos, params = {}) => B2D(`pol${i}`, 'politico', pos, { roupa: ['#2f3540', '#5b4a3a', '#3a4a3a'][i % 3], chapeu: ['coco', 'cartola', 'nenhum'][i % 3], corChapeu: '#1b1b1f', cabelo: i % 3 === 2 ? 'grisalho' : 'curto', corCabelo: i % 3 === 2 ? '#d9d9d9' : '#2b1d14', seed: 40 + i, ...params });

// ---------- cenários ----------
const ZPRAIA = -6;
const salvadorFund = (extra = {}) => [paisagem('porto_colonial', { cidade: 0, naus: [[-5, -34, 0.5, 1], [17, -56, -0.3, 1.1], [-42, -84, 0.2, 1]], ...extra })];
const salvador = (extra = {}) => [paisagem('porto_colonial', { cidade: 1, ...extra })];
const rioCais = (extra = {}) => [paisagem('porto_colonial', { estilo: 'rio', cidade: 1, escarpa: 16, naus: [[60, -150, 2.4, 0.9], [-80, -120, 0.8, 0.8]], seed: 9, ...extra })];
const rioRua = () => [paisagem('rio_antigo', { fundo: -18 })];
const ESTRADA = [[-140, 4], [-50, 2], [-10, 0.2], [10, -1], [50, -9], [140, -32]];
const cerrado = (extra = {}) => [paisagem('cerrado', { estrada: ESTRADA, ...extra })];
const interior = () => [paisagem('cidade_interior', {})];
const vento = (t0, t1) => ({ material: 'poeira', origem: [14, 0.2, -12], taxa: 4, tamanho: 0.7, vento: 2.5, subida: 0.3, de: t0, ate: t1 });
const ondas = (t0, t1) => ({ material: 'vapor', origem: [0, 0.1, ZPRAIA + 0.4], taxa: 6, tamanho: 0.5, subida: 0.15, vento: 0.6, de: t0, ate: t1 });

// ========== 1. Gancho: Tomé de Sousa crava o estandarte na praia ==========
const CAM_TOME = { pos: [0.8, 1.2, 6.4], olha: [0.05, 1.5, -30] };
cena({
  inicio: 0, fim: 2.6,
  ambiente: AMB('dia', 'areia'),
  objetos: [...salvadorFund(), tome([0, 0, 0], { fala: [[0.28, 2.42]], expressoes: [[0, 'gritando'], [1.4, 'rindo']], gestos: [[0, 2.6, 'segura']], lado: 1, emotes: [[1.5, 2.6, 'brilho']] }), colono(0, [-1.5, 0, -1.2], { expressao: 'surpreso', lado: 1 }), colono(1, [1.6, 0, -1.6], { expressao: 'feliz', item: 'pa', lado: -1 })],
    camera: { tipo: 'travelling', de: CAM_TOME, para: { pos: [0.75, 1.2, 5.6], olha: [0.05, 1.5, -30] } },
  textos: [{ texto: 'O BRASIL JÁ TEVE 3 CAPITAIS', de: 0.05, ate: 2.5, estilo: 'titulo' }],
  efeitos: [soco(1.4, 2.0, 1.08)],
});

// ========== 2. 1549: Salvador, capital nº 1 (vista do mar) ==========
{
  const gente = [0, 1, 2, 3].map((i) => colono(i, [-6 + i * 3.2, 0, 1 + (i % 2)], { anda: [[2.6, 6.25]], item: i === 2 ? 'pa' : 'nenhum' }, { movimentos: [{ de: 2.6, ate: 6.25, para: [-3 + i * 3.2, 2 + (i % 2)] }] }));
  cena({
    inicio: 2.6, fim: 6.25, transicao: 'flash',
    ambiente: AMB('dia', 'areia'),
    objetos: [...salvador({ naus: [[-2, -30, 0.4, 1], [16, -35, -0.3, 1.1], [-40, -70, 0.2, 1], [40, -110, 2.4, 0.9]] }), ...gente],
    fluxos: [{ material: 'fumaca', origem: [-20, 34, 44], taxa: 3, tamanho: 1.4, subida: 1.2, vento: 0.6, de: 2.6, ate: 6.25 }, { material: 'fumaca', origem: [24, 33, 42], taxa: 3, tamanho: 1.2, subida: 1.2, vento: 0.6, de: 2.6, ate: 6.25 }],
    camera: { tipo: 'travelling', de: { pos: [16, 5, -95], olha: [0, 17, 24] }, para: { pos: [8, 6, -80], olha: [0, 18, 24] } },
    elementos: [{ tipo: 'etiqueta', texto: '1549 · SALVADOR', pos: [0.5, 0.3], ponto: '#c0261f' }],
  });
}

// ========== 3. Por duzentos anos, tudo passa pelo porto ==========
{
  const carregadores = [0, 1, 2].map((i) => {
    const x0 = 9 + i * 1.6, z0 = -3.5 - i * 0.4;
    return colono(i + 4, [x0, 0, z0], { anda: [[6.25, 9.2]], item: 'maleta', expressao: i === 1 ? 'triste' : 'neutro', emotes: i === 1 ? [[7, 9.2, 'suor']] : [] }, { movimentos: [{ de: 6.25 + i * 0.2, ate: 9.2, para: [x0 - 7, z0 + 3] }] });
  });
  cena({
    inicio: 6.25, fim: 9.2,
    ambiente: AMB('tarde', 'areia'),
    objetos: [
      ...salvador({ naus: [[4, -34, 1.2, 1], [-22, -50, 0.4, 1.1], [30, -70, 2.0, 1], [-60, -100, 0.1, 1]] }),
      ...carregadores,
      colono(8, [-1.2, 0, 0.2], { gestos: [[6.25, 9.2, 'aponta']], expressao: 'convencido', lado: 1 }),
    ],
    fluxos: [],
    camera: { tipo: 'travelling', de: { pos: [-2.5, 1.6, 6.5], olha: [4, 2.0, -20] }, para: { pos: [-1.5, 1.4, 5.5], olha: [5, 2.0, -20] } },
  });
}

// ========== 4. Ouro em Minas sai pelo Rio (mapa de papel) ==========
const SUDESTE = [
  { nome: 'Bahia', pontos: [[0, -6], [5.5, -6], [5.5, -1.2], [0.4, -1.6]] },
  { nome: 'Goiás', pontos: [[-5.5, -5.5], [0, -6], [0.4, -1.6], [-5.5, -1.2]] },
  { nome: 'Minas', pontos: [[-4.5, -1.2], [0.4, -1.6], [5.5, -1.2], [3.2, 2.8], [-2, 3]], cor: '#e8c547' },
  { nome: 'São Paulo', pontos: [[-5.5, 3], [-2, 3], [0.3, 4.9], [-3.5, 6]] },
  { nome: 'Rio', pontos: [[0.3, 4.9], [3.2, 2.8], [4.8, 3.4], [2.4, 5.4]], cor: '#7fbf6a' },
];
{
  const ROTA = [[0.2, 0.2], [1.0, 1.6], [1.6, 3.0], [2.2, 4.3]];
  cena({
    inicio: 9.2, fim: 12.65, transicao: 'flash',
    ambiente: AMB('dia', 'piso'),
    objetos: [
      ...rioRua(),
      { id: 'mapa', asset: 'mapa2d', pos: [0, 0, 0], params: { largura: 12, profundidade: 12, regioes: SUDESTE, rota: ROTA, manchas: [{ pos: [0.2, 0.2], raio: 0.7, cor: '#f2c230' }] } },
      colono(9, [0.2, 0.02, 0.2], { altura: 0.8, anda: [[9.6, 12.65]], item: 'maleta', expressao: 'olhos_estrela', emotes: [[9.4, 12.65, 'brilho']] }, { movimentos: [{ de: 9.6, ate: 11.0, para: [1.0, 1.6] }, { de: 11.0, ate: 12.65, para: [2.0, 4.0] }] }),
    ],
    fluxos: [{ material: 'fagulha', origem: [0.2, 0.2, 0.2], taxa: 14, tamanho: 0.05, subida: 0.6, de: 9.2, ate: 12.65 }],
    camera: { tipo: 'travelling', de: { pos: [1.4, 14, 9], olha: [0.4, 0, 0.6] }, para: { pos: [3.0, 6.5, 8.5], olha: [1.4, 0.2, 2.6] } },
    elementos: [{ tipo: 'etiqueta', texto: 'OURO!', pos: [0.32, 0.36], ponto: '#f2c230', de: 9.5, ate: 12.65 }],
  });
}

// ========== 5. 1763: Rio, capital nº 2 ==========
{
  const cam = { pos: [0.5, 6, 16], olha: [0, 5, -40] };
  const passantes = [0, 1, 2, 3, 4].map((i) => {
    const x0 = i % 2 ? -7 - i : 7 + i, z0 = 0.6 + i * 0.9;
    return colono(10 + i, [x0, 0, z0], { anda: [[12.65, 16.1]], expressao: ['feliz', 'neutro', 'rindo', 'surpreso', 'feliz'][i] }, { movimentos: [{ de: 12.65, ate: 16.1, para: [x0 + (i % 2 ? 9 : -9), z0] }] });
  });
  cena({
    inicio: 12.65, fim: 16.1,
    ambiente: AMB('dia', 'piso'),
    objetos: [...rioRua(), ...passantes, varre('wipe1', cam, 12.65, 0.4, { variante: null, params: { roupa: '#c9b38a', calca: '#6b5a44', chapeu: 'palha', corChapeu: '#e3c77a' } })],
    camera: { tipo: 'travelling', de: cam, para: { pos: [3, 26, 34], olha: [0, 4, -80] } },
    elementos: [{ tipo: 'etiqueta', texto: '1763 · RIO DE JANEIRO', pos: [0.5, 0.3], ponto: '#2f9e44' }],
  });
}

// ========== 6. 1808: a família real chega fugindo de Napoleão ==========
{
  const naus = [
    { id: 'nauR1', asset: 'nau', pos: [-18, 0, -140], params: { escala: 1.1 }, movimentos: [{ de: 16.1, ate: 20.35, para: [-10, -34] }] },
    { id: 'nauR2', asset: 'nau', pos: [12, 0, -170], movimentos: [{ de: 16.1, ate: 20.35, para: [12, -56] }] },
    { id: 'nauR3', asset: 'nau', pos: [-46, 0, -190], params: { escala: 0.9 }, movimentos: [{ de: 16.1, ate: 20.35, para: [-38, -100] }] },
  ];
  cena({
    inicio: 16.1, fim: 20.35, transicao: 'flash',
    ambiente: AMB('tarde', 'areia'),
    objetos: [
      ...rioCais(),
      ...naus,
      colono(15, [-1.4, 0, 1.0], { gestos: [[16.3, 20.35, 'acena']], expressao: 'rindo', lado: 1 }),
      colono(16, [1.3, 0, 1.4], { gestos: [[16.6, 20.35, 'bracos_cima']], expressao: 'olhos_estrela', lado: -1, emotes: [[17.2, 20.35, 'exclamacao']] }),
      colono(17, [0.1, 0, 2.2], { expressao: 'surpreso', lado: 1 }),
    ],
        camera: { tipo: 'travelling', de: { pos: [0.2, 2.6, 8], olha: [-6, 4, -80] }, para: { pos: [0.2, 2.2, 6.5], olha: [-6, 4, -70] } },
    elementos: [{ tipo: 'etiqueta', texto: '1808 · FAMÍLIA REAL', pos: [0.5, 0.3], ponto: '#7a2a8a' }],
  });
}

// ========== 7–8. Dom João: "Napoleão que fique com Lisboa. Eu fico com o Rio!" ==========
const NAU_CAIS = { id: 'nauC', asset: 'nau', pos: [5, 0, -22], giro: 70, params: { escala: 1.1 } };
cena({
  inicio: 20.35, fim: 23.0,
  ambiente: AMB('tarde', 'areia'),
  objetos: [
    ...rioCais(), NAU_CAIS,
    djoao([0, 0, 0], { fala: [[20.43, 22.99]], expressoes: [[20.35, 'convencido']], gestos: [[20.35, 23.0, 'maos_cintura']], lado: 1 }),
    colono(18, [-1.3, 0, -0.6], { variante: undefined, roupa: '#7a2a2a', expressao: 'desconfiado', lado: 1 }),
  ],
    camera: { tipo: 'travelling', de: { pos: [0.9, 1.25, 5.2], olha: [0.2, 1.3, 0] }, para: { pos: [0.7, 1.2, 4.4], olha: [0.15, 1.3, 0] } },
});
cena({
  inicio: 23.0, fim: 24.9,
  ambiente: AMB('tarde', 'areia'),
  objetos: [...rioCais(), NAU_CAIS, djoao([0, 0, 0], { fala: [[23.03, 24.71]], expressoes: [[23.0, 'rindo'], [23.7, 'olhos_estrela']], gestos: [[23.0, 24.9, 'bracos_cima']], emotes: [[23.7, 24.9, 'brilho']], lado: 1 })],
  fluxos: [{ material: 'fagulha', origem: [0, 3.4, -1.5], taxa: 12, tamanho: 0.04, de: 23.6, ate: 24.9 }],
  camera: { tipo: 'travelling', de: { pos: [-1.2, 0.7, 3.6], olha: [0, 1.3, 0] }, para: { pos: [-1.0, 0.7, 3.2], olha: [0, 1.3, 0] } },
  efeitos: [soco(23.7, 24.9, 1.12)],
});

// ========== 9. Capital na praia é fácil de atacar (preto e branco) ==========
cena({
  inicio: 24.9, fim: 27.33,
  ambiente: AMB('nublado', 'areia'),
  objetos: [
    ...rioCais({ naus: [] }),
    { id: 'nauA', asset: 'nau', pos: [-30, 0, -34], giro: 90, movimentos: [{ de: 24.9, ate: 27.33, para: [-14, -34] }] },
    B2D('sold', 'soldado', [0.4, 0, -1.5], { item: 'espingarda', expressoes: [[24.9, 'surpreso'], [25.8, 'medo']], gestos: [[25.8, 27.33, 'treme']], emotes: [[25.2, 27.33, 'suor']], lado: 1 }),
    colono(19, [-6, 0, -4], { corre: [[24.9, 27.33]], expressao: 'gritando' }, { movimentos: [{ de: 24.9, ate: 27.33, para: [4, -3.5] }] }),
  ],
  fluxos: [
    { material: 'fumaca', origem: { ancora: 'nauA', desloca: [0, 1.2, 2.6] }, taxa: 14, tamanho: 1.6, subida: 0.5, vento: 0.8, de: 25.3, ate: 27.33 },
    { material: 'fagulha', origem: { ancora: 'nauA', desloca: [0, 1.0, 2.6] }, taxa: 30, tamanho: 0.18, de: 25.3, ate: 27.33 },
    { material: 'poeira', origem: [-3, 0.2, -3.5], taxa: 10, tamanho: 0.9, subida: 1.4, de: 26.0, ate: 27.33 },
  ],
  camera: { tipo: 'travelling', de: { pos: [2.6, 1.3, 5.4], olha: [-18, 2.5, -34] }, para: { pos: [2.4, 1.3, 4.8], olha: [-13, 2.5, -34] } },
  elementos: [{ tipo: 'icone', icone: 'alerta', pos: [0.8, 0.3], tamanho: 0.15, de: 25.4, ate: 27.33 }],
});

// ========== 10. 1823: José Bonifácio propõe uma capital no meio do país ==========
const BRASIL = [{ nome: 'BRASIL', pontos: [[-5, -3.5], [-2, -5], [1, -4.6], [3.2, -3.6], [5.2, -2.2], [5, -0.5], [3.6, 1.2], [2.6, 3.2], [0.6, 4.6], [-0.6, 5.4], [-1.6, 4.2], [-1.4, 2.4], [-3.2, 1.2], [-5, 0.4], [-5.6, -1.6]], cor: '#9fd08a' }];
cena({
  inicio: 27.33, fim: 32.4, transicao: 'flash',
  ambiente: AMB('dia', 'piso'),
  objetos: [
    ...rioRua(),
    { id: 'mapaB', asset: 'mapa2d', pos: [0, 0, 0], params: { largura: 12, profundidade: 12, regioes: BRASIL, rota: [[2.6, 3.0], [1.6, 1.6], [0.6, 0.5]], manchas: [{ pos: [0.6, 0.4], raio: 0.7, cor: '#e8483b' }] } },
    bonif([2.6, 0.02, 3.0], { altura: 0.8, anda: [[28.2, 30.4]], expressoes: [[27.33, 'pensa' === 'x' ? 'neutro' : 'desconfiado'], [30.4, 'feliz']], gestos: [[30.4, 32.4, 'aponta']], emotes: [[30.6, 32.4, 'lampada']] }, { movimentos: [{ de: 28.2, ate: 30.4, para: [1.0, 0.9] }] }),
  ],
  camera: { tipo: 'travelling', de: { pos: [3.5, 7.5, 9], olha: [1.4, 0, 1.6] }, para: { pos: [2.6, 5.2, 6.4], olha: [0.8, 0.2, 0.8] } },
  elementos: [{ tipo: 'etiqueta', texto: '1823 · JOSÉ BONIFÁCIO', pos: [0.5, 0.3], ponto: '#e8483b' }],
});

// ========== 11. "Brasília!" ==========
cena({
  inicio: 32.4, fim: 34.2,
  ambiente: AMB('dia', 'piso'),
  objetos: [...rioRua(), bonif([0, 0, 0], { fala: [[32.46, 33.86]], expressoes: [[32.4, 'olhos_estrela']], gestos: [[32.4, 34.2, 'bracos_cima']], emotes: [[32.5, 34.2, 'brilho']], lado: 1 })],
  fluxos: [{ material: 'fagulha', origem: [0, 3.2, -1.5], taxa: 14, tamanho: 0.04, de: 32.4, ate: 34.2 }],
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.3, 3.6], olha: [0, 1.25, 0] }, para: { pos: [0.3, 1.3, 3.0], olha: [0, 1.25, 0] } },
  efeitos: [soco(32.5, 34.2, 1.14)],
});

// ========== 12. Ninguém faz nada (preto e branco) ==========
cena({
  inicio: 34.2, fim: 35.6,
  ambiente: AMB('nublado', 'piso'),
  objetos: [
    ...rioRua(),
    F('mesa', 'caixa', [0, 0, 0], [3.2, 0.8, 1], '#7a4a2b'),
    F('xicara', 'cilindro', [0.5, 0.8, 0.1], [0.12, 0.1, 0.12], '#f2f2f2'),
    POL(0, [-1, 0, -0.75], { expressao: 'triste', emotes: [[34.3, 35.6, 'zzz']] }),
    POL(1, [0, 0, -0.75], { expressao: 'convencido', emotes: [[34.5, 35.6, 'zzz']] }),
    POL(2, [1, 0, -0.75], { expressao: 'neutro', emotes: [[34.4, 35.6, 'zzz']] }),
  ],
  fluxos: [{ material: 'vapor', origem: [0.5, 0.92, 0.1], taxa: 6, tamanho: 0.04, subida: 0.4, de: 34.2, ate: 35.6 }],
  camera: { tipo: 'travelling', de: { pos: [0, 1.3, 5.6], olha: [0, 1.1, -0.5] }, para: { pos: [0, 1.25, 5.0], olha: [0, 1.1, -0.5] } },
  elementos: [{ tipo: 'icone', icone: 'x', pos: [0.8, 0.32], tamanho: 0.16, de: 34.6, ate: 35.6 }],
});

// ========== 13. 1891: a Constituição manda mudar ==========
cena({
  inicio: 35.6, fim: 38.2, transicao: 'flash',
  ambiente: AMB('dia', 'piso'),
  objetos: [
    ...rioRua(),
    { id: 'cartazL', asset: 'cartaz2d', pos: [0.9, 0, -0.8], params: { titulo: 'CONSTITUIÇÃO', linhas: ['1891 · ART. 3º', 'CAPITAL NO PLANALTO'], rosto: false, largura: 1.0 } },
    POL(1, [-0.5, 0, 0], { item: 'papel', gestos: [[35.6, 38.2, 'aponta']], expressao: 'bravo', lado: 1, emotes: [[36.2, 38.2, 'exclamacao']] }),
    POL(0, [-1.7, 0, -0.6], { expressoes: [[35.6, 'triste'], [36.4, 'surpreso']], lado: 1 }),
  ],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.25, 6.6], olha: [0.3, 1.25, 0] }, para: { pos: [0.3, 1.25, 5.8], olha: [0.3, 1.3, -0.3] } },
});

// ========== 14. A expedição vai medir o Planalto Central ==========
{
  const cam = { pos: [-10.5, 1.1, 5.5], olha: [-10.5, 1.1, 0] };
  const grupo = [
    ['cruls', (p, x) => cruls(p, x)],
    ['aj1', (p, x) => colono(20, p, { item: 'maleta', ...x })],
    ['aj2', (p, x) => B2D('sold2', 'soldado', p, { item: 'espingarda', ...x })],
    ['aj3', (p, x) => colono(21, p, { item: 'pa', ...x })],
  ].map(([, fn], i) => {
    const x0 = -9.5 - i * 1.3, z0 = 0.5 + (i % 2) * 0.5;
    return fn([x0, 0, z0], { anda: [[38.2, 41.15]], expressao: ['feliz', 'neutro', 'desconfiado', 'neutro'][i], emotes: i === 3 ? [[39, 41.15, 'suor']] : [] }, undefined);
  });
  grupo.forEach((o, i) => { o.movimentos = [{ de: 38.2, ate: 41.15, para: [o.pos[0] + 8, o.pos[2]] }]; });
  cena({
    inicio: 38.2, fim: 41.15,
    ambiente: AMB('dia'),
    objetos: [...cerrado(), ...grupo, varre('wipe2', cam, 38.2, 0.4, { variante: null, params: { roupa: '#8a7a55', chapeu: 'palha', corChapeu: '#e3c77a' } })],
    fluxos: [vento(38.2, 41.15)],
    camera: { tipo: 'travelling', de: cam, para: { pos: [-3.2, 1.1, 5.5], olha: [-3.2, 1.1, 0] } },
    elementos: [{ tipo: 'etiqueta', texto: 'MISSÃO CRULS · 1892', pos: [0.5, 0.3], ponto: '#c9a227' }],
  });
}

// ========== 15. Cruls: "Água boa, clima bom. É aqui!" ==========
const ACAMP = { id: 'acamp', asset: 'acampamento_expedicao', pos: [-3, 0, -4] };
cena({
  inicio: 41.15, fim: 44.1,
  ambiente: AMB('dia'),
  objetos: [
    ...cerrado({ estrada: [] }), ACAMP,
    cruls([-0.6, 0, -2.3], { fala: [[41.23, 43.91]], expressoes: [[41.15, 'convencido'], [43.1, 'olhos_estrela']], gestos: [[41.15, 43.1, 'pensa'], [43.1, 44.1, 'aponta']], emotes: [[43.1, 44.1, 'lampada']], lado: -1 }),
  ],
  fluxos: [{ material: 'fumaca', origem: [-3.8, 0.3, -3.2], taxa: 5, tamanho: 0.35, subida: 0.9, vento: 0.3, de: 41.15, ate: 44.1 }, vento(41.15, 44.1)],
  camera: { tipo: 'travelling', de: { pos: [0.6, 1.2, 2.2], olha: [-1.4, 1.1, -3] }, para: { pos: [0.3, 1.15, 1.4], olha: [-1.2, 1.1, -3] } },
  efeitos: [soco(43.1, 44.1, 1.12)],
});

// ========== 16. 1922: pedra fundamental ==========
const OBELISCO = { id: 'obel', asset: 'obelisco', pos: [0, 0, -3] };
cena({
  inicio: 44.1, fim: 47.3, transicao: 'flash',
  ambiente: AMB('dia'),
  objetos: [
    ...cerrado(),
    { ...OBELISCO, aparece: 44.6 },
    POL(0, [-1.6, 0, -2.2], { item: 'papel', gestos: [[44.1, 47.3, 'acena']], expressao: 'convencido', lado: 1 }),
    colono(22, [1.5, 0, -1.6], { gestos: [[44.8, 47.3, 'bracos_cima']], expressao: 'rindo', lado: -1 }),
    colono(23, [2.4, 0, -2.4], { item: 'bandeira', gestos: [[44.8, 47.3, 'segura']], expressao: 'feliz', lado: -1 }),
    { id: 'bandP', asset: 'bandeirinhas', pos: [0, 0, -1], params: { de: [-4, 3.2, 0], para: [4, 3.2, 0], n: 12 } },
  ],
  fluxos: [{ material: 'fagulha', origem: [0, 4.2, -3], taxa: 30, tamanho: 0.06, de: 44.6, ate: 46.2 }, vento(44.1, 47.3)],
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.0, 4.2], olha: [0, 1.6, -3] }, para: { pos: [0.3, 1.1, 3.2], olha: [0, 1.7, -3] } },
  elementos: [{ tipo: 'etiqueta', texto: '1922 · PEDRA FUNDAMENTAL', pos: [0.5, 0.3], ponto: '#d9d2c2' }],
});

// ========== 17. E mais trinta anos de nada (preto e branco) ==========
cena({
  inicio: 47.3, fim: 49.15,
  ambiente: AMB('nublado'),
  objetos: [...cerrado({ aves: 6 }), OBELISCO, F('tumbleweed', 'esfera', [9, 0.35, -1.5], [0.6, 0.6, 0.6], '#9c7a4a', { movimentos: [{ de: 47.3, ate: 49.15, para: [2, -1.8] }], anim: { gira: -300, eixo: 'z' } })],
  fluxos: [vento(47.3, 49.15)],
  camera: { tipo: 'travelling', de: { pos: [-3, 1.4, 6], olha: [0, 1.6, -3] }, para: { pos: [-2.2, 1.3, 4.6], olha: [0, 1.6, -3] } },
  elementos: [{ tipo: 'etiqueta', texto: '+30 ANOS', pos: [0.5, 0.3], ponto: '#9a9a9a' }],
});

// ========== 18–20. Jataí, 1955: o comício ==========
const PALANQUE = F('palanque', 'caixa', [0, 0, -6], [3, 0.9, 1.8], '#a3202a');
const BANDS = [
  { id: 'bandI1', asset: 'bandeirinhas', pos: [0, 0, -2], params: { de: [-9, 4.4, 0], para: [9, 4.4, 0], n: 18 } },
  { id: 'bandI2', asset: 'bandeirinhas', pos: [0, 0, 2.5], params: { de: [-9, 4.2, 0], para: [9, 4.2, 0], n: 18 } },
];
const plateia = (t0, t1, n = 12, seed = 0) =>
  Array.from({ length: n }, (_, i) => {
    const x = -3.4 + (i % 6) * 1.25 + (Math.floor(i / 6) % 2) * 0.6, z = -2.6 + Math.floor(i / 6) * 1.3;
    if (Math.abs(x - 0.5) < 0.7 && Math.abs(z - 1) < 0.9) return null;
    return colono(30 + i, [x, 0, z], { roupa: ROUPAS[(i + seed) % ROUPAS.length], chapeu: i % 2 ? 'palha' : 'nenhum', lado: i % 2 ? 1 : -1, gestos: [[t0 + (i % 3) * 0.15, t1, i % 3 === 0 ? 'bracos_cima' : 'acena']], expressao: i % 2 ? 'feliz' : 'rindo' });
  }).filter(Boolean);
cena({
  inicio: 49.15, fim: 51.75, transicao: 'flash',
  ambiente: AMB('dia'),
  objetos: [...interior(), PALANQUE, ...BANDS, jk([0, 0.9, -6], { gestos: [[49.15, 51.75, 'acena']], expressao: 'rindo' }), ...plateia(49.15, 51.75), eleitor([0.5, 0, 1], { expressao: 'desconfiado', lado: -1 })],
  fluxos: [{ material: 'fagulha', origem: [0, 4.5, 0], taxa: 10, tamanho: 0.06, de: 49.15, ate: 51.75 }],
  camera: { tipo: 'travelling', de: { pos: [2.5, 3.4, 9], olha: [0, 2, -8] }, para: { pos: [1.8, 2.6, 7.6], olha: [0, 2, -8] } },
  elementos: [{ tipo: 'etiqueta', texto: 'JATAÍ (GO) · 1955', pos: [0.5, 0.3], ponto: '#3d6fb6' }],
});
cena({
  inicio: 51.75, fim: 53.78,
  ambiente: AMB('dia'),
  objetos: [...interior(), PALANQUE, ...BANDS, jk([0, 0.9, -6], { expressao: 'surpreso' }), ...plateia(51.75, 53.78, 12, 2), eleitor([0.5, 0, 1], { fala: [[51.82, 53.7]], expressoes: [[51.75, 'desconfiado']], gestos: [[51.75, 53.78, 'aponta']], emotes: [[52.4, 53.78, 'interrogacao']], lado: -1 })],
  camera: { tipo: 'travelling', de: { pos: [1.4, 1.25, 4.6], olha: [0.3, 1.2, 0.6] }, para: { pos: [1.3, 1.25, 4.1], olha: [0.3, 1.2, 0.6] } },
});
cena({
  inicio: 53.78, fim: 54.95,
  ambiente: AMB('dia'),
  objetos: [...interior(), PALANQUE, ...BANDS, jk([0, 0.9, -6], { fala: [[53.82, 54.66]], expressoes: [[53.78, 'convencido'], [54.2, 'rindo']], gestos: [[53.78, 54.95, 'aponta']], emotes: [[54.0, 54.95, 'brilho']] })],
  fluxos: [{ material: 'fagulha', origem: [0, 4.4, -7.5], taxa: 16, tamanho: 0.04, de: 53.9, ate: 54.95 }],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.6, -2.4], olha: [0, 2.0, -6] }, para: { pos: [0.25, 1.65, -2.9], olha: [0, 2.0, -6] } },
  efeitos: [soco(53.9, 54.95, 1.14)],
});

// ========== 21–22. Ele cumpre: menos de 4 anos de obra ==========
cena({
  inicio: 54.95, fim: 57.6, transicao: 'flash',
  ambiente: AMB('dia'),
  objetos: [
    paisagem('obra', { progresso: 0.12 }),
    { id: 'esc', asset: 'escavadeira', pos: [-3, 0, -6], giro: 30, params: { ciclo: 4 } },
    { id: 'monteE', asset: 'monte', variante: 'terra', pos: [2.5, 0, -5], etapa: [[54.95, 0.3], [57.6, 0.8]] },
    { id: 'cam1', asset: 'caminhao_cacamba', pos: [14, 0, -10], giro: -90, movimentos: [{ de: 54.95, ate: 57.6, para: [7, -10] }] },
    candango(1, [-0.6, 0, 0], { item: 'pa', gestos: [[54.95, 57.6, 'cava']], expressao: 'bravo', emotes: [[55.5, 57.6, 'suor']] }),
    candango(3, [0.7, 0, -0.4], { item: 'pa', gestos: [[55.1, 57.6, 'cava']], expressao: 'feliz' }),
  ],
  fluxos: [
    { material: 'terra', origem: [-0.5, 0.05, 0.1], destino: [-1.1, 0.5, -0.2], modo: 'jato', taxa: 8, tamanho: 0.035, de: 55.1, ate: 57.6 },
    { material: 'poeira', origem: [2.5, 0.3, -5], taxa: 5, tamanho: 0.7, subida: 0.4, de: 54.95, ate: 57.6 },
  ],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.0, 4.2], olha: [0, 1.0, -1] }, para: { pos: [0.1, 1.0, 3.6], olha: [0, 1.0, -1] } },
});
{
  const corredores = [];
  for (let i = 0; i < 7; i++) {
    const x0 = -6.2 - (i % 3) * 1.3 - Math.floor(i / 3) * 0.6;
    const z0 = -0.6 * (i % 3) - 1.2 * Math.floor(i / 3);
    corredores.push(candango(i, [x0, 0, z0], { corre: [[57.6, 59.85]], expressao: i % 2 ? 'gritando' : 'feliz', item: i === 4 ? 'pa' : i === 2 ? 'martelo' : 'nenhum' }, { movimentos: [{ de: 57.6 + (i % 3) * 0.1, ate: 59.85, para: [x0 + 10, z0] }] }));
  }
  cena({
    inicio: 57.6, fim: 59.85,
    ambiente: AMB('tarde'),
    objetos: [
      paisagem('obra', { progresso: 0.85 }),
      { id: 'pred1', asset: 'predio_estrutura', pos: [-6, 0, -16], etapa: [[57.6, 0.35], [59.85, 0.9]] },
      { id: 'pred2', asset: 'predio_estrutura', variante: 'baixo', pos: [14, 0, -20], giro: -20, etapa: [[57.6, 0.2], [59.85, 0.75]] },
      { id: 'guin', asset: 'guindaste', pos: [6, 0, -12] },
      ...corredores,
    ],
    fluxos: [],
    camera: { tipo: 'travelling', de: { pos: [-5, 1.0, 5], olha: [-4, 2.0, -6] }, para: { pos: [-0.5, 1.0, 5], olha: [0, 2.4, -6] } },
    elementos: [{ tipo: 'etiqueta', texto: 'MENOS DE 4 ANOS', pos: [0.5, 0.3], ponto: '#f28c28' }],
  });
}

// ========== 23–24. 21 de abril de 1960: capital nº 3 ==========
const congresso = () => [
  paisagem('esplanada', { congresso: [0, -38], escalaCongresso: 1.6, aves: 0 }),
  { id: 'bandA', asset: 'bandeirinhas', pos: [0, 0, 1], params: { de: [-7, 4, 0], para: [7, 4, 0] } },
  { id: 'bandB', asset: 'bandeirinhas', pos: [0, 0, 4], params: { de: [-7, 3.6, 0], para: [7, 3.6, 0], n: 14 } },
];
const confete = (t0, t1) => [-3, 3, 0].map((x, k) => ({ material: 'fagulha', origem: [x, 6 + (k === 2 ? 1 : 0), k === 2 ? 6 : 3], taxa: 40, tamanho: 0.06, de: t0, ate: t1 }));
const povo = (n, t0, t1, z = 6, seed = 0) =>
  Array.from({ length: n }, (_, i) => {
    const base = i % 3 === 0 ? 'camponesa' : i % 3 === 1 ? 'operario' : 'velho';
    return B2D(`pv${i}`, base, [-3.2 + (i % 7) * 1.05 + (Math.floor(i / 7) % 2) * 0.5, 0, z + Math.floor(i / 7) * 1.1], {
      pele: PELES[(i + seed) % PELES.length], roupa: ROUPAS[(i * 2 + seed) % ROUPAS.length], chapeu: i % 3 === 1 ? CHAPEUS[i % CHAPEUS.length][0] : base === 'velho' ? 'palha' : 'nenhum', corChapeu: CHAPEUS[i % CHAPEUS.length][1],
      gestos: [[t0 + (i % 4) * 0.1, t1, i % 4 === 0 ? 'pula' : 'bracos_cima']], expressao: i % 3 ? 'rindo' : 'feliz', seed: i + seed, item: i === 5 ? 'bandeira' : 'nenhum',
    });
  });
cena({
  inicio: 59.85, fim: 63.75, transicao: 'flash',
  ambiente: AMB('dia', 'grama'),
  objetos: [...congresso(), ...povo(14, 59.85, 63.75, 5)],
  fluxos: confete(59.85, 63.75),
  camera: { tipo: 'travelling', de: { pos: [4, 2, 16], olha: [0, 2.5, 0] }, para: { pos: [2, 1.6, 13], olha: [0, 2.2, 0] } },
  elementos: [{ tipo: 'etiqueta', texto: '21 DE ABRIL DE 1960', pos: [0.5, 0.3], ponto: '#ffd60a' }],
});
cena({
  inicio: 63.75, fim: 66.4,
  ambiente: AMB('dia', 'grama'),
  objetos: [...congresso(), ...povo(7, 63.75, 66.4, 5, 3), candango(5, [0.4, 0, 9.2], { item: 'pa', fala: [[63.83, 66.19]], expressoes: [[63.75, 'rindo'], [65.2, 'olhos_estrela']], gestos: [[63.75, 66.4, 'aponta']], emotes: [[64.0, 66.4, 'brilho']], lado: -1 })],
  fluxos: confete(63.75, 66.4),
  camera: { tipo: 'travelling', de: { pos: [1.1, 1.2, 14.0], olha: [0.2, 1.9, 0] }, para: { pos: [1.0, 1.2, 13.4], olha: [0.2, 1.9, 0] } },
});

// ========== 25–26. Desenhada antes de existir: de cima, um avião ==========
const ASAS = (() => {
  const ext = [], int = [];
  for (let k = 0; k <= 16; k++) {
    const t = -1 + k / 8;
    const z = 4.2 * t, x = -0.6 + 1.5 * (1 - t * t);
    ext.push([+(x + 0.32).toFixed(2), +z.toFixed(2)]);
    int.unshift([+(x - 0.32).toFixed(2), +z.toFixed(2)]);
  }
  return [...ext, ...int];
})();
const PLANO = [
  { nome: 'LAGO PARANOÁ', pontos: [[2.6, -5.8], [4.8, -4.2], [5.7, -1.2], [5.5, 2], [4.6, 4.6], [2.8, 5.8], [3.6, 3], [4.0, 0], [3.5, -3]], cor: '#5aa9e6' },
  { nome: '', pontos: ASAS, cor: '#e8483b' },
  { nome: '', pontos: [[-5, -0.32], [2.6, -0.32], [2.6, 0.32], [-5, 0.32]], cor: '#e8483b' },
  { nome: '', pontos: [[2.6, -0.8], [2.6, 0.8], [3.5, 0]], cor: '#f2c94c' },
];
const MAPA_P = { id: 'mapaP', asset: 'mapa2d', pos: [0, 0, 0], params: { largura: 12, profundidade: 13, regioes: PLANO } };
cena({
  inicio: 66.4, fim: 70.0, transicao: 'flash',
  ambiente: AMB('tarde'),
  objetos: [
    paisagem('obra', { progresso: 0.5 }),
    MAPA_P,
    B2D('lucio', 'velho', [-8.4, 0, 3.4], { item: 'papel', roupa: '#e8e0c8', calca: '#6b5a44', detalhe: 'gravata', cor2: '#3d6fb6', anda: [[66.6, 68.6]], gestos: [[68.6, 70, 'aponta']], expressao: 'convencido', emotes: [[68.8, 70, 'lampada']] }, { movimentos: [{ de: 66.6, ate: 68.6, para: [-7.4, 1.6] }] }),
  ],
  fluxos: [{ material: 'poeira', origem: [8, 0.3, -8], taxa: 4, tamanho: 0.8, subida: 0.4, de: 66.4, ate: 70 }],
  camera: { tipo: 'travelling', de: { pos: [-6.0, 1.3, 7.6], olha: [-8.0, 1.0, 2.6] }, para: { pos: [-9.5, 10, 3], olha: [-1.5, 0, 0.6] } },
  elementos: [{ tipo: 'etiqueta', texto: 'PLANO PILOTO · 1957', pos: [0.5, 0.3], ponto: '#e8483b' }],
});
cena({
  inicio: 70.0, fim: 71.7,
  ambiente: AMB('tarde'),
  objetos: [paisagem('obra', { progresso: 0.5 }), MAPA_P, B2D('lucio', 'velho', [-7.4, 0, 1.6], { item: 'papel', roupa: '#e8e0c8', calca: '#6b5a44', detalhe: 'gravata', cor2: '#3d6fb6', gestos: [[70, 71.7, 'bracos_cima']], expressao: 'olhos_estrela' })],
  fluxos: [{ material: 'fagulha', origem: [3.0, 0.2, 0], taxa: 20, tamanho: 0.12, de: 70, ate: 71.7 }],
  camera: { tipo: 'travelling', de: { pos: [-4, 23, 0.1], olha: [-0.6, 0, 0.1] }, para: { pos: [-1.8, 30, 0.1], olha: [-0.6, 0, 0.1] } },
  elementos: [{ tipo: 'etiqueta', texto: 'UM AVIÃO!', pos: [0.5, 0.56], ponto: '#ffd60a' }],
});

// ========== 27. Loop: volta à praia da Bahia e termina no primeiro quadro ==========
cena({
  inicio: 71.7, fim: DUR, transicao: 'fade',
  ambiente: AMB('dia', 'areia'),
  objetos: [
    ...salvadorFund(),
    tome([-0.6, 0, -4.6], { anda: [[71.9, 74.6]], expressoes: [[71.7, 'neutro'], [74.6, 'convencido']], gestos: [[74.6, DUR, 'segura']], lado: 1 }, { movimentos: [{ de: 71.9, ate: 74.6, para: [0, 0] }] }),
    colono(0, [-1.5, 0, -1.2], { expressao: 'surpreso', lado: 1 }),
    colono(1, [1.6, 0, -1.6], { expressao: 'feliz', item: 'pa', lado: -1 }),
  ],
  fluxos: [],
  camera: { tipo: 'travelling', de: { pos: [6, 12, 16], olha: [0, 0, -10] }, para: CAM_TOME },
});

liberarPaisagens(limitarAoIntervalo(costurar(cenas, DUR)) || cenas);
distribuir(cenas, 'textos', [
  { texto: 'CAPITAL Nº 1', de: 2.6, ate: 9.2, estilo: 'destaque' },
  { texto: 'CAPITAL Nº 2', de: 12.65, ate: 24.9, estilo: 'destaque' },
  { texto: 'BRASÍLIA… EM 1823!', de: 32.4, ate: 34.2, estilo: 'destaque' },
  { texto: 'CAPITAL Nº 3', de: 59.85, ate: 66.4, estilo: 'destaque' },
]);
distribuir(cenas, 'efeitos', [
  { tipo: 'pretoebranco', de: 24.9, ate: 27.33, zoom: 1.08 },
  { tipo: 'pretoebranco', de: 34.2, ate: 35.6, zoom: 1.08 },
  { tipo: 'pretoebranco', de: 47.3, ate: 49.15, zoom: 1.1 },
]);

const sb = {
  versao: 1,
  titulo: 'As 3 capitais do Brasil (estilo desenho 2D)',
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
