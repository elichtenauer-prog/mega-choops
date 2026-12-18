"""Branche jouer/amis.js dans jouer/index.html (jeu compilé). À relancer après chaque nouvelle compilation du jeu.
usage : python3 outils/brancher-amis.py"""
import pathlib, sys
f = pathlib.Path(__file__).resolve().parent.parent / 'jouer' / 'index.html'
s = f.read_text(encoding='utf-8')
if 'MCAmis' in s: sys.exit('déjà branché')
kit = ('{Group:Tt,V3:O,Ln:Ln,marker:nA,beam:Jy,fire:pA,label:a1,hero:of,tx:mn,toast:fn,popup:Mu,emit:(a,b)=>W.emit(a,b),I:I,blocs:v}')
def une(a, b):
    global s
    n = s.count(a)
    if n != 1: sys.exit(f'point de branchement trouvé {n} fois : {a[:60]}')
    s = s.replace(a, b)
une('this.skyQuests=new gA(this),', f'this.skyQuests=new gA(this),this.amis=window.MCAmis?new window.MCAmis(this,{kit}):null,')
une('(d=this.skyQuests)==null||d.update(t),', '(d=this.skyQuests)==null||d.update(t),this.amis&&this.amis.update(t),')
une('"quests","skyQuests","part2","furniture"]', '"quests","skyQuests","part2","furniture","amis"]')
une('<head><script>(function(){', '<head><script src="amis.js?v=1"></script><script>(function(){')
f.write_text(s, encoding='utf-8'); print('branché')
