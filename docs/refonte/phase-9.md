# Refonte du design : phase 9 (comptes)

Compte facultatif : sans compte, l'application marche exactement comme avant (tout reste sur l'appareil, export/import inchangés).

## Principe

- Connexion **sans mot de passe** : adresse e-mail, puis code (6 à 8 chiffres) reçu par e-mail (écran `#/compte`, lien dans Réglages).
- Le serveur (Supabase, projet « coran », région Paris) ne garde que : l'adresse e-mail et **une ligne de progression** par personne : mots appris (avec dates de révision), versets connus, marque-pages, page de reprise, traductions personnelles. Jamais de texte du Coran, jamais d'audio.
- Règles d'accès (RLS) : chaque personne ne peut lire, écrire ou supprimer que sa propre ligne ; le public (sans connexion) n'a aucun accès.
- Adresse du projet et clé publique : `src/lib/supabase-config.ts`. Ces deux valeurs sont publiques par conception ; la protection vient des règles ci-dessus.
- Aucune bibliothèque ajoutée : `src/lib/compte.svelte.ts` appelle directement l'API publique de Supabase. La session reste dans le `localStorage` de l'appareil et n'est jamais dans le fichier d'export.

## Écran de bienvenue

Au premier lancement sur un appareil, un écran propose de créer un compte ou de se connecter (la même démarche fait les deux : adresse e-mail puis code (6 à 8 chiffres)). **« Continuer sans compte »** le ferme, et il ne revient pas (mémorisé dans le `localStorage` de l'appareil) ; on peut se connecter plus tard dans Réglages. Les scripts de test ouvrent l'application avec cet écran déjà passé.

## Synchronisation

- Automatique : à l'ouverture, en quittant l'application, au retour du réseau (au plus une fois toutes les 30 s) ; bouton « Synchroniser maintenant ».
- **Fusion sans suppression** (`src/lib/synchro.ts`) : on garde tout ce qui existe d'un côté ou de l'autre ; pour un même mot appris des deux côtés, le plus avancé (plus de révisions) est gardé ; marque-pages et traductions personnelles : le plus récent ; reprise : la plus récente ; versets connus : première date.
- Conséquence : retirer un mot sur un appareil ne le retire pas ailleurs. Pour qu'un côté devienne exactement l'autre : « Récupérer depuis le compte » ou « Envoyer depuis cet appareil » (confirmation en deux touches).
- Les données reçues du serveur sont revalidées (`assainir`) : toute entrée mal formée est ignorée.
- « Supprimer mon compte » : efface l'adresse et la progression du serveur (fonction `supprimer_mon_compte`), pas celles de l'appareil.

## Base de données

Migration `progression_et_compte` : table `public.progression` (RLS, 4 règles « sa propre ligne », taille limitée à 2 Mo), fonction `supprimer_mon_compte()` (réservée aux personnes connectées ; l'alerte « SECURITY DEFINER exécutable par un utilisateur connecté » du contrôle de sécurité est voulue).

## Ce que Patrick doit faire dans Supabase (une fois)

Voir [comptes-supabase.md](../comptes-supabase.md).

## Vérifié

`npm run check` (0 erreur), `test:affichage` normal et `--tajwid` (604 pages), comparaison de l'état de référence (seuls Réglages et Sources diffèrent), tests de la fusion (idempotente, commutative, rien perdu, données mal formées ignorées), parcours complet avec un serveur simulé (mauvais code, bon code, synchronisation, déconnexion), appels réels à Supabase : mauvais code refusé proprement, accès sans connexion refusé. **Pas encore testé de bout en bout avec un vrai e-mail** : il faut d'abord les réglages ci-dessous.
