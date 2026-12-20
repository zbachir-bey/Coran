// Accès aux données importées (public/data/). Chaque fichier est revérifié dans le navigateur :
// son empreinte SHA-256 doit correspondre à celle de integrite.json. Une donnée absente ou dont
// l'empreinte ne correspond pas est signalée par null : l'interface affiche alors « non disponible ».
const base = new URL('./data/', document.baseURI).href;

export async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

let integrite: Promise<Record<string, string> | null> | null = null;
/** Dernière raison d'un échec de chargement (affichée à côté du message « non disponible » pour aider au dépannage). */
let dernierEchec = '';
export const diagnostic = () => dernierEchec;

function lireEmpreintes(force: boolean) {
  integrite = fetch(base + 'integrite.json', force ? { cache: 'reload' } : undefined)
    .then((r) => { if (r.ok) return r.json(); dernierEchec = `integrite.json : réponse ${r.status}`; return null; })
    .catch(() => { dernierEchec = 'integrite.json : réseau indisponible'; return null; });
  return integrite;
}
/** Les empreintes attendues. Un échec n'est pas gardé en mémoire : le prochain appel retente. */
async function empreintes(force = false) {
  const e = await (force || !integrite ? lireEmpreintes(force) : integrite);
  if (!e) integrite = null;
  return e;
}

/** Liste des fichiers de données (d'après integrite.json) : ceux dont le chemin commence par l'un des préfixes, et les petits fichiers communs à la racine. */
export async function listerFichiers(prefixes: string[]): Promise<string[]> {
  const e = await empreintes();
  return e ? Object.keys(e).filter((c) => (!c.includes('/') && c !== 'integrite.json') || prefixes.some((p) => c.startsWith(p))) : [];
}

/** Télécharge un fichier et le renvoie seulement si son empreinte est celle attendue. */
export async function chargerVerifie(chemin: string): Promise<ArrayBuffer | null> {
  try {
    const [rep, premieres] = await Promise.all([fetch(base + chemin), empreintes()]);
    // integrite.json absent : un nouvel essai depuis le réseau (copie en cache ou coupure passagère).
    let attendues = premieres ?? (await empreintes(true));
    if (!attendues) return null;
    if (!attendues[chemin]) { dernierEchec = `${chemin} : absent de integrite.json`; return null; }
    if (rep.ok) {
      const buf = await rep.arrayBuffer();
      if ((await sha256Hex(buf)) === attendues[chemin]) return buf;
    }
    // Écart : la copie gardée par l'appareil est peut-être celle d'une ancienne version (fichier ou liste d'empreintes).
    // Un seul nouvel essai, fichier et empreintes redemandés au réseau. L'empreinte est revérifiée de la même façon : le contrôle n'est jamais contourné.
    const rep2 = await fetch(base + chemin, { cache: 'reload' });
    if (!rep2.ok) { dernierEchec = `${chemin} : réponse ${rep2.status}`; return null; }
    const buf2 = await rep2.arrayBuffer();
    attendues = (await empreintes(true)) ?? attendues;
    if ((await sha256Hex(buf2)) === attendues[chemin]) return buf2;
    dernierEchec = `${chemin} : empreinte différente de celle attendue`;
    return null;
  } catch { dernierEchec = `${chemin} : erreur réseau`; return null; }
}

export async function chargerJson<T>(chemin: string): Promise<T | null> {
  const buf = await chargerVerifie(chemin);
  if (!buf) return null;
  try { return JSON.parse(new TextDecoder().decode(buf)) as T; } catch { return null; }
}

// Polices du mushaf : une par page (p1 à p604), chargées à la demande après vérification.
const polices = new Map<string, Promise<boolean>>();
export function chargerPolice(nom: string, chemin: string): Promise<boolean> {
  let p = polices.get(nom);
  if (!p) {
    p = chargerVerifie(chemin).then(async (buf) => {
      if (!buf) return false;
      try {
        const f = new FontFace(nom, buf);
        await f.load();
        document.fonts.add(f);
        return true;
      } catch { return false; }
    });
    polices.set(nom, p);
  }
  return p;
}
export const policePage = (n: number) => chargerPolice(`p${n}`, `polices/p${n}.woff2`);
export const policeNomsSourates = () => chargerPolice('noms-sourates', 'polices/sura_names.woff2');

// Types des données (voir scripts/preparer-donnees.mjs)
export type Mot = { c: string; f: number; v: string; i: number; t: 'm' | 'e'; u: string };
export type Ligne = { n: number; mots: Mot[] };
export type Page = { page: number; versets: { cle: string; juz: number; sajda?: number }[]; lignes: Ligne[] };

const pages = new Map<number, Promise<Page | null>>();
export function chargerPage(n: number): Promise<Page | null> {
  let p = pages.get(n);
  if (!p) { p = chargerJson<Page>(`pages/${n}.json`); pages.set(n, p); }
  return p;
}

/** Traduction du sens des versets (Hamidullah). null tant que le fichier n'est pas importé. */
export function chargerHamidullah(): Promise<Record<string, string> | null> {
  return chargerJson<Record<string, string>>('traductions/hamidullah.json');
}

// ---- Mode Tajwid (étape 3) ----
export type Theme = 'clair' | 'sombre';
/** Glyphes d'une page V4 : clé = code(s) du mot ; a = largeur ; l = parties colorées [numéro de couleur, x0, y0, x1, y1] (unités de la police) */
export type PageV4 = Page & { pv: number; asc: number; desc: number; g: Record<string, { a: number; l: number[][] }> };
export type Variante = { palettes: string[][]; regles: Record<Theme | 'sepia', Record<string, string>>; grisProche: Record<Theme | 'sepia', number[]> };
export type Tajwid = { unitesParEm: number; variantes: Variante[] };

const pagesV4 = new Map<number, Promise<PageV4 | null>>();
export function chargerPageV4(n: number): Promise<PageV4 | null> {
  let p = pagesV4.get(n);
  if (!p) { p = chargerJson<PageV4>(`pages-v4/${n}.json`); pagesV4.set(n, p); }
  return p;
}
export const chargerTajwid = () => chargerJson<Tajwid>('tajwid.json');
export const chargerSymboles = () => chargerJson<Record<string, { u: string; nom: string }>>('symboles.json');
/** Structure du Coran (clés des 6 236 versets dans l'ordre du mushaf, juz et page de chacun) : aucun texte. */
export type IndexVersets = { cles: string[]; juz: number[]; page: number[] };
export const chargerIndexVersets = () => chargerJson<IndexVersets>('versets.json');
export type SignesPause = { source: { nom: string; mention: string; releve: string; note: string }; signes: { code: string; marque: string; titre: string; desc: string | null; exemple: string }[] };
export const chargerSignesPause = () => chargerJson<SignesPause>('signes-pause.json');
export const chargerSajda = () => chargerJson<Record<string, number>>('sajda.json');

// Palettes de couleurs de la police : une règle CSS par page et par thème (0 = clair, 1 = sombre dans la police).
let feuille: CSSStyleSheet | null = null;
const palettesDeclarees = new Set<number>();
export function declarerPalettes(n: number) {
  if (palettesDeclarees.has(n)) return;
  palettesDeclarees.add(n);
  if (!feuille) { const s = document.createElement('style'); document.head.append(s); feuille = s.sheet as CSSStyleSheet; }
  feuille.insertRule(`@font-palette-values --t${n}-clair { font-family: t${n}; base-palette: 0; }`, feuille.cssRules.length);
  feuille.insertRule(`@font-palette-values --t${n}-sombre { font-family: t${n}; base-palette: 1; }`, feuille.cssRules.length);
}
export const policePageV4 = (n: number) => chargerPolice(`t${n}`, `polices-v4/p${n}.woff2`).then((ok) => { if (ok) declarerPalettes(n); return ok; });

/** Règles du tajwid, d'après les captures de l'application Mawaqit (texte repris tel quel). */
export type RegleTajwid = {
  id: string; nom: string; couleurs: string[]; desc: string; tronque?: boolean; icone?: string;
  exemples: { cle: string; page: number; accord: boolean | null }[];
};
export type ReglesTajwid = {
  source: { nom: string; mention: string; note: string };
  familles: Record<string, number[]>;
  regles: RegleTajwid[];
};
export const chargerReglesTajwid = () => chargerJson<ReglesTajwid>('regles-tajwid.json');

/** Texte français du livre Tawbah, par sourate (mode défilement). Lecture automatique des images des pages : un mot douteux est écrit ⟦d|mot⟧ dans le texte, le passage a alors `sur: false`. */
export type TawbahVerset = { sur: boolean; pages: number[]; texte?: string; raisons?: string[]; delimitation?: string[]; nonLies?: string[] };
export type TawbahNote = { sur: boolean; page: number; texte?: string; raisons?: string[] };
export type TawbahSourate = { sourate: number; versets: Record<string, TawbahVerset>; notes: Record<string, TawbahNote> };
export const chargerTawbahTexte = (sourate: number) => chargerJson<TawbahSourate>(`tawbah-texte/${sourate}.json`);

/** Tafsir (Résumé de l'Exégèse du noble Coran, QuranEnc) : texte de chaque verset, tel quel. */
export const chargerTafsirMokhtasar = () => chargerJson<Record<string, string>>('tafsir/mokhtasar.json');

/** Page française du livre Tawbah (image), vérifiée par son empreinte puis servie sous forme d'adresse locale. */
const imagesLivre = new Map<number, Promise<string | null>>();
export function imageLivre(n: number): Promise<string | null> {
  let p = imagesLivre.get(n);
  if (!p) {
    p = chargerVerifie(`tawbah/p${n}.webp`).then((buf) => (buf ? URL.createObjectURL(new Blob([buf], { type: 'image/webp' })) : null));
    imagesLivre.set(n, p);
  }
  return p;
}

/** Balises de tajwid de Quran Foundation, mot par mot (texte publié tel quel), et table classe -> règles de Mawaqit. */
export type ClassesRegles = {
  remarque: string;
  classes: Record<string, string[]>;
  parLettre: Record<string, Record<string, string>>;
  couleursClasse: Record<string, string[]>;
  sansClasse: Record<string, string[]>;
  arret: string[];
};
export const chargerClassesRegles = () => chargerJson<ClassesRegles>('classes-regles.json');
/** m : texte balisé de chaque mot balisé ; l : classes dont la balise est confirmée par la lettre voisine (règle de conversion). */
export type TajwidMots = { m: Record<string, string>; l: Record<string, string[]> };
const tajwidMots = new Map<number, Promise<TajwidMots | null>>();
export function chargerTajwidMots(n: number) {
  let p = tajwidMots.get(n);
  if (!p) { p = chargerJson<TajwidMots>(`tajwid-mots/${n}.json`); tajwidMots.set(n, p); }
  return p;
}
export type Balise = { cls: string; texte: string };
/** Découpe un mot balisé (« hu<rule class=ghunnah>mm</rule>a ») en ses parties balisées. */
export function lireBalises(t: string | undefined): Balise[] {
  // une balise interne « custom-… » (ex. alif maqsura) est retirée : seule la balise de règle compte
  t = t?.replace(/<rule class=custom-[a-z-]+>([^<]*)<\/rule>/g, '$1');
  return t ? [...t.matchAll(/<rule class=([a-z_]+)>([^<]*)<\/rule>/g)].map((m) => ({ cls: m[1], texte: m[2] })) : [];
}

// Pages du livre de Houdas (Bukhari en français) : images, chargées après vérification de l'empreinte.
const imagesHoudas = new Map<string, Promise<string | null>>();
export function imageHoudas(tome: number, page: number): Promise<string | null> {
  const k = `${tome}:${page}`;
  let p = imagesHoudas.get(k);
  if (!p) {
    p = chargerVerifie(`houdas/t${tome}/${page}.webp`).then((buf) => (buf ? URL.createObjectURL(new Blob([buf], { type: 'image/webp' })) : null));
    imagesHoudas.set(k, p);
  }
  return p;
}
