#!/usr/bin/env node
// Fabrique l'icône de l'application : public/icone.svg et les PNG (192, 512, 512 « maskable », 180 pour l'iPhone).
// Un carré arrondi violet nuit avec un livre en verre translucide (couleur : constante FOND ci-dessous).
// Prérequis : le paquet playwright installé. Usage : node scripts/preparer-icone-app.mjs
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const pub = join(dirname(fileURLToPath(import.meta.url)), '..', 'public');
const FOND = ['#8f74ff', '#3a2a8f'];   // haut, bas

function rpoly(pts, r) {   // polygone aux coins arrondis
  const n = pts.length; let d = '';
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i + n - 1) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    const u = (a, b) => { const dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy); return [dx / l, dy / l, l]; };
    const v1 = u(p0, p1), v2 = u(p2, p1), rr = Math.min(r, v1[2] / 2.2, v2[2] / 2.2);
    const a = [p1[0] + v1[0] * rr, p1[1] + v1[1] * rr], b = [p1[0] + v2[0] * rr, p1[1] + v2[1] * rr];
    d += `${i ? 'L' : 'M'}${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${p1[0]} ${p1[1]} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
  }
  return d + 'Z';
}
// variante : 'rond' (coins arrondis, transparents) ou 'plein' (pleine page, sans coins : l'iPhone et Android arrondissent eux-mêmes)
function icone(variante) {
  const plein = variante === 'plein';
  const P = (pts, r, f, fo, so, sw) => `<path d="${rpoly(pts, r)}" fill="${f}" fill-opacity="${fo}" stroke="#fff" stroke-opacity="${so}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  const livre = [
    P([[62, 56], [98, 80], [98, 92], [50, 64]], 5, '#fff', .14, .35, 2),
    P([[138, 56], [102, 80], [102, 92], [150, 64]], 5, '#fff', .14, .35, 2),
    P([[50, 66], [98, 92], [98, 104], [38, 76]], 6, '#fff', .2, .45, 2),
    P([[150, 66], [102, 92], [102, 104], [162, 76]], 6, '#fff', .2, .45, 2),
    P([[38, 80], [100, 112], [100, 160], [38, 128]], 14, 'url(#v)', 1, .75, 2.5),
    P([[162, 80], [100, 112], [100, 160], [162, 128]], 14, 'url(#v)', 1, .75, 2.5),
  ].join('');
  const fond = plein
    ? `<rect width="200" height="200" fill="url(#f)"/><rect width="200" height="200" fill="url(#l)"/>`
    : `<rect x="6" y="6" width="188" height="188" rx="66" fill="url(#f)"/><rect x="6" y="6" width="188" height="188" rx="66" fill="url(#l)"/><rect x="7" y="7" width="186" height="186" rx="65" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>`;
  const glyphe = plein ? `<g transform="translate(100 100) scale(.78) translate(-100 -100)">${livre}</g>` : livre;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${FOND[0]}"/><stop offset="1" stop-color="${FOND[1]}"/></linearGradient>
<linearGradient id="v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/></linearGradient>
<radialGradient id="l" cx=".3" cy=".1" r=".9"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>${fond}${glyphe}</svg>`;
}
await writeFile(join(pub, 'icone.svg'), icone('rond') + '\n');
const nav = await chromium.launch();
const cibles = [['icone-192.png', 192, 'rond'], ['icone-512.png', 512, 'rond'], ['icone-maskable-512.png', 512, 'plein'], ['apple-touch-icon.png', 180, 'plein']];
for (const [nom, t, v] of cibles) {
  const p = await nav.newPage({ viewport: { width: t, height: t }, deviceScaleFactor: 1 });
  await p.setContent(`<html><body style="margin:0;background:transparent">${icone(v).replace('<svg ', `<svg width="${t}" height="${t}" `)}</body></html>`);
  await p.screenshot({ path: join(pub, nom), omitBackground: true });
  await p.close();
  console.log('écrit', nom);
}
await nav.close();
