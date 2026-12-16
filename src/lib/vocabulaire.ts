// Données du vocabulaire (étape 4), générées par scripts/preparer-vocabulaire.mjs :
//   lemmes.json : un lemme par ligne (corpus de Leeds), avec un exemple du Coran
//   sens.json   : sens du Wiktionnaire (seulement quand la correspondance est sûre)
//   pN.json     : pour chaque mot de la page N : numéro de lemme, glose anglaise, translittération, audio (Quran Foundation)
import { chargerJson } from './donnees';

export type Lemme = {
  k: string;      // clé du lemme dans le corpus de Leeds (translittération Buckwalter)
  r: string;      // racine (lettres arabes), vide si le corpus n'en donne pas
  n: number;      // nombre d'occurrences dans le Coran
  p: string;      // catégorie grammaticale du corpus de Leeds
  m: string;      // un mot du Coran qui contient ce lemme (texte de Quran Foundation)
  g: string | null; // glose anglaise de ce mot (Quran Foundation)
  w: string;      // référence de ce mot (sourate:verset:mot)
};
export type Sens = { titre: string; cat: string; defs: string[] };
export type MotVocab = [number, string | null, string | null, string | null]; // [lemme (-1 si aucun), glose anglaise, translittération, audio]

let lemmes: Promise<Lemme[] | null> | null = null;
export const chargerLemmes = () => (lemmes ??= chargerJson<Lemme[]>('vocabulaire/lemmes.json'));
let sens: Promise<Record<string, Sens[]> | null> | null = null;
export const chargerSens = () => (sens ??= chargerJson<Record<string, Sens[]>>('vocabulaire/sens.json'));
const pages = new Map<number, Promise<Record<string, MotVocab> | null>>();
export function chargerVocabPage(n: number) {
  let p = pages.get(n);
  if (!p) { p = chargerJson<Record<string, MotVocab>>(`vocabulaire/p${n}.json`); pages.set(n, p); }
  return p;
}
/** Adresse du son d'un mot (Quran Foundation). Le son n'est pas stocké dans l'application. */
export const urlAudio = (a: string) => `https://verses.quran.foundation/${a}`;

export const CATEGORIES: Record<string, string> = {
  N: 'nom', V: 'verbe', ADJ: 'adjectif', PN: 'nom propre', P: 'préposition', PRON: 'pronom', REL: 'pronom relatif', DEM: 'démonstratif',
  CONJ: 'conjonction', NEG: 'négation', ACC: 'particule', T: 'adverbe de temps', LOC: 'adverbe de lieu', COND: 'condition', SUB: 'particule',
};
export const categorie = (p: string) => CATEGORIES[p] ?? 'particule';
export const INTERVALLES_JOURS = [1, 3, 7, 14, 30];
