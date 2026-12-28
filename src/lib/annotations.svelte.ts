// État des annotations : traits de la personne par page, outils, annuler/rétablir. Enregistré sur l'appareil (IndexedDB, clé « annotations »)
// et envoyé avec la progression du compte (voir synchro.ts), donc retrouvé sur tous ses appareils.
import { lire, ecrire } from './db';
import { annotationsVides, assainirAnnotations, cloner, COULEURS, type Annotations, type Trait } from './annotations';

export type OutilAnnot = 'main' | 'stylo' | 'feutre' | 'surligneur' | 'gomme';
const CLE_REGLAGES = 'coran-annotation-reglages';
type Action = { page: number; ajout?: Trait; efface?: Trait[] };

class Annot {
  /** Mode Annotation ouvert (barre d'outils visible, la page s'écrit). */
  actif = $state(false);
  outil = $state<OutilAnnot>('stylo');
  couleur = $state(COULEURS[0]);
  niveau = $state(1); // 0, 1 ou 2 : fin, moyen, large
  donnees = $state<Annotations>(annotationsVides());
  /** Barre d'outils : réduite en bulle, et position choisie (centre, en part de l'écran) ; null = en bas, position d'origine. */
  barreReduite = $state(false);
  barrePos = $state<{ x: number; y: number } | null>(null);
  /** Trop d'annotations pour le compte (limite du serveur) : elles restent sur l'appareil et dans l'export. */
  tropGros = $state(false);
  private pile: Action[] = [];
  private refaits: Action[] = [];
  /** Nombre d'actions annulables / rétablissables (pour griser les boutons). */
  peutAnnuler = $state(false);
  peutRefaire = $state(false);
  private minuteur: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    try {
      const r = JSON.parse(localStorage.getItem(CLE_REGLAGES) ?? '{}');
      if (['stylo', 'feutre', 'surligneur'].includes(r.outil)) this.outil = r.outil;
      if (COULEURS.includes(r.couleur)) this.couleur = r.couleur;
      if ([0, 1, 2].includes(r.niveau)) this.niveau = r.niveau;
      if (r.barreReduite === true) this.barreReduite = true;
      if (r.barrePos && typeof r.barrePos.x === 'number' && typeof r.barrePos.y === 'number' && r.barrePos.x >= 0 && r.barrePos.x <= 1 && r.barrePos.y >= 0 && r.barrePos.y <= 1) this.barrePos = { x: r.barrePos.x, y: r.barrePos.y };
    } catch { /* réglages illisibles : valeurs par défaut */ }
  }
  async charger() { this.donnees = assainirAnnotations(await lire('annotations', null)); }
  reglages() {
    localStorage.setItem(CLE_REGLAGES, JSON.stringify({ outil: this.outil === 'main' || this.outil === 'gomme' ? 'stylo' : this.outil, couleur: this.couleur, niveau: this.niveau, barreReduite: this.barreReduite, barrePos: this.barrePos }));
  }
  choisirOutil(o: OutilAnnot) { this.outil = o; this.reglages(); }
  choisirCouleur(c: string) { this.couleur = c; if (this.outil === 'main' || this.outil === 'gomme') this.outil = 'stylo'; this.reglages(); }
  reduireBarre(v: boolean) { this.barreReduite = v; this.reglages(); }
  placerBarre(p: { x: number; y: number } | null) { this.barrePos = p; this.reglages(); }
  choisirNiveau(n: number) { this.niveau = n; this.reglages(); }

  /** Page de la dernière action annulable (pour y revenir avant d'annuler). */
  get pageDerniere(): number | null { return this.pile.length ? this.pile[this.pile.length - 1].page : null; }
  traits(page: number): Trait[] { return this.donnees.pages[String(page)] ?? []; }

  private sauver() {
    clearTimeout(this.minuteur);
    this.minuteur = setTimeout(() => { void ecrire('annotations', $state.snapshot(this.donnees)); }, 400);
  }
  private majBoutons() { this.peutAnnuler = this.pile.length > 0; this.peutRefaire = this.refaits.length > 0; }
  private poser(page: number, t: Trait) {
    const cle = String(page);
    this.donnees = { ...this.donnees, pages: { ...this.donnees.pages, [cle]: [...(this.donnees.pages[cle] ?? []), t] } };
  }
  private retirer(page: number, ids: string[]) {
    const cle = String(page), d = Date.now();
    const reste = (this.donnees.pages[cle] ?? []).filter((t) => !ids.includes(t.id));
    const pages = { ...this.donnees.pages };
    if (reste.length) pages[cle] = reste; else delete pages[cle];
    const supprimes = { ...this.donnees.supprimes };
    for (const id of ids) supprimes[id] = d;
    this.donnees = { pages, supprimes };
  }
  ajouter(page: number, t: Trait) {
    this.poser(page, t); this.pile.push({ page, ajout: t }); this.refaits = []; this.majBoutons(); this.sauver();
  }
  effacer(page: number, ids: string[]) {
    const traits = this.traits(page).filter((t) => ids.includes(t.id));
    if (!traits.length) return;
    this.retirer(page, ids); this.pile.push({ page, efface: traits }); this.refaits = []; this.majBoutons(); this.sauver();
  }
  effacerPage(page: number) { this.effacer(page, this.traits(page).map((t) => t.id)); }
  /** Annule la dernière action. Un trait rétabli reçoit un nouvel identifiant (l'ancien est déjà « supprimé » sur les autres appareils). */
  annuler(): number | null {
    const a = this.pile.pop();
    if (!a) return null;
    if (a.ajout) { this.retirer(a.page, [a.ajout.id]); this.refaits.push(a); }
    else if (a.efface) {
      const neufs = a.efface.map(cloner);
      for (const t of neufs) this.poser(a.page, t);
      this.refaits.push({ page: a.page, efface: neufs });
    }
    this.majBoutons(); this.sauver();
    return a.page;
  }
  refaire(): number | null {
    const a = this.refaits.pop();
    if (!a) return null;
    if (a.ajout) { const t = cloner(a.ajout); this.poser(a.page, t); this.pile.push({ page: a.page, ajout: t }); }
    else if (a.efface) { this.retirer(a.page, a.efface.map((t) => t.id)); this.pile.push(a); }
    this.majBoutons(); this.sauver();
    return a.page;
  }
  /** Remplace tout (après fusion avec le compte ou « récupérer »). L'historique d'annulation est vidé. */
  appliquer(a: Annotations) {
    this.donnees = assainirAnnotations(a); this.pile = []; this.refaits = []; this.majBoutons();
    void ecrire('annotations', $state.snapshot(this.donnees));
  }
}
export const annot = new Annot();
