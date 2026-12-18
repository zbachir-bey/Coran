# Étape 5 : recherche dans le Coran et les hadiths (18/12/2026)

## Ce qui est livré

Onglet **Recherche** : une barre de recherche, en arabe (avec ou sans voyelles) ou en français, filtre Tout / Coran / Hadiths (Bukhari, Muslim), mode « mot exact », « contient ces lettres » ou « même racine » (arabe), « mot exact » ou « début de mot » (français). Les mots trouvés sont surlignés ; chaque résultat porte sa référence.

| Recherche | Source du texte affiché | Remarque |
|---|---|---|
| Coran, arabe | Mushaf de Quran Foundation (texte inchangé) | comparaison avec le champ `text_imlaei_simple` de Quran Foundation (orthographe usuelle) |
| Coran, français | Hamidullah (QUL 227) | verset par verset |
| Hadiths, arabe (Bukhari 7 589 entrées, Muslim 7 563) | texte arabe voyellé du projet hadith-api (d'après sunnah.com), copie dans `sources/locales/hadiths/`, empreintes au manifeste | 9 entrées vides chez Bukhari et 203 chez Muslim : « non disponible » |
| Bukhari, français | Livre de Houdas et Marçais (4 tomes, 2 806 pages) : **texte relu par OCR (Tesseract) sur les images, découpé en hadiths**, avec l'image de la page à côté | mots douteux soulignés en orange, rien n'est corrigé (voir `docs/controle-houdas.md`) |
| Muslim, français | aucune | « non disponible » |

La visionneuse du livre de Houdas (`#/houdas/<tome>/<page>`) permet de feuilleter les pages, avec zoom.

## Bukhari en français : relecture par OCR, hadith par hadith

Le texte lu par archive.org contient des erreurs à chaque page : il n'est pas utilisé. Les images des 2 806 pages (400 dpi) sont relues avec Tesseract (`scripts/ocr-houdas.py`), puis découpées en hadiths (`scripts/extraire-houdas.mjs`). Règles :

- aucune correction ni devinette : un mot dont la lecture est incertaine (hors dictionnaire, confiance faible, chiffre ou signe étrange dans le mot) est **souligné en orange** ; les seules transformations sont mécaniques (retrait des appels de note, recollage d'un mot coupé en fin de ligne quand le mot entier est au dictionnaire) ;
- introductions, préfaces, notes de bas de page, index et tables sont exclus ;
- un hadith très douteux s'affiche quand même, avec ses mots signalés et le lien vers la page ;
- la recherche tolère une lettre d'écart (mots de 5 lettres ou plus) pour retrouver les mots mal lus ;
- l'image de la page peut s'afficher à côté du texte ;
- chiffres et limites : `docs/controle-houdas.md`. Pas de lien automatique avec le hadith arabe (Houdas numérote par chapitre).

## Contrôles automatiques (à chaque `npm run donnees`)

- empreintes SHA-256 de tous les fichiers sources (manifeste), 604 fichiers `imlaei/` ajoutés ;
- Coran : 6 236 versets, texte comparé présent pour chacun ; 365 versets (5,9 %) ont un mot de plus ou de moins entre le mushaf et le texte comparé (ex. « يَٰٓأَيُّهَا » écrit en un mot dans l'un et deux dans l'autre) : ils sont retrouvés mais sans surlignage ni racines ;
- hadiths : nombre d'entrées, numéros sans doublon, livre présent, nombre d'entrées vides identique à celui relevé le 18/12 (un écart arrête la construction : la source a changé) ;
- Houdas : nombre de pages de texte = nombre de pages du PDF, toutes les images présentes ; chaque image est revérifiée dans le navigateur.
- Test automatique : `node scripts/tester-recherche.mjs` (13 contrôles : voyelles ignorées, racine, Bukhari n° 1, Muslim, Hamidullah, Houdas, ouverture d'une page).

## Racines

Racines publiées par le corpus de Leeds, pour 13 183 formes du Coran (1 602 racines). Pour un mot absent du Coran, aucune racine n'est devinée : la recherche le dit et cherche le mot exact. Sur les hadiths, « même racine » retrouve les formes qui existent aussi dans le Coran ; les autres formes d'une même racine manquent.

## Reconstruire les données de Houdas

```
mkdir /tmp/houdas && cd /tmp/houdas
for i in 1 2 3 4; do curl -L -o t$i.pdf https://archive.org/download/lestraditionsisl0${i}muamuoft/lestraditionsisl0${i}muamuoft.pdf; done
cd <dépôt> && node scripts/importer-houdas.mjs /tmp/houdas && npm run donnees
```

(prérequis : `pdftoppm`, `pdftotext`, `convert` avec WebP ; environ 35 minutes.)

## Ce qui n'est pas fait, à décider

1. **Rattacher chaque hadith arabe à sa page de Houdas** : possible livre par livre (les « Titres » de Houdas suivent les livres de Bukhari), mais le repérage dans le texte lu automatiquement est incertain (chiffres romains mal lus). À faire avec relecture de Patrick.
2. **Traduction française de Muslim** : aucune source fiable gratuite. Pistes : HadeethEnc (sélection d'environ 1 800 hadiths, rattachement à Muslim à établir), éditeur Al Hadith.
3. **Contrôle croisé de l'arabe avec une 2e source** (Open-Hadith-Data, ODbL) : non fait, les fichiers n'ont pas pu être téléchargés depuis le conteneur (github.com refusé). À faire sur ta machine ou dans une prochaine session.
4. **Licence du texte arabe** : voir `docs/etape-1-*.md` et `docs/decisions.md` ; Patrick a décidé de ne pas s'en préoccuper (usage familial).
5. Poids : le site passe d'environ 260 Mo à 409 Mo (151 Mo d'images de Houdas, 25 Mo d'hadiths). Les index ne se chargent qu'à la première recherche (environ 5 Mo pour Bukhari, 4,5 Mo pour Muslim, 2 Mo pour le Coran).
