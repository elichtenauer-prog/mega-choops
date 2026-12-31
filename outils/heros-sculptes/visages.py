"""Prend les visages des images choisies (styles-heros/propositions-2) et les remet de face, sans leur lumière, pour les peindre sur les têtes sculptées.
usage : python visages.py <dossier avec h1.png h5.png h6.png h7.png>  -> visages/0..3.png (x -0,8..0,8 et z -1,05..0,55 en rayons de tête)"""
import sys,numpy as np,pathlib
from PIL import Image
from scipy.interpolate import RBFInterpolator
from scipy.ndimage import gaussian_filter,map_coordinates
N=['elo','eli','elt','elb','eri','ero','ert','erb','blo','bli','bri','bro','tip','wl','wr','base','ml','mr','lt','lb','chin','jl','jr','cl','cr','tl','tr','ll','lr']
T=dict(elo=(-.475,.02),eli=(-.165,-.01),elt=(-.32,.075),elb=(-.32,-.065),blo=(-.52,.16),bli=(-.11,.15),tip=(0,-.27),wl=(-.14,-.315),base=(0,-.35),ml=(-.255,-.50),lt=(0,-.475),lb=(0,-.585),chin=(0,-.92),jl=(-.53,-.50),cl=(-.625,-.25),tl=(-.65,0),ll=(-.34,-.78))
MI=dict(eri='eli',ero='elo',ert='elt',erb='elb',bri='bli',bro='blo',wr='wl',mr='ml',jr='jl',cr='cl',tr='tl',lr='ll')
for a,b in MI.items(): T[a]=(-T[b][0],T[b][1])
P={0:('h1.png',[(831.7,330),(877.5,325.8),(857.5,310.8),(851.7,332.5),(926.7,316.7),(972.5,303),(948,293.7),(946.7,315.8),(820.8,307.5),(882.5,301.7),(905.8,295),(980,281.7),(906.7,356.7),(884,366.7),(925.8,363),(905,369),(874,398),(950,382.5),(916.7,388),(916.7,402.5),(915,452.5),(834,399),(995,395),(819,358),(1006.7,358),(815,330),(998,330),(858,430),(960,426.7)]),
1:('h6.png',[(791.7,344),(834,341),(813,330),(813,349),(878,331.7),(921.7,312.5),(900,307.5),(901,327.5),(786.7,315),(833,313),(861,307.5),(919,291),(858,368),(841.7,378),(878,373),(860,385),(831.7,411),(903,395),(871.7,397.5),(868,426.7),(873,464),(804,408),(951.7,400),(789,366.7),(960,363),(784,333),(945,326.7),(831.7,442.5),(920,442.5)]),
2:('h5.png',[(844,459),(891.7,473),(866.7,456.7),(868,472.5),(942.5,469),(987.5,457.5),(965,454),(964,471),(838,440),(905.8,462.5),(930.8,463),(997.5,435),(913,526.7),(896,525),(934.7,525),(914,538),(882.5,554),(948,554),(915,553.7),(915,568),(915,608),(844,546.7),(988,545),(827.5,505),(999,505),(831,458),(1001,463),(873,583),(958,583)]),
3:('h7.png',[(820.8,352.5),(870.8,355),(846.7,335),(845,365),(919,346.7),(973,323),(946,314),(944,344),(810.8,324),(867.5,316),(900,307.5),(950,287.5),(900.8,380),(875,391),(923,384),(898,396.7),(864,419),(958,397.5),(915.8,403),(910,446.7),(913,481),(824,416.7),(992.5,415),(811.7,381.7),(1002.5,391.7),(809,356.7),(993,350),(851.7,450),(966.7,450)])}
S=640
def lin(c): return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def srgb(c): return np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055)
def st(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def faire(i,dos):
    f,p=P[i]; p=np.array(p,float); t=np.array([T[k] for k in N],float); im=lin(np.asarray(Image.open(pathlib.Path(dos)/f).convert('RGB'),np.float32)/255)
    # position de face : similitude vers le gabarit, puis symétrie
    z=p[:,0]-1j*p[:,1]; w=t[:,0]+1j*t[:,1]; zc,wc=z.mean(),w.mean(); a=(np.conj(z-zc)@(w-wc))/(np.abs(z-zc)**2).sum(); g=(z-zc)*a+wc; G={k:g[j] for j,k in enumerate(N)}
    c={}
    for k in N:
        m=MI.get(k) or next((x for x,y in MI.items() if y==k),k); v=(G[k]-np.conj(G[m]))/2; c[k]=np.array([v.real,v.imag])
    tr=(g.imag-np.array([c[k][1] for k in N])).mean(); C=[]
    for k,q in zip(N,t):
        lib=.75 if k in('elo','eli','elt','elb','eri','ero','ert','erb','blo','bli','bri','bro') else .45 if k in('ml','mr','lt','lb','wl','wr') else 0
        C.append(q*(1-lib)+c[k]*lib)
    C=np.array(C); R=RBFInterpolator(C,p,kernel='thin_plate_spline',smoothing=2e-4)
    X,Z=np.meshgrid(-.8+1.6*(np.arange(S)+.5)/S,.55-1.6*(np.arange(S)+.5)/S); Q=R(np.stack([X.ravel(),Z.ravel()],-1)); o=np.stack([map_coordinates(im[...,k],[Q[:,1],Q[:,0]],order=1,mode='nearest').reshape(S,S) for k in range(3)],-1)
    # masque du visage : sous les cheveux et les lunettes, jusqu'au menton
    D=dict(zip(N,C)); by=np.interp(np.abs(X),[abs(D['bli'][0]),abs(D['blo'][0])],[D['bli'][1],D['blo'][1]]); lar=np.interp(Z,[-1.0,-.94,-.88,-.78,-.65,-.50,-.25,0,.3],[.0,.14,.24,.34,.43,.51,.60,.62,.60])
    M=st(0,.12,lar-np.abs(X))*st(.13,.05,Z-by)
    # la lumière de l'image : moyenne douce de la peau, hors yeux, bouche et sourcils
    L=o.mean(-1); me=np.median(o[(M>.8)&(np.abs(X)<.45)&(Z<-.1)&(Z>-.42)],0); W=M*(L>.42*me.mean())*(L<2.2*me.mean()); 
    for ex,ez,rx,rz in((.32,0,.19,.10),(0,-.53,.31,.09)): W=W*(1-st(1.15,.9,np.sqrt(((np.abs(X)-ex)/rx)**2+((Z-ez)/rz)**2)))
    s=.10*S/1.6; B=np.stack([gaussian_filter(o[...,k]*W,s)+me[k]*2e-3 for k in range(3)],-1)/(gaussian_filter(W,s)+2e-3)[...,None]
    def hx(h): return lin(np.array([int(h[j:j+2],16)/255 for j in(0,2,4)]))
    peau=hx({0:'dea27e',1:'cf9a78',2:'d9a680',3:'8f5232'}[i]); 
    if i==2:      # Nao : l'image a deux lumières de couleur, on garde le relief et on remet une peau unie
        y=o.mean(-1,keepdims=True); o=y*(peau/peau.mean())*.85+o*.15; y=o.mean(-1); W=W*(y<1.7*np.median(y[M>.8])); f=lambda s:np.stack([gaussian_filter(o[...,k]*W,s)+peau[k]*2e-3 for k in range(3)],-1)/(gaussian_filter(W,s)+2e-3)[...,None]; B=f(.055*S/1.6)
        n=st(.17,.10,np.abs(X))*st(-.40,-.34,Z)*st(.12,.05,Z); o=o*(1-.55*n[...,None])+B*.55*n[...,None]
    k=np.clip(peau/B,.45,2.2)**.88; o=np.clip(o*k,0,1)
    im=np.concatenate([srgb(o),M[...,None]],-1); d=pathlib.Path(__file__).parent/'visages'; Image.fromarray((np.clip(im,0,1)*255+.5).astype(np.uint8)).save(d/f'{i}.png'); np.save(d/f'{i}.npy',np.concatenate([peau,C.ravel()]).astype(np.float32)); print(i,srgb(peau).round(2),{k:D[k].round(3).tolist() for k in('elt','elb','blo','bli','ml','lb')})
for i in P: faire(i,sys.argv[1])
