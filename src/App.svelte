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
  import Accueil from './components/Accueil.svelte';
  import Apprendre from './components/Apprendre.svelte';
  import Icone from './components/Icone.svelte';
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
  // Onglet de la barre du bas pour chaque écran : les écrans existants sont rangés sous les 5 onglets, aucun n'est retiré.
  type Onglet = 'accueil' | 'lire' | 'rechercher' | 'apprendre' | 'reglages';
  const ONGLET_DE: Record<string, Onglet> = {
    '/accueil': 'accueil', '/marques': 'accueil',
    '/recherche': 'rechercher',
    '/apprendre': 'apprendre', '/mots': 'apprendre', '/regles': 'apprendre',
    '/reglages': 'reglages', '/sources': 'reglages', '/recitation-test': 'reglages',
  };
  const ongletActif = $derived<Onglet>(route.houdas ? 'rechercher' : ONGLET_DE[route.chemin] ?? 'lire');
  const ONGLETS: { id: Onglet; href: string; nom: string }[] = [
    { id: 'accueil', href: '#/accueil', nom: 'Accueil' },
    { id: 'lire', href: '#/', nom: 'Lire' },
    { id: 'rechercher', href: '#/recherche', nom: 'Rechercher' },
    { id: 'apprendre', href: '#/apprendre', nom: 'Apprendre' },
    { id: 'reglages', href: '#/reglages', nom: 'Réglages' },
  ];
</script>

{#if etat.pret}
  <div class="coque" style:--decalage={ecoute.etat !== 'arret' ? '4.4rem' : '0rem'}>
    <main>
      {#if route.chemin === '/accueil'}<Accueil />
      {:else if route.chemin === '/apprendre'}<Apprendre />
      {:else if route.chemin === '/marques'}<Marques />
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
    <nav class="verre" aria-label="Navigation principale">
      {#each ONGLETS as o}
        <a href={o.href} class:actif={ongletActif === o.id} aria-current={ongletActif === o.id ? 'page' : undefined}>
          <Icone nom={o.id} taille={22} />
          <span>{o.nom}</span>
        </a>
      {/each}
    </nav>
  </div>
{/if}

<style>
  .coque { display: flex; flex-direction: column; height: 100dvh; padding-bottom: var(--barre-h); }
  main { flex: 1; overflow-y: auto; }
  .micro { position: fixed; right: 1rem; bottom: calc(var(--barre-h) + .6rem + var(--decalage, 0rem)); width: 56px; height: 56px; border-radius: 50%;
           font-size: 1.5rem; padding: 0; background: var(--accent); color: var(--fond); border-color: var(--accent); box-shadow: 0 2px 8px #0004; z-index: 5; }
  .micro.ecouter { bottom: calc(var(--barre-h) + .6rem + 64px + var(--decalage, 0rem)); }
  /* Barre flottante : pilule en verre dépoli, au-dessus du bas de l'écran (marge de sécurité de l'iPhone comprise). */
  nav { position: fixed; left: 50%; transform: translateX(-50%); z-index: 10;
        bottom: calc(.6rem + env(safe-area-inset-bottom)); width: min(calc(100% - 1.2rem), 460px);
        display: flex; gap: var(--e1); padding: .3rem; border-radius: var(--r-pilule); }
  nav a { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; min-height: 52px; min-width: 44px;
          border-radius: var(--r-pilule); color: var(--discret); text-decoration: none; font-size: .68rem; font-weight: 500;
          transition: background var(--duree-courte), color var(--duree-courte); }
  nav a.actif { color: var(--accent); font-weight: 700; background: color-mix(in srgb, var(--accent) 16%, transparent); }
</style>
