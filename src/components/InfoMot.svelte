<script lang="ts">
  import { route } from '../lib/route.svelte';
  import { etat } from '../lib/etat.svelte';
  import { chargerTajwid, chargerReglesTajwid, type ReglesTajwid, type RegleTajwid, chargerSymboles, chargerSajda, chargerJson, type Tajwid } from '../lib/donnees';
  import type { Selection } from '../lib/selection';

  import { chargerLemmes, chargerSens, chargerVocabPage, categorie, urlAudio, type Lemme, type Sens, type MotVocab } from '../lib/vocabulaire';

  let { selection, page, onfermer }: { selection: Selection; page: number; onfermer: () => void } = $props();

  // Vocabulaire : glose anglaise, translittération, son (Quran Foundation), lemme et racine (corpus de Leeds), sens (Wiktionnaire)
  let lemmes = $state<Lemme[] | null>(null);
  let sensTous = $state<Record<string, Sens[]> | null>(null);
  let vocab = $state<Record<string, MotVocab> | null>(null);
  $effect(() => {
    chargerLemmes().then((d) => (lemmes = d));
    chargerSens().then((d) => (sensTous = d));
    const p = page;
    chargerVocabPage(p).then((d) => { if (p === page) vocab = d; });
  });
  const entreeVocab = $derived(selection.type === 'mot' && vocab ? vocab[`${selection.mot.v}:${selection.mot.i}`] ?? null : null);
  const lemme = $derived(entreeVocab && lemmes && entreeVocab[0] >= 0 ? lemmes[entreeVocab[0]] : null);
  const sensLemme = $derived(entreeVocab && sensTous && entreeVocab[0] >= 0 ? sensTous[entreeVocab[0]] ?? null : null);
  let audio: HTMLAudioElement | null = null;
  function ecouter(a: string) { audio?.pause(); audio = new Audio(urlAudio(a)); audio.play().catch(() => {}); }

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

  const NOMS: Record<string, string> = { gris: 'Gris', 'rouge-fonce': 'Rouge foncé', rouge: 'Rouge', orange: 'Orange', or: 'Or', vert: 'Vert', 'bleu-fonce': 'Bleu foncé', 'bleu-clair': 'Bleu clair' };
  type Fiche = { n: number; couleur: string; famille: string | null };
  function fiche(n: number): Fiche {
    const famille = reglesTajwid ? (Object.entries(reglesTajwid.familles).find(([, idx]) => idx.includes(n))?.[0] ?? null) : null;
    return { n, couleur: variante!.palettes[idxTheme][n], famille };
  }
  const fiches = $derived.by(() => {
    if (selection.type !== 'mot' || !variante) return { touchee: null as Fiche | null, autres: [] as Fiche[] };
    const touchee = selection.touchee !== null ? fiche(selection.touchee) : null;
    return { touchee, autres: selection.couleurs.filter((n) => n !== selection.touchee).map(fiche) };
  });
  const symbolesDuMot = $derived(
    selection.type === 'mot' && symboles ? [...new Set([...selection.mot.u])].filter((c) => symboles![c]).map((c) => ({ c, ...symboles![c] })) : [],
  );
  const voir = (cle: string, page: number) => { route.aller(`/page/${page}?mot=${cle}`); onfermer(); };
  const sourate = $derived(selection.type === 'sourate' && sourates ? sourates.find((s) => s.id === selection.sourate) : null);
  // Un signe combinant est affiché sur un petit cercle pour rester visible seul.
  const affiche = (c: string) => (/\p{Mn}/u.test(c) ? '\u25cc' + c : c);
  const NON_DISPO = 'non disponible';
</script>

{#snippet regle(f: Fiche)}
  <div class="regle">
    <span class="pastille" style:background={f.couleur} aria-hidden="true"></span>
    <div>
      {#if !reglesTajwid}
        <p>Règles : <span class="indispo">{NON_DISPO}</span>.</p>
      {:else if !f.famille}
        <p>Couleur absente des règles publiées. Règle : <span class="indispo">{NON_DISPO}</span>.</p>
      {:else}
        {@const cle = selection.type === 'mot' ? `${selection.mot.v}:${selection.mot.i}` : ''}
        {@const possibles = reglesTajwid.regles.filter((r) => r.couleurs.includes(f.famille!) && r.desc)}
        {@const citees = possibles.filter((r) => r.exemples.some((e) => e.cle === cle))}
        <p><strong>{NOMS[f.famille]}</strong></p>
        {#if citees.length}
          <p><small>Ce mot est cité en exemple pour :</small></p>
          {#each citees as r (r.id)}{@render detail(r)}{/each}
        {/if}
        <details>
          <summary>{citees.length ? 'Autres règles' : 'Règles'} possibles pour cette couleur ({possibles.length - citees.length})</summary>
          {#if !citees.length}<p><small>Une même couleur peut correspondre à plusieurs règles : l'application ne sait pas laquelle s'applique à ce mot précis. Vérifie avec un enseignant.</small></p>{/if}
          {#each possibles.filter((r) => !citees.includes(r)) as r (r.id)}{@render detail(r)}{/each}
        </details>
      {/if}
    </div>
  </div>
{/snippet}

{#snippet detail(r: RegleTajwid)}
  <div class="extrait">
    <p><strong>{r.nom}</strong></p>
    <p>{r.desc}{r.tronque ? '… ' : ''}{#if r.tronque}<small>(texte coupé dans la source)</small>{/if}</p>
    {#if r.exemples.length}<p><small>Exemples :</small> {#each r.exemples as e}<button class="ex" onclick={() => voir(e.cle, e.page)}>{e.cle}</button>{/each}</p>{/if}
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

    {#if m.t !== 'e'}
      <div class="vocab">
        <h3>Mot</h3>
        {#if !vocab || !lemmes}<p><small>Chargement…</small></p>
        {:else if !entreeVocab}<p>Glose, lemme et sens : <span class="indispo">{NON_DISPO}</span>.</p>
        {:else}
          <p>Sens publié (anglais) : {#if entreeVocab[1]}<strong>{entreeVocab[1]}</strong>{:else}<span class="indispo">{NON_DISPO}</span>{/if}
            {#if entreeVocab[2]}<small> · {entreeVocab[2]}</small>{/if}
            {#if entreeVocab[3]}<button class="son" onclick={() => ecouter(entreeVocab![3]!)} aria-label="Écouter le mot">🔊</button>{/if}</p>
          {#if lemme}
            <p>Lemme : <span class="arabe">{sensLemme ? sensLemme[0].titre : lemme.m}</span> <small>({categorie(lemme.p)}{lemme.r ? ` · racine ${[...lemme.r].join(' ')}` : ''} · {lemme.n} fois dans le Coran)</small></p>
            {#if sensLemme}
              <ul class="sens">
                {#each sensLemme as b}{#each b.defs.slice(0, 3) as d}<li>{d} <small>({b.cat})</small></li>{/each}{/each}
              </ul>
              <p><small>Sens du dictionnaire (Wiktionnaire, CC BY-SA 4.0), ce n'est pas la traduction du Coran. <a href={`https://fr.wiktionary.org/wiki/${encodeURIComponent(sensLemme[0].titre)}`} target="_blank" rel="noopener">Voir la page</a></small></p>
            {:else}<p>Sens du dictionnaire : <span class="indispo">{NON_DISPO}</span></p>{/if}
            <label class="connais"><input type="checkbox" checked={etat.connait(lemme.k)} onchange={(e) => (e.currentTarget.checked ? etat.apprendre(lemme.k) : etat.oublier(lemme.k))} /> Je connais ce mot <small>(tous les mots de ce lemme prennent la couleur du mode Vocabulaire)</small></label>
          {:else}
            <p>Lemme et sens du dictionnaire : <span class="indispo">{NON_DISPO}</span> <small>(le corpus de Leeds ne donne pas de lemme pour ce mot)</small></p>
          {/if}
        {/if}
      </div>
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
      <p class="limite"><small>Règles : {reglesTajwid?.source.mention ?? NON_DISPO}. Fiabilité non vérifiée. Cela ne remplace pas un enseignant.</small></p>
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
  .ex { min-height: 36px; padding: .1rem .5rem; margin-right: .3rem; color: var(--accent); text-decoration: underline; background: none; border: 0; font: inherit; }
  summary { cursor: pointer; min-height: 36px; }
  .limite { margin-top: .8rem; }
  .vocab { border-bottom: 1px solid var(--bord); padding-bottom: .5rem; }
  .son { min-height: 36px; padding: 0 .5rem; margin-inline-start: .3rem; }
  .sens { margin: .2rem 0; padding-inline-start: 1.2rem; }
  .connais { display: flex; gap: .5rem; align-items: center; min-height: 44px; }
  .connais input { width: 1.4rem; height: 1.4rem; flex: none; }
  small { color: var(--discret); }
</style>
