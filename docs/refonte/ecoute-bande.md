# Écoute et bande de pages (retours d'un testeur)

- **Répétition** : le panneau « Écouter le Coran » propose « 1 (une seule fois) » par défaut ; « Sans fin » reste un choix.
- **Sourate de la page lue** : le bouton casque ouvre le panneau sur la sourate de la page affichée, du premier au dernier verset de cette sourate présents sur la page (d'après `versets.json`). Les ouvertures depuis un verset (« Boucle… ») gardent leur verset de départ.
- **Barre pendant l'écoute** (`MiniLecteur.svelte`) : verset précédent / suivant (si plusieurs versets), reculer de 5 s, lecture/pause, avancer de 5 s, arrêt. Les commandes de l'écran de verrouillage ont aussi reculer/avancer de 5 s (`seekbackward`, `seekforward`).
- **Bande de pages sur PC** : flèches de chaque côté (environ six pages par appui), molette de la souris pour faire défiler la bande, bouton « Début » (page 1) à côté du nom de la sourate.
- Non modifié : le sens du balayage sur téléphone (en attente d'une précision).

## Barres du bas sans superposition (retour de Patrick sur la PR 49)
- Pile fixe, du bas vers le haut : barre des onglets, barre d'écoute (si une écoute est en cours), bande de pages. Chaque élément a sa hauteur ; la bande monte de la hauteur de la barre d'écoute (`--decalage`).
- Quand les barres se masquent (toucher dans le vide), il ne reste que la barre d'écoute, descendue à la place des onglets ; un toucher fait tout réapparaître.
- Le nom de la sourate n'est plus dans la bande : il est dans l'en-tête (« Al-Fatihah · Page 1 »). La bande ne garde que la ligne de pages : bouton Début à droite, flèche vers les pages suivantes à gauche, molette de la souris.
- Boutons Écouter et Micro : ils montent au-dessus de la bande de pages dès qu'on est dans le lecteur, quelle que soit l'adresse (avant, seule l'adresse `#/page/N` les faisait monter : à l'ouverture sur la reprise de lecture, le micro restait caché derrière la bande).
