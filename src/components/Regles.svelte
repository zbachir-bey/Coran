<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
  import { chargerTajwid, chargerReglesTajwid, type Tajwid, type ReglesTajwid } from '../lib/donnees';
  let tajwid = $state<Tajwid | null>(null);
  let donnees = $state<ReglesTajwid | null | undefined>(undefined);
  $effect(() => { chargerTajwid().then((d) => (tajwid = d)); chargerReglesTajwid().then((d) => (donnees = d)); });
  const pal = $derived(tajwid ? tajwid.variantes[0].palettes[etat.theme === 'sombre' ? 1 : 0] : null);
  const couleur = (f: string) => (f === 'noir' ? (etat.theme === 'sombre' ? '#fff' : '#000') : pal && donnees ? pal[donnees.familles[f][0]] : '#888');
  const voir = (cle: string, page: number) => { etat.changerMode('tajwid'); etat.changerAffichage('mushaf'); route.aller(`/page/${page}?mot=${cle}`); };
</script>

<section class="page">
  <h1>Règles du tajwid</h1>
  {#if donnees === undefined}<p>Chargement…</p>
  {:else if !donnees}<p class="indispo">Règles : non disponible.</p>
  {:else}
    <p><small>Source : {donnees.source.mention}. Textes recopiés tels quels ; fiabilité non vérifiée. Cela ne remplace pas un enseignant. Touche un exemple (sourate:verset:mot) pour l'afficher dans le mushaf.</small></p>
    {#each donnees.regles as r (r.id)}
      <article>
        <div class="pastilles">{#each r.couleurs as c}<span class="pastille" style:background={couleur(c)}></span>{/each}</div>
        <div>
          <h2>{r.nom}</h2>
          {#if r.desc}<p>{r.desc}{r.tronque ? '…' : ''}</p>{/if}
          {#if r.tronque}<p><small>Texte coupé dans la source (la suite n'est pas disponible).</small></p>{/if}
          {#if r.exemples.length}
            <p>Exemples : {#each r.exemples as e}<button class="ex" onclick={() => voir(e.cle, e.page)}>{e.cle}</button>{/each}</p>
          {/if}
        </div>
      </article>
    {/each}
  {/if}
</section>

<style>
  .page { padding: .6rem 1rem 1rem; max-width: 40rem; margin: 0 auto; }
  h1 { font-size: 1.2rem; }
  h2 { font-size: 1rem; margin: 0 0 .2rem; }
  article { display: flex; gap: .7rem; padding: .6rem; margin: .5rem 0; border: 1px solid var(--bord); border-radius: 10px; background: var(--carte); }
  .pastilles { display: grid; gap: .25rem; align-content: start; }
  .pastille { width: 1.1rem; height: 1.1rem; border-radius: 50%; border: 1px solid var(--bord); }
  p { margin: .2rem 0; }
  .ex { min-height: 36px; padding: .1rem .5rem; margin: .15rem .3rem .15rem 0; color: var(--accent); text-decoration: underline; background: none; border: 0; font: inherit; }
  small { color: var(--discret); }
</style>
