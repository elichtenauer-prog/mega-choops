"""Branche jouer/prison.js (grilles de prison, prisonniers, menu « Tout poser ») dans jouer/index.html. À lancer après brancher-assaut.py.
usage : python3 outils/brancher-prison.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'; s = f.read_text(encoding='utf-8')
if 'prison.js' in s: sys.exit('déjà branché')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:70]}')
    s = s.replace(a, b)
une('Bz=Object.keys(pi)', 'mcPrisonA=window.MCPrison&&window.MCPrison.meubles(pi),Bz=Object.keys(pi)')
une('function Fz(a){', 'function Fz(a){if(window.MCPrison){const q=window.MCPrison.modele(a,{Group:Tt,Mesh:Mt,Geo:Ke,Attr:we,Box:de,Cyl:Xe,Lambert:te,Couleur:Ct});if(q)return q}')
m = re.findall(r'<script src="assaut\.js\?v=\d+"></script>', s)
if len(m) != 1: sys.exit('assaut.js introuvable : lancer brancher-assaut.py avant')
s = s.replace(m[0], m[0] + '<script src="prison.js?v=1"></script>')
f.write_text(s, encoding='utf-8'); print('branché')
