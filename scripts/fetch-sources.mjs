#!/usr/bin/env node
// Télécharge chaque source listée dans sources/manifest.json SANS la transformer,
// calcule son empreinte SHA-256 et la compare à celle du manifeste.
//   node scripts/fetch-sources.mjs            télécharge et vérifie
//   node scripts/fetch-sources.mjs --verify   vérifie seulement les fichiers déjà présents
//   node scripts/fetch-sources.mjs --init     enregistre les empreintes (première fois, à relire avant de valider)
//   node scripts/fetch-sources.mjs --origine  compare les polices hébergées (sources/polices/) à celles que Quran Foundation sert aujourd'hui ; informatif, ne bloque rien
// Un fichier qui a un champ « local » est lu dans le dépôt (sources/<local>) : aucun accès au site d'origine, donc aucune dépendance au déploiement.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const cheminManifeste = join(racine, 'sources', 'manifest.json');
const dossierBrut = join(racine, 'data-brut');
const mode = process.argv.includes('--init') ? 'init' : process.argv.includes('--verify') ? 'verify' : process.argv.includes('--origine') ? 'origine' : 'fetch';

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');
const existe = (p) => access(p).then(() => true, () => false);

const manifeste = JSON.parse(await readFile(cheminManifeste, 'utf8'));
let erreurs = 0, changes = 0, injoignables = 0;

async function traiter(fichier) {
  const local = join(dossierBrut, fichier.chemin);
  let donnees;
  if (mode === 'verify') {
    if (!(await existe(local))) { console.error(`ABSENT   ${fichier.chemin}`); erreurs++; return; }
    donnees = await readFile(local);
  } else if (mode === 'origine') {
    if (!fichier.local) return;
    let rep;
    for (let essai = 1; essai <= 3; essai++) {
      try { rep = await fetch(fichier.url, { headers: { 'User-Agent': 'coran-build/1.0' } }); if (rep.ok) break; } catch { rep = null; }
      await new Promise((r) => setTimeout(r, 500 * essai));
    }
    if (!rep || !rep.ok) { console.log(`INJOIGNABLE ${fichier.chemin}`); injoignables++; return; }
    if (sha256(Buffer.from(await rep.arrayBuffer())) !== fichier.sha256) { console.log(`CHANGÉ CHEZ L'ORIGINE ${fichier.chemin}`); changes++; }
    return;
  } else if (fichier.local) {
    // Copie hébergée dans le dépôt : on la lit, on ne la télécharge pas.
    const source = join(racine, 'sources', fichier.local);
    if (!(await existe(source))) { console.error(`ABSENT   sources/${fichier.local}`); erreurs++; return; }
    donnees = await readFile(source);
    await mkdir(dirname(local), { recursive: true });
    await writeFile(local, donnees);
  } else {
    let rep;
    for (let essai = 1; essai <= 4; essai++) {
      try { rep = await fetch(fichier.url, { headers: { 'User-Agent': 'coran-build/1.0' } }); if (rep.ok) break; } catch { rep = null; }
      await new Promise((r) => setTimeout(r, 500 * essai));
    }
    if (!rep || !rep.ok) { console.error(`ÉCHEC    ${fichier.chemin} (${rep ? rep.status : 'réseau'})`); erreurs++; return; }
    donnees = Buffer.from(await rep.arrayBuffer());
    await mkdir(dirname(local), { recursive: true });
    await writeFile(local, donnees);
  }
  const empreinte = sha256(donnees);
  if (mode === 'init') { fichier.sha256 = empreinte; return; }
  if (!fichier.sha256) { console.error(`SANS EMPREINTE ${fichier.chemin} (${empreinte})`); erreurs++; return; }
  if (fichier.sha256 !== empreinte) { console.error(`DIFFÉRENT ${fichier.chemin}\n  attendu ${fichier.sha256}\n  obtenu  ${empreinte}`); erreurs++; return; }
}

// 8 téléchargements en parallèle
const file = [...manifeste.fichiers];
await Promise.all(Array.from({ length: 8 }, async () => { for (let f; (f = file.shift());) await traiter(f); }));
if (mode === 'origine') {
  console.log(`Polices hébergées comparées à l'origine : ${changes} changée(s), ${injoignables} injoignable(s). Les copies du dépôt restent celles du manifeste ; rien n'est modifié.`);
  process.exit(0);
}
console.log(`${manifeste.fichiers.length} fichiers traités, ${erreurs} erreur(s).`);

if (mode === 'init') await writeFile(cheminManifeste, JSON.stringify(manifeste, null, 2) + '\n');
if (erreurs) { console.error(`${erreurs} erreur(s) : le déploiement doit être refusé.`); process.exit(1); }
