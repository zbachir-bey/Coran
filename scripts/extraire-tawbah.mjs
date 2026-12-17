#!/usr/bin/env node
// Assemble le texte français du livre Tawbah à partir de la lecture des IMAGES des pages (scripts/ocr-tawbah.py : tesseract, 400 dpi,
// renvois de notes et numéros de versets lus à part). La couche texte d'Acrobat n'est plus utilisée.
// Le script RANGE et CONTRÔLE, il ne réécrit jamais le sens :
//   - découpe le texte de la page en versets (d'après les numéros de verset lus et la liste des versets de la page du mushaf) ;
//   - relie chaque renvoi de note (petit numéro en exposant) à la note du même numéro, PAGE PAR PAGE (la numérotation repart de 1) ;
//   - recolle une note qui déborde sur la page suivante ;
//   - signale MOT PAR MOT ce qui n'est pas sûr (⟦d|mot⟧) : un verset n'est plus caché pour un seul mot douteux ;
//   - n'applique que deux corrections mécaniques, toutes deux journalisées : « ) » lu à la place de « ] » (décision de Patrick) et
//     mots collés par l'OCR séparés quand le résultat est composé de mots du dictionnaire ; plus les corrections faites par Patrick.
//   node scripts/extraire-tawbah.mjs <dossier de travail de ocr-tawbah.py>      (prérequis : npm run donnees)
// Résultat : sources/locales/tawbah-texte/{1..114}.json, rapport.json, docs/controle-tawbah*.md, journaux, <travail>/suspects.json
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import nspell from 'nspell';
import dictionnaire from 'dictionary-fr';

const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const travail = process.argv[2];
if (!travail) { console.error('Usage : node scripts/extraire-tawbah.mjs <dossier de travail de ocr-tawbah.py>'); process.exit(1); }
const sortie = join(racine, 'sources', 'locales', 'tawbah-texte');
await mkdir(sortie, { recursive: true });

// ---------- Lecture des pages OCR ----------
const ocr = [];
let absentes = 0;
for (let n = 1; n <= 604; n++) { try { ocr[n] = JSON.parse(await readFile(join(travail, 'ocr', `p${n}.json`), 'utf8')); } catch { ocr[n] = { lignes: [] }; absentes++; } }
if (absentes) console.warn(`ATTENTION : ${absentes} page(s) sans lecture (résultats partiels)`);
const pagesJson = [];
for (let n = 1; n <= 604; n++) pagesJson[n] = JSON.parse(await readFile(join(racine, 'public', 'data', 'pages', `${n}.json`), 'utf8'));
// Corrections faites à la main par Patrick (facultatif) : { "mots": { "lu": "correct" }, "ids": { "p12:340:1500": "correct" } }
let correctionsPatrick = { mots: {}, ids: {}, regles: {}, bons: [] };
try { correctionsPatrick = { mots: {}, ids: {}, regles: {}, bons: [], ...JSON.parse(await readFile(join(racine, 'sources', 'locales', 'tawbah-corrections-patrick.json'), 'utf8')) }; } catch { /* aucune correction */ }

// ---------- Jeu de caractères et contrôle des mots ----------
// Le français contient de la translittération arabe (Ḥamd, Muḥammad, Khaṭṭâb, Al-Nihâyah, ʿ ʾ, accents) et le symbole ﷺ :
// ils font partie du jeu de caractères admis et ne sont pas des erreurs.
const LETTRES = /^[\p{Script=Latin}\u0300-\u036F\u02BB\u02BC\u02BE\u02BF\u2018\u2019'’\-]+$/u; // lettres latines, diacritiques, ʻ ʼ ʾ ʿ, apostrophes
const AUTORISES = /[^\p{L}\p{M}\d\s'’‘ʿʾʻʼ\-.,;:!?()«»\[\]"“”–—…⟦⟧|^*/&%+=°\uFDFA]/u; // tout ce qui n'est pas ici est un caractère étranger
const sp = nspell(dictionnaire);
const ELISIONS = /^(?:[ldjmtscn]|qu|jusqu|lorsqu|puisqu)['’]/i;
const nettoyer = (t) => t.replace(/^[\[\](){}«»"“”„:;,.!?…\-–—*'’`‘]+|[\[\](){}«»"“”„:;,.!?…\-–—*'’`]+$/g, '');
const valide = (m) => { if (!m) return false; const b = m.toLowerCase(); return sp.correct(m) || sp.correct(b) || sp.correct(m[0].toUpperCase() + b.slice(1)); };

// Fréquence et confiance moyenne de chaque mot dans tout le livre : une forme absente du dictionnaire, très répétée ET bien lue,
// est une translittération (Ibrâhîm…). Une forme répétée mais mal lue reste suspecte.
const stat = new Map();
for (let n = 1; n <= 604; n++) for (const l of ocr[n].lignes) for (const m of l.mots) {
  const k = nettoyer(m.t).replace(ELISIONS, '').toLowerCase(); if (!k) continue;
  const e = stat.get(k) ?? { nb: 0, conf: 0 }; e.nb++; e.conf += m.conf; stat.set(k, e);
}
const SEUIL_FREQUENCE = 4, SEUIL_CONF_MOYENNE = 80, SEUIL_CONF_MOT = 45;
const norm = (x) => (x ?? '').normalize('NFC').replace(/['’‘`]/g, "'").replace(/[\s.,;:!?()\[\]«»"]/g, '');
// Confiance faible : levée si la seconde lecture du mot (image 1200 dpi, lu seul) donne exactement la même chose
// Un mot du dictionnaire lu avec une confiance faible n'est douteux que si la seconde lecture le contredit ET que la confiance est très basse.
const peuSur = (tok, m) => {
  if (tok.conf >= SEUIL_CONF_MOT || m.length < 4) return null;
  if (tok.alt !== undefined && norm(tok.alt) === norm(tok.t)) return null;
  if (tok.conf >= 25) return null;
  return tok.alt && norm(tok.alt) !== norm(tok.t) ? `deux lectures différentes : « ${tok.t} » / « ${tok.alt} »` : `lecture peu sûre (confiance ${Math.round(tok.conf)} %)`;
};

// Raison pour laquelle un mot est douteux (ou null s'il est sûr)
const bons = new Set(correctionsPatrick.bons);
function raisonMot(tok) {
  const t = tok.t;
  if (bons.has(nettoyer(t))) return null; // lecture confirmée par Patrick
  if (/^⟦/.test(t)) return null;
  let m = nettoyer(t);
  if (!m) return null;
  if (/\d/.test(m)) return /[^\d]/.test(m) && !/^\d+$/.test(m) && !/^\d+[.,]\d+$/.test(m) && !/^\d+(?:er|e|ème|è)$/.test(m) ? 'chiffre collé à des lettres' : null;
  if (AUTORISES.test(m)) return 'caractère étranger';
  if (tok.pt) return 'point souscrit (ḥ ṭ ṣ ḍ ẓ) à vérifier';
  const sansElision = m.replace(ELISIONS, '');
  if (!sansElision) return null;
  m = sansElision;
  if (m.length === 1) return /^[aàyAÀYÉôÔ]$/.test(m) ? null : 'lettre isolée';
  const bas = m.toLowerCase();
  const ok = valide(m) || (m.includes('-') && m.split('-').every((p) => !p || p.length < 2 || valide(p) || stat.get(p.toLowerCase())?.nb >= SEUIL_FREQUENCE));
  if (ok) return peuSur(tok, m);
  // mot rare mais très répété et très bien lu (zakat, qurayshites…) : emprunt ou nom, pas une erreur de lecture
  const sb = stat.get(bas);
  if (/^\p{L}+$/u.test(m) && m.length >= 4 && sb && sb.nb >= 8 && sb.conf / sb.nb >= 88 && tok.conf >= SEUIL_CONF_MOT) return null;
  const translitteration = /^\p{Lu}/u.test(m) || /[-âîûêôÂÎÛÊÔāīūḥṭṣḍẓʿʾ‘]/u.test(m);
  const s = stat.get(bas);
  if (translitteration && m.length >= 4 && s && s.nb >= SEUIL_FREQUENCE && s.conf / s.nb >= SEUIL_CONF_MOYENNE) return peuSur(tok, m);
  return tok.alt && norm(tok.alt) !== norm(tok.t) ? `mot absent du dictionnaire ; autre lecture : « ${tok.alt} »` : 'mot absent du dictionnaire';
}

// ---------- Corrections mécaniques journalisées ----------
const journalHomoglyphes = [], journalApostrophes = [], journalCrochets = [], journalScissions = [], journalCesures = [], journalPatrick = [];
// Mots collés par la lecture (« plutôtentrer ») : séparés seulement si le mot n'existe pas, s'il se décompose en mots du dictionnaire
// (chaque morceau d'au moins 3 lettres, ou un petit mot-outil courant) ET si cette décomposition est la SEULE possible
// (« couchésonfils » = couchés on fils / couché son fils : ambigu, donc laissé tel quel et signalé).
const MOTS_OUTILS = new Set(['de', 'la', 'le', 'du', 'au', 'un', 'en', 'et', 'ou', 'il', 'on', 'ne', 'se', 'ce', 'me', 'te', 'si', 'ni', 'je', 'tu', 'à', 'a', 'y', 'ô']);
const frequent = (w) => valide(w) && (stat.get(w.toLowerCase())?.nb ?? 0) >= 15; // mot courant du livre
function scinder(m) {
  const lettres = [...m];
  if (lettres.length < 4 || !/^[\p{L}'’]+$/u.test(m) || valide(m) || /[-]/.test(m)) return null;
  const bonMorceau = (s, premier) => /^(?:[ldsnjmtc]|qu|jusqu|lorsqu|puisqu)['’]$/i.test(s) || (MOTS_OUTILS.has(s.toLowerCase()) && (premier || s === s.toLowerCase())) || (s.length >= 3 && frequent(s) && (premier || s === s.toLowerCase()));
  const trouvees = [];
  const rec = (debut, morceaux) => {
    if (trouvees.length > 1 || morceaux.length > 4) return;
    if (debut === lettres.length) { if (morceaux.length >= 2) trouvees.push([...morceaux]); return; }
    for (let fin = lettres.length; fin > debut; fin--) {
      const p = lettres.slice(debut, fin).join('');
      if (bonMorceau(p, morceaux.length === 0)) rec(fin, [...morceaux, p]);
    }
  };
  rec(0, []);
  return trouvees.length === 1 ? trouvees[0] : null;
}

// ---------- Normalisations mécaniques (journalisées) ----------
const VOYELLE = /^[aeiouyàâäéèêëîïôöùûüœæhAEIOUYÀÂÄÉÈÊËÎÏÔÖÙÛÜŒÆH]/u;
const variantesIl = (m) => { // l minuscule / I majuscule confondus par la lecture : seule variante valide
  const pos = [...m].map((c, i) => (c === 'l' || c === 'I' ? i : -1)).filter((i) => i >= 0);
  if (!pos.length || pos.length > 4) return null;
  const bons = [];
  for (let mask = 1; mask < 1 << pos.length; mask++) {
    const a = [...m]; pos.forEach((p, k) => { if (mask & (1 << k)) a[p] = a[p] === 'l' ? 'I' : 'l'; });
    const v = a.join(''); if (valide(v)) bons.push(v);
  }
  return bons.length === 1 ? bons[0] : null;
};
function normaliser(toks, ou) {
  const res = [];
  const log = (avant, apres) => journalApostrophes.push({ ou, avant, apres });
  for (let i = 0; i < toks.length; i++) {
    let tok = toks[i];
    if (tok.marqueur || tok.repere) { res.push(tok); continue; }
    let t = tok.t;
    // apostrophe doublée par la lecture : l’'Omniscient
    if (/['’‘]{2,}/.test(t)) { const n = t.replace(/['’‘]{2,}/g, '’'); log(t, n); t = n; }
    // lettre d'élision isolée suivie d'une voyelle : « s enfla » → « s’enfla »
    const suivant = toks[i + 1];
    if (/^(?:[ldsnjmtcLDSNJMTC]|qu|Qu|jusqu|lorsqu|puisqu)$/.test(t) && suivant && !suivant.marqueur && !suivant.repere && VOYELLE.test(suivant.t)) {
      const n = t + '’' + suivant.t; log(`${t} ${suivant.t}`, n);
      res.push({ ...tok, t: n, conf: Math.min(tok.conf, suivant.conf) }); i++; continue;
    }
    // ponctuation collée : « dit:«Les » → « dit: «Les »
    const g = /^(.*\p{L}[:;,.!?])(«.+)$/u.exec(t);
    if (g) { journalScissions.push({ ou, avant: t, apres: `${g[1]} ${g[2]}` }); res.push({ ...tok, t: g[1] }, { ...tok, t: g[2] }); continue; }
    const core = nettoyer(t);
    if (core && !valide(core) && !/\d/.test(core)) {
      // élision dont l'apostrophe a disparu : « lici-bas » → « l’ici-bas »
      const e = /^([ldsnjmtcLDSNJMTC])(.{3,})$/u.exec(core);
      if (e && VOYELLE.test(e[2]) && frequent(e[2]) && !(core in correctionsPatrick.mots)) { const n = t.replace(core, e[1] + '’' + e[2]); log(t, n); t = n; }
      else {
        const h = variantesIl(core);
        if (h) { const n = t.replace(core, h); journalHomoglyphes.push({ ou, avant: t, apres: n }); t = n; }
      }
    }
    res.push(t === tok.t ? tok : { ...tok, t });
  }
  return res;
}

// Seule autre correction (décidée par Patrick le 17/12/2026) : « ) » lu à la place de « ] », uniquement quand il ferme un « [ » resté ouvert
function corrigerCrochets(toks, ou) {
  const pile = [];
  for (const tok of toks) {
    if (/^⟦/.test(tok.t)) continue;
    let s = '';
    for (const c of tok.t) {
      if (c === '[' || c === '(') pile.push(c);
      else if (c === ']') { if (pile[pile.length - 1] === '[') pile.pop(); }
      else if (c === ')') {
        const haut = pile.pop();
        if (haut === '[') { journalCrochets.push({ ou, avant: tok.t, apres: s + ']' + tok.t.slice(s.length + 1) }); s += ']'; continue; }
      }
      s += c;
    }
    tok.t = s;
  }
}

// ---------- Mise en forme d'une page OCR en lignes de jetons ----------
const motifNote = /^\s*(\d{1,2})\s?[.,]\s/;
const estTitre = (l) => { const lettres = l.replace(/[^\p{L}]/gu, ''); return lettres.length >= 4 && lettres === lettres.toUpperCase() && !/[a-zé]/.test(l.replace(/[^\p{Ll}]/gu, '')); };
function lignesDePage(n) {
  const lig = [];
  let prec = null;
  for (const l of ocr[n].lignes) {
    const cle = `${l.bloc}:${l.par}`;
    const toks = l.mots.map((m) => ({ ...m, page: n }));
    if (prec !== null && cle !== prec) lig.push({ vide: true });
    lig.push({ toks, txt: toks.map((m) => m.t).join(' '), y: l.y, y1: l.y1 });
    prec = cle;
  }
  return lig;
}
// Jointure des mots coupés en fin de ligne (« musul- / mans ») : jointe si le mot obtenu est dans le dictionnaire, sinon le trait d'union reste
function recoller(lignesToks, ou) {
  const res = [];
  for (let i = 0; i < lignesToks.length; i++) {
    const toks = lignesToks[i];
    const dernier = toks[toks.length - 1];
    const suivante = lignesToks[i + 1];
    if (dernier && suivante?.length && /[\p{L}]-$/u.test(dernier.t) && !/^⟦/.test(suivante[0].t) && /^[\p{L}]/u.test(suivante[0].t)) {
      const debut = dernier.t.slice(0, -1);
      const b = suivante[0].t;
      const bn = nettoyer(b);
      const colle = nettoyer(debut) + bn;
      if (valide(colle) && !/^\p{Lu}/u.test(bn)) {
        const apres = /[,.;:!?»\])]*$/.exec(b)[0];
        journalCesures.push({ ou, avant: `${dernier.t} ${b}`, apres: debut + b });
        dernier.t = debut + b; dernier.conf = Math.min(dernier.conf, suivante[0].conf);
        dernier.recolle = true;
        suivante.shift();
      } else {
        dernier.t = dernier.t + b; dernier.conf = Math.min(dernier.conf, suivante[0].conf);
        suivante.shift(); // trait d'union conservé : mot composé (Al-Bukhârî) ou mot coupé non reconnu (contrôlé ensuite)
      }
    }
    res.push(toks);
  }
  return res;
}

// ---------- Découpage d'une page : corps, notes ----------
const resultatPages = [];
let derniereNote = 0;
for (let n = 1; n <= 604; n++) {
  const lig = lignesDePage(n);
  const raisons = [];
  let f = -1;
  for (let i = 1; i < lig.length; i++) {
    if (lig[i].vide) continue;
    const m = motifNote.exec(lig[i].txt);
    if (!m) continue;
    const num = Number(m[1]);
    if ((num === 1 || num === derniereNote + 1) && (lig[i - 1].vide || (i > 1 && lig[i - 2].vide))) { f = i; break; }
  }
  let debutBas = f, suite = [];
  if (f > 0) {
    let k = f - 1;
    while (k >= 0 && !lig[k].vide) k--;
    if (k + 1 < f) { suite = lig.slice(k + 1, f).map((l) => l.toks); debutBas = k + 1; }
  }
  const corpsLig = (f < 0 ? lig : lig.slice(0, debutBas)).filter((l) => !l.vide);
  const basLig = f < 0 ? [] : lig.slice(f).filter((l) => !l.vide);
  // Notes numérotées
  const notes = []; let attendu = null;
  for (const l of basLig) {
    const m = motifNote.exec(l.txt);
    const num = m ? Number(m[1]) : null;
    if (m && (attendu === null ? true : num === attendu)) {
      const toks = [...l.toks]; toks.shift(); // « 12. » : premier jeton = le numéro
      if (!/^\d{1,2}[.,]$/.test(l.toks[0].t)) { // numéro collé au mot suivant (« 1.Moïse ») : on retire seulement le préfixe numérique
        toks.unshift({ ...l.toks[0], t: l.toks[0].t.replace(/^\d{1,2}\s?[.,]/, '') });
        toks.splice(1, 1);
      }
      notes.push({ n: num, lignes: [toks] }); attendu = num + 1;
    } else if (notes.length) notes[notes.length - 1].lignes.push(l.toks);
    else raisons.push('texte avant la première note');
  }
  const entete = corpsLig.filter((l) => estTitre(l.txt)).map((l) => l.txt);
  const corps = corpsLig.filter((l) => !estTitre(l.txt)).map((l) => l.toks);
  resultatPages.push({ n, entete, corps, notes, suite, raisons, aNotes: f >= 0 });
  if (notes.length) derniereNote = notes[notes.length - 1].n; else if (f < 0) derniereNote = 0;
}
// Les mots coupés en fin de ligne sont recollés (corps et notes séparément)
for (const pg of resultatPages) {
  pg.corpsToks = recoller(pg.corps, `p. ${pg.n} (corps)`).flat();
  for (const nt of pg.notes) nt.toks = recoller(nt.lignes, `note ${pg.n}:${nt.n}`).flat();
  pg.suiteToks = recoller(pg.suite, `p. ${pg.n} (suite de note)`).flat();
}

// ---------- Versets et renvois ----------
const numeroVerset = (cle) => Number(cle.split(':')[1]);
const rapport = { pages: 604, pagesSures: 0, pagesDouteuses: 0, raisons: {}, versets: { total: 0, surs: 0, delimitationDouteuse: 0, motsDouteux: 0 }, notes: { total: 0, sures: 0, motsDouteux: 0 }, renvois: { lus: 0, deduits: 0, illisibles: 0, ecartes: 0 }, symboles: 0, numerosCorriges: 0, scissions: 0 };
const compter = (r) => (rapport.raisons[r] = (rapport.raisons[r] ?? 0) + 1);
const proche = (a, b) => { const x = String(a), y = String(b); if (x.length !== y.length || x.length < 2) return a === b; let d = 0; for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) d++; return d <= 1; };
const MARQ_RENVOI = /^⟦\^(\d{1,2}|\?)⟧$/;

// Renvois de notes : la lecture donne ⟦^N⟧ (numéro lu) ou ⟦^?⟧ (renvoi vu mais numéro illisible). Les numéros doivent suivre la suite
// 1, 2, 3… de la page (ou la suite de la page précédente). Un numéro hors suite est une erreur de lecture : s'il vaut moins que le
// précédent, ce n'était pas un renvoi (une apostrophe lue comme « 1 ») et on le retire ; sinon il devient « illisible ». Un renvoi
// illisible n'est déduit que si la suite ne laisse qu'un seul choix.
function normaliserRenvois(pg, toks) {
  const premierNote = pg.notes[0]?.n ?? 1;
  const fin = premierNote + pg.notes.length;
  const sortie = [];
  const rvs = [];
  // Renvois collés à la ponctuation ou au mot que la lecture n'a pas séparés (« cas8,jusqu’à », « !5 Le talion », « ténèbres.3 Voilà ») :
  // le chiffre n'est repris que s'il est un numéro de note MANQUANT de la page et que l'ordre avec les renvois voisins est respecté
  const lus = toks.map((t) => MARQ_RENVOI.exec(t.t)).map((m) => (m && m[1] !== '?' ? Number(m[1]) : null));
  const presents = new Set(lus.filter((v) => v !== null));
  const manquants = new Set();
  for (let k = premierNote; k < fin; k++) if (!presents.has(k)) manquants.add(k);
  if (manquants.size) {
    const etendus = [];
    for (let i = 0; i < toks.length; i++) {
      const tok = toks[i];
      const g = !tok.marqueur && !tok.repere && !MARQ_RENVOI.test(tok.t) ? /^(.*[^\d\s'’.,;:!?»\])-]|.*[.,;!?»\])])(\d{1,2})([.,;:!?»\])]*)(\p{L}.*)?$/u.exec(tok.t) : null;
      const k = g ? Number(g[2]) : null;
      if (g && manquants.has(k) && g[1].length >= 1 && !/\d$/.test(g[1])) {
        let avant = null, apres = null;
        for (let a = i - 1; a >= 0; a--) if (lus[a] !== null) { avant = lus[a]; break; }
        for (let b = i + 1; b < toks.length; b++) if (lus[b] !== null) { apres = lus[b]; break; }
        if ((avant === null || avant < k) && (apres === null || apres > k)) {
          manquants.delete(k); lus[i] = k;
          journalApostrophes.push({ ou: `p. ${pg.n}`, avant: tok.t, apres: `${g[1]}⟦renvoi ${k}⟧${g[3]}${g[4] ?? ''}` });
          etendus.push({ ...tok, t: g[1] + g[3] }, { t: `⟦^${k}⟧`, conf: tok.conf, x: tok.x, y: tok.y, w: 0, h: 0 });
          if (g[4]) etendus[etendus.length - 2].t += g[4];
          continue;
        }
      }
      etendus.push(tok);
    }
    toks = etendus;
  }
  for (const tok of toks) {
    const mr = MARQ_RENVOI.exec(tok.t);
    if (!mr) { sortie.push(tok); continue; }
    const rv = { tok, val: mr[1] === '?' ? null : Number(mr[1]) };
    rvs.push(rv); sortie.push(rv);
  }
  let prev = premierNote - 1;
  for (const rv of rvs) {
    if (rv.val === null) continue;
    if (rv.val > prev && rv.val < fin) { prev = rv.val; rv.statut = 'lu'; }
    else if (rv.val <= prev) rv.ecarte = true; // numéro déjà passé : pas un renvoi
    else rv.val = null; // numéro trop grand : lu de travers
  }
  const gardes = rvs.filter((x) => !x.ecarte);
  for (let i = 0; i < gardes.length; i++) {
    if (gardes[i].val !== null) continue;
    let a = i - 1; while (a >= 0 && gardes[a].val === null) a--;
    let b = i + 1; while (b < gardes.length && gardes[b].val === null) b++;
    const bas = a >= 0 ? gardes[a].val : premierNote - 1, haut = b < gardes.length ? gardes[b].val : fin;
    const manquants = haut - bas - 1, inconnus = (b < gardes.length ? b : gardes.length) - a - 1;
    if (manquants === inconnus && manquants > 0) { gardes[i].val = bas + (i - a); gardes[i].statut = 'déduit'; }
  }
  const res = [];
  for (let i = 0; i < sortie.length; i++) {
    const x = sortie[i];
    if (!x.tok) { res.push(x); continue; }
    if (x.ecarte) {
      // apostrophe lue comme un renvoi : « d ⟦^1⟧ Iblîs » → « d’Iblîs » (l'apostrophe est restituée seulement entre deux mots)
      const avant = res[res.length - 1], apres = sortie[i + 1];
      if (avant && apres && !apres.tok && !avant.marqueur && /[\p{L}]$/u.test(avant.t) && /^[\p{L}]/u.test(apres.t) && nettoyer(avant.t).length <= 2) {
        journalApostrophes.push({ ou: `p. ${pg.n}`, avant: `${avant.t} ${apres.t}`, apres: `${avant.t}’${apres.t}` });
        avant.t = avant.t + '’' + apres.t; avant.conf = Math.min(avant.conf, apres.conf); sortie.splice(i + 1, 1);
      }
      rapport.renvois.ecartes++;
      continue;
    }
    if (x.val !== null && x.val >= premierNote && x.val < fin) { res.push({ t: `⟦${pg.n}:${x.val}⟧`, conf: 100, marqueur: true }); rapport.renvois[x.statut === 'déduit' ? 'deduits' : 'lus']++; }
    else { res.push({ t: `⟦${pg.n}:?⟧`, conf: 100, marqueur: true }); rapport.renvois.illisibles++; }
  }
  return res;
}

function analyser(pg, cles, nums, toks) {
  const premierNote = pg.notes[0]?.n ?? 1;
  const fin = premierNote + pg.notes.length;
  const r = { ptr: -1, sortie: cles.map(() => []), debut: [], raisonsVersets: {}, raisons: [], avert: [] };
  const signaler = (k, m) => { const a = (r.raisonsVersets[k] ??= []); if (!a.includes(m)) a.push(m); };
  const ajouter = (t) => (r.ptr >= 0 ? r.sortie[r.ptr] : r.debut).push(t);
  const passerAuVerset = (idx) => {
    const depart = r.ptr === -1 ? 1 : r.ptr + 1;
    for (let k = depart; k < idx; k++) { for (const q of [k - 1, k]) signaler(q, 'numéro de verset non lu'); r.raisons.push('numéro de verset non lu'); }
    r.ptr = idx;
  };
  for (let j = 0; j < toks.length; j++) {
    const tok = toks[j], t = tok.t;
    if (tok.marqueur) { ajouter(tok); continue; }
    if (/^\d{1,3}$/.test(t)) {
      let num = Number(t), conso = 1;
      const proches = r.ptr === -1 ? [0, 1] : [r.ptr + 1];
      const loin = r.ptr === -1 ? [2, 3] : [r.ptr + 2, r.ptr + 3];
      let idx = proches.find((i) => i < cles.length && nums[i] === num) ?? loin.find((i) => i < cles.length && nums[i] === num && (t.length >= 2 || tok.num)) ?? proches.find((i) => i < cles.length && proche(num, nums[i]));
      // un numéro lu à part (forme de numéro de verset, validé par la liste attendue) peut sauter un numéro non lu
      if (idx === undefined && (t.length >= 2 || tok.num)) idx = loin.find((i) => i < cles.length && nums[i] === num);
      if (idx === undefined && /^\d{1,2}$/.test(toks[j + 1]?.t ?? '') && t.length + toks[j + 1].t.length <= 3) {
        const num2 = Number(t + toks[j + 1].t);
        idx = [...proches, ...loin].find((i) => i < cles.length && nums[i] === num2);
        if (idx !== undefined) { num = num2; conso = 2; }
      }
      if (idx !== undefined) { if (num !== nums[idx]) rapport.numerosCorriges++; passerAuVerset(idx); j += conso - 1; continue; }
    }
    ajouter(tok);
  }
  if (r.ptr !== cles.length - 1) {
    r.raisons.push(`numéros de verset trouvés jusqu'à ${nums[r.ptr] ?? 'aucun'} sur ${nums[cles.length - 1]} attendus`);
    for (let q = Math.max(r.ptr, 0); q < cles.length; q++) signaler(q, 'numéro de verset non lu');
  }
  r.marqueurs = toks.filter((x) => x.marqueur && /^⟦\d+:\d+⟧$/.test(x.t)).map((x) => Number(x.t.split(':')[1].replace('⟧', '')));
  return r;
}

// Assemble un jeton de texte : séparation des mots collés, crochets, repères d'écriture arabe et de symboles
const estCharabia = (t) => AUTORISES.test(t) || /^[\p{L}]$/u.test(t) && false;
function reperes(toks) {
  const sortie = []; let arabe = 0, symboles = 0;
  for (let i = 0; i < toks.length; i++) {
    const tok = toks[i], t = tok.t;
    if (tok.marqueur) { sortie.push(tok); continue; }
    // symbole calligraphique entre parenthèses (formule de révérence, image dans le livre) : « (#) », « (#4) », « (El) »
    if (/^\(.{0,5}\)[,.;:!?]*$/.test(t) && (tok.conf < 80 || /[^\p{L}\s()]/u.test(t.slice(1, -1)) || t.length <= 6) && !/^\(\p{L}{3,}\)/u.test(t) && !/^\(\d+\)/.test(t)) {
      if (!/^\([\p{L}]{1,2}\)$/u.test(t) || tok.conf < 80) { sortie.push({ ...tok, t: t.replace(/^\(.{0,5}\)/, '⟦symbole⟧'), repere: true }); symboles++; continue; }
    }
    // écriture arabe : suite de jetons dont les caractères ne sont pas du français
    if ((AUTORISES.test(t) || /[#£€§¢¥@\\_{}~`]/.test(t)) && !/^⟦/.test(t)) {
      let k = i; while (k + 1 < toks.length && (AUTORISES.test(toks[k + 1].t) || /[#£€§¢¥@\\_{}~`]/.test(toks[k + 1].t)) && !toks[k + 1].marqueur) k++;
      const avant = /^[(\[]/.exec(t)?.[0] ?? '', apres = /[,.;:!?)\]]*$/.exec(toks[k].t)?.[0] ?? '';
      sortie.push({ ...tok, t: `${avant}⟦arabe⟧${apres}`, repere: true }); arabe++; i = k; continue;
    }
    sortie.push(tok);
  }
  return { toks: sortie, arabe, symboles };
}

for (const pg of resultatPages) {
  const { n } = pg;
  const cles = pagesJson[n].versets.map((v) => v.cle);
  const nums = cles.map(numeroVerset);
  const notesNum = pg.notes.map((x) => x.n);
  const premierNote = notesNum[0] ?? 1;
  pg.avert = [];
  if (!notesNum.every((x, i) => x === premierNote + i)) pg.avert.push('numéros de notes non consécutifs');
  const r = analyser(pg, cles, nums, normaliserRenvois(pg, pg.corpsToks));
  pg.avert.push(...r.avert);
  pg.raisons = r.raisons;
  pg.raisonsVersets = r.raisonsVersets;
  pg.debutSansNumero = r.debut;
  pg.versets = cles.map((cle, i) => ({ cle, toks: r.sortie[i] }));
  pg.nonLies = notesNum.filter((x) => !r.marqueurs.includes(x));
  if (pg.nonLies.length) pg.avert.push(`renvoi non lu pour ${pg.nonLies.length} note(s)`);
}

// ---------- Assemblage par sourate ----------
const versetsMap = new Map();
const notesMap = {};
for (const pg of resultatPages) {
  pg.notes.forEach((nt, idx) => { notesMap[`${pg.n}:${nt.n}`] = { page: pg.n, n: nt.n, toks: nt.toks, ordre: idx }; });
  pg.versets.forEach((v, i) => {
    let e = versetsMap.get(v.cle);
    if (!e) { e = { cle: v.cle, toks: [], pages: [], raisons: [], delim: [] }; versetsMap.set(v.cle, e); }
    let toks = v.toks;
    if (i === 0 && pg.debutSansNumero.length) toks = [...pg.debutSansNumero, ...toks];
    e.toks.push(...toks);
    e.pages.push(pg.n);
    for (const r of [...(pg.raisonsVersets[i] ?? []), ...(i === 0 ? pg.raisonsVersets[-1] ?? [] : [])]) if (!e.delim.includes(`p.${pg.n} : ${r}`)) e.delim.push(`p.${pg.n} : ${r}`);
    if (!toks.length) e.raisons.push(`p.${pg.n} : texte vide`);
    if (i === pg.versets.length - 1) e.nonLies = [...(e.nonLies ?? []), ...pg.nonLies.map((x) => `${pg.n}:${x}`)];
  });
}
// Notes qui débordent : la suite s'ajoute à la dernière note de la page précédente
for (const pg of resultatPages) {
  if (!pg.suiteToks.length) continue;
  const prec = resultatPages[pg.n - 2];
  const derniere = prec?.notes[prec.notes.length - 1];
  const nt = derniere && notesMap[`${prec.n}:${derniere.n}`];
  if (!nt) { pg.raisons.push('suite de note sans note précédente'); continue; }
  nt.toks = [...nt.toks, ...pg.suiteToks];
  nt.pages = [prec.n, pg.n];
}

// ---------- Contrôle mot par mot, corrections, repères ----------
const suspects = []; // pour la relecture
const idMot = (tok) => `p${tok.page}:${tok.x}:${tok.y}`;
function traiter(toks, contexte, ou) {
  toks = normaliser(toks, ou);
  corrigerCrochets(toks, ou);
  // séparation des mots collés
  const t2 = [];
  for (const tok of toks) {
    if (tok.marqueur || tok.repere || /^⟦/.test(tok.t)) { t2.push(tok); continue; }
    const core = nettoyer(tok.t);
    const parts = core && !correctionsPatrick.ids[idMot(tok)] && !(core in correctionsPatrick.mots) ? scinder(core) : null;
    if (parts) {
      const avant = tok.t.slice(0, tok.t.indexOf(core)), apres = tok.t.slice(tok.t.indexOf(core) + core.length);
      journalScissions.push({ ou, avant: tok.t, apres: parts.join(' ') });
      rapport.scissions++;
      parts.forEach((p, i) => t2.push({ ...tok, t: (i === 0 ? avant : '') + p + (i === parts.length - 1 ? apres : ''), scinde: true, scindeDoute: parts.length >= 3 && i === 0 }));
    } else t2.push(tok);
  }
  const rp = reperes(t2);
  rapport.symboles += rp.symboles;
  // corrections de Patrick, puis contrôle
  const finale = [];
  for (const tok of rp.toks) {
    if (tok.marqueur || tok.repere) { finale.push({ ...tok, raison: null }); continue; }
    const core = nettoyer(tok.t);
    let corr = correctionsPatrick.ids[idMot(tok)] ?? correctionsPatrick.mots[core];
    // règles de caractères approuvées par Patrick (ex. { "ä": "â" }), appliquées seulement aux mots douteux
    if (corr === undefined && correctionsPatrick.regles && raisonMot(tok)) {
      let essai = core;
      for (const [a, b] of Object.entries(correctionsPatrick.regles)) essai = essai.split(a).join(b);
      if (essai !== core && !raisonMot({ ...tok, t: essai, conf: 100, alt: undefined })) corr = essai;
    }
    if (corr !== undefined && raisonMot(tok)) {
      journalPatrick.push({ ou, avant: tok.t, apres: tok.t.replace(core, corr) });
      finale.push({ ...tok, t: tok.t.replace(core, corr), raison: null, corrigePatrick: true }); continue;
    }
    finale.push({ ...tok, raison: raisonMot(tok) ?? (tok.scindeDoute ? 'mots collés séparés (trois mots ou plus) : à vérifier' : null) });
  }
  return { toks: finale, arabe: rp.arabe, symboles: rp.symboles };
}
const rendre = (toks) => toks.map((tok) => (tok.raison ? `⟦d|${tok.t}⟧` : tok.t)).join(' ').replace(/\s+([,.;:!?])/g, '$1').replace(/\s+(⟦\d+:[\d?]+⟧)/g, '$1').replace(/(⟦d\|[^⟧]*)\s+⟧/g, '$1⟧');

let nbSymboles = 0;
for (const [idNote, nt] of Object.entries(notesMap)) {
  const pg = resultatPages[nt.page - 1];
  const tr = traiter(nt.toks.filter((x) => !MARQ_RENVOI.test(x.t)), 'note', `note ${idNote} (p. ${nt.page})`);
  nt.texte = rendre(tr.toks); nt.arabe = tr.arabe; nt.symboles = tr.symboles;
  nt.raisons = [];
  const dout = tr.toks.filter((x) => x.raison);
  rapport.notes.motsDouteux += dout.length;
  for (const x of dout) { nt.raisons.push(`« ${x.t} » : ${x.raison}`); suspects.push({ genre: 'note', ref: idNote, page: nt.page, mot: x.t, raison: x.raison, conf: Math.round(x.conf), x: x.x, y: x.y, w: x.w, h: x.h, id: idMot(x), ctx: contexteAutour(tr.toks, x) }); }
  if (!tr.toks.filter((x) => !x.repere).length) nt.raisons.push('note vide');
  if (!pg.notes.every((x, i, a) => i === 0 || x.n === a[i - 1].n + 1)) nt.raisons.push('numérotation des notes de la page douteuse');
}
function contexteAutour(toks, x) { const i = toks.indexOf(x); return toks.slice(Math.max(0, i - 6), i + 7).map((y) => (y === x ? `«${y.t}»` : y.t)).join(' '); }
for (const e of versetsMap.values()) {
  const tr = traiter(e.toks, 'verset', `verset ${e.cle} (p. ${[...new Set(e.pages)].join('–')})`);
  e.texte = rendre(tr.toks); e.arabe = tr.arabe; e.symboles = tr.symboles;
  const dout = tr.toks.filter((x) => x.raison);
  rapport.versets.motsDouteux += dout.length;
  for (const x of dout) { e.raisons.push(`« ${x.t} » : ${x.raison}`); suspects.push({ genre: 'verset', ref: e.cle, page: x.page, mot: x.t, raison: x.raison, conf: Math.round(x.conf), x: x.x, y: x.y, w: x.w, h: x.h, id: idMot(x), ctx: contexteAutour(tr.toks, x) }); }
}

// ---------- Écriture ----------
const parSourate = {};
for (const [cle, e] of versetsMap) { const [s, v] = cle.split(':').map(Number); (parSourate[s] ??= {})[v] = e; }
const notesSures = new Set(Object.entries(notesMap).filter(([, x]) => x.raisons.length === 0).map(([id]) => id));
const noteObj = (id) => { const nt = notesMap[id]; return notesSures.has(id) ? { sur: true, page: nt.page, texte: nt.texte } : { sur: false, page: nt.page, texte: nt.texte, raisons: nt.raisons }; };
for (const [s, vs] of Object.entries(parSourate)) {
  const obj = { sourate: Number(s), versets: {}, notes: {} };
  for (const [v, e] of Object.entries(vs)) {
    const sur = e.raisons.length === 0 && e.delim.length === 0;
    obj.versets[v] = { sur, pages: [...new Set(e.pages)], texte: e.texte, ...(e.raisons.length ? { raisons: e.raisons } : {}), ...(e.delim.length ? { delimitation: e.delim } : {}), ...(e.nonLies?.length ? { nonLies: e.nonLies } : {}) };
    for (const id of e.nonLies ?? []) if (notesMap[id]) obj.notes[id] = noteObj(id);
    for (const id of (e.texte.match(/⟦\d+:\d+⟧/g) ?? []).map((x) => x.slice(1, -1))) if (notesMap[id]) obj.notes[id] = noteObj(id);
  }
  await writeFile(join(sortie, `${s}.json`), JSON.stringify(obj) + '\n');
}
for (const e of versetsMap.values()) {
  rapport.versets.total++;
  if (e.raisons.length === 0 && e.delim.length === 0) rapport.versets.surs++;
  if (e.delim.length) rapport.versets.delimitationDouteuse++;
}
for (const id of Object.keys(notesMap)) { rapport.notes.total++; if (notesSures.has(id)) rapport.notes.sures++; }
rapport.pagesLiensIncomplets = resultatPages.filter((p) => p.avert.length).length;
for (const pg of resultatPages) { if (pg.raisons.length) { rapport.pagesDouteuses++; pg.raisons.forEach((r) => compter(r.replace(/\d+/g, 'N'))); } else rapport.pagesSures++; }
const detail = resultatPages.filter((p) => p.raisons.length).map((p) => ({ page: p.n, raisons: p.raisons }));
await writeFile(join(sortie, 'rapport.json'), JSON.stringify({ ...rapport, detail }, null, 1) + '\n');
const sha = createHash('sha256').update(await readFile(join(sortie, 'rapport.json'))).digest('hex');
await writeFile(join(travail, 'suspects.json'), JSON.stringify(suspects) + '\n');
console.log(JSON.stringify(rapport, null, 1));
console.log('rapport.json sha256', sha.slice(0, 12), '· mots douteux :', suspects.length);

// ---------- Rapports pour relecture (docs/) ----------
const noms = JSON.parse(await readFile(join(racine, 'public', 'data', 'sourates.json'), 'utf8'));
const pct = (a, b) => `${((100 * a) / b).toFixed(1).replace('.', ',')} %`;
let tab = '| Sourate | Versets sûrs | Total | Taux |\n|---|---|---|---|\n';
for (const [s, vs] of Object.entries(parSourate)) {
  const total = Object.keys(vs).length, surs = Object.values(vs).filter((e) => e.raisons.length === 0 && e.delim.length === 0).length;
  tab += `| ${s}. ${noms.find((x) => x.id === Number(s))?.nom ?? ''} | ${surs} | ${total} | ${pct(surs, total)} |\n`;
}
const nbArabe = Object.values(notesMap).filter((x) => x.arabe).length;
const resume = `# Contrôle du texte français du livre Tawbah (mode défilement)

Ce fichier est produit par \`scripts/extraire-tawbah.mjs\`. Le texte vient d'une **lecture des images des pages** (\`scripts/ocr-tawbah.py\` : tesseract 5, modèle français, pages rendues à 400 dpi ; les petits numéros de renvois et de versets sont relus à part à 1200 dpi). La couche texte d'Acrobat n'est plus utilisée. Le texte est repris **tel que lu** : le sens n'est jamais modifié. Le script range (versets, notes), contrôle et **signale mot par mot** ce qui n'est pas sûr (le verset reste affiché, seul le mot douteux est souligné).

## Chiffres

| | Sûr | Total | Taux |
|---|---|---|---|
| Versets sans aucun mot douteux et bien délimités | ${rapport.versets.surs} | ${rapport.versets.total} | ${pct(rapport.versets.surs, rapport.versets.total)} |
| Notes sans aucun mot douteux | ${rapport.notes.sures} | ${rapport.notes.total} | ${pct(rapport.notes.sures, rapport.notes.total)} |
| Pages dont la numérotation des versets est entièrement vérifiée | ${rapport.pagesSures} | 604 | ${pct(rapport.pagesSures, 604)} |

(Avant la nouvelle lecture : versets sûrs 63,9 %, notes sûres 51,7 %.)

- Mots douteux : ${rapport.versets.motsDouteux} dans les versets, ${rapport.notes.motsDouteux} dans les notes (liste complète pour relecture : \`relecture-tawbah/\`).
- Versets dont la délimitation est douteuse (numéro de verset non lu, texte possiblement mêlé à celui du voisin) : ${rapport.versets.delimitationDouteuse}.
- Renvois de notes : ${rapport.renvois.lus} lus directement, ${rapport.renvois.deduits} déduits de la suite 1, 2, 3… de la page (un seul choix possible), ${rapport.renvois.illisibles} sans note retrouvée. Pages où au moins une note n'a pas pu être rattachée à son renvoi : ${rapport.pagesLiensIncomplets}.
- Numéros de verset lus avec un chiffre faux mais confirmés par la suite logique : ${rapport.numerosCorriges}.
- Mots collés par la lecture et séparés (résultat composé de mots du dictionnaire) : ${rapport.scissions}, journal dans \`docs/journal-corrections-segmentation-tawbah.md\`.
- Symboles calligraphiques (formules de révérence, images dans le livre) remplacés par le repère « symbole » : ${rapport.symboles}. Passages en écriture arabe remplacés par le repère « arabe » dans ${nbArabe} notes.

## Contrôles automatiques appliqués

1. **Versets** : la liste des versets de chaque page du livre est celle de la page du mushaf (même numéro de page). Les petits numéros de verset lus doivent suivre cette liste ; un verset dont le numéro manque est signalé (délimitation douteuse).
2. **Notes et renvois** : les notes de bas de page doivent être numérotées sans trou ; un renvoi (petit numéro en exposant) est détecté d'après sa forme, sa taille et sa position, lu à part en chiffres seulement, puis relié à la note du même numéro **de la même page**. Une note qui déborde sur la page suivante est recollée.
3. **Mots** : chaque mot doit être dans le dictionnaire français (Hunspell) ou être une translittération arabe répétée et bien lue dans le livre ; la translittération (Ḥ, ṭ, ṣ, ḍ, ẓ, ʿ, ʾ, accents, ﷺ) fait partie du jeu de caractères admis. Un mot hors dictionnaire, un caractère étranger, une lettre isolée, une lecture peu sûre (confiance faible) ou un point souscrit (que la lecture ne sait pas distinguer) rend **ce mot seulement** douteux.

**Limites** : un accent perdu ou une lettre changée en un autre mot français valide peut passer. Les signes diacritiques de la translittération (ā/â, ḥ/h…) sont les plus souvent mal lus : ils sont signalés quand le mot est rare, mal lu ou porte un point souscrit. La page en image fait foi. Les crochets fermants sont souvent lus « ) » à la place de « ] » : seule correction décidée par Patrick, « ) » devient « ] » quand il ferme un « [ » resté ouvert ; chaque correction est dans \`docs/journal-corrections-crochets-2026-12-17.md\`.

## Par sourate

${tab}`;
await writeFile(join(racine, 'docs', 'controle-tawbah.md'), resume);
let detailTexte = '# Passages douteux du texte Tawbah (à relire sur l\'image de la page)\n\nFormat : verset ou note, page du livre (= page du mushaf), raison. La liste illustrée (texte lu à côté de l\'image) est dans `relecture-tawbah/`.\n\n## Versets\n\n';
const ordre = (a, b) => { const [s1, v1] = a[0].split(':').map(Number), [s2, v2] = b[0].split(':').map(Number); return s1 - s2 || v1 - v2; };
for (const [cle, e] of [...versetsMap].sort(ordre)) {
  const raisons = [...e.raisons.map((r) => r.replace(/^p\.\d+ : /, '')), ...e.delim.map((r) => `délimitation : ${r.replace(/^p\.\d+ : /, '')}`)];
  if (raisons.length) detailTexte += `- ${cle} (p. ${[...new Set(e.pages)].join('–')}) : ${[...new Set(raisons)].join(' ; ')}\n`;
}
detailTexte += '\n## Notes\n\n';
for (const [id, x] of Object.entries(notesMap)) if (x.raisons.length) detailTexte += `- note ${id.split(':')[1]} (p. ${x.pages ? x.pages.join('–') : x.page}) : ${x.raisons.join(' ; ')}\n`;
await writeFile(join(racine, 'docs', 'controle-tawbah-detail.md'), detailTexte);

const jc = `# Journal des corrections de crochets (17/12/2026)

Décision de Patrick : remplacer « ) » par « ] » uniquement quand il ferme un « [ » resté ouvert (la lecture donne parfois « ) » à la place de « ] »). Aucune autre modification de ce type. ${journalCrochets.length} correction(s), produites par \`scripts/extraire-tawbah.mjs\` (une ligne par correction : emplacement, avant → après).\n\n` +
  journalCrochets.map((j) => `- ${j.ou} : « ${j.avant} » → « ${j.apres} »`).join('\n') + '\n';
await writeFile(join(racine, 'docs', 'journal-corrections-crochets-2026-12-17.md'), jc);
const js = `# Journal des corrections mécaniques de segmentation (Tawbah)

Quatre opérations, toutes mécaniques et sans effet sur le sens, produites par \`scripts/extraire-tawbah.mjs\` :

1. **Mots collés** : la lecture a parfois collé deux ou trois mots (« plutôtentrer »). Le mot est séparé seulement s'il n'existe pas dans le dictionnaire français ET se décompose en mots du dictionnaire (${journalScissions.length} cas).
2. **Apostrophes** (${journalApostrophes.length} cas) : l'apostrophe de « d’Iblîs » a parfois été lue comme un renvoi de note « 1 », hors de la suite des numéros de la page ; elle est restituée entre les deux mots.
3. **Mots coupés en fin de ligne** (« musul- / mans ») : recollés seulement si le mot obtenu est dans le dictionnaire ; sinon le trait d'union est conservé (${journalCesures.length} recollages).

## Mots séparés

${journalScissions.map((j) => `- ${j.ou} : « ${j.avant} » → « ${j.apres} »`).join('\n')}

## Apostrophes restituées

${journalApostrophes.map((j) => `- ${j.ou} : « ${j.avant} » → « ${j.apres} »`).join('\n')}

## Mots recollés

${journalCesures.map((j) => `- ${j.ou} : « ${j.avant} » → « ${j.apres} »`).join('\n')}
`;
await writeFile(join(racine, 'docs', 'journal-corrections-segmentation-tawbah.md'), js);
if (journalPatrick.length) await writeFile(join(racine, 'docs', 'journal-corrections-patrick-tawbah.md'), `# Corrections faites à la main par Patrick (Tawbah)\n\n${journalPatrick.map((j) => `- ${j.ou} : « ${j.avant} » → « ${j.apres} »`).join('\n')}\n`);
console.log('Rapports écrits ; crochets :', journalCrochets.length, '· scissions :', journalScissions.length, '· césures :', journalCesures.length);
