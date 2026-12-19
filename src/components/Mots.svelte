<script lang="ts">
  import { untrack } from 'svelte';
  import { etat } from '../lib/etat.svelte';
  import { chargerLemmes, chargerSens, categorie, INTERVALLES_JOURS, type Lemme, type Sens } from '../lib/vocabulaire';
  import Quiz from './Quiz.svelte';

  type Onglet = 'appris' | 'importants' | 'reviser';
  let { onglet: ongletDepart = 'appris' }: { onglet?: Onglet } = $props();
  let onglet = $state<Onglet>(untrack(() => ongletDepart));
  let lemmes = $state<Lemme[] | null | undefined>(undefined);
  let sens = $state<Record<string, Sens[]> | null | undefined>(undefined);
  $effect(() => { chargerLemmes().then((d) => (lemmes = d)); chargerSens().then((d) => (sens = d)); });
  const dus = $derived(Object.values(etat.appris).filter((a) => a.prochaine <= Date.now()).length);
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

  // Traduction personnelle : seulement pour un mot sans sens français publié (dictionnaire).
  let edition = $state<string | null>(null);
  let brouillon = $state('');
  const ouvrirEdition = (k: string) => { edition = k; brouillon = etat.perso[k]?.texte ?? ''; };
  const enregistrer = (k: string) => { etat.definirPerso(k, brouillon); edition = null; };

  const dateFr = (t: number) => new Date(t).toLocaleDateString('fr-FR');
</script>

<section>
  <h1>Mots</h1>
  <div class="onglets" role="tablist">
    <button role="tab" class:actif={onglet === 'appris'} onclick={() => (onglet = 'appris')}>Mots appris ({Object.keys(etat.appris).length})</button>
    <button role="tab" class:actif={onglet === 'importants'} onclick={() => (onglet = 'importants')}>Mots importants</button>
    <button role="tab" class:actif={onglet === 'reviser'} onclick={() => (onglet = 'reviser')}>Quiz et révisions{dus ? ` (${dus})` : ''}</button>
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
          {#if !premierSens(id)}
            {#if edition === l.k}
              <form class="perso" onsubmit={(e) => { e.preventDefault(); enregistrer(l.k); }}>
                <label>Ma traduction (personnelle)
                  <textarea bind:value={brouillon} maxlength="200" rows="2" lang="fr"></textarea></label>
                <div class="ligne"><button type="submit">Enregistrer</button><button type="button" onclick={() => (edition = null)}>Annuler</button></div>
              </form>
            {:else if etat.perso[l.k]}
              <p class="perso"><strong>Ma traduction (personnelle) :</strong> {etat.perso[l.k].texte}
                <button onclick={() => ouvrirEdition(l.k)}>Modifier</button>
                <button onclick={() => etat.definirPerso(l.k, '')}>Supprimer</button></p>
              <small>Écrite par toi, enregistrée sur cet appareil. Ce n'est pas une source : les quiz ne l'utilisent pas.</small>
            {:else}
              <button onclick={() => ouvrirEdition(l.k)}>Ajouter ma traduction</button>
            {/if}
          {/if}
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
    <Quiz donnees={{ lemmes, sens: sens ?? {} }} />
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
  .perso { display: grid; gap: .3rem; }
  .perso textarea { width: 100%; font: inherit; }
  small { color: var(--discret); }
</style>
