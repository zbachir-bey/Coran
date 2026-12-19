# Refonte du design : phase 6 (feuilletage sur PC, Tawbah)

## Ce qui change

| Avant | Maintenant |
|---|---|
| Page du mushaf dans une carte à bord arrondi | Le texte arabe est posé directement sur la couleur de fond (palette choisie). Le bandeau de sourate garde son double filet. |
| Tourner la page : boutons ou glissement | PC : clic dans la moitié droite du vide = page suivante, moitié gauche = page précédente, flèches du clavier (gauche = suivante, droite = précédente). La page se tourne (animation de 0,5 s, coupée si « réduire les animations »). |
| Barres toujours affichées sur PC | PC : les barres se masquent après 3,5 s sans mouvement de souris et réapparaissent au moindre mouvement. Téléphone : inchangé (toucher dans le vide). |
| Tawbah : choix livre / défilement noyé dans les réglages | Capsule de 2 icônes en haut à gauche (pages / défilement), visible seulement pour Tawbah. Le choix reste aussi dans les réglages de lecture. |
| Pastilles de notes (Tawbah défilement) petites | Zone tactile d'environ 45 px, même taille visible. |

Aucune fonction retirée. Le texte affiché est identique (comparaison `etat-reference` : seuls Réglages et Sources diffèrent, comme depuis la phase 0).

## Technique

- Le feuilletage est en CSS (rotation 3D de la page en HTML) : le texte reste du vrai texte, net et cliquable.
- Actif seulement avec une souris (`min-width: 900px` et `hover: hover`) ; le téléphone garde le lecteur plat plein écran.
- La double page Tawbah (arabe à droite, français à gauche) existait déjà dès 900 px dans `PageLivre.svelte`.

## Vérifié

`npm run check` (0 erreur), `test:affichage` normal et `--tajwid` (604 pages, 320 et 420 px, 114 bandeaux), comparaison de l'état de référence, essai à 1280×800 (clics, flèches, barres), capture claire et palette Nuit.

## Reste pour plus tard

Boutons et mise en page du lecteur à réorganiser avec la suite (demande de Patrick). Mémorisation : phase 7.
