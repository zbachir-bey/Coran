<script lang="ts">
  import { chargerPage, policePage, policeNomsSourates, type Page, type Mot } from '../lib/donnees';

  type Rang =
    | { type: 'texte'; n: number; mots: Mot[] }
    | { type: 'titre'; n: number; sourate: number }
    | { type: 'basmala'; n: number };

  let { page }: { page: number } = $props();
  let donnees = $state<Page | null | undefined>(undefined);
  let basmala = $state<Mot[] | null>(null);
  let policesOk = $state(false);

  // Début de sourate = ligne dont le premier mot est le mot 1 du verset 1.
  // Le mushaf place alors un bandeau (et la basmala, sauf sourates 1 et 9) sur les lignes qui précèdent.
  function rangs(p: Page): Rang[] {
    const r: Rang[] = p.lignes.map((l) => ({ type: 'texte', n: l.n, mots: l.mots }));
    for (const l of p.lignes) {
      const [s, a] = l.mots[0].v.split(':').map(Number);
      if (a !== 1 || l.mots[0].i !== 1) continue;
      const avecBasmala = s !== 1 && s !== 9;
      r.push({ type: 'titre', n: l.n - (avecBasmala ? 2 : 1), sourate: s });
      if (avecBasmala) r.push({ type: 'basmala', n: l.n - 1 });
    }
    return r.sort((a, b) => a.n - b.n);
  }

  $effect(() => {
    const courante = page;
    donnees = undefined; basmala = null; policesOk = false;
    (async () => {
      const d = await chargerPage(courante);
      if (courante !== page) return;
      if (!d) { donnees = null; return; }
      donnees = d;
      // La basmala est celle du verset 1:1, avec les glyphes de la page 1 du mushaf.
      if (rangs(d).some((x) => x.type === 'basmala')) {
        const p1 = await chargerPage(1);
        basmala = p1 ? p1.lignes.flatMap((l) => l.mots).filter((m) => m.v === '1:1' && m.t === 'm') : null;
        await policePage(1);
      }
      const necessaires = new Set(d.lignes.flatMap((l) => l.mots.map((m) => m.f)));
      const res = await Promise.all([...[...necessaires].map(policePage), policeNomsSourates()]);
      if (courante === page) policesOk = res.every(Boolean);
    })();
  });
</script>

{#if donnees === undefined}<p>Chargement…</p>
{:else if donnees === null}<p class="indispo">Page non disponible : fichier absent ou altéré (contrôle d'intégrité).</p>
{:else if !policesOk}<p>Chargement de la police de la page…</p>
{:else}
  <div class="page" dir="rtl" data-page={page}>
    {#each rangs(donnees) as r (r.type + r.n)}
      {#if r.type === 'texte'}
        <div class="ligne">
          {#each r.mots as m (m.v + ':' + m.i)}
            <span class="mot" style:font-family={`p${m.f}`} data-verset={m.v} data-pos={m.i} title={m.u}>{m.c}</span>
          {/each}
        </div>
      {:else if r.type === 'titre'}
        <div class="titre"><span class="nom">{`surah${String(r.sourate).padStart(3, '0')}`}</span></div>
      {:else}
        <div class="ligne centre basmala">
          {#if basmala}{#each basmala as m}<span class="mot" style:font-family="p1">{m.c}</span>{/each}{/if}
        </div>
      {/if}
    {/each}
  </div>
{/if}

<style>
  .page { container-type: inline-size; max-width: 34rem; margin: 0 auto; padding: 1.5cqw 2cqw;
          display: flex; flex-direction: column; justify-content: center;
          border: 1px solid var(--bord); border-radius: 6px; background: var(--page, var(--carte)); }
  .ligne { display: flex; justify-content: space-between; align-items: center; height: 1.9em; white-space: nowrap;
           font-size: 5.3cqw; line-height: 1; }
  .ligne.centre { justify-content: center; gap: .3em; }
  .titre { display: flex; justify-content: center; align-items: center; height: 1.9em; font-size: 5.3cqw; margin: .1em 0;
           border: 2px double var(--accent); border-radius: 6px; background: var(--fond-titre, transparent); }
  .nom { font-family: 'noms-sourates'; font-size: 1.1em; line-height: 1; }
  .mot { display: inline-block; }
</style>
