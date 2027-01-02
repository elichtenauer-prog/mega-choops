"""Branche les profondeurs (jouer/sous-sol.js) dans jouer/index.html : le monde du jeu sait lire, poser et dessiner sous y = 0, et on ne « tombe dans le vide » que sous le socle.
À relancer après chaque nouvelle compilation du jeu, après brancher-blocs-plus.py, brancher-ocean.py et brancher-corrections.py.
usage : python3 outils/brancher-sous-sol.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'sous-sol.js' in s: sys.exit('déjà branché')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:80]}')
    s = s.replace(a, b)
# le monde : lire, écrire, trouver un morceau, poser un bloc
une('chunk(t,e,s,n){const i=V2(t,e,s);', 'chunk(t,e,s,n){if(e<0)return this.sousMorceau?this.sousMorceau(t,e,s):void 0;const i=V2(t,e,s);')
une('get(t,e,s){if(e<0||e>255)return 0;', 'get(t,e,s){if(e<0||e>255)return e<0&&this.sous?this.sous(t,e,s):0;')
une('setRaw(t,e,s,n){if(e<0||e>255)return;', 'setRaw(t,e,s,n){if(e<0||e>255){e<0&&this.sousPoser&&this.sousPoser(t,e,s,n);return}')
une('placeBlock(t,e,s,n){return e<0||', 'placeBlock(t,e,s,n){return e<(this.sous?-63:0)||')
# tomber dans le vide : seulement là où il n'y a pas de profondeurs
une(',Yi=-6,', ',Yi=-6,mcVide=p=>p.y<Yi&&(!window.MCSousSol||p.y<window.MCSousSol.fond(p)),')
s, n = re.subn(r'\b(this|o|t)\.pos\.y<Yi\b', r'mcVide(\1.pos)', s)
if n != 10: sys.exit(f'{n} chutes dans le vide trouvées, 10 attendues')
une('||this.pos.y<-10||', '||mcVide(this.pos)||')
s, n = re.subn(r'(<script src="nager\.js\?v=\d+"></script>)', r'\1<script src="sous-sol.js?v=1"></script>', s)
if n != 1: sys.exit('balise nager introuvable : lancer brancher-corrections.py avant')
f.write_text(s, encoding='utf-8'); print('branché : sous-sol.js')
