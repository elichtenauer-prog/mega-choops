"""Branche jouer/duo.js et jouer/duo-missions.js (Mode Duo : jouer à deux avec un code, missions comprises) dans jouer/index.html (jeu compilé). À relancer après chaque compilation du jeu, avant brancher-paul.py.
usage : python3 outils/brancher-duo.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCDuo' in s:   # déjà branché : on ajoute seulement les missions à deux si elles manquent
    if 'duo-missions.js' not in s:
        for a, b in (('tenir:Xp,armes:Ie,blocs:v', 'tenir:Xp,armes:Ie,monstres:Bs,blocs:v'), ('<script src="duo.js?v=', '<script src="duo-missions.js?v=1"></script><script src="duo.js?v=')):
            if s.count(a) != 1: sys.exit('point de branchement introuvable : ' + a)
            s = s.replace(a, b)
        f.write_text(s, encoding='utf-8')
    sys.exit(0)
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:60]}')
    s = s.replace(a, b)
# avant MCFluide : les mouvements de l'ami sont lissés comme le reste
une('window.MCFluide&&window.MCFluide(this,{I:I}),', 'window.MCDuo&&window.MCDuo(this,{Group:Tt,V3:O,Ln:Ln,label:a1,beam:Jy,hero:of,armure:Zi,tenir:Xp,armes:Ie,monstres:Bs,blocs:v,I:I,emit:(a,b)=>W.emit(a,b),on:(a,b)=>W.on(a,b),prenom:()=>In.name}),window.MCFluide&&window.MCFluide(this,{I:I}),')
une('<script src="fluide.js?v=2"></script>', '<script src="duo-missions.js?v=1"></script><script src="duo.js?v=2"></script><script src="fluide.js?v=2"></script>')
f.write_text(s, encoding='utf-8'); print('branché')
