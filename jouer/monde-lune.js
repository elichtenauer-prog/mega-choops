/* MEGA CHOOPS - LA LUNE (31 décembre 2026) : la suite de Cap Choops, un monde à part (chargé par mondes.js).
   L'histoire : la Lune s'éteint parce que Grignotrou, un ver géant, la grignote. On répare la Base Clair de Lune, on aide les
   Zoublons, on traverse la face cachée, et on découvre que Grignotrou n'est pas méchant : il a un morceau de fusée coincé dans la dent !
   À 2 joueurs : M.s ne contient que des valeurs qui grandissent (étape, listes), sync() remet le décor d'accord avec lui.
   Rangement : 1. réglages et lieux  2. relief  3. constructions  4. modèles  5. les missions (tableau ETAPES)  6. le module. */
(function () {
  'use strict';
  var MM = window.MCMondes, OC = window.MCOcean; if (!MM || !OC) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round, PI = Math.PI, U = OC.outils;

  // ---------- 1. réglages et lieux ----------
  var REG = {
    RAYON: 640, SOL: 40, GRAVITE: .35,
    COURSE_TEMPS: 120, VAGUES: [5, 7, 9], METEORES: 14, METEORES_MAX: 4, FOREUSE_PV: 260, BOSS_PV: 850, JET: 2.2,
    PIECES: { petite: 100, moyenne: 180, grosse: 300, boss: 800, fin: 1000, poussiere: 25 }
  };
  // x, z, rayon plat, hauteur du sol
  var L = {
    base: { x: 0, z: 0, r: 54, h: 40 }, drapeau: { x: 84, z: -84, r: 5, h: 60 }, module: { x: -170, z: -70, r: 15, h: 40 }, village: { x: 190, z: -170, r: 40, h: 40 },
    soleil: { x: 176, z: 96, r: 18, h: 44 }, grotte: { x: 60, z: 252, r: 22, h: 62 }, saut: { x: -240, z: 190, r: 0, h: 40 }, fromage: { x: 330, z: 40, r: 10, h: 46 }, nid: { x: -60, z: -440, r: 44, h: 30 }
  };
  var DOMES = [{ x: 0, z: -24, r: 13, o: 's' }, { x: -34, z: 2, r: 11, o: 'e' }, { x: 34, z: 2, r: 11, o: 'w' }];           // commandement, serre, garage
  var PISTE = { x: 0, z: 32 }, TOUR = { x: 20, z: 30 }, FUITES = [[13.6, -24, 41.6], [-13.6, -24, 41.6], [-34, 13.6, 41.6], [34, -9.6, 41.6]];
  var PIECES = [[-74, 40, 'la roue', '🛞'], [64, 74, 'la batterie', '🔋'], [-60, -92, 'l\'antenne', '📡']];
  var TRESORS = [[-196, -112, 'une vieille botte d\'astronaute', '👢'], [-128, -104, 'une balle de golf', '⛳'], [-190, -22, 'une boîte à souvenirs', '🎁']];
  var MIROIRS = [{ x: 176, z: 96, y: 44, p: 3 }, { x: 118, z: 124, y: 0, p: 5 }, { x: 66, z: 70, y: 0, p: 2 }];
  var LAMPES = [[-22, -250], [-46, -296], [-28, -338], [-58, -374]];
  var FOREUSES = [[-330, -190], [-236, -300], [150, -330], [262, -300]];
  var BEBES = [[150, -206], [232, -140], [214, -212], [146, -134], [252, -186], [186, -116]];
  var MEULES = [[322, 32], [342, 52], [326, 58]], POUSSIERES = [[0, -120], [120, 10], [-110, 120], [230, -60], [-280, -40], [-240, 190], [60, 310], [320, 160], [-120, -210], [120, -260], [-380, 120], [330, -90]];
  var CRISTAUX = [[-10, -4, 4.6, 196], [9, -8, 3.8, 262], [12, 6, 3, 330], [-3, 11, 2.3, 392], [-13, 8, 1.6, 523]];     // du plus grand (grave) au plus petit (aigu)
  function anneau(i) { var a = -PI / 2 + i / 10 * 2 * PI, r = 122 + 24 * sin(a * 3); return { x: cos(a) * r, z: sin(a) * r, a: a }; }
  function plateforme(i) { var a = i * .62, r = 34 - i * 1.6; return i < 12 ? { x: rond(L.saut.x + cos(a) * r), z: rond(L.saut.z + sin(a) * r), y: rond(41 + i * 2.7), r: 2.6 } : { x: L.saut.x, z: L.saut.z, y: 74, r: 6 }; }

  // ---------- 2. le relief : collines douces, cratères, montagnes au bord ----------
  var CRAT = [[-240, 190, 46, 26], [-60, -440, 66, 0], [120, -40, 26, 9], [-110, 60, 30, 10], [-20, 150, 34, 12], [250, 180, 40, 15], [-330, -20, 38, 14], [-150, -190, 34, 11], [60, -190, 28, 10], [340, -190, 44, 16], [-390, 250, 50, 18], [80, 420, 60, 20], [-120, 370, 44, 15], [420, 260, 52, 18], [-470, -160, 56, 20], [200, -430, 50, 18], [-300, -420, 48, 16], [470, -60, 46, 15]];
  function bosse(d, r, p) { var k = d / r; return k < 1 ? -p * (1 - k * k) + (k > .75 ? (k - .75) * 4 * p * .32 : 0) : k < 1.7 ? p * .32 * (1.7 - k) / .7 * (1.7 - k) / .7 : 0; }
  function hauteur(x, z) {
    var h = REG.SOL + (U.fbm(x / 90, z / 90) - .5) * 15 + (U.fbm(x / 22 + 40, z / 22) - .5) * 3.4, i, c, d, cx = bas(x / 58), cz = bas(z / 58), a, b;
    for (i = 0; i < CRAT.length; i++) { c = CRAT[i]; if (!c[3]) continue; d = hyp(x - c[0], z - c[1]); if (d < c[2] * 1.7) h += bosse(d, c[2], c[3]); }
    for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { var gx = cx + a, gz = cz + b, r0 = U.h2(gx * 3 + 1, gz * 5 + 2); if (r0 < .35) continue; var r = 5 + r0 * 11; d = hyp(x - (gx + .2 + .6 * U.h2(gx, gz)) * 58, z - (gz + .2 + .6 * U.h2(gx + 90, gz)) * 58); if (d < r * 1.7) h += bosse(d, r, r * .34); }
    d = hyp(x, z); if (d > 520) h += Math.pow((d - 520) / 120, 1.4) * (26 + 22 * U.fbm(x / 40, z / 40));
    // les lieux : plats, avec une pente douce autour
    for (var n in L) { c = L[n]; if (!c.r) continue; d = hyp(x - c.x, z - c.z); var m = c.r + (n === 'drapeau' ? 26 : n === 'grotte' ? 20 : n === 'nid' ? 24 : 18); if (d < m) { var k = d <= c.r ? 1 : 1 - (d - c.r) / (m - c.r); k = k * k * (3 - 2 * k); h = h + (c.h - h) * k; } }
    return h;
  }

  // ---------- 3. les constructions ----------
  function blocs(v) { return { sol: v.LUNE || v.CONCRETE, roc: v.ROCLUNE || v.STONE, fro: v.FROMAGE || v.GOLD, pan: v.PANNEAU || v.MARBLE, met: v.METALF || v.IRON, dal: v.DALLEF || v.CONCRETE, ver: v.VERREF || v.WINDOW, neo: v.NEONC || v.LAMP, sol2: v.SOLAIRE || v.OBSIDIAN }; }
  function disque(C, x, y, z, r, id) { for (var a = -Math.ceil(r); a <= r + 1; a++) for (var b = -Math.ceil(r); b <= r + 1; b++) if (a * a + b * b <= r * r) C.set(x + a, y, z + b, id); }
  function dome(C, B, x, z, y, r, o) {
    var a, b, c, d; disque(C, x, y - 1, z, r + 1, B.met); disque(C, x, y - 1, z, r - 1, B.dal);
    for (a = -r - 1; a <= r + 1; a++) for (b = -r - 1; b <= r + 1; b++) for (c = 0; c <= r * .72 + 1; c++) {
      d = Math.sqrt(a * a + b * b + (c / .72) * (c / .72)); if (d > r + .5 || d <= r - .55) continue; var cote = a === 0 || b === 0 || abs(abs(a) - abs(b)) < 1; C.set(x + a, y + c, z + b, c < 2 || cote || c === 5 ? B.pan : B.ver);
    }
    var dx = o === 'e' ? 1 : o === 'w' ? -1 : 0, dz = o === 's' ? 1 : 0;      // la porte
    for (c = 0; c < 5; c++) for (a = -3; a <= 3; a++) for (b = r - 3; b <= r + 2; b++) { var X = x + dx * b + (dz ? a : 0), Z = z + dz * b + (dx ? a : 0), bord = abs(a) === 3 || c === 4; C.set(X, y + c, Z, b < r - 1 ? 0 : bord ? (c === 4 && !a ? B.neo : B.met) : 0); if (c === 0) C.set(X, y - 1, Z, B.met); }
  }
  function chantierBase(C, v) {
    var B = blocs(v), y = 40, i, a, b; DOMES.forEach(function (d) { dome(C, B, d.x, d.z, y, d.r, d.o); });
    function allee(x0, z0, x1, z1) { var n = max(abs(x1 - x0), abs(z1 - z0)); for (var i = 0; i <= n; i++) for (var j = -1; j <= 1; j++) for (var k = -1; k <= 1; k++) C.set(rond(x0 + (x1 - x0) * i / n) + j, y - 1, rond(z0 + (z1 - z0) * i / n) + k, B.met); }
    allee(0, -10, 0, 24); allee(-22, 2, 22, 2); disque(C, 0, y - 1, 2, 7, B.dal); disque(C, 0, y - 1, 2, 2.4, B.neo);
    disque(C, PISTE.x, y - 1, PISTE.z, 10, B.met); disque(C, PISTE.x, y - 1, PISTE.z, 8.4, B.pan); for (i = 0; i < 12; i++) { a = i / 12 * 2 * PI; C.set(rond(PISTE.x + cos(a) * 9), y - 1, rond(PISTE.z + sin(a) * 9), B.neo); }
    // la tour du phare lunaire
    for (i = 0; i < 24; i++) for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) if (abs(a) + abs(b) === 2 || i % 6 === 5 || i < 2) C.set(TOUR.x + a, y + i, TOUR.z + b, i % 6 === 5 ? B.pan : B.met);
    disque(C, TOUR.x, y + 24, TOUR.z, 2.6, B.pan);
    // les panneaux solaires, les lampadaires
    for (i = 0; i < 4; i++) { var px = -44 + (i % 2) * 9, pz = -34 - bas(i / 2) * 7; C.set(px, y, pz, B.met); for (a = -3; a <= 3; a++) for (b = -1; b <= 1; b++) C.set(px + a, y + 2 + b, pz + b, B.sol2); C.set(px, y + 1, pz, B.met); }
    [[-9, 12], [9, 12], [-9, -8], [9, -8], [-20, 8], [20, 8], [-8, 42], [8, 42]].forEach(function (q) { for (var i = 0; i < 4; i++) C.set(q[0], y + i, q[1], B.met); C.set(q[0], y + 4, q[1], v.LAMP); });
  }
  var ZONES = [
    { id: 'village', x: L.village.x, z: L.village.z, r: 40, f: function (C, v) {
      var B = blocs(v), y = 40; disque(C, L.village.x, y - 1, L.village.z, 9, B.dal); disque(C, L.village.x, y - 1, L.village.z, 3, B.neo);
      MAISONS.forEach(function (m) { for (var i = 0; i < m[2]; i++) disque(C, L.village.x + m[0], y + i, L.village.z + m[1], 1.6, B.pan); });
    } },
    { id: 'module', x: L.module.x, z: L.module.z, r: 14, f: function (C, v) { var B = blocs(v); disque(C, L.module.x, 39, L.module.z, 6, B.roc); } },
    { id: 'soleil', x: L.soleil.x, z: L.soleil.z, r: 18, f: function (C, v) { var B = blocs(v), i, a, b; disque(C, L.soleil.x, 43, L.soleil.z, 12, B.met); disque(C, L.soleil.x, 43, L.soleil.z, 10, B.pan); for (i = 0; i < 6; i++) { var q = i / 6 * 2 * PI + .5, x = rond(L.soleil.x + cos(q) * 14), z = rond(L.soleil.z + sin(q) * 14); C.set(x, C.fond(x, z), z, B.met); for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) C.set(x + a, C.fond(x, z) + 2 + b, z + b, B.sol2); } } },
    // la grotte de cristal : une colline creuse, l'entrée au nord (vers la base)
    { id: 'grotte', x: L.grotte.x, z: L.grotte.z, r: 46, f: function (C, v) {
      var B = blocs(v), X = L.grotte.x, Z = L.grotte.z, a, b, c, r = C.hasard(77), i;
      for (a = -19; a <= 19; a++) for (b = -19; b <= 19; b++) for (c = 0; c < 17; c++) { var d = hyp(a, b, c * 1.15) + (C.bruit(a / 4 + 9, b / 4 + c / 5) - .5) * 4; if (d < 17.5) C.set(X + a, 40 + c, Z + b, 0); else if (d < 19.5) C.set(X + a, 40 + c, Z + b, B.roc); }
      for (a = -19; a <= 19; a++) for (b = -19; b <= 19; b++) if (hyp(a, b) < 18.5) C.set(X + a, 39, Z + b, B.roc);
      for (b = -46; b < -12; b++) for (a = -3; a <= 3; a++) for (c = 0; c < 6; c++) if (hyp(a, max(0, c - 2.5)) < 3.4) { if (C.get(X + a, 40 + c, Z + b)) C.set(X + a, 40 + c, Z + b, 0); if (!c) C.set(X + a, 39, Z + b, abs(a) === 3 && b % 6 === 0 ? B.neo : B.roc); }
      for (i = 0; i < 46; i++) { var q = r() * 2 * PI, d2 = 14 + r() * 4, x = rond(X + cos(q) * d2), z = rond(Z + sin(q) * d2), n = 1 + bas(r() * 4), haut = r() > .5; if (sin(q) < -.8) continue; for (c = 0; c < n; c++) { var y = haut ? 40 + bas(Math.sqrt(max(0, 17.5 * 17.5 - d2 * d2)) / 1.15) - c : 40 + c; C.set(x, y, z, r() > .4 ? v.CRYSTAL : v.DIAMOND); } }
    } },
    // le Grand Saut : des rochers qui flottent en escalier au-dessus du cratère
    { id: 'saut', x: L.saut.x, z: L.saut.z, r: 44, f: function (C, v) { var B = blocs(v), i, c; for (i = 0; i <= 12; i++) { var p = plateforme(i); for (c = 0; c < (i === 12 ? 5 : 3); c++) disque(C, p.x, p.y - 1 - c, p.z, p.r - c * (i === 12 ? 1.2 : .8), c ? B.roc : i % 3 ? B.sol : B.dal); if (i < 12) C.set(p.x, p.y - 1, p.z, B.neo); } disque(C, L.saut.x, 73, L.saut.z, 3, B.pan); } },
    { id: 'fromage', x: L.fromage.x, z: L.fromage.z, r: 36, f: function (C, v) { var B = blocs(v), a, b, c; for (a = -32; a <= 32; a++) for (b = -32; b <= 32; b++) { var d = hyp(a, b) + (C.bruit(a / 6, b / 6) - .5) * 9; if (d > 26) continue; var h = C.fond(L.fromage.x + a, L.fromage.z + b); for (c = 1; c < 5; c++) C.set(L.fromage.x + a, h - c, L.fromage.z + b, B.fro); if (U.h2(a + 300, b) > .985 && d < 22 && d > 9) for (c = 0; c < 3; c++) C.set(L.fromage.x + a, h + c, L.fromage.z + b, B.fro); } } },
    // le nid de Grignotrou : l'arène, avec des trous de ver tout autour
    { id: 'nid', x: L.nid.x, z: L.nid.z, r: 66, f: function (C, v) {
      var B = blocs(v), i, a, b, c, x, z; for (a = -44; a <= 44; a++) for (b = -44; b <= 44; b++) { var d = hyp(a, b); if (d < 43) C.set(L.nid.x + a, 29, L.nid.z + b, (d > 26 && d < 28) || d < 5 ? B.roc : B.sol); }
      for (i = 0; i < 9; i++) { var q = i / 9 * 2 * PI + .15; if (sin(q) > .8) continue; x = rond(L.nid.x + cos(q) * 47); z = rond(L.nid.z + sin(q) * 47); for (a = -5; a <= 5; a++) for (b = -5; b <= 5; b++) for (c = -1; c < 9; c++) { var e = hyp(a, b, c - 3); if (e < 3.6) C.set(x + a, 30 + c, z + b, 0); else if (e < 5) C.set(x + a, 30 + c, z + b, B.roc); } }
      for (i = 0; i < 6; i++) { q = i / 6 * 2 * PI + .5; x = rond(L.nid.x + cos(q) * 22); z = rond(L.nid.z + sin(q) * 22); disque(C, x, 30, z, 2.4, B.roc); disque(C, x, 31, z, 1.7, B.roc); C.set(x, 32, z, B.roc); }
    } }
  ];
  var MAISONS = [[-20, -8, 4, 5, 0xff7ad8], [-14, 16, 3, 4.2, 0x7fe0ff], [6, 22, 4, 5, 0x9dff8a], [22, 8, 3, 4.4, 0xffb04a], [20, -14, 5, 6, 0xb06ad8], [0, -23, 3, 4.4, 0xffd34d]];

  // ---------- 4. les modèles ----------
  function E() { return window.MCEspace; }
  function modeleFleche(K) {   // l'alunisseur « la Flèche » : la capsule de la fusée sur quatre pattes
    var o = E().outils, g = new K.Group(), i; o.cyl(K, g, 2.6, 2.6, 1.8, 0, 2.6, 0, 0xffc93a, 8); o.cyl(K, g, .7, 1.3, 1, 0, 1.3, 0, 0x555f70, 16); o.cyl(K, g, 1.1, 2.3, 3.4, 0, 5.2, 0, 0xe4e8ee, 28); o.cyl(K, g, .4, 1.1, .7, 0, 7.2, 0, 0xff6a2a, 20); o.cyl(K, g, .05, .05, 2, 0, 8.4, 0, 0xc83a2a, 6);
    for (i = 0; i < 4; i++) { var a = PI / 4 + i * PI / 2, p = o.cyl(K, g, .14, .14, 3.4, cos(a) * 3, 1.5, sin(a) * 3, 0x8a94a6, 8); p.rotation.set(sin(a) * .5, 0, -cos(a) * -.5); o.cyl(K, g, .7, .7, .2, cos(a) * 3.8, .1, sin(a) * 3.8, 0xffc93a, 14); }
    [0, PI / 2, PI, -PI / 2].forEach(function (a) { var h = new K.Mesh(new K.Sphere(.5, 12, 10), o.mat(K, 0x7fe0ff, .7)); h.scale.set(1, 1, .4); h.rotation.y = a; h.position.set(sin(a) * 1.75, 5.2, cos(a) * 1.75); g.add(h); });
    K.Ln(g, [[.9, .1, .5, 0, .6, 3, 0x8a94a6], [.9, .1, .5, 0, 1.1, 2.8, 0x8a94a6], [.9, .1, .5, 0, 1.6, 2.6, 0x8a94a6]]); return g;
  }
  function modeleBase(K) {     // le vieux module, or et argent, avec son drapeau tout penché
    var o = E().outils, g = new K.Group(), i; o.cyl(K, g, 2.6, 2.9, 1.6, 0, 2, 0, 0xd8a030, 8); K.Ln(g, [[3, 2.2, 2.6, 0, 4, 0, 0xb8c0cc], [1.4, 1.2, .3, 0, 4, 1.4, 0x39414f], [1, .8, .1, -1, 4.6, 1.35, 0x222630], [1, .8, .1, 1, 4.6, 1.35, 0x222630], [.1, 2, .1, 1, 6, 0, 0xd5dcea], [.8, .1, .8, 1, 7, 0, 0xd5dcea], [.7, .08, .4, 0, 1.4, 2.8, 0x8a94a6], [.7, .08, .4, 0, .8, 3.1, 0x8a94a6]]);
    for (i = 0; i < 4; i++) { var a = PI / 4 + i * PI / 2; o.cyl(K, g, .1, .1, 2.6, cos(a) * 2.9, 1.2, sin(a) * 2.9, 0xd8a030, 6); o.cyl(K, g, .6, .6, .16, cos(a) * 3, .08, sin(a) * 3, 0xd8a030, 12); } return g;
  }
  function drapeau(K) {
    var o = E().outils, g = new K.Group(), t = o.toile(K, 256, 160, function (c, w, h) { c.fillStyle = '#1c6fb0'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffd34d'; c.beginPath(); for (var i = 0; i < 10; i++) { var a = -PI / 2 + i * PI / 5, r = i % 2 ? 26 : 60; c.lineTo(w / 2 + cos(a) * r, h / 2 + sin(a) * r); } c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 10; c.strokeRect(5, 5, w - 10, h - 10); });
    o.cyl(K, g, .07, .07, 4.2, 0, 2.1, 0, 0xe4e8ee, 8); var d = new K.Mesh(new K.Plan(2.4, 1.5), new K.Lambert({ map: t, side: 2, emissive: 0x222222 })); d.position.set(1.25, 3.3, 0); g.add(d); return g;
  }
  function modeleGrignoteur(K, e) {   // un bébé ver : trois boules, deux grands yeux, quatre dents
    var o = E().outils, g = new K.Group(), C = 0xc86aa8, seg = []; [[.5, 0], [.42, .62], [.32, 1.14]].forEach(function (q, i) { var m = new K.Mesh(new K.Sphere(q[0], 16, 12), o.mat(K, i % 2 ? 0xe08ac0 : C)); m.position.set(0, q[0], q[1]); m.castShadow = true; g.add(m); seg.push(m); });
    K.Ln(g, [[.26, .3, .06, -.2, .72, -.42, 0xffffff], [.26, .3, .06, .2, .72, -.42, 0xffffff], [.12, .16, .06, -.17, .7, -.46, 0x14101c], [.12, .16, .06, .17, .7, -.46, 0x14101c], [.5, .16, .1, 0, .32, -.44, 0x4a1a3a], [.09, .14, .1, -.16, .36, -.47, 0xffffff], [.09, .14, .1, .16, .36, -.47, 0xffffff], [.09, .12, .1, -.06, .27, -.47, 0xffffff], [.09, .12, .1, .08, .27, -.47, 0xffffff]]); g.scale.setScalar(e || 1); g.userData = { seg: seg }; return g;
  }
  function modeleTete(K) {     // la tête de Grignotrou
    var o = E().outils, g = new K.Group(), i, m = new K.Mesh(new K.Sphere(2.7, 28, 20), o.mat(K, 0xb0508e)); m.scale.set(1, .95, 1.1); g.add(m); var go = new K.Mesh(new K.Sphere(2, 22, 14), o.mat(K, 0x3a1030)); go.scale.set(1, .8, .6); go.position.set(0, -.35, -2); g.add(go);
    var la = new K.Mesh(new K.Sphere(.9, 14, 10), o.mat(K, 0xff7a9a)); la.scale.set(1, .4, 1); la.position.set(0, -1.1, -2.5); g.add(la);
    for (i = 0; i < 12; i++) { var a = i / 12 * 2 * PI, d = new K.Mesh(new K.Cone(.3, .9, 6), o.mat(K, 0xfff4d8)); d.position.set(cos(a) * 1.75, -.35 + sin(a) * 1.4, -2.75); d.rotation.z = a + PI / 2; g.add(d); }
    var y = []; [-1, 1].forEach(function (s) { var b = new K.Mesh(new K.Sphere(.72, 16, 12), o.mat(K, 0xffffff, .25)), p = new K.Mesh(new K.Sphere(.34, 12, 10), o.mat(K, 0x14101c)), c = new K.Mesh(new K.Box(1.4, .3, .5), o.mat(K, 0x7a2e64)); b.position.set(s * 1.15, 1.55, -1.7); p.position.set(s * 1.1, 1.55, -2.28); c.position.set(s * 1.15, 2.25, -1.95); c.rotation.z = -s * .35; g.add(b); g.add(p); g.add(c); y.push(c); });
    var f = new K.Group(); o.cyl(K, f, .3, .3, 1.5, 0, 0, 0, 0xf3f5f8, 12); o.cyl(K, f, .02, .3, .6, 0, 1, 0, 0xff6a2a, 12); K.Ln(f, [[.9, .4, .06, 0, -.5, 0, 0xff6a2a]]); f.position.set(1.2, -1.2, -3); f.rotation.z = -.7; g.add(f);
    g.userData = { sourcils: y, eclat: f }; return g;
  }
  function modeleSeg(K, r, i) { var o = E().outils, g = new K.Group(), m = new K.Mesh(new K.Sphere(r, 22, 16), o.mat(K, i % 2 ? 0xd07ab0 : 0xb0508e)); m.castShadow = true; g.add(m); var t = new K.Mesh(new K.Tore(r * .96, r * .12, 8, 26), o.mat(K, 0x7a2e64)); g.add(t); return g; }
  function modeleForeuse(K) {
    var o = E().outils, g = new K.Group(), r = new K.Group(), i; K.Ln(g, [[.5, 6, .5, -2, 3, -2, 0x5a2a6c], [.5, 6, .5, 2, 3, -2, 0x5a2a6c], [.5, 6, .5, -2, 3, 2, 0x5a2a6c], [.5, 6, .5, 2, 3, 2, 0x5a2a6c], [5, .6, 5, 0, 6.2, 0, 0x7a2e8c], [3, 2, 3, 0, 7.5, 0, 0x7a2e8c]]);
    var oe = new K.Mesh(new K.Sphere(.8, 14, 10), o.mat(K, 0xff3a5a, 1.5)); oe.position.set(0, 7.6, -1.6); g.add(oe); for (i = 0; i < 6; i++) { var c = o.cyl(K, r, 1.2 - i * .17, 1.05 - i * .17, .9, 0, 5.4 - i * .9, 0, i % 2 ? 0xb8c0cc : 0x6a7484, 7); c.rotation.y = i * .5; } g.add(r); g.userData = { foret: r, oeil: oe }; return g;
  }
  function modeleMeule(K) { var o = E().outils, g = new K.Group(); o.cyl(K, g, .9, .9, .55, 0, .3, 0, 0xffc93a, 24); o.cyl(K, g, .92, .92, .12, 0, .06, 0, 0xd88a1a, 24); [[.4, .3], [-.35, .2], [0, -.45], [-.5, -.3]].forEach(function (q) { o.cyl(K, g, .15, .15, .03, q[0], .59, q[1], 0xb8761a, 10); }); return g; }
  function modeleMeteore(K) { var o = E().outils, g = new K.Group(), m = new K.Mesh(new K.Sphere(1.5, 8, 6), o.mat(K, 0x5a4a44)); g.add(m); var f = new K.Mesh(new K.Cone(1.5, 7, 12, 1, true), new K.Basic({ color: 0xff8a2a, transparent: true, opacity: .55, blending: 2, depthWrite: false, side: 2 })); f.position.y = 3.6; g.add(f); g.userData = { roc: m }; return g; }

  // ---------- 5. les missions ----------
  var M;
  function sol(x, z) { return M.O.sol(x, z, 250, 0) || 41; }
  function parle(n, l, fin) { n.q = l.slice(1); n.fin = fin || null; n.dire(l[0]); if (!n.q.length && n.fin) { var f = n.fin; n.fin = null; f(); } }
  function encore(n) { if (!n.q || !n.q.length) return false; n.dire(n.q.shift()); if (!n.q.length && n.fin) { var f = n.fin; n.fin = null; f(); } return true; }
  function P(x, z, y) { return { x: x, y: y == null ? sol(x, z) + 1 : y, z: z }; }
  function proche(L, faits) { var p = M.O.game.player.pos, b = null, dm = 1e9; L.forEach(function (q, i) { if (faits && faits.indexOf(i) >= 0) return; var d = hyp(q[0] - p.x, q[1] - p.z); if (d < dm) { dm = d; b = q; } }); return b && P(b[0], b[1]); }
  var N = { nova: 'nova', bip: 'bip', carotte: 'carotte', mamie: 'mamie' };
  var ETAPES = [
    { id: 'drapeau', ico: '🚩', t: 'Un petit pas pour toi', a: 'Saute jusqu\'en haut de la colline et plante le drapeau', c: function () { return P(L.drapeau.x, L.drapeau.z, 61); } },
    { id: 'fuites', ico: '💨', t: 'La base perd son air !', a: 'Bouche les 4 trous : cherche les jets blancs sur les dômes', c: function () { return proche(FUITES, M.s.fuites); }, n: function () { return M.s.fuites.length + '/4'; } },
    { id: 'rover', ico: '🛞', t: 'Le rover en morceaux', a: 'Trouve la roue, la batterie et l\'antenne, puis rapporte-les à Bip', c: function () { return M.s.pieces.length < 3 ? proche(PIECES, M.s.pieces) : P(26, 10); }, n: function () { return M.s.pieces.length + '/3'; } },
    { id: 'course', ico: '🏁', t: 'Le Grand Prix de la Lune', a: 'Monte dans le rover et passe dans les 10 anneaux', c: function () { if (!M.course) return M.rover ? P(M.rover.pos.x, M.rover.pos.z) : P(20, 14); var q = anneau(M.course.i); return P(q.x, q.z); }, n: function () { return M.course ? M.course.i + '/10' : ''; } },
    { id: 'jardin', ico: '🌱', t: 'Le potager des étoiles', a: 'Aide Carotte dans la serre : compte les graines', c: function () { return P(DOMES[1].x, DOMES[1].z, 41); }, n: function () { return M.s.jardin + '/3'; } },
    { id: 'tresors', ico: '📟', t: 'Froid, tiède, brûlant !', a: 'Près du vieux module, cherche 3 trésors enterrés avec le détecteur', c: function () { return M.O.dist(L.module.x, L.module.z) > 60 ? P(L.module.x, L.module.z) : null; }, n: function () { return M.s.tresors.length + '/3'; } },
    { id: 'village', ico: '👽', t: 'SOS du village zoublon', a: 'Chasse les Grignoteurs du village', c: function () { return P(L.village.x, L.village.z); } },
    { id: 'bebes', ico: '🍼', t: 'Les Zoublinous perdus', a: 'Retrouve les 6 bébés cachés autour du village et ramène-les à Mamie Zoub', c: function () { return M.s.bebes.length < 6 && M.O.t % 12 < 6 ? proche(BEBES, M.s.bebes) : M.s.bebes.length < 6 ? null : P(L.village.x, L.village.z); }, n: function () { return M.s.bebes.length + '/6'; } },
    { id: 'cristaux', ico: '🔮', t: 'Le chant des cristaux', a: 'Dans la grotte, touche les cristaux du plus grand au plus petit', c: function () { return P(L.grotte.x, M.O.dist(L.grotte.x, L.grotte.z) > 30 ? L.grotte.z - 44 : L.grotte.z, 42); }, n: function () { return M.chant + '/5'; } },
    { id: 'miroirs', ico: '🪞', t: 'Le rayon de soleil', a: 'Tourne les 3 miroirs pour envoyer la lumière jusqu\'à la tour de la base', c: function () { var i = M.lumiere; return P(MIROIRS[min(2, i)].x, MIROIRS[min(2, i)].z); }, n: function () { return M.lumiere + '/3'; } },
    { id: 'saut', ico: '🪨', t: 'Le Grand Saut', a: 'Saute de rocher en rocher jusqu\'au sommet : un cadeau t\'attend', c: function () { var p = plateforme(M.O.dist(L.saut.x, L.saut.z) > 55 ? 0 : 12); return { x: p.x, y: p.y + 1, z: p.z }; } },
    { id: 'meteores', ico: '☄️', t: 'Pluie de météorites', a: 'Tire sur les météorites avant qu\'elles touchent la base', c: function () { return P(0, 2, 41); }, n: function () { return M.pluie ? M.pluie.ok + '/' + (REG.METEORES - REG.METEORES_MAX) : ''; } },
    { id: 'lampes', ico: '🔦', t: 'La face cachée', a: 'Allume les 4 grandes lampes pour ouvrir le chemin dans le noir', c: function () { return proche(LAMPES, M.s.lampes); }, n: function () { return M.s.lampes.length + '/4'; } },
    { id: 'foreuses', ico: '🤖', t: 'Stop aux foreuses', a: 'Casse les 4 foreuses géantes qui percent la Lune', c: function () { return proche(FOREUSES, M.s.foreuses); }, n: function () { return M.s.foreuses.length + '/4'; } },
    { id: 'fromage', ico: '🧀', t: 'L\'appât qui sent bon', a: 'Prends 3 meules sur la Colline au Fromage et porte-les au nid de Grignotrou', c: function () { return M.s.meules.length < 3 ? proche(MEULES, M.s.meules) : P(L.nid.x, L.nid.z + 20, 31); }, n: function () { return M.s.meules.length + '/3'; } },
    { id: 'boss', ico: '🪱', t: 'GRIGNOTROU !', a: 'Il sort du sol là où la poussière bouge : écarte-toi, puis tire sur sa tête', c: function () { return P(L.nid.x, L.nid.z, 31); } },
    { id: 'dent', ico: '🦷', t: 'Aïe, ma dent !', a: 'Grignotrou pleure... Approche-toi doucement et aide-le', c: function () { return P(L.nid.x, L.nid.z, 31); } },
    { id: 'rallumer', ico: '🌕', t: 'Rallume la Lune', a: 'Retourne à la base et appuie sur le gros bouton du grand dôme', c: function () { return P(DOMES[0].x, DOMES[0].z, 41); } }
  ];
  function nEt(id) { for (var i = 0; i < ETAPES.length; i++) if (ETAPES[i].id === id) return i; return -1; }
  function est(id) { return ETAPES[M.s.etape] && ETAPES[M.s.etape].id === id; }
  function apres(id) { return M.s.etape > nEt(id); }
  function fini(id, titre, sous, pieces) { if (!est(id)) return false; M.s.etape++; var n = ETAPES[M.s.etape]; M.O.bravo({ title: titre, text: sous, sub: n ? 'Ensuite : ' + n.ico + ' ' + n.t : 'La Lune te dit merci !', color: '#ffd34d' }, pieces || REG.PIECES.moyenne, 'La Lune'); M.O.bandeau(''); M.O.sync(); M.O.sauver(); return true; }
  function son() { E().outils.son.apply(null, arguments); }
  function puff(x, y, z, o) { var f = M.O.game.effects; if (f.puff) f.puff(M.v.set(x, y, z), o); }
  function noir(x, z) { return U.lisse((-215 - z) / 40) * U.lisse((420 - hyp(x + 60, (z + 400) * 1.1)) / 80); }   // la face cachée : 0 au soleil, 1 dans le noir

  MM.monde({
    id: 'lune', nom: 'La Lune', texte: 'Accroche-toi : ici, tu sautes trois fois plus haut !', couleur: '#cfd6ff', rayon: REG.RAYON, arrivee: { x: .5, z: 19.5, yaw: 0 }, gravite: REG.GRAVITE, nuages: false, texteLimite: '🏔️ Les montagnes de la Lune sont trop hautes par ici. Fais demi-tour !',
    terrain: function (x, z, T, v) { var h = hauteur(x, z), B = blocs(v); T.h = h; T.bloc = U.bruit(x / 17 + 5, z / 17) > .72 ? B.roc : B.sol; T.dessous = B.sol; T.roche = B.roc; },
    chantier: chantierBase, zones: ZONES, soleil: { x: .62, y: .5, z: .6 },
    protege: function (x, y, z) { if (hyp(x, z) < 60) return true; for (var n in L) if (hyp(x - L[n].x, z - L[n].z) < (n === 'nid' ? 68 : L[n].r ? L[n].r + 22 : 46)) return true; return false; },
    palette: function (O) {
      var c = O.game.camera.position, f = noir(c.x, c.z), al = M && M.s && M.s.etape >= ETAPES.length ? 1 : 0, l = M && M.s ? M.s.lampes.length / 4 : 0; f *= al ? .25 : 1 - .3 * l;
      return { top: al ? 0x0a1030 : 0x03040c, bottom: al ? 0x2a3a78 : 0x10142a, fog: f > .5 ? 0x04050c : al ? 0x232c56 : 0x14182a, sun: al ? 0xfff0c0 : 0xf4f2ff, hs: al ? 0xffe8b0 : 0xa8b4d8, hg: 0x565660, near: 150 - 80 * f, far: 460 - 270 * f, sunI: (al ? 3 : 2.3) * (1 - .8 * f), elev: 34, hi: (al ? 1.25 : .8) * (1 + .15 * f), exp: 1.05, bloom: .55, stars: 1 };
    },
    musique: function () { return M && M.s ? (M.pluie || M.vague ? 'boss' : noir(M.O.game.player.pos.x, M.O.game.player.pos.z) > .4 ? 'crypte' : 'nuages') : 'nuages'; },
    mission: function () { var s = M.s, e = ETAPES[s.etape]; if (!e) return { id: 'libre', icone: '🌕', titre: 'La Lune brille !', aide: 'Poussières d\'étoile : ' + s.poussieres.length + ' / 12. La Flèche te ramène à la maison quand tu veux', cible: null, n: ETAPES.length, total: ETAPES.length }; return { id: e.id, icone: e.ico, titre: e.t, aide: e.a, cible: e.c(), n: s.etape + 1, total: ETAPES.length, progres: e.n ? e.n() : '' }; }
  });

  // ---------- 6. le module ----------
  M = MM.module('lune', {
    id: 'lune',
    etat: function () { return { etape: 0, fuites: [], pieces: [], jardin: 0, tresors: [], bebes: [], miroirs: 0, jet: 0, lampes: [], foreuses: [], meules: [], poussieres: [], vu: {} }; },

    init: function (O) {
      var K = O.K, m = this, o = E().outils, i; M = this; this.O = O; this.v = new K.V3(); this.t = 0; this.chant = 0; this.lumiere = 0; this.course = null; this.pluie = null; this.vague = 0; this.en = []; this.jetF = REG.JET; this.dr = []; this.boss = null; this.rover = null; this.cine = 0;
      var G = this.G = new K.Group(); O.racine.add(G); function met(mo, x, z, y) { mo.position.set(x, y == null ? sol(x, z) : y, z); G.add(mo); return mo; }
      // la Terre dans le ciel
      var te = this.terre = new K.Mesh(new K.Sphere(46, 40, 28), new K.Basic({ fog: false, map: o.toile(K, 1024, 512, function (c, w, h) { var g = c.createLinearGradient(0, 0, 0, h), r = U.hasard(12), i, j; g.addColorStop(0, '#dff2ff'); g.addColorStop(.12, '#2f7fd8'); g.addColorStop(.5, '#1a5cc0'); g.addColorStop(.88, '#2f7fd8'); g.addColorStop(1, '#eef8ff'); c.fillStyle = g; c.fillRect(0, 0, w, h); for (i = 0; i < 9; i++) { var x = r() * w, y = 90 + r() * 330; for (j = 0; j < 46; j++) { c.fillStyle = ['#4aa84a', '#6cbf4a', '#d8b86a', '#3a8a44'][bas(r() * 4)]; c.beginPath(); c.arc((x + (r() - .5) * 170 + w) % w, y + (r() - .5) * 110, 6 + r() * 20, 0, 7); c.fill(); } } c.fillStyle = 'rgba(255,255,255,.6)'; for (i = 0; i < 60; i++) { x = r() * w; y = r() * h; for (j = 0; j < 7; j++) { c.beginPath(); c.ellipse((x + j * 13) % w, y + sin(j) * 6, 15, 5, 0, 0, 7); c.fill(); } } }) })); te.frustumCulled = false; te.renderOrder = -1; te.material.depthWrite = false; G.add(te);
      var ha = new K.Mesh(new K.Sphere(50, 32, 20), new K.Basic({ color: 0x6ab8ff, transparent: true, opacity: .16, side: 1, fog: false, depthWrite: false })); ha.frustumCulled = false; te.add(ha);
      // le casque du héros
      var ca = this.casque = new K.Group(), vi = new K.Mesh(new K.Sphere(.42, 20, 14), new K.Phong({ color: 0xbfe8ff, transparent: true, opacity: .26, shininess: 120, depthWrite: false })); ca.add(vi); var co = new K.Mesh(new K.Tore(.3, .06, 8, 22), o.mat(K, 0xf3f5f8)); co.rotation.x = PI / 2; co.position.y = -.33; ca.add(co); G.add(ca);
      // la base
      this.fleche = met(modeleFleche(K), PISTE.x + .5, PISTE.z + .5, 40); var ph = this.phare = new K.Mesh(new K.Sphere(1.5, 18, 12), new K.Basic({ color: 0x55607a })); met(ph, TOUR.x + .5, TOUR.z + .5, 66.4);
      [[0, -24, '🖥️ Commandement'], [-34, 2, '🌱 La serre'], [34, 2, '🔧 Le garage']].forEach(function (q, i) { var l = K.label(q[2], '#ffffff', 1.5); l.position.set(q[0], 40 + DOMES[i].r * .72 + 3, q[1]); G.add(l); });
      this.jets = FUITES.map(function (q) { var g = new K.Group(), f = K.beam(0xffffff, 9, .3); g.add(f); g.position.set(q[0], q[2], q[1]); G.add(g); return g; });
      var bt = this.bouton = new K.Group(); o.cyl(K, bt, 1.1, 1.4, 1, 0, .5, 0, 0x5b6580, 20); this.gros = o.cyl(K, bt, .8, .8, .36, 0, 1.14, 0, 0xffd34d, 24, .5); met(bt, DOMES[0].x + .5, DOMES[0].z - 3, 40);
      K.Ln(G, [[2.4, 1, 1, -5, 40.5, -29, 0x8a94a6], [2.4, 1, 1, 6, 40.5, -29, 0x8a94a6], [2, 1.2, .1, -5, 41.6, -29.3, 0x3fb8ff], [2, 1.2, .1, 6, 41.6, -29.3, 0x5fd06a], [.8, .5, .8, -5, 40.25, -27, 0xff6a2a], [.8, .5, .8, 6, 40.25, -27, 0xff6a2a], [3, .8, 1.2, 40, 40.4, 6, 0x8a94a6], [.8, .8, .8, 40, 41.2, 6, 0xffc93a], [1.6, 1.6, 1.6, 38, 40.8, -4, 0xd8a030]], 0, 0, 0, new K.Lambert({ vertexColors: true }));
      // la serre : 3 carrés de terre, les plantes poussent
      this.carres = [0, 1, 2].map(function (i) { var g = new K.Group(); K.Ln(g, [[4.6, .3, 3.2, 0, .15, 0, 0x5a3a24], [4.8, .4, .2, 0, .2, 1.7, 0xb8c0cc], [4.8, .4, .2, 0, .2, -1.7, 0xb8c0cc]]); g.position.set(DOMES[1].x - 4.4 + (i === 2 ? 0 : i * 0), 40, DOMES[1].z - 5.4 + i * 5.4); G.add(g); return { g: g, pl: null }; });
      this.pads = [0, 1, 2].map(function (i) { var g = new K.Group(); o.cyl(K, g, .9, 1, .16, 0, .08, 0, [0xff7ad8, 0x3fb8ff, 0xffb04a][i], 22, .5); g.position.set(DOMES[1].x + 3.6, 40, DOMES[1].z - 4 + i * 4); G.add(g); return { g: g, lab: null, v: 0 }; });
      // le drapeau, le vieux module, les traces
      this.drap = met(drapeau(K), L.drapeau.x + .5, L.drapeau.z + .5, 60); met(modeleBase(K), L.module.x, L.module.z, 40); var vd = met(drapeau(K), L.module.x + 6, L.module.z + 3, 39.8); vd.rotation.z = .35; vd.scale.setScalar(.7);
      this.pieces = PIECES.map(function (q, i) { var g = new K.Group(); if (i === 0) { var t = new K.Mesh(new K.Tore(.6, .26, 10, 20), o.mat(K, 0x39414f)); g.add(t); } else K.Ln(g, i === 1 ? [[.9, .7, .6, 0, 0, 0, 0x5fd06a], [.2, .2, .2, -.25, .45, 0, 0xff5a5a], [.2, .2, .2, .25, .45, 0, 0x222630]] : [[.1, 1.4, .1, 0, 0, 0, 0xd5dcea], [1, .1, 1, 0, .7, 0, 0xd5dcea], [.3, .3, .3, 0, .9, 0, 0xff6a2a]]);
        return O.objet({ modele: g, x: q[0], y: sol(q[0], q[1]), z: q[1], rayon: 2.2, couleur: 0xffd34d, hauteurFaisceau: 50, visible: function () { return est('rover') && m.s.pieces.indexOf(i) < 0; }, pris: function () { if (m.s.pieces.indexOf(i) < 0) m.s.pieces.push(i); O.toast(q[3] + ' Tu as trouvé ' + q[2] + ' ! ' + m.s.pieces.length + ' / 3', '#ffd34d', true); O.sauver(); } }); });
      // les anneaux de la course
      this.anneaux = []; for (i = 0; i < 10; i++) { var q = anneau(i), t = new K.Mesh(new K.Tore(4.6, .3, 8, 32), new K.Basic({ color: 0xffd34d })); t.position.set(q.x, sol(q.x, q.z) + 3, q.z); t.rotation.y = -q.a; t.visible = false; G.add(t); this.anneaux.push(t); }
      // le village : des maisons champignons
      MAISONS.forEach(function (q) { var g = new K.Group(), c = new K.Mesh(new K.Sphere(q[3], 24, 12, 0, 2 * PI, 0, PI / 2), o.mat(K, q[4], .12)); o.cyl(K, g, 2.1, 2.5, q[2] + .4, 0, (q[2] + .4) / 2, 0, 0xf4ead8, 20); c.position.y = q[2] - .2; c.scale.y = .75; c.castShadow = true; g.add(c); var d = new K.Mesh(new K.Sphere(q[3] * .98, 24, 4, 0, 2 * PI, 0, PI / 2), o.mat(K, 0xe8dcc8)); d.scale.y = -.12; d.position.y = q[2] - .2; g.add(d);
        for (var i = 0; i < 7; i++) { var a = i * 2.4, b = .35 + (i % 3) * .3, p = new K.Mesh(new K.Sphere(.45 + (i % 3) * .16, 10, 8), o.mat(K, 0xffffff, .3)); p.position.set(sin(b) * cos(a) * q[3], q[2] - .2 + cos(b) * q[3] * .75, sin(b) * sin(a) * q[3]); p.scale.setScalar(.8); g.add(p); }
        var an = Math.atan2(-q[0], -q[1]); K.Ln(g, [[1.2, 2, .2, 0, 1, 2.45, 0x6a4bd0], [.2, .2, .24, .35, 1, 2.55, 0xffd34d]]).rotation.y = an; met(g, L.village.x + q[0] + .5, L.village.z + q[1] + .5, 40); });
      // les personnages
      function mk(ids) { return function () { return ids.some(est) ? '!' : null; }; }
      this.nova = O.pnj({ id: 'nova', nom: 'Capitaine Nova', ico: '👩‍🚀', col: '#1c6fb0', pitch: 1.15, x: 6, y: 40, z: 8, yaw: .4, look: { peau: 0x9a6a48, haut: 0xf4f4f8, bas: 0xf4f4f8, cheveux: 0x2a1a18, chignon: 1, ceinture: 0xff6a2a, foulard: 0x3fb8ff }, marque: mk(['fuites', 'meteores', 'lampes', 'rallumer']), parler: function (n) { m.dNova(n, O); } });
      this.bip = O.pnj({ id: 'bip', nom: 'Bip', ico: '🤖', col: '#d2691e', pitch: 1.7, x: 27, y: 40, z: 8, yaw: PI / 2, look: { peau: 0xb8c0cc, haut: 0x3fb8ff, bas: 0x5b6580, chauve: 1, chapeau: 'casque', couleurChapeau: 0xff6a2a, nez: 0xff3a3a, iris: 0x5fd06a }, marque: function () { return est('rover') && m.s.pieces.length === 3 || est('course') ? '!' : null; }, parler: function (n) { m.dBip(n, O); } });
      this.carotte = O.pnj({ id: 'carotte', nom: 'Docteur Carotte', ico: '👨‍🌾', col: '#2f7a4a', pitch: .95, x: DOMES[1].x + 6.5, y: 40, z: DOMES[1].z + 5, yaw: PI / 2, look: { peau: 0xf0c8a0, haut: 0x5fa84a, bas: 0x6a4a2a, cheveux: 0xff8a2a, chapeau: 'paille', couleurChapeau: 0xe8c870, lunettes: 1 }, marque: mk(['jardin']), parler: function (n) { n.dire(est('jardin') ? 'Lis la question en haut, compte bien, et saute sur la bonne plaque de couleur !' : apres('jardin') ? 'Mes tomates de Lune flottent ! Il faut les attraper au filet.' : 'Bonjour ! Mes graines dorment encore. Reviens quand le rover roulera.'); } });
      this.mamie = O.pnj({ id: 'mamie', nom: 'Mamie Zoub', ico: '👵', col: '#a03a8a', pitch: 1.3, modele: modeleZ(K, 0xb06ad8, 1.15), x: L.village.x + 3, y: 40, z: L.village.z + 4, yaw: PI, marque: mk(['village', 'bebes']), parler: function (n) { m.dMamie(n, O); } });
      this.zoubi = O.pnj({ id: 'zoubi', nom: 'Zoubi', ico: '👽', col: '#4a8a2a', pitch: 1.7, modele: modeleZ(K, 0x7ddc5a, 1), x: -6, y: 40, z: 14, yaw: -.6, parler: function (n) { var e = ETAPES[m.s.etape]; n.dire(e ? ['Zoup ! ' + e.a + ' !', 'Appuie deux fois... non, saute UNE fois ! Ici on redescend tout doucement.', 'Regarde la grosse boule bleue là-haut. C\'est chez toi !'][(n.k = ((n.k == null ? -1 : n.k) + 1) % 3)] : 'Tu as rallumé ma maison ! Zoup zoup zoup, tu es mon meilleur ami !'); } });
      [[-9, 6, 0x7fe0ff, 'Zip'], [9, -7, 0xffb04a, 'Zorg']].forEach(function (q) { O.pnj({ id: q[3], nom: q[3], ico: '👾', col: '#6a4bd0', pitch: 1.9, modele: modeleZ(K, q[2], .9), x: L.village.x + q[0], y: 40, z: L.village.z + q[1], yaw: q[0], parler: function (n) { n.dire(['Bloup ! Les maisons champignons, ça se mange aussi. Mais après, on dort dehors.', 'Meuh ! (C\'est bonjour, chez nous.)', 'Grignotrou était gentil, avant. Un jour, il s\'est mis à crier et à tout manger...'][(n.k = ((n.k || 0) + 1) % 3)]); } }); });
      this.bebes = BEBES.map(function (q, i) { var mo = modeleZ(K, [0xff7ad8, 0x7fe0ff, 0xffd34d, 0x9dff8a, 0xffb04a, 0xb06ad8][i], .5); mo.position.set(q[0], sol(q[0], q[1]), q[1]); G.add(mo); return { m: mo, x: q[0], z: q[1], y: mo.position.y }; });
      // la grotte, les miroirs
      this.cr = CRISTAUX.map(function (q, i) { var g = new K.Group(), mt = new K.Phong({ color: [0x6a4bff, 0x3fb8ff, 0x5fe0a0, 0xffd34d, 0xff7ad8][i], emissive: [0x6a4bff, 0x3fb8ff, 0x5fe0a0, 0xffd34d, 0xff7ad8][i], emissiveIntensity: .35, shininess: 90 }), c = new K.Mesh(new K.Cyl(q[2] * .22, q[2] * .3, q[2] * .75, 6), mt), p = new K.Mesh(new K.Cone(q[2] * .22, q[2] * .35, 6), mt); c.position.y = q[2] * .375; p.position.y = q[2] * .92; g.add(c); g.add(p); g.rotation.z = (i % 2 ? .08 : -.1); met(g, L.grotte.x + q[0], L.grotte.z + q[1], 40); return { g: g, m: mt, l: 0, x: L.grotte.x + q[0], z: L.grotte.z + q[1], f: q[3] }; });
      this.mir = MIROIRS.map(function (q, i) { var g = new K.Group(), t = new K.Group(); o.cyl(K, g, .5, .8, 1.6, 0, .8, 0, 0x5b6580, 14); var mi = new K.Mesh(new K.Cyl(1.7, 1.7, .16, 28), new K.Phong({ color: 0xdff2ff, emissive: 0x3a5a7a, shininess: 160 })); mi.rotation.x = PI / 2; t.add(mi); var bo = new K.Mesh(new K.Tore(1.74, .16, 8, 30), o.mat(K, 0xffc93a)); t.add(bo); K.Ln(t, [[.3, .3, 1.4, 0, 0, -.9, 0xffc93a], [.7, .7, .2, 0, 0, -1.6, 0xff6a2a]]); t.position.y = 3.2; g.add(t); var y = q.y || sol(q.x, q.z); met(g, q.x + .5, q.z + .5, y); return { t: t, x: q.x + .5, z: q.z + .5, y: y, p: q.p, a: 0 }; });
      this.ray = [0, 1, 2, 3].map(function () { var ge = new K.Cyl(.2, .2, 1, 10, 1, true); ge.rotateX(PI / 2); ge.translate(0, 0, -.5); var r = new K.Mesh(ge, new K.Basic({ color: 0xfff0a0, transparent: true, opacity: .75, blending: 2, depthWrite: false, fog: false })); r.frustumCulled = false; r.visible = false; G.add(r); return r; });
      // le Grand Saut : le sac à fusées
      var ja = new K.Group(); K.Ln(ja, [[.34, .8, .34, -.24, 0, 0, 0xff6a2a], [.34, .8, .34, .24, 0, 0, 0xff6a2a], [.3, .5, .2, 0, .05, 0, 0x5b6580], [.24, .2, .24, -.24, -.5, 0, 0x39414f], [.24, .2, .24, .24, -.5, 0, 0x39414f]]); this.dos = ja.clone(); this.dos.scale.setScalar(.52); G.add(this.dos); this.dos.visible = false;
      O.objet({ modele: ja, x: L.saut.x + .5, y: 74, z: L.saut.z + .5, rayon: 2.6, couleur: 0xff8a2a, hauteurFaisceau: 60, visible: function () { return est('saut'); }, pris: function () { m.s.jet = 1; fini('saut', 'LE SAC À FUSÉES !', '🚀 En l\'air, garde ESPACE (ou le bouton saut) appuyé pour voler', REG.PIECES.grosse); } });
      // la face cachée : les lampes et les foreuses
      this.lampes = LAMPES.map(function (q, i) { var g = new K.Group(), b = new K.Mesh(new K.Sphere(1, 16, 12), new K.Basic({ color: 0x3a3a44 })); o.cyl(K, g, .3, .6, 7, 0, 3.5, 0, 0x5b6580, 12); b.position.y = 7.6; g.add(b); var h = K.beam(0xffe8a0, 1, 1); void h; var fl = new K.Mesh(new K.Cyl(1, 9, 7.6, 24, 1, true), new K.Basic({ color: 0xffe8a0, transparent: true, opacity: .1, side: 2, depthWrite: false, blending: 2 })); fl.position.y = 3.8; g.add(fl); met(g, q[0], q[1]); return { g: g, b: b, fl: fl, x: q[0], z: q[1] }; });
      this.pl = [new K.Point(0xffe2a0, 0, 60, 1.2), new K.Point(0xffe2a0, 0, 60, 1.2)]; this.pl.forEach(function (l) { G.add(l); });
      this.fo = FOREUSES.map(function () { return null; });
      MEULES.forEach(function (q, i) { O.objet({ modele: modeleMeule(K), x: q[0], y: sol(q[0], q[1]), z: q[1], rayon: 2.2, couleur: 0xffc93a, hauteurFaisceau: 60, visible: function () { return est('fromage') && m.s.meules.indexOf(i) < 0; }, pris: function () { if (m.s.meules.indexOf(i) < 0) m.s.meules.push(i); O.toast('🧀 Une meule de fromage de Lune ! ' + m.s.meules.length + ' / 3', '#ffd34d', true); if (m.s.meules.length === 3) O.toast('🧀 Ça sent fort... Porte tout ça au nid, au nord', '#ffd34d', true); O.sauver(); } }); });
      POUSSIERES.forEach(function (q, i) { var g = new K.Group(); K.Ln(g, [[.5, .16, .16, 0, 0, 0, 0x9fe8ff], [.16, .5, .16, 0, 0, 0, 0x9fe8ff], [.3, .3, .3, 0, 0, 0, 0xffffff, .7, .7, 0]], 0, 0, 0, new K.Basic({ vertexColors: true })); var y = i === 5 ? 78 : i === 6 ? sol(q[0], q[1]) + 8 : sol(q[0], q[1]) + (i % 3) * 2; O.objet({ modele: g, x: q[0], y: y, z: q[1], rayon: 1.9, faisceau: false, visible: function () { return m.s.poussieres.indexOf(i) < 0; }, pris: function () { if (m.s.poussieres.indexOf(i) < 0) m.s.poussieres.push(i); var n = m.s.poussieres.length; O.payer ? O.payer(REG.PIECES.poussiere, 'Poussière d\'étoile') : 0; O.toast('✨ Poussière d\'étoile ' + n + ' / 12', '#9fe8ff', true); if (n === 12) { O.medaille('lune-poussieres', 'Attrapeur d\'étoiles', '✨', 'Trouver les 12 poussières d\'étoile de la Lune'); } O.sauver(); } }); });
      // Grignotrou, l'ami, après le combat
      var gr = this.ami = new K.Group(), tt = this.amiT = modeleTete(K); tt.position.set(0, 2.6, 0); gr.add(tt); for (i = 1; i < 8; i++) { var se = modeleSeg(K, 2.5 - i * .2, i); se.position.set(sin(i * .7) * 2.4, 2.2 - i * .16, i * 2.9); gr.add(se); } met(gr, L.nid.x + .5, L.nid.z - 8, 30); gr.rotation.y = PI; gr.visible = false;
      this.preparerJardin();
    },

    arrive: function (O, premiere) {
      var m = this, pl = O.game.player, f = E().film; if (pl.items && pl.items.length < 2) pl.giveWeapon('pistol', false, { auto: true }); if (this.s.vu.arrive) return; this.s.vu.arrive = 1; var fl = this.fleche; this.cine = 1;
      E().cinema(O, [
        { d: 5, txt: 'La Lune... Il n\'y a pas un bruit.', cam: function (k, cam) { f.vers(cam, -46 + k * 10, 49, 74 - k * 8, 6, 52 - k * 6, 20, 62); }, maj: function (k, t) { fl.position.y = 40 + 46 * (1 - f.doux(k)); E().outils.gronde(.4 * (1 - k)); for (var i = 0; i < 2 && k > .45; i++) { var a = Math.random() * 6.28; puff(PISTE.x + cos(a) * (3 + k * 5), 40.4, PISTE.z + sin(a) * (3 + k * 5), { n: 1, color: 0xb8b8c0, size: 1.4, grow: 3, life: 1.6, rise: .5, spread: 2.5, alpha: .55 }); } } },
        { d: 4.5, txt: 'Bienvenue à la Base Clair de Lune ! Et là-haut, c\'est la Terre.', debut: function () { fl.position.y = 40; E().outils.gronde(0); O.son('slam', { vol: .5 }); }, cam: function (k, cam) { f.vers(cam, 30 - k * 8, 46 + k * 3, 58, -30 * k, 58 + k * 24, -40, 66); } }
      ], function () { m.cine = 0; fl.position.y = 40; E().outils.gronde(0); O.popup({ title: 'TU MARCHES SUR LA LUNE !', text: '🌙 Saute : tu montes trois fois plus haut', sub: 'Premier objectif : planter ton drapeau en haut de la colline', color: '#cfd6ff', legendary: true }); O.sauver(); });
    },
    ko: function (O) { if (this.boss) { this.boss.hp = min(this.boss.hpMax, this.boss.hp + 150); } this.course = null; O.bandeau(''); },
    fin: function (O) { E().film.stop(O); E().outils.gronde(0); this.boss = null; this.en = []; this.dr = []; this.pluie = null; this.vague = 0; },

    sync: function (O) {
      var s = this.s, m = this, i; if (!this.terre) return; this.drap.visible = apres('drapeau'); this.jets.forEach(function (j, i) { j.visible = est('fuites') && s.fuites.indexOf(i) < 0; });
      if (apres('rover') && !this.rover) this.creerRover(O); if (apres('miroirs')) this.lumiere = 3; if (apres('cristaux')) this.chant = 5;
      if (!apres('saut')) O.repere = null; else if (est('boss') || est('fromage')) O.repere = null;
      this.ami.visible = apres('boss'); this.amiT.userData.eclat.visible = !apres('dent'); this.amiT.userData.sourcils.forEach(function (q, i) { q.rotation.z = (i ? -1 : 1) * (apres('dent') ? -.2 : -.35); }); this.dos.visible = !!s.jet;
      this.carres.forEach(function (c, i) { if (c.pl) c.pl.visible = s.jardin > i; }); if (est('jardin')) this.preparerJardin();
      this.phare.material.color.setHex(apres('rallumer') ? 0xfff0a0 : apres('miroirs') ? 0xffd34d : 0x55607a);
    },

    // ---------- les dialogues ----------
    dNova: function (n, O) {
      if (encore(n)) return; var s = this.s, e = ETAPES[s.etape];
      if (!e) return n.dire('Tu as sauvé la Lune, Éclaireur. Ton nom est gravé sur la grande tour. Reviens quand tu veux !');
      var T = {
        drapeau: ['Bienvenue, Éclaireur ! Je suis la Capitaine Nova. Avant tout, la tradition : va planter ton drapeau tout en haut de la colline !'], fuites: ['Alerte ! La base perd son air par 4 petits trous. Cherche les jets blancs sur les dômes et bouche-les !'],
        rover: ['Notre rover est en morceaux. Trouve la roue, la batterie et l\'antenne : elles sont tombées dans les cratères. Bip le réparera au garage.'], course: ['Le rover roule ! Fais un tour de piste pour le tester. Les 10 anneaux, en moins de 2 minutes.'], jardin: ['On a faim ! Va aider le Docteur Carotte dans la serre, le dôme de gauche.'],
        tresors: ['Le premier module posé sur la Lune est à l\'ouest. On dit que ses astronautes ont enterré des souvenirs autour. Prends le détecteur : il te dit froid ou chaud.'], village: ['Un appel au secours du village zoublon, au nord-est ! Prends le rover et une bonne arme.'], bebes: ['Les bébés zoublons ont eu peur et se sont cachés. Demande à Mamie Zoub.'],
        cristaux: ['On entend chanter dans la grotte, au sud. Les cristaux y gardent la mémoire de la Lune.'], miroirs: ['Il nous faut de la lumière. Au sud-est, trois miroirs peuvent amener le soleil jusqu\'à notre tour.'], saut: ['Il y a un sac à fusées tout en haut des rochers flottants, à l\'ouest. Je n\'ai jamais osé sauter...'],
        meteores: ['Regarde le ciel : des météorites ! Vise-les avant qu\'elles touchent la base !'], lampes: ['Grignotrou vit sur la face cachée, au nord. Il y fait tout noir. Allume les 4 grandes lampes pour ne pas te perdre.'], foreuses: ['Ses robots percent la Lune avec des foreuses géantes. Casse-les, elles font trembler toute la base !'],
        fromage: ['Pour l\'attirer, il faut de la nourriture. La Colline au Fromage est à l\'est. Oui, c\'est vraiment du fromage.'], boss: ['Courage, Éclaireur ! Bouge tout le temps, et tire quand sa tête sort.'], dent: ['Il pleure ? Alors il n\'est peut-être pas méchant. Va voir !'], rallumer: ['Tu as réussi ! Le gros bouton est dans le dôme de commandement, juste derrière moi. À toi l\'honneur !']
      }; parle(n, T[e.id]);
    },
    dBip: function (n, O) {
      if (encore(n)) return; var m = this;
      if (est('rover')) { if (this.s.pieces.length < 3) return n.dire('Bip bip ! Il me manque ' + (3 - this.s.pieces.length) + ' pièce(s) pour le rover. Suis les rayons jaunes.'); return parle(n, ['Bip ! La roue, la batterie, l\'antenne : clac, clic, vroum ! Le rover est prêt.'], function () { fini('rover', 'LE ROVER ROULE !', '🛞 Il t\'attend devant le garage. E pour monter', REG.PIECES.moyenne); }); }
      n.dire(est('course') ? 'Monte dans le rover et fonce dans le premier anneau : le chrono démarre tout seul. Tu as ' + REG.COURSE_TEMPS + ' secondes !' : apres('rover') ? 'Bip ! Attention aux bosses : sur la Lune, le rover adore voler.' : 'Bip ? Mon rover est cassé en mille morceaux. Bon, en trois.');
    },
    dMamie: function (n, O) {
      if (encore(n)) return; if (est('village')) return n.dire('Zoup ! Ces vers-là ont faim de nos maisons ! Aide-nous !');
      if (est('bebes')) { if (this.s.bebes.length < 6) return n.dire('Mes petits Zoublinous se sont cachés ! Il en manque ' + (6 - this.s.bebes.length) + '. Écoute bien : ils rigolent quand on s\'approche.'); return parle(n, ['Un, deux, trois, quatre, cinq, six ! Ils sont tous là. Merci, grand ami à deux yeux.', 'Écoute ce secret : Grignotrou était notre ami. Il s\'est mis à crier le jour où un morceau de fusée est tombé du ciel...'], function () { fini('bebes', 'LA FAMILLE EST RÉUNIE !', '🍼 Les Zoublinous t\'ont fait un gros câlin gluant', REG.PIECES.moyenne); }); }
      n.dire(!ETAPES[this.s.etape] ? 'Notre maison brille ! Ce soir, on danse sous la Terre.' : apres('bebes') ? 'Va, petit Éclaireur. Et n\'oublie pas : celui qui crie a souvent mal quelque part.' : 'Meuh, voyageur ! Bienvenue au village.');
    },

    // ---------- le jardin : compter les graines ----------
    preparerJardin: function () {
      var K = this.O.K, m = this, o = E().outils, Q = [[2, 3], [3, 4], [4, 5]]; this.carres.forEach(function (c, i) { if (c.pl) return; var g = c.pl = new K.Group(), q = Q[i], a, b; for (a = 0; a < q[0]; a++) for (b = 0; b < q[1]; b++) { var x = -1.9 + 3.8 * (b + .5) / q[1], z = -1.3 + 2.6 * (a + .5) / q[0], f = new K.Group(); K.Ln(f, [[.07, .7, .07, 0, .35, 0, 0x3f9a3a], [.34, .06, .14, .14, .3, 0, 0x5fc04a], [.34, .06, .14, -.14, .44, 0, 0x5fc04a]]); var t = new K.Mesh(new K.Sphere(.17, 10, 8), o.mat(K, [0xff5a4a, 0xffb030, 0xb06ad8][i], .25)); t.position.y = .78; f.add(t); f.position.set(x, .3, z); g.add(f); } g.visible = m.s.jardin > i; c.g.add(g); });
      var n = min(2, this.s.jardin), q = Q[n], r = q[0] * q[1], R = [r, r + (n ? 2 : 1), r - (n + 1)], d = [[1, 0, 2], [2, 1, 0], [0, 2, 1]][n]; if (this.jq === n && this.pads[0].lab) return; this.jq = n; this.question = '🌱 ' + q[0] + ' rangées de ' + q[1] + ' graines : combien de graines en tout ?';
      this.pads.forEach(function (p, i) { if (p.lab) m.G.remove(p.lab); p.v = R[d[i]]; p.lab = K.label(String(p.v), '#ffffff', 1.6); p.lab.position.set(p.g.position.x, 42.6, p.g.position.z); m.G.add(p.lab); });
    },
    majJardin: function (dt, O) {
      var on = est('jardin'), m = this, p = O.game.player.pos, d = O.dist(DOMES[1].x, DOMES[1].z) < 10; this.pads.forEach(function (q) { q.g.visible = q.lab.visible = on; }); if (!on || !d) { if (this.jb) { this.jb = 0; O.bandeau(''); } return; } this.jb = 1; O.bandeau(this.question); this.jT = max(0, (this.jT || 0) - dt); if (this.jT > 0) return;
      this.pads.forEach(function (q) { if (m.jT > 0 || hyp(p.x - q.g.position.x, p.z - q.g.position.z) > .95 || p.y > 41.2) return; m.jT = 2; var Q = [[2, 3], [3, 4], [4, 5]][min(2, m.s.jardin)];
        if (q.v === Q[0] * Q[1]) { m.s.jardin++; O.son('victory', { vol: .5 }); O.eclat(m.carres[m.s.jardin - 1].g.position.x, 41, m.carres[m.s.jardin - 1].g.position.z, [0x5fc04a, 0xffd34d, 0xffffff], 40); O.toast('🌱 Oui ! ' + Q[0] + ' x ' + Q[1] + ' = ' + q.v + '. Regarde, ça pousse !', '#9dff8a', true); m.sync(O); O.sauver(); if (m.s.jardin >= 3) fini('jardin', 'LE POTAGER POUSSE !', '🍅 Des tomates sur la Lune : une grande première', REG.PIECES.moyenne); }
        else { son(150, .4, .25, 'sawtooth'); O.toast('🤔 Pas tout à fait. Compte rangée par rangée : ' + new Array(Q[0]).fill(Q[1]).join(' + '), '#ffd0a0', true); } });
    },

    // ---------- la course ----------
    creerRover: function (O) { var K = O.K, v = this.rover = O.voiture({ x: 20, z: 15, y: 40, yaw: 0, nom: 'le rover' }); K.Ln(v.model, [[1.6, .08, 1, 0, 1.9, 1.3, 0x1c3a8a], [.08, .7, .08, 0, 1.55, 1.3, 0xd5dcea], [.06, 1.2, .06, .8, 1.6, .9, 0xd5dcea], [.4, .4, .06, .8, 2.3, .9, 0xffc93a]]); },
    majCourse: function (dt, O) {
      var c = this.course, m = this, p = O.game.player.pos, v = O.game.player.vehicle === this.rover && this.rover; this.anneaux.forEach(function (a, i) { a.visible = est('course') && (c ? i >= c.i && i < c.i + 3 : i === 0); if (a.visible) { a.material.color.setHex(!c || i === c.i ? 0xffd34d : 0x6a7aa8); a.scale.setScalar(!c || i === c.i ? 1 + sin(m.t * 5) * .05 : .9); } }); if (!est('course')) return;
      var i = c ? c.i : 0, a = this.anneaux[i].position; if (v && hyp(p.x - a.x, p.z - a.z) < 6.5 && abs(p.y - a.y) < 9) { if (!c) c = this.course = { i: 0, tT: REG.COURSE_TEMPS }; c.i++; O.son('pickup', { pitch: 1 + c.i * .06 }); O.eclat(a.x, a.y, a.z, [0xffd34d, 0xffffff], 24); if (c.i >= 10) { var r = Math.ceil(c.tT); this.course = null; O.bandeau(''); return fini('course', 'CHAMPION DU GRAND PRIX !', '🏁 Il te restait ' + r + ' secondes', REG.PIECES.grosse); } }
      if (!c) return; c.tT -= dt; O.bandeau('🏁 Anneau ' + (c.i + 1) + ' / 10 · ⏱️ ' + Math.ceil(c.tT) + ' s'); if (c.tT <= 0) { this.course = null; O.bandeau(''); O.toast('⏱️ Temps écoulé ! Repasse dans le premier anneau pour recommencer', '#ffd0a0', true); }
    },

    // ---------- le détecteur : froid, tiède, brûlant ----------
    majTresors: function (dt, O) {
      if (!est('tresors')) { if (this.db) { this.db = 0; O.bandeau(''); } return; } var s = this.s, p = O.game.player.pos, b = -1, dm = 1e9; TRESORS.forEach(function (q, i) { if (s.tresors.indexOf(i) >= 0) return; var d = hyp(p.x - q[0], p.z - q[1]); if (d < dm) { dm = d; b = i; } }); if (dm > 110 || b < 0) { if (this.db) { this.db = 0; O.bandeau(''); } return; } this.db = 1;
      var k = max(0, 1 - dm / 60), n = rond(k * 10); O.bandeau('📟 ' + (dm < 2.6 ? '🔥 BRÛLANT ! Creuse ici' : dm < 9 ? '🟠 Très chaud !' : dm < 22 ? '🟡 Tiède' : dm < 45 ? '🔵 Froid' : '🧊 Glacé') + ' <span style="letter-spacing:2px">' + '▮'.repeat(n) + '▯'.repeat(10 - n) + '</span>');
      this.bT = (this.bT || 0) - dt; if (this.bT <= 0) { this.bT = .12 + min(1.6, dm / 28); son(dm < 2.6 ? 1200 : 700 + k * 400, .07, .12, 'square'); }
      if (dm < 2.6 && !O.game.player.vehicle && O.pressE('creuser ici ⛏️')) { s.tresors.push(b); var q = TRESORS[b]; O.son('dig'); O.eclat(q[0], sol(q[0], q[1]) + .5, q[1], [0xb8b8c0, 0xffd34d], 40); O.toast(q[3] + ' Tu as trouvé ' + q[2] + ' ! ' + s.tresors.length + ' / 3', '#ffd34d', true); O.sauver(); if (s.tresors.length === 3) { this.db = 0; fini('tresors', 'CHASSEUR DE TRÉSORS !', '🎁 Dans la boîte, une photo : des astronautes avec... un petit ver rose qui sourit', REG.PIECES.moyenne); } }
    },

    // ---------- les Grignoteurs, les robots ----------
    grignoteur: function (O, x, z, e) {
      var K = O.K, m = this, en = O.ennemi({ type: 'grignoteur', nom: 'Grignoteur', hp: 45, w: .9, h: 1.1, aggro: 70, modele: modeleGrignoteur(K, e || 1.25), x: x, y: sol(x, z), z: z,
        update: function (e, dt, j) { var q = e.mem, dx = j.pos.x - e.pos.x, dz = j.pos.z - e.pos.z, l = hyp(dx, dz) || 1, v = 5.2; q.y = q.y || 0; q.vy = (q.vy || 0) - 11 * dt; q.cT = (q.cT || 0) - dt; e.pos.x += dx / l * v * dt * (l > 1.2 ? 1 : 0); e.pos.z += dz / l * v * dt * (l > 1.2 ? 1 : 0); var s = O.game.world.topAt(bas(e.pos.x), bas(e.pos.z), bas(e.pos.y) + 3, 10) + 1; q.y = e.pos.y + q.vy * dt; if (q.y <= s) { q.y = s; q.vy = 3.4 + Math.random() * 2; } e.pos.y = q.y; e.model.rotation.y = Math.atan2(-dx, -dz); e.model.userData.seg.forEach(function (g, i) { g.position.x = sin(e.t * 9 - i * 1.1) * .13; });
          if (l < 1.7 && abs(j.pos.y - e.pos.y) < 2 && q.cT <= 0) { q.cT = 1.1; j.hurt(6, e.pos); O.son('chomp', { vol: .5, pitch: 1.4 }); } } }); this.en.push(en); return en;
    },
    robot: function (O, x, z, y0) {
      var K = O.K, m = this, en = O.ennemi({ type: 'foreuse', nom: 'Robot foreur', hp: 45, w: .9, h: 1.7, aggro: 45, modele: E().modeles.drone(K, 1), x: x, y: sol(x, z) + 3, z: z,
        update: function (e, dt, j) { var q = e.mem, dx = j.pos.x - e.pos.x, dz = j.pos.z - e.pos.z, l = hyp(dx, dz) || 1, u = e.model.userData; u.foret.rotation.y += dt * 12; q.c = q.c == null ? 1.5 + Math.random() * 2 : q.c; if (l > 48) return; var k = l > 9 ? 1 : -.5; e.pos.x += (dx / l * k - dz / l * sin(e.t)) * 4.2 * dt; e.pos.z += (dz / l * k + dx / l * sin(e.t)) * 4.2 * dt; var y = sol(e.pos.x, e.pos.z) + 1.4 + sin(e.t * 2) * .3; e.pos.y += (y - e.pos.y) * min(1, dt * 2); e.model.rotation.y = Math.atan2(-dx, -dz); q.c -= dt; u.oeil.scale.setScalar(q.c < .8 ? 1 + (.8 - q.c) * 1.2 : 1);
          if (q.c <= 0) { q.c = 2.6 + Math.random(); O.tir({ x: e.pos.x, y: e.pos.y + 1, z: e.pos.z, dx: dx, dy: j.pos.y - e.pos.y, dz: dz, vitesse: 13, dmg: 7, ennemi: true, taille: .28, couleur: 0xff3a5a, vie: 4 }); son(440, .15, .1, 'square'); } },
        mort: function (e) { O.game.effects.explosion(e.pos.clone(), 2.4, {}); } }); this.en.push(en); return en;
    },
    nettoyer: function () { this.en.forEach(function (e) { if (!e.dead) e.die(true); }); this.en = []; },
    majVillage: function (dt, O) {
      if (!est('village')) return; var d = O.dist(L.village.x, L.village.z), m = this; if (d > 95) { if (this.vague) { this.vague = 0; this.nettoyer(); O.bandeau(''); } return; } if (!this.vague && d > 46) return;
      this.en = this.en.filter(function (e) { return !e.dead; }); if (!this.en.length) { this.vT = (this.vT == null ? 1.5 : this.vT) - dt; if (this.vT > 0) return; this.vT = 2.5; if (this.vague >= REG.VAGUES.length) { this.vague = 0; O.bandeau(''); return fini('village', 'LE VILLAGE EST SAUVÉ !', '👽 Les Zoublons sautent de joie. Très haut.', REG.PIECES.grosse); } var n = REG.VAGUES[this.vague++]; for (var i = 0; i < n; i++) { var a = i / n * 6.28 + this.vague; this.grignoteur(O, L.village.x + cos(a) * 30, L.village.z + sin(a) * 30, 1 + .15 * this.vague); } O.son('roar', { pitch: 1.5 }); O.toast('🪱 Vague ' + this.vague + ' / 3 : les Grignoteurs sortent du sol !', '#ff8ad0', true); }
      O.bandeau('🪱 Grignoteurs : ' + this.en.length + ' · vague ' + this.vague + ' / 3');
    },

    // ---------- les bébés, les cristaux, les miroirs ----------
    majBebes: function (dt, O) {
      var s = this.s, m = this, p = O.game.player.pos, on = est('bebes'), ap = apres('bebes'); this.bebes.forEach(function (b, i) {
        b.m.visible = on || ap; if (!b.m.visible) return; var pris = s.bebes.indexOf(i) >= 0, tx, tz, k = s.bebes.indexOf(i);
        if (ap) { var a = i / 6 * 6.28 + m.t * .25; tx = L.village.x + cos(a) * 6; tz = L.village.z + sin(a) * 6; } else if (pris) { var y = O.game.player.yaw; tx = p.x + sin(y) * (1.8 + k * 1.1) + cos(k * 2) * .6; tz = p.z + cos(y) * (1.8 + k * 1.1) + sin(k * 2) * .6; } else { tx = b.x; tz = b.z; if (O.dist(b.x, b.z) < 26) { b.rT = (b.rT || 0) - dt; if (b.rT <= 0) { b.rT = 2.4; O.son('villager', { pitch: 2.4, vol: .5 }); } } if (O.dist(b.x, b.z) < 2.6) { s.bebes.push(i); O.son('pickup', { pitch: 1.5 }); O.eclat(b.x, b.y + 1, b.z, [0xff7ad8, 0xffffff], 20); O.toast('🍼 Coucou, Zoublinou ! ' + s.bebes.length + ' / 6', '#ff9ae0', true); if (s.bebes.length === 6) O.toast('🍼 Ils sont tous là : ramène-les à Mamie Zoub', '#ff9ae0', true); O.sauver(); } }
        var dx = tx - b.x, dz = tz - b.z, l = hyp(dx, dz); if (l > 60) { b.x = tx; b.z = tz; } else { b.x += dx * min(1, dt * 4); b.z += dz * min(1, dt * 4); } b.y = sol(b.x, b.z); if (l > .3) b.m.rotation.y = Math.atan2(-dx, -dz); b.m.position.set(b.x, b.y + abs(sin(m.t * 5 + i)) * (l > .5 || ap ? .7 : .15), b.z); });
    },
    majCristaux: function (dt, O) {
      var on = est('cristaux'), m = this, pr = -1; this.cr.forEach(function (c, i) { c.l = max(0, c.l - dt * 1.4); c.m.emissiveIntensity = (i < m.chant ? .9 : .35) + c.l * 1.6; if (on && O.pres(c.x, 40, c.z, 2.6, 3)) pr = i; }); if (pr < 0 || !O.pressE('faire chanter ce cristal 🎵')) return; var c = this.cr[pr]; c.l = 1; son(c.f, 1.4, .35, 'sine'); son(c.f * 2, 1.1, .12, 'triangle'); O.eclat(c.x, 42, c.z, [0xffffff, 0x9fe8ff], 16);
      if (pr === this.chant) { this.chant++; if (this.chant >= 5) { this.cr.forEach(function (q, i) { O.game.later(.5 + i * .22, function () { q.l = 1; son(q.f, 1, .3, 'sine'); }); }); fini('cristaux', 'LES CRISTAUX CHANTENT !', '🔮 Du plus grave au plus aigu : la Lune se souvient de sa chanson', REG.PIECES.moyenne); } } else if (pr > this.chant) { this.chant = 0; O.toast('🙉 Fausse note ! On commence par le plus grand (le son le plus grave)', '#ffd0a0', true); }
    },
    majMiroirs: function (dt, O) {
      var on = est('miroirs'), ap = apres('miroirs'), m = this, B = this.mir, T = { x: TOUR.x + .5, y: 66.4, z: TOUR.z + .5 }, n = 0, i, vis = on || ap, chaine = true;
      for (i = 0; i < 3; i++) { var a = B[i], b = i < 2 ? { x: B[i + 1].x, y: B[i + 1].y + 3.2, z: B[i + 1].z } : T, dir = Math.atan2(-(b.x - a.x), -(b.z - a.z)), ang = dir + (ap ? 0 : a.p % 8) * PI / 4; a.a += Math.atan2(sin(ang - a.a), cos(ang - a.a)) * min(1, dt * 5); a.t.rotation.y = a.a; var bon = ap || a.p % 8 === 0, r = this.ray[i]; r.visible = vis && chaine; if (r.visible) { r.position.set(a.x, a.y + 3.2, a.z); var l = hyp(b.x - a.x, b.y - a.y - 3.2, b.z - a.z); if (bon && abs(sin(ang - a.a)) < .05) { r.lookAt(b.x, b.y, b.z); r.rotateY(PI); r.scale.set(1, 1, l); } else { r.rotation.set(0, a.a, 0); r.scale.set(1, 1, 46); } } if (chaine && bon) n++; else chaine = false; }
      var s0 = this.ray[3]; s0.visible = vis; if (vis) { s0.position.set(B[0].x, B[0].y + 3.2, B[0].z); s0.lookAt(B[0].x + 62, B[0].y + 53, B[0].z + 60); s0.rotateY(PI); s0.scale.set(2, 2, 160); } this.lumiere = n; if (!on) return;
      for (i = 0; i < 3; i++) if (O.pres(B[i].x, B[i].y, B[i].z, 3, 3.5) && !O.game.player.vehicle && O.pressE('tourner le miroir 🪞')) { B[i].p++; O.son('gate', { pitch: 1.3 }); if (B[i].p % 8 === 0) O.toast(i < 2 ? '✨ La lumière part vers le miroir suivant !' : '✨ La lumière touche la tour !', '#ffe8a0', true); }
      if (n === 3) fini('miroirs', 'QUE LA LUMIÈRE SOIT !', '🪞 Le soleil arrive jusqu\'à la tour de la base', REG.PIECES.moyenne);
    },

    // ---------- la pluie de météorites ----------
    majPluie: function (dt, O) {
      if (!est('meteores')) return; var c = this.pluie, m = this, d = O.dist(0, 2); if (!c) { if (d > 34) return; if (this.pT == null) { this.pT = 3; O.toast('☄️ Lève la tête : des météorites arrivent ! Tire dessus !', '#ffb080', true); O.son('gate', { pitch: .5 }); } this.pT -= dt; if (this.pT > 0) return; c = this.pluie = { n: 0, ok: 0, rate: 0, tT: 0 }; }
      c.tT -= dt; if (c.tT <= 0 && c.n < REG.METEORES) { c.tT = 2.3; c.n++; var a = Math.random() * 6.28, bx = cos(a) * (6 + Math.random() * 20), bz = 2 + sin(a) * (6 + Math.random() * 20), mo = modeleMeteore(O.K), fx = bx + (Math.random() - .5) * 50, fz = bz - 30 - Math.random() * 30;
        this.en.push(O.ennemi({ type: 'meteorite', nom: 'Météorite', hp: 24, w: 3, h: 3, aggro: 0, modele: mo, x: fx, y: 118, z: fz, update: function (e, dt) { var k = min(1, e.t / 11), q = e.mem; e.pos.set(fx + (bx - fx) * k, 118 - 74 * k, fz + (bz - fz) * k); e.model.userData.roc.rotation.set(e.t * 2, e.t * 1.4, 0); if (Math.random() < dt * 20) puff(e.pos.x, e.pos.y + 2, e.pos.z, { n: 1, color: 0xff9a4a, size: 1, grow: 1.6, life: .8, rise: 1, spread: .7, alpha: .6 }); if (k >= 1 && !q.f) { q.f = 1; e.die(true); O.game.effects.explosion(e.pos.clone(), 5, {}); O.game.effects.addShake(.7); O.son('explode'); if (m.pluie) m.pluie.rate++; } }, mort: function (e) { O.game.effects.explosion(e.pos.clone(), 4, {}); if (m.pluie) m.pluie.ok++; } })); }
      O.bandeau('☄️ ' + c.ok + ' détruites · 💥 ' + c.rate + ' tombées'); this.en = this.en.filter(function (e) { return !e.dead; });
      if (c.rate > REG.METEORES_MAX) { this.pluie = null; this.pT = null; this.nettoyer(); O.bandeau(''); O.toast('🛡️ Trop de météorites sont tombées. Le bouclier recharge : on réessaie !', '#ffd0a0', true); } else if (c.n >= REG.METEORES && !this.en.length) { this.pluie = null; O.bandeau(''); fini('meteores', 'LA BASE EST INTACTE !', '☄️ ' + c.ok + ' météorites pulvérisées', REG.PIECES.grosse); }
    },

    // ---------- la face cachée ----------
    majNoir: function (dt, O) {
      var s = this.s, m = this, p = O.game.player.pos, L2 = [], i; this.lampes.forEach(function (l, i) { var on = s.lampes.indexOf(i) >= 0; l.b.material.color.setHex(on ? 0xfff2c0 : 0x3a3a44); l.fl.visible = on; l.g.visible = O.dist(l.x, l.z) < 260; if (on) L2.push([O.dist(l.x, l.z), l]); else if (est('lampes') && O.pres(l.x, l.g.position.y, l.z, 2.6) && O.pressE('allumer la grande lampe 💡')) { s.lampes.push(i); O.son('gate', { pitch: 1.5 }); O.eclat(l.x, l.g.position.y + 7, l.z, [0xffe8a0, 0xffffff], 40); O.toast('💡 Lampe ' + s.lampes.length + ' / 4', '#ffe8a0', true); m.nettoyer(); O.sauver(); if (s.lampes.length === 4) fini('lampes', 'IL FAIT MOINS NOIR !', '💡 Le chemin de la face cachée est ouvert', REG.PIECES.moyenne); else for (var k = 0; k < 2 + s.lampes.length; k++) m.grignoteur(O, l.x + cos(k * 1.7) * 20, l.z - 8 + sin(k * 1.7) * 20); } });
      L2.sort(function (a, b) { return a[0] - b[0]; }); for (i = 0; i < 2; i++) { var q = L2[i], li = this.pl[i]; li.intensity = q && q[0] < 120 ? 60 : 0; if (q) li.position.set(q[1].x, q[1].g.position.y + 7.5, q[1].z); }
      if (O.dist(L.grotte.x, L.grotte.z) < 44) { var lg = this.pl[0]; lg.color.setHex(0xb0a0ff); lg.intensity = 45; lg.position.set(L.grotte.x, 50, L.grotte.z); } else this.pl[0].color.setHex(0xffe2a0);
      // les foreuses
      if (est('foreuses')) FOREUSES.forEach(function (q, i) { var d = O.dist(q[0], q[1]), e = m.fo[i]; if (s.foreuses.indexOf(i) >= 0) return; if (d > 170) { if (e && !e.dead) { e.die(true); m.fo[i] = null; } return; } if (e && !e.dead) return; var mo = modeleForeuse(O.K);
        m.fo[i] = O.ennemi({ type: 'foreuse-geante', nom: 'Foreuse géante', hp: REG.FOREUSE_PV, w: 2.4, h: 8, aggro: 0, modele: mo, x: q[0], y: sol(q[0], q[1]), z: q[1], update: function (e, dt, j) { mo.userData.foret.rotation.y += dt * 7; mo.userData.foret.position.y = sin(e.t * 3) * .5 - .6; if (Math.random() < dt * 9) puff(e.pos.x, e.pos.y + .3, e.pos.z, { n: 1, color: 0x9a9aa4, size: 1, grow: 2, life: 1.4, rise: 1, spread: 1.6, alpha: .5 }); if (O.dist(e.pos.x, e.pos.z) < 44 && !e.mem.g) { e.mem.g = 1; for (var k = 0; k < 3; k++) m.robot(O, e.pos.x + cos(k * 2.1) * 10, e.pos.z + sin(k * 2.1) * 10); O.toast('🤖 Des robots gardent la foreuse !', '#ff8a8a', true); } },
          mort: function (e) { if (s.foreuses.indexOf(i) < 0) s.foreuses.push(i); m.fo[i] = null; O.game.effects.explosion(e.pos.clone(), 8, {}); O.game.effects.addShake(1); O.son('bigExplode'); O.toast('💥 Foreuse cassée ! ' + s.foreuses.length + ' / 4', '#9dff8a', true); O.sauver(); if (s.foreuses.length === 4) fini('foreuses', 'PLUS UN BRUIT !', '🤖 Les 4 foreuses sont en miettes', REG.PIECES.grosse); } }); });
      if (!this.vague && !this.pluie) this.en = this.en.filter(function (e) { if (e.dead) return false; if (hyp(e.pos.x - p.x, e.pos.z - p.z) > 120) { e.die(true); return false; } return true; });
    },

    // ---------- Grignotrou ----------
    majBoss: function (dt, O) {
      var m = this, d = O.dist(L.nid.x, L.nid.z), f = E().film;
      if (est('fromage') && this.s.meules.length === 3 && d < 30 && !this.cine) { this.cine = 1; O.game.player.vehicle && O.game.vehicles.exit(true); var te = modeleTete(O.K), se = [], i, pr = MEULES.map(function (q, i) { var g = modeleMeule(O.K); g.position.set(L.nid.x - 2 + i * 2, 30, L.nid.z); m.G.add(g); return g; }); this.G.add(te); for (i = 1; i < 9; i++) { var s1 = modeleSeg(O.K, 2.5 - i * .14, i); this.G.add(s1); se.push(s1); }
        function pose(k) { var a = .08 + k * 1.05; [te].concat(se).forEach(function (q, i) { var u = a - i * .17; q.position.set(L.nid.x, 30 - 8 + sin(max(-.6, min(PI, u * 2.2))) * 17, L.nid.z - 20 + u * 15); q.visible = u > -.3; }); te.rotation.set(-cos(min(PI, a * 2.2)) * .9, PI, 0); }
        return E().cinema(O, [{ d: 3.6, txt: 'Le sol tremble...', debut: function () { O.son('roar', { pitch: .5 }); }, cam: function (k, cam) { f.vers(cam, L.nid.x + 13, 32.5, L.nid.z + 15, L.nid.x, 31, L.nid.z - 6, 60); }, maj: function (k, t) { te.visible = false; se.forEach(function (q) { q.visible = false; }); if (O.game.effects.shake < .5) O.game.effects.addShake(.2); puff(L.nid.x + sin(t * 9) * 4, 30.4, L.nid.z - 12 + k * 6, { n: 2, color: 0xa8a8b2, size: 1.4, grow: 2.4, life: 1.2, rise: 1.6, spread: 2, alpha: .6 }); } },
          { d: 3.4, txt: 'GRIGNOTROU !', debut: function () { te.visible = true; f.fx('onde', [L.nid.x, 30.2, L.nid.z - 6], { couleur: 0xff8ac0, rayon: 30, duree: 1.6 }); f.fx('debris', [L.nid.x, 31, L.nid.z - 6], {}); f.coup({ zoom: 1, aberr: 1, vig: .5 }, 1.2); O.son('roar', { pitch: .35 }); O.game.effects.addShake(1); }, cam: function (k, cam) { f.vers(cam, L.nid.x + 20, 34, L.nid.z + 16, te.position.x, max(33, te.position.y), te.position.z, 70); }, maj: function (k) { pose(f.doux(k)); if (k > .85) pr.forEach(function (g) { g.visible = false; }); } }],
          function () { m.cine = 0; [te].concat(se, pr).forEach(function (q) { m.G.remove(q); }); if (est('fromage')) { m.s.etape++; O.sync(); O.sauver(); } O.popup({ title: 'GRIGNOTROU', text: '🪱 Le ver qui mange la Lune !', sub: 'Regarde la poussière : il sort toujours là. Écarte-toi, puis vise la tête !', color: '#ff8ad0', legendary: true }); }); }
      if (!est('boss')) { if (this.boss) { this.boss = null; O.K.emit('hud:boss', { hide: true }); } return; }
      if (d > 110) { if (this.boss) { this.retirerBoss(O); } return; } if (this.boss || d > 60) return; this.creerBoss(O);
    },
    retirerBoss: function (O) { var b = this.boss; this.boss = null; if (b && !b.dead) b.die(true); if (b) b.mem.seg.forEach(function (q) { b.d.m.G.remove(q); }); O.game.enemies.boss = null; O.K.emit('hud:boss', { hide: true }); },
    creerBoss: function (O) {
      var K = O.K, m = this, seg = [], i, tete = modeleTete(K), H = []; for (i = 1; i < 10; i++) { var q = modeleSeg(K, 2.5 - i * .15, i); this.G.add(q); seg.push(q); }
      function cible(j, e) { var a = Math.random() * 6.28, x = j.pos.x + cos(a) * 11, z = j.pos.z + sin(a) * 11, dx = x - L.nid.x, dz = z - L.nid.z, l = hyp(dx, dz); if (l > 34) { x = L.nid.x + dx / l * 34; z = L.nid.z + dz / l * 34; } var b = a + PI + (Math.random() - .5), X = x + cos(b) * 26, Z = z + sin(b) * 26; dx = X - L.nid.x; dz = Z - L.nid.z; l = hyp(dx, dz); if (l > 36) { X = L.nid.x + dx / l * 36; Z = L.nid.z + dz / l * 36; } e.mem.a = [x, z]; e.mem.b = [X, Z]; }
      this.boss = O.ennemi({ type: 'grignotrou', nom: 'Grignotrou', boss: true, hp: REG.BOSS_PV, w: 2.6, h: 5, aggro: 90, modele: tete, x: L.nid.x, y: 10, z: L.nid.z, m: this,
        update: function (e, dt, j) {
          var q = e.mem, rage = e.hp < e.hpMax * .5; if (!q.st) { q.st = 'sous'; q.T = 1.6; q.seg = seg; cible(j, e); } q.T -= dt;
          if (q.st === 'sous') { e.untargetable = true; e.pos.set(q.a[0], 12, q.a[1]); H.length = 0; if (Math.random() < dt * 40) { var a = Math.random() * 6.28; puff(q.a[0] + cos(a) * 2.6, 30.3, q.a[1] + sin(a) * 2.6, { n: 1, color: 0xc8a8b8, size: 1.2, grow: 2.2, life: .9, rise: 2.4, spread: .8, alpha: .7 }); } if (!q.r) { q.r = 1; O.game.effects.ring && O.game.effects.ring(m.v.set(q.a[0], 30.3, q.a[1]).clone(), 0xff5a8a, 4, q.T); son(70, q.T, .4, 'sawtooth'); } seg.forEach(function (g) { g.visible = false; }); if (q.T <= 0) { q.st = 'saut'; q.D = q.T = rage ? 2.5 : 3.1; q.cr = 0; O.son('roar', { pitch: rage ? .75 : .6, vol: .7 }); O.game.effects.addShake(.5); O.game.effects.burst && O.game.effects.burst(m.v.set(q.a[0], 31, q.a[1]).clone(), [0xb8b8c0, 0x8a8a94], 40, 9, 1.2, .5); } }
          else { e.untargetable = false; var k = 1 - max(0, q.T) / q.D, y = 25 + sin(k * PI) * 16, ox = e.pos.x, oy = e.pos.y, oz = e.pos.z; e.pos.set(q.a[0] + (q.b[0] - q.a[0]) * k, y, q.a[1] + (q.b[1] - q.a[1]) * k); var dx = q.b[0] - q.a[0], dz = q.b[1] - q.a[1]; e.model.rotation.set(Math.atan2(cos(k * PI) * 16 * PI, hyp(dx, dz)), Math.atan2(-dx, -dz), 0, 'YXZ'); H.unshift([e.pos.x, e.pos.y, e.pos.z]);
            var n = 0, ac = 0, w = 0; for (var i = 1; i < H.length && w < seg.length; i++) { ac += hyp(H[i][0] - H[i - 1][0], H[i][1] - H[i - 1][1], H[i][2] - H[i - 1][2]); while (w < seg.length && ac >= (w + 1) * 3) { seg[w].position.set(H[i][0], H[i][1], H[i][2]); seg[w].visible = true; seg[w].lookAt(H[i - 1][0], H[i - 1][1], H[i - 1][2]); w++; } } void n; void ox; void oy; void oz;
            q.hT = (q.hT || 0) - dt; if (q.hT <= 0) { var t = hyp(j.pos.x - e.pos.x, j.pos.y + 1 - e.pos.y - 1, j.pos.z - e.pos.z) < 3.4; if (t) { q.hT = 1.2; j.hurt(10, e.pos); O.son('chomp'); } }
            if (k > .4 && !q.cr) { q.cr = 1; for (var c = -1; c <= 1; c++) { var px = j.pos.x - e.pos.x, pz = j.pos.z - e.pos.z, py = j.pos.y + 1 - e.pos.y, an = c * .3; O.tir({ x: e.pos.x, y: e.pos.y, z: e.pos.z, dx: px * cos(an) - pz * sin(an), dy: py, dz: pz * cos(an) + px * sin(an), vitesse: 15, dmg: 8, ennemi: true, taille: .45, couleur: 0x9a8a9a, vie: 4 }); } }
            if (q.T <= 0) { q.st = 'sous'; q.T = rage ? 1.1 : 1.7; q.r = 0; O.game.effects.addShake(.6); O.son('slam', { vol: .7 }); puff(q.b[0], 31, q.b[1], { n: 14, color: 0xb0b0ba, size: 2, grow: 3, life: 1.6, rise: 2, spread: 3, alpha: .6 }); q.n = (q.n || 0) + 1; if (rage && q.n % 3 === 0 && m.en.length < 3) { m.grignoteur(O, L.nid.x + 20, L.nid.z); m.grignoteur(O, L.nid.x - 20, L.nid.z); } cible(j, e); } }
          O.K.emit('hud:boss', { hp: max(0, e.hp), max: e.hpMax, name: '🪱 GRIGNOTROU' });
        },
        touche: function () { son(180, .12, .15, 'square'); },
        mort: function (e) { seg.forEach(function (g) { m.G.remove(g); }); m.boss = null; m.nettoyer(); O.game.enemies.boss = null; O.K.emit('hud:boss', { hide: true }); fini('boss', 'GRIGNOTROU EST K.O. !', '😢 Mais... il pleure ? Il montre sa dent...', REG.PIECES.boss); } });
    },
    majDent: function (dt, O) {
      var m = this, A = this.ami, T = this.amiT, f = E().film; if (!A.visible) return; T.position.y = 2.6 + sin(this.t * 1.6) * .18; T.rotation.z = sin(this.t * (est('dent') ? 3 : 1.2)) * (est('dent') ? .1 : .16);
      if (est('dent')) { if (Math.random() < dt * 5) puff(L.nid.x + (Math.random() < .5 ? -1.2 : 1.6), 33.4, L.nid.z - 5.4, { n: 1, color: 0x7fd0ff, size: .4, grow: .2, life: .9, rise: -2, spread: .2, alpha: .9 }); if (!this.cine && O.pres(L.nid.x, 30, L.nid.z - 3, 7, 4) && O.pressE('tirer sur le morceau de fusée 🦷')) { this.cine = 1; var ec = T.userData.eclat;
        E().cinema(O, [{ d: 3, txt: 'Un, deux... TROIS !', cam: function (k, cam) { f.vers(cam, L.nid.x + 5, 33, L.nid.z + 2, L.nid.x, 32.4, L.nid.z - 6, 52); }, maj: function (k, t) { ec.rotation.x = sin(t * 30) * .2 * k; T.rotation.z = sin(t * 22) * .06 * k; } }, { d: 2.4, txt: 'POP !', debut: function () { O.son('pickup', { pitch: .6 }); O.son('victory', { vol: .6 }); O.eclat(L.nid.x - 1, 32, L.nid.z - 5, [0xffffff, 0xffd34d], 50); }, cam: function (k, cam) { f.vers(cam, L.nid.x + 6, 33, L.nid.z + 4, L.nid.x, 33 + k, L.nid.z - 5, 58); }, maj: function (k, t, dt) { ec.position.y += dt * 9; ec.position.z -= dt * 5; ec.rotation.x += dt * 9; } }, { d: 5, txt: '« Oh... ça ne fait plus mal ! Pardon d\'avoir mangé votre Lune. Je mangeais pour oublier ma dent. »', cam: function (k, cam) { f.vers(cam, L.nid.x - 4 + k * 3, 32.4, L.nid.z + 3, L.nid.x, 32.8, L.nid.z - 6, 50); }, maj: function (k, t) { ec.visible = false; T.rotation.z = sin(t * 4) * .15; T.position.y = 2.7 + abs(sin(t * 5)) * .5; } }], function () { m.cine = 0; ec.position.set(1.2, -1.2, -3); fini('dent', 'GRIGNOTROU EST TON AMI !', '🦷 C\'était le morceau de fusée. Il promet de ne manger que des météorites', REG.PIECES.grosse); }); } }
      else if (O.pres(L.nid.x, 30, L.nid.z - 3, 7, 4) && O.pressE('caresser Grignotrou 🪱')) { O.son('villager', { pitch: .5 }); O.eclat(L.nid.x, 34, L.nid.z - 6, [0xff7ad8, 0xff9ac8], 24); O.toast(['💗 Grignotrou ronronne. Tout le sol vibre.', '🪱 « Une météorite ? Miam, croustillant ! »', '🪱 « Tu montes sur mon dos, un jour ? »'][(this.gk = ((this.gk || 0) + 1) % 3)], '#ff9ae0', true); }
    },
    majFinale: function (dt, O) {
      var m = this, f = E().film, X = DOMES[0].x + .5, Z = DOMES[0].z - 3; this.gros.position.y = 1.14 + (est('rallumer') ? sin(this.t * 4) * .05 : 0); if (this.cine || !est('rallumer') || !O.pres(X, 40, Z, 2.8, 3) || !O.pressE('APPUYER SUR LE GROS BOUTON 🌕')) return; this.cine = 1; O.son('gate', { pitch: .7 });
      E().cinema(O, [{ d: 2.6, txt: 'CLIC !', cam: function (k, cam) { f.vers(cam, X + 3 - k, 43, Z + 4, X, 41, Z, 50); }, maj: function (k) { m.gros.position.y = 1.14 - .16 * min(1, k * 4); } },
        { d: 5, txt: 'La tour s\'allume...', debut: function () { O.son('portal'); f.fx('onde', [TOUR.x, 41, TOUR.z], { couleur: 0xfff0a0, rayon: 60, duree: 3 }); f.fx('colonne', [TOUR.x, 60, TOUR.z], { couleur: 0xfff0a0, rayon: 2.4, haut: 120, duree: 4.6 }); }, cam: function (k, cam) { f.vers(cam, 56, 52 + k * 14, 66, TOUR.x - 10, 60, TOUR.z - 10, 62); }, maj: function (k, t) { m.phare.material.color.setHex(0xfff0a0); m.phare.scale.setScalar(1 + k * 2 + sin(t * 9) * .1); O.palette({ hi: .8 + k * .9, sunI: 2.3 + k * 1.2, fog: 0x2a3566, bottom: 0x3a4a90 }); if (Math.random() < dt * 60) { var a = Math.random() * 6.28; puff(TOUR.x + cos(a) * k * 40, 42 + Math.random() * 26, TOUR.z + sin(a) * k * 40, { n: 1, color: 0xffe8a0, size: .7, grow: .3, life: 1.6, rise: 2, spread: 1, alpha: .9, additive: true }); } } },
        { d: 6, txt: 'Et sur la Terre, tous les enfants lèvent les yeux : la Lune brille à nouveau !', debut: function () { O.son('victory'); f.fx('feux', [0, 46, -10], { duree: 5, rayon: 26, debit: 4 }); }, cam: function (k, cam) { f.vers(cam, -20 + k * 30, 60 + k * 60, 90 + k * 60, 0, 44, -10, 64); }, maj: function (k) { if (Math.random() < dt * 9) { var a = Math.random() * 6.28, r = 10 + Math.random() * 50; O.eclat(cos(a) * r, 60 + Math.random() * 34, sin(a) * r, [[0xffd34d, 0xffffff], [0xff7ad8, 0xffffff], [0x7fe0ff, 0xffffff]][bas(Math.random() * 3)], 40); } } }],
        function () { m.cine = 0; O.palette(null); m.phare.scale.setScalar(1.6); O.medaille('lune-sauvee', 'Sauveur de la Lune', '🌕', 'Rallumer la Lune et devenir l\'ami de Grignotrou'); fini('rallumer', 'TU AS RALLUMÉ LA LUNE !', '🌕 Le Professeur Comète, Zoubi et Grignotrou crient ton nom', REG.PIECES.fin); });
    },

    // ---------- à chaque pas ----------
    update: function (dt, O) {
      var g = O.game, pl = g.player, p = pl.pos, s = this.s, inp = g.input, m = this, i; this.t += dt; E().film.vivre(O, dt); pl.fallY = null;
      var c = g.camera.position; this.terre.position.set(c.x - 190, c.y + 150, c.z - 250); this.terre.rotation.y += dt * .02;
      var vis = pl.model && pl.model.visible && !pl.vehicle && !E().film.actif(); this.casque.visible = !!vis; if (vis) { this.casque.position.set(p.x, p.y + 1.62, p.z); } this.dos.visible = vis && !!s.jet; if (this.dos.visible) { var y = pl.model.rotation.y; this.dos.position.set(p.x + sin(y) * .36, p.y + 1.12, p.z + cos(y) * .36); this.dos.rotation.y = y; }
      // le sac à fusées : saut gardé appuyé en l'air
      if (s.jet && !pl.vehicle && O.I.mode === 'playing' && !E().film.actif()) { var sol0 = pl.onGround || pl.grounded || abs(pl.vel.y) < .01; if (sol0) this.jetF = min(REG.JET, this.jetF + dt * 3); else if (inp.down('Space') && this.jetF > 0 && pl.vel.y < 6.5) { this.jetF -= dt; pl.vel.y = min(6.5, pl.vel.y + 26 * dt); if (Math.random() < dt * 40) puff(this.dos.position.x, p.y + .6, this.dos.position.z, { n: 1, color: Math.random() < .5 ? 0xffb04a : 0xffffff, size: .4, grow: .8, life: .5, rise: -3, spread: .2, alpha: .8 }); this.jS = (this.jS || 0) - dt; if (this.jS <= 0) { this.jS = .16; son(90 + Math.random() * 30, .2, .12, 'sawtooth'); } } }
      if (E().film.actif()) return;
      // le drapeau, les fuites
      if (est('drapeau') && O.pres(L.drapeau.x + .5, 60, L.drapeau.z + .5, 3.4, 3) && O.pressE('planter ton drapeau 🚩')) { O.son('slam'); O.eclat(L.drapeau.x, 63, L.drapeau.z, [0xffd34d, 0x3fb8ff, 0xffffff], 60); fini('drapeau', 'UN PETIT PAS POUR TOI !', '🚩 Ton drapeau flotte sur la Lune... enfin, il ne flotte pas, il n\'y a pas de vent', REG.PIECES.petite); }
      if (est('fuites')) FUITES.forEach(function (q, i) { if (s.fuites.indexOf(i) >= 0) return; if (O.dist(q[0], q[1]) < 60 && Math.random() < dt * 14) { var c = DOMES[i < 2 ? 0 : i - 1], dx = q[0] - c.x, dz = q[1] - c.z, l = hyp(dx, dz); puff(q[0] + dx / l * Math.random() * 2.5, q[2] + Math.random() * .6, q[1] + dz / l * Math.random() * 2.5, { n: 1, color: 0xffffff, size: .5, grow: 1.8, life: .9, rise: .8, spread: .3, alpha: .7 }); } if (O.pres(q[0], 40, q[1], 2.8, 3) && O.pressE('boucher le trou avec du super chewing-gum 🩹')) { s.fuites.push(i); O.son('slam', { pitch: 1.6, vol: .5 }); O.toast('🩹 Trou bouché ! ' + s.fuites.length + ' / 4', '#9dff8a', true); m.sync(O); O.sauver(); if (s.fuites.length === 4) fini('fuites', 'LA BASE RESPIRE !', '💨 Les 4 trous sont bouchés. Bien collé !', REG.PIECES.petite); } });
      if (O.pres(PISTE.x + .5, 40, PISTE.z + .5, 5.4, 4) && !pl.vehicle && O.pressE('rentrer à Cap Choops avec la Flèche 🚀')) this.rentrer(O);
      this.majJardin(dt, O); this.majCourse(dt, O); this.majTresors(dt, O); this.majVillage(dt, O); this.majBebes(dt, O); this.majCristaux(dt, O); this.majMiroirs(dt, O); this.majPluie(dt, O); this.majNoir(dt, O); this.majBoss(dt, O); this.majDent(dt, O); this.majFinale(dt, O);
    },
    rentrer: function (O) {
      var fl = this.fleche, f = E().film; this.cine = 1; E().cinema(O, [{ d: 4, txt: 'Retour à la maison !', debut: function () { O.son('explode', { pitch: .7 }); }, cam: function (k, cam) { f.vers(cam, -26, 44 + k * 4, 62, .5, 44 + k * 50, 30, 64); }, maj: function (k, t) { fl.position.y = 40 + k * k * 70; E().outils.gronde(.6); var a = Math.random() * 6.28; puff(PISTE.x + cos(a) * 4, 40.6, PISTE.z + sin(a) * 4, { n: 2, color: 0xc8c8d0, size: 1.6, grow: 3, life: 1.6, rise: .6, spread: 3, alpha: .6 }); } }], function () { E().outils.gronde(0); M.cine = 0; var q = E().REG; MM.retour({ x: q.X + 16, y: 22.3, z: q.Z - 20, yaw: -1.2 }); });
    }
  });
  function modeleZ(K, c, e) { var g = new K.Group(), z = E().modeles.zoublon(K, c); z.scale.setScalar(e); g.add(z); g.userData = Object.assign({}, z.userData, { height: 2.1 * e }); return g; }

  // la porte : la fusée de Cap Choops (la première fois, on traverse l'espace)
  if (window.MCEspace) E().versLune = function (O, retour) { var d = MM.lire('lune', 'lune'), vol = MM.defs.espace && !(d && d.vu && d.vu.arrive); MM.aller(vol ? 'espace' : 'lune', { retour: retour }); };
  E().lune = { REG: REG, L: L, ETAPES: ETAPES, get M() { return M; }, hauteur: hauteur, anneau: anneau, plateforme: plateforme, FUITES: FUITES, PIECES: PIECES, TRESORS: TRESORS, BEBES: BEBES, LAMPES: LAMPES, FOREUSES: FOREUSES, MEULES: MEULES, MIROIRS: MIROIRS, DOMES: DOMES };
})();
