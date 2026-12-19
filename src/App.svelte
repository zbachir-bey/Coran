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
  import Recitation from './components/Recitation.svelte';
  import Ecoute from './components/Ecoute.svelte';
  import MiniLecteur from './components/MiniLecteur.svelte';
  import { ecoute } from './lib/ecoute.svelte';
  import { appliquerPalette } from './lib/palette';

  $effect(() => { appliquerPalette(etat.palette, etat.theme === 'sombre'); });
  etat.charger();

  let microOuvert = $state(false);
  const pageCourante = $derived(route.page ?? etat.reprise?.page ?? 1);
</script>

{#if etat.pret}
  <div class="coque" style:--decalage={ecoute.etat !== 'arret' ? '4.4rem' : '0rem'}>
    <main>
      {#if route.chemin === '/marques'}<Marques />
      {:else if route.chemin === '/reglages'}<Reglages />
      {:else if route.chemin === '/sources'}<Sources />
      {:else if route.chemin === '/regles'}<Regles />
      {:else if route.chemin === '/mots'}<Mots />
      {:else if route.chemin === '/recherche'}<Recherche />
      {:else if route.chemin === '/recitation-test'}<Recitation />
      {:else if route.houdas}<Houdas tome={route.houdas.tome} page={route.houdas.page} />
      {:else}<Lecture page={pageCourante} />{/if}
    </main>
    {#if microOuvert}
      <Recitation panneau fermer={() => (microOuvert = false)} />
    {:else if ecoute.panneauOuvert}
      <Ecoute fermer={() => (ecoute.panneauOuvert = false)} />
    {:else if route.chemin !== '/recitation-test'}
      <button class="micro ecouter" onclick={() => ecoute.ouvrirPanneau()} aria-label="Écouter le Coran">🎧</button>
      <button class="micro" onclick={() => { ecoute.panneauOuvert = false; microOuvert = true; }} aria-label="Récitation au micro">🎤</button>
    {/if}
    <MiniLecteur />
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
  .micro { position: fixed; right: 1rem; bottom: calc(4.6rem + var(--decalage, 0rem) + env(safe-area-inset-bottom)); width: 56px; height: 56px; border-radius: 50%;
           font-size: 1.5rem; padding: 0; background: var(--accent); color: var(--fond); border-color: var(--accent); box-shadow: 0 2px 8px #0004; z-index: 5; }
  .micro.ecouter { bottom: calc(4.6rem + 64px + var(--decalage, 0rem) + env(safe-area-inset-bottom)); }
  nav { display: flex; border-top: 1px solid var(--bord); background: var(--carte);
        padding-bottom: env(safe-area-inset-bottom); }
  nav a { flex: 1; text-align: center; padding: .8rem .2rem; color: var(--discret);
          text-decoration: none; font-size: .9rem; min-height: 44px; }
  nav a.actif { color: var(--accent); font-weight: 600; }
</style>
