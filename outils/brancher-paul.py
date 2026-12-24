"""Branche jouer/paul.js (partie de Paul gardée sur le site) dans jouer/index.html. À relancer après chaque compilation du jeu, après les autres.
Le fichier n'est chargé que sur les appareils où un code a été tapé (celui de Paul ou un code d'achat).
usage : python3 outils/brancher-paul.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'mc-paul-jeton' in s: sys.exit('déjà branché')
a = '<script src="amis.js?v=1"></script>'
if s.count(a) != 1: sys.exit('point de branchement introuvable')
s = s.replace(a, """<script>try{(localStorage.getItem('mc-paul-jeton')||localStorage.getItem('mc-debloque'))&&document.write('<script src="paul.js?v=3"><\\/script>')}catch(e){}</script>""" + a)
f.write_text(s, encoding='utf-8'); print('branché')
