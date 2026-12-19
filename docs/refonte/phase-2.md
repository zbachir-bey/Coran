# Refonte du design : phase 2 (lecteur plein écran)

Aucune fonction n'est retirée ; les commandes de l'ancien en-tête sont rangées autrement.

| Avant (en-tête de la lecture) | Maintenant |
|---|---|
| Sourate / Juz / Page (sélecteurs) | bouton « Page N / 604 » en haut à gauche → panneau « Aller à » |
| Lecture / Tajwid / Vocabulaire (3 boutons) | panneau des réglages de lecture (icône à droite) : deux interrupteurs Tajwid et Vocabulaire, exclusifs ; les deux éteints = mode Lecture |
| Mushaf / Arabe + français / Livre (Tawbah) / Défilement (Tawbah) | même panneau, section « Affichage » |
| ☆ Marquer | étoile en haut à droite (remplie quand la page est marquée) |
| Pied de page « Page précédente / suivante » | pilule en bas : flèches et « Page N / 604 » (le mushaf se lit de droite à gauche : « suivante » est à gauche) |
| Légende du tajwid, progression du vocabulaire | inchangées, sous l'en-tête |

## Barres qui se masquent

Un toucher dans le vide (ni mot, ni bouton, ni lien ; hors appui long) masque ou rappelle d'un coup l'en-tête, la pilule des pages, la barre des onglets et les boutons ronds Écoute/Micro. Le panneau ouvert se ferme d'abord. Les barres sont toujours visibles à l'ouverture d'une page et sur les autres onglets (`src/lib/barres.svelte.ts`).

## Autres changements

- Boutons ronds Écoute et Micro : icônes Lucide à la place des émojis.
- Le mot touché remonte sous l'en-tête (`scroll-margin-top`).
- `scripts/tester-affichage.mjs` ouvre le panneau et utilise l'interrupteur Tajwid.

## Pas encore fait (phases suivantes)

Capsule pages/défilement pour Tawbah, bande de miniatures et bulle du mot en sections : phases 3 et 6.
