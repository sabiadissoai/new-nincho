// Foto de perfil do canal Fatos Glocal: mascote 2D em cima de um globo 3D com pino no Brasil.
import fs from 'node:fs';
const R = 1.7;
const mascote = (extra = {}) => ({ id: 'mascote', asset: 'boneco2d', pos: [0.15, 2 * R - 0.06, 0.2], params: { pele: '#d9a066', roupa: '#ffd60a', calca: '#1f3b73', detalhe: 'lenco', cor2: '#e63946', chapeu: 'nenhum', cabelo: 'cacheado', corCabelo: '#2b1d14', oculos: true, bochecha: true, expressao: 'feliz', gestos: [[0, 2, 'aponta']], lado: -1, emotes: [[0, 2, 'lampada']], seed: 21, ...extra } });
const cenas = [
  { inicio: 0, fim: 1, ambiente: { fundo: 'campo', chao: 'grama', horario: 'dia' }, objetos: [{ id: 'globo', asset: 'globo', pos: [0, 0.05, 0], params: { raio: R, centro: [-2, -42], pino: [-12, -50] } }, mascote()], camera: { tipo: 'fixa', pos: [0, 2.1, 10.5], olha: [0, 2.3, 0] } },
  { inicio: 1, fim: 2, ambiente: { fundo: 'campo', chao: 'grama', horario: 'dia' }, objetos: [{ id: 'globo', asset: 'globo', pos: [0, 0.05, 0], params: { raio: R, centro: [-2, -42], pino: [-12, -50] } }, mascote({ expressao: 'olhos_estrela', gestos: [[1, 2, 'bracos_cima']], emotes: [] })], camera: { tipo: 'fixa', pos: [0, 2.1, 10.5], olha: [0, 2.3, 0] } },
];
fs.writeFileSync(new URL('./storyboard.json', import.meta.url), JSON.stringify({ versao: 1, titulo: 'perfil Fatos Glocal', formato: { largura: 1080, altura: 1080, fps: 30 }, duracao: 2, ambiente: cenas[0].ambiente, cenas }, null, 1));
console.log('ok');
