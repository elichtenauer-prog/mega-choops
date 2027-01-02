"""Refait jouer/index.html pour l'essai commun de la grande extension : part de l'index en ligne (branche heros-vivants),
relance chaque script de branchement dans le bon ordre, puis donne un nouveau numéro à tous les fichiers changés.
Un nouveau chantier : réunir sa branche (garder n'importe quel index.html), ajouter son script à ORDRE, relancer.
usage : python3 outils/reunir.py [numéro de version]"""
import pathlib, re, subprocess, sys
R = pathlib.Path(__file__).resolve().parent.parent; f = R / 'jouer' / 'index.html'; BASE = 'a6357d9'
VERSION = sys.argv[1] if len(sys.argv) > 1 else '10'
ORDRE = ['duo', 'abysses', 'assaut', 'terres', 'cotes', 'navire', 'flotte', 'blocs-plus', 'espace', 'mondes', 'cine', 'epoques', 'sculptes', 'places', 'surf', 'skate', 'police', 'super-heros', 'gendarmerie', 'aeroport', 'corrections', 'carte', 'aventure', 'betes', 'graffiti', 'motos', 'prison', 'sous-sol', 'textes', 'basique']
def git(*a): return subprocess.run(['git', *a], cwd=R, check=True, capture_output=True).stdout
f.write_bytes(git('show', BASE + ':jouer/index.html'))
for n in ORDRE: print(n, ':', subprocess.run([sys.executable, str(R / 'outils' / f'brancher-{n}.py')], check=True, capture_output=True, text=True).stdout.strip())
s = f.read_text(encoding='utf-8'); changes = {x for x in git('diff', '--name-only', BASE, '--', 'jouer').decode().split()} | {'jouer/' + p.name for p in (R / 'jouer').glob('*.js') if not git('ls-tree', BASE, 'jouer/' + p.name)}
for n in re.findall(r'src="([\w-]+\.js)\?v=\d+"', s):
    if 'jouer/' + n in changes: s = re.sub(rf'src="{re.escape(n)}\?v=\d+"', f'src="{n}?v={VERSION}"', s)
f.write_text(s, encoding='utf-8')
charges = set(re.findall(r'src="([\w-]+\.js)\?v=\d+"', s)); print('non chargés :', sorted(p.name for p in (R / 'jouer').glob('*.js') if p.name not in charges))
