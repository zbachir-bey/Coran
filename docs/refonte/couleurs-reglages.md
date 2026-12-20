# Couleurs, réglages et passage de page

## Couleurs de l'application
- Un seul réglage : « Couleurs de l'application », en deux groupes. Clair : Classique, Bleu, Rose, Vert, Violet, Beige. Sombre : Bleu roi, Nuit, Noir, Classique (sombre). Plus de réglage « Clair / Sombre » à part : chaque palette est claire ou sombre.
- Bleu roi (teinte de la capture de Patrick, fond autour de #000088) est la palette de départ. Les anciens réglages qui étaient sur « Classique » passent sur le bleu roi une seule fois (version 2 des réglages) ; une autre palette déjà choisie est gardée.
- Contraste vérifié : `docs/refonte/contraste-palettes.md` (le bleu roi atteint au moins 4,3 pour toutes les couleurs du tajwid).
- La couleur de la barre du navigateur suit le fond de la palette.

## Réglages
Cartes : Couleurs de l'application, Compte et données, Hors connexion (mushaf et livre Tawbah), Autres (récitation d'essai, sources, dépannage replié).

## Boutons Écouter et Micro
Verre flou teinté de l'accent, avec un léger halo.

## Passage de page
- Balayage vers la gauche = page suivante, vers la droite = page précédente.
- Plus d'imitation du tour de page : un glissement court et fluide entre les deux pages (sans animation si le système demande de réduire les mouvements). Livre Tawbah sur téléphone : le passage arabe / français glisse aussi.
- `scripts/etat-reference.mjs` attend maintenant la fin du glissement avant de lire le texte.
