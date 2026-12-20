// Barres du lecteur plein écran (en-tête, pages, barre des onglets) : un toucher dans le vide les masque ou les rappelle.
class Barres {
  visibles = $state(true);
  /** Une feuille du bas (récitation, écoute) est ouverte : la pastille des pages s'efface pour ne pas la recouvrir. */
  feuille = $state(false);
  /** Le lecteur a été ouvert depuis une sourate (et non depuis un livre de l'étagère) : on propose alors de passer de « arabe + français » à « arabe seul ». */
  depuisSourate = $state(false);
  basculer() { this.visibles = !this.visibles; }
}
export const barres = new Barres();
