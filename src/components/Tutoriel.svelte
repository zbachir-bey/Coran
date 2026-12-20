<script lang="ts">
  import { tuto, ETAPES } from '../lib/tuto.svelte';

  type Cadre = { x: number; y: number; l: number; h: number };
  let cadre = $state<Cadre | null>(null);
  const MARGE = 6;

  // Cherche l'élément à entourer ; il peut apparaître un peu après le changement d'écran, on réessaie brièvement.
  $effect(() => {
    const cible = tuto.courante.cible;
    cadre = null;
    if (!cible) return;
    let essais = 0, minuterie: ReturnType<typeof setTimeout>;
    const chercher = () => {
      const el = document.querySelector(cible);
      if (el) {
        const r = el.getBoundingClientRect();
        if (r.width > 0 && r.height > 0) { cadre = { x: r.left - MARGE, y: r.top - MARGE, l: r.width + 2 * MARGE, h: r.height + 2 * MARGE }; return; }
      }
      if (++essais < 20) minuterie = setTimeout(chercher, 100);
    };
    chercher();
    const recalculer = () => { essais = 0; chercher(); };
    addEventListener('resize', recalculer);
    return () => { clearTimeout(minuterie); removeEventListener('resize', recalculer); };
  });

  // La carte se place du côté de l'écran opposé à l'élément entouré.
  const enHaut = $derived(cadre ? cadre.y > innerHeight / 2 : false);
  const centre = $derived(!cadre);

  function touche(e: KeyboardEvent) { if (e.key === 'Escape') tuto.fermer(); }
</script>

<svelte:window onkeydown={touche} />

<div class="tuto" role="dialog" aria-modal="true" aria-labelledby="titre-tuto">
  {#if cadre}
    <div class="repere" style:left="{cadre.x}px" style:top="{cadre.y}px" style:width="{cadre.l}px" style:height="{cadre.h}px"></div>
  {:else}
    <div class="fond"></div>
  {/if}
  <div class="carte verre" class:haut={enHaut} class:centre>
    <p class="compteur">Étape {tuto.etape + 1} sur {ETAPES.length}</p>
    <h2 id="titre-tuto">{tuto.courante.titre}</h2>
    <p>{tuto.courante.texte}</p>
    <div class="actions">
      <button type="button" class="passer" onclick={() => tuto.fermer()}>Passer</button>
      <span class="espace"></span>
      {#if tuto.etape > 0}<button type="button" onclick={() => tuto.precedent()}>Précédent</button>{/if}
      <button type="button" class="actif" onclick={() => tuto.suivant()}>{tuto.derniere ? 'Terminer' : 'Suivant'}</button>
    </div>
  </div>
</div>

<style>
  /* Au-dessus de l'écran de bienvenue (50) : le tutoriel ne se lance qu'après lui. */
  .tuto { position: fixed; inset: 0; z-index: 60; }
  .fond { position: absolute; inset: 0; background: rgba(0, 0, 0, .6); }
  /* Le repère est une fenêtre : l'ombre énorme assombrit tout le reste de l'écran, et bloque les touchers. */
  .repere { position: absolute; border-radius: 16px; box-shadow: 0 0 0 100vmax rgba(0, 0, 0, .6); border: 2px solid var(--accent); pointer-events: none; transition: all .25s ease; }
  .carte { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(5.5rem + env(safe-area-inset-bottom)); width: min(calc(100% - 1.6rem), 26rem);
           padding: 1rem 1.1rem; border-radius: 22px; }
  .carte.haut { bottom: auto; top: calc(.8rem + env(safe-area-inset-top)); }
  .carte.centre { bottom: auto; top: 50%; transform: translate(-50%, -50%); }
  .compteur { margin: 0; font-size: .8rem; color: var(--discret); }
  h2 { margin: .2rem 0 .4rem; }
  p { line-height: 1.45; }
  .actions { display: flex; gap: .5rem; align-items: center; flex-wrap: wrap; margin-top: .8rem; }
  .espace { flex: 1; }
  .passer { background: transparent; border-color: transparent; color: var(--discret); text-decoration: underline; }
</style>
