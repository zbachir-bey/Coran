// Stockage local (IndexedDB) : marque-pages, reprise de lecture, réglages.
// Tout reste sur l'appareil. Export et import en JSON.
import { assainir } from './synchro';

const NOM = 'coran';
const MAGASIN = 'kv';

function ouvrir(): Promise<IDBDatabase> {
  return new Promise((ok, ko) => {
    const rq = indexedDB.open(NOM, 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore(MAGASIN);
    rq.onsuccess = () => ok(rq.result);
    rq.onerror = () => ko(rq.error);
  });
}

export async function lire<T>(cle: string, defaut: T): Promise<T> {
  try {
    const db = await ouvrir();
    return await new Promise<T>((ok, ko) => {
      const rq = db.transaction(MAGASIN).objectStore(MAGASIN).get(cle);
      rq.onsuccess = () => ok(rq.result === undefined ? defaut : (rq.result as T));
      rq.onerror = () => ko(rq.error);
    });
  } catch { return defaut; }
}

export async function ecrire(cle: string, valeur: unknown): Promise<void> {
  try {
    const db = await ouvrir();
    await new Promise<void>((ok, ko) => {
      const tx = db.transaction(MAGASIN, 'readwrite');
      tx.objectStore(MAGASIN).put(valeur, cle);
      tx.oncomplete = () => ok();
      tx.onerror = () => ko(tx.error);
    });
  } catch { /* stockage indisponible : on continue sans sauvegarde */ }
}

export async function toutExporter(): Promise<string> {
  const db = await ouvrir();
  const sortie: Record<string, unknown> = {};
  await new Promise<void>((ok, ko) => {
    const rq = db.transaction(MAGASIN).objectStore(MAGASIN).openCursor();
    rq.onsuccess = () => {
      const c = rq.result;
      if (c) { sortie[String(c.key)] = c.value; c.continue(); } else ok();
    };
    rq.onerror = () => ko(rq.error);
  });
  return JSON.stringify({ application: 'coran', version: 1, donnees: sortie }, null, 2);
}

/** Valeurs acceptées pour chaque clé d'une sauvegarde : tout ce qui n'a pas la bonne forme est ignoré (rien n'est deviné). */
const estObjet = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const PALETTE_COULEUR = /^#[0-9a-fA-F]{6}$/;

function assainirReglages(brut: unknown): Record<string, unknown> | null {
  if (!estObjet(brut)) return null;
  const r: Record<string, unknown> = {};
  if (brut.version === 2) r.version = 2;
  if (typeof brut.affichage === 'string' && ['mushaf', 'verset', 'livre', 'defilement'].includes(brut.affichage)) r.affichage = brut.affichage;
  if (typeof brut.mode === 'string' && ['tajwid', 'vocabulaire'].includes(brut.mode)) r.mode = brut.mode;
  if (typeof brut.couleurAppris === 'string' && PALETTE_COULEUR.test(brut.couleurAppris)) r.couleurAppris = brut.couleurAppris;
  if (typeof brut.palette === 'string' && /^[a-z0-9-]{1,40}$/.test(brut.palette)) r.palette = brut.palette;
  return r;
}

function assainirBilans(brut: unknown): unknown[] | null {
  if (!Array.isArray(brut)) return null;
  const nb = (x: unknown) => typeof x === 'number' && Number.isFinite(x);
  return brut.slice(0, 50).filter((b): b is Record<string, unknown> =>
    estObjet(b) && typeof b.date === 'string' && nb(b.sourate) && nb(b.de) && nb(b.a) && nb(b.mots) && nb(b.justes) && Array.isArray(b.fautes)
  ).map((b) => ({
    date: String(b.date).slice(0, 40), sourate: b.sourate, de: b.de, a: b.a, mots: b.mots, justes: b.justes,
    fautes: (b.fautes as unknown[]).slice(0, 500).filter((f): f is Record<string, unknown> => estObjet(f) && typeof f.cle === 'string' && nb(f.mot) && typeof f.texte === 'string')
      .map((f) => ({ cle: String(f.cle).slice(0, 20), mot: f.mot, texte: String(f.texte).slice(0, 100) })),
    ...(Array.isArray(b.surs) ? { surs: (b.surs as unknown[]).filter((x): x is string => typeof x === 'string').slice(0, 500).map((x) => x.slice(0, 20)) } : {}),
  }));
}

/** Les clés de progression passent par le même assainissement que les données reçues du serveur (synchro.ts). */
const CLES_PROGRESSION: Record<string, keyof ReturnType<typeof assainir>> = {
  vocabulaire: 'vocabulaire', 'versets-connus': 'versets', marques: 'marques', reprise: 'reprise', 'traductions-perso': 'perso',
};

export async function toutImporter(texte: string): Promise<void> {
  const obj = JSON.parse(texte);
  if (obj?.application !== 'coran' || !estObjet(obj.donnees)) throw new Error('Fichier non reconnu');
  const d = obj.donnees;
  const propre = assainir({ version: 1, vocabulaire: d['vocabulaire'], versets: d['versets-connus'], marques: d['marques'], reprise: d['reprise'], perso: d['traductions-perso'] });
  const aEcrire: [string, unknown][] = [];
  for (const [cle, champ] of Object.entries(CLES_PROGRESSION)) if (Object.hasOwn(d, cle)) aEcrire.push([cle, propre[champ]]);
  if (Object.hasOwn(d, 'reglages')) { const r = assainirReglages(d['reglages']); if (r) aEcrire.push(['reglages', r]); }
  if (Object.hasOwn(d, 'memo-bilans')) { const b = assainirBilans(d['memo-bilans']); if (b) aEcrire.push(['memo-bilans', b]); }
  if (typeof d['ecoute-recitant'] === 'string' && /^[a-z0-9_-]{1,30}$/i.test(d['ecoute-recitant'])) aEcrire.push(['ecoute-recitant', d['ecoute-recitant']]);
  if (['auto', 'lite', 'full'].includes(d['recitation-installee'] as string)) aEcrire.push(['recitation-installee', d['recitation-installee']]);
  for (const cle of ['recitation-regles-vues', 'memo-indice']) if (typeof d[cle] === 'boolean') aEcrire.push([cle, d[cle]]);
  for (const [k, v] of aEcrire) await ecrire(k, v);
}
