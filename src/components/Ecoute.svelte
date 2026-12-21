<script lang="ts">
  // Panneau « Écouter le Coran » : récitant, passage, répétition d'un verset ou du passage. Voir src/lib/ecoute.svelte.ts.
  import { chargerJson, chargerIndexVersets } from '../lib/donnees';
  import { etat } from '../lib/etat.svelte';
  import { barres } from '../lib/barres.svelte';
  import { route } from '../lib/route.svelte';
  import { ecoute, RECITANTS, type IdRecitant } from '../lib/ecoute.svelte';

  let { fermer }: { fermer: () => void } = $props();
  let cles = $state<string[]>([]);
  let sourates = $state<{ id: number; nom: string; arabe: string }[]>([]);
  let sourate = $state(ecoute.depart?.sourate ?? 1);
  let de = $state(ecoute.depart?.verset ?? 1);
  let a = $state(ecoute.depart?.verset ?? 7);
  let mode = $state<'verset' | 'passage'>('verset');
  let toute = $state(false); // toute la sourate (sans boucle : enchaîne sur la sourate suivante)
  let repetitions = $state(1); // 1 = une seule fois (par défaut) ; 0 = sans fin
  // Sans verset de départ imposé (bouton casque), on propose la sourate de la page lue : du premier au dernier verset de cette sourate sur la page.
  if (!ecoute.depart) {
    const page = route.page ?? etat.reprise?.page ?? 1;
    chargerIndexVersets().then((idx) => {
      if (!idx) return;
      const debut = idx.page.indexOf(page);
      if (debut < 0) return;
      // Sourate affichée dans le lecteur si elle est sur cette page, sinon celle du premier verset de la page.
      const voulue = barres.sourate;
      let d0 = debut;
      if (voulue !== null) { for (let k = debut; idx.page[k] === page; k++) if (Number(idx.cles[k].split(':')[0]) === voulue) { d0 = k; break; } }
      const s = Number(idx.cles[d0].split(':')[0]);
      let fin = d0;
      while (idx.page[fin + 1] === page && Number(idx.cles[fin + 1].split(':')[0]) === s) fin++;
      sourate = s; de = Number(idx.cles[d0].split(':')[1]); a = Number(idx.cles[fin].split(':')[1]);
    });
  }
  $effect(() => {
    chargerJson<{ c: string[] }>('recherche/coran.json').then((d) => { if (d) cles = d.c; });
    chargerJson<{ id: number; nom: string; arabe: string }[]>('sourates.json').then((d) => { if (d) sourates = d; });
  });
  const nb = $derived(cles.filter((k) => k.startsWith(`${sourate}:`)).length);
  $effect(() => { if (nb) { de = Math.min(Math.max(1, de), nb); a = Math.min(Math.max(de, a), nb); } });
  function lancer() {
    const liste = cles.filter((k) => { const [s, v] = k.split(':').map(Number); return s === sourate && (toute || (v >= de && v <= a)); });
    ecoute.demarrer(liste, toute ? 'passage' : mode, repetitions, toute ? cles : undefined);
    fermer();
  }
</script>

<section class="feuille" aria-label="Écouter le Coran">
  <div class="entete"><h2>Écouter le Coran</h2><button onclick={fermer} aria-label="Fermer">Fermer</button></div>
  <div class="ligne">
    <label>Récitant
      <select value={ecoute.recitant} onchange={(e) => ecoute.choisirRecitant(e.currentTarget.value as IdRecitant)}>
        {#each Object.entries(RECITANTS) as [id, r]}<option value={id}>{r.nom}</option>{/each}
      </select>
    </label>
  </div>
  <div class="ligne">
    <label>Sourate
      <select bind:value={sourate}>{#each sourates as s}<option value={s.id}>{s.id}. {s.nom}</option>{:else}<option value={sourate}>{sourate}</option>{/each}</select>
    </label>
    <label>Du verset <input type="number" min="1" max={nb || 1} bind:value={de} disabled={toute} /></label>
    <label>au verset <input type="number" min="1" max={nb || 1} bind:value={a} disabled={toute} /></label>
  </div>
  <div class="ligne"><label class="case"><input type="checkbox" bind:checked={toute} /> Toute la sourate{nb ? ` (${nb} versets)` : ''}</label></div>
  <div class="ligne">
    <label>Répéter
      <select bind:value={mode} disabled={toute}><option value="verset">chaque verset</option><option value="passage">le passage entier</option></select>
    </label>
    <label>Nombre de fois
      <select bind:value={repetitions}>
        <option value={1}>1 (une seule fois)</option><option value={2}>2</option><option value={3}>3</option><option value={5}>5</option><option value={10}>10</option><option value={0}>Sans fin (en boucle)</option>
      </select>
    </label>
  </div>
  <p class="discret">{#if toute}{repetitions === 0 ? 'La sourate sera répétée en boucle, sans fin.' : repetitions === 1 ? 'Une seule fois : à la fin de la sourate, la suivante est lue automatiquement.' : `La sourate sera lue ${repetitions} fois, puis la suivante.`}{:else}{repetitions === 0 ? 'Ce passage sera répété en boucle, sans fin.' : repetitions === 1 ? 'Lecture unique du passage.' : `Répété ${repetitions} fois.`}{/if}</p>
  <div class="ligne"><button class="actif" onclick={lancer} disabled={!nb}>▶ Écouter</button></div>
  <p class="discret">La lecture continue écran verrouillé (commandes sur l'écran de verrouillage, selon l'appareil). Il faut une connexion : l'audio est lu en direct depuis {RECITANTS[ecoute.recitant].source} et n'est pas copié. Récitant : {RECITANTS[ecoute.recitant].nom}.</p>
</section>

<style>
  section { padding: .6rem 1rem; border-top: 2px solid var(--accent); background: var(--carte); max-height: 52dvh; overflow-y: auto; }
  .entete { display: flex; justify-content: space-between; align-items: center; }
  .entete h2 { margin: 0; font-size: 1.1rem; }
  .ligne { display: flex; gap: .6rem; flex-wrap: wrap; align-items: end; margin: .6rem 0; }
  label { display: flex; flex-direction: column; gap: .2rem; font-size: .9rem; color: var(--discret); }
  input[type='number'] { font: inherit; width: 5.5rem; min-height: 44px; padding: .4rem; border: 1px solid var(--bord); border-radius: 8px; background: var(--fond); color: var(--texte); }
  select { font: inherit; min-height: 44px; padding: .4rem; border: 1px solid var(--bord); border-radius: 8px; background: var(--fond); color: var(--texte); }
  label.case { flex-direction: row; align-items: center; gap: .5rem; color: var(--texte); min-height: 44px; }
  label.case input { width: 22px; height: 22px; }
  .discret { color: var(--discret); font-size: .85rem; }
</style>
