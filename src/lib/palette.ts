import { PALETTES, PALETTE_DEFAUT, type PaletteInfo } from './palettes.js';

export { PALETTES, PALETTE_DEFAUT };
export type { PaletteInfo };
const VARIABLES = ['fond', 'carte', 'bord', 'texte', 'discret', 'accent', 'alerte'] as const;

export const paletteValide = (id: unknown): id is string => typeof id === 'string' && PALETTES.some((p) => p.id === id);

/** Applique la palette à la page. « Classique » ne touche à rien : on garde le thème clair ou sombre actuel. */
export function appliquerPalette(id: string, themeSombre: boolean) {
  const racine = document.documentElement;
  const p = PALETTES.find((x) => x.id === id) ?? PALETTES[0];
  for (const v of VARIABLES) racine.style.removeProperty(`--${v}`);
  if (!p.couleurs) {
    racine.dataset.theme = themeSombre ? 'sombre' : '';
    racine.dataset.palette = '';
    return;
  }
  for (const v of VARIABLES) racine.style.setProperty(`--${v}`, p.couleurs[v]);
  racine.style.colorScheme = p.sombre ? 'dark' : 'light';
  racine.dataset.theme = p.sombre ? 'sombre' : '';
  racine.dataset.palette = p.id;
}
