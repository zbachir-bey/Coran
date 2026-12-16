// Étape 4 : données du vocabulaire.
// Rattache, mot par mot, trois sources publiées SANS les modifier :
//   - Quran Foundation : mots du mushaf (texte, glose anglaise, translittération, audio du mot) ;
//   - Corpus de Leeds 0.4 (GPL-3) : lemme et racine de chaque mot ;
//   - Wiktionnaire (CC BY-SA 4.0, extraction kaikki.org) : sens français du lemme, quand la correspondance est sûre.
// Rien n'est généré : une donnée sans correspondance sûre reste absente (l'application écrit « non disponible »).
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { squeletteSouple, normaliserSquelette, normaliserVoyellee, estVoyelle, squelette_bw, voyellee_bw, racine_bw } from './lib-arabe.mjs';

const sha = (b) => createHash('sha256').update(b).digest('hex');
const POS_NOMINAL = new Set(['noun', 'adj', 'name', 'num']);
// Catégorie de Leeds → catégories de Wiktionnaire acceptées pour le même lemme.
const posCompatible = (leeds, wikt) => (leeds === 'V' ? wikt === 'verb' : ['N', 'ADJ', 'PN'].includes(leeds) ? POS_NOMINAL.has(wikt) : !['verb'].includes(wikt));

export async function preparerVocabulaire({ racine, brut, sortie, lireJson, ecrireJson, echec, rapport = false }) {
  const dossier = join(racine, 'sources', 'locales', 'vocabulaire');
  const src = JSON.parse(await readFile(join(dossier, 'source.json'), 'utf8'));
  const lireVerifie = async (nom) => {
    const octets = await readFile(join(dossier, nom));
    if (sha(octets) !== src.fichiers[nom].sha256) echec(`${nom} : empreinte SHA-256 différente de source.json (fichier modifié ?)`);
    return octets.toString('utf8');
  };

  // ---- 1. Corpus de Leeds : segments par mot ----
  const leeds = new Map(); // "s:a:w" -> { formes: [], stems: [{lem, racine, pos}] }
  for (const l of (await lireVerifie('leeds-morphologie-0.4.txt')).split('\n')) {
    if (!l.startsWith('(')) continue;
    const [loc, forme, tag, traits] = l.split('\t');
    const [s, a, w] = loc.slice(1, -1).split(':');
    const cle = `${s}:${a}:${w}`;
    let m = leeds.get(cle);
    if (!m) leeds.set(cle, (m = { formes: [], stems: [] }));
    m.formes.push(forme);
    if (traits.startsWith('STEM')) {
      const lem = /LEM:([^|]+)/.exec(traits)?.[1], rac = /ROOT:([^|]+)/.exec(traits)?.[1];
      const pos = /POS:([A-Z]+)/.exec(traits)?.[1] ?? tag;
      m.stems.push({ lem, racine: rac ?? null, pos });
    }
  }

  // ---- 2. Mots de Quran Foundation + rattachement ----
  const lemmes = new Map(); // clé Leeds -> { k, r, n, p, m }
  const parPage = [];
  const stats = { mots: 0, rattaches: 0, sansLemme: 0, ecart: 0 };
  const ecarts = [];
  for (let p = 1; p <= 604; p++) {
    const { verses } = await lireJson(`pages/${p}.json`);
    const sortiePage = {};
    for (const v of verses) {
      for (const mot of v.words) {
        if (mot.char_type_name !== 'word') continue;
        stats.mots++;
        const [s, a] = v.verse_key.split(':');
        const cle = `${v.verse_key}:${mot.position}`;
        const entree = [null, mot.translation?.text ?? null, mot.transliteration?.text ?? null, mot.audio_url ?? null];
        const l = leeds.get(cle);
        if (l) {
          const attendu = squeletteSouple(mot.text_uthmani);
          const obtenu = squeletteSouple(l.formes.map(squelette_bw).join(''));
          if (attendu !== obtenu) { stats.ecart++; if (ecarts.length < 40) ecarts.push(`${cle} QF « ${attendu} » ≠ Leeds « ${obtenu} »`); }
          else {
            const avecLem = l.stems.filter((x) => x.lem);
            const choisi = avecLem.find((x) => ['N', 'V', 'ADJ', 'PN'].includes(x.pos)) ?? avecLem[0];
            if (choisi) {
              let e = lemmes.get(choisi.lem);
              if (!e) lemmes.set(choisi.lem, (e = { k: choisi.lem, r: choisi.racine ? racine_bw(choisi.racine) : '', n: 0, p: choisi.pos, m: mot.text_uthmani, g: mot.translation?.text ?? null, cle, vu: cle }));
              e.n++;
              entree[0] = e;
              stats.rattaches++;
            } else stats.sansLemme++;
          }
        } else stats.ecart++;
        sortiePage[cle.split(':').slice(0, 2).join(':') + ':' + mot.position] = entree;
        void s; void a;
      }
    }
    parPage.push(sortiePage);
  }
  if (stats.mots < 77000) echec(`vocabulaire : ${stats.mots} mots lus, 77 000 ou plus attendus`);
  if (stats.ecart > stats.mots * 0.01) echec(`vocabulaire : trop d'écarts entre Quran Foundation et le corpus de Leeds (${stats.ecart}) : ${ecarts.slice(0, 5).join(' ; ')}`);

  // ---- 3. Wiktionnaire : correspondance sûre ----
  const entrees = (await lireVerifie('wiktionnaire-arabe.jsonl')).split('\n').filter(Boolean).map((x) => JSON.parse(x));
  const parSquelette = new Map();
  for (const e of entrees) {
    if (!e.senses?.some((s) => s.glosses?.length)) continue;
    const k = normaliserSquelette(e.word);
    (parSquelette.get(k) ?? parSquelette.set(k, []).get(k)).push(e);
  }
  const liste = [...lemmes.values()].sort((a, b) => b.n - a.n || a.k.localeCompare(b.k));
  const sens = {};
  const doutes = [];
  const valides = new Set((src.validations ?? []).map((x) => x.lemme));
  let sures = 0, occSures = 0, occTotal = 0;
  liste.forEach((l, id) => {
    l.id = id;
    occTotal += l.n;
    const sq = normaliserSquelette(voyellee_bw(l.k)), vo = normaliserVoyellee(voyellee_bw(l.k));
    const candidats = (parSquelette.get(sq) ?? []).filter((e) => posCompatible(l.p, e.pos));
    if (!candidats.length) { doutes.push({ l, raison: 'aucune entrée du Wiktionnaire pour ce squelette et cette catégorie' }); return; }
    const exacts = candidats.filter((e) => estVoyelle(e.word) && normaliserVoyellee(e.word) === vo);
    let choisis = null, niveau = '';
    const distincts = new Set(exacts.map((e) => normaliserVoyellee(e.word)));
    if (exacts.length && distincts.size > 1) doutes.push({ l, raison: `plusieurs mots possibles : ${[...new Set(exacts.map((e) => e.word))].join(', ')}` });
    else if (exacts.length) { choisis = exacts; niveau = 'titre voyellé identique'; }
    else {
      const titres = new Set(candidats.map((e) => e.word));
      const nonVoyelles = candidats.filter((e) => !estVoyelle(e.word));
      const voyellesDiff = candidats.filter((e) => estVoyelle(e.word));
      if (titres.size === 1 && nonVoyelles.length === candidats.length) { choisis = candidats; niveau = 'titre non voyellé, seule entrée'; }
      else doutes.push({ l, raison: voyellesDiff.length ? `titre voyellé différent : ${[...new Set(voyellesDiff.map((e) => e.word))].join(', ')}` : `plusieurs titres : ${[...titres].join(', ')}` });
    }
    if (!choisis) return;
    const bloc = choisis.map((e) => ({ titre: e.word, cat: e.pos_title, defs: e.senses.filter((s) => s.glosses?.length).map((s) => s.glosses.join(' : ')) }));
    if (niveau === 'titre non voyellé, seule entrée' && !valides.has(l.k)) { stats.nonVoyelle = (stats.nonVoyelle ?? 0) + l.n; doutes.push({ l, raison: 'titre non voyellé : à valider', bloc }); return; }
    sens[id] = bloc;
    sures++; occSures += l.n;
  });

  // ---- 4. Écriture ----
  await ecrireJson('vocabulaire/lemmes.json', liste.map((l) => ({ k: l.k, r: l.r, n: l.n, p: l.p, m: l.m, g: l.g, w: l.vu })));
  await ecrireJson('vocabulaire/sens.json', sens);
  for (let p = 1; p <= 604; p++) {
    const t = {};
    for (const [k, v] of Object.entries(parPage[p - 1])) t[k] = [v[0] ? v[0].id : -1, v[1], v[2], v[3]];
    await ecrireJson(`vocabulaire/p${p}.json`, t);
  }
  console.log(`vocabulaire : ${stats.mots} mots, ${stats.rattaches} rattachés à un lemme (${stats.ecart} écarts, ${stats.sansLemme} sans lemme) ; ${liste.length} lemmes ; titres non voyellés écartés : ${stats.nonVoyelle ?? 0} occurrences (${(100 * (stats.nonVoyelle ?? 0) / occTotal).toFixed(1)} %) ; sens du Wiktionnaire : ${sures} lemmes sûrs = ${(100 * occSures / occTotal).toFixed(1)} % des occurrences`);
  if (rapport) {
    const lignes = ['# Contrôle automatique des sens du Wiktionnaire', '', `Généré par \`node scripts/preparer-donnees.mjs --rapport\`. ${sures} lemmes sur ${liste.length} ont un sens affiché (${(100 * occSures / occTotal).toFixed(1)} % des occurrences).`, '', 'Les lemmes ci-dessous ne sont **pas** affichés (« non disponible ») : correspondance incertaine. Pour en valider un, ajouter son code à `validations` dans `sources/locales/vocabulaire/source.json`.', '', '| N° | Lemme (Leeds) | Occurrences | Exemple du Coran | Raison |', '|---|---|---|---|---|'];
    doutes.slice(0, 300).forEach((d, i) => lignes.push(`| ${i + 1} | \`${d.l.k}\` | ${d.l.n} | ${d.l.m} (${d.l.vu}) | ${d.raison} |`));
    lignes.push('', `(${doutes.length} lemmes sans sens affiché au total ; les 300 plus fréquents sont listés.)`, '', '## Écarts de rattachement Quran Foundation / Leeds', '', ...ecarts.map((x) => `- ${x}`));
    await writeFile(join(racine, 'docs', 'controle-vocabulaire.md'), lignes.join('\n') + '\n');
  }
  return { lemmes: liste.length, sures, doutes: doutes.length };
}
