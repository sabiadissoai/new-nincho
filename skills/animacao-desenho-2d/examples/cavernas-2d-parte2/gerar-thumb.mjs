// Monta thumb/storyboard.json (1 cena, sem legenda) a partir das peças da parte 2.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = path.dirname(fileURLToPath(import.meta.url));
const MASC = JSON.parse(fs.readFileSync(path.join(DIR, '../../../config/mascote.json'), 'utf8')).params;
const PELE = { roupa: '#a8743f', calca: '#7a5030', detalhe: 'cinto', cor2: '#5a3a1e', oculos: false };
const D = 5;
const B = (id, variante, pos, params) => ({ id, asset: 'boneco2d', ...(variante ? { variante } : {}), pos, params: { lado: 1, ...params } });
const F = (id, tipo, pos, tamanho, cor, extra = {}) => { const { params = {}, ...r } = extra; return { id, asset: 'forma', pos, params: { tipo, tamanho, cor, ...params }, ...r }; };
const lente = [0.12, 1.02, 1.45], foco = [0.42, 0.25, 1.8];
const raios = [-1, 0, 1].map((k) => ({ material: 'luz', caminho: [[lente[0] + k * 0.45, lente[1] + 2.2, lente[2] + k * 0.1], [lente[0] + k * 0.08, lente[1], lente[2]], foco], velocidade: 2.4, taxa: 7, tamanho: 0.035, de: 0, ate: D }));
const cena = {
  inicio: 0, ambiente: { fundo: 'campo', chao: 'grama', horario: 'dia' },
  objetos: [
    { id: 'pais', asset: 'paisagem_era_gelo', pos: [0, 0, 0], params: {} },
    F('sol', 'esfera', [5, 13, -20], [3, 3, 3], '#ffe066', { params: { apoiada: false, emissivo: true } }),
    B('voce', null, [-0.35, 0, 1.2], { ...MASC, ...PELE, expressao: 'olhos_estrela', gestos: [[0, 99, 'segura']], emotes: [[0, 99, 'brilho']] }),
    F('lente', 'esfera', lente, [0.3, 0.3, 0.11], '#d6f2ff', { params: { apoiada: false, brilho: true }, opacidade: 0.8 }),
    { id: 'fogo', asset: 'fogueira_viva', pos: [0.45, 0, 1.85], params: { escala: 0.6 } },
    B('cura', 'velho', [1.15, 0, 0.5], { pele: '#b5774a', roupa: '#6a2e2a', calca: '#4a2a20', detalhe: 'lenco', cor2: '#f2c94c', cabelo: 'grisalho', corCabelo: '#d9d9d9', barba: true, chapeu: 'nenhum', expressao: 'surpreso', emotes: [[0, 99, 'exclamacao']], gestos: [[0, 99, 'bracos_cima']], seed: 33, oculos: false, lado: -1 }),
  ],
  fluxos: [...raios, { material: 'fagulha', origem: [0.45, 0.5, 1.85], destino: [0.45, 2.0, 1.85], taxa: 6, tamanho: 0.05, dispersao: 0.25, vida: 1, de: 0, ate: D }],
  camera: { tipo: 'fixa', pos: [0.35, 1.6, 6.9], olha: [0.35, 1.62, 1.0] },
  textos: [], elementos: [], fim: D,
};
const sb = { versao: 1, titulo: 'Thumb — Parte 2', formato: { largura: 1080, altura: 1920, fps: 30 }, duracao: D, palavras: 'palavras.json', legendas: { ativo: false }, ambiente: cena.ambiente, cenas: [cena] };
fs.writeFileSync(path.join(DIR, 'storyboard.json'), JSON.stringify(sb, null, 1));
console.log('ok thumb');
