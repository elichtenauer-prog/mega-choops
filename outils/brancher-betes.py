"""Branche jouer/betes-sculptees.js (monstres, compagnons, soldats sculptés) dans jouer/index.html, après heros-monstres.js.
Les fichiers bete-*.js sont chargés par le jeu lui-même, avec le même numéro ?v= que betes-sculptees.js.
Met aussi <meta charset> tout en haut de la page : placée après les scripts, le navigateur pouvait lire la page dans un mauvais alphabet."""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'; s = f.read_text(encoding='utf-8')
if 'betes-sculptees.js' in s: sys.exit('déjà branché')
s, n = re.subn(r'(<script src="heros-monstres\.js\?v=\d+"></script>)', r'\1<script src="betes-sculptees.js?v=1"></script>', s)
if n != 1: sys.exit('balise heros-monstres introuvable')
if '<head><meta charset="utf-8">' not in s:
    s, n = re.subn(r'<meta charset="utf-8"\s*/?>', '', s, count=1, flags=re.I); s, k = re.subn(r'<head>', '<head><meta charset="utf-8">', s, count=1)
    if n != 1 or k != 1: sys.exit('charset introuvable')
f.write_text(s, encoding='utf-8'); print('bêtes sculptées branchées, charset en tête')
