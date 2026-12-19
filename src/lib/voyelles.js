// Contrôle des voyelles (étape 6) : le modèle tajweed-v2 (Apache-2.0, HisnLabs) écoute un passage et écrit les sons entendus
// (lettres et voyelles courtes) ; on compare cette suite de sons à celle attendue pour le verset (sources/locales/sons-attendus.json,
// calculée une fois à partir du texte du Coran). Calcul pur : aucun texte n'est écrit ou deviné ici.
import { logMel } from './logmel.js';

export const VOYELLES = '\u064e\u064f\u0650'; // fatha, damma, kasra
const ECART_DEBUT = 6400; // 0,4 s de silence avant et après, comme à l'entraînement du modèle
const MAX_TRAMES = 3000;

/** Lit la sortie du modèle (log-probabilités par trame) : meilleur chemin CTC, répétitions fusionnées, « blanc » = 0. */
export function decoderCTC(logprobs, trames, classes, phonemes) {
  let prec = 0, texte = '';
  for (let f = 0; f < trames; f++) {
    let bi = 0, bv = -Infinity;
    for (let c = 0; c < classes; c++) { const v = logprobs[f * classes + c]; if (v > bv) { bv = v; bi = c; } }
    if (bi !== prec && bi !== 0) texte += phonemes[bi - 1];
    prec = bi;
  }
  return texte;
}

/** Fait écouter l'audio (16 kHz, mono, au plus 28 s) par le modèle. « executer(mel, T) » renvoie { donnees, trames, classes }. */
export async function entendre(executer, audio, phonemes) {
  const a = new Float32Array(audio.length + 2 * ECART_DEBUT);
  a.set(audio, ECART_DEBUT);
  const { donnees, trames } = logMel(a);
  const T = Math.min(MAX_TRAMES, Math.floor(trames / 2) * 2);
  const mel = new Float32Array(80 * T);
  for (let m = 0; m < 80; m++) for (let t = 0; t < T; t++) mel[m * T + t] = donnees[m * trames + t];
  const { donnees: lp, trames: F, classes } = await executer(mel, T);
  return decoderCTC(lp, F, classes, phonemes);
}

/** Alignement où « attendu » est couvert en entier et « entendu » est libre aux deux bouts. Renvoie, pour chaque position de « attendu », le son entendu aligné ('' si absent). */
export function aligner(attendu, entendu) {
  const n = attendu.length, m = entendu.length, W = m + 1;
  const D = new Int32Array((n + 1) * W), B = new Uint8Array((n + 1) * W);
  // Coûts : insertion/suppression 2 ; lettre différente 2 ; voyelle courte contre un autre son 3. Ainsi, quand deux alignements se valent,
  // une voyelle entendue différemment est comparée à la voyelle attendue au même endroit (et non glissée sur le son suivant).
  const sub = (a, b) => a === b ? 0 : (VOYELLES.includes(a) !== VOYELLES.includes(b) ? 3 : 2);
  for (let i = 1; i <= n; i++) { D[i * W] = 2 * i; B[i * W] = 1; }
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
    const c = D[(i - 1) * W + j - 1] + sub(attendu[i - 1], entendu[j - 1]), s = D[(i - 1) * W + j] + (VOYELLES.includes(attendu[i - 1]) ? 3 : 2), ins = D[i * W + j - 1] + 2;
    let v = c, b = 0;
    if (s < v) { v = s; b = 1; }
    if (ins < v) { v = ins; b = 2; }
    D[i * W + j] = v; B[i * W + j] = b;
  }
  let j = 0, best = Infinity;
  for (let k = 0; k <= m; k++) if (D[n * W + k] < best) { best = D[n * W + k]; j = k; }
  const al = new Array(n).fill('');
  let i = n;
  while (i > 0) {
    const b = B[i * W + j];
    if (b === 0 && j > 0) { al[i - 1] = entendu[j - 1]; i--; j--; }
    else if (b === 1 || j === 0) { al[i - 1] = ''; i--; }
    else j--;
  }
  return al;
}

/** Vrai si la lettre qui porte la voyelle « i » (la dernière lettre avant elle, signes mis à part) a été entendue telle quelle au même endroit. */
function lettreEntendue(attendu, al, i) {
  let k = i - 1;
  while (k >= 0 && /[\u064b-\u0652\u0670]/.test(attendu[k])) k--;
  return k >= 0 && al[k] === attendu[k];
}

/** Voyelles courtes attendues qui ont été entendues comme une autre voyelle courte : [{ i, attendu, entendu }]. */
export function voyellesDifferentes(attendu, entendu, gardeJusqua = 0) {
  const al = aligner(attendu, entendu), r = [];
  for (let i = 0; i < attendu.length; i++) {
    // Garde-fou, au début du segment seulement (là, le son entendu peut encore venir du verset précédent) : la lettre qui porte la voyelle doit aussi avoir été entendue au même endroit.
    if (VOYELLES.includes(attendu[i]) && al[i] && VOYELLES.includes(al[i]) && al[i] !== attendu[i] && (i >= gardeJusqua || lettreEntendue(attendu, al, i))) r.push({ i, attendu: attendu[i], entendu: al[i] });
  }
  return r;
}

/** Numéro (à partir de 1) du mot du verset qui contient la position « i » du script attendu ; « etendues » = [[début, fin], ...] par mot. */
export function motDePosition(etendues, i) {
  for (let k = 0; k < etendues.length; k++) if (i >= etendues[k][0] && i < etendues[k][1]) return k + 1;
  let k = 0; while (k + 1 < etendues.length && etendues[k + 1][0] <= i) k++; // entre deux mots : le mot précédent
  return k + 1;
}

/**
 * Découpe un verset en segments à écouter (au plus « maxS » secondes d'audio chacun), d'après les moments où le suivi a vu chaque mot.
 * « vus » : [{ mot, t }] avec t en ms d'audio (le suivi voit un mot un peu après qu'il a été dit). Renvoie [{ premier, dernier, debutMs, finMs }].
 */
export function segmenter(vus, nbMots, maxS = 18, avant = 2600, apres = 1500) {
  const premiers = new Map();
  for (const { mot, t } of vus) if (!premiers.has(mot) || t < premiers.get(mot)) premiers.set(mot, t);
  const mots = [...premiers.keys()].sort((a, b) => a - b);
  if (!mots.length) return [];
  const segs = []; let debut = mots[0];
  for (let k = 1; k <= mots.length; k++) {
    const dernier = mots[k - 1];
    const fin = k === mots.length;
    if (fin || premiers.get(mots[k]) - premiers.get(debut) > maxS * 1000) {
      segs.push({ premier: debut, dernier, debutMs: premiers.get(debut) - avant, finMs: premiers.get(dernier) + apres });
      if (!fin) debut = mots[k];
    }
  }
  return segs;
}

/**
 * Contrôle un verset récité : « d » = entrée du verset dans sons-attendus.json ({ m, p, e }), « vus » = [{ mot, t }] (mots vus par le suivi, t en ms),
 * « audio » = tout l'audio de la séance à 16 kHz. Renvoie [{ mot, attendu, entendu }] (mot = numéro dans le suivi), sans doublon.
 */
export async function verifierVerset(executer, audio, d, vus, phonemes) {
  const trouves = [];
  for (const g of segmenter(vus, d.m)) {
    const deb = d.e[g.premier - 1][0], fin = d.e[g.dernier - 1][1];
    const x = audio.subarray(Math.max(0, Math.floor(g.debutMs * 16)), Math.min(audio.length, Math.floor(g.finMs * 16)));
    if (x.length < 1600) continue;
    const H = await entendre(executer, x, phonemes);
    for (const z of voyellesDifferentes(d.p.slice(deb, fin), H, d.e[g.premier - 1][1] - deb)) trouves.push({ mot: motDePosition(d.e, z.i + deb), attendu: z.attendu, entendu: z.entendu });
  }
  return trouves;
}
