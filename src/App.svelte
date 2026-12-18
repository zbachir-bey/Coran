<script lang="ts">
  import { etat } from './lib/etat.svelte';
  import { route } from './lib/route.svelte';
  import Lecture from './components/Lecture.svelte';
  import Marques from './components/Marques.svelte';
  import Reglages from './components/Reglages.svelte';
  import Sources from './components/Sources.svelte';
  import Regles from './components/Regles.svelte';
  import Mots from './components/Mots.svelte';
  import Recherche from './components/Recherche.svelte';
  import Houdas from './components/Houdas.svelte';
  import RecitationTest from './components/RecitationTest.svelte';

  $effect(() => { document.documentElement.dataset.theme = etat.theme === 'sombre' ? 'sombre' : ''; });
  etat.charger();

  const pageCourante = $derived(route.page ?? etat.reprise?.page ?? 1);
</script>

{#if etat.pret}
  <div class="coque">
    <main>
      {#if route.chemin === '/marques'}<Marques />
      {:else if route.chemin === '/reglages'}<Reglages />
      {:else if route.chemin === '/sources'}<Sources />
      {:else if route.chemin === '/regles'}<Regles />
      {:else if route.chemin === '/mots'}<Mots />
      {:else if route.chemin === '/recherche'}<Recherche />
      {:else if route.chemin === '/recitation-test'}<RecitationTest />
      {:else if route.houdas}<Houdas tome={route.houdas.tome} page={route.houdas.page} />
      {:else}<Lecture page={pageCourante} />{/if}
    </main>
    <nav aria-label="Navigation principale">
      <a href="#/" class:actif={!['/marques','/reglages','/sources','/regles','/mots','/recherche','/recitation-test'].includes(route.chemin) && !route.houdas}>Lecture</a>
      <a href="#/marques" class:actif={route.chemin === '/marques'}>Marque-pages</a>
      <a href="#/reglages" class:actif={route.chemin === '/reglages'}>Réglages</a>
      <a href="#/recherche" class:actif={route.chemin === '/recherche' || !!route.houdas}>Recherche</a>
      <a href="#/mots" class:actif={route.chemin === '/mots'}>Mots</a>
      <a href="#/regles" class:actif={route.chemin === '/regles'}>Règles</a>
      <a href="#/sources" class:actif={route.chemin === '/sources'}>Sources</a>
    </nav>
  </div>
{/if}

<style>
  .coque { display: flex; flex-direction: column; height: 100dvh; }
  main { flex: 1; overflow-y: auto; }
  nav { display: flex; border-top: 1px solid var(--bord); background: var(--carte);
        padding-bottom: env(safe-area-inset-bottom); }
  nav a { flex: 1; text-align: center; padding: .8rem .2rem; color: var(--discret);
          text-decoration: none; font-size: .9rem; min-height: 44px; }
  nav a.actif { color: var(--accent); font-weight: 600; }
</style>
