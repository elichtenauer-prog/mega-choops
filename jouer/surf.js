/* MEGA CHOOPS - LA CÔTE DES VAGUES (décembre 2026) : une plage où l'on surfe en prenant une planche.
   Demande d'Edouard : « une côte où on peut faire du surf sur des vagues en prenant une planche ».
   - les vagues : de vraies grandes vagues qui naissent au large, se creusent, s'enroulent en tube puis s'écroulent en mousse.
     Une seule grille par vague, déformée par la carte graphique : 1 dessin par vague, 3 vagues au plus, rien n'est calculé loin de la plage ;
   - la planche : on la prend au râtelier (E), on la porte sous le bras, on entre dans l'eau et on est dessus ;
     Flipou le dauphin emmène au large, la vague arrive, le héros se lève tout seul ;
   - la glisse : gauche / droite pour longer la vague, S pour freiner et entrer dans le tube, Espace pour sauter, tourner en l'air = figure ;
   - Malo et ses 6 leçons, jusqu'à la Géante.
   La mer du jeu ne change pas (elle reste plate à MCOcean.MER) : la forme des vagues est la même formule en JS (pour glisser) et en GLSL (pour dessiner).
   Avancement dans s, uniquement des valeurs qui grandissent (règle du mode Duo). Branché par outils/brancher-surf.py. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC || !OC.module) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round, bas = Math.floor, PI = Math.PI, MER = OC.MER;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    Z: 5, DEMI: 78,            // le milieu de la baie (côte ouest) et sa demi-largeur
    W0: 135,                   // les vagues naissent à cette distance du bord
    VITESSE: 6, PERIODE: 8,    // m/s, secondes entre deux vagues
    CASSE: 78, PELE: .9,       // elle commence à casser à cette distance ; pente du déferlement (plus petit = plus rapide sur les côtés)
    HAUTEURS: [3, 4, 3.4, 4.5], PICS: [-8, 14, -20, 6],
    GEANTE: 7,
    GLISSE: 8.6, TOURNE: 2.3,  // vitesse le long de la vague, vitesse de virage
    RAME: 6, REMORQUE: 21,
    VOIR: 230,                 // au-delà, plus rien n'est calculé ni dessiné
    PIECES: [0, 60, 80, 100, 120, 250]
  };
  var NOMS = ['', 'Prends une planche au râtelier et glisse 4 secondes', 'Attrape 8 étoiles de mer sur les vagues', 'Saute (Espace) et fais un tour complet en l\'air', 'Reste 2 secondes dans le tube', 'Surfe la GÉANTE pendant 5 secondes'];
  var COULEURS = [[0xff5a4a, 0xfff2d0], [0x2ab8d8, 0xffe04a], [0x7ad04a, 0xff7ab8], [0xffa51f, 0x2a4a9a]], OR = [0xffc21f, 0xfff6c0];

  var O, K, I, game, tel = false, M = { t: 0, porte: null, pts: 0 }, B = null, R = null, SH = null, vagues = [], etoiles = [], G = {};
  function S() { return mod.s; }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function doux(a, b, v) { v = borne((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function angle(a) { return Math.atan2(sin(a), cos(a)); }

  // =====================================================================================
  //  1. LA BAIE ET LA FORME DES VAGUES. u = le long de la plage (z - Z), w = distance au bord (vers l'ouest), a = mètres devant la crête (vers la plage)
  // =====================================================================================
  function relever() {   // le bord de l'eau, lissé, tous les 2 m
    var n = 101, brut = [], i, j; for (i = 0; i < n; i++) { var z = REG.Z - 100 + i * 2, x = -290; while (x > -350 && OC.terrain0(x, z).t !== 1) x--; brut.push(x + 1); }
    SH = []; for (i = 0; i < n; i++) { var s = 0, c = 0; for (j = -6; j <= 6; j++) if (brut[i + j] != null) { s += brut[i + j]; c++; } SH.push(s / c); }
  }
  function bordX(u) { var q = borne((u + 100) / 2, 0, 99.99), i = bas(q); return SH[i] + (SH[i + 1] - SH[i]) * (q - i); }
  function numero(t) { return bas(t / REG.PERIODE); }
  function crete(n) { return REG.W0 - REG.VITESSE * (M.t - n * REG.PERIODE); }
  function geante(n) { return M.geante === n || (S().q > 5 && n % 7 === 5); }
  function modele(n) { return geante(n) ? [REG.GEANTE, 0] : [REG.HAUTEURS[((n % 4) + 4) % 4], REG.PICS[((n % 4) + 4) % 4]]; }
  // l'état de la vague n à l'endroit u : H hauteur, L longueur de la face, st creusée, b tube, f mousse, phi avancement du déferlement
  var tmpQ = {};
  function etat(n, u, q) {
    q = q || tmpQ; var m = modele(n), wc = crete(n), phi = REG.CASSE - wc - abs(u - m[1]) * REG.PELE; q.wc = wc; q.phi = phi; q.uc = m[1];
    q.st = doux(-14, 0, phi); q.b = doux(-2, 3, phi) * (1 - doux(11, 15, phi)); q.f = doux(12, 16, phi);
    q.H = m[0] * (1 - doux(95, REG.W0, wc)) * doux(3, 20, wc) * (1 - doux(REG.DEMI - 22, REG.DEMI, abs(u))) * (1 - .4 * q.f); q.L = 1.6 + .85 * q.H; q.Lb = mix(12, 7, q.st); return q;
  }
  function forme(q, a) {   // 0 à 1 : la face où l'on glisse (sans la lèvre du tube)
    if (a <= 0) { var k = 1 + a / q.Lb; return k <= 0 ? 0 : k * k * (3 - 2 * k); }
    var Lf = mix(10, q.L, q.st), c = 1 - a / Lf, y = c <= 0 ? 0 : mix(c * c * (3 - 2 * c), c * c, q.st), g = a / q.L; return mix(y, g < 1 ? Math.sqrt(1 - g * g) : 0, q.f);
  }
  function hauteur(x, z) {   // la hauteur de l'eau des vagues à cet endroit
    var u = z - REG.Z; if (!SH || abs(u) > REG.DEMI) return 0; var w = bordX(u) - x, h = 0; if (w < 0 || w > REG.W0 + 12) return 0;
    for (var i = 0; i < 3; i++) { var n = M.n - i, q = etat(n, u); if (q.wc < 0 || q.H < .05) continue; h = max(h, q.H * forme(q, q.wc - w)); } return h;
  }

  var FORME = [
    'uniform float uWc,uH,uUc,uTv;',
    'float rmp(float a,float b,float v){v=clamp((v-a)/(b-a),0.,1.);return v*v*(3.-2.*v);}',
    'vec2 prof(float t,float u,out vec4 e){float phi=' + REG.CASSE.toFixed(1) + '-uWc-abs(u-uUc)*' + REG.PELE.toFixed(2) + ';float st=rmp(-14.,0.,phi),b=rmp(-2.,3.,phi)*(1.-rmp(11.,15.,phi)),f=rmp(12.,16.,phi);',
    'float H=uH*(1.-rmp(95.,' + REG.W0.toFixed(1) + ',uWc))*rmp(3.,20.,uWc)*(1.-rmp(' + (REG.DEMI - 22).toFixed(1) + ',' + REG.DEMI.toFixed(1) + ',abs(u)))*(1.-.4*f),L=1.6+.85*H;e=vec4(phi,b,f,H);',
    'if(t<.4){float k=t/.4;return vec2(-mix(12.,7.,st)*(1.-k),k*k*(3.-2.*k)*H);}',
    'float k=(t-.4)/.6,Lf=mix(10.,L,st),as=k*(Lf+1.5),c=max(0.,1.-as/Lf);vec2 p=vec2(as,mix(c*c*(3.-2.*c),c*c,st));',
    'if(b>.001){vec2 q;if(t<.62){float r=(t-.4)/.22;q=vec2(.80*L*r,1.+.05*sin(3.1416*r)-.29*pow(r,2.6));}else if(t<.72){float r=(t-.62)/.10;q=vec2(mix(.80,.06,r)*L,mix(.71,.8836,sin(r*1.5708)));}else{float a=mix(.06*L,L+1.5,(t-.72)/.28);float g=max(0.,1.-a/L);q=vec2(a,g*g);}p=mix(p,q,b);}',
    'if(f>.001){float a=k*L*1.05,g=min(1.,k);float bo=.10*sin(u*2.1+uTv*7.+k*5.)+.08*sin(u*4.7-uTv*9.+k*11.);p=mix(p,vec2(a+bo*2.*(1.-k),max(0.,sqrt(max(0.,1.-g*g))+bo*(1.-k*.6))),f);}',
    'p.y*=H;return p;}'
  ].join('\n');
  var SOMMET = ['precision highp float;', FORME, 'attribute float aSh;varying vec3 vP,vN;varying vec2 vT;varying vec4 vE;varying float vF;',
    'vec3 pt(float t,float u,float s){vec4 e;vec2 p=prof(t,u,e);return vec3(s-uWc+p.x,p.y,u);}',
    'void main(){float t=position.x,u=position.z;vec4 e;vec2 p=prof(t,u,e);vec3 w=vec3(aSh-uWc+p.x,p.y+' + (MER + .08).toFixed(2) + ',u+' + REG.Z.toFixed(1) + ');',
    'float d=t>.98?-.012:.012;vec3 q=vec3(aSh-uWc+p.x,p.y,u),a=(pt(t+d,u,aSh)-q)*sign(d),b=pt(t,u+.5,aSh)-q;vN=normalize(cross(b,a)+vec3(0.,1e-5,0.));vP=w;vT=vec2(t,p.y);vE=e;vec4 m=viewMatrix*vec4(w,1.);vF=-m.z;gl_Position=projectionMatrix*m;}'].join('\n');
  var PIXELS = ['precision highp float;uniform sampler2D uBruit,uMou;uniform vec3 uTop,uBot,uSunD,uSunC,uLum,uFogC,uCb,uCc,uCm,uCp,uCg;uniform float uFn,uFf,uGris,uTv,uMoon,uNuit;varying vec3 vP,vN;varying vec2 vT;varying vec4 vE;varying float vF;',
    'float mousse(vec2 r,float s){vec4 m=texture2D(uMou,r);float v=m.r*.60+m.g*.30+m.b*.22;return smoothstep(1.02-s,1.34-s,v+.12*s);}',
    'void main(){float t=vT.x,h=vT.y,H=max(vE.w,.01),y=clamp(h/H,0.,1.1),b=vE.y,f=vE.z;vec3 V=cameraPosition-vP;float di=length(V);V/=di;float al=smoothstep(.04,.55,h)*smoothstep(.5,1.8,di);if(al<.01)discard;',
    'vec3 N=normalize(vN);if(dot(N,V)<0.)N=-N;float u=vP.z,av=t>.4?1.:0.;vec4 n1=texture2D(uBruit,vec2(u*.10,t*1.3-uTv*.10)),n2=texture2D(uBruit,vec2(u*.31+t*.6,t*3.1-uTv*.22));',
    'N=normalize(N+vec3((n1.r-.5)*.30+(n2.r-.5)*.26,0.,(n1.g-.5)*.30+(n2.g-.5)*.26));vec3 L=uSunD;',
    // la couleur : bleu profond en bas, turquoise lumineux vers la crête (la lumière traverse l'eau fine), des filets d'eau qui montent sur la face
    'vec3 e=mix(uCp,uCm,smoothstep(0.,.35,y));e=mix(e,uCc,smoothstep(.25,.85,y));e=mix(e,uCb,smoothstep(.6,1.05,y)*.75);e=mix(e,uCg,uGris*.7);float fil=smoothstep(.45,.75,texture2D(uBruit,vec2(u*.55,t*.35-uTv*.05)).b);e*=.86+.26*fil*av+.12*n2.b;',
    'vec3 c=e*uLum*(.62+.55*max(dot(N,L),0.));c+=uCb*uLum*pow(y,2.)*(.18+.35*pow(max(dot(-V,L),0.),3.))*(1.-f);float creux=b*smoothstep(.60,.66,t)*(1.-smoothstep(.74,.92,t));c*=1.-.30*creux;',
    'float nv=max(dot(N,V),0.),F=.02+.62*pow(1.-nv,5.);vec3 r=reflect(-V,N);c=mix(c,mix(uBot,uTop,pow(clamp(abs(r.y),0.,1.),.6)),F*(1.-.5*creux));float nh=max(dot(N,normalize(V+L)),0.);c+=uSunC*min(pow(nh,240.)*1.1+pow(nh,40.)*.03,.9)*(1.-uGris*.9)*(1.-.5*uMoon);',
    // l'écume : la lèvre, la crête qui blanchit, le bouillon, la dentelle au dos et au pied
    'float le=exp(-pow((t-.62)/.05,2.))*b,cr=exp(-pow((t-.41)/.035,2.))*smoothstep(-7.,1.,vE.x)*.8,ro=f*smoothstep(.30,.42,t),dos=(1.-av)*smoothstep(3.,10.,vE.x)*(.30+.45*t/.4),pied=b*smoothstep(.86,.97,t)*.75,lac=b*smoothstep(.70,.80,t)*.26;',
    'float s=clamp(max(max(le*1.1,cr),max(max(ro*1.15,dos),max(pied,lac))),0.,1.15);float mo=s>.02?mousse(vec2(u*.16,t*1.5-uTv*.16*av),s):0.;mo=max(mo,ro*(.62+.38*n2.b));',
    'vec3 bl=uLum*vec3(.66,.73,.77)*(.58+.34*max(dot(N,L),0.)+.34*n2.b)*(1.-.22*creux)*(.80+.42*texture2D(uMou,vec2(u*.07+uTv*.02,t*.9-uTv*.10)).g)+uCc*uNuit*.10;c=mix(c,bl,clamp(mo,0.,.96));al=mix(al*mix(.93,1.,y),al,mo);',
    'c=mix(c,uFogC,smoothstep(uFn,uFf,vF));gl_FragColor=vec4(c*al,al);}'].join('\n');

  // qualité basse (sans ocean-eau.js) : un petit bruit qui se répète, pour l'écume et les reflets
  function bruit() {
    var n = 128, c = document.createElement('canvas'); c.width = c.height = n; var q = c.getContext('2d'), im = q.createImageData(n, n), g = [], k, i, x, y; for (k = 0; k < 3; k++) { g[k] = []; for (i = 0; i < 1024; i++) g[k].push(Math.random()); }
    function val(k, x, y, m) { var u = x / n * m, v = y / n * m, a = bas(u), b = bas(v), f = u - a, h = v - b; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); function t(i, j) { return g[k][(j % m) * m + i % m]; } return mix(mix(t(a, b), t(a + 1, b), f), mix(t(a, b + 1), t(a + 1, b + 1), f), h); }
    for (y = 0; y < n; y++) for (x = 0; x < n; x++) { i = (y * n + x) * 4; for (k = 0; k < 3; k++) im.data[i + k] = 255 * (val(k, x, y, 8) * .5 + val(k, x, y, 16) * .3 + val(k, x, y, 32) * .2); im.data[i + 3] = 255; } q.putImageData(im, 0, 0); var t = new K.CanvasTex(c); t.wrapS = t.wrapT = 1000; return t;
  }
  function construireVagues() {
    var E = window.MCEau, U = E && E.pret ? E.U : null, sk = game.skyMat.uniforms, Sh = game.skyMat.constructor, C = K.Couleur, v = function (x) { return { value: x }; };
    var base = U ? {} : { uBruit: v(U ? null : M.br = bruit()), uMou: v(M.br), uTop: sk.top, uBot: sk.bottom, uSunD: v(game.sunDir), uSunC: sk.sunCol, uLum: v(new C(0xffffff)), uFogC: v(game.scene.fog.color), uCb: v(new C(0xa4f0ee)), uCc: v(new C(0x62cfe2)), uCm: v(new C(0x3cb0d6)), uCp: v(new C(0x2f9ac8)), uCg: v(new C(0x476e7c)), uFn: v(60), uFf: v(260), uGris: v(0), uMoon: sk.moon, uNuit: v(0) };
    if (U) ['uBruit', 'uMou', 'uTop', 'uBot', 'uSunD', 'uSunC', 'uLum', 'uFogC', 'uCb', 'uCc', 'uCm', 'uCp', 'uCg', 'uFn', 'uFf', 'uGris', 'uMoon', 'uNuit'].forEach(function (k) { base[k] = U[k]; });
    M.uT = v(0); M.base = base; M.avecEau = !!U;
    var nu = tel ? 66 : 120, np = tel ? 26 : 40, P = [], A = [], X = [], i, j, g = new K.Geo();
    for (i = 0; i <= nu; i++) for (j = 0; j <= np; j++) { var u = -REG.DEMI + 2 * REG.DEMI * i / nu; P.push(j / np, 0, u); A.push(bordX(u)); }
    for (i = 0; i < nu; i++) for (j = 0; j < np; j++) { var q = i * (np + 1) + j; X.push(q, q + 1, q + np + 1, q + np + 1, q + 1, q + np + 2); }
    g.setAttribute('position', new K.Attr(P, 3)); g.setAttribute('aSh', new K.Attr(A, 1)); g.setIndex(X);
    for (i = 0; i < 3; i++) {
      var un = {}; for (var k in base) un[k] = base[k]; un.uTv = M.uT; un.uWc = v(200); un.uH = v(0); un.uUc = v(0);
      // la profondeur est écrite : la lèvre cache bien ce qui est derrière elle
      var m = new K.Mesh(g, new Sh({ uniforms: un, vertexShader: SOMMET, fragmentShader: PIXELS, side: 2, transparent: true, premultipliedAlpha: true, depthWrite: true, fog: false })); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; m.name = 'vague'; m.onBeforeRender = entreDeux(un); O.racine.add(m); vagues.push({ m: m, u: un });
    }
  }
  // entre deux calculs (écrans à 120 Hz, téléphones), la vague est dessinée au même instant que la planche
  function entreDeux(u) { return function () { u.uWc.value = u.wc + REG.VITESSE * (1 - borne((game.acc || 0) * 60, 0, 1)) / 60; }; }
  function dessinerVagues(voir) {
    if (voir && !vagues.length) construireVagues();
    for (var i = 0; i < vagues.length; i++) { var v = vagues[i], n = M.n - i, wc = crete(n), ok = voir && wc > 1; v.m.visible = ok; if (!ok) continue; var m = modele(n); v.u.wc = wc; v.u.uH.value = m[0]; v.u.uUc.value = m[1]; }
    if (vagues.length) { M.uT.value = M.t % 1000; if (!M.avecEau) { M.base.uFn.value = game.scene.fog.near; M.base.uFf.value = game.scene.fog.far; } }
  }

  // =====================================================================================
  //  2. LES MODÈLES : la planche, le dauphin, les étoiles
  // =====================================================================================
  function planche(c) {
    var g = new K.Group(), P = [], Q = [], X = [], cols = [-1, -.86, -.82, -.2, -.15, .15, .2, .82, .86, 1], nc = cols.length, nl = 18, c1 = new K.Couleur(c[0]), c2 = new K.Couleur(c[1]), bl = new K.Couleur(0xf6f3ea), f, i, j;
    for (f = 0; f < 2; f++) for (i = 0; i <= nl; i++) { var s = i / nl * 2 - 1, l = .31 * Math.pow(max(0, 1 - Math.pow(abs(s), 2.3)), .62) * (s < 0 ? 1 - .12 * s * s : 1), y = .15 * Math.pow(max(0, -s), 2.6) + .04 * s * s;
      for (j = 0; j < nc; j++) { var k = cols[j], ep = .05 * Math.sqrt(max(0, 1 - k * k)) + .012; P.push(k * l, y + (f ? -ep : ep), s * 1.2); var co = f ? bl : j < 2 || j > nc - 3 ? c2 : j > 3 && j < 6 ? c2 : s > .35 && s < .5 ? c2 : c1; Q.push(co.r, co.g, co.b); } }
    for (f = 0; f < 2; f++) for (i = 0; i < nl; i++) for (j = 0; j < nc - 1; j++) { var o = f * (nl + 1) * nc + i * nc + j, t = f ? [o, o + 1, o + nc, o + 1, o + nc + 1, o + nc] : [o, o + nc, o + 1, o + 1, o + nc, o + nc + 1]; X.push.apply(X, t); }
    var ge = new K.Geo(); ge.setAttribute('position', new K.Attr(P, 3)); ge.setAttribute('color', new K.Attr(Q, 3)); ge.setIndex(X); ge.computeVertexNormals();
    var m = new K.Mesh(ge, M.matP || (M.matP = new K.Lambert({ vertexColors: true, side: 2 }))); m.castShadow = true; m.userData.mcReal = 1; g.add(m); K.Ln(g, [[.02, .17, .14, 0, -.11, .98, 0x2a3040], [.02, .12, .1, -.14, -.08, .86, 0x2a3040], [.02, .12, .1, .14, -.08, .86, 0x2a3040]]); return g;
  }
  function dauphin() {
    var g = new K.Group(), D = 0x5a86a8, V = 0xdfeaf0; K.Ln(g, [[.62, .6, 1.3, 0, 0, 0, D], [.54, .22, 1.2, 0, -.26, -.05, V], [.5, .5, .5, 0, .02, -.82, D], [.24, .2, .4, 0, -.06, -1.2, D], [.24, .07, .36, 0, -.17, -1.18, V], [.12, .4, .34, 0, .42, .1, D, -.4, 0, 0], [.5, .08, .26, -.46, -.16, -.3, D, 0, .3, -.3], [.5, .08, .26, .46, -.16, -.3, D, 0, -.3, .3], [.07, .09, .05, -.26, .1, -.95, 0x10141c], [.07, .09, .05, .26, .1, -.95, 0x10141c]]);
    var q = new K.Group(); K.Ln(q, [[.36, .36, .7, 0, 0, .3, D], [.2, .2, .4, 0, 0, .8, D], [1, .07, .34, 0, 0, 1.1, D]]); q.position.z = .6; g.add(q); g.userData.q = q; return g;
  }
  function enseigne(txt, w, h, coul, fond) {
    var c = document.createElement('canvas'), t = 64; c.height = 96; c.width = rond(96 * w / h); var q = c.getContext('2d'); q.fillStyle = fond; q.fillRect(0, 0, c.width, 96); q.strokeStyle = coul; q.lineWidth = 7; q.strokeRect(5, 5, c.width - 10, 86); q.fillStyle = coul; q.textAlign = 'center'; q.textBaseline = 'middle';
    do { q.font = '900 ' + t + 'px Lilita One, Arial Black, sans-serif'; t -= 3; } while (t > 16 && q.measureText(txt).width > c.width - 34); q.fillText(txt, c.width / 2, 51); var tx = new K.CanvasTex(c); tx.colorSpace = 'srgb'; return new K.Mesh(new K.Plan(w, h), new K.Basic({ map: tx }));
  }

  // la cabane, en vrais blocs, seulement dans des cases vides
  var CAB = { x: -304, z: -13 }, RAT = { x: -303, z: 3.5 }, MALO = { x: -303.5, z: -1.5 };
  OC.chantier(function (C) {
    var v = C.v, x, y, z; C.poser(CAB.x - 2, CAB.z - 2, CAB.x + 8, CAB.z + 8);
    function met(x, y, z, id) { if (!C.get(x, y, z)) C.set(x, y, z, id); }
    for (x = CAB.x; x <= CAB.x + 6; x++) for (z = CAB.z; z <= CAB.z + 6; z++) {
      var bx = x === CAB.x || x === CAB.x + 6, bz = z === CAB.z || z === CAB.z + 6;
      if (bx && bz) for (y = 22; y <= 24; y++) met(x, y, z, v.WOOD); else if (x === CAB.x + 6 || z === CAB.z) { for (y = 22; y <= 24; y++) met(x, y, z, y === 23 && (x + z) % 3 === 0 ? v.WINDOW : v.PLANKS); } else if (x === CAB.x && z < CAB.z + 4) met(x, 22, z, v.PLANKS);
    }
    for (x = CAB.x - 1; x <= CAB.x + 7; x++) for (z = CAB.z - 1; z <= CAB.z + 7; z++) met(x, 25, z, v.JLEAVES || v.LEAVES);
    for (x = CAB.x + 1; x <= CAB.x + 5; x++) for (z = CAB.z + 1; z <= CAB.z + 5; z++) met(x, 26, z, v.JLEAVES || v.LEAVES);
    met(CAB.x + 3, 24, CAB.z + 3, v.LAMP);
  }, 60);

  // =====================================================================================
  //  3. LA PLANCHE SUR L'EAU (un véhicule du jeu : mêmes touches, même bouton E, même mode Duo)
  // =====================================================================================
  var pose = { mode: 'couche', pen: 0, acc: 0, haut: .3 };
  // l'attitude du héros, demandée par heros-mouvements.js (P = poser un os : nom, x, y, z)
  function attitude(P, T) {
    var p = pose; if (p.mode === 'couche') {
      p.haut = .2; P('bassin', -1.46, 0, 0); P('ventre', .16, 0, 0); P('torse', .22, 0, 0); P('cou', .5, 0, 0); P('tete', .55, 0, 0);
      [['G', -1], ['D', 1]].forEach(function (q) { var c = sin(T * 5 + (q[1] > 0 ? PI : 0)) * p.rame; P('cuisse' + q[0], -.02, 0, q[1] * .07); P('tibia' + q[0], p.rame ? -.12 : -.35, 0, 0); P('pied' + q[0], -.8, 0, 0); P('bras' + q[0], 1.7 + c * 1.15, 0, q[1] * .34); P('av' + q[0], .35 + max(0, -c) * .6, 0, 0); });
      return;
    }
    var air = p.mode === 'air' ? 1 : 0, a = .30 + p.acc + air * .55, e = p.pen; p.haut = .80 - a * .23 + air * .06;
    P('bassin', -.10 - p.acc * .25, 1.18, 0); P('ventre', -.10 - p.acc * .3, -.28, -e * .25); P('torse', -.10 - p.acc * .2, -.34, -e * .30); P('cou', .12, -.30, 0); P('tete', .12, -.30, 0);
    P('cuisseG', .42 + a * .55, 0, -.42); P('tibiaG', -(.62 + a), 0, .2); P('piedG', .25 + a * .45, 0, .2); P('cuisseD', .42 + a * .55, 0, .42); P('tibiaD', -(.62 + a), 0, -.2); P('piedD', .25 + a * .45, 0, -.2);
    var o = sin(T * 3.1) * .08; P('brasG', .35, 0, -1.12 - e * .3 + o - air * .3); P('brasD', .15, 0, 1.12 - e * .3 + o + air * .3); P('avG', .4, 0, 0); P('avD', .55, 0, 0);
  }

  function creerPlanche() {
    var g = new K.Group(), d = { kind: 'surf', nom: 'la planche de surf', modele: g, x: RAT.x, z: RAT.z, yaw: PI / 2, vitesse: REG.RAME, long: 2.2, large: .7, rayon: .7, enterR: .01, tirant: .5, siege: { x: 0, y: .84, z: .1, stand: true }, boutons: [null, 'Sauter', null, null], coque: [[0, -1], [0, .9]] };
    B = new OC.Bateau(O, d); B.surf = { attitude: attitude, pose: pose }; B.peau = null; B.update = conduire; B.camera = camera; game.vehicles.list.push(B); ranger();
  }
  function couleur(i) { var c = i === 9 ? OR : COULEURS[i] || COULEURS[0]; if (B.coul === i) return; B.coul = i; if (B.peau) B.model.remove(B.peau); B.peau = planche(c); B.model.add(B.peau); if (M.bras) O.racine.remove(M.bras); M.bras = planche(c); O.racine.add(M.bras); M.bras.visible = false; }
  function ranger() { R = null; M.remorque = null; B.flotte = false; B.enterR = .01; B.d.enterR = .01; B.pos.set(RAT.x, -30, RAT.z); B.vel.set(0, 0, 0); B._snap = true; B.model.position.copy(B.pos); }
  function etatW() { return bordX(B.pos.z - REG.Z) - B.pos.x; }
  function embarquer(x, z) { M.porte = null; B.flotte = true; B.enterR = 3.2; B.pos.set(x, MER, z); B.yaw = PI / 2; B.vel.set(0, 0, 0); B.air = 0; B.vy = 0; B._snap = true; R = null; M.attend = 0; game.vehicles.enter(B); remorquer(); }
  function remorquer() { M.remorque = { t: 0, u: borne(B.pos.z - REG.Z, -34, 34) * .5 }; O.son('coin', { pitch: 1.5 }); dire('🐬 Flipou t\'emmène au large. Accroche-toi !', 3); }
  function mots(t) { return tel ? t.replace('Saute (Espace)', 'Saute').replace('Appuie sur Espace pour sauter', 'Appuie sur Sauter').replace('freine un peu avec S (recule)', 'tire un peu le joystick vers toi') : t; }
  function dire(t, s) { M.txt = mots(t); M.txtT = s || 3; }

  function commandes(inp) {
    var a = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') ? 1 : 0), t = (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0) - (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0);
    if (inp.stick && (inp.stick.x || inp.stick.y)) { a = -inp.stick.y; t = -inp.stick.x; if (abs(t) < .18) t = 0; } return { av: a, tr: t, saut: inp.hit('Space') };
  }
  // pos.y suit la vague ; le modèle s'incline avec la pente de l'eau
  function conduire(dt, inp, conduit) {
    if (!conduit && !B.flotte && B.pos.y > -20 && game.duo && game.duo.etat) { if (game.duo.amis().some(function (am) { return am.visible && am.veh && am.veh === B.duoNom; })) { if (!B.peau) couleur(1); return; } }   // à deux : c'est l'ami qui surfe
    if (!B.flotte && !conduit) { if (B.pos.y > -20) ranger(); return; }
    if (conduit && !B.flotte) { B.flotte = true; B.enterR = 3.2; if (!B.peau) couleur(0); M.porte = null; }   // retrouvée dans une sauvegarde
    var p = B.pos, u = p.z - REG.Z, joue = conduit && I.mode === 'playing', c = joue ? commandes(inp) : { av: 0, tr: 0, saut: false }; if (!SH) return;
    if (joue) { var Mo = K.reglages.sensitivity * (inp.locked ? 1 : 1.2); B.camYaw = angle(B.camYaw - inp.mouse.dx * Mo); B.aimPitch = borne(B.aimPitch - inp.mouse.dy * Mo, -.7, .35); if (abs(inp.mouse.dx) < .5) B.camYaw *= Math.exp(-dt * 1.4); }
    if (B.chute > 0) { B.chute -= dt; if (B.chute <= 0) dire('Presque ! La prochaine sera la bonne.', 2.5); }
    var px = p.x, pz = p.z; if (R) glisser(dt, c); else if (M.remorque) tirer(dt); else ramer(dt, c, conduit);
    M.guette = !R && !M.remorque && !c.av && etatW() > 60 && conduit;
    var h = hauteur(p.x, p.z), sol = MER + .02 + h;
    if (B.air) { B.vy -= 13 * dt; p.y += B.vy * dt; if (p.y <= sol && B.vy < 0) { p.y = sol; B.air = 0; retomber(); } } else p.y += (sol - p.y) * min(1, dt * 16);
    if (dt > 0) { B.vel.x = (p.x - px) / dt; B.vel.z = (p.z - pz) / dt; if (B.speed > 40) B.vel.set(0, 0, 0); }
    // l'assiette
    var fx = -sin(B.yaw), fz = -cos(B.yaw), av = hauteur(p.x + fx * .9, p.z + fz * .9), ar = hauteur(p.x - fx * .9, p.z - fz * .9), g1 = hauteur(p.x + fz * .8, p.z - fx * .8), d1 = hauteur(p.x - fz * .8, p.z + fx * .8), k = min(1, dt * 9);
    var ti = B.air ? borne(B.vy * .06, -.5, .5) : borne(Math.atan((av - ar) / 1.8), -1, 1), ro = B.air ? 0 : borne(Math.atan((d1 - g1) / 1.6), -.95, .95) * .75 + (R ? B.pen * .30 : 0); if (B.chute > 0) ro += (1.4 - B.chute) / 1.4 * PI * 2;
    B.tilt += (ti - B.tilt) * k; B.roll = B.chute > 0 ? ro : B.roll + (ro - B.roll) * k; if (B.chute <= 0 && B.avC > 0) B.roll = 0; B.avC = B.chute;
    B.model.position.set(p.x, p.y + (R || B.air ? B.lev = mix(B.lev || .19, B.air ? .19 : .15 + .34 * min(2, abs(d1 - g1) / 1.6) + .6 * min(1.4, max(0, abs(av - ar) / 1.8 - .5)), k) : .1 + sin(M.t * 1.9) * .04), p.z); B.model.rotation.set(B.tilt, B.yaw + (B.tour || 0), B.roll, 'YXZ');
    // le moteur du jeu lisse les mouvements entre deux images avec ces 4 valeurs
    var m = B.model; if (!B._p0) { B._p0 = m.position.clone(); B._p1 = m.position.clone(); B._q0 = m.quaternion.clone(); B._q1 = m.quaternion.clone(); }
    B._p0.copy(B._p1); B._q0.copy(B._q1); B._p1.copy(m.position); B._q1.copy(m.quaternion); if (B._snap || B._p0.distanceToSquared(B._p1) > 36) { B._p0.copy(B._p1); B._q0.copy(B._q1); B._snap = false; }
    // l'attitude du héros
    pose.mode = B.air ? 'air' : R ? 'debout' : 'couche'; pose.rame = !R && !M.remorque && c.av > .1 ? 1 : 0; pose.pen = B.pen = mix(B.pen || 0, R ? -c.tr : 0, min(1, dt * 6)); pose.acc = mix(pose.acc, R ? (R.tube ? .8 : .18 + .22 * abs(c.tr)) : 0, min(1, dt * 7));
    if (conduit) B.dedans = true; else if (B.dedans) { B.dedans = false; quitter(); }
    if (R || M.remorque) ecume(dt, fx, fz);
  }
  // allongé : on rame, les vagues passent dessous ou nous prennent
  function ramer(dt, c, conduit) {
    var p = B.pos, w = etatW(), u = p.z - REG.Z, vmax = REG.RAME * (w < 60 && -sin(B.yaw) < -.3 ? 1.7 : 1), fx, fz, v = B.elan || 0;
    if (!conduit) { B.elan = 0; return; }
    if (c.tr) B.yaw += c.tr * 1.9 * dt; else if (w > 62 && !c.av) B.yaw += angle(-PI / 2 - B.yaw) * min(1, dt * 1.2);   // au large, la planche se tourne toute seule vers la plage
    fx = -sin(B.yaw); fz = -cos(B.yaw); v += (c.av * (c.av < 0 ? 2 : vmax) - v) * min(1, dt * (v > vmax ? .9 : 2.4)); B.elan = v; p.x += fx * v * dt; p.z += fz * v * dt;
    var bx = bordX(p.z - REG.Z); if (bx - p.x < 1.6) p.x = bx - 1.6; if (bx - p.x > 124) { p.x = bx - 124; if (!M.txtT) dire('Le courant te ramène vers les vagues', 2); } if (abs(u) > REG.DEMI + 6) p.z = REG.Z + (u > 0 ? 1 : -1) * (REG.DEMI + 6);
    if (!c.av && w > 55 && abs(u) > 36) p.z -= Math.sign(u) * 2.4 * dt;   // le courant ramène au milieu de la baie, là où les vagues sont belles
    if (c.saut && w < 62 && !B.air) { remorquer(); return; } if (B.air || B.chute > 0) return;
    // une vague nous rattrape : on se lève
    if (fx > -.15) for (var i = 0; i < 3; i++) { var n = M.n - i, q = etat(n, u); if (n === M.refuse || q.H < 1.1 || q.wc < 26 || S().q === 5 && !geante(n)) continue; var a = q.wc - w; if (a > .1 && a < q.L * .72 && q.phi < 9) { lever_(n, a, u); break; } }
  }
  function lever_(n, a, u) {
    R = { n: n, a: a, u: u, th: angle(B.yaw + PI / 2), t: 0, tube: 0, tubeT: 0, pts: 0, spin: 0, figs: 0, sens: (M.sens = u >= modele(n)[1] ? -1 : 1) }; R.vz = 0; B.elan = 0; M.et = []; etoiles.forEach(function (e) { e.pris = false; }); S().vagues++; O.son('wave', { vol: .7, pitch: 1.1 }); dire(geante(n) ? '🌊 LA GÉANTE ! Tiens bon !' : '🏄 Debout ! Longe la vague : gauche ou droite', 2.4);
  }
  function glisser(dt, c) {
    var q = etat(R.n, R.u, R.q || (R.q = {})), p = B.pos, L = q.L;
    if (B.air) { R.spin += c.tr ? c.tr * 7.6 * dt : -angle(R.spin) * min(1, dt * 5) * (abs(R.spin) > 3 ? 1 : .6); B.tour = R.spin; }
    else {
      B.tour = 0; if (c.tr) R.th += c.tr * REG.TOURNE * dt; else { var but = (abs(R.th) > .25 ? Math.sign(R.th) : R.sens) * .92; R.th += (but - R.th) * min(1, dt * .9); }
      R.th = angle(R.th);
    }
    if (abs(R.th) > 1.95 && !B.air) { finir(true); return; }   // demi-tour : on sort par-dessus la crête
    var ct = cos(R.th), frein = c.av < -.2 ? 1 : 0, dans = q.phi > 13, but2 = L * (dans ? 1.02 : borne(.24 + .62 * max(0, ct) - .16 * frein, .12, .9));
    R.a += (but2 - R.a) * min(1, dt * 1.9); var vz = -sin(R.th) * (REG.GLISSE + 2.4 * (1 - borne(R.a / L, 0, 1))) * (frein ? mix(.25, 1.02, doux(2, 7, q.phi)) : 1) * mix(.6, 1, doux(-15, -4, q.phi)); if (dans) vz *= .7;
    R.vz += (vz - R.vz) * min(1, dt * 5); R.u += R.vz * dt; R.t += dt; p.z = REG.Z + R.u; p.x = bordX(R.u) - (q.wc - R.a); B.yaw = R.th - PI / 2;
    R.tube = !B.air && q.b > .5 && q.phi > .5 && R.a < L * .74; if (R.tube) { R.tubeT += dt; if (R.tubeT > .35 && !R.dit) { R.dit = 1; dire('🌀 TU ES DANS LE TUBE !', 2); O.son('gate', { pitch: 1.3 }); } }
    R.pts += dt * (R.tube ? 45 : dans ? 5 : 15); if (c.saut && !B.air) { B.air = 1; B.vy = 5.6 + 2.6 * (1 - borne(R.a / L, 0, 1)) + .35 * q.H; R.spin = 0; O.son('jump'); }
    // les étoiles de mer
    for (var i = 0; i < etoiles.length; i++) { var e = etoiles[i]; if (!e.pris && e.g.visible && abs(e.u - R.u) < 1.9 && abs(e.a - R.a) < 2.6) { e.pris = true; R.pts += 25; S().et++; O.son('coin', { pitch: 1 + (R.ne = (R.ne || 0) + 1) * .06 }); O.eclat(p.x, p.y + 1, p.z, [0xffb04a, 0xfff0a0], 10); } }
    lecon(); if (!B.air && (q.wc < 9 || q.H < .55)) finir(false);
  }
  function retomber() {
    if (!R) { O.eclat(B.pos.x, B.pos.y, B.pos.z, [0xffffff, 0x9fe6ff], 14); return; }
    var tours = rond(abs(R.spin) / (PI * 2)), reste = abs(abs(R.spin) - tours * PI * 2); B.tour = 0; O.eclat(B.pos.x, B.pos.y, B.pos.z, [0xffffff, 0x9fe6ff], 16); O.son('wave', { vol: .4, pitch: 1.4 });
    if (reste > 2.1) { R.spin = 0; M.refuse = R.n; finir(false, true); return; }
    if (tours > 0) { var pt = tours * tours * 100; R.pts += pt; R.figs += tours; S().fig = max(S().fig, tours); dire('🤸 ' + (tours * 360) + ' ! +' + pt, 1.8); O.son('victory', { vol: .5 }); lecon(); } R.spin = 0;
  }
  function finir(sortie, chute) {
    var r = R, s = S(); if (!r) return; R = null; B.tour = 0; M.refuse = r.n; var pt = rond(r.pts); lecon(r);
    if (chute) { B.chute = 1.4; B.elan = 0; O.eclat(B.pos.x, B.pos.y + .4, B.pos.z, [0xffffff, 0xdff8ff, 0x9fe6ff], 34); O.son('wave'); }
    else if (sortie) { B.air = 1; B.vy = 5; B.elan = 5; B.yaw = PI / 2; } else B.elan = 5;
    if (r.t > 2) { var rec = pt > s.rec; if (rec) s.rec = pt; dire((chute ? '💦 Plouf ! ' : '') + '🏄 ' + pt + ' points' + (rec ? ' : NOUVEAU RECORD !' : ' · record ' + s.rec), 4.5); if (rec && pt > 150) O.son('victory'); }
    M.attend = 0; O.sauver();
  }
  function tirer(dt) {   // Flipou nous emmène au large, sous les vagues
    var r = M.remorque, p = B.pos, w = etatW(), u = p.z - REG.Z; r.t += dt; if (w > 97 || r.t > 9) { M.remorque = null; B.yaw = -PI / 2; B.elan = 0; dire('Attends la vague, elle te lève toute seule !', 5); return; }
    r.v = min(REG.REMORQUE, (r.v || 0) + 18 * dt); B.yaw += angle(PI / 2 - B.yaw) * min(1, dt * 5); p.x -= r.v * dt; p.z += (r.u - u) * min(1, dt * .8);
    if (w > 86) B.yaw = PI / 2 + (w - 86) / 11 * PI;
  }
  function quitter() {   // descendu de la planche : au bord, on la reprend sous le bras ; au large, elle flotte
    var w = etatW(), p = game.player; R = null; M.remorque = null; B.air = 0; B.tour = 0; B.elan = 0; if (I.world !== 'iles') { ranger(); return; }
    if (w < 16) { var z = B.pos.z, x = bordX(z - REG.Z) + 2.5; p.pos.set(x, (O.sol(x, z, 30) || 22) + .1, z); p.vel.set(0, 0, 0); M.porte = B.coul; ranger(); dire('Ta planche est sous ton bras. Cours dans l\'eau pour repartir !', 4); }
  }
  function ecume(dt, fx, fz) {
    if (!game.effects.puff || (M.ec = (M.ec || 0) - dt) > 0 || B.air) return; M.ec = tel ? .11 : .055; var p = B.pos, v = min(1, B.speed / 10);
    game.effects.puff(M.v3.set(p.x - fx * 1.1, p.y + .1, p.z - fz * 1.1), { n: 1, color: 0xf6fdff, size: .22 + .2 * v, grow: 1.2, life: .55, rise: 1.4 * v, spread: .5, alpha: .5 });
  }
  // la caméra : sur la vague, elle flotte devant la face (jamais dans l'eau) et montre le héros, le tube et ce qui arrive
  function camera(cam, dt) {
    var m = B.model.position, fx = -sin(B.yaw), fz = -cos(B.yaw), ox, oz, oy, vx, vz, vy, k = R || M.guette ? 1 : 0, g = R && geante(R.n) ? 1.3 : 1;
    // le côté vers lequel on glisse, adouci : la caméra passe derrière le héros, la vague reste à côté de lui
    var se = R ? borne(-sin(R.th) * 3, -1, 1) : 0; if (abs(se) < .6) se = -(R ? R.sens : M.sens || 1); M.se = mix(M.se == null ? se : M.se, se, min(1, dt * 2.4)); M.kc = mix(M.kc || 0, k, min(1, dt * 2.6)); k = M.kc;
    // dans le tube, elle passe devant et regarde le héros sortir du rouleau
    M.tu = mix(M.tu || 0, R && R.tube && R.tubeT > .3 ? 1 : 0, min(1, dt * 2.2)); var tu = M.tu;
    ox = mix(-fx * 6.2, (R ? mix(4.6, 4.4, tu) : 6.4) * g, k); oz = mix(-fz * 6.2, -M.se * mix(5.2, -5.2, tu) * g, k); oy = mix(2.9, mix(1.25, .35, tu), k); var a = B.camYaw, c = cos(a), s = sin(a), rx = ox * c + oz * s, rz = -ox * s + oz * c;
    var x = m.x + rx, z = m.z + rz, y = max(m.y + oy - B.aimPitch * 4 - .4, MER + hauteur(x, z) + 1.1 - (M.tu || 0) * .5); y = max(y, MER + hauteur(x - 1.2, z) + .8 - (M.tu || 0) * .3);
    var but = M.c1.set(x, y, z); if (B._camD == null || !M.camI) { cam.position.copy(but); B._camD = 1; M.camI = 1; } cam.position.lerp(but, min(1, dt * 7)); var e = cam.position.distanceTo(but); if (e > 3.5) cam.position.lerp(but, 1 - 3.5 / e);
    cam.up.set(0, 1, 0); cam.fov += ((R ? 76 : 70) + (R && R.tube ? 6 : 0) - cam.fov) * min(1, dt * 3); cam.updateProjectionMatrix();
    vx = m.x + mix(fx * 6 * c, R ? 0 : -1, k); vz = m.z + mix(fz * 6 * c, M.se * mix(2.4, .4, tu), k); vy = m.y + mix(1.2, 1.15, k); M.c2.set(vx, vy, vz); if (!M.vis || M.vis.distanceTo(M.c2) > 9) M.vis = M.c2.clone(); M.vis.lerp(M.c2, min(1, dt * 9)); cam.lookAt(M.vis);
    B.camPos.copy(cam.position); B.camDir.copy(M.vis).sub(cam.position).normalize();
  }

  // =====================================================================================
  //  4. MALO, SES LEÇONS, LE RÂTELIER
  // =====================================================================================
  function lecon(r) {
    var s = S(), q = s.q; r = r || R; if (!r || !q || q > 5) return; var ok = q === 1 ? r.t > 4 : q === 2 ? s.et - s.et0 >= 8 : q === 3 ? r.figs > 0 : q === 4 ? r.tubeT > 2 : geante(r.n) && r.t > 5; if (!ok) return;
    s.q = q + 1; if (s.q === 2) s.et0 = s.et;
    // la fête attend la fin de la glisse : rien ne coupe la vague
    dire('✅ ' + (q === 5 ? 'GÉANTE domptée !' : 'Leçon ' + q + ' réussie !'), 2.6); O.son('victory', { vol: .6 }); M.fete = function () { if (q === 5) { O.bravo({ title: 'ROI DES VAGUES !', text: '🏆 Tu as surfé la Géante ! Malo t\'offre la PLANCHE EN OR', sub: 'Elle t\'attend au râtelier', color: '#ffd34d' }, REG.PIECES[5], 'La Côte des Vagues'); O.medaille('surf-geante', 'Roi des vagues', '🏄', 'Surfer la Géante'); } else O.bravo({ title: 'LEÇON ' + q + ' RÉUSSIE !', text: '🏄 ' + ['', 'Tu tiens debout comme un champion', 'Quelle récolte d\'étoiles de mer', 'Un tour complet en l\'air', 'Tu as traversé le tube'][q] + ' !', sub: 'Suite : ' + mots(NOMS[s.q]), color: '#7fe0ff' }, REG.PIECES[q], 'Leçon de surf'); };
  }
  function parler(n) {
    var s = S(); if (!s.q) { s.q = 1; n.dire('Salut ! Moi c\'est Malo. Ici, les vagues sont les plus belles du monde de Choops ! Prends une planche au râtelier et cours dans l\'eau : Flipou le dauphin t\'emmène au large.', 10); O.sauver(); return; }
    n.dire(mots(s.q > 5 ? 'Le Roi des vagues ! La Géante revient de temps en temps, rien que pour toi. Ton record : ' + s.rec + ' points.' : ['', 'Une planche au râtelier, puis cours dans l\'eau. Quand la vague arrive, tu te lèves tout seul !', 'Les étoiles de mer glissent sur la vague : longe-la à gauche ou à droite pour les attraper.', 'Appuie sur Espace pour sauter, et tourne à fond à gauche ou à droite pendant que tu es en l\'air !', 'Reste haut sur la vague, et freine un peu avec S (recule) : le rouleau passe au-dessus de toi !', 'La GÉANTE est là ! Six mètres de haut. Va au large, elle arrive à la prochaine série.'][s.q]), 9);
  }
  function plage() {
    G.g = new K.Group(); O.racine.add(G.g); var g = G.g, i, L = [], x = RAT.x, z = RAT.z, y = 22;
    L.push([.16, 1.5, .16, x, y + .75, z - .8, 0x8a5c32], [.16, 1.5, .16, x, y + .75, z + 5.6, 0x8a5c32], [.12, .12, 6.6, x, y + 1.35, z + 2.4, 0xa9743f], [.12, .12, 6.6, x, y + .5, z + 2.4, 0xa9743f]);
    // deux parasols et leurs serviettes
    [[-306, 17, 0xff5a4a], [-305, 26, 0x2ab8d8]].forEach(function (q) { L.push([.12, 2.6, .12, q[0], y + 1.3, q[1], 0xf4f4f4]); for (var k = 0; k < 4; k++) L.push([2.8 - k * .7, .16, 2.8 - k * .7, q[0], y + 2.5 + k * .16, q[1], k % 2 ? 0xffffff : q[2]]); L.push([.9, .04, 1.9, q[0] - 1, y + .03, q[1] + 1.4, q[2]], [.9, .05, .3, q[0] - 1, y + .035, q[1] + 1.4, 0xffffff]); });
    // les fanions qui montrent la baie
    [-40, 46].forEach(function (d) { var zz = REG.Z + d, xx = bordX(d) + 3; L.push([.12, 4, .12, xx, y + 2, zz, 0xf4f4f4], [.06, .8, 1.3, xx, y + 3.5, zz + .7, 0xffd34d], [.07, .3, 1.3, xx, y + 3.5, zz + .7, 0xff5a4a]); });
    K.Ln(g, L); G.rat = COULEURS.map(function (c, i) { var p = planche(c); var t = new K.Group(); t.position.set(x + .12, y + 1.22, z + i * 1.35); t.rotation.set(0, -PI / 2, 0); p.rotation.x = -PI / 2 - .14; t.add(p); g.add(t); return { g: t, i: i, z: z + i * 1.35 }; });
    var po = planche(OR), t2 = new K.Group(); po.rotation.x = -PI / 2 - .14; t2.position.set(x + .12, y + 1.22, z + 5.4 - .4); t2.rotation.y = -PI / 2; t2.add(po); g.add(t2); G.rat.push({ g: t2, i: 9, z: z + 5 });
    // les panneaux : sur la cabane et au bord du Grand Circuit
    var e = enseigne('🏄 LA CÔTE DES VAGUES', 6.4, 1.2, '#ffe066', '#0c4a6a'); e.position.set(CAB.x - .72, 25.6, CAB.z + 3.5); e.rotation.y = -PI / 2; g.add(e);
    [[-268.6, 1, -1], [-268.6, 18, 1]].forEach(function (q) { var y0 = O.sol(q[0], q[1], 26) || 23, p = new K.Group(); [0, PI].forEach(function (r) { var m = enseigne(q[2] * (r ? -1 : 1) > 0 ? '🏄 SURF ←' : '🏄 SURF →', 3.4, 1.1, '#ffffff', '#0c7a9a'); m.position.set(0, 2.7, r ? -.08 : .08); m.rotation.y = r; p.add(m); }); K.Ln(p, [[.18, 2.8, .18, 0, 1.4, 0, 0x8a5c32], [3.6, 1.3, .1, 0, 2.7, 0, 0xffd34d]]); p.position.set(q[0], y0, q[1]); g.add(p); });
    G.dau = dauphin(); G.dau.visible = false; O.racine.add(G.dau);
    G.surfeur = OC.perso(K, { haut: 0xff7ab8, bas: 0x2a4a9a, cheveux: 0xf0c040, chignon: 1 }); G.sp = planche(COULEURS[2]); G.surfeur.visible = G.sp.visible = false; O.racine.add(G.surfeur, G.sp);
    var ge = null; for (i = 0; i < 10; i++) { var eg = new K.Group(); K.Ln(eg, [0, 1, 2, 3, 4].map(function (k) { var a = k / 5 * PI * 2; return [.2, .5, .14, sin(a) * .26, cos(a) * .26, 0, 0xff9a3a, 0, 0, -a]; }).concat([[.3, .3, .18, 0, 0, 0, 0xffd34d]])); eg.scale.setScalar(.72); eg.visible = false; O.racine.add(eg); etoiles.push({ g: eg, i: i }); } void ge;
    G.malo = O.pnj({ id: 'malo', nom: 'Malo', ico: '🏄', col: '#0c7a9a', pitch: 1.05, look: { peau: 0xc98a5a, haut: 0xffa51f, bas: 0x1c6a8a, cheveux: 0xf0d070, cheveuxLongs: 1, lunettes: 1 }, x: MALO.x, y: 22, z: MALO.z, yaw: PI / 2, marque: function () { return S().q ? null : '!'; }, parler: parler });
  }
  function hud() {
    var el = M.el; if (!el) { var st = document.createElement('style'); st.textContent = '#surf-hud{position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:6;text-align:center;pointer-events:none;color:#fff;font:800 16px var(--text,sans-serif);text-shadow:0 2px 0 rgba(0,20,50,.7),0 0 8px rgba(0,30,60,.6);display:none;max-width:min(560px,36vw)}#surf-hud b{display:block;font:400 34px var(--title,sans-serif);color:#ffe066;line-height:1.05}#surf-hud i{display:block;font:800 19px var(--text,sans-serif);color:#bff4ff}#surf-hud s{display:inline-block;text-decoration:none;background:rgba(10,50,80,.62);border-radius:10px;padding:3px 10px;margin-top:4px;font-size:14px;text-shadow:none}@media(max-height:480px){#surf-hud{top:46px;font-size:12px}#surf-hud b{font-size:24px}#surf-hud i{font-size:14px}#surf-hud s{font-size:11px}}body.mc-cine-on #surf-hud{display:none!important}'; document.head.appendChild(st); el = M.el = document.createElement('div'); el.id = 'surf-hud'; el.innerHTML = '<b></b><i></i><s></s>'; document.body.appendChild(el); }
    var mon = game.player.vehicle === B, voir = I.mode === 'playing' && I.world === 'iles' && (mon || M.porte != null || M.txtT > 0), s = S(), h = voir ? 1 : 0; if (h !== M.elV) { M.elV = h; el.style.display = h ? 'block' : 'none'; } if (!h) return;
    var a = R ? rond(R.pts) + (R.tube ? ' 🌀' : '') : '', b = M.txtT > 0 ? M.txt : mon && !R && !M.remorque ? (etatW() < 62 ? (tel ? 'Bouton Sauter' : 'Espace') + ' : Flipou te ramène au large' : 'Une vague arrive...') : M.porte != null ? 'Cours dans l\'eau avec ta planche !' : '', c = s.q > 0 && s.q < 6 ? 'Leçon ' + s.q + ' : ' + mots(NOMS[s.q]) + (s.q === 2 ? ' (' + min(8, s.et - s.et0) + '/8)' : '') : mon ? 'Record : ' + s.rec : '';
    [a, b, c].forEach(function (t, i) { if (M['h' + i] !== t) { M['h' + i] = t; var e = el.children[i]; e.textContent = t; e.style.display = t ? '' : 'none'; } });
  }

  // =====================================================================================
  //  5. CHAQUE IMAGE (rien si le joueur est loin)
  // =====================================================================================
  function vivant(dt, p) {   // la surfeuse, les étoiles, le dauphin, les embruns, le bruit
    var i, n, q, u, cam = game.camera.position;
    // Lili surfe une vague sur deux, de l'autre côté du joueur
    n = R && R.n % 2 === 0 ? R.n : M.n - (M.n % 2 === 0 ? 0 : 1); if (crete(n) < 14 && n + 2 <= M.n) n += 2; var sv = false;
    if (S().q !== 5) { var wc = crete(n), cote = R && R.n === n ? (R.u > modele(n)[1] ? -1 : 1) : (n % 4 ? 1 : -1); u = modele(n)[1] + cote * max(1, (REG.CASSE - wc) / REG.PELE + 2); if (wc < 74 && wc > 12 && abs(u) < 60) { q = etat(n, u); var a = q.L * .55, x = bordX(u) - wc + a, y = MER + .06 + q.H * forme(q, a), yw = -PI / 2 - cote * .85; sv = true; G.sp.position.set(x, y, u + REG.Z); G.sp.rotation.set(0, yw, cote * .25, 'YXZ'); G.surfeur.position.set(x, y + .06, u + REG.Z); G.surfeur.rotation.set(0, yw + 1.3, 0); var ud = G.surfeur.userData; ud.armL.rotation.z = -1.3 + sin(M.t * 4) * .15; ud.armR.rotation.z = 1.3 + sin(M.t * 4) * .15; ud.legL.rotation.z = -.35; ud.legR.rotation.z = .35; } }
    G.sp.visible = G.surfeur.visible = sv;
    for (i = 0; i < etoiles.length; i++) { var e = etoiles[i]; if (!R || e.pris) { e.g.visible = false; continue; } u = modele(R.n)[1] + (i % 2 ? 1 : -1) * (15 + (i >> 1) * 10); q = etat(R.n, u); e.u = u; e.a = q.L * .55; var ok = abs(u) < 66 && q.phi < 3 && q.H > .8 && abs(u - R.u) < 60 && !(M.tu > .15 && abs(cam.z - u - REG.Z) < 6); e.g.visible = ok; if (ok) { e.g.position.set(bordX(u) - q.wc + e.a, MER + 1 + q.H * forme(q, e.a), u + REG.Z); e.g.rotation.y = M.t * 3 + i; } }
    G.dau.visible = !!M.remorque; if (M.remorque) { var t = M.remorque.t, d = G.dau; d.position.set(B.pos.x + sin(B.yaw) * -3.4, B.pos.y + .1 + sin(t * 6) * .55, B.pos.z - cos(B.yaw) * 3.4); d.rotation.set(cos(t * 6) * .45, B.yaw, 0, 'YXZ'); d.userData.q.rotation.x = sin(t * 12) * .5; }
    // l'eau qui explose là où la lèvre tombe
    if (game.effects.puff && (M.emb = (M.emb || 0) - dt) < 0) { M.emb = tel ? .16 : .07; n = M.n - bas(Math.random() * 3); wc = crete(n); if (wc < REG.CASSE - 4 && wc > 8) { u = modele(n)[1] + (Math.random() < .5 ? -1 : 1) * (REG.CASSE - wc - 5 - Math.random() * 8) / REG.PELE; q = etat(n, u); if (q.H > .8 && hyp(cam.x - (bordX(u) - wc), cam.z - u - REG.Z) < 75) game.effects.puff(M.v3.set(bordX(u) - wc + q.L * .85, MER + q.H * .35, u + REG.Z), { n: tel ? 1 : 2, color: 0xf6fdff, size: .55 + q.H * .12, grow: 1.7, life: .9, rise: 1.6 + q.H * .4, spread: 1.5, alpha: .5 }); } }
    if (M.n !== M.nb && crete(M.n - 1) < REG.CASSE) { M.nb = M.n; d = hyp(p.x + 340, p.z - REG.Z); if (d < 110) O.son('wave', { vol: .5 * (1 - d / 120), pitch: .7 }); }
    // un nageur est poussé vers la plage par la mousse
    if (!game.player.vehicle && O.dansEau) { var hn = hauteur(p.x, p.z); if (hn > .6) { game.player.vel.x += 9 * dt; if (p.y < MER - .3) game.player.vel.y += 6 * dt; } }
  }
  function maj(dt) {
    var pl = game.player, p = pl.pos, pres = I.world === 'iles' && !O.dansFosse && p.y < 120 && hyp(p.x + 330, p.z - REG.Z) < REG.VOIR; if (M.txtT > 0) M.txtT = max(0, M.txtT - dt);
    if (M.fete && !R && !B.air && !(B.chute > 0) && I.mode === 'playing') { var fe = M.fete; M.fete = null; fe(); }
    if (!pres) { if (M.pres !== false) { M.pres = false; dessinerVagues(false); if (G.g) { G.g.visible = false; [G.dau, G.sp, G.surfeur].forEach(function (o) { o.visible = false; }); etoiles.forEach(function (e) { e.g.visible = false; }); } if (M.bras) M.bras.visible = false; if (B.flotte && pl.vehicle !== B) ranger(); M.porte = null; hud(); } return; }
    if (!M.pres) { M.pres = true; if (!G.g) plage(); G.g.visible = true; }
    M.t += dt; M.n = numero(M.t); var s = S(), mon = pl.vehicle === B;
    if (s.q === 5 && (M.geante == null || crete(M.geante) < 4) && mon && !R && !M.remorque && etatW() > 70) { M.geante = M.n + 1; dire('🌊 La GÉANTE arrive ! Attends-la au large', 6); }
    if (s.q === 1 && !s.et0) s.et0 = 0;
    var sous = game.camera.position.y < MER - .2; dessinerVagues(!sous || hauteur(game.camera.position.x, game.camera.position.z) < .1);
    vivant(dt, p); G.rat.forEach(function (r) { r.g.visible = (r.i !== 9 || s.q > 5) && !((M.porte === r.i || B.flotte && B.coul === r.i)); });
    // le râtelier
    if (!pl.vehicle && I.mode === 'playing' && !(game.vehicles.nearest && game.vehicles.nearest())) {
      var dr = abs(p.x - RAT.x) < 2.6 && p.z > RAT.z - 1.4 && p.z < RAT.z + 6.4 && abs(p.y - 22) < 2.5;
      if (dr) { if (M.porte != null) { if (O.pressE('reposer la planche')) { M.porte = null; O.son('pickup'); } } else { var b = null; G.rat.forEach(function (r) { if (r.g.visible && (!b || abs(r.z - p.z) < abs(b.z - p.z))) b = r; }); if (b && O.pressE('prendre ' + (b.i === 9 ? 'la planche en OR 🏆' : 'cette planche de surf 🏄'))) { couleur(b.i); if (B.flotte) ranger(); M.porte = b.i; if (!s.q) s.q = 1; O.son('pickup'); O.eclat(RAT.x, 23.2, b.z, [0xffffff, 0x7fe0ff], 14); } } }
      if (M.porte != null && O.dansEau && abs(p.z - REG.Z) < REG.DEMI) { var w = bordX(p.z - REG.Z) - p.x; if (w > .8 && w < 60) embarquer(min(p.x, bordX(p.z - REG.Z) - 2), p.z); }
    }
    if (B.flotte && !mon && hyp(p.x - B.pos.x, p.z - B.pos.z) > 45) { ranger(); dire('Ta planche est rentrée toute seule au râtelier', 3); }
    // la planche sous le bras
    if (M.bras) { var bv = M.bras.visible = M.porte != null && !pl.vehicle && pl.view !== 'first'; if (bv) { var mp = pl.model.position, yw = pl.model.rotation.y; M.bras.position.set(mp.x - cos(yw) * .46, mp.y + .92, mp.z + sin(yw) * .46); M.bras.rotation.set(.06, yw, PI / 2 - .12, 'YXZ'); } }
    hud();
  }

  if (OC.voyages && OC.voyages.L) OC.voyages.L.push({ id: 'surf', ico: '🏄', nom: 'La Côte des Vagues', x: -304, z: 5, r: 34, at: [-299.5, 22, 14.5], yaw: PI / 2 });
  var mod = OC.module({
    id: 'surf',
    etat: function () { return { q: 0, et: 0, et0: 0, fig: 0, rec: 0, vagues: 0 }; },
    init: function (o) { O = o; K = o.K; I = o.I; game = o.game; tel = document.documentElement.classList.contains('touch'); M.v3 = new K.V3(); M.c1 = new K.V3(); M.c2 = new K.V3(); relever(); creerPlanche(); },
    update: function (dt) { if (B) maj(dt); }
  });
  window.MCSurf = { REG: REG, M: M, mod: mod, etat: etat, hauteur: hauteur, crete: crete, bordX: bordX, get R() { return R; }, get B() { return B; }, prendre: function (i) { couleur(i || 0); M.porte = i || 0; }, embarquer: function (x, z) { couleur(B.coul == null ? 0 : B.coul); embarquer(x, z); } };
})();
