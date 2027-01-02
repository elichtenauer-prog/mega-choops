/* MEGA CHOOPS - des personnages vivants (décembre 2026)
   Branché dans jouer/index.html par outils/brancher-heros.py. window.MCHeros
   Le modèle d'origine reste en place et sert de plan : les autres fichiers continuent de changer ses couleurs, ses tenues et ses armures.
   Ici on en tire un vrai corps (épaules, coudes, poignets, doigts, genoux, chevilles) posé sur un squelette, une seule géométrie
   par personnage, et des mouvements calculés : foulée, appuis au sol, élan, visée à deux mains, recul, rechargement. */
(function () {
  'use strict';
  var REG = { ACTIF: true, PNJ: true, LOIN: 62, LOIN_TEL: 34, BRAS_1RE: true, DETAIL: null };
  var K, game, PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt;
  var tel = /[?&]touch=1/.test(location.search) || !!window.MCBasique || document.documentElement.classList.contains('touch');
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function mix(a, b, k) { return a + (b - a) * k; }
  function doux(a, b, x) { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function vers(dt, v) { return 1 - Math.exp(-dt * v); }
  function tourAng(a) { return Math.atan2(sin(a), cos(a)); }
  function fin() { return REG.DETAIL != null ? REG.DETAIL : tel ? 0 : 1; }

  /* =============================== petites maths : quaternions [x,y,z,w] =============================== */
  function qm(a, b, o) { var x = a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], y = a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], z = a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], w = a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]; o = o || [0, 0, 0, 1]; o[0] = x; o[1] = y; o[2] = z; o[3] = w; return o; }
  function qc(a) { return [-a[0], -a[1], -a[2], a[3]]; }
  function qe(x, y, z, o) { // tourne d'abord z, puis x, puis y
    var cx = cos(x / 2), sx = sin(x / 2), cy = cos(y / 2), sy = sin(y / 2), cz = cos(z / 2), sz = sin(z / 2); o = o || [0, 0, 0, 1];
    o[0] = cy * sx * cz + sy * cx * sz; o[1] = sy * cx * cz - cy * sx * sz; o[2] = cy * cx * sz - sy * sx * cz; o[3] = cy * cx * cz + sy * sx * sz; return o;
  }
  function qv(q, v) { var x = q[0], y = q[1], z = q[2], w = q[3], a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; }
  function qs(a, b, k) { var d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = d < 0 ? -1 : 1, o = [mix(a[0], b[0] * s, k), mix(a[1], b[1] * s, k), mix(a[2], b[2] * s, k), mix(a[3], b[3] * s, k)], l = sqrt(o[0] * o[0] + o[1] * o[1] + o[2] * o[2] + o[3] * o[3]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; o[3] /= l; return o; }
  function qb(X, Y, Z) { // repère (colonnes) vers quaternion
    var t = X[0] + Y[1] + Z[2], s; if (t > 0) { s = sqrt(t + 1) * 2; return [(Y[2] - Z[1]) / s, (Z[0] - X[2]) / s, (X[1] - Y[0]) / s, s / 4]; }
    if (X[0] > Y[1] && X[0] > Z[2]) { s = sqrt(1 + X[0] - Y[1] - Z[2]) * 2; return [s / 4, (Y[0] + X[1]) / s, (Z[0] + X[2]) / s, (Y[2] - Z[1]) / s]; }
    if (Y[1] > Z[2]) { s = sqrt(1 + Y[1] - X[0] - Z[2]) * 2; return [(Y[0] + X[1]) / s, s / 4, (Z[1] + Y[2]) / s, (Z[0] - X[2]) / s]; }
    s = sqrt(1 + Z[2] - X[0] - Y[1]) * 2; return [(Z[0] + X[2]) / s, (Z[1] + Y[2]) / s, s / 4, (X[1] - Y[0]) / s];
  }
  function vx(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function vn(a) { var l = sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function va(a, b, k) { k = k == null ? 1 : k; return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function vd(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function vm(a, b, k) { return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; }

  /* =============================== le squelette (devant = -z, droite = +x, taille 1,95) =============================== */
  var OS = [], IX = {};
  function os(n, p, x, y, z) { IX[n] = OS.length; OS.push({ n: n, p: p ? IX[p] : -1, r: [x, y, z] }); }
  os('bassin', null, 0, .90, 0); os('ventre', 'bassin', 0, 1.02, 0); os('torse', 'ventre', 0, 1.18, .005); os('cou', 'torse', 0, 1.43, .012); os('tete', 'cou', 0, 1.51, .004);
  [['G', -1], ['D', 1]].forEach(function (c) {
    var s = c[1], k = c[0];
    os('clav' + k, 'torse', s * .05, 1.385, 0); os('bras' + k, 'clav' + k, s * .226, 1.375, 0); os('av' + k, 'bras' + k, s * .230, 1.105, .004); os('main' + k, 'av' + k, s * .234, .865, 0);
    os('doigts' + k, 'main' + k, s * .234, .782, 0); os('bouts' + k, 'doigts' + k, s * .240, .744, 0); os('pouce' + k, 'main' + k, s * .234, .835, -.03);
    os('cuisse' + k, 'bassin', s * .096, .86, 0); os('tibia' + k, 'cuisse' + k, s * .098, .475, -.004); os('pied' + k, 'tibia' + k, s * .100, .095, .012); os('orteils' + k, 'pied' + k, s * .102, .03, -.105);
    os('paup' + k, 'tete', s * .079, 1.735, 0); os('sourcil' + k, 'tete', s * .08, 1.775, 0); os('iris' + k, 'tete', s * .079, 1.70, 0);
  });
  os('bouche', 'tete', 0, 1.594, -.17); os('pan1', 'cou', .05, 1.42, .13); os('pan2', 'pan1', .06, 1.22, .16); os('nat1', 'tete', 0, 1.78, .19); os('nat2', 'nat1', 0, 1.62, .23);
  /* =============================== les proportions réalistes (style « aventurier réaliste », 31.12.2026) ===============================
     Tout est dessiné sur le premier squelette, puis ramené ici à de vraies proportions : tête plus petite, jambes et bras plus longs, corps plus fin. */
  var TT = .74, Y0 = 1.51, Y1 = 1.585, LX = .92;
  var ZC = [[0, 0], [.475, .53], [.86, .96], [1.375, 1.47], [1.51, 1.585], [2.51, 2.385]], ZJ = [[0, 0], [.095, .095], [.475, .53], [.86, .96], [1.86, 1.96]], ZB = [[-.135, -.035], [.865, .885], [1.105, 1.165], [1.375, 1.47], [2.375, 2.47]];
  function palier(T, y, inv) { var a = inv ? 1 : 0, b = 1 - a, i = 0; while (i < T.length - 2 && y > T[i + 1][a]) i++; return T[i][b] + (y - T[i][a]) * (T[i + 1][b] - T[i][b]) / (T[i + 1][a] - T[i][a]); }
  function table(part) { return part === 'corps' ? ZC : /^jambe/.test(part) ? ZJ : ZB; }
  function reel(p, part) { return part === 'tete' ? [p[0] * TT, Y1 + (p[1] - Y0) * TT, .004 + (p[2] - .004) * TT] : [p[0] * LX, palier(table(part), p[1]), p[2] * LX]; }
  function plan(p, part) { return part === 'tete' ? [p[0] / TT, Y0 + (p[1] - Y1) / TT, .004 + (p[2] - .004) / TT] : [p[0] / LX, palier(table(part), p[1], 1), p[2] / LX]; }
  OS.forEach(function (o) { var n = o.n; o.part = /^(tete|paup|sourcil|iris|bouche|nat)/.test(n) ? 'tete' : /^(bras|av|main|doigts|bouts|pouce)/.test(n) ? 'bras' : /^(cuisse|tibia|pied|orteils)/.test(n) ? 'jambe' : 'corps'; o.a = o.r; o.r = reel(o.r, o.part); });
  var NB = OS.length, TX = 4 * Math.ceil(sqrt(NB * 4) / 4);
  var LB = 1.47 - 1.165, LA = 1.165 - .885, LC = .96 - .53, LT = .53 - .095;

  /* =============================== les formes du corps =============================== */
  // profils : [y, demi-largeur, demi-profondeur, décalage z, carré (2 = rond, 4 = carré)]
  var P_TORSE = [[.80, .06, .06, .01, 2.2], [.835, .128, .102, .01, 2.4], [.90, .168, .118, .008, 2.5], [.97, .158, .111, .002, 2.4], [1.04, .150, .106, 0, 2.4], [1.12, .160, .112, 0, 2.5], [1.22, .184, .126, -.004, 2.6], [1.31, .206, .124, .002, 2.6], [1.365, .222, .106, .008, 2.4], [1.40, .214, .094, .012, 2.2], [1.432, .134, .080, .012, 2.1], [1.455, .076, .068, .012, 2], [1.54, .062, .062, .006, 2]];
  var P_BRAS = [[.036, .002, .002, 0, 2], [.032, .026, .028, 0, 2], [.020, .046, .050, 0, 2], [-.002, .061, .066, 0, 2.05], [-.035, .068, .072, 0, 2.1], [-.08, .071, .074, 0, 2.1], [-.16, .061, .065, -.002, 2.1], [-.25, .055, .058, .002, 2.1], [-.29, .056, .06, .002, 2.1], [-.35, .057, .059, 0, 2.1], [-.43, .049, .05, 0, 2.1], [-.505, .041, .043, 0, 2.1]];
  var P_JAMBE = [[.06, .06, .08, .01, 2.2], [0, .094, .112, .004, 2.2], [-.09, .093, .106, 0, 2.2], [-.2, .083, .094, -.002, 2.2], [-.32, .074, .083, -.004, 2.2], [-.385, .071, .083, -.007, 2.2], [-.45, .068, .078, .004, 2.2], [-.54, .069, .08, .012, 2.2], [-.65, .059, .067, .01, 2.2], [-.75, .053, .059, .01, 2.2], [-.86, .05, .06, .01, 2.2]];
  // la tête, y compté depuis 1,51
  var P_TETE = [[-.012, .03, .03, -.05, 2], [.0, .072, .072, -.062, 2.1], [.025, .108, .118, -.045, 2.2], [.07, .140, .150, -.022, 2.4], [.13, .163, .170, -.004, 2.5], [.20, .174, .180, .004, 2.5], [.27, .174, .184, .008, 2.4], [.33, .162, .172, .010, 2.3], [.38, .130, .140, .012, 2.2], [.415, .078, .084, .012, 2], [.428, .02, .022, .012, 2]];
  function profil(T, y) { // interpolation régulière
    var n = T.length, sens = T[0][0] < T[n - 1][0], i = 0; if (sens ? y <= T[0][0] : y >= T[0][0]) return T[0]; if (sens ? y >= T[n - 1][0] : y <= T[n - 1][0]) return T[n - 1];
    while (sens ? T[i + 1][0] < y : T[i + 1][0] > y) i++;
    var a = T[max(0, i - 1)], b = T[i], c = T[i + 1], d = T[min(n - 1, i + 2)], t = (y - b[0]) / (c[0] - b[0]), r = [y], j;
    for (j = 1; j < 5; j++) r[j] = max(.004 * (j < 3), .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)) || 0;
    r[3] = mix(b[3], c[3], t); return r;
  }
  function bord(p, a, g) { // point du contour à l'angle a (0 = devant, tourne vers la droite), g = épaisseur ajoutée
    var s = sin(a), c = -cos(a), q = 2 / p[4], x = Math.sign(s) * Math.pow(abs(s), q), z = Math.sign(c) * Math.pow(abs(c), q); return [x * (p[1] + (g || 0)), z * (p[2] + (g || 0)) + p[3]];
  }
  function creux(x, y, a, b, l) { x = abs(x) - a; y -= b; return Math.exp(-(x * x + y * y) / (l * l)); }
  function relief(x, y) { return .008 * creux(x, y, .098, .118, .040) + .011 * creux(x, y, 0, .034, .034) + .006 * creux(x, y, .070, .262, .036) - .005 * creux(x, y, .150, .085, .035); }
  function visage(x, y, g) { // point de la peau du visage, y depuis 1,51
    var p = profil(P_TETE, y), u = min(.98, abs(x) / p[1]), z = Math.pow(1 - Math.pow(u, p[4]), 1 / p[4]); return [x, 1.51 + y, -z * p[2] + p[3] - relief(x, y) - (g || 0)];
  }

  /* =============================== l'atelier : on empile des triangles, il rend une géométrie =============================== */
  var TISSU = 0, PEAU = .25, CUIR = .5, METAL = .75, POIL = 1;
  var Cc;
  function coul(c) { if (c && c.isColor) return [c.r, c.g, c.b]; if (Array.isArray(c)) return c; Cc = Cc || new K.Couleur(); Cc.set(c); return [Cc.r, Cc.g, Cc.b]; }
  function fonce(c, k) { c = coul(c); return [c[0] * k, c[1] * k, c[2] * k]; }
  function melange(a, b, k) { a = coul(a); b = coul(b); return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; }
  function Forme(corpulence) { this.t = []; this.L = corpulence || 1; this.lots = new Map(); }
  Forme.prototype = {
    // un morceau : liste de [a,b,c, coulA,coulB,coulC], sa partie du corps, sa matière, sa lumière
    morceau: function (T, o) { this.t.push({ T: T, o: o }); },
    // surface tendue sur une grille de points G[i][j]
    grille: function (G, col, o) {
      var T = [], i, j, f = typeof col === 'function' ? col : null, c0 = f ? null : coul(col);
      function C(a, b) { return f ? coul(f(a, b)) : c0; }
      for (i = 0; i < G.length - 1; i++) for (j = 0; j < G[i].length - 1; j++) {
        var a = G[i][j], b = G[i][j + 1], c = G[i + 1][j + 1], d = G[i + 1][j], net = f && o.net, ca = C(i, j), cb = net ? ca : C(i, j + 1), cc = net ? ca : C(i + 1, j + 1), cd = net ? ca : C(i + 1, j);
        if (o.inv) { T.push([a, c, b, ca, cc, cb]); T.push([a, d, c, ca, cd, cc]); } else { T.push([a, b, c, ca, cb, cc]); T.push([a, c, d, ca, cc, cd]); }
      }
      this.morceau(T, o);
    },
    // tour : anneaux empilés selon un profil, de y0 à y1
    tour: function (tab, ys, n, col, o) {
      var G = [], i, j, m = o.mx || 1, b = o.base || 0; if (o.de == null) { o.de = 0; o.a = PI * 2; }
      for (i = 0; i < ys.length; i++) {
        var y = Array.isArray(ys[i]) ? ys[i][0] : ys[i], g = (o.g || 0) + (Array.isArray(ys[i]) ? ys[i][1] : 0), p = profil(tab, y), L = [];
        for (j = 0; j <= n; j++) { var an = o.de + (o.a - o.de) * j / n, q = bord(p, an, g); L.push([(o.cx || 0) + q[0] * m, b + y + (o.vague ? o.vague(an, y) : 0), (o.cz || 0) + q[1] * (o.mz || 1)]); }
        G.push(L);
      }
      o.inv = G[0][0][1] < G[G.length - 1][0][1] ? true : false; if (o.retourne) o.inv = !o.inv;
      this.grille(G, col, o); return G;
    },
    // tuyau le long d'un chemin : pts [[x,y,z,r,(aplati)]]
    tuyau: function (pts, n, col, o) {
      var G = [], i, j, U = o.haut || [0, 0, 1];
      for (i = 0; i < pts.length; i++) {
        var fi = pts.length - 1, boucle = fi > 5 && abs(pts[0][0] - pts[fi][0]) + abs(pts[0][1] - pts[fi][1]) + abs(pts[0][2] - pts[fi][2]) < 1e-4, a = pts[i ? i - 1 : boucle ? fi - 1 : 0], b = pts[i < fi ? i + 1 : boucle ? 1 : fi], d = vn([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), s = vn(vx(d, U)), t = vx(s, d), r = pts[i][3], e = pts[i][4] == null ? 1 : pts[i][4], L = [];
        for (j = 0; j <= n; j++) { var an = j / n * PI * 2, x = cos(an) * r, y = sin(an) * r * e; L.push([pts[i][0] + s[0] * x + t[0] * y, pts[i][1] + s[1] * x + t[1] * y, pts[i][2] + s[2] * x + t[2] * y]); } G.push(L);
      }
      this.grille(G, col, Object.assign({}, o, { inv: !o.inv }));
    },
    boule: function (x, y, z, rx, ry, rz, n, col, o) {
      var G = [], i, j, m = max(4, Math.round(n * .7)); for (i = 0; i <= m; i++) { var v = i / m * PI, L = []; for (j = 0; j <= n; j++) { var u = j / n * PI * 2; L.push([x + sin(v) * sin(u) * rx, y + cos(v) * ry, z - sin(v) * cos(u) * rz]); } G.push(L); } o.inv = false; this.grille(G, col, o);
    },
    // boîte aux coins arrondis, découpée assez finement pour épouser le corps ; f place chaque point
    boite: function (w, h, d, f, col, o) {
      var D = [w / 2, h / 2, d / 2], b = fin() ? min(w, h, d) * .22 : 0, pas = o.pas || (fin() ? .085 : .15), ax, s, moi = this, T = []; if (b < .004) b = 0;
      var c = coul(col), c2 = fonce(c, .86);
      function sub(H) { var n = max(1, Math.round((2 * H - 2 * b) / pas)), r = b ? [-H] : [], i; for (i = 0; i <= n; i++) r.push(-H + b + (2 * H - 2 * b) * i / n); if (b) r.push(H); return r; }
      function pt(p) { if (b) { var q = [borne(p[0], b - D[0], D[0] - b), borne(p[1], b - D[1], D[1] - b), borne(p[2], b - D[2], D[2] - b)], e = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], l = sqrt(vd(e, e)); if (l > b) { p = va(q, e, b / l); } } var r = f(p); r.t = p[1] / h + .5; return r; }
      for (ax = 0; ax < 3; ax++) for (s = -1; s < 2; s += 2) {
        var u = (ax + 1) % 3, v = (ax + 2) % 3, U = sub(D[u]), V = sub(D[v]), G = U.map(function (a) { return V.map(function (e) { var p = [0, 0, 0]; p[ax] = s * D[ax]; p[u] = a; p[v] = e; return pt(p); }); }), i, j;
        for (i = 0; i < U.length - 1; i++) for (j = 0; j < V.length - 1; j++) { var A = G[i][j], B = G[i + 1][j], E = G[i + 1][j + 1], F = G[i][j + 1], ca = A.t > .5 ? c : c2, cb = B.t > .5 ? c : c2, ce = E.t > .5 ? c : c2, cf = F.t > .5 ? c : c2; if (s > 0) T.push([A, B, E, ca, cb, ce], [A, E, F, ca, ce, cf]); else T.push([A, E, B, ca, ce, cb], [A, F, E, ca, cf, ce]); }
      }
      moi.morceau(T, o);
    },
    // rend { geo } : positions, normales lissées, couleurs, lumière + matière, os
    fin: function (garde) {
      var P = [], N = [], C = [], E = [], S = [], W = [], UV = [], X = [], nv = 0, Lc = this.L;
      this.t.forEach(function (m) {
        var o = m.o; if (garde && !garde(o)) return; if (!garde && o.texture) return;
        var T = m.T, F = [], cartes = new Map(), i, j, cs = cos((o.pli || 52) * PI / 180), vus = new Map(), em = o.lueur || [0, 0, 0], ma = o.m == null ? TISSU : o.m;
        for (i = 0; i < T.length; i++) {
          var a = T[i][0], b = T[i][1], c = T[i][2], n = vx([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]), l = sqrt(vd(n, n)); if (l < 1e-9) { F.push(null); continue; }
          F.push({ n: n, u: [n[0] / l, n[1] / l, n[2] / l] });
          for (j = 0; j < 3; j++) { var q = T[i][j], k = Math.round(q[0] * 4e3) + ',' + Math.round(q[1] * 4e3) + ',' + Math.round(q[2] * 4e3); if (!cartes.has(k)) cartes.set(k, []); cartes.get(k).push(F[i]); }
        }
        for (i = 0; i < T.length; i++) {
          if (!F[i]) continue;
          for (j = 0; j < 3; j++) {
            var p = T[i][j], kk = Math.round(p[0] * 4e3) + ',' + Math.round(p[1] * 4e3) + ',' + Math.round(p[2] * 4e3), s = [0, 0, 0]; cartes.get(kk).forEach(function (f) { if (vd(f.u, F[i].u) > cs) { s[0] += f.n[0]; s[1] += f.n[1]; s[2] += f.n[2]; } }); s = vn(s);
            var co = T[i][3 + j], uv = T[i][6 + j], cle = kk + '|' + Math.round(s[0] * 30) + ',' + Math.round(s[1] * 30) + ',' + Math.round(s[2] * 30) + '|' + Math.round(co[0] * 200) + ',' + Math.round(co[1] * 200) + ',' + Math.round(co[2] * 200) + (uv ? '|' + uv[0].toFixed(3) + ',' + uv[1].toFixed(3) : ''), id = vus.get(cle);
            if (id === undefined) {
              id = nv++; vus.set(cle, id); var om = o.ombre === false ? 1 : ombre(p, s, o.part), w = poids(o.part, p, o.os);
              var pr = reel(p, o.part || 'corps'); P.push(pr[0], pr[1], pr[2]); N.push(s[0], s[1], s[2]); C.push(co[0] * om, co[1] * om, co[2] * om); E.push(em[0], em[1], em[2], ma); if (uv) UV.push(uv[0], uv[1]);
              for (var z = 0; z < 4; z++) { S.push(w[z] ? w[z][0] : 0); W.push(w[z] ? w[z][1] : 0); }
            }
            X.push(id);
          }
        }
      });
      if (Lc !== 1) for (var i = 0; i < P.length; i += 3) P[i] *= 1;   // la corpulence est déjà dans les formes
      return { P: P, N: N, C: C, E: E, S: S, W: W, UV: UV, X: X, n: nv };
    }
  };
  function ombre(p, n, part) { // les creux sont un peu plus sombres
    var y = p[1], k = 1; if (part === 'corps') { k = mix(.8, 1, doux(.8, .95, y)) * mix(1, .86, doux(1.36, 1.46, y) * (abs(p[0]) < .12 ? 1 : 0)); if (abs(p[0]) > .14 && y > 1.05 && y < 1.3) k *= .9; }
    else if (/^jambe/.test(part)) k = mix(.82, 1, doux(.0, .3, .86 - y)) * mix(.88, 1, doux(0, .14, y)); else if (/^bras/.test(part)) { var i = part === 'brasG' ? 1 : -1; k = 1 - .16 * max(0, n[0] * i); }
    else if (part === 'tete') k = mix(.84, 1, doux(1.5, 1.57, y)); return k * (n[1] < -.4 ? .86 : 1);
  }
  // à quels os un point est attaché
  function poids(part, p, force) {
    if (force) { if (typeof force === 'function') return force(p); return [[IX[force], 1]]; }
    var y = p[1], k, a, b, c, d;
    if (part === 'tete') { k = doux(1.49, 1.53, y); return k >= 1 ? [[IX.tete, 1]] : [[IX.tete, k], [IX.cou, 1 - k]]; }
    if (part === 'corps') {
      a = doux(.92, 1.03, y); b = doux(1.05, 1.2, y); c = doux(1.41, 1.47, y) * (abs(p[0]) < .13 ? 1 : 0); d = doux(.12, .2, abs(p[0])) * doux(1.26, 1.36, y) * .7;
      var w = [[IX.torse, b * (1 - c) * (1 - d)], [c > 0 ? IX.cou : IX['clav' + (p[0] < 0 ? 'G' : 'D')], c > 0 ? c : b * d], [IX.ventre, a * (1 - b)], [IX.bassin, 1 - a]]; if (c > 0) w[0][1] = b * (1 - c); return w;
    }
    var s = part.slice(-1);
    if (part.slice(0, 4) === 'bras') {
      a = doux(1.43, 1.36, y); b = doux(1.105 + .05, 1.105 - .05, y); c = doux(.885, .855, y); return [[IX['bras' + s], a * (1 - b)], [IX['av' + s], b * (1 - c)], [IX['main' + s], c], [IX['clav' + s], 1 - a]];
    }
    a = doux(.92, .82, y); b = doux(.475 + .065, .475 - .065, y); c = doux(.13, .085, y); return [[IX['cuisse' + s], a * (1 - b)], [IX['tibia' + s], b * (1 - c)], [IX['pied' + s], c], [IX.bassin, 1 - a]];
  }

  /* =============================== ranger les anciennes pièces (boîtes) sur le nouveau corps =============================== */
  // S = mesures de l'ancien modèle : hanche, épaules, demi-largeurs...
  function carte(S, L) {
    function radial(x, z, hx, hz, p, mince, kx) { // p : anneau du nouveau corps ; hors de la peau, on garde l'épaisseur
      var u = x / hx, v = z / hz, q = max(abs(u), abs(v)); if (q < 1e-4) return [p[3] * 0, p[3]]; var e = p[4], l = Math.pow(Math.pow(abs(u), e) + Math.pow(abs(v), e), 1 / e), bx = u / l, bz = v / l, ex = (q > 1 ? (q - 1) : 0) + (S.pousse && q > .965 ? S.pousse / hx : 0), qq = min(1, q);
      return [bx * (p[1] * kx) * qq + ex * (u / q) * hx * mince, bz * p[2] * qq + ex * (v / q) * hz * mince + p[3]];
    }
    return {
      corps: function (p) {
        var y = p[1], n, r; if (y < S.y0) n = .86 + (y - S.y0) * 1.0; else if (y < S.y1) n = mix(.86, 1.40, (y - S.y0) / (S.y1 - S.y0)); else n = 1.40 + (y - S.y1) * .85;
        r = radial(p[0], p[2], S.hw, S.hd, profil(P_TORSE, borne(n, .87, 1.375)), .92, L); return [r[0], n, r[1]];
      },
      tete: function (p) {
        var k = .43 / S.th, y = p[1] * k, r = radial(p[0], p[2] - (S.tz || 0), S.tw, S.td, profil(P_TETE, borne(y, .07, .34)), .84, 1); return [r[0], 1.51 + y, r[1]];
      },
      membre: function (nom, s) {
        var bras = nom === 'bras', h = bras ? S.bl : S.jl, tab = bras ? P_BRAS : P_JAMBE, by = bras ? 1.375 : .86, X = bras ? .226 : .097, H = bras ? .58 : .86, hx = bras ? S.bw : S.jw, hz = bras ? S.bd : S.jd;
        return function (p) { var y = p[1] * H / h, r = radial(p[0], p[2], hx, hz, profil(tab, borne(y, -H + .03, -.0)), .9, L); return [s * X * L + r[0], by + y, r[1]]; };
      }
    };
  }

  /* =============================== les morceaux du nouveau corps =============================== */
  function N(a, b) { return fin() ? a : b; }
  function lignes(a, b, n) { var r = [], i; for (i = 0; i <= n; i++) r.push(a + (b - a) * i / n); return r; }
  var SC = {
    torse: function (F, c, o) { // o : gilet, bas (couleur du pantalon au bassin), m
      var plis = fin() ? function (an, y) { return (.006 * sin(y * 58 + an * 2) + .003 * sin(an * 5 - y * 30)) * (1 - doux(1.0, 1.18, y)); } : null;
      F.tour(P_TORSE, N([.80, .835, .87, .90, .94, .98, 1.02, 1.06, 1.11, 1.16, 1.22, 1.27, 1.31, 1.345, 1.375, 1.40, 1.425, [1.452, .008], [1.456, -.004]], [.80, .84, .90, .97, 1.05, 1.14, 1.23, 1.32, 1.375, 1.42, [1.452, .008], [1.456, -.004]]), N(20, 12), function (i, j) { return o.bas && i < N(4, 3) ? o.bas : c; }, { part: 'corps', mx: F.L, m: o.m || TISSU, lueur: o.lueur, vague: plis });
    },
    cou: function (F, peau) { F.tour(P_TORSE, [1.42, 1.45, 1.50, 1.54], N(12, 8), peau, { g: -.004, part: 'corps', m: PEAU }); },
    bras: function (F, s, c, o) {
      var part = s < 0 ? 'brasG' : 'brasD', X = s * .226 * F.L, bas = o.court ? -.2 : -.485;
      var ys = N([[.036, -.006], .036, .032, .020, .005, -.012, -.025, -.06, -.11, -.16, -.2, -.235, -.262, -.29, -.32, -.36, -.41, -.45, -.485], [[.036, -.006], .030, .005, -.05, -.16, -.235, -.285, -.36, -.485]).filter(function (y) { return (y[0] || y) >= bas - .01; });
      F.tour(P_BRAS, ys, N(14, 8), c, { part: part, base: 1.375, cx: X, g: .004, m: o.m || TISSU, lueur: o.lueur, vague: fin() ? function (a, y) { return y < -.18 && y > -.33 ? .009 * sin(a * 2 + y * 60) : 0; } : null });
      if (o.court) F.tour(P_BRAS, lignes(-.18, -.5, N(9, 5)), N(12, 8), o.peau, { part: part, base: 1.375, cx: X, g: -.006, m: PEAU });
      // la manche se termine par un revers
      if (o.revers) F.tour(P_BRAS, [[bas + .035, -.002], [bas + .03, .009], [bas - .006, .009], [bas - .012, -.004], [bas - .010, -.045]], N(14, 8), o.revers, { part: part, base: 1.375, cx: X, m: o.m || TISSU, pli: 40 });
    },
    main: function (F, s, c, m) {
      var k = s < 0 ? 'G' : 'D', X = s * .234 * F.L, dx = X - s * .234, gros = m === PEAU ? 1 : 1.12, i, j;
      F.boule(X, .872, 0, .031 * gros, .034, .031 * gros, N(9, 6), c, { part: 'bras' + k, m: m, os: 'main' + k }); F.tuyau([[X, .90, 0, .036 * gros, 1], [X, .872, 0, .035 * gros, 1.05], [X - s * .001, .845, 0, .030 * gros, 1.45], [X - s * .003, .81, 0, .028 * gros, 1.62], [X - s * .002, .782, 0, .022 * gros, 1.9], [X - s * .001, .774, 0, .006, 1.9]], N(10, 7), c, { part: 'bras' + k, m: m });
      var D = N([[-.034, .068], [-.0115, .078], [.0115, .074], [.034, .06]], [[-.022, .07], [.022, .07]]), r = N(.0125, .02) * gros;
      for (i = 0; i < D.length; i++) { var z = D[i][0], l = D[i][1]; F.tuyau([[X - s * .002, .80, z, r * .9], [X - s * .003, .782, z, r * 1.05], [X - s * .003, .782 - l * .5, z, r], [X - s * .005, .782 - l * .9, z, r * .82], [X - s * .006, .782 - l, z, r * .2]], N(6, 5), c, { part: 'bras' + k, m: m, pli: 70, os: function (p) { var a = doux(.79, .774, p[1]), b = doux(.752, .736, p[1]); return [[IX['main' + k], 1 - a], [IX['doigts' + k], a * (1 - b)], [IX['bouts' + k], b]]; } }); }
      F.tuyau([[X - s * .004, .85, -.022, .015 * gros], [X - s * .01, .826, -.045, .016 * gros], [X - s * .014, .797, -.056, .0135 * gros], [X - s * .015, .776, -.058, .004]], N(6, 5), c, { part: 'bras' + k, m: m, pli: 70, os: function (p) { var a = doux(-.02, -.04, p[2]); return [[IX['main' + k], 1 - a], [IX['pouce' + k], a]]; } });
    },
    jambe: function (F, s, c, o) {
      var part = s < 0 ? 'jambeG' : 'jambeD', X = s * .097 * F.L, bas = o.court ? -.36 : o.bas || -.70;
      F.tour(P_JAMBE, N([.05, .02, -.02, -.07, -.13, -.2, -.27, -.32, -.355, -.385, -.415, -.45, -.5, -.55, -.6, -.65, -.70], [.05, 0, -.09, -.2, -.31, -.385, -.45, -.55, -.70]).filter(function (y) { return y >= bas - .01; }), N(16, 9), c, { part: part, base: .86, cx: X, mx: F.L, g: o.large || .005, m: o.m || TISSU, lueur: o.lueur, vague: fin() ? function (a, y) { return y < -.52 ? .011 * sin(a * 2 + y * 45 + s) : y < -.3 && y > -.47 ? .009 * sin(a * 3 + y * 50) : 0; } : null });
      if (o.court) { F.tour(P_JAMBE, lignes(-.33, -.75, N(8, 5)), N(12, 8), o.peau, { part: part, base: .86, cx: X, mx: F.L, g: -.004, m: PEAU }); F.tour(P_JAMBE, [[-.33, .008], [-.365, .012], [-.368, 0]], N(16, 9), fonce(c, .85), { part: part, base: .86, cx: X, mx: F.L, m: o.m || TISSU }); }
    },
    chaussure: function (F, s, c, sem, o) { // tige, bout rond, semelle
      var part = s < 0 ? 'jambeG' : 'jambeD', k = s < 0 ? 'G' : 'D', X = s * .1 * F.L, haut = o.haut == null ? .24 : o.haut, n = N(16, 9), l = o.lueur;
      if (haut > .13) { F.tour(P_JAMBE, N([haut - .86, haut - .875, -.72, -.78, -.83], [haut - .86, -.74, -.83]).map(function (y, i) { return [y, i === 0 ? .002 : .009 + (y > -.72 ? .003 : 0)]; }), n, c, { part: part, base: .86, cx: X, mx: F.L, m: CUIR, lueur: l }); F.tour(P_JAMBE, [[haut - .858, .0], [haut - .85, .016], [haut - .885, .017], [haut - .89, .006]], n, o.revers || fonce(c, .7), { part: part, base: .86, cx: X, mx: F.L, m: CUIR }); }
      var fo = function (p) { var a = doux(-.085, -.125, p[2]), b = doux(.085, .13, p[1]) * (haut > .13 ? 1 : 0); return [[IX['pied' + k], (1 - a) * (1 - b)], [IX['orteils' + k], a * (1 - b)], [IX['tibia' + k], b]]; };
      // le pied : coupes de l'arrière vers l'avant [z, demi-largeur, hauteur]
      var Z = N([[.088, .004, .06], [.084, .032, .088], [.066, .048, .112], [.03, .054, .135], [-.01, .054, .138], [-.045, .055, .122], [-.085, .058, .098], [-.125, .060, .08], [-.16, .055, .069], [-.185, .042, .056], [-.2, .02, .044], [-.204, .003, .038]], [[.088, .004, .06], [.07, .046, .11], [0, .054, .137], [-.07, .057, .105], [-.14, .059, .076], [-.19, .036, .054], [-.204, .003, .038]]), G = Z.map(function (z) { var L = [], j; for (j = 0; j <= n; j++) { var a = j / n * PI * 2, x = Math.sign(sin(a)) * Math.pow(abs(sin(a)), .85) * z[1], y = .02 + (z[2] - .02) * (.5 + .5 * cos(a)); if (cos(a) < 0) x *= 1.02; L.push([X + x, y, z[0]]); } return L; });
      F.grille(G, function (i) { return o.bout && Z[min(i, Z.length - 1)][0] < -.12 ? o.bout : c; }, { part: part, m: CUIR, os: fo, lueur: l, inv: true });
      var R = [], h, e; [[.034, .001], [.03, .008], [.004, .008], [.0, .0]].forEach(function (q) { var L = []; for (h = 0; h <= n; h++) { var a = h / n * PI * 2, z = -.058 + cos(a) * -.147, w = z < -.06 ? .060 : .052 + .008 * doux(.03, -.06, z); e = Math.pow(abs(sin(a)), .62) * Math.sign(sin(a)); L.push([X + e * (w + q[1]), q[0] + (z < -.17 ? .006 : 0), z * 1 + (z > -.058 ? 1 : -1) * q[1] * abs(cos(a))]); } R.push(L); });
      var fond = R[3].map(function (p) { return [X, .0, -.058]; }); R.push(fond); F.grille(R, sem, { part: part, m: CUIR, os: fo, lueur: o.lueurS, pli: 40, inv: false });
    },
    crane: function (F, peau) {
      var c = coul(peau), rose = melange(c, [.75, .16, .12], .16);
      F.tour(P_TETE, N([-.012, 0, .012, .03, .055, .085, .12, .16, .2, .24, .28, .32, .355, .385, .41, .428], [-.012, 0, .03, .08, .14, .2, .26, .32, .38, .428]), N(32, 16), function (i, j) { var a = j / N(32, 16) * PI * 2, y = N([-.012, 0, .012, .03, .055, .085, .12, .16, .2, .24, .28, .32, .355, .385, .41, .428], [-.012, 0, .03, .08, .14, .2, .26, .32, .38, .428])[i], k = Math.exp(-Math.pow((abs(tourAng(a)) - .72) / .3, 2) - Math.pow((y - .115) / .045, 2)); return melange(c, rose, k); }, { part: 'tete', base: 1.51, m: PEAU });
      F.t[F.t.length - 1].T.forEach(function (t) { for (var k = 0; k < 3; k++) { var p = t[k]; if (p[2] < -.04 && !p.vu) { p.vu = 1; p[2] -= relief(p[0], p[1] - 1.51); } } });
      [-1, 1].forEach(function (s) { // oreilles
        F.boule(s * .176, 1.51 + .17, .018, .02, .04, .028, N(8, 6), c, { part: 'tete', m: PEAU }); if (fin()) F.boule(s * .189, 1.51 + .172, .012, .010, .024, .015, 6, fonce(c, .74), { part: 'tete', m: PEAU });
      });
    },
    nez: function (F, peau, g) {
      g = g || 1; var h = 1.51, a = visage(0, .185, -.004), t = visage(0, .118, .030 * g), T = []; F.tuyau([[0, h + .195, a[2] + .012, .006], [0, h + .165, a[2] - .004, .0125 * g], [0, h + .138, t[2] + .012, .0165 * g], [0, h + .120, t[2] + .013, .0185 * g, .9], [0, h + .106, t[2] + .020, .012 * g], [0, h + .101, t[2] + .024, .002]], N(8, 5), melange(peau, [.8, .25, .18], .07), { part: 'tete', m: PEAU, pli: 80, haut: [1, 0, 0] });
    },
    // un œil : pastilles posées sur le visage
    pastille: function (F, x, y, a, b, g, col, o, forme) {
      var n = o.n || N(16, 10), T = [], i, c = visage(x, y, g), P = []; for (i = 0; i <= n; i++) { var t = i / n * PI * 2, u = cos(t), v = sin(t), e = forme ? forme(u, v) : 1; P.push(visage(x + u * a * e, y + v * b * e, g)); } col = coul(col); for (i = 0; i < n; i++) T.push([c, P[i + 1], P[i], col, col, col]); F.morceau(T, o);
    },
    yeux: function (F, o) {
      var y = .19, e = (o.taille || 1) * .84;
      [-1, 1].forEach(function (s) {
        var k = s < 0 ? 'G' : 'D', x = s * .079, A = .047 * e, B = .038 * e, am = function (u, v) { return v > 0 ? 1 : .93; };
        SC.pastille(F, x, y, A * 1.1, B * 1.16, .0012, fonce(o.peau, .62), { part: 'tete', m: PEAU, ombre: false }, am);
        SC.pastille(F, x, y, A, B, .0026, [.92, .93, .95], { part: 'tete', m: PEAU, ombre: false, lueur: [.05, .05, .055] }, am);
        var ir = 'iris' + k, ix = x - s * .006; SC.pastille(F, ix, y - .001, .032 * e, .035 * e, .0040, fonce(o.iris, .5), { part: 'tete', os: ir, ombre: false, m: PEAU }); SC.pastille(F, ix, y - .005, .027 * e, .029 * e, .0050, fonce(o.iris, 1.15), { part: 'tete', os: ir, ombre: false, lueur: fonce(o.iris, .16), m: PEAU }); SC.pastille(F, ix, y - .001, .0145 * e, .0175 * e, .0060, [.01, .01, .014], { part: 'tete', os: ir, ombre: false, m: METAL });
        SC.pastille(F, ix - .008, y + .012, .0075 * e, .0085 * e, .0072, [1, 1, 1], { part: 'tete', os: ir, ombre: false, lueur: [.6, .6, .6], n: 8 }); if (fin()) SC.pastille(F, ix + .009, y - .012, .0038, .0044, .0072, [1, 1, 1], { part: 'tete', os: ir, ombre: false, lueur: [.4, .4, .4], n: 6 });
        // paupière : fermée elle couvre l'œil, ouverte elle se range en haut
        SC.pastille(F, x, y + .001, A * 1.1, B * 1.13, .0088, fonce(o.peau, .93), { part: 'tete', m: PEAU, os: 'paup' + k, ombre: false }, am);
        // trait de cils
        var T = [], i, n = N(9, 6), cil = coul(o.cil || 0x1a1014); for (i = 0; i < n; i++) { var P = [i, i + 1].map(function (q) { var t = mix(PI * .97, .03 * PI, q / n), ep = .0045 + (o.cils ? .0062 : .0036) * sin(q / n * PI) + (o.cils ? .004 * (s > 0 ? 1 - q / n * 0 : 1) * (s > 0 ? doux(.55, 1, q / n) : doux(.45, 0, q / n)) : 0); return [visage(x + cos(t) * A * 1.05, y + sin(t) * B * 1.04, .0098), visage(x + cos(t) * (A * 1.05 + ep), y + sin(t) * (B * 1.04 + ep * 1.5), .0098)]; }); T.push([P[0][0], P[0][1], P[1][1], cil, cil, cil], [P[0][0], P[1][1], P[1][0], cil, cil, cil]); } F.morceau(T.map(function (t) { return s ? t : t; }), { part: 'tete', ombre: false, deux: 1 });
        // sourcil : une vraie forme, épaisse au milieu
        var S = [], m = N(6, 4); for (i = 0; i <= m; i++) { var q = i / m, xx = s * mix(.034, .127, q), yy = .262 + .017 * sin(q * PI * .8) - .012 * q * q, p = visage(xx, yy, .009); S.push([p[0], p[1], p[2], (.0098 - .0068 * q * q) * (o.sourcil || 1), .62]); } F.tuyau(S, 5, o.poil, { part: 'tete', os: 'sourcil' + k, m: POIL, pli: 75, haut: [0, 1, 0], ombre: false });
      });
    },
    bouche: function (F, peau) {
      var T = [], i, n = N(10, 6), f = coul(0x7a2a30), d = [.20, .03, .04]; function L(q, h) { var x = mix(-.046, .046, q), y = .072 + .014 * Math.pow(abs(q * 2 - 1), 1.7); return visage(x, y + h * (1 - Math.pow(abs(q * 2 - 1), 3)), .003); }
      for (i = 0; i < n; i++) { var a = L(i / n, .0035), b = L((i + 1) / n, .0035), c = L((i + 1) / n, -.0055), e = L(i / n, -.0055); T.push([a, b, c, d, d, d], [a, c, e, d, d, d]); } F.morceau(T, { part: 'tete', os: 'bouche', ombre: false });
      SC.pastille(F, 0, .058, .024, .006, .003, melange(peau, f, .42), { part: 'tete', os: 'bouche', m: PEAU, ombre: false, n: 8 });
      [-1, 1].forEach(function (s) { SC.pastille(F, s * .05, .087, .005, .005, .0024, fonce(peau, .7), { part: 'tete', m: PEAU, ombre: false, n: 6 }); });
    },
    // les cheveux : une coque au-dessus d'une ligne (haut du front, tempes, nuque), et des mèches
    coque: function (F, c, ligne, ep) {
      var n = N(26, 16), m = N(7, 5), G = [], i, j, hauts; for (i = 0; i <= m + 1; i++) { var L = []; for (j = 0; j <= n; j++) { var a = j / n * PI * 2, y0 = ligne(abs(tourAng(a)), tourAng(a)), y = i > m ? y0 + .004 : mix(.43, y0, Math.pow(i / m, .85)), p = profil(P_TETE, y), q = bord(p, a, i > m ? -.004 : ep * (i === m ? .75 : 1) + (fin() ? .0035 * sin(a * 9) * (i > 1 ? 1 : 0) : 0)); L.push([q[0], 1.51 + y + (i <= m ? ep * .9 * doux(.2, .43, y) : 0), q[1]]); } G.push(L); }
      F.grille(G, function (i, j) { return fin() ? fonce(c, .86 + .30 * ((j * 7) % 3) / 2) : c; }, { part: 'tete', m: POIL, inv: false });
    },
    meche: function (F, c, pts, r, o) { // pts : chemin ; r : épaisseur au milieu
      o = o || {}; var P = pts.map(function (p, i) { var t = i / (pts.length - 1); return [p[0], p[1], p[2], r * (t < .35 ? mix(.55, 1, t / .35) : mix(1, .04, Math.pow((t - .35) / .65, 1.3))), o.plat || .55]; }); F.tuyau(P, N(6, 4), c, { part: 'tete', m: o.m == null ? POIL : o.m, pli: 75, os: o.os, haut: o.haut || [0, 0, 1] });
    }
  };
  window.MCHeros = { REG: REG, OS: OS, IX: IX, _: { SC: SC, Forme: Forme, carte: carte, profil: profil, P_TORSE: P_TORSE, P_BRAS: P_BRAS, P_JAMBE: P_JAMBE, P_TETE: P_TETE, bord: bord, visage: visage, coul: coul, fonce: fonce, melange: melange, N: N, qm: qm, qc: qc, qe: qe, qv: qv, qs: qs, qb: qb, vx: vx, vn: vn, va: va, vd: vd, vm: vm, borne: borne, mix: mix, doux: doux, vers: vers, tourAng: tourAng, fin: fin, TISSU: TISSU, PEAU: PEAU, CUIR: CUIR, METAL: METAL, POIL: POIL, NB: NB, TX: TX, reel: reel, poids: poids, plan: plan, TT: TT, LB: LB, LA: LA, LC: LC, LT: LT, tel: tel, kit: function (k) { if (k) K = k; return K; } } };
})();
