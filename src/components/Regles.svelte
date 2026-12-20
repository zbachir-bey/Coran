<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
  import { chargerTajwid, chargerReglesTajwid, chargerClassesRegles, type Tajwid, type ReglesTajwid, type ClassesRegles } from '../lib/donnees';
  import Exemple from './Exemple.svelte';
  import SignesArret from './SignesArret.svelte';
  let tajwid = $state<Tajwid | null>(null);
  let donnees = $state<ReglesTajwid | null | undefined>(undefined);
  let classes = $state<ClassesRegles | null>(null);
  let onglet = $state<'tout' | 'regles' | 'arret' | 'signes'>('tout');
  $effect(() => { chargerTajwid().then((d) => (tajwid = d)); chargerReglesTajwid().then((d) => (donnees = d)); chargerClassesRegles().then((d) => (classes = d)); });
  const pal = $derived(tajwid ? tajwid.variantes[0].palettes[etat.themeEffectif === 'sombre' ? 1 : 0] : null);
  const couleur = (f: string) => (f === 'noir' ? null : pal && donnees ? pal[donnees.familles[f][0]] : null);
  const voir = (cle: string, page: number) => { etat.changerMode('tajwid'); etat.changerAffichage('mushaf'); route.aller(`/page/${page}?mot=${cle}`); };
  // « Règles d'arrêt » : les entrées dont le texte parle de l'arrêt (liste dans classes-qf-regles.json) ; « Règles » : toutes les autres.
  const visibles = $derived(donnees ? donnees.regles.filter((r) => onglet === 'tout' || (onglet === 'arret') === !!classes?.arret.includes(r.id)) : []);
</script>

<section class="page">
  <h1>Tajwid</h1>
  <div class="onglets" role="tablist">
    <button role="tab" aria-selected={onglet === 'tout'} class:actif={onglet === 'tout'} onclick={() => (onglet = 'tout')}>Tout</button>
    <button role="tab" aria-selected={onglet === 'regles'} class:actif={onglet === 'regles'} onclick={() => (onglet = 'regles')}>Règles</button>
    <button role="tab" aria-selected={onglet === 'arret'} class:actif={onglet === 'arret'} onclick={() => (onglet = 'arret')}>Règles d'arrêt</button>
    <button role="tab" aria-selected={onglet === 'signes'} class:actif={onglet === 'signes'} onclick={() => (onglet = 'signes')}>Signes d'arrêt</button>
  </div>
  {#if onglet === 'signes'}
    <h2>Signes d'arrêt du mushaf</h2>
    <p><small>Les six petits signes placés au-dessus des mots pour indiquer s'il faut s'arrêter ou continuer. Fiabilité non vérifiée : cela ne remplace pas un enseignant.</small></p>
    <SignesArret />
    <p><a href="#/signes">Tous les signes du mushaf</a></p>
  {:else if donnees === undefined}<p>Chargement…</p>
  {:else if !donnees}<p class="indispo">Règles : non disponible.</p>
  {:else}
    <p><small>Fiabilité non vérifiée. Cela ne remplace pas un enseignant. Les sources sont dans la page Sources.</small></p>
    {#each visibles as r (r.id)}
      <article>
        <h2 style:color={couleur(r.couleurs.find((c) => c !== 'noir') ?? 'noir')}>{r.nom}</h2>
        {#if r.desc}<p>{r.desc}{r.tronque ? '…' : ''}</p>{:else}<p><span class="indispo">non disponible</span></p>{/if}
        {#if r.tronque}<p><small>Texte coupé dans la source (la suite n'est pas disponible).</small></p>{/if}
        {#if r.exemples.length}
          <Exemple cle={r.exemples[0].cle} page={r.exemples[0].page} onvoir={voir} />
          {#if r.exemples.length > 1}<p><small>Autres exemples :</small> {#each r.exemples.slice(1) as e}<button class="ex" onclick={() => voir(e.cle, e.page)}>{e.cle}</button>{/each}</p>{/if}
        {/if}
      </article>
    {:else}<p class="indispo">Aucune entrée.</p>{/each}
  {/if}
</section>

<style>
  .page { padding: .6rem 1rem 1rem; max-width: 40rem; margin: 0 auto; }
  h1 { font-size: 1.2rem; }
  h2 { font-size: 1.05rem; margin: 0 0 .2rem; }
  .onglets { display: flex; gap: .4rem; margin: .4rem 0; }
  .onglets button { flex: 1; min-height: 44px; padding: 0 .3rem; }
  article { padding: .6rem .8rem; margin: .5rem 0; border: 1px solid var(--bord); border-radius: 10px; background: var(--carte); }
  p { margin: .2rem 0; }
  .ex { min-height: 36px; padding: .1rem .5rem; margin: .15rem .3rem .15rem 0; color: var(--accent); text-decoration: underline; background: none; border: 0; font: inherit; }
  small { color: var(--discret); }
</style>
