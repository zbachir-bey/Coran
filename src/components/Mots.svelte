<script lang="ts">
  import { etat } from '../lib/etat.svelte';
  import { chargerLemmes, chargerSens, categorie, INTERVALLES_JOURS, type Lemme, type Sens } from '../lib/vocabulaire';

  type Onglet = 'appris' | 'importants' | 'reviser';
  let onglet = $state<Onglet>('appris');
  let lemmes = $state<Lemme[] | null | undefined>(undefined);
  let sens = $state<Record<string, Sens[]> | null | undefined>(undefined);
  $effect(() => { chargerLemmes().then((d) => (lemmes = d)); chargerSens().then((d) => (sens = d)); });
  const NON_DISPO = 'non disponible';

  // Premier sens publié (Wiktionnaire) d'un lemme, ou null.
  const premierSens = (id: number) => sens?.[id]?.[0]?.defs[0] ?? null;
  const titre = (l: Lemme, id: number) => sens?.[id]?.[0]?.titre ?? l.m;

  const idParCle = $derived(lemmes ? new Map(lemmes.map((l, i) => [l.k, i])) : new Map<string, number>());
  const liste = $derived.by(() => {
    if (!lemmes) return [];
    return Object.entries(etat.appris)
      .map(([k, a]) => ({ id: idParCle.get(k) ?? -1, a }))
      .filter((x) => x.id >= 0)
      .sort((x, y) => y.a.date - x.a.date);
  });

  // Mots importants : les lemmes les plus fréquents du Coran, dans l'ordre du corpus (aucune sélection faite à la main).
  let seulementSens = $state(true);
  const importants = $derived.by(() => {
    if (!lemmes) return [];
    const r: { id: number }[] = [];
    for (let i = 0; i < lemmes.length && r.length < 200; i++) if (!seulementSens || sens?.[i]) r.push({ id: i });
    return r;
  });

  // ---- Révisions : quiz ----
  type Question = { id: number; options: { texte: string; juste: boolean; langue: 'fr' | 'en' }[] };
  let question = $state<Question | null>(null);
  let reponse = $state<number | null>(null);
  let bilan = $state({ juste: 0, total: 0 });
  const dus = $derived(Object.entries(etat.appris).filter(([, a]) => a.prochaine <= Date.now()).length);

  // Pour le quiz, on écarte les définitions qui renvoient à un autre mot arabe (« Pluriel de … », « Participe actif de … ») : elles ne se devinent pas.
  const defQuiz = (id: number) => sens?.[id]?.flatMap((b) => b.defs).find((d) => !/[\u0600-\u06ff]/.test(d) && d.length <= 90) ?? null;
  function texteReponse(id: number): { texte: string; langue: 'fr' | 'en' } | null {
    const fr = defQuiz(id);
    if (fr) return { texte: fr, langue: 'fr' };
    const en = lemmes?.[id]?.g;
    return en ? { texte: en, langue: 'en' } : null;
  }
  function suivante() {
    reponse = null;
    if (!lemmes) return;
    const appris = Object.keys(etat.appris).map((k) => idParCle.get(k)).filter((i): i is number => i !== undefined && !!texteReponse(i));
    if (appris.length === 0) { question = null; return; }
    // On interroge d'abord les mots à réviser, sinon un mot appris au hasard.
    const maintenant = Date.now();
    const dusIds = appris.filter((i) => etat.appris[lemmes![i].k].prochaine <= maintenant);
    const pool = dusIds.length ? dusIds : appris;
    const id = pool[Math.floor(Math.random() * pool.length)];
    const bonne = texteReponse(id)!;
    const faux = new Set<string>([bonne.texte]);
    const options = [{ ...bonne, juste: true }];
    // Mauvaises réponses : sens publiés d'autres lemmes fréquents (jamais inventés).
    for (let essai = 0; options.length < 4 && essai < 200; essai++) {
      const j = Math.floor(Math.random() * Math.min(lemmes.length, 600));
      const t = j !== id ? texteReponse(j) : null;
      if (t && t.langue === bonne.langue && !faux.has(t.texte)) { faux.add(t.texte); options.push({ ...t, juste: false }); }
    }
    question = { id, options: options.sort(() => Math.random() - 0.5) };
  }
  function repondre(i: number) {
    if (!question || reponse !== null) return;
    reponse = i;
    const juste = question.options[i].juste;
    bilan = { juste: bilan.juste + (juste ? 1 : 0), total: bilan.total + 1 };
    etat.noterReponse(lemmes![question.id].k, juste, INTERVALLES_JOURS);
  }
  $effect(() => { if (onglet === 'reviser' && lemmes && !question && reponse === null) suivante(); });
  const dateFr = (t: number) => new Date(t).toLocaleDateString('fr-FR');
</script>

<section>
  <h1>Mots</h1>
  <div class="onglets" role="tablist">
    <button role="tab" class:actif={onglet === 'appris'} onclick={() => (onglet = 'appris')}>Mots appris ({Object.keys(etat.appris).length})</button>
    <button role="tab" class:actif={onglet === 'importants'} onclick={() => (onglet = 'importants')}>Mots importants</button>
    <button role="tab" class:actif={onglet === 'reviser'} onclick={() => (onglet = 'reviser')}>Réviser{dus ? ` (${dus})` : ''}</button>
  </div>

  {#if lemmes === undefined || sens === undefined}<p>Chargement…</p>
  {:else if lemmes === null}<p class="indispo">Vocabulaire : {NON_DISPO} (fichier absent ou altéré).</p>
  {:else if onglet === 'appris'}
    {#if liste.length === 0}<p>Aucun mot appris pour l'instant. Touche un mot dans la lecture, puis coche « Je connais ce mot », ou ajoute-en depuis « Mots importants ».</p>{/if}
    <ul class="mots">
      {#each liste as { id, a } (id)}
        {@const l = lemmes[id]}
        <li>
          <div class="ligne"><span class="arabe gros" style:color={etat.couleurAppris}>{titre(l, id)}</span>
            <button onclick={() => etat.oublier(l.k)} aria-label="Retirer ce mot">Retirer</button></div>
          <p>{premierSens(id) ?? ''}{#if !premierSens(id)}<span class="indispo">Sens du dictionnaire : {NON_DISPO}</span>{/if}</p>
          {#if l.g}<p><small>Anglais, dans « {l.m} » ({l.w}) : {l.g}</small></p>{/if}
          <small>{categorie(l.p)}{l.r ? ` · racine ${[...l.r].join(' ')}` : ''} · {l.n} fois · appris le {dateFr(a.date)} · prochaine révision {dateFr(a.prochaine)} (boîte {a.boite + 1}/{INTERVALLES_JOURS.length})</small>
        </li>
      {/each}
    </ul>
  {:else if onglet === 'importants'}
    <p>Les mots les plus fréquents du Coran (comptés par le corpus de Leeds), avec le sens du Wiktionnaire quand la correspondance est sûre.</p>
    <label class="coche"><input type="checkbox" bind:checked={seulementSens} /> Seulement les mots avec un sens du dictionnaire</label>
    <ul class="mots">
      {#each importants as { id } (id)}
        {@const l = lemmes[id]}
        <li>
          <div class="ligne"><span class="arabe gros" style:color={etat.connait(l.k) ? etat.couleurAppris : null}>{titre(l, id)}</span>
            <label class="coche"><input type="checkbox" checked={etat.connait(l.k)} onchange={(e) => (e.currentTarget.checked ? etat.apprendre(l.k) : etat.oublier(l.k))} /> Je connais</label></div>
          <p>{premierSens(id) ?? ''}{#if !premierSens(id)}<span class="indispo">Sens du dictionnaire : {NON_DISPO}</span>{/if}</p>
          <small>{categorie(l.p)}{l.r ? ` · racine ${[...l.r].join(' ')}` : ''} · {l.n} fois{l.g ? ` · en anglais, dans ${l.m} : « ${l.g} »` : ''}</small>
        </li>
      {/each}
    </ul>
    <p><small>Sens : Wiktionnaire (CC BY-SA 4.0). Lemmes et décomptes : Quranic Arabic Corpus (Leeds, GPL). Ce n'est pas la traduction du Coran.</small></p>
  {:else}
    {#if Object.keys(etat.appris).length === 0}<p>Apprends d'abord quelques mots pour pouvoir les réviser.</p>
    {:else if !question}<p class="indispo">Quiz : {NON_DISPO} (aucun mot appris n'a de sens publié).</p>
    {:else}
      <p><small>{dus} mot(s) à réviser · Réussite de cette séance : {bilan.juste} / {bilan.total}</small></p>
      <p>Que signifie ce mot ? <span class="arabe gros">{lemmes[question.id].m}</span></p>
      <div class="choix">
        {#each question.options as o, i}
          <button class:bon={reponse !== null && o.juste} class:mauvais={reponse === i && !o.juste} disabled={reponse !== null} onclick={() => repondre(i)}>{o.texte}{o.langue === 'en' ? ' (anglais)' : ''}</button>
        {/each}
      </div>
      {#if reponse !== null}
        <p>{question.options[reponse].juste ? 'Bonne réponse.' : 'Ce n\'était pas la bonne réponse.'} <small>Lemme : {titre(lemmes[question.id], question.id)}</small></p>
        <button class="actif" onclick={() => { question = null; reponse = null; suivante(); }}>Question suivante</button>
      {/if}
      <p><small>Les réponses sont des sens publiés (Wiktionnaire ou Quran Foundation). Les révisions suivent des boîtes de 1, 3, 7, 14 et 30 jours.</small></p>
    {/if}
  {/if}
</section>

<style>
  section { padding: 1rem; }
  .onglets { display: flex; gap: .4rem; flex-wrap: wrap; margin-bottom: .8rem; }
  .mots { list-style: none; padding: 0; margin: 0; display: grid; gap: .6rem; }
  .mots li { border: 1px solid var(--bord); border-radius: 8px; padding: .5rem .7rem; background: var(--carte); }
  .mots p { margin: .2rem 0; }
  .ligne { display: flex; justify-content: space-between; align-items: center; gap: .5rem; }
  .gros { font-size: 1.6rem; }
  .coche { display: inline-flex; gap: .4rem; align-items: center; min-height: 44px; }
  .coche input { width: 1.3rem; height: 1.3rem; }
  .choix { display: grid; gap: .5rem; margin: .6rem 0; }
  .choix button { text-align: start; }
  .choix .bon { background: #1b7f3b; color: #fff; border-color: #1b7f3b; }
  .choix .mauvais { background: #a33a2a; color: #fff; border-color: #a33a2a; }
  small { color: var(--discret); }
</style>
