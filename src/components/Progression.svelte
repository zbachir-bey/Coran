<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { chargerLemmes, chargerVocabPage, type Lemme, type MotVocab } from '../lib/vocabulaire';

  let { page }: { page: number } = $props();
  let lemmes = $state<Lemme[] | null | undefined>(undefined);
  let vocab = $state<Record<string, MotVocab> | null | undefined>(undefined);
  $effect(() => { chargerLemmes().then((d) => (lemmes = d)); });
  $effect(() => { const p = page; vocab = undefined; chargerVocabPage(p).then((d) => { if (p === page) vocab = d; }); });

  // Part des mots du Coran (identifiés par le corpus de Leeds) dont le lemme est appris, et même calcul pour la page affichée.
  const total = $derived(lemmes ? lemmes.reduce((s, l) => s + l.n, 0) : 0);
  const connus = $derived(lemmes ? lemmes.reduce((s, l) => s + (etat.connait(l.k) ? l.n : 0), 0) : 0);
  const pagePct = $derived.by(() => {
    if (!lemmes || !vocab) return null;
    const mots = Object.values(vocab).filter((v) => v[0] >= 0);
    return mots.length ? Math.round((100 * mots.filter((v) => etat.connait(lemmes![v[0]].k)).length) / mots.length) : null;
  });
  const pct = (a: number, b: number) => (b ? (100 * a) / b : 0);
</script>

<div class="prog" role="status">
  {#if lemmes === undefined}<span>Chargement du vocabulaire…</span>
  {:else if lemmes === null}<span class="indispo">Vocabulaire : non disponible.</span>
  {:else}
    <span>{Object.keys(etat.appris).length} mot(s) appris · {pct(connus, total).toFixed(1)} % du Coran · cette page : {pagePct === null ? 'non disponible' : pagePct + ' %'}</span>
    <progress max="100" value={pct(connus, total)}></progress>
    <small>Les mots appris sont en couleur. Touche un mot pour cocher « Je connais ce mot ».</small>
  {/if}
</div>

<style>
  .prog { display: grid; gap: .2rem; padding: .4rem .6rem; border-bottom: 1px solid var(--bord); font-size: .9rem; }
  progress { width: 100%; height: .6rem; accent-color: var(--accent); }
  small { color: var(--discret); }
</style>
