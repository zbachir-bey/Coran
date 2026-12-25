<script lang="ts">
  // Couche transparente posée sur la page du mushaf : montre les traits de la personne et, en mode Annotation, les dessine.
  // Le texte du Coran n'est jamais touché : les traits sont une couche à part, effaçable à part.
  import { annot } from '../lib/annotations.svelte';
  import { route } from '../lib/route.svelte';
  import { chemin, fabriquerTrait, touche, reconnaitreForme, droit, type Trait } from '../lib/annotations';

  let { page, hote }: { page: number; hote: HTMLElement | undefined } = $props();
  let svg = $state<SVGSVGElement>();
  // Cadre visible, en unités de page (1 = largeur de la page du mushaf).
  let cadre = $state({ x: 0, y: 0, l: 1, h: 1.5 });
  const traits = $derived(annot.traits(page));
  const dessinable = $derived(annot.actif && annot.outil !== 'main');

  function mesurer() {
    if (!svg || !hote) return;
    const a = svg.getBoundingClientRect(), p = hote.getBoundingClientRect();
    if (!p.width) return;
    cadre = { x: (a.left - p.left) / p.width, y: (a.top - p.top) / p.width, l: a.width / p.width, h: a.height / p.width };
  }
  $effect(() => {
    if (!svg || !hote) return;
    mesurer();
    const o = new ResizeObserver(mesurer);
    o.observe(svg); o.observe(hote);
    return () => o.disconnect();
  });
  $effect(() => { annot.actif; hote; queueMicrotask(mesurer); });

  type Pt = { x: number; y: number; cx: number; cy: number };
  const point = (e: PointerEvent): Pt => {
    const r = svg!.getBoundingClientRect();
    return { x: cadre.x + ((e.clientX - r.left) / r.width) * cadre.l, y: cadre.y + ((e.clientY - r.top) / r.height) * cadre.h, cx: e.clientX, cy: e.clientY };
  };

  let enCours = $state<Pt[] | null>(null);
  let pointeur = -1;
  let aEffacer = $state<Set<string>>(new Set());
  // Forme nette : en maintenant le doigt (≈ 0,7 s) à la fin d'un tracé, il devient un cercle/ovale (boucle) ou une droite.
  let figee = $state<{ type: 'ellipse' | 'ligne'; points: number[] } | null>(null);
  let attente: ReturnType<typeof setTimeout> | undefined;
  let ancre: Pt | null = null;
  const DELAI_FORME = 700;
  function armerForme() {
    clearTimeout(attente);
    if (!enCours || annot.outil === 'surligneur' || annot.outil === 'gomme') return;
    attente = setTimeout(() => {
      if (!enCours || pointeur === -1) return;
      const f = reconnaitreForme(enCours.flatMap((p) => [p.x, p.y]));
      if (f) figee = f;
    }, DELAI_FORME);
  }
  // Toucher bref à deux doigts = annuler (comme sur les applications de dessin sur tablette).
  const doigts = new Map<number, { x: number; y: number }>();
  let duo: { t: number; ok: boolean } | null = null;
  const rayonGomme = 0.022;

  function suivreDoigts(e: PointerEvent) {
    if (e.pointerType !== 'touch') return false;
    doigts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (doigts.size === 2 && !duo) {
      duo = { t: performance.now(), ok: true };
      // Le premier doigt n'était pas un tracé : on l'oublie.
      clearTimeout(attente); enCours = null; figee = null; aEffacer = new Set();
      if (pointeur !== -1) { try { svg!.releasePointerCapture(pointeur); } catch { /* déjà relâché */ } pointeur = -1; }
    }
    return doigts.size >= 2;
  }
  const depart = new Map<number, { x: number; y: number }>();
  function finDoigt(e: PointerEvent, annule: boolean) {
    if (e.pointerType !== 'touch' || !doigts.has(e.pointerId)) return;
    doigts.delete(e.pointerId); depart.delete(e.pointerId);
    if (annule) duo = null; // pincement (zoom du navigateur) : pas un toucher
    if (doigts.size === 0 && duo) {
      const d = duo; duo = null;
      if (d.ok && performance.now() - d.t < 450) {
        const pg = annot.pageDerniere;
        if (pg !== null && pg !== page) route.aller(`/page/${pg}`); // l'action à annuler est sur une autre page : on y va d'abord
        else annot.annuler();
      }
    }
  }

  function debut(e: PointerEvent) {
    if (dessinable && e.pointerType === 'touch' && !depart.has(e.pointerId)) depart.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dessinable && suivreDoigts(e)) return;
    if (!dessinable || pointeur !== -1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    pointeur = e.pointerId;
    svg!.setPointerCapture(e.pointerId);
    const p = point(e);
    if (annot.outil === 'gomme') { aEffacer = new Set(); passerGomme(p); } else { enCours = [p]; figee = null; ancre = p; armerForme(); }
    e.preventDefault();
  }
  function passerGomme(p: Pt) {
    let neuf: Set<string> | null = null;
    for (const t of traits) if (!aEffacer.has(t.id) && touche(t, p.x, p.y, rayonGomme)) { neuf ??= new Set(aEffacer); neuf.add(t.id); }
    if (neuf) aEffacer = neuf;
  }
  function bouge(e: PointerEvent) {
    const d0 = depart.get(e.pointerId);
    if (duo && d0 && Math.hypot(e.clientX - d0.x, e.clientY - d0.y) > 14) duo.ok = false; // les doigts bougent : zoom ou geste, pas un toucher
    if (e.pointerId !== pointeur) return;
    const evts = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    for (const ev of evts.length ? evts : [e]) {
      const p = point(ev);
      if (annot.outil === 'gomme') passerGomme(p);
      else if (enCours) {
        const d = enCours[enCours.length - 1];
        if (annot.outil === 'surligneur') { enCours = [enCours[0], p]; }
        else if (figee) {
          // Forme déjà nette : une droite suit encore le doigt (pour choisir où elle s'arrête), une ellipse reste telle quelle.
          if (figee.type === 'ligne') figee = { type: 'ligne', points: droit([enCours[0].x, enCours[0].y, p.x, p.y]) };
        } else if (Math.hypot(p.x - d.x, p.y - d.y) > 0.0015) {
          enCours = [...enCours, p];
          if (!ancre || Math.hypot(p.x - ancre.x, p.y - ancre.y) > 0.008) { ancre = p; armerForme(); }
        }
      }
    }
  }
  /** Versets dont un mot est touché par le surlignage (références seulement ; sert à la liste « passages surlignés »). */
  function versetsTouches(a: Pt, b: Pt, demiLarg: number): string[] {
    const pas = 48, vs = new Set<string>();
    const mots = [...(hote?.querySelectorAll<HTMLElement>('.mot[data-verset]') ?? [])].map((m) => ({ v: m.dataset.verset!, r: m.getBoundingClientRect() }));
    const marge = Math.max(2, demiLarg * 0.15);
    for (let i = 0; i <= pas; i++) {
      const x = a.cx + ((b.cx - a.cx) * i) / pas, y = a.cy + ((b.cy - a.cy) * i) / pas;
      for (const m of mots) if (x >= m.r.left - 1 && x <= m.r.right + 1 && y >= m.r.top - marge && y <= m.r.bottom + marge) vs.add(m.v);
    }
    return [...vs];
  }
  function fin(e: PointerEvent) {
    finDoigt(e, e.type === 'pointercancel');
    if (e.pointerId !== pointeur) return;
    clearTimeout(attente);
    pointeur = -1;
    if (annot.outil === 'gomme') {
      if (aEffacer.size) annot.effacer(page, [...aEffacer]);
      aEffacer = new Set();
    } else if (enCours && (e.type === 'pointerup')) {
      const pts = enCours;
      const outil = annot.outil as 'stylo' | 'feutre' | 'surligneur';
      const t = fabriquerTrait({ outil, couleur: annot.couleur, niveau: annot.niveau, points: figee?.points ?? pts.flatMap((p) => [p.x, p.y]), net: !!figee });
      if (outil === 'surligneur') {
        if (Math.hypot(t.p[2] - t.p[0], t.p[3] - t.p[1]) < 0.01) { enCours = null; return; } // simple appui : pas de trait
        const a = pts[0], b = pts[pts.length - 1];
        const fixe: Pt = { ...b, cx: t.p[2] === t.p[0] ? a.cx : b.cx, cy: t.p[3] === t.p[1] ? a.cy : b.cy };
        const vs = versetsTouches(a, fixe, (t.e / cadre.l) * svg!.getBoundingClientRect().width / 2);
        if (vs.length) t.vs = vs;
      }
      annot.ajouter(page, t);
    }
    enCours = null; figee = null;
  }
  function annule(e: PointerEvent) { finDoigt(e, true); if (e.pointerId === pointeur) { clearTimeout(attente); pointeur = -1; enCours = null; figee = null; aEffacer = new Set(); } }

  const apercu = $derived.by((): Trait | null => {
    if (!enCours || annot.outil === 'gomme') return null;
    try { return fabriquerTrait({ outil: annot.outil as 'stylo' | 'feutre' | 'surligneur', couleur: annot.couleur, niveau: annot.niveau, points: figee?.points ?? enCours.flatMap((p) => [p.x, p.y]), net: !!figee }); } catch { return null; }
  });
  const ordre = $derived([...traits.filter((t) => t.o === 'surligneur'), ...traits.filter((t) => t.o !== 'surligneur')]);
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<svg bind:this={svg} class="couche" class:actif={dessinable} class:gomme={annot.actif && annot.outil === 'gomme'} class:masquee={!annot.actif}
     viewBox={`${cadre.x} ${cadre.y} ${cadre.l} ${cadre.h}`} preserveAspectRatio="none" aria-hidden="true"
     onpointerdown={debut} onpointermove={bouge} onpointerup={fin} onpointercancel={annule} onlostpointercapture={(e) => { if (e.pointerId === pointeur) annule(e); }}>
  {#each ordre as t (t.id)}
    <path d={chemin(t)} fill="none" stroke={t.c} stroke-width={t.e} stroke-linecap={t.o === 'surligneur' ? 'butt' : 'round'} stroke-linejoin="round"
          class={t.o} class:efface={aEffacer.has(t.id)} />
  {/each}
  {#if apercu}<path d={chemin(apercu)} fill="none" stroke={apercu.c} stroke-width={apercu.e} stroke-linecap={apercu.o === 'surligneur' ? 'butt' : 'round'} stroke-linejoin="round" class={apercu.o} />{/if}
</svg>

<style>
  /* La couche déborde de la page dans les marges (valeur posée par le lecteur) ; elle ne gêne rien tant que le mode Annotation est fermé. */
  .couche { position: absolute; top: calc(-1 * var(--marge-annot, 0px)); bottom: calc(-1 * var(--marge-annot, 0px)); left: calc(-1 * var(--marge-annot, 0px)); right: calc(-1 * var(--marge-annot, 0px));
            width: calc(100% + 2 * var(--marge-annot, 0px)); height: calc(100% + 2 * var(--marge-annot, 0px)); overflow: visible; pointer-events: none; z-index: 2; }
  .couche.masquee { display: none; }
  /* Un doigt dessine ; deux doigts zooment (pincer). Le défilement se fait avec l'outil « Main ». */
  .couche.actif { pointer-events: auto; touch-action: pinch-zoom; cursor: crosshair; -webkit-user-select: none; user-select: none; }
  .couche.gomme { cursor: cell; }
  .surligneur { opacity: .4; }
  .efface { opacity: .2; }
</style>
