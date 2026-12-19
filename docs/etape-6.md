# Étape 6 : récitation au micro (6a : page d'essai)

## Ce qui est livré

Une page d'essai, hors de la barre de navigation : **Réglages → Récitation au micro (essai)**, ou l'adresse `#/recitation-test`.

- **Préparer** : choix de la version (automatique, légère 25 Mo, complète 68 Mo), téléchargement une seule fois, puis utilisation hors connexion. La page affiche le moteur de calcul, le temps de chargement, la mémoire annoncée par l'appareil et le résultat d'un **test de vitesse** (« fluide », « limite », « trop lent »).
- **Écoute libre** : l'application suit où tu en es ; si le passage existe à plusieurs endroits, elle propose les possibilités avec un lien vers la page du mushaf.
- **Mémorisation** : choix d'un passage ; journal des erreurs (mot différent, oublié, ajouté, passage sauté) avec le mot du mushaf, et **contrôle de l'ordre des versets**.
- Le texte affiché vient du mushaf importé ; le module de récitation ne fournit que des positions.
- Audio : traité dans le navigateur de l'appareil, jamais enregistré ni envoyé ; la télémétrie du module est désactivée.

## Fichiers du module de récitation (Tilawa, licence MIT)

`sources/recitation.json` liste 8 fichiers (taille et SHA-256 relevés sur le manifeste de l'auteur, https://tilawa.dev/v3/manifest.json). `scripts/preparer-recitation.mjs` les télécharge à chaque construction du site et s'arrête si un seul diffère ; ils sont servis par notre site (dossier `recitation/v3/`), l'application ne contacte donc jamais tilawa.dev. La licence MIT et le fichier de mentions de l'auteur sont copiés avec eux. Paquet npm : `@tilawa/core` 2.5.1 et `onnxruntime-web` 1.30.0 (versions exactes).

## Contrôles

- `scripts/controle-mots-recitation.mjs` : compare le nombre de mots de chacun des 6 236 versets entre le texte de référence du module et le mushaf importé. **Trois écarts** : 8:6 et 13:37 (« بعد ما » est un seul mot du mushaf, deux pour le module) et 37:130 (« إل ياسين »). La correspondance est dans `src/lib/ordre.js` (`motMushaf`). Tout autre écart arrête la construction.
- `scripts/tester-ordre-recitation.mjs` : tests du contrôle d'ordre (suite correcte, verset oublié, versets inversés, verset repris, retour en arrière).

## Contrôle d'ordre des versets

Le module signale mal les versets inversés (il y voit une reprise après correction). `src/lib/ordre.js` compare la suite des versets suivis à la suite attendue ; un verset compte quand au moins min(2, nombre de mots) mots différents y ont été suivis. Calcul pur, aucun texte généré.

## Limites

Essais faits avec des récitants professionnels (Alafasy, Husary) sur Al-Fatiha, dans Chromium sur un serveur. Aucun essai sur iPhone ni Android. Voix d'enfants non évaluées. Récitation très rapide non évaluée. Le module peut se tromper dans les deux sens.

## 6b : bouton micro et voyelles

- **Bouton micro** 🎤 visible sur toutes les pages (en bas à droite). Il ouvre une feuille en bas de l'écran ; la première fois, elle explique les règles et les limites (« J'ai compris » est retenu sur l'appareil).
- **Trouver ma page** : écoute libre ; dès que le suivi est sûr, la page du mushaf s'ouvre sur le mot récité ; si le passage existe à plusieurs endroits, la liste des possibilités avec un lien vers chaque page.
- **Vérifier un passage** : sourate et versets au choix ; le mode prononciation du module est **activé** : voyelles courtes ou longues, shadda, madd obligatoire trop court, lettres proches (ص/س, ح/ه…), lourd/léger, ghunna, qalqalah, en plus des mots oubliés, ajoutés, différents et de l'ordre des versets. Seules les erreurs confirmées sont affichées (le « doute » interne du module n'est pas fait pour être montré).
- Cause du retour d'essai « les voyelles ne sont pas vues » : le mode prononciation était éteint dans la page d'essai (il l'est par défaut dans le module).
- Mesures faites : récitations correctes (Alafasy, Husary, avec bruit) avec le mode prononciation : 0 faute signalée, dans Node et dans le navigateur avec un micro simulé.
- Limites annoncées par les auteurs (à afficher) : voyelles fausses détectées ≈ 96 %, une fausse alerte pour ≈ 100 mots corrects ; lettres proches échangées ≈ 59 % ; qalqalah ≈ 61 % ; un madd naturel raccourci et une voyelle courte allongée ne sont pas jugés ; essais d'apprenants peu nombreux.
- Non fait (6c) : page effacée avec mots qui apparaissent au fil de la récitation.

## 6b bis : fin du blocage et réglages mesurés (18/12)

**Blocage de la page au clic sur le micro.** Cause : Tilawa calculait dans la page elle-même (fil principal). Mesuré dans Chromium : chargement + test de vitesse jusqu'à 2 475 ms de blocage (9 229 ms avec le processeur ralenti 4 fois pour imiter un téléphone), et des blocages de 0,2 à 0,9 s pendant l'écoute. Correction : le moteur tourne dans un Worker (`src/lib/recitation.worker.ts`), la page capte seulement le micro (`src/lib/recitation-moteur.ts`). Après : 0 blocage mesuré (au plus 85 ms avec le processeur ralenti 4 fois). Le calcul n'est pas plus rapide, il ne gèle plus l'interface. Le test de vitesse n'est plus automatique : bouton sur la page d'essai seulement.

**Voyelles : limite mesurée de Tilawa.** Banc d'essai : 4 récitants professionnels (Alafasy, Husary, Hudhaify, As-Sudais), 15 sourates courtes, 328 versets ; un mot par verset reçoit une voyelle courte différente dans la référence attendue (l'audio est exact).
- Règles de prononciation par défaut : 39 % des voyelles changées vues ; 55 fausses alertes sur 328 versets corrects (lourd/léger 21, qalqalah 20, ghunna 10, shadda 2, lettre 1, voyelle 1).
- Voyelles seules, réglage par défaut : 116/328 = 35 % vues, 1 fausse alerte. Réglages plus sensibles : 38 %, mais 12 à 36 fausses alertes. Ce n'est donc pas un problème de réglage ; les 96 % annoncés par les auteurs ne sont pas retrouvés par cette méthode.
- Conséquence : on garde pour Tilawa les voyelles, la shadda et les lettres proches (sauf ث/س), et on retire lourd/léger, qalqalah, ghunna et madd. La détection fiable des voyelles est confiée à `tajweed-v2` (étape suivante).

**tajweed-v2 (Python, hors application, pour mesure).** 126 versets (Alafasy, Husary, 13 sourates courtes) : une voyelle changée par verset dans le script phonétique attendu : 126/126 vues, 0 voyelle différente sur récitation correcte, idem avec bruit et bande téléphone. Mesure sur récitants professionnels, pas sur des apprenants.

## 6b ter : contrôle des voyelles par tajweed-v2 (18/12)

**Principe.** Pendant « Vérifier un passage », l'application suit les mots avec Tilawa (position, ordre, mots oubliés). Dès qu'un verset est terminé, le modèle `tajweed-v2` (HisnLabs, Apache-2.0) écoute l'audio de ce verset et écrit les sons entendus (lettres et voyelles courtes). Cette suite est comparée à celle attendue pour le verset. Seule une voyelle courte attendue (a, ou, i) entendue comme une **autre voyelle courte** est signalée, avec le verset et le mot. Une voyelle non entendue ou un son flou n'est jamais signalé (pas de fausse alerte par prudence).

**Fichiers.**
- Modèle : `onnx/model-int8.onnx` (23 173 931 octets) et `config.json`, révision `b3b0503d32b4d9a8a0447880b4564fd3e9d69c15` de https://huggingface.co/Hisnlabs/tajweed-v2 ; hébergés avec l'application (`public/recitation/tajweed-v2/`), taille et SHA-256 vérifiés au build (`sources/recitation.json`, rubrique `externes`) puis dans le navigateur avant usage ; licence Apache-2.0 copiée avec eux.
- Sons attendus : `sources/locales/sons-attendus.json` (6 236 versets, mot par mot), calculé **automatiquement** par `scripts/generer-sons-attendus.py` à partir du texte du Coran avec `quran-transcript` (MIT) et `imam.py` de tajweed-v2 (Apache-2.0, empreinte contrôlée). Rien n'est écrit à la main. Le nombre de mots de chaque verset est contrôlé contre la référence de Tilawa à chaque build (`controle-mots-recitation.mjs`). **À valider par Patrick** (règle n°1) : c'est un calcul automatique, pas une source publiée.
- Calcul : `src/lib/logmel.js` (spectrogramme, identique à la version Python à 0,00005 près, test `tester-logmel.mjs`) et `src/lib/voyelles.js` (lecture du modèle, alignement, découpage en segments ; test `tester-voyelles.mjs`). Tout tourne dans le Worker, donc sans figer la page ; l'audio reste sur l'appareil.

**Mesures.**
- Banc (Node, positions réelles de Tilawa, 4 récitants professionnels, 15 sourates courtes, 328 versets, une voyelle changée dans le script attendu) : environ 91 % des voyelles changées vues avant la correction de l'alignement (chiffre définitif ci-dessous). Réglage retenu : 2,6 s avant le premier mot du segment et 1,5 s après le dernier.
- Après correction de l'alignement (une voyelle entendue différemment était parfois glissée sur le son suivant et passait inaperçue), relevé complet : Husary + Alafasy 149/164 vues, 0 fausse alerte ; Hudhaify + As-Sudais 162/164 vues, 1 fausse alerte (As-Sudais, 1:7, mot 9 « الضّالّين », mot long). Total : 311/328 vues (95 %), 1 fausse alerte sur 328 versets corrects.
- Navigateur (Chromium, micro simulé avec Husary, Al-Fatiha) : 0,4 à 1,1 s de calcul par verset, aucun blocage de la page ; avec la voyelle de « المستقيم » modifiée dans le script attendu, la différence est signalée (verset 1:6, mot 3).
- Apprenants non arabophones (jeu public RetaSy, 57 enregistrements notés « correct ») : 2 enregistrements (4 %) ont reçu au moins une alerte ; sur 78 notés « incorrect » : 9 (12 %). Petit échantillon, notes données par des volontaires : indicatif seulement.

**Limites à afficher.** Le contrôle porte sur les voyelles courtes uniquement ; il se fait verset par verset avec un léger retard ; il peut rater une erreur (≈ 1 sur 10 chez des récitants professionnels) ou signaler à tort (voix d'apprenant, bruit) ; non évalué sur téléphone ni sur voix d'enfant. Il ne remplace pas un enseignant.

## 6b quater : réglage des voyelles de fin de mot (19/12)

Cause d'un défaut vu avec les enregistrements de Patrick (Balad : « faqurraqabi », « al-aqami » non signalés) : quand la voyelle fausse est en fin de mot, la comparaison la prenait pour une voyelle absente. Réglage : une voyelle absente coûte un peu plus cher à l'alignement qu'une voyelle différente au même endroit ; au début d'un segment, la lettre qui porte la voyelle doit en plus avoir été entendue (le début peut contenir la fin du verset précédent).

Mesure avant/après, mêmes enregistrements :
- Enregistrements de Patrick (téléphone) : « Fatiha juste » et « Ikhlas juste » : 0 fausse alerte avant et après. « Balad erreur » : 2 fautes de plus vues (90:11 et 90:13), les 2 autres signalements inchangés. « Fatiha erreur » : 4 voyelles vues avant, 5 après (mais 1:7 mot 1 et 1:6 mot 1, signalés avant, ne le sont plus à cause du garde-fou).
- Récitants professionnels (328 versets, une voyelle changée par verset) : Husary + Alafasy 149 → 151 sur 164, Hudhaify + As-Sudais 162 → 161 sur 164 ; fausses alertes : 0 et 1 avant, 0 et 1 après (la même, As-Sudais 1:7 mot 9). Total 311 → 312 sur 328.
- Non corrigé : une voyelle ajoutée en fin de mot là où la lecture s'arrête sans voyelle (« alayhimu »), les lettres proches (ط/ت, ق/ك, ر emphatique), qui produisent trop de fausses différences quand on les compare (15 sur une récitation juste de la Fatiha).

## 6c : mode mémorisation à page effacée (19/12)

- Onglet **Mémoriser (page effacée)** dans la feuille du micro : sourate et versets au choix ; la page du mushaf s'efface (chaque mot est recouvert, les numéros de verset, le bandeau de sourate et la basmala d'en-tête restent). Chaque mot réapparaît quand le suivi l'a entendu ; la page suit le verset en cours (`src/lib/memorisation.svelte.ts`, `PageMushaf.svelte`, `Recitation.svelte`). Le texte affiché est celui du mushaf importé ; le mot est seulement caché puis montré.
- **Arrêt à la première erreur** : mot oublié, mot faux, mot ajouté, lettre proche ou voyelle signalés par le module de récitation, ou verset sauté (contrôle d'ordre). Le mot est entouré en rouge avec l'explication (au toucher). Voyelles : contrôlées à la fin du verset (limite du contrôle verset par verset) ; l'arrêt a donc lieu juste après.
- **Indice** facultatif : première lettre de chaque mot (tirée du texte du mushaf), préférence gardée sur l'appareil.
- **« Je ne sais plus »** : montre les mots restants du verset ; compte comme un oubli. **Reprendre au verset de l'erreur** : les mots à partir de ce verset sont recachés.
- **Bilan** : mots récités sans erreur sur le total, liste des fautes ; gardé dans l'appareil (IndexedDB `memo-bilans`, 50 derniers), sans note ni classement.
- Essais (Chromium, micro simulé) : « Fatiha juste » : tous les mots réapparaissent un à un, 0 faute ; « Fatiha erreur » : arrêt au verset 1 mot 3 pour une voyelle changée, mot entouré, bilan affiché. Non essayé sur téléphone.

## Installation une seule fois (19/12)

Après le premier « Télécharger et préparer », l'application retient (IndexedDB `recitation-installee`) que le modèle est sur l'appareil. Aux ouvertures suivantes, le micro charge le modèle tout seul depuis le cache de l'appareil, sans bouton de téléchargement ; si le cache a été vidé, le bouton revient. Essai (Chromium, micro simulé) : 2e visite hors ligne, pas de bouton, prêt en 3,3 s.
