<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { INTERVALLES_JOURS, categorie } from '../lib/vocabulaire';
  import { creerQuestion, choisirMots, directionAuHasard, defCourte, statistiques, titreLemme, type Donnees, type Question, type TypeSeance } from '../lib/quiz';

  let { donnees }: { donnees: Donnees } = $props();
  const NON_DISPO = 'non disponible';

  type Phase = 'menu' | 'decouverte' | 'question' | 'bilan';
  let phase = $state<Phase>('menu');
  let type = $state<TypeSeance>('dus');
  let file = $state<number[]>([]);          // mots restant à interroger (une erreur remet le mot en fin de file, une seule fois)
  let relances = $state<number[]>([]);      // mots déjà remis en file
  let cartes = $state<number[]>([]);        // mots à découvrir
  let carte = $state(0);
  let question = $state<Question | null>(null);
  let reponse = $state<number | null>(null);
  let bilan = $state({ juste: 0, total: 0 });
  let ratés = $state<number[]>([]);
  let notés = $state<number[]>([]);         // mots dont la 1re réponse a déjà compté pour la révision
  let correctes = $state<number[]>([]);     // découverte : mots trouvés du premier coup
  let aAjouter = $state<Record<number, boolean>>({});
  let fait = $state(false);

  const idParCle = $derived(new Map(donnees.lemmes.map((l, i) => [l.k, i])));
  const stats = $derived(statistiques(etat.appris, INTERVALLES_JOURS.length));
  const nbConnus = $derived(Object.keys(etat.appris).length);
  const nbDispo = $derived(choisirMots(donnees, 'connus', etat.appris).length);
  const nbDus = $derived(choisirMots(donnees, 'dus', etat.appris).length);

  function demarrer(t: TypeSeance) {
    type = t; bilan = { juste: 0, total: 0 }; ratés = []; notés = []; correctes = []; relances = []; aAjouter = {}; fait = false;
    const ids = choisirMots(donnees, t, etat.appris);
    if (ids.length === 0) return;
    if (t === 'nouveaux') { cartes = ids; carte = 0; phase = 'decouverte'; file = [...ids]; }
    else { file = [...ids]; suivante(); }
  }
  function suivante() {
    reponse = null;
    while (file.length) {
      const id = file[0];
      const q = creerQuestion(donnees, id, directionAuHasard());
      if (q) { question = q; phase = 'question'; return; }
      file = file.slice(1);
    }
    terminer();
  }
  function terminer() {
    if (type === 'nouveaux') for (const id of correctes) aAjouter[id] = true;
    phase = 'bilan';
  }
  function repondre(i: number) {
    if (!question || reponse !== null) return;
    reponse = i;
    const juste = question.options[i].juste;
    const id = question.id;
    const premiere = !notés.includes(id);
    if (premiere) {
      notés = [...notés, id];
      bilan = { juste: bilan.juste + (juste ? 1 : 0), total: bilan.total + 1 };
      if (type !== 'nouveaux') etat.noterReponse(donnees.lemmes[id].k, juste, INTERVALLES_JOURS);
      else if (juste) correctes = [...correctes, id];
    }
    if (!juste) {
      if (!ratés.includes(id)) ratés = [...ratés, id];
      if (!relances.includes(id)) { relances = [...relances, id]; file = [...file.slice(1), id]; return; }
    }
    file = file.slice(1);
  }
  function ajouterCoches() {
    for (const [id, v] of Object.entries(aAjouter)) if (v) etat.apprendre(donnees.lemmes[+id].k);
    fait = true;
  }
  const dateFr = (t: number) => new Date(t).toLocaleDateString('fr-FR');
  const prochaine = $derived(Object.values(etat.appris).map((a) => a.prochaine).filter((t) => t > Date.now()).sort((a, b) => a - b)[0]);
</script>

{#if phase === 'menu'}
  <div class="stats" role="status">
    <p><strong>{nbConnus}</strong> mot(s) appris · <strong>{stats.dus}</strong> à réviser maintenant · <strong>{stats.semaine}</strong> dans les 7 jours{stats.reussite !== null ? ` · réussite ${stats.reussite} %` : ''}</p>
    <div class="boites" aria-label="Mots par boîte de révision">
      {#each stats.boites as n, i}
        <div><span>{n}</span><i style:height="{Math.min(100, n * 6)}%"></i><small>{INTERVALLES_JOURS[i]} j</small></div>
      {/each}
    </div>
    <small>Boîte = délai avant la prochaine révision. Bonne réponse : boîte suivante ; erreur : retour à 1 jour.</small>
  </div>
  <div class="choix">
    <button class="actif" disabled={nbDus === 0} onclick={() => demarrer('dus')}>Réviser les mots à revoir ({nbDus})</button>
    {#if nbDus === 0 && nbConnus > 0}<small>Rien à réviser maintenant{prochaine ? ` : prochaine révision le ${dateFr(prochaine)}` : ''}.</small>{/if}
    <button disabled={nbDispo === 0} onclick={() => demarrer('connus')}>Quiz sur mes mots appris ({nbDispo})</button>
    {#if nbConnus > 0 && nbDispo < nbConnus}<small>{nbConnus - nbDispo} mot(s) appris sans sens publié : {NON_DISPO} pour le quiz.</small>{/if}
    <button onclick={() => demarrer('nouveaux')}>Apprendre de nouveaux mots (hors lecture)</button>
    <small>Nouveaux mots : les plus fréquents du Coran avec un sens du dictionnaire, 5 par séance. Tu peux ensuite les ajouter à tes mots appris.</small>
  </div>
{:else if phase === 'decouverte'}
  {@const id = cartes[carte]}
  {@const l = donnees.lemmes[id]}
  <article class="fiche">
    <p><small>Mot {carte + 1} sur {cartes.length}</small></p>
    <p class="arabe grand">{titreLemme(donnees, id)}</p>
    <p>{#each donnees.sens[id]?.[0]?.defs.slice(0, 3) ?? [] as d}{d}<br />{/each}</p>
    <small>{categorie(l.p)}{l.r ? ` · racine ${[...l.r].join(' ')}` : ''} · {l.n} fois dans le Coran{l.g ? ` · en anglais, dans « ${l.m} » (${l.w}) : « ${l.g} »` : ''}</small>
    <button class="actif" onclick={() => { if (carte + 1 < cartes.length) carte++; else suivante(); }}>{carte + 1 < cartes.length ? 'Mot suivant' : 'Commencer le quiz'}</button>
  </article>
{:else if phase === 'question' && question}
  {@const q = question}
  <p><small>Reste {file.length} question(s) · juste : {bilan.juste} / {bilan.total}</small></p>
  <p>{q.direction === 'ar-sens' ? 'Que signifie ce mot ?' : 'Quel mot correspond à ce sens ?'}</p>
  <p class:arabe={q.enonceArabe} class:grand={q.enonceArabe}><strong>{q.enonce}</strong>{q.langue === 'en' && !q.enonceArabe ? ' (anglais)' : ''}</p>
  <div class="choix">
    {#each q.options as o, i}
      <button class:arabe={o.arabe} class:bon={reponse !== null && o.juste} class:mauvais={reponse === i && !o.juste} disabled={reponse !== null} onclick={() => repondre(i)}>{o.texte}{q.langue === 'en' && !o.arabe ? ' (anglais)' : ''}</button>
    {/each}
  </div>
  {#if reponse !== null}
    <p>{q.options[reponse].juste ? 'Bonne réponse.' : relances.includes(q.id) && file.at(-1) === q.id ? 'Mauvaise réponse : ce mot reviendra en fin de séance.' : 'Mauvaise réponse.'}
      <small>{titreLemme(donnees, q.id)} : {defCourte(donnees, q.id) ?? donnees.lemmes[q.id].g}</small></p>
    <button class="actif" onclick={suivante}>Question suivante</button>
  {/if}
  <p><small>Réponses : sens publiés (Wiktionnaire ou Quran Foundation), jamais générés.</small></p>
{:else if phase === 'bilan'}
  <h2>Séance terminée</h2>
  <p>{bilan.juste} bonne(s) réponse(s) du premier coup sur {bilan.total}.</p>
  {#if ratés.length}
    <p>À revoir :</p>
    <ul class="mots">{#each ratés as id}<li><span class="arabe">{titreLemme(donnees, id)}</span> : {defCourte(donnees, id) ?? donnees.lemmes[id].g}</li>{/each}</ul>
  {/if}
  {#if type === 'nouveaux'}
    <p>Ajouter à mes mots appris (ils prendront leur couleur dans le Coran) :</p>
    {#each cartes as id}
      <label class="coche"><input type="checkbox" bind:checked={aAjouter[id]} disabled={fait || etat.connait(donnees.lemmes[id].k)} /> <span class="arabe">{titreLemme(donnees, id)}</span> {defCourte(donnees, id)}</label>
    {/each}
    <button class="actif" disabled={fait} onclick={ajouterCoches}>{fait ? 'Ajouté' : 'Ajouter les mots cochés'}</button>
  {/if}
  <button onclick={() => (phase = 'menu')}>Retour</button>
{/if}

<style>
  .choix { display: grid; gap: .5rem; margin: .6rem 0; }
  .choix button { text-align: start; }
  .choix .bon { background: #1b7f3b; color: #fff; border-color: #1b7f3b; }
  .choix .mauvais { background: #a33a2a; color: #fff; border-color: #a33a2a; }
  .grand { font-size: 1.8rem; }
  .fiche { border: 1px solid var(--bord); border-radius: 8px; padding: .7rem; background: var(--carte); display: grid; gap: .4rem; }
  .stats { border: 1px solid var(--bord); border-radius: 8px; padding: .5rem .7rem; background: var(--carte); margin-bottom: .6rem; }
  .boites { display: flex; gap: .5rem; align-items: flex-end; height: 5rem; margin: .4rem 0; }
  .boites div { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; height: 100%; }
  .boites i { display: block; width: 100%; background: var(--accent); min-height: 2px; border-radius: 3px 3px 0 0; }
  .mots { list-style: none; padding: 0; display: grid; gap: .3rem; }
  .coche { display: flex; gap: .4rem; align-items: center; min-height: 44px; }
  .coche input { width: 1.3rem; height: 1.3rem; }
  small { color: var(--discret); }
</style>
