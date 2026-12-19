# Refonte du design : phase 7 (mémorisation)

## Avant / maintenant

| Avant | Maintenant |
|---|---|
| Feuille du bas = carte plate avec filet | Feuille en verre dépoli, coins arrondis, au-dessus de la barre des onglets |
| 🎤 / ⏹ (emojis) | Icônes Lucide (micro, carré d'arrêt) |
| Pendant la récitation : bouton « Arrêter » + jauge | Barre arrondie : compteur **Erreurs**, **œil**, jauge du micro, **arrêt** |
| Pas de coup d'œil sur la page | Œil : montre la page entière un instant, sans compter d'erreur ; re-toucher pour recacher |
| Bilan : « Réafficher la page » et « Reprendre » | Idem, plus **« Marquer N versets sans erreur comme connus »** (alimente « versets connus » de l'accueil) |
| Pastille des pages recouvrait la feuille | La pastille s'efface quand une feuille (récitation, écoute) est ouverte |

Conservé : les 3 modes (Trouver ma page / Vérifier un passage / Mémoriser), l'indice « première lettre », « Je ne sais plus », la reprise au verset de l'erreur, le journal, les limites affichées, le bilan gardé sur l'appareil.

## Versets connus

Un verset est proposé comme connu seulement si tous ses mots ont été entendus sans aucune erreur pendant la séance. Rien n'est marqué sans ton geste (bouton du bilan). Ces versets s'ajoutent à la donnée `versets-connus` (anneau et listes de l'accueil), séparée des mots appris.

## Vérifié

`npm run check` (0 erreur), `test:affichage` normal et `--tajwid` (604 pages), comparaison de l'état de référence (seuls Réglages et Sources diffèrent). La barre et l'œil ont été contrôlés par capture avec un état forcé (le micro et le modèle de récitation ne tournent pas ici) ; la récitation réelle est à tester sur téléphone.
