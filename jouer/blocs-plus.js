/* MEGA CHOOPS - Blocs en plus (décembre 2026) : verre, néons, panneaux, code vert... pour les mondes du futur.
   UN SEUL registre pour tous les mondes : { cle, id, nom, dur, casse, lum, tuile, dessin }.
   - id : 44 à 99 (jamais réutiliser un numéro déjà pris : il est dans les parties enregistrées),
   - dessin : une surface GLSL, mêmes outils que dans blocs-hd.js (u position 0 à 2, c couleur, h relief, r rugosité, m métal, e lumière),
   - couleur : pour les graphismes classiques et les icônes. L'atlas a 64 cases : 46 du jeu, 1 pour le bruit, donc 17 ici au plus.
   Branché dans jouer/index.html par outils/brancher-blocs-plus.py ; chargé AVANT le jeu et avant blocs-hd.js. */
(function () {
  'use strict';
  var L = [
    { cle: 'VERREF', id: 44, nom: 'Verre du futur', dur: .3, couleur: [40, 92, 140],
      dessin: 'vec2 f=fract(u*vec2(1.,1.));float mx=smoothstep(.030,.018,min(f.x,1.-f.x)),my=smoothstep(.055,.040,min(f.y,1.-f.y));float k=max(mx,my);float b=h1(floor(u)+3.);vec3 v=mix(vec3(.018,.060,.125),vec3(.060,.200,.330),smoothstep(0.,1.,f.y))*(.75+.6*b);v+=.05*smoothstep(.10,.0,abs(fract(f.x*.8+f.y*.6+b)-.5));c=mix(v,vec3(.30,.36,.42),k);h=.05*k;r=mix(.03,.35,k);m=.5*k;e=.10*(1.-k);' },
    { cle: 'VERREL', id: 45, nom: 'Vitre allumée', dur: .3, lum: 1, couleur: [255, 214, 140],
      dessin: 'vec2 f=fract(u);float mx=smoothstep(.030,.018,min(f.x,1.-f.x)),my=smoothstep(.055,.040,min(f.y,1.-f.y));float k=max(mx,my);float b=h1(floor(u)+8.);vec3 v=mix(vec3(1.,.62,.26),vec3(1.,.86,.58),f.y)*(.65+.4*b);float me=step(f.y,.30+.18*h1(vec2(floor(f.x*5.),b*9.)))*step(.12,abs(f.x-.5));v*=1.-.6*me;c=mix(v,vec3(.30,.36,.42),k);h=.05*k;r=mix(.10,.35,k);e=(1.-k)*.62*(1.-.7*me);' },
    { cle: 'PANNEAU', id: 46, nom: 'Panneau blanc', dur: .8, couleur: [226, 232, 238],
      dessin: 'vec2 f=fract(u*.5);float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float j=smoothstep(.004,.012,d);float a=fb(u,2.);c=vec3(.74,.78,.82)*(.93+.10*a)*mix(.35,1.,j);vec2 g=abs(f-.5);float v=smoothstep(.014,.010,length(min(f,1.-f)-.05));c*=1.-.45*v;h=.04*j-.02*v;r=.24+.1*a;' },
    { cle: 'METALF', id: 47, nom: 'Métal sombre', dur: .9, couleur: [58, 66, 80],
      dessin: 'vec2 f=fract(u);float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float j=smoothstep(.010,.028,d);float s=fb2(u,vec2(2.,40.));float ra=smoothstep(.40,.44,f.y)*smoothstep(.60,.56,f.y)*step(.5,fract(f.x*6.))*step(.12,f.x)*step(f.x,.88);c=vec3(.085,.105,.140)*(.75+.5*s)*mix(.35,1.,j)*(1.-.6*ra);h=.05*j-.04*ra;r=.36;m=.75;' },
    { cle: 'NEONC', id: 48, nom: 'Néon bleu', dur: .3, lum: 1, couleur: [60, 230, 255],
      dessin: 'vec2 f=fract(u);float d=abs(f.y-.5);float l=smoothstep(.40,.10,d);c=mix(vec3(.02,.10,.16),mix(vec3(.05,.70,1.),vec3(.75,1.,1.),smoothstep(.20,.0,d)),l);e=l*1.;r=.2;h=.03*l;' },
    { cle: 'NEONM', id: 49, nom: 'Néon rose', dur: .3, lum: 1, couleur: [255, 70, 200],
      dessin: 'vec2 f=fract(u);float d=abs(f.y-.5);float l=smoothstep(.40,.10,d);c=mix(vec3(.14,.02,.12),mix(vec3(1.,.07,.62),vec3(1.,.80,.95),smoothstep(.20,.0,d)),l);e=l*1.;r=.2;h=.03*l;' },
    { cle: 'DALLEF', id: 50, nom: 'Dalle lumineuse', dur: .9, couleur: [84, 98, 116],
      dessin: 'vec2 f=fract(u*.5);float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float j=smoothstep(.006,.016,d);float l=smoothstep(.030,.026,abs(d-.075)*3.)*step(.30,abs(f.x-.5)+abs(f.y-.5));float a=fb(u,5.);c=vec3(.150,.180,.220)*(.75+.45*a)*mix(.35,1.,j);c=mix(c,vec3(.10,.75,.95),l*.8);e=l*.55;h=.03*j;r=.30+.15*a;' },
    { cle: 'CODE', id: 51, nom: 'Code vert', dur: 99, casse: false, lum: 1, couleur: [30, 200, 90],
      dessin: 'vec2 g=u*vec2(6.,8.);vec2 i=floor(g),f=fract(g);float n0=h1(i+1.);float col=h1(vec2(i.x,4.));float tr=fract(i.y/16.+col);vec2 q=floor(f*vec2(4.,5.));float px=step(.46,h1(q+i*7.))*step(q.x,2.5)*step(.5,q.y);float br=pow(tr,2.2);float t=smoothstep(.93,.96,tr);c=vec3(.004,.018,.010)+px*mix(vec3(.03,.62,.18),vec3(.72,1.,.80),t)*br;e=px*br*(.8+.2*t);r=.35;' },
    { cle: 'BLANC', id: 52, nom: 'Salle blanche', dur: 99, casse: false, couleur: [244, 247, 250],
      dessin: 'vec2 f=fract(u*.5);float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float j=smoothstep(.002,.008,d);c=vec3(.88,.90,.93)*mix(.80,1.,j);e=.16;r=.30;h=.01*j;' },
    { cle: 'RUINE', id: 53, nom: 'Béton brûlé', dur: .8, couleur: [70, 66, 66],
      dessin: 'c=beton(u)*vec3(.44,.42,.43);vec2 v=vo(u+.1*n(u,3.),1.6);float cr=smoothstep(.055,.0,v.x);c*=1.-.8*cr;h-=.06*cr;float s=smoothstep(.45,.75,fb(u,2.));c*=mix(1.,.38,s);float f=smoothstep(.022,.010,abs(fract(u.x*1.5)-.5))*step(.62,fb(u+.3,2.)+.1);c=mix(c,vec3(.24,.10,.045),f);r=.95;' },
    { cle: 'SOLAIRE', id: 54, nom: 'Panneau solaire', dur: .5, couleur: [24, 44, 110],
      dessin: 'vec2 f=fract(u),g=fract(u*4.);float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float k=smoothstep(.040,.028,d);float l=max(smoothstep(.05,.02,min(g.x,1.-g.x)),smoothstep(.05,.02,min(g.y,1.-g.y)));float b=h1(floor(u*4.));c=vec3(.012,.035,.150)*(.8+.7*b);c=mix(c,vec3(.30,.38,.50),l*.55);c=mix(c,vec3(.55,.58,.62),k);r=mix(.07,.4,k);m=.4*k;h=.03*k;' },
    // la Lune (monde-lune.js)
    { cle: 'LUNE', id: 58, nom: 'Poussière de Lune', dur: .35, couleur: [168, 168, 174],
      dessin: 'float a=fb(u,2.),b=fb(u+.7,9.);c=vec3(.40,.40,.425)*(.70+.42*a+.22*b);vec2 g=u*2.5,i=floor(g),q=fract(g)-.5-.2*(vec2(h1(i+.5),h1(i+7.7))-.5);float s=(.07+.20*h1(i+3.))*step(.45,h1(i+9.)),d=length(q);float k=smoothstep(s,s*.45,d)*step(.01,s),l=smoothstep(s*1.38,s*1.05,d)*step(.01,s)-k;c*=1.-.22*k+.10*l;h=.07*l-.12*k+.05*b+.03*a;r=.97;' },
    { cle: 'ROCLUNE', id: 59, nom: 'Roche de Lune', dur: .7, couleur: [92, 92, 104],
      dessin: 'float a=fb(u,3.);vec2 v=vo(u+.12*n(u,3.),2.4);float cr=smoothstep(.09,.0,v.x);c=vec3(.115,.115,.140)*(.65+.8*a);c*=1.+.35*smoothstep(.55,.75,fb(u+.4,7.));h=.16*a-.05*cr;r=.86;' },
    { cle: 'FROMAGE', id: 60, nom: 'Fromage de Lune', dur: .25, couleur: [255, 206, 74],
      dessin: 'float a=fb(u,3.);vec2 g=u*1.5,i=floor(g),q=fract(g)-.5-.2*(vec2(h1(i+.5),h1(i+7.7))-.5);float s=.12+.24*h1(i+3.);float k=smoothstep(s,s*.8,length(q));c=mix(vec3(.93,.60,.12)*(.86+.22*a),vec3(.60,.32,.045),k);h=-.18*k+.02*a;r=.55;' },
    // les profondeurs (sous-sol.js). L'atlas des graphismes classiques n'a que 64 cases : « comme » reprend l'image d'un autre bloc
    { cle: 'OR', id: 61, nom: "Minerai d'or", dur: .9, couleur: [226, 170, 52],
      dessin: 'c=roche(u)*vec3(.80,.78,.84);float h0=h,r0=r;vec2 v=vo(u+.06*n(u,6.),3.);float o=step(.52,v.y)*smoothstep(.07,.17,v.x);vec3 k=orr(u);c=mix(c,k*1.25,o);h=h0+.09*o;r=mix(r0,.26,o);m=o*.8;e=o*.10;' },
    { cle: 'ARLEQUITE', id: 62, nom: 'Arlequite', dur: 1.3, lum: 1, couleur: [150, 60, 220],
      dessin: 'vec2 a=vec2(u.x*2.+u.y,u.x*2.-u.y)*1.5;vec2 i=floor(a),f=fract(a);float s=mod(i.x*2.+i.y*3.+60.,5.);vec3 k=s<1.?vec3(.02,.62,.60):s<2.?vec3(1.,.30,.04):s<3.?vec3(.36,.07,.80):s<4.?vec3(.55,.85,.05):vec3(1.,.07,.36);float b=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float l=smoothstep(.10,.045,b);c=mix(k*(.55+.75*smoothstep(0.,.5,b)),vec3(1.,.78,.30),l);h=.05*l;r=.16;e=.5;' },
    { cle: 'ARDOISE', id: 63, nom: 'Ardoise', dur: .75, couleur: [92, 92, 104], comme: 'plus59' }
  ];
  var P = window.MCBlocsPlus = { liste: L, id: {}, dessins: {} };
  var nc = 47; L.forEach(function (b) { b.tuile = b.comme || 'plus' + b.id; P.id[b.cle] = b.id; if (b.comme) return; b.case = nc++; P.dessins[b.tuile] = b.dessin; });
  // t = la liste des images du jeu, peintres = les fonctions qui les dessinent (graphismes classiques)
  P.tuiles = function (t, peintres) {
    if (t.indexOf('bruit') < 0) t.push('bruit'); if (peintres && !peintres.bruit) peintres.bruit = function () { };
    L.forEach(function (b) {
      if (b.comme) return; t.push(b.tuile); if (!peintres) return;
      peintres[b.tuile] = function (S) { var c = b.couleur, n = Math.sqrt(S.d.length / 4), clair = c.map(function (k) { return Math.min(255, k * 1.25 + 14); }), bord = c.map(function (k) { return k * .6; }); for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var e = Math.min(x, y, n - 1 - x, n - 1 - y), k = e < 1 ? bord : e < 3 ? clair : c; S.set(x, y, k); if (b.lum) S.glow(x, y, k, .7); } };
    });
    return t.length;
  };
  P.blocs = function (M, v, da) { L.forEach(function (b) { v[b.cle] = b.id; M[b.id] = [b.tuile]; da[b.id] = b.casse === false ? { name: b.nom, hardness: 99, unbreakable: true } : { name: b.nom, hardness: b.dur }; if (b.lum) da[b.id].glow = 1; }); return L.length; };
  // graphismes classiques : une couleur avec un petit bord
  P.couleur = function (nom) { for (var i = 0; i < L.length; i++) if (L[i].tuile === nom) return L[i]; return null; };
})();
