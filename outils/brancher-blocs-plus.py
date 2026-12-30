"""Branche jouer/blocs-plus.js (blocs en plus : verre, néons, code vert...) dans jouer/index.html (jeu compilé).
À relancer après chaque nouvelle compilation du jeu. blocs-hd.js sait déjà lire ces blocs.
usage : python3 outils/brancher-blocs-plus.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCBlocsPlus' in s: sys.exit('déjà branché')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:70]}')
    s = s.replace(a, b)
une('"diamond"],Nr=8,', '"diamond"],mcPlusA=window.MCBlocsPlus&&window.MCBlocsPlus.tuiles(v2,_e),Nr=8,')
une('[v.DIAMOND]:["diamond"]}', '[v.DIAMOND]:["diamond"]},mcPlusB=window.MCBlocsPlus&&window.MCBlocsPlus.blocs(M2,v,da)')
i = s.index('<script src="coffre.js')
s = s[:i] + '<script src="blocs-plus.js?v=1"></script>' + s[i:]
s = s.replace('blocs-hd.js?v=3"', 'blocs-hd.js?v=4"')
f.write_text(s, encoding='utf-8'); print('branché')
