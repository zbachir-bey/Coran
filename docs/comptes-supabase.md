# Comptes : réglages à faire dans Supabase

Projet : « coran » (tableau de bord : https://supabase.com/dashboard/project/lrullwtpzzzyubugutzm). Deux réglages sont à faire dans l'interface, car ils ne passent pas par le code : le **modèle d'e-mail** (pour que le code (6 à 8 chiffres) soit dans le message) et l'**envoi d'e-mails** (pour que d'autres personnes que toi puissent recevoir un code).

## 1. Modèles d'e-mail : afficher le code

Par défaut, Supabase envoie un *lien*, pas un code. Il faut changer deux modèles.

1. Authentication → **Emails** → **Templates**.
2. Modèle **Confirm sign up** (première connexion d'une personne) : remplace le contenu par par exemple :
   ```html
   <h2>Ton code de connexion</h2>
   <p>Entre ce code dans l'application Coran :</p>
   <p style="font-size:28px;letter-spacing:6px"><strong>{{ .Token }}</strong></p>
   <p>Il est valable quelques minutes. Si tu n'as rien demandé, ignore ce message.</p>
   ```
3. Même chose pour le modèle **Magic Link** (connexions suivantes).
4. Enregistre chaque modèle (**Save**).

`{{ .Token }}` est le code (6 à 8 chiffres) ; ne le remplace pas par `{{ .ConfirmationURL }}`.

## 2. Envoi d'e-mails : indispensable pour la famille

Sans réglage, Supabase n'envoie qu'à quelques adresses (l'équipe du projet) et très peu par heure : **seul ton adresse de compte Supabase recevra un code**. Pour les proches, il faut ton propre serveur d'envoi (SMTP).

Option sans nom de domaine : **Gmail avec un mot de passe d'application**.

1. Compte Google → Sécurité → active la **validation en deux étapes** (obligatoire).
2. Compte Google → Sécurité → **Mots de passe des applications** → crée-en un (nom : « Coran »). Google affiche 16 caractères : copie-les (ils ne s'affichent qu'une fois).
3. Supabase → Authentication → **Emails** → **SMTP Settings** → active **Custom SMTP** et remplis :
   - Sender email : ton adresse Gmail
   - Sender name : Coran
   - Host : `smtp.gmail.com`
   - Port : `465` (ou `587`)
   - Username : ton adresse Gmail
   - Password : les 16 caractères du mot de passe d'application
4. Enregistre, puis teste en demandant un code depuis l'application.

Limite : Gmail permet environ 500 e-mails par jour, largement assez pour la famille. Ne partage jamais ce mot de passe d'application (il donne accès à l'envoi depuis ton Gmail) ; tu peux le révoquer à tout moment dans ton compte Google.

## 3. Vérifier

1. Ouvre l'application → Réglages → **Se connecter**.
2. Entre ton adresse, touche « Recevoir un code », saisis le code.
3. Apprends un mot, puis connecte-toi sur un autre appareil : la progression apparaît après « Synchroniser maintenant ».
