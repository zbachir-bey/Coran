<script lang="ts">
  // Couche transparente posée sur la page du mushaf : montre les traits de la personne et, en mode Annotation, les dessine.
  // Le texte du Coran n'est jamais touché : les traits sont une couche à part, effaçable à part.
  import { annot } from '../lib/annotations.svelte';
  import { route } from '../lib/route.svelte';
  import { chemin, fabriquerTrait, touche, reconnaitreForme, droit, type Trait } from '../lib/annotations';

  let { page, hote }: { page: number; hote: HTMLElement | undefined } = $props();
  let zone = $state<HTMLElement>();
  // Tout est mesuré sur un seul repère : la page elle-même (« hote »). 1 unité = sa largeur, y vers le bas. Les traits des marges sortent simplement de l'image (overflow visible).
  let hauteur = $state(1.5); // hauteur de la page en largeurs de page
  const traits = $derived(annot.traits(page));
  const dessinable = $derived(annot.actif && annot.outil !== 'main');

  function mesurer() {
    if (!hote) return;
    const r = hote.getBoundingClientRect();
    if (r.width > 0) hauteur = r.height / r.width;
  }
  // Rotation de l'écran : la mise en page se fait en plusieurs temps, on remesure après chaque étape.
  $effect(() => {
    if (!hote) return;
    mesurer();
    const o = new ResizeObserver(mesurer);
    o.observe(hote);
    let t1: ReturnType<typeof setTimeout>, t2: ReturnType<typeof setTimeout>;
    const apres = () => { mesurer(); requestAnimationFrame(mesurer); clearTimeout(t1); clearTimeout(t2); t1 = setTimeout(mesurer, 250); t2 = setTimeout(mesurer, 800); };
    addEventListener('resize', apres); addEventListener('orientationchange', apres); visualViewport?.addEventListener('resize', apres);
    document.fonts?.ready.then(mesurer);
    return () => { o.disconnect(); clearTimeout(t1); clearTimeout(t2); removeEventListener('resize', apres); removeEventListener('orientationchange', apres); visualViewport?.removeEventListener('resize', apres); };
  });
  $effect(() => { annot.actif; hote; queueMicrotask(mesurer); });

  type Pt = { x: number; y: number; cx: number; cy: number };
  const point = (e: PointerEvent): Pt => {
    const r = hote!.getBoundingClientRect();
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.width, cx: e.clientX, cy: e.clientY };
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
      if (pointeur !== -1) { try { zone!.releasePointerCapture(pointeur); } catch { /* déjà relâché */ } pointeur = -1; }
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
    zone!.setPointerCapture(e.pointerId);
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
        const vs = versetsTouches(a, fixe, t.e * hote!.getBoundingClientRect().width / 2);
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

<svg class="traits" class:masquee={!annot.actif} viewBox={`0 0 1 ${hauteur}`} preserveAspectRatio="none" aria-hidden="true">
  {#each ordre as t (t.id)}
    <path d={chemin(t)} fill="none" stroke={t.c} stroke-width={t.e} stroke-linecap={t.o === 'surligneur' ? 'butt' : 'round'} stroke-linejoin="round"
          class={t.o} class:efface={aEffacer.has(t.id)} />
  {/each}
  {#if apercu}<path d={chemin(apercu)} fill="none" stroke={apercu.c} stroke-width={apercu.e} stroke-linecap={apercu.o === 'surligneur' ? 'butt' : 'round'} stroke-linejoin="round" class={apercu.o} />{/if}
</svg>
<!-- Zone qui reçoit le doigt : elle déborde de la page dans les marges. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div bind:this={zone} class="zone" class:actif={dessinable} class:gomme={annot.actif && annot.outil === 'gomme'} aria-hidden="true"
     onpointerdown={debut} onpointermove={bouge} onpointerup={fin} onpointercancel={annule} onlostpointercapture={(e) => { if (e.pointerId === pointeur) annule(e); }}></div>

<style>
  .traits { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; pointer-events: none; z-index: 2; }
  .traits.masquee { display: none; }
  .zone { position: absolute; z-index: 3; top: calc(-1 * var(--marge-annot, 0px)); bottom: calc(-1 * var(--marge-annot, 0px)); left: calc(-1 * var(--marge-annot, 0px)); right: calc(-1 * var(--marge-annot, 0px)); pointer-events: none; }
  /* Un doigt dessine ; deux doigts zooment (pincer). Le défilement se fait avec l'outil « Main ». */
  .zone.actif { pointer-events: auto; touch-action: pinch-zoom; cursor: crosshair; -webkit-user-select: none; user-select: none; }
  .zone.gomme { cursor: cell; }
  .surligneur { opacity: .4; }
  .efface { opacity: .2; }
</style>
