import { lireBalises, type Mot, type Page, type PageV4, type Tajwid, type TajwidMots } from './donnees';
import type { Selection } from './selection';
import { etat } from './etat.svelte';

let dernier: { v: string; t: number } | null = null;
/**
 * Double toucher sur le numéro de fin de verset : coche ou décoche « Je connais ce verset » sans ouvrir la bulle.
 * Renvoie true si le geste a été pris en charge (le premier toucher ouvre la bulle comme avant).
 */
export function doubleToucherVerset(e: MouseEvent | KeyboardEvent, m: Mot): boolean {
  if (m.t !== 'e' || !(e instanceof MouseEvent) || e.detail === 0) return false;
  const maintenant = Date.now();
  const double = dernier && dernier.v === m.v && maintenant - dernier.t < 450;
  dernier = double ? null : { v: m.v, t: maintenant };
  if (!double) return false;
  etat.definirVersets([m.v], !etat.connaitVerset(m.v));
  return true;
}


export type ContexteTajwid = {
  modeTajwid: boolean;
  donnees: Page | PageV4 | null | undefined;
  tajwid: Tajwid | null;
  balisesPage: TajwidMots | null;
};

/**
 * Clic sur un mot : on cherche la partie colorée touchée (boîte englobante de chaque couche de couleur de la police).
 * C'est une approximation : si aucune partie n'est trouvée, on liste toutes les couleurs du mot.
 * Partagé par la vue mushaf et la vue « arabe + français ».
 */
export function selectionMot(e: MouseEvent | KeyboardEvent, m: Mot, ctx: ContexteTajwid): Selection {
  const { modeTajwid, donnees, tajwid, balisesPage } = ctx;
  const el = e.currentTarget as HTMLElement;
  let touchee: number | null = null, couleurs: number[] = [];
  if (modeTajwid && donnees && tajwid) {
    const d = donnees as PageV4;
    const g = d.g[[...m.c].map((c) => c.codePointAt(0)!.toString(16)).join('-')];
    if (g) {
      couleurs = [...new Set(g.l.map((c) => c[0]))].sort((a, b) => a - b);
      if (e instanceof MouseEvent && e.detail > 0) {
        const r = el.getBoundingClientRect();
        const fs = parseFloat(getComputedStyle(el).fontSize), k = fs / tajwid.unitesParEm;
        const x = (e.clientX - r.left) / k;
        // ligne de base : la ligne fait 1 em de haut, le contenu (ascent + descent) y est centré
        const base = (fs - (d.asc - d.desc) * k) / 2 + d.asc * k;
        const y = (base - (e.clientY - r.top)) / k;
        const marge = 40;
        let meilleure: { n: number; aire: number } | null = null;
        for (const [n, x0, y0, x1, y1] of g.l) {
          if (x < x0 - marge || x > x1 + marge || y < y0 - marge || y > y1 + marge) continue;
          const aire = (x1 - x0) * (y1 - y0);
          if (!meilleure || aire < meilleure.aire) meilleure = { n, aire };
        }
        touchee = meilleure?.n ?? null;
      }
    }
  }
  return { type: 'mot', mot: m, touchee, couleurs, variante: modeTajwid && donnees && tajwid ? (donnees as PageV4).pv : null,
    balises: modeTajwid ? lireBalises(balisesPage?.m[`${m.v}:${m.i}`]) : [],
    liees: modeTajwid ? (balisesPage?.l[`${m.v}:${m.i}`] ?? []) : [] };
}
