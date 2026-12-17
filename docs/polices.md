# Polices du mushaf hébergées dans le projet

## Pourquoi
Jusqu'ici, chaque déploiement retéléchargeait les 1 209 polices chez Quran Foundation et refusait de publier si une empreinte avait changé. Le 16-17/12/2026, 15 polices V4 ont changé chez eux : le déploiement s'est arrêté, même sur `main`. Les polices sont maintenant copiées dans le dépôt (`sources/polices/`), sans modification, et le déploiement les lit là : il ne dépend plus de leur site.

## Contenu
- `sources/polices/v2/p1..p604.woff2` : mode Lecture (QCF V2).
- `sources/polices/v4/p1..p604.woff2` : mode Tajwid (QCF V4 Tajweed).
- `sources/polices/noms-sourates/sura_names.woff2` : noms des sourates.
- Taille : environ 145 Mo. Chaque fichier a son empreinte SHA-256 dans `sources/manifest.json` (champ `local`) ; `node scripts/fetch-sources.mjs` la vérifie à chaque déploiement.
- Les polices TTF ne sont plus utilisées : les données du tajwid (positions des parties colorées) sont lues dans les polices woff2 affichées, décompressées en mémoire (paquet `wawoff2`).

## Version choisie pour les 15 polices qui ont changé
Comparaison faite le 17/12/2026 (glyphes, couches de couleur COLR, palettes CPAL, largeurs).
- Pour 10 pages (55, 90, 132, 247, 250, 253, 266, 316, 372, 597), seul le fichier TTF a changé : écart d'au plus 1 unité sur 2 500, invisible. Le woff2 affiché n'a pas changé.
- Pour 5 pages (18, 65, 94, 296, 559), le woff2 a changé chez Quran Foundation. Différences réelles : palettes (gris et noir décalés de quelques unités sur 255, invisible), et dans 8 mots un signe ou une lettre redessiné (p18 : cadre autour d'un signe, ovale avant, rectangle incliné après ; p65 : kasra de « تعقلون » plus bas ; p94 et p296 : une marque déplacée ; p559 : deux mots un peu plus larges).
- On n'a pas pu établir si c'est un correctif ou une régression. **La copie hébergée est celle du 15/12 (celle que tu avais testée et qui est en ligne)** : rien ne change à l'écran. Pour passer à la nouvelle version, il suffira de remplacer ces 5 fichiers et leur empreinte dans le manifeste.
- `node scripts/fetch-sources.mjs --origine` indique si Quran Foundation a de nouveau modifié des polices (information seulement, rien n'est modifié).

## Licence
- Conditions pour développeurs de Quran Foundation (api-docs.quran.foundation/legal/developer-terms, relevées le 17/12/2026) : on peut mettre en cache ou intégrer les polices et images du mushaf obtenues par leurs adresses documentées, si le développeur a un compte actif dans la Developer Console et cite Quran Foundation dans l'application. Les mêmes conditions précisent que mettre du contenu Quran Foundation dans un dépôt de code public est une redistribution : le cas des polices n'y est pas tranché explicitement.
- Les polices elles-mêmes portent « King Fahad Complex, All rights reserved » et, pour les couleurs du tajwid, une demande d'accord préalable du Complexe et de Dar Almarifa pour l'impression et la publication (autorisation demandée par courrier, risque assumé par le propriétaire du projet).
- Crédit dans l'application : déjà affiché (page Sources).

## Hors ligne
Les polices sont servies par le site lui-même (même origine), contrôlées par empreinte, puis gardées par le service worker. Réglages > « Mushaf hors connexion » télécharge d'un coup les pages et polices du mode Lecture ou du mode Tajwid.
