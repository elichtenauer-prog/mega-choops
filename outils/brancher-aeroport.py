"""Branche l'aéroport (aeroport-lieu.js, aeroport-avion.js, aeroport.js) dans jouer/index.html. Le terrain passe juste après terres-vivantes.js
(il complète OC.terres avant que le monde se construise), le reste après le commissariat. À lancer après brancher-police.py ; peut être relancé.
usage : python3 outils/brancher-aeroport.py"""
import pathlib, re, sys
VERSION = 53
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'; s = f.read_text(encoding='utf-8')
s = re.sub(r'<script src="aeroport(-lieu|-avion)?\.js\?v=\d+"></script>', '', s)
def apres(nom, *neufs):
    global s
    m = re.findall(rf'<script src="{re.escape(nom)}\?v=\d+"></script>', s)
    if len(m) != 1: sys.exit(f'{nom} introuvable : lancer les autres scripts de branchement avant')
    s = s.replace(m[0], m[0] + ''.join(f'<script src="{n}?v={VERSION}"></script>' for n in neufs))
apres('terres-vivantes.js', 'aeroport-lieu.js'); apres('commissariat.js', 'aeroport-avion.js', 'aeroport.js')
f.write_text(s, encoding='utf-8'); print('branché')
