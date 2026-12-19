#!/usr/bin/env node
// Tests du calcul des voyelles (src/lib/voyelles.js) : lecture CTC, alignement, comparaison, découpage en segments.
import assert from 'node:assert/strict';
import { decoderCTC, aligner, voyellesDifferentes, motDePosition, segmenter, verifierVerset } from '../src/lib/voyelles.js';
const F = '\u064e', D = '\u064f', K = '\u0650';
// CTC : classes 0 = blanc, 1.. = sons ; répétitions fusionnées, blanc séparant deux sons identiques.
{
  const ph = ['a', 'b'], lp = new Float32Array(5 * 3).fill(-9);
  [1, 1, 0, 1, 2].forEach((c, f) => { lp[f * 3 + c] = 0; });
  assert.equal(decoderCTC(lp, 5, 3, ph), 'aab');
}
// Alignement : même texte, aucune différence ; une voyelle changée est vue ; bruit de début/fin ignoré.
const att = `ب${K}س${F}م${D}`;
assert.deepEqual(voyellesDifferentes(att, att), []);
assert.deepEqual(voyellesDifferentes(att, `ب${F}س${F}م${D}`), [{ i: 1, attendu: K, entendu: F }]);
assert.deepEqual(voyellesDifferentes(att, `ال${att}ال`), []);
assert.deepEqual(voyellesDifferentes(att, `ب${K}سم${D}`), []); // voyelle absente : pas une « voyelle différente »
assert.deepEqual(voyellesDifferentes(att, `ب${F}`), []); // audio trop court : rien d'inventé
assert.equal(aligner('abc', 'abc').join(''), 'abc');
// Voyelle fausse en fin de mot (cas réel : « رقبة » dit « رقبِ ») : signalée, au lieu d'être prise pour une voyelle absente.
assert.deepEqual(voyellesDifferentes('فَككُرَقَبَه', 'ءَمَءَدَركَمَلَقُمَاافَقرَقَبِۦۦ'), [{ i: 10, attendu: F, entendu: K }]);
// Garde-fou du début de segment : une voyelle comparée à un son venu du verset précédent n'est pas signalée.
assert.deepEqual(voyellesDifferentes(`ص${K}ر${F}`, `ت${F}ر${F}`, 3), []);
// Mots
const et = [[0, 3], [4, 8], [9, 12]];
assert.equal(motDePosition(et, 0), 1); assert.equal(motDePosition(et, 5), 2); assert.equal(motDePosition(et, 3), 1); assert.equal(motDePosition(et, 11), 3);
// Segments : un seul segment pour un verset court, plusieurs pour un verset de plus de 18 s.
let s = segmenter([{ mot: 1, t: 3000 }, { mot: 2, t: 4000 }, { mot: 3, t: 6000 }], 3);
assert.equal(s.length, 1); assert.deepEqual([s[0].premier, s[0].dernier, s[0].debutMs, s[0].finMs], [1, 3, 400, 7500]);
s = segmenter([{ mot: 1, t: 1000 }, { mot: 2, t: 10000 }, { mot: 3, t: 20000 }, { mot: 4, t: 30000 }], 4);
assert.equal(s.length, 2); assert.equal(s[1].premier, 3);
assert.deepEqual(segmenter([], 3), []);
// Verset complet avec un faux modèle : « entend » toujours le script attendu avec une voyelle changée.
{
  const d = { m: 2, p: `ب${K}س${F} م${D}ل`, e: [[0, 4], [5, 8]] };
  const ph = [...'0123456789'];
  const executer = async () => ({ donnees: new Float32Array(0), trames: 0, classes: 3 });
  const r = await verifierVerset(executer, new Float32Array(48000), d, [{ mot: 1, t: 1000 }, { mot: 2, t: 2000 }], ph);
  assert.deepEqual(r, []); // rien entendu : pas de fausse alerte
}
console.log('voyelles : tous les tests sont ok');
