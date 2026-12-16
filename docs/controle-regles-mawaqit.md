# Contrôle des règles de tajwid (captures Mawaqit)

Demande de Patrick (15/12/2026, 19h54) : vérifier que le contenu de ses captures est juste, et signaler ce qui est ambigu. Rien n'a été corrigé ni supprimé : les textes sont affichés comme sur les captures. Patrick décide.

## Sources utilisées pour le contrôle (lecture seule, rien n'en est copié dans l'application)

- **A** : *An Introduction to Tajweed*, compilé par Umm Muhammad, Dar Abul-Qasim, 2e éd. (tous droits réservés). Livre publié, en anglais.
- **B** : pages de surahquran.com : [madd ʿāriḍ](https://surahquran.com/Tajweed/mad-aredh-lilsokon-en.html), [madd lāzim](https://surahquran.com/Tajweed/mad-lazem-en.html).
- **C** : Quranic Universal Library, page de la règle [« Silent »](https://qul.tarteel.ai/tajweed_rule/slnt).
- **D** : la police QCF V4 elle-même (couleur réelle de chaque mot des exemples) et la légende « Color Key » de Quran Foundation (`sources/locales/legende-tajwid-qf.json`).
- **E** : le texte de Quran Foundation déjà importé, pour vérifier que chaque exemple sourate:verset:mot existe et lequel c'est.

Non consultés : le guide d'IMAM-US (introuvable en ligne), les textes classiques en arabe (Tuhfat al-Atfal, Al-Jazariyya) et Wikipédia (abandonné par Patrick). Une règle « concordante » l'est donc avec les sources A à D seulement.

## Résultat général

- 81 exemples sur 81 existent dans le texte importé (aucun numéro de mot faux).
- Sur ces 81 exemples, 6 ont dans la police une couleur différente de celle annoncée (détail ci-dessous).
- Noms, durées et descriptions : la grande majorité concorde avec A et B. Les points divergents ou ambigus sont les suivants.

## Points divergents ou ambigus

| N° | Entrée de Mawaqit | Constat | Sources |
|---|---|---|---|
| 1 | **Madd Jaa'iz Munfasil (4-5 temps)** et **Madd Silah Kubra (4-5 temps)** | **Divergent sur la durée.** A écrit que le madd séparé et la ṣilah kubrā se font à « deux, quatre ou cinq temps » (au choix du lecteur, toujours le même). Mawaqit ne donne que 4-5. La légende de Mawaqit les met pourtant en rouge « 4 ou 5 », comme la police. | A (p. 42 et 43) |
| 2 | **Idghaam (Assimilation)** | **Ambigu.** Le titre dit « Idghaam » mais le texte décrit une lettre non prononcée (lām de « ash-shams »), et l'exemple est le même que pour « Laam Ash-Shamsiyyah » (1:1:3). Ce n'est pas la définition de l'idghām (fusion d'une lettre dans la suivante). | A (définition de l'idghām) |
| 3 | **Madd 'Aarid Lis-Sukoon** (deux entrées) | **Doublon.** Même nom deux fois : la première sans exemple (« lors de l'arrêt sur un mot »), la seconde avec exemples (« à la fin d'un verset ou à un signe Waqf »). Les durées 2-4-6 concordent avec A et B. | A, B |
| 4 | **Madd (Prolongation)** : « Les lettres rouges indiquent un allongement obligatoire… trois variations » | **Ambigu.** Les trois pastilles sont rouge foncé, rouge et orange. Or l'orange (ʿāriḍ, līn) et le « Jaa'iz Munfasil » sont des madd **permis**, pas obligatoires. Même contradiction dans « Madd Waajib (4-5 temps) », qui regroupe « Jaa'iz Munfasil ». | A (munfaṣil = facultatif), B |
| 5 | **Madd Laazim (6 temps), « environ une demi-seconde »** | **Non vérifiable.** Les six temps concordent avec A et B, mais aucune source consultée ne donne de durée en secondes. | A, B |
| 6 | **Alif Al-Tafreeq** : « à la fin du mot ou parfois au milieu » | **Divergent en partie.** Les sources décrivent l'alif écrit après le wāw du pluriel des verbes (donc en fin de mot). « Parfois au milieu » n'est confirmé par aucune. L'exemple 2:6:3 (kafarū) est bien de ce type. | A (note 12), C |
| 7 | **Hamzat Al-Wasl** (texte coupé) et **Hamzat Al-Wasl dans les mots** | **Non vérifiable en entier.** La suite du texte de la première entrée n'est pas visible sur la capture. Les deux entrées se recoupent. Hamzat al-wasl n'est pas traitée dans A ; l'explication du petit ṣād est cohérente avec le mushaf mais non confirmée par B ou C. | – |
| 8 | **Madd Jaa'iz Munfasil** (texte coupé) | Texte coupé après « commence par… » ; la fin n'est pas disponible. | – |
| 9 | **Madd Al-'Iwad (noir)** | **Concordant pour la règle** (alif qui remplace le tanwīn de fatḥa à l'arrêt, 2 temps : A). **Noir** : la police ne colore pas ces mots (18:2:15, 18:3:3 sont sans couleur). On ne peut donc pas l'identifier au clic sur une couleur. | A, D |
| 10 | **Tarqeeq** (noir), **Izhaar** (noir) | Définitions concordantes (A : izhār = lettres de la gorge ء ه ع ح غ خ ; tarqīq = amincissement). Noirs : pas de couleur dans la police, donc non identifiables au clic. | A, D |
| 11 | **Idghaam Mutamaathilayn**, exemples 21:6:7 et 21:6:8 | **Exemple qui ne correspond pas.** Ces mots sont « afahum » et « yu'minūn » (mīm sākin suivi de yā : ce n'est pas deux lettres identiques). La paire qui correspond dans ce verset est « qablahum min » (21:6:3-4, mīm + mīm). Il peut s'agir d'un décalage de numérotation de Mawaqit ou d'une erreur. | E, D, A |
| 12 | Autres écarts de couleur (police) | 16:106:5 « baʿdi », 3:169:9 « bal », 72:12:4 « lan » : le mot suivant l'iqlāb ou l'idghām n'est pas coloré dans la police alors que Mawaqit lui donne du gris ; 30:33:6 « rabbahum » est bleu foncé (tafkhīm) dans la police. Écarts probablement liés à des choix de coloration différents, sans erreur de règle. | D |
| 13 | **Légende de Quran Foundation** : « Separated madd (2/4/6) » pour l'orange | **Divergent.** Dans la police, les exemples de madd séparé (2:29:10, 2:30:10) sont en **rouge**, et Mawaqit met l'orange pour ʿāriḍ lis-sukūn et līn (2-4-6). Le nom de la légende de Quran Foundation est donc trompeur pour l'orange. L'application n'affiche plus ces noms anglais. | D, B |
| 14 | **Madd Al-Farq** (rouge foncé) | **Concordant** : nom réel, 6 temps, hamza interrogative devant l'article (A : ءآلذكرين, ءآلله ; B). Nom peu courant, mais attesté. | A, B |

## Règles concordantes avec les sources A à D (aucune divergence relevée)

Madd Laazim Kalimi Muthaqqal (6 temps, A et B), Madd Laazim Harfi (A et B), Madd Waajib Muttasil (4-5, A : « quatre ou cinq temps », jamais moins), Madd Al-Leen (2-4-6, A et B), Madd Tabee'i (2 temps), Alif Khanjariyyah, Madd Silah Sughra (2 temps, entre deux voyelles brèves, A), Ghunnah (2 temps, A), Ikhfaa' (« quinze lettres », A), Ikhfaa' Shafawi (A), Noun Mushaddadah et Meem Mushaddadah (A : ghunna de deux temps sur le nūn ou mīm avec shadda), Iqlaab (A), Idghaam avec Ghunnah (A), Idghaam Kaamil, Mutajaanisayn, Mutaqaaribayn (définitions standard, exemples cohérents avec le texte), Idghaam Mutamaathilayn (définition : A ; « avec ou sans ghunna » concorde : A), Tafkheem (A), Qalqalah (lettres ق ط ب ج د = « qutbu jadin », A), Laam Ash-Shamsiyyah (A, C), Marsum Khilaf Al-Lafz (exemple 2:3:5 cohérent ; terme non traité par A à C), Signes de Waqf, Marqueur de fin de verset et Marqueur de continuation (entrées descriptives, rien à contredire).

## Ce qui est proposé (à décider par Patrick)

1. Durée du madd séparé et de la ṣilah kubrā : laisser « 4-5 » tel que Mawaqit, ou ajouter la mention « certaines sources disent 2, 4 ou 5 » ? (point 1)
2. Garder tel quel les entrées ambiguës (2, 3, 4, 6), ou les masquer jusqu'à vérification par un enseignant ? Aujourd'hui elles sont toutes affichées, comme sur Mawaqit.
3. Exemples 21:6:7 et 21:6:8 : garder, ou retirer ? (point 11)
4. Retirer la mention « environ une demi-seconde » ? (point 5)
