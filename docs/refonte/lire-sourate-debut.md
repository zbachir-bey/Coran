# Ouverture d'une sourate en « arabe + français »

- **Cause** : ce mode affiche les versets d'une page du mushaf. Une sourate qui commence en milieu de page (Al-Mutaffifin, page 587 : la page commence par Al-Infitar, versets 82:1 à 82:19) s'ouvrait donc en haut de la page, sur la fin de la sourate précédente.
- **Correctif** : le verset visé (`barres.cible`, premier verset de la sourate ou verset choisi dans une recherche) est placé en haut de l'écran à l'ouverture. Un titre (nom arabe et nom français, tels que dans `sourates.json`) marque le début de chaque sourate dans la liste de versets.
- **En-tête du lecteur** : le nom de la sourate se raccourcit avant le numéro de page ; sur téléphone, avec le bouton « Arabe seul », seul le numéro de page est gardé (le nom est dans le titre de la sourate).
- Vérifié : Al-Mutaffifin (83:1 en haut), Al-Kahf (18:1), Al-Baqarah et Al-Ikhlas (début de page).

## Complément : basmala, titre et défilement fiable (même jour)
- **Titre et basmala** : au début de chaque sourate, le titre dessiné par la police des noms de sourates du mushaf, le nom français (`sourates.json`), puis la basmala centrée, sans traduction et sans numéro. Elle est celle du verset 1:1 avec les glyphes de la page 1, comme dans la page du mushaf ; absente pour Al-Fatiha (c'est son verset 1) et At-Tawba.
- **Défilement** : sur iPhone (Safari n'a pas d'ancrage de défilement), la hauteur du contenu au-dessus du verset visé pouvait encore changer après l'affichage et décaler le verset. La page n'est plus affichée avant d'avoir sa traduction, et le verset visé est remis en haut pendant 1,5 s (sauf si la personne fait défiler).
- Vérifié (téléphone et PC) : sourates 1, 2, 9, 18, 36, 81, 83, 112 ; le verset 1 est en haut dans tous les cas.
