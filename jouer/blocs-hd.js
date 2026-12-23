/* MEGA CHOOPS - graphismes « Blocs HD » (décembre 2026)
   Branché dans jouer/index.html par outils/brancher-blocs-hd.py (window.MCBlocsHD est appelé par le jeu).
   Change seulement l'image : textures des blocs, herbe, feuilles, nuages, ciel et lumière.
   Ne touche ni aux règles du jeu, ni à la sauvegarde. Une seule clé à lui, « mc-hd » (0 = graphismes classiques). */
(function () {
  'use strict';
  var CLE = 'mc-hd';
  var CASE = 8;         // l'herbe et les feuilles sont rangées par carrés de 8 blocs
  var BRUIT = 46;       // couche de la texture qui contient les grandes taches de couleur
  /* px : finesse des textures (2 blocs de large), rayon : distance de l'herbe (m), herbe : brins par bloc,
     large : largeur d'un brin, feuilles : feuilles par face de feuillage */
  var QUALITES = {
    ordi: { px: 512, rayon: 36, herbe: 34, large: 0.017, feuilles: 9, taille: 0.62 },
    tel: { px: 256, rayon: 22, herbe: 16, large: 0.028, feuilles: 4, taille: 0.86 }
  };

  /* ---------- dessin des textures ----------
     Chaque surface est calculée une fois par la carte graphique, au démarrage, sur un carré de 2 blocs qui se répète.
     u : position dans le carré (0 à 2). c : couleur, h : relief, r : rugosité, m : métal, e : lumière. */
  var OUTILS = [
    'precision highp float;varying vec2 vU;uniform sampler2D ov;uniform int passe;',
    'vec3 c;float h,r,m,e;',
    'float h1(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
    'float vn(vec2 p,vec2 P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,P),b=mod(i+1.,P);return mix(mix(h1(a),h1(vec2(b.x,a.y)),f.x),mix(h1(vec2(a.x,b.y)),h1(b),f.x),f.y);}',
    // n(u,f) : bruit doux, f taches par bloc. fb : le même avec des détails de plus en plus fins
    'float n(vec2 u,float f){return vn(u*f,vec2(f*2.));}',
    'float n2(vec2 u,vec2 f){return vn(u*f,f*2.);}',
    'float fb(vec2 u,float f){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(u*f+3.*float(i),vec2(f*2.));f*=2.;a*=.5;}return s;}',
    'float fb2(vec2 u,vec2 f){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(u*f+3.*float(i),f*2.);f*=2.;a*=.5;}return s;}',
    // cailloux : x = distance au bord, y = numéro au hasard
    'vec2 vo(vec2 u,float f){vec2 p=u*f,i=floor(p),q=fract(p);float a=9.,b=9.,k=0.;for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 o=vec2(x,y),w=mod(i+o,f*2.);vec2 d=o+.08+.84*vec2(h1(w+.5),h1(w+7.7))-q;float l=dot(d,d);if(l<a){b=a;a=l;k=h1(w+3.3);}else if(l<b)b=l;}return vec2(sqrt(b)-sqrt(a),k);}',
    'mat2 rot(float a){float x=cos(a),y=sin(a);return mat2(x,-y,y,x);}',
    // brins d'herbe vus de dessus
    'vec2 herbe(vec2 u){vec2 R=vec2(0.,.5);for(int L=0;L<4;L++){float l=float(L),G=10.+l*2.;vec2 p=u*G,i=floor(p);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 k=i+vec2(x,y),w=mod(k,G*2.)+l*41.;vec2 q=rot(h1(w+9.)*6.283)*(p-k-vec2(h1(w),h1(w+5.)));float t=q.x*.62+.5;if(t>0.&&t<1.){float g=.19*(1.-t*t)+.02,z=.16*l+.5*t;float a=smoothstep(g,g*.45,abs(q.y+.25*t*t));R=mix(R,vec2(z*(1.-.35*abs(q.y)/g),h1(w+3.)),a);}}}return R;}',
    // vraies petites feuilles qui se recouvrent
    'vec3 feuil(vec2 u,float G0,float gros){vec3 R=vec3(0.,.5,0.);for(int L=0;L<4;L++){float l=float(L),G=G0+l;vec2 p=u*G,i=floor(p);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++){vec2 k=i+vec2(x,y),w=mod(k,G*2.)+l*37.;vec2 q=rot(h1(w+9.)*6.283)*(p-k-vec2(h1(w),h1(w+5.)))/gros;float t=q.x*.9+.5;if(t>0.&&t<1.){float g=.36*sin(3.14*pow(t,.75));float s=abs(q.y);float a=smoothstep(g,g-.05,s);if(a>0.){float ne=smoothstep(.0,.035,s),z=.2+.2*l+.10*(1.-s/max(g,.01))-.05*(1.-ne);R=mix(R,vec3(z,h1(w+3.),ne),a);}}}}return R;}',
    'vec3 terre(vec2 u){float a=fb(u,3.);vec2 v=vo(u,7.);vec3 k=vec3(.235,.125,.062)*(.50+.95*a);float st=step(.74,v.y)*smoothstep(.06,.22,v.x);k=mix(k,vec3(.33,.28,.23)*(.55+v.y*.6),st);h=.055*a+.055*st+.015*n(u,40.);r=.95;return k*(.85+.3*n(u,23.));}',
    'vec3 roche(vec2 u){float a=fb(u,4.);vec2 w=u+.10*vec2(n(u,3.),n(u+.7,3.));vec2 v=vo(w,2.);vec2 v2=vo(w,6.);float cr=smoothstep(0.,.07,v.x);float f2=smoothstep(0.,.05,v2.x);h=.075*cr+.05*a+.012*f2;r=.80;return vec3(.235,.255,.295)*(.55+.80*a)*(.82+.36*v.y)*mix(.42,1.,cr)*mix(.86,1.,f2);}',
    'vec3 ecorce(vec2 u,float w){vec2 q=vec2(u.x+w*sin(u.y*3.1416*2.)*.06+.05*n2(u,vec2(2.,2.)),u.y);float a=fb2(q,vec2(7.,1.));float k=abs(fract(a*3.4)-.5)*2.;float f=fb2(q,vec2(26.,3.));h=.12*k*k+.03*f;r=.92;return vec3(.165,.083,.043)*(.36+1.0*k*(.6+.8*a))*(.75+.5*f);}',
    'vec3 planche(vec2 u){float y=u.y*4.,l=floor(y),x=u.x+h1(vec2(l,3.))*2.;float k=mod(floor(x),2.);vec2 f=vec2(fract(x),fract(y));float b=h1(vec2(l,k+7.));float g=fb2(vec2(u.x,u.y)+b*.0,vec2(2.,22.));float ve=fb2(u+vec2(0.,.02*sin(u.x*6.2832)),vec2(1.,9.));float ed=min(min(f.y,1.-f.y)*.25,min(f.x,1.-f.x));float E=smoothstep(0.,.016,ed);vec3 k3=vec3(.44,.235,.095)*(.55+.55*g+.35*ve)*(.78+.42*b);k3*=mix(.22,1.,E);float cl=smoothstep(.022,.014,length(vec2(min(f.x,1.-f.x)-.07,(f.y-.5)*.25)));k3=mix(k3,vec3(.06,.055,.05),cl);h=.045*E+.018*g+.012*cl;r=.66-.3*cl;return k3;}',
    'vec3 pave(vec2 u,vec2 nb,vec3 col,vec3 joint,float irr){vec2 p=u*nb;float l=floor(p.y);p.x+=mod(l,2.)*.5;vec2 f=fract(p),i=vec2(mod(floor(p.x),nb.x*2.),l);float b=h1(i+2.);vec2 d=min(f,1.-f)/nb;float ed=min(d.x,d.y)+irr*(n(u,14.)-.5)*.007;float E=smoothstep(.008,.022,ed);float g=fb(u,9.);h=.055*E+.02*g;r=mix(.95,.78,E);return mix(joint*(.7+.5*g),col*(.62+.62*b)*(.70+.55*g),E);}',
    'vec3 goudron(vec2 u){vec2 v=vo(u,26.);float a=fb(u,2.);h=.022*v.y*smoothstep(0.,.3,v.x);r=.86;return vec3(.060,.066,.080)*(.62+.35*a+.62*v.y);}',
    'vec3 beton(vec2 u){float a=fb(u,3.),b=fb(u,16.);float t=smoothstep(.52,.75,fb2(u,vec2(3.,1.)));vec2 v=vo(u,9.);float tr=step(.90,v.y)*smoothstep(.10,.2,v.x)*step(.5,n(u,5.));h=.022*a+.012*b-.03*tr;r=.88;return vec3(.42,.41,.385)*(.70+.36*a+.16*b)*(1.-.14*t)*(1.-.35*tr);}',
    'float cadre(vec2 f,float a,float b){float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));return smoothstep(a,b,d);}',
    'vec3 orr(vec2 u){float a=fb(u,3.),s=fb2(u,vec2(3.,30.));m=1.;r=.30+.22*a+.10*s;return vec3(.86,.50,.085)*(.80+.30*a);}',
    'vec4 dessin(vec2 u,float k){return texture2D(ov,vec2((k+clamp(fract(u.x),.004,.996))/4.,fract(u.y)));}'
  ].join('\n');

  var T = {
    grassTop: 'vec2 g=herbe(u);float l=fb(u,1.);c=mix(vec3(.050,.125,.014),vec3(.250,.430,.058),smoothstep(.05,.95,g.x));c*=.76+.50*g.y;c=mix(c,vec3(.33,.38,.075)*(.5+g.x*.6),smoothstep(.55,.9,g.y)*.32);h=.10*g.x;r=.84;',
    grassSide: 'c=terre(u);float y=fract(u.y);float d=.66+.15*n2(u,vec2(6.,1.)) +.13*n2(u,vec2(19.,1.))-.05;float b=n2(u,vec2(24.,3.)),b2=n2(u,vec2(47.,5.));float s=smoothstep(d-.012,d+.012,y);c*=1.-.45*smoothstep(d-.16,d,y)*(1.-s);vec3 k=mix(vec3(.040,.115,.012),vec3(.20,.37,.05),smoothstep(.15,.85,b*.6+b2*.4))*(.72+.45*smoothstep(d,1.,y));c=mix(c,k,s);h=mix(h,.09+.05*b+.02*b2,s);r=mix(r,.84,s);',
    dirt: 'c=terre(u);',
    stone: 'c=roche(u);',
    woodSide: 'c=ecorce(u,0.);',
    woodTop: 'vec2 f=fract(u)-.5;float d=length(f)*(1.+.10*(n(u,3.)-.5));float a=.5+.5*sin(d*88.+fb(u,4.)*5.);float ec=smoothstep(.43,.46,d);float ray=smoothstep(.9,1.,sin(atan(f.y,f.x)*7.+n(u,2.)*4.))*smoothstep(.10,.3,d);c=mix(vec3(.46,.265,.115)*(.68+.42*a)*(1.-.35*ray),vec3(.11,.056,.030)*(.5+fb(u,9.)),ec);h=.03*a*(1.-ec)+.05*ec;r=.8;',
    leaves: 'vec3 f=feuil(u,4.,1.30);c=mix(vec3(.014,.038,.008),mix(vec3(.050,.135,.018),vec3(.215,.345,.050),f.y*f.y),smoothstep(.08,.55,f.x));c*=.52+.62*f.x;c*=mix(.72,1.,f.z);h=.20*f.x;r=.60;',
    sand: 'float a=fb(u,2.),b=n(u,90.);float o=sin((u.y*3.+.35*n(u,2.))*6.2832);c=vec3(.72,.56,.33)*(.80+.22*a+.10*b+.035*o);h=.022*o+.010*b+.03*a;r=.93;',
    iron: 'c=roche(u);vec2 v=vo(u+.05*n(u,8.),5.);float o=step(.76,v.y)*smoothstep(.06,.2,v.x);c=mix(c,vec3(.62,.33,.17)*(.7+.5*fb(u,14.)),o);m=o*.85;r=mix(r,.34,o);h+=.05*o;',
    ice: 'vec2 v=vo(u+.09*n(u,2.),1.5);float a=fb(u,2.);float cr=smoothstep(.035,.0,v.x);c=mix(vec3(.26,.58,.80),vec3(.52,.80,.93),a)*(.86+.2*v.y);c=mix(c,vec3(.86,.96,1.),cr*.75);h=.02*a-.02*cr;r=.10+.22*cr;',
    snow: 'float a=fb(u,2.),b=n(u,80.);c=mix(vec3(.66,.76,.90),vec3(.90,.93,.97),smoothstep(.15,.75,a))*(.97+.04*b);h=.07*a+.008*b;r=.74;',
    magma: 'vec2 w=u+.08*vec2(n(u,3.),n(u+.6,3.));vec2 v=vo(w,2.);float a=fb(u,8.);float l=smoothstep(.13,.03,v.x);c=vec3(.040,.026,.022)*(.5+a+.4*v.y);c=mix(c,mix(vec3(.85,.10,.01),vec3(1.,.50,.07),smoothstep(.07,.0,v.x)),l);e=l;h=.09*(1.-l)+.03*a;r=.9;',
    crystal: 'float s=u.x*2.+u.y;float k=floor(s*2.),f=fract(s*2.);float b=h1(vec2(mod(k,12.),4.));float a=fb(u,2.);c=mix(vec3(.28,.06,.62),vec3(.80,.36,1.),f*.7+.3*b)*(.7+.5*a);h=.10*f;r=.12;e=.26*f*b;',
    star: 'float a=fb(u,2.),g=cadre(fract(u),.030,.045);vec2 v=vo(u,7.);vec2 q=u*7.;float et=step(.80,v.y)*smoothstep(.62,.95,v.x+.25);c=mix(vec3(.015,.018,.10),vec3(.20,.05,.30),smoothstep(.35,.75,a));c+=et*vec3(.85,.90,1.);e=.35+et;r=.22;if(g<.5){c=orr(u);e=.10;h=.05;}else h=0.;',
    'void': 'c=roche(u)*vec3(.24,.14,.42);vec2 v=vo(u,8.);float p=step(.93,v.y)*smoothstep(.25,.45,v.x);c+=p*vec3(.40,.10,.80);e=p*.8;',
    voidgem: 'c=roche(u)*vec3(.24,.14,.42);vec2 f=abs(fract(u)-.5);float d=f.x+f.y;float s=smoothstep(.33,.315,d);float t=.55+.45*step(0.,(fract(u.x)-.5)*(fract(u.y)-.5));c=mix(c,mix(vec3(.95,.18,.95),vec3(.34,.04,.60),d*3.)*t*1.1,s);e=s*.75;h=mix(h,.10+.1*(1.-d*3.),s);r=mix(r,.12,s);',
    planks: 'c=planche(u);',
    gold: 'c=orr(u);vec2 f=fract(u);float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float g=smoothstep(.04,.07,d)-smoothstep(.10,.13,d);float i=smoothstep(.25,.27,d)-smoothstep(.29,.31,d);h=.05*g-.05*i+.004*fb(u,20.);c*=1.-.35*i-.12*(1.-smoothstep(0.,.035,d));e=.05;',
    road: 'c=goudron(u);',
    line: 'c=goudron(u);vec2 f=fract(u);float p=smoothstep(.075,.066,abs(f.x-.5))*smoothstep(.34,.32,abs(fract(f.y*2.)-.5))*(.55+.45*step(.36,fb(u,14.)));c=mix(c,vec3(.80,.47,.05)*(.75+.4*fb(u,9.)),p);h+=.012*p;r=mix(r,.6,p);',
    lineX: 'c=goudron(u);vec2 f=fract(u);float p=smoothstep(.075,.066,abs(f.y-.5))*smoothstep(.34,.32,abs(fract(f.x*2.)-.5))*(.55+.45*step(.36,fb(u,14.)));c=mix(c,vec3(.80,.47,.05)*(.75+.4*fb(u,9.)),p);h+=.012*p;r=mix(r,.6,p);',
    brick: 'c=pave(u,vec2(2.,4.),vec3(.47,.135,.080),vec3(.30,.275,.24),1.);',
    roof: 'vec2 p=u*vec2(4.,3.);float l=floor(p.y);p.x+=mod(l,2.)*.5;vec2 f=fract(p);vec2 i=vec2(mod(floor(p.x),8.),l);float b=h1(i+5.);float a=(f.x-.5);float bo=1.-4.*a*a;float E=smoothstep(0.,.10,f.y)*smoothstep(0.,.07,min(f.x,1.-f.x));c=vec3(.52,.085,.050)*(.60+.62*b)*(.72+.42*fb(u,10.))*mix(.34,1.,E);h=.10*(1.-f.y)*E+.05*bo*E;r=.62;',
    window: 'vec2 f=fract(u);float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float k=max(step(d,.085),max(step(abs(f.x-.5),.030),step(abs(f.y-.5),.030)));vec3 v=mix(vec3(.055,.135,.24),vec3(.16,.36,.56),smoothstep(.1,.9,f.y));v+=.13*smoothstep(.05,.0,abs(fract((f.x+f.y*.7)*1.5)-.5)-.07);c=mix(v,vec3(.72,.67,.58)*(.8+.3*fb2(u,vec2(3.,20.))),k);h=.07*k;r=mix(.05,.65,k);e=.07*(1.-k);',
    lamp: 'vec2 f=fract(u);float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float k=max(step(d,.10),step(abs(f.x-.5),.035));float g=1.-1.2*length(f-.5);c=mix(mix(vec3(1.,.42,.06),vec3(1.,.80,.36),g),vec3(.045,.045,.055)*(.7+.6*fb(u,8.)),k);e=(1.-k)*(.75+.35*g);e*=.62;h=.09*k;r=mix(.3,.42,k);m=.7*k;',
    concrete: 'c=beton(u);',
    farmTop: 'float a=fb(u,6.);float s=.5+.5*sin(u.y*2.*6.2832+.8*n(u,3.));vec2 g=herbe(u*1.);c=mix(vec3(.15,.075,.035)*(.5+a),mix(vec3(.42,.25,.05),vec3(.86,.62,.17),g.x)*(.75+.5*g.y),smoothstep(.25,.5,s));h=.09*s+.05*g.x*s;r=.9;',
    farmSide: 'c=terre(u);float y=fract(u.y);float d=.60+.18*n2(u,vec2(9.,1.))+.10*n2(u,vec2(23.,1.));float b=n2(u,vec2(26.,2.));float s=smoothstep(d-.012,d+.012,y);c=mix(c*(1.-.4*smoothstep(d-.15,d,y)),mix(vec3(.38,.22,.04),vec3(.84,.60,.16),b),s);h=mix(h,.09+.05*b,s);',
    pad: 'vec2 f=fract(u);float g=cadre(f,.030,.045);float q=fract(f.y*3.3+abs(f.x-.5)*-1.4+.28);float v=smoothstep(.05,.03,abs(q-.5))*step(abs(f.x-.5),.17)*step(.12,f.y)*step(f.y,.90);c=vec3(.030,.045,.065)*(.7+.6*fb(u,6.));c=mix(c,vec3(.10,.85,1.),v);e=v;r=.35;m=.4;if(g<.5){c=orr(u);h=.05;e=.05;}',
    gravel: 'vec2 v=vo(u,8.);vec2 w=vo(u+.3,15.);float a=smoothstep(0.,.25,v.x);c=mix(vec3(.17,.15,.13),vec3(.42,.38,.33),v.y)*mix(.35,1.,a)*(.75+.4*fb(u,12.));h=.10*a*(.6+.4*v.y)+.02*w.y;r=.9;',
    marble: 'float a=fb(u,2.);float q=fract(u.x*1.+u.y*.5+.9*a);float ve=smoothstep(.055,.0,abs(q-.5));float w=smoothstep(.03,.0,abs(fract(u.x*1.-u.y*1.+1.1*fb(u+.5,3.))-.5));c=vec3(.80,.775,.735)*(.90+.16*a);c=mix(c,vec3(.40,.37,.36),ve*.55*n(u,3.)+w*.28*n(u+.3,4.));float j=cadre(fract(u),.004,.014);c*=mix(.72,1.,j);h=.03*j;r=.20;',
    goldBrick: 'vec3 o=orr(u);vec3 k=pave(u,vec2(2.,4.),vec3(1.),vec3(.18),0.);float E=smoothstep(.0,.05,h);c=o*mix(.30,1.05,E)*(.7+.3*k.r);r=mix(.8,.32,E);m=.95*E;h=.075*E;',
    gate: 'vec2 f=fract(u);float b=abs(fract(f.x*4.-.0)-.5)*2.;float k=smoothstep(.42,.56,b);float t=max(smoothstep(.07,.055,abs(f.y-.94)),smoothstep(.07,.055,abs(f.y-.06)));float K=max(k,t);c=mix(vec3(.018,.012,.055),orr(u),K);h=.12*K*(.5+.5*b);m*=K;r=mix(.8,.3,K);vec2 q=abs(f-.5);float s=smoothstep(.152,.140,max(q.x*1.18,q.y));c=mix(c,vec3(.10,.80,.95),s);h=mix(h,.15,s);m*=1.-s;e=.8*s;float z=step(max(q.x*2.,q.y),.062);c=mix(c,vec3(.01),z);e*=1.-z;',
    carpetTop: 'float a=n(u,64.),b=n(u,20.);vec2 f=fract(u);c=vec3(.42,.018,.040)*(.62+.45*a+.25*b);h=.025*a;r=.98;float g=max(smoothstep(.052,.044,abs(f.y-.90)),smoothstep(.052,.044,abs(f.y-.10)));float z=smoothstep(.030,.020,abs(f.y-.5-.10*(abs(fract(f.x*4.)-.5)*4.-1.)));float M=max(g,z*.9);c=mix(c,vec3(.86,.52,.11)*(.75+.4*a),M);h+=.015*M;',
    carpetSide: 'float a=n(u,64.),b=n(u,20.);c=vec3(.36,.015,.034)*(.60+.48*a+.25*b);h=.025*a;r=.98;',
    hatch: 'vec2 f=fract(u);float g=cadre(f,.07,.085);vec4 d=dessin(u,3.);c=mix(vec3(.16,.16,.20)*(.7+.6*fb(u,7.)),vec3(.028,.020,.058)*(.7+.7*fb(u,5.)),g);m=.8*(1.-g);r=mix(.42,.55,g);h=.07*(1.-g)+.03*d.a;c=mix(c,vec3(.70,.50,1.),d.a);e=d.a*.7;',
    iceBrick: 'vec3 k=pave(u,vec2(2.,4.),vec3(.40,.70,.90),vec3(.82,.94,1.),0.);float E=smoothstep(0.,.05,h);c=k*(.9+.25*fb(u,3.));r=mix(.6,.13,E);',
    goldLamp: 'vec2 f=fract(u);float g=cadre(f,.075,.095);c=orr(u);h=.08*(1.-g);if(g>.5){float l=1.-1.15*length(f-.5);c=mix(vec3(1.,.55,.13),vec3(1.,.90,.58),l);m=0.;r=.3;e=.40+.22*l;}else e=.06;',
    sign: 'c=planche(u);vec2 f=fract(u);vec4 d=dessin(u,0.);float s=cadre(f,.135,.150);c=mix(c,vec3(.74,.58,.34)*(.80+.3*fb2(u,vec2(3.,18.))),s);h=mix(h,.09,s);c=mix(c,vec3(.80,.32,.02),d.a);h+=.03*d.a;',
    quiz: 'vec2 f=fract(u);vec4 d=dessin(u,1.);float g=cadre(f,.050,.075);float a=fb(u,3.);c=mix(vec3(.80,.36,.02),vec3(1.,.52,.035)*(.85+.3*a),g);h=.05*(1.-g)+.05*d.a;c=mix(c,vec3(1.,.97,.90),d.a);r=.38;e=.10+.42*d.a;float cl=smoothstep(.030,.020,length(min(f,1.-f)-.095));c=mix(c,vec3(.45,.18,.01),cl);h+=.03*cl;',
    board: 'c=planche(u);vec2 f=fract(u);float s=cadre(f,.055,.070);vec4 d=dessin(u,2.);float p=fb(u,4.);vec3 k=vec3(.022,.098,.066)*(.75+.6*p);c=mix(c*.8,mix(k,vec3(.90,.93,.88),d.a*(.75+.35*n(u,60.))),s);h=mix(.08,.01*p,s);r=mix(.6,.88,s);e=s*d.a*.10;',
    jungleLeaves: 'vec3 f=feuil(u,2.,1.42);c=mix(vec3(.008,.040,.016),mix(vec3(.030,.150,.040),vec3(.13,.36,.055),f.y*f.y),smoothstep(.08,.5,f.x));c*=.55+.62*f.x;c*=mix(.66,1.,f.z);h=.22*f.x;r=.42;',
    mossStone: 'c=roche(u);float s=smoothstep(.44,.60,fb(u,2.)+.12*(n(u,24.)-.5));vec2 g=herbe(u);c=mix(c,mix(vec3(.035,.085,.014),vec3(.15,.265,.045),g.x)*(.7+.5*g.y),s);h=mix(h,.09+.05*g.x,s);r=mix(r,.92,s);',
    bark: 'c=ecorce(u,1.)*vec3(1.25,1.2,1.);float s=smoothstep(.56,.68,fb(u,3.));c=mix(c,vec3(.06,.135,.025)*(.6+.8*n(u,30.)),s*.9);h+=.03*s;',
    obsidian: 'vec2 v=vo(u+.1*n(u,2.),2.);float a=fb(u,3.);c=vec3(.022,.014,.045)*(.6+.9*v.y+.4*a);float k=smoothstep(.04,.0,v.x);c+=k*vec3(.10,.045,.22);h=.10*v.y;r=.10+.1*a;',
    diamond: 'c=roche(u);vec2 v=vo(u,5.);float o=step(.72,v.y)*smoothstep(.07,.13,v.x);float q=fract(v.y*37.);vec3 k=q<.33?vec3(.10,.85,1.):q<.62?vec3(.20,1.,.45):q<.82?vec3(1.,.16,.72):vec3(1.,.78,.22);c=mix(c,k*(.6+.7*smoothstep(.1,.6,v.x)),o);r=mix(r,.06,o);e=o*.45;h+=.07*o*smoothstep(.07,.4,v.x);',
    bruit: 'c=pow(vec3(fb(u,2.),fb(u+.9,3.),fb(u+.4,5.)),vec3(2.2));r=.5;'
  };

  /* ---------- lecture des textures par les blocs ---------- */
  var SOMMET = 'attribute vec4 aN;flat out int vL;flat out int vBo;flat out vec3 vHn;out vec3 vHp;\n';
  var SOMMET2 = '#include <begin_vertex>\nvHp=position;vHn=normal;{vec2 q=floor(uv*8.);vL=int((7.-q.y)*8.+q.x+.5);}vBo=int(aN.w*127.+.5);\n';
  var PIXEL = [
    'flat in int vL;flat in int vBo;flat in vec3 vHn;in vec3 vHp;',
    'uniform sampler2DArray uHA,uHB;uniform vec3 uCielH,uCielB,uSolD,uSolC;',
    'float gR,gM;vec3 gNw;\n'
  ].join('\n');
  var PIXEL_COULEUR = [
    'vec2 hu;vec3 hT,hB=vec3(0.,1.,0.);vec3 hN=vHn;',
    'if(abs(hN.y)>.5){hu=vHp.xz;hT=vec3(1.,0.,0.);hB=vec3(0.,0.,1.);}else if(abs(hN.x)>.5){float s=hN.x>0.?-1.:1.;hu=vec2(s*vHp.z,vHp.y);hT=vec3(0.,0.,s);}else{float s=hN.z>0.?1.:-1.;hu=vec2(s*vHp.x,vHp.y);hT=vec3(s,0.,0.);}',
    'vec4 hA=texture(uHA,vec3(hu*.5,float(vL))),hR=texture(uHB,vec3(hu*.5,float(vL)));',
    // grandes taches : la même texture ne se voit plus se répéter
    'vec3 mac=texture(uHA,vec3(hu*.043+.31,' + BRUIT + '.)).rgb;float mg=dot(sqrt(mac),vec3(.42,.33,.25));',
    'vec3 al=hA.rgb*mix(.74,1.26,clamp((mg-.5)*2.6+.5,0.,1.));',
    'if(vL<2){float j=smoothstep(.50,.66,sqrt(mac.g));al=mix(al,al*vec3(1.42,1.12,.80),j*(vL==0?.75:.35));}',
    'diffuseColor.rgb*=al;totalEmissiveRadiance*=hA.a*al;gR=hR.z;gM=hR.w;',
    '{vec2 nn=hR.xy*2.-1.;float dq=length(vViewPosition);gNw=normalize(hN+(hT*nn.x+hB*nn.y)*1.15);',
    // arêtes adoucies
    'if(vBo>0&&dq<48.){vec3 f=fract(vHp);vec3 a1=abs(hN.x)>.5?vec3(0.,1.,0.):abs(hN.y)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.),a2=abs(hN.x)>.5?vec3(0.,0.,1.):abs(hN.y)>.5?vec3(1.,0.,0.):vec3(0.,1.,0.);float x=dot(f,a1),y=dot(f,a2);const float w=.060;float k1=0.,k2=0.;',
    'if((vBo&1)!=0)k1-=1.-smoothstep(0.,w,x);if((vBo&2)!=0)k1+=1.-smoothstep(0.,w,1.-x);if((vBo&4)!=0)k2-=1.-smoothstep(0.,w,y);if((vBo&8)!=0)k2+=1.-smoothstep(0.,w,1.-y);',
    'float fo=1.-smoothstep(30.,48.,dq);gNw=normalize(gNw+(a1*k1+a2*k2)*fo);diffuseColor.rgb*=1.+.16*fo*max(abs(k1),abs(k2));}}\n'
  ].join('\n');
  var PIXEL_REFLET = [
    '{vec3 V=normalize(cameraPosition-vHp),Rf=reflect(-V,gNw);float nv=clamp(dot(gNw,V),0.,1.),li=1.-gR;',
    'vec3 ci=Rf.y>0.?mix(uCielB,uCielH,sqrt(Rf.y)):uCielB*mix(.75,.28,clamp(-Rf.y*2.,0.,1.));',
    'float ld=dot(reflectedLight.directDiffuse,vec3(.33)),la=dot(diffuseColor.rgb,vec3(.33));float om=clamp(ld/max(la*dot(uSolC,vec3(.33))*.16,.0001),0.,1.);',
    'vec3 F=mix(vec3(.035+.55*pow(1.-nv,5.)*li),diffuseColor.rgb,gM);',
    'outgoingLight*=1.-.62*gM;outgoingLight+=ci*F*(li*li*(1.-gM)+gM*(.45+.75*li));',
    'float sp=pow(max(dot(Rf,uSolD),0.),mix(6.,170.,li*li));outgoingLight+=uSolC*F*sp*om*mix(.05,3.2,li*li);}\n'
  ].join('\n');

  window.MCBlocsHD = function (g, K) {
    if (g.low) return;
    var tactile = document.documentElement.classList.contains('touch');
    var Q = QUALITES[tactile ? 'tel' : 'ordi'];
    var R = g.renderer, S = g.scene, W = g.world, cam = g.camera, M = g.mats, V = K.blocs;
    var choix = /[?&]hd=0/.test(location.search) ? '0' : null;
    if (choix === null) try { choix = localStorage.getItem(CLE); } catch (e) {}
    var actif = choix !== '0', pret = false, niveau = 0;
    var gl = R.getContext(), solide = function (v) { return v > 0 && v < 100 && v !== V.FURN; };
    if (!gl.texStorage3D) return;

    /* ---------- fabrication des textures, une par image pour ne pas bloquer le menu ---------- */
    var N = Q.px, noms = K.tuiles.concat(['bruit']), couches = noms.length;
    var dA, dB, tA, tB, cible, quad, scene2, ovT, fait = 0, tampon, tCuire = 0;
    function uniforme(v) { return { value: v }; }
    var U = { uHA: uniforme(null), uHB: uniforme(null), uCielH: uniforme(new K.Color()), uCielB: uniforme(new K.Color()), uSolD: uniforme(g.sunDir), uSolC: uniforme(new K.Color()) };
    function calque() {
      var c = document.createElement('canvas'); c.width = 1024; c.height = 256;
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.strokeStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
      var P = '"Lilita One",Nunito,sans-serif';
      x.font = '170px ' + P; x.fillText('!', 128, 134);
      x.font = '225px ' + P; x.fillText('?', 384, 138);
      x.font = '78px ' + P; x.fillText('2 + 3', 640, 86); x.fillText('ABC', 640, 164); x.fillRect(548, 214, 184, 6);
      x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); x.arc(896, 92, 40, 0, 7); x.moveTo(896, 134); x.lineTo(896, 214); x.moveTo(896, 178); x.lineTo(926, 178); x.moveTo(896, 210); x.lineTo(934, 210); x.stroke();
      return new K.CanvasTexture(c);
    }
    function preparer() {
      dA = new Uint8Array(N * N * 4 * couches); dB = new Uint8Array(N * N * 4 * couches); tampon = new Uint8Array(N * N * 4);
      cible = new K.Cible(N, N, { depthBuffer: false }); ovT = calque(); scene2 = new K.Scene(); fait = 0;
      quad = new K.Mesh(new K.Plane(2, 2)); quad.frustumCulled = false; scene2.add(quad);
    }
    // les petits programmes de dessin sont compilés en parallèle par la carte graphique : le menu reste fluide
    var matieres = [];
    function lancer(i) {
      var mat = new K.Shader({
        depthTest: false, depthWrite: false, uniforms: { ov: { value: ovT }, passe: { value: 0 } },
        vertexShader: 'varying vec2 vU;void main(){vU=uv*2.;gl_Position=vec4(position.xy,0.,1.);}',
        fragmentShader: OUTILS + '\nvoid surf(vec2 u){c=vec3(.5);h=0.;r=.9;m=0.;e=0.;' + (T[noms[i]] || T.stone) + '}\n' +
          'void main(){surf(vU);if(passe==0){c=clamp(c,0.,1.);gl_FragColor=vec4(mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)),clamp(e,0.,1.));}' +
          'else{float R0=r,M0=m,H0=h;const float d=' + (2 / N).toFixed(6) + ';surf(vU+vec2(d,0.));float hx=h;surf(vU+vec2(0.,d));float hy=h;vec2 q=clamp(vec2(H0-hx,H0-hy)/d*.62,-1.6,1.6);vec3 k=normalize(vec3(q,1.));gl_FragColor=vec4(k.xy*.5+.5,clamp(R0,0.,1.),clamp(M0,0.,1.));}}'
      });
      mat.toneMapped = false; var o = matieres[i] = { mat: mat, pret: !R.compileAsync || g.testMode };
      if (o.pret) return;
      var avant = R.getRenderTarget(), sc = new K.Scene(); sc.add(new K.Mesh(quad.geometry, mat));
      R.setRenderTarget(cible); R.compileAsync(sc, cam).then(function () { o.pret = true; }, function () { o.pret = true; }); R.setRenderTarget(avant);
    }
    function peindre(i) {
      var mat = quad.material = matieres[i].mat; matieres[i] = null;
      var avant = R.getRenderTarget(), auto = R.autoClear, ombres = R.shadowMap.enabled; R.autoClear = false; R.shadowMap.enabled = false;
      for (var p = 0; p < 2; p++) {
        mat.uniforms.passe.value = p; R.setRenderTarget(cible); R.render(scene2, cam);
        R.readRenderTargetPixels(cible, 0, 0, N, N, tampon); (p ? dB : dA).set(tampon, i * N * N * 4);
      }
      R.setRenderTarget(avant); R.autoClear = auto; R.shadowMap.enabled = ombres; mat.dispose();
    }
    function tableau(d, srgb) {
      var t = new K.Tableau(d, N, N, couches);
      t.format = 1023; t.type = 1009; t.wrapS = t.wrapT = 1000; t.minFilter = 1008; t.magFilter = 1006; t.generateMipmaps = true;
      t.anisotropy = tactile ? 2 : 8; if (srgb) t.colorSpace = 'srgb'; t.needsUpdate = true; return t;
    }
    function icones() { // les blocs de la barre et de la palette prennent la même matière
      var c = document.createElement('canvas'), p = N / 2; c.width = c.height = 64;
      var a = document.createElement('canvas'); a.width = a.height = p; var x = c.getContext('2d'), y = a.getContext('2d');
      x.imageSmoothingQuality = 'high'; g.iconesClassiques = g.iconesClassiques || Object.assign({}, g.textures.icons); g.iconesHD = {};
      for (var i = 0; i < couches - 1; i++) {
        var im = y.createImageData(p, p), o = i * N * N * 4;
        for (var l = 0; l < p; l++) im.data.set(dA.subarray(o + (p - 1 - l) * N * 4, o + (p - 1 - l) * N * 4 + p * 4), l * p * 4);
        for (l = 3; l < im.data.length; l += 4) im.data[l] = 255;
        y.putImageData(im, 0, 0); x.drawImage(a, 0, 0, 64, 64); g.iconesHD[noms[i]] = c.toDataURL('image/jpeg', 0.9);
      }
    }
    function finir() {
      if (!g.iconesHD) icones();
      if (tA) { tA.dispose(); tB.dispose(); }
      U.uHA.value = tA = tableau(dA, true); U.uHB.value = tB = tableau(dB, false);
      R.initTexture(tA); R.initTexture(tB);
      // la carte graphique a sa copie : on rend la mémoire
      tA.image = { data: null, width: N, height: N, depth: couches }; tB.image = { data: null, width: N, height: N, depth: couches };
      dA = dB = tampon = null; cible.dispose(); ovT.dispose(); quad.geometry.dispose();
      pret = true; appliquer();
    }

    /* ---------- matière des blocs ---------- */
    var gris = g.part2 && g.part2.world && g.part2.world.color ? g.part2.world.color.U : null;
    if (!gris && g.part2) for (var cle in g.part2) { var q2 = g.part2[cle]; if (q2 && q2.color && q2.color.U) gris = q2.color.U; }
    function griser(m) { if (!gris) return; m.userData.grisPatched = false; K.gris(m, gris); }
    var classique = {}; ['opaque', 'plants', 'water'].forEach(function (n) { var m = M[n]; classique[n] = { map: m.map, emissiveMap: m.emissiveMap, avant: m.onBeforeCompile, cle: m.customProgramCacheKey, color: m.color.clone(), opacity: m.opacity }; });
    function matiere(oui) {
      var m = M.opaque, c = classique.opaque;
      if (oui) {
        m.map = m.emissiveMap = null;
        m.onBeforeCompile = function (s) {
          Object.assign(s.uniforms, U);
          s.vertexShader = SOMMET + s.vertexShader.replace('#include <begin_vertex>', SOMMET2);
          s.fragmentShader = PIXEL + s.fragmentShader.replace('#include <map_fragment>', PIXEL_COULEUR)
            .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize((viewMatrix*vec4(gNw,0.)).xyz);')
            .replace('#include <opaque_fragment>', PIXEL_REFLET + '#include <opaque_fragment>');
        };
        m.customProgramCacheKey = function () { return 'blocsHD'; };
        griser(m);
      } else {
        m.map = c.map; m.emissiveMap = c.emissiveMap; m.onBeforeCompile = c.avant; m.customProgramCacheKey = c.cle;
      }
      m.needsUpdate = true;
      M.plants.map = oui ? plantesHD() : classique.plants.map; M.plants.needsUpdate = true;
      M.water.map = oui ? eauHD() : classique.water.map; M.water.opacity = oui ? 0.74 : classique.water.opacity; M.water.needsUpdate = true;
    }
    var texP, texE;
    function hasard(s) { return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
    function plantesHD() {
      if (texP) return texP;
      var c = document.createElement('canvas'), P = 256; c.width = P * 4; c.height = P; var x = c.getContext('2d');
      ['', '#f0384a', '#ffc62a', '#4a78ff'].forEach(function (col, k) {
        var a = hasard(50 + k * 7), X = k * P, i;
        x.save(); x.beginPath(); x.rect(X + 2, 0, P - 4, P); x.clip();
        for (i = 0; i < (k ? 9 : 34); i++) {
          var bx = X + 24 + a() * (P - 48), ht = P * (k ? 0.22 + a() * 0.28 : 0.35 + a() * 0.6), dx = (a() - 0.5) * 70, l = 4 + a() * 5;
          var gr = x.createLinearGradient(0, P, 0, P - ht); gr.addColorStop(0, '#24480f'); gr.addColorStop(1, ['#6f9e2c', '#8fb93c', '#5b8a26', '#a9c653'][i % 4]);
          x.fillStyle = gr; x.beginPath(); x.moveTo(bx - l, P); x.quadraticCurveTo(bx - l * 0.5 + dx * 0.2, P - ht * 0.6, bx + dx, P - ht); x.quadraticCurveTo(bx + l * 0.9 + dx * 0.2, P - ht * 0.6, bx + l, P); x.fill();
        }
        if (k) for (i = 0; i < 3; i++) {
          var fx = X + 62 + i * 66 + (a() - 0.5) * 22, fy = 52 + a() * 74, ra = 24 + a() * 9;
          x.strokeStyle = '#3d6b1c'; x.lineWidth = 6; x.beginPath(); x.moveTo(fx + (a() - 0.5) * 20, P); x.quadraticCurveTo(fx + 8, P * 0.7, fx, fy); x.stroke();
          for (var p = 0; p < 7; p++) { var an = p / 7 * 6.283 + a(); x.save(); x.translate(fx, fy); x.rotate(an); var g2 = x.createLinearGradient(0, 0, ra, 0); g2.addColorStop(0, '#fff6'); g2.addColorStop(0.35, col); g2.addColorStop(1, col); x.fillStyle = col; x.beginPath(); x.ellipse(ra * 0.62, 0, ra * 0.62, ra * 0.34, 0, 0, 7); x.fill(); x.fillStyle = g2; x.fill(); x.restore(); }
          x.fillStyle = k === 2 ? '#b5651d' : '#ffd84a'; x.beginPath(); x.arc(fx, fy, ra * 0.32, 0, 7); x.fill();
        }
        x.restore();
      });
      texP = new K.CanvasTexture(c); texP.colorSpace = 'srgb'; texP.anisotropy = 4; return texP;
    }
    function eauHD() {
      if (texE) return texE;
      var c = document.createElement('canvas'), n = 256; c.width = c.height = n; var x = c.getContext('2d'), im = x.createImageData(n, n), t = 6.2831853 / n;
      for (var y = 0; y < n; y++) for (var i = 0; i < n; i++) {
        var u = i * t, v = y * t, a = Math.sin(u * 2 + 1.7 * Math.sin(v + 1) + Math.sin(u * 3 + v * 2)), b = Math.sin(v * 3 + 1.4 * Math.sin(u * 2 + 2) - u), d = Math.sin(u * 4 - v * 3 + 1.2 * Math.sin(v * 4));
        var k = Math.pow(1 - Math.min(1, Math.abs(a + b * 0.8 + d * 0.5) * 0.9), 3), f = 0.5 + 0.17 * (a + b), o = (y * n + i) * 4;
        im.data[o] = 28 + 34 * f + 150 * k; im.data[o + 1] = 104 + 52 * f + 95 * k; im.data[o + 2] = 160 + 40 * f + 50 * k; im.data[o + 3] = 255;
      }
      x.putImageData(im, 0, 0); texE = new K.CanvasTexture(c); texE.colorSpace = 'srgb'; texE.wrapS = texE.wrapT = 1000; texE.anisotropy = 4; return texE;
    }

    /* ---------- arêtes : quels bords de chaque face sont à l'air libre ---------- */
    function aretes(c) {
      for (var j = 0; c.meshes && j < c.meshes.length; j++) {
        var me = c.meshes[j]; if (me.material !== M.opaque) continue;
        var G = me.geometry, p = G.attributes.position.array, no = G.attributes.normal; if (!p || !no.array || G.attributes.aN) continue;
        var nb = p.length / 3, na = no.array, pas = no.itemSize, ech = na instanceof Int8Array ? 1 / 127 : 1, out = pas === 4 ? na : new Int8Array(nb * 4);
        var D = c.data, X = c.cx * 32, Y = c.cy * 32, Z = c.cz * 32, b = [0, 0, 0], q = [0, 0, 0], d = [0, 0, 0];
        var plein = function (o) { var x = o[0] - X, y = o[1] - Y, z = o[2] - Z; return solide(x >= 0 && x < 32 && y >= 0 && y < 32 && z >= 0 && z < 32 ? D[(y * 32 + z) * 32 + x] : W.get(o[0], o[1], o[2])); };
        for (var f = 0; f < nb; f += 4) {
          var ax = 0, i, k; for (i = 0; i < 3; i++) { d[i] = Math.round(na[f * pas + i] * ech); if (d[i]) ax = i; b[i] = Math.min(p[f * 3 + i], p[f * 3 + 3 + i], p[f * 3 + 6 + i], p[f * 3 + 9 + i]); }
          if (d[ax] > 0) b[ax]--;
          var bits = 0;
          for (k = 0; k < 4; k++) {
            var t = (ax + 1 + (k >> 1)) % 3; q[0] = b[0]; q[1] = b[1]; q[2] = b[2]; q[t] += k & 1 ? 1 : -1;
            if (plein(q)) continue; q[ax] += d[ax]; if (!plein(q)) bits |= 1 << k;
          }
          for (k = 0; k < 4; k++) { var o4 = (f + k) * 4; out[o4] = d[0] * 127; out[o4 + 1] = d[1] * 127; out[o4 + 2] = d[2] * 127; out[o4 + 3] = bits; }
        }
        if (pas !== 4) { no = new K.Attribut(out, 4, true); G.setAttribute('normal', no); }
        G.setAttribute('aN', no); // même mémoire que les normales, le 4e nombre servait à rien
      }
    }
    var mesh0 = W.mesh; W.mesh = function (c) { mesh0.call(W, c); aretes(c); };
    var t1 = performance.now(); W.chunks.forEach(aretes); var tAretes = performance.now() - t1;

    /* ---------- herbe et feuilles autour du joueur ---------- */
    var decor = new K.Group(); decor.name = 'blocs-hd'; S.add(decor);
    var UD = { uWind: g.windUniform, uRay: uniforme(Q.rayon), uPied: uniforme(new K.V3()) };
    function vent(m, feuille) {
      m.onBeforeCompile = function (s) {
        Object.assign(s.uniforms, UD);
        s.vertexShader = 'uniform float uWind,uRay;uniform vec3 uPied;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 oI=(modelMatrix*vec4(instanceMatrix[3].xyz,1.)).xyz;float dI=distance(oI.xz,cameraPosition.xz);float eI=1.-smoothstep(uRay*.72,uRay,dI);' +
          (feuille ? 'transformed*=eI*(1.+dI*.012);' : 'transformed.y*=eI;transformed.x*=1.+dI*.075;'))
          .replace('#include <project_vertex>', 'vec4 mvPosition=instanceMatrix*vec4(transformed,1.);' + (feuille ?
            'mvPosition.xyz+=.035*vec3(sin(uWind*1.6+oI.x+oI.y),cos(uWind*1.3+oI.z),sin(uWind*1.9+oI.x*.7+oI.z));' :
            'float hv=position.y*position.y;mvPosition.x+=(sin(uWind*1.9+oI.x*.6+oI.z*.4)*.07+sin(uWind*3.7+oI.x*2.)*.02)*hv;mvPosition.z+=cos(uWind*1.4+oI.z*.7)*.05*hv;vec2 pI=oI.xz-uPied.xz;float lI=length(pI);float kI=(1.-smoothstep(.15,.75,lI))*step(abs(oI.y-uPied.y),1.2)*hv;mvPosition.xz+=pI/max(lI,.05)*.22*kI;mvPosition.y-=.14*kI;') +
            'mvPosition=modelViewMatrix*mvPosition;gl_Position=projectionMatrix*mvPosition;');
        s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz' + (feuille ? '*.55+normal*.8' : '+normal*.22') + ');');
      };
      m.customProgramCacheKey = function () { return 'hd-' + (feuille ? 'feuille' : 'brin'); };
      griser(m); return m;
    }
    function geoBrin() {
      var sg = tactile ? 1 : 2, P = [], No = [], C = [], I = [], i;
      for (i = 0; i <= sg; i++) { var t = i / (sg + 1), l = 1 - t * t, f = 0.42 + 0.62 * t, z = t * t * 0.10; P.push(-l, t, z, l, t, z); No.push(0, 1, 0.25, 0, 1, 0.25); C.push(f, f, f, f, f, f); if (i < sg) { var a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
      P.push(0, 1, 0.10); No.push(0, 1, 0.25); C.push(1.08, 1.08, 1.08); I.push(sg * 2, sg * 2 + 1, sg * 2 + 2);
      var G = new K.Geo(); G.setAttribute('position', new K.F32(P, 3)); G.setAttribute('normal', new K.F32(No, 3)); G.setAttribute('color', new K.F32(C, 3)); G.setIndex(I); return G;
    }
    function texFeuille() {
      var c = document.createElement('canvas'); c.width = c.height = 128; var x = c.getContext('2d'), a = hasard(21);
      for (var i = 0; i < 10; i++) {
        x.save(); x.translate(64, 64); x.rotate(i / 10 * 6.283 + a() * 0.4); x.translate(12 + a() * 24, 0); var v = 170 + a() * 85 | 0;
        x.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; x.beginPath(); x.moveTo(-13, 0); x.quadraticCurveTo(4, -15, 25, 0); x.quadraticCurveTo(4, 15, -13, 0); x.fill();
        x.strokeStyle = 'rgba(60,60,60,.5)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-12, 0); x.lineTo(20, 0); x.stroke(); x.restore();
      }
      var t = new K.CanvasTexture(c); t.colorSpace = 'srgb'; return t;
    }
    var gB = geoBrin(), gF = new K.Plane(1, 1), mB, mF;
    var cases = new Map(), libres = [], Mx = new K.Mat4(), e16 = Mx.elements, col = new K.Color(), PLACE = CASE * CASE * Q.herbe, MAXF = tactile ? 700 : 1700;
    function nouvelleCase() {
      var c = libres.pop(); if (c) return c;
      if (!mB) { mB = vent(new K.Lambert({ vertexColors: true, side: 2 }), false); mF = vent(new K.Lambert({ map: texFeuille(), alphaTest: 0.42, alphaToCoverage: true, side: 2 }), true); }
      c = { h: new K.Instances(gB, mB, PLACE), f: new K.Instances(gF, mF, MAXF) };
      [c.h, c.f].forEach(function (o) { o.receiveShadow = true; o.castShadow = false; o.setColorAt(0, col); o.boundingSphere = new K.Sphere(new K.V3(), 1); decor.add(o); });
      return c;
    }
    var VERTS = [[0.115, 0.275, 0.022], [0.235, 0.410, 0.052], [0.390, 0.500, 0.100]], teinte = [0, 0, 0];
    function remplir(c) {
      var a = hasard((Math.abs(c.x * 7919 + c.z * 104729) % 2147483000) + 7), nh = 0, nf = 0, yh0 = 1e9, yh1 = -1e9, yf0 = 1e9, yf1 = -1e9;
      var X = c.x * CASE, Z = c.z * CASE, Y = c.b * 16, bas = Math.max(0, Y - 30), haut = Math.min(255, Y + 34), i, j, k, y;
      var ch = null; // lecture directe des morceaux du monde
      function lire(x, yy, z) { return W.get(x, yy, z); }
      var herbes = [], faces = [];
      for (i = 0; i < CASE; i++) for (j = 0; j < CASE; j++) {
        var x = X + i, z = Z + j, dessus = 0, D = null, cy = -1;
        for (y = haut; y >= bas; y--) {
          if (y >> 5 !== cy) { cy = y >> 5; ch = W.chunk(x >> 5, cy, z >> 5); D = ch ? ch.data : null; }
          if (!D) { y = cy << 5; dessus = 0; continue; }
          var v = D[((y & 31) * 32 + (z & 31)) * 32 + (x & 31)];
          if (v === V.GRASS && (dessus === 0 || dessus >= 100 && dessus !== V.WATER)) herbes.push(x, y + 1, z);
          else if (v === V.LEAVES || v === V.JLEAVES) {
            for (k = 0; k < 6; k++) {
              var ax = k >> 1, sg = k & 1 ? 1 : -1; if (solide(lire(x + (ax === 0 ? sg : 0), y + (ax === 1 ? sg : 0), z + (ax === 2 ? sg : 0)))) continue;
              faces.push(i, y, j, k, v);
            }
          }
          dessus = v;
        }
      }
      var pf0 = Math.min(Q.feuilles, MAXF / Math.max(1, faces.length / 5)), n, q, f;
      for (n = 0; n < Math.floor(faces.length / 5 * pf0); n++) {
        f = (a() * faces.length / 5 | 0) * 5; i = faces[f]; y = faces[f + 1]; j = faces[f + 2]; ax = faces[f + 3] >> 1; sg = faces[f + 3] & 1 ? 1 : -1; v = faces[f + 4];
        var p = [a(), a(), a()]; p[ax] = sg > 0 ? 1.04 : -0.04;
        var s = Q.taille * (0.72 + a() * 0.62), r1 = a() * 6.283, r2 = a() * 6.283, c1 = Math.cos(r1), s1 = Math.sin(r1), c2 = Math.cos(r2), s2 = Math.sin(r2);
        e16[0] = c1 * s; e16[1] = s1 * c2 * s; e16[2] = s1 * s2 * s; e16[4] = -s1 * s; e16[5] = c1 * c2 * s; e16[6] = c1 * s2 * s; e16[8] = 0; e16[9] = -s2 * s; e16[10] = c2 * s; e16[12] = i + p[0]; e16[13] = y - Y + p[1]; e16[14] = j + p[2];
        c.f.setMatrixAt(nf, Mx); q = a(); var lu = 0.55 + a() * 0.75;
        if (v === V.JLEAVES) col.setRGB((0.07 + 0.13 * q) * lu, (0.26 + 0.20 * q) * lu, 0.050 * lu); else col.setRGB((0.12 + 0.23 * q) * lu, (0.28 + 0.20 * q) * lu, (0.034 + 0.034 * q) * lu);
        c.f.setColorAt(nf++, col); yf0 = Math.min(yf0, y); yf1 = Math.max(yf1, y);
      }
      var nb = Math.min(PLACE, herbes.length / 3 * Q.herbe | 0);
      for (n = 0; n < nb; n++) {
        k = (a() * herbes.length / 3 | 0) * 3; var hx = herbes[k] + a(), hy = herbes[k + 1], hz = herbes[k + 2] + a();
        var pat = 0.5 + 0.5 * Math.sin(hx * 0.55 + 1.7 * Math.sin(hz * 0.31)) * Math.cos(hz * 0.47 + 1.3 * Math.sin(hx * 0.23));
        var ha = (0.13 + 0.25 * pat * pat + 0.05 * a()) * (0.65 + a() * 0.7), ang = a() * 6.283, co = Math.cos(ang), si = Math.sin(ang), la = Q.large * (0.75 + a() * 0.6), pe = (a() - 0.5) * 0.7, pf = (a() - 0.5) * 0.7;
        e16[0] = co * la; e16[1] = 0; e16[2] = -si * la; e16[4] = pe * ha; e16[5] = ha; e16[6] = pf * ha; e16[8] = si * ha; e16[9] = 0; e16[10] = co * ha; e16[12] = hx - X; e16[13] = hy - Y - 0.02; e16[14] = hz - Z;
        c.h.setMatrixAt(nh, Mx); q = a(); var g1 = q < 0.45 ? VERTS[0] : q < 0.88 ? VERTS[1] : VERTS[2], l2 = 0.72 + a() * 0.45;
        for (k = 0; k < 3; k++) teinte[k] = g1[k] * l2; col.setRGB(teinte[0], teinte[1], teinte[2]); c.h.setColorAt(nh++, col); yh0 = Math.min(yh0, hy); yh1 = Math.max(yh1, hy);
      }
      c.nh = nh; c.nf = nf; c.sale = false;
      [[c.h, nh, yh0, yh1], [c.f, nf, yf0, yf1]].forEach(function (t) {
        var o = t[0]; o.position.set(X, Y, Z); o.updateMatrix(); o.updateMatrixWorld(true); o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true;
        if (t[1]) { var my = (t[2] + t[3]) / 2 - Y + 0.5; o.boundingSphere.center.set(CASE / 2, my, CASE / 2); o.boundingSphere.radius = Math.hypot(CASE * 0.72, (t[3] - t[2]) / 2 + 1.2); }
      });
      e16[1] = e16[2] = 0;
    }
    function rendreCase(k, c) { c.h.visible = c.f.visible = false; libres.push(c); cases.delete(k); }
    var REDUIT = [1, 0.7, 0.45, 0.2];
    function maj() {
      var P = g.player.pos, ray = Q.rayon * [1, 0.85, 0.7, 0.55][niveau], cx = Math.floor(cam.position.x / CASE), cz = Math.floor(cam.position.z / CASE), n = Math.ceil(ray / CASE), bande = Math.floor(P.y / 16 + 0.5);
      UD.uRay.value = ray; UD.uPied.value.copy(P);
      cases.forEach(function (c, k) { if (Math.max(Math.abs(c.x - cx), Math.abs(c.z - cz)) > n + 1) rendreCase(k, c); });
      var budget = g.testMode && g.frozen ? 400 : 2, i, j, r;
      for (r = 0; r <= n; r++) for (i = -r; i <= r; i++) for (j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        var x = cx + i, z = cz + j, dx = Math.max(x * CASE - cam.position.x, 0, cam.position.x - (x + 1) * CASE), dz = Math.max(z * CASE - cam.position.z, 0, cam.position.z - (z + 1) * CASE), d = Math.hypot(dx, dz), k = x + ',' + z, c = cases.get(k);
        if (d > ray) { if (c) c.h.visible = c.f.visible = false; continue; }
        if (!c || c.sale || c.b !== bande) {
          if (budget > 0) { budget--; if (!c) { c = nouvelleCase(); cases.set(k, c); } c.x = x; c.z = z; c.b = bande; remplir(c); }
          else if (!c) continue;
        }
        var f = REDUIT[niveau] * Math.max(0.22, 1 - d / ray * 0.85);
        c.h.count = c.nh * f | 0; c.f.count = c.nf * Math.max(0.35, f) | 0; c.h.visible = c.h.count > 0; c.f.visible = c.f.count > 0;
      }
    }
    var brut0 = W.setRaw; W.setRaw = function (x, y, z, v) {
      brut0.call(W, x, y, z, v);
      if (!cases.size) return; var i = Math.floor(x / CASE), j = Math.floor(z / CASE), c = cases.get(i + ',' + j); if (c) c.sale = true;
    };

    /* ---------- ciel, nuages et lumière ---------- */
    var skM = g.skyMat, ciel0 = skM.fragmentShader, Uc = { uNua: uniforme(0), uHA: U.uHA };
    Object.assign(skM.uniforms, Uc);
    var ciel1 = 'uniform highp sampler2DArray uHA;uniform float uNua;\n' + ciel0.replace('gl_FragColor = vec4(c, 1.0);',
      '{float ho=exp(-max(vP.y,0.)*8.5);c=mix(vP.y<0.?bottom:c,vec3(1.,.70,.40),ho*.58*uNua*(1.-moon));}\n' +
      'if(uNua>.01&&vP.y>.015){vec2 q=vP.xz/(vP.y+.16);vec3 a=texture(uHA,vec3(q*.085+uDer,' + BRUIT + '.)).rgb,b=texture(uHA,vec3(q*.27-uDer*1.7,' + BRUIT + '.)).rgb,a2=texture(uHA,vec3(q*.085+uDer+sunDir.xz*.012,' + BRUIT + '.)).rgb;' +
      'float d=sqrt(a.r)*.66+sqrt(b.g)*.34,d2=sqrt(a2.r)*.66+sqrt(b.g)*.34;float k=smoothstep(.465,.66,d);float li=clamp(.62+(d-d2)*7.,0.,1.);vec3 nu=mix(mix(top,bottom,.62)*.92,mix(vec3(1.),sunCol,.4)*1.12,li);nu=mix(nu,c*1.5+.02,moon);c=mix(c,nu,k*uNua*smoothstep(.015,.16,vP.y)*.92);}\n gl_FragColor = vec4(c, 1.0);');
    skM.uniforms.uDer = uniforme(0); ciel1 = 'uniform float uDer;\n' + ciel1;
    var nu0 = g.clouds.geometry, nu1 = null, nbNua = g.clouds.count;
    function geoNuage() { // une boule irrégulière et lisse à la place de la boîte
      var G = new K.Boule(0.62, tactile ? 1 : 2), p = G.attributes.position, i, m = new Map();
      for (i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.13 * Math.sin(x * 7.3 + y * 5.1) * Math.cos(z * 6.7 - x * 3) + 0.06 * Math.sin(y * 13 + z * 11); y *= y < 0 ? 0.62 : 1; p.setXYZ(i, x * k, y * k, z * k); }
      G.computeVertexNormals(); var no = G.attributes.normal; // normales partagées entre faces voisines : surface douce
      for (i = 0; i < p.count; i++) { k = Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500); var s = m.get(k) || m.set(k, [0, 0, 0]).get(k); s[0] += no.getX(i); s[1] += no.getY(i); s[2] += no.getZ(i); }
      for (i = 0; i < p.count; i++) { s = m.get(Math.round(p.getX(i) * 500) + ',' + Math.round(p.getY(i) * 500) + ',' + Math.round(p.getZ(i) * 500)); k = Math.hypot(s[0], s[1], s[2]) || 1; no.setXYZ(i, s[0] / k, s[1] / k, s[2] / k); }
      return G;
    }
    var chaud = new K.Color(1, 0.80, 0.56), peche = new K.Color(0xffd9a8), azur = new K.Color(0x1f66bd), brume = new K.Color(0x8fc0e6), brouillard = new K.Color(), sky0 = g.applySky;
    g.applySky = function () {
      sky0.apply(g, arguments);
      if (!(actif && pret)) return;
      var iles = K.I.world === 'iles', jour = 1 - g.night;
      if (iles) {
        g.sun.color.lerp(chaud, 0.42 * jour); g.sun.intensity *= 1 + 0.42 * jour; g.hemi.intensity *= 1.25 - 0.22 * jour;
        skM.uniforms.bottom.value.lerp(brume, 0.75 * jour); skM.uniforms.top.value.lerp(azur, 0.7 * jour); S.fog.color.lerp(brouillard.copy(skM.uniforms.bottom.value).lerp(peche, 0.58), 0.8 * jour);
        R.toneMappingExposure *= 1 - 0.07 * jour; g.clouds.material.color.setRGB(0.68, 0.64, 0.60).multiplyScalar(1 - 0.6 * g.night); g.clouds.material.emissiveIntensity *= 0.85;
      }
      Uc.uNua.value = iles ? 1 - g.night * 0.55 : 0;
      U.uCielH.value.copy(skM.uniforms.top.value); U.uCielB.value.copy(skM.uniforms.bottom.value); U.uSolC.value.copy(g.sun.color).multiplyScalar(g.sun.intensity);
    };

    /* ---------- en marche ---------- */
    function appliquer() {
      var oui = actif && pret;
      matiere(oui); decor.visible = oui;
      skM.fragmentShader = oui ? ciel1 : ciel0; skM.needsUpdate = true;
      if (oui && !nu1) nu1 = geoNuage(); g.clouds.geometry = oui ? nu1 : nu0; g.clouds.count = nbNua - (oui ? 70 : 0); // les 70 derniers sont les petits nuages du haut : le ciel dessine les siens
      if (g.iconesHD) Object.assign(g.textures.icons, oui ? g.iconesHD : g.iconesClassiques);
      g.applySky(1);
      if (oui && g.mobile && g.mobile.preparer && K.I.mode === 'menu') g.mobile.preparer();
    }
    var C = g.composer, rendre = C.render;
    C.render = function (dt) {
      if (actif && !pret) {
        if (!cible) preparer();
        var t0 = performance.now(); // pendant une partie déjà lancée, une seule matière par image
        for (var i = fait; i < Math.min(couches, fait + 6); i++) if (!matieres[i]) lancer(i);
        while (fait < couches && matieres[fait] && matieres[fait].pret) {
          peindre(fait++); if (g.testMode && fait < couches && !matieres[fait]) lancer(fait);
          if (!g.testMode && performance.now() - t0 > (K.I.mode === 'menu' ? 14 : 5)) break;
        }
        tCuire += performance.now() - t0;
        if (fait >= couches) finir();
      }
      if (actif && pret) { if (g.mobile) niveau = Math.min(3, g.mobile.niveau); skM.uniforms.uDer.value = (K.I.time || 0) * 0.0009; maj(); }
      rendre.call(C, dt);
    };
    // quand l'image ralentit : d'abord moins d'herbe, ensuite seulement une image moins fine
    var adapt0 = g.adaptRes, mes = { t: 0, n: 0 };
    g.adaptRes = function (dt) {
      if (!g.mobile && actif && pret && niveau < 3 && !document.hidden && dt < 0.1 && K.I.mode !== 'menu') {
        mes.t += dt; mes.n++;
        if (mes.t > 3) { var m = mes.t / mes.n; mes.t = mes.n = 0; if (m > 1 / 45) { niveau++; return; } }
        else if (niveau) return;
      }
      adapt0.call(g, dt);
    };
    R.domElement.addEventListener('webglcontextrestored', function () { pret = false; cible = null; matieres = []; });

    /* ---------- réglage dans Pause ---------- */
    var carte = document.querySelector('#pause .card');
    if (carte) {
      var bt = document.createElement('button'), texte = function () { bt.textContent = actif ? '🎨 Graphismes : Blocs HD' : '🎨 Graphismes : classiques'; };
      bt.className = 'btn alt'; texte();
      bt.addEventListener('click', function () { actif = !actif; try { localStorage.setItem(CLE, actif ? '1' : '0'); } catch (e) {} texte(); if (pret) appliquer(); });
      carte.appendChild(bt);
    }
    decor.visible = false;
    g.hd = { get pret() { return pret; }, get actif() { return actif; }, get niveau() { return niveau; }, set niveau(v) { niveau = v; }, cases: cases, get mesures() { return { aretes: tAretes | 0, cuisson: tCuire | 0 }; }, activer: function (v) { actif = v; appliquer(); }, decor: decor, U: U };
  };
})();
