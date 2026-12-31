"""Branche jouer/assaut.js (zombies armés, Méga-Pile, plus personne sous le sol) jouer/missions-pile.js et jouer/missions-sens.js dans jouer/index.html.
À relancer après chaque nouvelle compilation du jeu, après brancher-heros.py et brancher-ocean.py, et avant brancher-duo.py si possible.
usage : python3 outils/brancher-assaut.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'assaut.js' in s: sys.exit('déjà branché')
VERSION = 1
s, n = re.subn(r'(<script src="ocean-realisme\.js\?v=\d+"></script>)', rf'\1<script src="assaut.js?v={VERSION}"></script><script src="missions-pile.js?v={VERSION}"></script><script src="missions-sens.js?v={VERSION}"></script>', s)
if n != 1: sys.exit(f'balise ocean-realisme trouvée {n} fois')
# le siège de la base durait plus de 20 minutes (plus de 1000 zombies) : avec la Méga-Pile à protéger, on en garde la moitié
i = s.index('startBaseAttack(){'); j = s.index('spawnBaseEnemy(', i); bloc = s[i:j]
if bloc.count('*2.5)') != 4: sys.exit('nombre de zombies du siège introuvable')
s = s[:i] + bloc.replace('*2.5)', '*1.25)') + s[j:]
f.write_text(s, encoding='utf-8'); print('branché')
