/* MEGA CHOOPS - graphismes « Aventure » (proposition du 31 décembre 2026)
   Accorde le jeu aux nouveaux héros : lumière chaude de fin de journée, brume, grands nuages, falaises moussues, lierre, matières usées.
   Se pose par-dessus les Blocs HD (jouer/blocs-hd.js lit window.MCAventure). Change seulement l'image : ni règles, ni sauvegarde.
   Une seule clé à lui, « mc-aventure » (0 = coupé), ou ?av=0 dans l'adresse. */
(function () {
  'use strict';
  var CLE = 'mc-aventure', actif = true, m = /[?&]av=([01])/.exec(location.search);
  if (m) actif = m[1] === '1'; else try { actif = localStorage.getItem(CLE) !== '0'; } catch (e) {}
  if (/[?&](low=1|hd=0)/.test(location.search)) actif = false;
  var A = window.MCAventure = { actif: actif };
  // change de style : garde la partie, puis recharge la page (les matières se préparent au chargement)
  A.basculer = function (g) {
    try { localStorage.setItem(CLE, actif ? '0' : '1'); } catch (e) {}
    try { if (g && g.saver && !g.saver.blocked) g.saver.save(); } catch (e) {}
    var u = location.href.replace(/([?&])av=[01]&?/, '$1').replace(/[?&](?=#|$)/, '');
    if (u === location.href) location.reload(); else location.href = u;
  };
  var bouton = function (g) {
    var carte = document.querySelector('#pause .card'); if (!carte) return;
    var b = document.createElement('button'); b.className = 'btn alt'; b.textContent = actif ? '🌅 Style : Aventure' : '🌅 Style : d\'avant';
    b.addEventListener('click', function () { b.disabled = true; A.basculer(g); }); carte.appendChild(b);
  };
  if (!actif) { if (!/[?&](low=1|hd=0)/.test(location.search)) A.jeu = bouton; return; }
  var tel = function () { return document.documentElement.classList.contains('touch'); };

  /* ---------- matières des blocs (même langage que T dans blocs-hd.js) ---------- */
  A.outils = [
    // roche de falaise : couches, fissures, ocre et gris
    'vec3 falaise(vec2 u){vec2 w=u+.12*vec2(n(u,3.),n(u+.7,3.));float a=fb(u,4.),s=fb2(u+vec2(0.,.05*sin(u.x*6.2832)),vec2(1.,7.));vec2 v=vo(w,2.),v2=vo(w+.4,7.);float cr=smoothstep(0.,.10,v.x),f2=smoothstep(0.,.06,v2.x);' +
      'vec3 k=mix(vec3(.175,.150,.128),vec3(.400,.318,.225),smoothstep(.25,.72,s*.7+.3*v.y));k=mix(k,vec3(.30,.30,.285),smoothstep(.5,.8,n(u,3.))*.55);h=.095*cr+.055*a+.05*s+.014*f2;r=.88;return k*(.55+.72*a)*mix(.40,1.,cr)*mix(.82,1.,f2);}',
    'vec3 vieux(vec3 k,vec2 u){float g=dot(k,vec3(.35,.5,.15));float t=smoothstep(.40,.72,fb(u+.3,3.));return mix(k,vec3(g)*vec3(1.10,1.02,.90),.30+.35*t)*(.86+.22*n(u,17.));}'
  ].join('\n');
  A.dessins = {
    grassTop: 'vec2 g=herbe(u);float l=fb(u,1.);c=mix(vec3(.050,.105,.016),vec3(.245,.370,.060),smoothstep(.05,.95,g.x));c*=.74+.52*g.y;c=mix(c,vec3(.44,.38,.13)*(.45+g.x*.65),smoothstep(.62,.95,g.y)*.55);h=.10*g.x;r=.88;',
    grassSide: 'c=terre(u)*vec3(1.05,1.,.95);float y=fract(u.y);float d=.58+.20*n2(u,vec2(5.,1.))+.16*n2(u,vec2(17.,1.))-.05;float b=n2(u,vec2(24.,3.)),b2=n2(u,vec2(47.,5.));float s=smoothstep(d-.012,d+.012,y);c*=1.-.5*smoothstep(d-.18,d,y)*(1.-s);vec3 k=mix(vec3(.042,.088,.014),vec3(.225,.290,.056),smoothstep(.15,.85,b*.6+b2*.4))*(.70+.45*smoothstep(d,1.,y));c=mix(c,k,s);h=mix(h,.09+.05*b+.02*b2,s);r=mix(r,.86,s);',
    stone: 'c=falaise(u);',
    mossStone: 'c=falaise(u);float s=smoothstep(.40,.56,fb(u,2.)+.12*(n(u,24.)-.5));vec2 g=herbe(u);c=mix(c,mix(vec3(.040,.075,.014),vec3(.190,.245,.050),g.x)*(.7+.5*g.y),s);h=mix(h,.10+.05*g.x,s);r=mix(r,.94,s);',
    iron: 'c=falaise(u)*.85;vec2 v=vo(u+.05*n(u,8.),5.);float o=step(.76,v.y)*smoothstep(.06,.2,v.x);c=mix(c,vec3(.66,.36,.18)*(.7+.5*fb(u,14.)),o);m=o*.85;r=mix(r,.34,o);h+=.05*o;',
    leaves: 'vec3 f=feuil(u,4.,1.30);c=mix(vec3(.016,.030,.008),mix(vec3(.060,.112,.018),vec3(.265,.300,.055),f.y*f.y),smoothstep(.08,.55,f.x));c*=.52+.62*f.x;c*=mix(.72,1.,f.z);h=.20*f.x;r=.66;',
    planks: 'c=vieux(planche(u),u)*1.04;r=min(1.,r+.16);',
    brick: 'c=mix(vec3(1.),vec3(1.18,.98,.82),.8)*vieux(pave(u,vec2(2.,4.),vec3(.60,.200,.110),vec3(.36,.315,.25),1.6),u);r=.92;',
    roof: 'vec2 p=u*vec2(4.,3.);float l=floor(p.y);p.x+=mod(l,2.)*.5;vec2 f=fract(p);vec2 i=vec2(mod(floor(p.x),8.),l);float b=h1(i+5.);float a=(f.x-.5);float bo=1.-4.*a*a;float E=smoothstep(0.,.10,f.y)*smoothstep(0.,.07,min(f.x,1.-f.x));c=mix(vec3(.56,.135,.062),vec3(.52,.185,.085),b)*(.72+.34*b)*(.72+.42*fb(u,10.))*mix(.32,1.,E);float mo=smoothstep(.60,.74,fb(u+.2,3.));c=mix(c,vec3(.115,.140,.040)*(.6+.8*n(u,30.)),mo*.8);h=.10*(1.-f.y)*E+.05*bo*E+.02*mo;r=.80;',
    concrete: 'vec3 k=beton(u)*vec3(.98,.90,.77);float h0=h;vec2 p=u*vec2(1.,2.);p.x+=mod(floor(p.y),2.)*.5;vec2 f=fract(p);float b=h1(vec2(mod(floor(p.x),2.),floor(p.y))+4.);float E=smoothstep(.0,.022,min(min(f.x,1.-f.x),min(f.y,1.-f.y)*.5)+.006*(n(u,18.)-.5));float co=smoothstep(.62,.72,fb2(u+.4,vec2(6.,1.)));c=k*(.80+.26*b)*mix(.42,1.,E)*(1.-.22*co);h=h0+.045*E;r=.92;',
    road: 'vec2 v=vo(u,26.);c=goudron(u)*vec3(1.45,1.28,1.08);float p=smoothstep(.52,.75,fb(u+.1,2.));c=mix(c,vec3(.27,.205,.135)*(.7+.5*v.y),p*.55);vec2 w=vo(u+.1*n(u,3.),1.5);float k=smoothstep(.016,.0,w.x)*smoothstep(.45,.62,n(u+.5,2.));c*=1.-.45*k;h-=.012*k;r=.94;',
    marble: 'float a=fb(u,2.);float q=fract(u.x*1.+u.y*.5+.9*a);float ve=smoothstep(.055,.0,abs(q-.5));c=vec3(.72,.655,.545)*(.80+.28*a);c=mix(c,vec3(.40,.34,.27),ve*.5*n(u,3.));float j=cadre(fract(u),.006,.022);float us=smoothstep(.55,.8,fb(u+.6,5.));c*=mix(.55,1.,j)*(1.-.22*us);h=.05*j-.02*us;r=.55;',
    sand: 'float a=fb(u,2.),b=n(u,90.);float o=sin((u.y*3.+.35*n(u,2.))*6.2832);c=vec3(.70,.515,.300)*(.78+.24*a+.10*b+.035*o);vec2 v=vo(u,9.);float g=step(.90,v.y)*smoothstep(.08,.2,v.x);c=mix(c,vec3(.42,.34,.25),g*.7);h=.022*o+.010*b+.03*a+.03*g;r=.95;',
    gold: 'c=orr(u)*vec3(.92,.86,.80);vec2 f=fract(u);float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float g=smoothstep(.04,.07,d)-smoothstep(.10,.13,d);float i=smoothstep(.25,.27,d)-smoothstep(.29,.31,d);h=.05*g-.05*i+.004*fb(u,20.);float us=smoothstep(.5,.75,fb(u+.2,4.));c*=(1.-.45*i-.25*(1.-smoothstep(0.,.05,d)))*(1.-.30*us);r+=.16*us;e=.03;'
  };
  // posé sur chaque bloc : mousse au-dessus, coulures sur les murs, poussière au pied
  A.couleur = function (tuiles) {
    var t = function (n) { return tuiles.indexOf(n); }, test = function (l) { return '(' + l.map(function (n) { return 'vL==' + t(n); }).join('||') + ')'; };
    return '{bool ro=' + test(['stone', 'mossStone', 'iron', 'gravel']) + ',mu=' + test(['concrete', 'brick', 'roof', 'planks', 'marble']) + ';if(ro||mu){vec4 q1=texture(uHA,vec3(vHp.xz*.11+vHp.y*.013,' + '46.)),q2=texture(uHA,vec3(vec2(hu.x*.23,hu.y*.034)+.4,46.));float a1=sqrt(q1.g),a2=sqrt(q2.g);' +
      'if(hN.y>.5){float k=smoothstep(.47,.60,a1+.16*(sqrt(q1.b)-.5))*(ro?.88:.34);al=mix(al,mix(vec3(.060,.092,.018),vec3(.215,.250,.058),sqrt(hA.g))*1.15,k);hR.z=mix(hR.z,.95,k);}' +
      'else if(abs(hN.y)<.5){al*=1.-(ro?.30:.24)*smoothstep(.46,.66,a2);float k=smoothstep(.55,.70,a2*.62+a1*.38)*(ro?.62:.22);al=mix(al,vec3(.085,.110,.028)*(.6+1.6*dot(hA.rgb,vec3(.4))),k);if(ro)al=mix(al,al*vec3(1.22,1.02,.78),smoothstep(.42,.62,sqrt(q1.r)));}}}\n';
  };
  // brume : plus dorée du côté du soleil, plus épaisse en bas
  A.brume = '#ifdef USE_FOG\n{vec3 vd=normalize(vHp-cameraPosition);float so=pow(max(dot(vd,uSolD),0.),5.);float bas=smoothstep(30.,-30.,vHp.y-cameraPosition.y);float ff=smoothstep(fogNear,fogFar,vFogDepth);ff=max(ff,(1.-exp(-vFogDepth*.0022*(.5+1.0*bas)))*.55*uAvF);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,fogColor*mix(vec3(.80,.97,1.12),vec3(1.20,.98,.74),smoothstep(-.35,.75,dot(vd,uSolD))),uAvF)+uSolC*.05*so*uAvF,ff);}\n#endif\n';
  A.verts = [[0.115, 0.235, 0.026], [0.235, 0.365, 0.054], [0.470, 0.460, 0.140]];
  A.feuille = function (q, lu) { return q > 0.93 ? [0.46 * lu, 0.30 * lu, 0.05 * lu] : [(0.14 + 0.24 * q) * lu, (0.235 + 0.17 * q) * lu, (0.030 + 0.030 * q) * lu]; };
  A.lierre = function (q, lu) { return q > 0.95 ? [0.36 * lu, 0.17 * lu, 0.05 * lu] : [(0.075 + 0.13 * q) * lu, (0.170 + 0.13 * q) * lu, 0.034 * lu]; };

  /* ---------- ciel ---------- */
  A.uniformes = { uAv: { value: 0 }, uAvF: { value: 0 } };
  A.ciel = function (src) {
    var i = src.lastIndexOf('}');
    var deb = src.indexOf('void main'); return src.slice(0, deb) + 'uniform float uAv;\nfloat bru(vec2 q){vec3 a=textureLod(uHA,vec3(q,46.),0.).rgb;return sqrt(a.r);}\n' +
      'float bo1(vec2 q){return 1.-abs(bru(q)-.46)*5.;}float bourr(vec2 q){return bru(q)*.60+bru(q*2.+.37)*.24+.030*bo1(q*3.+.11)+.022*bo1(q*7.+.71)+.012*bo1(q*15.+.23)+.02;}\n' + src.slice(deb, i) +
      'if(uAv>.001){vec3 d=normalize(vP);float y=d.y,so=max(dot(d,sunDir),0.);vec3 S2=normalize(vec3(sunDir.x,0.,sunDir.z));float az=.5+.5*dot(normalize(vec3(d.x,0.,d.z)),S2);' +
      'vec3 haut=vec3(.055,.190,.420),mil=vec3(.270,.480,.640),hor=mix(vec3(.470,.580,.660),vec3(1.02,.72,.42),az*az);' +
      'vec3 k=mix(hor,mix(mil,haut,smoothstep(.18,.85,y)),smoothstep(-.02,.42,y+.06*(1.-az)));k+=sunCol*(pow(so,900.)*6.+pow(so,60.)*.30+pow(so,7.)*.13);' +
      // nuages du haut, étirés
      'if(y>.02){vec2 q=d.xz/(y+.22);float n1=bourr(q*vec2(.10,.06)+uDer),n2=bourr(q*vec2(.10,.06)+uDer+sunDir.xz*.016);float a=smoothstep(.50,.68,n1)*smoothstep(.04,.30,y);float li=clamp(.55+(n1-n2)*9.,0.,1.);k=mix(k,mix(vec3(.36,.42,.50),vec3(.92,.78,.60),li)+sunCol*pow(so,14.)*.35,a*.80);}' +
      // grands bancs de cumulus autour de l'horizon, deux distances
      'float an=atan(d.z,d.x)/6.28318;for(int L=0;L<2;L++){float l=float(L);float ec=l<.5?2.:3.;vec2 q=vec2(an*ec+uDer*(1.+l)*.6+l*.37,y*(1.5+l*.5)+l*.21);float n1=bourr(q);float pr=(l<.5?.30:.42)*(.10+1.7*bru(vec2(an*2.+l*.4,.13+l*.3)));float he=pr*(.55+.45*az);float de=(n1-.44)*1.7+.055-max(y-he,0.)*(l<.5?1.1:1.5)-max(.10-y,0.)*(l<.5?.0:.9);float a=smoothstep(.0,.05,de);if(a>.0){float n2=bourr(q+vec2(.010*clamp(dot(cross(vec3(0.,1.,0.),d),S2)*3.,-1.,1.),.030));float li=smoothstep(.0,1.,clamp(.40+(n1-n2)*9.+min(de,.25)*.35,0.,1.));vec3 om=mix(vec3(.285,.345,.440),vec3(.56,.40,.33),az),cl=mix(vec3(.86,.77,.64),vec3(1.15,.82,.50),az);vec3 nu=mix(om,cl,li);nu+=sunCol*pow(so,10.)*(1.-smoothstep(0.,.14,de))*.8;nu=mix(nu,hor,(l<.5?.42:.16)*smoothstep(.30,.0,y));k=mix(k,nu,a*smoothstep(-.10,.02,y));}}' +
      'k=mix(k,hor*.92,smoothstep(.03,-.05,y));gl_FragColor=vec4(mix(gl_FragColor.rgb,k,uAv),1.);}\n}';
  };

  /* ---------- matières usées des véhicules, monstres et objets ---------- */
  var BRUIT3 = 'float hAv(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat nAv(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hAv(i),hAv(i+vec3(1,0,0)),f.x),mix(hAv(i+vec3(0,1,0)),hAv(i+vec3(1,1,0)),f.x),f.y),mix(mix(hAv(i+vec3(0,0,1)),hAv(i+vec3(1,0,1)),f.x),mix(hAv(i+vec3(0,1,1)),hAv(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
  var USURE = {
    // peinture passée, éclats jusqu'au métal, rayures, poussière sur le dessus et en bas
    engin: 'float g=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(g)*vec3(1.10,1.0,.84),.24);float a=nAv(vAv*3.1)*.5+nAv(vAv*8.)*.3+nAv(vAv*21.)*.2;float ec=smoothstep(.655,.69,a);float bo=smoothstep(.60,.655,a)*(1.-ec);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.060,.032),bo*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.275,.24),ec*.85);' +
      'float ra=smoothstep(.80,.88,nAv(vAv*vec3(5.,95.,5.)+2.))*smoothstep(.45,.7,nAv(vAv*2.3+5.));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.5+.03,ra*.5);float po=smoothstep(.35,.8,nAv(vAv*1.7+9.)*.6+nAv(vAv*13.)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.265,.165),po*(.16+.34*smoothstep(.75,.05,vAv.y)));',
    // peau ou tissu : taches, crasse, relief
    bete: 'float g=dot(diffuseColor.rgb,vec3(.3,.55,.15));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(g)*vec3(1.06,1.0,.88),.20);float a=nAv(vAv*7.)*.5+nAv(vAv*17.)*.3+nAv(vAv*43.)*.2;diffuseColor.rgb*=.62+.76*a;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.075,.045),smoothstep(.55,.72,nAv(vAv*4.3+3.)*.6+nAv(vAv*19.)*.4)*.50);'
  };
  var LISERE = '{vec3 vq=normalize(vViewPosition);float ri=pow(1.-max(dot(normalize(normal),vq),0.),3.);float hq=.5+.5*dot(normalize(normal),(viewMatrix*vec4(0.,1.,0.,0.)).xyz);outgoingLight+=diffuseColor.rgb*vec3(1.25,.92,.62)*ri*hq*.42*(1.-.75*smoothstep(.35,.8,dot(diffuseColor.rgb,vec3(.33))));}\n';
  function patiner(m, genre) {
    if (!m || m.userData.mcUsure || m.userData.mcHeros || m.transparent || !(m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return;
    m.userData.mcUsure = genre; var avant = m.onBeforeCompile, cle = String(m.customProgramCacheKey ? m.customProgramCacheKey() : '');
    m.onBeforeCompile = function (s, r) {
      avant.call(m, s, r); if (s.vertexShader.indexOf('#include <begin_vertex>') < 0 || s.fragmentShader.indexOf('#include <color_fragment>') < 0) return;
      s.vertexShader = 'varying vec3 vAv;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvAv=position;');
      s.fragmentShader = 'varying vec3 vAv;\n' + BRUIT3 + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n{' + USURE[genre] + '}').replace('#include <opaque_fragment>', LISERE + '#include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return cle + '|av-' + genre; }; m.needsUpdate = true;
  }
  A.patiner = patiner;

  /* ---------- branchement, appelé par le jeu juste après MCBlocsHD ---------- */
  A.jeu = function (g, K) {
    var U = A.uniformes, S = g.scene, R = g.renderer, T = tel(), C = K.Color;
    var or = new C(1, 0.70, 0.40), cielH = new C(0.52, 0.66, 0.80), solH = new C(0.46, 0.36, 0.22), brume = new C(0.56, 0.575, 0.57);
    var ciel0 = g.applySky, doux = 1;
    g.applySky = function () {
      ciel0.apply(g, arguments);
      var hd = g.hd && g.hd.pret && g.hd.actif, sousEau = window.MCOcean && MCOcean.abysses && MCOcean.abysses.act;
      var pal = g.targetPalette(), jour = K.I.world === 'iles' && !sousEau && hd ? Math.max(0, 1 - g.night * 1.25) : 0;
      var sp = !pal ? 1 : pal.stars > 0.3 ? 0.35 : pal.far <= 170 ? 0.5 : 1; // volcan, orage, grotte : l'ambiance du lieu reste
      doux += (sp - doux) * Math.min(1, arguments[0] === undefined ? 1 : arguments[0]); var k = jour * doux; U.uAv.value = k; U.uAvF.value = k;
      if (g.grade) { var G = g.grade; G.uVibrance.value = 0.22 + 0.12 * k; G.uLift.value = 0.035 - 0.017 * k; G.uWarm.value = 0.03 + 0.02 * k; G.uVignette.value = 0.16 + 0.06 * k; if (G.uAvG) G.uAvG.value = k; }
      if (k < 0.01) return;
      // soleil bas : longues ombres toute la journée
      var d = g.sunDir, y0 = d.y; d.y = y0 + (Math.min(y0, 0.46) - y0) * k; d.normalize(); g.skyMat.uniforms.sunDir.value.copy(d);
      g.sun.color.lerp(or, 0.46 * k); g.sun.intensity *= 1 + 0.30 * k; g.hemi.color.lerp(cielH, 0.75 * k); g.hemi.groundColor.lerp(solH, 0.75 * k); g.hemi.intensity *= 1 + 0.22 * k;
      S.fog.color.lerp(brume, 0.88 * k); g.skyMat.uniforms.sunCol.value.copy(g.sun.color); g.bloom.strength = Math.max(g.bloom.strength, 0.30 * k);
      g.clouds.material.color.lerp(new C(0.72, 0.58, 0.44), 0.7 * k); g.clouds.visible = g.clouds.visible && k < 0.5;
      if (g.hd.U) { g.hd.U.uCielH.value.setRGB(0.20, 0.32, 0.45); g.hd.U.uCielB.value.setRGB(0.80, 0.62, 0.44); g.hd.U.uSolC.value.copy(g.sun.color).multiplyScalar(g.sun.intensity); }
    };

    /* étalonnage et rayons du soleil, dans la dernière passe */
    var om = g.outputPass && g.outputPass.material, uR = { value: new K.V3(0, 0, 0) }, uG = { value: 0 };
    if (om) {
      om.uniforms.uAvR = uR; om.uniforms.uAvG = uG; if (g.outputPass.uniforms) { g.outputPass.uniforms.uAvR = uR; g.outputPass.uniforms.uAvG = uG; } if (g.grade) g.grade.uAvG = uG;
      var f = om.fragmentShader;
      f = f.replace('uniform sampler2D tDiffuse;', 'uniform sampler2D tDiffuse;uniform vec3 uAvR;uniform float uAvG;');
      if (!T) f = f.replace('// tone mapping', '{if(uAvR.z>.01){vec2 dd=(uAvR.xy-vUv)/16.,pp=vUv+dd*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);vec3 ac=vec3(0.);float po=1.;for(int i=0;i<16;i++){vec3 q=texture2D(tDiffuse,clamp(pp,0.,1.)).rgb;float l=dot(q,vec3(.3,.5,.2));ac+=min(q,vec3(2.2))*smoothstep(.75,1.7,l)*po;po*=.945;pp+=dd;}gl_FragColor.rgb+=ac/16.*vec3(1.,.80,.55)*uAvR.z;}}\n// tone mapping');
      f = f.replace('vec2 dv = (vUv', '{vec3 z=cg;float gd=max(z.g-max(z.r,z.b),0.);z.r+=gd*.13;z.g-=gd*.05;float l2=dot(z,vec3(.2126,.7152,.0722));z*=mix(vec3(.95,1.0,1.05),vec3(1.035,1.0,.94),smoothstep(.12,.72,l2));z=mix(z,z*z*(3.-2.*z),.38);cg=mix(cg,z,uAvG);}\n      vec2 dv = (vUv');
      om.fragmentShader = f; om.needsUpdate = true;
    }

    /* poussières dorées dans l'air */
    var P = null;
    if (!T) {
      var nb = 420, a = new Float32Array(nb * 3), G = new K.Geo(), h = 7; for (var i = 0; i < nb * 3; i++) { h = h * 16807 % 2147483647; a[i] = h / 2147483647 * 26; }
      G.setAttribute('position', new K.F32(a, 3)); var uT = { value: 0 };
      var mp = new g.stars.material.constructor({ color: 0xffd9a0, size: 0.022, sizeAttenuation: true, transparent: true, opacity: 0.5, depthWrite: false, blending: 2, fog: false });
      mp.onBeforeCompile = function (s) { s.uniforms.uT = uT; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec3 b=position+vec3(sin(uT*.21+position.z)*.7+uT*.16,sin(uT*.33+position.x*2.)*.5,cos(uT*.17+position.y)*.7);transformed=mod(b-cameraPosition,26.)-13.+cameraPosition;}').replace('#include <logdepthbuf_vertex>', 'gl_PointSize=min(gl_PointSize,3.5);\n#include <logdepthbuf_vertex>'); };
      P = new g.stars.constructor(G, mp); P.frustumCulled = false; P.name = 'poussieres'; S.add(P);
    }

    /* îles de roche au loin, comme sur les images des héros : elles suivent le joueur, on ne les atteint jamais */
    var L = null, matL = null;
    (function () {
      var h2 = 41, al = function () { h2 = h2 * 16807 % 2147483647; return h2 / 2147483647; }, nI = T ? 9 : 17, Pp = [], Pc = [], Pi = [], base = 0;
      for (var n = 0; n < nI; n++) {
        var an = (n + al() * 0.7) / nI * 6.283, di = 265 + al() * 55, ha = 6 + al() * 88, ta = 9 + al() * al() * 26, el = 1.3 + al() * 1.2, s1 = al() * 9, NA = 30, NH = 18, cx = Math.cos(an) * di, cz = Math.sin(an) * di, lo = 0.20 + (di - 265) / 55 * 0.26;
        for (var j = 0; j <= NH; j++) for (var q = 0; q < NA; q++) {
          var t = j / NH, th = q / NA * 6.283, et = Math.floor(t * 6 + 0.35 * Math.sin(th * 2 + s1)) / 6, tt = t * 0.45 + et * 0.55;
          var pr = t < 0.1 ? 0.55 + 4.5 * t : Math.pow(Math.max(0, 1 - tt), 0.72)*(0.62+0.38*Math.pow(1-tt,1.5)), bo = 1 + 0.30 * Math.sin(th * 2 + s1 + t * 1.5) + 0.13 * Math.sin(th * 5 - s1 * 2 + t * 3) + 0.10 * Math.sin(th * 11 + t * 6 + s1) + 0.10 * (al() - 0.5);
          var ra = j === NH ? 0 : ta * pr * bo, y = ha + (t < 0.1 ? (0.10 - t) * 1.2 : -(t - 0.1) * el * 1.15 * (1 + 0.25 * Math.sin(th * 3 + s1) * t)) * ta;
          Pp.push(cx + Math.cos(th) * ra, y, cz + Math.sin(th) * ra); var vert = t < 0.13, g1 = 0.8 + 0.4 * al(); var c = vert ? [0.15 * g1, 0.19 * g1, 0.06] : [0.34 * g1, 0.27 * g1, 0.20 * g1];
          Pc.push(c[0], c[1], c[2], lo + 0.12 * t);
          if (j < NH) { var a0 = base + j * NA + q, a1 = base + j * NA + (q + 1) % NA; Pi.push(a0, a1, a0 + NA, a1, a1 + NA, a0 + NA); }
        }
        base += (NH + 1) * NA;
      }
      var G = new K.Geo(), pc3 = [], pf = []; for (var i = 0; i < Pc.length; i += 4) { pc3.push(Pc[i], Pc[i + 1], Pc[i + 2]); pf.push(Pc[i + 3]); }
      G.setAttribute('position', new K.F32(Pp, 3)); G.setAttribute('color', new K.F32(pc3, 3)); G.setAttribute('aLo', new K.F32(pf, 1)); G.setIndex(Pi); G.computeVertexNormals();
      matL = new K.Lambert({ vertexColors: true, fog: false, side: 2, flatShading: true }); matL.userData.mcUsure = 'loin'; var uB = { value: S.fog.color };
      matL.onBeforeCompile = function (s) {
        s.uniforms.uB = uB; s.vertexShader = 'attribute float aLo;varying float vLo;varying vec3 vL3;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLo=aLo;vL3=position;');
        s.fragmentShader = 'uniform vec3 uB;varying float vLo;varying vec3 vL3;\n' + BRUIT3 + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb*=.45+1.1*(nAv(vL3*vec3(.55,.16,.55))*.6+nAv(vL3*1.3)*.4);').replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb=mix(gl_FragColor.rgb,uB*1.02,clamp(vLo,0.,.92));');
      };
      L = new K.Mesh(G, matL); L.frustumCulled = false; L.castShadow = L.receiveShadow = false; L.name = 'iles-au-loin'; L.visible = false; S.add(L);
    })();

    /* matières usées : ce qui vient d'arriver dans le monde est pris en compte au fil du jeu */
    function visiter(o, genre) { if (!o || !o.traverse) return; o.traverse(function (x) { if (!x.isMesh || x.userData.mcHeros) return; var q = x.material; if (Array.isArray(q)) q.forEach(function (z) { patiner(z, genre); }); else patiner(q, genre); }); }
    var tV = 0, nV = 0, nE = 0;
    function matieres(dt) {
      tV -= dt; if (T || tV > 0 && g.vehicles.list.length === nV && g.enemies.list.length === nE) return; tV = 4; nV = g.vehicles.list.length; nE = g.enemies.list.length;
      g.vehicles.list.forEach(function (v) { visiter(v.group || v.mesh || v.model, 'engin'); }); g.enemies.list.forEach(function (e) { visiter(e.group || e.mesh || e.model, 'bete'); });
    }

    var rendre = g.composer.render, v = new K.V3(), z = new K.V3();
    g.composer.render = function (dt) {
      matieres(dt || 0.016); var k = U.uAvF.value;
      if (P) { P.visible = k > 0.3; uT.value = K.I.time || 0; }
      if (L) { L.visible = k > 0.3 && g.camera.position.y > 14; L.position.set(g.camera.position.x, g.camera.position.y * 0.85, g.camera.position.z); }
      if (om) { // place du soleil à l'écran
        var c = g.camera; c.getWorldDirection(z); var de = z.dot(g.sunDir); v.copy(g.sunDir).multiplyScalar(200).add(c.position).project(c); var ho = Math.max(Math.abs(v.x), Math.abs(v.y));
        uR.value.set(v.x * 0.5 + 0.5, v.y * 0.5 + 0.5, de > 0.05 ? k * 0.19 * Math.max(0, Math.min(1, (2.0 - ho) / 1.1)) : 0);
      }
      rendre.call(g.composer, dt);
    };
    bouton(g);
  };
})();
