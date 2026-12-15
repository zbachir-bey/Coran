// Accès aux données importées (public/data/). Une donnée absente ou dont l'empreinte
// ne correspond pas est signalée par null : l'interface affiche alors « non disponible ».
// Le format sera figé après l'ouverture des sources (voir sources/manifest.json).
const base = new URL('./data/', document.baseURI).href;

export async function chargerJson<T>(chemin: string): Promise<T | null> {
  try {
    const rep = await fetch(base + chemin);
    if (!rep.ok) return null;
    return (await rep.json()) as T;
  } catch { return null; }
}

export async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
