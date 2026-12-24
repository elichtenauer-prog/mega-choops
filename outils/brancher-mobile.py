"""Branche jouer/mobile.js dans jouer/index.html (jeu compilé). À relancer après chaque nouvelle compilation du jeu.
usage : python3 outils/brancher-mobile.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCMobile' in s: sys.exit('déjà branché')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:60]}')
    s = s.replace(a, b)
une('this.exposeTestHooks(),e.setAnimationLoop(', 'this.exposeTestHooks(),window.MCMobile&&window.MCMobile(this),e.setAnimationLoop(')
une('<head><script src="amis.js?v=1"></script>', '<head><script src="amis.js?v=1"></script><script src="mobile.js?v=3"></script>')
# phrase du tutoriel mal traduite sur téléphone (« regarde avec la glisse le doigt ou les ← → »)
une('O6=[[', 'O6=[[/regarde avec la \\{souris\\} ou les \\[←\\]\\[→\\]/g,"glisse le doigt à droite pour regarder"],[')
f.write_text(s, encoding='utf-8'); print('branché')
