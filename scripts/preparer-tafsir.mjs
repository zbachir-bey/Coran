// Tafsir (Mokhtasar) et traduction Noor avec notes : lus dans data-brut/quranenc/ (fichiers de QuranEnc, empreintes vérifiées),
// réécrits sous forme {"sourate:verset": ...} SANS toucher au texte. Seule la liste de notes est découpée en notes numérotées
// (les marqueurs [n] sont ceux du texte de QuranEnc). Arrêt si un verset manque, est vide, ou si marqueurs et notes ne se correspondent pas.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

async function lire(brut, dossier, chapitres, echec) {
  const table = new Map();
  for (const c of chapitres) {
    const d = JSON.parse(await readFile(join(brut, 'quranenc', dossier, `${c.id}.json`), 'utf8'));
    if (d.result.length !== c.verses_count) echec(`${dossier} sourate ${c.id} : ${d.result.length} versets au lieu de ${c.verses_count}`);
    d.result.forEach((r, i) => {
      if (Number(r.sura) !== c.id || Number(r.aya) !== i + 1) echec(`${dossier} : verset hors ordre (${r.sura}:${r.aya})`);
      if (typeof r.translation !== 'string' || !r.translation.trim()) echec(`${dossier} ${r.sura}:${r.aya} : texte vide`);
      table.set(`${r.sura}:${r.aya}`, r);
    });
  }
  if (table.size !== 6236) echec(`${dossier} : ${table.size} versets au lieu de 6236`);
  return table;
}

export async function preparerTafsir({ brut, chapitres, ecrireJson, echec }) {
  const mok = await lire(brut, 'mokhtasar', chapitres, echec);
  await ecrireJson('tafsir/mokhtasar.json', Object.fromEntries([...mok].map(([k, r]) => [k, r.translation])));

  const noor = await lire(brut, 'montada', chapitres, echec);
  const sortie = {};
  let avecNotes = 0;
  for (const [k, r] of noor) {
    const marqueurs = [...r.translation.matchAll(/\[(\d+)\]/g)].map((m) => m[1]);
    const o = { t: r.translation };
    if (r.footnotes) {
      const morceaux = r.footnotes.split(/(?:^|\n)(?=\[\d+\] )/).filter((x) => x.trim());
      const notes = morceaux.map((x) => { const m = /^\[(\d+)\] ([\s\S]*)$/.exec(x); if (!m) echec(`Noor ${k} : note illisible`); return { k: m[1], t: m[2].replace(/\n+$/, '') }; });
      if (notes.map((n) => n.k).join() !== marqueurs.join()) echec(`Noor ${k} : marqueurs [${marqueurs}] et notes [${notes.map((n) => n.k)}] différents`);
      o.n = notes;
      avecNotes++;
    } else if (marqueurs.length) echec(`Noor ${k} : marqueurs sans notes`);
    sortie[k] = o;
  }
  await ecrireJson('tafsir/noor.json', sortie);
  console.log(`Tafsir : Mokhtasar ${mok.size} versets ; Noor ${noor.size} versets dont ${avecNotes} avec notes.`);
}
