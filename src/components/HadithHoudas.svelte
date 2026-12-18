<script lang="ts">
  import { route } from '../lib/route.svelte';
  import { imageHoudas } from '../lib/donnees';
  import { morceauxDouteux, surlignerFrancais, type HadithHoudas } from '../lib/recherche';
  let { h, trouves }: { h: HadithHoudas; trouves: Set<string> } = $props();
  let page = $state(false);
  let url = $state<string | null | undefined>(undefined);
  $effect(() => { if (page) { const [t, p] = [h.tome, h.p]; url = undefined; imageHoudas(t, p).then((u) => { if (t === h.tome && p === h.p) url = u; }); } });
  const morceaux = $derived(morceauxDouteux(h.t));
  const chapitre = $derived(h.ch ? morceauxDouteux(h.ch).map((m) => m.texte).join('').replace(/\s+/g, ' ').slice(0, 160) : null);
  const incertain = $derived(h.s.startsWith('début incertain') || h.s.includes('numéro suivant non lu'));
</script>

<article class="hadith" class:avecPage={page}>
  <div class="texte-col">
    <header>
      <strong>Sahih al-Bukhari (Houdas), tome {h.tome}, page {h.p}{h.pf > h.p ? `–${h.pf}` : ''}</strong>
      {#if h.n}<small>hadith n° {h.n} du chapitre</small>{/if}
    </header>
    {#if chapitre}<p class="chapitre">{chapitre}</p>{/if}
    <p class="fr">{#each morceaux as m}{#if m.douteux}<span class="douteux" title="Mot douteux : lecture automatique peu sûre, vérifie sur la page">{#each surlignerFrancais(m.texte, trouves) as x}{#if x.ok}<mark>{x.texte}</mark>{:else}{x.texte}{/if}{/each}</span>{:else}{#each surlignerFrancais(m.texte, trouves) as x}{#if x.ok}<mark>{x.texte}</mark>{:else}{x.texte}{/if}{/each}{/if}{/each}</p>
    {#if h.d || incertain}
      <p class="alerte"><small>
        {#if h.d}{h.d} mot(s) douteux (soulignés en orange). {/if}
        {#if h.s.startsWith('début incertain')}Début du hadith incertain (le numéro n'a pas été lu). {/if}
        {#if h.s.includes('numéro suivant non lu')}La fin peut contenir le hadith suivant (son numéro n'a pas été lu). {/if}
        Vérifie sur la page du livre.
      </small></p>
    {/if}
    <p class="actions">
      <button type="button" onclick={() => (page = !page)} aria-pressed={page}>{page ? 'Masquer la page' : 'Afficher la page à côté'}</button>
      <button type="button" onclick={() => route.aller(`/houdas/${h.tome}/${h.p}`)}>Voir la page</button>
    </p>
  </div>
  {#if page}
    <div class="page-col">
      {#if url === undefined}<p>Chargement de la page…</p>
      {:else if url === null}<p class="indispo">Page non disponible (fichier absent ou altéré).</p>
      {:else}<img src={url} alt={`Page ${h.p} du tome ${h.tome} de Houdas`} />{/if}
    </div>
  {/if}
</article>

<style>
  .hadith { border: 1px solid var(--bord); border-radius: 10px; padding: .6rem .8rem; background: var(--carte); display: grid; gap: .6rem; }
  header { display: flex; flex-wrap: wrap; gap: .5rem; align-items: baseline; }
  header small, .chapitre { color: var(--discret); }
  .chapitre { font-size: .8rem; margin: .2rem 0; }
  .fr { margin: .4rem 0; }
  .douteux { text-decoration: underline wavy #d9822b; text-underline-offset: 3px; }
  .alerte { margin: 0; color: var(--alerte); }
  .actions { display: flex; gap: .5rem; flex-wrap: wrap; margin: 0; }
  .actions button { min-height: 36px; font-size: .85rem; }
  .page-col img { width: 100%; height: auto; background: #fff; border: 1px solid var(--bord); }
  mark { background: color-mix(in srgb, var(--accent) 30%, transparent); color: inherit; border-radius: 3px; }
  @media (min-width: 900px) { .hadith.avecPage { grid-template-columns: 1fr 1fr; align-items: start; } }
</style>
