import { lire, ecrire } from './db';
import type { Progression } from './synchro';
import { annot } from './annotations.svelte';
import { PALETTE_DEFAUT, PALETTES, paletteValide } from './palette';

export type Theme = 'clair' | 'sombre';
export type Affichage = 'mushaf' | 'verset' | 'livre' | 'defilement';
export type Mode = 'lecture' | 'tajwid' | 'vocabulaire';
/** Un lemme appris : boîte de révision (0 à 4), date d'apprentissage et prochaine révision (ms). */
export type Appris = { date: number; boite: number; prochaine: number; bon: number; faux: number };
/** Traduction personnelle d'un lemme sans sens français publié : écrite par la personne, jamais une source. */
export type Perso = { texte: string; date: number };
export type Marque = { page: number; verset?: string; date: number };

class Etat {
  affichage = $state<Affichage>('mushaf');
  mode = $state<Mode>('lecture');
  palette = $state(PALETTE_DEFAUT); // palette de couleurs de l'application (src/lib/palettes.js)
  couleurAppris = $state('#1b7f3b'); // couleur des mots appris (mode Vocabulaire)
  appris = $state<Record<string, Appris>>({}); // clé = lemme du corpus de Leeds
  perso = $state<Record<string, Perso>>({}); // clé = lemme ; sur l'appareil seulement
  marques = $state<Marque[]>([]);
  reprise = $state<{ page: number; date?: number } | null>(null);
  /** Versets que la personne connaît ou a mémorisés (clé « sourate:verset » → date). Donnée à part des mots appris ; incluse dans l'export. */
  versets = $state<Record<string, number>>({});
  /** Largeur du texte du mushaf, de 1 (normal) à 1.5 : agit là où l'écran est plus large que la page (tablette, ordinateur). */
  echelleTexte = $state(1);
  pret = $state(false);
  /** Thème de la palette choisie (clair ou sombre) : sert au choix des couleurs du tajwid. */
  get themeEffectif(): Theme { return PALETTES.find((x) => x.id === this.palette)?.sombre ? 'sombre' : 'clair'; }

  async charger() {
    const reglages = await lire<{ version?: number; theme?: Theme; affichage?: Affichage; mode?: Mode; couleurInconnu?: string; couleurAppris?: string; palette?: string; echelle?: number }>('reglages', {});
    if (reglages.affichage === 'mushaf' || reglages.affichage === 'verset' || reglages.affichage === 'livre' || reglages.affichage === 'defilement') this.affichage = reglages.affichage;
    if (reglages.mode === 'tajwid' || reglages.mode === 'vocabulaire') this.mode = reglages.mode;
    if (typeof reglages.echelle === 'number' && reglages.echelle >= 1 && reglages.echelle <= 1.5) this.echelleTexte = reglages.echelle;
    if (reglages.couleurAppris) this.couleurAppris = reglages.couleurAppris;
    // Réglages d'avant la version 2 : « Classique » n'est plus la palette de départ (c'est le bleu roi). Un ancien thème Sombre devient « Classique » sombre.
    if (reglages.version !== 2) {
      if (reglages.palette && reglages.palette !== 'defaut' && paletteValide(reglages.palette)) this.palette = reglages.palette;
    } else if (paletteValide(reglages.palette)) this.palette = reglages.palette;
    this.appris = await lire<Record<string, Appris>>('vocabulaire', {});
    this.perso = await lire<Record<string, Perso>>('traductions-perso', {});
    this.marques = await lire<Marque[]>('marques', []);
    this.reprise = await lire('reprise', null);
    this.versets = await lire<Record<string, number>>('versets-connus', {});
    await annot.charger();
    this.pret = true;
  }
  sauverReglages() {
    ecrire('reglages', { version: 2, affichage: this.affichage, mode: this.mode, couleurAppris: this.couleurAppris, palette: this.palette, echelle: this.echelleTexte });
  }
  changerAffichage(a: Affichage) { this.affichage = a; this.sauverReglages(); }
  changerMode(m: Mode) { this.mode = m; this.sauverReglages(); }
  changerPalette(p: string) { if (paletteValide(p)) { this.palette = p; this.sauverReglages(); } }
  changerEchelle(x: number) { this.echelleTexte = Math.min(1.5, Math.max(1, Math.round(x * 20) / 20)); this.sauverReglages(); }
  changerCouleurAppris(c: string) { this.couleurAppris = c; this.sauverReglages(); }
  connait(cle: string) { return cle in this.appris; }
  /** « Je connais ce mot » : tous les mots du même lemme prennent la couleur. */
  apprendre(cle: string) {
    if (this.connait(cle)) return;
    const maintenant = Date.now();
    this.appris = { ...this.appris, [cle]: { date: maintenant, boite: 0, prochaine: maintenant + 86400000, bon: 0, faux: 0 } };
    this.sauverVocabulaire();
  }
  oublier(cle: string) {
    const { [cle]: _, ...reste } = this.appris;
    this.appris = reste;
    this.sauverVocabulaire();
  }
  /** Traduction personnelle : texte vide = suppression. L'appelant vérifie qu'aucun sens français n'est publié. */
  definirPerso(cle: string, texte: string) {
    const t = texte.trim().slice(0, 200);
    const { [cle]: _, ...reste } = this.perso;
    this.perso = t ? { ...reste, [cle]: { texte: t, date: Date.now() } } : reste;
    ecrire('traductions-perso', $state.snapshot(this.perso));
  }
  /** Résultat d'une révision : bonne réponse = boîte suivante, erreur = retour à la première boîte. */
  noterReponse(cle: string, juste: boolean, intervallesJours: number[]) {
    const a = this.appris[cle];
    if (!a) return;
    const boite = juste ? Math.min(a.boite + 1, intervallesJours.length - 1) : 0;
    this.appris = { ...this.appris, [cle]: { ...a, boite, prochaine: Date.now() + intervallesJours[boite] * 86400000, bon: a.bon + (juste ? 1 : 0), faux: a.faux + (juste ? 0 : 1) } };
    this.sauverVocabulaire();
  }
  /** Versets connus (mémorisés) : progression de l'accueil. */
  connaitVerset(cle: string) { return cle in this.versets; }
  /** Marque ou retire un ensemble de versets d'un coup (un verset, une page). */
  definirVersets(cles: string[], connu: boolean) {
    const copie = { ...this.versets };
    const maintenant = Date.now();
    for (const c of cles) { if (connu) copie[c] ??= maintenant; else delete copie[c]; }
    this.versets = copie;
    ecrire('versets-connus', $state.snapshot(this.versets));
  }
  sauverVocabulaire() { ecrire('vocabulaire', $state.snapshot(this.appris)); }
  noterPage(page: number) { const r = { page, date: Date.now() }; this.reprise = r; ecrire('reprise', r); }
  /** Instantané de la progression (ce qui peut être synchronisé avec un compte). */
  progression(): Progression {
    return { version: 1, vocabulaire: $state.snapshot(this.appris), versets: $state.snapshot(this.versets), marques: $state.snapshot(this.marques), reprise: $state.snapshot(this.reprise), perso: $state.snapshot(this.perso), annotations: $state.snapshot(annot.donnees) };
  }
  /** Remplace la progression de l'appareil (après fusion ou « récupérer depuis le compte ») et l'enregistre. */
  appliquerProgression(p: Progression) {
    this.appris = p.vocabulaire; this.versets = p.versets; this.marques = p.marques; this.reprise = p.reprise; this.perso = p.perso;
    if (p.annotations) annot.appliquer(p.annotations);
    ecrire('vocabulaire', $state.snapshot(this.appris)); ecrire('versets-connus', $state.snapshot(this.versets));
    ecrire('marques', $state.snapshot(this.marques)); ecrire('reprise', $state.snapshot(this.reprise)); ecrire('traductions-perso', $state.snapshot(this.perso));
  }
  estMarquee(page: number) { return this.marques.some((m) => m.page === page); }
  basculerMarque(page: number) {
    this.marques = this.estMarquee(page)
      ? this.marques.filter((m) => m.page !== page)
      : [...this.marques, { page, date: Date.now() }].sort((a, b) => a.page - b.page);
    ecrire('marques', $state.snapshot(this.marques));
  }
}
export const etat = new Etat();
