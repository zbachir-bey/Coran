// Annotations de la personne (traits dessinés par-dessus les pages) : fonctions pures, sans navigateur, testables seules.
// Un trait = { id, o: outil, c: couleur #rrggbb, e: épaisseur, p: [x1, y1, x2, y2, …], d: date, vs?: versets surlignés }.
// Les coordonnées sont en « unités de page » : 1 = largeur de la page du mushaf (x vers la droite, y vers le bas, origine en haut à gauche de la page).
// Ainsi un trait reste au même endroit sur un téléphone, une tablette ou un ordinateur. Aucun texte du Coran n'est copié ici : seulement des références de versets.

export const OUTILS = ['stylo', 'feutre', 'surligneur'];
/** Épaisseur de base (en unités de page) de chaque outil ; la personne choisit parmi trois multiplicateurs. */
export const EPAISSEURS = { stylo: 0.004, feutre: 0.009, surligneur: 0.04 };
export const MULTIPLICATEURS = [0.6, 1, 1.7];
export const COULEURS = ['#ff3b30', '#ff9500', '#ffd60a', '#34c759', '#0a84ff', '#af52de'];
export const MAX_POINTS = 600;
export const MAX_TRAITS_PAGE = 800;
export const LIMITE_X = 3; // au-delà de ±3 largeurs de page : donnée refusée

const nombre = (x) => typeof x === 'number' && Number.isFinite(x);
const objet = (x) => typeof x === 'object' && x !== null && !Array.isArray(x);

export const annotationsVides = () => ({ pages: {}, supprimes: {} });

let compteur = 0;
export function nouvelId() {
  compteur = (compteur + 1) % 1679616;
  return Date.now().toString(36) + compteur.toString(36) + Math.floor(Math.random() * 46656).toString(36);
}

const arrondi = (x) => Math.round(x * 1000) / 1000;

/** Redresse un trait surligneur : segment droit du premier au dernier point ; presque horizontal = parfaitement horizontal. */
export function droit(p) {
  const x1 = p[0], y1 = p[1], x2 = p[p.length - 2], y2 = p[p.length - 1];
  const dx = x2 - x1, dy = y2 - y1;
  if (Math.abs(dy) < Math.abs(dx) * 0.14) return [x1, y1, x2, y1]; // moins de 8° : horizontal
  if (Math.abs(dx) < Math.abs(dy) * 0.14) return [x1, y1, x1, y2]; // vertical
  return [x1, y1, x2, y2];
}

/** Distance du point (x, y) au segment (ax, ay)-(bx, by). */
export function distanceSegment(x, y, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2));
  return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
}

/** Simplification de Douglas-Peucker d'une ligne [x, y, x, y, …] : garde la forme, retire les points inutiles. */
export function simplifier(p, eps = 0.0012) {
  const n = p.length / 2;
  if (n <= 2) return p.slice();
  const garde = new Uint8Array(n);
  garde[0] = garde[n - 1] = 1;
  const pile = [[0, n - 1]];
  while (pile.length) {
    const [a, b] = pile.pop();
    let max = 0, idx = -1;
    for (let i = a + 1; i < b; i++) {
      const d = distanceSegment(p[2 * i], p[2 * i + 1], p[2 * a], p[2 * a + 1], p[2 * b], p[2 * b + 1]);
      if (d > max) { max = d; idx = i; }
    }
    if (max > eps && idx > 0) { garde[idx] = 1; pile.push([a, idx], [idx, b]); }
  }
  const r = [];
  for (let i = 0; i < n; i++) if (garde[i]) r.push(arrondi(p[2 * i]), arrondi(p[2 * i + 1]));
  return r;
}

/** Fabrique un trait prêt à être enregistré à partir des points relevés. */
export function fabriquerTrait({ outil, couleur, niveau, points, versets, net }) {
  if (!OUTILS.includes(outil)) throw new Error('outil inconnu');
  const brut = outil === 'surligneur' ? droit(points) : points;
  const p = outil === 'surligneur' || net ? brut.map(arrondi) : simplifier(brut).slice(0, MAX_POINTS * 2);
  const e = Math.round(EPAISSEURS[outil] * (MULTIPLICATEURS[niveau] ?? 1) * 10000) / 10000;
  const t = { id: nouvelId(), o: outil, c: couleur, e, p, d: Date.now() };
  if (versets?.length) t.vs = versets;
  return t;
}

/** Copie d'un trait avec un nouvel identifiant (annuler un effacement : l'ancien identifiant est « supprimé » sur les autres appareils). */
export const cloner = (t) => ({ ...t, id: nouvelId(), d: Date.now() });

/** Le trait touche-t-il le point (x, y) à un rayon près ? Sert à la gomme. */
export function touche(t, x, y, rayon) {
  const r = rayon + t.e / 2, p = t.p;
  if (p.length === 2) return Math.hypot(x - p[0], y - p[1]) <= r;
  for (let i = 0; i + 3 < p.length; i += 2) if (distanceSegment(x, y, p[i], p[i + 1], p[i + 2], p[i + 3]) <= r) return true;
  return false;
}

/** Chemin SVG d'un trait : segments droits pour le surligneur, courbe lissée pour les autres. */
export function chemin(t) {
  const p = t.p;
  if (p.length < 2) return '';
  if (p.length === 2) return `M${p[0]} ${p[1]}L${p[0] + 0.0001} ${p[1]}`;
  if (t.o === 'surligneur' || p.length === 4) return `M${p[0]} ${p[1]}L${p[2]} ${p[3]}`;
  let d = `M${p[0]} ${p[1]}`;
  for (let i = 2; i + 3 < p.length; i += 2) d += `Q${p[i]} ${p[i + 1]} ${arrondi((p[i] + p[i + 2]) / 2)} ${arrondi((p[i + 1] + p[i + 3]) / 2)}`;
  return d + `L${p[p.length - 2]} ${p[p.length - 1]}`;
}

function traitValide(t) {
  if (!objet(t) || typeof t.id !== 'string' || t.id.length > 40 || !OUTILS.includes(t.o)) return null;
  if (typeof t.c !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(t.c) || !nombre(t.e) || t.e <= 0 || t.e > 0.2 || !nombre(t.d)) return null;
  if (!Array.isArray(t.p) || t.p.length < 2 || t.p.length % 2 || t.p.length > MAX_POINTS * 2 || !t.p.every((x) => nombre(x) && Math.abs(x) <= LIMITE_X)) return null;
  const r = { id: t.id, o: t.o, c: t.c, e: t.e, p: t.p, d: t.d };
  if (Array.isArray(t.vs)) { const vs = t.vs.filter((v) => typeof v === 'string' && /^\d{1,3}:\d{1,3}$/.test(v)).slice(0, 40); if (vs.length) r.vs = vs; }
  return r;
}

/** Remet en forme des annotations venues du serveur ou d'un fichier : ce qui n'a pas la bonne forme est ignoré. */
export function assainirAnnotations(brut) {
  const r = annotationsVides();
  if (!objet(brut)) return r;
  if (objet(brut.supprimes)) for (const [id, d] of Object.entries(brut.supprimes)) if (id.length <= 40 && nombre(d)) r.supprimes[id] = d;
  if (objet(brut.pages)) {
    for (const [cle, liste] of Object.entries(brut.pages)) {
      const n = Number(cle);
      if (!Number.isInteger(n) || n < 1 || n > 604 || !Array.isArray(liste)) continue;
      const vus = new Set(), traits = [];
      for (const x of liste) { const t = traitValide(x); if (t && !vus.has(t.id) && !(t.id in r.supprimes)) { vus.add(t.id); traits.push(t); } }
      if (traits.length) r.pages[String(n)] = traits.slice(0, MAX_TRAITS_PAGE);
    }
  }
  return r;
}

/** Fusion sans perte : tous les traits des deux côtés, sauf ceux effacés (identifiants « supprimés ») d'un côté ou de l'autre. Idempotente et commutative. */
export function fusionnerAnnotations(a, b) {
  const x = assainirAnnotations(a), y = assainirAnnotations(b);
  const r = annotationsVides();
  for (const [id, d] of [...Object.entries(x.supprimes), ...Object.entries(y.supprimes)]) r.supprimes[id] = Math.max(r.supprimes[id] ?? 0, d);
  for (const cle of new Set([...Object.keys(x.pages), ...Object.keys(y.pages)])) {
    const par = new Map();
    for (const t of [...(x.pages[cle] ?? []), ...(y.pages[cle] ?? [])]) if (!(t.id in r.supprimes) && !par.has(t.id)) par.set(t.id, t);
    const liste = [...par.values()].sort((m, n) => m.d - n.d || (m.id < n.id ? -1 : 1));
    if (liste.length) r.pages[cle] = liste.slice(-MAX_TRAITS_PAGE);
  }
  return r;
}

/** Nombre de traits, pour dire à la personne ce qui a été envoyé ou reçu. */
export const compterTraits = (a) => Object.values(a.pages).reduce((s, l) => s + l.length, 0);

/** Pages ayant des surlignages, avec les versets touchés (références seulement), de la page la plus basse à la plus haute. */
export function passagesSurlignes(a) {
  const r = [];
  for (const [cle, liste] of Object.entries(a.pages)) {
    const surlignes = liste.filter((t) => t.o === 'surligneur');
    if (!surlignes.length) continue;
    const versets = new Set();
    for (const t of surlignes) for (const v of t.vs ?? []) versets.add(v);
    r.push({ page: Number(cle), traits: surlignes.length, versets: [...versets].sort((m, n) => { const [s1, v1] = m.split(':').map(Number), [s2, v2] = n.split(':').map(Number); return s1 - s2 || v1 - v2; }), date: Math.max(...surlignes.map((t) => t.d)) });
  }
  return r.sort((m, n) => m.page - n.page);
}

/** Y a-t-il des traits en dehors de la page (dans les marges) ? Alors la page s'affiche avec ses marges. */
export function aDesTraitsEnMarge(traits) {
  return traits.some((t) => t.p.some((v, i) => (i % 2 === 0 ? v < -0.03 || v > 1.03 : false)));
}

/** Forme nette d'un tracé maintenu en fin de geste : boucle fermée = ellipse (cercle ou ovale) ; sinon segment droit (horizontal ou vertical si presque). Rien n'est deviné d'autre. */
export function reconnaitreForme(p) {
  const n = p.length / 2;
  if (n < 3) return null;
  let l = 0, x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    if (i) l += Math.hypot(p[2 * i] - p[2 * i - 2], p[2 * i + 1] - p[2 * i - 1]);
    x0 = Math.min(x0, p[2 * i]); x1 = Math.max(x1, p[2 * i]); y0 = Math.min(y0, p[2 * i + 1]); y1 = Math.max(y1, p[2 * i + 1]);
  }
  if (l < 0.02) return null;
  const fin = Math.hypot(p[p.length - 2] - p[0], p[p.length - 1] - p[1]);
  if (fin < 0.3 * l && Math.min(x1 - x0, y1 - y0) > 0.02) {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, r = [];
    for (let k = 0; k <= 48; k++) { const a = (k / 48) * 2 * Math.PI; r.push(arrondi(cx + rx * Math.cos(a)), arrondi(cy + ry * Math.sin(a))); }
    return { type: 'ellipse', points: r };
  }
  return { type: 'ligne', points: droit([p[0], p[1], p[p.length - 2], p[p.length - 1]]) };
}
