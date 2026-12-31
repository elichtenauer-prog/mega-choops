"""Les quatre héros sculptés, debout bras le long du corps, sur le squelette du jeu (mesures de heros-vivants.js).
Repère : x = droite de l'image, y = arrière, z = haut. Le jeu utilise (-x, z, y)."""
from leo import *
P9=dict(teal='2f6970',teal2='21454c',orange='c05a28',olive='62623f',cream='c4b28d',tan='957a50',skin='c98d68',leather='5b361f',leather2='3e2412',cyan='ffb050',pack='654a2e',sole='7b6d57',hair='3b2415',metal='a9adb2',dust='a08a66',lip='9a5a48',blush='c4764f')
class Repos(Leo):
    def __init__(s,pal={},**k):
        o=dict(R=.132,leg=.885,torso=.545,sw=.208,hw=.098,arm=.585,ar=.047,lr=.071,hand=.052,foot=.165,cw=.172,cd=.114,ww=.132,neck=.0,eye=.2,jaw=.95,fold=1.9,hair=1.1,pad=.95); o.update(k); s.o=dict(BASE,**o); o=s.o
        s.c={a:hexa(b) for a,b in {**PAL,**P9,**pal}.items()}; s.hz=.96; s.cz=1.505; s.H=A(0,-.012,1.716); s.M=np.eye(3,dtype=np.float32)
        s.hip=[A(-.089,0,.955),A(.089,0,.955)]; s.kn=[A(-.091,-.010,.53),A(.091,-.010,.53)]; s.ank=[A(-.093,.012,.085),A(.093,.012,.085)]; s.fd=[nrm((-.10,-1,0)),nrm((.10,-1,0))]
        s.sh=[A(-.200,.004,1.462),A(.200,.004,1.462)]; s.V=1; s.el=[s.ecarte(A(k*.212,.008,1.165),k) for k in(-1,1)]; s.wr=[s.ecarte(A(k*.215,.0,.885),k) for k in(-1,1)]
    EC=.62; SH=(.200,1.462)     # les bras sont sculptés écartés, le jeu les ramène le long du corps (heros-sculptes.js)
    def ecarte(s,p,k,a=None):
        a=k*(s.EC if a is None else a); X=p[...,0]-k*s.SH[0]; Z=p[...,2]-s.SH[1]; q=np.array(p,np.float32); q[...,0]=k*s.SH[0]+X*np.cos(a)-Z*np.sin(a); q[...,2]=s.SH[1]+X*np.sin(a)+Z*np.cos(a); return q
    def vert(s,p): return np.where(p[:,:1]>0,s.ecarte(p,1,-s.EC),s.ecarte(p,-1,-s.EC))
    def vm(s,p): k=np.where(p[:,0]>0,1,-1); q=s.vert(p); return np.stack([q[:,0]*k,q[:,1],q[:,2]],-1)     # un seul bras, le long du corps
    def main(s,p,g=1.):          # une main ouverte, doigts vers le bas, pouce devant
        k=np.where(p[:,0]>0,1,-1); p=s.vert(p); m=np.stack([p[:,0]*k,p[:,1],p[:,2]],-1); X=.215; d=cone(m,(X,0,.92),(X,0,.876),.032*g,.030*g)
        d=sm(d,ell(m,(X,-.001,.842),(.019*g,.037*g,.043)),.014)
        for y,l in((-.030,.062),(-.0105,.071),(.0105,.067),(.030,.054)): d=sm(d,chain(m,A((X,y,.822),(X-.002,y*1.02,.822-l*.5),(X-.007,y*1.0,.822-l)),np.array([.0112,.0108,.0085])*g),.006)
        return sm(d,chain(m,A((X-.004,-.022,.862),(X-.010,-.047,.835),(X-.013,-.055,.806)),np.array([.015,.0135,.0095])*g),.012)
    def gloves(s,p): 
        d=s.main(p,1.10); k=np.where(p[:,0]>0,1,-1); p=s.vert(p); m=np.stack([p[:,0]*k,p[:,1],p[:,2]],-1); return sm(d,box(m,(.236,-.002,.838),(.006,.028,.022),.006),.006)
    def mainnue(s,p): return s.main(p,.97)
    def avantbras(s,p): p=s.vm(p); return sm(cone(p,A(.21,.008,1.22),A(.212,.008,1.11),.043,.045),cone(p,A(.212,.006,1.11),A(.215,0,.885),.045,.029),.03)
    def scarf(s,p):
        z=s.cz; d=ring(p,(0,.0,z+.028),nrm((.05,-.28,1)),.090,.037); d=sm(d,ring(p,(0,-.012,z+.076),nrm((-.10,-.12,1)),.077,.034),.012)
        a=np.arctan2(p[:,0],-p[:,1]); d=d+.0055*np.sin(a*4+p[:,2]*75+np.sin(a*3))+.002*np.sin(a*11-p[:,2]*50); d=sm(d,ell(p,(.052,-.088,z+.02),(.036,.03,.042)),.01)
        if s.o['su']:
            q=s.h(p); e=ell(q,(0,-.10,-.62),(.86,.95,.52)); e=np.maximum(e-.05,q[:,2]+.16+.16*np.abs(q[:,0])+.10*(q[:,1]+1)); e=e+.026*np.sin(q[:,2]*17+3*q[:,0]+2*np.sin(q[:,0]*4)); d=sm(d,e*s.o['R'],.02)
        return d
    def tail(s,p):               # le pan de l'écharpe, dans le dos à gauche
        t=np.linspace(0,1,12); C=np.stack([.085+.115*st(0,.5,t),.075+.055*st(0,.35,t)+.02*t,1.535-.46*t**1.1],-1).astype(np.float32)
        z=p[:,2]; u=np.interp(z,C[::-1,2],C[::-1,0]); v=np.interp(z,C[::-1,2],C[::-1,1]); w=.036+.022*st(1.5,1.12,z); x=p[:,0]-u
        e=np.stack([x,p[:,1]-v-.012*np.sin(x*70+z*9),np.abs(z-1.31)],-1); d=box(e,(0,0,0),(1,.0075,.225),.004); d=np.maximum(d,np.abs(x)-w); fr=1.085+.012*np.cos(x*230); return np.maximum(d,(fr-z)*.4)*.8
    def belt(s,p):
        z=p[:,2]-s.hz-.018; e=s.bas(p)-.013; return box(np.stack([e,z,z*0],-1),(0,0,0),(.010,.024,1),.006)
    def pocket(s,p):             # poches du blouson et poche de cuisse
        m=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); r=s.o['lr']; q=(m-A(.089+r*.93,.0,.77))@rot((0,1,0),-.06); d=box(q,(0,0,0),(.016,.050,.062),.012); return np.minimum(d,box(q,(.003,0,.045),(.018,.053,.022),.008))
    def armband(s,p):
        d=None
        for i in(0,1):
            u=nrm(s.el[i]-s.sh[i]); c=s.sh[i]+(s.el[i]-s.sh[i])*.52; e=np.abs((p-c)@u)-.024; x=s.jacket(p)-.004; e=np.maximum(np.abs(x)-.006,e); e=np.maximum(e,ln(p-c)-.1); d=e if d is None else np.minimum(d,e)
        return d
    def piping(s,p):             # le bord clair du blouson
        w=.030+.10*st(s.hz+.10,s.cz+.02,p[:,2])*s.o['cw']/.17; e=np.abs(np.abs(p[:,0])-w-.004)-.008; d=np.maximum(np.maximum(s.tors(p)-0.03,e),p[:,1]+.03); d=np.maximum(d,s.hz+.012-p[:,2]); return np.maximum(d,p[:,2]-s.cz-.0)
    def hem(s,p): d=np.maximum(s.tors(p)-0.024,np.abs(p[:,2]-s.hz-.045)-.026); w=.036; return np.maximum(d,np.minimum(w-np.abs(p[:,0]),-p[:,1]))
    def stripe(s,p): q=s.h(p); return np.maximum(np.abs(s.beanie(p)-.003)-.006,(np.abs(s.plan(q)-.42)-.055)*s.o['R'])
    def lensrim(s,p): return s.goggles(p)
    def padstrap(s,p):
        r=s.o['lr']; d=None
        for i in(0,1):
            for z in(-.030,.032): e=ring(p,s.kn[i]+A(0,0,z),(0,0,1),r*.955,.009,.011); d=e if d is None else np.minimum(d,e)
        return d
    # ---------- Maya
    def vis(s,p,z0,z1,g): return np.maximum(np.maximum(s.tors(p)-g,z0-p[:,2]),p[:,2]-z1)
    def gilet(s,p):
        d=s.tors(p)-.022+.003*noise(p,26); w=.055+.05*st(s.hz+.1,s.cz,p[:,2]); d=ss(d,np.maximum(np.abs(p[:,0])-w,p[:,1]+.02),.010); d=np.maximum(d,s.hz+.03-p[:,2]); d=np.maximum(d,p[:,2]-1.50)
        for i in(0,1): d=ss(d,cone(p,s.sh[i],s.el[i],.066,.062),.008)
        return d
    def giletpoches(s,p):
        d=None
        for z,h,w in((1.030,.034,.044),):
            x=np.abs(p[:,0])-.094; e=np.maximum(np.maximum(s.tors(p)-0.037,np.abs(x)-w),np.maximum(np.abs(p[:,2]-z)-h,p[:,1]+.02)); f=np.maximum(np.maximum(s.tors(p)-0.042,np.abs(x)-w-.003),np.maximum(np.abs(p[:,2]-z-h*.62)-h*.34,p[:,1]+.02)); e=np.minimum(e,f); d=e if d is None else np.minimum(d,e)
        return d-.002
    def chemise(s,p):            # manches retroussées
        a=s.o['ar']; d=s.tors(p)-.010+.003*noise(p,30); d=np.maximum(d,s.hz-.0-p[:,2]); 
        for i in(0,1): d=sm(d,cone(p,s.sh[i],s.sh[i]+(s.el[i]-s.sh[i])*.72,a*1.28,a*1.12)+s.fold(p,s.el[i]+A(0,0,.1),.10),.035)
        c=ring(p,(0,.006,s.cz+.004),nrm((0,-.35,1)),.072,.020,.030); return sm(d,np.maximum(c,-(p[:,1]+.060)),.02)
    def revers(s,p):
        a=s.o['ar']; d=None
        for i in(0,1): u=nrm(s.el[i]-s.sh[i]); b=s.sh[i]+(s.el[i]-s.sh[i])*.74; e=cyl(p,b-u*.026,b+u*.026,a*1.24,.012)+.002*noise(p,60); d=e if d is None else np.minimum(d,e)
        return d
    def chapeau(s,p):
        q=s.h(p); r=np.sqrt(q[:,0]**2+(q[:,1]-.12)**2); a=np.arctan2(q[:,0],-(q[:,1]-.12)); z=.52+.05*(q[:,1])+.22*np.sin(a)**2*st(1.0,1.9,r)-.05*st(1.2,1.9,r)
        br=np.maximum(np.abs(q[:,2]-z)-.035,r-1.86+.12*np.abs(np.sin(a))); c=ell(q,(0,.12,.55),(1.05,1.10,.92)); c=np.maximum(c,.50-q[:,2]); c=ss(c,ell(q,(0,.05,1.52),(.22,.85,.26)),.18); return sm(br,c,.10)*s.o['R']*.9
    def ruban(s,p): q=s.h(p); return np.maximum(np.abs(ell(q,(0,.12,.55),(1.05,1.10,.92))-.045)-.03,np.abs(q[:,2]-.68-.03*q[:,1])-.09)*s.o['R']
    def cheveuxlongs(s,p):       # mèches du visage, sous le chapeau
        q=s.h(p); d=np.maximum(ell(q,(0,.14,.10),(1.0,1.02,1.02)),np.maximum(-.02-q[:,1]*.95-(q[:,2]-.1)*.75,-q[:,2]-.75)); 
        for b in(-1,1):
            for a0,b0,c0,r in(((b*.55,-.78,.52),(b*.98,-.80,.25),(b*.93,-.55,-.55),.13),((b*.80,-.35,.45),(b*1.08,-.40,.0),(b*.90,-.30,-.95),.15),((b*.25,-.90,.52),(b*.62,-1.02,.42),(b*.86,-.72,.10),.12)): d=sm(d,horn(q,a0,b0,c0,r,.02),.05)
        return (d+.014*np.sin(np.arctan2(q[:,0],q[:,1])*30+q[:,2]*4))*s.o['R']
    def queue(s,p):              # queue de cheval
        q=s.h(p); P=A((0,.95,.20),(0,1.35,.10),(.02,1.52,-.45),(-.02,1.42,-1.15),(.02,1.50,-1.65)); d=chain(q,P,np.array([.16,.27,.30,.24,.05])); return (d+.03*np.sin(np.arctan2(q[:,0],q[:,1]-1.3)*9+q[:,2]*3))*s.o['R']
    def elastique(s,p): q=s.h(p); return ring(q,(0,1.17,.16),nrm((0,1,-.25)),.20,.085)*s.o['R']
    def foulard(s,p):
        z=s.cz; d=ring(p,(0,-.004,z+.030),nrm((0,-.34,1)),.084,.026); a=np.arctan2(p[:,0],-p[:,1]); d=d+.005*np.sin(a*8+p[:,2]*110); q=p-A(0,-.115,z-.035); t=np.maximum(np.abs(q[:,0])*1.0+(-q[:,2])*.62-.052,np.abs(q[:,1]-.2*q[:,2]+.010*np.sin(q[:,0]*80))-.010); t=np.maximum(t,q[:,2]-.05); return sm(d,t,.015)
    def montre(s,p): z=p[:,0]; p=s.vm(p); e=A(.215,0,.913); return np.maximum(np.minimum(ring(p,e,(0,0,1),.031,.006,.012),cyl(p,e+A(.030,0,0),e+A(.044,0,0),.017,.004)),-z)
    def gourde(s,p): return np.minimum(cyl(p,(-.185,.05,.86),(-.185,.05,.97),.040,.014),cyl(p,(-.185,.05,.97),(-.185,.05,.99),.018,.004))
    def plume(s,p): q=s.h(p); P=bez((.98,.25,.62),(1.25,.45,1.2),(1.15,.85,1.62),8); return (chain(q,P,np.array([.03,.07,.10,.11,.10,.08,.05,.01])))*s.o['R']
    # ---------- Nao
    def kimono(s,p):
        a=s.o['ar']; d=s.tors(p)-.016+.004*noise(p,28); d=np.maximum(d,.905-p[:,2]); d=sm(d,np.maximum(s.bas(p)-.022+.004*np.sin(np.arctan2(p[:,0],p[:,1])*12),np.maximum(p[:,2]-.99,.865-p[:,2])),.012)
        for i in(0,1): d=sm(d,cone(p,s.sh[i],s.el[i],a*1.30,a*1.14)+s.fold(p,s.el[i],.10),.035); d=sm(d,cone(p,s.el[i],s.el[i]+(s.wr[i]-s.el[i])*.2,a*1.16,a*1.10),.02)
        return d
    def col(s,c,v): return super().col(c,v)
    def croise(s,p):             # le col croisé
        e=np.abs(s.kimono(p)-.003)-.006; x=p[:,0]; z=p[:,2]; a=np.abs(x*.80+(z-1.27)*.52)-.020; return np.maximum(np.maximum(np.maximum(e,a),p[:,1]-.0),1.04-z)
    def croise2(s,p):
        e=np.abs(s.kimono(p)-.002)-.005; x=p[:,0]; z=p[:,2]; a=np.abs(-x*.80+(z-1.27)*.52)-.020; return np.maximum(np.maximum(np.maximum(e,a),p[:,1]-.0),1.27-z)
    def obi(s,p): z=p[:,2]; e=s.bas(p)-.024; t=s.tors(p)-.024; e=np.where(z>1.0,np.minimum(e,t),e); e=np.minimum(s.bas(p)-.022,t)-.010; return np.maximum(np.maximum(e,np.abs(z-1.0)-.048),-e-.02)+.0028*np.sin(z*190+p[:,0]*12)
    def noeud(s,p):
        d=ell(p,(.055,-.150,.995),(.032,.022,.026)); 
        for x,l in((.035,.17),(.075,.22)): q=p-A(x,-.146,.99-l/2); q=np.stack([q[:,0]+.012*np.sin(p[:,2]*20),q[:,1]+.02*q[:,2],q[:,2]],-1); d=sm(d,box(q,(0,0,0),(.019,.007,l/2),.005),.008)
        return d
    def bandesbras(s,p):
        p=s.vm(p); e=cone(p,A(.212,.006,1.125),A(.215,0,.897),.061,.040); t=(p[:,2]+.25*p[:,0]+.12*p[:,1])*42; f=t-np.floor(t); return np.maximum(e-.004*f,np.maximum(p[:,2]-1.125,.900-p[:,2]))
    def bandesjambes(s,p):
        d=None
        for i in(0,1): e=cone(p,s.kn[i]-A(0,0,.10),s.ank[i]+A(0,0,.06),.086,.074); t=(p[:,2]+.22*(p[:,0]-s.kn[i][0])+.15*p[:,1])*26; f=t-np.floor(t); e=np.maximum(e-.005*f,np.maximum(p[:,2]-.43,.135-p[:,2])); d=e if d is None else np.minimum(d,e)
        return d
    def bandeau(s,p): q=s.h(p); return np.maximum(np.abs(ell(q,(0,.08,.12),(.99,1.02,1.02))-.02)-.035,np.abs(q[:,2]-.36-.05*q[:,1])-.115)*s.o['R']
    def plaque(s,p): q=s.h(p); return np.maximum(np.abs(ell(q,(0,.08,.12),(.99,1.02,1.02))-.065)-.03,np.maximum(np.maximum(np.abs(q[:,0])-.36,np.abs(q[:,2]-.40)-.085),q[:,1]))*s.o['R']
    def rubans(s,p):
        q=s.h(p); d=ell(q,(0,1.15,.42),(.16,.14,.13))
        for b,l in((-1,1.15),(1,1.4)): P=bez((b*.05,1.15,.42),(b*.25,1.45,.15),(b*.32,1.42,.42-l),9); t=np.linspace(0,1,9); d=sm(d,chain(q*A(1,1,1),P,.03+.07*t),.04)
        return d*s.o['R']
    def pointes(s,p):            # cheveux en pointes
        q=s.h(p); d=np.maximum(ell(q,(0,.12,.14),(1.0,1.02,1.03)),np.maximum(-.02-q[:,1]*.95-(q[:,2]-.1)*.75,-q[:,2]-.45)); r=np.random.RandomState(4)
        L=[(x,y) for y in(-.55,-.15,.25,.65) for x in(-.62,-.22,.2,.6)]
        for x,y in L:
            z=.12+1.0*np.sqrt(max(.05,1-(x/1.02)**2-((y-.12)/1.04)**2)); b=A(x*1.12,y+.12,z+.16); c=A(x*1.45+r.uniform(-.1,.1),y+.52+r.uniform(-.1,.15),z+.38+r.uniform(-.08,.1)); d=sm(d,horn(q,(x,y,z-.1),b,c,.24,.015),.06)
        for x,y,z in((-.5,.95,.3),(0,1.05,.3),(.5,.95,.3),(-.35,1.0,-.1),(.35,1.0,-.1)): d=sm(d,horn(q,(x,y,z),(x*1.15,y+.22,z+.02),(x*1.2,y+.45,z-.22),.24,.015),.06)
        for a,b,c in(((-.35,-.80,.55),(-.45,-1.08,.42),(-.62,-1.0,.10)),((.10,-.86,.56),(-.02,-1.14,.44),(-.20,-1.08,.14)),((.50,-.72,.55),(.55,-1.0,.44),(.66,-.90,.10))): d=sm(d,horn(q,a,b,c,.17,.015),.04)
        for b in(-1,1): d=sm(d,horn(q,(b*.86,-.30,.40),(b*1.04,-.42,.1),(b*.96,-.46,-.32),.14,.015),.05)
        return (d+.010*np.sin(np.arctan2(q[:,0],q[:,1])*30+q[:,2]*6))*s.o['R']
    def masque(s,p): q=s.h(p); d,m=s.crane(q); d=sm(d,ell(q,(0,-.93,-.17),(.10,.13,.10)),.14); d=sm(d,ell(q,(.02,-.80,-.68),(.17,.12,.08)),.12); e=d-.07; e=np.maximum(e,q[:,2]+.17+.10*np.abs(q[:,0])-.0*q[:,1]); e=e*s.o['R']; n=s.cone_cou(p)-.010; n=np.maximum(n-.004,p[:,2]-1.64); return sm(e,n,.02)+.0022*np.sin(q[:,2]*24+q[:,0]*3)
    def sabres(s,p):
        d=None
        for b in(-1,1): u=nrm((b*.56,0,.83)); c=A(0,.172+(.03 if b>0 else 0),1.27); e=p-c; t=e@u; w=e-t[:,None]*u; x=np.sqrt((w[:,0]**2+w[:,2]**2)+(w[:,1]*1.7)**2)-.021; f=np.maximum(x,np.abs(t+.08)-.24); d=f if d is None else np.minimum(d,f)
        return d
    def gardes(s,p):
        d=None
        for b in(-1,1): u=nrm((b*.56,0,.83)); c=A(0,.172+(.03 if b>0 else 0),1.27); f=cyl(p,c+u*.164,c+u*.176,.036,.004); f=np.minimum(f,cyl(p,c-u*.325,c-u*.305,.026,.004)); d=f if d is None else np.minimum(d,f)
        return d
    def poignees(s,p):
        d=None
        for b in(-1,1): u=nrm((b*.56,0,.83)); c=A(0,.172+(.03 if b>0 else 0),1.27); t=(p-c)@u; f=cone(p,c+u*.18,c+u*.315,.0165,.0155)-.002*np.abs(np.sin(t*170)); d=f if d is None else np.minimum(d,f)
        return d
    def baudrier(s,p): x,z=p[:,0],p[:,2]; e=s.tors(p)-0.035; a=np.minimum(np.abs(x*.83-(z-1.27)*.56),np.abs(x*.83+(z-1.27)*.56))-.017; return np.maximum(np.maximum(e,a),.02-p[:,1])
    def tabi(s,p):
        d=s.boots(p); return np.maximum(d,p[:,2]-.17)
    # ---------- Zoé
    def pull(s,p):
        d=s.jacketplein(p); return d+.0016*np.sin(p[:,2]*260)*0
    def jacketplein(s,p):
        a=s.o['ar']; d=s.tors(p)-.013+.004*noise(p,28)
        for i in(0,1): d=sm(d,cone(p,s.sh[i],s.el[i],a*1.34,a*1.14)+s.fold(p,s.el[i],.10),.035); f=s.wr[i]+(s.el[i]-s.wr[i])*.26; d=sm(d,cone(p,s.el[i],f,a*1.12,a*1.05)+s.fold(p,s.el[i]-A(0,0,.08),.09),.02)
        c=ring(p,(0,.0,s.cz+.03),nrm((0,-.2,1)),.066,.022); return np.maximum(sm(d,c,.02),.97-p[:,2])
    def salopette(s,p):
        d=s.trousers(p)-.002; x,z=p[:,0],p[:,2]; e=np.minimum(s.tors(p)-.022,s.bas(p)-.010); h=1.06+.27*(1-st(.085,.135,np.abs(x)))*(p[:,1]<0); d2=np.maximum(np.maximum(e,z-h),.93-z); d=sm(d,d2,.012)
        for sx in(-1,1): X=x-sx*(.092+.03*(p[:,1]>0)*st(1.42,1.05,z)*-1); b=np.maximum(np.maximum(s.tors(p)-0.029,np.abs(X)-.019),1.05-z); b=np.maximum(b,p[:,2]-1.53); d=np.minimum(d,b)
        return d
    def bavette(s,p): x,z=p[:,0],p[:,2]; d=np.maximum(np.maximum(s.tors(p)-0.036,np.abs(x)-.062),np.maximum(np.abs(z-1.215)-.048,p[:,1]+.02)); return d-.002
    def boutons(s,p): 
        m=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); X=.092; lo,hi=-.4,0
        for _ in range(16):
            y=(lo+hi)/2; v=s.tors(A([X,y,1.305]).reshape(1,3))[0]>.030; lo,hi=(y,hi) if v else (lo,y)
        return np.minimum(cyl(m,(X,lo-.004,1.305),(X,lo+.010,1.305),.014,.004),ring(m,(X,lo-.002,1.335),(0,1,0),.017,.004))
    def ourlets(s,p):
        d=None
        for i in(0,1): c=s.ank[i]+(s.kn[i]-s.ank[i])*.36; e=cyl(p,c-A(0,0,.034),c+A(0,0,.034),.081,.014)+.002*noise(p,50); d=e if d is None else np.minimum(d,e)
        return d
    def outils(s,p):
        d=None
        for x,y in((-.150,-.060),(.150,-.055),(.172,.02)): e=box(p,(x,y,.905),(.028,.026,.050),.010); d=e if d is None else np.minimum(d,e)
        return d
    def cle(s,p):
        d=np.minimum(cyl(p,(-.152,-.062,.93),(-.152,-.062,1.01),.007,.002),box(p,(-.152,-.062,1.018),(.017,.007,.014),.004)); d=ss(d,box(p,(-.152,-.062,1.032),(.007,.03,.013),.002),.002); return np.minimum(d,cyl(p,(.172,.02,.93),(.172,.02,1.0),.008,.002))
    def tournevis(s,p): return cyl(p,(.150,-.058,.94),(.150,-.058,1.015),.012,.006)
    def chignons(s,p):
        q=s.h(p); d=np.maximum(ell(q,(0,.12,.13),(1.0,1.02,1.02)),np.maximum(-.10-q[:,1]*.95-(q[:,2]-.1)*.85,-q[:,2]-.50)); d=d+.012*np.sin(np.arctan2(q[:,0],q[:,1])*30)
        for b in(-1,1): c=A(b*.62,.28,1.10); e=sph(q,c,.40)+.05*noise(q,14,b)+.03*noise(q,27); d=sm(d,e,.06); d=sm(d,horn(q,(b*.66,-.62,.45),(b*.98,-.80,.20),(b*.92,-.70,-.25),.10,.02),.05); d=sm(d,horn(q,(b*.15,-.86,.55),(b*.45,-1.05,.55),(b*.78,-.80,.30),.12,.03),.05)
        return d*s.o['R']
    def liens(s,p): q=s.h(p); return np.minimum(*[ring(q,(b*.52,.25,.86),nrm((b*.45,.08,.9)),.24,.07) for b in(-1,1)])*s.o['R']
    def antenne(s,p): return cyl(p,(-.09,.20,1.42),(-.09,.21,1.70),.004,.001)
    def ampoule(s,p): return sph(p,(-.09,.21,1.71),.017)
    def yeux(s,p): return np.minimum(*[sph(s.h(p),e,r) for e,r in s.eyes()])*s.o['R']
    def cyeux(s,p):
        q=s.h(p); c=np.tile(s.c['white']*.92,(len(p),1))
        for (e,r),b in zip(s.eyes(),(-1,1)):
            g=nrm((-e[0]*.10,-1,-.02)); v=q-e; n=ln(v)+1e-6; a=np.arccos(np.clip((v@g)/n,-1,1)); w=np.abs(q[:,0]-e[0])<r*1.1; i=s.o['iris']; k=st(i+.05,i-.03,a)[:,None]; ir=s.c['iris']*np.clip(1.15-1.6*v[:,2:3]/r,0,2)*(1-.6*st(i-.14,i,a)[:,None]); C=c*(1-k)+ir*k; k=st(i*.5+.04,i*.5-.04,a)[:,None]; C=C*(1-k)+s.c['dark']*.2*k; h=nrm((-.22,-1,.26)); k=st(.17,.09,np.arccos(np.clip((v@h)/n,-1,1)))[:,None]; C=C*(1-k)+k; c=np.where(w[:,None],C,c)
        return c.astype(np.float32)
    # ---------- l'armure (teintée dans le jeu : fer, or, diamant...)
    def combi(s,p):
        a=s.o['ar']; d=s.tors(p)-.010+.002*noise(p,40); m=s.vm(p); arm=np.minimum(cone(m,A(.200,.004,1.462),A(.212,.008,1.165),a*1.16,a*1.04),cone(m,A(.212,.008,1.165),A(.215,0,.90),a*1.04,a*.80)); return np.maximum(sm(d,arm,.03),.98-p[:,2])
    def jambieres(s,p): return s.trousers(p)+.006
    def lame(s,e,h,l,r=.004): return box(np.stack([e,h,h*0],-1),(0,0,0),(r*1.6,l,1),r)      # plaque posée à e de la surface, hauteur h
    def cuirasse(s,p):
        x=np.abs(p[:,0]); z=p[:,2]; f=st(.02,-.06,p[:,1]); t=s.tors(p); t=t-.012*f*np.exp(-((x-.070)/.055)**2-((z-1.36)/.07)**2)-.006*f*np.exp(-(x/.012)**2)*st(1.12,1.2,z)
        e=t-.034; d=np.maximum(e,1.115+.03*f*(1-np.minimum(x/.12,1))*-1-z); d=np.maximum(d,z-1.515+.25*np.maximum(0,.10-x)); d=ss(d,cone(s.vm(p),A(.200,.004,1.50),A(.21,.004,1.30),.064,.060),.008); return d+.0035*np.exp(-((z-1.285+.10*x)/.004)**2)*f
    def abdo(s,p):
        d=None
        for i,z0 in enumerate((1.10,1.055,1.012)): e=np.minimum(s.tors(p),s.bas(p)+.004)-(.027-.003*i); e=np.maximum(e-(p[:,2]-z0)*-.10,np.abs(p[:,2]-z0)-.026); d=e if d is None else np.minimum(d,e)
        return d
    def bordcuir(s,p): x=np.abs(p[:,0]); z=p[:,2]; f=st(.02,-.06,p[:,1]); zb=1.127-.03*f*(1-np.minimum(x/.12,1)); return np.maximum(s.tors(p)-.040,np.abs(z-zb)-.010)
    def gorget(s,p): z=s.cz; d=np.minimum(ring(p,(0,.0,z+.020),nrm((0,-.2,1)),.084,.013,.024),ring(p,(0,.0,z+.058),nrm((0,-.14,1)),.074,.011,.022)); return d
    def epaules(s,p):
        q=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); d=None
        for i,(c,r) in enumerate((((.206,0,1.470),(.094,.092,.074)),((.232,0,1.432),(.088,.086,.066)),((.254,0,1.394),(.080,.080,.060)))):
            e=ell(q,c,r); u=nrm((.80,0,-.60)); h=(q-A(*c))@u; e=np.maximum(e,.012-h*0-(q[:,2]-c[2])*.9-(q[:,0]-c[0])*.55-.03); e=np.maximum(e,h-.052-.012*i*0); d=e if d is None else np.minimum(d,e)
        return d
    def bordepaule(s,p):
        q=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); u=nrm((.80,0,-.60)); d=None
        for c,r in(((.206,0,1.470),(.094,.092,.074)),((.254,0,1.394),(.080,.080,.060))): h=(q-A(*c))@u; e=np.maximum(np.abs(ell(q,c,r)-.002)-.005,np.abs(h-.044)-.008); d=e if d is None else np.minimum(d,e)
        return d
    def brassard(s,p):
        m=s.vm(p); z=m[:,2]; a=np.maximum(cone(m,A(.2065,.006,1.36),A(.211,.008,1.24),.0665,.0615),np.abs(z-1.292)-.052)
        g=cone(m,A(.212,.006,1.10),A(.215,0,.925),.066,.046)-.010*st(1.06,1.10,z); g=np.maximum(g,np.abs(z-1.005)-.092); c=ell(m,(.216,.030,1.165),(.058,.052,.050)); c=sm(c,ell(m,(.216,.060,1.165),(.020,.040,.034)),.02); return np.minimum(np.minimum(a,g),c)+.0025*np.exp(-((m[:,0]-.215)/.004)**2)*(m[:,1]<0)
    def bordbras(s,p):
        m=s.vm(p); d=None
        for z,r in((1.342,.0685),(1.243,.0645),(1.092,.0760),(.918,.0490)): e=ring(m,(.2115+(.003 if z<1.1 else 0),.005 if z>1 else .001,z),(0,0,1),r,.0055,.009); d=e if d is None else np.minimum(d,e)
        return d
    def gantelet(s,p):
        d=None; m=s.vm(p)
        for i in range(3): e=box(m,(.238-.002*i,-.002,.862-.024*i),(.007,.034-.002*i,.015),.005); d=e if d is None else np.minimum(d,e)
        for y in(-.030,-.0105,.0105,.030): d=np.minimum(d,ell(m,(.224,y,.806),(.010,.0095,.016)))
        return d
    def tassettes(s,p):
        q=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); a=np.arctan2(q[:,0],-q[:,1]); e=s.bas(p)-.030-.10*np.maximum(0,.945-p[:,2]); d=None
        for c,w,l in((.62,.42,.150),(1.65,.44,.135),(2.60,.36,.12)): k=np.abs(a-c)*.15-w*.15*(1-.35*st(.90,.79,p[:,2])); f=np.maximum(np.maximum(np.abs(e)-.007,k),np.maximum(p[:,2]-.955,.955-l-p[:,2]+.35*np.abs(a-c)*.15)); f=f*.8; d=f if d is None else np.minimum(d,f)
        return d
    def cuissards(s,p):
        r=s.o['lr']; d=None
        for i in(0,1):
            e=cone(p,s.hip[i]-A(0,0,.02),s.kn[i],r*1.12,r*.88)-.013; e=np.maximum(e,np.abs(p[:,2]-.690)-.085); g=cone(p,s.kn[i]-A(0,0,.02),s.ank[i]+A(0,0,.05),r*1.16,r*.78)-.012*st(-.02,.05,p[:,1])*np.exp(-((p[:,2]-.40)/.07)**2); g=np.maximum(g,np.maximum(p[:,2]-.475,.155-p[:,2])); g=g+.003*np.exp(-((p[:,0]-s.kn[i][0])/.004)**2)*(p[:,1]<0)
            k=ell(p,s.kn[i]+A(0,-.040,.012),(.062,.056,.066)); k=sm(k,ell(p,s.kn[i]+A(0,-.020,.012),(.086,.030,.034)),.015); e=np.minimum(np.minimum(e,g),k); d=e if d is None else np.minimum(d,e)
        return d
    def bordjambes(s,p):
        r=s.o['lr']; d=None
        for i in(0,1):
            for z,q in((.770,r*1.04+.015),(.610,r*.94+.015),(.468,r*1.16),(.162,r*.80)): t=(z-.53)/.425 if z>.53 else 0; c=s.kn[i]+(s.hip[i]-s.kn[i])*t if z>.53 else s.kn[i]+(s.ank[i]-s.kn[i])*((.53-z)/.445); c=A(c[0],c[1],z); e=ring(p,c,(0,0,1),q,.006,.010); d=e if d is None else np.minimum(d,e)
        return d
    def solerets(s,p):
        F=s.o['foot']; d=s.boots(p)-.004; d=np.maximum(d,p[:,2]-.19); 
        for i in(0,1): q=s.pied(p,i); d=np.where(ln(q[:,:2]-A(0,F*.42))<F*.8,d-.0045*(((q[:,1]*28)%1.)),d)
        return d
    def gemme(s,p):
        q=p-A(0,s.gy(1.365)-.004,1.365); return (np.abs(q[:,0])+np.abs(q[:,2])*.85+np.abs(q[:,1])*1.1-.030)*.6
    def chaton(s,p):
        q=p-A(0,s.gy(1.365),1.365); d=(np.abs(q[:,0])+np.abs(q[:,2])*.85-.043)*.7; return np.maximum(d,np.abs(q[:,1])-.012)
    def gy(s,z):
        lo,hi=-.4,0
        for _ in range(16): m=(lo+hi)/2; v=s.cuirasse(A([.012,m,z]).reshape(1,3))[0]>0; lo,hi=(m,hi) if v else (lo,m)
        return lo
    def hz_(s,p): return p-A(0,-.004,1.722)
    def heaume(s,p):
        q=s.hz_(p); d=ell(q,(0,.004,.020),(.146,.158,.158)); d=sm(d,cone(q,(0,.0,-.02),(0,-.004,-.125),.128,.106),.05); d=np.maximum(d,-.150-q[:,2]-.10*q[:,1]); 
        a=np.abs(q[:,0]); v=np.maximum(np.abs(q[:,2]-.004-.10*a)-.017,q[:,1]+.02); d=ss(d,np.maximum(np.abs(d+.004)-.016,v),.004)      # la fente des yeux
        n=np.maximum(np.maximum(a-.012,q[:,1]+.02),np.abs(q[:,2]+.055)-.075); d=np.minimum(d,np.maximum(d-.012,n)); 
        for x in(.035,.055,.075):
            for z in(-.062,-.085): d=ss(d,np.maximum(np.sqrt((a-x)**2+((q[:,2]-z)*.9)**2)-.0055,q[:,1]+.03),.002)
        return d
    def fente_(s,p): q=s.hz_(p); a=np.abs(q[:,0]); d=ell(q,(0,.004,.020),(.140,.152,.152)); d=sm(d,cone(q,(0,.0,-.02),(0,-.004,-.125),.122,.100),.05); return np.maximum(d,np.maximum(np.abs(q[:,2]-.004-.10*a)-.022,q[:,1]+.03))
    def crete(s,p):
        q=s.hz_(p); e=ell(q,(0,.004,.020),(.146,.158,.158)); d=np.maximum(np.abs(q[:,0])-.0075,e-.030*st(-.17,-.02,q[:,1])-.004); d=np.maximum(d,.035-q[:,2]-.25*np.maximum(q[:,1],0)); b=np.maximum(np.abs(e-.003)-.006,np.abs(q[:,2]-.052-.10*np.abs(q[:,0])+.02*0)-.009); g=ell(np.stack([np.abs(q[:,0]),q[:,1],q[:,2]],-1),(.146,.01,.0),(.018,.030,.030)); return np.minimum(np.minimum(d,b),g)
