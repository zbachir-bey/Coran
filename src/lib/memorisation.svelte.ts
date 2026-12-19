// Mode mémorisation (étape 6c) : la page du mushaf est effacée, les mots réapparaissent quand le suivi les a entendus.
// Rien n'est écrit ici : ce sont les mots du mushaf importé qui sont cachés puis montrés (clé « sourate:verset:mot »).
class Memorisation {
  actif = $state(false);
  indice = $state(false);
  /** Coup d'œil : montre toute la page un instant, sans compter d'erreur (bouton œil de la barre). */
  apercu = $state(false);
  /** Mots déjà entendus (affichés). */
  revele = $state<Record<string, true>>({});
  /** Mots en faute : clé → explication courte. */
  fautes = $state<Record<string, string>>({});
  /** Première lettre de chaque mot (pour l'indice), tirée du texte du mushaf : « sourate:verset » → lettres. */
  lettres = $state<Record<string, string[]>>({});

  demarrer(lettres: Record<string, string[]>) { this.actif = true; this.apercu = false; this.lettres = lettres; this.revele = {}; this.fautes = {}; }
  reveler(cle: string, mot: number) { if (!this.revele[`${cle}:${mot}`]) this.revele = { ...this.revele, [`${cle}:${mot}`]: true }; }
  reveleDe(cle: string) { const n = this.lettres[cle]?.length ?? 0; for (let i = 1; i <= n; i++) this.reveler(cle, i); }
  faute(cle: string, mot: number, texte: string) { this.fautes = { ...this.fautes, [`${cle}:${mot}`]: texte }; this.reveler(cle, mot); }
  /** Oublie ce qui a été fait à partir d'un verset (pour reprendre là). */
  effacerDepuis(sourate: number, verset: number) {
    const hors = (k: string) => { const [s, v] = k.split(':').map(Number); return s === sourate && v >= verset; };
    this.revele = Object.fromEntries(Object.entries(this.revele).filter(([k]) => !hors(k))) as Record<string, true>;
    this.fautes = Object.fromEntries(Object.entries(this.fautes).filter(([k]) => !hors(k)));
  }
  /** Réaffiche la page entière. */
  fin() { this.actif = false; this.apercu = false; this.revele = {}; this.fautes = {}; this.lettres = {}; }
  etat(cle: string, mot: number): 'montre' | 'masque' | 'faute' {
    if (!this.actif) return 'montre';
    if (this.fautes[`${cle}:${mot}`]) return 'faute';
    if (this.apercu) return 'montre';
    return this.revele[`${cle}:${mot}`] ? 'montre' : 'masque';
  }
  lettre(cle: string, mot: number): string | null { return this.indice ? (this.lettres[cle]?.[mot - 1] ?? null) : null; }
}
export const memo = new Memorisation();
