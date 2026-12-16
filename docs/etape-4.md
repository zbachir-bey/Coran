# Étape 4 : mots et vocabulaire

## Ce qui fonctionne

- **Mode Vocabulaire** (à côté de Lecture et Tajwid) : les mots sont normaux ; ceux dont le lemme est appris prennent la couleur choisie dans Réglages. Barre de progression (part du Coran, part de la page).
- **Clic sur un mot** (tous les modes) : glose anglaise publiée, translittération, son du mot (Quran Foundation) ; lemme, catégorie, racine, nombre d'occurrences (corpus de Leeds) ; sens du dictionnaire (Wiktionnaire) quand la correspondance est sûre, sinon « non disponible » ; case « Je connais ce mot ».
- **Onglet Mots** : Mots appris (liste, date, prochaine révision), Mots importants (200 lemmes les plus fréquents, en français, filtre « avec sens du dictionnaire »), Réviser (quiz, boîtes de 1, 3, 7, 14 et 30 jours).
- Les mots appris, la boîte de révision et la couleur sont enregistrés sur l'appareil (IndexedDB) et inclus dans l'export/import.

## Comment les données sont rattachées (sans rien deviner)

1. `scripts/preparer-vocabulaire.mjs` lit les fichiers sources (empreinte SHA-256 vérifiée) et les mots de Quran Foundation.
2. Chaque mot est relié au corpus de Leeds par sa position (sourate:verset:mot). Le script compare aussi les lettres des deux sources ; en cas d'écart (5 mots sur 77 430) le mot n'a pas de lemme.
3. Le lemme est relié au Wiktionnaire seulement si le titre de l'entrée (voyelles comprises, sans la désinence) correspond et si la catégorie est compatible. Plusieurs mots possibles, ou titre non voyellé : aucun sens affiché.
4. `docs/controle-vocabulaire.md` liste les lemmes écartés (les 300 plus fréquents), avec la raison.

## Limites

- Sens français disponible pour 824 lemmes sur 4 837, soit 49,9 % des mots rattachés à un lemme. Les autres mots : glose anglaise et son.
- La glose anglaise décrit le mot tel qu'il apparaît dans le verset, pas le lemme.
- Le son des mots est lu depuis verses.quran.foundation (réseau nécessaire, non copié).
- La traduction mot à mot en français n'existe pas dans une source libre : Abdel Nour (droits) et GTAF (pas de fichier) ne sont pas intégrés.

## Tester

`npm run donnees -- --rapport`, `npm run build`, `npx vite preview --port 4173`.
