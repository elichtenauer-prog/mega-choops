/* MEGA CHOOPS - LES TERRES VIVANTES (décembre 2026) : LE RELIEF
   Une deuxième grande moitié du monde, au nord : les Grandes Terres (prairies, forêts, lacs, montagnes) et le Désert Profond.
   Ce fichier donne la formule du sol (OC.terres), les forêts et le système des « tampons » : une construction (village, château...)
   est calculée seulement quand on s'en approche, puis posée morceau par morceau avec le terrain, et retirée quand on s'éloigne.
   Les constructions sont dans terres-lieux.js, la vie et les missions dans terres-vie.js et terres-desert.js.
   x vers l'est, z vers le SUD, y vers le haut ; on marche à y = 22 dans la plaine.
   Le générateur du jeu n'est jamais modifié. Branché par outils/brancher-terres.py. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var U = OC.outils, h2 = U.h2, bruit = U.bruit, fbm = U.fbm, lisse = U.lisse, dSeg = U.dSeg, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round;

  // =====================================================================================
  //  1. LA CARTE (tout se change ici)
  // =====================================================================================
  var G = {
    TERRE: { x: -200, z: -1120, r: 430 },          // les Grandes Terres
    DESERT: { x: 640, z: -1010, r: 330 },          // le Désert Profond
    COLS: [                                        // les passages de terre : ax, az, bx, bz, demi-largeur
      [150, -1080, 420, -1000, 115],               // Grandes Terres <-> Désert Profond (la savane)
      [-345, -372, -312, -740, 30],                // Choops-sur-Mer <-> Grandes Terres
      [370, -640, 520, -780, 74]                   // Grand Désert <-> Désert Profond
    ],
    DETROIT: [-562, -538],                         // le bras de mer sous le Pont des Géants (z), pour laisser passer les bateaux
    HAUT_MAX: 57,
    BASE: 22
  };
  // les lieux : plat = rayon aplani, h = hauteur où l'on marche. Les ruines ont leur taille et leur orientation : voir terres-lieux.js
  var LIEUX = [
    { id: 'val', nom: 'Val-Fleuri', x: -300, z: -810, plat: 48, h: 22, type: 'village' },
    { id: 'miroir', nom: 'Rive-Miroir', x: -272, z: -1085, plat: 30, h: 22, type: 'village' },
    { id: 'hautpic', nom: 'Haut-Pic', x: -215, z: -1272, plat: 36, h: 22, type: 'village' },
    { id: 'perche', nom: 'Bois-Perché', x: 60, z: -1290, plat: 40, h: 22, type: 'village' },
    { id: 'puits', nom: 'Dernier-Puits', x: 350, z: -965, plat: 36, h: 22, type: 'village' },
    { id: 'chateau', nom: 'Château du Roi Ours', x: -20, z: -985, plat: 54, h: 26, type: 'ruine' },
    { id: 'fort', nom: 'Fort du Corbeau', x: -480, z: -1235, plat: 34, h: 26, type: 'ruine' },
    { id: 'tour', nom: 'Tour de la Dame du Lac', x: -158, z: -1088, plat: 11, h: 22, type: 'ruine', ile: 1 },
    { id: 'jaguar', nom: 'Temple du Jaguar', x: 112, z: -1125, plat: 36, h: 22, type: 'ruine' },
    { id: 'colisee', nom: 'Grande Arène', x: -130, z: -800, plat: 42, h: 22, type: 'ruine' },
    { id: 'colonnes', nom: 'Temple aux Colonnes', x: -462, z: -882, plat: 26, h: 24, type: 'ruine' },
    { id: 'citadelle', nom: 'Citadelle des Sables', x: 780, z: -960, plat: 46, h: 22, type: 'ruine', sable: 1 },
    { id: 'colosses', nom: 'Vallée des Colosses', x: 560, z: -1190, plat: 30, h: 22, type: 'ruine', sable: 1 },
    { id: 'arene', nom: 'Le Trou de la Reine Scorpia', x: 700, z: -1200, plat: 30, h: 22, type: 'nid', sable: 1 },
    { id: 'oasisv', nom: "L'Oasis Perdue", x: 660, z: -820, plat: 18, h: 22, type: 'oasis', mare: 9, sable: 1 },
    { id: 'pt1', nom: 'La Tour Penchée', x: -345, z: -945, plat: 9, h: 23, type: 'petite' },
    { id: 'pt2', nom: 'Le Vieux Pont-Levis', x: -88, z: -1178, plat: 11, h: 22, type: 'petite' },
    { id: 'pt3', nom: 'La Chapelle aux Fougères', x: -400, z: -1165, plat: 11, h: 22, type: 'petite' },
    { id: 'pt4', nom: "La Porte de l'Est", x: 205, z: -1020, plat: 11, h: 22, type: 'petite' },
    { id: 'pt5', nom: 'Le Guet du Nord', x: -330, z: -1370, plat: 9, h: 34, type: 'petite' },
    { id: 'pt6', nom: 'La Porte du Sud', x: -320, z: -690, plat: 12, h: 22, type: 'petite' },
    // les cabanes : une par coin tranquille
    { id: 'c1', nom: 'Cabane du Pêcheur', x: -374, z: -962, plat: 7, h: 22, type: 'cabane', face: 'O' },
    { id: 'c2', nom: 'Cabane du Bûcheron', x: -520, z: -1000, plat: 8, h: 22, type: 'cabane', face: 'E' },
    { id: 'c3', nom: 'Cabane aux Champignons', x: -432, z: -1075, plat: 7, h: 22, type: 'cabane', face: 'S' },
    { id: 'c4', nom: 'Cabane du Lac Glacé', x: -372, z: -1282, plat: 7, h: 22, type: 'cabane', face: 'O', neige: 1 },
    { id: 'c5', nom: 'Cabane des Castors', x: -96, z: -1240, plat: 7, h: 22, type: 'cabane', face: 'E' },
    { id: 'c6', nom: 'Cabane du Peintre', x: 142, z: -950, plat: 7, h: 22, type: 'cabane', face: 'O' },
    { id: 'c7', nom: 'Cabane de la Guetteuse', x: -80, z: -1385, plat: 8, h: 38, type: 'cabane', face: 'S', neige: 1 },
    { id: 'c8', nom: 'Cabane des Abeilles', x: -400, z: -760, plat: 8, h: 22, type: 'cabane', face: 'E' }
  ];
  var LACS = [[-165, -1085, 62], [-402, -958, 23], [112, -952, 24], [-62, -1238, 27], [-402, -1290, 24], [-548, -1120, 20], [-60, -720, 20]];
  var RIVIERE = [[-150, -1335], [-138, -1240], [-160, -1140], [-165, -1085], [-176, -1010], [-214, -900], [-212, -760], [-196, -640]];
  var MONTS = [[-190, -1430, 175, 112, 30], [-330, -1400, 90, 80, 20], [-60, -1400, 100, 75, 22], [-560, -960, 60, 60, 9], [30, -760, 70, 50, 8], [-300, -1190, 50, 34, 8]];   // x, z, rayon x, rayon z, hauteur
  var ROUTES = [
    [[-352, -344], [-350, -400], [-338, -500], [-330, -540], [-326, -580], [-316, -700], [-300, -760], [-300, -860], [-276, -930], [-262, -1010], [-262, -1085], [-262, -1150], [-215, -1225], [-215, -1262]],
    [[-300, -860], [-214, -866], [-130, -872], [-60, -890], [-20, -918]],
    [[-60, -890], [62, -905], [78, -1010], [120, -1060], [205, -1020], [290, -985], [336, -965]],
    [[78, -1010], [52, -1070], [40, -1180], [60, -1250]],
    [[-300, -860], [-400, -866], [-462, -912], [-500, -1000], [-478, -1100], [-480, -1192]],
    [[-130, -872], [-130, -842]],
    [[350, -930], [372, -860], [404, -760], [396, -664]]
  ];
  LIEUX.forEach(function (l) { OC.lieu({ id: 'tv-' + l.id, nom: l.nom, x: l.x, z: l.z, plat: 0, tv: 1 }); });
  function lieu(id) { for (var i = 0; i < LIEUX.length; i++) if (LIEUX[i].id === id) return LIEUX[i]; return null; }

  // distance à une route (on ne regarde que les morceaux proches)
  var SEGS = []; ROUTES.forEach(function (R, n) { for (var i = 0; i < R.length - 1; i++) { var a = R[i], b = R[i + 1]; SEGS.push([a[0], a[1], b[0], b[1], min(a[0], b[0]) - 24, min(a[1], b[1]) - 24, max(a[0], b[0]) + 24, max(a[1], b[1]) + 24, n]); } });
  function dRoute(x, z) { var d = 99; for (var i = 0; i < SEGS.length; i++) { var s = SEGS[i]; if (x < s[4] || x > s[6] || z < s[5] || z > s[7]) continue; var e = dSeg(x, z, s[0], s[1], s[2], s[3]); if (e < d) d = e; } return d; }
  function dRiviere(x, z) { var d = 99; if (x < -260 || x > -90 || z < -1380 || z > -600) return d; for (var i = 0; i < RIVIERE.length - 1; i++) { var a = RIVIERE[i], b = RIVIERE[i + 1], e = dSeg(x, z, a[0], a[1], b[0], b[1]); if (e < d) d = e; } return d; }

  // distance au bord des terres nouvelles : < 0 = dedans. W.s = part de désert (0 à 1)
  function dNord(x, z) {
    if (z > -330 || x < -900 || x > 1230 || z < -1820) return 1e9;
    var A = G.TERRE, B = G.DESERT, n = bruit(x * .009 + 40, z * .009) * .6 + bruit(x * .027, z * .027 + 9) * .25;
    var d = hyp(x - A.x, z - A.z) - A.r * (1 + .1 * n), e = hyp(x - B.x, z - B.z) - B.r * (1 + .1 * n); if (e < d) d = e;
    for (var i = 0; i < 3; i++) { var c = G.COLS[i]; e = dSeg(x, z, c[0], c[1], c[2], c[3]) - c[4] * (1 + .22 * n); if (e < d) d = e; }
    if (x < -250 && x > -430) { var D = G.DETROIT; if (z > D[0] - 40 && z < D[1] + 40) { e = min(z - D[0], D[1] - z); if (e > -30) d = max(d, e + 1); } }
    return d;
  }
  // part de désert : 0 dans les Grandes Terres, 1 dans le Désert Profond
  function sablePart(x, z) { if (z > -700 && x > 200) return 1; return lisse((x - 262 + 26 * bruit(x * .02, z * .02)) / 60); }
  // le coeur du désert : là où l'on se perd (0 au bord, 1 au milieu)
  function profond(x, z) { var B = G.DESERT; return lisse((B.r * .84 - hyp(x - B.x, z - B.z)) / 70) * sablePart(x, z); }
  function dune(x, z) {
    var w = bruit(x * .012, z * .012) * 2.6, a = 1 - abs(sin(x * .021 + z * .008 + w)), b = 1 - abs(sin(x * .009 - z * .024 + w * .7 + 2));
    return a * a * 11 + b * b * 7 + fbm(x * .02, z * .02) * 2.5 + 1.5;
  }
  // T.m : 5 herbe, 7 rive, 8 neige, 9 bitume, 10 sous-bois, 11 sable profond, 12 savane, 13 chemin de terre, 1 roche
  OC.terres = function (x, z, T, dVieux) {
    var nd = dNord(x, z); if (nd >= 0) return nd;
    var e = -nd, bord = min(e, dVieux == null ? 1e9 : dVieux + 6), k = lisse((bord - 4) / 26), s = sablePart(x, z), h, m = 5, roche = 0, i, l, d, f, eau = 0;
    // le relief de l'herbe, puis celui du sable, mélangés
    var hh = max(0, fbm(x * .0085 + 7, z * .0085) * 7 + 2.4) + max(0, fbm(x * .03, z * .03)) * 2.2, mont = 0;
    if (s < 1) for (i = 0; i < MONTS.length; i++) { l = MONTS[i]; var q = 1 - hyp((x - l[0]) / l[2], (z - l[1]) / l[3]); if (q > 0) { var cr = 1 - abs(bruit(x * .021 + i, z * .021)); mont += l[4] * lisse(q * 1.35) * (.5 + .62 * cr * cr) + (l[4] > 15 ? lisse(q * 2) * bruit(x * .08, z * .08) * 2.5 : 0); } }
    h = (hh + mont) * (1 - s) + (s > 0 ? dune(x, z) * (.35 + .65 * profond(x, z)) : 0) * s;
    if (s > .5) m = 11; else if (s > .12) m = 12; else {
      if (mont > 11 + 3 * bruit(x * .06, z * .06)) { m = 1; roche = 1; } if (mont > 17 + 3 * bruit(x * .05, z * .05) ) m = 8;
      else if (!roche && z < -1255 + 26 * bruit(x * .02, z * .02) - max(0, x + 70) * .8) m = 8;
      else if (!roche && foret(x, z) > .45) m = 10;
    }
    h *= k;
    // les lacs et la rivière
    if (s < .5) {
      for (i = 0; i < LACS.length; i++) { l = LACS[i]; d = hyp(x - l[0], z - l[1]); if (d > l[2] + 26) continue; d -= l[2] * (1 + .16 * bruit(x * .045 + i, z * .045)); if (d < 14) { h *= lisse(d / 14); if (d < 0) { eau = max(eau, 1 + min(7, -d * .3)); } else if (d < 3.5) m = m === 8 ? 8 : 7; } }
      d = dRiviere(x, z); if (d < 24) { var lr = 4.6 + 1.2 * bruit(x * .06, z * .06); d -= lr; if (d < 14) { h *= lisse(d / 14); if (d < 0) eau = max(eau, 1 + min(3, -d * .9)); else if (d < 3) m = m === 8 ? 8 : 7; } }
    }
    // les routes : à plat, avec un talus doux
    d = dRoute(x, z); var route = d; if (d < 22) h *= lisse((d - 5) / 15);
    h += G.BASE;
    for (i = 0; i < LIEUX.length; i++) {
      l = LIEUX[i]; if (abs(x - l.x) > l.plat + 16 || abs(z - l.z) > l.plat + 16) continue; d = hyp(x - l.x, z - l.z); if (d >= l.plat + 15) continue;
      f = lisse((d - l.plat) / 15); if (eau && l.ile) { if (d < l.plat) eau = 0; } else if (eau && d < l.plat) eau = 0;
      if (!eau) { h = l.h + (h - l.h) * f; if (f < .5 && m === 1) m = 5; }
      if (l.mare) { if (d < l.mare) eau = 1 + min(2, (l.mare - d) * .5); else if (d < l.mare + 4) m = 7; }
    }
    if (eau) { T.t = 1; T.m = 0; T.h = max(8, rond(22 - eau)); T.d = nd; return nd; }
    // les plages
    if (e < 7 + 3 * bruit(x * .05, z * .05) && m !== 11 && h < 24) m = 3;
    if (route < 3.4) m = s > .3 ? 6 : 9; else if (route < 4.6 && m !== 11 && m !== 8) m = 13;
    T.t = 2; T.m = m; T.d = nd; T.h = max(22, min(G.HAUT_MAX, rond(h))); return nd;
  };
  OC.matiere = function (m, dessus, a, X, Z, v) {
    if (m === 8) return dessus === 0 ? v.SNOW : dessus < 2 ? v.DIRT : v.STONE;
    if (m === 9) return dessus === 0 ? v.ROAD : dessus < 3 ? v.GRAVEL : v.STONE;
    if (m === 10) return dessus === 0 ? (a < .22 ? v.MOSS : v.GRASS) : dessus < 3 ? v.DIRT : v.STONE;
    if (m === 11) return dessus < 6 ? v.SAND : v.STONE;
    if (m === 12) return dessus === 0 ? (a < .3 + .25 * bruit(X * .06, Z * .06) ? v.SAND : v.GRASS) : dessus < 3 ? v.SAND : v.STONE;
    if (m === 13) return dessus === 0 ? v.GRAVEL : dessus < 3 ? v.DIRT : v.STONE;
    return v.STONE;
  };

  // =====================================================================================
  //  2. LES FORÊTS
  // =====================================================================================
  var BOIS = [   // x, z, rayon, densité, genre
    [-490, -1060, 135, .8, 'chene'], [60, -1290, 112, .5, 'geant'], [112, -1125, 78, .75, 'jungle'], [-215, -1300, 200, .42, 'sapin'], [-440, -1260, 110, .5, 'sapin'],
    [-370, -1010, 60, .5, 'bouleau'], [-30, -1110, 58, .5, 'chene'], [-420, -790, 60, .4, 'bouleau'], [-20, -800, 62, .45, 'chene'], [20, -850, 40, .4, 'bouleau']];
  function foret(x, z) { var r = 0; for (var i = 0; i < BOIS.length; i++) { var b = BOIS[i], d = hyp(x - b[0], z - b[1]) / b[2]; if (d < 1.1) { d = lisse((1.1 - d) / .35) * b[3]; if (d > r) { r = d; foret.g = b[4]; } } } return r; }
  function genre(x, z, a) {   // l'arbre qui pousse ici, ou null
    if (sablePart(x, z) > .5) return null; if (sablePart(x, z) > .12) return a < .1 ? 'acacia' : null;
    var f = foret(x, z), g = foret.g; if (f > .1) return a < f ? g : null;
    var b = bruit(x * .018 + 90, z * .018); return a < (b > .3 ? .42 : .045) ? (b > .55 ? 'bouleau' : z < -1255 ? 'sapin' : 'chene') : null;
  }
  // un arbre = une fonction qui pose des blocs avec p(x, y, z, id, mou) (mou : n'écrase rien)
  function arbre(g, X, Y, Z, r, p, v) {
    var y, a, b, d, h, R;
    function boule(cy, ray, id, ap) { for (var j = -Math.ceil(ray * ap); j <= ray * ap; j++) for (a = -Math.ceil(ray); a <= ray; a++) for (b = -Math.ceil(ray); b <= ray; b++) { d = hyp(a, j / ap, b); if (d <= ray - (h2(X + a * 7 + j, Z + b * 5) < .3 ? .7 : 0)) p(X + a, cy + j, Z + b, id, 1); } }
    if (g === 'sapin') { h = 7 + bas(r * 6); for (y = 0; y < h - 1; y++) p(X, Y + y, Z, v.BARK); for (y = 2; y <= h + 1; y++) { R = (h + 1.6 - y) * .36 + ((y & 1) ? .75 : 0); if (R > 3.3) R = 3.3; for (a = -3; a <= 3; a++) for (b = -3; b <= 3; b++) if (hyp(a, b) <= R) p(X + a, Y + y, Z + b, y > h - 1 || (Z < -1290 && h2(X + a, Z + b + y) < .4) ? v.SNOW : v.JLEAVES, 1); } }
    else if (g === 'bouleau') { h = 6 + bas(r * 3); for (y = 0; y < h; y++) p(X, Y + y, Z, y % 3 === 1 && r < .7 ? v.CONCRETE : v.MARBLE); boule(Y + h, 2.4, v.LEAVES, 1.25); }
    else if (g === 'jungle') { h = 9 + bas(r * 7); for (y = 0; y < h; y++) p(X, Y + y, Z, v.BARK); boule(Y + h, 3.6, v.JLEAVES, .55); boule(Y + h - 4, 2.2, v.JLEAVES, .5); for (y = 2; y < 6; y++) p(X + 2, Y + h - y, Z + 1, v.JLEAVES, 1); }
    else if (g === 'acacia') { h = 5 + bas(r * 3); for (y = 0; y < h; y++) p(X + (y > 3 ? 1 : 0), Y + y, Z, v.WOOD); for (a = -3; a <= 4; a++) for (b = -3; b <= 3; b++) { d = hyp(a - .5, b); if (d < 3.6) p(X + 1 + a, Y + h, Z + b, v.LEAVES, 1); if (d < 2) p(X + 1 + a, Y + h + 1, Z + b, v.LEAVES, 1); } }
    else if (g === 'geant') { h = 17 + bas(r * 9); for (y = 0; y < h; y++) { p(X, Y + y, Z, v.BARK); p(X + 1, Y + y, Z, v.BARK); p(X, Y + y, Z + 1, v.BARK); p(X + 1, Y + y, Z + 1, v.BARK); } [[-1, 0], [2, 1], [0, -1], [1, 2]].forEach(function (q) { p(X + q[0], Y, Z + q[1], v.BARK); p(X + q[0], Y + 1, Z + q[1], v.MOSS, 1); }); boule(Y + h, 4.3, v.LEAVES, .75); boule(Y + h - 6, 3.2, v.JLEAVES, .5); }
    else { h = 4 + bas(r * 3); for (y = 0; y < h; y++) p(X, Y + y, Z, v.WOOD); boule(Y + h, 2.3 + r * .8, v.LEAVES, .9); }
  }

  // =====================================================================================
  //  3. LES TAMPONS : une construction calculée à la demande, gardée par morceau de 32 x 32
  // =====================================================================================
  var TAMPONS = [], T0 = { h: 0, t: 0, m: 0, d: 0 };
  function sol(x, z) { var q = OC.terrain0(x, z); return q.h; }
  function batisseur(v) {
    var M = new Map(), B = {
      v: v, h2: h2, bruit: bruit, hasard: U.hasard, sol: sol,
      set: function (x, y, z, id) { x = bas(x); y = bas(y); z = bas(z); if (y < 1 || y > 94) return; var k = (x >> 5) + ',' + (z >> 5), m = M.get(k); if (!m) M.set(k, m = new Map()); m.set(((y << 5 | (z & 31)) << 5) | (x & 31), id); },
      get: function (x, y, z) { var m = M.get((x >> 5) + ',' + (z >> 5)), i = m && m.get(((y << 5 | (z & 31)) << 5) | (x & 31)); return i == null ? -1 : i; },
      boite: function (x0, y0, z0, x1, y1, z1, id) { for (var y = min(y0, y1); y <= max(y0, y1); y++) for (var z = min(z0, z1); z <= max(z0, z1); z++) for (var x = min(x0, x1); x <= max(x0, x1); x++) B.set(x, y, z, typeof id === 'function' ? id(x, y, z) : id); },
      fini: function () { var R = new Map(); M.forEach(function (m, k) { var a = new Uint32Array(m.size), n = 0; m.forEach(function (id, i) { a[n++] = (i << 8 | id) >>> 0; }); R.set(k, a); }); M = null; return R; }
    };
    return B;
  }
  // OC.tampon({ id, x0, z0, x1, z1, f: function (B) {} }) : B.set, B.boite, B.get (-1 = rien posé), B.sol(x, z) = hauteur du sol
  OC.tampon = function (t) { TAMPONS.push(t); return t; };
  OC.terresDebut = function () { hauts.clear(); };
  var hauts = new Map();
  OC.dessusTerre = function (W, v, cx, cz, C, c0) {
    var sud = cz > -10; if (sud && !TAMPONS.some(function (t) { return t.sud && t.x1 >= cx * 32 && t.x0 <= cx * 32 + 31 && t.z1 >= cz * 32 && t.z0 <= cz * 32 + 31; })) return;   // au sud de z = -320 : seulement les tampons marqués « sud »
    var x0 = cx * 32, z0 = cz * 32, k = cx + ',' + cz, H = [c0], x, y, z, i, h;
    function morceau(cy) { var c = H[cy]; if (c) return c; var avant = W.chunk(cx, cy, cz); c = avant || W.chunk(cx, cy, cz, true); if (!avant) { c.oc = true; var L = hauts.get(k); if (!L) hauts.set(k, L = []); L.push(c); } W.dirty.add(c); return H[cy] = c; }
    function p(X, Y, Z, id, mou) { X -= x0; Z -= z0; if (X < 0 || Z < 0 || X > 31 || Z > 31 || Y < 1 || Y > 94) return; var d = morceau(Y >> 5).data, o = ((Y & 31) * 32 + Z) * 32 + X; if (mou && d[o] && d[o] < 100) return; d[o] = id; }
    // les montagnes au-dessus du premier morceau
    if (!sud) for (z = 0; z < 32; z++) for (x = 0; x < 32; x++) {
      i = z * 32 + x; h = C.h[i]; var X = x0 + x, Z = z0 + z, m = C.m[i], a = h2(X, Z);
      if (h > 32 && C.t[i] === 2) for (y = 32; y < h; y++) p(X, y, Z, m > 7 ? OC.matiere(m, h - 1 - y, a, X, Z, v) : m === 5 ? (y === h - 1 ? v.GRASS : v.DIRT) : a < .2 && y === h - 1 ? v.MOSS : v.STONE);
      if (C.t[i] === 2 && m > 9 && m !== 13) { if (m === 10 && a > .72) p(X, h, Z, a > .985 ? v.FLOWER_R : a > .97 ? v.FLOWER_B : v.TUFT, 1); else if (m === 12 && a > .8) p(X, h, Z, v.TUFT, 1); else if (m === 11 && a > .9988) p(X, h, Z, v.STONE, 1); }
      else if (C.t[i] === 1 && z0 < -580) { var dr = dRoute(X, Z); if (dr < 4.4) { p(X, 21, Z, v.PLANKS); if (dr > 3.6) p(X, 22, Z, (X + Z) % 3 ? v.WOOD : v.GOLDLAMP); } }
      if (m === 9 && dRoute(X, Z) < .6 && (X + Z & 7) < 4) p(X, h - 1, Z, v.LINEX);
    }
    // les arbres : une case de 7 x 7, un arbre au plus, tiré au hasard mais toujours le même
    var g0 = bas((x0 - 6) / 7), g1 = bas((x0 + 38) / 7), j0 = bas((z0 - 6) / 7), j1 = bas((z0 + 38) / 7);
    if (!sud) for (var gz = j0; gz <= j1; gz++) for (var gx = g0; gx <= g1; gx++) {
      var r = h2(gx * 3 + 11, gz * 5 - 7), X2 = gx * 7 + bas(h2(gx, gz + 99) * 5), Z2 = gz * 7 + bas(h2(gx + 99, gz) * 5), ge = genre(X2, Z2, r); if (!ge) continue;
      if (X2 < x0 - 6 || X2 > x0 + 37 || Z2 < z0 - 6 || Z2 > z0 + 37 || dRoute(X2, Z2) < 7) continue;
      var lib = true; for (i = 0; i < LIEUX.length; i++) { var l = LIEUX[i]; if (hyp(X2 - l.x, Z2 - l.z) < l.plat + (l.id === 'perche' ? 2 : 1)) { lib = false; break; } } if (!lib) continue;
      var q = OC.terrain0(X2, Z2); if (q.t !== 2 || q.m === 1 || q.m === 3 || q.h > 44 || dNord(X2, Z2) > -12) continue;
      arbre(ge, X2, q.h, Z2, h2(gx + 5, gz + 5), p, v);
    }
    // les constructions
    for (i = 0; i < TAMPONS.length; i++) {
      var t = TAMPONS[i]; if (sud && !t.sud || t.x1 < x0 || t.x0 > x0 + 31 || t.z1 < z0 || t.z0 > z0 + 31) continue;
      if (!t.pret) { var B = batisseur(v); try { t.f(B); } catch (e) { console.error('tampon ' + t.id, e); } t.pret = B.fini(); }
      var L = t.pret.get(k); if (L) for (var n = 0; n < L.length; n++) { var u = L[n], o = u >>> 8; y = o >> 10; morceau(y >> 5).data[o & 1023 | (y & 31) << 10] = u & 255; }
    }
  };
  OC.retirerHaut = function (W, k) { var L = hauts.get(k); if (!L) return; L.forEach(function (c) { if (c.meshes) c.meshes.forEach(function (m) { W.scene.remove(m); m.geometry.dispose(); }); W.chunks.delete(c.k); W.dirty.delete(c); }); hauts.delete(k); };

  window.MCTerres = { G: G, LIEUX: LIEUX, LACS: LACS, ROUTES: ROUTES, lieu: lieu, dNord: dNord, dRoute: dRoute, sablePart: sablePart, profond: profond, foret: foret, batisseur: batisseur, tampons: TAMPONS, sol: sol, arbre: arbre, batir: {} };
})();
