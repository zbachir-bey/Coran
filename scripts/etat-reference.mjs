#!/usr/bin/env node
// État de référence du texte affiché, pour comparer l'application avant et après chaque phase de la refonte du design.
//   node scripts/etat-reference.mjs --ecrire     écrit docs/refonte/etat-reference.json (à faire AVANT de toucher au design)
//   node scripts/etat-reference.mjs --comparer   recalcule et liste tout ce qui a changé
// Pour chaque cas, on garde l'empreinte SHA-256 du texte affiché dans la zone de lecture : le design peut changer,
// pas le texte (arabe, traduction, règles, notes). Les pages d'information (Réglages, Sources…) sont gardées en clair.
// Prérequis : npm run build && npx vite preview --port 4173, et le paquet playwright installé.
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const args = process.argv.slice(2);
const url = args.find((a) => !a.startsWith('--')) ?? 'http://localhost:4173/';
const fichier = join(dirname(fileURLToPath(import.meta.url)), '..', 'docs', 'refonte', 'etat-reference.json');
const sha = (t) => createHash('sha256').update(t).digest('hex').slice(0, 16);

const pagesEchantillon = [1, 2, 3, 4, 18, 50, 65, 94, 100, 187, 188, 200, 296, 300, 400, 500, 559, 600, 603, 604];
const tous = Array.from({ length: 604 }, (_, i) => i + 1);
const dixiemes = tous.filter((n) => n % 10 === 0).concat([1, 2, 3, 18, 65, 94, 296, 559, 604]);
const cas = [
  { id: 'mushaf-lecture', affichage: 'mushaf', mode: 'lecture', pages: tous },
  { id: 'mushaf-tajwid', affichage: 'mushaf', mode: 'tajwid', pages: dixiemes },
  { id: 'mushaf-vocabulaire', affichage: 'mushaf', mode: 'vocabulaire', pages: pagesEchantillon },
  { id: 'verset-lecture', affichage: 'verset', mode: 'lecture', pages: pagesEchantillon },
  { id: 'livre-lecture', affichage: 'livre', mode: 'lecture', pages: [1, 2, 3, 187, 188, 189, 200] },
  { id: 'defilement-lecture', affichage: 'defilement', mode: 'lecture', pages: [1, 2, 3, 187, 188, 189, 200] },
];
const routes = ['/reglages', '/sources', '/regles', '/mots', '/recherche', '/marques'];

const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 420, height: 900 } });
const p = await ctx.newPage();
  await p.addInitScript(() => { localStorage.setItem('coran-bienvenue-vue', '1'); localStorage.setItem('coran-tuto-vu', '1'); }); // l'écran de bienvenue (compte) ne doit pas masquer l'application
const erreurs = [];
p.on('pageerror', (e) => erreurs.push(e.message));
await p.goto(url);
await p.waitForFunction(() => document.querySelector('nav'));

const reglages = (affichage, mode) => p.evaluate(([a, m]) => new Promise((ok, ko) => {
  const rq = indexedDB.open('coran', 1);
  rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
  rq.onsuccess = () => { const tx = rq.result.transaction('kv', 'readwrite'); tx.objectStore('kv').put({ theme: 'clair', affichage: a, mode: m }, 'reglages'); tx.oncomplete = () => ok(); tx.onerror = () => ko(tx.error); };
}), [affichage, mode]);
// attend que le texte de la zone donnée cesse de changer
async function texteStable(selecteur) {
  let dernier = null, fois = 0;
  for (let i = 0; i < 120; i++) {
    const t = await p.evaluate((s) => { if (document.querySelectorAll('.feuillet').length > 1) return ''; /* glissement entre deux pages en cours */ const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, ' ').trim() + ' ' + [...e.querySelectorAll('img')].map((i) => i.alt + ':' + i.naturalWidth + 'x' + i.naturalHeight).join(' ') : ''; }, selecteur);
    if (t && t === dernier) { if (++fois >= 2) return t; } else { fois = 0; dernier = t; }
    await p.waitForTimeout(120);
  }
  return dernier ?? '';
}

const resultat = { version: 1, url: 'dépend du lancement', cas: {}, routes: {} };
for (const c of cas) {
  await reglages(c.affichage, c.mode);
  await p.goto(url); await p.evaluate(() => { location.hash = '#/'; }); await p.reload();
  await p.waitForFunction(() => document.querySelector('.corps'));
  const h = {};
  for (const n of c.pages) {
    await p.evaluate((n) => { location.hash = `#/page/${n}`; }, n);
    await p.waitForTimeout(60);
    await p.evaluate(() => document.fonts.ready);
    const t = await texteStable('.corps');
    h[n] = sha(t);
  }
  resultat.cas[c.id] = h;
  console.log(`cas ${c.id} : ${c.pages.length} pages`);
}
await reglages('mushaf', 'lecture');
await p.goto(url); await p.reload();
for (const r of routes) {
  await p.evaluate((r) => { location.hash = `#${r}`; }, r);
  const t = await texteStable('main');
  resultat.routes[r] = t;
}
await nav.close();

if (args.includes('--ecrire')) {
  await mkdir(dirname(fichier), { recursive: true });
  await writeFile(fichier, JSON.stringify(resultat, null, 1) + '\n');
  console.log('écrit :', fichier);
  process.exit(erreurs.length ? 1 : 0);
}
const ref = JSON.parse(await readFile(fichier, 'utf8'));
let diff = 0;
for (const [id, h] of Object.entries(ref.cas)) for (const [n, v] of Object.entries(h)) {
  if (resultat.cas[id]?.[n] !== v) { diff++; if (diff <= 40) console.log(`DIFFÉRENT : ${id} page ${n}`); }
}
for (const [r, t] of Object.entries(ref.routes)) {
  if (resultat.routes[r] !== t) {
    diff++;
    const a = t.split(/(?<=[.!?:])\s/), b = (resultat.routes[r] ?? '').split(/(?<=[.!?:])\s/);
    const retire = a.filter((x) => !b.includes(x)).slice(0, 6), ajoute = b.filter((x) => !a.includes(x)).slice(0, 6);
    console.log(`DIFFÉRENT : route ${r}\n  retiré : ${JSON.stringify(retire)}\n  ajouté : ${JSON.stringify(ajoute)}`);
  }
}
if (erreurs.length) console.log('erreurs de page :', erreurs.slice(0, 5));
console.log(diff ? `${diff} différence(s)` : 'Aucune différence : le texte affiché est identique à la référence.');
process.exit(diff || erreurs.length ? 1 : 0);
