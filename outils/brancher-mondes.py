"""Branche jouer/mondes.js (chargeur de mondes : un monde = un chargement) dans jouer/index.html (jeu compilé).
À relancer après chaque nouvelle compilation du jeu, en dernier (après brancher-ocean.py, brancher-duo.py et brancher-heros.py).
Les mondes eux-mêmes sont dans d'autres fichiers : les ajouter à MONDES, dans l'ordre voulu.
usage : python3 outils/brancher-mondes.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
VERSION = 1
MONDES = ['monde-espace.js', 'monde-lune.js', 'monde-outils.js', 'monde-futur.js', 'monde-futur-missions.js', 'monde-simulation.js', 'monde-simulation-missions.js', 'monde-futur-porte.js', 'monde-metro.js', 'monde-metro-missions.js', 'monde-metro-porte.js']
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:70]}')
    s = s.replace(a, b)
if 'MCMondes' not in s:
    # 1. juste avant le terrain : la liste de ce qui sert à tous les mondes
    une('window.MCGrandMonde&&window.MCGrandMonde.terrain(this.world,this.meta,{blocs:v}),', 'window.MCMondes&&window.MCMondes.avant(this.world),window.MCGrandMonde&&window.MCGrandMonde.terrain(this.world,this.meta,{blocs:v}),')
    # 2. le pas du jeu, avant le mode Duo
    une('this.exposeTestHooks(),window.MCPlus&&', 'this.exposeTestHooks(),window.MCMondes&&window.MCMondes.pas(this),window.MCPlus&&')
    # 3. quand tout est prêt
    une('e.setAnimationLoop(()=>this.frame())', 'window.MCMondes&&window.MCMondes.jeu(this,{I:I}),e.setAnimationLoop(()=>this.frame())')
# les fichiers (relançable : ajoute seulement ce qui manque)
for n in ['mondes.js'] + MONDES:
    if f'src="{n}?v=' in s: continue
    m = list(re.finditer(r'<script src="(?:ocean-realisme|espace-base|mondes|monde-[\w-]+)\.js\?v=\d+"></script>', s))
    if not m: sys.exit('balise ocean-realisme introuvable')
    i = m[-1].end(); s = s[:i] + f'<script src="{n}?v={VERSION}"></script>' + s[i:]; print('ajouté :', n)
# ocean-realisme.js (ses effets restent visibles dans tous les mondes) et duo.js (blocs rangés par monde) ont changé
s = s.replace('ocean-realisme.js?v=2"', 'ocean-realisme.js?v=3"').replace('duo.js?v=1"', 'duo.js?v=2"')
f.write_text(s, encoding='utf-8'); print('branché')
