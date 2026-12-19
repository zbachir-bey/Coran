# Refonte du design : phase 0 (fondations)

Aucune fonction n'est retirée ni déplacée. Cette phase prépare le terrain pour les suivantes.

## Ce qui est ajouté

- **Police d'interface** Manrope (fichier `src/assets/polices/`, licence `docs/licences/manrope-OFL.txt`). Elle ne s'applique qu'aux titres, boutons, champs et menus. Le texte arabe, la traduction et le tajwid gardent leurs polices.
- **Jetons de style** `src/styles/tokens.css` : espacements, rayons, recette du verre dépoli (avec repli sans flou), durées d'animation, respect de « réduire les animations ».
- **Icônes** : jeu Lucide (ISC), généré par `npm run icones` dans `src/lib/icones-lucide.ts`, affiché par `src/components/Icone.svelte`.
- **Palettes** : `src/lib/palettes.js` (Classique, Bleu, Rose, Vert, Violet, Beige, Nuit). Choix dans Réglages, « Couleurs de l'application ». Mémorisé dans les réglages ; un ancien export sans palette garde « Classique ».
- **Icône de l'application** : `node scripts/preparer-icone-app.mjs` produit les PNG 192, 512, maskable et `apple-touch-icon`. Le manifeste les référence.
- **Crédits** : section « Interface » dans Sources.

## Contrôles

- `node scripts/etat-reference.mjs --ecrire` enregistre l'empreinte du texte affiché (pages du mushaf, versets, Tawbah, écrans) dans `docs/refonte/etat-reference.json` ; `--comparer` liste les différences. Il faut un serveur `vite preview` sur le port 4173 et Playwright.
- `node scripts/controle-contraste.mjs` calcule le contraste de chaque palette (interface et couleurs du tajwid).

## Non modifié volontairement

`theme-color` et `background_color` du manifeste (phase 1).
