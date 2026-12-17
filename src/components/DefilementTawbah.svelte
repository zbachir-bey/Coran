<script lang="ts">
  import { chargerPage, chargerJson, chargerTawbahTexte, type TawbahSourate, type TawbahNote } from '../lib/donnees';
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';

  // Mode défilement du livre Tawbah : les versets défilent (texte français du livre), un clic sur le petit numéro
  // en exposant ouvre la note de bas de page dans une petite fenêtre. Le texte vient d'une lecture automatique du PDF :
  // tout passage dont les contrôles ne sont pas satisfaisants affiche « non disponible » et renvoie à l'image de la page.
  let { page }: { page: number } = $props();
  type Entree = { id: number; nom: string; page: number };
  let sourate = $state<number | null>(null);
  let donnees = $state<TawbahSourate | null | undefined>(undefined);
  let noms = $state<Entree[] | null>(null);
  let noteOuverte = $state<{ id: string; note: TawbahNote | undefined } | null>(null);
  let autres = $state<Record<string, boolean | undefined>>({});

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
  const voirPage = (p: number) => { etat.changerAffichage('livre'); route.aller(`/page/${p}`); };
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
{:else if donnees === null}<p class="indispo">Texte du livre non disponible : fichier absent ou altéré (contrôle d'intégrité).</p>
{:else}
  <p class="mention haut">Texte du livre lu automatiquement sur les images des pages (reconnaissance de caractères). Les mots dont la lecture est incertaine sont <mark class="douteux">soulignés</mark> : la page du livre en image fait foi.</p>
  {#each cles(donnees) as num (num)}
    {@const v = donnees.versets[String(num)]}
    {@const cle = `${donnees.sourate}:${num}`}
    <article data-cle={cle}>
      <small class="num">{cle} · p. {v.pages.join('–')}</small>
      {#if v.texte}
        {#if v.delimitation?.length}<p class="alerte">Début ou fin de ce verset incertain : le texte ci-dessous peut contenir des mots des versets voisins (numéro de verset non lu).
          <button class="lien" onclick={() => voirPage(v.pages[0])}>Voir la page {v.pages[0]} du livre</button></p>{/if}
        <p lang="fr" class="texte">{@render rendu(v.texte, true)}</p>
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

{#if noteOuverte}
  <div class="feuille" role="dialog" aria-label="Note de bas de page">
    <button class="fermer" aria-label="Fermer la note" onclick={() => (noteOuverte = null)}>✕</button>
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
  .texte, .note { line-height: 1.7; margin: .3rem 0; }
  .renvoi { display: inline-block; vertical-align: super; font-size: .7rem; line-height: 1; min-width: 1.35rem; min-height: 1.35rem; padding: 0 .2rem; margin: 0 .1rem;
            border-radius: 50%; border: 1px solid var(--accent); color: var(--accent); background: var(--carte); cursor: pointer; }
  .renvoi.sans { border-style: dashed; color: var(--discret); text-align: center; border-radius: 50%; cursor: default; }
  mark.douteux { background: color-mix(in srgb, orange 30%, transparent); color: inherit; text-decoration: underline wavy orange; text-underline-offset: 3px; border-radius: 2px; }
  .alerte { font-size: .85rem; color: var(--discret); border-inline-start: 3px solid orange; padding-inline-start: .5rem; margin: .2rem 0; }
  .lien { min-height: 36px; padding: 0 .3rem; background: none; border: 0; font: inherit; color: var(--accent); text-decoration: underline; }
  .autres { margin: .2rem 0 .2rem 1rem; padding: 0; }
  .feuille { position: fixed; left: 0; right: 0; bottom: 0; max-height: 50vh; overflow: auto; z-index: 20;
             background: var(--carte); border-top: 2px solid var(--accent); padding: .8rem 1rem 1.2rem; box-shadow: 0 -4px 16px rgb(0 0 0 / .2); }
  .feuille h3 { margin: 0 2.5rem .3rem 0; font-size: 1rem; }
  .fermer { position: absolute; top: .3rem; inset-inline-end: .3rem; width: 44px; padding: 0; }
</style>
