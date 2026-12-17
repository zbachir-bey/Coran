// Mode Tajwid : mise en page de l'édition QCF V4 (mushaf=19 de Quran Foundation) et couleurs lues dans les polices V4.
// Rien n'est inventé : les glyphes sont ceux de V2 (contrôlé), les numéros de couleur sont lus dans la police,
// et le nom d'une règle n'est donné que si la couleur de la police est EXACTEMENT celle de la légende publiée.
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import wawoff2 from 'wawoff2';
import { lireTtf } from './lib-ttf.mjs';

const THEMES = ['clair', 'sombre', 'sepia'];
// Une couleur quasi identique à celle du texte (noir en clair, blanc en sombre) n'est pas une partie colorée.
const proche = (a, b) => [1, 3, 5].every((i) => Math.abs(parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)) <= 12);
const gris = (c) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return Math.max(r, g, b) - Math.min(r, g, b) <= 8 && r > 0x60 && r < 0xd0; };

export async function preparerTajwid({ racine, brut, sortie, lireJson, ecrireJson, echec }) {
  const legende = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'legende-tajwid-qf.json'), 'utf8'));
  const texteUthmani = new Map(); // « 2:3:5 » → texte du mot (données Quran Foundation, sans modification)
  const sajdas = {};
  for (let p = 1; p <= 604; p++) {
    for (const v of (await lireJson(`pages/${p}.json`)).verses) {
      for (const m of v.words) texteUthmani.set(`${v.verse_key}:${m.position}`, m.text_uthmani);
      if (v.sajdah_number) sajdas[v.verse_key] = v.sajdah_number;
    }
  }
  let geomRef = null, lignesDifferentes = 0;
  const variantes = []; // jeux de palettes distincts rencontrés dans les polices
  const utilises = new Map(); // numéro de couleur → nombre de glyphes distincts
  for (let p = 1; p <= 604; p++) {
    // On lit la police woff2 hébergée, celle-là même qui est affichée : le woff2 est décompressé en mémoire (table par table, sans rien changer aux glyphes).
    const police = lireTtf(Buffer.from(await wawoff2.decompress(await readFile(join(brut, 'polices-v4', `p${p}.woff2`)))));
    const pal = JSON.stringify(police.palettes), geom = String(police.unitesParEm);
    geomRef ??= geom;
    if (geom !== geomRef) echec(`police V4 page ${p} : unités par em différentes de celles de la page 1`);
    let pv = variantes.findIndex((x) => x.pal === pal);
    if (pv < 0) { pv = variantes.length; variantes.push({ pal, pages: [] }); }
    variantes[pv].pages.push(p);
    const { verses } = await lireJson(`pages-v4/${p}.json`);
    const v2 = (await lireJson(`pages/${p}.json`)).verses;
    const codesV2 = new Map(v2.flatMap((v) => v.words.map((m) => [`${v.verse_key}:${m.position}`, m.code_v2])));
    const neutre = (i) => police.palettes.every((pal) => proche(pal[i], pal[0])); // couleur du texte
    const lignes = new Map(), glyphes = {}, versets = [];
    let nbMots = 0;
    for (const v of verses) {
      if (v.page_number !== p) echec(`V4 : verset ${v.verse_key} annoncé page ${v.page_number}, trouvé page ${p}`);
      versets.push({ cle: v.verse_key, juz: v.juz_number, sajda: v.sajdah_number ?? undefined });
      for (const m of v.words) {
        const cle = `${v.verse_key}:${m.position}`;
        // Les mots qui portent la marque de début de rub' ont deux glyphes ; l'espace entre eux n'est pas toujours la même (7:47:1 et 53:26:1).
        if (codesV2.get(cle)?.replace(/ /g, '') !== m.text.replace(/ /g, '')) echec(`V4 : glyphe du mot ${cle} différent de V2`);
        if (!texteUthmani.has(cle)) echec(`V4 : mot ${cle} absent des données V2`);
        if (m.v2_page !== p) echec(`V4 : mot ${cle} dans la police de la page ${m.v2_page}, attendu ${p}`);
        const cps = [...m.text];
        const gl = cps.map((ch) => police.correspondance.get(ch.codePointAt(0)));
        if (gl.some((g) => g === undefined)) echec(`V4 : glyphe du mot ${cle} absent de la police de la page ${p}`);
        if (!lignes.has(m.line_number)) lignes.set(m.line_number, []);
        lignes.get(m.line_number).push({ c: m.text, f: p, v: v.verse_key, i: m.position, t: m.char_type_name === 'end' ? 'e' : 'm', u: texteUthmani.get(cle) });
        nbMots++;
        const cleG = cps.map((ch) => ch.codePointAt(0).toString(16)).join('-');
        if (!glyphes[cleG]) {
          let dec = 0; const l = [], toutes = new Set();
          cps.forEach((ch, k) => {
            for (const c of police.couches(gl[k]) ?? []) {
              if (c.palette === 0 || (c.palette >= 10 && c.palette <= 13) || neutre(c.palette)) continue; // 0 et couleurs « texte » : non colorées ; 10 à 13 : ornement de fin de verset
              toutes.add(c.palette);
              const b = police.boite(c.glyphe);
              if (b) l.push([c.palette, b[0] + dec, b[1], b[2] + dec, b[3]]);
            }
            dec += police.chasse(gl[k]);
          });
          glyphes[cleG] = { a: dec, l };
          for (const c of toutes) utilises.set(c, (utilises.get(c) ?? 0) + 1);
        }
      }
    }
    if (nbMots !== v2.flatMap((v) => v.words).length) echec(`V4 page ${p} : nombre de mots différent de V2`);
    const lignesV2 = v2.flatMap((v) => v.words.map((m) => m.line_number)).join();
    if (lignesV2 !== verses.flatMap((v) => v.words.map((m) => m.line_number)).join()) lignesDifferentes++;
    await ecrireJson(`pages-v4/${p}.json`, {
      page: p, pv, asc: police.ascent, desc: police.descent, versets,
      lignes: [...lignes.entries()].sort((a, b) => a[0] - b[0]).map(([n, mots]) => ({ n, mots })),
      g: glyphes,
    });
    await mkdir(join(sortie, 'polices-v4'), { recursive: true });
    await copyFile(join(brut, 'polices-v4', `p${p}.woff2`), join(sortie, 'polices-v4', `p${p}.woff2`));
  }

  const unitesParEm = Number(geomRef);
  const rapport = [];
  const sortieVariantes = variantes.map((vr, k) => {
    const palettes = JSON.parse(vr.pal);
    const regles = {}, grisProche = {};
    THEMES.forEach((theme, t) => {
      regles[theme] = {}; grisProche[theme] = [];
      for (const r of legende.regles) {
        const trouves = palettes[t].map((c, i) => (c === r[theme] ? i : -1)).filter((i) => i > 0 && !(i >= 10 && i <= 13));
        if (!trouves.length) rapport.push(`jeu ${k}, ${theme} : « ${r.nom} » (${r[theme]}) ne correspond à aucune couleur de la police`);
        for (const i of trouves) regles[theme][i] = r.nom;
      }
      for (const idx of utilises.keys()) if (!regles[theme][idx] && gris(palettes[t][idx])) grisProche[theme].push(idx);
    });
    return { pages: vr.pages.length, exemples: vr.pages.slice(0, 12), palettes, regles, grisProche };
  });
  await ecrireJson('tajwid.json', {
    unitesParEm, glyphesParCouleur: Object.fromEntries([...utilises.entries()].sort((a, b) => a[0] - b[0])),
    variantes: sortieVariantes,
  });
  console.log(`V4 : 604 pages, ${lignesDifferentes} pages dont les coupures de lignes diffèrent de V2, ${variantes.length} jeux de palettes.`);
  console.log('Couleurs de la police utilisées par les mots :', [...utilises.keys()].sort((a, b) => a - b).join(' '));
  for (const l of rapport) console.log('  écart légende/police : ' + l);
  sortieVariantes.forEach((v, k) => THEMES.forEach((theme) => console.log(`  jeu ${k} (${v.pages} pages) ${theme} : ` + Object.entries(v.regles[theme]).map(([i, n]) => `${i}=${n}`).join(' ; ') + ` | gris proches non listés : ${v.grisProche[theme].join(',') || '-'}`)));

  // Symboles : bloc « annotations coraniques » d'Unicode (U+06D6 à U+06ED), sauf U+06DD (fin de verset), U+06E5 et U+06E6 (lettres).
  // Le nom est celui de l'Unicode Character Database. Aucune explication n'est ajoutée.
  const ucd = await readFile(join(brut, 'unicode', 'UnicodeData.txt'), 'utf8');
  const noms = new Map(ucd.split('\n').filter(Boolean).map((l) => { const c = l.split(';'); return [parseInt(c[0], 16), c[1]]; }));
  const vus = new Set();
  for (const t of texteUthmani.values()) for (const ch of t) vus.add(ch.codePointAt(0));
  const symboles = {};
  for (const cp of [...vus].sort((a, b) => a - b)) {
    if (cp < 0x6d6 || cp > 0x6ed || cp === 0x6dd || cp === 0x6e5 || cp === 0x6e6) continue;
    if (!noms.has(cp)) echec(`nom Unicode absent pour U+${cp.toString(16)}`);
    symboles[String.fromCodePoint(cp)] = { u: 'U+' + cp.toString(16).toUpperCase().padStart(4, '0'), nom: noms.get(cp) };
  }
  await ecrireJson('symboles.json', symboles);
  await ecrireJson('sajda.json', sajdas);
  console.log(`Symboles trouvés : ${Object.keys(symboles).length} ; versets de prosternation : ${Object.keys(sajdas).length}`);
}
