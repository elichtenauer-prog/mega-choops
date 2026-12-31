"""Branche le commissariat (commissariat.js) dans jouer/index.html, juste après terres-ville.js. À lancer après brancher-terres.py ;
peut être relancé. Augmenter VERSION à chaque changement de commissariat.js ou de ocean-ville.js.
usage : python3 outils/brancher-police.py"""
import pathlib, re, sys
VERSION = 21
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'; s = f.read_text(encoding='utf-8')
s = re.sub(r'<script src="commissariat\.js\?v=\d+"></script>', '', s)
m = re.findall(r'<script src="terres-ville\.js\?v=\d+"></script>', s)
if len(m) != 1: sys.exit('terres-ville.js introuvable : lancer brancher-terres.py avant')
s = s.replace(m[0], m[0] + f'<script src="commissariat.js?v={VERSION}"></script>')
s = re.sub(r'src="ocean-ville\.js\?v=\d+"', f'src="ocean-ville.js?v={VERSION}"', s)
f.write_text(s, encoding='utf-8'); print('branché')
