// Stockage local (IndexedDB) : marque-pages, reprise de lecture, réglages.
// Tout reste sur l'appareil. Export et import en JSON.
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

export async function toutImporter(texte: string): Promise<void> {
  const obj = JSON.parse(texte);
  if (obj?.application !== 'coran' || typeof obj.donnees !== 'object') throw new Error('Fichier non reconnu');
  for (const [k, v] of Object.entries(obj.donnees)) await ecrire(k, v);
}
