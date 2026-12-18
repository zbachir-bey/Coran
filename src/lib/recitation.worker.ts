// Moteur de récitation (Tilawa) : tourne dans un Worker pour ne jamais figer la page.
// Le thread principal capte le micro et envoie des blocs d'audio ; le worker renvoie des événements (position, erreurs).
import type { Tilawa } from '@tilawa/core/web';
import type { TilawaSession } from '@tilawa/core';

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

ctx.onmessage = async (ev: MessageEvent) => {
  const m = ev.data;
  try {
    if (m.t === 'init') {
      const web = await import('@tilawa/core/web');
      tilawa = await web.createTilawa({
        tier: m.tier, assetBase: m.base, telemetry: false,
        onProgress: (p) => repondre({ t: 'progres', fraction: p.fraction, cache: p.fromCache }),
      });
      const i = tilawa.model;
      repondre({ t: 'pret', tier: i.tier, id: i.id, backend: i.backend, fallbacks: i.fallbacks, verificateur: !!i.wordVerifier });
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
      session.subscribe((e) => repondre({ t: 'ev', e }));
      repondre({ t: 'debute' });
    } else if (m.t === 'audio') {
      session?.pushAudio(m.samples as Float32Array, m.sampleRate as number).catch(() => {});
    } else if (m.t === 'fin') {
      if (session) { await session.end().catch(() => {}); session.dispose(); session = null; }
      repondre({ t: 'fini' });
    }
  } catch (e) {
    repondre({ t: 'erreur', nom: (e as Error).name, message: (e as Error).message });
  }
};
