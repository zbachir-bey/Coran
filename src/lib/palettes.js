// Palettes de couleurs de l'application (refonte du design). Source unique : utilisée par l'interface
// (src/lib/palette.ts) et par le contrôle de contraste (scripts/controle-contraste.mjs).
// Une palette change le fond, les cartes, les bordures, l'accent et la couleur du texte de l'interface ; jamais les couleurs du tajwid
// ni le contenu. Chaque palette est claire ou sombre (`sombre`) : il n'y a plus de réglage « Clair / Sombre » à part.
export const PALETTES = [
  // --- Clair ---
  { id: 'defaut', nom: 'Classique', sombre: false, pastille: '#1f4d3a',
    couleurs: { fond: '#fbf8f1', carte: '#ffffff', bord: '#e3ddcd', texte: '#1d1d1b', discret: '#6b675e', accent: '#1f4d3a', alerte: '#8a3b12' } },
  { id: 'bleu', nom: 'Bleu', sombre: false, pastille: '#5fb3df',
    couleurs: { fond: '#f2f6fb', carte: '#ffffff', bord: '#d3dfee', texte: '#1a1f26', discret: '#5a6676', accent: '#1d5f93', alerte: '#8a3b12' } },
  { id: 'rose', nom: 'Rose', sombre: false, pastille: '#e98fae',
    couleurs: { fond: '#fcf0f4', carte: '#ffffff', bord: '#efd2dc', texte: '#261b20', discret: '#725d67', accent: '#a3345f', alerte: '#8a3b12' } },
  { id: 'vert', nom: 'Vert', sombre: false, pastille: '#6aa86b',
    couleurs: { fond: '#eff5ec', carte: '#ffffff', bord: '#cddbc6', texte: '#1b221b', discret: '#5b6a59', accent: '#2f6b3e', alerte: '#8a3b12' } },
  { id: 'violet', nom: 'Violet', sombre: false, pastille: '#9a83d6',
    couleurs: { fond: '#f0edf8', carte: '#ffffff', bord: '#d8d0eb', texte: '#1f1b28', discret: '#625c73', accent: '#5a3fb0', alerte: '#8a3b12' } },
  { id: 'beige', nom: 'Beige', sombre: false, pastille: '#c9ae7e',
    couleurs: { fond: '#f4ead6', carte: '#fbf5e8', bord: '#dfd0b0', texte: '#241f16', discret: '#6c614e', accent: '#7a5a1e', alerte: '#8a3b12' } },
  // --- Sombre ---
  { id: 'roi', nom: 'Bleu roi', sombre: true, pastille: '#4a63ff',
    couleurs: { fond: '#050b2e', carte: '#0c1648', bord: '#1f2f78', texte: '#eef1ff', discret: '#aab4e2', accent: '#5870ff', alerte: '#ffc48a' } },
  { id: 'nuit', nom: 'Nuit', sombre: true, pastille: '#2b2540',
    couleurs: { fond: '#16131e', carte: '#201c2b', bord: '#332d44', texte: '#ece9f5', discret: '#a39eb5', accent: '#a99bff', alerte: '#e0a070' } },
  { id: 'noir', nom: 'Noir', sombre: true, pastille: '#121212',
    couleurs: { fond: '#121212', carte: '#1e1e1e', bord: '#333333', texte: '#eeeeee', discret: '#a3a3a3', accent: '#7fd1a8', alerte: '#e0a070' } },
  { id: 'classique-sombre', nom: 'Classique', sombre: true, pastille: '#14171a',
    couleurs: { fond: '#14171a', carte: '#1d2125', bord: '#2c3238', texte: '#ecebe6', discret: '#9c9a92', accent: '#6fbf9a', alerte: '#e0a070' } },
];
// Palette de départ : fond bleu nuit foncé, avec le bleu roi voulu par patrick pour les boutons et les accents.
export const PALETTE_DEFAUT = 'roi';
