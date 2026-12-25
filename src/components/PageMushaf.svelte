<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { chargerPage, chargerPageV4, policePage, policePageV4, policeNomsSourates, chargerTajwid, chargerTajwidMots, type Page, type PageV4, type Mot, type Tajwid, type TajwidMots, diagnostic } from '../lib/donnees';
  import { motsAppris } from '../lib/motsAppris.svelte';
  import type { Selection } from '../lib/selection';
  import { selectionMot, doubleToucherVerset } from '../lib/toucher';
  import { memo } from '../lib/memorisation.svelte';

  type Rang =
    | { type: 'texte'; n: number; mots: Mot[] }
    | { type: 'titre'; n: number; sourate: number }
    | { type: 'basmala'; n: number };

  let { page, onselection }: { page: number; onselection: (s: Selection) => void } = $props();
  let donnees = $state<Page | PageV4 | null | undefined>(undefined);
  let tajwid = $state<Tajwid | null>(null);
  let balisesPage = $state<TajwidMots | null>(null);
  let basmala = $state<Mot[] | null>(null);
  let policesOk = $state(false);
  // Mots appris en couleur en modes Lecture et Vocabulaire ; en mode Tajwid, la couleur du tajwid garde la priorité.
  $effect(() => { motsAppris.demander(page); });
  const couleurMot = (m: Mot) => motsAppris.couleur(m);
  const modeTajwid = $derived(etat.mode === 'tajwid');
  const prefixe = $derived(modeTajwid ? 't' : 'p');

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
    const courante = page, tj = modeTajwid;
    donnees = undefined; basmala = null; policesOk = false;
    (async () => {
      const charger = tj ? chargerPageV4 : chargerPage;
      const police = tj ? policePageV4 : policePage;
      const d = await charger(courante);
      if (courante !== page || tj !== modeTajwid) return;
      if (!d) { donnees = null; return; }
      if (tj) {
        tajwid = tajwid ?? (await chargerTajwid());
        const b = await chargerTajwidMots(courante);
        if (courante !== page || tj !== modeTajwid) return;
        balisesPage = b;
      }
      donnees = d;
      // La basmala est celle du verset 1:1, avec les glyphes de la page 1 du mushaf.
      if (rangs(d).some((x) => x.type === 'basmala')) {
        const p1 = await charger(1);
        basmala = p1 ? p1.lignes.flatMap((l) => l.mots).filter((m) => m.v === '1:1' && m.t === 'm') : null;
        await police(1);
      }
      const necessaires = new Set(d.lignes.flatMap((l) => l.mots.map((m) => m.f)));
      const res = await Promise.all([...[...necessaires].map(police), policeNomsSourates()]);
      if (courante === page && tj === modeTajwid) policesOk = res.every(Boolean) && (!tj || !!tajwid);
    })();
  });

  // Clic sur un mot : voir lib/toucher.ts (partagé avec la vue « arabe + français »)
  function toucher(e: MouseEvent | KeyboardEvent, m: Mot) {
    if (doubleToucherVerset(e, m)) return; onselection(selectionMot(e, m, { modeTajwid, donnees, tajwid, balisesPage }));
  }
</script>

{#if donnees === undefined}<p>Chargement…</p>
{:else if donnees === null}<p class="indispo">Page non disponible : fichier absent ou altéré (contrôle d'intégrité). <small>{diagnostic()}</small></p>
{:else if !policesOk}<p>Chargement de la police de la page…</p>
{:else}
  <div class="page" dir="rtl" data-page={page} data-mode={etat.mode}>
    {#each rangs(donnees) as r (r.type + r.n)}
      {#if r.type === 'texte'}
        <div class="ligne">
          {#each r.mots as m (m.v + ':' + m.i)}
            {@const etatMemo = m.t === 'm' ? memo.etat(m.v, m.i) : 'montre'}
            <span class="mot" class:verset-connu={m.t === 'e' && etat.connaitVerset(m.v)} class:masque={etatMemo === 'masque'} class:faute={etatMemo === 'faute'} data-indice={etatMemo === 'masque' ? memo.lettre(m.v, m.i) : null}
                  title={etatMemo === 'faute' ? memo.fautes[`${m.v}:${m.i}`] : null}
                  role="button" tabindex={etatMemo === 'masque' ? -1 : 0} style:font-family={`${prefixe}${m.f}`}
                  style:font-palette={modeTajwid ? `--t${m.f}-${etat.themeEffectif}` : null} style:color={couleurMot(m)}
                  data-verset={m.v} data-pos={m.i}
                  onclick={(e) => { if (etatMemo !== 'masque') toucher(e, m); }} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toucher(e, m); } }}>{m.c}</span>
          {/each}
        </div>
      {:else if r.type === 'titre'}
        <button class="titre" onclick={() => onselection({ type: 'sourate', sourate: r.sourate })} aria-label={`Sourate ${r.sourate}`}><span class="nom">{`surah${String(r.sourate).padStart(3, '0')}`}</span></button>
      {:else}
        <div class="ligne centre basmala">
          {#if basmala}{#each basmala as m}<span class="mot" style:font-family={`${prefixe}1`} style:font-palette={modeTajwid ? `--t1-${etat.themeEffectif}` : null}>{m.c}</span>{/each}{/if}
        </div>
      {/if}
    {/each}
  </div>
{/if}

<style>
  .page { container-type: inline-size; max-width: calc(34rem * var(--echelle, 1)); margin: 0 auto; padding: 1.5cqw 2cqw;
          display: flex; flex-direction: column; justify-content: center;
          background: transparent; }
  .ligne { display: flex; justify-content: space-between; align-items: center; height: 1.9em; white-space: nowrap;
           font-size: 5.3cqw; line-height: 1; }
  .ligne.centre { justify-content: center; gap: .3em; }
  /* Fatiha et début d'Al-Baqarah : très peu de mots par ligne. Plutôt que d'étirer les espaces, on agrandit un peu le texte et on centre les lignes. */
  .page[data-page='1'] .ligne:not(.basmala), .page[data-page='2'] .ligne:not(.basmala) { font-size: 6.3cqw; justify-content: center; gap: .18em; }
  .titre { display: flex; justify-content: center; align-items: center; height: 1.9em; font-size: 5.3cqw; margin: .1em 0; padding: 0; width: 100%;
           border: 2px double var(--accent); border-radius: 6px; background: var(--fond-titre, transparent); color: inherit; }
  .nom { font-family: 'noms-sourates'; font-size: 1.1em; line-height: 1; }
  .mot { display: inline-block; cursor: pointer; scroll-margin-top: 1rem; -webkit-tap-highlight-color: transparent; }
  .mot.verset-connu { background: color-mix(in srgb, var(--accent) 28%, transparent); border-radius: 50%; touch-action: manipulation; }
  .mot:focus-visible { outline: 2px solid var(--accent); }
  /* Mode mémorisation : le mot est recouvert (valable aussi pour les polices à couleurs du tajwid) ; l'indice est la première lettre du texte du mushaf. */
  .mot.masque { position: relative; color: transparent; pointer-events: none; }
  .mot.masque::after { content: attr(data-indice); position: absolute; inset: 8% -2px 8% -2px; display: flex; align-items: center; justify-content: center;
                       background: var(--fond); border-bottom: 2px dotted var(--discret); color: var(--discret); font-family: system-ui, 'Noto Naskh Arabic', serif; font-size: .8em; }
  .mot.faute { outline: 2px solid var(--alerte); outline-offset: 1px; border-radius: 4px; background: color-mix(in srgb, var(--alerte) 18%, transparent); }
</style>
