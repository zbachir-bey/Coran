<script lang="ts">
  import { route } from '../lib/route.svelte';
  import { chargerSignesPause, chargerSymboles, chargerIndexVersets, type SignesPause, type IndexVersets } from '../lib/donnees';

  // Petits signes du mushaf (au-dessus des mots, entre les versets). Rien n'est écrit ici : les noms viennent d'Unicode,
  // les descriptions des six signes d'arrêt de Tanzil (en anglais, comme dans la source). Le reste est « non disponible ».
  let pause = $state<SignesPause | null | undefined>(undefined);
  let symboles = $state<Record<string, { u: string; nom: string }> | null | undefined>(undefined);
  let index = $state<IndexVersets | null>(null);
  $effect(() => { chargerSignesPause().then((d) => (pause = d)); chargerSymboles().then((d) => (symboles = d)); chargerIndexVersets().then((d) => (index = d)); });
  const codes = $derived(new Set(pause?.signes.map((s) => s.code)));
  const autres = $derived(Object.entries(symboles ?? {}).filter(([, s]) => !codes.has(s.u)));
  const glyphe = (u: string) => String.fromCodePoint(parseInt(u.slice(2), 16));
  const affiche = (c: string) => (/\p{Mn}/u.test(c) ? '\u25cc' + c : c);
  const voir = (cle: string) => {
    const k = index?.cles.indexOf(cle) ?? -1;
    if (k >= 0) route.aller(`/page/${index!.page[k]}`);
  };
</script>

<section class="page">
  <h1>Signes du mushaf</h1>
  <p>Les petits signes placés au-dessus des mots ou entre eux. Les six signes d'arrêt indiquent s'il faut s'arrêter ou continuer.</p>

  {#if pause === undefined || symboles === undefined}<p>Chargement…</p>
  {:else}
    <h2>Signes d'arrêt</h2>
    {#if !pause}<p class="indispo">Signes d'arrêt : non disponible.</p>
    {:else}
      <p><small>Description en anglais, recopiée telle quelle de Tanzil (d'après le Glossaire du Complexe du Roi Fahd). Version française : <span class="indispo">non disponible</span>.</small></p>
      {#each pause.signes as s (s.code)}
        <article>
          <span class="arabe glyphe" lang="ar">{affiche(glyphe(s.code))}</span>
          <div>
            <p><strong lang="ar" class="marque">{s.marque}</strong> · <strong>{s.titre}</strong> <small>({s.code})</small></p>
            {#if s.desc}<p lang="en">{s.desc}</p>{/if}
            <button class="lien" onclick={() => voir(s.exemple)}>Voir un exemple : {s.exemple}</button>
          </div>
        </article>
      {/each}
    {/if}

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
  .marque { font-size: 1.2rem; }
  .lien { min-height: 36px; padding: 0; background: none; border: 0; font: inherit; color: var(--accent); text-decoration: underline; }
  small { color: var(--discret); }
</style>
