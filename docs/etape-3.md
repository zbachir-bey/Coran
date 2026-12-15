# Étape 3 : tajwid et symboles

## Ce qui fonctionne

- Bouton **Tajwid** à côté de **Lecture** : la page s'affiche avec la police QCF V4 Tajweed (calligraphie du Complexe du Roi Fahd, couleurs de règles intégrées dans la police). Les couleurs ne sont pas modifiables. Thème clair : palette 0 de la police, thème sombre : palette 1.
- **Légende des couleurs** repliable sous l'en-tête (huit règles, noms en anglais comme dans la source).
- **Clic sur un mot** (Lecture et Tajwid) : fiche en bas de l'écran.
  - Mode Tajwid : la partie colorée touchée, puis les autres couleurs du mot. Le nom de la règle est celui de la légende de Quran Foundation. Explication et prononciation : « non disponible ».
  - Les symboles contenus dans le mot (arrêts, petits signes, marque de prosternation, début de rub') : nom officiel Unicode et code. Explication : « non disponible ».
  - Fin de verset (chiffre) : numéro du verset et, s'il y en a un, signalement « verset de prosternation » donné par Quran Foundation.
  - Bandeau de sourate : numéro et nom (Quran Foundation).
- Contrôle d'intégrité : les polices V4, les pages V4 et le fichier Unicode ont une empreinte SHA-256 dans `sources/manifest.json`, comme à l'étape 2.

## Comment le nom d'une règle est trouvé (sans rien deviner)

1. La police V4 dessine chaque mot avec des couches colorées ; chaque couche porte un numéro de couleur (lu dans la police par `scripts/lib-ttf.mjs`, qui ne modifie rien).
2. Quran Foundation publie la légende « Color Key » : 8 règles, 3 couleurs chacune (clair, sombre, sépia). Elle est copiée telle quelle dans `sources/locales/legende-tajwid-qf.json`.
3. Une règle n'est nommée que si la couleur de la police est **exactement** celle de la légende, pour le thème en cours. Le script `scripts/preparer-tajwid.mjs` le calcule et affiche les écarts à chaque préparation des données.
4. La partie touchée est trouvée avec la boîte englobante de chaque couche dans la police. C'est une approximation : si aucune partie n'est trouvée, toutes les couleurs du mot sont listées. Vérification faite sur 6 pages (2, 7, 55, 160, 301, 450) : 99,4 % à 100 % des pixels colorés se trouvent dans la boîte d'une couche de même couleur.

## Limites à connaître

- **Trois gris proches de « Silent letter »** (couleurs 1, 2 et 15 de la police). Sur 595 pages, la nuance exacte de la légende n'existe que pour un seul des trois gris ; les deux autres sont à quelques unités près. Sur 9 pages de la même police (55, 90, 132, 250, 253, 266, 316, 372, 597), les trois gris sont exactement la couleur de la légende. Par prudence, l'application écrit « Lettre grise, nuance proche, règle non confirmée » pour les nuances qui ne sont pas identiques. Décision demandée à Patrick (voir `decisions.md`).
- **Légende et sombre/sépia** : dans la légende publiée, « Silent letter » correspond à la couleur 1 en clair et à la couleur 2 en sombre et sépia. Les 7 autres règles correspondent à la même couleur dans les trois thèmes.
- **Mise en page V4 ≠ V2** : sur 377 pages, les coupures de lignes de l'édition V4 diffèrent de celles de V2 (les mots, eux, sont identiques). Le mode Tajwid utilise les lignes de V4, publiées avec cette édition par Quran Foundation. Le changement Lecture ↔ Tajwid peut donc déplacer quelques mots d'une ligne à l'autre. Les pages contiennent les mêmes versets.
- **Couleurs 10 à 13** : ornement du chiffre de fin de verset, non traitées comme des règles. **Couleur 14** : couleur du texte (noir en clair, blanc en sombre) sur les signes d'arrêt, non traitée comme une partie colorée.
- **Couleurs du mushaf Dar Al-Maarifah** : les couleurs de la police ont été ajoutées par des bénévoles. Rien ne prouve qu'elles reprennent exactement les nuances imprimées.
- **Explications des règles (mis à jour)** : voir la section « Explications des règles en français » plus bas. **Symboles** : aucune source libre trouvée pour les expliquer.
- (ancien constat) Explications en français :  aucune source libre trouvée. Terminologyenc.com n'a que 11 termes de tajwid, dont presque aucun correspondant aux couleurs. Les noms Unicode des symboles sont en anglais. Pistes si Patrick veut aller plus loin : textes de Dar Al-Maarifah ou des éditions Sana (voir `decisions.md`).
- Les symboles ne sont pas détectés par la partie touchée mais par le texte du mot : toucher un mot qui contient un signe d'arrêt affiche le signe. Pas d'explication du rôle du signe (c'est justement ce qui manque de source).
- Le mode « Arabe + français » reste affiché sans couleurs de tajwid.
- Le mode Vocabulaire arrive à l'étape 4.
- Aucune vérification de l'autorisation du Complexe et de Dar Al-Maarifah : voir `decisions.md` (retrait si un ayant droit le demande).

## Sources ajoutées

| Fichier | Origine | Usage |
|---|---|---|
| 604 polices QCF V4 Tajweed (woff2) | Quran Foundation | affichage |
| 604 polices QCF V4 Tajweed (ttf) | Quran Foundation | construction seulement (lecture des couleurs) |
| 604 pages V4 (`mushaf=19`) | Quran Foundation | lignes du mode Tajwid ; contrôle des glyphes |
| UnicodeData.txt 16.0.0 | Unicode, Inc. | noms des symboles |
| Légende « Color Key » | Quran Foundation | noms des règles |

## Tests

- `npm run build`, `npx vite preview --port 4173`, puis `npm run test:affichage` (Lecture) et `npm run test:affichage -- --tajwid` (Tajwid) : 604 pages à 320 px et 420 px, aucune ligne ne déborde, 114 bandeaux.
- Contrôles automatiques de `preparer-donnees` : mêmes glyphes que V2, même nombre de mots, glyphes présents dans la police, pages de police cohérentes.
- Captures vérifiées en clair et en sombre, à 320 px et 420 px.

## Explications des règles en français (mis à jour le 15/12/2026)

Décision de Patrick (voir `decisions.md`, section 6) : texte publié en anglais, traduit automatiquement, avec l'original consultable.

- **Source** : article « Tajwid » de Wikipédia en anglais, révision 1390817288, licence CC BY-SA 4.0. Le texte source (wikitexte) est téléchargé avec empreinte SHA-256 (`sources/manifest.json`).
- **Extraits** : `sources/locales/regles-tajwid-extraits.json` donne, pour chaque règle, le début et la fin des phrases à reprendre. `scripts/preparer-regles.mjs` les extrait du texte de l'article (balises retirées, rien de réécrit) et s'arrête si un début ou une fin est introuvable.
- **Traduction** : `sources/locales/regles-tajwid-fr-auto.json`, rattachée à chaque extrait par l'empreinte de son texte anglais : si l'article change, la préparation s'arrête au lieu d'afficher une traduction qui ne correspond plus.
- **Affichage** : nom français (traduction automatique), nom de la légende, texte français, texte anglais original dépliable, source et licence.

Correspondance règle → passage (faite d'après le nom de la règle) :

| Règle de la légende | Passage de Wikipédia | Qualité de la correspondance |
|---|---|---|
| Qalqala | section « Qalqalah » (définition) | Exacte |
| Tafkhim | section « Thickness and thinness » (lettres lourdes) | Exacte |
| Ghunna / ikhfa' | « Ikhfāʼ » (nūn) et « ikhfāʼ shafawī » (mīm), avec ghunnah | Bonne : la ghunnah n'est pas définie seule |
| Madd normal (2) | début de « Prolongation » (deux moras) | Bonne |
| Madd nécessaire (6) | « Prolongation » : six moras devant une shaddah | Bonne |
| Madd séparé (2/4/6) et madd lié (4/5) | « Prolongation » entier | **Partielle** : Wikipédia ne distingue pas ces deux madd par leur nom, les deux fiches affichent le même passage général |
| Lettre muette (Silent letter) | « Waṣl » (alif non prononcé) et article défini (lām assimilé) | **Partielle** : Wikipédia ne dit pas que la couleur grise correspond à ces cas |

Ce qui reste « non disponible » : l'explication d'une nuance de gris non identique à la légende (décision sur les trois gris en attente), et les symboles. Pas de prononciation séparée : les passages décrivent déjà la prononciation, et Wikipédia ne propose pas d'enregistrement.
