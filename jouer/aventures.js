/* MEGA CHOOPS - Les Aventures cachées (décembre 2026)
   La Porte aux 5 Serrures, 6 nouveaux personnages qui arrivent petit à petit, les pièces cachées,
   les coffres enterrés, les étoiles filantes et la Salle aux Mille Pièces.
   Branché dans jouer/index.html par outils/brancher-aventures.py (window.MCAventures est créé par le jeu).
   L'argent : window.MCArgent.gagner(n, raison) s'il existe (fichier boutique.js), sinon une bourse de secours ici. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot;

  // ---------- réglages ----------
  var VALEUR = { piece: 5, grosse: 20, sac: 25, coffre: 50, etoile: 15, tas: 30, petitCoffre: 75, grandCoffre: 500, cle: 60, cadeau: 25 };
  var BUT_TAUPE = 10, BUT_PIE = 4;          // pièces cachées à trouver pour la clé de Terre
  var SALLE = { x: 150, y: 228, z: -150, lx: 15, lz: 24, h: 13 }; // la Salle aux Mille Pièces : fermée, très haut dans le ciel (au-dessus du plafond des avions, et à moins de 290 du centre sinon le jeu repousse le joueur)
  var COMETE = [300, 480];     // une étoile filante toutes les 5 à 8 minutes
  var CLES = [
    { id: 'terre', nom: 'Clé de Terre', ico: '🟤', col: 0xb9853a, css: '#c98f45', qui: 'taupe' },
    { id: 'vent', nom: 'Clé du Vent', ico: '⚪', col: 0xdff3ff, css: '#9fd8ff', qui: 'pie' },
    { id: 'eau', nom: "Clé d'Eau", ico: '🔵', col: 0x3aa0ff, css: '#3aa0ff', qui: 'croa' },
    { id: 'feu', nom: 'Clé de Feu', ico: '🔴', col: 0xff5a36, css: '#ff6a4a', qui: 'chef' },
    { id: 'lune', nom: 'Clé de Lune', ico: '🟣', col: 0xb38cff, css: '#b38cff', qui: 'bouh' }
  ];

  // ---------- hasard toujours pareil (les pièces sont au même endroit à chaque partie) ----------
  function graine(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function code(s) { var h = 7; for (var i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return h; }

  // ---------- modèles (devant = -z) : [largeur, hauteur, profondeur, x, y, z, couleur, rotx, roty, rotz] ----------
  function yeux(x, y, z, s, iris) {
    var o = [];
    [-x, x].forEach(function (k) {
      o.push([.17 * s, .2 * s, .03, k, y, z, 0xffffff]);
      o.push([.12 * s, .15 * s, .03, k, y - .01 * s, z - .015, iris]);
      o.push([.07 * s, .1 * s, .03, k, y - .01 * s, z - .03, 0x14101c]);
      o.push([.035 * s, .035 * s, .02, k - .02 * s, y + .035 * s, z - .05, 0xffffff]);
    });
    return o;
  }
  function base(K, scale) { var g = new K.Group(), r = new K.Group(); r.scale.setScalar(scale || 1); g.add(r); return { g: g, r: r }; }

  function taupe(K) {
    var b = base(K, 1.15), L = K.Ln, c = 0x7a5540, d = 0x5c3f2e, v = 0xe9c9a4, rose = 0xff8fa3, j = 0xffc81e;
    var body = L(b.r, [[.66, .62, .56, 0, .4, 0, c], [.44, .44, .04, 0, .36, -.29, v], [.2, .12, .3, -.2, .06, -.06, d], [.2, .12, .3, .2, .06, -.06, d], [.14, .14, .14, 0, .2, .32, d]]);
    var head = L(b.r, [[.6, .5, .52, 0, .25, 0, c], [.3, .2, .22, 0, .14, -.32, v], [.14, .12, .1, 0, .2, -.46, rose], [.06, .1, .03, -.05, .03, -.42, 0xffffff], [.06, .1, .03, .05, .03, -.42, 0xffffff],
      [.14, .12, .06, -.28, .5, .05, d], [.14, .12, .06, .28, .5, .05, d],
      [.66, .16, .58, 0, .56, 0, j], [.5, .12, .46, 0, .68, 0, j], [.7, .05, .2, 0, .49, -.3, j], [.14, .14, .08, 0, .64, -.3, 0xfff6c0], [.08, .08, .04, 0, .64, -.35, 0xffffff],
      [.24, .22, .03, -.15, .32, -.275, 0x2a2238], [.24, .22, .03, .15, .32, -.275, 0x2a2238], [.1, .04, .03, 0, .34, -.275, 0x2a2238]].concat(yeux(.15, .32, -.29, .9, 0x6a4a2a)), 0, .7, -.02);
    var bras = function (x) { return L(b.r, [[.16, .3, .18, 0, -.12, 0, c], [.2, .1, .22, 0, -.3, -.02, rose], [.05, .08, .05, -.06, -.36, -.1, 0xffffff], [.05, .08, .05, .06, -.36, -.1, 0xffffff]], x, .62, -.06); };
    var aL = bras(-.4), aR = bras(.4);
    b.g.userData = { root: b.r, body: body, head: head, armL: aL, armR: aR, height: 1.7 };
    return b.g;
  }
  function trou(K) { var g = new K.Group(), p = []; for (var i = 0; i < 10; i++) { var a = i / 10 * TAU; p.push([.5, .22 + (i % 3) * .08, .4, cos(a) * .75, .08, sin(a) * .75, i % 2 ? 0x6b4a2f : 0x8a6240, 0, -a, .2]); } p.push([1.3, .04, 1.3, 0, .02, 0, 0x2a1c12]); K.Ln(g, p); return g; }

  function pie(K) {
    var b = base(K, 1.1), L = K.Ln, n = 0x1c1c2a, w = 0xf6f6fa, bl = 0x2a6fd0, o = 0xffa22e;
    var body = L(b.r, [[.42, .4, .56, 0, .42, 0, n], [.34, .3, .04, 0, .38, -.29, w], [.36, .24, .3, 0, .32, -.08, w], [.06, .2, .06, -.1, .1, 0, o], [.06, .2, .06, .1, .1, 0, o], [.14, .04, .18, -.1, .02, -.04, o], [.14, .04, .18, .1, .02, -.04, o]]);
    var tail = L(b.r, [[.16, .06, .5, 0, 0, .25, n], [.12, .05, .3, 0, .02, .55, bl]], 0, .48, .26);
    var head = L(b.r, [[.36, .34, .36, 0, .17, 0, n], [.12, .1, .26, 0, .12, -.3, o], [.1, .04, .2, 0, .07, -.28, 0xd9801a]].concat(yeux(.11, .22, -.185, .75, 0x7ad0ff)), 0, .62, -.16);
    var cle = L(head, [[.08, .08, .3, 0, 0, -.14, 0xffd34d], [.2, .2, .06, 0, 0, -.32, 0xffd34d], [.1, .1, .07, 0, 0, -.32, 0x1c1c2a], [.06, .12, .06, 0, -.08, -.06, 0xffd34d]], 0, .09, -.42);
    var wL = L(b.r, [[.08, .3, .46, -.04, -.12, 0, n], [.05, .16, .3, -.07, -.16, .06, bl], [.05, .1, .2, -.07, -.06, -.06, w]], -.22, .58, .02), wR = L(b.r, [[.08, .3, .46, .04, -.12, 0, n], [.05, .16, .3, .07, -.16, .06, bl], [.05, .1, .2, .07, -.06, -.06, w]], .22, .58, .02);
    b.g.userData = { root: b.r, body: body, head: head, wingL: wL, wingR: wR, tail: tail, cle: cle, height: 1.3, oiseau: true };
    return b.g;
  }
  function nid(K) { var g = new K.Group(), p = []; for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; p.push([.6, .18, .2, cos(a) * .7, .14 + (i % 2) * .1, sin(a) * .7, i % 2 ? 0xa67c45 : 0x7d5a30, 0, -a + 1.57, .15]); } p.push([1.2, .1, 1.2, 0, .05, 0, 0x8a6638], [.16, .16, .16, .2, .2, .1, 0xffd34d], [.12, .12, .12, -.25, .2, -.1, 0x9fe8ff], [.1, .1, .1, 0, .2, .3, 0xff8fb0]); K.Ln(g, p); return g; }

  function fantome(K) {
    var b = base(K, 1), L = K.Ln, w = 0xf4f6ff, o = 0xd6dcf5;
    var body = L(b.r, [[.5, .2, .5, 0, 1.24, 0, w], [.7, .3, .66, 0, 1.02, 0, w], [.8, .56, .72, 0, .6, 0, w], [.2, .24, .2, -.28, .22, -.22, w], [.2, .3, .2, 0, .2, -.24, w], [.2, .24, .2, .28, .22, -.22, w], [.2, .28, .2, -.28, .2, .2, o], [.2, .22, .2, 0, .22, .24, o], [.2, .28, .2, .28, .2, .2, o],
      [.12, .08, .03, -.26, .72, -.365, 0xffb3c6], [.12, .08, .03, .26, .72, -.365, 0xffb3c6], [.14, .1, .03, 0, .66, -.365, 0x3a2f55]].concat(yeux(.17, .9, -.335, 1.2, 0x6a5acd)));
    var aL = L(b.r, [[.16, .34, .18, 0, -.14, 0, w]], -.46, .86, -.06), aR = L(b.r, [[.16, .34, .18, 0, -.14, 0, w]], .46, .86, -.06);
    b.g.userData = { root: b.r, body: body, armL: aL, armR: aR, height: 1.7, flotte: true };
    return b.g;
  }

  function grenouille(K) {
    var b = base(K, 1.2), L = K.Ln, g = 0x4fc24a, d = 0x2f8f3a, v = 0xf2ffd6, or = 0xffcf3a, r = 0xd23b3b;
    var body = L(b.r, [[.8, .5, .66, 0, .32, 0, g], [.56, .36, .04, 0, .28, -.34, v], [.26, .16, .4, -.4, .1, .05, d], [.26, .16, .4, .4, .1, .05, d], [.24, .06, .3, -.42, .03, -.22, d], [.24, .06, .3, .42, .03, -.22, d], [.84, .44, .06, 0, .38, .36, r], [.9, .1, .1, 0, .58, .3, 0xffffff]]);
    var head = L(b.r, [[.84, .34, .62, 0, .14, 0, g], [.6, .05, .03, 0, .06, -.32, 0x1f5f28], [.1, .05, .03, -.32, .1, -.32, 0x1f5f28], [.1, .05, .03, .32, .1, -.32, 0x1f5f28],
      [.28, .26, .26, -.24, .4, -.08, g], [.28, .26, .26, .24, .4, -.08, g], [.1, .07, .03, -.36, .1, -.3, 0xff9fb0], [.1, .07, .03, .36, .1, -.3, 0xff9fb0],
      [.4, .12, .4, 0, .58, .1, or], [.1, .14, .1, -.15, .7, -.05, or], [.1, .18, .1, 0, .72, -.05, or], [.1, .14, .1, .15, .7, -.05, or], [.1, .14, .1, -.15, .7, .25, or], [.1, .14, .1, .15, .7, .25, or], [.08, .08, .04, 0, .58, -.11, r]].concat(yeux(.24, .42, -.215, 1.05, 0xffc81e)), 0, .56, -.02);
    var aL = L(b.r, [[.14, .3, .16, 0, -.12, 0, g], [.2, .06, .2, 0, -.28, -.04, d]], -.44, .44, -.2), aR = L(b.r, [[.14, .3, .16, 0, -.12, 0, g], [.2, .06, .2, 0, -.28, -.04, d]], .44, .44, -.2);
    b.g.userData = { root: b.r, body: body, head: head, armL: aL, armR: aR, height: 1.75 };
    return b.g;
  }
  function nenuphar(K) { var g = new K.Group(); K.Ln(g, [[1.8, .1, 1.8, 0, .05, 0, 0x3fa34a], [1.4, .12, 1.4, 0, .07, 0, 0x57c25a], [.3, .14, .3, .5, .16, .4, 0xff9fd0], [.16, .1, .16, .5, .26, .4, 0xfff0a8]]); return g; }

  function chef(K) {
    var b = base(K, 1.1), L = K.Ln, peau = 0xf6c9a0, w = 0xffffff, gris = 0xe6e6ee, n = 0x2a2238, r = 0xe0453a, br = 0x6a3d22;
    var jambe = function (x) { return L(b.r, [[.26, .4, .28, 0, -.2, 0, n], [.3, .14, .4, 0, -.46, -.05, br]], x, .55, 0); };
    var lL = jambe(-.2), lR = jambe(.2);
    var body = L(b.r, [[.9, .8, .62, 0, .95, 0, w], [.96, .5, .68, 0, .8, 0, w], [.6, .7, .04, 0, .82, -.36, gris], [.06, .06, .03, -.2, 1.2, -.33, n], [.06, .06, .03, -.2, 1, -.33, n], [.06, .06, .03, .2, 1.2, -.33, n], [.06, .06, .03, .2, 1, -.33, n], [.5, .14, .5, 0, 1.38, 0, r]]);
    var bras = function (x) { return L(b.r, [[.24, .5, .28, 0, -.22, 0, w], [.2, .18, .22, 0, -.54, 0, peau]], x, 1.26, 0); };
    var aL = bras(-.58), aR = bras(.58);
    L(aR, [[.07, .7, .07, 0, -.3, -.3, br, 1.2, 0, 0], [.22, .1, .22, 0, -.06, -.66, 0xb8b8c6]], 0, -.5, 0);
    var head = L(b.r, [[.62, .56, .56, 0, .28, 0, peau], [.18, .16, .14, 0, .22, -.33, 0xf0a078], [.12, .1, .03, -.24, .16, -.285, 0xff9fb0], [.12, .1, .03, .24, .16, -.285, 0xff9fb0], [.22, .06, .03, 0, .08, -.285, 0x8a3a2a],
      [.22, .05, .04, -.16, .5, -.29, br, 0, 0, .1], [.22, .05, .04, .16, .5, -.29, br, 0, 0, -.1],
      [.66, .16, .6, 0, .62, 0, w], [.5, .3, .46, 0, .84, 0, w], [.74, .3, .68, 0, 1.08, 0, w], [.6, .12, .54, 0, 1.26, 0, w]].concat(yeux(.15, .36, -.285, .9, 0x4a7a3a)), 0, 1.4, 0);
    b.g.userData = { root: b.r, body: body, head: head, armL: aL, armR: aR, legL: lL, legR: lR, height: 3.05 };
    return b.g;
  }
  function marmite(K) {
    var g = new K.Group(), n = 0x2f2f3a, s = 0x8fd06a;
    K.Ln(g, [[1.2, .7, 1.2, 0, .75, 0, n], [1.36, .12, 1.36, 0, 1.12, 0, 0x444452], [1, .06, 1, 0, 1.14, 0, s], [.14, .5, .14, -.5, .25, -.5, n], [.14, .5, .14, .5, .25, -.5, n], [.14, .5, .14, -.5, .25, .5, n], [.14, .5, .14, .5, .25, .5, n], [.2, .14, .2, .2, 1.2, .1, 0xff8a3a], [.16, .12, .16, -.25, 1.2, -.2, 0xffffff]]);
    var f = K.fire(); f.scale.setScalar(.7); f.position.y = .05; g.add(f); g.userData = { feu: f }; return g;
  }

  function porte(K) {
    var g = new K.Group(), L = K.Ln, p = 0x8f8a99, f = 0x6c6878, or = 0xe9b530, oc = 0xb98416, n = 0x241c2e;
    L(g, [[.9, 4.2, .9, -1.6, 2.1, 0, p], [.9, 4.2, .9, 1.6, 2.1, 0, p], [1.1, .3, 1.1, -1.6, .15, 0, f], [1.1, .3, 1.1, 1.6, .15, 0, f], [4.4, .8, 1, 0, 4.5, 0, p], [3.4, .5, 1, 0, 5.1, 0, f], [2, .4, .9, 0, 5.5, 0, p],
      [2.3, 3.9, .3, 0, 1.95, .1, or], [2.3, .12, .34, 0, .9, .1, oc], [2.3, .12, .34, 0, 3.3, .1, oc], [.12, 3.9, .34, -1.05, 1.95, .1, oc], [.12, 3.9, .34, 1.05, 1.95, .1, oc],
      [.34, .46, .1, 0, 1.75, -.1, n], [.2, .34, .1, 0, 1.42, -.1, n], [.5, .1, .1, 0, 2.02, -.1, oc]]);
    var ouverts = L(g, yeux(.5, 2.7, -.08, 2.2, 0x2f9aa2)), fermes = L(g, [[.4, .07, .06, -.5, 2.66, -.08, n], [.4, .07, .06, .5, 2.66, -.08, n]]);
    var sourcils = L(g, [[.5, .09, .06, -.5, 3.02, -.08, oc, 0, 0, .12], [.5, .09, .06, .5, 3.02, -.08, oc, 0, 0, -.12]]);
    var gemmes = CLES.map(function (c, i) {
      var x = (i - 2) * .78; L(g, [[.5, .5, .1, x, 4.5, -.5, n], [.36, .36, .1, x, 4.5, -.53, 0x4a4658]]);
      var on = L(g, [[.36, .36, .12, x, 4.5, -.55, c.col], [.16, .16, .14, x - .05, 4.55, -.56, 0xffffff]]); on.visible = false; return on;
    });
    var halo = K.beam(0xffe066, 9, 1.1); halo.position.set(0, 0, -.4); halo.visible = false; g.add(halo);
    g.userData = { ouverts: ouverts, fermes: fermes, sourcils: sourcils, gemmes: gemmes, halo: halo, height: 5.6 };
    return g;
  }

  function tourne(K, parts, beam, hb) { var g = new K.Group(), s = new K.Group(); g.add(s); K.Ln(s, parts); if (beam != null) g.add(K.beam(beam, hb || 7)); g.userData = { spin: s }; return g; }
  var OR = 0xffcf3a, ORC = 0xfff0a8, ORF = 0xd99a1e;
  function mPiece(K) { return tourne(K, [[.4, .24, .08, 0, 0, 0, OR], [.24, .4, .08, 0, 0, 0, OR], [.34, .34, .075, 0, 0, 0, OR], [.08, .22, .1, 0, 0, 0, ORC]]); }
  function mGrosse(K) { return tourne(K, [[.66, .4, .12, 0, 0, 0, OR], [.4, .66, .12, 0, 0, 0, OR], [.56, .56, .11, 0, 0, 0, OR], [.3, .3, .15, 0, 0, 0, ORC], [.16, .16, .17, 0, 0, 0, ORF]]); }
  function mSac(K) { return tourne(K, [[.6, .5, .5, 0, -.1, 0, 0xb9853a], [.5, .2, .42, 0, .22, 0, 0xa3722e], [.3, .12, .26, 0, .36, 0, 0x8a5c22], [.36, .06, .3, 0, .3, 0, 0xd23b3b], [.2, .2, .04, 0, -.08, -.27, OR], [.16, .1, .1, .1, .46, 0, OR], [.12, .1, .1, -.08, .44, .05, ORC]]); }
  function mEtoile(K) { return tourne(K, [[.5, .5, .14, 0, 0, 0, 0xfff2a0], [.5, .5, .14, 0, 0, 0, 0xffe066, 0, 0, .785], [.24, .24, .2, 0, 0, 0, 0xffffff]], 0xfff2a0, 26); }
  function mChampi(K) { return tourne(K, [[.16, .3, .16, 0, -.12, 0, 0xf4f0e0], [.5, .16, .5, 0, .1, 0, 0x3a8cff], [.36, .1, .36, 0, .22, 0, 0x3a8cff], [.1, .04, .1, .12, .28, .05, 0xffffff], [.1, .04, .1, -.1, .2, -.2, 0xffffff]], 0x3a8cff, 12); }
  function mGlacon(K) { return tourne(K, [[.44, .44, .44, 0, 0, 0, 0xbfe8ff], [.3, .3, .46, 0, 0, 0, 0xe8f8ff], [.12, .12, .5, .1, .1, 0, 0xffffff]], 0xbfe8ff, 12); }
  function mPiment(K) { return tourne(K, [[.2, .4, .2, 0, 0, 0, 0xff3a2a], [.16, .2, .16, .04, -.26, 0, 0xff5a36], [.1, .14, .1, .08, -.4, 0, 0xff7a3a], [.08, .16, .08, 0, .26, 0, 0x3fa34a]], 0xff5a36, 12); }
  function mMouche(K) { var g = new K.Group(), s = new K.Group(); g.add(s); K.Ln(s, [[.2, .2, .26, 0, 0, 0, 0xffd34d], [.14, .14, .1, 0, 0, -.18, 0xffe9a0]]); var a = K.Ln(s, [[.3, .03, .2, -.16, 0, 0, 0xffffff]], -.06, .1, 0), b = K.Ln(s, [[.3, .03, .2, .16, 0, 0, 0xffffff]], .06, .1, 0); g.userData = { spin: s, a: a, b: b }; return g; }
  function mCroix(K) { var g = new K.Group(); K.Ln(g, [[1.5, .06, .3, 0, .04, 0, 0xd23b3b, 0, .785, 0], [1.5, .06, .3, 0, .04, 0, 0xd23b3b, 0, -.785, 0]]); var b = K.beam(0xff5a4a, 9, .12); g.add(b); return g; }
  function mCoffre(K, grand) { var g = new K.Group(), s = grand ? 1.7 : 1, r = new K.Group(); r.scale.setScalar(s); g.add(r); K.Ln(r, [[1, .6, .7, 0, .3, 0, 0x8a5c32], [1.04, .12, .74, 0, .08, 0, 0x5c3c20], [.12, .6, .74, -.4, .3, 0, OR], [.12, .6, .74, .4, .3, 0, OR], [.2, .22, .06, 0, .5, -.36, OR]]); var c = K.Ln(r, [[1, .3, .7, 0, .15, -.35, 0x9a6a3a], [.12, .32, .74, -.4, .15, -.35, OR], [.12, .32, .74, .4, .15, -.35, OR]], 0, .6, .35); K.Ln(r, [[.8, .1, .5, 0, .6, 0, OR], [.2, .14, .2, .2, .66, .05, ORC], [.2, .14, .2, -.2, .66, -.05, ORC]]); g.userData = { lid: c }; return g; }
  function mTas(K, rnd) { var g = new K.Group(), p = [], n = 16; for (var i = 0; i < n; i++) { var a = rnd() * TAU, d = .2 + rnd() * .7, h = (1 - d / .95) * .9; p.push([.34, .08, .34, cos(a) * d, .05 + h, sin(a) * d, [OR, ORC, ORF][i % 3], (rnd() - .5) * .8, rnd() * 3, (rnd() - .5) * .8]); } p.push([1.4, .26, 1.4, 0, .13, 0, OR], [1.05, .26, 1.05, 0, .39, 0, ORF], [.7, .26, .7, 0, .65, 0, OR], [.36, .22, .36, 0, .88, 0, ORC]); var r = new K.Group(); r.scale.setScalar(1.35); g.add(r); K.Ln(r, p); return g; }
  function mPlume(K) { var g = new K.Group(); K.Ln(g, [[.06, .5, .02, 0, .25, 0, 0x1c1c2a, 0, 0, .4], [.14, .3, .02, .06, .34, 0, 0x2a6fd0, 0, 0, .4]]); return g; }

  // ---------- textes ----------
  var QUI = {
    porte: { nom: 'Dame Serrure', ico: '🚪', col: '#b98416', pitch: .55, ou: "sur l'Île de départ, à côté du Camp des Amis" },
    taupe: { nom: 'Taupinette', ico: '⛑️', col: '#8a5c32', pitch: 1.7, ou: "à côté de Dame Serrure, sur l'Île de départ" },
    pie: { nom: 'Chipeur la pie', ico: '🐦', col: '#2a6fd0', pitch: 2.1, ou: "sur l'Île de départ, il saute de perchoir en perchoir" },
    croa: { nom: 'Sa Majesté Croâ', ico: '🐸', col: '#2f8f3a', pitch: .8, ou: 'au bord du lac, en bas, près du Village du Lac' },
    chef: { nom: 'Chef Tambouille', ico: '👨‍🍳', col: '#e0453a', pitch: .9, ou: 'au Village des Prés, en bas' },
    bouh: { nom: 'Bouh le petit fantôme', ico: '👻', col: '#6a5acd', pitch: 2.4, ou: 'à Grand-Ville, en bas (il se réveille la nuit)' },
    barbe: { nom: "Barbe-d'Or", ico: '🏴‍☠️', col: '#d99a1e', pitch: .6, ou: 'dans la Salle aux Mille Pièces' }
  };
  var COUCOU = {
    porte: ['Psst ! Par ici !', 'Toc toc ?', 'Hmm hmm...'], taupe: ['Sniff sniff !', 'Ça sent la pièce !', 'Coucou !'], pie: ['Cui cui !', 'Ça brille !', 'Kra kra !'],
    croa: ['Croâ !', 'Mes hommages !', 'Coâ coâ !'], chef: ['Bon appétit !', 'Ça mijote !', 'Miam miam !'], bouh: ['Bouh !', 'Hi hi hi !', 'Tu me vois ?'], barbe: ['Ohé !', 'Mille pépites !', 'Ho ho ho !']
  };

  function Aventures(game, K) {
    this.game = game; this.K = K; this.t = 0; this.s = this.fresh();
    this.root = new K.Group(); game.scene.add(this.root);
    this.built = false; this.conv = null; this.npcs = []; this.by = {}; this.pieces = []; this.objets = {}; this.cometeT = COMETE[0]; this.comete = null;
    this.flairT = 0; this.bulles = {}; this.pluie = 0; this.sauveT = 0;
    this.salle(); this.dom();
    var self = this;
    if (typeof addEventListener !== 'undefined') addEventListener('keydown', function (e) { self.touche(e); }, true);
  }
  var P = Aventures.prototype;
  P.fresh = function () {
    return { v: 1, porte: 0, cles: [], vus: {}, pris: [], sacs: [], coffres: [], carte: 0, flair: 0, bourse: 0, etoiles: 0, tas: [], pc: [], grand: 0, cadeau: '', tresorVu: 0, bla: {},
      q: { taupe: { stage: 0 }, pie: { stage: 0, hop: 0 }, croa: { stage: 0, got: [] }, chef: { stage: 0, got: [] }, bouh: { stage: 0, n: 0 }, barbe: { stage: 0 } } };
  };
  P.serialize = function () { return JSON.parse(JSON.stringify(this.s)); };
  P.deserialize = function (d) {
    var f = this.fresh(); if (d && d.v === 1) { for (var k in f) if (d[k] != null) f[k] = JSON.parse(JSON.stringify(d[k])); var q = this.fresh().q; for (var n in q) { var o = f.q[n] && typeof f.q[n] === 'object' ? f.q[n] : {}; for (var c in q[n]) if (o[c] == null || (Array.isArray(q[n][c]) && !Array.isArray(o[c]))) o[c] = q[n][c]; f.q[n] = o; } }
    this.s = f; this.fin(); if (this.built) this.sync();
  };

  // ---------- outils ----------
  P.sol = function (x, z, haut, bas) { // premier vrai sol (ni feuilles ni tronc) avec 2 blocs d'air au-dessus
    var w = this.game.world, B = this.K.blocs, fx = Math.floor(x), fz = Math.floor(z);
    for (var y = Math.min(250, Math.floor(haut)); y >= Math.max(1, Math.floor(bas)); y--) {
      var b = w.get(fx, y, fz); if (!b || !w.solid(fx + .5, y + .5, fz + .5)) continue;
      if (b === B.LEAVES || b === B.WOOD || b === B.JLEAVES || b === B.JUNGLE_LEAVES) continue;
      if (w.solid(fx + .5, y + 1.5, fz + .5) || w.solid(fx + .5, y + 2.5, fz + .5)) continue;
      return y + 1;
    }
    return null;
  };
  P.herbe = function (x, z, haut, bas) { // un sol qui n'est pas une route (pour ne pas poser quelqu'un au milieu des voitures)
    var y = this.sol(x, z, haut, bas); if (y == null) return null; var B = this.K.blocs, b = this.game.world.get(Math.floor(x), y - 1, Math.floor(z));
    var W = this.game.world, fx = Math.floor(x), fz = Math.floor(z); if (b === B.ROOF || W.get(fx, y, fz) === B.WATER || W.get(fx, y + 1, fz) === B.WATER || W.get(fx, y - 1, fz) === B.WATER) return null;   // ni sur un toit, ni dans l'eau
    return b === B.ROAD || b === B.LINE || b === B.LINEX ? null : y;
  };
  P.tranquille = function (cx, cz, r0, r1, haut, bas, n0) { // un coin d'herbe loin des voitures garées
    var g = this.game, autos = ((g.vehicles && g.vehicles.list) || []).map(function (v) { return v.pos; }).concat(g.meta.cars || []), rnd = graine(n0 || 1);
    for (var k = 0; k < 60; k++) { var a = rnd() * TAU, d = r0 + (r1 - r0) * rnd(), x = Math.floor(cx + cos(a) * d) + .5, z = Math.floor(cz + sin(a) * d) + .5, y = this.herbe(x, z, haut, bas);
      if (y == null || this.herbe(x + 2, z, y + 1, y - 2) !== y || this.herbe(x - 2, z, y + 1, y - 2) !== y || this.herbe(x, z - 2, y + 1, y - 2) !== y) continue;
      if (autos.some(function (v) { return v && hyp(v.x - x, v.z - z) < 10; })) continue; return { x: x, y: y, z: z }; }
    return null;
  };
  P.haut = function (x, z, haut, bas) { var y = this.game.world.topAt(x, z, haut, bas); return y < 0 ? null : y + 1; };
  P.ile = function (id) { var l = this.game.meta.islands || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; };
  P.ville = function (id) { var l = this.game.meta.towns || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; };
  P.gagner = function (n, raison) {
    var A = typeof window !== 'undefined' && window.MCArgent;
    if (A && A.gagner) { try { A.gagner(n, raison || 'piece'); return; } catch (e) { } }
    this.s.bourse += n;
  };
  P.son = function (nom, pitch) { var a = this.game.audio; if (a) try { a.play(nom, pitch ? { pitch: pitch } : undefined); } catch (e) { } };
  P.eclat = function (x, y, z, cols, n, v) { var e = this.game.effects; if (e && e.burst) e.burst(new this.K.V3(x, y, z), cols || [OR, ORC, 0xffffff], n || 16, v || 4, .7, .14); };
  P.sauver = function () { var sv = this.game.saver; if (sv && sv.save) sv.save(); };
  P.medaille = function (id, title, icon, desc) { this.K.emit('medal', { id: id, title: title, icon: icon, desc: desc }); };
  P.dansSalle = function () { var p = this.game.player.pos, S = SALLE; return Math.abs(p.x - S.x) < S.lx + 3 && Math.abs(p.z - S.z) < S.lz + 3 && p.y > S.y - 3 && p.y < S.y + S.h + 3; };
  P.total = function () { return this.pieces.filter(function (c) { return c.sorte !== 'sac'; }).length; };
  P.trouvees = function () { return this.s.pris.length; };

  // ---------- la Salle aux Mille Pièces (construite en blocs incassables, très haut dans le ciel) ----------
  P.salle = function () {
    var w = this.game.world, B = this.K.blocs, S = SALLE, tr = w.track; w.track = false;
    var or = B.GOLD, bri = B.GOLDBRICK || B.GOLD, lampe = B.LAMP || B.GOLD, x, y, z;
    for (x = -S.lx - 1; x <= S.lx + 1; x++) for (z = -S.lz - 1; z <= S.lz + 1; z++) for (y = -1; y <= S.h; y++) {
      var bord = Math.abs(x) > S.lx || Math.abs(z) > S.lz || y < 0 || y === S.h, t = 0;
      if (bord) t = or;
      else if ((Math.abs(x) === S.lx - 4 || Math.abs(x) === S.lx - 5) && (Math.abs(z) % 10 === 4 || Math.abs(z) % 10 === 5)) t = y === 5 ? lampe : bri; // piliers
      w.set(S.x + x, S.y + y, S.z + z, t);
    }
    for (var k = 0; k < 4; k++) { var r = 5 - k; for (x = -r; x <= r; x++) for (z = -r; z <= r; z++) w.set(S.x + x, S.y + k, S.z - 12 + z, k === 3 ? lampe : bri); } // la montagne d'or
    for (x = -2; x <= 2; x++) for (y = 0; y <= 4; y++) w.set(S.x + x, S.y + y, S.z + S.lz, Math.abs(x) === 2 || y === 4 ? bri : lampe); // l'arche de sortie
    w.track = tr;
    this.entree = { x: S.x + .5, y: S.y + .05, z: S.z + S.lz - 4.5 };
  };

  // ---------- écran : bulle de dialogue, pastille, carnet ----------
  P.dom = function () {
    if (typeof document === 'undefined') return;
    var st = document.createElement('style'), self = this;
    st.textContent = '#av-dialog{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);width:min(600px,calc(100vw - 32px));background:rgba(255,250,240,.97);color:#2a2238;border:4px solid #2a2238;border-radius:20px;padding:12px 18px 12px 92px;font-family:var(--text,sans-serif);font-weight:800;font-size:19px;line-height:1.35;box-shadow:0 6px 0 rgba(0,0,0,.3);z-index:12;min-height:74px;animation:avpop .22s ease}' +
      '#av-dialog.cache,#av-chip.cache,#av-carnet.cache{display:none}@keyframes avpop{0%{transform:translateX(-50%) scale(.86)}100%{transform:translateX(-50%) scale(1)}}' +
      '#av-dialog .av-tete{position:absolute;left:14px;top:12px;width:62px;height:62px;border-radius:50%;border:4px solid #2a2238;background:#fff;display:flex;align-items:center;justify-content:center;font-size:34px;animation:avbob 1.2s ease-in-out infinite}@keyframes avbob{50%{transform:translateY(-3px) rotate(-4deg)}}' +
      '#av-dialog b{display:block;font-family:var(--title,sans-serif);font-weight:400;font-size:21px;margin-bottom:3px;letter-spacing:.5px}#av-dialog .av-suite{display:block;margin-top:6px;font-size:13px;color:#8a7f99;text-align:right}' +
      '#av-dialog .av-choix{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}#av-dialog .av-choix button{font:inherit;font-size:17px;background:#ffe066;color:#2a2238;border:3px solid #2a2238;border-radius:12px;padding:6px 12px;cursor:pointer;box-shadow:0 3px 0 rgba(0,0,0,.25)}#av-dialog .av-choix button kbd{background:#2a2238;color:#fff;border-radius:6px;padding:0 6px;margin-right:6px;font:inherit;font-size:14px}' +
      '#av-chip{position:fixed;left:14px;top:50%;transform:translateY(-50%);z-index:6;background:rgba(27,20,56,.86);border:3px solid #ffc93a;border-radius:14px;color:#fff;font-family:var(--text,sans-serif);font-weight:800;font-size:15px;line-height:1.5;padding:6px 10px;box-shadow:0 4px 0 rgba(0,0,0,.5);cursor:pointer;user-select:none;-webkit-user-select:none;text-align:left}#av-chip i{font-style:normal;display:block}#av-chip .av-flair{color:#ffe066}#av-chip.neuf{animation:avneuf .5s ease 4}@keyframes avneuf{50%{transform:translateY(-50%) scale(1.15)}}' +
      '#av-carnet{position:fixed;inset:0;z-index:30;background:rgba(10,8,24,.72);display:flex;align-items:center;justify-content:center}#av-carnet .av-page{width:min(760px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:#fff7e4;color:#2a2238;border:5px solid #2a2238;border-radius:22px;padding:16px 20px;font-family:var(--text,sans-serif);font-weight:700;font-size:16px;line-height:1.4;box-shadow:0 8px 0 rgba(0,0,0,.4)}' +
      '#av-carnet h2{font-family:var(--title,sans-serif);font-weight:400;font-size:28px;margin:0 0 6px}#av-carnet h3{font-family:var(--title,sans-serif);font-weight:400;font-size:20px;margin:8px 0 4px;color:#b06a00}#av-carnet .av-g{display:grid;grid-template-columns:1fr 1fr;gap:4px 8px}@media(max-width:620px){#av-carnet .av-g{grid-template-columns:1fr}}#av-carnet .av-l{display:flex;font-size:14.5px;line-height:1.3;gap:10px;align-items:flex-start;padding:5px 8px;border-radius:12px;background:#fff}#av-carnet .av-l.fait{background:#e2f6d8}#av-carnet .av-l.mystere{background:#ece6f5;color:#7c7391}#av-carnet .av-l span{font-size:26px;line-height:1.1}#av-carnet .av-cles{font-size:30px;letter-spacing:6px}#av-carnet button{font:inherit;font-size:18px;background:#ffe066;border:3px solid #2a2238;border-radius:12px;padding:6px 16px;margin-top:10px;cursor:pointer}' +
      '@media(max-height:480px){#av-dialog{left:45%;bottom:84px;width:min(420px,calc(100vw - 420px));min-width:270px;font-size:14px;line-height:1.25;padding:7px 10px 8px 62px;border-width:3px;min-height:48px}#av-dialog b{font-size:16px}#av-dialog .av-tete{width:40px;height:40px;font-size:22px;left:9px;top:8px;border-width:3px}#av-dialog .av-choix button{font-size:14px;padding:5px 9px}#av-chip{font-size:12px;padding:3px 8px;top:166px;left:136px;transform:none;display:flex;gap:10px;white-space:nowrap}#av-chip.neuf{animation:none}#av-carnet .av-page{font-size:14px;padding:10px 14px}}';
    document.head.appendChild(st);
    setInterval(function () { var I = self.K.I; if (I.mode !== 'playing') { if (self.conv) self.fin(); if (self.cntOuvert) self.carnet(false); if (self.chip) self.chip.classList.add('cache'); } }, 250);
    var d = this.dlg = document.createElement('div'); d.id = 'av-dialog'; d.className = 'cache'; document.body.appendChild(d);
    d.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button'); if (b && b.dataset.i != null) self.choisir(+b.dataset.i); else self.suite(); });
    var c = this.chip = document.createElement('div'); c.id = 'av-chip'; c.className = 'cache'; document.body.appendChild(c);
    c.addEventListener('click', function () { self.carnet(true); });
    var k = this.cnt = document.createElement('div'); k.id = 'av-carnet'; k.className = 'cache'; document.body.appendChild(k);
    k.addEventListener('click', function (e) { if (e.target === k || (e.target.tagName === 'BUTTON')) self.carnet(false); });
    addEventListener('wheel', function (e) { if (self.cntOuvert && k.firstChild) k.firstChild.scrollTop += e.deltaY; }, { passive: true });
  };
  P.touche = function (e) {
    if (e.repeat) return;
    if (this.cntOuvert && (e.code === 'KeyJ' || e.code === 'Escape')) { this.carnet(false); e.stopImmediatePropagation(); e.preventDefault(); return; }
    var I = this.K.I; if (I.mode !== 'playing') return;
    if (e.code === 'KeyJ') { this.carnet(true); return; }
    var c = this.conv; if (c && c.choix && !c.frappe) { var m = /^(?:Digit|Numpad)([1-3])$/.exec(e.code); if (m && +m[1] <= c.choix.length) { e.stopImmediatePropagation(); e.preventDefault(); this.choisir(+m[1] - 1); } }
  };

  // ---------- conversations (texte qui s'écrit, réponses au choix) ----------
  // lignes : 'texte' ou { q: 'question', r: [['réponse', 'réplique'], ...] } ; who peut changer avec { de: npc, t: 'texte' }
  P.dire = function (who, lignes, fin) {
    if (typeof lignes === 'string') lignes = [lignes];
    this.conv = { who: who, lignes: lignes.slice(), i: -1, fin: fin || null, txt: '', n: 0, frappe: false, choix: null, age: 0 };
    this.suivante();
  };
  P.suivante = function () {
    var c = this.conv; if (!c) return; c.i++;
    if (c.i >= c.lignes.length) { var f = c.fin; this.fin(); if (f) f.call(this); return; }
    var l = c.lignes[c.i], who = c.who; c.choix = null;
    if (typeof l === 'object' && l.de) { who = l.de; l = l.t; }
    if (typeof l === 'object') { c.choix = l.r; l = l.q; }
    c.parle = who; c.txt = this.K.tx(l); c.n = 0; c.frappe = true; c.age = 0; who.talkT = 2.5; this.son('villager', who.pitch); this.peindre(true);
  };
  P.peindre = function (neuf) {
    var c = this.conv, d = this.dlg; if (!d) return; if (!c) { d.classList.add('cache'); return; }
    if (neuf) {
      d.innerHTML = ''; var t = document.createElement('div'); t.className = 'av-tete'; t.textContent = c.parle.ico; t.style.borderColor = c.parle.col;
      var b = document.createElement('b'); b.textContent = c.parle.nom; b.style.color = c.parle.col; var x = document.createElement('div'); x.className = 'av-txt'; var p = document.createElement('div'); p.className = 'av-pied';
      d.append(t, b, x, p); d.classList.remove('cache'); d.style.animation = 'none'; void d.offsetWidth; d.style.animation = '';
    }
    var tx = d.querySelector('.av-txt'), pied = d.querySelector('.av-pied'); if (!tx) return;
    tx.textContent = c.txt.slice(0, Math.floor(c.n));
    if (!c.frappe && !pied.firstChild) {
      if (c.choix) { var z = document.createElement('div'); z.className = 'av-choix'; c.choix.forEach(function (r, i) { var bt = document.createElement('button'); bt.dataset.i = i; var kb = document.createElement('kbd'); kb.textContent = i + 1; bt.append(kb, document.createTextNode(r[0])); z.appendChild(bt); }); pied.appendChild(z); }
      else { var s = document.createElement('span'); s.className = 'av-suite'; s.textContent = this.K.tx(c.i < c.lignes.length - 1 ? 'E : la suite ▶' : 'E : fermer ✖'); pied.appendChild(s); }
    }
  };
  P.suite = function () { var c = this.conv; if (!c) return; if (c.frappe) { c.n = c.txt.length; c.frappe = false; this.peindre(); } else if (!c.choix) this.suivante(); };
  P.choisir = function (i) {
    var c = this.conv; if (!c || !c.choix || c.frappe || !c.choix[i]) return; var r = c.choix[i]; this.son('click');
    if (typeof r[1] === 'function') { var f = r[1]; this.fin(); f.call(this); return; }
    if (r[1]) c.lignes.splice(c.i + 1, 0, r[1]);
    this.suivante();
  };
  P.fin = function () { this.conv = null; if (this.dlg) this.dlg.classList.add('cache'); };
  P.demander = function (o) { this.fin(); this.game.riddles.ask(o); };
  P.bulle = function (n, txt, dur) { // petite bulle au-dessus de la tête
    var K = this.K, cle = n.id + '|' + txt, sp = this.bulles[cle];
    if (!sp) { sp = this.bulles[cle] = K.label(txt, '#2a2238', .8, 'rgba(255,250,240,0.95)'); this.root.add(sp); }
    if (n.bulle && n.bulle !== sp) n.bulle.visible = false;
    n.bulle = sp; n.bulleT = dur || 2.6; sp.visible = true;
  };

  // ---------- construction du décor et des personnages ----------
  P.build = function () {
    var self = this, K = this.K, g = this.game, dep = this.ile('depart') || { x: 0, y: 75, z: 0, r: 36 };
    this.built = true;
    function npc(id, m, x, y, z, yaw, h) {
      var q = QUI[id], o = { id: id, nom: q.nom, ico: q.ico, col: q.col, pitch: q.pitch, m: m, h: h || (m.userData.height || 2), x: x, y: y, z: z, yaw0: yaw || 0, talkT: 0, coucouT: 0, ech: 0, saut: 0, bulleT: 0 };
      m.position.set(x, y, z); m.rotation.y = yaw || 0; self.root.add(m);
      o.mark = K.marker(); self.root.add(o.mark); o.phare = K.beam(0xffe066, 38, .35); o.phare.visible = false; self.root.add(o.phare);
      self.npcs.push(o); self.by[id] = o; return o;
    }
    // Dame Serrure et Taupinette, près du Camp des Amis
    var camp = { x: dep.x - 12, z: dep.z + 16 }, px = dep.x - 6, pz = dep.z + 14, py = null, bestD = 1e9;
    [.78, .68, .58].forEach(function (f) { for (var an = 0; an < 360; an += 12) { var qx = Math.round(dep.x + cos(an / 360 * TAU) * dep.r * f), qz = Math.round(dep.z + sin(an / 360 * TAU) * dep.r * f), dc = hyp(qx - camp.x, qz - camp.z); if (dc < 14 || dc >= bestD) continue;
      var qy = self.herbe(qx, qz, dep.y + 12, dep.y - 8), ok = qy != null; for (var ax = -4; ax <= 4 && ok; ax += 2) for (var az = -4; az <= 4 && ok; az += 2) { var yy = self.herbe(qx + ax, qz + az, qy + 2, qy - 2); if (yy == null || Math.abs(yy - qy) > 1) ok = false; }
      if (ok) { bestD = dc; px = qx; pz = qz; py = qy; } } });
    if (py == null) py = this.sol(px, pz, dep.y + 12, dep.y - 8) || dep.y + 1;
    var vx = dep.x - px, vz = dep.z - pz, vl = hyp(vx, vz) || 1; vx /= vl; vz /= vl; this.devant = { x: vx, z: vz };
    this.degager(px, py, pz, 3, 7);
    npc('porte', porte(K), px + .5, py, pz + .5, Math.atan2(-vx, -vz), 5.2);
    var tx = px + .5 + vx * 3 - vz * 4, tz = pz + .5 + vz * 3 + vx * 4, ty = this.sol(tx, tz, py + 4, py - 5); if (ty == null) { tx = px + .5 + vx * 3 + vz * 4; tz = pz + .5 + vz * 3 - vx * 4; ty = this.sol(tx, tz, py + 4, py - 5) || py; }
    this.trou = trou(K); this.trou.position.set(tx, ty, tz); this.root.add(this.trou);
    npc('taupe', taupe(K), tx, ty, tz, Math.atan2(-vx, -vz));
    // Chipeur : 5 perchoirs puis son nid
    this.perchoirs = [[0, 0], [205, .55], [330, .6], [60, .5], [150, .35], [265, .3]].map(function (a, i) {
      if (i === 0) return { x: px + .5, y: py + 5.75, z: pz + .5 };
      var an = a[0] / 360 * TAU, x = dep.x + cos(an) * dep.r * a[1], z = dep.z + sin(an) * dep.r * a[1], y = self.haut(x, z, dep.y + 26, dep.y - 8);
      return { x: Math.floor(x) + .5, y: y == null ? dep.y + 2 : y, z: Math.floor(z) + .5 };
    });
    var der = this.perchoirs[5]; this.nid = nid(K); this.nid.position.set(der.x, der.y, der.z); this.root.add(this.nid); der.y += .3;
    this.plumes = this.perchoirs.map(function (p) { var m = mPlume(K); m.position.set(p.x + .4, p.y, p.z + .3); m.visible = false; self.root.add(m); return m; });
    var p0 = this.perchoirs[0]; npc('pie', pie(K), p0.x, p0.y, p0.z, 0);
    // Sa Majesté Croâ au bord du lac
    var lac = g.meta.lake || { x: 92, z: 40, r: 15 }, cx = lac.x - lac.r - 3, cz = lac.z, cy = null, a0 = 0;
    for (var i = 0; i < 16 && cy == null; i++) { a0 = Math.PI + i * (i % 2 ? 1 : -1) * .2; cx = lac.x + cos(a0) * (lac.r + 2.5); cz = lac.z + sin(a0) * (lac.r + 2.5); cy = this.sol(cx, cz, 48, 12); }
    cy = cy == null ? 23 : cy; var nen = nenuphar(K); nen.position.set(cx, cy, cz); this.root.add(nen);
    npc('croa', grenouille(K), cx, cy + .12, cz, Math.atan2(-(lac.x - cx), -(lac.z - cz)) + Math.PI);
    this.mouches = [0, 1, 2, 3, 4, 5].map(function (k) {
      var an = a0 + (k - 2.5) * .5 + (k > 2 ? .35 : -.35), R = lac.r + 4 + (k % 2) * 4, x = lac.x + cos(an) * R, z = lac.z + sin(an) * R, y = self.sol(x, z, 48, 12);
      var m = mMouche(K); self.root.add(m); return { m: m, x: x, y: (y == null ? cy : y) + 1.3, z: z, ph: k * 1.7 };
    });
    // Chef Tambouille au Village des Prés
    var pres = this.ville('pres') || { x: 75, z: -55, r: 20 }, co = this.tranquille(pres.x, pres.z, 5, pres.r, 34, 12, 11) || { x: pres.x - 5.5, y: this.sol(pres.x - 6, pres.z + 9, 48, 12) || 23, z: pres.z + 9.5 }, hx = co.x, hz = co.z, hy = co.y;
    npc('chef', chef(K), hx, hy, hz, 0);
    this.marmite = marmite(K); this.marmite.position.set(hx + 2, hy, hz); this.root.add(this.marmite); this.marmite.userData.feu.userData.setLit && this.marmite.userData.feu.userData.setLit(1);
    this.ingr = [['foret', mChampi, 'le Champignon bleu', "l'Île Forêt", 150], ['glace', mGlacon, 'le Glaçon éternel', "l'Île Glacée", 250], ['volcan', mPiment, 'le Piment de lave', "l'Île Volcan", 30]].map(function (d) {
      var il = self.ile(d[0]) || dep, an = d[4] / 360 * TAU, x = il.x + cos(an) * il.r * .55, z = il.z + sin(an) * il.r * .55, y = null;
      for (var k = 0; k < 10 && y == null; k++) { y = self.sol(x, z, il.y + 22, il.y - 10); if (y == null) { an += .6; x = il.x + cos(an) * il.r * .5; z = il.z + sin(an) * il.r * .5; } }
      var m = d[1](K); m.position.set(Math.floor(x) + .5, (y == null ? il.y + 2 : y), Math.floor(z) + .5); self.root.add(m); return { m: m, nom: d[2], ou: d[3] };
    });
    // Bouh à Grand-Ville
    var gv = this.ville('ville') || { x: -60, z: 30, r: 30 }, rnd = graine(4242);
    this.cachettes = []; for (var t = 0; t < 40 && this.cachettes.length < 4; t++) { var an2 = rnd() * TAU, R2 = (t < 12 && !this.cachettes.length ? .25 : .35 + rnd() * .5) * gv.r, x2 = gv.x + cos(an2) * R2, z2 = gv.z + sin(an2) * R2, y2 = this.sol(x2, z2, 30, 12);
      if (y2 != null && !this.cachettes.some(function (c) { return hyp(c.x - x2, c.z - z2) < 9; })) this.cachettes.push({ x: Math.floor(x2) + .5, y: y2, z: Math.floor(z2) + .5 }); }
    while (this.cachettes.length < 4) this.cachettes.push({ x: gv.x + this.cachettes.length * 4, y: 24, z: gv.z });
    var c0 = this.cachettes[0], bo = npc('bouh', fantome(K), c0.x, c0.y, c0.z, 0);
    bo.m.traverse(function (o) { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.castShadow = false; bo.mats = bo.mats || []; bo.mats.push(o.material); } });
    // Barbe-d'Or dans la salle (un pirate tout doré, ancêtre de Capitaine Moustache)
    var S = SALLE, modeles = (typeof window !== 'undefined' && window.MCAmis && window.MCAmis.modeles) || null, bm = modeles && modeles.moustache ? modeles.moustache(K) : chef(K);
    bm.traverse(function (o) { if (o.isMesh) { o.material = o.material.clone(); o.material.color.set(0xffdf80); o.material.transparent = true; o.material.opacity = .82; o.castShadow = false; } });
    npc('barbe', bm, S.x + 3.5, S.y, S.z - 4.5, 0, 2.75);
    var rs = graine(77); this.tas = [];
    for (var iz = 0; iz < 7; iz++) for (var ix = -3; ix <= 3; ix++) { if (ix === 0 || this.tas.length >= 40) continue; var m = mTas(K, rs); m.position.set(S.x + .5 + ix * 3.3 + (rs() - .5), S.y, S.z + 17 - iz * 4.9 + (rs() - .5)); m.rotation.y = rs() * 6; this.root.add(m); this.tas.push(m); }
    this.petits = [[-12, 18], [12, 18], [-12, -20], [12, -20]].map(function (p) { var m = mCoffre(K, false); m.position.set(S.x + p[0] + .5, S.y, S.z + p[1] + .5); m.rotation.y = p[0] > 0 ? -1.57 : 1.57; self.root.add(m); return m; });
    this.grand = mCoffre(K, true); this.grand.position.set(S.x + .5, S.y + 4, S.z - 11.5); this.root.add(this.grand);
    var et = K.label('LA SALLE AUX MILLE PIÈCES', '#ffe066', 2.2, 'rgba(60,40,0,0.7)'); et.position.set(S.x + .5, S.y + 9.5, S.z - 12); this.root.add(et);
    var so = K.label('⬅ Sortie', '#ffffff', 1, 'rgba(20,16,40,0.78)'); so.position.set(S.x + .5, S.y + 5.6, S.z + S.lz - .8); this.root.add(so);
    this.semer(); this.sync();
  };
  P.degager = function (x, y, z, r, h) { // enlève les arbres qui gêneraient la porte (sans toucher au sol)
    var w = this.game.world, B = this.K.blocs, tr = w.track; w.track = false;
    for (var a = -r; a <= r; a++) for (var b = -r; b <= r; b++) for (var c = 0; c < h; c++) { var t = w.get(Math.floor(x) + a, y + c, Math.floor(z) + b); if (t === B.LEAVES || t === B.WOOD) w.set(Math.floor(x) + a, y + c, Math.floor(z) + b, 0); }
    w.track = tr;
  };

  // ---------- les pièces cachées, les sacs d'or et les coffres enterrés ----------
  P.semer = function () {
    var self = this, K = this.K, g = this.game, meta = g.meta, W = g.world, B = K.blocs;
    function poser(id, sorte, x, y, z) { self.pieces.push({ id: id, sorte: sorte, x: Math.floor(x) + .5, y: y + (sorte === 'sac' ? .45 : .75), z: Math.floor(z) + .5, m: null, ph: (code(id) & 255) / 40 }); }
    function semis(nom, cx, cz, rmin, rmax, n, haut, bas) {
      var rnd = graine(code(nom));
      for (var i = 0; i < n; i++) {
        var y = null, x = 0, z = 0;
        for (var k = 0; k < 6 && y == null; k++) { var a = rnd() * TAU, d = rmin + (rmax - rmin) * Math.sqrt(rnd()); x = cx + cos(a) * d; z = cz + sin(a) * d; y = self.herbe(x, z, haut, bas); }
        if (y != null) poser(nom + ':' + i, i % 6 === 5 ? 'grosse' : 'piece', x, y, z);
      }
    }
    function sommet(nom, cx, cz, r, haut, bas) { // le point le plus haut : un sac d'or
      var best = null; for (var a = -r; a <= r; a += 2) for (var b = -r; b <= r; b += 2) { if (a * a + b * b > r * r) continue; var y = self.haut(cx + a, cz + b, haut, bas); if (y != null && (W.solid(cx + a, y + .5, cz + b) || W.solid(cx + a, y + 1.5, cz + b))) y = self.sol(cx + a, cz + b, haut, bas); if (y != null && (!best || y > best.y)) best = { x: cx + a, y: y, z: cz + b }; }
      if (best) poser(nom + ':sac', 'sac', best.x, best.y, best.z);
    }
    (meta.islands || []).forEach(function (il) {
      if (il.r < 10) { var y = self.sol(il.x, il.z, il.y + 12, il.y - 6); if (y != null) poser(il.id + ':0', 'grosse', il.x, y, il.z); return; }
      semis(il.id, il.x, il.z, 4, il.r * .9, 9, il.y + 24, il.y - 12); sommet(il.id, il.x, il.z, Math.round(il.r * .8), il.y + 40, il.y - 6);
    });
    (meta.towns || []).forEach(function (v) { semis('v-' + v.id, v.x, v.z, 2, v.r * 1.15, 8, 30, 12); sommet('v-' + v.id, v.x, v.z, Math.round(v.r * .8), 48, 12); });
    semis('carte', 0, 0, 30, 205, 44, 49, 10);
    var lac = meta.lake; if (lac) semis('lac', lac.x, lac.z, 0, lac.r * .8, 4, 26, 8);
    [[.5, -.866], [.866, .5], [-.5, .866], [-.866, -.5]].forEach(function (d, i) { var y = null, R = 205; for (; R > 150 && y == null; R -= 6) y = self.sol(d[0] * R, d[1] * R, 49, 10); if (y != null) poser('bord:' + i, 'sac', d[0] * (R + 6), y, d[1] * (R + 6)); });
    var gm = meta.grandMonde && meta.grandMonde.lieux; (gm || []).forEach(function (l) { semis('gm-' + l.id, l.x, l.z, 2, (l.r || 14) * .9, 6, (l.y || 30) + 26, Math.max(1, (l.y || 30) - 14)); });
    // coffres enterrés (la carte de Taupinette)
    this.croix = [];
    var lieux = (meta.towns || []).map(function (v) { return { id: 'x-' + v.id, x: v.x, z: v.z, r: v.r + 7, haut: 40, bas: 12, ou: 'tout près de ' + v.name }; });
    ['foret', 'etoile'].forEach(function (id) { var il = self.ile(id); if (il) lieux.push({ id: 'x-' + id, x: il.x, z: il.z, r: il.r * .7, haut: il.y + 22, bas: il.y - 10, ou: 'sur ' + (il.name || 'une île') }); });
    lieux.forEach(function (l) {
      var rnd = graine(code(l.id)), y = null, x = 0, z = 0; for (var k = 0; k < 12 && y == null; k++) { var a = rnd() * TAU; x = l.x + cos(a) * l.r; z = l.z + sin(a) * l.r; y = self.sol(x, z, l.haut, l.bas); }
      if (y == null) return; var m = mCroix(K); m.position.set(Math.floor(x) + .5, y, Math.floor(z) + .5); m.visible = false; self.root.add(m); self.croix.push({ id: l.id, x: Math.floor(x) + .5, y: y, z: Math.floor(z) + .5, m: m, ou: l.ou, coups: 0 });
    });
  };
  P.modele = function (c) { var K = this.K, m = c.sorte === 'sac' ? mSac(K) : c.sorte === 'grosse' ? mGrosse(K) : mPiece(K); m.position.set(c.x, c.y, c.z); this.root.add(m); return m; };
  P.prise = function (c) { return (c.sorte === 'sac' ? this.s.sacs : this.s.pris).indexOf(c.id) >= 0; };

  P.sync = function () {
    if (!this.built) return; var s = this.s, self = this, u = this.by.porte.m.userData;
    CLES.forEach(function (c, i) { u.gemmes[i].visible = s.cles.indexOf(c.id) >= 0; });
    u.halo.visible = s.porte === 2;
    this.pieces.forEach(function (c) { if (c.m && self.prise(c)) c.m.visible = false; });
    this.croix.forEach(function (c) { c.m.visible = !!s.carte && s.coffres.indexOf(c.id) < 0; });
    this.tas.forEach(function (m, i) { m.visible = s.tas.indexOf(i) < 0; });
    this.petits.forEach(function (m, i) { m.userData.lid.rotation.x = s.pc.indexOf(i) >= 0 ? -1.2 : 0; });
    this.grand.userData.lid.rotation.x = s.grand ? -1.2 : 0;
    var pq = s.q.pie; this.by.pie.m.userData.cle.visible = pq.stage < 3;
    if (!this.vol) { var pp = pq.stage >= 3 ? this.perchoirs[0] : this.perchoirs[Math.min(5, pq.hop)], pm = this.by.pie.m; pm.position.set(pp.x, pp.y, pp.z); }
    this.plumes.forEach(function (m, i) { m.visible = pq.stage < 3 && i < pq.hop; });
    this.ingr.forEach(function (o, i) { o.m.visible = s.q.chef.stage === 1 && s.q.chef.got.indexOf(i) < 0; });
    this.mouches.forEach(function (o, i) { o.m.visible = s.q.croa.stage === 1 && s.q.croa.got.indexOf(i) < 0; });
    this.peindreChip();
  };
  P.visible = function (id) { // qui est déjà arrivé dans le monde ?
    var s = this.s; if (id === 'porte' || id === 'barbe') return true;
    return !!s.vus[id];
  };
  P.arrive = function (id, msg) {
    var s = this.s; if (s.vus[id]) return; s.vus[id] = 1; var n = this.by[id]; n.ech = .01; n.m.visible = true;
    this.eclat(n.m.position.x, n.m.position.y + 1, n.m.position.z, [0xffffff, 0xffe066, 0xff8fb0], 40, 6); this.son('portal', 1.4);
    this.K.toast(msg || ('✨ Nouveau personnage : ' + n.nom + ' est ' + QUI[id].ou + ' !'), '#ffe066', true);
    if (this.chip) { this.chip.classList.remove('neuf'); void this.chip.offsetWidth; this.chip.classList.add('neuf'); }
    this.peindreChip(); this.sauver();
  };
  P.arrivees = function () { // les personnages apparaissent au fur et à mesure
    var s = this.s, n = s.cles.length;
    if (s.porte >= 1 && !s.vus.taupe) this.arrive('taupe', '⛑️ La terre bouge... Taupinette sort de son trou, juste à côté de la porte !');
    if (s.porte >= 1 && !s.vus.pie && this.trouvees() >= BUT_PIE) this.arrive('pie', '🐦 Un oiseau filou a volé la Clé du Vent ! Il est perché sur Dame Serrure.');
    if (!s.vus.croa && n >= 1) this.arrive('croa');
    if (!s.vus.chef && n >= 2) this.arrive('chef');
    if (s.porte >= 1 && !s.vus.bouh && this.game.night > .6) this.arrive('bouh', "👻 C'est la nuit... Quelqu'un fait « bouh » tout doucement à Grand-Ville, en bas !");
  };
  P.cle = function (id) {
    var s = this.s, c = CLES.filter(function (k) { return k.id === id; })[0]; if (!c || s.cles.indexOf(id) >= 0) return;
    s.cles.push(id); this.gagner(VALEUR.cle, 'quete'); this.son('key'); this.son('victory');
    var reste = 5 - s.cles.length;
    this.K.popup({ title: c.nom.toUpperCase() + ' !', text: c.ico + ' ' + s.cles.length + ' clé' + (s.cles.length > 1 ? 's' : '') + ' sur 5 pour Dame Serrure', sub: reste ? 'Encore ' + reste + '. Regarde ton carnet (J) pour la suite.' : "Tu as les 5 clés ! Cours voir Dame Serrure sur l'Île de départ.", color: c.css, legendary: true });
    if (s.cles.length === 5) this.medaille('av-cles', 'Les 5 clés', '🗝️', 'Toutes les clés de Dame Serrure');
    this.game.player.heal(999); this.sync(); this.arrivees(); this.sauver();
  };
  P.joie = function (n) { n.saut = 1.2; this.eclat(n.m.position.x, n.m.position.y + n.h, n.m.position.z, [0xff8fb0, 0xffe066, 0xffffff], 24, 5); this.bulle(n, '❤️', 2.5); };

  // ---------- parler ----------
  P.parler = function (n) {
    var self = this, s = this.s, q = s.q, K = this.K, g = this.game, id = n.id, nb = s.cles.length;
    if (id === 'porte') {
      if (s.porte === 0) this.dire(n, ["Hmm... Hmmmm ? Oh ! Un visiteur ! Ça fait cent ans que personne ne m'a dit bonjour.", "Je suis DAME SERRURE. Derrière moi dort le plus gros trésor du monde : la SALLE AUX MILLE PIÈCES.",
        { q: "Tu veux entrer, graine de héros ?", r: [['Oui ! Ouvre-toi !', "Ha ha ! Pas si vite. J'ai 5 serrures, il me faut 5 CLÉS."], ["C'est quoi, ce trésor ?", "Des montagnes de pièces d'or ! Mais j'ai 5 serrures, il me faut 5 CLÉS."]] },
        "Chaque clé est gardée par un ami. Ils arriveront un par un. Le premier est tout près... regarde par terre !"], function () { s.porte = 1; K.toast('🚪 Mission : trouve les 5 clés de Dame Serrure (carnet : J)', '#ffe066', true); self.arrivees(); self.sync(); self.sauver(); });
      else if (s.porte === 1 && nb < 5) this.dire(n, [["Pas encore de clé ? Courage, graine de héros !", "Une clé ! Ça chatouille ma serrure du milieu. Hi hi !", "Deux clés ! Je sens un courant d'air. C'est bon signe.", "Trois clés ! Encore deux et je bâille en grand.", "Quatre clés ! Je grince d'impatience. Écoute : criiiic !"][nb],
        { q: 'Tu veux un indice ?', r: [['Oui, où chercher ?', this.indice()], ['Non merci, je me débrouille !', 'Quelle bravoure ! Reviens vite.']] }]);
      else if (s.porte === 1) this.dire(n, ["LES 5 CLÉS ! Clic, clac, cloc, clic, CLAC ! Ouh, ça chatouille.", "Entre vite, avant que j'éternue !"], function () { self.ouvrir(); });
      else this.entrer();
    } else if (id === 'taupe') {
      var f = this.trouvees();
      if (q.taupe.stage === 0) this.dire(n, ["Sniff sniff ! Bonjour ! Moi c'est TAUPINETTE. Mon nez sent l'or à 100 mètres.", "Il y a des PIÈCES CACHÉES partout : derrière les maisons, au bord des îles, au fond du lac...",
        { q: 'Tu veux apprendre à les sentir ?', r: [['Oh oui !', "Tiens, je te prête mon FLAIR ! Regarde à gauche de l'écran : quand ça dit BRÛLANT, une pièce est tout près."], ['Ça sent quoi, une pièce ?', "Le chocolat doré ! Tiens, je te prête mon FLAIR. Regarde à gauche de l'écran : BRÛLANT veut dire tout près."]] },
        "Trouve " + BUT_TAUPE + " pièces cachées et je te donne la CLÉ DE TERRE. Juré, craché, creusé !"], function () { q.taupe.stage = 1; s.flair = 1; K.toast('⛑️ Mission : trouve ' + BUT_TAUPE + ' pièces cachées (tu en as ' + f + ')', '#ffcf3a', true); self.sync(); self.sauver(); });
      else if (q.taupe.stage === 1 && f < BUT_TAUPE) this.dire(n, ["Tu as " + f + " pièce" + (f > 1 ? 's' : '') + " sur " + BUT_TAUPE + ". " + this.nez()], function () { self.poum(); });
      else if (q.taupe.stage === 1) this.dire(n, [BUT_TAUPE + " PIÈCES ! Tu as un nez en or !", "Voilà la CLÉ DE TERRE. Et prends aussi ma CARTE AUX TRÉSORS : des coffres sont enterrés sous des croix rouges !"], function () { q.taupe.stage = 3; s.carte = 1; self.joie(n); self.cle('terre'); K.toast('❌ Nouveau : des croix rouges marquent des coffres enterrés (carnet : J)', '#ff8a7a'); });
      else this.dire(n, [this.nez(), { q: 'Autre chose ?', r: [['Il reste des coffres ?', this.resteCoffres()], ['Quoi de neuf ?', "Chipeur ? Il m'a emprunté mon casque. Il l'a rendu plein de plumes."], ['Merci Taupinette !', 'De rien ! Creuse bien !']] }], function () { self.poum(); });
    } else if (id === 'pie') {
      if (q.pie.stage === 2) this.dire(n, ["Kra ! Bon, d'accord, tu cours plus vite que je ne vole. Moi c'est CHIPEUR.", "J'adore ce qui brille. Mais j'adore encore plus les devinettes !",
        { q: 'Si tu en réussis 2, je te rends la clé. On joue ?', r: [['On joue !', null], ['Pourquoi tu voles tout ?', "Je ne vole pas, j'EMPRUNTE. Très longtemps. Allez, on joue !"]] }], function () {
          self.demander({ title: '🐦 Les devinettes de Chipeur', intro: 'Réponds juste à 2 questions et Chipeur rend la Clé du Vent !', need: 2, cat: 'mixte', level: 1, onSuccess: function () { q.pie.stage = 3; self.joie(n); self.cle('vent'); self.voler(0); } }); });
      else if (q.pie.stage >= 3) this.dire(n, [this.tour('pie', ["D'ici, je vois tout ce qui brille. Toi, tu brilles pas mal !", "Kra ! Une pièce cachée, ça se voit mieux d'en haut. Grimpe !", "Je garde la porte. Enfin... je la regarde.", "Taupinette dit que je vole. Moi je dis que je range. Ailleurs."])]);
    } else if (id === 'croa') {
      if (q.croa.stage === 0) this.dire(n, ["CROÂ ! Incline-toi ! Je suis SA MAJESTÉ CROÂ, roi du lac et de 3 nénuphars.", "Catastrophe royale : mes 6 MOUCHES DORÉES se sont envolées pendant ma sieste !",
        { q: 'Les attraperas-tu pour ton roi ?', r: [['Oui, Majesté !', 'Bien ! Elles volent autour du lac. Attention, elles sont malignes : la première fois, elles filent !'], ['Vous allez les manger ?', "Jamais ! Ce sont mes amies. Elles me racontent des blagues. Elles volent autour du lac, saute pour les toucher !"]] }],
        function () { q.croa.stage = 1; K.toast('🐸 Mission : attrape les 6 mouches dorées autour du lac', '#7cff6a', true); self.sync(); self.sauver(); });
      else if (q.croa.stage === 1) { var r = 6 - q.croa.got.length; this.dire(n, ['Encore ' + r + ' mouche' + (r > 1 ? 's' : '') + ' ! Elles brillent en jaune, tout autour du lac. Croâ !']); }
      else if (q.croa.stage === 2) this.dire(n, ["Mes mouches ! Bzz bzz, oui oui, moi aussi je vous aime.", "Tu es l'ami des mouches, donc l'ami du roi. Reçois la CLÉ D'EAU, trouvée au fond de mon lac !"], function () { q.croa.stage = 3; self.joie(n); self.cle('eau'); });
      else this.dire(n, [this.tour('croa', ["Sais-tu pourquoi les grenouilles sont toujours contentes ? Elles sautent par-dessus ce qui les embête. Croâ croâ croâ !", "Au fond du lac, quelque chose brille. Je dis ça, je dis rien. Croâ.", "La soupe de Tambouille ? J'ai goûté. J'ai fait croâ pendant trois jours.", "Un roi sans couronne, c'est juste une grenouille. Une grenouille sans roi, c'est tranquille."])]);
    } else if (id === 'chef') {
      if (q.chef.stage === 0) this.dire(n, ["Oh là là là là ! Ma SOUPE DES HÉROS n'a aucun goût ! Je suis le CHEF TAMBOUILLE, et c'est la honte.", "Il me manque 3 ingrédients, tout là-haut dans le ciel : le CHAMPIGNON BLEU de l'Île Forêt, le GLAÇON ÉTERNEL de l'Île Glacée et le PIMENT DE LAVE de l'Île Volcan.",
        { q: 'Tu peux me les rapporter ?', r: [['Oui Chef !', "Magnifique ! Chacun brille avec un grand rayon de lumière. Tu ne peux pas les rater."], ["Elle est bonne, ta soupe ?", "Elle donne un CŒUR EN PLUS à ceux qui la goûtent ! Les ingrédients brillent avec un grand rayon de lumière."]] }],
        function () { q.chef.stage = 1; K.toast("👨‍🍳 Mission : rapporte 3 ingrédients des îles Forêt, Glacée et Volcan", '#ff8a6a', true); self.sync(); self.sauver(); });
      else if (q.chef.stage === 1) { var manque = this.ingr.filter(function (o, i) { return q.chef.got.indexOf(i) < 0; }).map(function (o) { return o.nom + ' (sur ' + o.ou + ')'; }); this.dire(n, ['Il me manque encore : ' + manque.join(', ') + '. Vite, ça refroidit !']); }
      else if (q.chef.stage === 2) this.dire(n, ["Les 3 ingrédients ! Hop, hop, hop, dans la marmite !", "Attention, il faut bien doser. Aide-moi à compter les cuillères !"], function () {
        self.demander({ title: '👨‍🍳 La Soupe des Héros', intro: 'Réponds juste à 2 calculs pour bien doser la soupe !', need: 2, cat: 'calcul', level: 1, onSuccess: function () { self.soupe(); } }); });
      else this.dire(n, [this.tour('chef', ["Un bon héros mange sa soupe. Un très bon héros en reprend. Tiens, ta vie est remplie !", "Bouh adore ma soupe. Elle lui passe à travers, mais il adore.", "Mon secret ? Une pincée de courage. Et beaucoup de fromage.", "Si tu trouves une pièce dans ta soupe, c'est normal. Je cuisine au trésor."])], function () { g.player.heal(999); });
    } else if (id === 'bouh') {
      if (g.night <= .35 && q.bouh.stage !== 1 && q.bouh.stage !== 2) this.dire(n, ["Zzz... Hein ? Il fait jour ! Les fantômes dorment le jour. Reviens quand la lune se lève, on jouera !"]);
      else if (q.bouh.stage === 0) this.dire(n, ["B... bouh ? Tu... tu n'as pas peur de moi ? Trop bien ! Moi c'est BOUH.", "Tout le monde dort la nuit. Je n'ai personne avec qui jouer...",
        { q: 'On joue à cache-cache ?', r: [['Oui ! Cache-toi !', "Youpi ! Je me cache 3 fois dans Grand-Ville. Écoute bien : quand tu es tout près, je rigole !"], ["Tu es un vrai fantôme ?", "Un vrai de vrai ! Mais un gentil. Allez, je me cache 3 fois dans Grand-Ville. Quand tu es tout près, je rigole !"]] }],
        function () { q.bouh.stage = 1; q.bouh.n = 0; self.cacher(); K.toast('👻 Mission : trouve Bouh 3 fois dans Grand-Ville', '#b38cff', true); self.sauver(); });
      else if (q.bouh.stage === 2) this.dire(n, ["Tu m'as trouvé 3 fois ! Tu es mon meilleur ami de toute ma vie de fantôme.", "Tiens, j'ai trouvé ça dans un grenier. Ça brille comme la lune : la CLÉ DE LUNE !"], function () { q.bouh.stage = 3; self.joie(n); self.cle('lune'); });
      else if (q.bouh.stage >= 3) this.dire(n, [this.tour('bouh', ["Tu sais garder un secret ? Sur les toits, il y a des sacs d'or.", "Dame Serrure ronfle la nuit. On dirait une porte qui grince. Ah ben oui.", "Bouh ! ... Même pas peur ? Zut.", "Reviens jouer quand tu veux ! Je suis là toutes les nuits."])]);
    } else if (id === 'barbe') {
      if (q.barbe.stage === 0) this.dire(n, ["HO HO HO ! Enfin quelqu'un ! Je suis BARBE-D'OR, l'arrière-arrière-grand-père de Capitaine Moustache.", "J'ai mis 300 ans à remplir cette salle. Sers-toi, tout est pour toi : marche sur les tas de pièces !",
        { q: "Mais le GRAND COFFRE, tout en haut de la montagne d'or, se mérite.", r: [['Je suis prêt !', null], ["Il y a quoi dedans ?", "500 pièces d'or d'un coup, moussaillon ! Allez, au travail."]] }], function () {
          self.demander({ title: "🏴‍☠️ L'épreuve de Barbe-d'Or", intro: 'Réponds juste à 3 calculs pour ouvrir le Grand Coffre !', need: 3, cat: 'calcul', level: 1, onSuccess: function () { q.barbe.stage = 1; self.joie(n); K.toast("🏴‍☠️ Le Grand Coffre est déverrouillé ! Grimpe tout en haut de la montagne d'or.", '#ffe066', true); self.sauver(); } }); });
      else { var jour = new Date().toISOString().slice(0, 10);
        if (s.cadeau !== jour) this.dire(n, ["Te revoilà, moussaillon ! Tiens, ton sac d'or du jour. Reviens demain, il y en aura un autre !"], function () { s.cadeau = jour; self.gagner(VALEUR.cadeau, 'tresor'); self.son('coin'); self.joie(n); K.toast("🪙 Cadeau de Barbe-d'Or : +" + VALEUR.cadeau + ' pièces', '#ffe066'); self.sauver(); });
        else this.dire(n, [this.tour('barbe', ["Dis bonjour à Moustache pour moi. Et dis-lui de se peigner.", "Un trésor, c'est bien. Des amis pour le partager, c'est mieux.", "Reviens demain : j'aurai un nouveau sac d'or pour toi."])]); }
    }
  };
  P.tour = function (id, l) { var b = this.s.bla; b[id] = (b[id] || 0) + 1; return l[(b[id] - 1) % l.length]; };
  P.indice = function () {
    var s = this.s, q = s.q;
    if (q.taupe.stage < 3) return "Taupinette est juste à côté de moi. Trouve " + BUT_TAUPE + " pièces cachées pour elle.";
    if (q.pie.stage < 3) return s.vus.pie ? "Ce filou de Chipeur m'a volé une clé ! Cours après lui, de perchoir en perchoir." : "Continue à chercher des pièces. Quelqu'un qui aime ce qui brille va venir...";
    if (q.croa.stage < 3) return "Descends sous les nuages : un roi grenouille t'attend au bord du lac.";
    if (q.chef.stage < 3) return "Un cuisinier s'est installé au Village des Prés, en bas. Sa soupe ne sent... rien du tout.";
    return "La dernière clé se cache la nuit, à Grand-Ville. N'aie pas peur de dire « bouh » !";
  };
  P.proche = function () { // la pièce cachée la plus proche
    var p = this.game.player.pos, best = null, d = 1e9, self = this;
    this.pieces.forEach(function (c) { if (self.prise(c)) return; var k = hyp(c.x - p.x, c.z - p.z) + Math.abs(c.y - p.y) * 2; if (k < d) { d = k; best = c; } });
    return best ? { c: best, d: d } : null;
  };
  P.nez = function () {
    var pr = this.proche(); if (!pr) return "Mon nez ne sent plus rien : tu as TOUT trouvé. Incroyable !";
    var p = this.game.player.pos, dy = pr.c.y - p.y;
    if (dy < -25) return "Mon nez dit : la plus proche est tout en bas, sous les nuages !";
    if (dy > 25) return "Mon nez dit : la plus proche est là-haut, sur une île du ciel !";
    var d = Math.round(hyp(pr.c.x - p.x, pr.c.z - p.z));
    return "Je tape du pied... POUM ! Il y en a une à " + d + " pas d'ici. Regarde le rayon doré et cours !";
  };
  P.poum = function () { // Taupinette montre la pièce la plus proche avec un rayon, 20 secondes
    var pr = this.proche(); if (!pr || pr.d > 90) return; if (!this.rayon) { this.rayon = this.K.beam(0xffe066, 30, .3); this.root.add(this.rayon); }
    this.rayon.position.set(pr.c.x, pr.c.y - .5, pr.c.z); this.rayon.visible = true; this.rayonT = 20; this.rayonC = pr.c; this.son('slam', 1.4); var n = this.by.taupe; n.saut = .5;
  };
  P.resteCoffres = function () { var s = this.s, r = this.croix.filter(function (c) { return s.coffres.indexOf(c.id) < 0; }); return r.length ? 'Encore ' + r.length + ' ! Le prochain est ' + r[0].ou + '. Cherche la croix rouge.' : 'Tu les as tous déterrés ! Quel creuseur !'; };
  P.soupe = function () {
    var q = this.s.q.chef, g = this.game, sq = g.skyQuests, n = this.by.chef; if (q.stage === 3) return; q.stage = 3;
    if (sq && sq.Q) { sq.Q.bonusHearts = (sq.Q.bonusHearts || 0) + 1; sq.applyHearts && sq.applyHearts(); }
    this.eclat(this.marmite.position.x, this.marmite.position.y + 1.6, this.marmite.position.z, [0x8fd06a, 0xff5a36, 0x3a8cff, 0xbfe8ff], 50, 6);
    this.K.toast('❤️ La Soupe des Héros : un cœur en plus !', '#ff5577', true); this.joie(n); this.cle('feu');
  };
  P.cacher = function () { var b = this.by.bouh, c = this.cachettes[1 + (this.s.q.bouh.n % 3)]; b.m.position.set(c.x, c.y, c.z); b.cache = true; b.rireT = 0; };
  P.ouvrir = function () {
    var s = this.s, self = this, n = this.by.porte; if (s.porte === 2) return; s.porte = 2; this.sync();
    this.eclat(n.x, n.y + 2.5, n.z, [OR, ORC, 0xffffff], 90, 9); this.son('door'); this.son('victory');
    this.K.popup({ title: 'LA PORTE EST OUVERTE !', text: '🚪 La Salle aux Mille Pièces est à toi', sub: 'Tu peux y revenir quand tu veux', color: '#ffd34d', legendary: true });
    this.sauver(); this.game.later(2.2, function () { self.entrer(); });
  };
  P.entrer = function () {
    var s = this.s, pl = this.game.player, e = this.entree; if (pl.vehicle) return;
    pl.pos.set(e.x, e.y + .1, e.z); pl.vel && pl.vel.set(0, 0, 0); pl.yaw = 0; this.son('portal'); this.pluie = 5;
    if (!s.tresorVu) { s.tresorVu = 1; this.K.popup({ title: 'LA SALLE AUX MILLE PIÈCES !', text: "🪙 Des montagnes de pièces d'or, rien que pour toi", sub: 'Marche sur les tas pour tout ramasser', color: '#ffd34d', legendary: true });
      this.medaille('av-tresor', 'La Salle aux Mille Pièces', '💰', 'Le plus gros trésor du monde'); var A = typeof window !== 'undefined' && window.MCArgent; if (A && A.exploit) try { A.exploit('tresor'); } catch (x) { } this.sauver(); }
  };
  P.sortir = function () { var n = this.by.porte, pl = this.game.player; pl.pos.set(n.x + this.devant.x * 3.5, n.y + .2, n.z + this.devant.z * 3.5); pl.vel && pl.vel.set(0, 0, 0); this.son('portal'); };
  P.voler = function (i) { // Chipeur s'envole vers un perchoir
    var m = this.by.pie.m, b = this.perchoirs[i]; this.vol = { a: { x: m.position.x, y: m.position.y, z: m.position.z }, b: b, t: 0, dur: Math.max(1, Math.min(2.4, hyp(b.x - m.position.x, b.z - m.position.z) / 14)) };
    this.son('flap'); this.son('bird', 1.3);
  };

  // ---------- pastille à gauche et carnet d'aventures ----------
  P.peindreChip = function () {
    var c = this.chip; if (!c) return; var s = this.s, h = '<i>📖 ' + (this.game.touch ? 'Carnet' : 'Carnet : J') + '</i>';
    if (s.porte >= 1) h += '<i>🗝️ ' + s.cles.length + ' / 5</i>';
    if (this.built && (s.flair || this.trouvees())) h += '<i>🪙 ' + this.trouvees() + ' / ' + this.total() + '</i>';
    if (!(typeof window !== 'undefined' && window.MCArgent) && s.bourse) h += '<i>💰 ' + s.bourse + '</i>';
    h += '<i class="av-flair"></i>';
    if (h !== this.chipH) { this.chipH = h; c.innerHTML = h; this.flairEl = c.querySelector('.av-flair'); this.flairTxt = null; }
  };
  P.carnet = function (ouvrir) {
    var k = this.cnt; if (!k) return; this.cntOuvert = !!ouvrir; if (!ouvrir) { k.classList.add('cache'); return; }
    var s = this.s, q = s.q, self = this, h = '<div class="av-page"><h2>📖 Carnet d\'aventures</h2>';
    h += '<div class="av-cles">' + CLES.map(function (c) { return s.cles.indexOf(c.id) >= 0 ? c.ico : '⚫'; }).join('') + '</div><div>' + (s.porte ? s.cles.length + ' clé' + (s.cles.length > 1 ? 's' : '') + ' sur 5 pour ouvrir la Salle aux Mille Pièces.' : "Une drôle de porte attend sur l'Île de départ, à côté du Camp des Amis...") + '</div><h3>Les personnages</h3><div class="av-g">';
    function l(id, etat, txt) { var Q = QUI[id], vu = self.visible(id) && (id !== 'barbe' || s.porte === 2); h += '<div class="av-l ' + (vu ? (etat === 2 ? 'fait' : '') : 'mystere') + '"><span>' + (vu ? Q.ico : '❓') + '</span><div><b>' + (vu ? Q.nom : '???') + '</b><br>' + (vu ? txt : "Pas encore arrivé. Continue l'aventure !") + '</div></div>'; }
    var f = this.trouvees();
    l('porte', s.porte === 2 ? 2 : 1, s.porte === 0 ? 'Va lui parler : ' + QUI.porte.ou + '.' : s.porte === 2 ? 'Ouverte ! Appuie sur E devant elle pour entrer dans la salle.' : s.cles.length === 5 ? 'Tu as les 5 clés : va la voir !' : 'Elle attend ses 5 clés.');
    l('taupe', q.taupe.stage >= 3 ? 2 : 1, q.taupe.stage === 0 ? 'Va lui parler : ' + QUI.taupe.ou + '.' : q.taupe.stage < 3 ? 'Trouve ' + BUT_TAUPE + ' pièces cachées (' + Math.min(f, BUT_TAUPE) + ' / ' + BUT_TAUPE + '). Ton flair à gauche dit TIÈDE, CHAUD ou BRÛLANT.' : 'Clé de Terre gagnée ✅');
    l('pie', q.pie.stage >= 3 ? 2 : 1, q.pie.stage < 2 ? "Il a volé la Clé du Vent ! Approche-toi : il s'envole vers un autre perchoir. Suis les plumes jusqu'à son nid (" + q.pie.hop + ' / 5).' : q.pie.stage === 2 ? 'Il est dans son nid. Parle-lui et réponds à ses devinettes.' : 'Clé du Vent gagnée ✅');
    l('croa', q.croa.stage >= 3 ? 2 : 1, q.croa.stage === 0 ? 'Va lui parler : ' + QUI.croa.ou + '.' : q.croa.stage === 1 ? 'Attrape ses 6 mouches dorées autour du lac (' + q.croa.got.length + ' / 6).' : q.croa.stage === 2 ? 'Retourne le voir avec les mouches !' : "Clé d'Eau gagnée ✅");
    l('chef', q.chef.stage >= 3 ? 2 : 1, q.chef.stage === 0 ? 'Va lui parler : ' + QUI.chef.ou + '.' : q.chef.stage === 1 ? 'Rapporte 3 ingrédients des îles Forêt, Glacée et Volcan (' + q.chef.got.length + ' / 3). Ils ont un grand rayon de lumière.' : q.chef.stage === 2 ? 'Retourne le voir avec les ingrédients !' : 'Clé de Feu gagnée ✅');
    l('bouh', q.bouh.stage >= 3 ? 2 : 1, q.bouh.stage === 0 ? 'Il dort le jour. Va lui parler la nuit, à Grand-Ville, en bas.' : q.bouh.stage === 1 ? 'Cache-cache à Grand-Ville (' + q.bouh.n + ' / 3). Quand il rigole, il est tout près !' : q.bouh.stage === 2 ? 'Tu as gagné : parle-lui !' : 'Clé de Lune gagnée ✅');
    l('barbe', q.barbe.stage >= 1 && s.grand ? 2 : 1, q.barbe.stage === 0 ? 'Il garde le Grand Coffre, dans la salle.' : (s.grand ? '' : 'Le Grand Coffre est déverrouillé, tout en haut de la montagne d\'or. ') + 'Il te donne un sac d\'or chaque jour.');
    h += '</div><h3>Les secrets</h3><div class="av-g"><div class="av-l"><span>🪙</span><div><b>Pièces cachées : ' + f + ' / ' + (this.built ? this.total() : '?') + '</b><br>Partout : sur les îles, dans les villages, au fond du lac. Elles ne brillent pas de loin, il faut fouiller !</div></div>';
    var ns = this.built ? this.pieces.filter(function (c) { return c.sorte === 'sac'; }).length : '?';
    h += '<div class="av-l"><span>💰</span><div><b>Sacs d\'or : ' + s.sacs.length + ' / ' + ns + '</b><br>Tout en haut : le sommet de chaque île, les toits des villages, le bout du monde.</div></div>';
    if (s.carte && this.built) { var rc = this.croix.filter(function (c) { return s.coffres.indexOf(c.id) < 0; }); h += '<div class="av-l ' + (rc.length ? '' : 'fait') + '"><span>❌</span><div><b>Coffres enterrés : ' + s.coffres.length + ' / ' + this.croix.length + '</b><br>' + (rc.length ? 'Cherche les croix rouges : ' + rc.map(function (c) { return c.ou; }).join(' ; ') + '.' : 'Tous déterrés !') + '</div></div>'; }
    else h += '<div class="av-l mystere"><span>❓</span><div><b>???</b><br>Un secret de Taupinette...</div></div>';
    h += '<div class="av-l"><span>🌠</span><div><b>Étoiles filantes : ' + s.etoiles + '</b><br>De temps en temps, une étoile tombe du ciel. Cours la ramasser avant qu\'elle s\'éteigne !</div></div>';
    h += '</div><button>' + (this.game.touch ? 'Fermer' : 'Fermer (J)') + '</button></div>'; k.innerHTML = h; k.classList.remove('cache');
  };

  // ---------- animation ----------
  P.animer = function (m, t, marche, parle) {
    var u = m.userData, w = sin(t * 11);
    if (u.legL && u.legR) { u.legL.rotation.x = marche ? w * .8 : 0; u.legR.rotation.x = marche ? -w * .8 : 0; }
    if (u.armL && u.armR) { u.armL.rotation.x = 0; u.armR.rotation.x = 0; u.armL.rotation.z = parle ? -.7 - sin(t * 10) * .45 : -.1 - sin(t * 2) * .05; u.armR.rotation.z = parle === 2 ? .7 + sin(t * 10) * .45 : .1 + sin(t * 2) * .05; }
    if (u.head) u.head.rotation.z = sin(t * 1.7) * .06;
    if (u.wingL) { var a = (marche ? sin(t * 22) * .9 : Math.max(0, sin(t * 1.3) - .8) * 3) ; u.wingL.rotation.z = -a - (marche ? 1 : 0); u.wingR.rotation.z = a + (marche ? 1 : 0); }
    if (u.tail) u.tail.rotation.x = sin(t * 3) * .15;
    if (u.root) u.root.position.y = u.flotte ? .25 + sin(t * 2.2) * .12 : Math.abs(sin(t * 2)) * .025;
  };

  P.update = function (dt) {
    var g = this.game, K = this.K, I = K.I, pl = g.player, p = pl.pos, s = this.s, self = this;
    if (!this.built) { if (I.world !== 'iles') return; this.build(); }
    this.t += dt; var nuit = g.night > .35, t = this.t, joue = I.mode === 'playing', iles = I.world === 'iles', salle = iles && this.dansSalle();
    this.root.visible = iles;
    if (this.chip) this.chip.classList.toggle('cache', !(joue && iles) || !!(g.riddles && g.riddles.open));
    if (this.cntOuvert && !joue) this.carnet(false);
    if (!iles) { if (this.conv) this.fin(); return; }

    // conversation en cours
    var c = this.conv;
    if (c) {
      c.age += dt; var w = c.parle; w.talkT = 1;
      if (c.frappe) { c.n += dt * 46; if (c.n >= c.txt.length) { c.n = c.txt.length; c.frappe = false; } this.peindre(); }
      if (hyp(p.x - w.m.position.x, p.z - w.m.position.z) > 11 || !joue) this.fin();
      else if (c.age > .25 && g.input.hit('KeyE')) { g.input.pressed.delete('KeyE'); this.suite(); }
    }
    if (nuit !== this.nuitAv) { if (nuit && this.nuitAv === false && s.vus.bouh && s.q.bouh.stage === 0 && joue) K.toast('🌙 La nuit tombe : Bouh se réveille à Grand-Ville !', '#b38cff'); this.nuitAv = nuit; }
    if (this.rayonT > 0) { this.rayonT -= dt; if (this.rayonT <= 0 || this.prise(this.rayonC)) { this.rayonT = 0; this.rayon.visible = false; } }
    this.sauveT -= dt; this.arriveesT = (this.arriveesT || 0) - dt; if (this.arriveesT <= 0) { this.arriveesT = 1.5; this.arrivees(); }

    // personnages
    var pres = null, dmin = 3.4, peutParler = !this.conv && joue && !pl.vehicle && !(g.riddles && g.riddles.open);
    this.npcs.forEach(function (n) {
      var m = n.m, id = n.id, q = s.q[id], ici = self.visible(id);
      if (id === 'bouh' && !nuit && q.stage !== 1 && n.coucouT <= 0 && ici) { n.coucouT = 6; self.bulle(n, '💤 Zzz...', 4); }
      if (id === 'porte' || id === 'taupe' || id === 'pie') ici = ici && !salle; if (id === 'barbe') ici = salle;
      n.talkT = Math.max(0, n.talkT - dt); n.coucouT = Math.max(0, n.coucouT - dt);
      if (!ici) { m.visible = false; n.mark.visible = false; n.phare.visible = false; if (n.bulle) n.bulle.visible = false; if (id === 'taupe') self.trou.visible = false; return; }
      m.visible = true; if (id === 'taupe') self.trou.visible = true;
      if (n.ech > 0 && n.ech < 1) { n.ech = Math.min(1, n.ech + dt * 1.6); var e = n.ech, k = e < .7 ? e / .7 * 1.18 : 1.18 - (e - .7) / .3 * .18; m.scale.setScalar(k); } else if (m.scale.x !== 1) m.scale.setScalar(1);
      var mx = m.position.x, mz = m.position.z, d = hyp(p.x - mx, p.z - mz), dy = Math.abs(p.y - m.position.y);
      // marque ! ou ? et phare de mission
      var st = q ? q.stage : (s.porte === 0 ? 0 : s.porte === 1 && s.cles.length === 5 ? 2 : -1), k2 = st === 0 ? '!' : st === 2 ? '?' : null;
      if (id === 'taupe' && q.stage === 1 && self.trouvees() >= BUT_TAUPE) k2 = '?';
      if (id === 'pie' && q.stage < 2) k2 = null; if (id === 'barbe' && q.stage >= 1) k2 = null;
      if (id === 'bouh' && n.cache) k2 = null;
      n.mark.userData.set(k2); if (k2) n.mark.position.set(mx, m.position.y + n.h + .6 + sin(t * 3) * .1, mz);
      n.phare.visible = (!!k2 || (id === 'pie' && q.stage < 2 && !self.vol)) && d > 9 && !salle; if (n.phare.visible) n.phare.position.set(mx, m.position.y + n.h + 1, mz);
      if (d > 70) return;
      // regarde le joueur, salue, parle
      if (id !== 'porte' && !(id === 'pie' && self.vol)) { var v = (d < 10 ? Math.atan2(-(p.x - mx), -(p.z - mz)) : n.yaw0) - m.rotation.y; m.rotation.y += Math.atan2(sin(v), cos(v)) * Math.min(1, dt * 5); }
      if (id === 'porte') { var u = m.userData, ouv = d < 12 || s.porte === 2; u.ouverts.visible = ouv; u.fermes.visible = !ouv; u.sourcils.position.y = n.talkT > 0 ? sin(t * 12) * .05 : 0; u.halo.material && (u.halo.material.opacity = .22 + sin(t * 3) * .08); }
      else self.animer(m, t + n.h * 3, id === 'pie' && !!self.vol, n.talkT > 0 ? 1 : (n.coucouT > 2.2 ? 2 : 0));
      if (n.saut > 0) { n.saut = Math.max(0, n.saut - dt); m.userData.root && (m.userData.root.position.y += Math.abs(sin(n.saut * 9)) * .5); }
      if (d < 9 && dy < 6 && n.coucouT <= 0 && !self.conv && !(id === 'bouh' && n.cache)) { n.coucouT = 14 + Math.random() * 10; var cc = COUCOU[id]; self.bulle(n, cc[Math.floor(Math.random() * cc.length)]); if (d > 3) self.son(id === 'pie' ? 'bird' : 'villager', n.pitch); }
      if (n.bulle) { n.bulleT -= dt; n.bulle.visible = n.bulleT > 0 && !self.conv; if (n.bulle.visible) n.bulle.position.set(mx, m.position.y + n.h + 1.3 + sin(t * 4) * .05, mz); }
      if (d < dmin && dy < 3.2 && !(id === 'pie' && q.stage < 2) && !(id === 'bouh' && n.cache)) { dmin = d; pres = n; }
    });
    if (pres && peutParler && !(g.vehicles && g.vehicles.nearest && g.vehicles.nearest())) {
      var lab = pres.id === 'porte' && s.porte === 2 ? 'entrer dans la Salle aux Mille Pièces 🪙' : 'parler à ' + pres.nom + ' ' + pres.ico;
      if (g.skyQuests.pressE(lab)) this.parler(pres);
    }

    // Chipeur : la poursuite
    var pq = s.q.pie, pm = this.by.pie.m;
    if (this.vol) {
      var V = this.vol; V.t += dt / V.dur; var e2 = Math.min(1, V.t), ee = e2 * e2 * (3 - 2 * e2);
      pm.position.set(V.a.x + (V.b.x - V.a.x) * ee, V.a.y + (V.b.y - V.a.y) * ee + sin(e2 * Math.PI) * 5, V.a.z + (V.b.z - V.a.z) * ee); pm.rotation.y = Math.atan2(-(V.b.x - V.a.x), -(V.b.z - V.a.z));
      if (e2 >= 1) { this.vol = null; this.sync(); }
    } else if (s.vus.pie && pq.stage < 2 && !salle && joue) {
      if (hyp(p.x - pm.position.x, p.z - pm.position.z) < 5.5 && Math.abs(p.y - pm.position.y) < 9) {
        pq.hop = Math.min(5, pq.hop + 1); this.voler(pq.hop); this.bulle(this.by.pie, pq.hop < 5 ? 'Attrape-moi !' : 'Pfff... fatigué !', 3);
        if (pq.hop >= 5) { pq.stage = 2; K.toast('🐦 Chipeur est rentré dans son nid, tout essoufflé. Va lui parler !', '#9fd8ff', true); } else K.toast('🐦 Chipeur s\'envole ! Suis-le (' + pq.hop + ' / 5)', '#9fd8ff');
        this.plumes.forEach(function (m, i) { m.visible = i < pq.hop; }); this.sauver();
      }
    }
    // Bouh : cache-cache
    var bq = s.q.bouh, bo = this.by.bouh;
    if (bo.mats) { var op = bo.cache ? Math.max(.06, Math.min(.9, 1.5 - hyp(p.x - bo.m.position.x, p.z - bo.m.position.z) / 7)) : .9; bo.mats.forEach(function (mt) { mt.opacity += (op - mt.opacity) * Math.min(1, dt * 6); }); }
    if (bq.stage === 1 && s.vus.bouh) {
      if (!bo.cache && !this.conv) { bo.attente = (bo.attente == null ? 0 : bo.attente) - dt; if (bo.attente <= 0) { bo.attente = null; this.cacher(); } }
      if (bo.cache) {
        var db = hyp(p.x - bo.m.position.x, p.z - bo.m.position.z); bo.rireT = (bo.rireT || 0) - dt;
        if (db < 16 && bo.rireT <= 0) { bo.rireT = 4; this.son('villager', 2.6); K.toast(db < 8 ? '👻 Hi hi hi ! (tout près !)' : '👻 hi hi... (pas loin)', '#b38cff'); }
        if (db < 2.6 && Math.abs(p.y - bo.m.position.y) < 4 && joue && !pl.vehicle) {
          bq.n++; bo.cache = false; this.joie(bo); this.son('pickup'); this.bulle(bo, 'Trouvé !', 2.5);
          if (bq.n >= 3) { bq.stage = 2; K.toast('👻 Trouvé 3 fois ! Parle à Bouh.', '#b38cff', true); } else { K.toast('👻 Bouh ! Trouvé ' + bq.n + ' / 3. Il file se cacher ailleurs...', '#b38cff'); bo.attente = 2.4; }
          this.sauver();
        }
      }
    }
    // mouches dorées de Croâ
    var cq = s.q.croa;
    if (cq.stage === 1) this.mouches.forEach(function (o, i) {
      if (!o.m.visible) return; var a = t * 1.3 + o.ph, x = o.x + cos(a) * 1.6, z = o.z + sin(a * 1.3) * 1.6, y = o.y + sin(t * 2.1 + o.ph) * .5;
      o.m.position.set(x, y, z); o.m.rotation.y = -a; o.m.userData.a.rotation.z = sin(t * 40) * .8; o.m.userData.b.rotation.z = -sin(t * 40) * .8;
      if (!o.fui && hyp(p.x - x, p.z - z) < 3.2) { o.fui = 1; var fa = Math.atan2(z - p.z, x - p.x), nx = o.x + cos(fa) * 5, nz = o.z + sin(fa) * 5, ny = self.sol(nx, nz, o.y + 4, o.y - 6); if (ny != null) { o.x = nx; o.z = nz; o.y = ny + 1.3; } self.son('whoosh', 1.8); K.toast('🪰 Bzzz ! Raté ! Elle file un peu plus loin...', '#ffe066'); return; }
      if (hyp(p.x - x, p.z - z) < 1.7 && p.y + 2.6 > y && p.y - .6 < y) {
        cq.got.push(i); o.m.visible = false; self.eclat(x, y, z, [0xffd34d, 0xffffff], 14, 3); self.son('pickup', 1.5);
        if (cq.got.length >= 6) { cq.stage = 2; K.toast('🐸 Les 6 mouches ! Retourne voir Sa Majesté Croâ', '#7cff6a', true); } else K.toast('🪰 Mouche dorée ' + cq.got.length + ' / 6', '#7cff6a'); self.sauver();
      }
    });
    // ingrédients du Chef
    var hq = s.q.chef;
    if (hq.stage === 1) this.ingr.forEach(function (o, i) {
      if (!o.m.visible) return; var sp = o.m.userData.spin; sp.rotation.y = t * 2; sp.position.y = .9 + sin(t * 2.5 + i) * .14;
      if (hyp(p.x - o.m.position.x, p.z - o.m.position.z) < 1.6 && Math.abs(p.y - o.m.position.y) < 2.6) {
        hq.got.push(i); o.m.visible = false; self.eclat(o.m.position.x, o.m.position.y + 1, o.m.position.z, [0xffffff, 0x8fd06a], 18, 4); self.son('pickup');
        if (hq.got.length >= 3) { hq.stage = 2; K.toast('👨‍🍳 Les 3 ingrédients ! Retourne voir le Chef Tambouille au Village des Prés', '#ff8a6a', true); } else K.toast('🧺 Tu as ' + o.nom + ' ! ' + hq.got.length + ' / 3', '#ff8a6a'); self.sauver();
      }
    });
    if (this.marmite.visible) this.marmite.userData.feu.userData.animate && hyp(p.x - this.marmite.position.x, p.z - this.marmite.position.z) < 60 && this.marmite.userData.feu.userData.animate(t, dt);

    // pièces cachées et sacs d'or
    var best = 1e9;
    for (var i = 0; i < this.pieces.length; i++) {
      var pc = this.pieces[i]; if (this.prise(pc)) continue;
      var dx = pc.x - p.x, dz = pc.z - p.z, dh = Math.abs(dx) + Math.abs(dz);
      if (dh > 60) { if (pc.m) pc.m.visible = false; if (dh < best) best = dh; continue; }
      var d3 = hyp(dx, dz), dv = pc.y - p.y, dd = d3 + Math.abs(dv) * 1.5; if (dd < best) best = dd;
      if (!pc.m) pc.m = this.modele(pc); pc.m.visible = true; var sp2 = pc.m.userData.spin; sp2.rotation.y = t * 2.4 + pc.ph; sp2.position.y = sin(t * 2.2 + pc.ph) * .1;
      if (d3 < 1.35 && dv > -2.2 && dv < 1.6 && joue) this.ramasser(pc);
    }
    // le flair de Taupinette
    if (this.flairEl) { var fl = '';
      if (s.flair && !salle) fl = best < 6 ? '👃 BRÛLANT !' : best < 14 ? '👃 Chaud' : best < 30 ? '👃 Tiède' : '👃 Froid';
      if (fl !== this.flairTxt) { this.flairTxt = fl; this.flairEl.textContent = fl; this.flairEl.style.color = best < 6 ? '#ff6a4a' : best < 14 ? '#ffb03a' : best < 30 ? '#ffe066' : '#9fd8ff'; if (best < 6 && s.flair) this.son('tick', 1.6); }
    }
    // coffres enterrés
    if (s.carte && joue && !pl.vehicle) for (var j = 0; j < this.croix.length; j++) {
      var cr = this.croix[j]; if (!cr.m.visible) continue;
      if (hyp(cr.x - p.x, cr.z - p.z) < 2.2 && Math.abs(cr.y - p.y) < 3 && !this.conv) {
        if (g.skyQuests.pressE('creuser ici ⛏️ (' + cr.coups + ' / 3)')) {
          cr.coups++; this.son('dig'); this.eclat(cr.x, cr.y + .3, cr.z, [0x8a6240, 0x6b4a2f, 0xd9b38a], 16, 4);
          if (cr.coups >= 3) { s.coffres.push(cr.id); cr.m.visible = false; this.gagner(VALEUR.coffre, 'tresor'); this.son('chest'); this.eclat(cr.x, cr.y + 1, cr.z, null, 40, 7);
            K.popup({ title: 'COFFRE DÉTERRÉ !', text: '🪙 +' + VALEUR.coffre + " pièces d'or", sub: s.coffres.length + ' coffre' + (s.coffres.length > 1 ? 's' : '') + ' sur ' + this.croix.length, color: '#ffd34d' });
            if (s.coffres.length >= this.croix.length) this.medaille('av-coffres', 'Roi de la pelle', '⛏️', 'Tous les coffres enterrés'); this.sauver(); }
        }
        break;
      }
    }
    // étoiles filantes
    if (joue && !salle) { this.cometeT -= dt; if (this.cometeT <= 0) { this.cometeT = COMETE[0] + Math.random() * (COMETE[1] - COMETE[0]); this.lancerComete(); } }
    var cm = this.comete;
    if (cm) { cm.t -= dt; var sm = cm.m.userData.spin; sm.rotation.y = t * 3; sm.position.y = 1 + sin(t * 3) * .2; if (cm.chute > 0) { cm.chute = Math.max(0, cm.chute - dt * 1.4); cm.m.position.y = cm.y + cm.chute * cm.chute * 60; if (cm.chute === 0) { this.eclat(cm.x, cm.y + .5, cm.z, [0xfff2a0, 0xffffff], 40, 8); this.son('explode', 1.8); } }
      if (cm.chute === 0 && hyp(cm.x - p.x, cm.z - p.z) < 1.8 && Math.abs(cm.y - p.y) < 3) { s.etoiles++; this.gagner(VALEUR.etoile, 'piece'); this.son('pickup', 1.4); this.eclat(cm.x, cm.y + 1, cm.z, [0xfff2a0, 0xffffff, 0xffe066], 30, 6); K.toast('🌠 Étoile filante attrapée ! +' + VALEUR.etoile + ' pièces', '#fff2a0', true); if (s.etoiles === 5) this.medaille('av-etoiles', 'Attrapeur d\'étoiles', '🌠', '5 étoiles filantes'); this.finComete(); this.sauver(); }
      else if (cm.t <= 0) { K.toast("🌠 L'étoile filante s'est éteinte... La prochaine sera pour toi !", '#9fd8ff'); this.finComete(); } }

    // dans la Salle aux Mille Pièces
    if (salle) {
      var S = SALLE;
      if (this.pluie > 0) { this.pluie -= dt; if (Math.random() < dt * 14) this.eclat(p.x + (Math.random() - .5) * 14, S.y + 9, p.z - 4 + (Math.random() - .5) * 14, null, 5, 2); }
      for (var a = 0; a < this.tas.length; a++) { var tm = this.tas[a]; if (!tm.visible) continue; if (hyp(tm.position.x - p.x, tm.position.z - p.z) < 1.5 && Math.abs(p.y - S.y) < 2.5) { s.tas.push(a); tm.visible = false; this.gagner(VALEUR.tas, 'tresor'); this.son('coin', .9 + (a % 5) * .08); this.eclat(tm.position.x, S.y + .8, tm.position.z, null, 34, 7); K.toast('🪙 +' + VALEUR.tas + ' pièces ! (' + s.tas.length + ' / ' + this.tas.length + ' tas)', '#ffe066'); if (s.tas.length >= this.tas.length) this.medaille('av-tas', 'Les poches pleines', '🤑', 'Tous les tas de la Salle aux Mille Pièces'); this.sauveT = 2; } }
      for (var b2 = 0; b2 < this.petits.length; b2++) { var cf = this.petits[b2]; if (s.pc.indexOf(b2) >= 0) continue; if (hyp(cf.position.x - p.x, cf.position.z - p.z) < 2.4 && peutParler && g.skyQuests.pressE('ouvrir le coffre 🎁')) { s.pc.push(b2); this.gagner(VALEUR.petitCoffre, 'tresor'); this.son('chest'); this.eclat(cf.position.x, S.y + 1, cf.position.z, null, 40, 7); K.toast('🎁 +' + VALEUR.petitCoffre + ' pièces !', '#ffe066', true); this.sync(); this.sauver(); } }
      if (!s.grand && hyp(this.grand.position.x - p.x, this.grand.position.z - p.z) < 3 && p.y > S.y + 2.5 && peutParler) {
        if (s.q.barbe.stage < 1) g.skyQuests.prompt && g.skyQuests.prompt("🔒 Le Grand Coffre est fermé. Parle d'abord à Barbe-d'Or !");
        else if (g.skyQuests.pressE('ouvrir le GRAND COFFRE 👑')) { s.grand = 1; this.gagner(VALEUR.grandCoffre, 'tresor'); this.son('chest'); this.son('victory'); this.pluie = 6; this.eclat(this.grand.position.x, S.y + 5.5, this.grand.position.z, null, 120, 10); K.popup({ title: 'LE GRAND COFFRE !', text: '👑 +' + VALEUR.grandCoffre + " pièces d'or d'un coup", sub: "Barbe-d'Or est fier de toi", color: '#ffd34d', legendary: true }); this.medaille('av-grand', 'Le Grand Coffre', '👑', "Le coffre de Barbe-d'Or"); this.sync(); this.sauver(); }
      }
      if (p.z > S.z + S.lz - 2.2 && Math.abs(p.x - S.x - .5) < 2 && peutParler && g.skyQuests.pressE("sortir, retour sur l'Île de départ 🚪")) this.sortir();
      if (this.sauveT > 0) { this.sauveT -= dt; if (this.sauveT <= 0) this.sauver(); }
    }
    this.peindreChip();
  };
  P.ramasser = function (c) {
    var s = this.s, K = this.K, sac = c.sorte === 'sac', v = VALEUR[c.sorte], liste = sac ? s.sacs : s.pris;
    liste.push(c.id); if (c.m) c.m.visible = false; this.gagner(v, 'piece'); this.son('coin', sac ? .8 : c.sorte === 'grosse' ? 1 : 1.25);
    this.eclat(c.x, c.y, c.z, null, sac ? 36 : c.sorte === 'grosse' ? 24 : 12, sac ? 7 : 4);
    var n = this.trouvees(), tot = this.total();
    if (sac) K.toast("💰 Un SAC D'OR caché ! +" + v + ' pièces', '#ffe066', true); else if (c.sorte === 'grosse') K.toast('🪙 Une GROSSE pièce cachée ! +' + v + ' (' + n + ' / ' + tot + ')', '#ffe066');
    else if (!(typeof window !== 'undefined' && window.MCArgent) || n <= 3 || n % 5 === 0) K.toast('🪙 Pièce cachée ' + n + ' / ' + tot, '#ffe066');
    if (!sac) { if (n === 10) this.medaille('av-10', 'Chasseur de pièces', '🪙', '10 pièces cachées'); if (n === 50) this.medaille('av-50', "Nez d'or", '👃', '50 pièces cachées'); if (n === tot) this.medaille('av-tout', 'Plus une seule pièce cachée', '🏆', 'Toutes les pièces cachées du monde');
      if (s.q.taupe.stage === 1 && n === BUT_TAUPE) K.toast('⛑️ ' + BUT_TAUPE + ' pièces ! Retourne voir Taupinette', '#ffcf3a', true); }
    else if (s.sacs.length === this.pieces.filter(function (x) { return x.sorte === 'sac'; }).length) this.medaille('av-sacs', 'Tous les sacs d\'or', '💰', 'Les sommets et les toits n\'ont plus de secret');
    this.arrivees(); this.sauveT = 0; this.sauver();
  };
  P.lancerComete = function () {
    var p = this.game.player.pos, K = this.K, y = null, x = 0, z = 0; if (this.comete) return;
    for (var k = 0; k < 10 && y == null; k++) { var a = Math.random() * TAU, d = 22 + Math.random() * 30; x = p.x + cos(a) * d; z = p.z + sin(a) * d; y = this.sol(x, z, p.y + 14, p.y - 16); }
    if (y == null) { this.cometeT = 45; return; }
    var m = mEtoile(K); x = Math.floor(x) + .5; z = Math.floor(z) + .5; m.position.set(x, y + 60, z); this.root.add(m);
    this.comete = { m: m, x: x, y: y, z: z, t: 100, chute: 1 }; this.son('whoosh');
    K.toast('🌠 Une étoile filante tombe tout près ! Cours vers le grand rayon jaune !', '#fff2a0', true);
  };
  P.finComete = function () { var c = this.comete; if (!c) return; this.root.remove(c.m); this.comete = null; };

  Aventures.modeles = { taupe: taupe, pie: pie, fantome: fantome, grenouille: grenouille, chef: chef, porte: porte, marmite: marmite };
  Aventures.reglages = { VALEUR: VALEUR, SALLE: SALLE, CLES: CLES, COMETE: COMETE };
  window.MCAventures = Aventures;
})();
