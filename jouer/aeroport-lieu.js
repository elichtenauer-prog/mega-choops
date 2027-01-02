/* MEGA CHOOPS - L'AÉROPORT DES PLUMES ET L'ÎLE MANGUE (janvier 2027) : le terrain et les bâtiments.
   Demande d'Edouard : « un aéroport et un grand avion pour transporter les gens, de vrais vols commerciaux avec des gens dedans ».
   Deux terres neuves, gagnées sur la mer (aucun bloc d'une partie existante n'est dessous) :
     - base 0 : l'aéroport des Plumes, au nord-est de Choops-sur-Mer, collé à la route des Grandes Terres ;
     - base 1 : l'Île Mangue, loin au nord-est, la destination des vols.
   Les deux ont EXACTEMENT le même plan, décalé de DX, DZ : piste, accès, parking de l'avion. Tout se change dans BASES et PLAN.
   La piste va d'est en ouest : on décolle vers l'OUEST et on se pose en venant de l'EST. x vers l'est, z vers le SUD, sol à y = 22.
   La suite : aeroport-avion.js (l'avion et ses trajets), aeroport.js (missions). Branché par outils/brancher-aeroport.py. */
(function () {
  'use strict';
  var OC = window.MCOcean, MT = window.MCTerres; if (!OC || !MT || !OC.terres || !OC.tampon) return;
  var U = OC.outils, bruit = U.bruit, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor;

  var BASES = [
    { id: 'plumes', nom: 'Aéroport des Plumes', DX: 0, DZ: 0, r: [-316, -524, 30, -402], cible: [-205, -428] },
    { id: 'mangue', nom: "L'Île Mangue", DX: 470, DZ: -1152, r: [140, -1684, 512, -1556], cible: [250, -1588] }
  ];
  var PLAN = { PISTE: [-300, 14, -500, 10], PORTE: [-75, -464], TERMINAL: [-150, -446, -60, -424], TOUR: [-30, -437] };   // x0, x1, z du milieu, demi-largeur
  var AE = window.MCAeroport = { BASES: BASES, PLAN: PLAN, Y: 22 };
  BASES.forEach(function (b) { OC.lieu({ id: 'aero-' + b.id, nom: b.nom, x: -120 + b.DX, z: -462 + b.DZ, plat: 0 }); });

  // ---------- le sol : < 0 dedans ----------
  function dBase(b, x, z) { var r = b.r; if (x < r[0] - 60 || x > r[2] + 60 || z < r[1] - 60 || z > r[3] + 60) return 1e9; var dx = max(r[0] - x, x - r[2]), dz = max(r[1] - z, z - r[3]), c = 26, ax = dx + c, az = dz + c; return (ax > 0 && az > 0 ? hyp(ax, az) - c : max(dx, dz)) + 2.5 * bruit(x * .05 + 7, z * .05); }
  function bitume(x, z) {   // dans le plan de base
    var P = PLAN.PISTE; if (x >= P[0] && x <= P[1] && abs(z - P[2]) <= P[3]) return true;
    if (x > -154 && x < -56 && z > -451 && z < -419 || abs(x + 30) < 6 && abs(z + 437) < 6) return true;   // sous l'aérogare et la tour : ni herbe ni fleurs
    if (z > -476 && z < -451 && x > -268 && x < 8) return true;                                        // le parking des avions
    return z >= -490 && z <= -476 && (abs(x + 196) < 7 || abs(x + 4) < 9 || abs(x + 281) < 8 || abs(x + 216) < 7 || x < -268 && x > -290);   // les accès
  }
  var terres0 = OC.terres;
  OC.terres = function (x, z, T, dV) {
    var nd = 1e9; for (var i = 0; i < 2; i++) {
      var b = BASES[i], d = dBase(b, x, z); if (d < nd) nd = d; if (d >= 0) continue;
      if (i === 0 && x < -304 && terres0(x, z, T, dV) < 0) return T.d;   // le bord de la route des Grandes Terres garde son relief
      T.t = 2; T.h = 22; T.d = d; T.m = bitume(x - b.DX, z - b.DZ) || hyp(x - b.cible[0], z - b.cible[1]) < 13.5 || !i && z > -420 && z < -404 && x < -18 ? 9 : d > -7 - 3 * bruit(x * .06, z * .06) ? 3 : 5; return d;
    }
    return min(nd, terres0(x, z, T, dV));
  };

  // ---------- les bâtiments ----------
  function marquages(B, o) {
    var v = B.v, P = PLAN.PISTE, X = o.DX, Z = o.DZ, x, z, i, c = P[2] + Z;
    for (x = P[0]; x <= P[1]; x++) { B.set(x + X, 21, c - 10, v.MARBLE); B.set(x + X, 21, c + 10, v.MARBLE); if (x > P[0] + 22 && x < P[1] - 22 && (x - P[0]) % 14 < 8) B.set(x + X, 21, c, v.MARBLE); if (x % 16 === 0) { B.set(x + X, 21, c - 11, v.GOLDLAMP); B.set(x + X, 21, c + 11, v.GOLDLAMP); } }
    for (i = 0; i < 2; i++) for (z = -8; z <= 8; z++) if (abs(z) % 3 !== 0) B.boite((i ? P[1] - 12 : P[0] + 4) + X, 21, c + z, (i ? P[1] - 4 : P[0] + 12) + X, 21, c + z, v.MARBLE);   // les peignes
    [-60, -240].forEach(function (x0) { B.boite(x0 + X, 21, c - 6, x0 + 9 + X, 21, c - 4, v.MARBLE); B.boite(x0 + X, 21, c + 4, x0 + 9 + X, 21, c + 6, v.MARBLE); });                       // où poser les roues
    B.boite(-262 + X, 21, -474 + Z, 4 + X, 21, -452 + Z, v.CONCRETE); for (x = -260; x <= 2; x++) B.set(x + X, 21, -464 + Z, v.LINE);
    [PLAN.PORTE[0], i = -245].forEach(function (gx) { B.boite(gx + 19 + X, 21, -470 + Z, gx + 19 + X, 21, -458 + Z, v.LINE); });
  }
  function aerogare(B, o, petit) {
    var v = B.v, X = o.DX, Z = o.DZ, T = PLAN.TERMINAL, x0 = (petit ? -118 : T[0]) + X, x1 = T[2] + X, z0 = T[1] + Z, z1 = T[3] + Z, H = petit ? 29 : 32, x, z, y, r = B.hasard(53);
    var mur = petit ? v.PLANKS : v.CONCRETE, toit = petit ? v.ROOF : v.MARBLE, pil = petit ? v.WOOD : v.IRON;
    B.boite(x0 - 3, 21, z0 - 4, x1 + 3, 21, z1 + 4, v.GRAVEL); B.boite(x0, 21, z0, x1, 21, z1, function (x, y, z) { return petit ? v.PLANKS : (bas(x / 2) + bas(z / 2)) & 1 ? v.MARBLE : v.CONCRETE; });
    for (x = x0; x <= x1; x++) for (y = 22; y <= H; y++) [z0, z1].forEach(function (zz, n) {
      var k = (x - x0) % 10, po = k >= 4 && k <= 6; B.set(x, y, zz, k === 0 || x === x1 ? pil : po && y < 26 ? 0 : y < 23 || y === H ? mur : v.WINDOW); void n;
    });
    for (z = z0; z <= z1; z++) for (y = 22; y <= H; y++) { B.set(x0, y, z, y > 23 && y < H && (z - z0) % 5 ? v.WINDOW : mur); B.set(x1, y, z, y > 23 && y < H && (z - z0) % 5 ? v.WINDOW : mur); }
    // le toit : une grande vague
    for (x = x0 - 2; x <= x1 + 2; x++) { var h = H + 1 + (petit ? 0 : bas(2.2 + 2.2 * Math.sin((x - x0) * .105))); for (z = z0 - 3; z <= z1 + 3; z++) { B.set(x, h, z, toit); if (z === z0 - 3 || z === z1 + 3) B.set(x, h, z, petit ? v.WOOD : v.GOLDBRICK); } if (x >= x0 && x <= x1) for (y = H + 1; y < h; y++) { B.set(x, y, z0, v.WINDOW); B.set(x, y, z1, v.WINDOW); } }
    for (x = x0 + 5; x < x1; x += 10) for (z = z0 + 5; z < z1; z += 6) { B.set(x, H + (petit ? 0 : 1), z, v.LAMP); if (!petit) B.set(x, H, z, v.LAMP); }
    // les guichets (côté ville), le tapis à bagages, les bancs (côté piste)
    var n = petit ? 2 : 4; for (var i = 0; i < n; i++) { var gx = x0 + 18 + i * (petit ? 14 : 15); B.boite(gx - 2, 22, z1 - 8, gx + 2, 22, z1 - 8, v.GOLDBRICK); B.boite(gx - 2, 22, z1 - 11, gx + 2, 24, z1 - 11, petit ? v.BARK : v.OBSIDIAN); }
    for (x = x0 + 3; x < x1 - 2; x++) if ((x - x0) % 10 > 7 || (x - x0) % 10 < 3) { B.set(x, 22, z0 + 3, v.CARPET); B.set(x, 22, z0 + 6, v.CARPET); }
    if (!petit) { B.boite(x0 + 4, 22, z0 + 10, x0 + 14, 22, z0 + 13, v.IRON); B.boite(x0 + 5, 22, z0 + 11, x0 + 13, 22, z0 + 12, v.OBSIDIAN); B.boite(x1 - 12, 22, z1 - 9, x1 - 3, 22, z1 - 9, v.WOOD); B.boite(x1 - 12, 22, z1 - 2, x1 - 3, 24, z1 - 2, v.BOARD); }
    [[x0 + 2, z0 + 2], [x1 - 2, z0 + 2], [x0 + 2, z1 - 2]].forEach(function (q) { B.set(q[0], 22, q[1], v.BRICK); B.set(q[0], 23, q[1], v.JLEAVES); if (r() > .4) B.set(q[0], 24, q[1], v.JLEAVES); });
  }
  function tour(B, o, H) {   // la tour de contrôle
    var v = B.v, x = PLAN.TOUR[0] + o.DX, z = PLAN.TOUR[1] + o.DZ, a, b, y;
    B.boite(x - 5, 21, z - 5, x + 5, 21, z + 5, v.GRAVEL); for (y = 22; y < H; y++) for (a = -3; a <= 3; a++) for (b = -3; b <= 3; b++) { var d = hyp(a, b); if (d < 3.5 && d > 2.3) B.set(x + a, y, z + b, y % 8 === 6 ? v.GOLDBRICK : y % 8 === 2 && !a ? v.WINDOW : v.MARBLE); }
    B.boite(x - 1, 22, z + 2, x + 1, 24, z + 3, 0);
    for (a = -6; a <= 6; a++) for (b = -6; b <= 6; b++) { d = hyp(a, b); if (d < 5.6) B.set(x + a, H, z + b, d > 4.6 ? v.GOLDBRICK : v.PLANKS); if (d < 5.6 && d > 4.5) { B.set(x + a, H + 1, z + b, v.MARBLE); B.set(x + a, H + 2, z + b, 0); B.set(x + a, H + 3, z + b, 0); B.set(x + a, H + 4, z + b, v.WINDOW); } if (d < 6.3) B.set(x + a, H + 5, z + b, v.MARBLE); if (d < 3) B.set(x + a, H + 6, z + b, v.GOLDBRICK); }
    [[5, 0], [-5, 0], [0, 5], [0, -5]].forEach(function (q) { B.boite(x + q[0], H + 1, z + q[1], x + q[0], H + 4, z + q[1], v.IRON); }); B.boite(x, H + 7, z, x, H + 11, z, v.IRON); B.set(x, H + 12, z, v.LAMP); B.boite(x - 2, H + 4, z - 2, x - 2, H + 4, z - 2, v.LAMP); B.boite(x - 3, H + 1, z - 2, x + 3, H + 1, z - 3, v.IRON);
  }
  AE.TOUR_H = [58, 40];
  function palmier(B, x, z, h) { var v = B.v, i; for (i = 0; i < h; i++) B.set(x, 22 + i, z, v.WOOD); i = 22 + h; B.set(x, i, z, v.JLEAVES); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { for (var k = 1; k < 4; k++) B.set(x + d[0] * k, i - (k > 2 ? 1 : 0), z + d[1] * k, v.JLEAVES); B.set(x + d[0] + d[1], i, z + d[1] - d[0], v.JLEAVES); }); if (h > 6) B.set(x + 1, i - 1, z + 1, v.GOLD); }
  function lampadaire(B, x, z) { var v = B.v; B.boite(x, 22, z, x, 26, z, v.IRON); B.set(x, 27, z, v.LAMP); }

  OC.tampon({ id: 'aero-plumes', x0: -352, z0: -524, x1: 30, z1: -396, f: function (B) {
    var v = B.v, o = BASES[0], x, z, y; marquages(B, o); aerogare(B, o, false); tour(B, o, AE.TOUR_H[0]);
    // la route, depuis celle des Grandes Terres, et le parking des voitures
    for (x = -348; x <= -20; x++) for (z = -412; z <= -406; z++) { B.set(x, 21, z, z === -412 || z === -406 ? v.CONCRETE : z === -409 && (x & 7) < 4 ? v.LINEX : v.ROAD); if (x < -300) for (y = 22; y < 40; y++) B.set(x, y, z, 0); }
    // le pont vers la rue des tours (ville-super-heros : x = -172, jusqu'à z = -396)
    for (x = -176; x <= -168; x++) for (z = -405; z <= -397; z++) { var bo = x === -176 || x === -168; B.set(x, 21, z, bo ? v.CONCRETE : x === -172 && (z & 3) < 2 ? v.LINE : v.ROAD); B.set(x, 20, z, v.CONCRETE); if (bo && z > -403) B.set(x, 22, z, z % 4 ? v.IRON : v.GOLDLAMP); }
    B.boite(-150, 21, -419, -62, 21, -413, v.ROAD); for (x = -148; x <= -64; x += 6) B.boite(x, 21, -419, x, 21, -415, v.MARBLE);
    for (x = -290; x < -20; x += 24) lampadaire(B, x, -404); for (x = -240; x < 0; x += 30) lampadaire(B, x, -450);
    [[-280, -430], [-262, -418], [-240, -436], [-176, -420], [-165, -440], [-12, -420], [6, -440], [12, -416], [-290, -448]].forEach(function (q, i) { palmier(B, q[0], q[1], 5 + i % 3); });
  } });
  OC.tampon({ id: 'aero-mangue', x0: 140, z0: -1684, x1: 512, z1: -1556, f: function (B) {
    var v = B.v, o = BASES[1], i, r = B.hasard(1953), x, z; marquages(B, o); aerogare(B, o, true); tour(B, o, AE.TOUR_H[1]);
    for (i = 0; i < 46; i++) { x = bas(160 + r() * 335); z = bas(-1606 + r() * 42); if (hyp(x - 250, z + 1588) < 32 || x > 345 && x < 416 && z < -1566 || abs(x - 440) < 10 && z < -1580) continue; palmier(B, x, z, 5 + bas(r() * 4)); }
    [[300, -1572], [322, -1576], [428, -1568], [466, -1574]].forEach(function (q, n) {   // les paillotes de la plage
      for (var a = -3; a <= 3; a++) for (var b = -3; b <= 3; b++) { B.set(q[0] + a, 21, q[1] + b, v.PLANKS); var d = max(abs(a), abs(b)); B.set(q[0] + a, 26 + (3 - d), q[1] + b, v.FARM); if (d === 3 && abs(a) === 3 && abs(b) === 3) B.boite(q[0] + a, 22, q[1] + b, q[0] + a, 25, q[1] + b, v.WOOD); }
      B.boite(q[0] - 1, 22, q[1] - 2, q[0] + 1, 22, q[1] - 2, n & 1 ? v.GOLDBRICK : v.BARK); B.set(q[0], 25, q[1], v.GOLDLAMP); });
  } });
})();
