#!/usr/bin/env node
// Tests des annotations (src/lib/annotations.js) : surligneur droit, simplification, gomme, fusion sans perte, données mal formées.
import assert from 'node:assert/strict';
import { droit, simplifier, fabriquerTrait, touche, chemin, assainirAnnotations, fusionnerAnnotations, passagesSurlignes, aDesTraitsEnMarge, reconnaitreForme, annotationsVides, cloner, compterTraits } from '../src/lib/annotations.js';

// Surligneur : toujours un segment droit ; presque horizontal => horizontal.
assert.deepEqual(droit([0.1, 0.5, 0.3, 0.52, 0.6, 0.53]), [0.1, 0.5, 0.6, 0.5]);
assert.deepEqual(droit([0.1, 0.5, 0.6, 0.9]), [0.1, 0.5, 0.6, 0.9]);
assert.deepEqual(droit([0.5, 0.1, 0.51, 0.4, 0.5, 0.8]), [0.5, 0.1, 0.5, 0.8]);
const s = fabriquerTrait({ outil: 'surligneur', couleur: '#ffd60a', niveau: 1, points: [0.1, 0.5, 0.2, 0.52, 0.6, 0.5], versets: ['2:5'] });
assert.equal(s.p.length, 4); assert.deepEqual(s.vs, ['2:5']); assert.equal(s.e, 0.04);
assert.equal(chemin(s), 'M0.1 0.5L0.6 0.5');

// Stylo : une ligne droite de 100 points est simplifiée à 2 points ; une courbe garde sa forme.
const droite = []; for (let i = 0; i <= 100; i++) droite.push(i / 100, 0.3);
assert.equal(simplifier(droite).length, 4);
const arc = []; for (let i = 0; i <= 100; i++) arc.push(i / 100, Math.sin(i / 100 * Math.PI) * 0.2);
assert.ok(simplifier(arc).length > 10 && simplifier(arc).length < arc.length);
assert.throws(() => fabriquerTrait({ outil: 'gomme', couleur: '#ffffff', niveau: 0, points: [0, 0] }));

// Gomme : touche un trait seulement s'il est proche.
const t = fabriquerTrait({ outil: 'stylo', couleur: '#ff3b30', niveau: 1, points: [0.1, 0.1, 0.5, 0.1] });
assert.ok(touche(t, 0.3, 0.11, 0.01)); assert.ok(!touche(t, 0.3, 0.2, 0.01));
const point = fabriquerTrait({ outil: 'feutre', couleur: '#ff3b30', niveau: 1, points: [0.4, 0.4] });
assert.ok(touche(point, 0.405, 0.4, 0.01)); assert.ok(chemin(point).startsWith('M0.4 0.4L'));

// Fusion : union, aucun trait perdu, trait effacé d'un côté effacé partout, idempotente et commutative.
const A = annotationsVides(), B = annotationsVides();
const t2 = fabriquerTrait({ outil: 'feutre', couleur: '#0a84ff', niveau: 0, points: [0.2, 0.2, 0.3, 0.3] });
A.pages['5'] = [t, t2]; B.pages['5'] = [t]; B.pages['6'] = [s];
let F = fusionnerAnnotations(A, B);
assert.equal(compterTraits(F), 3);
assert.deepEqual(fusionnerAnnotations(B, A), F);
assert.deepEqual(fusionnerAnnotations(F, F), F);
B.supprimes[t2.id] = 5; // effacé sur l'autre appareil
F = fusionnerAnnotations(A, B);
assert.deepEqual(F.pages['5'].map((x) => x.id), [t.id]);
assert.deepEqual(fusionnerAnnotations(fusionnerAnnotations(A, B), A), F); // un appareil en retard ne ressuscite pas le trait
const c = cloner(t2); assert.notEqual(c.id, t2.id);

// Données mal formées ignorées.
const sale = assainirAnnotations({ pages: { '5': [{ id: 'x', o: 'stylo', c: 'rouge', e: 0.01, p: [0, 0], d: 1 }, { id: 'y', o: 'stylo', c: '#ff0000', e: 0.01, p: [0, 0, 1], d: 1 }, { id: 'z', o: 'stylo', c: '#ff0000', e: 0.01, p: [0, 0, 99, 1], d: 1 }, t], '700': [t], 'a': [t] }, supprimes: { q: 'non' } });
assert.deepEqual(Object.keys(sale.pages), ['5']); assert.equal(sale.pages['5'].length, 1); assert.deepEqual(sale.supprimes, {});
assert.deepEqual(assainirAnnotations(null), annotationsVides()); assert.deepEqual(assainirAnnotations('x'), annotationsVides());

// Liste des passages surlignés : références seulement, triées.
const h1 = fabriquerTrait({ outil: 'surligneur', couleur: '#ffd60a', niveau: 1, points: [0, 0.1, 1, 0.1], versets: ['2:10', '2:9'] });
const h2 = fabriquerTrait({ outil: 'surligneur', couleur: '#ffd60a', niveau: 1, points: [0, 0.1, 1, 0.1], versets: ['1:2'] });
const L = passagesSurlignes({ pages: { '9': [h1, t], '3': [h2] }, supprimes: {} });
assert.deepEqual(L.map((x) => [x.page, x.versets]), [[3, ['1:2']], [9, ['2:9', '2:10']]]);

assert.ok(aDesTraitsEnMarge([fabriquerTrait({ outil: 'stylo', couleur: '#ff3b30', niveau: 1, points: [-0.1, 0.1, -0.05, 0.2] })]));
assert.ok(!aDesTraitsEnMarge([t]));
// Forme nette : cercle approximatif => ellipse ; trait approximatif => droite ; point ou tracé trop court => rien.
const rond = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * 2 * Math.PI * 0.97; rond.push(0.5 + 0.1 * Math.cos(a) + (i % 3) * 0.002, 0.5 + 0.1 * Math.sin(a)); }
const f1 = reconnaitreForme(rond); assert.equal(f1.type, 'ellipse'); assert.equal(f1.points.length, 98);
assert.ok(Math.abs(f1.points[0] - f1.points[96]) < 1e-9 && Math.abs(f1.points[1] - f1.points[97]) < 1e-9);
const ovale = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * 2 * Math.PI; ovale.push(0.5 + 0.2 * Math.cos(a), 0.5 + 0.05 * Math.sin(a)); }
assert.equal(reconnaitreForme(ovale).type, 'ellipse');
const trait = []; for (let i = 0; i <= 20; i++) trait.push(0.1 + i * 0.02, 0.3 + (i % 2) * 0.004);
const f2 = reconnaitreForme(trait); assert.equal(f2.type, 'ligne'); assert.equal(f2.points.length, 4); assert.equal(f2.points[1], f2.points[3]);
assert.equal(reconnaitreForme([0.1, 0.1, 0.1, 0.1, 0.1, 0.1]), null); assert.equal(reconnaitreForme([0.1, 0.1, 0.2, 0.2]), null);
console.log('annotations : tous les tests passent');
