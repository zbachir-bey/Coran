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
  const avecEpaisseur = $derived(annot.outil === 'stylo' || annot.outil === 'feutre' || annot.outil === 'surligneur');
</script>

<div class="barre-annot verre" role="toolbar" aria-label="Outils d'annotation">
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
</div>

<style>
  .barre-annot { position: fixed; z-index: 10; left: 50%; transform: translateX(-50%); bottom: calc(var(--barre-h) + .1rem + var(--decalage, 0rem));
                 width: min(calc(100% - 1.2rem), 640px); padding: .35rem .4rem; border-radius: var(--r-grand); display: grid; gap: .2rem; }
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
