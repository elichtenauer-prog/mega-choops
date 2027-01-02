"""Branche la flotte militaire, les bases et les barrages (jouer/flotte-*.js) dans jouer/index.html.
Après brancher-terres.py et brancher-navire.py : il faut MCTerres (tampons) et les voyages de ocean-histoire.js.
usage : python3 outils/brancher-flotte.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'flotte-modeles.js' in s: sys.exit('déjà branché')
tags = ''.join(f'<script src="{n}?v=1"></script>' for n in ['flotte-modeles.js', 'flotte.js', 'flotte-mission.js'])
# après le dernier fichier des Terres Vivantes et du navire
avant = max(s.rfind(f'src="{n}?v=') for n in ('navire-missions.js', 'terres-vie.js', 'terres-ville.js', 'ocean-histoire.js'))
if avant < 0: sys.exit('balises introuvables')
i = s.index('</script>', avant) + 9
f.write_text(s[:i] + tags + s[i:], encoding='utf-8'); print('branché : 3 fichiers')
