// Gera os ícones PNG (fundo transparente) da biblioteca assets/icones/ a partir de desenhos.mjs.
// Uso: node tools/icones/gerar.mjs [tamanho=512]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { DESENHOS } from './desenhos.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const saida = path.join(raiz, 'assets', 'icones');
const T = Number(process.argv[2]) || 512;
fs.mkdirSync(saida, { recursive: true });
const nav = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const pg = await nav.newPage({ viewport: { width: T, height: T } });
for (const [nome, svg] of Object.entries(DESENHOS)) {
  await pg.setContent(`<html><body style="margin:0;background:transparent"><svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 212 212" width="${T}" height="${T}">${svg}</svg></body></html>`);
  await pg.screenshot({ path: path.join(saida, `${nome}.png`), omitBackground: true });
}
await nav.close();
console.log(`${Object.keys(DESENHOS).length} ícones em assets/icones/ (${T} px).`);
