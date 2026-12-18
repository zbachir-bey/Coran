<script lang="ts">
  import { route } from '../lib/route.svelte';
  import { imageHoudas } from '../lib/donnees';
  const TOMES = [728, 666, 716, 696]; // pages numérisées de chaque tome (vérifié à la préparation des données)
  let { tome, page }: { tome: number; page: number } = $props();
  let url = $state<string | null | undefined>(undefined);
  let zoom = $state(false);
  let saisie = $state('');
  $effect(() => {
    const [t, p] = [tome, page];
    url = undefined;
    imageHoudas(t, p).then((u) => { if (t === tome && p === page) url = u; });
    if (p < TOMES[t - 1]) imageHoudas(t, p + 1);
  });
  const aller = (t: number, p: number) => route.aller(`/houdas/${t}/${p}`);
</script>

<section>
  <h1>Bukhari : traduction de Houdas</h1>
  <p class="mention">Les traditions islamiques (El-Bokhâri), traduction d'O. Houdas et W. Marçais, Imprimerie nationale, Paris, 1903-1914. Page numérisée reproduite sans modification (scan d'archive.org). Le numéro de page ci-dessous est celui du fichier numérisé, pas celui imprimé sur la page.</p>
  <div class="barre">
    <label>Tome <select value={tome} onchange={(e) => aller(Number(e.currentTarget.value), 1)}>{#each TOMES as _, i}<option value={i + 1}>{i + 1}</option>{/each}</select></label>
    <button disabled={page <= 1} onclick={() => aller(tome, page - 1)}>◀ Précédente</button>
    <span>page {page} / {TOMES[tome - 1]}</span>
    <button disabled={page >= TOMES[tome - 1]} onclick={() => aller(tome, page + 1)}>Suivante ▶</button>
    <form onsubmit={(e) => { e.preventDefault(); const n = Number(saisie); if (n >= 1 && n <= TOMES[tome - 1]) aller(tome, n); saisie = ''; }}>
      <input type="number" min="1" max={TOMES[tome - 1]} inputmode="numeric" placeholder="aller à…" bind:value={saisie} aria-label="Aller à la page" />
    </form>
    <button onclick={() => (zoom = !zoom)} aria-pressed={zoom}>{zoom ? 'Réduire' : 'Agrandir'}</button>
  </div>
  {#if url === undefined}<p>Chargement de la page…</p>
  {:else if url === null}<p class="indispo">Page non disponible : fichier absent ou altéré (contrôle d'intégrité).</p>
  {:else}<div class="defile"><img class:grand={zoom} src={url} alt={`Page ${page} du tome ${tome} de Houdas`} /></div>{/if}
</section>

<style>
  section { padding: 1rem; max-width: 820px; margin: 0 auto; }
  .mention { color: var(--discret); font-size: .85rem; }
  .barre { display: flex; flex-wrap: wrap; gap: .5rem; align-items: center; margin-bottom: .6rem; }
  input { font: inherit; width: 6.5rem; min-height: 44px; padding: .4rem; border-radius: 8px; border: 1px solid var(--bord); background: var(--carte); color: var(--texte); }
  img { width: 100%; height: auto; display: block; background: #fff; border: 1px solid var(--bord); }
  img.grand { width: 190%; max-width: none; }
  .defile { overflow-x: auto; }
</style>
