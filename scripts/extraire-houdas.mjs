#!/usr/bin/env node
// Assemble les HADITHS du livre de Houdas (Bukhari, traduction française) à partir de la lecture des IMAGES des pages (scripts/ocr-houdas.py).
// Le script RANGE et CONTRÔLE, il ne réécrit jamais le sens :
//   - écarte l'en-tête courant (titre et numéro de page), les notes de bas de page, les introductions, préfaces, index et tables ;
//   - découpe le texte en chapitres (« CHAPITRE … ») et en hadiths (paragraphes numérotés 1., 2., … dans chaque chapitre) ;
//   - signale MOT PAR MOT ce qui n'est pas sûr (⟦mot⟧) : un hadith n'est pas caché pour un seul mot douteux ;
//   - seules corrections mécaniques : mots coupés en fin de ligne recollés quand le mot entier est au dictionnaire, renvois de notes
//     (petits signes ^ ( ) collés aux mots) retirés ; rien d'autre.
//   node scripts/extraire-houdas.mjs <dossier de travail de ocr-houdas.py>
// Résultat : sources/locales/houdas-texte/hadiths.json et rapport.json, docs/controle-houdas.md
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import nspell from 'nspell';
import dictionnaire from 'dictionary-fr';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const travail = process.argv[2];
if (!travail) { console.error('Usage : node scripts/extraire-houdas.mjs <dossier de travail de ocr-houdas.py>'); process.exit(1); }
const sortie = join(racine, 'sources', 'locales', 'houdas-texte');
await mkdir(sortie, { recursive: true });
const TOMES = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'houdas', 'source.json'), 'utf8')).tomes;

const sp = nspell(dictionnaire);
const SEUIL_CONF_MOT = 55, SEUIL_FREQUENCE = 4, SEUIL_CONF_MOYENNE = 80;
const mediane = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const quantile = (a, q) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };
const lev = (a, b) => { const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
const estChapitre = (t) => { const u = t.toUpperCase().replace(/[^A-Z]/g, ''); return u.length >= 6 && u.length <= 10 && lev(u, 'CHAPITRE') <= 2 && !/[a-z]{3}/.test(t.slice(1)); };
const estTitre = (t) => { const u = t.toUpperCase().replace(/[^A-Z]/g, ''); return u.length >= 4 && u.length <= 6 && lev(u, 'TITRE') <= 1 && t === t.toUpperCase(); };
const MOTS_HORS_LIVRE = /INDEX|TABLE|AVANT|PR[ÉE]FACE|ERRATA|INTRODUCTION|NOTICE|SOMMAIRE|BIBLIOGRAPHIE|ADDITIONS|CORRECTIONS/i;

// ---------- 1. Pages : en-tête, corps, notes ----------
const pages = []; // { tome, page, corps: lignes, entete, rapport }
const stat = { pages: 0, absentes: 0, pagesCorps: 0, pagesHorsLivre: 0, notesLignes: 0 };
for (let t = 1; t <= 4; t++) {
  for (let p = 1; p <= TOMES[t].pages; p++) {
    stat.pages++;
    let d;
    try { d = JSON.parse(await readFile(join(travail, `t${t}`, `${p}.json`), 'utf8')); } catch { stat.absentes++; continue; }
    const H = d.h || 3800;
    const entete = d.lignes.filter((l) => l.t < 0.088 * H);
    const reste = d.lignes.filter((l) => l.t >= 0.088 * H && l.mots.some((m) => /\p{L}|\d/u.test(m[0])));
    const texteEntete = entete.map((l) => l.mots.map((m) => m[0]).join(' ')).join(' ');
    // Une page du livre porte un titre courant en majuscules (TITRE II., DE LA FOI.) ; les pages de garde, préfaces et index n'en ont pas ou portent un autre titre.
    const lettres = texteEntete.replace(/[^A-Za-zÀ-ÿ]/g, '');
    const majus = lettres.replace(/[^A-ZÀ-Ý]/g, '').length;
    const enteteTitre = lettres.length >= 4 && majus / lettres.length >= 0.55;
    const debutPage = reste.slice(0, 6).map((l) => l.mots.map((m) => m[0]).join(' ')).join(' ');
    const horsLivre = MOTS_HORS_LIVRE.test(texteEntete) || /TABLE DES MATI|AVERTISSEMENT|ÉDITEUR|[ÉE]cole des langues|INDEX |PR[ÉE]FACE|ERRATA/i.test(debutPage);
    // Notes de bas de page : bloc final, séparé du corps par un blanc plus grand et fait de lignes plus petites.
    const hauteurs = reste.map((l) => l.h).filter((h) => h > 0);
    const Hb = quantile(hauteurs, 0.7);
    const pas = []; for (let i = 1; i < reste.length; i++) pas.push(reste[i].t - reste[i - 1].t);
    const pasMed = mediane(pas) || 90;
    let debutNotes = reste.length;
    for (let i = reste.length - 1; i >= 1; i--) {
      if (reste[i].t < 0.55 * H) break;
      const bloc = reste.slice(i);
      const ecart = reste[i].t - reste[i - 1].t;
      const petit = mediane(bloc.map((l) => l.h)) < 0.88 * Hb;
      const premier = reste[i].mots[0][0];
      if (ecart > 1.35 * pasMed && petit && !estChapitre(premier) && !estTitre(premier)) { debutNotes = i; break; }
    }
    // Pas d'écart net : bloc final de lignes petites (notes d'une page sans blanc visible)
    if (debutNotes === reste.length) {
      let i = reste.length;
      while (i > 0 && reste[i - 1].t > 0.6 * H && reste[i - 1].h < 0.8 * Hb && !estChapitre(reste[i - 1].mots[0][0])) i--;
      if (reste.length - i >= 2) debutNotes = i;
    }
    const corps = reste.slice(0, debutNotes);
    stat.notesLignes += reste.length - debutNotes;
    const estCorps = enteteTitre && !horsLivre;
    pages.push({ tome: t, page: p, corps, estCorps, horsLivre, debut: debutPage, nl: reste.length, w: d.w, texteEntete });
  }
}

// Le titre courant n'est imprimé que sur une page sur deux (ou mal lu) : entre la première et la dernière page à titre courant d'un tome,
// toute page pleine (≥ 20 lignes) qui ne porte pas un titre d'index, de table, etc. est une page du livre.
for (let t = 1; t <= 4; t++) {
  const pt = pages.filter((x) => x.tome === t);
  const avec = pt.filter((x) => x.estCorps);
  if (!avec.length) continue;
  const fin = pt.find((x) => x.page > 300 && /TABLE DES MATI/i.test(x.texteEntete + ' ' + x.debut));
  const a = avec[0].page, b = fin ? fin.page - 1 : avec[avec.length - 1].page;
  for (const x of pt) if (x.page > b) x.estCorps = false;
  for (const x of pt) if (!x.estCorps && x.page > a && x.page < b && !x.horsLivre && x.nl >= 20) x.estCorps = true;
}
for (const x of pages) { if (x.estCorps) stat.pagesCorps++; else stat.pagesHorsLivre++; }

// ---------- 2. Jetons ----------
const ELISIONS = /^(?:[ldjmtscn]|qu|jusqu|lorsqu|puisqu)['’]/i;
const nettoyer = (t) => t.replace(/^[\[\](){}«»"“”„:;,.!?…\-–—*'’`‘]+|[\[\](){}«»"“”„:;,.!?…\-–—*'’`]+$/g, '');
const valide = (m) => { if (!m) return false; const b = m.toLowerCase(); return sp.correct(m) || sp.correct(b) || sp.correct(m[0].toUpperCase() + b.slice(1)); };
const motValide = (m) => { let x = m; const e = ELISIONS.exec(x); if (e) x = x.slice(e[0].length); return valide(x) || x.split('-').every((q) => q === '' || valide(q) || /^\d+$/.test(q)); };
const estRenvoi = (t) => !/\p{L}{2}/u.test(t) && /[\^()©®°*]/.test(t) || /^\(?[\^\d]*\)?$/.test(t) && /[\^()]/.test(t) || /^[\^]+\p{L}?$/u.test(t);

const jetons = []; // { t, conf, page, tome, debutLigne, indent, x, y, w, h }
for (const pg of pages) {
  if (!pg.estCorps) continue;
  const lefts = pg.corps.map((l) => l.l);
  const marge = quantile(lefts, 0.3);
  const seuilIndent = Math.max(28, 0.012 * (pg.w || 2367));
  const Hb = quantile(pg.corps.map((l) => l.h), 0.6);
  pg.corps.forEach((l) => {
    l.mots.forEach((m, i) => {
      jetons.push({ t: m[0], conf: m[1], page: pg.page, tome: pg.tome, debutLigne: i === 0, indent: i === 0 && l.l - marge > seuilIndent, x: m[2], y: m[3], w: m[4], h: m[5], ligneH: l.h, Hb });
    });
    jetons.push({ saut: true, page: pg.page, tome: pg.tome });
  });
  jetons.push({ finPage: true, page: pg.page, tome: pg.tome });
}

// ---------- 3. Chapitres et hadiths ----------
const hadiths = [];
let chapitre = null, titre = null, courant = null, attendu = 1, nbChapitres = 0;
const rapport = { chapitresSansNumero: 0, numerosSauts: 0 };
// Marqueur de hadith : « 1. », « 12. » ou une lettre que la lecture prend pour un chiffre (l, I, L, T, |, !, %…). Renvoie { v: valeur lue ou null }.
const estMarqueur = (t) => { const m = /^[^\p{L}\d]{0,2}(\d{1,3}|[lIiLT|!%/7])\s*[.,]$/u.exec(t); return m ? { v: /^\d/.test(m[1]) ? Number(m[1]) : null } : null; };
const ouvrir = (j, numero, statut) => {
  courant = { tome: j.tome, page: j.page, pageFin: j.page, chapitre, titre, numero, statut, toks: [] };
  hadiths.push(courant);
};
let enTete = null; // jetons du titre de chapitre en cours de lecture
/** Chapitre dont le premier marqueur de hadith n'a pas été lu : le titre s'arrête à la première ligne de taille normale (hors petites capitales) ; le reste est un hadith « début incertain ». */
function finirEnTete(force) {
  if (!enTete || enTete.titre) { enTete = null; return; }
  const toks = enTete.toks.filter((x) => !x.saut && !x.finPage);
  let idx = -1;
  for (let k = 1; k < enTete.toks.length; k++) { const x = enTete.toks[k]; if (x.debutLigne && x.ligneH >= 0.88 * x.Hb && /^[\p{Lu}«"“‘'1-9]/u.test(x.t) && enTete.toks.slice(k).filter((y) => y.t).length >= 6) { idx = k; break; } }
  if (idx < 0 && !force && toks.length <= 60) { chapitre.toks = enTete.toks; enTete = null; return; } // titre seul, sans hadith
  if (idx < 0) idx = Math.min(45, enTete.toks.length - 1);
  chapitre.toks = enTete.toks.slice(0, idx);
  const reste = enTete.toks.slice(idx);
  const t0 = reste.find((x) => x.t);
  if (t0) { ouvrir(t0, null, 'début incertain'); courant.toks.push(...reste); courant.pageFin = reste[reste.length - 1].page; rapport.chapitresSansNumero++; }
  enTete = null;
}
for (let i = 0; i < jetons.length; i++) {
  const j = jetons[i];
  if (j.saut || j.finPage) { if (courant && j.finPage) courant.pageFin = j.page; if (j.saut) (enTete ? enTete.toks : courant?.toks)?.push(j); continue; }
  const prochain = (k) => { let n = i + 1; while (n < jetons.length && (jetons[n].saut || jetons[n].finPage)) n++; return k ? null : jetons[n]; };
  if (j.debutLigne && estChapitre(j.t)) {
    // nouveau chapitre : le titre court jusqu'au premier « 1. » en retrait
    finirEnTete(false);
    courant = null; enTete = { toks: [j], tome: j.tome, page: j.page }; attendu = 1; nbChapitres++;
    chapitre = { toks: [], tome: j.tome, page: j.page };
    continue;
  }
  if (j.debutLigne && estTitre(j.t) && j.ligneH > 0) {
    finirEnTete(false);
    courant = null; enTete = { toks: [j], titre: true, tome: j.tome, page: j.page }; continue;
  }
  if (enTete) {
    if (j.debutLigne && j.indent && estMarqueur(j.t) && !enTete.titre && (estMarqueur(j.t).v === null || estMarqueur(j.t).v === 1)) {
      chapitre.toks = enTete.toks;
      enTete = null; ouvrir(j, 1, 'lu'); attendu = 2; continue;
    }
    if (j.debutLigne && j.indent && estMarqueur(j.t) && enTete.titre && (estMarqueur(j.t).v === null || estMarqueur(j.t).v === 1)) { enTete = null; ouvrir(j, 1, 'lu'); attendu = 2; continue; }
    enTete.toks.push(j);
    if (!enTete.titre && enTete.toks.length > 90) finirEnTete(true);
    continue;
  }
  if (!courant) continue;
  // nouveau hadith du même chapitre : paragraphe en retrait commençant par un marqueur de numéro
  if (j.debutLigne && j.indent) {
    const mq = estMarqueur(j.t);
    if (mq) {
      if (mq.v === null || mq.v === attendu) { ouvrir(j, attendu, mq.v === null ? 'numéro mal lu' : 'lu'); attendu++; continue; }
      if (mq.v > attendu && mq.v <= attendu + 3) { courant.statut += ' ; numéro suivant non lu'; ouvrir(j, mq.v, 'lu (saut de numéro)'); attendu = mq.v + 1; rapport.numerosSauts++; continue; }
      ouvrir(j, attendu, `numéro lu « ${mq.v} » au lieu de ${attendu}`); attendu++; rapport.numerosSauts++; continue;
    }
  }
  courant.toks.push(j);
}
finirEnTete(false);

// ---------- 4. Texte des hadiths : renvois retirés, mots recollés, mots douteux ----------
const statMots = new Map();
const chapitres = [...new Set(hadiths.map((h) => h.chapitre).filter(Boolean))];
for (const h of [...hadiths, ...chapitres]) for (const k of h.toks) { if (k.saut || k.finPage) continue; const c = nettoyer(k.t); if (!c) continue; const e = statMots.get(c) ?? { nb: 0, conf: 0 }; e.nb++; e.conf += k.conf; statMots.set(c, e); }
function raison(tok) {
  const c = nettoyer(tok.t);
  if (!c || !/\p{L}/u.test(c)) return null;
  if (/\d/.test(c) && /\p{L}/u.test(c)) return 'chiffre dans un mot';
  if (/[^\p{L}\p{M}'’‘“”\-.,;:!?()«»\[\]"–—…ʿʾʻʼ]/u.test(c)) return 'caractère étranger';
  if (c.length === 1 && !/^[aàâyYIVXLCDMJÀÔôOeE]$/.test(c)) return 'lettre isolée';
  const nu = c.replace(/^[‘ʿʾʻʼ'’“"]+/, '');
  if (motValide(nu)) return tok.conf < 25 && nu.length >= 4 ? `lecture peu sûre (confiance ${Math.round(tok.conf)} %)` : null;
  const s = statMots.get(c);
  if (s && s.nb >= SEUIL_FREQUENCE && s.conf / s.nb >= SEUIL_CONF_MOYENNE && /^\p{Lu}/u.test(nu) && tok.conf >= SEUIL_CONF_MOT) return null; // nom répété et bien lu
  if (tok.conf < SEUIL_CONF_MOT) return `lecture peu sûre (confiance ${Math.round(tok.conf)} %)`;
  return 'hors dictionnaire';
}
const raisons = new Map(), exemples = new Map();
let motsTotal = 0, motsDouteux = 0, renvois = 0, recolles = 0;
const RENVOI_COLLE = /[®©°]\)?[,.;:]?$|\(\^\)[,.;:]?$|\^+\d*[,.;:]?$/;
/** Jetons -> texte : renvois retirés, mots coupés recollés, mots douteux entre ⟦ ⟧. */
function assembler(toks) {
  const mots = []; // { t, conf }
  let prec = null;
  for (const k0 of toks) {
    if (k0.finPage) continue;
    if (k0.saut) { prec = { saut: true }; continue; }
    if (estRenvoi(k0.t)) { renvois++; continue; }
    let k = k0;
    if (RENVOI_COLLE.test(k.t) && /\p{L}{3}/u.test(k.t)) { const fin = /[,.;:]$/.exec(k.t)?.[0] ?? ''; k = { ...k, t: k.t.replace(RENVOI_COLLE, '') + fin }; renvois++; }
    // mot coupé en fin de ligne : « vou- » + « drais »
    if (prec?.saut && mots.length && /-$/.test(mots[mots.length - 1].t) && /^\p{Ll}/u.test(k.t)) {
      const a = mots[mots.length - 1], entier = a.t.slice(0, -1) + nettoyer(k.t);
      const fin = k.t.slice(nettoyer(k.t).length);
      if (valide(entier.toLowerCase())) { a.t = entier + fin; a.conf = Math.min(a.conf, k.conf); recolles++; prec = null; continue; }
      a.t = a.t + k.t; a.conf = Math.min(a.conf, k.conf); prec = null; continue; // trait d'union conservé (Abou-Horaira)
    }
    mots.push({ t: k.t, conf: k.conf }); prec = null;
  }
  let nd = 0;
  const texte = mots.map((m) => {
    motsTotal++; const r = raison(m);
    if (!r) return m.t;
    motsDouteux++; nd++; const k = r.replace(/\d+/g, 'N'); raisons.set(k, (raisons.get(k) ?? 0) + 1);
    if (!exemples.has(k)) exemples.set(k, []); if (exemples.get(k).length < 12) exemples.get(k).push(m.t);
    return `⟦${m.t}⟧`;
  }).join(' ');
  return { texte, nd, w: mots.length };
}
const texteChapitre = new Map();
const sortieH = [];
for (const h of hadiths) {
  const a = assembler(h.toks);
  if (!/\p{L}/u.test(a.texte)) continue;
  let ch = null;
  if (h.chapitre) { if (!texteChapitre.has(h.chapitre)) texteChapitre.set(h.chapitre, assembler(h.chapitre.toks).texte); ch = texteChapitre.get(h.chapitre); }
  sortieH.push({ tome: h.tome, p: h.page, pf: h.pageFin, ch, n: h.numero, s: h.statut, t: a.texte, d: a.nd, w: a.w });
}
// numéros de chapitre uniques pour le regroupement à l'affichage
sortieH.forEach((h, i) => { h.id = i + 1; });
await writeFile(join(sortie, 'hadiths.json'), JSON.stringify(sortieH));

// ---------- 5. Contrôle ----------
const surs = sortieH.filter((h) => h.d === 0 && h.s.startsWith('lu')).length;
const incertains = sortieH.filter((h) => h.s === 'début incertain').length;
const rap = {
  pages: stat.pages, pagesSansLecture: stat.absentes, pagesDuLivre: stat.pagesCorps, pagesHorsLivre: stat.pagesHorsLivre, lignesDeNotesEcartees: stat.notesLignes,
  chapitres: nbChapitres, hadiths: sortieH.length, hadithsSansMotDouteux: surs, hadithsDebutIncertain: incertains, motsTotal, motsDouteux, renvoisRetires: renvois, motsRecolles: recolles,
  ...rapport,
};
await writeFile(join(sortie, 'rapport.json'), JSON.stringify(rap, null, 1) + '\n');
console.log(JSON.stringify(rap, null, 1));
if (process.env.DEBUG) for (const [k, n] of [...raisons].sort((a, b) => b[1] - a[1])) console.log(n, k, exemples.get(k).join(' | '));
console.log(`part de hadiths sans aucun mot douteux : ${(100 * surs / sortieH.length).toFixed(1)} % ; mots non douteux : ${(100 * (1 - motsDouteux / motsTotal)).toFixed(1)} %`);
