// Normalisation pour la RECHERCHE seulement : elle sert à comparer ce que tape l'utilisateur au texte, jamais à l'afficher.
// Le même fichier est utilisé par le navigateur et par scripts/preparer-recherche.mjs, pour que les deux comparent la même chose.

const MARQUES = /[\u064b-\u065f\u06d6-\u06ed\u0640\u0610-\u061a\u0670\u200c-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

/** Arabe : sans voyelles ni signes de lecture ; alif poignard ignoré (le Coran est comparé dans son orthographe usuelle, champ text_imlaei_simple de Quran Foundation) ; formes de l'alif unifiées ; ى = ي ; ة = ه. */
export function normaliserArabe(s) {
  return s.normalize('NFC')
    .replace(MARQUES, '')
    .replace(/[\u0623\u0625\u0622\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064a')
    .replace(/\u0629/g, '\u0647')
    .replace(/[^\u0621-\u063a\u0641-\u064a\u066e-\u06d3\s]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

/** Français : minuscules, sans accents ; apostrophes et tirets = espaces. */
export function normaliserFrancais(s) {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    .replace(/[^a-z0-9]+/g, ' ').trim();
}

export const estArabe = (s) => /[\u0600-\u06ff]/.test(s);
