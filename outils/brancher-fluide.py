"""Branche jouer/fluide.js (mouvements réguliers) et jouer/confort.js (touches, repère, écrans) dans jouer/index.html.
À relancer après chaque compilation du jeu, après brancher-armes-creatif.py et brancher-mobile.py.
usage : python3 outils/brancher-fluide.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCFluide' in s: sys.exit('déjà branché')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:60]}')
    s = s.replace(a, b)
une('window.MCMobile&&window.MCMobile(this),', 'window.MCMobile&&window.MCMobile(this),window.MCConfort&&window.MCConfort(this,{I:I,reglages:Oe}),window.MCFluide&&window.MCFluide(this,{I:I}),')
une('if(!Hn||typeof a!="string"||!a)return a;', 'if(typeof a!="string"||!a)return a;if(!Hn)return window.MCTouches?window.MCTouches(a):a;')
une('<script src="mobile.js?v=3"></script>', '<script src="mobile.js?v=3"></script><script src="confort.js?v=1"></script><script src="fluide.js?v=1"></script>')
# entrer en buggy dans la base militaire faisait une erreur (vitesse en lecture seule) : le message ne s'affichait jamais
une('"speed"in n&&typeof n.speed=="number"&&(n.speed=0)', 'Object.prototype.hasOwnProperty.call(n,"speed")&&(n.speed=0)')
f.write_text(s, encoding='utf-8'); print('branché')
