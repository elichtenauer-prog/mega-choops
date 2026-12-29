/* MEGA CHOOPS - les corps des personnages (décembre 2026). Suite de heros-vivants.js.
   Lit le modèle d'origine (couleurs, tenue, armure, chapeau...) et en tire une seule géométrie posée sur le squelette. */
(function () {
  'use strict';
  var M = window.MCHeros; if (!M) return;
  var _ = M._, SC = _.SC, IX = M.IX, N = _.N, visage = _.visage, doux = _.doux, mix = _.mix, fonce = _.fonce, melange = _.melange, coul = _.coul, tel = _.tel, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max;
  var TISSU = _.TISSU, PEAU = _.PEAU, CUIR = _.CUIR, METAL = _.METAL, POIL = _.POIL, H = 1.51;

  /* ---------- la matière commune : grain du tissu, peau douce, cuir et métal qui accrochent la lumière ---------- */
  var mat0 = null;
  M.matiere = function () {
    if (mat0) return mat0; var K = _.kit(), m = mat0 = new K.Lambert({ vertexColors: true });
    m.onBeforeCompile = function (s) {
      s.vertexShader = 'attribute vec4 aE;varying vec4 vE;varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvE=aE;vO=position;');
      s.fragmentShader = 'varying vec4 vE;varying vec3 vO;\n' + (tel ? '' : 'float hH(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat nH(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hH(i),hH(i+vec3(1,0,0)),f.x),mix(hH(i+vec3(0,1,0)),hH(i+vec3(1,1,0)),f.x),f.y),mix(mix(hH(i+vec3(0,0,1)),hH(i+vec3(1,0,1)),f.x),mix(hH(i+vec3(0,1,1)),hH(i+vec3(1,1,1)),f.x),f.y),f.z);}\n') +
        s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat tP=1.-smoothstep(.0,.12,abs(vE.w-.25)),tC=1.-smoothstep(.0,.12,abs(vE.w-.5)),tM=1.-smoothstep(.0,.12,abs(vE.w-.75)),tH=smoothstep(.88,1.,vE.w),tT=1.-smoothstep(.0,.12,vE.w);' +
          (tel ? '' : 'diffuseColor.rgb*=1.+tT*((nH(vO*vec3(150.,210.,150.))-.5)*.16+(nH(vO*22.)-.5)*.13)+tC*(nH(vO*60.)-.5)*.2+tH*(nH(vO*vec3(120.,14.,120.))-.5)*.42;'))
          .replace('#include <opaque_fragment>', 'vec3 vB=normalize(vViewPosition),nB=normalize(normal);float ri=1.-max(dot(nB,vB),0.);vec3 lB=normalize((viewMatrix*vec4(.35,.8,.32,0.)).xyz);float sp=max(dot(nB,normalize(lB+vB)),0.);' +
            'float hB=.5+.5*dot(nB,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);outgoingLight+=diffuseColor.rgb*pow(ri,2.6)*hB*(.42+tP*.3);' +
            'outgoingLight+=tP*diffuseColor.rgb*vec3(.20,.09,.06)*(1.-ri)*.55;' +
            'outgoingLight+=vec3(1.,.97,.9)*(tM*pow(sp,46.)*.75+tC*pow(sp,22.)*.16+tH*pow(sp,18.)*.14+tP*pow(sp,16.)*.05)*(.25+dot(outgoingLight,vec3(.4)));' +
            'outgoingLight=mix(outgoingLight,outgoingLight*.75+diffuseColor.rgb*mix(vec3(.12,.11,.10),vec3(.95,1.,1.1),smoothstep(.25,.9,hB+(nB.x)*.18))*.5,tM*.6);' +
            'outgoingLight+=vE.rgb;\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return 'mcHeros2' + tel; }; m.userData.mcHeros = 1; return m;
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
  function sac(F, c, c2, metal, rouleau) {
    var p = 'corps', w = { part: p, m: TISSU, os: 'torse' }; function O(x) { return Object.assign({}, w, x); }
    bo(F, .29, .34, .13, 0, 1.17, .185, c, O()); bo(F, .30, .13, .15, 0, 1.31, .19, fonce(c, .86), O()); bo(F, .21, .13, .06, 0, 1.08, .265, fonce(c, 1.12), O()); bo(F, .215, .04, .068, 0, 1.135, .266, fonce(c, .8), O()); deux(function (s) { bo(F, .022, .16, .012, s * .075, 1.25, .268, c2, O({ m: CUIR })); bo(F, .03, .024, .016, s * .075, 1.21, .272, metal, O({ m: METAL })); bo(F, .06, .19, .1, s * .165, 1.09, .19, fonce(c, .92), O()); });
    if (rouleau) { F.tuyau([[-.21, 1.41, .19, .004], [-.205, 1.41, .19, .055], [.205, 1.41, .19, .055], [.21, 1.41, .19, .004]], N(12, 8), rouleau, { part: p, m: TISSU, os: 'torse', pli: 40, haut: [0, 1, 0] }); deux(function (s) { F.tuyau([[s * .1, 1.41, .19, .003], [s * .1, 1.41, .19, .059], [s * .125, 1.41, .19, .059], [s * .125, 1.41, .19, .003]], N(12, 8), c2, { part: p, m: CUIR, os: 'torse', pli: 40, haut: [0, 1, 0] }); }); }
    deux(function (s) { bande(F, [[s * .62, 1.03], [s * .56, 1.12], [s * .52, 1.22], [s * .55, 1.32], [s * .75, 1.385]], .038, .026, c2); });
  }
  function echarpe(F, c, bouts) {
    var n = N(16, 10), G = [], i; for (i = 0; i <= n; i++) { var a = i / n * PI * 2; G.push([sin(a) * .118 * F.L, 1.460 + .008 * sin(a * 2 + 1) - .010 * cos(a), .010 - cos(a) * .112, .036 + .006 * sin(a * 3), .95]); }
    F.tuyau(G, N(8, 6), c, { part: 'corps', os: 'cou', haut: [0, 1, 0], m: TISSU }); F.tuyau(G.map(function (p, j) { var a = j / n * PI * 2; return [p[0] * .84, p[1] + .036, .008 + (p[2] - .008) * .84, .027 + .004 * cos(a * 2), .9]; }), N(8, 6), fonce(c, .93), { part: 'corps', os: 'cou', haut: [0, 1, 0], m: TISSU });
    if (bouts) [0, 1].forEach(function (k) { var L = N(7, 4), Gr = [], j; for (j = 0; j <= L; j++) { var t = j / L, y = 1.42 - t * (.36 - k * .09), x = .035 + k * .055 + t * .02, w = .035 + .018 * t; Gr.push([[x - w, y, .115 + t * .03 + k * .016], [x, y - .006, .124 + t * .03 + k * .016], [x + w, y, .115 + t * .03 + k * .016]]); } var o = { part: 'corps', m: TISSU, os: function (p) { var a = doux(1.42, 1.34, p[1]), b = doux(1.27, 1.17, p[1]); return [[IX.cou, 1 - a], [IX.pan1, a * (1 - b)], [IX.pan2, a * b]]; } }; F.grille(Gr, function (i) { return i === L - 1 ? fonce(c, .72) : c; }, o); F.grille(Gr.map(function (r) { return r.map(function (p) { return [p[0], p[1], p[2] - .008]; }); }), fonce(c, .85), Object.assign({}, o, { inv: true })); });
  }
  function lunettes(F, c, verre, y, e) { // lunettes d'aviateur sur le front
    var n = N(20, 12), G = [], i, yy = y || .315; [[-.014, .026], [-.013, .032], [.013, .032], [.014, .026]].forEach(function (q) { var L = [], j; for (j = 0; j <= n; j++) { var a = j / n * PI * 2, b = _.bord(_.profil(_.P_TETE, yy), a, q[1] + .006); L.push([b[0], H + yy + q[0] - .02 * cos(a) * 0, b[1]]); } G.push(L); }); F.grille(G, 0x3a2a1c, { part: 'tete', m: CUIR, inv: true });
    deux(function (s) { var c0 = visage(s * .064, yy + .006, e || .047), k, m = N(14, 9), A = [], ry = s * -.34; [[.030, -.016], [.050, -.012], [.052, .006], [.043, .016], [.036, .014]].forEach(function (q) { var L = []; for (k = 0; k <= m; k++) { var a = k / m * PI * 2, x = cos(a) * q[0], z = -q[1]; L.push([c0[0] + x * cos(ry) + z * sin(ry), c0[1] + sin(a) * q[0] * .86, c0[2] - x * sin(ry) * -1 * -1 + z * cos(ry)]); } A.push(L); }); F.grille(A, c, { part: 'tete', m: METAL, pli: 40 });
      var T = [], ce = coul(verre), cc = [c0[0] - .018 * sin(ry), c0[1], c0[2] - .018 * cos(ry)]; for (k = 0; k < m; k++) T.push([cc, A[4][k], A[4][k + 1], ce, fonce(ce, .55), fonce(ce, .55)]); F.morceau(T, { part: 'tete', m: METAL, lueur: fonce(ce, .3), ombre: false }); });
    bo(F, .03, .016, .016, 0, H + yy + .008, visage(0, yy, (e || .047) + .007)[2], c, { part: 'tete', m: METAL });
  }
  function frange(F, c, L) { L.forEach(function (m) { SC.meche(F, c, m[0].map(function (p) { return visage(p[0], p[1], p[2]); }), m[1], { haut: [0, 1, 0], plat: .5 }); }); }
  var gants = function (F, m, peau) { deux(function (s) { SC.main(F, s, m === peau ? peau : m, m === peau ? PEAU : CUIR); if (m !== peau) F.tour(_.P_BRAS, [[-.44, .002], [-.446, .015], [-.488, .015], [-.494, .004], [-.492, -.04]], N(14, 8), fonce(m, .8), { part: s < 0 ? 'brasG' : 'brasD', base: 1.375, cx: s * .236 * F.L, m: CUIR, pli: 40 }); }); };
  function poche(F, s, y, c) { var X = s * .097 * F.L; bo(F, .022, .1, .085, 0, 0, 0, c, { part: s < 0 ? 'jambeG' : 'jambeD' }); F.t.pop(); F.boite(.024, .1, .09, function (p) { return [X + s * .092 + p[0], y + p[1], p[2]]; }, c, { part: s < 0 ? 'jambeG' : 'jambeD', m: TISSU }); F.boite(.03, .03, .094, function (p) { return [X + s * .094 + p[0], y + .042 + p[1], p[2]]; }, fonce(c, .82), { part: s < 0 ? 'jambeG' : 'jambeD', m: TISSU }); }
  function genou(F, s, c, c2) { var X = s * .097 * F.L, p = s < 0 ? 'jambeG' : 'jambeD', G = [], i, j; F.tour(_.P_JAMBE, [[-.31, .0], [-.32, .011], [-.45, .012], [-.46, .0]], N(16, 9), c2, { part: p, base: .86, cx: X, mx: F.L, m: CUIR, pli: 40 }); for (i = 0; i <= N(5, 3); i++) { var v = i / N(5, 3) * 2 - 1, L = []; for (j = 0; j <= N(6, 4); j++) { var a = (j / N(6, 4) * 2 - 1) * .95, q = _.bord(_.profil(_.P_JAMBE, -.385 - v * .062), a * (1 - .25 * v * v), .012 + .017 * Math.sqrt(max(0, 1 - v * v * .9)) * cos(a * 1.4)); L.push([X + q[0] * F.L, .475 - v * .062, q[1]]); } G.push(L); } F.grille(G, c, { part: p, m: CUIR, inv: false }); }

  HAB[0] = function (F, m) { // Léo, l'éclaireur des nuages : blouson, gilet, écharpe, casquette d'aviateur
    SC.torse(F, m.jacket.color, { bas: m.pants.color }); F.tour(_.P_TORSE, [[.925, .0], [.928, .014], [.985, .015], [.99, .002]], N(20, 12), fonce(m.jacket.color, .72), { part: 'corps', mx: F.L, m: TISSU }); gilet(F, m.vest.color, { bord: fonce(m.vest.color, .7), m: CUIR }); ceinture(F, m.strap.color, m.metal.color);
    deux(function (s) { SC.bras(F, s, m.sleeve.color, { revers: fonce(m.cuff.color, .9) }); bande(F, [[s * .52, 1.06], [s * .72, 1.06], [s * .95, 1.06]], .06, .018, fonce(m.vest.color, .82)); SC.jambe(F, s, m.pants.color, {}); genou(F, s, 0x4a3a2c, 0x33291f); poche(F, s, .67, fonce(m.pants.color, .88)); SC.chaussure(F, s, m.boot.color, m.sole.color, { haut: .27, bout: fonce(m.boot.color, .72) }); });
    bo(F, .05, .05, .01, -.112, 1.29, -.138, m.emblem.color, { m: METAL, lueur: fonce(m.emblem.color, .25) }, [0, -.42, PI / 4]);
    gants(F, m.glove.color, null); echarpe(F, m.scarf.color, true); sac(F, m.pack.color, m.strap.color, m.metal.color, 0x9a4a2a);
  };
  HAB[1] = function (F, m) { // Maya, l'exploratrice : manches retroussées, gilet à poches, chapeau
    SC.torse(F, m.jacket.color, { bas: m.pants.color }); gilet(F, m.vest.color, { bord: fonce(m.vest.color, .74), ouvert: .42 }); ceinture(F, m.strap.color, m.emblem.color);
    deux(function (s) { SC.bras(F, s, m.sleeve.color, { court: true, peau: m.skin.color, revers: fonce(m.cuff.color, .95) }); [1.27, 1.08].forEach(function (y, i) { bande(F, [[s * .5, y], [s * .72, y], [s * .96, y]], i ? .085 : .062, .02, fonce(m.vest.color, .9), { m: TISSU }); bande(F, [[s * .49, y + (i ? .034 : .022)], [s * .72, y + (i ? .034 : .022)], [s * .97, y + (i ? .034 : .022)]], .022, .027, fonce(m.vest.color, .7), { m: TISSU }); }); SC.jambe(F, s, m.pants.color, {}); poche(F, s, .66, fonce(m.pants.color, .86)); SC.chaussure(F, s, m.boot.color, m.sole.color, { haut: .32, bout: fonce(m.boot.color, 1.25) }); });
    F.tuyau([[.2, .90, -.06, .004], [.2, .895, -.06, .036], [.2, .82, -.06, .036], [.2, .815, -.06, .004]], N(10, 7), 0x5a6a48, { part: 'corps', os: 'bassin', m: METAL, haut: [1, 0, 0] });
    gants(F, m.skin.color, m.skin.color); deux(function (s) { F.tour(_.P_BRAS, [[-.45, .0], [-.455, .006], [-.478, .006], [-.482, 0]], N(12, 8), s < 0 ? m.scarf.color : 0x6a4a2a, { part: s < 0 ? 'brasG' : 'brasD', base: 1.375, cx: s * .236 * F.L, m: CUIR }); });
    echarpe(F, m.scarf.color, false); F.tuyau([[-.02, 1.39, -.10, .02], [-.01, 1.35, -.128, .036, .5], [0, 1.31, -.138, .026, .5], [.005, 1.27, -.138, .003, .5]], N(8, 5), m.scarf.color, { part: 'corps', haut: [1, 0, 0] }); sac(F, m.pack.color, m.strap.color, m.metal.color, 0x4a7a3a);
  };
  HAB[2] = function (F, m) { // Nao, le ninja : kimono croisé, ceinture nouée, bandages
    SC.torse(F, m.jacket.color, { bas: m.pants.color }); var r = m.scarf.color, g = 0xc9cdd8;
    F.tour(_.P_TORSE, N([[.86, .02], [.9, .018], [.96, .014], [1.04, .012], [1.12, .012], [1.2, .012], [1.28, .012], [1.34, .012], [1.39, .0]], [[.86, .02], [.96, .014], [1.1, .012], [1.25, .012], [1.39, 0]]), N(22, 14), m.vest.color, { part: 'corps', mx: F.L, de: .02, a: PI * 2 - .02, m: TISSU });
    bande(F, [[-.95, 1.395], [-.62, 1.34], [-.3, 1.25], [.05, 1.15], [.4, 1.05], [.7, .97]], .046, .018, r, { m: TISSU }); bande(F, [[.95, 1.395], [.62, 1.34], [.3, 1.25], [.04, 1.17]], .046, .015, fonce(r, .82), { m: TISSU });
    F.tour(_.P_TORSE, [[.90, .008], [.905, .027], [.935, .03], [.965, .026], [.97, .008]], N(22, 12), r, { part: 'corps', mx: F.L, m: TISSU }); bo(F, .06, .05, .035, -.07, .935, -.15, fonce(r, .8)); [[-.095, .16], [-.055, .21]].forEach(function (q) { bo(F, .042, q[1], .012, q[0], .90 - q[1] / 2, -.145, r, { os: function (p) { var a = doux(.9, .74, p[1]) * .7; return [[IX.bassin, 1 - a], [IX.cuisseG, a]]; } }); });
    deux(function (s) { var pb = s < 0 ? 'brasG' : 'brasD', pj = s < 0 ? 'jambeG' : 'jambeD', k; SC.bras(F, s, m.sleeve.color, {}); F.tour(_.P_BRAS, [[-.27, .0], [-.275, .013], [-.47, .012], [-.475, 0]], N(14, 8), 0x23283a, { part: pb, base: 1.375, cx: s * .236 * F.L, m: CUIR }); for (k = 0; k < 3; k++) F.tour(_.P_BRAS, [[-.30 - k * .06, .01], [-.302 - k * .06, .017], [-.318 - k * .06, .017], [-.32 - k * .06, .01]], N(14, 8), k === 1 ? r : g, { part: pb, base: 1.375, cx: s * .236 * F.L, m: METAL });
      SC.jambe(F, s, m.pants.color, {}); for (k = 0; k < 4; k++) F.tour(_.P_JAMBE, [[-.5 - k * .055, .006], [-.503 - k * .055, .016 - k * .001], [-.545 - k * .055, .013], [-.55 - k * .055, .004]], N(14, 9), k % 2 ? fonce(m.vest.color, .9) : fonce(m.vest.color, 1.15), { part: pj, base: .86, cx: s * .097 * F.L, mx: F.L, m: TISSU }); SC.chaussure(F, s, m.boot.color, m.sole.color, { haut: .19 }); });
    gants(F, m.glove.color, null); echarpe(F, r, true);
    // deux sabres croisés dans le dos
    [-1, 1].forEach(function (s) { var a = s * .62, dx = sin(a), dy = cos(a), z = .165 + (s > 0 ? .035 : 0), c = [0, 1.18]; F.tuyau([[c[0] - dx * .30, c[1] - dy * .30, z, .006], [c[0] - dx * .29, c[1] - dy * .29, z, .024, .6], [c[0] + dx * .2, c[1] + dy * .2, z, .024, .6], [c[0] + dx * .21, c[1] + dy * .21, z, .008]], N(7, 5), 0x1c1f2b, { part: 'corps', os: 'torse', m: CUIR }); F.tuyau([[c[0] + dx * .21, c[1] + dy * .21, z, .042, .5], [c[0] + dx * .225, c[1] + dy * .225, z, .042, .5]], N(9, 6), 0xd0a848, { part: 'corps', os: 'torse', m: METAL }); F.tuyau([[c[0] + dx * .22, c[1] + dy * .22, z, .017], [c[0] + dx * .35, c[1] + dy * .35, z, .016], [c[0] + dx * .355, c[1] + dy * .355, z, .003]], N(7, 5), r, { part: 'corps', os: 'torse', m: TISSU }); });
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
    lunettes(F, m.goggle.color, m.lens.color, .335, .062); frange(F, c, [[[[-.02, .30, .016], [-.05, .285, .028], [-.085, .262, .026], [-.112, .235, .016]], .024], [[[.03, .30, .016], [.015, .28, .03], [-.02, .256, .028], [-.045, .236, .014]], .024], [[[.06, .30, .016], [.08, .28, .026], [.112, .258, .02], [.132, .23, .012]], .022]]);
  };
  TETE[1] = function (F, m) {
    var c = m.hair.color, b = m.beanie.color, G = [], i, j, n = N(28, 16);
    SC.coque(F, c, function (a) { return a < .7 ? .29 : a < 1.3 ? mix(.28, .10, (a - .7) / .6) : a < 1.9 ? .09 : mix(.09, .03, min(1, (a - 1.9) / .6)); }, .02);
    [[.0, .30], [.01, .325], [.16, .322], [.168, .315], [.163, .308], [.0, .286]].forEach(function (q) { var L = []; for (j = 0; j <= n; j++) { var a = j / n * PI * 2, p = _.bord(_.profil(_.P_TETE, .3), a, .02 + q[0] * (1 + .1 * cos(a))), r = q[0] / .168; L.push([p[0], H + q[1] + .02 + r * r * (.045 * pow2(sin(a)) - .02 * max(0, cos(a)) - .012), p[1]]); } G.push(L); }); F.grille(G, b, { part: 'tete', m: TISSU, pli: 60, inv: true });
    F.tour(_.P_TETE, N([[.30, .022], [.33, .026], [.36, .03], [.39, .035], [.41, .038], [.425, .03]], [[.30, .022], [.36, .03], [.41, .038], [.425, .03]]), N(22, 12), b, { part: 'tete', base: H + .03, m: TISSU, vague: function (a, y) { return y > .4 ? -.012 * pow2(cos(a)) : 0; } }); F.boule(0, H + .425, .012, .112, .05, .118, N(12, 8), fonce(b, .92), { part: 'tete', m: TISSU }); F.tour(_.P_TETE, [[.302, .02], [.304, .034], [.334, .037], [.337, .026]], N(22, 12), 0x6a4a2a, { part: 'tete', base: H + .03, m: CUIR });
    F.tuyau([[.17, H + .36, -.05, .012, .4], [.21, H + .43, -.02, .02, .3], [.235, H + .5, .03, .003, .3]], 6, m.jacket.color, { part: 'tete', m: POIL });
    F.tuyau([[0, H + .22, .19, .03], [0, H + .205, .225, .038], [0, H + .19, .245, .03]], N(8, 6), m.scarf.color, { part: 'tete', m: TISSU, haut: [0, 1, 0] }); [[0, 0], [-.03, .015], [.03, .01]].forEach(function (q, i) { SC.meche(F, i ? fonce(c, 1.25) : c, [[q[0] * .3, H + .20, .235], [q[0], H + .13, .275], [q[0] * 1.6, H + .02, .28 + q[1]], [q[0] * 1.4, H - .09, .262], [q[0] * .5, H - .16 + i * .02, .275]], .046, { os: NAT, plat: .8 }); });
    frange(F, c, [[[[-.01, .31, .014], [-.05, .29, .03], [-.1, .25, .026], [-.14, .19, .014], [-.148, .13, .01]], .026], [[[.02, .31, .014], [.07, .285, .03], [.115, .245, .024], [.146, .185, .012]], .024]]);
  };
  function pow2(x) { return x * x; }
  TETE[2] = function (F, m) {
    var c = melange(m.hair.color, 0x2a3048, .4), r = m.beanie.color, n = N(20, 12), i, P;
    SC.coque(F, c, function (a) { return a < .8 ? .30 : a < 1.35 ? mix(.29, .12, (a - .8) / .55) : a < 1.9 ? .12 : mix(.12, .04, min(1, (a - 1.9) / .6)); }, .022);
    // mèches en pointes, couchées vers l'arrière
    P = N([[-.13, .34, -.02, -.8], [.13, .34, -.02, .8], [-.07, .39, -.05, -.45], [.07, .39, -.05, .45], [0, .41, -.03, 0], [-.11, .38, .06, -.7], [.11, .38, .06, .7], [-.04, .425, .05, -.2], [.045, .425, .05, .25], [-.09, .34, .14, -.6], [.09, .34, .14, .6], [0, .38, .14, 0], [-.05, .27, .18, -.35], [.05, .27, .18, .35], [0, .2, .185, 0]], [[-.12, .34, 0, -.8], [.12, .34, 0, .8], [-.05, .4, -.04, -.35], [.05, .4, -.04, .35], [0, .42, .06, 0], [-.08, .33, .14, -.6], [.08, .33, .14, .6], [0, .25, .18, 0]]);
    P.forEach(function (p, i) { var l = .15 + .03 * ((i * 5) % 3); SC.meche(F, i % 3 ? c : fonce(c, 1.3), [[p[0], H + p[1], p[2]], [p[0] + p[3] * .03, H + p[1] + .045, p[2] + .025], [p[0] + p[3] * .07, H + p[1] + .06 + .04 * cos(p[3]), p[2] + .07], [p[0] + p[3] * .12, H + p[1] + .05 + .06 * cos(p[3]), p[2] + l]], .048, { plat: .7 }); });
    frange(F, c, [[[[-.03, .33, .016], [-.07, .305, .038], [-.115, .27, .034], [-.135, .232, .016]], .026], [[[.0, .33, .016], [-.02, .30, .04], [-.045, .268, .036], [-.05, .235, .018]], .024], [[[.04, .33, .016], [.06, .30, .04], [.07, .268, .034], [.058, .238, .018]], .026], [[[.07, .33, .016], [.115, .30, .034], [.145, .255, .024], [.15, .21, .012]], .024]]);
    F.tour(_.P_TETE, [[.283, .012], [.285, .03], [.328, .031], [.33, .014]], N(24, 14), r, { part: 'tete', base: H, m: TISSU }); bo(F, .13, .04, .014, 0, H + .306, visage(0, .306, .034)[2], 0xc8ccd6, { part: 'tete', m: METAL }); bo(F, .02, .02, .02, 0, H + .306, visage(0, .306, .036)[2], r, { part: 'tete', lueur: fonce(r, .5) }, [0, 0, PI / 4]);
    F.boule(0, H + .3, .225, .03, .026, .022, N(8, 6), fonce(r, .8), { part: 'tete', m: TISSU }); [-1, 1].forEach(function (s) { var G = [], j; for (j = 0; j <= N(7, 4); j++) { var t = j / N(7, 4), x = s * (.012 + t * .05), y = H + .30 - t * (.30 + s * .03), z = .23 + .03 * sin(t * 3); G.push([[x - .022, y, z], [x, y, z + .008], [x + .022, y, z]]); } F.grille(G, r, { part: 'tete', os: NAT, m: TISSU }); F.grille(G, fonce(r, .8), { part: 'tete', os: NAT, m: TISSU, inv: true }); });
    // le masque épouse le bas du visage
    F.tour(_.P_TETE, N([[-.012, .01], [.0, .014], [.03, .013], [.07, .013], [.105, .016], [.128, .017], [.135, .003]], [[-.012, .01], [.03, .013], [.08, .014], [.128, .017], [.135, .003]]), N(24, 14), fonce(m.jacket.color, .75), { part: 'tete', base: H, m: TISSU, vague: function (a, y) { return y > .1 ? .02 * max(0, cos(a)) - .02 * max(0, -cos(a)) : 0; } });
    var q = visage(0, .13, .012), nz = []; F.tuyau([[0, H + .172, q[2] + .012, .006], [0, H + .15, q[2] - .010, .021], [0, H + .118, q[2] - .020, .027], [0, H + .085, q[2] - .006, .022], [0, H + .05, q[2] + .012, .010]], N(8, 5), fonce(m.jacket.color, .8), { part: 'tete', m: TISSU, haut: [1, 0, 0] });
  };
  TETE[3] = function (F, m) {
    var c = melange(m.hair.color, 0x4a2c1c, .35), i;
    SC.coque(F, c, function (a) { return a < .6 ? .325 : a < 1.25 ? mix(.32, .17, (a - .6) / .65) : a < 1.75 ? .15 : mix(.13, .05, min(1, (a - 1.75) / .6)); }, .02);
    deux(function (s) { F.boule(s * .135, H + .445, .04, .082, .078, .08, N(12, 8), c, { part: 'tete', m: POIL }); for (i = 0; i < N(9, 5); i++) { var a = i / N(9, 5) * PI * 2, e = i % 2 ? .4 : -.35; F.boule(s * .135 + cos(a) * .058, H + .45 + e * .09, .04 + sin(a) * .056, .036, .036, .036, N(7, 5), fonce(c, i % 2 ? 1.18 : .92), { part: 'tete', m: POIL }); } F.tuyau([[s * .1, H + .372, .03, .046], [s * .107, H + .388, .032, .055], [s * .113, H + .4, .034, .046]], N(10, 7), m.scarf.color, { part: 'tete', m: TISSU, haut: [0, 0, 1] }); });
    // petites boucles autour du front et des tempes
    N([[-.1, .312], [-.055, .325], [0, .33], [.055, .325], [.1, .312], [-.142, .27], [.142, .27]], [[-.08, .318], [0, .33], [.08, .318]]).forEach(function (p, i) { var q = visage(p[0], p[1], .014); F.boule(q[0], q[1], q[2], .03, .025, .022, N(8, 5), fonce(c, i % 2 ? 1.15 : .95), { part: 'tete', m: POIL }); }); deux(function (s) { SC.meche(F, c, [[s * .165, H + .26, -.06], [s * .185, H + .2, -.07], [s * .176, H + .13, -.075], [s * .188, H + .08, -.06]], .017, { plat: .9 }); });
    lunettes(F, 0xb8743a, m.lens.color, .345);
  };

  /* ---------- fabriquer la géométrie d'un héros ---------- */
  var MES = { y0: .78, y1: 1.46, hw: .28, hd: .155, tw: .25, td: .24, th: .5, tz: 0, bl: .65, bw: .105, bd: .115, jl: .78, jw: .12, jd: .13 };
  function parent(x, cibles) { while (x && cibles.indexOf(x) < 0) x = x.parent; return x; }
  M.heros = function (m, cache) {
    var u = m.userData, mm = u.mats, F = new _.Forme(1), nu = u.deco.visible && u.body.material === mm.jacket, v = u.variant || 0, C = _.carte(MES, 1), pris = new Set(), limbes = [m, u.head, u.armL, u.armR, u.legL, u.legR], bout = u.bqM || {};
    function dit(l) { (l || []).forEach(function (x) { if (x) pris.add(x); }); }
    dit([u.body, u.vest, u.pack, u.scarf, u.scarfTail]); dit(u.armMeshes); dit(u.legMeshes); dit(u.decoLimbs); u.deco.traverse(function (x) { pris.add(x); }); u.cap.traverse(function (x) { pris.add(x); }); u.visor.traverse(function (x) { pris.add(x); });
    var bottes = [], semelles = [], gan = []; ['armL', 'armR', 'legL', 'legR'].forEach(function (k) { u[k].children.forEach(function (x) { if (!x.isMesh || pris.has(x)) return; pris.add(x); (k[0] === 'a' ? gan : x.position.y < -.7 ? semelles : bottes).push(x); }); });
    u.head.children.forEach(function (x) { if (x !== u.helmet && x !== u.hVisor && x !== u.hTrim && (x.isMesh || (u.eyes || []).indexOf(x) >= 0)) { x.traverse(function (y) { pris.add(y); }); } }); // visage d'origine
    (bout.sac || []).concat(m.children.filter(function (x) { return x.isMesh && x.position.z > .25 && x.position.y > .9; })).forEach(function (x) { pris.add(x); });
    var peau = mm.skin.color, casque = u.helmet.visible, ferme = casque;
    u.head.traverse(function (x) { if (x.isMesh && x.visible && !pris.has(x) && x.geometry.boundingBox == null) x.geometry.computeBoundingBox(); });
    if (nu) HAB[v](F, mm);
    else {
      var tb = etoffe(F, u.body.material, {}), tm = etoffe(F, u.armMeshes[0].material, {}), tj = etoffe(F, u.legMeshes[0].material, {}), tg = etoffe(F, u.vest.material, {}), ar = casque || u.pads[0].visible ? METAL : TISSU;
      if (tb.texture) { tb.m = ar; } TX_(F, tb, function () { SC.torse(F, tb.col, { bas: tb.texture ? null : tj.col, m: ar, lueur: tb.lueur }); }); if (u.vest.material !== u.body.material) TX_(F, tg, function () { F.tour(_.P_TORSE, N([[1.02, .002], [1.023, .012], [1.1, .012], [1.2, .012], [1.3, .012], [1.36, .012], [1.395, 0]], [[1.02, .002], [1.023, .012], [1.2, .012], [1.35, .012], [1.395, 0]]), N(20, 12), tg.col, { part: 'corps', m: ar, lueur: tg.lueur }); });
      deux(function (s) {
        TX_(F, tm, function () { SC.bras(F, s, tm.col, { m: ar, lueur: tm.lueur }); }); TX_(F, tj, function () { SC.jambe(F, s, tj.col, { m: ar, lueur: tj.lueur }); });
        var g = gan[0] ? etoffe(F, gan[0].material, {}) : { col: peau }, estPeau = gan[0] && gan[0].material === mm.skin; SC.main(F, s, g.texture ? moyenne(g.texture) : g.col, estPeau ? PEAU : CUIR);
        var bm = bottes[0] ? etoffe(F, bottes[0].material, {}) : { col: [.2, .1, .05] }, sm = semelles[0] ? etoffe(F, semelles[0].material, {}) : { col: [.8, .8, .8] }; SC.chaussure(F, s, bm.texture ? moyenne(bm.texture) : bm.col, sm.texture ? moyenne(sm.texture) : sm.col, { haut: .24, lueur: bm.lueur, lueurS: sm.lueur });
      });
      if (u.pack.visible) sac(F, etoffe(F, u.pack.material).col, mm.strap.color, mm.metal.color, null);
      if (u.scarf.visible && !casque) echarpe(F, mm.scarf.color, u.scarfTail.visible);
    }
    SC.cou(F, peau);
    if (!ferme) {
      SC.crane(F, peau); SC.nez(F, peau, v === 0 || v === 2 ? 1 : .88); SC.yeux(F, { peau: peau, iris: mm.iris.color, poil: mm.hair.color, cils: v === 1 || v === 3, taille: v === 1 || v === 3 ? 1.05 : 1, sourcil: v === 1 || v === 3 ? .85 : 1.1 });
      if (!(v === 2 && u.cap.visible)) SC.bouche(F, peau); if (u.cap.visible) TETE[v](F, mm);
      if (v === 0) deux(function (s) { [[.055, .118], [.075, .108], [.068, .126]].forEach(function (p) { SC.pastille(F, s * p[0], p[1], .0042, .0036, .0016, melange(peau, 0x9a4a24, .45), { part: 'tete', m: PEAU, ombre: false, n: 6 }); }); });
    }
    // tout le reste (tenues, armures, chapeaux) est repris et posé sur le corps
    var restes = [];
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
      if (o === m) { f = C.corps; if (e[14] > .2) os = 'torse'; if (u.pads.indexOf(x) >= 0) { var s = e[12] < 0 ? -1 : 1; f = function (p) { return [s * .262 + (p[0] - s * .42) * .58, 1.405 + (p[1] - 1.48) * .75, p[2] * .56]; }; os = s < 0 ? 'clavG' : 'clavD'; } }
      else if (o === u.head) { f = C.tete; os = 'tete'; } else f = C.membre(part.slice(0, 4) === 'bras' ? 'bras' : 'jambe', part.slice(-1) === 'G' ? -1 : 1);
      poser(F, x, e, part, f, mt, os);
    });
    return F;
  };
  // les morceaux ajoutés pendant fn reçoivent la texture de l'étoffe, dépliée autour du corps
  function TX_(F, t, fn) { var n = F.t.length; fn(); if (!t.texture) return; for (var i = n; i < F.t.length; i++) { var mo = F.t[i]; mo.o.texture = t.texture; mo.T.forEach(function (q) { var j, cx = mo.o.cx || 0; for (j = 0; j < 3; j++) { var p = q[j], a = Math.atan2(p[0] - cx, -p[2]) / (PI / 2) + 4.5, z = a % 2, y = (p[1] * 1.9 + 8) % 2; q[6 + j] = [z > 1 ? 2 - z : z, y > 1 ? 2 - y : y]; } }); } }

  /* ---------- fabriquer un personnage du décor (villageois, pirates, guides...) ---------- */
  function boites(g) { var r = []; g.traverse(function (x) { if (x.isMesh && x.geometry.userData.mcB && !x.userData.mcAv) { x.updateMatrix(); x.geometry.userData.mcB.forEach(function (b) { r.push(b); }); } }); return r; }
  function vol(b) { return b[0] * b[1] * b[2]; }
  M.mesurer = function (m) {
    var u = m.userData; if (!u || !u.root || !u.body || !u.head || !u.armL || !u.armR || !u.legL || !u.legR) return null; var bc = boites(u.body), bt = boites(u.head), bb = boites(u.armR), bj = boites(u.legR), bg = boites(u.armL); if (!bc.length || !bt.length || !bb.length || !bj.length) return null;
    var tr = bc.reduce(function (a, b) { return vol(b) > vol(a) ? b : a; }), te = bt.reduce(function (a, b) { return b[1] > .3 && b[0] > .35 && b[2] > .35 && Math.abs(b[3]) < .02 && (a == null || vol(b) > vol(a) * 1.05) && Math.abs(b[4] - .27) < .1 ? b : a; }, null) || bt[0], by = u.body.position.y, e = u.root.scale.x, hanche = u.legR.position.y;
    if (tr[0] < tr[1] * .5 || te[1] < .3 || hanche < .4) return null;
    var y0 = by + tr[4] - tr[1] / 2, y1 = by + tr[4] + tr[1] / 2, hy = u.head.position.y, bas = Math.min.apply(null, bg.map(function (b) { return b[4] - b[1] / 2; })), haut = hy + te[4] + te[1] / 2;
    return { bc: bc, bt: bt, bb: bb, bj: bj, bg: bg, bjg: boites(u.legL), tr: tr, te: te, by: by, S: { y0: max(y0, hanche), y1: y1, hw: tr[0] / 2, hd: tr[2] / 2, tw: te[0] / 2, td: te[2] / 2, th: te[1], tz: te[5], ty: te[4] - te[1] / 2, bl: -bas, bw: bb[0][0] / 2, bd: bb[0][2] / 2, jl: hanche, jw: bj[0][0] / 2, jd: bj[0][2] / 2 }, ech: e * haut / 1.94, L: _.borne(Math.sqrt(tr[0] / haut / .295), 1, 1.28) };
  };
  M.habitant = function (m, me) {
    var F = new _.Forme(me.L), S = me.S, C = _.carte(S, me.L), tr = me.tr, haut = coul(tr[6]), bas = coul(me.bj[0][6]), v = m.userData.scale != null && m.userData.height == null, T = me.bt, peau = me.te[6], i, bois = me.bj.length === 1, jupe = null;
    function corps(b) { boiteDe(F, b, function (p) { return C.corps([p[0], p[1] + me.by, p[2]]); }, { part: 'corps', m: TISSU, os: b[5] > S.hd + .1 ? 'torse' : null }); }
    SC.torse(F, haut, { bas: bas }); me.bc.forEach(function (b) { if (b === tr) return; if (b[1] >= .3 && b[0] > S.hw * 1.9 && b[4] + me.by < S.y0 + .05) jupe = b; else if (!(v && b[1] < .1 && b[0] > S.hw * 1.9)) corps(b); });
    if (v) ceinture(F, melange(bas, [.05, .03, .02], .6), 0xb8a070);
    if (jupe) { var cj = coul(jupe[6]); F.tour(_.P_TORSE, N([[.60, .092], [.605, .10], [.68, .085], [.76, .062], [.84, .035], [.90, .014], [.95, .004]], [[.60, .1], [.72, .075], [.84, .035], [.93, .008]]), N(22, 12), cj, { part: 'corps', mx: me.L, m: TISSU, vague: null }); var de = F.t[F.t.length - 1]; de.o.os = function (p) { var k = doux(.88, .62, p[1]) * .72, g = doux(.09, -.09, p[0]); return [[IX.bassin, 1 - k], [IX.cuisseG, k * g], [IX.cuisseD, k * (1 - g)]]; }; de.T.forEach(function (t) { for (var j = 0; j < 3; j++) { var p = t[j]; if (p[1] < .8) { var a = Math.atan2(p[0], -p[2]), k = 1 + .05 * sin(a * 7) * (.8 - p[1]) * 5; t[j] = [p[0] * k, p[1], p[2] * k]; } } }); }
    [[-1, me.bjg, 'jambeG'], [1, me.bj, 'jambeD']].forEach(function (q) { var l = q[1]; if (l.length < 2) { l.forEach(function (b) { boiteDe(F, b, C.membre('jambe', q[0]), { part: q[2], m: CUIR }); }); return; } SC.jambe(F, q[0], l[0][6], {}); if (!jupe) F.tour(_.P_JAMBE, [[-.66, .0], [-.665, .013], [-.70, .013], [-.705, 0]], N(16, 9), fonce(l[0][6], .8), { part: q[2], base: .86, cx: q[0] * .097 * F.L, mx: F.L }); SC.chaussure(F, q[0], l[1][6], fonce(l[1][6], .45), { haut: l.length > 2 ? .3 : .17 }); });
    [[-1, me.bg, 'brasG'], [1, me.bb, 'brasD']].forEach(function (q) { var l = q[1], d = l[l.length - 1]; SC.bras(F, q[0], l[0][6], { revers: l.length > 2 ? l[1][6] : fonce(l[0][6], .78) }); if (d[0] < .1) boiteDe(F, d, C.membre('bras', q[0]), { part: q[2], m: METAL }); else SC.main(F, q[0], d[6], PEAU); });
    SC.cou(F, peau); SC.crane(F, peau);
    // la tête : on reconnaît les yeux, les cheveux, le nez ; le reste (barbe, chapeau, lunettes) est posé dessus
    var iris = 0x4a3420, poil = null, dessus = null, arriere = null, pris = new Set([me.te]), dev = me.te[5] - S.td, blancs = [], sour = null;
    T.forEach(function (b, k) { if (b[2] <= .045 && b[5] < dev + .02 && b[1] > .1 && b[0] < .2 && b[0] > .1 && coul(b[6])[0] > .9 && coul(b[6])[2] > .9 && abs(b[3]) > .07) blancs.push(k); });
    if (blancs.length === 2) { var w = T[blancs[0]], y0 = w[4] - w[1] * .8, y1 = w[4] + w[1] * .8; T.forEach(function (b) { if (b[2] <= .045 && b[5] < dev + .02 && b[4] > y0 && b[4] < y1 && b[0] < w[0] * 1.2) { pris.add(b); } }); iris = (T[blancs[1] + 1] && blancs[1] === blancs[0] + 1 ? T[blancs[1] + 1] : T[blancs[0] + 1] || [])[6] || iris; }
    if (v) T.forEach(function (b) { if (b !== me.te && b[2] <= .062 && b[5] < dev + .02 && b[4] < me.te[4] + .16 && !(b[0] > .15 && b[4] < .15) && !(b[0] >= .3)) { if (b[1] < .035 && b[4] > .34) sour = b[6]; pris.add(b); } });
    T.forEach(function (b) { if (pris.has(b)) return; if (!dessus && b[0] >= S.tw * 1.9 && b[0] <= S.tw * 2.25 && b[1] <= .22 && b[4] > S.ty + S.th * .85 && b[2] > S.td * 1.8) dessus = b; else if (b[0] >= S.tw * 1.9 && b[2] < .2 && b[5] > .12 && b[1] > .25) arriere = arriere || b; });
    if (dessus && arriere && String(coul(dessus[6])) === String(coul(arriere[6]))) { poil = dessus[6]; pris.add(dessus); pris.add(arriere); } else if (arriere) poil = arriere[6];
    T.forEach(function (b) { if (!pris.has(b) && b[0] < .19 && b[1] <= .17 && b[2] > .04 && b[2] < .16 && abs(b[3]) < .01 && abs(b[4] - .2) < .05 && b[5] < dev) { pris.add(b); } });
    var chapeau = T.some(function (b) { return !pris.has(b) && b[0] > S.tw * 1.8 && b[4] > S.ty + S.th * .9; }), barbe = T.some(function (b) { return !pris.has(b) && b[0] > .3 && b[5] < dev + .06 && b[4] < .16; }), plongeur = T.some(function (b) { return b[0] > S.tw * 2.4 && b[1] > S.th * 1.1; }), long_ = arriere && arriere[1] > .5;
    SC.nez(F, peau, 1.08); SC.yeux(F, { peau: peau, iris: iris, poil: sour || (poil != null ? fonce(poil, .8) : 0x5a3a22), taille: .94, sourcil: barbe ? 1.5 : 1.05, cils: !!jupe || !!long_ }); SC.bouche(F, peau);
    if (poil != null) { SC.coque(F, poil, function (a) { return a < .65 ? .315 : a < 1.3 ? mix(.31, .13, (a - .65) / .65) : a < 1.9 ? .12 : mix(.12, .035, min(1, (a - 1.9) / .6)); }, chapeau ? .012 : .024);
      if (!chapeau) { var gr = (haut[0] * 97 + haut[1] * 53) % 1; frange(F, poil, gr < .5 ? [[[[-.09, .33, .02], [-.03, .325, .042], [.05, .31, .04], [.12, .272, .02]], .034], [[[-.11, .325, .02], [-.08, .305, .036], [-.1, .275, .026], [-.135, .24, .012]], .026]] : [[[[-.05, .335, .02], [-.075, .305, .04], [-.115, .27, .024]], .03], [[[0, .34, .02], [-.01, .305, .042], [-.04, .27, .024]], .03], [[[.05, .335, .02], [.055, .305, .042], [.035, .272, .024]], .03], [[[.09, .33, .02], [.12, .30, .034], [.142, .25, .016]], .026]]); SC.meche(F, fonce(poil, 1.1), [[-.05, H + .42, -.03], [.0, H + .462, -.01], [.05, H + .455, .05], [.09, H + .42, .1]], .036); } }
    T.forEach(function (b) { if (pris.has(b)) return; var c = coul(b[6]), t = poil != null && String(coul(poil)) === String(c) || barbe && b[4] < .2 && b[0] < .6 ? POIL : TISSU; boiteDe(F, b, function (p) { return C.tete([p[0], p[1] - S.ty, p[2]]); }, { part: 'tete', m: t, os: 'tete' }); });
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
    var K = _.kit(), r = [], lots = new Set(), a; F.t.forEach(function (t) { if (t.o.texture) lots.add(t.o.texture); });
    a = F.fin(garde ? function (o) { return !o.texture && garde(o); } : null); if (a.n) r.push({ geo: geo(K, a), mat: M.matiere() });
    lots.forEach(function (t) { var b = F.fin(function (o) { return o.texture === t && (!garde || garde(o)); }); if (b.n) r.push({ geo: geo(K, b), mat: copie(t) }); }); return r;
  };
})();
