"""Branche jouer/espace-*.js (Cap Choops, la fusée, les soucoupes, la Lune) dans jouer/index.html.
À relancer après chaque nouvelle compilation du jeu, après brancher-ocean.py.
usage : python3 outils/brancher-espace.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'espace-base.js' in s: sys.exit('déjà branché')
VERSION = 1
FICHIERS = [n for n in ['espace-base.js', 'espace-lune.js'] if (f.parent / n).exists()]
tags = ''.join(f'<script src="{n}?v={VERSION}"></script>' for n in FICHIERS)
s, n = re.subn(r'(<script src="ocean-realisme\.js\?v=\d+"></script>)', lambda m: m.group(1) + tags, s)
if n != 1: sys.exit(f'balise ocean-realisme trouvée {n} fois')
f.write_text(s, encoding='utf-8'); print('branché :', ', '.join(FICHIERS))
