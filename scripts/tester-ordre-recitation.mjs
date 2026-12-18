#!/usr/bin/env node
// Test automatique du contrôle d'ordre (calcul pur, sans audio) : suites de versets correctes et fautives.
import { SuiviOrdre, motMushaf } from '../src/lib/ordre.js';
let echecs = 0;
const ok = (nom, cond) => { console.log(`${cond ? 'ok  ' : 'ÉCHEC'} ${nom}`); if (!cond) echecs++; };
const fatiha = ['1:1', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7'];
const longueurs = { '1:1': 4, '1:2': 4, '1:3': 2, '1:4': 3, '1:5': 4, '1:6': 3, '1:7': 9 };
function jouer(suite) { // suite de versets, chacun « récité » mot à mot
  const s = new SuiviOrdre(fatiha, (c) => longueurs[c]); const ecarts = [];
  for (const c of suite) for (let m = 1; m <= longueurs[c]; m++) { const e = s.observer(c, m); if (e) ecarts.push(e); }
  return ecarts;
}
ok('suite correcte : aucun écart', jouer(fatiha).length === 0);
ok('verset 3 oublié : un saut', (() => { const e = jouer(['1:1', '1:2', '1:4', '1:5', '1:6', '1:7']); return e.length === 1 && e[0].genre === 'saut' && e[0].attendu === '1:3' && e[0].entendu === '1:4'; })());
ok('versets 4 et 5 inversés : premier écart = saut vers le 5', (() => { const e = jouer(['1:1', '1:2', '1:3', '1:5', '1:4', '1:6', '1:7']); return e.length >= 1 && e[0].genre === 'saut' && e[0].attendu === '1:4' && e[0].entendu === '1:5'; })());
ok('verset repris juste après : pas un écart', jouer(['1:1', '1:2', '1:2', '1:3', '1:4', '1:5', '1:6', '1:7']).length === 0);
ok('retour en arrière signalé', jouer(['1:1', '1:2', '1:3', '1:4', '1:2']).some((e) => e.genre === 'retour'));
ok('mot isolé (un seul mot suivi) ignoré', (() => { const s = new SuiviOrdre(fatiha, (c) => longueurs[c]); return s.observer('1:5', 1) === null && s.suivant === 0; })());
ok('correspondance des mots : 8:6 mot 5 -> 4, mot 6 -> 5', motMushaf('8:6', 5) === 4 && motMushaf('8:6', 6) === 5 && motMushaf('8:6', 3) === 3);
ok('correspondance : verset ordinaire inchangé', motMushaf('2:255', 7) === 7);
process.exit(echecs ? 1 : 0);
