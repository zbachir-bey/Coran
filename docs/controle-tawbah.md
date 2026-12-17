# Contrôle du texte français du livre Tawbah (mode défilement)

Ce fichier est produit par `scripts/extraire-tawbah.mjs`. Le texte vient de la couche texte du PDF (une reconnaissance de caractères, avec des fautes) : il est repris **tel quel**, rien n'est réécrit ni corrigé. Le script range (versets, notes) et contrôle ; ce qui n'est pas sûr n'est **pas affiché** (« non disponible » + renvoi à l'image de la page).

## Chiffres

| | Sûr | Total | Taux |
|---|---|---|---|
| Versets affichés | 3986 | 6236 | 63.9 % |
| Notes affichées | 1849 | 3579 | 51.7 % |
| Pages dont la numérotation des versets est entièrement vérifiée | 374 | 604 | 61.9 % |

- Pages où au moins une note n'a pas pu être rattachée à son petit numéro (le numéro n'est pas lu dans le texte) : 356. Ces notes restent consultables dans « Notes de la page sans renvoi lu » sous le dernier verset de la page.
- Numéros de verset lus avec un chiffre faux mais confirmés par la suite logique : 702 (le texte du verset n'est pas touché).
- Pages dont les frontières de versets ont été retenues par comptage (nombre de numéros candidats = nombre de versets attendus) : 62.
- Symboles calligraphiques (formules de révérence, images dans le livre) remplacés par le repère « symbole » : 686. Passages en écriture arabe illisibles remplacés par le repère « arabe » dans 602 notes.

## Contrôles automatiques appliqués

1. **Versets** : la liste des versets de chaque page du livre est celle de la page du mushaf (même numéro de page). Les petits numéros de verset lus doivent suivre cette liste sans trou ; un chiffre mal lu est accepté s'il ne change qu'un chiffre. Un verset dont le numéro manque, ou qui est mêlé à son voisin, est marqué douteux.
2. **Notes** : les notes de bas de page doivent être numérotées sans trou ; une note qui déborde sur la page suivante est recollée à la note précédente.
3. **Renvois** : chaque petit numéro est relié à la note du même numéro (numéro lu, ou position quand l'OCR a mis une apostrophe ou un point à la place du chiffre). Un renvoi illisible devient « ? » non cliquable.
4. **Mots** : chaque mot doit être dans le dictionnaire français (Hunspell) ; hors dictionnaire, il n'est accepté que s'il ressemble à un nom ou à une translittération répétés dans le livre. Les mots coupés par l'OCR (« man ière »), les signes étrangers et les lettres isolées rendent le passage douteux.

**Limites** : ces contrôles détectent surtout les fautes visibles ; un accent perdu ou une lettre changée en un autre mot français valide peut passer. Le texte affiché reste donc une lecture automatique : la page en image fait foi (message affiché dans l'application). Les crochets fermants sont souvent lus « ) » à la place de « ] » : le texte est affiché comme lu (à décider avec Patrick).

## Par sourate

| Sourate | Versets sûrs | Total | Taux |
|---|---|---|---|
| 1. Al-Fatihah · L'ouverture | 2 | 7 | 28.6 % |
| 2. Al-Baqarah · La vache | 184 | 286 | 64.3 % |
| 3. Ali 'Imran · La famille de 'imran | 145 | 200 | 72.5 % |
| 4. An-Nisa · Les femmes | 122 | 176 | 69.3 % |
| 5. Al-Ma'idah · La table servie | 83 | 120 | 69.2 % |
| 6. Al-An'am · Les bestiaux | 117 | 165 | 70.9 % |
| 7. Al-A'raf · Al-A'raf | 164 | 206 | 79.6 % |
| 8. Al-Anfal · Le butin | 53 | 75 | 70.7 % |
| 9. At-Tawbah · Le repentir | 96 | 129 | 74.4 % |
| 10. Yunus · Jonas | 84 | 109 | 77.1 % |
| 11. Hud · Houd | 82 | 123 | 66.7 % |
| 12. Yusuf · Joseph | 72 | 111 | 64.9 % |
| 13. Ar-Ra'd · Le tonnerre | 28 | 43 | 65.1 % |
| 14. Ibrahim · Abraham | 36 | 52 | 69.2 % |
| 15. Al-Hijr · Al-Hijr | 73 | 99 | 73.7 % |
| 16. An-Nahl · Les abeilles | 91 | 128 | 71.1 % |
| 17. Al-Isra · Le voyage nocturne | 86 | 111 | 77.5 % |
| 18. Al-Kahf · La caverne | 75 | 110 | 68.2 % |
| 19. Maryam · Marie | 64 | 98 | 65.3 % |
| 20. Taha · Ta-Ha | 93 | 135 | 68.9 % |
| 21. Al-Anbya · Les prophètes | 70 | 112 | 62.5 % |
| 22. Al-Hajj · Le pèlerinage | 41 | 78 | 52.6 % |
| 23. Al-Mu'minun · Les croyants | 73 | 118 | 61.9 % |
| 24. An-Nur · La lumière | 42 | 64 | 65.6 % |
| 25. Al-Furqan · Le discernement | 53 | 77 | 68.8 % |
| 26. Ash-Shu'ara · Les poètes | 151 | 227 | 66.5 % |
| 27. An-Naml · Les fourmis | 70 | 93 | 75.3 % |
| 28. Al-Qasas · Le récit | 68 | 88 | 77.3 % |
| 29. Al-'Ankabut · L'araignée | 43 | 69 | 62.3 % |
| 30. Ar-Rum · Les romains | 39 | 60 | 65.0 % |
| 31. Luqman · Louqman | 17 | 34 | 50.0 % |
| 32. As-Sajdah · La prosternation | 26 | 30 | 86.7 % |
| 33. Al-Ahzab · Les coalisés | 50 | 73 | 68.5 % |
| 34. Saba · Saba' | 38 | 54 | 70.4 % |
| 35. Fatir · Le Créateur | 37 | 45 | 82.2 % |
| 36. Ya-Sin · Ya-Sin | 54 | 83 | 65.1 % |
| 37. As-Saffat · Les rangés | 111 | 182 | 61.0 % |
| 38. Sad · Sad | 56 | 88 | 63.6 % |
| 39. Az-Zumar · Les groupes | 51 | 75 | 68.0 % |
| 40. Ghafir · Le Pardonneur | 59 | 85 | 69.4 % |
| 41. Fussilat · Les versets explicites | 32 | 54 | 59.3 % |
| 42. Ash-Shuraa · La concertation | 33 | 53 | 62.3 % |
| 43. Az-Zukhruf · L'ornement | 58 | 89 | 65.2 % |
| 44. Ad-Dukhan · La fumée | 40 | 59 | 67.8 % |
| 45. Al-Jathiyah · L'agenouillée | 19 | 37 | 51.4 % |
| 46. Al-Ahqaf · Al-Ahqaf | 22 | 35 | 62.9 % |
| 47. Muhammad · Mouhammad | 23 | 38 | 60.5 % |
| 48. Al-Fath · La victoire éclatante | 21 | 29 | 72.4 % |
| 49. Al-Hujurat · Les appartements | 11 | 18 | 61.1 % |
| 50. Qaf · Qaf | 24 | 45 | 53.3 % |
| 51. Adh-Dhariyat · Qui éparpillent | 47 | 60 | 78.3 % |
| 52. At-Tur · Le mont At-Tour | 40 | 49 | 81.6 % |
| 53. An-Najm · L'étoile | 35 | 62 | 56.5 % |
| 54. Al-Qamar · La lune | 43 | 55 | 78.2 % |
| 55. Ar-Rahman · Le Tout Miséricordieux | 65 | 78 | 83.3 % |
| 56. Al-Waqi'ah · L'inévitable | 67 | 96 | 69.8 % |
| 57. Al-Hadid · Le fer | 13 | 29 | 44.8 % |
| 58. Al-Mujadila · La discussion | 13 | 22 | 59.1 % |
| 59. Al-Hashr · L'exode | 13 | 24 | 54.2 % |
| 60. Al-Mumtahanah · L'éprouvée | 10 | 13 | 76.9 % |
| 61. As-Saf · Le rang | 9 | 14 | 64.3 % |
| 62. Al-Jumu'ah · Le vendredi | 7 | 11 | 63.6 % |
| 63. Al-Munafiqun · Les hypocrites | 5 | 11 | 45.5 % |
| 64. At-Taghabun · La grande perte | 8 | 18 | 44.4 % |
| 65. At-Talaq · Le divorce | 8 | 12 | 66.7 % |
| 66. At-Tahrim · L'interdiction | 5 | 12 | 41.7 % |
| 67. Al-Mulk · La royauté | 23 | 30 | 76.7 % |
| 68. Al-Qalam · La plume | 40 | 52 | 76.9 % |
| 69. Al-Haqqah · L'inéluctable | 42 | 52 | 80.8 % |
| 70. Al-Ma'arij · Les voies d'ascension | 36 | 44 | 81.8 % |
| 71. Nuh · Noé | 15 | 28 | 53.6 % |
| 72. Al-Jinn · Les djinns | 17 | 28 | 60.7 % |
| 73. Al-Muzzammil · L'enveloppé | 0 | 20 | 0.0 % |
| 74. Al-Muddaththir · Celui qui se couvre | 12 | 56 | 21.4 % |
| 75. Al-Qiyamah · La résurrection | 30 | 40 | 75.0 % |
| 76. Al-Insan · L'homme | 18 | 31 | 58.1 % |
| 77. Al-Mursalat · Les envoyés | 16 | 50 | 32.0 % |
| 78. An-Naba · La nouvelle | 11 | 40 | 27.5 % |
| 79. An-Nazi'at · Ceux qui arrachent | 32 | 46 | 69.6 % |
| 80. 'Abasa · Il s'est renfrogné | 6 | 42 | 14.3 % |
| 81. At-Takwir · L'obscurcissement | 3 | 29 | 10.3 % |
| 82. Al-Infitar · La rupture | 0 | 19 | 0.0 % |
| 83. Al-Mutaffifin · Les fraudeurs | 22 | 36 | 61.1 % |
| 84. Al-Inshiqaq · La déchirure | 17 | 25 | 68.0 % |
| 85. Al-Buruj · Les constellations | 4 | 22 | 18.2 % |
| 86. At-Tariq · L'astre nocturne | 3 | 17 | 17.6 % |
| 87. Al-A'la · Le Très-Haut | 8 | 19 | 42.1 % |
| 88. Al-Ghashiyah · L'enveloppante | 4 | 26 | 15.4 % |
| 89. Al-Fajr · L'aube | 7 | 30 | 23.3 % |
| 90. Al-Balad · La cité | 14 | 20 | 70.0 % |
| 91. Ash-Shams · Le soleil | 4 | 15 | 26.7 % |
| 92. Al-Layl · La nuit | 10 | 21 | 47.6 % |
| 93. Ad-Duhaa · Le jour montant | 1 | 11 | 9.1 % |
| 94. Ash-Sharh · L'ouverture | 1 | 8 | 12.5 % |
| 95. At-Tin · Les figues | 0 | 8 | 0.0 % |
| 96. Al-'Alaq · L'adhérence | 3 | 19 | 15.8 % |
| 97. Al-Qadr · La destinée | 0 | 5 | 0.0 % |
| 98. Al-Bayyinah · La preuve | 0 | 8 | 0.0 % |
| 99. Az-Zalzalah · Le séisme | 0 | 8 | 0.0 % |
| 100. Al-'Adiyat · Les coursiers | 0 | 11 | 0.0 % |
| 101. Al-Qari'ah · Le fracas | 0 | 11 | 0.0 % |
| 102. At-Takathur · La course aux richesses | 0 | 8 | 0.0 % |
| 103. Al-'Asr · Le temps | 1 | 3 | 33.3 % |
| 104. Al-Humazah · Les calomniateurs | 3 | 9 | 33.3 % |
| 105. Al-Fil · L'éléphant | 0 | 5 | 0.0 % |
| 106. Quraysh · Les Quraysh | 3 | 4 | 75.0 % |
| 107. Al-Ma'un · L'entraide | 3 | 7 | 42.9 % |
| 108. Al-Kawthar · L'abondance | 0 | 3 | 0.0 % |
| 109. Al-Kafirun · Les mécréants | 3 | 6 | 50.0 % |
| 110. An-Nasr · Le secours | 0 | 3 | 0.0 % |
| 111. Al-Masad · Les fibres | 0 | 5 | 0.0 % |
| 112. Al-Ikhlas · La sincérité | 1 | 4 | 25.0 % |
| 113. Al-Falaq · L'aube naissante | 3 | 5 | 60.0 % |
| 114. An-Nas · Les humains | 0 | 6 | 0.0 % |
