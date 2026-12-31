"""Branche les époques du passé (jouer/epoques.js : le socle, puis un fichier par époque et la voiture) dans jouer/index.html.
À relancer après chaque nouvelle compilation du jeu, après brancher-mondes.py.
usage : python3 outils/brancher-epoques.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
VERSION = 1
FICHIERS = ['epoques.js', 'epoque-chevaliers.js', 'epoque-romains.js', 'epoque-dinos.js', 'epoque-voiture.js']
s = re.sub(r'<script src="epoques?(-[a-z]+)?\.js\?v=\d+"></script>', '', s)
m = list(re.finditer(r'<script src="(?:mondes|monde-[\w-]+)\.js\?v=\d+"></script>', s))
if not m: sys.exit("mondes.js n'est pas branché : lancer d'abord brancher-mondes.py")
i = m[-1].end()
s = s[:i] + ''.join(f'<script src="{n}?v={VERSION}"></script>' for n in FICHIERS) + s[i:]
s = re.sub(r'duo\.js\?v=2"', 'duo.js?v=3"', s)   # duo.js partage aussi l'histoire des époques
f.write_text(s, encoding='utf-8'); print('branché')
