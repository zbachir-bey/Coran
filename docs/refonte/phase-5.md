# Refonte du design : phase 5 (bibliothèque 3D)

L'onglet **Lire** ouvre maintenant la bibliothèque (`#/bibliotheque`) : une étagère en verre avec les deux vrais livres de l'application, dos visibles.

## Parcours

1. Étagère : Tawbah et Mushaf côte à côte, de dos. Toucher un livre (ou le bouton portant son nom) le sort du rang et le présente de face.
2. « Ouvrir » : la couverture s'ouvre, la scène s'estompe, le lecteur s'ouvre à la page de reprise (ou à la page 1).
   - Mushaf → affichage « Mushaf » ; Tawbah → affichage « Livre (Tawbah) ». Les autres affichages (Arabe + français, Défilement Tawbah) restent dans les réglages de lecture.
3. « Remettre sur l'étagère » ou toucher le vide : retour à l'étagère. Aucune rotation libre du livre.

« Reprendre la lecture » (Accueil) et l'ouverture de l'application ouvrent toujours le lecteur directement, sans passer par la bibliothèque.

## Technique

- three.js 0.170 (MIT), chargé à la demande (`src/lib/biblio3d.ts`, morceau séparé de ~122 Ko compressé) : l'application n'en paie pas le poids tant qu'on n'ouvre pas la bibliothèque.
- Les livres sont des objets 3D construits par le code ; les couvertures sont les images fournies (`src/assets/livres/`), le dos reprend le titre / le médaillon de la couverture. Aucun texte n'est écrit par l'application sur les livres.
- Sans WebGL (ou en cas d'erreur), la bibliothèque affiche deux cartes avec la couverture et un bouton « Ouvrir ». « Réduire les animations » raccourcit les mouvements.
- Mention « ce livre n'est pas une édition officielle » (pastille noire) ; crédits three.js et couvertures dans Sources.

## Pas encore fait

Double page plein écran avec feuillets qui se tournent sur PC, Tawbah en deux pages (français / arabe) : phase 6. Le lecteur reste en HTML (texte net, mots cliquables).
