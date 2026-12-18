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
