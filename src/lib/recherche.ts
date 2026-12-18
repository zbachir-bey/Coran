// Recherche (étape 5) : Coran (arabe, français Hamidullah), hadiths de Bukhari et de Muslim (arabe),
// pages de Houdas (français, à la page). Tout se calcule dans l'appareil ; rien n'est deviné :
// une racine n'est donnée que si le corpus de Leeds la publie pour cette forme, sinon la recherche le dit.
import { chargerHamidullah, chargerJson } from './donnees';
import { normaliserArabe, normaliserFrancais } from './normalise.js';

export type Corpus = 'bukhari' | 'muslim';
export type ModeArabe = 'exact' | 'contient' | 'racine';
export type ModeFrancais = 'exact' | 'debut';

/** Index de mots : mot normalisé -> numéros des entrées qui le contiennent. */
export class IndexMots {
  readonly postings = new Map<string, number[]>();
  constructor(textes: string[]) {
    textes.forEach((t, i) => {
      if (!t) return;
      for (const w of new Set(t.split(' '))) {
        if (!w) continue;
        const l = this.postings.get(w);
        if (l) l.push(i); else this.postings.set(w, [i]);
      }
    });
  }
  /** Mots de l'index qui correspondent au motif ; la fonction « test » décide. */
  mots(test: (w: string) => boolean): string[] {
    const r: string[] = [];
    for (const w of this.postings.keys()) if (test(w)) r.push(w);
    return r;
  }
  entrees(mots: Iterable<string>): number[] {
    const s = new Set<number>();
    for (const w of mots) for (const i of this.postings.get(w) ?? []) s.add(i);
    return [...s];
  }
}

const inter = (a: number[], b: number[]) => { const s = new Set(b); return a.filter((x) => s.has(x)); };
export type Resultat = { ids: number[]; surligner: Set<string>; notes: string[] };

// ---- Coran ----
export type CoranDonnees = { c: string[]; p: number[]; t: string[][]; n: string[] };
let coranP: Promise<{ d: CoranDonnees; idx: IndexMots } | null> | null = null;
export const chargerCoran = () => (coranP ??= chargerJson<CoranDonnees>('recherche/coran.json').then((d) => (d ? { d, idx: new IndexMots(d.n) } : null)));

type Racines = { r: string[]; f: Record<string, number[]> };
let racinesP: Promise<{ r: Racines; formes: Map<number, string[]> } | null> | null = null;
export const chargerRacines = () => (racinesP ??= chargerJson<Racines>('recherche/racines.json').then((r) => {
  if (!r) return null;
  const formes = new Map<number, string[]>();
  for (const [f, rs] of Object.entries(r.f)) for (const i of rs) { const l = formes.get(i); if (l) l.push(f); else formes.set(i, [f]); }
  return { r, formes };
}));

/** Racines publiées pour une forme du Coran (corpus de Leeds). Vide si la forme n'est pas dans le Coran. */
export function racinesDe(forme: string, rac: { r: Racines }): string[] {
  return (rac.r.f[forme] ?? []).map((i) => rac.r.r[i]);
}

/** Formes à essayer pour un mot tapé ou copié du mushaf : l'alif poignard (ٰ) peut valoir une alif (السماوات) ou rien (الرحمن),
 *  et « waw + alif poignard » vaut une alif dans l'orthographe usuelle (الصلوة = الصلاة). Les formes essayées ne sont jamais affichées. */
export function variantesArabe(mot: string): string[] {
  const t = mot.normalize('NFC');
  const v = new Set([normaliserArabe(t)]);
  if (t.includes('\u0670')) { v.add(normaliserArabe(t.replace(/\u0670/g, '\u0627'))); v.add(normaliserArabe(t.replace(/\u0648\u0670/g, '\u0627'))); }
  return [...v].filter(Boolean);
}

/** Recherche arabe dans un index : tous les mots de la requête doivent être présents dans la même entrée. */
export async function chercherArabe(requete: string, mode: ModeArabe, idx: IndexMots): Promise<Resultat> {
  const mots = requete.trim().split(/\s+/).filter((m) => normaliserArabe(m));
  const notes: string[] = [];
  const surligner = new Set<string>();
  if (!mots.length) return { ids: [], surligner, notes };
  const rac = mode === 'racine' ? await chargerRacines() : null;
  if (mode === 'racine' && !rac) notes.push('Racines non disponibles : recherche du mot exact.');
  let ids: number[] | null = null;
  for (const brut of mots) {
    const vars = variantesArabe(brut);
    let trouves: string[];
    if (mode === 'contient') trouves = idx.mots((x) => vars.some((w) => x.includes(w)));
    else if (mode === 'racine' && rac) {
      const rs = new Set(vars.flatMap((w) => rac.r.f[w] ?? []));
      if (!rs.size) { notes.push(`Racine non publiée pour « ${vars[0]} » (forme absente du Coran) : mot exact cherché.`); trouves = vars; }
      else { const f = new Set<string>(); for (const r of rs) for (const x of rac.formes.get(r) ?? []) f.add(x); trouves = [...f]; }
    } else trouves = vars;
    trouves.forEach((x) => surligner.add(x));
    const e = idx.entrees(trouves);
    ids = ids ? inter(ids, e) : e;
    if (!ids.length) break;
  }
  return { ids: (ids ?? []).sort((a, b) => a - b), surligner, notes };
}

// ---- Hadiths ----
export type HadithIdx = { n: number[]; l: number[]; t: string[] };
const hadithsP = new Map<Corpus, Promise<{ d: HadithIdx; idx: IndexMots } | null>>();
export function chargerHadiths(c: Corpus) {
  let p = hadithsP.get(c);
  if (!p) { p = chargerJson<HadithIdx>(`hadiths/${c}-idx.json`).then((d) => (d ? { d, idx: new IndexMots(d.t) } : null)); hadithsP.set(c, p); }
  return p;
}
const livresP = new Map<string, Promise<[number, string, number][] | null>>();
/** Texte arabe (voyellé, tel que publié) des hadiths d'un livre : [numéro, texte, numéro dans le livre]. */
export function chargerLivre(c: Corpus, l: number) {
  const k = `${c}:${l}`;
  let p = livresP.get(k);
  if (!p) { p = chargerJson<[number, string, number][]>(`hadiths/${c}-l${l}.json`); livresP.set(k, p); }
  return p;
}
export const chargerNomsLivres = (c: Corpus) => chargerJson<Record<string, string>>(`hadiths/${c}-livres.json`);

// ---- Français : Hamidullah (versets) ----
let hamP: Promise<{ t: Record<string, string>; cles: string[]; idx: IndexMots } | null> | null = null;
export const chargerHamidullahIndex = () => (hamP ??= Promise.all([chargerCoran(), chargerHamidullah()]).then(([c, t]) => {
  if (!c || !t) return null;
  const cles = c.d.c;
  return { t, cles, idx: new IndexMots(cles.map((k) => normaliserFrancais(t[k] ?? ''))) };
}));

export function chercherFrancais(requete: string, mode: ModeFrancais, idx: IndexMots, approche = false): Resultat {
  const mots = normaliserFrancais(requete).split(' ').filter(Boolean);
  const surligner = new Set<string>();
  const notes: string[] = [];
  let ids: number[] | null = null;
  for (const w of mots) {
    const trouves = idx.mots((x) => (mode === 'debut' ? x.startsWith(w) : x === w) || (approche && w.length >= 5 && ecartMax1(x, w)));
    trouves.forEach((x) => surligner.add(x));
    const e = idx.entrees(trouves);
    ids = ids ? inter(ids, e) : e;
    if (!ids.length) break;
  }
  return { ids: (ids ?? []).sort((a, b) => a - b), surligner, notes };
}

/** Vrai si a et b diffèrent d'une seule lettre (remplacement, ajout ou retrait) : sert seulement à la lecture automatique du livre de Houdas. */
export function ecartMax1(a: string, b: string): boolean {
  if (a === b) return true;
  const d = a.length - b.length;
  if (d > 1 || d < -1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (d === 0) return a.slice(i + 1) === b.slice(i + 1);
  return d > 0 ? a.slice(i + 1) === b.slice(i) : b.slice(i + 1) === a.slice(i);
}

// ---- Houdas (français, à la page) ----
type HoudasBrut = { tomes: number[]; mots: Record<string, string> };
let houdasP: Promise<{ tomes: number[]; postings: Map<string, number[]> } | null> | null = null;
export const chargerHoudas = () => (houdasP ??= chargerJson<HoudasBrut>('recherche/houdas.json').then((b) => {
  if (!b) return null;
  const postings = new Map<string, number[]>();
  for (const [w, s] of Object.entries(b.mots)) { let a = 0; postings.set(w, s.split(',').map((x, i) => (a = i ? a + Number(x) : Number(x)))); }
  return { tomes: b.tomes, postings };
}));
export function pageHoudas(tomes: number[], global: number): { tome: number; page: number } {
  let g = global;
  for (let t = 0; t < tomes.length; t++) { if (g < tomes[t]) return { tome: t + 1, page: g + 1 }; g -= tomes[t]; }
  return { tome: tomes.length, page: tomes[tomes.length - 1] };
}
export function chercherHoudas(requete: string, mode: ModeFrancais, approche: boolean, h: { postings: Map<string, number[]> }): number[] {
  const mots = normaliserFrancais(requete).split(' ').filter((w) => w.length >= 3);
  let ids: number[] | null = null;
  for (const w of mots) {
    const s = new Set<number>();
    for (const [x, l] of h.postings) if ((mode === 'debut' ? x.startsWith(w) : x === w) || (approche && w.length >= 5 && ecartMax1(x, w))) for (const i of l) s.add(i);
    const e = [...s];
    ids = ids ? inter(ids, e) : e;
    if (!ids.length) break;
  }
  return (ids ?? []).sort((a, b) => a - b);
}

// ---- Surlignage : on découpe le texte publié en mots et on repère ceux dont la forme normalisée a été trouvée ----
export type Morceau = { texte: string; ok: boolean };
export function surlignerArabe(texte: string, trouves: Set<string>): Morceau[] {
  return texte.split(/(\s+)/).map((m) => ({ texte: m, ok: trouves.has(normaliserArabe(m)) && m.trim() !== '' }));
}
export function surlignerFrancais(texte: string, trouves: Set<string>): Morceau[] {
  return texte.split(/([\p{L}\p{N}]+)/u).map((m) => ({ texte: m, ok: m !== '' && /[\p{L}\p{N}]/u.test(m) && trouves.has(normaliserFrancais(m)) }));
}

/** Coran : mots du mushaf et texte comparé ont le même nombre de mots dans presque tous les versets ; on surligne par position. Sinon, pas de surlignage. */
export function surlignerCoran(mots: string[], compare: string, trouves: Set<string>): Morceau[] {
  const cmp = compare.split(' ');
  if (mots.length !== cmp.length) return mots.flatMap((m, i) => [{ texte: m, ok: false }, ...(i < mots.length - 1 ? [{ texte: ' ', ok: false }] : [])]);
  return mots.flatMap((m, i) => [{ texte: m, ok: trouves.has(cmp[i]) }, ...(i < mots.length - 1 ? [{ texte: ' ', ok: false }] : [])]);
}
