"""Branche jouer/grand-monde.js (monde 2 fois plus grand, routes larges, petites missions) dans jouer/index.html (jeu compilé).
À relancer après chaque nouvelle compilation du jeu, après les autres scripts brancher-*.
usage : python3 outils/brancher-grand-monde.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCGrandMonde' in s: sys.exit('déjà branché')
VERSION = 2
kit = ('{I:I,blocs:v,reglages:Oe,voitures:Bp,Group:Tt,V3:O,Ln:Ln,marker:nA,beam:Jy,fire:pA,label:a1,hero:of,tx:mn,toast:fn,popup:Mu,'
       'emit:(a,b)=>W.emit(a,b),on:(a,b)=>W.on(a,b)}')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:60]}')
    s = s.replace(a, b)
# 1. le terrain en plus, juste après la création du monde d'origine et avant de le dessiner
une('this.meta=u_(this.world),', 'this.meta=u_(this.world),window.MCGrandMonde&&window.MCGrandMonde.terrain(this.world,this.meta,{blocs:v}),')
# 2. le reste (missions, vitesse sur route, mondes lointains cachés) quand le jeu est prêt
une('e.setAnimationLoop(()=>this.frame())', f'window.MCGrandMonde&&window.MCGrandMonde.jeu&&window.MCGrandMonde.jeu(this,{kit}),e.setAnimationLoop(()=>this.frame())')
# 3. les limites : les véhicules font demi-tour plus loin, les voitures des habitants roulent aussi sur les nouvelles routes
une('xo=290,', 'xo=345,')
une('n=We.r-4,', 'n=We.r+120,')
une('<We.r+40)return xn.maitre', '<We.r+150)return xn.maitre')
une('<script src="armes-creatif.js?v=2"></script>', f'<script src="armes-creatif.js?v=2"></script><script src="grand-monde.js?v={VERSION}"></script>')
f.write_text(s, encoding='utf-8'); print('branché')
