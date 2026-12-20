<script lang="ts">
  import { route } from '../lib/route.svelte';
  import { barres } from '../lib/barres.svelte';
  import { chargerJson } from '../lib/donnees';

  type Entree = { id: number; nom: string; page: number };
  let { page }: { page: number } = $props();
  let sourates = $state<Entree[] | null>(null);
  let juz = $state<Entree[] | null>(null);
  let saisie = $state('');

  // Les listes viennent des données importées. Absentes : « non disponible ».
  $effect(() => {
    chargerJson<Entree[]>('sourates.json').then((d) => (sourates = d));
    chargerJson<Entree[]>('juz.json').then((d) => (juz = d));
  });
  const vers = (p: number | string) => { barres.sourate = null; route.aller(`/page/${p}`); };
  // Choisir une sourate : le lecteur verset par verset n'affiche alors que cette sourate.
  const verSourate = (s: Entree) => { vers(s.page); barres.sourate = s.id; barres.cible = `${s.id}:1`; };
</script>

<div class="nav">
  <label>Sourate
    {#if sourates}
      <select onchange={(e) => { const s = sourates?.find((x) => x.id === Number(e.currentTarget.value)); if (s) verSourate(s); }}>
        <option value="">Choisir…</option>
        {#each sourates as s}<option value={s.id}>{s.id}. {s.nom}</option>{/each}
      </select>
    {:else}<span class="indispo">non disponible</span>{/if}
  </label>
  <label>Juz
    {#if juz}
      <select onchange={(e) => vers(e.currentTarget.value)}>
        <option value="">Choisir…</option>
        {#each juz as j}<option value={j.page}>Juz {j.id}</option>{/each}
      </select>
    {:else}<span class="indispo">non disponible</span>{/if}
  </label>
  <form onsubmit={(e) => { e.preventDefault(); const n = Number(saisie); if (n >= 1 && n <= 604) vers(n); saisie = ''; }}>
    <label>Page
      <input type="number" min="1" max="604" inputmode="numeric" placeholder={String(page)} bind:value={saisie} />
    </label>
  </form>
</div>

<style>
  .nav { display: flex; gap: .6rem; flex-wrap: wrap; align-items: end; }
  label { display: grid; gap: .15rem; font-size: .8rem; color: var(--discret); }
  input { font: inherit; width: 5.5rem; min-height: 44px; padding: .4rem; border-radius: 8px;
          border: 1px solid var(--bord); background: var(--carte); color: var(--texte); }
</style>
