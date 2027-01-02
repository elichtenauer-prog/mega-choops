"""Ajoute le monde sous-marin (abysses, petits monstres, Titanic, Atlantide) à un jouer/index.html où l'océan est déjà branché.
Après une nouvelle compilation, outils/brancher-ocean.py suffit : il connaît déjà ces fichiers.
usage : python3 outils/brancher-abysses.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'ocean-abysses.js' in s: sys.exit(0)
FICHIERS = ['ocean-abysses.js', 'ocean-betes.js', 'ocean-titanic.js', 'ocean-atlantide.js', 'ocean-envol.js']
s, n = re.subn(r'(<script src="ocean\.js\?v=\d+"></script>)', lambda m: m[1] + ''.join(f'<script src="{x}?v=1"></script>' for x in FICHIERS), s)
if n != 1: sys.exit('ocean.js introuvable')
f.write_text(s, encoding='utf-8'); print('branché')
