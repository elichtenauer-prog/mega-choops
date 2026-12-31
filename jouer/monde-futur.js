/* MEGA CHOOPS - Néo-Choops, an 2226 : le monde « futur » (terrain, tours, décor, habitants). Les missions sont dans monde-futur-missions.js.
   Axes : x est, z sud, y haut. On marche à y = 22. Terre ferme : rayon 640 environ (même grandeur que la carte agrandie).
   Les tours sont de grands volumes légers ; dedans, des blocs FURN (solides, jamais dessinés) servent aux collisions. */
(function () {
  'use strict';
  var F = window.MCFut, U = window.MCOcean.outils, h2 = U.h2, fbm = U.fbm, bruit = U.bruit, lisse = U.lisse, hyp = Math.hypot, bas = Math.floor, abs = Math.abs, max = Math.max, min = Math.min, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  var S = 22, P = 44, RV = 340;     // sol, pas des rues, rayon de la ville
  // les lieux : [x, z, rayon plat sans tour]
  var L = {
    place: [0, 0, 46], musee: [-132, 66, 36], port: [132, -66, 36], pizza: [66, 88, 18], danse: [-110, -110, 26], cafe: [22, 154, 20], archives: [-44, -242, 36], miroirs: [0, -356, 44], volcan: [0, -500, 118], solaire: [470, -40, 172],
    usine: [-242, 154, 32], ordo: [242, -198, 42], cloche: [-286, -66, 50], serre: [222, 220, 30], bureau: [154, 22, 4], jeux: [-66, 154, 15], metro: [44, -154, 12], lacN: [-400, -270, 60], lacS: [-350, 380, 70], lacE: [330, 400, 58]
  };
  var CLES = Object.keys(L), RT = 212;   // rayon du tram
  var MF = F.Neo = { hTour: hTour, L: L, S: S, RT: RT, SERRE: 90, ORDO: 104, tour: tour, tours: [] };
  var cache = {};
  // la tour du terrain (i, j), ou null
  function tour(i, j) {
    var k = i + ',' + j; if (k in cache) return cache[k]; var x = i * P + 22, z = j * P + 22, d = hyp(x, z), t = null, n, l;
    if (d < RV && abs(d - RT) > 27) { t = 1; for (n = 0; n < CLES.length; n++) { l = L[CLES[n]]; if (hyp(x - l[0], z - l[1]) < l[2] + 18) t = null; } if (h2(i + 71, j + 13) < .1) t = null; }
    if (t) { var a = h2(i, j), b = h2(i + 50, j - 9), c = h2(i - 31, j + 77), pr = 1 - d / RV, h = 24 + bas(26 * b + pr * (60 + 70 * a)), w = 18 + 2 * bas(a * 5), r = c < .24; t = { x: x, z: z, w: w, d: r ? w : 18 + 2 * bas(b * 5), h: h, rond: r, s: h2(i + 3, j + 3), n: h2(i + 5, j - 5), g: a, et: r ? 1 : c > .55 ? 3 : 2 }; }
    if (i === 3 && j === 0) t = { x: x, z: z, w: 24, d: 24, h: 150, rond: false, s: .1, n: .5, g: .3, et: 1 };
    return cache[k] = t;
  }
  for (var a0 = -8; a0 < 8; a0++) for (var b0 = -8; b0 < 8; b0++) { var t0 = tour(a0, b0); if (t0) MF.tours.push(t0); }
  // la hauteur d'une tour au point (x, z), 0 si on est à côté
  function hTour(t, x, z) {
    var dx = abs(x + .5 - t.x), dz = abs(z + .5 - t.z); if (t.rond) return hyp(dx, dz) < t.w / 2 ? t.h : 0; if (dx >= t.w / 2 || dz >= t.d / 2) return 0;
    if (t.et === 1) return t.h; var k = t.et === 3 && dx < t.w * .28 && dz < t.d * .28 ? 1 : dx < t.w * .39 && dz < t.d * .39 ? (t.et === 3 ? .8 : 1) : (t.et === 3 ? .5 : .68); return bas(t.h * k);
  }
  MF.toit = function (t) { return S + t.h; };

  function dl(k, x, z) { var l = L[k]; return hyp(x - l[0], z - l[1]); }
  function terrain(x, z, T, v) {
    var d = hyp(x, z), h = S, q; T.bloc = v.GRASS; T.dessous = v.DIRT; T.roche = v.STONE; T.eau = 21; T.h = S;
    if (d < RV) {
      var i = bas(x / P), j = bas(z / P), rx = ((x % P) + P) % P, rz = ((z % P) + P) % P, ex = min(rx, P - rx), ez = min(rz, P - rz), t = tour(i, j);
      if (d < 46) { T.bloc = (bas(d) % 9 === 0) ? v.NEONC : v.DALLEF; if (d > 42.5) { var por = min(abs(x), abs(z)); if (por > 5) { T.h = S + (por < 7 ? 8 : 5); T.bloc = T.dessous = T.roche = por < 7 ? v.METALF : v.VERREF; } else T.bloc = v.NEONM; } return; }
      for (q = 0; q < 17; q++) { var cl = CLES[q]; if (cl === 'bureau' || cl === 'solaire') continue; var dq = dl(cl, x, z); if (dq < L[cl][2]) { site(cl, dq, x, z, T, v); return; } }
      if (abs(d - RT) < 4) { T.bloc = abs(d - RT) < .8 ? v.NEONM : v.DALLEF; return; }
      if (ex < 5 || ez < 5) { T.bloc = v.ROAD; if ((ex < .9 && ez >= 5 && z % 6 !== 0) || (ez < .9 && ex >= 5 && x % 6 !== 0)) T.bloc = v.NEONC; return; }
      if (ex < 7 || ez < 7) { T.bloc = v.PANNEAU; return; }
      if (t) { var ht = hTour(t, x, z); if (ht) { T.h = S + ht; T.bloc = T.dessous = T.roche = v.FURN; } else T.bloc = v.DALLEF; return; }
      if (fbm(x / 7, z / 7) > .28) T.plante = v.TUFT; else if (h2(x, z) > .96) T.plante = v.FLOWER_R + bas(h2(z, x) * 3); return;
    }
    // hors de la ville : collines, lacs, forêts de lumière, puis la mer
    var bord = 640 + 34 * fbm(x / 90 + 9, z / 90), pl = 1; for (q = 0; q < CLES.length; q++) { var c2 = CLES[q], dd = dl(c2, x, z) - L[c2][2]; if (dd < 40) pl = min(pl, lisse(dd / 40)); }
    var lac = min(dl('lacN', x, z) - 44, dl('lacS', x, z) - 52, dl('lacE', x, z) - 40) + 7 * fbm(x / 16, z / 16);
    if (dl('volcan', x, z) < 118) { site('volcan', dl('volcan', x, z), x, z, T, v); return; }
    if (dl('solaire', x, z) < 172) { site('solaire', dl('solaire', x, z), x, z, T, v); return; }
    h = S + max(0, 9 * fbm(x / 46, z / 46) + 13 * fbm(x / 120 - 4, z / 120 + 3) + 2) * pl * lisse((d - RV) / 60);
    if (lac < 0) h = max(12, 21 + lac * .45), T.bloc = v.SAND; else if (lac < 5) { h = min(h, S); T.bloc = v.SAND; } else if (lac < 30) h = S + (h - S) * lisse((lac - 5) / 25);
    if (d > bord - 26) { var kb = (bord - d) / 26; h = kb > .3 ? S + (h - S) * lisse((kb - .3) / .7) : max(6, 21 + (kb - .3) * 24); if (kb < .55) T.bloc = v.SAND; }
    T.h = Math.round(h); if (T.bloc === v.GRASS) { var f = fbm(x / 9, z / 9); if (f > .1) T.plante = v.TUFT; if (h2(x + 5, z) > .975) T.plante = v.FLOWER_R + bas(h2(z, x) * 3); if (T.h > S + 13) T.bloc = v.MOSS; }
  }
  // le sol particulier de chaque lieu
  function site(k, d, x, z, T, v) {
    var l = L[k], dx = x - l[0], dz = z - l[1];
    if (k === 'volcan') {
      var w = 1 - d / 118 + .05 * fbm(x / 14, z / 14), y = S + 92 * Math.pow(max(0, w), 1.45); T.bloc = T.dessous = v.OBSIDIAN; T.roche = v.STONE; if (d < 20) { T.h = 84; T.bloc = v.MAGMA; T.dessous = v.MAGMA; return; } T.h = Math.round(y); if (T.h > 24 && (T.h % 14 === 0)) T.bloc = v.NEONM; else if (T.h % 7 === 0) T.bloc = v.METALF; if (d > 100) T.bloc = h2(x, z) > .5 ? v.GRAVEL : v.STONE;
      if (abs(dx) < 5 && dz > 0 && d > 84) { T.h = S; T.bloc = v.DALLEF; } return;
    }
    if (k === 'solaire') {
      var m = max(abs(dx), abs(dz)); T.bloc = T.dessous = v.SAND; if (m < 42) { var py = 42 - m; T.h = S + py; T.bloc = py > 38 ? v.GOLDBRICK : T.h % 5 === 0 ? v.SOLAIRE : v.SAND; T.roche = v.SAND; return; }
      if (d > 160 || m < 50) return; var px = ((x % 11) + 11) % 11, pz = ((z % 9) + 9) % 9; if (px < 8 && pz < 5) { T.h = S + 1 + (pz > 2 ? 1 : 0); T.bloc = v.SOLAIRE; T.dessous = v.METALF; } return;
    }
    if (k === 'miroirs') { T.bloc = (bas(dx / 6) + bas(dz / 6)) % 2 ? v.PANNEAU : v.DALLEF; return; }
    if (k === 'cloche') { T.bloc = v.GRASS; if (abs(dx) < 2.5 || abs(dz) < 2.5) T.bloc = v.GRAVEL; else if (h2(x, z) > .93) T.plante = v.FLOWER_R + bas(h2(z, x) * 3); if (d > 47 && d < 49 && abs(dz) > 4) { T.h = S + 2; T.bloc = T.dessous = v.PANNEAU; } return; }
    if (k === 'ordo') { if (d < 12) { T.h = MF.ORDO; T.bloc = T.dessous = T.roche = v.METALF; if (bas((Math.atan2(dz, dx) + PI) * 12 / PI) % 6 === 0) T.bloc = T.dessous = T.roche = v.NEONC; } else T.bloc = bas(d) % 7 === 0 ? v.NEONC : v.METALF; return; }
    if (k === 'danse') { T.bloc = (bas(x / 3) + bas(z / 3)) % 2 ? (h2(bas(x / 3), bas(z / 3)) > .5 ? v.NEONM : v.NEONC) : v.METALF; if (d > 22) T.bloc = v.DALLEF; return; }
    if (k === 'port') { T.bloc = bas(d) % 12 === 0 ? v.NEONC : v.METALF; return; }
    if (k === 'serre' && (abs(abs(dx) - 22) < 9) && abs(dz) < 9) { T.h = MF.SERRE + 14; T.bloc = T.dessous = T.roche = v.FURN; return; }
    T.bloc = bas(max(abs(dx), abs(dz))) % 8 === 0 ? v.NEONC : v.DALLEF; if (k.slice(0, 3) === 'lac') { T.bloc = v.GRASS; }
  }

  /* ---------- les constructions en blocs, bâties quand on approche ---------- */
  function maison(C, v, x, z, w, d, h, mur, toit, porte) { var y = S; C.boite(x, y, z, x + w, y + h, z + d, mur); C.vide(x + 1, y, z + 1, x + w - 1, y + h - 1, z + d - 1); C.boite(x + 1, y - 1, z + 1, x + w - 1, y - 1, z + d - 1, v.PLANKS); C.boite(x, y + h, z, x + w, y + h, z + d, toit); var m = x + bas(w / 2), pz = porte === 'n' ? z : z + d; C.vide(m, y, pz, m + 1, y + 2, pz); [2, w - 2].forEach(function (k) { C.set(x + k, y + 2, z, v.WINDOW); C.set(x + k, y + 2, z + d, v.WINDOW); }); }
  function cabane(x, z) { return { id: 'cab' + x, x: x, z: z, r: 9, f: function (C, v) { var y = 0, a, b; for (a = -5; a <= 5; a++) for (b = -5; b <= 5; b++) y = max(y, C.fond(x + a, z + b)); y = max(y, S); for (a = -4; a <= 4; a++) for (b = -4; b <= 4; b++) for (var k = C.fond(x + a, z + b); k < y; k++) C.set(x + a, k, z + b, v.METALF); C.boite(x - 4, y, z - 4, x + 4, y, z + 4, v.PANNEAU); for (k = 1; k <= 5; k++) { var r = k < 4 ? 4.4 : k === 4 ? 3.6 : 2.4; for (a = -5; a <= 5; a++) for (b = -5; b <= 5; b++) { var d = hyp(a, b); if (d < r && (d >= r - 1.1 || k === 5)) C.set(x + a, y + k, z + b, k === 5 ? v.NEONC : (a + b) % 4 === 0 ? v.VERREL : v.PANNEAU); } } C.vide(x, y + 1, z + 3, x, y + 2, z + 5); C.set(x - 2, y + 1, z - 2, v.LAMP); } }; }
  var ZONES = [
    { id: 'musee', x: -132, z: 66, r: 36, f: function (C, v) {
      var x0 = -154, x1 = -110, z0 = 46, z1 = 84, y = S; C.boite(x0, y, z0, x1, y + 13, z1, v.PANNEAU); C.vide(x0 + 1, y, z0 + 1, x1 - 1, y + 12, z1 - 1); C.boite(x0 + 1, y - 1, z0 + 1, x1 - 1, y - 1, z1 - 1, v.DALLEF);
      for (var x = x0 + 3; x < x1 - 2; x += 6) { C.boite(x, y + 3, z0, x + 3, y + 10, z0, v.VERREF); C.boite(x, y + 3, z1, x + 3, y + 10, z1, v.VERREF); } for (var z = z0 + 4; z < z1 - 3; z += 6) { C.boite(x0, y + 3, z, x0, y + 10, z + 3, v.VERREF); }
      C.vide(x1, y, 60, x1, y + 5, 70); C.boite(x1, y + 6, 59, x1, y + 6, 71, v.NEONC); C.boite(x1, y, 59, x1, y + 6, 59, v.NEONC); C.boite(x1, y, 71, x1, y + 6, 71, v.NEONC); C.boite(x0 + 8, y + 13, z0 + 8, x1 - 8, y + 13, z1 - 8, v.VERREF);
      C.boite(-134, y, 63, -128, y + 1, 69, v.GOLDBRICK); [[-148, 52], [-148, 65], [-148, 78]].forEach(function (p) { C.boite(p[0], y, p[1], p[0] + 1, y, p[1] + 1, v.METALF); });
      [[-142, 50, 6], [-120, 78, 5], [-138, 78, 4], [-120, 50, 5]].forEach(function (p) { C.boite(p[0], y, p[1], p[0] + p[2], y + 3, p[1], v.METALF); C.set(p[0] + 1, y + 4, p[1], v.LAMP); });
      for (x = x0 + 6; x < x1; x += 10) for (z = z0 + 6; z < z1; z += 9) C.set(x, y + 12, z, v.LAMP);
    } },
    { id: 'port', x: 132, z: -66, r: 34, f: function (C, v) { [[-18, -14], [18, -14], [-18, 14], [18, 14]].forEach(function (p, n) { var x = 132 + p[0], z = -66 + p[1]; for (var a = -6; a <= 6; a++) for (var b = -6; b <= 6; b++) { var d = hyp(a, b); if (d <= 6.3) C.set(x + a, S, z + b, d > 5.2 ? (n % 2 ? v.NEONM : v.NEONC) : v.PANNEAU); } }); C.boite(126, S, -44, 138, S + 5, -38, v.PANNEAU); C.vide(127, S, -43, 137, S + 4, -39); C.boite(128, S + 1, -44, 136, S + 3, -44, v.VERREL); C.vide(131, S, -44, 133, S + 2, -44); C.boite(126, S + 6, -44, 138, S + 6, -38, v.NEONC); C.boite(131, S + 7, -41, 132, S + 20, -40, v.METALF); C.boite(129, S + 21, -43, 134, S + 23, -38, v.VERREL); } },
    { id: 'pizza', x: 66, z: 88, r: 18, f: function (C, v) { C.boite(58, S, 82, 74, S + 6, 96, v.PANNEAU); C.vide(59, S, 82, 73, S + 5, 95); C.boite(58, S + 6, 81, 74, S + 6, 96, v.NEONM); C.boite(60, S, 86, 72, S, 86, v.METALF); C.boite(61, S, 94, 64, S + 3, 95, v.BRICK); C.set(62, S + 1, 94, v.MAGMA); C.set(63, S + 1, 94, v.MAGMA); C.boite(58, S + 2, 84, 58, S + 4, 92, v.VERREL); C.boite(74, S + 2, 84, 74, S + 4, 92, v.VERREL); [[56, 76], [66, 75], [76, 77]].forEach(function (p) { C.set(p[0], S, p[1], v.METALF); }); } },
    { id: 'cafe', x: 22, z: 154, r: 20, f: function (C, v) { C.boite(10, S, 160, 34, S + 6, 172, v.METALF); C.vide(11, S, 160, 33, S + 5, 171); C.boite(10, S + 6, 159, 34, S + 6, 172, v.NEONC); C.boite(13, S, 164, 31, S, 164, v.PANNEAU); C.boite(12, S + 2, 171, 32, S + 4, 172, v.VERREL); [[12, 148], [22, 146], [32, 148], [14, 156], [30, 156]].forEach(function (p) { C.set(p[0], S, p[1], v.PANNEAU); }); } },
    { id: 'archives', x: -44, z: -242, r: 36, f: function (C, v) { for (var a = 0; a < 20; a++) { var r = 32, x = -44 + r * cos(a * PI / 10), z = -242 + r * sin(a * PI / 10); if (z > -218) continue; C.boite(x - 1, S, z - 1, x + 1, S + 11, z + 1, v.MARBLE); C.set(x, S + 12, z, v.LAMP); } C.boite(-52, S, -272, -36, S + 9, -262, v.METALF); C.vide(-51, S, -271, -37, S + 7, -262); C.boite(-52, S + 9, -273, -36, S + 9, -261, v.NEONC); for (a = -50; a < -37; a += 3) C.boite(a, S, -271, a + 1, S + 5, -271, v.PLANKS); [[-58, -240], [-32, -248], [-50, -228], [-36, -230], [-46, -250], [-62, -252], [-26, -238]].forEach(function (p) { C.boite(p[0], S, p[1], p[0] + 2, S + 2, p[1] + 2, v.PANNEAU); }); } },
    { id: 'cloche', x: -286, z: -66, r: 50, f: function (C, v) {
      maison(C, v, -312, -92, 12, 10, 6, v.BRICK, v.ROOF, 's'); maison(C, v, -272, -94, 11, 11, 7, v.PLANKS, v.ROOF, 's'); maison(C, v, -314, -52, 13, 10, 6, v.PLANKS, v.ROOF, 'n'); maison(C, v, -274, -52, 13, 11, 6, v.BRICK, v.ROOF, 'n'); C.boite(-250, S, -84, -249, S + 7, -76, v.BRICK);
      [[-296, -80], [-262, -72], [-292, -38], [-256, -56]].forEach(function (p) { C.boite(p[0], S, p[1], p[0], S + 5, p[1], v.WOOD); for (var a = -3; a <= 3; a++) for (var b = -3; b <= 3; b++) for (var k = 4; k <= 8; k++) if (hyp(a, b, (k - 6) * 1.2) < 3.3 && C.get(p[0] + a, S + k, p[1] + b) === 0) C.set(p[0] + a, S + k, p[1] + b, v.LEAVES); });
      C.boite(-288, S, -68, -284, S, -64, v.STONE); C.vide(-287, S, -67, -285, S, -65); C.boite(-287, S - 1, -67, -285, S - 1, -65, v.WATER);
      C.salle(-300, 7, -78, -272, 13, -54, v.BRICK, v.PLANKS, v.PLANKS); [[-298, -76], [-274, -76], [-298, -56], [-274, -56]].forEach(function (p) { C.set(p[0], 12, p[1], v.LAMP); }); C.boite(-299, 7, -78, -294, 9, -78, v.BOARD); C.boite(-280, 7, -56, -276, 7, -55, v.CARPET); C.boite(-300, 7, -70, -300, 10, -62, v.CODE);
    } },
    { id: 'usine', x: -242, z: 154, r: 32, f: function (C, v) { C.boite(-264, S, 138, -220, S + 11, 172, v.METALF); C.vide(-263, S, 139, -221, S + 10, 171); C.boite(-263, S - 1, 139, -221, S - 1, 171, v.PANNEAU); C.vide(-245, S, 138, -238, S + 6, 138); C.boite(-246, S + 7, 138, -237, S + 7, 138, v.NEONM); for (var x = -260; x < -222; x += 7) { C.boite(x, S + 3, 172, x + 3, S + 8, 172, v.VERREL); C.boite(x, S + 11, 145, x + 2, S + 11, 165, v.VERREF); } C.boite(-262, S, 156, -222, S, 158, v.CONCRETE); C.boite(-262, S, 160, -256, S + 6, 168, v.IRON); C.boite(-228, S, 160, -222, S + 5, 168, v.IRON); [[-258, 144], [-228, 144], [-258, 168], [-228, 168], [-242, 168]].forEach(function (p) { C.set(p[0], S + 10, p[1], v.LAMP); }); [-262, -225].forEach(function (x) { C.boite(x + 1, S + 12, 162, x + 3, S + 22, 164, v.CONCRETE); }); } },
    { id: 'ordo', x: 242, z: -198, r: 40, f: function (C, v) {
      var h = MF.ORDO, a, b; for (a = -26; a <= 26; a++) for (b = -26; b <= 26; b++) { var d = hyp(a, b); if (d > 26.3 || hyp(242 + a - MF.repos[3].x, -198 + b - MF.repos[3].z) < 3.4) continue; C.set(242 + a, h - 1, -198 + b, d > 25 ? v.NEONC : d > 23.5 ? v.PANNEAU : (bas(d) % 6 === 0 ? v.NEONM : v.METALF)); C.set(242 + a, h - 2, -198 + b, v.METALF); if (d > 25.3 && (a + b) % 3) C.set(242 + a, h, -198 + b, v.VERREF); }
      MF.marches.forEach(function (m) { for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) C.set(m.x + i, m.y - 1, m.z + j, m.repos ? v.PANNEAU : m.n % 2 ? v.NEONC : v.DALLEF); if (m.repos) for (i = -3; i <= 3; i++) for (j = -3; j <= 3; j++) if (hyp(m.x + i - 242, m.z + j + 198) > 12.6) C.set(m.x + i, m.y - 1, m.z + j, abs(i) === 3 || abs(j) === 3 ? v.NEONM : v.PANNEAU); });
    } },
    { id: 'serre', x: 222, z: 220, r: 30, f: function (C, v) { var y = MF.SERRE, a, b; C.boite(209, y - 1, 204, 235, y - 1, 236, v.GRASS); C.boite(209, y - 2, 204, 235, y - 2, 236, v.METALF); for (a = 209; a <= 235; a++) for (b = 204; b <= 236; b++) { var e = a === 209 || a === 235, g = b === 204 || b === 236; if (e || g) C.set(a, y, b, (a + b) % 5 ? v.PANNEAU : v.NEONC); else if (h2(a, b) > .8) C.set(a, y, b, v.TUFT + bas(h2(b, a) * 4)); } C.vide(219, y, 204, 225, y + 3, 204); C.boite(216, y - 1, 192, 228, y - 1, 203, v.METALF); C.boite(216, y - 1, 192, 228, y - 1, 192, v.NEONC); C.boite(221, y, 219, 223, y + 1, 221, v.DIRT); C.boite(222, y + 2, 220, 222, y + 8, 220, v.WOOD); for (a = -5; a <= 5; a++) for (b = -5; b <= 5; b++) for (var k = 0; k < 7; k++) { var r = hyp(a, b, (k - 3) * 1.3); if (r < 4.6 && h2(a * 9 + k, b) > .1 && C.get(222 + a, y + 6 + k, 220 + b) === 0) C.set(222 + a, y + 6 + k, 220 + b, v.LEAVES); } } },
    { id: 'jeux', x: -66, z: 154, r: 15, f: function (C, v) { C.boite(-76, S, 150, -58, S + 6, 164, v.PANNEAU); C.vide(-75, S, 151, -59, S + 5, 163); C.boite(-75, S - 1, 151, -59, S - 1, 163, v.CARPET); C.vide(-68, S, 150, -66, S + 2, 150); C.boite(-76, S + 7, 150, -58, S + 7, 150, v.NEONM); C.boite(-74, S + 2, 150, -71, S + 4, 150, v.VERREL); C.boite(-63, S + 2, 150, -60, S + 4, 150, v.VERREL); [-74, -71, -63, -60].forEach(function (x) { C.boite(x, S, 161, x + 1, S + 1, 162, v.METALF); C.set(x, S + 2, 162, v.NEONC); }); C.set(-67, S + 5, 157, v.LAMP); } },
    { id: 'metro', x: 44, z: -154, r: 26, f: function (C, v) { C.boite(38, S, -160, 50, S + 4, -148, v.CONCRETE); C.vide(39, S, -159, 49, S + 3, -148); C.boite(38, S + 5, -148, 50, S + 5, -148, v.LAMP); C.salle(24, 6, -164, 64, 13, -144, v.CONCRETE, v.MARBLE, v.CONCRETE); C.boite(24, 6, -152, 64, 6, -144, v.GRAVEL); C.vide(24, 6, -150, 64, 6, -147); for (var x = 26; x < 64; x += 9) { C.boite(x, 6, -156, x, 13, -156, v.BRICK); C.set(x + 4, 13, -160, v.LAMP); } C.boite(28, 6, -150, 46, 9, -147, v.IRON); C.vide(29, 7, -149, 45, 8, -148); for (x = 30; x < 45; x += 4) C.boite(x, 8, -150, x + 1, 8, -150, v.VERREL); } },
    { id: 'bureau', x: 154, z: 22, r: 12, f: function (C, v) { var y = S + 150; C.boite(143, y - 1, 11, 165, y - 1, 33, v.MARBLE); C.boite(147, y, 15, 161, y + 6, 27, v.VERREF); C.vide(148, y, 16, 160, y + 5, 26); C.boite(147, y + 6, 15, 161, y + 6, 27, v.GOLDBRICK); C.vide(153, y, 27, 155, y + 2, 27); C.boite(148, y - 1, 16, 160, y - 1, 26, v.CARPET); C.boite(151, y, 18, 157, y, 19, v.PLANKS); C.set(149, y, 17, v.LAMP); C.set(159, y, 17, v.LAMP); } }
  ];
  [[-352, -236], [-438, -320], [-420, -216], [-290, 336], [-408, 330], [-330, 446], [-420, 420], [286, 350], [384, 372], [330, 452], [-520, 60], [-480, -90], [120, 470], [-120, 500], [520, 260], [300, -420], [-240, -470]].forEach(function (p) { ZONES.push(cabane(p[0], p[1])); });
  // la montée de la tour d'ORDO : 4 spirales de 9 marches, un repos, puis un jet d'air qui porte jusqu'à la suivante
  MF.marches = []; MF.repos = []; (function () { var y = S + 1, a = PI / 2, n = 0; for (var k = 0; k < 4; k++) { for (var i = 0; i < 9; i++) { MF.marches.push({ x: bas(242 + 16.5 * cos(a)), y: y, z: bas(-198 + 16.5 * sin(a)), n: n++ }); a += .36; y += 1; } a += .12; var r = { x: bas(242 + 17.5 * cos(a)), y: y, z: bas(-198 + 17.5 * sin(a)), n: n++, repos: true, k: k }; MF.marches.push(r); r.haut = y + 16; MF.repos.push(r); a += .5; y += 11; } MF.repos[3].haut = MF.ORDO + 4; })();

  /* ---------- le ciel suit l'histoire ---------- */
  function m() { return window.MCMondes.lire('futur', 'missions') || { m: 0 }; }
  var CIELS = {
    jour: { top: 0x2f86e6, bottom: 0xd6f0ff, fog: 0xcfe9fa, sun: 0xfff0d0, hs: 0xe6f4ff, hg: 0x8a94a4, near: 120, far: 460, sunI: 2.7, elev: 48, hi: 1.35, exp: 1, bloom: .45, stars: 0 },
    soir: { top: 0x2b2f7a, bottom: 0xffa56b, fog: 0xe0a08c, sun: 0xffc080, hs: 0xffd8c0, hg: 0x5a5478, near: 100, far: 430, sunI: 2.1, elev: 16, hi: 1.05, exp: 1, bloom: .7, stars: .2 },
    nuit: { top: 0x070a26, bottom: 0x3a2a72, fog: 0x231f52, sun: 0x9fb4ff, hs: 0x8fa4ff, hg: 0x2a2650, near: 80, far: 400, sunI: .8, elev: 40, hi: .95, exp: 1.08, bloom: .95, stars: 1 },
    gris: { top: 0x6f7680, bottom: 0xb9bdc4, fog: 0xa4a9b0, sun: 0xe0e4ea, hs: 0xd0d4da, hg: 0x6a6e76, near: 70, far: 330, sunI: 1.3, elev: 40, hi: 1.1, exp: .98, bloom: .4, stars: 0 },
    rouge: { top: 0x2a0a1e, bottom: 0xd23a3a, fog: 0x7a2432, sun: 0xff7050, hs: 0xff9a8a, hg: 0x3a1a2a, near: 70, far: 360, sunI: 1.5, elev: 18, hi: .95, exp: 1, bloom: .8, stars: .3 },
    fin: { top: 0x3a9cff, bottom: 0xffe0f4, fog: 0xe8e6ff, sun: 0xfff4d0, hs: 0xffffff, hg: 0x9a94b4, near: 130, far: 470, sunI: 2.9, elev: 52, hi: 1.4, exp: 1.02, bloom: .6, stars: 0 }
  };
  MF.ciel = function () { var n = m().m; return n < 4 ? 'jour' : n === 4 ? 'nuit' : n < 6 ? 'soir' : n === 6 ? 'nuit' : n < 9 ? 'soir' : n < 12 ? 'gris' : n < 15 ? 'rouge' : 'fin'; };
  MF.CIELS = CIELS;

  window.MCMondes.monde({
    id: 'futur', nom: 'Néo-Choops, an 2226', texte: '200 ans plus tard, au même endroit...', couleur: '#5fe6ff', rayon: 690, arrivee: { x: .5, z: 20.5, yaw: 0 }, terrain: terrain, zones: ZONES, nuages: false, texteLimite: '🌊 La mer de Néo-Choops. Les robots n\'aiment pas l\'eau, fais demi-tour !',
    palette: function () { return CIELS[MF.ciel()]; }, musique: function (O) { var n = m().m; return n >= 12 && n < 15 ? 'neant' : n < 9 ? 'base' : 'depart'; },
    protege: function (x, y, z, O) { var b = O.W.get(x, y, z), v = O.v; if (b === v.FURN || hyp(x, z) < 47) return true; for (var k in L) if (k.slice(0, 3) !== 'lac' && hyp(x - L[k][0], z - L[k][1]) < L[k][2] + 2) return true; return false; },
    mission: function (O) { return F.M && F.M.O === O ? F.M.mission(O) : null; }
  });

  /* ---------- le décor vivant : tours, forêts de lumière, circulation, passants, tram, dôme ---------- */
  var PASSANTS = [['rond', 0xf4f7fa, 0xff8a3d], ['fin', 0xffd34d, 0x3a3a4a], ['gros', 0x7fb8e8, 0x2a3a5a], ['fin', 0xff9ac8, 0x5a2a4a], ['rond', 0x9fe8b0, 0x2a5a3a], ['fin', 0xe8eef4, 0x3a4660], ['gros', 0xe86a5a, 0x4a2a2a], ['rond', 0xc8a8ff, 0x3a2a6a], ['fin', 0x7fe0ff, 0x1c3a5a], ['gros', 0xd8dee8, 0x4a5468]];
  var BLA = ['Beau temps pour recharger ses batteries, bip.', 'Il fait 22 degrés, comme hier. Et comme avant-hier. Et comme demain.', 'Tu as de drôles de cheveux. C\'est une antenne ?', 'J\'ai mangé 3 piles ce matin. J\'ai un peu mal au ventre.', 'Avant, il y avait des îles ici. Il paraît.', 'Pardon, je suis pressé, je dois aller faire la queue.'];
  window.MCMondes.module('futur', {
    id: 'decor', etat: function () { return { metro: 0, bureau: 0, jeux: 0 }; },
    init: function (O) {
      var K = O.K, self = this, i, T = []; this.t = 0;
      MF.tours.forEach(function (t) { var b = { x: t.x, z: t.z, g: t.g, s: t.s, n: t.n, rond: t.rond }, p = function (kw, y0, y1) { T.push(Object.assign({}, b, { w: t.w * kw, d: t.d * kw, y0: y0, y1: y1 })); }; if (t.et === 1) p(1, 8, S + t.h); else if (t.et === 2) { p(1, 8, S + bas(t.h * .68)); p(.78, S + bas(t.h * .68), S + t.h); } else { p(1, 8, S + bas(t.h * .5)); p(.78, S + bas(t.h * .5), S + bas(t.h * .8)); p(.56, S + bas(t.h * .8), S + t.h); } });
      [200, 244].forEach(function (x) { T.push({ x: x + .5, z: 220.5, w: 18, d: 18, y0: 8, y1: MF.SERRE + 14, g: .4, s: .5, n: .5 }); });
      this.tours = F.tours(O, T, {}); MF.U = this.tours.U;
      var sol = new K.Mesh(new K.Cyl(630, 600, 2, 48), new K.Lambert({ color: 0x6f8a6a })); sol.position.y = 13; O.racine.add(sol); var mer = new K.Mesh(new K.Cyl(2200, 2200, .5, 40), new K.Lambert({ color: 0x2f86b8 })); mer.position.y = 11.5; O.racine.add(mer); this.fond = [sol, mer];
      // les arbres de lumière
      var A = [], C = [], m4 = new K.Mat4(), co = new K.Couleur(), TT = { h: 0, bloc: 0, dessous: 0, roche: 0, eau: 0, plante: 0 }, v = O.v; for (var x = -620; x < 620; x += 17) for (var z = -620; z < 620; z += 17) { var X = x + bas(h2(x, z) * 13), Z = z + bas(h2(z, x + 7) * 13), d = hyp(X, Z), park = d < RV && !tour(bas(X / P), bas(Z / P)); if (d < 60 || (d < RV && (!park || h2(X, 5) > .8)) || (d > RV && (fbm(X / 70, Z / 70) < .02 || h2(X, Z) < .25))) continue; TT.bloc = 0; TT.plante = 0; terrain(X, Z, TT, v); if (TT.h < S || (TT.bloc !== v.GRASS && TT.bloc !== v.MOSS)) continue; A.push([X + .5, TT.h, Z + .5, .8 + h2(X, Z + 3) * .7]); }
      if (document.documentElement.classList.contains('touch')) A = A.filter(function (a, k) { return k % 2 === 0; });
      var tr = new K.Instances(new K.Cyl(.16, .34, 5, 6), new K.Lambert({ color: 0x4a5a78 }), A.length), fe = new K.Instances(new K.Sphere(1, 9, 7), new K.Lambert({ color: 0xffffff }), A.length * 3); fe.material.onBeforeCompile = function (s) { s.uniforms.uGris = MF.U.uGris; s.uniforms.uNuit = MF.U.uNuit; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uGris,uNuit;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.59,.11))),uGris);totalEmissiveRadiance+=diffuseColor.rgb*(.18+.65*uNuit);'); };
      var COU = [0x3fd6a0, 0x54e0d0, 0x7ae87a, 0xff8ad0, 0xb08aff]; A.forEach(function (a, k) { var s = a[3]; m4.makeScale(s, s, s); m4.setPosition(a[0], a[1] + 2.5 * s, a[2]); tr.setMatrixAt(k, m4); var c = COU[bas(h2(k, 4) * h2(k, 9) * 5)]; [[0, 5.4, 0, 1.9], [1.3, 4.5, .5, 1.25], [-1, 4.7, -.9, 1.35]].forEach(function (b, n) { m4.makeScale(b[3] * s, b[3] * .8 * s, b[3] * s); m4.setPosition(a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s); fe.setMatrixAt(k * 3 + n, m4); co.set(c); co.offsetHSL(0, 0, (h2(k, n) - .5) * .1); fe.setColorAt(k * 3 + n, co); }); });
      [tr, fe].forEach(function (q) { q.frustumCulled = false; O.racine.add(q); });
      // la circulation dans le ciel
      var N = document.documentElement.classList.contains('touch') ? 46 : 110; this.VO = []; for (i = 0; i < N; i++) this.VO.push({ ax: i % 2, l: (bas(h2(i, 1) * 13) - 6) * P + (h2(i, 8) > .5 ? 2.4 : -2.4), y: S + 26 + 13 * bas(h2(i, 2) * 5), v: (h2(i, 3) > .5 ? 1 : -1) * (13 + 12 * h2(i, 4)), p: h2(i, 5) * 720 });
      this.vol = new K.Instances(new K.Box(1.7, .7, 3.8), new K.Lambert({ color: 0xffffff }), N); this.feu = new K.Instances(new K.Box(1.5, .14, 4.2), new K.Basic({ color: 0xffffff }), N); this.VO.forEach(function (q, k) { co.set([0xf4f7fa, 0xff5a7a, 0xffd34d, 0x7fe0ff, 0x3a4660, 0x9fe8b0][k % 6]); self.vol.setColorAt(k, co); co.set(k % 2 ? 0x6ff0ff : 0xff6ac0); self.feu.setColorAt(k, co); }); [this.vol, this.feu].forEach(function (q) { q.frustumCulled = false; O.racine.add(q); });
      // les enseignes
      var af = [['PIZZA\nÀ L\'HUILE', '#2a0f1c', '#ff7ac8'], ['BATTERIE +\n200 ans d\'autonomie', '#0c2230', '#6ff0ff'], ['ORDO\nveille sur toi', '#0a1430', '#7fb8ff'], ['MÉGA CHOOPS\nLE MUSÉE', '#2a1c08', '#ffd34d'], ['DÉBRANCHE-TOI\nbien dormir', '#1a1238', '#c8a8ff'], ['HUILE FRAÎCHE\n0 grumeau', '#102a18', '#9fe8b0'], ['CHAUSSETTES\npour roues', '#30180a', '#ffb13a']], n = 0;
      MF.tours.forEach(function (t, k) { if (t.rond || h2(k, 21) < .55 || n > 15) return; var a = af[n++ % af.length], y = S + min(t.h * .4, 26), co2 = h2(k, 3); if (co2 < .5) F.affiche(O, a[0], t.x, y, t.z + (t.z > 0 ? -1 : 1) * (t.d / 2 + .25), t.z > 0 ? PI : 0, 13, 7, a[1], a[2]); else F.affiche(O, a[0], t.x + (t.x > 0 ? -1 : 1) * (t.w / 2 + .25), y, t.z, t.x > 0 ? -PI / 2 : PI / 2, 13, 7, a[1], a[2]); });
      F.affiche(O, 'GRATIN\nPizza à l\'huile', 66, S + 9, 81, PI, 13, 5, '#2a0f1c', '#ff7ac8'); F.affiche(O, 'CAFÉ LE BOULON', 22, S + 9, 159, PI, 16, 4, '#0c2230', '#6ff0ff'); F.affiche(O, 'MUSÉE DES CHOOPS', -109.4, S + 9.6, 65, PI / 2, 14, 4, '#2a1c08', '#ffd34d'); F.affiche(O, 'JEUX VIDÉO\ndepuis 2026', -67, S + 10, 149.6, PI, 12, 5, '#1a1238', '#ff7ac8'); F.affiche(O, 'USINE À JOUETS', -242, S + 9.5, 137.6, PI, 18, 4, '#30180a', '#ffb13a');
      // le tram et son rail
      var rail = new K.Mesh(new K.Tore(RT, .5, 6, 160), new K.Lambert({ color: 0xdfe6ee })); rail.rotation.x = PI / 2; rail.position.y = 44; O.racine.add(rail); var ra2 = new K.Mesh(new K.Tore(RT, .16, 5, 160), new K.Basic({ color: 0xff5ac0 })); ra2.rotation.x = PI / 2; ra2.position.y = 44.55; O.racine.add(ra2);
      var py = new K.Instances(new K.Cyl(.6, .9, 24, 8), new K.Lambert({ color: 0xaab4c4 }), 40); for (i = 0; i < 40; i++) { m4.makeTranslation(RT * cos(i * PI / 20 + .04), 32, RT * sin(i * PI / 20 + .04)); py.setMatrixAt(i, m4); } py.frustumCulled = false; O.racine.add(py);
      this.tram = new K.Group(); [-1, 0, 1].forEach(function (k) { var w = new K.Group(); K.Ln(w, [[3, 2.6, 8.4, 0, 1.6, 0, 0xf4f7fa], [3.05, .4, 8.4, 0, .5, 0, 0xff5ac0], [2.4, .3, 7.6, 0, 3, 0, 0x3a4660]]); var g = new K.Mesh(new K.Box(3.08, 1, 7.4), new K.Basic({ color: 0xffe0a0 })); g.position.y = 2; w.add(g); self.tram.add(w); w.userData.k = k; }); O.racine.add(this.tram); MF.tram = { a: 0, v: 14, g: this.tram };
      // le dôme du Vieux Quartier
      var dome = new K.Mesh(new K.Sphere(49, 40, 20, 0, PI * 2, 0, PI / 2), new K.Phong({ color: 0xbfeaff, transparent: true, opacity: .13, shininess: 90, side: 2, depthWrite: false })); dome.position.set(-286, S, -66); O.racine.add(dome); for (i = 0; i < 6; i++) { var ar = new K.Mesh(new K.Tore(49, .35, 6, 40, PI), new K.Lambert({ color: 0xe8eef4 })); ar.position.set(-286, S, -66); ar.rotation.y = i * PI / 6 + .26; O.racine.add(ar); }
      var ds = new K.Mesh(new K.Cyl(19, 19, 28, 28, 1, true, 0, PI * 2), new K.Phong({ color: 0xbff0e0, transparent: true, opacity: .16, side: 2, depthWrite: false })); ds.rotation.x = PI / 2; ds.scale.set(1, 1, .8); ds.position.set(222, MF.SERRE + 3, 220); O.racine.add(ds);
      // l'arche d'arrivée, la fontaine de lumière
      this.arche = [F.anneau(O, .5, S + 6, 34, 6, 0x6ff0ff), F.anneau(O, .5, S + 6, 34.6, 5, 0xff6ac0)]; F.halo(O, .5, S + 6, 35, 4.6, 0x9ff4ff, .3); this.font = [F.halo(O, .5, S + 7, .5, 2.6, 0x6ff0ff, .5), F.anneau(O, .5, S + 7, .5, 4, 0x6ff0ff), F.anneau(O, .5, S + 7, .5, 5, 0xff6ac0)];
      // la statue du héros, au musée
      var st = K.hero(O.game.textures, O.game.player.character || 0); st.scale.setScalar(4.2); st.position.set(-130.5, S + 2, 66.5); st.rotation.y = -PI / 2; var or = new K.Phong({ color: 0xe8b93a, shininess: 80 }); st.traverse(function (q) { if (q.isMesh) q.material = or; }); O.racine.add(st); this.statue = st;
      // l'œil d'ORDO, qu'on voit de partout
      this.oeil = MF.oeilO = oeil(K); this.oeil.position.set(242, MF.ORDO + 20, -198); O.racine.add(this.oeil);
      // les passants
      this.pas = []; for (i = 0; i < 12; i++) (function (i) { var q = PASSANTS[i % PASSANTS.length], n = F.perso(O, { id: 'p' + i, nom: ['Boulon', 'Vis', 'Écrou', 'Piston', 'Rouage', 'Ressort', 'Dynamo', 'Transistor', 'Fusible', 'Clé de 12', 'Joint', 'Cadran'][i], ico: '🤖', col: '#2a6a9a', pitch: .8 + h2(i, 2) * .9, modele: F.robot(K, { forme: q[0], c: q[1], c2: q[2] }), x: 0, y: S, z: 0, bla: [BLA[i % 6], BLA[(i + 2) % 6], BLA[(i + 4) % 6]] }); self.pas.push({ n: n, a: i * PI / 6, r: 12 + 24 * h2(i, 6), v: (i % 2 ? 1 : -1) * (.9 + h2(i, 4) * .7) }); })(i);
      this.chat = chat(K); this.chat.visible = false; O.racine.add(this.chat); MF.decor = this; F.vie = function (dt, O) { self.update(dt, O); };
    },
    update: function (dt, O) {
      var K = O.K, t = this.t += dt, u = this.tours.U, ci = MF.ciel(), k = min(1, dt * .8), p = O.game.player.pos, self = this, i, m4 = this.m4 || (this.m4 = new K.Mat4()), n = m().m;
      this.fond.forEach(function (q) { q.visible = p.y > 15; }); u.uT.value = t; var nu = O.I.nuitFut != null ? O.I.nuitFut : ci === 'nuit' ? 1 : ci === 'soir' ? .65 : ci === 'rouge' ? .8 : ci === 'gris' ? .35 : .12; u.uNuit.value += (nu - u.uNuit.value) * k; var gr = MF.grisForce != null ? MF.grisForce : ci === 'gris' ? .92 : ci === 'rouge' ? .5 : 0; u.uGris.value += (gr - u.uGris.value) * k; var pa = n === 6 ? .5 : 0; u.uPanne.value += (pa - u.uPanne.value) * k; u.uBug.value += ((MF.bug != null ? MF.bug : n >= 15 ? .22 : n >= 12 ? .05 : n >= 5 && sin(t * .37) > .96 ? .03 : 0) - u.uBug.value) * min(1, dt * 3);
      var ch = MF.CIELS[ci]; u.uCH.value.set(ch.top); u.uCB.value.set(ch.bottom);
      var gel = MF.gel; if (!gel) this.VO.forEach(function (q, k) { q.p = (q.p + q.v * dt + 720) % 720; }); this.VO.forEach(function (q, k) { var s = q.p - 360, x = q.ax ? s : q.l, z = q.ax ? q.l : s, a = q.ax ? PI / 2 : 0; m4.makeRotationY(a); m4.setPosition(x, q.y, z); self.vol.setMatrixAt(k, m4); m4.setPosition(x, q.y - .3, z); self.feu.setMatrixAt(k, m4); }); this.vol.instanceMatrix.needsUpdate = this.feu.instanceMatrix.needsUpdate = true;
      var tm = MF.tram; if (!gel) tm.a += tm.v / RT * dt; this.tram.children.forEach(function (w) { var a = tm.a - w.userData.k * .043; w.position.set(RT * cos(a), 44.4, RT * sin(a)); w.rotation.y = -a; }); tm.x = RT * cos(tm.a); tm.z = RT * sin(tm.a);
      this.arche[0].rotation.z = t; this.arche[1].rotation.z = -t; this.font[1].rotation.set(t * .7, t, 0); this.font[2].rotation.set(-t * .5, 0, t * .8); this.font[0].scale.setScalar(1 + .08 * sin(t * 3));
      var o = this.oeil; o.visible = !MF.combatOrdo; var oc = F.enCine() && O.game.camera ? O.game.camera.position : p; o.lookAt(oc.x, oc.y + (oc === p ? 1 : 0), oc.z); o.position.y = MF.ORDO + 20 + sin(t) * .6; o.userData.anneau.rotation.z = t * .5;
      if (!gel) this.pas.forEach(function (q) { var n = q.n, d = hyp(p.x - n.x, p.z - n.z); if (d < 4 || n.talkT > 0) return; q.a += q.v / q.r * dt; var x = q.r * cos(q.a) + .5, z = q.r * sin(q.a) + .5; n.yaw0 = Math.atan2(-(x - n.x), -(z - n.z)); n.va(x, S, z); if (d < 60) window.MCOcean.animer(n.m, t + q.r, true, false); });
      // le chat noir passe deux fois, exactement au même endroit : premier indice
      if (n >= 3 && n < 15) { this.cT = (this.cT || 20) - dt; if (this.cT < 0 && !this.cp) { this.cp = { n: 0, k: 0, x: p.x, z: p.z, a: O.game.player.yaw }; } if (this.cp) { var c = this.cp; c.k += dt * .33; var av = 9, la = (c.k - .5) * 16, fx = -sin(c.a), fz = -cos(c.a), X = c.x + fx * av - fz * la, Z = c.z + fz * av + fx * la, y = O.W.topAt(bas(X), bas(Z), bas(p.y + 3), max(0, bas(p.y - 6))) + 1; this.chat.visible = y > 0; this.chat.position.set(X, y, Z); this.chat.rotation.y = Math.atan2(fz, -fx); patte(this.chat, t); if (c.k >= 1) { c.k = 0; c.n++; if (c.n === 1) F.voile('#1aff6a', .18, .35); if (c.n >= 2) { this.cp = null; this.chat.visible = false; this.cT = 70 + 50 * Math.random(); if (!this.vuChat && O.persos.bip) { this.vuChat = 1; O.dire(O.persos.bip, 'Bip ? Ce chat... il vient de passer DEUX fois. Exactement pareil. Bizarre.'); } } } } }
      this.secrets(O, p);
    },
    fin: function () { F.vie = null; MF.decor = null; MF.gel = MF.combatOrdo = false; MF.bug = MF.grisForce = null; },
    // les zones cachées : le métro abandonné, le bureau du 99e étage, le magasin de jeux vidéo
    secrets: function (O, p) {
      var s = this.s, pl = O.game.player; if (pl.vehicle || F.enChoix() || F.enCine()) return;
      if (O.pres(44, S, -154, 3.4, 3) && O.pressE('descendre dans le vieux métro 🚇')) { O.fondu(function () { O.tp(44.5, 6.1, -160.5, PI); }); }
      if (O.pres(44, 6, -162, 2.6, 3) && p.y < 14 && O.pressE('remonter à la surface')) O.fondu(function () { O.tp(44.5, S + .1, -146.5, PI); });
      if (!s.metro && p.y < 14 && O.pres(38, 7, -148, 4, 4)) { s.metro = 1; O.bravo({ title: 'Le métro abandonné', text: '🚇 Zone cachée 1 sur 3 : le dernier métro de 2026 !', color: '#ffd34d' }, 80, 'Zone cachée'); }
      if (!s.bureau && p.y > S + 148 && O.pres(154, S + 150, 21, 6, 5)) { s.bureau = 1; O.bravo({ title: 'Le bureau du 99e étage', text: '🏢 Zone cachée 2 sur 3. Sur le bureau, un mot : « Ne dites pas aux enfants que le ciel est peint. »', color: '#ffd34d' }, 120, 'Zone cachée'); }
      if (O.pres(-73, S, 160, 2.6, 3) && O.pressE('jouer à la vieille borne « Mega Choops » 🕹️')) { O.son('coin'); if (!s.jeux) { s.jeux = 1; O.bravo({ title: 'Le magasin de jeux vidéo', text: '🕹️ Zone cachée 3 sur 3 : un jeu de 2026 où un petit héros... te ressemble beaucoup.', color: '#ffd34d' }, 100, 'Zone cachée'); } else F.voile('#1aff6a', .5, 1); }
    }
  });
  // le grand œil d'ORDO (il regarde vers +z : lookAt)
  function oeil(K) { var g = new K.Group(), b = new K.Mesh(new K.Sphere(6, 32, 22), new K.Phong({ color: 0xf0f5fa, shininess: 80 })), i = new K.Mesh(new K.Cyl(3.4, 3.4, .5, 32), new K.Basic({ color: 0x2f9cff })), p = new K.Mesh(new K.Cyl(1.5, 1.5, .6, 24), new K.Basic({ color: 0x06102a })), r = new K.Mesh(new K.Sphere(.6, 10, 8), new K.Basic({ color: 0xffffff })), a = new K.Mesh(new K.Tore(8.4, .35, 8, 48), new K.Basic({ color: 0x6fd0ff })), c = new K.Mesh(new K.Cyl(3.9, 4.3, .4, 32), new K.Lambert({ color: 0x1c2338 })); [i, p, c].forEach(function (q) { q.rotation.x = PI / 2; }); c.position.z = 5.2; i.position.z = 5.6; p.position.z = 5.8; r.position.set(1, 1, 6.1); g.add(b, c, i, p, r, a); g.userData = { iris: i.material, anneau: a, corps: b.material, height: 12, mats: [] }; return g; }
  MF.faireOeil = oeil;
  function chat(K) { var g = new K.Group(), c = 0x14141c; K.Ln(g, [[.3, .3, .8, 0, .5, 0, c], [.32, .3, .3, 0, .74, -.5, c], [.09, .14, .06, -.1, .95, -.5, c], [.09, .14, .06, .1, .95, -.5, c], [.07, .5, .07, 0, .8, .44, c, .4], [.06, .07, .02, -.07, .78, -.66, 0x7aff8a], [.06, .07, .02, .07, .78, -.66, 0x7aff8a]]); g.userData.p = [[-.1, -.28], [.1, -.28], [-.1, .28], [.1, .28]].map(function (q) { return K.Ln(g, [[.09, .36, .09, 0, -.18, 0, c]], q[0], .38, q[1]); }); return g; }
  function patte(g, t) { g.userData.p.forEach(function (q, i) { q.rotation.x = sin(t * 10 + (i % 3 ? PI : 0)) * .6; }); }
  F.chat = chat; F.pattes = patte;
})();
