"""Branche jouer/graphismes-aventure.js (style Aventure) dans jouer/index.html. À lancer en dernier.
usage : python3 outils/brancher-aventure.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'graphismes-aventure.js' in s: sys.exit('déjà branché')
m = re.search(r'window\.MCBlocsHD&&window\.MCBlocsHD\(this,(\{I:I,blocs:v,tuiles:v2,[^}]*\})\),', s)
if not m: sys.exit('point de branchement MCBlocsHD introuvable')
s = s.replace(m[0], m[0] + f'window.MCAventure&&window.MCAventure.jeu&&window.MCAventure.jeu(this,{m[1]}),', 1)
b = re.search(r'<script src="blocs-hd\.js\?v=\d+"></script>', s)
if not b: sys.exit('blocs-hd.js introuvable')
s = s.replace(b[0], '<script src="graphismes-aventure.js?v=16"></script>' + b[0], 1)
f.write_text(s, encoding='utf-8'); print('branché')
