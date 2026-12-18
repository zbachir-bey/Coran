<script lang="ts">
  // Page d'essai de la récitation au micro (étape 6a). Elle n'est pas dans la barre de navigation : #/recitation-test.
  // Tout se calcule sur l'appareil. L'audio n'est ni enregistré ni envoyé. Le texte affiché vient du mushaf importé, jamais du module.
  import type { Microphone, PreparedMicrophone, Tilawa } from '@tilawa/core/web';
  import type { EngineEvent, TilawaSession } from '@tilawa/core';
  import { chargerJson } from '../lib/donnees';
  import { SuiviOrdre, motMushaf } from '../lib/ordre.js';

  type Indice = { c: string[]; p: number[]; t: string[][] };
  type Web = typeof import('@tilawa/core/web');

  const base = new URL('./recitation/v3/', document.baseURI).href;
  let version = $state<'auto' | 'lite' | 'full'>('auto');
  let etatChargement = $state<'attente' | 'charge' | 'pret' | 'erreur'>('attente');
  let progression = $state('');
  let infos = $state<string[]>([]);
  let vitesse = $state<{ facteur: number; verdict: string } | null>(null);
  let erreur = $state('');
  let indice: Indice | null = null;
  let web: Web | null = null;
  let tilawa: Tilawa | null = null;

  let mode = $state<'libre' | 'memo'>('libre');
  let sourate = $state(1), de = $state(1), a = $state(7);
  let enCours = $state(false);
  let niveau = $state(-100);
  let position = $state('');
  let candidats = $state<{ cle: string; mot: number }[]>([]);
  let journal = $state<{ type: string; texte: string }[]>([]);
  let session: TilawaSession | null = null;
  let micro: Microphone | null = null;
  let suivi: SuiviOrdre | null = null;

  const etiquettes: Record<string, string> = { wrong_word: 'mot différent de celui attendu', omitted_word: 'mot oublié', added_word: 'mot ajouté', skipped_passage: 'passage sauté' };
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
      web = await import('@tilawa/core/web');
      tilawa = await web.createTilawa({
        tier: version === 'auto' ? 'auto' : version,
        assetBase: base,
        telemetry: false,
        onProgress: (p) => { progression = `${p.stage} : ${(p.fraction * 100).toFixed(0)} %${p.fromCache ? ' (déjà sur l\'appareil)' : ''}`; },
      });
      const m = tilawa.model;
      const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory;
      infos = [
        `Version : ${m.tier === 'lite' ? 'légère' : 'complète'} (${m.id})`,
        `Moteur de calcul : ${m.backend}${m.fallbacks.length ? ` (essais écartés : ${m.fallbacks.join(' ; ')})` : ''}`,
        `Chargement : ${((performance.now() - t0) / 1000).toFixed(1)} s`,
        `Mémoire annoncée par l'appareil : ${mem ? mem + ' Go' : 'inconnue (normal sur iPhone)'} ; cœurs : ${navigator.hardwareConcurrency ?? 'inconnu'}`,
      ];
      if (typeof navigator.storage?.persist === 'function') navigator.storage.persist().catch(() => {});
      await testerVitesse();
      etatChargement = 'pret';
    } catch (e) {
      erreur = `${(e as Error).name ?? 'Erreur'} : ${(e as Error).message ?? e}`;
      etatChargement = 'erreur';
    }
  }

  // Dix secondes de bruit léger : le calcul coûte pareil quel que soit le son. On mesure combien de fois plus vite que le temps réel.
  async function testerVitesse() {
    progression = 'Test de vitesse…';
    const s = tilawa!.startFreeRecitation();
    const x = new Float32Array(16000 * 10);
    for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * 0.01;
    const t0 = performance.now();
    for (let i = 0; i < x.length; i += 4800) await s.pushAudio(x.subarray(i, i + 4800), 16000);
    await s.end();
    s.dispose();
    const facteur = 10 / ((performance.now() - t0) / 1000);
    const verdict = facteur >= 4 ? 'Fluide : ton appareil calcule bien plus vite que tu ne récites.'
      : facteur >= 1.5 ? 'Limite : ça marchera, avec un petit retard. Utilise la version légère.'
      : 'Trop lent : les mots apparaîtraient en retard. Utilise la version légère, ou un appareil plus récent.';
    vitesse = { facteur, verdict };
    progression = '';
  }

  function surEvenement(e: EngineEvent) {
    if (e.type === 'position') {
      const o = e.observed[0];
      if (!o) return;
      const k = cle(o.word);
      position = `${e.state === 'locked' ? 'Suivi' : e.state === 'ambiguous' ? 'Plusieurs possibilités' : e.state === 'acquiring' ? 'Recherche…' : 'Perdu'} : sourate ${o.word.surah}, verset ${o.word.ayah}, mot ${motMushaf(k, o.word.word)} « ${mot(k, o.word.word)} »`;
      candidats = e.state === 'ambiguous' ? (e.hypotheses ?? []).slice(0, 6).map((h: { word: { surah: number; ayah: number; word: number } }) => ({ cle: cle(h.word), mot: h.word.word })) : [];
      if (mode === 'memo' && suivi && e.state === 'locked') {
        const ecart = suivi.observer(k, o.word.word);
        if (ecart) noter('ordre', ecart.genre === 'hors-passage' ? `Verset ${ecart.entendu} entendu, hors du passage choisi.` : `Ordre des versets : attendu ${ecart.attendu}, entendu ${ecart.entendu} (${ecart.genre === 'saut' ? 'un verset a été sauté ou déplacé' : 'retour en arrière'}).`);
      }
    } else if (e.type === 'checker') {
      const k = cle(e.location);
      const quoi = `${etiquettes[e.errorClass] ?? e.errorClass}, verset ${k}, mot ${motMushaf(k, e.location.word)} « ${mot(k, e.location.word)} »`;
      if (e.state === 'confirmed') noter('faute', `Erreur confirmée : ${quoi}`);
      else if (e.state === 'suspected') noter('doute', `Doute : ${quoi}`);
      else if (e.state === 'resolved') noter('ok', `Corrigé par toi : ${quoi}`);
      else noter('doute', `Non évalué (audio trop flou) : ${quoi}`);
    }
  }

  // À appeler directement dans le geste du doigt : indispensable sur iPhone pour ouvrir le micro.
  async function demarrer() {
    if (!web || !tilawa || enCours) return;
    const prepare: PreparedMicrophone = web.prepareMicrophone();
    journal = []; position = ''; candidats = []; erreur = '';
    try {
      if (mode === 'memo') {
        const cles = indice!.c.filter((k) => { const [s, v] = k.split(':').map(Number); return s === sourate && v >= de && v <= a; });
        if (!cles.length) { prepare.release(); erreur = 'Passage vide : vérifie la sourate et les versets.'; return; }
        suivi = new SuiviOrdre(cles, (k) => indice!.t[rang(k)].length);
        session = tilawa.startMemorization({ surah: sourate, fromAyah: de, toAyah: a }, { confirm: { after: 'next-word' } });
      } else { suivi = null; session = tilawa.startFreeRecitation(); }
      session.subscribe(surEvenement);
      micro = await tilawa.listen(session, { prepared: prepare, onLevel: (db) => { niveau = db; } });
      enCours = true;
    } catch (e) {
      prepare.release();
      const r = (e as { reason?: string }).reason;
      erreur = r === 'denied' ? 'Micro refusé : autorise-le dans les réglages du navigateur.' : r === 'insecure-context' ? 'Le micro demande une connexion sécurisée (https).' : `${(e as Error).name} : ${(e as Error).message}`;
    }
  }
  async function arreter() {
    enCours = false;
    try { await micro?.stop(); } catch { /* déjà arrêté */ }
    session?.dispose(); micro = null; session = null; niveau = -100;
    noter('info', 'Arrêté.');
  }
  $effect(() => () => { micro?.stop().catch(() => {}); tilawa?.dispose().catch(() => {}); });
  $effect(() => { if (sourate && indice) { const n = nbVersets(sourate); if (n) { de = Math.min(Math.max(1, de), n); a = Math.min(Math.max(de, a), n); } } });
</script>

<section>
  <h1>Essai de la récitation</h1>
  <p class="aviso"><strong>Version d'essai.</strong> Elle peut se tromper dans les deux sens (fausse alerte, erreur non vue) et ne remplace pas un enseignant. Prévue pour une voix d'adulte, en récitation Hafs, dans un endroit calme. Le calcul se fait sur cet appareil ; ta voix n'est ni enregistrée ni envoyée.</p>

  <h2>1. Préparer</h2>
  <div class="ligne">
    <label>Version
      <select bind:value={version} disabled={etatChargement === 'charge' || etatChargement === 'pret'}>
        <option value="auto">Automatique</option>
        <option value="lite">Légère (environ 65 Mo)</option>
        <option value="full">Complète (environ 107 Mo)</option>
      </select>
    </label>
    <button onclick={charger} disabled={etatChargement === 'charge' || etatChargement === 'pret'}>{etatChargement === 'pret' ? 'Prêt' : 'Télécharger et préparer'}</button>
  </div>
  <p class="discret">Le téléchargement n'a lieu qu'une fois ; ensuite tout marche sans réseau. Préfère le wifi.</p>
  {#if progression}<p role="status">{progression}</p>{/if}
  {#if erreur}<p class="indispo" role="alert">{erreur}</p>{/if}
  {#if infos.length}<ul class="infos">{#each infos as i}<li>{i}</li>{/each}</ul>{/if}
  {#if vitesse}<p class="verdict"><strong>Vitesse : {vitesse.facteur.toFixed(1)} fois plus rapide que le temps réel.</strong> {vitesse.verdict}</p>{/if}

  {#if etatChargement === 'pret'}
    <h2>2. Réciter</h2>
    <div class="ligne">
      <button class:actif={mode === 'libre'} disabled={enCours} onclick={() => (mode = 'libre')}>Écoute libre</button>
      <button class:actif={mode === 'memo'} disabled={enCours} onclick={() => (mode = 'memo')}>Mémorisation</button>
    </div>
    {#if mode === 'libre'}
      <p class="discret">Récite n'importe quel passage : l'essai cherche où tu en es. Si le passage existe à plusieurs endroits, il propose les possibilités.</p>
    {:else}
      <p class="discret">Choisis le passage à réciter par cœur : l'essai t'indique les mots faux ou oubliés et l'ordre des versets.</p>
      <div class="ligne">
        <label>Sourate <input type="number" min="1" max="114" bind:value={sourate} disabled={enCours} /></label>
        <label>Du verset <input type="number" min="1" max={nbVersets(sourate)} bind:value={de} disabled={enCours} /></label>
        <label>au verset <input type="number" min="1" max={nbVersets(sourate)} bind:value={a} disabled={enCours} /></label>
      </div>
    {/if}
    <div class="ligne">
      {#if !enCours}<button class="actif" onclick={demarrer}>🎤 Commencer</button>{:else}<button onclick={arreter}>⏹ Arrêter</button>{/if}
      {#if enCours}<meter min="-80" max="0" value={niveau} aria-label="Niveau du micro"></meter>{/if}
    </div>
    {#if position}<p class="position" role="status">{position}</p>{/if}
    {#if candidats.length}
      <p>Passage présent à plusieurs endroits, choisis :</p>
      <ul>{#each candidats as c}<li>Sourate {c.cle.replace(':', ', verset ')} {#if lien(c.cle, c.mot)}— <a href={lien(c.cle, c.mot)}>ouvrir la page {page(c.cle)}</a>{/if}</li>{/each}</ul>
    {:else if position && mode === 'libre' && position.startsWith('Suivi')}
      {@const o = position.match(/sourate (\d+), verset (\d+)/)}
      {#if o}{@const k = `${o[1]}:${o[2]}`}{#if lien(k, 1)}<p><a href={`#/page/${page(k)}?mot=${k}:1`}>Ouvrir la page {page(k)} du mushaf</a></p>{/if}{/if}
    {/if}
    {#if journal.length}
      <h3>Journal</h3>
      <ul class="journal">{#each journal as j}<li class={j.type}>{j.texte}</li>{/each}</ul>
    {/if}
  {/if}
</section>

<style>
  section { padding: 1rem; max-width: 40rem; margin: 0 auto; }
  .ligne { display: flex; gap: .6rem; flex-wrap: wrap; align-items: end; margin: .6rem 0; }
  label { display: flex; flex-direction: column; gap: .2rem; font-size: .9rem; color: var(--discret); }
  input[type='number'] { font: inherit; width: 5.5rem; min-height: 44px; padding: .4rem; border: 1px solid var(--bord); border-radius: 8px; background: var(--carte); color: var(--texte); }
  .aviso { border: 1px solid var(--alerte); border-radius: 8px; padding: .6rem .8rem; }
  .discret { color: var(--discret); font-size: .9rem; }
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
