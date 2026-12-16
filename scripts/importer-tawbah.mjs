#!/usr/bin/env node
// Importe les pages françaises du livre « Le Coran et la traduction du sens de ses versets » (Éditions Tawbah, 4e éd., 2022)
// à partir du PDF fourni par Patrick. AUCUN texte n'est lu ni recopié (le texte du PDF est un OCR) : chaque page est seulement
// rendue en image (gris, 130 dpi, WebP). La page française n du livre est la page PDF 84 + 2n (page arabe : 83 + 2n) ; elle porte
// les mêmes versets que la page n du mushaf de Médine (contrôlé sur les pages 1, 2, 3, 100, 300, 450 et 604).
//   node scripts/importer-tawbah.mjs "/chemin/vers/le.pdf"
// Prérequis : pdftoppm (poppler) et convert (ImageMagick avec WebP). Résultat : sources/locales/tawbah/p1.webp … p604.webp
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const exec = promisify(execFile);
const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const pdf = process.argv[2];
if (!pdf) { console.error('Usage : node scripts/importer-tawbah.mjs <fichier.pdf>'); process.exit(1); }
const sortie = join(racine, 'sources', 'locales', 'tawbah');
await mkdir(sortie, { recursive: true });

const sha = await new Promise((res, rej) => { const h = createHash('sha256'); createReadStream(pdf).on('data', (d) => h.update(d)).on('end', () => res(h.digest('hex'))).on('error', rej); });
const info = (await exec('pdfinfo', [pdf])).stdout;
const pages = Number(/Pages:\s+(\d+)/.exec(info)?.[1]);
if (pages !== 1326) { console.error(`Le PDF a ${pages} pages au lieu de 1326 : ce n'est pas le fichier attendu.`); process.exit(1); }
console.log('SHA-256 du PDF :', sha);

const tmp = join(tmpdir(), 'tawbah-import'); await mkdir(tmp, { recursive: true });
const faire = async (n) => {
  const p = 84 + 2 * n;
  const base = join(tmp, `p${n}`);
  await exec('pdftoppm', ['-f', String(p), '-l', String(p), '-r', '130', '-gray', '-png', '-singlefile', pdf, base]);
  await exec('convert', [`${base}.png`, '-define', 'webp:method=6', '-quality', '40', join(sortie, `p${n}.webp`)]);
  await rm(`${base}.png`);
};
const file = Array.from({ length: 604 }, (_, i) => i + 1);
await Promise.all(Array.from({ length: 4 }, async () => { for (let n; (n = file.shift());) { await faire(n); if (n % 100 === 0) console.log(n, 'pages'); } }));
await writeFile(join(sortie, 'source.json'), JSON.stringify({
  titre: 'Le Coran et la traduction du sens de ses versets', editeur: 'Éditions Tawbah', edition: '4e édition, 2022', isbn: '978-2-916457-38-3',
  traduction: 'Nabil Aliouane', revision: 'Rachid Ouzzi', relecture: 'Idriss Nlate',
  pdf: { sha256: sha, pages, octets: undefined }, rendu: { dpi: 130, format: 'WebP gris, qualité 40', page_pdf: '84 + 2n' }, date: '2026-12-16',
}, null, 2) + '\n');
console.log('Terminé : 604 images dans sources/locales/tawbah/. Relance ensuite : npm run donnees');
