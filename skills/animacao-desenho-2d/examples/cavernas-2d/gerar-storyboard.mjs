// E se você acordasse na era das cavernas — Parte 1 (estilo boneco 2D em mundo 3D)
// Rodar: node projects/e-se-voce-acordasse-na-era-das-cavernas/gerar-storyboard.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { F, costurar, limitarAoIntervalo, distribuir, B2D, soco, paisagem, liberarPaisagens } from './ajudantes.mjs';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const FR = JSON.parse(fs.readFileSync(path.join(DIR, 'frases.json'), 'utf8'));
const T = (i) => FR[i].inicio;
const TF = (i) => FR[i].fim;
const DUR = 162.5;
const cenas = [];
const cena = (c) => cenas.push(c);
const moita = (id, x, z, s = 1) => [F(`${id}a`, 'esfera', [x, -0.15 * s, z], [0.9 * s, 0.8 * s, 0.8 * s], '#4f8f45'), F(`${id}b`, 'esfera', [x + 0.5 * s, -0.12 * s, z + 0.1], [0.7 * s, 0.65 * s, 0.6 * s], '#5f9a4a'), F(`${id}c`, 'esfera', [x - 0.45 * s, -0.1 * s, z + 0.15], [0.6 * s, 0.55 * s, 0.55 * s], '#6aa84f')];
const AMB = (horario = 'dia', chao = 'grama', fundo = 'campo') => ({ fundo, chao, horario });

// ---------- elenco ----------
const MASC = JSON.parse(fs.readFileSync(path.join(DIR, '../../config/mascote.json'), 'utf8')).params;
const PELE = { roupa: '#a8743f', calca: '#7a5030', detalhe: 'cinto', cor2: '#5a3a1e', oculos: false };
// fase: 'camisa' (chegou de hoje), 'pele' (disfarçado), 'oculos' (disfarçado, mas de óculos)
const voce = (pos, params = {}, extra = {}, fase = 'pele') => B2D('voce', null, pos, { ...MASC, ...(fase === 'camisa' ? {} : PELE), ...(fase === 'oculos' ? { oculos: true } : {}), ...params }, extra);
const PELES = ['#b5774a', '#c68a5a', '#8d5524', '#a8693c', '#d19a66', '#7a4a2a'];
const ROUPAS = ['#8b5a2b', '#a0522d', '#6b4a2b', '#9a6a3a', '#7a4a2a', '#b07a4a'];
const homem = (i, pos, params = {}, extra = {}) => B2D(`h${i}`, null, pos, {
  pele: PELES[i % PELES.length], roupa: ROUPAS[i % ROUPAS.length], calca: ['#6b4423', '#5a3a1e', '#7a4f2a'][i % 3], detalhe: 'cinto', cor2: '#3e2a14',
  cabelo: i % 3 === 2 ? 'cacheado' : 'longo', corCabelo: ['#3a2412', '#24160b', '#4a2e18'][i % 3], barba: i % 2 === 0, seed: 50 + i, altura: 1.5 + (i % 3) * 0.05, ...params,
}, extra);
const chefe = (pos, params = {}, extra = {}) => B2D('chefe', null, pos, { pele: '#a8693c', roupa: '#5a3a22', calca: '#4a2e18', detalhe: 'colete', cor2: '#e8dcc0', cabelo: 'longo', corCabelo: '#1a120b', barba: true, bigode: true, altura: 1.78, expressao: 'desconfiado', seed: 31, ...params }, extra);
const curandeiro = (pos, params = {}, extra = {}) => B2D('cura', 'velho', pos, { pele: '#b5774a', roupa: '#6a2e2a', calca: '#4a2a20', detalhe: 'lenco', cor2: '#f2c94c', cabelo: 'grisalho', corCabelo: '#d9d9d9', barba: true, oculos: false, chapeu: 'nenhum', item: 'tocha', expressao: 'desconfiado', seed: 33, ...params }, extra);
const crianca = (i, pos, params = {}, extra = {}) => B2D(`cri${i}`, 'crianca', pos, { pele: PELES[(i + 2) % PELES.length], roupa: ['#b07a4a', '#9a6a3a', '#c08a5a'][i % 3], calca: '#7a4f2a', detalhe: 'cinto', cor2: '#5a3a1e', cabelo: i % 2 ? 'longo' : 'cacheado', corCabelo: '#2b1d14', chapeu: 'nenhum', seed: 60 + i, ...params }, extra);
// 1847: médicos de Viena
const semmel = (pos, params = {}, extra = {}) => B2D('semmel', 'politico', pos, { pele: '#f0c8a0', roupa: '#f4f4ef', calca: '#2f3540', detalhe: 'gravata', cor2: '#2f3540', cabelo: 'curto', corCabelo: '#4a3020', bigode: true, chapeu: 'nenhum', seed: 41, ...params }, extra);
const medico = (i, pos, params = {}, extra = {}) => B2D(`med${i}`, 'politico', pos, { roupa: ['#2f3540', '#3a2f2a', '#2a3a3a'][i % 3], calca: '#1f242b', detalhe: 'gravata', cor2: '#f2f2f2', chapeu: ['cartola', 'nenhum', 'coco'][i % 3], corChapeu: '#1b1b1f', cabelo: i === 1 ? 'grisalho' : 'curto', corCabelo: i === 1 ? '#d0d0d0' : '#2b1d14', bigode: true, barba: i === 2, seed: 70 + i, ...params }, extra);

// ---------- cenários ----------
const VILA = (extra = {}) => paisagem('era_gelo', { ...extra });
const CAVERNA = (extra = {}) => ({ id: 'cav', asset: 'caverna_interior', pos: [0, 0, 0], params: { ...extra } });
const FOGO_V = [2.6, -3]; // fogueira da vila
const fumacaFogo = (de, ate, o = FOGO_V, taxa = 3) => ({ material: 'fumaca', origem: [o[0], 1.1, o[1]], taxa, tamanho: 0.32, subida: 0.9, vento: 0.25, de, ate });
const fagulhas = (de, ate, o = FOGO_V, taxa = 10) => ({ material: 'fagulha', origem: [o[0], 0.5, o[1]], destino: [o[0], 2.4, o[1]], taxa, tamanho: 0.06, dispersao: 0.25, vida: 1.1, de, ate });
const neveCai = (de, ate, c = [0, 0]) => ({ material: 'neve', origem: [c[0], 7, c[1]], destino: [c[0], 0, c[1] + 1], taxa: 28, tamanho: 0.06, dispersao: 7, espalha: 7, vida: 3.5, de, ate });
const poeiraPe = (id, de, ate) => ({ material: 'poeira', origem: { ancora: id, desloca: [0, 0.05, 0] }, taxa: 3, tamanho: 0.14, subida: 0.25, de, ate });
const seq = (de, ate, itens, extra = {}) => ({ tipo: 'sequencia', pos: [0.5, 0.27], tamanho: 0.19, de, ate, itens, ...extra });
const ico = (icone, de, ate, pos = [0.78, 0.33], tamanho = 0.17) => ({ tipo: 'icone', icone, pos, tamanho, de, ate, pulsa: true });
const img = (nome, de, ate, pos = [0.5, 0.28], tamanho = 0.24) => ({ tipo: 'imagem', img: nome, pos, tamanho, de, ate });
const etq = (texto, pos = [0.5, 0.2], ponto = '#ffd60a', extra = {}) => ({ tipo: 'etiqueta', texto, pos, ponto, ...extra });

// =====================================================================
// 1. GANCHO — acorda na caverna
cena({
  inicio: 0, transicao: 'fade', ambiente: AMB('dia', 'terra'),
  objetos: [CAVERNA(), voce([-0.6, 0, 0.6], { expressoes: [[0, 'neutro'], [1.6, 'surpreso'], [3.6, 'medo']], gestos: [[0.2, 1.4, 'treme'], [3.4, 5.4, 'maos_cintura']], emotes: [[1.6, 3.4, 'interrogacao'], [3.6, 5.4, 'suor']], lado: 1 }, { movimentos: [{ de: 1.8, ate: 3.4, para: [0.2, 1.4] }] }, 'camisa')],
  fluxos: [{ material: 'fumaca', origem: [1.6, 1.2, -1.2], taxa: 4, tamanho: 0.45, subida: 0.8, de: 0, ate: 5.4 }],
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.9, 6.8], olha: [-0.2, 1.4, -3] }, para: { pos: [0.3, 1.6, 4.4], olha: [-0.1, 1.2, -2] } },
  textos: [{ texto: 'ACORDOU NA ERA DAS CAVERNAS?', de: 0.05, ate: 5.3, estilo: 'titulo' }],
  elementos: [etq('40 MIL ANOS ATRÁS', [0.5, 0.24], '#e63946', { de: 1.9, ate: 5.3 })],
});
// 2. regra nº 1: não ser descoberto — espia saindo da caverna
cena({
  inicio: T(1), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.4, 0, -8.2], { anda: [[T(1) + 0.2, T(1) + 2.4]], expressoes: [[T(1), 'medo']], emotes: [[T(1) + 1.5, TF(1), 'suor']], lado: 1 }, { movimentos: [{ de: T(1) + 0.2, ate: T(1) + 2.4, para: [-1.6, -5.6] }] }, 'camisa'),
    homem(0, [3.6, 0, -2.4], { gestos: [[T(1), TF(1), 'maos_cintura']], lado: -1 }), homem(1, [1.4, 0, -1.6], { item: 'tocha', lado: 1 })],
  fluxos: [fumacaFogo(T(1), TF(1)), poeiraPe('voce', T(1) + 0.2, T(1) + 2.4)],
  camera: { tipo: 'travelling', de: { pos: [-3.5, 1.8, 3.5], olha: [-0.5, 1.2, -6] }, para: { pos: [-3.8, 1.6, 2.2], olha: [-1.2, 1.1, -5.5] } },
  textos: [{ texto: 'REGRA Nº 1: NINGUÉM PODE DESCOBRIR', de: T(1) + 1.2, ate: TF(1), estilo: 'destaque' }],
});
// 3. você não sabe como tratam um estranho — tribo em volta do fogo, você atrás da pedra
cena({
  inicio: T(2), ambiente: AMB('dia'),
  objetos: [VILA(), F('pedrao', 'esfera', [-4.2, -0.3, 1.0], [2.2, 1.6, 1.6], '#b3ab9c'),
    voce([-3.0, 0, 0.6], { expressao: 'medo', emotes: [[T(2), TF(2), 'suor']], gestos: [[T(2), TF(2), 'treme']], lado: 1 }, {}, 'camisa'),
    chefe([3.4, 0, -1.6], { gestos: [[T(2) + 0.6, TF(2), 'aponta']], lado: -1 }), homem(0, [1.4, 0, -4.6], { item: 'tocha', lado: 1 }), homem(1, [4.2, 0, -4.2], { gestos: [[T(2), TF(2), 'martela']], lado: -1 }), homem(2, [1.0, 0, -2.0], { lado: 1 })],
  fluxos: [fumacaFogo(T(2), TF(2)), fagulhas(T(2), TF(2))],
  camera: { tipo: 'travelling', de: { pos: [-7.6, 1.5, 5.4], olha: [1.6, 1.0, -2.5] }, para: { pos: [-6.6, 1.4, 4.6], olha: [1.6, 1.0, -2.5] } },
});
// 4. o estranho mais esquisito — close de camiseta amarela e óculos
cena({
  inicio: T(3), ambiente: AMB('dia'),
  objetos: [VILA(), voce([0, 0, 2], { expressoes: [[T(3), 'convencido'], [T(3) + 2.2, 'medo']], gestos: [[T(3), T(3) + 2.2, 'maos_cintura']], emotes: [[T(3) + 1.2, TF(3), 'brilho']], lado: 1 }, {}, 'camisa'),
    homem(0, [-2.2, 0, -1.4], { expressao: 'surpreso', emotes: [[T(3) + 1.6, TF(3), 'interrogacao']], lado: 1 }, { movimentos: [{ de: T(3) + 0.3, ate: T(3) + 1.6, para: [-1.6, -0.6] }] }),
    homem(2, [2.4, 0, -1.8], { expressao: 'surpreso', emotes: [[T(3) + 1.9, TF(3), 'exclamacao']], lado: -1 }, { movimentos: [{ de: T(3) + 0.5, ate: T(3) + 1.9, para: [1.8, -0.8] }] })],
  fluxos: [fumacaFogo(T(3), TF(3)), neveCai(T(3), TF(3), [0, 2])],
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.4, 7.6], olha: [0, 1.0, 0] }, para: { pos: [0.3, 1.3, 6.0], olha: [0, 1.0, 0] } },
  efeitos: [soco(T(3) + 1.2, TF(3) + 0.2, 1.1)],
});
// 5. camiseta amarela? tira.
cena({
  inicio: T(4), ambiente: AMB('dia'),
  objetos: [VILA(), ...moita('moita', -1.9, 0.9, 1), voce([-0.6, 0, 0.6], { expressoes: [[T(4), 'surpreso'], [T(5), 'convencido']], gestos: [[T(5), TF(5), 'bracos_cima']], emotes: [[T(4), T(5), 'interrogacao']], lado: 1 }, {}, 'camisa')],
  fluxos: [{ material: 'poeira', origem: [-0.6, 0.25, 0.8], taxa: 12, tamanho: 0.22, subida: 0.4, de: T(5), ate: TF(5) + 0.1 }],
  camera: { tipo: 'fixa', pos: [0.6, 1.5, 5.6], olha: [-0.5, 1.1, 0.5] },
});
// 6. pele de bicho no lugar (com óculos ainda) → óculos? esconde.
cena({
  inicio: T(6), ambiente: AMB('dia'),
  objetos: [VILA(), ...moita('moita', -1.9, 0.9, 1), voce([-0.6, 0, 0.6], { expressoes: [[T(6), 'feliz'], [T(7), 'surpreso']], gestos: [[T(6), TF(6), 'maos_cintura'], [T(7), TF(7), 'pensa']], emotes: [[T(6), TF(6), 'brilho']], lado: 1 }, {}, 'oculos')],
  fluxos: [{ material: 'poeira', origem: [-0.6, 0.25, 0.8], taxa: 12, tamanho: 0.22, subida: 0.4, de: T(6), ate: T(6) + 0.4 }, { material: 'fagulha', origem: [-0.6, 1.2, 0.7], destino: [-0.6, 2.0, 0.7], taxa: 10, tamanho: 0.05, de: T(6), ate: TF(7) }],
  camera: { tipo: 'fixa', pos: [0.4, 1.4, 4.4], olha: [-0.5, 1.15, 0.5] },
});
cena({
  inicio: T(8), ambiente: AMB('dia'),
  objetos: [VILA(), ...moita('moita', -1.9, 0.9, 1), voce([-0.6, 0, 0.6], { expressao: 'convencido', gestos: [[T(8), TF(8), 'segura']], lado: 1 }, {}, 'pele')],
  fluxos: [{ material: 'fagulha', origem: [-0.5, 1.3, 0.7], taxa: 14, tamanho: 0.05, de: T(8), ate: TF(8) }],
  camera: { tipo: 'fixa', pos: [0.3, 1.35, 3.9], olha: [-0.5, 1.1, 0.5] },
});
// 7. tudo borrado — anda e bate no pinheiro
cena({
  inicio: T(9), ambiente: AMB('dia'),
  objetos: [VILA(), { id: 'pinho', asset: 'arvore_pinheiro', variante: 'nevada', pos: [2.4, 0, 0.4], params: { height: 5.5, leaf: '#2f6b45' } },
    voce([-1.8, 0, 0.8], { anda: [[T(9) + 0.1, T(9) + 1.9]], expressoes: [[T(9), 'desconfiado'], [T(9) + 1.9, 'surpreso']], gestos: [[T(9) + 1.9, TF(9), 'cai']], emotes: [[T(9) + 2.0, TF(9), 'estrelas']], lado: 1 }, { movimentos: [{ de: T(9) + 0.1, ate: T(9) + 1.9, para: [1.6, 0.8] }] }),
    homem(1, [-2.8, 0, -2.2], { expressao: 'rindo', gestos: [[T(9) + 2, TF(9), 'aponta']], lado: 1 })],
  fluxos: [poeiraPe('voce', T(9) + 0.1, T(9) + 1.9), { material: 'neve', origem: [2.3, 4.8, 0.6], destino: [1.8, 0, 0.9], taxa: 40, tamanho: 0.08, dispersao: 1.2, espalha: 1, de: T(9) + 1.9, ate: TF(9) }],
  camera: { tipo: 'travelling', de: { pos: [-1.4, 1.5, 7.6], olha: [-0.6, 1.1, 0.8] }, para: { pos: [0.6, 1.6, 7.6], olha: [1.2, 1.4, 0.6] } },
  efeitos: [{ tipo: 'tremor', de: T(9) + 1.9, ate: T(9) + 2.3, intensidade: 0.6 }],
});
// 8. falar também não dá — tenta falar com o caçador
cena({
  inicio: T(10), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.9, 0, 1.2], { fala: [[T(10), TF(10) - 0.2]], expressoes: [[T(10), 'feliz'], [T(11), 'medo']], gestos: [[T(10), T(11), 'acena']], lado: 1 }),
    homem(0, [1.0, 0, 0.8], { expressoes: [[T(10), 'surpreso'], [T(11), 'desconfiado']], emotes: [[T(10) + 0.5, TF(11), 'interrogacao']], item: 'tocha', lado: -1 })],
  fluxos: [fumacaFogo(T(10), TF(11)), { material: 'fumaca', origem: { ancora: 'h0', desloca: [0.35, 1.7, 0] }, taxa: 3, tamanho: 0.25, subida: 0.6, de: T(10), ate: TF(11) }],
  camera: { tipo: 'travelling', de: { pos: [0, 1.4, 6.6], olha: [0, 1.1, 0.8] }, para: { pos: [0.2, 1.3, 5.4], olha: [0, 1.1, 0.8] } },
  elementos: [ico('proibido', T(11), TF(11), [0.5, 0.3], 0.2)],
});
// 9. qualquer palavra soa como barulho
cena({
  inicio: T(12), ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.9, 0, 1.2], { fala: [[T(12), TF(12)]], expressao: 'gritando', gestos: [[T(12), TF(12), 'bracos_cima']], lado: 1 }),
    homem(0, [1.0, 0, 0.8], { expressao: 'furioso', gestos: [[T(12), TF(12), 'treme']], emotes: [[T(12) + 0.6, TF(12), 'raiva']], item: 'tocha', lado: -1 })],
  fluxos: [{ material: 'ar', origem: { ancora: 'voce', desloca: [0.2, 1.3, 0] }, destino: [0.9, 1.4, 0.8], taxa: 16, tamanho: 0.1, de: T(12), ate: TF(12) }],
  camera: { tipo: 'fixa', pos: [0.1, 1.4, 6.6], olha: [0.05, 1.1, 1.0] },
  efeitos: [{ tipo: 'tremor', de: T(12) + 0.4, ate: T(12) + 1.1, intensidade: 0.4 }],
});
// 10. finge ser mudo e imita — os dois lascando pedra
cena({
  inicio: T(13), ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.7, 0, 1.0], { expressao: 'convencido', gestos: [[T(13) + 0.8, TF(13), 'martela']], lado: 1 }), homem(0, [0.9, 0, 0.7], { expressao: 'desconfiado', gestos: [[T(13), TF(13), 'martela']], lado: -1 }),
    F('lasca1', 'esfera', [-0.25, 0, 1.2], [0.35, 0.22, 0.3], '#8e877d'), F('lasca2', 'esfera', [0.45, 0, 0.9], [0.35, 0.22, 0.3], '#8e877d')],
  fluxos: [{ material: 'fagulha', origem: [0.45, 0.25, 0.9], destino: [0.45, 0.8, 1.2], taxa: 16, tamanho: 0.05, dispersao: 0.1, de: T(13), ate: TF(13) }, { material: 'pedra', origem: [-0.25, 0.3, 1.2], destino: [-0.1, 0, 1.6], taxa: 6, tamanho: 0.04, de: T(13) + 0.8, ate: TF(13) }],
  camera: { tipo: 'travelling', de: { pos: [0.1, 1.0, 5.8], olha: [0.1, 0.8, 0.9] }, para: { pos: [0.1, 1.2, 6.6], olha: [0.1, 0.9, 0.9] } },
});
// 11. eles não são burros
cena({
  inicio: T(14), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), chefe([0.4, 0, 1.2], { expressoes: [[T(14), 'desconfiado']], gestos: [[T(14) + 0.6, TF(14), 'pensa']], emotes: [[T(14) + 0.8, TF(14), 'lampada']], lado: -1 }), homem(2, [-1.8, 0, -1.6], { gestos: [[T(14), TF(14), 'martela']], lado: 1 })],
  fluxos: [fumacaFogo(T(14), TF(14)), fagulhas(T(14), TF(14))],
  perto: true,
  camera: { tipo: 'travelling', de: { pos: [0.6, 1.5, 4.6], olha: [0.4, 1.4, 1] }, para: { pos: [0.5, 1.6, 3.6], olha: [0.4, 1.45, 1] } },
  elementos: [ico('alerta', T(14) + 0.3, TF(14), [0.78, 0.3], 0.16)],
});
// 12. cérebro do mesmo tamanho — dois "cérebros" pulsando sobre as cabeças
cena({
  inicio: T(15), ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.8, 0, 1.0], { expressao: 'surpreso', lado: 1 }), chefe([0.8, 0, 1.0], { expressao: 'convencido', lado: -1 }),
    F('cer1', 'esfera', [-0.8, 2.15, 1.0], [0.42, 0.34, 0.36], '#f49ac1', { aparece: T(15) + 0.4, anim: { pulsa: 0.06, oscila: { eixo: 'y', amp: 0.05, freq: 0.8 } }, params: { apoiada: false } }),
    F('cer2', 'esfera', [0.8, 2.35, 1.0], [0.42, 0.34, 0.36], '#f49ac1', { aparece: T(15) + 0.9, anim: { pulsa: 0.06, oscila: { eixo: 'y', amp: 0.05, freq: 0.8 } }, params: { apoiada: false } })],
  fluxos: [{ material: 'eletricidade', caminho: [[-0.8, 2.15, 1.0], [0, 2.55, 1.0], [0.8, 2.35, 1.0]], velocidade: 2, taxa: 10, tamanho: 0.06, de: T(15) + 1, ate: TF(15) }],
  camera: { tipo: 'fixa', pos: [0, 1.8, 7.2], olha: [0, 1.5, 1.0] },
  elementos: [etq('MESMO TAMANHO DE CÉREBRO', [0.5, 0.2], '#f49ac1', { de: T(15) + 1, ate: TF(15) })],
});
// 13. qual fruta mata
cena({
  inicio: T(16), ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.7, 0, 1.2], { expressoes: [[T(16), 'feliz'], [T(16) + 1.8, 'medo']], emotes: [[T(16) + 1.9, TF(16), 'suor']], gestos: [[T(16), TF(16), 'segura']], lado: 1 }), homem(1, [0.8, 0, 1.0], { expressao: 'desconfiado', gestos: [[T(16), TF(16), 'aponta']], lado: -1 }),
    F('folha', 'cilindro', [0, 0.0, 1.6], [0.7, 0.04, 0.5], '#5f9a3f'),
    ...[['#7b2d8b', -0.15, 1.5], ['#c0392b', 0.1, 1.7], ['#3b5bab', 0.18, 1.5], ['#7b2d8b', -0.05, 1.75], ['#c0392b', 0.02, 1.45]].map(([c, x, z], k) => F(`baga${k}`, 'esfera', [x, 0.04, z], [0.11, 0.11, 0.11], c, { aparece: T(16) + 0.2 + k * 0.12 }))],
  fluxos: [{ material: 'luz', origem: [0, 0.2, 1.6], destino: [0, 0.7, 1.6], taxa: 6, tamanho: 0.06, de: T(16), ate: TF(16) }],
  camera: { tipo: 'travelling', de: { pos: [0.1, 1.4, 6.2], olha: [0, 0.75, 1.3] }, para: { pos: [0.05, 1.3, 5.4], olha: [0, 0.7, 1.3] } },
  elementos: [img('cranio', T(16) + 1.9, TF(16), [0.5, 0.28], 0.2)],
});
// 14. e você não sabe.
cena({
  inicio: T(17), ambiente: AMB('dia'),
  objetos: [VILA(), voce([0, 0, 1.5], { expressao: 'medo', emotes: [[T(17), TF(17), 'suor']], gestos: [[T(17), TF(17), 'treme']], lado: 1 }), F('folha', 'cilindro', [0.3, 0.0, 2.1], [0.7, 0.04, 0.5], '#5f9a3f')],
  fluxos: [{ material: 'agua', origem: { ancora: 'voce', desloca: [0.25, 1.55, 0.1] }, destino: { ancora: 'voce', desloca: [0.4, 0.9, 0.2] }, taxa: 6, tamanho: 0.05, de: T(17), ate: TF(17) }],
  perto: true,
  camera: { tipo: 'fixa', pos: [0.1, 1.25, 3.6], olha: [0, 1.15, 1.5] },
  efeitos: [{ tipo: 'pretoebranco', de: T(17) + 0.1, ate: TF(17) + 0.3, zoom: 1.1 }],
});

// =============== CAPÍTULO: SER ÚTIL ===============
// 15. ser útil, mas sem parecer bruxo — carrega lenha
cena({
  inicio: T(18), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), voce([-3.2, 0, 1.4], { anda: [[T(18), TF(19)]], expressao: 'feliz', gestos: [[T(18), TF(19), 'segura']], lado: 1 }, { movimentos: [{ de: T(18), ate: TF(19), para: [0.8, 0.2] }] }),
    F('lenha', 'cilindro', [-3.2, 0.8, 1.6], [0.16, 0.9, 0.16], '#6b4423', { params: { apoiada: false }, anim: { pos: [[T(18), [-3.2, 0.8, 1.7]], [TF(19), [0.8, 0.8, 0.5]]], giro: [[T(18), 90], [TF(19), 90]], eixo: 'z' } }),
    chefe([2.4, 0, -0.6], { expressoes: [[T(18), 'neutro'], [T(19), 'desconfiado']], lado: -1 }), homem(0, [1.0, 0, -2.4], { lado: -1, item: 'tocha' })],
  fluxos: [fumacaFogo(T(18), TF(19)), poeiraPe('voce', T(18), TF(19))],
  camera: { tipo: 'travelling', de: { pos: [-3.4, 1.6, 7.4], olha: [-1.6, 1.0, 0.6] }, para: { pos: [-0.4, 1.6, 7.4], olha: [0.4, 1.0, 0] } },
  elementos: [ico('v', T(18) + 0.3, T(19), [0.78, 0.3]), ico('x', T(19) + 0.1, TF(19), [0.22, 0.3])],
  textos: [{ texto: 'ÚTIL, SIM. BRUXO, NUNCA.', de: T(19), ate: TF(19) + 0.1, estilo: 'destaque' }],
});
// 16. ideia 1: remédio — mofo → penicilina
cena({
  inicio: T(20), transicao: 'flash', ambiente: AMB('dia', 'terra'),
  objetos: [CAVERNA(), voce([-0.6, 0, 0.6], { expressoes: [[T(20), 'desconfiado'], [T(21), 'olhos_estrela']], gestos: [[T(20), T(21), 'pensa'], [T(21), TF(21), 'segura']], emotes: [[T(20) + 0.4, TF(21), 'lampada']], lado: 1 }),
    F('fruta', 'esfera', [0.1, 0.95, 0.9], [0.26, 0.24, 0.26], '#d9a441', { anim: { oscila: { eixo: 'y', amp: 0.04, freq: 1.2 } }, params: { apoiada: false } }),
    ...[[0.02, 1.04, 1.0], [0.16, 0.9, 1.02], [0.08, 1.02, 0.8]].map((p, k) => F(`mofo${k}`, 'esfera', p, [0.09, 0.07, 0.09], '#6fbf73', { aparece: T(21) + 0.5 + k * 0.2, params: { apoiada: false } }))],
  fluxos: [{ material: 'luz', origem: [0.1, 0.95, 0.9], destino: [0.1, 1.6, 0.9], taxa: 8, tamanho: 0.06, de: T(21), ate: TF(21) }],
  camera: { tipo: 'travelling', de: { pos: [0, 1.4, 4.4], olha: [-0.2, 1.1, 0.6] }, para: { pos: [0, 1.3, 3.4], olha: [-0.1, 1.05, 0.6] } },
  elementos: [etq('IDEIA 1: REMÉDIO', [0.5, 0.2], '#2fb344', { de: T(20), ate: T(21) })],
});
// 17. mas qual mofo? como separar? — monte de frutas mofadas
cena({
  inicio: T(22), ambiente: AMB('dia', 'terra'),
  objetos: [CAVERNA(), voce([0.2, 0, 0.8], { expressao: 'surpreso', gestos: [[T(22), TF(23), 'pensa']], emotes: [[T(22), TF(23), 'interrogacao']], lado: -1 }),
    ...Array.from({ length: 7 }, (_, k) => F(`fr${k}`, 'esfera', [-1.4 + (k % 4) * 0.35, 0, 1.2 + Math.floor(k / 4) * 0.35], [0.26, 0.24, 0.26], ['#d9a441', '#b5652e', '#9bbf4f', '#7a5a3a'][k % 4], { aparece: T(22) + k * 0.15 })),
    ...Array.from({ length: 7 }, (_, k) => F(`mf${k}`, 'esfera', [-1.4 + (k % 4) * 0.35 + 0.05, 0.16, 1.25 + Math.floor(k / 4) * 0.35], [0.1, 0.07, 0.1], ['#6fbf73', '#e8e8e8', '#3f7f6f', '#c9d96f'][k % 4], { aparece: T(22) + 0.4 + k * 0.15, anim: { pulsa: 0.08 } }))],
  fluxos: [{ material: 'poeira', origem: [-0.9, 0.3, 1.4], taxa: 4, tamanho: 0.08, subida: 0.3, de: T(22), ate: TF(23) }],
  camera: { tipo: 'fixa', pos: [-0.4, 1.4, 4.2], olha: [-0.5, 0.7, 1.1] },
});
// 18. Fleming 1928 — e mais de dez anos até virar remédio
cena({
  inicio: T(24), transicao: 'flash', ambiente: AMB('dia', 'terra'),
  objetos: [CAVERNA(), voce([-0.8, 0, 0.4], { expressao: 'triste', gestos: [[T(24), T(24) + 3.4, 'pensa']], emotes: [[T(24) + 0.3, T(24) + 3.4, 'interrogacao']], lado: 1 }),
    F('fruta', 'esfera', [0.1, 0, 1.0], [0.26, 0.24, 0.26], '#d9a441'), F('mofoG', 'esfera', [0.1, 0.14, 1.0], [0.12, 0.09, 0.12], '#6fbf73', { anim: { escala: [[T(24), 1], [T(24) + 3.4, 2.2]] } })],
  fluxos: [{ material: 'poeira', origem: [0.1, 0.3, 1.0], taxa: 3, tamanho: 0.07, subida: 0.3, de: T(24), ate: T(24) + 3.4 }],
  camera: { tipo: 'travelling', de: { pos: [0.8, 1.2, 4.2], olha: [-0.2, 0.9, 0.6] }, para: { pos: [0.4, 1.1, 3.6], olha: [-0.2, 0.9, 0.6] } },
  elementos: [etq('FLEMING · 1928', [0.5, 0.2], '#3d6fb6', { de: T(24) + 0.6, ate: T(24) + 3.4 })],
});
cena({
  inicio: T(24) + 3.4, ambiente: AMB('tarde'),
  objetos: [VILA(), voce([-0.6, 0, 1.4], { expressoes: [[T(24) + 3.4, 'triste']], emotes: [[T(24) + 3.6, TF(24), 'zzz']], lado: 1 }),
    { id: 'mam', asset: 'mamute', pos: [-12, 0, -3], params: { anda: [[T(24) + 3.4, TF(24) + 0.2]] }, movimentos: [{ de: T(24) + 3.4, ate: TF(24) + 0.2, para: [-4, -3.2] }] }],
  fluxos: [fumacaFogo(T(24) + 3.4, TF(24)), neveCai(T(24) + 3.4, TF(24), [-1, 1])],
  camera: { tipo: 'travelling', de: { pos: [1.5, 2.0, 9.5], olha: [-2.5, 1.6, -1] }, para: { pos: [0.5, 2.0, 9.0], olha: [-3, 1.6, -1.5] } },
  elementos: [etq('+10 ANOS PARA VIRAR REMÉDIO', [0.5, 0.2], '#e63946', { de: T(24) + 3.6, ate: TF(24) }), ico('relogio', T(24) + 3.6, TF(24), [0.78, 0.31], 0.15)],
});
// 19. ideia 2: metal — cobre só derrete a 1085 graus
cena({
  inicio: T(25), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.8, 0, 1.2], { expressoes: [[T(25), 'olhos_estrela'], [T(26), 'pensa']], gestos: [[T(25), T(26), 'segura'], [T(26), TF(26), 'pensa']], lado: 1 }),
    F('cobre', 'esfera', [-0.3, 0.95, 1.4], [0.24, 0.18, 0.2], '#c8743a', { params: { brilho: true, apoiada: false }, anim: { gira: 40 } })],
  fluxos: [fumacaFogo(T(25), TF(26)), { material: 'luz', origem: [-0.3, 0.95, 1.4], destino: [-0.3, 1.5, 1.4], taxa: 6, tamanho: 0.05, de: T(25), ate: TF(26) }],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.3, 4.2], olha: [-0.4, 1.0, 1.2] }, para: { pos: [0.2, 1.2, 3.5], olha: [-0.4, 1.0, 1.2] } },
  elementos: [etq('IDEIA 2: METAL', [0.5, 0.2], '#c8743a', { de: T(25), ate: T(26) })],
});
// 20. uma fogueira comum não chega lá
cena({
  inicio: T(27), ambiente: AMB('dia'),
  objetos: [VILA(), voce([0.6, 0, -1.8], { expressao: 'triste', emotes: [[T(27) + 0.5, TF(27), 'suor']], lado: 1 }),
    F('cobre', 'esfera', [2.6, 0.35, -3], [0.24, 0.18, 0.2], '#c8743a', { params: { brilho: true, apoiada: false } })],
  fluxos: [fumacaFogo(T(27), TF(27)), fagulhas(T(27), TF(27), FOGO_V, 16)],
  camera: { tipo: 'fixa', pos: [3.8, 1.2, 0.6], olha: [2.2, 0.6, -3] },
  elementos: [ico('x', T(27) + 0.4, TF(27), [0.75, 0.3])],
});
// 21. forno de barro, sopra ar a noite inteira — carvão, forno, ar
cena({
  inicio: T(28), ambiente: AMB('tarde'),
  objetos: [VILA({ fogueira: null }), { id: 'forno', asset: 'forno_barro', pos: [0, 0, 0] }, voce([-2.5, 0, 0.3], { fala: [[T(28) + 0.8, TF(28)]], expressao: 'gritando', gestos: [[T(28), TF(28), 'segura']], emotes: [[T(28) + 1.6, TF(28), 'suor']], lado: 1 })],
  fluxos: [{ material: 'ar', caminho: [[-2.2, 0.55, 0.1], [-0.8, 0.32, 0.05]], velocidade: 2.5, taxa: 18, tamanho: 0.08, de: T(28) + 0.8, ate: TF(28) },
    { material: 'fagulha', origem: [0, 1.6, 0], destino: [0, 2.8, 0], taxa: 20, tamanho: 0.05, dispersao: 0.15, de: T(28), ate: TF(28) }, { material: 'fumaca', origem: [0, 1.6, 0], taxa: 6, tamanho: 0.4, subida: 1.2, de: T(28), ate: TF(28) }],
  camera: { tipo: 'travelling', de: { pos: [-1.0, 1.6, 6.6], olha: [-1.1, 0.9, 0] }, para: { pos: [-1.0, 1.5, 5.8], olha: [-1.1, 0.9, 0] } },
});
// 22. a fumaça chama a tribo toda
cena({
  inicio: T(29), ambiente: AMB('tarde'),
  objetos: [VILA({ fogueira: null }), { id: 'forno', asset: 'forno_barro', pos: [0, 0, 0] },
    ...[0, 1, 2, 3].map((i) => homem(i, [-9 + i * 1.4, 0, -6 + (i % 2)], { corre: [[T(29), TF(29)]], expressao: 'surpreso', item: i % 2 ? 'tocha' : 'nenhum' }, { movimentos: [{ de: T(29), ate: TF(29), para: [-4.5 + i * 1.1, -3.2 + (i % 2)] }] }))],
  fluxos: [{ material: 'fumaca', origem: [0, 1.6, 0], taxa: 16, tamanho: 1.1, subida: 2.2, vento: 0.4, de: T(29), ate: TF(29) }, { material: 'fagulha', origem: [0, 1.6, 0], destino: [0, 3.4, 0], taxa: 18, tamanho: 0.06, dispersao: 0.2, de: T(29), ate: TF(29) }],
  camera: { tipo: 'travelling', de: { pos: [5, 3.2, 10], olha: [-2, 3.0, -2] }, para: { pos: [4.4, 4.2, 9.2], olha: [-2, 4.2, -2] } },
});
// 23. quase descoberto
cena({
  inicio: T(30), ambiente: AMB('tarde'),
  objetos: [VILA({ fogueira: null }), { id: 'forno', asset: 'forno_barro', pos: [0, 0, 0] }, voce([-0.9, 0, 1.4], { expressao: 'medo', gestos: [[T(30), TF(30), 'treme']], emotes: [[T(30), TF(30), 'suor']], lado: 1 }),
    homem(0, [3.2, 0, -1.4], { item: 'tocha', expressao: 'desconfiado', emotes: [[T(30) + 0.3, TF(30), 'interrogacao']], lado: -1 }, { movimentos: [{ de: T(30), ate: TF(30), para: [2.2, -0.8] }] })],
  fluxos: [{ material: 'fumaca', origem: [0, 1.6, 0], taxa: 8, tamanho: 0.6, subida: 1.4, de: T(30), ate: TF(30) }],
  camera: { tipo: 'fixa', pos: [-0.2, 1.5, 6.4], olha: [-0.2, 1.0, 0.4] },
  efeitos: [{ tipo: 'pretoebranco', de: T(30), ate: TF(30) + 0.1, zoom: 1.12 }],
  elementos: [ico('alerta', T(30) + 0.2, TF(30), [0.78, 0.3])],
});
// 24. ideia 3: a roda
cena({
  inicio: T(31), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), { id: 'roda', asset: 'roda_pedra', pos: [-2.6, 0, 1.2], giro: 90, movimentos: [{ de: T(31) + 0.2, ate: TF(31), para: [0.4, 1.2] }] },
    voce([-3.6, 0, 1.0], { anda: [[T(31) + 0.2, TF(31)]], expressao: 'olhos_estrela', gestos: [[T(31), TF(31), 'segura']], lado: 1 }, { movimentos: [{ de: T(31) + 0.2, ate: TF(31), para: [-0.6, 1.0] }] })],
  fluxos: [poeiraPe('roda', T(31) + 0.2, TF(31))],
  camera: { tipo: 'travelling', de: { pos: [-2.2, 1.3, 5.6], olha: [-2.2, 0.8, 1] }, para: { pos: [-0.6, 1.3, 5.6], olha: [-0.6, 0.8, 1] } },
  elementos: [etq('IDEIA 3: A RODA', [0.5, 0.2], '#3d6fb6'), img('roda', T(31) + 0.3, TF(31), [0.78, 0.3], 0.16)],
});
// 25. sem estrada e sem cavalo — a roda atola no mato
cena({
  inicio: T(32), ambiente: AMB('dia'),
  objetos: [VILA(), { id: 'roda', asset: 'roda_pedra', pos: [0.4, 0, 1.2], giro: 90, movimentos: [{ de: T(32), ate: T(32) + 0.8, para: [1.0, 1.2] }] },
    ...[[1.5, 1.0], [1.6, 1.6], [1.3, 0.6]].map(([x, z], k) => F(`mato${k}`, 'esfera', [x, -0.15, z], [0.9, 0.8, 0.7], k % 2 ? '#4f8f45' : '#5f9a4a')),
    F('pedra1', 'esfera', [1.35, -0.1, 1.25], [0.6, 0.5, 0.5], '#9a9286'),
    voce([-0.6, 0, 1.0], { anda: [[T(32), T(32) + 0.8]], expressoes: [[T(32), 'gritando'], [T(32) + 2.4, 'triste']], gestos: [[T(32) + 0.8, TF(32), 'segura']], emotes: [[T(32) + 1, TF(32), 'suor']], lado: 1 }, { movimentos: [{ de: T(32), ate: T(32) + 0.8, para: [0, 1.0] }] })],
  fluxos: [{ material: 'poeira', origem: [1.0, 0.15, 1.2], taxa: 8, tamanho: 0.3, subida: 0.4, de: T(32) + 0.8, ate: TF(32) }, { material: 'agua', origem: { ancora: 'voce', desloca: [0.25, 1.5, 0.1] }, destino: { ancora: 'voce', desloca: [0.45, 0.9, 0.2] }, taxa: 5, tamanho: 0.05, de: T(32) + 1, ate: TF(32) }],
  camera: { tipo: 'travelling', de: { pos: [0.4, 1.2, 5.0], olha: [0.4, 0.8, 1.1] }, para: { pos: [0.5, 1.1, 4.2], olha: [0.5, 0.7, 1.1] } },
  elementos: [ico('x', T(32) + 1.4, TF(32), [0.78, 0.3])],
});
// 26. brinquedos com rodinhas
cena({
  inicio: T(33), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), { id: 'brinq', asset: 'brinquedo_rodas', pos: [-1.0, 0, 1.6], giro: 90, params: { escala: 1.6 }, movimentos: [{ de: T(33) + 0.3, ate: TF(33), para: [0.8, 1.6] }] },
    voce([-1.8, 0, 1.2], { expressao: 'feliz', gestos: [[T(33), TF(33), 'aponta']], emotes: [[T(33) + 1, TF(33), 'brilho']], lado: 1 })],
  fluxos: [poeiraPe('brinq', T(33) + 0.3, TF(33))],
  camera: { tipo: 'travelling', de: { pos: [-0.4, 0.8, 3.6], olha: [-0.4, 0.45, 1.4] }, para: { pos: [0.2, 0.75, 3.4], olha: [0.2, 0.45, 1.4] } },
  elementos: [etq('MÉXICO ANTIGO: RODA SÓ EM BRINQUEDO', [0.5, 0.2], '#e9c46a')],
});
// 27. as crianças adoram
cena({
  inicio: T(34), ambiente: AMB('dia'),
  objetos: [VILA(), { id: 'brinq', asset: 'brinquedo_rodas', pos: [-1.8, 0, 1.4], giro: 90, params: { escala: 1.6 }, movimentos: [{ de: T(34), ate: TF(34), para: [1.6, 1.4] }] },
    crianca(0, [-1.0, 0, 1.2], { corre: [[T(34), TF(34)]], expressao: 'rindo', emotes: [[T(34), TF(34), 'coracao']] }, { movimentos: [{ de: T(34), ate: TF(34), para: [2.4, 1.2] }] }),
    crianca(1, [-2.8, 0, 0.6], { corre: [[T(34), TF(34)]], expressao: 'rindo', gestos: [[T(34), TF(34), 'bracos_cima']] }, { movimentos: [{ de: T(34), ate: TF(34), para: [0.6, 0.6] }] })],
  fluxos: [poeiraPe('cri0', T(34), TF(34)), poeiraPe('cri1', T(34), TF(34))],
  camera: { tipo: 'travelling', de: { pos: [-1.2, 1.1, 5.2], olha: [-0.6, 0.7, 1] }, para: { pos: [1.0, 1.1, 5.2], olha: [1.2, 0.7, 1] } },
});
// 28. o chefe olha desconfiado
cena({
  inicio: T(35), ambiente: AMB('dia'),
  objetos: [VILA(), chefe([0.2, 0, 1.0], { expressao: 'desconfiado', gestos: [[T(35), TF(35), 'maos_cintura']], emotes: [[T(35) + 0.5, TF(35), 'exclamacao']], lado: -1 }), crianca(0, [2.4, 0, -0.4], { expressao: 'rindo', gestos: [[T(35), TF(35), 'pula']] })],
  fluxos: [fumacaFogo(T(35), TF(35))],
  camera: { tipo: 'travelling', de: { pos: [0.3, 1.5, 3.9], olha: [0.2, 1.4, 1] }, para: { pos: [0.3, 1.55, 3.2], olha: [0.2, 1.45, 1] } },
  efeitos: [soco(T(35) + 0.4, TF(35) + 0.1, 1.1)],
});
// 29. ideia 4: plantar
cena({
  inicio: T(36), transicao: 'flash', ambiente: AMB('dia', 'terra'),
  objetos: [VILA(), voce([-0.4, 0, 1.0], { expressao: 'feliz', gestos: [[T(36), TF(36), 'cava']], lado: 1, item: 'pa' }), { id: 'cova', asset: 'monte', pos: [0.4, 0, 1.2], params: { material: 'terra', raio: 0.35, progress: 1 } }],
  fluxos: [{ material: 'terra', origem: [0.2, 0.4, 1.2], destino: [0.6, 0, 1.3], taxa: 14, tamanho: 0.06, de: T(36), ate: TF(36) }],
  camera: { tipo: 'fixa', pos: [0.6, 1.2, 4.2], olha: [0, 0.8, 1.0] },
  elementos: [etq('IDEIA 4: PLANTAR', [0.5, 0.2], '#2fb344'), img('milho', T(36) + 0.4, TF(36), [0.78, 0.3], 0.16)],
});
// 30. milho era um capinzinho com espiga do tamanho de um dedo
cena({
  inicio: T(37), ambiente: AMB('dia', 'terra'),
  objetos: [VILA(), voce([-0.55, 0, 0.9], { expressao: 'surpreso', gestos: [[T(37), TF(37), 'aponta']], lado: 1 }),
    F('talo', 'cilindro', [0.2, 0, 1.3], [0.03, 0.7, 0.03], '#7fa24a', { aparece: T(37) + 0.2 }),
    ...[0, 1, 2].map((k) => F(`folhaM${k}`, 'cone', [0.2 + (k - 1) * 0.06, 0.15 + k * 0.15, 1.3], [0.05, 0.4, 0.05], '#8fb052', { aparece: T(37) + 0.3 + k * 0.1 })),
    F('espiga', 'capsula', [0.2, 0.7, 1.3], [0.05, 0.14, 0.05], '#c9a24a', { aparece: T(37) + 1.2, anim: { pulsa: 0.1 } })],
  fluxos: [{ material: 'luz', origem: [0.2, 0.78, 1.3], destino: [0.2, 1.1, 1.3], taxa: 6, tamanho: 0.04, de: T(37) + 1.2, ate: TF(37) }],
  camera: { tipo: 'travelling', de: { pos: [0.1, 1.0, 3.0], olha: [0, 0.65, 1.1] }, para: { pos: [0.2, 0.8, 2.3], olha: [0.15, 0.6, 1.2] } },
  elementos: [etq('MILHO SELVAGEM (TEOSINTO)', [0.5, 0.2], '#c9a24a', { de: T(37) + 0.6, ate: TF(37) }), { tipo: 'seta', direcao: 'baixo', ancora: 'espiga', alturaRel: 1, dy: -0.06, tamanho: 0.1, pulsa: true, de: T(37) + 1.3, ate: TF(37) }],
});
// 31. milhares de anos — você não tem esse tempo
cena({
  inicio: T(38), ambiente: AMB('tarde', 'terra'),
  objetos: [VILA(), voce([-0.7, 0, 1.0], { expressoes: [[T(38), 'triste'], [T(39), 'medo']], emotes: [[T(38) + 0.3, T(39), 'zzz'], [T(39), TF(39), 'lagrima']], lado: 1 }),
    F('talo', 'cilindro', [0.2, 0, 1.3], [0.03, 0.7, 0.03], '#7fa24a', { anim: { escala: [[T(38), 1], [TF(39), 1.15]] } }), F('espiga', 'capsula', [0.2, 0.7, 1.3], [0.05, 0.14, 0.05], '#c9a24a')],
  fluxos: [neveCai(T(38), TF(39), [0, 1]), { material: 'vapor', origem: [0.2, 0.2, 1.3], taxa: 2, tamanho: 0.15, subida: 0.4, de: T(38), ate: TF(39) }],
  camera: { tipo: 'travelling', de: { pos: [0.1, 1.2, 4.0], olha: [-0.2, 0.9, 1] }, para: { pos: [0, 1.15, 3.4], olha: [-0.2, 0.9, 1] } },
  elementos: [ico('relogio', T(38) + 0.3, TF(39), [0.78, 0.3], 0.16)],
  efeitos: [{ tipo: 'pretoebranco', de: T(39), ate: TF(39) + 0.3, zoom: 1.1 }],
});

// =============== CAPÍTULO: A ARMA SECRETA ===============
// 32. então tudo é inútil? NÃO.
cena({
  inicio: T(40), transicao: 'fade', ambiente: AMB('dia'),
  objetos: [VILA(), voce([18.4, 0, 2.0], { expressoes: [[T(40), 'triste'], [T(41), 'olhos_estrela']], gestos: [[T(41), TF(41) + 0.3, 'bracos_cima']], emotes: [[T(40), T(41), 'lagrima'], [T(41), TF(41) + 0.3, 'lampada']], lado: 1 })],
  fluxos: [{ material: 'agua', caminho: [[24.5, 0.15, -6], [24.5, 0.15, 8]], velocidade: 1.5, taxa: 10, tamanho: 0.08, de: T(40), ate: TF(41) + 0.3 }, { material: 'luz', origem: [18.4, 1.9, 2], destino: [18.4, 2.6, 2], taxa: 10, tamanho: 0.08, de: T(41), ate: TF(41) + 0.3 }],
  camera: { tipo: 'travelling', de: { pos: [16.2, 1.7, 7.4], olha: [19.6, 1.0, 0.6] }, para: { pos: [16.6, 1.6, 6.2], olha: [19.4, 1.0, 0.8] } },
});
// 33. a arma secreta: germes
cena({
  inicio: T(42), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), F('gota', 'esfera', [22.8, 1.4, 1.6], [1.6, 1.6, 1.6], '#7fc8f0', { opacidade: 0.45, params: { apoiada: false }, anim: { oscila: { eixo: 'y', amp: 0.06, freq: 0.6 } } }),
    ...Array.from({ length: 6 }, (_, k) => F(`germe${k}`, 'capsula', [22.8 + Math.cos(k) * 0.45, 1.4 + Math.sin(k * 2.1) * 0.4, 1.6 + Math.sin(k) * 0.3], [0.14, 0.32, 0.14], ['#7bd389', '#a3d977', '#5fbf8f'][k % 3], { aparece: T(42) + 0.6 + k * 0.25, params: { apoiada: false }, anim: { gira: 60 + k * 20, eixo: k % 2 ? 'z' : 'x', oscila: { eixo: 'x', amp: 0.05, freq: 1 + k * 0.2 } } }))],
  fluxos: [{ material: 'bolha', origem: [22.8, 0.8, 1.6], destino: [22.8, 2.2, 1.6], taxa: 6, tamanho: 0.06, dispersao: 0.4, de: T(42), ate: TF(42) }],
  camera: { tipo: 'travelling', de: { pos: [22.8, 1.5, 5.0], olha: [22.8, 1.4, 1.6] }, para: { pos: [22.8, 1.45, 3.8], olha: [22.8, 1.4, 1.6] } },
  elementos: [img('germe', T(42) + 2.6, TF(42), [0.5, 0.28], 0.26)],
});
// 34. Semmelweis, 1847 — lavar as mãos antes dos partos
const HOSP = (de, ate, extras = [], camera = null) => ({
  ambiente: AMB('nublado', 'piso', 'interior'),
  objetos: [
    ...[-2.4, 0, 2.4].map((x, k) => F(`cama${k}`, 'caixa', [x, 0, -2.4], [1.0, 0.5, 2.0], '#f2efe6')),
    ...[-2.4, 0, 2.4].map((x, k) => F(`trav${k}`, 'capsula', [x, 0.5, -3.1], [0.6, 0.18, 0.3], '#ffffff')),
    F('mesa', 'caixa', [0.9, 0, 0.6], [0.8, 0.8, 0.5], '#8a5a30'), F('bacia', 'cilindro', [0.9, 0.8, 0.6], [0.55, 0.14, 0.55], '#e8eef2', { params: { brilho: true } }),
    { id: 'janela', asset: 'quadro', pos: [0, 2.6, -3.9], params: { largura: 1.4, altura: 1.0, estilo: 1 } },
    ...extras,
  ],
  camera,
});
cena({
  inicio: T(43), transicao: 'flash',
  ...HOSP(T(43), TF(43), [
    semmel([0.2, 0, 0.9], { expressao: 'convencido', gestos: [[T(43), T(43) + 3.2, 'segura'], [T(43) + 3.2, TF(43), 'aponta']], lado: 1 }),
    medico(0, [-1.4, 0, 0.2], { expressao: 'desconfiado', lado: 1 }, { movimentos: [{ de: T(43) + 3.4, ate: TF(43), para: [-0.6, 0.5] }] }), medico(1, [2.2, 0, 0.0], { expressao: 'surpreso', lado: -1 })],
  { tipo: 'travelling', de: { pos: [0.4, 1.6, 6.4], olha: [0.4, 1.1, 0] }, para: { pos: [0.6, 1.4, 5.0], olha: [0.6, 1.0, 0.3] } }),
  fluxos: [{ material: 'agua', origem: [1.2, 1.5, 0.6], destino: [0.9, 0.9, 0.6], taxa: 30, tamanho: 0.05, dispersao: 0.05, de: T(43) + 0.4, ate: TF(43) }, { material: 'bolha', origem: [0.9, 0.95, 0.6], destino: [0.9, 1.3, 0.6], taxa: 6, tamanho: 0.05, dispersao: 0.15, de: T(43), ate: TF(43) }],
  elementos: [etq('VIENA · 1847 · SEMMELWEIS', [0.5, 0.2], '#3d6fb6', { de: T(43) + 0.3, ate: T(43) + 3.3 })],
});
// 35. mortes despencam para ~1% — barra vermelha encolhendo
cena({
  inicio: T(44),
  ...HOSP(T(44), TF(44), [
    semmel([-0.9, 0, 1.4], { expressao: 'feliz', gestos: [[T(44), TF(44), 'aponta']], lado: 1 }),
    F('barra', 'caixa', [0.25, 0, 1.2], [0.5, 1.4, 0.3], '#e63946', { aparece: T(44) + 0.2 }),
    F('barra2', 'caixa', [1.05, 0, 1.2], [0.5, 0.16, 0.3], '#2fb344', { aparece: T(44) + 1.6, anim: { pulsa: 0.08 } })],
  { tipo: 'fixa', pos: [0.1, 1.3, 7.4], olha: [0.1, 0.85, 1.0] }),
  fluxos: [{ material: 'fagulha', origem: [1.05, 0.25, 1.2], destino: [1.05, 0.9, 1.2], taxa: 14, tamanho: 0.05, de: T(44) + 1.6, ate: TF(44) }],
  elementos: [{ tipo: 'seta', direcao: 'direita', pos: [0.6, 0.42], tamanho: 0.1, de: T(44) + 1.4, ate: TF(44) }],
  textos: [{ texto: 'MORTES DE MÃES: ~1%', de: T(44) + 0.5, ate: TF(44), estilo: 'destaque' }],
});
// 36. e mesmo assim riram dele
cena({
  inicio: T(45),
  ...HOSP(T(45), TF(45), [
    semmel([0, 0, 0.9], { expressao: 'triste', emotes: [[T(45), TF(45), 'suor']], lado: 1 }),
    medico(0, [-1.6, 0, 0.6], { expressao: 'rindo', gestos: [[T(45), TF(45), 'aponta']], lado: 1 }), medico(1, [1.6, 0, 0.5], { expressao: 'rindo', gestos: [[T(45), TF(45), 'pula']], lado: -1 }), medico(2, [2.4, 0, -0.6], { expressao: 'rindo', gestos: [[T(45), TF(45), 'maos_cintura']], lado: -1 })],
  { tipo: 'travelling', de: { pos: [0, 1.4, 5.2], olha: [0, 1.0, 0.5] }, para: { pos: [0, 1.3, 4.4], olha: [0, 1.0, 0.6] } }),
  fluxos: [{ material: 'vapor', origem: [0, 2.0, 0.9], taxa: 3, tamanho: 0.2, subida: 0.4, de: T(45), ate: TF(45) }],
  efeitos: [{ tipo: 'pretoebranco', de: T(45), ate: TF(45) + 0.2, zoom: 1.1 }],
});
// 37. você não explica nada. só faz.
cena({
  inicio: T(46), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), voce([-2.0, 0, 1.0], { anda: [[T(46), TF(47)]], expressao: 'convencido', gestos: [[T(46), TF(47), 'segura']], lado: 1 }, { movimentos: [{ de: T(46), ate: TF(47), para: [1.4, 0.4] }] }),
    F('pote', 'cilindro', [-1.55, 0.6, 1.25], [0.34, 0.34, 0.34], '#b8683c', { params: { apoiada: false }, anim: { pos: [[T(46), [-1.55, 0.6, 1.25]], [TF(47), [1.85, 0.6, 0.65]]] } }),
    homem(1, [2.6, 0, -1.4], { expressao: 'desconfiado', lado: -1 })],
  fluxos: [fumacaFogo(T(46), TF(47)), { material: 'agua', origem: { ancora: 'pote', desloca: [0, 0.35, 0] }, destino: { ancora: 'pote', desloca: [0.1, 0, 0.1] }, taxa: 4, tamanho: 0.04, de: T(46), ate: TF(47) }],
  camera: { tipo: 'travelling', de: { pos: [-1.6, 1.4, 5.6], olha: [-1.0, 1.0, 0.6] }, para: { pos: [0.8, 1.4, 5.2], olha: [1.0, 1.0, 0.4] } },
  elementos: [ico('proibido', T(46) + 0.3, T(47), [0.78, 0.3], 0.15)],
});
// 38. ferve a água escondido
cena({
  inicio: T(48), ambiente: AMB('tarde'),
  objetos: [VILA(), F('pote', 'cilindro', [2.6, 0.5, -3], [0.6, 0.5, 0.6], '#b8683c'), voce([1.5, 0, -1.2], { expressao: 'desconfiado', gestos: [[T(48), TF(48), 'segura']], emotes: [[T(48) + 0.4, TF(48), 'suor']], lado: 1 })],
  fluxos: [{ material: 'vapor', origem: [2.6, 1.05, -3], taxa: 10, tamanho: 0.25, subida: 0.9, de: T(48), ate: TF(48) }, { material: 'bolha', origem: [2.6, 1.0, -3], destino: [2.6, 1.3, -3], taxa: 14, tamanho: 0.05, dispersao: 0.12, de: T(48), ate: TF(48) }],
  camera: { tipo: 'fixa', pos: [3.0, 1.7, 3.2], olha: [2.1, 0.9, -2.0] },
  elementos: [img('agua', T(48) + 0.3, TF(48), [0.78, 0.3], 0.15), img('fogo', T(48) + 0.6, TF(48), [0.22, 0.3], 0.15)],
});
// 39. necessidades longe do rio
cena({
  inicio: T(49), ambiente: AMB('dia'),
  objetos: [VILA(), voce([19.0, 0, 1.0], { anda: [[T(49), TF(49)]], expressao: 'convencido', emotes: [[T(49) + 0.4, TF(49), 'suor']], lado: -1 }, { movimentos: [{ de: T(49), ate: TF(49), para: [15.4, 0.4] }] }), ...moita('moitaR', 13.6, -0.4, 1.1)],
  fluxos: [{ material: 'agua', caminho: [[24.5, 0.15, -6], [24.5, 0.15, 8]], velocidade: 1.5, taxa: 10, tamanho: 0.08, de: T(49), ate: TF(49) }, poeiraPe('voce', T(49), TF(49))],
  camera: { tipo: 'travelling', de: { pos: [19.8, 2.0, 7.6], olha: [18.2, 0.9, 0.6] }, para: { pos: [17.6, 2.0, 7.4], olha: [15.8, 0.9, 0.4] } },
  elementos: [img('rio', T(49), TF(49), [0.78, 0.3], 0.15), { tipo: 'seta', direcao: 'esquerda', pos: [0.45, 0.3], tamanho: 0.18, de: T(49) + 0.3, ate: TF(49) }],
});
// 40. cinza + água + gordura = sabão
cena({
  inicio: T(50), transicao: 'flash', ambiente: AMB('tarde'),
  objetos: [VILA(), F('pote', 'cilindro', [2.6, 0.5, -3], [0.6, 0.5, 0.6], '#b8683c'), voce([1.4, 0, -1.9], { expressao: 'convencido', gestos: [[T(50), TF(51), 'cava']], lado: 1 }),
    F('colher', 'cilindro', [2.45, 0.85, -2.9], [0.05, 0.8, 0.05], '#6b4423', { anim: { oscila: { eixo: 'x', amp: 0.08, freq: 1.4 } } }),
    F('barra_sabao', 'caixa', [2.6, 1.45, -3], [0.32, 0.16, 0.2], '#f3e3a6', { aparece: T(51), anim: { gira: 90 }, params: { apoiada: false } })],
  fluxos: [{ material: 'bolha', origem: [2.6, 1.0, -3], destino: [2.6, 1.5, -3], taxa: 18, tamanho: 0.06, dispersao: 0.15, de: T(50), ate: TF(51) }, { material: 'vapor', origem: [2.6, 0.9, -3], taxa: 6, tamanho: 0.25, subida: 0.6, de: T(50), ate: T(51) }, { material: 'fagulha', origem: [2.6, 1.0, -3], destino: [2.6, 1.8, -3], taxa: 20, tamanho: 0.06, de: T(51), ate: TF(51) + 0.3 }],
  camera: { tipo: 'travelling', de: { pos: [3.0, 1.6, 2.6], olha: [2.0, 0.9, -2.5] }, para: { pos: [2.9, 1.5, 1.8], olha: [2.0, 0.9, -2.5] } },
});

// =============== CAPÍTULO: O TESTE ===============
// 41. uma criança se machuca feio
cena({
  inicio: T(52), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), F('pedraQ', 'esfera', [0.6, -0.1, 0.6], [0.8, 0.5, 0.6], '#9a9286'),
    crianca(0, [-1.6, 0, 1.0], { corre: [[T(52), T(52) + 1.0]], expressoes: [[T(52), 'rindo'], [T(52) + 1.0, 'triste']], gestos: [[T(52) + 1.0, TF(52), 'cai']], emotes: [[T(52) + 1.2, TF(52), 'lagrima']] }, { movimentos: [{ de: T(52), ate: T(52) + 1.0, para: [0.0, 1.0] }] })],
  fluxos: [poeiraPe('cri0', T(52), T(52) + 1.0), { material: 'poeira', origem: [0.1, 0.2, 1.0], taxa: 14, tamanho: 0.3, subida: 0.4, de: T(52) + 1.0, ate: T(52) + 1.6 }],
  camera: { tipo: 'travelling', de: { pos: [-0.4, 1.3, 5.6], olha: [-0.4, 0.6, 1] }, para: { pos: [0.1, 1.2, 5.0], olha: [0.1, 0.45, 1] } },
  efeitos: [{ tipo: 'tremor', de: T(52) + 1.0, ate: T(52) + 1.4, intensidade: 0.5 }, { tipo: 'pretoebranco', de: T(52) + 1.1, ate: TF(52) + 0.2, zoom: 1.08 }],
  elementos: [img('ferida', T(52) + 1.2, TF(52), [0.78, 0.3], 0.16)],
});
// 42. todo mundo olha para você — a culpa é sua
cena({
  inicio: T(53), ambiente: AMB('dia'),
  objetos: [VILA(), voce([0, 0, 1.6], { expressao: 'medo', gestos: [[T(53), TF(54), 'treme']], emotes: [[T(53) + 0.3, TF(54), 'suor']], lado: 1 }),
    chefe([-2.0, 0, -0.6], { expressoes: [[T(53), 'desconfiado'], [T(54), 'furioso']], gestos: [[T(54), TF(54), 'aponta']], emotes: [[T(54), TF(54), 'raiva']], lado: 1 }),
    ...[0, 1, 2].map((i) => homem(i, [1.4 + i * 1.0, 0, -1.2 - (i % 2) * 0.8], { expressao: 'desconfiado', emotes: [[T(53) + 0.2 + i * 0.2, TF(53), 'exclamacao']], lado: -1, item: i === 1 ? 'tocha' : 'nenhum' }, { movimentos: [{ de: T(53), ate: T(53) + 1.2, para: [1.0 + i * 0.9, -0.6 - (i % 2) * 0.6] }] }))],
  fluxos: [fumacaFogo(T(53), TF(54))],
  camera: { tipo: 'travelling', de: { pos: [0, 1.6, 6.2], olha: [0, 1.1, 0.4] }, para: { pos: [0, 1.5, 4.8], olha: [0, 1.1, 0.6] } },
  efeitos: [soco(T(54), TF(54) + 0.1, 1.12)],
  elementos: [ico('alerta', T(54) + 0.2, TF(54), [0.8, 0.3], 0.15)],
});
// 43. lava a ferida com água fervida e sabão
cena({
  inicio: T(55), ambiente: AMB('dia'),
  objetos: [VILA(), crianca(0, [0.6, 0, 1.0], { expressao: 'triste', emotes: [[T(55), TF(55), 'lagrima']], lado: -1 }), voce([-0.5, 0, 1.0], { expressao: 'convencido', gestos: [[T(55), TF(55), 'segura']], lado: 1 }),
    F('pote', 'cilindro', [-0.1, 0, 1.5], [0.36, 0.3, 0.36], '#b8683c')],
  fluxos: [{ material: 'agua', origem: [-0.1, 0.9, 1.3], destino: [0.5, 0.35, 1.1], taxa: 30, tamanho: 0.045, arco: 0.3, de: T(55) + 0.3, ate: TF(55) }, { material: 'bolha', origem: [0.5, 0.4, 1.1], destino: [0.5, 0.9, 1.1], taxa: 10, tamanho: 0.05, de: T(55) + 0.8, ate: TF(55) }],
  camera: { tipo: 'fixa', pos: [0.05, 1.3, 5.8], olha: [0.05, 0.8, 1.1] },
  elementos: [seq(T(55), TF(55), [{ img: 'agua', palavra: 'água' }, { img: 'sabao', palavra: 'sabão' }])],
});
// 44. os dias passam (entardece) — e a ferida sara (amanhece)
cena({
  inicio: T(56), transicao: 'fade', ambiente: AMB('tarde'),
  objetos: [VILA(), crianca(0, [0.4, 0, 0.6], { expressao: 'neutro', emotes: [[T(56), TF(56), 'zzz']] })],
  fluxos: [fumacaFogo(T(56), TF(56)), fagulhas(T(56), TF(56))],
  camera: { tipo: 'travelling', de: { pos: [6, 3, 9], olha: [1, 1, -2] }, para: { pos: [3, 3, 9], olha: [1, 1, -2] } },
  elementos: [ico('relogio', T(56), TF(56), [0.5, 0.28], 0.18)],
});
cena({
  inicio: T(57), transicao: 'flash', ambiente: AMB('dia'),
  objetos: [VILA(), crianca(0, [0.4, 0, 1.2], { expressao: 'rindo', gestos: [[T(57), TF(57), 'pula']], emotes: [[T(57), TF(57), 'brilho']] }), voce([-1.0, 0, 1.0], { expressao: 'feliz', lado: 1 })],
  fluxos: [{ material: 'fagulha', origem: [0.4, 0.4, 1.2], destino: [0.4, 1.4, 1.2], taxa: 18, tamanho: 0.05, de: T(57), ate: TF(57) }],
  camera: { tipo: 'fixa', pos: [-0.3, 1.3, 6.0], olha: [-0.3, 0.9, 1] },
  elementos: [ico('v', T(57) + 0.2, TF(57), [0.78, 0.3])],
});
// 45. o chefe chega perto, encara... e entrega carne
cena({
  inicio: T(58), ambiente: AMB('dia'),
  objetos: [VILA(), voce([-0.6, 0, 1.2], { expressoes: [[T(58), 'medo'], [T(59) + 0.6, 'olhos_estrela']], gestos: [[T(58), T(59), 'treme'], [T(59) + 0.6, TF(59), 'segura']], emotes: [[T(58) + 0.5, T(59), 'suor'], [T(59) + 0.7, TF(59), 'coracao']], lado: 1 }),
    chefe([2.6, 0, 0.6], { anda: [[T(58), T(58) + 1.4]], expressoes: [[T(58), 'desconfiado'], [T(59), 'neutro']], gestos: [[T(59), TF(59), 'segura']], lado: -1 }, { movimentos: [{ de: T(58), ate: T(58) + 1.4, para: [0.6, 1.0] }] }),
    F('carne', 'capsula', [0.35, 0.95, 1.3], [0.16, 0.42, 0.16], '#a0412d', { aparece: T(59), anim: { pos: [[T(59), [0.35, 0.95, 1.35]], [T(59) + 0.7, [-0.2, 0.95, 1.4]]], giro: [[T(59), 90], [TF(59), 90]], eixo: 'z' }, params: { apoiada: false } })],
  fluxos: [poeiraPe('chefe', T(58), T(58) + 1.4), { material: 'vapor', origem: { ancora: 'carne', desloca: [0, 0.1, 0] }, taxa: 4, tamanho: 0.12, subida: 0.5, de: T(59), ate: TF(59) }],
  perto: true,
  camera: { tipo: 'travelling', de: { pos: [0.6, 1.5, 5.2], olha: [0.6, 1.2, 1] }, para: { pos: [0.1, 1.4, 4.0], olha: [0.0, 1.15, 1.1] } },
  elementos: [img('carne', T(59) + 0.3, TF(59), [0.5, 0.27], 0.2)],
  efeitos: [{ tipo: 'zoom', de: T(58), ate: T(59), para: 1.12 }],
});
// 46. o segredo: ser útil sem assustar — festa em volta do fogo
cena({
  inicio: T(60), transicao: 'flash', ambiente: AMB('tarde'),
  objetos: [VILA(), voce([1.4, 0, -1.0], { expressao: 'rindo', gestos: [[T(60), TF(61), 'bracos_cima']], lado: 1 }), chefe([3.8, 0, -1.4], { expressao: 'feliz', gestos: [[T(60), TF(61), 'maos_cintura']], lado: -1 }),
    crianca(0, [2.6, 0, -0.6], { expressao: 'rindo', gestos: [[T(60), TF(61), 'pula']] }), crianca(1, [0.6, 0, -2.4], { expressao: 'rindo', gestos: [[T(60), TF(61), 'pula']] }),
    homem(0, [4.4, 0, -3.6], { expressao: 'feliz', gestos: [[T(60), TF(61), 'bracos_cima']], lado: -1 }), homem(1, [1.0, 0, -4.2], { expressao: 'rindo', item: 'tocha', lado: 1 })],
  fluxos: [fumacaFogo(T(60), TF(61)), fagulhas(T(60), TF(61), FOGO_V, 18)],
  camera: { tipo: 'travelling', de: { pos: [3.0, 1.8, 6.4], olha: [2.6, 1.0, -2] }, para: { pos: [1.6, 2.2, 5.6], olha: [2.6, 1.0, -2] } },
  textos: [{ texto: 'SER ÚTIL SEM ASSUSTAR', de: T(61), ate: TF(61) + 0.1, estilo: 'destaque' }],
});

// =============== GANCHO PARA A PARTE 2 ===============
// 47. naquela noite, os óculos escondido
cena({
  inicio: T(62), transicao: 'fade', ambiente: AMB('tarde'),
  objetos: [VILA(), voce([7.4, 0, -2.6], { expressoes: [[T(62), 'desconfiado'], [T(62) + 1.6, 'olhos_estrela']], gestos: [[T(62), T(62) + 1.6, 'segura']], emotes: [[T(62) + 1.8, TF(62), 'estrelas']], lado: -1 }, {}, 'oculos')],
  fluxos: [fumacaFogo(T(62), TF(62)), { material: 'luz', origem: [7.4, 4.5, -2.6], destino: [7.4, 6.5, -2.6], taxa: 6, tamanho: 0.08, dispersao: 2, de: T(62), ate: TF(62) }],
  camera: { tipo: 'travelling', de: { pos: [6.6, 1.3, 1.6], olha: [7.6, 1.2, -3] }, para: { pos: [6.9, 1.35, 0.8], olha: [7.6, 1.25, -3] } },
  elementos: [img('oculos', T(62) + 1.4, TF(62), [0.75, 0.3], 0.16)],
});
// 48. e alguém vê — o curandeiro
cena({
  inicio: T(63), ambiente: AMB('tarde'),
  objetos: [VILA(), F('pedraC', 'esfera', [3.2, -0.3, -1.0], [1.6, 1.4, 1.3], '#b3ab9c'), curandeiro([4.0, 0, -1.4], { expressoes: [[T(63), 'surpreso'], [T(64), 'desconfiado']], emotes: [[T(63) + 0.2, TF(64), 'exclamacao']], lado: 1 }, { movimentos: [{ de: T(63), ate: T(63) + 0.6, para: [4.3, -1.3] }] }),
    voce([7.4, 0, -2.6], { expressao: 'feliz', lado: -1 }, {}, 'oculos')],
  fluxos: [{ material: 'fumaca', origem: { ancora: 'cura', desloca: [0.4, 1.8, 0] }, taxa: 3, tamanho: 0.16, subida: 0.7, de: T(63), ate: TF(64) }],
  camera: { tipo: 'travelling', de: { pos: [3.0, 1.5, 4.2], olha: [4.6, 1.2, -1.6] }, para: { pos: [3.4, 1.45, 3.4], olha: [4.6, 1.2, -1.6] } },
  efeitos: [soco(T(63), T(63) + 0.6, 1.12)],
  elementos: [etq('O CURANDEIRO', [0.5, 0.2], '#e63946', { de: T(64), ate: TF(64) + 0.1 })],
});
// 49. para ele, você é um bruxo
cena({
  inicio: T(65), ambiente: AMB('tarde'),
  objetos: [VILA(), curandeiro([0.3, 0, 1.2], { expressao: 'furioso', gestos: [[T(65), TF(65), 'aponta']], emotes: [[T(65) + 0.2, TF(65), 'raiva']], lado: 1 })],
  fluxos: [{ material: 'fumaca', origem: { ancora: 'cura', desloca: [0.4, 1.8, 0] }, taxa: 3, tamanho: 0.16, subida: 0.8, de: T(65), ate: TF(65) }, { material: 'fagulha', origem: { ancora: 'cura', desloca: [0.4, 1.9, 0] }, destino: { ancora: 'cura', desloca: [0.4, 2.8, 0] }, taxa: 12, tamanho: 0.05, de: T(65), ate: TF(65) }],
  camera: { tipo: 'fixa', pos: [0.4, 1.4, 5.0], olha: [0.3, 1.15, 1.2] },
  efeitos: [{ tipo: 'tremor', de: T(65) + 0.6, ate: TF(65), intensidade: 0.45 }],
  textos: [{ texto: 'BRUXO!', de: T(65) + 0.4, ate: TF(65) + 0.1, estilo: 'destaque' }],
});
// 50. na parte dois, ele vai tentar provar
cena({
  inicio: T(66), transicao: 'flash', ambiente: AMB('tarde'),
  objetos: [VILA(), curandeiro([-0.4, 0, 1.0], { expressao: 'convencido', gestos: [[T(66), TF(66), 'segura']], lado: 1 }, { movimentos: [{ de: T(66), ate: TF(66), para: [0.2, 1.2] }] }),
    voce([4.2, 0, -2.4], { expressao: 'feliz', lado: -1 }, {}, 'oculos')],
  fluxos: [{ material: 'fumaca', origem: { ancora: 'cura', desloca: [0.4, 1.8, 0] }, taxa: 3, tamanho: 0.16, subida: 0.8, de: T(66), ate: TF(66) }, fagulhas(T(66), TF(66))],
  camera: { tipo: 'travelling', de: { pos: [-1.6, 1.5, 4.6], olha: [0.8, 1.1, -0.4] }, para: { pos: [-1.2, 1.5, 3.8], olha: [0.8, 1.1, -0.4] } },
  textos: [{ texto: 'CONTINUA NA PARTE 2 →', de: T(66) + 0.2, ate: TF(66) + 0.1, estilo: 'destaque' }],
});
// 51. pergunta final
cena({
  inicio: T(67), ambiente: AMB('tarde'),
  objetos: [VILA(), voce([1.0, 0, -1.4], { expressao: 'desconfiado', gestos: [[T(67), DUR, 'pensa']], emotes: [[T(67) + 0.5, DUR, 'interrogacao']], lado: 1 }, {}, 'oculos'), curandeiro([-3.2, 0, -3.6], { expressao: 'desconfiado', lado: 1 })],
  fluxos: [fumacaFogo(T(67), DUR), fagulhas(T(67), DUR)],
  camera: { tipo: 'travelling', de: { pos: [1.4, 1.4, 4.4], olha: [1.0, 1.1, -1.4] }, para: { pos: [1.3, 1.35, 3.6], olha: [1.0, 1.1, -1.4] } },
  textos: [{ texto: 'VOCÊ CONTARIA A VERDADE OU CONTINUARIA ESCONDENDO?', de: T(67) + 0.2, ate: DUR, estilo: 'pergunta' }],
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
// ---------- costura ----------
costurar(cenas, DUR);
// sequências que atravessam cortes
distribuir(cenas, 'elementos', [
  seq(T(4), TF(8), [{ img: 'camiseta', palavra: 'camiseta' }, { img: 'pele', palavra: 'pele', sinal: '→' }, { img: 'oculos', palavra: 'óculos', sinal: '+' }]),
  seq(T(21), TF(21) + 0.2, [{ img: 'mofo', palavra: 'mofo' }, { img: 'penicilina', palavra: 'penicilina', sinal: '→' }]),
  seq(T(26), TF(28), [{ img: 'cobre', palavra: 'cobre' }, { img: 'fogo', palavra: 'graus', sinal: '+' }, { img: 'forno', palavra: 'forno', sinal: '+' }, { img: 'ar', palavra: 'ar', sinal: '+' }]),
  seq(T(43) + 3.3, TF(43), [{ img: 'maos', palavra: 'mãos' }, { img: 'agua', palavra: 'lavarem', em: T(43) + 3.6 }]),
  seq(T(50), TF(51) + 0.3, [{ img: 'cinza', palavra: 'cinza' }, { img: 'agua', palavra: 'água' }, { img: 'gordura', palavra: 'gordura' }, { img: 'sabao', palavra: 'sabão', sinal: '=', destaque: true }], { sinal: '+' }),
]);
liberarPaisagens(limitarAoIntervalo(cenas));

const sb = {
  versao: 1,
  titulo: 'E se você acordasse na era das cavernas — Parte 1',
  formato: { largura: 1080, altura: 1920, fps: 30 },
  duracao: DUR,
  audio: 'narracao.wav',
  palavras: 'palavras.json',
  legendas: {
    ativo: true, estilo: 'dinamico', palavrasPorBloco: 3, corDestaque: '#ffd60a', posicaoY: 0.66,
    enfase: ['caverna', 'quarenta', 'descobrir', 'estranho', 'esquisito', 'tira', 'esconde', 'mudo', 'burros', 'cérebro', 'mata', 'útil', 'bruxo', 'remédio', 'penicilina', 'mofo', 'Fleming', 'metal', 'cobre', 'graus', 'descoberto', 'roda', 'brinquedos', 'desconfiado', 'plantar', 'milho', 'dedo', 'inútil', 'germes', 'Semmelweis', 'mãos', 'riram', 'escondido', 'sabão', 'machuca', 'culpa', 'sara', 'carne', 'segredo', 'óculos', 'curandeiro', 'dois', 'verdade', 'escondendo'],
  },
  ambiente: AMB('dia'),
  cenas,
};
fs.writeFileSync(path.join(DIR, 'storyboard.json'), JSON.stringify(sb, null, 1));
console.log(`ok: ${cenas.length} cenas`);
