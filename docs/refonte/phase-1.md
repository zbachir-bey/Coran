# Refonte du design : phase 1 (coque)

La barre du bas à 7 liens devient une barre flottante en verre dépoli à 5 onglets. Aucune fonction n'est retirée : chaque écran existant est rangé sous un onglet et garde son adresse.

| Avant (barre à 7 liens) | Maintenant |
|---|---|
| Lecture | onglet **Lire** (`#/`, `#/page/N`) |
| Marque-pages | onglet **Accueil** (`#/accueil`, section Marque-pages ; `#/marques` fonctionne toujours) |
| Réglages | onglet **Réglages** (`#/reglages`) |
| Recherche (et livre de Houdas) | onglet **Rechercher** (`#/recherche`, `#/houdas/...`) |
| Mots | onglet **Apprendre** → « Mots appris » (`#/mots`) |
| Règles | onglet **Apprendre** → « Règles du tajwid » (`#/regles`) |
| Sources | onglet **Réglages** → « Sources et crédits » (`#/sources`) |
| Essai de la récitation (depuis Réglages) | inchangé, sous l'onglet Réglages |

Les boutons ronds Écoute et Micro, le mini-lecteur audio et les fenêtres (bulle du mot, règle) ne changent pas.

## Détails

- La barre est un `<nav>` fixe, pilule en verre dépoli (recette `.verre`), avec un repli sans flou ; l'onglet actif est coloré avec l'accent de la palette choisie.
- La hauteur réservée est la variable `--barre-h` (`src/styles/tokens.css`), zone de sécurité de l'iPhone comprise.
- Les pages `Accueil` et `Apprendre` sont provisoires : l'accueil complet (progression, Juz) est la phase 4, la page Apprendre se complète en phase 8.
- L'application s'ouvre toujours sur la lecture (page de reprise), comme avant.
