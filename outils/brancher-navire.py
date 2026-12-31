"""Branche le grand navire militaire (jouer/navire-*.js) dans jouer/index.html.
À relancer après chaque nouvelle compilation du jeu, après brancher-ocean.py et brancher-blocs-hd.py.
usage : python3 outils/brancher-navire.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'navire-plan.js' in s: sys.exit('déjà branché')
VERSION = 1
tags = ''.join(f'<script src="{n}?v={VERSION}"></script>' for n in ['navire-plan.js', 'navire-modele.js', 'navire.js', 'navire-missions.js'])
s, n = re.subn(r'(<script src="ocean-realisme\.js\?v=\d+"></script>)', lambda m: m[1] + tags, s)
if n != 1: sys.exit('balise ocean-realisme introuvable')
# les fichiers du jeu modifiés pour le navire : nouvelle version, sinon les navigateurs gardent l'ancienne
for nom, v in (('ocean-bateaux.js', 3), ('ocean-histoire.js', 2), ('ocean-cite.js', 3)):
    s, n = re.subn(re.escape(nom) + r'\?v=\d+', f'{nom}?v={v}', s)
    if n != 1: sys.exit(f'balise {nom} introuvable')
f.write_text(s, encoding='utf-8'); print('branché : 4 fichiers')
