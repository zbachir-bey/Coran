export type CouleursPalette = { fond: string; carte: string; bord: string; texte: string; discret: string; accent: string; alerte: string };
export type PaletteInfo = { id: string; nom: string; sombre: boolean; pastille: string; couleurs: CouleursPalette | null };
export const PALETTES: PaletteInfo[];
export const PALETTE_DEFAUT: string;
