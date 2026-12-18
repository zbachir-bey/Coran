<script lang="ts">
  import { route } from '../lib/route.svelte';
  import { imageHoudas } from '../lib/donnees';
  let { tome, page }: { tome: number; page: number } = $props();
  let url = $state<string | null | undefined>(undefined);
  $effect(() => { const [t, p] = [tome, page]; url = undefined; imageHoudas(t, p).then((u) => { if (t === tome && p === page) url = u; }); });
</script>

<button class="mini" onclick={() => route.aller(`/houdas/${tome}/${page}`)} aria-label={`Ouvrir la page ${page} du tome ${tome} de Houdas`}>
  {#if url === undefined}<span>Chargement…</span>
  {:else if url === null}<span class="indispo">non disponible</span>
  {:else}<img src={url} alt={`Page ${page} du tome ${tome} (Houdas)`} loading="lazy" />{/if}
  <small>Tome {tome}, page {page}</small>
</button>

<style>
  .mini { display: grid; gap: .2rem; padding: .3rem; width: 100%; }
  img { width: 100%; height: auto; background: #fff; }
  small { color: var(--discret); }
</style>
