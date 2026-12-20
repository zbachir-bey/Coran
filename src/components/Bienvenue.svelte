<script lang="ts">
  import { compte } from '../lib/compte.svelte';
  import FormulaireCompte from './FormulaireCompte.svelte';
</script>

<div class="voile" role="dialog" aria-modal="true" aria-labelledby="titre-bienvenue">
  <div class="carte verre">
    <h1 id="titre-bienvenue">Bienvenue</h1>
    <p>Crée un compte ou connecte-toi pour retrouver ta progression (mots appris, versets connus, marque-pages) sur tous tes appareils.</p>
    <p class="discret">Pas de mot de passe : entre ton adresse e-mail, tu reçois un code à 6 chiffres. La même démarche crée ton compte la première fois et te reconnecte ensuite.</p>
    <FormulaireCompte />
    <div class="ligne"><button type="button" class="passer" onclick={() => compte.passerBienvenue()}>Continuer sans compte</button></div>
    <p class="discret">Tout marche aussi sans compte, sur cet appareil seulement. Tu pourras te connecter plus tard dans Réglages.</p>
  </div>
</div>

<style>
  .voile { position: fixed; inset: 0; z-index: 50; display: grid; place-items: center; padding: 1rem; background: color-mix(in srgb, var(--fond) 88%, transparent); overflow-y: auto; }
  .carte { width: min(100%, 26rem); padding: 1.2rem; border-radius: 22px; }
  h1 { margin-top: 0; }
  .discret { color: var(--discret); font-size: .9rem; }
  .ligne { margin: .8rem 0 .4rem; }
</style>
