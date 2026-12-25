// État des annotations : traits de la personne par page, outils, annuler/rétablir. Enregistré sur l'appareil (IndexedDB, clé « annotations »)
// et envoyé avec la progression du compte (voir synchro.ts), donc retrouvé sur tous ses appareils.
import { lire, ecrire } from './db';
import { annotationsVides, assainirAnnotations, cloner, aDesTraitsEnMarge, COULEURS, type Annotations, type Trait } from './annotations';

export type OutilAnnot = 'main' | 'stylo' | 'feutre' | 'surligneur' | 'gomme';
const CLE_REGLAGES = 'coran-annotation-reglages';
type Action = { page: number; ajout?: Trait; efface?: Trait[] };

class Annot {
  /** Mode Annotation ouvert (barre d'outils visible, la page s'écrit). */
  actif = $state(false);
  outil = $state<OutilAnnot>('stylo');
  couleur = $state(COULEURS[0]);
  niveau = $state(1); // 0, 1 ou 2 : fin, moyen, large
  /** Afficher ou masquer les traits sur les pages (le masquage ne supprime rien). */
  visibles = $state(true);
  donnees = $state<Annotations>(annotationsVides());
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
      if (r.visibles === false) this.visibles = false;
    } catch { /* réglages illisibles : valeurs par défaut */ }
  }
  async charger() { this.donnees = assainirAnnotations(await lire('annotations', null)); }
  reglages() {
    localStorage.setItem(CLE_REGLAGES, JSON.stringify({ outil: this.outil === 'main' || this.outil === 'gomme' ? 'stylo' : this.outil, couleur: this.couleur, niveau: this.niveau, visibles: this.visibles }));
  }
  choisirOutil(o: OutilAnnot) { this.outil = o; this.reglages(); }
  choisirCouleur(c: string) { this.couleur = c; if (this.outil === 'main' || this.outil === 'gomme') this.outil = 'stylo'; this.reglages(); }
  choisirNiveau(n: number) { this.niveau = n; this.reglages(); }
  basculerVisibles(v: boolean) { this.visibles = v; this.reglages(); }

  traits(page: number): Trait[] { return this.donnees.pages[String(page)] ?? []; }
  /** Des traits sortent de la page (marges) : la page doit s'afficher avec ses marges pour qu'ils restent visibles. */
  enMarge(page: number) { return aDesTraitsEnMarge(this.traits(page)); }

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
