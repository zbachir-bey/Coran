// Contrôle de l'ordre des versets (étape 6), par-dessus le suivi de position du module de récitation.
// Calcul pur : il compare la suite des versets entendus à la suite attendue. Il n'écrit ni ne devine aucun texte.
// Un verset compte comme « entendu » quand au moins min(2, nombre de mots du verset) mots différents ont été suivis dedans
// (les mots isolés de passage, dus à un doute du suivi, sont ainsi ignorés).
export class SuiviOrdre {
  /**
   * @param {string[]} cles versets du passage dans l'ordre, ex. ['1:1', '1:2', ...]
   * @param {(cle: string) => number} longueur nombre de mots d'un verset
   */
  constructor(cles, longueur) {
    this.cles = cles;
    this.longueur = longueur;
    this.suivant = 0; // indice du verset attendu
    this.courant = null;
  }
  /** Annonce que le suivi se trouve sur le mot « mot » (à partir de 1) du verset « cle ». Renvoie un écart, ou null. */
  observer(cle, mot) {
    if (!this.courant || this.courant.cle !== cle) this.courant = { cle, mots: new Set(), valide: false };
    this.courant.mots.add(mot);
    if (this.courant.valide || this.courant.mots.size < Math.min(2, this.longueur(cle))) return null;
    this.courant.valide = true;
    const i = this.cles.indexOf(cle);
    if (i < 0) return { genre: 'hors-passage', attendu: this.cles[this.suivant] ?? null, entendu: cle };
    if (i === this.suivant) { this.suivant++; return null; }
    if (i === this.suivant - 1) return null; // le dernier verset est repris : pas un écart d'ordre
    const ecart = { genre: i > this.suivant ? 'saut' : 'retour', attendu: this.cles[this.suivant] ?? null, entendu: cle };
    this.suivant = i + 1; // on reprend à partir de ce que le lecteur a réellement dit
    return ecart;
  }
}

// Trois versets dont le mushaf importé et le texte de référence du module ne coupent pas les mots au même endroit.
// Correspondance : numéro de mot du module -> numéro de mot du mushaf (contrôle : scripts/controle-mots-recitation.mjs).
const FUSIONS = {
  '8:6': (w) => (w <= 4 ? w : w - 1), // « بعد » + « ما » = un seul mot du mushaf
  '13:37': (w) => (w <= 8 ? w : w - 1), // idem
  '37:130': (w) => (w <= 3 ? w : w - 1), // « إل » + « ياسين » = un seul mot du mushaf
};
export const motMushaf = (cle, mot) => (FUSIONS[cle] ? FUSIONS[cle](mot) : mot);
