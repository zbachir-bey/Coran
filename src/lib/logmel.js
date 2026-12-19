// Spectrogramme log-mel de Whisper (80 bandes, fenêtre 400, pas 160, 16 kHz), recopié de l'algorithme de
// faster-whisper (FeatureExtractor, MIT) sans le remplissage à 30 s : c'est ce que le modèle de voyelles attend.
// Vérifié contre la version Python : scripts/tester-logmel.mjs.
const N_FFT = 400, HOP = 160, N_MELS = 80, SR = 16000, N_BINS = N_FFT / 2 + 1;

function filtresMel() {
  const freqsFft = Array.from({ length: N_BINS }, (_, i) => (i * SR) / N_FFT);
  const maxMel = 45.245640471924965;
  const fSp = 200 / 3, minLogHz = 1000, minLogMel = minLogHz / fSp, logStep = Math.log(6.4) / 27;
  const freqs = Array.from({ length: N_MELS + 2 }, (_, i) => {
    const m = (maxMel * i) / (N_MELS + 1);
    return m >= minLogMel ? minLogHz * Math.exp(logStep * (m - minLogMel)) : fSp * m;
  });
  const w = new Float32Array(N_MELS * N_BINS);
  for (let m = 0; m < N_MELS; m++) {
    const f0 = freqs[m], f1 = freqs[m + 1], f2 = freqs[m + 2], enorm = 2 / (f2 - f0);
    for (let k = 0; k < N_BINS; k++) {
      const lower = (freqsFft[k] - f0) / (f1 - f0), upper = (f2 - freqsFft[k]) / (f2 - f1);
      w[m * N_BINS + k] = Math.max(0, Math.min(lower, upper)) * enorm;
    }
  }
  return w;
}

let cache = null;
function tables() {
  if (cache) return cache;
  const fenetre = new Float32Array(N_FFT).map((_, n) => 0.5 - 0.5 * Math.cos((2 * Math.PI * n) / N_FFT)); // Hann périodique
  const cos = new Float32Array(N_BINS * N_FFT), sin = new Float32Array(N_BINS * N_FFT);
  for (let k = 0; k < N_BINS; k++) for (let n = 0; n < N_FFT; n++) { const a = (2 * Math.PI * k * n) / N_FFT; cos[k * N_FFT + n] = Math.cos(a); sin[k * N_FFT + n] = Math.sin(a); }
  cache = { fenetre, cos, sin, mel: filtresMel() };
  return cache;
}

/** audio : Float32Array mono 16 kHz. Renvoie { donnees: Float32Array (80 x trames, par bande), trames }. */
export function logMel(audio, remplissage = 0) {
  const { fenetre, cos, sin, mel } = tables();
  const L = audio.length;
  // remplissage « reflect » de 200 échantillons de chaque côté (comme numpy) ; « remplissage » = zéros ajoutés à la fin (0 pour le modèle de voyelles)
  const base = new Float32Array(L + remplissage); base.set(audio);
  const pad = N_FFT / 2, P = base.length;
  const x = new Float32Array(P + 2 * pad);
  x.set(base, pad);
  for (let i = 0; i < pad; i++) { x[pad - 1 - i] = base[i + 1]; x[pad + P + i] = base[P - 2 - i]; }
  const nFrames = 1 + Math.floor((x.length - N_FFT) / HOP);
  const trames = nFrames - 1; // le dernier est écarté (`[..., :-1]`)
  const puissance = new Float32Array(N_BINS * trames);
  const seg = new Float32Array(N_FFT);
  for (let t = 0; t < trames; t++) {
    for (let n = 0; n < N_FFT; n++) seg[n] = x[t * HOP + n] * fenetre[n];
    for (let k = 0; k < N_BINS; k++) {
      let re = 0, im = 0; const o = k * N_FFT;
      for (let n = 0; n < N_FFT; n++) { re += seg[n] * cos[o + n]; im -= seg[n] * sin[o + n]; }
      puissance[k * trames + t] = re * re + im * im;
    }
  }
  const sortie = new Float32Array(N_MELS * trames);
  let max = -Infinity;
  for (let m = 0; m < N_MELS; m++) for (let t = 0; t < trames; t++) {
    let s = 0; for (let k = 0; k < N_BINS; k++) s += mel[m * N_BINS + k] * puissance[k * trames + t];
    const v = Math.log10(Math.max(s, 1e-10)); sortie[m * trames + t] = v; if (v > max) max = v;
  }
  for (let i = 0; i < sortie.length; i++) sortie[i] = (Math.max(sortie[i], max - 8) + 4) / 4;
  return { donnees: sortie, trames };
}
