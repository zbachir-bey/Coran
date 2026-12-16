# Livre Tawbah, tafsir Mokhtasar et notes Noor (16/12/2026)

## Ce qui a été ajouté

| Élément | Où | Source |
|---|---|---|
| **Livre (Tawbah)** | Lecture, bouton « Livre (Tawbah) » : page française du livre face à la page arabe du mushaf (téléphone : onglets Français / Arabe ; écran large : côte à côte, arabe à droite). | Éditions Tawbah, 4e éd. 2022, pages françaises en images |
| **Notes (Noor)** | Lecture, « Arabe + français », bouton « Notes (Noor) » sous chaque verset : seconde traduction avec notes numérotées cliquables. | QuranEnc, `french_montada`, V1.0.0 |
| **Tafsir** | Même vue, bouton « Tafsir » : explication du verset. | QuranEnc, `french_mokhtasar`, V1.0.0 |
| **Hors connexion** | Réglages, « Télécharger le livre » (environ 57 Mo). | |

## Livre Tawbah : comment c'est fait

- `scripts/importer-tawbah.mjs` lit le PDF fourni par Patrick (1 326 pages, SHA-256 `a4d9d80a…024bf6`, enregistré dans `sources/locales/tawbah/source.json`) et **rend** chaque page en image (gris, 130 dpi, WebP). Aucun texte du PDF n'est lu ni recopié : ce texte est un OCR avec des fautes.
- Page française n du livre = page PDF **84 + 2n** (page arabe : 83 + 2n). Elle contient les mêmes versets que la page n du mushaf de Médine. Contrôlé : pages 1, 2, 3, 100, 300, 450, 604 ; 604 pages importées.
- Les 604 images (56,7 Mo, 94 Ko en moyenne) sont dans `sources/locales/tawbah/` (le PDF de 376 Mo reste hors du dépôt). Copiées dans `public/data/tawbah/`, elles reçoivent chacune une empreinte SHA-256 vérifiée dans le navigateur avant affichage.
- La page arabe affichée est celle de l'application (même pagination), pas celle du PDF.
- Introduction (85 pages) et annexes (34 pages, dont l'explication des Noms d'Allah) : **non incluses pour l'instant**.
- **Droits** : le livre porte « Tous droits réservés ». Patrick assume la diffusion ; l'éditeur peut demander le retrait (supprimer `sources/locales/tawbah/` et l'entrée `tawbah` de `scripts/preparer-donnees.mjs`). Courrier à envoyer : `docs/courrier-tawbah.md`.

## Noor et Mokhtasar

- Fichiers de l'API de QuranEnc (114 sourates chacun), listés dans `sources/manifest.json` avec empreintes SHA-256 : un écart arrête le déploiement.
- `scripts/preparer-tafsir.mjs` réécrit les fichiers sous la forme `{"sourate:verset": texte}` **sans toucher au texte**. Il s'arrête si un verset manque ou est vide, ou si les marqueurs `[n]` de Noor ne correspondent pas à ses notes (6 236 versets dont 570 avec notes, aucun écart).
- Conditions de QuranEnc : texte non modifié, crédit à QuranEnc.com, numéro de version affiché. Le texte complet des conditions n'a pas pu être lu (leur lien est un espace réservé).

## Limites connues

- Verset par verset **avec le texte de Tawbah** : non fait. L'OCR du PDF est fautif (numéros de verset lus « s », « e », « JO » ; chiffres de notes collés aux numéros). Possible avec le fichier numérique de l'éditeur, ou avec un repérage des extraits dans l'image (un essai naïf retrouve 81 % des versets).
- Noor est une traduction avec des notes surtout linguistiques ; ce n'est pas un tafsir. Le Mokhtasar est un résumé.
