// Côté page : pilote le Worker de récitation et capte le micro (traitement de l'audio : toujours sur l'appareil).
export type Info = { tier: string | null; id: string; backend: string; fallbacks: string[]; verificateur: boolean; voyelles?: boolean; erreurVoyelles?: string };
type Rappel = (m: { t: string; [k: string]: unknown }) => void;

export class Moteur {
  private w = new Worker(new URL('./recitation.worker.ts', import.meta.url), { type: 'module' });
  private ecoute: Rappel[] = [];
  private flux: MediaStream | null = null;
  private contexte: AudioContext | null = null;
  info: Info | null = null;

  constructor() { this.w.onmessage = (e) => this.ecoute.slice().forEach((f) => f(e.data)); }

  private attendre<T>(reussite: string, surProgres?: (f: number, cache: boolean) => void): Promise<T> {
    return new Promise<T>((ok, ko) => {
      const f: Rappel = (m) => {
        if (m.t === 'progres') surProgres?.(m.fraction as number, m.cache as boolean);
        else if (m.t === 'erreur') { this.ecoute = this.ecoute.filter((x) => x !== f); ko(Object.assign(new Error(m.message as string), { name: m.nom as string })); }
        else if (m.t === reussite) { this.ecoute = this.ecoute.filter((x) => x !== f); ok(m as unknown as T); }
      };
      this.ecoute.push(f);
    });
  }
  async charger(tier: 'auto' | 'lite' | 'full', voyelles: boolean, surProgres: (f: number, cache: boolean) => void): Promise<Info> {
    const base = new URL('./recitation/v3/', document.baseURI).href;
    const attente = this.attendre<Info & { t: string }>('pret', surProgres);
    const baseVoyelles = new URL('./recitation/tajweed-v2/', document.baseURI).href;
    const urlSons = new URL('./data/recitation/sons-attendus.json', document.baseURI).href;
    this.w.postMessage({ t: 'init', tier, base, voyelles, baseVoyelles, urlSons });
    this.info = await attente;
    return this.info;
  }
  async vitesse(): Promise<number> {
    const a = this.attendre<{ facteur: number }>('vitesse');
    this.w.postMessage({ t: 'vitesse' });
    return (await a).facteur;
  }
  abonner(f: Rappel): () => void { this.ecoute.push(f); return () => { this.ecoute = this.ecoute.filter((x) => x !== f); }; }

  /** À appeler directement dans le geste du doigt : indispensable sur iPhone pour ouvrir le micro. */
  preparerMicro() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw Object.assign(new Error(globalThis.isSecureContext === false ? 'Le micro demande une connexion sécurisée (https).' : 'Pas de micro disponible sur cet appareil.'), { name: 'MicroIndisponible' });
    }
    this.contexte = new AudioContext();
    void this.contexte.resume().catch(() => {});
    // Les corrections automatiques du navigateur (écho, bruit, gain) déforment la récitation : désactivées.
    this.flux = null;
    const flux = navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    flux.catch(() => {});
    return flux;
  }
  async demarrer(flux: Promise<MediaStream>, passage: { surah: number; fromAyah: number; toAyah: number } | null, surNiveau: (db: number) => void) {
    const debut = this.attendre('debute');
    this.w.postMessage({ t: 'debut', passage });
    await debut;
    const ctx = this.contexte!;
    this.flux = await flux;
    if (ctx.state === 'suspended') await ctx.resume().catch(() => {});
    const url = URL.createObjectURL(new Blob([`registerProcessor("tap", class extends AudioWorkletProcessor { process(i) { const c = i[0] && i[0][0]; if (c) this.port.postMessage(c.slice(0)); return true; } });`], { type: 'application/javascript' }));
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const source = ctx.createMediaStreamSource(this.flux);
    const tap = new AudioWorkletNode(ctx, 'tap');
    let bloc: Float32Array[] = [], n = 0, acc = 0, na = 0;
    tap.port.onmessage = (e) => {
      const x = e.data as Float32Array;
      for (let i = 0; i < x.length; i++) acc += x[i] * x[i];
      na += x.length;
      if (na >= ctx.sampleRate / 50) { surNiveau(10 * Math.log10(acc / na + 1e-12)); acc = na = 0; }
      bloc.push(x); n += x.length;
      if (n >= ctx.sampleRate / 10) { // un bloc d'environ 100 ms
        const s = new Float32Array(n); let o = 0;
        for (const b of bloc) { s.set(b, o); o += b.length; }
        bloc = []; n = 0;
        this.w.postMessage({ t: 'audio', samples: s, sampleRate: ctx.sampleRate }, [s.buffer]);
      }
    };
    source.connect(tap);
    const mute = ctx.createGain(); mute.gain.value = 0; // certains navigateurs ne lisent le worklet que s'il est relié à la sortie
    tap.connect(mute).connect(ctx.destination);
  }
  async arreter() {
    this.flux?.getTracks().forEach((t) => t.stop());
    await this.contexte?.close().catch(() => {});
    this.flux = null; this.contexte = null;
    const fin = this.attendre('fini');
    this.w.postMessage({ t: 'fin' });
    await fin;
  }
  liberer() { this.flux?.getTracks().forEach((t) => t.stop()); void this.contexte?.close().catch(() => {}); this.flux = null; this.contexte = null; }
}
