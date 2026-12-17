// Règle de chaque mot en mode Tajwid : balises de Quran Foundation (champ text_uthmani_tajweed, mushaf=19), importées sans modification.
// Sortie : tajwid-mots/{page}.json = { m: { "sourate:verset:mot": "texte balisé tel que publié" } (mots balisés seulement),
//   l: { "sourate:verset:mot": [classes confirmées par la lettre voisine] } },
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
  const stats = new Map();
  const vus = new Set();
  // Les balises peuvent contenir une balise interne « custom-… » (ex. alif maqsura) : on ne garde que les classes de règle.
  const nettoyer = (t) => t.replace(/<rule class=custom-[a-z-]+>([^<]*)<\/rule>/g, '$1');
  const lireParties = (t) => {
    const ps = nettoyer(t).split(/(<rule class=[a-z_]+>[^<]*<\/rule>)/).filter(Boolean);
    return ps.flatMap((x, j) => { const m = /^<rule class=([a-z_]+)>/.exec(x); return m ? [{ cls: m[1], pos: j === 0 ? 'debut' : j === ps.length - 1 ? 'fin' : 'milieu' }] : []; });
  };
  // 1re passe : tous les mots du Coran dans l'ordre, avec leurs balises et les couleurs de leur police.
  const mots = [];
  const parCle = new Map();
  for (let p = 1; p <= 604; p++) {
    const page = JSON.parse(await readFile(join(brut, 'tajwid-mots', `${p}.json`), 'utf8'));
    const v4 = JSON.parse(await readFile(join(sortie, 'pages-v4', `${p}.json`), 'utf8'));
    const couleurs = new Map();
    for (const l of v4.lignes) for (const m of l.mots) {
      const g = v4.g[[...m.c].map((c) => c.codePointAt(0).toString(16)).join('-')];
      couleurs.set(`${m.v}:${m.i}`, new Set((g?.l ?? []).map((x) => x[0])));
    }
    for (const v of page.verses) for (const w of v.words) {
      if (w.char_type_name !== 'word') continue;
      const cle = `${v.verse_key}:${w.position}`;
      if (!couleurs.has(cle)) echec(`balises : mot ${cle} absent du mushaf V4 (page ${p})`);
      const t = w.text_uthmani_tajweed;
      if (typeof t !== 'string') echec(`balises : mot ${cle} sans texte`);
      if (/<(?!\/?rule[ >])/.test(t)) echec(`balises : balise inattendue dans ${cle}`);
      const e = { cle, p, t, parties: lireParties(t), couleurs: couleurs.get(cle) };
      mots.push(e); parCle.set(cle, e);
    }
  }
  const attendues = (c) => {
    if (!(c in table.classes)) echec(`balises : classe « ${c} » absente de classes-qf-regles.json`);
    return new Set(table.classes[c].flatMap((id) => parId.get(id).couleurs.flatMap((f) => FAMILLES[f] ?? [])));
  };
  const concorde = (e, c) => { const a = attendues(c); return a.size ? [...e.couleurs].some((x) => a.has(x)) : null; };
  // Règle de conversion « lettre voisine » : pour l'ikhfa', l'idgham, l'iqlab, Quran Foundation balise les DEUX lettres de la règle
  // (le nûn ou tanwîn en fin de mot et la lettre qui suit en début de mot suivant, ou l'inverse). La police n'en colore qu'une.
  // Une balise qui ne concorde pas avec la police n'est pas une divergence si la balise de même classe du mot voisin
  // (précédent pour une balise en début de mot, suivant pour une balise en fin de mot) concorde avec la police.
  const voisin = (i, pos) => (pos === 'debut' ? mots[i - 1] : pos === 'fin' ? mots[i + 1] : undefined);
  const pagesSortie = new Map();
  const conv = new Map(); // classe -> nombre de balises converties
  let motsBalises = 0, balises = 0;
  mots.forEach((e, i) => {
    if (!e.parties.length) return;
    motsBalises++;
    const sortieP = pagesSortie.get(e.p) ?? { m: {}, l: {} };
    pagesSortie.set(e.p, sortieP);
    sortieP.m[e.cle] = e.t;
    for (const c of new Set(e.parties.map((x) => x.cls))) {
      vus.add(c);
      const s = stats.get(c) ?? { n: 0, accord: 0, sans: 0, conv: 0, reste: 0 };
      s.n++; stats.set(c, s);
      const ok = concorde(e, c);
      if (ok === null) { s.sans++; continue; }
      if (ok) { s.accord++; continue; }
      const liee = e.parties.filter((x) => x.cls === c).some((x) => {
        const v = voisin(i, x.pos);
        return v && v.parties.some((y) => y.cls === c && y.pos === (x.pos === 'debut' ? 'fin' : 'debut')) && concorde(v, c);
      });
      if (liee) { s.conv++; (sortieP.l[e.cle] ??= []).push(c); }
      else { s.reste++; journal.push(`${e.cle}\t${c}\t${[...attendues(c)].join(' ')}\t${[...e.couleurs].join(' ') || '(aucune)'}`); }
    }
    balises += e.parties.length;
  });
  for (let p = 1; p <= 604; p++) await ecrireJson(`tajwid-mots/${p}.json`, pagesSortie.get(p) ?? { m: {}, l: {} });
  await ecrireJson('classes-regles.json', table);
  await writeFile(join(racine, 'docs', 'journal-divergences-tajwid.tsv'), journal.join('\n') + '\n');
  console.log(`Balises de tajwid : ${motsBalises} mots balisés, ${balises} balises, ${vus.size} classes.`);
  for (const [c, s] of [...stats].sort((a, b) => b[1].n - a[1].n)) {
    console.log(`  ${c.padEnd(26)} ${String(s.n).padStart(6)} mots · accord direct ${s.accord} · converti (lettre voisine) ${s.conv} · divergence réelle ${s.reste}${s.sans ? ` · sans objet ${s.sans}` : ''}`);
  }
}
