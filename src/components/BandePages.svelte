<script lang="ts">
  import Icone from './Icone.svelte';

  // Sélecteur de pages en bas du lecteur : une bande de pages numérotées dont la page
  // courante est encadrée. Le sens de la bande est celui du mushaf : la page 1 est à droite.
  let { page, aller, masquee = false }: { page: number; aller: (n: number) => void; masquee?: boolean } = $props();
  const pages = Array.from({ length: 604 }, (_, i) => i + 1);
  let bande = $state<HTMLElement | null>(null);
  // La page courante reste au centre de la bande (sans animation au premier affichage).
  let premiere = true;
  $effect(() => {
    page; const b = bande;
    if (!b) return;
    const el = b.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el) return;
    el.scrollIntoView({ inline: 'center', block: 'nearest', behavior: premiere || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    premiere = false;
  });
  // Flèches des deux côtés : la bande avance d'environ six pages à chaque appui (+1 = vers la droite, pages précédentes).
  function defiler(sens: 1 | -1) { bande?.scrollBy({ left: sens * 6 * 51, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' }); }
  // À la souris, la molette (verticale) fait défiler la bande sur le côté ; vers le bas = pages suivantes (vers la gauche).
  function molette(el: HTMLElement) {
    const f = (e: WheelEvent) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { e.preventDefault(); el.scrollBy({ left: -e.deltaY }); } };
    el.addEventListener('wheel', f, { passive: false });
    return { destroy: () => el.removeEventListener('wheel', f) };
  }
</script>

<div class="barre-pages verre" class:masquee role="group" aria-label="Pages">
  <div class="ligne" dir="rtl">
    <button class="rond" aria-label="Revenir au début (page 1)" disabled={page <= 1} onclick={() => aller(1)}><span class="miroir"><Icone nom="debut" taille={20} /></span></button>
    <div class="bande" dir="rtl" bind:this={bande} use:molette>
      {#each pages as n (n)}
        <button class="vignette" class:courante={n === page} aria-label={`Page ${n}`} aria-current={n === page ? 'page' : undefined} onclick={() => aller(n)}><span>{n}</span></button>
      {/each}
    </div>
    <button class="rond" aria-label="Pages suivantes" onclick={() => defiler(-1)}><Icone nom="precedent" taille={22} /></button>
  </div>
</div>

<style>
  .barre-pages { position: fixed; z-index: 9; left: 50%; transform: translateX(-50%); bottom: calc(var(--barre-h) + .1rem + var(--decalage, 0rem));
                 width: min(calc(100% - 1.2rem), 640px); padding: .35rem .4rem .4rem; border-radius: var(--r-grand);
                 transition: transform var(--duree) var(--courbe), opacity var(--duree), visibility 0s; }
  .barre-pages.masquee { transform: translate(-50%, 200%); opacity: 0; visibility: hidden; transition: transform var(--duree) var(--courbe), opacity var(--duree), visibility 0s var(--duree); }
  .ligne { display: flex; align-items: center; gap: .3rem; }
  .rond { flex: none; width: 44px; height: 44px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: transparent; border: 0; color: var(--texte); }
  .miroir { display: inline-flex; transform: scaleX(-1); }
  .rond:disabled { opacity: .35; }
  .bande { flex: 1; min-width: 0; display: flex; gap: .35rem; overflow-x: auto; padding: .25rem .1rem; scrollbar-width: none; overscroll-behavior-x: contain; }
  .bande::-webkit-scrollbar { display: none; }
  .vignette { flex: none; width: 44px; height: 56px; min-height: 56px; padding: 0; border-radius: 6px; border: 1px solid var(--bord); background: color-mix(in srgb, var(--carte) 70%, transparent);
              color: var(--discret); display: inline-flex; align-items: flex-end; justify-content: center; font-size: .75rem; font-variant-numeric: tabular-nums; }
  .vignette span { padding-bottom: 5px; }
  .vignette.courante { border: 2px solid var(--accent); color: var(--texte); font-weight: 700; background: var(--carte); }
</style>
