// Accès aux données importées (public/data/). Chaque fichier est revérifié dans le navigateur :
// son empreinte SHA-256 doit correspondre à celle de integrite.json. Une donnée absente ou dont
// l'empreinte ne correspond pas est signalée par null : l'interface affiche alors « non disponible ».
const base = new URL('./data/', document.baseURI).href;

export async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

let integrite: Promise<Record<string, string> | null> | null = null;
function empreintes() {
  integrite ??= fetch(base + 'integrite.json').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  return integrite;
}

/** Télécharge un fichier et le renvoie seulement si son empreinte est celle attendue. */
export async function chargerVerifie(chemin: string): Promise<ArrayBuffer | null> {
  try {
    const [rep, attendues] = await Promise.all([fetch(base + chemin), empreintes()]);
    if (!rep.ok || !attendues || !attendues[chemin]) return null;
    const buf = await rep.arrayBuffer();
    return (await sha256Hex(buf)) === attendues[chemin] ? buf : null;
  } catch { return null; }
}

export async function chargerJson<T>(chemin: string): Promise<T | null> {
  const buf = await chargerVerifie(chemin);
  if (!buf) return null;
  try { return JSON.parse(new TextDecoder().decode(buf)) as T; } catch { return null; }
}

// Polices du mushaf : une par page (p1 à p604), chargées à la demande après vérification.
const polices = new Map<string, Promise<boolean>>();
export function chargerPolice(nom: string, fichier: string): Promise<boolean> {
  let p = polices.get(nom);
  if (!p) {
    p = chargerVerifie(`polices/${fichier}`).then(async (buf) => {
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
export const policePage = (n: number) => chargerPolice(`p${n}`, `p${n}.woff2`);
export const policeNomsSourates = () => chargerPolice('noms-sourates', 'sura_names.woff2');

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
