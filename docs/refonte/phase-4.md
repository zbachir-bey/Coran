# Refonte du design : phase 4 (accueil)

L'onglet Accueil (`#/accueil`) remplace la page provisoire de la phase 1. Les marque-pages y restent (section en bas).

## Contenu

- **Reprendre la lecture** : page de reprise et nom de la sourate (ou « Commencer la lecture » si rien n'est encore lu).
- **Anneau de progression** : versets connus sur 6 236, en pourcentage.
- **Mots appris** : nombre de lemmes appris et part des mots du Coran qu'ils couvrent (même calcul que le mode Vocabulaire).
- **Par juz / Par sourate** : une ligne par juz (30) ou par sourate (114), barre et « connus / total ». Toucher une ligne ouvre la première page.
- **Marque-pages** : inchangés.

## Nouvelle donnée : versets connus

- Clé `versets-connus` dans le stockage de l'appareil (`{ "2:4": date, … }`), **séparée** des mots appris.
- Elle est incluse dans l'export et l'import (qui copient toutes les clés) ; un ancien export sans cette clé s'importe sans rien perdre (test fait).
- Marquer : section **Verset** de la fenêtre d'un mot (« Je connais ce verset »), ou réglages de lecture → « Versets de cette page connus » (un verset est compté sur la page où il commence).
- La mémorisation au micro (phase 7) alimentera ces versets.

## Donnée de structure ajoutée

`public/data/versets.json` (généré par `npm run donnees`, contrôlé par `integrite.json`) : les clés des 6 236 versets dans l'ordre du mushaf, avec leur juz et leur page, tirés des pages déjà importées. Aucun texte.

## Vérifications

`npm run check` ; 604 pages en normal et en tajwid ; texte identique à l'état de référence ; ancien export importé ; juz 1 = 148 versets (7 + 141).
