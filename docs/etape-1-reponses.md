# Étape 1 : réponses aux points 1 à 12

Vérifications faites le 15 décembre 2026. Pour chaque point : options, avantages, inconvénients, puis ma recommandation. C'est toi qui décides.

## 1. Dépôt

Fait. `main` existe. La pull request n° 1 ajoute README.md, CONSIGNES.md et les documents de l'étape 1. Les commits sont à ton nom, sans aucune mention d'IA. Il te reste à fusionner la PR.

## 2. Tajwid

**cpfair/quran-tajweed** : écarté, comme tu l'as demandé.

**QCF V4 Tajweed (mushaf 19, Quran Foundation)**
- Ce que j'ai vérifié : 604 polices, une par page, servies par le CDN de Quran Foundation. Les couleurs sont dessinées dans la police (format COLRv1, avec 3 palettes : clair, sombre, sépia). Firefox utilise une version OT-SVG. Sources : [documentation des polices](https://api-docs.quran.foundation/docs/tutorials/fonts/font-rendering/) et [conditions sur les polices](https://api-docs.quran.foundation/legal/mushaf-fonts-and-images/).
- Conditions d'usage : les polices peuvent être intégrées à l'application si tu as un compte développeur actif, avec la mention « Quran fonts provided by Quran Foundation ». Elles ne peuvent pas être redistribuées à part, et le texte ne doit pas être modifié.
- Attention à l'origine des couleurs. La documentation que j'ai lue ne cite ni le Complexe du Roi Fahd ni Dar Al-Maarifah pour les couleurs. L'annonce de Quran.com attribue la police de tajwid à un contributeur bénévole et ne parle d'aucune relecture ([annonce](https://mapping.quran.com/product-updates/introducing-the-new-tajweed-mushaf)). Le site QUL indique aussi que cette police est « désactivée jusqu'à la fin de la relecture » ([QUL](https://qul.tarteel.ai/docs/glyph-based)). Je n'ai pas trouvé la mention « Complexe du Roi Fahd et Dar Al-Maarifah » dont tu parles : peux-tu m'indiquer où tu l'as vue ?

**QPC Hafs with Tajweed (mushaf 16)** : cet identifiant n'apparaît pas dans la documentation des polices que j'ai lue. QUL cite seulement un « QPC Hafs Tajweed script » associé à la police V2. Non vérifié pour l'instant.

**Ajuster les teintes**
- Techniquement, c'est possible sans toucher au fichier de la police : en CSS, `@font-palette-values` avec `override-colors`. Ça marche sur Chrome, Edge et Safari, mais pas sur Firefox (version OT-SVG).
- Juridiquement : Quran Foundation autorise les changements de présentation (exemple donné : le mode sombre) si le texte n'est pas modifié. La licence du Complexe interdit de modifier la police, et une palette CSS ne modifie pas le fichier.
- Mon avis : à éviter. Ton cahier des charges dit que les couleurs du tajwid ne sont pas modifiables. Et des teintes « rapprochées » de Dar Al-Maarifah à l'œil seraient une estimation, pas une source.

**Relier un clic sur une couleur à sa règle**
- La police ne contient que des couleurs, pas les noms des règles. Les règles se trouvent dans une autre donnée de Quran Foundation, `text_uthmani_tajweed`, mot par mot (balises `<rule class=…>`). On les relie à la police par la position du mot dans le verset.
- Un autre projet a fait exactement ça et a rencontré deux problèmes : des textes d'explication non vérifiés, et une erreur de données sur le verset 2:181 ([PR du projet iqro](https://github.com/Mr-Fulani/iqro/pull/77)). Il faudra aussi vérifier que les balises et les couleurs de la police viennent de la même source, sinon elles peuvent ne pas concorder.

**Mawaqit** : je n'ai trouvé aucun dépôt public de Mawaqit sur le Coran ou le tajwid. Leur organisation GitHub compte 33 dépôts, et le seul lié au Coran, `quran_listening`, n'affiche pas de licence ([github.com/mawaqit](https://github.com/mawaqit)). Je ne peux donc pas dire d'où viennent leurs données. As-tu un lien ?

À noter : le site mushaftajweed.com calcule ses couleurs avec un moteur de règles, d'après Tuhfat al-Atfal et al-Jazariyya ([à propos](https://mushaftajweed.com/about)). C'est le même problème que cpfair : une annotation calculée.

**Explications en français**
- Les textes classiques (Tuhfat al-Atfal d'al-Jamzuri, al-Muqaddima al-Jazariyya d'Ibn al-Jazari) sont anciens. Il faudrait encore une édition numérique fiable du texte arabe, que je n'ai pas cherchée.
- Traductions françaises publiées que j'ai trouvées, toutes aux éditions Sana et protégées par le droit d'auteur :
  - [Touhfat al-Atfal, traduction et commentaire](https://www.librairie-sana.com/en/prod/tajwid-pronunciation-and-recitation-of-the-holy-quran/10318-touhfat-al-atfal-translation-and-commentary-9782356336378.html) (ISBN 9782356336378)
  - [Charh al-Jazariyah, traduction et commentaire](https://www.librairie-sana.com/en/prod/7055-charh-al-jazariyah-traduction-et-commentaire-9782356330475.html) (ISBN 9782356330475)
  - [Explication concise de la Touhfat al-Atfal](https://www.librairie-sana.com/en/prod/tajwid-pronunciation-and-recitation-of-the-holy-quran/9800-the-concise-explanation-of-the-poem-the-gift-of-children-touhfatou-al-atfal-by-soulayman-al-jamzoury-9782902526314.html) (ISBN 9782902526314)
- Options :
  - (a) Demander à l'éditeur l'autorisation de citer. Avantage : du texte français fiable. Inconvénient : il faut attendre sa réponse.
  - (b) Afficher seulement la référence (« voir Touhfat al-Atfal, vers n ») et « non disponible » pour l'explication. Avantage : sans risque. Inconvénient : moins utile.

**Écrire à Dar Al-Maarifah ?** Oui, c'est encore utile. C'est la seule façon d'obtenir légitimement les teintes exactes. Aucune donnée ouverte ne les fournit.

**Ma recommandation** : écrire à Dar Al-Maarifah et aux éditions Sana. En attendant, garder V4 Tajweed comme piste, mais ne pas l'afficher tant que l'origine de ses couleurs et sa relecture ne sont pas confirmées.

## 3. Symboles du mushaf : ouvrages à citer

- La notice « تعريف بهذا المصحف الشريف » à la fin du mushaf de Médine du Complexe du Roi Fahd. C'est la source primaire pour les signes d'arrêt et de prosternation, mais elle est en arabe.
- Les pages d'explication du mushaf de tajwid Dar Al-Maarifah. Il existe une édition arabe-français ([exemple](https://villagemuslim.com/coran-arabe-francais/781-coran-al-tajwid-arabefrancais-avec-traduction-des-sens-en-francais-et-transcription-phonetique-9789933423353.html)). Il faudrait leur accord, comme pour les couleurs.
- Les livres Sana cités au point 2.

Recommandation : la notice du Complexe pour le texte arabe. Le français reste à obtenir, avec une autorisation.

## 4. Hamidullah : QuranEnc ou QUL 227

- J'ai récupéré tout le texte de QuranEnc (6 236 versets).
- **Les deux ne sont pas identiques.** En 42:3, QuranEnc répète deux fois la même phrase. QUL a corrigé ce doublon le 24 septembre 2026 (journal des modifications de [QUL 227](https://qul.tarteel.ai/resources/translation/227)).
- Sur la Fatiha (1:1 à 1:5, avec la note de 1:1), les deux textes sont identiques.
- Autre constat : la traduction de Hamidullah ne figure plus dans la liste officielle des traductions de QuranEnc, qui ne propose plus que Rachid Maach et Noor International en français. Elle n'a donc pas de numéro de version, alors que leurs conditions demandent de le citer.
- Pour aller plus loin : la comparaison complète demande le fichier QUL, téléchargeable seulement avec un compte gratuit, que tu as dit vouloir ouvrir toi-même. Avec ce fichier, je compare automatiquement les 6 236 versets.
- La licence de QUL 227 est « non encore confirmée ».

Recommandation : QUL 227 (révision de 2000, corrigée). Il faut d'abord ton compte QUL pour la comparaison complète, puis une confirmation de licence par QUL.

## 5. Mot à mot

| Option | Avantages | Inconvénients |
|---|---|---|
| Abdel-Nour (dictionnaire arabe-français, Dar el-Ilm lil-Malayin) | Dictionnaire reconnu | Édition commerciale récente, aucune version numérique libre trouvée : il faudrait une licence de l'éditeur |
| Kazimirski (1860) | Domaine public, numérisé en images (BnF, archive.org) | Pas de version structurée par racine trouvée, langue du XIXe siècle. C'est un dictionnaire : le sens donné n'est pas toujours celui du verset |
| GTAF (Dr Usama Nonnenmacher) | Fait pour le Coran : sens dans le verset | Aucune licence publiée, l'auteur ne se présente pas comme savant, il faudrait leur autorisation et leurs fichiers |
| « Non disponible » | Respect total de la règle n°1 | Pas de traduction au clic |

Recommandation : « non disponible » pour l'instant, et une demande d'autorisation à GTAF. Un dictionnaire rattaché au lemme pourrait venir en complément, avec la mention « sens du dictionnaire, pas forcément le sens dans ce verset ».

## 6. Licence GPL du corpus de Leeds

[corpus.quran.com](https://corpus.quran.com/contact.jsp) indique la « GNU public license », sans préciser la version. Ses conditions d'utilisation sont sur une page à part, que je dois encore lire.

Ce que la GPL implique en général :
- tu peux utiliser et redistribuer les données gratuitement ;
- si tu les diffuses, même modifiées, tu dois les diffuser sous la même licence GPL, avec leur source accessible (ton dépôt public suffit) ;
- si les données sont intégrées à l'application, la licence peut s'étendre à l'ensemble : en pratique, l'application entière passerait sous GPL ;
- il faut garder la mention de la source et le texte de la licence.

Options :
- (a) Mettre tout le projet sous GPL-3.0. Simple, compatible.
- (b) Garder les données dans un dossier séparé, avec leur propre licence. Le reste du code reste libre de licence, mais c'est un cas juridiquement moins clair.

Recommandation : (a), si ça ne te gêne pas que ton code soit libre et réutilisable par d'autres aux mêmes conditions.

## 7. Hadiths

Reporté à l'étape 5, comme tu l'as demandé.

## 8. Comptes

Noté : tu les ouvriras toi-même, avec mes explications le moment venu.

## 9. Audio : Ali Jaber

- Quran.com propose « Abdullah Ali Jabir » pour les 114 sourates, avec un MP3 téléchargeable par sourate ([page du récitateur](https://quran.com/en/reciters/158)). Il est marqué « bêta », et un signalement toujours ouvert indique un décalage entre l'audio et le surlignage des versets ([signalement](https://feedback.quran.com/audio-issues/p/probleme-audio-sur-le-recitateur-abdullah-ali-jabir-beta)).
- Licence : aucune n'est affichée. Les conditions de Quran Foundation autorisent le téléchargement hors ligne à la demande de l'utilisateur, en citant Quran Foundation et le récitateur.
- EveryAyah : pas pu vérifier, l'accès réseau de mon environnement de travail est bloqué pour ce site.

Recommandation : Ali Jaber via Quran Foundation, en lecture par sourate. Le surlignage verset par verset seulement quand Quran Foundation aura corrigé le décalage.

## 10. Polices V1 ou V2

- V1 : impression de 1405 H. V2 : impression de 1421 H, recalligraphiée plus tard par Uthman Taha. D'après une source secondaire, le tracé récent est un peu plus rond et plus grand, avec moins d'espace entre les lignes ([source](https://no-stan.blogspot.com/search/label/UT1)).
- Je n'ai pas pu afficher les deux pages côte à côte depuis mon environnement (accès réseau bloqué). Tu peux le faire en 1 minute : sur quran.com, mode « Lecture », Paramètres puis Police, choisis « King Fahad Complex V1 » puis « V2 » à la même page.
- Argument décisif : la police V4 Tajweed utilise les codes et la mise en page de la V2. Avec la V2, la page reste identique en mode Lecture et en mode Tajwid.

Recommandation : V2.

## 11. Svelte, en simple

Une page web, c'est du HTML (la structure), du CSS (l'apparence) et du JavaScript (le comportement). Quand l'application grandit, mettre l'écran à jour à la main en JavaScript devient vite fouillis.

Svelte permet d'écrire des « composants », par exemple un fichier `Page.svelte` qui contient ensemble son HTML, son CSS et son JavaScript. Quand une variable change, l'écran se met à jour tout seul. Au moment du build, Svelte transforme tout ça en JavaScript classique et léger : rien de plus à installer chez l'utilisateur.

| Option | Avantages | Inconvénients |
|---|---|---|
| Svelte | Code court et lisible, site léger | Un outil de plus à apprendre |
| JavaScript seul | Rien à apprendre en plus | Beaucoup de code répétitif, plus de bugs d'affichage |
| React | Très répandu (utile pour un CV) | Plus lourd et plus verbeux |

Recommandation : Svelte.

## 12. Micro : les options

| Option | Avantages | Inconvénients | Vie privée |
|---|---|---|---|
| A. Modèle actuel dans le navigateur (whisper-base-ar-quran) | Gratuit, hors ligne | Gros téléchargement la première fois, probablement lent sur un téléphone d'entrée de gamme | Le son ne quitte pas l'appareil |
| B. Modèle plus léger (tajweed-v2, 23 Mo, 20,6 M de paramètres) | Plus rapide, donne aussi les remarques de tajwid | Il produit des sons (phonèmes), pas des mots : retrouver la page demande plus de travail. Un verset et 30 s maximum par passage | Le son ne quitte pas l'appareil |
| C. Serveur (petit serveur ou espace Hugging Face) | Rapide même sur un vieux téléphone | Le son part sur Internet. Coût, maintenance, pas compatible « sans serveur ». Une base de données n'est pas nécessaire pour ça | Mauvaise : il faut chiffrer, informer les utilisateurs, et le RGPD s'applique |
| D. Reconnaissance vocale intégrée au navigateur | Rien à télécharger | Non spécialisée dans le Coran, envoie souvent le son à Google ou Apple | Mauvaise |

Recommandation : d'abord un test mesuré sur ton téléphone avec A et B, avant de décider. C'est un petit prototype jetable, à faire seulement avec ton accord.
