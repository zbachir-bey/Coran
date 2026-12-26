<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { route } from '../lib/route.svelte';
  import { chargerJson, chargerIndexVersets, type IndexVersets } from '../lib/donnees';
  import { chargerLemmes, type Lemme } from '../lib/vocabulaire';
  import { INTERVALLES_JOURS } from '../lib/vocabulaire';
  import { statistiques } from '../lib/quiz';
  import Marques from './Marques.svelte';
  import Icone from './Icone.svelte';

  type Entree = { id: number; nom: string; arabe?: string; page: number };
  let index = $state<IndexVersets | null | undefined>(undefined);
  let sourates = $state<Entree[] | null>(null);
  let juz = $state<Entree[] | null>(null);
  let lemmes = $state<Lemme[] | null>(null);
  $effect(() => {
    chargerIndexVersets().then((d) => (index = d));
    chargerJson<Entree[]>('sourates.json').then((d) => (sourates = d));
    chargerJson<Entree[]>('juz.json').then((d) => (juz = d));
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

  // En cours d'apprentissage : les juz et les sourates dont une partie seulement des versets est connue (les plus avancés d'abord).
  const enCours = $derived.by(() => {
    if (!stats || !juz || !sourates) return null;
    const j = juz.map((x) => ({ ...x, ...stats.j[x.id] })).filter((x) => x.connus > 0).sort((a, b) => b.connus / b.total - a.connus / a.total).slice(0, 3);
    const so = sourates.map((x) => ({ ...x, ...stats.s[x.id] })).filter((x) => x.connus > 0 && x.connus < x.total).sort((a, b) => b.connus / b.total - a.connus / a.total).slice(0, 3);
    return { j, so };
  });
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

  const R = 42, C = 2 * Math.PI * R;
  const aller = (p: number) => route.aller(`/page/${p}`);
</script>

<h1 class="titre">Accueil</h1>

<section class="haut">
  {#if etat.reprise}
    <button class="reprendre" onclick={() => aller(etat.reprise!.page)}>
      <span class="ico"><Icone nom="lire" taille={22} /></span>
      <span class="txt"><strong>Reprendre la lecture</strong><small>Page {etat.reprise.page}{sourateReprise ? ` · ${sourateReprise.nom}` : ''}</small></span>
      <Icone nom="suivant" taille={18} />
    </button>
  {:else}
    <button class="reprendre" onclick={() => aller(1)}>
      <span class="ico"><Icone nom="lire" taille={22} /></span>
      <span class="txt"><strong>Commencer la lecture</strong><small>Page 1</small></span>
      <Icone nom="suivant" taille={18} />
    </button>
  {/if}

  <div class="resume">
    <div class="anneau" role="img" aria-label={stats ? `${stats.connus} versets connus sur ${stats.total}` : 'Progression indisponible'}>
      <svg viewBox="0 0 100 100" width="110" height="110">
        <circle cx="50" cy="50" r={R} fill="none" stroke="var(--bord)" stroke-width="9" />
        {#if stats}<circle cx="50" cy="50" r={R} fill="none" stroke="var(--accent)" stroke-width="9" stroke-linecap="round"
                stroke-dasharray={C} stroke-dashoffset={C * (1 - stats.connus / stats.total)} transform="rotate(-90 50 50)" />{/if}
      </svg>
      <span class="centre">{stats ? `${pct(stats.connus, stats.total)} %` : '—'}</span>
    </div>
    <div class="chiffres">
      <p><strong>{stats ? stats.connus : '—'}</strong> <small>versets connus sur {stats ? stats.total : '6 236'}</small></p>
      <p><strong>{motsAppris}</strong> <small>mots appris{partMots !== null ? ` (${partMots.toFixed(1).replace('.', ',')} % des mots du Coran)` : ''}</small></p>
      <p class="aide"><small>Marque un verset « connu » depuis sa fenêtre (touche un mot, section Verset) ou une page entière depuis les réglages de lecture.</small></p>
    </div>
  </div>
</section>

<section class="encours">
  <h2>En cours d'apprentissage</h2>
  {#if index === undefined}<p><small>Chargement…</small></p>
  {:else if !enCours}<p class="indispo">Progression : non disponible (fichier absent ou altéré).</p>
  {:else if !enCours.j.length}
    <p class="aide"><small>Rien pour l'instant : marque des versets comme connus (ou fais une récitation en mode « Mémoriser ») pour suivre ici les juz et les sourates que tu apprends. La liste complète est dans l'onglet Lire.</small></p>
  {:else}
    <ul>
      {#each enCours.j as x (x.id)}
        <li><button class="ligne" onclick={() => aller(x.page)} aria-label={`Juz ${x.id}, ${pct(x.connus, x.total)} % connu`}>
          <span class="corps"><span class="nom">Juz {x.id}</span><span class="barre"><span style:width={`${pct(x.connus, x.total)}%`}></span></span></span>
          <span class="val">{pct(x.connus, x.total)} %</span>
        </button></li>
      {/each}
      {#each enCours.so as x (x.id)}
        <li><button class="ligne" onclick={() => aller(x.page)} aria-label={`Sourate ${x.nom}, ${pct(x.connus, x.total)} % connue`}>
          <span class="corps"><span class="nom">{x.nom}</span><span class="barre"><span style:width={`${pct(x.connus, x.total)}%`}></span></span></span>
          <span class="val">{pct(x.connus, x.total)} %</span>
        </button></li>
      {/each}
    </ul>
  {/if}
</section>

<section class="mots">
  <h2>Mots</h2>
  <p><strong>{motsAppris}</strong> <small>mot{motsAppris > 1 ? 's' : ''} appris{partMots !== null ? ` · ${partMots.toFixed(1).replace('.', ',')} % des mots du Coran` : ''}</small></p>
  {#if motsCourants !== null}
    <div class="ligne statique"><span class="corps"><span class="nom">Les {TOP} mots les plus fréquents</span><span class="barre"><span style:width={`${pct(motsCourants, TOP)}%`}></span></span></span><span class="val">{motsCourants} / {TOP}</span></div>
  {/if}
  <a class="quiz" href="#/quiz"><Icone nom="actualiser" taille={20} /><span>{dus ? `${dus} mot${dus > 1 ? 's' : ''} à réviser : faire un quiz` : 'Faire un quiz'}</span><Icone nom="suivant" taille={18} /></a>
</section>

<section class="hadith-jour">
  <a class="quiz" href="#/hadith-du-jour"><Icone nom="lire" taille={20} /><span>Hadith du jour</span><Icone nom="suivant" taille={18} /></a>
</section>

<Marques sousTitre />

<style>
  .titre { margin: 0; padding: 1rem 1rem 0; }
  section { padding: .8rem 1rem; }
  section:last-of-type { padding-bottom: 7rem; }
  .reprendre { display: flex; align-items: center; gap: .8rem; width: 100%; text-align: left; padding: .7rem .9rem; min-height: 60px;
               border-radius: var(--r-moyen); background: var(--carte); }
  .ico { display: inline-flex; width: 40px; height: 40px; align-items: center; justify-content: center; border-radius: 50%;
         background: color-mix(in srgb, var(--accent) 16%, transparent); color: var(--accent); flex: none; }
  .txt { flex: 1; display: grid; }
  small { color: var(--discret); }
  .resume { display: flex; align-items: center; gap: 1rem; margin-top: 1rem; }
  .anneau { position: relative; width: 110px; height: 110px; flex: none; }
  .centre { position: absolute; inset: 0; display: grid; place-items: center; font-weight: 700; font-size: 1.3rem; font-family: var(--police-ui); }
  .chiffres p { margin: .15rem 0; }
  .chiffres strong { font-size: 1.2rem; font-family: var(--police-ui); }
  .aide { margin-top: .5rem; }
  h2 { margin: 0 0 .5rem; font-size: 1.05rem; }
  .statique { cursor: default; }
  .quiz { display: flex; align-items: center; gap: .7rem; margin-top: .8rem; min-height: 52px; padding: .5rem .9rem; border: 1px solid var(--accent); border-radius: var(--r-moyen); background: var(--carte); color: var(--texte); text-decoration: none; }
  .quiz span { flex: 1; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: .4rem; }
  .ligne { display: flex; align-items: center; gap: .7rem; width: 100%; text-align: left; padding: .4rem .7rem; border-radius: var(--r-moyen); }
  div.ligne { padding: .4rem 0; }
  .corps { flex: 1; display: grid; gap: .25rem; min-width: 0; }
  .nom { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .barre { display: block; height: 6px; border-radius: 3px; background: var(--bord); overflow: hidden; }
  .barre > span { display: block; height: 100%; background: var(--accent); border-radius: 3px; }
  .val { flex: none; font-size: .8rem; color: var(--discret); font-variant-numeric: tabular-nums; }
</style>
