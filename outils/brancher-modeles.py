"""Branche jouer/modeles-hd.js (bateaux, voitures, poissons et requins détaillés) dans jouer/index.html (jeu compilé).
À relancer après chaque nouvelle compilation du jeu, juste après brancher-ocean.py.
usage : python3 outils/brancher-modeles.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'modeles-hd.js' in s: sys.exit('déjà branché')
VERSION = 1
# fichiers changés par ce chantier : leur numéro monte pour que les navigateurs reprennent la nouvelle version
CHANGES = {'ocean-bateaux.js': 2, 'ocean-fonds.js': 2, 'ocean-realisme.js': 2}
def une(motif, par):
    global s
    s, n = re.subn(motif, par, s)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {motif}')
# juste après le coeur de l'océan : ocean-bateaux et ocean-fonds s'en servent
une(r'(<script src="ocean\.js\?v=\d+"></script>)', rf'\1<script src="modeles-hd.js?v={VERSION}"></script>')
for nom, v in CHANGES.items(): une(rf'{re.escape(nom)}\?v=\d+', f'{nom}?v={v}')
s = s.replace('blocs-hd.js?v=1"', 'blocs-hd.js?v=2"')  # petits blocs (réglage MINI, éteint par défaut)
f.write_text(s, encoding='utf-8'); print('branché : modeles-hd.js')
