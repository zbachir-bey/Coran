<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
  import type { Bibliotheque, LivreDef, Vue } from '../lib/biblio3d';
  import couvTawbah from '../assets/livres/tawbah-cover.jpg';
  import couvMushaf from '../assets/livres/mushaf-cover.jpg';
  import dosTawbah from '../assets/livres/tawbah-titre.png';
  import dosMushaf from '../assets/livres/mushaf-medaillon.png';

  // Les deux livres de l'application. L'ordre est celui de l'étagère, de gauche à droite.
  const LIVRES = [
    { id: 'tawbah', nom: 'Tawbah', sous: 'Le Coran et la traduction du sens de ses versets (français et arabe)', affichage: 'livre' as const, couv: couvTawbah,
      def: { id: 'tawbah', couverture: couvTawbah, ornementDos: dosTawbah, genreDos: 'tawbah', fondDos: '#14171d', fondArriere: '#15181e', epaisseur: 0.3, teinte: 0x8a8a8a } satisfies LivreDef },
    { id: 'mushaf', nom: 'Mushaf', sous: 'Texte arabe, riwaya Hafs', affichage: 'mushaf' as const, couv: couvMushaf,
      def: { id: 'mushaf', couverture: couvMushaf, ornementDos: dosMushaf, genreDos: 'mushaf', fondDos: '#101830', fondArriere: '#10162a', epaisseur: 0.22 } satisfies LivreDef },
  ];

  let canvas = $state<HTMLCanvasElement | null>(null);
  let ctl: Bibliotheque | null = null;
  let vue = $state<Vue>('etagere');
  let idx = $state(0);
  let sans3d = $state(false); // WebGL indisponible : cartes simples à la place

  // Ouvre le livre dans le lecteur, à la page de reprise (ou à la page 1).
  function lire(i: number) {
    etat.changerAffichage(LIVRES[i].affichage);
    route.aller(`/page/${etat.reprise?.page ?? 1}`);
  }

  $effect(() => {
    if (!canvas) return;
    let annule = false;
    import('../lib/biblio3d').then((m) => {
      if (annule || !canvas) return;
      try { ctl = m.creerBibliotheque(canvas, LIVRES.map((l) => l.def), (v, i) => { vue = v; idx = i; }); }
      catch { sans3d = true; }
    }).catch(() => { sans3d = true; });
    return () => { annule = true; ctl?.detruire(); ctl = null; };
  });

  // Une fois la couverture ouverte, la scène s'estompe puis le lecteur prend la place.
  let fondu = $state(false);
  const ouvrir = () => ctl?.ouvrir(() => { fondu = true; setTimeout(() => lire(idx), 250); });
</script>

<section class="biblio">
  <h1>Bibliothèque</h1>

  {#if sans3d}
    <ul class="cartes">
      {#each LIVRES as l, i}
        <li>
          <img src={l.couv} alt={`Couverture : ${l.nom}`} />
          <div><strong>{l.nom}</strong><small>{l.sous}</small></div>
          <button class="actif" onclick={() => lire(i)}>Ouvrir</button>
        </li>
      {/each}
    </ul>
  {:else}
    <div class="scene" class:fondu><canvas bind:this={canvas} aria-label="Étagère avec les livres Tawbah et Mushaf"></canvas></div>
    <div class="commandes">
      {#if vue === 'etagere'}
        <p class="aide">Touche un livre pour le sortir de l'étagère.</p>
        <div class="choix" role="group" aria-label="Livres">
          {#each LIVRES as l, i}<button onclick={() => ctl?.presenter(i)}>{l.nom}</button>{/each}
        </div>
      {:else if vue === 'couverture'}
        <div class="titre"><strong>{LIVRES[idx].nom}</strong><small>{LIVRES[idx].sous}</small></div>
        <div class="choix">
          <button class="actif" onclick={ouvrir}>Ouvrir</button>
          <button onclick={() => ctl?.etagere()}>Remettre sur l'étagère</button>
        </div>
      {/if}
    </div>
  {/if}
  <p class="mention"><span>Illustration de couverture : ce livre n'est pas une édition officielle.</span></p>
</section>

<style>
  .biblio { display: flex; flex-direction: column; min-height: 100%; padding: 1rem 1rem .6rem; }
  h1 { margin: 0 0 .4rem; }
  .scene { flex: 1; min-height: 340px; position: relative; border-radius: var(--r-grand);
           background: radial-gradient(ellipse at 50% 30%, color-mix(in srgb, var(--accent) 26%, var(--fond)), var(--fond) 75%); }
  .scene { transition: opacity .25s; }
  .scene.fondu { opacity: 0; }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: manipulation; }
  .commandes { padding: .7rem 0 .2rem; text-align: center; }
  .aide { margin: 0 0 .5rem; color: var(--discret); }
  .choix { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; }
  .titre { display: grid; margin-bottom: .6rem; }
  small { color: var(--discret); }
  .mention { text-align: center; margin: .5rem 0 0; }
  .mention span { display: inline-block; background: #000; color: #fff; border-radius: var(--r-pilule); padding: .2rem .8rem; font-size: .75rem; }
  .cartes { list-style: none; margin: 0; padding: 0; display: grid; gap: .8rem; }
  .cartes li { display: flex; align-items: center; gap: .8rem; padding: .6rem; border: 1px solid var(--bord); border-radius: var(--r-moyen); background: var(--carte); }
  .cartes img { width: 64px; border-radius: 4px; }
  .cartes li div { flex: 1; display: grid; }
</style>
