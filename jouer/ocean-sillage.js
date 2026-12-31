/* MEGA CHOOPS - Le Grand Océan : LE SILLAGE ET LE RESSAC (décembre 2026)
   Demandes d'Edouard : « la traînée des bateaux assez réaliste, dans l'eau, avec des vagues », « des petites vagues là où l'eau tape la terre »,
   « certains bateaux sont un peu transparents ».
   - le sillage : un ruban d'eau qui suit le vrai trajet du bateau (il tourne avec lui) : deux vagues qui s'ouvrent en V derrière l'étrave,
     des vaguelettes le long du V, l'eau blanche de l'hélice au milieu, qui se troue et disparaît en 9 secondes ; embruns à l'étrave ;
   - le ressac : sur le sable plat, la vague monte, laisse sa dentelle d'écume, redescend, et le sable reste mouillé ;
     contre les rochers et les quais, une gerbe de temps en temps ;
   - les couvercles : dans une barque, la mer n'est plus dessinée par-dessus le plancher.
   Les vagues elles-mêmes sont dans ocean-eau.js (fonction rivage), ce fichier en reprend le programme et les couleurs.
   Rien ne change pour le jeu : flottaison, vitesse, collisions. MCSillage.REG.ACTIF = false = l'ancien V blanc. */
(function () {
  'use strict';
  var OC = window.MCOcean, EAU = window.MCEau; if (!OC || !OC.module || !EAU) return;
  var REG = {
    ACTIF: true,
    VIE: 9,             // secondes avant que le sillage disparaisse
    HAUT: .46,          // hauteur des deux vagues du V (m)
    BATEAUX: 3, BATEAUX_TEL: 1,   // sillages dessinés en même temps
    RESSAC: true,       // la vague qui monte sur le sable
    GERBES: 1,          // embruns contre les rochers (0 = non)
    COUVERCLES: true
  };
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, min = Math.min, max = Math.max, abs = Math.abs, MER = OC.MER;
  var S = window.MCSillage = { REG: REG, pret: false }, K, O, game, U, Sh, tel, R = [], NL, NC, ress = null, GER = { t: 1 }, V3 = null, panne = false;

  // =====================================================================================
  //  1. LE SILLAGE : un ruban de NL rangées (l'étrave d'abord) et NC colonnes
  // =====================================================================================
  // relief : q.x = écart au milieu, q.y = chemin parcouru par la vague ; v = [vitesse 0..1, demi-largeur du bateau, âge, distance depuis l'étrave]
  var RELIEF = [
    'float bras(float d,float w){return w*smoothstep(-.6,2.6,d)+.30*max(d-1.,0.)*(1.-.30*smoothstep(12.,60.,d));}',
    'float relief(vec2 q,vec4 v){float ax=abs(q.x),h=bras(q.y,v.y),la=.42+.055*min(q.y,40.),k=(ax-h)/la;float am=uHt*v.x*exp(-q.y*.040)*exp(-v.z*.16)*smoothstep(-.4,1.2,q.y);',
    'float cr=exp(-k*k)*(.72+.28*sin((q.y*.80+ax*1.15)*1.75))-.42*exp(-(k+1.5)*(k+1.5)*.8);',                      // la crête du bras et le creux juste derrière
    'float pl=sin((q.y*.62+ax*.95)*2.6)*exp(-(k+1.1)*(k+1.1)*.35)*.20;',                                             // les vaguelettes en plumes le long du V
    'float tr=sin(q.y*1.02-.35*ax)*.16*(1.-smoothstep(h*.3,h*.95,ax))*smoothstep(3.,8.,q.y);',                      // les vagues en travers, au milieu
    'return am*(cr+pl+tr);}'
  ].join('\n');
  function fabriquer() {
    var g = new K.Geo(), n = NL * NC, P = new Float32Array(n * 3), X = [], i, j; for (i = 0; i < NL; i++) for (j = 0; j < NC; j++) { var t = j / (NC - 1) * 2 - 1; P[(i * NC + j) * 3] = t * (.55 + .45 * t * t); }
    for (i = 0; i < NL - 1; i++) for (j = 0; j < NC - 1; j++) { var a = i * NC + j; X.push(a, a + NC, a + 1, a + 1, a + NC, a + NC + 1); }
    var at = function (nom) { var q = new K.Attr(new Float32Array(n * 4), 4); q.usage = 35048; g.setAttribute(nom, q); return q; };
    g.setAttribute('position', new K.Attr(P, 3)); var A = at('aA'), B = at('aB'); g.setIndex(X);
    var m = new K.Mesh(g, S.mat); m.frustumCulled = false; m.renderOrder = 3; m.visible = false; m.name = 'sillage'; O.racine.add(m); return { m: m, A: A, B: B, v: null, pts: [], dern: 0 };
  }
  function matiere() {
    var un = {}, k; for (k in U) Object.defineProperty(un, k, { enumerable: true, value: U[k], writable: true }); un.uHt = { value: REG.HAUT }; un.uCam = { value: new K.V3() }; S.uCam = un.uCam;
    var nr = EAU.M.ro.length;
    return new Sh({
      uniforms: un, defines: { NR: nr }, transparent: true, depthWrite: false, side: 2, premultipliedAlpha: true, fog: false,
      vertexShader: ['precision highp float;', EAU.ENTETE, 'attribute vec4 aA,aB;uniform float uHt;uniform vec3 uCam;varying vec3 vR;varying float vF;varying vec2 vQ;varying vec4 vV;varying vec2 vD;varying float vG;', RELIEF,
        'void main(){float d=aB.x,la=.42+.055*min(d,40.),h=bras(d,aB.z)+la*2.6;vec2 di=aA.zw,sd=vec2(-di.y,di.x);vQ=vec2(position.x*h,d);vV=vec4(aB.w,aB.z,aB.y,d);vD=di;vG=1.-smoothstep(.86,1.,abs(position.x));',
        'vec2 r=aA.xy-uCam.xz+sd*vQ.x;vec4 c=carte(r);float l=length(r),k=(1.-smoothstep(36.,60.,l))*smoothstep(1.5,13.,c.g*32.)*step(.5,c.b);vec4 s=sin(uKx*r.x+uKz*r.y+uPh);',
        'float y=k*(uHou*(dot(s,uAm)-1.)+.14)+relief(vQ,vV);vR=vec3(r.x,y+uMer-uCam.y,r.y);vec4 m=viewMatrix*vec4(vR+uCam,1.);vF=-m.z;gl_Position=projectionMatrix*m;}'].join('\n'),
      fragmentShader: ['precision highp float;', EAU.PIX, 'uniform vec3 uCb,uCc,uCm,uCp,uCg;uniform vec4 uReg;uniform float uHt;varying vec2 vQ;varying vec4 vV;varying vec2 vD;varying float vG;', RELIEF,
        'void main(){float di=length(vR);vec3 V=-vR/di;vec2 r=vR.xz;vec4 ca=carte(r);if(ca.b<.45)discard;float pr=ca.r*21.;',
        // la pente du relief, remise dans le sens du monde, plus les rides fines de la mer
        'float e=.10,h0=relief(vQ,vV),hx=(relief(vQ+vec2(e,0.),vV)-h0)/e,hy=(relief(vQ+vec2(0.,e),vV)-h0)/e;vec2 sd=vec2(-vD.y,vD.x),pe=sd*hx-vD*hy;',
        'vec4 b=couche(r,uM2,uO12.zw);float ax=abs(vQ.x),h=bras(vV.w,vV.y),la=.42+.055*min(vV.w,40.),k=(ax-h)/la,vie=1.-smoothstep(5.5,' + REG.VIE.toFixed(1) + ',vV.z);float pente=length(pe);vec2 pt=pe+b.xy*.24;vec3 N=normalize(vec3(-pt.x,1.,-pt.y));',
        // l'eau : couleur du fond, plus claire quand la vague se lève, reflet du ciel, soleil
        'vec3 eau=mix(uCb,uCc,smoothstep(.4,2.6,pr));eau=mix(eau,uCm,smoothstep(2.,8.5,pr));eau=mix(eau,uCp,smoothstep(7.,17.,pr));eau=mix(eau,uCg,uGris*.75);eau=mix(eau,uCc,clamp(h0*2.2,0.,.6));eau*=1.+clamp(h0*1.6,-.30,.35);',
        'vec3 L=uSunD;vec3 co=eau*uLum*(.42+.80*clamp(dot(N,L),0.,1.));float nv=clamp(dot(N,V),0.,1.),F=.02+.80*pow(1.-nv,5.);vec3 Rf=reflect(-V,N);Rf.y=abs(Rf.y);vec3 re=ciel(normalize(Rf+vec3(0.,.04,0.)));float nh=max(dot(N,normalize(V+L)),0.);vec3 so=uSunC*min((pow(nh,520.)*4.+pow(nh,60.)*.09)*uReg.z*(1.-uGris*.9),7.);',
        'float al=clamp(pente*3.6+abs(h0)*2.2,0.,.92)*vG*vie;vec3 c=(co*(1.-F)+re*F+so)*al;',
        // la mousse : l'eau brassée derrière la coque, la crête du V, le bouillon de l'étrave
        'float w=vV.y*(.95+.030*min(vV.w,50.)),mi=1.-smoothstep(w*.55,w*1.25,ax+(b.z-.5)*.7);float ar=smoothstep(vV.y*2.,vV.y*4.,vV.w);float fc=mi*ar*vV.x*(.52+.85*texture2D(uBruit,r*.052+uFixe.xy*0.+vec2(vQ.y*.004)).b)*exp(-vV.z*.36);',
        'float bo=exp(-(ax-w*1.02)*(ax-w*1.02)*3.)*ar*vV.x*.8*exp(-vV.z*.42);float fb=exp(-(k-.15)*(k-.15)*1.5)*vV.x*(1.15*exp(-vV.w*.085)+.45*exp(-vV.z*.5))*(.55+.45*sin((vQ.y*.80+ax*1.15)*1.75));float et=exp(-k*k*.7)*vV.x*1.3*(1.-smoothstep(1.,5.,vV.w));',
        'float f=clamp(max(max(fc,bo),max(fb,et)),0.,1.)*vie*vG;float mo=f>.02?mousse(r,f):0.;mo+=.30*mi*ar*vV.x*exp(-vV.z*.55)*vie;float gr=texture2D(uBruit,r*.33+uFixe.xy*0.+vec2(vQ.y,vQ.x)*.05).b*1.2+.3;mo=clamp(mo*(.70+.45*gr),0.,.90);',
        'vec3 mc=uLum*vec3(.60,.68,.72)*(.50+.34*clamp(dot(N,L),0.,1.)+.40*b.z*gr)+uCc*uNuit*uReg.w*vec3(.15,.75,1.);c=mix(c,mc,mo);al=mix(al,1.,mo);',
        'float fo=smoothstep(uFn,uFf,vF);c*=1.-fo;al*=1.-fo;if(al<.004)discard;gl_FragColor=vec4(c,al);}'].join('\n')
    });
  }
  // un bateau qui avance laisse des points derrière lui
  function suivre(r, v, dt) {
    var d = v.d || {}, L = d.long || 5, w = (d.large || 2) * .5, fx = -sin(v.yaw), fz = -cos(v.yaw), bx = v.pos.x + fx * L * .47, bz = v.pos.z + fz * L * .47, vf = max(0, v.vel.x * fx + v.vel.z * fz), P = r.pts, i, j, p;
    for (i = 0; i < P.length; i++) P[i].t += dt; while (P.length && P[P.length - 1].t > REG.VIE) P.pop();
    var p0 = P[0]; if (p0 && hyp(p0.x - bx, p0.z - bz) > 9) { P.length = 0; p0 = null; }
    var fo = min(1, max(0, vf - 1) / 11), pas = max(.5, vf * REG.VIE / (NL - 3));
    if (vf > 1 && (!p0 || hyp(p0.x - bx, p0.z - bz) > pas)) { P.unshift({ x: bx, z: bz, dx: fx, dz: fz, t: 0, f: fo, v: vf }); if (P.length > NL - 1) P.length = NL - 1; }
    if (P.length < 2) { r.m.visible = false; return; }
    r.m.visible = true; var A = r.A.array, B = r.B.array, s = 0, lx = bx, lz = bz, n = P.length;
    for (i = 0; i < NL; i++) {
      p = i === 0 ? { x: bx, z: bz, dx: fx, dz: fz, t: 0, f: vf > 1 ? fo : 0 } : P[min(i - 1, n - 1)]; s += hyp(p.x - lx, p.z - lz); lx = p.x; lz = p.z;
      var a = i > 0 && i - 1 >= n ? 99 : p.t, q = i * NC * 4;
      for (j = 0; j < NC; j++, q += 4) { A[q] = p.x; A[q + 1] = p.z; A[q + 2] = p.dx; A[q + 3] = p.dz; B[q] = s; B[q + 1] = a; B[q + 2] = w; B[q + 3] = p.f; }
    }
    r.A.needsUpdate = r.B.needsUpdate = true;
    // les gouttes : deux gerbes fines à l'étrave
    if (vf > 5 && game.effects.puff && (r.e = (r.e || 0) - dt) < 0) {
      r.e = tel ? .09 : .045; var c = Math.random() < .5 ? -1 : 1, sx = -fz * c, sz = fx * c, u = .1 + Math.random() * .25;
      V3.set(bx - fx * L * u + sx * w * (.3 + u * 2.), MER + .22, bz - fz * L * u + sz * w * (.3 + u * 2.));
      game.effects.puff(V3, { n: 1, color: 0xf4fcff, size: .16 + fo * .2, grow: 1.1 + fo, life: .38 + fo * .3, rise: 1 + fo * 2.2, spread: .35, alpha: .38, vel: new K.V3(sx * (1.5 + 2.5 * fo) + fx * vf * .45, 0, sz * (1.5 + 2.5 * fo) + fz * vf * .45) });
    }
  }
  // pour un grand navire qui n'est pas un véhicule (pirates, navire militaire) : à appeler à chaque image avec sa place, son cap et sa vitesse
  var NAV = {};
  S.navire = function (id, modele, x, z, yaw, vitesse, long, large) {
    var n = NAV[id] || (NAV[id] = { marin: true, pos: { x: 0, y: MER, z: 0 }, vel: { x: 0, z: 0 }, d: {} });
    n.model = modele; n.pos.x = x; n.pos.z = z; n.yaw = yaw; n.speed = abs(vitesse); n.vel.x = -sin(yaw) * vitesse; n.vel.z = -cos(yaw) * vitesse; n.d.long = long; n.d.large = large; n.vu = 2;
  };
  function sillages(dt) {
    var L = game.vehicles.list; for (var id in NAV) if (NAV[id].vu-- > 0) L = L.concat(NAV[id]); else NAV[id].speed = NAV[id].vel.x = NAV[id].vel.z = 0; var c = game.camera.position, i, j, v, r, libre;
    for (i = 0; i < R.length; i++) { r = R[i]; if (r.v && !r.pts.length && r.v.speed < 1) { r.v = null; r.m.visible = false; } }
    for (i = 0; i < L.length; i++) {
      v = L[i]; if (!v.marin || !v.vel || v.speed < 1.2 || !v.model.visible || abs(v.pos.y - MER) > 1.2) continue; if (game.player.vehicle !== v && hyp(v.pos.x - c.x, v.pos.z - c.z) > 140) continue;
      libre = null; for (j = 0; j < R.length; j++) { if (R[j].v === v) { libre = 0; break; } if (!R[j].v && !libre) libre = R[j]; }
      if (libre === null && game.player.vehicle === v) libre = R[0]; if (libre) { libre.v = v; libre.pts.length = 0; }
    }
    for (i = 0; i < R.length; i++) if (R[i].v) suivre(R[i], R[i].v, dt);
  }

  // =====================================================================================
  //  2. LE RESSAC : une feuille posée juste au-dessus du sable plat, dessinée seulement là où la vague monte
  // =====================================================================================
  function ressac() {
    var g = new K.Geo(), d = 95; g.setAttribute('position', new K.Attr([-d, 0, -d, -d, 0, d, d, 0, -d, d, 0, d], 3)); g.setIndex([0, 1, 2, 2, 1, 3]);
    var m = new K.Mesh(g, new Sh({
      uniforms: Object.assign({ uCam: S.uCam }, U), defines: { NR: EAU.M.ro.length }, transparent: true, depthWrite: false, premultipliedAlpha: true, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'precision highp float;uniform vec3 uCam;varying vec3 vR;varying float vF;void main(){vR=vec3(position.x,22.02-uCam.y,position.z);vec4 m=viewMatrix*vec4(vR+uCam,1.);vF=-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: ['precision highp float;', EAU.PIX, 'uniform sampler2D uSol;uniform vec3 uCb,uCc;uniform vec4 uReg;',
        'void main(){vec2 r=vR.xz;vec2 a=(r+uFen.xy)*uFen.z;if(max(abs(a.x-.5),abs(a.y-.5))>.49)discard;vec4 s=texture2D(uSol,a);float x=s.r*8.-.5;if(s.g<.55||x<-.12||x>3.6)discard;if(texture2D(uCar,a).b>.52)discard;',
        'float n=texture2D(uBruit,r*.021+uFixe.xy).b,n2=texture2D(uBruit,r*.11+uFixe.xy*5.).b;float ph=uRiv.x+n*1.5-.5,t=fract(ph),i=floor(ph);float f=.35+.65*smoothstep(.36,.60,texture2D(uBruit,r*.021+uFixe.xy+vec2(i*.37,i*.61)).b);',
        // la vague monte vite, ralentit, puis redescend
        'float M=(1.1+1.5*n2)*f*min(1.3,uRiv.y);float mt=t<.30?sin(t/.30*1.5708):pow(max(0.,1.-(t-.30)/.62),1.25);float x1=M*mt+(n2-.5)*.25;',
        'float di=length(vR),loin=1.-smoothstep(60.,92.,di),bord=smoothstep(.55,.8,s.g);float film=(1.-smoothstep(x1-.10,x1,x))*step(.02,mt);float fr=exp(-pow((x-x1+.10)/(.10+.10*t),2.))*(1.-smoothstep(.55,.95,t));',
        'float den=film*(t<.3?.72:.72*(1.-(t-.3)/.7))*smoothstep(-.4,.5,x1-x);float mo=mousse(r,clamp(max(fr*1.05,den*.85),0.,1.))*step(.02,max(fr,den));',
        // le sable mouillé garde la trace de la plus haute vague ; il brille un peu quand l'eau vient de partir
        'float mou=(1.-smoothstep(1.3,2.9,x+(n2-.5)*1.4))*.44*smoothstep(.85,1.15,x);vec3 V=-vR/di;vec4 b=couche(r,uM2,uO12.zw);vec3 N=normalize(vec3(-b.x*.12,1.,-b.y*.12));float F=.03+.75*pow(1.-clamp(dot(N,V),0.,1.),5.);vec3 Rf=reflect(-V,N);vec3 re=ciel(normalize(vec3(Rf.x,abs(Rf.y)+.04,Rf.z)));',
        'float nh=max(dot(N,normalize(V+uSunD)),0.);float hum=max(film,mou*2.2*(1.-t*.7));vec3 c=vec3(0.);float al=mou;c+=re*F*hum*.8;al=mix(al,1.,F*hum*.8);',
        'float ea=film*.34;c=mix(c,mix(uCb,uCc,.25)*uLum*.95,ea);al=mix(al,1.,ea);c+=uSunC*pow(nh,420.)*2.2*film*uReg.z*(1.-uGris);',
        'vec3 mc=uLum*vec3(.65,.72,.75)*(.64+.40*b.z)+uCc*uNuit*uReg.w*vec3(.15,.75,1.);c=mix(c,mc,mo*.95);al=mix(al,1.,mo*.95);float fo=(1.-smoothstep(uFn,uFf,vF))*loin*bord;gl_FragColor=vec4(c*fo,al*fo);}'].join('\n')
    }));
    m.frustumCulled = false; m.renderOrder = 3; m.name = 'ressac'; m.onBeforeRender = cadre; O.racine.add(m); return m;
  }
  function cadre(r, sc, cam) { S.uCam.value.setFromMatrixPosition(cam.matrixWorld); }

  // =====================================================================================
  //  3. LES GERBES contre les rochers, les quais et les falaises
  // =====================================================================================
  function gerbes(dt) {
    if (!REG.GERBES || !game.effects.puff || (GER.t -= dt) > 0) return; GER.t = (tel ? .5 : .2) / REG.GERBES; var F = EAU.M.F, c = game.camera.position; if (!F.pretes || !F.s || F.e >= 0) return;
    for (var k = 0; k < 26; k++) {
      var a = Math.random() * 6.283, d = 5 + Math.random() * 38, i = Math.floor(c.x + cos(a) * d - F.x0), j = Math.floor(c.z + sin(a) * d - F.z0), n = F.n, q = j * n + i, x, z; if (i < 2 || j < 2 || i > n - 3 || j > n - 3 || !F.w[q]) continue;
      var D = [[1, 0], [-1, 0], [0, 1], [0, -1]], g = null; for (var o = 0; o < 4; o++) { var q2 = q + D[o][0] + D[o][1] * n; if (!F.w[q2] && !F.s[q2]) g = D[o]; } if (!g) continue;
      x = F.x0 + i + .5; z = F.z0 + j + .5; if (!O.W.solid(x + g[0], MER + .9, z + g[1])) continue;                                             // un vrai mur au-dessus de l'eau
      var fo = .5 + .5 * Math.random() + .6 * U.uVent.value; V3.set(x + g[0] * .3, MER + .1, z + g[1] * .3);
      game.effects.puff(V3, { n: tel ? 2 : 4, color: 0xf2fbff, size: .3 * fo, grow: 1.5, life: .75, rise: 2.4 * fo, spread: .9, alpha: .6, vel: new K.V3(-g[0] * .9, 0, -g[1] * .9) }); return;
    }
  }

  // =====================================================================================
  //  4. LES COUVERCLES : une plaque invisible au ras du bord, qui empêche seulement la mer de se dessiner dans la barque
  // =====================================================================================
  function couvercle(pts, y, parent) {   // pts : [z, demi-largeur]
    var P = [], X = [], i; pts.forEach(function (p) { P.push(-p[1], y, p[0], p[1], y, p[0]); }); for (i = 0; i < pts.length - 1; i++) X.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3);
    var g = new K.Geo(); g.setAttribute('position', new K.Attr(P, 3)); g.setAttribute('normal', new K.Attr(P.map(function (v, k) { return k % 3 === 1 ? 1 : 0; }), 3)); g.setIndex(X);
    if (!S.matC) { S.matC = new K.Basic({ side: 2, transparent: true }); S.matC.colorWrite = false; }
    var m = new K.Mesh(g, S.matC); m.renderOrder = 1; m.userData.mcReal = 1; m.name = 'couvercle'; parent.add(m); return m;
  }
  var BARQUE = [[-2.95, .05], [-2.6, .36], [-2.1, .55], [-1.4, .72], [-.4, .86], [.6, .88], [1.5, .84], [2.1, .8]], COURSE = [[-.2, .62], [1.9, .62]], VILLE = [[-1.6, .66], [1.45, .66]];
  function couvrir(v) {
    if (v.mcCouv || !v.marin || !v.model) return; v.mcCouv = 1; var t = v.d && v.d.type || '', k = v.kind;
    if (k === 'bat-ville') couvercle(VILLE, .32, v.model); else if (/^(barque|canot|canotpa|chaloupe)$/.test(t)) couvercle(BARQUE, .5, v.model); else if (/^course/.test(t)) couvercle(COURSE, .42, v.model);
  }
  // les barques amarrées du port de la ville (décor fixe, mêmes places que dans ocean-ville.js)
  function barquesVille() { [[-416, -311.8, .2], [-421, -306.2, Math.PI + .1], [-417, -299.8, 0], [-423, -294, Math.PI], [-418, -282, Math.PI / 2], [-436, -276, .8]].forEach(function (q) { var g = new K.Group(); g.position.set(q[0], 21.8, q[1]); g.rotation.y = q[2]; couvercle(VILLE, .38, g); O.racine.add(g); }); }

  // =====================================================================================
  var vus = 0;
  function preparer() {
    if (S.pret || !REG.ACTIF || !EAU.pret || !EAU.U) return; U = EAU.U; Sh = EAU.M.dessus.constructor; tel = document.documentElement.classList.contains('touch'); NL = tel ? 48 : 76; NC = tel ? 21 : 35; V3 = new K.V3();
    S.mat = matiere(); for (var i = 0; i < (tel ? REG.BATEAUX_TEL : REG.BATEAUX); i++) { R.push(fabriquer()); R[i].m.onBeforeRender = cadre; } if (REG.RESSAC) ress = ressac(); if (REG.COUVERCLES) barquesVille(); S.R = R; S.ressac = ress; S.pret = true;
  }
  OC.module({
    id: 'sillage',
    init: function (o) { O = o; K = o.K; game = o.game; if (game.low) return; try { preparer(); } catch (e) { panne = true; console.error('sillage', e); } },
    update: function (dt) {
      if (panne || !game || game.low) return; if (!S.pret) { try { preparer(); } catch (e) { panne = true; console.error('sillage', e); } return; }
      var ici = O.I.world === 'iles' && !O.dansFosse && EAU.pret, sous = game.camera.position.y < MER; S.uCam.value.copy(game.camera.position); if (ress) ress.visible = ici && !sous && game.camera.position.y < 75;
      var L = game.vehicles.list; if (REG.COUVERCLES && L.length !== vus) { vus = L.length; L.forEach(couvrir); }
      if (!ici) { R.forEach(function (r) { r.m.visible = false; r.v = null; r.pts.length = 0; }); return; }
      sillages(min(dt, .1)); if (sous) R.forEach(function (r) { r.m.visible = false; }); else gerbes(dt);
    }
  });
})();
