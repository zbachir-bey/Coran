<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
  import Navigation from './Navigation.svelte';
  import PageMushaf from './PageMushaf.svelte';
  import PageVersets from './PageVersets.svelte';
  import InfoMot from './InfoMot.svelte';
  import Legende from './Legende.svelte';
  import type { Selection } from '../lib/selection';

  let { page }: { page: number } = $props();
  let selection = $state<Selection | null>(null);
  $effect(() => { etat.noterPage(page); selection = null; });
  $effect(() => { etat.mode; etat.affichage; selection = null; });
  // Le détail s'affiche en bas : on remonte le mot touché pour qu'il reste visible au-dessus.
  $effect(() => {
    if (selection?.type !== 'mot') return;
    const { v, i } = selection.mot;
    document.querySelector(`.mot[data-verset="${v}"][data-pos="${i}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  const aller = (n: number) => { if (n >= 1 && n <= 604) route.aller(`/page/${n}`); };
</script>

<header>
  <Navigation {page} />
  <div class="actions">
    <span class="groupe" role="group" aria-label="Mode">
      <button class:actif={etat.mode === 'lecture'} onclick={() => etat.changerMode('lecture')}>Lecture</button>
      <button class:actif={etat.mode === 'tajwid'} onclick={() => etat.changerMode('tajwid')}>Tajwid</button>
    </span>
    <button class:actif={etat.affichage === 'mushaf'} onclick={() => etat.changerAffichage('mushaf')}>Mushaf</button>
    <button class:actif={etat.affichage === 'verset'} onclick={() => etat.changerAffichage('verset')}>Arabe + français</button>
    <button aria-pressed={etat.estMarquee(page)} onclick={() => etat.basculerMarque(page)}>
      {etat.estMarquee(page) ? '★ Marquée' : '☆ Marquer'}
    </button>
  </div>
</header>
{#if etat.mode === 'tajwid' && etat.affichage === 'mushaf'}<Legende />{/if}

<section class="corps" class:avec-feuille={selection}>
  {#if etat.affichage === 'mushaf'}<PageMushaf {page} onselection={(s) => (selection = s)} />{:else}<PageVersets {page} />{/if}
</section>

{#if selection}<InfoMot {selection} onfermer={() => (selection = null)} />{/if}

<footer>
  <!-- Le mushaf se lit de droite à gauche : « suivante » est à gauche -->
  <button onclick={() => aller(page + 1)} disabled={page >= 604}>← Page suivante</button>
  <span>Page {page} / 604</span>
  <button onclick={() => aller(page - 1)} disabled={page <= 1}>Page précédente →</button>
</footer>

<style>
  header { padding: .5rem; border-bottom: 1px solid var(--bord); display: grid; gap: .5rem; }
  .actions { display: flex; gap: .4rem; flex-wrap: wrap; }
  .corps { padding: .5rem; }
  .corps.avec-feuille { padding-bottom: 48vh; }
  .groupe { display: inline-flex; gap: .2rem; }
  footer { display: flex; justify-content: space-between; align-items: center; gap: .4rem;
           padding: .5rem; position: sticky; bottom: 0; background: var(--fond); border-top: 1px solid var(--bord); }
  footer span { color: var(--discret); font-size: .85rem; }
</style>
