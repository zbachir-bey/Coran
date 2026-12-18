// Logique des quiz de vocabulaire (étape 4). Aucune donnée n'est écrite ici : les réponses sont des sens publiés
// (Wiktionnaire en français, glose de Quran Foundation en anglais). Un mot sans sens publié n'est jamais interrogé.
import type { Lemme, Sens } from './vocabulaire';

export type Donnees = { lemmes: Lemme[]; sens: Record<string, Sens[]> };
export type Langue = 'fr' | 'en';
export type Direction = 'ar-sens' | 'sens-ar';
export type Option = { texte: string; juste: boolean; arabe: boolean };
export type Question = { id: number; direction: Direction; langue: Langue; enonce: string; enonceArabe: boolean; options: Option[] };
export type Alea = () => number;

/** Mots interrogés dans les séances de découverte et de quiz « mots connus » : lemmes les plus fréquents seulement pour les mauvaises réponses. */
const RESERVE_FAUSSES = 1500;

export function melanger<T>(a: T[], alea: Alea = Math.random): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(alea() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; }
  return r;
}

/** Titre voyellé du Wiktionnaire quand il existe, sinon le mot du Coran qui contient le lemme. */
export const titreLemme = (d: Donnees, id: number) => d.sens[id]?.[0]?.titre ?? d.lemmes[id].m;

/** Une définition courte du Wiktionnaire. On écarte celles qui renvoient à un autre mot arabe (« Pluriel de … ») : elles ne se devinent pas. */
export const defCourte = (d: Donnees, id: number) =>
  d.sens[id]?.flatMap((b) => b.defs).map((x) => x.replace(/\s+/g, ' ').trim()).find((x) => !/[\u0600-\u06ff]/.test(x) && x.length <= 90) ?? null;

/** Réponse attendue : sens français du dictionnaire, sinon glose anglaise du mot (Quran Foundation), sinon null. */
export function reponseDe(d: Donnees, id: number): { texte: string; langue: Langue } | null {
  const fr = defCourte(d, id);
  if (fr) return { texte: fr, langue: 'fr' };
  const en = d.lemmes[id]?.g;
  return en ? { texte: en, langue: 'en' } : null;
}
export const interrogeable = (d: Donnees, id: number) => reponseDe(d, id) !== null;

/** Forme arabe montrée pour un lemme dans le quiz : titre voyellé si la réponse est le sens du dictionnaire, sinon le mot du Coran dont la glose anglaise sert de réponse. */
const arabeDe = (d: Donnees, id: number, langue: Langue) => (langue === 'fr' ? titreLemme(d, id) : d.lemmes[id].m);

export function creerQuestion(d: Donnees, id: number, direction: Direction, alea: Alea = Math.random): Question | null {
  const bonne = reponseDe(d, id);
  if (!bonne) return null;
  const { langue } = bonne;
  const cat = d.lemmes[id].p;
  const bonArabe = arabeDe(d, id, langue);
  const cle = (j: number) => (direction === 'ar-sens' ? reponseDe(d, j)?.texte : arabeDe(d, j, langue));
  const bonneCle = direction === 'ar-sens' ? bonne.texte : bonArabe;
  const vus = new Set<string>([bonneCle]);
  const choisies: Option[] = [];
  // Une seule mauvaise réponse de même catégorie grammaticale (plausible) ; les autres viennent d'ailleurs, pour éviter deux réponses acceptables (par ex. deux négations).
  const candidats = Array.from({ length: Math.min(d.lemmes.length, RESERVE_FAUSSES) }, (_, j) => j)
    .filter((j) => j !== id && reponseDe(d, j)?.langue === langue);
  const memeCat = melanger(candidats.filter((j) => d.lemmes[j].p === cat), alea);
  const autres = melanger(candidats.filter((j) => d.lemmes[j].p !== cat), alea);
  for (const j of [...memeCat.slice(0, 1), ...autres, ...memeCat.slice(1)]) {
    if (choisies.length >= 3) break;
    const t = cle(j);
    if (!t || vus.has(t)) continue;
    vus.add(t);
    choisies.push({ texte: t, juste: false, arabe: direction === 'sens-ar' });
  }
  if (choisies.length < 3) return null; // pas assez de mauvaises réponses publiées : pas de question
  const options = melanger([{ texte: bonneCle, juste: true, arabe: direction === 'sens-ar' }, ...choisies], alea);
  return direction === 'ar-sens'
    ? { id, direction, langue, enonce: bonArabe, enonceArabe: true, options }
    : { id, direction, langue, enonce: bonne.texte, enonceArabe: false, options };
}

/** Choix du sens de la question : le sens est toujours possible ; l'arabe en réponse seulement si le sens est français (sinon glose d'une forme avec préfixes). */
export const directionAuHasard = (alea: Alea = Math.random): Direction => (alea() < 0.5 ? 'ar-sens' : 'sens-ar');

export type TypeSeance = 'dus' | 'connus' | 'nouveaux';
export const TAILLE_SEANCE = 10;
export const TAILLE_DECOUVERTE = 5;

/** Mots d'une séance. dus : à réviser maintenant ; connus : tous les mots appris, les plus fragiles d'abord ; nouveaux : les plus fréquents pas encore appris, avec sens français. */
export function choisirMots(d: Donnees, type: TypeSeance, appris: Record<string, { boite: number; prochaine: number; faux: number }>, maintenant = Date.now(), alea: Alea = Math.random): number[] {
  const idParCle = new Map(d.lemmes.map((l, i) => [l.k, i]));
  if (type === 'nouveaux') {
    const ids: number[] = [];
    for (let i = 0; i < d.lemmes.length && ids.length < TAILLE_DECOUVERTE; i++) {
      if (!(d.lemmes[i].k in appris) && defCourte(d, i) && creerQuestion(d, i, 'ar-sens', alea)) ids.push(i);
    }
    return ids;
  }
  const mots = Object.entries(appris)
    .map(([k, a]) => ({ id: idParCle.get(k) ?? -1, a }))
    .filter((x) => x.id >= 0 && interrogeable(d, x.id));
  const pool = type === 'dus' ? mots.filter((x) => x.a.prochaine <= maintenant) : mots;
  // Les plus en retard (dus) ou les plus fragiles (boîte basse, erreurs) d'abord ; un peu de hasard à égalité.
  const tri = type === 'dus'
    ? pool.sort((x, y) => x.a.prochaine - y.a.prochaine)
    : pool.sort((x, y) => x.a.boite - y.a.boite || y.a.faux - x.a.faux || alea() - 0.5);
  return tri.slice(0, TAILLE_SEANCE).map((x) => x.id);
}

/** Répartition des mots appris par boîte et nombre de mots à réviser aujourd'hui / dans les 7 jours. */
export function statistiques(appris: Record<string, { boite: number; prochaine: number; bon: number; faux: number }>, nbBoites: number, maintenant = Date.now()) {
  const boites = Array<number>(nbBoites).fill(0);
  let dus = 0, semaine = 0, bon = 0, faux = 0;
  for (const a of Object.values(appris)) {
    boites[Math.min(a.boite, nbBoites - 1)]++;
    if (a.prochaine <= maintenant) dus++; else if (a.prochaine <= maintenant + 7 * 86400000) semaine++;
    bon += a.bon; faux += a.faux;
  }
  return { boites, dus, semaine, bon, faux, reussite: bon + faux ? Math.round((100 * bon) / (bon + faux)) : null };
}
