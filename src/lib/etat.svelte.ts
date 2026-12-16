import { lire, ecrire } from './db';

export type Theme = 'clair' | 'sombre';
export type Affichage = 'mushaf' | 'verset' | 'livre';
export type Mode = 'lecture' | 'tajwid';
export type Marque = { page: number; verset?: string; date: number };

class Etat {
  theme = $state<Theme>('clair');
  affichage = $state<Affichage>('mushaf');
  mode = $state<Mode>('lecture'); // « Vocabulaire » arrive à l'étape 4
  couleurInconnu = $state('#2f6fb0'); // utilisé à l'étape 4 (vocabulaire)
  marques = $state<Marque[]>([]);
  reprise = $state<{ page: number } | null>(null);
  pret = $state(false);

  async charger() {
    const reglages = await lire<{ theme?: Theme; affichage?: Affichage; mode?: Mode; couleurInconnu?: string }>('reglages', {});
    if (reglages.theme) this.theme = reglages.theme;
    else if (matchMedia('(prefers-color-scheme: dark)').matches) this.theme = 'sombre';
    if (reglages.affichage === 'mushaf' || reglages.affichage === 'verset' || reglages.affichage === 'livre') this.affichage = reglages.affichage;
    if (reglages.mode === 'tajwid') this.mode = 'tajwid';
    if (reglages.couleurInconnu) this.couleurInconnu = reglages.couleurInconnu;
    this.marques = await lire<Marque[]>('marques', []);
    this.reprise = await lire('reprise', null);
    this.pret = true;
  }
  sauverReglages() {
    ecrire('reglages', { theme: this.theme, affichage: this.affichage, mode: this.mode, couleurInconnu: this.couleurInconnu });
  }
  changerTheme(t: Theme) { this.theme = t; this.sauverReglages(); }
  changerAffichage(a: Affichage) { this.affichage = a; this.sauverReglages(); }
  changerMode(m: Mode) { this.mode = m; this.sauverReglages(); }
  noterPage(page: number) { this.reprise = { page }; ecrire('reprise', { page }); }
  estMarquee(page: number) { return this.marques.some((m) => m.page === page); }
  basculerMarque(page: number) {
    this.marques = this.estMarquee(page)
      ? this.marques.filter((m) => m.page !== page)
      : [...this.marques, { page, date: Date.now() }].sort((a, b) => a.page - b.page);
    ecrire('marques', $state.snapshot(this.marques));
  }
}
export const etat = new Etat();
