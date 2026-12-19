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

## Correctif joint : « fichier absent ou altéré » après une mise à jour

Signalé après le déploiement des phases 0 et 1 : sur un appareil, toutes les pages indiquaient « fichier absent ou altéré (contrôle d'intégrité) » alors que le site en ligne est correct (2 426 fichiers de données revérifiés, navigateur neuf : toutes les pages s'affichent).

- `src/lib/donnees.ts` : un échec de lecture de `integrite.json` n'est plus gardé en mémoire (le prochain appel retente) ; en cas d'écart d'empreinte, le fichier **et** la liste des empreintes sont redemandés au réseau (`cache: 'reload'`) avant de conclure. Le contrôle SHA-256 n'est jamais contourné : si l'empreinte reste différente, la donnée est « non disponible ».
- Le message indique maintenant la raison (`diagnostic()`), par exemple « pages/2.json : empreinte différente de celle attendue ».
- `public/sw.js` : si le réseau répond une erreur pour `integrite.json`, la copie gardée est utilisée ; cache `coran-v9`.
- Réglages → Dépannage → « Vider le cache et recharger » : efface les copies gardées (service worker et caches) sans toucher à IndexedDB (mots appris, marque-pages, réglages).
- Test : 503 au premier essai, liste périmée au premier essai → la page s'affiche ; liste périmée deux fois → message avec la raison.
