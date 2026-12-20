# Écoute et bande de pages (retours d'un testeur)

- **Répétition** : le panneau « Écouter le Coran » propose « 1 (une seule fois) » par défaut ; « Sans fin » reste un choix.
- **Sourate de la page lue** : le bouton casque ouvre le panneau sur la sourate de la page affichée, du premier au dernier verset de cette sourate présents sur la page (d'après `versets.json`). Les ouvertures depuis un verset (« Boucle… ») gardent leur verset de départ.
- **Barre pendant l'écoute** (`MiniLecteur.svelte`) : verset précédent / suivant (si plusieurs versets), reculer de 5 s, lecture/pause, avancer de 5 s, arrêt. Les commandes de l'écran de verrouillage ont aussi reculer/avancer de 5 s (`seekbackward`, `seekforward`).
- **Bande de pages sur PC** : flèches de chaque côté (environ six pages par appui), molette de la souris pour faire défiler la bande, bouton « Début » (page 1) à côté du nom de la sourate.
- Non modifié : le sens du balayage sur téléphone (en attente d'une précision).
