<script lang="ts">
  import Icone from './Icone.svelte';
  import { etat } from '../lib/etat.svelte';
  import { ecoute } from '../lib/ecoute.svelte';
  import { INTERVALLES_JOURS } from '../lib/vocabulaire';
  import { statistiques } from '../lib/quiz';

  const stats = $derived(statistiques(etat.appris, INTERVALLES_JOURS.length));
  const motsAppris = $derived(Object.keys(etat.appris).length);
  const versetsConnus = $derived(Object.keys(etat.versets).length);
  const s = (n: number) => (n > 1 ? 's' : '');
</script>

<section>
  <h1>Apprendre</h1>

  <div class="resume" aria-label="Ma progression">
    <div><strong>{motsAppris}</strong><small>mot{s(motsAppris)} appris</small></div>
    <div><strong>{stats.dus}</strong><small>à réviser aujourd'hui</small></div>
    <div><strong>{versetsConnus}</strong><small>verset{s(versetsConnus)} connu{s(versetsConnus)}</small></div>
  </div>

  <ul>
    <li>
      <a href="#/quiz" class="principal">
        <Icone nom="actualiser" />
        <span>
          <strong>Quiz et révisions</strong>
          <small>{stats.dus ? `${stats.dus} mot${s(stats.dus)} à réviser maintenant` : 'Rien à réviser : apprends de nouveaux mots'}{stats.reussite !== null ? ` · réussite ${stats.reussite} %` : ''}</small>
        </span>
        <Icone nom="suivant" taille={18} />
      </a>
    </li>
    <li>
      <a href="#/mots">
        <Icone nom="liste" />
        <span><strong>Mots appris</strong><small>Liste, mots importants et traduction personnelle</small></span>
        <Icone nom="suivant" taille={18} />
      </a>
    </li>
    <li>
      <a href="#/regles">
        <Icone nom="lire" />
        <span><strong>Règles du tajwid</strong><small>Les règles, avec exemples</small></span>
        <Icone nom="suivant" taille={18} />
      </a>
    </li>
    <li>
      <a href="#/surlignes">
        <Icone nom="surligneur" />
        <span><strong>Passages surlignés</strong><small>Ce que tu as surligné dans le Coran, à réviser</small></span>
        <Icone nom="suivant" taille={18} />
      </a>
    </li>
    <li>
      <a href="#/signes">
        <Icone nom="info" />
        <span><strong>Signes du mushaf</strong><small>Les petits signes au-dessus des mots : arrêts, etc.</small></span>
        <Icone nom="suivant" taille={18} />
      </a>
    </li>
    <li>
      <button onclick={() => ecoute.ouvrirPanneau()}>
        <Icone nom="ecouter" />
        <span><strong>Écouter le Coran</strong><small>Écran verrouillé, répétition d'un verset en boucle</small></span>
        <Icone nom="suivant" taille={18} />
      </button>
    </li>
    <li>
      <a href="#/accueil">
        <Icone nom="accueil" />
        <span><strong>Progression par juz et par sourate</strong><small>Versets connus, reprise de la lecture</small></span>
        <Icone nom="suivant" taille={18} />
      </a>
    </li>
    <li>
      <a href="#/sources">
        <Icone nom="info" />
        <span><strong>Sources et crédits</strong><small>D'où vient chaque texte et chaque donnée</small></span>
        <Icone nom="suivant" taille={18} />
      </a>
    </li>
  </ul>
</section>

<style>
  section { padding: 1rem 1rem 8rem; }
  h1 { margin-top: 0; }
  .resume { display: grid; grid-template-columns: repeat(3, 1fr); gap: .5rem; margin-bottom: 1rem; }
  .resume div { display: grid; justify-items: center; gap: .1rem; padding: .7rem .3rem; border: 1px solid var(--bord); border-radius: var(--r-moyen); background: var(--carte); text-align: center; }
  .resume strong { font-size: 1.5rem; line-height: 1.1; }
  .resume small { color: var(--discret); }
  ul { list-style: none; padding: 0; margin: 0; display: grid; gap: .6rem; }
  a, li button { display: flex; align-items: center; gap: .8rem; min-height: 56px; padding: .6rem .9rem; border: 1px solid var(--bord); width: 100%; box-sizing: border-box;
      border-radius: var(--r-moyen); background: var(--carte); color: var(--texte); text-decoration: none; font: inherit; text-align: start; cursor: pointer; }
  a.principal { border-color: var(--accent); }
  a span, li button span { flex: 1; display: grid; }
  a small, li button small { color: var(--discret); }
</style>
