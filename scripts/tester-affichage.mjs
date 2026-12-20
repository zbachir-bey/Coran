#!/usr/bin/env node
// Test automatique de l'affichage : ouvre les 604 pages du mushaf dans Chromium, vérifie que la page
// s'affiche (polices vérifiées), qu'aucune ligne ne déborde, et compte les bandeaux de sourate (114 attendus).
// Option --tajwid : même contrôle en mode Tajwid (polices V4 et mise en page V4).
// Prérequis : npm run build && npx vite preview --port 4173, et le paquet playwright installé.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'http://localhost:4173/';
const tajwid = process.argv.includes('--tajwid');
const largeurs = [320, 420];
const navigateur = await chromium.launch();
let erreurs = 0;
for (const largeur of largeurs) {
  const p = await navigateur.newPage({ viewport: { width: largeur, height: 800 } });
  await p.addInitScript(() => { localStorage.setItem('coran-bienvenue-vue', '1'); localStorage.setItem('coran-tuto-vu', '1'); }); // l'écran de bienvenue (compte) ne doit pas masquer l'application
  const bandeaux = new Set();
  await p.goto(url);
  if (tajwid) { await p.goto(url + '#/page/1'); await p.getByRole('button', { name: 'Réglages de lecture' }).click(); await p.getByRole('switch', { name: /^Tajwid/ }).click(); await p.getByRole('button', { name: 'Réglages de lecture' }).click(); }
  for (let n = 1; n <= 604; n++) {
    await p.evaluate((n) => { location.hash = `#/page/${n}`; }, n);
    try { await p.waitForFunction(([n, t]) => document.querySelector(`.page[data-page="${n}"][data-mode="${t}"]`), [n, tajwid ? 'tajwid' : 'lecture'], { timeout: 15000 }); }
    catch { console.error(`page ${n} : non affichée`); erreurs++; continue; }
    await p.evaluate(() => document.fonts.ready);
    const r = await p.evaluate(() => {
      const debord = [...document.querySelectorAll('.ligne')].filter((l) => l.scrollWidth > l.clientWidth + 1).length;
      const titres = [...document.querySelectorAll('.titre .nom')].map((e) => e.textContent);
      const vides = [...document.querySelectorAll('.mot')].filter((m) => !m.textContent.trim()).length;
      return { debord, titres, vides, lignes: document.querySelectorAll('.ligne').length };
    });
    r.titres.forEach((t) => bandeaux.add(t));
    if (r.debord || r.vides) { console.error(`page ${n} (${largeur}px) : ${r.debord} ligne(s) débordent, ${r.vides} mot(s) vide(s)`); erreurs++; }
  }
  if (bandeaux.size !== 114) { console.error(`${bandeaux.size} bandeaux de sourate au lieu de 114`); erreurs++; }
  await p.close();
}
await navigateur.close();
console.log(erreurs ? `${erreurs} problème(s)` : `${tajwid ? 'Mode Tajwid : ' : ''}604 pages OK à 320 px et 420 px, 114 bandeaux de sourate`);
process.exit(erreurs ? 1 : 0);
