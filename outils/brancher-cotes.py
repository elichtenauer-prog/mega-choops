"""Branche jouer/engins-hd.js (tank et hélico réalistes) et jouer/ocean-sillage.js (traînée des bateaux, vagues sur le sable, embruns) dans jouer/index.html.
À relancer après chaque nouvelle compilation du jeu, après brancher-ocean.py et brancher-modeles.py.
usage : python3 outils/brancher-cotes.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'engins-hd.js' in s: sys.exit('déjà branché')
VERSION = 1
# fichiers changés par ce chantier : leur numéro monte pour que les navigateurs reprennent la nouvelle version
CHANGES = {'ocean.js': 2, 'modeles-hd.js': 2, 'ocean-bateaux.js': 3, 'ocean-ville.js': 2, 'ocean-eau.js': 2, 'ocean-realisme.js': 3}
def une(motif, par):
    global s
    s, n = re.subn(motif, par, s)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {motif}')
une(r'(<script src="modeles-hd\.js\?v=\d+"></script>)', rf'\1<script src="engins-hd.js?v={VERSION}"></script>')
une(r'(<script src="ocean-eau\.js\?v=\d+"></script>)', rf'\1<script src="ocean-sillage.js?v={VERSION}"></script>')
for nom, v in CHANGES.items(): une(rf'{re.escape(nom)}\?v=\d+', f'{nom}?v={v}')
f.write_text(s, encoding='utf-8'); print('branché : engins-hd.js, ocean-sillage.js')
