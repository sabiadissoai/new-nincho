// E se você acordasse na era das cavernas — Parte 2 (estilo boneco 2D em mundo 3D)
// Rodar: node projects/e-se-voce-acordasse-na-era-das-cavernas-parte-2/gerar-storyboard.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { F, costurar, limitarAoIntervalo, distribuir, B2D, soco, paisagem, liberarPaisagens } from './ajudantes.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const FR = JSON.parse(fs.readFileSync(path.join(DIR, 'frases.json'), 'utf8'));
const PAL = JSON.parse(fs.readFileSync(path.join(DIR, 'palavras.json'), 'utf8'));
const T = (i) => FR[i].inicio;
const TF = (i) => FR[i].fim;
// início da palavra (primeira ocorrência depois de t0)
const W = (palavra, t0 = 0) => { const w = PAL.find((p) => p.inicio >= t0 - 0.01 && p.palavra.toLowerCase().replace(/[^a-zà-ú]/g, '') === palavra); if (!w) throw new Error(`palavra ${palavra} @${t0}`); return w.inicio; };
const DUR = 140.4;
const cenas = [];
const cena = (c) => cenas.push(c);
const AMB = (horario = 'dia', chao = 'grama', fundo = 'campo') => ({ fundo, chao, horario });
const SEM = { apoiada: false };

// ---------- elenco (o mesmo da parte 1) ----------
const MASC = JSON.parse(fs.readFileSync(path.join(DIR, '../../config/mascote.json'), 'utf8')).params;
const PELE = { roupa: '#a8743f', calca: '#7a5030', detalhe: 'cinto', cor2: '#5a3a1e', oculos: false };
const voce = (pos, params = {}, extra = {}, fase = 'pele') => B2D('voce', null, pos, { ...MASC, ...PELE, ...(fase === 'oculos' ? { oculos: true } : {}), ...params }, extra);
const PELES = ['#b5774a', '#c68a5a', '#8d5524', '#a8693c', '#d19a66', '#7a4a2a'];
const ROUPAS = ['#8b5a2b', '#a0522d', '#6b4a2b', '#9a6a3a', '#7a4a2a', '#b07a4a'];
const homem = (i, pos, params = {}, extra = {}) => B2D(`h${i}`, null, pos, {
  pele: PELES[i % PELES.length], roupa: ROUPAS[i % ROUPAS.length], calca: ['#6b4423', '#5a3a1e', '#7a4f2a'][i % 3], detalhe: 'cinto', cor2: '#3e2a14',
  cabelo: i % 3 === 2 ? 'cacheado' : 'longo', corCabelo: ['#3a2412', '#24160b', '#4a2e18'][i % 3], barba: i % 2 === 0, seed: 50 + i, altura: 1.5 + (i % 3) * 0.05, ...params,
}, extra);
const chefe = (pos, params = {}, extra = {}) => B2D('chefe', null, pos, { pele: '#a8693c', roupa: '#5a3a22', calca: '#4a2e18', detalhe: 'colete', cor2: '#e8dcc0', cabelo: 'longo', corCabelo: '#1a120b', barba: true, bigode: true, altura: 1.78, expressao: 'desconfiado', seed: 31, ...params }, extra);
const curandeiro = (pos, params = {}, extra = {}) => B2D('cura', 'velho', pos, { pele: '#b5774a', roupa: '#6a2e2a', calca: '#4a2a20', detalhe: 'lenco', cor2: '#f2c94c', cabelo: 'grisalho', corCabelo: '#d9d9d9', barba: true, oculos: false, chapeu: 'nenhum', item: 'tocha', expressao: 'desconfiado', seed: 33, ...params }, extra);
const crianca = (i, pos, params = {}, extra = {}) => B2D(`cri${i}`, 'crianca', pos, { pele: PELES[(i + 2) % PELES.length], roupa: ['#b07a4a', '#9a6a3a', '#c08a5a'][i % 3], calca: '#7a4f2a', detalhe: 'cinto', cor2: '#5a3a1e', cabelo: i % 2 ? 'longo' : 'cacheado', corCabelo: '#2b1d14', chapeu: 'nenhum', seed: 60 + i, ...params }, extra);
// a tribo em volta (n homens em arco virados para o centro c)
const roda = (n, c, r, a0, a1, params = {}, extra = () => ({})) => Array.from({ length: n }, (_, i) => {
  const a = ((a0 + ((a1 - a0) * i) / Math.max(1, n - 1)) * Math.PI) / 180;
  const x = +(c[0] + Math.sin(a) * r).toFixed(2), z = +(c[1] + Math.cos(a) * r).toFixed(2);
  return homem(i, [x, 0, z], { lado: x < c[0] ? 1 : -1, ...(typeof params === 'function' ? params(i) : params) }, extra(i, x, z));
});

// ---------- cenários e peças ----------
const VILA = (extra = {}) => paisagem('era_gelo', { ...extra });
const CAVERNA = (extra = {}) => ({ id: 'cav', asset: 'caverna_interior', pos: [0, 0, 0], params: { ...extra } });
const FOGO_V = [2.6, -3];
const fumacaFogo = (de, ate, o = FOGO_V, taxa = 3) => ({ material: 'fumaca', origem: [o[0], 1.1, o[1]], taxa, tamanho: 0.32, subida: 0.9, vento: 0.25, de, ate });
const fagulhas = (de, ate, o = FOGO_V, taxa = 10) => ({ material: 'fagulha', origem: [o[0], 0.5, o[1]], destino: [o[0], 2.4, o[1]], taxa, tamanho: 0.06, dispersao: 0.25, vida: 1.1, de, ate });
const neveCai = (de, ate, c = [0, 0], taxa = 28) => ({ material: 'neve', origem: [c[0], 7, c[1]], destino: [c[0], 0, c[1] + 1], taxa, tamanho: 0.06, dispersao: 7, espalha: 7, vida: 3.5, de, ate });
const poeiraPe = (id, de, ate) => ({ material: 'poeira', origem: { ancora: id, desloca: [0, 0.05, 0] }, taxa: 3, tamanho: 0.14, subida: 0.25, de, ate });
const brilhoEm = (p, de, ate, taxa = 8) => ({ material: 'luz', origem: p, destino: [p[0], p[1] + 0.6, p[2]], taxa, tamanho: 0.035, dispersao: 0.12, de, ate });
const seq = (de, ate, itens, extra = {}) => ({ tipo: 'sequencia', pos: [0.5, 0.27], tamanho: 0.19, de, ate, itens, ...extra });
const ico = (icone, de, ate, pos = [0.78, 0.33], tamanho = 0.17) => ({ tipo: 'icone', icone, pos, tamanho, de, ate, pulsa: true });
const img = (nome, de, ate, pos = [0.5, 0.28], tamanho = 0.24) => ({ tipo: 'imagem', img: nome, pos, tamanho, de, ate });
const etq = (texto, pos = [0.5, 0.2], ponto = '#ffd60a', extra = {}) => ({ tipo: 'etiqueta', texto, pos, ponto, ...extra });
const tremor = (de, ate, intensidade = 0.45) => ({ tipo: 'tremor', de, ate, intensidade });
const pb = (de, ate, zoom = 1.1) => ({ tipo: 'pretoebranco', de, ate, zoom });

// óculos soltos (duas lentes) — keys: [[t,[x,y,z]], ...] ou posição fixa
const oculosObj = (id, keys, extra = {}) => {
  const mk = (dx, suf) => {
    const k = Array.isArray(keys[0]) && Array.isArray(keys[0][1]) ? keys.map(([t, p]) => [t, [p[0] + dx, p[1], p[2]]]) : null;
    const p0 = k ? k[0][1] : [keys[0] + dx, keys[1], keys[2]];
    return F(`${id}${suf}`, 'esfera', p0, [0.13, 0.13, 0.035], '#bfe6ff', { params: { ...SEM, brilho: true }, ...(k ? { anim: { pos: k } } : {}), ...extra });
  };
  return [mk(-0.075, 'a'), mk(0.075, 'b')];
};
// lente de gelo
const lenteGelo = (id, keys, tam = 0.3, extra = {}) => {
  const k = Array.isArray(keys[0]) ? keys : null;
  return F(id, 'esfera', k ? k[0][1] : keys, [tam, tam, tam * 0.36], '#d6f2ff', { params: { ...SEM, brilho: true }, opacidade: 0.8, ...(k ? { anim: { pos: k } } : {}), ...extra });
};
// palha seca no chão
const palha = (id, x, z, s = 1) => [F(`${id}`, 'cone', [x, 0, z], [0.7 * s, 0.32 * s, 0.7 * s], '#e8c35a'), F(`${id}b`, 'cone', [x + 0.18 * s, 0, z + 0.1 * s], [0.4 * s, 0.22 * s, 0.4 * s], '#d4a843')];
// raios de sol que se juntam (de cima → lente → foco)
const raiosJuntam = (lente, foco, de, ate, abre = 0.5) => [-1, 0, 1].map((k) => ({ material: 'luz', caminho: [[lente[0] + k * abre, lente[1] + 2.2, lente[2] + k * 0.1], [lente[0] + k * 0.1, lente[1], lente[2]], foco], velocidade: 2.4, taxa: 16, tamanho: 0.035, de, ate }));
// raios que espalham (lente de miopia)
const raiosEspalham = (lente, de, ate) => [-1, 0, 1].map((k) => ({ material: 'luz', caminho: [[lente[0] + k * 0.12, lente[1] + 2.2, lente[2]], [lente[0] + k * 0.12, lente[1], lente[2]], [lente[0] + k * 1.4, lente[1] - 1.2, lente[2] + k * 0.3]], velocidade: 2.4, taxa: 14, tamanho: 0.035, de, ate }));
// secador de carne sobre a fogueira: duas forquilhas, travessa e tiras penduradas
const secador = (cx, cz, tAparece = null, tSeca = null) => {
  const tiras = Array.from({ length: 6 }, (_, k) => {
    const x = +(cx - 0.62 + k * 0.25).toFixed(2);
    const ap = tAparece != null ? { aparece: tAparece + k * 0.35 } : {};
    const crua = F(`tira${k}`, 'caixa', [x, 1.32, cz], [0.1, 0.55, 0.03], k % 2 ? '#c0392b' : '#b03a2e', { params: SEM, ...ap, ...(tSeca != null ? { some: tSeca + k * 0.15 } : {}), anim: { oscila: { eixo: 'x', amp: 0.015, freq: 0.6 + k * 0.1 } } });
    const seca = tSeca != null ? [F(`seca${k}`, 'caixa', [x, 1.36, cz], [0.08, 0.48, 0.025], k % 2 ? '#6b2a1a' : '#5a2416', { params: SEM, aparece: tSeca + k * 0.15 })] : [];
    return [crua, ...seca];
  }).flat();
  return [
    F('poste1', 'cilindro', [cx - 0.95, 0, cz], [0.08, 1.75, 0.08], '#6b4423'), F('poste2', 'cilindro', [cx + 0.95, 0, cz], [0.08, 1.75, 0.08], '#6b4423'),
    F('trave', 'cilindro', [cx, 1.66, cz], [0.07, 2.1, 0.07], '#7a4f2a', { params: SEM, anim: { giro: [[0, 90], [999, 90]], eixo: 'z' } }),
    { id: 'fogo', asset: 'fogueira_viva', pos: [cx, 0, cz], params: { escala: 0.75 } }, ...tiras,
  ];
};
const fumacaSecador = (cx, cz, de, ate, taxa = 4) => ({ material: 'fumaca', origem: [cx, 0.6, cz], taxa, tamanho: 0.22, subida: 1.0, vento: 0.15, dispersao: 0.4, de, ate });
// propulsor (pau com gancho) — horizontal, centrado
const propulsor = (id, pos, extra = {}) => [
  F(id, 'cilindro', pos, [0.05, 0.7, 0.05], '#7a4a24', { params: SEM, anim: { giro: [[0, 90], [999, 90]], eixo: 'z' }, ...extra }),
  F(`${id}g`, 'esfera', [pos[0] + 0.34, pos[1] + 0.05, pos[2]], [0.07, 0.12, 0.07], '#5a3418', { params: SEM, ...extra }),
];
// lança voando: keys [[t,[x,y,z],anguloZ], ...] (0 = em pé; -90 = ponta para +X)
const lanca = (id, keys, extra = {}) => F(id, 'cilindro', keys[0][1], [0.045, 1.7, 0.045], '#c58b4b', { params: SEM, anim: { pos: keys.map(([t, p]) => [t, p]), giro: keys.map(([t, , a]) => [t, a]), eixo: 'z' }, ...extra });
// osso com risquinhos que vão aparecendo
const osso = (x, y, z, t0, n = 10, passo = 0.2) => [
  F('osso', 'cilindro', [x, y, z], [0.11, 0.95, 0.11], '#f2e6cc', { params: SEM, anim: { giro: [[0, 90], [999, 90]], eixo: 'z' } }),
  F('ossoA', 'esfera', [x - 0.5, y, z], [0.2, 0.17, 0.17], '#f2e6cc', { params: SEM }), F('ossoB', 'esfera', [x + 0.5, y, z], [0.2, 0.17, 0.17], '#f2e6cc', { params: SEM }),
  ...Array.from({ length: n }, (_, k) => F(`risco${k}`, 'caixa', [+(x - 0.34 + k * 0.075).toFixed(3), y + 0.055, z], [0.018, 0.02, 0.12], '#4a2e18', { params: SEM, aparece: t0 + k * passo })),
];
const PEDRA_MESA = (x, z) => F('mesa', 'esfera', [x, -0.35, z], [1.0, 0.8, 0.8], '#b3ab9c');
const SOL = (p = [9, 13, -26], s = 3.2) => F('sol', 'esfera', p, [s, s, s], '#ffe066', { params: { ...SEM, emissivo: true }, anim: { pulsa: 0.03 } });
const LUA = (p = [-7, 10, -24], s = 3) => F('lua', 'esfera', p, [s, s, s], '#fff6cc', { params: { ...SEM, emissivo: true }, anim: { pulsa: 0.03 } });

// =====================================================================
// 1. GANCHO — o curandeiro espia você de óculos
cena({
  inicio: 0, transicao: 'fade', ambiente: AMB('tarde'),
  objetos: [VILA(), voce([0.7, 0, 0.8], { expressao: 'feliz', gestos: [[0, TF(0), 'segura']], lado: -1 }, {}, 'oculos'), F('pedrao', 'esfera', [-1.5, -0.3, -0.3], [1.3, 1.2, 1.0], '#b3ab9c'),
    curandeiro([-1.6, 0, -1.0], { expressoes: [[0, 'desconfiado'], [1.0, 'surpreso']], emotes: [[0.8, TF(0), 'exclamacao']], lado: 1 }, { movimentos: [{ de: 0.2, ate: 1.0, para: [-0.9, -0.7] }] })],
  fluxos: [fumacaFogo(0, TF(0)), brilhoEm([0.7, 1.32, 0.95], 0.3, TF(0), 10)],
  camera: { tipo: 'travelling', de: { pos: [-0.8, 1.6, 7.0], olha: [-0.1, 1.1, 0.1] }, para: { pos: [-0.6, 1.5, 6.2], olha: [-0.1, 1.1, 0.1] } },
  textos: [{ texto: 'PARTE 2: ELE VIU TUDO', de: 0.05, ate: TF(1), estilo: 'titulo' }],
  efeitos: [soco(1.1, 1.8, 1.1)],
});
cena({
  inicio: T(1), ambiente: AMB('tarde'),
  objetos: [VILA(), curandeiro([0.2, 0, 1.2], { expressoes: [[T(1), 'convencido'], [W('bruxo', T(1)), 'furioso']], gestos: [[T(1), T(1) + 1.6, 'pensa'], [W('bruxo', T(1)) - 0.3, TF(1), 'aponta']], emotes: [[T(1) + 0.3, T(1) + 2, 'lampada'], [W('bruxo', T(1)), TF(1), 'raiva']], lado: 1 })],
  fluxos: [{ material: 'fumaca', origem: { ancora: 'cura', desloca: [0.4, 1.8, 0] }, taxa: 3, tamanho: 0.16, subida: 0.7, de: T(1), ate: TF(1) }, fagulhas(T(1), TF(1))],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.4, 5.4], olha: [0.2, 1.15, 1.2] }, para: { pos: [0.25, 1.35, 4.6], olha: [0.2, 1.15, 1.2] } },
  efeitos: [tremor(W('bruxo', T(1)), TF(1), 0.4)],
  elementos: [etq('BRUXO?', [0.5, 0.2], '#e63946', { de: W('bruxo', T(1)), ate: TF(1) })],
});
// 2. de manhã ele rouba os óculos enquanto você dorme
cena({
  inicio: T(2), transicao: 'flash', ambiente: AMB('dia', 'terra'),
  objetos: [CAVERNA(), voce([-0.5, 0, 0.6], { expressao: 'neutro', gestos: [[T(2), TF(2), 'cai']], emotes: [[T(2), TF(2), 'zzz']], lado: 1 }), F('pedrinha', 'esfera', [0.3, -0.05, 1.0], [0.5, 0.4, 0.45], '#a39b8c'),
    ...oculosObj('ocu', [[T(2), [0.3, 0.2, 1.05]], [T(2) + 1.7, [0.3, 0.2, 1.05]], [T(2) + 2.0, [0.65, 0.95, 1.2]], [TF(2), [1.75, 0.95, 1.5]]]),
    curandeiro([1.9, 0, 1.4], { anda: [[T(2), T(2) + 1.6], [T(2) + 2, TF(2)]], expressoes: [[T(2), 'desconfiado'], [T(2) + 1.8, 'rindo']], gestos: [[T(2) + 1.7, TF(2), 'segura']], item: 'nenhum', lado: -1 }, { movimentos: [{ de: T(2), ate: T(2) + 1.6, para: [0.95, 1.2] }, { de: T(2) + 2, ate: TF(2), para: [2.0, 1.3] }] })],
  fluxos: [{ material: 'fumaca', origem: [1.6, 1.2, -1.2], taxa: 3, tamanho: 0.4, subida: 0.8, de: T(2), ate: TF(2) }, poeiraPe('cura', T(2), TF(2))],
  camera: { tipo: 'travelling', de: { pos: [0.5, 1.5, 7.4], olha: [0.5, 0.8, 0.8] }, para: { pos: [0.7, 1.45, 6.8], olha: [0.7, 0.8, 0.9] } },
});
// 3. mostra para todo mundo — duas pedras transparentes que pegam o sol
cena({
  inicio: T(3), ambiente: AMB('dia'),
  objetos: [VILA(), SOL(), curandeiro([0.2, 0, 0.6], { expressao: 'gritando', gestos: [[T(3), TF(3), 'bracos_cima']], item: 'nenhum', lado: 1 }), ...oculosObj('ocu', [0.2, 2.05, 0.75], { anim: { oscila: { eixo: 'y', amp: 0.04, freq: 1.4 } } }),
    ...roda(4, [0.2, 0.6], 2.0, 140, 220, { expressao: 'surpreso' })],
  fluxos: [brilhoEm([0.2, 2.05, 0.8], T(3), TF(3), 16), { material: 'luz', caminho: [[3.2, 6, -6], [0.2, 2.1, 0.8]], velocidade: 4, taxa: 10, tamanho: 0.045, de: T(3), ate: TF(3) }],
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.4, 6.8], olha: [0.2, 1.4, 0.4] }, para: { pos: [0.3, 1.5, 6.0], olha: [0.2, 1.5, 0.4] } },
});
// 4. ninguém nunca viu nada parecido
cena({
  inicio: T(4), ambiente: AMB('dia'),
  objetos: [VILA(), chefe([0.4, 0, 1.0], { expressao: 'surpreso', emotes: [[T(4) + 0.2, TF(4), 'exclamacao']], lado: -1 }), homem(1, [-0.8, 0, 0.5], { expressao: 'olhos_estrela', emotes: [[T(4), TF(4), 'interrogacao']], lado: 1 }), crianca(0, [1.25, 0, 0.6], { expressao: 'surpreso', gestos: [[T(4), TF(4), 'pula']], lado: -1 })],
  fluxos: [fumacaFogo(T(4), TF(4)), brilhoEm([0.3, 2.2, 1.0], T(4), TF(4), 6)],
  camera: { tipo: 'fixa', pos: [0.3, 1.5, 6.4], olha: [0.3, 1.2, 0.8] },
  efeitos: [soco(T(4), T(4) + 0.5, 1.08)],
});
// 5. a tribo te encara — e você NÃO abaixa a cabeça
cena({
  inicio: T(5), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), voce([0, 0, 2.2], { expressoes: [[T(5), 'surpreso'], [T(5) + 0.6, 'bravo']], gestos: [[T(5) + 0.5, TF(5), 'maos_cintura']], lado: 1 }),
    ...roda(5, [0, 2.2], 3.0, 150, 210, { expressao: 'desconfiado' }), curandeiro([-0.8, 0, -1.0], { expressao: 'convencido', item: 'nenhum', lado: 1 })],
  fluxos: [fumacaFogo(T(5), TF(5)), poeiraPe('voce', T(5) + 0.4, TF(5))],
  camera: { tipo: 'travelling', de: { pos: [0.2, 1.6, 7.8], olha: [0, 1.0, -0.4] }, para: { pos: [0.2, 1.5, 7.0], olha: [0, 1.0, -0.4] } },
});
// 6. pouco tempo para provar que não é perigoso — você dá um passo à frente e acalma a tribo
cena({
  inicio: T(6), ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.6, 0, 1.6], { anda: [[T(6), T(6) + 0.8]], expressoes: [[T(6), 'convencido'], [T(6) + 1.4, 'feliz']], gestos: [[T(6) + 0.8, T(6) + 2, 'acena'], [T(6) + 2, TF(6), 'maos_cintura']], emotes: [[T(6) + 1.6, TF(6), 'lampada']], lado: 1 }, { movimentos: [{ de: T(6), ate: T(6) + 0.8, para: [0, 1.4] }] }),
    homem(0, [1.3, 0, 0.6], { expressoes: [[T(6), 'bravo'], [T(6) + 1.8, 'desconfiado']], item: 'tocha', lado: -1 }, { movimentos: [{ de: T(6) + 1, ate: T(6) + 1.8, para: [1.6, 0.2] }] }),
    homem(2, [-1.4, 0, -0.2], { expressao: 'desconfiado', lado: 1 })],
  fluxos: [fumacaFogo(T(6), TF(6)), poeiraPe('voce', T(6), T(6) + 0.8)],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.5, 7.6], olha: [0.1, 1.1, 0.6] }, para: { pos: [0.2, 1.45, 7.0], olha: [0.1, 1.1, 0.6] } },
  textos: [{ texto: 'PROVE QUE NÃO É PERIGOSO', de: T(6) + 0.3, ate: TF(6), estilo: 'destaque' }],
  elementos: [ico('relogio', T(6) + 0.6, TF(6), [0.8, 0.31], 0.14)],
});
// 7. problema maior chegando — nuvens, neve, mamutes indo embora
cena({
  inicio: T(7), transicao: 'flash', ambiente: AMB('nublado'),
  objetos: [VILA(), voce([0.6, 0, 2.0], { expressoes: [[T(7), 'desconfiado'], [T(7) + 1, 'surpreso']], gestos: [[T(7) + 0.4, TF(7), 'aponta']], lado: -1 }),
    { id: 'mam', asset: 'mamute', pos: [2, 0, -5.5], giro: -90, params: { anda: [[T(7), TF(8)]] }, movimentos: [{ de: T(7), ate: TF(8), para: [-14, -6.5] }] },
    { id: 'mam2', asset: 'mamute', pos: [4.6, 0, -6.2], giro: -90, variante: 'filhote', params: { anda: [[T(7), TF(8)]] }, movimentos: [{ de: T(7), ate: TF(8), para: [-11.4, -7.2] }] }],
  fluxos: [neveCai(T(7), TF(7), [0, 0], 18), fumacaFogo(T(7), TF(7))],
  camera: { tipo: 'travelling', de: { pos: [1.4, 2.0, 8.6], olha: [-0.6, 1.5, -4] }, para: { pos: [0.8, 2.2, 8.4], olha: [-1.6, 1.6, -4.5] } },
});
// 8. 40 mil anos: a última era do gelo
cena({
  inicio: T(8), ambiente: AMB('nublado'),
  objetos: [VILA(), { id: 'mam', asset: 'mamute', pos: [-3, 0, -5.8], giro: -90, params: { anda: [[T(8), TF(8)]] }, movimentos: [{ de: T(8), ate: TF(8), para: [-9, -6.2] }] }, { id: 'mam2', asset: 'mamute', variante: 'filhote', pos: [-0.6, 0, -6.4], giro: -90, params: { anda: [[T(8), TF(8)]] }, movimentos: [{ de: T(8), ate: TF(8), para: [-6.6, -6.8] }] }],
  fluxos: [neveCai(T(8), TF(8), [0, -4], 40), fumacaFogo(T(8), TF(8))],
  camera: { tipo: 'travelling', de: { pos: [1, 5.5, 15], olha: [-3, 2, -6] }, para: { pos: [0, 6.5, 13.5], olha: [-4, 2.4, -7] } },
  elementos: [etq('40 MIL ANOS ATRÁS: ERA DO GELO', [0.5, 0.2], '#4cc9f0'), img('floco', T(8) + 0.4, TF(8), [0.8, 0.31], 0.15)],
});
// 9. o inverno vem, a comida vai acabar — você olha o último pedaço de carne
cena({
  inicio: T(9), ambiente: AMB('nublado'),
  objetos: [VILA(), voce([-0.6, 0, 1.4], { expressoes: [[T(9), 'desconfiado'], [T(10), 'medo']], gestos: [[T(9), TF(10), 'treme']], emotes: [[T(10), TF(10), 'suor']], lado: 1 }),
    homem(1, [1.0, 0, 1.0], { expressao: 'triste', gestos: [[T(9), TF(10), 'segura']], lado: -1 }), F('osso1', 'cilindro', [0.3, 0.05, 1.8], [0.06, 0.5, 0.06], '#f2e6cc', { params: SEM, anim: { giro: [[0, 90], [999, 90]], eixo: 'z' } }),
    F('carninha', 'esfera', [0.35, 0.95, 1.2], [0.18, 0.12, 0.14], '#b03a2e', { params: SEM, some: T(10) + 0.6 })],
  fluxos: [neveCai(T(9), TF(10), [0, 1], 34)],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.4, 6.0], olha: [0.2, 1.0, 1.2] }, para: { pos: [0.25, 1.3, 5.4], olha: [0.2, 1.0, 1.2] } },
  efeitos: [pb(T(10), TF(10) + 0.1)],
});
// 10. ideia 1: guardar carne — você corta em tiras
cena({
  inicio: T(11), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), PEDRA_MESA(0.2, 1.3), voce([-0.8, 0, 1.0], { expressao: 'olhos_estrela', gestos: [[T(11) + 0.3, TF(11), 'martela']], emotes: [[T(11), T(11) + 1.2, 'lampada']], lado: 1 }),
    F('pedaco', 'caixa', [0.2, 0.42, 1.3], [0.55, 0.18, 0.35], '#b03a2e'),
    ...[0, 1, 2].map((k) => F(`tirinha${k}`, 'caixa', [0.5 + k * 0.07, 0.43, 1.35], [0.05, 0.03, 0.34], '#c0392b', { aparece: T(11) + 0.8 + k * 0.4 }))],
  fluxos: [{ material: 'fagulha', origem: [0.15, 0.4, 1.3], destino: [0.15, 0.8, 1.5], taxa: 10, tamanho: 0.04, de: T(11) + 0.3, ate: TF(11) }],
  camera: { tipo: 'fixa', pos: [0.1, 1.5, 5.8], olha: [-0.1, 0.8, 1.1] },
  elementos: [etq('IDEIA 1: GUARDAR CARNE', [0.5, 0.2], '#e76f51')],
});
// 11. tiras finas penduradas em cima da fumaça
cena({
  inicio: T(12), ambiente: AMB('dia'),
  objetos: [VILA({ fogueira: null }), ...secador(0.4, 0.6, T(12) + 0.3), voce([-0.9, 0, 1.4], { expressao: 'feliz', gestos: [[T(12), TF(12), 'bracos_cima']], lado: 1 }, { movimentos: [{ de: T(12) + 0.3, ate: TF(12), para: [-0.6, 1.5] }] }),
    crianca(0, [1.3, 0, 1.2], { expressao: 'surpreso', emotes: [[T(12) + 1, TF(12), 'interrogacao']], lado: -1 })],
  fluxos: [fumacaSecador(0.4, 0.6, T(12), TF(12))],
  camera: { tipo: 'travelling', de: { pos: [0.2, 1.6, 8.0], olha: [0.2, 1.1, 0.6] }, para: { pos: [0.25, 1.5, 7.3], olha: [0.2, 1.1, 0.6] } },
});
// 12. a fumaça e o calor secam a carne (as tiras escurecem)
cena({
  inicio: T(13), ambiente: AMB('dia'),
  objetos: [VILA({ fogueira: null }), ...secador(0.4, 0.6, null, T(13) + 0.6)],
  fluxos: [fumacaSecador(0.4, 0.6, T(13), TF(13), 7), { material: 'vapor', origem: [0.4, 1.3, 0.65], taxa: 8, tamanho: 0.1, subida: 0.8, dispersao: 0.6, de: T(13), ate: TF(13) }],
  perto: true,
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.3, 4.2], olha: [0.4, 1.2, 0.6] }, para: { pos: [0.4, 1.35, 3.7], olha: [0.4, 1.25, 0.6] } },
});
// 13. carne seca estraga muito mais devagar — você guarda as tiras na cabana
cena({
  inicio: T(14), ambiente: AMB('dia'),
  objetos: [VILA({ fogueira: null }), { id: 'cab', asset: 'cabana_pele', pos: [2.4, 0, -1.6] }, ...secador(-1.2, 0.8).filter((o) => !o.id.startsWith('tira')),
    ...Array.from({ length: 4 }, (_, k) => F(`seca${k}`, 'caixa', [-1.6 + k * 0.25, 1.36, 0.8], [0.08, 0.48, 0.025], '#5a2416', { params: SEM, some: T(14) + 0.3 + k * 0.1 })),
    voce([-0.6, 0, 1.4], { anda: [[T(14) + 0.3, TF(14)]], expressao: 'convencido', gestos: [[T(14), TF(14), 'segura']], lado: 1 }, { movimentos: [{ de: T(14) + 0.3, ate: TF(14), para: [1.4, 0.2] }] }),
    F('feixe', 'caixa', [-0.3, 0.95, 1.55], [0.3, 0.32, 0.06], '#5a2416', { params: SEM, anim: { pos: [[T(14), [-0.3, 0.95, 1.55]], [T(14) + 0.3, [-0.3, 0.95, 1.55]], [TF(14), [1.7, 0.95, 0.35]]] } })],
  fluxos: [fumacaSecador(-1.2, 0.8, T(14), TF(14), 3), poeiraPe('voce', T(14) + 0.3, TF(14))],
  camera: { tipo: 'travelling', de: { pos: [-0.4, 1.6, 7.2], olha: [0, 1.0, 0.6] }, para: { pos: [0.8, 1.6, 6.8], olha: [1.0, 1.0, 0.2] } },
  elementos: [img('carneseca', T(14) + 0.2, TF(14), [0.22, 0.3], 0.16), ico('v', T(14) + 1, TF(14), [0.8, 0.31], 0.14)],
});
// 14. a tribo prova... e gosta
cena({
  inicio: T(15), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), chefe([0.4, 0, 1.0], { fala: [[T(15), TF(15)]], expressoes: [[T(15), 'desconfiado'], [T(16), 'olhos_estrela']], gestos: [[T(15), T(16), 'segura'], [T(16), TF(16) + 0.4, 'bracos_cima']], emotes: [[T(16), TF(16) + 0.4, 'coracao']], lado: -1 }),
    F('tiraChefe', 'caixa', [0.75, 1.05, 1.2], [0.07, 0.34, 0.03], '#5a2416', { params: SEM, some: T(16) }),
    homem(1, [-0.9, 0, 0.5], { fala: [[T(15), TF(16)]], expressoes: [[T(15), 'neutro'], [T(16), 'rindo']], gestos: [[T(15), TF(16), 'segura']], lado: 1 }), voce([1.4, 0, -0.6], { expressao: 'convencido', emotes: [[T(16), TF(16) + 0.4, 'brilho']], lado: -1 })],
  fluxos: [fumacaFogo(T(15), TF(16)), { material: 'luz', origem: { ancora: 'chefe', desloca: [0, 2.0, 0] }, taxa: 10, tamanho: 0.04, subida: 0.6, de: T(16), ate: TF(16) + 0.4 }],
  camera: { tipo: 'travelling', de: { pos: [0.6, 1.5, 6.4], olha: [0.4, 1.3, 0.6] }, para: { pos: [0.5, 1.5, 5.6], olha: [0.4, 1.35, 0.6] } },
  efeitos: [soco(T(16), TF(16) + 0.3, 1.1)],
});

// =============== IDEIA 2: PROPULSOR ===============
// 15. só guardar não basta — caçadores voltam sem nada
cena({
  inicio: T(17), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), ...[0, 1, 2].map((i) => homem(i, [-1.0 + i * 0.9, 0, -6 - (i % 2) * 0.6], { anda: [[T(17), TF(18)]], expressao: 'triste', emotes: [[T(18), TF(18), 'lagrima']], item: i === 1 ? 'tocha' : 'nenhum', lado: 1 }, { movimentos: [{ de: T(17), ate: TF(18), para: [-0.9 + i * 0.8, -0.2 - (i % 2) * 0.5] }] })),
    voce([1.0, 0, 2.0], { expressao: 'desconfiado', gestos: [[T(18), TF(18), 'pensa']], emotes: [[T(18), TF(18), 'interrogacao']], lado: -1 })],
  fluxos: [poeiraPe('h0', T(17), TF(18)), poeiraPe('h2', T(17), TF(18)), fumacaFogo(T(17), TF(18))],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.7, 8.2], olha: [0, 1.0, -1.5] }, para: { pos: [0.2, 1.6, 7.6], olha: [0, 1.0, -0.8] } },
  elementos: [ico('x', T(17) + 0.4, TF(18), [0.8, 0.31], 0.14), img('carne', T(17) + 0.4, TF(18), [0.2, 0.31], 0.14)],
});
// 16. ideia 2: um propulsor de lança
cena({
  inicio: T(19), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.5, 0, 1.2], { expressao: 'olhos_estrela', gestos: [[T(19), TF(19), 'segura']], emotes: [[T(19), T(19) + 1.5, 'lampada']], lado: 1 }),
    ...propulsor('prop', [0.0, 0.95, 1.45], { aparece: T(19) + 0.6 })],
  fluxos: [brilhoEm([0.0, 0.95, 1.5], T(19) + 0.6, TF(19), 10), fumacaFogo(T(19), TF(19))],
  camera: { tipo: 'travelling', de: { pos: [0.2, 1.3, 5.2], olha: [-0.2, 1.0, 1.2] }, para: { pos: [0.1, 1.25, 4.6], olha: [-0.2, 1.0, 1.2] } },
  elementos: [etq('IDEIA 2: PROPULSOR', [0.5, 0.2], '#c8743a'), img('propulsor', T(19) + 0.6, TF(19), [0.8, 0.31], 0.16)],
});
// 17. um pau com um gancho na ponta (close na pedra)
cena({
  inicio: T(20), ambiente: AMB('dia'),
  objetos: [VILA(), PEDRA_MESA(0, 1.6), ...propulsor('prop', [0, 0.5, 1.6]).map((o, k) => (k === 1 ? { ...o, aparece: W('gancho', T(20)) - 0.1 } : o)), voce([-0.65, 0, 0.9], { expressao: 'feliz', gestos: [[T(20), TF(20), 'aponta']], lado: 1 })],
  fluxos: [brilhoEm([0.34, 0.56, 1.6], W('gancho', T(20)), TF(20), 12)],
  perto: true,
  camera: { tipo: 'travelling', de: { pos: [-0.1, 1.3, 5.4], olha: [-0.1, 0.6, 1.3] }, para: { pos: [0.0, 1.15, 4.8], olha: [0.0, 0.55, 1.4] } },
});
// 18. funciona como um braço mais comprido
cena({
  inicio: T(21), ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.4, 0, 1.4], { expressao: 'convencido', gestos: [[T(21), TF(21), 'bracos_cima']], lado: 1 }),
    ...propulsor('prop', [0.15, 2.05, 1.55]).map((o) => ({ ...o, anim: { ...o.anim, oscila: { eixo: 'y', amp: 0.05, freq: 1 } } })),
    lanca('lanc', [[T(21), [0.3, 2.25, 1.5], -80], [TF(21), [0.3, 2.25, 1.5], -80]])],
  fluxos: [{ material: 'ar', caminho: [[-0.4, 1.6, 1.5], [0.2, 2.4, 1.5], [1.2, 2.6, 1.5]], velocidade: 2, taxa: 12, tamanho: 0.07, de: T(21), ate: TF(21) }],
  camera: { tipo: 'fixa', pos: [0.2, 1.7, 6.6], olha: [0.1, 1.5, 1.2] },
  elementos: [etq('BRAÇO MAIS COMPRIDO', [0.5, 0.2], '#c8743a')],
});
// 19. mais rápido e mais longe — mão (cai perto) x propulsor (vai longe)
{
  const t0 = T(22), t1 = TF(22);
  cena({
    inicio: t0, transicao: 'flash', ambiente: AMB('dia'),
    objetos: [VILA(), homem(0, [-4.4, 0, 1.3], { expressoes: [[t0, 'convencido'], [t0 + 1.4, 'surpreso']], gestos: [[t0, t0 + 0.6, 'bracos_cima']], lado: 1 }),
      voce([-4.4, 0, 0.0], { expressoes: [[t0, 'convencido'], [t0 + 2, 'olhos_estrela']], gestos: [[t0 + 0.9, t0 + 1.6, 'bracos_cima']], emotes: [[t0 + 2, t1, 'estrelas']], lado: 1 }),
      lanca('lancaMao', [[t0, [-4.1, 1.5, 1.4], -60], [t0 + 0.5, [-2.8, 2.3, 1.4], -80], [t0 + 1.0, [-1.4, 1.6, 1.4], -110], [t0 + 1.3, [-0.8, 0.55, 1.4], -130], [t1, [-0.8, 0.55, 1.4], -130]]),
      lanca('lancaProp', [[t0, [-4.0, 1.9, 0.1], -60], [t0 + 0.9, [-3.8, 2.0, 0.1], -60], [t0 + 1.4, [-0.5, 3.8, 0.1], -80], [t0 + 1.9, [3.0, 3.2, 0.1], -105], [t0 + 2.4, [5.6, 0.6, 0.1], -130], [t1, [5.6, 0.6, 0.1], -130]])],
    fluxos: [{ material: 'poeira', origem: [-0.8, 0.1, 1.4], taxa: 14, tamanho: 0.22, subida: 0.3, de: t0 + 1.3, ate: t0 + 1.8 }, { material: 'poeira', origem: [5.6, 0.1, 0.1], taxa: 16, tamanho: 0.28, subida: 0.4, de: t0 + 2.4, ate: t0 + 2.9 },
      { material: 'ar', origem: { ancora: 'lancaProp', desloca: [0, 0, 0] }, taxa: 18, tamanho: 0.06, de: t0 + 1, ate: t0 + 2.4 }],
    camera: { tipo: 'fixa', pos: [-10.4, 2.7, 0.8], olha: [2.0, 0.9, 0.5] },
    elementos: [ico('x', t0 + 1.3, t1, [0.3, 0.4], 0.13), ico('v', t0 + 2.4, t1, [0.72, 0.4], 0.13)],
  });
}
// 20. a lança chega até o mamute — caçada boa
cena({
  inicio: T(23), ambiente: AMB('dia'),
  objetos: [VILA(), { id: 'mam', asset: 'mamute', pos: [4, 0, -3], giro: 90, params: { anda: [[T(23) + 1, T(23) + 2.8]] }, movimentos: [{ de: T(23) + 1, ate: T(23) + 2.8, para: [8, -3] }] },
    lanca('lancaProp', [[T(23), [-3, 3.2, -1.4], -90], [T(23) + 0.9, [2.2, 1.0, -2.4], -120], [T(23) + 2.8, [2.2, 1.0, -2.4], -120]]),
    ...[0, 2].map((i) => homem(i, [0.6 + i * 0.45, 0, 3.0 + i * 0.15], { expressao: 'rindo', gestos: [[T(23) + 1, T(23) + 2.8, 'bracos_cima']], lado: 1 }))],
  fluxos: [{ material: 'poeira', origem: [2.2, 0.1, -2.4], taxa: 16, tamanho: 0.3, subida: 0.4, de: T(23) + 0.9, ate: T(23) + 1.5 }, poeiraPe('mam', T(23) + 1, T(23) + 2.8)],
  camera: { tipo: 'travelling', de: { pos: [1.2, 2.2, 11.2], olha: [2.2, 1.3, -2] }, para: { pos: [1.4, 2.2, 10.6], olha: [2.6, 1.3, -2] } },
});
// 21. os propulsores mais antigos: ~20 mil anos (o achado flutua na caverna)
cena({
  inicio: T(23) + 2.8, ambiente: AMB('dia', 'terra'),
  objetos: [CAVERNA(), ...propulsor('prop', [0.1, 1.05, 0.6]).map((o) => ({ ...o, anim: { ...o.anim, oscila: { eixo: 'y', amp: 0.04, freq: 0.7 } } }))],
  fluxos: [brilhoEm([0.1, 1.1, 0.65], T(23) + 2.8, TF(23), 10), { material: 'poeira', origem: [0.1, 1.0, 0.6], taxa: 2, tamanho: 0.03, subida: 0.2, de: T(23) + 2.8, ate: TF(23) }],
  perto: true,
  camera: { tipo: 'travelling', de: { pos: [0.15, 1.2, 2.7], olha: [0.15, 1.0, 0.6] }, para: { pos: [0.15, 1.15, 2.3], olha: [0.15, 1.0, 0.6] } },
  elementos: [etq('MAIS ANTIGOS ACHADOS: ~20 MIL ANOS', [0.5, 0.2], '#e9c46a')],
});
// 22. você chegou vinte mil anos adiantado
cena({
  inicio: T(24), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), voce([0, 0, 1.4], { expressao: 'olhos_estrela', gestos: [[T(24), TF(24), 'bracos_cima']], emotes: [[T(24), TF(24), 'estrelas']], lado: 1 }),
    ...[0, 1, 2].map((i) => homem(i, [-1.3 + i * 1.3, 0, -0.4 - (i % 2) * 0.6], { expressao: 'rindo', gestos: [[T(24), TF(24), i === 1 ? 'pula' : 'bracos_cima']], lado: i < 1 ? 1 : -1 }))],
  fluxos: [{ material: 'fagulha', origem: [0, 2.2, 1.4], destino: [0, 3.2, 1.4], taxa: 18, tamanho: 0.06, dispersao: 0.6, de: T(24), ate: TF(24) }, fumacaFogo(T(24), TF(24))],
  camera: { tipo: 'travelling', de: { pos: [0.2, 1.4, 6.8], olha: [0, 1.2, 0.8] }, para: { pos: [0.2, 1.5, 6.0], olha: [0, 1.25, 0.8] } },
  textos: [{ texto: '20 MIL ANOS ADIANTADO', de: T(24) + 0.3, ate: TF(24), estilo: 'destaque' }],
  efeitos: [soco(T(24) + 0.2, TF(24), 1.08)],
});

// =============== IDEIA 3: CONTAR AS LUAS ===============
// 23. ideia 3: contar as luas
cena({
  inicio: T(25), transicao: 'flash', ambiente: AMB('tarde'),
  objetos: [VILA(), LUA([-2, 12, -9], 2.6), voce([0.4, 0, 3.0], { expressao: 'olhos_estrela', gestos: [[T(25), TF(25), 'aponta']], emotes: [[T(25), T(25) + 1.2, 'lampada']], lado: -1 })],
  fluxos: [fumacaFogo(T(25), TF(25)), brilhoEm([-2, 12, -8], T(25), TF(25), 4)],
  camera: { tipo: 'travelling', de: { pos: [1.3, 1.0, 9.8], olha: [-0.4, 4.3, -6] }, para: { pos: [1.2, 1.0, 9.4], olha: [-0.5, 4.5, -6] } },
  elementos: [etq('IDEIA 3: CONTAR AS LUAS', [0.5, 0.2], '#9b5de5')],
});
// 24. uma lua cheia a cada 29,5 dias
cena({
  inicio: T(26), ambiente: AMB('tarde'),
  objetos: [VILA(), LUA([-2, 12, -9], 2.6), F('nuvemL', 'esfera', [-4.2, 10.6, -8.6], [2.6, 0.7, 0.9], '#f4f0ff', { params: SEM, anim: { pos: [[T(26), [-4.6, 10.6, -8.6]], [TF(26), [-0.2, 10.6, -8.6]]] } })],
  fluxos: [brilhoEm([-2, 12, -8], T(26), TF(26), 8), neveCai(T(26), TF(26), [-1, -2], 10)],
  camera: { tipo: 'travelling', de: { pos: [0.8, 1.6, 8.4], olha: [-1.5, 7.6, -8] }, para: { pos: [0.6, 2.4, 7.6], olha: [-1.6, 8.2, -8] } },
  elementos: [etq('LUA CHEIA A CADA 29,5 DIAS', [0.5, 0.2], '#9b5de5')],
});
// 25. risquinhos num osso
cena({
  inicio: T(27), ambiente: AMB('tarde', 'terra'),
  objetos: [CAVERNA(), PEDRA_MESA(0.1, 1.0), ...osso(0.1, 0.52, 1.0, T(27) + 0.2, 10, 0.22), voce([-0.55, 0, 0.2], { expressao: 'convencido', gestos: [[T(27), T(27) + 2.4, 'martela']], lado: 1 })],
  fluxos: [{ material: 'poeira', origem: { ancora: 'osso', desloca: [0, 0.08, 0] }, taxa: 6, tamanho: 0.05, subida: 0.2, de: T(27) + 0.2, ate: T(27) + 2.4 }],
  perto: true,
  camera: { tipo: 'travelling', de: { pos: [0.0, 1.6, 4.4], olha: [0.0, 0.6, 0.8] }, para: { pos: [0.05, 1.45, 3.8], olha: [0.05, 0.6, 0.8] } },
});
cena({
  inicio: T(27) + 2.4, ambiente: AMB('nublado'),
  objetos: [VILA(), chefe([0.2, 0, 1.2], { expressoes: [[T(27) + 2.4, 'surpreso'], [T(27) + 3.2, 'feliz']], gestos: [[T(27) + 2.4, TF(27), 'segura']], emotes: [[T(27) + 3, TF(27), 'lampada']], lado: -1 }),
    voce([-1.4, 0, 0.8], { expressao: 'feliz', gestos: [[T(27) + 2.4, TF(27), 'aponta']], lado: 1 }), F('ossoMao', 'cilindro', [0.6, 1.02, 1.4], [0.06, 0.5, 0.06], '#f2e6cc', { params: SEM, anim: { giro: [[0, 70], [999, 70]], eixo: 'z' } })],
  fluxos: [neveCai(T(27) + 2.4, TF(27), [0, 1], 30), fumacaFogo(T(27) + 2.4, TF(27))],
  camera: { tipo: 'fixa', pos: [-0.4, 1.5, 6.4], olha: [-0.4, 1.2, 1.0] },
  elementos: [seq(T(27) + 2.5, TF(27) + 0.3, [{ img: 'osso', palavra: 'osso' }, { img: 'floco', palavra: 'frio', sinal: '→' }])],
});

// =============== O DESAFIO ===============
// 26. tudo dando certo
cena({
  inicio: T(28), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), ...secador(-1.9, 0.0).filter((o) => !o.id.startsWith('tira')), ...Array.from({ length: 6 }, (_, k) => F(`seca${k}`, 'caixa', [-2.52 + k * 0.25, 1.36, 0.0], [0.08, 0.48, 0.025], '#5a2416', { params: SEM })),
    voce([0.2, 0, 1.2], { expressao: 'feliz', gestos: [[T(28), TF(28), 'maos_cintura']], emotes: [[T(28), TF(28), 'brilho']], lado: 1 }), crianca(0, [0.95, 0, 1.5], { expressao: 'rindo', gestos: [[T(28), TF(28), 'pula']] })],
  fluxos: [fumacaSecador(-1.9, 0.0, T(28), TF(28), 4), fumacaFogo(T(28), TF(28))],
  camera: { tipo: 'fixa', pos: [-0.4, 1.5, 7.2], olha: [-0.4, 1.1, 0.8] },
});
// 27. até o curandeiro te desafiar na frente de todos
cena({
  inicio: T(29), ambiente: AMB('tarde'),
  objetos: [VILA(), curandeiro([-0.9, 0, 1.0], { anda: [[T(29), T(29) + 0.8]], expressao: 'furioso', gestos: [[T(29) + 0.8, TF(29), 'aponta']], emotes: [[T(29) + 0.8, TF(29), 'raiva']], lado: 1 }, { movimentos: [{ de: T(29), ate: T(29) + 0.8, para: [-0.6, 1.0] }] }),
    voce([0.9, 0, 1.0], { expressoes: [[T(29), 'surpreso'], [T(29) + 1.4, 'bravo']], gestos: [[T(29) + 1.4, TF(29), 'maos_cintura']], lado: -1 }),
    ...roda(5, [0, 1.0], 3.2, 140, 220, { expressao: 'surpreso' })],
  fluxos: [fumacaFogo(T(29), TF(29)), { material: 'fumaca', origem: { ancora: 'cura', desloca: [0.4, 1.8, 0] }, taxa: 3, tamanho: 0.16, subida: 0.7, de: T(29), ate: TF(29) }],
  camera: { tipo: 'travelling', de: { pos: [0, 1.6, 7.6], olha: [0, 1.1, 0.6] }, para: { pos: [0, 1.5, 6.6], olha: [0, 1.1, 0.8] } },
  efeitos: [tremor(T(29) + 0.8, T(29) + 1.4, 0.4)],
  elementos: [etq('O DESAFIO', [0.5, 0.2], '#e63946')],
});
// 28. se você é bruxo, faz fogo sem fogo! — joga a palha no chão
cena({
  inicio: T(30), ambiente: AMB('tarde'),
  objetos: [VILA(), curandeiro([-0.4, 0, 1.0], { expressao: 'gritando', fala: [[T(30), TF(30)]], gestos: [[T(30), T(30) + 1.2, 'bracos_cima'], [T(30) + 1.2, TF(30), 'aponta']], lado: 1 }),
    ...palha('palha', 0.6, 1.6).map((o) => ({ ...o, aparece: T(30) + 1.0 }))],
  fluxos: [{ material: 'poeira', origem: [0.6, 0.15, 1.6], taxa: 14, tamanho: 0.2, subida: 0.3, de: T(30) + 1.0, ate: T(30) + 1.6 }, { material: 'fumaca', origem: { ancora: 'cura', desloca: [0.4, 1.8, 0] }, taxa: 3, tamanho: 0.16, subida: 0.7, de: T(30), ate: TF(30) }],
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.3, 5.8], olha: [0.1, 1.0, 1.2] }, para: { pos: [0.3, 1.3, 5.2], olha: [0.1, 1.0, 1.2] } },
  textos: [{ texto: '"FAZ FOGO SEM FOGO!"', de: T(30) + 0.2, ate: TF(30), estilo: 'destaque' }],
  elementos: [img('palha', T(30) + 1.1, TF(30), [0.8, 0.31], 0.15)],
});
// 29. você pega os seus óculos de volta (toma da mão dele, firme)
cena({
  inicio: T(31), transicao: 'flash', ambiente: AMB('tarde'),
  objetos: [VILA(), curandeiro([-0.8, 0, 1.0], { expressoes: [[T(31), 'convencido'], [T(31) + 0.9, 'surpreso']], gestos: [[T(31), T(31) + 0.9, 'segura']], item: 'nenhum', lado: 1 }),
    voce([1.1, 0, 1.0], { anda: [[T(31), T(31) + 0.7]], expressoes: [[T(31), 'bravo'], [T(31) + 1, 'convencido']], gestos: [[T(31) + 0.7, TF(31), 'segura']], lado: -1 }, { movimentos: [{ de: T(31), ate: T(31) + 0.7, para: [0.5, 1.0] }] }),
    ...oculosObj('ocu', [[T(31), [-0.45, 0.95, 1.25]], [T(31) + 0.8, [-0.45, 0.95, 1.25]], [T(31) + 1.1, [0.15, 1.0, 1.3]], [TF(31), [0.15, 1.0, 1.3]]])],
  fluxos: [poeiraPe('voce', T(31), T(31) + 0.7), brilhoEm([0.15, 1.0, 1.35], T(31) + 1.1, TF(31), 10)],
  camera: { tipo: 'fixa', pos: [0.2, 1.4, 5.6], olha: [-0.1, 1.05, 1.0] },
  efeitos: [soco(T(31) + 0.8, T(31) + 1.4, 1.08)],
});
// 30. já viu em filme: sol + lente = fogo
cena({
  inicio: T(32), ambiente: AMB('dia'),
  objetos: [VILA(), SOL([6, 12, -20], 3), voce([-0.5, 0, 1.0], { expressao: 'convencido', gestos: [[T(32), TF(32), 'segura']], lado: 1 }), ...oculosObj('ocu', [0.1, 0.75, 1.35]), ...palha('palha', 0.3, 1.6)],
  fluxos: raiosJuntam([0.1, 0.75, 1.35], [0.25, 0.15, 1.6], T(32) + 0.6, TF(32), 0.4),
  camera: { tipo: 'travelling', de: { pos: [0.5, 1.4, 5.2], olha: [0.0, 0.8, 1.2] }, para: { pos: [0.4, 1.2, 4.4], olha: [0.0, 0.6, 1.3] } },
  elementos: [seq(T(32) + 0.4, TF(32) + 0.1, [{ img: 'sol', palavra: 'sol' }, { img: 'oculos', palavra: 'lente', sinal: '+' }, { img: 'fogo', palavra: 'fogo', sinal: '=', destaque: true }])],
});
// 31. nada acontece. nem fumacinha.
cena({
  inicio: T(33), ambiente: AMB('dia'),
  objetos: [VILA(), ...oculosObj('ocu', [0.0, 0.75, 1.4], { anim: { oscila: { eixo: 'y', amp: 0.02, freq: 1.5 } } }), ...palha('palha', 0.1, 1.6),
    voce([-0.55, 0, 1.0], { expressoes: [[T(33), 'surpreso'], [T(34), 'medo']], gestos: [[T(33), TF(34), 'segura']], emotes: [[T(34), TF(34), 'suor']], lado: 1 })],
  fluxos: raiosEspalham([0.0, 0.75, 1.4], T(33), TF(34)),
  perto: true,
  camera: { tipo: 'travelling', de: { pos: [-0.1, 1.3, 4.8], olha: [-0.15, 0.6, 1.3] }, para: { pos: [-0.1, 1.2, 4.3], olha: [-0.15, 0.6, 1.3] } },
  elementos: [ico('x', T(33) + 0.3, TF(34), [0.78, 0.31], 0.15)],
  efeitos: [pb(T(34), TF(34) + 0.1, 1.06)],
});
// 32. o motivo: lente de miopia espalha a luz (em vez de juntar)
{
  const tA = T(35), tB = W('juntar', T(35)) - 1.4;
  cena({
    inicio: tA, transicao: 'flash', ambiente: AMB('dia'),
    objetos: [VILA(), ...oculosObj('ocu', [0, 1.6, 1.0]).map((o) => ({ ...o, params: { ...o.params, tamanho: [0.7, 0.7, 0.12] }, pos: [o.pos[0] * 6, 1.6, 1.0] })), voce([-1.1, 0, 0.2], { expressao: 'desconfiado', gestos: [[tA, tB, 'pensa']], lado: 1 })],
    fluxos: [...raiosEspalham([-0.45, 1.6, 1.0], tA + 0.3, tB), ...raiosEspalham([0.45, 1.6, 1.0], tA + 0.3, tB)],
    camera: { tipo: 'fixa', pos: [0, 1.6, 6.6], olha: [-0.2, 1.3, 1.0] },
    elementos: [etq('ÓCULOS DE MIOPIA: ESPALHA A LUZ', [0.5, 0.2], '#4cc9f0')],
  });
  cena({
    inicio: tB, ambiente: AMB('dia'),
    objetos: [VILA(), lenteGelo('lupa', [0, 1.7, 1.0], 0.9), ...palha('palha', 0, 0.9, 0.8)],
    fluxos: raiosJuntam([0, 1.7, 1.0], [0, 0.2, 1.0], tB, TF(35), 0.7),
    camera: { tipo: 'fixa', pos: [0.4, 1.4, 6.0], olha: [0, 1.1, 1.0] },
    elementos: [etq('ACENDER FOGO PEDE LENTE QUE JUNTA', [0.5, 0.2], '#ffb020'), ico('v', tB + 0.6, TF(35), [0.8, 0.31], 0.13)],
  });
}
// 33. óculos de miopia não acendem fogo
cena({
  inicio: T(36), ambiente: AMB('dia'),
  objetos: [VILA(), voce([0, 0, 1.4], { expressao: 'triste', gestos: [[T(36), TF(36), 'segura']], emotes: [[T(36) + 0.6, TF(36), 'lagrima']], lado: 1 }), ...oculosObj('ocu', [0.38, 0.92, 1.65]), ...palha('palha', 0.9, 1.9)],
  fluxos: [{ material: 'poeira', origem: [0.9, 0.2, 1.9], taxa: 2, tamanho: 0.1, subida: 0.2, de: T(36), ate: TF(36) }, neveCai(T(36), TF(36), [0, 1], 12)],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.3, 5.6], olha: [0.3, 1.0, 1.4] }, para: { pos: [0.3, 1.25, 4.8], olha: [0.3, 1.0, 1.4] } },
  efeitos: [pb(T(36) + 0.2, TF(36) + 0.1, 1.08)],
  elementos: [seq(T(36) + 0.2, TF(36), [{ img: 'oculos', palavra: 'miopia' }, { img: 'fogo', palavra: 'fogo', sinal: '≠' }])],
});
// 34. a tribo começa a rir — e você encara de volta
cena({
  inicio: T(37), transicao: 'flash', ambiente: AMB('tarde'),
  objetos: [VILA(), voce([0, 0, 2.2], { expressoes: [[T(37), 'triste'], [T(37) + 0.7, 'bravo']], gestos: [[T(37) + 0.7, TF(37), 'maos_cintura']], emotes: [[T(37) + 0.7, TF(37), 'raiva']], lado: 1 }),
    curandeiro([-1.2, 0, -0.2], { expressao: 'rindo', gestos: [[T(37), TF(37), 'aponta']], lado: 1 }),
    ...roda(4, [0, 2.2], 3.0, 160, 230, (i) => ({ expressao: 'rindo', gestos: [[T(37), TF(37), i % 2 ? 'aponta' : 'pula']] }))],
  fluxos: [fumacaFogo(T(37), TF(37))],
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.6, 7.6], olha: [-0.3, 1.0, 0.0] }, para: { pos: [0.3, 1.5, 6.8], olha: [-0.3, 1.0, 0.2] } },
  efeitos: [tremor(T(37), T(37) + 0.6, 0.3)],
});
// 35. mas aí você olha para o rio congelado — e vai até ele
cena({
  inicio: T(38), ambiente: AMB('tarde'),
  objetos: [VILA({ rioCongelado: true }), voce([17.3, 0, 1.4], { anda: [[T(38) + 0.6, TF(38)]], expressoes: [[T(38), 'surpreso'], [T(38) + 0.5, 'olhos_estrela']], emotes: [[T(38) + 0.3, TF(38), 'lampada']], lado: 1 }, { movimentos: [{ de: T(38) + 0.6, ate: TF(38), para: [18.2, 0.8] }] })],
  fluxos: [poeiraPe('voce', T(38) + 0.6, TF(38)), brilhoEm([21.5, 0.2, 0.4], T(38), TF(38), 6)],
  camera: { tipo: 'travelling', de: { pos: [15.6, 1.9, 7.6], olha: [18.6, 0.8, -0.2] }, para: { pos: [16.0, 1.8, 7.0], olha: [19.0, 0.7, -0.2] } },
});
// 36. gelo transparente, polido com as mãos até ficar redondo → lente
{
  const tq = T(39) + 2.4;
  cena({
    inicio: T(39), ambiente: AMB('tarde'),
    objetos: [VILA({ rioCongelado: true }), voce([18.4, 0, 0.8], { expressao: 'convencido', gestos: [[T(39), tq, 'martela']], lado: 1 }),
      F('bloco', 'caixa', [19.2, 0.1, 0.9], [0.45, 0.22, 0.4], '#d6f2ff', { opacidade: 0.8, params: { brilho: true }, aparece: T(39) + 1.2 })],
    fluxos: [{ material: 'neve', origem: [19.3, 0.2, 0.8], destino: [19.4, 0.7, 1.1], taxa: 22, tamanho: 0.05, dispersao: 0.3, de: T(39), ate: tq }],
    camera: { tipo: 'fixa', pos: [17.0, 1.4, 6.0], olha: [18.8, 0.6, 0.6] },
    elementos: [img('gelo', T(39) + 1.2, tq, [0.8, 0.31], 0.14)],
  });
  cena({
    inicio: tq, ambiente: AMB('tarde'),
    objetos: [VILA({ rioCongelado: true }), voce([18.2, 0, 0.8], { expressao: 'olhos_estrela', gestos: [[tq, TF(39), 'segura']], emotes: [[TF(39) - 1, TF(39), 'brilho']], lado: 1 }),
      F('blocoMao', 'caixa', [18.55, 0.92, 1.1], [0.32, 0.26, 0.2], '#d6f2ff', { opacidade: 0.8, params: { ...SEM, brilho: true }, anim: { gira: 90 }, some: tq + 1.2 }),
      lenteGelo('lente', [18.55, 0.95, 1.1], 0.3, { aparece: tq + 1.2, anim: { gira: 60 } })],
    fluxos: [{ material: 'agua', origem: [18.55, 0.85, 1.1], destino: [18.55, 0, 1.2], taxa: 8, tamanho: 0.04, de: tq, ate: TF(39) }, brilhoEm([18.55, 1.0, 1.15], tq + 1.2, TF(39), 12)],
    perto: true,
    camera: { tipo: 'travelling', de: { pos: [18.5, 1.35, 4.9], olha: [18.35, 0.95, 0.9] }, para: { pos: [18.5, 1.3, 4.4], olha: [18.4, 0.95, 0.9] } },
    elementos: [seq(tq + 0.2, TF(39) + 0.1, [{ img: 'gelo', palavra: 'gelo' }, { img: 'maos', palavra: 'polido', sinal: '+' }, { img: 'sol', palavra: 'lente', sinal: '=', destaque: true }])],
  });
}
// 37. essa lente junta a luz do sol
cena({
  inicio: T(40), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA({ rioCongelado: true }), SOL([12, 12, -20], 3), voce([17.6, 0, 1.0], { expressao: 'convencido', gestos: [[T(40), TF(40), 'bracos_cima']], lado: 1 }), lenteGelo('lente', [17.95, 2.05, 1.2], 0.34)],
  fluxos: raiosJuntam([17.95, 2.05, 1.2], [18.6, 0.3, 1.6], T(40) + 0.3, TF(40), 0.5),
  camera: { tipo: 'fixa', pos: [16.6, 1.7, 6.6], olha: [17.9, 1.4, 1.0] },
});

// =============== O FOGO DE GELO ===============
// 38. você mira num punhado de palha seca (a tribo em volta)
cena({
  inicio: T(41), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), SOL([6, 12, -20], 3), ...palha('palha', 0.4, 1.8), voce([-0.3, 0, 1.4], { expressao: 'convencido', gestos: [[T(41), TF(41), 'segura']], lado: 1 }), lenteGelo('lente', [0.25, 0.85, 1.65], 0.28),
    curandeiro([1.25, 0, 0.3], { expressao: 'desconfiado', gestos: [[T(41), TF(41), 'maos_cintura']], lado: -1 }), ...roda(3, [0.4, 1.4], 3.0, 160, 220, { expressao: 'desconfiado' })],
  fluxos: raiosJuntam([0.25, 0.85, 1.65], [0.4, 0.3, 1.8], T(41) + 0.3, TF(41), 0.35),
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.6, 6.8], olha: [0.3, 0.9, 1.0] }, para: { pos: [0.4, 1.4, 5.8], olha: [0.3, 0.8, 1.2] } },
});
// 39. uma fumacinha sobe
cena({
  inicio: T(42), ambiente: AMB('dia'),
  objetos: [VILA(), ...palha('palha', 0.4, 1.8), lenteGelo('lente', [0.25, 0.85, 1.65], 0.28)],
  fluxos: [...raiosJuntam([0.25, 0.85, 1.65], [0.4, 0.3, 1.8], T(42), TF(42), 0.35), { material: 'fumaca', origem: [0.4, 0.3, 1.8], taxa: 6, tamanho: 0.12, subida: 0.6, de: T(42) + 0.2, ate: TF(42) }],
  perto: true,
  camera: { tipo: 'travelling', de: { pos: [0.55, 1.0, 4.3], olha: [0.4, 0.45, 1.8] }, para: { pos: [0.55, 0.95, 3.9], olha: [0.4, 0.45, 1.8] } },
});
// 40. e o fogo acende
cena({
  inicio: T(43), ambiente: AMB('dia'),
  objetos: [VILA(), ...palha('palha', 0.4, 1.8).map((o) => ({ ...o, some: T(43) + 0.3 })), { id: 'fogoNovo', asset: 'fogueira_viva', pos: [0.4, 0, 1.8], params: { escala: 0.7 }, aparece: T(43) + 0.1 }],
  fluxos: [fagulhas(T(43), TF(43), [0.4, 1.8], 22), { material: 'fumaca', origem: [0.4, 1.2, 1.8], taxa: 4, tamanho: 0.18, subida: 0.8, de: T(43), ate: TF(43) }],
  perto: true,
  camera: { tipo: 'fixa', pos: [0.5, 1.2, 5.0], olha: [0.4, 0.6, 1.8] },
  efeitos: [soco(T(43), TF(43), 1.15)],
});
// 41. todo mundo recua — você levanta as mãos e acalma
cena({
  inicio: T(44), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), { id: 'fogoNovo', asset: 'fogueira_viva', pos: [0.4, 0, 1.8], params: { escala: 0.7 } }, voce([-0.4, 0, 1.2], { expressao: 'feliz', gestos: [[T(44), TF(44), 'acena']], lado: 1 }),
    ...roda(4, [0.4, 1.4], 2.4, 150, 230, { expressao: 'medo', emotes: [[T(44), TF(44), 'exclamacao']] }, (i, x, z) => ({ movimentos: [{ de: T(44), ate: TF(44), para: [+(0.4 + (x - 0.4) * 1.5).toFixed(2), +(1.4 + (z - 1.4) * 1.5).toFixed(2)] }] }))],
  fluxos: [fagulhas(T(44), TF(44), [0.4, 1.8], 14), fumacaFogo(T(44), TF(44), [0.4, 1.8])],
  camera: { tipo: 'fixa', pos: [0.4, 2.0, 8.4], olha: [0.2, 0.9, 0.2] },
  efeitos: [tremor(T(44), T(44) + 0.5, 0.35)],
});
// 42. agora você parece mais bruxo do que nunca — o curandeiro aponta; você fica firme
cena({
  inicio: T(45), ambiente: AMB('dia'),
  objetos: [VILA(), { id: 'fogoNovo', asset: 'fogueira_viva', pos: [0.0, 0, -0.4], params: { escala: 0.7 } }, curandeiro([-1.05, 0, 1.0], { expressao: 'furioso', gestos: [[T(45), TF(45), 'aponta']], emotes: [[T(45) + 0.3, TF(45), 'raiva']], lado: 1 }),
    voce([1.05, 0, 1.0], { expressoes: [[T(45), 'surpreso'], [T(45) + 1.2, 'convencido']], gestos: [[T(45) + 1.2, TF(45), 'maos_cintura']], emotes: [[T(45) + 1.6, TF(45), 'lampada']], lado: -1 })],
  fluxos: [fagulhas(T(45), TF(45), [0.0, -0.4], 12), fumacaFogo(T(45), TF(45), [0.0, -0.4])],
  camera: { tipo: 'travelling', de: { pos: [0, 1.45, 7.4], olha: [0, 1.1, 0.8] }, para: { pos: [0, 1.4, 6.8], olha: [0, 1.1, 0.8] } },
  efeitos: [pb(T(45), T(45) + 1.2, 1.06)],
  textos: [{ texto: '"BRUXO!"', de: T(45) + 0.2, ate: T(45) + 1.4, estilo: 'destaque' }],
});
// 43. então você faz a coisa mais inteligente da sua vida
cena({
  inicio: T(46), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.6, 0, 1.4], { anda: [[T(46) + 1.2, TF(46)]], expressoes: [[T(46), 'olhos_estrela']], emotes: [[T(46), TF(46), 'lampada']], gestos: [[T(46), T(46) + 1.2, 'pensa']], lado: 1 }, { movimentos: [{ de: T(46) + 1.2, ate: TF(46), para: [0.4, 1.2] }] }), lenteGelo('lente', [[T(46), [-0.25, 0.9, 1.65]], [T(46) + 1.2, [-0.25, 0.9, 1.65]], [TF(46), [0.75, 0.9, 1.45]]], 0.26)],
  fluxos: [brilhoEm([-0.6, 2.2, 1.4], T(46), TF(46), 10), poeiraPe('voce', T(46) + 1.2, TF(46))],
  camera: { tipo: 'travelling', de: { pos: [0.2, 1.4, 6.0], olha: [-0.2, 1.2, 1.2] }, para: { pos: [0.5, 1.4, 5.6], olha: [0.3, 1.2, 1.2] } },
  efeitos: [soco(T(46), T(46) + 0.6, 1.08)],
});
// 44. entrega o gelo para o curandeiro
cena({
  inicio: T(47), ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.7, 0, 1.2], { expressao: 'feliz', gestos: [[T(47), TF(47), 'segura']], lado: 1 }), curandeiro([0.9, 0, 1.2], { expressoes: [[T(47), 'desconfiado'], [T(47) + 0.9, 'surpreso']], gestos: [[T(47) + 0.7, TF(47), 'segura']], emotes: [[T(47) + 0.9, TF(47), 'interrogacao']], item: 'nenhum', lado: -1 }),
    lenteGelo('lente', [[T(47), [-0.35, 0.92, 1.45]], [T(47) + 0.9, [0.55, 0.92, 1.45]], [TF(47), [0.55, 0.92, 1.45]]], 0.26)],
  fluxos: [brilhoEm([0.55, 0.95, 1.5], T(47) + 0.9, TF(47), 10), fumacaFogo(T(47), TF(47))],
  camera: { tipo: 'fixa', pos: [0.1, 1.35, 5.4], olha: [0.1, 1.05, 1.2] },
});
// 45. e ensina ele a fazer
cena({
  inicio: T(48), ambiente: AMB('dia'),
  objetos: [VILA(), SOL([6, 12, -20], 3), ...palha('palha2', 0.5, 2.0), curandeiro([0.0, 0, 1.4], { expressao: 'surpreso', gestos: [[T(48), TF(48), 'segura']], item: 'nenhum', lado: 1 }), lenteGelo('lente', [0.35, 0.9, 1.8], 0.26),
    voce([-1.3, 0, 1.0], { expressao: 'feliz', gestos: [[T(48), TF(48), 'aponta']], lado: 1 })],
  fluxos: raiosJuntam([0.35, 0.9, 1.8], [0.5, 0.3, 2.0], T(48) + 0.2, TF(48), 0.35),
  camera: { tipo: 'fixa', pos: [-0.2, 1.4, 6.2], olha: [-0.2, 1.0, 1.4] },
});
// 46. na frente da tribo, quem faz a mágica é ele
cena({
  inicio: T(49), transicao: 'flash', ambiente: AMB('tarde'),
  objetos: [VILA(), { id: 'fogoNovo', asset: 'fogueira_viva', pos: [0.6, 0, 2.0], params: { escala: 0.8 }, aparece: T(49) + 0.3 },
    curandeiro([0.0, 0, 1.2], { expressoes: [[T(49), 'convencido'], [T(49) + 0.6, 'rindo']], gestos: [[T(49) + 0.4, TF(49), 'bracos_cima']], emotes: [[T(49) + 0.6, TF(49), 'estrelas']], item: 'nenhum', lado: 1 }),
    ...roda(4, [0.3, 1.6], 3.0, 145, 225, { expressao: 'olhos_estrela', gestos: [[T(49) + 0.6, TF(49), 'bracos_cima']] }), voce([1.4, 0, -0.6], { expressao: 'feliz', lado: -1 })],
  fluxos: [fagulhas(T(49) + 0.3, TF(49), [0.6, 2.0], 18), fumacaFogo(T(49) + 0.3, TF(49), [0.6, 2.0])],
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.5, 7.4], olha: [0.3, 1.1, 0.8] }, para: { pos: [0.4, 1.5, 6.6], olha: [0.3, 1.15, 0.8] } },
});
// 47. de inimigo, ele vira o seu maior protetor — entra na frente de um caçador
cena({
  inicio: T(50), ambiente: AMB('tarde'),
  objetos: [VILA(), voce([-1.1, 0, 1.2], { expressoes: [[T(50), 'medo'], [T(50) + 1.4, 'feliz']], emotes: [[T(50) + 1.6, TF(50), 'coracao']], lado: 1 }),
    homem(0, [1.5, 0, 0.8], { expressoes: [[T(50), 'bravo'], [T(50) + 1.4, 'surpreso']], item: 'tocha', lado: -1 }, { movimentos: [{ de: T(50), ate: T(50) + 0.8, para: [0.8, 1.0] }, { de: T(50) + 1.6, ate: TF(50), para: [1.5, 0.5] }] }),
    curandeiro([-0.9, 0, -0.6], { expressao: 'bravo', gestos: [[T(50) + 0.8, TF(50), 'maos_cintura']], item: 'nenhum', lado: 1 }, { movimentos: [{ de: T(50) + 0.2, ate: T(50) + 0.9, para: [-0.2, 1.1] }] })],
  fluxos: [poeiraPe('cura', T(50) + 0.2, T(50) + 0.9), fumacaFogo(T(50), TF(50))],
  camera: { tipo: 'fixa', pos: [0.1, 1.5, 7.4], olha: [0.1, 1.1, 0.9] },
  elementos: [etq('DE INIMIGO A PROTETOR', [0.5, 0.2], '#2fb344', { de: T(50) + 0.9, ate: TF(50) })],
});
// 48. no fim, sobreviver não é ser o mais esperto
cena({
  inicio: T(51), transicao: 'fade', ambiente: AMB('tarde'),
  objetos: [VILA(), voce([0.6, 0, 0.6], { expressao: 'feliz', lado: -1 }), curandeiro([-0.6, 0, 0.6], { expressao: 'feliz', lado: 1 }),
    ...[0, 1, 2, 3].map((i) => homem(i, [-3 + i * 1.6 + (i > 1 ? 1.4 : 0), 0, -1.6 - (i % 2) * 0.8], { expressao: 'feliz', lado: i < 2 ? 1 : -1 })), crianca(0, [2.2, 0, 1.4], { expressao: 'rindo', gestos: [[T(51), TF(51), 'pula']] })],
  fluxos: [fumacaFogo(T(51), TF(51)), fagulhas(T(51), TF(51))],
  camera: { tipo: 'travelling', de: { pos: [4.5, 3.2, 11], olha: [0.4, 1.0, -0.6] }, para: { pos: [3.2, 2.4, 9.0], olha: [0.2, 1.0, -0.4] } },
});
// 49. é fazer os outros brilharem com o que você sabe
cena({
  inicio: T(52), ambiente: AMB('tarde'),
  objetos: [VILA(), voce([0, 0, 1.6], { expressao: 'feliz', gestos: [[T(52), TF(52), 'aponta']], lado: -1 }),
    curandeiro([-1.0, 0, 0.8], { expressao: 'olhos_estrela', emotes: [[T(52) + 0.3, TF(52), 'brilho']], gestos: [[T(52), TF(52), 'bracos_cima']], item: 'nenhum', lado: 1 }),
    chefe([1.05, 0, 0.6], { expressao: 'feliz', emotes: [[T(52) + 0.7, TF(52), 'estrelas']], lado: -1 }), crianca(1, [0.8, 0, 2.2], { expressao: 'rindo', emotes: [[T(52) + 1, TF(52), 'coracao']] })],
  fluxos: [{ material: 'luz', origem: { ancora: 'cura', desloca: [0, 2.0, 0] }, taxa: 10, tamanho: 0.04, subida: 0.6, de: T(52), ate: TF(52) }, { material: 'luz', origem: { ancora: 'chefe', desloca: [0, 2.2, 0] }, taxa: 8, tamanho: 0.04, subida: 0.6, de: T(52) + 0.5, ate: TF(52) }],
  camera: { tipo: 'travelling', de: { pos: [0.2, 1.5, 7.2], olha: [0.1, 1.2, 1.0] }, para: { pos: [0.2, 1.5, 6.4], olha: [0.1, 1.2, 1.0] } },
});
// 50. pergunta final: qual ideia você usaria primeiro?
cena({
  inicio: T(53), transicao: 'flash', ambiente: AMB('tarde'),
  objetos: [VILA(), voce([0.6, 0, 1.4], { expressao: 'desconfiado', gestos: [[T(53), DUR, 'pensa']], emotes: [[T(53) + 0.5, DUR, 'interrogacao']], lado: -1 }), curandeiro([-1.2, 0, 0.4], { expressao: 'feliz', item: 'tocha', lado: 1 }),
    ...secador(-3.4, -0.8).filter((o) => !o.id.startsWith('tira') && o.id !== 'fogo'), ...Array.from({ length: 6 }, (_, k) => F(`seca${k}`, 'caixa', [-4.02 + k * 0.25, 1.36, -0.8], [0.08, 0.48, 0.025], '#5a2416', { params: SEM }))],
  fluxos: [fumacaFogo(T(53), DUR), fagulhas(T(53), DUR)],
  camera: { tipo: 'travelling', de: { pos: [0.2, 1.5, 7.0], olha: [-0.4, 1.1, 0.6] }, para: { pos: [0.1, 1.45, 6.2], olha: [-0.4, 1.1, 0.6] } },
  textos: [{ texto: 'QUAL IDEIA VOCÊ USARIA PRIMEIRO?', de: T(53) + 0.2, ate: DUR, estilo: 'pergunta' }],
});

// ---------- câmeras: afasta as que ficaram perto demais (bonecos cortados) ----------
const afasta = (v, k) => { if (!v || !v.pos || !Array.isArray(v.olha)) return; v.pos = v.pos.map((x, i) => +(v.olha[i] + (x - v.olha[i]) * k).toFixed(3)); };
for (const c of cenas) {
  const cam = c.camera;
  if (c.perto) { delete c.perto; continue; }
  if (!cam) continue;
  const ref = cam.para || cam;
  if (!ref.pos || !Array.isArray(ref.olha)) continue;
  const d = Math.hypot(ref.pos[0] - ref.olha[0], ref.pos[2] - ref.olha[2]);
  if (d >= 5.6) continue;
  const k = Math.min(1.5, 5.6 / d);
  if (cam.tipo === 'travelling') { afasta(cam.de, k); afasta(cam.para, k); } else afasta(cam, k);
}
costurar(cenas, DUR);
// pergunta final: as três ideias estouram junto com a fala
const tq = T(53);
distribuir(cenas, 'elementos', [
  seq(T(12), TF(13) + 0.2, [{ img: 'carne', palavra: 'tiras' }, { img: 'fumaca', palavra: 'fumaça', sinal: '+' }, { img: 'carneseca', palavra: 'secam', sinal: '=', destaque: true }]),
  seq(W('carne', tq) - 0.1, DUR, [{ img: 'carneseca', palavra: 'carne' }, { img: 'propulsor', palavra: 'lança' }, { img: 'gelo', palavra: 'gelo', destaque: true }], { sinal: 'ou', pos: [0.5, 0.36], tamanho: 0.17 }),
]);
liberarPaisagens(limitarAoIntervalo(cenas));

const sb = {
  versao: 1,
  titulo: 'E se você acordasse na era das cavernas — Parte 2',
  formato: { largura: 1080, altura: 1920, fps: 30 },
  duracao: DUR,
  audio: 'narracao.wav',
  palavras: 'palavras.json',
  legendas: {
    ativo: true, estilo: 'dinamico', palavrasPorBloco: 3, corDestaque: '#ffd60a', posicaoY: 0.66,
    enfase: ['curandeiro', 'óculos', 'bruxo', 'rouba', 'transparentes', 'encara', 'perigoso', 'problema', 'quarenta', 'gelo', 'inverno', 'acabar', 'carne', 'tiras', 'fumaça', 'secam', 'devagar', 'gosta', 'caçar', 'propulsor', 'gancho', 'braço', 'longe', 'vinte', 'adiantado', 'luas', 'nove', 'osso', 'frio', 'desafiar', 'fogo', 'volta', 'nada', 'fumacinha', 'espalha', 'juntar', 'miopia', 'rir', 'congelado', 'lente', 'sol', 'palha', 'acende', 'recua', 'inteligente', 'ensina', 'mágica', 'protetor', 'esperto', 'brilharem', 'primeiro'],
  },
  ambiente: AMB('dia'),
  cenas,
};
fs.writeFileSync(path.join(DIR, 'storyboard.json'), JSON.stringify(sb, null, 1));
console.log(`ok: ${cenas.length} cenas`);
