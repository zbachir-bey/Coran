<script lang="ts">
  import { etatNotif, activerNotif, installee, CLE_INVITATION } from '../lib/notifications';

  // Proposition unique, à l'ouverture de l'application installée : recevoir le hadith du jour à 14 h. Le téléphone n'affiche sa demande
  // d'autorisation qu'après un appui sur un bouton : d'où cette fenêtre. Les Réglages permettent d'activer ou de désactiver à tout moment.
  const e = etatNotif();
  let visible = $state(e.possible && e.permission === 'default' && installee() && localStorage.getItem(CLE_INVITATION) !== '1');
  let message = $state('');
  const fermer = () => { localStorage.setItem(CLE_INVITATION, '1'); visible = false; };
  async function activer() {
    message = '';
    if (await activerNotif()) { fermer(); } else { message = 'Activation impossible : tu pourras réessayer dans Réglages.'; localStorage.setItem(CLE_INVITATION, '1'); }
  }
</script>

{#if visible}
  <div class="voile" role="dialog" aria-modal="true" aria-labelledby="titre-notif">
    <div class="carte">
      <h2 id="titre-notif">Un hadith chaque jour ?</h2>
      <p>Reçois chaque jour à 14 h (heure de Paris) un hadith en français, d'après HadeethEnc.com. Ton téléphone te demandera ensuite ton autorisation. Tu peux changer d'avis dans Réglages.</p>
      {#if message}<p role="status" class="msg">{message}</p>{/if}
      <div class="actions">
        <button class="principal" onclick={activer}>Activer</button>
        <button onclick={fermer}>Plus tard</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .voile { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 1rem; background: rgba(0, 0, 0, .55); }
  .carte { max-width: 22rem; padding: 1.2rem; border-radius: var(--r-grand); background: var(--carte); border: 1px solid var(--bord); }
  h2 { margin: 0 0 .5rem; font-size: 1.15rem; }
  p { margin: 0 0 .8rem; line-height: 1.5; }
  .msg { color: var(--discret); }
  .actions { display: flex; gap: .6rem; justify-content: flex-end; }
  button { min-height: 44px; padding: 0 1rem; border-radius: var(--r-moyen); }
  .principal { background: var(--accent); color: #fff; }
</style>
