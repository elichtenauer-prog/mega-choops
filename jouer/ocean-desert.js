/* MEGA CHOOPS - LE GRAND DÉSERT (contenu du socle ocean.js)
   - le fleuve (palmiers, roseaux, ponts, ponton), 3 oasis avec leurs animaux, Naïma la marchande et ses 3 missions,
   - 2 petites pyramides (une énigme, un piège), la GRANDE PYRAMIDE : un labyrinthe sur 3 étages + la Salle du Soleil,
     des pièges, des scarabées, des petites momies et le boss TOUTANKHARTON (Trésor des Anciens : le Soleil de Sable),
   - le ROCHER DE SÉSAME : 3 morceaux de formule à trouver, la grande porte de pierre et l'énorme Salle au Trésor sous le sable,
   - le petit ponton du Port des Sables, des repères lumineux et des pancartes.
   Tout est rangé dans ce fichier : 1. réglages et plan  2. chantier (blocs)  3. modèles  4. module de jeu. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var U = OC.outils, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round, PI = Math.PI;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    BOSS_PV: 1300,           // vie de Toutankharton (environ 1 minute avec le Pistolet Moineau)
    BOSS_SOIN: .15,          // un K.O. : il regagne seulement cette part de sa vie, et on revient dans le couloir
    BOSS_PIECES: 600,        // récompense du boss
    PIEGE: 6,                // dégâts d'un piège (flèche, piques, flammes) : toujours petit
    SCARABEE_PV: 14, MOMIE_PV: 40,
    TAS_PIECES: 10,          // un tas de pièces de la Salle au Trésor
    COFFRE_FINAL: 400,       // le grand coffre de Sésame
    M_FENNECS: 150, M_BOSSE: 200, M_SESAME: 250   // les 3 missions de Naïma
  };
  var Y = 22;                                            // au désert, on marche à y = 22 sur le sable plat
  var GP = { x: 392, z: -505, r: 35 };                   // la Grande Pyramide (demi-côté 35, hauteur 36)
  var SE = { x: 200, z: -500 };                          // le Rocher de Sésame (la porte regarde l'est)
  var SALLE = { x0: SE.x - 71, x1: SE.x - 16, z0: SE.z - 21, z1: SE.z + 18, y0: 3, y1: 14 };   // la Salle au Trésor (56 x 40 x 12), calée sur 6 morceaux de terrain
  var P2 = { x: 250, z: -590 }, P3 = { x: 440, z: -340 }; // les deux petites pyramides (demi-côté 10)
  var OA = { x: 300, z: -470 }, O2 = { x: 195, z: -400 }, O3 = { x: 430, z: -560 };
  var NAIMA = { x: 286, z: -457 };
  var FLEUVE = [[190, -610], [235, -560], [262, -505], [318, -468], [352, -420], [415, -398], [470, -415], [540, -400]];   // le même que le socle
  var FENNECS = [[262, -478], [247, -452], [272, -428], [318, -440], [236, -486]];   // les 5 bébés perdus (rive ouest, autour de l'oasis)

  OC.lieu({ id: 'oasis', mare: 10, plat: 30 });          // la Grande Oasis : un lagon au bord du fleuve
  OC.lieu({ id: 'pyramide', plat: 46 });

  // ---------- le plan du labyrinthe (calculé une fois, sert au chantier ET au jeu) ----------
  var N = 13, PAS = 4;                                   // 13 x 13 cases de 3 blocs de large, murs de 1
  var NIV = [{ y: Y, graine: 11 }, { y: 13, graine: 29 }];   // étage 0 (au niveau du sable) et étage -1 (souterrain) ; y = hauteur des pieds
  var BOSS = { y: 2, r: 15 };                            // la salle du sarcophage (31 x 31, sous tout le reste)
  function cx(i) { return GP.x - 24 + PAS * i; }         // le bloc du milieu d'une case
  function cz(j) { return GP.z - 24 + PAS * j; }
  var DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1];
  function laby(graine, hall, dep, arr, boucles) {
    var rnd = U.hasard(graine), E = new Uint8Array(N * N), S = new Uint8Array(N * N), vu = new Uint8Array(N * N), i, j, k, d;
    var L = { E: E, S: S, hall: hall, dep: dep, arr: arr };
    L.dansHall = function (i, j) { return !!hall && i >= hall[0] && i <= hall[2] && j >= hall[1] && j <= hall[3]; };
    L.ouvert = function (i, j, d) { var a = i + DX[d], b = j + DZ[d]; if (a < 0 || b < 0 || a >= N || b >= N) return false; return d === 0 ? !!E[j * N + i] : d === 1 ? !!S[j * N + i] : d === 2 ? !!E[j * N + a] : !!S[b * N + i]; };
    L.ouvrir = function (i, j, d, v) { var a = i + DX[d], b = j + DZ[d]; v = v == null ? 1 : v; if (d === 0) E[j * N + i] = v; else if (d === 1) S[j * N + i] = v; else if (d === 2) E[j * N + a] = v; else S[b * N + i] = v; };
    if (hall) for (j = hall[1]; j <= hall[3]; j++) for (i = hall[0]; i <= hall[2]; i++) { vu[j * N + i] = 1; if (i < hall[2]) E[j * N + i] = 1; if (j < hall[3]) S[j * N + i] = 1; }
    var pile = [dep[0] + dep[1] * N]; vu[pile[0]] = 1;
    while (pile.length) {
      k = pile[pile.length - 1]; i = k % N; j = (k - i) / N; var ch = [];
      for (d = 0; d < 4; d++) { var a = i + DX[d], b = j + DZ[d]; if (a >= 0 && b >= 0 && a < N && b < N && !vu[b * N + a]) ch.push(d); }
      if (!ch.length) { pile.pop(); continue; }
      d = ch[bas(rnd() * ch.length)]; L.ouvrir(i, j, d); vu[(j + DZ[d]) * N + i + DX[d]] = 1; pile.push((j + DZ[d]) * N + i + DX[d]);
    }
    for (k = 0; k < boucles * 6 && boucles > 0; k++) { i = bas(rnd() * (N - 1)); j = bas(rnd() * (N - 1)); d = rnd() < .5 ? 0 : 1; if (L.dansHall(i, j) || L.dansHall(i + DX[d], j + DZ[d]) || L.ouvert(i, j, d)) continue; L.ouvrir(i, j, d); boucles--; }
    // le plus court chemin d'une case à une autre (liste de numéros de case), ou null
    L.chemin = function (a, b) {
      var de = new Int16Array(N * N).fill(-1), q = [a], n = 0; de[a] = a;
      while (n < q.length) { k = q[n++]; if (k === b) break; i = k % N; j = (k - i) / N; for (d = 0; d < 4; d++) if (L.ouvert(i, j, d)) { var w = (j + DZ[d]) * N + i + DX[d]; if (de[w] < 0 && (!L.dansHall(i + DX[d], j + DZ[d]) || L.dansHall(i, j) || L.hallOuvert)) { de[w] = k; q.push(w); } } }
      if (de[b] < 0) return null; var r = [b]; while (r[0] !== a) r.unshift(de[r[0]]); return r;
    };
    L.sol = L.chemin(dep[0] + dep[1] * N, arr[0] + arr[1] * N);
    // les cases droites du bon chemin (pour les pièges) et les culs-de-sac (pour les coffres, les leviers, les fausses portes)
    var pris = {}, S2 = L.sol;
    L.droite = function (frac) {
      var but = rond(frac * (S2.length - 1)), mieux = -1;
      for (k = 2; k < S2.length - 2; k++) { if (pris[k] || pris[k - 1] || pris[k + 1] || pris[k - 2] || pris[k + 2]) continue; if (S2[k + 1] - S2[k] !== S2[k] - S2[k - 1]) continue; if (mieux < 0 || abs(k - but) < abs(mieux - but)) mieux = k; }
      if (mieux < 0) return null; pris[mieux] = 1; var c = S2[mieux], dd = S2[mieux + 1] - c;
      return { k: mieux, c: c, i: c % N, j: bas(c / N), dx: dd === 1 ? 1 : dd === -1 ? -1 : 0, dz: dd === N ? 1 : dd === -N ? -1 : 0, x: cx(c % N), z: cz(bas(c / N)) };
    };
    L.culs = [];
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) { if (L.dansHall(i, j)) continue; k = j * N + i; if (S2.indexOf(k) >= 0) continue; var n2 = 0, od = 0; for (d = 0; d < 4; d++) if (L.ouvert(i, j, d)) { n2++; od = d; } if (n2 === 1) L.culs.push({ c: k, i: i, j: j, d: od, x: cx(i), z: cz(j), loin: abs(i - 6) + abs(j - 6) }); }
    return L;
  }
  function caseDe(k) { return { c: k, i: k % N, j: bas(k / N), x: cx(k % N), z: cz(bas(k / N)) }; }
  var L0 = laby(NIV[0].graine, [5, 5, 7, 7], [0, 6], [12, 6], 7), L1 = laby(NIV[1].graine, null, [12, 3], [0, 10], 6);
  // la porte du hall (étage 0) : côté ouest du hall, fermée par une grille tant que le levier caché n'est pas tiré
  L0.ouvrir(4, 6, 0);
  var PLAN = { L0: L0, L1: L1, f0: [], f1: [], pi0: [], pi1: [], fo0: [], fo1: [], st0: [], st1: [], co0: [], co1: [], fp0: [], fp1: [], pat0: [], pat1: [] };
  (function () {
    var q, i;
    // étage 0 : 3 dalles à flèches, 1 trappe, 1 rangée de piques ; étage -1 : 2 dalles, 2 trappes, 3 piques, 1 mur à levier
    [.16, .42, .74].forEach(function (f) { q = L0.droite(f); if (q) PLAN.f0.push(q); });
    q = L0.droite(.58); if (q) PLAN.fo0.push(q);
    q = L0.droite(.88); if (q) PLAN.pi0.push(q);
    [.3, .64].forEach(function (f) { q = L0.droite(f); if (q) PLAN.pat0.push(q); });
    PLAN.st0 = [caseDe(L0.sol[rond(L0.sol.length * .34)]), caseDe(L0.sol[rond(L0.sol.length * .67)])];
    q = L1.droite(.5); PLAN.mur = q;                      // la case du levier rouge (il ouvre la grille de la sortie de l'étage -1)
    [.2, .8].forEach(function (f) { q = L1.droite(f); if (q) PLAN.f1.push(q); });
    [.36, .66].forEach(function (f) { q = L1.droite(f); if (q) PLAN.fo1.push(q); });
    [.12, .43, .9].forEach(function (f) { q = L1.droite(f); if (q) PLAN.pi1.push(q); });
    [.28, .58, .73].forEach(function (f) { q = L1.droite(f); if (q) PLAN.pat1.push(q); });
    PLAN.st1 = [caseDe(L1.sol[rond(L1.sol.length * .34)]), caseDe(L1.sol[rond(L1.sol.length * .67)])];
    // les culs-de-sac : le plus loin de l'entrée d'abord
    var c0 = L0.culs.slice().sort(function (a, b) { return b.i - a.i; }), c1 = L1.culs.slice().sort(function (a, b) { return a.i - b.i; });
    PLAN.levier = c0.length ? c0.splice(bas(c0.length / 2), 1)[0] : caseDe(L0.sol[3]);   // le levier du hall, dans un cul-de-sac
    for (i = 0; i < c0.length && i < 7; i++) (i % 2 ? PLAN.fp0 : PLAN.co0).push(c0[i]);
    for (i = 0; i < c1.length && i < 8; i++) (i % 2 ? PLAN.fp1 : PLAN.co1).push(c1[i]);
    PLAN.co0 = PLAN.co0.slice(0, 3); PLAN.co1 = PLAN.co1.slice(0, 3); PLAN.fp0 = PLAN.fp0.slice(0, 3); PLAN.fp1 = PLAN.fp1.slice(0, 3);
    PLAN.mom = c1.slice(8, 12);                          // les petites momies attendent au fond des culs-de-sac
  })();
  OC.desert = { REG: REG, PLAN: PLAN, GP: GP, SE: SE, SALLE: SALLE, P2: P2, P3: P3, cx: cx, cz: cz, N: N };

  // =====================================================================================
  //  2. LE CHANTIER : tout ce qui est en vrais blocs
  // =====================================================================================
  OC.chantier(function (C) {
    var t0 = Date.now(), TT = [], v = C.v, rnd = C.hasard(2026), B = C.boite, set = C.set;
    function sable(x, z) { return C.type(x, z) === 2 ? C.fond(x, z) : -1; }   // hauteur des pieds sur le sable (ou -1 si c'est de l'eau)
    function palmier(x, z, h) {
      var y = sable(x, z); if (y < 0 || y > 26) return; h = h || 5 + bas(rnd() * 3);
      for (var i = 0; i < h; i++) set(x, y + i, z, v.WOOD);
      var t = y + h, F = rnd() < .5 ? v.JLEAVES : v.LEAVES;
      set(x, t, z, F); set(x, t + 1, z, F);
      for (var d = 0; d < 4; d++) { var ax = DX[d], az = DZ[d]; set(x + ax, t, z + az, F); set(x + ax * 2, t, z + az * 2, F); set(x + ax * 3, t - 1, z + az * 3, F); set(x + ax + az, t, z + az - ax, v.JLEAVES); if (h > 5) set(x + ax * 2 + az, t - 1, z + az * 2 - ax, F); }
    }
    function fleurs(x, z, r, n) { for (var i = 0; i < n; i++) { var a = rnd() * 6.283, d = rnd() * r, fx = rond(x + cos(a) * d), fz = rond(z + sin(a) * d), y = sable(fx, fz); if (y < 0 || C.get(fx, y, fz)) continue; var q = rnd(); set(fx, y, fz, q < .3 ? v.FLOWER_R : q < .55 ? v.FLOWER_Y : q < .75 ? v.FLOWER_B : v.TUFT); } }
    function roseaux(x, z) { var y = sable(x, z); if (y < 0 || y > 23) return; var n = 2 + bas(rnd() * 2); for (var i = 0; i < n; i++) set(x, y + i, z, i === n - 1 ? v.TUFT : v.JLEAVES); }
    // un pont de planches d'est en ouest (ou du nord au sud), au ras de l'eau, avec des poteaux
    function pont(x0, z0, x1, z1) {
      var nx = x1 === x0 ? 1 : 0, nz = nx ? 0 : 1, n = max(abs(x1 - x0), abs(z1 - z0)), sx = Math.sign(x1 - x0), sz = Math.sign(z1 - z0);
      for (var i = 0; i <= n; i++) { var x = x0 + sx * i, z = z0 + sz * i; for (var k = -1; k <= 1; k++) { set(x + nx * k, 21, z + nz * k, v.PLANKS); for (var y = 22; y < 26; y++) if (C.get(x + nx * k, y, z + nz * k) !== 0) set(x + nx * k, y, z + nz * k, 0); } if (i % 4 === 0 || i === n) { set(x + nx * 2, 21, z + nz * 2, v.WOOD); set(x - nx * 2, 21, z - nz * 2, v.WOOD); set(x + nx * 2, 22, z + nz * 2, v.WOOD); set(x - nx * 2, 22, z - nz * 2, v.WOOD); if (i === 0 || i === n) { set(x + nx * 2, 23, z + nz * 2, v.LAMP); set(x - nx * 2, 23, z - nz * 2, v.LAMP); } } }
    }
    function oasis(o, r, n) {
      for (var i = 0; i < n; i++) { var a = i / n * 6.283 + rnd() * .5, d = r + 2 + rnd() * 6, px = rond(o.x + cos(a) * d), pz = rond(o.z + sin(a) * d); if (hyp(px - NAIMA.x, pz - NAIMA.z) < 7 || (abs(pz + 461) < 4 && px > 300)) continue; palmier(px, pz); }
      fleurs(o.x, o.z, r + 9, 70);
      for (i = 0; i < 10; i++) { a = rnd() * 6.283; roseaux(rond(o.x + cos(a) * (r + .6)), rond(o.z + sin(a) * (r + .6))); }
    }

    // ---------- 2.1 la Grande Oasis : le fleuve la traverse de nouveau (le socle le rebouche quand un lieu est aplati) ----------
    C.poser(282, -499, 351, -481); C.poser(288, -480, 366, -450);
    for (var z = -499; z <= -450; z++) for (var x = (z < -480 ? 282 : 288); x <= (z < -480 ? 351 : 366); x++) {
      if (C.type(x, z) !== 1) continue; var lr = 5.5 + 1.5 * U.bruit(x * .05, z * .05), dr = U.dLigne(x, z, FLEUVE); if (dr >= lr) continue;
      var hr = rond(21 - U.lisse((lr - dr) / 3.5) * 3.2); for (var y = hr; y <= 23; y++) if (C.get(x, y, z)) set(x, y, z, 0);
    }
    oasis(OA, 11, 16); oasis(O2, 7, 9); oasis(O3, 7, 9);
    pont(315, -461, 332, -461);                          // le pont de l'oasis, vers la Grande Pyramide
    pont(288, -470, 295, -470);                          // le ponton du lagon
    pont(234, -545, 252, -545);                          // le pont du nord, vers la Pyramide du Scarabée
    // les deux palmiers du hamac, la place de Naïma
    palmier(279, -476, 5); palmier(279, -470, 5);
    B(NAIMA.x - 3, 21, NAIMA.z - 4, NAIMA.x + 3, 21, NAIMA.z + 1, v.CARPET);

    TT.push(Date.now() - t0);
    // ---------- 2.2 le fleuve : des bosquets de palmiers, de roseaux et de fleurs le long des rives ----------
    [[214, -584], [246, -538], [338, -440], [384, -408], [415, -398], [470, -415]].forEach(function (q) {
      for (var i = 0; i < 9; i++) { var a = rnd() * 6.283, d = 7 + rnd() * 9, px = rond(q[0] + cos(a) * d), pz = rond(q[1] + sin(a) * d), dr = U.dLigne(px, pz, FLEUVE); if (dr > 7.5 && dr < 15) palmier(px, pz); else if (dr > 5.5 && dr <= 7.5) roseaux(px, pz); }
      fleurs(q[0], q[1], 15, 26);
    });

    TT.push(Date.now() - t0);
    // ---------- 2.3 le Port des Sables : un ponton ----------
    pont(498, -470, 522, -470); B(520, 21, -473, 524, 21, -467, v.PLANKS); set(524, 22, -473, v.WOOD); set(524, 22, -467, v.WOOD); set(524, 23, -473, v.LAMP); set(524, 23, -467, v.LAMP);

    TT.push(Date.now() - t0);
    // ---------- 2.4 les deux petites pyramides ----------
    function petite(c, cote) {            // cote : 1 = porte au sud (+z), 2 = porte à l'ouest (-x)
      C.poser(c.x - 12, c.z - 12, c.x + 12, c.z + 12);
      B(c.x - 11, 21, c.z - 11, c.x + 11, 21, c.z + 11, v.MARBLE); B(c.x - 12, 22, c.z - 12, c.x + 12, 25, c.z + 12, 0);
      for (var k = 0; k <= 9; k++) { var h = 10 - k, y = Y + k, m = k >= 8 ? v.GOLD : k % 4 === 3 ? v.GOLDBRICK : v.MARBLE; for (var a = -h; a <= h; a++) { set(c.x + a, y, c.z - h, m); set(c.x + a, y, c.z + h, m); set(c.x - h, y, c.z + a, m); set(c.x + h, y, c.z + a, m); } }
      B(c.x - 9, 21, c.z - 9, c.x + 9, 21, c.z + 9, v.GOLDBRICK); set(c.x, Y + 9, c.z, v.GOLD);
      var ax = cote === 2 ? -1 : 0, az = cote === 1 ? 1 : 0, px = az, pz = ax;      // a = vers la porte, p = le long du mur
      for (k = 0; k < 3; k++) for (a = -1; a <= 1; a++) { set(c.x + ax * (10 - k) + px * a, Y + k, c.z + az * (10 - k) + pz * a, 0); set(c.x + ax * (10 - k) + px * a, Y + k + 1, c.z + az * (10 - k) + pz * a, 0); }
      [-2, 2].forEach(function (s) { B(c.x + ax * 11 + px * s, Y, c.z + az * 11 + pz * s, c.x + ax * 11 + px * s, Y + 3, c.z + az * 11 + pz * s, v.GOLDBRICK); set(c.x + ax * 11 + px * s, Y + 4, c.z + az * 11 + pz * s, v.GOLDLAMP); });
      [[-7, -7], [7, -7], [-7, 7], [7, 7]].forEach(function (q) { B(c.x + q[0], Y, c.z + q[1], c.x + q[0], Y + 1, c.z + q[1], v.MARBLE); set(c.x + q[0], Y + 2, c.z + q[1], v.GOLDLAMP); });
    }
    petite(P2, 1); petite(P3, 2);
    // la Pyramide du Scarabée : le coffre au milieu, dans une cage de grilles (3 boutons de couleur l'ouvrent)
    var cage = []; for (var a2 = -2; a2 <= 2; a2++) for (var b2 = -2; b2 <= 2; b2++) if (max(abs(a2), abs(b2)) === 2) for (y = Y; y <= Y + 2; y++) cage.push([P2.x + a2, y, P2.z + b2, v.GATE]);
    cage.forEach(function (q) { set(q[0], q[1], q[2], v.GATE); }); B(P2.x - 2, Y + 3, P2.z - 2, P2.x + 2, Y + 3, P2.z + 2, v.GOLDBRICK); C.poi.desertCage = cage;
    // la Pyramide du Chat : un tapis rouge en zigzag jusqu'au coffre (hors du tapis : des flèches)
    var tapis = {}, zig = [[-9, 0], [-5, 0], [-5, -5], [0, -5], [0, 5], [4, 5], [4, 0], [7, 0]];
    for (var i3 = 0; i3 < zig.length - 1; i3++) { var A = zig[i3], Bq = zig[i3 + 1], n3 = max(abs(Bq[0] - A[0]), abs(Bq[1] - A[1])); for (var k3 = 0; k3 <= n3; k3++) { var tx = A[0] + Math.sign(Bq[0] - A[0]) * k3, tz = A[1] + Math.sign(Bq[1] - A[1]) * k3; for (var e3 = 0; e3 < 4; e3++) { var ux = tx + (e3 & 1), uz = tz + (e3 >> 1); if (abs(ux) > 9 || abs(uz) > 9) continue; tapis[ux + ',' + uz] = 1; set(P3.x + ux, 21, P3.z + uz, v.CARPET); } } }
    for (a2 = 5; a2 <= 9; a2++) for (b2 = -2; b2 <= 3; b2++) tapis[a2 + ',' + b2] = 1;
    C.poi.desertTapis = tapis;

    TT.push(Date.now() - t0);
    // ---------- 2.5 la GRANDE PYRAMIDE ----------
    var gx = GP.x, gz = GP.z, k, h, a, m;
    C.poser(gx - 36, gz - 36, gx + 36, gz + 35);
    B(gx - 34, 21, gz - 34, gx + 34, 21, gz + 34, v.MARBLE); B(gx - 33, 22, gz - 33, gx + 33, 25, gz + 33, 0); B(gx - 40, 22, gz - 4, gx - 36, 26, gz + 4, 0);
    for (k = 0; k <= 35; k++) {
      y = Y + k; m = k >= 32 ? v.GOLD : k % 6 === 5 ? v.GOLDBRICK : v.MARBLE;
      for (var e = 0; e < 2; e++) { h = 35 - k - e; if (h < 0) break; for (a = -h; a <= h; a++) { set(gx + a, y, gz - h, m); set(gx + a, y, gz + h, m); set(gx - h, y, gz + a, m); set(gx + h, y, gz + a, m); } }
    }
    function etage(L, F, sol, bande) {
      var x0 = gx - 26, z0 = gz - 26, i, j;
      B(x0, F - 1, z0, x0 + 52, F - 1, z0 + 52, sol); B(x0, F, z0, x0 + 52, F + 3, z0 + 52, v.MARBLE); B(x0, F + bande, z0, x0 + 52, F + bande, z0 + 52, v.GOLDBRICK); B(x0, F + 4, z0, x0 + 52, F + 4, z0 + 52, v.MARBLE);
      for (j = 1; j < N; j++) for (i = 1; i < N; i++) if ((i + j) % 2 === 0) set(x0 + PAS * i, F + 2, z0 + PAS * j, v.GOLDLAMP);
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var x = cx(i), z = cz(j); B(x - 1, F, z - 1, x + 1, F + 3, z + 1, 0); if (L.ouvert(i, j, 0)) B(x + 2, F, z - 1, x + 2, F + 3, z + 1, 0); if (L.ouvert(i, j, 1)) B(x - 1, F, z + 2, x + 1, F + 3, z + 2, 0); }
      if (L.hall) B(cx(L.hall[0]) - 1, F, cz(L.hall[1]) - 1, cx(L.hall[2]) + 1, F + 3, cz(L.hall[3]) + 1, 0);
    }
    // la salle du sarcophage (tout en bas), puis les deux étages du labyrinthe
    C.salle(gx - BOSS.r, BOSS.y, gz - BOSS.r, gx + BOSS.r, BOSS.y + 6, gz + BOSS.r, v.MARBLE, v.GOLDBRICK, v.MARBLE);
    B(gx - BOSS.r, 1, gz - 1, gx + BOSS.r, 1, gz + 1, v.CARPET); B(gx - 1, 1, gz - BOSS.r, gx + 1, 1, gz + BOSS.r, v.CARPET);
    for (a = -12; a <= 12; a += 6) [[a, -14], [a, 14], [-14, a], [14, a]].forEach(function (q) { if (abs(q[0]) < 3 || abs(q[1]) < 3) return; B(gx + q[0], 2, gz + q[1], gx + q[0], 8, gz + q[1], v.GOLDBRICK); set(gx + q[0], 5, gz + q[1], v.GOLDLAMP); });
    B(gx + 8, 2, gz - 3, gx + 12, 2, gz + 3, v.GOLDBRICK); B(gx + 9, 3, gz - 2, gx + 11, 3, gz + 2, v.GOLD); B(gx + 10, 3, gz - 1, gx + 10, 3, gz + 1, 0); B(gx + 13, 2, gz - 3, gx + 13, 6, gz - 3, v.GOLDLAMP); B(gx + 13, 2, gz + 3, gx + 13, 6, gz + 3, v.GOLDLAMP);
    etage(L1, NIV[1].y, v.MARBLE, 0); etage(L0, NIV[0].y, v.GOLDBRICK, 3);
    // le plafond de l'étage 0 = le sol doré de la Salle du Soleil (tout l'intérieur de la pyramide, au-dessus)
    B(gx - 30, 26, gz - 30, gx + 30, 26, gz + 30, v.GOLDBRICK);
    // l'entrée (face ouest) : un tunnel, un petit hall, la porte du labyrinthe
    B(gx - 33, 22, gz - 7, gx - 27, 25, gz - 7, v.MARBLE); B(gx - 33, 22, gz + 7, gx - 27, 25, gz + 7, v.MARBLE);
    B(gx - 35, 22, gz - 1, gx - 26, 24, gz + 1, 0); B(gx - 26, 25, gz - 1, gx - 26, 25, gz + 1, v.GOLDBRICK);
    [-2, 2].forEach(function (s) { B(gx - 36, 22, gz + s, gx - 36, 26, gz + s, v.GOLDBRICK); set(gx - 36, 27, gz + s, v.GOLDLAMP); }); B(gx - 36, 26, gz - 1, gx - 36, 26, gz + 1, v.GOLDBRICK);
    set(gx - 28, 24, gz - 7, v.GOLDLAMP); set(gx - 28, 24, gz + 7, v.GOLDLAMP);
    // l'escalier de l'est : de l'étage 0 à l'étage -1 (9 marches vers le nord)
    B(gx + 26, 12, gz - 14, gx + 30, 26, gz + 2, v.MARBLE);
    B(gx + 26, 22, gz - 1, gx + 29, 25, gz + 1, 0);
    for (k = 0; k < 9; k++) B(gx + 27, 21 - k, gz - 2 - k, gx + 29, 24 - k, gz - 2 - k, 0);
    B(gx + 26, 13, gz - 13, gx + 29, 16, gz - 11, 0); set(gx + 30, 24, gz, v.GOLDLAMP); set(gx + 30, 15, gz - 12, v.GOLDLAMP); set(gx + 30, 20, gz - 6, v.GOLDLAMP);
    // l'escalier de l'ouest : de l'étage -1 à la salle du sarcophage (11 marches vers le nord), puis le couloir des flammes
    B(gx - 30, 1, gz - 2, gx - 26, 17, gz + 18, v.MARBLE);
    B(gx - 29, 13, gz + 15, gx - 26, 16, gz + 17, 0);
    for (k = 0; k < 11; k++) B(gx - 29, 12 - k, gz + 14 - k, gx - 27, 15 - k, gz + 14 - k, 0);
    B(gx - 29, 2, gz - 1, gx - 27, 5, gz + 3, 0); set(gx - 30, 15, gz + 16, v.GOLDLAMP); set(gx - 30, 9, gz + 9, v.GOLDLAMP); set(gx - 30, 4, gz + 1, v.GOLDLAMP);
    B(gx - 26, 1, gz - 2, gx - 16, 6, gz + 2, v.MARBLE); B(gx - 26, 2, gz - 1, gx - 16, 5, gz + 1, 0);
    [-25, -23, -20].forEach(function (d) { B(gx + d, 1, gz - 1, gx + d, 1, gz + 1, v.IRON); });
    // les pièges posés dans le sol
    function bande(q, F, id) { for (var s = -1; s <= 1; s++) set(q.x + q.dz * s, F - 1, q.z + q.dx * s, id); }
    function fosse(q, F) {
      B(q.x - 2, F - 4, q.z - 2, q.x + 2, F - 2, q.z + 2, v.MARBLE); B(q.x - 1, F - 3, q.z - 1, q.x + 1, F - 2, q.z + 1, 0);
      var H = []; for (var s = -1; s <= 1; s++) { set(q.x + q.dz * s, F - 3, q.z + q.dx * s, v.MARBLE); B(q.x + q.dx + q.dz * s, F - 3, q.z + q.dz + q.dx * s, q.x + q.dx + q.dz * s, F - 2, q.z + q.dz + q.dx * s, v.MARBLE); for (var t = -1; t <= 1; t++) H.push([q.x + s, F - 1, q.z + t, v.HATCH]); }
      H.forEach(function (c) { set(c[0], c[1], c[2], v.HATCH); }); q.H = H;
    }
    function grille(q, F) { var G = []; for (var s = -1; s <= 1; s++) for (var y = F; y <= F + 3; y++) G.push([q.x + 2 * q.dx + q.dz * s, y, q.z + 2 * q.dz + q.dx * s, v.GATE]); G.forEach(function (c) { set(c[0], c[1], c[2], v.GATE); }); return G; }
    function fausse(q, F) { var d = (q.d + 2) % 4; for (var s = -1; s <= 1; s++) for (var y = F; y <= F + 2; y++) set(q.x + 2 * DX[d] + DZ[d] * s, y, q.z + 2 * DZ[d] + DX[d] * s, v.GATE); }
    PLAN.f0.forEach(function (q) { bande(q, NIV[0].y, v.GOLD); }); PLAN.f1.forEach(function (q) { bande(q, NIV[1].y, v.GOLD); });
    PLAN.pi0.forEach(function (q) { bande(q, NIV[0].y, v.IRON); }); PLAN.pi1.forEach(function (q) { bande(q, NIV[1].y, v.IRON); });
    PLAN.fo0.forEach(function (q) { fosse(q, NIV[0].y); }); PLAN.fo1.forEach(function (q) { fosse(q, NIV[1].y); });
    PLAN.fp0.forEach(function (q) { fausse(q, NIV[0].y); }); PLAN.fp1.forEach(function (q) { fausse(q, NIV[1].y); });
    PLAN.grilleHall = grille({ x: cx(4), z: cz(6), dx: 1, dz: 0 }, NIV[0].y);
    PLAN.grilleMur = grille({ x: gx - 24, z: gz + 16, dx: -1, dz: 0 }, NIV[1].y);   // la grille de la sortie de l'étage -1 (le levier rouge est sur le bon chemin)
    // le hall du milieu : 4 marches vers la Salle du Soleil
    for (k = 0; k < 4; k++) B(gx - 3 + k, 22, gz - 5, gx - 3 + k, 22 + k, gz - 4, v.GOLDBRICK);
    B(gx - 4, 26, gz - 5, gx, 26, gz - 4, 0);
    // la Salle du Soleil : des tas d'or, un soleil de lustres
    [[-14, -12], [13, -14], [-12, 14], [15, 11], [0, 18], [18, -2]].forEach(function (q, n) { var r = 2 + n % 2; for (var hy = 0; hy <= r; hy++) for (var ax = -r + hy; ax <= r - hy; ax++) for (var az = -r + hy; az <= r - hy; az++) if (abs(ax) + abs(az) <= r - hy + 1) set(gx + q[0] + ax, 27 + hy, gz + q[1] + az, v.GOLD); });
    B(gx + 8, 27, gz + 8, gx + 8, 31, gz + 8, v.MARBLE); B(gx + 7, 32, gz + 7, gx + 9, 32, gz + 9, v.GOLDLAMP); set(gx + 8, 33, gz + 8, v.GOLD);
    [[-20, -20], [20, -20], [-20, 20], [20, 20]].forEach(function (q) { B(gx + q[0], 27, gz + q[1], gx + q[0], 28, gz + q[1], v.MARBLE); set(gx + q[0], 29, gz + q[1], v.GOLDLAMP); });
    for (var sy = -3; sy <= 3; sy++) for (var sz2 = -3; sz2 <= 3; sz2++) { var sr = sy * sy + sz2 * sz2; if (sr <= 5) set(gx, 42 + sy, gz + sz2, v.GOLDLAMP); else if ((sy === 0 || sz2 === 0 || abs(sy) === abs(sz2)) && sr <= 18) set(gx, 42 + sy, gz + sz2, v.GOLD); }   // un soleil d'or suspendu sous la pointe
    B(gx - 14, 26, gz + 4, gx + 8, 26, gz + 5, v.CARPET); B(gx + 8, 26, gz + 4, gx + 9, 26, gz + 11, v.CARPET);

    TT.push(Date.now() - t0);
    // ---------- 2.6 le ROCHER DE SÉSAME et la Salle au Trésor ----------
    var sx = SE.x, sz = SE.z, S = SALLE;
    C.poser(S.x0 - 1, S.z0 - 1, sx + 16, S.z1 + 1);
    for (var dy = 0; dy <= 9; dy++) for (var dz = -13; dz <= 13; dz++) for (var dx = -15; dx <= 14; dx++) {
      var q2 = (dx / 13.5) * (dx / 13.5) + (dy / 9.7) * (dy / 9.7) + (dz / 12) * (dz / 12) + U.bruit((sx + dx) * .21, (sz + dz) * .21 + dy * .17) * .22;
      if (q2 < 1) set(sx + dx, Y + dy, sz + dz, q2 > .8 && C.h2(dx + dy * 7, dz) < .3 ? v.MOSS : v.STONE);
    }
    B(S.x0, S.y0, S.z0, S.x1, S.y1, S.z1, 0); B(S.x0 - 1, 2, S.z0 - 1, S.x1 + 1, 2, S.z1 + 1, v.GOLDBRICK); B(S.x0 - 1, 15, S.z0 - 1, S.x1 + 1, 15, S.z1 + 1, v.MARBLE); B(S.x0 - 1, 3, S.z0 - 1, S.x1 + 1, 14, S.z0 - 1, v.MARBLE); B(S.x0 - 1, 3, S.z1 + 1, S.x1 + 1, 14, S.z1 + 1, v.MARBLE); B(S.x0 - 1, 3, S.z0, S.x0 - 1, 14, S.z1, v.MARBLE); B(S.x1 + 1, 3, S.z0, S.x1 + 1, 14, S.z1, v.MARBLE);
    B(S.x0, 2, sz - 2, S.x1, 2, sz + 2, v.CARPET); B(S.x0 + 4, 2, S.z0, S.x0 + 8, 2, S.z1, v.CARPET);
    for (k = 0; k < 7; k++) [sz - 10, sz + 9].forEach(function (pz) { var px = S.x0 + 6 + k * 8; B(px, 3, pz, px + 1, 14, pz + 1, v.MARBLE); B(px, 3, pz, px + 1, 3, pz + 1, v.GOLDBRICK); B(px, 14, pz, px + 1, 14, pz + 1, v.GOLDBRICK); B(px, 8, pz, px + 1, 8, pz + 1, v.GOLDLAMP); });
    for (k = 0; k < 7; k++) { set(S.x0 + 3 + k * 8, 15, sz - 4, v.GOLDLAMP); set(S.x0 + 3 + k * 8, 15, sz + 4, v.GOLDLAMP); set(S.x0 + 7 + k * 7, 15, S.z0 + 4, v.GOLDLAMP); set(S.x0 + 7 + k * 7, 15, S.z1 - 4, v.GOLDLAMP); }
    for (k = 0; k < 16; k++) { var tx2 = S.x0 + 3 + bas(rnd() * 50), tz2 = (k % 2 ? sz - 18 + bas(rnd() * 6) : sz + 12 + bas(rnd() * 6)), r2 = 1 + bas(rnd() * 3); for (var hy = 0; hy <= r2; hy++) for (var ax2 = -r2 + hy; ax2 <= r2 - hy; ax2++) for (var az2 = -r2 + hy; az2 <= r2 - hy; az2++) { var X = tx2 + ax2, Z = tz2 + az2; if (X >= S.x0 && X <= S.x1 && Z >= S.z0 && Z <= S.z1 && abs(ax2) + abs(az2) <= r2 - hy + 1) set(X, 3 + hy, Z, hy === r2 && k % 3 === 0 ? v.DIAMOND : v.GOLD); } }
    B(S.x0, 3, sz - 3, S.x0 + 2, 3, sz + 3, v.GOLDBRICK); B(S.x0, 4, sz - 3, S.x0, 9, sz - 3, v.GOLDLAMP); B(S.x0, 4, sz + 3, S.x0, 9, sz + 3, v.GOLDLAMP);   // l'estrade du grand coffre
    // le couloir derrière la porte, l'escalier (19 marches vers l'ouest), l'arrivée dans la salle
    B(sx + 4, 21, sz - 3, sx + 10, 27, sz + 3, v.MARBLE); B(sx + 5, 22, sz - 2, sx + 9, 26, sz + 2, 0);
    for (k = 0; k < 19; k++) { B(sx + 4 - k, 20 - k, sz - 3, sx + 4 - k, 26 - k, sz + 3, v.MARBLE); B(sx + 4 - k, 21 - k, sz - 2, sx + 4 - k, 25 - k, sz + 2, 0); if (k % 5 === 2) { set(sx + 4 - k, 24 - k, sz - 3, v.GOLDLAMP); set(sx + 4 - k, 24 - k, sz + 3, v.GOLDLAMP); } }
    B(sx - 15, 3, sz - 2, sx - 15, 7, sz + 2, 0);
    // la niche devant la porte et la grande porte de pierre
    B(sx + 11, 22, sz - 4, sx + 16, 28, sz + 4, 0); B(sx + 10, 21, sz - 4, sx + 16, 21, sz + 4, v.MARBLE);
    B(sx + 10, 22, sz - 3, sx + 10, 27, sz - 3, v.GOLDBRICK); B(sx + 10, 22, sz + 3, sx + 10, 27, sz + 3, v.GOLDBRICK); B(sx + 10, 27, sz - 3, sx + 10, 27, sz + 3, v.GOLDBRICK); set(sx + 11, 27, sz - 3, v.GOLDLAMP); set(sx + 11, 27, sz + 3, v.GOLDLAMP);
    var porte = []; for (y = 22; y <= 26; y++) for (dz = -2; dz <= 2; dz++) porte.push([sx + 10, y, sz + dz, dz === 0 || y === 24 ? v.GOLD : v.MARBLE]);
    porte.forEach(function (c) { set(c[0], c[1], c[2], c[3]); }); C.poi.desertPorte = porte;
    TT.push(Date.now() - t0); C.poi.desertT = TT; C.poi.desertMs = Date.now() - t0;
  }, 20);

  // =====================================================================================
  //  3. LES MODÈLES (chacun = un seul maillage de boîtes colorées)
  // =====================================================================================
  var K, brille, feu;
  function mod(boites, mat, parent, x, y, z) { var g = new K.Group(); K.Ln(g, boites, 0, 0, 0, mat || undefined); if (parent) parent.add(g); if (x != null) g.position.set(x, y, z); return g; }
  var MOD = {
    fennec: function () { var c = 0xe8c48a, o = 0xffd9c0; return mod([[.3, .26, .52, 0, .3, 0, c], [.26, .24, .24, 0, .46, -.32, c], [.12, .1, .12, 0, .4, -.46, 0xfff4e0], [.06, .06, .05, 0, .42, -.53, 0x222222], [.1, .3, .05, -.11, .72, -.3, c], [.1, .3, .05, .11, .72, -.3, c], [.05, .2, .03, -.11, .72, -.33, o], [.05, .2, .03, .11, .72, -.33, o], [.05, .05, .03, -.07, .5, -.445, 0x111111], [.05, .05, .03, .07, .5, -.445, 0x111111], [.12, .12, .4, 0, .36, .42, c, .5], [.12, .12, .12, 0, .47, .6, 0xfff4e0], [.07, .2, .07, -.1, .1, -.18, c], [.07, .2, .07, .1, .1, -.18, c], [.07, .2, .07, -.1, .1, .18, c], [.07, .2, .07, .1, .1, .18, c]]); },
    flamant: function () { var r = 0xff8fb5, f = 0xff6f9f; return mod([[.05, .75, .05, -.08, .38, 0, f], [.05, .75, .05, .08, .38, 0, f], [.36, .3, .6, 0, .9, 0, r], [.3, .2, .2, 0, .98, .32, 0xffb0c8], [.1, .55, .1, 0, 1.25, -.3, r, .25], [.16, .14, .2, 0, 1.56, -.42, r], [.08, .09, .14, 0, 1.52, -.56, 0xffe08a], [.07, .08, .08, 0, 1.48, -.64, 0x222222], [.04, .04, .02, -.085, 1.58, -.44, 0x111111], [.04, .04, .02, .085, 1.58, -.44, 0x111111]]); },
    tortue: function () { var v2 = 0x4f8f45, c = 0x8fbf6a; return mod([[.6, .26, .7, 0, .28, 0, v2], [.4, .1, .5, 0, .44, 0, 0x6aa85a], [.14, .06, .16, -.14, .5, -.1, 0x3d7537], [.14, .06, .16, .14, .5, .12, 0x3d7537], [.2, .16, .22, 0, .26, -.44, c], [.04, .04, .02, -.06, .3, -.555, 0x111111], [.04, .04, .02, .06, .3, -.555, 0x111111], [.14, .12, .18, -.3, .1, -.24, c], [.14, .12, .18, .3, .1, -.24, c], [.14, .12, .18, -.3, .1, .24, c], [.14, .12, .18, .3, .1, .24, c], [.08, .06, .14, 0, .2, .4, c]]); },
    lezard: function () { var c = 0x7fbf3f; return mod([[.14, .08, .42, 0, .08, 0, c], [.12, .08, .16, 0, .1, -.28, 0x9fd85a], [.07, .05, .36, 0, .06, .36, c], [.2, .03, .06, 0, .03, -.14, 0x5f9f2f], [.2, .03, .06, 0, .03, .14, 0x5f9f2f], [.03, .03, .02, -.04, .14, -.35, 0x111111], [.03, .03, .02, .04, .14, -.35, 0x111111]]); },
    papillon: function (c) { c = c || 0xff9a3c; return mod([[.04, .04, .22, 0, 0, 0, 0x2a2230], [.26, .02, .2, -.15, .02, -.04, c, 0, 0, .5], [.26, .02, .2, .15, .02, -.04, c, 0, 0, -.5], [.18, .02, .14, -.12, .01, .1, 0xfff0a8, 0, 0, .5], [.18, .02, .14, .12, .01, .1, 0xfff0a8, 0, 0, -.5]]); },
    dromadaire: function () { var c = 0xc9a268, f = 0xb08a52; return mod([[.7, .7, 1.5, 0, 1.5, 0, c], [.5, .42, .7, 0, 2.05, .05, c], [.28, .9, .3, 0, 2.05, -.8, c, .45], [.34, .32, .6, 0, 2.5, -1.2, c], [.3, .16, .22, 0, 2.4, -1.5, 0xe0c090], [.06, .08, .03, -.12, 2.58, -1.3, 0x111111], [.06, .08, .03, .12, 2.58, -1.3, 0x111111], [.08, .14, .06, -.14, 2.72, -1.0, f], [.08, .14, .06, .14, 2.72, -1.0, f], [.18, 1.2, .18, -.24, .6, -.55, f], [.18, 1.2, .18, .24, .6, -.55, f], [.18, 1.2, .18, -.24, .6, .55, f], [.18, 1.2, .18, .24, .6, .55, f], [.06, .5, .06, 0, 1.4, .8, f, -.3], [.74, .1, .8, 0, 1.88, 0, 0xd23b3b], [.76, .3, .1, 0, 1.6, -.3, 0x2aa7c9], [.76, .3, .1, 0, 1.6, .3, 0xffd34d]]); },
    tente: function (c1, c2) { return mod([[.12, 3.1, 3.4, -1.05, 1.3, 0, c1, 0, 0, -.68], [.12, 3.1, 3.4, 1.05, 1.3, 0, c1, 0, 0, .68], [.13, 3.1, .5, -1.05, 1.3, -.9, c2, 0, 0, -.68], [.13, 3.1, .5, 1.05, 1.3, -.9, c2, 0, 0, .68], [.13, 3.1, .5, -1.05, 1.3, .9, c2, 0, 0, -.68], [.13, 3.1, .5, 1.05, 1.3, .9, c2, 0, 0, .68], [.12, 2.7, .12, 0, 1.35, -1.7, 0x8a5c32], [.12, 2.7, .12, 0, 1.35, 1.7, 0x8a5c32], [.2, .2, .2, 0, 2.8, -1.7, 0xffd34d], [3.6, .05, 3.2, 0, .03, 0, c2], [.5, .25, .5, -.6, .15, .6, 0xb5651d], [.4, .5, .4, .6, .28, .8, 0xc8743a], [.26, .12, .26, .6, .58, .8, 0xa85a2a]]); },
    hamac: function () { var c = 0xff8a3a, d = 0xfff0a8; return mod([[.9, .08, 2.2, 0, .1, 0, c], [.9, .08, 1.2, 0, .42, -1.6, c, .42], [.9, .08, 1.2, 0, .42, 1.6, c, -.42], [.92, .09, .3, 0, .11, -.5, d], [.92, .09, .3, 0, .11, .5, d], [.05, .05, 1, 0, .9, -2.5, 0x8a5c32, .5], [.05, .05, 1, 0, .9, 2.5, 0x8a5c32, -.5], [.5, .14, .4, 0, .2, -.8, 0xffffff]]); },
    etal: function () { return mod([[2.4, .1, 1.1, 0, .9, 0, 0x8a5c32], [.12, .9, .12, -1.1, .45, -.45, 0x5a3a1e], [.12, .9, .12, 1.1, .45, -.45, 0x5a3a1e], [.12, .9, .12, -1.1, .45, .45, 0x5a3a1e], [.12, .9, .12, 1.1, .45, .45, 0x5a3a1e], [.12, 1.6, .12, -1.1, 1.7, .45, 0x5a3a1e], [.12, 1.6, .12, 1.1, 1.7, .45, 0x5a3a1e], [2.7, .08, 1.5, 0, 2.5, .1, 0xd23b3b, .2], [.5, .08, 1.52, -.8, 2.52, .1, 0xfff0e0, .2], [.5, .08, 1.52, .3, 2.52, .1, 0xfff0e0, .2], [.3, .3, .3, -.8, 1.1, 0, 0xff8a3a], [.3, .3, .3, -.4, 1.1, .1, 0xffd34d], [.26, .4, .26, .2, 1.15, 0, 0x2aa7c9], [.4, .2, .4, .8, 1.05, 0, 0x8fbf6a]]); },
    scarabee: function (ech, or) { var c = or ? 0xffd34d : 0x2a6a8a, d = or ? 0xfff0a8 : 0x1c4a66, e = ech || 1; return mod([[.5 * e, .26 * e, .62 * e, 0, .22 * e, 0, c], [.24 * e, .27 * e, .6 * e, -.13 * e, .23 * e, .02, d], [.36 * e, .2 * e, .22 * e, 0, .2 * e, -.4 * e, 0x14202a], [.05 * e, .05 * e, .2 * e, -.1 * e, .3 * e, -.56 * e, 0x14202a], [.05 * e, .05 * e, .2 * e, .1 * e, .3 * e, -.56 * e, 0x14202a], [.8 * e, .05 * e, .06 * e, 0, .1 * e, -.2 * e, 0x14202a], [.86 * e, .05 * e, .06 * e, 0, .1 * e, 0, 0x14202a], [.8 * e, .05 * e, .06 * e, 0, .1 * e, .2 * e, 0x14202a]], or ? brille : null); },
    momie: function () { var b = 0xe9dfc6, o = 0xcbbf9f; return mod([[.26, .6, .28, -.16, .3, 0, b], [.26, .6, .28, .16, .3, 0, b], [.66, .7, .4, 0, .95, 0, b], [.68, .06, .42, 0, .8, 0, o], [.68, .06, .42, 0, 1.08, 0, o, 0, 0, .12], [.5, .46, .46, 0, 1.55, 0, b], [.52, .06, .48, 0, 1.46, 0, o, 0, 0, -.15], [.12, .1, .03, -.12, 1.6, -.24, 0xffe45a], [.12, .1, .03, .12, 1.6, -.24, 0xffe45a], [.2, .2, .6, -.42, 1.1, -.3, b], [.2, .2, .6, .42, 1.1, -.3, b], [.08, .5, .04, .2, .7, .22, o, .2]]); },
    statue: function () { return mod([[.9, .7, .9, 0, .35, 0, 0xd8d2c4], [1.1, .12, 1.1, 0, .76, 0, 0xffd34d], [.7, .36, .86, 0, 1.0, 0, 0xffd34d], [.34, .38, .84, -.18, 1.02, .02, 0xfff0a8], [.5, .28, .3, 0, .98, -.56, 0xb98a1a], [1.1, .07, .08, 0, .88, -.28, 0xb98a1a], [1.2, .07, .08, 0, .88, 0, 0xb98a1a], [1.1, .07, .08, 0, .88, .28, 0xb98a1a]]); },
    levier: function () { return mod([[.6, .5, .6, 0, .25, 0, 0x8a8f9a], [.7, .1, .7, 0, .52, 0, 0xffd34d]]); },
    manche: function () { return mod([[.1, .9, .1, 0, .45, 0, 0x5a3a1e], [.24, .24, .24, 0, .95, 0, 0xd23b3b]]); },
    piques: function (dx, dz) { var t = []; for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b += 2) { var px = dz * a + dx * b * .25, pz = dx * a + dz * b * .25; t.push([.16, .9, .16, px, .45, pz, 0xc8ccd4], [.08, .3, .08, px, 1.0, pz, 0xeef2f6]); } return mod(t); },
    flamme: function () { var t = []; for (var a = -1; a <= 1; a++) t.push([.6, 1.3, .6, 0, .65, a, 0xff6a10, 0, .5], [.4, 1.9, .4, 0, .95, a + .05, 0xffb02a, 0, .2], [.2, 2.5, .2, 0, 1.25, a - .05, 0xfff3b0], [.3, .7, .3, .1, 1.9, a + .2, 0xff8a1a, .3, .4]); return mod(t, feu); },
    bouton: function (c) { return mod([[.8, .6, .8, 0, .3, 0, 0xd8d2c4], [.6, .16, .6, 0, .68, 0, c]]); },
    chat: function () { var c = 0xffd34d, d = 0xb98a1a; return mod([[1.6, .4, 2.2, 0, .2, 0, 0xd8d2c4], [1.1, 1.5, 1.2, 0, 1.15, .2, c], [.9, .9, .8, 0, 2.3, -.1, c], [.22, .4, .12, -.3, 2.9, -.1, c], [.22, .4, .12, .3, 2.9, -.1, c], [.2, .12, .04, -.2, 2.42, -.51, 0x2ad17a], [.2, .12, .04, .2, 2.42, -.51, 0x2ad17a], [.14, .1, .06, 0, 2.2, -.52, 0xff8fb5], [.3, 1.0, .3, -.34, .9, -.5, c], [.3, 1.0, .3, .34, .9, -.5, c], [.2, .2, 1.3, .7, .5, .9, c, 0, .6], [.96, .12, .86, 0, 1.92, -.1, 0x2aa7c9], [.2, .2, .06, 0, 1.8, -.54, d]]); },
    jarres: function (L) { var t = []; L.forEach(function (q, n) { var c = n % 3 ? 0xc8743a : 0x2a8fb0, s = q[2] || 1; t.push([.7 * s, .9 * s, .7 * s, q[0], .45 * s, q[1], c], [.5 * s, .1 * s, .5 * s, q[0], .58 * s, q[1], 0xffd34d], [.4 * s, .24 * s, .4 * s, q[0], 1.0 * s, q[1], c], [.5 * s, .08 * s, .5 * s, q[0], 1.14 * s, q[1], 0xa85a2a]); }); return mod(t); },
    tasPieces: function () { var c = 0xffd34d, t = [[.7, .12, .7, 0, .06, 0, 0xe0a81a]]; for (var n = 0; n < 9; n++) t.push([.22, .06, .22, sin(n * 2.4) * .22, .15 + n * .035, cos(n * 2.4) * .22, n % 2 ? c : 0xfff0a8, 0, n]); return mod(t, brille); },
    parchemin: function () { return mod([[.5, .62, .06, 0, .3, 0, 0xf4e6c0], [.56, .1, .12, 0, .62, 0, 0xd8b870], [.56, .1, .12, 0, 0, 0, 0xd8b870], [.3, .04, .07, 0, .42, 0, 0x8a5c32], [.3, .04, .07, 0, .3, 0, 0x8a5c32], [.2, .04, .07, -.05, .18, 0, 0x8a5c32]]); },
    panneau: function () { return mod([[.16, 2.2, .16, 0, 1.1, 0, 0x8a5c32], [1.5, .34, .1, 0, 1.95, 0, 0xe8c85a], [1.5, .34, .1, 0, 1.5, 0, 0xe8c85a]]); }
  };
  // Toutankharton : la momie géante en bandelettes, avec sa couronne en carton
  function modeleBoss() {
    var g = new K.Group(), b = 0xe9dfc6, o = 0xcbbf9f, car = 0xb98a55;
    var corps = mod([[.8, 1.3, .8, -.55, .65, 0, b], [.8, 1.3, .8, .55, .65, 0, b], [.84, .1, .84, -.55, .4, 0, o], [.84, .1, .84, .55, .9, 0, o], [2.1, 1.9, 1.2, 0, 2.2, 0, b], [2.14, .1, 1.24, 0, 1.6, 0, o, 0, 0, .08], [2.14, .1, 1.24, 0, 2.1, 0, o, 0, 0, -.1], [2.14, .1, 1.24, 0, 2.6, 0, o, 0, 0, .06], [.3, .9, .06, .5, 1.3, -.62, o, 0, 0, .2], [.5, .5, .05, -.5, 2.3, -.63, 0xff6f9f]], null, g);
    var tete = mod([[1.3, 1.15, 1.2, 0, .58, 0, b], [1.34, .1, 1.24, 0, .3, 0, o, 0, 0, .1], [1.34, .1, 1.24, 0, .86, 0, o, 0, 0, -.08], [.5, .16, .06, 0, .2, -.61, 0x5a3a2a], [1.5, .6, 1.4, 0, 1.4, 0, car], [.7, .06, .5, -.5, 1.74, -.5, car, .5, 0, .3], [.7, .06, .5, .5, 1.74, .5, car, -.5, 0, -.3], [1.52, .12, .2, 0, 1.4, -.62, 0xe8d9a0], [.5, .3, .04, 0, 1.4, -.72, 0xffd34d]], null, g, 0, 3.15, 0);
    var yeux = mod([[.3, .22, .05, -.3, .66, -.61, 0xffe45a], [.3, .22, .05, .3, .66, -.61, 0xffe45a], [.1, .12, .06, -.3, .66, -.62, 0x3a2a12], [.1, .12, .06, .3, .66, -.62, 0x3a2a12]], brille, tete);
    var bras = function (x) { return mod([[.55, 1.7, .55, 0, -.85, 0, b], [.58, .1, .58, 0, -.5, 0, o], [.58, .1, .58, 0, -1.2, 0, o], [.12, .7, .05, x * .2, -1.9, 0, o]], null, g, x, 3.0, 0); }, bL = bras(-1.35), bR = bras(1.35);
    var ruban = mod([[.3, .05, 3.4, .6, 0, 2.2, b], [.3, .05, 3.0, -.7, .3, -2.0, b], [3.2, .05, .3, 2.2, .15, -.4, b], [3.0, .05, .3, -2.1, .4, .5, b]], null, g, 0, 1.7, 0); ruban.visible = false;
    var etoiles = K.label('💫 💫 💫', '#ffe45a', 1.6, 'rgba(0,0,0,0)'); etoiles.position.y = 5.4; etoiles.visible = false; g.add(etoiles);
    g.userData = { corps: corps, tete: tete, bL: bL, bR: bR, ruban: ruban, etoiles: etoiles, yeux: yeux };
    return g;
  }

  // =====================================================================================
  //  4. LE MODULE DE JEU
  // =====================================================================================
  var M, ZONES = [], T = 0, PIECES = ['SÉ', 'SA', 'ME'];
  function zone(x, z, r, up) { var Z = { x: x, z: z, r: r, g: new K.Group(), up: up, betes: [], d: 1e9 }; ZONES.push(Z); M.O.racine.add(Z.g); return Z; }
  function etiq(Z, txt, x, y, z, col, ech) { var s = K.label(txt, col || '#ffe08a', ech || 1.2); s.position.set(x, y, z); Z.g.add(s); return s; }
  function nbF() { var f = M.s.f; return f[0] + f[1] + f[2]; }
  function formule(O, i, ou) { var s = M.s; if (s.f[i]) return; s.f[i] = 1; O.popup({ title: 'MORCEAU DE FORMULE : « ' + PIECES[i] + ' »', text: '📜 ' + ou, sub: nbF() < 3 ? 'Tu en as ' + nbF() + ' sur 3. Il en faut 3 pour ouvrir le Rocher de Sésame' : 'Tu as les 3 morceaux : SÉ - SA - ME ! Cours au Rocher de Sésame (rayon violet)', color: '#c9a2ff' }); O.son('victory'); }
  function coffre(O, id, x, y, z, pieces, yaw, plus, verrou) {
    return O.coffre({ x: x, y: y, z: z, yaw: yaw || 0, ouvert: function () { return !!M.s.cf[id]; }, verrou: verrou, ouvrir: function (c, O) { M.s.cf[id] = 1; O.toast('🧰 Un coffre ! ' + O.payer(pieces, 'Coffre du désert'), '#ffd34d', true); if (plus) plus(O); } });
  }
  // ---------- les petits animaux ----------
  var VIT = { fennec: 2.6, tortue: .45, flamant: .6, lezard: 4.5, papillon: 1.5, dromadaire: 1.1 };
  function bete(Z, type, x, z, r, ech, arg) { var g = MOD[type](arg); if (ech) g.scale.setScalar(ech); Z.g.add(g); var b = { m: g, type: type, x0: x, z0: z, r: r, x: x, z: z, tx: x, tz: z, y: OC.fond(x, z), att: Math.random() * 3, t: Math.random() * 9, v: VIT[type] }; g.position.set(x, b.y, z); Z.betes.push(b); return b; }
  function vieBete(b, dt, O) {
    var dx = b.tx - b.x, dz = b.tz - b.z, d = hyp(dx, dz), bouge = d > .25, m = b.m, hop = 0; b.t += dt;
    if (b.suit) { var p = O.game.player; b.tx = p.pos.x + sin(p.yaw) * 2.6; b.tz = p.pos.z + cos(p.yaw) * 2.6; bouge = d > 1.2; }
    if (!bouge) { b.att -= dt; if (b.att <= 0 && !b.suit) { var a = Math.random() * 6.283, rr = Math.random() * b.r, nx = b.x0 + cos(a) * rr, nz = b.z0 + sin(a) * rr, ty = OC.type(nx, nz); if (b.type === 'flamant' ? OC.fond(nx, nz) >= 21 : b.type === 'tortue' || b.type === 'papillon' ? ty > 0 : ty === 2 && OC.fond(nx, nz) < 26) { b.tx = nx; b.tz = nz; } b.att = b.type === 'lezard' ? .4 + Math.random() * 3 : b.type === 'papillon' ? Math.random() : 1 + Math.random() * 5; } }
    else { var pas = min(d, (b.suit ? min(7, 1.5 + d) : b.v) * dt); b.x += dx / d * pas; b.z += dz / d * pas; var ya = Math.atan2(-dx, -dz) - m.rotation.y; m.rotation.y += Math.atan2(sin(ya), cos(ya)) * min(1, dt * 6); b.y = b.suit ? max(21.3, O.sol(b.x, b.z, 27) || 22) : OC.fond(b.x, b.z); }
    if (b.type === 'fennec') hop = bouge ? abs(sin(b.t * 11)) * .14 : 0; else if (b.type === 'papillon') { hop = 1 + sin(b.t * 2.3) * .5; m.scale.x = .35 + abs(sin(b.t * 16)) * .75; } else if (b.type === 'flamant') m.rotation.x = sin(b.t * .8) > .7 ? .35 : 0; else if (b.type === 'dromadaire') hop = bouge ? abs(sin(b.t * 5)) * .06 : 0;
    m.position.set(b.x, (b.type === 'tortue' || b.type === 'papillon' ? max(b.y, 21.6) : b.y) + hop, b.z);
  }

  // ---------- le scarabée lumineux qui montre le chemin ----------
  var GUI = { pts: [], i: 0, t: 0, m: null, y: 0 };
  function caseJoueur(p) { return max(0, min(N - 1, rond((p.x - .5 - cx(0)) / PAS))) + N * max(0, min(N - 1, rond((p.z - .5 - cz(0)) / PAS))); }
  function guider(O) {
    var p = O.game.player.pos, n = p.y > 19 ? 0 : 1, L = n ? L1 : L0, versLevier = n === 1 && !M.s.mur && PLAN.mur, ch = L.chemin(caseJoueur(p), versLevier ? PLAN.mur.c : L.arr[0] + L.arr[1] * N); if (!ch) return;
    GUI.pts = ch.slice(0, 15); GUI.i = 0; GUI.t = 26; GUI.y = NIV[n].y + 1.3; GUI.m.position.set(p.x, GUI.y, p.z); GUI.fin = ch.length <= 15;
    O.son('pickup'); O.toast(versLevier ? '✨ Suis le scarabée doré : il t\'emmène au levier rouge !' : '✨ Suis le scarabée doré : il connaît le chemin !', '#ffe45a');
  }
  function vieGuide(dt, O) {
    var g = GUI.m; if (GUI.t <= 0) { g.visible = false; return; } GUI.t -= dt; g.visible = true;
    if (GUI.i < GUI.pts.length) { var c = GUI.pts[GUI.i], tx = cx(c % N) + .5, tz = cz(bas(c / N)) + .5, dx = tx - g.position.x, dz = tz - g.position.z, d = hyp(dx, dz); if (d < .2) GUI.i++; else { var pas = min(d, 5.5 * dt); g.position.x += dx / d * pas; g.position.z += dz / d * pas; g.rotation.y = Math.atan2(-dx, -dz); } if (Math.random() < dt * 9 && O.game.effects.puff) O.game.effects.puff(g.position.clone(), { n: 1, color: 0xffe45a, size: .16, grow: .05, life: 5, rise: .05, spread: .1, alpha: .9 }); }
    g.position.y = GUI.y + sin(T * 5) * .15;
  }

  // ---------- les ennemis de la pyramide ----------
  var ENN = [], BOSSE = null, LEBOSS = null;
  function mordre(e, pl, O, dmg, r) { var p = pl.pos; if (hyp(p.x - e.pos.x, p.z - e.pos.z) < r && abs(p.y - e.pos.y) < 1.6 && e.t > (e.mem.cd || 0)) { e.mem.cd = e.t + 1.3; pl.hurt(dmg, e.pos.clone()); } }
  function scarabee(O, x, y, z, bx, bz) {
    var e = O.ennemi({ type: 'scarabee', nom: 'Scarabée', hp: REG.SCARABEE_PV, w: .45, h: .5, aggro: 10, modele: MOD.scarabee(1.3), x: x + .5, y: y, z: z + .5, update: function (e, dt, pl) {
      var m = e.mem; m.s += m.sens * dt * 2.2 / (m.l || 1); if (m.s > 1) { m.s = 1; m.sens = -1; } else if (m.s < 0) { m.s = 0; m.sens = 1; }
      e.pos.x = m.ax + (m.bx - m.ax) * m.s; e.pos.z = m.az + (m.bz - m.az) * m.s; e.model.rotation.y = Math.atan2(-(m.bx - m.ax) * m.sens, -(m.bz - m.az) * m.sens); e.model.rotation.z = sin(e.t * 18) * .08; mordre(e, pl, O, 5, 1.1);
    } });
    e.mem.ax = x + .5; e.mem.az = z + .5; e.mem.bx = bx + .5; e.mem.bz = bz + .5; e.mem.l = hyp(bx - x, bz - z); e.mem.s = Math.random(); e.mem.sens = 1; ENN.push(e); return e;
  }
  function momie(O, x, y, z) {
    var e = O.ennemi({ type: 'momie', nom: 'Petite momie', hp: REG.MOMIE_PV, w: .4, h: 1.7, aggro: 10, modele: MOD.momie(), x: x + .5, y: y, z: z + .5, update: function (e, dt, pl) {
      var p = pl.pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = hyp(dx, dz), W = O.W, vu = d < 10 && abs(p.y - e.pos.y) < 1.5;
      if (vu) for (var k = 1; k < d; k += .8) if (W.solid(e.pos.x + dx / d * k, e.pos.y + 1, e.pos.z + dz / d * k)) { vu = false; break; }
      if (vu && d > 1) { var nx = e.pos.x + dx / d * 1.7 * dt, nz = e.pos.z + dz / d * 1.7 * dt; if (!W.solid(nx, e.pos.y + .5, nz)) { e.pos.x = nx; e.pos.z = nz; } e.model.rotation.y = Math.atan2(-dx, -dz); if (!e.mem.bouh) { e.mem.bouh = 1; O.toast('🧟 « Bouh ! » fait une petite momie', '#e9dfc6'); } }
      e.model.rotation.z = sin(e.t * (vu ? 7 : 1.5)) * .09; mordre(e, pl, O, 8, 1.3);
    } });
    ENN.push(e); return e;
  }
  function peupler(O) {
    PLAN.pat0.forEach(function (q) { scarabee(O, q.x, NIV[0].y, q.z, q.x + q.dx * PAS, q.z + q.dz * PAS); });
    PLAN.pat1.forEach(function (q) { scarabee(O, q.x, NIV[1].y, q.z, q.x + q.dx * PAS, q.z + q.dz * PAS); });
    PLAN.co0.concat(PLAN.co1).forEach(function (q, n) { var F = n < PLAN.co0.length ? NIV[0].y : NIV[1].y; scarabee(O, q.x - DZ[q.d], F, q.z - DX[q.d], q.x + DZ[q.d], q.z + DX[q.d]); });
    PLAN.mom.forEach(function (q) { momie(O, q.x, NIV[1].y, q.z); });
    scarabee(O, GP.x - 12, 27, GP.z + 6, GP.x + 12, GP.z + 6); scarabee(O, GP.x + 14, 27, GP.z - 8, GP.x + 14, GP.z + 4);
  }
  function vider() { ENN.forEach(function (e) { if (!e.dead) e.die(true); }); ENN.length = 0; }

  // ---------- TOUTANKHARTON ----------
  function reveiller(O) {
    var g = modeleBoss();
    LEBOSS = O.ennemi({ type: 'toutankharton', nom: 'Toutankharton', hp: REG.BOSS_PV, w: 1.3, h: 4.4, aggro: 40, boss: true, modele: g, x: GP.x + 6.5, y: BOSS.y, z: GP.z + .5, update: majBoss, touche: toucheBoss, mort: finBoss });
    LEBOSS.mem.ph = 1; LEBOSS.mem.trans = 3; LEBOSS.mem.cd = 3; LEBOSS.mem.at = 4; LEBOSS.mem.tour = 0; LEBOSS.untargetable = true;
    O.popup({ title: 'TOUTANKHARTON', text: '😴 « QUI OSE ME RÉVEILLER ? Je faisais une sieste de 3000 ans ! »', sub: 'La momie géante garde le Soleil de Sable', color: '#ffe45a', legendary: true }); O.son('roar'); O.game.effects.addShake(.4);
  }
  function toucheBoss(e, n) {
    var m = e.mem, mx = e.hpMax;
    if (m.ph === 3) { if (m.vertige) e.hp -= n * .8; else e.hp += n * .5; }
    if (m.ph === 1 && e.hp < mx * .66) { e.hp = mx * .66; m.ph = 2; m.trans = 2.8; M.O.toast('🧻 « Oh non ! Mes bandelettes se déroulent ! »', '#e9dfc6', true); e.model.userData.ruban.visible = true; e.model.userData.corps.scale.x = .82; M.O.son('roar'); }
    else if (m.ph === 2 && e.hp < mx * .33) { e.hp = mx * .33; m.ph = 3; m.trans = 2.8; m.tour = 0; M.O.toast('🌪️ « Puisque c\'est comme ça... je fais la TOUPIE ! »', '#ffe45a', true); e.model.userData.corps.scale.x = .66; M.O.son('roar'); }
  }
  function majBoss(e, dt, pl, O) {
    var m = e.mem, p = pl.pos, u = e.model.userData, dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = hyp(dx, dz) || 1, v = 0, t = e.t, k;
    if (p.y > 10 || d > 45) { e.die(true); LEBOSS = null; O.bandeau(''); return; }   // le joueur est parti : il se rendort (et se soigne)
    if ((m.aff = (m.aff || 0) - dt) < 0) { m.aff = .3; O.bandeau('👑 TOUTANKHARTON <small>❤️ ' + max(1, rond(e.hp / e.hpMax * 100)) + ' %</small>'); }
    u.bL.rotation.x = -1.2 + sin(t * 3) * .25; u.bR.rotation.x = -1.2 - sin(t * 3) * .25; u.tete.rotation.z = sin(t * 2) * .08; u.tete.rotation.x = 0; u.etoiles.visible = false;
    if (m.trans > 0) { m.trans -= dt; e.untargetable = true; e.model.rotation.y += dt * 9; u.ruban.rotation.y -= dt * 5; if (m.trans <= 0) e.untargetable = false; return; }
    var face = Math.atan2(-dx, -dz);
    if (m.ph < 3) {
      e.model.rotation.y = face; v = d > 3 ? (m.ph === 1 ? 2 : 2.5) : 0; u.ruban.rotation.y = sin(t * 2) * .5;
      if ((m.cd -= dt) <= 0) { m.cd = m.ph === 1 ? 2.2 : 3.2; O.tir({ x: e.pos.x + dx / d * 1.6, y: e.pos.y + 3, z: e.pos.z + dz / d * 1.6, dx: dx, dy: p.y + 1 - e.pos.y - 3, dz: dz, vitesse: 12, dmg: 8, ennemi: true, taille: .4, couleur: 0xe9dfc6, vie: 4 }); O.son('shot', { pitch: .6 }); }
      if (m.ph === 2) {      // il éternue de la poussière
        m.at -= dt; if (m.at < 1.3) { u.tete.rotation.x = -.5 * (1.3 - max(0, m.at)); v = 0; if (!m.dit) { m.dit = 1; O.toast('🤧 « A... A... AAAA... »', '#e8d9a0'); } }
        if (m.at <= 0) { m.at = 5.5; m.dit = 0; O.toast('💨 « ...TCHOUM ! » Un nuage de vieille poussière !', '#e8d9a0', true); O.son('roar', { pitch: 1.6 }); O.game.effects.addShake(.25);
          for (k = -3; k <= 3; k++) { var a = face + k * .2; O.tir({ x: e.pos.x - sin(a) * 1.5, y: e.pos.y + 3.2, z: e.pos.z - cos(a) * 1.5, dx: -sin(a), dy: -.22, dz: -cos(a), vitesse: 9, dmg: 6, ennemi: true, taille: .5, couleur: 0xd8c090, vie: 2.6 }); }
          if (O.game.effects.puff) O.game.effects.puff(new K.V3(e.pos.x + dx / d * 2, e.pos.y + 3.2, e.pos.z + dz / d * 2), { n: 10, color: 0xd8c090, size: .8, grow: 2, life: 1.4, rise: .3, spread: 1.6, alpha: .7 });
          var vivants = 0; ENN.forEach(function (q) { if (!q.dead && q.mem.duBoss) vivants++; }); if (vivants < 3) { var sc = scarabee(O, bas(e.pos.x), BOSS.y, bas(e.pos.z), bas(e.pos.x) + (Math.random() < .5 ? 6 : -6), bas(e.pos.z) + (Math.random() < .5 ? 2 : -2)); sc.mem.duBoss = 1; }
        }
      }
    } else {                  // la toupie, puis le vertige
      m.tour += dt; var cyc = m.tour % 9;
      if (cyc < 5.5) { m.vertige = 0; e.model.rotation.z = 0; e.model.rotation.y += dt * 13; u.ruban.rotation.y = 0; v = 4.6; u.bL.rotation.x = u.bR.rotation.x = -1.57; if (d < 2.9 && t > (m.cdT || 0)) { m.cdT = t + 1; pl.hurt(10, e.pos.clone()); } }
      else { if (!m.vertige) { m.vertige = 1; O.toast('💫 « Ouh là là, ça tourne... » Il a le vertige : c\'est le moment de l\'attaquer !', '#ffe45a', !m.vu3); m.vu3 = 1; } u.etoiles.visible = true; e.model.rotation.y += dt * 1.2; e.model.rotation.z = sin(t * 3) * .12; u.tete.rotation.z = sin(t * 5) * .3; v = 0; }
    }
    if (m.ph < 3) { e.model.rotation.z = 0; if (d < 2.5 && t > (m.cdT || 0)) { m.cdT = t + 1.6; pl.hurt(10, e.pos.clone()); } }
    e.pos.x = max(GP.x - 12, min(GP.x + 7, e.pos.x + dx / d * v * dt)); e.pos.z = max(GP.z - 12, min(GP.z + 12, e.pos.z + dz / d * v * dt)); e.pos.y = BOSS.y + (v ? abs(sin(t * 6)) * .15 : 0);
  }
  function finBoss(e, O) {
    var s = M.s; s.boss = 1; LEBOSS = null; O.bandeau(''); vider();
    O.toast('😴 « Bon... d\'accord... tu as gagné. Je retourne me coucher. Bonne nuit ! »', '#e9dfc6', true);
    O.relique('soleil');
    O.game.later(5, function () { O.bravo({ title: 'TOUTANKHARTON S\'EST RENDORMI !', text: '☀️ Le Soleil de Sable est à toi. La momie ronfle déjà dans son sarcophage', sub: 'Un rayon de soleil te ramène dehors', color: '#ffe45a' }, REG.BOSS_PIECES, 'Toutankharton'); O.medaille('desert-momie', 'Dompteur de momie', '👑', 'Rendormir Toutankharton'); });
  }

  // ---------- Naïma, la marchande nomade de la Grande Oasis ----------
  // sans arme à feu, on ne peut pas battre la momie : Naïma en donne une (une seule fois)
  function estArme(O) { var A = O.K.armes || {}; return O.game.player.items.some(function (i) { return A[i] && A[i].kind !== 'tool'; }); }
  function parlerNaima(n, O) {
    var s = M.s, nb = s.fen[0] + s.fen[1] + s.fen[2] + s.fen[3] + s.fen[4];
    if (!s.arme && !estArme(O)) { s.arme = 1; O.game.later(9, function () { if (estArme(O)) return; try { O.game.player.giveWeapon('pistol'); } catch (e) { } O.toast('🔫 Naïma te donne un Pistolet Moineau : la pyramide est pleine de scarabées !', '#ffd34d', true); }); }
    if (!s.m1) { s.m1 = 1; n.dire('Bienvenue à la Grande Oasis, petit Éclaireur ! Je suis Naïma. Catastrophe : mes 5 bébés fennecs sont partis jouer dans les dunes et ils se sont perdus ! Tu les retrouves ? Suis les rayons de lumière jaune.', 12); }
    else if (s.m1 === 1 && nb < 5) n.dire('Tu as retrouvé ' + nb + ' bébé' + (nb > 1 ? 's' : '') + ' fennec' + (nb > 1 ? 's' : '') + ' sur 5. Ils sont dans les dunes autour de l\'oasis, de ce côté du fleuve. Cherche les rayons jaunes !');
    else if (s.m1 === 1) { s.m1 = 2; n.dire('Mes bébés ! Tous les 5 ! Merci, tu es un champion. Tiens, ils ont déterré ce vieux papier dans le sable. Il y a écrit « SA ». C\'est un morceau de la formule du Rocher de Sésame !', 12); O.bravo({ title: 'LES 5 BÉBÉS FENNECS', text: '🦊 Ils sont tous rentrés à l\'oasis et font déjà la sieste', color: '#ffd34d' }, REG.M_FENNECS, 'Les bébés fennecs'); O.game.later(4, function () { formule(O, 1, 'Les bébés fennecs l\'avaient trouvé dans le sable'); O.sync(); O.sauver(); }); }
    else if (!s.m2) { s.m2 = 1; n.dire('Encore un souci ! Bosse, mon dromadaire, est parti boire à l\'Oasis des Flamants, tout au nord-est (un rayon vert, après la Grande Pyramide). Il est têtu... Va le chercher, il te suivra jusqu\'ici.', 12); }
    else if (s.m2 === 1) n.dire('Bosse est à l\'Oasis des Flamants : passe le pont, dépasse la Grande Pyramide, et cherche le rayon vert. Appuie sur E près de lui, il te suivra.');
    else if (s.m2 === 2) { if (BOSSE && hyp(BOSSE.x - n.x, BOSSE.z - n.z) < 14) { s.m2 = 3; BOSSE.suit = false; n.dire('Bosse ! Te voilà, gros gourmand ! Merci Éclaireur. Voilà de quoi t\'acheter plein de choses.', 9); O.bravo({ title: 'BOSSE EST RENTRÉ', text: '🐪 Le dromadaire a retrouvé Naïma (et son seau de dattes)', color: '#ffd34d' }, REG.M_BOSSE, 'Le dromadaire Bosse'); } else n.dire('Où est Bosse ? Je ne le vois pas... Il doit te suivre jusqu\'ici. S\'il traîne, retourne le chercher !'); }
    else if (!s.m3) { s.m3 = 1; n.dire('Je vais te dire un grand secret. Sous le Rocher de Sésame (le rayon violet, à l\'ouest) dort un trésor énorme. La porte s\'ouvre avec une formule en 3 morceaux : « SÉ » est dans la Pyramide du Scarabée, « ME » dans la Pyramide du Chat (les rayons orange).', 14); }
    else if (s.m3 === 1 && !s.sesame) n.dire(nbF() < 3 ? 'Il te manque encore : ' + PIECES.filter(function (q, i) { return !s.f[i]; }).join(' et ') + '. « SÉ » : Pyramide du Scarabée, au nord. « ME » : Pyramide du Chat, au sud-est. Suis les rayons orange !' : 'Tu as les 3 morceaux ! File au Rocher de Sésame (rayon violet, à l\'ouest) et dis la formule devant la porte.');
    else if (s.m3 === 1) { s.m3 = 2; n.dire('Tu as ouvert le Rocher de Sésame ! Personne n\'avait réussi depuis mille ans. Tu es le roi du désert !', 9); O.bravo({ title: 'LE SECRET DE SÉSAME', text: '🪨 Tu as trouvé la formule et ouvert la grande porte', color: '#c9a2ff' }, REG.M_SESAME, 'Le secret de Sésame'); }
    else n.dire(s.boss ? 'Tu as rendormi Toutankharton ET ouvert Sésame... Reste donc boire un thé à la menthe, grand héros !' : 'Il reste la Grande Pyramide (le rayon doré). Tout au fond, la momie Toutankharton garde le Soleil de Sable, un Trésor des Anciens. N\'aie pas peur : elle est surtout très grognon.');
  }
  function marqueNaima() { var s = M.s; if (!s.m1) return '!'; if (s.m1 === 1) return s.fen.indexOf(0) < 0 ? '!' : '?'; if (!s.m2) return '!'; if (s.m2 < 3) return '?'; if (!s.m3) return '!'; if (s.m3 === 1) return s.sesame ? '!' : '?'; return null; }

  function ouvrirSesame(O) {
    var P = OC.poi.desertPorte, g = O.game; M.ouvre = true;
    O.toast('📣 « SÉ... SA... ME... OUVRE-TOI ! »', '#c9a2ff', true); O.son('roar', { pitch: .5 });
    [26, 25, 24, 23, 22].forEach(function (y, i) { g.later(1.4 + i * .55, function () { O.blocs(P.filter(function (c) { return c[1] === y; }), 0); g.effects.addShake(.35); O.son('gate'); O.eclat(SE.x + 11, y + .5, SE.z + .5, [0xd8d2c4, 0xffd34d, 0xffffff], 22); }); });
    g.later(4.4, function () { M.s.sesame = 1; M.ouvre = false; O.popup({ title: 'SÉSAME S\'OUVRE !', text: '🪨 La porte de pierre a disparu en grondant. Un escalier descend sous le sable...', sub: 'On dit que la salle au trésor est ÉNORME', color: '#c9a2ff', legendary: true }); O.son('victory'); O.medaille('desert-sesame', 'Sésame, ouvre-toi !', '🪨', 'Ouvrir le Rocher de Sésame'); O.sync(); O.sauver(); });
  }

  M = OC.module({
    id: 'desert',
    etat: function () { return { vu: 0, f: [0, 0, 0], sesame: 0, or: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], cf: {}, m1: 0, fen: [0, 0, 0, 0, 0], m2: 0, m3: 0, hall: 0, mur: 0, p2: 0, boss: 0 }; },
    init: function (O) {
      // un K.O. contre la momie : on revient dans le couloir d'à côté, pas à l'autre bout de la carte
      var pl0 = O.game.player, rs0 = pl0.respawn.bind(pl0);
      pl0.respawn = function (m) {
        var b = LEBOSS, ici = b && !b.dead && O.I.world === 'iles' && pl0.pos.y < 10; rs0(m); if (!ici) return;
        pl0.pos.set(GP.x - 15.5, BOSS.y + .3, GP.z + .5); pl0.vel.set(0, 0, 0); O.flux(true); b.hp = min(b.hpMax * (b.mem.ph === 1 ? 1 : b.mem.ph === 2 ? .66 : .33), b.hp + b.hpMax * REG.BOSS_SOIN); b.pos.set(GP.x + 6.5, BOSS.y, GP.z + .5); b.mem.trans = 4;
        O.toast('😴 « Ha ! Encore toi ? » Toutankharton est déjà fatigué : retournes-y !', '#e9dfc6', true);
      };
      K = O.K; M.O = O; brille = new K.Basic({ vertexColors: true }); feu = new K.Basic({ vertexColors: true, transparent: true, opacity: .72, depthWrite: false });
      var S = SALLE, gx = GP.x, gz = GP.z, F0 = NIV[0].y, F1 = NIV[1].y, Z, i;
      // ----- les repères : un grand rayon de couleur au-dessus de chaque lieu -----
      var REP = M.rep = new K.Group(); O.racine.add(REP);
      [[gx + .5, 57, gz + .5, 0xffd34d], [SE.x, 34, SE.z, 0xb070ff], [P2.x + .5, 33, P2.z + .5, 0xff8a3a], [P3.x + .5, 33, P3.z + .5, 0xff8a3a], [OA.x, 22, OA.z, 0x4fe07a], [O2.x, 22, O2.z, 0x4fe07a], [O3.x, 22, O3.z, 0x4fe07a], [522, 23, -470, 0x5fc8ff]].forEach(function (q) { var b = K.beam(q[3], 110, 1.1); b.position.set(q[0], q[1] + 55, q[2]); REP.add(b); });

      // ----- la Grande Oasis -----
      Z = zone(OA.x, OA.z, 125);
      var t1 = MOD.tente(0x8a3fb0, 0xffd34d); t1.position.set(NAIMA.x + .5, Y, NAIMA.z - 3.5); t1.rotation.y = PI / 2; Z.g.add(t1);
      var et = MOD.etal(); et.position.set(NAIMA.x + .5, Y, NAIMA.z + 2.2); et.rotation.y = PI; Z.g.add(et);
      [[271, -464, .5, 0xd23b3b, 0xfff0e0], [267, -481, -.4, 0x2aa7c9, 0xfff0e0], [304, -452, 1.2, 0xff8a3a, 0xfff0a8]].forEach(function (q) { var t = MOD.tente(q[3], q[4]); t.position.set(q[0], OC.fond(q[0], q[1]), q[1]); t.rotation.y = q[2]; Z.g.add(t); });
      var ha = MOD.hamac(); ha.position.set(279.5, Y + .9, -472.5); Z.g.add(ha);
      var pa = MOD.panneau(); pa.position.set(291.5, Y, -450.5); Z.g.add(pa);
      etiq(Z, '🏜️ LA GRANDE OASIS', 291.5, 27.4, -450.5, '#7dffa0', 1.5);
      etiq(Z, 'Rayon doré = Grande Pyramide (passe le pont)', 291.5, 26.5, -450.5, '#ffd34d', .8);
      etiq(Z, 'Rayon violet = Rocher de Sésame', 291.5, 25.95, -450.5, '#c9a2ff', .8);
      etiq(Z, 'Rayons orange = petites pyramides · verts = oasis', 291.5, 25.4, -450.5, '#ffb070', .8);
      etiq(Z, '🌉 Vers la Grande Pyramide', 314.5, 25, -460.5, '#ffd34d', .9);
      for (i = 0; i < 3; i++) bete(Z, 'tortue', 288 + i * 2, -467 - i * 3, 9, i ? 1 : 1.4);
      [0xff9a3c, 0x5fc8ff, 0xff6fb0, 0xffe45a].forEach(function (c, n) { bete(Z, 'papillon', 284 + n * 3, -462 - n * 2, 13, 1.2, c); });
      bete(Z, 'lezard', 296, -452, 8); bete(Z, 'fennec', 276, -458, 9, .6); bete(Z, 'fennec', 277, -459, 9, .6);
      M.naima = O.pnj({ id: 'naima', nom: 'Naïma', ico: '🧕', col: '#8a3fb0', pitch: 1.25, look: { peau: 0xc68a5a, haut: 0x8a3fb0, bas: 0x4a2a6a, chapeau: 'turban', couleurChapeau: 0xffd34d, foulard: 0xff8a3a, cheveuxLongs: 1, cheveux: 0x2a1a12, ceinture: 0xffd34d }, x: NAIMA.x + .5, y: Y, z: NAIMA.z + .5, yaw: PI, parler: parlerNaima, marque: marqueNaima });
      M.objFen = FENNECS.map(function (q, n) {
        var g = MOD.fennec(); g.scale.setScalar(.7);
        return O.objet({ modele: g, x: q[0] + .5, y: OC.fond(q[0], q[1]), z: q[1] + .5, rayon: 1.8, couleur: 0xffe45a, hauteurFaisceau: 40, flotte: .1, visible: function () { return M.s.m1 === 1 && !M.s.fen[n]; }, pris: function (o, O) { var s = M.s; s.fen[n] = 1; var nb = s.fen[0] + s.fen[1] + s.fen[2] + s.fen[3] + s.fen[4]; O.toast(nb < 5 ? '🦊 Un bébé fennec ! Il saute dans ton sac (' + nb + ' / 5)' : '🦊 Les 5 bébés fennecs sont là ! Retourne voir Naïma', '#ffe45a', true); } });
      });
      // Bosse le dromadaire (il change d'oasis selon la mission)
      BOSSE = bete({ g: O.racine, betes: [] }, 'dromadaire', O3.x + 10, O3.z + 5, 4);

      // ----- les deux petites oasis -----
      Z = zone(O2.x, O2.z, 95); etiq(Z, '🦊 L\'Oasis des Fennecs', O2.x, 27, O2.z, '#7dffa0', 1.3);
      for (i = 0; i < 4; i++) bete(Z, 'fennec', O2.x + 11 + i, O2.z + i * 2 - 3, 13, i === 3 ? .6 : 1);
      bete(Z, 'papillon', O2.x - 9, O2.z, 10, 1.2, 0xff6fb0); bete(Z, 'papillon', O2.x, O2.z + 9, 10, 1.2, 0x5fc8ff); bete(Z, 'tortue', O2.x + 8, O2.z - 2, 8); bete(Z, 'lezard', O2.x - 10, O2.z + 6, 8);
      var t2 = MOD.tente(0xff8a3a, 0xfff0a8); t2.position.set(O2.x + 13.5, OC.fond(O2.x + 13, O2.z - 9), O2.z - 9); t2.rotation.y = .8; Z.g.add(t2);
      Z = zone(O3.x, O3.z, 95); etiq(Z, '🦩 L\'Oasis des Flamants', O3.x, 27, O3.z, '#7dffa0', 1.3);
      for (i = 0; i < 5; i++) bete(Z, 'flamant', O3.x + cos(i * 1.3) * 6.4, O3.z + sin(i * 1.3) * 6.4, 8, 1.15);
      bete(Z, 'papillon', O3.x + 9, O3.z, 10, 1.2, 0xffe45a); bete(Z, 'papillon', O3.x, O3.z - 9, 10, 1.2, 0xff9a3c); bete(Z, 'tortue', O3.x - 8, O3.z + 2, 8, 1.3);
      var t3 = MOD.tente(0xff6fb0, 0xfff0e0); t3.position.set(O3.x - 12.5, OC.fond(O3.x - 13, O3.z - 8), O3.z - 8); t3.rotation.y = -.7; Z.g.add(t3);
      Z = zone(521, -470, 80); etiq(Z, '⚓ Port des Sables', 510.5, 25.5, -470, '#9fdcff', 1.2);

      // ----- la Pyramide du Scarabée : 3 boutons de couleur, le coffre dans sa cage -----
      var BT = [[P2.x - 5.5, P2.z - 4.5, 0xe23b3b, 'rouge'], [P2.x + .5, P2.z - 6.5, 0x3a8ae8, 'bleu'], [P2.x + 6.5, P2.z - 4.5, 0xffd34d, 'jaune']], ORDRE = [1, 2, 0], seq = [];
      Z = zone(P2.x, P2.z, 70, function (dt, O, p, s) {
        if (s.p2 || p.y > 26) return;
        for (var n = 0; n < 3; n++) if (hyp(p.x - BT[n][0], p.z - BT[n][1]) < 1.7 && O.pressE('appuyer sur le scarabée ' + BT[n][3])) {
          seq.push(n); O.son('pickup', { pitch: .8 + n * .2 }); O.eclat(BT[n][0], Y + 1, BT[n][1], [BT[n][2], 0xffffff], 12);
          if (ORDRE[seq.length - 1] !== n) { seq.length = 0; O.toast('💨 Pfff ! Raté... Un nuage de poussière te chatouille le nez. Regarde bien le mur et recommence !', '#ffd0a0'); O.son('hit'); }
          else if (seq.length === 3) { s.p2 = 1; O.toast('✨ CLAC ! La cage s\'ouvre !', '#ffe45a', true); O.son('gate'); O.game.effects.addShake(.2); O.sync(); O.sauver(); }
          else O.toast('👍 Bien ! Et ensuite ?', '#9fffb0');
        }
      });
      BT.forEach(function (q) { var b = MOD.bouton(q[2]); b.position.set(q[0], Y, q[1]); Z.g.add(b); var sc = MOD.scarabee(1.1); sc.position.set(q[0], Y + .76, q[1]); Z.g.add(sc); });
      etiq(Z, '🔵 puis 🟡 puis 🔴', P2.x + .5, 25.2, P2.z - 4.5, '#ffffff', 1.3); etiq(Z, 'Le scarabée aime le ciel, puis le soleil, puis la fraise', P2.x + .5, 24.3, P2.z - 4.5, '#ffe08a', .6);
      etiq(Z, '🪲 La Pyramide du Scarabée', P2.x + .5, 28.5, P2.z + 12, '#ffb070', 1.3);
      bete(Z, 'lezard', P2.x - 4, P2.z + 15, 7); bete(Z, 'lezard', P2.x + 6, P2.z + 14, 7);
      coffre(O, 'p2', P2.x + .5, Y, P2.z + .5, 40, PI, function (O) { formule(O, 0, 'Il était caché dans le coffre de la Pyramide du Scarabée'); }, function () { return M.s.p2 ? null : '🔒 La cage est fermée. Regarde le mur : appuie sur les 3 scarabées de couleur dans le bon ordre'; });

      // ----- la Pyramide du Chat : reste sur le tapis rouge -----
      var cdChat = 0, vuChat = 0;
      Z = zone(P3.x, P3.z, 70, function (dt, O, p, s) {
        var ax = p.x - P3.x, az = p.z - P3.z; if (abs(ax - .5) > 9.4 || abs(az - .5) > 9.4 || p.y > Y + .6 || p.y < Y - .5) return;
        if (O.pres(P3.x + 7.5, Y, P3.z - 4, 2.6) && O.pressE('caresser le Grand Chat d\'or')) { O.son('villager', { pitch: 2 }); O.toast('🐱 « Miaou. Les tapis, c\'est fait pour marcher dessus. Le reste, c\'est MON sol. »', '#ffe45a'); }
        if (OC.poi.desertTapis[bas(ax) + ',' + bas(az)] || T < cdChat) return;
        cdChat = T + 1.3; var c = ax > 0 ? -1 : 1; O.tir({ x: p.x + c * 5, y: Y + 1.3, z: p.z, dx: -c, dy: 0, dz: 0, vitesse: 16, dmg: 5, ennemi: true, taille: .18, couleur: 0x8a5c32, vie: 1.2 }); O.son('shot', { pitch: 1.5 });
        if (!vuChat) { vuChat = 1; O.toast('🏹 Des flèches ! Le Grand Chat n\'aime pas qu\'on marche à côté de son tapis rouge', '#ffd0a0', true); }
      });
      var chat = MOD.chat(); chat.position.set(P3.x + 7.5, Y, P3.z - 5.5); chat.rotation.y = PI / 2; Z.g.add(chat);
      etiq(Z, '🐾 Marche seulement sur le tapis rouge !', P3.x - 6, 24.6, P3.z + .5, '#ff9a8a', .8); etiq(Z, '🐱 La Pyramide du Chat', P3.x - 12, 28.5, P3.z + .5, '#ffb070', 1.3);
      bete(Z, 'lezard', P3.x - 15, P3.z + 4, 7);
      coffre(O, 'p3', P3.x + 7.5, Y, P3.z + .5, 40, PI / 2, function (O) { formule(O, 2, 'Il était dans le coffre du Grand Chat d\'or'); });

      // ----- le Rocher de Sésame et la Salle au Trésor -----
      Z = zone(SE.x - 30, SE.z, 130, function (dt, O, p, s) {
        if (s.sesame || M.ouvre || !O.pres(SE.x + 12.5, Y, SE.z + .5, 3.6, 3)) return;
        if (nbF() < 3) { if (O.pressE('lire la porte de pierre')) O.popup({ title: 'LA PORTE DE SÉSAME', text: '🪨 « Dis la formule magique et je m\'ouvrirai. » Tu connais : ' + PIECES.map(function (q, i) { return s.f[i] ? q : '??'; }).join(' - '), sub: 'Les morceaux sont dans les 2 petites pyramides (rayons orange) et chez Naïma, à la Grande Oasis', color: '#c9a2ff' }); }
        else if (O.pressE('dire la formule magique')) ouvrirSesame(O);
      });
      etiq(Z, '🪨 LE ROCHER DE SÉSAME', SE.x + 12, 30.5, SE.z + .5, '#c9a2ff', 1.5); etiq(Z, '💰 LA SALLE AU TRÉSOR', S.x1 - 6, 9, SE.z + .5, '#ffd34d', 1.6);
      var jr = [], rj = U.hasard(7); for (i = 0; i < 30; i++) jr.push([i < 15 ? 1 + rj() * 2 : 53 + rj() * 2, 1 + (i % 15) * 2.6 + rj(), .8 + rj() * .6]);
      var ja = MOD.jarres(jr); ja.position.set(S.x0, S.y0, S.z0); Z.g.add(ja);
      M.objOr = []; for (i = 0; i < 28; i++) (function (n) {
        M.objOr.push(O.objet({ modele: MOD.tasPieces(), x: S.x0 + 3.5 + (n % 14) * 4, y: S.y0, z: SE.z + (n < 14 ? -6 : 7) + .5, rayon: 1.5, faisceau: false, flotte: .35, couleur: 0xffd34d, visible: function () { return !M.s.or[n]; }, pris: function (o, O) { M.s.or[n] = 1; var nb = 0; for (var k = 0; k < 28; k++) if (M.s.or[k]) nb++; O.toast('🪙 ' + O.payer(REG.TAS_PIECES, 'Trésor de Sésame') + ' (' + nb + ' / 28 tas)', '#ffd34d'); if (nb === 28) { O.medaille('desert-or', 'Poches pleines', '🪙', 'Ramasser tout l\'or de Sésame'); O.sauver(); } } }));
      })(i);
      [[S.x1 - 4.5, SE.z - 7.5], [S.x1 - 4.5, SE.z + 8.5], [S.x0 + 20.5, SE.z - 7.5], [S.x0 + 20.5, SE.z + 8.5]].forEach(function (q, n) { coffre(O, 'se' + n, q[0], S.y0, q[1], 40, -PI / 2); });
      var gc = coffre(O, 'seFinal', S.x0 + 1.5, S.y0 + 1, SE.z + .5, REG.COFFRE_FINAL, -PI / 2, function (O) { O.game.later(1.5, function () { O.popup({ title: 'LE TRÉSOR DE SÉSAME', text: '👑 Le grand coffre des Anciens ! Tu es riche comme un roi du désert', sub: 'Naïma ne va pas en croire ses oreilles', color: '#ffd34d', legendary: true }); O.medaille('desert-tresor', 'Roi de Sésame', '👑', 'Ouvrir le grand coffre de Sésame'); }); });
      gc.g.scale.setScalar(2);

      // ----- la Grande Pyramide -----
      var STAT = [[gx - 28.5, F0, gz - 4.5], [gx + 28.5, F1, gz - 12.5], [gx + 3.5, F0, gz + 3.5, 1]], cdF = 0, cdP = 0, vuF = 0, vuT = 0, blague = 0;
      PLAN.st0.forEach(function (q) { STAT.push([q.x - .4, F0, q.z - .4]); }); PLAN.st1.forEach(function (q) { STAT.push([q.x - .4, F1, q.z - .4]); });
      var PIQ = PLAN.pi0.map(function (q) { return { q: q, F: F0 }; }).concat(PLAN.pi1.map(function (q) { return { q: q, F: F1 }; }));
      var FLE = PLAN.f0.map(function (q) { return { q: q, F: F0, cd: 0 }; }).concat(PLAN.f1.map(function (q) { return { q: q, F: F1, cd: 0 }; }));
      var FOS = PLAN.fo0.map(function (q) { return { q: q, F: F0, o: 0 }; }).concat(PLAN.fo1.map(function (q) { return { q: q, F: F1, o: 0 }; }));
      var FAU = PLAN.fp0.map(function (q) { return { q: q, F: F0 }; }).concat(PLAN.fp1.map(function (q) { return { q: q, F: F1 }; }));
      var FLA = [-25, -23, -20].map(function (d) { return { x: gx + d + .5 }; }), LV = PLAN.levier, MU = PLAN.mur;
      var BLAGUES = ['🚪 Raté ! C\'était une fausse porte. On entend une momie rigoler...', '🚪 Une fausse porte ! Derrière, il y a juste un mur (et une araignée qui dort).', '🚪 « Toc toc. - Qui est là ? - Personne, c\'est une fausse porte ! »'];
      Z = M.zp = zone(gx, gz, 90, function (dt, O, p, s) {
        var ax = p.x - gx, az = p.z - gz, m = max(abs(ax), abs(az)), dedans = m < 34 && p.y < 55.5 - m, n, q, a, b;
        if (dedans && !M.peuple) { M.peuple = true; peupler(O); } else if (!dedans && M.peuple && m > 48) { M.peuple = false; vider(); }
        vieGuide(dt, O);
        // les flammes (couloir avant la salle du boss)
        for (n = 0; n < 3; n++) { q = FLA[n]; a = ((T + n * 1.1) % 3.8) < 1.6; q.m.visible = a; if (a) { q.m.scale.y = .8 + sin(T * 23 + n) * .2; if (p.y < 6 && abs(p.x - q.x) < .85 && abs(az - .5) < 1.6 && T > cdF) { cdF = T + 1; O.blesser(REG.PIEGE + 2, q.x, 2, gz); O.toast('🔥 Aïe, ça brûle ! Attends que les flammes s\'éteignent, puis cours', '#ffb070'); } } }
        if (!dedans) return;
        // les piques
        for (n = 0; n < PIQ.length; n++) { q = PIQ[n]; a = (T + n * .9) % 3.4; b = a < .3 ? a / .3 : a < 1.3 ? 1 : a < 1.6 ? (1.6 - a) / .3 : 0; q.m.position.y = q.F - 1.25 + b * 1.2; if (b > .6 && abs(p.y - q.F) < 1.1 && abs((p.x - q.q.x - .5) * q.q.dx + (p.z - q.q.z - .5) * q.q.dz) < .75 && abs((p.x - q.q.x - .5) * q.q.dz + (p.z - q.q.z - .5) * q.q.dx) < 1.6 && T > cdP) { cdP = T + 1; O.blesser(REG.PIEGE, q.q.x + .5, q.F, q.q.z + .5); if (!vuT) { vuT = 1; O.toast('🦔 Des piques ! Sur les dalles grises, passe quand elles sont rentrées', '#ffd0a0', true); } } }
        // les dalles dorées : des flèches arrivent d'en face
        for (n = 0; n < FLE.length; n++) { q = FLE[n]; var Q = q.q; if (T > q.cd && abs(p.y - q.F) < .7 && abs((p.x - Q.x - .5) * Q.dx + (p.z - Q.z - .5) * Q.dz) < .5 && abs((p.x - Q.x - .5) * Q.dz + (p.z - Q.z - .5) * Q.dx) < 1.5) { q.cd = T + 3; for (a = -1; a <= 1; a++) O.tir({ x: Q.x + .5 + Q.dx * 5 + Q.dz * a * .9, y: q.F + 1.2, z: Q.z + .5 + Q.dz * 5 + Q.dx * a * .9, dx: -Q.dx, dy: 0, dz: -Q.dz, vitesse: 15, dmg: REG.PIEGE, ennemi: true, taille: .18, couleur: 0x8a5c32, vie: 1.5 }); O.son('shot', { pitch: 1.5 }); if (!vuF) { vuF = 1; O.toast('🏹 Une dalle piégée ! Les dalles dorées lancent des flèches : saute par-dessus', '#ffd0a0', true); } } }
        // les trappes : le sol s'ouvre, on tombe dans une petite fosse avec 2 marches pour ressortir
        for (n = 0; n < FOS.length; n++) { q = FOS[n]; a = hyp(p.x - q.q.x - .5, p.z - q.q.z - .5); if (!q.o && abs(p.x - q.q.x - .5) < 1.35 && abs(p.z - q.q.z - .5) < 1.35 && abs(p.y - q.F) < .4) { q.o = T; O.blocs(q.q.H, 0); O.son('gate', { pitch: 1.5 }); O.blesser(4); O.toast('🕳️ Une trappe ! Pas de panique : saute sur les 2 marches pour ressortir', '#ffd0a0', true); } else if (q.o && T - q.o > 5 && (a > 7 || abs(p.y - q.F) > 5)) { q.o = 0; O.blocs(q.q.H); } }
        // tout ce qui se fait avec E (un seul à la fois)
        for (n = 0; n < STAT.length; n++) { q = STAT[n]; if (abs(p.y - q[1]) < 2 && hyp(p.x - q[0], p.z - q[2]) < 2.3) { if (O.pressE(q[3] ? 'écouter la statue' : 'demander le chemin au scarabée')) { if (q[3]) O.toast('🪲 « Monte les marches dorées : la Salle du Soleil est juste au-dessus. »', '#ffe45a'); else guider(O); } return; } }
        if (!s.hall && abs(p.y - F0) < 2 && hyp(p.x - LV.x - .5, p.z - LV.z - .5) < 2.2) { if (O.pressE('tirer le levier')) { s.hall = 1; O.son('gate'); O.game.effects.addShake(.25); O.toast('⚙️ CLAC ! Au milieu du labyrinthe, une grille vient de s\'ouvrir...', '#ffe45a', true); O.sync(); O.sauver(); } return; }
        if (MU && !s.mur && abs(p.y - F1) < 2 && hyp(p.x - MU.x - .5, p.z - MU.z - .5) < 2.4) { if (O.pressE('tirer le levier')) { s.mur = 1; O.son('gate'); O.game.effects.addShake(.25); O.toast('⚙️ CLAC ! La grille de la sortie vient de s\'ouvrir. Suis le scarabée !', '#ffe45a', true); O.sync(); O.sauver(); } return; }
        for (n = 0; n < FAU.length; n++) { q = FAU[n]; b = (q.q.d + 2) % 4; if (abs(p.y - q.F) < 2 && hyp(p.x - q.q.x - .5 - DX[b], p.z - q.q.z - .5 - DZ[b]) < 1.5) { if (O.pressE('ouvrir la porte')) { O.toast(BLAGUES[blague++ % 3], '#e9dfc6', true); O.son('hit'); if (O.game.effects.puff) O.game.effects.puff(new K.V3(p.x, p.y + 1.5, p.z), { n: 8, color: 0xd8c090, size: .5, grow: 1.2, life: 1.2, rise: .4, spread: .8, alpha: .7 }); } return; } }
        // la salle du sarcophage
        if (p.y < 9.5 && abs(ax) < 16 && abs(az) < 16) {
          if (!s.boss && !LEBOSS && ax > -13) reveiller(O);
          if (s.boss && hyp(ax - .5, az - 12.5) < 2.4 && O.pressE('prendre le rayon de soleil (sortir)')) O.fondu(function () { O.tp(gx - 41.5, Y + .3, gz + .5, -PI / 2); O.toast('☀️ Te voilà dehors, devant la Grande Pyramide', '#ffe45a'); });
        }
        if (s.boss && p.y > 21 && p.y < 24 && hyp(ax + 28.5, az - 4.5) < 2 && O.pressE('prendre le rayon de soleil (salle du sarcophage)')) O.fondu(function () { O.tp(gx - 10.5, BOSS.y + .3, gz + .5, -PI / 2); });
      });
      STAT.forEach(function (q) { var st = MOD.statue(); st.position.set(q[0], q[1], q[2]); Z.g.add(st); });
      PIQ.forEach(function (q) { q.m = MOD.piques(q.q.dx, q.q.dz); q.m.position.set(q.q.x + .5, q.F - 1.25, q.q.z + .5); Z.g.add(q.m); });
      FLA.forEach(function (q) { q.m = MOD.flamme(); q.m.position.set(q.x, 2, gz + .5); Z.g.add(q.m); });
      var l1 = MOD.levier(); l1.position.set(LV.x + .5, F0, LV.z + .5); Z.g.add(l1); M.manche1 = MOD.manche(); M.manche1.position.set(LV.x + .5, F0 + .5, LV.z + .5); Z.g.add(M.manche1);
      if (MU) { var l2 = MOD.levier(); l2.position.set(MU.x + .5, F1, MU.z + .5); Z.g.add(l2); M.manche2 = MOD.manche(); M.manche2.position.set(MU.x + .5, F1 + .5, MU.z + .5); Z.g.add(M.manche2); etiq(Z, '🔴 Tire-moi ! J\'ouvre la grille de la sortie', MU.x + .5, F1 + 2.7, MU.z + .5, '#ff9a8a', .6); etiq(Z, '🔒 Grille fermée : tire le levier rouge (le scarabée sait où)', gx - 24.5, F1 + 2.7, gz + 16.5, '#ff9a8a', .55); }
      GUI.m = MOD.scarabee(1.7, true); GUI.m.visible = false; Z.g.add(GUI.m); var gb = K.beam(0xffe45a, 2.2, .22); gb.position.y = -.2; GUI.m.add(gb); OC.desert.GUI = GUI;
      M.rayons = [K.beam(0xffe45a, 6, .7), K.beam(0xffe45a, 3.5, .6)]; M.rayons[0].position.set(gx + .5, BOSS.y + 3, gz + 12.5); M.rayons[1].position.set(gx - 28.5, Y + 1.75, gz + 4.5); Z.g.add(M.rayons[0]); Z.g.add(M.rayons[1]);
      etiq(Z, '🔺 LA GRANDE PYRAMIDE', gx - 37, 30.5, gz + .5, '#ffd34d', 1.6);
      etiq(Z, '🪲 Perdu ? Appuie sur E près d\'une statue de scarabée', gx - 28.5, 24.7, gz - 3, '#ffe45a', .62);
      etiq(Z, 'Dalle dorée = flèches · Dalle grise = piques', gx - 28.5, 24.7, gz + 3.5, '#ff9a8a', .62);
      etiq(Z, '🔒 Un levier caché ouvre cette grille', cx(4) + 1.2, F0 + 2.7, cz(6) + .5, '#ff9a8a', .62);
      etiq(Z, '⬇️ Étage du dessous', gx + 28.5, F0 + 2.8, gz + .5, '#ffe45a', .7); etiq(Z, '⬇️ Salle du sarcophage', gx - 28, F1 + 2.8, gz + 16.5, '#ffe45a', .7);
      etiq(Z, '😴 Chut... Toutankharton dort', gx - 19, 5.2, gz + .5, '#e9dfc6', .7); etiq(Z, '☀️ LA SALLE DU SOLEIL', gx + 8.5, 35, gz + 8.5, '#ffd34d', 1.4);
      PLAN.co0.forEach(function (q, n) { coffre(O, 'a' + n, q.x + .5, F0, q.z + .5, 30, [PI / 2, PI, -PI / 2, 0][q.d]); }); PLAN.co1.forEach(function (q, n) { coffre(O, 'b' + n, q.x + .5, F1, q.z + .5, 30, [PI / 2, PI, -PI / 2, 0][q.d]); });
      coffre(O, 'sol0', gx - 14.5, 27, gz + 4.5, 60, PI / 2); coffre(O, 'sol1', gx + 8.5, 27, gz + 11.5, 60, PI);
      var dm = modeleBoss(); dm.rotation.x = -PI / 2; var dg = new K.Group(); dg.add(dm); dm.position.set(0, 1.9, 1.6); dm.scale.setScalar(.8);
      M.dormeur = O.pnj({ id: 'toutankharton', nom: 'Toutankharton', ico: '😴', col: '#b98a1a', pitch: .5, modele: dg, x: gx + 10.5, y: 3, z: gz + .5, yaw: PI / 2, parler: function (n) { n.dire(['Rrrr... Zzzz... encore cinq minutes, maman...', 'Zzz... rends-moi ma couronne en carton... Zzz...', 'Rrron... pschiii... ATCH... non rien... Zzz...'][bas(Math.random() * 3)], 6); } });
      M.dormeur.h = 2.5; M.pret = true;
    },
    update: function (dt, O) {
      var p = O.game.player.pos, s = M.s, dD = hyp(p.x - 300, p.z + 470), i, Z; T += dt;
      if (dD > 380 || O.dansFosse) { if (M.ici) { M.ici = false; M.rep.visible = false; BOSSE.m.visible = false; for (i = 0; i < ZONES.length; i++) ZONES[i].g.visible = false; if (M.peuple) { M.peuple = false; vider(); } } return; }
      M.ici = true; M.rep.visible = true;
      if (!s.vu && dD < 232 && OC.type(p.x, p.z) === 2 && hyp(p.x, p.z) > 300 && O.I.mode === 'playing') { s.vu = 1; O.popup({ title: 'LE GRAND DÉSERT', text: '🏜️ Des dunes, un grand fleuve, des oasis et des pyramides pleines de secrets !', sub: 'Suis la piste jusqu\'à la Grande Oasis : Naïma la marchande t\'y attend', color: '#ffd34d', legendary: true }); O.son('victory'); O.sauver(); }
      for (i = 0; i < ZONES.length; i++) { Z = ZONES[i]; var d = hyp(p.x - Z.x, p.z - Z.z), vis = d < Z.r; Z.g.visible = vis; if (!vis) continue; for (var k = 0; k < Z.betes.length; k++) vieBete(Z.betes[k], dt, O); if (Z.up) Z.up(dt, O, p, s); }
      // Bosse : à l'Oasis des Flamants, puis il suit le joueur, puis il reste près de Naïma
      var b = BOSSE, db = hyp(p.x - b.x, p.z - b.z); b.m.visible = db < 130;
      if (s.m2 === 3 && b.x0 !== NAIMA.x - 9) { b.x0 = NAIMA.x - 9; b.z0 = NAIMA.z - 3; b.suit = false; if (db > 60) { b.x = b.tx = b.x0; b.z = b.tz = b.z0; b.y = Y; } else { b.tx = b.x0; b.tz = b.z0; } }
      if (s.m2 === 2) { b.suit = true; if (db > 70) { b.x = p.x + 3; b.z = p.z + 3; } }
      if (b.m.visible) { vieBete(b, dt, O); if (s.m2 === 1 && db < 3.2 && O.pressE('appeler Bosse le dromadaire 🐪')) { s.m2 = 2; O.son('villager', { pitch: .5 }); O.toast('🐪 « Blblblbl ! » Bosse te suit. Ramène-le à Naïma, à la Grande Oasis', '#ffd34d', true); O.sauver(); } }
    },
    sync: function (O) {
      var s = M.s, i; if (!M.pret) return;
      if (!M.ouvre) O.blocs(OC.poi.desertPorte, s.sesame ? 0 : null);
      O.blocs(PLAN.grilleHall, s.hall ? 0 : null); L0.hallOuvert = !!s.hall; O.blocs(PLAN.grilleMur, s.mur ? 0 : null); O.blocs(OC.poi.desertCage, s.p2 ? 0 : null);
      for (i = 0; i < M.objFen.length; i++) M.objFen[i].pris = !!s.fen[i];
      for (i = 0; i < M.objOr.length; i++) M.objOr[i].pris = !!s.or[i];
      M.dormeur.visible = !!s.boss; M.rayons[0].visible = M.rayons[1].visible = !!s.boss;
      M.manche1.rotation.z = s.hall ? -.7 : .7; if (M.manche2) M.manche2.rotation.z = s.mur ? -.7 : .7;
      if (s.m2 !== 2 && BOSSE) BOSSE.suit = false;
      if (s.m2 < 2 && BOSSE && BOSSE.x0 !== O3.x + 10) { BOSSE.x0 = BOSSE.x = BOSSE.tx = O3.x + 10; BOSSE.z0 = BOSSE.z = BOSSE.tz = O3.z + 5; }
    }
  });
})();
