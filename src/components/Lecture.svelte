<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { untrack } from 'svelte';
  import { route } from '../lib/route.svelte';
  import { barres } from '../lib/barres.svelte';
  import { tuto } from '../lib/tuto.svelte';
  import { annot } from '../lib/annotations.svelte';
  import { chargerIndexVersets, chargerJson, type IndexVersets } from '../lib/donnees';
  import Icone from './Icone.svelte';
  import Interrupteur from './Interrupteur.svelte';
  import Navigation from './Navigation.svelte';
  import PageMushaf from './PageMushaf.svelte';
  import CoucheAnnotation from './CoucheAnnotation.svelte';
  import BarreAnnotation from './BarreAnnotation.svelte';
  import PageVersets from './PageVersets.svelte';
  import PageLivre from './PageLivre.svelte';
  import DefilementTawbah from './DefilementTawbah.svelte';
  import InfoMot from './InfoMot.svelte';
  import Legende from './Legende.svelte';
  import Progression from './Progression.svelte';
  import BandePages from './BandePages.svelte';
  import type { Selection } from '../lib/selection';

  let { page }: { page: number } = $props();
  let selection = $state<Selection | null>(null);
  // Nom de la sourate de la page, affiché dans l'en-tête (la dernière dont le début est à cette page ou avant).
  let listeSourates = $state<{ nom: string; page: number }[]>([]);
  $effect(() => { chargerJson<{ nom: string; page: number }[]>('sourates.json').then((d) => { if (d) listeSourates = d; }); });
  const nomSourate = $derived.by(() => { let r = ''; for (const x of listeSourates) { if (x.page <= page) r = x.nom.split(' · ')[0]; else break; } return r; });
  $effect(() => { etat.noterPage(page); selection = null; });
  $effect(() => { etat.mode; etat.affichage; selection = null; });
  // Le détail s'affiche en bas : on remonte le mot touché pour qu'il reste visible au-dessus.
  $effect(() => {
    if (selection?.type !== 'mot') return;
    const { v, i } = selection.mot;
    document.querySelector(`.mot[data-verset="${v}"][data-pos="${i}"]`)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  // Arrivée depuis un exemple de règle (#/page/N?mot=s:v:i) : on met le mot en évidence quelques secondes.
  $effect(() => {
    const cle = route.mot;
    if (!cle) return;
    const [s, v, i] = cle.split(':');
    let essais = 0;
    const t = setInterval(() => {
      const el = document.querySelector(`.mot[data-verset="${s}:${v}"][data-pos="${i}"]`);
      if (el) {
        clearInterval(t);
        el.scrollIntoView({ block: 'center' });
        el.classList.add('exemple');
        setTimeout(() => el.classList.remove('exemple'), 5000);
      } else if (++essais > 40) clearInterval(t);
    }, 150);
    return () => clearInterval(t);
  });
  const aller = (n: number) => { if (n >= 1 && n <= 604) { sens = n > page ? 1 : -1; route.aller(`/page/${n}`); } };

  // Versets de la page (d'après l'index du Coran) : sert à marquer toute la page « connue » pour la progression de l'accueil.
  let index = $state<IndexVersets | null>(null);
  $effect(() => { chargerIndexVersets().then((d) => (index = d)); });
  const clesPage = $derived(index ? index.cles.filter((_, k) => index!.page[k] === page) : []);
  const pageConnue = $derived(clesPage.length > 0 && clesPage.every((c) => etat.connaitVerset(c)));

  // --- Mode Annotation : on dessine par-dessus la page (jamais sur le texte lui-même) ---
  // Mode désactivé : aucun trait affiché. Activé : la page s'affiche avec des marges pour écrire autour.
  let hote = $state<HTMLElement>();
  const annotable = $derived(etat.affichage === 'mushaf');
  $effect(() => { if (!annotable) annot.actif = false; });
  const avecMarges = $derived(annotable && annot.actif);
  const basculerAnnotation = () => { annot.actif = !annot.actif; selection = null; panneau = null; };

  // --- Grand écran avec souris ---
  // Un clic dans le vide à droite = page suivante, à gauche = page précédente ;
  // les flèches du clavier font de même ; les barres se masquent d'elles-mêmes quand la souris ne bouge plus.
  const pc = matchMedia('(min-width: 900px) and (hover: hover)');
  const feuilletable = $derived(pc.matches && (etat.affichage === 'mushaf' || etat.affichage === 'livre'));
  let sens = $state(1); // sens du dernier changement de page : sert à l'animation du feuillet
  let precedente = untrack(() => page);
  $effect(() => { sens = page >= precedente ? 1 : -1; precedente = page; });
  // Passage d'une page à l'autre : un glissement court et fluide (la page qui part et celle qui arrive se croisent). Pas d'imitation de livre.
  function glisser(noeud: Element, { sens: dir, entree }: { sens: number; entree: boolean }) {
    const duree = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 280;
    const decalage = 36 * dir * (entree ? 1 : -1);
    return {
      duration: duree,
      easing: (t: number) => 1 - (1 - t) ** 3,
      css: (t: number, u: number) => `transform: translateX(${u * decalage}px); opacity: ${t};`,
    };
  }
  function clavier(e: KeyboardEvent) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if ((e.target as Element)?.closest?.('input, select, textarea')) return;
    if (e.key === 'ArrowLeft') aller(page + 1); // le mushaf se lit de droite à gauche
    else if (e.key === 'ArrowRight') aller(page - 1);
  }
  $effect(() => {
    addEventListener('keydown', clavier);
    return () => removeEventListener('keydown', clavier);
  });
  $effect(() => {
    if (!pc.matches) return;
    let t: ReturnType<typeof setTimeout>;
    const bouger = () => { barres.visibles = true; clearTimeout(t); t = setTimeout(() => { if (!panneau && !selection) barres.visibles = false; }, 3500); };
    addEventListener('mousemove', bouger);
    bouger();
    return () => { removeEventListener('mousemove', bouger); clearTimeout(t); };
  });

  // --- Balayage (téléphone) : vers la gauche = page suivante, vers la droite = page précédente ---
  // Livre Tawbah sur téléphone : une feuille à la fois, l'arabe puis le français de la même page, puis la page suivante.
  let coteLivre = $state<'arabe' | 'francais'>('arabe');
  const deuxCotes = matchMedia('(min-width: 900px)');
  function feuilleSuivante(dir: 1 | -1) {
    if (etat.affichage === 'livre' && !deuxCotes.matches) {
      if (dir > 0) { if (coteLivre === 'arabe') coteLivre = 'francais'; else if (page < 604) { coteLivre = 'arabe'; aller(page + 1); } }
      else if (coteLivre === 'francais') coteLivre = 'arabe';
      else if (page > 1) { coteLivre = 'francais'; aller(page - 1); }
      return;
    }
    aller(page + dir);
  }
  let depart: { x: number; y: number } | null = null;
  function toucheDebut(e: TouchEvent) {
    const cible = e.target as Element;
    depart = null;
    if (e.touches.length !== 1 || selection || panneau || barres.feuille || annot.actif) return;
    if (cible.closest('.panneau, .barre-haut, .barre-pages, .feuille, input, select, textarea')) return;
    const defile = cible.closest<HTMLElement>('.defile');
    if (defile && defile.scrollWidth > defile.clientWidth) return; // image agrandie : le geste fait défiler l'image
    depart = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  }
  function toucheFin(e: TouchEvent) {
    const d = depart; depart = null;
    if (!d || e.changedTouches.length !== 1) return;
    if (getSelection()?.toString()) return; // appui long : sélection de texte en cours
    const dx = e.changedTouches[0].clientX - d.x, dy = e.changedTouches[0].clientY - d.y;
    if (Math.abs(dx) < 60 || Math.abs(dy) > Math.abs(dx) * 0.6) return; // geste court ou plutôt vertical : c'est un défilement
    feuilleSuivante(dx < 0 ? 1 : -1);
  }

  // Panneaux ouverts depuis l'en-tête (un seul à la fois) ; ils se ferment au changement de page.
  let panneau = $state<'aller' | 'reglages' | null>(null);
  const ouvrir = (p: 'aller' | 'reglages') => { panneau = panneau === p ? null : p; };
  $effect(() => { page; panneau = null; });
  // Pendant le tutoriel, une étape peut demander l'ouverture du panneau des réglages.
  $effect(() => { if (tuto.actif) panneau = tuto.courante.panneau ?? null; });
  // Le lecteur est toujours ouvert avec les barres visibles.
  $effect(() => { barres.visibles = true; return () => { barres.visibles = true; }; });
  function toucherVide(e: MouseEvent) {
    const cible = e.target as Element;
    if (cible.closest('.couche, .barre-annot, .mot, button, a, input, select, label, [role="button"], [role="switch"], .panneau, .barre-haut, .barre-pages, .feuille')) return;
    if (getSelection()?.toString()) return; // appui long : sélection de texte en cours
    if (panneau) { panneau = null; return; }
    if (feuilletable && !selection && !annot.actif) { aller(e.clientX > innerWidth / 2 ? page + 1 : page - 1); return; }
    barres.basculer();
  }
</script>

<!-- Lecteur plein écran : un toucher dans le vide masque ou rappelle les barres ; un mot, un bouton ou un lien garde son action. -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div class="lecteur" onclick={toucherVide} ontouchstart={toucheDebut} ontouchend={toucheFin}>
  <header class="barre-haut verre" class:masquee={!barres.visibles}>
    {#if etat.affichage === 'livre' || etat.affichage === 'defilement'}
      <!-- Livre Tawbah : « pages » (page du livre) ou « défilement » (texte versets par versets avec notes) -->
      <span class="capsule" role="group" aria-label="Présentation du livre Tawbah">
        <button class:actif={etat.affichage === 'livre'} aria-pressed={etat.affichage === 'livre'} aria-label="Pages du livre" onclick={() => etat.changerAffichage('livre')}><Icone nom="livre" taille={20} /></button>
        <button class:actif={etat.affichage === 'defilement'} aria-pressed={etat.affichage === 'defilement'} aria-label="Défilement" onclick={() => etat.changerAffichage('defilement')}><Icone nom="defilement" taille={20} /></button>
      </span>
    {/if}
    <button class="titre-page" class:avec-bascule={etat.affichage === 'verset' || (etat.affichage === 'mushaf' && barres.depuisSourate)} aria-expanded={panneau === 'aller'} aria-label="Aller à une sourate, un juz ou une page" onclick={() => ouvrir('aller')}>
      <Icone nom="liste" taille={20} /><span class="nom-s">{nomSourate}</span>{#if nomSourate}<span class="point" aria-hidden="true">·</span>{/if}<span class="num-p">Page {page}</span>
    </button>
    {#if etat.affichage === 'verset'}
      <!-- Ouvert depuis une sourate : « arabe + français » ; un bouton pour ne garder que l'arabe (la page du mushaf) -->
      <button class="bascule" onclick={() => { barres.depuisSourate = true; etat.changerAffichage('mushaf'); }}>Arabe seul</button>
    {:else if etat.affichage === 'mushaf' && barres.depuisSourate}
      <button class="bascule" onclick={() => etat.changerAffichage('verset')}>Arabe + français</button>
    {/if}
    <button class="rond etoile" class:on={etat.estMarquee(page)} aria-pressed={etat.estMarquee(page)}
            aria-label={etat.estMarquee(page) ? 'Retirer le marque-page' : 'Marquer la page'} onclick={() => etat.basculerMarque(page)}>
      <Icone nom="etoile" taille={21} />
    </button>
    {#if annotable}
      <button class="rond" class:on={annot.actif} aria-pressed={annot.actif} aria-label="Annotation : entourer, surligner, écrire autour" onclick={basculerAnnotation}>
        <Icone nom="annoter" taille={21} />
      </button>
    {/if}
    <button class="rond" aria-expanded={panneau === 'reglages'} aria-label="Réglages de lecture" onclick={() => ouvrir('reglages')}>
      <Icone nom="reglages" taille={21} />
    </button>
  </header>

  {#if panneau && barres.visibles}
    <div class="panneau verre" role="dialog" aria-label={panneau === 'aller' ? 'Aller à' : 'Réglages de lecture'}>
      {#if panneau === 'aller'}
        <Navigation {page} />
      {:else}
        <h2>Pendant la lecture</h2>
        <Interrupteur actif={etat.mode === 'tajwid'} libelle="Tajwid" detail="Couleurs des règles ; touche une couleur pour la règle"
                      onchange={(v) => etat.changerMode(v ? 'tajwid' : 'lecture')} />
        <Interrupteur actif={etat.mode === 'vocabulaire'} libelle="Vocabulaire" detail="Mots appris en couleur ; touche un mot pour le sens"
                      onchange={(v) => etat.changerMode(v ? 'vocabulaire' : 'lecture')} />
        <p class="note">Un seul des deux à la fois : les couleurs du tajwid et celles du vocabulaire se mélangeraient.</p>
        {#if annotable}
          <Interrupteur actif={annot.actif} libelle="Annotation" detail="Stylo, feutre, surligneur, gomme ; se combine avec Tajwid ou Vocabulaire"
                        onchange={(v) => { annot.actif = v; selection = null; if (v) panneau = null; }} />
        {/if}
        {#if etat.mode === 'tajwid'}<Legende />{/if}
        {#if etat.mode === 'vocabulaire'}<Progression {page} />{/if}
        <p class="note"><a href="#/signes">Que veulent dire les petits signes au-dessus des mots ?</a></p>
        {#if annotable}
          <h2>Affichage</h2>
          <label class="taille"><span><strong>Taille du texte</strong><small>{Math.round(etat.echelleTexte * 100)} % (utile sur tablette et ordinateur)</small></span>
            <input type="range" min="1" max="1.5" step="0.05" value={etat.echelleTexte} oninput={(e) => etat.changerEchelle(Number(e.currentTarget.value))} /></label>
        {/if}
        {#if clesPage.length}
          <h2>Progression</h2>
          <Interrupteur actif={pageConnue} libelle="Versets de cette page connus" detail={`Marque les ${clesPage.length} versets qui commencent sur cette page`}
                        onchange={(v) => etat.definirVersets(clesPage, v)} />
        {/if}
      {/if}
    </div>
  {/if}

  <section class="corps" class:avec-feuille={selection}>
    <div class="feuillets">
      {#key page}
        <div class="feuillet" class:mushaf={etat.affichage === 'mushaf'} class:marges={avecMarges} style:--echelle={etat.echelleTexte} in:glisser={{ sens, entree: true }} out:glisser={{ sens, entree: false }}>
          {#if etat.affichage === 'mushaf'}<div class="hote" bind:this={hote}><PageMushaf {page} onselection={(s) => (selection = s)} /><CoucheAnnotation {page} {hote} /></div>{:else if etat.affichage === 'livre'}<PageLivre {page} bind:cote={coteLivre} onselection={(s) => (selection = s)} />{:else if etat.affichage === 'defilement'}<DefilementTawbah {page} onselection={(s) => (selection = s)} />{:else}<PageVersets {page} onselection={(s) => (selection = s)} />{/if}
        </div>
      {/key}
    </div>
  </section>

  {#if selection}<InfoMot {selection} {page} onfermer={() => (selection = null)} />{/if}

  {#if annot.actif}<BarreAnnotation {page} {aller} onfermer={() => (annot.actif = false)} />{/if}
  <BandePages {page} {aller} masquee={!barres.visibles || barres.feuille || annot.actif} />
</div>

<style>
  :global(.mot.exemple) { outline: 3px solid var(--accent); outline-offset: 2px; border-radius: 6px; }
  /* Quand on remonte un mot touché, il ne doit pas passer sous l'en-tête. */
  :global(.mot) { scroll-margin-top: 4.6rem; }
  .lecteur { min-height: 100%; padding-top: calc(4.2rem + env(safe-area-inset-top)); }
  .corps { padding: .5rem .3rem 10rem; }
  /* Les pages sont superposées pendant le tour de page : l'ancienne tourne par-dessus la nouvelle. */
  .feuillets { display: grid; } /* la perspective est dans la transformation du feuillet qui tourne : un parent en perspective emprisonnerait les feuilles du bas (notes, page du livre) */
  .feuillet { grid-area: 1 / 1; min-width: 0; justify-self: center; width: 100%; background: var(--fond); }
  .feuillet.mushaf { max-width: calc(40rem * var(--echelle, 1)); }
  .hote { position: relative; }
  /* Mode Annotation : marges blanches de chaque côté pour écrire autour de la page. */
  .feuillet.mushaf.marges { --marge-annot: clamp(2.2rem, 12vw, 9rem); max-width: calc(40rem * var(--echelle, 1) + 2 * var(--marge-annot)); padding-inline: var(--marge-annot); box-sizing: border-box; }
  .taille { display: grid; gap: .3rem; padding: .4rem .2rem; }
  .taille small { color: var(--discret); display: block; font-weight: 400; }
  .taille input { width: 100%; accent-color: var(--accent); }
  .corps.avec-feuille { padding-bottom: 62vh; }
  .barre-haut { position: fixed; z-index: 8; top: calc(.5rem + env(safe-area-inset-top)); left: 50%; width: min(calc(100% - 1.2rem), 640px);
                display: flex; align-items: center; gap: var(--e2); padding: .3rem; border-radius: var(--r-pilule);
                transform: translateX(-50%); transition: transform var(--duree) var(--courbe), opacity var(--duree), visibility 0s; }
  .barre-haut.masquee { transform: translate(-50%, -150%); opacity: 0; visibility: hidden; transition: transform var(--duree) var(--courbe), opacity var(--duree), visibility 0s var(--duree); }
  .capsule { display: inline-flex; padding: 2px; border-radius: var(--r-pilule); background: color-mix(in srgb, var(--discret) 22%, transparent); }
  .capsule button { width: 40px; height: 40px; min-height: 40px; padding: 0; border-radius: 50%; border: 0; background: transparent; display: inline-flex; align-items: center; justify-content: center; }
  .capsule button.actif { background: var(--accent); color: var(--fond); }
  .titre-page span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  /* Sur un petit écran, c'est le nom de la sourate qui se raccourcit : le numéro de page reste toujours entier. */
  .titre-page .nom-s { flex: 0 1 auto; min-width: 0; }
  .titre-page .num-p, .titre-page .point { flex: none; overflow: visible; }
  /* Avec le bouton « Arabe seul / Arabe + français » à côté, il n'y a pas la place pour le nom sur téléphone (il est dans le titre de la sourate, plus bas). */
  @media (max-width: 520px) { .titre-page.avec-bascule .nom-s, .titre-page.avec-bascule .point { display: none; } }
  .titre-page { flex: 1; min-width: 0; display: flex; align-items: center; gap: .5rem; justify-content: flex-start; border: 0; background: transparent;
                border-radius: var(--r-pilule); padding: 0 .9rem; min-height: 44px; font-weight: 600; }
  .rond { width: 44px; height: 44px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center;
          background: transparent; border: 0; color: var(--texte); }
  .rond:disabled { opacity: .35; }
  .etoile.on { color: var(--accent); }
  .rond.on { background: var(--accent); color: var(--fond); }
  .etoile.on :global(svg) { fill: currentColor; }
  .panneau { position: fixed; z-index: 9; top: calc(4rem + env(safe-area-inset-top)); left: 50%; transform: translateX(-50%);
             width: min(calc(100% - 1.2rem), 640px); max-height: calc(100dvh - 9rem); overflow: auto; padding: .8rem 1rem; border-radius: var(--r-grand); }
  .panneau h2 { font-size: .8rem; text-transform: uppercase; letter-spacing: .06em; color: var(--discret); margin: .6rem 0 .2rem; }
  .panneau h2:first-child { margin-top: 0; }
  .note { font-size: .8rem; color: var(--discret); margin: .2rem 0; }
  .bascule { flex: none; min-height: 40px; padding: 0 .8rem; border-radius: var(--r-pilule); border: 1px solid var(--bord); background: color-mix(in srgb, var(--discret) 16%, transparent); color: var(--texte); font-size: .85rem; white-space: nowrap; }
</style>
