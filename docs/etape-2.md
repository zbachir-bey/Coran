# Étape 2 : lecture du mushaf et traduction

## Ce qui fonctionne

- Mushaf de Médine en 604 pages, avec les polices QCF V2 du Complexe du Roi Fahd (une par page), bandeaux de sourate et basmala à leur place.
- Affichage « Arabe + français » verset par verset (les mots arabes utilisent les mêmes glyphes que le mushaf).
- Navigation par sourate, juz et page ; marque-pages ; reprise de lecture ; thème clair/sombre ; export/import ; installation (PWA).
- Contrôle d'intégrité : chaque fichier importé a une empreinte SHA-256 dans `sources/manifest.json`. Le déploiement (GitHub Actions) télécharge les sources et s'arrête si une seule empreinte diffère. Le navigateur revérifie chaque page et chaque police avant de l'afficher, sinon il écrit « non disponible ».
- Page « Sources » : liste générée à partir du manifeste, avec licence et mention.

## Sources importées (sans modification)

| Fichier | Origine | Usage |
|---|---|---|
| 604 pages (mots, lignes, codes des glyphes) | API de Quran Foundation | texte des pages |
| 604 polices QCF V2 | Quran Foundation, calligraphie du Complexe du Roi Fahd | affichage |
| Police des noms de sourates | Quran Foundation | bandeaux |
| Liste des 114 sourates | Quran Foundation | navigation |

Le script `scripts/preparer-donnees.mjs` ne change aucune valeur : il reclasse les champs (ligne, mot, verset) et contrôle : 604 pages, 6 236 versets sans doublon, nombre de versets de chaque sourate conforme, 30 juz.

## Ce qui manque (volontairement)

- **Traduction Hamidullah (QUL 227)** : tant que le fichier n'est pas importé, l'application affiche « Traduction non disponible ». La traduction de Quran Foundation (id 31) n'est pas utilisée : elle contient le même doublon en 42:3 que QuranEnc, ce n'est donc pas la version révisée.
- Texte Tanzil : reporté à l'étape 5 (la recherche). Son téléchargement demande de cocher « I agree with Terms of Use ».
- Sens des mots au clic, tajwid, vocabulaire : étapes 3 et 4.

## Hamidullah : importé le 15/12/2026

Source confirmée : Patrick a téléchargé sur QUL (ressource 227) l'archive dont le MD5 est `54b9d893848e8a66aa9ace035cbb8c57`, identique à celui de la page QUL (vérifié par le coordinateur sur le zip). Elle contient un seul fichier, `quran-fr-hamidullah-simple.json` (1 039 935 octets, daté du 24/09/2026). Le fichier importé a le même nom et la même taille ; son SHA-256 est `fcb85b90a27bf7efde999d513620d224b61f8b4c578225859b80154d98db6dfc` (le zip lui-même n'est pas dans ce dépôt, la comparaison octet à octet avec le fichier extrait reste à faire par Patrick avec `sha256sum`).

Le MD5 du fichier extrait (`468bc209…`) est donc différent de celui de l'archive, ce qui est normal. Il est copié sans modification dans `sources/locales/hamidullah-227.json` (6 236 versets, format `{"s:a": {"t": "texte"}}`). Contrôles passés : 6 236 versets, aucun vide, aucune balise, aucun texte doublé (42:3 est correct). **La licence reste « non confirmée » par QUL.**

Premier import raté : le script n'acceptait que le format `{"s:a": "texte"}` ou les tableaux, pas `{"s:a": {"t": "texte"}}`. Corrigé.

## Importer Hamidullah (procédure d'origine)

1. Va sur https://qul.tarteel.ai/resources/translation/227 et connecte-toi (ou crée un compte gratuit : « Sign in »).
2. Au bas de la page, ligne **simple.json** (328,2 Ko), clique **Download**. Note le MD5 affiché sur la page : `54b9d893848e8a66aa9ace035cbb8c57` (au 15/12/2026).
3. Vérifie ton fichier téléchargé (PowerShell : `Get-FileHash simple.json -Algorithm MD5`, Linux/Mac : `md5sum simple.json`) : l'empreinte doit être la même que sur la page.
4. Dans le dépôt : `node scripts/importer-traduction.mjs chemin/vers/simple.json`. Le script contrôle les 6 236 versets, signale les textes doublés (à relire, comme 42:3), et copie le fichier dans `sources/locales/`.
5. `npm run donnees`, vérifier l'affichage, puis `git add sources/locales && git commit`.

La licence de cette ressource est « non encore confirmée » sur QUL : le courrier à QUL (courriers-autorisation.md) reste à envoyer avant publication.

## Limites connues

- Dans les données de Quran Foundation, le dernier mot du verset 2:181 est étiqueté « mot » et non « fin de verset » (api.quran.com l'étiquette « fin »). Le glyphe est identique dans les deux, l'affichage n'est pas touché.
- Les polices pèsent 95 Mo au total ; chaque page ne charge que la sienne (environ 150 Ko).
- Test d'affichage : `npm run build`, `npx vite preview --port 4173`, puis `npm run test:affichage` (Playwright) : 604 pages à 320 px et 420 px, aucune ligne ne déborde, 114 bandeaux.
