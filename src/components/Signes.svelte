<script lang="ts">
  import { chargerSymboles, chargerSignesPause } from '../lib/donnees';
  import SignesArret from './SignesArret.svelte';

  // Petits signes du mushaf (au-dessus des mots, entre les versets). Rien n'est écrit ici : les noms viennent d'Unicode,
  // les descriptions des six signes d'arrêt de Tanzil (en anglais, comme dans la source). Le reste est « non disponible ».
  let symboles = $state<Record<string, { u: string; nom: string }> | null | undefined>(undefined);
  let codesArret = $state(new Set<string>());
  $effect(() => { chargerSymboles().then((d) => (symboles = d)); chargerSignesPause().then((d) => (codesArret = new Set(d?.signes.map((x) => x.code)))); });
  const autres = $derived(Object.entries(symboles ?? {}).filter(([, s]) => !codesArret.has(s.u)));
  const glyphe = (u: string) => String.fromCodePoint(parseInt(u.slice(2), 16));
  const affiche = (c: string) => (/\p{Mn}/u.test(c) ? '\u25cc' + c : c);
</script>

<section class="page">
  <h1>Signes du mushaf</h1>
  <p>Les petits signes placés au-dessus des mots ou entre eux. Les six signes d'arrêt indiquent s'il faut s'arrêter ou continuer.</p>

  {#if symboles === undefined}<p>Chargement…</p>
  {:else}
    <h2>Signes d'arrêt</h2>
    <SignesArret />

    <h2>Autres signes</h2>
    {#if !symboles}<p class="indispo">Liste des signes : non disponible.</p>
    {:else}
      <p><small>Nom officiel Unicode (en anglais). Explication : <span class="indispo">non disponible</span> (aucune source autorisée trouvée pour l'instant).</small></p>
      {#each autres as [c, s] (c)}
        <article>
          <span class="arabe glyphe" lang="ar">{affiche(c)}</span>
          <div><p><strong>{s.nom}</strong> <small>({s.u})</small></p></div>
        </article>
      {/each}
    {/if}
    <p><a href="#/regles">Règles du tajwid (couleurs), dont les règles d'arrêt</a></p>
  {/if}
</section>

<style>
  .page { padding: .6rem 1rem 8rem; max-width: 40rem; margin: 0 auto; }
  h1 { font-size: 1.2rem; }
  h2 { font-size: 1rem; margin: 1rem 0 .2rem; }
  article { display: flex; gap: .8rem; align-items: flex-start; padding: .6rem .8rem; margin: .5rem 0; border: 1px solid var(--bord); border-radius: var(--r-moyen); background: var(--carte); }
  article p { margin: .15rem 0; }
  .glyphe { flex: none; font-size: 2.8rem; width: 3rem; text-align: center; line-height: 1.3; }
  small { color: var(--discret); }
</style>
