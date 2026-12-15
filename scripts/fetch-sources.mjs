#!/usr/bin/env node
// Télécharge chaque source listée dans sources/manifest.json SANS la transformer,
// calcule son empreinte SHA-256 et la compare à celle du manifeste.
//   node scripts/fetch-sources.mjs            télécharge et vérifie
//   node scripts/fetch-sources.mjs --verify   vérifie seulement les fichiers déjà présents
//   node scripts/fetch-sources.mjs --init     enregistre les empreintes (première fois, à relire avant de valider)
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const cheminManifeste = join(racine, 'sources', 'manifest.json');
const dossierBrut = join(racine, 'data-brut');
const mode = process.argv.includes('--init') ? 'init' : process.argv.includes('--verify') ? 'verify' : 'fetch';

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const existe = (p) => access(p).then(() => true, () => false);

const manifeste = JSON.parse(await readFile(cheminManifeste, 'utf8'));
let erreurs = 0;

for (const fichier of manifeste.fichiers) {
  const local = join(dossierBrut, fichier.chemin);
  let donnees;
  if (mode === 'verify') {
    if (!(await existe(local))) { console.error(`ABSENT   ${fichier.chemin}`); erreurs++; continue; }
    donnees = await readFile(local);
  } else {
    const rep = await fetch(fichier.url);
    if (!rep.ok) { console.error(`ÉCHEC    ${fichier.chemin} (${rep.status})`); erreurs++; continue; }
    donnees = Buffer.from(await rep.arrayBuffer());
    await mkdir(dirname(local), { recursive: true });
    await writeFile(local, donnees);
  }
  const empreinte = sha256(donnees);
  if (mode === 'init') { fichier.sha256 = empreinte; console.log(`ENREGISTRÉ ${fichier.chemin} ${empreinte}`); continue; }
  if (!fichier.sha256) { console.error(`SANS EMPREINTE ${fichier.chemin} (${empreinte})`); erreurs++; continue; }
  if (fichier.sha256 !== empreinte) { console.error(`DIFFÉRENT ${fichier.chemin}\n  attendu ${fichier.sha256}\n  obtenu  ${empreinte}`); erreurs++; continue; }
  console.log(`OK       ${fichier.chemin}`);
}

if (mode === 'init') await writeFile(cheminManifeste, JSON.stringify(manifeste, null, 2) + '\n');
if (erreurs) { console.error(`${erreurs} erreur(s) : le déploiement doit être refusé.`); process.exit(1); }
