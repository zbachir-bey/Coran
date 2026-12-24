<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { chargerPage, chargerPageV4, chargerHamidullah, chargerTafsirMokhtasar, chargerTajwid, chargerTajwidMots, chargerIndexVersets, policePage, policePageV4, policeNomsSourates, type Page, type PageV4, type Mot, type Tajwid, type TajwidMots, diagnostic } from '../lib/donnees';
  import type { Selection } from '../lib/selection';
  import { selectionMot, doubleToucherVerset } from '../lib/toucher';
  import { motsAppris } from '../lib/motsAppris.svelte';
  import { ecoute } from '../lib/ecoute.svelte';
  import { barres } from '../lib/barres.svelte';
  import { tick } from 'svelte';
  import { route } from '../lib/route.svelte';
  import { chargerJson } from '../lib/donnees';

  type Verset = { cle: string; mots: Mot[] };
  let { page, onselection }: { page: number; onselection: (s: Selection) => void } = $props();
  let donnees = $state<Page | PageV4 | null | undefined>(undefined);
  /** Pages suivantes de la sourate ouverte (une sourate qui déborde de la page : ses versets restants s'affichent à la suite). */
  let suite = $state<(Page | PageV4)[]>([]);
  let tajwid = $state<Tajwid | null>(null);
  let balisesPage = $state<TajwidMots | null>(null);
  const modeTajwid = $derived(etat.mode === 'tajwid');
  // En mode Tajwid : mêmes polices couleur (V4) et mêmes données que le mushaf ; sinon polices V2 sans couleur.
  const prefixe = $derived(modeTajwid ? 't' : 'p');
  let policesOk = $state(false);
  // Mots appris en couleur (Lecture et Vocabulaire) ; en mode Tajwid, la couleur du tajwid garde la priorité.
  $effect(() => { motsAppris.demander(page); });
  let traduction = $state<Record<string, string> | null | undefined>(undefined);

  // Une page du mushaf peut commencer par la fin de la sourate précédente : un titre marque le début de chaque sourate.
  type Sourate = { id: number; nom: string; arabe: string; basmala: boolean };
  let sourates = $state<Record<number, Sourate>>({});
  $effect(() => { chargerJson<Sourate[]>('sourates.json').then((d) => { if (d) sourates = Object.fromEntries(d.map((x) => [x.id, x])); }); });
  // La basmala du début de chaque sourate (sauf Al-Fatiha, où c'est le verset 1, et At-Tawbah) : celle du verset 1:1, avec les glyphes de la page 1 du mushaf,
  // comme dans la page du mushaf. Elle n'est pas comptée comme verset et n'a pas de traduction.
  let basmala = $state<Mot[] | null>(null);
  // Ouvert depuis une sourate (ou un résultat de recherche) : le verset visé est placé en haut, au lieu du haut de la page.
  // Sur iPhone, le contenu au-dessus peut encore changer de hauteur juste après l'affichage (polices, traductions) : on remet le verset en haut
  // pendant 1,5 s, sauf si la personne a commencé à faire défiler elle-même.
  $effect(() => {
    if (!donnees || !policesOk || traduction === undefined) return;
    const cle = barres.cible; if (!cle) return;
    barres.cible = null;
    let fini = false;
    const stop = () => { fini = true; };
    const aller = () => document.querySelector(`article[data-cle="${cle}"]`)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    for (const ev of ['touchstart', 'wheel', 'keydown', 'mousedown'] as const) addEventListener(ev, stop, { once: true, passive: true });
    const t0 = performance.now();
    const boucle = () => { if (fini || performance.now() - t0 > 1500) return; aller(); requestAnimationFrame(boucle); };
    tick().then(boucle);
  });

  // Fin de la sourate ouverte depuis la liste : un bouton mène à la suivante (début de la sourate suivante, d'après l'index du Coran).
  let indexVersets = $state<{ cles: string[]; page: number[] } | null>(null);
  $effect(() => { chargerIndexVersets().then((d) => (indexVersets = d)); });
  const suivante = $derived.by(() => {
    const so = barres.sourate;
    if (so === null || !indexVersets || !donnees || so >= 114) return null;
    const n = indexVersets.cles.indexOf(`${so + 1}:1`);
    const dernier = n > 0 ? indexVersets.cles[n - 1] : null;
    const affiches = versets(donnees, suite);
    if (!dernier || affiches[affiches.length - 1]?.cle !== dernier) return null;
    return { id: so + 1, cle: `${so + 1}:1`, page: indexVersets.page[n] };
  });
  const allerSuivante = () => {
    if (!suivante) return;
    barres.cible = suivante.cle;
    barres.sourate = suivante.id;
    route.aller(`/page/${suivante.page}`);
  };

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
      // Sourate ouverte depuis la liste, sur sa première page : on charge aussi les pages suivantes qui en contiennent des versets.
      const so = barres.sourate;
      const sup: (Page | PageV4)[] = [];
      if (so !== null && d.versets.some((v) => v.cle === `${so}:1`)) {
        const idx = await chargerIndexVersets();
        const pages = idx ? [...new Set(idx.cles.map((k, n) => (k.startsWith(`${so}:`) ? idx.page[n] : 0)).filter((x) => x > courante))].sort((a, b) => a - b) : [];
        for (const q of pages) { const e = await (tj ? chargerPageV4 : chargerPage)(q); if (e) sup.push(e); }
      }
      if (courante !== page || tj !== modeTajwid) return;
      suite = sup;
      donnees = d;
      // Début de sourate sur cette page : titre (police des noms de sourates) et basmala.
      const liste = await chargerJson<Sourate[]>('sourates.json');
      const debuts = d.versets.map((v) => v.cle).filter((k) => k.endsWith(':1')).map((k) => Number(k.split(':')[0]));
      basmala = null;
      let police = [policeNomsSourates()];
      if (debuts.length) {
        police.push(tj ? policePageV4(1) : policePage(1));
        if (debuts.some((id) => liste?.find((x) => x.id === id)?.basmala)) {
          const p1 = await (tj ? chargerPageV4 : chargerPage)(1);
          basmala = p1 ? p1.lignes.flatMap((l) => l.mots).filter((m) => m.v === '1:1' && m.t === 'm') : null;
        }
      }
      const res = await Promise.all([...[...new Set([d, ...sup].flatMap((x) => x.lignes).flatMap((l) => l.mots.map((m) => m.f)))].map(tj ? policePageV4 : policePage), ...police]);
      if (courante === page && tj === modeTajwid) policesOk = res.every(Boolean) && (!tj || !!tajwid);
    })();
  });
  const toucher = (e: MouseEvent | KeyboardEvent, m: Mot) => { if (doubleToucherVerset(e, m)) return; onselection(selectionMot(e, m, { modeTajwid, donnees, tajwid, balisesPage })); };

  // Versets dans l'ordre du mushaf, mots dans l'ordre de lecture
  function versets(p0: Page | PageV4, sup: (Page | PageV4)[]): Verset[] {
    const par = new Map<string, Mot[]>();
    const p = { lignes: [p0, ...sup].flatMap((x) => x.lignes), versets: [p0, ...sup].flatMap((x) => x.versets) };
    for (const l of p.lignes) for (const m of l.mots) {
      if (!par.has(m.v)) par.set(m.v, []);
      par.get(m.v)!.push(m);
    }
    // Sourate choisie : seuls ses versets sont affichés (si la page n'en contient aucun, on garde la page entière).
    const so = barres.sourate;
    const gardes = so !== null && p.versets.some((v) => v.cle.startsWith(`${so}:`)) ? p.versets.filter((v) => v.cle.startsWith(`${so}:`)) : p.versets;
    return gardes.map((v) => ({ cle: v.cle, mots: (par.get(v.cle) ?? []).sort((a, b) => a.i - b.i) }));
  }
</script>

{#if donnees === undefined}<p>Chargement…</p>
{:else if donnees === null}<p class="indispo">Page non disponible : fichier absent ou altéré (contrôle d'intégrité). <small>{diagnostic()}</small></p>
{:else if !policesOk || traduction === undefined}<p>Chargement de la page…</p>
{:else}
  {#each versets(donnees, suite) as v (v.cle)}
    <article data-cle={v.cle}>
      {#if v.cle.endsWith(':1') && sourates[Number(v.cle.split(':')[0])]}
        {@const so = sourates[Number(v.cle.split(':')[0])]}
        <div class="titre" role="heading" aria-level="3" aria-label={`Sourate ${so.id}, ${so.nom}`}><span class="nom">{`surah${String(so.id).padStart(3, '0')}`}</span></div>
        <p class="nom-fr">{so.nom}</p>
        {#if so.basmala && basmala}
          <p class="basmala" dir="rtl" lang="ar">{#each basmala as m}<span style:font-family={`${prefixe}1`} style:font-palette={modeTajwid ? `--t1-${etat.themeEffectif}` : null}>{m.c}</span>{' '}{/each}</p>
        {/if}
      {/if}
      <small>{v.cle}</small>
      <p class="arabe" dir="rtl" lang="ar">
        {#each v.mots as m (m.i)}<span class="mot" class:verset-connu={m.t === 'e' && etat.connaitVerset(m.v)} role="button" tabindex="0" style:font-family={`${prefixe}${m.f}`} style:font-palette={modeTajwid ? `--t${m.f}-${etat.themeEffectif}` : null} style:color={motsAppris.couleur(m)}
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
  {#if suivante}
    <button class="suivante" onclick={allerSuivante}>Sourate suivante : {sourates[suivante.id]?.nom ?? suivante.id} →</button>
  {/if}
  <p class="mention">
    {#if traduction}Traduction du sens des versets : Muhammad Hamidullah, révision du Complexe du Roi Fahd.
    {:else}Traduction du sens des versets : non disponible (source non encore importée).{/if}
  </p>
{/if}

<style>
  article { scroll-margin-top: 4.8rem; border-bottom: 1px solid var(--bord); padding: .6rem 0; }
  .titre { display: flex; justify-content: center; align-items: center; height: 3.4rem; margin: .3rem 0 .2rem; border: 2px double var(--accent); border-radius: 8px; }
  .nom { font-family: 'noms-sourates'; font-size: 2.3rem; line-height: 1; }
  .nom-fr { margin: 0 0 .3rem; text-align: center; color: var(--discret); font-size: .85rem; }
  /* Basmala : centrée, sans traduction, non numérotée. */
  .basmala { text-align: center; font-size: 1.9rem; line-height: 2.2; margin: .2rem 0 .6rem; }
  .arabe { font-size: 1.9rem; line-height: 2.4; margin: .2rem 0; }
  small, .mention { color: var(--discret); }
  .mot { cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .mot.verset-connu { background: color-mix(in srgb, var(--accent) 28%, transparent); border-radius: 50%; touch-action: manipulation; }
  .mot:focus-visible { outline: 2px solid var(--accent); }
  .suivante { display: block; width: 100%; margin: .8rem 0; padding: .8rem; border: 1px solid var(--accent); border-radius: 10px; background: transparent; color: inherit; font: inherit; cursor: pointer; }
  .boutons { display: flex; gap: .4rem; margin: .3rem 0; }
  .panneau { background: var(--carte); border: 1px solid var(--bord); border-radius: 8px; padding: .5rem .7rem; margin: .3rem 0; }
  .tafsir { white-space: pre-line; }
  .mention { font-size: .8rem; }
</style>
