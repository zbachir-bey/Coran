<script lang="ts">
  import PageMushaf from './PageMushaf.svelte';
  import { imageLivre, diagnostic } from '../lib/donnees';
  import type { Selection } from '../lib/selection';

  let { page, onselection, cote = $bindable('arabe') }: { page: number; onselection: (s: Selection | null) => void; cote?: 'arabe' | 'francais' } = $props(); // sur téléphone : un côté à la fois (l'arabe d'abord, comme dans le livre)
  let url = $state<string | null | undefined>(undefined);
  let zoom = $state(false); // toucher l'image : agrandir (puis faire défiler) ou revenir

  $effect(() => {
    const n = page;
    url = undefined;
    imageLivre(n).then((u) => { if (n === page) url = u; });
    if (n < 604) imageLivre(n + 1); // page suivante chargée d'avance
  });
</script>

<div class="livre" data-cote={cote}>
  <div class="onglets" role="group" aria-label="Côté du livre">
    <button class:actif={cote === 'arabe'} onclick={() => (cote = 'arabe')}>Arabe</button>
    <button class:actif={cote === 'francais'} onclick={() => (cote = 'francais')}>Français</button>
  </div>
  <div class="double">
    <div class="arabe-cote"><PageMushaf {page} {onselection} /></div>
    <div class="fr-cote">
      {#if url === undefined}<p>Chargement de la page du livre…</p>
      {:else if url === null}<p class="indispo">Page du livre non disponible : fichier absent ou altéré (contrôle d'intégrité). <small>{diagnostic()}</small></p>
      {:else}<div class="cadre"><button class="zoom" onclick={() => (zoom = !zoom)} aria-pressed={zoom}>{zoom ? 'Réduire' : 'Agrandir'}</button><div class="defile"><img class:grand={zoom} src={url} alt={`Page ${page} du livre : traduction, exégèse et annotations en français`} /></div></div>{/if}
      <p class="mention">Le Coran et la traduction du sens de ses versets, Éditions Tawbah (4e éd., 2022). Traduction : Nabil Aliouane. Page reproduite sans modification.</p>
    </div>
  </div>
</div>

<style>
  .onglets { display: flex; gap: .4rem; padding: .3rem .5rem; }
  .fr-cote img { width: 100%; height: auto; display: block; background: #fff; border: 1px solid var(--bord); }
  .fr-cote img.grand { width: 190%; max-width: none; }
  .defile { overflow-x: auto; }
  /* Le bouton est posé sur la marge haute de la page : la colonne ne commence plus plus bas que le texte arabe en face. */
  .cadre { position: relative; }
  .zoom { position: absolute; top: .4rem; left: 50%; transform: translateX(-50%); z-index: 1; min-height: 36px; padding: .2rem .6rem; font-size: .85rem; background: color-mix(in srgb, var(--carte) 88%, transparent); }
  .mention { color: var(--discret); font-size: .8rem; padding: .3rem .5rem; }
  /* Téléphone : un seul côté visible */
  .livre[data-cote='arabe'] .fr-cote, .livre[data-cote='francais'] .arabe-cote { display: none; }
  .livre .arabe-cote, .livre .fr-cote { animation: apparait .28s cubic-bezier(.22, .8, .24, 1); }
  @keyframes apparait { from { opacity: 0; transform: translateX(24px); } }
  @media (prefers-reduced-motion: reduce) { .livre .arabe-cote, .livre .fr-cote { animation: none; } }
  /* Large écran : les deux pages côte à côte, arabe à droite comme dans un livre */
  @media (min-width: 900px) {
    .onglets { display: none; }
    .double { display: flex; flex-direction: row-reverse; gap: 1rem; align-items: flex-start; justify-content: center; }
    .livre .arabe-cote, .livre .fr-cote { display: block !important; flex: 1 1 0; max-width: 560px; }
    /* La première ligne arabe commence à la hauteur du haut de la page blanche du livre (la ligne a un peu d'air au-dessus du texte). */
    .livre .arabe-cote { margin-top: clamp(-2.2rem, -2.8vw, -1.2rem); }
  }
</style>
