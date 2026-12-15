<script lang="ts">
  import { chargerJson } from '../lib/donnees';
  // Format provisoire, figé après contrôle de la source (voir docs/decisions.md).
  type Page = { page: number };
  let { page }: { page: number } = $props();
  let donnees = $state<Page | null | undefined>(undefined);
  $effect(() => { donnees = undefined; chargerJson<Page>(`pages/${page}.json`).then((d) => (donnees = d)); });
</script>

{#if donnees === undefined}<p>Chargement…</p>
{:else if donnees === null}<p class="indispo">Page non disponible : les données du mushaf ne sont pas encore importées.</p>
{:else}<p class="indispo">Affichage du mushaf à brancher sur les données importées.</p>{/if}
