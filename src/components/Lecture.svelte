<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
  import Navigation from './Navigation.svelte';
  import PageMushaf from './PageMushaf.svelte';
  import PageVersets from './PageVersets.svelte';
  import PageLivre from './PageLivre.svelte';
  import DefilementTawbah from './DefilementTawbah.svelte';
  import InfoMot from './InfoMot.svelte';
  import Legende from './Legende.svelte';
  import Progression from './Progression.svelte';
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
  // Arrivée depuis un exemple de règle (#/page/N?mot=s:v:i) : on met le mot en évidence quelques secondes.
  $effect(() => {
    const cle = route.mot;
    if (!cle) return;
    const [s, v, i] = cle.split(':');
    let essais = 0;
    const t = setInterval(() => {
      const el = document.querySelector(`.mot[data-verset="${s}:${v}"][data-pos="${i}"]`);
      if (el) {
        clearInterval(t);
        el.scrollIntoView({ block: 'center' });
        el.classList.add('exemple');
        setTimeout(() => el.classList.remove('exemple'), 5000);
      } else if (++essais > 40) clearInterval(t);
    }, 150);
    return () => clearInterval(t);
  });
  const aller = (n: number) => { if (n >= 1 && n <= 604) route.aller(`/page/${n}`); };
</script>

<header>
  <Navigation {page} />
  <div class="actions">
    <span class="groupe" role="group" aria-label="Mode">
      <button class:actif={etat.mode === 'lecture'} onclick={() => etat.changerMode('lecture')}>Lecture</button>
      <button class:actif={etat.mode === 'tajwid'} onclick={() => etat.changerMode('tajwid')}>Tajwid</button>
      <button class:actif={etat.mode === 'vocabulaire'} onclick={() => etat.changerMode('vocabulaire')}>Vocabulaire</button>
    </span>
    <button class:actif={etat.affichage === 'mushaf'} onclick={() => etat.changerAffichage('mushaf')}>Mushaf</button>
    <button class:actif={etat.affichage === 'verset'} onclick={() => etat.changerAffichage('verset')}>Arabe + français</button>
    <button class:actif={etat.affichage === 'livre'} onclick={() => etat.changerAffichage('livre')}>Livre (Tawbah)</button>
    <button class:actif={etat.affichage === 'defilement'} onclick={() => etat.changerAffichage('defilement')}>Défilement (Tawbah)</button>
    <button aria-pressed={etat.estMarquee(page)} onclick={() => etat.basculerMarque(page)}>
      {etat.estMarquee(page) ? '★ Marquée' : '☆ Marquer'}
    </button>
  </div>
</header>
{#if etat.mode === 'tajwid'}<Legende />{/if}
{#if etat.mode === 'vocabulaire'}<Progression {page} />{/if}

<section class="corps" class:avec-feuille={selection}>
  {#if etat.affichage === 'mushaf'}<PageMushaf {page} onselection={(s) => (selection = s)} />{:else if etat.affichage === 'livre'}<PageLivre {page} onselection={(s) => (selection = s)} />{:else if etat.affichage === 'defilement'}<DefilementTawbah {page} onselection={(s) => (selection = s)} />{:else}<PageVersets {page} onselection={(s) => (selection = s)} />{/if}
</section>

{#if selection}<InfoMot {selection} {page} onfermer={() => (selection = null)} />{/if}

<footer>
  <!-- Le mushaf se lit de droite à gauche : « suivante » est à gauche -->
  <button onclick={() => aller(page + 1)} disabled={page >= 604}>← Page suivante</button>
  <span>Page {page} / 604</span>
  <button onclick={() => aller(page - 1)} disabled={page <= 1}>Page précédente →</button>
</footer>

<style>
  :global(.mot.exemple) { outline: 3px solid var(--accent); outline-offset: 2px; border-radius: 6px; }
  header { padding: .5rem; border-bottom: 1px solid var(--bord); display: grid; gap: .5rem; }
  .actions { display: flex; gap: .4rem; flex-wrap: wrap; }
  .corps { padding: .5rem; }
  .corps.avec-feuille { padding-bottom: 48vh; }
  .groupe { display: inline-flex; gap: .2rem; }
  footer { display: flex; justify-content: space-between; align-items: center; gap: .4rem;
           padding: .5rem; position: sticky; bottom: 0; background: var(--fond); border-top: 1px solid var(--bord); }
  footer span { color: var(--discret); font-size: .85rem; }
</style>
