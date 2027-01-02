"""Branche les motos à deux places (jouer/motos.js) dans jouer/index.html, après ocean-sillage.js.
À relancer après chaque nouvelle compilation du jeu, après brancher-cotes.py (heros-mouvements.js a changé aussi : la pose à moto).
usage : python3 outils/brancher-motos.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'src="motos.js' in s: sys.exit('déjà branché')
s, n = re.subn(r'(<script src="ocean-sillage\.js\?v=\d+"></script>)', r'\1<script src="motos.js?v=1"></script>', s)
if n != 1: sys.exit('balise ocean-sillage introuvable : lancer brancher-cotes.py avant')
f.write_text(s, encoding='utf-8'); print('branché : motos.js')
