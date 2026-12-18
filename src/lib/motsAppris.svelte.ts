import { SvelteMap } from 'svelte/reactivity';
import { etat } from './etat.svelte';
import { chargerLemmes, chargerVocabPage, type Lemme } from './vocabulaire';
import type { Mot } from './donnees';

// Couleur des mots appris pendant la lecture (mushaf, « arabe + français », défilement Tawbah).
// Tous les mots du même lemme que le mot appris prennent la couleur choisie dans les réglages.
// Priorité au tajwid : en mode Tajwid, aucune couleur d'apprentissage n'est ajoutée (les mots gardent la couleur du tajwid).
class MotsAppris {
  private lemmes = $state<Lemme[] | null>(null);
  private parMot = new SvelteMap<string, number>(); // « sourate:verset:position » → numéro de lemme
  private demandees = new Set<number>();

  /** Charge les données de vocabulaire des pages du mushaf affichées. */
  demander(...pages: number[]) {
    if (!this.lemmes) chargerLemmes().then((d) => { if (d) this.lemmes = d; });
    for (const p of pages) {
      if (this.demandees.has(p)) continue;
      this.demandees.add(p);
      chargerVocabPage(p).then((d) => {
        if (!d) { this.demandees.delete(p); return; }
        for (const [cle, v] of Object.entries(d)) if (v[0] >= 0) this.parMot.set(cle, v[0]);
      });
    }
  }
  /** Couleur d'un mot, ou null : mot inconnu, donnée absente, ou mode Tajwid. */
  couleur(m: Mot): string | null {
    if (etat.mode === 'tajwid' || !this.lemmes) return null;
    const i = this.parMot.get(`${m.v}:${m.i}`);
    return i !== undefined && this.lemmes[i] && etat.connait(this.lemmes[i].k) ? etat.couleurAppris : null;
  }
}
export const motsAppris = new MotsAppris();
