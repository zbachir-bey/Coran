# Refonte du design : phase 3 (bulle du mot en sections)

La fenêtre qui s'ouvre au toucher d'un mot garde tout son contenu, rangé en sections repliables (une seule ouverte à la fois).

| Avant (une longue fenêtre) | Maintenant |
|---|---|
| Titre « Mot i du verset v » et mot en arabe | en-tête fixe (titre à gauche, mot à droite) |
| Écouter ce verset, Boucle… | section **Verset v** (et, pour le chiffre de fin, le texte de fin de verset et le verset de prosternation) |
| Bloc Tajwid (règle exacte, règles possibles, couleurs, divergences) | section **Tajwid** (ouverte d'office en mode Tajwid) |
| « Mot » : sens publié anglais, translittération, son | section **Sens du mot** (ouverte d'office hors mode Tajwid) : sens publié, son, sens du dictionnaire, ma traduction personnelle |
| Lemme, racine, nombre d'occurrences | section **Racine et lemme** |
| Symboles du mushaf dans ce mot | section **Symboles du mushaf** (seulement si le mot en contient) |
| Case « Je connais ce mot » | toujours visible en bas de la fenêtre |
| « Fiabilité non vérifiée… » (mode Tajwid) | toujours visible en bas, en mode Tajwid |

Contrôle : 210 mots comparés avant/après (pages 2, 50, 187, 300, 600 ; modes Lecture, Tajwid, Vocabulaire ; toutes les sections ouvertes) : aucun mot du texte de l'ancienne fenêtre ne manque dans la nouvelle (seuls les émojis ✕ ▶ 🔁 🔊 sont remplacés par des icônes).

Autre : le nombre d'occurrences s'affichait avant la racine (« racine 242 · ق ب ل fois ») à cause du sens de l'écriture arabe ; l'ordre est corrigé (la racine est isolée dans un `<bdi>`), sans changer le texte.
