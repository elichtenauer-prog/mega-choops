"""Branche les Terres Vivantes (terres-*.js) dans jouer/index.html, juste après ocean.js. À lancer après brancher-ocean.py ;
peut être relancé : il remplace alors ses propres lignes. Augmenter VERSION à chaque changement d'un fichier terres-*.js.
usage : python3 outils/brancher-terres.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
VERSION = 2
FICHIERS = ['terres-vivantes.js', 'terres-lieux.js', 'terres-vie.js', 'terres-desert.js']
s = re.sub(r'<script src="terres-[a-z]+\.js\?v=\d+"></script>', '', s)
m = re.findall(r'<script src="ocean-histoire\.js\?v=\d+"></script>', s)
if len(m) != 1: sys.exit('ocean-histoire.js introuvable : lancer brancher-ocean.py avant')
s = s.replace(m[0], ''.join(f'<script src="{n}?v={VERSION}"></script>' for n in FICHIERS if (f.parent / n).exists()) + m[0])
# les fichiers de l'océan modifiés pour les Terres Vivantes : nouvelle version
for n, v in (('ocean.js', 4), ('ocean-eau.js', 4), ('ocean-ville.js', 4), ('ocean-histoire.js', 4)): s = re.sub(rf'src="{re.escape(n)}\?v=\d+"', f'src="{n}?v={v}"', s)
v = re.findall(r'<script src="ocean-ville\.js\?v=\d+"></script>', s)[0]; s = s.replace(v, v + f'<script src="terres-ville.js?v={VERSION}"></script>')
f.write_text(s, encoding='utf-8'); print('branché')
