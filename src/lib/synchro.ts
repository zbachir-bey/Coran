// Fusion de la progression entre l'appareil et le compte. Fonctions pures (sans réseau), testables seules.
// Seule la progression de la personne circule : jamais de texte du Coran, de traduction publiée ni d'audio.
import type { Appris, Marque, Perso } from './etat.svelte';
import { assainirAnnotations, fusionnerAnnotations, compterTraits, type Annotations } from './annotations';

export type Reprise = { page: number; date?: number } | null;
export type Progression = {
  version: 1;
  vocabulaire: Record<string, Appris>;
  versets: Record<string, number>;
  marques: Marque[];
  reprise: Reprise;
  perso: Record<string, Perso>;
  /** Traits dessinés sur les pages (mode Annotation). Absent d'une progression plus ancienne. */
  annotations?: Annotations;
};

export const vide = (): Progression => ({ version: 1, vocabulaire: {}, versets: {}, marques: [], reprise: null, perso: {} });

const nombre = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const objet = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Remet en forme des données venues du serveur : tout ce qui n'a pas la bonne forme est ignoré (rien n'est deviné). */
export function assainir(brut: unknown): Progression {
  const p = vide();
  if (!objet(brut)) return p;
  if (objet(brut.vocabulaire)) {
    for (const [k, a] of Object.entries(brut.vocabulaire)) {
      if (objet(a) && nombre(a.date) && nombre(a.boite) && nombre(a.prochaine) && nombre(a.bon) && nombre(a.faux)) {
        p.vocabulaire[k] = { date: a.date, boite: a.boite, prochaine: a.prochaine, bon: a.bon, faux: a.faux };
      }
    }
  }
  if (objet(brut.versets)) for (const [k, d] of Object.entries(brut.versets)) if (/^\d{1,3}:\d{1,3}$/.test(k) && nombre(d)) p.versets[k] = d;
  if (Array.isArray(brut.marques)) {
    for (const m of brut.marques) {
      if (objet(m) && nombre(m.page) && m.page >= 1 && m.page <= 604 && nombre(m.date)) {
        p.marques.push(typeof m.verset === 'string' && /^\d{1,3}:\d{1,3}$/.test(m.verset) ? { page: m.page, verset: m.verset, date: m.date } : { page: m.page, date: m.date });
      }
    }
  }
  if (objet(brut.reprise) && nombre(brut.reprise.page) && brut.reprise.page >= 1 && brut.reprise.page <= 604) {
    p.reprise = { page: brut.reprise.page, date: nombre(brut.reprise.date) ? brut.reprise.date : undefined };
  }
  if (objet(brut.perso)) {
    for (const [k, v] of Object.entries(brut.perso)) if (objet(v) && typeof v.texte === 'string' && nombre(v.date)) p.perso[k] = { texte: v.texte.slice(0, 200), date: v.date };
  }
  if (brut.annotations !== undefined) p.annotations = assainirAnnotations(brut.annotations);
  return p;
}

const cleMarque = (m: Marque) => `${m.page}:${m.verset ?? ''}`;

/** Fusion sans suppression : on garde tout ce qui existe d'un côté ou de l'autre ; en cas de doublon, le plus avancé ou le plus récent gagne. */
export function fusionner(a: Progression, b: Progression): Progression {
  const r = vide();
  for (const k of new Set([...Object.keys(a.vocabulaire), ...Object.keys(b.vocabulaire)])) {
    const x = a.vocabulaire[k], y = b.vocabulaire[k];
    if (!x || !y) { r.vocabulaire[k] = (x ?? y)!; continue; }
    const sx = x.bon + x.faux, sy = y.bon + y.faux;
    r.vocabulaire[k] = sx !== sy ? (sx > sy ? x : y) : x.prochaine >= y.prochaine ? x : y;
  }
  for (const k of new Set([...Object.keys(a.versets), ...Object.keys(b.versets)])) r.versets[k] = Math.min(a.versets[k] ?? Infinity, b.versets[k] ?? Infinity);
  const marques = new Map<string, Marque>();
  for (const m of [...a.marques, ...b.marques]) { const c = cleMarque(m); const e = marques.get(c); if (!e || m.date > e.date) marques.set(c, m); }
  r.marques = [...marques.values()].sort((x, y) => x.page - y.page);
  const ra = a.reprise, rb = b.reprise;
  r.reprise = !ra ? rb : !rb ? ra : (ra.date ?? 0) >= (rb.date ?? 0) ? ra : rb;
  for (const k of new Set([...Object.keys(a.perso), ...Object.keys(b.perso)])) {
    const x = a.perso[k], y = b.perso[k];
    r.perso[k] = !x ? y : !y ? x : x.date >= y.date ? x : y;
  }
  if (a.annotations || b.annotations) r.annotations = fusionnerAnnotations(a.annotations, b.annotations);
  return r;
}

/** Nombre d'éléments, pour dire à la personne ce qui a été envoyé ou reçu. */
export const resume = (p: Progression) => ({
  mots: Object.keys(p.vocabulaire).length, versets: Object.keys(p.versets).length, marques: p.marques.length, perso: Object.keys(p.perso).length,
  traits: p.annotations ? compterTraits(p.annotations) : 0,
});
