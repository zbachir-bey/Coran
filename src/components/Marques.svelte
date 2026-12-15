<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
</script>

<section>
  <h1>Marque-pages</h1>
  {#if etat.reprise}
    <p><button onclick={() => route.aller(`/page/${etat.reprise!.page}`)}>Reprendre la lecture (page {etat.reprise.page})</button></p>
  {/if}
  {#if etat.marques.length === 0}
    <p class="indispo">Aucun marque-page. Utilise « ☆ Marquer » sur une page.</p>
  {:else}
    <ul>
      {#each etat.marques as m}
        <li>
          <button onclick={() => route.aller(`/page/${m.page}`)}>Page {m.page}</button>
          <small>{new Date(m.date).toLocaleDateString('fr-FR')}</small>
          <button onclick={() => etat.basculerMarque(m.page)} aria-label={`Retirer la page ${m.page}`}>✕</button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  section { padding: 1rem; }
  ul { list-style: none; padding: 0; display: grid; gap: .5rem; }
  li { display: flex; gap: .6rem; align-items: center; }
  small { color: var(--discret); flex: 1; }
</style>
