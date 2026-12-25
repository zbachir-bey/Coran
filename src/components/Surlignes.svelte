<script lang="ts">
  // Liste des passages surlignés (mode Annotation) : une ligne par page, avec les références des versets touchés. Aucun texte du Coran ici.
  import { annot } from '../lib/annotations.svelte';
  import { passagesSurlignes } from '../lib/annotations';
  import { chargerJson } from '../lib/donnees';
  import { route } from '../lib/route.svelte';
  import Icone from './Icone.svelte';

  let noms = $state<{ nom: string }[]>([]);
  $effect(() => { chargerJson<{ nom: string }[]>('sourates.json').then((d) => { if (d) noms = d; }); });
  const liste = $derived(passagesSurlignes(annot.donnees));
  const nomSourate = (n: number) => noms[n - 1]?.nom.split(' · ')[0] ?? `Sourate ${n}`;
  /** « 2:5, 2:6, 2:7, 3:1 » devient « Al-Baqarah 5 à 7 ; Āl ʿImrān 1 ». */
  function lisible(versets: string[]): string {
    const parSourate = new Map<number, number[]>();
    for (const v of versets) { const [s, a] = v.split(':').map(Number); parSourate.set(s, [...(parSourate.get(s) ?? []), a]); }
    return [...parSourate].map(([s, vs]) => {
      const blocs: string[] = []; let d = vs[0], f = vs[0];
      for (const a of vs.slice(1)) { if (a === f + 1) f = a; else { blocs.push(d === f ? `${d}` : `${d} à ${f}`); d = f = a; } }
      blocs.push(d === f ? `${d}` : `${d} à ${f}`);
      return `${nomSourate(s)}, verset${vs.length > 1 ? 's' : ''} ${blocs.join(', ')}`;
    }).join(' ; ');
  }
</script>

<section>
  <h1>Passages surlignés</h1>
  <p class="aide">Les passages que tu as surlignés avec le mode Annotation, page par page. Touche une ligne pour rouvrir la page.</p>
  {#if annot.tropGros}<p class="alerte">Tes annotations sont trop nombreuses pour être envoyées au compte : elles restent sur cet appareil et dans l'export.</p>{/if}
  {#if liste.length === 0}
    <p class="indispo">Rien de surligné pour l'instant. Dans le lecteur, touche le crayon en haut, choisis le surligneur et trace un trait sur une ligne.</p>
  {:else}
    <ul>
      {#each liste as p (p.page)}
        <li>
          <button onclick={() => route.aller(`/page/${p.page}`)}>
            <Icone nom="surligneur" />
            <span><strong>Page {p.page}</strong><small>{p.versets.length ? lisible(p.versets) : 'Versets non repérés (trait dans la marge)'}</small></span>
            <Icone nom="suivant" taille={18} />
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  section { padding: 1rem; }
  .aide { color: var(--discret); }
  .alerte { color: var(--alerte); }
  ul { list-style: none; padding: 0; display: grid; gap: .5rem; }
  button { width: 100%; display: flex; align-items: center; gap: .8rem; text-align: left; padding: .7rem .9rem; border-radius: var(--r-grand, 12px); }
  span { flex: 1; display: grid; }
  small { color: var(--discret); }
</style>
