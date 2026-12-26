#!/usr/bin/env node
// Importe de HadeethEnc.com (API publique v1, sans clé) les hadiths en français dont la référence est UNIQUEMENT
// « Rapporté par Al-Bukhârî et/ou Muslim », puis contrôle leur texte arabe contre le Bukhari et le Muslim déjà dans le dépôt
// (sources/locales/hadiths/ara-*.json). Aucun texte n'est écrit, résumé ni corrigé ici : les champs sont copiés tels que publiés.
// Conditions de HadeethEnc (https://hadeethenc.com/fr/api-docs) : texte non modifié, HadeethEnc.com cité comme source.
//   node scripts/importer-hadeethenc.mjs
// Résultat : sources/locales/hadeethenc/{hadiths.json, rapport.json, source.json}
// Contrôle (comparaison seulement, rien n'est affiché de cette forme normalisée) : le texte arabe cité de HadeethEnc est découpé en
// groupes de 3 mots consécutifs, sans voyelles ; il est retenu si au moins 90 % de ces groupes se retrouvent dans le recueil attribué.
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const sortie = join(racine, 'sources', 'locales', 'hadeethenc');
const API = 'https://hadeethenc.com/api/v1';
const SEUIL = 0.9;
const UA = { 'User-Agent': 'Mozilla/5.0' };

async function obtenir(url, essais = 4) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: UA });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) { if (i >= essais) throw new Error(`${url} : ${e.message}`); await new Promise((ok) => setTimeout(ok, 1000 * i)); }
  }
}

// Comparaison arabe : sans voyelles ni signes, formes de l'alif et du hamza unifiées (usage interne au contrôle uniquement).
const MARQUES = /[\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
const norm = (s) => s.normalize('NFC').replace(MARQUES, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '').replace(/[^\u0621-\u064a ]/g, ' ').replace(/\s+/g, ' ').trim();
const groupes = (mots) => Array.from({ length: Math.max(0, mots.length - 2) }, (_, i) => mots.slice(i, i + 3).join(' '));

const recueils = {};
for (const nom of ['bukhari', 'muslim']) {
  const d = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'hadiths', `ara-${nom}.json`), 'utf8'));
  const s = new Set();
  for (const h of d.hadiths) for (const g of groupes(norm(h.text).split(' '))) s.add(g);
  recueils[nom] = s;
}

// 1. Liste complète (les 7 catégories principales couvrent toute l'encyclopédie ; un hadith peut figurer dans plusieurs)
const ids = new Set();
for (let c = 1; c <= 7; c++) {
  const l = await obtenir(`${API}/hadeeths/list/?language=fr&category_id=${c}&page=1&per_page=1000`);
  if (l.meta.last_page !== 1 && l.meta.last_page !== '1') throw new Error(`catégorie ${c} : plusieurs pages`);
  l.data.forEach((x) => ids.add(x.id));
}
console.log(`${ids.size} hadiths dans l'encyclopédie (français)`);

// 2. Détail de chacun
const file = [...ids]; const tous = [];
await Promise.all(Array.from({ length: 6 }, async () => {
  for (let id; (id = file.shift());) tous.push(await obtenir(`${API}/hadeeths/one/?language=fr&id=${id}`));
}));
tous.sort((a, b) => Number(a.id) - Number(b.id));

// 3. Seulement Bukhari et/ou Muslim ; contrôle de l'arabe
const EST_BM = (p) => /B[uû]kh[aâ]r[iî]|Muslim/.test(p);
const retenus = [], ecartes = [];
for (const h of tous) {
  const parties = h.attribution.split(' - ').map((p) => p.trim());
  if (!parties.every(EST_BM)) continue;
  const attribues = ['bukhari', 'muslim'].filter((n) => parties.some((p) => (n === 'bukhari' ? /B[uû]kh/.test(p) : /Muslim/.test(p))));
  const citations = [...h.hadeeth_ar.matchAll(/«([^»]+)»/g)].map((m) => m[1]).join(' ') || h.hadeeth_ar;
  const g = groupes(norm(citations).split(' '));
  const trouves = g.filter((x) => attribues.some((n) => recueils[n].has(x))).length;
  const part = g.length ? trouves / g.length : null;
  const entree = {
    id: h.id, titre: h.title, francais: h.hadeeth, arabe: h.hadeeth_ar,
    reference: h.attribution, reference_ar: h.attribution_ar, degre: h.grade, degre_ar: h.grade_ar,
  };
  if (part !== null && part >= SEUIL) retenus.push({ ...entree, controle: Math.round(part * 1000) / 1000 });
  else ecartes.push({ id: h.id, recueils: attribues, groupes: g.length, part: part === null ? null : Math.round(part * 1000) / 1000,
    raison: part === null ? 'citation arabe trop courte pour être comparée' : `${Math.round(part * 100)} % des groupes de 3 mots retrouvés dans le recueil (seuil ${SEUIL * 100} %)` });
}

await mkdir(sortie, { recursive: true });
const contenu = JSON.stringify({ hadiths: retenus }, null, 1) + '\n';
await writeFile(join(sortie, 'hadiths.json'), contenu);
await writeFile(join(sortie, 'rapport.json'), JSON.stringify({
  date: new Date().toISOString().slice(0, 10), seuil: SEUIL, encyclopedie: tous.length, bukhariMuslimSeulement: retenus.length + ecartes.length,
  retenus: retenus.length, ecartes: ecartes.length, detailEcartes: ecartes,
}, null, 1) + '\n');
await writeFile(join(sortie, 'source.json'), JSON.stringify({
  nom: 'HadeethEnc.com : encyclopédie des paroles prophétiques traduites', api: `${API} (https://hadeethenc.com/fr/api-docs)`,
  conditions: 'Texte non modifié ; HadeethEnc.com cité comme source ; pas de publicité parasite ; stockage hors ligne permis',
  numeroDeVersion: 'non publié par l\'API (à demander à HadeethEnc)', langue: 'fr', date: new Date().toISOString().slice(0, 10),
  fichier: 'hadiths.json', sha256: createHash('sha256').update(contenu).digest('hex'), hadiths: retenus.length,
}, null, 1) + '\n');
console.log(`Bukhari/Muslim seulement : ${retenus.length + ecartes.length} ; retenus (arabe retrouvé ≥ ${SEUIL * 100} %) : ${retenus.length} ; écartés : ${ecartes.length}`);
