# Mode défilement du livre Tawbah

## Ce que c'est

Dans Lecture, le bouton **« Défilement (Tawbah) »** (à côté de « Livre (Tawbah) ») affiche la sourate de la page courante en continu : les versets défilent, avec le texte français du livre Tawbah. Un clic sur le **petit numéro cerclé** à la fin d'une phrase ouvre la **note de bas de page** correspondante dans une petite fenêtre en bas de l'écran (bouton ✕ pour la fermer, lien « Voir la page n du livre » pour ouvrir l'image de la page). Le mode page par page (« Livre (Tawbah) », images) est inchangé.

## D'où vient le texte

De la couche texte du PDF (reconnaissance de caractères, avec des fautes). **Rien n'est réécrit** : `scripts/extraire-tawbah.mjs` découpe le texte en versets (d'après les petits numéros de verset), relie chaque numéro en exposant à la note du même numéro **page par page**, recolle les notes qui débordent sur la page suivante, puis contrôle le résultat. Ce qui n'est pas sûr n'est pas affiché : « Verset non disponible : lecture automatique douteuse » + lien vers l'image de la page. Les chiffres et la liste des passages douteux sont dans `docs/controle-tawbah.md` et `docs/controle-tawbah-detail.md`.

Reconstruire les données (le PDF reste hors du dépôt) :

```
npm run donnees                                  # une fois, pour que les pages du mushaf existent
node scripts/extraire-tawbah.mjs "/chemin/vers/le-livre.pdf"   # nécessite pdftotext (poppler)
npm run donnees                                  # copie le résultat dans public/data/tawbah-texte/
```

## Comment tester (téléphone ou PC)

1. `npm run build` puis `npx vite preview --port 4173`, ouvrir http://localhost:4173/.
2. Aller à la page 33 (#/page/33), toucher « Défilement (Tawbah) ». On arrive sur le verset 2:211.
3. Toucher le petit numéro après « Il lui soit parvenu » : la note 1 apparaît. Le verset 2:213 affiche « non disponible » (un mot mal lu par l'OCR) avec un lien vers l'image de la page.
4. Pour comparer : toucher « Livre (Tawbah) » : l'image de la même page, notes en bas.
5. Tester en largeur de téléphone : outils de développement du navigateur (F12), mode appareil, 400 px de large.
