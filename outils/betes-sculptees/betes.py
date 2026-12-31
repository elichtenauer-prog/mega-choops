"""Formes des monstres et compagnons sculptés (style Aventure, 31.12.2026). Chaque pièce est donnée dans le repère de sa partie animée
(tête, bras...) : y vers le haut, devant = -z, mêmes articulations que les anciens modèles, donc mêmes mouvements et mêmes règles.
Une partie = liste de (distance, couleur, matière, lumière[, taches]). Matières : 0 tissu, .25 peau, .5 cuir, .75 métal, 1 poil."""
import sys,pathlib
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'heros-sculptes'))
from sdf import *
T_,P_,C_,M_,F_=0,.25,.5,.75,1
def ab(p): return np.concatenate([np.abs(p[:,:1]),p[:,1:]],-1)
def dent(p,c,h,r=.02,av=0): c=np.asarray(c,np.float32); return cone(p,c,c+A(0,h,av),r,.003)
def tri(p,a,b,c,e):
    a,b,c=[np.asarray(x,np.float32) for x in(a,b,c)]; ba,cb,ac=b-a,c-b,a-c; pa,pb,pc=p-a,p-b,p-c; n=np.cross(ba,ac); dd=lambda x,y:x@y
    ed=lambda q,v:((q-v*np.clip(dd(q,v)/(v@v),0,1)[:,None])**2).sum(-1); dedans=(np.sign(dd(pa,np.cross(ba,n)))+np.sign(dd(pb,np.cross(cb,n)))+np.sign(dd(pc,np.cross(ac,n))))
    return np.sqrt(np.where(dedans<2,np.minimum.reduce([ed(pa,ba),ed(pb,cb),ed(pc,ac)]),dd(pa,n)**2/(n@n)))-e
def dents(p,xs,y,z,h,r=.02,arc=0):
    return np.minimum.reduce([dent(p,(x,y,z+arc*x*x),h*(1 if i%2 else .72),r) for i,x in enumerate(xs)])
def plis(p,f=16,a=.007,s=0): return a*np.sin(p[:,1]*f*3+noise(p,6,s)*4+p[:,0]*f*.7)
def rides(p,f=9,a=.008,s=0): return a*np.abs(noise(p,f,s))
def oeil(p,x,y,z,r,iris,lum=0,iris_r=.55,blanc='e9e3cf',av=.35):
    """yeux des deux côtés : globe, iris, pupille"""
    g=lambda p:sph(ab(p),(x,y,z),r)
    i=lambda p:np.maximum(sph(ab(p),(x,y,z),r*1.03),ln(ab(p)[:,:2]-A(x*.96,y))-r*iris_r); i2=lambda p:np.maximum(np.maximum(sph(ab(p),(x,y,z),r*1.05),ln(ab(p)[:,:2]-A(x*.94,y))-r*iris_r*.5),p[:,2]-z)
    e=lambda p:np.maximum(sph(p-A(-r*.22,r*.28,0),(x,y,z),r*1.06),ln(p[:,:2]-A(x*.95-r*.22,y+r*.28))-r*.17); e2=lambda p:np.maximum(sph(p-A(-r*.22,r*.28,0),(-x,y,z),r*1.06),ln(p[:,:2]-A(-x*.95-r*.22,y+r*.28))-r*.17)
    f=lambda h:(lambda p:np.maximum(h(p),p[:,2]-z))
    return [(g,blanc,M_,lum*.25),(f(i),iris,M_,lum),(i2,'120e12',M_,0),(lambda p:np.maximum(np.minimum(e(p),e2(p)),p[:,2]-z),'ffffff',M_,.5)]
# =====================================================================  MUTANT
MP=dict(peau='77637f',peau2='5b4a66',ombre='4a3c55',lueur='84ff7c',jean='38475a',chemise='8c7452',corne='d9cfa9',cuir='4a3323',noir='231a28',chair='8d4a52')
def mutant():
    m=MP
    def jambe(k):
        def jean(p):
            d=cone(p,(0,.02,.0),(k*.01,-.40,-.02),.165,.128); d=sm(d,cone(p,(k*.01,-.40,-.02),(0,-.60,.015),.125,.128),.04); d=sm(d,ell(p,(-k*.12,-.035,.0),(.10,.135,.150)),.05); d=d+plis(p,13,.009,k)
            bas=-.60+.045*np.sin(np.arctan2(p[:,0],p[:,2])*5+k)+.03*noise(p,14); d=np.maximum(d,bas-p[:,1]); trou=ell(p,(k*.03,-.36,-.15),(.06,.05,.06)); return ss(d,trou,.012)
        def chairj(p): d=cone(p,(0,-.2,-.005),(0,-.40,-.015),.118,.108); d=sm(d,cone(p,(0,-.42,-.01),(0,-.76,.03),.105,.070),.03); return sm(d,ell(p,(0,-.52,.05),(.085,.13,.08)),.05)+rides(p,16,.005)
        def pied(p):
            d=sm(ell(p,(0,-.79,.03),(.095,.07,.10)),ell(p,(0,-.805,-.10),(.115,.050,.14)),.06)
            for i in range(3): d=sm(d,ell(p,((i-1)*.072,-.815,-.215+.02*abs(i-1)),(.038,.036,.060)),.022)
            return np.maximum(d,-.86-p[:,1])
        def ongles(p): return np.minimum.reduce([cone(p,((i-1)*.074,-.806,-.25+.02*abs(i-1)),((i-1)*.082,-.83,-.315+.02*abs(i-1)),.022,.004) for i in range(3)])
        return [(jean,m['jean'],T_,0),(chairj,m['peau2'],P_,0),(pied,m['peau'],P_,0),(ongles,m['corne'],C_,0)]
    def buste(p):
        q=ab(p); d=ell(p,(0,.16,.0),(.235,.24,.175)); d=sm(d,ell(p,(0,.48,.045),(.315,.29,.235)),.13); d=sm(d,ell(p,(0,.66,.10),(.27,.17,.20)),.10)   # bosse
        d=sm(d,sph(q,(.31,.70,.02),.135),.10); d=sm(d,ell(q,(.13,.53,-.12),(.13,.10,.09)),.05)
        for i in range(3): d=ss(d,cone(q,(.05,.36-.075*i,-.215+.015*i),(.24,.41-.075*i,-.12),.010,.010),.03)
        return np.maximum(d,.015-p[:,1])+rides(p,11,.007,2)
    def chemise(p):
        a=np.arctan2(p[:,0],-p[:,2]); d=buste(p)-.022+plis(p,9,.007,4); bas=.02+.05*np.sin(a*6)+.05*noise(p,9,3); haut=.70+.05*np.sin(a*4+1); d=np.maximum(np.maximum(d,bas-p[:,1]),p[:,1]-haut)
        o=ell(p,(.09,.47,-.26),(.135,.22,.16))+.02*np.sin(p[:,1]*60+p[:,0]*20); d=ss(d,o,.01); d=ss(d,sph(ab(p),(.40,.74,0),.155),.01); return ss(d,ell(p,(-.16,.33,.22),(.09,.07,.10))+.015*noise(p,20),.01)
    def fentes(p): return np.minimum(chain(p,A((.055,.30,-.225),(.11,.42,-.262),(.07,.52,-.265),(.13,.64,-.225)),A(.010,.017,.017,.008)),chain(p,A((.07,.52,-.262),(.02,.57,-.25),(.03,.63,-.235)),A(.013,.011,.005)))
    def cristaux(p):
        d=None
        for x,y,z,l,r,ax in((0,.30,.21,.16,.050,0),(.05,.48,.27,.24,.062,.12),(-.07,.60,.28,.30,.070,-.14),(.09,.70,.25,.22,.055,.2),(-.02,.78,.20,.17,.045,-.05)):
            a=A(x,y,z); b=a+nrm((ax*2,.95,.60))*l; q=p-a; u=nrm(b-a); y_=q@u; w=q-y_[:,None]*u; v1=nrm(np.cross(u,(0,1,.3))); v2=np.cross(u,v1); X=w@v1; Y=w@v2; h=np.maximum(np.maximum(np.abs(X)*.866+Y*.5,-Y),np.abs(X)*.866+Y*.5); rr=r*np.clip((l-y_)/(l*.45),0,1); e=np.maximum(np.maximum(h-np.minimum(rr,r),-y_-.06),y_-l)*.85; d=e if d is None else np.minimum(d,e)
        return d
    def ceinture(p): return np.maximum(np.abs(ell(p,(0,.10,0),(.262,.30,.205))-.004)-.016,np.abs(p[:,1]-.045)-.032)
    def bras(k):
        def ch(p):
            d=cone(p,(-k*.02,.0,0),(k*.015,-.36,.0),.112,.086); d=sm(d,ell(p,(k*.02,-.20,-.03),(.11,.15,.105)),.05); d=sm(d,cone(p,(k*.01,-.42,0),(0,-.84,-.01),.088,.090),.05); d=sm(d,ell(p,(k*.015,-.60,.01),(.118,.20,.118)),.06)
            for i in range(4): d=ss(d,cone(p,(-.1+.06*i,-.5,-.12),(-.05+.04*i,-.76,-.115),.007,.006),.02)
            return d+rides(p,13,.006,k)
        def manche(p): a=np.arctan2(p[:,0],p[:,2]); d=cone(p,(-k*.02,.0,0),(k*.01,-.24,0),.132,.122)+plis(p,12,.007,k); return np.maximum(d,-.20+.035*np.sin(a*5)+.04*noise(p,12,k)-p[:,1])
        def main(p):
            d=ell(p,(0,-.905,-.01),(.105,.095,.080))
            for i in range(3): x=(i-1)*.072; d=sm(d,chain(p,A((x,-.95,-.03),(x*1.25,-1.02,-.075),(x*1.2,-1.075,-.115)),A(.036,.032,.024)),.02)
            return sm(d,chain(p,A((-k*.09,-.88,-.03),(-k*.135,-.93,-.08),(-k*.12,-.975,-.12)),A(.036,.030,.022)),.02)+rides(p,20,.004)
        def griffes(p):
            d=np.minimum.reduce([horn(p,((i-1)*.086,-1.06,-.105),((i-1)*.09,-1.13,-.15),((i-1)*.08,-1.175,-.225),.024,.003) for i in range(3)]); return np.minimum(d,horn(p,(-k*.12,-.965,-.115),(-k*.115,-1.02,-.16),(-k*.10,-1.05,-.215),.021,.003))
        def veine(p): return chain(p,A((k*.055,-.46,-.085),(k*.075,-.56,-.10),(k*.045,-.66,-.112),(k*.065,-.78,-.085)),A(.007,.014,.014,.006))
        return [(ch,m['peau'],P_,0),(manche,m['chemise'],T_,0),(main,m['peau2'],P_,0),(griffes,m['corne'],C_,0),(veine,m['lueur'],M_,1.)]
    def crane(p):
        q=ab(p); d=ell(p,(0,.29,.0),(.225,.235,.235)); d=sm(d,ell(p,(0,.17,-.12),(.155,.13,.14)),.08); d=sm(d,cone(q,(.02,.345,-.215),(.17,.375,-.175),.052,.045),.045)   # arcade
        d=ss(d,sph(q,(.095,.275,-.245),.062),.035); d=sm(d,cone(p,(0,.29,-.225),(0,.215,-.275),.026,.036),.03); d=ss(d,sph(q,(.022,.200,-.300),.014),.012); d=sm(d,ell(q,(.155,.19,-.13),(.062,.045,.07)),.04)
        d=sm(d,cone(p,(0,.02,.03),(0,.18,.03),.115,.12),.05); d=ss(d,ell(p,(0,.085,-.23),(.135,.045,.12)),.02); e=ell(q,(.235,.27,.03),(.028,.085,.055)); return sm(d,e,.02)+rides(p,13,.006,1)
    def cicatrice(p): return np.minimum(chain(p,A((.07,.44,-.175),(.12,.47,-.10),(.13,.485,-.02)),A(.007,.012,.007)),sph(p,(.10,.455,-.13),.016))
    def cheveux(p):
        d=None; r=np.random.RandomState(3)
        for i in range(13): x,z=r.uniform(-.15,.15),r.uniform(-.10,.18); y=.29+.235*np.sqrt(max(.05,1-(x/.23)**2-(z/.24)**2)); e=horn(p,(x,y-.02,z),(x*1.3,y+.06,z+.05),(x*1.9,y+.05+r.uniform(0,.05),z+.15),.038,.004); d=e if d is None else sm(d,e,.02)
        return d
    def dh(p): return dents(p,(-.10,-.06,-.02,.02,.06,.10),.115,-.235,-.055,.018,3)
    def machoire(p): q=ab(p); d=ell(p,(0,-.055,-.10),(.165,.068,.165)); d=sm(d,cone(q,(.15,.0,.04),(.13,-.06,-.12),.05,.055),.05); d=sm(d,sph(p,(0,-.075,-.235),.052),.04); return ss(d,ell(p,(0,.03,-.13),(.112,.055,.125)),.02)+rides(p,18,.004)
    def langue(p): return ell(p,(0,-.02,-.12),(.075,.024,.11))
    def db(p): return np.minimum(dents(p,(-.10,-.052,0,.052,.10),-.015,-.235,.060,.018,3),np.minimum(dent(p,(-.125,-.01,-.19),.10,.022),dent(p,(.125,-.01,-.19),.10,.022)))
    return dict(legL=jambe(-1),legR=jambe(1),torso=[(buste,m['peau'],P_,0),(chemise,m['chemise'],T_,0),(lambda p:box(p,(0,.0,.02),(.215,.085,.115),.075)+plis(p,10,.004),m['jean'],T_,0),(ceinture,m['cuir'],C_,0),(fentes,m['lueur'],M_,1.),(cristaux,m['lueur'],M_,.28)],armL=bras(-1),armR=bras(1),
        head=[(crane,m["peau"],P_,0),(cheveux,m["noir"],F_,0),(cicatrice,m["chair"],P_,0),(dh,m["corne"],C_,0)]+yeuxl(.095,.272,-.212,.046,"d8ff62"),jaw=[(machoire,m["peau2"],P_,0),(langue,m["chair"],P_,0),(db,m["corne"],C_,0)])
def yeuxl(x,y,z,r,c,pup=True):     # yeux qui brillent, pupille fendue
    g=lambda p:sph(ab(p),(x,y,z),r); u=lambda p:np.maximum(ell(ab(p),(x*.97,y,z-r*.10),(r*.26,r*.72,r*.99)),p[:,2]-z)
    return [(g,c,M_,1.2)]+([(u,'1a1210',M_,0)] if pup else [])
# =====================================================================  BOUMEUR : une bombe vivante, cousue de cuir, cerclée de fer
def boumeur(mega=False):
    pe='b8322a' if mega else 'c9662a'; pe2='7d211e' if mega else '8f431c'; fer='4d5358'; os_='d9cfa9'; braise='ff5a28' if mega else 'ffb03a'
    def jambe(k):
        def j(p): return cone(p,(0,.02,0),(0,-.18,0),.088,.070)+plis(p,20,.006,k)
        def b(p): d=sm(ell(p,(0,-.235,.01),(.092,.075,.10)),ell(p,(0,-.255,-.10),(.10,.058,.115)),.04); return np.maximum(d,-.315-p[:,1])
        def s(p): return np.maximum(np.minimum(ell(p,(0,-.255,-.10),(.112,.07,.127)),ell(p,(0,-.25,.01),(.103,.08,.11))),np.abs(p[:,1]+.300)-.019)
        return [(j,pe2,T_,0),(b,'4a2f1d',C_,0),(s,'241b16',C_,0)]
    def ventre(p):
        d=ell(p,(0,.19,.0),(.315,.245,.265)); q=ab(p); d=ss(d,cone(p,(0,.42,-.12),(0,-.02,-.20),.010,.010),.03); return sm(d,ell(q,(.27,.33,0),(.10,.09,.10)),.05)+rides(p,7,.008)
    def plastron(p): return np.maximum(np.abs(ventre(p)-.012)-.014,np.maximum(np.abs(p[:,0])-.17-.02*np.sin(p[:,1]*40),np.maximum(np.abs(p[:,1]-.21)-.125,p[:,2]+.05)))
    def ceint(p): return np.maximum(np.abs(ell(p,(0,.19,0),(.315,.245,.265))-.018)-.020,np.abs(p[:,1]-.055)-.038)
    def boucle(p): b=box(p,(0,.055,-.262),(.068,.055,.022),.012); return np.maximum(b,-box(p,(0,.055,-.29),(.040,.028,.05),.008))
    def braisef(p): return np.minimum(box(p,(0,.055,-.255),(.038,.026,.018),.01),np.minimum(chain(p,A((.02,.30,-.245),(-.01,.24,-.272),(.03,.17,-.283),(0,.12,-.275)),A(.007,.012,.012,.007)),1e3+p[:,0]*0))
    def coutures(p): return np.minimum.reduce([cone(p,(-.155,.12+.05*i,-.225),(-.20,.125+.05*i,-.205),.008,.008) for i in range(4)]+[cone(p,(.155,.12+.05*i,-.225),(.20,.125+.05*i,-.205),.008,.008) for i in range(4)])
    def bras(k):
        x=k*.03
        def b(p): return cone(p,(0,.02,0),(x,-.25,0),.080,.066)+rides(p,16,.006,k)
        def poing(p):
            d=ell(p,(x,-.345,-.01),(.108,.10,.10))
            for i in range(3): d=sm(d,ell(p,(x+(i-1)*.062,-.40,-.062),(.036,.042,.048)),.016)
            return sm(d,ell(p,(x-k*.09,-.35,-.05),(.038,.06,.045)),.02)
        def rev(p): return np.maximum(np.abs(ell(p,(x,-.27,0),(.10,.12,.10)))-.014,np.abs(p[:,1]+.265)-.030)
        return [(b,pe,P_,0),(poing,'3a2a20',C_,0),(rev,fer,M_,0)]
    def tete(p):
        q=ab(p); d=ell(p,(0,.27,0),(.375,.325,.335)); d=sm(d,ell(q,(.22,.16,-.16),(.15,.12,.14)),.08); d=sm(d,cone(q,(.05,.415,-.30),(.25,.47,-.235),.050,.045),.05); d=ss(d,sph(q,(.145,.315,-.335),.105),.04)
        d=ss(d,ell(p,(0,.115,-.34),(.205,.062,.15)),.025); return d+rides(p,7,.010)+.006*np.clip(noise(p,22),.35,1)
    def fissures(p): return np.minimum(chain(p,A((.24,.44,-.20),(.31,.36,-.18),(.30,.26,-.21),(.34,.18,-.16)),A(.006,.012,.011,.005)),chain(p,A((-.30,.44,.02),(-.36,.34,-.02),(-.35,.24,.05),(-.33,.14,.04)),A(.006,.013,.012,.005)))
    def gueule(p): return ell(p,(0,.115,-.24),(.185,.055,.09))
    def dt(p): return np.minimum(dents(p,(-.15,-.09,-.03,.03,.09,.15),.165,-.318,-.066,.024,1.6),dents(p,(-.12,-.06,0,.06,.12),.066,-.312,.060,.022,1.6))
    def couvercle(p): d=np.maximum(ell(p,(0,.40,0),(.345,.255,.315)),.525-p[:,1]); return d+.0*p[:,0]
    def cercle(p): return np.maximum(np.abs(ell(p,(0,.27,0),(.375,.325,.335))-.018)-.018,np.abs(p[:,1]-.505)-.030)
    def rivets(p): return np.minimum.reduce([sph(p,(np.sin(a)*.300,.505,-np.cos(a)*.268),.021) for a in np.linspace(0,2*np.pi,11)[:-1]]+[1e3+p[:,0]*0])
    L=[-.12,.12] if mega else [.04]
    def meche(p): return np.minimum.reduce([chain(p,A((g,.62,0),(g-.02,.74,0),(g+.03,.83,0),(g+.08,.92,0)),A(.032,.026,.024,.020))+.004*np.sin(p[:,1]*160+p[:,0]*90) for g in L])
    H=[(tete,pe,P_,0),(fissures,braise,M_,1.3),(gueule,'3a0f0c',P_,0),(dt,os_,C_,0),(couvercle,fer,M_,0),(cercle,'2b2624',M_,0),(rivets,'8d8f8c',M_,0),(meche,'7a5a38',T_,0)]
    H+=yeuxl(.145,.312,-.268,.082,'ff4b22') if mega else oeil(None,.145,.312,-.268,.085,'c9571d',0,.55)
    B=[(ventre,pe,P_,0),(plastron,'7a5434',C_,0),(ceint,'2e2019',C_,0),(boucle,'a58a4a',M_,0),(braisef,braise,M_,1.2),(coutures,'d8c79a',T_,0)]
    if mega:
        def cornes(p): q=ab(p); return horn(q,(.24,.50,0),(.42,.66,-.02),(.40,.92,-.10),.062,.004)
        def epau(p): q=ab(p); d=np.maximum(ell(q,(.33,.40,0),(.17,.13,.18)),.345-q[:,1]); return d
        def pics(p): q=ab(p); return np.minimum(cone(q,(.31,.49,0),(.33,.66,0),.030,.003),cone(q,(.42,.46,0),(.49,.61,0),.028,.003))
        H.append((cornes,os_,C_,0)); B+=[(epau,fer,M_,0),(pics,os_,C_,0)]
    return dict(legL=jambe(-1),legR=jambe(1),body=B,head=H,armL=bras(-1),armR=bras(1))
# =====================================================================  COLOSSE : golem de roche et d'armure rouillée
def colosse():
    pi='7d4a36'; pi2='55392e'; fer='565b5e'; os_='d6cca6'; lave='ff7a2a'
    def roc(p,a=.030,s=0): return a*np.abs(noise(p,2.6,s))+.35*a*np.abs(noise(p,6,s+1))
    def jambe(k):
        def cu(p): d=cone(p,(0,.05,0),(0,-.48,0),.36,.29); return sm(d,cone(p,(0,-.62,.02),(0,-1.10,.03),.29,.27),.08)+roc(p,.030,k)
        def gen(p): d=np.maximum(ell(p,(0,-.60,-.10),(.35,.25,.31)),p[:,2]+.02); return d
        def cor(p): return cone(p,(0,-.60,-.36),(0,-.54,-.56),.07,.006)
        def pied(p):
            d=ell(p,(0,-1.24,-.08),(.37,.20,.45))
            for i in range(3): d=sm(d,ell(p,((i-1)*.22,-1.28,-.44+.05*abs(i-1)),(.12,.115,.16)),.05)
            return np.maximum(d,-1.40-p[:,1])+roc(p,.02,3+k)
        def on(p): return np.minimum.reduce([cone(p,((i-1)*.225,-1.27,-.56+.05*abs(i-1)),((i-1)*.24,-1.36,-.70+.05*abs(i-1)),.062,.01) for i in range(3)])
        def lv(p): return chain(p,A((k*.20,-.12,-.27),(k*.10,-.25,-.31),(k*.18,-.36,-.27)),A(.012,.022,.010))
        return [(cu,pi2,P_,0),(gen,fer,M_,0),(cor,os_,C_,0),(pied,pi,P_,0),(on,os_,C_,0),(lv,lave,M_,1.2)]
    def buste(p):
        q=ab(p); d=ell(p,(0,.28,.02),(.62,.46,.46)); d=sm(d,ell(p,(0,.98,.05),(.88,.55,.56)),.20); d=sm(d,ell(q,(.36,1.05,-.33),(.37,.27,.22)),.08); d=sm(d,sph(q,(.86,1.22,.02),.33),.14)
        for i in range(2): d=ss(d,cone(q,(.02,.58-.22*i,-.52),(.42,.60-.22*i,-.40),.022,.02),.06)
        return d+roc(p,.035)
    def lv(p): q=p; return np.minimum.reduce([chain(q,A((.02,1.22,-.58),(.10,1.02,-.60),(-.02,.84,-.55),(.08,.62,-.50),(.0,.40,-.47)),A(.014,.030,.034,.026,.012)),chain(q,A((-.02,.84,-.55),(-.22,.76,-.53),(-.36,.60,-.44)),A(.026,.022,.010)),chain(q,A((.10,1.02,-.60),(.30,1.10,-.58),(.50,1.02,-.50)),A(.024,.022,.010))])
    def cuir(p): a=p[:,0]*.75+p[:,1]*.66; return np.maximum(np.abs(buste(p)-.01)-.05,np.abs(a-.78)-.085)
    def plaques(p): return np.maximum(np.abs(buste(p)-.02)-.07,np.maximum(np.abs(p[:,1]-.07)-.13,-1))
    def crochet(p): return np.maximum(ring(p,(.0,.07,-.55),(0,0,1),.11,.035),-1)
    def epau(p): q=ab(p); d=np.abs(ell(q,(.95,1.30,.0),(.45,.37,.51)))-.045; return np.maximum(d,1.22+.25*(q[:,0]-.95)-q[:,1])
    def bord(p): q=ab(p); return np.maximum(np.abs(ell(q,(.95,1.30,0),(.46,.38,.52)))-.06,np.abs(1.26+.25*(q[:,0]-.95)-q[:,1])-.045)
    def pics(p): q=ab(p); return np.minimum.reduce([horn(q,(.76+.20*i,1.60-.03*i*i,.0),(.80+.24*i,1.78-.03*i*i,0),(.90+.27*i,1.92-.06*i*i,.03),.075,.006) for i in range(3)])
    def riv(p): return np.minimum.reduce([sph(ab(p),(.10+.18*i,.07,-.50+.05*i*i),.040) for i in range(1,4)])
    def bras(k):
        def b(p): d=cone(p,(0,.0,0),(0,-.62,0),.31,.24); d=sm(d,ell(p,(k*.04,-.28,-.05),(.30,.27,.29)),.08); return sm(d,cone(p,(0,-.72,0),(0,-1.25,0),.24,.33),.08)+roc(p,.030,5+k)
        def an(p): return np.maximum(np.abs(cone(p,(0,-.6,0),(0,-1.3,0),.25,.35))-.06,np.abs(p[:,1]+.98)-.10)
        def lv(p): return np.maximum(np.abs(cone(p,(0,-.6,0),(0,-1.3,0),.285,.385))-.03,np.abs(p[:,1]+.98)-.024)
        def main(p):
            d=box(p,(0,-1.60,0),(.40,.34,.38),.17)
            for i in range(4): d=sm(d,ell(p,((i-1.5)*.20,-1.60,-.36),(.105,.20,.13)),.03); d=ss(d,cone(p,((i-1)*.2,-1.38,-.50),((i-1)*.2,-1.84,-.50),.018,.018),.03) if i<3 else d
            return sm(d,ell(p,(-k*.38,-1.55,-.20),(.12,.24,.16)),.05)+roc(p,.024,7)
        def clous(p): return np.minimum.reduce([cone(p,((i-1.5)*.20,-1.44,-.44),((i-1.5)*.20,-1.42,-.60),.066,.012) for i in range(4)])
        return [(b,pi,P_,0),(an,fer,M_,0),(lv,lave,M_,1.),(main,pi2,P_,0),(clous,os_,C_,0)]
    def tete(p):
        q=ab(p); d=ell(p,(0,.32,.0),(.35,.35,.34)); d=sm(d,ell(p,(0,.13,-.16),(.27,.19,.22)),.08); d=sm(d,cone(q,(.0,.47,-.31),(.27,.50,-.23),.085,.07),.05); d=ss(d,sph(q,(.155,.355,-.36),.085),.04); d=sm(d,ell(p,(0,.27,-.34),(.07,.075,.06)),.04); d=ss(d,ell(p,(0,.10,-.38),(.20,.055,.14)),.02); return d+roc(p,.018,9)
    def casque(p): d=np.maximum(np.abs(ell(p,(0,.34,.02),(.37,.365,.36)))-.045,.50+.22*p[:,2]-p[:,1]); return d
    def crete(p): return np.maximum(np.abs(ell(p,(0,.34,.02),(.385,.40,.375))-.02)-.045,np.maximum(np.abs(p[:,0])-.045,.48-p[:,1]))
    def cornes(p): return horn(ab(p),(.33,.56,.02),(.62,.66,.02),(.60,1.04,-.12),.095,.006)
    def dt(p): return np.minimum(dents(p,(-.12,-.04,.04,.12),.075,-.345,.085,.030,1),horn(ab(p),(.17,.06,-.31),(.20,.14,-.36),(.17,.27,-.38),.038,.005))
    def gu(p): return ell(p,(0,.10,-.27),(.18,.05,.09))
    return dict(legL=jambe(-1),legR=jambe(1),torso=[(buste,pi,P_,0),(lv,lave,M_,1.3),(cuir,'4a2f1f',C_,0),(plaques,fer,M_,0),(crochet,'a07c3a',M_,0),(epau,fer,M_,0),(bord,'8a5a34',M_,0),(pics,os_,C_,0),(riv,'a07c3a',M_,0)],armL=bras(-1),armR=bras(1),head=[(tete,pi,P_,0),(casque,fer,M_,0),(crete,'8a5a34',M_,0),(cornes,os_,C_,0),(dt,os_,C_,0),(gu,'2a100c',P_,0)]+yeuxl(.150,.352,-.285,.064,'ff3b1c',False))
# =====================================================================  TOILETTES : vieille porcelaine fêlée, mousse, vraie gueule
def toilet():
    po='cfc8b4'; po2='b0a891'; lai='a3803f'; mou='5b6b2c'
    def pied(p): r=np.sqrt((p[:,0]/.9)**2+p[:,2]**2); prof=.17+.10*st(.20,.0,p[:,1])+.10*st(.18,.34,p[:,1]); return np.maximum(np.maximum((r-prof)*.7,-p[:,1]),p[:,1]-.34)
    def socle(p): q=p*A(1/.9,1,1); return np.maximum(ln(q[:,[0,2]])-.29+.02*st(.0,.06,p[:,1]),np.abs(p[:,1]-.028)-.028)*.8
    def cuve(p):
        d=ell(p,(0,.27,-.04),(.385,.32,.45)); d=np.maximum(d,p[:,1]-.33); d=ss(d,ell(p,(0,.40,-.06),(.285,.25,.335)),.02); return d
    def lunette(p): q=(p-A(0,.35,-.05))*A(1/.33,1/.045,1/.40); r=ln(q[:,[0,2]]); return (np.sqrt(((r-1)*.33/.075)**2+q[:,1]**2)-1)*.035
    def eau(p): return np.maximum(ell(p,(0,.27,-.05),(.30,.30,.35)),np.abs(p[:,1]-.262)-.02)
    def langue(p): return np.maximum(chain(p,A((0,.26,.10),(0,.35,-.12),(0,.43,-.34),(0,.36,-.52),(0,.24,-.56)),A(.07,.095,.100,.085,.045))*1.,-1)
    def reservoir(p): d=box(p,(0,.64,.42),(.355,.31,.155),.075); return ss(d,sph(ab(p),(.17,.69,.265),.115),.03)
    def couv(p): return box(p,(0,.985,.42),(.40,.050,.19),.035)
    def sourcils(p): return cone(ab(p),(.07,.815,.245),(.285,.895,.250),.036,.026)
    def tirette(p): return np.minimum(cyl(p,(.33,.80,.42),(.41,.80,.42),.034,.01),cone(p,(.41,.80,.42),(.415,.72,.27),.018,.028))
    def tuyau(p): return np.minimum(chain(p,A((-.36,.45,.46),(-.46,.44,.44),(-.47,.28,.40),(-.40,.12,.34)),A(.034,.036,.036,.034)),np.minimum(ring(p,(-.47,.36,.42),(0,1,0),.034,.016),1e3+p[:,0]*0))
    def fel(p): return np.minimum(chain(p,A((-.10,.93,.262),(-.03,.84,.262),(-.07,.76,.262),(.0,.66,.262),(-.03,.56,.262)),A(.004,.008,.007,.007,.003)),chain(p,A((.22,.31,-.36),(.27,.22,-.30),(.22,.13,-.27)),A(.004,.009,.004)))
    def mousse(p): return np.minimum.reduce([ell(p,(-.30,.93,.30),(.12,.035,.06)),ell(p,(.28,.36,.30),(.12,.05,.07)),ell(p,(-.30,.33,.22),(.08,.05,.12))])+.02*np.abs(noise(p,30))+.008
    def dbas(p): return np.minimum.reduce([dent(p,(np.sin(a)*.315,.365,-.05-np.cos(a)*.385),.115 if i%2 else .085,.034) for i,a in enumerate(np.linspace(-1.15,1.15,9))])
    def lid(p): q=p-A(0,0,-.40); d=np.maximum((np.sqrt((q[:,0]/.375)**2+(q[:,2]/.43)**2)-1)*.36,np.abs(q[:,1]-.01)-.040+.03*(q[:,0]**2+q[:,2]**2)); return ss(d-.012,ell(p,(0,-.05,-.40),(.29,.05,.33)),.02)
    def dhaut(p): return np.minimum.reduce([dent(p,(np.sin(a)*.315,-.025,-.40-np.cos(a)*.365),-(.120 if i%2 else .09),.034) for i,a in enumerate(np.linspace(-1.05,1.05,8))])
    def char(p): return cyl(ab(p),(.20,.0,.0),(.10,.0,.0),.030,.01)
    return dict(racine=[(pied,po,M_,0),(socle,po2,M_,0)],body=[(cuve,po,M_,0),(lunette,'6b4326',C_,0),(eau,'5fbf8a',M_,.35),(langue,'a8434a',P_,0),(reservoir,po,M_,0),(couv,po2,M_,0),(sourcils,mou,F_,0),(tirette,lai,M_,0),(tuyau,lai,M_,0),(fel,'3a342b',C_,0),(mousse,mou,F_,0),(dbas,'e6ddbd',C_,0)]+oeil(None,.17,.685,.305,.098,'c23b22',.15,.52),lid=[(lid,'6b4326',C_,0),(dhaut,'e6ddbd',C_,0),(char,lai,M_,0)])
# =====================================================================  PIKOU, bébé dragon
def pikou():
    c='2f9d8c'; d_='1f6f66'; v='e6d3a0'; o='d9782f'; q_='7fc7a8'
    def corps(p): d=ell(p,(0,.42,.01),(.255,.285,.245)); d=sm(d,cone(ab(p),(.13,.26,.0),(.15,.10,-.02),.125,.105),.07); d=sm(d,cone(p,(0,.60,0),(0,.74,-.02),.15,.17),.06); return d+.004*ecailles(p)
    def pieds(p):
        q=ab(p); d=ell(q,(.155,.055,-.06),(.095,.058,.135))
        for i in range(3): d=sm(d,sph(q,(.105+.05*i,.045,-.17+.012*abs(i-1)),.036),.012)
        return np.maximum(d,-p[:,1])
    def gr(p): q=ab(p); return np.minimum.reduce([cone(q,(.105+.05*i,.045,-.20),(.105+.052*i,.030,-.235),.016,.003) for i in range(3)])
    def ventre(p): e=ell(p,(0,.40,-.015),(.19,.25,.245)); return np.maximum(e+.006*np.abs(np.sin(p[:,1]*34)),p[:,2]+.10)-.004
    def cretes(p): return np.minimum.reduce([epine(p,(0,.66,.18),.09),epine(p,(0,.53,.235),.10),epine(p,(0,.39,.245),.09)])
    def epine(p,c0,h): return horn(p,c0,A(*c0)+A(0,h*.6,h*.55),A(*c0)+A(0,h*.75,h*1.25),h*.48,.004)
    def ecailles(p): return np.sin(p[:,1]*70)*np.sin(np.arctan2(p[:,0],-p[:,2])*16+np.floor(p[:,1]*70/np.pi)*np.pi/2)
    def queue(p): return chain(p,A((0,.0,-.06),(0,-.02,.12),(0,.01,.30),(0,.08,.46)),A(.13,.105,.075,.045))+.003*ecailles(p[:,[0,2,1]])
    def qc(p): return np.minimum.reduce([epine(p,(0,.075,.10),.07),epine(p,(0,.07,.26),.06)])
    def fleche(p): return sm(cone(p,(0,.09,.47),(0,.17,.66),.034,.006),cone(ab(p),(0,.10,.50),(.095,.10,.49),.030,.008),.03)
    def tete(p):
        q=ab(p); d=ell(p,(0,.33,.02),(.325,.285,.295)); d=sm(d,ell(p,(0,.195,-.24),(.225,.135,.20)),.09); d=sm(d,ell(q,(.20,.17,-.12),(.13,.11,.13)),.06); d=sm(d,cone(q,(.11,.510,-.232),(.27,.490,-.165),.036,.032),.05); d=ss(d,sph(q,(.185,.375,-.30),.105),.04)
        d=sm(d,sph(q,(.075,.265,-.405),.040),.03); d=ss(d,sph(q,(.080,.275,-.445),.016),.014); d=ss(d,chain(q,A((0,.135,-.455),(.10,.130,-.42),(.185,.165,-.31),(.235,.205,-.20)),A(.008,.009,.009,.006)),.014); return d+.003*ecailles(p)
    def museau(p): return np.maximum(ell(p,(0,.185,-.235),(.218,.122,.200))-.006,p[:,1]-.125)
    def cornes(p): return horn(ab(p),(.185,.55,.06),(.28,.74,.10),(.22,.86,.24),.060,.006)+.004*np.sin(p[:,1]*110)
    def cr(p): return np.minimum(epine(p,(0,.60,.0),.10),epine(p,(0,.55,.17),.10))
    def oreilles(p): q=ab(p); r=q-A(.36,.33,.08); return np.maximum(np.abs(r[:,2]-.5*r[:,0])-.014,ell(r,(.05,.04,0),(.14,.09,.2)))*.7
    def joues(p): return ell(ab(p),(.255,.205,-.195),(.045,.032,.045))
    def quenotte(p): return dent(ab(p),(.115,.140,-.405),-.045,.016)
    def aile(k):
        A0=A(0,0,0); doigts=[(k*.50,.20,.05),(k*.52,.0,.20),(k*.36,-.10,.30)]
        def os_(p): d=cone(p,A0,(k*.20,.15,.0),.034,.024); return np.minimum.reduce([d]+[cone(p,(k*.20,.15,.0),f,.020,.007) for f in doigts])
        def peau(p): c=(k*.20,.15,.0); f=doigts; return np.minimum.reduce([tri(p,A0,c,f[2],.011),tri(p,c,f[0],A(*f[0])*.42+A(*f[1])*.42+A(*c)*.16,.008),tri(p,c,A(*f[0])*.42+A(*f[1])*.42+A(*c)*.16,f[1],.008),tri(p,c,f[1],A(*f[1])*.42+A(*f[2])*.42+A(*c)*.16,.008),tri(p,c,A(*f[1])*.42+A(*f[2])*.42+A(*c)*.16,f[2],.011)])
        return [(os_,d_,P_,0),(peau,o,P_,.06)]
    def bras(k):
        def b(p): d=chain(p,A((0,0,0),(k*.03,-.10,-.02),(k*.01,-.18,-.08)),A(.060,.050,.042)); return sm(d,ell(p,(k*.0,-.205,-.10),(.050,.042,.052)),.02)
        def g(p): return np.minimum.reduce([cone(p,((i-1)*.032,-.215,-.135),((i-1)*.035,-.24,-.165),.013,.003) for i in range(3)])
        return [(b,c,P_,0),(g,v,C_,0)]
    return dict(body=[(corps,c,P_,0),(pieds,d_,P_,0),(gr,v,C_,0),(ventre,v,P_,0),(cretes,o,P_,0)],tail=[(queue,c,P_,0),(qc,o,P_,0),(fleche,o,P_,0)],head=[(tete,c,P_,0),(museau,v,P_,0),(cornes,v,C_,0),(cr,o,P_,0),(oreilles,o,P_,0),(joues,'d98a7a',P_,0),(quenotte,'f4ecd2',C_,0)]+oeil(None,.180,.372,-.235,.092,'d98f1f',.1,.66),wingL=aile(-1),wingR=aile(1),armL=bras(-1),armR=bras(1))
# =====================================================================  BISCUIT, le chien
def biscuit():
    f='b9793a'; f2='8a5226'; cr='ead9b4'; n='221a18'; b='2f6970'
    def poil(p,a=.008,s=0): return a*np.abs(noise(p*A(1,.55,1),26,s))+.004*noise(p,60,s)
    def corps(p): d=ell(p,(0,.02,-.12),(.185,.185,.20)); d=sm(d,ell(p,(0,.0,.13),(.165,.160,.20)),.12); d=sm(d,cone(p,(0,.08,-.22),(0,.20,-.34),.135,.13),.08); return d+poil(p)
    def poitrail(p): d=ell(p,(0,-.03,-.20),(.125,.155,.155)); return d+poil(p,.014,3)-.004
    def tache(p): return np.maximum(corps(p)-.004,ell(p,(.06,.17,.14),(.15,.13,.17))+.02*noise(p,14))
    def foulard(p):
        S=np.minimum(corps(p),poitrail(p)); c=np.maximum(np.abs(S-.004)-.020,np.abs((p@nrm((0,.62,-.78)))-.215)-.036); t=np.maximum(np.abs(S-.006)-.022,np.maximum(np.maximum(np.abs(p[:,0])*1.15-(p[:,1]+.13)*.9,p[:,1]-.06),p[:,2]+.12)); return np.minimum(c,t)
    def med(p): return cyl(p,(0,.045,-.395),(0,.045,-.375),.036,.006)
    def tete(p):
        q=ab(p); d=ell(p,(0,.12,.0),(.222,.190,.195)); d=sm(d,ell(p,(0,.025,-.20),(.105,.080,.135)),.07); d=sm(d,ell(q,(.10,.035,-.10),(.10,.085,.09)),.05); d=ss(d,sph(q,(.095,.145,-.200),.042),.03); d=sm(d,cone(q,(.05,.222,-.170),(.13,.198,-.150),.020,.018),.03); return d+poil(p,.006,1)
    def museau(p): q=ab(p); d=ell(p,(0,.005,-.215),(.098,.066,.125)); d=sm(d,ell(q,(.040,-.005,-.285),(.050,.045,.055)),.02); d=ss(d,chain(q,A((0,-.005,-.345),(.0,-.035,-.33),(.075,-.045,-.27)),A(.006,.006,.006)),.01); return d+poil(p,.004,2)-.004
    def liste(p): return np.maximum(tete(p)-.005,ell(p,(0,.20,-.17),(.038,.16,.10)))
    def truffe(p): return sm(ell(p,(0,.045,-.335),(.044,.032,.030)),sph(p,(0,.025,-.330),.018),.02)
    def langue(p): return ell(p,(.02,-.070,-.265),(.036,.042,.026))
    def oreille(p): d=ell(p,(0,-.10,.01),(.042,.165,.085)); d=sm(d,ell(p,(0,.005,0),(.075,.060,.075)),.05); return d+poil(p,.010,5)
    def patte(p): d=chain(p,A((0,.02,0),(0,-.10,.012),(0,-.19,0)),A(.078,.058,.052)); return d+poil(p,.005,6)
    def pied(p):
        d=ell(p,(0,-.215,-.018),(.066,.040,.080))
        for i in range(3): d=sm(d,sph(p,((i-1)*.036,-.222,-.080+.008*abs(i-1)),.027),.010)
        return np.maximum(d,-.25-p[:,1])
    def queue(p): return chain(p,A((0,0,-.03),(0,.01,.10),(0,.05,.21),(0,.12,.30)),A(.045,.058,.062,.030))+poil(p,.014,7)
    def bout(p): return ell(p,(0,.115,.285),(.05,.065,.06))+poil(p,.012,8)
    return dict(body=[(corps,f,F_,0),(poitrail,cr,F_,0),(tache,f2,F_,0),(foulard,b,T_,0),(med,'c79a3c',M_,0)],head=[(tete,f,F_,0),(museau,cr,F_,0),(liste,cr,F_,0),(truffe,n,M_,0),(langue,'c4646a',P_,0)]+oeil(None,.095,.140,-.158,.044,'6a3c1a',.05,.80),oreille=[(oreille,f2,F_,0)],patte=[(patte,f,F_,0),(pied,cr,F_,0)],tail=[(queue,f,F_,0),(bout,cr,F_,0)])
# =====================================================================  SINGE
def singe():
    f='5e3f28'; f2='4a301f'; pe='c79a72'; b='c05a28'
    def poil(p,a=.008,s=0): return a*np.abs(noise(p*A(1,.5,1),24,s))
    def corps(p): d=ell(p,(0,.16,0),(.165,.185,.145)); d=sm(d,ell(p,(0,.32,0),(.185,.10,.125)),.06); return d+poil(p)
    def ventre(p): return ell(p,(0,.16,-.045),(.115,.145,.112))+poil(p,.003)
    def fou(p): d=np.maximum(np.abs(ell(p,(0,.33,0),(.17,.10,.14)))-.022,np.abs(p[:,1]-.375+.20*p[:,2]*-1)-.034); n=np.minimum(sph(p,(0,.335,-.150),.032),np.minimum(cone(p,(0,.33,-.15),(.05,.23,-.165),.020,.030),cone(p,(0,.33,-.15),(-.04,.24,-.165),.020,.028))); return np.minimum(d,n)
    def tete(p): d=ell(p,(0,.18,.02),(.185,.180,.170)); t=np.minimum.reduce([horn(p,(x,.33,-.02),(x*1.3,.41,-.02),(x*2+.02,.42,-.09),.034,.004) for x in(-.04,0,.045)]); return sm(d,t,.03)+poil(p,.008,2)
    def face(p):
        q=ab(p); d=ell(p,(0,.085,-.105),(.125,.085,.105)); d=sm(d,ell(q,(.066,.205,-.10),(.080,.080,.080)),.03); d=sm(d,cone(q,(.035,.262,-.158),(.11,.250,-.130),.016,.014),.02); d=ss(d,sph(q,(.070,.205,-.195),.036),.02); d=sm(d,ell(p,(0,.145,-.185),(.035,.022,.022)),.02); d=ss(d,sph(q,(.013,.142,-.208),.008),.006); return ss(d,chain(q,A((0,.060,-.215),(.05,.062,-.198),(.095,.088,-.150)),A(.006,.007,.004)),.010)
    def oreil(p): q=ab(p); return ss(ell(q,(.205,.175,.02),(.052,.072,.030)),ell(q,(.215,.175,-.012),(.030,.046,.022)),.01)
    def bras(k):
        def b(p): return chain(p,A((0,.01,0),(k*.015,-.14,.01),(0,-.27,-.01)),A(.066,.052,.050))+poil(p,.006,k)
        def m(p):
            d=ell(p,(0,-.325,-.012),(.045,.046,.036))
            for i in range(3): d=sm(d,cone(p,((i-1)*.028,-.345,-.015),((i-1)*.032,-.390,-.035),.017,.013),.008)
            return sm(d,cone(p,(-k*.035,-.315,-.02),(-k*.055,-.350,-.045),.016,.012),.01)
        return [(b,f,F_,0),(m,pe,P_,0)]
    def jambe(k):
        def j(p): return chain(p,A((0,.01,0),(0,-.12,-.012),(0,-.23,.01)),A(.076,.060,.048))+poil(p,.006,k)
        def pi(p):
            d=ell(p,(0,-.282,-.03),(.055,.034,.082))
            for i in range(3): d=sm(d,cone(p,((i-1)*.033,-.288,-.09),((i-1)*.038,-.292,-.130),.018,.013),.008)
            return np.maximum(sm(d,cone(p,(-k*.05,-.285,-.04),(-k*.08,-.292,-.075),.017,.012),.01),-.32-p[:,1])
        return [(j,f,F_,0),(pi,pe,P_,0)]
    def queue(p): return chain(p,bez((0,0,-.02),(0,-.05,.42),(0,.26,.40),9),.036)*1.+0 if False else np.minimum(chain(p,bez((0,0,-.02),(0,-.06,.36),(0,.16,.40),8),.034),chain(p,bez((0,.16,.40),(0,.32,.42),(0,.27,.25),7),A(.034,.032,.030,.028,.026,.024,.020)))+poil(p,.005)
    return dict(body=[(corps,f,F_,0),(ventre,pe,P_,0),(fou,b,T_,0)],head=[(tete,f,F_,0),(face,pe,P_,0),(oreil,pe,P_,0)]+oeil(None,.068,.203,-.158,.034,'6a3c1a',.05,.72),armL=bras(-1),armR=bras(1),legL=jambe(-1),legR=jambe(1),tail=[(queue,f2,F_,0)])
# =====================================================================  LUMI, la petite créature volante
def lumi():
    c='f2d99a'; c2='fff1c4'; o='e79a4a'
    def duvet(p,a=.014,s=0): return a*np.abs(noise(p,20,s))+.005*noise(p,52,s)
    def corps(p):
        q=ab(p); d=ell(p,(0,0,0),(.225,.215,.205)); d=sm(d,cone(p,(0,.17,-.02),(.02,.27,-.06),.07,.02),.05); d=sm(d,ell(q,(.13,-.03,-.10),(.085,.075,.09)),.05); return d+duvet(p)
    def face(p): return ell(p,(0,-.01,-.075),(.155,.135,.150))+.002*noise(p,40)
    def pattes(p): q=ab(p); return np.minimum(ell(q,(.095,-.205,-.075),(.042,.036,.052)),ell(q,(.095,-.205,.09),(.042,.036,.05)))+duvet(p,.005)
    def nez(p): return ell(p,(0,-.012,-.226),(.017,.012,.012))
    def bouche(p): return chain(ab(p),A((0,-.050,-.224),(.022,-.056,-.221),(.040,-.044,-.217)),A(.005,.005,.004))
    def joues(p): return ell(ab(p),(.105,-.035,-.180),(.030,.019,.022))
    def cristal(p): q=np.abs(p-A(0,.145,-.180)); return (q[:,0]*.9+q[:,1]*.62+q[:,2]*.9-.042)*.6
    def oreille(k):
        def e(p): return chain(p,A((0,-.03,0),(0,.05,0),(k*.035,.17,.03)),A(.052,.056,.014))+duvet(p,.008)
        def i(p): return ell(p,(k*.004,.05,-.034),(.026,.056,.026))
        return [(e,c,F_,0),(i,o,P_,0)]
    def oeil_(p): return oeil(None,.082,.026,-.170,.052,'3f8f96',.15,.86,'2a2230')
    return dict(body=[(corps,c,F_,.05),(face,c2,F_,.05),(pattes,c2,F_,0),(nez,'8a4a34',P_,0),(bouche,'6a3a30',P_,0),(joues,o,P_,0),(cristal,'7ff0ff',M_,1.4)]+oeil_(None),oreilleL=oreille(-1),oreilleR=oreille(1))
# =====================================================================  SOLDATS de la base
def soldat(v=0):
    ve=('56663a','56663a','8a7650')[v]; ve2=('3f4c2c','3f4c2c','66573a')[v]; pan=('6b7048','6b7048','a08f66')[v]; pe=('cf9f78','cf9f78','a5704a')[v]; cu='4a3020'; or_='c79a3c'
    def buste(p):
        q=ab(p); d=ell(p,(0,.93,0),(.235,.20,.165)); d=sm(d,ell(p,(0,1.22,.0),(.275,.24,.175)),.12); d=sm(d,sph(q,(.26,1.375,0),.105),.08); d=sm(d,cone(p,(0,1.38,0),(0,1.49,0),.10,.09),.04); return d+plis(p,11,.008,v)
    def bassin(p): return ell(p,(0,.82,0),(.245,.125,.18))+plis(p,10,.005)
    def gilet(p): d=np.abs(buste(p)-.018)-.040; d=np.maximum(np.maximum(d,.95-p[:,1]),p[:,1]-1.37+.5*st(.12,.24,np.abs(p[:,0]))*0); return ss(np.maximum(d,np.abs(p[:,0])-.24),sph(p,(0,1.45,-.12),.13),.02)
    def poches(p): q=ab(p); return np.minimum.reduce([box(q,(.125,1.10,-.222),(.062,.062,.034),.018),box(q,(.125,1.235,-.225),(.058,.036,.024),.014),box(q,(0,1.00,-.212),(.05,.045,.03),.014)])
    def rabats(p): q=ab(p); return np.minimum(box(q,(.125,1.145,-.232),(.068,.018,.036),.010),sph(q,(.125,1.128,-.270),.011))
    def ceint(p): return np.maximum(np.abs(ell(p,(0,.85,0),(.252,.40,.185))+.004)-.026,np.abs(p[:,1]-.865)-.032)
    def boucle(p): b=box(p,(0,.865,-.198),(.046,.036,.014),.010); return np.maximum(b,-box(p,(0,.865,-.22),(.026,.018,.03),.005))
    def sac(p): return sm(box(p,(0,1.15,.265),(.175,.215,.090),.055),box(p,(0,1.02,.335),(.12,.08,.05),.03),.03)+plis(p,8,.006,3)
    def roul(p): return cyl(p,(-.19,1.405,.265),(.19,1.405,.265),.068,.03)+.004*np.sin(np.arctan2(p[:,1]-1.405,p[:,2]-.265)*3+ln(p[:,[1,2]]-A(1.405,.265))*200)
    def sang(p): q=ab(p); return np.minimum(np.maximum(np.abs(buste(p)-.040)-.034,np.abs(q[:,0]-.165)-.022),np.minimum(ring(p-A(.10,1.405,.265),(0,0,0),(1,0,0),.069,.010),ring(p+A(.10,-1.405,-.265),(0,0,0),(1,0,0),.069,.010)))+np.maximum(0,.95-p[:,1])+np.maximum(0,p[:,1]-1.48)
    H=1.71
    def tete(p):
        t=p-A(0,H,0); q=ab(t); d=ell(t,(0,.045,.015),(.172,.200,.185)); d=sm(d,ell(t,(0,-.085,-.045),(.130,.115,.130)),.06); d=sm(d,cone(q,(.115,-.05,.0),(.045,-.160,-.115),.042,.040),.04)
        d=ss(d,ell(q,(.070,.020,-.200),(.045,.028,.040)),.025); d=sm(d,cone(t,(0,.030,-.165),(0,-.045,-.208),.016,.026),.022); d=sm(d,sph(q,(.021,-.050,-.190),.016),.012); d=sm(d,cone(q,(.025,.062,-.180),(.105,.066,-.150),.018,.015),.02)
        d=sm(d,ell(t,(0,-.100,-.150),(.055,.022,.030)),.02); d=ss(d,cone(q,(0,-.100,-.186),(.042,-.098,-.172),.005,.004),.008); d=sm(d,ell(q,(.180,.0,.02),(.020,.048,.032)),.015); return sm(d,cone(t,(0,-.28,.02),(0,-.10,.02),.085,.085),.03)
    def yeux(p): return p-A(0,H,0)
    def ey():
        L=oeil(None,.068,.018,-.142,.031,'5a3a1c',0,.62); return [((lambda f:(lambda p:f(p-A(0,H,0))))(f),c,m,l) for f,c,m,l in L]
    def sourc(p): return cone(ab(p-A(0,H,0)),(.032,.066,-.194),(.108,.070,-.158),.010,.007)
    def chev(p): t=p-A(0,H,0); return np.maximum(ell(t,(0,.045,.022),(.180,.205,.192)),np.maximum(-.01-t[:,2]*1.0,.00-t[:,1]-.10*0-.10))+.003*noise(t,60)
    def casque(p):
        t=p-A(0,H,0); d=np.abs(ell(t,(0,.085,.012),(.212,.195,.222)))-.024; d=np.maximum(d,.065-.10*t[:,2]*-1-t[:,1]); return d
    def bordc(p): t=p-A(0,H,0); r=ell(t,(0,.075,.005),(.248,.21,.262)); return np.maximum(np.abs(r)-.016,np.abs(t[:,1]-.072-.10*t[:,2])-.018)
    def lun(p): t=p-A(0,H,0); q=ab(t); return np.maximum(np.minimum(ring(q,(.078,.170,-.232),nrm((.30,.35,-.9)),.050,.014),cone(t,(-.02,.175,-.248),(.02,.175,-.248),.012,.012)),-1)
    def ver(p): return ell(ab(p-A(0,H,0)),(.078,.170,-.226),(.048,.046,.018))
    def jug(p): t=p-A(0,H,0); return np.maximum(np.abs(ell(t,(0,-.02,-.02),(.172,.184,.144)))-.013,np.abs(t[:,2]+.03+.25*(t[:,1]+.0))-.014)+np.maximum(0,t[:,1]-.08)
    def casquette(p): t=p-A(0,H,0); d=np.maximum(ell(t,(0,.19,.01),(.265,.125,.265)),.17-t[:,1]-.15*t[:,2]); b=np.maximum(ell(t,(0,.105,.012),(.205,.21,.215)),.09-t[:,1]); return sm(d,b,.02)+plis(p,6,.004)
    def visiere(p): t=p-A(0,H,0); return np.maximum(np.maximum(np.abs(t[:,1]-.110-.35*(t[:,2]+.20)+.8*t[:,0]**2)-.012,ln(t[:,[0,2]]/A(1,1)-A(0,-.13))-.205),t[:,2]+.13)*.8
    def insigne(p): t=p-A(0,H,0); return np.minimum(ell(t,(0,.205,-.262),(.040,.048,.016)),np.maximum(np.abs(ell(t,(0,.105,.012),(.212,.21,.222)))-.010,np.abs(t[:,1]-.135)-.012))
    def meds(p): return np.minimum(cyl(ab(p),(.14,1.31,-.225),(.14,1.31,-.205),.034,.006),1e3+p[:,0]*0)
    def epaul(p): q=ab(p); return np.maximum(np.abs(buste(p)-.015)-.036,np.maximum(np.abs(q[:,0]-.27)-.085,np.maximum(np.abs(p[:,2])-.10,1.34-p[:,1])))
    def moust(p): t=p-A(0,H,0); return horn(ab(t),(.008,-.076,-.200),(.05,-.080,-.200),(.095,-.050,-.165),.017,.004)
    corps=[(buste,ve,T_,0),(bassin,pan,T_,0),(gilet,ve2,C_,0),(poches,pan,T_,0),(rabats,cu,C_,0),(ceint,cu,C_,0),(boucle,or_,M_,0),(sac,'6a5a3a',T_,0),(roul,'7a6a48',T_,0),(sang,cu,C_,0),(tete,pe,P_,0),(sourc,'3a2618',F_,0),(chev,'3a2618',F_,0)]+ey()
    if v<2: corps+=[(casque,ve2,M_,0),(bordc,'33402a',M_,0),(lun,cu,C_,0),(ver,'d08a34',M_,0),(jug,cu,C_,0)]
    else: corps+=[(casquette,'3f4a30',T_,0),(visiere,'1d1a18',C_,0),(insigne,or_,M_,0),(meds,or_,M_,0),(epaul,or_,M_,0),(moust,'3a2618',F_,0)]
    if v==1: corps+=[(lambda p:np.maximum(box(p,(-.28,1.30,0),(.02,.02,.02)),1),'c0392e',T_,0)]
    def jambe(k):
        def j(p): d=cone(p,(0,.03,0),(0,-.36,-.01),.142,.110); d=sm(d,cone(p,(0,-.36,-.01),(0,-.56,.01),.112,.108),.04); return np.maximum(d,-.58-p[:,1])+plis(p,14,.009,k)
        def g(p): d=ell(p,(0,-.35,-.085),(.092,.095,.055)); return d
        def b(p): d=cone(p,(0,-.46,.008),(0,-.66,.015),.080,.086); d=sm(d,ell(p,(0,-.695,-.055),(.100,.075,.165)),.05); return np.maximum(d,-.77-p[:,1])
        def s(p): return np.maximum(np.minimum(ell(p,(0,-.70,-.055),(.112,.10,.178)),ell(p,(0,-.70,.02),(.105,.12,.11))),np.abs(p[:,1]+.750)-.022)
        def l(p): return np.minimum.reduce([cone(p,(-.045,-.50-.045*i,-.088-.012*i),(.045,-.50-.045*i,-.088-.012*i),.009,.009) for i in range(4)])
        return [(j,pan,T_,0),(g,ve2,C_,0),(b,'33241b',C_,0),(s,'1b1714',C_,0),(l,'a08a62',T_,0)]
    def bras(k):
        def b(p): d=cone(p,(-k*.015,-.01,0),(k*.01,-.26,.0),.104,.086); d=sm(d,cone(p,(k*.01,-.26,0),(0,-.46,0),.088,.076),.03); return np.maximum(d,-.48-p[:,1])+plis(p,15,.007,k)
        def r(p): return np.maximum(np.abs(cone(p,(0,-.40,0),(0,-.50,0),.080,.075))-.016,np.abs(p[:,1]+.47)-.026)
        def g(p):
            d=ell(p,(0,-.575,-.01),(.070,.075,.062))
            for i in range(4): d=sm(d,cone(p,((i-1.5)*.032,-.60,-.03),((i-1.5)*.030,-.650,-.062),.021,.017),.008)
            return sm(d,cone(p,(-k*.055,-.555,-.03),(-k*.070,-.61,-.075),.021,.016),.012)
        L=[(b,ve,T_,0),(r,ve2,T_,0),(g,cu,C_,0)]
        if v==1 and k<0: L.append((lambda p:np.maximum(np.abs(cone(p,(0,.0,0),(0,-.26,0),.112,.09))-.012,np.abs(p[:,1]+.15)-.055),'ddd6c4',T_,0)); L.append((lambda p:np.minimum(box(p,(-.115,-.15,0),(.02,.036,.012)),box(p,(-.115,-.15,0),(.02,.012,.036))),'c0392e',T_,0))
        if v==2: L.append((lambda p:np.minimum(np.maximum(np.abs(cone(p,(0,-.40,0),(0,-.50,0),.085,.080))-.013,np.abs(p[:,1]+.40)-.009),1e3+p[:,0]*0),or_,M_,0))
        if k>0:
            X=-.12
            L+=[(lambda p:np.minimum.reduce([box(p,(X,-.585,-.26),(.034,.052,.20),.014),box(p,(X,-.545,-.24),(.018,.016,.22),.006),cyl(p,(X,-.575,-.44),(X,-.575,-.92),.017,.004),cyl(p,(X,-.575,-.86),(X,-.575,-.96),.026,.006),box(p,(X,-.525,-.70),(.007,.030,.012),.004)]),'33363a',M_,0),
                (lambda p:np.minimum.reduce([box(p,(X,-.585,-.54),(.036,.040,.115),.016),sm(cone(p,(X,-.58,-.06),(X,-.62,.17),.036,.046),box(p,(X,-.63,.17),(.026,.066,.03),.014),.03),cone(p,(X,-.61,-.13),(X,-.70,-.09),.028,.024)]),'6b4426',C_,0),
                (lambda p:chain(p,A((X,-.63,-.27),(X,-.71,-.285),(X,-.79,-.325)),A(.026,.027,.025)),'23262a',M_,0)]
        return L
    return dict(body=corps,legL=jambe(-1),legR=jambe(1),armL=bras(-1),armR=bras(1))
# =====================================================================  KART (peinture et casque teintés dans le jeu : lumière .009 = peinture, .017 = casque)
def kart():
    N_='22252a'; F='6d7276'; PT,CQ=.009,.017
    def coque(p):
        q=ab(p); w=.50-.16*st(-.1,-1.0,p[:,2])+.02*st(.2,1.,p[:,2]); d=np.maximum(np.abs(p[:,0])-w,np.maximum(np.abs(p[:,1]+.02)-.125+.05*st(-.5,-1.15,p[:,2]),np.abs(p[:,2]+.06)-1.10))*.75
        d=sm(d,ell(p,(0,.075,-.80),(.30,.15,.40)),.10); d=sm(d,ell(q,(.50,.04,.10),(.135,.15,.48)),.08); d=sm(d,ell(p,(0,.10,.75),(.40,.20,.34)),.10); return ss(d,ell(p,(0,.26,.02),(.33,.25,.46)),.03)
    def bande_(p): return np.maximum(coque(p)-.006,np.abs(p[:,0])-.075)
    def pare(p): return np.minimum(chain(p,A((-.62,-.05,-1.02),(-.40,-.05,-1.20),(.40,-.05,-1.20),(.62,-.05,-1.02)),.045),np.minimum(chain(p,A((-.55,-.05,1.12),(.55,-.05,1.12)),.045),box(p,(0,-.13,0),(.50,.025,1.05),.02)))
    def siege(p): d=sm(box(p,(0,.36,.40),(.23,.28,.05),.06),box(p,(0,.12,.18),(.23,.05,.24),.05),.08); return sm(d,box(ab(p),(.21,.24,.24),(.035,.12,.18),.04),.04)
    def aileron(p): return np.minimum(np.maximum(np.abs(p[:,1]-.62-.25*(p[:,2]-1.05))-.022,np.maximum(np.abs(p[:,0])-.70,np.abs(p[:,2]-1.05)-.17)),box(ab(p),(.70,.60,1.05),(.018,.12,.20),.015))*.9
    def mats_(p): q=ab(p); return np.minimum(cone(q,(.40,.20,.88),(.44,.60,1.04),.026,.022),np.minimum(chain(q,A((.18,.12,.98),(.24,.13,1.12),(.24,.16,1.22)),A(.05,.045,.05)),box(p,(0,.22,.92),(.17,.10,.13),.04)))
    def chrome(p): q=ab(p); return np.minimum(cyl(q,(.24,.16,1.16),(.24,.17,1.27),.056,.01),np.minimum(cone(q,(.42,-.03,-.72),(.60,-.03,-.72),.030,.030),cone(q,(.44,-.03,.72),(.60,-.03,.72),.034,.034)))
    def phares(p): return ell(ab(p),(.27,.07,-1.09),(.085,.055,.05))
    def volant(p): c=A(0,.42,-.35); n=nrm((0,np.sin(.8),np.cos(.8))); return np.minimum(ring(p,c,n,.185,.028),np.minimum(cone(p,c,c-n*.45,.028,.03),np.minimum(cone(p,c-A(.17,0,0),c+A(.17,0,0),.018,.018),sph(p,c,.045))))
    Y=.55; Z=.30
    def corps_(p): t=p-A(0,Y,Z); q=ab(t); d=ell(t,(0,.18,0),(.225,.27,.165)); d=sm(d,sph(q,(.20,.33,0),.095),.07); d=sm(d,cone(t,(0,.35,0),(0,.48,0),.09,.09),.05); d=sm(d,cone(q,(.10,-.12,-.04),(.14,-.20,-.50),.105,.075),.06); return d+plis(t,12,.007)
    def bras_(p): q=ab(p-A(0,Y,Z)); return chain(q,A((.24,.33,0),(.30,.10,-.22),(.19,-.03,-.50)),A(.082,.066,.052))+plis(p,15,.005)
    def gants_(p): return ell(ab(p),(.185,.50,-.24),(.062,.062,.062))
    def bottes(p): return ell(ab(p),(.14,.30,-.32),(.075,.075,.13))
    def casque(p): t=p-A(0,Y+.67,Z); d=ell(t,(0,.02,0),(.250,.255,.270)); d=sm(d,ell(t,(0,-.10,-.13),(.165,.115,.150)),.06); return ss(d,ell(t,(0,.035,-.25),(.205,.085,.14)),.02)
    def visiere(p): t=p-A(0,Y+.67,Z); return np.maximum(ell(t,(0,.02,0),(.238,.243,.258)),np.maximum(np.abs(t[:,1]-.035)-.11,t[:,2]+.06))
    def filet(p): t=p-A(0,Y+.67,Z); return np.maximum(np.abs(ell(t,(0,.02,0),(.250,.255,.270)))-.012,np.maximum(np.abs(t[:,0])-.035,-t[:,1]+.13))
    def foul(p): t=p-A(0,Y,Z); d=ring(t,(0,.43,0),(0,1,0),.105,.055)+plis(p,12,.006); return np.minimum(d,chain(t,A((.05,.42,.12),(.08,.40,.30),(.03,.44,.46)),A(.05,.055,.03)))
    def harnais(p): t=p-A(0,Y,Z); q=ab(t); return np.maximum(np.abs(corps_(p)-.004)-.012,np.maximum(np.abs(q[:,0]-.115)-.026,np.maximum(-.02-t[:,1],t[:,1]-.38)))
    def pneu(p): r=ln(p[:,1:]); th=np.arctan2(p[:,1],p[:,2]); d=np.sqrt((np.maximum(np.abs(r-.215)-.045,0))**2+(np.maximum(np.abs(p[:,0])-.095,0))**2)-.042; return d+.008*(np.cos(th*16+np.sign(p[:,0])*1.2)>.45)*st(.24,.27,r)
    def jante(p):
        r=ln(p[:,1:]); th=np.arctan2(p[:,1],p[:,2]); d=np.maximum(np.abs(p[:,0])-.122,r-.185); d=ss(d,np.maximum(.105-np.abs(p[:,0])+.02,np.maximum(r-.155,-(np.abs(np.sin(th*2.5))*r-.026))),.01); return np.minimum(d,np.maximum(r-.045,np.abs(p[:,0])-.14))
    P=lambda c:c
    return dict(body=[(coque,'f4f4f4',M_,PT),(bande_,'ddd6c2',M_,0),(pare,N_,C_,0),(siege,'5a3a24',C_,0),(aileron,'f4f4f4',M_,PT),(mats_,'3a3d40',M_,0),(chrome,'a9adb0',M_,0),(phares,'fff0b8',M_,.9),(volant,N_,C_,0),(corps_,'d8d2c2',T_,0),(bras_,'d8d2c2',T_,0),(gants_,'5a3a24',C_,0),(bottes,'3a281c',C_,0),(casque,'f4f4f4',M_,CQ),(visiere,'20303c',M_,0),(filet,'ddd6c2',M_,0),(foul,'b5442e',T_,0),(harnais,'2a2a2c',C_,0)],roue=[(pneu,'26272a',C_,0),(jante,'b9bcbe',M_,0)])
# =====================================================================  BARQUE DE VILLE en bois peint
def batville():
    def demi(z): u=np.clip((-z-.55)/1.65,0,1); return .80*np.sqrt(np.clip(1-u**2.2,0,1))+.0
    def hau(z): return .50+.17*np.clip((-z-.6)/1.6,0,1)**2
    def plein(p,e=0):
        z=p[:,2]; h=np.clip((p[:,1]+.16)/.7,0,1); w=demi(z+.10*(1-h))*(.62+.38*h**.6)-e; return np.maximum(np.maximum((np.abs(p[:,0])-w)*.62,np.maximum(z-1.67+e,-2.20+e-z)),np.maximum(-.16+e-p[:,1],p[:,1]-hau(z)))
    def coque(p): i=np.maximum(plein(p,.075),.04-p[:,1]); d=np.maximum(plein(p),-np.maximum(plein(p-A(0,.35,0),.075)*1.,.10-p[:,1])); d=np.maximum(plein(p),-inter(p)); return d+.006*np.abs(np.sin((p[:,1]+.2)*26))
    def inter(p): z=p[:,2]; h=np.clip((p[:,1]+.16)/.7,0,1); w=demi(z+.10*(1-h)+-.09)*(.62+.38*h**.6)-.075; return np.maximum(np.maximum((np.abs(p[:,0])-w)*.62,np.maximum(z-1.58,-2.08-z)),.10-p[:,1])
    def lisse(p): z=p[:,2]; y=hau(z); d=np.maximum((np.abs(np.abs(p[:,0])-np.maximum(demi(z)-.03,0)))*.75,np.abs(p[:,1]-y)); r=np.sqrt(((np.abs(p[:,0])-np.maximum(demi(z)-.03,0))*.75)**2+(p[:,1]-y)**2)-.052; return np.maximum(r,np.maximum(z-1.68,-2.24-z))
    def poupe(p): return box(p,(0,.50,1.64),(.80,.055,.055),.03)
    def bancs(p): return np.minimum.reduce([box(p,(0,.33,z),(w,.030,.15),.015) for z,w in((.95,.74),(.05,.74),(-.85,.66))])+.003*np.sin(p[:,2]*60)
    def membr(p): return np.maximum(np.abs(plein(p,.085))-.022,np.maximum(np.abs(((p[:,2]+.25)%.62)-.31)-.03,.08-p[:,1]))
    def plancher(p): return np.maximum(np.maximum(inter(p)-.01,np.abs(p[:,1]-.105)-.018),1.0*(np.abs(((p[:,0]+.06)%.12)-.06)-.053))
    def corde(p): return np.minimum(ring(p,(.0,.36,-1.55),nrm((.1,1,.1)),.15,.030),ring(p,(.02,.41,-1.56),nrm((-.1,1,.05)),.13,.028))+.004*np.sin(p[:,0]*120+p[:,2]*90)
    def bouees(p): q=ab(p); return np.minimum.reduce([ell(q,(.86,.20,z),(.075,.17,.075)) for z in(.9,-.35)])
    def liens(p): q=ab(p); return np.minimum.reduce([cone(q,(.86,.35,z),(.80,.55,z),.012,.012) for z in(.9,-.35)])
    def rames(p): return np.minimum(cone(p,(.42,.40,1.35),(.50,.44,-1.05),.024,.022),box(p,(.51,.45,-1.35),(.075,.014,.26),.012))
    def proue(p): return np.minimum(ring(p,(0,.70,-2.22),(1,0,0),.050,.016),box(p,(0,.62,-2.18),(.05,.09,.07),.02))
    def capot(p): d=box(p,(0,.88,1.74),(.155,.145,.19),.08); return sm(d,box(p,(0,.70,1.74),(.12,.06,.15),.04),.03)
    def bandeau(p): return np.maximum(capot(p)-.008,np.abs(p[:,1]-.85)-.022)
    def fut(p): return np.minimum.reduce([box(p,(0,.30,1.78),(.052,.42,.085),.03),box(p,(0,.56,1.66),(.10,.09,.06),.02),box(p,(0,-.02,1.80),(.12,.014,.15),.01),cone(p,(0,.86,1.58),(.03,.90,1.18),.022,.026)])
    def helice(p): d=ell(p,(0,-.20,1.80),(.055,.055,.15)); 
    def helice(p):
        d=ell(p,(0,-.20,1.80),(.055,.055,.15)); t=p-A(0,-.20,1.93); th=np.arctan2(t[:,1],t[:,0]); r=ln(t[:,:2]); return np.minimum(d,np.maximum(np.maximum(np.abs(t[:,2]-.05*np.sin(th*3))-.012,r-.135),r*np.abs(np.sin(th*1.5))-.055))
    return dict(coque=[(coque,'c79a3a',M_,0),(lisse,'2d5876',M_,0),(poupe,'2d5876',M_,0),(bancs,'7a5230',C_,0),(membr,'6a4526',C_,0),(plancher,'8a6238',C_,0),(corde,'b89a68',T_,0),(bouees,'d8cfb8',C_,0),(liens,'8a7450',T_,0),(rames,'94683c',C_,0),(proue,'8d9092',M_,0)],moteur=[(capot,'b03a2a',M_,0),(bandeau,'e0d8c4',M_,0),(fut,'35393c',M_,0),(helice,'9a8a5a',M_,0)])
# nom : pièces, triangles visés sur ordi, plis (coude, genou) par partie, finesse (m)
LISTE=dict(kart=(kart,4600,{},.0080),batville=(batville,5200,{},.014),mutant=(mutant,5600,dict(legL=-.43,legR=-.43,armL=-.43,armR=-.43),.0095),boumeur=(boumeur,3600,{},.0085),megaBoumeur=(lambda:boumeur(True),4200,{},.0085),colosse=(colosse,6400,dict(legL=-.62,legR=-.62,armL=-.70,armR=-.70),.020),toilet=(toilet,3600,{},.0095),
    pikou=(pikou,5200,{},.0066),biscuit=(biscuit,4400,{},.0055),singe=(singe,3000,dict(armL=-.14,armR=-.14,legL=-.13,legR=-.13),.0055),lumi=(lumi,2600,{},.0045),soldat0=(lambda:soldat(0),5200,dict(legL=-.36,legR=-.36,armL=-.27,armR=-.27),.0075),soldat1=(lambda:soldat(1),5200,dict(legL=-.36,legR=-.36,armL=-.27,armR=-.27),.0075),soldat2=(lambda:soldat(2),5200,dict(legL=-.36,legR=-.36,armL=-.27,armR=-.27),.0075))

# part de triangles en plus pour ce qui se regarde de près
POIDS=dict(jante=2.6,coque=1.4,casque=1.4,reservoir=1.8,tete=2.4,crane=1.8,cristaux=2.6,face=1.8,machoire=1.4,main=1.3,poing=1.2,sac=.6,ventre=.8,corps=1.1,peau=1.3,bassin=.6,eau=.5,chev=.5,cheveux=1.2,j=.8,jean=.9,poches=1.3)
