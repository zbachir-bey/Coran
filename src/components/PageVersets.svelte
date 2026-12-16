<script lang="ts">
  import { chargerPage, chargerHamidullah, chargerNoor, chargerTafsirMokhtasar, policePage, type Page, type Mot, type VersetNoor } from '../lib/donnees';

  type Verset = { cle: string; mots: Mot[] };
  let { page }: { page: number } = $props();
  let donnees = $state<Page | null | undefined>(undefined);
  let policesOk = $state(false);
  let traduction = $state<Record<string, string> | null | undefined>(undefined);

  let noor = $state<Record<string, VersetNoor> | null | undefined>(undefined);
  let tafsir = $state<Record<string, string> | null | undefined>(undefined);
  let ouvert = $state<Record<string, 'noor' | 'tafsir' | undefined>>({});
  let note = $state<Record<string, string | undefined>>({}); // note [n] affichée, par verset
  const basculer = (cle: string, quoi: 'noor' | 'tafsir') => {
    ouvert[cle] = ouvert[cle] === quoi ? undefined : quoi;
    if (quoi === 'noor' && noor === undefined) chargerNoor().then((d) => (noor = d));
    if (quoi === 'tafsir' && tafsir === undefined) chargerTafsirMokhtasar().then((d) => (tafsir = d));
  };
  // Texte de Noor coupé aux marqueurs [n] (le texte lui-même n'est pas modifié)
  const morceaux = (t: string) => t.split(/(\[\d+\])/).filter((x) => x !== '');
  $effect(() => { chargerHamidullah().then((t) => (traduction = t)); });
  $effect(() => {
    const courante = page;
    donnees = undefined; policesOk = false;
    (async () => {
      const d = await chargerPage(courante);
      if (courante !== page) return;
      donnees = d;
      if (d) {
        const res = await Promise.all([...new Set(d.lignes.flatMap((l) => l.mots.map((m) => m.f)))].map(policePage));
        if (courante === page) policesOk = res.every(Boolean);
      }
    })();
  });

  // Versets dans l'ordre du mushaf, mots dans l'ordre de lecture
  function versets(p: Page): Verset[] {
    const par = new Map<string, Mot[]>();
    for (const l of p.lignes) for (const m of l.mots) {
      if (!par.has(m.v)) par.set(m.v, []);
      par.get(m.v)!.push(m);
    }
    return p.versets.map((v) => ({ cle: v.cle, mots: (par.get(v.cle) ?? []).sort((a, b) => a.i - b.i) }));
  }
</script>

{#if donnees === undefined}<p>Chargement…</p>
{:else if donnees === null}<p class="indispo">Page non disponible : fichier absent ou altéré (contrôle d'intégrité).</p>
{:else if !policesOk}<p>Chargement de la police de la page…</p>
{:else}
  {#each versets(donnees) as v (v.cle)}
    <article>
      <small>{v.cle}</small>
      <p class="arabe" dir="rtl" lang="ar">
        {#each v.mots as m (m.i)}<span style:font-family={`p${m.f}`} title={m.u}>{m.c}</span>{' '}{/each}
      </p>
      {#if traduction === undefined}<p class="indispo">…</p>
      {:else if traduction && traduction[v.cle]}<p lang="fr">{traduction[v.cle]}</p>
      {:else}<p class="indispo">Traduction non disponible</p>{/if}
      <div class="boutons">
        <button class:actif={ouvert[v.cle] === 'noor'} aria-pressed={ouvert[v.cle] === 'noor'} onclick={() => basculer(v.cle, 'noor')}>Notes (Noor)</button>
        <button class:actif={ouvert[v.cle] === 'tafsir'} aria-pressed={ouvert[v.cle] === 'tafsir'} onclick={() => basculer(v.cle, 'tafsir')}>Tafsir</button>
      </div>
      {#if ouvert[v.cle] === 'noor'}
        <div class="panneau">
          {#if noor === undefined}<p>Chargement…</p>
          {:else if !noor || !noor[v.cle]}<p class="indispo">Traduction Noor : non disponible</p>
          {:else}
            {@const e = noor[v.cle]}
            <p lang="fr">{#each morceaux(e.t) as m}{#if /^\[\d+\]$/.test(m) && e.n?.some((x) => `[${x.k}]` === m)}<button class="marque" aria-label={`Note ${m.slice(1, -1)}`} aria-expanded={note[v.cle] === m.slice(1, -1)} onclick={() => (note[v.cle] = note[v.cle] === m.slice(1, -1) ? undefined : m.slice(1, -1))}>{m.slice(1, -1)}</button>{:else}{m}{/if}{/each}</p>
            {#if note[v.cle]}<p class="note" lang="fr"><strong>[{note[v.cle]}]</strong> {e.n?.find((x) => x.k === note[v.cle])?.t}</p>{/if}
            {#if !e.n}<p><small>Ce verset n'a pas de note dans cette traduction.</small></p>{/if}
            <p class="mention">Traduction du Centre international Nûr (Noor International), V1.0.0, via QuranEnc.com.</p>
          {/if}
        </div>
      {:else if ouvert[v.cle] === 'tafsir'}
        <div class="panneau">
          {#if tafsir === undefined}<p>Chargement…</p>
          {:else if !tafsir || !tafsir[v.cle]}<p class="indispo">Tafsir : non disponible</p>
          {:else}
            <p lang="fr" class="tafsir">{tafsir[v.cle]}</p>
            <p class="mention">Résumé de l'Exégèse du noble Coran, Centre d'Exégèse pour les Études Coraniques (Riyad), V1.0.0, via QuranEnc.com. Résumé : ne remplace ni un tafsir détaillé ni un enseignant.</p>
          {/if}
        </div>
      {/if}
    </article>
  {/each}
  <p class="mention">
    {#if traduction}Traduction du sens des versets : Muhammad Hamidullah, révision du Complexe du Roi Fahd.
    {:else}Traduction du sens des versets : non disponible (source non encore importée).{/if}
  </p>
{/if}

<style>
  article { border-bottom: 1px solid var(--bord); padding: .6rem 0; }
  .arabe { font-size: 1.9rem; line-height: 2.4; margin: .2rem 0; }
  small, .mention { color: var(--discret); }
  .boutons { display: flex; gap: .4rem; margin: .3rem 0; }
  .panneau { background: var(--carte); border: 1px solid var(--bord); border-radius: 8px; padding: .5rem .7rem; margin: .3rem 0; }
  .tafsir { white-space: pre-line; }
  .mention { font-size: .8rem; }
  .marque { min-height: 28px; min-width: 28px; padding: 0 .3rem; margin: 0 .1rem; font-size: .75rem; vertical-align: super;
            border-radius: 50%; color: var(--accent); border: 1px solid var(--accent); background: none; line-height: 1; }
  .marque[aria-expanded='true'] { background: var(--accent); color: var(--carte); }
</style>
