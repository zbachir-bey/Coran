#!/usr/bin/env node
// Importe « Les traditions islamiques » (Sahih al-Bukhari, traduction française d'O. Houdas et W. Marçais, Imprimerie nationale,
// Paris, 1903-1914, 4 tomes) à partir des PDF numérisés d'archive.org (identifiants lestraditionsisl01muamuoft … 04).
// AUCUN texte n'est affiché à partir de ces fichiers : chaque page est seulement rendue en image (gris, WebP), jamais modifiée.
// Le texte de la couche OCR d'archive.org (non relu, avec des erreurs) sert uniquement à retrouver la page pour la recherche.
//   node scripts/importer-houdas.mjs <dossier contenant t1.pdf t2.pdf t3.pdf t4.pdf>
// Prérequis : pdftoppm, pdftotext (poppler) et convert (ImageMagick avec WebP).
// Résultat : sources/locales/houdas/t{1..4}/{n}.webp, ocr-t{1..4}.json, source.json
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';

const exec = promisify(execFile);
const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const dossier = process.argv[2];
if (!dossier) { console.error('Usage : node scripts/importer-houdas.mjs <dossier des PDF t1.pdf … t4.pdf>'); process.exit(1); }
const sortie = join(racine, 'sources', 'locales', 'houdas');
const tmp = join(tmpdir(), 'houdas-import'); await mkdir(tmp, { recursive: true });
const sources = {};
for (let t = 1; t <= 4; t++) {
  const pdf = join(dossier, `t${t}.pdf`);
  const sha = createHash('sha256').update(await readFile(pdf)).digest('hex');
  const pages = Number(/Pages:\s+(\d+)/.exec((await exec('pdfinfo', [pdf])).stdout)?.[1]);
  sources[t] = { archive: `lestraditionsisl0${t}muamuoft`, fichier: `lestraditionsisl0${t}muamuoft.pdf`, sha256: sha, pages };
  await mkdir(join(sortie, `t${t}`), { recursive: true });
  // Couche OCR : une chaîne par page (séparateur \f de pdftotext). Stockée telle quelle, jamais affichée.
  const txt = (await exec('pdftotext', [pdf, '-'], { maxBuffer: 1 << 28 })).stdout.split('\f');
  if (txt.length && txt[txt.length - 1] === '') txt.pop();
  if (txt.length !== pages) { console.error(`tome ${t} : ${txt.length} pages de texte pour ${pages} pages`); process.exit(1); }
  await writeFile(join(sortie, `ocr-t${t}.json`), JSON.stringify(txt));
  const file = Array.from({ length: pages }, (_, i) => i + 1);
  await Promise.all(Array.from({ length: 4 }, async () => {
    for (let n; (n = file.shift());) {
      const base = join(tmp, `t${t}-${n}`);
      await exec('pdftoppm', ['-f', String(n), '-l', String(n), '-r', '100', '-gray', '-png', '-singlefile', pdf, base]);
      await exec('convert', [`${base}.png`, '-define', 'webp:method=6', '-quality', '40', join(sortie, `t${t}`, `${n}.webp`)]);
      await rm(`${base}.png`);
    }
  }));
  console.log(`tome ${t} : ${pages} pages`);
}
await writeFile(join(sortie, 'source.json'), JSON.stringify({
  titre: 'Les traditions islamiques (El-Bokhâri)', traducteurs: 'Octave Houdas et William Marçais (tomes 1-2), Octave Houdas (tomes 3-4)',
  editeur: 'Imprimerie nationale, Ernest Leroux, Paris', annees: '1903-1914', tomes: sources,
  rendu: { dpi: 100, format: 'WebP gris, qualité 40' }, date: '2026-12-18',
}, null, 2) + '\n');
console.log('Terminé. Relance ensuite : npm run donnees');
