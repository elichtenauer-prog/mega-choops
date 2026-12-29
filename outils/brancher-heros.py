"""Branche jouer/heros-vivants.js, heros-corps.js et heros-mouvements.js (corps et mouvements des personnages) dans jouer/index.html.
À relancer après chaque nouvelle compilation du jeu, en dernier (après brancher-blocs-hd.py et brancher-boss-armes.py).
usage : python3 outils/brancher-heros.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCHeros' in s: sys.exit('déjà branché')
VERSION = 1
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:70]}')
    s = s.replace(a, b)
m = re.search(r'super\(null,o,r,l,h,c,n,i,f,u\),this\.isDataTexture=!0', s)
if not m: sys.exit('classe DataTexture introuvable')
nom = re.findall(r'class (\w+) extends \w+\{constructor\(', s[:m.start()])[-1]
kit = f'{{I:I,armes:Ie,sieges:K_,Group:Tt,V3:O,Mesh:Mt,Geo:Ke,Attr:ps,Lambert:te,Couleur:Ct,Mat4:Be,Sph:_r,Data:{nom},hero:of}}'
# 1. les boîtes de chaque personnage restent connues : on en refait un vrai corps
n = len(re.findall(r'function Ds\(a\)\{', s))
if n != 1: sys.exit('fabrique de blocs introuvable')
une('function Ds(a){', 'function Ds(a){const g=Ds0(a);g.userData.mcB=a;return g}function Ds0(a){')
# 2. les portraits du choix du héros
une('f.userData.armL.rotation.z=.12,f.userData.armR.rotation.z=-.12,o.add(f),', f'f.userData.armL.rotation.z=.12,f.userData.armR.rotation.z=-.12,window.MCHeros&&(window.MCHeros._.kit({kit}),window.MCHeros.pose(f)),o.add(f),')
# 3. le jeu, quand tout est prêt
une('window.MCBoss&&window.MCBoss.jeu(this),', f'window.MCBoss&&window.MCBoss.jeu(this),window.MCHeros&&window.MCHeros.jeu(this,{kit}),')
s, n = re.subn(r'(<script src="blocs-hd\.js\?v=\d+"></script>)', rf'\1<script src="heros-vivants.js?v={VERSION}"></script><script src="heros-corps.js?v={VERSION}"></script><script src="heros-mouvements.js?v={VERSION}"></script><script src="heros-monstres.js?v={VERSION}"></script>', s)
if n != 1: sys.exit('balise blocs-hd introuvable')
f.write_text(s, encoding='utf-8'); print('branché, DataTexture =', nom)
