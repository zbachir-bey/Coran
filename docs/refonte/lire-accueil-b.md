# Onglet Lire, lecteur et signes (partie B)

## Lecteur
- Réglages propres à chaque livre : plus de changement de livre dans le lecteur. Mushaf : Tajwid et Vocabulaire, pages seulement. Tawbah : Tajwid, Vocabulaire, et la capsule Pages / Défilement en haut.
- Ouvert depuis une sourate (arabe + français) : bouton « Arabe seul » en haut, qui devient « Arabe + français » dans l'autre sens.
- Sélecteur de pages en bas (`BandePages.svelte`) : nom de la sourate au-dessus, pages numérotées (page 1 à droite), page courante encadrée, bouton « retour au début ». Il apparaît et disparaît avec les barres ; les boutons ronds montent au-dessus.
- Balayage : vers la droite = page suivante, vers la gauche = précédente. Livre Tawbah sur téléphone : une feuille par balayage (arabe, français, arabe de la page suivante…). Sur grand écran : clic et flèches comme avant.
- Mode Vocabulaire : plus de barre de progression pendant la lecture. Les chiffres (mots appris, % du Coran, % de la page) sont dans le panneau des réglages de lecture.
- La légende des couleurs du tajwid est aussi dans ce panneau, pas au-dessus du texte.
- Correctif : la perspective du tour de page emprisonnait les feuilles du bas (note de bas de page, page du livre) ; elle est maintenant dans la transformation du feuillet qui tourne.

## Tawbah en défilement
- Renvois de notes : un simple numéro coloré en exposant (zone tactile de 44 px conservée).
- Sous un verset dont le texte contient un passage souligné (lecture incertaine) : lien « Voir la page », qui ouvre l'image de la page par-dessus le texte sans quitter le défilement. Les autres liens « voir la page » (note, verset non lu) font de même.

## Lire
- Repères des juz : une bande de traits au bord droit ; on touche ou on glisse pour aller directement au juz.
- Étagère : un simple plateau posé sous les livres, toujours entièrement visible (plus de planche coupée sur les côtés).

## Signes du mushaf (`#/signes`)
- Six signes d'arrêt : description recopiée de Tanzil (d'après le Glossaire du Complexe du Roi Fahd), en anglais, sans modification (`sources/locales/signes-pause-tanzil.json`). Version française : non disponible.
- Le rapprochement signe ↔ code Unicode est fait d'après le nom officiel Unicode (noté dans la source).
- Autres signes : nom officiel Unicode ; explication non disponible.
- Accessible depuis Apprendre, depuis le panneau des réglages de lecture et depuis la section « Symboles du mushaf » au clic sur un mot.

## Fatiha et début d'Al-Baqarah
Pages 1 et 2 : lignes centrées, texte un peu agrandi, espaces naturels au lieu de lignes étirées.
