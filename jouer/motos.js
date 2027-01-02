/* MEGA CHOOPS - LES MOTOS À DEUX PLACES (janvier 2027)
   Demande d'Edouard : « rajoutes des motos et on peut aller à 2 dessus ».
   Trois modèles à nous, sans marque : la Comète (routière), la Sauterelle (tout-terrain), l'Équipage (side-car : le pilote et deux passagers).
   - conduite : on se penche dans les virages, Espace = sauter, Maj = roue arrière au sol et salto en l'air, freiner en tournant = dérapage ;
   - à deux dans le jeu Duo : l'ami monte derrière avec E (v.passagers dit où sont les places, v.selle = 'moto' la façon de s'asseoir) ;
   - tout seul : un héros de la bande monte derrière (clic gauche ou bouton Copain pour le faire monter ou descendre) ;
   - dans l'eau profonde, la moto revient toute seule au dernier endroit sec.
   L'origine du modèle est au contact de la roue arrière : roue arrière et penchés tournent donc autour du bon point.
   Rien n'est enregistré en plus dans la partie. Branché dans jouer/index.html par outils/brancher-motos.py. MCMotos.actif = false = pas de motos. */
(function () {
  'use strict';
  var OC = window.MCOcean, H = window.MCModeles; if (!OC || !OC.module || !H || !H.Tas) return;
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, bas = Math.floor, alea = Math.random, sgn = Math.sign;
  var REG = { ROUTE: 1.15, GRAVITE: 23, EAU: .7, LOIN: 42, LOIN_TEL: 26, CACHE: 150, CACHE_TEL: 100 };
  // vitesse, accélération, virage, saut, penché maximum
  var SORTES = {
    'moto': { nom: 'la moto Comète', v: 31, a: 17, tour: 2.1, saut: 9.2, pen: .62, son: 1.35 },
    'moto-cross': { nom: 'la moto Sauterelle', v: 25, a: 19, tour: 2.5, saut: 11.5, pen: .55, son: 1.6 },
    'moto-side': { nom: 'le side-car Équipage', v: 25, a: 13, tour: 1.9, saut: 7, pen: 0, son: 1.05 }
  };
  var D = -.74, AV = -1.52, NOIR = 0x17181d, GOMME = 0x1c1d21, ACIER = 0x9aa3ae, FONTE = 0x3b3f47, CHROME = 0xe6ebf1, CUIR = 0x2b2422, RAKE = .519, PIV = [0, .92, -.46];
  // les mains sur le guidon, par rapport au siège du pilote : pareil sur les trois motos (la pose est dans heros-mouvements.js)
  var SIEGE = { x: 0, y: .88, z: .1 + D }, DERRIERE = [0, .74, .62 + D], PANIER = [1.0, .43, .27 + D, 'panier'];
  var MC = window.MCMotos = { actif: true, REG: REG, SORTES: SORTES, liste: [] }, O, K, I, game, tel = false, GEO = {}, tv1, tv2, tq;
  function mel(a, b, t) { return a + (b - a) * t; }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function angle(a) { return Math.atan2(sin(a), cos(a)); }
  // l'atelier de formes ; en mode « Blocs basiques » (vieux ordis) : moitié moins de facettes et une seule matière simple
  var BASIQUE = !!window.MCBasique;
  function atelier() {
    var b = new H.Tas(); if (!BASIQUE) return b; var n0 = b.nappe, b0 = b.boite, c0 = b.cyl, t0 = b.tube;
    b.nappe = function (cat, nu, nv, f, c, o) { return n0.call(this, cat, max(nu > 4 ? 4 : 1, Math.round(nu * .5)), max(nv > 4 ? 5 : 1, Math.round(nv * .5)), f, c, o); };
    b.boite = function (cat) { return b0.call(this, cat === 'lueur' || cat === 'verre' ? cat : 'mat'); };
    b.cyl = function (cat, r1, r2, h, x, y, z, c, rx, ry, rz, n) { return c0.call(this, cat, r1, r2, h, x, y, z, c, rx, ry, rz, max(5, Math.round((n || 12) * .5))); };
    b.tube = function (cat, pts, r, c, n) { return t0.call(this, cat, pts, r, c, 4); }; return b;
  }
  function partage(cle, f) { return GEO[cle] || (GEO[cle] = f()); }
  function fonce(c, k) { return new K.Couleur(c).multiplyScalar(k).getHex(); }

  // =====================================================================================
  //  1. LES MODÈLES (l'avant vers -z, roue arrière en z = .74, roue avant en z = -.78, sol en y = 0)
  // =====================================================================================
  // une vraie roue de moto : pneu rond, jante fine, rayons ou branches, disque de frein. L'axe est x.
  function roue(r, l, cj, crampons) {
    return partage(['roue', r, l, cj, crampons].join('/'), function () {
      var b = atelier(), i, j, n = 26; b.dans(0, 0, 0, 0, PI / 2, 0, 0, function () {
        b.nappe('mat', n, 9, function (u, v) { var a = u * TAU, e = v * TAU, k = r - l * .5; return [cos(a) * (k + cos(e) * l * .5), sin(a) * (k + cos(e) * l * .5), sin(e) * l * .5]; }, function (u, v) { return (v < .09 || v > .91) && bas(u * n) % 2 ? 0x0b0b0e : GOMME; }, { fermeV: true, fermeU: true, inv: true });
        if (crampons) for (i = 0; i < 22; i++) { var a = i / 22 * TAU; [-1, 0, 1].forEach(function (s) { b.box('mat', .05, .055, l * .26, cos(a + s * .07) * (r - abs(s) * .016), sin(a + s * .07) * (r - abs(s) * .016), s * l * .3, 0x26272c, 0, 0, a, 0); }); }
        b.tore('chrome', r - l * .98, .028, 0, 0, 0, cj, 0, 0, 0, n, 6);
        b.cyl('chrome', .055, .055, l * 1.3, 0, 0, 0, CHROME, PI / 2, 0, 0, 12);
        if (crampons) for (i = 0; i < 14; i++) { var e = i / 14 * TAU, q = i % 2 ? 1 : -1; b.tube('chrome', [[cos(e + .2) * .05, sin(e + .2) * .05, q * l * .4], [cos(e) * (r - l), sin(e) * (r - l), 0]], .007, CHROME, 4); }
        else for (i = 0; i < 5; i++) { var w = i / 5 * TAU; [-.13, .13].forEach(function (d) { b.tube('chrome', [[cos(w) * .05, sin(w) * .05, 0], [cos(w + d) * (r - l), sin(w + d) * (r - l), 0]], [.022, .013], cj, 5); }); }
        b.nappe('chrome', 18, 1, function (u, v) { var a = u * TAU, R = mel(.085, .15, v) + (v > .5 ? .006 * cos(a * 9) : 0); return [cos(a) * R, sin(a) * R, -l * .62]; }, 0xb9c0c8, {});
        for (j = 0; j < 9; j++) { var h = j / 9 * TAU; b.box('mat', .016, .016, .012, cos(h) * .12, sin(h) * .12, -l * .625, 0x33363d, 0, 0, 0, 0); }
      }); return b.geos();
    });
  }
  // un garde-boue : arc autour d'une roue
  function garde(b, y, z, r, l, c, a0, a1, ep) { b.nappe('laque', 16, 8, function (u, v) { var a = mel(a0, a1, u), s = v * 2 - 1, R = r + (ep || .05) * (1 - s * s) * 1.2; return [s * l / 2, y + sin(a) * R, z - cos(a) * R]; }, c, { auto: true }); }
  // un réservoir en goutte
  function reservoir(b, z0, z1, y, l, h, c, c2) {
    b.nappe('laque', 18, 18, function (u, v) { var a = v * TAU, k = Math.pow(sin(PI * mel(.1, .93, Math.pow(u, .8))), .62), C = cos(a), S = sin(a), z = mel(z0, z1, u); return [C * l * k * (1 - .25 * u) * (S > 0 ? 1 : 1.05), y + S * (S > 0 ? h : h * .55) * k - u * .055, z]; },
      function (u, v) { var e = abs(cos(v * TAU)); return c2 && e > .72 && e < .97 && u > .16 && u < .84 ? c2 : c; }, { auto: true, fermeV: true });
    b.cyl('chrome', .045, .05, .03, 0, y + h + .005, mel(z0, z1, .36), CHROME, 0, 0, 0, 14); b.cyl('mat', .02, .02, .034, 0, y + h + .006, mel(z0, z1, .36), NOIR, 0, 0, 0, 8);
  }
  // la selle deux places : creux du pilote, marche, place du passager
  function selle(b, c, c2, y, mince) {
    b.nappe('mat', 18, 12, function (u, v) { var a = v * TAU, z = mel(-.12, .86, u), P = z < .3 ? 0 : z < .42 ? (z - .3) / .12 : 1, h = y + .075 * P * P * (3 - 2 * P) + (u < .12 ? .03 * (1 - u / .12) : 0), q = Math.pow(sin(PI * mel(.06, .95, u)), .3), l = mel(.09, .155, min(1, u * 3)) * (mince || 1), C = cos(a), S = sin(a); return [sgn(C) * Math.pow(abs(C), .6) * l * q, h + sgn(S) * Math.pow(abs(S), .7) * .05 * q, z]; },
      function (u, v) { return v > .5 ? fonce(c, .7) : bas(u * 18) % 4 === 2 && u > .1 ? c2 : c; }, { auto: true, fermeV: true });
  }
  function moteur(b, z, y, c, n) {   // carter, couvercles ronds, cylindres à ailettes
    b.box('metal', .3, .22, .44, 0, y, z, 0x6d747e, 0, 0, 0, .06); b.miroir(function (s) { b.tour('chrome', [[.0, .04], [.085, .036], [.115, .015], [.12, 0]], 18, s * .15, y - .01, z + .08, ACIER, 0, 0, -s * PI / 2); b.tour('chrome', [[0, .03], [.055, .026], [.075, 0]], 14, s * .15, y + .02, z - .13, CHROME, 0, 0, -s * PI / 2); });
    (n > 1 ? [-.42, .36] : [-.16]).forEach(function (inc, k) { b.dans(0, y + .08, z + (n > 1 ? (k ? .05 : -.05) : -.04), inc, 0, 0, 0, function () { b.cyl('metal', .078, .084, .26, 0, .16, 0, 0x565c66, 0, 0, 0, 14); for (var i = 0; i < 6; i++) b.cyl('chrome', .115 - (i > 4 ? .012 : 0), .115, .014, 0, .07 + i * .034, 0, 0xaab2bc, 0, 0, 0, 16); b.box('laque', .2, .07, .19, 0, .3, 0, c, 0, 0, 0, .025); b.cyl('chrome', .018, .018, .04, .11, .3, 0, CHROME, 0, 0, PI / 2, 8); }); });
  }
  function silencieux(b, x, y, z, l, r, inc, c) { b.dans(x, y, z, PI / 2 + inc, 0, 0, 0, function () { b.tour('chrome', [[r * .55, -l / 2], [r, -l * .36], [r, l * .38], [r * .8, l / 2]], 16, 0, 0, 0, c || CHROME); b.cyl('mat', r * .6, r * .6, .02, 0, l / 2 + .002, 0, 0x08080a, 0, 0, 0, 12); }); }
  function cale(b, x, y, z, s) { b.tube('chrome', [[x * .55, y + .02, z], [x, y, z]], .016, CHROME, 6); b.cyl('mat', .024, .024, .12, x + s * .05, y, z, NOIR, 0, 0, PI / 2, 8); }

  // l'avant qui tourne : fourche, garde-boue, phare, guidon. Écrit dans le repère de la moto, puis ramené dans celui de la direction.
  function avant(g, cle, v, r, f) {
    var ext = new K.Group(), dir = new K.Group(), ro = new K.Group(); ext.position.set(PIV[0], PIV[1], PIV[2]); ext.rotation.x = RAKE;
    H.maille(dir, partage(cle, function () { var b = atelier(); b.dans(0, 0, 0, -RAKE, 0, 0, 0, function () { b.dans(-PIV[0], -PIV[1], -PIV[2], 0, 0, 0, 0, function () { f(b); }); }); return b.geos(); }));
    ro.position.set(0, -.645 + (r - .36) * .88, 0); H.maille(ro, v); dir.add(ro); ext.add(dir); g.add(ext); return { dir: dir, roue: ro };
  }
  function fourche(b, l, c, ch) {   // deux tubes, du té de fourche à l'axe
    b.miroir(function (s) { b.tube('chrome', [[s * l, .98, -.425], [s * l, .6, -.64]], .024, CHROME, 8); b.tube('laque', [[s * l, .68, -.597], [s * l, .35, -.785]], .034, c, 8); if (ch) for (var i = 0; i < 5; i++) b.cyl('mat', .036, .036, .018, s * l, .9 - i * .035, -.47 - i * .02, NOIR, RAKE, 0, 0, 8); });
    b.box('metal', l * 2 + .08, .035, .1, 0, .97, -.43, FONTE, RAKE, 0, 0, .012); b.box('metal', l * 2 + .08, .035, .09, 0, .82, -.515, FONTE, RAKE, 0, 0, .012); b.cyl('chrome', .016, .016, l * 2 + .08, 0, .36, -.78, CHROME, 0, 0, PI / 2, 8);
  }
  function guidon(b, barre, poignee) {   // poignées en (±.37, 1.13, -.38)
    b.miroir(function (s) {
      b.tube('chrome', [[0, 1.02, -.42], [s * .1, 1.02, -.42], [s * .2, 1.13, -.43], [s * .44, 1.13, -.36]], .016, barre, 7); b.dans(s * .375, 1.13, -.379, 0, s * .28, PI / 2, 0, function () { b.cyl('mat', .024, .024, .15, 0, 0, 0, poignee, 0, 0, 0, 10); b.cyl('mat', .034, .034, .012, 0, -s * -.07, 0, NOIR, 0, 0, 0, 10); });
      b.tube('chrome', [[s * .27, 1.12, -.43], [s * .31, 1.115, -.47], [s * .43, 1.115, -.44]], .009, CHROME, 5); b.box('mat', .05, .05, .05, s * .265, 1.13, -.41, NOIR, 0, 0, 0, .012);
      b.tube('mat', [[s * .26, 1.12, -.43], [s * .16, 1.0, -.56], [s * .07, .8, -.53]], .007, NOIR, 4);
    });
  }
  function retros(b) { b.miroir(function (s) { b.tube('chrome', [[s * .27, 1.14, -.41], [s * .33, 1.3, -.43]], .008, CHROME, 5); b.boule('laque', .07, .045, .022, s * .345, 1.33, -.43, NOIR, 10); b.boule('chrome', .058, .036, .012, s * .345, 1.33, -.416, CHROME, 10); }); }
  function phareRond(b, y, z, r, c) { b.dans(0, y, z, -PI / 2, 0, 0, 0, function () { b.tour('laque', [[0, -r * .95], [r * .6, -r * .8], [r * .95, -r * .2], [r, r * .3]], 18, 0, 0, 0, c); b.tore('chrome', r, r * .12, 0, r * .32, 0, CHROME, PI / 2, 0, 0, 20, 6); b.tour('lueur', [[r * .93, r * .3], [r * .6, r * .42], [0, r * .46]], 16, 0, 0, 0, 0xfff6d8); }); }
  function compteurs(b, y, z, n) { (n > 1 ? [-.075, .075] : [0]).forEach(function (x) { b.dans(x, y, z, .7, 0, 0, 0, function () { b.cyl('chrome', .052, .052, .05, 0, 0, 0, CHROME, 0, 0, 0, 14); b.cyl('mat', .044, .044, .053, 0, 0, 0, 0xf4f0e2, 0, 0, 0, 14); b.box('lueur', .006, .004, .034, 0, .029, -.01, 0xff3a2a, 0, .6, 0, 0); }); }); }
  function chaine(b, y0) { b.miroir(function (s) { if (s > 0) b.tube('metal', [[.1, y0 + .06, .08], [.1, .41, .74]], .01, FONTE, 4); else b.tube('metal', [[.1, y0 - .06, .08], [.1, .31, .74]], .01, FONTE, 4); }); b.cyl('metal', .085, .085, .018, .1, .36, .74, 0x7d8590, 0, 0, PI / 2, 14); b.box('laque', .03, .035, .5, .1, .47, .4, NOIR, -.1, 0, 0, .01); }

  function comete(c, c2) {
    var g = new K.Group(), in_ = new K.Group(); in_.position.z = D; g.add(in_);
    H.maille(in_, partage('comete/' + c + '/' + c2, function () {
      var b = atelier(), F = fonce(c, .55);
      b.miroir(function (s) {   // cadre en tubes, bras oscillant, amortisseurs
        b.tube('laque', [[0, .88, -.44], [s * .1, .44, -.34], [s * .13, .26, -.2], [s * .13, .26, .16], [s * .12, .5, .26], [s * .11, .78, .2]], .021, NOIR, 7); b.tube('laque', [[0, .9, -.42], [s * .09, .8, -.1], [s * .11, .78, .3], [s * .1, .84, .78]], .019, NOIR, 7);
        b.tube('chrome', [[s * .12, .4, .18], [s * .125, .36, .76]], [.03, .022], 0xb4bcc6, 7); b.tube('chrome', [[s * .15, .42, .66], [s * .14, .8, .46]], .016, CHROME, 7); for (var i = 0; i < 8; i++) b.tore('laque', .03, .008, s * mel(.15, .142, i / 7), mel(.5, .72, i / 7), mel(.618, .502, i / 7), c2, PI / 2 - .48, 0, 0, 12, 4);
        cale(b, s * .22, .36, .16, s); cale(b, s * .2, .42, .5, s);
        b.nappe('laque', 8, 6, function (u, v) { var z = mel(.04, .74, u), h = .15 * sin(PI * mel(.25, .8, u)); return [s * (.115 + .03 * sin(v * PI)), .74 + .02 * u - h * (1 - v), z]; }, c, { auto: true });
      });
      moteur(b, -.04, .4, F, 2); reservoir(b, -.46, .06, .88, .185, .15, c, c2); selle(b, CUIR, 0x3c3330, .84);
      b.tube('chrome', [[.07, .62, -.24], [.17, .5, -.36], [.19, .28, -.26], [.2, .24, .1], [.21, .28, .34]], .027, CHROME, 8); b.tube('chrome', [[-.07, .62, -.24], [-.15, .5, -.36], [-.14, .26, -.24], [.05, .2, .0], [.19, .235, .12]], .025, CHROME, 8); silencieux(b, .225, .33, .62, .6, .06, -.14); b.box('mat', .012, .05, .3, .286, .345, .56, NOIR, -.14, 0, 0, .004);
      garde(b, .36, .74, .4, .2, c, .5, 2.15); b.nappe('laque', 8, 8, function (u, v) { var a = v * PI, k = 1 - u * .5; return [cos(a) * .13 * k, .8 + sin(a) * .07 * k + u * .05, .74 + u * .26]; }, c, { auto: true }); b.boule('lueur', .06, .03, .02, 0, .86, .985, 0xff2a1f, 10); b.box('mat', .17, .11, .012, 0, .68, 1.03, 0xc8cac2, -.3, 0, 0, .004); b.miroir(function (s) { b.boule('lueur', .026, .022, .03, s * .15, .82, .93, 0xffa02a, 7); });
      b.tube('chrome', [[-.13, .88, .58], [-.15, .96, .86], [.15, .96, .86], [.13, .88, .58]], .012, CHROME, 6); chaine(b, .4); b.tube('metal', [[-.13, .27, .1], [-.2, .05, .24]], .014, FONTE, 5); b.box('chrome', .02, .1, .16, -.16, .6, .2, CHROME, 0, 0, 0, .008);
      return b.geos();
    }));
    var ro = roue(.36, .15, 0xd6dce4), a = avant(in_, 'comete-av/' + c, ro, .36, function (b) { fourche(b, .125, 0x2a2d34); guidon(b, CHROME, NOIR); retros(b); phareRond(b, .9, -.6, .115, c); compteurs(b, 1.03, -.5, 2); garde(b, .36, -.78, .385, .16, c, .6, 2.5); b.miroir(function (s) { b.boule('lueur', .026, .022, .03, s * .2, .9, -.55, 0xffa02a, 7); b.tube('chrome', [[s * .07, .52, -.8], [s * .11, .42, -.79]], .008, CHROME, 4); }); });
    return finir(g, in_, a, ro, .36, c, 0);
  }
  function sauterelle(c, c2) {
    var g = new K.Group(), in_ = new K.Group(); in_.position.z = D; g.add(in_);
    H.maille(in_, partage('sauterelle/' + c + '/' + c2, function () {
      var b = atelier();
      b.miroir(function (s) {
        b.tube('laque', [[0, .9, -.44], [s * .07, .5, -.34], [s * .12, .34, -.2], [s * .12, .34, .14], [s * .1, .62, .22], [s * .09, .84, .1]], .024, c2, 7); b.tube('laque', [[s * .1, .62, .22], [s * .08, .86, .74]], .016, c2, 6); b.tube('laque', [[s * .08, .8, -.05], [s * .08, .84, .3]], .018, c2, 6); b.tube('chrome', [[s * .11, .42, .16], [s * .125, .37, .76]], [.036, .024], 0xc4cad2, 7);
        cale(b, s * .21, .37, .12, s); cale(b, s * .19, .45, .46, s);
        b.nappe('laque', 9, 5, function (u, v) { var z = mel(-.5, .02, u); return [s * (.1 + .1 * sin(PI * mel(.2, .85, u)) * (1 - v * .25)), mel(.62 + .1 * u, .93 - .03 * u, v), z]; }, function (u, v) { return v > .5 && u > .25 ? c : v > .25 ? 0xcfd2cf : c2; }, { auto: true });
        b.nappe('laque', 7, 4, function (u, v) { var z = mel(.3, .82, u); return [s * mel(.115, .09, u), mel(.66 + .14 * u, .88 + .03 * u, v), z]; }, function (u, v) { return v > .5 ? c : 0xcfd2cf; }, { auto: true });
      });
      b.tube('chrome', [[0, .46, .2], [0, .78, .1]], .022, CHROME, 7); for (var i = 0; i < 8; i++) b.tore('laque', .045, .011, 0, .5 + i * .032, .19 - i * .0095, 0xffc21f, PI / 2 - .3, 0, 0, 12, 4);
      moteur(b, -.03, .44, 0xd8dde4, 1); reservoir(b, -.42, .04, .87, .135, .1, c, 0); selle(b, 0x20222a, c, .87, .82);
      b.tube('chrome', [[.05, .62, -.2], [.15, .56, -.3], [.17, .5, -.12], [.16, .6, .2], [.15, .68, .36]], .026, 0xc9a878, 8); silencieux(b, .16, .74, .62, .44, .055, .26, 0xc4cad2);
      b.nappe('laque', 12, 7, function (u, v) { var s = v * 2 - 1; return [s * mel(.1, .07, u), .86 + .1 * u + .03 * (1 - s * s), mel(.6, 1.18, u)]; }, c, { auto: true }); b.box('lueur', .1, .03, .02, 0, .91, 1.1, 0xff2a1f, 0, 0, 0, .006); b.box('mat', .13, .09, .01, 0, .78, 1.0, 0xc8cac2, -.5, 0, 0, .004);
      b.tube('chrome', [[-.1, .88, .56], [-.13, .98, .8], [.13, .98, .8], [.1, .88, .56]], .012, CHROME, 6); chaine(b, .44); b.tube('metal', [[-.12, .34, .1], [-.2, .05, .22]], .014, FONTE, 5);
      return b.geos();
    }));
    var ro = roue(.38, .16, 0xffc21f, 1), a = avant(in_, 'sauterelle-av/' + c, ro, .38, function (b) {
      fourche(b, .12, 0xcfd2cf, 1); guidon(b, 0xffc21f, c); b.box('mat', .17, .07, .07, 0, 1.08, -.42, c, 0, 0, 0, .025); b.nappe('laque', 12, 7, function (u, v) { var s = v * 2 - 1; return [s * mel(.085, .07, u) * (1 + .25 * sin(u * PI)), .84 + .07 * sin(u * 2.6) + .03 * (1 - s * s), mel(-.4, -1.18, u)]; }, c, { auto: true });
      b.nappe('laque', 6, 6, function (u, v) { var s = v * 2 - 1; return [s * mel(.13, .1, u), mel(1.12, .88, u), -.55 - .04 * (1 - s * s) - .04 * u]; }, 0xcfd2cf, { auto: true }); b.boule('lueur', .06, .045, .02, 0, .95, -.625, 0xfff6d8, 10); b.miroir(function (s) { b.box('laque', .05, .09, .14, s * .375, 1.14, -.45, c, 0, s * .28, 0, .02); b.box('laque', .05, .28, .05, s * .165, .5, -.72, c, RAKE, 0, 0, .015); });
    });
    return finir(g, in_, a, ro, .38, c, 0);
  }
  function equipage(c, c2) {
    var g = new K.Group(), in_ = new K.Group(); in_.position.z = D; g.add(in_);
    H.maille(in_, partage('equipage/' + c + '/' + c2, function () {
      var b = atelier(), F = fonce(c, .6);
      b.miroir(function (s) {
        b.tube('laque', [[0, .88, -.44], [s * .1, .44, -.34], [s * .13, .26, -.2], [s * .13, .26, .16], [s * .12, .5, .26], [s * .11, .78, .2]], .023, NOIR, 7); b.tube('laque', [[0, .9, -.42], [s * .11, .78, .3], [s * .1, .84, .78]], .019, NOIR, 7); b.tube('chrome', [[s * .12, .4, .18], [s * .125, .36, .76]], .026, 0xb4bcc6, 7); b.tube('chrome', [[s * .15, .42, .66], [s * .14, .8, .46]], .02, CHROME, 7);
        cale(b, s * .22, .34, .14, s); cale(b, s * .2, .4, .5, s); silencieux(b, s * .2, .3, .58, .66, .048, -.06); b.tube('chrome', [[s * .07, .6, -.26], [s * .17, .46, -.36], [s * .19, .26, -.2], [s * .2, .28, .3]], .025, CHROME, 8);
      });
      moteur(b, -.04, .4, F, 2); reservoir(b, -.46, .04, .88, .195, .15, c, c2); selle(b, 0x6b3a22, 0x85502f, .84); garde(b, .36, .74, .42, .24, c, -.05, 2.5, .07); b.boule('lueur', .05, .05, .03, 0, .72, 1.05, 0xff2a1f, 10); b.box('mat', .18, .12, .012, 0, .58, 1.13, 0xc8cac2, -.35, 0, 0, .004);
      // le side-car : nacelle en obus, pare-brise, siège, roue et garde-boue, attaches
      var X = 1.0; b.dans(X, 0, .02, 0, 0, 0, 0, function () {
        function coque(u, q) { var z = mel(-.98, .92, u), k = u < .55 ? Math.pow(sin(PI / 2 * min(1, u / .46 + .025)), .5) : mel(1, .72, Math.pow((u - .55) / .45, 2)), a = q * TAU, C = cos(a), S = sin(a), h = .3 * k; return [sgn(C) * Math.pow(abs(C), .75) * .36 * k, .56 + (S > 0 ? S * .26 * k : S * h) + (1 - k) * .02, z]; }
        b.nappe('laque', 30, 28, coque, function (u, q, p) { if (p[2] > -.3 && p[2] < .5 && p[1] > .69 && abs(p[0]) < .3) return null; return abs(p[1] - .55) < .035 ? c2 : c; }, { auto: true, fermeV: true });
        b.nappe('mat', 14, 14, function (u, q) { var p = coque(mel(.3, .8, u), q * .5 + .5); return [p[0] * .93, p[1] + .04, p[2]]; }, 0x5a3220, { auto: true });
        for (var j = 0; j < 28; j++) b.plat('laque', [[0, .56, .935], coque(1, j / 28), coque(1, (j + 1) / 28)], c);
        b.box('mat', .5, .1, .46, 0, .42, .2, 0x7a4529, 0, 0, 0, .045); b.box('mat', .5, .5, .11, 0, .68, .47, 0x7a4529, .14, 0, 0, .05); [-.14, 0, .14].forEach(function (x) { b.box('mat', .03, .42, .03, x, .69, .405, 0x94593a, .14, 0, 0, .01); });
        var R = []; for (var i = 0; i <= 28; i++) { var a = i / 28 * TAU; R.push([sgn(cos(a)) * Math.pow(abs(cos(a)), .7) * .3, .775 + .03 * (sin(a) > 0 ? 1 : 0), .1 + sin(a) * .42]); } b.tube('mat', R, .026, 0x6b3a22, 6);
        var vi = function (u, v) { var a = u * 2 - 1; return [a * .29 * (1 - v * .12), .8 + v * .27, -.31 + v * .09 + a * a * .12]; }, L = []; b.nappe('verre', 12, 3, vi, 0xbfe6f5); for (i = 0; i <= 12; i++) L.push(vi(i / 12, 1)); b.tube('chrome', [vi(0, 0)].concat(L, [vi(1, 0)]), .012, CHROME, 6);
        b.dans(0, .62, -.985, 0, 0, 0, 0, function () { phareRond(b, 0, 0, .08, c); }); b.box('lueur', .07, .05, .02, .2, .62, .93, 0xff2a1f, 0, 0, 0, .008);
        garde(b, .33, .24, .4, .22, c, .1, PI - .1, .06); b.boule('lueur', .03, .03, .03, .0, .78, .2, 0xffa02a, 7);
        b.cyl('mat', .2, .2, .12, 0, .58, .99, GOMME, PI / 2, 0, 0, 18); b.cyl('chrome', .1, .1, .13, 0, .58, .99, CHROME, PI / 2, 0, 0, 14);
      });
      // le garde-boue et la roue du side sont à droite de la nacelle
      [[-.3, .34, -.34], [.16, .3, .2], [.62, .42, .5]].forEach(function (q) { b.tube('laque', [[.12, q[1], q[0]], [.72, q[2] * .6 + .14, q[0]]], .022, NOIR, 7); }); b.tube('laque', [[.72, .3, -.5], [.72, .28, .7]], .024, NOIR, 7); b.tube('laque', [[1.3, .3, -.3], [1.3, .28, .6]], .02, NOIR, 7); b.tube('laque', [[.72, .28, .26], [1.5, .33, .26]], .024, NOIR, 7); chaine(b, .4);
      return b.geos();
    }));
    var ro = roue(.36, .16, 0xe8e2cf), a = avant(in_, 'equipage-av/' + c, ro, .36, function (b) { fourche(b, .13, c); guidon(b, CHROME, 0x6b3a22); retros(b); phareRond(b, .9, -.61, .135, c); compteurs(b, 1.03, -.5, 1); garde(b, .36, -.78, .4, .2, c, .1, 2.7, .06); });
    var t = new K.Group(); t.position.set(1.5, .33, .26); H.maille(t, roue(.33, .15, 0xe8e2cf)); in_.add(t);
    H.maille(in_, partage('equipage-aile/' + c, function () { var b = atelier(); b.dans(1.5, 0, .02, 0, 0, 0, 0, function () { garde(b, .33, .24, .385, .22, c, .1, PI - .1, .06); }); b.tube('chrome', [[1.34, .5, .26], [1.4, .7, .26]], .014, CHROME, 5); return b.geos(); }));
    var r = finir(g, in_, a, ro, .36, c, 1); r.userData.moto.side = t; return r;
  }
  // roue arrière, version légère pour le lointain
  function finir(g, in_, a, ro, r, c, side) {
    var ar = new K.Group(); ar.position.set(0, r, .74); H.maille(ar, ro); in_.add(ar);
    var loin = new K.Group(); loin.position.z = D; H.maille(loin, partage('loin/' + c + side, function () {
      var b = atelier(); [-.78, .74].forEach(function (z) { b.cyl('mat', .36, .36, .14, 0, .36, z, GOMME, 0, 0, PI / 2, 12); }); b.box('mat', .3, .3, .45, 0, .42, -.02, 0x6d747e); b.box('mat', .32, .24, .5, 0, .9, -.2, c); b.box('mat', .26, .12, .9, 0, .84, .4, CUIR); b.box('mat', .18, .12, .4, 0, .76, .8, c); b.box('mat', .1, .7, .08, 0, .66, -.62, ACIER, RAKE); b.box('mat', .8, .04, .05, 0, 1.13, -.4, ACIER); b.box('mat', .22, .22, .12, 0, .9, -.62, c);
      if (side) { b.box('mat', .7, .5, 1.7, 1, .56, 0, c, 0, 0, 0, .2); b.cyl('mat', .33, .33, .15, 1.5, .33, .26, GOMME, 0, 0, PI / 2, 12); b.box('mat', .5, .3, .1, 1, .86, .46, 0x7a4529); } return b.geos();
    })); loin.visible = false; g.add(loin);
    g.userData.moto = { in_: in_, loin: loin, dir: a.dir, av: a.roue, ar: ar, r: r }; return g;
  }
  MC.modeles = { comete: comete, sauterelle: sauterelle, equipage: equipage };

  // =====================================================================================
  //  2. LA CONDUITE. On part de la classe des voitures du jeu (caméra, sortie, collisions entre véhicules), avec nos propres mouvements.
  // =====================================================================================
  function creer(kind, modele, p) {
    var C0 = game.vehicles.cars[0], S = SORTES[kind], v = new C0.constructor(game, { x: p.x, y: p.y, z: p.z, yaw: p.yaw || 0 }, { kind: kind, name: S.nom, radius: kind === 'moto-side' ? 1.7 : 1.2, model: function () { return modele; } });
    v.seche = true; v.moto = S; v.selle = 'moto'; v.passagers = kind === 'moto-side' ? [PANIER, DERRIERE] : [DERRIERE]; v.d = { siege: SIEGE }; v.enterR = 3.4; v.exitOff = 1.7; v.v = 0; v.yawRate = 0; v.airT = 0; v.cab = 0; v.cabC = 0; v.roul = 0; v.ta = 0; v.salto = 0; v.br = 0; v.sol = true; v.sec = { x: p.x, y: p.y, z: p.z, yaw: p.yaw || 0 }; v.eauT = 0; v.long = 0;
    v.update = maj; v.reset = remettre; v.onExit = sortie; K.sieges[kind] = SIEGE; K.boutons[kind] = ['Copain', 'Sauter', 'Roue AR', null];
    v.model.position.copy(v.pos); v.model.rotation.set(0, v.yaw, 0, 'YXZ'); game.vehicles.list.push(v); MC.liste.push(v); return v;
  }
  function remettre() { var s = this.spawn; poser(this, s.x, s.y, s.z, s.yaw || 0); }
  function poser(b, x, y, z, yaw) { b.pos.set(x, y, z); b.vel.set(0, 0, 0); b.yaw = yaw; b.v = b.vy = b.yawRate = b.long = 0; b.visY = y; b.ta = b.cab = b.cabC = b.salto = b.roul = 0; b.sol = true; b.airT = b.eauT = 0; b._snap = true; }
  function sortie() { this.v *= .3; if (MC.copain && MC.copain.sur === this) renvoyer(true); }
  // y du sol sous un point (au plus un bloc et quart plus haut que la roue)
  function solSous(W, x, z, y) { var t = W.topAt(x, z, y + 1.45, y - 50) + 1; return t < -900 ? -999 : t; }
  function bloque(W, x, z, y) { var t = W.topAt(x, z, y + 1.45, y - 3) + 1; return W.solid(x, y + 1.55, z) || t - y > 1.25; }
  // combien de points de la moto touchent un mur (avant, milieu, arrière, roue du side-car)
  function chocs(b, W, x, z) { var fx = -sin(b.yaw), fz = -cos(b.yaw), y = b.pos.y; return (bloque(W, x + fx * 1.85, z + fz * 1.85, y) ? 1 : 0) + (bloque(W, x + fx * .8, z + fz * .8, y) ? 1 : 0) + (bloque(W, x - fx * .3, z - fz * .3, y) ? 1 : 0) + (b.kind === 'moto-side' && bloque(W, x - fz * 1.5 + fx * .7, z + fx * 1.5 + fz * .7, y) ? 1 : 0); }
  function libre(b, W, x, z) { var n = chocs(b, W, x, z); return !n || n < b.nc || n === b.nc && b.nc < 3 && b.v < 0; }   // déjà contre un mur : on peut toujours en sortir
  function surRoute(W, p) { var B = K.blocs, b = W.get(bas(p.x), bas(p.y - .5), bas(p.z)); return b === B.ROAD || b === B.LINE || b === B.LINEX || b === B.MARBLE || b === B.OBSIDIAN; }
  function commandes(inp) {
    var a = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') ? 1 : 0), t = (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0) - (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0);
    if (inp.stick && (inp.stick.x || inp.stick.y)) { a = abs(inp.stick.y) > .2 ? -inp.stick.y : 0; t = abs(inp.stick.x) > .12 ? -inp.stick.x : 0; }
    return { av: borne(a, -1, 1), tr: borne(t, -1, 1), saut: inp.down('Space'), cab: inp.down('ShiftLeft') || inp.down('ShiftRight') };
  }
  function amiConduit(b) { var a = game.duo && game.duo.ami; return !!(a && a.vehLocal === b); }
  function passagersVrais(b) { var a = game.duo && game.duo.ami; return !!(a && (a.bits & 16) && game.player.vehicle === b); }

  function maj(dt, inp, conduit) {
    var b = this, W = game.world, S = b.moto, p = b.pos, fx, fz;
    if (!conduit && amiConduit(b)) { b.v = 0; b.sec.x = p.x; b.sec.y = p.y; b.sec.z = p.z; b.visY = p.y; b.dedans = false; return; }   // c'est l'ami qui la conduit : duo.js place le modèle
    var joue = conduit && I.mode === 'playing', c = joue ? commandes(inp) : { av: 0, tr: 0, saut: false, cab: false };
    if (!conduit && abs(b.v) < .05 && b.sol && b.repos > 1) { if ((b.tic = (b.tic || 0) + 1) % 30) { b._p0 && !b._snap || fixer(b); return; } b.repos = .5; } b.repos = conduit ? 0 : (b.repos || 0) + dt;
    if (conduit && !b.dedans) { b.dedans = true; b.camD0 = null; monte(b); } else if (!conduit && b.dedans) b.dedans = false;
    // ---- le moteur ----
    var vm = S.v * (surRoute(W, p) ? REG.ROUTE : 1); b.vm = mel(b.vm || vm, vm, min(1, dt * 1.2)); if (b.eauT > 0) b.vm = min(b.vm, 7);
    var av0 = b.v, prise = b.sol ? 1 : .25; if (c.av > 0) b.v += (b.v < 0 ? 26 : S.a * (1 - .55 * b.v / b.vm)) * c.av * dt * prise; else if (c.av < 0) b.v += (b.v > .5 ? 30 : 9) * c.av * dt * prise; else b.v -= sgn(b.v) * min(abs(b.v), (conduit ? 4.5 : 12) * dt * prise);
    if (b.v > b.vm) b.v = max(b.vm, b.v - 14 * dt); b.v = max(b.v, -5);
    // ---- le guidon : vif à petite vitesse, large à grande vitesse ----
    var vif = min(1, abs(b.v) / 5) * (1 - .38 * min(1, abs(b.v) / S.v)), derape = conduit && b.sol && c.av < 0 && c.tr && b.v > 9; if (derape) vif *= 1.55; if (b.cab > .2 && b.sol) vif *= .6; if (b.mur > 0 && c.av) vif = max(vif, .5); if (!b.sol) vif *= .55;
    b.yawRate += (c.tr * S.tour * vif * (b.v < 0 ? -1 : 1) - b.yawRate) * min(1, dt * 7); if (abs(b.yawRate) < 1e-4) b.yawRate = 0; var yaw0 = b.yaw; b.nc = chocs(b, W, p.x, p.z); b.yaw += b.yawRate * dt;
    if (b.yawRate && chocs(b, W, p.x, p.z) > b.nc) {   // en tournant, l'avant toucherait un mur : la moto s'écarte un peu, sinon elle garde son cap
      var q = .1; fx = sin(b.yaw) * q; fz = cos(b.yaw) * q; if (chocs(b, W, p.x + fx, p.z + fz) <= b.nc) { p.x += fx; p.z += fz; } else if (chocs(b, W, p.x - fz, p.z + fx) <= b.nc) { p.x -= fz; p.z += fx; } else if (chocs(b, W, p.x + fz, p.z - fx) <= b.nc) { p.x += fz; p.z -= fx; } else { b.yaw = yaw0; b.yawRate = 0; } b.nc = chocs(b, W, p.x, p.z);
    }
    fx = -sin(b.yaw); fz = -cos(b.yaw); b.mur = max(0, (b.mur || 0) - dt);
    // la roue arrière glisse un peu : la vitesse rejoint le cap
    var acc = derape ? 2.2 : b.sol ? 11 : .6, tx = fx * b.v, tz = fz * b.v, k = 1 - Math.exp(-acc * dt); b.vel.x += (tx - b.vel.x) * k; b.vel.z += (tz - b.vel.z) * k;
    var dx = b.vel.x * dt, dz = b.vel.z * dt, d = hyp(dx, dz);
    if (d > 1e-5) {
      if (libre(b, W, p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; }
      else {
        var gx = abs(dx) > 1e-4 && libre(b, W, p.x + dx, p.z), gz = abs(dz) > 1e-4 && libre(b, W, p.x, p.z + dz); if (gx && gz) { if (abs(dx) > abs(dz)) gz = false; else gx = false; }
        if (gx || gz) { if (gx) { p.x += dx; b.vel.z = 0; } else { p.z += dz; b.vel.x = 0; } var reste = hyp(b.vel.x, b.vel.z); if (b.v > 0) { b.v = min(b.v, reste * .98 + .4); b.yaw += angle(Math.atan2(-b.vel.x, -b.vel.z) - b.yaw) * min(1, dt * 4) * (reste > 2 ? 1 : 0); } }
        else {
          if (!libre(b, W, p.x, p.z) && !b.coince) { b.coinceT = (b.coinceT || 0) + dt; if (b.coinceT > .8) { b.coinceT = 0; p.x = b.sec.x; p.y = b.sec.y; p.z = b.sec.z; b._snap = true; } } else b.coinceT = 0;
          b.mur = .5; if (abs(b.v) > 7 && conduit && I.time > (b.choc || 0)) { b.choc = I.time + .6; game.effects.addShake(.18); game.audio.play('hit'); } b.v *= -.12; b.vel.x *= -.12; b.vel.z *= -.12;
        }
      }
    }
    // ---- le sol sous chaque roue ----
    var hr = solSous(W, p.x, p.z, p.y), hf = solSous(W, p.x + fx * 1.5, p.z + fz * 1.5, p.y), etait = b.sol;
    if (b.sol && c.saut && !b.sautT) { b.vy = S.saut; b.sol = false; b.sautT = .3; game.audio.play('jump'); poussiere(b, 5); }
    b.sautT = max(0, (b.sautT || 0) - dt) || (c.saut ? .01 : 0);
    if (b.sol) { var chute = p.y - hr; if (chute > .05 && (chute > 1.3 || abs(b.v) > 15)) { b.sol = false; b.vy = min(4, max(0, b.ta) * abs(b.v) * .25); } else { p.y = hr; b.vy = 0; } }
    if (!b.sol) {
      b.vy -= REG.GRAVITE * dt; p.y += b.vy * dt; b.airT = (b.airT || 0) + dt;
      var sol = max(hr, hf - 1.1); if (p.y <= sol && b.vy <= 0) { p.y = max(hr, sol); if (b.vy < -11) { if (conduit) game.effects.addShake(.14); game.audio.play('land', { vol: .6 }); } poussiere(b, b.vy < -8 ? 6 : 2); b.ecr = min(.16, -b.vy * .012); b.vy = 0; b.sol = true; }
    }
    // ---- roue arrière au sol, salto en l'air ----
    if (b.sol) { if (!etait) { if (b.salto >= TAU * .8 && conduit) { O.toast('🏍️ SALTO !', '#ffd34d', true); O.son('coin'); } b.salto = 0; b.airT = 0; } b.cabC = c.cab && b.v > 4 && S.pen ? .62 + sin(I.time * 3) * .04 : borne((b.v - av0) / max(dt, .001) * .004, -.07, .09); if (c.cab && b.v > 4 && S.pen) { b.cabT = (b.cabT || 0) + dt; } else { if (b.cabT > 2.5 && conduit) O.toast('🏍️ Roue arrière : ' + b.cabT.toFixed(1).replace('.', ',') + ' secondes !', '#ffd34d'); b.cabT = 0; } }
    else { b.cabC = borne(b.vy * .03, -.22, .25); if (conduit && c.cab && !b.salto && b.airT > .06 && p.y - hr > .5 && S.pen) { b.salto = .001; b.vy = max(b.vy, 0) + 3.2; } }
    if (b.salto) { b.salto = min(TAU, b.salto + dt * 11); if (b.salto < TAU && b.sol) b.salto = 0; }
    b.cab += (b.cabC - b.cab) * min(1, dt * (b.cabC > b.cab ? 5 : 8));
    // ---- l'eau : on ne reste pas au fond ----
    var W0 = W.isWater(p.x, p.y + .9, p.z); if (W0) { b.eauT += dt; if (conduit && alea() < dt * 20) O.eclat(p.x, p.y + 1, p.z, [0xbfe6ff, 0xffffff], 2); if (b.eauT > REG.EAU) { poser(b, b.sec.x, b.sec.y, b.sec.z, b.sec.yaw); if (conduit) { O.toast('💦 Plouf ! Une moto ne nage pas : retour au sec', '#9fdcff'); O.son('splash'); } return fixer(b); } } else { b.eauT = 0; if (b.sol && abs(hf - hr) < .1 && !W.isWater(p.x, p.y + .3, p.z) && (b.secT = (b.secT || 0) - dt) < 0) { b.secT = .8; b.sec = { x: p.x, y: p.y, z: p.z, yaw: b.yaw }; } }
    if (p.y < -6 || b.airT > 4.5) { if (conduit) { game.vehicles.exit(true); game.player.respawn(b.name.charAt(0).toUpperCase() + b.name.slice(1) + ' est tombée ! Elle est revenue à sa place'); } b.reset(); return fixer(b); }
    if (abs(b.v) > 7) percuter(b);
    // ---- ce qu'on voit ----
    var dy = p.y - b.visY; b.visY = dy > 2 || dy < 0 && !b.sol || abs(dy) < .002 || dy < -1.6 ? p.y : b.visY + dy * min(1, dt * 13);
    var tp = b.sol && hr > -900 && hf > -900 ? borne(Math.atan2(hf - p.y, 1.5), -.6, .6) : 0; b.ta += (tp - b.ta) * min(1, dt * (b.sol ? 9 : 3)); b.ecr = max(0, (b.ecr || 0) - dt * .6);
    var ro = S.pen ? borne(b.yawRate * (.12 + abs(b.v) * .026), -S.pen, S.pen) : -b.yawRate * .035; if (!conduit && S.pen && abs(b.v) < 1) ro = .13; b.roul += (ro - b.roul) * min(1, dt * 7);
    b.model.position.set(p.x, b.visY - b.ecr * .3, p.z); b.model.rotation.set(b.ta + b.cab + salto(b), b.yaw, b.roul, 'YXZ'); if (b.salto) tourner(b); fixer(b);
    b.cg = c.tr; if (conduit) { bruit(b, c, dt); if (derape && d > .05) trace(b, dt); else if (b.sol && abs(b.v) > 9 && !surRoute(W, p) && alea() < dt * 9) poussiere(b, 1); if (joue && inp.mouse.left && !b.clic) basculer(b); b.clic = inp.mouse.left; }
  }
  function salto(b) { var t = b.salto / TAU; return b.salto ? TAU * t * t * (3 - 2 * t) : 0; }
  function tourner(b) { var a = salto(b), h = 1.05, z = D, y1 = h * cos(a) - z * sin(a), z1 = h * sin(a) + z * cos(a), dz = z - z1; b.model.position.x += sin(b.yaw) * dz; b.model.position.z += cos(b.yaw) * dz; b.model.position.y += h - y1 + sin(a / 2) * .55; }   // le salto tourne autour du milieu de la moto
  // le moteur du jeu lisse les mouvements entre deux calculs avec ces 4 valeurs
  function fixer(b) { var m = b.model; if (!b._p0) { b._p0 = m.position.clone(); b._p1 = m.position.clone(); b._q0 = m.quaternion.clone(); b._q1 = m.quaternion.clone(); } if (b._snap) { m.position.copy(b.pos); m.rotation.set(0, b.yaw, 0, 'YXZ'); } b._p0.copy(b._p1); b._q0.copy(b._q1); b._p1.copy(m.position); b._q1.copy(m.quaternion); if (b._snap || b._p0.distanceToSquared(b._p1) > 36) { b._p0.copy(b._p1); b._q0.copy(b._q1); b._snap = false; } }
  function poussiere(b, n) { var W = game.world, p = b.pos, r = surRoute(W, p); for (var i = 0; i < n; i++) game.effects.puff(tv1.set(p.x + (alea() - .5) * .4, p.y + .15, p.z + (alea() - .5) * .4), { n: 1, color: r ? 0xdfe3e8 : 0xc8b48a, size: .22, grow: .9, life: .5, rise: .5, spread: .4, alpha: .3 }); }
  function trace(b, dt) { var p = b.pos; if (game.effects.skid) game.effects.skid(tv1.set(p.x, bas(p.y - .5) + 1.02, p.z), b.yaw); if (alea() < .5) game.effects.puff(tv1.set(p.x, p.y + .15, p.z), { color: 0xe8e4da, size: .6, grow: 2.2, life: 1, rise: .6, spread: .5, alpha: .4 }); b.crisT = (b.crisT || 0) - dt; if (b.crisT <= 0) { b.crisT = .28; game.audio.play('drift', { amount: .5 }); } }
  function percuter(b) { var L = game.enemies.list, i, e; for (i = 0; i < L.length; i++) { e = L[i]; if (e.dead || e.isBoss || !e.model.visible || e.pos.distanceTo(b.pos) > 2 + e.def.w || I.time < (b.ramCd.get(e) || 0)) continue; e.damage(34 * abs(b.v) / b.moto.v, b.vel.clone().normalize(), { knock: 11 }); b.ramCd.set(e, I.time + .6); game.audio.play('hit'); game.effects.addShake(.12); } }
  // cinq vitesses : le moteur monte, passe le rapport, redescend
  function bruit(b, c, dt) {
    var q = abs(b.v) / b.moto.v, r = q * 5, n = min(4, bas(r)), reg = .12 + (r - n) * .5 + n * .075; if (!b.sol || b.cab > .3) reg += .2; if (c.av <= 0) reg *= .7; b.reg = mel(b.reg || .1, reg, min(1, dt * 9)); var a = game.audio; a.setEngine('car', b.reg);
    try { if (a.eng && a.ctx) a.eng.src.playbackRate.setTargetAtTime((.72 + b.reg * 1.85) * b.moto.son, a.ctx.currentTime, .05); } catch (e) { }
  }

  // =====================================================================================
  //  3. À DEUX MÊME TOUT SEUL : un héros de la bande monte derrière
  // =====================================================================================
  var NOMS = ['Léo', 'Maya', 'Nao', 'Zoé'], veutCopain = true;
  function qui() { var j = game.player.character || 0; return j === 1 ? 0 : 1; }
  function inviter(b) {
    var i = qui(), c = MC.copain; if (!c || c.i !== i) { if (c && c.m.parent) c.m.parent.remove(c.m); c = MC.copain = { i: i, m: K.hero(game.textures, i), sur: null }; c.m.userData.mcMonte = { selle: 'moto', v: null }; if (c.m.userData.hand) c.m.userData.hand.visible = false; }
    var s = b.passagers[0], m = c.m; c.sur = b; m.userData.mcMonte.v = b; m.userData.mcMonte.selle = s[3] || 'moto'; m.position.set(s[0], s[1] - .55, s[2]); m.rotation.set(0, 0, 0); b.model.add(m); m.visible = true; if (window.MCHeros && window.MCHeros.chercher) window.MCHeros.chercher(); return c;
  }
  function renvoyer(muet) { var c = MC.copain; if (!c || !c.sur) return; var p = c.sur.pos; c.sur.model.remove(c.m); c.sur = null; if (!muet) { O.eclat(p.x, p.y + 1.2, p.z, [0xffffff, 0xffd34d], 8); O.son('jump'); } }
  function basculer(b) { if (passagersVrais(b)) return; var c = MC.copain; if (c && c.sur === b) { veutCopain = false; renvoyer(); O.toast('👋 ' + NOMS[c.i] + ' descend', '#bfe6ff'); } else { veutCopain = true; c = inviter(b); O.son('enter'); O.toast('🏍️ ' + NOMS[c.i] + ' monte ' + (b.kind === 'moto-side' ? 'à côté' : 'derrière') + ' toi !', '#7fe6ff'); } }
  function monte(b) {
    b.clic = true; var duo = game.duo && game.duo.actif && game.duo.actif(); if (veutCopain && !duo && I.world === 'iles') inviter(b);
    if (!MC.dit) { MC.dit = 1; var t = tel ? 'Sauter, Roue AR (en l\'air : salto). Copain = monter à deux !' : 'Espace = sauter · Maj = roue arrière (en l\'air : SALTO) · clic gauche = copain'; O.toast('🏍️ ' + (duo ? 'Ton ami peut monter derrière toi avec E ! ' : '') + t, '#ffd34d', true); }
  }

  // le phare éclaire la route la nuit (une seule plaque de lumière, posée devant la moto conduite)
  var lueur = null;
  function phare() {
    var b = game.player.vehicle, n = b && b.moto && !BASIQUE && (game.night || 0) > .25 && I.world === 'iles'; if (!n) { if (lueur) lueur.visible = false; return; }
    if (!lueur) { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), q = x.createRadialGradient(32, 44, 2, 32, 34, 30); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.5, 'rgba(255,255,255,.38)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); var ge = new K.Plan(5, 9); ge.rotateX(-PI / 2); lueur = new K.Mesh(ge, new K.Basic({ color: 0xffeeb8, map: new K.CanvasTex(c), transparent: true, opacity: .38, blending: 2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); game.scene.add(lueur); }
    var m = b.model.position, a = b.yaw; lueur.visible = b.sol || b.airT < .25; lueur.position.set(m.x - sin(a) * 6.3, m.y + .05, m.z - cos(a) * 6.3); lueur.rotation.y = a;
  }

  // ce qui bouge à chaque image : roues, guidon, niveau de détail
  function animer(dt) {
    var L = MC.liste, c = game.camera.position, i;
    for (i = 0; i < L.length; i++) {
      var b = L[i], u = b.model.userData.moto, m = b.model.position, d = hyp(m.x - c.x, m.y - c.y, m.z - c.z), pres = d < (tel ? REG.LOIN_TEL : REG.LOIN) * (u.in_.visible ? 1.1 : 1), vu = d < (tel ? REG.CACHE_TEL : REG.CACHE) && I.world === 'iles';
      u.in_.visible = vu && pres; u.loin.visible = vu && !pres; if (!vu || !pres) { b.mx = null; continue; }
      if (b.mx == null) { b.mx = m.x; b.mz = m.z; b.my = b.yaw; }
      var s = (m.x - b.mx) * -sin(b.yaw) + (m.z - b.mz) * -cos(b.yaw), dy = angle(b.yaw - b.my); b.mx = m.x; b.mz = m.z; b.my = b.yaw; if (abs(s) > 4) s = 0;
      u.ar.rotation.x -= (b.cab > .3 && b.sol ? s * 1.1 : s) / u.r; u.av.rotation.x -= s / u.r; if (u.side) u.side.rotation.x -= s / .33;
      var v = abs(s) / max(dt, .001), cible = player(b) ? (b.cg || 0) * .55 / (1 + v * .16) : borne(dy / max(dt, .001) * .2, -.4, .4); if (!player(b) && v < .2) cible = .42; u.dir.rotation.y += (cible - u.dir.rotation.y) * min(1, dt * 9);
    }
    phare(); var co = MC.copain; if (co && co.sur && (game.player.vehicle !== co.sur || passagersVrais(co.sur))) renvoyer(true); 
  }
  function player(b) { return game.player.vehicle === b; }

  // =====================================================================================
  //  4. OÙ ELLES ATTENDENT : près des routes et des voitures, sur une place plate et libre
  // =====================================================================================
  function place(x, z, y0, yaw, large) {
    var W = game.world, r, a, i, L = game.vehicles.list; if (y0 == null) y0 = (W.topAt(x, z, 60, 0) + 1) || 23;
    for (r = 0; r < 16; r += 1) for (a = 0; a < (r ? 12 : 1); a++) {
      var X = bas(x + cos(a / 12 * TAU) * r) + .5, Z = bas(z + sin(a / 12 * TAU) * r) + .5, y = W.topAt(X, Z, y0 + 4, y0 - 5) + 1, ok = y > 0, px, pz; if (!ok) continue;
      for (px = -1; px <= (large ? 2 : 1) && ok; px++) for (pz = -2; pz <= 1 && ok; pz++) { var wx = X + cos(yaw) * px + sin(yaw) * pz, wz = Z - sin(yaw) * px + cos(yaw) * pz; if (W.topAt(wx, wz, y + 3, y - 2) + 1 !== y || W.solid(wx, y + .5, wz) || W.solid(wx, y + 1.5, wz) || W.isWater(wx, y + .2, wz) || W.isWater(wx, y - .5, wz)) ok = false; }
      for (i = 0; i < L.length && ok; i++) if (hyp(L[i].pos.x - X, L[i].pos.z - Z) < 3.4 && abs(L[i].pos.y - y) < 4) ok = false;
      if (ok) return { x: X, y: y, z: Z, yaw: yaw };
    } return null;
  }
  MC.place = place;
  function installer() {
    var C = game.meta.cars || [], po = (window.MCGrandMonde && window.MCGrandMonde.poi || {}).paddock, L = [
      ['moto', comete, 0xd3222f, 0xf7f3e8, C[0] && { x: C[0].x + 4, y: C[0].y, z: C[0].z + 3, yaw: C[0].yaw }],
      ['moto-cross', sauterelle, 0x37b34a, 0x23262e, C[0] && { x: C[0].x + 7, y: C[0].y, z: C[0].z + 4, yaw: C[0].yaw }],
      ['moto-side', equipage, 0x1f7f8c, 0xf3e6c4, { x: -40, z: 22.5, yaw: 0 }],
      ['moto', comete, 0x1f5fd0, 0xffffff, { x: 58.5, z: -45.5, yaw: PI }],
      ['moto-cross', sauterelle, 0xff7a1a, 0x22304e, { x: 62, z: -45.5, yaw: PI }],
      ['moto', comete, 0xf2b705, 0x1b1c20, po && { x: po.x, y: po.y, z: po.z, yaw: Math.atan2(-po.tx, -po.tz) }],
      ['moto-side', equipage, 0xb5322c, 0xf3e6c4, po && { x: po.x + 5, y: po.y, z: po.z + 2, yaw: Math.atan2(-po.tx, -po.tz) }]
    ].concat(MC.places || []);
    L.forEach(function (q) { if (!q[4]) return; var p = place(q[4].x, q[4].z, q[4].y, q[4].yaw || 0, q[0] === 'moto-side'); if (p) creer(q[0], q[1](q[2], q[3]), p); });
  }

  OC.module({
    id: 'motos',
    init: function (o) { O = o; K = o.K; I = o.I || K.I; game = o.game; if (BASIQUE) { REG.LOIN = 16; REG.CACHE = 70; } tel = !!(game.touch || document.documentElement.classList.contains('touch')); tv1 = new K.V3(); tv2 = new K.V3(); H.matieres(K); if (MC.actif) installer(); MC.creer = creer; },
    update: function (dt) { if (MC.liste.length) animer(dt); }
  });
})();

/* la grande carte (carte.js, s'il est là) : où sont garées les motos */
(window.MCCarteAjouts = window.MCCarteAjouts || []).push(function (C) {
  var sp = function (i) { var v = window.MCMotos && MCMotos.liste && MCMotos.liste[i]; return v && v.spawn; };
  [['motos-depart', 0, 'Les motos du départ', 'ciel'], ['side-car', 2, 'Le side-car', 'bas'], ['motos-route', 3, 'Les motos de la route', 'bas'], ['motos-circuit', 5, 'Les motos du circuit', 'bas']].forEach(function (q) {
    var s = sp(q[1]); if (s) C.lieu({ id: q[0], ico: '🏍️', nom: q[2], x: s.x, y: s.y, z: s.z, genre: 'service', etage: q[3], r: 12, si: function () { return true; } });
  });
});
