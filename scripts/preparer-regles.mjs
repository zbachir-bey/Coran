// Règles de tajwid : transcription des captures d'écran de l'application Mawaqit (sources/locales/regles-tajwid-mawaqit.json).
// Le texte est repris tel quel. Ce script vérifie seulement que chaque exemple (sourate:verset:mot) existe dans les pages importées,
// retrouve sa page, et note si la couleur de la police du mot correspond à la couleur annoncée pour la règle (information de contrôle).
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Numéros de couleur de la police QCF V4 par famille de couleur (voir tajwid.json). Le noir n'a pas de couleur dans la police.
export const FAMILLES = { gris: [1, 2, 15], 'rouge-fonce': [3], rouge: [9], orange: [4], or: [5], vert: [6], 'bleu-fonce': [7], 'bleu-clair': [8] };

export async function preparerRegles({ racine, sortie, ecrireJson, echec }) {
  const src = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'regles-tajwid-mawaqit.json'), 'utf8'));
  const mots = new Map();
  for (let p = 1; p <= 604; p++) {
    const d = JSON.parse(await readFile(join(sortie, 'pages-v4', `${p}.json`), 'utf8'));
    for (const l of d.lignes) for (const m of l.mots) {
      const g = d.g[[...m.c].map((c) => c.codePointAt(0).toString(16)).join('-')];
      mots.set(`${m.v}:${m.i}`, { page: p, u: m.u, t: m.t, f: new Set((g?.l ?? []).map((x) => x[0])) });
    }
  }
  const ids = new Set();
  let nbEx = 0, desaccords = 0;
  const regles = src.regles.map((r) => {
    if (ids.has(r.id)) echec(`règle en double : ${r.id}`);
    ids.add(r.id);
    for (const c of r.couleurs) if (c !== 'noir' && !FAMILLES[c]) echec(`couleur inconnue : ${c}`);
    const attendues = r.couleurs.flatMap((c) => FAMILLES[c] ?? []);
    const exemples = r.exemples.map((cle) => {
      const w = mots.get(cle);
      if (!w) echec(`exemple « ${cle} » (${r.nom}) : mot introuvable`);
      nbEx++;
      const accord = attendues.length ? [...w.f].some((c) => attendues.includes(c)) : null;
      if (accord === false) desaccords++;
      return { cle, page: w.page, accord };
    });
    return { id: r.id, nom: r.nom, couleurs: r.couleurs, desc: r.desc, ...(r.tronque ? { tronque: true } : {}), ...(r.icone ? { icone: r.icone } : {}), exemples };
  });
  await ecrireJson('regles-tajwid.json', { source: src.source, familles: FAMILLES, regles });
  console.log(`Règles de tajwid : ${regles.length} règles, ${nbEx} exemples retrouvés, ${desaccords} exemples dont la couleur de la police diffère de celle annoncée.`);
}
