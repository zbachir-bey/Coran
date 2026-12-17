#!/usr/bin/env node
// Écrit sources/manifest.json : la liste des fichiers à importer (adresse + chemin local).
// Les empreintes SHA-256 sont ajoutées ensuite par : node scripts/fetch-sources.mjs --init
// Les anciennes empreintes sont conservées si le fichier existe déjà.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const chemin = join(dirname(fileURLToPath(import.meta.url)), '..', 'sources', 'manifest.json');
let ancien = { fichiers: [] };
try { ancien = JSON.parse(await readFile(chemin, 'utf8')); } catch {}
const anciennes = new Map(ancien.fichiers.map((f) => [f.chemin, f.sha256]));

const API = 'https://api.qurancdn.com/api/qdc';
const CDN = 'https://static.qurancdn.com/fonts/quran';
const CDN4 = 'https://verses.quran.foundation/fonts/quran/hafs/v4/colrv1';
// Pages dont la police a changé chez Quran Foundation le 16-17/12/2026 : la copie hébergée est celle du 15/12 (celle du site en ligne), voir docs/polices.md.
const PAGES_V4_MODIFIEES = [18, 65, 94, 296, 559];
const champs = 'code_v2,v2_page,line_number,text_uthmani';
const champs4 = 'v2_page,line_number';

const sources = [
  {
    id: 'qf-pages', nom: 'Quran Foundation : mise en page du mushaf de Médine (604 pages) et mots',
    usage: 'Texte des pages, découpage en lignes et en mots, codes des glyphes',
    licence: 'Conditions d\'utilisation de Quran Foundation', version: 'API qdc (relevé du 15/12/2026)',
    mention: 'Données fournies par Quran Foundation (quran.foundation). Texte importé sans modification.',
  },
  {
    id: 'qf-polices-v2', nom: 'Polices QCF V2 (une par page) du Complexe du Roi Fahd d\'impression du Noble Coran',
    usage: 'Affichage des pages du mushaf (mode Lecture)',
    licence: 'Copyright Complexe du Roi Fahd ; intégration permise par les conditions de Quran Foundation',
    version: 'QCF V2 (fichiers woff2) ; copie hébergée dans le dépôt (sources/polices/), relevé du 15/12/2026', mention: 'Polices du Coran fournies par Quran Foundation. Calligraphie : Complexe du Roi Fahd d\'impression du Noble Coran, Médine.',
  },
  {
    id: 'qf-noms-sourates', nom: 'Police des noms de sourates',
    usage: 'Bandeaux de début de sourate',
    licence: 'Conditions d\'utilisation de Quran Foundation', version: 'v1 ; copie hébergée dans le dépôt (sources/polices/), relevé du 15/12/2026', mention: 'Fournie par Quran Foundation.',
  },
  {
    id: 'qf-chapitres', nom: 'Quran Foundation : liste des 114 sourates (noms arabes, noms français publiés)',
    usage: 'Navigation par sourate',
    licence: 'Conditions d\'utilisation de Quran Foundation', version: 'API qdc (relevé du 15/12/2026)', mention: 'Données fournies par Quran Foundation.',
  },
  {
    id: 'qf-polices-v4', nom: 'Polices QCF V4 Tajweed (une par page) : calligraphie du Complexe du Roi Fahd, couleurs du tajwid intégrées',
    usage: 'Affichage des pages du mushaf (mode Tajwid)',
    licence: 'Copyright Complexe du Roi Fahd ; conditions de Quran Foundation. Les métadonnées de la police demandent l\'accord préalable du Complexe et de Dar Al-Maarifah pour l\'impression et la publication (autorisation demandée).',
    version: 'QCF V4 Tajweed, dossier colrv1 (woff2) ; copie hébergée dans le dépôt (sources/polices/), relevé du 15/12/2026', mention: 'Polices du Coran fournies par Quran Foundation. Calligraphie : Complexe du Roi Fahd d\'impression du Noble Coran, Médine. Couleurs du tajwid ajoutées dans la police par des bénévoles (Quran.com).',
  },
  {
    id: 'qf-pages-v4', nom: 'Quran Foundation : mots du mushaf V4 Tajweed (mushaf=19)',
    usage: 'Contrôle : les glyphes et les lignes du mode Tajwid doivent être identiques à ceux du mode Lecture',
    licence: 'Conditions d\'utilisation de Quran Foundation', version: 'API qdc, mushaf=19 (relevé du 15/12/2026)', mention: 'Données fournies par Quran Foundation.',
  },
  {
    id: 'quranenc-french-mokhtasar', nom: 'QuranEnc : « Résumé de l\'Exégèse du noble Coran » (Al-Mukhtasar), en français, clé french_mokhtasar',
    usage: 'Tafsir (explication) de chaque verset, bouton « Tafsir » de la vue verset par verset',
    licence: 'Conditions de réutilisation de QuranEnc : texte non modifié, crédit à QuranEnc.com, numéro de version indiqué', version: 'V1.0.0 du 03/10/2019 (relevé du 16/12/2026)',
    mention: 'Résumé de l\'Exégèse du noble Coran, publié par le Centre d\'Exégèse pour les Études Coraniques (Riyad), diffusé par QuranEnc.com. Texte non modifié.',
  },
  {
    id: 'unicode-ucd', nom: 'Unicode Character Database 16.0.0 (UnicodeData.txt)',
    usage: 'Nom officiel (anglais) des symboles coraniques inclus dans les mots',
    licence: 'Licence Unicode (https://www.unicode.org/license.txt)', version: '16.0.0', mention: 'Noms des caractères : Unicode Character Database, Unicode, Inc.',
  },
];

const fichiers = [];
const ajouter = (source, chem, url, extra = {}) => fichiers.push({ source, chemin: chem, url, sha256: anciennes.get(chem), ...extra });
// « local » : copie hébergée dans le dépôt (sources/…), lue à la place de l'adresse d'origine (voir scripts/heberger-polices.mjs).
ajouter('qf-chapitres', 'chapitres.json', `${API}/chapters?language=fr`);
ajouter('qf-noms-sourates', 'polices/sura_names.woff2', `${CDN}/surah-names/v1/sura_names.woff2`, { local: 'polices/noms-sourates/sura_names.woff2' });
for (let p = 1; p <= 604; p++) {
  ajouter('qf-pages', `pages/${p}.json`, `${API}/verses/by_page/${p}?words=true&word_fields=${champs}&per_page=50`);
  ajouter('qf-polices-v2', `polices/p${p}.woff2`, `${CDN}/hafs/v2/woff2/p${p}.woff2`, { local: `polices/v2/p${p}.woff2` });
}
for (let p = 1; p <= 604; p++) {
  ajouter('qf-polices-v4', `polices-v4/p${p}.woff2`, `${CDN4}/woff2/p${p}.woff2`, { local: `polices/v4/p${p}.woff2`, ...(PAGES_V4_MODIFIEES.includes(p) ? { secours: `data/polices-v4/p${p}.woff2` } : {}) });
  ajouter('qf-pages-v4', `pages-v4/${p}.json`, `${API}/verses/by_page/${p}?words=true&mushaf=19&word_fields=${champs4}&per_page=50`);
}
for (let c = 1; c <= 114; c++) {
  ajouter('quranenc-french-mokhtasar', `quranenc/mokhtasar/${c}.json`, `https://quranenc.com/api/v1/translation/sura/french_mokhtasar/${c}`);
}
ajouter('unicode-ucd', 'unicode/UnicodeData.txt', 'https://www.unicode.org/Public/16.0.0/ucd/UnicodeData.txt');
await writeFile(chemin, JSON.stringify({
  version: 1,
  remarque: 'Fichiers sources importés sans modification. Les empreintes SHA-256 sont celles du relevé du 15/12/2026 : si une source change, la vérification échoue et le déploiement est refusé. Les polices (champ « local ») sont des copies hébergées dans le dépôt : elles ne dépendent plus du site d\'origine ; node scripts/fetch-sources.mjs --origine compare ces copies à ce que le site d\'origine sert aujourd\'hui.',
  sources, fichiers,
}, null, 1) + '\n');
console.log(`${fichiers.length} fichiers listés`);
