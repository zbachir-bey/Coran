# Onglet Lire et écran d'accueil (partie A)

## Lire
- Petite étagère en haut (Tawbah, Mushaf), liste des sourates en dessous, regroupées par juz (le juz d'une sourate est celui de son verset 1, d'après `versets.json`).
- Recherche : nom, numéro, arabe, ou `2:255` (bouton « Aller au verset »).
- Mecquoise / Médinoise : champ `revelation_place` de Quran Foundation (`chapitres.json`, source déjà vérifiée par empreinte), recopié tel quel dans `sourates.json` (champ `lieu`).
- Toucher une sourate : affichage verset par verset (arabe + français, Hamidullah, tafsir, écoute du verset). Le retour à « arabe seul » (page du mushaf) vient en partie B.
- Toucher un livre : le livre se présente puis s'ouvre ; le canevas passe en plein écran sans changer de nœud (pas de saut).

## Livre 3D
- Dos du Mushaf redessiné d'après la photo de la couverture (bandes d'arabesques dorées, cartouche central).
- Ouverture en deux temps : la couverture pivote, puis la caméra s'approche de la page de droite ; la face de la page prend la couleur de fond du lecteur.
- Caméra presque constante entre l'étagère et la couverture ; le livre choisi avance puis se pose.

## Accueil
- Plus de liste de tous les juz ni de toutes les sourates (c'est dans Lire).
- Reprise de lecture, anneau de progression, marque-pages.
- « En cours d'apprentissage » : jusqu'à 3 juz et 3 sourates déjà entamés, avec pourcentage de versets connus.
- Mots : mots appris, part des mots du Coran connus, 100 mots les plus fréquents, accès au quiz.

## Partie B (à suivre)
Réglages propres à chaque livre, sélecteur de pages en bas, balayage pour tourner les pages, notes de Tawbah en simple numéro coloré, lien « Voir la page » sous les passages douteux.
