"""Branche jouer/blocs-hd.js (graphismes Blocs HD) dans jouer/index.html (jeu compilé). À relancer après chaque nouvelle compilation du jeu,
après brancher-amis.py, brancher-mobile.py, brancher-armes-creatif.py et brancher-paul.py.
usage : python3 outils/brancher-blocs-hd.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCBlocsHD' in s: sys.exit('déjà branché')
kit = ('{I:I,blocs:v,tuiles:v2,gris:Ty,Tableau:z1,CanvasTexture:Gn,Cible:Qn,Scene:$d,Mesh:Mt,Plane:$s,Shader:Us,Lambert:te,Color:Ct,V3:O,'
       'Mat4:Be,Geo:Ke,F32:we,Attribut:ps,Instances:ri,Group:Tt,Boule:Vo,Sphere:_r}')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:60]}')
    s = s.replace(a, b)
une('e.setAnimationLoop(()=>this.frame())', f'window.MCBlocsHD&&window.MCBlocsHD(this,{kit}),e.setAnimationLoop(()=>this.frame())')
une('<script src="armes-creatif.js?v=1"></script>', '<script src="armes-creatif.js?v=1"></script><script src="blocs-hd.js?v=1"></script>')
f.write_text(s, encoding='utf-8'); print('branché')
