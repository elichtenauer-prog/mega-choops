"""Branche jouer/boutique.js dans jouer/index.html (jeu compilé) : argent du jeu, boutique, garage, Armure Dorée.
À relancer après chaque nouvelle compilation du jeu, après brancher-amis.py (il s'accroche à côté du Camp des Amis).
usage : python3 outils/brancher-boutique.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCBoutique' in s: sys.exit('déjà branché')
kit = ('{Group:Tt,V3:O,Mesh:Mt,Cyl:Xe,Tore:Ys,Geo:Mn,Couleur:Ct,Z:Z,ut:ut,vn:vn,Zi:Zi,hero:of,buggy:b6,Px:Px,Bp:Bp,Oe:Oe,I:I,blocs:v,'
       'label:a1,toast:fn,popup:Mu,Rendu:Ip,Scene:$d,Hemi:Sp,Soleil:Ep,Cam:Vn,SRGB:Ss,on:(a,b)=>W.on(a,b),emit:(a,b)=>W.emit(a,b)}')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:60]}')
    s = s.replace(a, b)
une('this.amis=window.MCAmis?', f'this.boutique=window.MCBoutique?new window.MCBoutique(this,{kit}):null,this.amis=window.MCAmis?')
une('this.amis&&this.amis.update(t),', 'this.amis&&this.amis.update(t),this.boutique&&this.boutique.update(t),')
une('"furniture","amis"', '"furniture","amis","boutique"')
une('<script src="amis.js?v=1"></script>', '<script src="amis.js?v=1"></script><script src="boutique.js?v=1"></script>')
# aide du menu, si la ligne du Creative Mode est là (posée par brancher-armes-creatif.py)
aide = '<kbd>N</kbd> <b>Creative Mode</b> : voler et construire</div>'
if s.count(aide) == 1:
    s = s.replace(aide, aide[:-6] + '<br><kbd>T</kbd> <b>ma tenue</b> et mes pièces · <kbd>K</kbd> appeler ma voiture de sport</div>')
f.write_text(s, encoding='utf-8'); print('branché')
