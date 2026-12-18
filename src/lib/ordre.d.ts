export type EcartOrdre = { genre: 'saut' | 'retour' | 'hors-passage'; attendu: string | null; entendu: string };
export class SuiviOrdre {
  constructor(cles: string[], longueur: (cle: string) => number);
  observer(cle: string, mot: number): EcartOrdre | null;
}
export function motMushaf(cle: string, mot: number): number;
