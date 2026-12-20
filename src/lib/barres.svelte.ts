// Barres du lecteur plein écran (en-tête, pages, barre des onglets) : un toucher dans le vide les masque ou les rappelle.
class Barres {
  visibles = $state(true);
  /** Une feuille du bas (récitation, écoute) est ouverte : la pastille des pages s'efface pour ne pas la recouvrir. */
  feuille = $state(false);
  /** Le lecteur a été ouvert depuis une sourate (et non depuis un livre de l'étagère) : on propose alors de passer de « arabe + français » à « arabe seul ». */
  depuisSourate = $state(false);
  /** Verset à montrer en haut à l'ouverture du lecteur verset par verset (début d'une sourate qui commence en milieu de page, ou verset d'un résultat de recherche). */
  cible = $state<string | null>(null);
  /** Sourate ouverte depuis la liste des sourates : le lecteur verset par verset n'affiche que ses versets (rien de la sourate voisine sur la même page). */
  sourate = $state<number | null>(null);
  /** Liste des sourates (onglet Lire) : position de défilement et texte cherché au moment d'ouvrir une sourate, pour y revenir au retour. */
  positionListe = $state<number | null>(null);
  rechercheListe = $state('');
  basculer() { this.visibles = !this.visibles; }
}
export const barres = new Barres();
