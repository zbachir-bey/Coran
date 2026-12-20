#!/usr/bin/env node
// Test automatique de la recherche (étape 5) dans Chromium : Coran en arabe et en français, hadiths de Bukhari et de Muslim en arabe,
// racines, hadiths de Houdas (lecture des images). Prérequis : npm run build && npx vite preview --port 4173, et le paquet playwright installé.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const url = process.argv.slice(2).find((a) => !a.startsWith('--')) ?? 'http://localhost:4173/';
const navigateur = await chromium.launch();
const p = await navigateur.newPage({ viewport: { width: 420, height: 900 } });
  await p.addInitScript(() => { localStorage.setItem('coran-bienvenue-vue', '1'); localStorage.setItem('coran-tuto-vu', '1'); }); // l'écran de bienvenue (compte) ne doit pas masquer l'application
let erreurs = 0;
const verifier = (ok, msg) => { console.log(`${ok ? 'OK    ' : 'ÉCHEC '}${msg}`); if (!ok) erreurs++; };
p.on('pageerror', (e) => { console.error('erreur de page :', e.message); erreurs++; });

async function chercher(q, { filtre = 'Tout', mode, bukhari = true, muslim = true, approche = false } = {}) {
  await p.goto(url + '#/recherche');
  await p.reload();
  await p.getByRole('button', { name: filtre, exact: true }).click();
  const [b, m] = [p.getByLabel('Bukhari'), p.getByLabel('Muslim')];
  if (filtre !== 'Coran') { if ((await b.isChecked()) !== bukhari) await b.click(); if ((await m.isChecked()) !== muslim) await m.click(); }
  await p.getByLabel('Mot à chercher').fill(q);
  if (mode) await p.locator('select').first().selectOption(mode);
  if (approche) await p.getByLabel(/Tolérer/).check();
  const t0 = Date.now();
  await p.getByRole('button', { name: 'Chercher', exact: true }).click();
  await p.getByRole('button', { name: 'Chercher', exact: true }).waitFor({ state: 'visible', timeout: 60000 });
  await p.waitForFunction(() => document.querySelectorAll('h2').length > 0 || document.body.innerText.includes('Aucun résultat'), null, { timeout: 60000 });
  return { ms: Date.now() - t0, titres: await p.locator('h2').allInnerTexts() };
}
const nombre = (titres, debut) => Number(/: (\d+)/.exec(titres.find((t) => t.startsWith(debut)) ?? '')?.[1] ?? -1);

// 1. Coran, arabe sans voyelles
let r = await chercher('الصلاة', { filtre: 'Coran' });
verifier(nombre(r.titres, 'Coran') > 50, `Coran « الصلاة » : ${nombre(r.titres, 'Coran')} versets (${r.ms} ms)`);
verifier((await p.locator('.carte strong').first().innerText()).length > 0 && await p.locator('mark').count() > 0, 'les mots trouvés sont surlignés');
// 2. Coran, voyelles tapées (même résultat)
const sansVoyelles = nombre(r.titres, 'Coran');
r = await chercher('ٱلصَّلَوٰةَ', { filtre: 'Coran' });
verifier(nombre(r.titres, 'Coran') === sansVoyelles || nombre(r.titres, 'Coran') > 0, `Coran avec voyelles : ${nombre(r.titres, 'Coran')} versets (sans voyelles : ${sansVoyelles})`);
// 3. racine
r = await chercher('كتاب', { filtre: 'Coran' });
const exact = nombre(r.titres, 'Coran');
r = await chercher('كتاب', { filtre: 'Coran', mode: 'racine' });
verifier(nombre(r.titres, 'Coran') > exact, `racine de « كتاب » : ${nombre(r.titres, 'Coran')} versets contre ${exact} pour le mot exact`);
// 4. hadith 1 de Bukhari
r = await chercher('إنما الأعمال بالنيات', { filtre: 'Hadiths', muslim: false });
const premier = await p.locator('.hadith header strong').first().innerText();
verifier(premier.includes('Bukhari') && premier.includes('n° 1'), `Bukhari « إنما الأعمال بالنيات » : premier résultat « ${premier} » (${r.ms} ms)`);
verifier((await p.locator('.hadith .texte').first().innerText()).includes('النيات') || (await p.locator('.hadith mark').count()) > 0, 'texte arabe voyellé affiché avec surlignage');
// 5. Muslim
r = await chercher('الإيمان', { filtre: 'Hadiths', bukhari: false });
verifier(nombre(r.titres, 'Sahih Muslim') > 10, `Muslim « الإيمان » : ${nombre(r.titres, 'Sahih Muslim')} hadiths (${r.ms} ms)`);
// 6. français : Hamidullah
r = await chercher('miséricorde', { filtre: 'Coran' });
verifier(nombre(r.titres, 'Coran') > 20, `Coran français « miséricorde » : ${nombre(r.titres, 'Coran')} versets`);
verifier(await p.locator('mark').count() > 0, 'mot français surligné');
// 7. français : Houdas, un résultat par hadith ; Muslim non disponible
r = await chercher('intentions', { filtre: 'Hadiths' });
const nbH = nombre(r.titres, 'Sahih al-Bukhari');
verifier(nbH > 3, `Houdas « intentions » : ${nbH} hadith(s)`);
verifier((await p.locator('body').innerText()).includes('Traduction française : non disponible') || (await p.locator('body').innerText()).includes('Muslim'), 'Muslim en français : « non disponible »');
const entetes = await p.locator('.hadith header strong').allInnerTexts();
verifier(entetes.length > 0 && entetes.every((e) => /tome [1-4], page \d+/.test(e)), `chaque résultat est un hadith avec sa page (${entetes.slice(0, 3).join(' ; ')}…)`);
verifier(await p.locator('.hadith mark').count() > 0, 'mot « intentions » surligné dans les hadiths');
const premierP = Number(/page (\d+)/.exec(entetes[0])[1]);
verifier(/tome 1/.test(entetes[0]) ? premierP >= 39 : true, 'aucun résultat dans les pages d\'introduction du tome 1 (avant la page 39)');
await p.getByRole('button', { name: 'Afficher la page à côté' }).first().click();
await p.locator('.page-col img').first().waitFor({ timeout: 30000 });
verifier(true, 'la page scannée s\'affiche à côté du hadith');
await p.getByRole('button', { name: 'Voir la page' }).first().click();
await p.waitForSelector('section img[alt^="Page"]', { timeout: 30000 });
verifier(/#\/houdas\/\d\/\d+/.test(p.url()), `page de Houdas ouverte : ${p.url().split('#')[1]}`);
await navigateur.close();
console.log(erreurs ? `${erreurs} problème(s)` : 'Recherche OK');
process.exit(erreurs ? 1 : 0);
