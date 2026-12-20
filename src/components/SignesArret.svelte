<script lang="ts">
  import { route } from '../lib/route.svelte';
  import { chargerSignesPause, chargerIndexVersets, type SignesPause, type IndexVersets } from '../lib/donnees';

  // Les six signes d'arrêt du mushaf. Rien n'est écrit ici : noms et descriptions viennent de Tanzil
  // (d'après le Glossaire du Complexe du Roi Fahd), en anglais comme dans la source. Version française : « non disponible ».
  let pause = $state<SignesPause | null | undefined>(undefined);
  let index = $state<IndexVersets | null>(null);
  $effect(() => { chargerSignesPause().then((d) => (pause = d)); chargerIndexVersets().then((d) => (index = d)); });
  const glyphe = (u: string) => String.fromCodePoint(parseInt(u.slice(2), 16));
  const affiche = (c: string) => (/\p{Mn}/u.test(c) ? '\u25cc' + c : c);
  const voir = (cle: string) => {
    const k = index?.cles.indexOf(cle) ?? -1;
    if (k >= 0) route.aller(`/page/${index!.page[k]}`);
  };
</script>

{#if pause === undefined}<p>Chargement…</p>
{:else if !pause}<p class="indispo">Signes d'arrêt : non disponible.</p>
{:else}
  <p><small>Description en anglais, recopiée telle quelle de {pause.source.nom} (d'après le Glossaire du Complexe du Roi Fahd). Version française : <span class="indispo">non disponible</span>.</small></p>
  {#each pause.signes as s (s.code)}
    <article>
      <span class="arabe glyphe" lang="ar">{affiche(glyphe(s.code))}</span>
      <div>
        <p><strong lang="ar" class="marque">{s.marque}</strong> · <strong>{s.titre}</strong> <small>({s.code})</small></p>
        {#if s.desc}<p lang="en">{s.desc}</p>{:else}<p><span class="indispo">non disponible</span></p>{/if}
        <button class="lien" onclick={() => voir(s.exemple)}>Voir un exemple : {s.exemple}</button>
      </div>
    </article>
  {/each}
{/if}

<style>
  article { display: flex; gap: .8rem; align-items: flex-start; padding: .6rem .8rem; margin: .5rem 0; border: 1px solid var(--bord); border-radius: var(--r-moyen); background: var(--carte); }
  article p { margin: .15rem 0; }
  .glyphe { flex: none; font-size: 2.8rem; width: 3rem; text-align: center; line-height: 1.3; }
  .marque { font-size: 1.2rem; }
  .lien { min-height: 36px; padding: 0; background: none; border: 0; font: inherit; color: var(--accent); text-decoration: underline; }
  small { color: var(--discret); }
</style>
