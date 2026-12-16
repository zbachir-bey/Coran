// Tafsir (Mokhtasar) : lu dans data-brut/quranenc/ (fichiers de QuranEnc, empreintes vérifiées),
// réécrit sous forme {"sourate:verset": texte} SANS toucher au texte. Arrêt si un verset manque ou est vide.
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

  console.log(`Tafsir : Mokhtasar ${mok.size} versets.`);
}
