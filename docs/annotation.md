# Mode Annotation

Un crayon dans la barre du lecteur (affichage « mushaf ») ouvre le mode Annotation : on dessine par-dessus la page, sans jamais toucher au texte.

## Fonctionnement

- **Activation** : interrupteur « Annotation » des réglages de lecture (à côté de Tajwid et Vocabulaire, combinable avec l'un ou l'autre) ou crayon de la barre du haut. Désactivé, les traits sont cachés ; activé, ils sont visibles et modifiables.
- **Outils** : main (défiler sans dessiner), stylo fin, feutre, surligneur, gomme ; 6 couleurs ; 3 épaisseurs ; boutons Annuler / Rétablir (grands, avec leur nom) ; effacer les traits de la page (deux touchers) ; page précédente / suivante.
- **Barre déplaçable** : on la tire par la poignée (trait en haut de la barre) ; le bouton « − » la réduit en bulle (outil et couleur visibles), qu'on tire aussi et qu'on touche pour rouvrir. Position et état gardés sur l'appareil (localStorage `coran-annotation-reglages`) ; ramenée dans l'écran si l'écran change de taille.
- **Formes nettes** : à la fin d'un tracé au stylo ou au feutre, garder le doigt immobile environ 0,7 s : une boucle devient une ellipse (cercle ou ovale), un trait devient une droite (qui suit encore le doigt avant de le lever).
- **Annuler à deux doigts** : toucher bref à deux doigts = annuler (écrans tactiles).
- **Surligneur** : toujours un trait droit (du début à la fin du geste) ; presque horizontal = parfaitement horizontal.
- **Gomme** : efface un trait entier quand on le touche. Elle n'agit que sur la couche d'annotation (un `<svg>` posé sur la page) : le texte du Coran n'est pas modifiable.
- **Marges** : en mode Annotation, la page se rétrécit un peu pour laisser une marge de chaque côté (de 2,2 rem à 9 rem selon l'écran). On peut écrire dedans. Les marges n'existent que mode activé.
- **Gestes** : un doigt, un stylet ou la souris dessinent ; deux doigts zooment (pincer). Le défilement se fait avec l'outil Main. Le balayage pour tourner la page est coupé pendant l'annotation.
- **Taille du texte** (réglages de lecture) : de 100 à 150 % de la largeur du mushaf. Agit seulement là où l'écran est plus large que la page (tablette, ordinateur) ; sur téléphone la page occupe déjà toute la largeur.
- **Passages surlignés** (Apprendre) : liste par page des versets touchés par un surlignage (références seulement, aucun texte copié).

## Données

- Clé IndexedDB `annotations`, incluse dans l'export / import. Format : `{ pages: { "12": [trait, …] }, supprimes: { id: date } }`.
- Un trait : `{ id, o: stylo|feutre|surligneur, c: #rrggbb, e: épaisseur, p: [x, y, …], d: date, vs?: ["2:5", …] }`. Les coordonnées sont en unités de page (1 = largeur de la page du mushaf), donc indépendantes de l'écran.
- **Compte** : les annotations sont dans la progression synchronisée (`annotations`), sans changement du serveur. Fusion sans perte (`src/lib/annotations.js`) ; un trait effacé est noté dans `supprimes` pour ne pas réapparaître depuis un autre appareil. La progression est limitée à 2 Mo côté serveur : au-delà de 1,8 Mo, les annotations restent sur l'appareil (message dans « Passages surlignés »).
- Tests : `node scripts/tester-annotations.mjs`.

## Position des traits et rotation de l'écran

Les traits sont dessinés dans un `<svg>` qui couvre exactement la page (repère unique : la page elle-même ; les traits des marges sortent de l'image grâce à `overflow: visible`). Une zone transparente, plus large, reçoit le doigt. Seule la hauteur de la page est mesurée ; elle est remesurée à chaque redimensionnement, rotation (`resize`, `orientationchange`, `visualViewport`) et chargement des polices. Les traits déjà enregistrés ne changent pas de format. Sous Chromium, un trait reste au même endroit du texte (écart < 0,001 largeur de page) en passant de portrait à paysage ; le défaut vu sur iPad n'a pas pu être reproduit hors de l'appareil.

## Limites connues

- Pas de texte tapé dans les marges (dessin à main levée seulement).
- Seul l'affichage « mushaf » est annotable, par choix de patrick (le tutoriel le précise ; pas le livre Tawbah ni arabe + français).
- Non testé sur iPhone / iPad réels : le pincement avec `touch-action: pinch-zoom` et le dessin au stylet sont à essayer.
