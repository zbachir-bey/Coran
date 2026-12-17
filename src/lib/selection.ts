import type { Mot, Balise } from './donnees';
/** Ce que l'utilisateur vient de toucher dans la page. */
export type Selection =
  | { type: 'mot'; mot: Mot; touchee: number | null; couleurs: number[]; variante: number | null; balises: Balise[]; liees: string[] }
  | { type: 'sourate'; sourate: number };
