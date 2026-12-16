<script lang="ts">
  import { chargerPage, chargerHamidullah, chargerTafsirMokhtasar, policePage, type Page, type Mot } from '../lib/donnees';

  type Verset = { cle: string; mots: Mot[] };
  let { page }: { page: number } = $props();
  let donnees = $state<Page | null | undefined>(undefined);
  let policesOk = $state(false);
  let traduction = $state<Record<string, string> | null | undefined>(undefined);

  let tafsir = $state<Record<string, string> | null | undefined>(undefined);
  let ouvert = $state<Record<string, boolean | undefined>>({});
  const basculer = (cle: string) => {
    ouvert[cle] = !ouvert[cle];
    if (tafsir === undefined) chargerTafsirMokhtasar().then((d) => (tafsir = d));
  };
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
        <button class:actif={ouvert[v.cle]} aria-pressed={!!ouvert[v.cle]} onclick={() => basculer(v.cle)}>Tafsir</button>
      </div>
      {#if ouvert[v.cle]}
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
</style>
