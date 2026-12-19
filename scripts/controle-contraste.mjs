#!/usr/bin/env node
// Contrôle de contraste (WCAG 2) des palettes de l'application, et des couleurs du tajwid sur chaque fond de page.
//   node scripts/controle-contraste.mjs            affiche le rapport ; code de sortie 1 si une paire de l'interface est sous 4,5
//   node scripts/controle-contraste.mjs --ecrire   écrit aussi docs/refonte/contraste-palettes.md
// Les couleurs du tajwid sont celles de la police (public/data/tajwid.json, ne se modifient pas) : un manque de contraste est
// seulement signalé (jamais corrigé en changeant la couleur de la règle).
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PALETTES } from '../src/lib/palettes.js';
const racine = join(dirname(fileURLToPath(import.meta.url)), '..');
const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const rapport = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const defauts = {
  clair: { fond: '#fbf8f1', carte: '#ffffff', bord: '#e3ddcd', texte: '#1d1d1b', discret: '#6b675e', accent: '#1f4d3a', alerte: '#8a3b12' },
  sombre: { fond: '#14171a', carte: '#1d2125', bord: '#2c3238', texte: '#ecebe6', discret: '#9c9a92', accent: '#6fbf9a', alerte: '#e0a070' },
};
let sortie = '# Contraste des palettes\n\nRapport de contraste WCAG 2 (4,5 : texte normal ; 3 : grand texte et éléments graphiques). Fichier généré par `node scripts/controle-contraste.mjs --ecrire`.\n\n';
let echecs = 0;
const jeux = [{ id: 'defaut-clair', nom: 'Classique (clair)', c: defauts.clair }, { id: 'defaut-sombre', nom: 'Classique (sombre)', c: defauts.sombre }, ...PALETTES.filter((p) => p.couleurs).map((p) => ({ id: p.id, nom: p.nom, c: p.couleurs, sombre: p.sombre }))];
sortie += '## Interface\n\n| Palette | Texte sur fond | Texte discret sur fond | Texte discret sur carte | Fond sur accent (bouton actif) | Accent sur fond (lien) |\n|---|---|---|---|---|---|\n';
const paires = (c) => [rapport(c.texte, c.fond), rapport(c.discret, c.fond), rapport(c.discret, c.carte), rapport(c.fond, c.accent), rapport(c.accent, c.fond)];
for (const j of jeux) {
  const r = paires(j.c);
  const bad = r.filter((v) => v < 4.5).length; echecs += bad;
  sortie += `| ${j.nom} | ${r.map((v) => `${v.toFixed(1)}${v < 4.5 ? ' ⚠' : ''}`).join(' | ')} |\n`;
}
const t = JSON.parse(await readFile(join(racine, 'public', 'data', 'tajwid.json'), 'utf8'));
const regles = JSON.parse(await readFile(join(racine, 'public', 'data', 'regles-tajwid.json'), 'utf8'));
const pal = t.variantes[0].palettes;
sortie += '\n## Couleurs du tajwid sur le papier de chaque palette\n\nLa couleur d\'une règle vient de la police (clair : palette 0, sombre : palette 1) et ne change jamais. Seuil signalé : 3 (le texte du mushaf est très grand).\n\n';
sortie += `| Famille | ${jeux.map((j) => j.nom).join(' | ')} |\n|---|${jeux.map(() => '---').join('|')}|\n`;
const faibles = [];
for (const [fam, idx] of Object.entries(regles.familles)) {
  const cells = jeux.map((j) => {
    const sombre = j.id === 'defaut-sombre' || j.sombre; const col = pal[sombre ? 1 : 0][idx[0]];
    const r = rapport(col, j.c.fond); if (r < 3) faibles.push(`${fam} sur ${j.nom} (${r.toFixed(1)})`);
    return `${r.toFixed(1)}${r < 3 ? ' ⚠' : ''}`;
  });
  sortie += `| ${fam} (${pal[0][idx[0]]}) | ${cells.join(' | ')} |\n`;
}
sortie += faibles.length ? `\n**À montrer à patrick avant de choisir** : ${faibles.join(' ; ')}.\n` : '\nToutes les familles de règles atteignent 3 sur tous les fonds.\n';
console.log(sortie);
if (process.argv.includes('--ecrire')) await writeFile(join(racine, 'docs', 'refonte', 'contraste-palettes.md'), sortie);
process.exit(echecs ? 1 : 0);
