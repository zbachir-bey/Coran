// Navigation par hash : #/page/50, #/marques, #/reglages, #/sources
// Au lancement, sans adresse précise, on arrive sur l'accueil (la reprise de lecture y est proposée).
if (location.hash.slice(1) === '' || location.hash === '#/') history.replaceState(null, '', location.pathname + location.search + '#/accueil');

class Route {
  chemin = $state(location.hash.slice(1) || '/');
  constructor() { addEventListener('hashchange', () => (this.chemin = location.hash.slice(1) || '/')); }
  aller(c: string) { location.hash = c; }
  /** Mot à mettre en évidence : #/page/2?mot=2:30:4 */
  get mot(): string | null {
    const m = /\?mot=(\d+:\d+:\d+)$/.exec(this.chemin);
    return m ? m[1] : null;
  }
  /** Livre de Houdas : #/houdas/2/150 (tome 2, page numérisée 150) */
  get houdas(): { tome: number; page: number } | null {
    const m = /^\/houdas\/([1-4])\/(\d+)$/.exec(this.chemin);
    return m ? { tome: Number(m[1]), page: Number(m[2]) } : null;
  }
  get page(): number | null {
    const m = /^\/page\/(\d+)(?:\?.*)?$/.exec(this.chemin);
    if (!m) return null;
    const n = Number(m[1]);
    return n >= 1 && n <= 604 ? n : null;
  }
}
export const route = new Route();
