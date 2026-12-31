"""Branche jouer/places.js (plusieurs parties côte à côte) dans jouer/index.html, juste après coffre.js. À relancer après chaque compilation, après brancher-coffre.py et brancher-paul.py.
usage : python3 outils/brancher-places.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'places.js' in s: sys.exit('déjà branché')
def un(a, b):
    global s
    if s.count(a) != 1: sys.exit('point de branchement introuvable : ' + a)
    s = s.replace(a, b)
un('<script src="coffre.js?v=1"></script>', '<script src="coffre.js?v=2"></script><script src="places.js?v=1"></script>')
un('src="paul.js?v=3"', 'src="paul.js?v=4"')
un('⚠️ Sûr ? Ta partie sauvegardée sera remplacée - clique encore', '👍 Ton autre partie reste gardée - clique encore pour commencer')
un("Ça va remplacer la partie actuelle de cet appareil - continuer ?", "Elle va s'ajouter à tes parties, sans rien remplacer - continuer ?")
f.write_text(s, encoding='utf-8'); print('branché')
