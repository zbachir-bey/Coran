<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { toutExporter, toutImporter } from '../lib/db';
  import { compte } from '../lib/compte.svelte';
  import { chargerVerifie, listerFichiers } from '../lib/donnees';
  import { PALETTES } from '../lib/palette';
  import Icone from './Icone.svelte';
  import { tuto } from '../lib/tuto.svelte';
  import { etatNotif, activerNotif, desactiverNotif, notificationDeTest, essaiServeur } from '../lib/notifications';
  const GROUPES = [{ titre: 'Clair', liste: PALETTES.filter((p) => !p.sombre) }, { titre: 'Sombre', liste: PALETTES.filter((p) => p.sombre) }];

  let message = $state('');
  let livre = $state('');
  let mushaf = $state('');
  // Garde le mushaf sur l'appareil : pages, polices et données du mode choisi. Chaque fichier est contrôlé (empreinte SHA-256)
  // puis conservé par le service worker ; les polices viennent du site lui-même, pas de Quran Foundation.
  async function telechargerMushaf(mode: 'lecture' | 'tajwid') {
    const prefixes = mode === 'lecture' ? ['polices/', 'pages/'] : ['polices-v4/', 'pages-v4/', 'polices/sura_names'];
    const file = await listerFichiers(prefixes);
    const total = file.length;
    if (!total) { mushaf = 'Liste des fichiers indisponible (réseau ?). Réessaie.'; return; }
    let fait = 0, echecs = 0;
    mushaf = `Téléchargement : 0 / ${total}`;
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let c; (c = file.shift());) { if (!(await chargerVerifie(c))) echecs++; fait++; if (fait % 20 === 0 || fait === total) mushaf = `Téléchargement : ${fait} / ${total}`; }
    }));
    mushaf = echecs ? `Terminé, mais ${echecs} fichier(s) n'ont pas pu être vérifiés ou téléchargés. Réessaie.` : `Le mode ${mode === 'lecture' ? 'Lecture' : 'Tajwid'} est disponible hors connexion.`;
  }
  // Garde toutes les pages du livre sur l'appareil (le service worker conserve chaque image après son contrôle d'empreinte).
  async function telechargerLivre() {
    let fait = 0, echecs = 0;
    const file = Array.from({ length: 604 }, (_, i) => i + 1);
    livre = 'Téléchargement : 0 / 604';
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (let n; (n = file.shift());) { if (!(await chargerVerifie(`tawbah/p${n}.webp`))) echecs++; fait++; if (fait % 10 === 0 || fait === 604) livre = `Téléchargement : ${fait} / 604`; }
    }));
    livre = echecs ? `Terminé, mais ${echecs} page(s) n'ont pas pu être vérifiées ou téléchargées. Réessaie.` : 'Les 604 pages du livre sont disponibles hors connexion.';
  }
  async function exporter() {
    const blob = new Blob([await toutExporter()], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `coran-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  // Notification du hadith du jour.
  let notif = $state(etatNotif());
  let messageNotif = $state('');
  async function basculerNotif() {
    messageNotif = '';
    if (notif.active) { await desactiverNotif(); }
    else if (!(await activerNotif())) { messageNotif = 'Activation impossible (autorisation refusée ou serveur injoignable).'; }
    notif = etatNotif();
  }
  async function testerNotif() {
    messageNotif = 'Envoi…';
    if (await essaiServeur().catch(() => false)) { messageNotif = 'Notification envoyée par le serveur : regarde en haut de l\'écran (quelques secondes).'; return; }
    messageNotif = (await notificationDeTest().catch(() => false)) ? 'Le serveur n\'a pas répondu : notification d\'essai affichée localement.' : 'Notification impossible (données non disponibles ?).';
  }

  // Dépannage : efface les copies gardées par l'appareil (fichiers de l'application et des données) puis recharge.
  // Les mots appris, marque-pages et réglages sont ailleurs (IndexedDB) : ils ne sont pas touchés.
  async function viderCache() {
    try {
      for (const r of await navigator.serviceWorker?.getRegistrations?.() ?? []) await r.unregister();
      for (const k of await caches.keys()) await caches.delete(k);
    } catch { /* rien à effacer */ }
    location.reload();
  }
  async function importer(e: Event) {
    const f = (e.currentTarget as HTMLInputElement).files?.[0];
    if (!f) return;
    try { await toutImporter(await f.text()); message = 'Sauvegarde importée. Recharge la page.'; }
    catch { message = 'Fichier non reconnu.'; }
  }
</script>

<section>
  <h1>Réglages</h1>

  <div class="carte">
    <h2>Couleurs de l'application</h2>
    <p>Seuls le fond, les cartes et les couleurs de l'interface changent. Le texte arabe, les couleurs du tajwid et tous les textes restent exactement les mêmes.</p>
    {#each GROUPES as { titre, liste } (titre)}
      <h3>{titre}</h3>
      <div class="palettes" role="group" aria-label={`Palettes ${titre.toLowerCase()}s`}>
        {#each liste as p (p.id)}
          <button class="palette" class:actif={etat.palette === p.id} aria-pressed={etat.palette === p.id} onclick={() => etat.changerPalette(p.id)}>
            <span class="pastille" style:background={p.pastille}>{#if etat.palette === p.id}<Icone nom="coche" taille={18} />{/if}</span>
            <span>{p.nom}</span>
          </button>
        {/each}
      </div>
    {/each}
    <h3>Couleur des mots appris</h3>
    <p>Cette couleur n'apparaît qu'en mode Vocabulaire : les mots normaux restent de la couleur du texte, seuls les mots que tu connais prennent cette couleur. En modes Lecture et Tajwid, aucun mot n'est coloré par l'apprentissage.</p>
    <div class="ligne">
      {#each ['#1b7f3b', '#2f6fb0', '#b5541c', '#8a3fa0', '#c0392b'] as c}
        <button class="rond" class:actif={etat.couleurAppris === c} style:background={c} style:border-color={etat.couleurAppris === c ? 'var(--texte)' : c} onclick={() => etat.changerCouleurAppris(c)} aria-label={`Couleur ${c}`} aria-pressed={etat.couleurAppris === c}></button>
      {/each}
      <label class="bouton">Autre<input type="color" value={etat.couleurAppris} onchange={(e) => etat.changerCouleurAppris(e.currentTarget.value)} /></label>
    </div>
  </div>

  <div class="carte">
    <h2>Compte et données</h2>
    <a class="entree" href="#/compte">
      <Icone nom="utilisateur" />
      <span><strong>{compte.connecte ? 'Compte connecté' : 'Se connecter'}</strong><small>{compte.connecte ? compte.session?.email : 'Retrouve ta progression sur tes autres appareils (facultatif)'}</small></span>
      <Icone nom="suivant" taille={18} />
    </a>
    <div class="ligne">
      <button onclick={exporter}><Icone nom="envoyer" taille={18} /> Exporter</button>
      <label class="bouton"><Icone nom="telecharger" taille={18} /> Importer<input type="file" accept="application/json" onchange={importer} hidden /></label>
    </div>
    <p class="aide">Tout reste sur cet appareil. Exporte un fichier pour sauvegarder ou changer d'appareil.</p>
    {#if message}<p role="status">{message}</p>{/if}
  </div>

  <div class="carte">
    <h2>Hadith du jour</h2>
    <p>Reçois chaque jour à 14 h (heure de Paris) un hadith en français, d'après HadeethEnc.com. <a href="#/hadith-du-jour">Voir le hadith du jour</a></p>
    {#if !notif.possible}<p class="aide">{notif.raison}</p>
    {:else}
      <div class="ligne">
        <button onclick={basculerNotif}><Icone nom="info" taille={18} /> {notif.active ? 'Désactiver les notifications' : 'Activer les notifications'}</button>
        {#if notif.active}<button onclick={testerNotif}>Envoyer un essai</button>{/if}
      </div>
      <p class="aide">Seule l'adresse de notification de cet appareil est enregistrée (ni nom, ni e-mail). « Désactiver » la supprime.</p>
    {/if}
    {#if messageNotif}<p role="status">{messageNotif}</p>{/if}
  </div>

  <div class="carte">
    <h2>Hors connexion</h2>
    <p>Garde le mushaf et le livre sur l'appareil pour lire sans réseau. Les pages déjà ouvertes sont gardées automatiquement. Sur iPhone, installe d'abord l'application sur l'écran d'accueil.</p>
    <div class="ligne">
      <button onclick={() => telechargerMushaf('lecture')}><Icone nom="telecharger" taille={18} /> Mushaf, mode Lecture <small>(≈ 100 Mo)</small></button>
      <button onclick={() => telechargerMushaf('tajwid')}><Icone nom="telecharger" taille={18} /> Mushaf, mode Tajwid <small>(≈ 60 Mo)</small></button>
      <button onclick={telechargerLivre}><Icone nom="telecharger" taille={18} /> Livre Tawbah <small>(≈ 57 Mo)</small></button>
    </div>
    {#if mushaf}<p role="status">{mushaf}</p>{/if}
    {#if livre}<p role="status">{livre}</p>{/if}
  </div>

  <div class="carte">
    <h2>Autres</h2>
    <a class="entree" href="#/recitation-test">
      <Icone nom="micro" />
      <span><strong>Récitation au micro (essai)</strong><small>Peut se tromper et ne remplace pas un enseignant</small></span>
      <Icone nom="suivant" taille={18} />
    </a>
    <button type="button" class="entree" onclick={() => tuto.demarrer()}>
      <Icone nom="info" />
      <span><strong>Revoir le tutoriel</strong><small>La visite guidée de l'application, étape par étape</small></span>
      <Icone nom="suivant" taille={18} />
    </button>
    <a class="entree" href="#/sources">
      <Icone nom="info" />
      <span><strong>Sources et crédits</strong><small>D'où viennent le texte, la traduction, le tajwid, les polices et les icônes</small></span>
      <Icone nom="suivant" taille={18} />
    </a>
    <details class="depannage">
      <summary>Dépannage</summary>
      <p>Si une page indique « fichier absent ou altéré » alors que tu es en ligne : efface les copies gardées par l'appareil. Tes mots appris, marque-pages et réglages ne sont pas effacés ; le mushaf hors connexion devra être retéléchargé.</p>
      <div class="ligne"><button onclick={viderCache}><Icone nom="actualiser" taille={18} /> Vider le cache et recharger</button></div>
    </details>
  </div>
</section>

<style>
  section { padding: 1rem 1rem 8rem; max-width: 40rem; margin: 0 auto; display: grid; gap: 1rem; }
  h1 { margin: 0; }
  .carte { padding: 1rem; border: 1px solid var(--bord); border-radius: var(--r-grand); background: var(--carte); }
  h2 { margin: 0 0 .3rem; font-size: 1.05rem; }
  h3 { margin: 1rem 0 .4rem; font-size: .8rem; text-transform: uppercase; letter-spacing: .06em; color: var(--discret); }
  p { margin: .3rem 0 .6rem; color: var(--discret); font-size: .9rem; line-height: 1.5; }
  .aide { margin-bottom: 0; }
  .ligne { display: flex; gap: .5rem; flex-wrap: wrap; align-items: center; }
  .palettes { display: grid; grid-template-columns: repeat(auto-fill, minmax(7.2rem, 1fr)); gap: .5rem; }
  .palette { display: flex; align-items: center; gap: .6rem; padding: .4rem .7rem .4rem .45rem; border-radius: var(--r-pilule); text-align: start; }
  .palette.actif { background: color-mix(in srgb, var(--accent) 18%, var(--carte)); border-color: var(--accent); color: var(--texte); }
  .pastille { width: 1.9rem; height: 1.9rem; border-radius: 50%; border: 1.5px solid var(--bord); flex: none; display: grid; place-items: center; color: #fff; }
  .palette.actif .pastille { border-color: var(--accent); }
  .rond { width: 44px; padding: 0; border-radius: 50%; border-width: 3px; }
  .rond.actif { outline: 2px solid var(--accent); outline-offset: 2px; }
  .bouton { border: 1px solid var(--bord); border-radius: 8px; padding: .5rem .8rem; min-height: 44px; gap: .4rem;
            display: inline-flex; align-items: center; background: var(--carte); cursor: pointer; }
  .ligne button { display: inline-flex; align-items: center; gap: .4rem; }
  .ligne button small { color: var(--discret); }
  .entree { display: flex; align-items: center; gap: .8rem; min-height: 56px; padding: .5rem .2rem; margin-bottom: .5rem; color: var(--texte); text-decoration: none; border-bottom: 1px solid var(--bord); }
  button.entree { width: 100%; background: transparent; border: 0; border-bottom: 1px solid var(--bord); border-radius: 0; text-align: start; }
  .entree span { flex: 1; display: grid; min-width: 0; }
  .entree small { color: var(--discret); }
  .depannage { margin-top: .6rem; }
  .depannage summary { cursor: pointer; min-height: 44px; display: flex; align-items: center; color: var(--discret); }
</style>
