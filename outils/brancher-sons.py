"""Branche jouer/sons.js (bruits et musiques retravaillés) dans jouer/index.html (jeu compilé). À relancer après chaque compilation du jeu.
usage : python3 outils/brancher-sons.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCSons' in s: sys.exit('déjà branché')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:60]}')
    s = s.replace(a, b)
une('new Blob([iS.replace(/^export /gm,"")+aS]', 'new Blob([(window.MCSons?window.MCSons.source:String)(iS.replace(/^export /gm,""))+aS]')
une('function D2(a){', 'function D2(a){if(window.MCSons)return window.MCSons.source(iS.replace(/^export /gm,"")),window.MCSons.rendu(a);')
une('this.audio=new vf,', 'this.audio=window.MCSons?window.MCSons.brancher(new vf,{bruitages:bf,armes:lS,I}):new vf,')
une('<script src="amis.js?v=1"></script>', '<script src="sons.js?v=1"></script><script src="amis.js?v=1"></script>')
f.write_text(s, encoding='utf-8'); print('branché')
