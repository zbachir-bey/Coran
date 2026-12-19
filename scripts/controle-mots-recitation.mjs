#!/usr/bin/env node
// Contrôle (étape 6) : le nombre de mots de chaque verset dans le texte de référence du module de
// récitation doit être celui du mushaf importé. Un écart est listé, jamais corrigé automatiquement.
//   node scripts/controle-mots-recitation.mjs [chemin/ref-v3.json]
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const refChemin = process.argv[2] ?? join(racine, 'public/recitation/v3/reference/ref-v3.json');
const ref = JSON.parse(await readFile(refChemin, 'utf8'));
const mushaf = new Map(); // "s:a" -> nombre de mots
for (let p = 1; p <= 604; p++) {
  const page = JSON.parse(await readFile(join(racine, 'public/data/pages', `${p}.json`), 'utf8'));
  for (const l of page.lignes) for (const m of l.mots) if (m.t === 'm') mushaf.set(m.v, (mushaf.get(m.v) ?? 0) + 1);
}
// Trois versets connus : le mushaf importé réunit deux mots que la référence sépare (« بعد ما » en 8:6 et 13:37, « إل ياسين » en 37:130).
// La correspondance est écrite dans src/lib/ordre.js. Tout autre écart arrête le contrôle.
const connus = new Set(['8:6', '13:37', '37:130']);
const ecarts = [];
for (const a of ref.ayahs) {
  const cle = `${a.s}:${a.a}`;
  const n = mushaf.get(cle);
  if (n !== a.w.length && !(connus.has(cle) && n === a.w.length - 1)) ecarts.push(`${cle}\tmushaf=${n ?? 'absent'}\treference=${a.w.length}`);
}
// Sons attendus (contrôle des voyelles) : même nombre de mots que la référence pour chaque verset.
const sons = JSON.parse(await readFile(join(racine, 'sources/locales/sons-attendus.json'), 'utf8')).versets;
if (Object.keys(sons).length !== ref.ayahs.length) ecarts.push(`sons-attendus : ${Object.keys(sons).length} versets pour ${ref.ayahs.length}`);
for (const a of ref.ayahs) {
  const d = sons[`${a.s}:${a.a}`];
  if (!d || d.m !== a.w.length || d.e.length !== d.m) ecarts.push(`${a.s}:${a.a}\tsons-attendus : ${d ? d.m + ' mots' : 'absent'} pour ${a.w.length}`);
}
console.log(`Versets de la référence : ${ref.ayahs.length} ; versets du mushaf : ${mushaf.size} ; écarts : ${ecarts.length}`);
if (ecarts.length) console.log(ecarts.join('\n'));
process.exit(ecarts.length ? 1 : 0);
