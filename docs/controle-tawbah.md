# Contrôle du texte français du livre Tawbah (mode défilement)

Ce fichier est produit par `scripts/extraire-tawbah.mjs`. Le texte vient d'une **lecture des images des pages** (`scripts/ocr-tawbah.py` : tesseract 5, modèle français, pages rendues à 400 dpi ; les petits numéros de renvois et de versets sont relus à part à 1200 dpi). La couche texte d'Acrobat n'est plus utilisée. Le texte est repris **tel que lu** : le sens n'est jamais modifié. Le script range (versets, notes), contrôle et **signale mot par mot** ce qui n'est pas sûr (le verset reste affiché, seul le mot douteux est souligné).

## Chiffres

| | Sûr | Total | Taux |
|---|---|---|---|
| Versets sans aucun mot douteux et bien délimités | 3921 | 6236 | 62,9 % |
| Notes sans aucun mot douteux | 1644 | 3924 | 41,9 % |
| Pages dont la numérotation des versets est entièrement vérifiée | 531 | 604 | 87,9 % |

(Avant la nouvelle lecture : versets sûrs 63,9 %, notes sûres 51,7 %.)

- Mots douteux : 3195 dans les versets, 4323 dans les notes (liste complète pour relecture : `relecture-tawbah/`).
- Versets dont la délimitation est douteuse (numéro de verset non lu, texte possiblement mêlé à celui du voisin) : 255.
- Renvois de notes : 2954 lus directement, 6 déduits de la suite 1, 2, 3… de la page (un seul choix possible), 99 sans note retrouvée. Pages où au moins une note n'a pas pu être rattachée à son renvoi : 460.
- Numéros de verset lus avec un chiffre faux mais confirmés par la suite logique : 209.
- Mots collés par la lecture et séparés (résultat composé de mots du dictionnaire) : 1853, journal dans `docs/journal-corrections-segmentation-tawbah.md`.
- Symboles calligraphiques (formules de révérence, images dans le livre) remplacés par le repère « symbole » : 924. Passages en écriture arabe remplacés par le repère « arabe » dans 169 notes.

## Contrôles automatiques appliqués

1. **Versets** : la liste des versets de chaque page du livre est celle de la page du mushaf (même numéro de page). Les petits numéros de verset lus doivent suivre cette liste ; un verset dont le numéro manque est signalé (délimitation douteuse).
2. **Notes et renvois** : les notes de bas de page doivent être numérotées sans trou ; un renvoi (petit numéro en exposant) est détecté d'après sa forme, sa taille et sa position, lu à part en chiffres seulement, puis relié à la note du même numéro **de la même page**. Une note qui déborde sur la page suivante est recollée.
3. **Mots** : chaque mot doit être dans le dictionnaire français (Hunspell) ou être une translittération arabe répétée et bien lue dans le livre ; la translittération (Ḥ, ṭ, ṣ, ḍ, ẓ, ʿ, ʾ, accents, ﷺ) fait partie du jeu de caractères admis. Un mot hors dictionnaire, un caractère étranger, une lettre isolée, une lecture peu sûre (confiance faible) ou un point souscrit (que la lecture ne sait pas distinguer) rend **ce mot seulement** douteux.

**Limites** : un accent perdu ou une lettre changée en un autre mot français valide peut passer. Les signes diacritiques de la translittération (ā/â, ḥ/h…) sont les plus souvent mal lus : ils sont signalés quand le mot est rare, mal lu ou porte un point souscrit. La page en image fait foi. Les crochets fermants sont souvent lus « ) » à la place de « ] » : seule correction décidée par Patrick, « ) » devient « ] » quand il ferme un « [ » resté ouvert ; chaque correction est dans `docs/journal-corrections-crochets-2026-12-17.md`.

## Par sourate

| Sourate | Versets sûrs | Total | Taux |
|---|---|---|---|
| 1. Al-Fatihah · L'ouverture | 4 | 7 | 57,1 % |
| 2. Al-Baqarah · La vache | 146 | 286 | 51,0 % |
| 3. Ali 'Imran · La famille de 'imran | 120 | 200 | 60,0 % |
| 4. An-Nisa · Les femmes | 89 | 176 | 50,6 % |
| 5. Al-Ma'idah · La table servie | 69 | 120 | 57,5 % |
| 6. Al-An'am · Les bestiaux | 91 | 165 | 55,2 % |
| 7. Al-A'raf · Al-A'raf | 121 | 206 | 58,7 % |
| 8. Al-Anfal · Le butin | 57 | 75 | 76,0 % |
| 9. At-Tawbah · Le repentir | 81 | 129 | 62,8 % |
| 10. Yunus · Jonas | 70 | 109 | 64,2 % |
| 11. Hud · Houd | 64 | 123 | 52,0 % |
| 12. Yusuf · Joseph | 75 | 111 | 67,6 % |
| 13. Ar-Ra'd · Le tonnerre | 28 | 43 | 65,1 % |
| 14. Ibrahim · Abraham | 27 | 52 | 51,9 % |
| 15. Al-Hijr · Al-Hijr | 62 | 99 | 62,6 % |
| 16. An-Nahl · Les abeilles | 80 | 128 | 62,5 % |
| 17. Al-Isra · Le voyage nocturne | 82 | 111 | 73,9 % |
| 18. Al-Kahf · La caverne | 67 | 110 | 60,9 % |
| 19. Maryam · Marie | 70 | 98 | 71,4 % |
| 20. Taha · Ta-Ha | 80 | 135 | 59,3 % |
| 21. Al-Anbya · Les prophètes | 78 | 112 | 69,6 % |
| 22. Al-Hajj · Le pèlerinage | 43 | 78 | 55,1 % |
| 23. Al-Mu'minun · Les croyants | 92 | 118 | 78,0 % |
| 24. An-Nur · La lumière | 45 | 64 | 70,3 % |
| 25. Al-Furqan · Le discernement | 49 | 77 | 63,6 % |
| 26. Ash-Shu'ara · Les poètes | 168 | 227 | 74,0 % |
| 27. An-Naml · Les fourmis | 59 | 93 | 63,4 % |
| 28. Al-Qasas · Le récit | 57 | 88 | 64,8 % |
| 29. Al-'Ankabut · L'araignée | 38 | 69 | 55,1 % |
| 30. Ar-Rum · Les romains | 41 | 60 | 68,3 % |
| 31. Luqman · Louqman | 24 | 34 | 70,6 % |
| 32. As-Sajdah · La prosternation | 24 | 30 | 80,0 % |
| 33. Al-Ahzab · Les coalisés | 47 | 73 | 64,4 % |
| 34. Saba · Saba' | 33 | 54 | 61,1 % |
| 35. Fatir · Le Créateur | 31 | 45 | 68,9 % |
| 36. Ya-Sin · Ya-Sin | 57 | 83 | 68,7 % |
| 37. As-Saffat · Les rangés | 131 | 182 | 72,0 % |
| 38. Sad · Sad | 46 | 88 | 52,3 % |
| 39. Az-Zumar · Les groupes | 49 | 75 | 65,3 % |
| 40. Ghafir · Le Pardonneur | 54 | 85 | 63,5 % |
| 41. Fussilat · Les versets explicites | 29 | 54 | 53,7 % |
| 42. Ash-Shuraa · La concertation | 35 | 53 | 66,0 % |
| 43. Az-Zukhruf · L'ornement | 63 | 89 | 70,8 % |
| 44. Ad-Dukhan · La fumée | 37 | 59 | 62,7 % |
| 45. Al-Jathiyah · L'agenouillée | 25 | 37 | 67,6 % |
| 46. Al-Ahqaf · Al-Ahqaf | 22 | 35 | 62,9 % |
| 47. Muhammad · Mouhammad | 26 | 38 | 68,4 % |
| 48. Al-Fath · La victoire éclatante | 15 | 29 | 51,7 % |
| 49. Al-Hujurat · Les appartements | 13 | 18 | 72,2 % |
| 50. Qaf · Qaf | 28 | 45 | 62,2 % |
| 51. Adh-Dhariyat · Qui éparpillent | 43 | 60 | 71,7 % |
| 52. At-Tur · Le mont At-Tour | 33 | 49 | 67,3 % |
| 53. An-Najm · L'étoile | 45 | 62 | 72,6 % |
| 54. Al-Qamar · La lune | 37 | 55 | 67,3 % |
| 55. Ar-Rahman · Le Tout Miséricordieux | 53 | 78 | 67,9 % |
| 56. Al-Waqi'ah · L'inévitable | 68 | 96 | 70,8 % |
| 57. Al-Hadid · Le fer | 19 | 29 | 65,5 % |
| 58. Al-Mujadila · La discussion | 10 | 22 | 45,5 % |
| 59. Al-Hashr · L'exode | 11 | 24 | 45,8 % |
| 60. Al-Mumtahanah · L'éprouvée | 8 | 13 | 61,5 % |
| 61. As-Saf · Le rang | 9 | 14 | 64,3 % |
| 62. Al-Jumu'ah · Le vendredi | 8 | 11 | 72,7 % |
| 63. Al-Munafiqun · Les hypocrites | 8 | 11 | 72,7 % |
| 64. At-Taghabun · La grande perte | 13 | 18 | 72,2 % |
| 65. At-Talaq · Le divorce | 8 | 12 | 66,7 % |
| 66. At-Tahrim · L'interdiction | 7 | 12 | 58,3 % |
| 67. Al-Mulk · La royauté | 21 | 30 | 70,0 % |
| 68. Al-Qalam · La plume | 37 | 52 | 71,2 % |
| 69. Al-Haqqah · L'inéluctable | 38 | 52 | 73,1 % |
| 70. Al-Ma'arij · Les voies d'ascension | 25 | 44 | 56,8 % |
| 71. Nuh · Noé | 18 | 28 | 64,3 % |
| 72. Al-Jinn · Les djinns | 16 | 28 | 57,1 % |
| 73. Al-Muzzammil · L'enveloppé | 16 | 20 | 80,0 % |
| 74. Al-Muddaththir · Celui qui se couvre | 31 | 56 | 55,4 % |
| 75. Al-Qiyamah · La résurrection | 26 | 40 | 65,0 % |
| 76. Al-Insan · L'homme | 23 | 31 | 74,2 % |
| 77. Al-Mursalat · Les envoyés | 29 | 50 | 58,0 % |
| 78. An-Naba · La nouvelle | 29 | 40 | 72,5 % |
| 79. An-Nazi'at · Ceux qui arrachent | 33 | 46 | 71,7 % |
| 80. 'Abasa · Il s'est renfrogné | 28 | 42 | 66,7 % |
| 81. At-Takwir · L'obscurcissement | 20 | 29 | 69,0 % |
| 82. Al-Infitar · La rupture | 13 | 19 | 68,4 % |
| 83. Al-Mutaffifin · Les fraudeurs | 15 | 36 | 41,7 % |
| 84. Al-Inshiqaq · La déchirure | 17 | 25 | 68,0 % |
| 85. Al-Buruj · Les constellations | 14 | 22 | 63,6 % |
| 86. At-Tariq · L'astre nocturne | 12 | 17 | 70,6 % |
| 87. Al-A'la · Le Très-Haut | 7 | 19 | 36,8 % |
| 88. Al-Ghashiyah · L'enveloppante | 13 | 26 | 50,0 % |
| 89. Al-Fajr · L'aube | 21 | 30 | 70,0 % |
| 90. Al-Balad · La cité | 8 | 20 | 40,0 % |
| 91. Ash-Shams · Le soleil | 8 | 15 | 53,3 % |
| 92. Al-Layl · La nuit | 9 | 21 | 42,9 % |
| 93. Ad-Duhaa · Le jour montant | 7 | 11 | 63,6 % |
| 94. Ash-Sharh · L'ouverture | 5 | 8 | 62,5 % |
| 95. At-Tin · Les figues | 4 | 8 | 50,0 % |
| 96. Al-'Alaq · L'adhérence | 4 | 19 | 21,1 % |
| 97. Al-Qadr · La destinée | 5 | 5 | 100,0 % |
| 98. Al-Bayyinah · La preuve | 5 | 8 | 62,5 % |
| 99. Az-Zalzalah · Le séisme | 5 | 8 | 62,5 % |
| 100. Al-'Adiyat · Les coursiers | 2 | 11 | 18,2 % |
| 101. Al-Qari'ah · Le fracas | 5 | 11 | 45,5 % |
| 102. At-Takathur · La course aux richesses | 0 | 8 | 0,0 % |
| 103. Al-'Asr · Le temps | 2 | 3 | 66,7 % |
| 104. Al-Humazah · Les calomniateurs | 5 | 9 | 55,6 % |
| 105. Al-Fil · L'éléphant | 5 | 5 | 100,0 % |
| 106. Quraysh · Les Quraysh | 2 | 4 | 50,0 % |
| 107. Al-Ma'un · L'entraide | 3 | 7 | 42,9 % |
| 108. Al-Kawthar · L'abondance | 3 | 3 | 100,0 % |
| 109. Al-Kafirun · Les mécréants | 5 | 6 | 83,3 % |
| 110. An-Nasr · Le secours | 3 | 3 | 100,0 % |
| 111. Al-Masad · Les fibres | 0 | 5 | 0,0 % |
| 112. Al-Ikhlas · La sincérité | 2 | 4 | 50,0 % |
| 113. Al-Falaq · L'aube naissante | 0 | 5 | 0,0 % |
| 114. An-Nas · Les humains | 0 | 6 | 0,0 % |
