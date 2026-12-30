/* MEGA CHOOPS - LES TERRES VIVANTES : LES CONSTRUCTIONS (villages, cabanes, châteaux, temples, ruines)
   Tous les bâtisseurs sont dans MCTerres.batir et reçoivent un B (B.set, B.boite, B.get, B.sol, B.v).
   Pour les ruines, le réglage « ruine » va de 0 (tout neuf : pour les mondes du passé) à 1 (presque plus rien) :
     MCTerres.batir.chateau(B, { x, z, y, r, ruine: 0 })   le même château, entier.
   Dans toutes les maisons on peut entrer : porte ouverte, meubles, étage. */
(function () {
  'use strict';
  var MT = window.MCTerres, OC = window.MCOcean; if (!MT || !OC) return;
  var U = OC.outils, h2 = U.h2, bruit = U.bruit, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round, PI = Math.PI;
  var BA = MT.batir;

  // ---------- un repère tourné : u = de gauche à droite devant la façade, k = vers l'intérieur. (x, z) = milieu du bâtiment ----------
  function repere(B, x, z, face, w, d) {
    var ux = 1, uz = 0, kx = 0, kz = -1; if (face === 'N') { ux = -1; kz = 1; } else if (face === 'E') { ux = 0; uz = -1; kx = -1; kz = 0; } else if (face === 'O') { ux = 0; uz = 1; kx = 1; kz = 0; }
    var cu = bas(w / 2), ck = bas(d / 2);
    function en(u, k) { return [x + (u - cu) * ux + (k - ck) * kx, z + (u - cu) * uz + (k - ck) * kz]; }
    return { en: en, p: function (u, y, k, id) { var c = en(u, k); B.set(c[0], y, c[1], id); }, b: function (u0, y0, k0, u1, y1, k1, id) { for (var y = y0; y <= y1; y++) for (var k = k0; k <= k1; k++) for (var u = u0; u <= u1; u++) { var c = en(u, k); B.set(c[0], y, c[1], typeof id === 'function' ? id(u, y, k) : id); } } };
  }
  BA.repere = repere;

  // =====================================================================================
  //  1. LES MAISONS
  // =====================================================================================
  var STYLES = {
    ferme: function (v) { return { mur: v.CONCRETE, coin: v.WOOD, base: v.STONE, toit: v.ROOF, sol: v.PLANKS, bord: v.WOOD }; },
    pierre: function (v) { return { mur: v.STONE, coin: v.MARBLE, base: v.STONE, toit: v.ROOF, sol: v.PLANKS, bord: v.BRICK }; },
    brique: function (v) { return { mur: v.BRICK, coin: v.MARBLE, base: v.STONE, toit: v.PLANKS, sol: v.PLANKS, bord: v.WOOD }; },
    chalet: function (v) { return { mur: v.PLANKS, coin: v.BARK, base: v.STONE, toit: v.SNOW, sol: v.PLANKS, bord: v.BARK, raide: 1 }; },
    cabane: function (v) { return { mur: v.WOOD, coin: v.BARK, base: v.WOOD, toit: v.BARK, sol: v.PLANKS, bord: v.PLANKS, raide: 1 }; },
    feuille: function (v) { return { mur: v.PLANKS, coin: v.BARK, base: v.PLANKS, toit: v.JLEAVES, sol: v.PLANKS, bord: v.LEAVES, raide: 1 }; },
    sable: function (v) { return { mur: v.SAND, coin: v.MARBLE, base: v.MARBLE, toit: v.MARBLE, sol: v.MARBLE, bord: v.SAND, plat: 1 }; }
  };
  // maison(B, { x, z, y, face, w, d, et, style, genre }) ; genre : maison (défaut), auberge, atelier, grange, cabane
  BA.maison = function (B, o) {
    var v = B.v, S = STYLES[o.style || 'ferme'](v), w = o.w || 9, d = o.d || 8, et = o.et || 1, y = o.y || 22, R = repere(B, o.x, o.z, o.face || 'S', w, d), p = R.p, b = R.b, u, k, h, e, r = B.hasard(o.x * 31 + o.z * 17 + 7), H = y + et * 5 - 1, pu = bas(w / 2) - (o.genre === 'grange' ? 1 : 0), pl = o.genre === 'grange' ? 4 : 2, i;
    for (u = -1; u <= w; u++) for (k = -1; k <= d; k++) { var c = R.en(u, k); for (h = min(B.sol(c[0], c[1]), y - 1) - 1; h < y; h++) p(u, h, k, u < 0 || k < 0 || u === w || k === d ? v.GRAVEL : S.base); for (h = y; h < H + 9; h++) p(u, h, k, 0); }
    b(0, y - 1, 0, w - 1, y - 1, d - 1, S.sol);
    for (e = 0; e < et; e++) {
      var Y = y + e * 5;
      for (u = 0; u < w; u++) for (k = 0; k < d; k++) { var bo = u === 0 || k === 0 || u === w - 1 || k === d - 1, co = (u === 0 || u === w - 1) && (k === 0 || k === d - 1); for (h = 0; h < 4; h++) if (bo) p(u, Y + h, k, co ? S.coin : h === 0 && !e ? S.base : S.mur); p(u, Y + 4, k, bo ? S.coin : S.sol); }
      // les fenêtres
      for (u = 2; u < w - 2; u += 3) { if (e || abs(u - pu) > 1 && u !== pu + pl) { p(u, Y + 1, 0, v.WINDOW); p(u, Y + 2, 0, v.WINDOW); } p(u, Y + 1, d - 1, v.WINDOW); p(u, Y + 2, d - 1, v.WINDOW); }
      for (k = 2; k < d - 2; k += 3) { p(0, Y + 1, k, v.WINDOW); p(0, Y + 2, k, v.WINDOW); p(w - 1, Y + 1, k, v.WINDOW); p(w - 1, Y + 2, k, v.WINDOW); }
      for (u = 2; u < w - 1; u += 4) p(u, Y + 4, bas(d / 2), v.LAMP);
    }
    // la porte, son auvent et sa lampe
    for (u = pu; u < pu + pl; u++) for (h = 0; h < 3; h++) p(u, y + h, 0, 0);
    p(pu - 1, y + 3, -1, S.bord); for (u = pu; u < pu + pl; u++) p(u, y + 3, -1, S.bord); p(pu + pl, y + 3, -1, S.bord); p(pu - 1, y + 2, -1, v.GOLDLAMP);
    // le toit
    if (S.plat) { for (u = 0; u < w; u++) for (k = 0; k < d; k++) if ((u === 0 || k === 0 || u === w - 1 || k === d - 1) && (u + k) % 2 === 0) p(u, H + 1, k, S.coin); if (o.dome) for (u = 0; u < w; u++) for (k = 0; k < d; k++) for (h = 0; h < 6; h++) { var q = hyp(u - (w - 1) / 2, k - (d - 1) / 2, h); if (q < min(w, d) / 2 - .4 && q > min(w, d) / 2 - 1.7) p(u, H + 1 + h, k, o.dome === 1 ? v.ICEBRICK : v.GOLDBRICK); } }
    else for (k = -1; k <= d; k++) { var t = min(k + 1, d - k), th = S.raide ? t : bas(t * .75 + .3); for (u = -1; u <= w; u++) { p(u, H + th, k, S.toit); if (u >= 0 && u < w && t > 0 && k >= 0 && k < d) { if (u === 0 || u === w - 1) for (h = 1; h < th; h++) p(u, H + h, k, S.mur); } if (S.raide && t > 0) p(u, H + th - 1, k, u === 0 || u === w - 1 || u < 0 || u === w ? S.bord : S.toit); } }
    // les meubles
    var g = o.genre || 'maison';
    if (g !== 'grange') { var cu = w - 2, ck = d - 2; for (h = y; h < H + 7; h++) p(cu, h, ck, v.BRICK); p(cu - 1, y, ck, v.BRICK); p(cu, y, ck - 1, v.GOLDLAMP); p(cu, y + 1, ck - 1, v.BRICK); }   // la cheminée allumée
    if (g === 'maison' || g === 'cabane') {
      p(1, y, d - 2, v.MARBLE); p(1, y, d - 3, v.CARPET); if (w > 7) { p(2, y, d - 2, v.MARBLE); p(2, y, d - 3, v.CARPET); }                            // le lit
      p(w - 2, y, 1, v.PLANKS); p(w - 2, y + 1, 1, r() < .5 ? v.FLOWER_R : v.FLOWER_Y); if (d > 7) p(w - 2, y, 2, v.PLANKS);                                 // la table
      p(1, y, 1, v.BARK); p(1, y + 1, 1, v.BOARD);                                                                                                         // l'étagère
      for (u = pu; u < pu + 2; u++) for (k = 2; k < d - 2; k++) p(u, y - 1, k, v.CARPET);
    } else if (g === 'auberge') {
      for (u = 2; u < w - 4; u++) p(u, y, d - 4, v.WOOD); for (u = 1; u < w - 3; u += 2) { p(u, y, d - 2, v.BARK); p(u, y + 1, d - 2, r() < .5 ? v.GOLDLAMP : v.BOARD); }
      for (i = 0; i < 3; i++) { var tu = 2 + i * 4; if (abs(tu - pu) < 2) continue; if (tu < w - 2) { p(tu, y, 3, v.PLANKS); p(tu, y + 1, 3, v.LAMP); p(tu - 1, y, 3, v.CARPET); p(tu + 1, y, 3, v.CARPET); } }
    } else if (g === 'atelier') { for (u = 1; u < w - 2; u += 2) p(u, y, d - 2, u % 4 === 1 ? v.IRON : v.WOOD); p(1, y, 2, v.IRON); p(1, y + 1, 2, v.IRON); p(w - 2, y, 2, v.OBSIDIAN); p(1, y, 4, v.BRICK); }
    else if (g === 'grange') { for (u = 1; u < 4; u++) for (k = d - 4; k < d - 1; k++) for (h = 0; h < 3 - (u > 2 ? 1 : 0); h++) p(u, y + h, k, v.FARM); for (k = 2; k < d - 1; k++) if (k % 2) p(w - 2, y, k, v.WOOD); }
    // l'escalier et l'étage
    if (et > 1) for (e = 1; e < et; e++) { var Y2 = y + e * 5 - 5, su = e % 2 ? 1 : w - 2; for (i = 0; i < 5 && i < d - 3; i++) { for (h = 0; h <= i; h++) p(su, Y2 + h, 1 + i + (h < i && 0), h === i ? v.PLANKS : S.sol); if (i < 4) for (h = i + 1; h < i + 5; h++) p(su, Y2 + h, 1 + i, 0); }
      for (k = 1; k < 5; k++) p(su, Y2 + 4, k, k > 4 ? S.sol : 0); for (i = 0; i < 4; i++) p(su, Y2 + i, 1 + i, v.PLANKS); p(su, Y2 + 4, 5, S.sol);
      if (g === 'auberge') for (u = 3; u < w - 3; u += 3) { p(u, Y2 + 5, d - 2, v.MARBLE); p(u, Y2 + 5, d - 3, v.CARPET); } else { p(w - 3, Y2 + 5, 1, v.MARBLE); p(w - 3, Y2 + 5, 2, v.CARPET); p(3, Y2 + 5, d - 2, v.BARK); p(3, Y2 + 6, d - 2, v.BOARD); } }
    return R;
  };
  BA.puits = function (B, x, z, y) { var v = B.v, a, b; for (a = -2; a <= 2; a++) for (b = -2; b <= 2; b++) { var bo = max(abs(a), abs(b)) === 2; B.set(x + a, y - 1, z + b, v.STONE); if (max(abs(a), abs(b)) === 1) B.set(x + a, y, z + b, v.STONE); if (bo && abs(a) === 2 && abs(b) === 2) B.set(x + a, y - 1, z + b, v.MARBLE); } B.set(x, y - 1, z, v.ICEBRICK); B.set(x, y, z, v.WATER); [[-1, -1], [1, 1]].forEach(function (q) { for (var h = 1; h < 4; h++) B.set(x + q[0], y + h, z + q[1], v.WOOD); }); for (a = -2; a <= 2; a++) for (b = -2; b <= 2; b++) if (abs(a) + abs(b) < 4) B.set(x + a, y + 4, z + b, v.ROOF); B.set(x, y + 5, z, v.ROOF); };
  BA.lampe = function (B, x, z, y) { var v = B.v; B.set(x, y, z, v.STONE); for (var h = 1; h < 4; h++) B.set(x, y + h, z, v.WOOD); B.set(x, y + 4, z, v.GOLDLAMP); };
  BA.champ = function (B, x0, z0, x1, z1, y, n) { var v = B.v; for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) { var bo = x === x0 || x === x1 || z === z0 || z === z1; B.set(x, y - 1, z, bo ? v.GRASS : (x - x0) % 5 === 3 ? v.DIRT : v.FARM); if (bo) B.set(x, y, z, (x + z) % 2 ? v.WOOD : 0); else if ((x - x0) % 5 !== 3 && h2(x, z) < .85) B.set(x, y, z, n === 1 ? v.FLOWER_Y : n === 2 ? v.FLOWER_R : v.TUFT); } var m = bas((x0 + x1) / 2); B.set(m, y, z1, 0); B.set(m + 1, y, z1, 0); };
  BA.moulin = function (B, x, z, y) { var v = B.v; for (var h = 0; h < 16; h++) { var R = 4.4 - h * .11; for (var a = -5; a <= 5; a++) for (var b = -5; b <= 5; b++) { var d = hyp(a, b); if (d > R + .3) continue; B.set(x + a, y + h, z + b, d > R - .9 ? (h < 2 ? v.STONE : v.CONCRETE) : h % 5 === 4 ? v.PLANKS : 0); if (!h) B.set(x + a, y - 1, z + b, v.PLANKS); } } for (h = 0; h < 5; h++) for (a = -5; a <= 5; a++) for (b = -5; b <= 5; b++) if (hyp(a, b) < 4.2 - h) B.set(x + a, y + 16 + h, z + b, v.ROOF); for (h = 0; h < 3; h++) for (b = -1; b <= 0; b++) for (a = 3; a <= 5; a++) B.set(x + a, y + h, z + b, 0); [6, 11].forEach(function (q) { B.set(x + 3, y + q, z, v.WINDOW); B.set(x - 3, y + q, z, v.WINDOW); }); for (h = 0; h < 14; h++) { var an = h * .7; B.set(x + rond(cos(an) * 2.2), y + h, z + rond(sin(an) * 2.2), v.PLANKS); if (h % 5 === 4 || h % 5 === 3) { for (a = 1; a < 4; a++) B.set(x + rond(cos(an) * 2.2), y + h + a, z + rond(sin(an) * 2.2), 0); } } B.set(x, y + 4, z, v.LAMP); };

  // =====================================================================================
  //  2. LES RUINES : un filtre qui use ce que l'on construit
  // =====================================================================================
  // haut = hauteur totale de la construction. Rien n'est enlevé sous y0 + 1.
  BA.user = function (B, y0, haut, ruine, sable) {
    if (!ruine) return B; var v = B.v, C = Object.create(B), VIEUX = {}; [v.STONE, v.BRICK, v.MARBLE, v.CONCRETE, v.SAND].forEach(function (i) { VIEUX[i] = 1; });
    C.set = function (x, y, z, id) {
      if (id > 0 && y > y0) {
        var n = .5 + .5 * (bruit(x * .055 + 3, z * .055) * .65 + bruit(x * .16, z * .16 + 5) * .35), lim = y0 + haut * (1.25 - ruine) * (.18 + n * 1.05); if (y > lim + h2(x, z) * 1.5) return;
        if (y > y0 + 2 && bruit(x * .19 + y * .23, z * .19 - y * .16) > .74 - ruine * .22) return;
        if (id === v.ROOF || id === v.CARPET && h2(x + y, z) < ruine) return;
        if (id === v.PLANKS && h2(x * 3 + y, z * 5) < ruine * .55) return; if (id === v.WINDOW || id === v.LAMP) return;
      }
      if (VIEUX[id]) { var a = h2(x * 7 + y * 3, z * 5 - y * 11); if (!sable) { if (a < .2 * ruine) id = v.MOSS; else if (a < .32 * ruine) id = v.GRAVEL; } else if (a < .3 * ruine) id = v.SAND; }
      B.set(x, y, z, id);
    };
    C.boite = function (x0, ya, z0, x1, yb, z1, id) { for (var y = min(ya, yb); y <= max(ya, yb); y++) for (var z = min(z0, z1); z <= max(z0, z1); z++) for (var x = min(x0, x1); x <= max(x0, x1); x++) C.set(x, y, z, typeof id === 'function' ? id(x, y, z) : id); };
    // des blocs tombés, de l'herbe et du lierre dans un rond
    C.gravats = function (x, z, r, n) { var q = B.hasard(x * 13 + z * 7 + 1); for (var i = 0; i < n * ruine; i++) { var a = q() * 6.283, d = Math.sqrt(q()) * r, X = rond(x + cos(a) * d), Z = rond(z + sin(a) * d); if (B.get(X, y0 + 1, Z) > 0) continue; if (q() < .45) B.set(X, y0 + 1, Z, sable ? v.SAND : q() < .5 ? v.STONE : v.MOSS); else if (!sable) B.set(X, y0 + 1, Z, q() < .8 ? v.TUFT : v.FLOWER_B); if (q() < .12) B.set(X + 1, y0 + 1, Z, v.STONE); } };
    return C;
  };
  BA.pave = function (B, x, z, r, y, id, carre) { for (var a = -r; a <= r; a++) for (var b = -r; b <= r; b++) if (carre || hyp(a, b) <= r) { var h = min(B.sol(x + a, z + b), y - 1); for (var k = h; k < y - 1; k++) B.set(x + a, k, z + b, B.v.STONE); B.set(x + a, y - 1, z + b, typeof id === 'function' ? id(a, b) : id); for (k = y; k < y + 7; k++) if (B.get(x + a, k, z + b) < 0) B.set(x + a, k, z + b, 0); } };
  // une tour ronde avec un escalier en colimaçon ; porte = [dx, dz] vers l'extérieur
  BA.tour = function (B, x, z, y, R, h, o) {
    o = o || {}; var v = B.v, M = o.mur || v.STONE, a, b, k, d, Y;
    for (a = -R; a <= R; a++) for (b = -R; b <= R; b++) { d = hyp(a, b); if (d > R + .35) continue; for (k = -1; k <= h; k++) { var mur = d > R - 1.3; B.set(x + a, y + k, z + b, mur || k === -1 ? M : k % 6 === 5 && d > .5 ? v.PLANKS : k === h ? v.PLANKS : 0); } if (d > R - .9) { B.set(x + a, y + h + 1, z + b, M); if ((a + b) & 1) B.set(x + a, y + h + 2, z + b, M); } }
    for (k = 0; k <= h; k++) for (var q = 0; q < 2; q++) { var an = k * (R > 4 ? .42 : .6), r = R - 1.9 - q * .8, X = x + rond(cos(an) * r), Z = z + rond(sin(an) * r); B.set(X, y + k, Z, v.PLANKS); for (Y = 1; Y < 4; Y++) if (y + k + Y <= y + h) B.set(X, y + k + Y, Z, 0); }
    for (k = 3; k < h; k += 6) [[R, 0], [-R, 0], [0, R], [0, -R]].forEach(function (q) { B.set(x + q[0], y + k, z + q[1], 0); B.set(x + q[0], y + k + 1, z + q[1], 0); });
    (o.portes || []).forEach(function (q) { var py = y + (q[2] || 0); for (var t = R - 2; t <= R + 1; t++) for (var s = 0; s < 2; s++) for (k = 0; k < 3; k++) B.set(x + q[0] * t + (q[1] ? s : 0), py + k, z + q[1] * t + (q[0] ? s : 0), 0); });
    if (o.toit) for (k = 0; k <= R * 2 + 2; k++) for (a = -R - 1; a <= R + 1; a++) for (b = -R - 1; b <= R + 1; b++) { d = hyp(a, b); var rr = R + 1 - k * .5; if (d <= rr && d > rr - 1.6) B.set(x + a, y + h + 4 + k, z + b, v.ROOF); }
    if (o.toit) for (k = 1; k < 4; k++) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) { var t = rond(R * .66); B.set(x + q[0] * t, y + h + k, z + q[1] * t, M); });
  };

  // ---------- LE CHÂTEAU : murailles, 8 tours, châtelet, donjon à 4 étages, grande salle, chapelle, écuries, crypte ----------
  // o = { x, z, y (où l'on marche), r (demi-côté des murailles, 40 = méga château), ruine, sable }. La porte regarde le SUD.
  BA.chateau = function (B0, o) {
    var v = B0.v, x = o.x, z = o.z, y = o.y, r = o.r || 40, G = o.r && o.r < 32, B = BA.user(B0, y - 1, G ? 16 : 26, o.ruine || 0, o.sable), M = o.sable ? v.MARBLE : v.STONE, M2 = o.sable ? v.SAND : v.STONE, H = G ? 9 : 12, a, b, h, i, k, toit = !o.ruine;
    BA.pave(B0, x, z, r + 4, y, function (a, b) { var t = h2(a + 50, b + 70); return abs(a) < 4 && b > -4 ? v.GRAVEL : o.sable ? (t < .4 ? v.SAND : v.MARBLE) : o.ruine ? (t < .45 ? v.GRASS : t < .7 ? v.GRAVEL : v.MOSS) : t < .7 ? v.GRASS : v.GRAVEL; }, 1);
    // les murailles : 3 blocs d'épaisseur, un chemin de ronde, des créneaux
    function mur(x0, z0, x1, z1) { for (var X = x0; X <= x1; X++) for (var Z = z0; Z <= z1; Z++) { for (var h = -1; h <= H; h++) B.set(X, y + h, Z, h % 5 === 4 ? M : M2); } }
    mur(x - r, z - r, x + r, z - r + 2); mur(x - r, z + r - 2, x + r, z + r); mur(x - r, z - r, x - r + 2, z + r); mur(x + r - 2, z - r, x + r, z + r);
    for (a = -r; a <= r; a++) if (a & 1) for (h = 1; h < 3; h++) [[a, -r], [a, r], [-r, a], [r, a]].forEach(function (q) { B.set(x + q[0], y + H + h, z + q[1], M); });
    // les tours des coins et des milieux
    var RT = G ? 4 : 6, HT = G ? 14 : 20; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { BA.tour(B, x + q[0] * r, z + q[1] * r, y, RT, HT, { toit: toit, mur: M, portes: [[-q[0], 0], [0, -q[1], H + 1], [-q[0], 0, H + 1]] }); });
    if (!G) [[-1, 0], [1, 0], [0, -1]].forEach(function (q) { BA.tour(B, x + q[0] * r, z + q[1] * r, y, 5, 16, { toit: toit, mur: M, portes: [[-q[0], -q[1]]] }); });
    // les escaliers vers le chemin de ronde, de chaque côté de la porte
    [-1, 1].forEach(function (s) { for (i = 0; i <= H; i++) for (h = 0; h <= i; h++) for (k = 0; k < 2; k++) B.set(x + s * (r - 9 - i), y + h, z + r - 3 - k, M2); });
    // le châtelet : deux tours et un grand passage
    BA.tour(B, x - 7, z + r, y, 4, H + 5, { toit: toit, mur: M, portes: [[0, -1]] }); BA.tour(B, x + 7, z + r, y, 4, H + 5, { toit: toit, mur: M, portes: [[0, -1]] });
    B.boite(x - 3, y + 8, z + r - 3, x + 3, y + H + 3, z + r + 1, M); B0.boite(x - 3, y, z + r - 5, x + 3, y + 6, z + r + 5, 0); for (a = -2; a <= 2; a++) B0.set(x + a, y + 7, z + r, 0);
    if (!o.ruine) for (a = -3; a <= 3; a++) B0.set(x + a, y + 6, z + r, v.IRON);
    // le donjon
    var D = G ? 7 : 11, zd = z - bas(r * .38), N = G ? 2 : 4; B0.boite(x - D, y - 1, zd - D, x + D, y - 1, zd + D, v.MARBLE);
    for (k = 0; k < N; k++) { var Y = y + k * 6; for (a = -D; a <= D; a++) for (b = -D; b <= D; b++) { var bo = max(abs(a), abs(b)) >= D - 1; for (h = 0; h < 6; h++) B.set(x + a, Y + h, zd + b, bo ? (h === 5 ? M : M2) : h === 5 ? (k === N - 1 ? M : v.PLANKS) : 0); }
      for (a = -D + 3; a < D - 1; a += 4) [-D, D, -D + 1, D - 1].forEach(function (q) { for (h = 2; h < 4; h++) { B.set(x + a, Y + h, zd + q, toit && abs(q) === D ? v.WINDOW : 0); B.set(x + q, Y + h, zd + a, toit && abs(q) === D ? v.WINDOW : 0); } });
      // les escaliers : le long du mur, un côté puis l'autre
      var s = k % 2 ? 1 : -1; if (k < N - 1 || 1) for (i = 0; i < 6; i++) for (var e = 0; e < 2; e++) { var X = x + s * (D - 2 - e), Z = zd + (G ? 4 : 5) - i; for (h = 0; h <= i; h++) B.set(X, Y + h, Z, v.PLANKS); for (h = i + 1; h < i + 5; h++) B0.set(X, Y + h, Z, 0); } }
    for (a = -D; a <= D; a++) for (h = 0; h < 2; h++) if (!(a & 1)) [[a, -D], [a, D], [-D, a], [D, a]].forEach(function (q) { B.set(x + q[0], y + N * 6 + h, zd + q[1], M); });
    B0.boite(x - 1, y, zd + D - 1, x + 2, y + 3, zd + D, 0);
    // la salle du trône au rez-de-chaussée
    for (b = -D + 3; b < D; b++) for (a = 0; a < 2; a++) B0.set(x + a, y - 1, zd + b, v.CARPET); B.boite(x - 2, y, zd - D + 2, x + 3, y, zd - D + 4, v.MARBLE); B.boite(x, y + 1, zd - D + 2, x + 1, y + 1, zd - D + 2, v.GOLDBRICK); B.boite(x, y + 2, zd - D + 2, x + 1, y + 3, zd - D + 2, v.CARPET);
    if (!G) {
      [-6, 7].forEach(function (a) { [-5, 1, 6].forEach(function (b) { for (h = 0; h < 5; h++) B.set(x + a, y + h, zd + b, v.MARBLE); }); });
      if (toit) [[-D, -D], [D, -D], [-D, D], [D, D]].forEach(function (q) { BA.tour(B, x + q[0], zd + q[1], y + 18, 3, 9, { toit: 1, mur: M }); });
      // la grande salle à l'ouest, la chapelle à l'est, les écuries et la forge au sud
      var salle = function (x0, z0, x1, z1, hh, sol) { var L = x1 - x0; B0.boite(x0, y - 1, z0, x1, y - 1, z1, sol); for (var X = x0; X <= x1; X++) for (var Z = z0; Z <= z1; Z++) { var bo = X === x0 || X === x1 || Z === z0 || Z === z1; for (h = 0; h < hh; h++) B.set(X, y + h, Z, bo ? ((h === 2 || h === 3 || h === 4) && (X + Z) % 4 === 0 && (Z === z0 || Z === z1 ? X !== x0 && X !== x1 : Z !== z0 && Z !== z1) ? (toit ? v.WINDOW : 0) : M2) : 0); var t = min(X - x0, x1 - X); if (toit) { B.set(X, y + hh + t, Z, v.ROOF); if (Z === z0 || Z === z1) for (h = hh; h < hh + t; h++) B.set(X, y + h, Z, M2); } else if (Z % 5 === 0 && t < L / 3) B.set(X, y + hh + t, Z, v.WOOD); } };
      salle(x - 33, z - 12, x - 20, z + 18, 8, v.PLANKS); B0.boite(x - 20, y, z + 2, x - 20, y + 3, z + 4, 0); B.boite(x - 28, y, z - 6, x - 27, y, z + 13, v.WOOD); for (b = -5; b < 13; b += 3) { B.set(x - 28, y + 1, z + b, v.GOLDLAMP); B.set(x - 30, y, z + b, v.PLANKS); B.set(x - 25, y, z + b, v.PLANKS); }
      salle(x + 21, z - 10, x + 32, z + 12, 9, v.MARBLE); B0.boite(x + 21, y, z, x + 21, y + 4, z + 2, 0); for (b = 2; b < 11; b += 3) { B.boite(x + 23, y, z + b, x + 25, y, z + b, v.WOOD); B.boite(x + 28, y, z + b, x + 30, y, z + b, v.WOOD); } B.boite(x + 25, y, z - 8, x + 28, y + 1, z - 8, v.MARBLE); B.set(x + 26, y + 2, z - 8, v.GOLDLAMP); B.set(x + 27, y + 2, z - 8, v.GOLDLAMP);
      salle(x + 16, z + 20, x + 30, z + 27, 5, v.GRAVEL); B0.boite(x + 22, y, z + 20, x + 24, y + 3, z + 20, 0); for (a = 18; a < 29; a += 3) B.boite(x + a, y, z + 25, x + a, y + 1, z + 26, v.WOOD);
      salle(x - 30, z + 23, x - 18, z + 30, 5, v.STONE); B0.boite(x - 25, y, z + 23, x - 23, y + 3, z + 23, 0); B.set(x - 28, y, z + 28, v.OBSIDIAN); B.set(x - 20, y, z + 28, v.IRON); B.set(x - 21, y, z + 28, v.IRON);
      BA.puits(B, x - 10, z + 14, y);
      // la crypte : une dalle derrière le trône, un escalier, la salle du trésor sous le donjon
      if (o.crypte !== 0) { var yc = y - 12; B0.boite(x - 12, yc - 1, zd - 12, x + 12, yc + 6, zd + 8, v.STONE); B0.boite(x - 10, yc, zd - 10, x + 10, yc + 5, zd + 6, 0); for (a = -8; a <= 8; a += 4) [-8, -2, 4].forEach(function (b) { for (h = 0; h < 6; h++) B0.set(x + a, yc + h, zd + b, h === 3 ? v.LAMP : v.MARBLE); }); B0.boite(x - 10, yc - 1, zd - 10, x + 10, yc - 1, zd + 6, function (a, h, c) { return (a + c) & 1 ? v.MARBLE : v.STONE; });
        for (i = 0; i <= 12; i++) { B0.boite(x - 8, y - 1 - i, zd - 9 + i, x - 6, y - 1 - i, zd - 9 + i, v.STONE); B0.boite(x - 8, y - i, zd - 9 + i, x - 6, y + 3 - i, zd - 9 + i, 0); } }
    }
    if (B.gravats) B.gravats(x, z, r - 3, G ? 90 : 260);
  };

  // ---------- LE TEMPLE MAYA : une pyramide à degrés, 4 escaliers, un sanctuaire en haut, une chambre au milieu ----------
  BA.templeMaya = function (B0, o) {
    var v = B0.v, x = o.x, z = o.z, y = o.y, B = BA.user(B0, y + 3, 30, (o.ruine || 0) * .75), t, a, b, h, S = 24, i;
    BA.pave(B0, x, z, S + 8, y, function (a, b) { return h2(a, b + 9) < .3 ? v.MOSS : v.STONE; });
    for (t = 0; t < 6; t++) { var s = S - t * 3.5 | 0; for (a = -s; a <= s; a++) for (b = -s; b <= s; b++) for (h = 0; h < 3; h++) if (max(abs(a), abs(b)) > s - 5) B.set(x + a, y + t * 3 + h, z + b, h === 2 ? v.MARBLE : v.STONE); }
    B0.boite(x - 7, y + 17, z - 7, x + 7, y + 17, z + 7, v.MARBLE);
    for (i = 0; i < 19; i++) for (a = -2; a <= 3; a++) [[a, S + 1 - i], [a, -(S + 1 - i)], [S + 1 - i, a], [-(S + 1 - i), a]].forEach(function (q, n) { if (n && o.ruine && h2(i + n * 40, a) < o.ruine * .4) return; for (h = 0; h <= i && h < 18; h++) B0.set(x + q[0], y + h, z + q[1], h === i || h > i - 2 ? (a === -2 || a === 3 ? v.MARBLE : v.STONE) : v.STONE); });
    // le sanctuaire
    for (a = -5; a <= 6; a++) for (b = -5; b <= 5; b++) { var bo = a === -5 || a === 6 || abs(b) === 5; for (h = 0; h < 6; h++) if (bo) B.set(x + a, y + 18 + h, z + b, h === 4 ? v.GOLDBRICK : v.STONE); B.set(x + a, y + 24, z + b, v.STONE); if (abs(a - .5) < 4 && abs(b) < 4) B.set(x + a, y + 25, z + b, v.MARBLE); }
    [5, -5].forEach(function (b) { B0.boite(x - 1, y + 18, z + b, x + 2, y + 21, z + b, 0); }); B0.set(x, y + 18, z, v.GOLDBRICK); B0.set(x + 1, y + 18, z, v.GOLDBRICK);
    // la chambre du Jaguar, au coeur : un couloir au sud, au niveau du sol
    B0.boite(x - 9, y, z - 9, x + 9, y + 6, z + 9, 0); B0.boite(x - 10, y - 1, z - 10, x + 10, y - 1, z + 10, function (a, h, c) { return (a + c) & 1 ? v.JLEAVES : v.STONE; }); B0.boite(x - 10, y + 7, z - 10, x + 10, y + 7, z + 10, v.STONE);
    [-10, 10].forEach(function (q) { B0.boite(x + q, y, z - 10, x + q, y + 6, z + 10, v.STONE); B0.boite(x - 10, y, z + q, x + 10, y + 6, z + q, v.STONE); });
    B0.boite(x - 7, y, z + 10, x - 5, y + 3, z + S + 2, 0); B0.boite(x - 8, y, z + 10, x - 8, y + 3, z + S, v.STONE); B0.boite(x - 4, y, z + 10, x - 4, y + 3, z + S, v.STONE); B0.boite(x - 8, y + 4, z + 10, x - 4, y + 4, z + S - 1, v.STONE); [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(function (q) { B0.set(x + q[0], y, z + q[1], v.GOLDLAMP); });
    if (B.gravats) B.gravats(x, z, S + 7, 70);
  };
  // ---------- L'ARÈNE ROMAINE : 3 étages d'arches, des gradins, la piste de sable, les couloirs dessous ----------
  BA.arene = function (B0, o) {
    var v = B0.v, x = o.x, z = o.z, y = o.y, B = BA.user(B0, y + 1, 24, o.ruine || 0), a, b, h, RX = 38, RZ = 32;
    for (a = -RX - 2; a <= RX + 2; a++) for (b = -RZ - 2; b <= RZ + 2; b++) {
      var e = hyp(a / RX, b / RZ), d = (1 - e) * 35, an = Math.atan2(b / RZ, a / RX), arc = abs(((an / (2 * PI) * 48 + 480) % 1) - .5) < .26, porte = abs(b) < 3 && abs(a) > 10; if (e > 1.04) continue;
      B0.set(x + a, y - 1, z + b, d > 17 ? v.SAND : v.MARBLE); for (h = 0; h < 18; h++) B0.set(x + a, y + h, z + b, 0);
      if (d < 2) { for (h = 0; h < 17; h++) { var f = h % 5.7; if (porte && h < 6 || arc && f > .3 && f < 4) continue; B.set(x + a, y + h, z + b, h % 6 === 5 ? v.MARBLE : v.CONCRETE); } }
      else if (d < 16.5) { var g = min(12, bas((16.5 - d) * .85) + 2); if (porte) { for (h = 7; h < g; h++) B.set(x + a, y + h, z + b, v.CONCRETE); continue; } for (h = 0; h <= g; h++) { if (d < 6 && d > 2.2 && h < 4 && g > 5) continue; B.set(x + a, y + h, z + b, h === g ? (abs(((an / (2 * PI) * 16 + 160) % 1) - .5) < .06 ? v.STONE : v.MARBLE) : v.CONCRETE); } }
      else if (d < 17.4 && !porte) for (h = 0; h < 3; h++) B.set(x + a, y + h, z + b, v.BRICK);
    }
    if (B.gravats) B.gravats(x, z, 14, 40);
  };
  // ---------- LE TEMPLE ROMAIN : un socle à marches, des colonnes, un fronton ----------
  BA.templeRomain = function (B0, o) {
    var v = B0.v, x = o.x, z = o.z, y = o.y, B = BA.user(B0, y + 3, 15, o.ruine || 0), a, b, h, X = 10, Z = 16;
    for (h = 0; h < 3; h++) B0.boite(x - X - 3 + h, y + h, z - Z - 3 + h, x + X + 3 - h, y + h, z + Z + 3 - h, v.MARBLE); B0.boite(x - X, y + 3, z - Z, x + X, y + 16, z + Z, 0);
    for (a = -X; a <= X; a += 4) for (b = -Z; b <= Z; b += 4) if (abs(a) === X || abs(b) === Z) for (h = 3; h < 13; h++) { B.set(x + a, y + h, z + b, v.MARBLE); if (h === 3 || h === 12) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q) { B.set(x + a + q[0], y + h, z + b + q[1], v.MARBLE); }); }
    for (a = -X - 1; a <= X + 1; a++) for (b = -Z - 1; b <= Z + 1; b++) { if (max(abs(a) - X, abs(b) - Z) > -2) B.set(x + a, y + 13, z + b, v.MARBLE); var t = bas((X + 1 - abs(a)) * .5); B.set(x + a, y + 14 + t, z + b, v.ROOF); if (abs(b) > Z - 1) for (h = 14; h < 14 + t; h++) B.set(x + a, y + h, z + b, v.CONCRETE); }
    for (a = -6; a <= 6; a++) for (b = -11; b <= 9; b++) if (abs(a) === 6 || b === -11 || b === 9) for (h = 3; h < 13; h++) if (!(b === 9 && abs(a) < 3 && h < 9)) B.set(x + a, y + h, z + b, v.CONCRETE);
    B0.boite(x - 2, y + 3, z - 9, x + 2, y + 4, z - 7, v.MARBLE); B.boite(x - 1, y + 5, z - 9, x + 1, y + 9, z - 8, v.GOLDBRICK); B.boite(x, y + 10, z - 9, x, y + 11, z - 8, v.GOLDBRICK);
    if (B.gravats) B.gravats(x, z, 22, 50);
  };
  // ---------- un colosse assis, 22 blocs de haut ; enterre = combien de blocs sont sous le sable ----------
  BA.colosse = function (B, x, z, y, s, enterre, tete) {
    var v = B.v, Y = y - enterre, P = v.MARBLE, b = function (x0, y0, z0, x1, y1, z1, id) { for (var h = y0; h <= y1; h++) for (var a = x0; a <= x1; a++) for (var c = z0; c <= z1; c++) if (Y + h >= y - 2) B.set(x + a, Y + h, z + c * s, h2(a + h * 7 + x, c + z) < .14 ? v.SAND : id || P); };
    b(-6, 0, -6, 6, 1, 8, v.STONE); b(-5, 2, -6, 5, 13, -4); b(-4, 2, -3, -2, 7, 4); b(2, 2, -3, 4, 7, 4); b(-4, 2, 3, -2, 8, 5); b(2, 2, 3, 4, 8, 5); b(-4, 2, 6, -2, 2, 7); b(2, 2, 6, 4, 2, 7); b(-4, 8, -3, 4, 14, 1); b(-6, 9, -3, -5, 14, 1); b(5, 9, -3, 6, 14, 1); b(-6, 8, 0, -5, 9, 5); b(5, 8, 0, 6, 9, 5);
    if (tete) { b(-2, 15, -2, 2, 20, 2); b(-4, 15, -3, -3, 21, 1, v.GOLDBRICK); b(3, 15, -3, 4, 21, 1, v.GOLDBRICK); b(-3, 21, -3, 3, 22, 2, v.GOLDBRICK); b(-1, 18, 3, -1, 18, 3, v.OBSIDIAN); b(1, 18, 3, 1, 18, 3, v.OBSIDIAN); b(0, 13, 2, 0, 15, 3, v.GOLDBRICK); }
  };

  // =====================================================================================
  //  3. LES LIEUX
  // =====================================================================================
  function tampon(id, f, marge) { var l = MT.lieu(id), m = l.plat + (marge || 8); OC.tampon({ id: id, x0: l.x - m, z0: l.z - m, x1: l.x + m, z1: l.z + m, f: function (B) { f(B, l, B.v); } }); }
  MT.RUINES = { chateau: { f: 'chateau', r: 40, ruine: .38 }, fort: { f: 'chateau', r: 24, ruine: .45 }, citadelle: { f: 'chateau', r: 38, ruine: .4, sable: 1 }, jaguar: { f: 'templeMaya', ruine: .4 }, arene: { f: 'arene', ruine: .5 }, colisee: { f: 'arene', ruine: .5 }, colonnes: { f: 'templeRomain', ruine: .55 } };
  delete MT.RUINES.arene;
  Object.keys(MT.RUINES).forEach(function (id) { var r = MT.RUINES[id]; tampon(id, function (B, l) { BA[r.f](B, { x: l.x, z: l.z, y: l.h, r: r.r, ruine: r.ruine, sable: r.sable }); }); });

  tampon('val', function (B, l, v) {
    var y = l.h, m = BA.maison; function rang(z, a, b) { m(B, Object.assign({ x: -316, z: z, y: y, face: 'E' }, a)); m(B, Object.assign({ x: -284, z: z, y: y, face: 'O' }, b)); }
    rang(-776, { style: 'ferme' }, { style: 'pierre', et: 2 }); rang(-790, { style: 'brique', et: 2, d: 9 }, { style: 'ferme' }); rang(-822, { style: 'ferme', et: 2, d: 9 }, { style: 'brique' }); rang(-836, { style: 'pierre' }, { style: 'ferme', genre: 'atelier', w: 11 });
    m(B, { x: -317, z: -806, y: y, face: 'E', w: 15, d: 11, et: 2, style: 'pierre', genre: 'auberge' }); BA.puits(B, -288, -806, y); BA.pave(B, -290, -806, 5, y, v.GRAVEL); BA.puits(B, -289, -806, y);
    m(B, { x: -334, z: -776, y: y, face: 'E', w: 13, d: 12, style: 'brique', genre: 'grange' }); BA.moulin(B, -262, -790, y); BA.champ(B, -340, -802, -330, -786, y, 1); BA.champ(B, -343, -828, -330, -806, y, 0); BA.champ(B, -272, -826, -260, -808, y, 2);
    for (var z = -850; z < -765; z += 14) { BA.lampe(B, -306, z, y); BA.lampe(B, -294, z + 7, y); }
    B.boite(-307, y, -764, -307, y + 6, -764, v.WOOD); B.boite(-293, y, -764, -293, y + 6, -764, v.WOOD); B.boite(-307, y + 7, -764, -293, y + 7, -764, v.PLANKS); for (var a = -307; a <= -293; a += 2) B.set(a, y + 8, -764, v.FLOWER_R);
  });
  tampon('miroir', function (B, l, v) {
    var y = l.h, m = BA.maison; m(B, { x: -279, z: -1100, y: y, face: 'E', style: 'pierre', et: 2 }); m(B, { x: -279, z: -1086, y: y, face: 'E', style: 'ferme', w: 11, genre: 'auberge' }); m(B, { x: -279, z: -1072, y: y, face: 'E', style: 'brique' }); m(B, { x: -248, z: -1099, y: y, face: 'O', style: 'ferme', et: 2, d: 9 }); m(B, { x: -248, z: -1070, y: y, face: 'O', style: 'pierre' });
    for (var x = -254; x <= -206; x++) for (var a = 0; a < 3; a++) { B.set(x, 21, -1086 + a, v.PLANKS); if (x > -238 && x % 5 === 0 && a !== 1) { for (var h = 12; h < 21; h++) B.set(x, h, -1086 + a, v.WOOD); if (x % 10 === 0) { B.set(x, 22, -1086 + a, v.WOOD); B.set(x, 23, -1086 + a, v.LAMP); } } }
    B.boite(-212, 21, -1092, -206, 21, -1078, v.PLANKS); m(B, { x: -209, z: -1096, y: 22, face: 'S', w: 7, d: 7, style: 'cabane', genre: 'cabane' }); for (a = -1; a < 2; a += 2) for (h = 12; h < 21; h++) { B.set(-209 + a * 3, h, -1079, v.WOOD); }
    BA.lampe(B, -268, -1078, y); BA.lampe(B, -268, -1094, y); BA.lampe(B, -256, -1062, y); BA.lampe(B, -256, -1108, y); BA.champ(B, -300, -1096, -289, -1076, y, 1);
  }, 40);
  tampon('hautpic', function (B, l, v) {
    var y = l.h, m = BA.maison, x = l.x, z = l.z; m(B, { x: x - 18, z: z + 8, y: y, face: 'E', style: 'chalet', et: 2, d: 9 }); m(B, { x: x + 18, z: z + 8, y: y, face: 'O', style: 'chalet' }); m(B, { x: x - 20, z: z - 8, y: y, face: 'E', style: 'chalet' }); m(B, { x: x + 20, z: z - 8, y: y, face: 'O', style: 'chalet', et: 2, d: 9 }); m(B, { x: x, z: z - 22, y: y, face: 'S', style: 'chalet', w: 17, d: 12, et: 2, genre: 'auberge' }); m(B, { x: x - 20, z: z + 23, y: y, face: 'E', style: 'chalet', genre: 'atelier', w: 9 });
    BA.pave(B, x, z - 2, 6, y, v.STONE); MT.arbre('sapin', x, y, z - 3, .9, function (a, b, c, id) { B.set(a, b, c, id === v.SNOW && h2(a, c + b) < .3 ? v.GOLDLAMP : id); }, v); [[-9, 6], [9, 6], [-9, -10], [9, -10]].forEach(function (q) { BA.lampe(B, x + q[0], z + q[1], y); });
    for (var i = 0; i < 3; i++) { var X = x + 9 + i * 3, r = 1.6 - i * .4; for (var h = 0; h < 3; h++) { var rr = 1.5 - h * .45; for (var a = -2; a <= 2; a++) for (var b = -2; b <= 2; b++) if (hyp(a, b) <= rr) B.set(X + a, y + h, z + 24 + b, v.SNOW); } void r; B.set(X, y + 3, z + 24, v.OBSIDIAN); i++; }
  });
  // Bois-Perché : des plateformes dans les arbres, des ponts, un grand escalier autour du tronc du milieu
  var PLATES = [[0, 0, 7], [-22, -8, 6], [20, -12, 6], [-14, 18, 6], [18, 16, 6]], YP = 33; MT.PERCHE = { plates: PLATES, y: YP };
  tampon('perche', function (B, l, v) {
    var x = l.x, z = l.z, y = l.h, a, b, h, i;
    function pont(P, Q) { var dx = Q[0] - P[0], dz = Q[1] - P[1], L = hyp(dx, dz), n = L * 2; for (i = 0; i <= n; i++) { var t = i / n, X = x + P[0] + dx * t, Z = z + P[1] + dz * t, c = rond(YP - 1 - sin(t * PI) * 1.4); for (var s = -1; s <= 1; s++) { var ex = rond(X - dz / L * s), ez = rond(Z + dx / L * s); if (hyp(ex - x - P[0], ez - z - P[1]) < P[2] - 1 || hyp(ex - x - Q[0], ez - z - Q[1]) < Q[2] - 1) continue; B.set(ex, c, ez, v.PLANKS); if (B.get(ex, c + 1, ez) < 0) B.set(ex, c + 1, ez, 0); } [-2, 2].forEach(function (s) { var ex = rond(X - dz / L * s), ez = rond(Z + dx / L * s); if (B.get(ex, c + 1, ez) < 0 && i % 2) B.set(ex, c + 1, ez, v.WOOD); }); } }
    PLATES.forEach(function (P, n) {
      var X = x + P[0], Z = z + P[1], R = P[2]; for (h = y - 1; h < YP + 12; h++) for (a = -2; a <= 2; a++) for (b = -2; b <= 2; b++) if (hyp(a, b) < (n ? 1.9 : 2.6)) B.set(X + a, h, Z + b, h2(a + h, b) < .1 ? v.MOSS : v.BARK);
      for (a = -R; a <= R; a++) for (b = -R; b <= R; b++) { var d = hyp(a, b); if (d <= R + .3 && B.get(X + a, YP - 1, Z + b) !== v.BARK) { B.set(X + a, YP - 1, Z + b, v.PLANKS); if (d > R - .7) B.set(X + a, YP, Z + b, (a + b) & 1 ? v.WOOD : 0); } }
      for (h = -4; h <= 5; h++) for (a = -7; a <= 7; a++) for (b = -7; b <= 7; b++) { d = hyp(a, h * 1.35, b); if (d < 7 && d > 4 - (h2(a + h, b) < .4 ? 1 : 0)) if (B.get(X + a, YP + 14 + h, Z + b) < 0) B.set(X + a, YP + 14 + h, Z + b, h2(a, b + h) < .5 ? v.LEAVES : v.JLEAVES); }
    });
    PLATES.forEach(function (P, n) { if (n) pont(PLATES[0], P); }); pont(PLATES[1], PLATES[3]); pont(PLATES[2], PLATES[4]);
    // l'escalier autour du grand tronc (deux tours)
    for (i = 0; i <= (YP - y) * 2; i++) { var an = i * .3 + .4, hh = y + bas(i / 2); for (var q = 3; q <= 5; q++) { a = x + rond(cos(an) * q); b = z + rond(sin(an) * q); B.set(a, hh, b, v.PLANKS); for (h = 1; h < 4; h++) if (B.get(a, hh + h, b) !== v.BARK) B.set(a, hh + h, b, 0); } }
    // les maisonnettes sur les plateformes : un tour de murs autour du tronc
    PLATES.forEach(function (P, n) { if (!n) return; var X = x + P[0], Z = z + P[1], da = Math.atan2(-P[1], -P[0]); for (a = -4; a <= 4; a++) for (b = -4; b <= 4; b++) { var d = hyp(a, b); if (d > 4.4) continue; var pa = Math.atan2(b, a) - da; pa = abs(Math.atan2(sin(pa), cos(pa))); for (h = 0; h < 4; h++) if (d > 3.4) { if (!(pa < .42 && h < 3)) B.set(X + a, YP + h, Z + b, h > 0 && h < 3 && abs(pa - 1.6) < .2 ? v.WINDOW : v.PLANKS); } for (h = 4; h < 7; h++) if (d <= 5.2 - (h - 4) * 1.3 && d > 1.8) B.set(X + a, YP + h, Z + b, v.JLEAVES); } var c = cos(da + PI), s = sin(da + PI); B.set(X + rond(c * 2.9), YP, Z + rond(s * 2.9), v.CARPET); B.set(X + rond(cos(da + 2.2) * 2.9), YP, Z + rond(sin(da + 2.2) * 2.9), v.GOLDLAMP); B.set(X + rond(cos(da - 2.2) * 2.9), YP, Z + rond(sin(da - 2.2) * 2.9), v.BOARD); });
    BA.maison(B, { x: x - 6, z: z + 32, y: y, face: 'S', style: 'feuille', genre: 'atelier' }); BA.maison(B, { x: x + 12, z: z + 32, y: y, face: 'S', style: 'feuille' }); BA.lampe(B, x + 4, z + 24, y); BA.lampe(B, x - 4, z + 10, y);
  });
  tampon('puits', function (B, l, v) {
    var y = l.h, m = BA.maison, x = l.x, z = l.z; BA.pave(B, x, z, 9, y, function (a, b) { return (a + b) & 1 ? v.MARBLE : v.SAND; }); BA.puits(B, x, z, y);
    [[-20, -14, 'E', 9, 8, 2], [-20, 4, 'E', 9, 8, 1], [-6, -24, 'S', 11, 9, 2], [8, -23, 'S', 8, 8, 1], [22, -10, 'O', 9, 8, 1], [22, 6, 'O', 9, 9, 2], [-10, 24, 'N', 8, 8, 1]].forEach(function (q, n) { m(B, { x: x + q[0], z: z + q[1], y: y, face: q[2], w: q[3], d: q[4], et: q[5], style: 'sable', dome: n % 3 === 0 ? 1 : n === 2 ? 2 : 0, genre: n === 2 ? 'auberge' : n === 4 ? 'atelier' : 'maison' }); });
    [[-11, 13], [12, 14], [-13, -8]].forEach(function (q, n) { var X = x + q[0], Z = z + q[1]; [[0, 0], [4, 0], [0, 3], [4, 3]].forEach(function (c) { for (var h = 0; h < 3; h++) B.set(X + c[0], y + h, Z + c[1], v.WOOD); }); for (var a = 0; a < 5; a++) for (var b = 0; b < 4; b++) B.set(X + a, y + 3, Z + b, a & 1 ? v.CARPET : v.CONCRETE); for (a = 1; a < 4; a++) { B.set(X + a, y, Z, v.PLANKS); B.set(X + a, y + 1, Z, [v.FLOWER_R, v.FLOWER_Y, v.TUFT][(a + n) % 3]); } });
    [[-9, -9], [9, 9], [-9, 9], [9, -9]].forEach(function (q) { BA.lampe(B, x + q[0], z + q[1], y); }); for (var i = 0; i < 6; i++) MT.arbre('acacia', x + rond(cos(i * 1.05 + .5) * 32), y, z + rond(sin(i * 1.05 + .5) * 32), h2(i, 3), function (a, b, c, id) { B.set(a, b, c, id); }, v);
  });
  MT.LIEUX.forEach(function (l) { if (l.type === 'cabane') tampon(l.id, function (B, l, v) { BA.maison(B, { x: l.x, z: l.z, y: l.h, face: l.face, w: 7, d: 7, style: l.neige ? 'chalet' : l.id === 'c3' ? 'brique' : l.id === 'c6' ? 'ferme' : 'cabane', genre: 'cabane' }); var s = l.face === 'E' ? [5, 0] : l.face === 'O' ? [-5, 0] : [0, 5]; B.set(l.x + s[0] + (s[0] ? 1 : 3), l.h, l.z + s[1] + (s[0] ? 3 : 1), v.WOOD); B.set(l.x + s[0] + (s[0] ? 1 : -3), l.h, l.z + s[1] + (s[0] ? -3 : 1), v.STONE); B.set(l.x + s[0] + (s[0] ? 1 : -3), l.h + 1, l.z + s[1] + (s[0] ? -3 : 1), v.GOLDLAMP); if (l.id === 'c3') for (var i = 0; i < 5; i++) { var X = l.x - 9 + i * 4, Z = l.z + 9 + i % 2 * 3, H = 2 + i % 3; for (var h = 0; h < H; h++) B.set(X, l.h + h, Z, v.MARBLE); for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) B.set(X + a, l.h + H, Z + b, (a + b) & 1 || i % 2 ? v.CARPET : v.MARBLE); B.set(X, l.h + H + 1, Z, v.CARPET); } }); });

  // les petites ruines
  tampon('tour', function (B0, l, v) { BA.pave(B0, l.x, l.z, 10, l.h, function (a, b) { return h2(a, b) < .5 ? v.GRASS : v.MOSS; }); var B = BA.user(B0, l.h - 1, 26, .25); BA.tour(B, l.x, l.z, l.h, 6, 24, { portes: [[-1, 0]] }); });
  tampon('pt1', function (B0, l, v) { var B = BA.user(B0, l.h - 1, 18, .45); BA.tour(B, l.x, l.z, l.h, 5, 17, { portes: [[0, 1]] }); B.gravats(l.x, l.z, 9, 30); void v; });
  tampon('pt5', function (B0, l) { var B = BA.user(B0, l.h - 1, 16, .3); BA.tour(B, l.x, l.z, l.h, 5, 14, { portes: [[0, 1]] }); B.gravats(l.x, l.z, 9, 24); });
  tampon('pt2', function (B0, l, v) { var B = BA.user(B0, l.h - 1, 12, .4); BA.tour(B, l.x - 6, l.z, l.h, 3, 11, { portes: [[0, 1]] }); BA.tour(B, l.x + 6, l.z, l.h, 3, 11, { portes: [[0, 1]] }); B.boite(l.x - 3, l.h + 6, l.z - 1, l.x + 3, l.h + 8, l.z + 1, v.STONE); B0.boite(l.x - 2, l.h - 1, l.z - 1, l.x + 2, l.h - 1, l.z + 9, v.PLANKS); B.gravats(l.x, l.z, 10, 30); });
  tampon('pt3', function (B0, l, v) { var B = BA.user(B0, l.h - 1, 11, .45), a, b, h; for (a = -5; a <= 5; a++) for (b = -8; b <= 8; b++) { B0.set(l.x + a, l.h - 1, l.z + b, h2(a, b) < .5 ? v.MOSS : v.STONE); if (abs(a) === 5 || abs(b) === 8) for (h = 0; h < 9; h++) if (!(b === 8 && abs(a) < 2 && h < 4) && !((h > 2 && h < 6) && (abs(a) === 5 ? b % 4 === 0 : a % 3 === 0))) B.set(l.x + a, l.h + h, l.z + b, v.STONE); } B0.boite(l.x - 1, l.h, l.z - 6, l.x + 1, l.h, l.z - 6, v.MARBLE); B.gravats(l.x, l.z, 10, 40); });
  tampon('pt4', function (B0, l, v) { var B = BA.user(B0, l.h - 1, 16, .3), h, a; [-7, 7].forEach(function (s) { B.boite(l.x - 2, l.h, l.z + s - 2, l.x + 2, l.h + 12, l.z + s + 2, v.MARBLE); }); for (a = -7; a <= 7; a++) { h = 9 + rond(Math.sqrt(max(0, 49 - a * a)) * .5); B.boite(l.x - 2, l.h + h, l.z + a, l.x + 2, l.h + 14, l.z + a, v.MARBLE); } });
  tampon('pt6', function (B0, l, v) { var B = BA.user(B0, l.h - 1, 16, .35), a, h; [-8, 8].forEach(function (s) { B.boite(l.x + s - 2, l.h, l.z - 2, l.x + s + 2, l.h + 11, l.z + 2, v.STONE); }); for (a = -8; a <= 8; a++) { h = 8 + rond(Math.sqrt(max(0, 64 - a * a)) * .5); B.boite(l.x + a, l.h + h, l.z - 2, l.x + a, l.h + 14, l.z + 2, v.STONE); } });
  // l'aqueduc : de grandes arches entre l'arène et le château
  OC.tampon({ id: 'aqueduc', x0: -80, z0: -845, x1: 44, z1: -835, f: function (B0) { var v = B0.v, B = BA.user(B0, 23, 17, .42), x, h; for (x = -78; x <= 42; x++) { var t = ((x + 78) % 12), arc = 6 - abs(t - 6), s = B0.sol(x, -840); for (var z = -842; z <= -839; z++) { for (h = s - 1; h <= 37; h++) { if (t > 1 && t < 11 && h < 30 + min(4, arc * 1.2)) continue; B.set(x, h, z, h > 36 ? v.MARBLE : v.CONCRETE); } if (z === -842 || z === -839) B.set(x, 38, z, v.CONCRETE); } } } });
  // le Pont des Géants : la route passe au-dessus du bras de mer
  OC.tampon({ id: 'pont', x0: -350, z0: -600, x1: -306, z1: -500, f: function (B) {
    var v = B.v; function xd(z) { return z > -540 ? -330 + (z + 540) * (-8 / 40) : -330 + (z + 540) * (-4 / 40); }
    for (var z = -598; z <= -502; z++) { var d = abs(z + 550), H = d < 16 ? 30 : max(21, 30 - rond((d - 16) / 3.5)), c = rond(xd(z)); if (H < 22 && B.sol(c, z) >= 22) continue; for (var a = -6; a <= 6; a++) { var bord = abs(a) >= 5; for (var h = d > 13 ? min(20, B.sol(c + a, z)) - 1 : H - 1 - (d > 9 ? 1 : 0); h < H; h++) B.set(c + a, h, z, bord ? v.MARBLE : h === H - 1 ? (a === 0 && z % 6 < 3 ? v.LINEX : v.ROAD) : v.STONE); for (h = H; h < H + 6; h++) B.set(c + a, h, z, abs(a) === 6 && h < H + 2 - (z & 1) ? v.MARBLE : 0); } if (d % 16 === 14) [-6, 6].forEach(function (a) { for (h = H; h < H + 7; h++) B.set(c + a, h, z, v.MARBLE); B.set(c + a, H + 7, z, v.GOLDLAMP); }); }
  } });
  // la Vallée des Colosses : 6 statues en deux rangées, une tête tombée, l'entrée du tombeau
  tampon('colosses', function (B, l, v) { var x = l.x, z = l.z, y = l.h; [-16, 0, 16].forEach(function (a, i) { BA.colosse(B, x + a, z - 16, y, 1, [0, 5, 2][i], i !== 1); BA.colosse(B, x + a, z + 16, y, -1, [8, 1, 4][i], i !== 0); }); B.boite(x - 3, y - 1, z - 3, x + 1, y + 2, z + 1, v.MARBLE); B.boite(x - 4, y, z - 3, x - 4, y + 2, z + 1, v.GOLDBRICK); B.set(x - 2, y + 1, z + 2, v.OBSIDIAN); B.set(x, y + 1, z + 2, v.OBSIDIAN); });
  // l'Oasis Perdue
  tampon('oasisv', function (B, l, v) { for (var i = 0; i < 9; i++) { var a = i * .7, X = l.x + rond(cos(a) * 14), Z = l.z + rond(sin(a) * 14); MT.arbre('acacia', X, l.h, Z, h2(i, 8), function (p, q, s, id) { B.set(p, q, s, id === v.LEAVES ? v.JLEAVES : id); }, v); } BA.puits(B, l.x + 14, l.z + 10, l.h); });
  // l'arène de la Reine Scorpia : un cratère bordé de pierres noires et d'os
  tampon('arene', function (B, l, v) { for (var i = 0; i < 40; i++) { var a = i / 40 * 2 * PI, X = l.x + rond(cos(a) * 29), Z = l.z + rond(sin(a) * 29), H = 3 + bas(h2(i, 5) * 7); if (i % 10 < 2) continue; for (var h = 0; h < H; h++) { B.set(X, l.h + h, Z, h2(i, h) < .3 ? v.OBSIDIAN : v.STONE); if (h < H - 2) B.set(X + 1, l.h + h, Z, v.STONE); } } [[-12, 6], [10, -9], [4, 14]].forEach(function (q) { for (var k = 0; k < 5; k++) for (var h = 0; h < 5; h++) { if (h < 4) { B.set(l.x + q[0] + k * 2, l.h + h, l.z + q[1] - 2, v.MARBLE); B.set(l.x + q[0] + k * 2, l.h + h, l.z + q[1] + 2, v.MARBLE); } else for (var s = -1; s <= 1; s++) B.set(l.x + q[0] + k * 2, l.h + h, l.z + q[1] + s, v.MARBLE); } }); });
})();
