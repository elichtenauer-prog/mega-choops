"""Branche le skatepark (skate-parc.js, skate-engins.js, skatepark.js) dans jouer/index.html, juste après surf.js. À lancer après brancher-surf.py.
Touche aussi : heros-mouvements.js (S.surf.membres : mains et pieds posés sur l'engin), duo.js (la figure de l'ami), ocean.js (terre.plate).
usage : python3 outils/brancher-skate.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'src="skatepark.js' in s: sys.exit('déjà branché')
s, n = re.subn(r'(<script src="surf\.js\?v=\d+"></script>)', r'\1<script src="skate-parc.js?v=1"></script><script src="skate-engins.js?v=1"></script><script src="skatepark.js?v=1"></script>', s)
if n != 1: sys.exit('balise surf introuvable : lancer brancher-surf.py avant')
f.write_text(s, encoding='utf-8'); print('branché : skatepark')
