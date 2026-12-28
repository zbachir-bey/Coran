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
  import { memo } from '../lib/memorisation.svelte';
  import { etat } from '../lib/etat.svelte';
  import Icone from './Icone.svelte';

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

  let mode = $state<'libre' | 'memo' | 'memorisation'>('libre');
  type Bilan = { date: string; sourate: number; de: number; a: number; mots: number; justes: number; fautes: { cle: string; mot: number; texte: string }[]; surs?: string[] };
  let bilan = $state<Bilan | null>(null);
  let marques = $state<number | null>(null);
  let deOrigine = 1;
  let sourate = $state(1), de = $state(1), a = $state(7);
  let enCours = $state(false);
  let niveau = $state(-100);
  let position = $state<{ etat: string; cle: string; mot: number } | null>(null);
  let candidats = $state<{ cle: string; mot: number }[]>([]);
  let journal = $state<{ type: string; texte: string }[]>([]);
  let suivi: SuiviOrdre | null = null;
  let dernierePage = 0;
  let desabonner: (() => void) | null = null;

  // Une fois le modèle installé sur l'appareil, il se charge tout seul à l'ouverture (aucun bouton de téléchargement).
  let installee = $state<'auto' | 'lite' | 'full' | null | undefined>(moteurPartage ? 'auto' : undefined);
  lire<'auto' | 'lite' | 'full' | null>('recitation-installee', null).then((v) => { if (installee === undefined) installee = v; });
  // Garde-fou : si la page a été fermée de force (manque de mémoire sur iPad) pendant le chargement précédent, on ne relance pas
  // le chargement tout seul (boucle de plantages) : on propose de réessayer en mode allégé (sans le contrôle des voyelles).
  let plantage = $state<boolean | undefined>(moteurPartage ? false : undefined);
  let allege = $state(false);
  if (!moteurPartage) {
    lire<string | null>('recitation-chargement', null).then((v) => { plantage = !!v; });
    lire<boolean>('recitation-allege', false).then((v) => (allege = v));
  }
  $effect(() => {
    if (installee && reglesVues && plantage === false && etatChargement === 'attente') { version = installee; void charger(true); }
  });
  if (panneau) lire<boolean>('recitation-regles-vues', false).then((v) => (reglesVues = v));
  lire<boolean>('memo-indice', false).then((v) => (memo.indice = v));
  const basculerIndice = () => { memo.indice = !memo.indice; ecrire('memo-indice', memo.indice); };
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

  async function charger(auto = false, modeAllege = allege) {
    erreur = ''; infos = []; vitesse = null; etatChargement = 'charge'; plantage = false;
    allege = modeAllege; ecrire('recitation-allege', modeAllege);
    await ecrire('recitation-chargement', modeAllege ? 'allege' : 'normal'); // effacé à la fin du chargement ; resté écrit = la page a été tuée
    const t0 = performance.now();
    try {
      indice = await chargerJson<Indice>('recherche/coran.json');
      if (!indice) throw new Error('Texte du mushaf non disponible (contrôle d\'empreinte).');
      const m = new Moteur();
      const i = await m.charger(version, !modeAllege, (f, cache) => { progression = `Téléchargement et préparation : ${(f * 100).toFixed(0)} %${cache ? ' (déjà sur l\'appareil)' : ''}`; });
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
      ecrire('recitation-chargement', null);
      installee = version; ecrire('recitation-installee', version); // plus de bouton de téléchargement aux ouvertures suivantes
    } catch (e) {
      progression = '';
      ecrire('recitation-chargement', null);
      erreur = `${(e as Error).name ?? 'Erreur'} : ${(e as Error).message ?? e}`;
      etatChargement = 'erreur';
      if (auto) { installee = null; ecrire('recitation-installee', null); }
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

  // Garde le mot qui vient d'apparaître au milieu de l'écran (la page s'affiche un instant après le changement de page).
  function montrerMot(k: string, w: number) {
    let essais = 0;
    const t = setInterval(() => {
      const el = document.querySelector(`.mot[data-verset="${k}"][data-pos="${w}"]`);
      if (el) { clearInterval(t); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } else if (++essais > 20) clearInterval(t);
    }, 100);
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
      if (mode !== 'libre' && suivi && e.state === 'locked') {
        const ecart = suivi.observer(k, o.word.word);
        if (ecart) {
          noter('ordre', ecart.genre === 'hors-passage' ? `Verset ${ecart.entendu} entendu, hors du passage choisi.` : `Ordre des versets : attendu ${ecart.attendu}, entendu ${ecart.entendu} (${ecart.genre === 'saut' ? 'un verset a été sauté ou déplacé' : 'retour en arrière'}).`);
          if (mode === 'memorisation' && ecart.genre === 'saut' && ecart.attendu) { memo.faute(ecart.attendu, 1, 'verset sauté'); void arreter(); return; }
        }
      }
      if (mode === 'memorisation' && enCours && e.state === 'locked') {
        // Les mots du verset jusqu'à celui qui vient d'être entendu apparaissent ; la page suit le verset en cours.
        const w = motMushaf(k, o.word.word);
        for (let i = 1; i <= w; i++) if (!memo.fautes[`${k}:${i}`]) memo.reveler(k, i);
        const p = page(k);
        if (p && p !== dernierePage) { dernierePage = p; route.aller(`/page/${p}`); }
        montrerMot(k, w);
      }
    } else if (e.type === 'checker' && e.location) {
      const k = cle(e.location);
      const premierMot = e.errorClass === 'omitted_word' && e.location.word === 1;
      const quoi = `${premierMot ? 'premier mot du verset non entendu : verset sauté ou oublié' : etiquette(e.errorClass ?? '')}, verset ${k}, mot ${motMushaf(k, e.location.word)} « ${mot(k, e.location.word)} »`;
      if (e.state === 'confirmed') {
        noter('faute', `Erreur : ${quoi}`);
        if (mode === 'memorisation' && enCours) {
          const premier = e.errorClass === 'omitted_word' && e.location.word === 1;
          memo.faute(k, motMushaf(k, e.location.word), premier ? 'premier mot du verset non entendu : verset sauté ou oublié' : etiquette(e.errorClass ?? ''));
          void arreter();
        }
      }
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
      const texte = `voyelle différente : attendu « ${NOM_VOYELLE[d.attendu] ?? '?'} », entendu « ${NOM_VOYELLE[d.entendu] ?? '?'} »`;
      noter('faute', `Voyelle différente : verset ${m.cle}, mot ${w} « ${indice ? (indice.t[rang(m.cle)]?.[w - 1] ?? '') : ''} » : attendu « ${NOM_VOYELLE[d.attendu] ?? '?'} », entendu « ${NOM_VOYELLE[d.entendu] ?? '?'} ».`);
      if (mode === 'memorisation') memo.faute(m.cle, w, texte);
    }
    if (mode === 'memorisation' && m.differences.length && enCours) void arreter();
    if (!panneau) noter('info', `Voyelles du verset ${m.cle} contrôlées en ${(m.ms / 1000).toFixed(1)} s${m.differences.length ? '' : ' : aucune différence'}.`);
  }

  // À appeler directement dans le geste du doigt : indispensable sur iPhone pour ouvrir le micro.
  async function demarrer(reprise = false) {
    if (!moteur || enCours) return;
    journal = []; position = null; candidats = []; erreur = ''; dernierePage = 0; bilan = null;
    let flux: Promise<MediaStream>;
    try { flux = moteur.preparerMicro(); } catch (e) { erreur = (e as Error).message; return; }
    try {
      let passage: { surah: number; fromAyah: number; toAyah: number } | null = null;
      if (mode !== 'libre') {
        const cles = indice!.c.filter((k) => { const [s, v] = k.split(':').map(Number); return s === sourate && v >= de && v <= a; });
        if (!cles.length) { moteur.liberer(); erreur = 'Passage vide : vérifie la sourate et les versets.'; return; }
        suivi = new SuiviOrdre(cles, (k) => indice!.t[rang(k)].length);
        passage = { surah: sourate, fromAyah: de, toAyah: a };
        if (mode === 'memorisation') {
          if (!reprise) { memo.demarrer({}); deOrigine = de; } else memo.actif = true;
          const lettres: Record<string, string[]> = {};
          for (const k of indice!.c) { const [s, v] = k.split(':').map(Number); if (s === sourate && v >= 1 && v <= a) lettres[k] = indice!.t[rang(k)].map((x) => [...x].find((c) => !/[\u064b-\u065f\u0670\u06d6-\u06ed]/.test(c)) ?? ''); }
          memo.lettres = lettres;
        } else memo.fin();
        if (panneau) { const p = page(cles[0]); if (p) route.aller(`/page/${p}`); }
      } else { suivi = null; memo.fin(); }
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
  function faireBilan() {
    if (mode !== 'memorisation') return;
    let mots = 0, justes = 0;
    const surs: string[] = [];
    for (const k of indice!.c) {
      const [s, v] = k.split(':').map(Number); if (s !== sourate || v < deOrigine || v > a) continue;
      const n = indice!.t[rang(k)].length; mots += n;
      let tous = 0;
      for (let i = 1; i <= n; i++) if (memo.revele[`${k}:${i}`] && !memo.fautes[`${k}:${i}`]) { justes++; tous++; }
      if (n && tous === n) surs.push(k);
    }
    const fautes = Object.entries(memo.fautes).map(([c, texte]) => { const x = c.split(':'); return { cle: `${x[0]}:${x[1]}`, mot: Number(x[2]), texte }; });
    bilan = { date: new Date().toISOString(), sourate, de: deOrigine, a, mots, justes, fautes, surs }; marques = null;
    lire<Bilan[]>('memo-bilans', []).then((l) => ecrire('memo-bilans', [bilan!, ...l].slice(0, 50)));
  }
  /** Marque comme « connus » les versets récités en entier sans aucune erreur (donnée de l'accueil). */
  function marquerSurs() {
    if (!bilan?.surs?.length) return;
    etat.definirVersets(bilan.surs, true);
    marques = bilan.surs.length;
  }
  const nbErreurs = $derived(mode === 'memorisation' ? Object.keys(memo.fautes).length : journal.filter((j) => j.type === 'faute').length);
  /** Reprend la récitation au verset de la première faute : les mots de ce verset et des suivants sont de nouveau cachés. */
  function reprendre() {
    const premiere = Object.keys(memo.fautes).map((c) => c.split(':').map(Number)).sort((x, y) => x[1] - y[1] || x[2] - y[2])[0];
    de = premiere ? premiere[1] : de;
    memo.effacerDepuis(sourate, de);
    void demarrer(true);
  }
  /** « Je ne sais plus » : montre les mots restants du verset en cours ; compte comme un oubli. */
  function montrer() {
    const k = position?.cle ?? Object.keys(memo.fautes)[0]?.split(':').slice(0, 2).join(':');
    if (!k) return;
    const n = memo.lettres[k]?.length ?? 0;
    for (let i = 1; i <= n; i++) if (!memo.revele[`${k}:${i}`]) memo.faute(k, i, 'montré : oublié');
    if (enCours) void arreter();
  }
  async function arreter() {
    if (!enCours) return;
    enCours = false;
    try { await moteur?.arreter(); } catch { /* déjà arrêté */ }
    desabonner?.(); desabonner = null; niveau = -100;
    noter('info', 'Arrêté.');
    faireBilan();
  }
  async function fermerPanneau() { if (enCours) await arreter(); memo.fin(); fermer(); }
  $effect(() => () => { desabonner?.(); moteur?.liberer(); });
  $effect(() => { if (sourate && indice) { const n = nbVersets(sourate); if (n) { de = Math.min(Math.max(1, de), n); a = Math.min(Math.max(de, a), n); } } });

  // Pendant la mémorisation, la feuille se réduit pour laisser voir la page effacée.
  const compact = $derived(mode === 'memorisation' && (enCours || !!bilan));
  const libelle = (etat: string) => etat === 'locked' ? 'Suivi' : etat === 'ambiguous' ? 'Plusieurs possibilités' : etat === 'acquiring' ? 'Recherche…' : 'Perdu';
</script>

<section class:feuille={panneau} class:verre={panneau} class:compact>
  {#if panneau}<div class="entete"><h2>Récitation au micro</h2><button onclick={fermerPanneau} aria-label="Fermer">Fermer</button></div>{:else}<h1>Essai de la récitation</h1>{/if}

  {#if panneau && reglesVues === null}
    <p role="status">Chargement…</p>
  {:else if panneau && !reglesVues}
    <h3>Comment ça marche</h3>
    <ol class="regles">
      <li>Touche <strong>Commencer</strong> et récite à voix normale, dans un endroit calme.</li>
      <li><strong>Trouver ma page</strong> : l'application reconnaît ce que tu récites et ouvre la page du mushaf. Si le passage existe à plusieurs endroits, elle te propose les possibilités.</li>
      <li><strong>Vérifier un passage</strong> : tu choisis la sourate et les versets, tu récites par cœur. Elle signale les mots oubliés, ajoutés ou différents, les voyelles changées, quelques règles de prononciation et l'ordre des versets.</li>
      <li><strong>Mémoriser (page effacée)</strong> : la page du mushaf s'efface ; chaque mot réapparaît quand il a été entendu. À la première erreur, l'écoute s'arrête et le mot est entouré. Un bilan est gardé sur l'appareil.</li>
    </ol>
    <p class="aviso"><strong>Limites.</strong> Elle peut se tromper dans les deux sens : signaler une faute qui n'en est pas une, ou en laisser passer. Elle ne remplace pas un enseignant. <strong>Seuls les mots, l'ordre des versets et les voyelles courtes sont contrôlés : le reste du tajwid (madd, ghunna, qalqalah, lettres proches) ne l'est pas.</strong> Elle est prévue pour une voix d'adulte, en récitation Hafs, dans un endroit calme ; elle ne juge pas tout le tajwid (par exemple un madd naturel raccourci). Les voyelles courtes (a, ou, i) sont contrôlées verset par verset, avec un léger retard : mesuré sur des récitants professionnels (environ 9 fois sur 10, sans fausse alerte sur 328 versets corrects) ; sur des apprenants, de rares fausses alertes sont possibles. Ta voix reste sur ton appareil : rien n'est enregistré ni envoyé.</p>
    <div class="ligne"><button class="actif" onclick={reglesCompris}>J'ai compris</button></div>
  {:else}
    {#if !panneau}
      <p class="aviso"><strong>Version d'essai.</strong> Elle peut se tromper dans les deux sens (fausse alerte, erreur non vue) et ne remplace pas un enseignant. Prévue pour une voix d'adulte, en récitation Hafs, dans un endroit calme. Le calcul se fait sur cet appareil ; ta voix n'est ni enregistrée ni envoyée.</p>
    {/if}
    {#if etatChargement !== 'pret' && (installee === null || etatChargement === 'erreur')}
      {#if !panneau}<h2>1. Préparer</h2>{/if}
      <div class="ligne">
        <label>Version
          <select bind:value={version} disabled={etatChargement === 'charge'}>
            <option value="auto">Automatique</option>
            <option value="lite">Légère (environ 65 Mo)</option>
            <option value="full">Complète (environ 107 Mo)</option>
          </select>
        </label>
        <button class="actif" onclick={() => charger()} disabled={etatChargement === 'charge'}>Télécharger et préparer</button>
      </div>
      <p class="discret">Le téléchargement n'a lieu qu'une fois ; ensuite tout marche sans réseau. Préfère le wifi.</p>
    {/if}
    {#if plantage && etatChargement === 'attente'}
      <p class="indispo" role="alert">Le chargement précédent ne s'est pas terminé : l'appareil a sans doute manqué de mémoire. Pour éviter de recommencer en boucle, rien n'est relancé tout seul.</p>
      <div class="ligne">
        <button class="actif" onclick={() => { version = 'lite'; void charger(true, true); }}>Réessayer en mode allégé</button>
        <button onclick={() => { version = installee ?? 'auto'; void charger(true, false); }}>Réessayer normalement</button>
      </div>
      <p class="discret">Le mode allégé charge la version légère sans le contrôle des voyelles (le suivi des mots et des versets reste actif).</p>
    {/if}
    {#if installee && etatChargement === 'charge' && !progression}<p role="status">Préparation sur l'appareil…</p>{/if}
    {#if progression}<p role="status">{progression}</p>{/if}
    {#if erreur}<p class="indispo" role="alert">{erreur}</p>{/if}
    {#if !panneau}
      {#if infos.length}<ul class="infos">{#each infos as i}<li>{i}</li>{/each}</ul>{/if}
    {/if}
    {#if etatChargement === 'pret' && !panneau && !vitesse}<div class="ligne"><button onclick={testerVitesse}>Tester la vitesse de mon appareil</button></div>{/if}
    {#if vitesse}<p class="verdict"><strong>Vitesse : {vitesse.facteur.toFixed(1)} fois plus rapide que le temps réel.</strong> {vitesse.verdict}</p>{/if}

    {#if etatChargement === 'pret'}
      {#if !panneau}<h2>2. Réciter</h2>{/if}
      {#if !compact}<div class="ligne">
        <button class:actif={mode === 'libre'} disabled={enCours} onclick={() => (mode = 'libre')}>Trouver ma page</button>
        <button class:actif={mode === 'memo'} disabled={enCours} onclick={() => (mode = 'memo')}>Vérifier un passage</button>
        <button class:actif={mode === 'memorisation'} disabled={enCours} onclick={() => (mode = 'memorisation')}>Mémoriser (page effacée)</button>
      </div>{/if}
      {#if mode !== 'libre' && !compact}
        <div class="ligne">
          <label>Sourate <input type="number" min="1" max="114" bind:value={sourate} disabled={enCours} /></label>
          <label>Du verset <input type="number" min="1" max={nbVersets(sourate)} bind:value={de} disabled={enCours} /></label>
          <label>au verset <input type="number" min="1" max={nbVersets(sourate)} bind:value={a} disabled={enCours} /></label>
        </div>
      {:else if !enCours && mode === 'libre'}
        <p class="discret">Récite n'importe quel passage : la page du mushaf s'ouvre toute seule.</p>
      {/if}
      {#if mode === 'memorisation'}
        {#if !compact}<label class="case"><input type="checkbox" checked={memo.indice} onchange={basculerIndice} /> Indice : première lettre de chaque mot</label>{/if}
        {#if !enCours && !bilan}<p class="discret">La page s'efface. Récite le passage : chaque mot apparaît quand il a été entendu. À la première erreur, l'écoute s'arrête et le mot est entouré. Le contrôle des voyelles se fait à la fin de chaque verset.</p>{/if}
      {/if}
      {#if enCours && mode !== 'libre'}
        <div class="barre-tarteel" role="group" aria-label="Contrôle de la récitation">
          <span class="erreurs" class:ko={nbErreurs > 0} role="status"><Icone nom="alerte" taille={18} /> Erreurs <strong>{nbErreurs}</strong></span>
          {#if mode === 'memorisation'}
            <button class="rond" aria-pressed={memo.apercu} aria-label={memo.apercu ? 'Cacher de nouveau la page' : 'Coup d\'œil : voir la page'} onclick={() => (memo.apercu = !memo.apercu)}><Icone nom={memo.apercu ? 'oeilBarre' : 'oeil'} taille={22} /></button>
          {/if}
          <meter min="-80" max="0" value={niveau} aria-label="Niveau du micro"></meter>
          <button class="rond arret" onclick={arreter} aria-label="Arrêter"><Icone nom="arret" taille={22} /></button>
        </div>
      {/if}
      <div class="ligne">
        {#if !enCours}<button class="actif bouton-micro" onclick={() => demarrer()}><Icone nom="micro" taille={20} /> Commencer</button>{:else if mode === 'libre'}<button onclick={arreter}><Icone nom="arret" taille={18} /> Arrêter</button>{/if}
        {#if mode === 'memorisation' && memo.actif && (enCours || bilan)}<button onclick={montrer}>Je ne sais plus : montrer le verset</button>{/if}
        {#if enCours && mode === 'libre'}<meter min="-80" max="0" value={niveau} aria-label="Niveau du micro"></meter>{/if}
      </div>
      {#if position}
        <p class="position" role="status">{libelle(position.etat)} : sourate {position.cle.replace(':', ', verset ')}, mot {motMushaf(position.cle, position.mot)} « {mot(position.cle, position.mot)} »
          {#if !panneau && lien(position.cle, position.mot)} — <a href={lien(position.cle, position.mot)}>ouvrir la page {page(position.cle)}</a>{/if}</p>
      {/if}
      {#if candidats.length}
        <p>Passage présent à plusieurs endroits, choisis :</p>
        <ul>{#each candidats as c}<li>Sourate {c.cle.replace(':', ', verset ')} {#if lien(c.cle, c.mot)}— <a href={lien(c.cle, c.mot)}>ouvrir la page {page(c.cle)}</a>{/if}</li>{/each}</ul>
      {/if}
      {#if bilan}
        <div class="bilan" role="status">
          <h3>Bilan</h3>
          <p>{bilan.justes} mot{bilan.justes > 1 ? 's' : ''} récité{bilan.justes > 1 ? 's' : ''} sans erreur sur {bilan.mots} du passage (sourate {bilan.sourate}, versets {bilan.de} à {bilan.a}).</p>
          {#if bilan.fautes.length}
            <ul>{#each bilan.fautes as f}<li>Verset {f.cle}, mot {f.mot} : {f.texte}</li>{/each}</ul>
            <div class="ligne"><button class="actif" onclick={reprendre}>Reprendre au verset de l'erreur</button></div>
          {:else}<p>Aucune erreur signalée. Le contrôle peut en laisser passer : il ne remplace pas un enseignant.</p>{/if}
          {#if bilan.surs?.length}
            <div class="ligne"><button class="actif" onclick={marquerSurs} disabled={marques !== null}>{marques === null ? `Marquer ${bilan.surs.length} verset${bilan.surs.length > 1 ? 's' : ''} sans erreur comme connu${bilan.surs.length > 1 ? 's' : ''}` : `${marques} verset${marques > 1 ? 's' : ''} marqué${marques > 1 ? 's' : ''} comme connu${marques > 1 ? 's' : ''}`}</button></div>
          {/if}
          <div class="ligne"><button onclick={() => { memo.fin(); bilan = null; }}>Réafficher la page</button></div>
          <p class="discret">Bilan gardé sur cet appareil seulement.</p>
        </div>
      {/if}
      {#if journal.length && !compact}
        <h3>Journal</h3>
        <ul class="journal">{#each journal as j}<li class={j.type}>{j.texte}</li>{/each}</ul>
      {/if}
      {#if panneau && !compact}<p class="discret limites">Contrôlés : les mots, l'ordre des versets et les voyelles courtes. Le reste du tajwid (madd, ghunna, qalqalah, lettres proches) n'est pas contrôlé. Peut se tromper dans les deux sens ; ne remplace pas un enseignant.</p>{/if}
    {/if}
  {/if}
</section>

<style>
  section { padding: 1rem; max-width: 40rem; margin: 0 auto; }
  section.feuille { max-width: none; margin: 0 .6rem .5rem; padding: .6rem 1rem; border-radius: 22px; max-height: 52dvh; overflow-y: auto; }
  section.feuille.compact { max-height: 34dvh; padding-top: .3rem; }
  .entete { display: flex; justify-content: space-between; align-items: center; }
  .entete h2 { margin: 0; font-size: 1.1rem; }
  .ligne { display: flex; gap: .6rem; flex-wrap: wrap; align-items: end; margin: .6rem 0; }
  label { display: flex; flex-direction: column; gap: .2rem; font-size: .9rem; color: var(--discret); }
  input[type='number'] { font: inherit; width: 5.5rem; min-height: 44px; padding: .4rem; border: 1px solid var(--bord); border-radius: 8px; background: var(--fond); color: var(--texte); }
  .aviso { border: 1px solid var(--alerte); border-radius: 8px; padding: .6rem .8rem; }
  .regles { padding-left: 1.2rem; }
  .discret { color: var(--discret); font-size: .9rem; }
  .limites { margin: .4rem 0 0; font-size: .8rem; }
  .case { flex-direction: row; align-items: center; gap: .5rem; }
  .bouton-micro { display: inline-flex; align-items: center; gap: .4rem; }
  .barre-tarteel { background: var(--fond); border: 1px solid var(--bord); display: flex; align-items: center; gap: .6rem; padding: .35rem .5rem .35rem .9rem; border-radius: 999px; margin: .4rem 0; }
  .barre-tarteel .erreurs { display: inline-flex; align-items: center; gap: .35rem; font-size: .95rem; color: var(--discret); margin-right: auto; }
  .barre-tarteel .erreurs.ko { color: var(--alerte); }
  .barre-tarteel meter { width: 4.5rem; }
  .barre-tarteel .rond { width: 44px; height: 44px; min-height: 44px; padding: 0; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; }
  .barre-tarteel .rond.arret { background: var(--accent); color: var(--fond); border-color: var(--accent); }
  .barre-tarteel .rond[aria-pressed='true'] { background: var(--accent); color: var(--fond); border-color: var(--accent); }
  .bilan { border: 1px solid var(--accent); border-radius: 8px; padding: .4rem .8rem; }
  .bilan h3 { margin: .3rem 0; }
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
