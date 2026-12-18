<script lang="ts">
  import { chargerLivre, surlignerArabe, type Corpus } from '../lib/recherche';
  let { corpus, livre, numero, nomLivre, trouves }: { corpus: Corpus; livre: number; numero: number; nomLivre?: string; trouves: Set<string> } = $props();
  let texte = $state<string | null | undefined>(undefined);
  $effect(() => { const [c, l, n] = [corpus, livre, numero]; texte = undefined; chargerLivre(c, l).then((d) => { texte = d?.find((x) => x[0] === n)?.[1] ?? null; }); });
  const nom = $derived(corpus === 'bukhari' ? 'Sahih al-Bukhari' : 'Sahih Muslim');
</script>

<article class="hadith">
  <header><strong>{nom}, n° {numero}</strong> <small>{livre === 0 && corpus === 'bukhari' ? 'livre non précisé par la source' : `livre ${livre}`}{nomLivre ? ` : ${nomLivre} (titre en anglais, tel que publié par la source)` : ''}</small></header>
  {#if texte === undefined}<p>Chargement…</p>
  {:else if !texte || !texte.trim()}<p class="indispo">Texte arabe non disponible (entrée vide dans la source).</p>
  {:else}<p class="arabe texte" lang="ar" dir="rtl">{#each surlignerArabe(texte, trouves) as m}{#if m.ok}<mark>{m.texte}</mark>{:else}{m.texte}{/if}{/each}</p>{/if}
  <p class="indispo fr">Traduction française de ce hadith : non disponible.{corpus === 'bukhari' ? ' Le livre de Houdas se consulte à la page (recherche en français).' : ''}</p>
</article>

<style>
  .hadith { border: 1px solid var(--bord); border-radius: 10px; padding: .6rem .8rem; background: var(--carte); }
  header small { color: var(--discret); }
  .texte { font-size: 1.35rem; line-height: 2.1; margin: .5rem 0; }
  .fr { font-size: .85rem; margin: 0; }
  mark { background: color-mix(in srgb, var(--accent) 30%, transparent); color: inherit; border-radius: 3px; }
</style>
