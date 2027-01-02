"""Branche jouer/textes-tel.js : sur téléphone, les petits messages en haut, les importants au milieu puis effacés, les dialogues en bas.
À lancer en dernier (juste avant 'basique' s'il y est), après brancher-mobile. usage : python3 outils/brancher-textes.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'; s = f.read_text(encoding='utf-8')
if 'textes-tel.js' in s: sys.exit('déjà branché')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:70]}')
    s = s.replace(a, b)
une('window.MCMobile&&window.MCMobile(this),', 'window.MCMobile&&window.MCMobile(this),window.MCTextes&&window.MCTextes(this,{I:I,tx:mn,img:lf}),')
# le losange de la mission peut monter plus haut sur téléphone : avant, il restait collé à la tête du joueur
une('F=Math.max(150,Math.min(innerHeight-160,F))', 'F=Math.max(document.documentElement.classList.contains("touch")?66:150,Math.min(innerHeight-160,F))')
# les touches de clavier oubliées par les nouveaux chantiers : liste MCTouchesTel dans textes-tel.js
une('return window.MCTouches?window.MCTouches(a):a;for(const e of O6)', 'return window.MCTouches?window.MCTouches(a):a;for(const e of(window.MCTouchesTel?O6.concat(window.MCTouchesTel):O6))')
i = s.index('<script src="mobile.js?v='); s = s[:i] + '<script src="textes-tel.js?v=1"></script>' + s[i:]
f.write_text(s, encoding='utf-8'); print('branché')
