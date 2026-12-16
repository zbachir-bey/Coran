Je crée une application web sur le Coran, hébergée sur GitHub Pages (PWA), gratuite, pour mes proches et moi. Inspirée de Tarteel (récitation au micro) et d'Iqal (traduction avec mots en couleurs).

RÈGLE N°1 : AUTHENTICITÉ ABSOLUE
- Aucun texte coranique, hadith, traduction, explication, règle de tajwid ou symbole ne doit être écrit, complété, corrigé ou deviné par une IA, toi compris.
- Tout vient de sources reconnues (ex. : Complexe du Roi Fahd, Tanzil, Quran Foundation), dont tu vérifies l'existence, le contenu et la licence avant usage. La source est affichée dans l'application.
- Texte importé sans modification, avec contrôle d'intégrité automatique.
- Donnée absente : afficher « non disponible ». En cas de doute, me le dire et me demander.

DISCRÉTION
- Aucune mention de Claude ou d'une IA dans les fichiers, les messages de commit ou les pull requests (pas de Co-Authored-By, pas de lien de session).
- Pas de fichier CLAUDE.md ni de dossier .claude. Le cahier des charges est dans CONSIGNES.md à la racine du dépôt : le relire au début de chaque session.

LECTURE
- Riwaya Hafs. Par défaut : pages du mushaf en arabe (604 pages), présentation traditionnelle.
- Autre affichage : arabe + français, verset par verset.
- Navigation par sourate, juz, page ; marque-pages et reprise de lecture.

TAJWID
- Couleurs du mushaf de tajwid Dar Al-Maarifah, avec les nuances d'origine.
- Clic sur une partie colorée : nom de la règle, explication, prononciation.
- Tous les symboles du mushaf (arrêts, prosternation, etc.) sont cliquables et expliqués. Presque tout est cliquable.

TRADUCTION
- Versets : Muhammad Hamidullah, version révisée par le Complexe du Roi Fahd (Médine). Vérifier la source exacte. Afficher « traduction du sens des versets ».
- Clic sur un mot : sa traduction française. La traduction mot par mot n'est pas couverte par Hamidullah : trouver une source française fiable distincte, sinon me le dire, sans traduction générée par IA.
- Appui long : sélectionner une phrase ou un verset pour le traduire (traduction publiée uniquement ; pour une partie de verset, afficher le verset entier).

VOCABULAIRE (comme Iqal ; logique modifiée par patrick le 16/12/2026)
- Les mots s'affichent normalement. Les mots appris prennent une couleur (choisie dans les réglages) : on voit de plus en plus de couleur au fil de l'apprentissage. Case « Je connais ce mot » : tous les mots de même lemme se colorent partout. Décochable.
- Progression affichée (part du Coran, part de la page).
- Onglet « Mots » : « Mots appris » (liste), « Mots importants » (en français), « Réviser » (révisions espacées et quiz).
- Sens français d'un mot : dictionnaires seulement (Wiktionnaire, correspondance sûre), « non disponible » sinon. Rien de généré.

RECHERCHE
- Onglet avec barre de recherche, en arabe (avec ou sans voyelles) ou en français : versets et hadiths contenant le mot, surligné, avec référence.
- Filtre Tout / Coran / Hadiths ; option mot exact ou même racine.
- Hadiths : Sahih al-Bukhari et Sahih Muslim uniquement, texte arabe et traduction française fiable.

RÉCITATION
- Bouton micro : l'application ouvre directement la page récitée (choix proposé si le passage existe à plusieurs endroits).
- Mode mémorisation : page effacée, seuls les emplacements des versets sont visibles ; les mots apparaissent au fil de la récitation, arrêt à l'erreur avec indication.
- Fautes de tajwid signalées. Étudier les modèles existants (tarteel-ai/whisper-base-ar-quran, HisnLabs/tajweed-v2), tester leur fiabilité, afficher clairement les limites : cela ne remplace pas un enseignant.

PARAMÈTRES ET DESIGN
- Modes Lecture / Tajwid / Vocabulaire (pour éviter le conflit de couleurs), thème clair ou sombre, couleur des mots appris au choix. Les couleurs du tajwid ne sont pas modifiables.
- Pensé d'abord pour téléphone, fonctionne sur PC. Interface en français, sobre.

TECHNIQUE
- Site statique sur GitHub Pages, sans serveur, installable. Progression enregistrée sur l'appareil, avec export/import. Audio du micro traité sur l'appareil autant que possible.

MÉTHODE
Étapes testées et validées par moi : 1. sources et plan technique ; 2. lecture du mushaf et traduction ; 3. tajwid et symboles ; 4. mots et vocabulaire ; 5. recherche Coran et hadiths ; 6. récitation et mémorisation ; 7. correction du tajwid.
Aucune fonctionnalité ne doit être oubliée. Je suis étudiant en BTS SIO (réseaux) : explique clairement les manipulations. Ne code rien sans mon accord.
