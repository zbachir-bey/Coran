#!/usr/bin/env node
// Étape 6 : copie, dans le site, les fichiers du module de récitation (Tilawa, licence MIT) pour que l'application
// ne dépende pas du site de son auteur. Chaque fichier est vérifié (taille + SHA-256) contre sources/recitation.json ;
// un écart arrête tout. Les fichiers sont écrits dans public/recitation/v3/ (non versionné, recréé à chaque construction).
//   node scripts/preparer-recitation.mjs          télécharge et vérifie
//   node scripts/preparer-recitation.mjs --init   relit le manifeste de l'auteur et réécrit sources/recitation.json (à relire avant de valider)
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, copyFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const cheminListe = join(racine, 'sources', 'recitation.json');
const sortie = join(racine, 'public', 'recitation', 'v3');
const origine = 'https://tilawa.dev/v3/';
const sha256 = (b) => createHash('sha256').update(b).digest('hex');

async function telecharger(url) {
  let derniere = 'réseau';
  for (let essai = 1; essai <= 4; essai++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'coran-build/1.0' } });
      if (r.ok) return Buffer.from(await r.arrayBuffer());
      derniere = String(r.status);
    } catch { /* nouvel essai */ }
    await new Promise((r) => setTimeout(r, 700 * essai));
  }
  throw new Error(`ÉCHEC ${url} (${derniere})`);
}

if (process.argv.includes('--init')) {
  const m = JSON.parse((await telecharger(origine + 'manifest.json')).toString('utf8'));
  const liste = { origine, ort: m.ort, remarque: 'Fichiers de Tilawa (MIT, https://github.com/yazinsai/tilawa). Empreintes relevées sur le manifeste de l\'auteur ; chaque fichier est revérifié à chaque construction.', fichiers: m.files, externes: JSON.parse(await readFile(cheminListe, 'utf8')).externes };
  await writeFile(cheminListe, JSON.stringify(liste, null, 1) + '\n');
  console.log(`${m.files.length} fichiers enregistrés dans sources/recitation.json (onnxruntime-web ${m.ort})`);
  process.exit(0);
}

const liste = JSON.parse(await readFile(cheminListe, 'utf8'));
let erreurs = 0;
for (const f of liste.fichiers) {
  const cible = join(sortie, f.path);
  try {
    const octets = await telecharger(liste.origine + f.path);
    if (octets.length !== f.bytes || sha256(octets) !== f.sha256) throw new Error(`EMPREINTE DIFFÉRENTE ${f.path}`);
    await mkdir(dirname(cible), { recursive: true });
    await writeFile(cible, octets);
    console.log(`ok  ${f.path} (${(octets.length / 1e6).toFixed(1)} Mo)`);
  } catch (e) { console.error(String(e.message ?? e)); erreurs++; }
}
// Modèle tajweed-v2 (contrôle des voyelles), Apache-2.0 : révision figée, fichiers vérifiés, licence copiée avec eux.
const ext = liste.externes;
for (const f of ext.fichiers) {
  const cible = join(racine, 'public', 'recitation', ext.dossier, f.path);
  try {
    const octets = await telecharger(ext.origine + f.path);
    if (octets.length !== f.bytes || sha256(octets) !== f.sha256) throw new Error(`EMPREINTE DIFFÉRENTE ${ext.dossier}/${f.path}`);
    await mkdir(dirname(cible), { recursive: true });
    await writeFile(cible, octets);
    console.log(`ok  ${ext.dossier}/${f.path} (${(octets.length / 1e6).toFixed(1)} Mo)`);
  } catch (e) { console.error(String(e.message ?? e)); erreurs++; }
}
await copyFile(join(racine, 'sources', 'locales', 'recitation', 'APACHE-2.0.txt'), join(racine, 'public', 'recitation', ext.dossier, 'LICENSE-APACHE-2.0.txt'));
await writeFile(join(racine, 'public', 'recitation', ext.dossier, 'NOTICE.md'), 'tajweed-v2, HisnLabs (https://huggingface.co/Hisnlabs/tajweed-v2), licence Apache-2.0 (voir LICENSE-APACHE-2.0.txt). Fichiers non modifiés, révision b3b0503d32b4d9a8a0447880b4564fd3e9d69c15.\n');
// Licence et mentions de Tilawa : copiées avec les fichiers, comme la licence l'exige.
for (const nom of ['LICENSE', 'NOTICE.md']) {
  const src = join(racine, 'node_modules', '@tilawa', 'core', nom);
  try { await access(src); await copyFile(src, join(sortie, `TILAWA-${nom}`)); } catch { console.error(`ABSENT ${nom}`); erreurs++; }
}
if (erreurs) { console.error(`${erreurs} erreur(s) : la récitation n'est pas prête.`); process.exit(1); }
console.log('Récitation : fichiers vérifiés.');
