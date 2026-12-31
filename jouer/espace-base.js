/* MEGA CHOOPS - CAP CHOOPS (décembre 2026) : la fusée géante, le centre spatial et l'arrivée des soucoupes, sur la carte actuelle.
   L'histoire : la Lune s'éteint petit à petit. Le Professeur Comète veut y envoyer une fusée, mais des soucoupes arrivent...
   Les Zoublons ne sont pas méchants : c'est Grignotrou, le ver qui mange la Lune, qu'il faudra aller arrêter là-haut.
   POUR DÉPLACER TOUT LE CENTRE : changer REG.X, REG.Z et REG.ROUTE (le bout de route qui rejoint le monde). Rien d'autre.
   À 2 joueurs : l'avancement (M.s) ne contient que des valeurs qui grandissent, sync() remet le décor d'accord avec lui.
   La Lune (monde à part) se branchera sur MCEspace.versLune(O, retour) : tant qu'elle n'existe pas, la fusée fait un vol d'essai.
   Rangement : 1. réglages  2. chantier (blocs)  3. modèles  4. cinéma  5. la soucoupe à piloter  6. les missions. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC || !OC.module) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round, PI = Math.PI, U = OC.outils, lisse = U.lisse;

  // ---------- 1. réglages ----------
  var REG = {
    X: 372, Z: -138, RAYON: 88,           // le centre et la taille du cap
    ROUTE: [280, -104],                   // là où la route rejoint le monde
    SOUCOUPE_PV: 90, DRONE_PV: 40, DRONES: [5, 7], FOREUR_PV: 650,
    ETOILES: 10, ETOILES_TEMPS: 75, GRAVITE: 5,
    PIECES: { tache: 80, vaches: 200, zoubi: 150, garde: 250, enclos: 200, vol: 500 }
  };
  var CX = REG.X, CZ = REG.Z, Y = 22;
  var PAD = { u: 40, w: -30, y: 25 }, FUS = { y: 29 }, HAUT = 66;     // la fusée : pied à y = 29, porte de la capsule à y = 66
  var TOUR = { u: 40, w: -42 };
  var HANG = { u: -30, w: -30, d: 14, h: 45 };
  var CTRL = { u: -8, w: 14 }, ENTR = { u: -46, w: 38 }, DEPOT = { u: 46, w: 18 };
  var OREILLES = [[8, 50], [24, 44], [38, 34]], ENCLOS = { u: -16, w: 56, r: 7 }, CRASH = { u: 14, w: 66 };
  var VANNES = [[-6, 0, 0xff5a5a, 'rouge'], [-2, 0, 0xffd34d, 'jaune'], [2, 0, 0x5fd06a, 'verte'], [6, 0, 0x3fb8ff, 'bleue']];
  var SOUC = [[-62, 8, 15], [-34, 62, 16], [14, 24, 15], [64, 0, 16], [4, -62, 17]];              // les 5 soucoupes voleuses (x, z, hauteur)
  var CELLULES = [[PAD.u, PAD.w + 9, 22], [-60, 56, null], [HANG.u, HANG.w - 3, 22]];              // tunnel des flammes, plage, fond du hangar
  var VACHES = [[HANG.u, HANG.w, Y + HANG.h + 1], [PAD.u + 13, PAD.w - 13, 25], [62, 40, null], [-58, 2, null]];   // où elles sont retombées
  var COUL = [0xff5a5a, 0xffd34d, 0x5fd06a, 0x3fb8ff], NOTES = [262, 330, 392, 523];
  function X(u) { return CX + u; } function Z(w) { return CZ + w; }

  OC.lieu({ id: 'cap', nom: 'Cap Choops', x: CX, z: CZ, terre: { r: REG.RAYON, h: 22 } });
  var ES = window.MCEspace = { REG: REG, versLune: null, M: null, cinema: null };

  // ---------- 2. le chantier ----------
  OC.chantier(function (C) {
    var v = C.v, W = C.W, B = C.boite, R = REG.RAYON, u, w, y, i, rnd = C.hasard(1969);
    C.poser(CX - R - 8, CZ - R - 8, CX + R + 8, CZ + R + 8);
    function b(u0, y0, w0, u1, y1, w1, id) { B(X(u0), y0, Z(w0), X(u1), y1, Z(w1), id); }
    function s(u, y, w, id) { C.set(X(u), y, Z(w), id); }
    // aplanir : plat au milieu, les falaises gardées seulement tout au bord
    for (u = -R; u <= R; u++) for (w = -R; w <= R; w++) {
      var d = hyp(u, w); if (d > R - 2 || C.type(X(u), Z(w)) !== 2) continue;
      var h = C.fond(X(u), Z(w)), k = d < 76 ? 22 : 22 + bas((d - 76) * .8); if (h > k) for (y = k; y <= h; y++) s(u, y, w, 0);
      if (h >= k) { s(u, k - 1, w, d > 80 ? v.SAND : v.GRASS); if (h === k || d < 76) s(u, k, w, d < 74 && rnd() > .82 ? (rnd() > .9 ? v.FLOWER_Y : v.TUFT) : 0); }
    }
    // une route de l'entrée jusqu'à la place, avec un pont au-dessus de l'eau
    function route(x0, z0, x1, z1, l) {
      var n = rond(hyp(x1 - x0, z1 - z0) * 1.6), dx = (x1 - x0) / n, dz = (z1 - z0) / n, q = hyp(dx, dz), nx = -dz / q, nz = dx / q;
      for (var i = 0; i <= n; i++) for (var j = -l; j <= l; j += .5) {
        var x = rond(x0 + dx * i + nx * j), z = rond(z0 + dz * i + nz * j), r = abs(j);
        C.set(x, 21, z, r > l - .6 ? v.CONCRETE : v.ROAD); for (var y = 22; y < 27; y++) if (C.get(x, y, z)) C.set(x, y, z, 0);
        if (!C.get(x, 20, z)) C.set(x, 20, z, v.CONCRETE);
        if (i % 14 === 0 && r > l - .6) { C.set(x, 22, z, v.STONE); if (i % 28 === 0) { C.set(x, 23, z, v.IRON); C.set(x, 24, z, v.IRON); C.set(x, 25, z, v.LAMP); } for (y = 19; y > 3 && !C.get(x, y, z); y--) C.set(x, y, z, v.CONCRETE); }
      }
    }
    route(REG.ROUTE[0], REG.ROUTE[1], X(-40), Z(4), 4); route(X(-40), Z(4), X(-6), Z(4), 4);
    // la grande place ronde
    for (u = -14; u <= 14; u++) for (w = -14; w <= 14; w++) { d = hyp(u, w); if (d < 13) { s(u, 21, w, d > 11.6 ? v.MARBLE : (u + w & 1) ? v.CONCRETE : v.GRAVEL); s(u, 22, w, 0); } }
    // la voie du Gros Escargot : du hangar au pas de tir
    b(HANG.u - 10, 21, -35, PAD.u - 17, 21, -25, v.GRAVEL); b(HANG.u - 10, 21, -33, PAD.u - 17, 21, -32, v.CONCRETE); b(HANG.u - 10, 21, -28, PAD.u - 17, 21, -27, v.CONCRETE);
    b(HANG.u + 15, 22, -36, PAD.u - 18, 26, -24, 0);
    // ---- le pas de tir : un socle de béton de 3 blocs, un tunnel pour les flammes ----
    var p = PAD.u, q = PAD.w;
    b(p - 17, 21, q - 17, p + 17, 24, q + 17, v.CONCRETE); for (i = -17; i <= 17; i++) { s(p + i, 24, q + 17, i & 1 ? v.GOLD && v.LINE : v.OBSIDIAN); s(p + i, 24, q - 17, i & 1 ? v.LINE : v.OBSIDIAN); s(p + 17, 24, q + i, i & 1 ? v.LINE : v.OBSIDIAN); }
    for (i = 0; i < 3; i++) b(p - 20 + i, 22 + i, q - 5, p - 18, 22 + i, q + 5, v.CONCRETE);                   // la rampe
    for (i = 0; i < 3; i++) b(p - 20 + i, 22, q + 9, p - 20 + i, 22 + i, q + 12, v.STONE);                      // un escalier à pied
    C.vide(X(p - 3), 22, Z(q - 3), X(p + 3), 28, Z(q + 3)); C.vide(X(p - 3), 22, Z(q - 3), X(p + 3), 24, Z(q + 18)); b(p - 3, 21, q - 3, p + 3, 21, q + 20, v.OBSIDIAN);
    b(p - 5, 25, q - 5, p + 5, 28, q + 5, v.IRON); b(p - 3, 25, q - 3, p + 3, 28, q + 3, 0); [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(function (c) { s(p + c[0], 29, q + c[1], v.LAMP); });
    b(p - 4, 25, q + 5, p + 4, 27, q + 5, 0); b(p - 5, 25, q - 2, p - 5, 27, q + 2, 0); b(p + 5, 25, q - 2, p + 5, 27, q + 2, 0);   // les pieds seulement
    // ---- la tour de lancement ----
    var tu = TOUR.u, tw = TOUR.w;
    for (y = 25; y <= HAUT + 6; y++) {
      [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(function (c) { s(tu + c[0], y, tw + c[1], v.IRON); });
      if ((y - 25) % 7 === 6) { for (i = -2; i <= 2; i++) { s(tu + i, y, tw - 3, v.IRON); s(tu - 3, y, tw + i, v.IRON); s(tu + 3, y, tw + i, v.IRON); if (y < HAUT - 2) s(tu + i, y, tw + 3, v.IRON); } s(tu - 3, y + 1, tw - 3, v.LAMP); s(tu + 3, y + 1, tw - 3, v.LAMP); }
    }
    b(tu - 3, HAUT - 1, tw - 3, tu + 3, HAUT - 1, tw + 3, v.CONCRETE); b(tu - 2, HAUT, tw - 3, tu + 2, HAUT, tw - 3, v.IRON); b(tu - 3, HAUT, tw - 2, tu - 3, HAUT, tw + 2, v.IRON); b(tu + 3, HAUT, tw - 2, tu + 3, HAUT, tw + 2, v.IRON);
    b(tu - 3, HAUT + 6, tw - 3, tu + 3, HAUT + 6, tw + 3, v.IRON);
    // ---- le hangar géant ----
    var hu = HANG.u, hw = HANG.w, hd = HANG.d, ht = Y + HANG.h;
    b(hu - hd, 21, hw - hd, hu + hd, 21, hw + hd, v.CONCRETE); b(hu - hd, 22, hw - hd, hu + hd, ht, hw + hd, v.MARBLE);
    C.vide(X(hu - hd + 1), 22, Z(hw - hd + 1), X(hu + hd - 1), ht - 1, Z(hw + hd - 1)); b(hu + hd, 22, hw - 7, hu + hd, ht - 6, hw + 7, 0);
    for (y = 28; y < ht - 2; y += 9) for (i = -10; i <= 10; i += 5) { b(hu + i - 1, y, hw + hd, hu + i + 1, y + 3, hw + hd, v.WINDOW); b(hu + i - 1, y, hw - hd, hu + i + 1, y + 3, hw - hd, v.WINDOW); }
    for (y = 22; y <= ht; y++) [[-hd, -hd], [hd, -hd], [-hd, hd], [hd, hd], [hd, -8], [hd, 8]].forEach(function (c) { s(hu + c[0], y, hw + c[1], v.OBSIDIAN); });
    [30, 40, 50].forEach(function (y) { b(hu - hd + 1, y, hw - hd + 1, hu - hd + 4, y, hw + hd - 1, v.IRON); for (var i = -12; i <= 12; i += 6) s(hu - hd + 1, y + 1, hw + i, v.LAMP); });
    for (i = 0; i < 8; i++) b(hu - hd + 1 + (i > 3 ? 0 : 0), 22, hw - hd + 1 + i, hu - hd + 3, 22 + i, hw - hd + 1 + i, v.IRON);   // un escalier jusqu'à la première passerelle
    b(hu - hd + 1, 30, hw - hd + 1, hu - hd + 3, 30, hw - hd + 7, 0);
    [[8, -11], [10, -11], [9, -9], [6, 11], [8, 11], [-2, 11], [-4, 11], [-3, 10]].forEach(function (c, i) { b(hu + c[0], 22, hw + c[1], hu + c[0], 22 + i % 2, hw + c[1], v.PLANKS); });
    for (i = -9; i <= 9; i += 6) s(hu + i, ht - 1, hw, v.LAMP);
    // ---- la salle de contrôle ----
    var cu = CTRL.u, cw = CTRL.w + 6;
    C.salle(X(cu - 10), 22, Z(cw - 5), X(cu + 10), 27, Z(cw + 5), v.CONCRETE, v.PLANKS, v.MARBLE);
    b(cu - 9, 23, cw - 6, cu + 9, 26, cw - 6, v.WINDOW); b(cu - 1, 22, cw - 6, cu + 1, 24, cw - 6, 0); b(cu + 11, 23, cw - 4, cu + 11, 26, cw + 4, v.WINDOW);
    b(cu - 8, 27, cw, cu - 8, 27, cw, v.LAMP); b(cu + 8, 27, cw, cu + 8, 27, cw, v.LAMP); b(cu, 27, cw + 3, cu, 27, cw + 3, v.LAMP); b(cu - 11, 28, cw - 7, cu + 11, 28, cw - 7, v.IRON);
    // ---- la salle sans poids ----
    var eu = ENTR.u, ew = ENTR.w;
    C.salle(X(eu - 8), 22, Z(ew - 8), X(eu + 8), 33, Z(ew + 8), v.WINDOW, v.MARBLE, v.MARBLE);
    [[-9, -9], [9, -9], [-9, 9], [9, 9]].forEach(function (c) { b(eu + c[0], 22, ew + c[1], eu + c[0], 34, ew + c[1], v.IRON); }); b(eu + 9, 22, ew - 1, eu + 9, 24, ew + 1, 0);
    [[-5, 24, -5], [5, 27, 4], [-4, 29, 5], [4, 25, -4]].forEach(function (c) { b(eu + c[0] - 1, c[1], ew + c[2] - 1, eu + c[0] + 1, c[1], ew + c[2] + 1, v.ICE); });
    // ---- les socles des antennes, le dépôt de carburant, l'enclos, les palmiers ----
    OREILLES.forEach(function (o) { b(o[0] - 2, 21, o[1] - 2, o[0] + 2, 22, o[1] + 2, v.CONCRETE); });
    b(DEPOT.u - 10, 21, DEPOT.w - 8, DEPOT.u + 10, 21, DEPOT.w + 5, v.CONCRETE);
    for (i = 0; i < 40; i++) { var a = i / 40 * 2 * PI, fu = rond(ENCLOS.u + cos(a) * ENCLOS.r), fw = rond(ENCLOS.w + sin(a) * ENCLOS.r); if (abs(a - 4.71) > .25) { s(fu, 21, fw, v.GRASS); s(fu, 22, fw, v.WOOD); } }
    function palmier(u, w) {
      var x = X(u), z = Z(w); if (C.type(x, z) !== 2) return; var y = C.dessus(x, z, 40, 10), h = 6 + bas(rnd() * 3); if (y !== 22) return;
      for (var i = 0; i < h; i++) C.set(x, y + i, z, v.WOOD); y += h; C.set(x, y, z, v.JLEAVES);
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { C.set(x + d[0], y, z + d[1], v.JLEAVES); C.set(x + d[0] * 2, y, z + d[1] * 2, v.JLEAVES); C.set(x + d[0] * 3, y - 1, z + d[1] * 3, v.JLEAVES); C.set(x + d[0] + d[1], y, z + d[1] - d[0], v.JLEAVES); });
    }
    [[-18, -8], [18, 6], [-20, 10], [16, -10], [-66, 20], [-60, -14], [-64, -30], [-28, 40], [-24, 72], [2, 38], [58, 38], [66, 14], [30, 58], [68, -14], [-52, 60], [-70, 2], [20, 14], [-30, 18], [-6, -52], [10, -48], [-54, -52]].forEach(function (c) { palmier(c[0], c[1]); });
  }, 40);

  // ---------- 3. les modèles ----------
  var mats = {};
  function mat(K, c, e) { var k = c + '/' + (e || 0); return mats[k] || (mats[k] = new K.Lambert({ color: c, emissive: e ? c : 0, emissiveIntensity: e || 0 })); }
  function cyl(K, g, rh, rb, h, x, y, z, c, n, e) { var m = new K.Mesh(new K.Cyl(rh, rb, h, n || 20), typeof c === 'number' ? mat(K, c, e) : c); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }
  function toile(K, w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new K.CanvasTex(c); t.colorSpace = 'srgb'; t.cv = c; return t; }
  // la peau de la fusée : plaques, rivets, damier, nom
  function peau(K) {
    return toile(K, 1024, 1024, function (c, w, h) {
      c.fillStyle = '#f3f5f8'; c.fillRect(0, 0, w, h); var r = U.hasard(5), i, j;
      for (j = 0; j < 16; j++) for (i = 0; i < 16; i++) { c.fillStyle = 'rgba(70,90,120,' + (.02 + r() * .07) + ')'; c.fillRect(i * 64, j * 64, 64, 64); }
      c.strokeStyle = 'rgba(60,70,90,.35)'; c.lineWidth = 2; for (i = 0; i <= 16; i++) { c.beginPath(); c.moveTo(0, i * 64); c.lineTo(w, i * 64); c.stroke(); if (i % 2 === 0) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, h); c.stroke(); } }
      c.fillStyle = 'rgba(50,60,80,.4)'; for (j = 0; j < 16; j++) for (i = 0; i < 64; i++) c.fillRect(i * 16 + 6, j * 64 + 5, 3, 3);
      for (i = 0; i < 16; i++) for (j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#1b2233' : '#f3f5f8'; c.fillRect(i * 64, 20 + j * 46, 64, 46); }
      c.fillStyle = '#ff6a2a'; c.fillRect(0, 130, w, 34); c.fillStyle = '#ffd34d'; c.fillRect(0, 164, w, 12); c.fillStyle = '#ff6a2a'; c.fillRect(0, 930, w, 60);
      c.textAlign = 'center'; c.textBaseline = 'middle'; for (i = 0; i < 2; i++) { c.save(); c.translate(256 + i * 512, 560); c.rotate(-PI / 2); c.fillStyle = '#16305e'; c.font = '900 118px "Lilita One",Nunito,sans-serif'; c.fillText('MEGA CHOOPS', 0, 0); c.restore(); }
      c.fillStyle = 'rgba(40,30,30,.10)'; for (i = 0; i < 40; i++) c.fillRect(r() * w, 700 + r() * 200, 3 + r() * 5, 120);
    });
  }
  function modeleFusee(K) {
    var g = new K.Group(), P = new K.Lambert({ map: peau(K) }), G = 0x39414f, i, a, corps = new K.Group(), haut = new K.Group(), caps = new K.Group(); g.add(corps); g.add(haut); haut.add(caps);
    cyl(K, corps, 3.2, 3.2, 24, 0, 14, 0, P, 32); cyl(K, corps, 3.3, 3.3, .5, 0, 26.1, 0, G, 32); cyl(K, corps, 2.4, 3.2, 2.2, 0, 27.4, 0, 0x1b2233, 32);
    cyl(K, haut, 2.4, 2.4, 6.6, 0, 31.8, 0, 0xf3f5f8, 28); cyl(K, haut, 2.45, 2.45, .5, 0, 29.4, 0, 0xff6a2a, 28); cyl(K, haut, 2.45, 2.45, .3, 0, 34.4, 0, 0xffd34d, 28); cyl(K, haut, 2.46, 2.46, 1, 0, 32, 0, 0x1b2233, 28);
    // les moteurs
    [[0, 0], [1.7, 0], [-1.7, 0], [0, 1.7], [0, -1.7]].forEach(function (q) { cyl(K, corps, .45, 1, 1.9, q[0], 1.1, q[1], 0x555f70, 14); cyl(K, corps, .8, .8, .1, q[0], .14, q[1], 0xffa040, 14, .5); });
    // 4 propulseurs en croix, à 45 degrés
    for (i = 0; i < 4; i++) {
      a = PI / 4 + i * PI / 2; var x = cos(a) * 4.6, z = sin(a) * 4.6, b = new K.Group(); b.position.set(x, 0, z); corps.add(b);
      cyl(K, b, 1.4, 1.4, 15, 0, 9.4, 0, 0xf3f5f8, 20); cyl(K, b, .12, 1.4, 3.4, 0, 18.6, 0, 0xff6a2a, 20); cyl(K, b, 1.45, 1.45, .7, 0, 15.6, 0, 0x1b2233, 20); cyl(K, b, 1.45, 1.45, .5, 0, 5, 0, 0xff6a2a, 20); cyl(K, b, .7, 1.25, 1.7, 0, 1.1, 0, 0x555f70, 16);
      var ail = new K.Mesh(new K.Box(2, 4.4, .24), mat(K, 0xff6a2a)); ail.position.set(cos(a) * 2, 3.6, sin(a) * 2); ail.rotation.y = -a; b.add(ail);
      var att = new K.Mesh(new K.Box(1, .4, .4), mat(K, G)); [7, 14].forEach(function (y) { var m = att.clone(); m.position.set(-cos(a) * 1.5, y, -sin(a) * 1.5); m.rotation.y = -a; b.add(m); });
    }
    // la capsule : cône, hublots, porte au nord (vers la tour), tour de sauvetage
    cyl(K, caps, 2.45, 2.45, .4, 0, 35.3, 0, G, 28); cyl(K, caps, 1.1, 2.4, 4, 0, 37.4, 0, 0xe4e8ee, 28); cyl(K, caps, .5, 1.1, .7, 0, 39.7, 0, 0xff6a2a, 20); cyl(K, caps, .1, .1, 3.4, 0, 41.6, 0, 0xc83a2a, 8); cyl(K, caps, .05, .35, 1.2, 0, 43.8, 0, 0xc83a2a, 12);
    [[1, 0], [-1, 0], [0, 1]].forEach(function (q) { var h = new K.Mesh(new K.Sphere(.52, 12, 10), mat(K, 0x7fe0ff, .6)); h.scale.set(q[0] ? .4 : 1, 1, q[1] ? .4 : 1); h.position.set(q[0] * 1.72, 37.6, q[1] * 1.72); caps.add(h); });
    K.Ln(caps, [[1.5, 2.1, .3, 0, 37.2, -1.86, 0x39414f], [1.16, 1.8, .34, 0, 37.2, -1.9, 0xffd34d], [.6, .5, .36, 0, 37.6, -1.92, 0x7fe0ff]]);
    // les flammes
    var fl = new K.Group(); g.add(fl); fl.visible = false;
    [[2.6, 15, 0xff7a1a, .5], [1.7, 11, 0xffd34d, .7], [.9, 7, 0xffffff, .95]].forEach(function (f) { var ge = new K.Cone(f[0], f[1], 18, 1, true); ge.rotateX(PI); ge.translate(0, -f[1] / 2, 0); var m = new K.Mesh(ge, new K.Basic({ color: f[2], transparent: true, opacity: f[3], blending: 2, depthWrite: false, fog: false, side: 2 })); fl.add(m); for (var i = 0; i < 4; i++) { var n = m.clone(), a = PI / 4 + i * PI / 2; n.scale.setScalar(.5); n.position.set(cos(a) * 4.6, .3, sin(a) * 4.6); n.userData.e = .5; fl.add(n); } });
    g.userData = { corps: corps, haut: haut, caps: caps, flammes: fl }; return g;
  }
  // une soucoupe : coque en deux cônes, anneau de lumières qui tourne, dôme avec le pilote, rayon
  function modeleSoucoupe(K, c1) {
    var g = new K.Group(), co = c1 || 0x8f9bb3, tourne = new K.Group(), i, a;
    cyl(K, g, 1.5, 3.4, .8, 0, .75, 0, co, 28); cyl(K, g, 3.4, 1.5, .7, 0, 0, 0, 0x5b6580, 28); cyl(K, g, 3.55, 3.55, .16, 0, .34, 0, 0xd5dcea, 32); cyl(K, g, 1.2, .8, .3, 0, -.45, 0, 0x9dff8a, 20, .9);
    for (i = 0; i < 10; i++) { a = i / 10 * 2 * PI; var l = new K.Mesh(new K.Sphere(.2, 8, 6), mat(K, [0x9dff8a, 0xff7ad8, 0x7fe0ff][i % 3], 1.4)); l.position.set(cos(a) * 3.2, .56, sin(a) * 3.2); tourne.add(l); } g.add(tourne);
    var dome = new K.Mesh(new K.Sphere(1.45, 20, 12, 0, 2 * PI, 0, PI / 2), new K.Phong({ color: 0x9fffe0, transparent: true, opacity: .35, shininess: 100, depthWrite: false })); dome.position.y = 1.1; g.add(dome);
    var pil = modeleZoublon(K, 0x7ddc5a); pil.scale.setScalar(.62); pil.position.y = .85; g.add(pil);
    var ge = new K.Cyl(.9, 2.6, 1, 22, 1, true); ge.translate(0, -.5, 0); var ray = new K.Mesh(ge, new K.Basic({ color: 0x9dff8a, transparent: true, opacity: .26, side: 2, depthWrite: false, blending: 2 })); ray.position.y = -.6; ray.scale.y = 14; g.add(ray);
    g.userData = { tourne: tourne, rayon: ray, pilote: pil, dome: dome }; return g;
  }
  // un Zoublon : petit, tout rond, trois yeux, deux antennes, un sourire
  function modeleZoublon(K, c) {
    var g = new K.Group(), r = new K.Group(), f = new K.Couleur(c).multiplyScalar(.72).getHex(); g.add(r);
    var corps = K.Ln(r, [[.56, .56, .46, 0, .55, 0, 0x6a4bd0], [.6, .1, .5, 0, .36, 0, 0xffd34d], [.2, .2, .06, 0, .62, -.24, 0x9dff8a]]);
    var lL = K.Ln(r, [[.18, .3, .2, 0, -.14, 0, c], [.24, .1, .3, 0, -.27, -.04, f]], -.15, .32, 0), lR = K.Ln(r, [[.18, .3, .2, 0, -.14, 0, c], [.24, .1, .3, 0, -.27, -.04, f]], .15, .32, 0);
    var bL = K.Ln(r, [[.13, .46, .14, 0, -.2, 0, c], [.2, .14, .2, 0, -.46, 0, f]], -.38, .78, 0), bR = K.Ln(r, [[.13, .46, .14, 0, -.2, 0, c], [.2, .14, .2, 0, -.46, 0, f]], .38, .78, 0);
    var te = K.Ln(r, [[.96, .62, .72, 0, .32, 0, c], [.78, .18, .6, 0, .7, 0, c], [.7, .14, .56, 0, -.02, 0, f], [.06, .34, .06, -.26, .94, 0, f], [.06, .34, .06, .26, .94, 0, f], [.17, .17, .17, -.26, 1.16, 0, 0xff7ad8], [.17, .17, .17, .26, 1.16, 0, 0xff7ad8],
      [.26, .3, .04, -.29, .36, -.37, 0xffffff], [.26, .3, .04, .29, .36, -.37, 0xffffff], [.24, .28, .04, 0, .46, -.37, 0xffffff], [.13, .18, .04, -.27, .34, -.4, 0x14101c], [.13, .18, .04, .27, .34, -.4, 0x14101c], [.13, .17, .04, 0, .44, -.4, 0x14101c], [.05, .06, .04, -.24, .39, -.43, 0xffffff], [.05, .06, .04, .3, .39, -.43, 0xffffff], [.05, .06, .04, .03, .49, -.43, 0xffffff],
      [.4, .06, .04, 0, .1, -.37, 0x2a4a1a], [.07, .07, .04, -.2, .14, -.37, 0x2a4a1a], [.07, .07, .04, .2, .14, -.37, 0x2a4a1a]], 0, .92, 0);
    g.userData = { root: r, body: corps, head: te, legL: lL, legR: lR, armL: bL, armR: bR, height: 2.1 }; return g;
  }
  function modeleVache(K) {
    var g = new K.Group(), B = 0xf6f2ea, N = 0x3a2c28, R = 0xf0a0a0;
    K.Ln(g, [[.8, .72, 1.36, 0, .92, 0, B], [.82, .4, .46, 0, 1.06, .3, N], [.4, .5, .36, .22, .94, -.4, N], [.5, .22, .4, 0, .52, .36, R], [.2, .56, .2, -.27, .28, -.48, B], [.2, .56, .2, .27, .28, -.48, N], [.2, .56, .2, -.27, .28, .5, N], [.2, .56, .2, .27, .28, .5, B], [.22, .1, .22, -.27, .05, -.48, N], [.22, .1, .22, .27, .05, -.48, N], [.22, .1, .22, -.27, .05, .5, N], [.22, .1, .22, .27, .05, .5, N], [.08, .6, .08, 0, .9, .72, B], [.14, .2, .14, 0, .58, .74, N]]);
    var t = K.Ln(g, [[.5, .5, .5, 0, 0, 0, B], [.24, .5, .52, .14, .02, 0, N], [.46, .24, .2, 0, -.14, -.32, R], [.07, .07, .04, -.1, -.12, -.43, N], [.07, .07, .04, .1, -.12, -.43, N], [.12, .14, .04, -.15, .1, -.26, 0xffffff], [.12, .14, .04, .15, .1, -.265, 0xffffff], [.06, .1, .04, -.14, .09, -.28, 0x14101c], [.06, .1, .04, .14, .09, -.285, 0x14101c], [.08, .2, .08, -.2, .32, 0, 0xe8d8a8], [.08, .2, .08, .2, .32, 0, 0xe8d8a8], [.24, .12, .1, -.36, .12, .05, B], [.24, .12, .1, .36, .12, .05, N]], 0, 1.28, -.86);
    K.Ln(g, [[.2, .2, .16, 0, .86, -.86, 0xffd34d]]); g.userData = { tete: t }; return g;
  }
  // un robot de Grignotrou : une foreuse volante
  function modeleDrone(K, e) {
    var g = new K.Group(), R = 0x7a2e8c, S = 0x2b2438, r = new K.Group(); cyl(K, g, .6, .75, .8, 0, .9, 0, R, 12); cyl(K, g, .35, .6, .3, 0, 1.45, 0, S, 12); cyl(K, g, .78, .78, .12, 0, .8, 0, 0xffb020, 12);
    var o = new K.Mesh(new K.Sphere(.27, 12, 10), mat(K, 0xff3a5a, 1.6)); o.position.set(0, 1, -.62); g.add(o); K.Ln(g, [[.7, .1, .2, 0, 1.24, -.6, S], [1.9, .1, .16, 0, 1, 0, S]]);
    [-.98, .98].forEach(function (x) { cyl(K, g, .3, .2, .4, x, 1, 0, S, 10); cyl(K, g, .22, .1, .2, x, .7, 0, 0x7fe0ff, 10, 1.2); });
    r.position.y = .5; g.add(r); for (var i = 0; i < 4; i++) { var c = cyl(K, r, .44 - i * .1, .34 - i * .1, .24, 0, -.12 - i * .24, 0, i % 2 ? 0xb8c0cc : 0x6a7484, 7); c.rotation.y = i * .5; } g.scale.setScalar(e || 1); g.userData = { foret: r, oeil: o }; return g;
  }
  function modeleAntenne(K) {
    var g = new K.Group(), p = new K.Group(); cyl(K, g, .5, .9, 2.4, 0, 1.2, 0, 0x8a94a6, 14); g.add(p); p.position.y = 3;
    var ge = new K.Sphere(3.2, 24, 8, 0, 2 * PI, 0, PI / 3.1), m = new K.Mesh(ge, new K.Lambert({ color: 0xf0f3f7, side: 2 })); m.rotation.x = PI / 2 + .5 + PI; m.position.set(0, 1.9, -2.4 + 4.9); m.scale.setScalar(1); m.position.set(0, 2.4, 2); p.add(m);
    K.Ln(p, [[.5, 1.4, .7, 0, .3, .4, 0x5b6580], [.1, .1, 2.6, 0, 1.4, -1.5, 0x5b6580, .5], [.4, .4, .4, 0, 2.1, -2.7, 0xff6a2a]]); var feu = new K.Mesh(new K.Sphere(.42, 10, 8), new K.Basic({ color: 0xff3a3a })); feu.position.set(0, 3.1, 0); g.add(feu); g.userData = { tete: p, feu: feu }; return g;
  }
  function modeleEscargot(K) {
    var g = new K.Group(), J = 0xf0b429, G = 0x3a4250, bo = [[8.4, 1, 10, 0, 2.3, 0, 0x8a94a6], [8.6, .3, 10.2, 0, 2.9, 0, J], [2.2, 1.8, 2.2, -3, 4, -3.8, J], [1.9, .9, .1, -3, 4.3, -4.95, 0x7fe0ff], [.1, .9, 1.7, -4.12, 4.3, -3.8, 0x7fe0ff], [1.2, .5, 2, 3.2, 3.3, 3.6, G]], r = [];
    [[-3.6, -3.4], [3.6, -3.4], [-3.6, 3.4], [3.6, 3.4]].forEach(function (q) { bo.push([1.7, 1.5, 3.4, q[0], .85, q[1], G], [1.75, .3, 2.6, q[0], 1.7, q[1], G]); for (var i = 0; i < 6; i++) bo.push([1.86, .14, .24, q[0], 1.62, q[1] - 1.4 + i * .56, 0x59637a], [1.86, .14, .24, q[0], .08, q[1] - 1.4 + i * .56, 0x59637a]); [-1, 0, 1].forEach(function (k) { [-1, 1].forEach(function (c) { var m = cyl(K, g, .5, .5, .1, q[0] + c * .9, .85, q[1] + k * 1.05, 0xb8c0cc, 12); m.rotation.z = PI / 2; r.push(m); }); }); });
    K.Ln(g, bo); var gy = new K.Mesh(new K.Sphere(.24, 8, 6), new K.Basic({ color: 0xffa020 })); gy.position.set(-3, 5.1, -3.8); g.add(gy); g.userData = { roues: r, gyro: gy }; return g;
  }
  function modeleCiterne(K, c) { var g = new K.Group(), s = new K.Mesh(new K.Sphere(2.6, 24, 16), mat(K, 0xf3f5f8)); s.position.y = 3.4; s.castShadow = true; g.add(s); cyl(K, g, 2.64, 2.64, .7, 0, 3.4, 0, c, 28); for (var i = 0; i < 4; i++) { var a = PI / 4 + i * PI / 2; cyl(K, g, .16, .16, 3, cos(a) * 1.9, 1.5, sin(a) * 1.9, 0x5b6580, 8); } return g; }

  // ---------- 4. le cinéma : bandes noires, caméra libre, sous-titres ----------
  // ES.cinema(O, [{ d: secondes, cam: function (k, cam, t) {}, txt: '...', debut: function () {}, maj: function (k, t, dt) {} }], fin)
  var cine = null, cineEl = null;
  function installerCinema(O) {
    var g = O.game, pl = g.player, uc = pl.updateCamera, st = document.createElement('style');
    st.textContent = 'html.ep-film #av-chip,html.ep-film #av-dialog{display:none!important}#ep-cine{position:fixed;inset:0;z-index:40;pointer-events:none;opacity:0;transition:opacity .35s}#ep-cine.on{opacity:1}#ep-cine i{position:absolute;left:0;right:0;height:11vh;background:#000}#ep-cine i:first-child{top:0}#ep-cine i:nth-child(2){bottom:0}#ep-cine p{position:absolute;left:8%;right:8%;bottom:2.4vh;margin:0;text-align:center;font:900 clamp(15px,2.6vh,26px) var(--text,Nunito,system-ui);color:#fff;text-shadow:0 2px 6px #000}#ep-cine button{position:absolute;right:16px;top:2.2vh;pointer-events:auto;font:800 14px var(--text,system-ui);color:#fff;background:rgba(255,255,255,.16);border:2px solid rgba(255,255,255,.5);border-radius:12px;padding:8px 14px}#ep-cine b{position:absolute;left:0;right:0;top:34%;text-align:center;font:900 min(34vh,240px)/1 "Lilita One",var(--text,system-ui);color:#ffd34d;text-shadow:0 8px 0 #a34a10,0 0 60px #ff8a2a}.ep-film #hud,.ep-film .tc,.ep-film #touch{opacity:0!important}#ep-flash{position:fixed;inset:0;z-index:39;background:#fff;opacity:0;pointer-events:none}';
    document.head.appendChild(st); cineEl = document.createElement('div'); cineEl.id = 'ep-cine'; cineEl.innerHTML = '<i></i><i></i><p></p><b></b><button>Passer ▶</button>'; document.body.appendChild(cineEl);
    cineEl.querySelector('button').addEventListener('click', function () { if (cine) finCine(O); }); cineEl.querySelector('button').style.display = 'none';
    pl.updateCamera = function (cam, dt) { if (!cine) return uc.call(pl, cam, dt); var p = cine.L[cine.i]; if (p && p.cam) { p.cam(min(1, cine.t / p.d), cam, cine.t); var s = g.effects.shake; if (s > 0) { cam.position.x += (Math.random() - .5) * s * .3; cam.position.y += (Math.random() - .5) * s * .3; } cam.updateProjectionMatrix(); } };
  }
  function gros(t) { if (cineEl) cineEl.querySelector('b').textContent = t || ''; }
  function jouerCine(O, L, fin) {
    var g = O.game, pl = g.player; if (cine) finCine(O); if (pl.vehicle) g.vehicles.exit(true); O.finDire();
    cine = { L: L, i: -1, t: 0, fin: fin, p: pl.pos.clone(), hp: pl.hp, T: 0 }; document.documentElement.classList.add('ep-film'); cineEl.classList.add('on'); cineEl.querySelector('button').style.display = ''; suite(O);
  }
  function suite(O) { cine.i++; cine.t = 0; var p = cine.L[cine.i]; if (!p) return finCine(O); cineEl.querySelector('p').textContent = p.txt || ''; if (p.debut) p.debut(); }
  function finCine(O) { var c = cine; if (!c) return; cine = null; O.game.hud.popupT = .4; gros(''); document.documentElement.classList.remove('ep-film'); cineEl.classList.remove('on'); cineEl.querySelector('button').style.display = 'none'; var cam = O.game.camera; cam.up.set(0, 1, 0); O.game.input.keys.clear && O.game.input.keys.clear(); if (c.fin) c.fin(); }
  var regle = 0;
  function vivreCine(O, dt) {
    // ces annonces ont déjà leur scène, ou arrivent pendant qu'on pilote : elles restent de simples annonces
    if (!regle && window.MCCine && window.MCCine.surAnnonce) { regle = 1; window.MCCine.surAnnonce(/EN ROUTE VERS LA LUNE|TU PILOTES UNE SOUCOUPE|TU MARCHES SUR LA LUNE|^GRIGNOTROU$|RENDEZ-NOUS NOS VACHES/, function () { return null; }); }
    if (!cine) return; O.game.hud.popupT = 3; var pl = O.game.player, inp = O.game.input; pl.pos.copy(cine.p); pl.vel.set(0, 0, 0); pl.hp = max(pl.hp, cine.hp); cine.t += dt; cine.T += dt;
    if (cine.T > 1.2 && (inp.hit('Space') || inp.hit('KeyE') || inp.hit('Enter'))) return finCine(O);
    var p = cine.L[cine.i]; if (p.maj) p.maj(min(1, cine.t / p.d), cine.t, dt); if (cine && cine.t >= p.d) suite(O);
  }
  ES.cinema = jouerCine;
  // effets de l'outil commun (cine.js) quand il est là ; sans lui, la scène marche quand même
  function fx(nom, p, o) { var C = window.MCCine; if (C && C.FX && C.FX[nom]) try { C.FX[nom](p, o); } catch (e) { console.warn('effet', nom, e); } }
  function coup(v, d) { var C = window.MCCine; if (C && C.coup) C.coup(v, d); }
  function vers(cam, x, y, z, tx, ty, tz, fov) { cam.position.set(x, y, z); cam.up.set(0, 1, 0); cam.fov = fov || 60; cam.lookAt(tx, ty, tz); }
  function doux(k) { return k * k * (3 - 2 * k); }
  // prêtés au vol et à la Lune (monde-espace.js, monde-lune.js)
  ES.film = { fx: fx, coup: coup, vivre: vivreCine, vers: vers, doux: doux, gros: gros, actif: function () { return !!cine; }, stop: function (O) { if (cine) finCine(O); } };
  ES.outils = { cyl: cyl, mat: mat, toile: toile, son: function () { return son.apply(null, arguments); }, gronde: function (n) { gronde(n); } };
  ES.modeles = { fusee: modeleFusee, soucoupe: modeleSoucoupe, zoublon: modeleZoublon, vache: modeleVache, drone: modeleDrone, antenne: modeleAntenne };

  // ---------- 5. la soucoupe à piloter ----------
  function Soucoupe(O) {
    var K = O.K; this.O = O; this.game = O.game; this.kind = 'soucoupe'; this.name = 'la soucoupe'; this.marin = true; this.enterR = 6; this.exitOff = 4.2; this.radius = 3; this.heavy = true; this.armorMul = .5;
    this.spawn = { x: X(CRASH.u - 12), y: 24.2, z: Z(CRASH.w - 10), yaw: 0 }; this.pos = new K.V3(this.spawn.x, this.spawn.y, this.spawn.z); this.vel = new K.V3(); this.yaw = 0; this.aimPitch = -.25; this.tx = 0; this.tz = 0; this.b = 0; this.rayon = false;
    this.model = modeleSoucoupe(K, 0xb06ad8); this.model.userData.rayon.visible = false; O.game.scene.add(this.model); this.camPos = new K.V3(); this.camDir = new K.V3(0, 0, -1); this._a = new K.V3(); this._b = new K.V3(); this._c = new K.V3();
    K.sieges[this.kind] = { hide: true }; K.boutons[this.kind] = ['Rayon', 'Monter', 'Descendre', null]; this.place();
  }
  var SP = Soucoupe.prototype;
  Object.defineProperty(SP, 'speed', { get: function () { return hyp(this.vel.x, this.vel.z); } });
  SP.place = function () { this.model.position.copy(this.pos); this.model.rotation.set(this.tx, this.yaw, this.tz, 'YXZ'); };
  SP.reset = function () { var s = this.spawn; this.pos.set(s.x, s.y, s.z); this.vel.set(0, 0, 0); this.yaw = s.yaw; this.tx = this.tz = 0; this.place(); };
  SP.fwd = function (o) { return (o || new this.O.K.V3()).set(-sin(this.yaw), 0, -cos(this.yaw)); };
  SP.aimDir = function (o) { return (o || new this.O.K.V3()).copy(this.camDir); };
  SP.hits = function (x, y, z) { var W = this.game.world; for (var i = 0; i < 8; i++) { var a = i * PI / 4; if (W.solid(x + cos(a) * 3.1, y + .3, z + sin(a) * 3.1)) return true; } return W.solid(x, y - .5, z) || W.solid(x, y + 2, z); };
  SP.update = function (dt, inp, conduit) {
    var g = this.game, K = this.O.K, I = this.O.I, p = this.pos, V = this.vel, av = 0, lat = 0, up = 0, i, ax = ['x', 'y', 'z'];
    if (conduit && I.mode === 'playing' && !cine) {
      av = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') ? 1 : 0); lat = (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0) - (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0);
      if (inp.stick && (inp.stick.x || inp.stick.y)) { av = -inp.stick.y; lat = inp.stick.x; }
      up = (inp.down('Space') ? 1 : 0) - (inp.down('ShiftLeft') || inp.down('ShiftRight') || inp.down('KeyC') ? 1 : 0); var M = K.reglages.sensitivity * (inp.locked ? 1 : 1.2);
      this.yaw -= inp.mouse.dx * M; this.aimPitch = max(-1.1, min(.5, this.aimPitch - inp.mouse.dy * M)); if (inp.stick && !inp.mouse.dx) this.yaw -= lat * dt * .8;
      if (inp.mouse.leftPressed || inp.hit('KeyF')) { this.rayon = !this.rayon; this.O.son('portal', { vol: .4, pitch: this.rayon ? 1.6 : 1 }); }
    }
    var fx = -sin(this.yaw), fz = -cos(this.yaw), vm = 19, k = min(1, dt * 2.2), sol = 0;
    V.x += ((fx * av - fz * lat) * vm - V.x) * k; V.z += ((fz * av + fx * lat) * vm - V.z) * k; V.y += ((conduit ? up * 9 : -2.5) - V.y) * min(1, dt * 3);
    for (i = 0; i < 3; i++) { var d = V[ax[i]] * dt; p[ax[i]] += d; if (this.hits(p.x, p.y, p.z)) { p[ax[i]] -= d; V[ax[i]] *= -.25; } }
    for (i = 0; i < 8 && conduit && this.hits(p.x, p.y, p.z); i++) p.y += .5;
    sol = OC.MER + 1.4; if (p.y < sol) { p.y = sol; V.y = max(0, V.y); } if (p.y > 130) { p.y = 130; V.y = min(0, V.y); }
    var lx = V.x * -fz + V.z * fx, lz = V.x * fx + V.z * fz; this.tx += (-lz * .018 - this.tx) * min(1, dt * 4); this.tz += (-lx * .02 - this.tz) * min(1, dt * 4); this.b += dt; if (!conduit) this.rayon = false;
    this.place(); this.model.position.y += sin(this.b * 2) * .1; var u = this.model.userData; u.tourne.rotation.y += dt * (conduit ? 4 : .8); u.rayon.visible = this.rayon; if (this.rayon) { var y = g.world.topAt(bas(p.x), bas(p.z), bas(p.y), 0) + 1; u.rayon.scale.y = max(1, min(26, p.y - .6 - max(y, 21))); u.rayon.material.opacity = .22 + sin(this.b * 9) * .07; }
  };
  SP.camera = function (cam, dt) {
    var a = this.yaw, q = this.aimPitch, d = this._a.set(-sin(a) * cos(q), sin(q), -cos(a) * cos(q)), c = this._b.copy(this.model.position); c.y += 2.6; var D = 12, h = this.game.world.raycast(c, this._c.copy(d).negate(), D); if (h) D = max(3, h.t - .4);
    var p = this._c.copy(c).addScaledVector(d, -D); if (this._camD == null) { cam.position.copy(p); this._camD = 1; } cam.position.lerp(p, min(1, dt * 9)); cam.up.set(0, 1, 0); cam.fov += (72 + this.speed * .5 - cam.fov) * min(1, dt * 3); cam.updateProjectionMatrix(); cam.lookAt(c.addScaledVector(d, 20)); this.camPos.copy(cam.position); this.camDir.copy(d);
  };
  SP.onExit = function () { this.rayon = false; };
  ES.Soucoupe = Soucoupe;

  // ---------- 6. les missions ----------
  // étapes : 0 rencontrer Comète · 1 les 4 préparatifs · 2 le dire à Comète · 3 rendre les vaches · 4 parler avec les Zoublons (musique)
  //          5 les 3 piles · 6 défendre la soucoupe · 7 ramener les vaches en soucoupe · 8 embarquer · 9 le vol d'essai est fait
  var M, ciel = { f: 0, but: 0, c: 0x3a1a6a }, alt = 0;
  function son(freq, d, vol, type) { try { var a = M.O.game.audio, c = a.ctx; if (!c || !a.sfxBus || M.O.I.muted) return; var o = c.createOscillator(), g = c.createGain(), t = c.currentTime; o.type = type || 'triangle'; o.frequency.value = freq; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol || .25, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(a.sfxBus); o.start(t); o.stop(t + d + .05); } catch (e) { } }
  // le grondement de la fusée (bruit grave), 0 = silence
  function gronde(n) {
    try {
      var a = M.O.game.audio, c = a.ctx; if (!c || !a.sfxBus) return; var r = M.bruit; if (!r) { if (!n) return; var b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; r = M.bruit = { s: c.createBufferSource(), f: c.createBiquadFilter(), g: c.createGain() }; r.s.buffer = b; r.s.loop = true; r.f.type = 'lowpass'; r.f.frequency.value = 260; r.g.gain.value = 0; r.s.connect(r.f); r.f.connect(r.g); r.g.connect(a.sfxBus); r.s.start(); }
      r.g.gain.setTargetAtTime(M.O.I.muted ? 0 : n, c.currentTime, .15);
    } catch (e) { }
  }
  function solY(O, x, z) { return O.sol(x, z, 60, 10) || 22; }
  // le bandeau du haut : un mini-jeu en cours l'utilise, sinon il dit l'objectif du moment
  function bande(h) { if (h) M.occ = true; if (h === M.bd) return; M.bd = h; M.O.bandeau(h); }
  function nbTaches(s) { return s.plein + s.ecoute + s.caps + s.entr; }
  function puff(x, y, z, o) { var f = M.O.game.effects; if (f.puff) f.puff(M.v.set(x, y, z), o); }
  // les noyaux solides invisibles de la fusée : là quand elle est posée, enlevés quand elle part
  function noyau(O, la) {
    var n = !la ? 0 : M.s.caps ? 2 : 1; if (M.noyau === n) return; M.noyau = n; var L = [], bl = O.v.CONCRETE, y, u, w;
    for (y = 2; y < 39; y++) { var r = y < 26 ? 5.5 : y < 37 ? 2.5 : .5, id = !n || (y > 33 && n < 2) ? 0 : bl; for (u = -2; u <= 2; u++) for (w = -2; w <= 2; w++) if (u * u + w * w < r) L.push([X(PAD.u + u), FUS.y + y, Z(PAD.w + w), id]); }
    [[3, 3], [-3, 3], [3, -3], [-3, -3]].forEach(function (c) { for (var y = FUS.y + 2; y < FUS.y + 16; y++) L.push([X(PAD.u + c[0]), y, Z(PAD.w + c[1]), n ? bl : 0]); }); O.blocs(L);
  }
  function passerelle(O, la) { if (M.pass === la) return; M.pass = la; var L = [], v = O.v; for (var w = TOUR.w + 4; w <= PAD.w - 3; w++) for (var u = -1; u <= 1; u++) { L.push([X(TOUR.u + u), HAUT - 1, Z(w), v.CONCRETE]); if (u) L.push([X(TOUR.u + u * 2), HAUT, Z(w), v.IRON], [X(TOUR.u + u * 2), HAUT - 1, Z(w), v.IRON]); } O.blocs(L, la ? null : 0); }
  function parle(n, lignes, fin) { n.q = lignes.slice(1); n.fin = fin || null; n.dire(lignes[0]); if (!n.q.length && n.fin) { var f = n.fin; n.fin = null; f(); } }
  function encore(n) { if (!n.q || !n.q.length) return false; n.dire(n.q.shift()); if (!n.q.length && n.fin) { var f = n.fin; n.fin = null; f(); } return true; }
  function avance(O, e) { if (M.s.etape < e) { M.s.etape = e; M.sync(O); O.sauver(); } }

  M = ES.M = OC.module({
    id: 'espace',
    etat: function () { return { etape: 0, plein: 0, ecoute: 0, caps: 0, entr: 0, vaches: [], cellules: [], enclos: [], garde: 0, vol: 0, vu: {} }; },

    init: function (O) {
      var K = O.K, g = O.game, m = this, i; this.O = O; this.v = new K.V3(); this.t = 0; installerCinema(O);
      var G = this.G = new K.Group(); O.racine.add(G);
      var gb = this.flash = document.createElement('div'); gb.id = 'ep-flash'; document.body.appendChild(gb);
      // le ciel : violet pendant l'arrivée des soucoupes, noir étoilé quand la fusée monte
      var cV = new K.Couleur(), cN = new K.Couleur();
      this.brancherCiel = function () {   // au premier pas, quand tous les autres ont déjà branché le leur (Blocs HD, météo)
        var as = g.applySky; g.applySky = function () {
          var r = as.apply(g, arguments), v = ciel.f, U = g.skyMat.uniforms, F = g.scene.fog; if ((v < .01 && alt < .01) || O.I.world !== 'iles') return r;
          cV.setHex(ciel.c); cN.setHex(0x02040c); U.top.value.lerp(cV, v * .85).lerp(cN, alt); U.bottom.value.lerp(cV.setHex(0x8a4aa8), v * .7).lerp(cN, alt); F.color.lerp(cV.setHex(0x6a4a90), v * .6).lerp(cN, alt);
          if (U.uNua) U.uNua.value *= 1 - max(v * .5, alt); U.moon.value = max(U.moon.value, alt); g.sun.intensity *= 1 - v * .5; g.sun.color.lerp(cV.setHex(0xc8a0ff), v * .5); g.hemi.color.lerp(cV.setHex(0x9a7ad8), v * .5); g.stars.material.opacity = max(g.stars.material.opacity, alt, v * .6); if (alt > .01) { F.near = max(F.near, 300 * alt); F.far = max(F.far, 900 * alt); g.clouds.visible = g.clouds.visible && alt < .5; }
          return r;
        };
      };
      // ---- la fusée, la tour, l'ascenseur ----
      this.fus = modeleFusee(K); G.add(this.fus); this.fusY = 0;
      this.lift = new K.Group(); K.Ln(this.lift, [[4.6, .2, 4.6, 0, -.1, 0, 0xf0b429], [4.6, .08, .1, 0, 1, -2.25, 0x39414f], [.1, 1, .1, -2.2, .5, -2.2, 0x39414f], [.1, 1, .1, 2.2, .5, -2.2, 0x39414f], [.1, .1, 4.5, -2.25, 1, 0, 0x39414f], [.1, .1, 4.5, 2.25, 1, 0, 0x39414f]]); this.liftY = 25; this.liftV = 0; G.add(this.lift);
      var gr = new K.Group(); K.Ln(gr, [[1.2, 1.2, 15, 0, 0, 3, 0xe0452f], [.8, .8, 6, 0, 0, -7, 0xe0452f], [2, 1.6, 2, 0, 0, -9, 0x39414f], [.9, 5, .9, 0, -2, 0, 0xe0452f], [.08, 7, .08, 0, -4, 9, 0x222630], [.5, .5, .5, 0, -7.6, 9, 0xffd34d]]); gr.position.set(X(TOUR.u), HAUT + 9.5, Z(TOUR.w)); G.add(gr); this.grue = gr;
      // ---- le Gros Escargot et la capsule qu'il transporte ----
      this.esc = this.escargot(O); g.vehicles.list.push(this.esc);
      // ---- le hangar : grand panneau, drapeau peint, morceaux de fusée ----
      function plan(t, l, h, x, y, z, ry) { var p = new K.Mesh(new K.Plan(l, h), new K.Lambert({ map: t, transparent: true })); p.position.set(x, y, z); p.rotation.y = ry || 0; G.add(p); return p; }
      var logo = toile(K, 1024, 512, function (c, w, h) { c.fillStyle = '#16305e'; c.beginPath(); c.arc(w / 2, h / 2, 236, 0, 7); c.fill(); c.lineWidth = 16; c.strokeStyle = '#ffd34d'; c.stroke(); var r = U.hasard(3); c.fillStyle = '#fff'; for (var i = 0; i < 40; i++) c.fillRect(300 + r() * 420, 50 + r() * 400, 4, 4); c.fillStyle = '#f3f0d8'; c.beginPath(); c.arc(630, 160, 62, 0, 7); c.fill(); c.fillStyle = 'rgba(0,0,0,.12)'; [[610, 140, 16], [650, 175, 11], [628, 192, 8]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], q[2], 0, 7); c.fill(); }); c.strokeStyle = '#ff6a2a'; c.lineWidth = 22; c.beginPath(); c.ellipse(w / 2, h / 2, 330, 78, -.32, .2, 5.6); c.stroke(); c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = '#16305e'; c.lineWidth = 20; c.font = '900 118px "Lilita One",Nunito,sans-serif'; c.lineJoin = 'round'; c.strokeText('CAP CHOOPS', w / 2, 330); c.fillText('CAP CHOOPS', w / 2, 330); });
      plan(logo, 24, 12, X(HANG.u) + .5, Y + 36, Z(HANG.w + HANG.d) + 1.06, 0); plan(logo, 24, 12, X(HANG.u) + .5, Y + 36, Z(HANG.w - HANG.d) - .06, PI); plan(logo, 15, 7.5, X(CTRL.u) + .5, 30.6, Z(CTRL.w - 1) + .4, PI);
      cyl(K, G, 2.4, 2.4, 7, X(HANG.u + 1), 25.5, Z(HANG.w - 9.4), 0xf3f5f8, 24).rotation.z = PI / 2; cyl(K, G, 2.46, 2.46, 1, X(HANG.u + 2), 25.5, Z(HANG.w - 9.4), 0xff6a2a, 24).rotation.z = PI / 2;
      [[2.6], [-1.4]].forEach(function (q) { K.Ln(G, [[1, 1.4, 5, X(HANG.u + 1) + q[0], 22.7, Z(HANG.w - 9.4), 0x5b6580]]); });
      // ---- le petit jardin des fusées, la statue de la place ----
      [[-50, 14, .22], [-56, 9, .17], [-44, 18, .14]].forEach(function (q) { var f = modeleFusee(K); f.scale.setScalar(q[2]); f.position.set(X(q[0]), 22, Z(q[1])); G.add(f); });
      var st = new K.Group(); cyl(K, st, 1.8, 2.2, 1.4, 0, .7, 0, 0x5b6580, 20); var lune = this.lune = new K.Mesh(new K.Sphere(1.9, 24, 16), new K.Lambert({ map: toile(K, 256, 128, function (c, w, h) { c.fillStyle = '#e9e6d4'; c.fillRect(0, 0, w, h); var r = U.hasard(9); for (var i = 0; i < 46; i++) { var x = r() * w, y = r() * h, s = 3 + r() * 10; c.fillStyle = 'rgba(120,115,95,.35)'; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,245,.5)'; c.beginPath(); c.arc(x + s * .2, y + s * .25, s * .7, 0, 7); c.fill(); } }), emissive: 0x55513c })); lune.position.y = 4; st.add(lune); var an = new K.Mesh(new K.Tore(2.8, .12, 8, 40), mat(K, 0xffd34d, .4)); an.rotation.x = 1.2; an.position.y = 4; st.add(an); st.position.set(X(0) + .5, 22, Z(0) + .5); G.add(st);
      // ---- la salle de contrôle : bureaux, écrans ----
      var bo = []; [-6, -2, 2, 6].forEach(function (x) { [0, 3].forEach(function (z) { bo.push([2.6, .12, 1, x, .95, z, 0x8a94a6], [2.4, .9, .1, x, .5, z + .4, 0x5b6580], [1, .66, .08, x - .6, 1.4, z - .2, 0x222630], [1, .66, .08, x + .6, 1.4, z - .2, 0x222630], [.86, .52, .1, x - .6, 1.4, z - .17, z ? 0x3fb8ff : 0x5fd06a], [.86, .52, .1, x + .6, 1.4, z - .17, z ? 0xffd34d : 0x3fb8ff], [.6, .1, .6, x, .5, z + 1.2, 0x3a7ac8], [.6, .7, .1, x, .9, z + 1.5, 0x3a7ac8], [.1, .5, .1, x, .25, z + 1.2, 0x222630]); }); });
      K.Ln(G, bo, X(CTRL.u) + .5, 22, Z(CTRL.w + 5), new K.Lambert({ vertexColors: true }));
      this.ecran = toile(K, 1024, 384, function () { }); var ep = new K.Mesh(new K.Plan(15, 5), new K.Basic({ map: this.ecran })); ep.position.set(X(CTRL.u) + .5, 25, Z(CTRL.w + 12) - .14); ep.rotation.y = PI; G.add(ep); this.dessinerEcran();
      // ---- le dépôt de carburant ----
      this.vannes = VANNES.map(function (v, i) { var x = X(DEPOT.u + v[0]) + .5, z = Z(DEPOT.w) + .5, ci = modeleCiterne(K, v[2]); ci.position.set(x, 22, z - 4); G.add(ci); var r = new K.Group(), t = new K.Mesh(new K.Tore(.5, .1, 8, 18), mat(K, v[2])); r.add(t); K.Ln(r, [[.9, .1, .08, 0, 0, 0, v[2]], [.1, .9, .08, 0, 0, 0, v[2]]]); r.position.set(x, 23.3, z); G.add(r); K.Ln(G, [[.3, 1.3, .3, x, 22.65, z - .2, 0x5b6580], [.3, .3, 3, x, 22.2, z - 1.8, 0x5b6580]]); var feu = new K.Mesh(new K.Sphere(.2, 8, 6), new K.Basic({ color: 0xff3a3a })); feu.position.set(x, 24.3, z); G.add(feu); return { x: x, z: z, r: r, feu: feu, ok: false, lab: null, n: 0 }; });
      K.Ln(G, [[26, .4, .4, X(DEPOT.u) - 1, 22.2, Z(DEPOT.w - 9), 0x8a94a6], [.4, .4, 20, X(PAD.u + 7), 22.2, Z(DEPOT.w - 16), 0x8a94a6]]); this.melanger(O);
      // ---- les 3 Grandes Oreilles ----
      this.or = OREILLES.map(function (o, i) { var a = modeleAntenne(K); a.position.set(X(o[0]) + .5, 23, Z(o[1]) + .5); a.scale.setScalar(1.15); G.add(a); return { g: a, x: X(o[0]) + .5, z: Z(o[1]) + .5, p: [1, 2, 3][i], a: 0 }; });
      // ---- la salle sans poids ----
      this.etoiles = []; for (i = 0; i < REG.ETOILES; i++) { var e = new K.Group(); K.Ln(e, [[.5, .16, .16, 0, 0, 0, 0xffd34d], [.16, .5, .16, 0, 0, 0, 0xffd34d], [.34, .34, .2, 0, 0, 0, 0xfff0a8], [.36, .14, .15, 0, 0, 0, 0xffd34d, 0, 0, .8], [.36, .14, .15, 0, 0, 0, 0xffd34d, 0, 0, -.8]], 0, 0, 0, new K.Basic({ vertexColors: true })); e.scale.setScalar(1.5); var a = i * 2.39, r = 2 + (i * 37 % 50) / 10; e.position.set(X(ENTR.u) + .5 + cos(a) * r, 23.4 + (i * 53 % 10) * .92, Z(ENTR.w) + .5 + sin(a) * r); e.visible = false; G.add(e); this.etoiles.push({ g: e, pris: false }); }
      var pz = K.label('🧑‍🚀 Salle sans poids', '#7fe0ff', 1.6); pz.position.set(X(ENTR.u + 9) + 1.5, 27, Z(ENTR.w) + .5); G.add(pz); var pa = K.label('🚀 CAP CHOOPS', '#ffd34d', 2.6); pa.position.set(REG.ROUTE[0] + 12, 29, REG.ROUTE[1] + 4); G.add(pa);
      // ---- l'enclos ----
      var pe = K.label('🐮 Le pré', '#ffffff', 1.3); pe.position.set(X(ENCLOS.u) + .5, 26, Z(ENCLOS.w - ENCLOS.r)); G.add(pe);
      // ---- les personnages ----
      this.comete = O.pnj({ id: 'comete', nom: 'Professeur Comète', ico: '👩‍🔬', col: '#1c6fb0', pitch: 1.25, x: X(CTRL.u + 5) + .5, y: 22, z: Z(CTRL.w - 3), yaw: 0, look: { peau: 0xe0a878, haut: 0xf4f6fa, bas: 0x2f4a86, cheveux: 0xd8dce6, chignon: 1, lunettes: 1, foulard: 0xff6a2a }, marque: function () { var s = m.s; return s.etape === 0 || s.etape === 2 || (s.etape === 1 && nbTaches(s) === 4) ? '!' : s.etape === 8 ? '?' : null; }, parler: function (n) { m.dComete(n, O); } });
      this.boulon = O.pnj({ id: 'boulon', nom: 'Boulon', ico: '🤖', col: '#d2691e', pitch: .7, x: X(HANG.u + 11), y: 22, z: Z(HANG.w + 9), yaw: -PI / 2, look: { peau: 0xb8c0cc, haut: 0xff8a2a, bas: 0x5b6580, chauve: 1, chapeau: 'casque', couleurChapeau: 0xffd34d, nez: 0xff3a3a, iris: 0x3fb8ff, ceinture: 0x222630 }, marque: function () { return m.s.etape === 1 && !m.s.caps ? '!' : null; }, parler: function (n) { n.dire(m.s.etape < 1 ? 'Clic-clac ! Moi, c\'est Boulon, le mécano. Va d\'abord voir le Professeur Comète, à la salle de contrôle.' : !m.s.caps ? 'Monte dans le Gros Escargot (E) et avance jusqu\'à la fusée. Le vent pousse la capsule : quand l\'aiguille part à droite, tourne à gauche. Et l\'inverse ! Garde-la dans le vert.' : 'La capsule est vissée ! 214 boulons, et il m\'en reste... trois. Oups. Je plaisante. Clic-clac.'); } });
      this.major = O.pnj({ id: 'major', nom: 'Major Plume', ico: '🧑‍🚀', col: '#2f7a4a', pitch: 1, x: X(ENTR.u + 12), y: 22, z: Z(ENTR.w + 3), yaw: -PI / 2, look: { peau: 0x8a5a3a, haut: 0xf4f4f8, bas: 0xf4f4f8, chapeau: 'plongee', couleurChapeau: 0xf4f4f8, ceinture: 0xff6a2a, foulard: 0x3fb8ff }, marque: function () { return m.s.etape === 1 && !m.s.entr ? '!' : null; }, parler: function (n) { m.dMajor(n, O); } });
      this.zoubi = O.pnj({ id: 'zoubi', nom: 'Zoubi le Zoublon', ico: '👽', col: '#4a8a2a', pitch: 1.7, modele: modeleZoublon(K, 0x7ddc5a), x: X(CRASH.u + 3) + .5, y: solY(O, X(CRASH.u + 3), Z(CRASH.w - 6)), z: Z(CRASH.w - 6), yaw: 0, marque: function () { var e = m.s.etape; return e === 5 && m.s.cellules.length < 3 ? '?' : e === 5 || e === 7 && !m.s.vu.volant ? '!' : null; }, parler: function (n) { m.dZoubi(n, O); } });
      this.blip = O.pnj({ id: 'blip', nom: 'Blip', ico: '👾', col: '#a03a8a', pitch: 2, modele: modeleZoublon(K, 0xff8ad8), x: X(CRASH.u - 2), y: solY(O, X(CRASH.u - 2), Z(CRASH.w - 7)), z: Z(CRASH.w - 7), yaw: 0, parler: function (n) { n.dire(['Blip ! Blip blop bloup !', 'Meuh ? ... Chez nous, « meuh » veut dire « bienvenue ». Vos vaches sont très polies.', 'J\'ai goûté un caillou de ta planète. Miam. Tu as du sel ?'][(n.k = ((n.k || 0) + 1) % 3)]); } });
      // ---- les soucoupes ----
      this.vol = SOUC.map(function (q, i) { return { i: i, x: X(q[0]) + .5, z: Z(q[1]) + .5, h: q[2], y: 0, e: null, vache: null, st: 0, t: 0 }; });
      this.vachesM = VACHES.map(function (q, i) { var v = modeleVache(K); G.add(v); v.visible = false; var x = X(q[0]) + .5, z = Z(q[1]) + .5; return { m: v, i: i, x: x, z: z, y: q[2] || solY(O, x, z), x0: x, z0: z, y0: q[2] || solY(O, x, z), porte: false, vy: 0 }; });
      this.epave = modeleSoucoupe(K, 0xb06ad8); this.epave.userData.rayon.visible = false; this.epave.position.set(X(CRASH.u) + .5, 23, Z(CRASH.w)); this.epave.rotation.set(.22, .4, .3); G.add(this.epave);
      this.plots = COUL.map(function (c, i) { var a = PI + .5 + i * .72, x = X(CRASH.u - 6.4 + i * 3.6), z = Z(CRASH.w - 10 - (i === 1 || i === 2 ? 1.4 : 0)), y = solY(O, x, z), p = new K.Group(); void a; cyl(K, p, .55, .75, 1.1, 0, .55, 0, 0x5b6580, 14); var mt = new K.Lambert({ color: c, emissive: c, emissiveIntensity: .15 }), b = new K.Mesh(new K.Sphere(.62, 16, 10), mt); b.position.y = 1.35; p.add(b); p.position.set(x, y, z); G.add(p); return { g: p, m: mt, x: x, y: y, z: z, l: 0, b: b }; });
      this.cells = CELLULES.map(function (q, i) { var x = X(q[0]) + .5, z = Z(q[1]) + .5, mo = new K.Group(); K.Ln(mo, [[.5, .8, .5, 0, .2, 0, 0x9dff8a], [.6, .14, .6, 0, .64, 0, 0x5b6580], [.6, .14, .6, 0, -.24, 0, 0x5b6580], [.2, .14, .2, 0, .76, 0, 0xffd34d]], 0, 0, 0, new K.Basic({ vertexColors: true })); return O.objet({ modele: mo, x: x, y: q[2] || solY(O, x, z), z: z, rayon: 2, couleur: 0x9dff8a, hauteurFaisceau: 60, visible: function () { return m.s.etape === 5 && m.s.cellules.indexOf(i) < 0; }, pris: function () { if (m.s.cellules.indexOf(i) < 0) m.s.cellules.push(i); O.toast('🔋 Pile de soucoupe ' + m.s.cellules.length + ' / 3', '#9dff8a', true); if (m.s.cellules.length === 3) O.toast('👽 Les 3 piles ! Rapporte-les à Zoubi, près de la soucoupe cassée', '#9dff8a', true); O.sauver(); } }); });
      this.souc = new Soucoupe(O); g.vehicles.list.push(this.souc);
      var en = g.vehicles.enter.bind(g.vehicles); g.vehicles.enter = function (vh) {
        if (vh === m.souc && m.s.etape < 7) return false;
        if (vh === m.esc && (m.s.etape < 1 || m.s.caps)) { O.toast(m.s.caps ? '🐌 Le Gros Escargot se repose : il a bien travaillé' : '🔒 Parle d\'abord au Professeur Comète, à la salle de contrôle', '#ffd0a0'); return false; }
        var r = en(vh); if (r && vh === m.esc) O.popup({ title: 'LE GROS ESCARGOT', text: '🐌 Avance tout doucement jusqu\'à la fusée. Attention au vent !', sub: 'Tourne à gauche ou à droite pour garder l\'aiguille dans le vert', color: '#f0b429' });
        if (r && vh === m.souc && !m.s.vu.volant) { m.s.vu.volant = 1; O.popup({ title: 'TU PILOTES UNE SOUCOUPE !', text: '🛸 Va au-dessus d\'une vache et allume le rayon', sub: 'Espace = monter · Maj = descendre · F ou clic = le rayon', color: '#9dff8a', legendary: true }); } return r;
      };
      this.guide = K.beam(0xffd34d, 70, .7); G.add(this.guide); this.guide.visible = false;
      if (K.on) K.on('world:change', function () { m.quitter(O); });
    },

    // l'écran géant de la salle de contrôle : la liste des préparatifs
    dessinerEcran: function () {
      var c = this.ecran.cv.getContext('2d'), s = this.s || {}, w = 1024, h = 384; c.fillStyle = '#071a30'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(95,208,255,.18)'; c.lineWidth = 2; for (var i = 0; i < w; i += 48) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } for (i = 0; i < h; i += 48) { c.beginPath(); c.moveTo(0, i); c.lineTo(w, i); c.stroke(); }
      c.fillStyle = '#7fe0ff'; c.font = '900 50px Nunito,sans-serif'; c.fillText('OPÉRATION LUNE', 40, 70); c.font = '800 38px Nunito,sans-serif'; [['Le plein de carburant', s.plein], ['Les Grandes Oreilles', s.ecoute], ['La capsule sur la fusée', s.caps], ['Entraînement sans poids', s.entr]].forEach(function (q, i) { c.fillStyle = q[1] ? '#5fe08a' : '#ffb04a'; c.fillText((q[1] ? '✔  ' : '○  ') + q[0], 40, 140 + i * 58); });
      c.fillStyle = '#e9e6d4'; c.beginPath(); c.arc(840, 120, 78, 0, 7); c.fill(); c.fillStyle = 'rgba(7,26,48,.55)'; c.beginPath(); c.arc(880, 100, 74, 0, 7); c.fill(); c.strokeStyle = '#ff6a2a'; c.lineWidth = 6; c.setLineDash([16, 12]); c.beginPath(); c.moveTo(640, 350); c.quadraticCurveTo(700, 160, 770, 140); c.stroke(); c.setLineDash([]); this.ecran.needsUpdate = true;
    },

    // ---------- les dialogues ----------
    dComete: function (n, O) {
      var s = this.s, m = this; if (encore(n)) return;
      if (s.etape === 0) return parle(n, ['Te voilà, Éclaireur ! Je suis le Professeur Comète, et ça, c\'est la plus grande fusée du monde. (Appuie encore sur E)', 'Regarde la Lune : chaque nuit, elle brille un peu moins. Quelque chose est en train de la grignoter !', 'Il faut aller voir là-haut. Mais ma fusée n\'est pas prête, et mon équipe a peur du noir de l\'espace.', 'Il reste 4 choses à faire : le plein, les Grandes Oreilles, la capsule et ton entraînement. Fais-les dans l\'ordre que tu veux !'], function () { avance(O, 1); O.popup({ title: 'OPÉRATION LUNE', text: '🚀 4 préparatifs pour faire décoller la fusée', sub: '⛽ le plein · 📡 les Grandes Oreilles · 🐌 la capsule · 🧑‍🚀 l\'entraînement', color: '#ffd34d', legendary: true }); });
      if (s.etape === 1) { if (nbTaches(s) < 4) { var r = []; if (!s.plein) r.push('le plein, aux 4 citernes de couleur'); if (!s.ecoute) r.push('les Grandes Oreilles, les 3 antennes blanches'); if (!s.caps) r.push('la capsule, dans le grand hangar'); if (!s.entr) r.push('ton entraînement, dans la salle en verre'); return n.dire('Il reste : ' + r.join(' ; ') + '. Tu te débrouilles très bien !'); } avance(O, 2); }
      if (s.etape === 2) return parle(n, ['Tout est prêt ! On peut lancer le compte à r... Attends. Les Grandes Oreilles captent quelque chose.', 'Bip bloup bip. Ça vient du ciel. Et ça se rapproche. Et... ÇA A DES LUMIÈRES !'], function () { O.game.later(1.4, function () { m.arrivee(O); }); });
      if (s.etape === 3) return n.dire('Les soucoupes emportent nos vaches ! Mets-toi dessous et tire dessus jusqu\'à ce que le rayon s\'éteigne. Il en reste ' + (5 - s.vaches.length) + '.');
      if (s.etape === 4) return n.dire('Une soucoupe est tombée au sud, près de la plage. Va voir... doucement. Ils ont peut-être plus peur que nous.');
      if (s.etape < 8) return n.dire('Aide les Zoublons, Éclaireur. Eux seuls savent ce qui mange la Lune !');
      if (s.etape === 8) return n.dire('C\'est le grand jour ! Prends l\'ascenseur de la tour, tout en haut, traverse la passerelle et entre dans la capsule.');
      n.dire(ES.versLune ? 'La fusée est prête. Prends l\'ascenseur quand tu veux retourner sur la Lune !' : 'Quel vol ! La fusée refait le plein. Bientôt, elle ira se poser sur la Lune pour de vrai. En attendant, tu peux refaire un tour.');
    },
    dMajor: function (n, O) {
      var s = this.s; if (s.etape < 1) return n.dire('Salut ! Je suis le Major Plume. Avant de flotter, va voir le Professeur Comète à la salle de contrôle.');
      if (s.entr) return n.dire('Tu flottes comme une plume, et je m\'y connais. Reviens t\'amuser dans la salle quand tu veux !');
      n.dire('Dans l\'espace, on ne pèse presque rien. Entre dans la salle en verre : tu as ' + REG.ETOILES_TEMPS + ' secondes pour attraper les ' + REG.ETOILES + ' étoiles. Saute, tu vas voir, c\'est rigolo !');
    },
    dZoubi: function (n, O) {
      var s = this.s, m = this; if (encore(n)) return;
      if (s.etape === 5) { if (s.cellules.length < 3) return n.dire('Zoup ! Il manque ' + (3 - s.cellules.length) + ' pile' + (s.cellules.length < 2 ? 's' : '') + '. Suis les rayons verts : une sous la fusée, une sur la plage, une au fond du grand hangar.'); return parle(n, ['Les 3 piles ! Zoup zoup zoup ! Je les branche tout de suite.', 'Oh non. Tu entends ce bruit de perceuse ? Ce sont les robots de GRIGNOTROU ! Ils nous ont suivis. Protège-nous !'], function () { avance(O, 6); }); }
      if (s.etape === 6) return n.dire('Les robots foreurs ! Vise leur œil rouge !');
      if (s.etape === 7) return n.dire(s.enclos.length < 4 ? 'Prends ma soucoupe ! Il faut ramener les vaches au pré, à l\'ouest. Va au-dessus d\'une vache, allume le rayon, puis lâche-la dans l\'enclos. Il en reste ' + (4 - s.enclos.length) + '.' : 'Zoup !');
      if (s.etape === 8) return n.dire('J\'ai mis de la poussière d\'étoile dans ta fusée : elle ira trois fois plus vite. Va retrouver le Professeur Comète, et arrête Grignotrou !');
      n.dire('Grignotrou est un ver géant. Il mange la Lune comme un fromage. Quand la fusée sera prête à se poser là-haut, je viens avec toi !');
    },

    // ---------- 1a. le plein : ouvrir les vannes du plus petit résultat au plus grand ----------
    melanger: function (O) {
      var K = O.K, m = this, L = [], r = [], i; while (r.length < 4) { var a = 2 + bas(Math.random() * 9), b = 1 + bas(Math.random() * 9), n = a + b; if (r.indexOf(n) < 0) { r.push(n); L.push([a + ' + ' + b, n]); } }
      this.vannes.forEach(function (v, i) { v.ok = false; v.n = L[i][1]; if (v.lab) m.G.remove(v.lab); v.lab = K.label(L[i][0], '#ffffff', 1.5); v.lab.position.set(v.x, 25.4, v.z); m.G.add(v.lab); });
    },
    majVannes: function (dt, O) {
      var s = this.s, m = this, V = this.vannes, pres = null; V.forEach(function (v) { v.r.rotation.z += v.ok || s.plein ? 0 : sin(m.t) * .002; v.feu.material.color.setHex(v.ok || s.plein ? 0x5fff7a : 0xff3a3a); v.lab.visible = s.etape === 1 && !s.plein; if (O.dist(v.x, v.z + .8) < 1.9) pres = v; });
      if (s.etape !== 1 || s.plein || !pres || pres.ok || O.game.player.vehicle) return;
      if (!O.pressE('ouvrir la vanne ' + pres.lab.userData.text + ' (du plus petit au plus grand)')) return;
      var mini = min.apply(null, V.filter(function (v) { return !v.ok; }).map(function (v) { return v.n; }));
      if (pres.n === mini) { pres.ok = true; pres.r.rotation.z += PI; O.son('gate', { pitch: 1.2 }); puff(pres.x, 23.6, pres.z, { n: 8, color: 0xe8f6ff, size: .5, grow: 1.4, life: 1.2, rise: 1, spread: .6, alpha: .7 }); if (V.every(function (v) { return v.ok; })) this.tache(O, 'plein', '⛽ LE PLEIN EST FAIT !', 'Le carburant glacé coule jusqu\'à la fusée'); else O.toast('✅ Bien vu ! Maintenant, le résultat juste au-dessus', '#5fe08a'); }
      else { O.son('explode', { vol: .5, pitch: 1.5 }); puff(pres.x, 23.6, pres.z, { n: 24, color: 0xffffff, size: .9, grow: 2.4, life: 1.8, rise: 1.6, spread: 1.4, alpha: .8 }); O.toast('💨 PSCHIIIT ! Il y avait un résultat plus petit. Les vannes se referment : on recommence !', '#ffd0a0', true); this.melanger(O); }
    },
    // ---------- 1b. les Grandes Oreilles : chaque antenne fait aussi tourner sa voisine ----------
    majOreilles: function (dt, O) {
      var s = this.s, m = this, A = this.or, pres = -1; A.forEach(function (o, i) { var but = s.ecoute ? 0 : o.p * PI / 2; o.a += (but - o.a) * min(1, dt * 3); o.g.userData.tete.rotation.y = -PI / 2 - o.a; o.g.userData.feu.material.color.setHex(s.ecoute || o.p % 4 === 0 ? 0x5fff7a : 0xff3a3a); if (O.dist(o.x, o.z) < 4.6) pres = i; });
      if (s.etape !== 1 || s.ecoute || pres < 0 || O.game.player.vehicle) return; if (!O.pressE(pres < 2 ? 'tourner cette antenne ET la suivante 📡' : 'tourner cette antenne 📡')) return;
      A[pres].p++; if (pres < 2) A[pres + 1].p++; O.son('gate', { pitch: .8 }); var n = A.filter(function (o) { return o.p % 4 === 0; }).length;
      if (n === 3) { [523, 659, 392, 196, 294].forEach(function (f, i) { O.game.later(.9 + i * .42, function () { son(f, .5, .3, 'square'); }); }); this.tache(O, 'ecoute', '📡 LES GRANDES OREILLES ÉCOUTENT !', 'Bip bloup bip... Tiens, quelqu\'un parle dans l\'espace ?'); } else O.toast('📡 ' + n + ' antenne' + (n > 1 ? 's' : '') + ' sur 3 vers la Lune (lumière verte). Commence par la première !', '#7fe0ff');
    },
    // ---------- 1d. la salle sans poids ----------
    majSalle: function (dt, O) {
      var s = this.s, m = this, p = O.game.player.pos, dedans = abs(p.x - X(ENTR.u) - .5) < 8.6 && abs(p.z - Z(ENTR.w) - .5) < 8.6 && p.y > 21 && p.y < 35 && !O.game.player.vehicle, ph = O.K.physique;
      if (dedans !== !!this.flotte) { this.flotte = dedans; if (dedans) { this.g0 = ph.gravity; ph.gravity = REG.GRAVITE; O.toast('🧑‍🚀 Tu ne pèses presque plus rien : saute !', '#7fe0ff'); if (s.etape === 1 && !s.entr) { this.chr = REG.ETOILES_TEMPS; this.etoiles.forEach(function (e) { e.pris = false; }); } } else { ph.gravity = this.g0; if (this.chr > 0) { this.chr = 0; bande(''); } } }
      var jeu = this.chr > 0, n = 0; this.etoiles.forEach(function (e, i) { e.g.visible = jeu && !e.pris; if (!e.g.visible) { if (e.pris) n++; return; } e.g.rotation.y += dt * 2; var q = e.g.position; if (hyp(p.x - q.x, p.z - q.z) < 1.3 && abs(p.y + .9 - q.y) < 1.5) { e.pris = true; n++; O.son('pickup', { pitch: 1 + n * .07 }); O.eclat(q.x, q.y, q.z, [0xffd34d, 0xffffff], 14); } });
      if (!jeu) return; this.chr -= dt; bande('⭐ ' + n + ' / ' + REG.ETOILES + ' · ⏱️ ' + Math.ceil(this.chr) + ' s');
      if (n >= REG.ETOILES) { this.chr = 0; bande(''); this.tache(O, 'entr', '🧑‍🚀 ENTRAÎNEMENT RÉUSSI !', 'Tu es prêt à marcher sur la Lune'); } else if (this.chr <= 0) { bande(''); O.toast('⏱️ Temps écoulé ! Sors de la salle et rentre pour réessayer', '#ffd0a0', true); }
    },
    tache: function (O, id, titre, sous) { if (this.s[id]) return; this.s[id] = 1; var n = nbTaches(this.s); O.bravo({ title: titre, text: sous, sub: n < 4 ? 'Préparatifs : ' + n + ' sur 4' : 'Les 4 sont faits : retourne voir le Professeur Comète !', color: '#ffd34d' }, REG.PIECES.tache, 'Opération Lune'); },
    // ---------- 1c. le Gros Escargot : il avance sur sa voie, le vent pousse la capsule ----------
    escargot: function (O) {
      var K = O.K, m = this, mo = modeleEscargot(K), v = { kind: 'escargot', name: 'le Gros Escargot', marin: true, heavy: true, radius: 4.5, enterR: 7, exitOff: 6.5, armorMul: .4, pos: new K.V3(), vel: new K.V3(), yaw: -PI / 2, model: mo, av: 0, ang: 0, vent: 0, camPos: new K.V3(), camDir: new K.V3(1, 0, 0), aimPitch: -.1 };
      var x0 = X(HANG.u + 4), x1 = X(PAD.u - 25); v.pos.set(x0, 22, Z(PAD.w) + .5); v.spawn = { x: x0, y: 22, z: v.pos.z, yaw: v.yaw };   // le retour à la vie range les véhicules : il leur faut une place
      O.game.scene.add(mo); K.sieges.escargot = { hide: true }; K.boutons.escargot = [null, null, null, null];
      var f = modeleFusee(K); this.charge = f.userData.caps; this.charge.position.set(0, -32, 0); var pi = new K.Group(); pi.add(this.charge); pi.position.set(0, 0, 1); mo.add(pi); v.pivot = pi;
      Object.defineProperty(v, 'speed', { get: function () { return abs(v.av); } });
      v.fwd = function (o) { return (o || new K.V3()).set(1, 0, 0); }; v.aimDir = v.fwd; v.reset = function () { };
      v.place = function () { mo.position.copy(v.pos); mo.rotation.y = v.yaw; };
      v.update = function (dt, inp, c) {
        var av = 0, tr = 0; if (c && O.I.mode === 'playing') { av = inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0; tr = (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0) - (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0); if (inp.stick && (inp.stick.x || inp.stick.y)) { av = -inp.stick.y > .2 ? 1 : 0; tr = inp.stick.x; } }
        v.av += (av * 1.5 - v.av) * min(1, dt * 2); if (!c) v.av = 0; var f = v.av / 1.5;
        if (c && f > .1) { v.vent = sin(m.t * .55) * .55 + sin(m.t * 1.3 + 2) * .4; v.ang += (v.vent * .42 + v.ang * .55 + tr * .8) * dt * f; } else v.ang *= Math.exp(-dt * 1.5);
        if (abs(v.ang) > 1) { v.ang = 0; v.pos.x = max(x0, v.pos.x - 6); v.av = 0; O.son('slam'); O.game.effects.addShake(.4); O.toast('😱 Ouf ! Boulon a rattrapé la capsule. On recule un peu et on repart', '#ffd0a0', true); }
        v.pos.x = min(x1, v.pos.x + v.av * dt); pi.rotation.z = -v.ang * .3; mo.userData.roues.forEach(function (r) { r.rotation.x -= v.av * dt * 2; }); mo.userData.gyro.material.color.setHex(bas(m.t * 3) % 2 ? 0xffa020 : 0x4a2a08); v.place(); mo.position.y += f > .2 ? sin(m.t * 9) * .02 : 0;
        if (c) { var k = rond((v.ang + 1) * 50); bande('🐌 ' + rond((v.pos.x - x0) / (x1 - x0) * 100) + ' % <span style="display:inline-block;position:relative;width:170px;height:16px;margin-left:10px;vertical-align:middle;border-radius:8px;background:linear-gradient(90deg,#e33 0,#fb3 22%,#4c6 38%,#4c6 62%,#fb3 78%,#e33 100%)"><i style="position:absolute;top:-4px;width:6px;height:24px;border-radius:3px;background:#fff;box-shadow:0 0 4px #000;left:calc(' + k + '% - 3px)"></i></span>'); if (f > .3 && Math.random() < dt * 5) puff(v.pos.x - 5, 22.4, v.pos.z + (Math.random() - .5) * 8, { n: 1, color: 0xb8a88a, size: .7, grow: 1.2, life: 1.2, rise: .5, spread: .5, alpha: .4 });
          if (v.pos.x >= x1 - .02 && !m.s.caps) { bande(''); O.game.vehicles.exit(true); O.tp(X(PAD.u - 25), 22.2, Z(PAD.w + 8), -PI / 2); m.poserCapsule(O); } v.dedans = true; } else if (v.dedans) { v.dedans = false; bande(''); }
      };
      v.camera = function (cam, dt) { var p = mo.position; m.v.set(p.x - 15, p.y + 9, p.z + 8); if (v._camD == null) { cam.position.copy(m.v); v._camD = 1; } cam.position.lerp(m.v, min(1, dt * 5)); cam.up.set(0, 1, 0); cam.fov += (66 - cam.fov) * min(1, dt * 4); cam.updateProjectionMatrix(); cam.lookAt(p.x + 7, p.y + 5, p.z); v.camPos.copy(cam.position); };
      v.place(); return v;
    },
    poserCapsule: function (O) {
      var m = this, c = this.fus.userData.caps, px = X(PAD.u) + .5, pz = Z(PAD.w) + .5; this.pose = 1; c.visible = true; this.esc.pivot.visible = false;
      jouerCine(O, [
        { d: 4.5, txt: 'La grande grue attrape la capsule...', cam: function (k, cam) { vers(cam, px - 34 + k * 6, 34 + k * 26, pz + 34, px - 14 + k * 12, 34 + k * 26, pz, 55); }, maj: function (k) { var e = doux(k); c.position.set(-25 * (1 - e), -29 + 37 * e, 0); m.grue.rotation.y = -1.2 * (1 - e) + PI * 0; } },
        { d: 3.2, txt: 'Doucement... doucement... CLAC !', cam: function (k, cam) { vers(cam, px + 15 - k * 3, 72, pz + 17, px, 66, pz, 50); }, maj: function (k) { c.position.set(0, 8 * (1 - doux(min(1, k * 1.25))), 0); } }
      ], function () { m.pose = 0; c.position.set(0, 0, 0); O.son('slam'); O.game.effects.addShake(.25); m.tache(O, 'caps', '🐌 LA CAPSULE EST EN PLACE !', 'La fusée est entière : elle est immense'); });
    },

    // ---------- 2. l'arrivée des soucoupes ----------
    arrivee: function (O) {
      if (this.s.etape !== 2) return; var K = O.K, m = this, L = [], px = X(4), pz = Z(4), i, vache = modeleVache(K); ciel.but = 1; O.son('thunder');
      for (i = 0; i < 6; i++) { var o = modeleSoucoupe(K, i ? null : 0xb06ad8); o.userData.rayon.visible = false; o.scale.setScalar(i ? 1.5 : 3); o.visible = false; this.G.add(o); L.push(o); } this.G.add(vache); vache.position.set(px + 10, 22, pz + 12);
      function vol(t) { L.forEach(function (o, i) { var k = min(1, t / 6), e = 1 - Math.pow(1 - k, 3), a = i * 1.05 + 1, r = i ? 22 : 0; o.visible = true; o.position.set(px + 180 * (1 - e) + cos(a) * r + 12 * e, 100 * (1 - e) + (i ? 48 + sin(i * 9) * 6 : 58) + sin(t * 1.6 + i) * .8, pz + (i % 2 ? 90 : -60) * (1 - e) + sin(a) * r); o.rotation.z = (1 - e) * .5; o.userData.tourne.rotation.y = t * 4; }); }
      jouerCine(O, [
        { d: 3, txt: 'Bip bloup bip...', debut: function () { son(196, 3, .3, 'sawtooth'); }, cam: function (k, cam) { vers(cam, px + 25, 25, pz + 32, px + 50 - k * 30, 60, pz - 30, 72 - k * 6); }, maj: function (k, t) { vol(t * .7); if (bas(t * 3) !== m._b) { m._b = bas(t * 3); son(NOTES[m._b % 4] * .5, .4, .2, 'square'); } } },
        { d: 4, txt: 'Des soucoupes volantes au-dessus de Cap Choops !', cam: function (k, cam) { vers(cam, px + 30 - k * 8, 24 + k * 3, pz + 34 - k * 6, px + 8, 46, pz, 76); }, maj: function (k, t) { vol(2.1 + t); O.game.effects.addShake(.03); } },
        { d: 4.2, txt: 'Meuuuuh ? ... MEUUUUUUH !', debut: function () { var r = L[1]; coup({ aberr: .8, vig: .5 }, 2); r.userData.rayon.visible = true; son(110, 1.4, .4, 'sawtooth'); O.son('portal'); }, cam: function (k, cam) { vers(cam, px + 22, 24, pz + 24, px + 10, 25 + k * 11, pz + 12, 66); }, maj: function (k, t) { vol(6.1 + t); var r = L[1]; r.position.set(px + 10, 41, pz + 12); r.userData.rayon.scale.y = 12.4; vache.position.y = 22 + doux(k) * 15; vache.rotation.y = t * 1.6; vache.rotation.z = sin(t * 3) * .4; } }
      ], function () { L.forEach(function (o) { m.G.remove(o); }); m.G.remove(vache); avance(O, 3); var pl = O.game.player; if (pl.items && pl.items.length < 2) pl.giveWeapon('pistol', false, { auto: true }); O.popup({ title: 'RENDEZ-NOUS NOS VACHES !', text: '🛸 5 soucoupes emportent les vaches du cap', sub: 'Vise une soucoupe et tire jusqu\'à ce que son rayon s\'éteigne', color: '#9dff8a', legendary: true }); });
    },
    majVol: function (dt, O) {
      var s = this.s, m = this, K = O.K, actif = s.etape === 3;
      this.vol.forEach(function (q) {
        var fait = s.vaches.indexOf(q.i) >= 0;
        if (actif && !fait && !q.e) {
          if (!q.y) q.y = solY(O, q.x, q.z); var mo = modeleSoucoupe(K, [0x8f9bb3, 0x6a8ad0, 0x4aa08a, 0xc07a4a, 0x9a6ac0][q.i]);
          q.vache = q.vache || modeleVache(K); if (!q.vache.parent) m.G.add(q.vache); q.vache.visible = true; q.st = 1;
          q.e = O.ennemi({ type: 'soucoupe', nom: 'Soucoupe chipeuse', hp: REG.SOUCOUPE_PV, w: 3, h: 1.8, aggro: 30, modele: mo, x: q.x, y: q.y + q.h, z: q.z,
            update: function (e, dt, j) { var t = e.t, u = e.model.userData; e.pos.set(q.x + sin(t * .5 + q.i) * 3, q.y + q.h + sin(t * 1.3) * .5, q.z + cos(t * .4 + q.i) * 3); u.tourne.rotation.y += dt * 3; u.rayon.scale.y = q.h - .6; e.model.rotation.z = sin(t * .9) * .08; q.vache.position.set(e.pos.x, q.y + 4 + sin(t * .7) * 2.4, e.pos.z); q.vache.rotation.set(sin(t) * .3, t, cos(t * .8) * .4);
              if (hyp(j.pos.x - e.pos.x, j.pos.z - e.pos.z) < 2.6 && !j.vehicle && j.pos.y < e.pos.y - 4) { j.vel.y = max(j.vel.y, 4.5); if (j.pos.y > e.pos.y - 7) { j.vel.y = -2; j.vel.x += 9 * (j.pos.x > e.pos.x ? 1 : -1); } } },
            touche: function (e) { son(700 + Math.random() * 300, .12, .12, 'square'); },
            mort: function (e) { q.e = null; if (s.vaches.indexOf(q.i) < 0) s.vaches.push(q.i); q.st = 2; q.fx = e.pos.x; q.fy = e.pos.y; q.fz = e.pos.z; q.t = 0; q.fuite = mo; mo.userData.rayon.visible = false; m.G.add(mo); var n = s.vaches.length; O.son('explode', { vol: .4, pitch: 1.4 }); O.toast('🐮 Vache libérée ! ' + n + ' / 5', '#9dff8a', true); O.sauver(); if (n === 5) O.game.later(3.5, function () { m.chute(O); }); } });
          q.e.model.userData.rayon.visible = true;
        }
        if ((!actif || fait) && q.e) { var e2 = q.e; q.e = null; e2.die(true); if (q.vache) q.vache.visible = false; }
        if (q.st === 2) {   // la vache descend en parachute, la soucoupe s'enfuit en zigzag
          q.t += dt; var v = q.vache.position; q.vache.rotation.set(0, q.t, sin(q.t * 3) * .15); v.y = max(q.y, v.y - dt * 3.2);
          if (!q.para) { q.para = new K.Group(); var d = new K.Mesh(new K.Sphere(1.7, 16, 6, 0, 2 * PI, 0, PI / 2), new K.Lambert({ color: COUL[q.i % 4], side: 2 })); d.position.y = 3.3; q.para.add(d); K.Ln(q.para, [[.04, 2.4, .04, -1, 2.3, 0, 0xffffff, 0, 0, .3], [.04, 2.4, .04, 1, 2.3, 0, 0xffffff, 0, 0, -.3]]); m.G.add(q.para); } q.para.position.copy(v); q.para.visible = v.y > q.y + .05;
          if (q.fuite) { var f = q.fuite.position; f.set(q.fx + sin(q.t * 7) * 4 + q.t * q.t * 5, q.fy + q.t * 4 + q.t * q.t * 3, q.fz - q.t * q.t * 4); q.fuite.rotation.z = sin(q.t * 9) * .5; if (Math.random() < dt * 26) puff(f.x, f.y, f.z, { n: 1, color: 0x4a4a55, size: .8, grow: 1.6, life: 1.4, rise: .6, spread: .4, alpha: .6 }); if (q.t > 6) { m.G.remove(q.fuite); q.fuite = null; } }
          if (q.t > 26 || s.etape >= 7) { q.st = 3; q.vache.visible = q.para.visible = false; }
        }
      });
    },
    // la dernière soucoupe tombe près de la plage
    chute: function (O) {
      if (this.s.etape !== 3) return; var m = this, o = this.epave, x1 = X(CRASH.u) + .5, z1 = Z(CRASH.w), nx = 0; this.tombe = 1; o.visible = true;
      jouerCine(O, [{ d: 4, txt: 'Oh ! Une soucoupe a un problème de moteur...', debut: function () { nx = 0; son(900, 3.6, .2, 'sawtooth'); }, cam: function (k, cam) { vers(cam, x1 + 20, 27, z1 - 26, o.position.x, o.position.y, o.position.z, 60); }, maj: function (k, t, dt) { var e = k * k; o.position.set(x1 + 70 * (1 - k), 23 + 62 * (1 - e), z1 - 50 * (1 - k)); o.rotation.set(sin(t * 5) * .4, t * 4, .3 + sin(t * 7) * .3); puff(o.position.x, o.position.y + 1, o.position.z, { n: 2, color: k * 20 % 2 > 1 ? 0xff8a2a : 0x3a3a44, size: 1.2, grow: 2, life: 1.8, rise: 1, spread: .8, alpha: .7 }); } },
        { d: 3, txt: 'BOUM !', debut: function () { o.position.set(x1, 23, z1); o.rotation.set(.22, .4, .3); m.v.set(x1, 23, z1); fx('onde', [x1, 22.2, z1], { couleur: 0x9dff8a, rayon: 24, duree: 1.4 }); fx('debris', [x1, 23, z1], {}); coup({ zoom: .8, aberr: 1 }, .8); O.game.effects.explosion(m.v.clone(), 6, {}); O.game.effects.addShake(1); O.son('bigExplode'); }, cam: function (k, cam) { vers(cam, x1 + 13 - k * 3, 26, z1 - 15, x1, 23, z1, 55); } }],
        function () { m.tombe = 0; ciel.but = .35; avance(O, 4); O.bravo({ title: 'TOUTES LES VACHES SONT LIBRES !', text: '🛸 Une soucoupe est tombée près de la plage, au sud', sub: 'Va voir s\'il y a quelqu\'un dedans', color: '#9dff8a' }, REG.PIECES.vaches, 'Les vaches volantes'); });
    },

    // ---------- 3. parler en musique : répéter les couleurs ----------
    majMusique: function (dt, O) {
      var s = this.s, m = this, P = this.plots, pres = -1, p = O.game.player.pos, actif = s.etape === 4 && !this.attend && !cine, i; P.forEach(function (q, i) { q.g.visible = s.etape >= 4 && s.etape < 7; q.l = max(0, q.l - dt * 2.2); q.m.emissiveIntensity = .15 + q.l * 1.6; q.b.scale.setScalar(1 + q.l * .22); if (actif && O.pres(q.x, q.y, q.z, 1.75)) pres = i; });
      if (!actif) { this.mu = null; return; } var d = O.dist(X(CRASH.u), Z(CRASH.w - 11)), mu = this.mu;
      if (d > 26) { if (mu) { this.mu = null; bande(''); } return; }
      function joue(i) { P[i].l = 1; son(NOTES[i], .55, .32, 'triangle'); }
      if (!mu) { this.mu = mu = { n: 0, L: [], st: 'montre', k: 0, t: 2.4 }; O.toast('👽 Il y a quelqu\'un... Il parle en musique ! Écoute, regarde les couleurs, puis répète', '#9dff8a', true); }
      function nouvelle() { mu.L = []; for (var i = 0; i < 3 + mu.n; i++) { var c; do c = bas(Math.random() * 4); while (i && c === mu.L[i - 1]); mu.L.push(c); } mu.k = 0; mu.st = 'montre'; mu.t = 1; }
      if (!mu.L.length) nouvelle(); mu.t -= dt;
      if (mu.st === 'montre') { bande('👂 Écoute et regarde... (phrase ' + (mu.n + 1) + ' sur 3)'); if (mu.t <= 0) { if (mu.k < mu.L.length) { joue(mu.L[mu.k++]); mu.t = .75; } else { mu.st = 'repete'; mu.k = 0; mu.t = 20; } } }
      else {
        bande('🎵 À toi ! ' + mu.L.map(function (c, i) { return i < mu.k ? '●' : '○'; }).join(' ')); if (mu.t <= 0) { mu.st = 'montre'; mu.k = 0; mu.t = .6; return; }
        if (pres >= 0 && !O.game.player.vehicle && O.pressE('jouer la note ' + VANNES[pres][3])) { joue(pres); mu.t = 20; if (pres === mu.L[mu.k]) { mu.k++; if (mu.k === mu.L.length) { mu.n++; if (mu.n >= 3) { this.mu = null; bande(''); this.attend = 1; O.game.later(.9, function () { m.rencontre(O); }); } else { O.toast(['🎵 Il a répondu ! Encore une phrase', '🎵 Il rigole ! Une dernière phrase'][mu.n - 1], '#9dff8a'); O.game.later(.2, function () { }); nouvelle(); mu.t = 1.6; } } } else { son(120, .5, .3, 'sawtooth'); O.toast('🙉 Il n\'a pas compris. Écoute encore une fois', '#ffd0a0'); mu.k = 0; mu.st = 'montre'; mu.t = 1.3; } }
      }
    },
    rencontre: function (O) {
      if (this.s.etape !== 4) return; var m = this, z = this.zoubi, b = this.blip; ciel.but = 0; this.rencT = 1;
      jouerCine(O, [{ d: 3.6, txt: 'Zoup ! Tu parles le zoublon ? Nous, on est gentils !', debut: function () { O.son('villager', { pitch: 1.8 }); }, cam: function (k, cam) { vers(cam, z.x - 1.5, z.y + 1.5, z.z - 5.2 + k * .8, z.x - 1.5, z.y + 1.1, z.z, 52); }, maj: function (k, t) { [z, b].forEach(function (n, i) { n.m.position.y = n.y + abs(sin(t * 6 + i)) * .5; n.talkT = 1; }); } },
        { d: 5, txt: 'On demandait de l\'aide aux vaches : elles disent « meuh », c\'est « bienvenue » chez nous !', cam: function (k, cam) { vers(cam, z.x + 3, z.y + 1.4, z.z - 4.4, z.x - 1, z.y + 1, z.z, 48); }, maj: function () { z.talkT = 1; } },
        { d: 5, txt: 'C\'est GRIGNOTROU, le ver géant, qui mange la Lune. Et la Lune, c\'est notre maison...', cam: function (k, cam) { vers(cam, z.x - 4.5, z.y + 1.2, z.z - 3.6 + k * .5, z.x, z.y + 1.2, z.z, 46); }, maj: function () { z.talkT = 1; } }],
        function () { m.rencT = 0; m.attend = 0; avance(O, 5); O.bravo({ title: 'TU AS DES AMIS ZOUBLONS !', text: '🔋 Leur soucoupe a perdu ses 3 piles : retrouve-les', sub: 'Suis les grands rayons verts', color: '#9dff8a' }, REG.PIECES.zoubi, 'Parler en musique'); });
    },

    // ---------- 4. défendre la soucoupe : 2 vagues de foreuses, puis le Grand Foreur ----------
    drone: function (O, k, gros) {
      var K = O.K, m = this, a = Math.random() * 6.28, r = gros ? 24 : 26 + Math.random() * 8, x = X(CRASH.u) + cos(a) * r, z = Z(CRASH.w - 14) - abs(sin(a)) * r * .7, d = null;
      d = O.ennemi({ type: 'foreuse', nom: gros ? 'Le Grand Foreur' : 'Robot foreur', hp: gros ? REG.FOREUR_PV : REG.DRONE_PV, w: gros ? 1.9 : .9, h: gros ? 4 : 1.7, aggro: 60, modele: modeleDrone(K, gros ? 2.5 : 1), x: x, y: 40 + k * 2, z: z,
        update: function (e, dt, j) {
          var q = e.mem, u = e.model.userData, dx = j.pos.x - e.pos.x, dz = j.pos.z - e.pos.z, l = hyp(dx, dz) || 1, w = O.game.world; q.c = q.c == null ? 1.5 + Math.random() * 2 : q.c; u.foret.rotation.y += dt * 12;
          var garde = gros ? 9 : 6, vx = dx / l * (l > garde ? 1 : -.5), vz = dz / l * (l > garde ? 1 : -.5), v = gros ? 3.4 : 4.6, lat = sin(e.t * .8 + k) * .8; vx += -dz / l * lat; vz += dx / l * lat;
          var y = max(w.topAt(bas(e.pos.x), bas(e.pos.z), bas(e.pos.y) + 2, 10) + 1, 22) + (gros ? 1.4 : 1.2) + sin(e.t * 2 + k) * .35, nx = e.pos.x + vx * v * dt, nz = e.pos.z + vz * v * dt; if (!w.solid(nx, e.pos.y + 1, e.pos.z)) e.pos.x = nx; if (!w.solid(e.pos.x, e.pos.y + 1, nz)) e.pos.z = nz; e.pos.y += (y - e.pos.y) * min(1, dt * 1.6); e.yaw = Math.atan2(-dx, -dz); e.model.rotation.y = e.yaw;
          if (l > 30 || j.hp <= 0) return; q.c -= dt; var ch = q.c < .8; u.oeil.scale.setScalar(ch ? 1 + (.8 - q.c) * 1.2 : 1);
          if (q.c <= 0) { q.c = gros ? 2.4 : 2.6 + Math.random(); var tirs = gros ? (e.hp < REG.FOREUR_PV / 2 ? 5 : 3) : 1, oy = e.pos.y + (gros ? 2.5 : 1), dy = j.pos.y + 1 - oy; for (var i = 0; i < tirs; i++) { var an = (i - (tirs - 1) / 2) * .22; O.tir({ x: e.pos.x, y: oy, z: e.pos.z, dx: dx * cos(an) - dz * sin(an), dy: dy, dz: dz * cos(an) + dx * sin(an), vitesse: gros ? 13 : 12, dmg: gros ? 10 : 7, ennemi: true, taille: gros ? .4 : .28, couleur: 0xff3a5a, vie: 4 }); } son(gros ? 220 : 440, .2, .12, 'square'); }
        },
        mort: function (e) { O.game.effects.explosion(e.pos.clone(), gros ? 6 : 2.5, {}); O.son(gros ? 'bigExplode' : 'explode', { vol: .6 }); }
      }); return d;
    },
    majGarde: function (dt, O) {
      var s = this.s, m = this; if (s.etape !== 6) { if (this.dr) { this.dr.forEach(function (e) { if (!e.dead) e.die(true); }); this.dr = null; bande(''); } return; }
      var d = O.dist(X(CRASH.u), Z(CRASH.w - 10)); if (d > 70) { if (this.dr) { this.dr.forEach(function (e) { if (!e.dead) e.die(true); }); this.dr = null; bande(''); } return; }
      if (!this.dr) { if (d > 34) return; this.dr = []; this.vague = 0; this.vagueT = 1.5; }
      this.dr = this.dr.filter(function (e) { return !e.dead; });
      if (!this.dr.length) { this.vagueT -= dt; if (this.vagueT > 0) return;
        if (this.vague >= 3) { if (!s.garde) { s.garde = 1; bande(''); this.dr = null; avance(O, 7); O.bravo({ title: 'LES ZOUBLONS SONT SAUVÉS !', text: '🛸 Pour te remercier, Zoubi te prête sa soucoupe !', sub: 'Monte dedans (E) et ramène les 4 vaches perdues au pré', color: '#9dff8a' }, REG.PIECES.garde, 'Défendre la soucoupe'); } return; }
        var n = this.vague < 2 ? REG.DRONES[this.vague] : 1, i; for (i = 0; i < n; i++) this.dr.push(this.drone(O, i, this.vague === 2)); this.vague++; this.vagueT = 2.5; O.son('roar'); O.toast(this.vague < 3 ? '🤖 Vague ' + this.vague + ' : les robots foreurs arrivent !' : '😈 LE GRAND FOREUR ! Esquive ses boules rouges et vise l\'œil', '#ff8a8a', true); }
      bande(this.vague === 3 && this.dr[0] ? '😈 Le Grand Foreur · ' + rond(max(0, this.dr[0].hp) / REG.FOREUR_PV * 100) + ' %' : '🤖 Robots foreurs : ' + this.dr.length);
    },

    // ---------- 5. ramener les vaches au pré, en soucoupe ----------
    majVaches: function (dt, O) {
      var s = this.s, m = this, so = this.souc, sp = so.pos, actif = s.etape >= 7, W = O.game.world, ex = X(ENCLOS.u) + .5, ez = Z(ENCLOS.w) + .5, prise = null; this.vachesM.forEach(function (v) { if (v.porte) prise = v; });
      this.vachesM.forEach(function (v, i) {
        var ok = s.enclos.indexOf(i) >= 0; v.m.visible = actif && O.dist(v.x, v.z) < 220; if (!actif) return;
        if (ok && !v.porte && v.vy === 0) { var a = i * 1.6 + sin(m.t * .1 + i) * .3; v.x = ex + cos(a) * 3.4; v.z = ez + sin(a) * 3.4; v.y = 22; v.m.rotation.set(0, a + 1, 0); v.m.userData.tete.rotation.x = max(0, sin(m.t * .5 + i)) * .7; }
        else if (v.porte) { if (!so.rayon) { v.porte = false; v.vy = -.01; } else { v.x += (sp.x - v.x) * min(1, dt * 6); v.z += (sp.z - v.z) * min(1, dt * 6); v.y += (sp.y - 4 - v.y) * min(1, dt * 2.5); v.m.rotation.set(sin(m.t) * .25, m.t, cos(m.t * 1.3) * .25); var h = W.topAt(bas(v.x), bas(v.z), bas(v.y) + 1, 5) + 1; if (v.y < h) v.y = h; } }
        else if (v.vy < 0) { v.vy = max(-7, v.vy - 9 * dt); v.y += v.vy * dt; var y = max(W.topAt(bas(v.x), bas(v.z), bas(v.y) + 2, 5) + 1, 21.4); if (v.y <= y) { v.y = y; v.vy = 0; v.m.rotation.set(0, v.m.rotation.y, 0); son(150, .7, .3, 'sawtooth'); if (!ok && hyp(v.x - ex, v.z - ez) < ENCLOS.r) { s.enclos.push(i); var n = s.enclos.length; O.eclat(v.x, v.y + 1, v.z, [0xffd34d, 0xffffff, 0x9dff8a], 30); O.toast('🐮 Une vache au pré ! ' + n + ' / 4', '#9dff8a', true); O.sauver(); if (n === 4) m.finVaches(O); } else if (y < 22 && hyp(v.x - X(0), v.z - Z(0)) > REG.RAYON) { v.x = v.x0; v.z = v.z0; v.y = v.y0; O.toast('💦 Plouf ! La vache est revenue à la nage', '#7fe0ff'); } } }
        else if (so.rayon && !prise && O.game.player.vehicle === so && hyp(v.x - sp.x, v.z - sp.z) < 3.4 && v.y < sp.y && sp.y - v.y < 26) { v.porte = true; prise = v; son(150, .9, .35, 'sawtooth'); if (!s.vu.pris) { s.vu.pris = 1; O.toast('🐮 Tu la tiens ! Vole jusqu\'au pré et éteins le rayon (F) pour la poser', '#9dff8a', true); } }
        v.m.position.set(v.x, v.y, v.z);
      });
    },
    finVaches: function (O) { avance(O, 8); O.bravo({ title: 'TOUTES LES VACHES AU PRÉ !', text: '✨ Zoubi a mis de la poussière d\'étoile dans la fusée', sub: 'C\'est l\'heure ! Prends l\'ascenseur de la tour de lancement', color: '#ffd34d' }, REG.PIECES.enclos, 'Le berger de l\'espace'); },

    // ---------- 6. l'ascenseur et le décollage ----------
    majTour: function (dt, O) {
      var s = this.s, pl = O.game.player, p = pl.pos, tx = X(TOUR.u) + .5, tz = Z(TOUR.w) + .5, d = hyp(p.x - tx, p.z - tz), haut = HAUT - 1.6;
      if (this.liftV) { this.liftY += this.liftV * dt; if (this.liftV > 0 ? this.liftY >= haut : this.liftY <= 25) { this.liftY = this.liftV > 0 ? haut : 25; var monte = this.liftV > 0; this.liftV = 0; O.son('gate', { pitch: 1.4 }); if (this.dansLift) { this.dansLift = false; O.tp(tx, monte ? HAUT + .1 : 25.1, monte ? tz : tz - 4.6, monte ? PI : 0); } } else if (this.dansLift) { p.set(tx, this.liftY + .05, tz); pl.vel.set(0, 0, 0); pl.fallY = null; } }
      this.lift.position.set(tx, this.liftY, tz); if (this.liftV || pl.vehicle || cine) return;
      if (d < 3.2 && abs(p.y - 25) < 2 && O.pressE('monter tout en haut de la tour 🛗')) { this.liftY = 25; this.dansLift = true; this.liftV = 7; O.son('gate'); }
      else if (d < 2.6 && abs(p.y - HAUT) < 2 && O.pressE('redescendre 🛗')) { this.liftY = haut; this.dansLift = true; this.liftV = -9; O.son('gate'); }
      if (O.pres(X(PAD.u) + .5, HAUT, Z(PAD.w - 3), 2.8, 3)) { if (s.etape < 8) { if (O.I.time > (this.ditT || 0) && s.etape > 0) { this.ditT = O.I.time + 12; O.toast('🔒 La capsule est fermée : la fusée n\'est pas encore prête', '#ffd0a0'); } } else if (O.pressE('entrer dans la capsule et DÉCOLLER 🚀')) this.decollage(O); }
    },
    decollage: function (O) {
      var m = this, f = this.fus, px = X(PAD.u) + .5, pz = Z(PAD.w) + .5, fl = f.userData.flammes, E = O.game.effects, mod = O.game.player.model, mv = mod && mod.visible, n = 5, vy = 0; this.lance = 1; if (mod) mod.visible = false;
      function feu(t, p) { fl.visible = p > 0; fl.children.forEach(function (c, i) { var e = c.userData.e || 1, q = p * (.85 + Math.random() * .3); c.scale.set(e * (.9 + Math.random() * .2), e * q, e * (.9 + Math.random() * .2)); }); }
      function fumee(dt, y, q) { var i; m.fu = (m.fu || 0) + dt * q; while (m.fu > 1) { m.fu--; var a = Math.random() * 6.28, r = 2 + Math.random() * 6; if (y < 40) puff(px + cos(a) * r, 24 + Math.random() * 2, pz + sin(a) * r + (Math.random() < .5 ? 12 : 0), { n: 1, color: Math.random() < .25 ? 0xffc890 : 0xeef0f4, size: 3, grow: 5, life: 3.6, rise: 1.4, spread: 5, alpha: .75 }); puff(px + (Math.random() - .5) * 5, FUS.y + y - 5, pz + (Math.random() - .5) * 5, { n: 1, color: 0xf4f4f6, size: 2.2, grow: 3.6, life: 2.6, rise: -2, spread: 2, alpha: .7 }); } }
      function secoue(v) { if (E.shake < v) E.addShake(v - E.shake); }
      O.tp(X(HANG.u - 7), 22.2, Z(HANG.w - 10), 0); this.fallY = 0; var retour = function () { gros(''); gronde(0); alt = 0; fl.visible = false; m.fusY = 0; f.position.y = FUS.y; m.lance = 0; if (mod) mod.visible = mv; noyau(O, true); passerelle(O, true); };
      jouerCine(O, [
        { d: 3.2, txt: 'La passerelle se retire. Attachez vos ceintures !', debut: function () { passerelle(O, false); O.son('gate', { pitch: .6 }); }, cam: function (k, cam) { vers(cam, px + 13 - k * 3, HAUT + 4, pz - 15 + k * 3, px, HAUT, pz, 55); } },
        { d: 5, txt: 'Compte à rebours !', cam: function (k, cam) { if (k < .55) vers(cam, px + 26, 26 + k * 8, pz + 34, px, 46, pz, 72); else vers(cam, px + 9, 31, pz + 12 - k * 2, px, 31, pz, 60); }, maj: function (k, t, dt) { var c = 5 - bas(t); if (c !== n || t < dt * 1.5) { n = c; gros(c > 0 ? c : ''); son(c > 1 ? 440 : 880, .3, .35, 'square'); } if (t > 3) { feu(t, (t - 3) * .16); fumee(dt, 0, 30); gronde((t - 3) * .3); secoue(.25); } } },
        { d: 4.2, txt: 'DÉCOLLAGE !', debut: function () { gros(''); noyau(O, false); O.son('bigExplode'); coup({ zoom: 1, aberr: 1, vig: .4 }, 1.6); fx('onde', [px, 23, pz], { couleur: 0xffd9a0, rayon: 46, duree: 2.2, force: 1.4 }); fx('lumiere', [px, 34, pz], 0xffa040); m.flash.style.transition = 'none'; m.flash.style.opacity = .85; setTimeout(function () { m.flash.style.transition = 'opacity .8s'; m.flash.style.opacity = 0; }, 60); }, cam: function (k, cam) { vers(cam, px + 34, 27, pz + 46, px, 44 + m.fusY * .85, pz, 74); }, maj: function (k, t, dt) { vy += dt * 6; m.fusY += vy * dt; feu(t, 1); fumee(dt, m.fusY, 90); gronde(1); secoue(.7); } },
        { d: 4.2, txt: 'Regarde comme le Cap Choops est petit !', cam: function (k, cam) { var y = FUS.y + m.fusY; vers(cam, px + 9, y + 52, pz + 9, px - 2, y + 10, pz - 2, 74); }, maj: function (k, t, dt) { vy += dt * 9; m.fusY += vy * dt; feu(t, 1.1); fumee(dt, m.fusY, 40); gronde(.8); alt = k * .55; secoue(.35); } },
        { d: 5.5, txt: 'Le ciel devient noir... Bienvenue dans l\'espace !', cam: function (k, cam) { var y = FUS.y + m.fusY, a = .8 + k * 1.2; vers(cam, px + cos(a) * 44, y + 10 + k * 14, pz + sin(a) * 44, px, y + 20, pz, 62); }, maj: function (k, t, dt) { vy += dt * 6; m.fusY += vy * dt; feu(t, 1.1 - k * .5); gronde(.8 - k * .7); alt = .55 + k * .45; } }
      ], function () {
        var s = m.s, prem = !s.vol;
        if (ES.versLune) { retour(); s.vol = 1; avance(O, 9); return ES.versLune(O, { x: X(PAD.u - 24), y: 22.2, z: Z(PAD.w + 8) }); }
        O.fondu(function () { retour(); O.tp(X(PAD.u - 24), 22.3, Z(PAD.w + 10), -1.2); m.atterrir(O, function () { s.vol = 1; avance(O, 9); if (prem) { O.medaille('espace-vol', 'Pilote de fusée', '🚀', 'Faire décoller la fusée de Cap Choops'); O.bravo({ title: 'VOL D\'ESSAI RÉUSSI !', text: '🚀 Tu as touché l\'espace, et la fusée s\'est reposée toute seule', sub: 'Prochaine étape : la Lune, pour arrêter Grignotrou', color: '#ffd34d' }, REG.PIECES.vol, 'Opération Lune'); } else O.toast('🚀 Encore un beau vol !', '#ffd34d', true); }); });
      });
    },
    // la fusée revient se poser debout, comme les vraies
    atterrir: function (O, fin) {
      var m = this, f = this.fus, px = X(PAD.u) + .5, pz = Z(PAD.w) + .5, fl = f.userData.flammes; noyau(O, false); passerelle(O, false); this.lance = 1; this.fusY = 150;
      jouerCine(O, [{ d: 6, txt: 'Et elle se repose toute seule, comme une grande !', cam: function (k, cam) { vers(cam, px + 32, 26, pz + 38, px, 40 + m.fusY * .8, pz, 72); }, maj: function (k, t, dt) { var e = 1 - k; m.fusY = 150 * e * e; fl.visible = k < .97; fl.children.forEach(function (c) { var q = c.userData.e || 1; c.scale.set(q * .8, q * (.5 + Math.random() * .2), q * .8); }); gronde(k < .95 ? .6 : 0); if (k > .5 && Math.random() < dt * 40) puff(px, 25, pz + 8, { n: 1, color: 0xeef0f4, size: 2.4, grow: 4, life: 2.4, rise: 1, spread: 9, alpha: .7 }); } }],
        function () { gronde(0); fl.visible = false; m.fusY = 0; m.lance = 0; noyau(O, true); passerelle(O, true); O.son('slam'); fin(); });
    },
    quitter: function (O) { bande(''); if (this.flotte) { O.K.physique.gravity = this.g0; this.flotte = false; } if (cine) finCine(O); gronde(0); alt = 0; ciel.f = ciel.but = 0; this.zone = false; },

    // ---------- le décor d'accord avec l'état ----------
    sync: function (O) {
      var s = this.s, m = this; if (!this.souc) return; this.dessinerEcran(); var c = this.fus.userData.caps; if (!this.pose) { c.visible = !!s.caps; c.position.set(0, 0, 0); this.esc.pivot.visible = !s.caps; if (s.caps && O.game.player.vehicle !== this.esc) { this.esc.pos.x = X(HANG.u + 4); this.esc.ang = 0; } }
      this.cells.forEach(function (o, i) { o.pris = s.cellules.indexOf(i) >= 0; }); noyau(O, !this.lance); passerelle(O, !this.lance);
      if (s.etape === 3 && s.vaches.length >= 5 && !this.tombe && !cine) O.game.later(1, function () { m.chute(O); });
      if (s.etape === 7 && s.enclos.length >= 4) avance(O, 8);
    },
    objectif: function () {
      var s = this.s, e = s.etape, t = null, d = this.O.game.player.vehicle === this.souc;
      if (e === 0) t = '👩‍🔬 Parle au Professeur Comète';
      else if (e === 1) t = nbTaches(s) < 4 ? '🚀 Préparatifs : ' + nbTaches(s) + ' / 4' : '👩‍🔬 Retourne voir le Professeur Comète';
      else if (e === 2) t = '👩‍🔬 Parle au Professeur Comète'; else if (e === 3) t = '🛸 Vaches libérées : ' + s.vaches.length + ' / 5';
      else if (e === 4) t = '🛸 Va voir la soucoupe tombée'; else if (e === 5) t = s.cellules.length < 3 ? '🔋 Piles de la soucoupe : ' + s.cellules.length + ' / 3' : '👽 Rapporte les 3 piles à Zoubi';
      else if (e === 6) t = '🤖 Va défendre la soucoupe de Zoubi'; else if (e === 7) t = !d ? '🛸 Monte dans la soucoupe de Zoubi' : '🐮 Ramène les vaches au pré : ' + s.enclos.length + ' / 4';
      else if (e === 8) t = '🛗 Monte dans la fusée';
      return t ? '🎯 ' + t : '';
    },
    // où aller maintenant (le grand rayon jaune)
    cible: function () {
      var s = this.s, e = s.etape, p = this.O.game.player.pos, L = [], m = this; if (e === 0 || e === 2 || (e === 1 && nbTaches(s) === 4)) return [X(CTRL.u + 5) + .5, Z(CTRL.w - 3)];
      if (e === 1) { if (!s.plein) L.push([X(DEPOT.u), Z(DEPOT.w + 2)]); if (!s.ecoute) L.push([X(OREILLES[0][0]), Z(OREILLES[0][1])]); if (!s.caps) L.push([X(HANG.u + 11), Z(HANG.w + 9)]); if (!s.entr) L.push([X(ENTR.u + 11), Z(ENTR.w)]); }
      else if (e === 3) this.vol.forEach(function (q) { if (s.vaches.indexOf(q.i) < 0) L.push([q.x, q.z]); }); else if (e === 4 || e === 6 || (e === 5 && s.cellules.length === 3)) return [X(CRASH.u) + .5, Z(CRASH.w - 6)];
      else if (e === 7) { if (this.O.game.player.vehicle !== this.souc) return [this.souc.pos.x, this.souc.pos.z]; if (this.vachesM.some(function (v) { return v.porte; })) return [X(ENCLOS.u) + .5, Z(ENCLOS.w) + .5]; this.vachesM.forEach(function (v, i) { if (s.enclos.indexOf(i) < 0) L.push([v.x, v.z]); }); } else if (e === 8) return [X(TOUR.u) + .5, Z(TOUR.w) + .5];
      L.sort(function (a, b) { return hyp(a[0] - p.x, a[1] - p.z) - hyp(b[0] - p.x, b[1] - p.z); }); return L[0] || null;
    },

    update: function (dt, O) {
      if (this.brancherCiel) { this.brancherCiel(); this.brancherCiel = null; } var g = O.game, s = this.s, d = O.dist(X(0), Z(0)), loin = d > 420 && !cine, i, a; this.t += dt; vivreCine(O, dt); this.G.visible = !loin; this.fus.position.set(X(PAD.u) + .5, FUS.y + this.fusY, Z(PAD.w) + .5); ciel.f += ((d < 200 ? ciel.but : 0) - ciel.f) * min(1, dt * .8);
      // la soucoupe à piloter et l'épave sont la même : l'une remplace l'autre à l'étape 7
      this.souc.model.visible = s.etape >= 7; this.souc.enterR = s.etape >= 7 ? 6 : 0; this.epave.visible = this.tombe || (s.etape >= 4 && s.etape < 7); this.zoubi.visible = this.blip.visible = s.etape >= 5 || !!this.rencT; if (s.etape < 5) this.zoubi.d.x = this.zoubi.x;
      if (loin) { if (this.zone) this.quitter(O); return; } var zone = d < REG.RAYON + 60 || g.player.vehicle === this.souc; if (!zone) { if (this.zone) { this.zone = false; this.occ = false; bande(''); if (this.flotte) this.quitter(O); } this.guide.visible = false; this.majVol(dt, O); this.majGarde(dt, O); return; }
      if (!this.zone) { this.zone = true; O.s.retour = { x: X(-6), z: Z(4), de: 'cap' }; } if (!s.vu.cap && d < REG.RAYON && O.I.mode === 'playing' && !cine) { s.vu.cap = 1; O.popup({ title: 'CAP CHOOPS', text: '🚀 Le centre spatial, et la plus grande fusée du monde !', sub: 'Trouve le Professeur Comète, devant la salle de contrôle', color: '#ffd34d', legendary: true }); }
      this.lune.rotation.y += dt * .3; if (!this.pose) this.grue.rotation.y = .6 + sin(this.t * .1) * .3;
      // la vapeur froide de la fusée pleine, la fumée de l'épave
      if (!this.lance && s.plein && Math.random() < dt * 5) puff(X(PAD.u) + 3.4, FUS.y + 12 + Math.random() * 12, Z(PAD.w) + (Math.random() - .5) * 4, { n: 1, color: 0xffffff, size: .8, grow: 2, life: 2.4, rise: -.7, spread: .5, alpha: .45 });
      if (this.epave.visible && !this.tombe && Math.random() < dt * 4) puff(X(CRASH.u) + 1, 25, Z(CRASH.w), { n: 1, color: 0x55555f, size: .8, grow: 1.8, life: 2.6, rise: 2, spread: .4, alpha: .5 });
      if (this.epave.visible) this.epave.userData.tourne.rotation.y += dt * .3;
      var c = cine || s.etape >= 9 ? null : this.cible(); this.guide.visible = !!c; if (c) { this.guide.position.set(c[0], 22 + 35, c[1]); this.guide.material.opacity = (.16 + sin(this.t * 2) * .05) * min(1, O.dist(c[0], c[1]) / 12); }
      this.majVol(dt, O); this.majGarde(dt, O); this.majVaches(dt, O); this.majTour(dt, O); if (!cine) { this.majVannes(dt, O); this.majOreilles(dt, O); this.majSalle(dt, O); this.majMusique(dt, O); }
      if (this.rencT) this.plots.forEach(function (q) { q.g.visible = false; });
      if (cine) bande(''); else if (!this.occ) bande(this.objectif()); this.occ = false;
    }
  });
})();
