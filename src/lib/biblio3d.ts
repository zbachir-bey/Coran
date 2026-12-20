// Bibliothèque en 3D : des livres rangés sur une étagère en verre (dos visibles), un livre qui sort du rang et se présente de face,
// puis une couverture qui s'ouvre. Aucune rotation libre : seuls ces trois états existent.
// Ce module (et la bibliothèque three.js, MIT) n'est chargé qu'à l'ouverture de la bibliothèque.
import * as THREE from 'three';

export type LivreDef = {
  id: string;
  /** Image de la couverture (photo ou scan fourni par Patrick). */
  couverture: string;
  /** Image du titre ou du médaillon reprise sur le dos, déjà extraite de la couverture. */
  ornementDos: string;
  genreDos: 'tawbah' | 'mushaf';
  fondDos: string;
  fondArriere: string;
  epaisseur: number;
  teinte?: number;
};
export type Vue = 'etagere' | 'couverture' | 'ouverture';
export type Bibliotheque = {
  /** Fait sortir le livre i du rang et le présente de face. */
  presenter(i: number): void;
  /** Remet tous les livres sur l'étagère. */
  etagere(): void;
  /** Ouvre la couverture du livre présenté, puis zoome sur la page de droite ; `fini` est appelé quand elle remplit l'écran.
   *  `aspectFinal` = largeur / hauteur de la zone qui sera occupée à la fin (l'écran entier). */
  ouvrir(fini: () => void, aspectFinal: number): void;
  detruire(): void;
};

const H = 1.34, W = 0.9, C = 0.018;
const PW = W - 0.053, PH = H - 0.07;
const GAP = 0.05, GAPC = 0.16, ZC = 0.34;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

type Livre = {
  def: LivreDef; T: number; root: THREE.Group; body: THREE.Group; pivot: THREE.Group; spine: THREE.Mesh;
  bloc: THREE.Mesh; shadow: THREE.Mesh;
  pos: { x: number; y: number; z: number; s: number; ry: number; rx: number }; p: number; vis: number; hov: number; lift: number;
};

export type Options = {
  /** Couleur du papier des pages (celle du fond du lecteur) : la page qui remplit l'écran se confond avec lui. */
  papier?: string;
};

export function creerBibliotheque(canvas: HTMLCanvasElement, defs: LivreDef[], onVue: (v: Vue, i: number) => void, options: Options = {}): Bibliotheque {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  const cam = { d: 4.2, y: 0.08, ly: -0.08, x: 0 };
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a3d73, 1.35));
  const key = new THREE.DirectionalLight(0xffffff, 1.9); key.position.set(-2.4, 3.2, 4.2); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfb4ff, 0.55); fill.position.set(3, -1, 2.5); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffe2b0, 0.5); rim.position.set(2, 2, -3); scene.add(rim);

  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const loader = new THREE.TextureLoader();
  const aLiberer: { dispose(): void }[] = [];
  const suivre = <T extends { dispose(): void }>(x: T) => { aLiberer.push(x); return x; };
  const tex = (url: string) => { const t = suivre(loader.load(url)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const canvasTex = (c: HTMLCanvasElement) => { const t = suivre(new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // tranche des pages
  const edgeC = mk(8, 256), eg = edgeC.getContext('2d')!;
  eg.fillStyle = '#efece6'; eg.fillRect(0, 0, 8, 256);
  for (let i = 0; i < 256; i += 3) { eg.fillStyle = `rgba(120,100,60,${0.12 + ((i * 7) % 5) * 0.04})`; eg.fillRect(0, i, 8, 1); }
  const EDGE = canvasTex(edgeC); EDGE.wrapS = EDGE.wrapT = THREE.RepeatWrapping;

  function dos(d: LivreDef) {
    const w = 176, h = 1072, c = mk(w, h), g = c.getContext('2d')!;
    const t = canvasTex(c);
    const arrondi = () => {
      // arrondi du dos : bords plus sombres, léger reflet
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, 'rgba(0,0,0,.5)'); gr.addColorStop(0.28, 'rgba(0,0,0,0)'); gr.addColorStop(0.42, 'rgba(255,255,255,.07)'); gr.addColorStop(0.6, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.5)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    };
    const peindre = (img: HTMLImageElement | null, couv: HTMLImageElement | null) => {
      g.fillStyle = d.fondDos; g.fillRect(0, 0, w, h);
      if (d.genreDos === 'mushaf' && couv) {
        // Dos du Mushaf, comme sur le vrai livre : cuir bleu nuit, deux bandes d'arabesques dorées (bande de la couverture, recopiée telle quelle)
        // le long des bords, et le médaillon au centre.
        const sx = 28, sw = 78, sy = 34, sh = 976; // bande verticale gauche de la couverture (en pixels de l'image)
        const bw = 34, bh = (bw / sw) * sh;          // largeur d'une bande sur le dos, et sa hauteur à cette échelle
        for (let y = 0, k = 0; y < h; y += bh, k++) {
          for (const droite of [false, true]) {
            g.save();
            const x0 = droite ? w - 8 - bw : 8;
            if (k % 2) { g.translate(0, y + bh); g.scale(1, -1); g.drawImage(couv, sx, sy, sw, sh, x0, 0, bw, bh); }
            else g.drawImage(couv, sx, sy, sw, sh, x0, y, bw, bh);
            g.restore();
          }
        }
        g.fillStyle = d.fondDos; g.fillRect(8 + bw + 4, 0, w - 2 * (8 + bw + 4), h); // centre uni
        g.fillStyle = '#c9a24a';
        g.fillRect(8 + bw + 3, 0, 2, h); g.fillRect(w - 8 - bw - 5, 0, 2, h);
        if (img) {
          const iw = 76, ih = (iw * img.height) / img.width, y0 = (h - ih) / 2;
          g.drawImage(img, (w - iw) / 2, y0, iw, ih);
        }
      } else {
        g.fillStyle = '#c9a24a';
        for (const y of [54, 68, h - 68, h - 54]) g.fillRect(0, y, w, 3);
        if (img) {
          const iw = 104, ih = (iw * img.height) / img.width, y0 = 150;
          g.drawImage(img, (w - iw) / 2, y0, iw, ih);
          g.fillRect(0, y0 + ih + 34, w, 2); g.fillRect(0, y0 + ih + 46, w, 2);
        }
      }
      arrondi();
      t.needsUpdate = true;
    };
    peindre(null, null);
    const charger = (url: string) => new Promise<HTMLImageElement>((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = url; });
    Promise.all([charger(d.ornementDos), d.genreDos === 'mushaf' ? charger(d.couverture) : Promise.resolve(null)]).then(([i, c2]) => peindre(i, c2)).catch(() => {});
    return t;
  }
  function arriere(couleur: string) {
    const c = mk(256, 380), g = c.getContext('2d')!;
    g.fillStyle = couleur; g.fillRect(0, 0, 256, 380);
    return canvasTex(c);
  }

  const livres: Livre[] = defs.map((def) => {
    const T = def.epaisseur;
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    const inner = suivre(new THREE.MeshStandardMaterial({ color: 0x1b2440, roughness: 0.9 }));
    const bord = suivre(new THREE.MeshStandardMaterial({ color: def.fondArriere, roughness: 0.7 }));
    const frontMat = suivre(new THREE.MeshStandardMaterial({ map: tex(def.couverture), color: def.teinte ?? 0xffffff, roughness: 0.62 }));
    const backMat = suivre(new THREE.MeshStandardMaterial({ map: arriere(def.fondArriere), roughness: 0.62 }));
    const back = new THREE.Mesh(suivre(new THREE.BoxGeometry(W, H, C)), [bord, bord, bord, bord, inner, backMat]);
    back.position.set(W / 2, 0, C / 2); body.add(back);
    const pivot = new THREE.Group(); pivot.position.set(0, 0, T / 2); body.add(pivot);
    const front = new THREE.Mesh(suivre(new THREE.BoxGeometry(W, H, C)), [bord, bord, bord, bord, frontMat, inner]);
    front.position.set(W / 2, 0, T / 2 - C / 2); pivot.add(front);
    const spineMat = suivre(new THREE.MeshStandardMaterial({ map: dos(def), roughness: 0.6 }));
    const spine = new THREE.Mesh(suivre(new THREE.BoxGeometry(0.03, H, T)), [bord, spineMat, bord, bord, bord, bord]);
    body.add(spine);
    const tranche = [0, 1, 2, 3].map(() => suivre(new THREE.MeshStandardMaterial({ map: EDGE, roughness: 0.95 })));
    const papier = suivre(new THREE.MeshBasicMaterial({ color: new THREE.Color(options.papier || '#f4f2ee') }));
    const bloc = new THREE.Mesh(suivre(new THREE.BoxGeometry(PW, PH, 1)), [tranche[0], tranche[1], tranche[2], tranche[3], papier, papier]);
    body.add(bloc);
    scene.add(root);
    return { def, T, root, body, pivot, spine, bloc, shadow: null as unknown as THREE.Mesh, pos: { x: 0, y: 0, z: 0, s: 1, ry: Math.PI / 2, rx: 0 }, p: 0, vis: 1, hov: 0, lift: 0 };
  });

  // étagère en verre et ombres
  const etagere = new THREE.Group(); scene.add(etagere);
  const plank = new THREE.Mesh(suivre(new THREE.BoxGeometry(9, 0.05, 1.7)), suivre(new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.15 })));
  plank.position.set(0, -H / 2 - 0.025, 0); etagere.add(plank);
  const lip = new THREE.Mesh(suivre(new THREE.BoxGeometry(9, 0.006, 0.012)), suivre(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3 })));
  lip.position.set(0, -H / 2 + 0.001, 0.85); etagere.add(lip);
  const sc = mk(128, 128), sg = sc.getContext('2d')!;
  const gr = sg.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  sg.fillStyle = gr; sg.fillRect(0, 0, 128, 128);
  const shTex = canvasTex(sc);
  livres.forEach((bk) => {
    const m = new THREE.Mesh(suivre(new THREE.PlaneGeometry(W * 1.6, bk.T * 4.2)), suivre(new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })));
    m.rotation.x = -Math.PI / 2; m.position.y = -H / 2 + 0.002; etagere.add(m); bk.shadow = m;
  });
  // Fond clair : le plateau est teinté de sombre pour rester visible ; fond sombre : il reste en verre clair.
  const lum = (() => { const c = new THREE.Color(options.papier || '#f4f2ee'); return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; })();
  const fondClair = lum > 0.5;
  if (fondClair) { (plank.material as THREE.MeshStandardMaterial).color.set(0x24342c); (lip.material as THREE.MeshBasicMaterial).color.set(0x24342c); }
  const etagereEtat = { o: 1 };

  // --- mouvements ---
  type Tw = { o: Record<string, number>; k: string; from: number; to: number; t0: number; dur: number; done?: () => void; e: (t: number) => number };
  const tweens: Tw[] = [];
  function tween(o: object, k: string, to: number, dur = 900, done?: () => void, e: (t: number) => number = ease) {
    const obj = o as Record<string, number>;
    for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].o === obj && tweens[i].k === k) tweens.splice(i, 1);
    tweens.push({ o: obj, k, from: obj[k], to, t0: performance.now(), dur, done, e });
  }
  const reduit = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let vue: Vue = 'etagere';
  let focus = 0;
  const largeur = () => canvas.clientWidth || 1, hauteur = () => canvas.clientHeight || 1;
  const aspect = () => largeur() / Math.max(1, hauteur());
  const fitDist = (wNeeded: number, hNeeded: number, asp = aspect()) => {
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    return Math.max(wNeeded / (2 * t * asp), hNeeded / (2 * t));
  };
  const etroit = () => aspect() < 1;
  const dureeFacteur = () => (reduit ? 0.05 : 1);

  function cible(i: number, couverture: boolean) {
    const f = focus, bk = livres[i];
    // position horizontale d'un dos : on range les livres côte à côte, centrés
    const largeurs = livres.map((l) => l.T + GAP);
    const total = largeurs.reduce((a, b) => a + b, 0) - GAP;
    let x0 = -total / 2; for (let k = 0; k < i; k++) x0 += largeurs[k];
    const xDos = x0 + bk.T / 2;
    if (!couverture) return { x: xDos, y: 0, z: 0, s: 1, ry: Math.PI / 2, rx: 0 };
    if (i === f) return { x: 0, y: 0, z: ZC, s: 1, ry: 0, rx: 0 };
    const off = W / 2 + GAPC + bk.T / 2;
    return { x: i < f ? -off : off, y: 0, z: 0, s: 1, ry: Math.PI / 2, rx: 0 };
  }
  /** Étagère ou couverture : la caméra ne bouge presque pas entre les deux, pour que le livre qui sort du rang se suive à l'œil. */
  function mettreEnPlace(anim = true) {
    const dur = (anim ? 820 : 1) * dureeFacteur();
    const cov = vue === 'couverture';
    const d = (etroit() ? fitDist(W * 1.55, H * 1.22) : fitDist(W * 3.5, H * 1.22)) + W / 2;
    tween(cam, 'd', d, dur, undefined, easeOut); tween(cam, 'y', 0.08, dur, undefined, easeOut); tween(cam, 'ly', -0.04, dur, undefined, easeOut); tween(cam, 'x', 0, dur, undefined, easeOut);
    livres.forEach((bk, i) => {
      const t = cible(i, cov);
      for (const k of Object.keys(t) as (keyof typeof t)[]) tween(bk.pos, k, t[k], dur, undefined, easeOut);
      tween(bk, 'vis', 1, 1);
    });
    tween(etagereEtat, 'o', 1, 600 * dureeFacteur());
  }

  function appliquer(bk: Livre) {
    const e = ease(bk.p), a = Math.PI * e, T = bk.T;
    bk.pivot.rotation.y = -a;
    bk.body.position.x = (-W / 2) * (1 - e);
    bk.body.position.z = (-T / 2) * (1 - e); // fermé : centré, pour tourner autour de son milieu
    const sc2 = THREE.MathUtils.lerp(1, C / T, e);
    bk.spine.scale.z = sc2; bk.spine.position.set(-0.015 * (1 - e), 0, (T * sc2) / 2);
    // blocs de pages : un bloc à droite, plus mince à mesure que la couverture s'ouvre (la lecture continue dans l'application)
    const h = Math.max(0.0001, T - 2 * C);
    bk.bloc.scale.z = h; bk.bloc.position.set(PW / 2, 0, C + h / 2);
    bk.root.visible = bk.vis > 0.02;
  }

  // --- interactions ---
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
  function choisir(e: PointerEvent): number {
    const r = canvas.getBoundingClientRect();
    pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    ray.setFromCamera(pt, camera);
    let meilleur = -1, dist = Infinity;
    livres.forEach((bk, i) => {
      if (bk.vis < 0.5) return;
      const h = ray.intersectObject(bk.root, true)[0];
      if (h && h.distance < dist) { dist = h.distance; meilleur = i; }
    });
    return meilleur;
  }
  const onMove = (e: PointerEvent) => {
    const i = vue === 'ouverture' ? -1 : choisir(e);
    livres.forEach((bk, k) => tween(bk, 'hov', vue === 'etagere' && k === i ? 1 : 0, 180));
    canvas.style.cursor = i >= 0 ? 'pointer' : '';
  };
  const onClick = (e: PointerEvent) => {
    if (vue === 'ouverture') return;
    const i = choisir(e);
    if (vue === 'etagere') { if (i >= 0) presenter(i); return; }
    if (i === focus) { /* le bouton « Ouvrir » de l'interface ouvre le livre */ return; }
    if (i >= 0) presenter(i); else retourEtagere();
  };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onClick);

  function presenter(i: number) {
    if (vue === 'ouverture') return;
    focus = i; vue = 'couverture'; mettreEnPlace(); onVue(vue, focus);
    const bk = livres[i], d = 820 * dureeFacteur();
    // le livre avance un peu plus que sa place finale puis se pose : mouvement continu, sans saut
    tween(bk, 'lift', 1, d * 0.45, () => tween(bk, 'lift', 0, d * 0.55, undefined, ease), easeOut);
  }
  function retourEtagere() {
    if (vue !== 'couverture') return;
    vue = 'etagere'; mettreEnPlace(); onVue(vue, focus);
  }
  function ouvrir(fini: () => void, aspectFinal: number) {
    if (vue !== 'couverture') return;
    const bk = livres[focus], f = dureeFacteur();
    vue = 'ouverture'; onVue(vue, focus);
    livres.forEach((o) => { if (o !== bk) tween(o, 'vis', 0, 500 * f); });
    tween(etagereEtat, 'o', 0, 500 * f);
    // 1. le livre se centre pendant que la couverture pivote
    const d1 = fitDist(W * 2.03, H * 1.25) + W / 2;
    tween(cam, 'd', d1, 800 * f); tween(cam, 'y', 0, 800 * f); tween(cam, 'ly', 0, 800 * f); tween(cam, 'x', 0, 800 * f);
    tween(bk.pos, 'x', 0, 800 * f, undefined, easeOut); tween(bk.pos, 'y', 0, 800 * f); tween(bk.pos, 'z', 0, 800 * f, undefined, easeOut); tween(bk.pos, 'ry', 0, 800 * f, undefined, easeOut); tween(bk.pos, 'rx', -0.03, 800 * f);
    tween(bk, 'p', 1, 950 * f, () => {
      // 2. la caméra s'approche de la page de droite jusqu'à ce qu'elle remplisse l'écran
      const d2 = fitDist(PW, PH, aspectFinal) + (bk.T - C);
      tween(bk.pos, 'rx', 0, 700 * f);
      tween(cam, 'x', PW / 2, 700 * f, undefined, ease); tween(cam, 'ly', 0, 700 * f, undefined, ease);
      tween(cam, 'd', d2, 700 * f, () => setTimeout(fini, reduit ? 0 : 60), ease);
    });
  }

  // --- rendu ---
  function taille() {
    const w = largeur(), h = hauteur();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const obs = new ResizeObserver(() => { taille(); if (vue !== 'ouverture') mettreEnPlace(false); });
  obs.observe(canvas);
  taille();
  livres.forEach((bk, i) => { Object.assign(bk.pos, cible(i, false)); });
  mettreEnPlace(false);

  let raf = 0, stop = false;
  function boucle() {
    const now = performance.now();
    for (let i = tweens.length - 1; i >= 0; i--) {
      const t = tweens[i], u = clamp((now - t.t0) / t.dur, 0, 1);
      t.o[t.k] = t.from + (t.to - t.from) * t.e(u);
      if (u >= 1) { tweens.splice(i, 1); t.done?.(); }
    }
    const balancement = vue === 'couverture' && !reduit ? Math.sin(now / 1700) * 0.03 : 0;
    livres.forEach((bk, i) => {
      const f = i === focus;
      bk.root.position.set(bk.pos.x, bk.pos.y, bk.pos.z + bk.hov * 0.08 + bk.lift * 0.22);
      bk.root.scale.setScalar(bk.pos.s);
      bk.root.rotation.set(bk.pos.rx, bk.pos.ry + (f ? balancement : 0), 0, 'YXZ');
      appliquer(bk);
      const sp = Math.abs(Math.sin(bk.pos.ry)), sh = bk.shadow;
      sh.visible = bk.vis > 0.02 && etagereEtat.o > 0.02;
      sh.position.x = bk.pos.x; sh.position.z = bk.pos.z;
      (sh.material as THREE.MeshBasicMaterial).opacity = etagereEtat.o * bk.vis * 0.9;
      sh.scale.set(bk.pos.s * (1 + sp * ((bk.T * 2.4) / (W * 1.6) - 1)), bk.pos.s * (1 + sp * ((W * 1.5) / (bk.T * 4.2) - 1)), 1);
    });
    etagere.visible = etagereEtat.o > 0.02;
    // Simple plateau où l'on pose les livres : il tient toujours en entier dans l'image (jamais coupé sur les côtés).
    const visible = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * cam.d * camera.aspect;
    const largeurPlateau = Math.min(9, visible * 0.62);
    plank.scale.set(largeurPlateau / 9, 1, 0.6); lip.scale.x = largeurPlateau / 9; lip.position.z = 0.85 * 0.6;
    (plank.material as THREE.MeshStandardMaterial).opacity = (fondClair ? 0.16 : 0.2) * etagereEtat.o; (lip.material as THREE.MeshBasicMaterial).opacity = (fondClair ? 0.5 : 0.45) * etagereEtat.o;
    camera.position.set(cam.x, cam.y, cam.d); camera.lookAt(cam.x, cam.ly, 0);
    renderer.render(scene, camera);
    if (!stop) raf = requestAnimationFrame(boucle);
  }
  raf = requestAnimationFrame(boucle);

  return {
    presenter, etagere: retourEtagere, ouvrir,
    detruire() {
      stop = true; cancelAnimationFrame(raf); obs.disconnect();
      canvas.removeEventListener('pointermove', onMove); canvas.removeEventListener('pointerup', onClick);
      aLiberer.forEach((x) => x.dispose()); renderer.dispose();
    },
  };
}
