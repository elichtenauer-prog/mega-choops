"""Branche jouer/coffre.js (copies de la partie gardées dans le navigateur) dans jouer/index.html. À relancer après chaque compilation du jeu.
Doit être chargé avant les autres fichiers qui écrivent la sauvegarde (paul.js, nuage.js).
usage : python3 outils/brancher-coffre.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'coffre.js' in s: sys.exit('déjà branché')
a = '<script src="sons.js?v=1"></script>'
if s.count(a) != 1: sys.exit('point de branchement introuvable')
s = s.replace(a, '<script src="coffre.js?v=1"></script>' + a)
f.write_text(s, encoding='utf-8'); print('branché')
