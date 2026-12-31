"""Branche la Côte des Vagues (jouer/surf.js) dans jouer/index.html, après ocean-sillage.js.
À relancer après chaque nouvelle compilation du jeu, après brancher-cotes.py et brancher-heros.py (heros-mouvements.js a changé : l'attitude du surfeur).
usage : python3 outils/brancher-surf.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'src="surf.js' in s: sys.exit('déjà branché')
s, n = re.subn(r'(<script src="ocean-sillage\.js\?v=\d+"></script>)', r'\1<script src="surf.js?v=1"></script>', s)
if n != 1: sys.exit('balise ocean-sillage introuvable : lancer brancher-cotes.py avant')
f.write_text(s, encoding='utf-8'); print('branché : surf.js')
