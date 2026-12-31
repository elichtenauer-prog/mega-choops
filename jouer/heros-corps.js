/* MEGA CHOOPS - les corps des personnages (décembre 2026). Suite de heros-vivants.js.
   Lit le modèle d'origine (couleurs, tenue, armure, chapeau...) et en tire une seule géométrie posée sur le squelette. */
(function () {
  'use strict';
  var M = window.MCHeros; if (!M) return;
  var _ = M._, SC = _.SC, IX = M.IX, N = _.N, visage = _.visage, doux = _.doux, mix = _.mix, fonce = _.fonce, melange = _.melange, coul = _.coul, tel = _.tel, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
  var TISSU = _.TISSU, PEAU = _.PEAU, CUIR = _.CUIR, METAL = _.METAL, POIL = _.POIL, H = 1.51;

  /* ---------- la matière commune : grain du tissu, peau douce, cuir et métal qui accrochent la lumière ---------- */
  var mat0 = null;
  // la façon dont chaque matière prend la lumière, commune aux héros sculptés (heros-sculptes.js)
  M.eclat = {
    matieres: function (w) { return 'float tP=1.-smoothstep(.0,.12,abs(' + w + '-.25)),tC=1.-smoothstep(.0,.12,abs(' + w + '-.5)),tM=1.-smoothstep(.0,.12,abs(' + w + '-.75)),tH=smoothstep(.88,1.,' + w + '),tT=1.-smoothstep(.0,.12,' + w + ');'; },
    lumiere: 'vec3 vB=normalize(vViewPosition),nB=normalize(normal);float ri=clamp(1.-max(dot(nB,vB),0.),0.,1.);vec3 lB=normalize((viewMatrix*vec4(.35,.8,.32,0.)).xyz);float sp=max(dot(nB,normalize(lB+vB)),0.);' +
      'float hB=.5+.5*dot(nB,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);outgoingLight+=diffuseColor.rgb*pow(ri,2.6)*hB*(.42+tP*.3);' +
      'outgoingLight+=tP*diffuseColor.rgb*vec3(.20,.09,.06)*(1.-ri)*.55;' +
      'outgoingLight+=vec3(1.,.97,.9)*(tM*pow(sp,46.)*.75+tC*pow(sp,22.)*.16+tH*pow(sp,18.)*.14+tP*pow(sp,16.)*.05)*(.25+dot(outgoingLight,vec3(.4)));' +
      'outgoingLight=mix(outgoingLight,outgoingLight*.75+diffuseColor.rgb*mix(vec3(.12,.11,.10),vec3(.95,1.,1.1),smoothstep(.25,.9,hB+(nB.x)*.18))*.5,tM*.6);\n'
  };
  M.matiere = function () {
    if (mat0) return mat0; var K = _.kit(), m = mat0 = new K.Lambert({ vertexColors: true });
    m.onBeforeCompile = function (s) {
      s.vertexShader = 'attribute vec4 aE;varying vec4 vE;varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=aE;vO=position;');
      s.fragmentShader = 'varying vec4 vE;varying vec3 vO;\n' + (tel ? '' : 'float hH(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat nH(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hH(i),hH(i+vec3(1,0,0)),f.x),mix(hH(i+vec3(0,1,0)),hH(i+vec3(1,1,0)),f.x),f.y),mix(mix(hH(i+vec3(0,0,1)),hH(i+vec3(1,0,1)),f.x),mix(hH(i+vec3(0,1,1)),hH(i+vec3(1,1,1)),f.x),f.y),f.z);}\n') +
        s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + M.eclat.matieres('vE.w') +
          (tel ? '' : 'diffuseColor.rgb*=1.+tT*((nH(vO*vec3(150.,210.,150.))-.5)*.16+(nH(vO*22.)-.5)*.13)+tC*(nH(vO*60.)-.5)*.2+tH*(nH(vO*vec3(120.,14.,120.))-.5)*.20;{float us=(tT+tC)*smoothstep(.35,.75,nH(vO*9.)*.6+nH(vO*24.)*.4);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.215,.13),us*(.07+.34*smoothstep(.62,.0,vO.y)));diffuseColor.rgb*=1.-(tT+tC)*.16*(nH(vO*13.+4.)-.3);}'))
          .replace('#include <opaque_fragment>', M.eclat.lumiere + 'outgoingLight+=vE.rgb;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return 'mcHeros3' + tel; }; m.userData.mcHeros = 1; return m;
  };

  /* ---------- lire une pièce de l'ancien modèle ---------- */
  function estBoite(g) { // toutes les pointes près des coins de l'encombrement ?
    if (g.userData.mcBt !== undefined) return g.userData.mcBt; var p = g.attributes.position, b; if (!p) return (g.userData.mcBt = null); if (!g.boundingBox) g.computeBoundingBox(); b = g.boundingBox;
    var d = [b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z], m = min(d[0], d[1], d[2]) * .36 + 1e-4, ok = p.count <= 700 && min(d[0], d[1], d[2]) > .002, i;
    for (i = 0; ok && i < p.count; i++) if (min(p.getX(i) - b.min.x, b.max.x - p.getX(i)) > m && d[0] > .3 * 0 + m * 2.2 || min(p.getY(i) - b.min.y, b.max.y - p.getY(i)) > m && d[1] > m * 2.2 || min(p.getZ(i) - b.min.z, b.max.z - p.getZ(i)) > m && d[2] > m * 2.2) ok = false;
    return (g.userData.mcBt = ok ? { d: d, c: [(b.max.x + b.min.x) / 2, (b.max.y + b.min.y) / 2, (b.max.z + b.min.z) / 2] } : null);
  }
  function app(e, p) { return [e[0] * p[0] + e[4] * p[1] + e[8] * p[2] + e[12], e[1] * p[0] + e[5] * p[1] + e[9] * p[2] + e[13], e[2] * p[0] + e[6] * p[1] + e[10] * p[2] + e[14]]; }
  function lumiere(m) { var e = m.emissive; if (!e) return null; var k = m.emissiveIntensity == null ? 1 : m.emissiveIntensity; k = min(k, 2.4); return e.r + e.g + e.b > .004 ? [e.r * k, e.g * k, e.b * k] : null; }
  var moyennes = new WeakMap();
  function moyenne(m) { // couleur moyenne d'une étoffe dessinée (téléphone)
    if (moyennes.has(m)) return moyennes.get(m); var r = [m.color.r, m.color.g, m.color.b]; try { var c = document.createElement('canvas'), x, d; c.width = c.height = 4; x = c.getContext('2d'); x.drawImage(m.map.image, 0, 0, 4, 4); d = x.getImageData(0, 0, 4, 4).data; var s = [0, 0, 0], i; for (i = 0; i < 64; i += 4) { s[0] += d[i]; s[1] += d[i + 1]; s[2] += d[i + 2]; } r = r.map(function (v, k) { return v * Math.pow(s[k] / 16 / 255, 2.2); }); } catch (e) { } moyennes.set(m, r); return r;
  }
  function etoffe(F, mat, o) { // couleur, lumière et texture d'une matière d'origine
    o = o || {}; var l = mat.isMeshBasicMaterial ? [mat.color.r * .7, mat.color.g * .7, mat.color.b * .7] : lumiere(mat); if (l) o.lueur = l;
    if (mat.map && !(tel && !mat.transparent && !mat.alphaTest)) { o.texture = mat; o.col = [1, 1, 1]; } else o.col = mat.map ? moyenne(mat) : [mat.color.r, mat.color.g, mat.color.b];
    return o;
  }
  // pose un maillage d'origine sur le nouveau corps : boîte redécoupée, ou forme gardée telle quelle
  function poser(F, x, e, part, f, type, os) {
    var g = x.geometry, o = etoffe(F, x.material, { part: part, m: type, os: os }), c = o.col, bt = g.attributes.color ? null : estBoite(g);
    if (g.userData.mcB && !o.texture) { g.userData.mcB.forEach(function (b) { boiteDe(F, b, function (p) { return f(app(e, p)); }, Object.assign({}, o)); }); return; }
    if (bt && !(o.texture && (x.material.transparent || x.material.alphaTest))) { F.boite(bt.d[0], bt.d[1], bt.d[2], function (p) { return f(app(e, [p[0] + bt.c[0], p[1] + bt.c[1], p[2] + bt.c[2]])); }, c, o); return; }
    var p = g.attributes.position, uv = g.attributes.uv, cl = g.attributes.color, ix = g.index, n = ix ? ix.count : p.count, T = [], i, j; if (n > 9000) return;
    for (i = 0; i < n; i += 3) { var t = [], C = [], V = []; for (j = 0; j < 3; j++) { var q = ix ? ix.getX(i + j) : i + j; t.push(f(app(e, [p.getX(q), p.getY(q), p.getZ(q)]))); C.push(cl ? [cl.getX(q) * c[0], cl.getY(q) * c[1], cl.getZ(q) * c[2]] : c); if (o.texture && uv) V.push([uv.getX(q), uv.getY(q)]); } T.push(t.concat(C, V)); }
    F.morceau(T, o);
  }
  function rotE(rx, ry, rz) { var a = cos(rx), b = sin(rx), c = cos(ry), d = sin(ry), e = cos(rz), f = sin(rz); return function (p) { var x = c * e * p[0] - c * f * p[1] + d * p[2], y = (a * f + b * d * e) * p[0] + (a * e - b * d * f) * p[1] - b * c * p[2], z = (b * f - a * d * e) * p[0] + (b * e + a * d * f) * p[1] + a * c * p[2]; return [x, y, z]; }; }
  function boiteDe(F, b, f, o) { var r = b[7] || b[8] || b[9] ? rotE(b[7] || 0, b[8] || 0, b[9] || 0) : null; F.boite(b[0], b[1], b[2], function (p) { if (r) p = r(p); return f([p[0] + b[3], p[1] + b[4], p[2] + b[5]]); }, b[6], o); }

  /* ---------- les quatre héros, sans tenue achetée ---------- */
  var HAB = [];
  function ceinture(F, c, boucle, g) { F.tour(_.P_TORSE, [[.893, .004], [.896, .017], [.934, .017], [.938, .004]], N(20, 12), c, { part: 'corps', mx: F.L, m: CUIR, g: g || 0, pli: 40 }); if (boucle) { bo(F, .062, .05, .014, 0, .915, -.133 - (g || 0), boucle, { m: METAL }); bo(F, .036, .026, .016, 0, .915, -.134 - (g || 0), fonce(c, .6), { m: CUIR }); } }
  function bo(F, w, h, d, x, y, z, c, o, r) { o = o || {}; o.part = o.part || 'corps'; var R = r ? rotE(r[0], r[1], r[2]) : null; F.boite(w, h, d, function (p) { if (R) p = R(p); return [(p[0] + x) * (o.part === 'corps' ? F.L : 1), p[1] + y, p[2] + z]; }, c, o); }
  function surTorse(a, y, g) { var q = _.bord(_.profil(_.P_TORSE, y), a, g); return [q[0], y, q[1]]; }
  // une bande posée sur le buste : suite de [angle, hauteur], largeur
  function bande(F, pts, l, g, c, o) { var P = pts.map(function (p) { return surTorse(p[0], p[1], g); }), G = [], i; for (i = 0; i < P.length; i++) { var a = P[max(0, i - 1)], b = P[min(P.length - 1, i + 1)], n = _.vn([P[i][0], 0, P[i][2] * 1.4]), d = _.vn([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = _.vn(_.vx(d, n)); G.push([_.va(P[i], s, -l / 2), _.va(_.va(P[i], s, -l / 2 * .96), n, .008), _.va(_.va(P[i], s, l / 2 * .96), n, .008), _.va(P[i], s, l / 2)].map(function (p) { return [p[0] * F.L, p[1], p[2]]; })); } o = Object.assign({ part: 'corps', m: CUIR, pli: 45 }, o); F.grille(G, c, o); o = Object.assign({}, o, { inv: true }); }
  function deux(f) { f(-1); f(1); }
  function gilet(F, c, o) { // veste ouverte devant, posée par-dessus
    var y = N([[.985, .004], [.988, .019], [1.05, .018], [1.12, .018], [1.2, .018], [1.28, .018], [1.335, .017], [1.375, .012], [1.395, -.002]], [[.985, .004], [.988, .019], [1.12, .018], [1.25, .018], [1.35, .017], [1.39, 0]]), v = o.ouvert || .34;
    F.tour(_.P_TORSE, y, N(22, 14), c, { part: 'corps', mx: F.L, de: v, a: PI * 2 - v, m: o.m || TISSU, pli: 45 });
    deux(function (s) { bande(F, lignes(.992, 1.385, N(6, 4)).map(function (yy) { return [s * v, yy]; }), .026, .013, o.bord, { m: o.m || TISSU }); });
  }
  function lignes(a, b, n) { var r = [], i; for (i = 0; i <= n; i++) r.push(a + (b - a) * i / n); return r; }
  function sac(F, c, c2, metal, rouleau, nue) {
    var p = 'corps', w = { part: p, m: TISSU, os: 'torse' }; function O(x) { return Object.assign({}, w, x); }
    bo(F, .29, .34, .13, 0, 1.17, .185, c, O()); bo(F, .30, .13, .15, 0, 1.31, .19, fonce(c, .86), O()); bo(F, .21, .13, .06, 0, 1.08, .265, fonce(c, 1.12), O()); bo(F, .215, .04, .068, 0, 1.135, .266, fonce(c, .8), O()); deux(function (s) { bo(F, .022, .16, .012, s * .075, 1.25, .268, c2, O({ m: CUIR })); bo(F, .03, .024, .016, s * .075, 1.21, .272, metal, O({ m: METAL })); bo(F, .06, .19, .1, s * .165, 1.09, .19, fonce(c, .92), O()); });
    if (rouleau) { F.tuyau([[-.21, 1.41, .19, .004], [-.205, 1.41, .19, .055], [.205, 1.41, .19, .055], [.21, 1.41, .19, .004]], N(12, 8), rouleau, { part: p, m: TISSU, os: 'torse', pli: 40, haut: [0, 1, 0] }); deux(function (s) { F.tuyau([[s * .1, 1.41, .19, .003], [s * .1, 1.41, .19, .059], [s * .125, 1.41, .19, .059], [s * .125, 1.41, .19, .003]], N(12, 8), c2, { part: p, m: CUIR, os: 'torse', pli: 40, haut: [0, 1, 0] }); }); }
    if (!nue) deux(function (s) { bande(F, [[s * 1.75, 1.05], [s * 1.35, 1.09], [s * 1.0, 1.16], [s * .76, 1.24], [s * .66, 1.32], [s * .78, 1.392]], .038, .026, c2); });
  }
  function echarpe(F, c, bouts) {
    var n = N(16, 10), G = [], i; for (i = 0; i <= n; i++) { var a = i / n * PI * 2; G.push([sin(a) * .134 * F.L, 1.470 + .008 * sin(a * 2 + 1) - .012 * cos(a), .010 - cos(a) * .118, .043 + .006 * sin(a * 3), .95]); }
    F.tuyau(G, N(8, 6), c, { part: 'corps', os: 'cou', haut: [0, 1, 0], m: TISSU }); F.tuyau(G.map(function (p, j) { var a = j / n * PI * 2; return [p[0] * .80, p[1] + .030, .008 + (p[2] - .008) * .84, .027 + .004 * cos(a * 2), .9]; }), N(8, 6), fonce(c, .93), { part: 'corps', os: 'cou', haut: [0, 1, 0], m: TISSU });
    if (bouts) [0, 1].forEach(function (k) { var L = N(7, 4), Gr = [], j; for (j = 0; j <= L; j++) { var t = j / L, y = 1.42 - t * (.36 - k * .09), x = .035 + k * .055 + t * .02, w = .035 + .018 * t; Gr.push([[x - w, y, .138 + t * .03 + k * .016], [x, y - .006, .147 + t * .03 + k * .016], [x + w, y, .138 + t * .03 + k * .016]]); } var o = { part: 'corps', m: TISSU, os: function (p) { var a = doux(1.42, 1.34, p[1]), b = doux(1.27, 1.17, p[1]); return [[IX.cou, 1 - a], [IX.pan1, a * (1 - b)], [IX.pan2, a * b]]; } }; F.grille(Gr, function (i) { return i === L - 1 ? fonce(c, .72) : c; }, o); F.grille(Gr.map(function (r) { return r.map(function (p) { return [p[0], p[1], p[2] - .008]; }); }), fonce(c, .85), Object.assign({}, o, { inv: true })); });
  }
  function lunettes(F, c, verre, y, e) { // lunettes d'aviateur sur le front
    var n = N(20, 12), G = [], i, yy = y || .315; [[-.014, .026], [-.013, .032], [.013, .032], [.014, .026]].forEach(function (q) { var L = [], j; for (j = 0; j <= n; j++) { var a = j / n * PI * 2, b = _.bord(_.profil(_.P_TETE, yy), a, q[1] + .006); L.push([b[0], H + yy + q[0] - .02 * cos(a) * 0, b[1]]); } G.push(L); }); F.grille(G, 0x3a2a1c, { part: 'tete', m: CUIR, inv: true });
    deux(function (s) { var c0 = visage(s * .064, yy + .006, e || .047), k, m = N(14, 9), A = [], ry = s * -.34; [[.030, -.016], [.050, -.012], [.052, .006], [.043, .016], [.036, .014]].forEach(function (q) { var L = []; for (k = 0; k <= m; k++) { var a = k / m * PI * 2, x = cos(a) * q[0], z = -q[1]; L.push([c0[0] + x * cos(ry) + z * sin(ry), c0[1] + sin(a) * q[0] * .86, c0[2] - x * sin(ry) * -1 * -1 + z * cos(ry)]); } A.push(L); }); F.grille(A, c, { part: 'tete', m: METAL, pli: 40 });
      var T = [], ce = coul(verre), cc = [c0[0] - .018 * sin(ry), c0[1], c0[2] - .018 * cos(ry)]; for (k = 0; k < m; k++) T.push([cc, A[4][k + 1], A[4][k], ce, fonce(ce, .55), fonce(ce, .55)]); F.morceau(T, { part: 'tete', m: METAL, lueur: fonce(ce, .3), ombre: false }); });
    bo(F, .03, .016, .016, 0, H + yy + .008, visage(0, yy, (e || .047) + .007)[2], c, { part: 'tete', m: METAL });
  }
  function frange(F, c, L) { L.forEach(function (m) { SC.meche(F, c, m[0].map(function (p) { return visage(p[0], p[1], p[2]); }), m[1], { haut: [0, 1, 0], plat: .5 }); }); }
  var gants = function (F, m, peau) { deux(function (s) { SC.main(F, s, m === peau ? peau : m, m === peau ? PEAU : CUIR); if (m !== peau) F.tour(_.P_BRAS, [[-.44, .002], [-.446, .015], [-.488, .015], [-.494, .004], [-.492, -.04]], N(14, 8), fonce(m, .8), { part: s < 0 ? 'brasG' : 'brasD', base: 1.375, cx: s * .226 * F.L, m: CUIR, pli: 40 }); }); };
  function poche(F, s, y, c) { var X = s * .097 * F.L; bo(F, .022, .1, .085, 0, 0, 0, c, { part: s < 0 ? 'jambeG' : 'jambeD' }); F.t.pop(); F.boite(.024, .1, .09, function (p) { return [X + s * .092 + p[0], y + p[1], p[2]]; }, c, { part: s < 0 ? 'jambeG' : 'jambeD', m: TISSU }); F.boite(.03, .03, .094, function (p) { return [X + s * .094 + p[0], y + .042 + p[1], p[2]]; }, fonce(c, .82), { part: s < 0 ? 'jambeG' : 'jambeD', m: TISSU }); }
  function genou(F, s, c, c2) { var X = s * .097 * F.L, p = s < 0 ? 'jambeG' : 'jambeD', G = [], i, j; F.tour(_.P_JAMBE, [[-.31, .0], [-.32, .011], [-.45, .012], [-.46, .0]], N(16, 9), c2, { part: p, base: .86, cx: X, mx: F.L, m: CUIR, pli: 40 }); for (i = 0; i <= N(5, 3); i++) { var v = i / N(5, 3) * 2 - 1, L = []; for (j = 0; j <= N(6, 4); j++) { var a = (j / N(6, 4) * 2 - 1) * .95, q = _.bord(_.profil(_.P_JAMBE, -.385 - v * .062), a * (1 - .25 * v * v), .012 + .017 * Math.sqrt(max(0, 1 - v * v * .9)) * cos(a * 1.4)); L.push([X + q[0] * F.L, .475 - v * .062, q[1]]); } G.push(L); } F.grille(G, c, { part: p, m: CUIR, inv: false }); }

  HAB[0] = function (F, m) { // Léo, l'éclaireur des nuages : blouson, gilet, écharpe, casquette d'aviateur
    SC.torse(F, m.jacket.color, { bas: m.pants.color }); F.tour(_.P_TORSE, [[.925, .0], [.928, .014], [.985, .015], [.99, .002]], N(20, 12), fonce(m.jacket.color, .72), { part: 'corps', mx: F.L, m: TISSU }); gilet(F, m.vest.color, { bord: fonce(m.vest.color, .7), m: CUIR }); ceinture(F, m.strap.color, m.metal.color);
    deux(function (s) { SC.bras(F, s, m.sleeve.color, { revers: fonce(m.cuff.color, .9) }); bande(F, [[s * .52, 1.06], [s * .72, 1.06], [s * .95, 1.06]], .06, .018, fonce(m.vest.color, .82)); SC.jambe(F, s, m.pants.color, { bas: -.64 }); genou(F, s, 0x4a3a2c, 0x33291f); poche(F, s, .67, fonce(m.pants.color, .88)); SC.chaussure(F, s, m.boot.color, m.sole.color, { haut: .27, bout: fonce(m.boot.color, .72) }); });
    bo(F, .05, .05, .01, -.112, 1.13, -.134, m.emblem.color, { m: METAL, lueur: fonce(m.emblem.color, .25) }, [0, -.42, PI / 4]);
    gants(F, m.glove.color, null); echarpe(F, m.scarf.color, true); sac(F, m.pack.color, m.strap.color, m.metal.color, 0x9a4a2a);
  };
  HAB[1] = function (F, m) { // Maya, l'exploratrice : manches retroussées, gilet à poches, chapeau
    SC.torse(F, m.jacket.color, { bas: m.pants.color }); gilet(F, m.vest.color, { bord: fonce(m.vest.color, .74), ouvert: .42 }); ceinture(F, m.strap.color, m.emblem.color);
    deux(function (s) { SC.bras(F, s, m.sleeve.color, { court: true, peau: m.skin.color, revers: fonce(m.cuff.color, .95) }); [1.27, 1.08].forEach(function (y, i) { bande(F, [[s * .5, y], [s * .72, y], [s * .96, y]], i ? .085 : .062, .02, fonce(m.vest.color, .9), { m: TISSU }); bande(F, [[s * .49, y + (i ? .034 : .022)], [s * .72, y + (i ? .034 : .022)], [s * .97, y + (i ? .034 : .022)]], .022, .027, fonce(m.vest.color, .7), { m: TISSU }); }); SC.jambe(F, s, m.pants.color, { bas: -.58 }); poche(F, s, .66, fonce(m.pants.color, .86)); SC.chaussure(F, s, m.boot.color, m.sole.color, { haut: .32, bout: fonce(m.boot.color, 1.25) }); });
    F.tuyau([[.2, .90, -.06, .004], [.2, .895, -.06, .036], [.2, .82, -.06, .036], [.2, .815, -.06, .004]], N(10, 7), 0x5a6a48, { part: 'corps', os: 'bassin', m: METAL, haut: [1, 0, 0] });
    gants(F, m.skin.color, m.skin.color); deux(function (s) { F.tour(_.P_BRAS, [[-.45, .0], [-.455, .006], [-.478, .006], [-.482, 0]], N(12, 8), s < 0 ? m.scarf.color : 0x6a4a2a, { part: s < 0 ? 'brasG' : 'brasD', base: 1.375, cx: s * .226 * F.L, m: CUIR }); });
    echarpe(F, m.scarf.color, false); F.tuyau([[-.02, 1.39, -.10, .02], [-.01, 1.35, -.128, .036, .5], [0, 1.31, -.138, .026, .5], [.005, 1.27, -.138, .003, .5]], N(8, 5), m.scarf.color, { part: 'corps', haut: [1, 0, 0] }); sac(F, m.pack.color, m.strap.color, m.metal.color, 0x4a7a3a);
  };
  HAB[2] = function (F, m) { // Nao, le ninja : kimono croisé, ceinture nouée, bandages
    SC.torse(F, m.jacket.color, { bas: m.pants.color }); var r = m.scarf.color, g = 0xc9cdd8;
    F.tour(_.P_TORSE, N([[.86, .02], [.9, .018], [.96, .014], [1.04, .012], [1.12, .012], [1.2, .012], [1.28, .012], [1.34, .012], [1.39, .0]], [[.86, .02], [.96, .014], [1.1, .012], [1.25, .012], [1.39, 0]]), N(22, 14), m.vest.color, { part: 'corps', mx: F.L, de: .02, a: PI * 2 - .02, m: TISSU });
    bande(F, [[-.95, 1.395], [-.62, 1.34], [-.3, 1.25], [.05, 1.15], [.4, 1.05], [.7, .97]], .046, .018, r, { m: TISSU }); bande(F, [[.95, 1.395], [.62, 1.34], [.3, 1.25], [.04, 1.17]], .046, .015, fonce(r, .82), { m: TISSU });
    F.tour(_.P_TORSE, [[.90, .008], [.905, .027], [.935, .03], [.965, .026], [.97, .008]], N(22, 12), r, { part: 'corps', mx: F.L, m: TISSU }); bo(F, .06, .05, .035, -.07, .935, -.15, fonce(r, .8)); [[-.095, .16], [-.055, .21]].forEach(function (q) { bo(F, .042, q[1], .012, q[0], .90 - q[1] / 2, -.145, r, { os: function (p) { var a = doux(.9, .74, p[1]) * .7; return [[IX.bassin, 1 - a], [IX.cuisseG, a]]; } }); });
    deux(function (s) { var pb = s < 0 ? 'brasG' : 'brasD', pj = s < 0 ? 'jambeG' : 'jambeD', k; SC.bras(F, s, m.sleeve.color, {}); F.tour(_.P_BRAS, [[-.27, .0], [-.275, .013], [-.47, .012], [-.475, 0]], N(14, 8), 0x23283a, { part: pb, base: 1.375, cx: s * .226 * F.L, m: CUIR }); for (k = 0; k < 3; k++) F.tour(_.P_BRAS, [[-.30 - k * .06, .01], [-.302 - k * .06, .017], [-.318 - k * .06, .017], [-.32 - k * .06, .01]], N(14, 8), k === 1 ? r : g, { part: pb, base: 1.375, cx: s * .226 * F.L, m: METAL });
      SC.jambe(F, s, m.pants.color, {}); for (k = 0; k < 4; k++) F.tour(_.P_JAMBE, [[-.5 - k * .055, .006], [-.503 - k * .055, .016 - k * .001], [-.545 - k * .055, .013], [-.55 - k * .055, .004]], N(14, 9), k % 2 ? fonce(m.vest.color, .9) : fonce(m.vest.color, 1.15), { part: pj, base: .86, cx: s * .097 * F.L, mx: F.L, m: TISSU }); SC.chaussure(F, s, m.boot.color, m.sole.color, { haut: .19 }); });
    gants(F, m.glove.color, null); echarpe(F, r, true);
    // deux sabres croisés dans le dos
    [-1, 1].forEach(function (s) { var a = s * .62, dx = sin(a), dy = cos(a), z = .185 + (s > 0 ? .035 : 0), c = [0, 1.18]; F.tuyau([[c[0] - dx * .30, c[1] - dy * .30, z, .006], [c[0] - dx * .29, c[1] - dy * .29, z, .024, .6], [c[0] + dx * .2, c[1] + dy * .2, z, .024, .6], [c[0] + dx * .21, c[1] + dy * .21, z, .008]], N(7, 5), 0x1c1f2b, { part: 'corps', os: 'torse', m: CUIR }); F.tuyau([[c[0] + dx * .21, c[1] + dy * .21, z, .042, .5], [c[0] + dx * .225, c[1] + dy * .225, z, .042, .5]], N(9, 6), 0xd0a848, { part: 'corps', os: 'torse', m: METAL }); F.tuyau([[c[0] + dx * .22, c[1] + dy * .22, z, .017], [c[0] + dx * .35, c[1] + dy * .35, z, .016], [c[0] + dx * .355, c[1] + dy * .355, z, .003]], N(7, 5), r, { part: 'corps', os: 'torse', m: TISSU }); });
  };
  HAB[3] = function (F, m) { // Zoé, l'inventrice : pull, salopette, ceinture à outils
    var v = m.vest.color, or = m.emblem.color, k; SC.torse(F, m.jacket.color, { bas: v }); F.tour(_.P_TORSE, N([[.835, .006], [.87, .011], [.92, .013], [.97, .015], [1.02, .016], [1.03, .004]], [[.835, .006], [.9, .013], [1.02, .016], [1.03, .004]]), N(22, 12), v, { part: 'corps', mx: F.L, m: TISSU });
    F.tour(_.P_TORSE, [[1.0, .016], [1.1, .018], [1.2, .018], [1.262, .018], [1.27, .006]], N(10, 6), v, { part: 'corps', mx: F.L, m: TISSU, de: -.72, a: .72 }); bande(F, [[-.72, 1.258], [-.36, 1.262], [0, 1.264], [.36, 1.262], [.72, 1.258]], .02, .021, fonce(v, .72), { m: TISSU }); bande(F, [[-.4, 1.15], [0, 1.15], [.4, 1.15]], .08, .021, fonce(v, .84), { m: TISSU });
    deux(function (s) { bande(F, [[s * .56, 1.24], [s * .6, 1.31], [s * .72, 1.375], [s * 1.3, 1.41]], .044, .02, fonce(v, .86), { m: TISSU }); bande(F, [[PI - s * .5, 1.02], [PI - s * .42, 1.15], [PI - s * .5, 1.28], [PI - s * .8, 1.38]], .044, .02, fonce(v, .86), { m: TISSU }); bo(F, .036, .036, .014, s * .098, 1.243, -.147, 0xe8c45a, { m: METAL });
      SC.bras(F, s, m.sleeve.color, { revers: fonce(m.cuff.color, .92) }); SC.jambe(F, s, v, {}); F.tour(_.P_JAMBE, [[-.63, .0], [-.635, .02], [-.70, .022], [-.705, .0]], N(16, 9), fonce(v, 1.35), { part: s < 0 ? 'jambeG' : 'jambeD', base: .86, cx: s * .097 * F.L, mx: F.L, m: TISSU }); genou(F, s, or, fonce(v, .8)); SC.chaussure(F, s, m.boot.color, m.sole.color, { haut: .2, bout: or }); });
    ceinture(F, m.strap.color, m.metal.color, .012); [[-.15, 0xc8ccd4], [-.19, 0xd0402a], [.16, 0x3a7ad8]].forEach(function (o, i) { bo(F, .05, .08, .045, o[0], .875, -.125 + abs(o[0]) * .32, 0x6a4526, { m: CUIR, os: 'bassin' }); bo(F, .018, .07, .018, o[0], .935, -.125 + abs(o[0]) * .32, o[1], { m: METAL, os: 'bassin' }); });
    gants(F, m.skin.color, m.skin.color); echarpe(F, m.scarf.color, false); sac(F, m.pack.color, m.strap.color, m.metal.color, null); F.tuyau([[.1, 1.35, .2, .008], [.11, 1.6, .22, .005]], 5, m.metal.color, { part: 'corps', os: 'torse', m: METAL }); F.boule(.11, 1.62, .22, .02, .02, .02, 8, 0xff3b20, { part: 'corps', os: 'torse', lueur: [1.2, .15, .08] });
  };
  /* ---------- têtes : cheveux et chapeaux des héros ---------- */
  var TETE = [];
  var NAT = function (p) { var a = doux(1.80, 1.74, p[1]), b = doux(1.66, 1.56, p[1]); return [[IX.tete, 1 - a], [IX.nat1, a * (1 - b)], [IX.nat2, a * b]]; };
  TETE[0] = function (F, m) {
    var c = m.hair.color, b = m.beanie.color, k;
    SC.coque(F, c, function (a) { return a < .75 ? .30 : a < 1.35 ? mix(.29, .13, (a - .75) / .6) : a < 1.9 ? .13 : mix(.13, .05, min(1, (a - 1.9) / .6)); }, .014);
    F.tour(_.P_TETE, N([[.285, .02], [.288, .034], [.32, .036], [.35, .035], [.38, .034], [.405, .034], [.423, .035], [.428, .03]], [[.285, .02], [.288, .034], [.35, .035], [.41, .034], [.428, .03]]), N(24, 14), function (i, j) { return (j % N(6, 4)) === 0 ? fonce(b, .86) : b; }, { part: 'tete', base: H + .012, m: CUIR, vague: function (a) { return -.035 * doux(.2, -1, cos(a)); } }); F.boule(0, H + .395, .012, .124, .082, .13, N(14, 9), b, { part: 'tete', m: CUIR });
    F.tour(_.P_TETE, [[.272, .012], [.274, .042], [.305, .043], [.308, .03]], N(24, 14), fonce(b, .7), { part: 'tete', base: H + .012, m: CUIR, vague: function (a) { return -.035 * doux(.2, -1, cos(a)); } }); F.boule(0, H + .478, .012, .022, .014, .022, N(8, 6), m.scarf.color, { part: 'tete', m: TISSU });
    deux(function (s) { F.tuyau([[s * .185, H + .29, .02, .02, .5], [s * .2, H + .23, .02, .05, .35], [s * .2, H + .16, .015, .047, .32], [s * .186, H + .09, -.005, .026, .35], [s * .172, H + .05, -.02, .006, .4]], N(8, 6), fonce(b, .92), { part: 'tete', m: CUIR, haut: [1, 0, 0] }); });
    lunettes(F, m.goggle.color, m.lens.color, .335, .074); frange(F, c, [[[[-.02, .30, .016], [-.05, .285, .028], [-.085, .262, .026], [-.112, .235, .016]], .024], [[[.03, .30, .016], [.015, .28, .03], [-.02, .256, .028], [-.045, .236, .014]], .024], [[[.06, .30, .016], [.08, .28, .026], [.112, .258, .02], [.132, .23, .012]], .022]]);
  };
  TETE[1] = function (F, m) {
    var c = fonce(m.hair.color, 1.5), b = m.beanie.color, G = [], i, j, n = N(28, 16);
    SC.coque(F, c, function (a) { return a < .7 ? .29 : a < 1.3 ? mix(.28, .10, (a - .7) / .6) : a < 1.9 ? .09 : mix(.09, .03, min(1, (a - 1.9) / .6)); }, .02);
    [[.0, .30], [.01, .325], [.16, .322], [.168, .315], [.163, .308], [.0, .286]].forEach(function (q) { var L = []; for (j = 0; j <= n; j++) { var a = j / n * PI * 2, p = _.bord(_.profil(_.P_TETE, .3), a, .02 + q[0] * (1 + .1 * cos(a))), r = q[0] / .168; L.push([p[0], H + q[1] + .02 + r * r * (.045 * pow2(sin(a)) - .02 * max(0, cos(a)) - .012), p[1]]); } G.push(L); }); F.grille(G, b, { part: 'tete', m: TISSU, pli: 60, inv: true });
    F.tour(_.P_TETE, N([[.30, .022], [.33, .026], [.36, .03], [.39, .035], [.41, .038], [.425, .03]], [[.30, .022], [.36, .03], [.41, .038], [.425, .03]]), N(22, 12), b, { part: 'tete', base: H + .03, m: TISSU, vague: function (a, y) { return y > .4 ? -.012 * pow2(cos(a)) : 0; } }); F.boule(0, H + .425, .012, .112, .05, .118, N(12, 8), fonce(b, .92), { part: 'tete', m: TISSU }); F.tour(_.P_TETE, [[.302, .02], [.304, .034], [.334, .037], [.337, .026]], N(22, 12), 0x6a4a2a, { part: 'tete', base: H + .03, m: CUIR });
    F.tuyau([[.17, H + .36, -.05, .012, .4], [.21, H + .43, -.02, .02, .3], [.235, H + .5, .03, .003, .3]], 6, m.jacket.color, { part: 'tete', m: POIL });
    F.tuyau([[0, H + .225, .20, .040], [0, H + .205, .240, .050], [0, H + .19, .262, .040]], N(8, 6), m.scarf.color, { part: 'tete', m: TISSU, haut: [0, 1, 0] }); [[0, 0], [-.03, .015], [.03, .01]].forEach(function (q, i) { SC.meche(F, i ? fonce(c, 1.25) : c, [[q[0] * .3, H + .20, .235], [q[0], H + .13, .275], [q[0] * 1.6, H + .02, .28 + q[1]], [q[0] * 1.4, H - .09, .262], [q[0] * .5, H - .16 + i * .02, .275]], .046, { os: NAT, plat: .8 }); });
    frange(F, c, [[[[-.01, .31, .014], [-.05, .29, .03], [-.1, .25, .026], [-.14, .19, .014], [-.148, .13, .01]], .026], [[[.02, .31, .014], [.07, .285, .03], [.115, .245, .024], [.146, .185, .012]], .024]]);
  };
  function pow2(x) { return x * x; }
  TETE[2] = function (F, m) {
    var c = melange(m.hair.color, 0x2a3048, .4), r = m.beanie.color, n = N(20, 12), i, P;
    SC.coque(F, c, function (a) { return a < .8 ? .30 : a < 1.35 ? mix(.29, .12, (a - .8) / .55) : a < 1.9 ? .12 : mix(.12, .04, min(1, (a - 1.9) / .6)); }, .022);
    // mèches en pointes, couchées vers l'arrière
    P = N([[-.13, .34, -.02, -.8], [.13, .34, -.02, .8], [-.07, .39, -.05, -.45], [.07, .39, -.05, .45], [0, .41, -.03, 0], [-.11, .38, .06, -.7], [.11, .38, .06, .7], [-.04, .425, .05, -.2], [.045, .425, .05, .25], [-.09, .34, .14, -.6], [.09, .34, .14, .6], [0, .38, .14, 0], [-.05, .27, .18, -.35], [.05, .27, .18, .35], [0, .2, .185, 0]], [[-.12, .34, 0, -.8], [.12, .34, 0, .8], [-.05, .4, -.04, -.35], [.05, .4, -.04, .35], [0, .42, .06, 0], [-.08, .33, .14, -.6], [.08, .33, .14, .6], [0, .25, .18, 0]]);
    P.forEach(function (p, i) { var l = .15 + .03 * ((i * 5) % 3); SC.meche(F, i % 3 ? c : fonce(c, 1.3), [[p[0], H + p[1], p[2]], [p[0] + p[3] * .03, H + p[1] + .045, p[2] + .025], [p[0] + p[3] * .07, H + p[1] + .06 + .04 * cos(p[3]), p[2] + .07], [p[0] + p[3] * .12, H + p[1] + .05 + .06 * cos(p[3]), p[2] + l]], .048, { plat: .7 }); });
    frange(F, c, [[[[-.02, .285, .012], [-.05, .272, .030], [-.09, .250, .028], [-.115, .222, .014]], .020], [[[.03, .285, .012], [.012, .272, .032], [-.010, .250, .030], [-.018, .222, .014]], .018], [[[.05, .285, .012], [.075, .270, .030], [.100, .246, .026], [.112, .214, .012]], .020]]);
    F.tour(_.P_TETE, [[.283, .012], [.285, .03], [.328, .031], [.33, .014]], N(24, 14), r, { part: 'tete', base: H, m: TISSU }); bo(F, .13, .04, .014, 0, H + .306, visage(0, .306, .034)[2], 0xc8ccd6, { part: 'tete', m: METAL }); bo(F, .02, .02, .02, 0, H + .306, visage(0, .306, .036)[2], r, { part: 'tete', lueur: fonce(r, .5) }, [0, 0, PI / 4]);
    F.boule(0, H + .3, .225, .03, .026, .022, N(8, 6), fonce(r, .8), { part: 'tete', m: TISSU }); [-1, 1].forEach(function (s) { var G = [], j; for (j = 0; j <= N(7, 4); j++) { var t = j / N(7, 4), x = s * (.012 + t * .05), y = H + .30 - t * (.30 + s * .03), z = .23 + .03 * sin(t * 3); G.push([[x - .022, y, z], [x, y, z + .008], [x + .022, y, z]]); } F.grille(G, r, { part: 'tete', os: NAT, m: TISSU }); F.grille(G, fonce(r, .8), { part: 'tete', os: NAT, m: TISSU, inv: true }); });
    // le masque épouse le bas du visage
    F.tour(_.P_TETE, N([[-.012, .01], [.0, .014], [.03, .013], [.07, .013], [.105, .016], [.128, .017], [.135, .003]], [[-.012, .01], [.03, .013], [.08, .014], [.128, .017], [.135, .003]]), N(24, 14), fonce(m.jacket.color, .75), { part: 'tete', base: H, m: TISSU, vague: function (a, y) { return y > .1 ? .02 * max(0, cos(a)) - .02 * max(0, -cos(a)) : 0; } });
    var q = visage(0, .13, .012), nz = []; F.tuyau([[0, H + .172, q[2] + .012, .006], [0, H + .15, q[2] - .010, .021], [0, H + .118, q[2] - .014, .023], [0, H + .085, q[2] - .002, .019], [0, H + .05, q[2] + .012, .010]], N(8, 5), fonce(m.jacket.color, .8), { part: 'tete', m: TISSU, haut: [1, 0, 0] });
  };
  TETE[3] = function (F, m) {
    var c = fonce(melange(m.hair.color, 0x5a3420, .45), 1.25), i;
    SC.coque(F, c, function (a) { return a < .6 ? .325 : a < 1.25 ? mix(.32, .17, (a - .6) / .65) : a < 1.75 ? .15 : mix(.13, .05, min(1, (a - 1.75) / .6)); }, .02);
    deux(function (s) { F.boule(s * .135, H + .445, .04, .082, .078, .08, N(12, 8), c, { part: 'tete', m: POIL }); for (i = 0; i < N(9, 5); i++) { var a = i / N(9, 5) * PI * 2, e = i % 2 ? .4 : -.35; F.boule(s * .135 + cos(a) * .058, H + .45 + e * .09, .04 + sin(a) * .056, .036, .036, .036, N(7, 5), fonce(c, i % 2 ? 1.18 : .92), { part: 'tete', m: POIL }); } F.tuyau([[s * .1, H + .372, .03, .046], [s * .107, H + .388, .032, .055], [s * .113, H + .4, .034, .046]], N(10, 7), m.scarf.color, { part: 'tete', m: TISSU, haut: [0, 0, 1] }); });
    // petites boucles autour du front et des tempes
    N([[-.1, .312], [-.055, .325], [0, .33], [.055, .325], [.1, .312], [-.142, .27], [.142, .27]], [[-.08, .318], [0, .33], [.08, .318]]).forEach(function (p, i) { var q = visage(p[0], p[1], .014); F.boule(q[0], q[1], q[2], .03, .025, .022, N(8, 5), fonce(c, i % 2 ? 1.15 : .95), { part: 'tete', m: POIL }); }); deux(function (s) { SC.meche(F, c, [[s * .165, H + .26, -.06], [s * .185, H + .2, -.07], [s * .176, H + .13, -.075], [s * .188, H + .08, -.06]], .017, { plat: .9 }); });
    lunettes(F, 0xb8743a, m.lens.color, .345);
  };

  /* ---------- fabriquer la géométrie d'un héros ---------- */
  var MES = { y0: .78, y1: 1.46, hw: .28, hd: .155, tw: .25, td: .24, th: .5, tz: 0, bl: .65, bw: .105, bd: .115, jl: .78, jw: .12, jd: .13, pousse: .009 };
  function parent(x, cibles) { while (x && cibles.indexOf(x) < 0) x = x.parent; return x; }
  // une boîte qui fait tout le tour d'un membre devient une vraie bande ronde
  function bague(F, x, e, part, type) {
    var g = x.geometry, bt = g.userData.mcB || g.attributes.color ? null : estBoite(g), bras = part.slice(0, 4) === 'bras', hx = bras ? MES.bw : MES.jw, hz = bras ? MES.bd : MES.jd; if (!bt || abs(e[0] - 1) + abs(e[5] - 1) + abs(e[10] - 1) > .03) return false;
    var w = bt.d[0] / 2, d = bt.d[2] / 2, ox = e[12] + bt.c[0], oz = e[14] + bt.c[2], o = etoffe(F, x.material, { part: part, m: type }); if (o.texture || x.material.transparent || bt.d[1] > .4 || w < hx * .97 || d < hz * .97 || abs(ox) > .02 || abs(oz) > .03 || e[13] + bt.c[1] < (bras ? -.56 : -.62)) return false;
    var H2 = (bras ? .58 / MES.bl : .86 / MES.jl), y = (e[13] + bt.c[1]) * H2, h = bt.d[1] * H2 / 2, k = max(.011, (w - hx) * .8 + .008), s = part.slice(-1) === 'G' ? -1 : 1, L = [[y - h, 0], [y - h + .003, k]]; if (h > .05) L.push([y - h / 3, k], [y + h / 3, k]); L.push([y + h - .003, k], [y + h, 0]);
    F.tour(bras ? _.P_BRAS : _.P_JAMBE, L, N(16, 10), o.col, Object.assign({}, o, { base: bras ? 1.375 : .86, cx: s * (bras ? .226 : .097) * F.L, mx: F.L })); return true;
  }
  // une chevelure sculptée à la place des boîtes, dans la coupe choisie
  function coiffer(F, style, c, sousChapeau, v) {
    if (style === 'chauve') return; var i, P, haute = { part: 'tete', m: POIL }, fille = style === 'long' || style === 'couettes' || style === 'queue', cl = fonce(c, 1.2);
    if (style === 'crete') {
      SC.coque(F, fonce(c, .72), function (a) { return a < .7 ? .33 : a < 1.3 ? mix(.32, .2, (a - .7) / .6) : a < 1.9 ? .17 : .1; }, .014); if (sousChapeau) return;
      N([[.16, .15], [.36, .09], [.40, .02], [.41, -.05], [.40, -.11], [.32, -.165]], [[.2, .15], [.39, .05], [.41, -.04], [.36, -.13]]).forEach(function (p, k) { SC.meche(F, k % 2 ? cl : c, [[0, H + p[0] - .01, p[1]], [0, H + p[0] + .06, p[1] * 1.12], [0, H + p[0] + .12, p[1] * 1.2 + .02], [0, H + p[0] + .165, p[1] * 1.25 + .07]], .062, { plat: .5, haut: [1, 0, 0] }); }); return;
    }
    SC.coque(F, c, function (a) { var n = fille ? .02 : .05; return a < .65 ? .315 : a < 1.3 ? mix(.31, .14, (a - .65) / .65) : a < 1.9 ? .13 : mix(.13, n, min(1, (a - 1.9) / .6)); }, sousChapeau ? .012 : style === 'boule' ? .05 : .026);
    if (style === 'boule' && !sousChapeau) { for (i = 0; i < N(34, 16); i++) { var a = i * 2.4, t = 1 - i / N(34, 16) * 1.12, r = Math.sqrt(max(.02, 1 - t * t)), x = sin(a) * r * .185, z = -cos(a) * r * .185 + .03, y = H + .31 + t * .165; if (z < -.1 && y < H + .33) continue; F.boule(x, y, z, .068, .064, .068, N(9, 6), i % 3 ? c : cl, haute); } return; }
    var gd = (v || 0) % 2;
    if (sousChapeau) frange(F, c, [[[[-.02, .30, .014], [-.05, .285, .026], [-.09, .262, .024], [-.118, .232, .012]], .023], [[[.04, .30, .014], [.02, .28, .028], [-.012, .256, .026], [-.035, .238, .012]], .022], [[[.06, .30, .014], [.085, .28, .025], [.115, .256, .02], [.134, .226, .012]], .022]]);
    else frange(F, c, gd ? [[[[-.02, .35, .016], [-.06, .325, .036], [-.112, .28, .028], [-.145, .21, .014]], .036], [[[.03, .35, .016], [.075, .32, .036], [.122, .272, .026], [.147, .205, .014]], .034], [[[0, .352, .02], [-.015, .32, .044], [-.05, .285, .032], [-.08, .262, .016]], .028]] : [[[[.09, .345, .02], [.03, .345, .046], [-.055, .315, .046], [-.128, .262, .022]], .044], [[[.10, .335, .02], [.05, .32, .044], [-.01, .288, .036], [-.055, .262, .018]], .034], [[[.07, .345, .02], [.112, .318, .034], [.138, .272, .024], [.146, .215, .012]], .030]]);
    if (!sousChapeau && style !== 'pics') { // du volume sur le dessus, couché vers l'arrière
      N([[-.09, .355, -.09, -1], [0, .372, -.10, 0], [.09, .355, -.09, 1], [-.06, .40, 0, -1], [.06, .40, 0, 1], [0, .40, .06, 0]], [[-.07, .36, -.08, -1], [.07, .36, -.08, 1], [0, .40, .02, 0]]).forEach(function (p, k) { SC.meche(F, k % 2 ? cl : c, [[p[0] * .7, H + p[1], p[2]], [p[0] * .95, H + p[1] + .048, p[2] + .05], [p[0] * 1.15, H + p[1] + .035, p[2] + .115], [p[0] * 1.2, H + p[1] - .02, p[2] + .165]], .056, { plat: .6, haut: [0, 1, 0] }); });
      if (!fille) deux(function (s) { [[.10, .30], [.03, .24]].forEach(function (q) { SC.meche(F, q[0] > .05 ? c : cl, [[s * q[0], H + q[1], .17], [s * q[0] * 1.15, H + q[1] - .07, .20], [s * q[0] * 1.1, H + q[1] - .14, .19], [s * q[0] * 1.2, H + q[1] - .19, .20]], .046, { plat: .6 }); }); });
    }
    if (style === 'pics' && !sousChapeau) { P = N([[-.13, .33, -.02, -.8], [.13, .33, -.02, .8], [-.07, .38, -.07, -.4], [.07, .38, -.07, .4], [0, .40, -.05, 0], [-.10, .38, .06, -.6], [.10, .38, .06, .6], [0, .41, .05, 0], [-.08, .34, .14, -.6], [.08, .34, .14, .6], [0, .30, .17, 0]], [[-.11, .35, 0, -.8], [.11, .35, 0, .8], [-.05, .39, -.05, -.35], [.05, .39, -.05, .35], [0, .40, .06, 0], [0, .3, .16, 0]]); P.forEach(function (p, k) { SC.meche(F, k % 3 ? c : cl, [[p[0], H + p[1] - .01, p[2]], [p[0] + p[3] * .04, H + p[1] + .05, p[2] + .012], [p[0] + p[3] * .09, H + p[1] + .11, p[2] + .035], [p[0] + p[3] * .13, H + p[1] + .16 * (1 - abs(p[3]) * .3), p[2] + .07]], .062, { plat: .75 }); }); }
    if (style === 'long') { [-.15, -.09, -.03, .03, .09, .15].forEach(function (x, k) { var b = abs(x) / .15; SC.meche(F, k % 2 ? c : cl, [[x * .9, H + .26, .16 - b * .05], [x * 1.12, H + .10, .19 - b * .07], [x * 1.18, H - .08, .185 - b * .05], [x * 1.05, H - .23 + b * .04, .20 - b * .04]], .062, { plat: .6, os: NAT }); }); deux(function (s) { SC.meche(F, c, [[s * .16, H + .27, -.02], [s * .198, H + .14, -.02], [s * .19, H, -.02], [s * .175, H - .12, -.045]], .045, { plat: .6, haut: [1, 0, 0] }); }); }
    if (style === 'couettes') deux(function (s) { F.tuyau([[s * .165, H + .27, .06, .03], [s * .185, H + .275, .065, .04], [s * .20, H + .27, .068, .03]], N(10, 6), 0xff5fa8, { part: 'tete', m: TISSU, haut: [0, 1, 0] }); [[0, 0], [.02, .035], [-.004, -.03]].forEach(function (q, k) { SC.meche(F, k ? cl : c, [[s * .19, H + .27, .066], [s * (.245 + q[0]), H + .24, .07 + q[1]], [s * (.265 + q[0]), H + .11, .06 + q[1]], [s * (.235 + q[0]), H - .02 - k * .015, .05 + q[1]]], .058, { plat: .8 }); }); });
    if (style === 'queue') { F.tuyau([[0, H + .315, .18, .034], [0, H + .32, .205, .044], [0, H + .315, .23, .034]], N(10, 6), 0xff5fa8, { part: 'tete', m: TISSU, haut: [0, 1, 0] }); [[0, 0], [-.035, .012], [.035, .008]].forEach(function (q, k) { SC.meche(F, k ? cl : c, [[q[0] * .3, H + .315, .215], [q[0], H + .27, .29], [q[0] * 1.5, H + .10, .30 + q[1]], [q[0] * 1.3, H - .05, .275], [q[0] * .5, H - .15 + k * .02, .285]], .062, { os: NAT, plat: .8 }); }); }
  }
  function look_(u) { return !!(u.secretKind || u.bqAura); }
  // une vraie armure : plaques bombées, épaulières en écailles, genouillères, heaume rond à fente lumineuse
  function armure(F, c, l, heaume, bottes) {
    var f = fonce(c, .72), cl = melange(fonce(c, 1.35), [1, 1, 1], .07), M_ = { m: METAL }, i; l = l || [.5, .8, 1]; function O(o) { return Object.assign({ part: 'corps', mx: F.L, m: METAL }, o || {}); }
    F.tour(_.P_TORSE, N([[1.10, .004], [1.103, .024], [1.13, .030], [1.2, .034], [1.27, .034], [1.33, .026], [1.375, .016], [1.392, .002]], [[1.10, .004], [1.105, .026], [1.2, .034], [1.33, .026], [1.392, .002]]), N(24, 14), c, O({ vague: function (a, y) { return y < 1.14 ? -.030 * max(0, cos(a)) : 0; } }));
    bande(F, [[0, 1.075], [0, 1.16], [0, 1.25], [0, 1.34]], .020, .036, cl, M_); [[1.045, 1.1], [.99, 1.05], [.935, .995]].forEach(function (y, k) { F.tour(_.P_TORSE, [[y[0], .004], [y[0] + .003, .024 - k * .003], [y[1], .012], [y[1] + .003, .002]], N(20, 12), k % 2 ? c : f, O()); });
    F.tour(_.P_TORSE, [[.80, .034], [.803, .040], [.86, .034], [.925, .018], [.93, .004]], N(20, 12), f, O({ de: .32, a: PI * 2 - .32 })); F.tour(_.P_TORSE, [[1.385, .004], [1.40, .030], [1.45, .036], [1.468, .030], [1.47, .012]], N(18, 12), f, O({ os: 'torse' }));
    var z = surTorse(0, 1.265, .036); bo(F, .066, .066, .018, 0, 1.265, z[2] - .006, cl, { m: METAL }, [0, 0, PI / 4]); bo(F, .044, .044, .022, 0, 1.265, z[2] - .010, l, { m: METAL, lueur: l }, [0, 0, PI / 4]); deux(function (s) { bande(F, [[s * .22, 1.275], [s * .45, 1.295], [s * .72, 1.33]], .012, .036, l, { m: METAL, lueur: fonce(l, .7) }); });
    deux(function (s) {
      var k = s < 0 ? 'G' : 'D', X = s * .226 * F.L, pb = { part: 'bras' + k, base: 1.375, cx: X, mx: F.L, m: METAL }, pj = { part: 'jambe' + k, base: .86, cx: s * .097 * F.L, mx: F.L, m: METAL }; function B(o) { return Object.assign({}, pb, o || {}); } function J(o) { return Object.assign({}, pj, o || {}); }
      F.boule(s * .262 * F.L, 1.392, 0, .098, .070, .104, N(14, 9), c, { part: 'corps', os: 'clav' + k, m: METAL }); F.boule(s * .274 * F.L, 1.358, 0, .096, .052, .098, N(14, 9), f, { part: 'corps', os: 'clav' + k, m: METAL }); F.tuyau(lignes(0, PI, N(8, 5)).map(function (a) { return [s * (.262 + .020) * F.L, 1.392 + sin(a) * .072, -cos(a) * .106, .009]; }), 6, cl, { part: 'corps', os: 'clav' + k, m: METAL, haut: [1, 0, 0] });
      F.tour(_.P_BRAS, [[-.225, .003], [-.222, .018], [-.14, .020], [-.137, .003]], N(14, 9), f, B()); F.tour(_.P_BRAS, N([[-.505, .012], [-.502, .024], [-.45, .021], [-.37, .022], [-.345, .026], [-.342, .004]], [[-.505, .012], [-.50, .024], [-.345, .025], [-.342, .004]]), N(14, 9), c, B()); F.tour(_.P_BRAS, [[-.385, .024], [-.383, .030], [-.37, .030], [-.368, .022]], N(14, 9), cl, B());
      F.boule(X, 1.375 - .29, .024, .062, .050, .058, N(10, 7), c, { part: 'bras' + k, os: 'av' + k, m: METAL });
      F.tour(_.P_JAMBE, N([[-.36, .004], [-.357, .018], [-.27, .020], [-.14, .020], [-.10, .016], [-.097, .003]], [[-.36, .004], [-.355, .018], [-.12, .019], [-.097, .003]]), N(16, 10), c, J()); F.tour(_.P_JAMBE, [[-.255, .016], [-.253, .026], [-.235, .026], [-.233, .016]], N(16, 10), cl, J());
      F.boule(s * .097 * F.L, .86 - .39, -.052, .062, .064, .056, N(12, 8), cl, { part: 'jambe' + k, os: 'tibia' + k, m: METAL }); F.tour(_.P_JAMBE, N([[-.79, .010], [-.787, .017], [-.70, .015], [-.62, .016], [-.54, .017], [-.47, .018], [-.445, .023], [-.442, .004]], [[-.79, .010], [-.785, .017], [-.65, .015], [-.54, .017], [-.445, .022], [-.442, .004]]), N(16, 10), c, J()); F.tour(_.P_JAMBE, [[-.79, .016], [-.787, .024], [-.765, .023], [-.762, .014]], N(16, 10), f, J());
    });
    if (!heaume) return; var T = { part: 'tete', base: H, m: METAL }; function Q(o) { return Object.assign({}, T, o || {}); }
    F.tour(_.P_TETE, N([[-.03, .010], [-.02, .020], [.02, .024], [.07, .026], [.13, .028], [.20, .028], [.27, .028], [.33, .030], [.38, .034], [.41, .038], [.428, .034]], [[-.03, .010], [-.02, .020], [.07, .026], [.17, .028], [.27, .028], [.36, .033], [.428, .034]]), N(26, 14), c, Q({ vague: function (a, y) { return y < .05 ? -.02 * max(0, cos(a)) : 0; } })); F.boule(0, H + .392, .012, .128, .092, .134, N(16, 9), c, { part: 'tete', m: METAL });
    F.tour(_.P_TETE, [[.135, .026], [.14, .037], [.255, .037], [.26, .026]], N(16, 8), f, Q({ de: -1.42, a: 1.42 })); F.tour(_.P_TETE, [[.168, .034], [.172, .041], [.218, .041], [.222, .034]], N(14, 8), l, Q({ de: -1.12, a: 1.12, lueur: l })); F.tour(_.P_TETE, [[.285, .026], [.288, .038], [.312, .038], [.315, .026]], N(24, 14), cl, Q());
    F.tour(_.P_TETE, [[-.032, .014], [-.028, .034], [-.005, .036], [0, .022]], N(22, 12), f, Q({ vague: function (a) { return -.02 * max(0, cos(a)); } })); deux(function (s) { F.boule(s * .196, H + .19, .02, .020, .034, .034, N(10, 6), cl, { part: 'tete', m: METAL }); [.055, .085].forEach(function (y) { [.05, .085].forEach(function (x) { SC.pastille(F, s * x, y, .010, .0045, .034, [.03, .03, .04], { part: 'tete', m: METAL, ombre: false, n: 6 }); }); }); });
    F.tuyau(N([[0, H + .30, -.198], [0, H + .39, -.165], [0, H + .462, -.08], [0, H + .492, .02], [0, H + .46, .12], [0, H + .37, .185]], [[0, H + .30, -.198], [0, H + .44, -.11], [0, H + .492, .02], [0, H + .37, .185]]).map(function (p) { return p.concat([.013]); }), 6, cl, { part: 'tete', m: METAL, haut: [1, 0, 0] });
  }
  M.heros = function (m, cache) {
    var u = m.userData, mm = u.mats, F = new _.Forme(1); F.sculptes = []; var nu = u.deco.visible && u.body.material === mm.jacket, v = u.variant || 0, C = _.carte(MES, 1), pris = new Set(), limbes = [m, u.head, u.armL, u.armR, u.legL, u.legR], bout = u.bqM || {};
    function dit(l) { (l || []).forEach(function (x) { if (x) pris.add(x); }); }
    dit([u.body, u.vest, u.pack, u.scarf, u.scarfTail]); dit(u.armMeshes); dit(u.legMeshes); dit(u.decoLimbs); u.deco.traverse(function (x) { pris.add(x); }); u.cap.traverse(function (x) { pris.add(x); }); u.visor.traverse(function (x) { pris.add(x); });
    var bottes = [], semelles = [], gan = []; ['armL', 'armR', 'legL', 'legR'].forEach(function (k) { u[k].children.forEach(function (x) { if (!x.isMesh || pris.has(x)) return; pris.add(x); (k[0] === 'a' ? gan : x.position.y < -.7 ? semelles : bottes).push(x); }); });
    u.head.children.forEach(function (x) { if (x !== u.helmet && x !== u.hVisor && x !== u.hTrim && (x.isMesh || (u.eyes || []).indexOf(x) >= 0)) { x.traverse(function (y) { pris.add(y); }); } }); // visage d'origine
    (bout.sac || []).concat(m.children.filter(function (x) { return x.isMesh && x.position.z > .25 && x.position.y > .9; })).forEach(function (x) { pris.add(x); });
    var peau = mm.skin.color, casque = u.helmet.visible, ferme = casque;
    u.head.traverse(function (x) { if (x.isMesh && x.visible && !pris.has(x) && x.geometry.boundingBox == null) x.geometry.computeBoundingBox(); });
    var iris = [mm.iris.color, 0x9a6228, 0x4f8294, 0x8a5426][v], PAL = nu && [null, { jacket: 0xc9402f, sleeve: 0xc9402f, cuff: 0xc9402f }, null, { vest: 0x64499f, jacket: 0xe4b143, sleeve: 0xe4b143, cuff: 0xe4b143, scarf: 0x45aeb5, emblem: 0x45aeb5 }][v]; if (PAL) { mm = Object.assign({}, mm); Object.keys(PAL).forEach(function (k) { mm[k] = { color: new (_.kit().Couleur)(PAL[k]) }; }); }
    var sculpte = nu && u.cap.visible && !casque && M.demander; if (sculpte) { M.demander(v); if (M.pret(v)) F.sculptes.push({ v: v }); else sculpte = false; }
    var blinde = !nu && u.pads[0].visible && M.demander; if (blinde) { M.demander(4); blinde = M.pret(4); }
    var visageS = !sculpte && !casque && !u.cap.visible && M.demander; if (visageS) { M.demander(5 + v); visageS = M.pret(5 + v); if (visageS) F.sculptes.push({ v: 5 + v }); }
    if (sculpte) { } else if (nu) HAB[v](F, mm);
    else {
      var tb = etoffe(F, u.body.material, {}), tm = etoffe(F, u.armMeshes[0].material, {}), tj = etoffe(F, u.legMeshes[0].material, {}), tg = etoffe(F, u.vest.material, {}), ar = casque || u.pads[0].visible ? METAL : TISSU; if (u.pads[0].visible) [tb, tm, tj, tg].forEach(function (t) { if (t.texture) { t.col = fonce(moyenne(t.texture), .8); t.texture = null; } });
      if (tb.texture) { tb.m = ar; } if (!blinde) { TX_(F, tb, function () { SC.torse(F, tb.col, { bas: tb.texture ? null : tj.col, m: ar, lueur: tb.lueur }); }); if (u.vest.material !== u.body.material) TX_(F, tg, function () { F.tour(_.P_TORSE, N([[1.02, .002], [1.023, .012], [1.1, .012], [1.2, .012], [1.3, .012], [1.36, .012], [1.395, 0]], [[1.02, .002], [1.023, .012], [1.2, .012], [1.35, .012], [1.395, 0]]), N(20, 12), tg.col, { part: 'corps', m: ar, lueur: tg.lueur }); });
      } if (!blinde) deux(function (s) {
        TX_(F, tm, function () { SC.bras(F, s, tm.col, { m: ar, lueur: tm.lueur }); }); TX_(F, tj, function () { SC.jambe(F, s, tj.col, { m: ar, lueur: tj.lueur }); });
        var g = gan[0] ? etoffe(F, gan[0].material, {}) : { col: peau }, estPeau = gan[0] && gan[0].material === mm.skin; SC.main(F, s, g.texture ? moyenne(g.texture) : g.col, estPeau ? PEAU : CUIR);
        var bm = bottes[0] ? etoffe(F, bottes[0].material, {}) : { col: [.2, .1, .05] }, sm = semelles[0] ? etoffe(F, semelles[0].material, {}) : { col: [.8, .8, .8] }; SC.chaussure(F, s, bm.texture ? moyenne(bm.texture) : bm.col, sm.texture ? moyenne(sm.texture) : sm.col, { haut: u.pads[0].visible ? .13 : .24, lueur: bm.lueur, lueurS: sm.lueur });
      });
      if (u.pack.visible) sac(F, etoffe(F, u.pack.material).col, mm.strap.color, mm.metal.color, null, u.pads[0].visible);
      if (u.scarf.visible && !casque) echarpe(F, mm.scarf.color, u.scarfTail.visible);
    }
    if (!nu && u.pads[0].visible) { var vl = u.hVisor.material, lv = lumiere(vl) || [vl.color.r, vl.color.g, vl.color.b], ec = etoffe(F, u.body.material); var cu = ec.texture ? moyenne(ec.texture) : ec.col; if (u.body.material === u.goldArmorMat || cu[0] > cu[2] * 2.6 && cu[1] > cu[2] * 1.7 && cu[1] > cu[0] * .5 && look_(u)) { cu = coul(0xffc42e); } if (blinde) { F.sculptes.push({ v: 4, sansTete: !casque, teintes: [cu, fonce(cu, .74), melange(fonce(cu, 1.35), [1, 1, 1], .10), lv] }); } else armure(F, cu, lv, casque); dit(u.pads); C = _.carte(Object.assign({}, MES, { pousse: .034 }), 1); dit([u.helmet, u.hVisor, u.hTrim, u.chestGlow, u.chestGlow2]); }
    if (!sculpte && !visageS && !(blinde && casque)) SC.cou(F, peau);
    if (!ferme && !sculpte) {
      if (!visageS) { SC.crane(F, peau); SC.nez(F, peau, v === 2 && u.cap.visible ? .5 : v === 0 || v === 2 ? 1 : .88); SC.yeux(F, { peau: peau, iris: iris, poil: mm.hair.color, cils: v === 1 || v === 3, taille: v === 1 || v === 3 ? 1.05 : 1, sourcil: v === 1 || v === 3 ? .85 : 1.1 });
      if (!(v === 2 && u.cap.visible)) SC.bouche(F, peau); } if (u.cap.visible) TETE[v](F, mm);
      if (v === 0 && !visageS) deux(function (s) { [[.055, .118], [.075, .108], [.068, .126]].forEach(function (p) { SC.pastille(F, s * p[0], p[1], .0042, .0036, .0016, melange(peau, 0x9a4a24, .45), { part: 'tete', m: PEAU, ombre: false, n: 6 }); }); });
    }
    // tout le reste (tenues, armures, chapeaux) est repris et posé sur le corps
    var restes = [], coif = null; u.head.traverse(function (x) { var q = x.userData.mcCoif; if (q && x.visible && x.parent === u.head) { coif = q; q.pieces.forEach(function (y) { pris.add(y); }); } });
    if (coif && !ferme) { coiffer(F, coif.style, coul(coif.c), coif.couvert(), v); }
    // les yeux sont plus bas que sur l'ancien visage : masques, lunettes et visières descendent avec eux
    function visageBas(p) { var r = C.tete(p), k = doux(.05, .17, p[1]) * doux(.44, .36, p[1]) * doux(.06, -.16, p[2]); r[1] -= .045 * k + .082 * doux(.40, .50, p[1]); return r; }
    (function voir(x, vis) {
      if (x === u.hand || x === u.wings || x.isSprite || x.isLight || x.userData.mcAv || x.userData.mcNoeud) return; vis = vis && x.visible; if (!vis) return;
      if (x.userData.flotte || x.userData.queue || x.userData.aile || x.userData.jet || x.userData.gem || x === u.bqAura) return;
      if (x.isMesh && !pris.has(x) && !x.isInstancedMesh) { var mt = x.material; if (mt && !Array.isArray(mt) && (mt.isMeshLambertMaterial || mt.isMeshBasicMaterial && !mt.transparent) && !(x.children.length && x.children.some(function (y) { return y.userData.gem; }))) restes.push(x); }
      x.children.forEach(function (y) { voir(y, vis); });
    })(m, true);
    var inv = new (_.kit().Mat4)(), t = new (_.kit().Mat4)(), mt = casque ? METAL : TISSU;
    restes.forEach(function (x) {
      var o = parent(x, limbes), e, y = x; t.identity(); while (y !== o) { y.updateMatrix(); t.premultiply(y.matrix); y = y.parent; } e = t.elements;
      var part = o === m ? 'corps' : o === u.head ? 'tete' : o === u.armL ? 'brasG' : o === u.armR ? 'brasD' : o === u.legL ? 'jambeG' : 'jambeD', f, os = null;
      if (o === m) { f = C.corps; if (e[14] > .2) os = 'torse'; if (u.pads[0].visible && abs(e[12]) > .3 && e[13] > 1.5) { var sg = e[12] < 0 ? -1 : 1; f = function (p) { return [sg * .262 + (p[0] - sg * .42) * .40, 1.405 + (p[1] - 1.55) * .7, p[2] * .52]; }; os = sg < 0 ? 'clavG' : 'clavD'; } else if (u.pads.indexOf(x) >= 0) { var s = e[12] < 0 ? -1 : 1; f = function (p) { return [s * .262 + (p[0] - s * .42) * .58, 1.405 + (p[1] - 1.48) * .75, p[2] * .56]; }; os = s < 0 ? 'clavG' : 'clavD'; } }
      else if (o === u.head) { f = visageBas; os = 'tete'; } else if (bague(F, x, e, part, mt)) return; else f = C.membre(part.slice(0, 4) === 'bras' ? 'bras' : 'jambe', part.slice(-1) === 'G' ? -1 : 1);
      poser(F, x, e, part, f, mt, os);
    });
    return F;
  };
  // les morceaux ajoutés pendant fn reçoivent la texture de l'étoffe, dépliée autour du corps
  function TX_(F, t, fn) { var n = F.t.length; fn(); if (!t.texture) return; for (var i = n; i < F.t.length; i++) { var mo = F.t[i]; mo.o.texture = t.texture; mo.T.forEach(function (q) { var j, cx = mo.o.cx || 0; for (j = 0; j < 3; j++) { var p = q[j], a = Math.atan2(p[0] - cx, -p[2]) / (PI / 2) + 4.5, z = a % 2, y = (p[1] * 1.9 + 8) % 2; q[6 + j] = [z > 1 ? 2 - z : z, y > 1 ? 2 - y : y]; } }); } }

  /* ---------- fabriquer un personnage du décor (villageois, pirates, guides...) ---------- */
  // toutes les boîtes d'un membre, ramenées dans son repère ; vus : les maillages lus
  function boites(g, vus) { var r = []; (function voir(x, d) { if (x !== g) { if (x.userData.mcAv || abs(x.rotation.x) + abs(x.rotation.y) + abs(x.rotation.z) > .001 || abs(x.scale.x - 1) > .001 || x.userData.queue) return; d = [d[0] + x.position.x, d[1] + x.position.y, d[2] + x.position.z]; } if (x.isMesh && x.visible && x.geometry.userData.mcB) { if (vus) vus.push(x); x.geometry.userData.mcB.forEach(function (b) { b = b.slice(); b[3] = (b[3] || 0) + d[0]; b[4] = (b[4] || 0) + d[1]; b[5] = (b[5] || 0) + d[2]; r.push(b); }); } x.children.forEach(function (y) { voir(y, d); }); })(g, [0, 0, 0]); return r; }
  function vol(b) { return b[0] * b[1] * b[2]; }
  M.mesurer = function (m) {
    var u = m.userData; if (!u || !u.root || !u.body || !u.head || !u.armL || !u.armR || !u.legL || !u.legR) return null; var lus = [], bc = boites(u.body, lus), bt = boites(u.head, lus), bb = boites(u.armR, lus), bj = boites(u.legR, lus), bg = boites(u.armL, lus); if (!bc.length || !bt.length || !bb.length || !bj.length) return null;
    var tr = bc.reduce(function (a, b) { return vol(b) > vol(a) ? b : a; }), te = bt.reduce(function (a, b) { return b[1] > .3 && b[0] > .35 && b[2] > .35 && Math.abs(b[3]) < .02 && (a == null || vol(b) > vol(a) * 1.05) && Math.abs(b[4] - .27) < .1 ? b : a; }, null) || bt[0], by = u.body.position.y, e = u.root.scale.x, hanche = u.legR.position.y;
    if (tr[0] < tr[1] * .5 || te[1] < .3 || hanche < .4) return null;
    var y0 = by + tr[4] - tr[1] / 2, y1 = by + tr[4] + tr[1] / 2, hy = u.head.position.y, bas = Math.min.apply(null, bg.map(function (b) { return b[4] - b[1] / 2; })), haut = hy + te[4] + te[1] / 2;
    return { bc: bc, bt: bt, bb: bb, bj: bj, bg: bg, bjg: boites(u.legL, lus), lus: lus, tr: tr, te: te, by: by, S: { y0: max(y0, hanche), y1: y1, hw: tr[0] / 2, hd: tr[2] / 2, tw: te[0] / 2, td: te[2] / 2, th: te[1], tz: te[5], ty: te[4] - te[1] / 2, bl: -bas, bw: bb[0][0] / 2, bd: bb[0][2] / 2, jl: hanche, jw: bj[0][0] / 2, jd: bj[0][2] / 2 }, ech: e * haut / 1.94, L: _.borne(Math.sqrt(tr[0] / haut / .295), 1, 1.28) };
  };
  // les villageois tout simples reçoivent une vraie tenue, toujours la même pour la même personne
  function vetir(F, c, bas, T, me) {
    var g = Math.floor((c[0] * 131 + c[1] * 71 + c[2] * 43 + T.length * 1.7 + me.S.th) * 10) % 4, f = fonce(c, .62), cl = melange(c, [1, .97, .88], .55), os = { m: TISSU };
    F.tour(_.P_TORSE, [[1.405, .010], [1.42, .022], [1.452, .026], [1.458, .012]], N(18, 12), g === 1 ? cl : f, { part: 'corps', mx: F.L, m: TISSU });
    if (g === 0) { bande(F, lignes(.87, 1.41, 5).map(function (y) { return [0, y]; }), .034, .016, cl, os); [1.0, 1.1, 1.2, 1.3].forEach(function (y) { var p = surTorse(0, y, .026); bo(F, .014, .014, .01, 0, y, p[2], f, { m: METAL }); }); deux(function (s) { bande(F, [[s * .42, 1.27], [s * .62, 1.27], [s * .82, 1.27]], .07, .014, fonce(c, .84), os); }); }
    else if (g === 1) { gilet(F, f, { bord: fonce(c, .45), ouvert: .46 }); deux(function (s) { bande(F, [[s * .6, 1.08], [s * .8, 1.08], [s * 1.0, 1.08]], .06, .02, fonce(c, .5), os); }); }
    else if (g === 2) { bande(F, [[-.75, 1.03], [-.4, 1.035], [0, 1.037], [.4, 1.035], [.75, 1.03]], .13, .014, fonce(c, .84), os); F.boule(0, 1.40, .125, .125, .085, .06, N(12, 9), fonce(c, .82), { part: 'corps', os: 'torse', m: TISSU }); deux(function (s) { bande(F, [[s * .18, 1.41], [s * .2, 1.33], [s * .19, 1.25]], .010, .012, cl, os); }); }
    else { F.tour(_.P_TORSE, [[1.17, .002], [1.172, .011], [1.23, .011], [1.232, .002]], N(20, 14), cl, { part: 'corps', mx: F.L, m: TISSU }); F.tour(_.P_TORSE, [[1.25, .002], [1.252, .011], [1.27, .011], [1.272, .002]], N(20, 14), f, { part: 'corps', mx: F.L, m: TISSU }); }
  }
  // barbe et moustache en vraies mèches
  function barbeDe(F, c, longueur, guidon, pleine) {
    var c2 = fonce(c, 1.12), o = { part: 'tete', m: POIL, pli: 60 }, n = N(14, 8);
    if (pleine) { F.tour(_.P_TETE, N([[-.012, .012], [0, .024], [.03, .026], [.06, .022], [.09, .010], [.115, -.002]], [[-.012, .012], [.01, .026], [.06, .022], [.115, -.002]]), n, function (i, j) { return j % 2 ? c : c2; }, { part: 'tete', base: H, m: POIL, de: -1.75, a: 1.75, vague: function (a, y) { return y > .08 ? .05 * Math.pow(abs(a) / 1.75, 1.5) - .012 * cos(a) : 0; } }); var L = longueur; [[-.07, .8], [-.035, .95], [0, 1], [.035, .95], [.07, .8]].forEach(function (q, i) { var z = visage(q[0], .02, .02)[2]; SC.meche(F, i % 2 ? c2 : c, [[q[0], H + .035, z], [q[0] * 1.05, H - .02 - L * .25 * q[1], z - .012], [q[0] * .8, H - .03 - L * .65 * q[1], z - .002], [q[0] * .3, H - .04 - L * q[1], z + .012]], .036, { plat: .7, haut: [0, 0, 1] }); }); }
    deux(function (s) { var P = guidon ? [[.004, .105, .012], [.055, .092, .030], [.115, .070, .036], [.165, .085, .040], [.205, .135, .050], [.200, .180, .055]] : [[.002, .100, .010], [.035, .096, .020], [.070, .078, .018], [.092, .052, .012]]; SC.meche(F, c2, P.map(function (p) { var v = visage(min(.15, p[0]), p[1], p[2]); return [s * p[0], v[1], v[2]]; }), guidon ? .034 : .020, { haut: [0, 1, 0], plat: .8 }); });
  }
  // style « Aventure » : les villageois s'habillent comme les héros (gilet de cuir, foulard, sacoche, bourse, protège-poignets, bottes). Tout reste dans la même pièce : pas un dessin de plus.
  function aventure(F, haut, bas, jupe, me) {
    var h = Math.floor(haut[0] * 977 + haut[1] * 3571 + haut[2] * 7919 + bas[0] * 331 + bas[2] * 1777 + coul(me.te[6])[0] * 613), cuir = [[.250, .120, .052], [.330, .180, .085], [.170, .100, .060]][h % 3], cl = melange(cuir, [.5, .36, .2], .28), c2 = [[.33, .055, .035], [.045, .17, .19], [.36, .20, .045], [.09, .15, .06]][(h >> 2) % 4], k = h % 5, os = { m: CUIR };
    if (me.bc.length === 1) {
      if (k === 1 || k === 3) gilet(F, cuir, { bord: cl, ouvert: .40, m: CUIR });
      if (k !== 1) echarpe(F, c2, k === 2);
      if (k === 0 || k === 2 || k === 4) { bande(F, [[-.95, 1.385], [-.55, 1.31], [-.1, 1.20], [.42, 1.08], [.95, .97]], .036, .022, cuir, os); bande(F, [[PI + .95, 1.385], [PI + .5, 1.30], [PI, 1.19], [PI - .5, 1.08], [PI - 1.1, .97]], .036, .022, cuir, os); bo(F, .070, .17, .17, .235, .885, .02, cuir, { m: CUIR }); bo(F, .078, .09, .178, .238, .935, .02, cl, { m: CUIR }); bo(F, .012, .035, .03, .282, .895, .02, 0xb8923c, { m: METAL }); }
    }
    bo(F, .075, .085, .055, -.13, .885, -.155, cl, { m: CUIR }); bo(F, .080, .030, .060, -.13, .922, -.156, cuir, { m: CUIR });
    deux(function (s) { var b = s < 0 ? 'brasG' : 'brasD', j = s < 0 ? 'jambeG' : 'jambeD'; if (k !== 4) F.tour(_.P_BRAS, [[-.385, .0], [-.39, .013], [-.475, .012], [-.48, 0]], N(14, 8), cuir, { part: b, base: 1.375, cx: s * .234 * F.L, mx: F.L, m: CUIR });
      if (!jupe && me.bj.length > 1) F.tour(_.P_JAMBE, [[-.44, .0], [-.445, .026], [-.475, .028], [-.485, .018], [-.70, .017], [-.705, 0]], N(16, 9), function (i) { return i < 3 ? cl : cuir; }, { part: j, base: .86, cx: s * .097 * F.L, mx: F.L, m: CUIR }); });
  }
  M.habitant = function (m, me) {
    var F = new _.Forme(me.L), S = me.S, C = _.carte(S, me.L), tr = me.tr, AV = window.MCAventure && window.MCAventure.actif && (m.userData.scale != null && m.userData.height == null || me.bc.length < 3) && me.bj.length > 1, haut = coul(tr[6]), bas = coul(me.bj[0][6]), v = m.userData.scale != null && m.userData.height == null, T = me.bt, peau = me.te[6], i, bois = me.bj.length === 1, jupe = null;
    function corps(b) { boiteDe(F, b, function (p) { return C.corps([p[0], p[1] + me.by, p[2]]); }, { part: 'corps', m: TISSU, os: b[5] > S.hd + .1 ? 'torse' : null }); }
    if (AV) { haut = melange(haut, [.20, .15, .095], .30); bas = melange(bas, [.11, .085, .06], .35); }
    SC.torse(F, haut, { bas: bas }); me.bc.forEach(function (b) { if (b === tr) return; if (b[1] >= .28 && b[0] > S.hw * 1.9 && b[4] + me.by < S.y0 + .05) jupe = b; else if (b[1] <= .16 && b[0] > S.hw * 1.9 && b[4] + me.by < S.y0 - .1) return; else if (!(v && b[1] < .1 && b[0] > S.hw * 1.9)) corps(b); });
    if (me.bc.length === 1) vetir(F, haut, bas, T, me);
    if (v) ceinture(F, melange(bas, [.05, .03, .02], .6), 0xb8a070);
    if (jupe) {
      var cj = coul(jupe[6]), ourlet = null, basY; me.bc.forEach(function (q) { if (q !== jupe && q !== tr && q[0] > S.hw * 1.9 && q[1] <= .16 && q[4] < jupe[4] - .05) { ourlet = q; } }); basY = max(.12, .86 + ((ourlet || jupe)[4] - (ourlet || jupe)[1] / 2 + me.by - S.y0)); var SK = [[basY, .215, .185, .012, 2.1], [mix(basY, .86, .5), .208, .168, .01, 2.2], [.86, .212, .150, .008, 2.3], [.93, .192, .134, .006, 2.4], [.97, .172, .122, .004, 2.4]];
      F.tour(SK, [[basY + .002, -.02], [basY, 0], [basY + .05, .002], mix(basY, .86, .5), .80, .87, [.93, .004], [.955, .010], [.965, 0]], N(24, 16), function (i) { return ourlet && i < 2 ? ourlet[6] : i < 2 ? fonce(cj, .7) : cj; }, { part: 'corps', mx: me.L, m: TISSU, net: true, os: function (p) { var k = doux(.88, .55, p[1]) * .75, g = doux(.09, -.09, p[0]); return [[IX.bassin, 1 - k], [IX.cuisseG, k * g], [IX.cuisseD, k * (1 - g)]]; } });
      var de = F.t[F.t.length - 1]; de.T.forEach(function (t) { for (var j = 0; j < 3; j++) { var p = t[j]; if (p[1] < .8) { var a = Math.atan2(p[0], -p[2]), k = 1 + .05 * sin(a * 7) * (.8 - p[1]) / max(.1, .8 - basY); t[j] = [p[0] * k, p[1], p[2] * k]; } } });
    } else if (!me.bc.some(function (q) { return q !== tr && q[0] > S.hw * 1.8 && q[4] + me.by < S.y0 + .3; })) {
      // le bas du haut retombe sur le pantalon, une ceinture dessous
      F.tour(_.P_TORSE, [[.842, .010], [.845, .044], [.90, .042], [.96, .026], [1.03, .002]], N(20, 14), function (i) { return i < 2 ? fonce(haut, .78) : haut; }, { part: 'corps', mx: me.L, m: TISSU, net: true });
    }
    if (AV) aventure(F, haut, bas, jupe, me);
    [[-1, me.bjg, 'jambeG'], [1, me.bj, 'jambeD']].forEach(function (q) { var l = q[1]; if (l.length < 2) { l.forEach(function (b) { boiteDe(F, b, C.membre('jambe', q[0]), { part: q[2], m: CUIR }); }); return; } SC.jambe(F, q[0], l[0][6], { large: .011 }); if (!jupe) F.tour(_.P_JAMBE, [[-.66, .0], [-.665, .021], [-.70, .021], [-.705, 0]], N(16, 9), fonce(l[0][6], .8), { part: q[2], base: .86, cx: q[0] * .097 * F.L, mx: F.L }); SC.chaussure(F, q[0], l[1][6], l.length > 2 ? fonce(l[1][6], .45) : [.62, .60, .56], { haut: l.length > 2 ? .3 : .17 }); });
    [[-1, me.bg, 'brasG'], [1, me.bb, 'brasD']].forEach(function (q) {
      var l = q[1], cp = coul(peau), ma = l.findIndex(function (b, k) { var c = coul(b[6]); return k > 0 && abs(c[0] - cp[0]) + abs(c[1] - cp[1]) + abs(c[2] - cp[2]) < .06; }), X = q[0] * .234 * F.L; if (ma < 0) ma = l.findIndex(function (b, k) { return k > 0 && b[4] < l[0][4] - .1 && b[1] < .3; }); if (ma < 0) ma = l.length - 1; var d = l[ma];
      SC.bras(F, q[0], l[0][6], { revers: ma === 2 ? l[1][6] : fonce(l[0][6], .78) }); if (d[0] < .1) { boiteDe(F, d, C.membre('bras', q[0]), { part: q[2], m: METAL }); return; } SC.main(F, q[0], d[6], PEAU);
      l.forEach(function (b, k) { if (k === 0 || k === ma || k === 1 && ma === 2) return; if (b[1] > .7 && b[0] < .14) { F.tuyau([[X, .80 + (b[4] - b[1] / 2 - d[4]) * .95, -.03 + (b[5] - d[5]) * .95, .024], [X, .80 + (b[4] - d[4]) * .95, -.03 + (b[5] - d[5]) * .95, .019], [X, .80 + (b[4] + b[1] / 2 - d[4]) * .95, -.03 + (b[5] - d[5]) * .95, .026]], 8, b[6], { part: q[2], m: TISSU, os: 'main' + (q[0] < 0 ? 'G' : 'D') }); return; } if (k > ma && Math.max(b[0], b[1], b[2]) < Math.min(b[0], b[1], b[2]) * 1.9 && b[0] > .1) { F.boule(X + (b[3] - d[3]) * .9, .80 + (b[4] - d[4]) * .95, -.03 + (b[5] - d[5]) * .95, b[0] * .55, b[1] * .55, b[2] * .55, 10, b[6], { part: q[2], m: METAL, os: 'main' + (q[0] < 0 ? 'G' : 'D') }); return; } if (k > ma || b[1] > .7) boiteDe(F, b, function (p) { return [X + (p[0] - d[3]) * .9, .80 + (p[1] - d[4]) * .95, -.03 + (p[2] - d[5]) * .95]; }, { part: q[2], m: TISSU, os: 'main' + (q[0] < 0 ? 'G' : 'D') }); else boiteDe(F, b, C.membre('bras', q[0]), { part: q[2], m: TISSU }); });
    });
    SC.cou(F, peau); SC.crane(F, peau);
    // la tête : on reconnaît les yeux, les cheveux, le nez ; le reste (barbe, chapeau, lunettes) est posé dessus
    var iris = 0x4a3420, poil = null, dessus = null, arriere = null, pris = new Set([me.te]), dev = me.te[5] - S.td, blancs = [], sour = null;
    T.forEach(function (b, k) { if (b[2] <= .045 && b[5] < dev + .02 && b[1] > .1 && b[0] < .2 && b[0] > .1 && coul(b[6])[0] > .9 && coul(b[6])[2] > .9 && abs(b[3]) > .07) blancs.push(k); });
    if (blancs.length === 2) { var w = T[blancs[0]], y0 = w[4] - w[1] * .8, y1 = w[4] + w[1] * .8; T.forEach(function (b) { if (b[2] <= .045 && b[5] < dev + .02 && b[4] > y0 && b[4] < y1 && b[0] < w[0] * 1.2 && abs(b[3]) > .05 && abs(b[3]) < .21) { pris.add(b); } }); iris = (T[blancs[1] + 1] && blancs[1] === blancs[0] + 1 ? T[blancs[1] + 1] : T[blancs[0] + 1] || [])[6] || iris; }
    if (v) T.forEach(function (b) { if (b !== me.te && b[2] <= .062 && b[5] < dev + .02 && b[4] < me.te[4] + .16 && !(b[0] > .15 && b[4] < .15) && !(b[0] >= .3)) { if (b[1] < .035 && b[4] > .34) sour = b[6]; pris.add(b); } });
    T.forEach(function (b) { if (pris.has(b)) return; if (!dessus && b[0] >= S.tw * 1.9 && b[0] <= S.tw * 2.25 && b[1] <= .22 && b[4] > S.ty + S.th * .85 && b[2] > S.td * 1.8) dessus = b; else if (b[0] >= S.tw * 1.9 && b[2] < .2 && b[5] > .12 && b[1] > .25) arriere = arriere || b; });
    if (dessus && !arriere) { poil = dessus[6]; pris.add(dessus); }
    if (dessus && arriere && String(coul(dessus[6])) === String(coul(arriere[6]))) { poil = dessus[6]; pris.add(dessus); pris.add(arriere); } else if (arriere) poil = arriere[6];
    T.forEach(function (b) { if (!pris.has(b) && b[0] < .19 && b[1] <= .17 && b[2] > .04 && b[2] < .16 && abs(b[3]) < .01 && abs(b[4] - .2) < .05 && b[5] < dev) { pris.add(b); } });
    var fines = T.filter(function (q) { return !pris.has(q) && q[5] < dev && min(q[0], q[1]) < .05 && q[4] > .2 && q[4] < .47 && abs(q[3]) < .3; }), noires = T.filter(function (q) { var c = coul(q[6]); return !pris.has(q) && q[5] < dev && q[0] > .1 && q[1] > .08 && q[4] > .24 && q[4] < .46 && c[0] + c[1] + c[2] < .25; });
    if (fines.length > 3) { fines.forEach(function (q) { pris.add(q); }); var cf = fines[0][6]; deux(function (s) { var P = [], k; for (k = 0; k <= 12; k++) { var t = k / 12 * PI * 2, v = visage(s * .080 + cos(t) * .060, .19 + sin(t) * .054, .022); P.push([v[0], v[1], v[2], .0055]); } F.tuyau(P, 5, cf, { part: 'tete', m: METAL, os: 'tete' }); var z = visage(s * .14, .2, .02); F.tuyau([[z[0], z[1], z[2], .005], [s * .185, H + .2, -.03, .005], [s * .19, H + .19, .04, .005]], 5, cf, { part: 'tete', m: METAL }); }); var zn = visage(0, .2, .026); F.tuyau([[-.022, zn[1], zn[2], .005], [0, zn[1] + .006, zn[2], .005], [.022, zn[1], zn[2], .005]], 5, cf, { part: 'tete', m: METAL, haut: [0, 1, 0] }); }
    else if (noires.length >= 2) { fines.concat(noires).forEach(function (q) { pris.add(q); }); deux(function (s) { SC.pastille(F, s * .080, .188, .062, .050, .024, [.012, .012, .018], { part: 'tete', m: METAL, ombre: false }, function (u, v) { return v > .3 ? .96 : 1; }); SC.pastille(F, s * .080 + .018, .205, .020, .010, .0255, [.30, .34, .42], { part: 'tete', m: METAL, ombre: false, n: 8 }); var z = visage(s * .14, .2, .024); F.tuyau([[z[0], z[1], z[2], .007], [s * .187, H + .2, -.03, .007], [s * .19, H + .19, .04, .006]], 5, 0x101014, { part: 'tete', m: METAL }); }); var zz = visage(0, .2, .026); F.tuyau([[-.03, zz[1], zz[2], .007], [0, zz[1] + .004, zz[2], .007], [.03, zz[1], zz[2], .007]], 5, 0x101014, { part: 'tete', m: METAL, haut: [0, 1, 0] }); }
    var chapeau = T.some(function (b) { return !pris.has(b) && b[0] > S.tw * 1.8 && b[4] > S.ty + S.th * .9; }), barbe = T.some(function (b) { return !pris.has(b) && b[0] > .3 && b[5] < dev + .06 && b[4] < .16; }), plongeur = T.some(function (b) { return b[0] > S.tw * 2.4 && b[1] > S.th * 1.1; }), long_ = arriere && arriere[1] > .5;
    // poils du visage
    var fp = T.filter(function (q) { return !pris.has(q) && q[5] < dev + .07 && q[4] < .22 && q[0] > .11 && q[0] < .62; }), pl = fp.filter(function (q) { return abs(q[3]) < .03 && q[0] > .28; }), gu = fp.filter(function (q) { return abs(q[3]) > .12; });
    if (pl.length || gu.length) { var lo = pl.reduce(function (a, q) { return min(a, q[4] - q[1] / 2); }, 0); fp.forEach(function (q) { pris.add(q); }); T.forEach(function (q) { if (!pris.has(q) && abs(q[3]) > .4 && q[5] < dev + .07 && q[4] < .35) pris.add(q); }); if (pl.length) T.forEach(function (q) { if (!pris.has(q) && q[0] > .5 && q[2] >= .25 && q[4] < .2 && q[1] <= .3) pris.add(q); }); barbeDe(F, coul((pl[0] || gu[0])[6]), max(0, -lo) * .75, gu.length > 0, pl.length > 0); if (!pl.length && poil == null) poil = gu[0][6]; }
    SC.nez(F, peau, 1.08); SC.yeux(F, { peau: peau, iris: iris, poil: sour || (poil != null ? fonce(poil, .8) : 0x5a3a22), taille: .94, sourcil: barbe ? 1.5 : 1.05, cils: !!jupe || !!long_ }); SC.bouche(F, peau);
    if (poil != null) { SC.coque(F, poil, function (a) { return a < .65 ? .315 : a < 1.3 ? mix(.31, .13, (a - .65) / .65) : a < 1.9 ? .12 : mix(.12, .035, min(1, (a - 1.9) / .6)); }, chapeau ? .012 : .024);
      if (!chapeau) { var gr = (haut[0] * 97 + haut[1] * 53) % 1; frange(F, poil, gr < .5 ? [[[[-.09, .33, .02], [-.03, .325, .042], [.05, .31, .04], [.12, .272, .02]], .034], [[[-.11, .325, .02], [-.08, .305, .036], [-.1, .275, .026], [-.135, .24, .012]], .026]] : [[[[-.05, .335, .02], [-.075, .305, .04], [-.115, .27, .024]], .03], [[[0, .34, .02], [-.01, .305, .042], [-.04, .27, .024]], .03], [[[.05, .335, .02], [.055, .305, .042], [.035, .272, .024]], .03], [[[.09, .33, .02], [.12, .30, .034], [.142, .25, .016]], .026]]); } }
    T.forEach(function (b) { if (pris.has(b)) return; var c = coul(b[6]), t = poil != null && String(coul(poil)) === String(c) || barbe && b[4] < .2 && b[0] < .6 ? POIL : TISSU, dy = b[4] > S.ty + S.th * .9 ? .085 : 0, cen = C.tete([b[3], b[4] - S.ty - dy, b[5]]); if (t === POIL && min(b[0], b[1], b[2]) > .08) { F.boule(cen[0], cen[1], cen[2], min(.2, b[0] * .47), b[1] * .50, b[2] * .47, 10, b[6], { part: 'tete', m: POIL, os: 'tete' }); return; } if (!b[7] && !b[8] && !b[9] && b[4] > S.ty + S.th * .95 && abs(b[0] - b[2]) < b[0] * .35 && b[0] > .3) { F.tuyau([[cen[0], cen[1] - b[1] * .42, cen[2], .01], [cen[0], cen[1] - b[1] * .415, cen[2], b[0] * .44], [cen[0], cen[1] + b[1] * .415, cen[2], b[0] * .43], [cen[0], cen[1] + b[1] * .42, cen[2], .01]], 16, b[6], { part: 'tete', m: TISSU, os: 'tete', pli: 40 }); return; } boiteDe(F, b, function (p) { return C.tete([p[0], p[1] - S.ty - (b[4] > S.ty + S.th * .9 ? .085 : b[5] < dev && b[4] > .2 && b[4] < .45 ? .105 : 0), p[2]]); }, { part: 'tete', m: t, os: 'tete' }); });
    return F;
  };

  /* ---------- mettre en mémoire de la carte graphique ---------- */
  function geo(K, r) {
    var g = new K.Geo(); g.setAttribute('position', new K.Attr(new Float32Array(r.P), 3)); g.setAttribute('normal', new K.Attr(new Float32Array(r.N), 3)); g.setAttribute('color', new K.Attr(new Float32Array(r.C), 3)); g.setAttribute('aE', new K.Attr(new Float32Array(r.E), 4)); g.setAttribute('skinIndex', new K.Attr(new Uint16Array(r.S), 4)); g.setAttribute('skinWeight', new K.Attr(new Float32Array(r.W), 4)); if (r.UV.length) g.setAttribute('uv', new K.Attr(new Float32Array(r.UV), 2));
    g.setIndex(new K.Attr(r.n > 65535 ? new Uint32Array(r.X) : new Uint16Array(r.X), 1)); g.boundingSphere = new K.Sph(new K.V3(0, 1, 0), 1.5); return g;
  }
  var copies = new WeakMap();
  function copie(m) { var c = copies.get(m); if (!c) { c = m.clone(); c.vertexColors = false; c.onBeforeCompile = m.onBeforeCompile; copies.set(m, c); } return c; }
  // rend une liste de { geo, mat }
  M.pieces = function (F, garde) {
    var K = _.kit(), r = [], lots = new Set(), a; (F.sculptes || []).forEach(function (q) { var x = M.sculpture(q, !!garde); if (x) r.push(x); }); F.t.forEach(function (t) { if (t.o.texture) lots.add(t.o.texture); });
    a = F.fin(garde ? function (o) { return !o.texture && garde(o); } : null); if (a.n) r.push({ geo: geo(K, a), mat: M.matiere() });
    lots.forEach(function (t) { var b = F.fin(function (o) { return o.texture === t && (!garde || garde(o)); }); if (b.n) r.push({ geo: geo(K, b), mat: copie(t) }); }); return r;
  };
})();
