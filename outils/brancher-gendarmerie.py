"""Branche la Gendarmerie Rodéo et les Gros Nounours (jouer/gendarmerie.js) dans jouer/index.html, après commissariat.js.
À lancer après brancher-police.py ; peut être relancé.
usage : python3 outils/brancher-gendarmerie.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'; s = f.read_text(encoding='utf-8')
s = re.sub(r'<script src="gendarmerie\.js\?v=\d+"></script>', '', s)
m = re.findall(r'<script src="commissariat\.js\?v=\d+"></script>', s)
if len(m) != 1: sys.exit('commissariat.js introuvable : lancer brancher-police.py avant')
f.write_text(s.replace(m[0], m[0] + '<script src="gendarmerie.js?v=50"></script>'), encoding='utf-8'); print('branché')
