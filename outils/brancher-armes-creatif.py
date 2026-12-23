"""Branche jouer/armes-creatif.js dans jouer/index.html (jeu compilé). À relancer après chaque nouvelle compilation du jeu,
en dernier : brancher-amis.py, brancher-mobile.py, puis celui-ci.
usage : python3 outils/brancher-armes-creatif.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCPlus' in s: sys.exit('déjà branché')
kit = '{armes:Ie,blocs:v,I:I,reglages:Oe,physique:on,icone:S2,meubles:pi,emit:(a,b)=>W.emit(a,b)}'
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:60]}')
    s = s.replace(a, b)
une('this.exposeTestHooks(),window.MCMobile', f'this.exposeTestHooks(),window.MCPlus&&window.MCPlus(this,{kit}),window.MCMobile')
une('<script src="mobile.js?v=2"></script>', '<script src="mobile.js?v=2"></script><script src="armes-creatif.js?v=1"></script>')
# aide du menu
une('<kbd>1</kbd>…<kbd>9</kbd> ou molette : changer<br>', '<kbd>1</kbd>…<kbd>9</kbd> ou molette : changer · <kbd>R</kbd> recharger<br>')
une('<kbd>B</kbd> changer · <kbd>C</kbd> tous les blocs</div>', '<kbd>B</kbd> changer · <kbd>C</kbd> tous les blocs<br><kbd>N</kbd> <b>Creative Mode</b> : voler et construire</div>')
une('<b>🧱</b> en haut : to', '<b>✨ Creative Mode</b> : voler. <b>🧱</b> en haut : to')
f.write_text(s, encoding='utf-8'); print('branché')
