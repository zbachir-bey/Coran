<script lang="ts">
  // Barre d'outils du mode Annotation : main (défiler), stylo, feutre, surligneur, gomme ; couleurs, épaisseur ; annuler / rétablir ; page précédente / suivante.
  import Icone from './Icone.svelte';
  import { annot, type OutilAnnot } from '../lib/annotations.svelte';
  import { COULEURS } from '../lib/annotations';

  let { page, aller, onfermer }: { page: number; aller: (n: number) => void; onfermer: () => void } = $props();
  const OUTILS: { id: OutilAnnot; nom: string; icone: 'main' | 'stylo' | 'feutre' | 'surligneur' | 'gomme' }[] = [
    { id: 'main', nom: 'Main : faire défiler la page sans dessiner', icone: 'main' },
    { id: 'stylo', nom: 'Stylo fin', icone: 'stylo' },
    { id: 'feutre', nom: 'Feutre', icone: 'feutre' },
    { id: 'surligneur', nom: 'Surligneur (trait droit)', icone: 'surligneur' },
    { id: 'gomme', nom: 'Gomme : efface seulement tes traits', icone: 'gomme' },
  ];
  const NOMS_COULEURS: Record<string, string> = { '#ff3b30': 'Rouge', '#ff9500': 'Orange', '#ffd60a': 'Jaune', '#34c759': 'Vert', '#0a84ff': 'Bleu', '#af52de': 'Violet' };
  const NIVEAUX = ['Fin', 'Moyen', 'Large'];
  const nbTraits = $derived(annot.traits(page).length);
  let confirmer = $state(false);
  let minuteur: ReturnType<typeof setTimeout>;
  function toutEffacer() {
    if (!confirmer) { confirmer = true; clearTimeout(minuteur); minuteur = setTimeout(() => (confirmer = false), 3500); return; }
    confirmer = false; annot.effacerPage(page);
  }
  let boite = $state<HTMLElement>();
  // Déplacement : le centre de la barre suit le doigt (en part de l'écran), borné pour qu'elle reste entièrement visible.
  let tire: { dx: number; dy: number; x0: number; y0: number; bouge: boolean } | null = null;
  function debutDeplacement(e: PointerEvent) {
    if (!boite || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const r = boite.getBoundingClientRect();
    tire = { dx: e.clientX - (r.left + r.width / 2), dy: e.clientY - (r.top + r.height / 2), x0: e.clientX, y0: e.clientY, bouge: false };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    e.preventDefault();
  }
  function deplacer(e: PointerEvent) {
    if (!tire || !boite) return;
    if (!tire.bouge && Math.hypot(e.clientX - tire.x0, e.clientY - tire.y0) < 6) return;
    tire.bouge = true;
    const r = boite.getBoundingClientRect(), mx = r.width / 2 / innerWidth, my = r.height / 2 / innerHeight;
    const x = Math.min(1 - mx, Math.max(mx, (e.clientX - tire.dx) / innerWidth));
    const y = Math.min(1 - my, Math.max(my, (e.clientY - tire.dy) / innerHeight));
    annot.barrePos = { x, y };
  }
  function finDeplacement(e: PointerEvent, rouvrir: boolean) {
    const t = tire; tire = null;
    if (!t) return;
    if (t.bouge) annot.placerBarre(annot.barrePos);
    else if (rouvrir && e.type === 'pointerup') annot.reduireBarre(false); // simple toucher sur la bulle : on la rouvre
  }
  // Après un changement de taille (rotation, barre rouverte), une barre déplacée est ramenée entièrement dans l'écran.
  function serrer() {
    if (!annot.barrePos || !boite) return;
    const r = boite.getBoundingClientRect(), mx = r.width / 2 / innerWidth, my = r.height / 2 / innerHeight;
    const x = Math.min(1 - mx, Math.max(mx, annot.barrePos.x)), y = Math.min(1 - my, Math.max(my, annot.barrePos.y));
    if (x !== annot.barrePos.x || y !== annot.barrePos.y) annot.placerBarre({ x, y });
  }
  $effect(() => {
    annot.barreReduite;
    queueMicrotask(serrer);
    addEventListener('resize', serrer);
    return () => removeEventListener('resize', serrer);
  });
  const avecEpaisseur = $derived(annot.outil === 'stylo' || annot.outil === 'feutre' || annot.outil === 'surligneur');
</script>

<!-- La barre se déplace en tirant sur la poignée (ou sur la bulle) et se réduit en bulle pour libérer la page. -->
<div class="barre-annot verre" class:bulle={annot.barreReduite} class:libre={!!annot.barrePos} bind:this={boite}
     style:left={annot.barrePos ? `${annot.barrePos.x * 100}%` : null} style:top={annot.barrePos ? `${annot.barrePos.y * 100}%` : null}
     role="toolbar" aria-label="Outils d'annotation">
  {#if annot.barreReduite}
    <button class="rond-bulle" aria-label="Rouvrir la barre d'outils d'annotation (tire pour la déplacer)" onpointerdown={debutDeplacement} onpointermove={deplacer} onpointerup={(e) => finDeplacement(e, true)} onpointercancel={(e) => finDeplacement(e, false)}>
      <Icone nom={annot.outil === 'main' ? 'main' : annot.outil === 'gomme' ? 'gomme' : annot.outil} taille={24} />
      {#if annot.outil !== 'main' && annot.outil !== 'gomme'}<span class="pastille" style:background={annot.couleur}></span>{/if}
    </button>
  {:else}
  <div class="entete">
    <span class="poignee" role="separator" aria-label="Déplacer la barre : tire ici" title="Tire pour déplacer la barre" onpointerdown={debutDeplacement} onpointermove={deplacer} onpointerup={(e) => finDeplacement(e, false)} onpointercancel={(e) => finDeplacement(e, false)}><span></span></span>
    <button class="outil petit" aria-label="Réduire la barre en bulle" onclick={() => { annot.reduireBarre(true); annot.placerBarre(annot.barrePos); }}><Icone nom="moins" taille={20} /></button>
  </div>
  <div class="rang">
    {#each OUTILS as o (o.id)}
      <button class="outil" class:actif={annot.outil === o.id} aria-pressed={annot.outil === o.id} aria-label={o.nom} title={o.nom} onclick={() => annot.choisirOutil(o.id)}><Icone nom={o.icone} taille={22} /></button>
    {/each}
    <button class="outil fermer" aria-label="Terminer l'annotation" onclick={onfermer}><Icone nom="coche" taille={22} /></button>
  </div>
  <div class="rang">
    {#each COULEURS as c (c)}
      <button class="couleur" class:actif={annot.couleur === c && annot.outil !== 'gomme' && annot.outil !== 'main'} style:background={c} aria-label={NOMS_COULEURS[c]} aria-pressed={annot.couleur === c} onclick={() => annot.choisirCouleur(c)}></button>
    {/each}
    <span class="sep"></span>
    {#if avecEpaisseur}
      {#each NIVEAUX as n, i (n)}
        <button class="niveau" class:actif={annot.niveau === i} aria-label={`Épaisseur : ${n}`} aria-pressed={annot.niveau === i} onclick={() => annot.choisirNiveau(i)}><span style:height={`${[2, 4, 8][i]}px`}></span></button>
      {/each}
    {/if}
  </div>
  <div class="rang bas">
    <button class="pilule" disabled={!annot.peutAnnuler} aria-label="Annuler (ou toucher bref à deux doigts)" onclick={() => { const p = annot.pageDerniere; if (p !== null && p !== page) aller(p); else annot.annuler(); }}><Icone nom="annuler" taille={20} /><span>Annuler</span></button>
    <button class="pilule" disabled={!annot.peutRefaire} aria-label="Rétablir" onclick={() => { const p = annot.refaire(); if (p && p !== page) aller(p); }}><Icone nom="refaire" taille={20} /><span>Rétablir</span></button>
    <button class="outil petit" class:alerte={confirmer} disabled={!nbTraits} aria-label={confirmer ? 'Confirmer : effacer tous tes traits de cette page' : 'Effacer tous tes traits de cette page'} onclick={toutEffacer}>
      {#if confirmer}<span class="oui">Effacer ?</span>{:else}<Icone nom="corbeille" taille={19} />{/if}
    </button>
    <span class="espace"></span>
    <button class="outil petit" disabled={page >= 604} aria-label="Page suivante" onclick={() => aller(page + 1)}><Icone nom="precedent" taille={20} /></button>
    <button class="outil petit" disabled={page <= 1} aria-label="Page précédente" onclick={() => aller(page - 1)}><Icone nom="suivant" taille={20} /></button>
  </div>
  {/if}
</div>

<style>
  .barre-annot { position: fixed; z-index: 10; left: 50%; transform: translateX(-50%); bottom: calc(var(--barre-h) + .1rem + var(--decalage, 0rem));
                 width: min(calc(100% - 1.2rem), 640px); padding: .35rem .4rem; border-radius: var(--r-grand); display: grid; gap: .2rem; }
  .barre-annot.libre { bottom: auto; transform: translate(-50%, -50%); }
  .barre-annot.bulle { width: auto; padding: .25rem; border-radius: 50%; }
  .barre-annot.bulle:not(.libre) { left: auto; right: .8rem; transform: none; bottom: calc(var(--barre-h) + .8rem + var(--decalage, 0rem)); }
  .entete { display: flex; align-items: center; justify-content: space-between; margin-bottom: -.1rem; }
  .poignee { flex: 1; display: flex; justify-content: center; align-items: center; min-height: 34px; cursor: grab; touch-action: none; }
  .poignee span { width: 44px; height: 5px; border-radius: 99px; background: var(--discret); opacity: .7; }
  .rond-bulle { position: relative; width: 52px; height: 52px; min-height: 52px; padding: 0; border-radius: 50%; border: 0; background: var(--accent); color: var(--fond); display: inline-flex; align-items: center; justify-content: center; touch-action: none; cursor: grab; }
  .pastille { position: absolute; right: 4px; bottom: 4px; width: 14px; height: 14px; border-radius: 50%; border: 2px solid var(--fond); }
  .rang { min-width: 0; display: flex; align-items: center; justify-content: center; gap: .15rem; }
  .sep { width: 1px; align-self: stretch; margin: .3rem .25rem; background: var(--bord); }
  .espace { flex: 1; }
  .pilule { display: inline-flex; align-items: center; gap: .35rem; min-height: 42px; padding: 0 .8rem; border-radius: var(--r-pilule); border: 1.5px solid var(--accent); background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--texte); font-weight: 600; font-size: .9rem; }
  .pilule:disabled { opacity: .35; border-color: var(--bord); background: transparent; }
  .rang.bas { gap: .3rem; }
  .rang.bas { border-top: 1px solid var(--bord); padding-top: .15rem; }
  .outil { width: 44px; height: 44px; min-height: 44px; padding: 0; border-radius: 50%; border: 0; background: transparent; color: var(--texte); display: inline-flex; align-items: center; justify-content: center; }
  .outil.petit { width: 40px; height: 40px; min-height: 40px; }
  .outil.actif { background: var(--accent); color: var(--fond); }
  .outil.fermer { background: color-mix(in srgb, var(--accent) 22%, transparent); color: var(--accent); margin-left: auto; }
  .outil:disabled { opacity: .35; }
  .outil.alerte { width: auto; padding: 0 .6rem; border-radius: var(--r-pilule); background: var(--alerte); color: #fff; }
  .oui { font-size: .8rem; font-weight: 600; white-space: nowrap; }
  .couleur { width: 28px; height: 28px; min-height: 28px; padding: 0; margin: 8px 3px; border-radius: 50%; border: 2px solid transparent; box-shadow: 0 0 0 1px var(--bord); }
  .couleur.actif { border-color: var(--fond); box-shadow: 0 0 0 2.5px var(--texte); }
  .niveau { width: 38px; height: 38px; min-height: 38px; padding: 0; border-radius: 10px; border: 1px solid var(--bord); background: transparent; display: inline-flex; align-items: center; justify-content: center; }
  .niveau span { width: 22px; border-radius: 99px; background: var(--texte); }
  .niveau.actif { border-color: var(--accent); background: color-mix(in srgb, var(--accent) 18%, transparent); }
  .niveau + .niveau { margin-left: 2px; }
  @media (max-width: 440px) { .outil { width: 38px; height: 38px; min-height: 38px; } .outil.petit { width: 38px; height: 38px; } .rang:not(.bas) { gap: 0; } .pilule { padding: 0 .6rem; font-size: .85rem; } .sep { margin-inline: .15rem; } .niveau { width: 34px; height: 34px; min-height: 34px; } .couleur { width: 26px; height: 26px; min-height: 26px; margin-inline: 4px; } }
</style>
