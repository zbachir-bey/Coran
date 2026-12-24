<script lang="ts">
  import { route } from '../lib/route.svelte';
  import { etat } from '../lib/etat.svelte';
  import { chargerTajwid, chargerReglesTajwid, type ReglesTajwid, type RegleTajwid, chargerSymboles, chargerSignesPause, type SignesPause, chargerSajda, chargerJson, chargerClassesRegles, type ClassesRegles, type Balise, type Tajwid } from '../lib/donnees';
  import Exemple from './Exemple.svelte';
  import Icone from './Icone.svelte';
  import Interrupteur from './Interrupteur.svelte';
  import { ecoute } from '../lib/ecoute.svelte';
  import type { Selection } from '../lib/selection';

  import { chargerLemmes, chargerSens, chargerVocabPage, categorie, urlAudio, type Lemme, type Sens, type MotVocab } from '../lib/vocabulaire';

  let { selection, page, onfermer }: { selection: Selection; page: number; onfermer: () => void } = $props();

  // Vocabulaire : glose anglaise, translittération, son (Quran Foundation), lemme et racine (corpus de Leeds), sens (Wiktionnaire)
  let lemmes = $state<Lemme[] | null>(null);
  let sensTous = $state<Record<string, Sens[]> | null>(null);
  let vocab = $state<Record<string, MotVocab> | null>(null);
  $effect(() => {
    chargerLemmes().then((d) => (lemmes = d));
    chargerSens().then((d) => (sensTous = d));
    const p = page;
    chargerVocabPage(p).then((d) => { if (p === page) vocab = d; });
  });
  const entreeVocab = $derived(selection.type === 'mot' && vocab ? vocab[`${selection.mot.v}:${selection.mot.i}`] ?? null : null);
  const lemme = $derived(entreeVocab && lemmes && entreeVocab[0] >= 0 ? lemmes[entreeVocab[0]] : null);
  const sensLemme = $derived(entreeVocab && sensTous && entreeVocab[0] >= 0 ? sensTous[entreeVocab[0]] ?? null : null);
  let audio: HTMLAudioElement | null = null;
  function ecouter(a: string) { audio?.pause(); audio = new Audio(urlAudio(a)); audio.play().catch(() => {}); }

  let tajwid = $state<Tajwid | null>(null);
  let classesRegles = $state<ClassesRegles | null>(null);
  let reglesTajwid = $state<ReglesTajwid | null>(null);
  let symboles = $state<Record<string, { u: string; nom: string }> | null>(null);
  let signesPause = $state<SignesPause | null>(null);
  const pauseDe = (u: string) => signesPause?.signes.find((x) => x.code === u);
  let sajda = $state<Record<string, number> | null>(null);
  let sourates = $state<{ id: number; nom: string; arabe: string }[] | null>(null);
  $effect(() => {
    chargerTajwid().then((d) => (tajwid = d));
    chargerClassesRegles().then((d) => (classesRegles = d));
    chargerReglesTajwid().then((d) => (reglesTajwid = d));
    chargerSymboles().then((d) => (symboles = d));
    chargerSignesPause().then((d) => (signesPause = d));
    chargerSajda().then((d) => (sajda = d));
    chargerJson<{ id: number; nom: string; arabe: string }[]>('sourates.json').then((d) => (sourates = d));
  });

  const variante = $derived(selection.type === 'mot' && selection.variante !== null && tajwid ? tajwid.variantes[selection.variante] : null);
  const idxTheme = $derived(etat.themeEffectif === 'sombre' ? 1 : 0);

  const NOMS: Record<string, string> = { gris: 'Gris', 'rouge-fonce': 'Rouge foncé', rouge: 'Rouge', orange: 'Orange', or: 'Or', vert: 'Vert', 'bleu-fonce': 'Bleu foncé', 'bleu-clair': 'Bleu clair' };
  type Fiche = { n: number; couleur: string; famille: string | null };
  function fiche(n: number): Fiche {
    const famille = reglesTajwid ? (Object.entries(reglesTajwid.familles).find(([, idx]) => idx.includes(n))?.[0] ?? null) : null;
    return { n, couleur: variante!.palettes[idxTheme][n], famille };
  }
  const fiches = $derived.by(() => {
    if (selection.type !== 'mot' || !variante) return { touchee: null as Fiche | null, autres: [] as Fiche[] };
    const touchee = selection.touchee !== null ? fiche(selection.touchee) : null;
    return { touchee, autres: selection.couleurs.filter((n) => n !== selection.touchee).map(fiche) };
  });
  // --- Règle exacte d'une partie colorée : classe de balise de Quran Foundation -> règle(s) de Mawaqit (table classes-qf-regles.json) ---
  type Groupe = { cls: string; regles: RegleTajwid[]; familles: string[] };
  const regleParId = $derived(new Map((reglesTajwid?.regles ?? []).map((r) => [r.id, r])));
  function reglesDe(b: Balise): RegleTajwid[] {
    if (!classesRegles) return [];
    const exacte = Object.entries(classesRegles.parLettre[b.cls] ?? {}).find(([lettre]) => b.texte.startsWith(lettre));
    const ids = exacte ? [exacte[1]] : (classesRegles.classes[b.cls] ?? []);
    return ids.map((id) => regleParId.get(id)).filter((r): r is RegleTajwid => !!r && !!r.desc);
  }
  // Familles de couleur réellement présentes dans la police pour ce mot.
  const famillesMot = $derived.by(() => {
    if (selection.type !== 'mot' || !reglesTajwid) return new Set<string>();
    return new Set(selection.couleurs.map((n) => Object.entries(reglesTajwid!.familles).find(([, idx]) => idx.includes(n))?.[0]).filter((f): f is string => !!f));
  });
  const tousGroupes = $derived.by((): Groupe[] => {
    if (selection.type !== 'mot' || !classesRegles || !reglesTajwid) return [];
    const vus = new Map<string, Groupe>();
    for (const b of selection.balises) {
      const regles = reglesDe(b);
      const cle = b.cls + regles.map((r) => r.id).join();
      if (vus.has(cle)) continue;
      const familles = classesRegles.couleursClasse[b.cls] ?? [...new Set(regles.flatMap((r) => r.couleurs).filter((c) => c !== 'noir'))];
      vus.set(cle, { cls: b.cls, regles, familles });
    }
    return [...vus.values()];
  });
  // Les deux sources (balise de Quran Foundation, couleur de la police) doivent s'accorder : sinon la règle n'est pas affichée.
  const accord = (g: Groupe) => g.familles.some((f) => famillesMot.has(f)) || (selection.type === 'mot' && selection.liees.includes(g.cls));
  const groupes = $derived(tousGroupes.filter(accord));
  const divergents = $derived(tousGroupes.filter((g) => !accord(g)));
  const divergences = $derived(divergents.length);
  const familleTouchee = $derived(fiches.touchee?.famille ?? null);
  const groupesTouches = $derived(familleTouchee ? groupes.filter((g) => g.familles.includes(familleTouchee)) : []);
  const groupesAutres = $derived(groupes.filter((g) => !groupesTouches.includes(g)));
  const couleurRegle = (r: RegleTajwid): string | null => {
    const f = r.couleurs.find((c) => c !== 'noir');
    return f && variante && reglesTajwid ? variante.palettes[idxTheme][reglesTajwid.familles[f][0]] : null;
  };
  const cleMot = $derived(selection.type === 'mot' ? `${selection.mot.v}:${selection.mot.i}` : '');
  const exempleDe = (r: RegleTajwid) => r.exemples.find((e) => e.cle !== cleMot) ?? r.exemples[0] ?? null;
  const voirTout = () => { route.aller('/regles'); onfermer(); };
  const symbolesDuMot = $derived(
    selection.type === 'mot' && symboles ? [...new Set([...selection.mot.u])].filter((c) => symboles![c]).map((c) => ({ c, ...symboles![c] })) : [],
  );
  const voir = (cle: string, page: number) => { route.aller(`/page/${page}?mot=${cle}`); onfermer(); };
  const sourate = $derived(selection.type === 'sourate' && sourates ? sourates.find((s) => s.id === selection.sourate) : null);
  // Un signe combinant est affiché sur un petit cercle pour rester visible seul.
  const affiche = (c: string) => (/\p{Mn}/u.test(c) ? '\u25cc' + c : c);
  const NON_DISPO = 'non disponible';

  // Sections repliables : une seule ouverte à la fois. À l'ouverture : Tajwid en mode Tajwid, sinon Sens du mot ; Verset pour le chiffre de fin.
  let ouverte = $state<string | null>(null);
  const basculer = (id: string) => { ouverte = ouverte === id ? null : id; };
  $effect(() => {
    cleMot; // un autre mot est touché : on repart de la section par défaut
    ouverte = selection.type !== 'mot' ? null : selection.mot.t === 'e' ? (etat.mode === 'tajwid' ? 'tajwid' : 'verset') : etat.mode === 'tajwid' ? 'tajwid' : 'sens';
  });
</script>

{#snippet carte(r: RegleTajwid)}
  {@const ex = exempleDe(r)}
  <div class="carte">
    <h3 class="nom-regle" style:color={couleurRegle(r)}>{r.nom}</h3>
    <p>{r.desc}{r.tronque ? '…' : ''}</p>
    {#if r.tronque}<p><small>(texte coupé dans la source ; la suite n'est pas disponible)</small></p>{/if}
    {#if ex}<Exemple cle={ex.cle} page={ex.page} onvoir={voir} />{:else}<p><small>Exemple : <span class="indispo">{NON_DISPO}</span></small></p>{/if}
    <button class="tout" onclick={voirTout}>Voir tout le tajwid →</button>
  </div>
{/snippet}

{#snippet groupe(g: Groupe, ouvert: boolean)}
  {@const citees = g.regles.filter((r) => r.exemples.some((e) => e.cle === cleMot))}
  {#if !g.regles.length}
    {@render parCouleur(g.familles[0] ?? null)}
  {:else if citees.length}
    {#each citees as r (r.id)}{@render carte(r)}{/each}
    {#if g.regles.length > citees.length}
      <details><summary>Autres règles possibles pour cette marque ({g.regles.length - citees.length})</summary>
        {#each g.regles.filter((r) => !citees.includes(r)) as r (r.id)}{@render carte(r)}{/each}
      </details>
    {/if}
  {:else if g.regles.length === 1}
    {@render carte(g.regles[0])}
  {:else}
    <details open={ouvert}>
      <summary>{g.regles.length} règles possibles pour cette marque</summary>
      <p class="doute"><small>L'application ne sait pas laquelle s'applique à ce mot précis. Vérifie avec un enseignant.</small></p>
      {#each g.regles as r (r.id)}{@render carte(r)}{/each}
    </details>
  {/if}
{/snippet}

<!-- Repli quand aucune règle exacte n'est connue : la couleur seule, avec les règles de cette couleur. -->
{#snippet parCouleur(famille: string | null)}
  {#if !reglesTajwid}<p>Règles : <span class="indispo">{NON_DISPO}</span>.</p>
  {:else if !famille}<p>Couleur absente des règles publiées. Règle : <span class="indispo">{NON_DISPO}</span>.</p>
  {:else}
    {@const possibles = reglesTajwid.regles.filter((r) => r.couleurs.includes(famille) && r.desc)}
    {#if possibles.length === 1}
      {@render carte(possibles[0])}
    {:else}
      <p><strong>{NOMS[famille]}</strong> <small>: plusieurs règles possibles, l'application ne sait pas laquelle s'applique à ce mot précis. Vérifie avec un enseignant.</small></p>
      {#each possibles as r (r.id)}{@render carte(r)}{/each}
    {/if}
  {/if}
{/snippet}

<div class="feuille verre" role="dialog" aria-label="Détail" aria-live="polite">
  <button class="fermer" onclick={onfermer} aria-label="Fermer"><Icone nom="fermer" taille={20} /></button>

  {#if selection.type === 'sourate'}
    {#if sourate}
      <h2>Sourate {sourate.id}</h2>
      <p>{sourate.nom} <span class="arabe">{sourate.arabe}</span></p>
    {:else}<p class="indispo">Sourate : {NON_DISPO}.</p>{/if}
  {:else}
    {@const m = selection.mot}
    <div class="entete">
      <h2>{m.t === 'e' ? `Fin du verset ${m.v}` : `Mot ${m.i} du verset ${m.v}`}</h2>
      <p class="arabe texte-mot">{m.u}</p>
    </div>

    <!-- Sections repliables : une seule ouverte à la fois. -->
    <div class="sections">
      {#if m.t !== 'e'}
        <section class="sec">
          <button class="sec-titre" aria-expanded={ouverte === 'sens'} onclick={() => basculer('sens')}>Sens du mot <span class="chev" class:ouvert={ouverte === 'sens'}><Icone nom="suivant" taille={18} /></span></button>
          {#if ouverte === 'sens'}
            <div class="sec-corps">
              {#if !vocab || !lemmes}<p><small>Chargement…</small></p>
              {:else if !entreeVocab}<p>Glose, lemme et sens : <span class="indispo">{NON_DISPO}</span>.</p>
              {:else}
                <p>Sens publié (anglais) : {#if entreeVocab[1]}<strong>{entreeVocab[1]}</strong>{:else}<span class="indispo">{NON_DISPO}</span>{/if}
                  {#if entreeVocab[2]}<small> · {entreeVocab[2]}</small>{/if}
                  {#if entreeVocab[3]}<button class="son" onclick={() => ecouter(entreeVocab![3]!)} aria-label="Écouter le mot"><Icone nom="son" taille={18} /></button>{/if}</p>
                {#if lemme}
                  {#if sensLemme}
                    <ul class="sens">
                      {#each sensLemme as b}{#each b.defs.slice(0, 3) as d}<li>{d} <small>({b.cat})</small></li>{/each}{/each}
                    </ul>
                  {:else}<p>Sens du dictionnaire : <span class="indispo">{NON_DISPO}</span></p>{/if}
                  {#if etat.perso[lemme.k]?.texte}<p class="perso"><strong>Ma traduction (personnelle) :</strong> {etat.perso[lemme.k].texte}</p>{/if}
                {/if}
              {/if}
            </div>
          {/if}
        </section>
        <section class="sec">
          <button class="sec-titre" aria-expanded={ouverte === 'racine'} onclick={() => basculer('racine')}>Racine et lemme <span class="chev" class:ouvert={ouverte === 'racine'}><Icone nom="suivant" taille={18} /></span></button>
          {#if ouverte === 'racine'}
            <div class="sec-corps">
              {#if !vocab || !lemmes}<p><small>Chargement…</small></p>
              {:else if !entreeVocab}<p>Glose, lemme et sens : <span class="indispo">{NON_DISPO}</span>.</p>
              {:else if lemme}
                <p>Lemme : <span class="arabe">{sensLemme ? sensLemme[0].titre : lemme.m}</span> <small>({categorie(lemme.p)}{#if lemme.r}{' '}· racine <bdi class="arabe">{[...lemme.r].join(' ')}</bdi>{/if} · {lemme.n} fois dans le Coran)</small></p>
              {:else}
                <p>Lemme et sens du dictionnaire : <span class="indispo">{NON_DISPO}</span> <small>(le corpus de Leeds ne donne pas de lemme pour ce mot)</small></p>
              {/if}
            </div>
          {/if}
        </section>
      {/if}

      {#if etat.mode === 'tajwid' || m.t !== 'e'}
        <section class="sec">
          <button class="sec-titre" aria-expanded={ouverte === 'tajwid'} onclick={() => basculer('tajwid')}>Tajwid <span class="chev" class:ouvert={ouverte === 'tajwid'}><Icone nom="suivant" taille={18} /></span></button>
          {#if ouverte === 'tajwid'}
            <div class="sec-corps">
            {#if etat.mode === 'tajwid'}
              {#if !variante}<p class="indispo">Couleurs : {NON_DISPO}.</p>
              {:else if fiches.touchee || fiches.autres.length || tousGroupes.length}
                {#if fiches.touchee}
                  {#if groupesTouches.length}{#each groupesTouches as g (g.cls)}{@render groupe(g, true)}{/each}
                  {:else if divergents.some((g) => fiches.touchee && g.familles.includes(fiches.touchee.famille ?? ''))}
                    <p><strong>{NOMS[fiches.touchee.famille ?? ''] ?? 'Couleur'}</strong> : règle <span class="indispo">{NON_DISPO}</span> <small>(la balise de Quran Foundation et la couleur de la police ne s'accordent pas)</small></p>
                  {:else}{@render parCouleur(fiches.touchee.famille)}{/if}
                {/if}
                {#if divergences}
                  <p class="doute"><small>Règle non disponible pour {divergences > 1 ? `${divergences} parties` : 'une partie'} de ce mot : la balise de Quran Foundation et la couleur de la police ne s'accordent pas.</small></p>
                {/if}
                {#if groupesAutres.length}
                  <details open={!fiches.touchee}>
                    <summary>{fiches.touchee ? 'Autres règles de ce mot' : 'Règles de ce mot'} ({groupesAutres.length})</summary>
                    {#each groupesAutres as g (g.cls)}{@render groupe(g, false)}{/each}
                  </details>
                {:else if !groupes.length && fiches.autres.length}
                  <h3 class="titre-sec">{fiches.touchee ? 'Autres couleurs de ce mot' : 'Couleurs de ce mot'}</h3>
                  {#each fiches.autres as f (f.n)}{@render parCouleur(f.famille)}{/each}
                {/if}
              {:else if m.t !== 'e'}<p>Aucune couleur de tajwid dans ce mot.</p>{/if}
            {:else if m.t !== 'e'}
              <p><small>Passe en mode Tajwid pour voir les couleurs des règles.</small></p>
            {/if}
            </div>
          {/if}
        </section>
      {/if}

      {#if symbolesDuMot.length}
        <section class="sec">
          <button class="sec-titre" aria-expanded={ouverte === 'symboles'} onclick={() => basculer('symboles')}>Symboles du mushaf <span class="chev" class:ouvert={ouverte === 'symboles'}><Icone nom="suivant" taille={18} /></span></button>
          {#if ouverte === 'symboles'}
            <div class="sec-corps">
              {#each symbolesDuMot as s (s.c)}
                <div class="symbole">
                  <span class="arabe glyphe">{affiche(s.c)}</span>
                  <div>
                    <p><strong>{s.nom}</strong> <small>({s.u}, nom officiel Unicode, en anglais)</small></p>
                    {#if pauseDe(s.u)}
                      {@const sp = pauseDe(s.u)!}
                      <p>Signe d'arrêt « <span lang="ar">{sp.marque}</span> » : <strong lang="en">{sp.titre}</strong>{#if sp.desc}<span lang="en"> : {sp.desc}</span>{/if} <small>(en anglais, source : Tanzil)</small></p>
                      <p>Version française : <span class="indispo">{NON_DISPO}</span></p>
                    {:else}
                      <p>Explication : <span class="indispo">{NON_DISPO}</span></p>
                    {/if}
                  </div>
                </div>
              {/each}
              <p><a href="#/signes">Tous les signes du mushaf</a></p>
            </div>
          {/if}
        </section>
      {/if}

      <section class="sec">
        <button class="sec-titre" aria-expanded={ouverte === 'verset'} onclick={() => basculer('verset')}>Verset {m.v} <span class="chev" class:ouvert={ouverte === 'verset'}><Icone nom="suivant" taille={18} /></span></button>
        {#if ouverte === 'verset'}
          <div class="sec-corps">
            <Interrupteur actif={etat.connaitVerset(m.v)} libelle="Je connais ce verset" detail="Compté dans la progression de l'accueil"
                          onchange={(v) => etat.definirVersets([m.v], v)} />
            <div class="ecoute-verset">
              <button onclick={() => ecoute.jouerSeul(m.v)} aria-label={ecoute.joueSeul(m.v) ? 'Arrêter le verset' : `Écouter le verset ${m.v} seulement`}><Icone nom={ecoute.joueSeul(m.v) ? 'pause' : 'lecture'} taille={18} /> {ecoute.joueSeul(m.v) ? 'Arrêter' : 'Écouter ce verset'}</button>
              <button onclick={() => { const [s, v] = m.v.split(':').map(Number); ecoute.ouvrirPanneau(s, v); onfermer(); }}><Icone nom="boucle" taille={18} /> Boucle…</button>
            </div>
            {#if m.t === 'e'}
              <p>Le chiffre marque la fin du verset {m.v}. Astuce : touche-le deux fois de suite pour cocher ou décocher « Je connais ce verset » ; il prend alors un rond coloré.</p>
              {#if sajda && sajda[m.v]}<p>Quran Foundation signale ce verset comme verset de prosternation (n° {sajda[m.v]}). Explication : <span class="indispo">{NON_DISPO}</span>.</p>{/if}
            {/if}
          </div>
        {/if}
      </section>
    </div>

    <!-- Toujours visible, quelle que soit la section ouverte. -->
    {#if (m.t !== 'e' && lemme) || (etat.mode === 'tajwid' && variante)}
      <div class="pied">
        {#if m.t !== 'e' && lemme}
          <label class="connais"><input type="checkbox" checked={etat.connait(lemme.k)} onchange={(e) => (e.currentTarget.checked ? etat.apprendre(lemme.k) : etat.oublier(lemme.k))} /> Je connais ce mot <small>(tous les mots de ce lemme prennent la couleur du mode Vocabulaire)</small></label>
        {/if}
        {#if etat.mode === 'tajwid' && variante}
          <p class="limite"><small>Fiabilité non vérifiée. Cela ne remplace pas un enseignant.</small></p>
        {/if}
      </div>
    {/if}
  {/if}
</div>

<style>
  .feuille { position: fixed; left: 0; right: 0; bottom: 0; max-height: 58vh; z-index: 20; display: flex; flex-direction: column;
             border-radius: var(--r-grand) var(--r-grand) 0 0; border-bottom: 0; padding: .8rem 1rem calc(.4rem + env(safe-area-inset-bottom));
             background: color-mix(in srgb, var(--carte) 92%, transparent); }
  .entete { flex: none; display: flex; align-items: center; justify-content: space-between; gap: .8rem; padding-inline-end: 3rem; margin-bottom: .2rem; }
  .entete h2 { margin: 0; }
  .entete .texte-mot { margin: 0; font-size: 1.7rem; line-height: 1.6; }
  .sections { flex: 1; overflow: auto; min-height: 0; }
  .sec { border-top: 1px solid var(--bord); }
  .sec-titre { display: flex; width: 100%; align-items: center; justify-content: space-between; background: transparent; border: 0; border-radius: 0;
               font-weight: 600; padding: .4rem 0; min-height: 44px; text-align: left; }
  .chev { display: inline-flex; transition: transform var(--duree-courte); color: var(--discret); }
  .chev.ouvert { transform: rotate(90deg); }
  .sec-corps { padding: 0 0 .6rem; }
  .pied { flex: none; border-top: 1px solid var(--bord); padding-top: .3rem; }
  .pied .limite { margin: 0 0 .2rem; }
  .ecoute-verset { display: flex; gap: .5rem; flex-wrap: wrap; margin: .3rem 0 .6rem; }
  .ecoute-verset button { display: inline-flex; align-items: center; gap: .4rem; }
  .fermer { position: absolute; top: .3rem; inset-inline-end: .3rem; width: 44px; padding: 0; display: inline-flex; align-items: center; justify-content: center; z-index: 1; }
  h2 { margin: 0 2.5rem .3rem 0; font-size: 1.05rem; }
  h3 { margin: .8rem 0 .3rem; font-size: .9rem; color: var(--discret); }
  p { margin: .2rem 0; }
  .texte-mot { font-size: 1.6rem; line-height: 1.8; margin: .2rem 0; }
  .symbole { display: flex; gap: .7rem; align-items: flex-start; margin: .4rem 0; }
  .glyphe { flex: none; font-size: 1.8rem; width: 2rem; text-align: center; line-height: 1.3; }
  .carte { margin: .5rem 0; padding: .5rem .7rem; border: 1px solid var(--bord); border-radius: 10px; }
  .nom-regle { margin: 0 0 .2rem; font-size: 1.1rem; }
  .titre-sec { margin-top: .8rem; }
  .tout { min-height: 40px; background: none; border: 0; color: var(--accent); font: inherit; padding: 0; text-decoration: underline; }
  .doute { margin-top: .5rem; }
  summary { cursor: pointer; min-height: 36px; }
  .limite { margin-top: .8rem; }
  .son { min-height: 36px; padding: 0 .5rem; margin-inline-start: .3rem; vertical-align: middle; display: inline-flex; align-items: center; }
  .perso { margin: .4rem 0; padding: .3rem .6rem; border-inline-start: 3px solid var(--accent); }
  .sens { margin: .2rem 0; padding-inline-start: 1.2rem; }
  .connais { display: flex; flex-wrap: wrap; gap: .1rem .5rem; align-items: center; min-height: 44px; }
  .connais small { flex-basis: 100%; padding-inline-start: 1.9rem; }
  .connais input { width: 1.4rem; height: 1.4rem; flex: none; }
  small { color: var(--discret); }
</style>
