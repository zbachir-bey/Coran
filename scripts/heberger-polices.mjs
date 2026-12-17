#!/usr/bin/env node
// Copie les polices du mushaf dans le dépôt (sources/polices/), pour ne plus dépendre du site d'origine au moment du déploiement.
// Chaque fichier est copié tel quel (aucune modification) et n'est accepté que si son empreinte SHA-256 est celle du manifeste.
//   node scripts/heberger-polices.mjs                      télécharge depuis l'adresse d'origine du manifeste
//   node scripts/heberger-polices.mjs --secours <adresse>  si l'origine a changé, essaie <adresse>/<chemin> (ex. le site déjà en ligne)
// Un fichier dont l'empreinte ne correspond ni à l'origine ni au secours est refusé : rien n'est écrit.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const manifeste = JSON.parse(await readFile(join(racine, 'sources', 'manifest.json'), 'utf8'));
const i = process.argv.indexOf('--secours');
const secours = i > 0 ? process.argv[i + 1].replace(/\/$/, '') : null;
const sha256 = (b) => createHash('sha256').update(b).digest('hex');

async function lire(url) {
  for (let essai = 1; essai <= 4; essai++) {
    try { const r = await fetch(url, { headers: { 'User-Agent': 'coran-build/1.0' } }); if (r.ok) return Buffer.from(await r.arrayBuffer()); } catch {}
    await new Promise((r) => setTimeout(r, 500 * essai));
  }
  return null;
}

let ok = 0, viaSecours = 0, refuses = 0;
const file = manifeste.fichiers.filter((f) => f.local);
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let f; (f = file.shift());) {
    let donnees = await lire(f.url);
    let provenance = 'origine';
    if ((!donnees || sha256(donnees) !== f.sha256) && secours) {
      donnees = await lire(`${secours}/${f.secours ?? f.chemin}`); provenance = 'secours';
    }
    if (!donnees || sha256(donnees) !== f.sha256) { console.error(`REFUSÉ ${f.chemin} : empreinte différente de celle du manifeste`); refuses++; continue; }
    await mkdir(dirname(join(racine, 'sources', f.local)), { recursive: true });
    await writeFile(join(racine, 'sources', f.local), donnees);
    provenance === 'secours' ? viaSecours++ : ok++;
  }
}));
console.log(`${ok} depuis l'origine, ${viaSecours} depuis le secours, ${refuses} refusé(s).`);
if (refuses) process.exit(1);
