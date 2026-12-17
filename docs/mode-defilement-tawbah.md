# Mode défilement du livre Tawbah

## Ce que c'est

Dans Lecture, le bouton **« Défilement (Tawbah) »** (à côté de « Livre (Tawbah) ») affiche la sourate de la page courante en continu : les versets défilent, avec le texte français du livre Tawbah. Un clic sur le **petit numéro cerclé** à la fin d'une phrase ouvre la **note de bas de page** correspondante dans une petite fenêtre en bas de l'écran (bouton ✕ pour la fermer, lien « Voir la page n du livre » pour ouvrir l'image de la page). Le mode page par page (« Livre (Tawbah) », images) est inchangé.

## D'où vient le texte

D'une **lecture des images des pages du PDF** (reconnaissance de caractères française, tesseract 5, pages rendues à 400 dpi). La couche texte d'Acrobat (ClearScan) n'est plus utilisée. **Le sens n'est jamais modifié** :

1. `scripts/ocr-tawbah.py` lit chaque page ; les petits **renvois de notes** (chiffres en exposant collés aux mots) et les **numéros de versets** sont repérés par leur forme, leur taille et leur position, puis relus à part en chiffres seulement sur un rendu à 1200 dpi (ils sont effacés de l'image avant la lecture du texte, pour ne pas polluer les mots). Un numéro de verset n'est accepté que s'il est dans la liste des versets attendus de la page ; les mots à confiance faible sont relus une seconde fois, seuls.
2. `scripts/extraire-tawbah.mjs` range : découpage en versets, renvoi relié à la note **du même numéro de la même page** (la numérotation repart de 1 à chaque page), note qui déborde recollée à la page suivante. Un renvoi illisible n'est déduit que si la suite 1, 2, 3… ne laisse qu'un seul choix.
3. **Chaque mot douteux est signalé un par un** (souligné dans l'application) : le verset reste affiché. Un verset dont le numéro n'a pas été lu affiche un avertissement (« début ou fin incertain »). La translittération arabe (Ḥ ṭ ṣ ḍ ẓ ʿ ʾ, accents) et le symbole ﷺ font partie du jeu de caractères admis, ce ne sont pas des erreurs ; en revanche un point souscrit (que la lecture ne distingue pas) rend le mot douteux.
4. Corrections mécaniques, **toutes journalisées** : `)` lu à la place de `]` seulement s'il ferme un `[` resté ouvert (`docs/journal-corrections-crochets-2026-12-17.md`) ; mots collés séparés, mots coupés en fin de ligne recollés, apostrophes restituées (`docs/journal-corrections-segmentation-tawbah.md`).
5. Corrections de Patrick : fichier `sources/locales/tawbah-corrections-patrick.json` (voir « Relecture »), appliquées et consignées dans `docs/journal-corrections-patrick-tawbah.md`.

Les chiffres et la liste des passages douteux sont dans `docs/controle-tawbah.md` et `docs/controle-tawbah-detail.md`.

Reconstruire les données (le PDF reste hors du dépôt ; prérequis : pdftoppm, tesseract 5 avec le modèle `fra`, python3 avec numpy, scipy, opencv-python-headless, pillow) :

```
npm run donnees                                         # une fois, pour que les pages du mushaf existent
python3 scripts/ocr-tawbah.py "/chemin/vers/le-livre.pdf" /tmp/tawbah   # environ 1 h 10 sur 4 cœurs
node scripts/extraire-tawbah.mjs /tmp/tawbah            # assemble, contrôle, écrit sources/locales/tawbah-texte/
npm run donnees                                         # copie le résultat dans public/data/tawbah-texte/
```

## Relecture des passages douteux

`python3 scripts/relecture-tawbah.py /tmp/tawbah /dossier/relecture` produit des pages HTML : pour chaque lecture douteuse, le texte lu à côté de l'image de la page (cadre orange sur le mot), la raison du doute, et un champ de correction. Le bouton « Télécharger mes corrections » donne `tawbah-corrections-patrick.json` ; le placer dans `sources/locales/` puis relancer `extraire-tawbah.mjs`.

## Comment tester (téléphone ou PC)

1. `npm run build` puis `npx vite preview --port 4173`, ouvrir http://localhost:4173/.
2. Aller à la page 33 (#/page/33), toucher « Défilement (Tawbah) ». On arrive sur le verset 2:211.
3. Toucher le petit numéro après « Il lui soit parvenu » : la note 1 apparaît. Un mot douteux est souligné en orange ; un verset dont le numéro n'a pas été lu affiche un avertissement avec un lien vers l'image de la page.
4. Pour comparer : toucher « Livre (Tawbah) » : l'image de la même page, notes en bas.
5. Tester en largeur de téléphone : outils de développement du navigateur (F12), mode appareil, 400 px de large.
