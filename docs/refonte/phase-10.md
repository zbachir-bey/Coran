# Refonte du design : phase 10 (bilan et finitions)

Les phases 0 à 9 sont fusionnées. Ce document dit où se trouve chaque fonction après la refonte (aucune n'a été retirée) et ce qui reste à faire.

## Où est quoi

| Fonction | Où |
|---|---|
| Lecture du mushaf (604 pages), Arabe + français, Livre / Défilement Tawbah | Lire → bibliothèque 3D, puis lecteur plein écran ; affichage dans « Réglages de lecture » (icône en haut à droite) |
| Navigation par sourate, juz, page ; marque-pages ; reprise | Titre « Page N / 604 » → Aller à ; étoile ; Accueil (reprise, juz, sourates, marque-pages) |
| Tajwid (couleurs, clic sur une règle, symboles) / Vocabulaire / Lecture | Interrupteurs exclusifs dans « Réglages de lecture » |
| Bulle du mot (sens, racine, tajwid, symboles, verset, « Je connais ce mot ») | Toucher un mot : sections repliables |
| Mots appris, quiz, révisions espacées, mots hors lecture, traduction personnelle | Apprendre |
| Règles du tajwid | Apprendre → Règles |
| Recherche Coran / hadiths, mot exact ou racine | Rechercher |
| Récitation au micro (trouver ma page, vérifier, mémoriser) + bilan + versets connus | Bouton micro ; barre Erreurs / œil / arrêt |
| Écoute (écran verrouillé, boucle d'un verset) | Bouton casque ; Apprendre → Écouter le Coran |
| Progression par juz et par sourate, versets connus | Accueil |
| Thème clair/sombre, 7 palettes, couleur des mots appris | Réglages |
| Export / import, dépannage (vider le cache), sources et crédits | Réglages |
| Compte facultatif et synchronisation | Réglages → Se connecter (`#/compte`) |
| Livre Tawbah hors connexion, installation (PWA) | Réglages |

## Reste à faire (hors code)

- Réglages Supabase à la main : modèles d'e-mail avec le code, envoi d'e-mails (voir [comptes-supabase.md](../comptes-supabase.md)), puis test de bout en bout avec un vrai e-mail.
- Boutons du lecteur à réorganiser avec la 3D (demande de Patrick).
- Étape 5 (hadiths) et étape 7 (correction du tajwid) du cahier des charges : inchangées par la refonte.
