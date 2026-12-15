<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
  import Navigation from './Navigation.svelte';
  import PageMushaf from './PageMushaf.svelte';
  import PageVersets from './PageVersets.svelte';

  let { page }: { page: number } = $props();
  $effect(() => { etat.noterPage(page); });
  const aller = (n: number) => { if (n >= 1 && n <= 604) route.aller(`/page/${n}`); };
</script>

<header>
  <Navigation {page} />
  <div class="actions">
    <button class:actif={etat.affichage === 'mushaf'} onclick={() => etat.changerAffichage('mushaf')}>Mushaf</button>
    <button class:actif={etat.affichage === 'verset'} onclick={() => etat.changerAffichage('verset')}>Arabe + français</button>
    <button aria-pressed={etat.estMarquee(page)} onclick={() => etat.basculerMarque(page)}>
      {etat.estMarquee(page) ? '★ Marquée' : '☆ Marquer'}
    </button>
  </div>
</header>

<section class="corps">
  {#if etat.affichage === 'mushaf'}<PageMushaf {page} />{:else}<PageVersets {page} />{/if}
</section>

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
  footer { display: flex; justify-content: space-between; align-items: center; gap: .4rem;
           padding: .5rem; position: sticky; bottom: 0; background: var(--fond); border-top: 1px solid var(--bord); }
  footer span { color: var(--discret); font-size: .85rem; }
</style>
