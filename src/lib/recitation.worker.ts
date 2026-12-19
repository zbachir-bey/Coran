// Moteur de récitation (Tilawa) : tourne dans un Worker pour ne jamais figer la page.
// Le thread principal capte le micro et envoie des blocs d'audio ; le worker renvoie des événements (position, erreurs).
import type { Tilawa } from '@tilawa/core/web';
import type { TilawaSession } from '@tilawa/core';
import { verifierVerset, type Executer, type EntreeVerset } from './voyelles.js';

type Ctx = { postMessage(m: unknown): void; onmessage: ((e: MessageEvent) => void) | null };
const ctx = self as unknown as Ctx;
let tilawa: Tilawa | null = null;
let session: TilawaSession | null = null;

// Règles de prononciation conservées : voyelles, shadda, lettres proches. Mesurées sur 328 versets récités correctement :
// presque aucune fausse alerte. Écartées : lourd/léger, qalqalah, ghunna, madd (55 fausses alertes sur 328 versets)
// et ث/س (fausse alerte sur « بِسْمِ » chez un récitant professionnel).
const CLASSES = [
  'short_vowel', 'long_vowel', 'vowel_length', 'missing_shadda',
  'consonant_h_ha', 'consonant_ain_hamza', 'consonant_sad_sin', 'consonant_dad_dal', 'consonant_ta_ta', 'consonant_qaf_kaf',
  'consonant_dhal_zay', 'consonant_zha_dhal', 'consonant_kha_ha', 'consonant_shin_sin',
] as const;

const repondre = (m: unknown) => ctx.postMessage(m);

// ---- Contrôle des voyelles (tajweed-v2) : écoute chaque verset terminé et compare les voyelles aux sons attendus ----
type Ort = typeof import('onnxruntime-web/all');
let ort: Ort | null = null;
let modeleVoyelles: import('onnxruntime-web/all').InferenceSession | null = null;
let phonemes: string[] = [];
let sons: Record<string, EntreeVerset> | null = null;

async function chargerVoyelles(base: string, dossier: string, urlSons: string) {
  const [octets, config, attendus] = await Promise.all([
    recuperer(dossier + 'onnx/model-int8.onnx', 23173931, '79cca1a2fc7ef81e325a3071a5f26cfec69203ef2c63177549065cdc1022c373'),
    fetch(dossier + 'config.json').then((r) => r.json()),
    fetch(urlSons).then((r) => r.json()),
  ]);
  phonemes = config.phonemes;
  sons = attendus.versets;
  ort = await import('onnxruntime-web/all');
  ort.env.wasm.wasmPaths = `${base}runtime/ort/${ort.env.versions?.web}/`;
  ort.env.wasm.numThreads = 1;
  modeleVoyelles = await ort.InferenceSession.create(new Uint8Array(octets), { executionProviders: ['wasm'] });
}

/** Télécharge un fichier, le garde dans le cache du navigateur et vérifie taille + SHA-256 (un fichier différent est refusé). */
async function recuperer(url: string, taille: number, empreinte: string): Promise<ArrayBuffer> {
  const verifier = async (b: ArrayBuffer) => b.byteLength === taille && [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join('') === empreinte;
  const cache = typeof caches !== 'undefined' ? await caches.open('coran-recitation-tj') : null;
  const connu = await cache?.match(url);
  if (connu) { const b = await connu.arrayBuffer(); if (await verifier(b)) return b; await cache!.delete(url); }
  const r = await fetch(url);
  if (!r.ok) throw new Error(`Téléchargement impossible (${r.status}) : ${url}`);
  const b = await r.arrayBuffer();
  if (!(await verifier(b))) throw new Error(`Empreinte différente : ${url}`);
  await cache?.put(url, new Response(b.slice(0)));
  return b;
}

const executer: Executer = async (mel, T) => {
  const o = await modeleVoyelles!.run({
    mel: new ort!.Tensor('float32', mel, [1, 80, T]),
    riwaya: new ort!.Tensor('int64', BigInt64Array.from([0n]), [1]),
  });
  const lp = o.logprobs;
  return { donnees: lp.data as Float32Array, trames: lp.dims[1], classes: lp.dims[2] };
};

// Audio de la séance à 16 kHz (même horloge que « timeMs » des événements : échantillon = ms × 16).
let audio16 = new Float32Array(16000 * 60);
let nAudio = 0;
let tampon: Float32Array = new Float32Array(0);
function ajouterAudio(x: Float32Array, rate: number) {
  let e: Float32Array;
  if (rate === 16000) e = x;
  else {
    // Réduction à 16 kHz par moyenne de fenêtre (suffisant pour la parole), avec report du reste entre deux blocs.
    const rapport = rate / 16000;
    const t = new Float32Array(tampon.length + x.length); t.set(tampon); t.set(x, tampon.length);
    const n = Math.floor(t.length / rapport);
    e = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const a = k * rapport, b = (k + 1) * rapport; let s = 0, w = 0;
      for (let i = Math.floor(a); i < Math.min(t.length, Math.ceil(b)); i++) { const p = Math.min(b, i + 1) - Math.max(a, i); s += t[i] * p; w += p; }
      e[k] = w ? s / w : 0;
    }
    tampon = t.slice(Math.min(t.length, Math.floor(n * rapport)));
  }
  if (nAudio + e.length > audio16.length) { const g = new Float32Array(Math.max(audio16.length * 2, nAudio + e.length)); g.set(audio16.subarray(0, nAudio)); audio16 = g; }
  audio16.set(e, nAudio); nAudio += e.length;
}

// Mots vus par le suivi, verset par verset ; un verset est contrôlé dès que le suivant commence (ou à la fin de la séance).
let courant: { cle: string; vus: { mot: number; t: number }[] } | null = null;
let file: Promise<void> = Promise.resolve();
function terminerVerset() {
  const c = courant; courant = null;
  if (!c || !modeleVoyelles || !sons) return;
  const d = sons[c.cle];
  if (!d || !c.vus.length) return;
  file = file.then(async () => {
    try {
      const t0 = performance.now();
      const diffs = await verifierVerset(executer, audio16.subarray(0, nAudio), d, c.vus, phonemes);
      repondre({ t: 'voyelles', cle: c.cle, differences: diffs, ms: Math.round(performance.now() - t0) });
    } catch (e) { repondre({ t: 'voyelles-erreur', cle: c.cle, message: (e as Error).message }); }
  });
}
function noterPosition(e: { state?: string; timeMs?: number; observed?: { word: { surah: number; ayah: number; word: number } }[] }) {
  if (!modeleVoyelles || e.state !== 'locked' || !e.observed?.[0] || e.timeMs == null) return;
  const w = e.observed[0].word, cle = `${w.surah}:${w.ayah}`;
  if (courant && courant.cle !== cle) terminerVerset();
  (courant ??= { cle, vus: [] }).vus.push({ mot: w.word, t: e.timeMs });
}

ctx.onmessage = async (ev: MessageEvent) => {
  const m = ev.data;
  try {
    if (m.t === 'init') {
      const web = await import('@tilawa/core/web');
      tilawa = await web.createTilawa({
        tier: m.tier, assetBase: m.base, telemetry: false,
        onProgress: (p) => repondre({ t: 'progres', fraction: p.fraction, cache: p.fromCache }),
      });
      let voyelles = false, erreurVoyelles = '';
      if (m.voyelles) {
        try { await chargerVoyelles(m.base, m.baseVoyelles, m.urlSons); voyelles = true; } catch (e) { erreurVoyelles = (e as Error).message; }
      }
      const i = tilawa.model;
      repondre({ t: 'pret', tier: i.tier, id: i.id, backend: i.backend, fallbacks: i.fallbacks, verificateur: !!i.wordVerifier, voyelles, erreurVoyelles });
    } else if (m.t === 'vitesse') {
      // Dix secondes de bruit léger : le calcul coûte pareil quel que soit le son.
      const s = tilawa!.startFreeRecitation();
      const x = new Float32Array(16000 * 10);
      for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * 0.01;
      const t0 = performance.now();
      for (let i = 0; i < x.length; i += 4800) await s.pushAudio(x.subarray(i, i + 4800), 16000);
      await s.end(); s.dispose();
      repondre({ t: 'vitesse', facteur: 10 / ((performance.now() - t0) / 1000) });
    } else if (m.t === 'debut') {
      session?.dispose();
      session = m.passage
        ? tilawa!.startMemorization(m.passage, { confirm: { after: 'next-word' }, pronunciation: { classes: [...CLASSES] } })
        : tilawa!.startFreeRecitation();
      audio16 = new Float32Array(16000 * 60); nAudio = 0; tampon = new Float32Array(0); courant = null;
      const verifierVoyelles = !!m.passage && !!modeleVoyelles;
      session.subscribe((e) => {
        repondre({ t: 'ev', e });
        if (verifierVoyelles && e.type === 'position') noterPosition(e as never);
      });
      repondre({ t: 'debute' });
    } else if (m.t === 'audio') {
      if (modeleVoyelles) ajouterAudio(m.samples as Float32Array, m.sampleRate as number);
      session?.pushAudio(m.samples as Float32Array, m.sampleRate as number).catch(() => {});
    } else if (m.t === 'fin') {
      if (session) { await session.end().catch(() => {}); session.dispose(); session = null; }
      terminerVerset();
      await file;
      repondre({ t: 'fini' });
    }
  } catch (e) {
    repondre({ t: 'erreur', nom: (e as Error).name, message: (e as Error).message });
  }
};
