"""Branche les graphismes « Blocs basiques » (jouer/basique.js), pour les vieux ordinateurs. basique.js passe avant tous les autres scripts.
usage : python3 outils/brancher-basique.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'basique.js' in s: sys.exit('déjà branché')
def r(a, b):
    global s
    if s.count(a) != 1: sys.exit(f'texte trouvé {s.count(a)} fois : {a}')
    s = s.replace(a, b)
r('<script src="blocs-plus.js', '<script src="basique.js?v=1"></script><script src="blocs-plus.js')
r('this.low=/[?&]low=1/.test(location.search)', 'this.low=/[?&]low=1/.test(location.search)||!!window.MCBasique')
r('antialias:!!this.low,powerPreference', 'antialias:!!this.low&&!window.MCBasique,powerPreference')
r('this.low?this.renderer.render(this.scene,this.camera)', 'this.low&&!window.MCBasique?this.renderer.render(this.scene,this.camera)')
r('window.MCMobile&&window.MCMobile(this)', 'window.MCMobile&&window.MCMobile(this),window.MCGraphismes&&window.MCGraphismes.jeu(this,{I:I})')
f.write_text(s, encoding='utf-8'); print('branché')
