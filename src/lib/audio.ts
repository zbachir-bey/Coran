// Écoute d'un verset isolé (bouton ▶ des exemples de tajwid) : passe par le lecteur commun (src/lib/ecoute.svelte.ts).
import { ecoute, RECITANTS } from './ecoute.svelte';

export const RECITANT = RECITANTS.alafasy.nom;
export const urlVerset = (cle: string) => { const [s, a] = cle.split(':').map(Number); return RECITANTS.alafasy.url(s, a); };

/** Joue le verset « sourate:verset » ; un second appel avec le même verset l'arrête. Renvoie false si la lecture échoue (hors connexion). */
export async function basculerVerset(cle: string, fin: () => void): Promise<boolean> {
  if (ecoute.joueSeul(cle)) { ecoute.arreter(); fin(); return true; }
  ecoute.jouerSeul(cle, fin);
  return true;
}
