// Règle de chaque mot en mode Tajwid : balises de Quran Foundation (champ text_uthmani_tajweed, mushaf=19), importées sans modification.
// Sortie : tajwid-mots/{page}.json = { "sourate:verset:mot": "texte balisé tel que publié" } pour les seuls mots balisés,
// et classes-regles.json = table de correspondance classe -> règles (sources/locales/classes-qf-regles.json).
// Contrôles : chaque classe rencontrée est dans la table, chaque règle citée existe, chaque mot du mushaf V4 existe,
// et pour chaque classe on mesure la part des mots dont la couleur de la police est celle attendue (rapport affiché).
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { FAMILLES } from './preparer-regles.mjs';

export async function preparerClasses({ racine, brut, sortie, ecrireJson, echec }) {
  const table = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'classes-qf-regles.json'), 'utf8'));
  const regles = JSON.parse(await readFile(join(sortie, 'regles-tajwid.json'), 'utf8'));
  const parId = new Map(regles.regles.map((r) => [r.id, r]));
  for (const [c, ids] of Object.entries(table.classes)) for (const id of ids) if (!parId.has(id)) echec(`classe ${c} : règle inconnue « ${id} »`);
  for (const [c, m] of Object.entries(table.parLettre)) for (const id of Object.values(m)) if (!parId.has(id)) echec(`classe ${c} : règle inconnue « ${id} »`);
  for (const ids of [...Object.values(table.sansClasse), table.arret]) for (const id of ids) if (!parId.has(id)) echec(`règle inconnue « ${id} »`);

  const journal = ['mot\tclasse\tcouleurs attendues\tcouleurs de la police (numéros)'];
  const stats = new Map(); // classe -> { n, accord }
  const vus = new Set();
  let balises = 0, motsBalises = 0;
  for (let p = 1; p <= 604; p++) {
    const page = JSON.parse(await readFile(join(brut, 'tajwid-mots', `${p}.json`), 'utf8'));
    const v4 = JSON.parse(await readFile(join(sortie, 'pages-v4', `${p}.json`), 'utf8'));
    const couleurs = new Map();
    for (const l of v4.lignes) for (const m of l.mots) {
      const g = v4.g[[...m.c].map((c) => c.codePointAt(0).toString(16)).join('-')];
      couleurs.set(`${m.v}:${m.i}`, new Set((g?.l ?? []).map((x) => x[0])));
    }
    const sortiePage = {};
    for (const v of page.verses) for (const w of v.words) {
      if (w.char_type_name !== 'word') continue;
      const cle = `${v.verse_key}:${w.position}`;
      if (!couleurs.has(cle)) echec(`balises : mot ${cle} absent du mushaf V4 (page ${p})`);
      const t = w.text_uthmani_tajweed;
      if (typeof t !== 'string') echec(`balises : mot ${cle} sans texte`);
      const classes = [...t.matchAll(/<rule class=([a-z_]+)>/g)].map((m) => m[1]);
      if (!classes.length) continue;
      if (/<(?!\/?rule[ >])/.test(t)) echec(`balises : balise inattendue dans ${cle}`);
      sortiePage[cle] = t; motsBalises++; balises += classes.length;
      for (const c of new Set(classes)) {
        if (!(c in table.classes)) echec(`balises : classe « ${c} » absente de classes-qf-regles.json (mot ${cle})`);
        vus.add(c);
        const attendues = new Set(table.classes[c].flatMap((id) => parId.get(id).couleurs.flatMap((f) => FAMILLES[f] ?? [])));
        const s = stats.get(c) ?? { n: 0, accord: 0, sans: 0 };
        s.n++;
        if (!attendues.size) s.sans++;
        else if ([...couleurs.get(cle)].some((x) => attendues.has(x))) s.accord++;
        else journal.push(`${cle}\t${c}\t${[...attendues].join(' ')}\t${[...couleurs.get(cle)].join(' ') || '(aucune)'}`);
        stats.set(c, s);
      }
    }
    await ecrireJson(`tajwid-mots/${p}.json`, sortiePage);
  }
  await ecrireJson('classes-regles.json', table);
  await writeFile(join(racine, 'docs', 'journal-divergences-tajwid.tsv'), journal.join('\n') + '\n');
  console.log(`Balises de tajwid : ${motsBalises} mots balisés, ${balises} balises, ${vus.size} classes.`);
  for (const [c, s] of [...stats].sort((a, b) => b[1].n - a[1].n)) {
    console.log(`  ${c.padEnd(26)} ${String(s.n).padStart(6)} mots · couleur de la police = celle des règles liées : ${s.sans === s.n ? 'sans objet (règles non listées)' : (100 * s.accord / (s.n - s.sans)).toFixed(1) + ' %'}`);
  }
}
