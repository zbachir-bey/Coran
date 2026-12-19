<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { chargerTajwid, chargerReglesTajwid, type Tajwid, type ReglesTajwid } from '../lib/donnees';
  let tajwid = $state<Tajwid | null | undefined>(undefined);
  let regles = $state<ReglesTajwid | null | undefined>(undefined);
  $effect(() => { chargerTajwid().then((d) => (tajwid = d)); chargerReglesTajwid().then((d) => (regles = d)); });
  const v = $derived(tajwid ? tajwid.variantes[0] : null);
  const NOMS: Record<string, string> = { gris: 'Gris', 'rouge-fonce': 'Rouge foncé', rouge: 'Rouge', orange: 'Orange', or: 'Or', vert: 'Vert', 'bleu-fonce': 'Bleu foncé', 'bleu-clair': 'Bleu clair' };
  const lignes = $derived(v && regles ? Object.entries(regles.familles).map(([f, idx]) => ({
    nom: NOMS[f], couleur: v.palettes[etat.themeEffectif === 'sombre' ? 1 : 0][idx[0]],
    regles: regles!.regles.filter((r) => r.couleurs.length === 1 && r.couleurs[0] === f).map((r) => r.nom),
  })) : []);
</script>

<details>
  <summary>Légende des couleurs</summary>
  {#if tajwid === undefined || regles === undefined}<p>Chargement…</p>
  {:else if !v || !regles}<p class="indispo">Légende : non disponible.</p>
  {:else}
    <ul>{#each lignes as l}<li><span class="pastille" style:background={l.couleur}></span><span><strong>{l.nom}</strong> : {l.regles.join(', ')}</span></li>{/each}</ul>
    <p><a href="#/regles">Toutes les règles, avec exemples</a></p>
    <p><small>Fiabilité non vérifiée ; les sources sont dans la page Sources. Une couleur peut correspondre à plusieurs règles : touche un mot pour voir lesquelles. Couleurs de la police QCF V4 Tajweed (Quran Foundation), ajoutées à la calligraphie du Complexe du Roi Fahd par des bénévoles.</small></p>
  {/if}
</details>

<style>
  details { padding: .3rem .5rem; }
  summary { cursor: pointer; min-height: 32px; }
  ul { list-style: none; padding: 0; margin: .3rem 0; display: grid; gap: .4rem; }
  li { display: flex; gap: .5rem; align-items: flex-start; }
  .pastille { width: 1.1rem; height: 1.1rem; border-radius: 50%; border: 1px solid var(--bord); flex: none; margin-top: .15rem; }
  small { color: var(--discret); }
</style>
