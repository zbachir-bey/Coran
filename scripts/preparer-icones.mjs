#!/usr/bin/env node
// Écrit src/lib/icones-lucide.ts à partir du paquet « lucide-static » (licence ISC) : les icônes listées ci-dessous,
// telles quelles (aucun dessin ajouté). Pour ajouter une icône : l'ajouter à la liste, puis npm run icones.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const nomsSite = {
  accueil: 'house', lire: 'book-open', rechercher: 'search', apprendre: 'graduation-cap', reglages: 'sliders-horizontal',
  precedent: 'chevron-left', suivant: 'chevron-right', debut: 'chevrons-left', fermer: 'x', ecouter: 'headphones', micro: 'mic',
  marque: 'bookmark', etoile: 'star', lecture: 'play', pause: 'pause', boucle: 'repeat', texte: 'text-align-start',
  defilement: 'scroll-text', livre: 'book', oeil: 'eye', oeilBarre: 'eye-off', coche: 'check', valide: 'circle-check',
  utilisateur: 'user', connexion: 'log-in', deconnexion: 'log-out', info: 'info', langues: 'languages', palette: 'palette',
  bibliotheque: 'library', plus: 'plus', moins: 'minus', corbeille: 'trash-2', telecharger: 'download', envoyer: 'upload',
  son: 'volume-2', liste: 'list', main: 'hand', nuage: 'cloud', horsLigne: 'cloud-off', lune: 'moon', soleil: 'sun', menu: 'ellipsis',
  actualiser: 'rotate-cw', arret: 'square', alerte: 'triangle-alert',
  annoter: 'pencil', stylo: 'pen-line', feutre: 'brush', surligneur: 'highlighter', gomme: 'eraser', annuler: 'undo-2', refaire: 'redo-2',
  reculer: 'rotate-ccw', avancer: 'rotate-cw', versetPrecedent: 'skip-back', versetSuivant: 'skip-forward',
};
const pkg = JSON.parse(await readFile(join(racine, 'node_modules', 'lucide-static', 'package.json'), 'utf8'));
const sortie = {};
for (const [nom, fichier] of Object.entries(nomsSite)) {
  const svg = await readFile(join(racine, 'node_modules', 'lucide-static', 'icons', `${fichier}.svg`), 'utf8');
  const m = svg.match(/<svg[^>]*>([\s\S]*?)<\/svg>/);
  if (!m) throw new Error(`icône illisible : ${fichier}`);
  sortie[nom] = m[1].replace(/\s*\n\s*/g, '').trim();
}
const lignes = Object.entries(sortie).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`);
await writeFile(join(racine, 'src', 'lib', 'icones-lucide.ts'),
`// Fichier généré par scripts/preparer-icones.mjs (npm run icones) : ne pas modifier à la main.
// Icônes Lucide ${pkg.version}, licence ISC (docs/licences/lucide-ISC.txt). Dessins inchangés.
export const ICONES = {
${lignes.join('\n')}
} as const;
export type NomIcone = keyof typeof ICONES;
`);
console.log(`${lignes.length} icônes écrites (Lucide ${pkg.version}).`);
