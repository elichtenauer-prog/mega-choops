import numpy as np
from skimage.measure import marching_cubes
A=lambda *a:np.array(a,np.float32)
def nrm(v): v=np.asarray(v,np.float32); return v/(np.linalg.norm(v)+1e-9)
def ln(p): return np.sqrt((p*p).sum(-1))
def sm(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def ss(a,b,k): return -sm(-a,b,k)          # a moins b
def st(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def sph(p,c,r): return ln(p-A(*c))-r
def ell(p,c,r):
    r=A(*r); q=p-A(*c); k0=ln(q/r); k1=ln(q/(r*r)); return k0*(k0-1)/np.maximum(k1,1e-6)
def box(p,c,h,r=0.):
    q=np.abs(p-A(*c))-(A(*h)-r); return ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def cone(p,a,b,r0,r1):                      # capsule qui s'affine
    a=np.asarray(a,np.float32); b=np.asarray(b,np.float32); d=b-a; t=np.clip(((p-a)@d)/max(d@d,1e-9),0,1)
    return ln(p-a-t[:,None]*d)-(r0+(r1-r0)*t)
def cyl(p,a,b,r,rd=.0):
    a=np.asarray(a,np.float32); b=np.asarray(b,np.float32); L=np.linalg.norm(b-a); d=(b-a)/L; q=p-(a+b)/2; y=q@d
    x=ln(q-y[:,None]*d)-r+rd; y=np.abs(y)-L/2+rd
    return np.minimum(np.maximum(x,y),0)+np.sqrt(np.maximum(x,0)**2+np.maximum(y,0)**2)-rd
def ring(p,c,ax,R,r,h=None):               # anneau
    q=p-np.asarray(c,np.float32); y=q@np.asarray(ax,np.float32); x=ln(q-y[:,None]*np.asarray(ax,np.float32))-R
    return np.sqrt(x*x+y*y)-r if h is None else box(np.stack([x,y,y*0],-1),(0,0,0),(r,h,1),min(r,h)*.6)
def bez(p0,p1,p2,n=8):
    t=np.linspace(0,1,n)[:,None]; return (1-t)**2*A(*p0)+2*t*(1-t)*A(*p1)+t*t*A(*p2)
def chain(p,P,r):                          # suite de points, rayons r (liste ou nombre)
    r=np.broadcast_to(r,(len(P),)); d=None
    for i in range(len(P)-1):
        e=cone(p,P[i],P[i+1],float(r[i]),float(r[i+1])); d=e if d is None else np.minimum(d,e)
    return d
def horn(p,p0,p1,p2,r0,r1,n=7): t=np.linspace(0,1,n); return chain(p,bez(p0,p1,p2,n),r0+(r1-r0)*t**1.3)
def noise(p,f,s=0):
    q=p*f+s; a=np.sin(q[:,0]*1.7+np.sin(q[:,1]*1.3+s)*1.4)+np.sin(q[:,1]*1.9+np.sin(q[:,2]*1.1)*1.5)+np.sin(q[:,2]*1.6+np.sin(q[:,0]*1.5+2)*1.3); return a/3
def rot(ax,a):
    x,y,z=nrm(ax); c,s=np.cos(a),np.sin(a); C=1-c
    return np.array([[c+x*x*C,x*y*C-z*s,x*z*C+y*s],[y*x*C+z*s,c+y*y*C,y*z*C-x*s],[z*x*C-y*s,z*y*C+x*s,c+z*z*C]],np.float32)
def ik(a,t,l1,l2,pole):
    a=np.array(a,float); t=np.array(t,float); d=t-a; L=np.linalg.norm(d); 
    if L>(l1+l2)*.985: t=a+d/L*(l1+l2)*.985; d=t-a; L=np.linalg.norm(d)
    u=d/L; x=(l1*l1-l2*l2+L*L)/(2*L); h=np.sqrt(max(l1*l1-x*x,0)); w=np.array(pole,float); w=w-u*(w@u); w/=np.linalg.norm(w)
    return a+u*x+w*h,t
def grid(f,lo,hi,h):
    lo=np.array(lo,float); n=np.ceil((np.array(hi,float)-lo)/h).astype(int)+1; out=np.empty(n,np.float32)
    ys,zs=np.meshgrid(np.arange(n[1]),np.arange(n[2]),indexing='ij'); B=max(1,int(300000/(n[1]*n[2])))
    for i in range(0,n[0],B):
        ix=np.arange(i,min(n[0],i+B)); P=np.empty((len(ix),)+ys.shape+(3,),np.float32); P[...,0]=(lo[0]+ix*h)[:,None,None]; P[...,1]=lo[1]+ys*h; P[...,2]=lo[2]+zs*h
        out[i:i+B]=f(P.reshape(-1,3)).reshape(P.shape[:3])
    return out,lo
def mesh(f,h,B=2.6):
    # 1) gros grain pour trouver la boîte, 2) grain fin
    H=.05; g,lo=grid(f,(-B/2,-B/2,-.1),(B/2,B/2,2.6),H); w=np.argwhere(g<H*1.6)
    if not len(w): return None
    a=lo+(w.min(0)-1)*H; b=lo+(w.max(0)+1)*H; h=max(h,((np.prod(b-a))/2.4e7)**(1/3))
    g,lo=grid(f,a,b,h)
    if g.min()>=0 or g.max()<=0: return None
    v,t,_,_=marching_cubes(g,0,spacing=(h,)*3); return (v+lo).astype(np.float32),t[:,::-1].copy()
