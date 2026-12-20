# Ouverture d'une sourate en « arabe + français »

- **Cause** : ce mode affiche les versets d'une page du mushaf. Une sourate qui commence en milieu de page (Al-Mutaffifin, page 587 : la page commence par Al-Infitar, versets 82:1 à 82:19) s'ouvrait donc en haut de la page, sur la fin de la sourate précédente.
- **Correctif** : le verset visé (`barres.cible`, premier verset de la sourate ou verset choisi dans une recherche) est placé en haut de l'écran à l'ouverture. Un titre (nom arabe et nom français, tels que dans `sourates.json`) marque le début de chaque sourate dans la liste de versets.
- **En-tête du lecteur** : le nom de la sourate se raccourcit avant le numéro de page ; sur téléphone, avec le bouton « Arabe seul », seul le numéro de page est gardé (le nom est dans le titre de la sourate).
- Vérifié : Al-Mutaffifin (83:1 en haut), Al-Kahf (18:1), Al-Baqarah et Al-Ikhlas (début de page).
