#!/usr/bin/env node
// Compare notre spectrogramme log-mel (src/lib/logmel.js) à celui de la version Python de référence (faster-whisper),
// sur un signal synthétique d'une seconde. Référence : scripts/fixtures/logmel-reference.json (arrondie à 4 décimales).
import { readFile } from 'node:fs/promises';
import { logMel } from '../src/lib/logmel.js';
const ref = JSON.parse(await readFile(new URL('./fixtures/logmel-reference.json', import.meta.url), 'utf8'));
const n = 16000, x = new Float32Array(n);
for (let i = 0; i < n; i++) { const t = i / 16000; x[i] = 0.3 * Math.sin(2 * Math.PI * (200 + 300 * t) * t) + 0.2 * Math.sin(2 * Math.PI * 1500 * t) * Math.abs(Math.sin(2 * Math.PI * 3 * t)) + 0.05 * Math.sin(2 * Math.PI * 3100 * t); }
const { donnees, trames } = logMel(x);
let max = 0;
for (let m = 0; m < 80; m++) for (let t = 0; t < trames; t++) max = Math.max(max, Math.abs(donnees[m * trames + t] - ref.mel[m][t]));
console.log(`trames : ${trames} (référence ${ref.trames}) ; écart maximal : ${max.toFixed(5)}`);
if (trames !== ref.trames || max > 0.01) { console.error('ÉCHEC : le spectrogramme ne correspond pas à la référence.'); process.exit(1); }
console.log('ok');
