#!/usr/bin/env node
// Prépare public/data/ à partir de data-brut/ (fichiers sources déjà vérifiés par fetch-sources.mjs).
// Aucune valeur n'est modifiée : on ne fait que reclasser les champs utiles (mots, lignes, pages)
// et on contrôle la cohérence (604 pages, 6 236 versets, nombre de versets par sourate).
// Écrit aussi public/data/integrite.json : l'empreinte de chaque fichier, revérifiée par le navigateur.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { preparerRegles } from './preparer-regles.mjs';
import { preparerTajwid } from './preparer-tajwid.mjs';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const brut = join(racine, 'data-brut');
const sortie = join(racine, 'public', 'data');
const manifeste = JSON.parse(await readFile(join(racine, 'sources', 'manifest.json'), 'utf8'));
const lireJson = async (p) => JSON.parse(await readFile(join(brut, p), 'utf8'));
const ecrireJson = async (p, v) => { await mkdir(dirname(join(sortie, p)), { recursive: true }); await writeFile(join(sortie, p), JSON.stringify(v)); };
const echec = (m) => { console.error('ERREUR : ' + m); process.exit(1); };

await rm(sortie, { recursive: true, force: true });

const { chapters } = await lireJson('chapitres.json');
if (chapters.length !== 114) echec('114 sourates attendues');

const cles = new Set();
const premierePageJuz = new Map();
const compteSourate = new Map();
for (let p = 1; p <= 604; p++) {
  const { verses } = await lireJson(`pages/${p}.json`);
  if (!verses.length) echec(`page ${p} vide`);
  const lignes = new Map();
  const versets = [];
  for (const v of verses) {
    if (v.page_number !== p) echec(`verset ${v.verse_key} annoncé page ${v.page_number}, trouvé page ${p}`);
    if (cles.has(v.verse_key)) echec(`verset en double : ${v.verse_key}`);
    cles.add(v.verse_key);
    const [s] = v.verse_key.split(':').map(Number);
    compteSourate.set(s, (compteSourate.get(s) ?? 0) + 1);
    if (!premierePageJuz.has(v.juz_number)) premierePageJuz.set(v.juz_number, p);
    versets.push({ cle: v.verse_key, juz: v.juz_number, sajda: v.sajdah_number ?? undefined });
    for (const m of v.words) {
      if (!m.code_v2 || !m.line_number) echec(`mot sans glyphe ou sans ligne : ${v.verse_key}:${m.position}`);
      if (!lignes.has(m.line_number)) lignes.set(m.line_number, []);
      lignes.get(m.line_number).push({ c: m.code_v2, f: m.v2_page, v: v.verse_key, i: m.position, t: m.char_type_name === 'end' ? 'e' : 'm', u: m.text_uthmani });
    }
  }
  await ecrireJson(`pages/${p}.json`, {
    page: p, versets,
    lignes: [...lignes.entries()].sort((a, b) => a[0] - b[0]).map(([n, mots]) => ({ n, mots })),
  });
  await mkdir(join(sortie, 'polices'), { recursive: true });
  await copyFile(join(brut, 'polices', `p${p}.woff2`), join(sortie, 'polices', `p${p}.woff2`));
}
if (cles.size !== 6236) echec(`${cles.size} versets au lieu de 6236`);
for (const c of chapters) if (compteSourate.get(c.id) !== c.verses_count) echec(`sourate ${c.id} : ${compteSourate.get(c.id)} versets au lieu de ${c.verses_count}`);
if (premierePageJuz.size !== 30) echec('30 juz attendus');
await copyFile(join(brut, 'polices', 'sura_names.woff2'), join(sortie, 'polices', 'sura_names.woff2'));

await ecrireJson('sourates.json', chapters.map((c) => ({
  id: c.id, nom: `${c.name_simple} · ${c.translated_name.name}`, arabe: c.name_arabic, page: c.pages[0], basmala: c.bismillah_pre,
})));
await ecrireJson('juz.json', [...premierePageJuz.entries()].sort((a, b) => a[0] - b[0]).map(([id, page]) => ({ id, nom: `Juz ${id}`, page })));
await preparerTajwid({ racine, brut, sortie, lireJson, ecrireJson, echec });
await preparerRegles({ racine, sortie, ecrireJson, echec });
// Traduction Hamidullah (QUL 227) : fichier importé à la main (voir importer-traduction.mjs), absent tant que non fourni.
let hamidullah = null, md5Hamidullah = '';
try {
  const octets = await readFile(join(racine, 'sources', 'locales', 'hamidullah-227.json'));
  hamidullah = JSON.parse(octets.toString('utf8'));
  md5Hamidullah = createHash('md5').update(octets).digest('hex');
} catch {}
if (hamidullah) {
  const table = {};
  if (Array.isArray(hamidullah)) hamidullah.forEach((s, i) => s.forEach((t, j) => { table[`${i + 1}:${j + 1}`] = t; }));
  else for (const [k, t] of Object.entries(hamidullah)) table[k] = typeof t === 'object' && t ? t.t : t;
  if (Object.keys(table).length !== 6236) echec('traduction : 6236 versets attendus');
  for (const k of cles) if (typeof table[k] !== 'string' || !table[k].trim()) echec(`traduction : verset ${k} absent ou vide`);
  await ecrireJson('traductions/hamidullah.json', table);
}
await ecrireJson('sources.json', {
  sources: [...manifeste.sources, {
    id: 'legende-tajwid-qf', nom: 'Légende des couleurs du tajwid (Quran Foundation, « Color Key » de la police QCF V4 Tajweed)',
    usage: 'Nom de la règle affiché au clic sur une partie colorée (mode Tajwid), en anglais comme dans la source',
    licence: 'Documentation de Quran Foundation', version: 'relevé du 15/12/2026 (sources/locales/legende-tajwid-qf.json)',
    mention: 'Légende publiée sur api-docs.quran.foundation (page « Font rendering »). Tableau recopié sans modification.',
  }, {
    id: 'regles-tajwid-mawaqit', nom: 'Règles du tajwid : texte du panneau « Règles du Tajwid » de l\'application Mawaqit (captures d\'écran)',
    usage: 'Nom, explication et exemples des règles, au clic sur une couleur du mode Tajwid',
    licence: 'Non vérifiée : auteur du texte non identifié ; transcription faite à partir de captures fournies par patrick', version: 'captures du 15/12/2026 (sources/locales/regles-tajwid-mawaqit.json)',
    mention: 'D\'après l\'application Mawaqit (captures d\'écran, auteur non identifié). Fiabilité non vérifiée ; voir docs/decisions.md.',
  }, ...(hamidullah ? [{
    id: 'hamidullah', nom: 'Traduction du sens des versets : Muhammad Hamidullah, révision du Complexe du Roi Fahd (2000)',
    usage: 'Traduction française, verset par verset', licence: 'Non encore confirmée par QUL (autorisation demandée)',
    version: `QUL, ressource 227, archive vérifiée (MD5 54b9d893848e8a66aa9ace035cbb8c57), fichier extrait MD5 ${md5Hamidullah}`, mention: 'Traduction du sens des versets. Fournie par Quranic Universal Library (qul.tarteel.ai). Fichier non modifié.',
  }] : [])],
  absentes: [
    { id: 'explications-symboles', nom: 'Explications des symboles du mushaf (arrêts, prosternation, etc.) en français', raison: 'non disponible : aucune source française publiée et autorisée trouvée pour l\'instant (seul le nom officiel Unicode des symboles est affiché)' },
    ...(hamidullah ? [] : [{ id: 'hamidullah', nom: 'Traduction du sens des versets : Muhammad Hamidullah (révision du Complexe du Roi Fahd)', raison: 'non disponible : fichier QUL 227 pas encore importé' }]),
  ],
});

// Empreintes de tout ce qui est servi
const sha = (b) => createHash('sha256').update(b).digest('hex');
const integrite = {};
async function parcourir(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const chemin = join(d, e.name);
    if (e.isDirectory()) await parcourir(chemin);
    else integrite[relative(sortie, chemin)] = sha(await readFile(chemin));
  }
}
await parcourir(sortie);
await writeFile(join(sortie, 'integrite.json'), JSON.stringify(integrite));
console.log(`public/data prêt : ${Object.keys(integrite).length} fichiers, 604 pages, 6 236 versets.`);
