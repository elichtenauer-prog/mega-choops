/* MEGA CHOOPS - LES SOUTERRAINS (2 janvier 2027) : le métro des Choops, les égouts, les catacombes et la crypte.
   Un monde à part (MCMondes, id 'souterrains') : la carte du jeu ne porte que les bouches de métro (monde-metro-porte.js).
   La ligne est une boucle : 14 gares, deux voies. La rame A tourne dans un sens, la rame B dans l'autre, et le quai est toujours à droite de la rame.
   Repère d'une gare : u = le long de la voie (sens de la rame A), w = vers la droite (l'intérieur de la boucle). y 20 = les rails, y 21 = le quai, y 33 = la salle des billets.
   window.MCMetro : STATIONS, MURS (murs libres pour les graffitis), aller(idGare), arrivee(idLieu), sortie(idLieu), plan(), rames. Missions : monde-metro-missions.js. */
(function () {
  'use strict';
  var MM = window.MCMondes, F = window.MCFut, OC = window.MCOcean; if (!MM || !F || !OC) return;
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, hyp = Math.hypot, min = Math.min, max = Math.max, bas = Math.floor;
  var M = window.MCMetro = { version: 1 }, LEGER = !!window.MCBasique;   // vieux ordis : pas de lampes, moitié moins de détails

  /* ---------- 1. LE TRACÉ ---------- */
  var D = 176, X0 = 464, Z0 = 200, R = 56, LX = 2 * (X0 - R), LZ = 2 * (Z0 - R), LA = R * PI / 2, LT = 2 * LX + 2 * LZ + 4 * LA;
  function mod(a, n) { return ((a % n) + n) % n; }
  // s (mètres depuis le coin haut gauche) -> position et direction de la voie, w = décalage à droite
  function voie(s, w, r) {
    s = mod(s, LT); r = r || {}; w = w || 0; var i, L = [LX, LA, LZ, LA, LX, LA, LZ, LA], k = 0; for (i = 0; i < 8 && s > L[i]; i++) s -= L[i]; if (i > 7) { i = 7; s = L[7]; } k = i >> 1;
    var D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]], P4 = [[-X0 + R, -Z0], [X0, -Z0 + R], [X0 - R, Z0], [-X0, Z0 - R]], C4 = [[X0 - R, -Z0 + R], [X0 - R, Z0 - R], [-X0 + R, Z0 - R], [-X0 + R, -Z0 + R]];
    if (i % 2 === 0) { r.dx = D4[k][0]; r.dz = D4[k][1]; r.x = P4[k][0] + r.dx * s; r.z = P4[k][1] + r.dz * s; }
    else { var a = s / R, d = D4[k], n = D4[(k + 1) % 4], c = C4[k]; r.dx = d[0] * cos(a) + n[0] * sin(a); r.dz = d[1] * cos(a) + n[1] * sin(a); r.x = c[0] + (-n[0] * cos(a) + d[0] * sin(a)) * R; r.z = c[1] + (-n[1] * cos(a) + d[1] * sin(a)) * R; }
    r.x -= r.dz * w; r.z += r.dx * w; r.yaw = Math.atan2(-r.dx, -r.dz); return r;
  }
  // l'inverse : le point de la voie le plus proche
  function projette(x, z) {
    var a = X0 - R, b = Z0 - R, s; if (abs(x) <= a && abs(z) > abs(x) * 0 && (abs(z) - Z0 > abs(x) - X0)) return z < 0 ? x + a : LX + LZ + 2 * LA + (a - x); if (abs(z) <= b) return x > 0 ? LX + LA + (z + b) : 2 * LX + LZ + 3 * LA + (b - z);
    var g = x > 0 ? (z < 0 ? 0 : 1) : (z > 0 ? 2 : 3), ux = abs(x) - a, uz = abs(z) - b, t = Math.atan2(max(0, ux), max(0, uz)); if (g === 1 || g === 3) t = PI / 2 - t; s = [LX, LX + LA + LZ, 2 * LX + 2 * LA + LZ, 2 * LX + 3 * LA + 2 * LZ][g]; return s + t * R;
  }
  function ecart(x, z) { var qx = abs(x) - (X0 - R), qz = abs(z) - (Z0 - R); return abs(hyp(max(qx, 0), max(qz, 0)) + min(max(qx, qz), 0) - R); }   // distance à la voie
  M.voie = voie; M.projette = projette; M.LONGUEUR = LT;

  /* ---------- 2. LES GARES ---------- */
  // carte : où est la bouche sur la carte du jeu (centre de l'escalier), sens : vers où descend l'escalier, sol : où l'on pose les pieds
  var G = [
    { id: 'ville', nom: 'Les Trois Pigeons', ville: 'Grand-Ville', c: 0xe8473f, x: -2 * D, z: -Z0, carte: { x: -48, z: 13, sens: 'z' } },
    { id: 'pont', nom: 'Canne à Pêche', ville: 'Bourg du Pont', c: 0x2f8fd0, x: -D, z: -Z0, carte: { x: 6, z: 106, sens: 'z' } },
    { id: 'lac', nom: 'Grand Nénuphar', ville: 'Village du Lac', c: 0x2fae6a, x: 0, z: -Z0, carte: { x: 60, z: 80, sens: 'x' } },
    { id: 'brumes', nom: 'Chauve-Souris', ville: 'Porte des Brumes', c: 0x7a5ac8, x: D, z: -Z0, carte: { x: 132, z: 84, sens: 'x' } },
    { id: 'pres', nom: 'Vache Qui Danse', ville: 'Village des Prés', c: 0x8ac03a, x: 2 * D, z: -Z0, carte: { x: 75, z: -65, sens: 'x' } },
    { id: 'oasis', nom: 'Chameau Pressé', ville: 'Grande Oasis', c: 0xf0a020, x: X0, z: -D / 2, carte: { x: 308, z: -456, sens: 'x' } },
    { id: 'puits', nom: 'Dernière Goutte', ville: 'Dernier-Puits', c: 0xd07030, x: X0, z: D / 2, carte: { x: 356, z: -965, sens: 'z' } },
    { id: 'perche', nom: 'Cabane des Hiboux', ville: 'Bois-Perché', c: 0x4a8a3a, x: 2 * D, z: Z0, carte: { x: 60, z: -1270, sens: 'x' } },
    { id: 'hautpic', nom: 'Nez Gelé', ville: 'Haut-Pic', c: 0x5ab8e0, x: D, z: Z0, carte: { x: -215, z: -1265, sens: 'x' } },
    { id: 'miroir', nom: 'Deux Grenouilles', ville: 'Rive-Miroir', c: 0x20a0a0, x: 0, z: Z0, carte: { x: -262, z: -1085, sens: 'x' } },
    { id: 'val', nom: 'Mille Marguerites', ville: 'Val-Fleuri', c: 0xe86aa8, x: -D, z: Z0, carte: { x: -300, z: -806, sens: 'x' } },
    { id: 'fantome', nom: 'Minuit Moins Une', ville: 'gare fermée', c: 0x5a7a6a, x: -2 * D, z: Z0, fantome: true },
    { id: 'choops', nom: 'Mouette Rieuse', ville: 'Choops-sur-Mer', c: 0x3a7ae0, x: -X0, z: D / 2, carte: { x: -319, z: -298, sens: 'z' } },
    { id: 'nuages', nom: 'Gratte-Nuages', ville: 'Hautes-Tours', c: 0xc84a8a, x: -X0, z: -D / 2, carte: { x: -218, z: -318, sens: 'x' } }
  ], PAR = {};
  G.forEach(function (g, i) { g.i = i; g.s = projette(g.x, g.z); var v = voie(g.s); g.dx = Math.round(v.dx); g.dz = Math.round(v.dz); g.yaw = Math.atan2(-g.dx, -g.dz); PAR[g.id] = g; });
  // repère de la gare -> monde
  function P(g, u, w) { return [g.x + g.dx * u - g.dz * w, g.z + g.dz * u + g.dx * w]; }
  function local(g, x, z) { var a = x - g.x, b = z - g.z; return { u: a * g.dx + b * g.dz, w: -a * g.dz + b * g.dx }; }
  M.P = P; M.local = local; M.GARES = G; M.PAR = PAR;
  M.STATIONS = {}; G.forEach(function (g) { M.STATIONS[g.id] = { nom: g.nom, ville: g.ville, x: g.x, z: g.z, carte: g.carte || null }; });
  function gareDe(x, z) { var b = null, d = 1e9; G.forEach(function (g) { var q = hyp(g.x - x, g.z - z); if (q < d) { d = q; b = g; } }); return b; }
  M.gareDe = gareDe;
  // les murs libres pour les graffitis : bas du mur, milieu, yaw 0 = tourné vers +z
  M.MURS = [];
  G.forEach(function (g) {
    function mur(n, u, y, w, l, h) { var p = P(g, u, w), sens = w > 0 ? -1 : 1, nx = -g.dz * sens, nz = g.dx * sens; M.MURS.push({ id: 'metro-' + g.id + '-' + n, station: g.id, x: p[0], y: y, z: p[1], yaw: Math.atan2(nx, nz), l: l, h: h }); }
    if (g.fantome) { mur(1, 0, 21.2, 8.9, 12, 4); mur(2, -18, 21.2, -8.9, 8, 4); } else { mur(1, -10, 21.2, 8.9, 8, 4); mur(2, 9, 21.2, 8.9, 8, 4); }
  });

  /* ---------- 3. LES AUTRES LIEUX : égouts (sous Choops-sur-Mer), catacombes et crypte (sous la Porte des Brumes) ---------- */
  // un couloir d'égout : [x0, z0, x1, z1]
  var EGOUTS = [[-432, 102, -200, 102], [-390, 46, -390, 142], [-310, 46, -310, 142], [-230, 46, -230, 142], [-390, 50, -230, 50], [-390, 138, -310, 138]], BASSIN = { x: -270, z: 76, r: 13 };
  M.EGOUTS = EGOUTS; M.BASSIN = BASSIN;
  M.VANNES = [{ x: -390, z: 40.5, yaw: PI, nom: 'bleue', c: 0x3aa0ff }, { x: -230, z: 147.5, yaw: 0, nom: 'jaune', c: 0xffd34d }, { x: -310, z: 147.5, yaw: 0, nom: 'rouge', c: 0xff5a4a }];
  M.ECHELLES = [{ id: 'echelle1', x: -412.5, z: 99.5, carte: { x: -351, z: -277 } }, { id: 'echelle2', x: -307.5, z: 62.5, carte: { x: -267, z: -277 } }, { id: 'echelle3', x: -227.5, z: 118.5, carte: { x: -268, z: -339 } }];
  M.CATA = { vestibule: [150, -142, 174, -128], biblio: [104, -146, 124, -124], cachette: [84, -142, 97, -130], statues: [200, -146, 222, -124], cacheStatues: [230, -141, 242, -129], laby: [150, -124, 175, -99], dalles: [150, -94, 174, -74], tresor: [152, -66, 172, -52], crypte: [144, -44, 180, 6] };
  function dansR(r, x, z, m) { m = m || 0; return x >= r[0] - m && x < r[2] + m && z >= r[1] - m && z < r[3] + m; }
  M.dansR = dansR;
  // où suis-je ? 'gare', 'fantome', 'tunnel', 'egouts', 'cata', 'crypte'
  function lieu(x, y, z) {
    if (y < 19.5 || (ecart(x, z) > 24 && y < 32)) { if (x > 0) return z > -50 ? 'crypte' : 'cata'; return 'egouts'; }
    var g = gareDe(x, z), l = local(g, x, z); if (abs(l.u) < 34 && abs(l.w) < 30) return g.fantome ? 'fantome' : 'gare'; return 'tunnel';
  }
  M.lieu = lieu;

  /* ---------- 4. LA ROCHE ET LES SALLES CREUSÉES ---------- */
  function terrain(x, z, T, v) {
    var e = ecart(x + .5, z + .5), h = 0; if (e < 24) h = 50; if (x > -446 && x < -184 && z > 28 && z < 188) h = max(h, 27); if (x > 74 && x < 252 && z > -186 && z < 20) h = max(h, 27);
    T.h = h; T.bloc = T.dessous = T.roche = v.STONE;
  }
  // écrire dans le repère d'une gare (cases entières)
  function outil(C, g) {
    var o = { set: function (u, y, w, id) { var p = P(g, u + .5, w + .5); C.set(bas(p[0]), y, bas(p[1]), id); }, boite: function (u0, y0, w0, u1, y1, w1, id) { for (var u = u0; u <= u1; u++) for (var w = w0; w <= w1; w++) for (var y = y0; y <= y1; y++) o.set(u, y, w, id); } }; return o;
  }
  function arcGare(w) { return 25.5 + 4 * Math.sqrt(max(0, 1 - w * w / 80.1)); }
  function tunnel(C, v, s0, s1) {   // le tube entre deux gares
    var q = {}, s, w, y, n; for (s = s0; s < s1; s += .5) { n = Math.round(s / .5); var nerf = n % 24 < 2; for (w = -6.25; w <= 6.3; w += .5) { voie(s, w, q); var x = bas(q.x), z = bas(q.z), a = abs(w), h = a > 5 ? 19 : 23 + 3.4 * Math.sqrt(1 - a * a / 27); for (y = 19; y <= 28; y++) { if (y >= 20 && y < h) C.set(x, y, z, 0); else if (C.get(x, y, z) === v.STONE) C.set(x, y, z, y === 19 && a < 5 ? v.METALF : nerf ? v.CONCRETE : v.RUINE); } } }
    for (s = Math.ceil(s0 / 24) * 24 + 12; s < s1 - 3; s += 24) [-5.5, 5.5].forEach(function (w) { voie(s, w, q); C.set(bas(q.x), 23, bas(q.z), v.LAMP); });
  }
  function gare(C, v, g) {
    var o = outil(C, g), B = g.fantome ? v.RUINE : v.BLANC, u, w, y;
    for (u = -31; u <= 30; u++) for (w = -11; w <= 10; w++) { var a = w < 0 ? -w - 1 : w, bout = u < -30 || u > 29, h = bout ? (a < 5 ? 23 + 3.4 * Math.sqrt(1 - a * a / 27) : 0) : a < 9 ? arcGare(a) + .6 : 0; for (y = 19; y <= 31; y++) { var id = y < h && y >= (a < 4 || bout ? 20 : 21) ? 0 : y === 19 && a < 4 ? v.METALF : y === 20 && a >= 4 && a < 9 && !bout ? (g.fantome ? v.RUINE : a === 4 ? v.CONCRETE : v.PANNEAU) : B; o.set(u, y, w, id); } }
    if (!g.fantome) {
      // la salle des billets, les deux escaliers vers les quais, l'escalier de la sortie
      o.boite(-12, 32, -10, 11, 39, 9, v.PANNEAU); o.boite(-11, 32, -9, 10, 32, 8, v.MARBLE); o.boite(-11, 33, -9, 10, 38, 8, 0);
      [[10, 12, 9], [-13, -11, -10]].forEach(function (q) {
        var k; o.boite(4, 20, q[0] - 1, 25, 37, q[1] + 1, B); o.boite(5, 33, q[0], 8, 36, q[1], 0); o.boite(5, 33, q[2], 7, 35, q[2], 0); o.boite(5, 32, q[0], 8, 32, q[1], v.MARBLE);
        for (k = 1; k <= 12; k++) { o.boite(8 + k, 33 - k, q[0], 8 + k, 36 - k + 1, q[1], 0); o.boite(8 + k, 32 - k, q[0], 8 + k, 32 - k, q[1], v.CONCRETE); } o.boite(20, 21, q[0], 24, 24, q[1], 0); o.boite(20, 20, q[0], 24, 20, q[1], v.PANNEAU); o.boite(21, 21, q[2], 24, 24, q[2], 0); o.boite(21, 20, q[2], 24, 20, q[2], v.PANNEAU);
        // on remet le quai intact derrière la cloison
        for (u = 4; u <= 25; u++) { w = q[2] > 0 ? 8 : -9; for (y = 21; y < arcGare(8) + .6; y++) o.set(u, y, w, 0); }
      });
      for (var k = 0; k <= 9; k++) { o.boite(-12 - k, 31 + k, -3, -12 - k, 38 + k, 2, v.PANNEAU); o.boite(-12 - k, 33 + k, -2, -12 - k, min(44, 37 + k), 1, 0); o.boite(-12 - k, 32 + k, -2, -12 - k, 32 + k, 1, v.CONCRETE); }
      o.boite(-24, 41, -3, -22, 46, 2, v.PANNEAU); o.boite(-23, 42, -2, -22, 45, 1, 0);
      // le mobilier qu'on ne traverse pas : tourniquets, guichet, distributeur
      [-9, -8, -5, -4, 3, 4, 7, 8].forEach(function (w) { o.set(-3, 33, w, v.FURN); }); [-1, 0].forEach(function (w) { o.set(-3, 33, w, v.FURN); }); o.boite(2, 33, -5, 2, 33, -2, v.FURN); o.boite(7, 33, 7, 8, 34, 8, v.FURN);
    }
    // les bancs
    [-20, -2, 15].forEach(function (u) { [[8, 8], [-9, -9]].forEach(function (q) { if (!(g.fantome && u === -2)) { o.set(u, 21, q[0], v.FURN); o.set(u + 1, 21, q[0], v.FURN); } }); });
    if (g.id === 'choops' || g.id === 'brumes' || g.fantome) service(C, v, g, o);
  }
  // la porte de service : du quai intérieur (u -28 à -26) jusqu'aux égouts ou aux catacombes, douze marches plus bas
  function service(C, v, g, o) {
    var A = g.id === 'brumes' ? v.STONE : v.BRICK, k; o.boite(-29, 20, 9, -25, 25, 16, A); o.boite(-28, 21, 9, -26, 24, 16, 0); o.boite(-28, 20, 9, -26, 20, 16, v.CONCRETE);
    for (k = 1; k <= 12; k++) { o.boite(-29, 20 - k, 16 + k, -25, 25 - k + 1, 16 + k, A); o.boite(-28, 21 - k, 16 + k, -26, 25 - k, 16 + k, 0); o.boite(-28, 20 - k, 16 + k, -26, 20 - k, 16 + k, v.CONCRETE); }
    var fin = g.fantome ? 56 : g.id === 'choops' ? 31 : 50; o.boite(-29, 8, 29, -25, 13, fin, A); o.boite(-28, 9, 29, -26, 12, fin, 0); o.boite(-28, 8, 29, -26, 8, fin, v.CONCRETE);
  }
  M.PORTE_FANTOME = (function () { var g = PAR.fantome, a = P(g, -26.5, 9.5); return { x: a[0], y: 21, z: a[1] }; })();

  // les égouts : de la brique, un canal d'eau au milieu, un trottoir de chaque côté
  function egouts(C, v) {
    EGOUTS.forEach(function (e) {
      var h = e[1] === e[3], a0 = h ? e[0] : e[1], a1 = h ? e[2] : e[3], b = h ? e[1] : e[0], a, w, y; for (a = a0 - 4; a <= a1 + 4; a++) for (w = -5; w <= 5; w++) { var x = h ? a : b + w, z = h ? b + w : a, q = abs(w), ht = q > 3 ? 0 : 11.5 + 2.2 * Math.sqrt(1 - q * q / 12.5); for (y = 5; y <= 15; y++) if (C.get(x, y, z) === v.STONE) C.set(x, y, z, a % 12 === 0 ? v.STONE : (x * 7 + y * 13 + z * 5) % 11 === 0 && y < 11 ? v.MOSS : v.BRICK); }
    });
    EGOUTS.forEach(function (e) {
      var h = e[1] === e[3], a0 = h ? e[0] : e[1], a1 = h ? e[2] : e[3], b = h ? e[1] : e[0], a, w, y; for (a = a0 - 3; a <= a1 + 3; a++) for (w = -3; w <= 3; w++) { var x = h ? a : b + w, z = h ? b + w : a, q = abs(w), ht = 11.5 + 2.2 * Math.sqrt(1 - q * q / 12.5); for (y = 9; y < ht; y++) C.set(x, y, z, 0); if (q < 2) { C.set(x, 8, z, 0); C.set(x, 7, z, v.WATER); } else if (C.get(x, 7, z) !== v.WATER) C.set(x, 8, z, v.CONCRETE); }
    });
    // les carrefours : une dalle au-dessus de l'eau, sinon on ne passerait plus d'un trottoir à l'autre
    [[-390, 102], [-310, 102], [-230, 102], [-390, 50], [-310, 50], [-230, 50], [-390, 138], [-310, 138], [-350, 102], [-270, 102], [-350, 138], [-352, 138], [-350, 50], [-270, 50]].forEach(function (c) { for (var i = -2; i <= 2; i++) for (var j = -4; j <= 4; j++) { if (abs(j) < 4) { if (C.get(c[0] + i, 9, c[1] + j) === 0) C.set(c[0] + i, 8, c[1] + j, v.PLANKS); if (C.get(c[0] + j, 9, c[1] + i) === 0 && abs(i) < 2 && hyp(c[0] + 390, 0) * 0 === 0 && (c[1] === 102 || c[1] === 50 || c[1] === 138) && (c[0] === -390 || c[0] === -310 || c[0] === -230)) C.set(c[0] + j, 8, c[1] + i, v.PLANKS); } } });
    // les trois salles des vannes
    M.VANNES.forEach(function (q) { var d = q.z < 80 ? -1 : 1, z0 = min(q.z - 4, q.z + 4); C.salle(q.x - 5, 9, bas(z0) + (d > 0 ? -1 : 0), q.x + 5, 14, bas(z0) + 7, v.BRICK, v.CONCRETE, v.STONE); });
    // le grand bassin et son couloir
    for (var x = -17; x <= 17; x++) for (var z = -17; z <= 17; z++) { var r = hyp(x, z); if (r > 16.6) continue; for (var y = 4; y <= 23; y++) { var t = r < 13.4 && y < 15 + 6.5 * Math.sqrt(max(0, 1 - r * r / 190)); C.set(BASSIN.x + x, y, BASSIN.z + z, y < 6 || !t ? ((x * 3 + z * 5 + y) % 9 === 0 ? v.MOSS : v.BRICK) : r < 4.5 && y < 9 ? (y < 8 ? v.WATER : 0) : y < 9 ? v.CONCRETE : 0); } }
    C.boite(-272, 8, 89, -268, 13, 98, v.BRICK); C.boite(-271, 9, 87, -269, 12, 99, 0); C.boite(-271, 8, 88, -269, 8, 98, v.CONCRETE);
    // l'arrivée de la Mouette Rieuse (x -432) et le passage vers la gare fermée (x -326)
    var g = PAR.choops, p = P(g, -26.5, 31); C.boite(-436, 9, 113, -430, 12, 116, 0); C.boite(-437, 8, 104, -429, 8, 117, v.CONCRETE); C.boite(-434, 9, 104, -431, 12, 116, 0);
    var f = P(PAR.fantome, -26.5, 56); C.boite(bas(f[0]) - 1, 9, 141, bas(f[0]) + 1, 12, bas(f[1]) + 1, 0); C.boite(bas(f[0]) - 1, 8, 141, bas(f[0]) + 1, 8, bas(f[1]) + 1, v.CONCRETE);
    EBOULIS.forEach(function (q) { if (q[0] < 0) C.boite(q[0], q[1], q[2], q[3], q[4], q[5], v.GRAVEL); });
  }
  // des éboulis : le seul endroit où l'on peut creuser
  var EBOULIS = [[-271, 9, 53, -269, 11, 55], [156, 9, -48, 157, 11, -46]];
  // les catacombes
  var LABY = ['#####.#####', '#...#...#.#', '#.#.###.#.#', '#.#.....#.#', '#.#####.#.#', '#.#...#...#', '#.#.#.###.#', '#...#.#...#', '###.#.#.#.#', '#...#...#.#', '#####.#####'];
  M.LABY = LABY;
  function cata(C, v) {
    var Q = M.CATA, k; function salle(r, h, mur, sol) { C.salle(r[0], 9, r[1], r[2] - 1, 8 + h, r[3] - 1, mur || v.STONE, sol || v.RUINE, v.RUINE); }
    salle(Q.vestibule, 6); salle(Q.biblio, 6, v.PLANKS, v.WOOD); salle(Q.cachette, 4); salle(Q.statues, 7); salle(Q.cacheStatues, 4); salle(Q.dalles, 6); salle(Q.tresor, 6, v.STONE, v.MARBLE);
    function couloir(x0, z0, x1, z1) { C.boite(x0 - 1, 8, z0 - 1, x1 + 1, 13, z1 + 1, v.STONE); couloirs.push([x0, z0, x1, z1]); } var couloirs = [];
    couloir(125, -136, 148, -134); couloir(175, -136, 198, -134);
    couloirs.forEach(function (c) { C.boite(c[0] - 1, 9, c[1], c[2] + 1, 12, c[3], 0); C.boite(c[0] - 1, 8, c[1], c[2] + 1, 8, c[3], v.RUINE); });
    // le labyrinthe : 11 x 11 cases, couloirs larges de 3, murs de 2
    var xs = [], i, j, x = 150, z = -124; for (i = 0; i < 12; i++) xs.push(i * 2 + bas(i / 2)); C.boite(149, 8, -127, 175, 13, -96, v.STONE); for (j = 0; j < 11; j++) for (i = 0; i < 11; i++) if (LABY[j][i] === '.') { C.boite(x + xs[i], 9, z + xs[j], x + xs[i + 1] - 1, 12, z + xs[j + 1] - 1, 0); C.boite(x + xs[i], 8, z + xs[j], x + xs[i + 1] - 1, 8, z + xs[j + 1] - 1, v.RUINE); }
    C.boite(162, 9, -128, 164, 12, -124, 0); C.boite(162, 8, -128, 164, 8, -124, v.RUINE); C.boite(162, 9, -98, 164, 12, -94, 0); C.boite(162, 8, -98, 164, 8, -94, v.RUINE);
    // les passages secrets (fermés par des blocs invisibles et un mur qui glisse : voir PORTES)
    C.boite(97, 9, -138, 103, 11, -136, 0); C.boite(97, 8, -138, 103, 8, -136, v.RUINE); C.boite(222, 9, -137, 229, 11, -135, 0); C.boite(222, 8, -137, 229, 8, -135, v.RUINE); C.boite(161, 9, -74, 163, 12, -66, 0); C.boite(161, 8, -74, 163, 8, -66, v.RUINE);
    // du trésor à la crypte
    C.boite(161, 9, -52, 163, 12, -44, 0); C.boite(161, 8, -52, 163, 8, -44, v.RUINE);
    // LA CRYPTE : une grande nef voûtée, deux rangées de colonnes
    var c = Q.crypte; C.boite(c[0] - 1, 7, c[1] - 1, c[2], 24, c[3], v.STONE); for (x = c[0]; x < c[2]; x++) for (z = c[1]; z < c[3]; z++) { var w = abs(x + .5 - 162), h = w < 9 ? 15 + 7 * Math.sqrt(1 - w * w / 82) : 12 + 4 * Math.sqrt(max(0, 1 - (w - 13.5) * (w - 13.5) / 21)); for (k = 9; k < h; k++) C.set(x, k, z, 0); C.set(x, 8, z, (x + z) % 2 ? v.RUINE : v.MARBLE); }
    for (z = -38; z <= 0; z += 9) [-9, 8].forEach(function (w) { C.boite(162 + w - (w > 0 ? 0 : 1), 9, z, 162 + w + (w > 0 ? 1 : 0), 20, z + 1, v.STONE); C.boite(162 + w - (w > 0 ? 1 : 2), 9, z - 1, 162 + w + (w > 0 ? 2 : 1), 9, z + 2, v.STONE); });
    C.boite(154, 9, -2, 169, 9, 5, v.MARBLE); C.boite(155, 10, 0, 168, 10, 5, v.MARBLE);   // l'estrade de l'orgue
    C.boite(141, 9, -22, 143, 12, -20, 0); C.boite(141, 8, -22, 143, 8, -20, v.CONCRETE);   // la sortie vers le cimetière
    EBOULIS.forEach(function (q) { if (q[0] > 0) C.boite(q[0], q[1], q[2], q[3], q[4], q[5], v.GRAVEL); });
  }
  var zones = G.map(function (g) { return { id: 'gare-' + g.id, x: g.x, z: g.z, r: 104, f: function (C, v) { var a = G[(g.i + 13) % 14], b = G[(g.i + 1) % 14], d0 = mod(g.s - a.s, LT), d1 = mod(b.s - g.s, LT); tunnel(C, v, g.s - d0 / 2 - .5, g.s - 31); tunnel(C, v, g.s + 31, g.s + d1 / 2 + .5); gare(C, v, g); } }; });
  zones.push({ id: 'egouts', x: -315, z: 102, r: 150, f: egouts }, { id: 'catacombes', x: 163, z: -70, r: 118, f: cata });

  /* ---------- 5. LES IMAGES (carreaux, panneaux, affiches) ---------- */
  function toile(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
  function image(K, c, rep) { var t = new K.CanvasTex(c); t.colorSpace = 'srgb'; if (rep) { t.wrapS = t.wrapT = 1000; } t.anisotropy = 4; return t; }
  function hex(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }
  // le carreau blanc biseauté du métro : 4 x 8 carreaux pour 2 m x 2 m
  function carreaux(vieux) {
    return toile(256, 256, function (q) {
      for (var j = 0; j < 8; j++) for (var i = -1; i < 4; i++) { var x = i * 64 + (j % 2) * 32, y = j * 32, h = F.h1(i < 0 ? 3 : i, j), a = vieux ? [150 + h * 24, 166 + h * 20, 150 + h * 20] : [238 + h * 12, 240 + h * 10, 232 + h * 12]; function co(k) { return 'rgb(' + a.map(function (n) { return bas(min(255, n * k)); }).join(',') + ')'; }
        if (vieux && h > .9) a = [84, 86, 78]; q.fillStyle = vieux ? '#4a5048' : '#b9b8ae'; q.fillRect(x, y, 64, 32); q.fillStyle = co(1); q.fillRect(x + 1.5, y + 1.5, 61, 29); q.fillStyle = co(1.06); q.beginPath(); q.moveTo(x + 2, y + 2); q.lineTo(x + 62, y + 2); q.lineTo(x + 54, y + 9); q.lineTo(x + 10, y + 9); q.fill(); q.fillStyle = co(.86); q.beginPath(); q.moveTo(x + 2, y + 30); q.lineTo(x + 62, y + 30); q.lineTo(x + 54, y + 23); q.lineTo(x + 10, y + 23); q.fill(); q.fillStyle = co(.93); q.beginPath(); q.moveTo(x + 62, y + 2); q.lineTo(x + 62, y + 30); q.lineTo(x + 54, y + 23); q.lineTo(x + 54, y + 9); q.fill();
      }
      if (vieux) { for (var k = 0; k < 14; k++) { q.fillStyle = 'rgba(40,44,30,.16)'; var X = F.h1(k, 7) * 256; q.fillRect(X, 0, 3 + F.h1(k, 9) * 12, 256); } }
    });
  }
  function ecrit(q, t, x, y, taille, l) { q.font = '900 ' + taille + 'px "Lilita One","Trebuchet MS",sans-serif'; while (q.measureText(t).width > l && taille > 12) { taille -= 2; q.font = '900 ' + taille + 'px "Lilita One","Trebuchet MS",sans-serif'; } q.fillText(t, x, y); }
  function panneauNom(g) { return toile(512, 128, function (q) { q.fillStyle = g.fantome ? '#2a3430' : '#1b2450'; q.fillRect(0, 0, 512, 128); q.strokeStyle = g.fantome ? '#6a7a6a' : '#fff6de'; q.lineWidth = 6; q.strokeRect(8, 8, 496, 112); q.fillStyle = hex(g.c); q.fillRect(14, 96, 484, 18); q.fillStyle = g.fantome ? '#a8b8a4' : '#fff6de'; q.textAlign = 'center'; q.textBaseline = 'middle'; ecrit(q, tx(g.nom), 256, 54, 60, 460); if (g.fantome) { q.fillStyle = 'rgba(20,26,22,.55)'; for (var i = 0; i < 9; i++) q.fillRect(F.h1(i, 1) * 480, F.h1(i, 2) * 110, 20 + F.h1(i, 3) * 60, 4 + F.h1(i, 4) * 14); } }); }
  var PUBS = [['🧀', 'FROMAGE LE TROUÉ', 'Le meilleur, c\'est les trous !', '#ffd34d', '#7a3a10'], ['🧦', 'CHAUSSETTES SOLO', 'Vendues une par une.', '#7fe0ff', '#12305a'], ['🐌', 'ESCARGOT EXPRESS', 'Livré avant ton anniversaire.', '#b8f08a', '#1c4a2a'], ['🛁', 'SAVON BULLOR', 'Même les creepers sentent bon.', '#ffb8dc', '#5a1a4a'], ['🎺', 'CONCERT DES GRENOUILLES', 'Ce soir. Et demain. Et après.', '#c9b3ff', '#2a1a5a'], ['🥖', 'BAGUETTE DE 3 MÈTRES', 'Attention aux portes du métro.', '#ffe0a8', '#6a3a12']];
  function affiche(p) { return toile(256, 192, function (q) { var d = q.createLinearGradient(0, 0, 0, 192); d.addColorStop(0, '#fff'); d.addColorStop(1, p[3]); q.fillStyle = d; q.fillRect(0, 0, 256, 192); q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '86px sans-serif'; q.fillText(p[0], 128, 62); q.fillStyle = p[4]; ecrit(q, tx(p[1]), 128, 132, 26, 236); q.font = '700 15px "Trebuchet MS",sans-serif'; q.fillText(tx(p[2]), 128, 162); q.strokeStyle = p[4]; q.lineWidth = 6; q.strokeRect(3, 3, 250, 186); }); }
  function tx(t) { return KK && KK.tx ? KK.tx(t) : t; } var KK = null;
  // le plan de la ligne, sur le mur de chaque salle
  function planMural() { return toile(768, 384, function (q) { q.fillStyle = '#fffaf0'; q.fillRect(0, 0, 768, 384); q.strokeStyle = '#1b2450'; q.lineWidth = 8; q.strokeRect(4, 4, 760, 376); function X(x) { return 384 + x * .62; } function Y(z) { return 200 + z * .52; } q.beginPath(); for (var i = 0; i <= 120; i++) { var v = voie(LT * i / 120); q[i ? 'lineTo' : 'moveTo'](X(v.x), Y(v.z)); } q.strokeStyle = '#18a8a0'; q.lineWidth = 13; q.stroke(); q.textAlign = 'center'; q.textBaseline = 'middle'; G.forEach(function (g) { q.beginPath(); q.arc(X(g.x), Y(g.z), 11, 0, 7); q.fillStyle = g.fantome ? '#bbb' : '#fff'; q.fill(); q.lineWidth = 5; q.strokeStyle = g.fantome ? '#999' : hex(g.c); q.stroke(); q.fillStyle = g.fantome ? '#999' : '#1b2450'; var dy = g.z === -Z0 ? -26 : g.z === Z0 ? 26 : 0, dx = dy ? 0 : g.x > 0 ? -74 : 74; if (dy && g.i % 2) dy *= 1.7; ecrit(q, g.fantome ? '???' : tx(g.ville), X(g.x) + dx, Y(g.z) + dy, 17, 124); }); q.fillStyle = '#18a8a0'; ecrit(q, tx('LE MÉTRO DES CHOOPS'), 384, 180, 38, 420); q.fillStyle = '#1b2450'; ecrit(q, tx('Une seule ligne. Impossible de se perdre. Enfin, presque.'), 384, 222, 17, 430); }); }

  // peinture propre (les matières « usées » du jeu salissent tout le reste) : gares et rames sont briquées tous les matins
  function net(m) { m.userData.mcHeros = 1; return m; }
  function Lp(K, g, B, x, y, z) { return K.Ln(g, B, x || 0, y || 0, z || 0, M.propre || (M.propre = net(new K.Lambert({ vertexColors: true })))); }

  /* ---------- 6. LES MAILLAGES D'UNE GARE ---------- */
  // un profil [[w, y], ...] tiré de u0 à u1 ; l'intérieur est à gauche quand on suit le profil
  function ruban(K, pts, u0, u1, mat, ech, parent) {
    var n = pts.length, P3 = [], N = [], U = [], I = [], i, L = 0, T = []; for (i = 0; i < n - 1; i++) { var a = pts[i + 1][0] - pts[i][0], b = pts[i + 1][1] - pts[i][1], l = hyp(a, b) || 1; T.push([-b / l, a / l, l]); }
    for (i = 0; i < n; i++) { var p = T[max(0, i - 1)], q = T[min(n - 2, i)], nx = p[0] + q[0], ny = p[1] + q[1], ln = hyp(nx, ny) || 1; if (i) L += T[i - 1][2]; [u0, u1].forEach(function (u) { P3.push(pts[i][0], pts[i][1], -u); N.push(nx / ln, ny / ln, 0); U.push(u / ech, L / ech); }); if (i < n - 1) { var k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    var g = new K.Geo(); g.setAttribute('position', new K.Attr(new Float32Array(P3), 3)); g.setAttribute('normal', new K.Attr(new Float32Array(N), 3)); g.setAttribute('uv', new K.Attr(new Float32Array(U), 2)); g.setIndex(I); var m = new K.Mesh(g, mat); if (parent) parent.add(m); return m;
  }
  function plan(K, w, h, tex, x, y, z, ry, parent, basic) { var m = new K.Mesh(new K.Plan(w, h), net(new K[basic ? 'Basic' : 'Lambert']({ map: tex }))); m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m; }
  function lum(K, L, c, parent) { var g = new K.Group(); var m = new K.Basic({ color: c }); L.forEach(function (b) { var o = new K.Mesh(new K.Box(b[0], b[1], b[2]), m); o.position.set(b[3], b[4], b[5]); g.add(o); }); parent.add(g); return g; }
  function rails(K, g, u0, u1) { var B = [], u; [-2.1, 2.1].forEach(function (w) { [-.75, .75].forEach(function (e) { B.push([.1, .14, u1 - u0, w + e, 20.13, -(u0 + u1) / 2, 0xaab2bc]); }); for (u = u0 + .6; u < u1; u += LEGER ? 2.4 : 1.2) B.push([2.2, .07, .34, w, 20.03, -u, 0x5a4a3a]); }); K.Ln(g, B); }
  function construire(O, S, g) {
    var K = O.K, A = S.art, e = new K.Group(), v = g.fantome, mat = v ? A.vieux : A.blanc, i, pts = [], B = []; e.position.set(g.x, 0, g.z); e.rotation.y = g.yaw;
    // la voûte, puis les murs (coupés là où il y a une porte)
    for (i = 0; i <= 20; i++) { var a = PI * i / 20; pts.push([8.93 * cos(a), 25.5 + 4 * sin(a)]); } ruban(K, pts, -30, 30, mat, 2, e);
    var trous = v ? [] : [21, 25], serv = g.id === 'choops' || g.id === 'brumes' || v; [1, -1].forEach(function (k) {
      function mur(u0, u1, y0) { ruban(K, k > 0 ? [[8.93, y0], [8.93, 25.5]] : [[-8.93, 25.5], [-8.93, y0]], u0, u1, mat, 2, e); } var u = -30; if (serv && k > 0) { mur(-30, -28, 21); mur(-28, -25, 24.98); u = -25; } if (v) mur(u, 30, 21); else { mur(u, 21, 21); mur(21, 25, 24.98); mur(25, 30, 21); }
    });
    var c = g.c, sombre = v ? 0x3a443c : c;
    // bandes de couleur, corniches, nez de quai, bande jaune
    [1, -1].forEach(function (k) {
      var L = v ? [[-30, k > 0 ? -28 : -30], [k > 0 ? -25 : -30, 30]] : [[serv && k > 0 ? -25 : -30, 21], [25, 30]]; L.forEach(function (q) { if (q[1] > q[0]) B.push([.06, .36, q[1] - q[0], k * 8.9, 21.2, -(q[0] + q[1]) / 2, sombre]); }); B.push([.14, .22, 60, k * 8.88, 25.5, 0, sombre], [.3, .12, 60, k * 4.16, 20.98, 0, v ? 0x6a6a5a : 0xf4f0e0], [.28, .03, 60, k * 4.7, 21.015, 0, v ? 0x7a7040 : 0xffc81e], [.06, .9, 60, k * 4.02, 20.5, 0, 0x6a6e74]);
      // les bancs : sièges de couleur accrochés au mur
      [-20, -2, 15].forEach(function (u) { if (v && u === -2) return; for (i = 0; i < 3; i++) { var z = -(u + .35 + i * .66); B.push([.5, .08, .56, k * 8.5, 21.5, z, v ? 0x5a5038 : c], [.08, .5, .56, k * 8.78, 21.78, z, v ? 0x5a5038 : c]); } B.push([.3, .44, .1, k * 8.62, 21.24, -(u + .3), 0x3a3e46], [.3, .44, .1, k * 8.62, 21.24, -(u + 1.7), 0x3a3e46]); });
      // les rampes de lampes
      for (i = -25; i <= 25; i += 10) { B.push([.34, .12, 5.4, k * 6.1, 28.06, -i, v ? 0x3a3e38 : 0xe8ecf0]); B.push([.05, .5, .05, k * 6.1, 28.3, -i - 2, 0x8a8e94], [.05, .5, .05, k * 6.1, 28.3, -i + 2, 0x8a8e94]); }
      if (!v) lum(K, [-25, -15, -5, 5, 15, 25].map(function (i) { return [.22, .08, 5.2, k * 6.1, 27.97, -i]; }), 0xfff8e4, e); else if (k > 0) S.neonF = lum(K, [-15, 15].map(function (i) { return [.22, .08, 5.2, k * 6.1, 27.97, -i]; }), 0xb8ffcf, e);
      var nom = S.noms[g.id] || (S.noms[g.id] = image(K, panneauNom(g))), ry = k > 0 ? -PI / 2 : PI / 2; (v ? (k > 0 ? [18, -18] : [9, 22]) : k > 0 ? [-1, -19] : [0, 17, -22]).forEach(function (u) { plan(K, 5.2, 1.3, nom, k * 8.84, 24.2, -u, ry, e); B.push([.08, 1.5, 5.4, k * 8.9, 24.2, -u, v ? 0x2a302a : 0xd8b04a]); });
      if (!v && k < 0 && g.id !== 'ville') [-11, 9].forEach(function (u, n) { plan(K, 4, 3, S.pubs[(g.i * 2 + n) % 6], k * 8.82, 23.15, -u, ry, e); B.push([.08, 3.24, 4.24, k * 8.9, 23.15, -u, 0x2a4a8a]); });
    });
    rails(K, e, -30, 30);
    if (!v) {
      // la salle des billets
      var y0 = 33, H = 6; [[8.95, -PI / 2], [-8.95, PI / 2]].forEach(function (q) { [[-11, 5], [8, 11]].forEach(function (r) { ruban(K, q[0] > 0 ? [[q[0], y0], [q[0], y0 + H]] : [[q[0], y0 + H], [q[0], y0]], r[0], r[1], mat, 2, e); }); B.push([.08, .4, 16, q[0] * .996, 33.2, 3, c], [.1, .2, 22, q[0] * .996, 38.3, 0, c], [.1, .2, 22, q[0] * .996, 38.3, 0, c]); });
      plan(K, 9, 4.5, S.planMur, 0, 35.9, -10.94, 0, e); B.push([9.3, 4.8, .06, 0, 35.9, -10.98, 0x1b2450]);
      // tourniquets, guichet, distributeur, lampes
      [-8.5, -4.5, -.5, 3.5, 7.5].forEach(function (w, n) { var x = w + .5 - (n === 2 ? .5 : 0); B.push([1.6, 1.05, .8, x, 33.52, 2.5, 0xe8ecf0], [1.64, .1, .84, x, 34.1, 2.5, c], [.3, .2, .05, x + .4, 33.9, 2.92, 0x3aff8a]); }); [-5.8, -1.6, 1.6, 5.8].forEach(function (x) { B.push([1.1, .07, .07, x, 33.95, 2.5, 0xaab2bc]); });
      B.push([4, 1.1, .8, -3, 33.55, -2.5, 0x8a5c32], [4.2, .1, 1, -3, 34.12, -2.5, 0xd8b04a], [.12, 2.6, .12, -5, 35.3, -2.5, 0xd8b04a], [.12, 2.6, .12, -1, 35.3, -2.5, 0xd8b04a], [4.4, .5, .5, -3, 36.5, -2.5, c], [1.8, 2.2, 1, 7.9, 34.1, -7.9, 0xff8a2a], [1.5, .7, .06, 7.9, 34.7, -7.36, 0x10243a], [.6, .2, .06, 7.9, 33.9, -7.36, 0x10162c]);
      lum(K, [[1.3, .5, .03, 7.9, 34.7, -7.33]], 0x7ff0ff, e); lum(K, [[.3, .1, 7, -4.5, 38.9, 0], [.3, .1, 7, 4.5, 38.9, 0]], 0xfff8e4, e);
      var bi = image(K, toile(256, 40, function (q) { q.fillStyle = hex(c); q.fillRect(0, 0, 256, 40); q.fillStyle = '#fff'; q.textAlign = 'center'; q.textBaseline = 'middle'; ecrit(q, tx('BILLETS ET BONJOURS'), 128, 21, 26, 240); })); plan(K, 4.2, .46, bi, -3, 36.5, -2.22, 0, e, true); S.jette.push(bi);
      // l'escalier de la sortie et le jour tout en haut
      var so = image(K, toile(512, 96, function (q) { q.fillStyle = '#1b2450'; q.fillRect(0, 0, 512, 96); q.fillStyle = '#ffd34d'; q.textAlign = 'center'; q.textBaseline = 'middle'; ecrit(q, tx('SORTIE') + '  ☀️  ' + tx(g.ville), 256, 50, 46, 480); })); plan(K, 5.2, 1, so, 0, 37.5, 10.9, PI, e, true); S.jette.push(so);
      var jour = new K.Mesh(new K.Plan(4, 4), new K.Basic({ map: A.jour })); jour.position.set(0, 44, 22.9); jour.rotation.y = PI; e.add(jour); [-1.9, 1.9].forEach(function (x) { for (i = 0; i < 9; i++) B.push([.06, .06, 1.5, x, 34.4 + i, 12.5 + i, 0xd8b04a]); });
      // les flèches des quais : qui va où
      [[8.6, 1], [-8.6, -1]].forEach(function (q) { var n = G[mod(g.i + q[1], 14)]; if (n.fantome) n = G[mod(g.i + q[1] * 2, 14)]; var t = image(K, toile(384, 96, function (k) { k.fillStyle = '#fff6de'; k.fillRect(0, 0, 384, 96); k.fillStyle = hex(n.c); k.fillRect(0, 0, 84, 96); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = '900 62px "Lilita One",sans-serif'; k.fillText(q[1] > 0 ? 'A' : 'B', 42, 52); k.fillStyle = '#1b2450'; ecrit(k, tx('vers') + ' ' + tx(n.ville), 234, 50, 34, 284); })); plan(K, 3.6, .9, t, q[0] * .99, 36.9, -6.5, q[0] > 0 ? -PI / 2 : PI / 2, e, true); S.jette.push(t); });
    }
    if (v) K.Ln(e, B); else Lp(K, e, B); O.racine.add(e); e.traverse(function (o) { o.matrixAutoUpdate = true; }); return e;
  }
  // les rails entre deux gares
  function voies(O, s0, s1) {
    var K = O.K, B = [], q = {}, n = Math.round((s1 - s0) / 4), i, k, l = (s1 - s0) / n, c = voie((s0 + s1) / 2), g = new K.Group(); for (i = 0; i < n; i++) { [-2.1, 2.1].forEach(function (w) { [-.75, .75].forEach(function (e) { voie(s0 + (i + .5) * l, w + e, q); B.push([.1, .14, l * 1.08, q.x - c.x, .13, q.z - c.z, 0xaab2bc, 0, q.yaw]); }); for (k = 0; k < (LEGER ? 1 : 2); k++) { voie(s0 + (i + .25 + k * .5) * l, w, q); B.push([2.2, .07, .34, q.x - c.x, .03, q.z - c.z, 0x5a4a3a, 0, q.yaw]); } }); }
    K.Ln(g, B); g.position.set(c.x, 20, c.z); O.racine.add(g); return g;
  }

  /* ---------- 7. LA RAME ---------- */
  function voiture(K, tete, S) {
    var g = new K.Group(), L = function (g, B) { return Lp(K, g, B); }, cr = 0xfff2d4, tq = 0x18a8a0, or = 0xff8a2a, so = 0x2a3038, B = [], z, k, lo = 14;
    B.push([2.5, .2, lo, 0, .82, 0, so], [2.3, .05, lo - .2, 0, .945, 0, 0x7a8088], [2.62, .5, lo, 0, 3.02, 0, cr], [2.3, .22, lo - .1, 0, 3.34, 0, 0xd8dce0], [.1, .12, lo, -1.28, 2.84, 0, tq], [.1, .12, lo, 1.28, 2.84, 0, tq]);
    // côté gauche : plein avec ses fenêtres ; côté droit : trois portes
    var po = [-4.4, 0, 4.4]; [-1, 1].forEach(function (k) {
      function pan(a, b) { var m = (a + b) / 2, l = b - a; B.push([.1, .95, l, k * 1.27, 1.38, m, cr], [.12, .3, l, k * 1.275, 1.5, m, tq], [.1, .9, .16, k * 1.27, 2.3, a + .08, cr], [.1, .9, .16, k * 1.27, 2.3, b - .08, cr]); }
      pan(-7, -5.2); pan(-3.6, -.8); pan(.8, 3.6); pan(5.2, 7); po.forEach(function (z) { B.push([.12, .12, 1.6, k * 1.27, 2.78, z, or]); if (k < 0) B.push([.08, 1.8, .74, k * 1.25, 1.85, z - .4, or], [.08, 1.8, .74, k * 1.25, 1.85, z + .4, or]); });
    });
    // dedans : banquettes, barres, plafond
    [-2.2, 2.2].forEach(function (z) { [-1, 1].forEach(function (k) { B.push([.5, .12, 2.3, k * .95, 1.4, z, tq], [.1, .6, 2.3, k * 1.16, 1.75, z, tq], [.44, .42, 2.2, k * .95, 1.16, z, 0x4a525c]); }); B.push([.05, 2.1, .05, 0, 2, z * 2, 0xd8dce0]); }); [-.55, .55].forEach(function (x) { B.push([.04, .04, lo - 1, x, 2.66, 0, 0xd8dce0]); });
    // les roues et les bouts
    [-5, -3.6, 3.6, 5].forEach(function (z) { B.push([2, .6, .6, 0, .42, z, 0x1a1e24]); });
    [-1, 1].forEach(function (d) { var zz = d * 7; if (tete === d) { B.push([2.6, 1, .14, 0, 1.38, zz, or], [2.6, .34, .2, 0, .9, zz, so], [.2, 1, .14, -1.2, 2.3, zz, cr], [.2, 1, .14, 1.2, 2.3, zz, cr], [2.6, .3, .2, 0, 2.95, zz + d * .05, tq], [2.2, .14, .4, 0, .5, zz + d * .1, so]); } else B.push([.8, 2.1, .1, -.9, 1.85, zz, cr], [.8, 2.1, .1, .9, 1.85, zz, cr], [1.1, 1.9, .5, 0, 1.9, zz, 0x22262c]); });
    L(g, B); var ve = new K.Lambert({ color: 0xbfeaf4, transparent: true, opacity: .2, depthWrite: false }), V = [[-6.1, 1.5], [-2.2, 2.5], [2.2, 2.5], [6.1, 1.5]]; V.forEach(function (q) { var m = new K.Mesh(new K.Box(2.56, .86, q[1]), ve); m.position.set(0, 2.3, q[0]); g.add(m); });
    var bl = new K.Basic({ color: 0xfff6dc }), la = new K.Mesh(new K.Box(.3, .05, lo - 2), bl); la.position.set(0, 2.76, 0); g.add(la);
    if (tete) { var ro = new K.Basic({ color: tete < 0 ? 0xfff2c0 : 0xff3a3a }); [-.9, .9].forEach(function (x) { var p = new K.Mesh(new K.Box(.34, .24, .06), ro); p.position.set(x, 1.15, tete * 7.1); g.add(p); }); }
    // les portes de droite : deux vantaux par porte, qui glissent
    var P1 = new K.Group(), P2 = new K.Group(), d1 = [], d2 = []; po.forEach(function (z) { [[d1, -.4], [d2, .4]].forEach(function (q) { q[0].push([.07, .9, .76, 1.24, 1.4, z + q[1], or], [.07, .14, .76, 1.24, 2.68, z + q[1], or], [.07, .8, .1, 1.24, 2.24, z + q[1] - .33, or], [.07, .8, .1, 1.24, 2.24, z + q[1] + .33, or]); }); }); L(P1, d1); L(P2, d2); g.add(P1, P2); g.userData.portes = [P1, P2]; g.userData.mcHD = true; return g;
  }
  var RAMES = []; M.rames = RAMES;
  function Rame(O, n, sens) {
    var K = O.K, T = this, m = new K.Group(), v; this.sens = sens; this.n = n; this.s = PAR[sens > 0 ? 'nuages' : 'pont'].s; this.v = 0; this.etat = 'roule'; this.t = 0; this.p = 0; this.but = sens > 0 ? 0 : 1; this.express = null; this.cars = [-1, 0, 1].map(function (k) { var c = voiture(K, k === -1 ? -1 : k === 1 ? 1 : 0); m.add(c); return c; }); m.userData.mcHD = true;
    v = this.veh = F.volante(O, { kind: 'metro', nom: sens > 0 ? 'le métro (voie A)' : 'le métro (voie B)', modele: m, x: 0, y: 20.6, z: 0, yaw: 0, siege: { hide: true }, exitOff: 3.5, rayon: .1 });
    Object.defineProperty(v, 'enterR', { get: function () { return T.ouvert() && T.auQuai() ? 40 : -1; } });
    v.passagers = [[-.9, 1.5, -2.8], [-.9, 1.5, -1.8], [.9, 1.5, 1.8]]; v.boost = 1; v.armorMul = 0; v.rame = this; v.place = function () { }; K.boutons.metro = ['Plan', null, null, null];
    v.update = function (dt, inp, moi) { T.piloter(dt, inp, moi); }; v.camera = function (cam) { T.camera(cam); }; v.reset = function () { }; O.vehicule(v); this.regard = 0; this.pitch = 0; this.place();
  }
  var RP = Rame.prototype;
  RP.ouvert = function () { return this.etat === 'quai' && this.p > .6; };
  RP.gare = function () { return G[this.but]; };
  RP.auQuai = function () { var p = this.veh.game.player.pos, l = local(this.gare(), p.x, p.z); return p.y > 20 && p.y < 23.5 && l.w * this.sens > 3.5 && l.w * this.sens < 9.5 && abs(l.u) < 23; };
  RP.place = function () {
    var q = {}, v = this.veh, d = this.sens, i, c, a = {}; voie(this.s, d * 2.1, a); var yaw = a.yaw + (d < 0 ? PI : 0); v.pos.set(a.x, 20.6, a.z); v.yaw = yaw; v.model.position.set(a.x, 20.05, a.z); v.model.rotation.set(0, yaw, 0, 'YXZ');
    for (i = 0; i < 3; i++) { c = this.cars[i]; voie(this.s + d * (1 - i) * 14.3, d * 2.1, q); var dx = q.x - a.x, dz = q.z - a.z, cs = cos(yaw), sn = sin(yaw); c.position.set(dx * cs - dz * sn, 0, dx * sn + dz * cs); c.rotation.y = q.yaw + (d < 0 ? PI : 0) - yaw; c.userData.portes[0].position.z = -.72 * this.p; c.userData.portes[1].position.z = .72 * this.p; }
  };
  RP.vers = function (i) { return mod((G[i].s - this.s) * this.sens, LT); };
  RP.suivante = function () { var i = this.but, n = 0; do { i = mod(i + this.sens, 14); n++; } while (n < 15 && !(this.express != null ? i === this.express : !G[i].fantome || M.fantomeOuverte)); this.but = i; };
  // à pied, caméra dans une voiture à quai (on recule pour taguer un mur) : cette voiture s'efface
  RP.efface = function (O, moi) {
    var cam = O.game.camera.position, V = this._e || (this._e = new O.K.V3()), proche = !moi && this.pres(O, 40);
    this.cars.forEach(function (c) { var d = false; if (proche) { V.copy(cam); c.worldToLocal(V); d = abs(V.x) < 1.9 && abs(V.z) < 7.6 && V.y > -.5 && V.y < 4.2; } c.visible = !d; });
  };
  RP.avance = function (dt, O) {
    this.efface(O, O.game.player.vehicle === this.veh);
    var P = O.game.player, moi = P.vehicle === this.veh, d, vm, ami = null; if (O.game.duo && O.game.duo.amis) try { O.game.duo.amis().forEach(function (a) { if (a.vehLocal === this.veh) ami = a; }, this); } catch (e) { } if (!ami && O.game.duo && O.game.duo.ami && O.game.duo.ami.vehLocal === this.veh) ami = O.game.duo.ami;
    if (ami && !moi) { this.s = projette(this.veh.pos.x, this.veh.pos.z); this.place(); return; }   // un ami est à bord de la sienne : ma rame suit
    if (this.conduite) { this.conduire(dt, O); return; }
    if (this.etat === 'quai') {
      this.v = 0; this.t -= dt; this.p = min(1, this.p + dt * 1.6); if (this.t < .9) this.p = max(0, this.t * 1.1);
      if (this.t <= 0) { if (M.retiens && M.retiens(this)) { this.t = 1.5; return; } this.p = 0; this.etat = 'roule'; this.suivante(); if (moi || this.pres(O, 45)) O.son('door', { pitch: .8 }); if (moi) O.toast('🚇 ' + 'Prochaine gare : ' + this.gare().nom + ' (' + this.gare().ville + ')', '#8ff0e0'); } this.place(); return;
    }
    d = this.vers(this.but); if (d > LT - 3) d = 0; vm = min(this.express != null && moi ? 40 : 26, Math.sqrt(2 * 5.5 * d) + .15);
    // quelqu'un marche sur la voie : on klaxonne et on attend
    if (!moi && P.pos.y < 20.9 && P.pos.y > 19 && ecart(P.pos.x, P.pos.z) < 5) { var av = mod((projette(P.pos.x, P.pos.z) - this.s) * this.sens, LT); if (av > 15 && av < 75) { vm = av < 34 ? 0 : min(vm, (av - 30) * .5); if (!this.klax || O.t > this.klax) { this.klax = O.t + 5; O.son('horn'); O.toast('🚇 Un métro arrive ! Remonte vite sur le quai ou colle-toi au mur.', '#ffd34d'); } } }
    this.v += max(-9 * dt, min(6 * dt, vm - this.v)); this.v = max(0, min(this.v, vm < .01 ? this.v : 60)); var pas = min(d, this.v * dt); this.s = mod(this.s + this.sens * pas, LT);
    if (d < .06) { this.s = G[this.but].s; this.v = 0; this.etat = 'quai'; this.t = 9; this.p = 0; if (moi) { var g = this.gare(); if (this.express === this.but) this.express = null; O.toast('🔔 ' + g.nom + ' ! ' + g.ville + '. [E] pour descendre.', '#8ff0e0', true); this.t = 12; M.arriveEn = g.id; } if (moi || this.pres(O, 45)) { O.son('door'); O.son('pickup'); } }
    this.place();
  };
  RP.pres = function (O, r) { return this.veh.pos.distanceTo(O.game.player.pos) < r; };
  // mode conducteur : Z ou flèche haut pour avancer, S pour freiner (mission « Conducteur d'un jour »)
  RP.conduire = function (dt, O) {
    var inp = O.game.input, av = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') || inp.down('Space') ? 1 : 0); if (inp.stick && abs(inp.stick.y) > .2) av = -inp.stick.y; if (F.enCine() || O.game.player.vehicle !== this.veh) av = -1; if (this.p > 0) av = -1;
    this.v = max(0, min(30, this.v + (av > 0 ? 7 * av : av < 0 ? 11 * av : -1.2) * dt)); this.s = mod(this.s + this.sens * this.v * dt, LT); this.place();
  };
  RP.piloter = function (dt, inp, moi) {
    if (!moi) { this.dedans = false; return; } var O = this.veh.O, a = O.game.audio; if (!this.dedans) { this.dedans = true; this.regard = 0; this.pitch = 0; if (!M.vuPlan) { M.vuPlan = 1; O.toast('🗺️ Clic (ou bouton Plan) : choisir ta gare. Le métro part tout seul.', '#8ff0e0', true); } }
    if (!planEl || !planEl.ouvert) { var S = O.K.reglages.sensitivity * (inp.locked ? 1 : 1.2); this.regard -= inp.mouse.dx * S; this.pitch = max(-1, min(1, this.pitch - inp.mouse.dy * S)); O.game.player.yaw = this.veh.yaw + this.regard; if (!this.conduite) { var ap = inp.mouse.left || inp.fire || inp.hit('Space'); if (ap && !this.appui && O.t > (this.antiP || 0)) M.plan(O, this); this.appui = ap; } }
    if (a && a.setEngine) a.setEngine('car', .08 + this.v / 40 * .35);
  };
  RP.camera = function (cam) {
    var c = this.conduite ? this.cars[0] : this.cars[1], V = this._v || (this._v = new this.veh.O.K.V3()), q = this.v > 2 ? sin(performance.now() * .019) * .012 : 0; V.set(this.conduite ? -.1 : -.25, 2.52 + q, this.conduite ? -6.1 : .9); c.updateWorldMatrix(true, false); c.localToWorld(V); cam.position.copy(V); cam.up.set(0, 1, 0);
    var y = this.veh.yaw + c.rotation.y + this.regard + (this.conduite ? 0 : -.75), p = this.pitch; V.set(V.x - sin(y) * cos(p), V.y + sin(p), V.z - cos(y) * cos(p)); cam.lookAt(V); if (abs(cam.fov - 72) > .5) { cam.fov = 72; cam.updateProjectionMatrix(); }
  };

  /* ---------- 8. LE PLAN : choisir sa gare (flèches puis E, ou on touche) ---------- */
  var planEl = null;
  function creerPlan() {
    if (planEl) return planEl; var st = document.createElement('style'); st.textContent = '#metro-plan{position:fixed;inset:0;z-index:46;display:none;align-items:center;justify-content:center;background:rgba(8,12,30,.6)}#metro-plan.on{display:flex}#metro-plan>div{position:relative;width:min(900px,96vw);height:min(470px,88vh);background:#fffaf0;border:6px solid #1b2450;border-radius:22px;box-sizing:border-box;font-family:var(--text,Nunito,system-ui)}#metro-plan svg{position:absolute;inset:0;width:100%;height:100%}#metro-plan h2{position:absolute;left:50%;top:47%;transform:translate(-50%,-50%);margin:0;color:#18a8a0;font:400 clamp(18px,3.4vw,34px)/1.1 var(--title,Lilita One,system-ui);text-align:center;width:60%}#metro-plan h2 small{display:block;color:#1b2450;font:800 clamp(12px,1.7vw,16px)/1.35 var(--text,system-ui);margin-top:8px}#metro-plan button{position:absolute;transform:translate(-50%,-50%);min-width:44px;min-height:40px;border:0;background:none;color:#1b2450;font:800 clamp(10px,1.35vw,14px)/1.1 var(--text,system-ui);cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;padding:2px 4px;max-width:112px}#metro-plan button i{width:18px;height:18px;border-radius:50%;background:#fff;border:5px solid var(--c);box-sizing:content-box;flex:none}#metro-plan button.ici i{background:#ffd34d}#metro-plan button.sel{background:#1b2450;color:#fff;border-radius:12px}#metro-plan button.ferme{opacity:.45}#metro-plan .x{right:-4px;top:4px;left:auto;transform:none;font-size:22px;color:#e8473f}'; document.head.appendChild(st);
    planEl = document.createElement('div'); planEl.id = 'metro-plan'; document.body.appendChild(planEl);
    window.addEventListener('keydown', function (e) {
      if (!planEl.ouvert) return; var c = e.code, n = c === 'ArrowRight' || c === 'KeyD' || c === 'ArrowDown' || c === 'KeyS' ? 1 : c === 'ArrowLeft' || c === 'KeyA' || c === 'ArrowUp' || c === 'KeyW' ? -1 : 0; if (n) { do planEl.sel = mod(planEl.sel + n, 14); while (ferme(G[planEl.sel])); marque(); } else if (c === 'KeyE' || c === 'Enter' || c === 'Space') choisir(planEl.sel); else if (c === 'Backspace' || c === 'KeyQ' || c === 'KeyX') fermerPlan(); else if (c === 'Escape') { fermerPlan(); return; } else return; e.preventDefault(); e.stopImmediatePropagation();
    }, true);
    return planEl;
  }
  function ferme(g) { return g.fantome && !M.fantomeOuverte; }
  function marque() { [].forEach.call(planEl.querySelectorAll('button[data-i]'), function (b) { b.classList.toggle('sel', +b.dataset.i === planEl.sel); }); }
  function fermerPlan() { if (planEl && planEl.ouvert) { planEl.ouvert = false; planEl.classList.remove('on'); RAMES.forEach(function (T) { T.antiP = planEl.O.t + .5; T.appui = true; }); } }
  M.plan = function (O, T) {
    creerPlan(); var P = O.game.player.pos, ici = T && T.etat === 'quai' ? T.gare() : gareDe(P.x, P.z); planEl.O = O; planEl.T = T || null; planEl.ici = ici.i; planEl.ouvert = true; planEl.sel = T && T.express != null ? T.express : mod(ici.i + 1, 14); if (ferme(G[planEl.sel])) planEl.sel = mod(planEl.sel + 1, 14);
    var d = document.createElement('div'), h = '<svg viewBox="0 0 100 100" preserveAspectRatio="none"><rect x="9" y="17" width="82" height="62" rx="9" ry="14" fill="none" stroke="#18a8a0" stroke-width="2.2" vector-effect="non-scaling-stroke" style="stroke-width:11px"/></svg><h2>' + tx('Où veux-tu aller ?') + '<small>' + tx(document.documentElement.classList.contains('touch') ? 'Touche une gare.' : 'Flèches pour choisir, E pour partir, X pour fermer.') + '</small></h2><button class="x">✕</button>'; d.innerHTML = h;
    G.forEach(function (g) { var b = document.createElement('button'), i = document.createElement('i'), t = document.createElement('span'), x = 50 + g.x / X0 * 41, y = 48 + g.z / Z0 * 31; b.dataset.i = g.i; b.style.cssText = 'left:' + x + '%;top:' + (y + (g.z === -Z0 ? -3 : g.z === Z0 ? 4 : 0)) + '%;--c:' + hex(g.c); t.textContent = ferme(g) ? '???' : tx(g.ville); if (abs(g.z) !== Z0) { b.style.flexDirection = g.x > 0 ? 'row-reverse' : 'row'; b.style.maxWidth = '150px'; b.style.transform = g.x > 0 ? 'translate(calc(-100% + 18px),-50%)' : 'translate(-18px,-50%)'; } if (g.z === -Z0) b.append(t, i); else b.append(i, t); if (g === ici) b.classList.add('ici'); if (ferme(g)) b.classList.add('ferme'); b.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); choisir(g.i); }); d.appendChild(b); });
    d.querySelector('.x').addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); fermerPlan(); }); planEl.innerHTML = ''; planEl.appendChild(d); planEl.classList.add('on'); marque(); O.son('click');
  };
  M.planOuvert = function () { return !!(planEl && planEl.ouvert); };
  function choisir(i) {
    var g = G[i], O = planEl.O, T = planEl.T, ici = planEl.ici; if (ferme(g)) { O.son('wrong'); O.toast('🚧 Cette gare est fermée depuis très longtemps...', '#c8d8c8'); return; } fermerPlan(); if (i === ici && (!T || T.etat === 'quai')) { O.toast('Tu y es déjà !', '#8ff0e0'); return; } O.son('gate'); M.express(O, g.id, T);
  }
  // le voyage express : un bout de tunnel, un fondu, et on entre dans la bonne gare
  M.express = function (O, id, T) {
    var g = PAR[id], P = O.game.player, ici; if (!T) { ici = gareDe(P.pos.x, P.pos.z); var a = mod(g.s - ici.s, LT); T = RAMES[a <= LT / 2 ? 0 : 1]; O.fondu(function () { T.conduite = null; T.but = ici.i; T.s = ici.s; T.etat = 'quai'; T.t = 2; T.p = 0; T.v = 0; T.express = g.i; T.saut = 0; T.place(); O.game.vehicles.enter(T.veh); }); return; }
    T.express = g.i; T.saut = 0; if (T.etat === 'quai') T.t = min(T.t, 1); else T.but = g.i;
  };
  function ticExpress(dt, O) {
    var T = RAMES.filter(function (t) { return O.game.player.vehicle === t.veh; })[0]; if (!T || T.express == null || T.etat !== 'roule' || T.but !== T.express || T.saut) return; var d = T.vers(T.but); if (d < 330 || T.v < 20) return; T.depart = (T.depart || 0) + dt; if (T.depart < 2.6) return; T.depart = 0; T.saut = 1; O.fondu(function () { if (T.express == null) return; T.s = mod(G[T.express].s - T.sens * 150, LT); T.v = 32; T.place(); O.game.player.pos.copy(T.veh.pos); });
  }

  /* ---------- 9. LE MONDE ---------- */
  var PALS = {
    gare: { top: 0x1a2030, bottom: 0x2a3040, fog: 0x2c3242, sun: 0xfff2d8, hs: 0xfff6e6, hg: 0xb8b2a6, near: 34, far: 120, sunI: .35, elev: 70, hi: 2.3, exp: 1, bloom: .55, stars: 0 },
    tunnel: { top: 0x0a0e16, bottom: 0x10141c, fog: 0x10151f, sun: 0xffe0b0, hs: 0xb8c4d8, hg: 0x6a6660, near: 14, far: 96, sunI: .2, elev: 70, hi: 1.5, exp: 1, bloom: .7, stars: 0 },
    fantome: { top: 0x06100e, bottom: 0x0a1614, fog: 0x0c1a18, sun: 0xa0ffd0, hs: 0x9ad0b8, hg: 0x4a5a50, near: 12, far: 78, sunI: .15, elev: 70, hi: 1.7, exp: 1, bloom: .8, stars: 0 },
    egouts: { top: 0x0a1210, bottom: 0x101a14, fog: 0x14221a, sun: 0xffe0a0, hs: 0xd0dcb0, hg: 0x6a6a4a, near: 12, far: 74, sunI: .2, elev: 70, hi: 1.55, exp: 1, bloom: .55, stars: 0 },
    cata: { top: 0x0e0a08, bottom: 0x160e0a, fog: 0x1a120c, sun: 0xffc080, hs: 0xffd8a8, hg: 0x6a5040, near: 14, far: 66, sunI: .25, elev: 70, hi: 1.9, exp: 1, bloom: .7, stars: 0 },
    crypte: { top: 0x0c0a18, bottom: 0x141026, fog: 0x181230, sun: 0xc0b0ff, hs: 0xc8b8ff, hg: 0x5a4a78, near: 16, far: 84, sunI: .2, elev: 70, hi: 1.5, exp: 1, bloom: .8, stars: 0 }
  };
  function palette(O) { var P = O.game.player, p = P.pos, l = M.ici = lieu(p.x, p.y + .1, p.z); if (P.vehicle && P.vehicle.rame && l === 'tunnel' && P.vehicle.rame.vers(P.vehicle.rame.but) < 62) l = 'gare'; return PALS[l]; }
  if (LEGER) Object.keys(PALS).forEach(function (k) { PALS[k].hi *= 1.3; PALS[k].bloom = 0; });
  M.arrivee = function (id) {
    var g = PAR[id], p; if (g && !g.fantome) { p = P(g, -8.5, 0); return { x: p[0], y: 33, z: p[1], yaw: g.yaw }; } if (g) { p = P(g, 10, 6); return { x: p[0], y: 21, z: p[1], yaw: g.yaw }; }
    var e = M.ECHELLES.filter(function (q) { return q.id === id; })[0]; if (e) return { x: e.x, y: 9, z: e.z, yaw: PI }; if (id === 'crypte') return { x: 145.5, y: 9, z: -20.5, yaw: -PI / 2 }; return M.arrivee('ville');
  };
  // où l'on ressort sur la carte du jeu (monde-metro-porte.js peut corriger la hauteur)
  M.CRYPTE_CARTE = { x: 148, z: 116 };
  M.sortie = function (id) { var g = PAR[id], c = g ? g.carte : id === 'crypte' ? M.CRYPTE_CARTE : (M.ECHELLES.filter(function (q) { return q.id === id; })[0] || {}).carte; if (!c) return null; var o = M.porteSortie && M.porteSortie(id); return o || { x: c.x + .5, y: 22, z: c.z + .5 }; };
  M.aller = function (id, retour) { var o = { arrivee: M.arrivee(id), texte: PAR[id] ? 'Gare « ' + PAR[id].nom + ' ». Attention à la marche...' : id === 'crypte' ? 'Des marches usées descendent sous le cimetière...' : 'Attention, ça glisse et ça sent un peu la chaussette...' }; if (retour) o.retour = retour; if (MM.actuel() === 'souterrains') { var O = MM.outils(), a = o.arrivee; O.fondu(function () { O.tp(a.x, a.y, a.z, a.yaw); }); return true; } return MM.aller('souterrains', o); };

  MM.monde({
    id: 'souterrains', nom: 'Le Métro des Choops', texte: 'Attention à la marche en descendant...', couleur: '#18a8a0', rayon: 640, centre: { x: 0, z: 0 }, texteLimite: '🧱 Rien par là, juste de la roche.',
    arrivee: function () { return M.arrivee('ville'); }, terrain: terrain, zones: zones, palette: palette, soleil: { x: .3, y: 1, z: .2 },
    musique: function () { var l = M.ici; return l === 'gare' ? 'ville' : l === 'tunnel' ? 'maitre' : 'crypte'; },
    protege: function (x, y, z, O) { if (O.W.edits.has(x + ',' + y + ',' + z)) return false; var b = O.W.get(x, y, z), v = O.v; if (b === 0) return ecart(x, z) < 6 && y < 27; for (var i = 0; i < EBOULIS.length; i++) { var q = EBOULIS[i]; if (x >= q[0] && x <= q[3] && y >= q[1] && y <= q[4] && z >= q[2] && z <= q[5]) return false; } return b !== v.DIRT; },
    mission: function (O) { var m = M.missions; return m ? m.mission(O) : null; }
  });

  /* ---------- 10. LE DÉCOR : construit près du joueur, caché plus loin ---------- */
  MM.module('souterrains', {
    id: 'decor', etat: function () { return { vus: {} }; },
    init: function (O) {
      var K = KK = O.K, self = this; M.O = O; this.art = { blanc: net(new K.Lambert({ map: image(K, carreaux(false), true) })), vieux: new K.Lambert({ map: image(K, carreaux(true), true) }), jour: image(K, toile(64, 64, function (q) { var d = q.createLinearGradient(0, 0, 0, 64); d.addColorStop(0, '#9fdcff'); d.addColorStop(1, '#fffbe8'); q.fillStyle = d; q.fillRect(0, 0, 64, 64); })) };
      this.pubs = PUBS.map(function (p) { return image(K, affiche(p)); }); this.planMur = image(K, planMural()); this.noms = {}; this.jette = []; this.g = {}; this.r = {}; RAMES.length = 0; RAMES.push(new Rame(O, 0, 1), new Rame(O, 1, -1)); this.gens = {};
      this.lampes = (LEGER ? [] : [0, 1]).map(function () { var l = new K.Point(0xffc890, 0, 20, 1.6); O.racine.add(l); return l; }); this.tl = 0;
      // on ne saute pas d'une rame qui roule
      var V = O.game.vehicles; if (!V.metroSortie) { V.metroSortie = true; var ex = V.exit; V.exit = function (t) { var v = O.game.player.vehicle; if (v && v.rame && !t && MM.actuel() === 'souterrains' && !v.rame.ouvert()) { M.O.toast(v.rame.conduite ? '🚇 Arrête d\'abord la rame dans une gare.' : '🚇 Attends la prochaine gare pour descendre.', '#ffd34d'); return; } var r = ex.apply(this, arguments); if (v && v.rame) { v.rame.express = null; v.rame.saut = 0; if (!t) { var g = v.rame.gare(), q = P(g, 0, v.rame.sens * 6.4); M.O.game.player.pos.set(q[0], 21.05, q[1]); M.O.game.player.yaw = g.yaw + (v.rame.sens > 0 ? PI / 2 : -PI / 2); } } return r; }; }
      MM.M_graff = null; if (window.MCGraffiti) try { if (MCGraffiti.entrerMetro) MCGraffiti.entrerMetro(); if (MCGraffiti.mur) M.MURS.forEach(function (m) { MCGraffiti.mur({ id: m.id, nom: 'Mur du métro', x: m.x, y: m.y + m.h / 2, z: m.z, yaw: m.yaw, w: m.l, h: m.h, monde: 'souterrains', racine: O.racine }); }); } catch (e) { console.error('metro graffiti', e); }
      voyageurs(O, this); this.maj(O, true);
    },
    fin: function () { fermerPlan(); var self = this; this.jette.concat(this.pubs, [this.planMur, this.art.jour, this.art.blanc.map, this.art.vieux.map], Object.keys(this.noms).map(function (k) { return self.noms[k]; })).forEach(function (t) { try { t.dispose(); } catch (e) { } }); RAMES.length = 0; },
    maj: function (O, tout) {
      var p = O.game.player.vehicle ? O.game.player.vehicle.pos : O.game.player.pos, self = this; var fait = false; G.forEach(function (g, i) { var n = G[(i + 1) % 14], d = hyp(p.x - g.x, p.z - g.z), e = self.g[i]; if (!e && d < 190 && (!fait || tout)) { e = self.g[i] = construire(O, self, g); fait = true; } if (e) e.visible = d < 165; var m = voie(g.s + mod(n.s - g.s, LT) / 2), dr = hyp(p.x - m.x, p.z - m.z), r = self.r[i]; if (!r && dr < 180 && (!fait || tout)) { r = self.r[i] = voies(O, g.s + 30, g.s + mod(n.s - g.s, LT) - 30); fait = true; } if (r) r.visible = dr < 165; });
    },
    update: function (dt, O) {
      var P = O.game.player, p = P.pos, self = this, i; M.ici = lieu(p.x, p.y + .1, p.z); if (O.tic % 10 === 0) this.maj(O); RAMES.forEach(function (T) { T.avance(dt, O); }); ticExpress(dt, O); if (P.vehicle && P.vehicle.rame) { p.copy(P.vehicle.pos); }
      // je suis sur un quai : la rame de ce quai n'est jamais à plus de quelques secondes
      if (M.ici === 'gare' && !P.vehicle && O.tic % 30 === 0) { var g = gareDe(p.x, p.z), l = local(g, p.x, p.z); if (p.y < 26 && abs(l.w) > 4) { var T = RAMES[l.w > 0 ? 0 : 1], ve = T.vers(g.i); if (!T.conduite && !T.occupe && !T.bloque && T.etat === 'roule' && ve > 190) { T.s = mod(g.s - T.sens * 140, LT); T.but = g.i; T.v = 26; T.place(); } } }
      if (this.neonF) { var k = sin(O.t * 21) + sin(O.t * 8.3) > -1.1 ? 1 : .15; this.neonF.children[0].material.color.setRGB(.5 * k, .72 * k, .58 * k); }
      // les lumières suivent le joueur
      this.tl -= dt; if (this.tl <= 0) { this.tl = .4; var L = (M.feux || []).filter(function (f) { return !f.si || f.si(); }).map(function (f) { return [hyp(f.x - p.x, f.y - p.y, f.z - p.z), f]; }).filter(function (q) { return q[0] < 34; }).sort(function (a, b) { return a[0] - b[0]; }); this.lampes.forEach(function (l, i) { var q = L[i]; l.f = q ? q[1] : null; if (q) { l.position.set(q[1].x + (q[1].ox || 0), q[1].y - .1, q[1].z + (q[1].oz || 0)); l.color.set(q[1].c || 0xffb060); } }); }
      this.lampes.forEach(function (l, i) { var f = l.f, v = f ? (f.i || 22) * .5 * (1 + .12 * sin(O.t * 11 + i * 3) + .08 * sin(O.t * 17.3)) : 0; l.intensity += (v - l.intensity) * min(1, dt * 6); });
      if (M.planOuvert() && planEl.T && P.vehicle !== planEl.T.veh) fermerPlan(); if (P.vehicle) return;
      // la sortie, le plan mural
      var ga = gareDe(p.x, p.z), lo = local(ga, p.x, p.z); if (!ga.fantome && p.y > 31) { if (lo.u < -17 && O.pressE('remonter à ' + ga.ville + ' ☀️')) { var s = M.sortie(ga.id); MM.retour(s); return; } if (lo.u > 8 && abs(lo.w) < 4.6 && !M.planOuvert() && O.pressE('choisir une gare sur le plan 🗺️')) M.plan(O, null); if (lo.u > 5 && lo.u < 9 && lo.w > 4.4 && lo.w < 8 && O.pressE('appuyer sur le distributeur 🎟️')) this.distributeur(O, ga); }
      if (!this.s.vus[ga.id] && M.ici === 'gare') { this.s.vus[ga.id] = 1; var vus = this.s.vus, n = G.filter(function (q) { return vus[q.id] && !q.fantome; }).length; O.toast('🚇 ' + ga.nom + ' : ' + ga.ville + ' (gare ' + n + ' sur 13)', '#8ff0e0'); if (n === 13) O.bravo({ title: 'TOUTE LA LIGNE !', text: 'Tu as visité les 13 gares du métro des Choops.', sub: 'Poinçon va en parler à tout le monde', color: '#18a8a0' }, 150, 'métro'); }
      else if (M.ici !== 'gare' && M.ici !== 'tunnel' && !this.s.vus[M.ici]) { this.s.vus[M.ici] = 1; O.toast({ fantome: '👻 Une gare oubliée...', egouts: '🐀 Les égouts de Choops-sur-Mer', cata: '💀 Les catacombes', crypte: '👑 La crypte du roi' }[M.ici], '#8ff0e0', true); }
      // tombé sur les rails : un petit coup de pouce pour remonter
      if (p.y < 20.6 && M.ici === 'gare' && abs(lo.w) < 4 && O.pressE('remonter sur le quai')) { var q = P2(ga, max(-28, min(28, lo.u)), lo.w > 0 ? 5.5 : -5.5); p.set(q[0], 21.05, q[1]); P.vel.set(0, 0, 0); }
    },
    distributeur: function (O, g) { var L = ['Bzzt. Votre ticket... est un biscuit. Bon appétit !', 'Bzzt. Ce distributeur distribue surtout des blagues. Que fait une fraise sur un cheval ? Tagada, tagada !', 'Bzzt. Rendu de la monnaie : zéro. Rendu du sourire : un.']; if (M.surDistributeur && M.surDistributeur(O, g)) return; this.nD = ((this.nD == null ? -1 : this.nD) + 1) % L.length; O.son('coin'); O.dire({ ico: '🎟️', nom: 'Distributeur', col: '#ff8a2a', pitch: 2 }, L[this.nD]); }
  });
  var P2 = P;

  M.decouvert = function (k) { var d = MM.lire('souterrains', 'decor'); return !!(d && d.vus && d.vus[k]); };

  /* ---------- la grande carte (carte.js) : les bouches, et les six missions ---------- */
  (window.MCCarteAjouts = window.MCCarteAjouts || []).push(function (C) {
    G.forEach(function (g) { if (g.carte) C.lieu({ id: 'metro-' + g.id, ico: '🚇', nom: 'Métro « ' + g.nom + ' »', x: g.carte.x, z: g.carte.z, y: 22, genre: 'service', etage: 'bas', r: 12 }); });
    C.lieu({ id: 'metro-crypte', ico: '👑', nom: 'La crypte du roi', x: 148, z: 119, y: 23, genre: 'lieu', etage: 'bas', r: 8, si: function () { return M.decouvert('crypte'); } });
    M.ECHELLES.forEach(function (e, i) { C.lieu({ id: 'metro-' + e.id, ico: '🐀', nom: 'Plaque d\'égout ' + (i + 1), x: e.carte.x, z: e.carte.z, y: 22, genre: 'service', etage: 'bas', r: 6, si: function () { return M.decouvert('egouts'); } }); });
    (M.LISTE || []).forEach(function (d, i) { var n = function () { var s = MM.lire('souterrains', 'missions'); return s && s.m || 0; }; C.quete({ id: 'metro-' + d.id, ico: d.ic, nom: d.t, gain: (d.gagne.n || 60) + ' pièces', etat: function () { var m = n(), s = MM.lire('souterrains', 'missions'); return m > i ? 3 : m < i ? 0 : s && s['e' + i] ? 2 : 1; }, quoi: function () { return 'Descends dans une bouche de métro et parle à Poinçon, la taupe chef de gare.'; }, ou: function () { return { x: -48, z: 13, y: 22 }; }, combien: function () { return ''; } }); });
  });

  /* ---------- 11. LES VOYAGEURS ---------- */
  var GENS = [['Madame Strapontin', '👵', { haut: 0x8a4a9a, cheveux: 0xd8d8e0, chignon: 1, lunettes: 1 }, ['J\'attends le métro depuis 1987. Enfin, celui d\'avant était trop plein.', 'Tu sais ce qui est jaune et qui attend ? Jonathan !']], ['Tuba le musicien', '🎺', { haut: 0xd23b3b, chapeau: 'bandana', moustache: 0x3a2a1a }, ['Pouet ! Je joue pour les gens pressés. Ils applaudissent en courant.', 'Ma plus belle chanson s\'appelle « Attention à la fermeture des portes ».']], ['Léon le Lent', '🐌', { haut: 0x4a8a4a, chapeau: 'paille' }, ['J\'ai encore raté la rame. C\'est la neuvième.', 'Un jour, je serai à l\'heure. Peut-être demain. Ou après.']], ['Professeur Ticket', '🎓', { haut: 0x2a4a8a, barbe: 0xe8e8e8, lunettes: 1 }, ['Le sais-tu ? Entre deux gares, la rame va plus vite qu\'un cheval au galop !', 'Il paraît qu\'une gare a disparu du plan. Regarde bien par la fenêtre, entre Val-Fleuri et Choops-sur-Mer...']], ['Mina', '👧', { haut: 0xffb13a, couettes: 1, taille: .75 }, ['Moi, je compte les pigeons. Zéro. Je crois qu\'ils ont pris le bus.', 'Si tu marches sur les lignes du quai, tu as perdu. J\'ai déjà perdu.']], ['Monsieur Parapluie', '☂️', { haut: 0x3a3e4a, chapeau: 'marin', couleurChapeau: 0x3a3e4a }, ['Il ne pleut jamais dans le métro. C\'est louche.', 'J\'ai perdu mon parapluie dans la rame A. Ou B. Ou Z.']], ['Zaza Baguette', '🥖', { haut: 0xf4f4f4, bas: 0x8a5c32, cheveuxLongs: 1, cheveux: 0xb5651d }, ['Je livre du pain sous la terre. Les taupes adorent la croûte.', 'Une crypte sous le cimetière, tu te rends compte ? Quelqu\'un y a très mal dormi.']]];
  function voyageurs(O, S) {
    G.forEach(function (g, i) { if (g.fantome) return; (LEGER ? [i % 2] : [0, 1]).forEach(function (k) { var d = GENS[(i * 2 + k) % GENS.length], u = k ? -17 : 4, w = k ? -6.6 : 6.6, p = P(g, u, w); O.pnj({ id: 'voy' + i + k, nom: d[0], ico: d[1], col: hex(g.c), pitch: 1 + (i * 3 % 7) * .08, look: d[2], x: p[0], y: 21, z: p[1], yaw: g.yaw + (k ? -PI / 2 : PI / 2), parler: function (n) { n.nb = ((n.nb == null ? -1 : n.nb) + 1) % d[3].length; n.dire(d[3][n.nb]); } }); }); });
  }
  M.outils = { Lp: Lp, net: net, toile: toile, image: image, hex: hex, ecrit: ecrit, plan: plan, lum: lum, ruban: ruban, outil: outil, tx: tx, mod: mod };
})();
