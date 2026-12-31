"""Branche les corrections du 31 décembre 2026 : jouer/nager.js (nager au lieu de marcher au fond), jouer/compagnons.js (animaux plus petits, jamais devant la vue) et les textes de l'attaque de la base
(les zombies ne cassent plus les murs, seulement le portail). À lancer après brancher-assaut.py et brancher-mondes.py.
usage : python3 outils/brancher-corrections.py"""
import pathlib, re, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'nager.js' in s: sys.exit('déjà branché')
s, n = re.subn(r'(<script src="assaut\.js\?v=\d+"></script>)', r'\1<script src="nager.js?v=1"></script><script src="compagnons.js?v=1"></script><script src="ciel.js?v=1"></script><script src="portes.js?v=1"></script>', s)
if n != 1: sys.exit(f'balise assaut trouvée {n} fois')
for a, b in [("Ils vont casser les murs et entrer dans la base !", "Ils veulent enfoncer le portail et entrer dans la base !"),
             ("LE GIGA MÉGA ZOMBIE EN FEU ARRIVE ! Il casse tout sur son passage !", "LE GIGA MÉGA ZOMBIE EN FEU ARRIVE ! Il fonce sur le portail !"),
             ("Les soldats réparent les murs. ", "Les soldats réparent le portail. ")]:
    if s.count(a) != 1: sys.exit('texte introuvable : ' + a)
    s = s.replace(a, b)
# l'alphabet de la page doit être annoncé avant tous les scripts, sinon les accents peuvent être mal lus
m = re.search(r'<meta charset=[^>]*>', s)
if m and s.find('<script') < m.start(): s = s.replace(m.group(0), '', 1).replace('<head>', '<head>' + m.group(0), 1)
f.write_text(s, encoding='utf-8'); print('branché')
