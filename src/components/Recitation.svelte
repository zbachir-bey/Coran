<script module lang="ts">
  // Gardés d'une ouverture à l'autre : le modèle n'est chargé qu'une fois par visite.
  import { Moteur } from '../lib/recitation-moteur';
  let moteurPartage: Moteur | null = null;
  let indicePartage: { c: string[]; p: number[]; t: string[][] } | null = null;
  let infosPartagees: string[] = [];
</script>

<script lang="ts">
  // Récitation au micro (étape 6). Deux usages : la feuille du bas ouverte par le bouton micro (panneau = true)
  // et la page d'essai #/recitation-test (panneau = false, avec le détail technique).
  // Le calcul tourne dans un Worker (la page ne se fige pas) et sur l'appareil. L'audio n'est ni enregistré ni envoyé.
  // Le texte affiché vient du mushaf importé, jamais du module.
  import { chargerJson } from '../lib/donnees';
  import { SuiviOrdre, motMushaf } from '../lib/ordre.js';
  import { route } from '../lib/route.svelte';
  import { lire, ecrire } from '../lib/db';

  let { panneau = false, fermer = () => {} }: { panneau?: boolean; fermer?: () => void } = $props();

  type Indice = { c: string[]; p: number[]; t: string[][] };
  type Ev = { type: string; state?: string; errorClass?: string; observed?: { word: { surah: number; ayah: number; word: number } }[]; hypotheses?: { word: { surah: number; ayah: number; word: number } }[]; location?: { surah: number; ayah: number; word: number } };

  let version = $state<'auto' | 'lite' | 'full'>('auto');
  let etatChargement = $state<'attente' | 'charge' | 'pret' | 'erreur'>(moteurPartage ? 'pret' : 'attente');
  let reglesVues = $state<boolean | null>(panneau ? null : true);
  let progression = $state('');
  let infos = $state<string[]>(infosPartagees);
  let vitesse = $state<{ facteur: number; verdict: string } | null>(null);
  let erreur = $state('');
  let indice: Indice | null = indicePartage;
  let moteur = moteurPartage;

  let mode = $state<'libre' | 'memo'>('libre');
  let sourate = $state(1), de = $state(1), a = $state(7);
  let enCours = $state(false);
  let niveau = $state(-100);
  let position = $state<{ etat: string; cle: string; mot: number } | null>(null);
  let candidats = $state<{ cle: string; mot: number }[]>([]);
  let journal = $state<{ type: string; texte: string }[]>([]);
  let suivi: SuiviOrdre | null = null;
  let dernierePage = 0;
  let desabonner: (() => void) | null = null;

  if (panneau) lire<boolean>('recitation-regles-vues', false).then((v) => (reglesVues = v));
  const reglesCompris = () => { reglesVues = true; ecrire('recitation-regles-vues', true); };

  const paires: Record<string, string> = { h_ha: 'ه / ح', ain_hamza: 'ع / ء', sad_sin: 'ص / س', dad_dal: 'ض / د', ta_ta: 'ط / ت', qaf_kaf: 'ق / ك', dhal_zay: 'ذ / ز', tha_sin: 'ث / س', zha_dhal: 'ظ / ذ', kha_ha: 'خ / ح', shin_sin: 'ش / س' };
  function etiquette(classe: string): string {
    const f: Record<string, string> = {
      wrong_word: 'mot différent de celui du mushaf', omitted_word: 'mot oublié', added_word: 'mot ajouté', skipped_passage: 'passage sauté',
      short_vowel: 'voyelle courte différente de celle du mushaf', long_vowel: 'voyelle longue différente', vowel_length: 'durée de la voyelle',
      missing_shadda: 'shadda (redoublement) absente', madd_natural: 'madd obligatoire trop court', tafkheem: 'lourd / léger (tafkhim, tarqiq) à vérifier',
      ghunna: 'ghunna à vérifier', qalqalah: 'qalqalah à vérifier',
    };
    if (f[classe]) return f[classe];
    const m = /^consonant_(.+)$/.exec(classe);
    return m ? `lettre proche confondue (${paires[m[1]] ?? m[1]})` : classe;
  }
  const cle = (r: { surah: number; ayah: number }) => `${r.surah}:${r.ayah}`;
  const nbVersets = (s: number) => indice ? indice.c.filter((k) => k.startsWith(`${s}:`)).length : 0;
  const rang = (k: string) => indice ? indice.c.indexOf(k) : -1;
  const mot = (k: string, w: number) => { const i = rang(k); return i < 0 ? 'non disponible' : (indice!.t[i][motMushaf(k, w) - 1] ?? 'non disponible'); };
  const page = (k: string) => { const i = rang(k); return i < 0 ? null : indice!.p[i]; };
  const lien = (k: string, w: number) => { const p = page(k); return p ? `#/page/${p}?mot=${k}:${motMushaf(k, w)}` : null; };
  function noter(type: string, texte: string) { journal = [{ type, texte }, ...journal].slice(0, 80); }

  async function charger() {
    erreur = ''; infos = []; vitesse = null; etatChargement = 'charge';
    const t0 = performance.now();
    try {
      indice = await chargerJson<Indice>('recherche/coran.json');
      if (!indice) throw new Error('Texte du mushaf non disponible (contrôle d\'empreinte).');
      const m = new Moteur();
      const i = await m.charger(version, (f, cache) => { progression = `Téléchargement et préparation : ${(f * 100).toFixed(0)} %${cache ? ' (déjà sur l\'appareil)' : ''}`; });
      const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
      infos = [
        `Version : ${i.tier === 'lite' ? 'légère' : 'complète'} (${i.id})`,
        `Moteur de calcul : ${i.backend}${i.fallbacks.length ? ` (essais écartés : ${i.fallbacks.join(' ; ')})` : ''}`,
        `Vérificateur de prononciation : ${i.verificateur ? 'chargé' : 'ABSENT'}`,
        `Contrôle des voyelles (tajweed-v2) : ${i.voyelles ? 'chargé' : 'ABSENT' + (i.erreurVoyelles ? ` (${i.erreurVoyelles})` : '')}`,
        `Chargement : ${((performance.now() - t0) / 1000).toFixed(1)} s`,
        `Mémoire annoncée par l'appareil : ${mem ? mem + ' Go' : 'inconnue (normal sur iPhone)'} ; cœurs : ${navigator.hardwareConcurrency ?? 'inconnu'}`,
      ];
      if (typeof navigator.storage?.persist === 'function') navigator.storage.persist().catch(() => {});
      moteur = moteurPartage = m; indicePartage = indice; infosPartagees = infos;
      progression = '';
      etatChargement = 'pret';
    } catch (e) {
      progression = '';
      erreur = `${(e as Error).name ?? 'Erreur'} : ${(e as Error).message ?? e}`;
      etatChargement = 'erreur';
    }
  }

  // Page d'essai seulement : dix secondes de calcul pour savoir combien de fois plus vite que le temps réel l'appareil va.
  async function testerVitesse() {
    progression = 'Test de vitesse…';
    const facteur = await moteur!.vitesse();
    const verdict = facteur >= 4 ? 'Fluide : ton appareil calcule bien plus vite que tu ne récites.'
      : facteur >= 1.5 ? 'Limite : ça marchera, avec un petit retard. Utilise la version légère.'
      : 'Trop lent : les mots apparaîtraient en retard. Utilise la version légère, ou un appareil plus récent.';
    vitesse = { facteur, verdict };
    progression = '';
  }

  function surEvenement(e: Ev) {
    if (e.type === 'position') {
      const o = e.observed?.[0];
      if (!o) return;
      const k = cle(o.word);
      position = { etat: e.state ?? '', cle: k, mot: o.word.word };
      candidats = e.state === 'ambiguous' ? (e.hypotheses ?? []).slice(0, 6).map((h) => ({ cle: cle(h.word), mot: h.word.word })) : [];
      // Écoute libre : dès que le suivi est sûr, la page du mushaf s'ouvre sur le mot récité.
      if (panneau && mode === 'libre' && e.state === 'locked') {
        const p = page(k);
        if (p && p !== dernierePage) { dernierePage = p; route.aller(`/page/${p}?mot=${k}:${motMushaf(k, o.word.word)}`); }
      }
      if (mode === 'memo' && suivi && e.state === 'locked') {
        const ecart = suivi.observer(k, o.word.word);
        if (ecart) noter('ordre', ecart.genre === 'hors-passage' ? `Verset ${ecart.entendu} entendu, hors du passage choisi.` : `Ordre des versets : attendu ${ecart.attendu}, entendu ${ecart.entendu} (${ecart.genre === 'saut' ? 'un verset a été sauté ou déplacé' : 'retour en arrière'}).`);
      }
    } else if (e.type === 'checker' && e.location) {
      const k = cle(e.location);
      const quoi = `${etiquette(e.errorClass ?? '')}, verset ${k}, mot ${motMushaf(k, e.location.word)} « ${mot(k, e.location.word)} »`;
      if (e.state === 'confirmed') noter('faute', `Erreur : ${quoi}`);
      else if (e.state === 'resolved') noter('ok', `Corrigé par toi : ${quoi}`);
      else if (e.state === 'uncertain') noter('doute', `Non évalué (audio trop flou) : ${quoi}`);
      else if (!panneau) noter('doute', `Doute : ${quoi}`);
    }
  }

  // Voyelle courte entendue différemment de celle attendue (contrôle fait verset par verset, un peu après la fin du verset).
  const NOM_VOYELLE: Record<string, string> = { '\u064e': 'a (fatha)', '\u064f': 'ou (damma)', '\u0650': 'i (kasra)' };
  function surVoyelles(m: { cle: string; differences: { mot: number; attendu: string; entendu: string }[]; ms: number }) {
    for (const d of m.differences) {
      const w = motMushaf(m.cle, d.mot);
      noter('faute', `Voyelle différente : verset ${m.cle}, mot ${w} « ${indice ? (indice.t[rang(m.cle)]?.[w - 1] ?? '') : ''} » : attendu « ${NOM_VOYELLE[d.attendu] ?? '?'} », entendu « ${NOM_VOYELLE[d.entendu] ?? '?'} ».`);
    }
    if (!panneau) noter('info', `Voyelles du verset ${m.cle} contrôlées en ${(m.ms / 1000).toFixed(1)} s${m.differences.length ? '' : ' : aucune différence'}.`);
  }

  // À appeler directement dans le geste du doigt : indispensable sur iPhone pour ouvrir le micro.
  async function demarrer() {
    if (!moteur || enCours) return;
    journal = []; position = null; candidats = []; erreur = ''; dernierePage = 0;
    let flux: Promise<MediaStream>;
    try { flux = moteur.preparerMicro(); } catch (e) { erreur = (e as Error).message; return; }
    try {
      let passage: { surah: number; fromAyah: number; toAyah: number } | null = null;
      if (mode === 'memo') {
        const cles = indice!.c.filter((k) => { const [s, v] = k.split(':').map(Number); return s === sourate && v >= de && v <= a; });
        if (!cles.length) { moteur.liberer(); erreur = 'Passage vide : vérifie la sourate et les versets.'; return; }
        suivi = new SuiviOrdre(cles, (k) => indice!.t[rang(k)].length);
        passage = { surah: sourate, fromAyah: de, toAyah: a };
        if (panneau) { const p = page(cles[0]); if (p) route.aller(`/page/${p}`); }
      } else suivi = null;
      desabonner?.();
      desabonner = moteur.abonner((m) => {
        if (m.t === 'ev') surEvenement(m.e as Ev);
        else if (m.t === 'voyelles') surVoyelles(m as unknown as { cle: string; differences: { mot: number; attendu: string; entendu: string }[]; ms: number });
        else if (m.t === 'voyelles-erreur') noter('doute', `Voyelles non contrôlées (verset ${m.cle}).`);
      });
      await moteur.demarrer(flux, passage, (db) => { niveau = db; });
      enCours = true;
    } catch (e) {
      moteur.liberer();
      const nom = (e as Error).name;
      erreur = nom === 'NotAllowedError' || nom === 'PermissionDeniedError' ? 'Micro refusé : autorise-le dans les réglages du navigateur.' : `${nom} : ${(e as Error).message}`;
    }
  }
  async function arreter() {
    enCours = false;
    try { await moteur?.arreter(); } catch { /* déjà arrêté */ }
    desabonner?.(); desabonner = null; niveau = -100;
    noter('info', 'Arrêté.');
  }
  async function fermerPanneau() { if (enCours) await arreter(); fermer(); }
  $effect(() => () => { desabonner?.(); moteur?.liberer(); });
  $effect(() => { if (sourate && indice) { const n = nbVersets(sourate); if (n) { de = Math.min(Math.max(1, de), n); a = Math.min(Math.max(de, a), n); } } });

  const libelle = (etat: string) => etat === 'locked' ? 'Suivi' : etat === 'ambiguous' ? 'Plusieurs possibilités' : etat === 'acquiring' ? 'Recherche…' : 'Perdu';
</script>

<section class:feuille={panneau}>
  {#if panneau}<div class="entete"><h2>Récitation au micro</h2><button onclick={fermerPanneau} aria-label="Fermer">Fermer</button></div>{:else}<h1>Essai de la récitation</h1>{/if}

  {#if panneau && reglesVues === null}
    <p role="status">Chargement…</p>
  {:else if panneau && !reglesVues}
    <h3>Comment ça marche</h3>
    <ol class="regles">
      <li>Touche <strong>Commencer</strong> et récite à voix normale, dans un endroit calme.</li>
      <li><strong>Trouver ma page</strong> : l'application reconnaît ce que tu récites et ouvre la page du mushaf. Si le passage existe à plusieurs endroits, elle te propose les possibilités.</li>
      <li><strong>Vérifier un passage</strong> : tu choisis la sourate et les versets, tu récites par cœur. Elle signale les mots oubliés, ajoutés ou différents, les voyelles changées, quelques règles de prononciation et l'ordre des versets.</li>
    </ol>
    <p class="aviso"><strong>Limites.</strong> Elle peut se tromper dans les deux sens : signaler une faute qui n'en est pas une, ou en laisser passer. Elle ne remplace pas un enseignant. Elle est prévue pour une voix d'adulte, en récitation Hafs, dans un endroit calme ; elle ne juge pas tout le tajwid (par exemple un madd naturel raccourci). Les voyelles courtes (a, ou, i) sont contrôlées verset par verset, avec un léger retard : mesuré sur des récitants professionnels (environ 9 fois sur 10, sans fausse alerte sur 328 versets corrects) ; sur des apprenants, de rares fausses alertes sont possibles. Ta voix reste sur ton appareil : rien n'est enregistré ni envoyé.</p>
    <div class="ligne"><button class="actif" onclick={reglesCompris}>J'ai compris</button></div>
  {:else}
    {#if !panneau}
      <p class="aviso"><strong>Version d'essai.</strong> Elle peut se tromper dans les deux sens (fausse alerte, erreur non vue) et ne remplace pas un enseignant. Prévue pour une voix d'adulte, en récitation Hafs, dans un endroit calme. Le calcul se fait sur cet appareil ; ta voix n'est ni enregistrée ni envoyée.</p>
    {/if}
    {#if etatChargement !== 'pret'}
      {#if !panneau}<h2>1. Préparer</h2>{/if}
      <div class="ligne">
        <label>Version
          <select bind:value={version} disabled={etatChargement === 'charge'}>
            <option value="auto">Automatique</option>
            <option value="lite">Légère (environ 65 Mo)</option>
            <option value="full">Complète (environ 107 Mo)</option>
          </select>
        </label>
        <button class="actif" onclick={charger} disabled={etatChargement === 'charge'}>Télécharger et préparer</button>
      </div>
      <p class="discret">Le téléchargement n'a lieu qu'une fois ; ensuite tout marche sans réseau. Préfère le wifi.</p>
    {/if}
    {#if progression}<p role="status">{progression}</p>{/if}
    {#if erreur}<p class="indispo" role="alert">{erreur}</p>{/if}
    {#if !panneau}
      {#if infos.length}<ul class="infos">{#each infos as i}<li>{i}</li>{/each}</ul>{/if}
    {/if}
    {#if etatChargement === 'pret' && !panneau && !vitesse}<div class="ligne"><button onclick={testerVitesse}>Tester la vitesse de mon appareil</button></div>{/if}
    {#if vitesse}<p class="verdict"><strong>Vitesse : {vitesse.facteur.toFixed(1)} fois plus rapide que le temps réel.</strong> {vitesse.verdict}</p>{/if}

    {#if etatChargement === 'pret'}
      {#if !panneau}<h2>2. Réciter</h2>{/if}
      <div class="ligne">
        <button class:actif={mode === 'libre'} disabled={enCours} onclick={() => (mode = 'libre')}>Trouver ma page</button>
        <button class:actif={mode === 'memo'} disabled={enCours} onclick={() => (mode = 'memo')}>Vérifier un passage</button>
      </div>
      {#if mode === 'memo'}
        <div class="ligne">
          <label>Sourate <input type="number" min="1" max="114" bind:value={sourate} disabled={enCours} /></label>
          <label>Du verset <input type="number" min="1" max={nbVersets(sourate)} bind:value={de} disabled={enCours} /></label>
          <label>au verset <input type="number" min="1" max={nbVersets(sourate)} bind:value={a} disabled={enCours} /></label>
        </div>
      {:else if !enCours}
        <p class="discret">Récite n'importe quel passage : la page du mushaf s'ouvre toute seule.</p>
      {/if}
      <div class="ligne">
        {#if !enCours}<button class="actif" onclick={demarrer}>🎤 Commencer</button>{:else}<button onclick={arreter}>⏹ Arrêter</button>{/if}
        {#if enCours}<meter min="-80" max="0" value={niveau} aria-label="Niveau du micro"></meter>{/if}
      </div>
      {#if position}
        <p class="position" role="status">{libelle(position.etat)} : sourate {position.cle.replace(':', ', verset ')}, mot {motMushaf(position.cle, position.mot)} « {mot(position.cle, position.mot)} »
          {#if !panneau && lien(position.cle, position.mot)} — <a href={lien(position.cle, position.mot)}>ouvrir la page {page(position.cle)}</a>{/if}</p>
      {/if}
      {#if candidats.length}
        <p>Passage présent à plusieurs endroits, choisis :</p>
        <ul>{#each candidats as c}<li>Sourate {c.cle.replace(':', ', verset ')} {#if lien(c.cle, c.mot)}— <a href={lien(c.cle, c.mot)}>ouvrir la page {page(c.cle)}</a>{/if}</li>{/each}</ul>
      {/if}
      {#if journal.length}
        <h3>Journal</h3>
        <ul class="journal">{#each journal as j}<li class={j.type}>{j.texte}</li>{/each}</ul>
      {/if}
      {#if panneau}<p class="discret limites">Peut se tromper dans les deux sens ; ne remplace pas un enseignant.</p>{/if}
    {/if}
  {/if}
</section>

<style>
  section { padding: 1rem; max-width: 40rem; margin: 0 auto; }
  section.feuille { max-width: none; margin: 0; padding: .6rem 1rem; border-top: 2px solid var(--accent); background: var(--carte); max-height: 52dvh; overflow-y: auto; }
  .entete { display: flex; justify-content: space-between; align-items: center; }
  .entete h2 { margin: 0; font-size: 1.1rem; }
  .ligne { display: flex; gap: .6rem; flex-wrap: wrap; align-items: end; margin: .6rem 0; }
  label { display: flex; flex-direction: column; gap: .2rem; font-size: .9rem; color: var(--discret); }
  input[type='number'] { font: inherit; width: 5.5rem; min-height: 44px; padding: .4rem; border: 1px solid var(--bord); border-radius: 8px; background: var(--fond); color: var(--texte); }
  .aviso { border: 1px solid var(--alerte); border-radius: 8px; padding: .6rem .8rem; }
  .regles { padding-left: 1.2rem; }
  .discret { color: var(--discret); font-size: .9rem; }
  .limites { margin: .4rem 0 0; font-size: .8rem; }
  .verdict { border-left: 4px solid var(--accent); padding-left: .6rem; }
  .infos { font-size: .85rem; color: var(--discret); }
  .position { font-size: 1.1rem; }
  .journal { list-style: none; padding: 0; }
  .journal li { padding: .35rem .5rem; border-bottom: 1px solid var(--bord); font-size: .95rem; }
  .journal li.faute { color: var(--alerte); font-weight: 600; }
  .journal li.ordre { color: var(--alerte); }
  .journal li.doute { color: var(--discret); }
  .journal li.ok { color: var(--accent); }
</style>
