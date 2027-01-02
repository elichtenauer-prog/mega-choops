"""Branche les graffitis (graffiti-dessins.js, graffiti-atelier.js, graffiti.js) dans jouer/index.html, juste après commissariat.js.
À lancer après brancher-police.py et brancher-mondes.py ; peut être relancé. usage : python3 outils/brancher-graffiti.py"""
import pathlib, re, sys
VERSION = 52
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'; s = f.read_text(encoding='utf-8')
s = re.sub(r'<script src="graffiti(?:-dessins|-atelier)?\.js\?v=\d+"></script>', '', s)
m = re.findall(r'<script src="commissariat\.js\?v=\d+"></script>', s)
if len(m) != 1: sys.exit('commissariat.js introuvable : lancer brancher-police.py avant')
s = s.replace(m[0], m[0] + ''.join(f'<script src="{n}.js?v={VERSION}"></script>' for n in ('graffiti-dessins', 'graffiti-atelier', 'graffiti')))
f.write_text(s, encoding='utf-8'); print('branché')
