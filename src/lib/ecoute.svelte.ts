// Écoute du Coran : un verset seul, un verset en boucle, un passage ; la lecture continue écran verrouillé (Media Session).
// L'audio est lu en streaming depuis la source du récitant choisi ; rien n'est copié dans l'application ni dans le dépôt.
import { lire, ecrire } from './db';

const p3 = (n: number) => String(n).padStart(3, '0');
export const RECITANTS = {
  alafasy: { nom: 'Mishari Alafasy', source: 'Quran Foundation', chapitre: { id: 7, url: (s: number) => `https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/${s}.mp3` }, url: (s: number, a: number) => `https://verses.quran.foundation/Alafasy/mp3/${p3(s)}${p3(a)}.mp3` },
  jaber: { nom: 'Ali Jaber', source: 'EveryAyah.com', chapitre: null, url: (s: number, a: number) => `https://everyayah.com/data/Ali_Jaber_64kbps/${p3(s)}${p3(a)}.mp3` },
  basit: { nom: 'Abdul Basit Abdus Samad (murattal)', source: 'EveryAyah.com', chapitre: { id: 2, url: (s: number) => `https://download.quranicaudio.com/qdc/abdul_baset/murattal/${s}.mp3` }, url: (s: number, a: number) => `https://everyayah.com/data/Abdul_Basit_Murattal_64kbps/${p3(s)}${p3(a)}.mp3` },
  husary: { nom: 'Mahmoud Khalil Al-Hussari (murattal)', source: 'EveryAyah.com', chapitre: { id: 6, url: (s: number) => `https://download.quranicaudio.com/qdc/khalil_al_husary/murattal/${s}.mp3` }, url: (s: number, a: number) => `https://everyayah.com/data/Husary_64kbps/${p3(s)}${p3(a)}.mp3` },
  suwaid: { nom: 'Ayman Suwaid', source: 'EveryAyah.com', chapitre: null, url: (s: number, a: number) => `https://everyayah.com/data/Ayman_Sowaid_64kbps/${p3(s)}${p3(a)}.mp3` },
} as const;
export type IdRecitant = keyof typeof RECITANTS;

type Plan = { liste: string[]; mode: 'verset' | 'passage'; repetitions: number; seul: boolean; /** Toutes les clés « s:a » du Coran : si présent, à la fin de la sourate (sans boucle) on enchaîne sur la suivante. */ suite?: string[] };

class Ecoute {
  recitant = $state<IdRecitant>('alafasy');
  etat = $state<'arret' | 'lecture' | 'pause'>('arret');
  courant = $state<string | null>(null);
  plan = $state<Plan | null>(null);
  /** Tours faits : verset en cours / passage entier. */
  tourVerset = $state(0);
  tourPassage = $state(0);
  erreur = $state('');
  /** Raccourci « Boucle » de la barre de lecture : répète sans fin le verset en cours (s'efface à l'arrêt). */
  boucle = $state(false);
  /** Panneau « Écouter » : ouvert par un bouton, avec un verset de départ éventuel. */
  panneauOuvert = $state(false);
  depart = $state<{ sourate: number; verset: number } | null>(null);

  private audio: HTMLAudioElement | null = null;
  /** Versets déjà téléchargés sur l'appareil (adresse du fichier → adresse locale blob:), pour enchaîner sans réseau écran verrouillé. */
  private stock = new Map<string, string>();
  private encours = new Set<string>();
  private essais = 0;
  /** Sourate entière lue d'un seul fichier (récitants qui en publient un) : le téléphone n'a rien à enchaîner écran verrouillé, et la boucle est faite par le navigateur lui-même. */
  private chap: { s: number; debuts: number[] } | null = null;
  private jeton = 0;
  private index = 0;
  private finSeul: (() => void) | null = null;

  constructor() { lire<IdRecitant>('ecoute-recitant', 'alafasy').then((r) => { if (r in RECITANTS) this.recitant = r; }); }

  choisirRecitant(r: IdRecitant) { this.recitant = r; ecrire('ecoute-recitant', r); }
  ouvrirPanneau(sourate?: number, verset?: number) { this.depart = sourate && verset ? { sourate, verset } : null; this.panneauOuvert = true; }
  /** Vrai quand ce verset est lu seul (icône ▶ d'un verset). */
  joueSeul(cle: string) { return this.etat !== 'arret' && !!this.plan?.seul && this.courant === cle; }

  private element(): HTMLAudioElement {
    if (this.audio) return this.audio;
    const a = new Audio();
    a.preload = 'auto';
    a.addEventListener('ended', () => this.fini());
    a.addEventListener('timeupdate', () => this.suivreChapitre());
    // Une erreur passagère (réseau coupé un instant, écran verrouillé) ne doit pas arrêter toute l'écoute : on réessaie ce verset trois fois.
    a.addEventListener('error', () => {
      if (this.etat === 'arret' || !this.plan) return;
      if (this.chap) { this.chap = null; a.loop = false; this.jouer(); return; } // fichier de sourate indisponible : on enchaîne les versets
      for (const [u, b] of this.stock) if (b === a.src) { URL.revokeObjectURL(b); this.stock.delete(u); }
      if (this.essais < 3) { this.essais++; const n = this.essais; setTimeout(() => { if (this.etat !== 'arret' && this.essais === n) this.jouer(true); }, 1000 * n); return; }
      this.erreur = 'Écoute impossible (hors connexion ?).'; this.arreter();
    });
    a.addEventListener('play', () => { if (this.etat !== 'arret') { this.etat = 'lecture'; this.maj(); } });
    a.addEventListener('pause', () => { if (this.etat === 'lecture' && !a.ended) { this.etat = 'pause'; this.maj(); } });
    this.audio = a;
    return a;
  }
  /** Verset unique répété sans fin : le navigateur boucle lui-même (plus fiable écran verrouillé). */
  private boucleVerset(p: Plan) { return p.liste.length === 1 && (this.boucle || (!p.seul && p.repetitions === 0)); }
  private maj() { if ('mediaSession' in navigator) navigator.mediaSession.playbackState = this.etat === 'lecture' ? 'playing' : this.etat === 'pause' ? 'paused' : 'none'; }
  private declarerEcranVerrouille() {
    if (!('mediaSession' in navigator)) return;
    const ms = navigator.mediaSession;
    const [s, a] = this.courant!.split(':').map(Number);
    ms.metadata = new MediaMetadata({ title: `Sourate ${s}, verset ${a}`, artist: RECITANTS[this.recitant].nom, album: 'Coran' });
    const h = (n: MediaSessionAction, f: (() => void) | null) => { try { ms.setActionHandler(n, f); } catch { /* action non prise en charge */ } };
    h('play', () => this.reprendre()); h('pause', () => this.pause()); h('stop', () => this.arreter());
    const liste = !this.plan?.seul && (this.plan?.liste.length ?? 0) > 1;
    h('seekbackward', () => this.sauter(-5)); h('seekforward', () => this.sauter(5));
    h('previoustrack', liste ? () => this.precedent() : null); h('nexttrack', liste ? () => this.suivant() : null);
  }
  private jouer(reessai = false) {
    if (!reessai) this.essais = 0;
    const p = this.plan!; const cle = p.liste[this.index]; this.courant = cle;
    const [s, a] = cle.split(':').map(Number);
    const el = this.element();
    // Un seul verset répété sans fin : la lecture en boucle du navigateur est la plus fiable écran verrouillé.
    el.loop = this.boucleVerset(p);
    const url = RECITANTS[this.recitant].url(s, a);
    // Si le verset est déjà sur l'appareil, on lit la copie locale (aucun réseau nécessaire au moment de l'enchaînement).
    const source = this.stock.get(url) ?? url;
    this.erreur = '';
    this.etat = 'lecture';
    // Même fichier (répétition) : on revient au début sans recharger, ce qui marche aussi écran verrouillé.
    if (el.src === source && el.readyState >= 2 && !reessai) el.currentTime = 0; else el.src = source;
    this.lancer(el, true);
    this.declarerEcranVerrouille(); this.maj();
    this.precharger();
  }
  /** Lance la lecture ; un refus (écran verrouillé, chargement lent) est retenté une fois dès que l'audio est prêt. */
  private lancer(el: HTMLAudioElement, reessayer: boolean) {
    el.play().catch(() => {
      if (this.etat === 'arret') return;
      if (reessayer) { el.addEventListener('canplay', () => { if (this.etat !== 'arret') this.lancer(el, false); }, { once: true }); return; }
      this.erreur = 'Écoute impossible (hors connexion ?).'; this.arreter();
    });
  }
  /** Télécharge d'avance les trois versets suivants (copie gardée en mémoire) pour que l'enchaînement soit immédiat, même écran verrouillé et réseau lent. */
  private precharger() {
    const p = this.plan; if (!p || p.seul) return;
    const urls: string[] = [];
    for (let k = 0; k < Math.min(4, p.liste.length); k++) {
      const [s, a] = p.liste[(this.index + k) % p.liste.length].split(':').map(Number);
      urls.push(RECITANTS[this.recitant].url(s, a));
    }
    // On libère ce qui n'est plus utile (le verset en cours et les suivants restent).
    for (const [u, b] of this.stock) if (!urls.includes(u)) { URL.revokeObjectURL(b); this.stock.delete(u); }
    for (const u of urls) {
      if (this.stock.has(u) || this.encours.has(u)) continue;
      this.encours.add(u);
      fetch(u).then((r) => (r.ok ? r.blob() : Promise.reject())).then((b) => { if (this.plan && !this.stock.has(u)) this.stock.set(u, URL.createObjectURL(b)); })
        .catch(() => { /* préchargement facultatif : on lira alors depuis le réseau */ })
        .finally(() => this.encours.delete(u));
    }
  }
  /** Sourate entière : indique le verset en cours d'après les repères de temps publiés par Quran Foundation. */
  private suivreChapitre() {
    const c = this.chap, p = this.plan, el = this.audio; if (!c || !p || !el || !c.debuts.length) return;
    const t = el.currentTime; let k = 0;
    while (k + 1 < c.debuts.length && c.debuts[k + 1] <= t) k++;
    if (k !== this.index && k < p.liste.length) { this.index = k; this.courant = p.liste[k]; if (this.etat === 'lecture') this.declarerEcranVerrouille(); }
  }
  /** Lance la lecture de la sourate d'un seul fichier ; les repères de temps arrivent ensuite (sans eux, seul le verset affiché n'est pas suivi). */
  private lancerChapitre(s: number) {
    const p = this.plan!, el = this.element(), def = RECITANTS[this.recitant].chapitre!;
    const jeton = ++this.jeton;
    this.chap = { s, debuts: [] }; this.index = 0; this.courant = p.liste[0]; this.erreur = ''; this.etat = 'lecture';
    el.loop = this.boucle || p.repetitions === 0;
    el.src = def.url(s);
    this.lancer(el, true);
    this.declarerEcranVerrouille(); this.maj();
    fetch(`https://api.qurancdn.com/api/qdc/audio/reciters/${def.id}/audio_files?chapter=${s}&segments=true`).then((r) => r.json()).then((d) => {
      const t: { verse_key: string; timestamp_from: number }[] = d.audio_files?.[0]?.verse_timings ?? [];
      // Contrôle : les repères doivent couvrir exactement les versets de la sourate, dans l'ordre.
      if (jeton !== this.jeton || !this.chap || t.length !== p.liste.length || t.some((v, i) => v.verse_key !== p.liste[i])) return;
      this.chap.debuts = t.map((v) => v.timestamp_from / 1000);
    }).catch(() => { /* repères facultatifs */ });
  }
  private finChapitre(p: Plan) {
    const el = this.audio!;
    this.tourPassage++;
    if (this.boucle || p.repetitions === 0 || this.tourPassage < p.repetitions) { el.currentTime = 0; this.lancer(el, true); return; }
    const s = this.chap!.s + 1;
    const prochaine = p.suite?.filter((k) => Number(k.split(':')[0]) === s) ?? [];
    if (prochaine.length) { this.plan = { ...p, liste: prochaine }; this.tourPassage = 0; this.lancerChapitre(s); return; }
    this.arreter();
  }
  private fini() {
    const p = this.plan; if (!p || this.etat === 'arret') return;
    if (p.seul) { this.arreter(); return; }
    if (this.chap) { this.finChapitre(p); return; }
    // Bouton « Boucle » : un seul verset, on le rejoue ; sinon on recommence tout le passage (ou la sourate) à la fin.
    if (this.boucle && p.liste.length === 1) { this.jouer(); return; }
    if (p.mode === 'verset') {
      if (p.repetitions === 0 || this.tourVerset + 1 < p.repetitions) { this.tourVerset++; this.jouer(); return; }
      this.tourVerset = 0;
      if (this.index + 1 < p.liste.length) { this.index++; this.jouer(); } else if (this.boucle) { this.index = 0; this.jouer(); } else this.arreter();
    } else {
      if (this.index + 1 < p.liste.length) { this.index++; this.jouer(); return; }
      this.tourPassage++;
      if (this.boucle || p.repetitions === 0 || this.tourPassage < p.repetitions) { this.index = 0; this.jouer(); return; }
      // Fin de la sourate sans boucle : on passe à la suivante (la 114e est la dernière).
      if (p.suite) {
        const s = Number(p.liste[0].split(':')[0]) + 1;
        const prochaine = p.suite.filter((k) => Number(k.split(':')[0]) === s);
        if (prochaine.length) { this.plan = { ...p, liste: prochaine }; this.index = 0; this.tourPassage = 0; this.jouer(); return; }
      }
      this.arreter();
    }
  }

  /** Joue ce verset seulement, puis s'arrête (pas de suite, pas de boucle). Un second appel pour le même verset l'arrête. */
  jouerSeul(cle: string, fin?: () => void) {
    if (this.joueSeul(cle)) { this.arreter(); return; }
    this.arreter();
    this.finSeul = fin ?? null;
    this.plan = { liste: [cle], mode: 'verset', repetitions: 1, seul: true };
    this.index = 0; this.tourVerset = 0; this.tourPassage = 0;
    this.jouer();
  }
  /** Passage (liste de versets « s:a »), avec répétitions : 0 = sans fin. */
  demarrer(liste: string[], mode: 'verset' | 'passage', repetitions: number, suite?: string[]) {
    this.arreter();
    if (!liste.length) return;
    this.plan = { liste, mode, repetitions, seul: false, suite };
    this.index = 0; this.tourVerset = 0; this.tourPassage = 0;
    // Toute la sourate : un seul fichier continu si le récitant en publie un.
    if (suite && mode === 'passage' && RECITANTS[this.recitant].chapitre) this.lancerChapitre(Number(liste[0].split(':')[0])); else this.jouer();
  }
  /** Recule ou avance dans le verset en cours (en secondes) ; au-delà de la fin, on passe à la suite. */
  sauter(secondes: number) {
    const a = this.audio; if (!a || this.etat === 'arret') return;
    const fin = Number.isFinite(a.duration) ? a.duration : Infinity;
    const t = a.currentTime + secondes;
    if (t >= fin) { a.currentTime = fin; return; }
    a.currentTime = Math.max(0, t);
  }
  basculerBoucle() {
    if (this.etat === 'arret') return;
    this.boucle = !this.boucle;
    const p = this.plan;
    if (this.audio) this.audio.loop = this.chap ? this.boucle || p?.repetitions === 0 : !!p && this.boucleVerset(p);
  }
  pause() { this.audio?.pause(); }
  reprendre() { if (this.etat === 'pause') void this.audio?.play(); }
  private aller(k: number) { const c = this.chap, a = this.audio; if (!c || !a || !this.plan) return false; const n = this.plan.liste.length; const i = (k + n) % n; if (c.debuts[i] === undefined) return false; a.currentTime = c.debuts[i]; this.index = i; this.courant = this.plan.liste[i]; this.declarerEcranVerrouille(); return true; }
  suivant() { const p = this.plan; if (!p || p.seul) return; if (this.chap) { this.aller(this.index + 1); return; } this.index = (this.index + 1) % p.liste.length; this.tourVerset = 0; this.jouer(); }
  precedent() { const p = this.plan; if (!p || p.seul) return; if (this.chap) { this.aller(this.index - 1); return; } this.index = (this.index - 1 + p.liste.length) % p.liste.length; this.tourVerset = 0; this.jouer(); }
  arreter() {
    const fin = this.finSeul; this.finSeul = null;
    this.chap = null; this.jeton++;
    this.etat = 'arret'; this.plan = null; this.courant = null; this.boucle = false;
    for (const b of this.stock.values()) URL.revokeObjectURL(b);
    this.stock.clear();
    if (this.audio) { this.audio.loop = false; this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); }
    if ('mediaSession' in navigator) { navigator.mediaSession.playbackState = 'none'; navigator.mediaSession.metadata = null; }
    fin?.();
  }
}
export const ecoute = new Ecoute();
