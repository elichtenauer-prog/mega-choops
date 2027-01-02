/* MEGA CHOOPS - LES ÉPOQUES DU PASSÉ : LE SOCLE (31 décembre 2026)
   Ce que les mondes des Chevaliers, des Romains et des Dinosaures ont en commun :
   1. le relief (une formule), les forêts et les petits lieux semés partout,
   2. les personnages d'armée (dessinés tous ensemble : 150 soldats coûtent 4 dessins) et les créatures,
   3. les montures (cheval, dragon, aigle, montgolfière, char, galère, voiture à remonter le temps),
   4. les cinématiques (avec l'outil commun cine.js),
   5. le moteur de missions (une mission = une liste d'étapes, voir les fichiers epoque-*.js).
   Règle à 2 joueurs : l'état gardé (s) ne fait que grandir : s.k = numéro de l'étape, s.n = compteurs, s.g = drapeaux.
   Se branche avec outils/brancher-epoques.py, après mondes.js. */
(function () {
  'use strict';
  var OC = window.MCOcean, MM = window.MCMondes; if (!OC || !MM) return;
  var U = OC.outils, h2 = U.h2, bruit = U.bruit, fbm = U.fbm, lisse = U.lisse, dSeg = U.dSeg;
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, bas = Math.floor, rond = Math.round, abs = Math.abs, min = Math.min, max = Math.max, atan2 = Math.atan2, alea = Math.random;
  var TEL = typeof document !== 'undefined' && document.documentElement.classList.contains('touch');
  var E = window.MCEpoques = { version: 1, mondes: {} };
  function angle(a) { return atan2(sin(a), cos(a)); }

  /* =====================================================================================
     1. LE RELIEF. c = { R (rayon de la terre), eau, amp, lieux: [{id,nom,x,z,plat,h,sol}], lacs: [{x,z,r}], routes: [[[x,z],...]],
        monts: [{x,z,r,h,cratere}], rivieres: [{l, pts}], biome(x, z) -> 'pre' | 'foret' | ... }
     ===================================================================================== */
  E.BIOMES = {
    pre: { arbres: [['chene', .05], ['bouleau', .02]], herbe: .3, fleurs: .05 },
    foret: { arbres: [['chene', .5], ['bouleau', .15], ['geant', .03]], herbe: .3, fleurs: .02 },
    noire: { arbres: [['mort', .3], ['sapin', .2]], dessus: 'MOSS', herbe: .08, fleurs: 0 },
    neige: { arbres: [['sapin', .3]], dessus: 'SNOW', herbe: 0, fleurs: 0 },
    jungle: { arbres: [['jungle', .5], ['palmier', .12], ['geant', .05]], herbe: .45, fleurs: .05 },
    sec: { arbres: [['olivier', .1], ['cypres', .09]], herbe: .2, fleurs: .02 },
    vigne: { arbres: [['cypres', .1]], herbe: .1, fleurs: 0 },
    cendre: { arbres: [['mort', .12]], dessus: 'GRAVEL', dessous: 'STONE', herbe: 0, fleurs: 0 },
    sable: { arbres: [['palmier', .05]], dessus: 'SAND', dessous: 'SAND', herbe: .02, fleurs: 0 },
    fougere: { arbres: [['jungle', .3], ['palmier', .22], ['fougere', .3]], herbe: .6, fleurs: .02 }
  };
  // une piste d'élan toute plate, large de 16 : elle part de (x0, z0) et file 125 blocs vers le nord
  E.piste = function (x, z, h, x0, z0, y) { var d = max(abs(x - x0) - 8, z - z0, z0 - 125 - z); return d >= 14 ? h : d <= 0 ? y : y + (h - y) * lisse(d / 14); };
  E.relief = function (c) {
    var CASES = new Map(), P = 64, EAU = c.eau || 23, R0 = c.R, R = {};
    var segs = []; (c.routes || []).forEach(function (L) { for (var i = 0; i < L.length - 1; i++) segs.push([L[i][0], L[i][1], L[i + 1][0], L[i + 1][1]]); });
    var rivs = []; (c.rivieres || []).forEach(function (r) { for (var i = 0; i < r.pts.length - 1; i++) rivs.push([r.pts[i][0], r.pts[i][1], r.pts[i + 1][0], r.pts[i + 1][1], r.l || 7]); });
    function cas(x, z) {
      var k = (x >> 6) * 4096 + (z >> 6), q = CASES.get(k); if (q) return q; var X = (x >> 6) * P + 32, Z = (z >> 6) * P + 32, m = 46;
      q = { L: (c.lieux || []).filter(function (l) { return hyp(l.x - X, l.z - Z) < l.plat + 16 + m; }), K: (c.lacs || []).filter(function (l) { return hyp(l.x - X, l.z - Z) < l.r * 1.2 + 22 + m; }), M: (c.monts || []).filter(function (l) { return hyp(l.x - X, l.z - Z) < l.r + m; }), S: segs.filter(function (s) { return dSeg(X, Z, s[0], s[1], s[2], s[3]) < 14 + m; }), V: rivs.filter(function (s) { return dSeg(X, Z, s[0], s[1], s[2], s[3]) < s[4] + 20 + m; }) };
      CASES.set(k, q); return q;
    }
    // hauteur naturelle, sans route ni lieu
    function brut(x, z, q) {
      var a = atan2(z, x), cote = R0 * (.93 + .07 * bruit(cos(a) * 2.2 + 7, sin(a) * 2.2 + 3)), e = cote - hyp(x, z), i, l, d, h = 24 + max(0, (fbm(x * .0085 + 3, z * .0085) + .22) * (c.amp || 9)) + max(0, bruit(x * .03, z * .03) - .2) * 2, eau = 0;
      for (i = 0; i < q.M.length; i++) { l = q.M[i]; d = hyp(x - l.x, z - l.z) / l.r; if (d < 1) { var k = lisse(1 - d); h += l.h * k * (.82 + .3 * fbm(x * .028 + 9, z * .028) * (l.cratere ? .5 : 1)); if (l.cratere && d < l.cratere) h -= (l.cratere - d) / l.cratere * l.h * .55; } }
      if (e < 34) h = 24 + (h - 24) * lisse(e / 34); if (e < 5) { h = min(h, 24 - (5 - e) * .4); if (h < EAU) { h = max(EAU - 12, h); } eau = EAU; }
      for (i = 0; i < q.V.length; i++) { l = q.V[i]; d = dSeg(x, z, l[0], l[1], l[2], l[3]) + 2.5 * bruit(x * .04, z * .04) - l[4]; if (d < 16) { h = d < 0 ? min(h, EAU - 1 - min(4, -d * .6)) : 24 + (h - 24) * lisse(d / 16); eau = EAU; } }
      for (i = 0; i < q.K.length; i++) { l = q.K[i]; d = hyp(x - l.x, z - l.z) - l.r * (1 + .12 * bruit(x * .025 + l.x, z * .025)); if (d < 20) { h = d < 0 ? min(h, EAU - 1 - min(8, -d * .35)) : 24 + (h - 24) * lisse(d / 20); eau = EAU; } }
      brut.eau = eau; brut.e = e; return h;
    }
    function calc(x, z, T, v) {
      var q = cas(x, z), h = brut(x, z, q), eau = brut.eau, e = brut.e, i, l, d, route = 1e9, pr = null, lieu = null;
      for (i = 0; i < q.S.length; i++) { l = q.S[i]; d = dSeg(x, z, l[0], l[1], l[2], l[3]); if (d < route) { route = d; pr = l; } }
      var lr = c.largeur || 3.2;
      if (route < lr + 9) {   // la route : plate en travers, elle suit le relief en long ; sur l'eau elle devient un pont de bois
        var dx = pr[2] - pr[0], dz = pr[3] - pr[1], t = max(0, min(1, ((x - pr[0]) * dx + (z - pr[1]) * dz) / (dx * dx + dz * dz || 1))), px = pr[0] + dx * t, pz = pr[1] + dz * t, hr = max(EAU + 1, brut(px, pz, cas(bas(px), bas(pz)))), kk = lisse((route - lr) / 9);
        if (route < lr) h = hr; else if (h > EAU) h = hr + (h - hr) * kk;
      }
      if (c.haut) h = c.haut(x, z, h);
      for (i = 0; i < q.L.length; i++) { l = q.L[i]; d = hyp(x - l.x, z - l.z); if (d < l.plat + 14) { if (d < l.plat) { h = l.h; lieu = l; } else h = l.h + (h - l.h) * lisse((d - l.plat) / 14); } }
      h = max(4, rond(h)); R.route = route; R.lieu = lieu; R.e = e; if (!T) return h;
      var b = c.biome(x, z), B = E.BIOMES[b] || E.BIOMES.pre, a = h2(x, z), haut = c.neige || 74;
      T.h = h; T.eau = eau; T.dessous = v[B.dessous || 'DIRT']; T.roche = v.STONE; T.bloc = v[B.dessus || 'GRASS'];
      if (h <= EAU) { T.bloc = T.dessous = v.SAND; return h; }
      if (route < lr) { var pont = eau && brut(x, z, q) < EAU; T.bloc = pont ? v.PLANKS : c.pave ? (a < .5 ? v.STONE : v.CONCRETE) : a < .2 ? v.DIRT : v.GRAVEL; if (pont) T.dessous = v.WOOD; if (pont && route > lr - 1 && (x + z) % 3 === 0) T.plante = v.WOOD; return h; }
      if (lieu) { if (lieu.sol) T.bloc = v[lieu.sol]; else if (B.dessus === 'SNOW') T.bloc = v.SNOW; if (T.bloc === v.GRASS && a > .8) T.plante = a > .96 ? v.FLOWER_Y : v.TUFT; return h; }
      if ((e < 13 || eau) && h <= 25 && b !== 'noire') { T.bloc = T.dessous = v.SAND; return h; }
      if (h > 44 && T.bloc !== v.SNOW) { var p = abs(h - calcH(x + 1, z)) + abs(h - calcH(x, z + 1)); if (p > 1 || h > 58) { T.bloc = a < .2 ? v.MOSS : v.STONE; T.dessous = v.STONE; } }
      if (h > haut - 4 * a) T.bloc = v.SNOW;
      if (c.sol) c.sol(x, z, T, v, h, a);
      if (T.bloc === v.GRASS || T.bloc === v.MOSS) { if (a < B.fleurs) T.plante = a < B.fleurs * .4 ? v.FLOWER_R : a < B.fleurs * .7 ? v.FLOWER_Y : v.FLOWER_B; else if (a < B.fleurs + B.herbe) T.plante = v.TUFT; }
      return h;
    }
    function calcH(x, z) { return brut(x, z, cas(x, z)); }
    R.terrain = function (x, z, T, v) { calc(x, z, T, v); }; R.h = function (x, z) { return calc(bas(x), bas(z), null); }; R.c = c;
    R.lieu = null; R.de = function (id) { for (var i = 0; i < c.lieux.length; i++) if (c.lieux[i].id === id) return c.lieux[i]; console.warn('lieu inconnu', id); return null; };
    R.libre = function (x, z, m) { var q = cas(bas(x), bas(z)), i, l; if (hyp(x, z) > R0 * .84) return false; for (i = 0; i < q.L.length; i++) { l = q.L[i]; if (hyp(x - l.x, z - l.z) < l.plat + m) return false; } for (i = 0; i < q.K.length; i++) { l = q.K[i]; if (hyp(x - l.x, z - l.z) < l.r * 1.15 + m) return false; } for (i = 0; i < q.S.length; i++) { l = q.S[i]; if (dSeg(x, z, l[0], l[1], l[2], l[3]) < 4 + m) return false; } for (i = 0; i < q.V.length; i++) { l = q.V[i]; if (dSeg(x, z, l[0], l[1], l[2], l[3]) < l[4] + 3 + m) return false; } return true; };
    return R;
  };

  // ---------- les arbres (ceux des Terres Vivantes, plus ceux des époques) ----------
  function arbre(g, X, Y, Z, r, p, v) {
    var y, a, b, h;
    if (g === 'mort') { h = 5 + bas(r * 5); for (y = 0; y < h; y++) p(X, Y + y, Z, v.BARK); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q, i) { var n = 1 + bas(h2(X + i, Z) * 3), k = h - 1 - i % 3; for (y = 1; y <= n; y++) p(X + q[0] * y, Y + k + (y > 1 ? 1 : 0), Z + q[1] * y, v.BARK); }); return; }
    if (g === 'palmier') { h = 6 + bas(r * 5); var in1 = r < .5 ? 1 : -1; for (y = 0; y < h; y++) p(X + (y > h * .6 ? in1 : 0), Y + y, Z, v.WOOD); [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].forEach(function (q) { for (a = 1; a < 4; a++) p(X + in1 + q[0] * a, Y + h - (a > 2 ? 1 : 0), Z + q[1] * a, v.JLEAVES, 1); }); p(X + in1, Y + h, Z, v.JLEAVES); return; }
    if (g === 'cypres') { h = 7 + bas(r * 4); for (y = 0; y < h; y++) { p(X, Y + y, Z, y < 2 ? v.WOOD : v.JLEAVES); if (y > 1 && y < h - 1) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q) { p(X + q[0], Y + y, Z + q[1], v.JLEAVES, 1); }); } return; }
    if (g === 'olivier') { h = 3; for (y = 0; y < h; y++) p(X + (y > 1 ? 1 : 0), Y + y, Z, v.BARK); for (a = -2; a <= 3; a++) for (b = -2; b <= 2; b++) for (y = 0; y < 3; y++) if (hyp(a - .5, b, (y - 1) * 1.6) < 2.5) p(X + a, Y + h + y, Z + b, v.LEAVES, 1); return; }
    if (g === 'fougere') { h = 1 + bas(r * 3); for (y = 0; y < h; y++) p(X, Y + y, Z, v.BARK); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q) { p(X + q[0], Y + h, Z + q[1], v.JLEAVES, 1); p(X + q[0] * 2, Y + h, Z + q[1] * 2, v.JLEAVES, 1); }); p(X, Y + h, Z, v.JLEAVES); return; }
    window.MCTerres.arbre(g, X, Y, Z, r, p, v);
  }
  // des carrés de 64 x 64 plantés quand on approche (jamais à cheval sur deux carrés : ils peuvent être retirés)
  E.forets = function (R) {
    var Z = [], c = R.c, n = Math.ceil(c.R / 64) + 1;
    for (var i = -n; i < n; i++) for (var j = -n; j < n; j++) (function (x0, z0) {
      if (hyp(x0 + 32, z0 + 32) > c.R * .95) return;
      Z.push({ id: 'b' + x0 + ',' + z0, x: x0 + 32, z: z0 + 32, r: 31, f: function (C, v) {
        function p(X, Y, Z, id, mou) { if (X < x0 || Z < z0 || X > x0 + 63 || Z > z0 + 63) return; if (mou) { var g = C.get(X, Y, Z); if (g && g < 100) return; } C.set(X, Y, Z, id); }
        for (var a = 0; a < 9; a++) for (var b = 0; b < 9; b++) {
          var r = h2(x0 + a * 13 + 5, z0 + b * 17 - 3), x = x0 + 3 + a * 7 + bas(h2(x0 + a, z0 + b + 99) * 4), z = z0 + 3 + b * 7 + bas(h2(x0 + a + 99, z0 + b) * 4), B = E.BIOMES[c.biome(x, z)] || E.BIOMES.pre, k, g = null, s = 0, L = B.arbres;
          for (k = 0; k < L.length; k++) { s += L[k][1]; if (r < s) { g = L[k][0]; break; } } if (!g || !R.libre(x, z, 4)) continue;
          var h = R.h(x, z); if (h > 62 || h < 24) continue; if (g === 'geant' && (a < 1 || b < 1 || a > 7 || b > 7)) g = 'chene'; arbre(g, x, h, z, h2(x, z), p, v);
        }
      } });
    })(i * 64, j * 64);
    return Z;
  };

  /* ---------- les constructions : B = les mêmes outils que les bâtisseurs des Terres Vivantes ---------- */
  E.B = function (C) {
    var vus = new Set(), cle = function (x, y, z) { return ((x + 4096) * 8192 + z + 4096) * 256 + y; };
    var B = { v: C.v, C: C, h2: h2, bruit: bruit, hasard: U.hasard, sol: C.fond,
      set: function (x, y, z, id) { x = bas(x); y = bas(y); z = bas(z); if (y < 1 || y > 250) return; vus.add(cle(x, y, z)); C.set(x, y, z, id); if (id && !vus.has(cle(x, y + 1, z))) { var q = C.get(x, y + 1, z); if (q > 99 && q < 110) C.set(x, y + 1, z, 0); } },
      get: function (x, y, z) { return vus.has(cle(bas(x), bas(y), bas(z))) ? C.get(x, y, z) : -1; },
      boite: function (x0, y0, z0, x1, y1, z1, id) { for (var y = min(y0, y1); y <= max(y0, y1); y++) for (var z = min(z0, z1); z <= max(z0, z1); z++) for (var x = min(x0, x1); x <= max(x0, x1); x++) B.set(x, y, z, typeof id === 'function' ? id(x, y, z) : id); } };
    return B;
  };
  // une zone : f(B, l, v, BA). marge = combien la construction dépasse du terrain plat
  E.zone = function (l, f, marge) { return { id: l.id, x: l.x, z: l.z, r: l.plat + (marge || 6), f: function (C, v) { f(E.B(C), l, v, window.MCTerres.batir); } }; };
  // un village : une place, un puits, des maisons autour, des lampes, des champs. o = { n, style: [...], genres, champs }
  E.village = function (B, l, o) {
    var BA = window.MCTerres.batir, v = B.v, r = U.hasard(l.x * 7 + l.z * 3 + 5), i, n = o.n || 8, R1 = l.plat * .66;
    BA.pave(B, l.x, l.z, 8, l.h, function (a, b) { return h2(a + l.x, b) < .6 ? v[o.pave || 'GRAVEL'] : v.STONE; }); if (o.centre) o.centre(B, l, v, BA); else BA.puits(B, l.x, l.z, l.h);
    for (i = 0; i < n; i++) { var a = (i + .5) / n * TAU, ax = cos(a), az = sin(a), x = rond(l.x + ax * R1), z = rond(l.z + az * R1), face = abs(ax) > abs(az) ? (ax > 0 ? 'O' : 'E') : (az > 0 ? 'N' : 'S'), G = (o.genres || [])[i] || 'maison', w = G === 'auberge' ? 15 : G === 'grange' ? 11 : 9 + 2 * bas(r() * 2), d = G === 'auberge' ? 11 : 8 + bas(r() * 2);
      BA.maison(B, { x: x, z: z, y: l.h, face: face, w: w, d: d, et: G === 'auberge' ? 2 : G === 'maison' && r() < .4 ? 2 : 1, style: o.style[i % o.style.length], genre: G }); }
    for (i = 0; i < 6; i++) { a = i / 6 * TAU + .3; BA.lampe(B, rond(l.x + cos(a) * 10), rond(l.z + sin(a) * 10), l.h); }
    for (i = 0; i < (o.champs || 0); i++) { a = (i + 1) / n * TAU; x = rond(l.x + cos(a) * (l.plat - 7)); z = rond(l.z + sin(a) * (l.plat - 7)); BA.champ(B, x - 6, z - 5, x + 6, z + 5, l.h, i % 3); }
  };
  // les petits lieux semés partout (toujours les mêmes) : cabane, cercle de pierres, campement, tour de guet, champ, petit autel, arbre géant
  E.semer = function (R, n, graine, types) {
    var r = U.hasard(graine), Z = [], L = [], i, k = 0; R.petits = L;
    for (i = 0; i < n * 30 && L.length < n; i++) { var a = r() * TAU, d = Math.sqrt(r()) * R.c.R * .8, x = rond(cos(a) * d), z = rond(sin(a) * d), h = R.h(x, z); if (!R.libre(x, z, 22) || h > 50 || h < 25) continue; if (L.some(function (l) { return hyp(l.x - x, l.z - z) < 90; })) continue; if (abs(R.h(x + 9, z) - h) + abs(R.h(x - 9, z) - h) + abs(R.h(x, z + 9) - h) + abs(R.h(x, z - 9) - h) > 9) continue; L.push({ id: 'p' + L.length, x: x, z: z, plat: 10, h: h, type: types[k++ % types.length] }); }
    L.forEach(function (l) { R.c.lieux.push(l); Z.push(E.zone(l, petit, 3)); }); return Z;
  };
  function petit(B, l, v, BA) {
    var x = l.x, z = l.z, y = l.h, i, a, h, t = l.type, r = B.hasard(x * 5 + z);
    if (t === 'cabane') { BA.maison(B, { x: x, z: z, y: y, w: 7, d: 7, face: 'SNEO'[bas(r() * 4)], style: 'cabane', genre: 'cabane' }); B.set(x + 6, y, z + 5, v.WOOD); B.set(x + 7, y, z + 5, v.WOOD); B.set(x + 6, y + 1, z + 5, v.WOOD); }
    else if (t === 'pierres') { for (i = 0; i < 9; i++) { a = i / 9 * TAU; h = 3 + bas(r() * 3); B.boite(rond(x + cos(a) * 7), y, rond(z + sin(a) * 7), rond(x + cos(a) * 7), y + h, rond(z + sin(a) * 7), v.STONE); } B.boite(x - 1, y, z - 1, x + 1, y, z + 1, v.MOSS); B.set(x, y + 1, z, v.LAMP); }
    else if (t === 'camp') { [[-5, -3], [4, -4], [0, 5]].forEach(function (q, n) { for (a = -2; a <= 2; a++) for (i = 0; i < 4; i++) { h = 2 - abs(a); B.set(x + q[0] + a, y + h, z + q[1] + i - 2, n === 1 ? v.CARPET : v.CONCRETE); } }); B.set(x, y, z, v.MAGMA); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q) { B.set(x + q[0], y - 1, z + q[1], v.STONE); }); B.boite(x + 3, y, z + 2, x + 5, y, z + 2, v.WOOD); }
    else if (t === 'guet') { [[-2, -2], [2, -2], [-2, 2], [2, 2]].forEach(function (q) { B.boite(x + q[0], y, z + q[1], x + q[0], y + 8, z + q[1], v.WOOD); }); B.boite(x - 3, y + 8, z - 3, x + 3, y + 8, z + 3, v.PLANKS); for (a = -3; a <= 3; a++) [[a, -3], [a, 3], [-3, a], [3, a]].forEach(function (q) { if ((q[0] + q[1]) & 1) B.set(x + q[0], y + 9, z + q[1], v.WOOD); }); for (i = 0; i < 9; i++) { B.boite(x + 4, y, z - 4 + i, x + 5, y + i, z - 4 + i, v.PLANKS); } B.set(x + 3, y + 9, z + 3, 0); B.set(x + 3, y + 9, z + 4, 0); B.set(x, y + 9, z, v.GOLDLAMP); }
    else if (t === 'champ') { BA.champ(B, x - 8, z - 6, x + 8, z + 6, y, bas(r() * 3)); B.boite(x, y, z, x, y + 2, z, v.WOOD); B.boite(x - 1, y + 1, z, x + 1, y + 1, z, v.WOOD); B.set(x, y + 2, z, v.GOLD); }
    else if (t === 'autel') { for (a = -4; a <= 4; a++) for (i = -4; i <= 4; i++) { h = 3 - max(abs(a), abs(i)) + 1; for (var q = 0; q < h; q++) B.set(x + a, y + q, z + i, q === h - 1 ? v.MARBLE : v.STONE); } B.set(x, y + 4, z, v.GOLDLAMP); [[-4, -4], [4, -4], [-4, 4], [4, 4]].forEach(function (q) { B.boite(x + q[0], y, z + q[1], x + q[0], y + 4, z + q[1], v.MARBLE); }); }
    else if (t === 'geant') arbre('geant', x, y, z, .9, function (X, Y, Z, id) { B.set(X, Y, Z, id); }, v);
    else if (t === 'nid') { for (a = -4; a <= 4; a++) for (i = -4; i <= 4; i++) { h = hyp(a, i); if (h > 2.4 && h < 4.6) { B.set(x + a, y, z + i, v.BARK); if (h > 3.2) B.set(x + a, y + 1, z + i, v.WOOD); } else if (h <= 2.4) B.set(x + a, y - 1, z + i, v.GOLD); } [[0, 0], [1, 1], [-1, 1]].forEach(function (q) { B.set(x + q[0], y, z + q[1], v.MARBLE); }); }
    else if (t === 'os') { for (i = 0; i < 6; i++) { [-3, 3].forEach(function (s) { B.boite(x + s, y, z - 6 + i * 2, x + s, y + 3, z - 6 + i * 2, v.MARBLE); B.set(x + s * .67, y + 4, z - 6 + i * 2, v.MARBLE); }); } B.boite(x, y + 4, z - 7, x, y + 4, z + 6, v.MARBLE); B.boite(x - 1, y, z + 7, x + 1, y + 2, z + 9, v.MARBLE); }
  }

  /* =====================================================================================
     2. LES FORMES : [type, a, b, c, x, y, z, couleur, rx, ry, rz], type b boîte, c cylindre (haut, bas, hauteur), s boule (rx, ry, rz), o cône
     ===================================================================================== */
  E.forme = function (K, L) {
    var P = [], N = [], C = [], X = [], n = 0, M = new K.Mat4(), v = new K.V3(), co = new K.Couleur(), e = new K.Group();
    L.forEach(function (q) {
      var t = q[0], g = t === 'b' ? new K.Box(q[1], q[2], q[3]) : t === 'c' ? new K.Cyl(q[1], q[2], q[3], q[11] || 10) : t === 'o' ? new K.Cone(q[1], q[3], q[11] || 8) : new K.Sphere(1, 12, 8), p = g.attributes.position, m = g.attributes.normal, i, sx = t === 's' ? q[1] : 1, sy = t === 's' ? q[2] : 1, sz = t === 's' ? q[3] : 1;
      e.position.set(q[4], q[5], q[6]); e.rotation.set(q[8] || 0, q[9] || 0, q[10] || 0, 'XYZ'); e.scale.set(1, 1, 1); e.updateMatrix(); M.copy(e.matrix); co.set(q[7]);
      for (i = 0; i < p.count; i++) { v.set(p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz).applyMatrix4(M); P.push(v.x, v.y, v.z); v.set(m.getX(i) / sx, m.getY(i) / sy, m.getZ(i) / sz).transformDirection(M); N.push(v.x, v.y, v.z); C.push(co.r, co.g, co.b); }
      var ix = g.index; if (ix) for (i = 0; i < ix.count; i++) X.push(n + ix.getX(i)); else for (i = 0; i < p.count; i++) X.push(n + i); n += p.count; g.dispose();
    });
    var G = new K.Geo(); G.setAttribute('position', new K.Attr(P, 3)); G.setAttribute('normal', new K.Attr(N, 3)); G.setAttribute('color', new K.Attr(C, 3)); G.setIndex(X); G.computeBoundingSphere(); return G;
  };
  var mat = null; E.matiere = function (K) { return mat || (mat = new K.Lambert({ vertexColors: true })); };
  E.maille = function (K, L) { var m = new K.Mesh(E.forme(K, L), E.matiere(K)); m.castShadow = true; m.receiveShadow = true; return m; };

  // ---------- un humain d'armée. o : peau, tunique, bas, armure ('mailles'|'plaques'|'segments'|'cuir'), casque, arme, bouclier, cape, os ----------
  var ACIER = 0xaeb6c2, SOMBRE = 0x2b2e38;
  function humain(o) {
    var P = o.os ? 0xe8e2cc : o.peau || 0xe9b98d, T = o.tunique || 0x8a3a2a, M = o.metal || ACIER, corps = [], jambe = [], bD = [], bG = [], B = o.bas || 0x4a3a2c;
    if (o.os) { corps.push(['c', .035, .035, .5, 0, 1.18, 0, P]); for (var i = 0; i < 4; i++) corps.push(['s', .17 - i * .015, .025, .11, 0, 1.4 - i * .09, 0, P]); corps.push(['s', .13, .06, .09, 0, .92, 0, P], ['b', .44, .05, .06, 0, 1.45, 0, P]); }
    else {
      corps.push(['s', .175, .13, .135, 0, .92, 0, T], ['s', .215, .32, .15, 0, 1.2, 0, o.armure === 'plaques' ? M : T], ['c', .17, .25, .34, 0, .8, 0, T], ['s', .27, .09, .12, 0, 1.43, 0, o.armure === 'plaques' ? M : T], ['c', .06, .07, .12, 0, 1.52, 0, P]);
      if (o.armure === 'segments') { for (i = 0; i < 4; i++) corps.push(['c', .225 - i * .008, .225 - i * .008, .07, 0, 1.37 - i * .095, 0, M]); corps.push(['s', .13, .07, .15, -.24, 1.46, 0, M], ['s', .13, .07, .15, .24, 1.46, 0, M]); for (i = -2; i < 3; i++) corps.push(['b', .07, .26, .03, i * .085, .82, -.2, 0x6b3a20], ['b', .07, .26, .03, i * .085, .82, .2, 0x6b3a20]); }
      if (o.armure === 'mailles') corps.push(['s', .235, .25, .165, 0, 1.24, 0, 0x7d8592], ['b', .2, .5, .03, 0, 1.12, -.165, T]);
      if (o.armure === 'plaques') corps.push(['b', .3, .34, .02, 0, 1.24, -.15, o.blason || T], ['s', .12, .09, .13, -.27, 1.46, 0, M], ['s', .12, .09, .13, .27, 1.46, 0, M]);
      if (o.armure === 'cuir') corps.push(['s', .23, .24, .165, 0, 1.24, 0, 0x7a4a26], ['b', .06, .6, .02, .02, 1.2, -.165, 0x3a2414, 0, 0, .6]);
      if (o.fourrure) corps.push(['s', .3, .12, .19, 0, 1.46, .02, 0x8a7458]);
      corps.push(['c', .205, .205, .06, 0, .98, 0, 0x3a2414], ['b', .07, .07, .03, 0, .98, -.2, 0xd9a521]);
    }
    if (!o.vide) { corps.push(['s', .125, .155, .14, 0, 1.68, 0, P], ['b', .035, .05, .04, 0, 1.655, -.14, P], ['s', .022, .022, .015, -.05, 1.7, -.127, o.os ? 0x201a16 : 0x2a2230], ['s', .022, .022, .015, .05, 1.7, -.127, o.os ? 0x201a16 : 0x2a2230]); if (!o.os) corps.push(['s', .133, .1, .145, 0, 1.76, .02, o.cheveux || 0x4a2f1c]); if (o.barbe) corps.push(['s', .1, .11, .07, 0, 1.58, -.09, o.barbe]); }
    var c = o.casque;
    if (c === 'heaume') corps.push(['c', .155, .165, .32, 0, 1.7, 0, M, 0, 0, 0, 12], ['s', .155, .06, .155, 0, 1.86, 0, M], ['b', .22, .03, .02, 0, 1.73, -.155, o.yeux || 0x101018], ['b', .03, .22, .02, 0, 1.68, -.165, o.vide ? SOMBRE : 0xd9a521]);
    if (c === 'cervelliere') corps.push(['s', .15, .13, .165, 0, 1.78, .01, M], ['c', .16, .165, .03, 0, 1.755, 0, M], ['b', .03, .1, .02, 0, 1.71, -.16, M]);
    if (c === 'romain') corps.push(['s', .15, .14, .165, 0, 1.78, .01, o.casqueCol || 0xc9a04a], ['b', .3, .02, .14, 0, 1.71, .17, o.casqueCol || 0xc9a04a, .4], ['b', .03, .15, .1, -.13, 1.63, -.05, o.casqueCol || 0xc9a04a], ['b', .03, .15, .1, .13, 1.63, -.05, o.casqueCol || 0xc9a04a]);
    if (o.crete) corps.push(o.crete === 2 ? ['b', .38, .14, .06, 0, 1.96, 0, 0xc0282d] : ['b', .05, .15, .34, 0, 1.96, .03, 0xc0282d]);
    if (c === 'fourrure') corps.push(['s', .17, .1, .18, 0, 1.79, .02, 0x6b5138], ['o', .035, 0, .22, -.16, 1.9, 0, 0xe8dcc0, 0, 0, .5], ['o', .035, 0, .22, .16, 1.9, 0, 0xe8dcc0, 0, 0, -.5]);
    if (c === 'capuche') corps.push(['s', .17, .18, .18, 0, 1.73, .035, o.capuche || T], ['s', .22, .08, .17, 0, 1.52, 0, o.capuche || T]);
    if (c === 'paille') corps.push(['c', .3, .32, .03, 0, 1.79, 0, 0xd9bc62, 0, 0, 0, 14], ['s', .15, .12, .15, 0, 1.81, 0, 0xd9bc62]);
    if (c === 'gladiateur') corps.push(['s', .165, .16, .175, 0, 1.75, 0, 0xb08030], ['b', .24, .16, .03, 0, 1.68, -.16, 0x6a4a1c], ['c', .3, .3, .02, 0, 1.76, 0, 0xb08030]);
    if (o.cape) corps.push(['b', .46, .95, .03, 0, .98, .2, o.cape, .12]);
    if (o.jupe) corps.push(['c', .19, .34, .8, 0, .46, 0, T, 0, 0, 0, 12]);
    jambe.push(['c', o.os ? .03 : .08, o.os ? .025 : .062, .42, 0, -.2, 0, o.os ? P : o.armure === 'plaques' ? M : B], ['c', o.os ? .03 : .062, o.os ? .025 : .045, .42, 0, -.6, 0, o.os ? P : o.armure === 'segments' ? P : o.armure === 'plaques' ? M : 0x4a3020], ['s', .06, .045, .125, 0, -.825, -.045, o.os ? P : o.armure === 'plaques' ? M : 0x33231a]); if (o.armure === 'segments' || o.metalJambe) jambe.push(['c', .066, .052, .32, 0, -.58, -.012, 0xc9a04a]);
    [bD, bG].forEach(function (b) { b.push(['c', o.os ? .025 : .062, o.os ? .022 : .052, .3, 0, -.14, 0, o.os ? P : o.armure === 'plaques' ? M : T], ['c', o.os ? .025 : .05, o.os ? .02 : .04, .28, 0, -.41, 0, o.os ? P : o.armure === 'plaques' || o.armure === 'mailles' ? M : P], ['s', .048, .055, .048, 0, -.57, 0, o.os ? P : o.armure === 'plaques' ? M : P]); });
    var a = o.arme, y = -.57;
    if (a === 'epee' || a === 'glaive') { var l = a === 'epee' ? .92 : .58; bD.push(['c', .02, .02, .16, 0, y, -.02, 0x4a2f1c, PI / 2], ['b', .22, .035, .04, 0, y, -.12, 0xd9a521], ['b', .055, .018, l, 0, y, -.14 - l / 2, 0xe4e9f0]); }
    if (a === 'lance' || a === 'pilum') bD.push(['c', .02, .02, 2.2, 0, y + .35, -.05, 0x7a5a34], ['o', .045, 0, .26, 0, y + 1.58, -.05, 0xe4e9f0]);
    if (a === 'hache') bD.push(['c', .022, .022, .8, 0, y, -.2, 0x6b4a2a, PI / 2], ['b', .03, .3, .2, 0, y - .06, -.54, 0xc8ced8]);
    if (a === 'massue') bD.push(['c', .1, .04, .9, 0, y, -.35, 0x6b4a2a, -PI / 2]);
    if (a === 'arc') bG.push(['c', .016, .016, .55, 0, y + .25, -.06, 0x7a4a24, .35], ['c', .016, .016, .55, 0, y - .25, -.06, 0x7a4a24, -.35], ['c', .005, .005, 1.02, 0, y, .03, 0xf4f0e0]), corps.push(['c', .06, .05, .5, .1, 1.25, .2, 0x5a3a1e, 0, 0, .3]);
    if (a === 'arbalete') bD.push(['b', .06, .07, .6, 0, y, -.22, 0x6b4a2a], ['b', .62, .03, .05, 0, y + .02, -.46, 0x4a4f5a], ['c', .006, .006, .6, 0, y + .03, -.36, 0xf4f0e0, 0, 0, PI / 2]);
    if (a === 'filet') bD.push(['c', .02, .02, 1.7, 0, y + .2, -.05, 0x7a5a34], ['b', .3, .03, .03, 0, y + 1, -.05, ACIER], ['o', .025, 0, .3, 0, y + 1.17, -.05, ACIER], ['o', .025, 0, .26, -.14, y + 1.13, -.05, ACIER], ['o', .025, 0, .26, .14, y + 1.13, -.05, ACIER]);
    if (a === 'fourche') bD.push(['c', .02, .02, 1.6, 0, y + .2, -.05, 0x7a5a34], ['b', .3, .03, .03, 0, y + 1, -.05, 0x4a4f5a], ['b', .02, .25, .02, -.13, y + 1.12, -.05, 0x4a4f5a], ['b', .02, .25, .02, 0, y + 1.12, -.05, 0x4a4f5a], ['b', .02, .25, .02, .13, y + 1.12, -.05, 0x4a4f5a]);
    if (a === 'torche') bD.push(['c', .025, .02, .5, 0, y + .15, -.05, 0x6b4a2a], ['s', .07, .1, .07, 0, y + .45, -.05, 0xff9a2a], ['s', .04, .07, .04, 0, y + .47, -.06, 0xffe066]);
    if (a === 'etendard') bD.push(['c', .025, .025, 2.6, 0, y + .5, -.05, 0x7a5a34], ['b', .02, .7, .6, 0, y + 1.4, .26, T], ['s', .1, .1, .1, 0, y + 1.85, -.05, 0xffd34d]);
    var b = o.bouclier, bc = o.boucl || T;
    if (b === 'ecu') bG.push(['b', .05, .42, .46, -.09, -.3, -.06, bc], ['o', .3, 0, .36, -.09, -.67, -.06, bc, PI, .785, 0, 4], ['b', .06, .5, .07, -.095, -.36, -.06, 0xf4f0e0], ['b', .06, .07, .4, -.095, -.26, -.06, 0xf4f0e0]);
    if (b === 'scutum') bG.push(['b', .05, .98, .56, -.1, -.36, -.06, 0xb0242a], ['b', .055, .06, .57, -.1, .1, -.06, 0xd9a521], ['b', .055, .06, .57, -.1, -.82, -.06, 0xd9a521], ['b', .058, .7, .05, -.1, -.36, -.06, 0xd9a521], ['s', .06, .09, .09, -.13, -.36, -.06, 0xd9a521]);
    if (b === 'rond') bG.push(['c', .32, .32, .05, -.1, -.4, -.06, bc, 0, 0, PI / 2, 16], ['s', .07, .1, .1, -.13, -.4, -.06, ACIER]);
    return { corps: corps, jambe: jambe, bD: bD, bG: bG, ech: o.ech || 1 };
  }
  E.humain = humain;
  // ---------- une troupe : toutes les unités d'un même habit en 4 dessins ----------
  function Troupe(O, look, n) {
    var K = O.K, F = humain(look), self = this, m = E.matiere(K); this.O = O; this.K = K; this.n = n; this.L = []; this.ech = F.ech; this.arme = look.arme; this.im = {};
    [['corps', n], ['jambe', n * 2], ['bD', n], ['bG', n]].forEach(function (q) { var i = new K.Instances(E.forme(K, F[q[0]]), m, q[1]); i.count = 0; i.frustumCulled = false; i.castShadow = !TEL; i.receiveShadow = true; O.racine.add(i); self.im[q[0]] = i; });
    this.a = new K.Group(); this.b = new K.Group(); this.a.add(this.b); this.a.matrixAutoUpdate = this.b.matrixAutoUpdate = false; this.M = new K.Mat4();
  }
  Troupe.prototype.ajoute = function (x, y, z, yaw) { var u = { x: x, y: y, z: z, yaw: yaw || 0, ph: alea() * 6, v: 0, frappe: 0, assis: 0, vis: true, flash: 0, bras: 0, tangue: 0 }; this.L.push(u); return u; };
  Troupe.prototype.enleve = function (u) { var i = this.L.indexOf(u); if (i >= 0) this.L.splice(i, 1); };
  Troupe.prototype.dessine = function (dt) {
    var c = 0, L = this.L, p = this.O.game.player.pos, a = this.a, b = this.b, M = this.M, im = this.im, s0 = this.ech, i, u;
    for (i = 0; i < L.length && c < this.n; i++) {
      u = L[i]; if (!u.vis || hyp(u.x - p.x, u.z - p.z) > 170) continue; var s = s0 * (u.ech || 1) * (1 + max(0, u.flash)); if (u.flash > 0) u.flash -= dt; u.ph += dt * min(16, 3.2 + u.v * 2.1); if (u.frappe > 0) u.frappe = max(0, u.frappe - dt * 2.6);
      var m = min(1, u.v / 1.2), w = sin(u.ph) * m, f = u.frappe > 0 ? sin((1 - u.frappe) * PI) : 0, as = u.assis;
      a.position.set(u.x, u.y - as * .5 * s + abs(cos(u.ph)) * .05 * m, u.z); a.rotation.set(-min(.25, u.v * .025) + u.tangue, u.yaw, w * .03, 'YXZ'); a.scale.set(s, s, s); a.updateMatrix(); im.corps.setMatrixAt(c, a.matrix);
      b.scale.set(1, 1, 1); b.position.set(-.1, .87, 0); b.rotation.set(w * .85 + as * 1.45, 0, 0); b.updateMatrix(); im.jambe.setMatrixAt(c * 2, M.multiplyMatrices(a.matrix, b.matrix));
      b.position.x = .1; b.rotation.x = -w * .85 + as * 1.45; b.updateMatrix(); im.jambe.setMatrixAt(c * 2 + 1, M.multiplyMatrices(a.matrix, b.matrix));
      b.position.set(.28, 1.43, 0); b.rotation.set(-w * .6 + (u.leve || 0) + f * 2.4 * (this.arme === 'lance' || this.arme === 'pilum' ? .5 : 1), 0, .1); b.updateMatrix(); im.bD.setMatrixAt(c, M.multiplyMatrices(a.matrix, b.matrix));
      b.position.x = -.28; b.rotation.set(w * .5 + (u.leveG || (this.arme === 'arc' ? .9 * (u.vise || 0) + .2 : .25)), 0, -.1); b.updateMatrix(); im.bG.setMatrixAt(c, M.multiplyMatrices(a.matrix, b.matrix)); c++;
    }
    for (i in im) { im[i].count = i === 'jambe' ? c * 2 : c; im[i].instanceMatrix.needsUpdate = true; im[i].visible = c > 0; }
  };

  // ---------- les créatures : { corps, tete: {p, l}, pattes: [{p, l, ph}], ailes: [{p, l, s}], queue: {p, l}, ech, h, w } ----------
  E.creature = function (K, d) {
    var g = new K.Group(), r = new K.Group(), u = g.userData = { r: r, pattes: [], ailes: [], d: d, height: d.h }; r.scale.setScalar(d.ech || 1); g.add(r);
    function piece(q) { var m = E.maille(K, q.l), o = new K.Group(); o.add(m); o.position.set(q.p[0], q.p[1], q.p[2]); o.userData.p = q; r.add(o); return o; }
    u.corps = E.maille(K, d.corps); r.add(u.corps); if (d.tete) u.tete = piece(d.tete); if (d.queue) u.queue = piece(d.queue); (d.pattes || []).forEach(function (q) { u.pattes.push(piece(q)); }); (d.ailes || []).forEach(function (q) { u.ailes.push(piece(q)); }); if (d.machoire) { u.mach = piece(d.machoire); if (u.tete) { r.remove(u.mach); u.tete.add(u.mach); } } return g;
  };
  // v = vitesse, vol = vrai si elle vole, att = 0..1 attaque
  E.animer = function (g, t, v, vol, att) {
    var u = g.userData; if (!u.r) return; var m = min(1, v / 1.5), f = u.d.pas || 7; u.ph = (u.ph || 0) + 0; var ph = t * f * (.7 + min(1.6, v * .12));
    u.pattes.forEach(function (o) { var q = o.userData.p; o.rotation.x = vol ? .7 : sin(ph + (q.ph || 0)) * (q.a || .6) * m; if (q.cote) o.rotation.z = q.cote * .15 * sin(ph + (q.ph || 0)) * m; });
    u.ailes.forEach(function (o) { var q = o.userData.p; o.rotation.z = (vol ? sin(t * (u.d.bat || 7)) * .7 + .1 : 1.15) * q.s; if (!vol) o.rotation.y = -.7 * q.s; else o.rotation.y = 0; });
    if (u.tete) { u.tete.rotation.x = sin(t * 1.7) * .06 - (att || 0) * .55; u.tete.rotation.y = sin(t * .8) * .12 * (1 - m); } if (u.mach) u.mach.rotation.x = -.05 - (att || 0) * .5 - max(0, sin(t * 1.1) - .8) * .8; if (u.queue) { u.queue.rotation.y = sin(t * 2.4) * .3; } u.r.position.y = vol ? sin(t * 2) * .12 : abs(sin(ph)) * .05 * m;
  };
  function quatre(x, z1, z2, y, l, a) { return [{ p: [-x, y, z1], l: l, ph: 0, a: a }, { p: [x, y, z1], l: l, ph: PI, a: a }, { p: [-x, y, z2], l: l, ph: PI * .9, a: a }, { p: [x, y, z2], l: l, ph: -.1 * PI, a: a }]; }
  function deux(x, z, y, l, a) { return [{ p: [-x, y, z], l: l, ph: 0, a: a }, { p: [x, y, z], l: l, ph: PI, a: a }]; }
  function aile(s, L, H, c, os) { return [['b', L * .5, .07, H, s * L * .25, 0, 0, c], ['b', L * .5, .05, H * .72, s * L * .72, 0, .06, c], ['c', .05, .07, L, s * L * .5, .03, -H * .45, os || c, 0, 0, PI / 2]]; }
  var CR = E.CREATURES = {
    cheval: function (o) { var c = o.c || 0x8a5a34, n = o.crin || 0x2e1d12, l = [['c', .1, .07, .5, 0, -.22, 0, c], ['c', .065, .05, .45, 0, -.66, 0, c], ['c', .07, .08, .14, 0, -.93, 0, 0x2a2018]]; var cp = [['s', .32, .36, .72, 0, 1.3, .02, c], ['s', .33, .36, .34, 0, 1.36, -.45, c], ['s', .35, .37, .36, 0, 1.36, .5, c], ['b', .5, .06, .55, 0, 1.68, 0, o.selle || 0x6b2a20], ['b', .7, .5, .5, 0, 1.4, 0, o.selle || 0x6b2a20], ['b', .3, .16, .06, 0, 1.76, .26, 0x3a2414]]; if (o.robe) cp.push(['b', .74, .55, 1.4, 0, 1.22, .05, o.robe]); return { h: 2.1, w: .7, corps: cp, tete: { p: [0, 1.55, -.62], l: [['c', .13, .2, .75, 0, .32, -.18, c, .5], ['s', .13, .15, .3, 0, .68, -.5, c], ['s', .09, .1, .14, 0, .6, -.74, c], ['b', .05, .62, .14, 0, .42, .02, n, .5], ['o', .04, 0, .14, -.08, .87, -.36, c], ['o', .04, 0, .14, .08, .87, -.36, c], ['s', .025, .025, .02, -.12, .73, -.55, 0x120c08], ['s', .025, .025, .02, .12, .73, -.55, 0x120c08]] }, pattes: quatre(.19, -.45, .5, .98, l, .75), queue: { p: [0, 1.5, .82], l: [['c', .05, .1, .75, 0, -.34, .1, n, -.25]] }, pas: 8 }; },
    loup: function (o) { var c = o.c || 0x3a3d4a, y = o.yeux || 0xffd34d, l = [['c', .055, .04, .5, 0, -.24, 0, c], ['s', .05, .035, .08, 0, -.48, -.03, c]]; return { h: 1.05, w: .5, corps: [['s', .19, .22, .5, 0, .66, 0, c], ['s', .22, .25, .25, 0, .7, -.3, o.cri || c]], tete: { p: [0, .84, -.5], l: [['s', .14, .14, .17, 0, .05, -.06, c], ['c', .05, .08, .22, 0, 0, -.27, c, PI / 2], ['s', .035, .03, .03, 0, .02, -.38, 0x111111], ['o', .05, 0, .14, -.08, .2, 0, c], ['o', .05, 0, .14, .08, .2, 0, c], ['s', .025, .02, .02, -.06, .09, -.2, y], ['s', .025, .02, .02, .06, .09, -.2, y]].concat(o.lion ? [['s', .27, .28, .16, 0, .04, .08, 0x8a4a1a]] : []) }, pattes: quatre(.12, -.3, .34, .5, l, .8), queue: { p: [0, .75, .45], l: [['c', .03, o.lion ? .03 : .09, .5, 0, -.1, .2, c, -1.1]].concat(o.lion ? [['s', .06, .06, .06, 0, -.22, .44, 0x8a4a1a]] : []) }, ech: o.ech || 1.2, pas: 10 }; },
    araignee: function (o) { var c = 0x2a2330, L = [], i; for (i = 0; i < 4; i++) [-1, 1].forEach(function (s) { L.push({ p: [s * .28, .62, -.3 + i * .2], cote: s, a: .35, ph: i * 1.5 + (s > 0 ? PI : 0), l: [['c', .04, .05, .75, s * .32, .18, 0, c, 0, 0, s * -1.1], ['c', .02, .04, .95, s * .85, -.12, 0, c, 0, 0, s * .45]] }); }); return { h: 1.2, w: .8, corps: [['s', .34, .26, .34, 0, .66, -.15, c], ['s', .5, .44, .62, 0, .8, .65, 0x3a2a48], ['s', .2, .08, .28, 0, 1.2, .65, 0xb0342a]], tete: { p: [0, .66, -.45], l: [['s', .05, .05, .05, -.1, .12, -.06, 0xff3a3a], ['s', .05, .05, .05, .1, .12, -.06, 0xff3a3a], ['s', .03, .03, .03, -.19, .06, 0, 0xff3a3a], ['s', .03, .03, .03, .19, .06, 0, 0xff3a3a], ['o', .05, 0, .24, -.08, -.12, -.1, 0xe8dcc0, PI], ['o', .05, 0, .24, .08, -.12, -.1, 0xe8dcc0, PI]] }, pattes: L, ech: o.ech || 1.2, pas: 12 }; },
    troll: function () { var c = 0x6f8a5a, l = [['c', .2, .17, .6, 0, -.3, 0, 0x5a4530], ['s', .2, .11, .3, 0, -.62, -.08, c]], b = [['c', .16, .14, .6, 0, -.3, 0, c], ['c', .15, .13, .6, 0, -.85, -.05, c], ['s', .18, .18, .18, 0, -1.2, -.05, c]]; return { h: 3.3, w: .95, corps: [['s', .62, .72, .5, 0, 1.45, 0, c], ['s', .66, .4, .45, 0, 1.95, .02, c], ['c', .5, .6, .4, 0, .85, 0, 0x5a4530], ['s', .4, .4, .3, 0, 1.3, -.28, 0x8aa574]], tete: { p: [0, 2.35, -.12], l: [['s', .3, .32, .3, 0, .2, 0, c], ['s', .1, .12, .16, 0, .15, -.32, 0x5f7a4a], ['s', .05, .05, .04, -.12, .28, -.27, 0xffe066], ['s', .05, .05, .04, .12, .28, -.27, 0xffe066], ['o', .04, 0, .16, -.12, .06, -.28, 0xf0e8d0], ['o', .04, 0, .16, .12, .06, -.28, 0xf0e8d0], ['o', .08, 0, .3, -.36, .22, 0, c, 0, 0, 1.4], ['o', .08, 0, .3, .36, .22, 0, c, 0, 0, -1.4]] }, pattes: deux(.28, 0, .7, l, .5).concat([{ p: [-.7, 2.05, 0], l: b, ph: PI, a: .5 }, { p: [.7, 2.05, 0], l: b.concat([['c', .22, .1, 1.7, 0, -1.2, -.8, 0x6b4a2a, -PI / 2]]), ph: 0, a: .5 }]), pas: 4 }; },
    gargouille: function (o) { var c = o.c || 0x7a7f8a; return { h: 1.7, w: .7, corps: [['s', .27, .36, .24, 0, 1, 0, c], ['s', .3, .2, .24, 0, 1.25, 0, c]], tete: { p: [0, 1.45, -.12], l: [['s', .17, .17, .17, 0, .06, 0, c], ['c', .07, .1, .14, 0, 0, -.17, c, PI / 2], ['o', .04, 0, .24, -.11, .26, .03, c, 0, 0, .4], ['o', .04, 0, .24, .11, .26, .03, c, 0, 0, -.4], ['s', .035, .03, .02, -.07, .1, -.14, 0xff5a2a], ['s', .035, .03, .02, .07, .1, -.14, 0xff5a2a]] }, pattes: deux(.15, .05, .72, [['c', .08, .06, .5, 0, -.25, 0, c], ['s', .08, .05, .14, 0, -.52, -.06, c]], .5), ailes: [{ p: [-.2, 1.3, .15], s: -1, l: aile(-1, 1.6, .8, 0x5f6470, c) }, { p: [.2, 1.3, .15], s: 1, l: aile(1, 1.6, .8, 0x5f6470, c) }], queue: { p: [0, .8, .2], l: [['c', .02, .06, .8, 0, -.1, .35, c, -1.2]] } }; },
    harpie: function () { return { h: 1.6, w: .6, corps: [['s', .2, .32, .18, 0, 1, 0, 0x8a6a4a], ['s', .2, .16, .16, 0, 1.22, 0, 0xe0b088]], tete: { p: [0, 1.45, -.03], l: [['s', .13, .15, .14, 0, .1, 0, 0xe0b088], ['s', .16, .2, .15, 0, .16, .06, 0x5a3a6a], ['s', .025, .025, .02, -.05, .12, -.13, 0xc02020], ['s', .025, .025, .02, .05, .12, -.13, 0xc02020]] }, pattes: deux(.1, .05, .75, [['c', .06, .035, .5, 0, -.25, 0, 0xc9a04a], ['b', .18, .04, .22, 0, -.52, -.05, 0xc9a04a]], .4), ailes: [{ p: [-.18, 1.3, .05], s: -1, l: aile(-1, 1.7, .7, 0x7a5a8a) }, { p: [.18, 1.3, .05], s: 1, l: aile(1, 1.7, .7, 0x7a5a8a) }], bat: 9 }; },
    minotaure: function () { var c = 0x6b4226, b = [['c', .17, .14, .5, 0, -.25, 0, c], ['c', .13, .11, .5, 0, -.72, -.05, c], ['s', .13, .13, .13, 0, -1, -.05, c]]; return { h: 3, w: .9, corps: [['s', .52, .6, .38, 0, 1.7, 0, c], ['s', .62, .32, .4, 0, 2.1, 0, c], ['c', .36, .46, .5, 0, 1.12, 0, 0x7a1f1f], ['c', .42, .42, .1, 0, 1.38, 0, 0xd9a521]], tete: { p: [0, 2.45, -.2], l: [['s', .24, .25, .28, 0, .1, 0, c], ['s', .16, .15, .2, 0, 0, -.28, 0x8a5a3a], ['c', .05, .07, .5, -.36, .26, 0, 0xe8dcc0, 0, 0, 1.1], ['c', .05, .07, .5, .36, .26, 0, 0xe8dcc0, 0, 0, -1.1], ['o', .05, 0, .34, -.58, .5, 0, 0xe8dcc0], ['o', .05, 0, .34, .58, .5, 0, 0xe8dcc0], ['s', .04, .04, .03, -.11, .16, -.24, 0xff3a2a], ['s', .04, .04, .03, .11, .16, -.24, 0xff3a2a]] }, pattes: deux(.24, 0, .95, [['c', .18, .1, .55, 0, -.25, 0, c], ['c', .1, .09, .4, 0, -.62, .03, c], ['c', .12, .15, .18, 0, -.86, 0, 0x2a1a10]], .6).concat([{ p: [-.68, 2.15, 0], l: b, ph: PI, a: .5 }, { p: [.68, 2.15, 0], l: b.concat([['c', .035, .035, 1.7, 0, -1, -.5, 0x4a2f1c, PI / 2], ['b', .04, .7, .4, 0, -1, -1.2, 0xc8ced8]]), ph: 0, a: .5 }]), pas: 6 }; },
    crocodile: function () { var c = 0x4a6a3a, l = [['c', .09, .07, .3, 0, -.14, 0, c]]; return { h: .8, w: .8, corps: [['s', .38, .24, .95, 0, .42, 0, c], ['b', .4, .1, 1.3, 0, .62, 0, 0x36502a], ['s', .3, .12, .8, 0, .3, 0, 0xc9c48a]], tete: { p: [0, .46, -.85], l: [['b', .36, .12, .9, 0, .06, -.42, c], ['s', .09, .1, .09, -.12, .18, -.08, c], ['s', .09, .1, .09, .12, .18, -.08, c], ['s', .04, .05, .03, -.12, .2, -.16, 0xffe066], ['s', .04, .05, .03, .12, .2, -.16, 0xffe066], ['b', .34, .04, .8, 0, -.02, -.42, 0xf4f0e0]] }, machoire: { p: [0, -.02, -.05], l: [['b', .32, .08, .82, 0, -.06, -.38, 0x5f7f4a]] }, pattes: quatre(.4, -.5, .5, .32, l, .5), queue: { p: [0, .42, .85], l: [['c', .22, .04, 1.3, 0, 0, .6, c, -PI / 2]] }, pas: 9 }; },
    serpent: function (o) { var c = o.c || 0xd8451a, L = [], i; for (i = 0; i < 7; i++) L.push(['s', .26 - i * .025, .24 - i * .022, .34, sin(i * 1.1) * .22, .24, i * .42, i % 2 ? c : 0x3a1a14]); return { h: 1.1, w: .55, corps: L, tete: { p: [0, .35, -.25], l: [['c', .16, .22, .7, 0, .25, -.05, c, .3], ['s', .22, .16, .3, 0, .62, -.26, c], ['s', .04, .04, .03, -.12, .7, -.46, 0xffe066], ['s', .04, .04, .03, .12, .7, -.46, 0xffe066]] }, pattes: [], ech: 1.2 }; },
    mouton: function (o) { var c = o.c || 0xf2eee4, l = [['c', .045, .04, .34, 0, -.17, 0, 0x3a3230]]; return { h: .9, w: .4, corps: [['s', .27, .26, .4, 0, .56, 0, c], ['s', .2, .16, .2, 0, .72, .1, c]], tete: { p: [0, .7, -.38], l: [['s', .11, .13, .16, 0, .02, -.08, o.t || 0x3a3230], ['s', .13, .09, .12, 0, .12, 0, c]] }, pattes: quatre(.14, -.2, .22, .34, l, .6) }; },
    cochon: function () { var c = 0xe8a0a0; return CR.mouton({ c: c, t: c }); },
    vache: function () { var d = CR.mouton({ c: 0x8a5a3a, t: 0x6b4226 }); d.ech = 1.6; return d; },
    raptor: function (o) { var c = o.c || 0x5a7a3a, r = o.r || 0xb0602a; return { h: 1.7, w: .55, corps: [['s', .24, .28, .62, 0, 1.12, 0, c], ['s', .15, .1, .5, 0, 1.36, .05, r], ['c', .04, .035, .3, -.17, .95, -.42, c, .7], ['c', .04, .035, .3, .17, .95, -.42, c, .7]], tete: { p: [0, 1.32, -.5], l: [['c', .1, .15, .5, 0, .18, -.12, c, .6], ['s', .14, .13, .2, 0, .42, -.32, c], ['b', .16, .09, .34, 0, .42, -.6, c], ['s', .035, .035, .02, -.12, .5, -.38, 0xffe066], ['s', .035, .035, .02, .12, .5, -.38, 0xffe066], ['o', .06, 0, .22, 0, .6, -.22, r, .6]] }, machoire: { p: [0, .37, -.42], l: [['b', .13, .05, .32, 0, -.02, -.18, c], ['b', .11, .03, .28, 0, .015, -.18, 0xf4f0e0]] }, pattes: deux(.17, .06, 1, [['s', .12, .24, .16, 0, -.12, 0, c], ['c', .055, .045, .5, 0, -.5, .06, c, -.25], ['c', .04, .05, .24, 0, -.8, .06, c, .3], ['b', .16, .06, .3, 0, -.94, -.06, r]], .9), queue: { p: [0, 1.15, .5], l: [['c', .15, .02, 1.3, 0, 0, .6, c, -PI / 2]] }, ech: o.ech || 1.1, pas: 11 }; },
    trex: function (o) { var c = o.c || 0x6b4a34, r = 0x8a2f22, D = [], i; for (i = 0; i < 5; i++) D.push(['o', .025, 0, .13, -.17 + i * .085, .3, -1.22, 0xf8f4e4, PI]); return { h: 5.6, w: 1.5, corps: [['s', .72, .85, 1.35, 0, 3, 0, c], ['s', .5, .4, 1.1, 0, 3.6, .1, r], ['s', .55, .6, .9, 0, 2.7, -.3, 0xb09070], ['c', .09, .07, .5, -.5, 2.5, -1.05, c, .8], ['c', .09, .07, .5, .5, 2.5, -1.05, c, .8]], tete: { p: [0, 3.6, -1.1], l: [['c', .42, .62, 1.1, 0, .35, -.25, c, .8], ['s', .5, .48, .62, 0, 1, -.75, c], ['b', .7, .42, 1.1, 0, .92, -1.45, c], ['s', .1, .1, .06, -.42, 1.25, -.95, 0xffd34d], ['s', .1, .1, .06, .42, 1.25, -.95, 0xffd34d], ['b', .2, .12, .5, -.32, 1.38, -.95, r], ['b', .2, .12, .5, .32, 1.38, -.95, r]].concat([-.3, -.15, 0, .15, .3].map(function (x) { return ['o', .05, 0, .24, x, .62, -1.95, 0xf8f4e4, PI]; }), [-1.2, -1.5, -1.8].map(function (z) { return ['o', .05, 0, .22, -.32, .62, z, 0xf8f4e4, PI]; }), [-1.2, -1.5, -1.8].map(function (z) { return ['o', .05, 0, .22, .32, .62, z, 0xf8f4e4, PI]; })) }, machoire: { p: [0, .72, -.95], l: [['b', .6, .2, 1.1, 0, -.18, -.5, c], ['b', .5, .06, .95, 0, -.06, -.5, 0xc85050]] }, pattes: deux(.55, .15, 2.9, [['s', .4, .85, .55, 0, -.45, 0, c], ['c', .22, .17, 1.2, 0, -1.6, .2, c, -.25], ['c', .15, .17, .6, 0, -2.35, .2, c, .3], ['b', .55, .2, .9, 0, -2.8, -.15, r]], .6), queue: { p: [0, 3.1, 1.1], l: [['c', .5, .06, 3.4, 0, -.05, 1.6, c, -PI / 2]] }, ech: o.ech || 1, pas: 5 }; },
    triceratops: function () { var c = 0x7a6a4a, l = [['c', .26, .2, .8, 0, -.35, 0, c], ['c', .22, .26, .3, 0, -.85, 0, c]]; return { h: 2.6, w: 1.3, corps: [['s', .85, .8, 1.4, 0, 1.5, 0, c], ['s', .6, .4, 1.1, 0, 2, .1, 0x8f7a52]], tete: { p: [0, 1.6, -1.2], l: [['s', .5, .48, .6, 0, 0, -.35, c], ['c', 1, 1, .14, 0, .5, -.05, 0xa8623a, 1.2, 0, 0, 16], ['o', .1, 0, .95, -.32, .5, -.75, 0xf0e8d0, -1.1], ['o', .1, 0, .95, .32, .5, -.75, 0xf0e8d0, -1.1], ['o', .09, 0, .4, 0, .2, -1, 0xf0e8d0, -.7], ['s', .06, .06, .05, -.4, .12, -.65, 0x201410], ['s', .06, .06, .05, .4, .12, -.65, 0x201410]] }, pattes: quatre(.55, -.75, .75, 1, l, .5), queue: { p: [0, 1.5, 1.2], l: [['c', .35, .06, 1.4, 0, -.2, .6, c, -1.85]] }, pas: 6 }; },
    longcou: function () { var c = 0x5f7f8a, l = [['c', .42, .32, 1.6, 0, -.7, 0, c], ['c', .34, .38, 1, 0, -1.9, 0, c]]; return { h: 11, w: 2.2, corps: [['s', 1.3, 1.35, 2.5, 0, 3.6, 0, c], ['s', 1, .9, 2, 0, 3, 0, 0x9fb8b8]], tete: { p: [0, 4.2, -2], l: [['c', .38, .75, 3.6, 0, 1.6, -.9, c, .5], ['c', .26, .4, 3.2, 0, 4.4, -2.1, c, .3], ['s', .42, .4, .7, 0, 6, -2.8, c], ['s', .08, .08, .06, -.36, 6.15, -3, 0x201410], ['s', .08, .08, .06, .36, 6.15, -3, 0x201410]] }, pattes: quatre(.75, -1.4, 1.4, 2.4, l, .35), queue: { p: [0, 3.6, 2.2], l: [['c', .7, .05, 5, 0, -.8, 2.3, c, -1.9]] }, pas: 2.6 }; },
    dragon: function (o) { var c = o.c || 0xb0342a, v = o.v || 0xe8b060, l = [['s', .22, .42, .3, 0, -.15, 0, c], ['c', .13, .1, .6, 0, -.65, .05, c], ['b', .32, .12, .5, 0, -.98, -.08, 0x3a2420]], P = []; for (var i = 0; i < 6; i++) P.push(['o', .09, 0, .38, 0, 2.25 - abs(i - 2) * .06, -.7 + i * .34, v]); return { h: 2.6, w: 1.2, corps: [['s', .58, .62, 1.25, 0, 1.6, 0, c], ['s', .44, .45, 1.05, 0, 1.4, -.05, v]].concat(P), tete: { p: [0, 1.9, -1], l: [['c', .22, .36, 1.2, 0, .45, -.35, c, .65], ['s', .3, .27, .38, 0, 1, -.9, c], ['b', .36, .2, .6, 0, .95, -1.3, c], ['o', .07, 0, .5, -.18, 1.3, -.62, v, .9], ['o', .07, 0, .5, .18, 1.3, -.62, v, .9], ['s', .06, .06, .04, -.23, 1.1, -1.08, o.yeux || 0xffe066], ['s', .06, .06, .04, .23, 1.1, -1.08, o.yeux || 0xffe066]] }, machoire: { p: [0, .86, -1], l: [['b', .3, .1, .6, 0, -.04, -.25, c]] }, pattes: quatre(.45, -.7, .7, 1.12, l, .6), ailes: [{ p: [-.4, 2, -.2], s: -1, l: aile(-1, 4.4, 2, o.a || 0x7a2018, c) }, { p: [.4, 2, -.2], s: 1, l: aile(1, 4.4, 2, o.a || 0x7a2018, c) }], queue: { p: [0, 1.55, 1.1], l: [['c', .32, .05, 2.8, 0, -.05, 1.3, c, -PI / 2], ['o', .26, 0, .5, 0, -.05, 2.8, v, PI / 2, 0, 0, 4]] }, ech: o.ech || 1.15, bat: 5, pas: 6 }; },
    aigle: function (o) { var c = o.c || 0x5a3c22; return { h: 2, w: 1, corps: [['s', .5, .5, 1, 0, 1.3, 0, c], ['s', .4, .4, .5, 0, 1.45, -.6, 0xf4f0e6]], tete: { p: [0, 1.7, -.85], l: [['s', .28, .3, .3, 0, .12, 0, 0xffffff], ['o', .12, 0, .4, 0, .06, -.38, 0xf0b02a, -PI / 2 - .3], ['s', .05, .05, .04, -.2, .2, -.18, 0x201408], ['s', .05, .05, .04, .2, .2, -.18, 0x201408], ['b', .62, .05, .2, 0, .3, -.14, 0xe8e4da]] }, pattes: deux(.22, .15, .95, [['c', .12, .07, .6, 0, -.3, 0, 0xf4f0e6], ['b', .3, .08, .4, 0, -.86, -.06, 0xf0b02a], ['c', .06, .05, .35, 0, -.65, 0, 0xf0b02a]], .4), ailes: [{ p: [-.35, 1.6, 0], s: -1, l: aile(-1, 3.8, 1.3, c, 0x3a2614) }, { p: [.35, 1.6, 0], s: 1, l: aile(1, 3.8, 1.3, c, 0x3a2614) }], queue: { p: [0, 1.35, .85], l: [['b', .7, .06, .9, 0, 0, .4, 0xf4f0e6]] }, ech: o.ech || 1.15, bat: 4.5 }; },
    ptera: function () { var c = 0x7a5a6a; return { h: 1.6, w: .8, corps: [['s', .28, .26, .7, 0, 1, 0, c]], tete: { p: [0, 1.15, -.6], l: [['s', .17, .17, .24, 0, .1, -.05, c], ['o', .1, 0, .95, 0, .08, -.6, 0xe8b060, -PI / 2], ['o', .09, 0, .7, 0, .3, .32, 0xc0402a, 1.1], ['s', .04, .04, .03, -.13, .16, -.16, 0xffe066], ['s', .04, .04, .03, .13, .16, -.16, 0xffe066]] }, pattes: deux(.14, .3, .8, [['c', .06, .04, .6, 0, -.3, 0, c]], .3), ailes: [{ p: [-.2, 1.1, -.1], s: -1, l: aile(-1, 3.4, 1.1, 0x9a6a7a, c) }, { p: [.2, 1.1, -.1], s: 1, l: aile(1, 3.4, 1.1, 0x9a6a7a, c) }], ech: o2(1.5), bat: 5 }; }
  };
  function o2(x) { return x; }

  /* =====================================================================================
     3. LES ESPÈCES : ce que vaut un ennemi et comment il se bat
     ===================================================================================== */
  var ES = E.ESPECES = {};
  // la figure d'une espèce, pour une cinématique (elle disparaît toute seule après la scène si on la donne à O.figurants)
  E.figure = function (O, id, x, y, z, yaw) { var S = ES[id], g = E.creature(O.K, S ? S.modele() : E.CREATURES[id]({})); if (S && S.ech) g.userData.r.scale.multiplyScalar(S.ech); g.position.set(x, y, z); g.rotation.y = yaw || 0; O.racine.add(g); (O.figurants = O.figurants || []).push(g); return g; };
  E.espece = function (id, d) { d.id = id; d.nom = d.nom || id; ES[id] = d; return d; };
  // un pas au sol ; rend false si c'est bloqué
  function marcher(W, e, dx, dz, monte) {
    var x = e.x + dx, z = e.z + dz, y = W.topAt(x, z, e.y + (monte || 1.3), e.y - 9) + 1; if (y < -900) y = e.y; if (y - e.y > (monte || 1.3) || W.solid(x, y + 1.4, z)) return false; if (W.isWater(x, y + .3, z) && y < e.y) return false; e.x = x; e.z = z; if (y >= e.y) e.y = y; else e.y = max(y, e.y - .28); return true;
  }
  E.marcher = marcher;
  function glisser(W, p, dx, dz, m) { return marcher(W, p, dx, dz, m) || (abs(dx) > .001 && marcher(W, p, dx, 0, m)) || (abs(dz) > .001 && marcher(W, p, 0, dz, m)); }
  // les troupes d'un monde, créées à la demande et rangées sur O
  E.troupe = function (O, id, look, n) { var T = O.troupes || (O.troupes = {}); return T[id] || (T[id] = new Troupe(O, look, n || 60)); };
  function dirVers(a, b) { return atan2(-(b.x - a.x), -(b.z - a.z)); }

  // E.ennemi(O, 'soldat', x, z, { y, garde: [x,z,r], cible: objet à attaquer, mort: f, hp })
  E.ennemi = function (O, id, x, z, o) {
    o = o || {}; var S = ES[id], K = O.K, u = null, g, y = o.y == null ? (O.h ? O.h(x, z) : O.sol(x, z)) : o.y; if (!S) { console.warn('espèce inconnue', id); return null; }
    if (S.look) { g = new K.Group(); u = E.troupe(O, id, S.look, S.max || 60).ajoute(x, y, z, o.yaw || alea() * TAU); if (S.ech) u.ech = S.ech; } else { g = E.creature(K, S.modele()); if (S.ech) g.userData.r.scale.multiplyScalar(S.ech); }
    var e = O.ennemi({ type: S.type || id, nom: S.nom, hp: o.hp || S.hp, w: S.w || .45, h: S.h || 1.8, aggro: S.aggro || 32, modele: g, x: x, y: y + (S.vol || 0), z: z, boss: !!o.boss, update: ia, mort: function (e) { if (u) { O.troupes[id].enleve(u); fuir(O, id, S, u); } if (S.butin !== 0 && alea() < .25) O.payer && O.payer(S.pieces || 5, 'monstre'); if (o.mort) o.mort(e); }, touche: function (e, n, d, q) { if (u) u.flash = .15; e.mem.alerte = 1; if (d && !S.lourd) { e.mem.rx = d.x * 5; e.mem.rz = d.z * 5; } if (S.touche) S.touche(e, n, O); } });
    e.S = S; e.u = u; e.o = o; e.mem.x0 = x; e.mem.z0 = z; e.mem.att = 0; e.yaw = u ? u.yaw : 0; e.camp = 'mechant'; return e;
  };
  // un soldat battu s'assoit, voit des étoiles, puis file en courant : personne ne meurt
  function fuir(O, id, S, u) { if (!S.look || S.disparait) { O.game.effects.puff && O.game.effects.puff(new O.K.V3(u.x, u.y + 1, u.z), { n: 8, color: 0xd8d8e4, size: .5, grow: 1, life: .7, rise: .8, spread: .5, alpha: .7 }); return; } var t = O.troupes[id]; t.L.push(u); u.assis = 1; u.v = 0; u.fuite = 0; (O.fuyards || (O.fuyards = [])).push([t, u]); }
  function cibleDe(e, joueur, O) {
    if (e.o.cible && !e.o.cible.fini) { var dj = hyp(joueur.pos.x - e.pos.x, joueur.pos.z - e.pos.z); if (dj > 6 || e.S.but) return e.o.cible; }
    if (e.hp <= 14 && e.o.guerre) return joueur;   // le dernier coup est pour le joueur : l'ennemi fatigué vient à lui
    var L = O.allies, best = null, d = hyp(joueur.pos.x - e.pos.x, joueur.pos.z - e.pos.z), i; if (L && L.length) for (i = 0; i < L.length; i++) { var a = L[i]; if (a.ko > 0) continue; var q = hyp(a.u.x - e.pos.x, a.u.z - e.pos.z); if (q < d) { d = q; best = a; } } return best || joueur;
  }
  // un ennemi coincé (mur, maison, trou) ne doit jamais bloquer une mission : après quelques secondes sans avancer, il revient en vue de sa cible
  function degager(e, m, cp, d, port, dt, O, jp) {
    m.dgt = (m.dgt || 0) - dt; if (m.dgt > 0) return; m.dgt = 1; var K = O.K, W = O.W, S = e.S, p = e.pos, voit = d < 1 || !W.raycast(new K.V3(p.x, p.y + 1.5, p.z), new K.V3(cp.x - p.x, (cp.y || p.y) + 1 - p.y - 1.5, cp.z - p.z).normalize(), max(.1, d - 1));
    if (d < port + 1.5 && voit || S.tir && d < S.tir.d && voit || m.dgd == null || d < m.dgd - 1.2) { m.dgd = d; m.dgn = 0; return; } if (d > m.dgd + 3) m.dgd = d; if (++m.dgn < 6) return; m.dgn = 0; m.dgd = null; if (!e.o.cible && O.dist(p.x, p.z) < 70) cp = jp;
    for (var i = 0; i < 24; i++) { var a = alea() * TAU, r = 7 + alea() * 7, x = cp.x + cos(a) * r, z = cp.z + sin(a) * r, y0 = cp.y || p.y, y = W.topAt(x, z, y0 + 2.6, y0 - 4) + 1; if (y < 0 || W.solid(x, y + .5, z) || W.solid(x, y + 1.5, z) || W.isWater(x, y + .3, z)) continue; if (W.raycast(new K.V3(x, y + 1.4, z), new K.V3(cp.x - x, y0 + 1 - y - 1.4, cp.z - z).normalize(), r - 1)) continue; if (O.game.effects.puff) O.game.effects.puff(new K.V3(x, y + .6, z), { n: 5, color: 0xd8c8a8, size: .5, grow: 1, life: .6, rise: .6, spread: .5, alpha: .6 }); p.x = x; p.y = y; p.z = z; return; }
  }
  function ia(e, dt, joueur, O) {
    var S = e.S, m = e.mem, W = O.W, u = e.u, p = e.pos, v = 0; if (e.slow > 0) e.slow -= dt; var ral = e.slow > 0 ? .5 : 1; if (S.ia && S.ia(e, dt, joueur, O) === true) { voir(e, m.v || 0); return; }
    m.ct = (m.ct || 0) - dt; if (m.ct <= 0 || !m.c) { m.ct = .5 + alea() * .3; m.c = cibleDe(e, joueur, O); }
    var c = m.c, cp = c.pos || c.u || c, dx = cp.x - p.x, dz = cp.z - p.z, d = hyp(dx, dz) || .01, dy = (cp.y || p.y) - p.y, vu = d < (S.aggro || 32) || m.alerte || e.o.cible || e.o.guerre, port = S.port + (c.rayon || 0) + (joueur.vehicle && c === joueur ? 1 : 0);
    if (m.rx || m.rz) { glisser(W, p, m.rx * dt, m.rz * dt); m.rx *= .85; m.rz *= .85; if (abs(m.rx) + abs(m.rz) < .2) m.rx = m.rz = 0; }
    e.cd -= dt; m.att = max(0, m.att - dt * 2.2);
    if (vu && (e.o.guerre || e.o.cible) && !S.vol && !S.but && !e.o.boss) degager(e, m, cp, d, port, dt, O, joueur.pos);
    if (!vu) { m.pat = (m.pat || 0) - dt; if (m.pat <= 0) { m.pat = 2 + alea() * 4; m.px = m.x0 + (alea() - .5) * 14; m.pz = m.z0 + (alea() - .5) * 14; m.va = alea() < .6; } if (m.va) { dx = m.px - p.x; dz = m.pz - p.z; d = hyp(dx, dz); if (d > .6) { v = S.vit * .35; e.yaw += angle(atan2(-dx, -dz) - e.yaw) * min(1, dt * 5); if (S.vol) { p.x += dx / d * v * dt; p.z += dz / d * v * dt; } else if (!glisser(W, p, dx / d * v * dt, dz / d * v * dt)) m.va = false; } } if (S.vol) p.y += ((O.h(p.x, p.z) + S.vol) - p.y) * min(1, dt); voir(e, v); return; }
    e.yaw += angle(atan2(-dx, -dz) - e.yaw) * min(1, dt * (S.tourne || 7));
    // la charge (sanglier, minotaure, tricératops) : un signal, une ligne droite, puis il est essoufflé
    if (S.charge) {
      if (m.ch === 1) { m.cht -= dt; if (m.cht <= 0) { m.ch = 2; m.cht = 1.3; m.cx = -sin(e.yaw); m.cz = -cos(e.yaw); O.son('roar', { vol: .5 }); } voir(e, 0); return; }
      if (m.ch === 2) { m.cht -= dt; v = S.charge; if (!marcher(W, p, m.cx * v * dt, m.cz * v * dt, 1.2)) { m.cht = 0; O.game.effects.addShake(.3); m.sonne = 2.4; O.eclat(p.x, p.y + 2, p.z, [0xffe066, 0xffffff], 12); } if (d < S.port + .6 && !m.touche) { m.touche = 1; blesser(e, c, S.dmg * 1.5, O); } if (m.cht <= 0) { m.ch = 0; m.chc = 4; } voir(e, v); return; }
      m.chc = (m.chc || 1) - dt; if (m.sonne > 0) { m.sonne -= dt; voir(e, 0); return; } if (m.chc <= 0 && d < 22 && d > 5) { m.ch = 1; m.cht = .8; m.touche = 0; O.toast && c === joueur && O.dist(p.x, p.z) < 25 && O.game.enemies.warnRing && 0; O.son('windup'); voir(e, 0); return; }
    }
    if (S.tir && d < S.tir.d && (d > 5 || !S.dmg)) {   // tirer : il s'arrête, vise, tire
      if (d > S.tir.d * .7) v = avancer(e, dx / d, dz / d, S.vit * ral, dt, W); else if (d < 7 && !S.vol) v = avancer(e, -dx / d, -dz / d, S.vit * .7 * ral, dt, W); if (u) u.vise = 1;
      if (e.cd <= 0) { e.cd = S.tir.cd * (.8 + alea() * .5); m.att = 1; if (u) u.frappe = 1; var h = p.y + (S.h || 1.8) * .75, t = d / S.tir.v; O.tir({ x: p.x - sin(e.yaw) * .8, y: h, z: p.z - cos(e.yaw) * .8, dx: dx + (alea() - .5) * d * .06, dy: (cp.y || 0) + 1 - h + (S.tir.g ? .5 * S.tir.g * t * t : 0) / 1, dz: dz + (alea() - .5) * d * .06, vitesse: S.tir.v, dmg: S.tir.dmg, ennemi: true, taille: S.tir.t || .12, couleur: S.tir.c || 0x6b4a2a, gravite: S.tir.g || 0, zone: S.tir.z || 0 }); O.son(S.tir.s || 'enemyShot', { vol: .4 }); if (c !== joueur && c.prend) O.game.later(t, function () { c.prend(S.tir.dmg); }); }
    } else if (d > port * .85 || abs(dy) > 3 && !S.vol) v = avancer(e, dx / d, dz / d, S.vit * ral, dt, W);
    if (S.vol) { var cy = (cp.y || O.h(p.x, p.z)) + (d < 6 || m.plonge ? .4 : S.vol); p.y += (cy - p.y) * min(1, dt * 2.2); }
    if (S.dmg && d < port && abs(dy) < (S.vol ? 2.5 : 3) + (S.h > 3 ? 2 : 0) && e.cd <= 0 && !m.elan) { m.elan = S.elan || .35; if (u) u.frappe = 1; m.att = 1; }
    if (m.elan) { m.elan -= dt; if (m.elan <= 0) { m.elan = 0; e.cd = S.cd || 1.2; var d2 = hyp(cp.x - p.x, cp.z - p.z); if (d2 < port + .7) { O.son(S.look ? 'swing' : 'chomp', { vol: .4 }); blesser(e, c, S.dmg, O); } } }
    voir(e, v);
  }
  function avancer(e, ux, uz, v, dt, W) {
    var L = e._L, m = e.mem, p = e.pos; if (e.S.vol) { p.x += ux * v * dt; p.z += uz * v * dt; return v; }
    // on s'écarte un peu des autres pour ne pas marcher tous au même endroit
    m.ec = (m.ec || 0) - dt; if (m.ec <= 0) { m.ec = .3; m.ex = m.ez = 0; L = MM._.cour ? MM._.cour.O.game.enemies.list : []; for (var i = 0; i < L.length; i++) { var q = L[i]; if (q === e || q.dead) continue; var a = p.x - q.pos.x, b = p.z - q.pos.z, d = hyp(a, b), r = .7 + (e.def.w + q.def.w); if (d < r && d > .01) { m.ex += a / d * (r - d); m.ez += b / d * (r - d); } } }
    ux += (m.ex || 0) * 1.2; uz += (m.ez || 0) * 1.2; if (glisser(W, p, ux * v * dt, uz * v * dt, e.S.monte)) { m.bl = 0; return v; }
    m.bl = (m.bl || 0) + dt; if (m.bl > .6) { m.dev = (m.dev || (alea() < .5 ? 1 : -1)); if (glisser(W, p, -uz * m.dev * v * dt, ux * m.dev * v * dt, e.S.monte)) return v; if (m.bl > 3) { m.bl = 0; m.dev = -m.dev; } } return 0;
  }
  function blesser(e, c, n, O) { if (c.hurt) c.hurt(n, e.pos); else if (c.prend) c.prend(n, e); }
  function voir(e, v) { e.mem.v = v; var u = e.u; if (u) { u.x = e.pos.x; u.y = e.pos.y; u.z = e.pos.z; u.yaw = e.yaw; u.v = v; } else { e.model.rotation.y = e.yaw; E.animer(e.model, e.t, v, !!e.S.vol, max(e.mem.att, e.mem.elan ? 1 : 0, e.mem.ch === 1 ? 1 : 0)); } }
  // ---------- les alliés : ils se battent à côté du joueur ; fatigués, ils s'assoient puis se relèvent ----------
  E.allie = function (O, id, x, z, o) {
    var S = ES[id], u = E.troupe(O, id, S.look, S.max || 60).ajoute(x, O.h(x, z), z, (o && o.yaw) || 0), a = { u: u, S: S, id: id, hp: 90, ko: 0, cd: alea(), but: o && o.but, prend: function (n) { a.hp -= n * .6; u.flash = .12; if (a.hp <= 0 && !a.ko) { a.ko = 7; u.assis = 1; u.v = 0; } } }; (O.allies || (O.allies = [])).push(a); return a;
  };
  E.renvoyer = function (O, a) { var L = O.allies || [], i = L.indexOf(a); if (i >= 0) L.splice(i, 1); O.troupes[a.id].enleve(a.u); };
  function majAllies(O, dt) {
    var L = O.allies; if (!L || !L.length) return; var EN = O.game.enemies.list, pl = O.game.player.pos;
    L.forEach(function (a, i) {
      var u = a.u; if (a.ko) { a.ko -= dt; if (a.ko <= 0) { a.ko = 0; a.hp = 90; u.assis = 0; } return; } a.cd -= dt; a.t = (a.t || 0) - dt;
      if (a.t <= 0) { a.t = .4 + alea() * .3; a.c = null; var dm = 26; for (var j = 0; j < EN.length; j++) { var e = EN[j]; if (e.dead || e.camp !== 'mechant' || e.untargetable) continue; var d = hyp(e.pos.x - u.x, e.pos.z - u.z); if (d < dm && abs(e.pos.y - u.y) < 5) { dm = d; a.c = e; } } }
      var bx, bz, arret, c = a.c; if (c && !c.dead) { bx = c.pos.x; bz = c.pos.z; arret = a.S.tir ? 14 : 1.7 + c.def.w; } else if (a.but) { bx = a.but.x + ((i * 7) % 9 - 4) * 1.4; bz = a.but.z + (i % 5) * 1.5; arret = 1.5; } else { bx = pl.x + cos(i * 2.4) * (3 + i % 4); bz = pl.z + sin(i * 2.4) * (3 + i % 4); arret = 2.5; }
      var dx = bx - u.x, dz = bz - u.z, d2 = hyp(dx, dz); if (d2 > .3) u.yaw += angle(atan2(-dx, -dz) - u.yaw) * min(1, dt * 7); u.v = 0;
      if (d2 > arret) { var v = min(6.5, 3.4 + d2 * .12); if (glisser(O.W, u, dx / d2 * v * dt, dz / d2 * v * dt, 1.3)) u.v = v; else if (d2 > 50) { u.x = bx; u.z = bz; u.y = O.h(bx, bz); } }
      else if (c && !c.dead && a.cd <= 0) { a.cd = 1.1 + alea() * .6; u.frappe = 1; u.vise = 1; if (c.hp > 14 || c.isBoss) { c.hp = max(10, c.hp - (c.isBoss ? 3 : 7)); if (c.u) c.u.flash = .12; } }   // le dernier coup est pour le joueur
    });
  }

  /* =====================================================================================
     4. LES GENS ET LES BÊTES DU DÉCOR
     ===================================================================================== */
  // des passants : O.passants = [{ look id, x, z, r, n }]
  E.passants = function (O, id, look, l, n, r) { var t = E.troupe(O, 'p-' + id, look, 40), L = O.passants || (O.passants = []); for (var i = 0; i < n; i++) { var a = alea() * TAU, d = 4 + alea() * (r || 12), x = l.x + cos(a) * d, z = l.z + sin(a) * d, u = t.ajoute(x, l.h, z, a); L.push({ u: u, l: l, r: r || 12, t: alea() * 5, tx: x, tz: z }); } };
  E.betes = function (O, type, l, n, r) { var L = O.betes || (O.betes = []); for (var i = 0; i < n; i++) L.push({ type: type, l: l, r: r || 9, g: null, x: l.x + (alea() - .5) * r, z: l.z + (alea() - .5) * r, y: l.h, yaw: alea() * TAU, t: alea() * 4, v: 0 }); };
  function majGens(O, dt) {
    var p = O.game.player.pos, L = O.passants, i, q, u; if (L) for (i = 0; i < L.length; i++) { q = L[i]; u = q.u; if (hyp(u.x - p.x, u.z - p.z) > 90) { u.vis = false; continue; } u.vis = true; q.t -= dt; var dx = q.tx - u.x, dz = q.tz - u.z, d = hyp(dx, dz); u.v = 0; if (O.peur && O.peur > O.t) { dx = u.x - p.x; dz = u.z - p.z; }
      if (d > .5 && q.t < 12) { u.yaw += angle(atan2(-dx, -dz) - u.yaw) * min(1, dt * 5); if (glisser(O.W, u, dx / d * 1.5 * dt, dz / d * 1.5 * dt, 1.1)) u.v = 1.5; else q.tx = u.x; } else if (q.t <= 0) { q.t = 3 + alea() * 6; var a = alea() * TAU, R = 3 + alea() * q.r; q.tx = q.l.x + cos(a) * R; q.tz = q.l.z + sin(a) * R; } }
    L = O.betes; if (L) for (i = 0; i < L.length; i++) { q = L[i]; d = hyp(q.x - p.x, q.z - p.z); if (d > 85) { if (q.g) q.g.visible = false; continue; } if (!q.g) { q.g = E.creature(O.K, CR[q.type]({})); O.racine.add(q.g); } q.g.visible = true; q.t -= dt; if (q.t <= 0) { q.t = 2 + alea() * 5; q.v = alea() < .5 ? .9 : 0; q.but = atan2(-(q.l.x + (alea() - .5) * 2 * q.r - q.x), -(q.l.z + (alea() - .5) * 2 * q.r - q.z)); }
      if (q.v) { q.yaw += angle(q.but - q.yaw) * min(1, dt * 3); if (!marcher(O.W, q, -sin(q.yaw) * q.v * dt, -cos(q.yaw) * q.v * dt, 1.1)) q.v = 0; } q.g.position.set(q.x, q.y, q.z); q.g.rotation.y = q.yaw; E.animer(q.g, O.t + i, q.v, false, 0); }
    L = O.fuyards; if (L) for (i = L.length - 1; i >= 0; i--) { u = L[i][1]; u.fuite += dt; if (u.fuite < 1.6) { if (alea() < dt * 5) O.eclat(u.x, u.y + 1.5, u.z, [0xffe066], 1); continue; } u.assis = 0; u.leve = 2.6; u.leveG = 2.6; u.v = 7; if (u.fuite < 1.7) u.yaw = atan2(u.x - p.x, u.z - p.z) + PI; glisser(O.W, u, -sin(u.yaw) * 6.5 * dt, -cos(u.yaw) * 6.5 * dt, 1.3); if (u.fuite > 4.6) { L[i][0].enleve(u); L.splice(i, 1); O.game.effects.puff && O.game.effects.puff(new O.K.V3(u.x, u.y + 1, u.z), { n: 4, color: 0xd8c8a0, size: .4, grow: .8, life: .5, rise: .5, spread: .3, alpha: .6 }); } }
  }

  /* ---------- un personnage qui parle, avec le même corps que les soldats ---------- */
  E.perso = function (K, o) {
    var F = humain(o), g = new K.Group(), r = new K.Group(), u = g.userData = { root: r, height: 1.9 * F.ech }; g.add(r); r.scale.setScalar(F.ech); r.add(E.maille(K, F.corps));
    function m(L, x, y) { var q = new K.Group(); q.add(E.maille(K, L)); q.position.set(x, y, 0); r.add(q); return q; } u.legL = m(F.jambe, -.1, .87); u.legR = m(F.jambe, .1, .87); u.armR = m(F.bD, .28, 1.43); u.armL = m(F.bG, -.28, 1.43); return g;
  };
  E.decor = function (O, L, x, y, z, yaw) { var m = L.isObject3D ? L : E.maille(O.K, L); m.position.set(x, y, z); m.rotation.y = yaw || 0; O.racine.add(m); return m; };
  // une troupe au garde-à-vous : rangs x files, tournée vers yaw
  E.rangs = function (O, id, x, z, files, rangs, yaw, y) { var S = ES[id], t = E.troupe(O, id, S.look, S.max || 60), L = []; for (var i = 0; i < rangs; i++) for (var j = 0; j < files; j++) { var a = (j - (files - 1) / 2) * 1.35, b = i * 1.5, X = x + cos(yaw) * a + sin(yaw) * b, Z = z - sin(yaw) * a + cos(yaw) * b; L.push(t.ajoute(X, y == null ? O.h(X, Z) : y, Z, yaw)); } return L; };
  // une colonne qui marche sur la route, demi-tour au bout, étendard en tête
  E.colonne = function (O, id, pts, n, vit, chef) {
    var S = ES[id], t = E.troupe(O, id, S.look, S.max || 60), c = { L: [], pts: pts, l: [0], v: vit || 1.7, s: 0, sens: 1 }, i; for (i = 1; i < pts.length; i++) c.l.push(c.l[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); c.tot = c.l[c.l.length - 1]; c.s = c.tot * .4;
    if (chef) c.L.push([E.troupe(O, chef, ES[chef].look, 20).ajoute(0, 0, 0, 0), 0, -2.4]); for (i = 0; i < n; i++) c.L.push([t.ajoute(0, 0, 0, 0), (i % 4 - 1.5) * 1.15, bas(i / 4) * 1.5]); (O.colonnes || (O.colonnes = [])).push(c); return c;
  };
  function majColonnes(O, dt) {
    var L = O.colonnes; if (!L) return; var p = O.game.player.pos; L.forEach(function (c) {
      c.s += c.v * c.sens * dt; if (c.s > c.tot - 2) c.sens = -1; if (c.s < 2 + c.L.length * .4) c.sens = 1; function en(s) { s = max(0, min(c.tot, s)); for (var i = 1; i < c.l.length - 1 && s > c.l[i]; i++); var a = c.pts[i - 1], b = c.pts[i], k = (s - c.l[i - 1]) / (c.l[i] - c.l[i - 1] || 1); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, (b[0] - a[0]) / (c.l[i] - c.l[i - 1]), (b[1] - a[1]) / (c.l[i] - c.l[i - 1])]; }
      var q0 = en(c.s), loin = hyp(q0[0] - p.x, q0[1] - p.z) > 200; c.L.forEach(function (m) { var u = m[0]; u.vis = !loin; if (loin) return; var q = en(c.s - m[2] * c.sens), dx = q[2] * c.sens, dz = q[3] * c.sens; u.x = q[0] - dz * m[1]; u.z = q[1] + dx * m[1]; u.y = O.h(u.x, u.z); u.yaw = atan2(-dx, -dz); u.v = c.v; u.ph = O.t * 6.8; });
    });
  }
  /* ---------- les chefs : S.attaques = ['onde', 'feu', 'charge', 'meteores', 'appel'], S.sbires = espèce ; toujours un cercle rouge avant le coup ---------- */
  E.chef = function (id, d) { d.ia = iaChef; d.lourd = 1; d.boss = 1; d.aggro = 60; d.port = d.port || 3; return E.espece(id, d); };
  function iaChef(e, dt, j, O) {
    var S = e.S, m = e.mem, p = e.pos, W = O.W, q = j.pos, dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || .01, F = O.game.effects, EN = O.game.enemies, V = O.K.V3, v = 0, rage = e.hp < e.hpMax * .5; dt = min(dt, .05); m.v = 0; m.att = max(0, m.att - dt * 1.5);
    if (rage && !m.rage) { m.rage = 1; O.son('roar'); F.addShake(.6); O.toast('🔥 ' + S.nom + ' se fâche ! Tiens bon !', '#ff8a5a', true); if (S.enrage) S.enrage(e, O); }
    e.yaw += angle(atan2(-dx, -dz) - e.yaw) * min(1, dt * (m.a === 'charge' && m.p === 2 ? .4 : 5)); if (S.vol) { var h = O.h(p.x, p.z) + (m.repos > 0 ? .5 : S.vol); p.y += (h - p.y) * min(1, dt * 1.8); }
    if (m.repos > 0) { m.repos -= dt; if (alea() < dt * 6) O.eclat(p.x, p.y + S.h, p.z, [0xffe066], 1); return true; }      // essoufflé : c'est le moment de taper
    if (!m.a) { m.w = (m.w == null ? 2 : m.w) - dt; if (d > S.port * .8) { v = S.vit; if (S.vol) { p.x += dx / d * v * dt; p.z += dz / d * v * dt; } else marcher(W, p, dx / d * v * dt, dz / d * v * dt, 1.6); } else if (e.cd <= 0) { e.cd = 1.3; m.att = 1; j.hurt(S.dmg, p); O.son('strike'); } e.cd -= dt; m.v = v; if (m.w <= 0) { m.i = (m.i == null ? -1 : m.i) + 1; m.a = S.attaques[m.i % S.attaques.length]; m.p = 1; m.t = rage ? .75 : 1.05; m.att = 1; m.n = 0; if (m.a === 'onde' && EN.warnRing) EN.warnRing(new V(p.x, O.h(p.x, p.z) + .1, p.z), S.zone || 8, 0xff4a3a, m.t); O.son('windup'); } return true; }
    m.t -= dt; m.att = 1; var a = m.a, fini = false;
    if (a === 'onde') { if (m.t <= 0) { F.shockwave && F.shockwave(new V(p.x, O.h(p.x, p.z) + .2, p.z), S.zone || 8); F.addShake(.5); O.son('slam'); if (d < (S.zone || 8) && q.y - O.h(p.x, p.z) < 2.2) j.hurt(S.dmg * 1.3, p); fini = true; } }
    else if (a === 'feu') { if (m.t <= 0) { m.t = .16; m.n++; var y0 = p.y + S.h * .7, sp = (m.n % 3 - 1) * .12; O.tir({ x: p.x - sin(e.yaw) * 2, y: y0, z: p.z - cos(e.yaw) * 2, dx: dx + dz * sp, dy: q.y + .9 - y0, dz: dz - dx * sp, vitesse: 24, dmg: S.dmg * .55, ennemi: true, taille: .45, couleur: S.feu || 0xff7a2a, zone: 1.6, vie: 3 }); O.son('whoosh', { vol: .4 }); if (m.n >= (rage ? 12 : 8)) fini = true; } }
    else if (a === 'charge') { if (m.p === 1) { if (m.t <= 0) { m.p = 2; m.t = 1.3; m.cx = -sin(e.yaw); m.cz = -cos(e.yaw); m.tch = 0; O.son('roar'); } } else { v = S.charge || 20; m.v = v; if (S.vol) { p.x += m.cx * v * dt; p.z += m.cz * v * dt; p.y += (O.h(p.x, p.z) + .6 - p.y) * min(1, dt * 5); } else if (!marcher(W, p, m.cx * v * dt, m.cz * v * dt, 1.6)) { m.t = 0; F.addShake(.5); O.son('slam'); m.mur = 1; } if (d < S.port + .8 && abs(q.y - p.y) < 3.5 && !m.tch) { m.tch = 1; j.hurt(S.dmg * 1.4, p); } if (m.t <= 0) fini = true; } }
    else if (a === 'meteores') { if (m.p === 1) { m.p = 2; m.t = 1.15; m.L = []; for (var i = 0; i < (rage ? 7 : 5); i++) { var X = q.x + (i ? (alea() - .5) * 14 : 0), Z = q.z + (i ? (alea() - .5) * 14 : 0); m.L.push([X, O.h(X, Z), Z]); if (EN.warnRing) EN.warnRing(new V(X, O.h(X, Z) + .1, Z), 3, 0xff4a3a, 1.1); } } else if (m.t <= 0) { m.L.forEach(function (c) { F.explosion(new V(c[0], c[1] + .5, c[2]), 3, { ringColor: 0xffb03a }); if (hyp(q.x - c[0], q.z - c[2]) < 3 && abs(q.y - c[1]) < 3) j.hurt(S.dmg, new V(c[0], c[1], c[2])); }); O.son('explode'); fini = true; } }
    else if (a === 'appel') { if (m.t <= 0) { var n = EN.list.filter(function (x) { return !x.dead && x.o && x.o.sbire; }).length; if (S.sbires) for (i = n; i < (rage ? 5 : 3); i++) { var b = E.ennemi(O, S.sbires, p.x + cos(i * 2) * 5, p.z + sin(i * 2) * 5, { guerre: 1, sbire: 1 }); if (O.Q.R) O.Q.R.enn.push(b); } O.son('horn'); O.toast('📯 ' + S.nom + ' appelle ses amis !', '#ffb08a'); fini = true; } }
    if (fini) { m.a = null; m.w = rage ? 1.3 : 2; m.repos = a === 'charge' ? (m.mur ? 3.2 : 1.6) : a === 'meteores' ? 1.6 : .3; m.mur = 0; } return true;
  }
  E.espece('cible', { nom: 'Cible', hp: 20, w: .9, h: 2.2, aggro: 0, butin: 0, disparait: 1, ia: function () { return true; }, modele: function () { return { h: 2.2, corps: [['c', .06, .08, 1.4, 0, .7, .1, 0x6b4a2a], ['c', .75, .75, .12, 0, 1.6, 0, 0xf4f0e0, PI / 2, 0, 0, 18], ['c', .52, .52, .14, 0, 1.6, 0, 0xd23b3b, PI / 2, 0, 0, 18], ['c', .28, .28, .16, 0, 1.6, 0, 0xf4f0e0, PI / 2, 0, 0, 18], ['c', .12, .12, .18, 0, 1.6, 0, 0xd23b3b, PI / 2, 0, 0, 14]] }; } });

  /* =====================================================================================
     5. LES MONTURES ET VÉHICULES D'ÉPOQUE
        d = { kind, nom, modele, type: 'sol'|'vol'|'ballon'|'eau', vitesse, accel, virage, saut, siege, cam, tir(b, O), anim(b, dt), fidele }
     ===================================================================================== */
  function Monture(O, d) {
    var K = O.K; this.O = O; this.game = O.game; this.d = d; this.kind = d.kind; this.name = d.nom; this.enterR = d.enterR || 4; this.exitOff = d.exitOff || 1.8; this.radius = d.rayon || 1.3; this.heavy = true; this.armorMul = d.armure || .6;
    this.pos = new K.V3(d.x, d.y == null ? O.h(d.x, d.z) : d.y, d.z); this.spawn = { x: this.pos.x, y: this.pos.y, z: this.pos.z, yaw: d.yaw || 0 }; this.yaw = d.yaw || 0; this.vel = new K.V3(); this.yawRate = 0; this.camYaw = 0; this.aimPitch = -.12; this.t = 0; this.v = 0; this.vy = 0; this.sol = true; this.mem = {}; this.tilt = this.roll = 0;
    this.model = d.modele; this.model.rotation.order = 'YXZ'; O.game.scene.add(this.model); this.camPos = new K.V3(); this.camDir = new K.V3(0, 0, -1); K.sieges[this.kind] = d.siege || { hide: true }; K.boutons[this.kind] = d.boutons || [null, null, null, null]; this.place();
  }
  var MP = Monture.prototype;
  Object.defineProperty(MP, 'speed', { get: function () { return abs(this.v) + (this.d.type === 'vol' && !this.sol ? .2 : 0); } });
  MP.fwd = OC.Bateau.prototype.fwd; MP.aimDir = OC.Bateau.prototype.aimDir;
  MP.place = function () { this.model.position.copy(this.pos); this.model.rotation.set(this.tilt, this.yaw, this.roll, 'YXZ'); };
  MP.reset = function () { var s = this.spawn; this.va(s.x, s.y, s.z, s.yaw); };
  MP.va = function (x, y, z, yaw) { this.pos.set(x, y, z); if (yaw != null) this.yaw = yaw; this.v = this.vy = 0; this.vel.set(0, 0, 0); this._snap = true; this.place(); };
  MP.camera = function (cam, dt) { OC.Bateau.prototype.camera.call(this, cam, dt); };
  MP.sous = function (x, z, y, haut) { var W = this.game.world, t = W.topAt(x, z, y + haut, y - 60) + 1; if (t < -900) t = this.O.h ? this.O.h(x, z) : y; return t; };
  MP.update = function (dt, inp, conduit) {
    var g = this.game, d = this.d, O = this.O, K = O.K, I = O.I, W = g.world, av = 0, tr = 0, sa = false, ba = false, p = this.pos, T = d.type; this.t += dt;
    if (conduit && I.mode === 'playing' && !E.cineEnCours) {
      av = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') ? 1 : 0); tr = (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0) - (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0); if (inp.stick && (inp.stick.x || inp.stick.y)) { av = -inp.stick.y; tr = -inp.stick.x; }
      sa = inp.down('Space'); ba = inp.down('ShiftLeft') || inp.down('ShiftRight') || inp.down('KeyC'); var M = K.reglages.sensitivity * (inp.locked ? 1 : 1.2); this.camYaw -= inp.mouse.dx * M; this.aimPitch = max(-.9, min(.5, this.aimPitch - inp.mouse.dy * M)); if (abs(inp.mouse.dx) < .5 && abs(av) > .1) this.camYaw *= Math.exp(-dt * .9);
      if (d.tir && inp.mouse.left && (this.cd || 0) <= 0) { this.cd = d.cdTir || .5; d.tir(this, O); }
    }
    this.cd = (this.cd || 0) - dt; if (this.force) { av = this.force.av || 0; tr = this.force.tr || 0; sa = this.force.sa; ba = this.force.ba; }
    var vmax = d.vitesse * (this.boost || 1), cible = av > 0 ? vmax * av : av < 0 ? -vmax * .3 : 0; if (d.auto && conduit) cible = vmax * (d.auto + (1 - d.auto) * max(0, av)); if (this.mouille) cible *= .45;
    this.v += Math.sign(cible - this.v) * min(abs(cible - this.v), (av ? d.accel || 9 : d.frein || 7) * dt); this.yawRate += (tr * (d.virage || 1.9) * (T === 'sol' ? min(1, .35 + abs(this.v) / 4) : 1) * (this.v < -.1 ? -1 : 1) - this.yawRate) * min(1, dt * 5); this.yaw += this.yawRate * dt;
    var fx = -sin(this.yaw), fz = -cos(this.yaw), vx = fx * this.v, vz = fz * this.v, nx = p.x + vx * dt, nz = p.z + vz * dt, L = d.long || 1, cy, h, i;
    if (T === 'sol') {
      var ok = true, pas = d.monte || 1.25; if (abs(this.v) > .05) { var s = this.v > 0 ? 1 : -1; h = this.sous(nx + fx * L * s, nz + fz * L * s, p.y, pas); if (h - p.y > pas || W.solid(nx + fx * L * s, max(h, p.y) + 1.3, nz + fz * L * s)) ok = false; if (ok && (W.solid(nx, p.y + 1.6, nz))) ok = false; if (ok) { p.x = nx; p.z = nz; } else { if (abs(this.v) > 6 && conduit && I.time > (this.choc || 0)) { this.choc = I.time + .6; g.effects.addShake(.15); g.audio.play('hit'); } this.v *= -.15; } }
      cy = this.sous(p.x, p.z, p.y, pas); this.mouille = false; if (W.isWater(p.x, cy + .3, p.z)) { for (i = 0; i < 12 && W.isWater(p.x, cy + i + .3, p.z); i++); if (i > 1) { cy += i - 1.1; this.mouille = true; } }
      if (sa && this.sol && d.saut) { this.vy = d.saut; this.sol = false; g.audio.play('jump'); } this.vy -= 24 * dt; p.y += this.vy * dt; if (p.y <= cy) { if (p.y < cy - .02 && this.vy < -14) g.effects.addShake(.1); p.y += (cy - p.y) * min(1, dt * 18); if (cy - p.y > 1) p.y = cy; this.vy = 0; this.sol = true; } else if (p.y - cy < .35 && this.vy <= 0) { p.y = cy; this.vy = 0; this.sol = true; } else this.sol = false;
      this.tilt += ((this.sol ? 0 : this.vy * .03) - this.tilt) * min(1, dt * 6);
    } else if (T === 'eau') {
      if (W.isWater(nx + fx * L, 22.5, nz + fz * L) && W.isWater(nx, 22.5, nz)) { p.x = nx; p.z = nz; } else { if (abs(this.v) > 3) { g.effects.addShake(.2); g.audio.play('hit'); } this.v *= -.3; } p.y = (d.flotte || 0) + 22.9 + sin(this.t * 1.5) * .06; this.roll = sin(this.t * 1.1) * .02 - this.yawRate * .06; if (abs(this.v) > 2 && alea() < dt * 10 && g.effects.puff) g.effects.puff(new K.V3(p.x - fx * L, 23, p.z - fz * L), { n: 1, color: 0xffffff, size: .4, grow: 1, life: .9, rise: .1, spread: .7, alpha: .6 });
    } else {
      cy = this.sous(p.x, p.z, p.y, 2); if (W.isWater(p.x, 22.5, p.z) && cy < 23) cy = 23; var mont = sa ? 1 : ba ? -1 : 0, vm = d.montee || 8; if (T === 'vol' && av > 0 && conduit && !this.force) mont += max(-1, min(1, (this.aimPitch + .12) * 1.6)); if (T === 'ballon') mont = sa ? 1 : -.45; if (!conduit && !this.force) mont = -1;
      this.vy += (mont * vm - this.vy) * min(1, dt * (T === 'ballon' ? .8 : 3)); var ny = p.y + this.vy * dt, hv = this.sous(nx + fx * L, nz + fz * L, p.y, 3); if (hv > p.y + .6) { if (hv - p.y < 14 && T === 'vol') { ny = p.y + 12 * dt; this.v *= .97; } else this.v *= .5; } else if (!W.solid(nx, p.y + 1.2, nz)) { p.x = nx; p.z = nz; } p.y = max(cy, min(d.plafond || 150, ny)); this.sol = p.y - cy < .3; if (this.sol && T === 'vol' && this.vy < 0) this.vy = 0;
      this.tilt += (max(-.45, min(.45, this.vy * .045)) * (T === 'vol' ? 1 : 0) - this.tilt) * min(1, dt * 4); this.roll += ((T === 'vol' ? this.yawRate * .3 : sin(this.t) * .03) - this.roll) * min(1, dt * 4);
    }
    this.vel.set(vx, this.vy, vz); this.place(); if (d.anim) d.anim(this, dt, conduit); else E.animer(this.model, this.t, abs(this.v), T === 'vol' && !this.sol, this.cd > 0 ? 1 : 0);
    if (conduit && T === 'sol' && this.sol && abs(this.v) > 5 && !d.moteur) { this.tr = (this.tr || 0) + dt * abs(this.v); if (this.tr > 3.2) { this.tr = 0; g.audio.play('land', { vol: .25, pitch: 1.3 }); } if (g.effects.puff && alea() < dt * 6) g.effects.puff(new K.V3(p.x - fx, p.y + .1, p.z - fz), { n: 1, color: 0xc8b48a, size: .25, grow: .6, life: .5, rise: .3, spread: .3, alpha: .5 }); }
    if (d.update) d.update(this, dt, inp, conduit, O);
    // une monture fidèle rejoint son cavalier
    if (d.fidele && !conduit && !this.force && this.mem.ami) { var P = g.player; if (!P.vehicle) { var q = P.pos, e = hyp(q.x - p.x, q.z - p.z); if (e > 60 && P.onGround) { var a = P.yaw + 2.6, X = q.x - sin(a) * 9, Z = q.z - cos(a) * 9, Y = W.topAt(X, Z, q.y + 3, q.y - 6) + 1; if (Y > 0 && !W.solid(X, Y + 1.2, Z) && !W.isWater(X, Y, Z)) this.va(X, Y, Z, dirVers({ x: X, z: Z }, q)); } } }
    if (conduit) { this.mem.ami = true; if (!this.dedans) { this.dedans = true; this.camYaw = 0; this._camInit = false; if (d.entre) d.entre(this, O); } } else if (this.dedans) { this.dedans = false; if (d.sort) d.sort(this, O); }
  };
  E.Monture = Monture;
  E.monture = function (O, d) { var b = new Monture(O, d); if (O.vehicule) O.vehicule(b); else O.game.vehicles.list.push(b); return b; };
  function crea(K, n, o) { return E.creature(K, CR[n](o || {})); }
  E.crea = crea;
  // LA VOITURE À REMONTER LE TEMPS (dessin à nous) : un petit cabriolet doré et bleu nuit, une grande horloge à l'arrière, deux bobines qui s'allument
  E.mTempo = function (K, casse) {
    var g = new K.Group(), b = 0x24418a, o = 0xd9a521, n = 0x23262e, L = [['b', 1.7, .42, 3.5, 0, .72, 0, b], ['b', 1.5, .22, 1.25, 0, 1.02, -1.05, b], ['s', .75, .16, .7, 0, 1.12, -1.1, b], ['b', 1.74, .1, 3.54, 0, .56, 0, o], ['b', 1.6, .5, .9, 0, 1.08, 1.15, b], ['b', 1.3, .12, 1.1, 0, .94, .1, 0x7a2a22], ['b', 1.3, .55, .16, 0, 1.25, .62, 0x7a2a22], ['b', 1.5, .06, .07, 0, 1.62, -.42, o], ['b', .06, .55, .07, -.73, 1.36, -.42, o], ['b', .06, .55, .07, .73, 1.36, -.42, o], ['c', .16, .16, .12, -.56, .86, -1.78, 0xfff2b0, PI / 2], ['c', .16, .16, .12, .56, .86, -1.78, 0xfff2b0, PI / 2], ['b', .7, .26, .06, 0, .82, -1.76, o], ['b', 1.8, .12, .16, 0, .5, -1.84, o], ['b', 1.8, .12, .16, 0, .5, 1.84, o], ['c', .62, .62, .16, 0, 1.55, 1.5, o, PI / 2, 0, 0, 22], ['c', .53, .53, .2, 0, 1.55, 1.5, 0xfdf6e0, PI / 2, 0, 0, 22], ['c', .17, .17, .8, -.62, 1.5, 1.15, 0x8a5c32], ['c', .17, .17, .8, .62, 1.5, 1.15, 0x8a5c32], ['c', .1, .14, .7, -.5, .6, 1.95, n, PI / 2], ['c', .1, .14, .7, .5, .6, 1.95, n, PI / 2], ['c', .2, .2, .04, -.35, 1.3, -.3, n, 1.1]], i;
    for (i = 0; i < 4; i++) L.push(['c', .21, .21, .05, -.62, 1.22 + i * .18, 1.15, 0xff9a3a], ['c', .21, .21, .05, .62, 1.22 + i * .18, 1.15, 0xff9a3a]); for (i = 0; i < 12; i++) L.push(['b', .05, .1, .03, sin(i / 12 * TAU) * .43, 1.55 + cos(i / 12 * TAU) * .43, 1.62, n]); g.add(E.maille(K, L));
    var u = g.userData.tempo = { roues: [], aig: [], bob: [] }; [[-.86, -1.12], [.86, -1.12], [-.86, 1.12], [.86, 1.12]].forEach(function (q) { var w = E.maille(K, [['c', .4, .4, .26, 0, 0, 0, n, 0, 0, PI / 2, 18], ['c', .25, .25, .28, 0, 0, 0, o, 0, 0, PI / 2, 14], ['b', .3, .5, .07, 0, 0, 0, 0xf0ece0], ['b', .3, .07, .5, 0, 0, 0, 0xf0ece0]]); w.position.set(q[0], .4, q[1]); if (casse && q[0] < 0 && q[1] < 0) { w.position.set(-1.7, .16, -1.6); w.rotation.z = 1.4; } g.add(w); u.roues.push(w); });
    if (!casse) [.36, .24].forEach(function (l, k) { var a = new K.Group(); a.add(E.maille(K, [['b', .06, l, .03, 0, l / 2, 0, k ? 0xb0242a : n]])); a.position.set(0, 1.55, 1.64); g.add(a); u.aig.push(a); });
    [-.62, .62].forEach(function (x) { var m = new K.Mesh(new K.Sphere(.2, 12, 10), new K.Basic({ color: 0x7fe0ff, transparent: true, opacity: .85 })); m.position.set(x, 2, 1.15); g.add(m); u.bob.push(m); }); return g;
  };
  function animTempo(b, dt) { var u = b.model.userData.tempo, k = min(1, abs(b.v) / 30); u.roues.forEach(function (w) { w.rotation.x -= b.v * dt / .4; }); u.aig.forEach(function (a, i) { a.rotation.z -= dt * (i ? .4 : 2.4) * (1 + k * 14); }); u.bob.forEach(function (m, i) { m.scale.setScalar(.8 + k * .7 + sin(b.t * (8 + k * 30) + i) * .12); m.material.opacity = .55 + k * .4; }); if (k > .55 && b.O.game.effects.puff && alea() < dt * 40 * k) { var s = alea() < .5 ? -.8 : .8, c = cos(b.yaw), z = sin(b.yaw); b.O.game.effects.puff(new b.O.K.V3(b.pos.x + c * s + z * 2.1, b.pos.y + .25, b.pos.z - z * s + c * 2.1), { n: 1, color: k > .85 ? 0x7fe0ff : 0xff9a2a, size: .35, grow: .7, life: .6, rise: 1, spread: .1, alpha: .9, additive: true }); } }
  E.MONTURES = {
    tempo: function (O, o) { return E.monture(O, Object.assign({ kind: 'tempo', nom: 'la voiture du temps', modele: E.mTempo(O.K), type: 'sol', moteur: true, vitesse: 37, accel: 13, frein: 16, virage: 1.5, monte: 1.6, siege: { x: 0, y: .82, z: .12 }, cam: { d: 8.5, h: 2.8 }, long: 1.9, rayon: 1.7, enterR: 4.6, exitOff: 2.2, armure: .3, boutons: [null, 'Époque', 'Frein', null], anim: animTempo }, o)); },
    ptera: function (O, o) { var m = crea(O.K, 'ptera'); m.scale.setScalar(2); return E.monture(O, Object.assign({ kind: 'ptera', nom: 'Flèche', modele: m, type: 'vol', vitesse: 27, accel: 16, virage: 2, montee: 14, siege: { x: 0, y: 2.5, z: 0 }, cam: { d: 11, h: 3.2 }, boutons: [null, 'Monter', 'Descendre', null], enterR: 5.5, exitOff: 2.6, long: 1.6 }, o)); },
    cheval: function (O, o) { return E.monture(O, Object.assign({ kind: 'cheval', nom: 'ton cheval', modele: crea(O.K, 'cheval', o), type: 'sol', vitesse: 15, accel: 10, saut: 9.5, virage: 2.3, siege: { x: 0, y: 1.62, z: .05 }, cam: { d: 8, h: 2.6 }, boutons: [null, 'Sauter', null, null], fidele: true, long: 1.1 }, o)); },
    dragon: function (O, o) { return E.monture(O, Object.assign({ kind: 'dragon', nom: 'ton dragon', modele: crea(O.K, 'dragon', o), type: 'vol', vitesse: 24, accel: 12, virage: 1.7, montee: 11, siege: { x: 0, y: 2.25, z: -.1 }, cam: { d: 12, h: 3.6 }, boutons: ['Feu', 'Monter', 'Descendre', null], fidele: true, enterR: 5.5, exitOff: 3, long: 2, cdTir: .28, tir: function (b, O) { var a = b.aimDir(), p = b.pos; O.tir({ x: p.x - sin(b.yaw) * 3, y: p.y + 2.6, z: p.z - cos(b.yaw) * 3, dx: a.x, dy: a.y + .04, dz: a.z, vitesse: 46, dmg: 34, taille: .5, couleur: 0xff7a2a, zone: 3.4, vie: 2.2 }); O.son('whoosh', { vol: .5 }); } }, o)); },
    aigle: function (O, o) { return E.monture(O, Object.assign({ kind: 'aigle', nom: 'ton aigle géant', modele: crea(O.K, 'aigle', o), type: 'vol', vitesse: 27, accel: 13, virage: 1.9, montee: 12, siege: { x: 0, y: 1.95, z: -.1 }, cam: { d: 10, h: 3 }, boutons: ['Serres', 'Monter', 'Descendre', null], fidele: true, enterR: 5, exitOff: 2.6, long: 1.6, cdTir: .35, tir: function (b, O) { var a = b.aimDir(), p = b.pos; O.tir({ x: p.x, y: p.y + .4, z: p.z, dx: a.x, dy: a.y - .02, dz: a.z, vitesse: 60, dmg: 26, taille: .22, couleur: 0xffffff, vie: 1.6 }); O.son('flap', { vol: .5 }); } }, o)); },
    ballon: function (O, o) { var K = O.K, g = new K.Group(), c1 = (o && o.c1) || 0xd23b3b, c2 = (o && o.c2) || 0xffd34d, L = [], i, a; for (i = 0; i < 10; i++) { a = i / 10 * TAU; L.push(['s', 1.05, 3.1, 1.05, cos(a) * 1.75, 7.4, sin(a) * 1.75, i % 2 ? c1 : c2]); } L.push(['c', 1.1, .7, 1, 0, 4.2, 0, c1], ['s', 2.2, 1.6, 2.2, 0, 9.2, 0, c1]); [[-.8, -.8], [.8, -.8], [-.8, .8], [.8, .8]].forEach(function (q) { L.push(['c', .03, .03, 3, q[0], 2.6, q[1], 0x6b4a2a]); }); L.push(['b', 2, .12, 2, 0, .1, 0, 0x8a5c32], ['b', 2, 1, .12, 0, .6, -.95, 0xa9773f], ['b', 2, 1, .12, 0, .6, .95, 0xa9773f], ['b', .12, 1, 2, -.95, .6, 0, 0xa9773f], ['b', .12, 1, 2, .95, .6, 0, 0xa9773f], ['b', 2.1, .12, .2, 0, 1.12, -.95, 0x5a3a1e], ['b', 2.1, .12, .2, 0, 1.12, .95, 0x5a3a1e], ['c', .2, .25, .3, 0, 3.1, 0, 0x4a4f5a]); g.add(E.maille(K, L)); var f = K.fire && 0; void f;
      return E.monture(O, Object.assign({ kind: 'ballon', nom: 'la montgolfière', modele: g, type: 'ballon', vitesse: 11, accel: 4, frein: 2, virage: 1.1, montee: 6, siege: { x: 0, y: .16, z: 0, stand: true }, cam: { d: 16, h: 5 }, boutons: [null, 'Chauffer', null, null], enterR: 4, exitOff: 2.4, long: 1.2, anim: function (b, dt, c) { if (c && b.vy > 1 && b.O.game.effects.puff && alea() < dt * 20) b.O.game.effects.puff(new K.V3(b.pos.x, b.pos.y + 3.6, b.pos.z), { n: 1, color: 0xff9a2a, size: .4, grow: .5, life: .3, rise: 3, spread: .1, alpha: .9, additive: true }); } }, o)); },
    char: function (O, o) { var K = O.K, g = new K.Group(), c = (o && o.c) || 0xb0242a, ch = [crea(K, 'cheval', { c: o.cc || 0xf0ece0, crin: 0xc8c0b0, selle: c }), crea(K, 'cheval', { c: o.cc || 0xf0ece0, crin: 0xc8c0b0, selle: c })]; ch[0].position.set(-.62, 0, -2.3); ch[1].position.set(.62, 0, -2.3); g.add(ch[0], ch[1]); g.add(E.maille(K, [['b', 1.5, .1, 1.3, 0, .62, .3, 0x8a5c32], ['b', 1.5, .8, .1, 0, 1.05, -.35, c], ['b', .1, .6, 1.1, -.72, .95, .15, c], ['b', .1, .6, 1.1, .72, .95, .15, c], ['b', 1.56, .08, .14, 0, 1.46, -.35, 0xffd34d], ['b', .08, .08, 2.4, 0, .75, -1.4, 0x6b4a2a], ['s', .16, .16, .06, 0, 1.08, -.42, 0xffd34d]])); var r = []; [-.9, .9].forEach(function (x) { var w = E.maille(K, [['c', .62, .62, .1, 0, 0, 0, 0x5a3a1e, 0, 0, PI / 2, 16], ['c', .48, .48, .11, 0, 0, 0, c, 0, 0, PI / 2, 16], ['b', .13, 1.1, .1, 0, 0, 0, 0xffd34d], ['b', .13, .1, 1.1, 0, 0, 0, 0xffd34d]]); w.position.set(x, .62, .35); g.add(w); r.push(w); });
      return E.monture(O, Object.assign({ kind: 'char', nom: 'ton char', modele: g, type: 'sol', vitesse: 19, accel: 9, virage: 1.7, siege: { x: 0, y: .7, z: .35, stand: true }, cam: { d: 10, h: 3 }, long: 2.6, rayon: 1.8, enterR: 4.5, exitOff: 2.2, anim: function (b, dt) { ch.forEach(function (q, i) { E.animer(q, b.t + i * .13, abs(b.v), false, 0); }); r.forEach(function (w) { w.rotation.x -= b.v * dt / .62; }); } }, o)); },
    galere: function (O, o) { var K = O.K, g = new K.Group(), c = (o && o.c) || 0xb0242a, L = [['b', 3, 1.3, 11, 0, .5, 0, 0x7a5230], ['b', 3.3, .25, 11.6, 0, 1.2, 0, 0x5a3a1e], ['b', 2.2, 1.2, 2.4, 0, .6, -6.2, 0x7a5230], ['c', .12, .3, 2, 0, .1, -8, 0xc9a04a, PI / 2], ['b', 1.6, 1.6, 1.4, 0, 1.6, 6, 0x7a5230], ['c', .14, .16, 6, 0, 4, .5, 0x6b4a2a], ['b', 4.6, 3, .1, 0, 5, .4, c], ['b', 4.6, .5, .12, 0, 5, .4, 0xffd34d], ['c', .08, .08, 5, 0, 6.5, .5, 0x6b4a2a, 0, 0, PI / 2], ['s', .3, .3, .1, -.8, 1, -7, 0xffffff], ['s', .3, .3, .1, .8, 1, -7, 0xffffff]], av = []; g.add(E.maille(K, L)); [-1, 1].forEach(function (s) { var R = []; for (var i = 0; i < 7; i++) R.push(['c', .05, .05, 3.4, s * 1.5, -.35, -4 + i * 1.3, 0x9a7040, 0, 0, s * 1.15], ['b', .8, .06, .28, s * 3, -1.05, -4 + i * 1.3, 0x9a7040, 0, 0, s * -.4]); var m = E.maille(K, R); m.position.set(s * 1.4, 1, 0); g.add(m); av.push(m); });
      return E.monture(O, Object.assign({ kind: 'galere', nom: 'ta galère', modele: g, type: 'eau', vitesse: 14, accel: 5, virage: .95, siege: { x: 0, y: 2.4, z: 5.9, stand: true }, cam: { d: 18, h: 6 }, boutons: ['Catapulte', null, null, null], enterR: 8, exitOff: 3.6, long: 6, rayon: 4, cdTir: .9, tir: function (b, O) { var a = b.aimDir(), p = b.pos; O.tir({ x: p.x + a.x * 3, y: p.y + 3, z: p.z + a.z * 3, dx: a.x, dy: a.y + .3, dz: a.z, vitesse: 40, dmg: 80, taille: .5, couleur: 0x5a5048, gravite: 14, zone: 5, vie: 4 }); O.son('cannon', { vol: .6 }); }, anim: function (b) { av.forEach(function (m, i) { m.rotation.y = sin(b.t * 3) * .25 * min(1, abs(b.v) / 3) * (i ? -1 : 1); m.rotation.z = cos(b.t * 3) * .1 * (i ? -1 : 1); }); } }, o)); }
  };

  /* =====================================================================================
     6. LES CINÉMATIQUES : E.cine(O, [{ de, a, vise, vise2, d, txt, qui, titre, son, f, effet, flash, secousse, fov, monde }], fin).
        de, a, vise, vise2 : [x, y, z] ou fonction(k). Jouées par l'outil commun jouer/cine.js (outils/CINEMATIQUES.md).
        Les f sont toujours toutes appelées, même si l'enfant passe la scène.
     ===================================================================================== */
  E.cineEnCours = false; var cineN = 0;
  function pt(p, q) { return typeof p === 'function' ? p : p || q; }
  E.eclair = function (n) { if (window.MCCine && window.MCCine.flash) window.MCCine.flash(0xffffff, min(1, n || 1), n > 1 ? 1.4 : .5); };
  E.cine = function (O, plans, fin) {
    var CI = window.MCCine, faits = [], moi = ++cineN; function faire(i) { if (faits[i]) return; faits[i] = 1; if (plans[i].f) try { plans[i].f(O); } catch (e) { console.error('cine', e); } }
    function finir() { (O.figurants || []).forEach(function (g) { O.racine.remove(g); }); O.figurants = []; plans.forEach(function (q, i) { faire(i); }); if (moi === cineN) E.cineEnCours = false; if ((O.monde || null) !== (MM._.cour || null)) return; if (fin) try { fin(O); } catch (e) { console.error('cine fin', e); } }
    if (O.finDire) O.finDire(); if (!CI || !CI.jouer) { finir(); return; } E.cineEnCours = true;
    CI.jouer({ id: 'epoque', priorite: true, monde: 1, fin: finir, plans: plans.map(function (q, i) {
      return { de: { p: q.de, l: q.vise, f: q.fov || 50 }, a: { p: pt(q.a, q.de), l: pt(q.vise2, q.vise), f: q.fov2 || q.fov || 50 }, duree: q.d || 3, doux: q.doux, texte: q.txt, qui: q.qui, titre: q.titre, titreA: q.titreA, effet: q.effet, monde: q.monde, fonduE: q.fonduE, versJeu: i === plans.length - 1 && q.versJeu !== 0 ? min(.8, (q.d || 3) / 3) : 0, image: q.image,
        debut: function (S) { faire(i); if (q.son) (/^(boum|souffle|monte|foudre|siffle|magie|coeur)$/.test(q.son) ? CI.son : O.son.bind(O))(q.son); if (q.flash) E.eclair(q.flash); if (q.secousse) O.game.effects.addShake(q.secousse); if (q.fx) q.fx(CI.FX, S); } };
    }) });
  };
  E.arreterCine = function () { cineN++; E.cineEnCours = false; };

  /* =====================================================================================
     7. LE MOTEUR DE MISSIONS. Une étape = { t: type, txt, ... }. Types :
        parler { a: perso, dit: 'phrase|phrase' }          aller { x, z, r, y }              cine { plans(O, Q) }
        prendre { objets: [[x, z, y]], nom, modele(K), n }  battre { ennemis: [[espece, x, z, n, r]], vagues, allies, guerre }
        faire { points: [[x, z, y]], e: 'texte du bouton', ordre, n, fait(i, O, Q) }          monter { sur: 'cheval' }
        course { pts: [[x, z, y]], temps, r, sur, tour }    proteger { x, z, vagues: [[...]], hp, nom, allies }
        discret { x, z, r, gardes: [[espece, [[x, z], ...]]], depart: [x, z] }                boss { espece, x, z, ... }
        suivre { qui: modele, pts, vit, nom, attaques }
     ===================================================================================== */
  E.quetes = function (id, def) {
    var S = [], M = def.missions; M.forEach(function (m, mi) { m.debut = S.length; m.etapes.forEach(function (s, i) { s.m = mi; s.i = i; s.k = S.length; s.id = s.id || 'e' + s.k; S.push(s); }); }); def.S = S;
    var R = def.relief, Q = { def: def, S: S, id: id, cur: -1, R: null }; E.mondes[id] = Q;
    Q.numero = function (sid) { for (var i = 0; i < S.length; i++) if (S[i].id === sid) return i; return 1e9; };
    var mod = Q.mod = { id: 'quetes', etat: function () { return { k: 0, n: {}, g: {}, best: 0 }; } };
    function y(p) { return p[2] == null ? R.h(p[0], p[1]) : p[2]; }
    Object.defineProperty(Q, 's', { get: function () { return mod.s; } });

    mod.init = function (O) {
      Q.O = O; O.h = R.h; O.Q = Q; O.tempo = null; O.allies = []; O.troupes = {}; O.passants = []; O.betes = []; O.fuyards = []; O.colonnes = []; O.montures = {}; O.persos = {}; Q.cur = -1; Q.R = null; Q.vivants = []; E.arreterCine();
      var K = O.K, n; for (n in def.persos) (function (id2, d) { var p = O.persos[id2] = O.pnj({ id: id2, nom: d.nom, ico: d.ico, col: d.col, look: d.look, modele: d.modele ? d.modele(K) : d.tenue ? E.perso(K, d.tenue) : null, x: d.x, y: d.y == null ? R.h(d.x, d.z) : d.y, z: d.z, yaw: d.yaw || 0, pitch: d.pitch, parler: function (q) { causer(id2, q); }, marque: function () { var e = S[mod.s.k]; return e && e.t === 'parler' && e.a === id2 ? '!' : null; } }); p.base = d; })(n, def.persos[n]);
      Q.rayon = K.beam(0xffd34d, 60, .5); O.racine.add(Q.rayon); Q.rayon.visible = false; reprendre(O); if (def.init) def.init(O, Q); if (def.retour && E.tempo) O.tempo = E.tempo(O, { x: def.retour[0], z: def.retour[1], yaw: def.retour[2] || 0, epoque: 'iles' });
    };
    mod.sync = function (O) { if (!Q.O || Q.O !== O) return; if (Q.cur !== mod.s.k) { sortir(); entrer(); } portes(O); };
    mod.arrive = function (O, premiere) { if (def.arrive) def.arrive(O, premiere, Q); };
    mod.fin = function () { if (Q.O) sprintDoigt(Q.O, true); E.arreterCine(); sortir(); Q.O = null; };
    mod.ko = function (O) { if (Q.R && Q.R.ko) Q.R.ko(); if (def.ko) def.ko(O, Q); };

    // sur téléphone, il n'y a pas de touche pour sprinter : le rond poussé à fond fait courir (les époques sont grandes, et les dinosaures vont vite)
    function sprintDoigt(O, stop) { var i = O.game.input, t = i.stick, c = !stop && i.touchMode && t && !O.game.player.vehicle && t.x * t.x + t.y * t.y > .72; if (c) { i.keys.add('ShiftLeft'); Q.doigt = 1; } else if (Q.doigt) { i.keys.delete('ShiftLeft'); Q.doigt = 0; } }
    // ---- les blocs qui changent avec l'histoire : { si: id d'étape (finie), b: [x0,y0,z0,x1,y1,z1], id: bloc } ----
    function portes(O) { (def.portes || []).forEach(function (q) { if (mod.s.k <= Q.numero(q.si)) return; var b = q.b, col = MM._.cour && MM._.cour.terrain.col.get((b[0] >> 5) + ',' + (b[2] >> 5)); if (!col || !col.pret) return; var v = q.id ? O.v[q.id] : 0; if (O.W.get(b[0], b[1], b[2]) === v && O.W.get(b[3], b[4], b[5]) === v) return; var L = []; for (var X = b[0]; X <= b[3]; X++) for (var Y = b[1]; Y <= b[4]; Y++) for (var Z = b[2]; Z <= b[5]; Z++) L.push([X, Y, Z]); O.blocs(L, v); }); }
    function placer() { var O = Q.O, k = mod.s.k, n, i, pl = {}; for (i = 0; i <= k && i < S.length; i++) if (S[i].place) for (n in S[i].place) pl[n] = S[i].place[n]; for (n in O.persos) { var p = O.persos[n], d = p.base, q = pl[n]; if (q === undefined) q = d.cache ? null : [d.x, d.z, d.y, d.yaw]; p.visible = !!q; if (q) { p.va(q[0], q[2] == null ? R.h(q[0], q[1]) : q[2], q[1]); p.yaw0 = q[3] == null ? p.yaw0 : q[3]; } else p.va(0, -50, 0); } }
    // les montures : def.montures = { cheval: { des: 'id de l'étape où elle apparaît', x, z, y, yaw, f: 'cheval', o: {...} } } ; ensuite elles suivent le joueur partout
    function montures(O) { for (var n in def.montures || {}) { var q = def.montures[n], k0 = Q.numero(q.des); if (mod.s.k < k0 || O.montures[n] || q.jusque && mod.s.k > Q.numero(q.jusque)) continue; var p = O.game.player.pos, suite = mod.s.k > k0 && !q.fixe, x = q.x, z = q.z, y2 = q.y == null ? R.h(x, z) : q.y; if (suite && hyp(p.x, p.z) > 1) { x = p.x + 7; z = p.z + 5; y2 = R.h(x, z); } var m = O.montures[n] = E.MONTURES[q.f || n](O, Object.assign({ x: x, y: y2, z: z, yaw: q.yaw || 0 }, q.o)); if (suite) m.mem.ami = true; } }
    function causer(id2, p) {
      var e = S[mod.s.k]; if (e && e.t === 'parler' && e.a === id2) { var L = e.dit.split('|'), r = Q.R; r.n = r.n || 0; p.dire(L[r.n]); r.n++; r.auto = L[r.n - 1].length * .07 + 1.6; if (r.n >= L.length) { r.n = 0; suivant(e.k); } return; }
      var b = p.base.bla; if (b) { p.bi = ((p.bi || 0) + 1) % b.length; p.dire(b[p.bi]); } else p.dire('Bonne chance, ' + (def.titre || 'voyageur') + ' !');
    }
    // ---- passer à la suite : le numéro ne fait que grandir ----
    function suivant(k) {
      if (mod.s.k !== k) return; var O = Q.O, e = S[k], m = M[e.m], der = e.i === m.etapes.length - 1; mod.s.k = k + 1; if (e.fin) try { e.fin(O, Q); } catch (er) { console.error('étape', er); }
      if (der) { O.bravo({ title: 'MISSION RÉUSSIE !', text: (m.ico || '⭐') + ' ' + m.titre + (m.bravo ? ' : ' + m.bravo : ''), color: def.couleur }, m.pieces || 150, m.titre); if (m.arme) O.game.later(2.5, function () { E.donner(O, m.arme); }); if (m.gain) m.gain(O, Q); if (e.m === M.length - 1 && def.fin) def.fin(O, Q); }
      else { O.son('correct'); O.eclat(O.game.player.pos.x, O.game.player.pos.y + 1.5, O.game.player.pos.z, [0xffe066, 0xffffff], 12); O.sync(); O.sauver(); }
    }
    /* À DEUX (Mode Duo) : les deux joueurs avancent dans la même histoire. L'invité prend l'avancement de l'hôte pendant la visite (le sien est gardé dans s.mien
       et rendu à la fin), puis l'avancement ne fait que grandir : la première étape finie par l'un est finie pour les deux, avec les récompenses, et les coups
       donnés au boss s'ajoutent. Chacun a ses propres petits ennemis. */
    function copie(a) { return JSON.parse(JSON.stringify(a)); }
    function reprendre(O) { var s = mod.s, m = s.mien, d = O.game.duo; if (!m || d && d.etat().etat === 'jeu') return; var k = m.dep <= m.k ? max(m.k, s.k) : m.k; if (k === m.k) { s.n = m.n; } for (var g in m.g) s.g[g] = m.g[g]; s.k = k; delete s.mien; }
    Q.recu = function (d, role) {
      var O = Q.O, s = mod.s, n, i; if (!O || !d || typeof d.k !== 'number' || d.k < 0 || d.k > S.length || d.k % 1) return; if (role === 'i' && !s.mien) { s.mien = { k: s.k, n: copie(s.n), g: copie(s.g), dep: d.k }; s.k = d.k; s.n = {}; O.toast('👥 Vous jouez la même histoire ! Ta partie à toi est bien gardée', '#9fe8ff', true); }
      if (d.g && typeof d.g === 'object') for (n in d.g) if (/^[a-z0-9_-]{1,24}$/i.test(n) && d.g[n]) s.g[n] = s.g[n] || 1; if (d.n && typeof d.n === 'object') for (n in d.n) if (/^[of]\d{1,3}$/.test(n) && Array.isArray(d.n[n]) && +n.slice(1) === s.k && !(S[s.k] || {}).ordre && !(S[s.k] || {}).piege) { var L = s.n[n] = s.n[n] || []; for (i = 0; i < min(40, d.n[n].length); i++) if (typeof d.n[n][i] === 'number' && L.indexOf(d.n[n][i]) < 0) L.push(d.n[n][i]); }
      if (d.k > s.k) { if (d.k - s.k > 3) s.k = d.k; else while (s.k < d.k) suivant(s.k, true); }
      else if (d.k === s.k && d.b > 0 && d.b < 1 && Q.R && Q.R.b && !Q.R.b.dead) Q.R.b.hp = min(Q.R.b.hp, max(1, Q.R.b.hpMax * d.b)); O.sync();
    };
    function duo(O, dt) { var d = O.game.duo; if (!d || !d.partager) return; Q.dt = (Q.dt || 0) - dt; if (Q.dt > 0) return; Q.dt = .5; var e = d.etat(); if (e.etat !== 'jeu') { if (mod.s.mien) { reprendre(O); O.sync(); O.sauver(); } return; } if (!d.amis().some(function (a) { return a.monde === id; }) || e.role === 'i' && !mod.s.mien && !Q.vuHote) { if (e.role === 'i') Q.vuHote = 0; return; } var b = Q.R && Q.R.b, n = {}, c; for (c in mod.s.n) if (+c.slice(1) === mod.s.k) n[c] = mod.s.n[c]; d.partager(id, { k: mod.s.k, n: n, g: mod.s.g, b: b && !b.dead ? b.hp / b.hpMax : 0 }); }
    Q.suivant = suivant; Q.aller = function (k) { mod.s.k = k; Q.O.sync(); };
    function sortir() { var r = Q.R, O = Q.O; Q.R = null; if (!r || !O) return; if (r.sortir) try { r.sortir(); } catch (e) { } O.bandeau(''); r.enn.forEach(function (e) { if (!e.dead) { if (e.u) O.troupes[e.S.id].enleve(e.u); e.die(true); } }); r.allies.forEach(function (a) { E.renvoyer(O, a); }); r.objs.forEach(function (o) { O.racine.remove(o); }); O.objets = O.objets.filter(function (o) { return !o.etape; }); O.K.emit('hud:boss', { hide: true }); if (O.game.enemies.boss && O.game.enemies.boss.camp) O.game.enemies.boss = null; }
    function entrer() {
      var O = Q.O, k = mod.s.k, e = S[k]; Q.cur = k; placer(); if (!e) return; var r = Q.R = { e: e, t: 0, enn: [], allies: [], objs: [], n: 0 }; montures(O); O.repere = e.repere ? { x: e.repere[0], z: e.repere[1], y: e.repere[2] } : def.repere ? def.repere(O, e, Q) : null; if (e.i === 0) { var m = M[e.m]; if (m.duo && O.game.duo && O.game.duo.ami) O.toast('👥 Ensemble : ' + m.duo.join(' · '), '#9fe8ff', true); } if (TYPES[e.t]) TYPES[e.t](e, r, O); else console.warn('type', e.t); if (e.debut) try { e.debut(O, Q, r); } catch (er) { console.error('étape', er); }
    }
    function ajout(r, g, x, yy, z) { g.position.set(x, yy, z); Q.O.racine.add(g); r.objs.push(g); return g; }
    function cible(r, p, rr) { r.cible = { x: p[0], y: y(p), z: p[1] }; r.rr = rr; }
    function pres(p, d, h) { return Q.O.pres(p[0], y(p), p[1], d, h || 5); }
    function lacher(L, r, o) { L.forEach(function (q) { var n = q[3] || 1; for (var i = 0; i < n; i++) { var a = i / n * TAU + .5, d = n > 1 ? (q[4] || 3 + n * .3) * (.5 + .5 * h2(i, n)) : 0, e = E.ennemi(Q.O, q[0], q[1] + cos(a) * d, q[2] + sin(a) * d, Object.assign({ y: q[5] }, o || {})); if (e) r.enn.push(e); } }); }
    function vivants(r) { r.enn = r.enn.filter(function (e) { return !e.dead; }); return r.enn.length; }
    function allier(e, r) { (e.allies || []).forEach(function (q) { for (var i = 0; i < q[3]; i++) { var a = E.allie(Q.O, q[0], q[1] + (i % 6 - 2.5) * 1.7, q[2] + bas(i / 6) * 1.8, { yaw: q[4] || 0, but: e.butAllies ? { x: e.butAllies[0], z: e.butAllies[1] } : null }); r.allies.push(a); } }); }
    Q.lacher = lacher;

    var TYPES = Q.TYPES = {
      parler: function (e, r, O) { r.maj = function () { var p = O.persos[e.a]; r.cible = { x: p.x, y: p.y, z: p.z }; r.sansRayon = O.dist(p.x, p.z) < 8; if (r.n > 0) { r.auto -= r.dt; if (r.auto <= 0 && O.dist(p.x, p.z) < 10) causer(e.a, p); } }; },
      aller: function (e, r) { cible(r, [e.x, e.z, e.y], e.r || 6); r.maj = function () { if (pres([e.x, e.z, e.y], e.r || 6, e.haut || 9)) suivant(e.k); }; },
      cine: function (e, r, O) { r.maj = function () { if (r.lance || E.cineEnCours) return; r.lance = 1; E.cine(O, e.plans(O, Q), function () { suivant(e.k); }); }; r.cible = null; },
      monter: function (e, r, O) { r.maj = function () { var v = O.montures[e.sur]; if (v) r.cible = { x: v.pos.x, y: v.pos.y + 1, z: v.pos.z }; var w = O.game.player.vehicle; if (w && w.kind === e.sur) suivant(e.k); }; },
      prendre: function (e, r, O) {
        var L = e.objets, N = e.n || L.length, pris = mod.s.n['o' + e.k] || (mod.s.n['o' + e.k] = []), objs = [];
        L.forEach(function (p, i) { if (pris.indexOf(i) >= 0) return; var o = O.objet({ modele: e.modele ? e.modele(O.K, i) : E.maille(O.K, [['s', .3, .3, .3, 0, 0, 0, 0xffd34d]]), x: p[0], y: y(p), z: p[1], rayon: e.rayon || 2.2, haut: e.haut || 3.2, couleur: e.couleur || def.couleurN || 0xffd34d, faisceau: !e.cache, visible: function () { return mod.s.k === e.k && (mod.s.n['o' + e.k] || []).indexOf(i) < 0; }, pris: function () { var P = mod.s.n['o' + e.k]; if (P.indexOf(i) < 0) P.push(i); if (e.fait) e.fait(i, O, Q); if (P.length < N) O.toast((e.ico || '✨') + ' ' + P.length + ' / ' + N + ' ' + (e.nom || ''), '#ffe066', true); else suivant(e.k); } }); o.etape = true; objs.push(o); r.objs.push(o.g); });
        r.maj = function () { var P = mod.s.n['o' + e.k] || [], d = 1e9; if (P.length >= N) return suivant(e.k); r.txt = P.length + ' / ' + N; L.forEach(function (p, i) { if (P.indexOf(i) >= 0) return; var q = O.dist(p[0], p[1]); if (q < d) { d = q; r.cible = { x: p[0], y: y(p), z: p[1] }; } }); r.sansRayon = true; if (e.gardes && !r.g) { if (d < 60) { r.g = 1; lacher(e.gardes, r); } } };
      },
      faire: function (e, r, O) {
        var L = e.points, fait = mod.s.n['f' + e.k] || (mod.s.n['f' + e.k] = []), mod3 = []; L.forEach(function (p, i) { if (e.modele) mod3[i] = ajout(r, e.modele(O.K, i), p[0], y(p), p[1]); });
        r.maj = function (dt) { var F = mod.s.n['f' + e.k] || [], d = 1e9, b = -1; r.fig = mod3; r.pres = false; if (e.anime) e.anime(r, dt, F, O); var N = e.piege ? e.piege.length : L.length; if (F.length >= N) return suivant(e.k); r.txt = N > 1 ? F.length + ' / ' + N : ''; if (e.gardes && !r.g && O.dist(L[0][0], L[0][1]) < 55) { r.g = 1; lacher(e.gardes, r); }
          L.forEach(function (p, i) { if (F.indexOf(i) >= 0 || e.ordre && i !== F.length && !e.piege) return; var q = O.dist(p[0], p[1]); if (q < d) { d = q; b = i; } }); if (b < 0) return; if (!e.piege) r.cible = { x: L[b][0], y: y(L[b]), z: L[b][1] }; else r.cible = { x: L[0][0], y: y(L[0]), z: L[0][1] }; r.sansRayon = d < 6; r.pres = d < (e.rayon || 2.8) + .4;
          if (d < (e.rayon || 2.8) && abs(O.game.player.pos.y - y(L[b])) < 4 && O.pressE(e.e || 'activer')) { if (F.indexOf(b) >= 0) return; if (e.piege && b !== e.piege[F.length]) { O.son('wrong'); O.toast(e.rate || '❌ Pas dans cet ordre ! On recommence', '#ff9a8a', true); F.length = 0; return; } F.push(b); O.son(e.son || 'click'); O.eclat(L[b][0], y(L[b]) + 1, L[b][1], [0xffe066, 0xffffff], 16); if (e.fait) e.fait(b, O, Q, r); if (F.length >= N) suivant(e.k); } };
      },
      battre: function (e, r, O) {
        var V = e.vagues || [e.ennemis], p0 = e.centre || [V[0][0][1], V[0][0][2]]; cible(r, p0, 0); allier(e, r);
        r.maj = function () { var n = vivants(r); if (!r.la) { if (O.dist(p0[0], p0[1]) < (e.decl || 48)) { r.la = 1; r.v = 0; lacher(V[0], r, { guerre: e.guerre }); r.tot = r.enn.length; if (e.cri) O.toast(e.cri, '#ff9a6a', true); O.son('horn'); } return; } if (!n) { r.v++; if (r.v >= V.length) return suivant(e.k); lacher(V[r.v], r, { guerre: 1 }); O.toast('⚔️ Encore ' + (V.length - r.v) + (V.length - r.v > 1 ? ' vagues !' : ' vague, la dernière !'), '#ffd34d', true); O.son('horn'); return; } r.txt = (V.length > 1 ? 'Vague ' + (r.v + 1) + ' / ' + V.length + ', ' : '') + 'encore ' + n; var d = 1e9; r.enn.forEach(function (q) { var w = O.dist(q.pos.x, q.pos.z); if (w < d) { d = w; r.cible = { x: q.pos.x, y: q.pos.y + 1, z: q.pos.z }; } }); r.sansRayon = d < 20; };
      },
      proteger: function (e, r, O) {
        var but = { x: e.x, z: e.z, y: y([e.x, e.z, e.y]), rayon: e.rayon || 2, hp: e.hp, prend: function (n) { but.hp -= n; but.f = .3; if (alea() < .3) O.son('hit', { vol: .4 }); } }; cible(r, [e.x, e.z, e.y], 0); allier(e, r); if (e.modele) but.g = ajout(r, e.modele(O.K), e.x, but.y, e.z);
        function rate() { O.toast('💥 ' + (e.nom || 'Il') + ' est tombé ! On recommence, tu vas y arriver', '#ff9a8a', true); O.son('wrong'); r.enn.forEach(function (q) { if (!q.dead) { if (q.u) O.troupes[q.S.id].enleve(q.u); q.die(true); } }); r.enn = []; r.la = 0; r.pause = 4; but.hp = e.hp; but.fini = false; }
        r.maj = function (dt) { if (r.pause > 0) { r.pause -= dt; return; } if (!r.la) { if (O.dist(e.x, e.z) < 40) { r.la = 1; r.v = 0; lacher(e.vagues[0], r, { cible: but, guerre: 1 }); O.son('horn'); O.toast(e.cri || '⚔️ Ils attaquent !', '#ff9a6a', true); } return; } if (but.hp <= 0) return rate(); O.bandeau('🛡️ ' + (e.nom || 'À protéger') + ' : ' + max(0, rond(but.hp / e.hp * 100)) + ' % <small>vague ' + (r.v + 1) + ' / ' + e.vagues.length + '</small>'); if (!vivants(r)) { r.v++; if (r.v >= e.vagues.length) return suivant(e.k); r.la = 1; lacher(e.vagues[r.v], r, { cible: but, guerre: 1 }); O.son('horn'); O.toast('⚔️ Vague ' + (r.v + 1) + ' !', '#ffd34d', true); } var n = r.enn.length; r.txt = n + ' ennemis'; };
      },
      course: function (e, r, O) {
        var P = e.pts, N = P.length * (e.tours || 1), an = P.map(function (p) { var m = new O.K.Mesh(new O.K.Tore(e.r || 4, .22, 8, 28), new O.K.Basic({ color: 0xffd34d, transparent: true, opacity: .9 })); ajout(r, m, p[0], y(p) + (e.haut || 2.6), p[1]); return m; }); P.forEach(function (p, i) { var q = P[(i + 1) % P.length]; an[i].rotation.y = atan2(q[0] - p[0], q[1] - p[1]); }); var best = 1e9; r.n = 0; r.tps = 0;
        r.maj = function (dt) {
          var i = r.n % P.length, p = P[i], v = O.game.player.vehicle, bon = !e.sur || v && v.kind === e.sur; an.forEach(function (m, j) { m.visible = j === i || j === (i + 1) % P.length && r.n < N - 1; m.material.opacity = j === i ? .75 + sin(O.t * 6) * .2 : .25; m.material.color.set(j === i ? 0xffd34d : 0xffffff); }); r.sansRayon = O.dist(p[0], p[1]) < 30;
          if (!bon) { var w = O.montures[e.sur]; if (w) r.cible = { x: w.pos.x, y: w.pos.y, z: w.pos.z }; r.txt = 'monte sur ' + (w ? w.name : 'ta monture') + ' [E]'; r.n = 0; r.tps = 0; O.bandeau(''); return; } r.cible = { x: p[0], y: y(p) + 2, z: p[1] };
          if (r.n > 0 || r.go) { r.tps += dt; } var rest = e.temps ? e.temps - r.tps : 0; O.bandeau('🏁 ' + r.n + ' / ' + N + (e.temps ? ' <small>⏱️ ' + max(0, Math.ceil(rest)) + ' s</small>' : '') + (r.rang ? ' <small>' + r.rang + '</small>' : '')); r.txt = r.n + ' / ' + N; if (e.maj) e.maj(r, dt, O, Q);
          if (e.temps && rest < 0) { O.toast('⏱️ Trop tard ! Reviens au premier anneau, tu vas y arriver', '#ff9a8a', true); O.son('wrong'); r.n = 0; r.tps = 0; r.go = 0; if (e.recommence) e.recommence(r, O, Q); return; }
          var q = O.game.player.pos; if (hyp(q.x - p[0], q.z - p[1]) < (e.r || 4) + 1 && abs(q.y + 1 - (y(p) + (e.haut || 2.6))) < (e.r || 4) + 2) { r.n++; O.son('coin'); O.eclat(p[0], y(p) + 2.6, p[1], [0xffd34d, 0xffffff], 20); if (r.n >= N) suivant(e.k); }
        }; void best;
      },
      discret: function (e, r, O) {
        cible(r, [e.x, e.z, e.y], e.r || 4); var G = [], K = O.K, cone = function () { var P = [0, 0, 0], X = [], n = 12, i; for (i = 0; i <= n; i++) { var a = -.6 + 1.2 * i / n; P.push(-sin(a) * 9, 0, -cos(a) * 9); if (i) X.push(0, i, i + 1); } var g = new K.Geo(); g.setAttribute('position', new K.Attr(P, 3)); g.setIndex(X); return new K.Mesh(g, new K.Basic({ color: 0xff4a3a, transparent: true, opacity: .3, side: 2, depthWrite: false })); };
        e.gardes.forEach(function (q) { var S2 = ES[q[0]], p = q[1], t = E.troupe(O, q[0], S2.look, 60), u = t.ajoute(p[0][0], R.h(p[0][0], p[0][1]), p[0][1], 0), c = cone(); if (q[2] != null) u.y = q[2]; ajout(r, c, u.x, u.y + .12, u.z); G.push({ u: u, t: t, p: p, i: 0, c: c, a: 0 }); });
        r.sortir = function () { G.forEach(function (g) { g.t.enleve(g.u); }); };
        r.maj = function (dt) {
          var q = O.game.player.pos; if (r.vu > 0) { r.vu -= dt; return; }
          G.forEach(function (g) { var u = g.u, b = g.p[g.i], dx = b[0] - u.x, dz = b[1] - u.z, d = hyp(dx, dz); u.v = 0; if (g.a > 0) { g.a -= dt; } else if (d > .4) { u.yaw += angle(atan2(-dx, -dz) - u.yaw) * min(1, dt * 4); u.x += dx / d * 1.7 * dt; u.z += dz / d * 1.7 * dt; if (O.dist(u.x, u.z) < 60) { var h = O.W.topAt(u.x, u.z, u.y + 1.5, u.y - 3) + 1; if (h > 0) u.y = h; } u.v = 1.7; } else { g.i = (g.i + 1) % g.p.length; g.a = 1.2; } g.c.position.set(u.x, u.y + .12, u.z); g.c.rotation.y = u.yaw;
            var ex = q.x - u.x, ez = q.z - u.z, w = hyp(ex, ez); if (w < 9 && abs(q.y - u.y) < 3 && (w < 1.3 || abs(angle(atan2(-ex, -ez) - u.yaw)) < .6) && !O.W.raycast(new K.V3(u.x, u.y + 1.6, u.z), new K.V3(ex, q.y + .8 - u.y - 1.6, ez).normalize(), w - .5)) { r.vu = 1.2; O.son('alarm'); O.toast('👀 Repéré ! Reste loin des lumières rouges', '#ff9a8a', true); var D = e.depart; O.fondu(function () { O.tp(D[0] + .5, D[2] == null ? R.h(D[0], D[1]) + .2 : D[2] + .2, D[1] + .5); }); } });
          if (pres([e.x, e.z, e.y], e.r || 4, 4)) suivant(e.k);
        };
      },
      suivre: function (e, r, O) {
        var P = e.pts, g = e.modele(O.K), pos = { x: P[0][0], z: P[0][1], y: y(P[0]) }, i = 1, at = (e.attaques || []).slice(), hp = e.hp || 0; ajout(r, g, pos.x, pos.y, pos.z);
        var but = { get x() { return pos.x; }, get z() { return pos.z; }, get y() { return pos.y; }, rayon: 2, prend: function (n) { if (hp) hp -= n; } };
        r.maj = function (dt) { var d = O.dist(pos.x, pos.z), b = P[i], n = vivants(r), v = 0; r.cible = { x: pos.x, y: pos.y + 2, z: pos.z }; r.sansRayon = d < 16; if (hp && e.hp) O.bandeau('🛡️ ' + e.nom + ' : ' + max(0, rond(hp / e.hp * 100)) + ' %'); if (e.hp && hp <= 0) { hp = e.hp; O.toast('💫 ' + e.nom + ' est abîmé... On le répare, continue !', '#ff9a8a', true); }
          if (at.length && i >= at[0][0]) { lacher(at.shift()[1].map(function (q) { return [q[0], pos.x + q[1], pos.z + q[2], q[3]]; }), r, { cible: but, guerre: 1 }); O.son('horn'); O.toast('⚔️ Une attaque ! Défends ' + e.nom, '#ff9a6a', true); n = 1; }
          r.txt = n ? 'repousse les ennemis' : d > 18 ? 'reste près de ' + e.nom : ''; if (!n && d < 18 && b) { var dx = b[0] - pos.x, dz = b[1] - pos.z, w = hyp(dx, dz); v = e.vit || 3.6; if (w < .6) { i++; if (i >= P.length) return suivant(e.k); } else { pos.x += dx / w * v * dt; pos.z += dz / w * v * dt; var hh = O.W.topAt(pos.x, pos.z, pos.y + 2.5, pos.y - 8) + 1; if (hh < 0) hh = R.h(pos.x, pos.z); pos.y += (hh - pos.y) * min(1, dt * 6); g.rotation.y += angle(atan2(-dx, -dz) - g.rotation.y) * min(1, dt * 3); } } g.position.set(pos.x, pos.y, pos.z); if (g.userData.anim) g.userData.anim(dt, v, O); else E.animer(g, O.t, v, false, 0); };
      },
      boss: function (e, r, O) {
        cible(r, [e.x, e.z, e.y], 0); allier(e, r); r.maj = function (dt) { if (!r.b) { if (O.dist(e.x, e.z) > (e.decl || 40)) return; r.b = E.ennemi(O, e.espece, e.x, e.z, { y: e.y, boss: true, guerre: 1 }); r.b.mem.att = 0; r.enn.push(r.b); if (e.renforts) lacher(e.renforts, r, { guerre: 1 }); O.son('roar'); O.game.effects.addShake(.5); O.popup({ title: r.b.S.nom.toUpperCase(), text: e.cri || 'Le combat commence !', color: '#ff6a4a', legendary: true }); } var b = r.b; if (b.dead) { O.K.emit('hud:boss', { hide: true }); return suivant(e.k); } O.K.emit('hud:boss', { hp: b.hp, max: b.hpMax, name: b.S.nom.toUpperCase() }); r.cible = { x: b.pos.x, y: b.pos.y + 2, z: b.pos.z }; r.sansRayon = true; if (e.maj) e.maj(r, dt, O, Q); if (O.dist(e.x, e.z) > (e.laisse || 85)) { vivants(r); r.enn.forEach(function (q) { if (q.u) O.troupes[q.S.id].enleve(q.u); q.die(true); }); r.enn = []; r.b = null; O.game.enemies.boss = null; O.K.emit('hud:boss', { hide: true }); O.toast('Le combat t\'attend : reviens !', '#ffd0a0'); } };
      }
    };

    mod.update = function (dt, O) {
      sprintDoigt(O, false); duo(O, dt); if (Q.cur !== mod.s.k) O.sync();
      var r = Q.R; if (Q.cur !== mod.s.k) O.sync(); r = Q.R; if (O.tic % 60 === 0) portes(O);
      if (r && !E.cineEnCours) { r.t += dt; r.dt = dt; if (r.maj) r.maj(dt); }
      // près d'une chose à activer, [E] sert à l'activer, pas à parler au voisin
      r = Q.R; var muet = r && r.e.t === 'faire' && r.pres; for (var np in O.persos) { var pp = O.persos[np]; if (!pp.parler0) pp.parler0 = pp.d.parler; pp.d.parler = muet ? null : pp.parler0; }
      var c = r && r.cible, vis = !!(c && !r.sansRayon && O.dist(c.x, c.z) > 5); Q.rayon.visible = vis; if (vis) Q.rayon.position.set(c.x, c.y + 30, c.z);
      majAllies(O, dt); majGens(O, dt); majColonnes(O, dt); for (var n in O.troupes) O.troupes[n].dessine(dt); if (def.update) def.update(dt, O, Q); rodeurs(O, dt); if (O.tic % 30 === 7) decouvrir(O);
    };
    function decouvrir(O) { var p = O.game.player.pos; def.relief.c.lieux.forEach(function (l) { if (!l.nom || mod.s.g['l' + l.id] || hyp(l.x - p.x, l.z - p.z) > l.plat + 14) return; mod.s.g['l' + l.id] = 1; if (O.t > 4) { O.toast('🗺️ Nouveau lieu : ' + l.nom, '#9fe8ff'); O.payer(10, l.nom); } }); }
    // des monstres de la région rôdent hors des villages (jamais plus de 5, jamais pendant une cinématique)
    function rodeurs(O, dt) {
      if (!def.rodeurs) return; Q.rt = (Q.rt || 12) - dt; if (Q.rt > 0) return; Q.rt = 6; Q.vivants = Q.vivants.filter(function (e) { if (!e.dead && O.dist(e.pos.x, e.pos.z) > 95) { if (e.u) O.troupes[e.S.id].enleve(e.u); e.die(true); } return !e.dead; }); var p = O.game.player.pos, r = Q.R;
      if (Q.vivants.length > 4 || r && r.enn.length > 3 || E.cineEnCours || p.y > 95) return; var a = alea() * TAU, d = 36 + alea() * 16, x = p.x + cos(a) * d, z = p.z + sin(a) * d, T = def.rodeurs(x, z); if (!T || !R.libre(x, z, 16) || !R.libre(p.x, p.z, 4) || O.W.isWater(x, 22.5, z) && R.h(x, z) < 24) return; var n = T[1] || 1; for (var i = 0; i < n; i++) Q.vivants.push(E.ennemi(O, T[0], x + i * 1.6, z + (i % 2) * 1.6, {}));
    }
    Q.mission = function (O) { var k = mod.s.k, e = S[k], r = Q.R; if (!e) return def.apres ? def.apres(O, Q) : { id: 'fini', icone: '🏆', titre: 'Toutes les missions sont réussies !', aide: 'Promène-toi, ou reprends la voiture pour rentrer', n: M.length, total: M.length }; var m = M[e.m]; return { id: k, icone: m.ico, titre: m.titre, aide: e.txt + (r && r.txt ? ' (' + r.txt + ')' : ''), cible: r && r.cible, n: e.m + 1, total: M.length, couleur: def.couleur }; };
    MM.module(id, mod); return Q;
  };
  E.recu = function (id, d, role) { var Q = E.mondes[id]; if (Q && Q.O && Q.recu && MM.actuel() === id) try { Q.recu(d, role); } catch (e) { console.error('duo époque', e); } };

  /* =====================================================================================
     8. LES ARMES D'ÉPOQUE (de vraies armes du jeu : elles restent dans le sac du joueur)
     ===================================================================================== */
  E.ARMES = {
    epeeRoi: { name: 'Épée de Hautecime', icon: '⚔️', kind: 'melee', rarity: 3, dmg: 62, range: 4.2, cd: .42, knock: 9, color: 0xe4e9f0 },
    arbalete: { name: 'Arbalète du Guet', icon: '🏹', kind: 'gun', rarity: 3, dmg: 58, cd: .62, speed: 92, pierce: 1, grav: 4, color: 0x8a5c32, size: .1, shake: .1 },
    pilum: { name: 'Pilum de la Légion', icon: '🔱', kind: 'gun', rarity: 3, dmg: 74, cd: .72, speed: 58, pierce: 2, grav: 9, color: 0xd9dee6, size: .16, shake: .1 },
    foudreJupiter: { name: 'Foudre du Colosse', icon: '⚡', kind: 'gun', rarity: 5, dmg: 64, cd: .3, speed: 150, pierce: 3, homing: 1.4, color: 0xffe066, size: .18, shake: .1 }
  };
  function modeleArme(K, id) {
    var g = new K.Group(), L;
    if (id === 'epeeRoi') L = [['c', .026, .026, .24, 0, 0, .02, 0x4a2f1c, PI / 2], ['s', .045, .045, .045, 0, 0, .16, 0xffd34d], ['b', .3, .045, .06, 0, 0, -.12, 0xffd34d], ['b', .075, .02, 1, 0, 0, -.64, 0xe8edf4], ['b', .02, .026, .9, 0, 0, -.6, 0x9fb0c8], ['o', .053, 0, .16, 0, 0, -1.2, 0xe8edf4, -PI / 2, 0, 0, 4]];
    else if (id === 'arbalete') L = [['b', .07, .08, .8, 0, 0, -.3, 0x6b4a2a], ['b', .8, .035, .06, 0, .03, -.62, 0x4a4f5a], ['c', .006, .006, .78, 0, .05, -.46, 0xf4f0e0, 0, 0, PI / 2], ['c', .014, .014, .5, 0, .07, -.55, 0xc8ced8, PI / 2], ['b', .05, .18, .07, 0, -.12, -.05, 0x4a2f1c]];
    else if (id === 'pilum') L = [['c', .025, .025, 1.1, 0, 0, -.2, 0x7a5a34, PI / 2], ['c', .012, .016, .6, 0, 0, -1, 0xc8ced8, PI / 2], ['o', .035, 0, .16, 0, 0, -1.36, 0xe8edf4, -PI / 2], ['s', .05, .05, .05, 0, 0, -.72, 0x4a4f5a]];
    else L = [['b', .06, .06, .5, 0, 0, -.15, 0xffe066, 0, .4], ['b', .06, .06, .5, .04, 0, -.5, 0xfff4b0, 0, -.5], ['b', .06, .06, .5, 0, 0, -.88, 0xffe066, 0, .4], ['c', .04, .04, .16, 0, 0, .05, 0x9a6a1c, PI / 2]];
    g.add(E.maille(K, L)); return g;
  }
  E.donner = function (O, id) { var a = O.K.armes[id]; if (!a) return; O.game.player.giveWeapon(id, false, { auto: true }); O.popup({ title: a.name.toUpperCase() + ' !', text: a.icon + ' Une arme d\'époque, rien que pour toi. Elle reste dans ton sac', color: '#ffd34d', legendary: true }); };
  var al0 = MM.aller; MM.aller = function () { var c = E.game && E.game.scene.getObjectByName('mc-cine'); if (c) c.userData.commun = true; return al0.apply(MM, arguments); };   // les effets des cinématiques se voient dans tous les mondes
  var j0 = MM.jeu; MM.jeu = function (game, kit) {
    j0.call(MM, game, kit); var K = (OC.j && OC.j.K) || kit, P = game.player, id; E.K = K; E.game = game;
    for (id in E.ARMES) if (K.armes && !K.armes[id]) { K.armes[id] = E.ARMES[id]; if (P.heldMeshes) P.heldMeshes[id] = modeleArme(K, id); }
var cn = game.scene.getObjectByName('mc-cine'); if (cn) cn.userData.commun = true;
  };
  /* =====================================================================================
     9. LA CARTE DE L'ÉPOQUE (touche M ou bouton Carte) : seulement la terre où l'on peut aller, les lieux découverts et le but
     ===================================================================================== */
  var CT = { on: null, fond: {} }, TEINTES = { pre: [118, 176, 74], foret: [66, 130, 62], noire: [92, 84, 104], neige: [236, 242, 248], jungle: [46, 140, 78], sec: [196, 186, 104], vigne: [160, 170, 84], cendre: [108, 98, 96], sable: [232, 212, 150], fougere: [84, 150, 60] };
  function fondCarte(Q) {
    if (CT.fond[Q.id]) return CT.fond[Q.id]; var R = Q.def.relief, D = R.c.R + 40, P = max(6, D / 120), n = Math.ceil(D * 2 / P), c = document.createElement('canvas'); c.width = c.height = n; var g = c.getContext('2d'), im = g.createImageData(n, n), d = im.data, i, j, hp;
    for (j = 0; j < n; j++) for (i = 0, hp = 24; i < n; i++) { var x = i * P - D, z = j * P - D, k = (j * n + i) * 4, dc = hyp(x, z); if (dc > D) { d[k + 3] = 0; continue; } var h = R.h(x, z), t = TEINTES[R.c.biome(x, z)] || TEINTES.pre, o = 1 + max(-.3, min(.3, (h - hp) * .06)); hp = h; if (h <= 23) t = R.e < 6 ? [66, 132, 190] : [88, 160, 214]; else if (R.route < 5) t = [212, 180, 128]; else if (h > 62) t = [244, 246, 250]; else if (h > 46) t = [150, 146, 140]; d[k] = t[0] * o; d[k + 1] = t[1] * o; d[k + 2] = t[2] * o; d[k + 3] = 255; }
    g.putImageData(im, 0, 0); return CT.fond[Q.id] = { c: c, D: D };
  }
  function fermerCarte() { if (!CT.on) return; CT.on.remove(); CT.on = null; if (E.game && CT.I.mode === 'paused') E.game.resume(); }
  E.carte = function () {
    var id = MM.actuel(), Q = E.mondes[id]; if (CT.on) { fermerCarte(); return true; } if (!Q || !Q.O || !Q.def.relief) return false; var O = Q.O, I = CT.I = O.I, G = O.game; if (I.mode !== 'playing' || E.cineEnCours) return true;
    I.mode = 'paused'; if (G.input.unlock) G.input.unlock(); var F = fondCarte(Q), el = CT.on = document.createElement('div'), T = 900, c = document.createElement('canvas'), g = c.getContext('2d'), e = T / 2 / F.D, vu = Q.s.g; c.width = c.height = T; el.id = 'ep-carte'; el.innerHTML = '<style>#ep-carte{position:fixed;inset:0;z-index:60;background:rgba(20,14,8,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;color:#fff;font:800 17px var(--text,system-ui)}#ep-carte canvas{height:min(82vh,94vw);width:min(82vh,94vw);border-radius:50%;background:#e8d5a4;box-shadow:0 0 0 6px #6b4a2a}#ep-carte button{font:inherit;padding:9px 22px;border-radius:12px;border:0;background:#ffd34d;color:#3a2414}</style>'; g.imageSmoothingEnabled = false;
    g.save(); g.beginPath(); g.arc(T / 2, T / 2, T / 2, 0, TAU); g.clip(); g.drawImage(F.c, 0, 0, T, T); g.textAlign = 'center'; function pos(x, z) { return [T / 2 + x * e, T / 2 + z * e]; }
    Q.def.relief.c.lieux.forEach(function (l) { if (!l.nom) return; var p = pos(l.x, l.z), v = vu['l' + l.id]; g.font = '900 ' + (v ? 19 : 24) + 'px system-ui'; g.lineWidth = 5; g.strokeStyle = '#2a1a0e'; g.fillStyle = v ? '#fff' : '#ffe066'; var t = v ? l.nom : '?', w = g.measureText(t).width / 2, X = max(w + 90, min(T - w - 90, p[0])); if (v) { g.beginPath(); g.arc(p[0], p[1], 5, 0, TAU); g.fill(); g.stroke(); } g.strokeText(t, X, p[1] - (v ? 11 : -8)); g.fillText(t, X, p[1] - (v ? 11 : -8)); });
    var b = Q.R && Q.R.cible; if (b) { p = pos(b.x, b.z); g.beginPath(); g.arc(p[0], p[1], 15, 0, TAU); g.lineWidth = 6; g.strokeStyle = '#ff3b3b'; g.stroke(); } var j = G.player.pos, a = G.player.vehicle ? G.player.vehicle.yaw : G.player.yaw, p = pos(j.x, j.z); g.translate(p[0], p[1]); g.rotate(-a); g.beginPath(); g.moveTo(0, -17); g.lineTo(11, 13); g.lineTo(0, 7); g.lineTo(-11, 13); g.closePath(); g.fillStyle = '#2f7bff'; g.fill(); g.lineWidth = 4; g.strokeStyle = '#fff'; g.stroke(); g.restore();
    el.appendChild(c); var bt = document.createElement('button'); bt.textContent = 'Fermer la carte (M)'; bt.addEventListener('click', fermerCarte); el.appendChild(bt); el.insertAdjacentHTML('afterbegin', '<div>🔵 Toi &nbsp; 🔴 Ton but &nbsp; <span style="color:#ffe066">?</span> À découvrir</div>'); document.body.appendChild(el); return true;
  };
  if (typeof document !== 'undefined') {
    addEventListener('keydown', function (e) { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (CT.on ? (e.code === 'KeyM' || e.code === 'Escape' || e.code === 'KeyE') : e.code === 'KeyM' && MM.dedans() && E.mondes[MM.actuel()]) { e.stopImmediatePropagation(); e.preventDefault(); E.carte(); } }, true);
    var stc = document.createElement('style'); stc.textContent = 'body.mc-cine-on #tv-bt{display:none}'; document.head.appendChild(stc);
    document.addEventListener('click', function (e) { if (e.target && e.target.id === 'tv-bt' && MM.dedans() && E.mondes[MM.actuel()]) { e.stopImmediatePropagation(); E.carte(); e.target.blur(); } }, true);
  }
})();
