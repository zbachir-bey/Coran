# Décisions et autorisations

Ce fichier résume ce qui est décidé, ce qui existe déjà et qui nous ferait gagner du temps si on obtient les droits, et ce qu'il reste à trancher. Il sera mis à jour à chaque étape.

## 1. Choix faits par Patrick

| Sujet | Décision | Date |
|---|---|---|
| Dépôt | Branche `main`, travail par pull request, aucune mention d'outil de génération dans les fichiers, commits ou PR | 15/12/2026 |
| Méthode | Étapes 1 à 7 validées une par une. Rien n'est codé sans accord. Patrick ouvre lui-même les comptes nécessaires. | 15/12/2026 |
| Tajwid | Police QCF V4 Tajweed (Quran Foundation), couleurs non modifiables. Clic : nom de la règle d'après la légende officielle de Quran Foundation. Annotation cpfair écartée. | 15/12/2026 |
| Mot à mot | Glose anglaise publiée et audio du mot | 15/12/2026 |
| Sens français des mots (clic et onglet « Mots importants ») | Dictionnaires uniquement : Wiktionnaire, puis Kazimirski. Mention « sens du dictionnaire arabe-français, ce n'est pas la traduction du Coran ». Un contrôle automatique de cohérence signale les définitions douteuses, que Patrick relit. Rien de généré n'est affiché. | 15/12/2026 |
| Surligner un passage de Hamidullah | Abandonné pour l'instant (aucune correspondance publiée) | 15/12/2026 |
| Hadiths | Décision reportée à l'étape 5 | 15/12/2026 |
| Audio | Lecture hors ligne souhaitée mais pas prioritaire. Premier récitateur : Ali Jaber. | 15/12/2026 |

Recommandations du plan, retenues sauf avis contraire : police V2 en modes Lecture et Vocabulaire, Hamidullah QUL 227, Svelte, licence GPL-3.0, micro sur l'appareil (whisper-tiny + tajweed-v2). Détails dans [etape-1-plan.md](etape-1-plan.md).

## 2. Ce qui existe et nous faciliterait la vie, sous réserve des droits

| Ressource | Ce qu'elle apporterait | Qui contacter | Ce qu'il faut demander |
|---|---|---|---|
| Couleurs et légende du mushaf de tajwid Dar Al-Maarifah | Les nuances d'origine, la légende officielle en français, les pages d'explication des règles et des symboles | Dar Al-Maarifah (Damas), via son site ou un distributeur comme les éditions Sana | L'autorisation d'utiliser la légende et les textes d'explication dans une application gratuite et familiale |
| Police QCF V4 Tajweed | Le mode Tajwid. Ses métadonnées demandent un accord préalable pour « printing and publishing » | Complexe du Roi Fahd (qurancomplex.gov.sa) et Dar Al-Maarifah | L'autorisation de publier l'application sur un site gratuit |
| Contenus Quran Foundation (polices, glose anglaise, audio des mots, Ali Jaber) | Mushaf, mot à mot anglais, prononciation, audio | Compte développeur Quran Foundation | Confirmer qu'un site statique peut garder hors ligne la glose et l'audio des mots |
| QUL (Hamidullah 227, mise en page) | La traduction révisée en 2000, corrigée | Compte QUL (gratuit) | La confirmation de la licence (actuellement « non encore confirmée ») |
| Mot à mot français de GTAF (Dr Usama Nonnenmacher) | Un sens français adapté à chaque verset, au lieu d'un sens de dictionnaire | Greentech Apps Foundation (gtaf.org) | Une licence d'utilisation et le fichier de données |
| Traductions de Touhfat al-Atfal et Charh al-Jazariyah | Des explications françaises fiables des règles | Éditions Sana | L'autorisation de citer des extraits |
| Hadiths (HadeethEnc, sunnah.com) | Les hadiths de l'étape 5 | HadeethEnc, sunnah.com (clé d'API) | À voir à l'étape 5 |

Sans aucune démarche, on peut déjà utiliser : Tanzil, le corpus de Leeds (GPL-3), le Wiktionnaire (CC BY-SA 4.0), le Kazimirski (domaine public) et les modèles de reconnaissance (Apache-2.0).

## 3. Points encore ouverts avant l'étape 2

1. **Fusionner la PR 1**, ce qui valide l'étape 1.
2. **Comptes** à ouvrir au début de l'étape 2 : QUL et Quran Foundation. Je fournirai les explications pas à pas.
3. **Mise en ligne publique** : le dépôt et un site GitHub Pages sont visibles par tout le monde. À choisir :
   - (a) développer en local et ne publier le site qu'une fois les autorisations obtenues ;
   - (b) publier tout de suite en assumant le risque, puisque l'usage est familial et gratuit.

   Recommandation : (a) pour le mode Tajwid. Le reste peut être publié sans attendre.
4. **Courriers d'autorisation** : je peux rédiger ceux à Dar Al-Maarifah, au Complexe, à GTAF et à Sana, que tu enverras toi-même.
