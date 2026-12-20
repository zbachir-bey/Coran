<script lang="ts">
  import Icone from './Icone.svelte';
  import { imageLivre, diagnostic } from '../lib/donnees';

  // Page du livre Tawbah en image, par-dessus le texte qui défile : on la regarde puis on la ferme, sans quitter l'endroit où on lisait.
  let { page, onfermer }: { page: number; onfermer: () => void } = $props();
  let url = $state<string | null | undefined>(undefined);
  $effect(() => {
    const n = page;
    url = undefined;
    imageLivre(n).then((u) => { if (n === page) url = u; });
  });
</script>

<div class="feuille voir-page" role="dialog" aria-label={`Page ${page} du livre`}>
  <button class="fermer" aria-label="Fermer la page" onclick={onfermer}><Icone nom="fermer" taille={20} /></button>
  <h3>Page {page} du livre</h3>
  <div class="defile">
    {#if url === undefined}<p>Chargement de la page du livre…</p>
    {:else if url === null}<p class="indispo">Page du livre non disponible : fichier absent ou altéré (contrôle d'intégrité). <small>{diagnostic()}</small></p>
    {:else}<img src={url} alt={`Page ${page} du livre : traduction, exégèse et annotations en français`} />{/if}
  </div>
</div>

<style>
  .voir-page { position: fixed; left: 0; right: 0; bottom: 0; z-index: 30; max-height: 85dvh; overflow: auto; background: var(--carte); border-top: 2px solid var(--accent);
               padding: .8rem 1rem 1.2rem; box-shadow: 0 -4px 16px rgb(0 0 0 / .2); }
  h3 { margin: 0 2.8rem .5rem 0; font-size: 1rem; }
  img { width: 100%; max-width: 40rem; height: auto; display: block; margin: 0 auto; background: #fff; border: 1px solid var(--bord); }
  .fermer { position: absolute; top: .3rem; inset-inline-end: .3rem; width: 44px; padding: 0; display: inline-flex; align-items: center; justify-content: center; }
</style>
