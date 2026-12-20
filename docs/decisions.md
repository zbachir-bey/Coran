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

## 3. Points tranchés le 15/12/2026

1. Étape 1 validée : PR 1 fusionnée.
2. Mise en ligne : tout est publié, **mode Tajwid compris**, dès sa réalisation (choix de Patrick pour une application gratuite et familiale). Le risque est connu : la police demande un accord préalable pour la publication. Les courriers sont envoyés en parallèle, et le mode Tajwid sera retiré si le Complexe ou Dar Al-Maarifah le demandent.
   Le mot à mot français de GTAF **ne peut pas être intégré** pour l'instant : aucun fichier n'est téléchargeable et aucune licence n'est publiée. Il sera ajouté s'ils donnent leur accord. En attendant, le sens des mots vient du Wiktionnaire et du Kazimirski.
3. Courriers d'autorisation rédigés (Dar Al-Maarifah, Complexe du Roi Fahd, GTAF, Sana, QUL, Quran Foundation). Patrick les envoie lui-même.

Au début de l'étape 2 : ouverture des comptes QUL et Quran Foundation.

## 4. Étape 2 (15/12/2026)

- Sources importées : API de Quran Foundation (604 pages), polices QCF V2, noms de sourates. Empreintes dans `sources/manifest.json`.
- Texte Tanzil non importé : le téléchargement impose d'accepter les conditions d'utilisation, à faire par Patrick à l'étape 5.
- Hamidullah : en attente du fichier QUL 227 (compte QUL). La version de Quran Foundation (id 31) est écartée : même doublon en 42:3.
- Licence QUL 227 « non encore confirmée » : courrier à envoyer avant publication.

## 5. Étape 3 (15/12/2026)

- Mode Tajwid en ligne : polices V4 Tajweed, nom des règles d'après la légende de Quran Foundation, explications « non disponible » (aucune source française publiée et autorisée trouvée). Détails : [etape-3.md](etape-3.md).
- **À trancher** : les trois gris proches de « Silent letter » (couleurs 1, 2 et 15 de la police). Mode strict actuel ; recommandation : les considérer tous comme « Silent letter » (preuve : 9 pages de la police où ils sont exactement la couleur de la légende).
- Mise en page : en mode Tajwid, les coupures de lignes de 377 pages suivent l'édition V4 (différentes de V2).
- Symboles : nom officiel Unicode (anglais). Pour des explications françaises, il faudrait une source autorisée : Dar Al-Maarifah (légende du mushaf de tajwid), éditions Sana (Touhfat al-Atfal, Charh al-Jazariyah) ou le Complexe du Roi Fahd.
- Risque d'accord Dar Al-Maarifah / Complexe : inchangé (retrait du mode Tajwid si un ayant droit le demande).

## 6. Règles de tajwid : source Mawaqit (15/12/2026)

- Première décision de Patrick (19h20) : traduction automatique d'un texte anglais publié, avec l'original consultable. Elle a donné la version à base de Wikipédia.
- **Décision de Patrick (19h53), qui remplace la précédente** : Wikipédia est abandonné. Les règles reprennent le panneau « Règles du Tajwid » de l'application Mawaqit, d'après les captures qu'il a fournies. Il assume la question des droits (« l'explication du Coran n'appartient à personne ; on sera au maximum cinq utilisateurs »).
- À savoir : l'auteur du texte de Mawaqit n'est pas identifié, le dépôt public de l'application n'a pas de licence et ne contient pas ces textes, et la fiabilité n'est pas vérifiée par une source indépendante. L'application l'affiche : « d'après l'application Mawaqit (captures d'écran, auteur non identifié) ».
- Un contrôle règle par règle contre des sources publiées a été demandé à 19h54 : voir `docs/controle-regles-mawaqit.md`. Rien n'est supprimé ni corrigé sans la décision de Patrick.
- Source plus complète possible : le guide « Tajwid: A Guide to Quranic Recitation » d'IMAM-US (accord nécessaire) ; l'outil « Tajweed words » de QUL (qul.tarteel.ai/tajweed_words) donne, mot par mot, 21 règles (hamzat al-wasl, laam shamsiyyah, madd normal/permis/nécessaire/obligatoire muttasil/munfasil, ghunnah, qalqalah, ikhfa', iqlab, izhar, idgham, tafkhim, tarqiq…), à examiner.

## 7. Livre Tawbah, tafsir Mokhtasar et notes Noor (16/12/2026)

- **Décision de Patrick (16/12, 9h49 et 9h56)** : le livre Tawbah doit absolument être dans l'application, sous forme de livre (page française face à la page arabe) pour l'instant ; Noor et Mokhtasar en notes et tafsir cliquables verset par verset ; le verset par verset avec le texte de Tawbah plus tard.
- **Droits** : le livre est « Tous droits réservés » (Éditions Tawbah, 4e éd. 2022). Patrick assume le risque et sait que l'éditeur peut demander le retrait. Courrier de demande d'autorisation : `docs/courrier-tawbah.md`, à envoyer par Patrick.
- **Aucun texte du PDF n'est copié** (OCR fautif, règle n°1) : seules des images des pages sont publiées.
- Mokhtasar : QuranEnc, texte inchangé, version et source affichées. **Noor retiré (16/12, 10h32)** : Patrick garde Hamidullah seul, sans sélecteur pour l'instant ; aucune autre traduction n'est affichée. Voir `docs/etape-3-livre-tafsir.md`.

## 8. Étape 4 : mots et vocabulaire (16/12/2026)

- **Décision de Patrick (16/12)** : logique des couleurs inversée, comme Iqal. Mots normaux, mots appris en couleur. CONSIGNES.md est mis à jour. L'onglet « Mots appris » est conservé (liste, révisions espacées, quiz).
- **Décision de Patrick (16/12, 10h58)** : on avance sans le dictionnaire d'Abdel Nour (œuvre protégée, pas de version numérique légale) ; il verra plus tard s'il l'ajoute. Uniquement des sources fiables.
- Sources ajoutées : corpus de Leeds 0.4 (lemmes et racines, GPL, fichier non modifié, SHA-256 dans `sources/locales/vocabulaire/source.json`), Wiktionnaire (extraction kaikki.org, CC BY-SA 4.0), glose anglaise, translittération et son de chaque mot (Quran Foundation, déjà importés).
- Sens français : seulement quand le lemme correspond **exactement** à une entrée du Wiktionnaire (voyelles comprises). Les correspondances incertaines ne sont **pas** affichées (« non disponible ») et sont listées dans `docs/controle-vocabulaire.md` pour ta relecture. Pour en valider une, ajouter le code du lemme dans `validations` de `source.json`.
- Mesures (16/12) : 77 430 mots, 74 118 rattachés à un lemme (5 écarts de rattachement, 3 307 mots sans lemme dans le corpus : particules et autres) ; 4 837 lemmes ; sens du Wiktionnaire affiché pour 824 lemmes, soit 49,9 % des occurrences.
- **À trancher** : afficher aussi les correspondances « titre non voyellé » (exemple : يوم, « Jour ») avec la mention « à confirmer » ? Elles ajouteraient environ 5 points de couverture (4,9 % des occurrences), au prix d'un risque de mauvais sens pour un mot de même écriture.
- **À trancher** : Abdel Nour (courrier à l'éditeur Dar El Ilm Lil Malayin, ou fichier fourni par Patrick) et GTAF pour les mots sans sens.

## 9. Tajwid cliquable (17/12/2026)

- **Décision de Patrick** : « exactement comme Muslim Pro », à partir du prototype (balises `text_uthmani_tajweed`). Vaut accord pour l'option B (règle exacte via les balises de Quran Foundation), malgré leur origine probablement algorithmique : risque noté dans `etape-3-tajwid-cliquable.md`.
- Aucune explication ajoutée : textes Mawaqit seulement. Aucune mention de source dans la fenêtre au clic (crédits dans Sources).
- **À trancher** : table classe → règle, regroupement « Règles d'arrêt », audio ▶ (verset entier, compte développeur Quran Foundation), 15 empreintes de polices V4 qui ont changé. Détail : `etape-3-tajwid-cliquable.md`.

## 7. Étape 5 : recherche et hadiths (18/12/2026)

- Bukhari en français : édition de Houdas et Marçais (4 tomes, 1903-1914), seule édition complète trouvée sur archive.org. OCR d'archive.org inutilisable ; relecture par OCR Tesseract des images, **recherche hadith par hadith**, mots douteux soulignés, image de la page à côté (demande de Patrick du 18/12, comme Tawbah).
- Hadiths en arabe : hadith-api (Bukhari, Muslim), d'après sunnah.com ; Patrick ne souhaite pas être consulté sur les droits de ce texte.
- Muslim en français : non disponible. Détails, contrôles et points à décider : [etape-5.md](etape-5.md).

## 10. Refonte du design (19/12/2026)

- **Décisions de Patrick** : aucune fonction retirée ; un seul jeu d'icônes (Lucide, traits arrondis) ; police d'interface Manrope (le texte coranique, la traduction et le tajwid ne changent pas) ; 6 palettes en plus de « Classique » (Bleu, Rose, Vert, Violet, Beige, Nuit) qui ne changent que le fond, le papier et le verre teinté, jamais le texte arabe ni les couleurs du tajwid ; livres 3D en bibliothèque (étagère, couverture, ouverture) sans rotation libre ; comptes Supabase en phase 9, chaque action sur Supabase après son accord.
- Phase 0 (fondations) : détail dans [refonte/phase-0.md](refonte/phase-0.md).
- **À signaler** : les couleurs du tajwid gris, orange, or, vert et bleu clair ont un contraste inférieur à 3:1 sur tous les papiers clairs, y compris sur « Classique » aujourd'hui ([refonte/contraste-palettes.md](refonte/contraste-palettes.md)). Les couleurs du tajwid ne sont pas modifiées.
- Crédits ajoutés dans Sources : Manrope (OFL 1.1), Lucide (ISC), planche de cadres de @asmaamahmoudart (à ajouter en phase 5 avec les cadres).
- Phase 1 (coque) : barre flottante à 5 onglets ; tableau « avant / maintenant » dans [refonte/phase-1.md](refonte/phase-1.md). Les écrans ouvrent toujours sur la lecture jusqu'à la phase 4 (accueil).
- Phase 2 (lecteur plein écran) : tableau « avant / maintenant » dans [refonte/phase-2.md](refonte/phase-2.md).
- Phase 3 (bulle du mot en sections) : tableau « avant / maintenant » dans [refonte/phase-3.md](refonte/phase-3.md).
- Phase 4 (accueil, versets connus) : [refonte/phase-4.md](refonte/phase-4.md). Donnée « versets connus » séparée des mots appris, incluse dans l'export.
- Phase 5 (bibliothèque 3D) : [refonte/phase-5.md](refonte/phase-5.md). Deux livres seulement (Tawbah, Mushaf), pas de rotation libre, lecteur toujours en HTML.
- Phase 6 (feuilletage PC, capsule Tawbah, texte arabe sans cadre) : [refonte/phase-6.md](refonte/phase-6.md). Feuilletage en CSS, texte toujours en HTML.
- Phase 7 (mémorisation) : [refonte/phase-7.md](refonte/phase-7.md). Barre Erreurs / œil / arrêt ; versets sans erreur marqués « connus » seulement sur geste, jamais automatiquement.
- Phase 8 (Apprendre) : [refonte/phase-8.md](refonte/phase-8.md). Page d'entrée avec compteurs et accès direct au quiz (#/quiz) ; pages Mots, Règles, Écoute inchangées.
- Phase 9 (comptes) : [refonte/phase-9.md](refonte/phase-9.md), guide [comptes-supabase.md](comptes-supabase.md). Supabase option B : projet « coran » (Paris), connexion par code à 6 chiffres, seule la progression est synchronisée, fusion sans suppression, appels directs à l'API (aucune bibliothèque).
- Phase 10 (bilan) : [refonte/phase-10.md](refonte/phase-10.md). Phases 0 à 9 fusionnées ; reste les réglages Supabase à faire par Patrick et le test avec un vrai e-mail.
- Écran de bienvenue (compte) : proposé une fois par appareil, avec « Continuer sans compte » ; la connexion reste facultative. Voir [refonte/phase-9.md](refonte/phase-9.md).
- Lire et Accueil (partie A) : [refonte/lire-accueil.md](refonte/lire-accueil.md). Étagère compacte + liste des sourates par juz, Mecquoise/Médinoise de Quran Foundation, accueil allégé.
- Lire et lecteur (partie B) : [refonte/lire-accueil-b.md](refonte/lire-accueil-b.md). Réglages par livre, bande de pages, balayage, repères des juz, page « Signes du mushaf » (Tanzil, en anglais, à valider par Patrick).
- Couleurs, réglages et passage de page : [refonte/couleurs-reglages.md](refonte/couleurs-reglages.md). Bleu roi par défaut, menu unique clair / sombre, balayage vers la gauche = page suivante, glissement simple.
- 20/12 : écoute une seule fois par défaut ; barre d'écoute avec reculer/avancer de 5 s ; le casque propose la sourate de la page lue ; flèches de la bande de pages des deux côtés (docs/refonte/ecoute-bande.md).
- 20/12 : en « arabe + français », une sourate qui commence en milieu de page s'ouvre sur son verset 1 (et non sur la fin de la sourate précédente), avec un titre au début de chaque sourate (docs/refonte/lire-sourate-debut.md).
