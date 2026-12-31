/* MEGA CHOOPS - Le Grand Océan : L'EAU (la surface, la vue sous l'eau, les lacs)
   - la surface : une seule nappe qui suit la caméra (1 appel de dessin) : vagues douces, vagues qui roulent et déferlent sur le rivage, turquoise au bord et bleu profond au large,
     écume qui arrive sur la plage, moutons quand il y a du vent, reflet du ciel, soleil et lune qui scintillent ;
   - sous l'eau : le miroir du dessus avec son rond de lumière, les rayons du soleil, les reflets qui dansent sur le fond,
     des petits grains qui flottent, l'image qui ondule un peu, des ronds et des gouttes quand on entre et quand on sort ;
   - les lacs du monde d'origine prennent le même style.
   La physique ne change pas : la mer reste plate à MCOcean.MER, les vagues ne sont qu'un dessin (jamais plus de 0,15 au-dessus).
   REG.ACTIF = false (ou MCEau.actif(false) pendant le jeu) rend l'eau simple du socle.
   Les profondeurs viennent de deux petites cartes calculées petit à petit avec la formule du terrain : une fine autour du joueur
   (256 x 256 m, avec les vrais blocs) et une grande pour tout l'océan (cases de 4 m). */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC || !OC.module) return;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    ACTIF: true,          // false = l'eau simple du socle
    HAUT: .14,            // le plus haut d'une vague au-dessus de la mer (ne pas dépasser .15 : les plages et les quais sont juste au-dessus)
    CALME: .12,           // la taille des vagues par beau temps (demi-hauteur)
    TEMPETE: .3,          // la taille des vagues dans la tempête (elles se creusent vers le bas)
    CLAIR: .34,           // transparence : plus petit = on voit plus profond
    ECUME: 1,             // force de l'écume (0 = pas d'écume)
    SOLEIL: 1,            // force du scintillement
    LUEUR_NUIT: .5,       // la nuit, l'écume brille un peu en bleu (0 = non)
    RAYONS: 1,            // rayons du soleil sous l'eau
    CAUSTIQUES: 1,        // reflets qui dansent sur le fond
    ONDULE: .0021,        // l'image qui ondule sous l'eau (0 = non)
    GRAINS: 340,          // petits grains dans l'eau
    VAGUES: 1,            // les vagues qui roulent jusqu'au rivage (0 = non)
    RESSAC: 4.6,          // une vague arrive au bord toutes les … secondes
    LACS: true,           // les lacs du monde d'origine aussi
    PASSAGES_ORDI: 5, PASSAGES_TEL: 3   // finesse des rayons
  };
  var COUL = {            // les couleurs de l'eau, du bord vers le large
    bord: 0x5ce6cd, clair: 0x19c1c6, moyen: 0x0f86b8, profond: 0x0a4585, gris: 0x476e7c, fleuve: 0x3fb59a, lac: 0x1fa3bd
  };

  var MER = OC.MER, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, bas = Math.floor, min = Math.min, max = Math.max, abs = Math.abs, TAU = Math.PI * 2;
  var lisse = OC.outils.lisse, tel = false, O, K, game, I, U, M = {}, pret = false, T = 0, panne = false;
  function fract(x) { return x - bas(x); }
  function u(v) { return { value: v }; }
  function ici(t) { return { get value() { if (I.world !== 'iles') t[0] = 0; return t; } }; }   // éteint tout seul dans les autres mondes

  // =====================================================================================
  //  1. LA PETITE IMAGE DE BRUIT (elle se répète sans bord) : pentes des vaguelettes, hauteur, filet de lumière
  // =====================================================================================
  function texture(data, n, repete) {
    var Tx = Object.getPrototypeOf(K.CanvasTex), t = new Tx({ data: data, width: n, height: n });
    t.isDataTexture = true; t.flipY = false; t.unpackAlignment = 1; t.magFilter = 1006; t.minFilter = repete ? 1008 : 1006; t.generateMipmaps = !!repete; t.wrapS = t.wrapT = repete ? 1000 : 1001; t.needsUpdate = true; return t;
  }
  function fairBruit() {
    var n = 256, h = new Float32Array(n * n), i, j, w, r = OC.outils.hasard(4127), ct = new Float32Array(n), d = new Uint8Array(n * n * 4), m = 0;
    for (i = 0; i < n; i++) ct[i] = cos(i / n * TAU);
    for (w = 0; w < 46; w++) {
      var an = (r() - .5) * 2.7 + (w % 4 === 0 ? 1.4 : 0), k = 2.5 + Math.pow(r(), 1.5) * 24, kx = Math.round(cos(an) * k), kz = Math.round(sin(an) * k), kk = hyp(kx, kz) || 1, a = Math.pow(kk, -1.25), ph = r() * n | 0;
      if (!kx && !kz) continue;
      for (j = 0; j < n; j++) for (i = 0; i < n; i++) h[j * n + i] += a * ct[(kx * i + kz * j + ph) & 255];
    }
    for (i = 0; i < n * n; i++) { m = max(m, abs(h[i])); } for (i = 0; i < n * n; i++) h[i] /= m;
    // le filet de lumière : les bords entre des cellules (8 x 8 points qui se répètent)
    var N = 8, P = []; for (i = 0; i < N * N; i++) P.push(r() * .86 + .07, r() * .86 + .07);
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var q = j * n + i, sx = (h[j * n + (i + 1 & 255)] - h[j * n + (i - 1 & 255)]) * 7, sz = (h[(j + 1 & 255) * n + i] - h[(j - 1 & 255) * n + i]) * 7;
      var x = i / n * N + .22 * sin(j / n * TAU * 3 + 1), z = j / n * N + .22 * sin(i / n * TAU * 3), cx = bas(x), cz = bas(z), f1 = 9, f2 = 9;
      for (var b = -1; b <= 1; b++) for (var c = -1; c <= 1; c++) { var o = (((cz + b) % N + N) % N * N + ((cx + c) % N + N) % N) * 2, e = hyp(cx + c + P[o] - x, cz + b + P[o + 1] - z); if (e < f1) { f2 = f1; f1 = e; } else if (e < f2) f2 = e; }
      var l = Math.pow(max(0, 1 - (f2 - f1) * 1.25), 3.2);
      d[q * 4] = max(0, min(255, 127.5 + sx * 127.5)); d[q * 4 + 1] = max(0, min(255, 127.5 + sz * 127.5)); d[q * 4 + 2] = 127.5 + h[q] * 127.5; d[q * 4 + 3] = l * 255;
    }
    var t = texture(d, n, true); t.anisotropy = tel ? 2 : 8; return t;
  }

  // la mousse : de la dentelle de bulles de trois tailles (rouge = grandes mailles, vert = petites, bleu = paquets doux)
  function fairMousse() {
    var n = tel ? 256 : 512, d = new Uint8Array(n * n * 4), r = OC.outils.hasard(977), i, j, k;
    function mailles(N) { var P = []; for (i = 0; i < N * N; i++) P.push(r(), r()); return function (x, z) { x *= N; z *= N; var cx = bas(x), cz = bas(z), f1 = 9, f2 = 9; for (var b = -1; b <= 1; b++) for (var c = -1; c <= 1; c++) { var o = (((cz + b) % N + N) % N * N + ((cx + c) % N + N) % N) * 2, X = cx + c + P[o] - x, Z = cz + b + P[o + 1] - z, e = X * X + Z * Z; if (e < f1) { f2 = f1; f1 = e; } else if (e < f2) f2 = e; } return Math.sqrt(f2) - Math.sqrt(f1); }; }
    var A = mailles(9), B = mailles(24), C = mailles(5);
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) {
      var u = i / n, v = j / n, x = u + .018 * sin(v * TAU * 3 + 1) + .007 * sin(v * TAU * 11), z = v + .018 * sin(u * TAU * 4) + .007 * sin(u * TAU * 9 + 2); k = (j * n + i) * 4;
      d[k] = 255 * Math.pow(max(0, 1 - A(x, z) * 1.15), 1.7); d[k + 1] = 255 * Math.pow(max(0, 1 - B(x, z) * 1.1), 1.4); d[k + 2] = 255 * min(1, C(x, z) * 1.3); d[k + 3] = 255;
    }
    var t = texture(d, n, true); t.anisotropy = tel ? 2 : 8; return t;
  }

  // =====================================================================================
  //  2. LES CARTES DE PROFONDEUR : rouge = profondeur (0 à 21 m), vert = distance au bord (0 à 32 m), bleu = il y a de l'eau, alpha = mer (255) ou eau douce (0)
  // =====================================================================================
  function doux(x, z) { return hyp(x - OC.REG.DESERT.x, z - OC.REG.DESERT.z) < OC.REG.DESERT.r - 22 ? 0 : 255; }
  // à partir de prof (en m, négatif = terre) : la distance au bord, puis la profondeur adoucie. L'étape 0 à 4 permet de répartir sur plusieurs images.
  function etape(C, e) {
    var n = C.n, p = C.p, d = C.d, i, j, q, v, D = 1.414;
    if (e === 0) { for (q = 0; q < n * n; q++) d[q] = p[q] < 0 ? 0 : 99; for (j = 0; j < n; j++) for (i = 0; i < n; i++) { q = j * n + i; v = d[q]; if (!v) continue; if (i && d[q - 1] + 1 < v) v = d[q - 1] + 1; if (j) { if (d[q - n] + 1 < v) v = d[q - n] + 1; if (i && d[q - n - 1] + D < v) v = d[q - n - 1] + D; if (i < n - 1 && d[q - n + 1] + D < v) v = d[q - n + 1] + D; } d[q] = v; } }
    else if (e === 1) { for (j = n - 1; j >= 0; j--) for (i = n - 1; i >= 0; i--) { q = j * n + i; v = d[q]; if (!v) continue; if (i < n - 1 && d[q + 1] + 1 < v) v = d[q + 1] + 1; if (j < n - 1) { if (d[q + n] + 1 < v) v = d[q + n] + 1; if (i < n - 1 && d[q + n + 1] + D < v) v = d[q + n + 1] + D; if (i && d[q + n - 1] + D < v) v = d[q + n - 1] + D; } d[q] = v; } }
    else if (e === 2 || e === 3) {   // adoucir (moyenne glissante sur 5 cases)
      var A = e === 2 ? p : C.b, B = e === 2 ? C.b : C.c, s1 = e === 2 ? 1 : n, s2 = e === 2 ? n : 1, R = C.flou, dn = 2 * R + 1;
      for (j = 0; j < n; j++) { var s = 0, o = j * s2; for (i = -R; i <= R; i++) s += max(.25, A[o + max(0, i) * s1]); for (i = 0; i < n; i++) { B[o + i * s1] = s / dn; s += max(.25, A[o + min(n - 1, i + R + 1) * s1]) - max(.25, A[o + max(0, i - R) * s1]); } }
    } else {
      var X = C.x0, Z = C.z0, pas = C.pas, t = C.t; for (j = 0; j < n; j++) for (i = 0; i < n; i++) { q = j * n + i; o = q * 4; t[o] = min(255, C.c[q] * 12.14); t[o + 1] = min(255, d[q] * pas * 7.97); t[o + 2] = C.w[q] ? 255 : 0; t[o + 3] = doux(X + i * pas, Z + j * pas); }
      if (C.sol) plage(C); C.vx = C.x0; C.vz = C.z0; C.tex.needsUpdate = true; C.pretes = true;
    }
  }
  var PG = 6;   // taille d'une case de la grande carte (512 cases : 3072 m, tout le monde avec les Terres Vivantes)
  // le sable plat au ras de l'eau (là où la vague vient mourir) : rouge = distance à l'eau (0 à 8 m), vert = sable plat ou eau
  function plage(C) {
    var n = C.n, d = C.b, t = C.sol, w = C.w, s = C.s, q, i, j, v; for (q = 0; q < n * n; q++) d[q] = w[q] ? 0 : 99;
    for (j = 1; j < n; j++) for (i = 1; i < n - 1; i++) { q = j * n + i; v = d[q]; if (v) d[q] = min(v, d[q - 1] + 1, d[q - n] + 1, d[q - n - 1] + 1.414, d[q - n + 1] + 1.414); }
    for (j = n - 2; j >= 0; j--) for (i = n - 2; i > 0; i--) { q = j * n + i; v = d[q]; if (v) d[q] = min(v, d[q + 1] + 1, d[q + n] + 1, d[q + n + 1] + 1.414, d[q + n - 1] + 1.414); }
    for (q = 0; q < n * n; q++) { t[q * 4] = min(255, d[q] * 31.9); t[q * 4 + 1] = w[q] || s[q] ? 255 : 0; t[q * 4 + 3] = 255; } C.solTex.needsUpdate = true;
  }
  function carte(n, pas, flou) { var t = new Uint8Array(n * n * 4), C = { n: n, pas: pas, flou: flou, p: new Float32Array(n * n), d: new Float32Array(n * n), b: new Float32Array(n * n), c: new Float32Array(n * n), w: new Uint8Array(n * n), t: t, x0: 0, z0: 0, vx: 0, vz: 0, e: -1 }; C.tex = texture(t, n, false); return C; }
  function prof0(x, z) { if (OC.horsMonde(x, z) > 60) return 17; var q = OC.terrain0(bas(x), bas(z)); return q.t === 1 ? MER - q.h : !q.t && hyp(x, z) > 360 ? 17 : -1; }   // sous les mondes secrets (loin, cachés) : la mer continue, sinon on verrait des trous carrés depuis un avion
  // la grande carte : d'abord grossière (cases de 16 m), puis fine, ligne par ligne
  function grande() {
    var C = M.G = carte(512, PG, 1), n = C.n, i, j, a, b; C.x0 = -1450; C.z0 = -2130;
    for (j = 0; j < n; j += 4) for (i = 0; i < n; i += 4) { var v = prof0(C.x0 + (i + 2) * PG, C.z0 + (j + 2) * PG); for (a = 0; a < 4; a++) for (b = 0; b < 4; b++) { var q = (j + a) * n + i + b; C.p[q] = v; C.w[q] = v >= 0 ? 1 : 0; } }
    for (i = 0; i < 5; i++) etape(C, i); C.lig = 0;
  }
  function avancerGrande(ms) {
    var C = M.G, n = C.n, i, j, v; if (C.fini) return; var t0 = performance.now();
    while (C.lig < n && performance.now() - t0 < ms) { j = C.lig++; for (i = 0; i < n; i++) { v = prof0(C.x0 + (i + .5) * PG, C.z0 + (j + .5) * PG); C.p[j * n + i] = v; C.w[j * n + i] = v >= 0 ? 1 : 0; } }
    if (C.lig >= n) { if (C.e < 0) C.e = 0; etape(C, C.e++); if (C.e > 4) { C.fini = true; C.p = C.d = C.b = C.c = C.w = null; } }
  }
  // la carte fine : 8 x 8 morceaux de 32 m autour de la caméra, avec les vrais blocs posés à la surface
  function morceau(cx, cz, ox, oz) {
    var C = M.F, n = C.n, c = OC.interne.colonnes(cx, cz), ch = O.W.chunk(cx, 0, cz), D = ch && ch.data, x, z, y, i, h, t, id, X0 = cx * 32, Z0 = cz * 32, S = OC.secs, s, SAB = K.blocs.SAND;
    for (z = 0; z < 32; z++) for (x = 0; x < 32; x++) {
      i = z * 32 + x; t = c.t[i]; h = MER - c.h[i]; var eau = t === 1;
      if (!t && hyp(X0 + x, Z0 + z) > 360) { eau = true; h = 17; }
      if (eau && D) for (y = 21; y > 17; y--) { id = D[(y * 32 + z) * 32 + x]; if (id > 0 && id < 100) { h = y === 21 ? -1 : min(h, MER - 1 - y); break; } }
      var q = (oz * 32 + z) * n + ox * 32 + x; C.p2[q] = eau ? h : -1; C.w2[q] = eau ? 1 : 0;
      id = D && !eau ? D[(21 * 32 + z) * 32 + x] : 0; C.s2[q] = id === SAB && !D[(22 * 32 + z) * 32 + x] ? 1 : 0;
    }
    for (i = 0; i < S.length; i++) { s = S[i]; if (s[1] > MER || s[4] < MER || s[0] > X0 + 32 || s[3] < X0 || s[2] > Z0 + 32 || s[5] < Z0) continue; for (z = max(0, bas(s[2]) - Z0); z < min(32, s[5] - Z0); z++) for (x = max(0, bas(s[0]) - X0); x < min(32, s[3] - X0); x++) { q = (oz * 32 + z) * n + ox * 32 + x; C.p2[q] = -1; C.w2[q] = 0; } }
  }
  function avancerFine(cam, vite) {
    var C = M.F, g = 8, i, tour = vite ? 64 : 2;
    if (C.e < 0) {
      var ox = Math.round(cam.x / 32) - 4, oz = Math.round(cam.z / 32) - 4;
      if (C.job == null) { if (C.pretes && ox * 32 === C.x0 && oz * 32 === C.z0 && T - C.quand < 2.5) return; C.job = 0; C.jx = ox; C.jz = oz; }
      for (i = 0; i < tour && C.job < g * g; i++, C.job++) morceau(C.jx + C.job % g, C.jz + bas(C.job / g), C.job % g, bas(C.job / g));
      if (C.job < g * g) return;
      var p = C.p; C.p = C.p2; C.p2 = p; p = C.w; C.w = C.w2; C.w2 = p; p = C.s; C.s = C.s2; C.s2 = p; C.x0 = C.jx * 32; C.z0 = C.jz * 32; C.job = null; C.e = 0; if (!vite) return;
    }
    do { etape(C, C.e++); } while (vite && C.e < 5);
    if (C.e > 4) { C.e = -1; C.quand = T; }
  }

  // =====================================================================================
  //  3. LES PROGRAMMES DE DESSIN (tout est calculé par rapport à la caméra : pas de tremblement sur téléphone)
  // =====================================================================================
  // trois couches de vaguelettes : taille en mètres, angle, vitesse
  var COUCHES = [{ s: 34, a: .35, vx: .010, vz: .006 }, { s: 12.7, a: -.62, vx: -.020, vz: .026 }, { s: 4.6, a: 1.17, vx: .045, vz: -.030 }];
  // quatre houles : direction, longueur, part
  var HOULE = [[.35, 27, .42], [1.05, 17.5, .27], [-.55, 11.3, .19], [2.0, 7.4, .12]];
  var ENTETE = [
    'uniform sampler2D uCar,uCarG,uBruit;uniform vec4 uFen,uGlo;uniform vec4 uM1,uM2,uM3;uniform vec4 uO12,uO34;uniform vec4 uKx,uKz,uPh,uAm;uniform float uHou,uT,uMer;',
    'vec4 carte(vec2 r){vec4 g=texture2D(uCarG,(r+uGlo.xy)*uGlo.z);vec2 a=(r+uFen.xy)*uFen.z;float b=max(abs(a.x-.5),abs(a.y-.5));if(b<.49)g=mix(texture2D(uCar,a),g,smoothstep(.41,.48,b));return g;}',
    // les vagues du rivage : elles naissent à une dizaine de mètres, se redressent, déferlent et arrivent au bord. x = hauteur, y = force, z = où on en est dans la vague (.5 = la crête)
    'uniform sampler2D uMou;uniform vec4 uFixe,uRiv;',
    'vec3 rivage(vec2 r,float bo,float me){float n=texture2D(uBruit,r*.021+uFixe.xy).b;float ph=bo/5.6+uRiv.x+n*1.5;float i=floor(ph),w=ph-i;float a=smoothstep(12.,6.,bo)*smoothstep(-.1,.9,bo)*me*uRiv.y;a*=.35+.65*smoothstep(.36,.60,texture2D(uBruit,r*.021+uFixe.xy+vec2(i*.37,i*.61)).b);float h=smoothstep(.30,.5,w)*(1.-smoothstep(.5,1.,w));return vec3(h,a,w);}'
  ].join('\n');
  // la mousse qui se troue en s'effaçant : s = force de 0 à 1
  var MOUSSE = 'float mousse(vec2 r,float s){vec4 m=texture2D(uMou,r*.15+uFixe.zw);float v=m.r*.60+m.g*.30+m.b*.22;return smoothstep(1.02-s,1.34-s,v+.12*s);}';
  var PIX = [
    ENTETE,
    MOUSSE,
    'uniform vec3 uTop,uBot,uSunD,uSunC,uLum,uFogC;uniform float uMoon,uNua,uFn,uFf,uVent,uGris,uPluie,uNuit,uJour;uniform vec4 uRo[NR];',
    'varying vec3 vR;varying float vF;',
    // la pente des vaguelettes d'une couche, remise dans le sens du monde
    'vec4 couche(vec2 r,vec4 m,vec2 o){vec4 t=texture2D(uBruit,vec2(dot(m.xy,r),dot(m.zw,r))+o);vec2 s=t.rg*2.-1.;float k=1./length(m.xy);return vec4((m.xy*s.x+m.zw*s.y)*k,t.b,t.a);}',
    'vec3 ciel(vec3 d){float h=clamp(d.y,0.,1.);vec3 c=mix(uBot,uTop,pow(h,.6));return mix(c,vec3(1.,.70,.40),exp(-h*8.5)*.58*uNua*(1.-uMoon));}',
    // les ronds dans l'eau (entrée, sortie, nage)
    'vec3 ronds(vec2 r){vec3 o=vec3(0.);for(int i=0;i<NR;i++){vec4 q=uRo[i];if(q.w<=0.)continue;vec2 d=r-q.xy;float l=length(d),R=q.z*2.6+.25,a=(l-R)*3.2;float e=exp(-a*a*.35)*q.w*exp(-q.z*1.1);o.xy+=d/max(l,.05)*cos(a*1.8)*e*1.5;o.z+=exp(-a*a*2.5)*q.w*exp(-q.z*1.5);}return o;}'
  ].join('\n');
  var SOMMET = [
    'precision highp float;', ENTETE, 'uniform vec2 uDec;varying vec3 vR;varying float vF;uniform float uCamY;',
    'void main(){vec3 p=position;vec2 r=p.xz+uDec;float l=length(r);',
    'if(l<62.){vec4 c=carte(r);float k=(1.-smoothstep(36.,60.,l))*smoothstep(1.5,13.,c.g*32.)*step(.5,c.b);vec4 s=sin(uKx*r.x+uKz*r.y+uPh);p.y+=k*(uHou*(dot(s,uAm)-1.)+' + REG.HAUT.toFixed(3) + ');',
    '\n#ifdef FIN\nfloat bo=c.g*32.;if(c.b>.5&&bo<13.&&l<56.){vec3 v=rivage(r,bo,c.a);float q=smoothstep(.6,4.5,bo);p.y+=(1.-smoothstep(44.,56.,l))*v.y*(v.x*mix(.13,.50,q)-.34*q);}\n#endif\n',
    '}',
    'vR=vec3(r.x,p.y+uMer-uCamY,r.y);vec4 m=modelViewMatrix*vec4(p,1.);vF=-m.z;gl_Position=projectionMatrix*m;}'
  ].join('\n');
  var PIX_DESSUS = [
    'precision highp float;', PIX, 'uniform vec3 uCb,uCc,uCm,uCp,uCg,uCf;uniform vec4 uReg;',
    'void main(){float di=length(vR);vec3 V=-vR/di;vec2 r=vR.xz;vec4 ca=carte(r);if(ca.b<.03)discard;',
    'float pr=ca.r*21.,bo=ca.g*32.,mer=ca.a,large=smoothstep(2.,14.,bo)*mer;',
    // la forme de l'eau
    'vec4 a=couche(r,uM1,uO12.xy),b=couche(r,uM2,uO12.zw);vec4 co=cos(uKx*r.x+uKz*r.y+uPh)*uAm;vec2 ho=vec2(dot(co,uKx),dot(co,uKz))*uHou;',
    'float loin=smoothstep(20.,240.,di);vec2 pe=ho*2.2*large+(a.xy*.20+b.xy*.22)*mix(.55,1.,large)*(1.+uVent*.9);',
    'float mi=b.z;\n#ifdef FIN\nvec4 c3=couche(r,uM3,uO34.xy);pe+=c3.xy*.17*(1.-smoothstep(18.,90.,di))*(1.+uVent);mi=c3.z;\n#endif\n',
    // les vagues du rivage : la pente suit la direction du bord
    'vec3 riv=vec3(0.);float nR=0.;if(bo<13.&&di<150.){float me=mix(.35,1.,mer)*(1.-smoothstep(110.,150.,di));riv=rivage(r,bo,me);nR=riv.y;vec2 q2=vec2(1.6,0.);vec2 gd=vec2(carte(r+q2.xy).g-carte(r-q2.xy).g,carte(r+q2.yx).g-carte(r-q2.yx).g)*32.;float gl=length(gd);if(gl>.3){gd/=gl;float pn=riv.z<.5?.62*smoothstep(.28,.40,riv.z)*(1.-smoothstep(.42,.5,riv.z)):-.26*smoothstep(.5,.6,riv.z)*(1.-smoothstep(.7,1.,riv.z));pe+=gd*pn*nR*smoothstep(-.4,3.,bo);}}',
    'pe*=mix(1.,.55,loin);vec3 ro=di<60.?ronds(r):vec3(0.);pe+=ro.xy;',
    'vec3 N=normalize(vec3(-pe.x,1.,-pe.y));float nv=max(clamp(dot(N,V),0.,1.),V.y*.7*step(.001,nR));',
    // la couleur : du bord au large
    'vec3 eau=mix(uCb,uCc,smoothstep(.4,2.6,pr));eau=mix(eau,uCm,smoothstep(2.,8.5,pr));eau=mix(eau,uCp,smoothstep(7.,17.,pr+a.z*3.-1.5));eau=mix(uCf*(1.-.35*smoothstep(1.,3.5,pr)),eau,mer);',
    'eau=mix(eau,uCg*(1.15-.5*smoothstep(3.,14.,pr)),uGris*mix(.35,.8,mer));',
    'eau=mix(eau,uCb,nR*riv.x*.45);vec3 L=uSunD;float dN=dot(N,L);vec3 corps=eau*uLum*(.72+.42*clamp(dN,0.,1.));',
    // la lumière qui traverse les vagues
    'float cr=clamp((a.z*.55+b.z*.45-.42)*2.4,0.,1.);corps+=uCc*uLum*cr*(.10+.34*pow(max(dot(-V.xz,normalize(L.xz)),0.),2.))*(1.-.7*uGris);',
    // on voit le fond près du bord ; au loin l'eau devient pleine (le fond n'est plus dessiné)
    'float cv=sqrt(1.-(1.-V.y*V.y)*.56),op=1.-exp(-pr/cv*uReg.x*(1.+1.5*uGris));op=mix(op,1.,smoothstep(38.,76.,di));',
    // le filet de lumière sur le fond, vu à travers
    'float fi=0.;vec2 bf=r-V.xz/max(cv,.3)*pr*.75;if(di<70.){float f1=texture2D(uBruit,bf*.105+uO34.zw).a,f2=texture2D(uBruit,vec2(bf.y,-bf.x)*.133-uO34.wz).a;fi=min(f1,f2)*exp(-pr*.16)*(1.-smoothstep(30.,70.,di))*uJour;}',
    // le ciel dans l'eau
    'float F=.02+.80*pow(1.-nv,5.);vec3 R=reflect(-V,N);R.y=abs(R.y);vec3 re=ciel(normalize(R+vec3(0.,.04,0.)));',
    // le soleil (ou la lune) qui scintille
    'vec3 H=normalize(V+L);float nh=max(dot(N,H),0.);float sp=pow(nh,mix(1100.,280.,loin))*mix(6.5,2.,loin)+pow(nh,60.)*.09;sp*=uReg.z*(1.-uGris*.9);vec3 so=uSunC*min(sp,9.)*mix(1.,.55,uMoon);',
    // l'écume : au bord, sur les récifs, sur les crêtes
    'float den=a.w*.55+b.w*.75+.35*mi;float e=bo+(b.z-.5)*2.4+(a.z-.5)*2.;',
    // l'écume du rivage : la crête qui blanchit en approchant, la dentelle qu'elle laisse derrière, et le bouillon contre la terre
    'float bou=bo<13.?1.-smoothstep(3.,7.5,bo+(a.z-.5)*3.):0.;float cre=smoothstep(.40,.47,riv.z)*(1.-smoothstep(.5,.62,riv.z)),tra=smoothstep(.48,.54,riv.z)*(1.-smoothstep(.55,1.02,riv.z));',
    'float fr=bou*(cre*1.05+tra*.62)*min(1.,nR*1.3);float bd=(1.-smoothstep(.15,1.5,bo+(b.z-.5)*1.1))*(.62+.38*(1.-smoothstep(.0,.45,abs(riv.z-.5))));float li=mousse(r,clamp(max(fr,bd),0.,1.));',
    'float dl=smoothstep(.16,.50,max(b.w,texture2D(uBruit,r*.23+uO34.zw).a*.8)+mi*.25-.08);float ec=li*step(.01,max(fr,bd));ec*=mix(.5,1.,mer);',
    'ec+=smoothstep(2.1,.9,pr)*smoothstep(3.,7.,bo)*smoothstep(.45,1.,den)*(.6+.4*sin(uT*1.3+a.z*8.))*.9;',
    'float mo=smoothstep(.75-.25*uVent,.95-.23*uVent,b.z*.62+a.z*.46);float gr2=smoothstep(.42,.72,mi*.7+b.w*.35);ec+=mo*gr2*large*(.3+.9*uVent)*(1.-smoothstep(120.,260.,di)*.5);',
    'ec+=ro.z*.6;ec=clamp(ec*uReg.y,0.,.94);',
    'vec3 mousse=uLum*vec3(.63,.71,.75)*(.62+.42*mi)+uCc*uNuit*uReg.w*vec3(.15,.75,1.);',
    // on mélange (couleurs déjà multipliées par leur force)
    'vec3 c=corps*op*(1.-F)+re*F+so+uSunC*fi*fi*uReg.z*(1.-op)*.75+corps*fi*.22;float al=1.-(1.-op)*(1.-F);c=mix(c,mousse,ec);al=mix(al,1.,ec);',
    // le brouillard, puis l'horizon qui se fond dans le ciel
    'float fo=smoothstep(uFn,uFf,vF);vec3 v0=-V;vec3 hz=ciel(vec3(0.));hz*=mix(1.,.85,clamp(-v0.y*3.,0.,1.));vec3 fc=mix(uFogC,hz,smoothstep(uFf*.8,uFf*1.25,vF));c=mix(c,fc,fo);al=mix(al,1.,fo);',
    'gl_FragColor=vec4(c,al);}'
  ].join('\n');
  var PIX_DESSOUS = [
    'precision highp float;', PIX, 'uniform vec3 uZen,uHor,uAbi;uniform vec4 uReg;',
    'void main(){float di=length(vR);vec3 D=vR/di;vec2 r=vR.xz;vec4 ca=carte(r);if(ca.b<.2)discard;',
    'vec4 a=couche(r,uM2,uO12.zw),b=couche(r,uM3,uO34.xy);vec4 g=couche(r,uM1,uO12.xy);vec4 co=cos(uKx*r.x+uKz*r.y+uPh)*uAm;vec2 ho=vec2(dot(co,uKx),dot(co,uKz))*uHou;',
    'vec3 ro=di<60.?ronds(r):vec3(0.);float at=1.-smoothstep(10.,80.,di);vec2 pe=ho*1.6+g.xy*.12+(a.xy*.17+b.xy*.13*at)*(1.+.6*uVent)+ro.xy;vec3 N=normalize(vec3(-pe.x,1.,-pe.y));',
    'float ci=clamp(dot(D,N),0.,1.),k2=1.-1.7689*(1.-ci*ci);float fe=smoothstep(0.,.16,k2);',
    // dans le rond : le ciel, courbé par l'eau
    'vec3 X=normalize(1.333*D+(sqrt(max(k2,0.))-1.333*ci)*N);float so=max(dot(X,uSunD),0.);',
    'vec3 ci2=mix(uHor,uZen,pow(clamp(X.y,0.,1.),.7));ci2+=uSunC*(pow(so,260.)*6.+pow(so,18.)*.28)*(1.-.9*uGris);',
    // autour : un miroir qui montre le bleu d'en bas, avec des plis de lumière
    'float pli=pow(clamp(a.z*.5+b.z*.5,0.,1.),3.);float fil=min(a.w,texture2D(uBruit,r*.19+uO34.zw).a);',
    'vec3 mi=mix(uFogC*.55,uAbi,.4)+uFogC*(pli*1.4+fil*.5)*(.35+.9*at);',
    'vec3 c=mix(mi,ci2,fe);c+=uHor*smoothstep(.30,.0,abs(k2-.06))*.22*at;c+=uHor*fil*.35*fe*at;c=mix(c,uHor*1.1,clamp(ro.z*.8,0.,.8));',
    'float bd=(1.-smoothstep(.5,2.6,ca.g*32.+(a.z-.5)*2.))*ca.a;c=mix(c,uHor*.95,bd*.6);',
    'float fo=smoothstep(uFn,uFf*1.15,di)*mix(1.,.72,fe);c=mix(c,uFogC,fo);gl_FragColor=vec4(c,mix(1.,.86,fe*(1.-fo)));}'
  ].join('\n');
  // les rayons du soleil : un seul rectangle sur l'écran ; chaque pixel regarde quelques points le long de son regard
  var PIX_RAYONS = [
    'precision highp float;uniform sampler2D uBruit;uniform vec3 uAx,uAy,uAz,uSr,uRc;uniform vec4 uRa,uO12;varying vec2 vS;',
    'void main(){vec3 v=normalize(uAx*vS.x+uAy*vS.y+uAz);float s=0.,d=2.2;for(int i=0;i<NP;i++){float pr=uRa.x-v.y*d;if(pr>0.){vec2 q=v.xz*d+uSr.xz*pr;',
    '\n#ifdef TEL\nfloat n=texture2D(uBruit,q*.036+uO12.xy).b;\n#else\nfloat n=texture2D(uBruit,q*.026+uO12.xy).b*.6+texture2D(uBruit,vec2(q.y,-q.x)*.061+uO12.zw).b*.4;\n#endif\ns+=smoothstep(.55,.78,n)*exp(-d*.05-pr*.055)*smoothstep(0.,1.5,pr);}d*=PAS;}',
    's=s*uRa.y/float(NP);float vers=.5+.45*pow(max(dot(v,uSr)/length(uSr),0.),3.);vec3 c=uRc*(s*vers+uRa.z*pow(clamp(v.y,0.,1.),1.4));gl_FragColor=vec4(c,1.);}'
  ].join('\n');

  // ce qu'on ajoute aux blocs : les reflets de lumière qui dansent, seulement sous la mer
  var BLOC_V = 'varying vec3 vEauP;varying float vEauN;\n', BLOC_F = 'varying vec3 vEauP;varying float vEauN;uniform sampler2D uBruit;uniform vec4 uCau,uO34;uniform vec3 uSr,uCauC;\n';
  var BLOC_C = 'if(uCau.x>.001&&vEauP.y<uCau.y){float eP=uCau.y-vEauP.y;vec2 eQ=vEauP.xz+uSr.xz*eP;float e1=texture2D(uBruit,eQ*.105+uCau.zw).a,e2=texture2D(uBruit,vec2(eQ.y,-eQ.x)*.133-uCau.wz).a;float eC=min(e1,e2)*1.6+e1*e2*.8;outgoingLight*=mix(1.,.86,uCau.x);outgoingLight+=diffuseColor.rgb*uCauC*eC*uCau.x*clamp(vEauN*.8+.25,0.,1.)*exp(-eP*.075);}\n#include <opaque_fragment>';
  // le dessus des lacs du monde d'origine
  var LAC_F = 'uniform vec3 uTop,uBot,uSunD,uSunC,uLum,uCl;uniform float uMoon,uNua,uLac,uGris,uT;uniform vec4 uReg;varying vec3 vEauP;varying float vEauN;uniform sampler2D uBruit;\nvec4 lacC(vec2 r,float s,vec2 v){vec4 t=texture2D(uBruit,r*s+fract(v*uT));t.xy=t.xy*2.-1.;return t;}\n';
  var LAC_C = [
    'if(uLac>.5&&vEauN>.5){vec3 eV=normalize(cameraPosition-vEauP);vec2 eR=vEauP.xz;vec4 eA=lacC(eR,.071,vec2(.012,.008)),eB=lacC(eR.yx,.19,vec2(-.02,.03));vec2 eS=(eA.xy+eB.yx)*.15;vec3 eN=normalize(vec3(-eS.x,1.,-eS.y));',
    'float eF=.02+.8*pow(1.-clamp(dot(eN,eV),0.,1.),5.);vec3 eD=reflect(-eV,eN);float eH=clamp(abs(eD.y)+.04,0.,1.);vec3 eC=mix(mix(uBot,uTop,pow(eH,.6)),vec3(1.,.70,.40),exp(-eH*8.5)*.58*uNua*(1.-uMoon));',
    'float eG=pow(max(dot(eN,normalize(eV+uSunD)),0.),700.)*6.*uReg.z*(1.-uGris*.9);float eL=min(texture2D(uBruit,eR*.105+fract(vec2(.021,.013)*uT)).a,texture2D(uBruit,vec2(eR.y,-eR.x)*.133-fract(vec2(.017,.02)*uT)).a);',
    'vec3 eO=uCl*uLum*(.8+.35*eA.b+.9*eL);outgoingLight=mix(eO,eC,eF)+uSunC*eG;diffuseColor.a=mix(.70,1.,eF);}\n#include <opaque_fragment>'
  ].join('\n');

  // =====================================================================================
  //  4. CONSTRUIRE (une fois, pendant le menu)
  // =====================================================================================
  function nappe() {   // une grille fine (cases de 2 m, 128 m de côté) puis trois anneaux qui s'agrandissent jusqu'à 420 m : aucun trou
    var n = tel ? 48 : 128, c = tel ? 2.5 : 1, d = n / 2 * c, P = [], X = [], i, j, k, a, b;
    for (j = 0; j <= n; j++) for (i = 0; i <= n; i++) P.push(i * c - d, 0, j * c - d);
    for (j = 0; j < n; j++) for (i = 0; i < n; i++) { a = j * (n + 1) + i; X.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    var B = []; for (i = 0; i < n; i++) B.push(i); for (i = 0; i < n; i++) B.push(i * (n + 1) + n); for (i = n; i > 0; i--) B.push(n * (n + 1) + i); for (i = n; i > 0; i--) B.push(i * (n + 1));
    [120 / d, 220 / d, 420 / d].forEach(function (f) { var N = []; for (k = 0; k < B.length; k++) { N.push(P.length / 3); var s = M.fPrec || 1; P.push(P[B[k] * 3] * f / s, 0, P[B[k] * 3 + 2] * f / s); } for (k = 0; k < B.length; k++) { var k2 = (k + 1) % B.length; a = B[k]; b = B[k2]; X.push(a, b, N[k], b, N[k2], N[k]); } B = N; M.fPrec = f; });
    var g = new K.Geo(); g.setAttribute('position', new K.Attr(P, 3)); g.setIndex(X); M.pas = c; return g;
  }
  function habiller(m, cle, sv, sf, corps, un) {   // ajoute du code à un matériau du jeu, même si un autre fichier (Blocs HD) le change ensuite
    var comp = function (avant) { var f = function (s, r) {
      if (avant) avant.call(m, s, r); if (s.fragmentShader.indexOf('vEauP') >= 0) return;
      for (var k in un) s.uniforms[k] = un[k];
      s.vertexShader = sv + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEauP=(modelMatrix*vec4(position,1.)).xyz;vEauN=normal.y;');
      s.fragmentShader = sf + s.fragmentShader.replace('#include <opaque_fragment>', corps);
    }; f._eau = 1; f._av = avant; return f; };
    var clef = function (avant) { var f = function () { var a = F._av; return cle + (a ? a.toString().length : 0) + avant.call({ onBeforeCompile: a || F }); }; f._eau = 1; return f; };
    // chaque nouvelle valeur est emballée à son tour (l'ancienne reste utilisable par celui qui l'avait gardée)
    var F = comp(m.onBeforeCompile), G = clef(m.customProgramCacheKey);
    Object.defineProperty(m, 'onBeforeCompile', { configurable: true, enumerable: true, get: function () { return F; }, set: function (v) { F = v && v._eau ? v : comp(v); } });
    Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, enumerable: true, get: function () { return G; }, set: function (v) { G = v && v._eau ? v : clef(v); } });
    m.needsUpdate = true;
  }
  function construire(o) {
    O = o; game = O.game; K = O.K; I = K.I; tel = document.documentElement.classList.contains('touch');
    var Sh = game.skyMat.constructor, C = K.Couleur, V3 = K.V3, sk = game.skyMat.uniforms, i;
    var v4 = function (a, b, c, d) { return [a || 0, b || 0, c || 0, d || 0]; };
    M.F = carte(256, 1, 2); M.F.p2 = new Float32Array(65536); M.F.w2 = new Uint8Array(65536); M.F.s = new Uint8Array(65536); M.F.s2 = new Uint8Array(65536); M.F.sol = new Uint8Array(262144); M.F.solTex = texture(M.F.sol, 256, false); M.F.quand = -9; grande();
    var nr = tel ? 4 : 8; M.ro = []; for (i = 0; i < nr; i++) M.ro.push([0, 0, 0, 0]);
    U = {
      uCar: u(M.F.tex), uCarG: u(M.G.tex), uBruit: u(fairBruit()), uMou: u(fairMousse()), uFixe: u(v4()), uRiv: u(v4()), uSol: u(M.F.solTex), uFen: u(v4()), uGlo: u(v4()), uM1: u(v4()), uM2: u(v4()), uM3: u(v4()), uO12: u(v4()), uO34: u(v4()), uKx: u(v4()), uKz: u(v4()), uPh: u(v4()), uAm: u(v4()),
      uHou: u(.1), uT: u(0), uMer: u(MER), uCamY: u(0), uDec: u([0, 0]), uTop: sk.top, uBot: sk.bottom, uSunD: u(game.sunDir), uSunC: sk.sunCol, uMoon: sk.moon, uNua: u(0), uLum: u(new C()), uFogC: u(new C()), uFn: u(1), uFf: u(100),
      uVent: u(0), uGris: u(0), uPluie: u(0), uNuit: u(0), uJour: u(1), uRo: u(new Float32Array(nr * 4)), uReg: u([REG.CLAIR, REG.ECUME, REG.SOLEIL, REG.LUEUR_NUIT]),
      uCb: u(new C(COUL.bord)), uCc: u(new C(COUL.clair)), uCm: u(new C(COUL.moyen)), uCp: u(new C(COUL.profond)), uCg: u(new C(COUL.gris)), uCf: u(new C(COUL.fleuve)), uCl: u(new C(COUL.lac)), uLac: { get value() { return M.on && REG.LACS && I.world === 'iles' ? 1 : 0; } },
      uZen: u(new C()), uHor: u(new C()), uAbi: u(new C()), uAx: u(new V3()), uAy: u(new V3()), uAz: u(new V3()), uSr: u(new V3(0, 1, 0)), uRc: u(new C()), uRa: u(v4()), uCau: ici(v4()), uCauC: u(new C())
    };
    [U.uM1, U.uM2, U.uM3].forEach(function (m, n) { var q = COUCHES[n], a = cos(q.a) / q.s, b = sin(q.a) / q.s; m.value = [a, b, -b, a]; });
    HOULE.forEach(function (h, n) { var k = TAU / h[1]; U.uKx.value[n] = cos(h[0]) * k; U.uKz.value[n] = sin(h[0]) * k; U.uAm.value[n] = h[2]; });
    var def = { NR: nr }; if (!tel) def.FIN = 1;
    M.dessus = new Sh({ uniforms: U, defines: def, vertexShader: SOMMET, fragmentShader: PIX_DESSUS, transparent: true, depthWrite: false, side: 2, premultipliedAlpha: true, fog: false });
    M.dessous = new Sh({ uniforms: U, defines: { NR: nr }, vertexShader: SOMMET, fragmentShader: PIX_DESSOUS, transparent: true, depthWrite: false, side: 2, fog: false });
    var s = M.surface = new K.Mesh(nappe(), M.dessus); s.frustumCulled = false; s.matrixAutoUpdate = false; s.matrixWorldAutoUpdate = false; s.renderOrder = 2; s.name = 'eau'; s.onBeforeRender = function (r, sc, cam) { try { avantDessin(cam); } catch (e) { if (!panne) { panne = true; console.error('eau', e); } } };
    // les rayons
    var gp = new K.Geo(); gp.setAttribute('position', new K.Attr([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    var np = tel ? REG.PASSAGES_TEL : REG.PASSAGES_ORDI;
    M.rayons = new K.Mesh(gp, new Sh({ uniforms: U, defines: tel ? { NP: np, PAS: '1.95', TEL: 1 } : { NP: np, PAS: '1.65' }, vertexShader: 'varying vec2 vS;void main(){vS=position.xy;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: PIX_RAYONS, transparent: true, depthTest: false, depthWrite: false, blending: 2, fog: false }));
    M.rayons.frustumCulled = false; M.rayons.matrixAutoUpdate = false; M.rayons.renderOrder = 60; M.rayons.visible = false;
    // les grains
    var ng = tel ? REG.GRAINS >> 1 : REG.GRAINS, gg = new K.Geo(), A = [], r = OC.outils.hasard(99); for (i = 0; i < ng * 3; i++) A.push(r()); gg.setAttribute('position', new K.Attr(A, 3));
    M.uG = { uC: u(new V3()), uT: U.uT, uCol: u(new C()), uTa: u(1), uAl: u(.5) };
    M.grains = new game.stars.constructor(gg, new Sh({ uniforms: M.uG, vertexShader: 'precision highp float;uniform vec3 uC;uniform float uT,uTa;varying float vA;void main(){vec3 b=vec3(22.,13.,22.);vec3 p=(fract(position-uC/b+vec3(sin(uT*.11+position.z*9.)*.02,uT*.006*(position.x-.35),cos(uT*.09+position.x*8.)*.02))-.5)*b;vec4 m=viewMatrix*vec4(p+cameraPosition,1.);float d=length(p);vA=smoothstep(11.,5.,d)*smoothstep(.35,1.6,d)*(.45+.55*sin(uT*1.3+position.y*40.));gl_Position=projectionMatrix*m;gl_PointSize=clamp(uTa*(.6+fract(position.x*37.))/max(-m.z,.3),1.,uTa*.06);}', fragmentShader: 'precision mediump float;uniform vec3 uCol;uniform float uAl;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.1,d)*vA*uAl;if(a<.01)discard;gl_FragColor=vec4(uCol,a);}', transparent: true, depthWrite: false, fog: false }));
    M.grains.frustumCulled = false; M.grains.renderOrder = 4; M.grains.visible = false;
    O.racine.add(s, M.rayons, M.grains);
    // les blocs et les lacs
    habiller(game.mats.opaque, 'eau', BLOC_V, BLOC_F, BLOC_C, { uBruit: U.uBruit, uCau: U.uCau, uO34: U.uO34, uSr: U.uSr, uCauC: U.uCauC });
    if (REG.LACS && game.mats.water) habiller(game.mats.water, 'lac', BLOC_V, LAC_F, LAC_C, { uBruit: U.uBruit, uTop: U.uTop, uBot: U.uBot, uSunD: U.uSunD, uSunC: U.uSunC, uLum: U.uLum, uCl: U.uCl, uMoon: U.uMoon, uNua: U.uNua, uLac: U.uLac, uGris: U.uGris, uT: U.uT, uReg: U.uReg });
    // l'image qui ondule : une ligne dans le dernier passage du jeu
    M.ond = ici([0, 0]);
    var op = game.outputPass, mo = op && op.material, cible = 'texture2D( tDiffuse, vUv )';
    if (mo && REG.ONDULE && mo.fragmentShader.indexOf(cible) > 0 && mo.fragmentShader.indexOf('varying vec2 vUv;') > 0) { mo.uniforms.uEauO = M.ond; mo.fragmentShader = mo.fragmentShader.replace('varying vec2 vUv;', 'varying vec2 vUv;\nuniform vec2 uEauO;').replace(cible, 'texture2D( tDiffuse, vUv + uEauO.x * vec2( sin( vUv.y * 13. + uEauO.y ) + .5 * sin( vUv.y * 29. - uEauO.y * 1.7 ), .8 * cos( vUv.x * 11. + uEauO.y * 1.2 ) ) )'); mo.needsUpdate = true; }
    // la lumière sous l'eau : on reprend celle du socle, en plus turquoise près de la surface
    var pal = O.palette; O.palette = function (p) { var q = pal.call(this, p); return q === p || !M.on ? q : teinte(q); };
    c1 = new C(); c2 = new C(); c3 = new C(); M.vieux = { eau: O.eau, tex: O.eauTex };
    pret = true; actif(REG.ACTIF);
  }
  var c1, c2, c3;
  function teinte(q) {
    var c = game.camera.position, F = OC.REG.FOSSE; if (hyp(c.x - F.x, c.z - F.z) < F.r + 40) return q;
    var f = lisse((MER - c.y) / 18), nuit = O.jour ? O.jour().night : 0, kn = 1 - .68 * nuit, gr = 1 - .3 * (U ? U.uGris.value : 0);
    q.fog.set(0x2fb9d3).lerp(c1.set(0x0b5a96), f).multiplyScalar(kn * gr); q.top.copy(q.fog).multiplyScalar(1.15); q.bottom.copy(q.fog);
    q.hs.set(0xb4f0ff).lerp(c1.set(0x6fb8e8), f).multiplyScalar(1 - .5 * nuit); q.hg.set(0x3f9fae).lerp(c1.set(0x174a78), f).multiplyScalar(1 - .5 * nuit);
    q.near = 1 + 2 * f; q.far = (86 - 26 * f) * (1 - .22 * nuit); q.sunI = (1.5 - .7 * f) * (1 - .5 * nuit); q.hi = (1.3 - .3 * f) * (1 - .35 * nuit); return q;
  }
  function actif(oui) {
    REG.ACTIF = !!oui; if (!pret) return; M.on = REG.ACTIF; M.surface.visible = M.on;
    O.eau = M.on ? M.surface : M.vieux.eau; O.eauTex = M.on ? null : M.vieux.tex; M.vieux.eau.visible = !M.on; O.fauxFond.visible = !M.on;
    if (!M.on) { M.rayons.visible = M.grains.visible = false; U.uCau.value[0] = 0; M.ond.value[0] = 0; }
  }

  // =====================================================================================
  //  5. À CHAQUE IMAGE
  // =====================================================================================
  function lum(c) { return c.r * .3 + c.g * .59 + c.b * .11; }
  function avantDessin(cam) {   // juste avant de dessiner la nappe : la vraie position de la caméra
    var p = cam.position, s = M.surface, a, i, q, t = T, c = M.pas, G = M.G, F = M.F; if (cam.parent && cam.parent.type !== 'Scene') p = c0.setFromMatrixPosition(cam.matrixWorld);
    var sx = Math.round(p.x / c) * c, sz = Math.round(p.z / c) * c, e = s.matrixWorld.elements; e[12] = sx; e[13] = MER; e[14] = sz;
    U.uDec.value[0] = sx - p.x; U.uDec.value[1] = sz - p.z; U.uCamY.value = p.y; U.uT.value = t % 6283.185;
    a = U.uGlo.value; a[0] = p.x - G.vx; a[1] = p.z - G.vz; a[2] = 1 / (G.n * G.pas);
    a = U.uFen.value; if (F.pretes) { a[0] = p.x - F.vx; a[1] = p.z - F.vz; a[2] = 1 / F.n; } else { a[0] = 1e6; a[2] = 1; }
    for (i = 0; i < 3; i++) { q = COUCHES[i]; var m = U['uM' + (i + 1)].value, x = fract(m[0] * p.x + m[1] * p.z + M.def * q.vx), z = fract(m[2] * p.x + m[3] * p.z + M.def * q.vz), v = i < 2 ? U.uO12.value : U.uO34.value, j = i === 1 ? 2 : 0; v[j] = x; v[j + 1] = z; }
    var cx = fract(t * .021), cz = fract(t * .013); U.uO34.value[2] = fract(p.x * .105 + cx); U.uO34.value[3] = fract(p.z * .105 + cz);
    a = U.uFixe.value; a[0] = fract(p.x * .021); a[1] = fract(p.z * .021); a[2] = fract(p.x * .15); a[3] = fract(p.z * .15); a = U.uRiv.value; a[0] = t / REG.RESSAC % 1000; a[1] = REG.VAGUES * (.8 + .5 * U.uVent.value);
    U.uCau.value[1] = MER; U.uCau.value[2] = cx; U.uCau.value[3] = cz;
    for (i = 0; i < 4; i++) U.uPh.value[i] = (U.uKx.value[i] * p.x + U.uKz.value[i] * p.z + t * HOV[i]) % TAU;
    for (i = 0; i < M.ro.length; i++) { a = M.ro[i]; q = U.uRo.value; q[i * 4] = a[0] - p.x; q[i * 4 + 1] = a[1] - p.z; q[i * 4 + 2] = a[2]; q[i * 4 + 3] = a[3]; }
    // les couleurs du moment (le ciel est déjà réglé : heure, Blocs HD, météo)
    var sk = game.skyMat.uniforms, fog = game.scene.fog, sun = game.sun, he = game.hemi, n = game.night || 0, sy = max(.2, game.sunDir.y);
    U.uNua.value = sk.uNua ? sk.uNua.value : 0; U.uFogC.value.copy(fog.color); U.uFn.value = fog.near; U.uFf.value = max(fog.near + 1, fog.far);
    U.uLum.value.copy(sun.color).multiplyScalar(sun.intensity * sy * .32).add(c3.copy(he.color).multiplyScalar(he.intensity * .30)); U.uNuit.value = n;
  }
  var HOV = HOULE.map(function (h) { return Math.sqrt(9.8 * TAU / h[1]) * .62; }), c0;
  // la hauteur de la vague dessinée à cet endroit (pour faire tanguer une bouée ou un bateau) : 0 = mer plate
  OC.vague = function (x, z) { if (!pret || !M.on) return 0; var s = 0, i; for (i = 0; i < 4; i++) s += U.uAm.value[i] * sin(U.uKx.value[i] * x + U.uKz.value[i] * z + T * HOV[i]); return U.uHou.value * (s - 1) + REG.HAUT; };

  // un rond dans l'eau
  function rond(x, z, f) { var i, b = null; for (i = 0; i < M.ro.length; i++) if (!(M.ro[i][3] > 0)) { b = M.ro[i]; break; } if (!b) { b = M.ro[0]; for (i = 1; i < M.ro.length; i++) if (M.ro[i][2] > b[2]) b = M.ro[i]; } b[0] = x; b[1] = z; b[2] = 0; b[3] = f; }
  OC.rondDansLEau = function (x, z, f) { if (pret && M.on) rond(x, z, f || .6); };
  // des gouttes sur l'écran pendant une seconde
  function gouttes() {
    var el = M.go, c, x, i, w = 480, h; h = Math.round(w * innerHeight / innerWidth);
    if (!el) { el = M.go = document.createElement('canvas'); el.id = 'eau-gouttes'; el.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:5;opacity:0'; document.body.appendChild(el); }
    el.width = w; el.height = h; c = el.getContext('2d');
    for (i = 0; i < 34; i++) {
      var a = Math.random() * w, b = Math.random() * h * .9, r = 3 + Math.random() * Math.random() * 13, l = r * (1 + Math.random() * .5); if (abs(a - w / 2) < 60 && abs(b - h / 2) < 40) continue;
      x = c.createRadialGradient(a - r * .25, b + l * .35, r * .1, a, b, l); x.addColorStop(0, 'rgba(255,255,255,.42)'); x.addColorStop(.55, 'rgba(190,235,255,.16)'); x.addColorStop(.88, 'rgba(20,80,120,.26)'); x.addColorStop(1, 'rgba(20,80,120,0)');
      c.fillStyle = x; c.beginPath(); c.ellipse(a, b, r, l, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(a - r * .32, b - l * .42, r * .2, r * .13, -.6, 0, TAU); c.fill();
      if (r > 8) { x = c.createLinearGradient(0, b - l * 5, 0, b); x.addColorStop(0, 'rgba(210,240,255,0)'); x.addColorStop(1, 'rgba(210,240,255,.17)'); c.fillStyle = x; c.fillRect(a - r * .45, b - l * 5, r * .9, l * 5); }
    }
    el.style.transition = 'none'; el.style.transform = 'translateY(-2%) scale(1.03)'; el.style.opacity = 1; void el.offsetWidth; el.style.transition = 'opacity 1.1s ease-in .15s,transform 1.3s ease-in'; el.style.opacity = 0; el.style.transform = 'translateY(4%) scale(1.05)';
  }
  function plouf(x, z, f) {
    rond(x, z, min(1.3, f)); M.ploufs.push([T + .22, x, z, f * .7], [T + .5, x, z, f * .45]);
    var e = game.effects; if (e.burst) e.burst(c0.set(x, MER + .1, z), [0xffffff, 0xdff8ff, 0x9fe6ff], bas(10 + 16 * f), 3 + 2.4 * f, .7, .11, 12);
    if (e.puff) e.puff(c0.set(x, MER + .15, z), { n: 3 + bas(4 * f), color: 0xf2fcff, size: .35, grow: 1.3, life: .6, rise: 1.1, spread: .7, alpha: .6 });
  }
  function maj(dt) {
    if (!pret) return; T += dt; M.def = (M.def || 0) + dt * (1 + .9 * U.uVent.value); if (!M.on) return;
    var cam = game.camera, c = cam.position, pl = game.player, p = pl.pos, sous = !!O.palActive && !O.dansFosse && OC.eau(c.x, min(c.y, MER - .05), c.z), bas0 = c.y < MER, me = window.MCMeteo || M.meteo0, k = min(1, dt * 1.5), a, i;
    // les cartes, un petit morceau à chaque image
    if (!O.dansFosse) { avancerGrande(1.6); var F = M.F; avancerFine(c, !F.pretes || max(abs(c.x - F.vx - 128), abs(c.z - F.vz - 128)) > 110); }
    // la météo
    var ve = max(0, min(1, (me.vent || 0) * .75 + (me.orage || 0) * .45)), gr = max(lisse(((me.nuages || 0) - .45) / .5) * .55, (me.pluie || 0) * .85, me.orage || 0);
    U.uVent.value += (ve - U.uVent.value) * k; U.uGris.value += (gr - U.uGris.value) * k; U.uPluie.value = me.pluie || 0; U.uHou.value = REG.CALME + (REG.TEMPETE - REG.CALME) * U.uVent.value;
    var n = game.night || 0, jour = (1 - .85 * n) * (1 - .8 * U.uGris.value); U.uJour.value = jour;
    M.surface.visible = !O.dansFosse; O.fauxFond.visible = false; var ma = bas0 ? M.dessous : M.dessus; if (M.surface.material !== ma) M.surface.material = ma;
    // la direction du soleil dans l'eau (il descend plus droit)
    var L = game.sunDir, hx = L.x * .72, hz = L.z * .72, hy = Math.sqrt(max(.2, 1 - hx * hx - hz * hz)); U.uSr.value.set(hx / hy, 1, hz / hy);
    if (bas0) {
      var cr = Math.exp(-Math.pow((sin(((I.dayT == null ? .3 : I.dayT) - .25) * TAU) + .04) / .18, 2)) * (1 - n * .6), f = 1 - .84 * n, g = U.uGris.value;
      U.uZen.value.set(0x7fdcf5).lerp(c1.set(0x9a8ad0), .4 * cr).lerp(c1.set(0x9fb4bd), .7 * g).multiplyScalar(.72 * f); U.uHor.value.set(0xbdf0fa).lerp(c1.set(0xffc08a), .65 * cr).lerp(c1.set(0xb8c8cc), .7 * g).multiplyScalar(.70 * f); U.uAbi.value.set(0x0a4f80).multiplyScalar(f);
    }
    // sous l'eau : rayons, reflets, image qui ondule
    var lent = tel && game.mobile && game.mobile.niveau > 2, pr = MER - c.y, au = c.y < MER + 1 && !O.dansFosse && sous;
    M.rayons.visible = au && REG.RAYONS > 0 && !lent;
    if (M.rayons.visible) {
      var e = cam.matrixWorld.elements, ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * cam.aspect; U.uAx.value.set(e[0] * tx, e[1] * tx, e[2] * tx); U.uAy.value.set(e[4] * ty, e[5] * ty, e[6] * ty); U.uAz.value.set(-e[8], -e[9], -e[10]);
      U.uRc.value.copy(game.skyMat.uniforms.sunCol.value).lerp(c1.set(0x9ff2ff), .6); a = U.uRa.value; a[0] = pr; a[1] = REG.RAYONS * (tel ? .85 : 1.25) * (.12 + .88 * jour); a[2] = .16 * (.2 + .8 * jour) * Math.exp(-pr * .05);
    }
    U.uCau.value[0] = au ? REG.CAUSTIQUES * (.12 + .88 * jour) : 0; U.uCauC.value.copy(game.skyMat.uniforms.sunCol.value).lerp(c1.set(0xc8fff4), .45).multiplyScalar(1.5);
    M.ond.value[0] = au && !lent ? REG.ONDULE : 0; M.ond.value[1] = T * 1.7 % 6283.185;
    // les grains
    M.grains.visible = au || !!O.dansFosse && OC.eau(c.x, c.y, c.z);
    if (M.grains.visible) { M.uG.uC.value.copy(c); M.uG.uTa.value = innerHeight * game.renderer.getPixelRatio() * .034; if (O.dansFosse) { M.uG.uCol.value.set(0x35566e); M.uG.uAl.value = .28; } else { M.uG.uCol.value.set(0xd8fbff).multiplyScalar(.35 + .75 * jour); M.uG.uAl.value = .5; } }
    // les ronds : ils grandissent et s'effacent ; en nageant, on laisse une trace
    for (i = 0; i < M.ro.length; i++) { a = M.ro[i]; if (a[3] > 0) { a[2] += dt; if (a[2] > 3.6) a[3] = 0; } }
    for (i = M.ploufs.length - 1; i >= 0; i--) if (T > M.ploufs[i][0]) { a = M.ploufs[i]; M.ploufs.splice(i, 1); rond(a[1], a[2], a[3]); }
    if (O.dansFosse) { M.pieds = M.tete = null; return; }
    var vh = pl.vehicle, pieds = !vh && OC.eau(p.x, p.y + .3, p.z) && p.y > MER - 4, tete = !vh && O.teteSousEau;
    if (M.pieds != null && I.mode === 'playing' && T > M.sauteT) {
      if (pieds && !M.pieds) { plouf(p.x, p.z, max(.35, min(1.3, abs(M.vy || 0) / 9))); M.sauteT = T + .5; }
      else if (!pieds && M.pieds && !vh && p.y > MER - .5 && p.y < MER + 3) { plouf(p.x, p.z, .4); M.sauteT = T + .5; }
      else if (M.tete && !tete && p.y > MER - 3) { rond(p.x, p.z, .7); O.bulles(p.x, MER, p.z, 3); M.sauteT = T + .3; }
    }
    if (M.camS && !sous && c.y > MER - 1 && c.y < MER + 5 && I.mode === 'playing') gouttes(); M.camS = sous;
    M.pieds = pieds; M.tete = tete; M.vy = pl.vel.y;
    if (pieds && p.y > MER - 2.2) { var v = hyp(pl.vel.x, pl.vel.z); if ((M.nage = (M.nage || 0) - dt * (v > 1 ? 1 : .35)) < 0) { M.nage = .55; rond(p.x, p.z, v > 1 ? .42 : .2); } }
  }

  // ---------- branchement ----------
  var jeu0 = OC.jeu;
  if (jeu0) OC.jeu = function (g) { var r = jeu0.apply(OC, arguments), o = g.ocean; try { if (o && !pret && !g.low) { M.ploufs = []; M.sauteT = 0; M.def = 0; M.meteo0 = {}; c0 = new o.K.V3(); construire(o); } } catch (e) { console.error('eau', e); pret = false; } return r; };
  OC.module({
    id: 'eau',
    init: function (o) { if (!pret && !o.game.low) { M.ploufs = []; M.sauteT = 0; M.def = 0; M.meteo0 = {}; c0 = new o.K.V3(); construire(o); } },
    update: function (dt) { maj(dt); }
  });
  window.MCEau = { REG: REG, actif: actif, get U() { return U; }, M: M, PIX: PIX, ENTETE: ENTETE, get T() { return T; }, get pret() { return pret && M.on; }, reglage: function () { if (U) U.uReg.value = [REG.CLAIR, REG.ECUME, REG.SOLEIL, REG.LUEUR_NUIT]; } };
})();
