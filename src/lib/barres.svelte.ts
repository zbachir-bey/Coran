// Barres du lecteur plein écran (en-tête, pages, barre des onglets) : un toucher dans le vide les masque ou les rappelle.
class Barres {
  visibles = $state(true);
  basculer() { this.visibles = !this.visibles; }
}
export const barres = new Barres();
