#!/usr/bin/env node
// Extrait du PDF Tawbah le texte français de chaque verset et les notes de bas de page, SANS rien réécrire ni corriger :
// les mots sont ceux de la couche texte du PDF (un OCR, donc avec des fautes possibles). Le script ne fait que RANGER :
//   - découper le texte de la page en versets (d'après les petits numéros de verset) ;
//   - relier chaque petit numéro de note en exposant à la note du même numéro, page par page ;
//   - recoller une note qui déborde sur la page suivante ;
//   - CONTRÔLER et marquer comme « douteux » tout ce qui n'est pas sûr (numérotation, notes, mots inconnus).
// Rien de douteux n'est affiché par l'application : elle montre « non disponible » et renvoie à l'image de la page.
//   node scripts/extraire-tawbah.mjs "/chemin/vers/le.pdf"        (prérequis : pdftotext, npm run donnees déjà exécuté)
// Résultat : sources/locales/tawbah-texte/{1..114}.json, rapport.json et docs/controle-tawbah.md
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import nspell from 'nspell';
import dictionnaire from 'dictionary-fr';

const exec = promisify(execFile);
const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const pdf = process.argv[2];
if (!pdf) { console.error('Usage : node scripts/extraire-tawbah.mjs <fichier.pdf>'); process.exit(1); }
const sortie = join(racine, 'sources', 'locales', 'tawbah-texte');
await mkdir(sortie, { recursive: true });

// ---------- Lecture du PDF : page française n du livre = page PDF 84 + 2n ----------
const brut = (await exec('pdftotext', ['-f', '85', '-l', '1292', '-layout', pdf, '-'], { maxBuffer: 1 << 29 })).stdout.split('\f');
const pageTexte = (n) => brut[2 * n - 1] ?? '';

// ---------- Contrôle des mots ----------
const sp = nspell(dictionnaire);
const ELISIONS = /^(?:[ldjmtscn]|qu|jusqu|lorsqu|puisqu)['’]/i;
const mots = (s) => s.replace(/[\u00AD]/g, '').split(/[\s]+/).filter(Boolean);
const nettoyer = (t) => t.replace(/^[\[\](){}«»"“”„:;,.!?…\-–—*'’`]+|[\[\](){}«»"“”„:;,.!?…\-–—*'’`]+$/g, '');
const SYMBOLE = /\(�+\)/g; // symbole calligraphique des formules de révérence (image dans le livre) : non lu par l'OCR

// Fréquence des mots dans tout le livre : un mot absent du dictionnaire mais très répété est une transcription (Ibrâhîm…)
const frequences = new Map();
for (let n = 1; n <= 604; n++) {
  for (const t of mots(pageTexte(n))) {
    const m = nettoyer(t).toLowerCase();
    if (m) frequences.set(m, (frequences.get(m) ?? 0) + 1);
  }
}
const SEUIL_FREQUENCE = 4;
function motSuspect(t) {
  let m = nettoyer(t.replace(SYMBOLE, ''));
  if (!m) return false;
  if (/\d/.test(m)) return /[^\d]/.test(m) && !/^\d+$/.test(m) && !/^\d+[.,]\d+$/.test(m); // chiffre collé à des lettres
  m = m.replace(ELISIONS, '');
  if (!m) return false;
  if (/[^\p{L}\-'’]/u.test(m)) return true; // caractère étranger : OCR douteux
  if (m.length === 1) return !/^[aàyAÀYÉôÔ]$/.test(m); // une seule lettre isolée : suspect, sauf mots français
  const bas = m.toLowerCase();
  if (sp.correct(m) || sp.correct(bas) || sp.correct(m[0].toUpperCase() + bas.slice(1))) return false;
  if (m.includes('-')) return m.split('-').some((p) => p && motSuspect(p));
  // Hors dictionnaire : accepté seulement si c'est visiblement un nom ou une translittération (majuscule, trait d'union, accent
  // circonflexe ou macron) répété dans le livre. Un fragment minuscule répété (« ière ») est un mot coupé par l'OCR : suspect.
  const translitteration = /^\p{Lu}/u.test(m) || /[-âîûêôÂÎÛÊÔāīū]/u.test(m);
  return !(translitteration && m.length >= 4 && (frequences.get(bas) ?? 0) >= SEUIL_FREQUENCE);
}
// Écriture arabe et symboles du livre : l'OCR ne les lit pas (il produit des signes sans valeur). Ces passages sont remplacés
// par un repère (⟦arabe⟧, ⟦symbole⟧) ; le texte français voisin est gardé tel quel et l'application renvoie à l'image de la page.
const estCharabia = (t) => /[^\p{L}\p{M}\d\s'’\-.,;:!?()«»\[\]"“”–—…⟦⟧]/u.test(t);
function reperes(texte) {
  const jt = texte.split(' ');
  const sortie = []; let nb = 0, sym = 0;
  for (let i = 0; i < jt.length; i++) {
    const t = jt[i];
    if (/^\(�+\)[,.;:!?]*$/.test(t) || /^\(�+\)[,.;:]?$/.test(t)) { sortie.push(t.replace(/^\(�+\)/, '⟦symbole⟧')); sym++; continue; }
    if (estCharabia(t) && !/^⟦/.test(t)) {
      // on avale les jetons voisins sans lettres françaises (une lettre isolée, de la ponctuation) qui font partie du même mot arabe
      let k = i; while (k + 1 < jt.length && estCharabia(jt[k + 1])) k++;
      const premier = jt[i], dernier = jt[k];
      const avant = /^[(\[]/.exec(premier)?.[0] ?? '';
      const apres = /[,.;:!?)\]]*$/.exec(dernier)?.[0] ?? '';
      sortie.push(`${avant}⟦arabe⟧${apres}`); nb++; i = k; continue;
    }
    sortie.push(t);
  }
  return { texte: sortie.join(' '), arabe: nb, symboles: sym };
}
// Seule correction du texte (décidée par Patrick le 17/12/2026) : l'OCR lit « ) » à la place de « ] ». On remplace « ) » par « ] »
// uniquement quand il ferme un « [ » resté ouvert ; chaque correction est notée dans docs/journal-corrections-crochets-2026-12-17.md.
const journalCrochets = [];
function corrigerCrochets(texte, ou) {
  const pile = []; let sortie = '';
  for (let i = 0; i < texte.length; i++) {
    const c = texte[i];
    if (c === '[' || c === '(') pile.push(c);
    else if (c === ']') { if (pile[pile.length - 1] === '[') pile.pop(); }
    else if (c === ')') {
      const haut = pile.pop();
      if (haut === '[') { journalCrochets.push({ ou, avant: texte.slice(Math.max(0, i - 30), i + 1), apres: texte.slice(Math.max(0, i - 30), i) + ']' }); sortie += ']'; continue; }
    }
    sortie += c;
  }
  return sortie;
}
const suspects = (texte) => mots(texte).filter(motSuspect).map((t) => nettoyer(t));

// ---------- Découpage d'une page ----------
const motifNote = /^\s*(\d{1,2})\s?[.,]\s/;
const estTitre = (l) => { const lettres = l.replace(/[^\p{L}]/gu, ''); return lettres.length >= 4 && lettres === lettres.toUpperCase() && !/[a-zé]/.test(l.replace(/[^\p{Ll}]/gu, '')); };

const pagesJson = [];
for (let n = 1; n <= 604; n++) pagesJson[n] = JSON.parse(await readFile(join(racine, 'public', 'data', 'pages', `${n}.json`), 'utf8'));

const resultatPages = []; // un objet par page de livre
let derniereNote = 0; // dernier numéro de note de la page précédente (numérotation qui continue ?)
for (let n = 1; n <= 604; n++) {
  const lignes = pageTexte(n).split('\n');
  const raisons = [];
  // 1. Début des notes : première ligne « 1. » (ou la suite de la numérotation de la page précédente), précédée d'une ligne vide
  let f = -1;
  for (let i = 1; i < lignes.length; i++) {
    const m = motifNote.exec(lignes[i]);
    if (!m) continue;
    const num = Number(m[1]);
    if ((num === 1 || num === derniereNote + 1) && (lignes[i - 1].trim() === '' || (i > 1 && lignes[i - 2].trim() === ''))) { f = i; break; }
  }
  // Suite d'une note de la page précédente : lignes collées juste avant « 1. », dans le même paragraphe
  let debutBas = f, suite = '';
  if (f > 0) {
    let k = f - 1;
    while (k >= 0 && lignes[k].trim() !== '') k--;
    // Les lignes k+1..f-1 sont collées aux notes : suite d'une note
    if (k + 1 < f) { suite = lignes.slice(k + 1, f).map((l) => l.trim()).join(' '); debutBas = k + 1; }
  }
  const corps = (f < 0 ? lignes : lignes.slice(0, debutBas)).map((l) => l.trim()).filter(Boolean);
  const bas = f < 0 ? [] : lignes.slice(f).map((l) => l.trim());
  // 2. Notes numérotées
  const notes = [];
  let attendu = null;
  for (const l of bas) {
    if (!l) continue;
    const m = motifNote.exec(l);
    const num = m ? Number(m[1]) : null;
    if (m && (attendu === null ? true : num === attendu)) {
      notes.push({ n: num, texte: l.slice(m[0].length).trim() });
      attendu = num + 1;
    } else if (notes.length) {
      const dern = notes[notes.length - 1];
      dern.texte = dern.texte.endsWith('\u00AD') ? dern.texte.slice(0, -1) + l : dern.texte + ' ' + l;
    } else raisons.push('texte avant la première note');
  }
  // Mots coupés en fin de ligne (trait d'union conditionnel)
  for (const nt of notes) nt.texte = nt.texte.replace(/\u00AD /g, '').replace(/\u00AD/g, '');
  suite = suite.replace(/\u00AD /g, '').replace(/\u00AD/g, '');
  // 3. Corps : sans titres
  const entete = corps.filter(estTitre);
  const texteCorps = corps.filter((l) => !estTitre(l)).join(' ').replace(/\u00AD /g, '').replace(/\u00AD/g, '');
  resultatPages.push({ n, entete, texteCorps, notes, suite, raisons, aNotes: f >= 0 });
  if (notes.length) derniereNote = notes[notes.length - 1].n;
  else if (f < 0) derniereNote = 0;
  if (notes.length && notes[0].n !== 1) { /* numérotation qui continue : tolérée */ }
}

// ---------- Versets et renvois de notes ----------
const numeroVerset = (cle) => Number(cle.split(':')[1]);
const rapport = { pages: 604, pagesSures: 0, pagesDouteuses: 0, raisons: {}, versets: { total: 0, surs: 0 }, notes: { total: 0, sures: 0 }, symboles: 0, numerosCorriges: 0, pagesBornesParComptage: 0 };
const compter = (r) => (rapport.raisons[r] = (rapport.raisons[r] ?? 0) + 1);
const MARQ = /^['’`•\\"´*^°]$/;
const proche = (a, b) => { const x = String(a), y = String(b); if (x.length !== y.length || x.length < 2) return a === b; let d = 0; for (let k = 0; k < x.length; k++) if (x[k] !== y[k]) d++; return d <= 1; };

// Un « candidat de numéro de verset » : petit jeton à l'allure d'un numéro mal lu (chiffres, lettre isolée, « JO », « 1s »…),
// placé en début de phrase et suivi d'une majuscule, d'un guillemet ou d'un crochet. Sert seulement quand la lecture exacte échoue
// et que leur NOMBRE est exactement celui des versets attendus : on ne devine jamais une frontière autrement.
const ressembleNumero = (t) => /^\d{1,3}$/.test(t) || (/^[\p{L}\d|]{1,2}$/u.test(t) && /\d|[JOjonsetuI|l]/.test(t) && !/^(?:a|à|y|ô|Ô|À|A|Y|Il|il|Ne|ne|Le|le|La|la|Un|un|De|de|Si|si|Ce|ce|Se|se|Je|je|Tu|tu|On|on|Et|et|En|en|Ou|ou|Où|où|Au|au|Ma|ma|Me|me|Mon|mon|Ta|ta|Te|te|Du|du|Lui|Eux|Vos|vos|Mes|mes|Ils|ils)$/.test(t));
const debutPhrase = (jetons, j) => j === 0 || /[.!?»\]):;,]$/.test(jetons[j - 1]) || /[.!?»\]):;,]\d?$/.test(jetons[j - 1]);
const apresNumero = (jetons, j, conso) => { const x = jetons[j + conso]; return x === undefined || /^[\p{Lu}«\[(ô"“\d]/u.test(x); };

function analyser(pg, cles, nums, jetons, forcer) {
  const { n } = pg;
  const premierNote = pg.notes[0]?.n ?? 1;
  const nbNotes = pg.notes.length;
  const fin = premierNote + nbNotes; // exclu
  const r = { ptr: -1, sortie: cles.map(() => []), debut: [], marqueurs: [], raisonsVersets: {}, raisons: [], avert: [] };
  const signaler = (k, m) => { const a = (r.raisonsVersets[k] ??= []); if (!a.includes(m)) a.push(m); };
  const ajouter = (t) => (r.ptr >= 0 ? r.sortie[r.ptr] : r.debut).push(t);
  let dernierEtaitMarqueur = false;
  let dernierNum = premierNote - 1;
  const poserMarqueur = (explicite) => {
    const attribue = explicite ?? dernierNum + 1;
    if (attribue <= dernierNum || attribue >= fin) {
      // numéro impossible : renvoi sans note retrouvée (⟦p:?⟧), les mots ne sont pas touchés
      r.avert.push('renvoi sans note retrouvée'); ajouter(`⟦${n}:?⟧`); dernierEtaitMarqueur = true; return false;
    }
    dernierNum = attribue; r.marqueurs.push(attribue); ajouter(`⟦${n}:${attribue}⟧`); dernierEtaitMarqueur = true; return true;
  };
  const passerAuVerset = (idx) => {
    // verset(s) dont le numéro n'a pas été lu : leur texte est mêlé à celui du précédent
    const depart = r.ptr === -1 ? 1 : r.ptr + 1;
    for (let k = depart; k < idx; k++) { for (const q of [k - 1, k]) signaler(q, 'numéro de verset non lu'); r.raisons.push('numéro de verset non lu'); }
    r.ptr = idx; dernierEtaitMarqueur = false;
  };
  for (let j = 0; j < jetons.length; j++) {
    const t = jetons[j];
    if (forcer) { // deuxième passe : frontières retenues par comptage
      const f = forcer.get(j);
      if (f) { passerAuVerset(f.idx); j += f.conso - 1; continue; }
    } else if (/^\d{1,3}$/.test(t)) {
      let num = Number(t), conso = 1;
      const proches = r.ptr === -1 ? [0, 1] : [r.ptr + 1];
      const loin = r.ptr === -1 ? [2, 3] : [r.ptr + 2, r.ptr + 3];
      let idx = proches.find((i) => i < cles.length && proche(num, nums[i]));
      if (idx === undefined && t.length >= 2) idx = loin.find((i) => i < cles.length && nums[i] === num);
      if (idx === undefined && /^\d{1,2}$/.test(jetons[j + 1] ?? '') && t.length + jetons[j + 1].length <= 3) {
        const num2 = Number(t + jetons[j + 1]);
        idx = [...proches, ...loin].find((i) => i < cles.length && nums[i] === num2);
        if (idx !== undefined) { num = num2; conso = 2; }
      }
      if (idx !== undefined) {
        if (num !== nums[idx]) rapport.numerosCorriges++;
        passerAuVerset(idx); j += conso - 1; continue;
      }
      if (Number(t) > dernierNum && Number(t) < fin && poserMarqueur(Number(t))) continue;
      ajouter(t); dernierEtaitMarqueur = false; continue;
    }
    if (/^\d{1,3}$/.test(t) && forcer) {
      if (Number(t) > dernierNum && Number(t) < fin && poserMarqueur(Number(t))) continue;
      ajouter(t); dernierEtaitMarqueur = false; continue;
    }
    if (MARQ.test(t)) { if (!dernierEtaitMarqueur) poserMarqueur(null); continue; }
    // renvoi collé en fin de mot : « vérité,3 », « cité' », « inclinés• »
    let m = /^(.*[^\d\s'’`•\\"´*^°])(\d{1,2}|['’`•\\"´*^°])([,.;:!?)\]»]*)$/u.exec(t);
    if (m && !/^(?:qu|l|d|j|m|t|s|c|n)$/i.test(m[1])) {
      const brut = (r.ptr >= 0 ? r.sortie[r.ptr] : r.debut);
      brut.push(m[1] + m[3]);
      poserMarqueur(/\d/.test(m[2]) ? Number(m[2]) : null);
      const renvoi = brut.pop(), mot = brut.pop();
      brut.push(mot, renvoi); // le renvoi suit son mot, la ponctuation reste collée au mot
      continue;
    }
    // renvoi collé au début d'un mot : « 2Au Nom »
    m = /^(\d{1,2})(\p{Lu}.*)$/u.exec(t);
    if (m && Number(m[1]) > dernierNum && Number(m[1]) < fin) { poserMarqueur(Number(m[1])); ajouter(m[2]); continue; }
    ajouter(t); dernierEtaitMarqueur = false;
  }
  if (r.ptr !== cles.length - 1) {
    r.raisons.push(`numéros de verset trouvés jusqu'à ${nums[r.ptr] ?? 'aucun'} sur ${nums[cles.length - 1]} attendus`);
    for (let q = Math.max(r.ptr, 0); q < cles.length; q++) signaler(q, 'numéro de verset non lu');
  }
  return r;
}

for (const pg of resultatPages) {
  const { n } = pg;
  const cles = pagesJson[n].versets.map((v) => v.cle);
  const nums = cles.map(numeroVerset);
  const notesNum = pg.notes.map((x) => x.n);
  const premierNote = notesNum[0] ?? 1;
  const jetons = pg.texteCorps.split(/\s+/).filter(Boolean);
  pg.avert = [];
  if (!notesNum.every((x, i) => x === premierNote + i)) pg.avert.push('numéros de notes non consécutifs');
  let r = analyser(pg, cles, nums, jetons, null);
  if (r.raisons.length) {
    // Deuxième chance : si le NOMBRE de candidats de numéro est exactement celui des versets attendus, on s'en sert comme frontières
    const cand = [];
    for (let j = 0; j < jetons.length; j++) {
      let conso = 1, t = jetons[j];
      if (!debutPhrase(jetons, j)) continue;
      if (/^\d{1,2}$/.test(t) && /^\d{1,2}$/.test(jetons[j + 1] ?? '') && t.length + jetons[j + 1].length <= 3 && !(Number(t) > 0 && nums.includes(Number(t)))) { conso = 2; }
      else if (!ressembleNumero(t)) continue;
      if (!apresNumero(jetons, j, conso)) continue;
      cand.push({ j, conso });
      j += conso - 1;
    }
    for (const attendus of [cles.length, cles.length - 1]) {
      if (cand.length !== attendus || attendus < 1) continue;
      const decale = cles.length - attendus; // 1 = le premier verset continue la page précédente
      const forcer = new Map(cand.map((c, i) => [c.j, { idx: i + decale, conso: c.conso }]));
      // le premier candidat doit ouvrir la page (ou suivre un éventuel titre) quand tous les versets sont numérotés
      const r2 = analyser(pg, cles, nums, jetons, forcer);
      if (!r2.raisons.length && (decale === 0 ? cand[0].j <= 2 : cand[0].j > 0)) { r = r2; rapport.pagesBornesParComptage++; r.parComptage = true; break; }
    }
  }
  pg.avert.push(...r.avert);
  pg.raisons = r.raisons;
  pg.raisonsVersets = r.raisonsVersets;
  pg.parComptage = !!r.parComptage;
  pg.debutSansNumero = r.debut.join(' ').replace(/\s+([,.;:!?])/g, '$1');
  pg.versets = cles.map((cle, i) => ({ cle, texte: r.sortie[i].join(' ').replace(/\s+([,.;:!?])/g, '$1') }));
  pg.nonLies = notesNum.filter((x) => !r.marqueurs.includes(x));
  if (pg.nonLies.length) pg.avert.push(`renvoi non lu pour ${pg.nonLies.length} note(s)`);
  if (!pg.aNotes && r.marqueurs.length) pg.avert.push('renvois sans note');
}

// Texte du premier verset de la page = suite (sans numéro imprimé) : recollé au verset précédent plus bas (voir « versets de sourate »)
// ---------- Assemblage par sourate ----------
const versetsMap = new Map(); // cle -> { texte, pages:Set, douteux:Set(raisons) }
const notesMap = {}; // "p:n" -> { page, n, texte, suite, ... }
for (const pg of resultatPages) {
  const douteuxPage = pg.raisons.length > 0;
  pg.notes.forEach((nt, idx) => {
    const id = `${pg.n}:${nt.n}`;
    notesMap[id] = { page: pg.n, n: nt.n, texte: nt.texte, ordre: idx };
  });
  pg.versets.forEach((v, i) => {
    let e = versetsMap.get(v.cle);
    if (!e) { e = { cle: v.cle, morceaux: [], pages: [], raisons: [] }; versetsMap.set(v.cle, e); }
    let texte = v.texte;
    if (i === 0 && pg.debutSansNumero) texte = (pg.debutSansNumero + ' ' + texte).trim();
    e.morceaux.push(texte);
    e.pages.push(pg.n);
    for (const r of [...(pg.raisonsVersets[i] ?? []), ...(i === 0 ? pg.raisonsVersets[-1] ?? [] : [])]) if (!e.raisons.includes(`p.${pg.n} : ${r}`)) e.raisons.push(`p.${pg.n} : ${r}`);
    if (!texte.trim()) e.raisons.push(`p.${pg.n} : texte vide`);
    if (i === pg.versets.length - 1) e.nonLies = [...(e.nonLies ?? []), ...pg.nonLies.map((x) => `${pg.n}:${x}`)];
  });
}
// Recoller les notes débordantes : la suite s'ajoute à la dernière note de la page précédente
for (const pg of resultatPages) {
  if (!pg.suite) continue;
  const prec = resultatPages[pg.n - 2];
  const derniere = prec?.notes[prec.notes.length - 1];
  const nt = derniere && notesMap[`${prec.n}:${derniere.n}`];
  if (!nt) { pg.raisons.push('suite de note sans note précédente'); continue; }
  nt.texte += ' ' + pg.suite;
  nt.pages = [prec.n, pg.n];
}
// Contrôle des mots + marquage final
const vide = (x) => x.replace(SYMBOLE, '').trim();
let nbSymboles = 0;
for (const [idNote, nt] of Object.entries(notesMap)) {
  const pg = resultatPages[nt.page - 1];
  nt.texte = corrigerCrochets(nt.texte, `note ${idNote} (p. ${nt.page})`);
  const rp = reperes(nt.texte);
  nt.texte = rp.texte; nt.arabe = rp.arabe; nt.symboles = rp.symboles;
  const s = suspects(nt.texte.replace(/⟦(arabe|symbole)⟧/g, ' '));
  nbSymboles += rp.symboles;
  nt.raisons = [];
  if (s.length) nt.raisons.push(`mots inconnus : ${[...new Set(s)].slice(0, 6).join(', ')}`);
  if (!vide(nt.texte)) nt.raisons.push('note vide');
  if (!pg.notes.every((x, i, a) => i === 0 || x.n === a[i - 1].n + 1)) nt.raisons.push('numérotation de la page douteuse');
  if (nt.pages) { const s2 = nt.texte; if (/-$/.test(s2.trim())) nt.raisons.push('note coupée'); }
}
rapport.symboles = nbSymboles;
for (const e of versetsMap.values()) {
  { const rp = reperes(corrigerCrochets(e.morceaux.join(' ').replace(/\s+/g, ' ').trim(), `verset ${e.cle} (p. ${[...new Set(e.pages)].join('–')})`)); e.texte = rp.texte; e.arabe = rp.arabe; e.symboles = rp.symboles; }
  const s = suspects(e.texte.replace(/⟦(\d+:[\d?]+|arabe|symbole)⟧/g, ' '));
  if (s.length) e.raisons.push(`mots inconnus : ${[...new Set(s)].slice(0, 6).join(', ')}`);
  // une note douteuse rend le renvoi inutilisable, pas le verset : on le garde, le renvoi affichera « non disponible »
}

// ---------- Écriture ----------
const parSourate = {};
for (const [cle, e] of versetsMap) {
  const [s, v] = cle.split(':').map(Number);
  (parSourate[s] ??= {})[v] = e;
}
const notesSures = new Set(Object.entries(notesMap).filter(([, x]) => x.raisons.length === 0).map(([id]) => id));
for (const [s, vs] of Object.entries(parSourate)) {
  const obj = { sourate: Number(s), versets: {}, notes: {} };
  for (const [v, e] of Object.entries(vs)) {
    const sur = e.raisons.length === 0;
    obj.versets[v] = { sur, pages: [...new Set(e.pages)], ...(sur ? { texte: e.texte } : { raisons: e.raisons }), ...(e.nonLies?.length ? { nonLies: e.nonLies } : {}) };
    for (const id of e.nonLies ?? []) { const nt = notesMap[id]; if (nt) obj.notes[id] = notesSures.has(id) ? { sur: true, page: nt.page, texte: nt.texte } : { sur: false, page: nt.page, raisons: nt.raisons }; }
    for (const id of (e.texte.match(/⟦\d+:\d+⟧/g) ?? []).map((x) => x.slice(1, -1))) {
      const nt = notesMap[id];
      if (!nt) continue;
      obj.notes[id] = notesSures.has(id) ? { sur: true, page: nt.page, texte: nt.texte } : { sur: false, page: nt.page, raisons: nt.raisons };
    }
  }
  await writeFile(join(sortie, `${s}.json`), JSON.stringify(obj) + '\n');
}
// Rapport chiffré
for (const e of versetsMap.values()) { rapport.versets.total++; if (e.raisons.length === 0) rapport.versets.surs++; }
for (const id of Object.keys(notesMap)) { rapport.notes.total++; if (notesSures.has(id)) rapport.notes.sures++; }
rapport.pagesLiensIncomplets = resultatPages.filter((p) => p.avert.length).length;
for (const pg of resultatPages) { if (pg.raisons.length) { rapport.pagesDouteuses++; pg.raisons.forEach((r) => compter(r.replace(/\d+/g, 'N'))); } else rapport.pagesSures++; }
const detail = resultatPages.filter((p) => p.raisons.length).map((p) => ({ page: p.n, raisons: p.raisons }));
await writeFile(join(sortie, 'rapport.json'), JSON.stringify({ ...rapport, detail }, null, 1) + '\n');
const sha = createHash('sha256').update(await readFile(join(sortie, 'rapport.json'))).digest('hex');
console.log(JSON.stringify(rapport, null, 1));
console.log('rapport.json sha256', sha.slice(0, 12));

// ---------- Rapport pour relecture (docs/) ----------
const noms = JSON.parse(await readFile(join(racine, 'public', 'data', 'sourates.json'), 'utf8'));
const pct = (a, b) => `${((100 * a) / b).toFixed(1)} %`;
let tab = '| Sourate | Versets sûrs | Total | Taux |\n|---|---|---|---|\n';
for (const [s, vs] of Object.entries(parSourate)) {
  const total = Object.keys(vs).length, surs = Object.values(vs).filter((e) => e.raisons.length === 0).length;
  tab += `| ${s}. ${noms.find((x) => x.id === Number(s))?.nom ?? ''} | ${surs} | ${total} | ${pct(surs, total)} |\n`;
}
const nbArabe = Object.values(notesMap).filter((x) => x.arabe).length;
const resume = `# Contrôle du texte français du livre Tawbah (mode défilement)

Ce fichier est produit par \`scripts/extraire-tawbah.mjs\`. Le texte vient de la couche texte du PDF (une reconnaissance de caractères, avec des fautes) : il est repris **tel quel**, rien n'est réécrit ni corrigé. Le script range (versets, notes) et contrôle ; ce qui n'est pas sûr n'est **pas affiché** (« non disponible » + renvoi à l'image de la page).

## Chiffres

| | Sûr | Total | Taux |
|---|---|---|---|
| Versets affichés | ${rapport.versets.surs} | ${rapport.versets.total} | ${pct(rapport.versets.surs, rapport.versets.total)} |
| Notes affichées | ${rapport.notes.sures} | ${rapport.notes.total} | ${pct(rapport.notes.sures, rapport.notes.total)} |
| Pages dont la numérotation des versets est entièrement vérifiée | ${rapport.pagesSures} | 604 | ${pct(rapport.pagesSures, 604)} |

- Pages où au moins une note n'a pas pu être rattachée à son petit numéro (le numéro n'est pas lu dans le texte) : ${rapport.pagesLiensIncomplets}. Ces notes restent consultables dans « Notes de la page sans renvoi lu » sous le dernier verset de la page.
- Numéros de verset lus avec un chiffre faux mais confirmés par la suite logique : ${rapport.numerosCorriges} (le texte du verset n'est pas touché).
- Pages dont les frontières de versets ont été retenues par comptage (nombre de numéros candidats = nombre de versets attendus) : ${rapport.pagesBornesParComptage}.
- Symboles calligraphiques (formules de révérence, images dans le livre) remplacés par le repère « symbole » : ${rapport.symboles}. Passages en écriture arabe illisibles remplacés par le repère « arabe » dans ${nbArabe} notes.

## Contrôles automatiques appliqués

1. **Versets** : la liste des versets de chaque page du livre est celle de la page du mushaf (même numéro de page). Les petits numéros de verset lus doivent suivre cette liste sans trou ; un chiffre mal lu est accepté s'il ne change qu'un chiffre. Un verset dont le numéro manque, ou qui est mêlé à son voisin, est marqué douteux.
2. **Notes** : les notes de bas de page doivent être numérotées sans trou ; une note qui déborde sur la page suivante est recollée à la note précédente.
3. **Renvois** : chaque petit numéro est relié à la note du même numéro (numéro lu, ou position quand l'OCR a mis une apostrophe ou un point à la place du chiffre). Un renvoi illisible devient « ? » non cliquable.
4. **Mots** : chaque mot doit être dans le dictionnaire français (Hunspell) ; hors dictionnaire, il n'est accepté que s'il ressemble à un nom ou à une translittération répétés dans le livre. Les mots coupés par l'OCR (« man ière »), les signes étrangers et les lettres isolées rendent le passage douteux.

**Limites** : ces contrôles détectent surtout les fautes visibles ; un accent perdu ou une lettre changée en un autre mot français valide peut passer. Le texte affiché reste donc une lecture automatique : la page en image fait foi (message affiché dans l'application). Les crochets fermants sont souvent lus « ) » à la place de « ] » : seule correction du texte, décidée par Patrick, « ) » devient « ] » quand il ferme un « [ » resté ouvert ; chaque correction est dans `docs/journal-corrections-crochets-2026-12-17.md`. **Nature du texte** : le PDF est une image (JPEG de la page) sous laquelle Adobe Acrobat « ClearScan » a ajouté une couche de texte invisible issue d'une reconnaissance de caractères : ce n'est pas du texte numérique d'origine.

## Par sourate

${tab}`;
await writeFile(join(racine, 'docs', 'controle-tawbah.md'), resume);
let detailTexte = '# Passages douteux du texte Tawbah (à relire sur l\'image de la page)\n\nFormat : verset ou note, page du livre (= page du mushaf), raison.\n\n## Versets\n\n';
for (const [cle, e] of [...versetsMap].sort((a, b) => { const [s1, v1] = a[0].split(':').map(Number), [s2, v2] = b[0].split(':').map(Number); return s1 - s2 || v1 - v2; })) {
  if (e.raisons.length) detailTexte += `- ${cle} (p. ${[...new Set(e.pages)].join('–')}) : ${[...new Set(e.raisons.map((r) => r.replace(/^p\.\d+ : /, '')))].join(' ; ')}\n`;
}
detailTexte += '\n## Notes\n\n';
for (const [id, x] of Object.entries(notesMap)) if (x.raisons.length) detailTexte += `- note ${id.split(':')[1]} (p. ${x.pages ? x.pages.join('–') : x.page}) : ${x.raisons.join(' ; ')}\n`;
await writeFile(join(racine, 'docs', 'controle-tawbah-detail.md'), detailTexte);
console.log('Rapports : docs/controle-tawbah.md et docs/controle-tawbah-detail.md');

let jc = `# Journal des corrections de crochets (17/12/2026)

Décision de Patrick : remplacer « ) » par « ] » uniquement quand il ferme un « [ » resté ouvert (l'OCR lit « ) » à la place de « ] »). Aucune autre modification du texte. ${journalCrochets.length} correction(s), produites par \`scripts/extraire-tawbah.mjs\` (une ligne par correction : emplacement, avant → après).\n\n`;
for (const j of journalCrochets) jc += `- ${j.ou} : « …${j.avant} » → « …${j.apres.slice(-31)} »\n`;
await writeFile(join(racine, 'docs', 'journal-corrections-crochets-2026-12-17.md'), jc);
console.log('Journal des crochets :', journalCrochets.length, 'corrections');
