"""Branche jouer/cine.js (outil de cinématiques) et cine-scenes.js (les scènes du jeu) dans jouer/index.html.
À relancer après chaque nouvelle compilation du jeu, en tout dernier (après brancher-heros.py).
usage : python3 outils/brancher-cine.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCCine' in s: sys.exit('déjà branché')
VERSION = 1
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:70]}')
    s = s.replace(a, b)
kit = '{I:I,armes:Ie,blocs:v,boss:pa,Group:Tt,V3:O,Mesh:Mt,Geo:Ke,Attr:we,Plan:$s,Cyl:Xe,Sphere:rs,Shader:Us,Basic:ee,Lambert:te,Couleur:Ct,icone:lf,texte:mn,emit:(a,b)=>W.emit(a,b),on:(a,b)=>W.on(a,b)}'
une('e.setAnimationLoop(()=>this.frame())', f'window.MCCine&&window.MCCine.brancher(this,{kit}),e.setAnimationLoop(()=>this.frame())')
s, n = re.subn(r'(<script src="heros-monstres\.js\?v=\d+"></script>)', rf'\1<script src="cine.js?v={VERSION}"></script><script src="cine-scenes.js?v={VERSION}"></script>', s)
if n != 1: sys.exit('balise heros-monstres introuvable')
s, n = re.subn(r'heros-mouvements\.js\?v=1"', 'heros-mouvements.js?v=2"', s)
f.write_text(s, encoding='utf-8'); print('branché')
