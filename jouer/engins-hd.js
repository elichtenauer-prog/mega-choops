/* MEGA CHOOPS - Le tank et l'hélicoptère réalistes (décembre 2026)
   Demande d'Edouard : « Hélicoptère et tank beaucoup plus réaliste ».
   Ce fichier ne fait que fabriquer ce qu'on voit, avec l'atelier de modeles-hd.js. Vitesse, tir, canon, points de vie, siège : rien ne change
   (tourelle, canon, bouches des armes et rotors gardent leur place : ce sont les mêmes groupes qu'avant).
   Tank : châssis bas à glacis, camouflage, 7 galets par côté, chenilles en vrais patins qui avancent avec le tank (et tournent à l'envers dans un pivot).
   Hélico : fuselage galbé, verrière vitrée (on voit le héros aux commandes), turbines, 4 pales profilées, paniers à roquettes, missiles, tourelleau, patins ;
   quand le rotor tourne vite, on voit un disque flou, et au ras de l'eau il soulève des ronds et des embruns.
   Branché dans jouer/index.html par outils/brancher-cotes.py. MCEngins.actif = false avant le chargement = anciens modèles. */
(function () {
  'use strict';
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, pow = Math.pow, hyp = Math.hypot;
  var NOIR = 0x17181d, ACIER = 0x5b6068, FONTE = 0x3a3d42, GOMME = 0x202125, B = 0xffffff, SABLE = 0xb9ab84, K = null, H, L = [];
  function mel(a, b, t) { return a + (b - a) * t; }
  function doux(a, b, v) { v = max(0, min(1, (v - a) / (b - a))); return v * v * (3 - 2 * v); }
  function courbe(P) { return function (t) { for (var i = 1; i < P.length; i++) if (t <= P[i][0]) { var a = P[i - 1], b = P[i], k = (t - a[0]) / (b[0] - a[0]); return mel(a[1], b[1], k * k * (3 - 2 * k) * .6 + k * .4); } return P[P.length - 1][1]; }; }
  function has(i, j) { var n = sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }

  // ---------- la peinture militaire : grandes taches douces, lignes de tôle, rivets, poussière (l'image se répète sans bord) ----------
  function camouflage(c1, c2, c3) {
    var n = 512, c = document.createElement('canvas'); c.width = c.height = n; var x = c.getContext('2d'), i, k; x.fillStyle = c1; x.fillRect(0, 0, n, n);
    function tache(col, g, nb, r0) { x.fillStyle = col; for (i = 0; i < nb; i++) { var X = has(i, g) * n, Y = has(i, g + 1) * n, a = has(i, g + 2) * TAU, r = r0 * (.6 + has(i, g + 3) * .8); [-n, 0, n].forEach(function (dx) { [-n, 0, n].forEach(function (dy) { x.beginPath(); for (k = 0; k <= 26; k++) { var e = k / 26 * TAU, R = r * (1 + .34 * sin(e * 2 + a) + .2 * sin(e * 3 + a * 2.3) + .1 * sin(e * 5 + a)); x.lineTo(X + dx + cos(e + a) * R * 1.7 * cos(a) - sin(e + a) * R * .75 * sin(a), Y + dy + cos(e + a) * R * 1.7 * sin(a) + sin(e + a) * R * .75 * cos(a)); } x.fill(); }); }); } }
    tache(c2, 3, 11, 44); tache(c3, 17, 8, 30);
    for (i = 0; i < 900; i++) { x.fillStyle = has(i, 5) > .5 ? 'rgba(255,250,225,.05)' : 'rgba(0,0,0,.06)'; x.fillRect(has(i, 6) * n, has(i, 7) * n, 2 + has(i, 8) * 9, 1 + has(i, 9) * 3); }
    function ligne(a, b, l, h) { x.fillStyle = 'rgba(0,0,0,.34)'; x.fillRect(a, b, l, h); x.fillStyle = 'rgba(255,255,255,.16)'; x.fillRect(a + (h > l ? 2 : 0), b + (h > l ? 0 : 2), l, h); }
    ligne(0, 128, n, 2); ligne(0, 384, n, 2); ligne(170, 128, 2, 256); ligne(400, 384, 2, 256); ligne(400, 0, 2, 128);
    for (i = 0; i < 32; i++) [120, 392].forEach(function (Y) { x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(i * 16 + 8, Y, 2, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.arc(i * 16 + 7.4, Y - .7, 1, 0, TAU); x.fill(); });
    var t = new K.CanvasTex(c); t.wrapS = t.wrapT = 1000; t.colorSpace = 'srgb'; t.anisotropy = 4; t.repeat.set(.3, .3); return t;
  }
  function peintures() {
    var M = H.matieres(K); if (M.camoT) return M;
    M.camoT = new K.Phong({ vertexColors: true, map: camouflage('#6b7152', '#474e38', '#877b5e'), specular: 0x22241c, shininess: 14, side: 2 });
    M.camoH = new K.Phong({ vertexColors: true, map: camouflage('#77806a', '#565f4f', '#8b8f78'), specular: 0x3a3d38, shininess: 34, side: 2 });
    M.camoT.shadowSide = M.camoH.shadowSide = 1; return M;
  }
  function vider(g, garder) { g.children.slice().forEach(function (o) { if (garder.indexOf(o) < 0) g.remove(o); }); }
  // un volume entre un contour du bas et un contour du haut ([x, z] dans le même ordre)
  function volume(b, cat, bas, y0, haut, y1, c, dessus) {
    var n = bas.length, i, cx = 0, cz = 0; for (i = 0; i < n; i++) { cx += haut[i][0] / n; cz += haut[i][1] / n; }
    for (i = 0; i < n; i++) { var j = (i + 1) % n; b.plat(cat, [[bas[i][0], y0, bas[i][1]], [bas[j][0], y0, bas[j][1]], [haut[j][0], y1, haut[j][1]], [haut[i][0], y1, haut[i][1]]], c); if (dessus !== false) b.plat(cat, [[cx, y1, cz], [haut[i][0], y1, haut[i][1]], [haut[j][0], y1, haut[j][1]]], c); }
  }
  function etoile(b, x, y, z, r, s) { for (var j = 0; j < 5; j++) { var a = j / 5 * TAU + PI / 2; b.plat('mat', [[x, y, z], [x, y + sin(a - .628) * r * .42, z + cos(a - .628) * r * .42 * s], [x, y + sin(a) * r, z + cos(a) * r * s], [x, y + sin(a + .628) * r * .42, z + cos(a + .628) * r * .42 * s]], 0xf2ead0); } }

  // =====================================================================================
  //  1. LE TANK RHINO
  // =====================================================================================
  // le tour de chenille : une suite de points [z, y], puis des points régulièrement espacés
  var TOUR = (function () {
    var P = [], i, a; function arc(z, y, r, a0, a1, n) { for (i = 0; i <= n; i++) { a = mel(a0, a1, i / n); P.push([z + cos(a) * r, y + sin(a) * r]); } }
    P.push([-1.72, .06], [0, .055], [1.72, .06]); arc(2.24, .62, .4, -PI * .3, PI / 2, 9); for (i = 1; i < 8; i++) P.push([mel(2.24, -2.24, i / 8), 1.02 - .035 * abs(sin(i / 8 * PI * 3))]); arc(-2.24, .62, .4, PI / 2, PI * 1.3, 9); P.push(P[0]);
    var L = [0], t = 0; for (i = 1; i < P.length; i++) { t += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); L.push(t); }
    return { long: t, en: function (s, o) { s = ((s % t) + t) % t; var i = 1; while (L[i] < s) i++; var k = (s - L[i - 1]) / (L[i] - L[i - 1] || 1), A = P[i - 1], C = P[i]; o.z = mel(A[0], C[0], k); o.y = mel(A[1], C[1], k); o.a = Math.atan2(C[1] - A[1], C[0] - A[0]); return o; } };
  })();
  var NP = 42, GAL = [-1.66, -1.1, -.55, 0, .55, 1.1, 1.66];
  function geo1(b) { return b.geos()[0][1]; }
  function piecesTank() {
    if (L.pieces) return L.pieces; var b = new H.Tas(), p = {}, i;
    // un patin : plaque d'acier, crampon, deux tampons de gomme, dent de guidage
    b.box('metal', .76, .05, TOUR.long / NP * .86, 0, 0, 0, FONTE, 0, 0, 0, .012); b.box('metal', .72, .05, .035, 0, -.035, 0, ACIER, 0, 0, 0, .01); [-.2, .2].forEach(function (x) { b.box('metal', .27, .05, .1, x, -.03, .005, GOMME, 0, 0, 0, .012); }); b.box('metal', .05, .11, .07, 0, .07, 0, FONTE, 0, 0, 0, .012); [-.37, .37].forEach(function (x) { b.box('metal', .06, .07, .09, x, 0, 0, ACIER, 0, 0, 0, .015); });
    p.patin = geo1(b);
    // un galet double : bandage de gomme, jante creuse, moyeu et boulons (axe selon x)
    b = new H.Tas(); b.dans(0, 0, 0, 0, 0, PI / 2, 0, function () {
      [-.19, .19].forEach(function (y) { b.tour('metal', [[.25, -.1], [.33, -.11], [.355, -.08], [.355, .08], [.33, .11], [.25, .1]], 22, 0, y, 0, GOMME); b.cyl('metal', .26, .26, .15, 0, y, 0, 0x5f6a40, 0, 0, 0, 20); });
      [-1, 1].forEach(function (s) { b.tour('metal', [[.25, 0], [.2, -.03], [.12, -.02], [.1, .05], [0, .07]], 18, 0, s * .27, 0, 0x6f7a48, s < 0 ? PI : 0); for (i = 0; i < 8; i++) { var a = i / 8 * TAU; b.cyl('metal', .018, .018, .03, cos(a) * .165, s * .26, sin(a) * .165, ACIER, 0, 0, 0, 6); } });
    }); p.galet = geo1(b);
    // le barbotin : roue dentée
    b = new H.Tas(); b.dans(0, 0, 0, 0, 0, PI / 2, 0, function () { [-.24, .24].forEach(function (y) { b.cyl('metal', .33, .33, .06, 0, y, 0, ACIER, 0, 0, 0, 22); for (i = 0; i < 12; i++) { var a = i / 12 * TAU; b.box('metal', .09, .055, .07, cos(a) * .35, y, sin(a) * .35, ACIER, 0, -a, 0, .012); } }); b.cyl('metal', .2, .2, .5, 0, 0, 0, FONTE, 0, 0, 0, 16); [-1, 1].forEach(function (s) { b.tour('metal', [[.2, 0], [.13, .05], [0, .08]], 14, 0, s * .27, 0, 0x6f7a48, s < 0 ? PI : 0); }); }); p.barbotin = geo1(b);
    return (L.pieces = p);
  }
  function tank(k, m) {
    K = k; H = window.MCModeles; if (!E.actif || !H) return m; var M = peintures(), D = m.userData, t = D.turret, br = D.barrel, C = 'camoT', b = new H.Tas(), i, P = piecesTank();
    vider(m, [t]); vider(t, [br, D.mg.parent]); vider(br, [D.muzzle]); vider(D.mg.parent, [D.mg]);
    // ---- la caisse ----
    b.plaque(C, [[.42, -2.2], [.42, 2.2], [.8, 2.58], [1.46, 2.56], [1.46, -1.3], [.98, -2.72], [.72, -2.62]], 2.44, 0, 0, 0, B);
    b.miroir(function (s) {
      b.plaque(C, [[1.08, -2.5], [1.08, 2.58], [1.46, 2.56], [1.46, -1.3]], .84, s * 1.62, 0, 0, B);                                                       // les caissons au-dessus des chenilles
      for (i = 0; i < 6; i++) { var z = -2.06 + i * .82; b.box(C, .07, .46, .79, s * 2.06, 1.08, z, B, 0, 0, s * .035, .02); b.box('metal', .035, .16, .78, s * 2.05, .8, z, GOMME, 0, 0, 0, .01); [-.28, .28].forEach(function (d) { b.cyl('metal', .028, .028, .03, s * 2.1, 1.22, z + d, ACIER, 0, 0, PI / 2, 7); }); }   // les jupes
      b.plaque('metal', [[1.1, -2.48], [1.06, -2.5], [.84, -2.78], [.88, -2.8]], .8, s * 1.62, 0, 0, GOMME); b.box('metal', .8, .3, .04, s * 1.62, .98, 2.64, GOMME, -.1);                                   // les bavettes
      // phares sous grille, feux, crochets, câble de remorquage
      b.cyl('chrome', .1, .085, .1, s * .98, 1.2, -2.32, 0xd8dee6, PI / 2 - .35, 0, 0, 16); b.cyl('lueur', .08, .08, .02, s * .98, 1.215, -2.375, 0xfff6d0, PI / 2 - .35, 0, 0, 14); b.tube('metal', [[s * .82, 1.12, -2.3], [s * .82, 1.36, -2.34], [s * 1.14, 1.36, -2.34], [s * 1.14, 1.12, -2.3]], .018, FONTE, 5); b.tube('metal', [[s * .98, 1.36, -2.34], [s * .98, 1.05, -2.48]], .014, FONTE, 5);
      b.box('lueur', .16, .07, .03, s * 1.0, 1.28, 2.6, 0xff2a22); b.box('metal', .22, .12, .03, s * 1.0, 1.28, 2.585, NOIR); b.tore('metal', .09, .03, s * .72, .82, -2.74, ACIER, .3, 0, 0, 14, 6); b.tore('metal', .09, .03, s * .72, .78, 2.62, ACIER, 0, 0, 0, 14, 6);
      b.tube('metal', [[s * 1.86, 1.5, 1.9], [s * 1.9, 1.51, .6], [s * 1.86, 1.51, -.6], [s * 1.6, 1.47, -1.28]], .026, 0x74777c, 6);
      // coffres à outils, pelle, extincteur, échappements
      b.box(C, .5, .2, .95, s * 1.72, 1.57, 1.35, B, 0, 0, 0, .03); b.box('metal', .06, .05, .06, s * 1.72, 1.6, .86, ACIER); b.box(C, .46, .16, .7, s * 1.74, 1.55, .35, B, 0, 0, 0, .03);
      b.tour('metal', [[.13, 0], [.13, .3], [.1, .34]], 14, s * .72, 1.08, 2.46, FONTE, PI / 2 - .15); b.cyl('mat', .095, .095, .02, s * .72, 1.1, 2.8, 0x060607, PI / 2 - .15, 0, 0, 12);
    });
    b.tube('bois', [[1.36, 1.51, -.95], [1.36, 1.51, .3]], .022, 0xb98048, 6); b.box('metal', .2, .025, .26, 1.36, 1.51, -1.06, ACIER, 0, 0, 0, .01); b.cyl('laque', .075, .075, .42, -1.36, 1.55, -.55, 0xc8302a, PI / 2, 0, 0, 12);
    // glacis : écoutille du pilote, épiscopes, maillons de rechange, pare-boue
    b.tour(C, [[.34, 0], [.34, .06], [.28, .1], [0, .11]], 20, 0, 1.4, -1.12, B); [-.26, 0, .26].forEach(function (x) { b.box('metal', .17, .09, .1, x, 1.47, -1.5, FONTE, .2, 0, 0, .02); b.box('chrome', .13, .05, .02, x, 1.475, -1.555, 0x5a86a8, .2, 0, 0, 0); });
    b.dans(0, 1.17, -2.16, .315, 0, 0, 0, function () { for (i = -2; i <= 2; i++) { b.box('metal', .24, .05, .2, i * .27, .02, 0, FONTE, 0, 0, 0, .015); b.box('metal', .2, .05, .04, i * .27, .055, 0, ACIER, 0, 0, 0, .01); } });
    // plage moteur : grilles à lamelles, trappes, réservoirs
    b.box('metal', 2.2, .03, 1.15, 0, 1.475, 1.92, FONTE, 0, 0, 0, .01); b.miroir(function (s) { b.box(C, .06, .06, 1.15, s * 1.08, 1.5, 1.92, B); for (i = 0; i < 9; i++) b.box('metal', .94, .02, .085, s * .52, 1.5, 1.44 + i * .12, 0x4c5236, .5, 0, 0, 0); }); b.box(C, .08, .06, 1.15, 0, 1.5, 1.92, B); b.cyl('metal', .7, .74, .1, 0, 1.51, .15, FONTE, 0, 0, 0, 28);
    b.box('metal', .9, .3, .04, 0, 1.1, 2.6, FONTE, 0, 0, 0, .01); for (i = 0; i < 5; i++) b.box('metal', .86, .03, .05, 0, .99 + i * .055, 2.62, ACIER, .4, 0, 0, 0); etoile(b, 0, 0, 0, 0, 1);
    b.fin(m);
    // ---- la tourelle : blindage en coin ----
    var T = new H.Tas(), A0 = [[-.42, -1.62], [.42, -1.62], [1.14, -.72], [1.2, 1.3], [.92, 1.56], [-.92, 1.56], [-1.2, 1.3], [-1.14, -.72]], A1 = [[-.46, -1.95], [.46, -1.95], [1.28, -.86], [1.3, 1.36], [.98, 1.66], [-.98, 1.66], [-1.3, 1.36], [-1.28, -.86]], A2 = [[-.44, -1.12], [.44, -1.12], [1.0, -.46], [1.08, 1.24], [.86, 1.46], [-.86, 1.46], [-1.08, 1.24], [-1.0, -.46]];
    volume(T, C, A0, .03, A1, .38, B, false); volume(T, C, A1, .38, A2, .82, B);
    // le trou du canon dans le coin avant, et la jointure sombre
    T.box('metal', .84, .5, .3, 0, .42, -1.62, NOIR, 0, 0, 0, .03);
    // écoutille du chef (le héros en sort), épiscopes tout autour, trappe ouverte derrière lui
    T.tour(C, [[.52, 0], [.5, .12], [.42, .16], [.37, .16], [.37, .02]], 28, 0, .8, -.15, B); for (i = 0; i < 8; i++) { var a = i / 8 * TAU + .39; T.dans(sin(a) * .46, .92, -.15 - cos(a) * .46, 0, -a, 0, 0, function () { T.box('metal', .15, .08, .09, 0, 0, 0, FONTE, 0, 0, 0, .015); T.box('chrome', .11, .045, .015, 0, 0, -.05, 0x5a86a8, 0, 0, 0, 0); }); } T.cyl('mat', .36, .36, .02, 0, .825, -.15, 0x0b0b0d, 0, 0, 0, 24); T.dans(0, .98, .37, 1.05, 0, 0, 0, function () { T.cyl(C, .37, .37, .05, 0, 0, .28, B, 0, 0, 0, 24); T.box('metal', .16, .05, .06, 0, .05, .3, ACIER); });
    // viseur panoramique, viseur du tireur, mitrailleuse de toit sur pivot
    T.tour('metal', [[.15, 0], [.13, .08], [.13, .14]], 16, -.62, .82, -.28, FONTE); T.box(C, .27, .3, .3, -.62, 1.1, -.28, B, 0, 0, 0, .05); T.box('chrome', .17, .15, .02, -.62, 1.13, -.436, 0x4a7ea6, 0, 0, 0, 0); T.box(C, .36, .2, .44, .66, .92, -.42, B, 0, 0, 0, .04); T.box('chrome', .24, .11, .02, .66, .93, -.645, 0x9a4a3a, 0, 0, 0, 0);
    T.dans(.7, .82, .35, 0, -.12, 0, 0, function () { T.cyl('metal', .05, .07, .26, 0, .13, 0, FONTE, 0, 0, 0, 10); T.box('metal', .1, .13, .52, 0, .32, 0, NOIR, 0, 0, 0, .02); T.tube('metal', [[0, .34, -.24], [0, .34, -1.05]], .026, ACIER, 8); T.tour('metal', [[.03, 0], [.045, .02], [.045, .12], [.03, .14]], 10, 0, .34, -1.0, NOIR, -PI / 2); T.box(C, .17, .16, .22, .15, .3, .02, B, 0, 0, 0, .02); T.miroir(function (s) { T.tube('metal', [[s * .05, .32, .26], [s * .09, .38, .34]], .016, NOIR, 5); }); });
    // lance-fumigènes, étoiles, numéro, paniers de rangement, antennes
    T.miroir(function (s) {
      for (i = 0; i < 4; i++) T.dans(s * (1.17 - i * .075), .55, -.62 - i * .13, 0, s * -.62, 0, 0, function () { T.cyl('metal', .055, .055, .26, 0, .02, -.1, FONTE, PI / 2 - .4, 0, 0, 10); T.cyl('mat', .04, .04, .01, 0, .072, -.222, NOIR, PI / 2 - .4, 0, 0, 10); });
      T.dans(s * 1.205, .6, .55, 0, 0, s * .46, 0, function () { etoile(T, s * .012, 0, 0, .19, 1); });
      T.box(C, .22, .3, .8, s * 1.32, .34, .72, B, 0, 0, 0, .03); T.box('metal', .23, .025, .82, s * 1.32, .46, .72, FONTE); T.tube('mat', [[s * .84, .8, 1.3], [s * .88, 1.5, 1.4], [s * .95, 2.5, 1.6]], [.022, .012, .006], NOIR, 5); T.tour('mat', [[.05, 0], [.035, .12]], 8, s * .84, .82, 1.3, NOIR);
      T.tube('metal', [[s * .98, .16, 1.62], [s * .98, .16, 2.16], [s * .98, .56, 2.16], [s * .98, .56, 1.62]], .018, FONTE, 5);
    });
    [.16, .3, .43, .56].forEach(function (y) { T.tube('metal', [[-.98, y, 2.16], [.98, y, 2.16]], .015, FONTE, 5); }); for (i = -3; i <= 3; i++) T.tube('metal', [[i * .3, .16, 1.62], [i * .3, .16, 2.16], [i * .3, .56, 2.16]], .013, FONTE, 4);
    T.cyl('toile', .15, .15, 1.0, -.38, .32, 1.92, 0x8a8a5c, 0, 0, PI / 2, 12); T.box('mat', .5, .32, .36, .52, .34, 1.9, 0x5c5a3c, 0, 0, 0, .06); T.box('metal', .3, .34, .16, .08, .35, 2.02, 0x4a5531, 0, 0, 0, .03); T.cyl('metal', .02, .02, .5, .3, 1.05, 1.2, ACIER, 0, 0, 0, 6); T.boule('metal', .045, .03, .045, .3, 1.32, 1.2, FONTE, 8);
    T.fin(t);
    // ---- le canon : masque, manchon thermique, évacuateur de fumée, collier du bout ----
    var N = new H.Tas(); N.box(C, .78, .44, .52, 0, 0, -.12, B, 0, 0, 0, .08); N.tour(C, [[.29, 0], [.26, .16], [.2, .3]], 18, 0, 0, -.36, B, -PI / 2); N.box('metal', .1, .1, .1, .3, .05, -.4, NOIR);
    N.tour(C, [[.155, .4], [.155, 1.45], [.215, 1.52], [.225, 1.7], [.225, 2.1], [.215, 2.25], [.148, 2.34], [.142, 3.42]], 18, 0, 0, 0, B, -PI / 2); [.62, 1.02, 1.42, 2.62, 3.0].forEach(function (d) { N.tore('metal', .152, .014, 0, 0, -d, FONTE, 0, 0, 0, 18, 5); }); N.tour('metal', [[.142, 3.4], [.165, 3.44], [.165, 3.64], [.12, 3.67], [.095, 3.67], [.095, 3.45]], 18, 0, 0, 0, FONTE, -PI / 2); N.cyl('mat', .094, .094, .01, 0, 0, -3.5, 0x050506, PI / 2, 0, 0, 14); N.box('metal', .05, .06, .09, 0, .18, -3.54, ACIER);
    N.fin(br); var G = new H.Tas(); G.tube('metal', [[0, 0, .1], [0, 0, -.9]], .042, NOIR, 8); for (i = 0; i < 6; i++) G.tore('metal', .045, .01, 0, 0, -.35 - i * .08, FONTE, 0, 0, 0, 8, 4); G.fin(D.mg.parent);
    // ---- le train de roulement : des pièces répétées, 3 dessins en tout ----
    var im = function (g, n) { var o = new K.Instances(g, M.metal, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.mcReal = 1; m.add(o); return o; };
    var R = { m: m, patins: im(P.patin, NP * 2), galets: im(P.galet, GAL.length * 2), barb: im(P.barbotin, 4), s: [0, 0], v: null }; D.wheels = []; D.mcTrain = R; poserTrain(R); L.push(R); return m;
  }
  var OB = null, o1 = {};
  function poserTrain(R) {
    var i, c, n = 0, x, s; if (!OB) OB = new K.Group();
    for (c = 0; c < 2; c++) {
      x = c ? 1.62 : -1.62; s = R.s[c];
      for (i = 0; i < NP; i++) { TOUR.en(s + i * TOUR.long / NP, o1); OB.position.set(x, o1.y, o1.z); OB.rotation.set(-o1.a, 0, 0); OB.scale.set(1, 1, 1); OB.updateMatrix(); R.patins.setMatrixAt(n++, OB.matrix); }
      for (i = 0; i < GAL.length; i++) { OB.position.set(x, .445, GAL[i]); OB.rotation.set(s / .38 + i, 0, 0); OB.updateMatrix(); R.galets.setMatrixAt(c * GAL.length + i, OB.matrix); }
      [2.24, -2.24].forEach(function (z, j) { OB.position.set(x, .62, z); OB.rotation.set(s / .4 + j, 0, 0); OB.updateMatrix(); R.barb.setMatrixAt(c * 2 + j, OB.matrix); });
    }
    R.patins.instanceMatrix.needsUpdate = R.galets.instanceMatrix.needsUpdate = R.barb.instanceMatrix.needsUpdate = true;
  }

  // =====================================================================================
  //  2. L'HÉLICOPTÈRE
  // =====================================================================================
  function heli(k, m) {
    K = k; H = window.MCModeles; if (!E.actif || !H) return m; peintures(); var D = m.userData, C = 'camoH', b = new H.Tas(), i, corps = D.body, rot = D.rotor, qu = D.tail, gun = D.gun.parent;
    vider(corps, [rot, qu, gun]); vider(rot, []); vider(qu, []); vider(gun, [D.gun]);
    var Z0 = -3.35, Z1 = 6.55, W = courbe([[0, .05], [.04, .27], [.12, .46], [.25, .6], [.4, .68], [.52, .56], [.64, .3], [.8, .2], [1, .13]]), Ht = courbe([[0, .05], [.04, .22], [.12, .4], [.25, .58], [.4, .68], [.52, .6], [.64, .36], [.8, .24], [1, .18]]), Y = courbe([[0, 1.32], [.12, 1.45], [.3, 1.62], [.45, 1.75], [.6, 2.0], [1, 2.25]]);
    var sup = function (a, e) { return pow(abs(a), e) * (a < 0 ? -1 : 1); };
    // fuselage galbé ; le haut du poste de pilotage reste ouvert sous la verrière
    var ouvert = function (u, v, p) { return p[2] > -2.35 && p[2] < -.02 && sin(v * TAU) > .28; };
    b.nappe(C, 54, 28, function (u, v) { var a = v * TAU; return [sup(cos(a), .72) * W(u), Y(u) + sup(sin(a), .8) * Ht(u), mel(Z0, Z1, u)]; }, function (u, v, p) { return ouvert(u, v, p) ? null : B; }, { auto: true, fermeV: true });
    // intérieur : plancher, dossier, tableau de bord avec écrans, manche
    b.box('mat', 1.0, .06, 2.3, 0, 1.18, -1.15, 0x23252a); b.box('mat', 1.12, 1.1, .1, 0, 1.75, .02, 0x2b2e33); b.miroir(function (s) { b.box('mat', .05, .55, 2.2, s * .5, 1.42, -1.15, 0x2b2e33, 0, 0, s * -.08); b.tube('metal', [[s * .2, 1.2, -.75], [s * .19, 1.5, -.8]], .02, NOIR, 6); });
    b.box('mat', .48, .14, .5, 0, 1.24, -.42, 0x33302c, 0, 0, 0, .05); b.box('mat', .46, .85, .12, 0, 1.68, -.1, 0x33302c, .1, 0, 0, .05); b.box('mat', .9, .34, .3, 0, 1.62, -1.35, 0x1b1c20, -.25, 0, 0, .06); [[-.26, 0x57e08a], [.02, 0x59c8ff], [.28, 0xffb03a]].forEach(function (q) { b.box('lueur', .19, .13, .01, q[0], 1.68, -1.19, q[1], -.25, 0, 0, 0); });
    // verrière : vitres et montants
    var VZ0 = -2.45, VZ1 = .05, vit = function (u, v) { var a = v * PI, z = mel(VZ0, VZ1, u), t = (z - Z0) / (Z1 - Z0), h = 1.02 * pow(sin(PI * mel(.03, .62, pow(u, .85))), .75), w = W(t) * .97; return [-sup(cos(a), .8) * w, Y(t) + Ht(t) * .3 + pow(sin(a), .75) * h * .98, z]; };
    b.nappe('verre', 14, 16, vit, 0x8fc4d8);
    [0.0, .3, .62, 1].forEach(function (u) { var P = []; for (i = 0; i <= 14; i++) P.push(vit(max(.02, u), i / 14)); b.tube(C, P, .032, 0xd8dcc8, 6); }); [.02, .28, .72, .98].forEach(function (v) { var P = []; for (i = 0; i <= 12; i++) P.push(vit(mel(.02, 1, i / 12), v)); b.tube(C, P, .028, 0xd8dcc8, 6); });
    // carénage du rotor et turbines avec entrées d'air et tuyères
    b.nappe(C, 18, 16, function (u, v) { var a = v * PI, r = pow(sin(PI * mel(.1, .97, u)), .5); return [-sup(cos(a), .7) * .46 * r, 2.15 + pow(sin(a), .6) * .95 * r * mel(1, .72, u), mel(-.02, 2.75, u)]; }, B, { auto: true });
    b.miroir(function (s) {
      b.nappe(C, 16, 18, function (u, v) { var a = v * TAU, r = mel(.3, .27, u) * (u < .06 ? .88 : 1); return [s * .66 + cos(a) * r, 2.36 + sin(a) * r * 1.02 + u * .05, mel(.12, 2.0, u)]; }, B, { auto: true, fermeV: true }); b.tore('metal', .27, .045, s * .66, 2.36, .12, ACIER, 0, 0, 0, 20, 6); b.cyl('mat', .25, .25, .02, s * .66, 2.36, .16, 0x0a0a0c, PI / 2, 0, 0, 18); b.tour('metal', [[.1, 0], [.07, .1], [0, .16]], 12, s * .66, 2.36, .16, ACIER, -PI / 2); for (i = 0; i < 8; i++) { var a = i / 8 * TAU; b.dans(s * .66 + cos(a) * .17, 2.36 + sin(a) * .17, .14, 0, 0, a, 0, function () { b.box('metal', .16, .035, .02, 0, 0, 0, 0x8a9098, .5, 0, 0, 0); }); }
      b.dans(s * .7, 2.42, 1.98, 0, s * .32, 0, 0, function () { b.tour('metal', [[.25, 0], [.235, .3], [.25, .5], [.22, .5], [.2, .1]], 18, 0, 0, 0, 0x4a4640, PI / 2); b.cyl('mat', .2, .2, .01, 0, 0, .2, 0x070708, PI / 2, 0, 0, 16); }); for (i = 0; i < 5; i++) b.box('metal', .02, .13, .05, s * .965, 2.38, .7 + i * .11, FONTE, .5, 0, 0, 0);
      // moignons d'aile, panier à roquettes (19 tubes) et râtelier de missiles
      b.nappe(C, 12, 12, function (u, v) { var a = v * TAU, q = cos(a), lo = mel(.98, .68, u); return [s * mel(.5, 2.02, u), 1.86 - u * .12 + sin(a) * .075 * (q > 0 ? 1 - q * .7 : 1), .12 + q * lo / 2 + u * .08]; }, B, { auto: true, fermeV: true }); b.box(C, .08, .2, .72, s * 2.02, 1.74, .18, B, 0, 0, 0, .03); b.boule('lueur', .045, .045, .07, s * 2.08, 1.74, -.1, s > 0 ? 0x35e06a : 0xff3a2a, 8);
      var xr = s * 1.4625, xm = s * .9125; [xr, xm].forEach(function (x) { b.box('metal', .09, .24, .5, x, 1.7, -.02, FONTE, 0, 0, 0, .02); });
      b.dans(xr, 1.42, -.05, 0, 0, 0, 0, function () { b.tour('metal', [[.2, -.62], [.235, -.58], [.235, .52], [.15, .68]], 20, 0, 0, 0, 0x6b725c, PI / 2); b.cyl('metal', .2, .2, .02, 0, 0, -.615, ACIER, PI / 2, 0, 0, 20); [[0, 0], [1, .078], [2, .155]].forEach(function (q) { var n = q[0] ? q[0] * 6 : 1; for (i = 0; i < n; i++) { var a = i / n * TAU; b.cyl('mat', .03, .03, .02, cos(a) * q[1], sin(a) * q[1], -.622, 0x08080a, PI / 2, 0, 0, 8); b.boule('mat', .02, .02, .03, cos(a) * q[1], sin(a) * q[1], -.625, 0xc24a2a, 6); } }); [-.3, .2].forEach(function (z) { b.tore('metal', .236, .012, 0, 0, z, FONTE, 0, 0, 0, 20, 5); }); });
      b.dans(xm, 1.42, -.05, 0, 0, 0, 0, function () { b.box('metal', .06, .2, 1.0, 0, .04, 0, FONTE, 0, 0, 0, .015); [[-.125, .09], [.125, .09], [-.125, -.13], [.125, -.13]].forEach(function (q) { b.tour('laque', [[0, -.74], [.05, -.7], [.075, -.6], [.075, .56], [.05, .6]], 14, q[0], q[1], 0, 0x4d5440, PI / 2); b.boule('chrome', .05, .05, .05, q[0], q[1], -.7, 0x2a2016, 8); b.tore('mat', .077, .008, q[0], q[1], -.42, 0xe8c23a, 0, 0, 0, 14, 4); for (i = 0; i < 4; i++) b.dans(q[0], q[1], .42, 0, 0, i * PI / 2 + PI / 4, 0, function () { b.plaque('metal', [[.07, -.12], [.07, .12], [.15, .12], [.15, .02]], .012, 0, 0, 0, FONTE); }); }); });
      // patins et jambes
      b.tube('metal', [[s * .98, .32, -1.95], [s * .98, .1, -1.6], [s * .98, .08, -1.2], [s * .98, .08, 1.35], [s * .98, .12, 1.5]], .055, 0x4a4e52, 9); [[-.95, 1.2], [.85, 1.2]].forEach(function (q) { b.tube(C, [[s * .3, 1.12, q[0]], [s * .72, .82, q[0]], [s * .98, .1, q[0]]], [.06, .05, .045], 0xe4e4d8, 8); }); b.box('metal', .16, .03, .5, s * .98, .15, -.55, ACIER, 0, 0, 0, .01);
      etoile(b, s * .262, 2.05, 3.1, .15, 1); b.box('mat', .012, .03, .5, s * .57, 1.62, -.6, 0xe8c23a, 0, 0, 0, 0);
      // empennage
      b.nappe(C, 8, 12, function (u, v) { var a = v * TAU, q = cos(a), lo = mel(.62, .42, u); return [s * mel(.12, 1.15, u), 2.24 + sin(a) * .045 * (q > 0 ? 1 - q * .7 : 1), 5.3 + q * lo / 2 + u * .1]; }, B, { auto: true, fermeV: true }); b.plaque(C, [[2.02, 5.18], [2.02, 5.68], [2.62, 5.82], [2.62, 5.5]], .045, s * 1.16, 0, 0, B);
    });
    b.box('metal', .1, .12, 4.0, 0, 2.62, 4.2, 0x666c5a, -.02, 0, 0, .03);                                                                     // arbre de transmission sur la poutre
    b.plaque(C, [[2.0, 5.75], [1.72, 6.35], [2.0, 6.62], [2.5, 6.75], [3.7, 7.12], [3.78, 6.75], [2.75, 6.0], [2.5, 5.6]].map(function (p) { return p; }), .11, 0, 0, 0, B); b.boule('lueur', .05, .05, .05, 0, 3.82, 6.92, 0xff3a2a, 8); b.boule('metal', .12, .15, .19, .1, 2.86, 6.42, FONTE, 10); b.tube('metal', [[0, 1.75, 6.3], [0, 1.35, 6.62]], .03, ACIER, 6);
    // nez : boule de visée, sonde, antennes, coupe-câble ; feu à éclats
    b.boule('metal', .2, .21, .2, 0, 1.12, -2.95, FONTE, 14); b.cyl('chrome', .085, .085, .03, -.06, 1.13, -3.135, 0x4a7ea6, PI / 2, 0, 0, 14); b.cyl('chrome', .05, .05, .03, .1, 1.13, -3.125, 0x8a3a2a, PI / 2, 0, 0, 12); b.tube('metal', [[.2, 1.4, -3.2], [.22, 1.42, -3.75]], .014, ACIER, 5); b.plaque('metal', [[.98, 2.6], [.98, 3.0], [.72, 3.05], [.72, 2.85]], .025, 0, .35, 0, FONTE); b.tube('mat', [[0, 2.5, 3.2], [0, 2.95, 3.5]], .014, NOIR, 5); b.boule('lueur', .06, .05, .06, 0, 1.04, .8, 0xff3a2a, 8); b.cyl('chrome', .09, .08, .1, 0, 1.06, -2.2, 0xd8dee6, 0, 0, 0, 12); b.cyl('lueur', .07, .07, .02, 0, 1.0, -2.2, 0xfff6d0, 0, 0, 0, 12);
    b.cyl('metal', .1, .13, .5, 0, 3.15, .3, ACIER, 0, 0, 0, 14); b.tour('metal', [[.3, 0], [.32, .03], [.32, .07], [.1, .1]], 20, 0, 3.12, .3, FONTE); for (i = 0; i < 4; i++) { a = i / 4 * TAU + PI / 4; b.tube('metal', [[cos(a) * .27, 3.18, .3 + sin(a) * .27], [cos(a) * .24, 3.42, .3 + sin(a) * .24]], .018, ACIER, 5); }
    b.fin(corps); var a;
    // ---- le rotor : moyeu, attaches, pales profilées un peu tombantes, bouts jaunes ----
    var R = new H.Tas(); R.tour('metal', [[.22, -.1], [.25, -.04], [.25, .06], [.14, .12], [.1, .2], [0, .22]], 20, 0, 0, 0, FONTE);
    for (i = 0; i < 4; i++) R.dans(0, 0, 0, 0, i / 4 * TAU + PI / 4, 0, 0, function () { R.box('metal', .16, .12, .5, 0, 0, -.42, ACIER, 0, 0, 0, .03); R.cyl('metal', .05, .05, .22, .1, .02, -.52, 0x8a9098, 0, 0, 0, 8); R.nappe('mat', 14, 10, function (u, v) { var a = v * TAU, q = cos(a), r = mel(.6, 3.75, u), lo = .3 * (u > .93 ? 1 - (u - .93) * 7 : 1) * (u < .06 ? .6 + u * 6 : 1), tw = mel(.14, .02, u); return [q * lo / 2, sin(a) * .022 * (q > 0 ? 1 : 1.3) + q * lo / 2 * tw - pow(u, 2) * .16, -r]; }, function (u) { return u > .93 ? 0xe8c23a : u > .1 && u < .13 ? 0xb8bcc2 : 0x26282c; }, { auto: true, fermeV: true }); }); R.fin(rot);
    // ---- le rotor de queue ----
    var Q = new H.Tas(); Q.cyl('metal', .07, .07, .14, 0, 0, 0, ACIER, 0, 0, PI / 2, 12); for (i = 0; i < 4; i++) Q.dans(0, 0, 0, i / 4 * TAU, 0, 0, 0, function () { Q.plaque('mat', [[.08, -.05], [.08, .06], [.78, .085], [.78, -.07]], .022, .05, 0, 0, 0x26282c, 0, 0, 0); Q.plaque('mat', [[.68, -.071], [.68, .086], [.785, .088], [.785, -.071]], .026, .05, 0, 0, 0xc8302a); }); Q.fin(qu);
    // ---- le tourelleau du nez ----
    var G = new H.Tas(); G.tour('metal', [[.24, .16], [.24, .04], [.17, -.08], [0, -.12]], 18, 0, 0, 0, FONTE); G.box('metal', .16, .16, .42, 0, -.03, -.14, NOIR, 0, 0, 0, .03); for (i = 0; i < 3; i++) { a = i / 3 * TAU; G.tube('metal', [[cos(a) * .04, -.02 + sin(a) * .04, -.3], [cos(a) * .04, -.02 + sin(a) * .04, -1.08]], .02, ACIER, 6); } [-.55, -.8, -1.04].forEach(function (z) { G.tore('metal', .055, .016, 0, -.02, z, FONTE, 0, 0, 0, 12, 5); }); G.tube('mat', [[.12, .02, .02], [.2, .16, .16]], .035, 0x8a7a40, 6); G.fin(gun);
    // ---- les disques flous (visibles quand ça tourne vite) ----
    var flou = function (r0, r1, par) { var x = document.createElement('canvas'); x.width = x.height = 256; var c = x.getContext('2d'), g = c.createRadialGradient(128, 128, 0, 128, 128, 128); g.addColorStop(0, 'rgba(20,22,26,0)'); g.addColorStop(r0, 'rgba(20,22,26,.5)'); g.addColorStop(.92, 'rgba(24,26,30,.62)'); g.addColorStop(.925, 'rgba(232,194,58,.55)'); g.addColorStop(.985, 'rgba(232,194,58,.35)'); g.addColorStop(1, 'rgba(232,194,58,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.globalCompositeOperation = 'destination-out'; for (var i = 0; i < 4; i++) { c.save(); c.translate(128, 128); c.rotate(i * PI / 2); var h = c.createLinearGradient(0, 0, 90, 90); for (var q = 0; q < 1; q++) { h.addColorStop(0, 'rgba(0,0,0,.55)'); h.addColorStop(1, 'rgba(0,0,0,0)'); } c.fillStyle = h; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 128, .2, .95); c.fill(); c.restore(); }
      var t = new K.CanvasTex(x); t.colorSpace = 'srgb'; var o = new K.Mesh(new K.Plan(r1 * 2, r1 * 2), new K.Basic({ map: t, transparent: true, opacity: 0, depthWrite: false, side: 2 })); o.renderOrder = 5; o.visible = false; o.userData.mcReal = 1; par.add(o); return o; };
    var d1 = flou(.16, 3.85, rot), d2 = flou(.14, .82, qu); d1.rotation.x = -PI / 2; d1.position.y = -.02; d2.rotation.y = PI / 2; d2.position.x = .06;
    D.mcHeli = { d1: d1, d2: d2, pales: rot.children.filter(function (o) { return o !== d1 && o.userData.hd === 'mat'; }), t: 0 }; return m;
  }

  // =====================================================================================
  //  3. À CHAQUE IMAGE
  // =====================================================================================
  function maj(dt, O) {
    var Li = O.game.vehicles.list, c = O.game.camera.position, i, v, D, OC = window.MCOcean;
    for (i = 0; i < Li.length; i++) {
      v = Li[i]; D = v.model && v.model.userData; if (!D || !v.model.visible) continue;
      if (D.mcTrain && v.fs !== undefined) {
        var R = D.mcTrain, dy = v.yaw - (R.yaw == null ? v.yaw : R.yaw); R.yaw = v.yaw; if (abs(dy) > .5) dy = 0; if (abs(v.fs) < .02 && abs(dy) < 1e-4) continue; if (hyp(v.pos.x - c.x, v.pos.z - c.z) > 90) continue;
        // le patin posé au sol recule sous le tank : en pivot, un côté avance et l'autre recule
        R.s[0] += v.fs * dt - dy * 1.62; R.s[1] += v.fs * dt + dy * 1.62; poserTrain(R);
      } else if (D.mcHeli && v.rotor !== undefined) {
        var h = D.mcHeli, f = doux(.35, .95, v.rotor); h.d1.visible = h.d2.visible = f > .02; h.d1.material.opacity = .62 * f; h.d2.material.opacity = .8 * f;
        // au ras de la mer : des ronds et des embruns sous le rotor
        if (f > .5 && OC && v.pos.y < OC.MER + 9 && O.I.world === 'iles' && (h.t -= dt) < 0) {
          h.t = .22; if (!OC.eau(v.pos.x, OC.MER - .4, v.pos.z)) continue; var g = O.game.effects, an = Math.random() * TAU, r = 2.6 + Math.random() * 2.4, x = v.pos.x + cos(an) * r, z = v.pos.z + sin(an) * r;
          if (OC.rondDansLEau) OC.rondDansLEau(v.pos.x + cos(an) * 1.2, v.pos.z + sin(an) * 1.2, .5); if (g.puff) g.puff(new K.V3(x, OC.MER + .15, z), { n: 2, color: 0xf0fbff, size: .5, grow: 2.2, life: .9, rise: .5, spread: .6, alpha: .4, vel: new K.V3(cos(an) * 4, 0, sin(an) * 4) });
        }
      }
    }
  }
  var E = window.MCEngins = Object.assign({ actif: true }, window.MCEngins || {}); E.tank = tank; E.heli = heli; E.maj = maj;
  if (window.MCOcean && window.MCOcean.module) window.MCOcean.module({ id: 'engins', init: function () { }, update: maj });
})();
