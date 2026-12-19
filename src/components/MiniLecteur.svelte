<script lang="ts">
  // Barre de lecture visible pendant l'écoute (commandes : précédent, lecture/pause, suivant, arrêt).
  import { ecoute, RECITANTS } from '../lib/ecoute.svelte';
  const libelle = $derived.by(() => {
    if (!ecoute.courant) return '';
    const [s, a] = ecoute.courant.split(':');
    const p = ecoute.plan;
    let rep = '';
    if (p && !p.seul) rep = p.repetitions === 0 ? ' · sans fin' : p.mode === 'verset' ? ` · fois ${ecoute.tourVerset + 1}/${p.repetitions}` : ` · tour ${ecoute.tourPassage + 1}/${p.repetitions}`;
    return `Sourate ${s}, verset ${a}${rep}`;
  });
  const liste = $derived(!!ecoute.plan && !ecoute.plan.seul && ecoute.plan.liste.length > 1);
</script>

{#if ecoute.etat !== 'arret'}
  <div class="lecteur" role="region" aria-label="Lecture audio">
    <div class="titre"><strong>{libelle}</strong><small>{RECITANTS[ecoute.recitant].nom}</small></div>
    <div class="cmd">
      {#if liste}<button onclick={() => ecoute.precedent()} aria-label="Verset précédent">⏮</button>{/if}
      {#if ecoute.etat === 'lecture'}<button onclick={() => ecoute.pause()} aria-label="Pause">⏸</button>{:else}<button onclick={() => ecoute.reprendre()} aria-label="Lecture">▶</button>{/if}
      {#if liste}<button onclick={() => ecoute.suivant()} aria-label="Verset suivant">⏭</button>{/if}
      <button onclick={() => ecoute.arreter()} aria-label="Arrêter">■</button>
    </div>
  </div>
{/if}
{#if ecoute.erreur}<p class="indispo erreur" role="alert">{ecoute.erreur}</p>{/if}

<style>
  .lecteur { display: flex; justify-content: space-between; align-items: center; gap: .5rem; padding: .3rem .8rem; border-top: 2px solid var(--accent); background: var(--carte); }
  .titre { display: flex; flex-direction: column; font-size: .9rem; min-width: 0; }
  .titre small { color: var(--discret); }
  .cmd { display: flex; gap: .3rem; }
  .cmd button { width: 44px; height: 44px; padding: 0; border-radius: 50%; }
  .erreur { margin: 0; padding: .3rem .8rem; }
</style>
