#!/usr/bin/env python3
"""Lecture (OCR) des pages du livre de Houdas à partir des IMAGES des PDF numérisés (400 dpi), sans jamais utiliser la couche texte d'archive.org.

    python3 scripts/ocr-houdas.py /dossier/des/pdf /dossier/de/travail [tome]

Les PDF s'appellent t1.pdf … t4.pdf (voir scripts/importer-houdas.mjs). Prérequis : pdftoppm (poppler), tesseract 5 avec le modèle « fra ».
Pour chaque page : rendu gris à 400 dpi, lecture en français (tesseract, psm 4) avec la position et la confiance de chaque mot.
Résultat : <travail>/t<tome>/<page>.json = { w, h, lignes: [{ t, l, h, mots: [[texte, confiance, gauche, haut, largeur, hauteur], …] }] }.
Rien n'est corrigé ici ; scripts/extraire-houdas.mjs range et contrôle.
"""
import sys, os, json, subprocess, tempfile, csv, io
from multiprocessing import Pool

PDF, TRAVAIL = sys.argv[1], sys.argv[2]
TOMES = [int(sys.argv[3])] if len(sys.argv) > 3 else [1, 2, 3, 4]
DPI = 400


def faire(args):
    tome, page = args
    sortie = os.path.join(TRAVAIL, f't{tome}', f'{page}.json')
    if os.path.exists(sortie):
        return
    with tempfile.TemporaryDirectory() as d:
        base = os.path.join(d, 'x')
        subprocess.run(['pdftoppm', '-f', str(page), '-l', str(page), '-r', str(DPI), '-gray', '-png', '-singlefile', os.path.join(PDF, f't{tome}.pdf'), base], check=True)
        env = dict(os.environ, OMP_THREAD_LIMIT='1')
        tsv = subprocess.run(['tesseract', base + '.png', 'stdout', '-l', 'fra', '--psm', '4', '--dpi', str(DPI), 'tsv'], capture_output=True, text=True, env=env).stdout
    lignes, cle, page_w, page_h = {}, None, 0, 0
    for r in csv.DictReader(io.StringIO(tsv), delimiter='\t', quoting=csv.QUOTE_NONE):
        if r['level'] == '1':
            page_w, page_h = int(r['width']), int(r['height'])
        elif r['level'] == '5' and r['text'].strip():
            k = (r['block_num'], r['par_num'], r['line_num'])
            lignes.setdefault(k, []).append([r['text'], float(r['conf']), int(r['left']), int(r['top']), int(r['width']), int(r['height'])])
    out = []
    for mots in lignes.values():
        out.append({'t': min(m[3] for m in mots), 'l': min(m[2] for m in mots), 'h': max(m[5] for m in mots), 'mots': mots})
    out.sort(key=lambda x: (x['t']))
    os.makedirs(os.path.dirname(sortie), exist_ok=True)
    with open(sortie + '.tmp', 'w') as f:
        json.dump({'w': page_w, 'h': page_h, 'lignes': out}, f, ensure_ascii=False)
    os.replace(sortie + '.tmp', sortie)


if __name__ == '__main__':
    travaux = []
    for t in TOMES:
        n = int(subprocess.run(['pdfinfo', os.path.join(PDF, f't{t}.pdf')], capture_output=True, text=True).stdout.split('Pages:')[1].split()[0])
        travaux += [(t, p) for p in range(1, n + 1)]
    with Pool(4) as pool:
        for i, _ in enumerate(pool.imap_unordered(faire, travaux, chunksize=4)):
            if i % 200 == 0:
                print(i, '/', len(travaux), flush=True)
    print('terminé', flush=True)
