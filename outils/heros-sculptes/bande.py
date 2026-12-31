"""La bande choisie par Edouard le 31.12.2026 (images 1, 5, 6 et 7 de styles-heros/propositions-2) : Léo, Maya, Nao, Zoé. Les visages viennent de visages/N.png."""
from repos import *
import pathlib
from PIL import Image
from scipy.ndimage import map_coordinates
SX=.82      # la tête est plus étroite que haute ; cheveux, chapeaux et lunettes suivent
class Bande(Repos):
    def __init__(s,n,pal={},**k):
        super().__init__(pal,**k); d=pathlib.Path(__file__).parent/'visages'; v=np.load(d/f'{n}.npy'); s.c['skin']=v[:3]
        a=np.asarray(Image.open(d/f'{n}.png'),np.float32)/255; s.vis=np.concatenate([np.where(a[...,:3]<=.04045,a[...,:3]/12.92,((a[...,:3]+.055)/1.055)**2.4),a[...,3:]],-1)
    def ht(s,p): return ((p-s.H)@s.M)/s.o['R']*A(*s.o.get('gros',(1,1,1)))    # gros : tête un peu plus large sous les coiffures de la boutique
    def h(s,p): q=s.ht(p); q[:,0]/=SX; return q
    # ---------- tête
    def tete(s,q):
        m=np.concatenate([np.abs(q[:,:1]),q[:,1:]],-1); j=s.o['jaw']; f=s.o.get('fem',0)
        d=ell(q,(0,.16,.26),(.735,.93,.80)); d=sm(d,ell(q,(0,-.10,-.18),(.605,.72,.62)),.25)
        d=sm(d,ell(q,(0,-.50,-.74),(.25*j,.27,.185)),.26); d=sm(d,cone(m,(.47*j,-.02,-.42),(.15,-.52,-.80),.12,.10),.15); d=sm(d,sph(m,(.38,-.48,-.17),.19),.20)
        d=sm(d,cone(m,(.10,-.75,.13),(.44,-.60,.14),.06-.02*f,.05),.12); d=ss(d,ell(m,(.32,-.87,.0),(.19,.12,.095)),.10); d=sm(d,sph(m,(.32,-.595,.01),.158),.03)
        d=sm(d,cone(q,(0,-.75,.08),(0,-.97,-.25),.045,.066),.07); d=sm(d,ell(q,(0,-.97,-.275),(.080,.085,.070)),.04); d=sm(d,sph(m,(.085,-.875,-.295),.052),.035)
        d=sm(d,ell(q,(0,-.62,-.52),(.30,.20,.20)),.14); d=sm(d,ell(q,(0,-.805,-.495),(.21,.055,.036)),.035); return sm(d,ell(q,(0,-.80,-.565),(.17,.06,.042)),.035)
    def skin(s,p):
        q=s.ht(p); d=s.tete(q); m=np.concatenate([np.abs(q[:,:1]),q[:,1:]],-1); e=ell(m,(.75,.13,-.06),(.075,.17,.25)); e=ss(e,ell(m,(.835,.06,-.04),(.05,.10,.16)),.05); d=sm(d,e,.05)
        n=cone(p,(0,.012,s.cz-.05),(s.H[0],.012,s.H[2]-s.o['R']*.5),.056,.052); return sm(d*s.o['R'],n,.025)
    def cskin(s,p):
        q=s.ht(p); H,W=s.vis.shape[:2]; u=(q[:,0]+.8)/1.6*W-.5; v=(.55-q[:,2])/1.6*H-.5; c=np.stack([map_coordinates(s.vis[...,k],[v,u],order=1,mode='nearest') for k in range(4)],-1)
        w=(c[:,3]*st(-.12,-.34,q[:,1])*np.maximum(st(.56,.42,np.abs(q[:,0])),.9*st(-.12,.0,q[:,2])))[:,None]; pl=(c[:,:3].mean(1)/s.c['skin'].mean()); fro=st(.20,.34,np.abs(q[:,0]))*st(-.08,-.16,q[:,2]); k=np.where(pl>1.04,(1.04+(pl-1.04)*.2)/np.maximum(pl,.01),1.); c[:,:3]*=(1-fro+fro*k)[:,None]; b=np.tile(s.c['skin'],(len(p),1)); m=np.abs(q[:,0]); b=b*(1+A(.02,-.10,-.12)*np.exp(-((m-.78)**2+(q[:,1]-.1)**2)/.04)[:,None]); return (b*(1-w)+c[:,:3]*w).astype(np.float32)
    # ---------- cheveux
    def calotte(s,q,av=.42,bas=-.55): return np.maximum(ell(q,(0,.13,.16),(1.0,1.04,1.02)),np.maximum(-.05-q[:,1]*.95-(q[:,2]-av)*.95,-q[:,2]+bas+.0*q[:,1]))
    def stries(s,q,n=30,k=.013): return k*np.sin(np.arctan2(q[:,0],q[:,1]-.1)*n+q[:,2]*5+2*np.sin(q[:,2]*3))
    def meches(s,p):             # Léo : cheveux courts, balayés vers la droite de l'image
        q=s.h(p); d=s.calotte(q); r=np.random.RandomState(7)
        for y in(-.62,-.30,.05,.40,.72):
            for x in(-.66,-.30,.08,.46,.76):
                z=.16+1.02*np.sqrt(max(.02,1-(x/1.03)**2-((y-.13)/1.06)**2)); a,b=r.uniform(-.08,.08,2); d=sm(d,horn(q,(x,y,z-.10),(x-.20+a,y+.10,z+.20),(x-.52+a,y+.22+b,z+.12+a),.21,.02),.06)
        for a,b,c,w in(((-.20,-.80,.62),(-.42,-1.06,.56),(-.72,-.98,.28),.15),((.12,-.84,.64),(-.10,-1.12,.60),(-.40,-1.10,.36),.15),((.45,-.74,.62),(.40,-1.04,.60),(.14,-1.10,.40),.14),((.72,-.52,.56),(.86,-.80,.46),(.84,-.80,.16),.13)): d=sm(d,horn(q,a,b,c,w,.015),.05)
        for k in(-1,1):
            for a,b,c,w in(((.90,-.28,.36),(1.08,-.42,.12),(.98,-.46,-.22),.13),((.94,.30,.20),(1.14,.38,-.05),(1.10,.42,-.42),.18),((.80,.70,.10),(1.0,.92,-.15),(1.02,.92,-.56),.19),((.40,.98,.05),(.55,1.2,-.25),(.62,1.18,-.66),.20)): f=A(k,1,1); d=sm(d,horn(q,A(*a)*f,A(*b)*f,A(*c)*f,w,.02),.05)
        d=sm(d,horn(q,(0,1.05,.0),(0,1.28,-.3),(.05,1.22,-.70),.22,.02),.05); return s.degage(q,d+s.stries(q))*s.o['R']*SX
    def pointesn(s,p):           # Nao : grandes pointes noires vers l'arrière
        q=s.h(p); d=s.calotte(q,.45); r=np.random.RandomState(4)
        for y in(-.60,-.22,.18,.58):
            for x in(-.70,-.36,0,.36,.70):
                z=.14+1.02*np.sqrt(max(.02,1-(x/1.03)**2-((y-.13)/1.06)**2)); a,b=r.uniform(-.10,.10,2); d=sm(d,horn(q,(x,y,z-.12),(x*1.15+a,y+.02,z+.26),(x*1.55+a,y+.42+b,z+.52+b-.35*abs(x)),.25,.012),.06)
        for x,y,z in((-.85,.55,.35),(.85,.55,.35),(-.6,.95,.25),(0,1.08,.3),(.6,.95,.25),(-.35,1.05,-.15),(.35,1.05,-.15)): d=sm(d,horn(q,(x,y,z),(x*1.2,y+.24,z+.06),(x*1.42,y+.50,z-.06),.24,.012),.06)
        for a,b,c in(((-.30,-.84,.78),(-.36,-1.14,.66),(-.56,-1.10,.24)),((.02,-.88,.78),(-.04,-1.18,.68),(-.16,-1.16,.30)),((.34,-.82,.78),(.40,-1.12,.66),(.50,-1.08,.22))): d=sm(d,horn(q,a,b,c,.15,.012),.04)
        for k in(-1,1): d=sm(d,horn(q,(k*.92,-.30,.40),(k*1.08,-.46,.0),(k*.98,-.50,-.55),.14,.012),.05); d=sm(d,horn(q,(k*.92,.3,.0),(k*1.1,.42,-.3),(k*1.04,.40,-.70),.17,.015),.05)
        return (d+s.stries(q,34,.012))*s.o['R']*SX
    def bandeau(s,p): q=s.h(p); return np.maximum(np.abs(ell(q,(0,.10,.14),(1.0,1.05,1.02))-.035)-.035,np.abs(q[:,2]-.42-.05*q[:,1])-.135)*s.o['R']*SX
    def plaque(s,p):
        q=s.h(p); e=ell(q,(0,.10,.14),(1.0,1.05,1.02))-.085; x=np.maximum(np.abs(q[:,0])-.30,np.abs(q[:,2]-.37)-.105); d=np.maximum(np.maximum(np.abs(e)-.03,x),q[:,1]); return np.maximum(d,-np.maximum(x+.045,-(e+.0)))*s.o['R']*SX
    def longs(s,p):              # Maya : raie, mèches le long du visage, sous le chapeau
        q=s.h(p); d=np.maximum(ell(q,(0,.14,.12),(1.02,1.04,1.02)),np.maximum(-.02-.42*st(.55,.85,np.abs(q[:,0]))-q[:,1]*.95-(q[:,2]-.46)*.85,-q[:,2]-.80))
        for k in(-1,1):
            f=A(k,1,1)
            for a,b,c,w in(((.18,-.84,.78),(.70,-.98,.62),(.94,-.62,.02),.15),((.55,-.72,.66),(1.02,-.72,.36),(1.0,-.52,-.50),.15),((.90,-.30,.30),(1.14,-.36,-.2),(.98,-.42,-1.0),.14),((.95,.05,.20),(1.16,.05,-.4),(1.0,-.02,-1.05),.18)): d=sm(d,horn(q,A(*a)*f,A(*b)*f,A(*c)*f,w,.025),.05)
        d=sm(d,ell(q,(.35,.72,-.75),(.52,.34,.36)),.16); return (d+s.stries(q,36,.012))*s.o['R']*SX
    TR=((.045,.095,1.575),(.105,.060,1.530),(.128,-.050,1.500),(.108,-.135,1.430),(.098,-.158,1.330),(.096,-.160,1.235),(.098,-.158,1.165))
    def tresse(s,p):             # la tresse, devant sur l'épaule
        P=A(*Bande.TR).copy()
        if not hasattr(s,'_tr'): s._tr=[min(P[k,1],s.yb(P[k,0],P[k,2],s.gilet,0)-.030) for k in range(2,7)]
        P[2:7,1]=s._tr; P[2,1]=-.070; L=np.concatenate([[0],np.cumsum(ln(P[1:]-P[:-1]))]); n=13; d=None
        for i in range(n):
            t=L[-1]*i/(n-1); c=np.array([np.interp(t,L,P[:,k]) for k in range(3)],np.float32); u=nrm(np.array([np.interp(min(t+.02,L[-1]),L,P[:,k])-np.interp(max(t-.02,0),L,P[:,k]) for k in range(3)])); w=nrm(np.cross(u,(0,1,.1))); r=.034*(1-.38*i/n); k=1 if i%2 else -1
            e=cone(p,c+w*k*r*.52-u*r*.80,c-w*k*r*.18+u*r*.70,r*.74,r*.58); d=e if d is None else sm(d,e,.004)
        d=sm(d,horn(p,P[-1]+A(0,0,-.018),P[-1]+A(.004,-.004,-.05),P[-1]+A(-.004,.0,-.095),.017,.003),.006); return d+.0011*np.sin(p[:,0]*420+p[:,2]*160+p[:,1]*200)
    def elastique(s,p): s.tresse(p[:1]); return ring(p,A(Bande.TR[-1][0],s._tr[-1],Bande.TR[-1][2]-.012),(0,0,1),.014,.006)
    def chapeau(s,p):
        q=s.h(p); q=q-A(0,0,.10); r=np.sqrt(q[:,0]**2+((q[:,1]-.12)*.95)**2); a=np.arctan2(q[:,0],-(q[:,1]-.12)); z=.55+.06*q[:,1]+.26*np.sin(a)**2*st(1.0,1.95,r)-.14*st(1.15,1.95,r)*(np.cos(a)>0)*np.cos(a)
        b=np.maximum(np.abs(q[:,2]-z)-.032,r-1.88); c=ell(q,(0,.12,.62),(1.03,1.10,.86)); c=np.maximum(c,.52-q[:,2]); c=ss(c,ell(q,(0,.05,1.52),(.17,.80,.24)),.20); c=ss(c,ell(np.abs(q)*A(1,0,1)+q*A(0,1,0),(.62,-.80,1.35),(.24,.40,.28)),.20); return (sm(b,c,.10)+.010*noise(q,3.1))*s.o['R']*SX
    def ruban(s,p): q=s.h(p)-A(0,0,.10); return np.maximum(np.abs(ell(q,(0,.12,.62),(1.03,1.10,.86))-.045)-.03,np.abs(q[:,2]-.70-.03*q[:,1])-.085)*s.o['R']*SX
    def plume(s,p):
        q=s.h(p); t=np.clip((q[:,2]-.72)/1.05,0,1); cx=1.02+.30*t; cy=-.22+.30*t; w=.02+.17*np.clip(np.sin(np.pi*np.clip(t*.93+.07,0,1)),0,1)**.7; x=q[:,0]-cx; y=q[:,1]-cy; e=np.maximum(np.maximum(np.abs(y-.5*x*x)-w-.02*np.sin(q[:,2]*38+np.abs(y)*30),np.abs(x)-.022),np.maximum(.70-q[:,2],q[:,2]-1.80)); return np.minimum(e*.8,chain(q,A((1.02,-.22,.66),(1.17,-.07,1.2),(1.32,.08,1.72)),A(.035,.028,.012)))*s.o['R']*SX
    def boucles(s,p):            # Zoé : deux chignons bouclés et des mèches en ressort
        q=s.h(p); d=s.calotte(q,.44,-.5); d=d+.02*noise(q,17)+.012*noise(q,31)
        for b in(-1,1):
            e=sph(q,(b*.70,.28,1.12),.42)+.055*noise(q,13,b)+.035*noise(q,24); d=sm(d,e,.08)
            for x,y,z,l,r in((.90,-.50,.46,.98,.095),(1.0,-.16,.30,1.10,.115),(1.0,.14,.1,.80,.12)):
                t=np.linspace(0,1,26); P=np.stack([b*(x+.10*t+.085*np.sin(t*l*11+b)),y-.05*t+.085*np.cos(t*l*11),z-l*t],-1).astype(np.float32); d=sm(d,chain(q,P,r*(1-.45*t))+.012*noise(q,20),.03)
            for x,z in((.18,.80),(.42,.72)): d=sm(d,sph(q,(b*x,-.84,z),.14)+.03*noise(q,22,x),.05)
        return s.degage(q,d)*s.o['R']*SX
    def liens(s,p): q=s.h(p); return np.minimum(*[ring(q,(b*.56,.24,.88),nrm((b*.5,.08,.86)),.25,.07) for b in(-1,1)])*s.o['R']*SX
    # ---------- lunettes sur le front
    def degage(s,q,d):
        for c,n in s.gog(): h=(q-c)@n; d=np.maximum(d,-np.maximum(ln(q-c-n*h[:,None])-.25,-.02-h))
        return d
    def gog(s):
        r=[]
        for k in(-1,1): a=k*.40; n=nrm((np.sin(a),-np.cos(a),.42)); c=A(0,.12,.16)+n*A(1.03,1.07,1.04)*1.10; c[2]+=.20; r.append((c,n))
        return r
    def gstrap(s,p):
        q=s.h(p); e=ell(q,(0,.12,.16),(1.03,1.07,1.05))-.085; z=q[:,2]-.60+.16*(q[:,1]+.6); d=np.maximum(np.maximum(np.abs(e)-.03,np.abs(z)-.085),-(q[:,1]+.62)); return d*s.o['R']*SX
    def sangle2(s,p): return s.gstrap(p)
    def cercles(s,p):            # le métal autour des verres
        q=s.h(p); return np.minimum(*[ring(q,c+n*.09,n,.262,.045) for c,n in s.gog()])*s.o['R']*SX
    # ---------- Léo
    def blouson(s,p):
        a=s.o['ar']; d=s.tors(p)-.022+.0045*noise(p,24)+.002*noise(p,52); d=d+.004*np.sin(p[:,2]*70+3*np.sin(p[:,0]*22))*np.exp(-((p[:,2]-1.06)/.05)**2); d=np.maximum(d,s.hz+.045-p[:,2])
        for i in(0,1): d=sm(d,cone(p,s.sh[i],s.el[i],a*1.42,a*1.20)+s.fold(p,s.el[i],.11,1.2),.035); f=s.wr[i]+(s.el[i]-s.wr[i])*.24; d=sm(d,cone(p,s.el[i],f,a*1.20,a*1.14)+s.fold(p,s.el[i]-A(0,0,.08),.10,1.2)+s.fold(p,f,.05,.9),.02)
        return d
    def glissiere(s,p): x=np.abs(p[:,0]); return np.maximum(np.maximum(np.abs(s.blouson(p)-.001)-.0035,x-.0085+.002*np.sign(np.sin(p[:,2]*900))),np.maximum(p[:,1]+.02,1.0-p[:,2]))
    def pattes(s,p): x=np.abs(p[:,0]); return np.maximum(np.maximum(np.abs(s.blouson(p)-.002)-.004,np.abs(x-.020)-.0065),np.maximum(p[:,1]+.02,1.0-p[:,2]))
    def mouton(s,p):             # le col fourré
        z=s.cz; a=np.arctan2(p[:,0],-p[:,1]); d=ring(p,(0,.012,z+.012),nrm((0,-.42,1)),.108,.032); d=np.maximum(d,-(p[:,1]+.10)+-.01*0); 
        for b in(-1,1): d=sm(d,box((p-A(b*.062,-.112,z-.040))@rot((0,0,1),b*.45)@rot((0,1,0),b*.35),(0,0,0),(.036,.016,.048),.015),.02)
        return d+.0035*noise(p,95)+.0025*noise(p,170,2)
    def ourlet(s,p): z=p[:,2]; d=np.maximum(np.minimum(s.tors(p),s.bas(p)+.006)-.022,np.abs(z-1.005)-.027); return d+.0016*np.cos(np.arctan2(p[:,0],p[:,1])*70)
    def torsangle(s,p):          # sangle de poitrine
        e=np.abs(s.blouson(p)-.004)-.005; return np.maximum(np.maximum(e,np.abs(p[:,2]-1.285)-.013),np.maximum(p[:,1]+.02,np.abs(p[:,0])-.125))
    def yb(s,x,z,f,g):
        lo,hi=-.4,0
        for _ in range(16): m=(lo+hi)/2; v=f(A([x,m,z]).reshape(1,3))[0]>g; lo,hi=(m,hi) if v else (lo,m)
        return lo
    def torboucle(s,p): y=s.yb(0,1.285,s.blouson,.012); d=box(p,(0,y,1.285),(.025,.007,.020),.005); return ss(d,box(p,(0,y,1.285),(.014,.03,.010),.002),.003)
    def bretelles(s,p): x=np.abs(p[:,0]); e=np.abs(s.blouson(p)-.007)-.006; return np.maximum(np.maximum(e,np.abs(x-.112+.02*st(1.3,1.5,p[:,2]))-.019),1.09-p[:,2])
    def bretboucles(s,p):
        P=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); d=None
        for z in(1.215,1.355): y=s.yb(.110,z,s.blouson,.018); e=box(P,(.110,y,z),(.025,.006,.017),.004); e=ss(e,box(P,(.110,y,z),(.014,.03,.008),.002),.003); d=e if d is None else np.minimum(d,e)
        return d
    def sac(s,p):
        d=box(p,(0,.215,1.255),(.135,.085,.200),.055)+.005*noise(p,20); d=sm(d,box(p,(0,.300,1.175),(.085,.030,.075),.028),.012); m=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); d=sm(d,box(m,(.150,.215,1.14),(.030,.055,.075),.025),.012); return sm(d,box(p,(0,.225,1.44),(.125,.085,.030),.028),.015)
    def sacsangles(s,p):
        x=np.abs(p[:,0]); e=np.abs(s.sac(p)-.003)-.005; return np.maximum(np.maximum(e,np.minimum(np.abs(x-.062)-.011,np.maximum(np.abs(p[:,2]-1.33)-.010,.0+.0))),.17-p[:,1])
    def rouleau(s,p):
        z=1.515; y=.225; w=.185; r=np.sqrt((p[:,1]-y)**2+(p[:,2]-z)**2); a=np.arctan2(p[:,2]-z,p[:,1]-y); d=cyl(p,(-w,y,z),(w,y,z),.066,.022)+.003*noise(p,40); return d+.0045*np.sin(r*330+a)*(np.abs(p[:,0])>w-.02)
    def rouleausangles(s,p): return np.minimum(*[ring(p,(k*.085,.225,1.515),(1,0,0),.067,.005,.012) for k in(-1,1)])
    def pan2(s,p):               # deuxième pan de l'écharpe
        q=p-A(.055,.015,.05); return s.tail(q)
    def pantalon(s,p):
        r=s.o['lr']; d=s.trousers(p)-.003
        for i in(0,1): d=d+s.fold(p,s.kn[i]-A(0,0,.17),.09,1.3)+s.fold(p,s.kn[i]+A(0,0,.10),.10,.8)
        for i in(0,1): d=sm(d,ell(p,s.ank[i]+(s.kn[i]-s.ank[i])*.46,(r*1.16,r*1.18,.055)),.03)
        return s.ecart(p,d)
    def ecart(s,p,d): return ss(d,np.maximum(np.abs(p[:,0])-.007,p[:,2]-.70),.012)     # un jour entre les deux jambes
    def genoux(s,p):             # genouillères bombées, à rebord
        r=s.o['lr']; d=None
        for i in(0,1): c=s.kn[i]+A(0,-r*.60,0); e=ell(p,c,(r*.86,r*.62,r*1.12)); e=np.maximum(e,-(ell(p,c+A(0,r*.30,0),(r*.80,r*.70,r*1.2)))); a=np.sqrt(((p[:,0]-c[0])/(r*.86))**2+((p[:,2]-c[2])/(r*1.12))**2); e=e-.004*np.exp(-((a-.86)/.07)**2)+.002*np.exp(-((a-.72)/.03)**2); d=e if d is None else np.minimum(d,e)
        return d
    # ---------- Maya
    def treillis(s,p):           # rentré dans les bottes
        d=s.bas(p); r=s.o['lr']
        for i in(0,1):
            g=s.kn[i]-A(0,0,.085); e=cone(p,s.hip[i]-A(0,0,.02),s.kn[i],r*1.14,r*1.0)+s.fold(p,s.hip[i]-A(0,0,.10),.10,1.)+s.fold(p,s.kn[i]+A(0,0,.02),.10,1.2); e=sm(e,cone(p,s.kn[i],g,r*1.0,r*1.06)+s.fold(p,g,.06,1.4),.02); d=sm(d,e,.035)
        return s.ecart(p,np.maximum(d+.003*noise(p,26,4),.395-p[:,2]))
    def poches4(s,p):            # quatre poches à rabat, boutonnées
        m=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); g=s.gilet(p); d=None
        for z,h in((1.325,.036),(1.135,.046)):
            x=np.abs(m[:,0]-.098)-.034; e=np.maximum(np.maximum(np.abs(g-.004)-.011,x),np.abs(p[:,2]-z)-h); f=np.maximum(np.maximum(np.abs(g-.010)-.010,x-.004),np.abs(p[:,2]-z-h*.62)-.017-.10*np.clip(.034-np.abs(m[:,0]-.098),0,.03)); e=np.minimum(e,f); d=e if d is None else np.minimum(d,e)
        return np.maximum(d,p[:,1]+.02)
    def boutons4(s,p):
        m=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); d=None
        for z in(1.340,1.152): y=s.yb(.098,z,s.gilet,.020); e=ell(m,(.098,y,z),(.008,.005,.008)); d=e if d is None else np.minimum(d,e)
        return d
    def boutonne(s,p):           # patte et boutons de la chemise
        d=np.maximum(np.maximum(np.abs(s.chemise(p)-.001)-.004,np.abs(p[:,0])-.013),np.maximum(p[:,1]+.02,.99-p[:,2]))
        for z in(1.05,1.12,1.19,1.26): d=np.minimum(d,ell(p,(0,s.yb(0,z,s.chemise,.004),z),(.006,.004,.006)))
        return d
    def sacoche(s,p):
        q=(p-A(-.190,-.035,.875))@rot((0,0,1),-.95); d=box(q,(0,0,0),(.070,.030,.060),.016); return np.minimum(d,box(q,(0,-.008,.020),(.074,.030,.044),.014))
    def bandouliere(s,p):
        x,z=p[:,0],p[:,2]; e=np.minimum(s.gilet(p),s.tors(p)-.016); e=np.abs(e-.006)-.006; a=np.abs(x*.80-(z-1.23)*.60*1)-.013; e=np.maximum(np.maximum(e,a),.95-z); return np.maximum(e,z-1.52)
    def corde(s,p):
        d=None
        for i in range(5):
            c=A(.176+.006*(i%2),-.015-.004*i,.86-.006*i); q=(p-c)@rot((0,0,1),.15*i-.3); a=np.arctan2(q[:,2],q[:,1]); e=np.sqrt((np.sqrt((q[:,1]/.8)**2+(q[:,2]/1.15)**2)-.080)**2+q[:,0]**2)-.0085+.0018*np.sin(a*46+i); d=e*.85 if d is None else np.minimum(d,e*.85)
        return d
    def boussole(s,p): y=-s.o['cd']*.93-.034; c=A(0,y,s.hz+.018); return np.minimum(cyl(p,c+A(0,.008,0),c-A(0,.008,0),.031,.004),ring(p,c-A(0,.008,0),(0,1,0),.029,.004))
    def cadran(s,p): y=-s.o['cd']*.93-.034; c=A(0,y,s.hz+.018); return cyl(p,c,c-A(0,.0095,0),.024,.001)
    def bottes(s,p):             # hautes bottes lacées
        r=s.o['lr']; d=s.boots(p)
        for i in(0,1): e=cone(p,s.ank[i]+A(0,.004,.05),s.kn[i]-A(0,0,.10),.052,r*1.02)-.012*st(-.02,.06,p[:,1])*np.exp(-((p[:,2]-.36)/.08)**2)+s.fold(p,s.ank[i]+A(0,0,.09),.06,.9); e=np.maximum(e,p[:,2]-.415-.05*(p[:,1]<0)*np.exp(-((p[:,0]-s.kn[i][0])/.03)**2)); d=sm(d,e,.02)
        return d
    def bottecuir(s,p):
        d=None; r=s.o['lr']
        for i in(0,1):
            for z,k in((.395,1.07),(.30,1.06),(.155,.80)): c=s.ank[i]+(s.kn[i]-s.ank[i])*((z-.085)/.445); e=ring(p,(c[0],c[1]+.003,z),(0,0,1),r*k,.006,.012); d=e if d is None else np.minimum(d,e)
        return d
    def lacets(s,p):
        d=s.laces(p); r=s.o['lr']
        for i in(0,1):
            for j in range(7): z=.165+.032*j; c=s.ank[i]+(s.kn[i]-s.ank[i])*((z-.085)/.445); y=c[1]-(.048+(r*1.02-.050)*(z-.13)/.29)-.004; d=np.minimum(d,chain(p,A((c[0]-.018,y+.008,z),(c[0],y-.001,z+.012),(c[0]+.018,y+.008,z)),.0035)); d=np.minimum(d,chain(p,A((c[0]-.018,y+.008,z+.012),(c[0],y-.002,z),(c[0]+.018,y+.008,z+.012)),.0035))
        return d
    # ---------- Nao
    def basque(s,p):             # les pans du kimono, devant et derrière
        z=p[:,2]; t=np.clip((.97-z)/.36,0,1); a=np.arctan2(p[:,0],-p[:,1]); e=s.bas(p*A(1,1,0)+A(0,0,.955))-.020-.055*t-.006*t*np.sin(a*13+z*9); av=np.abs(a); w=.70-.20*t; b=np.pi-av; w2=.80-.18*t
        f=np.minimum((av-w)*.16,(b-w2)*.16); bas=.645+.05*np.abs(np.sin(a*2)); return np.maximum(np.maximum(np.abs(e)-.006,f),np.maximum(bas-z,z-.985))*.85
    def epaulettes(s,p):
        q=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); d=None
        for i,(c,r) in enumerate((((.215,0,1.455),(.078,.080,.060)),((.240,0,1.420),(.076,.076,.055)),((.262,0,1.384),(.072,.070,.050)))): e=ell(q,c,r); h=(q-A(*c))@nrm((.80,0,-.60)); e=np.maximum(np.maximum(e,-(e+.011)),h-.040); e=np.maximum(e,-.02-(q[:,0]-c[0])*.8-(q[:,2]-c[2])*.7); d=e if d is None else np.minimum(d,e)
        return d
    def sarouel(s,p):            # large, serré sous le genou
        d=s.bas(p); r=s.o['lr']
        for i in(0,1):
            g=s.kn[i]-A(0,0,.045); e=cone(p,s.hip[i]-A(0,0,.06),g,r*1.22,r*1.24)+s.fold(p,s.hip[i]-A(0,0,.10),.10,1.)+s.fold(p,g+A(0,0,.03),.11,1.9); e=sm(e,ell(p,g,(r*1.27,r*1.30,.080))+.004*np.sin(np.arctan2(p[:,0]-g[0],p[:,1]-g[1])*11),.03); d=sm(d,e,.04)
        return s.ecart(p,np.maximum(d+.003*noise(p,26,4),.405-p[:,2]))
    def bandesjambes(s,p):
        d=None
        for i in(0,1):
            e=cone(p,A(*s.kn[i][:2],.45),s.ank[i]+A(0,.004,.03),.074,.053)-.010*st(-.01,.05,p[:,1]-s.kn[i][1])*np.exp(-((p[:,2]-.33)/.08)**2); t=(p[:,2]+.22*(p[:,0]-s.kn[i][0])+.15*p[:,1])*26; f=t-np.floor(t); e=np.maximum(e-.005*f,np.maximum(p[:,2]-.45,.105-p[:,2])); d=e if d is None else np.minimum(d,e)
        return d
    # ---------- Zoé
    def noue(s,p):               # foulard noué
        z=s.cz; a=np.arctan2(p[:,0],-p[:,1]); d=ring(p,(0,.0,z+.022),nrm((.0,-.30,1)),.092,.034)+.006*np.sin(a*5+p[:,2]*80); d=sm(d,ring(p,(0,-.004,z+.058),nrm((0,-.18,1)),.078,.026),.012); c=A(.050,-.118,z-.004); d=sm(d,ell(p,c,(.024,.022,.024)),.008)
        for u in((.55,-.30,-.75),(1.0,-.15,-.10)): u=nrm(u); w=nrm(np.cross(u,(0,1,0))); q=p-c-u*.045; e=np.maximum(np.abs(q@u)-.045,np.maximum(np.abs(q@w)-.010-.24*np.clip(q@u+.045,0,1),np.abs(q@np.cross(u,w)+.008*np.sin((q@w)*90))-.006)); d=sm(d,e*.8,.008)
        return d
    def salopette(s,p):          # plus ample que celle du style 9
        d=super().salopette(p); r=s.o['lr']
        for i in(0,1): g=s.ank[i]+(s.kn[i]-s.ank[i])*.42; d=sm(d,cone(p,s.hip[i]-A(0,0,.10),s.kn[i],r*1.20,r*1.10)+s.fold(p,s.hip[i]-A(0,0,.12),.10,1.),.03); d=sm(d,cone(p,s.kn[i],g,r*1.10,r*1.12)+s.fold(p,s.kn[i]-A(0,0,.08),.10,1.6)+s.fold(p,g,.06,1.2),.03)
        return s.ecart(p,d)
    def pieces(s,p):             # les pièces cousues aux genoux
        d=None
        for i in(0,1): c=s.kn[i]+A(0,0,.015); x=np.maximum(np.abs(p[:,0]-c[0])-.045,np.abs(p[:,2]-c[2])-.060); e=np.maximum(np.maximum(np.abs(s.salopette(p)-.002)-.004,x),p[:,1]-c[1]); d=e if d is None else np.minimum(d,e)
        return d
    def gauche(s,p): return -p[:,0]      # négatif du côté du gant (x positif)
    def gant(s,p):               # le grand gant mécanique
        m=s.vm(p); z=m[:,2]; e=cone(m,A(.212,.006,1.135),A(.215,0,.935),.082,.066); e=np.maximum(e,np.abs(z-1.030)-.098); 
        for zz in(1.115,1.035,.955): e=np.maximum(e,-(np.abs(z-zz+.012)-.0022)-0*z-(.012+0*z)*(np.abs(cone(m,A(.212,.006,1.135),A(.215,0,.935),.082,.066))>.012))
        h=ell(m,(.220,0,.865),(.036,.052,.055)); d=np.minimum(e,h)
        for y in(-.040,-.013,.013,.039):
            for k,(z0,l,r) in enumerate(((.812,.020,.0165),(.774,.017,.0150),(.740,.015,.0135))): d=np.minimum(d,box(m,(.218-.007*k-.0*y,y*(1.04+.02*k),z0),(r,r*.86,l),.006))
        for k,(x,y,z0) in enumerate(((.204,-.062,.850),(.196,-.074,.815))): d=np.minimum(d,box(m@np.eye(3,dtype=np.float32),(x,y,z0),(.015,.014,.020),.006))
        return np.maximum(d,s.gauche(p))
    def gantjoints(s,p):
        m=s.vm(p); d=cone(m,A(.214,.002,.95),A(.218,0,.80),.040,.030)
        for y in(-.040,-.013,.013,.039): d=np.minimum(d,cone(m,A(.218,y,.83),A(.205,y*1.08,.735),.0105,.009))
        d=np.minimum(d,cone(m,A(.21,-.045,.88),A(.196,-.074,.80),.011,.010)); return np.maximum(d,s.gauche(p))
    def gantbords(s,p):
        m=s.vm(p); d=None
        for z,r in((1.128,.084),(1.030,.0775),(.938,.069)): e=ring(m,(.213,.004,z),(0,0,1),r,.006,.010); d=e if d is None else np.minimum(d,e)
        for a in np.linspace(0,2*np.pi,9)[:-1]:
            for z,r in((1.128,.090),(.938,.075)): d=np.minimum(d,sph(m,(.213+r*np.cos(a),.004+r*np.sin(a),z),.0055))
        return np.maximum(np.minimum(d,ring(m,(.252,0,.868),nrm((1,0,0)),.024,.006)),s.gauche(p))
    def gantcoeur(s,p): m=s.vm(p); return np.maximum(ell(m,(.250,0,.868),(.014,.020,.020)),s.gauche(p))
    def mainseule(s,p): return np.maximum(s.mainnue(p),-s.gauche(p))
    def cuffs(s,p): return s.cuff(p)
    def tresors(s,p): return s.outils(p)
