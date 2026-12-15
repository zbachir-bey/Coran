<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { chargerTajwid, type Tajwid } from '../lib/donnees';
  let tajwid = $state<Tajwid | null | undefined>(undefined);
  $effect(() => { chargerTajwid().then((d) => (tajwid = d)); });
  const v = $derived(tajwid ? tajwid.variantes[0] : null);
  const lignes = $derived(v ? Object.entries(v.regles[etat.theme]).map(([i, nom]) => ({ nom, couleur: v.palettes[etat.theme === 'sombre' ? 1 : 0][Number(i)] })) : []);
</script>

<details>
  <summary>Légende des couleurs</summary>
  {#if tajwid === undefined}<p>Chargement…</p>
  {:else if !v}<p class="indispo">Légende : non disponible.</p>
  {:else}
    <ul>{#each lignes as l}<li><span class="pastille" style:background={l.couleur}></span>{l.nom}</li>{/each}</ul>
    <p><small>Noms en anglais, d'après la légende publiée par Quran Foundation. Les couleurs sont celles de la police QCF V4 Tajweed (ajoutées par des bénévoles à la calligraphie du Complexe du Roi Fahd) : rien ne prouve qu'elles reprennent exactement les nuances du mushaf Dar Al-Maarifah. Touche un mot pour le détail.</small></p>
  {/if}
</details>

<style>
  details { padding: .3rem .5rem; }
  summary { cursor: pointer; min-height: 32px; }
  ul { list-style: none; padding: 0; margin: .3rem 0; display: grid; gap: .3rem; }
  li { display: flex; gap: .5rem; align-items: center; }
  .pastille { width: 1.1rem; height: 1.1rem; border-radius: 50%; border: 1px solid var(--bord); flex: none; }
  small { color: var(--discret); }
</style>
