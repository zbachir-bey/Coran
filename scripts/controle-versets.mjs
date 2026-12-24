#!/usr/bin/env node
// Contrôle d'intégrité : les 114 sourates ont le bon nombre de versets (6 236 au total) dans l'index du Coran,
// dans le texte arabe des pages du mushaf et dans la traduction Hamidullah, et aucune traduction n'est vide.
// Lancer après « npm run donnees » : node scripts/controle-versets.mjs
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const lire = async (c) => JSON.parse(await readFile(join(racine, c), 'utf8'));
const chapitres = (await lire('data-brut/chapitres.json')).chapters;
const index = await lire('public/data/versets.json');
const trad = await lire('public/data/traductions/hamidullah.json');

const attendu = new Set(chapitres.flatMap((c) => Array.from({ length: c.verses_count }, (_, i) => `${c.id}:${i + 1}`)));
const arabe = new Set();
for (let p = 1; p <= 604; p++) {
  const page = await lire(`public/data/pages/${p}.json`);
  for (const l of page.lignes) for (const m of l.mots) if (m.t === 'm') arabe.add(m.v);
}
let erreurs = 0;
const verifier = (nom, cles, vides = new Set()) => {
  const ens = new Set(cles);
  const manque = [...attendu].filter((k) => !ens.has(k));
  const exces = [...ens].filter((k) => !attendu.has(k));
  if (manque.length || exces.length || ens.size !== cles.length || vides.size) {
    erreurs++;
    console.error(`ERREUR ${nom} : manquants ${manque.join(', ') || '-'} ; en trop ${exces.join(', ') || '-'} ; vides ${[...vides].join(', ') || '-'}`);
  } else console.log(`OK ${nom} : ${ens.size} versets`);
};
verifier('index', index.cles);
verifier('arabe (pages)', [...arabe]);
verifier('traduction Hamidullah', Object.keys(trad), new Set(Object.keys(trad).filter((k) => typeof trad[k] !== 'string' || !trad[k].trim())));
if (attendu.size !== 6236) { erreurs++; console.error(`ERREUR liste attendue : ${attendu.size} versets au lieu de 6236`); }
process.exit(erreurs ? 1 : 0);
