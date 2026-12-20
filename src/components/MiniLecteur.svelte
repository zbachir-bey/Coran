<script lang="ts">
  // Barre de lecture visible pendant l'écoute : verset précédent/suivant (si plusieurs), reculer/avancer de 5 s, lecture/pause, arrêt.
  import { ecoute, RECITANTS } from '../lib/ecoute.svelte';
  import Icone from './Icone.svelte';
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
    <p class="titre"><strong>{libelle}</strong><small>{RECITANTS[ecoute.recitant].nom}</small></p>
    <div class="cmd">
      {#if liste}<button onclick={() => ecoute.precedent()} aria-label="Verset précédent"><Icone nom="versetPrecedent" taille={22} /></button>{/if}
      <button class="saut" onclick={() => ecoute.sauter(-5)} aria-label="Reculer de 5 secondes"><Icone nom="reculer" taille={30} /><span aria-hidden="true">5</span></button>
      {#if ecoute.etat === 'lecture'}<button class="principal" onclick={() => ecoute.pause()} aria-label="Pause"><Icone nom="pause" taille={26} /></button>{:else}<button class="principal" onclick={() => ecoute.reprendre()} aria-label="Lecture"><Icone nom="lecture" taille={26} /></button>{/if}
      <button class="saut" onclick={() => ecoute.sauter(5)} aria-label="Avancer de 5 secondes"><Icone nom="avancer" taille={30} /><span aria-hidden="true">5</span></button>
      {#if liste}<button onclick={() => ecoute.suivant()} aria-label="Verset suivant"><Icone nom="versetSuivant" taille={22} /></button>{/if}
      <button onclick={() => ecoute.arreter()} aria-label="Arrêter"><Icone nom="arret" taille={20} /></button>
    </div>
  </div>
{/if}
{#if ecoute.erreur}<p class="indispo erreur" role="alert">{ecoute.erreur}</p>{/if}

<style>
  .lecteur { display: flex; flex-direction: column; gap: .1rem; padding: .35rem .8rem .3rem; border-top: 2px solid var(--accent); background: var(--carte); }
  .titre { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: center; column-gap: .6rem; margin: 0; font-size: .9rem; min-width: 0; text-align: center; }
  .titre small { color: var(--discret); }
  .cmd { display: flex; justify-content: center; align-items: center; gap: .25rem; }
  .cmd button { position: relative; width: 44px; height: 44px; min-height: 44px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; }
  .cmd .principal { width: 52px; height: 52px; background: var(--accent); border-color: var(--accent); color: var(--fond); }
  .saut span { position: absolute; font-size: .62rem; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
  .erreur { margin: 0; padding: .3rem .8rem; }
</style>
