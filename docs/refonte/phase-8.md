# Refonte du design : phase 8 (Apprendre)

## Avant / maintenant

| Avant | Maintenant |
|---|---|
| Onglet Apprendre = 2 liens (Mots, Règles) | Page d'accueil de l'apprentissage : 3 compteurs (mots appris, mots à réviser aujourd'hui, versets connus) puis les entrées |
| Quiz caché dans Mots > « Quiz et révisions » | Entrée directe **Quiz et révisions** (`#/quiz`) avec le nombre de mots à réviser et le taux de réussite |
| Écoute du Coran : bouton flottant seulement | Entrée **Écouter le Coran** (même feuille : écran verrouillé, boucle) |
| Progression par juz / sourate : accueil seulement | Entrée vers l'accueil |
| Sources : Réglages seulement | Entrée **Sources et crédits** (le lien reste dans Réglages) |

Aucune fonction retirée : Mots (appris, importants, quiz, traduction personnelle), Règles, Écoute, Sources sont inchangés. `#/quiz` ouvre simplement la page Mots sur l'onglet Quiz.

## Vérifié

`npm run check` (0 erreur), `test:affichage` normal et `--tajwid` (604 pages), comparaison de l'état de référence (seuls Réglages et Sources diffèrent), capture de la page et de `#/quiz`, ouverture de la feuille d'écoute.
