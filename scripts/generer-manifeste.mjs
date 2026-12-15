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
const champs = 'code_v2,v2_page,line_number,text_uthmani';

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
    version: 'QCF V2 (fichiers woff2)', mention: 'Polices du Coran fournies par Quran Foundation. Calligraphie : Complexe du Roi Fahd d\'impression du Noble Coran, Médine.',
  },
  {
    id: 'qf-noms-sourates', nom: 'Police des noms de sourates',
    usage: 'Bandeaux de début de sourate',
    licence: 'Conditions d\'utilisation de Quran Foundation', version: 'v1', mention: 'Fournie par Quran Foundation.',
  },
  {
    id: 'qf-chapitres', nom: 'Quran Foundation : liste des 114 sourates (noms arabes, noms français publiés)',
    usage: 'Navigation par sourate',
    licence: 'Conditions d\'utilisation de Quran Foundation', version: 'API qdc (relevé du 15/12/2026)', mention: 'Données fournies par Quran Foundation.',
  },
];

const fichiers = [];
const ajouter = (source, chem, url) => fichiers.push({ source, chemin: chem, url, sha256: anciennes.get(chem) });
ajouter('qf-chapitres', 'chapitres.json', `${API}/chapters?language=fr`);
ajouter('qf-noms-sourates', 'polices/sura_names.woff2', `${CDN}/surah-names/v1/sura_names.woff2`);
for (let p = 1; p <= 604; p++) {
  ajouter('qf-pages', `pages/${p}.json`, `${API}/verses/by_page/${p}?words=true&word_fields=${champs}&per_page=50`);
  ajouter('qf-polices-v2', `polices/p${p}.woff2`, `${CDN}/hafs/v2/woff2/p${p}.woff2`);
}
await writeFile(chemin, JSON.stringify({
  version: 1,
  remarque: 'Fichiers sources importés sans modification. Les empreintes SHA-256 sont celles du relevé du 15/12/2026 : si une source change, la vérification échoue et le déploiement est refusé.',
  sources, fichiers,
}, null, 1) + '\n');
console.log(`${fichiers.length} fichiers listés`);
