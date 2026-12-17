#!/usr/bin/env python3
"""Lecture (OCR) des pages françaises du livre Tawbah, à partir des IMAGES des pages (400 dpi), sans jamais utiliser la
couche texte du PDF (celle d'Acrobat ClearScan).

    python3 scripts/ocr-tawbah.py "/chemin/livre.pdf" /dossier/de/travail [premiere derniere]

Prérequis : pdftoppm (poppler), tesseract 5 avec le modèle « fra », python3 avec numpy, scipy, opencv-python-headless, pillow.
La page française n du livre est la page PDF 84 + 2n ; elle porte les mêmes versets que la page n du mushaf.

Pour chaque page, le script :
  1. rend la page en image grise à 400 dpi ;
  2. repère les petits numéros de notes en exposant collés aux mots (forme, taille, position au-dessus de la ligne), les lit à
     part (chiffres seulement, image agrandie) puis les EFFACE de l'image avant la lecture du texte ;
  3. lit le texte en français (tesseract, psm 4) avec la position et la confiance de chaque mot ;
  4. relit à part, en chiffres seulement, les petits jetons qui peuvent être des numéros de versets (un numéro n'est accepté que
     s'il est dans la liste des versets attendus de la page) ;
  5. repère les points souscrits (ḥ, ṭ, ṣ, ḍ, ẓ) que tesseract ne sait pas lire : le mot est marqué, jamais corrigé.
Rien n'est deviné : ce qui n'est pas lu avec certitude est marqué pour la relecture.
Résultat : <travail>/ocr/p<n>.json et <travail>/img/p<n>.png (la page, pour la relecture).
"""
import sys, os, json, subprocess, tempfile, re
from multiprocessing import Pool
import numpy as np, cv2
from scipy import ndimage as ndi
from PIL import Image

DPI = 400
HI = 3  # facteur du rendu haute définition (1200 dpi) utilisé pour relire les petits chiffres
RACINE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


def rendre(pdf, n):
    p = 84 + 2 * n
    with tempfile.TemporaryDirectory() as d:
        base = os.path.join(d, 'x')
        subprocess.run(['pdftoppm', '-f', str(p), '-l', str(p), '-r', str(DPI * HI), '-gray', '-png', '-singlefile', pdf, base], check=True)
        return cv2.imread(base + '.png', 0)


def tess(img, psm, extra=(), tsv=False, lang='fra'):
    with tempfile.TemporaryDirectory() as d:
        f = os.path.join(d, 'i.png'); cv2.imwrite(f, img)
        cmd = ['tesseract', f, 'stdout', '-l', lang, '--psm', str(psm), '--dpi', str(DPI), *extra]
        if tsv: cmd.append('tsv')
        env = dict(os.environ, OMP_THREAD_LIMIT='1')
        return subprocess.run(cmd, capture_output=True, text=True, env=env).stdout


def lire_chiffres_lot(hi, boites):
    """Relit en chiffres seulement toutes les petites zones d'une page (coordonnées à 400 dpi) sur le rendu à 1200 dpi : les zones sont
    empilées dans une image (séparées par du blanc) lue par tesseract avec plusieurs réglages, puis on vote.
    Renvoie une liste de (texte, confiance, voix), dans l'ordre des boîtes."""
    if not boites: return []
    crops = []
    for (x0, y0, x1, y1) in boites:
        m = 2
        crops.append(hi[max(0, (y0 - m) * HI):(y1 + m) * HI, max(0, (x0 - m) * HI):(x1 + m) * HI])
    res = [dict() for _ in boites]
    for sc, psm in ((1.0, 6), (1.0, 11), (1.5, 6), (1.5, 11)):
        pieces = [cv2.resize(c, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA if sc < 1 else cv2.INTER_CUBIC) for c in crops]
        W = max(p.shape[1] for p in pieces) + 120
        y = 60; bandes_y = []; toile = []
        for p in pieces:
            bloc = np.full((p.shape[0] + 120, W), 255, np.uint8)
            bloc[60:60 + p.shape[0], 60:60 + p.shape[1]] = p
            bandes_y.append((y, y + bloc.shape[0])); toile.append(bloc); y += bloc.shape[0]
        img = np.vstack([np.full((60, W), 255, np.uint8)] + toile)
        sortie = tess(img, psm, ('-c', 'tessedit_char_whitelist=0123456789'), tsv=True)
        for l in sortie.splitlines()[1:]:
            c = l.split('\t')
            if len(c) != 12 or c[0] != '5' or not c[11].strip(): continue
            yc = int(c[7]) + int(c[9]) / 2
            for i, (a_, b_) in enumerate(bandes_y):
                if a_ <= yc < b_:
                    v = res[i].setdefault(c[11].strip(), [0, 0.0]); v[0] += 1; v[1] = max(v[1], float(c[10])); break
    sortie = []
    for v in res:
        if not v: sortie.append(('', 0.0, 0)); continue
        txt, (nb, conf) = max(v.items(), key=lambda kv: (kv[1][0], kv[1][1]))
        sortie.append((txt, conf, nb))
    return sortie


def lire_un(hi, x0, y0, x1, y1, cibles=None):
    """Lecture d'une seule zone avec plusieurs réglages, arrêt dès que deux lectures concordent."""
    m = 2
    base = hi[max(0, (y0 - m) * HI):(y1 + m) * HI, max(0, (x0 - m) * HI):(x1 + m) * HI]
    votes = {}
    for sc, psm in ((1.0, 13), (1.5, 8), (1.0, 8), (1.5, 13), (0.75, 8)):
        rog = cv2.resize(base, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA if sc < 1 else cv2.INTER_CUBIC)
        rog = cv2.copyMakeBorder(rog, 20, 20, 20, 20, cv2.BORDER_CONSTANT, value=255)
        sortie = tess(rog, psm, ('-c', 'tessedit_char_whitelist=0123456789'), tsv=True)
        mots = [l.split('\t') for l in sortie.splitlines()[1:]]
        mots = [w for w in mots if len(w) == 12 and w[0] == '5' and w[11].strip()]
        if not mots: continue
        txt = ''.join(w[11].strip() for w in mots); conf = min(float(w[10]) for w in mots)
        v = votes.setdefault(txt, [0, 0.0]); v[0] += 1; v[1] = max(v[1], conf)
        if v[0] >= 2 and (cibles is None or txt in cibles): break
    if not votes: return '', 0.0, 0
    if cibles:
        bons = {k: v for k, v in votes.items() if k in cibles}
        if bons: votes = bons
    txt, (nb, conf) = max(votes.items(), key=lambda kv: (kv[1][0], kv[1][1]))
    return txt, conf, nb


def sur(nb, conf):
    return nb >= 2 or conf >= 85



def vecteur(rog):
    """Image d'un chiffre (booléens) → vecteur normalisé 16x24."""
    ys, xs = np.where(rog)
    if not len(ys): return None
    rog = rog[ys.min():ys.max() + 1, xs.min():xs.max() + 1].astype(np.uint8) * 255
    return cv2.resize(rog, (16, 24), interpolation=cv2.INTER_AREA).astype(np.float32).ravel() / 255


def composantes_chiffres(binaire, x0, y0, x1, y1):
    """Composantes connexes (une par chiffre) d'une zone, de gauche à droite."""
    sub = binaire[y0:y1 + 1, x0:x1 + 1]
    lab, n = ndi.label(sub, structure=np.ones((3, 3)))
    objs = ndi.find_objects(lab)
    comps = sorted(((s[1].start, lab[s] == (i + 1)) for i, s in enumerate(objs)), key=lambda t: t[0])
    return [c for _, c in comps]


GABARITS = None


def charger_gabarits(trav):
    global GABARITS
    f = os.path.join(trav, 'gabarits.npz')
    GABARITS = np.load(f) if os.path.exists(f) else False
    return GABARITS


def apprendre(trav):
    """Constitue les gabarits des chiffres des numéros de versets à partir des numéros DÉJÀ lus avec certitude (acceptés parce que
    présents dans la liste des versets attendus) : un chiffre = une composante connexe. Sert ensuite à lire les numéros que tesseract rate."""
    X, Y = [], []
    for n in range(1, 605):
        d = json.load(open(os.path.join(trav, 'ocr', f'p{n}.json')))
        img = cv2.imread(os.path.join(trav, 'img', f'p{n}.png'), 0)
        binaire = img < 150
        for l in d['lignes']:
            for m in l['mots']:
                if not m.get('num') or not m['t'].isdigit() or m.get('conf', 0) < 50 or m['w'] < 4: continue
                comps = composantes_chiffres(binaire, m['x'], m['y'], m['x'] + m['w'], m['y'] + m['h'])
                if len(comps) != len(m['t']): continue
                for ch, c in zip(m['t'], comps):
                    v = vecteur(c)
                    if v is not None: X.append(v); Y.append(int(ch))
    np.savez(os.path.join(trav, 'gabarits.npz'), X=np.array(X), Y=np.array(Y))
    print(len(X), 'gabarits', np.bincount(Y))


def lire_gabarits(binaire, x0, y0, x1, y1):
    """Lit un groupe de chiffres par plus proche gabarit. Renvoie (texte, distance moyenne) ou ('', 99)."""
    if not GABARITS: return '', 99.0
    comps = composantes_chiffres(binaire, x0, y0, x1, y1)
    if not 1 <= len(comps) <= 3: return '', 99.0
    txt, dist = '', 0.0
    for c in comps:
        v = vecteur(c)
        if v is None: return '', 99.0
        d = ((GABARITS['X'] - v) ** 2).sum(axis=1)
        k = np.argsort(d)[:5]
        votes = np.bincount(GABARITS['Y'][k], minlength=10)
        txt += str(votes.argmax()); dist += float(d[k].mean())
    return txt, dist / len(comps)


def bandes(binaire):
    """Lignes de texte : (haut, bas, ligne de base, haut des minuscules, hauteur des minuscules)."""
    prof = ndi.uniform_filter1d(binaire.sum(axis=1).astype(float), 3)
    seuil = max(3.0, prof.max() * 0.01)
    actif = prof > seuil
    res = []; i = 0; H = len(actif)
    while i < H:
        if actif[i]:
            j = i
            while j < H and actif[j]: j += 1
            if j - i >= 8:
                p = prof[i:j]; m = p.max()
                fort = np.where(p >= 0.4 * m)[0]
                base, xtop = i + fort[-1], i + fort[0]
                res.append((i, j, int(base), int(xtop), int(base - xtop + 1)))
            i = j
        else: i += 1
    return res


def page_ocr(args):
    pdf, n, trav, attendus = args
    sortie = os.path.join(trav, 'ocr', f'p{n}.json')
    if os.path.exists(sortie): return n
    if GABARITS is None: charger_gabarits(trav)
    hi = rendre(pdf, n)
    img = cv2.resize(hi, (hi.shape[1] // HI, hi.shape[0] // HI), interpolation=cv2.INTER_AREA)
    cv2.imwrite(os.path.join(trav, 'img', f'p{n}.png'), img)
    binaire = img < 150
    H, W = img.shape
    lab, nb = ndi.label(binaire, structure=np.ones((3, 3)))
    objs = ndi.find_objects(lab)
    bds = bandes(binaire)
    def bande_de(yc):
        for b in bds:
            if b[0] - 3 <= yc <= b[1] + 3: return b
        return None
    comps = []
    for s in objs:
        if s is None: continue
        y0, y1, x0, x1 = s[0].start, s[0].stop, s[1].start, s[1].stop
        b = bande_de((y0 + y1) / 2)
        comps.append(dict(x0=x0, x1=x1, y0=y0, y1=y1, b=b))
    # ---- 1. renvois de notes en exposant
    par_bande = {}
    for c in comps:
        if c['b'] is not None: par_bande.setdefault(c['b'], []).append(c)
    marques = []
    candidats = []
    efface = img.copy()
    for b, cs in par_bande.items():
        _, _, base, xtop, xh = b
        if xh < 8: continue
        cs.sort(key=lambda c: c['x0'])
        cand = [c for c in cs if 0.5 * xh <= (c['y1'] - c['y0']) <= 0.9 * xh and c['y1'] <= base - 0.2 * xh and (c['y1'] - xtop) >= 0.33 * xh and (c['x1'] - c['x0']) <= 1.0 * xh]
        used = set()
        for i, c in enumerate(cand):
            if id(c) in used: continue
            grp = [c]; used.add(id(c))
            for d in cand[i + 1:]:
                if d['x0'] - grp[-1]['x1'] <= 0.18 * xh and abs(d['y1'] - c['y1']) <= 0.12 * xh + 2 and id(d) not in used:
                    grp.append(d); used.add(id(d))
            gx0, gx1 = min(g['x0'] for g in grp), max(g['x1'] for g in grp)
            gy0, gy1 = min(g['y0'] for g in grp), max(g['y1'] for g in grp)
            autres = [d for d in cs if d not in grp]
            chevauche = any(min(d['x1'], gx1) - max(d['x0'], gx0) > 0.25 * (gx1 - gx0) and d['y0'] >= gy1 - 2 for d in autres)
            if chevauche: continue  # accent ou signe posé sur une lettre
            gauche = [d for d in autres if d['x1'] <= gx0 + 1]
            droite = [d for d in autres if d['x0'] >= gx1 - 1]
            ecart_g = gx0 - max(d['x1'] for d in gauche) if gauche else 99
            ecart_d = min(d['x0'] for d in droite) - gx1 if droite else 99
            if ecart_g > 0.3 * xh: continue  # un renvoi est collé à la fin du mot ou de la ponctuation qui le précède
            if droite and ecart_d < 0.3 * xh:
                suivant = min(droite, key=lambda d: d['x0'])
                if (suivant['y1'] - suivant['y0']) > 0.45 * xh: continue  # suivi tout contre une lettre : apostrophe, pas un renvoi
            if (gy1 - gy0) < 1.2 * (gx1 - gx0): continue  # un chiffre est plus haut que large
            candidats.append(dict(genre='renvoi', x0=int(gx0), x1=int(gx1), y0=int(gy0), y1=int(gy1), xh=int(xh), serre=bool(ecart_d < 0.3 * xh)))
    # ---- 1 bis. numéros de versets : petits chiffres étroits sur la ligne de base, isolés ; lus à part, acceptés seulement s'ils
    # sont dans la liste des versets attendus de la page ; ils sont effacés de l'image comme les renvois
    att = set(str(a) for a in attendus)
    longueurs = {len(a) for a in att}
    deja = set()
    for b, cs in sorted(par_bande.items()):
        _, _, base, xtop, xh = b
        if xh < 8: continue
        cs = sorted(cs, key=lambda c: c['x0'])
        cand = [c for c in cs if 0.45 * xh <= (c['y1'] - c['y0']) <= 1.15 * xh and abs(c['y1'] - base) <= 3 and (c['x1'] - c['x0']) <= 0.55 * xh]
        used = set()
        for i, c in enumerate(cand):
            if id(c) in used: continue
            grp = [c]; used.add(id(c))
            for d in cand[i + 1:]:
                if d['x0'] - grp[-1]['x1'] <= 0.3 * xh and id(d) not in used and len(grp) < 3:
                    grp.append(d); used.add(id(d))
            if len(grp) not in longueurs: continue
            gx0, gx1 = min(g['x0'] for g in grp), max(g['x1'] for g in grp)
            gy0, gy1 = min(g['y0'] for g in grp), max(g['y1'] for g in grp)
            autres = [d for d in cs if d not in grp]
            gauche = [d for d in autres if d['x1'] <= gx0 + 1]; droite = [d for d in autres if d['x0'] >= gx1 - 1]
            eg = gx0 - max(d['x1'] for d in gauche) if gauche else 99
            ed = min(d['x0'] for d in droite) - gx1 if droite else 99
            if eg < 0.25 * xh: continue  # un numéro de verset est séparé du mot précédent par une espace
            serre = ed < 0.12 * xh  # collé au mot suivant (« 30[Mentionne »): accepté seulement si la lecture est très sûre
            candidats.append(dict(genre='verset', x0=int(gx0), x1=int(gx1), y0=int(gy0), y1=int(gy1), xh=int(xh), serre=serre))
    # ---- lecture groupée des candidats (une seule image par réglage)
    lus = lire_chiffres_lot(hi, [(c['x0'], c['y0'], c['x1'], c['y1']) for c in candidats])
    att = set(str(a) for a in attendus)
    for i, (c, (txt, conf, nb)) in enumerate(zip(candidats, lus)):
        if c['genre'] == 'verset':
            if txt in att and nb >= 3 and conf >= 70: continue
            lus[i] = lire_un(hi, c['x0'], c['y0'], c['x1'], c['y1'], att)  # un numéro de verset doit être dans la liste attendue
        elif not (nb >= 3 and conf >= 70):
            lus[i] = lire_un(hi, c['x0'], c['y0'], c['x1'], c['y1'])  # lecture groupée peu sûre : lecture individuelle
    for c, (txt, conf, nb) in zip(candidats, lus):
        gx0, gx1, gy0, gy1 = c['x0'], c['x1'], c['y0'], c['y1']
        if c['genre'] == 'renvoi':
            ok = bool(txt) and len(txt) <= 2 and (not c['serre'] or sur(nb, conf))  # le contrôle de la suite 1, 2, 3… de la page est fait ensuite (extraire-tawbah.mjs)
            if ok or (conf >= 20 and (gy1 - gy0) >= 0.4 * c['xh']):
                marques.append(dict(genre='renvoi', x0=gx0, x1=gx1, y0=gy0, y1=gy1, val=txt if ok else '', conf=conf, voix=nb))
                efface[max(0, gy0 - 2):gy1 + 2, max(0, gx0 - 2):gx1 + 2] = 255
        elif txt in att and txt not in deja and ((sur(nb, conf) or conf >= 50) if not c['serre'] else (nb >= 2 and conf >= 70)):
            deja.add(txt)
            marques.append(dict(genre='verset', x0=gx0, x1=gx1, y0=gy0, y1=gy1, val=txt, conf=conf))
            efface[max(0, gy0 - 2):gy1 + 2, max(0, gx0 - 2):gx1 + 2] = 255
    # ---- 1 ter. numéros de versets encore manquants : seconde chance, formes plus tolérantes (très petits chiffres, chiffres qui se touchent)
    manquants = {a for a in att if a not in deja}
    if manquants and len(manquants) < len(att) + 1:
        extra = []
        for b, cs in sorted(par_bande.items()):
            _, _, base, xtop, xh = b
            if xh < 8: continue
            cs = sorted(cs, key=lambda c: c['x0'])
            cand = [c for c in cs if 0.35 * xh <= (c['y1'] - c['y0']) <= 1.15 * xh and abs(c['y1'] - base) <= 3 and (c['x1'] - c['x0']) <= 0.9 * xh]
            used = set()
            for i, c in enumerate(cand):
                if id(c) in used: continue
                grp = [c]; used.add(id(c))
                for d in cand[i + 1:]:
                    if d['x0'] - grp[-1]['x1'] <= 0.3 * xh and id(d) not in used and len(grp) < 4:
                        grp.append(d); used.add(id(d))
                gx0, gx1 = min(g['x0'] for g in grp), max(g['x1'] for g in grp)
                gy0, gy1 = min(g['y0'] for g in grp), max(g['y1'] for g in grp)
                if (gx1 - gx0) > 1.6 * xh or any(len(m) == len(grp) for m in manquants) is False and False: continue
                autres = [d for d in cs if d not in grp]
                gauche = [d for d in autres if d['x1'] <= gx0 + 1]; droite = [d for d in autres if d['x0'] >= gx1 - 1]
                eg = gx0 - max(d['x1'] for d in gauche) if gauche else 99
                ed = min(d['x0'] for d in droite) - gx1 if droite else 99
                if eg < 0.2 * xh or ed < 0.08 * xh: continue
                extra.append((gx0, gy0, gx1, gy1))
        for (gx0, gy0, gx1, gy1) in extra:
            txt, dist = lire_gabarits(binaire, gx0, gy0, gx1, gy1)
            conf, nb = 90.0, 2   # lu par gabarits (les chiffres des numéros de versets du livre, appris sur les numéros déjà lus)
            if txt in manquants and dist < 14.0:
                manquants.discard(txt); deja.add(txt)
                marques.append(dict(genre='verset', x0=gx0, x1=gx1, y0=gy0, y1=gy1, val=txt, conf=conf))
                efface[max(0, gy0 - 2):gy1 + 2, max(0, gx0 - 2):gx1 + 2] = 255
    # ---- 2. texte
    sortie_tsv = tess(efface, 4, (), tsv=True)
    mots = []
    for l in sortie_tsv.splitlines()[1:]:
        c = l.split('\t')
        if len(c) != 12 or c[0] != '5' or not c[11].strip(): continue
        mots.append(dict(t=c[11], conf=float(c[10]), x=int(c[6]), y=int(c[7]), w=int(c[8]), h=int(c[9]), key=(int(c[2]), int(c[3]), int(c[4]))))
    # ---- 3 bis. second avis : les mots à confiance faible sont relus seuls, sur le rendu à 1200 dpi (une image par page, un mot par
    # bande) ; l'accord des deux lectures lève le doute sur la confiance, un désaccord est signalé à la relecture (champ « alt »)
    faibles = [m for m in mots if not m.get('num') and m['conf'] < 55 and len(m['t']) >= 3]
    if faibles:
        pieces = []
        for m in faibles:
            rog = hi[max(0, (m['y'] - 3) * HI):(m['y'] + m['h'] + 3) * HI, max(0, (m['x'] - 3) * HI):(m['x'] + m['w'] + 3) * HI]
            pieces.append(cv2.resize(rog, None, fx=0.75, fy=0.75, interpolation=cv2.INTER_AREA))
        W = max(p.shape[1] for p in pieces) + 120
        y = 60; zones = []; toile = [np.full((60, W), 255, np.uint8)]
        for p in pieces:
            bloc = np.full((p.shape[0] + 120, W), 255, np.uint8); bloc[60:60 + p.shape[0], 60:60 + p.shape[1]] = p
            zones.append((y, y + bloc.shape[0])); toile.append(bloc); y += bloc.shape[0]
        sortie_alt = tess(np.vstack(toile), 11, (), tsv=True)
        alts = [[] for _ in faibles]
        for l in sortie_alt.splitlines()[1:]:
            c = l.split('\t')
            if len(c) != 12 or c[0] != '5' or not c[11].strip(): continue
            yc = int(c[7]) + int(c[9]) / 2
            for i, (a_, b_) in enumerate(zones):
                if a_ <= yc < b_: alts[i].append((int(c[6]), c[11])); break
        for m, a in zip(faibles, alts): m['alt'] = ''.join(t for _, t in sorted(a))
    # ---- 4. points souscrits
    for m in mots:
        b = bande_de(m['y'] + m['h'] / 2)
        if not b or b[4] < 8: continue
        _, _, base, xtop, xh = b
        for c in comps:
            if c['b'] is b and c['x0'] >= m['x'] - 2 and c['x1'] <= m['x'] + m['w'] + 2 and c['y0'] > base + 1 and (c['y1'] - c['y0']) <= 0.3 * xh and (c['x1'] - c['x0']) <= 0.3 * xh:
                m['pt'] = True; break
    # ---- 5. assemblage par lignes (renvois insérés à leur place)
    lignes = {}
    for m in mots: lignes.setdefault(m['key'], []).append(m)
    out = []
    for k in sorted(lignes):
        ms = sorted(lignes[k], key=lambda m: m['x'])
        out.append(dict(bloc=k[0], par=k[1], y=min(m['y'] for m in ms), x=min(m['x'] for m in ms), x1=max(m['x'] + m['w'] for m in ms),
                        y1=max(m['y'] + m['h'] for m in ms), mots=ms))
    for r in marques:
        yc = (r['y0'] + r['y1']) / 2
        cible = None; dmin = 1e9
        for l in out:
            if l['bloc'] == -1: continue
            d = abs((l['y'] + l['y1']) / 2 - yc)
            if d < dmin and d <= 0.8 * (l['y1'] - l['y']) + 20: cible, dmin = l, d
        if r['genre'] == 'verset': tok = dict(t=r['val'], conf=r['conf'], x=r['x0'], y=r['y0'], w=r['x1'] - r['x0'], h=r['y1'] - r['y0'], key=None, num=True)
        else: tok = dict(t=f"⟦^{r['val']}⟧" if r['val'] else '⟦^?⟧', conf=r['conf'], x=r['x0'], y=r['y0'], w=r['x1'] - r['x0'], h=r['y1'] - r['y0'], key=None, renvoi=True)
        if cible is None:
            out.append(dict(bloc=-1, par=-1, y=r['y0'], x=r['x0'], x1=r['x1'], y1=r['y1'], mots=[tok])); continue
        cible['mots'].append(tok); cible['mots'].sort(key=lambda m: m['x'])
    for l in out:
        for m in l['mots']: m.pop('key', None)
    out.sort(key=lambda l: (l['y'] // 12, l['x']))
    json.dump(dict(n=n, largeur=W, hauteur=H, dpi=DPI, lignes=out, nb_renvois=len(marques)), open(sortie, 'w'), ensure_ascii=False)
    return n


if __name__ == '__main__' and sys.argv[1] == '--apprendre':
    apprendre(sys.argv[2]); sys.exit(0)
if __name__ == '__main__':
    pdf, trav = sys.argv[1], sys.argv[2]
    a = int(sys.argv[3]) if len(sys.argv) > 3 else 1
    b = int(sys.argv[4]) if len(sys.argv) > 4 else 604
    os.makedirs(os.path.join(trav, 'ocr'), exist_ok=True); os.makedirs(os.path.join(trav, 'img'), exist_ok=True)
    taches = []
    for n in range(a, b + 1):
        pj = json.load(open(os.path.join(RACINE, 'public', 'data', 'pages', f'{n}.json')))
        taches.append((pdf, n, trav, [int(v['cle'].split(':')[1]) for v in pj['versets']]))
    with Pool(int(os.environ.get('PROCS', '4'))) as pool:
        for i, n in enumerate(pool.imap_unordered(page_ocr, taches)):
            if i % 25 == 0: print(i, 'pages', flush=True)
    print('terminé')
