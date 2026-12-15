# Coran

Application web gratuite pour lire et étudier le Coran (riwaya Hafs), installable sur téléphone et sur PC, hébergée sur GitHub Pages.

- Cahier des charges : [CONSIGNES.md](CONSIGNES.md)
- Étape 1, sources et plan technique : [docs/etape-1-sources-et-plan.md](docs/etape-1-sources-et-plan.md)
- Étape 1, réponses aux points 1 à 12 : [docs/etape-1-reponses.md](docs/etape-1-reponses.md)
- Étape 1, solutions aux blocages : [docs/etape-1-solutions.md](docs/etape-1-solutions.md)
- **Étape 1, plan retenu : [docs/etape-1-plan.md](docs/etape-1-plan.md)**
- Étape 2, lecture du mushaf et traduction : [docs/etape-2.md](docs/etape-2.md)
- Décisions et autorisations à demander : [docs/decisions.md](docs/decisions.md)

Étape 1 (cadrage) terminée. Étape 2 (mushaf de 604 pages, navigation, marque-pages, arabe + français) en cours de validation.

## Commandes

```
npm ci                     # installe les outils
npm run sources:telecharger  # télécharge les sources et vérifie leurs empreintes SHA-256
npm run donnees            # prépare public/data et contrôle la cohérence (604 pages, 6 236 versets)
npm run dev                # lance le site en local
npm run check && npm run build
```
