// Hadith du jour : copie dans public/data les hadiths de HadeethEnc retenus par scripts/importer-hadeethenc.mjs.
// Rien n'est généré : les champs sont ceux de HadeethEnc, tels que publiés. Seul l'ORDRE est calculé : tri par empreinte SHA-256
// de l'identifiant (suite fixe et reproductible, sans choix humain ni IA), pour ne pas enchaîner des hadiths du même thème.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export async function preparerHadithDuJour({ racine, ecrireJson, echec }) {
  const dossier = join(racine, 'sources', 'locales', 'hadeethenc');
  const src = JSON.parse(await readFile(join(dossier, 'source.json'), 'utf8'));
  const brut = await readFile(join(dossier, src.fichier), 'utf8');
  if (createHash('sha256').update(brut).digest('hex') !== src.sha256) echec('hadeethenc/hadiths.json : empreinte différente de source.json (fichier modifié ?)');
  const { hadiths } = JSON.parse(brut);
  if (hadiths.length !== src.hadiths) echec(`hadeethenc : ${hadiths.length} hadiths au lieu de ${src.hadiths}`);
  if (new Set(hadiths.map((h) => h.id)).size !== hadiths.length) echec('hadeethenc : identifiants en double');
  for (const h of hadiths) if (!h.francais?.trim() || !h.arabe?.trim() || !h.reference?.trim()) echec(`hadeethenc : hadith ${h.id} incomplet`);
  const cle = (h) => createHash('sha256').update(String(h.id)).digest('hex');
  const ordre = [...hadiths].sort((a, b) => (cle(a) < cle(b) ? -1 : 1));
  await ecrireJson('hadeethenc/hadiths.json', { jour0: '2027-01-01', hadiths: ordre.map(({ id, titre, francais, arabe, reference, degre }) => ({ id, titre, francais, arabe, reference, degre })) });
  console.log(`hadith du jour : ${ordre.length} hadiths de HadeethEnc (Bukhari/Muslim, arabe contrôlé)`);
  return {
    sources: [{
      id: 'hadeethenc', nom: 'HadeethEnc.com : encyclopédie des paroles prophétiques traduites (hadiths référencés Al-Bukhârî et/ou Muslim)',
      usage: 'Hadith du jour : texte français, texte arabe, référence et degré, tels que publiés',
      licence: 'Conditions de HadeethEnc.com : texte non modifié, source citée, stockage hors ligne permis',
      version: `API v1 (relevé du ${src.date}) ; numéro de version non publié ; SHA-256 dans sources/locales/hadeethenc/source.json`,
      mention: `Rédaction de HadeethEnc.com, d'après Al-Bukhârî et Muslim (pas le texte intégral du recueil, pas de numéro de hadith). Seuls les hadiths dont le texte arabe se retrouve à au moins 90 % dans le Bukhari et le Muslim de l'application sont gardés (${src.hadiths} retenus ; liste des écartés : sources/locales/hadeethenc/rapport.json).`,
    }],
  };
}
