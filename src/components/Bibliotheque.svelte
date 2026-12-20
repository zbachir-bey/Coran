<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
  import { chargerJson, chargerIndexVersets, type IndexVersets } from '../lib/donnees';
  import type { Bibliotheque, LivreDef, Vue } from '../lib/biblio3d';
  import Icone from './Icone.svelte';
  import couvTawbah from '../assets/livres/tawbah-cover.jpg';
  import couvMushaf from '../assets/livres/mushaf-cover.jpg';
  import dosTawbah from '../assets/livres/tawbah-titre.png';
  import dosMushaf from '../assets/livres/mushaf-medaillon.png';

  // Onglet Lire : en haut une petite étagère avec les deux livres (Tawbah et Mushaf), en dessous la liste des sourates par juz.
  // Un livre sur l'étagère s'ouvre avec ses pages ; une sourate de la liste s'ouvre verset par verset (arabe + français).
  const LIVRES = [
    { id: 'tawbah', nom: 'Tawbah', sous: 'Le Coran et la traduction du sens de ses versets (français et arabe)', affichage: 'livre' as const, couv: couvTawbah,
      def: { id: 'tawbah', couverture: couvTawbah, ornementDos: dosTawbah, genreDos: 'tawbah', fondDos: '#14171d', fondArriere: '#15181e', epaisseur: 0.3, teinte: 0x8a8a8a } satisfies LivreDef },
    { id: 'mushaf', nom: 'Mushaf', sous: 'Texte arabe, riwaya Hafs', affichage: 'mushaf' as const, couv: couvMushaf,
      def: { id: 'mushaf', couverture: couvMushaf, ornementDos: dosMushaf, genreDos: 'mushaf', fondDos: '#101830', fondArriere: '#10162a', epaisseur: 0.22 } satisfies LivreDef },
  ];

  type Sourate = { id: number; nom: string; arabe: string; page: number; lieu?: 'makkah' | 'madinah' };
  let sourates = $state<Sourate[] | null | undefined>(undefined);
  let index = $state<IndexVersets | null | undefined>(undefined);
  $effect(() => { chargerJson<Sourate[]>('sourates.json').then((d) => (sourates = d)); chargerIndexVersets().then((d) => (index = d)); });

  // Juz d'une sourate = juz de son premier verset (donnée de l'index du Coran) ; nombre de versets = nombre d'entrées de l'index.
  const lignes = $derived.by(() => {
    if (!sourates || !index) return [];
    const juz = new Map<number, number>(), nb = new Map<number, number>();
    index.cles.forEach((c, k) => {
      const [s, v] = c.split(':').map(Number);
      nb.set(s, (nb.get(s) ?? 0) + 1);
      if (v === 1) juz.set(s, index!.juz[k]);
    });
    return sourates.map((s) => ({ ...s, juz: juz.get(s.id) ?? 0, versets: nb.get(s.id) ?? 0 }));
  });

  // Recherche par nom ou numéro de sourate ; « 2:255 » (ou « 2 255 ») propose d'aller au verset.
  let recherche = $state('');
  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const verset = $derived.by(() => {
    const m = /^\s*(\d{1,3})\s*[:\s.]\s*(\d{1,3})\s*$/.exec(recherche);
    if (!m || !index) return null;
    const cle = `${Number(m[1])}:${Number(m[2])}`;
    const k = index.cles.indexOf(cle);
    return k < 0 ? null : { cle, page: index.page[k] };
  });
  const filtrees = $derived.by(() => {
    const q = norm(recherche.trim());
    if (!q || verset) return lignes;
    return lignes.filter((s) => norm(s.nom).includes(q) || s.arabe.includes(recherche.trim()) || String(s.id) === q);
  });
  const groupes = $derived.by(() => {
    const g: { juz: number; items: typeof lignes }[] = [];
    for (const s of filtrees) { const d = g[g.length - 1]; if (d && d.juz === s.juz) d.items.push(s); else g.push({ juz: s.juz, items: [s] }); }
    return g;
  });
  const lieuFr = (l?: string) => (l === 'makkah' ? 'Mecquoise' : l === 'madinah' ? 'Médinoise' : null);

  // Une sourate : lecture verset par verset (arabe + français) à partir de sa page.
  function ouvrirSourate(page: number) {
    etat.changerAffichage('verset');
    route.aller(`/page/${page}`);
  }

  let canvas = $state<HTMLCanvasElement | null>(null);
  let ctl: Bibliotheque | null = null;
  let vue = $state<Vue>('etagere');
  let idx = $state(0);
  let sans3d = $state(false); // WebGL indisponible : cartes simples à la place

  // Ouvre le livre dans le lecteur, à la page de reprise (ou à la page 1).
  function lire(i: number) {
    etat.changerAffichage(LIVRES[i].affichage);
    route.aller(`/page/${etat.reprise?.page ?? 1}`);
  }

  $effect(() => {
    if (!canvas) return;
    let annule = false;
    const papier = getComputedStyle(document.documentElement).getPropertyValue('--fond').trim() || undefined;
    import('../lib/biblio3d').then((m) => {
      if (annule || !canvas) return;
      try { ctl = m.creerBibliotheque(canvas, LIVRES.map((l) => l.def), (v, i) => { vue = v; idx = i; }, { papier }); }
      catch { sans3d = true; }
    }).catch(() => { sans3d = true; });
    return () => { annule = true; ctl?.detruire(); ctl = null; };
  });

  // Ouverture : la scène passe en plein écran pendant que le livre s'ouvre (le canvas grandit depuis sa place, sans saut),
  // puis le lecteur prend la place.
  let ouvre = $state(false), plein = $state(false);
  let zone = $state({ top: 0, left: 0, width: 0, height: 0 });
  function ouvrir() {
    if (!canvas || !ctl) return;
    const r = canvas.getBoundingClientRect();
    zone = { top: r.top, left: r.left, width: r.width, height: r.height };
    ouvre = true;
    requestAnimationFrame(() => requestAnimationFrame(() => (plein = true)));
    ctl.ouvrir(() => lire(idx), innerWidth / innerHeight);
  }
  const styleCanvas = $derived(ouvre ? (plein ? 'top:0;left:0;width:100vw;height:100dvh;' : `top:${zone.top}px;left:${zone.left}px;width:${zone.width}px;height:${zone.height}px;`) : '');
</script>

<section class="lire">
  <h1 class="sr">Lire</h1>

  {#if sans3d}
    <ul class="cartes">
      {#each LIVRES as l, i}
        <li>
          <img src={l.couv} alt={`Couverture : ${l.nom}`} />
          <div><strong>{l.nom}</strong><small>{l.sous}</small></div>
          <button class="actif" onclick={() => lire(i)}>Ouvrir</button>
        </li>
      {/each}
    </ul>
  {:else}
    <div class="scene"><canvas bind:this={canvas} class:ouvre class:plein style={styleCanvas} aria-label="Étagère avec les livres Tawbah et Mushaf"></canvas></div>
    {#if ouvre}<div class="voile" class:plein></div>{/if}
    <div class="commandes">
      {#if vue === 'couverture'}
        <div class="titre"><strong>{LIVRES[idx].nom}</strong><small>{LIVRES[idx].sous}</small></div>
        <div class="choix">
          <button class="actif" onclick={ouvrir}>Ouvrir</button>
          <button onclick={() => ctl?.etagere()}>Remettre sur l'étagère</button>
        </div>
      {:else}
        <div class="choix" role="group" aria-label="Livres">
          {#each LIVRES as l, i}<button onclick={() => ctl?.presenter(i)}>{l.nom}</button>{/each}
        </div>
        <p class="aide">Touche un livre pour le sortir de l'étagère.</p>
      {/if}
    </div>
  {/if}
  <p class="mention"><span>Illustration de couverture : ce livre n'est pas une édition officielle.</span></p>

  <div class="recherche">
    <Icone nom="rechercher" taille={20} />
    <input type="search" bind:value={recherche} placeholder="Rechercher par verset ou sourate" aria-label="Rechercher par verset ou sourate" />
  </div>

  {#if sourates === null || index === null}
    <p class="indispo">Liste des sourates non disponible : fichier absent ou altéré (contrôle d'intégrité).</p>
  {:else if !sourates || !index}
    <p role="status">Chargement…</p>
  {:else}
    {#if verset}
      <button class="verset" onclick={() => ouvrirSourate(verset.page)}>Aller au verset {verset.cle} (page {verset.page})</button>
    {/if}
    {#each groupes as g}
      <h2 class="juz">Juz {g.juz}</h2>
      <ul class="liste">
        {#each g.items as s}
          <li>
            <button class="sourate" onclick={() => ouvrirSourate(s.page)}>
              <span class="num">{s.id}</span>
              <span class="txt">
                <strong>{s.nom}</strong>
                <small>Page {s.page} · {s.versets} verset{s.versets > 1 ? 's' : ''}{lieuFr(s.lieu) ? ` · ${lieuFr(s.lieu)}` : ''}</small>
              </span>
              <span class="arabe nom-ar" lang="ar">{s.arabe}</span>
            </button>
          </li>
        {/each}
      </ul>
    {:else}
      <p class="discret">Aucune sourate ne correspond.</p>
    {/each}
  {/if}
</section>

<style>
  .lire { padding: .6rem 1rem 6rem; max-width: 44rem; margin: 0 auto; }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  .scene { position: relative; height: clamp(210px, 32dvh, 300px); border-radius: var(--r-grand);
           background: radial-gradient(ellipse at 50% 30%, color-mix(in srgb, var(--accent) 22%, var(--fond)), var(--fond) 75%); }
  canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; touch-action: manipulation; }
  canvas.ouvre { position: fixed; inset: auto; z-index: 60; border-radius: 0; transition: none; }
  canvas.ouvre.plein { transition: top .75s cubic-bezier(.5, 0, .2, 1) .55s, left .75s cubic-bezier(.5, 0, .2, 1) .55s, width .75s cubic-bezier(.5, 0, .2, 1) .55s, height .75s cubic-bezier(.5, 0, .2, 1) .55s; }
  .voile { position: fixed; inset: 0; z-index: 59; background: var(--fond); opacity: 0; transition: opacity .6s ease .5s; }
  .voile.plein { opacity: 1; }
  .commandes { padding: .5rem 0 .1rem; text-align: center; min-height: 4.2rem; }
  .aide { margin: .4rem 0 0; color: var(--discret); font-size: .85rem; }
  .choix { display: flex; gap: .5rem; justify-content: center; flex-wrap: wrap; }
  .titre { display: grid; margin-bottom: .5rem; }
  small { color: var(--discret); }
  .mention { text-align: center; margin: .3rem 0 1rem; }
  .mention span { display: inline-block; background: #000; color: #fff; border-radius: var(--r-pilule); padding: .2rem .8rem; font-size: .75rem; }
  .recherche { display: flex; align-items: center; gap: .6rem; padding: 0 .9rem; border: 1px solid var(--bord); border-radius: var(--r-pilule); background: var(--carte); color: var(--discret); }
  .recherche input { flex: 1; min-height: 48px; border: 0; background: transparent; color: var(--texte); font: inherit; outline: none; }
  .verset { margin: .8rem 0 0; width: 100%; }
  .juz { margin: 1.2rem 0 .4rem; text-align: end; font-size: .95rem; color: var(--discret); text-decoration: underline; text-underline-offset: 3px; }
  .liste { list-style: none; margin: 0; padding: 0; border: 1px solid var(--bord); border-radius: var(--r-moyen); background: var(--carte); overflow: hidden; }
  .liste li + li { border-top: 1px solid var(--bord); }
  .sourate { display: flex; align-items: center; gap: .8rem; width: 100%; min-height: 64px; padding: .5rem .8rem; border: 0; border-radius: 0; background: transparent; color: var(--texte); text-align: start; font: inherit; cursor: pointer; }
  .num { flex: none; display: grid; place-items: center; min-width: 2.4rem; height: 2.4rem; border-radius: 10px; background: color-mix(in srgb, var(--accent) 12%, var(--fond)); font-size: .95rem; }
  .txt { flex: 1; display: grid; min-width: 0; }
  .txt strong { font-weight: 600; }
  .nom-ar { font-size: 1.5rem; line-height: 1.2; }
  .discret { color: var(--discret); text-align: center; }
  .cartes { list-style: none; margin: 0; padding: 0; display: grid; gap: .8rem; }
  .cartes li { display: flex; align-items: center; gap: .8rem; padding: .6rem; border: 1px solid var(--bord); border-radius: var(--r-moyen); background: var(--carte); }
  .cartes img { width: 64px; border-radius: 4px; }
  .cartes li div { flex: 1; display: grid; }
</style>
