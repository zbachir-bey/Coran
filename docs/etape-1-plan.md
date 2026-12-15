# Étape 1 : plan retenu

Version finale de l'étape 1, à valider. Elle reprend mes recommandations des documents `etape-1-reponses.md` et `etape-1-solutions.md`. La règle appliquée partout : si une donnée n'a pas de source fiable, l'application affiche « non disponible ».

## 1. Sources retenues

| Besoin | Source | Statut | Ce qu'il faut |
|---|---|---|---|
| Texte coranique (recherche, micro, versets) | Tanzil Uthmani 1.1 | Prêt | Rien |
| Pages du mushaf, modes Lecture et Vocabulaire | Polices QCF V2 du Complexe du Roi Fahd (604 pages), via Quran Foundation | Prêt | Ton compte développeur Quran Foundation (pour la mention et les conditions) |
| Pages du mushaf, mode Tajwid | Police QCF V4 Tajweed (calligraphie du Complexe, couleurs ajoutées par des bénévoles, Dar Al-Maarifah mentionné), via Quran Foundation | Retenue | Le même compte |
| Nom de la règle au clic | Légende officielle publiée par Quran Foundation pour cette police (8 couleurs, voir 2.) | Retenue | Rien |
| Explication de la règle, prononciation | Termes de terminologyenc.com quand ils existent, sinon « non disponible » | Partiel | Une autorisation de Sana ou de Dar Al-Maarifah pour faire mieux |
| Symboles du mushaf | Repérage dans le texte ; explication « non disponible » tant qu'aucune source française n'est autorisée | Partiel | Même chose |
| Traduction des versets | Hamidullah, révision du Complexe (2000), QUL 227 | À finaliser | Ton compte QUL, puis comparaison des 6 236 versets avec QuranEnc |
| Mot à mot (clic sur un mot) | Glose **anglaise** publiée (Quran Foundation ou corpus de Leeds), avec translittération et **audio du mot** ; verset entier en Hamidullah | Retenue (anglais accepté pour le mot à mot) | Vérifier le droit d'usage hors ligne de la glose et de l'audio |
| Sens français des mots (clic et onglet « Mots importants ») | **Wiktionnaire** (CC BY-SA 4.0, téléchargeable, rédigé par des bénévoles) quand le mot y figure, sinon la page du **Kazimirski** (1860, domaine public) pour la racine. Mention affichée : « sens du dictionnaire arabe-français, ce n'est pas la traduction du Coran » | Retenue | Rien. Option : demande à GTAF pour un sens adapté au verset |
| Lemmes et racines | Corpus de Leeds 0.4 (GPL-3), fichier non modifié | Prêt | Une adresse e-mail pour le téléchargement |
| Hadiths | Décision à l'étape 5 (pistes : HadeethEnc, Houdas-Marçais) | Reporté | — |
| Audio | Ali Jaber via Quran Foundation, par sourate | Prêt, pas prioritaire | Le même compte |
| Micro | whisper-tiny-ar-quran (trouver la page), tajweed-v2 (tajwid), whisper-base en option sur PC | À tester | Ton téléphone, pour la mesure |

## 2. Tajwid : comment ça marchera

- **Affichage** : la police V4 Tajweed, avec les couleurs intégrées et non modifiables. Palette 0 en thème clair, 1 en sombre, 2 en sépia.
- **Clic sur un mot coloré** : chaque partie colorée de la police porte un numéro de couleur. L'application lit les couleurs présentes dans le mot et affiche, pour chacune, le nom de la règle d'après la légende de Quran Foundation, dont les valeurs correspondent exactement à la palette 0 de la police (vérifié) :

| Couleur (clair) | Règle selon la légende |
|---|---|
| #A5A5A5 | Silent letter (lettre non prononcée) |
| #CE9E00 | Normal madd (2) |
| #FF7B00 | Separated madd (2/4/6) |
| #F40000 | Connected madd (4/5) |
| #B50000 | Necessary madd (6) |
| #09B000 | Ghunna / ikhfa' |
| #2FADFF | Qalqala |
| #3F48E6 | Tafkhim |

  La palette contient 3 autres couleurs (#2CA4AB, #FF0080, #D8E9D8) qui ne figurent pas dans la légende. Elles servent probablement à des éléments décoratifs. Au clic, elles afficheront « non disponible ».
- **Noms en français** : la légende est en anglais. Je ne traduirai pas ces noms moi-même. L'application affichera le nom anglais de la source, plus le terme français de terminologyenc quand il existe. Sinon, il faudra une traduction publiée, par exemple tirée de la légende française d'un mushaf Dar Al-Maarifah, mais seulement avec leur accord.
- **Firefox** : Firefox ne gère pas ces palettes. Il utilise d'autres fichiers de la même police (clair, sombre, sépia), et le clic fonctionnera de la même façon.

## 3. Architecture

- **Outils** : Vite + TypeScript + Svelte. Le projet est sous licence **GPL-3.0**, à cause du corpus de Leeds.
- **Données** : un script télécharge chaque source sans la transformer. `sources/manifest.json` indique pour chacune l'adresse, la version, la licence, la date, l'empreinte SHA-256 et la mention à afficher.
- **Intégrité** : la CI refuse le déploiement si une empreinte ne correspond pas. Le navigateur revérifie les fichiers et affiche « non disponible » en cas d'écart.
- **Polices** : V2 en modes Lecture et Vocabulaire (mots coloriables en CSS), V4 en mode Tajwid. Ces deux polices utilisent les mêmes codes de mots et la même mise en page, donc la page ne bouge pas quand on change de mode.
- **Hors ligne** : service worker, avec un bouton « tout télécharger ».
- **Stockage local** : IndexedDB (marque-pages, reprise, mots connus par lemme, révisions espacées), avec export et import en JSON.
- **Recherche** : un index prêt à l'emploi, interrogé dans un Web Worker. Les voyelles sont retirées seulement dans l'index, jamais à l'affichage.
- **Micro** : traitement sur l'appareil, dans un Web Worker (WebGPU si disponible, sinon WebAssembly). Les modèles sont téléchargés au premier usage. Le son n'est jamais envoyé sur Internet.
- **Page « Sources »** : générée à partir du manifeste.

## 4. Étapes suivantes (rappel du cahier des charges)

| Étape | Contenu | Ce qu'il te faudra faire |
|---|---|---|
| 2 | Mushaf V2, navigation, marque-pages, Hamidullah verset par verset | Ouvrir tes comptes QUL et Quran Foundation, valider sur téléphone |
| 3 | Mode Tajwid V4, clic par couleur, symboles | Valider l'affichage |
| 4 | Vocabulaire, lemmes, onglet « Mots importants », mot à mot anglais et audio des mots, révisions, quiz | Valider |
| 5 | Recherche Coran, décision sur les hadiths | Choisir les sources de hadiths |
| 6 | Micro et mémorisation | Mesurer sur ton téléphone |
| 7 | Remarques de tajwid (tajweed-v2) | Valider, avec un avertissement permanent |

Chaque étape démarre seulement avec ton accord, en commençant par un plan.

## 5. Écarts avec ton cahier des charges (à connaître)

1. **Nuances Dar Al-Maarifah** : les couleurs de la police V4 ont été ajoutées par des bénévoles. Rien ne prouve qu'elles reprennent exactement les nuances imprimées.
2. **Autorisation** : la police indique que l'impression et la publication demandent l'accord du Complexe et de Dar Al-Maarifah. Même pour un usage familial, un site GitHub Pages est **public** : tout le monde peut l'ouvrir s'il a le lien. Une protection par mot de passe n'est pas possible avec GitHub Pages seul.
3. **Explications des règles et des symboles en français** : « non disponible » pour la plupart, faute de source libre.
4. **Noms des règles** : en anglais (d'après la légende de la source), avec le français seulement quand une source publiée le donne.
5. **Mot à mot** : en anglais (sources publiées), faute de source française libre. Le surlignage du passage correspondant dans Hamidullah est abandonné pour l'instant : aucune correspondance publiée n'existe.
6. **Sens français des mots** : ce sont des sens de dictionnaire (Wiktionnaire, Kazimirski), pas le sens précis dans le verset. Sur un test de 20 mots fréquents du Coran, 12 avaient une définition française dans le Wiktionnaire. Google Traduction et DeepL sont exclus : leurs traductions sont générées automatiquement, ce qui est contraire à la règle n°1. Almaany, Reverso et Glosbe sont exclus aussi, faute de licence.
7. **Hamidullah** : la version définitive attend ton compte QUL et la comparaison complète. QuranEnc contient au moins une erreur (doublon en 42:3).
8. **Hadiths en français** : il y aura probablement des trous (Muslim en particulier).
9. **Correction du tajwid au micro** : 4 à 9 % de fausses remarques selon les auteurs du modèle. Un avertissement permanent rappellera que ça ne remplace pas un enseignant.
10. **Teintes** : non modifiables, comme demandé.
