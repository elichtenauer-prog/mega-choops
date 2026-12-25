"""Branche jouer/armes-reelles.js et jouer/boss-vivants.js dans jouer/index.html (jeu compilé).
À relancer après chaque nouvelle compilation du jeu, après brancher-ocean.py.
usage : python3 outils/brancher-boss-armes.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCForge' in s: sys.exit('déjà branché')
VERSION = 1
kit = ('{I:I,armes:Ie,modele:h6,Group:Tt,V3:O,Mesh:Mt,Geo:Ke,Attr:we,Cyl:Xe,Sphere:rs,Tore:Ys,Lambert:te,Basic:ee,'
       'Couleur:Ct,Mat4:Be,emit:(a,b)=>W.emit(a,b)}')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:70]}')
    s = s.replace(a, b)
# 1. les nouveaux modèles d'armes, avant que le jeu dessine ses icônes
une('function E6(){var t;let a;try{', f'function E6(){{var t;let a;window.MCForge&&window.MCForge.preparer({kit});try{{')
# 2. le jeu, quand tout est prêt
une('window.MCOcean&&window.MCOcean.jeu&&window.MCOcean.jeu(this,',
    f'window.MCForge&&window.MCForge.jeu(this,{kit}),window.MCBoss&&window.MCBoss.jeu(this),window.MCOcean&&window.MCOcean.jeu&&window.MCOcean.jeu(this,')
une('<script src="ocean.js?v=1"></script>', f'<script src="armes-reelles.js?v={VERSION}"></script><script src="boss-vivants.js?v={VERSION}"></script><script src="ocean.js?v=1"></script>')
f.write_text(s, encoding='utf-8'); print('branché')
