#!/usr/bin/env python3
"""Calcule, pour chacun des 6 236 versets, la suite de sons attendue (lettres et voyelles courtes) et l'étendue de chaque mot
dans cette suite. Le contrôle des voyelles compare ce que le modèle entend à cette suite.

Rien n'est écrit à la main : le texte vient de la bibliothèque quran-transcript (MIT, https://github.com/obadx/quran-transcript)
et la conversion en sons du fichier imam.py du dépôt HisnLabs/tajweed-v2 (Apache-2.0), dont l'empreinte est vérifiée ci-dessous.

  pip install quran-transcript levenshtein
  curl -L -o /tmp/imam.py https://huggingface.co/Hisnlabs/tajweed-v2/resolve/b3b0503d32b4d9a8a0447880b4564fd3e9d69c15/imam.py
  python scripts/generer-sons-attendus.py /tmp/imam.py sources/locales/sons-attendus.json
"""
import hashlib, json, sys, os

IMAM_SHA256 = 'b6914b40296226eb7cb9e906958bbe332981e86797821775d3f813dd0730911e'
NB_VERSETS = [7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6]

imam_chemin, sortie = sys.argv[1], sys.argv[2]
octets = open(imam_chemin, 'rb').read()
if hashlib.sha256(octets).hexdigest() != IMAM_SHA256:
    sys.exit('imam.py : empreinte différente de celle attendue, arrêt.')
sys.path.insert(0, os.path.dirname(os.path.abspath(imam_chemin)))
import imam
from quran_transcript import Aya
import importlib.metadata as md

versets = {}
for s, n in enumerate(NB_VERSETS, 1):
    for a in range(1, n + 1):
        mots = Aya(s, a).get().uthmani.split(' ')
        r = imam.expected(mots)
        versets[f'{s}:{a}'] = {'m': len(mots), 'p': r.phonemes, 'e': [[int(x) for x in sp] for sp in r.spans]}
assert len(versets) == 6236, len(versets)
json.dump({'meta': {'quran-transcript': md.version('quran-transcript'), 'imam.py (tajweed-v2, révision b3b0503)': IMAM_SHA256,
                    'format': 'm = nombre de mots ; p = sons attendus du verset ; e = étendue [début, fin[ de chaque mot dans p'},
           'versets': versets}, open(sortie, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{len(versets)} versets écrits dans {sortie}')
