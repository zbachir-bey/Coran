# Contrôle de la relecture OCR de Houdas (Bukhari, français)

Généré à partir de `sources/locales/houdas-texte/rapport.json` (`node scripts/extraire-houdas.mjs <dossier OCR>`).

| Mesure | Valeur |
|---|---|
| Pages relues (images 400 dpi) | 2806 |
| Pages du livre retenues / écartées (garde, préfaces, tables, index) | 2567 / 239 |
| Lignes de notes de bas de page écartées | 3949 |
| Hadiths découpés | 7035 |
| Chapitres repérés | 3871 (dont 733 sans numéro lu) |
| Mots | 841228 |
| **Mots non signalés comme douteux** | **91.3 %** (73433 mots soulignés en orange) |
| Hadiths sans aucun mot douteux | 1.3 % (92) |
| Hadiths dont le début est incertain (numéro non lu) | 9.2 % (650) |
| Appels de note retirés / mots coupés recollés | 5360 / 4201 |

## Lecture honnête de ces chiffres

- « Non douteux » veut dire que le mot est au dictionnaire français avec une confiance correcte, **pas** qu'il est prouvé exact : un mot mal lu qui existe en français (par exemple « chien » pour « cluen ») peut passer. Le taux réel d'erreur n'est connu que par relecture à la main, faite ici sur un petit échantillon seulement.
- Les noms arabes translittérés (Khatläb, ‘Aïcha, Abou-Horëira) sont absents du dictionnaire : ils sont signalés s'ils sont lus avec une confiance faible ou rarement ; ils forment l'essentiel des mots orange.
- Les titres de chapitre en petites capitales sont mal lus : ils s'affichent en gris, tronqués, et ne servent pas à la recherche de façon fiable.
- Les hadiths sont longs : presque tous contiennent au moins un mot orange. Un mot orange n'est pas une erreur certaine.
- Le découpage s'appuie sur les numéros de hadith (souvent mal lus, d'où « début incertain ») et sur la hauteur des lignes ; l'attendu est d'environ 7 000 hadiths, 7035 ont été trouvés.
- Échantillon relu à la main : hadith n° 5 du chapitre XXIII (tome 2, page 631 du PDF) : texte identique à l'image, seuls « ‘Oqgba » et « El-[lasan » sont signalés à raison. Échantillon trop petit pour une conclusion.
