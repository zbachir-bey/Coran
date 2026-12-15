// Extraits de l'article « Tajwid » de Wikipédia (anglais) pour chaque règle de la légende, avec leur traduction automatique.
// Le texte anglais est celui de l'article (voir lib-wikitexte.mjs), repéré par son début et sa fin. La traduction française,
// établie à partir de ce texte et signalée « traduction automatique, non vérifiée », est rattachée à l'extrait par son empreinte SHA-256 :
// si le texte anglais change, la traduction ne correspond plus et la préparation s'arrête.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { texteBrut } from './lib-wikitexte.mjs';

const sha = (t) => createHash('sha256').update(t).digest('hex');

export async function preparerRegles({ racine, brut, ecrireJson, echec, manifeste }) {
  const wiki = texteBrut(await readFile(join(brut, 'wikipedia', 'tajwid-en.wiki'), 'utf8'));
  const config = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'regles-tajwid-extraits.json'), 'utf8'));
  const trad = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'regles-tajwid-fr-auto.json'), 'utf8'));
  const legende = JSON.parse(await readFile(join(racine, 'sources', 'locales', 'legende-tajwid-qf.json'), 'utf8'));
  const source = manifeste.sources.find((s) => s.id === 'wikipedia-tajwid-en');
  const fichier = manifeste.fichiers.find((f) => f.source === 'wikipedia-tajwid-en');
  const regles = {};
  const manquantes = [];
  for (const r of legende.regles) {
    const specs = config.regles[r.nom];
    if (!specs?.length) echec(`règle « ${r.nom} » : aucun extrait configuré`);
    if (!trad.noms[r.nom]) manquantes.push(`nom « ${r.nom} »`);
    regles[r.nom] = { nomFr: trad.noms[r.nom], extraits: specs.map((s) => {
      const i = wiki.indexOf(s.debut);
      if (i < 0) echec(`extrait introuvable (début) : ${s.debut}`);
      const j = wiki.indexOf(s.fin, i);
      if (j < 0) echec(`extrait introuvable (fin) : ${s.fin}`);
      let fin = j + s.fin.length;
      if (s.prolonger) { const k = wiki.indexOf('.', fin); fin = k + 1; }
      const en = wiki.slice(i, fin);
      const h = sha(en);
      const fr = trad.extraits[h];
      if (!fr) manquantes.push(`${h} : ${en}`);
      return { section: s.section, en, fr };
    }) };
  }
  if (manquantes.length) echec('traductions manquantes (ou texte anglais modifié) :\n' + manquantes.join('\n'));
  for (const h of Object.keys(trad.extraits)) {
    if (!Object.values(regles).some((r) => r.extraits.some((e) => sha(e.en) === h))) echec(`traduction orpheline (aucun extrait ne correspond) : ${h}`);
  }
  await ecrireJson('regles-tajwid.json', {
    source: { nom: 'Wikipédia (anglais), « Tajwid »', revision: 1390817288, url: 'https://en.wikipedia.org/w/index.php?title=Tajwid&oldid=1390817288', licence: 'CC BY-SA 4.0', licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', sha256: fichier.sha256, auteurs: 'contributeurs de Wikipédia' },
    traduction: { nature: trad.nature, date: trad.date },
    regles,
  });
  void source;
  console.log(`Règles de tajwid : ${Object.keys(regles).length} règles, ${Object.values(regles).reduce((n, r) => n + r.extraits.length, 0)} extraits.`);
}
