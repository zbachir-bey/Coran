<script lang="ts">
  // Couche transparente posée sur la page du mushaf : montre les traits de la personne et, en mode Annotation, les dessine.
  // Le texte du Coran n'est jamais touché : les traits sont une couche à part, effaçable à part.
  import { annot } from '../lib/annotations.svelte';
  import { chemin, fabriquerTrait, touche, type Trait } from '../lib/annotations';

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
  const rayonGomme = 0.022;

  function debut(e: PointerEvent) {
    if (!dessinable || pointeur !== -1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    pointeur = e.pointerId;
    svg!.setPointerCapture(e.pointerId);
    const p = point(e);
    if (annot.outil === 'gomme') { aEffacer = new Set(); passerGomme(p); } else enCours = [p];
    e.preventDefault();
  }
  function passerGomme(p: Pt) {
    let neuf: Set<string> | null = null;
    for (const t of traits) if (!aEffacer.has(t.id) && touche(t, p.x, p.y, rayonGomme)) { neuf ??= new Set(aEffacer); neuf.add(t.id); }
    if (neuf) aEffacer = neuf;
  }
  function bouge(e: PointerEvent) {
    if (e.pointerId !== pointeur) return;
    const evts = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
    for (const ev of evts.length ? evts : [e]) {
      const p = point(ev);
      if (annot.outil === 'gomme') passerGomme(p);
      else if (enCours) {
        const d = enCours[enCours.length - 1];
        if (annot.outil === 'surligneur') { enCours = [enCours[0], p]; }
        else if (Math.hypot(p.x - d.x, p.y - d.y) > 0.0015) enCours = [...enCours, p];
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
    if (e.pointerId !== pointeur) return;
    pointeur = -1;
    if (annot.outil === 'gomme') {
      if (aEffacer.size) annot.effacer(page, [...aEffacer]);
      aEffacer = new Set();
    } else if (enCours && (e.type === 'pointerup')) {
      const pts = enCours;
      const outil = annot.outil as 'stylo' | 'feutre' | 'surligneur';
      const t = fabriquerTrait({ outil, couleur: annot.couleur, niveau: annot.niveau, points: pts.flatMap((p) => [p.x, p.y]) });
      if (outil === 'surligneur') {
        if (Math.hypot(t.p[2] - t.p[0], t.p[3] - t.p[1]) < 0.01) { enCours = null; return; } // simple appui : pas de trait
        const a = pts[0], b = pts[pts.length - 1];
        const fixe: Pt = { ...b, cx: t.p[2] === t.p[0] ? a.cx : b.cx, cy: t.p[3] === t.p[1] ? a.cy : b.cy };
        const vs = versetsTouches(a, fixe, (t.e / cadre.l) * svg!.getBoundingClientRect().width / 2);
        if (vs.length) t.vs = vs;
      }
      annot.ajouter(page, t);
    }
    enCours = null;
  }
  function annule(e: PointerEvent) { if (e.pointerId === pointeur) { pointeur = -1; enCours = null; aEffacer = new Set(); } }

  const apercu = $derived.by((): Trait | null => {
    if (!enCours || annot.outil === 'gomme') return null;
    try { return fabriquerTrait({ outil: annot.outil as 'stylo' | 'feutre' | 'surligneur', couleur: annot.couleur, niveau: annot.niveau, points: enCours.flatMap((p) => [p.x, p.y]) }); } catch { return null; }
  });
  const ordre = $derived([...traits.filter((t) => t.o === 'surligneur'), ...traits.filter((t) => t.o !== 'surligneur')]);
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<svg bind:this={svg} class="couche" class:actif={dessinable} class:gomme={annot.actif && annot.outil === 'gomme'} class:masquee={!annot.visibles && !annot.actif}
     viewBox={`${cadre.x} ${cadre.y} ${cadre.l} ${cadre.h}`} preserveAspectRatio="none" aria-hidden="true"
     onpointerdown={debut} onpointermove={bouge} onpointerup={fin} onpointercancel={annule} onlostpointercapture={annule}>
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
