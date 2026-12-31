from sdf import *
def hexa(h): 
    c=np.array([int(h[i:i+2],16)/255 for i in (0,2,4)]); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4).astype(np.float32)
PAL=dict(skin='f0b98d',lip='b5553f',blush='ee8f6d',hair='6b3a1e',teal='1f8f92',teal2='15666d',orange='f27a21',cream='efdcb0',tan='d9a860',olive='69734a',olive2='4f5839',leather='7a4526',leather2='55301c',sole='e8dfcc',metal='c9ced6',gun='2c3a5e',cyan='63e6ff',white='f7f6f2',iris='2f86c9',dark='20140f',pack='8a5a34')
BASE=dict(R=.2,leg=.62,torso=.42,sw=.2,hw=.105,arm=.5,ar=.052,lr=.078,hand=.062,foot=.17,neck=.05,cw=.17,cd=.115,ww=.13,eye=.27,eh=.8,ex=.36,ez=.0,iris=.62,nose=1.,jaw=1.,gun=1.,hair=1.,fold=1.,tilt=.09,turn=.16,brow=1.,mouth=1.,rough=0.,det=1.,gz=0,gd=0,su=0,pad=1.,lid=0.)
class Leo:
    def __init__(s,pal={},**k):
        s.o=dict(BASE,**k); o=s.o; s.c={a:hexa(b) for a,b in dict(PAL,**pal).items()}
        R=o['R']; s.hz=.075+o['leg']; s.cz=s.hz+o['torso']; s.H=A(.0,-.015,s.cz+o['neck']+R*.93)
        s.M=rot((0,0,1),o['turn'])@rot((0,1,0),o['tilt'])@rot((1,0,0),.03)
        hw,sw,L=o['hw'],o['sw'],o['leg']
        s.hip=[A(-hw*.82,0,s.hz),A(hw*.82,0,s.hz)]
        fx=[-hw*1.75,hw*1.25]; fy=[-.07*L/.62,.03]
        s.ank=[A(fx[0],fy[0],.085),A(fx[1],fy[1],.085)]
        s.kn=[A(*ik(s.hip[i],s.ank[i],L*.515,L*.515,(-.35 if i==0 else .1,-1,0))[0]) for i in(0,1)]
        s.fd=[nrm((-.42,-1,0)),nrm((.3,-1,0))]
        sz=s.cz-.035; s.sh=[A(-sw,.0,sz),A(sw,.0,sz+.012)]; a=o['arm']/2
        g=A(-sw-.10*a/.25-.05,-.20*a/.25-.05,sz-.02+.02*a/.25)
        e,w=ik(s.sh[0],g,a,a*.95,(-.75,.25,-1)); s.el=[A(*e)]; s.wr=[A(*w)]
        g=A(max(o['ww'],hw)+.06,-.035,s.hz+.075); e,w=ik(s.sh[1],g,a,a*.95,(1,.55,-.1)); s.el.append(A(*e)); s.wr.append(A(*w))
        s.gf=nrm((-.30,-.20,.93)); s.gu=nrm(np.cross(s.gf,(0.35,-1,0.))); s.gu=nrm(np.cross(s.gu,s.gf)) # avant, dessus
        s.gs=np.cross(s.gf,s.gu); s.hg=s.wr[0]+nrm(s.wr[0]-s.el[0])*o['hand']*.95
    # ----- repères
    def h(s,p): return ((p-s.H)@s.M)/s.o['R']
    def hw_(s,q): return s.M@(np.asarray(q,np.float32)*s.o['R'])+s.H
    def g(s,p): q=p-s.hg; return np.stack([q@s.gs,q@s.gf,q@s.gu],-1)/(s.o['gun']*.9)
    # ----- tête
    def eyes(s):
        o=s.o; r=o['eye']; ex,ez=o['ex'],o['ez']; y=.08-.95*np.sqrt(max(0,1-(ex/.92)**2-((ez-.12)/.95)**2)); return [(A(k*ex,y+r*.70,ez),r) for k in(-1,1)]
    def crane(s,q):
        o=s.o; d=ell(q,(0,.08,.12),(.92,.95,.95)); d=sm(d,ell(q,(0,-.16,-.45),(.60*o['jaw'],.66,.48*o['jaw'])),.32)
        ax=np.abs(q[:,:1]); m=np.concatenate([ax,q[:,1:]],-1); return sm(d,sph(m,(.44,-.48,-.27),.30),.22),m
    def bouche(s,q):
        o=s.o; t=np.linspace(-1,1,11); x=t*.27*o['mouth']+.03; z=-.52+.085*t*t+.03*t; y=np.full(11,-.8)
        P=np.stack([x,y,z],-1); f=lambda Y:s.crane(np.stack([x,Y,z],-1).astype(np.float32))[0]
        lo,hi=np.full(11,-1.3),np.full(11,-.3)
        for _ in range(18): mi=(lo+hi)/2; v=f(mi)>0; lo=np.where(v,mi,lo); hi=np.where(v,hi,mi)
        P[:,1]=lo; return chain(q,P.astype(np.float32),.026*np.sqrt(np.maximum(1-t*t*.8,.0))+.004)
    def skin(s,p):
        q=s.h(p); o=s.o; d,m=s.crane(q); r=o['eye']; e=s.eyes()[1][0]
        d=sm(d,sph(m,e,r*1.13),.05)
        d=sm(d,ell(q,(0,-.93,-.17),(.115*o['nose'],.15*o['nose'],.10*o['nose'])),.09); d=sm(d,cone(q,(0,-.84,.10),(0,-.93,-.12),.05,.06),.12)
        ear=ell(m,(.93,.10,-.06),(.11,.20,.26)); ear=ss(ear,ell(m,(1.04,.02,-.04),(.06,.11,.16)),.05); d=sm(d,ear,.05)
        d=np.maximum(d,-s.fente(m)); d=ss(d,s.bouche(q),.03); d=sm(d,ell(q,(.02,-.80,-.68),(.16,.10,.06)),.10)
        d=np.minimum(d*o['R'],1e3); n=s.cone_cou(p); d=sm(d,n,.02)
        return d
    def fente(s,m): # ouverture des yeux
        o=s.o; r=o['eye']; e=s.eyes()[1][0]; x=(m[:,0]-e[0])/(r*.93); z=(m[:,2]-e[2]-.10*r*x)/(r*o['eh']); d=(np.sqrt(x*x+z*z)-1)*r*min(o['eh'],.9); d=np.maximum(d,(z-(.80-o['lid']))*r*o['eh']); return np.maximum(d,m[:,1]-e[1]+r*.15)
    def cone_cou(s,p): return cone(p,(0,.005,s.cz-.04),(s.H[0],.0,s.H[2]-s.o['R']*.6),.052*s.o['cw']/.17,.048*s.o['cw']/.17)
    def cskin(s,p):
        q=s.h(p); m=np.concatenate([np.abs(q[:,:1]),q[:,1:]],-1); c=np.tile(s.c['skin'],(len(p),1)); o=s.o
        def mx(c,b,k): return c+(b-c)*k[:,None]
        fr=(q[:,1]<-.2)
        c=mx(c,s.c['blush'],.55*np.exp(-(((m[:,0]-.52)/.2)**2+((q[:,2]+.27)/.14)**2))*fr); c=mx(c,s.c['blush'],.45*np.exp(-((q[:,0]/.13)**2+((q[:,2]+.17)/.11)**2))*fr); c=mx(c,s.c['blush'],.5*np.exp(-ln(m-A(1,.05,-.06))**2/.03))
        c=mx(c,s.c['lip']*.45,1-st(.0,.022,s.bouche(q))); f=s.fente(m); e=s.eyes()[1][0]; up=st(.30,.62,(m[:,2]-e[2])/(o['eye']*o['eh'])+.30*(m[:,0]-e[0])/o['eye'])*(q[:,1]<e[1]-o['eye']*.35)*(m[:,0]>e[0]-o['eye']*.8)
        c=mx(c,s.c['dark'],(1-st(.014,.030,f))*up); return c
    def hair(s,p):
        q=s.h(p); k=s.o['hair']; d=None
        T=[((-.10,-.86,.50),(-.22,-1.10,.42),(-.42,-1.04,.20),.15),((.16,-.86,.50),(.02,-1.12,.46),(-.16,-1.10,.24),.15),((.42,-.72,.50),(.42,-1.0,.44),(.26,-1.02,.24),.14),((-.40,-.74,.48),(-.62,-.92,.36),(-.70,-.78,.08),.14),((.62,-.55,.46),(.80,-.78,.36),(.80,-.66,.06),.13)]
        for b in(-1,1):
            T+=[((b*.82,-.25,.42),(b*1.02,-.38,.22),(b*.93,-.34,-.16),.13),((b*.88,.12,.40),(b*1.08,.16,.2),(b*1.02,.22,-.05),.14),((b*.82,.45,.35),(b*1.05,.62,.1),(b*.98,.60,-.28),.17),((b*.45,.85,.3),(b*.62,1.08,.0),(b*.62,1.0,-.40),.2)]
        T+=[((0,.95,.3),(0,1.18,0),(.06,1.06,-.48),.22)]
        for a,b,c,r in T:
            b=A(*b); c=b+(A(*c)-b)*k; e=horn(q,a,b,c,r,.012); d=e if d is None else sm(d,e,.035)
        d=sm(d,np.maximum(ell(q,(0,.12,.12),(.99,1.0,1.0)),np.maximum(-.05-q[:,1]*.9-(q[:,2]-.1)*.9,-q[:,2]-.25)),.05)
        d=d+.010*np.sin(np.arctan2(q[:,0],q[:,1])*34+q[:,2]*5)
        return d*s.o['R']
    def brow(s,p):
        q=s.h(p); m=np.concatenate([np.abs(q[:,:1]),q[:,1:]],-1); e=s.eyes()[1][0]; r=s.o['eye']; b=s.o['brow']; z=e[2]+r*1.12*max(s.o['eh'],.75)+.085; X=[e[0]-r*.85,e[0]-r*.1,e[0]+r*.95]; Z=[z-.05,z+.035,z-.03]
        B=bez((X[0],0,Z[0]),(X[1]*2-(X[0]+X[2])/2,0,Z[1]*2-(Z[0]+Z[2])/2),(X[2],0,Z[2]),8).astype(np.float32); t=np.linspace(0,1,8); lo,hi=np.full(8,-1.6),np.full(8,-.2)
        def F(Y): u=B.copy(); u[:,1]=Y; return np.minimum(s.crane(u)[0],sph(u,e,r*1.13))
        for _ in range(18): mi=(lo+hi)/2; v=F(mi)>0; lo=np.where(v,mi,lo); hi=np.where(v,hi,mi)
        B[:,1]=lo-.012; return chain(m,B,(.062-.035*t)*b)*s.o['R']
    # ----- bonnet et lunettes
    def ang(s,q): return np.arctan2(q[:,0],-q[:,1])
    def bon(s,q): return ell(q,(0,.10,.22),(1.03,1.05,1.06))
    def plan(s,q): return q[:,2]-.52+.24*(q[:,1]+.1)      # bas du bonnet, plus haut devant
    def beanie(s,p):
        q=s.h(p); d=sm(s.bon(q),ell(q,(.05,.30,1.0),(.62,.62,.40)),.35)+.010*s.o['det']*np.cos(s.ang(q)*26); d=np.maximum(d,-s.plan(q)); return d*s.o['R']
    def cbeanie(s,p):
        q=s.h(p); c=np.tile(s.c['teal'],(len(p),1)); k=(np.abs(s.plan(q)-.42)<.055)[:,None]; return np.where(k,s.c['orange'],c)
    def band(s,p):
        q=s.h(p); e=s.bon(q)-.035; z=s.plan(q)-.06; d=box(np.stack([e,z,z*0],-1),(0,0,0),(.075,.135,1),.065)+.013*s.o['det']*np.cos(s.ang(q)*48); return d*s.o['R']
    def pom(s,p): q=s.h(p); return (sph(q,(.08,.34,1.50),.25)+.035*s.o['det']*noise(q,26)+.02*s.o['det']*noise(q,47,3))*s.o['R']
    def gog(s):
        r=[]
        for k in(-1,1):
            a=k*.36; n=nrm((np.sin(a),-np.cos(a),.36)); c=A(0,.10,.22)+n*A(1.03,1.05,1.06)*1.12; c[2]+=.19
            if s.o['gd']: n=nrm((k*.30,-1,.0)); c=A(k*.37,-.80,.03)
            r.append((c,n))
        return r
    def goggles(s,p):
        q=s.h(p); d=None
        for c,n in s.gog():
            e=cyl(q,c-n*.10,c+n*.09,.31,.05); e=ss(e,cyl(q,c+n*.02,c+n*.3,.225),.03); d=e if d is None else np.minimum(d,e)
        (a,n),(b,m)=s.gog(); d=sm(d,cone(q,(a*.55+b*.45)+n*.02,(a*.45+b*.55)+m*.02,.07,.07),.05); return d*s.o['R']
    def lens(s,p):
        q=s.h(p); return np.minimum(*[ell(((q-c)@np.stack([nrm(np.cross(n,(0,0,1))),n,nrm(np.cross(np.cross(n,(0,0,1)),n))],-1).astype(np.float32)),(0,.01,0),(.235,.075,.235)) for c,n in s.gog()])*s.o['R']
    def gstrap(s,p):
        q=s.h(p); e=s.bon(q)-.12; z=s.plan(q)-.17-.0*q[:,1]
        if s.o['gd']: e=np.minimum(e+.0,ell(q,(0,.08,.05),(1.02,1.0,1.02))-.03); z=q[:,2]-.06-.10*(q[:,1]+.8)
        d=box(np.stack([e,z,z*0],-1),(0,0,0),(.03,.07,1),.02); d=np.maximum(d,-(q[:,1]+(.62 if s.o['gd'] else .78))); return d*s.o['R']
    # ----- corps
    def tors(s,p):
        o=s.o; z=p[:,2]; cz,hz=s.cz,s.hz
        d=ell(p,(0,.0,cz-.115*o['torso']/.42),(o['cw'],o['cd'],.15*o['torso']/.42)); d=sm(d,ell(p,(0,0,hz+.10*o['torso']/.42),(o['ww'],o['cd']*.88,.15*o['torso']/.42)),.09)
        d=sm(d,cone(p,s.sh[0]*A(.62,1,1)+A(0,0,.012),s.sh[1]*A(.62,1,1)+A(0,0,.012),.052*o['cd']/.115,.052*o['cd']/.115),.06); return d
    def fold(s,p,c,r,k=1.): # plis d'étoffe près d'un point
        w=np.exp(-(ln(p-c)/r)**2); return s.o['fold']*k*.0065*w*np.sin(p[:,2]*78+p[:,0]*40+4*np.sin(p[:,0]*17+p[:,1]*23+c[2]*9)+2*np.sin(p[:,1]*31))
    def jacket(s,p):
        o=s.o; d=s.tors(p)-.016; w=.030+.10*st(s.hz+.10,s.cz+.02,p[:,2])*o['cw']/.17; gap=np.maximum(np.abs(p[:,0]+.0)-w,p[:,1]+.02); d=ss(d,gap,.012); d=np.maximum(d,s.hz+.012-p[:,2])
        d=d+.004*o['fold']*noise(p,30)
        a=o['ar']
        for i in(0,1):
            d=sm(d,cone(p,s.sh[i],s.el[i],a*1.32,a*1.10)+s.fold(p,s.el[i],.09),.035)
            f=s.wr[i]+(s.el[i]-s.wr[i])*.26; d=sm(d,cone(p,s.el[i],f,a*1.10,a*1.02)+s.fold(p,s.el[i],.09),.02)
        c=ring(p,(0,.012,s.cz+.012),nrm((0,-.25,1)),.082*o['cw']/.17,.026,.04); return sm(d,np.maximum(c,-(p[:,1]+.055)),.02)
    def cjacket(s,p):
        o=s.o; c=np.tile(s.c['teal'],(len(p),1)); w=.030+.10*st(s.hz+.10,s.cz+.02,p[:,2])*o['cw']/.17
        k=(np.abs(p[:,0])<w+.016)&(p[:,1]<-.03)&(np.abs(p[:,0])<o['cw']*.95)&(p[:,2]<s.cz); c[k]=s.c['cream']; c[p[:,2]<s.hz+.045+.0*p[:,0]]=np.where(k[p[:,2]<s.hz+.045][:,None],s.c['cream'],s.c['teal2'])
        for i in(0,1):
            a,b=s.sh[i],s.el[i]; t=((p-a)@(b-a))/((b-a)@(b-a)); n=ln(p-a-np.clip(t,0,1)[:,None]*(b-a))<o['ar']*1.6; c[n&(np.abs(t-.62)<.07)]=s.c['orange']
        return c
    def cuff(s,p):
        a=s.o['ar']; d=None
        for i in(0,1):
            u=nrm(s.wr[i]-s.el[i]); b=s.wr[i]+(s.el[i]-s.wr[i])*.17; e=cyl(p,b-u*.022,b+u*.026,a*1.22,.012); d=e if d is None else np.minimum(d,e)
        return d
    def shirt(s,p): return np.maximum(s.tors(p)-.003,p[:,2]-s.cz-.02)+.0025*np.sin(p[:,2]*330)*s.o['det']*0
    def straps(s,p):
        o=s.o; x=np.abs(p[:,0]); w=.022*o['cw']/.17+.004; e=s.tors(p)-.034; z=np.abs(x-o['cw']*.66)-w; d=box(np.stack([e,z,z*0],-1),(0,0,0),(.008,.0,1),.0) if 0 else np.maximum(np.abs(e)-.009,z)
        d=np.maximum(d,s.hz+.10-p[:,2])
        return d
    def straps2(s,p): # boucles
        o=s.o; z=s.hz+.24*o['torso']/.42; P=np.stack([np.abs(p[:,0]),p[:,1],p[:,2]],-1); X=o['cw']*.66; lo,hi=-.4,0
        for _ in range(16):
            m=(lo+hi)/2; v=s.tors(A([X,m,z]).reshape(1,3))[0]>.04; lo,hi=(m,hi) if v else (lo,m)
        d=box(P,(X,lo,z),(.026*o['cw']/.17+.006,.008,.022),.005); return ss(d,box(P,(X,lo,z),(.014*o['cw']/.17+.004,.03,.010),.002),.003)
    def pack(s,p):
        o=s.o; k=o['torso']/.42; y=o['cd']; d=box(p,(0,y+.085,s.cz-.17*k),(.14*o['cw']/.17,.085,.17*k),.05); d=sm(d,box(p,(0,y+.17,s.cz-.23*k),(.095*o['cw']/.17,.045,.085*k),.035),.012); return d+.003*noise(p,34)
    def roll(s,p):
        o=s.o; k=o['torso']/.42; z=s.cz+.045; y=o['cd']+.09; w=.19*o['cw']/.17; d=cyl(p,(-w,y,z),(w,y,z),.062,.025); r=np.sqrt((p[:,1]-y)**2+(p[:,2]-z)**2); e=np.abs(np.abs(p[:,0])-w)<.03; return d+.004*np.sin(r*260)*e
    def belt(s,p):
        z=p[:,2]-s.hz-.018; e=s.bas(p)-.012; d=box(np.stack([e,z,z*0],-1),(0,0,0),(.018,.024,1),.006); return d
    def bas(s,p):
        o=s.o; h=o['hw']; d=ell(p,(0,.004,s.hz-.005),(max(h*1.38,o['ww']*.98),o['cd']*.93,.105)); return d
    def buckle(s,p):
        y=-s.o['cd']*.93-.028; d=box(p,(0,y,s.hz+.018),(.036,.010,.030),.007); return ss(d,box(p,(0,y,s.hz+.018),(.022,.05,.017),.004),.004)
    def pouch(s,p):
        o=s.o; x=max(o['hw']*1.38,o['ww']*.98)*.80; q=(p-A(-x,-o['cd']*.62,s.hz-.03))@rot((0,0,1),-.65); d=box(q,(0,0,0),(.040,.030,.045),.014); return np.minimum(d,box(q,(0,-.006,.022),(.043,.030,.022),.012))
    def trousers(s,p):
        o=s.o; d=s.bas(p); r=o['lr']
        for i in(0,1):
            e=cone(p,s.hip[i]-A(0,0,.02),s.kn[i],r*1.12,r*.88)+s.fold(p,s.hip[i]-A(0,0,.08),.09,.8); f=s.ank[i]+(s.kn[i]-s.ank[i])*.42; e=sm(e,cone(p,s.kn[i],f,r*.88,r*.86),.02)+s.fold(p,s.kn[i]-A(0,0,.05),.07); e=sm(e,ell(p,f+A(0,0,.012),(r*1.02,r*1.02,.035)),.03); d=sm(d,e,.035)
        return d+.003*o['fold']*noise(p,26,4)
    def pads(s,p):
        r=s.o['lr']; d=None
        for i in(0,1):
            u=nrm(A(s.fd[i][0]*.6,-1,.05)); c=s.kn[i]+u*r*.66; q=(p-c)@np.stack([nrm(np.cross(u,(0,0,1))),u,nrm(np.cross(np.cross(u,(0,0,1)),u))],-1).astype(np.float32); k=s.o['pad']; e=box(q,(0,-r*.02,0),(r*.66*k,r*.34,r*.84*k),r*.30); e=np.maximum(e,ell(q,(0,-r*.5,0),(r*1.1,r*1.0,r*1.25))); e=sm(e,box(q,(0,r*.36,0),(r*.40*k,r*.14,r*.50*k),r*.12),.006); d=e if d is None else np.minimum(d,e)
        return d
    def padstrap(s,p):
        r=s.o['lr']; d=None
        for i in(0,1):
            u=nrm(s.kn[i]-s.hip[i])
            for z in(-.028,.030): e=ring(p,s.kn[i]+u*z,u,r*.96,.006,.009); d=e if d is None else np.minimum(d,e)
        return d
    def gloves(s,p):
        o=s.o; h=o['hand']; d=None
        # main droite : serre la poignée
        a=s.wr[0]; c=s.hg; e=cone(p,a,c,o['ar']*.86,h*.62); q=(p-c)@np.stack([s.gs,s.gf,s.gu],-1)
        e=sm(e,ell(q,(0,0,-h*.05),(h*.78,h*.80,h*.62)),h*.3)
        for j in range(4):
            y=h*(.58-.38*j); e=sm(e,chain(q,bez((-h*.75,y,-h*.05),(-h*.55,y,h*.95),(h*.45,y,h*.72),7),h*.235),h*.07)
        e=sm(e,horn(q,(h*.7,-h*.1,-h*.2),(h*1.0,h*.5,h*.2),(h*.45,h*.85,h*.62),h*.27,h*.2),h*.12); d=e
        # main gauche : sur la hanche
        a=s.wr[1]; u=nrm(s.wr[1]-s.el[1]); f=nrm(A(-.45,-.75,-.55)); c=a+u*h*.45+f*h*.35; e=cone(p,a,c,o['ar']*.86,h*.6); e=sm(e,ell(p,c,(h*.62,h*.78,h*.78)),h*.3); n=nrm(np.cross(f,(1,0,.2)))
        for j in range(4):
            b=c+n*h*(.52-.36*j); e=sm(e,horn(p,b,b+f*h*.75+A(h*.15,0,0),b+f*h*1.35+A(-h*.45,0,-h*.1),h*.24,h*.18),h*.07)
        e=sm(e,horn(p,c+n*h*.4,c+n*h*.8+A(0,h*.4,0),c+n*h*.65+A(-h*.3,h*1.0,0),h*.25,h*.19),h*.12); return np.minimum(d,e)
    def pied(s,p,i):
        f=s.fd[i]; q=p-s.ank[i]*A(1,1,0); return np.stack([q@np.cross(f,(0,0,1)).astype(np.float32),q@f,q[:,2]],-1)
    def boots(s,p):
        o=s.o; F=o['foot']; r=o['lr']; d=None
        for i in(0,1):
            q=s.pied(p,i); e=ell(q,(0,F*.42,.062),(F*.36,F*.62,.066*F/.17)); e=sm(e,ell(q,(0,-F*.05,.07),(F*.30,F*.34,.07)),.03); t=s.ank[i]+(s.kn[i]-s.ank[i])*.40; e=sm(e,cone(p,s.ank[i]*A(1,1,1)+A(0,0,.02),t,F*.29,r*.95),.035); e=np.maximum(e,.024-q[:,2])
            e=e+.0035*s.o['fold']*np.sin(q[:,2]*150+q[:,1]*20)*np.exp(-((q[:,2]-.13)/.05)**2); d=e if d is None else np.minimum(d,e)
        return d
    def bootband(s,p):
        r=s.o['lr']; d=None
        for i in(0,1):
            u=nrm(s.kn[i]-s.ank[i]); t=s.ank[i]+(s.kn[i]-s.ank[i])*.40; e=ring(p,t,u,r*.98,.014,.026)
            q=s.pied(p,i); F=s.o['foot']; e=np.minimum(e,np.maximum(np.abs(ell(q,(0,F*.42,.062),(F*.36,F*.62,.066*F/.17)))-.008,F*.78-q[:,1])); e=np.maximum(e,.03-q[:,2]); d=e if d is None else np.minimum(d,e)
        return d
    def laces(s,p):
        F=s.o['foot']; d=None
        for i in(0,1):
            q=s.pied(p,i)
            for j in range(4):
                y=F*(.50-.13*j); z=.126*F/.17+.004+.012*j+.004*j*j; e=chain(q,bez((-F*.17,y-.01,z-.012),(0,y,z+.018),(F*.17,y-.01,z-.012),6),.0065); d=e if d is None else np.minimum(d,e)
        return d
    def soles(s,p):
        F=s.o['foot']; d=None
        for i in(0,1):
            q=s.pied(p,i); x=q[:,0]; y=q[:,1]; k=np.minimum(ln(np.stack([x/(F*.39),(y-F*.42)/(F*.66)],-1)),ln(np.stack([x/(F*.33),(y+F*.05)/(F*.38)],-1))); e=(k-1)*F*.36; e=box(np.stack([e,q[:,2]-.016,x*0],-1),(0,0,0),(.0,.018,1),.0) if 0 else np.maximum(e,np.abs(q[:,2]-.016)-.017)-.002; d=e if d is None else sm(d,e,.001)
        return d
    def scarf(s,p):
        o=s.o; k=o['cw']/.17; d=ring(p,(0,.0,s.cz+.030),nrm((.05,-.28,1)),.088*k,.036*k); d=sm(d,ring(p,(0,-.012,s.cz+.075),nrm((-.10,-.12,1)),.076*k,.033*k),.012)
        a=np.arctan2(p[:,0],-p[:,1]); d=d+.006*o['fold']*np.sin(a*7+p[:,2]*90)
        P=bez((.05*k,.07,s.cz+.05),(.22*k,.22,s.cz+.16),(.46*k,.20,s.cz+.0),14); P[:,2]+=.03*np.sin(np.linspace(0,7,14)); 
        for z in(0,1,2,3,4): d=sm(d,chain(p+A(0,0,.019*z*k),P+A(0,0,1)*(np.linspace(0,1,14)*(-.010)*(z-1))[:,None],np.linspace(.017,.011,14)*k),.012)
        
        d=sm(d,ell(p,(.055*k,-.085*k,s.cz+.03),(.036*k,.03*k,.04*k)),.01)
        if o['su']:
            q=s.h(p); e=ell(q,(0,-.10,-.62),(.86,.95,.52)); e=np.maximum(np.abs(e)-.05,q[:,2]+.14+.16*np.abs(q[:,0])+.10*(q[:,1]+1)); e=e+.022*np.sin(q[:,2]*19+3*q[:,0]+2*np.sin(q[:,0]*4)); d=sm(d,e*o['R'],.02)
        return d
    def cscarf(s,p):
        c=np.tile(s.c['orange'],(len(p),1)); k=s.o['cw']/.17; b=(p[:,0]>.33*k)&(p[:,0]<.37*k)&(p[:,1]>.05); c[b]=s.c['cream']; return c
    # ----- pistolet à bulles
    def gunA(s,p):
        q=s.g(p); d=box(q,(0,.0,0),(.022,.038,.03),.012); d=box(q,(0,-.05,.0),(.020,.020,.07),.012)*0+np.minimum(box(q@rot((1,0,0),0),(0,-.0,.0),(.020,.026,.062),.012),box(q,(0,.05,.085),(.034,.155,.036),.018))
        d=np.minimum(d,box(q,(0,-.085,.05),(.024,.030,.06),.014)); d=np.minimum(d,cyl(q,(0,.17,.085),(0,.30,.085),.024,.004)); return d
    def gunB(s,p):
        q=s.g(p); d=cyl(q,(0,.275,.085),(0,.335,.085),.036,.008); d=ss(d,cyl(q,(0,.31,.085),(0,.4,.085),.022),.004); d=np.minimum(d,box(q,(0,.02,.075),(.040,.075,.016),.007)); d=np.minimum(d,box(q,(0,.06,.128),(.012,.045,.012),.005)); return np.minimum(d,ring(q,(0,.20,.085),(0,1,0),.026,.007,.010))
    def gunG(s,p): q=s.g(p); d=cyl(q,(0,.06,.150),(0,.155,.150),.021,.018); return np.minimum(d,cyl(q,(0,.30,.085),(0,.322,.085),.021))
    PARTS=[('skin','skin','cskin',.0042),('hair','hair','hair',.0045),('hair','brow','hair',.003),('knit','beanie','cbeanie',.0045),('knit','band','teal2',.0042),('fuzz','pom','orange',.0045),('leather','goggles','leather',.0035),('glass','lens','cyan',.003),('leather','gstrap','leather2',.0035),
     ('cloth','jacket','cjacket',.0048),('knit','cuff','teal2',.0035),('cloth2','shirt','tan',.006),('leather','straps','leather',.0045),('metal','straps2','metal',.0025),('canvas','pack','pack',.006),('cloth2','roll','olive',.005),('leather','belt','leather2',.004),('metal','buckle','metal',.0025),('leather','pouch','leather',.004),('canvas','trousers','olive',.0048),
     ('plastic','pads','teal',.0035),('leather','padstrap','leather2',.003),('leather','gloves','leather2',.0032),('leather','boots','leather',.004),('leather','bootband','leather2',.0035),('cloth2','laces','cream',.0025),('rubber','soles','sole',.0035),('cloth2','scarf','cscarf',.0045),('plastic','gunA','gun',.003),('plastic','gunB','orange',.0028),('glow','gunG','cyan',.003)]
    def col(s,c,v):
        if hasattr(Leo,c) and c.startswith('c') : return getattr(s,c)(v)
        return np.tile(s.c[c],(len(v),1))
    def build(s,skip=(),scale=1.,mats=None):
        out=[]
        for m,f,c,h in s.PARTS:
            if f in skip: continue
            r=mesh(getattr(s,f),h*scale)
            if r is None: print('vide',f); continue
            out.append((f,m,r[0],r[1],s.col(c,r[0]).astype(np.float32)))
        return out
    def eyeballs(s,n=140):
        o=s.o; L=[]
        for e,r in s.eyes():
            u=np.linspace(0,np.pi,n); w=np.linspace(0,2*np.pi,n,endpoint=False); U,W=np.meshgrid(u,w,indexing='ij'); d=np.stack([np.sin(U)*np.cos(W),-np.cos(U),np.sin(U)*np.sin(W)],-1).reshape(-1,3)
            g=nrm((-e[0]*.10-.10,-1,.02)); R=np.stack([nrm(np.cross((0,0,1),-g))*-1,-g,nrm(np.cross(g,np.cross((0,0,1),g)))*-1],-1) if 0 else None
            # axe du regard : recale -y sur g
            ax=np.cross((0,-1,0),g); an=np.arcsin(min(1,np.linalg.norm(ax))); Q=rot(ax if an>1e-4 else (1,0,0),an); a=U.reshape(-1); i=o['iris']; C=np.tile(s.c['white'],(len(d),1))
            k=st(i+.03,i-.02,a)[:,None]; zz=d[:,2:3]; ir=s.c['iris']*(1.25-2.2*zz*1.) ; ir=np.clip(ir,0,1)*(1-.65*st(i-.13,i-.0,a)[:,None]); C=C*(1-k)+ir*k; k=st(i*.52+.02,i*.52-.02,a)[:,None]; C=C*(1-k)+s.c['dark']*.25*k
            v=np.array([s.hw_(e+Q@x*r) for x in d],np.float32); I=np.arange(n*n).reshape(n,n); J=np.roll(I,-1,1); F=np.stack([I[:-1],I[1:],J[1:],J[:-1]],-1).reshape(-1,4); L.append((v,F,C.astype(np.float32),s.hw_(e+Q@np.array(nrm((-.28*i,-1,.36*i)))*r*1.005),r*o['R'],s.M@Q@np.array(nrm((-.28*i,-1,.36*i)),np.float32)))
        return L
