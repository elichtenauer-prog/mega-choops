"""Fabrique jouer/bete-NOM.js (et -tel) : formes de betes.py, allégées, avec couleur, ombre des creux et usure par point.
usage : python3 cuire.py nom...   (pip install numpy scikit-image scipy fast-simplification)"""
import json,base64,time,re
from betes import *
import fast_simplification as fs
from scipy.ndimage import map_coordinates
def lin(h): a=np.array([int(h[i:i+2],16) for i in(0,2,4)],np.float32)/255; return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def gr(f,p,e): 
    n=np.stack([f(p+A(*(e if i==j else 0 for j in range(3))))-f(p-A(*(e if i==j else 0 for j in range(3)))) for i in range(3)],-1); return n/(ln(n)[:,None]+1e-9)
def tailler(f,h,R):
    H=h*5; g,lo=grid(f,(-R,-R,-R),(R,R,R),H); w=np.argwhere(g<H*1.8)
    if not len(w): return None
    a=lo+(w.min(0)-1)*H; b=lo+(w.max(0)+1)*H; h=max(min(h,(b-a).max()/28),((np.prod(b-a))/9e6)**(1/3)); g,lo=grid(f,a,b,h)
    if g.min()>=0: return None
    g=np.pad(g,1,constant_values=h); v,t,_,_=marching_cubes(g,0,spacing=(h,)*3); return (v+lo-h).astype(np.float32),t.astype(np.int32)
def aire(v,f): return ln(np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]])).sum()/2
def partie(L,h,R):
    B=[]
    for k,(f,c,m,l) in enumerate(L):
        r=tailler(f,h,R)
        if r is None: continue
        v,t=r; cach=np.zeros(len(v),bool)
        for j,(g,_,_,_) in enumerate(L):
            if j!=k: cach|=g(v)<-h*.55
        t=t[~cach[t].all(1)]
        if not len(t): continue
        u,i=np.unique(t,return_inverse=True); B.append((k,v[u],i.reshape(-1,3).astype(np.int32)))
    return B
def poids(L,k,v,t): return aire(v,t)**.55*POIDS.get(L[k][0].__name__,1)
def alleger(L,B,cible):
    q=[poids(L,k,v,t) for k,v,t in B]; s=sum(q); O=[]
    for (k,v,t),w in zip(B,q):
        c=max(20,int(cible*w/s))
        v0,t0=np.asarray(v,np.float32),np.asarray(t,np.int32); A0=aire(v0,t0); D0=np.ptp(v0,0)
        for fa in(1,1.4,2,3,5):     # si la forme est abîmée (trou, bout coupé), on lui laisse plus de triangles
            v,t=v0,t0
            for ag in(4,7,9,10):
                if len(t)>c*fa*1.12: v,t=[np.asarray(x,y) for x,y in zip(fs.simplify(v,t,target_count=int(c*fa),agg=ag),(np.float32,np.int32))]
            if len(t)>7 and aire(v,t)>.66*A0 and np.abs(np.ptp(v,0)-D0).max()<.14*D0.max(): break
        if len(t): O.append((k,np.asarray(v,np.float32),np.asarray(t,np.int64)))
    return O
def habiller(L,O,h,G):
    P=[];N=[];C=[];M=[];X=[];o=0
    for k,v,t in O:
        f,c,m,l=L[k]; e=h*.35
        for _ in range(2): n=gr(f,v,e); v=v-n*np.clip(f(v),-h*.6,h*.6)[:,None]*.8
        n=gr(f,v,e); fn=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]); 
        if (fn*n[t[:,0]]).sum()<0: t=t[:,::-1]
        ao=np.zeros(len(v)); po=0; T=np.cross(n,nrm((.3,1,.2))); T/=ln(T)[:,None]+1e-6; U=np.cross(n,T)
        for r,w in((1.6,1.),(4,.9),(9,.7)):
            for d in(n,.75*n+.66*T,.75*n-.66*T,.75*n+.66*U,.75*n-.66*U): ao+=w*np.clip(G(v+d*h*r+n*h*.2)/(h*r*.8),0,1); po+=w
        ao=.30+.70*st(.05,.9,ao/po); r=h*1.3; cu=sum(f(v+d*r) for d in(T,-T,U,-U))/(4*r); ar=st(.10,.45,cu); cr=st(-.05,-.30,cu); s=.05/h*.18
        ta=noise(v,14*s,k)*.6+noise(v,31*s,k+3)*.4; col=np.tile(lin(c),(len(v),1))
        if l<.3:
            us={T_:.8,P_:.55,C_:1.,M_:1.,F_:.35}[m]; col=col*(1+.24*us*ta)[:,None]*(1-.45*cr*us)[:,None]; cl=col*.45+(.26 if m==M_ else .16); x=(ar*.42*us)[:,None]; col=col*(1-x)+cl*x
            if m==P_: col=col*(1+A(.10,-.04,-.06)*(cr*.8)[:,None])
            col=col*ao[:,None]
        P.append(v);N.append(n);C.append(np.clip(col,0,1));M.append(np.stack([np.full(len(v),m),np.full(len(v),l)],-1));X.append(t+o);o+=len(v)
    return [np.concatenate(x) for x in(P,N,C,M,X)]
def couper(V,X,y,rab):
    """coupe un membre à la hauteur y (petit recouvrement, le bout arrondi de chaque côté cache la jointure)"""
    c=V[0][X][:,:,1]; return X[c.max(1)>y-rab],X[c.min(1)<y+rab]
def paquet(V,X,dy=0):
    u,i=np.unique(X,return_inverse=True); P,N,C,M=[a[u] for a in V]; P=P-A(0,dy,0); e=float(np.abs(P).max())*1.001; sr=np.where(C<=.0031308,C*12.92,1.055*np.maximum(C,1e-6)**(1/2.4)-.055)
    b=np.round(P/e*32767).astype('<i2').tobytes()+np.round(N*127).astype('i1').tobytes()+np.round(sr*255).astype('u1').tobytes()+np.stack([np.round(M[:,0]*4*40),np.round(np.clip(M[:,1],0,2)*120)],-1).astype('u1').tobytes()
    if len(b)%2: b+=b'\0'
    return dict(n=len(u),t=len(X),e=round(e,5),y=round(dy,4),d=base64.b64encode(b+i.astype('<u2').tobytes()).decode())
if __name__=='__main__':
    for nom in sys.argv[1:]:
        t0=time.time(); fn,cible,pl,h=LISTE[nom]; D=fn(); R={'colosse':2.2,'batville':2.4,'kart':1.5}.get(nom,1.4 if 'soldat' not in nom else 2.1); S={}
        for p,L in D.items():
            G=lambda q,L=L:np.minimum.reduce([f(q) for f,c,m,l in L]); S[p]=(L,partie(L,h,R),G)
        ar={p:sum(poids(L,k,v,t) for k,v,t in B) for p,(L,B,G) in S.items()}; sa=sum(ar.values())
        for suf,k in(('',1),('-tel',.42)):
            out={}; nt=0
            for p,(L,B,G) in S.items():
                O=alleger(L,B,cible*k*ar[p]/sa); *V,X=habiller(L,O,h,G); nt+=len(X)
                if p in pl: a,b=couper(V,X,pl[p],h*4); out[p]=[paquet(V,a),paquet(V,b,pl[p])]
                else: out[p]=[paquet(V,X)]
            g=pathlib.Path(__file__).resolve().parents[2]/'jouer'/f'bete-{nom}{suf}.js'; g.write_text('/* fabriqué par outils/betes-sculptees/cuire.py */\nwindow.MCBete&&MCBete(%s,%s);\n'%(json.dumps(nom),json.dumps(out,separators=(',',':'))),encoding='utf-8')
            print(nom+suf,nt,'tri',g.stat().st_size//1024,'Ko',round(time.time()-t0),'s',flush=True)
