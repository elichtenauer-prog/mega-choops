"""Branche jouer/heros-sculptes.js (héros sculptés, style « aventurier réaliste ») dans jouer/index.html, après brancher-heros.py.
Les fichiers heros-sculpte-N.js sont chargés par le jeu lui-même, avec le même numéro ?v= que heros-sculptes.js."""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'; s = f.read_text(encoding='utf-8')
if 'heros-sculptes.js' in s: sys.exit('déjà branché')
s, n = re.subn(r'(<script src="heros-corps\.js\?v=\d+"></script>)', r'\1<script src="heros-sculptes.js?v=1"></script>', s)
if n != 1: sys.exit('balise heros-corps introuvable')
# les portraits du choix du héros : images toutes prêtes
a = 's.render(o,l),e[h.id]=s.domElement.toDataURL()'
if s.count(a) != 1: sys.exit('portraits introuvables')
s = s.replace(a, 's.render(o,l),e[h.id]=window.MCHeros&&window.MCHeros.portraits&&window.MCHeros.portraits[c]||s.domElement.toDataURL()')
for a, b in (("Chapeau d'exploratrice et grand sac : rien ne lui échappe.", "Chapeau à plume, corde et boussole : rien ne lui échappe."),
             ("Salopette, ceinture à outils et lunettes de soudeuse.", "Lunettes de soudeuse, ceinture à outils et grand gant mécanique.")):
    if s.count(a) != 1: sys.exit('texte du héros introuvable : ' + a)
    s = s.replace(a, b)
f.write_text(s, encoding='utf-8'); print('héros sculptés branchés')
