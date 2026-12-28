<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
  import { chargerJson, chargerIndexVersets, chargerPage, type IndexVersets } from '../lib/donnees';
  import { chargerLemmes, type Lemme } from '../lib/vocabulaire';
  import { INTERVALLES_JOURS } from '../lib/vocabulaire';
  import { statistiques } from '../lib/quiz';
  import Icone from './Icone.svelte';
  import { chargerHadithsDuJour, dateParis, rangDuJour, type HadithsJour } from '../lib/hadith-du-jour';

  type Entree = { id: number; nom: string; arabe?: string; page: number };
  let index = $state<IndexVersets | null | undefined>(undefined);
  let sourates = $state<Entree[] | null>(null);
  let lemmes = $state<Lemme[] | null>(null);
  $effect(() => {
    chargerIndexVersets().then((d) => (index = d));
    chargerJson<Entree[]>('sourates.json').then((d) => (sourates = d));
    chargerLemmes().then((d) => (lemmes = d));
  });

  // Nombre de versets (total / connus) par juz et par sourate, d'après l'index du Coran et les versets marqués.
  const stats = $derived.by(() => {
    if (!index) return null;
    const j = Array.from({ length: 31 }, () => ({ total: 0, connus: 0 }));
    const s = Array.from({ length: 115 }, () => ({ total: 0, connus: 0 }));
    let connus = 0;
    index.cles.forEach((c, k) => {
      const sou = Number(c.split(':')[0]);
      const ok = c in etat.versets;
      j[index!.juz[k]].total++; s[sou].total++;
      if (ok) { j[index!.juz[k]].connus++; s[sou].connus++; connus++; }
    });
    return { j, s, total: index.cles.length, connus };
  });
  const pct = (a: number, b: number) => (b ? Math.round((100 * a) / b) : 0);

  // Les mots les plus fréquents du Coran (début de la liste des lemmes, déjà classée par fréquence) connus par la personne.
  const TOP = 100;
  const motsCourants = $derived(lemmes ? lemmes.slice(0, TOP).filter((l) => etat.connait(l.k)).length : null);
  const dus = $derived(statistiques(etat.appris, INTERVALLES_JOURS.length).dus);

  // Mots : nombre de lemmes appris et part des mots du Coran qu'ils couvrent.
  const motsAppris = $derived(Object.keys(etat.appris).length);
  const partMots = $derived.by(() => {
    if (!lemmes) return null;
    const total = lemmes.reduce((t, l) => t + l.n, 0);
    const connus = lemmes.reduce((t, l) => t + (etat.connait(l.k) ? l.n : 0), 0);
    return total ? (100 * connus) / total : 0;
  });

  // Sourate de la page de reprise : la dernière dont la première page est ≤ à la page.
  const sourateReprise = $derived(etat.reprise && sourates ? [...sourates].reverse().find((s) => s.page <= etat.reprise!.page) ?? null : null);

  const aller = (p: number) => route.aller(`/page/${p}`);

  // Hadith du jour : texte de la source (HadeethEnc), jamais modifié ; l'aperçu est seulement coupé par la mise en page.
  let hadiths = $state<HadithsJour | null | undefined>(undefined);
  $effect(() => { chargerHadithsDuJour().then((d) => (hadiths = d)); });
  const hadithJour = $derived(hadiths ? hadiths.hadiths[rangDuJour(hadiths.jour0, dateParis(), hadiths.hadiths.length)] : null);

  // ---- Livre : pourcentage global (versets connus / 6 236) et sourates entièrement connues ----
  const pctExact = $derived(stats && stats.total ? (100 * stats.connus) / stats.total : 0);
  const pctEntier = $derived(Math.round(pctExact));
  const souratesConnues = $derived(stats ? stats.s.filter((x, i) => i > 0 && x.total > 0 && x.connus === x.total).length : null);
  const NB_SOURATES = 114;
  // Contour du livre (une seule ligne fermée : gauche, haut, droite, retour par le bas) ; la couleur avance le long de ce tracé.
  const CONTOUR = 'M16 47 L8 18 L53 42 L67 42 L112 12 L102 72 L67 86 L53 86 L24 76 Z';
  const LIGNES = (() => {
    const l = (a: number, b: number, u: number) => a + (b - a) * u;
    let d = '';
    for (const t of [0.2, 0.34, 0.48, 0.62, 0.76]) {
      const y = l(42, 86, t);
      for (const [x0, y0, x1] of [[l(8, 24, t), l(18, 76, t), 53], [l(112, 102, t), l(12, 72, t), 67]] as const) {
        const p = (u: number) => `${(l(x0, x1, u)).toFixed(1)} ${(l(y0, y, u)).toFixed(1)}`;
        d += `M${p(0.14)} L${p(0.84)} `;
      }
    }
    return d;
  })();

  // ---- Frise de la sourate en cours : un trait par verset, hauteur = nombre de mots du verset ----
  const commencees = $derived.by(() => {
    if (!stats || !sourates) return [] as (Entree & { total: number; connus: number })[];
    const liste = sourates.map((x) => ({ ...x, ...stats.s[x.id] })).filter((x) => x.connus > 0);
    // d'abord celles qui ne sont pas finies (les plus avancées en premier), puis les terminées
    liste.sort((a, b) => Number(a.connus === a.total) - Number(b.connus === b.total) || b.connus / b.total - a.connus / a.total);
    if (sourateReprise && !liste.some((x) => x.id === sourateReprise.id)) liste.push({ ...sourateReprise, ...stats.s[sourateReprise.id] });
    return liste;
  });
  let rang = $state(0);
  const courante = $derived(commencees.length ? commencees[Math.min(rang, commencees.length - 1)] : null);
  const motsParVerset = new Map<number, Promise<number[]>>();
  function longueurs(id: number, debut: number, fin: number, nb: number): Promise<number[]> {
    let p = motsParVerset.get(id);
    if (!p) {
      p = (async () => {
        const n = new Array<number>(nb).fill(0);
        for (let pg = debut; pg <= fin; pg++) {
          const page = await chargerPage(pg);
          for (const ligne of page?.lignes ?? []) for (const m of ligne.mots) {
            if (m.t !== 'm') continue;
            const [s, v] = m.v.split(':').map(Number);
            if (s === id && v >= 1 && v <= nb) n[v - 1]++;
          }
        }
        return n;
      })();
      motsParVerset.set(id, p);
    }
    return p;
  }
  let longueursCourante = $state<number[] | null>(null);
  $effect(() => {
    const c = courante;
    longueursCourante = null;
    if (!c || !sourates) return;
    const suivante = sourates.find((x) => x.id === c.id + 1);
    longueurs(c.id, c.page, suivante ? suivante.page : 604, c.total).then((r) => { if (courante === c) longueursCourante = r; });
  });
  const traits = $derived.by(() => {
    if (!courante || !index) return [];
    const nb = courante.total;
    const max = longueursCourante ? Math.max(1, ...longueursCourante) : 1;
    return Array.from({ length: nb }, (_, i) => {
      const cle = `${courante!.id}:${i + 1}`;
      const k = index!.cles.indexOf(cle);
      return { n: i + 1, haut: longueursCourante ? 18 + 82 * (longueursCourante[i] / max) : 40, connu: cle in etat.versets, page: k >= 0 ? index!.page[k] : courante!.page };
    });
  });
  const graduations = $derived(courante ? [1, 10, 20, 30, 40].filter((x) => x < courante.total).concat(courante.total) : []);
  const allerSourate = (d: number) => { if (commencees.length) rang = (rang + d + commencees.length) % commencees.length; };
</script>

<h1 class="cache">Accueil</h1>

<section class="haut">
  <button class="reprendre" onclick={() => aller(etat.reprise ? etat.reprise.page : 1)}>
    <span class="ico"><Icone nom="lire" taille={22} /></span>
    <span class="txt"><strong>{etat.reprise ? 'Reprendre la lecture' : 'Commencer la lecture'}</strong><small>{#if etat.reprise}Page {etat.reprise.page}{sourateReprise ? ` · ${sourateReprise.nom}` : ''}{:else}Page 1{/if}</small></span>
    <Icone nom="suivant" taille={18} />
  </button>
</section>

<section class="livre" aria-label={stats ? `${stats.connus} versets connus sur ${stats.total}, soit ${pctEntier} %` : 'Progression indisponible'}>
  <p class="pct">{stats ? `${pctEntier} %` : '—'}</p>
  <svg viewBox="0 0 120 100" role="img" aria-hidden="true">
    <path class="lignes" d={LIGNES} />
    <path class="gris" d={CONTOUR} />
    <path class="gris" d="M53 42 V86 M67 42 V86" class:plein={pctExact >= 99.95} />
    {#if pctExact > 0}<path class="couleur" d={CONTOUR} pathLength="100" stroke-dasharray={`${Math.max(pctExact, .6)} ${101 - Math.max(pctExact, .6)}`} />{/if}
  </svg>
  <p class="comptes">
    <span><strong>{stats ? stats.connus.toLocaleString('fr-FR') : '—'}</strong> / {stats ? stats.total.toLocaleString('fr-FR') : '6 236'} versets</span>
    <span><strong>{souratesConnues ?? '—'}</strong> / {NB_SOURATES} sourates</span>
  </p>
</section>

<section class="frise">
  {#if index === undefined}<p><small>Chargement…</small></p>
  {:else if !stats || !courante}
    {#if !stats}<p class="indispo">Progression : non disponible (fichier absent ou altéré).</p>
    {:else}<p class="aide"><small>Marque des versets comme connus (fenêtre d'un mot, section Verset) : la sourate que tu apprends apparaît ici, verset par verset.</small></p>{/if}
  {:else}
    <div class="entete">
      <div><span class="etiq">Sourate en cours</span><strong>{courante.nom.split(' · ')[0]}</strong><small>sourate {courante.id} · {courante.total} versets</small></div>
      <span class="ar" lang="ar" dir="rtl">{courante.arabe ?? ''}</span>
    </div>
    <div class="traits">
      {#each traits as t (t.n)}
        <button class="trait" class:connu={t.connu} style:height={`${t.haut}%`} aria-label={`Verset ${t.n}${t.connu ? ', connu' : ''}`} onclick={() => aller(t.page)}></button>
      {/each}
    </div>
    <div class="axe">{#each graduations as g}<span>{g}</span>{/each}</div>
    <div class="legende"><span class="c1">connu</span><span class="c0">pas encore</span></div>
    {#if commencees.length > 1}
      <div class="chg">
        <button aria-label="Sourate précédente" onclick={() => allerSourate(-1)}><Icone nom="precedent" taille={18} /></button>
        <span class="rang">{Math.min(rang, commencees.length - 1) + 1} / {commencees.length}</span>
        <button aria-label="Sourate suivante" onclick={() => allerSourate(1)}><Icone nom="suivant" taille={18} /></button>
      </div>
    {/if}
  {/if}
</section>

<section class="carres">
  <a class="carre" href="#/mots">
    <span class="t">Mots appris <Icone nom="livre" taille={18} /></span>
    <span class="grand">{motsAppris}</span>
    {#if partMots !== null}<small>{partMots.toFixed(1).replace('.', ',')} % des mots du Coran</small>{/if}
    {#if motsCourants !== null}
      <span class="mini"><i style:width={`${pct(motsCourants, TOP)}%`}></i></span>
      <small>{motsCourants}/{TOP} mots courants</small>
    {/if}
  </a>
  <a class="carre" href="#/hadith-du-jour">
    <span class="t">Hadith du jour <Icone nom="texte" taille={18} /></span>
    {#if hadithJour}
      <span class="extrait">{hadithJour.francais}</span>
      <small>{hadithJour.reference}</small>
    {:else if hadiths === undefined}
      <span class="barres"><i></i><i></i><i></i><i></i></span>
    {:else}
      <span class="extrait">Non disponible</span>
    {/if}
  </a>
  <a class="bouton" href="#/quiz"><span><Icone nom="actualiser" taille={18} /> Quiz</span>{#if dus}<em>{dus} à réviser</em>{/if}</a>
  <a class="bouton" href="#/marques"><span><Icone nom="marque" taille={18} /> Marque-pages</span>{#if etat.marques.length}<em>{etat.marques.length}</em>{/if}</a>
</section>

<style>
  .cache { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  section { padding: .4rem 1rem; min-width: 0; max-width: 100%; overflow-x: clip; }
  section:last-of-type { padding-bottom: 7rem; }
  small { color: var(--discret); }
  .haut { padding-top: .7rem; }
  .reprendre { display: flex; align-items: center; gap: .8rem; width: 100%; text-align: left; padding: .7rem .9rem; min-height: 54px;
               border-radius: var(--r-moyen); background: var(--carte); font-size: .95rem; }
  .ico { display: inline-flex; width: 36px; height: 36px; align-items: center; justify-content: center; border-radius: 50%;
         background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--accent); flex: none; }
  .txt { flex: 1; display: grid; }
  /* Livre : contour gris, couleur qui avance le long du tracé, halo doux sur la partie colorée */
  .livre { display: grid; justify-items: center; gap: .2rem; }
  .pct { margin: 0; font-family: var(--police-ui); font-weight: 700; font-size: 1.9rem; line-height: 1; color: var(--accent); letter-spacing: -.02em; }
  .livre svg { width: min(10.5rem, 46%, 26dvh); height: auto; overflow: visible; }
  .livre path { fill: none; stroke-width: 3.6; stroke-linejoin: round; stroke-linecap: round; }
  .gris { stroke: color-mix(in srgb, var(--discret) 42%, var(--fond)); }
  .gris.plein { stroke: var(--accent); }
  .livre path.lignes { stroke: color-mix(in srgb, var(--discret) 30%, var(--fond)); stroke-width: 1.3; }
  .couleur { stroke: var(--accent); filter: drop-shadow(0 0 3px var(--accent)) drop-shadow(0 0 7px color-mix(in srgb, var(--accent) 70%, transparent)); }
  .comptes { margin: 0; display: flex; gap: 1rem; flex-wrap: wrap; justify-content: center; font-size: .78rem; color: var(--discret); }
  .comptes strong { color: var(--texte); font-family: var(--police-ui); font-size: .9rem; }
  /* Frise */
  .entete { display: flex; justify-content: space-between; align-items: flex-end; gap: .6rem; margin-bottom: .5rem; }
  .entete > div { display: grid; gap: .1rem; }
  .entete strong { font-size: 1rem; font-family: var(--police-ui); }
  .etiq { font-size: .68rem; letter-spacing: .12em; text-transform: uppercase; color: var(--discret); font-weight: 600; }
  .ar { font-size: 1.4rem; line-height: 1.2; }
  .traits { display: flex; align-items: flex-end; gap: 2px; height: 3rem; }
  .trait { flex: 1; min-width: 2px; padding: 0; border: 0; border-radius: 2px; min-height: 0; background: color-mix(in srgb, var(--discret) 38%, var(--fond)); }
  .trait.connu { background: var(--accent); }
  .axe { display: flex; justify-content: space-between; margin-top: .25rem; font-size: .66rem; color: var(--discret); font-variant-numeric: tabular-nums; }
  .legende { display: flex; gap: .9rem; margin-top: .2rem; font-size: .7rem; color: var(--discret); }
  .legende span::before { content: ''; display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 5px; background: var(--c); }
  .c1 { --c: var(--accent); } .c0 { --c: color-mix(in srgb, var(--discret) 38%, var(--fond)); }
  .chg { display: flex; align-items: center; justify-content: center; gap: .6rem; margin-top: .1rem; }
  .chg button { min-width: 44px; min-height: 32px; display: inline-flex; align-items: center; justify-content: center; border-radius: var(--r-pilule); }
  .rang { font-size: .8rem; color: var(--discret); font-variant-numeric: tabular-nums; min-width: 4.5rem; text-align: center; }
  /* Carrés et boutons (même taille des deux carrés : ils sont dans la même ligne de la grille) */
  .carres { display: grid; grid-template-columns: 1fr 1fr; gap: .8rem; }
  .carre { display: flex; flex-direction: column; gap: .35rem; padding: .8rem; min-height: 8.8rem; border-radius: var(--r-grand); background: var(--carte);
           border: 1px solid var(--bord); color: var(--texte); text-decoration: none; }
  .carre .t { display: flex; justify-content: space-between; align-items: center; font-size: .62rem; letter-spacing: .1em; text-transform: uppercase; font-weight: 700; color: var(--discret); }
  .carre .grand { font-family: var(--police-ui); font-weight: 700; font-size: 1.9rem; line-height: 1; letter-spacing: -.02em; }
  .carre small { font-size: .72rem; line-height: 1.3; }
  .mini { display: block; height: 5px; border-radius: 3px; background: var(--bord); overflow: hidden; }
  .mini i { display: block; height: 100%; background: var(--accent); }
  .extrait { display: -webkit-box; -webkit-line-clamp: 5; line-clamp: 5; -webkit-box-orient: vertical; overflow: hidden; flex: 1; font-size: .8rem; line-height: 1.35; margin-top: .3rem; }
  .barres { display: grid; gap: .45rem; margin: auto 0 .3rem; }
  .barres i { height: 6px; border-radius: 3px; background: var(--bord); }
  .barres i:nth-child(2) { width: 90%; } .barres i:nth-child(3) { width: 70%; } .barres i:nth-child(4) { width: 40%; }
  .bouton { display: flex; align-items: center; justify-content: space-between; gap: .4rem; min-height: 42px; padding: 0 .8rem; border-radius: var(--r-moyen);
            background: var(--carte); border: 1px solid var(--bord); color: var(--texte); text-decoration: none; font-weight: 700; font-size: .85rem; white-space: nowrap; }
  .bouton span { display: inline-flex; align-items: center; gap: .5rem; }
  .bouton em { font-style: normal; font-weight: 600; font-size: .78rem; color: var(--discret); }
  .indispo { color: var(--alerte); }
</style>
