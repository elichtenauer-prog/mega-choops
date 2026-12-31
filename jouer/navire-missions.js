/* MEGA CHOOPS - Le Goéland : L'HISTOIRE À BORD (navire-missions.js)
   Le Goéland est en panne. On le réveille, on trouve un passager clandestin, on écoute la mer, on repousse un abordage,
   puis on prend la barre : sauvetage en mer et duel contre le Broyeur. À la fin, le navire est au joueur.
   État s (sauvé, partagé en duo) : uniquement des valeurs qui grandissent. ancT = place de l'ancre. Rien d'autre à garder.
   À deux : chaque étape se valide en lisant s, donc l'un ou l'autre peut la faire ; tout est faisable seul. */
(function () {
  'use strict';
  var OC = window.MCOcean, N = OC && OC.navire, P = OC && OC.navirePlan, X = OC && OC.navireModele; if (!N) return;
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, floor = Math.floor, hyp = Math.hypot, Y = P.Y, MER = OC.MER, L0 = Math.random;
  var O, K, g, V = {}, M = N.M = { pnj: {}, robots: [], mines: [], rad: [], att: 0, V: V };
  function S() { return N.m.s; }
  function fx(f, p, o) { var C = window.MCCine; if (C && C.FX && C.FX[f]) try { C.FX[f](p, o || {}); } catch (e) { } }
  function pt(u, y, w) { var m = N.monde(u, y, w); return [m.x, m.y, m.z]; }
  function bruit(n, o) { O.son(n, o); }
  function aller(n) { var s = S(); if (s.ch >= n) return; s.ch = n; N.m.sync(O); O.sauver(); }
  function T(c, z) { return O.toast(c, z || '#ffd34d', true); }

  // ================================================= LES MODÈLES =================================================
  function tas(f) { var b = new window.MCModeles.Tas(), gr = new K.Group(); f(b); b.fin(gr); return gr; }
  var MOD = {};
  function robot(gros) {
    var k = gros ? 'cric' : 'rob'; if (!MOD[k]) MOD[k] = { corps: tas(function (b) {
      var R = 0xa4532c, R2 = 0x7c3b20, F = 0x3a3f45; b.tour('metal', [[0, .62], [.3, .62], [.42, .75], [.46, 1.1], [.42, 1.4], [.3, 1.5], [0, 1.5]], 16, 0, 0, 0, R); [.8, 1.32].forEach(function (y) { b.tore('chrome', .43, .035, 0, y, 0, 0x8a8f94, PI / 2, 0, 0, 18, 5); }); b.box('mat', .3, .26, .06, 0, 1.08, -.44, F); [-.08, .08].forEach(function (x) { b.boule('lueur', .035, .035, .03, x, 1.12, -.48, x < 0 ? 0xff5a3a : 0xffd34d, 6); });
      b.boule('metal', .32, .3, .32, 0, 1.76, 0, R2, 14); b.box('mat', .5, .14, .14, 0, 1.8, -.24, F); b.boule('lueur', .1, .07, .06, 0, 1.8, -.32, 0xff3a2a, 10); b.box('mat', .3, .07, .08, 0, 1.6, -.28, 0xc8ccd0); b.nappe('toile', 6, 12, function (u, v) { var a = v * TAU, r = .34 * cos(u * 1.4); return [cos(a) * r, 1.84 + sin(u * 1.4) * .27, sin(a) * r]; }, gros ? 0x1c2a6a : 0xc8342c, {}); b.cyl('chrome', .02, .02, .3, .2, 2.1, .05, 0x8a8f94, 0, 0, -.3, 6); b.boule('lueur', .05, .05, .05, .25, 2.26, .05, 0xffd34d, 6);
      if (gros) { b.tour('mat', [[.5, 0], [.62, .06], [.3, .1], [.3, .4], [.12, .46]], 14, 0, 2.02, 0, 0x1c1f26); b.box('mat', .16, .14, .04, 0, 2.24, -.3, 0xf4f4f4); }
      b.cyl('metal', .1, .13, .5, .18, 1.2, .46, F); }), jambe: tas(function (b) { b.cyl('chrome', .07, .07, .5, 0, -.25, 0, 0x7a8086); b.boule('metal', .1, .1, .1, 0, -.02, 0, 0x7c3b20, 8); b.box('metal', .26, .14, .4, 0, -.55, -.05, 0x3a3f45); }), bras: tas(function (b) { b.boule('metal', .13, .13, .13, 0, 0, 0, 0x7c3b20, 9); b.cyl('chrome', .06, .06, .4, 0, -.22, 0, 0x7a8086); b.tour('chrome', [[.05, 0], [.16, -.04], [.16, -.2], [.1, -.24]], 10, 0, -.4, 0, 0x5a6068); [-.08, .08].forEach(function (x) { b.box('mat', .05, .2, .08, x, -.68, 0, 0x3a3f45); }); }) };
    var m = MOD[k], G = new K.Group(), c = m.corps.clone(), l = [m.jambe.clone(), m.jambe.clone()], a = [m.bras.clone(), m.bras.clone()]; G.add(c); l.forEach(function (q, i) { q.position.set(i ? .2 : -.2, .66, 0); G.add(q); }); a.forEach(function (q, i) { q.position.set(i ? .52 : -.52, 1.35, 0); G.add(q); }); var E = new K.Group(); E.add(G); if (gros) G.scale.setScalar(1.75); E.userData.p = { l: l, a: a }; return E;
  }
  function mine() { if (!MOD.mine) MOD.mine = tas(function (b) { b.boule('laque', 1.5, 1.5, 1.5, 0, .2, 0, 0x23272d, 18); b.tore('mat', 1.52, .1, 0, .2, 0, 0xc8342c, PI / 2, 0, 0, 24, 6); [[0, 1, 0], [1, .5, 0], [-1, .5, 0], [0, .5, 1], [0, .5, -1], [.7, -.5, .7], [-.7, -.5, .7], [.7, -.5, -.7], [-.7, -.5, -.7]].forEach(function (d) { var l = hyp(d[0], d[1], d[2]); b.boule('chrome', .2, .2, .2, d[0] / l * 1.62, .2 + d[1] / l * 1.62, d[2] / l * 1.62, 0x9aa2a8, 8); }); b.boule('lueur', .16, .16, .16, 0, 1.95, 0, 0xff3a2a, 8); }); return MOD.mine.clone(); }
  function radeau(i) {
    var G = tas(function (b) { b.nappe('laque', 26, 10, function (u, v) { var a = u * TAU, e = v * TAU; return [cos(a) * (2.4 + cos(e) * .5), .25 + sin(e) * .5, sin(a) * (2 + cos(e) * .5)]; }, function (u) { return floor(u * 12) % 2 ? 0xf27a22 : 0xffa23a; }, { auto: true, fermeU: true, fermeV: true }); b.box('mat', 4, .16, 3.2, 0, .1, 0, 0x5a4630); b.cyl('mat', .05, .05, 2.4, 0, 1.4, 1.2, 0x8a5c32); b.box('toile', .9, .55, .04, .5, 2.4, 1.2, 0xffffff); });
    [[{ haut: 0xffd34d, bas: 0x2a4a7a, cheveux: 0x6a3a1a, chapeau: 'paille' }, { haut: 0xff7ab0, bas: 0x4a2a6a, couettes: 1 }], [{ haut: 0x4d9a4a, bas: 0x3a3a3a, barbe: 0xc8c8c8, chapeau: 'marin' }, { haut: 0xf4f4f4, bas: 0x2a6ac8, chauve: 1, lunettes: 1 }], [{ haut: 0xe8762c, bas: 0x2a2f3a, chapeau: 'bandana' }, { haut: 0x7fd0ff, bas: 0xffffff, cheveuxLongs: 1, taille: .75 }]][i % 3].forEach(function (q, n) { var p = OC.perso(K, q); p.position.set(n ? .8 : -.8, .2, n ? .3 : -.2); p.rotation.y = n ? -.4 : .5; G.add(p); }); return G;
  }
  function pieuvre() {
    var G = new K.Group(), r = new K.Group(); r.add(tas(function (b) { b.boule('laque', .42, .5, .42, 0, .82, 0, 0xe06ab0, 16); b.boule('laque', .36, .22, .36, 0, .42, 0, 0xe06ab0, 14); [-.16, .16].forEach(function (x) { b.boule('laque', .13, .15, .09, x, .8, -.36, 0xffffff, 10); b.boule('mat', .07, .09, .05, x, .79, -.43, 0x1a1420, 8); b.boule('lueur', .02, .03, .02, x + .03, .84, -.475, 0xffffff, 5); b.boule('mat', .07, .04, .03, x * 1.7, .66, -.36, 0xff9ad0, 7); }); b.tore('mat', .06, .018, 0, .62, -.4, 0x8a2a5a, 0, 0, PI, 10, 5, PI); [[.2, 1.1, -.2], [-.24, 1.06, -.1], [.1, 1.24, .1]].forEach(function (q) { b.boule('mat', .06, .04, .06, q[0], q[1], q[2], 0xff9ad0, 7); }); for (var i = 0; i < 8; i++) { var a = i / 8 * TAU + .2, Q = []; for (var k = 0; k <= 6; k++) { var d = .2 + k * .11; Q.push([cos(a + k * .07) * d, .34 - k * .055 + (k > 4 ? (k - 4) * .08 : 0), sin(a + k * .07) * d]); } b.tube('laque', Q, [.12, .11, .1, .085, .07, .05, .02], 0xd05aa0, 8); } })); G.add(r); G.userData = { height: 1.4, root: r }; return G;
  }
  // le Broyeur : un cuirassé de ferraille de 64 m, une gueule de requin à l'avant et une scie géante qui tourne
  function broyeur() {
    var R = 0x9a4a26, R2 = 0x6a5146, F = 0x33383e, C = 0xb4bac0, J = 0xe0a82a, Z0 = -31, Z1 = 31;
    var larg = function (z) { var u = (z - Z0) / (Z1 - Z0); return u < .42 ? .5 + 6.7 * sin(u / .42 * PI / 2) : 7.2 - 1.6 * Math.pow((u - .42) / .58, 2); }, haut = function (z) { var u = (z - Z0) / (Z1 - Z0); return 4 + (u < .4 ? 3.4 * Math.pow(1 - u / .4, 1.6) : 0); };
    var G = tas(function (b) {
      var i, s, z; b.nappe('metal', 40, 22, function (u, v) { var z = Z0 + u * (Z1 - Z0), a = (v - .5) * PI, h = haut(z), f = Math.pow(cos(a), .55); return [sin(a) * larg(z) * (1 - f * .25), h - f * (h + 3.4), z + (1 - Math.min(1, u / .3)) * f * 6]; }, function (u, v) { return v > .28 && v < .72 ? 0x4a2320 : X.has(floor(u * 16), floor(v * 9)) > .66 ? R2 : R; }, { auto: true });
      b.nappe('mat', 40, 2, function (u, v) { var z = Z0 + u * (Z1 - Z0); return [(.5 - v) * 2 * larg(z), haut(z) - .5, z]; }, F, { auto: true });
      [-1, 1].forEach(function (s) { b.tube('metal', [-30.5, -26, -21, -15, -8, 0, 10, 20, 30].map(function (z) { return [s * larg(z), haut(z) + .05, z]; }), .34, J, 7);
        // la gueule : une bande noire et deux rangées de dents
        for (i = 0; i < 9; i++) { z = -28.4 + i * 1.75; var x = s * (larg(z) * .985 + .1), dx = larg(z + 1) - larg(z - 1), an = s * Math.atan2(dx, 2); b.box('mat', .3, 2.5, 1.95, x, 3.1 + (9 - i) * .16, z, 0x14100e, 0, an, 0, 0); [1, -1].forEach(function (q) { b.dans(x + s * (q > 0 ? .22 : .5), 3.1 + (9 - i) * .16 + q * 1.05, z, 0, an, q > 0 ? PI : 0, 0, function () { b.cyl('chrome', .02, .62, 1.35, 0, .6, 0, 0xf0f0ea, 0, 0, 0, 5); }); }); }
        // l'œil en colère
        z = -21.5; b.dans(s * (larg(z) + .5), 5.9, z, 0, s * .45, 0, 0, function () { b.boule('lueur', .28, .95, 1.25, 0, 0, 0, 0xffc22a, 14); b.boule('mat', .34, .5, .38, 0, -.05, 0, 0x14100e, 10); b.box('metal', .5, .6, 3.4, s * .1, .85, 0, F, .38, 0, 0, .04); });
        // blindage rapiécé, hublots, pneus
        for (i = 0; i < 8; i++) { z = -9 + i * 5; var w = larg(z); b.box('metal', .3, 2.6 + X.has(i, 7) * 1, 4.1, s * (w + .02), 2.7, z, [R2, R, 0x7a6a3a, 0x4a5a62][floor(X.has(i, s + 3) * 4)], (X.has(i, 9) - .5) * .12, 0, 0, .06); [[-1.7, 1], [1.7, 1], [-1.7, -1], [1.7, -1]].forEach(function (q) { b.boule('chrome', .13, .13, .13, s * (w + .2), 2.7 + q[1] * 1, z + q[0], C, 6); }); if (i % 2) b.tore('mat', .85, .32, s * (w + .4), 1.4, z + 2.5, 0x17181a, 0, PI / 2, 0, 16, 7); else b.boule('lueur', .1, .38, .38, s * (w + .2), 2.9, z, 0xffb03a, 10); }
        for (i = 0; i < 6; i++) b.cyl('chrome', .02, .32, 2.2, s * (larg(-6 + i * 6) + .7), 4.6, -6 + i * 6, C, 0, 0, -s * 1.1, 6);
      });
      b.box('metal', 10.9, 5.2, .5, 0, 1.5, 30.9, R2, 0, 0, 0, .05); b.box('mat', 7, .5, .1, 0, 3, 31.2, J, 0, 0, 0, 0); for (i = 0; i < 5; i++) { b.cyl('metal', .55, .55, 1.3, [-4.4, -3.2, 4.2, 4.6, -4.8][i], 4.2, [-5, -5.6, -3, 17, 18][i], [0xc8342c, 0x3a6a8a, 0xe0a82a, 0x3a6a8a, 0xc8342c][i], 0, 0, 0, 12); b.box('metal', 1.6, 1.4, 1.6, [2, -2, -4, 4, 0][i], 4.2, [-17, -4, 19.5, 20, -18.4][i], [R, 0x7a6a3a, R2, 0x4a5a62, R2][i], 0, i, 0, .08); }
      // le château, sur trois étages, passerelle aux yeux rouges
      b.box('metal', 9.4, 4.4, 15, 0, 5.8, 9, R2, 0, 0, 0, .25); b.box('metal', 7.4, 3.4, 10.5, 0, 9.6, 8.4, R, 0, 0, 0, .25); b.box('metal', 8.6, .5, 11.6, 0, 11.4, 8.2, F, 0, 0, 0, .1); b.box('metal', 5.8, 2.2, 6, 0, 12.6, 9.4, R2, 0, 0, 0, .2);
      [-2.3, 0, 2.3].forEach(function (x) { b.box('lueur', 1.7, 1, .12, x, 9.9, 3.12, 0xff4a22, 0, 0, x * -.05, 0); }); for (i = 0; i < 4; i++) [-1, 1].forEach(function (s) { b.boule('lueur', .1, .36, .36, s * 4.74, 6.4, 3.6 + i * 3.4, 0xffb03a, 10); b.box('mat', .12, .5, 11.6, s * 4.3, 12.2, 8.2, J, 0, 0, 0, 0); });
      [[-2.6, 17.2, 8.4], [2.6, 17.2, 7], [0, 20, 5.4]].forEach(function (q) { b.tour('metal', [[1.3, 0], [1.05, q[2] * .8], [1.35, q[2] * .84], [1.35, q[2]], [.95, q[2]]], 16, q[0], 5, q[1], F); b.tore('mat', 1.12, .2, q[0], 5 + q[2] * .62, q[1], J, PI / 2, 0, 0, 18, 6); });
      b.tube('metal', [[-4.9, 4.4, 4], [-5.6, 8, 5], [-4.4, 9.2, 12], [-2.6, 9, 17]], .4, 0x8a5a2a, 8); b.tube('metal', [[4.9, 4.4, 14], [5.5, 8.6, 12], [3.6, 12, 11]], .34, 0x8a5a2a, 8);
      // la grue et son crochet, le mât et le pavillon
      b.cyl('metal', .5, .7, 6, 3.6, 7, 27, J, 0, 0, 0, 10); b.tube('metal', [[3.6, 10, 27], [-4, 13.5, 29.5]], .3, J, 6); b.tube('mat', [[-4, 13.5, 29.5], [-4, 8.6, 29.5]], .07, 0x17181a, 5); b.tore('chrome', .6, .16, -4, 8, 29.5, C, 0, 0, -.8, 12, 6, PI * 1.4);
      b.tube('mat', [[0, 13.6, 12.6], [0, 24, 12.6]], .18, F, 6); b.box('toile', .06, 2.8, 4.4, 0, 22.2, 14.9, 0x17171d); [-1, 1].forEach(function (s) { b.boule('mat', .06, .85, .85, s * .05, 22.4, 14.9, 0xf4f4f4, 12); b.box('mat', .07, .5, .8, s * .05, 21.5, 14.9, 0xf4f4f4); [-.32, .32].forEach(function (q) { b.boule('mat', .06, .2, .2, s * .09, 22.45, 14.9 + q, 0x17171d, 7); }); });
    });
    // la scie : un disque denté sur un bras, à l'étrave
    var sc = tas(function (b) { b.cyl('chrome', 3.1, 3.1, .3, 0, 0, 0, 0xaab2b8, 0, 0, PI / 2, 30); b.cyl('metal', 1, 1, .7, 0, 0, 0, 0xc8342c, 0, 0, PI / 2, 18); for (var i = 0; i < 16; i++) b.dans(0, 0, 0, i / 16 * TAU, 0, 0, 0, function () { b.cyl('chrome', .03, .7, 1.3, 0, 3.5, .3, 0xe4e8ea, .5, 0, 0, 4); }); }); sc.position.set(0, 6.4, -34.6); G.add(sc);
    G.add(tas(function (b) { [-1, 1].forEach(function (s) { b.tube('metal', [[s * 1.6, 7.4, -27], [s * .9, 7.6, -31], [s * .6, 6.4, -34.6]], .42, 0xe0a82a, 8); }); }));
    var t = [[0, 4.4, -10], [0, 3.5, 24]].map(function (q) { var T = X.tourelle(1.35); T.position.set(q[0], q[1], q[2]); G.add(T); return T; }); var ch = tas(function (b) { b.cyl('metal', 2, 2.3, 3.4, 0, 1.7, 0, 0x5a4a42, 0, 0, 0, 20); b.boule('lueur', 1.75, 1.5, 1.75, 0, 3.6, 0, 0xff7a2a, 16); [0, 1, 2].forEach(function (i) { b.tore('chrome', 2.2, .15, 0, .6 + i, 0, 0x9aa0a6, PI / 2, 0, 0, 22, 6); }); }); ch.position.set(0, 13.6, 8.2); G.add(ch); G.userData = { t: t, ch: ch, sc: sc }; var E = new K.Group(); E.add(G); E.userData = G.userData; return E;
  }

  // ================================================= LES GENS DU BORD =================================================
  function gens() {
    var uni = 0x23406e, H = [
      ['cormoran', 'Commandant Cormoran', '⚓', '#23406e', .8, { chapeau: 'marin', couleurChapeau: 0xffd34d, barbe: 0xe8e8e8, moustache: 0xe8e8e8, haut: uni, bas: 0x1a2440, ceinture: 0xffd34d, cheveux: 0xe8e8e8, taille: 1.08 }, -8, Y.H, 40, -PI / 2, cormoran],
      ['boulon', 'Mécano Boulon', '🔧', '#b0602a', .9, { chapeau: 'casque', couleurChapeau: 0xf2c230, haut: 0xe8762c, bas: 0x3a4a5a, salopette: 0x3a4a5a, moustache: 0x4a2a1a }, 1.5, Y.A, 46.5, 0, boulon],
      ['ragout', 'Chef Ragoût', '🍲', '#b03a3a', .7, { haut: 0xffffff, bas: 0x3a3a44, chauve: 1, moustache: 0x2a1a12, foulard: 0xd23b3b, taille: 1.1 }, -5, Y.B, -7.5, -PI / 2, ragout],
      ['bigoudi', 'Enseigne Bigoudi', '🎧', '#2f8f6a', 1.3, { haut: uni, bas: 0x1a2440, couettes: 1, cheveux: 0xb0502a, lunettes: 1, taille: .95 }, 11.2, Y.I2, 1.5, -PI / 2, bigoudi],
      ['poudre', 'Quartier-Maître Poudre', '🎯', '#6a7a3a', .85, { haut: 0x5f7a4a, bas: 0x3a4a30, chapeau: 'casque', couleurChapeau: 0x4a5a3a, peau: 0x8a5a3a, taille: 1.12 }, 3.5, Y.B, 2.5, PI / 2, poudre],
      ['compresse', 'Docteure Compresse', '🩺', '#2aa7a0', 1.2, { haut: 0xf4f8f8, bas: 0x7fc4b4, chignon: 1, cheveux: 0x3a2a4a, lunettes: 1 }, -5.5, Y.B, 8, -PI / 2, docteure],
      ['pompon', 'Matelot Pompon', '🧽', '#3a7ac8', 1.15, { haut: 0xf4f4f4, rayures: 0x2a6ac8, bas: 0xf4f4f4, chapeau: 'marin' }, -13, Y.PONT, 28, 0, blabla(["Le pont fait 126 mètres. Et devine qui le lave ? Moi ! Avec UNE brosse.", "Un avion qui atterrit, ça ne fait pas peur. Une mouette qui vise, si."])],
      ['dodo', 'Matelot Dodo', '😴', '#5a5aa0', .95, { haut: 0xf4f4f4, rayures: 0xd23b3b, bas: 0x23406e, cheveux: 0x2a2230 }, -4.5, Y.B, -36, PI / 2, blabla(["Chuuut... Ici c'est le dortoir. 24 couchettes, 23 ronfleurs. Le 24e, c'est moi.", "J'ai entendu des petits bruits de ventouses cette nuit. Flop, flop, flop..."])],
      ['frite', 'Matelot Frite', '🍟', '#c08a2a', 1.25, { haut: 0xf4f4f4, rayures: 0x2f9a6a, bas: 0x23406e, chapeau: 'marin' }, -4, Y.B, -25, PI / 2, blabla(["Aujourd'hui : ragoût. Hier : ragoût. Demain, on parle d'un ragoût surprise.", "Si tu trouves un insigne doré caché dans le navire, ramasse-le ! Il y en a 5."])]
    ];
    H.forEach(function (h) { var n = O.pnj({ id: 'nv-' + h[0], nom: h[1], ico: h[2], col: h[3], pitch: h[4], look: h[5], x: 0, y: h[7], z: 0, parler: h[10], marque: function () { return marque(h[0]); } }); M.pnj[h[0]] = n; n.f = N.fixe(n, h[6] + .001, h[7], h[8], h[9]); });
    var gr = pieuvre(); M.pnj.grib = O.pnj({ id: 'nv-grib', nom: 'Gribouille', ico: '🐙', col: '#d05aa0', pitch: 2, modele: gr, x: 0, y: 14, z: 0, parler: gribouille, marque: function () { return S().ch === 2 ? '!' : null; } }); M.pnj.grib.f = N.fixe(M.pnj.grib, .5, Y.A, -52, PI);
    var cr = robot(true); M.pnj.cric = O.pnj({ id: 'nv-cric', nom: 'Capitaine Cric', ico: '🤖', col: '#a4532c', pitch: .5, modele: cr, x: 0, y: 19, z: 0, parler: blabla(["GRRR. Bip. Tu as gagné, moussaillon. Mais le Broyeur, lui, n'a peur de rien !", "On est bien, dans cette prison. Il y a un lit. Je n'avais jamais eu de lit. Bip."]) }); M.pnj.cric.f = N.fixe(M.pnj.cric, 5.7, Y.B, -54, PI / 2);
  }
  function blabla(L) { var i = -1; return function (n) { i = (i + 1) % L.length; n.dire(L[i], 7); }; }
  function marque(id) { var c = S().ch, s = S(); return id === 'cormoran' ? (c === 0 || c === 7 ? '!' : c === 1 || c === 5 ? '?' : null) : id === 'boulon' ? (c === 1 && !s.vannes ? '!' : null) : id === 'ragout' ? (c === 2 && !s.traces ? '!' : null) : id === 'bigoudi' ? (c === 3 && !V.sonar ? '!' : c >= 8 && !V.pat ? '!' : null) : id === 'poudre' ? (c >= 2 && !s.tirRec ? '!' : null) : null; }
  function place(id, u, y, w, yaw) { var n = M.pnj[id], f = n && n.f; if (!f || f.u === u && f.w === w && f.y === y) return; f.u = u; f.y = y; f.w = w; f.yaw = yaw; f.pose = 0; if (N.on) { var m = N.monde(u, y, w); n.va(m.x, m.y, m.z); n.yaw0 = N.yaw() + yaw; } }

  function cormoran(n) {
    var s = S();
    if (s.ch === 0) { scenePanne(function () { aller(1); n.dire("Enfin quelqu'un ! Je suis le Commandant Cormoran, et voici LE GOÉLAND : 180 mètres, et... plus une seule lampe. Le Cœur du navire s'est arrêté cette nuit. Descends voir le Mécano Boulon, tout en bas, dans la salle des machines. Suis les flèches jaunes au sol !", 15); T('🔦 Mission : réveille le Goéland. Descends à la salle des machines'); }); }
    else if (s.ch === 1) n.dire("Il fait noir comme dans un encrier ! Descends deux ponts plus bas et ouvre les 4 vannes, de la plus FROIDE à la plus CHAUDE.", 8);
    else if (s.ch === 2) n.dire("Les lumières sont revenues, bravo ! Mais le Chef Ragoût crie dans la cuisine : quelqu'un vole ses gâteaux. Va voir, un pont plus bas.", 8);
    else if (s.ch === 3) n.dire("L'Enseigne Bigoudi entend quelque chose de bizarre au sonar. Elle est juste un étage en dessous.", 7);
    else if (s.ch === 4) n.dire("À l'abordage ! Les robots de ferraille sont à bord ! Protège le navire, Éclaireur !", 6);
    else if (s.ch === 5) n.dire("Tu as entendu le SOS ? Des gens attendent sur des radeaux. Prends la BARRE, là, devant la grande vitre. Oui, toi. Aujourd'hui, c'est toi qui pilotes !", 10);
    else if (s.ch === 6) n.dire("Le Broyeur nous attend au large. Reprends la barre et vise d'abord ses deux canons !", 7);
    else if (s.ch === 7) ceremonie(n);
    else n.dire(["Capitaine sur la passerelle ! Le Goéland est à toi : prends la barre quand tu veux, et jette l'ancre où tu veux.", "Mon coffre est dans ma cabine, au pont de vie. Il est à toi, je n'ai plus de place pour mes chaussettes.", "L'Enseigne Bigoudi reçoit encore des appels à l'aide. Va la voir si tu veux partir en patrouille !"][(M.cq = (M.cq || 0) + 1) % 3], 9);
  }
  function boulon(n) {
    var s = S();
    if (s.ch < 1) n.dire("Hein ? Qui va là ? Je ne vois rien ! Va d'abord parler au Commandant, dans le hangar.", 6);
    else if (s.ch === 1 && s.vannes < 4) n.dire("Le Cœur est gelé ! Il faut le réchauffer DOUCEMENT : ouvre mes 4 vannes en commençant par la plus froide, puis de plus en plus chaud. Le nombre de degrés est écrit au-dessus de chaque roue. Si tu te trompes, pschiiit !", 12);
    else if (s.ch === 1) n.dire("Les tuyaux chantent ! Va vite dans la salle du CŒUR, au bout du couloir vers l'avant, et relance-le !", 7);
    else n.dire(["Écoute ça : vroum vroum vroum. C'est la plus belle chanson du monde.", "Deux turbines, 80 000 chevaux. Et pas un seul crottin !"][(M.bq = (M.bq || 0) + 1) % 2], 7);
  }
  function ragout(n) {
    var s = S();
    if (s.ch < 2) n.dire("Plus de courant, plus de four ! Mon ragoût est froid. Aide le Mécano Boulon, tout en bas !", 6);
    else if (s.ch === 2 && !s.traces) { s.traces = 1; n.dire("On m'a volé 12 gâteaux ! Et regarde par terre : des TRACES MOUILLÉES, toutes rondes. Des ventouses ! Suis-les jusqu'au bout, elles brillent en bleu. Moi, j'ai peur.", 11); T('🔎 Mission : suis les traces bleues qui partent de la cuisine'); }
    else if (s.ch === 2) n.dire("Les traces partent dans la coursive, vers l'avant du navire. Suis les ronds bleus !", 6);
    else { n.dire(["Gribouille mange maintenant à table, avec 8 fourchettes. C'est très bien élevé, une pieuvre.", "Tiens, un bol de ragoût ! Ça répare tout, même les genoux."][(M.rq = (M.rq || 0) + 1) % 2], 7); O.soigner(); }
  }
  function docteure(n) { O.soigner(); n.dire("Assieds-toi. Ouvre la bouche. Dis « ancre ». Parfait : tu as retrouvé tous tes cœurs !", 6); bruit('heal'); }
  function gribouille(n) {
    var s = S();
    if (s.ch === 2) { sceneGrib(function () { aller(3); n.dire("Bloup ! Pardon pour les gâteaux... J'avais si faim ! Je suis Gribouille. J'écoute la mer avec mes ventouses. Il y a quelqu'un qui appelle, très loin ! Prends ma LENTILLE D'ÉCOUTE et donne-la à la dame du sonar.", 13); T('🎧 Tu as la lentille d\'écoute ! Monte voir l\'Enseigne Bigoudi, tout en haut du navire'); }); }
    else n.dire(["Bloup bloup ! Regarde, j'ai une casquette. Enfin, bientôt : on m'en coud une avec 8 trous.", "La mer raconte plein d'histoires. Aujourd'hui, elle parle de TOI !"][(M.gq = (M.gq || 0) + 1) % 2], 7);
  }
  function bigoudi(n) {
    var s = S();
    if (s.ch < 3) n.dire("Chut ! J'essaie d'écouter la mer, mais mon sonar grésille. Il me faudrait une meilleure lentille...", 6);
    else if (s.ch === 3) { V.sonar = V.sonar || { n: s.sonar, seq: null, t: 1.5, i: 0, mode: 'attend' }; n.dire("Une lentille d'écoute ? Génial ! Regarde bien les 4 pupitres : ils vont s'allumer l'un après l'autre. Ensuite, va toucher les MÊMES dans le MÊME ordre. Prêt ? Écoute !", 10); }
    else if (s.ch >= 8) { if (V.pat) { n.dire("Ta patrouille est en cours, Capitaine ! Prends la barre.", 4); return; } V.pat = 1; preparerPatrouille(); n.dire("Un nouvel appel à l'aide, Capitaine ! Deux radeaux et quelques mines. Prends la barre quand tu veux : la flèche te montrera la route.", 9); T('🛟 Patrouille : prends la barre et sauve les 2 radeaux'); }
    else n.dire("J'ai la position du SOS. Le Commandant t'attend sur la passerelle, juste au-dessus !", 6);
  }

  // ================================================= LES SCÈNES =================================================
  function scenePanne(fin) { N.jouer('panne', [
    { a: [-85, 34, 95], b: [-70, 42, 60], c: [0, 30, 10], t: 3.4, titre: { titre: 'LE GOÉLAND', texte: 'Un géant de 180 mètres, endormi', couleur: '#cfe8ff' } },
    { a: [-11.5, 28, 20], b: [-9.5, 26.6, 30], c: [2, 25, 50], d: [-5, 25.4, 40], t: 2.6, txt: 'À bord, tout est noir. Plus un bruit.' }], fin); }
  function sceneReveil(fin) {
    N.jouer('reveil', [
      { a: [6.6, 17.2, 6.4], b: [4.6, 16.4, 6], c: [0, 16, 0], t: 2.8, txt: 'Le Cœur se réveille...', debut: function () { V.demar = .01; fx('aspire', pt(0, 16, 0), { couleur: 0x7fe8ff, rayon: 6, duree: 2 }); if (window.MCCine) window.MCCine.son('monte', .8, 2.4); } },
      { a: [4.6, 16.4, 6], b: [6.4, 17, 6.4], c: [0, 16, 0], t: 1.8, debut: function () { V.demar = 1; fx('onde', pt(0, 14.2, 0), { couleur: 0x7fe8ff, rayon: 10 }); fx('rayons', pt(0, 16, 0), { couleur: 0xbff4ff }); if (window.MCCine) { window.MCCine.son('boum'); window.MCCine.coup({ zoom: 1, aberr: 1 }, .8); } } },
      { a: [-.1, 21.6, 40], b: [-.1, 21.4, 10], c: [0, 20.6, -30], t: 2.4, txt: 'Salle après salle, la lumière revient !', debut: function () { N.courant = 1; bruit('gate'); } },
      { a: [-90, 36, -70], b: [-64, 44, -110], c: [0, 30, -10], t: 3.6, titre: { titre: 'LE GÉANT EST RÉVEILLÉ', texte: 'Le Goéland a retrouvé son Cœur', couleur: '#7fe8ff' }, debut: function () { bruit('horn', { pitch: .4 }); fx('feux', pt(0, 52, -30), {}); } }], fin); }
  function sceneGrib(fin) { N.jouer('gribouille', [{ a: [2.6, 16.4, -45], b: [1.8, 15.6, -47.6], c: [.4, 14.9, -52], t: 2.8, txt: 'Une toute petite pieuvre, cachée derrière un gros gâteau !' }, { a: [-2.2, 15.4, -48.4], b: [-1.6, 15.3, -49], c: [.4, 14.8, -52], t: 2.6, qui: 'Gribouille', txt: 'Bloup... Tu ne vas pas me gronder ?' }], fin); }
  function sceneSOS(fin) { N.jouer('sos', [
    { a: [11, 37.8, -2.6], b: [11.7, 37.3, -4], c: [13.5, 36, -6.5], t: 2.6, qui: 'Enseigne Bigoudi', txt: 'S... O... S... Des naufragés, au large !', debut: function () { bruit('coin', { pitch: 1.6 }); } },
    { a: [-46, 34, 74], b: [-34, 36, 60], c: [-14, 31, 20], t: 2.8, txt: 'Mais quelqu\'un d\'autre a entendu l\'appel...', debut: function () { N.courant = 2; bruit('alarm'); for (var i = 0; i < 4; i++) fx('voile', pt(-19, 31, 4 + i * 9), { couleur: 0x8a5a3a, rayon: 3 }); } },
    { a: [-6, 34, -8], b: [-9, 33.2, 0], c: [-15, 31.8, 16], t: 2.4, titre: { titre: 'À L\'ABORDAGE !', texte: 'Les robots de ferraille attaquent', couleur: '#ff7a5a' }, debut: function () { if (window.MCCine) window.MCCine.son('boum'); } }], fin); }
  function sceneBroyeur(fin) { var b = M.br; if (!b) { fin(); return; } var c = function (dx, y, dz) { var a = b.yaw; return { x: b.x + cos(a) * dx + sin(a) * dz, y: y, z: b.z - sin(a) * dx + cos(a) * dz }; };
    N.jouer('broyeur', [
      { a: c(-34, 25, -76), b: c(-20, 26, -62), c: c(0, 30, -14), t: 3, txt: 'La brume s\'ouvre. Quelque chose d\'énorme avance...', debut: function () { bruit('horn', { pitch: .28, vol: 1 }); if (window.MCCine) window.MCCine.son('souffle'); } },
      { a: c(30, 28, -44), b: c(46, 40, -20), c: c(0, 30, 0), t: 3.2, titre: { titre: 'LE BROYEUR', texte: 'Le cuirassé de ferraille', couleur: '#ff7a5a' }, debut: function () { if (window.MCCine) { window.MCCine.son('boum'); window.MCCine.coup({ zoom: .8, aberr: 1 }, .7); } } }], fin, { monde: .3 }); }
  function scenePaix(fin) { var b = M.br, c = function (dx, y, dz) { var a = b.yaw; return { x: b.x + cos(a) * dx + sin(a) * dz, y: y, z: b.z - sin(a) * dx + cos(a) * dz }; };
    N.jouer('paix', [
      { a: c(28, 32, -36), b: c(22, 34, -30), c: c(0, 32, 0), t: 3.4, qui: 'Le Broyeur', txt: 'Arrête... Mon cœur s\'éteint. Je cherchais juste une étincelle...', debut: function () { fx('voile', [b.x, 38, b.z], { couleur: 0x4a4a4a, rayon: 8 }); } },
      { a: c(-60, 44, -50), b: c(-52, 40, -40), c: c(0, 33, 0), t: 3.2, txt: 'Alors le Goéland lui donne un peu de son Cœur.', debut: function () { var p = pt(0, 46, -2); fx('eclair', p, [b.x, 38, b.z]); if (window.MCCine && window.MCCine.FX) try { window.MCCine.FX.eclair(p, [b.x, 38, b.z], { couleur: 0x7fe8ff, duree: 1.4 }); } catch (e) { } V.bleu = 1; fx('onde', [b.x, MER + .4, b.z], { couleur: 0x7fe8ff, rayon: 40, duree: 2 }); if (window.MCCine) window.MCCine.son('magie'); } },
      { a: c(-44, 34, -54), b: c(-36, 30, -60), c: c(0, 30, 0), t: 3.2, titre: { titre: 'UN NOUVEL AMI', texte: 'Le Broyeur devient le gardien du large', couleur: '#7fe8ff' }, debut: function () { bruit('horn', { pitch: .5 }); fx('feux', [b.x, 54, b.z], {}); } }], fin, { monde: .3 }); }
  function ceremonie(n) {
    // tout l'équipage monte sur le pont le temps de la scène, puis chacun retourne à son poste
    V.fete = 1; var rang = ['dodo', 'frite', 'compresse', 'boulon', 'cormoran', 'grib', 'bigoudi', 'ragout', 'poudre', 'pompon'].map(function (id, i) { var f = M.pnj[id].f, av = [id, f.u, f.y, f.w, f.yaw]; place(id, -8.4 + i * 1.5, Y.PONT, 2.2 + abs(i - 4.5) * .35, 0); return av; });
    N.jouer('ceremonie', [
      { a: [-7, 33.4, -11], b: [-3.6, 32.6, -7.4], c: [-1.4, 32, 3], t: 4, txt: 'Tout l\'équipage est réuni sur le pont d\'envol.', debut: function () { fx('confettis', pt(-4, 38, 4), {}); bruit('victory'); } },
      { a: [-60, 42, -80], b: [-80, 54, -60], c: [0, 32, -6], t: 3.6, titre: { titre: 'CAPITAINE DU GOÉLAND', texte: 'Ce navire est à toi, pour toujours', couleur: '#ffd34d' }, debut: function () { fx('feux', pt(-10, 58, -20), {}); fx('feux', pt(8, 62, 20), {}); bruit('horn', { pitch: .45 }); } }], function () {
      V.fete = 0; rang.forEach(function (r) { place(r[0], r[1], r[2], r[3], r[4]); });
      if (S().ch >= 8) return; aller(8); O.bravo({ title: 'CAPITAINE DU GOÉLAND !', text: '⚓ Le plus grand navire de la mer est à toi : prends la barre quand tu veux', sub: 'Un coffre t\'attend dans la cabine du Commandant', color: '#ffd34d' }, 600, 'Capitaine du Goéland'); O.medaille('navire-capitaine', 'Capitaine du Goéland', '⚓', 'Terminer l\'histoire du Goéland'); n.dire("Garde à vous ! Devant notre nouveau CAPITAINE ! Voici la clé de mon coffre. Et la barre est à toi.", 9); }); }

  // ================================================= CHAPITRE 1 : LES VANNES ET LE CŒUR =================================================
  var VANNES = [[-3.6, 25.5, 58, 2], [3.4, 29.5, 12, 0], [-3.6, 34.5, 90, 3], [3.4, 39.5, 35, 1]];
  function decor() {
    var c = N.S.corps; M.vannes = VANNES.map(function (v) { var G = new K.Group(), r = tas(function (b) { b.tore('mat', .46, .07, 0, 0, 0, 0xc8342c, 0, 0, 0, 22, 7); for (var q = 0; q < 3; q++) b.box('mat', .9, .08, .06, 0, 0, 0, 0xc8342c, 0, 0, q * PI / 3, 0); b.boule('chrome', .1, .1, .1, 0, 0, 0, 0xb4bec6, 8); }), l = K.label(v[2] + '°', '#ffffff', .95), s = v[0] < 0 ? 1 : -1; G.add(r, l); r.rotation.y = PI / 2; r.position.set(0, 0, 0); l.position.set(s * .1, .95, 0); G.position.set(v[0], Y.A + 1.35, v[1]); c.add(G); var b2 = tas(function (b) { b.box('mat', .5, .5, .5, -s * .35, 0, 0, 0x3a444c); b.tube('mat', [[-s * .35, -.2, 0], [-s * .35, -1.35, 0]], .14, 0x3a444c, 8); }); G.add(b2); var li = new K.Mesh(new K.Sphere(.12, 10, 8), new K.Basic({ color: 0xff5a3a })); li.position.set(-s * .1, .46, 0); G.add(li); return { g: G, r: r, li: li }; });
    M.coeur = new K.Group(); M.ca = new K.Mesh(new K.Sphere(1.15, 26, 18), new K.Basic({ color: 0x9ff2ff })); M.cb = new K.Mesh(new K.Sphere(1.5, 22, 16), new K.Basic({ color: 0x3fc8ff, transparent: true, opacity: .32, depthWrite: false })); M.coeur.add(M.ca, M.cb); for (var i = 0; i < 3; i++) { var t = new K.Mesh(new K.Tore(1.75 + i * .12, .035, 6, 40), new K.Basic({ color: 0xdffaff })); t.rotation.set(i, i * 2, 0); M.coeur.add(t); } M.coeur.position.set(0, Y.A + 2.05, 0); c.add(M.coeur);
    // la trappe de la réserve : une caisse légère posée dessus
    M.caisse = tas(function (b) { b.box('mat', 1.9, 1, 1.9, 0, .5, 0, 0x9a6a3c); [-1, 1].forEach(function (s) { b.box('mat', 1.96, .16, 1.96, 0, .5 + s * .42, 0, 0x5a3a1e); }); b.box('mat', .7, .4, .03, 0, .5, .96, 0xf4f4f4, 0, 0, 0, 0); }); M.caisse.position.set(-4, Y.B, -50); c.add(M.caisse);
    // les 4 pupitres du sonar
    M.pads = [[-9.5, 0x3f8fff, '🐋'], [-6, 0x4ae07a, '🐬'], [-2.5, 0xffd34d, '🦐'], [1, 0xff5a7a, '🦀']].map(function (q) { var G = new K.Group(), b = K.beam(q[1], 2.4, .55), l = K.label(q[2], '#ffffff', 1.1); l.position.set(-.2, 2.1, 0); G.add(b, l); G.position.set(15.4, Y.I2 + .02, q[0]); c.add(G); b.visible = false; return { g: G, b: b, l: l, w: q[0] }; });
    M.traces = new K.Group(); c.add(M.traces);
    // la barre
    M.barre = tas(function (b) { b.tore('bois', .55, .06, 0, 0, 0, 0x8a5428, 0, 0, 0, 26, 8); for (var i = 0; i < 8; i++) b.dans(0, 0, 0, 0, 0, i / 8 * TAU, 0, function () { b.cyl('bois', .035, .035, .3, 0, .68, 0, 0x8a5428, 0, 0, 0, 7); b.cyl('bois', .03, .03, .55, 0, .27, 0, 0xa8683a, 0, 0, 0, 6); }); b.boule('chrome', .13, .13, .1, 0, 0, 0, 0xffd34d, 10); }); M.barre.position.set(13.5, Y.I3 + 1.3, -12.1); c.add(M.barre);
    M.guideBarre = K.beam(0xffd34d, 2.6, .5); M.guideBarre.position.set(13.5, Y.I3, -11.4); c.add(M.guideBarre);
  }
  function chap1(dt, l) {
    var s = S(), i; if (s.vannes < 4) { var nx = null; for (i = 0; i < 4; i++) if (VANNES[i][3] === s.vannes) nx = VANNES[i];
      N.but = l && l.y < 18 && l.w > 16 ? { u: 0, y: Y.A, w: 32, txt: '🔧 Ouvre les 4 vannes, de la plus froide à la plus chaude : ' + s.vannes + ' / 4', sans: 1 } : { u: 0, y: Y.A, w: 32, txt: '🔦 Descends à la salle des machines' };
      if (l && l.y < 18) for (i = 0; i < 4; i++) { var v = VANNES[i]; if (hyp(l.u - v[0], l.w - v[1]) > 2 || v[3] < s.vannes) continue; if (!O.pressE('ouvrir la vanne à ' + v[2] + '° 🔧')) break; if (v[3] === s.vannes) { s.vannes++; M.vannes[i].vit = 9; bruit('correct'); bruit('door', { pitch: .8 }); if (s.vannes === 4) T('🔥 Les 4 vannes sont ouvertes ! Va relancer le Cœur, vers l\'avant'); else O.toast('✅ ' + v[2] + '° ! Encore ' + (4 - s.vannes)); O.sauver(); } else { bruit('wrong'); var q = pt(v[0], Y.A + 1.4, v[1]); g.effects.puff(new K.V3(q[0], q[1], q[2]), { n: 14, color: 0xffffff, size: .6, grow: 2.4, life: 1.2, rise: 1.6, spread: .6, alpha: .8 }); bruit('whoosh', { pitch: .7 }); O.toast('💨 Pschiiit ! Trop chaud d\'un coup : cherche un nombre plus PETIT', '#ffd0a0', true); } break; }
      void nx; return; }
    N.but = { u: 0, y: Y.A, w: 5, txt: '💙 Relance le Cœur du navire' };
    if (l && l.y < 18 && hyp(l.u, l.w) < 5.6 && !V.reveil && O.pressE('relancer le Cœur du navire 💙')) { V.reveil = 1; sceneReveil(function () { V.reveil = 0; if (S().ch > 1) return; s.coeur = 1; aller(2); O.bravo({ title: 'LE GOÉLAND SE RÉVEILLE !', text: '💡 Le navire a retrouvé sa lumière', sub: 'Le Chef Ragoût a besoin de toi dans la cuisine', color: '#7fe8ff' }, 120, 'Réveiller le Goéland'); }); }
  }
  // ================================================= CHAPITRE 2 : LE PASSAGER CLANDESTIN =================================================
  function tracer() {
    if (M.traces.children.length) return; var D = N.carte(-3.5, Y.B, -50, 9999), u = -4.5, y = Y.B, w = -5.5, o = {}, i, mt = new K.Basic({ color: 0x5ad8ff, transparent: true, opacity: .75, depthWrite: false }), ge = new K.Cyl(.13, .13, .015, 12); M.mt = mt;
    for (i = 0; i < 90; i++) { var r = N.pas(D, u, y, w, o); if (!r || r.fin) break; u = r.u; y = r.y; w = r.w; for (var k = 0; k < 2; k++) { var m = new K.Mesh(ge, mt); m.position.set(u + (k ? .2 : -.2) + (X.has(i, k) - .5) * .2, y + .03, w + (k ? .22 : -.2)); m.scale.setScalar(.7 + X.has(i, k + 3) * .7); M.traces.add(m); } }
  }
  function chap2(dt, l) {
    var s = S(); if (!s.traces) { N.but = { u: -4, y: Y.B, w: -5, txt: '🍰 Va voir le Chef Ragoût dans la cuisine' }; return; }
    if (!s.trappe) { N.but = { u: -3.5, y: Y.B, w: -53, txt: '🔎 Suis les traces bleues de ventouses' }; if (l && l.y > 18.5 && l.y < 21 && hyp(l.u + 4, l.w + 50.5) < 3.2 && O.pressE('pousser la caisse 📦')) { s.trappe = 1; bruit('gate'); fx('voile', pt(-4, Y.B, -50), { couleur: 0xc8a878, rayon: 2 }); T('🕳️ Une trappe secrète ! Il y a un escalier dessous...'); N.m.sync(O); O.sauver(); } return; }
    N.but = { u: .5, y: Y.A, w: -49.5, txt: '🐙 Descends dans le passage secret' };
  }
  function ouvrirTrappe() { if (V.trappe) return; V.trappe = 1; var t = P.TRAPPE; for (var w = t[2]; w <= t[5]; w++) P.boite(t[0], t[1], w, t[3], t[4], w, 0, 0, P.PAR.labo.n); N.changer(); [0, 1].forEach(function (d) { var q = N.S.ponts[d]; if (!q) return; N.S.corps.remove(q); q.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); }); N.S.ponts[d] = null; }); M.caisse.position.set(-6, Y.B, -51.5); }
  // ================================================= CHAPITRE 3 : L'OREILLE D'OR =================================================
  var NOTES = [.6, .85, 1.15, 1.5];
  function allumer(i, d) { M.pads[i].on = d || .45; bruit('coin', { pitch: NOTES[i] }); }
  function chap3(dt, l) {
    var s = S(), q = V.sonar, i; N.but = { u: 12.5, y: Y.I2, w: 0, txt: q ? '🎧 Refais la chanson du sonar : ' + s.sonar + ' / 3' : '🎧 Donne la lentille à l\'Enseigne Bigoudi' }; if (!q) return;
    var haut = l && l.y > 34 && l.y < 38.5; if (!haut) { q.mode = 'attend'; q.t = 1; return; }
    if (q.mode === 'attend') { q.t -= dt; if (q.t <= 0) { q.n = s.sonar; q.seq = []; for (i = 0; i < 2 + q.n; i++) { var k; do { k = floor(L0() * 4); } while (i && k === q.seq[i - 1]); q.seq.push(k); } q.mode = 'joue'; q.i = 0; q.t = .4; O.toast('👀 Regarde bien les pupitres...', '#9fe8ff', true); } }
    else if (q.mode === 'joue') { q.t -= dt; if (q.t <= 0) { if (q.i >= q.seq.length) { q.mode = 'toi'; q.i = 0; O.toast('👉 À toi ! Touche les pupitres dans le même ordre', '#ffd34d', true); } else { allumer(q.seq[q.i], .6); q.i++; q.t = .95; } } }
    else for (i = 0; i < 4; i++) { if (hyp(l.u - 15.2, l.w - M.pads[i].w) > 1.7) continue; if (!O.pressE('toucher le pupitre ' + ['🐋', '🐬', '🦐', '🦀'][i])) break; allumer(i); if (q.seq[q.i] === i) { q.i++; if (q.i >= q.seq.length) { s.sonar++; bruit('correct'); q.mode = 'attend'; q.t = 1.6; if (s.sonar >= 3) { V.sonar = null; sceneSOS(function () { if (S().ch > 3) return; aller(4); T('🤖 Des robots pirates sur le pont d\'envol ! Va les repousser'); }); } else O.toast('🎵 Bravo ! La chanson suivante est un peu plus longue', '#7fff9a', true); O.sauver(); } } else { bruit('wrong'); q.mode = 'joue'; q.i = 0; q.t = 1.4; O.toast('🙉 Presque ! Regarde encore une fois', '#ffd0a0', true); } break; }
  }
  // ================================================= CHAPITRE 4 : À L'ABORDAGE =================================================
  var VAGUES = [
    { nom: 'le pont d\'envol', but: [-6, Y.PONT, 8], n: [[-14, 31, 24, 0], [-12, 31, 30, 1], [-15, 31, 16, 0], [-10, 31, 36, 0], [-14, 31, 42, 1], [-8, 31, 44, 0]] },
    { nom: 'le hangar', but: [0, Y.H, 18], n: [[0, 24, 60, 0], [-4, 24, 56, 1], [3, 24, 58, 0], [-8, 24, 44, 0], [-2, 24, 66, 1], [2, 24, 70, 0], [-10, 24, 30, 0]] },
    { nom: 'la salle du Cœur', but: [0, Y.A, 5], coeur: 1, n: [[0, 14, 56, 0], [2, 14, 50, 0], [-3, 14, 20, 1], [2, 14, 19, 0], [0, 14, -30, 1], [3, 14, -28, 0], [0, 14, 46, 2]] }];
  function arme() { var p = g.player, A = K.armes, i; for (i = 0; i < p.items.length; i++) if (A[p.items[i]] && A[p.items[i]].kind === 'gun') return; p.giveWeapon('rifle', false, { auto: true }); O.toast('🔫 Bigoudi te lance un fusil : attrape !', '#ffd34d', true); }
  function vaguer(i) {
    var s = S(), v = VAGUES[i]; V.vague = i + 1; V.coeurHp = 100; arme(); bruit('horn', { pitch: 1.1, vol: .6 });
    if (i) O.popup({ title: 'VAGUE ' + (i + 1) + ' / 3', text: i === 1 ? '🤖 Les robots sont passés dans le HANGAR !' : '🤖 Ils veulent voler LE CŒUR ! Protège-le !', sub: i === 1 ? 'Descends par l\'escalier du château' : 'Leur chef, le Capitaine Cric, est avec eux', color: '#ff7a5a' });
    v.n.forEach(function (q) { robotVif(q[0], q[1], q[2], q[3], !!v.coeur); }); void s;
  }
  function robotVif(u, y, w, type, vise) {
    var m = N.monde(u, y, w), gros = type === 2, mo = robot(gros), e = O.ennemi({ type: gros ? 'capitainecric' : 'robotrouille', nom: gros ? 'Capitaine Cric' : 'Robot de ferraille', hp: gros ? 620 : 75, w: gros ? 1.3 : .7, h: gros ? 3.4 : 2, aggro: 34, modele: mo, x: m.x, y: y, z: m.z, boss: false, update: marcher, mort: function (e) { bruit('break'); g.effects.burst(new K.V3(e.pos.x, e.pos.y + 1, e.pos.z), [0xa4532c, 0x8a8f94, 0xffd34d], gros ? 60 : 22, 6, 1, .2); if (gros) S().cle = 1; } });
    e.mem = { type: type, vise: vise, vy: 0 }; e.untargetable = false; M.robots.push(e); g.effects.puff(new K.V3(m.x, y + 1, m.z), { n: 8, color: 0xb08a6a, size: .7, grow: 1.6, life: .7, rise: .6, spread: .7, alpha: .7 }); return e;
  }
  var AA = {}, BB = {};
  function champ(dt) { M.att -= dt; if (M.att > 0) return; M.att = .45; var l = N.dedans(); if (l) M.versJ = N.carte(l.u, l.y, l.w, 130, M.versJ); if (V.vague === 3 && !M.versC) M.versC = N.carte(0, Y.A, 4.5, 400); }
  function marcher(e, dt, j) {
    if (!N.on) return; var m = e.mem, l = N.local(e.pos.x, e.pos.y, e.pos.z, AA), dj = hyp(j.pos.x - e.pos.x, j.pos.z - e.pos.z), dy = abs(j.pos.y - e.pos.y), gros = m.type === 2, coeur = m.vise && !(dj < (gros ? 7 : 9) && dy < 3), D = coeur ? M.versC : M.versJ, portee = gros ? 2.6 : m.type === 1 ? 13 : 1.7, vx = 0, vz = 0, u = e.model.userData.p, q = null; e.cd = max(0, e.cd - dt);
    var voit = false; if (!coeur && dj < portee && dy < 2.6) { if ((m.vt = (m.vt || 0) - dt) <= 0) { m.vt = .25; var de = new K.V3(e.pos.x, e.pos.y + 1.5, e.pos.z), ve = new K.V3(j.pos.x, j.pos.y + 1, j.pos.z).sub(de), d3 = ve.length(); m.voit = !O.W.raycast(de, ve.normalize(), d3); } voit = m.voit; }
    var face = null;
    if (voit) { face = Math.atan2(-(j.pos.x - e.pos.x), -(j.pos.z - e.pos.z)); if (e.cd <= 0) { m.frappe = .4; if (m.type === 1) { e.cd = 2.2; O.tir({ x: e.pos.x - sin(face) * .7, y: e.pos.y + 1.35, z: e.pos.z - cos(face) * .7, dx: j.pos.x - e.pos.x, dy: j.pos.y - e.pos.y - .3, dz: j.pos.z - e.pos.z, vitesse: 15, dmg: 7, ennemi: true, taille: .2, couleur: 0xff7a2a, vie: 2 }); bruit('enemyShot', { vol: .5 }); } else { e.cd = gros ? 1.7 : 1.2; j.hurt(gros ? 14 : 7, e.pos); bruit('hit', { pitch: .7 }); if (gros) { g.effects.addShake(.3); fx('onde', [e.pos.x, e.pos.y + .1, e.pos.z], { couleur: 0xff9a5a, rayon: 4, duree: .6 }); } } } }
    else if (coeur && hyp(l.u, l.w) < 5.4 && l.y < 17) { q = N.monde(0, 0, 0, BB); face = Math.atan2(-(q.x - e.pos.x), -(q.z - e.pos.z)); if (e.cd <= 0) { e.cd = 1.4; m.frappe = .4; V.coeurHp = max(0, V.coeurHp - (gros ? 4 : 2)); bruit('hit', { pitch: 1.4, vol: .5 }); } }
    else if (D && (q = N.pas(D, l.u, l.y, l.w, BB)) && !q.fin) { var c = N.monde(q.u, q.y, q.w, {}), dx = c.x - e.pos.x, dz = c.z - e.pos.z, d = hyp(dx, dz) || 1, v = gros ? 3.2 : m.type === 1 ? 3 : 3.9; if (e.slow > 0) v *= .5; vx = dx / d * v; vz = dz / d * v; face = Math.atan2(-dx, -dz); e.pos.y += (q.y - e.pos.y) * min(1, dt * 9); }
    // ils ne se marchent pas dessus
    for (var i = 0; i < M.robots.length; i++) { var r = M.robots[i]; if (r === e || r.dead) continue; var ex = e.pos.x - r.pos.x, ez = e.pos.z - r.pos.z, ed = hyp(ex, ez); if (ed < 1.1 && ed > .01) { vx += ex / ed * 1.6; vz += ez / ed * 1.6; } }
    var W = O.W, nx = e.pos.x + vx * dt, nz = e.pos.z + vz * dt, ry = .25, li = function (x, z) { return !W.solid(x + Math.sign(vx) * ry, e.pos.y + 1.1, z + Math.sign(vz) * ry); }; if (li(nx, e.pos.z)) e.pos.x = nx; if (li(e.pos.x, nz)) e.pos.z = nz;
    if (!W.solid(e.pos.x, e.pos.y - .1, e.pos.z)) { m.vy -= 20 * dt; e.pos.y += m.vy * dt; if (W.solid(e.pos.x, e.pos.y, e.pos.z)) { e.pos.y = floor(e.pos.y) + 1; m.vy = 0; } if (e.pos.y < 10) e.die(true); } else m.vy = 0;
    if (face != null) { var a = face - e.model.rotation.y; e.model.rotation.y += Math.atan2(sin(a), cos(a)) * min(1, dt * 9); }
    var k = hyp(vx, vz) > .5 ? sin(e.t * 11) * .7 : 0; m.frappe = max(0, (m.frappe || 0) - dt); u.l[0].rotation.x = k; u.l[1].rotation.x = -k; u.a[0].rotation.x = -k * .7; u.a[1].rotation.x = m.frappe > 0 ? 1.9 : m.type === 1 ? 1.45 : k * .7;
  }
  function chap4(dt, l) {
    var s = S(), v; M.robots = M.robots.filter(function (e) { return !e.dead; });
    if (V.vague && !M.robots.length && V.vague === s.vague + 1) { s.vague++; V.vague = 0; V.pause = 3.5; N.coque = null; O.sauver(); bruit('correct'); if (s.vague < 3) T('✅ Vague ' + s.vague + ' repoussée !'); }
    if (s.vague >= 3) { if (V.finAb) return; V.finAb = 1; N.jouer('cric', [{ a: [6.4, 17, 8], b: [5, 16.6, 6.6], c: [0, 16, 0], t: 2.4, txt: 'Le Cœur est sauvé !', debut: function () { fx('rayons', pt(0, 16, 0), { couleur: 0x7fe8ff }); } }, { a: [2.6, 21.8, -47], b: [3, 21.2, -50], c: [5.6, 20.4, -54], t: 2.8, qui: 'Capitaine Cric', txt: 'Bip ! Mon chef, le Broyeur, viendra me chercher !' }], function () { V.finAb = 0; if (S().ch > 4) return; aller(5); O.bravo({ title: 'ABORDAGE REPOUSSÉ !', text: '🗝️ Le Capitaine Cric avait volé la CLÉ DE LA BARRE. Elle est à toi !', sub: 'Monte à la passerelle : on part au secours des naufragés', color: '#7fff9a' }, 250, 'Repousser l\'abordage'); }); return; }
    V.pause = (V.pause || 0) - dt; v = VAGUES[s.vague];
    if (!V.vague && V.pause <= 0) { if (l) vaguer(s.vague); else { N.but = { u: v.but[0], y: v.but[1], w: v.but[2], txt: '🤖 Défends le Goéland : remonte à bord' }; return; } }
    champ(dt); var pr = null, bd = 1e9; if (l) M.robots.forEach(function (e) { var d = hyp(e.pos.x - g.player.pos.x, (e.pos.y - g.player.pos.y) * 4, e.pos.z - g.player.pos.z); if (d < bd) { bd = d; pr = e; } });
    N.but = { u: v.but[0], y: v.but[1], w: v.but[2], txt: '🤖 ' + (v.coeur ? 'Protège le Cœur' : 'Repousse les robots dans ' + v.nom) + ' : ' + M.robots.length + ' robot' + (M.robots.length > 1 ? 's' : '') };
    if (pr && bd > 16 && M.robots.length < 3) { var q = N.local(pr.pos.x, pr.pos.y, pr.pos.z); N.but.u = floor(q.u / 3) * 3 + 1.5; N.but.y = q.y; N.but.w = floor(q.w / 3) * 3 + 1.5; }
    if (v.coeur && V.vague) { N.coque = { nom: '💙 Le Cœur du navire', v: V.coeurHp, max: 100 }; if (V.coeurHp <= 0) { V.coeurHp = 60; bruit('thunder'); O.toast('⚡ Le Cœur se défend : une grosse décharge ! Reste près de lui', '#7fe8ff', true); fx('onde', pt(0, 14.2, 0), { couleur: 0x7fe8ff, rayon: 9 }); M.robots.slice().forEach(function (e) { var q = N.local(e.pos.x, e.pos.y, e.pos.z); if (hyp(q.u, q.w) < 8 && q.y < 18) e.damage(e.mem.type === 2 ? 60 : 40, null, {}); }); } }
  }
  function nettoyerRobots() { M.robots.forEach(function (e) { if (!e.dead) e.die(true); }); M.robots = []; V.vague = 0; N.coque = null; }

  // ================================================= CHAPITRE 5 : LE SAUVETAGE EN MER =================================================
  // un endroit de mer profonde à peu près dans cette direction depuis le port du navire (le même pour les 2 joueurs)
  function large(a0, d) { var h = N.maison(); for (var i = 0; i < 40; i++) { var a = a0 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .13, r = d - floor(i / 8) * 22, x = h[0] + cos(a) * r, z = h[1] + sin(a) * r, ok = hyp(x, z) < 740; for (var k = 0; ok && k < 12; k++) { var b = k / 6 * TAU, e = k < 6 ? 26 : 50; if (OC.type(x + cos(b) * e, z + sin(b) * e) !== 1 || OC.fond(x + cos(b) * e, z + sin(b) * e) > 13) ok = false; } if (ok) return { x: x, z: z }; } return { x: h[0] + 90, z: h[1] + 130 }; }
  function poserMer(R, nMines, graine) {
    finMer(); M.rad = R.map(function (q, i) { var m = radeau(i), b = K.beam(0xff8a3a, 70, 1.4); m.add(b); m.position.set(q.x, MER, q.z); O.racine.add(m); return { m: m, x: q.x, z: q.z, i: i }; });
    var h = [N.b.pos.x, N.b.pos.z], P0 = { x: h[0], z: h[1] }, i; for (i = 0; i < nMines; i++) { var q = R[i % R.length], av = i % R.length ? R[i % R.length - 1] : P0, k = .45 + .5 * X.has(i, graine), c = (X.has(i, graine + 1) - .5) * 70, dx = q.x - av.x, dz = q.z - av.z, d = hyp(dx, dz) || 1, x = av.x + dx * k - dz / d * c, z = av.z + dz * k + dx / d * c; if (N.dansCoque(x, z, 26) || OC.type(x, z) !== 1 || hyp(x - q.x, z - q.z) < 20) continue; minePose(x, z); }
  }
  function minePose(x, z) { var e = O.ennemi({ type: 'minemer', nom: 'Mine de ferraille', hp: 40, w: 2, h: 2.6, aggro: 0, modele: mine(), x: x, y: MER - .3, z: z, update: function (e, dt) { e.pos.y = MER - .3 + sin(e.t * 1.3 + x) * .18; e.model.rotation.y = e.t * .3; if (N.mer && !N.filme && N.dansCoque(e.pos.x, e.pos.z, 2.2)) { e.boum = 1; e.die(); degats(14, e.pos.x, e.pos.z); O.toast('💥 Une mine ! Tire dessus de loin, ou contourne-les', '#ffd0a0', true); } }, mort: function (e) { boum(e.pos.x, MER + .5, e.pos.z, 1.4); } }); M.mines.push(e); return e; }
  function finMer() { M.rad.forEach(function (r) { O.racine.remove(r.m); }); M.rad = []; M.mines.forEach(function (e) { if (!e.dead) e.die(true); }); M.mines = []; }
  function boum(x, y, z, k) { var v = new K.V3(x, y, z); g.effects.burst(v, [0xffd34d, 0xff8a3a, 0xffffff, 0x3a3a3a], 40 * k, 12 * k, 1, .5); g.effects.puff(v, { n: 10, color: 0xff9a4a, size: 1.6 * k, grow: 5, life: .6, rise: 2, spread: 1.6, alpha: .9 }); g.effects.puff(v, { n: 8, color: 0x3a3d42, size: 2 * k, grow: 5, life: 1.8, rise: 3, spread: 2, alpha: .6 }); N.gerbe(x, z, 1.2 * k); bruit('bigExplode', { vol: .7 }); fx('onde', [x, MER + .3, z], { couleur: 0xffc27a, rayon: 10 * k, duree: .8 }); }
  function degats(n, x, z) { V.coque = max(0, (V.coque == null ? 100 : V.coque) - n); V.calme = 5; g.effects.addShake(.6); bruit('slam'); if (x != null) g.effects.burst(new K.V3(x, 27, z), [0xffd34d, 0x8a8f94, 0xff8a3a], 24, 8, .9, .3); if (V.coque <= 0) { V.coque = 65; O.popup({ title: 'AVARIE !', text: '🔧 Boulon et son équipe réparent la coque à toute vitesse', sub: 'Reste en mouvement : un navire qui bouge est difficile à toucher', color: '#ffb04a' }); if (M.br && M.br.e) M.br.e.forEach(function (e) { if (!e.dead) e.hp = min(e.hpMax, e.hp + e.hpMax * .2); }); } }
  function majCoque(dt) { V.calme = max(0, (V.calme || 0) - dt); if (V.coque == null) V.coque = 100; if (V.calme <= 0) V.coque = min(100, V.coque + dt * 2.2); N.coque = { nom: '⚓ Coque du Goéland', v: V.coque, max: 100 }; }
  function trajet() { return [large(1.95, 210), large(1.5, 330), large(2.15, 420)]; }
  function secourir(dt, fait, sauve, tous) {
    var pr = null, bd = 1e9; M.rad.forEach(function (r) { var ok = fait(r.i); r.m.visible = !ok; if (ok) return; r.m.position.y = MER + sin(O.t * 1.4 + r.i) * .15; r.m.rotation.z = sin(O.t * 1.1 + r.i) * .05; var d = hyp(r.x - N.b.pos.x, r.z - N.b.pos.z); if (d < bd) { bd = d; pr = r; } });
    if (!pr) { tous(); return; } var l = N.local(pr.x, 0, pr.z), dh = hyp(max(0, abs(l.u) - 14), max(0, -88 - l.w, l.w - 86)); N.but = { x: pr.x, z: pr.z, txt: dh < 45 && N.b.speed > 9 ? '🐢 Ralentis (S) pour lancer les cordes' : '🛟 Va chercher les naufragés' };
    if (dh < 24 && N.b.speed < 11) { if ((V.corde = (V.corde || 0) + dt) > 1.2) { V.corde = 0; sauve(pr); O.eclat(pr.x, MER + 1.5, pr.z, [0xffffff, 0xffd34d, 0x7fff9a], 50); bruit('medal'); } } else V.corde = 0;
  }
  function chap5(dt, l) {
    var s = S(); if (!N.mer) { if (M.rad.length) finMer(); N.coque = null; N.but = { u: 13.5, y: Y.I3, w: -10.5, txt: '⚓ Prends la barre du Goéland' }; return; }
    if (!M.rad.length) { poserMer(trajet(), 13, 5); O.popup({ title: 'À TOI LA BARRE !', text: '⚓ 180 mètres de navire, et c\'est toi qui pilotes', sub: 'Z avancer · S freiner · Q et D tourner · Souris viser · Clic tirer · V changer de vue', color: '#7fe0ff' }); }
    majCoque(dt); secourir(dt, function (i) { return s.radeaux.indexOf(i) >= 0; }, function (r) { s.radeaux.push(r.i); O.sauver(); T('🛟 Naufragés à bord ! ' + s.radeaux.length + ' / 3'); }, function () { if (V.versDuel) return; V.versDuel = 1; finMer(); creerBroyeur(); sceneBroyeur(function () { V.versDuel = 0; if (S().ch > 5) return; aller(6); O.bravo({ title: '6 NAUFRAGÉS SAUVÉS !', text: '🛟 Tout le monde est au chaud dans la cantine', sub: 'Mais le Broyeur bloque la route !', color: '#7fff9a' }, 250, 'Sauvetage en mer'); }); });
  }
  // ================================================= CHAPITRE 6 : LE DUEL =================================================
  function creerBroyeur() {
    if (M.br) return M.br; var b = N.b, m = broyeur(), a, i, x = 0, z = 0, ok = false; for (i = 0; i < 24 && !ok; i++) { a = b.yaw + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .5; x = b.pos.x - sin(a) * 175; z = b.pos.z - cos(a) * 175; ok = OC.type(x, z) === 1 && OC.fond(x, z) < 15 && hyp(x, z) < 760; }
    O.racine.add(m); var B = M.br = { m: m, x: x, z: z, yaw: Math.atan2(-(b.pos.x - x), -(b.pos.z - z)), v: 0, cd: 4, e: [], obus: [], sens: 1, t: 0 }; m.position.set(x, MER, z); m.rotation.y = B.yaw; return B;
  }
  function armerBroyeur() {
    var B = M.br, u = B.m.userData; B.arme = 1; [['Canon avant du Broyeur', 340, u.t[0]], ['Canon arrière du Broyeur', 340, u.t[1]], ['Chaudière du Broyeur', 520, u.ch]].forEach(function (q, i) { var e = O.ennemi({ type: 'broyeur' + i, nom: q[0], hp: q[1], w: 3.4, h: 4.4, aggro: 0, boss: false, modele: new K.Group(), x: B.x, y: 30, z: B.z, mort: function (e) { boum(e.pos.x, e.pos.y + 1, e.pos.z, 1.6); if (i < 2) { q[2].userData.tubes.rotation.x = -.35; q[2].rotation.z = .16; T('💥 ' + (i ? 'Canon arrière' : 'Canon avant') + ' détruit !'); } } }); e.piece = q[2]; if (i === 2) e.untargetable = true; B.e.push(e); }); }
  function chap6(dt) {
    var B = M.br, b = N.b, s = S(), i; if (!N.mer) { if (B) retirerBroyeur(); N.coque = null; N.but = { u: 13.5, y: Y.I3, w: -10.5, txt: '⚓ Reprends la barre : le Broyeur attend' }; return; }
    if (!B) { B = creerBroyeur(); T('🌫️ Le Broyeur est de retour !'); } if (!B.arme) armerBroyeur(); majCoque(dt); B.t += dt;
    var dx = b.pos.x - B.x, dz = b.pos.z - B.z, d = hyp(dx, dz), can = [B.e[0], B.e[1]].filter(function (e) { return !e.dead; }), ch = B.e[2];
    // il tourne autour du joueur, à bonne distance
    var a = Math.atan2(-dx, -dz), vise = a + B.sens * (d > 185 ? .35 : d < 140 ? 2 : 1.35), da = Math.atan2(sin(vise - B.yaw), cos(vise - B.yaw)); B.yaw += max(-.34 * dt, min(.34 * dt, da)); var v = ch.dead ? 0 : 8.5; B.v += (v - B.v) * min(1, dt * .6); var nx = B.x - sin(B.yaw) * B.v * dt, nz = B.z - cos(B.yaw) * B.v * dt, fx1 = B.x - sin(B.yaw) * 40, fz1 = B.z - cos(B.yaw) * 40; if (OC.type(fx1, fz1) === 1 && OC.fond(fx1, fz1) < 17 && hyp(fx1, fz1) < 800) { B.x = nx; B.z = nz; } else { B.sens *= -1; B.yaw += B.sens * dt * .5; B.x += dx / d * dt * 6; B.z += dz / d * dt * 6; }
    if (d < 118) { var ex = B.x - dx / d * dt * 16, ez = B.z - dz / d * dt * 16; if (OC.type(ex, ez) === 1) { B.x = ex; B.z = ez; } }
    // ses pièces suivent le modèle ; la chaudière ne s'ouvre qu'une fois les canons détruits
    B.e.forEach(function (e, i) { if (e.dead) return; var p = e.piece.position, c = cos(B.yaw), q = sin(B.yaw); e.pos.set(B.x + c * p.x + q * p.z, MER + p.y - .8, B.z - q * p.x + c * p.z); if (i < 2) { var ay = Math.atan2(-(b.pos.x - e.pos.x), -(b.pos.z - e.pos.z)) - B.yaw - e.piece.rotation.y; e.piece.rotation.y += Math.atan2(sin(ay), cos(ay)) * min(1, dt * 2); e.piece.userData.tubes.rotation.x = .3; } }); if (!can.length && ch.untargetable && !ch.dead) { ch.untargetable = false; O.popup({ title: 'LA CHAUDIÈRE EST OUVERTE !', text: '🔥 Vise la grosse boule orange, en haut du Broyeur', sub: 'C\'est son point faible', color: '#ffb04a' }); }
    B.m.userData.ch.scale.setScalar(ch.untargetable ? .82 : 1 + sin(O.t * 8) * .06);
    // ses obus : un cercle rouge montre où ils vont tomber
    B.cd -= dt; if (B.cd <= 0 && d < 260 && !N.filme && !ch.dead) { B.cd = can.length ? 3.4 : 4.6; var n = can.length ? 1 + can.length : 2; for (i = 0; i < n; i++) (function (i) { var Tv = 2.5, k = X.has(floor(O.t * 10), i), ec = i ? 34 : 8, ox = b.pos.x + b.vel.x * Tv + (k - .5) * ec * 2, oz = b.pos.z + b.vel.z * Tv + (X.has(i, floor(O.t * 7)) - .5) * ec * 2, r = new K.Mesh(new K.Tore(4.5, .35, 6, 30), new K.Basic({ color: 0xff3a2a, transparent: true, opacity: .9 })), ob = new K.Mesh(new K.Sphere(.9, 10, 8), new K.Basic({ color: 0xff8a2a })); r.rotation.x = PI / 2; r.position.set(ox, N.dansCoque(ox, oz, 0) ? 31.4 : MER + .5, oz); O.racine.add(r, ob); var sr = can[i % max(1, can.length)] || ch; B.obus.push({ r: r, o: ob, t: -i * .25, T: Tv, x0: sr.pos.x, y0: sr.pos.y + 2, z0: sr.pos.z, x: ox, z: oz }); })(i); bruit('cannon', { pitch: .5, vol: .7 }); if (can[0]) g.effects.puff(new K.V3(can[0].pos.x, can[0].pos.y + 2, can[0].pos.z), { n: 6, color: 0xffc27a, size: 1.6, grow: 5, life: .6, rise: 1, spread: 1.4, alpha: .8 }); }
    B.obus = B.obus.filter(function (o) { o.t += dt; var k = max(0, o.t / o.T); o.o.position.set(P.mel(o.x0, o.x, k), P.mel(o.y0, MER, k) + sin(k * PI) * 42, P.mel(o.z0, o.z, k)); o.r.scale.setScalar(1.25 - k * .4 + sin(O.t * 14) * .04); if (k < 1) return true; O.racine.remove(o.r); O.racine.remove(o.o); if (N.dansCoque(o.x, o.z, 2)) { degats(6, o.x, o.z); boum(o.x, 32, o.z, .9); } else N.gerbe(o.x, o.z, 1.7); return false; });
    dessinerBroyeur(dt); var but = can[0] || ch; N.but = { x: B.x, z: B.z, txt: ch.dead ? 'Le Broyeur est vaincu' : can.length ? '🎯 Détruis les canons du Broyeur : ' + (2 - can.length) + ' / 2 · ' + Math.ceil(but.hp / but.hpMax * 100) + ' %' : '🔥 Vise la chaudière orange, tout en haut : ' + Math.ceil(ch.hp / ch.hpMax * 100) + ' %' };
    if (ch.dead && !V.paix) { V.paix = 1; B.obus.forEach(function (o) { O.racine.remove(o.r); O.racine.remove(o.o); }); B.obus = []; g.later(1.2, function () { scenePaix(function () { V.paix = 0; V.bleu = 1; if (S().ch > 6) return; aller(7); O.bravo({ title: 'VICTOIRE DU GOÉLAND !', text: '💙 Le Broyeur est guéri. Il gardera la mer avec toi', sub: 'Jette l\'ancre (E, à l\'arrêt) et va voir le Commandant', color: '#7fe8ff' }, 400, 'Le duel du Broyeur'); }); }); }
  }
  function dessinerBroyeur(dt) { var B = M.br; B.m.position.set(B.x, MER + sin(O.t * .6) * .25, B.z); B.m.userData.sc.rotation.x -= dt * (S().ch < 7 ? 9 : .6); B.m.rotation.set(sin(O.t * .5) * .01, B.yaw, sin(O.t * .4) * .02, 'YXZ'); if (Math.random() < dt * 7 && S().ch < 7) { var q = new K.V3(B.x + sin(B.yaw) * 18 + (Math.random() - .5) * 4, MER + 13.5, B.z + cos(B.yaw) * 18); g.effects.puff(q, { n: 1, color: V.bleu ? 0xdff8ff : 0x2a2a2e, size: 1.6, grow: 4, life: 2.4, rise: 3, spread: .6, alpha: .6 }); } }
  function retirerBroyeur() { var B = M.br; if (!B) return; B.e.forEach(function (e) { if (!e.dead) e.die(true); }); B.obus.forEach(function (o) { O.racine.remove(o.r); O.racine.remove(o.o); }); O.racine.remove(B.m); M.br = null; }
  function gardien(dt) { var h = N.maison(), B = M.br; if (N.mer && B && hyp(B.x - N.b.pos.x, B.z - N.b.pos.z) < 300 && !B.garde) { dessinerBroyeur(dt); return; } if (B && !B.garde) retirerBroyeur(); if (!M.br) { var p = M.gp || (M.gp = large(.9, 170)), m = broyeur(); O.racine.add(m); M.br = { m: m, x: p.x, z: p.z, yaw: 2.4, e: [], obus: [], garde: 1 }; } B = M.br; B.m.visible = O.dist(B.x, B.z) < 420; if (B.m.visible) dessinerBroyeur(dt); void h; }

  // ================================================= APRÈS L'HISTOIRE : PATROUILLES ET STAND DE TIR =================================================
  function preparerPatrouille() { var a = L0() * TAU; V.patR = [large(a, 180 + L0() * 120), large(a + .8 + L0(), 260 + L0() * 160)]; V.patF = []; }
  function patrouille(dt) {
    if (!N.mer) { if (M.rad.length) finMer(); N.coque = null; N.but = V.pat ? { u: 13.5, y: Y.I3, w: -10.5, txt: '🛟 Patrouille : prends la barre' } : null; return; } majCoque(dt); if (!V.pat) { N.but = null; if (M.rad.length) finMer(); return; }
    if (!M.rad.length) poserMer(V.patR, 8, floor(L0() * 99)); secourir(dt, function (i) { return V.patF.indexOf(i) >= 0; }, function (r) { V.patF.push(r.i); T('🛟 Naufragés à bord ! ' + V.patF.length + ' / 2'); }, function () { V.pat = 0; finMer(); S().patr++; O.bravo({ title: 'PATROUILLE RÉUSSIE !', text: '🛟 4 naufragés sauvés', sub: 'Patrouille numéro ' + S().patr, color: '#7fff9a' }, 150, 'Patrouille en mer'); });
  }
  function poudre(n) {
    var s = S(); if (s.ch < 2) { n.dire("Halte ! Le stand de tir est fermé : on ne tire pas dans le noir.", 5); return; } if (V.tir) { n.dire("Concentre-toi ! Les cibles, là-bas !", 3); return; }
    arme(); V.tir = { t: -3, n: 0, e: null }; n.dire("Bienvenue au stand ! 30 secondes, un maximum de cibles. Mets-toi derrière le comptoir... et feu !" + (s.tirRec ? " Ton record : " + s.tirRec + "." : ""), 6);
  }
  function stand(dt, l) {
    var q = V.tir; if (!q) return; q.t += dt; if (!l || P.salleEn(l.u, l.y + .3, l.w) !== P.PAR.tir) { if (q.e && !q.e.dead) q.e.die(true); V.tir = null; O.bandeau(''); O.toast('🎯 Tu as quitté le stand : on recommencera !', '#ffd0a0'); return; }
    if (q.t < 0) { O.bandeau('🎯 ' + Math.ceil(-q.t) + '...'); return; } if (q.t >= 30) { if (q.e && !q.e.dead) q.e.die(true); V.tir = null; O.bandeau(''); var s = S(), rec = q.n > s.tirRec; if (rec) s.tirRec = q.n; O.popup({ title: rec ? 'NOUVEAU RECORD !' : 'FIN DU TIR !', text: '🎯 ' + q.n + ' cibles touchées', sub: rec && q.n ? O.payer(min(150, q.n * 8), 'Stand de tir') : 'Ton record : ' + s.tirRec, color: '#ffd34d' }); bruit('victory'); O.sauver(); return; }
    O.bandeau('🎯 ' + q.n + '<small>' + Math.ceil(30 - q.t) + ' s</small>'); if (!q.e || q.e.dead) { if (!MOD.cible) MOD.cible = tas(function (b) { [[.62, 0xf4f4f4], [.46, 0xc8342c], [.3, 0xf4f4f4], [.15, 0xc8342c]].forEach(function (c, i) { b.cyl('mat', c[0], c[0], .08, 0, .7, i * .03, c[1], PI / 2, 0, 0, 22); }); }); var w = -14 - L0() * 11, m = N.monde(3 + L0() * 7, Y.B + .3 + L0() * 1.6, w), mo = new K.Group(), c = MOD.cible.clone(); mo.add(c); mo.rotation.y = N.yaw(); var x0 = m.x, z0 = m.z, k = L0() * 6, ax = N.monde(1, 0, 0), ay = N.monde(0, 0, 0), ux = ax.x - ay.x, uz = ax.z - ay.z, br = q.n > 4 ? 1.1 : 0; q.e = O.ennemi({ type: 'ciblestand', nom: 'Cible', hp: 1, w: 1, h: 1.4, aggro: 0, modele: mo, x: m.x, y: m.y, z: m.z, update: function (e) { var d = sin(e.t * 2 + k) * br; e.pos.x = x0 + ux * d; e.pos.z = z0 + uz * d; }, mort: function () { if (V.tir) { V.tir.n++; bruit('correct', { pitch: 1 + V.tir.n * .03 }); } } }); }
  }
  // les 5 insignes cachés, les coffres
  var INS = [[16.5, Y.I3, 5.5], [3.5, Y.B, 55.5], [3.5, Y.A, -42.5], [.5, Y.PLAGE, -84.5], [9.8, Y.A, 45.5]];
  function tresors() {
    INS.forEach(function (q, i) { var o = O.objet({ modele: tas(function (b) { b.tour('chrome', [[0, -.05], [.3, -.05], [.34, 0], [.3, .05], [0, .05]], 20, 0, 0, 0, 0xffd34d, PI / 2); b.box('mat', .08, .34, .14, 0, -.02, 0, 0x23406e); b.box('mat', .26, .07, .14, 0, .08, 0, 0x23406e); b.box('mat', .3, .07, .14, 0, -.16, 0, 0x23406e); }), x: 0, y: q[1], z: 0, rayon: 1.5, haut: 2, couleur: 0xffd34d, hauteurFaisceau: 1.6, visible: function () { return S().ins.indexOf(i) < 0 && N.on; }, unique: false, pris: function () { var s = S(); if (s.ins.indexOf(i) >= 0) return; s.ins.push(i); if (s.ins.length < 5) O.popup({ title: 'INSIGNE DU GOÉLAND ' + s.ins.length + ' / 5', text: '🎖️ Un insigne doré, bien caché !', sub: O.payer(40, 'Insigne caché'), color: '#ffd34d' }); else { O.bravo({ title: 'LES 5 INSIGNES !', text: '🎖️ Tu connais le Goéland mieux que son Commandant', color: '#ffd34d' }, 300, 'Les 5 insignes'); O.medaille('navire-insignes', 'Fouineur des mers', '🎖️', 'Trouver les 5 insignes cachés du Goéland'); } O.sauver(); } }); N.fixe(o, q[0], q[1], q[2], 0); });
    var c = O.coffre({ x: 0, y: Y.B, z: 0, texte: 'ouvrir le coffre du Commandant 🧰', visible: function () { return N.on; }, ouvert: function () { return !!S().coffre; }, verrou: function () { return S().ch >= 8 ? null : '🔒 Le coffre du Commandant : il est réservé au Capitaine du navire'; }, ouvrir: function () { S().coffre = 1; g.player.giveWeapon('rocket', false, { auto: true }); O.bravo({ title: 'LE COFFRE DU COMMANDANT !', text: '🚀 Un lance-roquettes de la Marine, et beaucoup de chaussettes', color: '#ffd34d' }, 500, 'Coffre du Commandant'); } }); N.fixe(c, 4, Y.B, 43.6, PI);
    var c2 = O.coffre({ x: 0, y: Y.B, z: 0, texte: 'ouvrir la caisse d\'armes 🧰', visible: function () { return N.on; }, ouvert: function () { return !!S().arm; }, verrou: function () { return S().ch >= 2 ? null : '🔒 Trop sombre : rallume d\'abord le navire'; }, ouvrir: function () { S().arm = 1; g.player.giveWeapon('shotgun', false, { auto: true }); O.popup({ title: 'CAISSE D\'ARMES', text: '💥 Un fusil à pompe de la Marine', sub: O.payer(60, 'Caisse d\'armes'), color: '#7fff9a' }); } }); N.fixe(c2, 4, Y.B, -36.8, -PI / 2);
  }

  // ================================================= LE MODULE =================================================
  N.m = OC.module({
    id: 'navire', duo: ['celui qui pilote ou qui ouvre', 'celui qui tire ou qui protège'],
    etat: function () { return { ch: 0, vannes: 0, coeur: 0, traces: 0, trappe: 0, sonar: 0, vague: 0, cle: 0, radeaux: [], ins: [], tirRec: 0, coffre: 0, arm: 0, patr: 0, ancT: null }; },
    init: function (o) { O = o; K = o.K; g = o.game; if (!N.init()) return; decor(); gens(); tresors(); N.quand = { barre: null, retenir: function () { return S().ch === 6 && M.br && !V.paix ? '🌫️ Impossible de jeter l\'ancre en plein combat !' : N.filme ? ' ' : null; }, viser: viser }; M.pret = 1; },
    sync: function () {
      if (!M.pret) return; var s = S(), c = s.ch; N.courant = c < 2 ? 0 : c === 4 ? 2 : 1; if (s.trappe) ouvrirTrappe(); if (c === 2 && s.traces || c > 2 && M.traces.children.length) tracer(); M.traces.visible = c === 2 && !!s.traces;
      M.vannes.forEach(function (v, i) { v.li.material.color.setHex(VANNES[i][3] < s.vannes || c > 1 ? 0x5aff8a : 0xff5a3a); });
      if (c >= 2 && !V.fete) place('cormoran', 11.2, Y.I3, -6.5, -PI / 2); if (c >= 3 && !V.fete) place('grib', 13.5, Y.I2, 9.5, 0); M.pnj.cric.visible = c >= 5; M.pnj.grib.visible = c >= 3 || !!s.trappe;
      if (c !== 4 && M.robots.length) nettoyerRobots(); if (c !== 5 && c < 8 && M.rad.length && !V.versDuel) finMer(); if (c === 7) N.coque = null; if (c >= 7) V.bleu = 1;
    },
    update: function (dt) {
      if (!M.pret) return; N.maj(dt); var s = S(), c = s.ch, l = N.dedans(), p = g.player.pos, t = O.t, i, on = c >= 2 || V.demar;
      if (V.chVu !== c) { V.chVu = c; N.m.sync(O); }
      M.ca.material.color.setHex(on ? (c === 4 ? 0xffd0c0 : 0x9ff2ff) : 0x1c2a34); M.cb.visible = !!on; var e = on ? 1 + sin(t * 2.4) * .07 : .8; M.ca.scale.setScalar(e); M.cb.scale.setScalar(e * 1.05 + sin(t * 5) * .03); for (i = 2; i < M.coeur.children.length; i++) { M.coeur.children[i].rotation.x += dt * (on ? 1.4 : .05) * (i - 1); M.coeur.children[i].rotation.y += dt * (on ? .9 : .03); }
      M.vannes.forEach(function (v) { if (v.vit > 0) { v.r.rotation.x += v.vit * dt; v.vit -= dt * 6; } }); M.pads.forEach(function (q) { q.on = max(0, (q.on || 0) - dt); q.b.visible = q.on > 0; q.l.visible = c === 3 && !!V.sonar; }); if (M.mt) M.mt.opacity = .55 + sin(t * 3) * .25;
      M.barre.rotation.z = N.mer ? N.b.yawRate * 4 : 0; M.guideBarre.visible = c >= 5 && !N.mer && (c === 5 || c === 6 || !!V.pat);
      if (O.I.mode !== 'playing') return;
      // un K.O. à bord : on revient sur le ponton du navire
      if (l) { var q = N.monde(-20, 0, 38); O.s.retour = { x: floor(q.x), z: floor(q.z), de: 'navire' }; }
      if (l && !g.player.vehicle && l.y > 38.5 && l.y < 42 && hyp(l.u - 13.5, l.w + 11.4) < 1.9) { if (c < 5) { if (O.pressE('toucher la barre ⚓')) { O.toast(c === 4 ? '🔒 La clé de la barre a disparu ! Un robot l\'a volée' : '🔒 La barre est bloquée. Le Commandant te la confiera plus tard', '#ffd0a0', true); bruit('hit'); } } else if (c !== 7 && O.pressE('prendre la barre du Goéland ⚓')) N.prendre(); }
      if (c === 0) N.but = O.dist(N.ox, N.oz) < 170 && l ? { u: -8, y: Y.H, w: 38, txt: '⚓ Parle au Commandant Cormoran, dans le hangar' } : null;
      else if (c === 1) chap1(dt, l); else if (c === 2) chap2(dt, l); else if (c === 3) chap3(dt, l); else if (c === 4) chap4(dt, l); else if (c === 5) chap5(dt, l); else if (c === 6) chap6(dt);
      else if (c === 7) { N.but = N.mer ? { x: N.maison()[0] + 60, z: N.maison()[1], txt: '⚓ Jette l\'ancre en eau profonde : arrête-toi, puis E' } : { u: 11.8, y: Y.I3, w: -5.5, txt: '🎖️ Va voir le Commandant Cormoran sur la passerelle' }; gardien(dt); }
      else { patrouille(dt); gardien(dt); }
      stand(dt, l); void p;
    }
  });
  // le viseur des canons s'accroche doucement à ce qui est proche du point visé
  function viser(x, y, z) { var b = null, bd = 1e9; M.mines.concat(M.br && M.br.e || []).forEach(function (e) { if (e.dead || e.untargetable) return; var d = hyp(e.pos.x - x, e.pos.z - z), D = hyp(e.pos.x - N.b.pos.x, e.pos.z - N.b.pos.z), cd = N.b.camDir, o = N.b.camPos, ex = e.pos.x - o.x, ez = e.pos.z - o.z, an = abs(Math.atan2(cd.x * ez - cd.z * ex, cd.x * ex + cd.z * ez)); if ((an < .085 || d < 14) && D < 280 && an * 100 + D * .05 < bd) { bd = an * 100 + D * .05; b = e; } }); if (!b) return null; var v = M.br && M.br.e.indexOf(b) >= 0 ? M.br.v : 0, tv = hyp(b.pos.x - N.b.pos.x, b.pos.z - N.b.pos.z) / 92; return { x: b.pos.x - (v ? sin(M.br.yaw) * v * tv : 0), y: b.pos.y + b.def.h * .5, z: b.pos.z - (v ? cos(M.br.yaw) * v * tv : 0) }; }
})();
