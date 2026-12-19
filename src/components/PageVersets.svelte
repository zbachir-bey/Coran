<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { chargerPage, chargerPageV4, chargerHamidullah, chargerTafsirMokhtasar, chargerTajwid, chargerTajwidMots, policePage, policePageV4, type Page, type PageV4, type Mot, type Tajwid, type TajwidMots, diagnostic } from '../lib/donnees';
  import type { Selection } from '../lib/selection';
  import { selectionMot } from '../lib/toucher';
  import { motsAppris } from '../lib/motsAppris.svelte';
  import { ecoute } from '../lib/ecoute.svelte';

  type Verset = { cle: string; mots: Mot[] };
  let { page, onselection }: { page: number; onselection: (s: Selection) => void } = $props();
  let donnees = $state<Page | PageV4 | null | undefined>(undefined);
  let tajwid = $state<Tajwid | null>(null);
  let balisesPage = $state<TajwidMots | null>(null);
  const modeTajwid = $derived(etat.mode === 'tajwid');
  // En mode Tajwid : mêmes polices couleur (V4) et mêmes données que le mushaf ; sinon polices V2 sans couleur.
  const prefixe = $derived(modeTajwid ? 't' : 'p');
  let policesOk = $state(false);
  // Mots appris en couleur (Lecture et Vocabulaire) ; en mode Tajwid, la couleur du tajwid garde la priorité.
  $effect(() => { motsAppris.demander(page); });
  let traduction = $state<Record<string, string> | null | undefined>(undefined);

  let tafsir = $state<Record<string, string> | null | undefined>(undefined);
  let ouvert = $state<Record<string, boolean | undefined>>({});
  const basculer = (cle: string) => {
    ouvert[cle] = !ouvert[cle];
    if (tafsir === undefined) chargerTafsirMokhtasar().then((d) => (tafsir = d));
  };
  $effect(() => { chargerHamidullah().then((t) => (traduction = t)); });
  $effect(() => {
    const courante = page, tj = modeTajwid;
    donnees = undefined; policesOk = false;
    (async () => {
      const d = await (tj ? chargerPageV4 : chargerPage)(courante);
      if (courante !== page || tj !== modeTajwid) return;
      if (!d) { donnees = null; return; }
      if (tj) {
        tajwid = tajwid ?? (await chargerTajwid());
        const b = await chargerTajwidMots(courante);
        if (courante !== page || tj !== modeTajwid) return;
        balisesPage = b;
      }
      donnees = d;
      const res = await Promise.all([...new Set(d.lignes.flatMap((l) => l.mots.map((m) => m.f)))].map(tj ? policePageV4 : policePage));
      if (courante === page && tj === modeTajwid) policesOk = res.every(Boolean) && (!tj || !!tajwid);
    })();
  });
  const toucher = (e: MouseEvent | KeyboardEvent, m: Mot) => onselection(selectionMot(e, m, { modeTajwid, donnees, tajwid, balisesPage }));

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
{:else if donnees === null}<p class="indispo">Page non disponible : fichier absent ou altéré (contrôle d'intégrité). <small>{diagnostic()}</small></p>
{:else if !policesOk}<p>Chargement de la police de la page…</p>
{:else}
  {#each versets(donnees) as v (v.cle)}
    <article>
      <small>{v.cle}</small>
      <p class="arabe" dir="rtl" lang="ar">
        {#each v.mots as m (m.i)}<span class="mot" role="button" tabindex="0" style:font-family={`${prefixe}${m.f}`} style:font-palette={modeTajwid ? `--t${m.f}-${etat.themeEffectif}` : null} style:color={motsAppris.couleur(m)}
          data-verset={m.v} data-pos={m.i} title={m.u}
          onclick={(e) => toucher(e, m)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toucher(e, m); } }}>{m.c}</span>{' '}{/each}
      </p>
      {#if traduction === undefined}<p class="indispo">…</p>
      {:else if traduction && traduction[v.cle]}<p lang="fr">{traduction[v.cle]}</p>
      {:else}<p class="indispo">Traduction non disponible</p>{/if}
      <div class="boutons">
        <button onclick={() => ecoute.jouerSeul(v.cle)} aria-pressed={ecoute.joueSeul(v.cle)} aria-label={ecoute.joueSeul(v.cle) ? `Arrêter le verset ${v.cle}` : `Écouter le verset ${v.cle} seulement`}>{ecoute.joueSeul(v.cle) ? '■' : '▶'}</button>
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
  .mot { cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .mot:focus-visible { outline: 2px solid var(--accent); }
  .boutons { display: flex; gap: .4rem; margin: .3rem 0; }
  .panneau { background: var(--carte); border: 1px solid var(--bord); border-radius: 8px; padding: .5rem .7rem; margin: .3rem 0; }
  .tafsir { white-space: pre-line; }
  .mention { font-size: .8rem; }
</style>
