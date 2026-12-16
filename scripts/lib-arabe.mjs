// Outils de comparaison de texte arabe, utilisés seulement pour RATTACHER des données publiées entre elles
// (corpus de Leeds, Quran Foundation, Wiktionnaire). Rien de ce qui est produit ici n'est affiché comme
// texte coranique : les formes affichées viennent toujours d'une source (Quran Foundation, Wiktionnaire).

// Translittération Buckwalter du corpus de Leeds : consonnes (table publique de Tim Buckwalter).
const CONSONNES = {
  "'": 'ء', '|': 'آ', '>': 'أ', '&': 'ؤ', '<': 'إ', '}': 'ئ', A: 'ا', b: 'ب', p: 'ة', t: 'ت', v: 'ث', j: 'ج', H: 'ح', x: 'خ',
  d: 'د', '*': 'ذ', r: 'ر', z: 'ز', s: 'س', $: 'ش', S: 'ص', D: 'ض', T: 'ط', Z: 'ظ', E: 'ع', g: 'غ', f: 'ف', q: 'ق', k: 'ك',
  l: 'ل', m: 'م', n: 'ن', h: 'ه', w: 'و', Y: 'ى', y: 'ي', '{': 'ا', '`': 'ا',
};
const VOYELLES = { a: 'َ', u: 'ُ', i: 'ِ', o: 'ْ', '~': 'ّ', F: 'ً', N: 'ٌ', K: 'ٍ', '`': 'ٰ' };

/** Squelette consonantique d'une forme Buckwalter (les voyelles et signes sont ignorés). */
export const squelette_bw = (s) => normaliserSquelette([...s].map((c) => CONSONNES[c] ?? '').join(''));
/** Forme voyellée Buckwalter pour la COMPARAISON (jamais affichée). */
export const voyellee_bw = (s) => [...s].map((c) => CONSONNES[c] ?? VOYELLES[c] ?? '').join('');
/** Racine en lettres arabes séparées par des espaces (affichage : les lettres viennent de la racine publiée par Leeds). */
export const racine_bw = (s) => [...s].map((c) => CONSONNES[c] ?? '').join('');

const MARQUES = /[\u064b-\u065f\u06d6-\u06ed\u0640]/g;
const unifier = (t) => t.replace(/\u0670/g, 'ا').replace(/آ/g, 'ءا').replace(/[أإؤئ]/g, 'ء').replace(/ٱ/g, 'ا').replace(/ى/g, 'ي');
/** Squelette : sans voyelles ni signes ; alif poignard = alif, toutes les formes du hamza = ء. */
export function normaliserSquelette(s) {
  return unifier(s.normalize('NFC').replace(MARQUES, ''));
}
/** Forme voyellée normalisée pour la comparaison : sans soukoun ni tanwin ; chadda avant la voyelle ; dernière voyelle ignorée. */
export function normaliserVoyellee(s) {
  let t = unifier(s.normalize('NFD')).replace(/[\u0640\u0652\u064b\u064c\u064d\u06d6-\u06ed]/g, '');
  t = t.replace(/[\u064e\u064f\u0650]\u0651/g, (m) => m[1] + m[0]);
  // La dernière voyelle (désinence) est ignorée : le lemme de Leeds n'en porte pas, le titre du Wiktionnaire oui.
  return t.replace(/[\u064e\u064f\u0650]$/, '');
}
/** Vrai si le texte porte au moins une voyelle brève (donc un titre voyellé). */
export const estVoyelle = (s) => /[\u064e\u064f\u0650]/.test(s);

/** Squelette « souple » pour vérifier que deux sources désignent le même mot : alif et hamza ignorés, espaces ignorés. */
export const squeletteSouple = (s) => normaliserSquelette(s).replace(/[\sاء]/g, '');
