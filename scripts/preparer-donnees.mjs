#!/usr/bin/env node
// Prépare public/data/ à partir de data-brut/ (fichiers sources déjà vérifiés par fetch-sources.mjs).
// Aucune valeur n'est modifiée : on ne fait que reclasser les champs utiles (mots, lignes, pages)
// et on contrôle la cohérence (604 pages, 6 236 versets, nombre de versets par sourate).
// Écrit aussi public/data/integrite.json : l'empreinte de chaque fichier, revérifiée par le navigateur.
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { preparerRegles } from './preparer-regles.mjs';
import { preparerClasses } from './preparer-classes.mjs';
import { preparerTafsir } from './preparer-tafsir.mjs';
import { preparerTajwid } from './preparer-tajwid.mjs';
import { preparerVocabulaire } from './preparer-vocabulaire.mjs';
import { preparerRecherche } from './preparer-recherche.mjs';
import { preparerHadithDuJour } from './preparer-hadith-du-jour.mjs';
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
const indexVersets = { cles: [], juz: [], page: [] }; // structure du Coran (aucun texte) : sert aux progressions par juz et par sourate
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
    indexVersets.cles.push(v.verse_key); indexVersets.juz.push(v.juz_number); indexVersets.page.push(p);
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
  // lieu de révélation tel que publié par Quran Foundation (« makkah » ou « madinah »), recopié sans modification
  lieu: c.revelation_place,
})));
await ecrireJson('versets.json', indexVersets);
await ecrireJson('juz.json', [...premierePageJuz.entries()].sort((a, b) => a[0] - b[0]).map(([id, page]) => ({ id, nom: `Juz ${id}`, page })));
await preparerTajwid({ racine, brut, sortie, lireJson, ecrireJson, echec });
await preparerRegles({ racine, sortie, ecrireJson, echec });
await preparerClasses({ racine, brut, sortie, ecrireJson, echec });
await preparerVocabulaire({ racine, brut, sortie, lireJson, ecrireJson, echec, rapport: process.argv.includes('--rapport') });
const recherche = await preparerRecherche({ racine, brut, sortie, lireJson, ecrireJson, echec });
const hadithDuJour = await preparerHadithDuJour({ racine, ecrireJson, echec });
// Pages françaises du livre Tawbah : images déjà rendues par importer-tawbah.mjs, copiées sans modification.
{
  const dossier = join(racine, 'sources', 'locales', 'tawbah');
  await mkdir(join(sortie, 'tawbah'), { recursive: true });
  for (let n = 1; n <= 604; n++) {
    try { await copyFile(join(dossier, `p${n}.webp`), join(sortie, 'tawbah', `p${n}.webp`)); } catch { echec(`image du livre Tawbah manquante : p${n}.webp`); }
  }
}
// Texte français du livre Tawbah (mode défilement) : fichiers produits par extraire-tawbah.mjs, copiés sans modification.
{
  const dossier = join(racine, 'sources', 'locales', 'tawbah-texte');
  for (let s = 1; s <= 114; s++) {
    try { await ecrireJson(`tawbah-texte/${s}.json`, JSON.parse(await readFile(join(dossier, `${s}.json`), 'utf8'))); }
    catch { echec(`texte du livre Tawbah manquant : sourate ${s} (lancer scripts/extraire-tawbah.mjs)`); }
  }
}
await preparerTafsir({ brut, chapitres: chapters, ecrireJson, echec });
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
const vocabSource = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'vocabulaire', 'source.json'), 'utf8'));
const tawbah = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'tawbah', 'source.json'), 'utf8'));
// Sons attendus par verset (contrôle des voyelles de la récitation) : calculés par scripts/generer-sons-attendus.py, copiés tels quels.
const sonsAttendus = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'sons-attendus.json'), 'utf8'));
if (Object.keys(sonsAttendus.versets).length !== 6236) echec('sons-attendus.json : 6 236 versets attendus');
await mkdir(join(sortie, 'recitation'), { recursive: true });
await copyFile(join(racine, 'sources', 'locales', 'sons-attendus.json'), join(sortie, 'recitation', 'sons-attendus.json'));
// Signes d'arrêt (Tanzil / Glossaire du Complexe du Roi Fahd) : copiés tels quels.
const signesPause = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'signes-pause-tanzil.json'), 'utf8'));
if (signesPause.signes.length !== 6) echec('signes-pause-tanzil.json : 6 signes attendus');
await copyFile(join(racine, 'sources', 'locales', 'signes-pause-tanzil.json'), join(sortie, 'signes-pause.json'));
await ecrireJson('sources.json', {
  sources: [...manifeste.sources, ...recherche.sources, ...hadithDuJour.sources, {
    id: 'legende-tajwid-qf', nom: 'Légende des couleurs du tajwid (Quran Foundation, « Color Key » de la police QCF V4 Tajweed)',
    usage: 'Nom de la règle affiché au clic sur une partie colorée (mode Tajwid), en anglais comme dans la source',
    licence: 'Documentation de Quran Foundation', version: 'relevé du 15/12/2026 (sources/locales/legende-tajwid-qf.json)',
    mention: 'Légende publiée sur api-docs.quran.foundation (page « Font rendering »). Tableau recopié sans modification.',
  }, {
    id: 'regles-tajwid-mawaqit', nom: 'Règles du tajwid : texte du panneau « Règles du Tajwid » de l\'application Mawaqit (captures d\'écran)',
    usage: 'Nom, explication et exemples des règles, au clic sur une couleur du mode Tajwid',
    licence: 'Non vérifiée : auteur du texte non identifié ; transcription faite à partir de captures fournies par patrick', version: 'captures du 15/12/2026 (sources/locales/regles-tajwid-mawaqit.json)',
    mention: 'D\'après l\'application Mawaqit (captures d\'écran, auteur non identifié). Fiabilité non vérifiée ; voir docs/decisions.md.',
  }, {
    id: 'classes-qf-regles', nom: 'Rapprochement entre les balises de tajwid de Quran Foundation et les règles de Mawaqit (table du dépôt)',
    usage: 'Choisit la règle affichée au clic sur une partie colorée (mode Tajwid). Quand plusieurs règles sont possibles, toutes sont montrées',
    licence: 'Table établie par le dépôt, non publiée par une source ; à faire relire', version: 'sources/locales/classes-qf-regles.json',
    mention: 'Les balises de Quran Foundation semblent produites par un algorithme : leur fiabilité n\'est pas vérifiée. Voir docs/etape-3-tajwid-cliquable.md.',
  }, {
    id: 'signes-pause-tanzil', nom: 'Signes d\'arrêt du mushaf (Tanzil, d\'après le Glossaire du Complexe du Roi Fahd)',
    usage: 'Page « Signes du mushaf » et section « Symboles du mushaf » au clic sur un mot : description des six signes d\'arrêt, en anglais comme dans la source',
    licence: 'Non vérifiée : documentation de Tanzil (tanzil.net)', version: 'relevé du 20/12/2026 (sources/locales/signes-pause-tanzil.json)',
    mention: 'Texte recopié sans modification, en anglais ; pas de version française publiée trouvée.',
  }, {
    id: 'qf-audio-verset', nom: 'Quran Foundation : enregistrement du verset (Mishari Alafasy)',
    usage: 'Écoute du Coran (verset seul, boucle, passage, écran verrouillé) et bouton ▶ des exemples de tajwid, en streaming depuis verses.quran.foundation (rien n\'est copié dans l\'application)',
    licence: 'Conditions d\'utilisation de Quran Foundation', version: 'relevé du 17/12/2026',
    mention: 'Audio fourni par Quran Foundation. Récitant : Mishari Alafasy.',
  }, {
    id: 'everyayah-ali-jaber', nom: 'EveryAyah.com : enregistrement verset par verset (Ali Jaber, 64 kbps)',
    usage: 'Écoute du Coran avec le récitant Ali Jaber, en streaming depuis everyayah.com (rien n\'est copié dans l\'application)',
    licence: 'Non précisée par le site : à confirmer', version: 'fichiers Ali_Jaber_64kbps, relevé du 19/12/2026',
    mention: 'Audio fourni par EveryAyah.com. Récitant : Ali Jaber. Aucune modification de l\'enregistrement.',
  }, {
    id: 'tawbah', nom: 'Le Coran et la traduction du sens de ses versets (Éditions Tawbah, 4e éd. 2022, ISBN 978-2-916457-38-3) : pages françaises',
    usage: 'Mode livre : page française (traduction, exégèse et annotations) face à la page arabe correspondante du mushaf',
    licence: 'Tous droits réservés (Éditions Tawbah) : diffusé sous la responsabilité de Patrick ; retrait immédiat si l\'éditeur le demande',
    version: `traduction de Nabil Aliouane, révision de Rachid Ouzzi, relecture d'Idriss Nlate ; PDF fourni par Patrick (SHA-256 ${tawbah.pdf.sha256})`,
    mention: 'Pages du livre reproduites en images, sans modification du contenu. Mode défilement : texte lu automatiquement dans le PDF (reconnaissance de caractères), sans correction ; seuls les passages dont les contrôles automatiques sont satisfaisants sont affichés, les autres renvoient à l\'image de la page.',
  }, {
    id: 'qf-mots', nom: 'Quran Foundation : glose anglaise, translittération et son de chaque mot (mêmes fichiers de pages que le mushaf)',
    usage: 'Clic sur un mot : sens publié en anglais, translittération, son du mot (diffusé par verses.quran.foundation, non copié dans l\'application)',
    licence: 'Conditions d\'utilisation de Quran Foundation', version: 'API qdc (relevé du 15/12/2026)', mention: 'Données fournies par Quran Foundation. Glose anglaise : mot à mot publié, non traduit par l\'application.',
  }, {
    id: 'leeds', nom: 'Quranic Arabic Corpus, morphologie 0.4 (Kais Dukes, université de Leeds)',
    usage: 'Lemme et racine de chaque mot (case « Je connais ce mot », mots importants)',
    licence: 'GNU General Public License ; fichier non modifié', version: `0.4, SHA-256 ${vocabSource.fichiers['leeds-morphologie-0.4.txt'].sha256}`,
    mention: 'Source : Quranic Arabic Corpus, http://corpus.quran.com (Kais Dukes, University of Leeds). Le corpus s\'appuie sur le texte vérifié du projet Tanzil.',
  }, {
    id: 'wiktionnaire', nom: 'Wiktionnaire (édition française), entrées en arabe, extraction kaikki.org',
    usage: 'Sens français d\'un lemme, seulement quand la correspondance avec le lemme est sûre (sinon « non disponible »)',
    licence: 'CC BY-SA 4.0 (rédacteurs du Wiktionnaire)', version: `relevé du 16/12/2026, SHA-256 ${vocabSource.fichiers['wiktionnaire-arabe.jsonl'].sha256}`,
    mention: 'Sens du dictionnaire, ce n\'est pas la traduction du Coran. Texte du Wiktionnaire non modifié ; chaque page est consultable sur fr.wiktionary.org.',
  }, {
    id: 'tajweed-v2', nom: 'Contrôle des voyelles de la récitation : modèle tajweed-v2 (HisnLabs) et sons attendus calculés avec quran-transcript',
    usage: 'Écoute la récitation et compare les voyelles courtes entendues à celles attendues pour le verset (mode « Vérifier un passage »)',
    licence: 'Apache-2.0 (tajweed-v2, imam.py) et MIT (quran-transcript) ; textes de licence copiés avec le modèle',
    version: 'tajweed-v2 révision b3b0503d32b4d9a8a0447880b4564fd3e9d69c15 ; sons attendus calculés automatiquement (sources/locales/sons-attendus.json), à valider par Patrick',
    mention: 'Sons attendus : calcul automatique à partir du texte du Coran importé, rien n\'est écrit à la main. Le contrôle peut se tromper dans les deux sens et ne remplace pas un enseignant.',
  }, ...(hamidullah ? [{
    id: 'hamidullah', nom: 'Traduction du sens des versets : Muhammad Hamidullah, révision du Complexe du Roi Fahd (2000)',
    usage: 'Traduction française, verset par verset', licence: 'Non encore confirmée par QUL (autorisation demandée)',
    version: `QUL, ressource 227, archive vérifiée (MD5 54b9d893848e8a66aa9ace035cbb8c57), fichier extrait MD5 ${md5Hamidullah}`, mention: 'Traduction du sens des versets. Fournie par Quranic Universal Library (qul.tarteel.ai). Fichier non modifié.',
  }] : [])],
  absentes: [
    ...recherche.absentes,
    { id: 'sens-mots-rares', nom: 'Sens français des mots dont le lemme n\'a pas de page sûre dans le Wiktionnaire', raison: 'non disponible : seule la glose anglaise publiée est affichée (Abdel Nour et GTAF non intégrés)' },
    { id: 'explications-symboles', nom: 'Explications en français des symboles du mushaf (arrêts, prosternation, etc.)', raison: 'non disponible : aucune source française publiée et autorisée trouvée pour l\'instant. Les six signes d\'arrêt ont une description en anglais (Tanzil) ; les autres signes n\'ont que leur nom officiel Unicode' },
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
