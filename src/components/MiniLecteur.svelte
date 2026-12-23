<script lang="ts">
  // Barre de lecture visible pendant l'écoute : verset précédent/suivant (si plusieurs), reculer/avancer de 5 s, lecture/pause, arrêt.
  import { ecoute, RECITANTS } from '../lib/ecoute.svelte';
  import Icone from './Icone.svelte';
  const libelle = $derived.by(() => {
    if (!ecoute.courant) return '';
    const [s, a] = ecoute.courant.split(':');
    const p = ecoute.plan;
    let rep = '';
    if (ecoute.boucle) rep = ' · en boucle';
    else if (p && !p.seul) rep = p.repetitions === 0 ? ' · sans fin' : p.mode === 'verset' ? ` · fois ${ecoute.tourVerset + 1}/${p.repetitions}` : ` · tour ${ecoute.tourPassage + 1}/${p.repetitions}`;
    return `Sourate ${s}, verset ${a}${rep}`;
  });
  const liste = $derived(!!ecoute.plan && !ecoute.plan.seul && ecoute.plan.liste.length > 1);
</script>

{#if ecoute.etat !== 'arret'}
  <div class="lecteur verre" role="region" aria-label="Lecture audio">
    <p class="titre"><strong>{libelle}</strong><small>{RECITANTS[ecoute.recitant].nom}</small></p>
    <div class="cmd">
      {#if liste}<button onclick={() => ecoute.precedent()} aria-label="Verset précédent"><Icone nom="versetPrecedent" taille={22} /></button>{/if}
      <button class="saut" onclick={() => ecoute.sauter(-5)} aria-label="Reculer de 5 secondes"><Icone nom="reculer" taille={30} /><span aria-hidden="true">5</span></button>
      {#if ecoute.etat === 'lecture'}<button class="principal" onclick={() => ecoute.pause()} aria-label="Pause"><Icone nom="pause" taille={26} /></button>{:else}<button class="principal" onclick={() => ecoute.reprendre()} aria-label="Lecture"><Icone nom="lecture" taille={26} /></button>{/if}
      <button class="saut" onclick={() => ecoute.sauter(5)} aria-label="Avancer de 5 secondes"><Icone nom="avancer" taille={30} /><span aria-hidden="true">5</span></button>
      {#if liste}<button onclick={() => ecoute.suivant()} aria-label="Verset suivant"><Icone nom="versetSuivant" taille={22} /></button>{/if}
      <button class:actif={ecoute.boucle} aria-pressed={ecoute.boucle} onclick={() => ecoute.basculerBoucle()} aria-label={ecoute.boucle ? 'Arrêter la boucle' : liste ? 'Répéter le passage en boucle' : 'Répéter ce verset en boucle'}><Icone nom="boucle" taille={22} /></button>
      <button onclick={() => ecoute.arreter()} aria-label="Arrêter"><Icone nom="arret" taille={20} /></button>
    </div>
  </div>
{/if}
{#if ecoute.erreur}<p class="indispo erreur" role="alert">{ecoute.erreur}</p>{/if}

<style>
  /* Barre fixe, au-dessus de la barre des onglets ; quand les barres se masquent (lecteur), elle descend à leur place et reste seule.
     Au-dessus d'elle, la bande des pages monte de sa hauteur (variable --decalage de App.svelte) : rien ne se superpose. */
  .lecteur { position: fixed; z-index: 10; left: 50%; transform: translateX(-50%); bottom: calc(var(--barre-h) + .1rem);
             width: min(calc(100% - 1.2rem), 640px); height: 5.2rem; box-sizing: border-box; display: flex; flex-direction: column; justify-content: center; gap: .05rem;
             padding: .3rem .8rem; border-radius: var(--r-grand); transition: bottom var(--duree) var(--courbe); }
  :global(.coque.plein) .lecteur { bottom: calc(.6rem + env(safe-area-inset-bottom)); }
  /* Grand écran : le titre en gras est centré pile au-dessus des boutons, le nom du récitant se place à sa droite.
     Petit écran : tout sur une ligne centrée (retour à la ligne si besoin). */
  .titre { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: center; column-gap: .6rem; margin: 0; font-size: .9rem; line-height: 1.2; min-width: 0; text-align: center; }
  .titre small { color: var(--discret); }
  @media (min-width: 640px) {
    .titre { display: grid; grid-template-columns: 1fr auto 1fr; }
    .titre strong { grid-column: 2; }
    .titre small { grid-column: 3; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  }
  .cmd { display: flex; justify-content: center; align-items: center; gap: .25rem; }
  .cmd button { position: relative; width: 44px; height: 44px; min-height: 44px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; }
  .cmd .principal { width: 52px; height: 52px; background: var(--accent); border-color: var(--accent); color: var(--fond); }
  .cmd button.actif { background: var(--accent); border-color: var(--accent); color: var(--fond); }
  .saut span { position: absolute; font-size: .62rem; font-weight: 700; line-height: 1; font-variant-numeric: tabular-nums; }
  .erreur { margin: 0; padding: .3rem .8rem; }
</style>
