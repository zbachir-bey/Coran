# Hadith du jour (étape 1 : page, sans notification)

## Source
HadeethEnc.com, API publique v1 (https://hadeethenc.com/fr/api-docs), français + arabe. Conditions publiées : texte non modifié, HadeethEnc.com cité comme source, pas de publicité parasite, stockage hors ligne permis. Numéro de version : non publié par l'API (à demander à HadeethEnc).

## Ce qui est gardé
- 1 790 hadiths dans l'encyclopédie (français) ; 1 247 sont référencés uniquement « Rapporté par Al-Bukhârî et/ou Muslim » (les autres recueils sont exclus).
- Contrôle de l'arabe : le texte arabe cité par HadeethEnc est comparé, sans voyelles, par groupes de 3 mots, au Bukhari et au Muslim déjà dans l'application (hadith-api). Retenu si au moins 90 % des groupes s'y retrouvent. **714 retenus, 533 écartés** (paraphrases, variantes de récit, citations trop courtes). Ce contrôle ne vérifie pas le français.
- Liste et raison de chaque écarté : `sources/locales/hadeethenc/rapport.json`.
- C'est la rédaction de HadeethEnc : pas le texte intégral du recueil, pas de numéro de hadith. La page l'indique.

## Fichiers
- `scripts/importer-hadeethenc.mjs` : télécharge, filtre, contrôle ; écrit `sources/locales/hadeethenc/{hadiths,rapport,source}.json` (SHA-256 dans source.json).
- `scripts/preparer-hadith-du-jour.mjs` : vérifie l'empreinte, copie dans `public/data/hadeethenc/hadiths.json`, fixe l'ordre (tri par SHA-256 de l'identifiant : suite reproductible, sans choix humain).
- `src/components/HadithDuJour.svelte`, `src/lib/hadith-du-jour.ts`, route `#/hadith-du-jour`, lien sur l'Accueil.

## Choix du hadith d'un jour
Rang = nombre de jours depuis le 2027-01-01 (date de Paris), modulo 714 : même hadith pour tout le monde. La suite recommence après 714 jours.

## Suite prévue
Notification quotidienne à 14 h (heure de Paris) via Supabase : service worker, bouton d'activation dans Réglages, fonction d'envoi planifiée.

## Étape 2 : activation des notifications (sans serveur)
- Réglages → carte « Hadith du jour » : bouton « Activer les notifications » (demande habituelle d'autorisation du téléphone, après un appui), « Envoyer un essai » (notification locale du hadith du jour, en français, texte de HadeethEnc non modifié), « Désactiver ».
- Sur iPhone : seulement pour l'application installée sur l'écran d'accueil (iOS 16.4 ou plus) ; sinon un message explique comment l'installer. Si l'autorisation est refusée, un message indique où la rouvrir.
- `public/sw.js` (cache coran-v10) : écoute `push` (contenu attendu `{titre, corps, url}`, texte neutre sinon, car iOS exige une notification à chaque message) et `notificationclick` (ouvre `#/hadith-du-jour`).
- `src/lib/notifications.ts` : `VAPID_PUBLIQUE` est vide : aucun abonnement n'est créé tant que l'étape 3 (Supabase, envoi à 14 h) n'est pas faite.
- Testé sous Chromium : autorisation, essai, notification poussée simulée (CDP), désactivation. Pas encore testé sur iPhone.

## Étape 3 : envoi quotidien à 14 h (Supabase, projet « coran »)
- Code des fonctions et du schéma dans `supabase/` (déployé depuis ce dossier ; aucune clé dedans).
- Tables (RLS activée, aucune règle publique, accès par les fonctions seulement) : `push_abonnements` (adresse de notification + 2 clés de l'appareil, ni nom ni e-mail), `push_envois` (une ligne par jour : envoyés, supprimés, échecs), `push_config` (clés VAPID, créées au premier appel ; la clé privée n'est jamais renvoyée).
- Fonction `abonner` (GET : clé publique ; POST : abonner / désabonner). Seuls les services de notification des navigateurs sont acceptés (Chrome, Apple, Firefox, Windows).
- Fonction `hadith-du-jour` : appelée par pg_cron à 12 h et 13 h UTC ; envoie seulement s'il est 14 h à Paris et pas encore fait aujourd'hui (heure d'été et d'hiver gérées). Les hadiths sont lus sur le site publié, après contrôle de l'empreinte SHA-256 (`data/integrite.json`). Corps de la notification : texte français de HadeethEnc, coupé à un mot entier avec « … » seulement au-delà de 600 caractères (limite des notifications). Abonnements morts (404/410) supprimés.
- Appli : fenêtre d'invitation une seule fois à l'ouverture de l'appli installée (`InvitationNotif.svelte`), et Réglages → « Hadith du jour » (activer, essai envoyé par le serveur, désactiver). L'abonnement est renouvelé à chaque ouverture.
- Le journal `push_envois` écrit une ligne par jour : l'activité compte pour éviter la mise en pause du projet gratuit (à vérifier sur plusieurs jours).
