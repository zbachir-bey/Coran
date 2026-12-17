# Tajwid cliquable « comme Muslim Pro » (17/12/2026)

Demande de Patrick : « exactement comme Muslim Pro », à partir du prototype HTML (balises `text_uthmani_tajweed` de l'API de Quran Foundation, une classe par règle). Rien n'est réécrit : les textes viennent du panneau Mawaqit déjà importé (`sources/locales/regles-tajwid-mawaqit.json`), les règles exactes viennent des balises de Quran Foundation.

## Ce qui a changé

- **Fenêtre au clic (mode Tajwid)** : nom de la règle dans la couleur de la règle, explication (texte Mawaqit tel quel), exemple dessiné avec la police du mushaf, bouton ▶ (écoute du verset de l'exemple), lien « Voir tout le tajwid ». **Aucune mention de source dans la fenêtre** ; les crédits sont dans la page Sources.
- **Écran « Voir tout le tajwid »** (onglet Règles du bas) : trois onglets **Tout / Règles / Règles d'arrêt**, une carte par règle avec exemple et ▶.
- **Règle exacte** : le mot touché est relié à sa balise Quran Foundation (`ghunnah`, `qalaqah`, `madda_normal`, `idgham_ghunnah`…), puis à l'entrée Mawaqit correspondante par la table `sources/locales/classes-qf-regles.json`. Les couleurs affichées restent celles de la police QCF V4 (non modifiables, vérifiées à l'étape 3) : les couleurs du prototype ne sont **pas** reprises (voir plus bas).
- **Importé** : 604 fichiers `tajwid-mots/{page}.json` (balises de Quran Foundation, texte publié tel quel, empreintes dans `sources/manifest.json`), préparés par `scripts/preparer-classes.mjs`.
- **Explications ajoutées : aucune.** Toute explication affichée est un texte de Mawaqit. Les explications du prototype ont été écrites par l'assistant qui l'a rédigé (il le dit lui-même) : elles ne sont pas utilisées.

## Différences avec le prototype

| Point | Prototype | Données réelles |
|---|---|---|
| Classe de l'ikhfa' | `ikhfa` | `ikhafa` (l'orthographe du prototype ne correspond à aucune balise) |
| Madd obligatoire | `madda_obligatory` | deux classes : `madda_obligatory_mottasel` (connecté) et `madda_obligatory_monfasel` (séparé) |
| Couleurs | une couleur par classe (#537FFF…) | non reprises : l'application affiche les couleurs de la police du mushaf (Dar Al-Maarifah / Complexe du Roi Fahd). Les teintes du prototype n'ont aucune source vérifiable et ne coïncident pas avec la police (le madd `permissible` est orange dans la police, bleu dans le prototype) |
| Texte arabe | texte Unicode balisé | l'application garde la police par page ; les balises servent à identifier la règle |
| Source utilisée | `/quran/verses/uthmani_tajweed` (verset) | le même champ **par mot** (`verses/by_page?mushaf=19&word_fields=text_uthmani_tajweed`) : il s'aligne exactement sur les mots du mushaf (le découpage par verset diffère dans 217 versets) |

## Contrôle : les classes correspondent-elles aux règles ?

Mesure faite par `npm run donnees` : pour chaque classe, part des mots dont la couleur de la police est celle des règles liées (hors ces mots, la balise est sur une lettre que la police laisse non colorée).

| Classe QF | Mots | Accord avec la couleur de la police |
|---|---|---|
| ham_wasl, madda_normal, idgham_ghunnah, ghunnah, madda_permissible, qalaqah, madda_obligatory_*, laam_shamsiyah, madda_necessary, idgham_mutajanisayn/mutaqaribayn | 51 000 | 98 % à 100 % |
| ikhafa | 8 271 | 66,3 % |
| idgham_wo_ghunnah | 2 066 | 55,6 % |
| idgham_shafawi | 1 662 | 60,8 % |
| iqlab | 1 052 | 62,4 % |
| ikhafa_shafawi | 986 | 52,9 % |
| slnt | 4 141 | sans objet (aucune règle Mawaqit liée) |

**Décision de Patrick (17/12)** : quand les deux sources divergent (balise de Quran Foundation d'un côté, couleur de la police de l'autre), **la règle n'est pas affichée** : l'application garde la couleur touchée et écrit « règle non disponible », sans liste de règles possibles.

**Règle de conversion « lettre voisine »** (demandée par Patrick après examen de 20 exemples d'ikhfa') : pour l'ikhfa', l'idgham, l'iqlab, Quran Foundation balise les **deux** lettres de la règle (le nûn ou tanwîn en fin de mot **et** la lettre qui suit au début du mot suivant, ou l'inverse pour l'idgham shafawi et l'idgham avec ghunna). La police n'en colore qu'une. Les 20 exemples tirés au hasard étaient tous de ce type : balise en **début** de mot (ex. le qāf de « قَبْلِكَ », 2:4:9) et même balise en **fin** du mot précédent (le nûn de « مِن », 2:4:8, coloré par la police). Ce n'est donc pas une confusion entre `ikhafa` et `ikhafa_shafawi`, mais une balise sur la lettre non colorée. Règle appliquée par `scripts/preparer-classes.mjs` : une balise sans accord avec la police est **confirmée** si le mot voisin (précédent pour une balise en début de mot, suivant pour une balise en fin de mot) porte la même classe sur la lettre de l'autre extrémité **et** concorde lui-même avec sa couleur. Les balises confirmées sont enregistrées (`l` dans `tajwid-mots/{page}.json`) et la règle est affichée.

| | Avant | Après |
|---|---|---|
| Divergences | 5 541 | **235** |
| Converties par la règle | 0 | 5 306 (ikhafa 2 786, idgham_wo_ghunnah 913, idgham_shafawi 652, ikhafa_shafawi 443, iqlab 396, idgham_ghunnah 115) |

**Divergences réelles restantes (235)** : `docs/journal-divergences-tajwid.tsv` (mot, classe, couleurs attendues, couleurs de la police), régénéré à chaque `npm run donnees`. 174 sont des `madda_normal` : Quran Foundation dit « madd naturel », la police colore en orange (madd permis) ; les trois cas examinés (2:25:12, 2:44:8, 2:45:3) sont des mots suivis d'un signe d'arrêt : la police traite le madd comme celui de l'arrêt. 28 `ham_wasl`, 21 `ikhafa_shafawi` (ex. 34:41:7, « بَلْ »), le reste isolé. Ces cas ne sont pas résolus : règle non disponible. À examiner si Patrick le souhaite.

Lecture : pour l'ikhfa', l'idgham, l'iqlab, la balise de Quran Foundation est parfois sur la lettre **qui suit** (ex. le qāf après le nūn) alors que la police ne la colore pas. Ces cas sont donc masqués (voir la décision ci-dessus). Aucune règle n'est devinée.

## Doutes signalés (à trancher par Patrick)

1. **Origine algorithmique** (risque noté à la demande de la consigne) : ces balises ressemblent à celles de cpfair/quran-tajweed, que Patrick avait écartées parce qu'algorithmiques. Son accord du 17/12 vaut choix de l'option B du plan. Fiabilité non vérifiée par un enseignant : à dire à l'utilisateur, c'est affiché (« Fiabilité non vérifiée »).
2. **Table classe → règle** (`classes-qf-regles.json`) : c'est un rapprochement fait ici, pas une source. À relire. Cas où une classe a plusieurs règles possibles (l'application les montre toutes, sauf si le mot est cité en exemple par l'une d'elles) :
   - `ham_wasl` : « Hamzat Al-Wasl » et « Hamzat Al-Wasl dans les mots » (deux entrées Mawaqit qui se recoupent) ;
   - `madda_normal` : Madd Tabee'i, Alif Khanjariyyah (retenue seule quand la partie balisée est l'alif dague), Madd Silah Sughra ;
   - `madda_permissible` : Madd 'Aarid Lis-Sukoon (deux entrées, doublon déjà signalé), Madd Al-Leen. Remarque : Quran Foundation balise en `madda_permissible` aussi des madd qui ne sont « d'arrêt » que si on s'arrête (ex. 1:1:4, يم) ;
   - `madda_obligatory_monfasel` : Madd Jaa'iz Munfasil, Madd Silah Kubra ;
   - `madda_necessary` : Madd Laazim, Kalimi, Harfi, Madd Al-Farq ;
   - `ghunnah` : Noun / Meem Mushaddadah retenue d'après la lettre balisée (ن ou م) ;
   - `idgham_shafawi` rapproché de « Idghaam Mutamaathilayn » (mīm + mīm), par déduction : à confirmer ;
   - `slnt` (lettre muette) : aucune entrée Mawaqit précise ; l'application montre la couleur grise et ses règles possibles.
   - Le **tafkhīm** (bleu foncé) n'a pas de classe chez Quran Foundation : il est reconnu par la couleur seule (une seule règle Mawaqit pour cette couleur).
3. **« Règles d'arrêt »** : regroupement fait d'après le texte de Mawaqit (entrées qui parlent d'arrêt : signes de waqf, fin de verset, continuation, madd 'āriḍ ×2, madd līn, madd al-ʿiwaḍ). À valider.
4. **▶ audio** : joue le **verset entier** de l'exemple (Mishari Alafasy), en streaming depuis `verses.quran.foundation`. Pas de portion « mot seul » : les temps des mots n'ont pas pu être vérifiés à l'oreille. Les conditions de Quran Foundation demandent un crédit (page Sources) et interdisent de copier le fichier (rien n'est copié). Un compte développeur n'a pas encore été ouvert : à confirmer par Patrick. Le choix du récitant est à lui (Ali Jaber n'est pas dans la liste publique).
5. **Prononciation** : le cahier des charges demande « nom, explication, prononciation ». Mawaqit ne donne pas de rubrique prononciation : elle n'est pas affichée.
6. **Contrôle d'intégrité** : 15 fichiers de police V4 (`p18, p65, p94, p296, p559` en woff2 ; `p55, p90, p132, p247, p250, p253, p266, p316, p372, p597` en ttf) ont aujourd'hui une empreinte différente de celle du manifeste (Quran Foundation les a modifiés depuis le relevé du 15/12). `node scripts/fetch-sources.mjs` signale l'écart et le déploiement GitHub est refusé tant que les empreintes ne sont pas revues. **Non touché ici** : à décider (il faut comparer les polices avant de mettre à jour les empreintes ; ce sont justement les pages où les « gris proches » de l'étape 3 étaient exacts).

## Tester (BTS SIO : pas à pas)

1. `git checkout tajwid-cliquable`, puis `npm ci`.
2. `node scripts/fetch-sources.mjs` (télécharge les sources ; les 15 écarts ci-dessus s'affichent), puis `npm run donnees` (affiche le tableau de contrôle).
3. `npm run build`, puis `npx vite preview --port 4173`, ouvrir `http://localhost:4173/`.
4. Réduire la fenêtre à 400 px de large (F12, icône téléphone).
5. Bouton **Tajwid**, page 1 : toucher un mot coloré (ex. « ٱلرَّحْمَـٰنِ ») : la fenêtre en bas montre le nom de la règle en couleur, l'explication, un exemple et ▶.
6. Onglet **Règles** en bas : les trois onglets Tout / Règles / Règles d'arrêt.
7. Page **Sources** : Quran Foundation (balises, audio), Mawaqit, table de rapprochement.
