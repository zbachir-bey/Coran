// Lecture minimale d'une police TrueType : correspondance caractère → glyphe (cmap), couleurs en couches
// (tables COLR version 0 et CPAL) et boîtes englobantes des glyphes (table glyf).
// Rien n'est écrit dans la police : on ne fait que lire des nombres.
export function lireTtf(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const tables = {};
  const n = dv.getUint16(4);
  for (let i = 0; i < n; i++) {
    const o = 12 + i * 16;
    const nom = String.fromCharCode(buf[o], buf[o + 1], buf[o + 2], buf[o + 3]);
    tables[nom] = { o: dv.getUint32(o + 8), l: dv.getUint32(o + 12) };
  }
  for (const t of ['head', 'maxp', 'cmap', 'loca', 'glyf', 'COLR', 'CPAL', 'hhea', 'hmtx']) if (!tables[t]) throw new Error(`table ${t} absente`);
  const head = tables.head.o;
  const unitesParEm = dv.getUint16(head + 18);
  const locaLong = dv.getInt16(head + 50) === 1;
  const nbGlyphes = dv.getUint16(tables.maxp.o + 4);
  const hhea = tables.hhea.o;
  let ascent = dv.getInt16(hhea + 4), descent = dv.getInt16(hhea + 6);
  const nbHMetrics = dv.getUint16(hhea + 34);
  // Les navigateurs utilisent les métriques « typo » de la table OS/2 quand le bit USE_TYPO_METRICS (bit 7) est actif.
  if (tables['OS/2'] && tables['OS/2'].l >= 72 && (dv.getUint16(tables['OS/2'].o + 62) & 128)) {
    ascent = dv.getInt16(tables['OS/2'].o + 68); descent = dv.getInt16(tables['OS/2'].o + 70);
  }

  // cmap : formats 12 ou 4
  const cm = tables.cmap.o;
  const sousTables = [];
  for (let i = 0; i < dv.getUint16(cm + 2); i++) sousTables.push({ plat: dv.getUint16(cm + 4 + i * 8), enc: dv.getUint16(cm + 6 + i * 8), off: dv.getUint32(cm + 8 + i * 8) });
  const correspondance = new Map();
  for (const st of sousTables) {
    const o = cm + st.off, format = dv.getUint16(o);
    if (format === 12) {
      const ng = dv.getUint32(o + 12);
      for (let g = 0; g < ng; g++) {
        const p = o + 16 + g * 12, a = dv.getUint32(p), b = dv.getUint32(p + 4), id = dv.getUint32(p + 8);
        for (let c = a; c <= b; c++) correspondance.set(c, id + (c - a));
      }
    } else if (format === 4) {
      const sc = dv.getUint16(o + 6) / 2;
      const fin = o + 14, debut = fin + sc * 2 + 2, delta = debut + sc * 2, plage = delta + sc * 2;
      for (let s = 0; s < sc; s++) {
        const f = dv.getUint16(fin + s * 2), d = dv.getUint16(debut + s * 2), dl = dv.getInt16(delta + s * 2), rp = dv.getUint16(plage + s * 2);
        for (let c = d; c <= f && c !== 0xffff; c++) {
          let id;
          if (rp === 0) id = (c + dl) & 0xffff;
          else { id = dv.getUint16(plage + s * 2 + rp + (c - d) * 2); if (id) id = (id + dl) & 0xffff; }
          if (id) correspondance.set(c, id);
        }
      }
    }
  }

  const loca = (g) => (locaLong ? dv.getUint32(tables.loca.o + g * 4) : dv.getUint16(tables.loca.o + g * 2) * 2);
  const boite = (g) => {
    const a = loca(g), b = loca(g + 1);
    if (a === b) return null; // glyphe vide
    const o = tables.glyf.o + a;
    return [dv.getInt16(o + 2), dv.getInt16(o + 4), dv.getInt16(o + 6), dv.getInt16(o + 8)];
  };
  const chasse = (g) => dv.getUint16(tables.hmtx.o + Math.min(g, nbHMetrics - 1) * 4);

  // COLR v0
  const co = tables.COLR.o;
  if (dv.getUint16(co) !== 0) throw new Error('COLR : seule la version 0 est lue');
  const nbBase = dv.getUint16(co + 2), offBase = dv.getUint32(co + 4), offCouches = dv.getUint32(co + 8);
  const base = new Map();
  for (let i = 0; i < nbBase; i++) {
    const p = co + offBase + i * 6;
    base.set(dv.getUint16(p), { premiere: dv.getUint16(p + 2), nb: dv.getUint16(p + 4) });
  }
  const couches = (g) => {
    const b = base.get(g);
    if (!b) return null;
    const r = [];
    for (let k = 0; k < b.nb; k++) {
      const p = co + offCouches + (b.premiere + k) * 4;
      r.push({ glyphe: dv.getUint16(p), palette: dv.getUint16(p + 2) });
    }
    return r;
  };

  // CPAL : palettes (couleur BGRA)
  const cp = tables.CPAL.o;
  const nbEntrees = dv.getUint16(cp + 2), nbPalettes = dv.getUint16(cp + 4), nbCouleurs = dv.getUint16(cp + 6), offCouleurs = dv.getUint32(cp + 8);
  const palettes = [];
  for (let i = 0; i < nbPalettes; i++) {
    const premier = dv.getUint16(cp + 12 + i * 2), liste = [];
    for (let k = 0; k < nbEntrees; k++) {
      const p = cp + offCouleurs + (premier + k) * 4;
      liste.push('#' + [p + 2, p + 1, p].map((x) => buf[x].toString(16).padStart(2, '0')).join('').toUpperCase());
    }
    palettes.push(liste);
  }
  void nbCouleurs; void nbGlyphes;
  return { unitesParEm, ascent, descent, correspondance, boite, chasse, couches, palettes };
}
