<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { chargerTajwid, chargerReglesTajwid, type ReglesTajwid, chargerSymboles, chargerSajda, chargerJson, type Tajwid } from '../lib/donnees';
  import type { Selection } from '../lib/selection';

  let { selection, onfermer }: { selection: Selection; onfermer: () => void } = $props();

  let tajwid = $state<Tajwid | null>(null);
  let reglesTajwid = $state<ReglesTajwid | null>(null);
  let symboles = $state<Record<string, { u: string; nom: string }> | null>(null);
  let sajda = $state<Record<string, number> | null>(null);
  let sourates = $state<{ id: number; nom: string; arabe: string }[] | null>(null);
  $effect(() => {
    chargerTajwid().then((d) => (tajwid = d));
    chargerReglesTajwid().then((d) => (reglesTajwid = d));
    chargerSymboles().then((d) => (symboles = d));
    chargerSajda().then((d) => (sajda = d));
    chargerJson<{ id: number; nom: string; arabe: string }[]>('sourates.json').then((d) => (sourates = d));
  });

  const variante = $derived(selection.type === 'mot' && selection.variante !== null && tajwid ? tajwid.variantes[selection.variante] : null);
  const idxTheme = $derived(etat.theme === 'sombre' ? 1 : 0);

  type Fiche = { n: number; couleur: string; etat: 'regle' | 'gris' | 'inconnue'; nom?: string };
  function fiche(n: number): Fiche {
    const v = variante!;
    const couleur = v.palettes[idxTheme][n];
    const nom = v.regles[etat.theme][n];
    if (nom) return { n, couleur, etat: 'regle', nom };
    if (v.grisProche[etat.theme].includes(n)) return { n, couleur, etat: 'gris' };
    return { n, couleur, etat: 'inconnue' };
  }
  const fiches = $derived.by(() => {
    if (selection.type !== 'mot' || !variante) return { touchee: null as Fiche | null, autres: [] as Fiche[] };
    const touchee = selection.touchee !== null ? fiche(selection.touchee) : null;
    return { touchee, autres: selection.couleurs.filter((n) => n !== selection.touchee).map(fiche) };
  });
  const symbolesDuMot = $derived(
    selection.type === 'mot' && symboles ? [...new Set([...selection.mot.u])].filter((c) => symboles![c]).map((c) => ({ c, ...symboles![c] })) : [],
  );
  const sourate = $derived(selection.type === 'sourate' && sourates ? sourates.find((s) => s.id === selection.sourate) : null);
  // Un signe combinant est affiché sur un petit cercle pour rester visible seul.
  const affiche = (c: string) => (/\p{Mn}/u.test(c) ? '\u25cc' + c : c);
  const NON_DISPO = 'non disponible';
</script>

{#snippet regle(f: Fiche)}
  <div class="regle">
    <span class="pastille" style:background={f.couleur} aria-hidden="true"></span>
    <div>
      {#if f.etat === 'regle'}
        {@const r = reglesTajwid?.regles[f.nom!]}
        <p><strong>{r?.nomFr ?? f.nom}</strong>{#if r}&nbsp;<small>(traduction automatique, non vérifiée)</small>{/if}</p>
        <p><small>Légende de Quran Foundation : {f.nom}</small></p>
        {#if r}
          {#each r.extraits as e}
            <p class="extrait">{e.fr}</p>
            <details class="original"><summary>Texte original (anglais)</summary><p lang="en">{e.en}</p></details>
          {/each}
          <p><small>Source : <a href={reglesTajwid!.source.url} target="_blank" rel="noopener">{reglesTajwid!.source.nom}</a>, {reglesTajwid!.source.auteurs}, <a href={reglesTajwid!.source.licenceUrl} target="_blank" rel="noopener">{reglesTajwid!.source.licence}</a>. Traduction automatique, non vérifiée.</small></p>
        {:else}
          <p>Explication : <span class="indispo">{NON_DISPO}</span></p>
        {/if}
      {:else if f.etat === 'gris'}
        <p><strong>Lettre grise</strong> : nuance proche de « Silent letter » dans la légende, mais pas identique. Règle : <span class="indispo">{NON_DISPO}</span> (correspondance non confirmée).</p>
      {:else}
        <p>Couleur absente de la légende publiée. Règle : <span class="indispo">{NON_DISPO}</span>.</p>
      {/if}
    </div>
  </div>
{/snippet}

<div class="feuille" role="dialog" aria-label="Détail" aria-live="polite">
  <button class="fermer" onclick={onfermer} aria-label="Fermer">✕</button>

  {#if selection.type === 'sourate'}
    {#if sourate}
      <h2>Sourate {sourate.id}</h2>
      <p>{sourate.nom} <span class="arabe">{sourate.arabe}</span></p>
      <p><small>Données : Quran Foundation.</small></p>
    {:else}<p class="indispo">Sourate : {NON_DISPO}.</p>{/if}
  {:else}
    {@const m = selection.mot}
    <h2>{m.t === 'e' ? `Fin du verset ${m.v}` : `Mot ${m.i} du verset ${m.v}`}</h2>
    <p class="arabe texte-mot">{m.u}</p>

    {#if m.t === 'e'}
      <p>Le chiffre marque la fin du verset {m.v}.</p>
      {#if sajda && sajda[m.v]}<p>Quran Foundation signale ce verset comme verset de prosternation (n° {sajda[m.v]}). Explication : <span class="indispo">{NON_DISPO}</span>.</p>{/if}
    {/if}

    {#if etat.mode === 'tajwid'}
      {#if !variante}<p class="indispo">Couleurs : {NON_DISPO}.</p>
      {:else if fiches.touchee || fiches.autres.length}
        {#if fiches.touchee}<h3>Partie touchée</h3>{@render regle(fiches.touchee)}{/if}
        {#if fiches.autres.length}<h3>{fiches.touchee ? 'Autres couleurs de ce mot' : 'Couleurs de ce mot'}</h3>{#each fiches.autres as f (f.n)}{@render regle(f)}{/each}{/if}
      {:else if m.t !== 'e'}<p>Aucune couleur de tajwid dans ce mot.</p>{/if}
    {:else if m.t !== 'e'}
      <p><small>Passe en mode Tajwid pour voir les couleurs des règles.</small></p>
    {/if}

    {#if symbolesDuMot.length}
      <h3>Symboles du mushaf dans ce mot</h3>
      {#each symbolesDuMot as s (s.c)}
        <div class="symbole">
          <span class="arabe glyphe">{affiche(s.c)}</span>
          <div>
            <p><strong>{s.nom}</strong> <small>({s.u}, nom officiel Unicode, en anglais)</small></p>
            <p>Explication : <span class="indispo">{NON_DISPO}</span></p>
          </div>
        </div>
      {/each}
    {/if}
    {#if etat.mode === 'tajwid' && variante}
      <p class="limite"><small>Le nom d'une règle n'est donné que si la couleur de la police est exactement celle de la légende de Quran Foundation. Cela ne remplace pas un enseignant.</small></p>
    {/if}
  {/if}
</div>

<style>
  .feuille { position: fixed; left: 0; right: 0; bottom: 0; max-height: 45vh; overflow: auto; z-index: 20;
             background: var(--carte); border-top: 2px solid var(--accent); padding: .8rem 1rem 1.2rem;
             box-shadow: 0 -4px 16px rgb(0 0 0 / .2); }
  .fermer { position: absolute; top: .3rem; inset-inline-end: .3rem; width: 44px; padding: 0; }
  h2 { margin: 0 2.5rem .3rem 0; font-size: 1.05rem; }
  h3 { margin: .8rem 0 .3rem; font-size: .9rem; color: var(--discret); }
  p { margin: .2rem 0; }
  .texte-mot { font-size: 1.6rem; line-height: 1.8; margin: .2rem 0; }
  .regle, .symbole { display: flex; gap: .7rem; align-items: flex-start; margin: .4rem 0; }
  .pastille { flex: none; width: 1.4rem; height: 1.4rem; border-radius: 50%; border: 1px solid var(--bord); margin-top: .2rem; }
  .glyphe { flex: none; font-size: 1.8rem; width: 2rem; text-align: center; line-height: 1.3; }
  .extrait { margin: .4rem 0 .2rem; }
  .original { margin: 0 0 .3rem; font-size: .85rem; color: var(--discret); }
  .original p { direction: ltr; }
  .limite { margin-top: .8rem; }
  small { color: var(--discret); }
</style>
