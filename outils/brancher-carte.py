"""Branche la carte : jouer/carte.js (carte, mini-carte, guide) et jouer/carte-quetes.js (catalogue des lieux et des quêtes), après portes.js.
À lancer après brancher-corrections.py. usage : python3 outils/brancher-carte.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'src="carte.js' in s: sys.exit('déjà branché')
s, n = re.subn(r'(<script src="portes\.js\?v=\d+"></script>)', r'\1<script src="carte-quetes.js?v=1"></script><script src="carte.js?v=1"></script>', s)
if n != 1: sys.exit('balise portes introuvable : lancer brancher-corrections.py avant')
f.write_text(s, encoding='utf-8'); print('branché : carte.js, carte-quetes.js')
