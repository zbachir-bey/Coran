#!/usr/bin/env python3
"""Liste de relecture des passages douteux du texte Tawbah : pour chaque lecture douteuse, le texte lu à côté de l'image de la page.

    python3 scripts/relecture-tawbah.py <dossier de travail de ocr-tawbah.py> <dossier de sortie>

Entrée : <travail>/suspects.json (produit par extraire-tawbah.mjs) et <travail>/img/p<n>.png (pages à 400 dpi).
Sortie : des pages HTML (index.html, relecture-001.html…) et les petites images. Les doubles sont regroupés : une même lecture
douteuse (« Läm. ») apparaît une fois, avec quelques exemples en image et la liste de toutes ses occurrences. Chaque groupe a un
champ pour saisir la correction ; le bouton « Télécharger mes corrections » produit le fichier tawbah-corrections-patrick.json
(à placer dans sources/locales/ ; extraire-tawbah.mjs l'applique et la consigne dans un journal).
"""
import sys, os, json, html, re, collections
import cv2

travail, sortie = sys.argv[1], sys.argv[2]
os.makedirs(os.path.join(sortie, 'img'), exist_ok=True)
suspects = json.load(open(os.path.join(travail, 'suspects.json')))
pages_img = {}


def page(n):
    if n not in pages_img:
        pages_img[n] = cv2.imread(os.path.join(travail, 'img', f'p{n}.png'), 0)
    return pages_img[n]


def nettoyer(t):
    return re.sub(r"^[\[\](){}«»\"“”„:;,.!?…\-–—*'’`‘]+|[\[\](){}«»\"“”„:;,.!?…\-–—*'’`]+$", '', t)


import unicodedata
def base(t):
    t = unicodedata.normalize('NFD', nettoyer(t).lower())
    return ''.join(c for c in t if not unicodedata.combining(c) and c not in "ʿʾ‘’'`").replace('ï', 'i')
groupes = collections.OrderedDict()
for s in suspects:
    cle = nettoyer(s['mot'])
    groupes.setdefault(cle, []).append(s)
# plus fréquents d'abord : une correction règle beaucoup de cas
ordre = sorted(groupes.items(), key=lambda kv: (-len(kv[1]), kv[0].lower()))
par_base = collections.defaultdict(list)
for mot, liste in groupes.items(): par_base[base(mot)].append((len(liste), mot))
PAR_PAGE = 120
e = html.escape


def vignette(s, idx):
    img = page(s['page'])
    H, W = img.shape
    x0, x1 = max(0, s['x'] - 380), min(W, s['x'] + s['w'] + 380)
    y0, y1 = max(0, s['y'] - 22), min(H, s['y'] + s['h'] + 22)
    crop = cv2.cvtColor(img[y0:y1, x0:x1], cv2.COLOR_GRAY2BGR)
    cv2.rectangle(crop, (s['x'] - x0 - 3, s['y'] - y0 - 3), (s['x'] + s['w'] - x0 + 3, s['y'] + s['h'] - y0 + 3), (0, 120, 255), 2)
    nom = f"img/{idx}.jpg"
    cv2.imwrite(os.path.join(sortie, nom), crop, [cv2.IMWRITE_JPEG_QUALITY, 70])
    return nom


corps_pages = []
for debut in range(0, len(ordre), PAR_PAGE):
    morceau = ordre[debut:debut + PAR_PAGE]
    blocs = []
    for k, (mot, liste) in enumerate(morceau):
        gid = debut + k
        exemples = liste[:2] if len(liste) > 3 else liste[:1]
        raisons = collections.Counter(s['raison'].split(' ; autre')[0] for s in liste)
        imgs = ''.join(f'<figure><img loading="lazy" src="{vignette(s, f"{gid}-{i}")}" alt="extrait de la page {s["page"]}"><figcaption>p. {s["page"]} · {e(s["ref"])} · lu : <code>{e(s["ctx"])}</code></figcaption></figure>' for i, s in enumerate(exemples))
        occ = ' ; '.join(f'{e(s["genre"])} {e(s["ref"])} (p. {s["page"]})' for s in liste)
        voisines = sorted((x for x in par_base[base(mot)] if x[1] != mot), reverse=True)[:3]
        sugg = ' '.join(f'<button type="button" class="s" data-v="{e(m2)}">Utiliser « {e(m2)} » ({n2}× lu ailleurs)</button>' for n2, m2 in voisines)
        blocs.append(f'''<section class="g" data-mot="{e(mot)}">
<h3><code>{e(mot)}</code> <small>× {len(liste)}</small></h3>
<p class="r">{e(' ; '.join(f"{r} ({n})" for r, n in raisons.most_common(3)))}</p>
{imgs}
<label><input type="checkbox" class="bon"> La lecture « {e(mot)} » est juste</label> —
<label>ou correction : <input type="text" size="26" placeholder="{e(mot)}"></label> {sugg}
<details><summary>Toutes les occurrences ({len(liste)})</summary><p>{occ}</p></details>
</section>''')
    corps_pages.append(''.join(blocs))

STYLE = '''body{font:16px/1.5 system-ui,sans-serif;max-width:960px;margin:0 auto;padding:1rem}.g{border-bottom:1px solid #ccc;padding:.8rem 0}
figure{margin:.4rem 0}img{max-width:100%;border:1px solid #bbb}code{background:#eee;padding:0 .2rem}.r{color:#666;margin:.1rem 0}
input{font-size:1.1rem}nav a{margin-right:.8rem}button{font-size:1rem;padding:.4rem .8rem}'''
SCRIPT = '''
const CLE='tawbah-corrections-patrick';
const lire=()=>JSON.parse(localStorage.getItem(CLE)||'{}'), BCLE='tawbah-bons-patrick', lireB=()=>JSON.parse(localStorage.getItem(BCLE)||'[]');
document.querySelectorAll('.g').forEach(g=>{const i=g.querySelector('input[type=text]'),cb=g.querySelector('.bon'),m=g.dataset.mot;i.value=lire()[m]||'';cb.checked=lireB().includes(m);
 cb.addEventListener('change',()=>{const b=new Set(lireB());cb.checked?b.add(m):b.delete(m);localStorage.setItem(BCLE,JSON.stringify([...b]));});
 i.addEventListener('input',()=>{const c=lire();if(i.value.trim())c[m]=i.value.trim();else delete c[m];localStorage.setItem(CLE,JSON.stringify(c));});});
document.querySelectorAll('button.s').forEach(b=>b.onclick=()=>{const i=b.closest('.g').querySelector('input[type=text]');i.value=b.dataset.v;i.dispatchEvent(new Event('input'));});
const RCLE='tawbah-regles-patrick', regles=()=>{const r={};document.querySelectorAll('.regle').forEach(c=>{if(c.checked)r[c.dataset.a]=c.dataset.b;});return r;};
document.querySelectorAll('.regle').forEach(c=>{c.checked=(JSON.parse(localStorage.getItem(RCLE)||'{}')[c.dataset.a]!==undefined);
 c.addEventListener('change',()=>localStorage.setItem(RCLE,JSON.stringify(regles())));});
document.getElementById('telecharger').onclick=()=>{const b=new Blob([JSON.stringify({mots:lire(),ids:{},regles:regles(),bons:lireB()},null,1)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='tawbah-corrections-patrick.json';a.click();};
'''
REGLES = ('<fieldset><legend>Règles de caractères (à cocher seulement si le livre ne les emploie jamais ; appliquées aux mots douteux uniquement)</legend>'
          '<label><input type="checkbox" class="regle" data-a="ä" data-b="â"> ä → â</label> <label><input type="checkbox" class="regle" data-a="ö" data-b="ô"> ö → ô</label> '
          '<label><input type="checkbox" class="regle" data-a="ü" data-b="û"> ü → û</label></fieldset>')
nb = len(corps_pages)
liens = ' '.join(f'<a href="relecture-{i + 1:03d}.html">{i + 1}</a>' for i in range(nb))
for i, c in enumerate(corps_pages):
    open(os.path.join(sortie, f'relecture-{i + 1:03d}.html'), 'w', encoding='utf8').write(
        f'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relecture Tawbah {i + 1}/{nb}</title><style>{STYLE}</style>'
        f'<nav>{liens} <a href="index.html">Index</a></nav><h1>Relecture {i + 1}/{nb}</h1>'
        f'<p>Les corrections sont gardées dans ce navigateur au fur et à mesure. <button id="telecharger">Télécharger mes corrections</button></p>{REGLES}{c}<script>{SCRIPT}</script></html>')
open(os.path.join(sortie, 'index.html'), 'w', encoding='utf8').write(
    f'<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Relecture Tawbah</title><style>{STYLE}</style>'
    f'<h1>Relecture du texte Tawbah</h1><p>{len(suspects)} mots douteux, regroupés en {len(ordre)} lectures distinctes ({nb} pages). Pour chaque lecture : le texte lu (cadre orange sur l\'image de la page), '
    f'la raison du doute et un champ de correction. Les groupes les plus fréquents sont en premier : une correction s\'applique à toutes les occurrences de la même lecture douteuse.</p><p>{liens}</p></html>')
print(len(ordre), 'groupes,', nb, 'pages')
