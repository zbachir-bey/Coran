import { PALETTES, PALETTE_DEFAUT, type PaletteInfo } from './palettes.js';

export { PALETTES, PALETTE_DEFAUT };
export type { PaletteInfo };
const VARIABLES = ['fond', 'carte', 'bord', 'texte', 'discret', 'accent', 'alerte'] as const;

export const paletteValide = (id: unknown): id is string => typeof id === 'string' && PALETTES.some((p) => p.id === id);

/** Applique la palette à la page (variables de couleur, thème clair ou sombre, couleur de la barre du navigateur). */
export function appliquerPalette(id: string) {
  const racine = document.documentElement;
  const p = PALETTES.find((x) => x.id === id) ?? PALETTES.find((x) => x.id === PALETTE_DEFAUT)!;
  for (const v of VARIABLES) racine.style.setProperty(`--${v}`, p.couleurs[v]);
  racine.style.colorScheme = p.sombre ? 'dark' : 'light';
  racine.dataset.theme = p.sombre ? 'sombre' : '';
  racine.dataset.palette = p.id;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', p.couleurs.fond);
}
