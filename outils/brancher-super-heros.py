"""Branche le quartier des Hautes-Tours (ville-tours.js) et Courant d'Air, le héros des toits (super-heros.js), dans jouer/index.html,
juste après commissariat.js. À lancer après brancher-police.py ; peut être relancé.
usage : python3 outils/brancher-super-heros.py"""
import pathlib, re, sys
VERSION = 54
J = pathlib.Path(__file__).resolve().parent.parent / 'jouer'; f = J / 'index.html'; s = f.read_text(encoding='utf-8')
s = re.sub(r'<script src="(?:ville-tours|super-heros)\.js\?v=\d+"></script>', '', s)
m = re.findall(r'<script src="commissariat\.js\?v=\d+"></script>', s)
if len(m) != 1: sys.exit('commissariat.js introuvable : lancer brancher-police.py avant')
s = s.replace(m[0], m[0] + ''.join(f'<script src="{n}.js?v={VERSION}"></script>' for n in ('ville-tours', 'super-heros') if (J / f'{n}.js').exists()))
f.write_text(s, encoding='utf-8'); print('branché')
