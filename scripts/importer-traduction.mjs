#!/usr/bin/env node
// Importe la traduction Hamidullah (QUL 227) téléchargée à la main par Patrick (le téléchargement exige un compte).
//   node scripts/importer-traduction.mjs ~/Téléchargements/simple.json
// Le fichier est copié SANS modification dans sources/locales/hamidullah-227.json, après contrôle :
// 6 236 versets exactement, aucun vide, et signalement des versets dont le texte semble doublé (défaut connu en 42:3 chez QuranEnc).
// Le contrôle MD5 est affiché : à comparer avec celui de la page QUL du fichier.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const entree = process.argv[2];
if (!entree) { console.error('Usage : node scripts/importer-traduction.mjs <chemin du fichier simple.json>'); process.exit(1); }
const echec = (m) => { console.error('ERREUR : ' + m); process.exit(1); };

const octets = await readFile(entree);
console.log('MD5    :', createHash('md5').update(octets).digest('hex'));
console.log('SHA-256:', createHash('sha256').update(octets).digest('hex'));
const brut = JSON.parse(octets.toString('utf8'));
const chapitres = JSON.parse(await readFile(join(racine, 'data-brut', 'chapitres.json'), 'utf8')).chapters;

// Deux formes publiées par QUL : un objet {"1:1": "..."} ou des tableaux par sourate [["...", "..."], ...]
const table = new Map();
if (Array.isArray(brut)) {
  if (brut.length !== 114) echec(`${brut.length} sourates dans le fichier au lieu de 114`);
  brut.forEach((s, i) => s.forEach((t, j) => table.set(`${i + 1}:${j + 1}`, t)));
} else {
  // Valeur : texte simple, ou objet {"t": "texte"} (format « footnote tags » de QUL, sans note ici)
  for (const [k, t] of Object.entries(brut)) {
    if (t && typeof t === 'object' && typeof t.t === 'string' && Object.keys(t).every((c) => c === 't')) table.set(k, t.t);
    else table.set(k, t);
  }
}
const attendues = chapitres.flatMap((c) => Array.from({ length: c.verses_count }, (_, i) => `${c.id}:${i + 1}`));
if (table.size !== 6236) echec(`${table.size} versets dans le fichier au lieu de 6236`);
for (const k of attendues) {
  const t = table.get(k);
  if (typeof t !== 'string') echec(`verset ${k} absent ou n'est pas un texte exploitable`);
  if (!t.trim()) echec(`verset ${k} vide`);
}
// Textes doublés : la moitié du texte est identique à l'autre
const doutes = [];
for (const [k, t] of table) {
  const m = Math.floor(t.length / 2);
  const a = t.slice(0, m).trim(), b = t.slice(t.length - m).trim();
  if (m > 30 && a === b) doutes.push(k);
  if (t.length > 4000) doutes.push(k + ' (très long)');
}
console.log(doutes.length ? `À RELIRE (texte doublé ou très long) : ${doutes.join(', ')}` : 'Aucun texte doublé détecté.');

await mkdir(join(racine, 'sources', 'locales'), { recursive: true });
await copyFile(entree, join(racine, 'sources', 'locales', 'hamidullah-227.json'));
console.log('Copié dans sources/locales/hamidullah-227.json (non modifié). Relance ensuite : npm run donnees');
