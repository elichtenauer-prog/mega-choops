"""Sculpte un héros, l'allège, déplie sa peau et peint ses textures (couleur + relief), puis écrit jouer/heros-sculpte-N.js (ordi) et heros-sculpte-N-tel.js.
usage : python cuire.py 0|1|2|3 (héros) 4 (armure) 5|6|7|8 (visages, sous les tenues) [fin]      (pip install numpy scikit-image scipy pillow xatlas fast-simplification)"""
import sys,time,json,base64,io,pathlib
from repos import *
import xatlas, fast_simplification as fs
from PIL import Image
from scipy.ndimage import map_coordinates,distance_transform_edt
TISSU,PEAU,CUIR,METAL,POIL=0,.25,.5,.75,1
CLASSES=['tete','corps','torse','cou','pan','bras','main','jambe','pied','bassin','queue','rubans']
# pièce : fonction, couleur, matière, attache, part de triangles, finesse, grain, usure
T='tricot';E_='etoffe';C='cuir';L='lisse';P='poil';PE='peau'
def commun(o):
    return [('skin','cskin',PEAU,'tete',1.6,.0042,PE,0)]
H={ # numéro du héros : mesures, couleurs, pièces
0:dict(k=dict(su=1,gd=1),pal={},p=[('skin','cskin',PEAU,'tete',.9,.0042,PE,0),('hair','hair',POIL,'tete',1.3,.004,P,0),('beanie','teal',TISSU,'tete',1.2,.004,T,.6),('stripe','orange',TISSU,'tete',1,.003,T,.6),('band','teal2',TISSU,'tete',1.5,.004,T,.8),('pom','orange',TISSU,'tete',1.6,.004,P,.4),
  ('goggles','leather',CUIR,'tete',2.6,.0028,C,1),('lens','cyan',METAL,'tete',1.6,.0026,L,0),('gstrap','leather2',CUIR,'tete',1.4,.003,C,1),('jacket','teal',TISSU,'cb',1.15,.0048,E_,1),('piping','cream',TISSU,'corps',.9,.0035,E_,.8),('hem','teal2',TISSU,'corps',.8,.0035,T,1),('armband','orange',TISSU,'bras',.8,.0032,E_,1),('cuff','teal2',TISSU,'bras',1.2,.0035,T,1),('shirt','tan',TISSU,'corps',1,.005,E_,.7),
  ('straps','leather',CUIR,'corps',1.1,.0036,C,1),('straps2','metal',METAL,'corps',2,.0022,L,.6),('pack','pack',CUIR,'torse',.9,.0055,E_,1),('roll','olive',TISSU,'torse',.9,.005,E_,1),('belt','leather2',CUIR,'corps',1,.0036,C,1),('buckle','metal',METAL,'bassin',3,.0022,L,.6),('pouch','leather',CUIR,'bassin',2,.0035,C,1),
  ('trousers','olive',TISSU,'jambe',1.1,.005,E_,1),('pocket','olive2',TISSU,'jambe',1,.004,E_,1),('pads','teal',METAL,'tibia',2,.003,L,1.4),('padstrap','leather2',CUIR,'jambe',1,.0028,C,1),('gloves','leather2',CUIR,'main',2.2,.003,C,1),('boots','leather',CUIR,'pied',1.4,.004,C,1.3),('bootband','leather2',CUIR,'pied',1,.0035,C,1.2),('laces','cream',TISSU,'pied',1.1,.0024,E_,1),('soles','sole',CUIR,'pied',.9,.0032,L,1.4),('scarf','orange',TISSU,'cs',1.6,.0045,E_,.8),('tail','orange',TISSU,'pan',1.2,.0035,E_,.9)]),
1:dict(k=dict(brow=.55,jaw=.88,sw=.196,cw=.158,ww=.122,hw=.100,hair=1.),pal=dict(skin='b97a4e',teal='a8412f',tan='a8412f',cream='cbb893',hair='3a2114',olive='8a7650',olive2='75633f',orange='d2a23a',iris='6b3f1c',pack='5f4a30',roll='4f6b3c',lip='9a4a3c',blush='b8603c'),p=[('skin','cskin',PEAU,'tete',2.6,.0036,PE,0),('yeux','cyeux',METAL,'tete',1.2,.0026,L,0),('brow','hair',POIL,'tete',.9,.0024,P,0),('cheveuxlongs','hair',POIL,'tete',1.6,.004,P,0),('queue','hair',POIL,'queue',1.4,.004,P,0),('elastique','orange',TISSU,'tete',1,.003,T,.4),('chapeau','tan2',CUIR,'tete',1.5,.004,E_,1.2),('ruban','leather2',CUIR,'tete',1,.0032,C,.8),('plume','teal',POIL,'tete',1,.0028,P,0),
  ('chemise','teal',TISSU,'cb',1.1,.0048,E_,.9),('revers','teal3',TISSU,'bras',1,.0035,E_,.9),('avantbras','skin',PEAU,'bras',1.1,.004,PE,0),('mainnue','skin',PEAU,'main',2.2,.0028,PE,0),('montre','leather2',CUIR,'bras',1,.0024,C,.8),('gilet','cream',TISSU,'corps',1.1,.0046,E_,1),('giletpoches','cream2',TISSU,'corps',1.2,.0032,E_,1),('foulard','orange',TISSU,'cs',1.6,.004,E_,.7),
  ('straps','leather',CUIR,'corps',1.1,.0036,C,1),('straps2','metal',METAL,'corps',2,.0022,L,.6),('pack','pack',CUIR,'torse',.9,.0055,E_,1),('roll','roll',TISSU,'torse',.9,.005,E_,1),('belt','leather2',CUIR,'corps',1,.0036,C,1),('buckle','metal',METAL,'bassin',3,.0022,L,.6),('gourde','roll',METAL,'bassin',1.2,.0035,L,1.2),('trousers','olive',TISSU,'jambe',1.1,.005,E_,1),('pocket','olive2',TISSU,'jambe',1,.004,E_,1),('boots','leather',CUIR,'pied',1.4,.004,C,1.3),('bootband','leather2',CUIR,'pied',1,.0035,C,1.2),('laces','cream',TISSU,'pied',1.1,.0024,E_,1),('soles','sole',CUIR,'pied',.9,.0032,L,1.4)]),
2:dict(k=dict(jaw=.92,brow=1.2,cw=.168),pal=dict(skin='d6a47c',hair='1b1c26',teal='2c3a5c',teal2='1a2136',orange='a8323a',olive='23283a',leather='22242e',leather2='171920',iris='4a7f94',sole='4a4b52',cream='9a9a9c',or_='b08a3c',tan='1d2334'),p=[('skin','cskin',PEAU,'tete',2.4,.0036,PE,0),('yeux','cyeux',METAL,'tete',1.2,.0026,L,0),('brow','hair',POIL,'tete',.9,.0024,P,0),('pointes','hair',POIL,'tete',2.4,.004,P,0),('bandeau','orange',TISSU,'tete',1,.0032,E_,.7),('plaque','metal',METAL,'tete',1.4,.0026,L,1),('rubans','orange',TISSU,'rubans',1,.0032,E_,.7),('masque','teal2',TISSU,'cs',1.6,.004,E_,.5),
  ('kimono','teal',TISSU,'cb',1.1,.0048,E_,.9),('croise','teal2',TISSU,'corps',1.2,.0026,E_,.9),('croise2','teal2',TISSU,'corps',1,.0026,E_,.9),('obi','orange',TISSU,'corps',1.1,.004,E_,.8),('noeud','orange',TISSU,'bassin',1.3,.0032,E_,.8),('bandesbras','cream',TISSU,'bras',1.5,.0032,E_,1.2),('gloves','leather2',CUIR,'main',2.2,.003,C,.8),('trousers','olive',TISSU,'jambe',1.1,.005,E_,.9),('bandesjambes','cream',TISSU,'jambe',1.5,.0036,E_,1.3),('tabi','leather',CUIR,'pied',1.4,.004,C,.45),('soles','sole',CUIR,'pied',.9,.0032,L,1.2),
  ('baudrier','leather',CUIR,'corps',1,.0032,C,1),('sabres','leather2',CUIR,'torse',1,.004,L,.7),('gardes','or_',METAL,'torse',1.3,.0028,L,.8),('poignees','orange',TISSU,'torse',1.2,.0026,T,.7),('tail','orange',TISSU,'pan',1.2,.0035,E_,.8),('scarf','orange',TISSU,'cs',1.5,.0045,E_,.7)]),
3:dict(k=dict(brow=.55,jaw=.88,sw=.194,cw=.156,ww=.122,gz=1),pal=dict(skin='7d4a2c',lip='7a3a30',blush='8f4a30',hair='22140e',teal='c08a2c',teal2='96691f',tan='c08a2c',olive='54427a',violet='463668',orange='3f8a90',iris='5a3418',leather='6b4426',cyan='ffb050',pack='6a6f78',roll='c05a28',sole='b7ac97',rouge='b03a28',pads0='3f8a90'),p=[('skin','cskin',PEAU,'tete',2.6,.0036,PE,0),('yeux','cyeux',METAL,'tete',1.2,.0026,L,0),('brow','hair',POIL,'tete',.9,.0024,P,0),('chignons','hair',POIL,'tete',2,.004,P,0),('liens','orange',TISSU,'tete',1,.003,T,.4),('goggles','leather',CUIR,'tete',2.2,.0028,C,1),('lens','cyan',METAL,'tete',1.4,.0026,L,0),('gstrap','leather2',CUIR,'tete',1.2,.003,C,1),
  ('pull','teal',TISSU,'cb',1.1,.0048,T,.9),('cuff','teal2',TISSU,'bras',1.2,.0035,T,.9),('salopette','olive',TISSU,'jambec',1.1,.0048,E_,1),('bavette','violet',TISSU,'corps',1,.0032,E_,1),('boutons','metal',METAL,'corps',2,.0022,L,.5),('ourlets','violet',TISSU,'jambe',1,.0036,E_,1.2),('pocket','violet',TISSU,'jambe',1,.004,E_,1),('pads','pads0',METAL,'tibia',2,.003,L,1.4),('padstrap','leather2',CUIR,'jambe',1,.0028,C,1),
  ('straps','leather',CUIR,'corps',1.1,.0036,C,1),('pack','pack',CUIR,'torse',.9,.0055,E_,1),('roll','roll',TISSU,'torse',.9,.005,E_,1),('antenne','metal',METAL,'torse',.8,.0022,L,0),('ampoule','rouge',METAL,'torse',1,.0028,L,0),('belt','leather2',CUIR,'corps',1,.0036,C,1),('buckle','metal',METAL,'bassin',3,.0022,L,.6),('outils','leather',CUIR,'bassin',1.4,.0035,C,1),('cle','metal',METAL,'bassin',1.6,.0022,L,.6),('tournevis','rouge',METAL,'bassin',1.2,.0026,L,.4),
  ('mainnue','skin',PEAU,'main',2.2,.0028,PE,0),('boots','leather',CUIR,'pied',1.4,.004,C,1.3),('laces','cream',TISSU,'pied',1.1,.0024,E_,1),('soles','sole',CUIR,'pied',.9,.0032,L,1.4),('scarf','orange',TISSU,'cs',1.5,.0045,E_,.7),('tail','orange',TISSU,'pan',1.2,.0035,E_,.8)])}
M_=METAL
VIS=[('skin','cskin',PEAU,'tete',3,.0036,PE,0),('yeux','cyeux',METAL,'tete',1.4,.0026,L,0),('brow','hair',POIL,'tete',1,.0024,P,0)]
H[4]=dict(k=dict(cw=.176,sw=.205,fold=.35),pal=dict(olive='2b2c31',teal='2b2c31',leather='241f1c',leather2='1e1a18',metal='c8c8c8',dust='77736a',tan='b8b8b8'),p=[('combi','teal',TISSU,'cb',.9,.0048,T,.4),('jambieres','olive',TISSU,'jambe',.8,.005,E_,.4),('gloves','leather2',CUIR,'main',2,.003,C,.6),
  ('cuirasse','t1',M_,'corps',1.5,.004,L,1),('abdo','t2',M_,'corps',1.1,.0032,L,1),('bordcuir','t3',M_,'corps',1,.003,L,.8),('gorget','t2',M_,'corps',1.2,.003,L,1),('epaules','t1',M_,'clav',1.8,.0034,L,1),('bordepaule','t3',M_,'clav',1.2,.0026,L,.7),('brassard','t1',M_,'bras',1.4,.003,L,1),('bordbras','t3',M_,'bras',1,.0024,L,.7),('gantelet','t1',M_,'main',1.6,.0022,L,1),
  ('belt','leather',CUIR,'corps',1,.0036,C,1),('buckle','t3',METAL,'bassin',2.4,.0022,L,.6),('tassettes','t2',M_,'jambe',1.3,.003,L,1),('cuissards','t1',M_,'jambe',1.4,.0034,L,1.1),('bordjambes','t3',M_,'jambe',1,.0026,L,.7),('solerets','t1',M_,'pied',1.4,.0036,L,1.2),('soles','leather',CUIR,'pied',.7,.0032,L,.6),('chaton','t3',M_,'torse',1.6,.0022,L,.5),('gemme','t4',M_,'torse',2,.002,L,0),
  ('heaume','t1',M_,'tete',2.6,.003,L,1),('fente_','t4',M_,'tete',1.6,.0028,L,0),('crete','t3',M_,'tete',1.8,.0028,L,.7)])
for i in range(4): H[5+i]=dict(k=H[i]['k']|dict(su=0,gd=0),pal=H[i]['pal'],p=VIS)
COQUES={'bordepaule','bordbras','bordjambes','bordcuir','fente_','chaton','gemme','crete','stripe','piping','hem','armband','giletpoches','croise','croise2','bavette','masque','bandeau','plaque','ruban','baudrier','bandesbras','bandesjambes'}
class Global:
    """distance à tout le personnage, sur une grille de 6 mm, pour l'ombre des creux"""
    def __init__(g,fs_):
        g.h=.007; lo=(-.74,-.36,-.03); hi=(.74,.42,2.12); g.v=None
        for f in fs_:
            d,l=grid(f,lo,hi,g.h); g.v=d if g.v is None else np.minimum(g.v,d); g.lo=l
    def __call__(g,p): return map_coordinates(g.v,((p-g.lo)/g.h).T,order=1,mode='nearest')
def grad(f,p,e=.0012):
    n=np.stack([f(p+A(*(e if i==j else 0 for j in range(3))))-f(p-A(*(e if i==j else 0 for j in range(3)))) for i in range(3)],-1); return n/(ln(n)[:,None]+1e-9)
def bosse(p,n,g):   # petits reliefs de matière : rend la hauteur (m)
    if g==E_: return .0010*noise(p,75,1)+.0006*noise(p,190,2)
    if g==T: a=np.arctan2(p[:,0],p[:,1]); return .0007*np.sin(p[:,2]*520+3*np.abs(np.sin(a*60)))+.0007*noise(p,150,3)
    if g==C: return .0009*np.abs(noise(p,170,1))+.0010*noise(p,75,5)+.0005*noise(p,330,2)
    if g==P: return .0012*np.sin(np.arctan2(p[:,0],p[:,1])*70+noise(p,20)*4)+.0006*noise(p,220)
    if g==PE: return .00025*noise(p,300)
    return .0003*noise(p,90)
def sculpter(n,essai=False):
    t0=time.time(); d=H[n]; s=Repos(d['pal'],**d['k']); s.c.setdefault('roll',s.c['olive']); s.c.update(t1=A(.62,.62,.62),t2=A(.62,.62,.62),t3=A(.62,.62,.62),t4=A(.85,.85,.85)); s.c['tan2']=hexa('a08358'); s.c['teal3']=s.c['teal']*.78; s.c['cream2']=s.c['cream']*.86
    P_=d['p']; F={}
    for nom,*_ in P_: F[nom]=getattr(s,nom)
    if n==0:
        F['hair']=lambda p:np.maximum(s.hair(p),-(s.beanie(p)-.006))
    B=[]
    for nom,cc,ma,cl,w,h,gr,us in P_:
        m=mesh(F[nom],h*(1.6 if essai else 1)); 
        if m is None: print('vide',nom); continue
        v,f=m; k=np.linspace(0,len(f)-1,200).astype(int); c=v[f[k]].mean(1); nn=np.cross(v[f[k,1]]-v[f[k,0]],v[f[k,2]]-v[f[k,0]]); f=f[:,::-1].copy() if (nn*grad(F[nom],c)).sum()<0 else f; B.append([nom,v,f])
    print('formes',round(time.time()-t0)); G=Global(list(F.values())); print('ombre',round(time.time()-t0))
    return s,P_,F,B,G
def lisse_aire(v,f): a=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); return ln(a)/2
def reduire(v,f,c):
    import bpy
    if len(f)>c*6: v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=c*5,agg=4)
    for _ in range(3):
        m=bpy.data.meshes.new('m'); m.from_pydata(v.tolist(),[],f.tolist()); o=bpy.data.objects.new('o',m); bpy.context.scene.collection.objects.link(o); d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,c/len(f)); d.use_collapse_triangulate=True
        e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()); q=e.to_mesh(); q.calc_loop_triangles(); v=np.empty(len(q.vertices)*3,np.float32); q.vertices.foreach_get('co',v); v=v.reshape(-1,3); f=np.array([t.vertices[:] for t in q.loop_triangles],np.int64).reshape(-1,3); bpy.data.objects.remove(o); bpy.data.meshes.remove(m)
        if len(f)<c*1.08: break
    return v,f
def alleger(P_,F,B,cible,n_=0):
    # on enlève d'abord ce qui est caché sous une autre pièce, puis on simplifie
    W={x[0]:x for x in P_}; R=[]; tot=0
    for nom,v,f in B:
        cach=np.zeros(len(v),bool)
        for o,g in F.items():
            if o==nom or o in COQUES or W[o][3] in('pan','queue','rubans') : continue
            cach|=g(v)<(-.0012 if nom in COQUES else -.0055)
        if nom in('croise','croise2') or n_>3 and (nom[:4]=='bord' or nom in('skin','epaules')): cach[:]=False
        f=f[~cach[f].all(1)]; u,i=np.unique(f,return_inverse=True); v=v[u]; f=i.reshape(-1,3).astype(np.int64)
        if not len(f): print('caché',nom); continue
        a=lisse_aire(v,f).sum(); q=a**.62*W[nom][4]; tot+=q; R.append([nom,v,f,q])
    S=[]
    for nom,v,f,q in R:
        c=max(24,int(cible*q/tot)); 
        if len(f)>c: v,f=reduire(v,f,c)
        print(nom,c,len(f),end=' | '); S.append((nom,np.asarray(v,np.float32),np.asarray(f,np.int64)))
    return S
def deplier(S,taille,dens=0):
    V=np.concatenate([v for _,v,_ in S]); o=0; F=[]; I=[]
    for k,(_,v,f) in enumerate(S): F.append(f+o); I+=[k]*len(v); o+=len(v)
    F=np.concatenate(F).astype(np.uint32); I=np.array(I); N=np.zeros_like(V); c=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])
    for j in range(3): np.add.at(N,F[:,j],c)
    N/=ln(N)[:,None]+1e-12
    if not dens: dens=taille/np.sqrt(lisse_aire(V,F).sum())*.80
    at=xatlas.Atlas(); at.add_mesh(V,F,N); co=xatlas.ChartOptions(); co.max_iterations=4; co.normal_deviation_weight=.9; co.max_cost=4.; po=xatlas.PackOptions(); po.resolution=taille; po.texels_per_unit=dens; po.padding=3; po.bilinear=True; po.bruteForce=False
    at.generate(co,po); m,f,uv=at[0]; 
    if at.atlas_count>1 or max(at.width,at.height)>taille: return deplier(S,taille,dens*.97)
    print('peau dépliée',at.chart_count,'morceaux, rempli',round(float(at.utilization),2),len(m),'points',len(f),'triangles',at.width,at.height); return V[m],N[m],f.astype(np.int64),uv,I[m]
def peindre(s,P_,F,G,noms,V,N,f,uv,I,taille):
    W={x[0]:x for x in P_}; px=np.zeros((taille,taille,3),np.float32); pn=np.zeros_like(px); qui=-np.ones((taille,taille),int); X=uv*taille
    for t in f:
        a,b,c=X[t]; x0,y0=np.floor(np.minimum(np.minimum(a,b),c)-1.5).astype(int); x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)+1.5).astype(int); x0=max(x0,0);y0=max(y0,0);x1=min(x1,taille-1);y1=min(y1,taille-1)
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); D=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]); 
        if abs(D)<1e-9: continue
        u=((b[0]-gx)*(c[1]-gy)-(c[0]-gx)*(b[1]-gy))/D; v=((c[0]-gx)*(a[1]-gy)-(a[0]-gx)*(c[1]-gy))/D; w=1-u-v; ec=.9/np.sqrt(abs(D))*1.0; m=(u>-ec)&(v>-ec)&(w>-ec); ded=(u>=0)&(v>=0)&(w>=0)
        yy,xx=gy.astype(int)[m],gx.astype(int)[m]; k=I[t[0]]; lib=ded[m]|(qui[yy,xx]<0); yy,xx=yy[lib],xx[lib]; B=np.stack([u[m],v[m],w[m]],-1)[lib]; B=np.clip(B,0,1); B/=B.sum(1,keepdims=True); px[yy,xx]=B@V[t]; pn[yy,xx]=B@N[t]; qui[yy,xx]=k
    col=np.zeros((taille,taille,3),np.float32); nor=np.zeros_like(col)
    for k,nom in enumerate(noms):
        m=qui==k
        if not m.any(): continue
        _,cc,ma,cl,w,h,gr,us=W[nom]; g=F[nom]; p=px[m].copy(); n0=pn[m]; n0=n0/(ln(n0)[:,None]+1e-9); p0=p.copy()
        for _ in range(4): e=g(p); n=grad(g,p); p=p-n*np.clip(e,-.004,.004)[:,None]*.9
        lo=ln(p-p0)>.014; p[lo]=p0[lo]; n=grad(g,p); lo|=(n*n0).sum(1)<.05; n[lo]=n0[lo]
        c=getattr(s,cc)(p) if hasattr(Repos,cc) and cc[0]=='c' and cc not in s.c else np.tile(s.c[cc],(len(p),1)); c=c.astype(np.float32)
        # relief de la matière
        e=.0010; t1=nrmv(np.cross(n,A(0,0,1)+A(.01,.0,0))); t2=np.cross(n,t1); hh=lambda q:bosse(q,n,gr); d1=(hh(p+t1*e)-hh(p-t1*e))/(2*e); d2=(hh(p+t2*e)-hh(p-t2*e))/(2*e); n2=nrmv(n-t1*np.clip(d1,-.7,.7)[:,None]-t2*np.clip(d2,-.7,.7)[:,None])
        # ombre des creux
        ao=np.zeros(len(p)); po=0
        for q,r in((.010,1.),(.024,.9),(.05,.8),(.095,.6)):
            for dr in(n,nrmv(n+t1*.8),nrmv(n-t1*.8),nrmv(n+t2*.8),nrmv(n-t2*.8)): x=np.clip(G(p+dr*q+n*.002)/(q*(1. if dr is n else .75)),0,1); ao+=x*r; po+=r
        ao=ao/po; ao=st(.02,.92,ao)*.86+.14
        # arêtes usées (courbure), poussière vers le bas, taches
        r=.005; cu=sum(g(p+d*r) for d in(t1,-t1,t2,-t2))/(4*r); ar=st(.10,.42,cu); cr=st(-.06,-.34,cu)
        ta=noise(p,21,k)*.6+noise(p,47,k+3)*.4; fi=noise(p,140,2)
        if us:
            c=c*(1+us*(.17*ta+.07*fi))[:,None]; clair=c*.35+s.c['dust']*.62 if gr!=L or ma!=METAL else c*.5+.30
            x=np.clip(us*ar*(.42+.5*st(-.1,.6,ta+fi*.5)),0,.72)[:,None]; c=c*(1-x)+clair*x
            bas=st(.55,.0,p[:,2]); x=np.clip(us*(.10+.55*bas)*st(-.35,.75,ta+.3*fi)+us*.10*st(.2,.9,ta),0,.6)[:,None]; c=c*(1-x)+s.c['dust']*.85*x; c=c*(1-.38*us*cr[:,None])
        elif gr==P: x=.5+.5*np.sin(np.arctan2(p[:,0]-s.H[0],p[:,1]-s.H[1])*95+noise(p,30)*5); c=c*(.72+.62*x*st(-.4,.8,ta))[:,None]*(1-.35*cr[:,None])
        elif gr==PE: c=c*(1+.05*ta+.02*fi)[:,None]
        if nom=='lens': 
            zz=n[:,2]; c=c*(.55+.75*st(-.2,.8,zz-n[:,0]*.5))[:,None]
        ab=np.stack([ao**1.25,ao**1.35,ao**1.28],-1) if gr!=PE else np.stack([ao**.45,ao**.7,ao**.8],-1)
        col[m]=np.clip(c*ab,0,1); nor[m]=n2
    m=qui>=0; i=distance_transform_edt(~m,return_distances=False,return_indices=True); col=col[i[0],i[1]]; nor=nor[i[0],i[1]]
    srgb=np.where(col<=.0031308,col*12.92,1.055*np.maximum(col,1e-6)**(1/2.4)-.055); im=Image.fromarray((np.clip(srgb,0,1)*255+.5).astype(np.uint8))
    nj=np.stack([-nor[...,0],nor[...,2],nor[...,1]],-1); inn=Image.fromarray((np.clip(nj*.5+.5,0,1)*255+.5).astype(np.uint8)); return im,inn
def nrmv(v): return v/(ln(v)[:,None]+1e-9)
def jpg(im,q):
    b=io.BytesIO(); im.save(b,'JPEG',quality=q,subsampling=0 if q<75 else 2,optimize=True); return b.getvalue()
def ecrire(n,suf,P_,noms,V,N,f,uv,I,ic,inn,q1,q2):
    W={x[0]:x for x in P_}; J=np.stack([-V[:,0],V[:,2],V[:,1]],-1); NJ=np.stack([-N[:,0],N[:,2],N[:,1]],-1); cl=np.array([['tete','cb','corps','torse','cs','pan','bras','main','jambe','tibia','pied','bassin','queue','rubans','jambec','clav'].index(W[x][3]) for x in noms],np.uint8)[I]; ma=np.array([round(W[x][2]*4) for x in noms],np.uint8)[I]
    te=np.array([int(W[x][1][1]) if W[x][1] in('t1','t2','t3','t4') else 0 for x in noms],np.uint8)[I]
    # le même atlas, mais les points sont rangés pour la carte graphique
    b=[np.round(J*12000).astype('<i2').tobytes(),np.round(NJ*127).astype('i1').tobytes(),np.round(np.clip(uv,0,1)*65535).astype('<u2').tobytes(),cl.tobytes(),ma.tobytes(),te.tobytes(),f.astype('<u2').tobytes()]; B=lambda x:base64.b64encode(x).decode()
    o=dict(n=len(V),t=len(f),d=B(b''.join(b)),c=B(jpg(ic,q1)),r=B(jpg(inn,q2))); g=pathlib.Path(__file__).resolve().parents[2]/'jouer'/f'heros-sculpte-{n}{suf}.js'
    g.write_text('/* MEGA CHOOPS - héros sculpté, fabriqué par outils/heros-sculptes/cuire.py */\nwindow.MCSculpte&&MCSculpte(%d,%s);\n'%(n,json.dumps(o,separators=(',',':'))),encoding='utf-8'); print(g.name,g.stat().st_size//1024,'Ko',len(V),'points',len(f),'triangles')
if __name__=='__main__':
    n=int(sys.argv[1]); es='fin' not in sys.argv; t=time.time(); s,P_,F,B,G=sculpter(n,es)
    for suf,cib,ta,q1,q2 in ((('',1500,512,84,76),('-tel',700,256,82,74)) if n>4 else (('',9500,1024,80,72),('-tel',3000,512,78,68))):
        S=alleger(P_,F,B,cib,n); noms=[x[0] for x in S]; V,N,f,uv,I=deplier(S,ta); ic,inn=peindre(s,P_,F,G,noms,V,N,f,uv,I,ta); ic.save(f'/tmp/s/h{n}{suf}c.png'); inn.save(f'/tmp/s/h{n}{suf}n.png'); ecrire(n,suf,P_,noms,V,N,f,uv,I,ic,inn,q1,q2); print(round(time.time()-t),'s')
