<script lang="ts">
  import { compte } from '../lib/compte.svelte';
  let adresse = $state(compte.adresse);
  let code = $state('');
</script>

{#if compte.etape === 'adresse'}
  <form onsubmit={(e) => { e.preventDefault(); void compte.demanderCode(adresse); }}>
    <label>Adresse e-mail <input type="email" autocomplete="email" inputmode="email" bind:value={adresse} required placeholder="toi@exemple.fr" /></label>
    <div class="ligne"><button class="actif" type="submit" disabled={compte.occupe || !adresse}>Recevoir un code</button></div>
  </form>
{:else}
  <form onsubmit={(e) => { e.preventDefault(); void compte.verifierCode(code); }}>
    <label>Code à 6 chiffres reçu à {compte.adresse}
      <input class="code" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="8" bind:value={code} required placeholder="123456" />
    </label>
    <div class="ligne">
      <button class="actif" type="submit" disabled={compte.occupe || code.replace(/\D/g, '').length !== 6}>Valider</button>
      <button type="button" onclick={() => { code = ''; compte.retour(); }}>Changer d'adresse</button>
    </div>
  </form>
{/if}
{#if compte.message}<p role="status" class="message">{compte.message}</p>{/if}
{#if compte.erreur}<p role="alert" class="indispo">{compte.erreur}</p>{/if}

<style>
  .ligne { display: flex; gap: .6rem; flex-wrap: wrap; margin: .6rem 0; }
  label { display: flex; flex-direction: column; gap: .3rem; color: var(--discret); font-size: .9rem; }
  input { font: inherit; min-height: 44px; padding: .4rem .6rem; border: 1px solid var(--bord); border-radius: 8px; background: var(--fond); color: var(--texte); }
  input.code { font-size: 1.6rem; letter-spacing: .4rem; text-align: center; }
  button { display: inline-flex; align-items: center; gap: .4rem; }
  .message { border-left: 4px solid var(--accent); padding-left: .6rem; }
</style>
