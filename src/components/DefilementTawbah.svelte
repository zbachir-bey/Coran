<script lang="ts">
  import Icone from './Icone.svelte';
  import { chargerPage, chargerPageV4, chargerJson, chargerTawbahTexte, chargerTajwid, chargerTajwidMots, policePage, policePageV4, type TawbahSourate, type TawbahNote, type Page, type PageV4, type Mot, type Tajwid, type TajwidMots, diagnostic } from '../lib/donnees';
  import { untrack } from 'svelte';
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
  import type { Selection } from '../lib/selection';
  import { selectionMot, doubleToucherVerset } from '../lib/toucher';
  import { motsAppris } from '../lib/motsAppris.svelte';
  import VoirPageLivre from './VoirPageLivre.svelte';

  // Mode défilement du livre Tawbah : les versets défilent (texte français du livre), un clic sur le petit numéro
  // en exposant ouvre la note de bas de page dans une petite fenêtre. Le texte vient d'une lecture automatique du PDF :
  // tout passage dont les contrôles ne sont pas satisfaisants affiche « non disponible » et renvoie à l'image de la page.
  // Au-dessus du texte français de chaque verset : le verset en arabe (mêmes données, mêmes polices et même clic sur un mot
  // que la vue « Arabe + français »), sans bouton Tafsir puisque le livre a ses propres notes.
  let { page, onselection }: { page: number; onselection: (s: Selection) => void } = $props();
  type Entree = { id: number; nom: string; page: number };
  let sourate = $state<number | null>(null);
  let donnees = $state<TawbahSourate | null | undefined>(undefined);
  let noms = $state<Entree[] | null>(null);
  let noteOuverte = $state<{ id: string; note: TawbahNote | undefined } | null>(null);
  let autres = $state<Record<string, boolean | undefined>>({});

  // Verset arabe : mots groupés par verset, pages du mushaf chargées au fur et à mesure (la sourate peut en couvrir plusieurs)
  const modeTajwid = $derived(etat.mode === 'tajwid');
  const prefixe = $derived(modeTajwid ? 't' : 'p');
  let motsParVerset = $state<Record<string, Mot[]>>({});
  let paquets = $state<Record<number, { d: Page | PageV4; b: TajwidMots | null }>>({});
  let tajwid = $state<Tajwid | null>(null);
  let arabeFini = $state(false);
  let numeroTour = 0; // une seule série de chargements à la fois : un changement de sourate ou de mode annule la précédente
  $effect(() => {
    const s = sourate, tj = modeTajwid;
    if (s === null || !noms) return;
    const debut = noms.find((x) => x.id === s)?.page;
    if (!debut) return;
    const tour = ++numeroTour;
    motsParVerset = {}; paquets = {}; arabeFini = false;
    const encore = () => tour === numeroTour;
    (async () => {
      if (tj && !untrack(() => tajwid)) tajwid = await chargerTajwid();
      for (let p = debut; p <= 604; p++) {
        const d = await (tj ? chargerPageV4 : chargerPage)(p);
        if (!encore()) return;
        if (!d) break;
        const b = tj ? await chargerTajwidMots(p) : null;
        if (!encore()) return;
        const dePage = d.lignes.flatMap((l) => l.mots).filter((m) => Number(m.v.split(':')[0]) === s);
        if (!dePage.length) { if (p > debut) break; continue; }
        const polices = await Promise.all([...new Set(dePage.map((m) => m.f))].map(tj ? policePageV4 : policePage));
        if (!encore()) return;
        if (!polices.every(Boolean) || (tj && !tajwid)) break;
        const suite = { ...untrack(() => motsParVerset) };
        for (const m of dePage) (suite[m.v] ??= []).push(m);
        for (const k of Object.keys(suite)) suite[k] = [...suite[k]].sort((a, b) => a.i - b.i);
        paquets[p] = { d, b };
        if (!tj) motsAppris.demander(p);
        motsParVerset = suite;
      }
      if (encore()) arabeFini = true;
    })();
  });
  const toucher = (e: MouseEvent | KeyboardEvent, m: Mot) => {
    const pq = paquets[m.f];
    if (doubleToucherVerset(e, m)) return; onselection(selectionMot(e, m, { modeTajwid, donnees: pq?.d, tajwid, balisesPage: pq?.b ?? null }));
  };

  $effect(() => { chargerJson<Entree[]>('sourates.json').then((d) => (noms = d)); });
  // Sourate de la page demandée, puis chargement de son texte
  $effect(() => {
    const courante = page;
    chargerPage(courante).then((p) => {
      if (courante !== page || !p) return;
      // Page qui porte la fin d'une sourate et le début de la suivante : si on est déjà dans l'une des deux, on y reste ;
      // sinon on affiche la nouvelle sourate (la fin de l'autre s'atteint par la page précédente)
      const presentes = new Set(p.versets.map((v) => Number(v.cle.split(':')[0])));
      const debutSourate = p.versets.find((v) => v.cle.endsWith(':1'));
      const s = sourate !== null && presentes.has(sourate) ? sourate : Number((debutSourate ?? p.versets[0]).cle.split(':')[0]);
      if (s !== sourate) { sourate = s; donnees = undefined; }
      const premiere = p.versets.find((v) => Number(v.cle.split(':')[0]) === s)!.cle;
      // on amène le premier verset de la page en haut une fois le texte affiché
      let essais = 0;
      const t = setInterval(() => {
        const el = document.querySelector(`[data-cle="${premiere}"]`);
        if (el) { clearInterval(t); el.scrollIntoView({ block: 'start' }); }
        else if (++essais > 40) clearInterval(t);
      }, 100);
    });
  });
  $effect(() => {
    const s = sourate;
    if (s === null) return;
    chargerTawbahTexte(s).then((d) => { if (s === sourate) donnees = d; });
  });

  const nom = (s: number) => noms?.find((x) => x.id === s)?.nom ?? `Sourate ${s}`;
  const cles = (d: TawbahSourate) => Object.keys(d.versets).map(Number).sort((a, b) => a - b);
  type Morceau = { t: 'texte'; v: string } | { t: 'douteux'; v: string } | { t: 'renvoi'; id: string; n: string } | { t: 'sans-note' } | { t: 'arabe' } | { t: 'symbole' };
  function morceaux(texte: string): Morceau[] {
    return texte.split(/(⟦[^⟧]+⟧)/).filter(Boolean).map((x): Morceau => {
      const m = /^⟦(.+)⟧$/.exec(x);
      if (!m) return { t: 'texte', v: x };
      if (m[1].startsWith('d|')) return { t: 'douteux', v: m[1].slice(2) };
      if (m[1] === 'arabe') return { t: 'arabe' };
      if (m[1] === 'symbole') return { t: 'symbole' };
      const [p, n] = m[1].split(':');
      return n === '?' ? { t: 'sans-note' } : { t: 'renvoi', id: m[1], n };
    });
  }
  // « Voir la page » : l'image de la page s'ouvre par-dessus le texte, sans quitter le défilement
  let pageVue = $state<number | null>(null);
  const voirPage = (p: number) => { pageVue = p; };
  const douteux = (t?: string | null) => !!t && t.includes('⟦d|');
  // Sourate voisine : on change de sourate ici même (plusieurs petites sourates partagent une page)
  const sourateVoisine = (d: number) => {
    const s = (sourate ?? 1) + d;
    const e = noms?.find((x) => x.id === s);
    if (!e) return;
    sourate = s; donnees = undefined; scrollTo({ top: 0 });
    if (e.page !== page) route.aller(`/page/${e.page}`);
  };
  // Les notes d'un verset qui n'ont pu être rattachées à un renvoi précis (numéro non lu dans le texte)
  const nonLies = (d: TawbahSourate, v: string) => (d.versets[v].nonLies ?? []).map((id) => ({ id, note: d.notes[id] })).filter((x) => x.note);
</script>

{#snippet rendu(texte: string, ouvrir: boolean)}{#each morceaux(texte) as m}{#if m.t === 'texte'}{m.v}{:else if m.t === 'douteux'}<mark class="douteux" title="Lecture incertaine de ce mot : vérifier sur la page du livre">{m.v}</mark>{:else if m.t === 'renvoi'}{#if ouvrir}<button class="renvoi" aria-label={`Note ${m.n}`} onclick={() => (noteOuverte = { id: m.id, note: donnees?.notes[m.id] })}>{m.n}</button>{/if}{:else if m.t === 'sans-note'}<sup class="renvoi sans" title="Renvoi dont la note n'a pas été retrouvée">?</sup>{:else if m.t === 'arabe'}<span class="indispo">[écriture arabe : voir la page]</span>{:else}<span class="indispo">[symbole : voir la page]</span>{/if}{/each}{/snippet}

{#if sourate !== null && noms}
  <nav class="voisines">
    <button onclick={() => sourateVoisine(-1)} disabled={sourate <= 1}>← Sourate précédente</button>
    <button onclick={() => sourateVoisine(1)} disabled={sourate >= 114}>Sourate suivante →</button>
  </nav>
  <h2 class="titre-sourate">{sourate}. {nom(sourate)}</h2>
{/if}

{#if donnees === undefined}<p>Chargement du texte du livre…</p>
{:else if donnees === null}<p class="indispo">Texte du livre non disponible : fichier absent ou altéré (contrôle d'intégrité). <small>{diagnostic()}</small></p>
{:else}
  <p class="mention haut">Texte du livre lu automatiquement sur les images des pages (reconnaissance de caractères). Les mots dont la lecture est incertaine sont <mark class="douteux">soulignés</mark> : la page du livre en image fait foi.</p>
  {#each cles(donnees) as num (num)}
    {@const v = donnees.versets[String(num)]}
    {@const cle = `${donnees.sourate}:${num}`}
    <article data-cle={cle}>
      <small class="num">{cle} · p. {v.pages.join('–')}</small>
      {#if motsParVerset[cle]}
        <p class="arabe" dir="rtl" lang="ar">
          {#each motsParVerset[cle] as m (m.i)}<span class="mot" class:verset-connu={m.t === 'e' && etat.connaitVerset(m.v)} role="button" tabindex="0" style:font-family={`${prefixe}${m.f}`} style:font-palette={modeTajwid ? `--t${m.f}-${etat.themeEffectif}` : null} style:color={motsAppris.couleur(m)}
            data-verset={m.v} data-pos={m.i} title={m.u}
            onclick={(e) => toucher(e, m)} onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toucher(e, m); } }}>{m.c}</span>{' '}{/each}
        </p>
      {:else if arabeFini}<p class="indispo">Texte arabe : non disponible</p>{/if}
      {#if v.texte}
        {#if v.delimitation?.length}<p class="alerte">Début ou fin de ce verset incertain : le texte ci-dessous peut contenir des mots des versets voisins (numéro de verset non lu).
          <button class="lien" onclick={() => voirPage(v.pages[0])}>Voir la page {v.pages[0]} du livre</button></p>{/if}
        <p lang="fr" class="texte">{@render rendu(v.texte, true)}</p>
        {#if douteux(v.texte)}<p class="voir">{#each v.pages as pg}<button class="lien petit" onclick={() => voirPage(pg)}>Voir la page{v.pages.length > 1 ? ` ${pg}` : ''}</button>{/each}</p>{/if}
      {:else}
        <p class="indispo">Verset non disponible : texte non lu.
          <button class="lien" onclick={() => voirPage(v.pages[0])}>Voir la page {v.pages[0]} du livre</button></p>
      {/if}
      {#if nonLies(donnees, String(num)).length}
        <button class="lien" aria-expanded={!!autres[cle]} onclick={() => (autres[cle] = !autres[cle])}>
          Notes de la page sans renvoi lu ({nonLies(donnees, String(num)).length})
        </button>
        {#if autres[cle]}
          <ul class="autres">
            {#each nonLies(donnees, String(num)) as x (x.id)}
              <li>
                <b>Note {x.id.split(':')[1]}</b> (page {x.note?.page}) :
                {#if x.note?.texte}<span lang="fr">{@render rendu(x.note.texte, false)}</span>
                {:else}<span class="indispo">non disponible
                  <button class="lien" onclick={() => voirPage(x.note?.page ?? v.pages[0])}>voir la page</button></span>{/if}
              </li>
            {/each}
          </ul>
        {/if}
      {/if}
    </article>
  {/each}
  <p class="mention">Le Coran et la traduction du sens de ses versets, Éditions Tawbah (4e éd., 2022). Traduction : Nabil Aliouane. Notes de bas de page du livre. Texte reconnu automatiquement : peut contenir des fautes, signalées par un soulignement ; en cas de doute, voir la page en image.</p>
{/if}

{#if pageVue !== null}<VoirPageLivre page={pageVue} onfermer={() => (pageVue = null)} />{/if}

{#if noteOuverte}
  <div class="feuille" role="dialog" aria-label="Note de bas de page">
    <button class="fermer" aria-label="Fermer la note" onclick={() => (noteOuverte = null)}><Icone nom="fermer" taille={20} /></button>
    <h3>Note {noteOuverte.id.split(':')[1]} <small>(page {noteOuverte.id.split(':')[0]} du livre)</small></h3>
    {#if noteOuverte.note?.texte}
      {#if !noteOuverte.note.sur}<p class="alerte">Cette note contient des mots dont la lecture est incertaine (soulignés) : vérifier sur la page du livre.</p>{/if}
      <p lang="fr" class="note">{@render rendu(noteOuverte.note.texte, false)}</p>
    {:else}
      <p class="indispo">Note non disponible : texte non lu.</p>
    {/if}
    <button class="lien" onclick={() => { const p = Number(noteOuverte?.id.split(':')[0]); noteOuverte = null; voirPage(p); }}>Voir la page {noteOuverte.id.split(':')[0]} du livre</button>
  </div>
{/if}

<style>
  .voisines { display: flex; justify-content: space-between; gap: .4rem; margin: .2rem 0; }
  .titre-sourate { margin: .4rem 0; font-size: 1.15rem; }
  article { border-bottom: 1px solid var(--bord); padding: .6rem 0; }
  .num, .mention { color: var(--discret); }
  .mention { font-size: .8rem; }
  .arabe { font-size: 1.9rem; line-height: 2.4; margin: .2rem 0; }
  .mot { cursor: pointer; -webkit-tap-highlight-color: transparent; }
  .mot.verset-connu { background: color-mix(in srgb, var(--accent) 28%, transparent); border-radius: 50%; touch-action: manipulation; }
  .mot:focus-visible { outline: 2px solid var(--accent); }
  .texte, .note { line-height: 1.7; margin: .3rem 0; }
  /* Renvoi de note : un simple numéro en exposant, de la couleur d'accent (zone tactile d'au moins 44 px, sans agrandir le numéro) */
  .renvoi { position: relative; display: inline; vertical-align: super; font-size: .75rem; line-height: 1; font-weight: 700; padding: 0 .15rem; margin: 0 .05rem;
            border: 0; border-radius: 0; background: none; min-height: 0; min-width: 0; color: var(--accent); cursor: pointer; }
  .renvoi:not(.sans)::after { content: ''; position: absolute; inset: -16px -12px; }
  .renvoi.sans { color: var(--discret); cursor: default; }
  mark.douteux { background: color-mix(in srgb, orange 30%, transparent); color: inherit; text-decoration: underline wavy orange; text-underline-offset: 3px; border-radius: 2px; }
  .alerte { font-size: .85rem; color: var(--discret); border-inline-start: 3px solid orange; padding-inline-start: .5rem; margin: .2rem 0; }
  .lien { min-height: 36px; padding: 0 .3rem; background: none; border: 0; font: inherit; color: var(--accent); text-decoration: underline; }
  .voir { margin: 0 0 .2rem; display: flex; gap: .6rem; }
  .lien.petit { min-height: 32px; font-size: .8rem; }
  .autres { margin: .2rem 0 .2rem 1rem; padding: 0; }
  .feuille { position: fixed; left: 0; right: 0; bottom: 0; max-height: 50vh; overflow: auto; z-index: 20;
             background: var(--carte); border-top: 2px solid var(--accent); padding: .8rem 1rem 1.2rem; box-shadow: 0 -4px 16px rgb(0 0 0 / .2); }
  .feuille h3 { margin: 0 2.5rem .3rem 0; font-size: 1rem; }
  .fermer { position: absolute; top: .3rem; inset-inline-end: .3rem; width: 44px; padding: 0; display: inline-flex; align-items: center; justify-content: center; }
</style>
