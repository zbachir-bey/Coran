<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { chargerPage, chargerPageV4, policePage, policePageV4, policeNomsSourates, chargerTajwid, chargerTajwidMots, lireBalises, type Page, type PageV4, type Mot, type Tajwid, type TajwidMots } from '../lib/donnees';
  import { chargerLemmes, chargerVocabPage, type Lemme, type MotVocab } from '../lib/vocabulaire';
  import type { Selection } from '../lib/selection';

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
  const modeVocab = $derived(etat.mode === 'vocabulaire');
  let lemmes = $state<Lemme[] | null>(null);
  let vocab = $state<Record<string, MotVocab> | null>(null);
  $effect(() => {
    if (!modeVocab) return;
    const courante = page;
    chargerLemmes().then((d) => (lemmes = d));
    vocab = null;
    chargerVocabPage(courante).then((d) => { if (courante === page) vocab = d; });
  });
  /** Couleur d'un mot : seulement s'il fait partie d'un lemme appris (les autres mots restent normaux). */
  function couleurMot(m: Mot): string | null {
    if (!modeVocab || !lemmes || !vocab) return null;
    const v = vocab[`${m.v}:${m.i}`];
    return v && v[0] >= 0 && lemmes[v[0]] && etat.connait(lemmes[v[0]].k) ? etat.couleurAppris : null;
  }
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

  const palette = $derived(modeTajwid && donnees && tajwid ? tajwid.variantes[(donnees as PageV4).pv] : null);

  // Clic sur un mot : on cherche la partie colorée touchée (boîte englobante de chaque couche de couleur de la police).
  // C'est une approximation : si aucune partie n'est trouvée, on liste toutes les couleurs du mot.
  function toucher(e: MouseEvent | KeyboardEvent, m: Mot) {
    const el = e.currentTarget as HTMLElement;
    let touchee: number | null = null, couleurs: number[] = [];
    if (modeTajwid && donnees && tajwid) {
      const d = donnees as PageV4;
      const g = d.g[[...m.c].map((c) => c.codePointAt(0)!.toString(16)).join('-')];
      if (g) {
        couleurs = [...new Set(g.l.map((c) => c[0]))].sort((a, b) => a - b);
        if (e instanceof MouseEvent && e.detail > 0) {
          const r = el.getBoundingClientRect();
          const fs = parseFloat(getComputedStyle(el).fontSize), k = fs / tajwid.unitesParEm;
          const x = (e.clientX - r.left) / k;
          // ligne de base : la ligne fait 1 em de haut, le contenu (ascent + descent) y est centré
          const base = (fs - (d.asc - d.desc) * k) / 2 + d.asc * k;
          const y = (base - (e.clientY - r.top)) / k;
          const marge = 40;
          let meilleure: { n: number; aire: number } | null = null;
          for (const [n, x0, y0, x1, y1] of g.l) {
            if (x < x0 - marge || x > x1 + marge || y < y0 - marge || y > y1 + marge) continue;
            const aire = (x1 - x0) * (y1 - y0);
            if (!meilleure || aire < meilleure.aire) meilleure = { n, aire };
          }
          touchee = meilleure?.n ?? null;
        }
      }
    }
    onselection({ type: 'mot', mot: m, touchee, couleurs, variante: palette ? (donnees as PageV4).pv : null,
      balises: modeTajwid ? lireBalises(balisesPage?.m[`${m.v}:${m.i}`]) : [],
      liees: modeTajwid ? (balisesPage?.l[`${m.v}:${m.i}`] ?? []) : [] });
  }
</script>

{#if donnees === undefined}<p>Chargement…</p>
{:else if donnees === null}<p class="indispo">Page non disponible : fichier absent ou altéré (contrôle d'intégrité).</p>
{:else if !policesOk}<p>Chargement de la police de la page…</p>
{:else}
  <div class="page" dir="rtl" data-page={page} data-mode={etat.mode}>
    {#each rangs(donnees) as r (r.type + r.n)}
      {#if r.type === 'texte'}
        <div class="ligne">
          {#each r.mots as m (m.v + ':' + m.i)}
            <span class="mot" role="button" tabindex="0" style:font-family={`${prefixe}${m.f}`}
                  style:font-palette={modeTajwid ? `--t${m.f}-${etat.theme}` : null} style:color={couleurMot(m)}
                  data-verset={m.v} data-pos={m.i}
                  onclick={(e) => toucher(e, m)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toucher(e, m); } }}>{m.c}</span>
          {/each}
        </div>
      {:else if r.type === 'titre'}
        <button class="titre" onclick={() => onselection({ type: 'sourate', sourate: r.sourate })} aria-label={`Sourate ${r.sourate}`}><span class="nom">{`surah${String(r.sourate).padStart(3, '0')}`}</span></button>
      {:else}
        <div class="ligne centre basmala">
          {#if basmala}{#each basmala as m}<span class="mot" style:font-family={`${prefixe}1`} style:font-palette={modeTajwid ? `--t1-${etat.theme}` : null}>{m.c}</span>{/each}{/if}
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
  .titre { display: flex; justify-content: center; align-items: center; height: 1.9em; font-size: 5.3cqw; margin: .1em 0; padding: 0; width: 100%;
           border: 2px double var(--accent); border-radius: 6px; background: var(--fond-titre, transparent); color: inherit; }
  .nom { font-family: 'noms-sourates'; font-size: 1.1em; line-height: 1; }
  .mot { display: inline-block; cursor: pointer; scroll-margin-top: 1rem; -webkit-tap-highlight-color: transparent; }
  .mot:focus-visible { outline: 2px solid var(--accent); }
</style>
