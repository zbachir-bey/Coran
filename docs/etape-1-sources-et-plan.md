# Étape 1 : sources, faisabilité, architecture

Document de travail, à valider avant toute ligne de code (voir CONSIGNES.md).
Date des vérifications : 15 décembre 2026.

Légende : ✅ source trouvée et licence compatible · ⚠️ trouvée mais un point reste à vérifier ou à décider · ❌ aucune source fiable trouvée pour l'instant.

## 1. Sources trouvées

### 1.1 Texte du Coran (riwaya Hafs) ✅

| Élément | Détail |
|---|---|
| Source | Tanzil, texte « Uthmani », version 1.1 (février 2021) : https://tanzil.net/download/ |
| Origine du texte | « carefully derived from Medina Mushaf », riwaya Hafs (FAQ Tanzil : https://tanzil.net/docs/faq) |
| Licence | Copie et distribution autorisées en copie exacte (« verbatim »), modification interdite, source « Tanzil Project » citée avec un lien vers tanzil.net |
| Intégrité | On garde l'empreinte SHA-256 du fichier téléchargé. Le site la recontrôle à chaque build et à chaque chargement. |

Ce texte sert de référence pour la recherche, la reconnaissance vocale et le mode verset par verset.

### 1.2 Pages du mushaf (604 pages, présentation traditionnelle) ⚠️

| Élément | Détail |
|---|---|
| Source | Polices « QPC » du Complexe du Roi Fahd : une police par page qui reproduit le mushaf de Médine. V1 = édition 1405 H, V2 = édition d'environ 1423 H (calligraphie Uthman Taha). Présentation : https://qul.tarteel.ai/docs/glyph-based |
| Licence des polices du Complexe | Utilisation, copie et distribution gratuites. Vente, modification et rétro-ingénierie interdites (texte de la licence : https://openhub.net/licenses/KFGQPC) |
| Conditions Quran Foundation | Polices et images du mushaf intégrables dans une application, à condition d'avoir un compte développeur actif et de citer Quran Foundation. Le texte ne doit pas être modifié. Un thème sombre est autorisé (https://api-docs.quran.foundation/legal/mushaf-fonts-and-images/) |
| Données de mise en page (lignes, mots par page) | Disponibles sur QUL (Tarteel). Licence à confirmer ressource par ressource ; téléchargement avec un compte gratuit. |
| Point à décider | Choisir V1 ou V2, et ouvrir (à ton nom) un compte développeur Quran Foundation et un compte QUL. |

### 1.3 Couleurs du tajwid Dar Al-Maarifah ❌ (point bloquant)

Je n'ai trouvé aucune donnée numérique ouverte qui reproduise le mushaf de tajwid Dar Al-Maarifah avec ses nuances.

| Piste | Ce que j'ai vérifié | Problème |
|---|---|---|
| Police QPC V4 « tajweed » (couleurs intégrées), via QUL | QUL la décrit comme « tajweed color embedded in the font » | QUL indique qu'elle est désactivée « until we done the proofreading ». Le mushaf imprimé de référence n'est pas nommé. |
| cpfair/quran-tajweed (CC BY 4.0) | Les règles sont calculées par des arbres de décision sur le texte Tanzil, à partir d'infos tirées notamment des mushafs Dar Al-Maarifah (https://github.com/cpfair/quran-tajweed) | Annotation produite par algorithme, aucun chiffre de fiabilité, projet plus maintenu. Contraire à la règle n°1 à mon avis. |
| Demander l'autorisation (et les données) à Dar Al-Maarifah | Une fatwa d'IslamQA considère la méthode de coloration comme un droit protégé, avec une tolérance pour une application gratuite si l'éditeur n'en propose pas (https://islamqa.info/en/answers/126897) | Il faut écrire à l'éditeur. Je ne peux pas le faire à ta place. |

Les explications des règles (nom, explication, prononciation) en français demandent aussi une source publiée. ❌ Je n'en ai pas encore trouvé de numérique et réutilisable.

### 1.4 Symboles du mushaf (arrêts, prosternation, etc.) ⚠️

Les signes sont dans le texte et dans les polices du Complexe. Leur explication officielle figure dans la notice en fin du mushaf de Médine, en arabe. Je n'ai pas trouvé de version française officielle publiée en ligne. Il faut une source à citer, sinon « non disponible ».

### 1.5 Traduction Hamidullah révisée par le Complexe du Roi Fahd ⚠️

Ce qui est établi : l'édition du Complexe s'intitule « Le Saint Coran et la traduction en langue française du sens de ses versets ». Elle a été révisée en 1990 puis en 2000, sous la direction de trois savants : Fodé Soriba Camara, Mohamed Ahmed Lo et Ahmad Mouhammad al-Amine al-Chinquity (https://coran12-21.org/fr/contextes/hamidullah).

| Source numérique | Édition indiquée | Conditions |
|---|---|---|
| QUL, ressource 227 (https://qul.tarteel.ai/resources/translation/227) | « Revised By the King Fahd Complex (2000) », avec notes de bas de page | Licence « Not yet confirmed ». JSON/SQLite, compte gratuit. |
| QuranEnc, `french_hameedullah` (https://quranenc.com/fr/browse/french_hameedullah/1) | L'édition n'est pas précisée sur la page | Republication autorisée sans modification, avec QuranEnc cité et le numéro de version. Mise à jour vers la dernière version demandée. |
| Tanzil, `fr.hamidullah` (https://tanzil.net/trans/) | L'édition n'est pas précisée | Usage non commercial uniquement. |

Proposition : prendre QuranEnc (conditions claires), puis comparer un échantillon de versets avec l'édition imprimée du Complexe pour confirmer qu'il s'agit bien de la révision de 2000. Si ce n'est pas le cas, prendre QUL après confirmation de sa licence. Mention affichée : « traduction du sens des versets ».

### 1.6 Traduction française mot par mot ❌

- QUL et Quran.com : 4 ressources françaises sur QUL, toutes verset par verset d'après ce que j'ai pu voir. Aucune traduction française mot par mot trouvée.
- Greentech Apps Foundation (application « Al Quran ») : traduction mot par mot française du Dr Usama Nonnenmacher (https://gtaf.org/blog/french-word-by-word-quran-translation). Aucune relecture savante citée, aucune licence publiée, pas de fichier téléchargeable.

En attendant, le clic sur un mot affichera « non disponible ». Une piste : demander l'autorisation à GTAF.

### 1.7 Lemmes et racines (vocabulaire, recherche par racine) ⚠️

Corpus coranique arabe de l'université de Leeds (https://corpus.quran.com), licence GNU GPL : lemme et racine de chaque mot. Ce sont des données de grammaire et non un texte religieux, mais elles ont été produites par des chercheurs. Il faut ton accord pour s'en servir.

### 1.8 Hadiths (Sahih al-Bukhari, Sahih Muslim) ⚠️ / ❌

| Besoin | Piste | État |
|---|---|---|
| Texte arabe | API sunnah.com : clé à demander via GitHub ; données partielles (vérification manuelle en cours) ; pas encore d'export hors ligne (https://sunnah.com/developers) | ⚠️ |
| Texte arabe + traductions | fawazahmed0/hadith-api (licence MIT) | ⚠️ L'origine des traductions n'est pas documentée : à écarter tant qu'on ne la connaît pas |
| Français, Bukhari | Houdas et Marçais, « Les traditions islamiques » (1903-1914), traduction complète ancienne | ⚠️ Domaine public probable, mais à vérifier. Il faut aussi trouver un texte numérisé fiable, et tu dois juger si cette traduction te convient. |
| Français, Muslim | Uniquement des éditions commerciales récentes | ❌ Pas de source libre trouvée |
| Dorar.net | API en anglais uniquement, accès sur demande | ❌ pour le français |

### 1.9 Reconnaissance de la récitation ⚠️

| Modèle | Ce qui est vérifié | Limites |
|---|---|---|
| tarteel-ai/whisper-base-ar-quran (https://huggingface.co/tarteel-ai/whisper-base-ar-quran) | Apache-2.0. Whisper « base » réentraîné. Taux d'erreur par mot annoncé : 5,75 %. | Jeu de données non documenté. Fiche « More information needed » sur les limites. À convertir en ONNX pour le navigateur. |
| HisnLabs/tajweed-v2 (https://huggingface.co/HisnLabs/tajweed-v2) | Apache-2.0. 20,6 M de paramètres, 23 Mo en ONNX int8. Remarques mot par mot (madd, ghunna, ikhfa, iqlab, idgham, qalqala, fautes claires) en arabe, anglais ou français. Taux d'erreur par phonème : 7 %. | 4 à 9 % des mots bien récités reçoivent quand même une remarque. Un verset ou une phrase par passage, 30 s maximum. Surtout entraîné sur des récitants hommes adultes professionnels. Les auteurs écrivent « This model can be wrong » et l'excluent pour l'ijaza ou une note d'examen. |

Les deux modèles produisent du texte transcrit et des remarques, pas de texte coranique : l'application affichera toujours le texte de Tanzil et les polices du Complexe, jamais la sortie du modèle comme texte du Coran.

### 1.10 Audio des récitants (lecture) ⚠️

Ce n'est pas demandé dans le cahier des charges. Si tu en veux : l'audio Quran Foundation peut être téléchargé pour une écoute hors ligne à la demande de l'utilisateur, en citant Quran Foundation et le récitant (conditions développeur). Les minutages verset par verset de QUL ont une licence « Not yet confirmed ».

## 2. Faisable ou incertain

| Fonction | Verdict | Pourquoi |
|---|---|---|
| Site statique, installable, hors ligne, export/import de la progression | Faisable | PWA + service worker + IndexedDB |
| Mushaf 604 pages, navigation, marque-pages, reprise | Faisable | Polices QPC, sous réserve des comptes et des licences (1.2) |
| Arabe + français verset par verset | Faisable | Après confirmation de l'édition (1.5) |
| Couleurs Dar Al-Maarifah, clic sur les règles | Bloqué | Données et droits (1.3) |
| Symboles cliquables et expliqués | Partiel | Repérage faisable, explications à sourcer (1.4) |
| Clic sur un mot : traduction française | Bloqué | Pas de source (1.6), affichera « non disponible » |
| Appui long : traduction du verset entier | Faisable | Traduction publiée du verset |
| Vocabulaire en couleur, lemmes, révisions, quiz | Faisable | Avec le corpus de Leeds (1.7). Les quiz n'utilisent que des données sourcées. |
| Recherche Coran arabe (avec ou sans voyelles) et français | Faisable | Index construit à partir des textes. Les voyelles sont retirées uniquement dans l'index, jamais à l'affichage. |
| Recherche par racine | Faisable | Avec le corpus de Leeds |
| Hadiths arabe + français | Incertain | Arabe : faisable avec un accès sunnah.com. Français : partiel au mieux (1.8). |
| Micro : ouvrir la page récitée | Faisable, à tester | Modèle d'environ 40 à 80 Mo téléchargé une fois, puis traité sur l'appareil. Lenteur possible sur les téléphones d'entrée de gamme. |
| Mémorisation : mots révélés en direct | Incertain | Whisper traite des morceaux de quelques secondes, pas mot à mot en continu : il y aura un décalage. À mesurer. |
| Fautes de tajwid | Expérimental | Limites de tajweed-v2 (1.9). Avertissement permanent : « ne remplace pas un enseignant ». |

Contraintes GitHub Pages : pas de serveur, HTTPS (nécessaire pour le micro), site publié limité à 1 Go, fichiers de plus de 100 Mo refusés par GitHub. Les modèles de reconnaissance seraient chargés depuis Hugging Face au premier usage, puis gardés en cache.

## 3. Architecture proposée

```
Coran/
├── CONSIGNES.md            cahier des charges
├── docs/                   documents d'étape
├── sources/manifest.json   chaque source : URL, version, licence, date, SHA-256, mention à afficher
├── scripts/                téléchargement des sources et contrôle des empreintes (aucune transformation du texte)
├── public/data/            données importées telles quelles, découpées par page ou par sourate
├── src/                    application (interface, lecteur, recherche, vocabulaire, micro)
└── .github/workflows/      build, contrôle d'intégrité, déploiement Pages
```

- **Outils** : Vite + TypeScript, avec Svelte pour l'interface (léger, simple à lire). Une alternative sans framework est possible, mais plus longue à maintenir.
- **Intégrité** : chaque fichier de données a son SHA-256 dans `manifest.json`. La CI refuse le déploiement si une empreinte change. Le navigateur recontrôle avec l'API Web Crypto et affiche « non disponible » en cas d'écart.
- **Hors ligne** : un service worker met en cache l'interface et les pages consultées. Un bouton permet de tout télécharger.
- **Stockage local** : IndexedDB pour les marque-pages, la reprise de lecture, les mots connus (par lemme) et les révisions espacées. Export/import en fichier JSON.
- **Recherche** : index préconstruit, interrogé dans un Web Worker pour ne pas figer l'écran.
- **Micro** : `getUserMedia`, puis le modèle tourne dans un Web Worker (WebGPU si le navigateur le permet, sinon WebAssembly). Le texte reconnu est comparé au texte Tanzil pour trouver le passage. S'il y a plusieurs correspondances, une liste de choix s'affiche. Aucun son n'est envoyé à un serveur.
- **Modes** : Lecture / Tajwid / Vocabulaire exclusifs, thème clair ou sombre, couleur des mots inconnus réglable, couleurs du tajwid verrouillées.
- **Page « Sources »** : générée à partir de `manifest.json`, pour que chaque donnée affiche son origine.

## 4. Questions

1. **Dépôt** : il est vide. J'ai besoin de créer la branche `main` pour pouvoir ouvrir une pull request (voir la carte de choix).
2. **Tajwid** : écris-tu à Dar Al-Maarifah pour demander l'autorisation et les données ? Ou acceptes-tu, en attendant, la police QPC V4 une fois relue par QUL, en sachant que ses couleurs ne seront peut-être pas exactement celles de Dar Al-Maarifah ?
3. **Explications en français** (règles de tajwid, symboles) : as-tu un livre ou un guide de référence publié que l'on peut citer ? Sans source, ce sera « non disponible ».
4. **Hamidullah** : as-tu l'édition imprimée du Complexe (2000) pour comparer quelques versets avec QuranEnc ?
5. **Mot à mot** : d'accord pour afficher « non disponible » et pour que tu demandes l'autorisation à GTAF ?
6. **Lemmes** : d'accord pour utiliser le corpus de Leeds (GPL) ?
7. **Hadiths en français** : Houdas et Marçais pour Bukhari te convient-il ? Et pour Muslim, « non disponible » en attendant ?
8. **Comptes** : d'accord pour ouvrir à ton nom un compte développeur Quran Foundation, un compte QUL et une demande de clé sunnah.com ? Je t'expliquerai chaque manipulation.
9. **Audio des récitants** : en veux-tu (ce n'est pas dans le cahier des charges) ?
10. **Polices** : mushaf V1 (1405 H) ou V2 (1423 H) ?
11. **Outils** : Vite + TypeScript + Svelte te convient-il ?
