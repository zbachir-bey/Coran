// Étape 5 : fichiers de la recherche (Coran, hadiths de Bukhari et de Muslim, pages de Houdas).
// Rien n'est généré : on reclasse des textes publiés. Le texte affiché reste toujours celui de la source (mushaf de Quran Foundation,
// texte arabe de hadith-api, image de la page de Houdas). Les formes normalisées (sans voyelles, sans accents) ne servent qu'à comparer.
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { normaliserArabe } from '../src/lib/normalise.js';

export async function preparerRecherche({ racine, brut, sortie, lireJson, ecrireJson, echec }) {
  // ---- 1. Coran : texte des mots (mushaf), texte comparé (orthographe usuelle de Quran Foundation), racines (corpus de Leeds) ----
  const lemmes = JSON.parse(await readFile(join(sortie, 'vocabulaire', 'lemmes.json'), 'utf8'));
  const c = { c: [], p: [], t: [], n: [] };
  const formes = new Map(); // forme normalisée -> Set de racines normalisées
  let nonAlignes = 0;
  for (let p = 1; p <= 604; p++) {
    const page = await lireJson(`pages/${p}.json`);
    const imlaei = await lireJson(`imlaei/${p}.json`);
    const vocab = JSON.parse(await readFile(join(sortie, 'vocabulaire', `p${p}.json`), 'utf8'));
    const parCle = new Map(imlaei.verses.map((v) => [v.verse_key, v]));
    if (parCle.size !== page.verses.length) echec(`recherche : page ${p} : ${parCle.size} versets de texte comparé pour ${page.verses.length}`);
    for (const v of page.verses) {
      const im = parCle.get(v.verse_key);
      if (!im?.text_imlaei_simple?.trim()) echec(`recherche : texte comparé absent pour ${v.verse_key}`);
      const mots = v.words.filter((m) => m.char_type_name === 'word');
      const normalise = normaliserArabe(im.text_imlaei_simple);
      const motsNorm = normalise.split(' ');
      c.c.push(v.verse_key); c.p.push(p); c.t.push(mots.map((m) => m.text_uthmani)); c.n.push(normalise);
      // Racines : on associe le mot du mushaf (position) au mot comparé de même rang, seulement si les deux listes ont le même nombre de mots.
      if (motsNorm.length !== mots.length) { nonAlignes++; continue; }
      mots.forEach((m, k) => {
        const e = vocab[`${v.verse_key}:${m.position}`];
        const lem = e && e[0] >= 0 ? lemmes[e[0]] : null;
        if (lem?.r) {
          const f = motsNorm[k], r = normaliserArabe(lem.r);
          if (!formes.has(f)) formes.set(f, new Set());
          formes.get(f).add(r);
        }
      });
    }
  }
  if (c.c.length !== 6236) echec(`recherche : ${c.c.length} versets au lieu de 6236`);
  await ecrireJson('recherche/coran.json', c);
  const racines = [...new Set([...formes.values()].flatMap((s) => [...s]))].sort();
  const indice = new Map(racines.map((r, i) => [r, i]));
  await ecrireJson('recherche/racines.json', { r: racines, f: Object.fromEntries([...formes].map(([f, rs]) => [f, [...rs].map((r) => indice.get(r))])) });
  console.log(`recherche : 6236 versets ; ${formes.size} formes avec racine, ${racines.length} racines (corpus de Leeds) ; ${nonAlignes} versets sans racines car le nombre de mots diffère entre le mushaf et le texte comparé`);

  // ---- 2. Hadiths (texte arabe de hadith-api) ----
  const attendu = { bukhari: { entrees: 7589, numeros: 7563, vides: 9 }, muslim: { entrees: 7563, numeros: 7563, vides: 203 } };
  for (const [nom, att] of Object.entries(attendu)) {
    const d = await lireJson(`hadiths/ara-${nom}.json`);
    const h = d.hadiths;
    if (h.length !== att.entrees) echec(`hadiths ${nom} : ${h.length} entrées au lieu de ${att.entrees}`);
    if (new Set(h.map((x) => x.hadithnumber)).size !== h.length) echec(`hadiths ${nom} : numéros en double`);
    const vides = h.filter((x) => !x.text.trim()).length;
    if (vides !== att.vides) echec(`hadiths ${nom} : ${vides} textes vides au lieu de ${att.vides} (la source a changé ?)`);
    const idx = { n: [], l: [], t: [] };
    const livres = new Map();
    for (const x of h) {
      const l = x.reference?.book;
      if (typeof l !== 'number') echec(`hadiths ${nom} : livre manquant pour le n° ${x.hadithnumber}`);
      idx.n.push(x.hadithnumber); idx.l.push(l); idx.t.push(normaliserArabe(x.text));
      if (!livres.has(l)) livres.set(l, []);
      livres.get(l).push([x.hadithnumber, x.text, x.reference.hadith]);
    }
    await ecrireJson(`hadiths/${nom}-idx.json`, idx);
    for (const [l, lignes] of livres) await ecrireJson(`hadiths/${nom}-l${l}.json`, lignes);
    await ecrireJson(`hadiths/${nom}-livres.json`, d.metadata.sections);
    console.log(`recherche : ${nom} : ${h.length} entrées dont ${vides} sans texte (« non disponible »), ${livres.size} livres`);
  }

  // ---- 3. Houdas : images des pages + hadiths lus sur les images (scripts/ocr-houdas.py, extraire-houdas.mjs) ----
  const dossier = join(racine, 'sources', 'locales', 'houdas');
  const src = JSON.parse(await readFile(join(dossier, 'source.json'), 'utf8'));
  let pagesTotal = 0;
  for (let t = 1; t <= 4; t++) {
    await mkdir(join(sortie, 'houdas', `t${t}`), { recursive: true });
    for (let n = 1; n <= src.tomes[t].pages; n++) {
      try { await copyFile(join(dossier, `t${t}`, `${n}.webp`), join(sortie, 'houdas', `t${t}`, `${n}.webp`)); } catch { echec(`image Houdas manquante : tome ${t}, page ${n}`); }
      pagesTotal++;
    }
  }
  const dossierTexte = join(racine, 'sources', 'locales', 'houdas-texte');
  const hadithsH = JSON.parse(await readFile(join(dossierTexte, 'hadiths.json'), 'utf8'));
  const rapportH = JSON.parse(await readFile(join(dossierTexte, 'rapport.json'), 'utf8'));
  if (hadithsH.length !== rapportH.hadiths) echec(`Houdas : ${hadithsH.length} hadiths pour ${rapportH.hadiths} annoncés par rapport.json`);
  for (const h of hadithsH) {
    if (!(h.p >= 1 && h.p <= src.tomes[h.tome].pages && h.pf >= h.p && h.pf <= src.tomes[h.tome].pages)) echec(`Houdas : hadith ${h.id} : page hors du tome`);
    if (!h.t.trim()) echec(`Houdas : hadith ${h.id} vide`);
  }
  await ecrireJson('houdas/hadiths.json', hadithsH);
  const pcMots = (100 * (1 - rapportH.motsDouteux / rapportH.motsTotal)).toFixed(1);
  const pcHadiths = (100 * rapportH.hadithsSansMotDouteux / rapportH.hadiths).toFixed(1);
  console.log(`recherche : Houdas ${pagesTotal} pages, ${hadithsH.length} hadiths lus, ${pcMots} % des mots sans doute, ${pcHadiths} % des hadiths sans aucun mot douteux`);

  return {
    sources: [{
      id: 'houdas', nom: 'El-Bokhâri, « Les traditions islamiques » : traduction française d\'O. Houdas et W. Marçais, Imprimerie nationale, Paris, 1903-1914, 4 tomes',
      usage: 'Traduction française du Sahih al-Bukhari : pages du livre (images) et recherche par hadith',
      licence: 'Domaine public d\'après archive.org (« NOT_IN_COPYRIGHT »), non confirmé juridiquement pour William Marçais († 1956)',
      version: `scans de la bibliothèque de l\'université de Toronto sur archive.org (${Object.values(src.tomes).map((x) => x.archive).join(', ')}) ; SHA-256 des PDF dans sources/locales/houdas/source.json`,
      mention: `Pages du livre reproduites en images, sans modification. Texte des hadiths : lecture automatique (tesseract, images à 400 dpi), non relue et non corrigée ; ${rapportH.hadiths} hadiths retrouvés, ${pcMots} % des mots sans doute ; les mots douteux sont soulignés en orange, le lien « Voir la page » ouvre l\'image d\'origine. Introductions, notes de bas de page et tables sont exclues.`,
    }],
    absentes: [
      { id: 'muslim-fr', nom: 'Sahih Muslim : traduction française', raison: 'non disponible : aucune traduction française complète, publiée et d\'origine vérifiée n\'a été trouvée' },
      { id: 'bukhari-fr-hadith', nom: 'Bukhari : traduction française rattachée à chaque hadith', raison: 'non disponible : le livre de Houdas numérote les hadiths par chapitre et la couche de texte est trop imparfaite ; la traduction est consultable par page' },
    ],
  };
}
