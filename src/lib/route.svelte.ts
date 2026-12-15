// Navigation par hash : #/page/50, #/marques, #/reglages, #/sources
class Route {
  chemin = $state(location.hash.slice(1) || '/');
  constructor() { addEventListener('hashchange', () => (this.chemin = location.hash.slice(1) || '/')); }
  aller(c: string) { location.hash = c; }
  /** Mot à mettre en évidence : #/page/2?mot=2:30:4 */
  get mot(): string | null {
    const m = /\?mot=(\d+:\d+:\d+)$/.exec(this.chemin);
    return m ? m[1] : null;
  }
  get page(): number | null {
    const m = /^\/page\/(\d+)(?:\?.*)?$/.exec(this.chemin);
    if (!m) return null;
    const n = Number(m[1]);
    return n >= 1 && n <= 604 ? n : null;
  }
}
export const route = new Route();
