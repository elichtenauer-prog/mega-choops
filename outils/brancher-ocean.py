"""Branche jouer/ocean.js et ses fichiers ocean-*.js (Grand Océan, Grand Désert) dans jouer/index.html (jeu compilé).
À relancer après chaque nouvelle compilation du jeu, en dernier, après brancher-grand-monde.py.
usage : python3 outils/brancher-ocean.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCOcean' in s: sys.exit('déjà branché')
VERSION = 1
FICHIERS = ['ocean.js', 'ocean-abysses.js', 'ocean-betes.js', 'ocean-titanic.js', 'ocean-atlantide.js', 'ocean-envol.js', 'ocean-histoire.js', 'ocean-desert.js', 'ocean-bateaux.js', 'ocean-fonds.js', 'ocean-cite.js', 'ocean-fosse.js', 'ocean-ville.js', 'ocean-cotes.js', 'ocean-eau.js', 'ocean-meteo.js', 'ocean-realisme.js']
kit = ('{I:I,blocs:v,reglages:Oe,physique:on,voitures:Bp,armes:Ie,monstres:Bs,sieges:K_,boutons:U6,'
       'Group:Tt,V3:O,Mesh:Mt,Geo:Ke,Attr:we,Box:de,Cyl:Xe,Cone:pn,Sphere:rs,Tore:Ys,Plan:$s,Lambert:te,Basic:ee,Phong:yg,Couleur:Ct,CanvasTex:Gn,'
       'Spot:fv,Point:Ti,Instances:ri,Mat4:Be,Sprite:T0,SpriteMat:zr,Avion:Tz,Jet:Cz,Heli:Lz,sousMarin:gE,'
       'Ln:Ln,marker:nA,beam:Jy,fire:pA,label:a1,hero:of,tx:mn,toast:fn,popup:Mu,emit:(a,b)=>W.emit(a,b),on:(a,b)=>W.on(a,b)}')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:70]}')
    s = s.replace(a, b)
# 1. le terrain : juste après celui du Grand Monde
une('window.MCGrandMonde&&window.MCGrandMonde.terrain(this.world,this.meta,{blocs:v}),',
    'window.MCGrandMonde&&window.MCGrandMonde.terrain(this.world,this.meta,{blocs:v}),window.MCOcean&&window.MCOcean.terrain(this.world,this.meta,{blocs:v}),')
# 2. le jeu, quand tout est prêt
une('e.setAnimationLoop(()=>this.frame())', f'window.MCOcean&&window.MCOcean.jeu&&window.MCOcean.jeu(this,{kit}),e.setAnimationLoop(()=>this.frame())')
# 3. la limite du monde : c'est ocean.js qui la tient maintenant (mer comprise)
une('xo=345,', 'xo=99999,')
tags = ''.join(f'<script src="{n}?v={VERSION}"></script>' for n in FICHIERS if (f.parent / n).exists())
une('<script src="grand-monde.js?v=1"></script>', '<script src="grand-monde.js?v=2"></script>' + tags)
f.write_text(s, encoding='utf-8'); print('branché :', tags.count('<script'), 'fichiers')
