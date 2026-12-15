# Étape 1 : solutions aux blocages

Recherches du 15 décembre 2026. Pour chaque point : **sûr** (vérifié à la source), **probable** (déduit, non confirmé), **inconnu**. Aucune donnée religieuse n'a été rédigée ici : seulement des constats sur des sources.

## Mawaqit

**Sûr** : le code public de Mawaqit ne contient pas de Coran à lire. Le dépôt `quran_listening` ne sert qu'à l'écoute. Il récupère l'audio sur `mp3quran.net` et les informations sur les sourates via `api.quran.com` (fichier `lib/src/core/api/quran_api.dart`). Il ne contient ni mushaf, ni police, ni couleurs de tajwid. Son fichier LICENSE contient seulement « TODO: Add your license here » : il n'a donc pas de licence réelle. Les 32 autres dépôts concernent les horaires de prière, les écrans TV et des composants Flutter.

## 1. Tajwid : QCF V4 Tajweed (mushaf 19)

**Sûr** (lu dans les métadonnées de la police de la page 1, servie par Quran Foundation) :
- Copyright : « King Fahad Complex, All rights reserved ». Le calligraphe et l'éditeur sont le Complexe du Roi Fahd.
- Description : « Quran Tajweed Color Font features developed and added by Ayman, Rania, Amena, Naveed, Zahid, Tooba and Anza for Sadaqa-e-Jaria Only. NOT FOR SALE, ONLY CHARITIABLE (SADAQA) PURPOSE ONLY. PRINTING AND PUBLISHING NOT PERMITTED WITHOUT PRIOR PERMISSION FROM KING FAHAD GLORIOUS QURAN PRINTING COMPLEX AND DAR ALMARIFA EASY QURAN. »
- La version officielle QCF4 du Complexe (fichiers `QCF4_Hafs_*.ttf`, juin 2024) n'a aucune table de couleur. Les couleurs ont donc été ajoutées par cette équipe de bénévoles.
- La police contient 6 palettes de 16 couleurs. Les palettes 0 à 2 correspondent au clair, au sombre et au sépia. Les palettes 3 à 5 mettent toutes les couleurs de règles en noir (ou en blanc) : elles affichent la même page **sans tajwid**.
- Conditions de Quran Foundation : la police peut être intégrée à l'application, avec un compte développeur actif et la mention « Quran fonts provided by Quran Foundation ». Elle ne peut pas être redistribuée à part.

**Probable** : les couleurs reprennent le code de Dar Al-Maarifah, puisque la police le nomme. Rien n'indique une relecture par Dar Al-Maarifah ou par le Complexe. QUL écrit que la police est en attente de relecture.

**Inconnu** : est-ce que publier un site gratuit compte comme du « publishing », qui demande l'accord préalable du Complexe et de Dar Al-Maarifah ? La phrase de la police le laisse penser.

**Ajuster les teintes** :
- Techniquement : CSS `@font-palette-values` + `override-colors`, sans toucher au fichier. Ça fonctionne sur Chrome, Edge et Safari, mais pas sur Firefox (il utilise la version OT-SVG, aux couleurs fixes).
- Juridiquement : Quran Foundation autorise les changements de présentation. Le Complexe interdit de modifier la police, mais une palette CSS ne modifie pas le fichier.
- Mon avis : non. Ton cahier des charges fixe les couleurs du tajwid, et les teintes « d'origine » ne sont publiées nulle part sous forme numérique.

**Clic sur une couleur vers la règle** :
- **Probable** : les balises de règles de Quran Foundation (`text_uthmani_tajweed`) viennent de l'annotation algorithmique cpfair, que tu as écartée. Elles utilisent exactement les mêmes noms de classes (`ham_wasl`, `slnt`, `idgham_ghunnah`, `idgham_wo_ghunnah`, `madda_obligatory`, `madda_permissible`), vérifié sur le verset 2:5. Ce n'est pas confirmé officiellement.
- Solution fiable : ne pas utiliser ces balises. On s'appuie sur la couleur elle-même. Chaque partie colorée de la police porte un numéro de couleur (0 à 15) qu'un programme peut lire. On associe chaque numéro à la ligne correspondante de la **légende imprimée** du mushaf Dar Al-Maarifah, et cette légende est la source citée. Au clic sur un mot, l'application affiche les règles des couleurs présentes dans ce mot.
- Limites : c'est plus complexe à développer, et il faut la légende exacte de Dar Al-Maarifah (leur accord serait préférable). Les explications détaillées dépendent du point 2.

**Recommandation** : V4 Tajweed est la seule base sérieuse. Avant de la mettre en ligne, écrire au Complexe et à Dar Al-Maarifah pour l'autorisation et la légende officielle.

## 2. Explications en français (tajwid et symboles)

**Sûr** :
- Textes classiques : Tuhfat al-Atfal (al-Jamzuri) et al-Muqaddima al-Jazariyya (Ibn al-Jazari).
- Traductions françaises publiées (éditions Sana, protégées) :
  - [Touhfat al-Atfal, traduction et commentaire](https://www.librairie-sana.com/en/prod/tajwid-pronunciation-and-recitation-of-the-holy-quran/10318-touhfat-al-atfal-translation-and-commentary-9782356336378.html) (ISBN 9782356336378)
  - [Charh al-Jazariyah](https://www.librairie-sana.com/en/prod/7055-charh-al-jazariyah-traduction-et-commentaire-9782356330475.html) (ISBN 9782356330475)
  - [Explication concise de la Touhfat](https://www.librairie-sana.com/en/prod/tajwid-pronunciation-and-recitation-of-the-holy-quran/9800-the-concise-explanation-of-the-poem-the-gift-of-children-touhfatou-al-atfal-by-soulayman-al-jamzoury-9782902526314.html) (ISBN 9782902526314)
- Symboles : la source primaire est la notice « تعريف بهذا المصحف الشريف » à la fin du mushaf de Médine (en arabe). Le mushaf Dar Al-Maarifah a aussi une édition arabe-français, avec ses pages d'explication.
- Ressource libre partielle : [terminologyenc.com](https://terminologyenc.com/en/browse/category/20), même famille que QuranEnc. Sa catégorie tajwid compte 11 termes, dont 8 en français (par exemple Iqlāb, Laḥn, Ḥadr). C'est trop peu pour tout couvrir.
- Les guides gratuits en ligne que j'ai trouvés sont anonymes, donc à écarter.

**Options** :
- (a) Demander l'autorisation à Sana, ou à Dar Al-Maarifah pour leurs pages d'explication en français. C'est fiable, mais il faut attendre leur réponse.
- (b) En attendant : la référence du vers (« Tuhfat al-Atfal, vers n »), les termes de terminologyenc quand ils existent, et sinon « non disponible ».

**Recommandation** : (b) tout de suite, et (a) en parallèle.

## 3. Mot à mot français

**Sûr** :
- Quran Foundation n'a pas de mot à mot français. Une demande en français renvoie l'anglais, vérifié sur le verset 1:2.
- Abdel-Nour (Dar el-Ilm lil-Malayin) : édition commerciale, aucune version numérique libre trouvée.
- Kazimirski (1860, auteur mort en 1887) : domaine public. Il est numérisé en images sur archive.org ([tome 1](https://archive.org/details/dictionnairearab01bibeuoft), [tome 2](https://archive.org/details/dictionnairearab02bibeuoft)) et classé par racine.
- GTAF : pas de licence publiée, pas de fichier.

**Options** :

| Option | Fiabilité | Effort |
|---|---|---|
| Lien vers la page du Kazimirski pour la racine du mot (image de la page, sans retaper le texte) | Authentique, mais c'est le sens du dictionnaire, pas celui du verset | Index racine → page à constituer et à vérifier à la main |
| Demander une licence à GTAF | Pensé pour le verset, sans relecture savante annoncée | Dépend de leur réponse |
| Licence Abdel-Nour | Dictionnaire reconnu, même limite qu'un dictionnaire | Négociation commerciale probable |
| « Non disponible » | Total | Aucun |

**Recommandation** : « non disponible » au départ, une demande à GTAF, et le Kazimirski en complément, avec la mention « sens du dictionnaire ».

## 4. Hadiths en français

**Sûr** :
- [HadeethEnc](https://hadeethenc.com/fr/browse/all/2), même famille que QuranEnc : **1 790 hadiths en français**. Chacun a l'arabe, la traduction, l'attribution (par exemple « Rapporté par Al Bukhârî et Muslim »), le grade et une explication, avec une API publique. C'est une sélection thématique, pas Bukhari et Muslim complets, et sans numéro de hadith. Les conditions de republication sont à lire.
- Bukhari, traduction Houdas-Marçais (« Les traditions islamiques », 1903-1914) : William Marçais est mort le 1er octobre 1956 ([Wikipédia](https://en.wikipedia.org/wiki/William_Mar%C3%A7ais)).
- Muslim : je n'ai trouvé que des éditions commerciales, par exemple un coffret arabe-français de 6 volumes (ISBN 9782875450555).

**Probable** : Houdas-Marçais entre dans le domaine public en France le 1er janvier 2027 (70 ans après la mort du dernier auteur). Je n'ai pas vérifié la répartition des volumes entre les deux traducteurs.

**Options** : HadeethEnc pour les hadiths couverts, Houdas-Marçais pour Bukhari à partir de 2027 si sa qualité te convient, et « non disponible » ailleurs. Décision à l'étape 5, comme prévu.

## 5. Hamidullah révisé

**Sûr** :
- QuranEnc récupéré en entier : 6 236 versets.
- QuranEnc et QUL 227 **ne sont pas identiques**. En 42:3, QuranEnc répète la même phrase deux fois. QUL l'a corrigé le 24/09/2026.
- La Fatiha (1:1 à 1:5, avec la note) est identique.
- Hamidullah n'apparaît plus dans la liste officielle des traductions de QuranEnc : il n'a donc pas de numéro de version.
- QUL 227 se présente comme la révision du Complexe du Roi Fahd (2000). Version du 3 février 2025, empreinte MD5 publiée pour chaque fichier, licence « non encore confirmée ».

**Ce qu'il manque** : le fichier QUL, téléchargeable avec ton compte gratuit, pour comparer automatiquement les 6 236 versets. Je n'ai pas contourné cette inscription.

**Recommandation** : QUL 227, après la comparaison complète et une confirmation de licence par QUL.

## 6. Micro sur smartphone

| Option | Taille | Avantages | Inconvénients | Vie privée |
|---|---|---|---|---|
| whisper-base-ar-quran (Tarteel) | 74 M de paramètres | Le plus précis : 5,75 % d'erreur annoncée | Lent sur téléphone d'entrée de gamme | Sur l'appareil |
| [whisper-tiny-ar-quran](https://huggingface.co/tarteel-ai/whisper-tiny-ar-quran) (Tarteel, Apache-2.0) | 39 M | Environ 2 fois plus léger | 7,05 % d'erreur annoncée, jeu de données non documenté | Sur l'appareil |
| tajweed-v2 (HisnLabs) | 20,6 M, 23 Mo | Le plus léger, donne aussi les remarques de tajwid | Produit des sons (phonèmes), pas des mots | Sur l'appareil |
| Serveur | — | Rapide partout | Coût, maintenance, le son part sur Internet | Mauvaise (RGPD) |

**Recommandation** : tiny pour trouver la page, tajweed-v2 pour le tajwid, et base en option sur PC. Le choix final se fera après une mesure sur ton téléphone, à faire seulement avec ton accord.

## 7. GPL du corpus de Leeds, V1 ou V2, Svelte

**Corpus de Leeds (sûr)** : version 0.4, licence **GPL version 3**. Ses conditions de téléchargement ajoutent trois points : le fichier ne doit pas être modifié, il faut citer le corpus avec un lien vers corpus.quran.com, et garder la mention de copyright. Une adresse e-mail est demandée pour le téléchargement.

Concrètement pour ton dépôt :
- le fichier reste tel quel, dans son dossier, avec sa licence ;
- la façon la plus simple de respecter la GPL est de mettre tout le projet sous GPL-3.0 : ton code reste public et réutilisable aux mêmes conditions.

**V1 ou V2** : capture côte à côte de la page 50 dans les deux polices ([comparaison-v1-v2-page-50.jpg](comparaison-v1-v2-page-50.jpg)).
- Le tracé de la V2 est plus épais et plus rond.
- Les coupures de lignes ne tombent pas au même endroit (voir la ligne 4).
- La police de tajwid V4 suit les codes de la V2.

Recommandation : V2.

**Svelte** : expliqué dans `etape-1-reponses.md`, point 11. Recommandation inchangée.

## Synthèse : ce que tu dois décider

| Point | Solution ou options | Ta décision |
|---|---|---|
| Tajwid | V4 Tajweed + clic par couleur et légende imprimée | Écrire au Complexe et à Dar Al-Maarifah ? Accepter le clic par couleur plutôt que les balises de cpfair ? |
| Teintes | Ne pas les modifier | Confirmer |
| Explications FR | Référence + terminologyenc + « non disponible », demande à Sana | Écrire à Sana ? |
| Symboles | Notice du mushaf de Médine (arabe), français sur autorisation | Choisir la source |
| Mot à mot | « Non disponible » + GTAF + Kazimirski | Contacter GTAF ? Kazimirski en complément ? |
| Hadiths | HadeethEnc + Houdas-Marçais (2027) | À l'étape 5 |
| Hamidullah | QUL 227 après comparaison | Ouvrir ton compte QUL |
| Micro | tiny + tajweed-v2, test sur ton téléphone | Autoriser un test plus tard ? |
| Licence | Projet sous GPL-3.0 | Accepter ? |
| Police | V2 | Valider au vu de la capture |
| Outils | Svelte | Valider |
