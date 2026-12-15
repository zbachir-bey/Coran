<script lang="ts">
  import { chargerJson } from '../lib/donnees';
  type Verset = { cle: string; arabe: string; francais?: string };
  let { page }: { page: number } = $props();
  let versets = $state<Verset[] | null | undefined>(undefined);
  $effect(() => { versets = undefined; chargerJson<Verset[]>(`versets/${page}.json`).then((d) => (versets = d)); });
</script>

{#if versets === undefined}<p>Chargement…</p>
{:else if versets === null}<p class="indispo">Versets non disponibles : les données ne sont pas encore importées.</p>
{:else}
  {#each versets as v}
    <article>
      <small>{v.cle}</small>
      <p class="arabe" lang="ar">{v.arabe}</p>
      {#if v.francais}<p lang="fr">{v.francais}</p>{:else}<p class="indispo">Traduction non disponible</p>{/if}
    </article>
  {/each}
  <p class="mention">Traduction du sens des versets.</p>
{/if}

<style>
  article { border-bottom: 1px solid var(--bord); padding: .6rem 0; }
  .arabe { font-size: 1.6rem; line-height: 2.2; margin: .2rem 0; }
  small, .mention { color: var(--discret); }
</style>
