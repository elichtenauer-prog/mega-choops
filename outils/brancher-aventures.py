"""Branche jouer/aventures.js (Porte aux 5 Serrures, nouveaux personnages, pièces cachées, Salle aux Mille Pièces)
dans jouer/index.html (jeu compilé). À relancer après chaque compilation du jeu, après brancher-amis.py.
usage : python3 outils/brancher-aventures.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCAventures' in s: sys.exit('déjà branché')
kit = ('{Group:Tt,V3:O,Ln:Ln,marker:nA,beam:Jy,fire:pA,label:a1,hero:of,tx:mn,toast:fn,popup:Mu,emit:(a,b)=>W.emit(a,b),on:(a,b)=>W.on(a,b),I:I,blocs:v}')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:60]}')
    s = s.replace(a, b)
une('this.saver=new G6(this),', f'this.aventures=window.MCAventures?new window.MCAventures(this,{kit}):null,this.saver=new G6(this),')
une('this.amis&&this.amis.update(t),', 'this.amis&&this.amis.update(t),this.aventures&&this.aventures.update(t),')
une('"furniture","amis"', '"furniture","amis","aventures"')
une('<script src="amis.js?v=1"></script>', '<script src="amis.js?v=1"></script><script src="aventures.js?v=1"></script>')
f.write_text(s, encoding='utf-8'); print('branché')
