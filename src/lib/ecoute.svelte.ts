// Écoute du Coran : un verset seul, un verset en boucle, un passage ; la lecture continue écran verrouillé (Media Session).
// L'audio est lu en streaming depuis la source du récitant choisi ; rien n'est copié dans l'application ni dans le dépôt.
import { lire, ecrire } from './db';

const p3 = (n: number) => String(n).padStart(3, '0');
export const RECITANTS = {
  alafasy: { nom: 'Mishari Alafasy', source: 'Quran Foundation', url: (s: number, a: number) => `https://verses.quran.foundation/Alafasy/mp3/${p3(s)}${p3(a)}.mp3` },
  jaber: { nom: 'Ali Jaber', source: 'EveryAyah.com', url: (s: number, a: number) => `https://everyayah.com/data/Ali_Jaber_64kbps/${p3(s)}${p3(a)}.mp3` },
  basit: { nom: 'Abdul Basit Abdus Samad (murattal)', source: 'EveryAyah.com', url: (s: number, a: number) => `https://everyayah.com/data/Abdul_Basit_Murattal_64kbps/${p3(s)}${p3(a)}.mp3` },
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
    a.addEventListener('error', () => { if (this.etat !== 'arret') { this.erreur = 'Écoute impossible (hors connexion ?).'; this.arreter(); } });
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
  private jouer() {
    const p = this.plan!; const cle = p.liste[this.index]; this.courant = cle;
    const [s, a] = cle.split(':').map(Number);
    const el = this.element();
    // Un seul verset répété sans fin : la lecture en boucle du navigateur est la plus fiable écran verrouillé.
    el.loop = this.boucleVerset(p);
    const url = RECITANTS[this.recitant].url(s, a);
    this.erreur = '';
    this.etat = 'lecture';
    // Même fichier (répétition) : on revient au début sans recharger, ce qui marche aussi écran verrouillé.
    if (el.src === url && el.readyState >= 2) el.currentTime = 0; else el.src = url;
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
  /** Télécharge d'avance le verset suivant pour que l'enchaînement soit immédiat, même écran verrouillé. */
  private precharger() {
    const p = this.plan; if (!p || p.seul || p.liste.length < 2) return;
    const [s, a] = p.liste[(this.index + 1) % p.liste.length].split(':').map(Number);
    try { void fetch(RECITANTS[this.recitant].url(s, a), { mode: 'no-cors' }).catch(() => {}); } catch { /* préchargement facultatif */ }
  }
  private fini() {
    const p = this.plan; if (!p || this.etat === 'arret') return;
    if (p.seul) { this.arreter(); return; }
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
    this.jouer();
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
    if (this.audio) this.audio.loop = !!p && this.boucleVerset(p);
  }
  pause() { this.audio?.pause(); }
  reprendre() { if (this.etat === 'pause') void this.audio?.play(); }
  suivant() { const p = this.plan; if (!p || p.seul) return; this.index = (this.index + 1) % p.liste.length; this.tourVerset = 0; this.jouer(); }
  precedent() { const p = this.plan; if (!p || p.seul) return; this.index = (this.index - 1 + p.liste.length) % p.liste.length; this.tourVerset = 0; this.jouer(); }
  arreter() {
    const fin = this.finSeul; this.finSeul = null;
    this.etat = 'arret'; this.plan = null; this.courant = null; this.boucle = false;
    if (this.audio) { this.audio.loop = false; this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); }
    if ('mediaSession' in navigator) { navigator.mediaSession.playbackState = 'none'; navigator.mediaSession.metadata = null; }
    fin?.();
  }
}
export const ecoute = new Ecoute();
