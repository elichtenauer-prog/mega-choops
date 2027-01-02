/* MEGA CHOOPS - LA GENDARMERIE RODÉO ET LES GROS NOUNOURS (janvier 2027)
   Demande d'Edouard : une gendarmerie française avec des cow-boys qui font du rodéo sur des taureaux, tout doit être absurde dedans,
   et le bâtiment du G.I.G.N. anti-émeute (ici : le Groupe d'Intervention des Gros Nounours). Insignes et uniformes inventés.
   Dehors, une gendarmerie de campagne toute sage. Dedans : une arène, un taureau à l'accueil, un capitaine dans son bain, un bureau au plafond,
   un cactus en cellule. En face, des nounours qui font face à une émeute de poules.
   Lieu : Grandes Terres, à l'ouest de Val-Fleuri, centre (-388, -815), rayon 46. Un camion « panier à salade » y mène depuis Choops-sur-Mer.
   À deux (règle de /jeu-mode-duo) : s.n = l'étape, ne fait qu'augmenter ; s.k = les morceaux d'étape déjà faits ; s.r = niveaux de rodéo réussis ;
   s.best = record (nom que le mode à deux ne partage pas). Ne jamais réordonner ETAPES : s.n est enregistré. Branché par outils/brancher-gendarmerie.py. */
(function () {
  'use strict';
  var OC = window.MCOcean, MT = window.MCTerres; if (!OC || !MT || !OC.tampon) return;
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, bas = Math.floor, rond = Math.round, al = Math.random;
  // ---------- réglages (tout se change ici) ----------
  var REG = {
    X: -388, Z: -815, PLAT: 40, LOIN: 190,                 // le centre, le rayon aplani ; au-delà de LOIN, rien ne tourne et rien n'est dessiné
    ARENE: { x: -403.5, z: -808.5, r: 10 },
    NIVEAUX: [                                             // duree : secondes à tenir ; force : des ruades ; rythme : secondes entre deux ruades
      { id: 'caramel', nom: 'Caramel', duree: 8, force: 1.5, rythme: 1.9 },
      { id: 'tornade', nom: 'Tornade', duree: 10, force: 2.1, rythme: 1.5 },
      { id: 'boum', nom: 'Tonton Boum', duree: 14, force: 2.5, rythme: 1.3 }],
    TIENS: 5.2, AIDE: .86, AIDE_MIN: .5,                   // force des touches gauche / droite ; après chaque chute, c'est un peu plus facile
    LASSO: 8, POULES: 10,
    PIECES: { 2: 120, 4: 150, 6: 180, 8: 200, 10: 400 }, LIBRE: 20
  };
  var LEGER = !!window.MCBasique;   // « Blocs basiques » pour vieux ordis : moitié moins de public, pas de guirlandes, pas de fumée
  var A = REG.ARENE, COUR = { x: -363, z: -810 }, POUL = { x: -368, z: -789.5 }, ENCLOS = { x: -395, z: -785.5 }, GIGN = { x: -369, z: -829 }, BAIN = { x: -390.5, z: -797.2 }, ARRIVEE = [-353.5, 22, -803.5], GARAGE = { x: -350.5, z: -798 }, VILLE = { x: -256.5, z: -194.5 };

  MT.LIEUX.push({ id: 'gendarmerie', nom: 'La Gendarmerie Rodéo', x: REG.X, z: REG.Z, plat: REG.PLAT, h: 22, type: 'gendarmerie' });
  OC.lieu({ id: 'tv-gendarmerie', nom: 'La Gendarmerie Rodéo', x: REG.X, z: REG.Z, plat: 0, tv: 1 });
  if (OC.voyages && OC.voyages.L) OC.voyages.L.push({ id: 'gendarmerie', ico: '🤠', nom: 'La Gendarmerie Rodéo', x: REG.X, z: REG.Z, r: 44, at: ARRIVEE, yaw: PI / 2 });

  // =====================================================================================
  //  1. LES BLOCS : x0..x1 d'ouest en est, la façade est à l'est
  // =====================================================================================
  var BX0 = -420, BX1 = -378, BZ0 = -826, BZ1 = -792;
  OC.tampon({ id: 'gendarmerie', x0: -430, z0: -856, x1: -322, z1: -774, f: function (B) {
    var v = B.v, x, y, z, d, i, bo;
    // le chemin jusqu'à Val-Fleuri, la cour
    for (x = -377; x <= -324; x++) for (z = -805; z <= -803; z++) { y = B.sol(x, z); B.set(x, y - 1, z, v.GRAVEL); B.set(x, y, z, 0); }
    for (x = -377; x <= -352; x++) for (z = -831; z <= -790; z++) { B.set(x, 21, z, hyp(x + 363, z + 810) < 4.5 ? v.MARBLE : hyp(x + 363, z + 810) < 5.5 ? v.BRICK : v.CONCRETE); B.set(x, 22, z, 0); }
    // ---- la gendarmerie : les murs, le sol, le plafond ----
    for (x = BX0; x <= BX1; x++) for (z = BZ0; z <= BZ1; z++) {
      bo = x === BX0 || x === BX1 || z === BZ0 || z === BZ1; var coin = (x === BX0 || x === BX1) && (z === BZ0 || z === BZ1);
      d = hyp(x + .5 - A.x, z + .5 - A.z); B.set(x, 20, z, v.STONE); B.set(x, 21, z, d < A.r ? v.SAND : x > -387 ? ((x + z) & 1 ? v.MARBLE : v.CONCRETE) : v.PLANKS);
      for (y = 22; y < 32; y++) B.set(x, y, z, bo ? (coin || y === 22 ? v.STONE : y === 27 ? v.BRICK : v.MARBLE) : 0);
      B.set(x, 32, z, !bo && x % 5 === 0 && z % 5 === 0 ? v.LAMP : v.PLANKS);
    }
    // le toit de tuiles, comme une vraie maison
    for (z = BZ0 - 1; z <= BZ1 + 1; z++) { var t = bas(min(z - BZ0 + 1, BZ1 + 1 - z) * .42); for (x = BX0 - 1; x <= BX1 + 1; x++) { B.set(x, 33 + t, z, v.ROOF); if (x === BX0 || x === BX1) for (y = 33; y < 33 + t; y++) B.set(x, y, z, v.MARBLE); } }
    // les fenêtres et la grande porte
    for (z = -823; z <= -795; z += 4) for (i = 0; i < 2; i++) { if (abs(z + .5 + 808.5) > 4) { B.set(BX1, 23 + i, z, v.WINDOW); B.set(BX1, 23 + i, z + 1, v.WINDOW); } B.set(BX1, 29 + i, z, v.WINDOW); B.set(BX1, 29 + i, z + 1, v.WINDOW); }
    for (x = -416; x <= -388; x += 5) for (i = 0; i < 3; i++) { B.set(x, 28 + i, BZ0, v.WINDOW); B.set(x + 1, 28 + i, BZ0, v.WINDOW); B.set(x, 28 + i, BZ1, v.WINDOW); B.set(x + 1, 28 + i, BZ1, v.WINDOW); }
    B.boite(BX1, 22, -810, BX1, 25, -807, 0);
    // l'entrée : accueil au milieu, la cellule au nord, le bureau à l'envers au sud
    for (z = BZ0 + 1; z < BZ1; z++) for (y = 22; y < 32; y++) B.set(-387, y, z, y > 21 && y < 27 && z >= -811 && z <= -806 ? 0 : y < 24 ? v.WOOD : v.PLANKS);
    for (x = -386; x < BX1; x++) for (z = BZ0 + 1; z < BZ1; z++) B.set(x, 27, z, x === -382 && z % 4 === 0 ? v.LAMP : v.MARBLE);
    [-817, -800].forEach(function (c) { for (x = -386; x < BX1; x++) for (y = 22; y < 27; y++) B.set(x, y, c, x > -385 && x < -381 && y < 25 ? 0 : v.BRICK); });
    for (x = -386; x < BX1; x++) for (z = -799; z < BZ1; z++) { B.set(x, 27, z, v.PLANKS); B.set(x, 21, z, x === -382 && z === -796 ? v.LAMP : v.MARBLE); }   // ici, le parquet est au plafond et la lampe par terre
    // les gradins, trois marches au nord et au sud
    for (x = -417; x <= -393; x++) for (i = 0; i < 3; i++) { B.boite(x, 22, -825 + i, x, 24 - i, -825 + i, v.PLANKS); if (x < -396) B.boite(x, 22, -793 - i, x, 24 - i, -793 - i, v.PLANKS); }
    // la barrière de l'arène, ouverte à l'est
    for (x = -416; x <= -391; x++) for (z = -821; z <= -796; z++) { d = hyp(x + .5 - A.x, z + .5 - A.z); if (d >= A.r && d < A.r + 1 && !(x > -397 && abs(z + .5 - A.z) < 2.2)) B.set(x, 22, z, v.WOOD); }
    // les ballots de paille où l'on atterrit
    [[-411, -815], [-411, -814], [-410, -815], [-397, -815], [-396, -814], [-411, -802], [-410, -801], [-397, -802], [-398, -801]].forEach(function (q) { B.set(q[0], 22, q[1], v.FARM); });
    // ---- le quartier des Gros Nounours : bleu nuit, toit plat, tour d'entraînement ----
    for (x = -377; x <= -361; x++) for (z = -845; z <= -832; z++) { bo = x === -377 || x === -361 || z === -845 || z === -832; B.set(x, 20, z, v.STONE); B.set(x, 21, z, (x + z) & 1 ? v.CARPET : v.PLANKS); for (y = 22; y < 29; y++) B.set(x, y, z, bo ? (y === 22 || y === 28 ? v.OBSIDIAN : v.IRON) : 0); B.set(x, 29, z, !bo && x % 4 === 0 && z % 4 === 0 ? v.LAMP : v.STONE); if (bo) B.set(x, 30, z, (x + z) & 1 ? v.OBSIDIAN : 0); }
    for (x = -374; x <= -364; x += 5) { B.boite(x, 25, -832, x + 1, 26, -832, v.WINDOW); } for (z = -842; z <= -836; z += 3) { B.set(-377, 25, z, v.WINDOW); B.set(-361, 25, z, v.WINDOW); }
    B.boite(-371, 22, -832, -368, 25, -832, 0);
    // ---- le poulailler et l'enclos des petits veaux ----
    for (x = -373; x <= -364; x++) for (z = -789; z <= -783; z++) { bo = x === -373 || x === -364 || z === -789 || z === -783; B.set(x, 21, z, v.FARM); B.set(x, 22, z, 0); if (bo && !(z === -789 && x >= -370 && x <= -367)) B.set(x, 22, z, v.WOOD); }
    for (x = -371; x <= -366; x++) for (z = -786; z <= -784; z++) { for (y = 22; y < 25; y++) B.set(x, y, z, x === -371 || x === -366 || z === -784 || (z === -786 && y > 23) ? v.PLANKS : 0); B.set(x, 25, z, v.ROOF); }
    for (x = -402; x <= -388; x++) for (z = -789; z <= -780; z++) { bo = x === -402 || x === -388 || z === -789 || z === -780; if (B.sol(x, z) !== 22) continue; B.set(x, 21, z, bo ? v.GRASS : v.DIRT); B.set(x, 22, z, 0); if (bo && !(z === -789 && abs(x + 395) < 3)) B.set(x, 22, z, v.WOOD); }
    // les lampadaires, des cactus dans la cour
    [[-375, -813], [-375, -803], [-354, -808], [-354, -799]].forEach(function (q) { MT.batir.lampe(B, q[0], q[1], 22); });
    [[-355, -824, 3], [-357, -796, 2]].forEach(function (q) { for (i = 0; i < q[2]; i++) B.set(q[0], 22 + i, q[1], v.JLEAVES); });
  } });

  // =====================================================================================
  //  2. LES MODÈLES (l'avant vers -z)
  // =====================================================================================
  var K, O, G, I, T = 0, tel = false, g = {}, gens = {}, cur = -1, act = null, texte = '', rayon = null, moi = -1, B = null, R = null, niveau = 0, chutes = 0, veaux = [], poules = [], M;
  function S() { return M.s; }
  function nk(p, n) { var c = 0; for (var i = 0; i < n; i++) if (S().k[p + i]) c++; return c; }
  function angle(a) { return Math.atan2(sin(a), cos(a)); }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }

  // notre matière à nous : graphismes-aventure.js met de la rouille sur la matière partagée dès qu'un véhicule l'utilise, et nos personnages n'ont pas à rouiller
  var PROPRE = null;
  function propre(r) { r.traverse(function (o) { var q = o.material; if (!o.isMesh || !q || !q.isMeshLambertMaterial || !q.vertexColors || q.map || q.transparent) return; if (!PROPRE) { PROPRE = q.clone(); PROPRE.userData = { mcUsure: 'aucune' }; } o.material = PROPRE;
    var a = o.geometry.attributes.color, t = a && a.array, i; if (!t || o.geometry.userData.doux) return; o.geometry.userData.doux = 1; for (i = 0; i < t.length; i += 3) { var h = max(t[i], t[i + 1], t[i + 2]); if (h > .36) { var k = (.36 + (h - .36) * .34) / h; t[i] *= k; t[i + 1] *= k; t[i + 2] *= k; } } a.needsUpdate = true; }); return r; }   // les blancs et les jaunes sont adoucis : au soleil, ils éblouissaient
  function taureau(o) {   // o : { c: couleur, m: museau, t: taille, noeud, lunettes, fusee, kepi }
    var m = new K.Group(), r = new K.Group(), c = o.c, f = o.f || 0x2a1a12, mu = o.m || 0xe8b090, IV = 0xf4ecd8, L = K.Ln; r.scale.setScalar(o.t || 1); m.add(r);
    L(r, [[.95, .95, 1.1, 0, 1.15, -.35, c], [.86, .8, 1, 0, 1.08, .55, c], [.7, .3, .5, 0, 1.62, -.45, c], [.5, .12, .7, 0, 1.56, .3, 0xb03a2a], [.54, .08, .8, 0, 1.5, .3, 0xffd34d], [.5, .2, .12, 0, 1.68, .62, 0xb03a2a]]);
    var t = [[.62, .6, .6, 0, 0, -.2, c], [.5, .34, .3, 0, -.16, -.58, mu], [.1, .08, .04, -.12, -.12, -.74, f], [.1, .08, .04, .12, -.12, -.74, f], [.22, .05, .05, 0, -.3, -.74, 0xffd34d], [.3, .14, .2, 0, .34, -.2, f], [.3, .14, .16, -.44, .1, -.1, c, 0, 0, .3], [.3, .14, .16, .44, .1, -.1, c, 0, 0, -.3], [.36, .13, .13, -.44, .3, -.22, IV], [.36, .13, .13, .44, .3, -.22, IV], [.12, .34, .12, -.58, .46, -.22, IV], [.12, .34, .12, .58, .46, -.22, IV]];
    [-.17, .17].forEach(function (x) { t.push([.15, .16, .03, x, .08, -.51, 0xffffff], [.07, .09, .03, x, .07, -.53, 0x14101c]); });
    if (o.noeud) t.push([.24, .2, .08, -.16, .46, -.3, 0xff6ab0], [.24, .2, .08, .16, .46, -.3, 0xff6ab0], [.12, .12, .12, 0, .46, -.3, 0xffffff]);
    if (o.lunettes) t.push([.26, .18, .04, -.17, .09, -.55, 0x14101c], [.26, .18, .04, .17, .09, -.55, 0x14101c], [.14, .05, .04, 0, .12, -.55, 0x14101c]);
    if (o.kepi) t.push([.5, .26, .46, 0, .48, -.18, 0x24408a], [.52, .08, .48, 0, .4, -.18, 0xffd34d], [.44, .05, .24, 0, .37, -.5, 0x14101c], [.14, .12, .04, 0, .52, -.42, 0xffffff]);
    if (o.casque) t.push([.68, .3, .64, 0, .36, -.18, 0xffd34d], [.1, .32, .66, 0, .38, -.18, 0xd23b3b]);
    var tete = L(r, t, 0, 1.5, -.95), q = L(r, [[.1, .7, .1, 0, -.35, 0, c], [.18, .24, .18, 0, -.74, 0, f]], 0, 1.4, 1.06), P = [[-.3, -.6], [.3, -.6], [-.28, .8], [.28, .8]].map(function (p) { return L(r, [[.26, .62, .28, 0, -.3, 0, c], [.28, .16, .32, 0, -.62, -.02, f]], p[0], .72, p[1]); }), fl = null;
    if (o.fusee) { L(r, [[.34, .34, 1.1, -.6, 1.4, .5, 0xe8eef6], [.34, .34, 1.1, .6, 1.4, .5, 0xe8eef6], [.36, .36, .16, -.6, 1.4, .2, 0xd23b3b], [.36, .36, .16, .6, 1.4, .2, 0xd23b3b], [.22, .22, .24, -.6, 1.4, -.14, 0xd23b3b], [.22, .22, .24, .6, 1.4, -.14, 0xd23b3b]]); fl = new K.Mesh(new K.Box(1.5, .22, .8), new K.Basic({ color: 0xffa51f, transparent: true, opacity: .85 })); fl.position.set(0, 1.4, 1.4); fl.visible = false; r.add(fl); }
    m.userData = { mcHD: 1, r: r, tete: tete, queue: q, pat: P, flamme: fl, height: 2.3 * (o.t || 1) }; return m;
  }
  var PEAUX = [{ c: 0xb87840, noeud: 1, t: .95 }, { c: 0x2c2a34, m: 0x8a7a80, lunettes: 1, t: 1.08 }, { c: 0xa83a2c, fusee: 1, casque: 1, t: 1.22 }];
  function patte(m, t, v) { var u = m.userData; u.pat[0].rotation.x = u.pat[3].rotation.x = sin(t) * v; u.pat[1].rotation.x = u.pat[2].rotation.x = -sin(t) * v; u.queue.rotation.z = sin(t * .7 + 1) * .5; u.queue.rotation.x = .25; }
  // le chapeau de cow-boy, par-dessus la tête d'un personnage
  function chapeau(m, c, b) { K.Ln(m.userData.head, [[1.08, .07, .86, 0, .6, 0, c], [.1, .16, .8, -.52, .66, 0, c], [.1, .16, .8, .52, .66, 0, c], [.58, .3, .5, 0, .76, 0, c], [.6, .08, .52, 0, .67, 0, b || 0x24408a], [.16, .15, .03, 0, .78, -.26, 0xffd34d]]); return m; }
  function cowboy(o) { var l = { haut: 0x5a8ac8, bas: 0x24305a, ceinture: 0x6a3a1a, foulard: 0xd23b3b }, k; for (k in o) l[k] = o[k]; var m = OC.perso(K, l); return o.sans ? m : chapeau(m, o.chap || 0x8a5c32); }
  function nounours(o) {   // debout, gros ventre, gilet bleu nuit et oreilles rondes
    var m = new K.Group(), r = new K.Group(), c = o.c || 0xb8834a, cl = 0xf0d8a8, N = 0x1c2440, L = K.Ln, e = o.t || 1; r.scale.setScalar(e); m.add(r);
    var j = function (x) { return L(r, [[.34, .44, .36, 0, -.2, 0, c], [.38, .14, .46, 0, -.42, -.06, cl]], x, .5, 0); }, lL = j(-.24), lR = j(.24);
    var corps = L(r, [[1, .9, .76, 0, .98, 0, c], [.7, .6, .06, 0, .9, -.4, cl], [1.04, .5, .8, 0, 1.18, 0, N], [.5, .18, .04, 0, 1.24, -.42, 0xffd34d], [.24, .24, .2, 0, .8, .44, cl]]);
    var b = function (x) { return L(r, [[.28, .56, .3, 0, -.24, 0, c], [.3, .16, .32, 0, -.54, 0, cl]], x, 1.34, 0); }, aL = b(-.64), aR = b(.64);
    var t = [[.84, .7, .66, 0, .34, 0, c], [.4, .28, .14, 0, .2, -.38, cl], [.16, .12, .08, 0, .28, -.47, 0x2a1a12], [.3, .3, .16, -.38, .76, .04, c], [.3, .3, .16, .38, .76, .04, c], [.16, .16, .04, -.38, .76, -.06, 0xff9ac0], [.16, .16, .04, .38, .76, -.06, 0xff9ac0]];
    [-.2, .2].forEach(function (x) { if (o.dort) t.push([.18, .04, .03, x, .4, -.35, 0x14101c]); else t.push([.13, .16, .03, x, .42, -.35, 0x14101c], [.05, .05, .03, x + .03, .46, -.37, 0xffffff]); });
    if (o.casque) t.push([.9, .3, .74, 0, .64, .02, N], [.7, .1, .05, 0, .6, -.38, 0x7fd0ff]); if (o.beret) t.push([.9, .16, .74, .06, .72, 0, 0xb02a3a], [.18, .18, .05, -.2, .74, -.38, 0xffd34d]);
    var h = L(r, t, 0, 1.4, 0); m.userData = { root: r, body: corps, head: h, armL: aL, armR: aR, legL: lL, legR: lR, height: 2.3 * e }; return m;
  }
  function poule(i) {
    var m = new K.Group(), c = [0xffffff, 0xd8843a, 0xf4e0b0, 0x5a4a50][i % 4], R0 = 0xd8303a, J = 0xffb02a, p = {}; K.Ln(m, [[.5, .46, .66, 0, .5, 0, c], [.3, .34, .2, 0, .7, .4, c, -.5], [.3, .46, .3, 0, .86, -.3, c], [.12, .18, .3, 0, 1.16, -.3, R0], [.14, .1, .2, 0, .88, -.52, J], [.1, .14, .06, 0, .76, -.48, R0], [.07, .09, .32, 0, .95, -.3, 0x14101c, 0, PI / 2, 0]]);
    p.a = [-1, 1].map(function (s) { return K.Ln(m, [[.08, .3, .44, 0, -.12, 0, c]], s * .29, .64, .02); }); p.j = [-.13, .13].map(function (x) { return K.Ln(m, [[.06, .28, .06, 0, -.13, 0, J], [.14, .04, .2, 0, -.26, -.05, J]], x, .28, 0); }); m.userData = { p: p }; return m;
  }
  function veau(i) { var m = taureau({ c: [0xf4ecd8, 0xc89058, 0x7a5038, 0xe8d0a8][i], t: .56, noeud: i === 2 }); return m; }
  function camion() {   // le panier à salade : un fourgon de gendarmerie rempli de vraie salade
    var m = new K.Group(), BL = 0x2f5ab0, N = 0x1c1e24, V = 0x26323e, S1 = 0x6ac83a, S2 = 0x9ae05a, c = [[2.1, .8, 4.8, 0, .95, 0, BL], [2.14, .2, 4.84, 0, 1.1, 0, 0xffffff], [2, 1, 1.5, 0, 1.8, -1.3, BL], [1.8, .6, .1, 0, 1.9, -2.08, V], [2.04, .5, .9, 0, 1.9, -1.3, V], [.5, .18, .3, 0, 2.4, -1.3, 0x3a8aff], [2, .16, 4.7, 0, .5, 0, N], [.36, .22, .06, -.7, 1, -2.44, 0xfff6d0], [.36, .22, .06, .7, 1, -2.44, 0xfff6d0], [2.1, .5, .12, 0, 1.6, 2.34, 0xc8a46a], [.12, .5, 2.8, -1, 1.6, .9, 0xc8a46a], [.12, .5, 2.8, 1, 1.6, .9, 0xc8a46a]], i;
    for (i = 0; i < 14; i++) c.push([.62, .5, .62, -.62 + i % 3 * .62, 1.75 + (i * 7 % 5) * .1, -.1 + bas(i / 3) * .55, i % 2 ? S1 : S2, i, i * 2, i * .7]); c.push([.3, .3, .3, .4, 2.3, .6, 0xe03a2a], [.3, .3, .3, -.5, 2.25, 1.4, 0xe03a2a], [.5, .16, .5, 0, 2.3, 1, 0xf4ecd8]);
    [[-1, -1.5], [1, -1.5], [-1, 1.5], [1, 1.5]].forEach(function (q) { c.push([.3, .8, .56, q[0] * .94, .42, q[1], N], [.3, .56, .8, q[0] * .94, .42, q[1], N], [.34, .34, .34, q[0] * .94, .42, q[1], 0xd8dce4]); }); K.Ln(m, c); m.userData.mcHD = 1; return m;
  }
  // toutes les pancartes dans une seule image et un seul dessin : [texte, fond, couleur, x, y, z, largeur, hauteur, cap]
  var PANC = [['GENDARMERIE', '#24408a', '#ffffff', -377.4, 27.6, -808, 11, 1.7, PI / 2], ['RODÉO · LAIT FRAIS · OBJETS PERDUS', '#8a5c32', '#ffe9b8', -377.4, 26.1, -808, 9, .8, PI / 2], ['DÉFENSE DE MEUGLER APRÈS 22 H', '#ffffff', '#c8202a', -386.4, 26, -814, 4.4, .8, PI / 2], ['CELLULE 1 : ATTENTION, IL PIQUE', '#ffe04a', '#2a2230', -383, 25.8, -816.4, 3.6, .7, 0], ['BUREAU NORMAL', '#ffffff', '#24408a', -383, 25.8, -800.6, 3.2, .7, PI],
    ['TIENS BON, COW-BOY !', '#b03a2a', '#ffe9b8', -418.9, 29.4, A.z, 13, 2, PI / 2], ['G.I.G.N.', '#1c2440', '#ffd34d', -369, 27.5, -830.9, 7, 1.6, 0], ['GROUPE D\'INTERVENTION DES GROS NOUNOURS', '#1c2440', '#ffffff', -369, 26.3, -830.9, 9, .7, 0], ['PLUS DE MAÏS !', '#ffffff', '#c8202a'], ['COT COT COLÈRE', '#ffe04a', '#2a2230'], ['NON AUX OMELETTES', '#ffffff', '#24408a'], ['POULAILLER', '#c8553a', '#ffffff', -368.5, 24.5, -786.1, 3.6, .8, PI], ['BAIN DU CAPITAINE : FRAPPER AVANT DE RIRE', '#7fd0ff', '#1c2440', BAIN.x, 26.6, -792.9, 6.4, .9, PI]];
  var tuile = null;
  function atlas() {
    var c = document.createElement('canvas'), n = PANC.length, h = 96; c.width = 1024; c.height = 2048; var q = c.getContext('2d');
    PANC.forEach(function (p, i) { var y = i * h, t = 62; q.fillStyle = p[1]; q.fillRect(0, y, 1024, h); q.strokeStyle = p[2]; q.lineWidth = 6; q.strokeRect(8, y + 7, 1008, h - 14); q.fillStyle = p[2]; q.textAlign = 'center'; q.textBaseline = 'middle'; var r = p[6] ? p[6] / p[7] / (1024 / h) : .32; do { q.font = '900 ' + t + 'px Lilita One, Arial Black, sans-serif'; t -= 2; } while (t > 14 && q.measureText(p[0]).width * r > 960 * min(1, r * 1.0) ); q.save(); q.translate(512, y + h / 2 + 3); q.scale(min(3, 1 / r), 1); var w = q.measureText(p[0]).width, mx = 960 / min(3, 1 / r); if (w > mx) q.scale(mx / w, 1); q.fillText(p[0], 0, 0); q.restore(); });
    var tx = new K.CanvasTex(c); tx.colorSpace = 'srgb'; tuile = new K.Basic({ map: tx, side: 2 }); void n;
  }
  function pancartes(L) {   // L : [[numéro, x, y, z, largeur, hauteur, cap]...] ; regarde vers (sin cap, cos cap)
    var P = [], U = [], X = []; L.forEach(function (q, n) { var c = cos(q[6]), s = sin(q[6]), w = q[4] / 2, h = q[5] / 2, v1 = 1 - q[0] * 96 / 2048, v0 = 1 - (q[0] + 1) * 96 / 2048; [[-w, -h, 0, v0], [w, -h, 1, v0], [w, h, 1, v1], [-w, h, 0, v1]].forEach(function (k) { P.push(q[1] + k[0] * c, q[2] + k[1], q[3] - k[0] * s); U.push(k[2], k[3]); }); X.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4, n * 4 + 2, n * 4 + 3); });
    var e = new K.Geo(); e.setAttribute('position', new K.Attr(P, 3)); e.setAttribute('uv', new K.Attr(U, 2)); e.setIndex(X); e.computeVertexNormals(); return new K.Mesh(e, tuile);
  }

  // =====================================================================================
  //  3. LE DÉCOR
  // =====================================================================================
  function gr(n) { var x = new K.Group(); O.racine.add(x); x.visible = false; g[n] = x; return x; }
  function public_(n) {   // une moitié du public : des gendarmes cow-boys qui sautent, en un seul dessin
    var c = []; for (var i = n; i < 22; i += LEGER ? 4 : 2) { var nord = i < 12, x = nord ? -416 + i * 2.05 : -415.5 + (i - 12) * 1.95, m = i % 3, z = nord ? -824.5 + m : -792.5 - m, y = 25 - m, s = nord ? 1 : -1, H = [0x5a8ac8, 0x5a8ac8, 0xd8a03a, 0x6a9a5a][i % 4], C = [0x8a5c32, 0xf4ecd8, 0x3a2a22][i % 3];
      c.push([.5, .7, .36, x, y + .55, z, H], [.44, .42, .42, x, y + 1.1, z, [0xf2c79a, 0xb87a4a, 0x7a4a2a][i % 3]], [.9, .07, .8, x, y + 1.34, z, C], [.46, .24, .44, x, y + 1.46, z, C], [.15, .6, .15, x - .36, y + 1.1, z, H, 0, 0, .3], [.15, .6, .15, x + .36, y + 1.1, z, H, 0, 0, -.3], [.07, .08, .03, x - .1, y + 1.13, z + s * .22, 0x14101c], [.07, .08, .03, x + .1, y + 1.13, z + s * .22, 0x14101c], [.16, .08, .03, x, y + .98, z + s * .22, 0x8a2a2a]); }
    var m0 = new K.Group(); K.Ln(m0, c); return m0;
  }
  function decor() {
    atlas(); var d = gr('dehors'), i, c, m;
    d.add(pancartes(PANC.map(function (p, i) { return [i].concat(p.slice(3)); }).filter(function (q) { return q.length > 3 && (q[0] < 2 || q[0] === 6 || q[0] === 7 || q[0] === 11); })));
    // la façade : volets, drapeau, grand insigne inventé (une tête de taureau dans une étoile), cornes sur la porte
    c = [[.3, 3.2, .3, -377.2, 24, -811, 0x8a5c32], [.3, 3.2, .3, -377.2, 24, -805.8, 0x8a5c32], [.24, .24, 6, -377, 31.5, -808, 0x8a5c32]]; for (i = -823; i <= -795; i += 4) { [-.45, 2.45].forEach(function (k) { if (abs(i + 808) > 4) c.push([.1, 2, .8, -376.9, 24, i + k, 0x24408a]); c.push([.1, 2, .8, -376.9, 30, i + k, 0x24408a]); }); if (abs(i + 808) > 4) c.push([.4, .3, 2, -376.8, 22.85, i + 1, 0x8a5c32], [.3, .3, .4, -376.8, 23.1, i + .5, 0xff5a7a], [.3, .3, .4, -376.8, 23.1, i + 1.3, 0xffd34d]); }
    c.push([.2, 2.4, 2.4, -377, 31, -808, 0xffd34d], [.2, 2.4, 2.4, -377, 31, -808, 0xffd34d, PI / 4], [.3, 1.5, 1.2, -376.95, 30.8, -808, 0x8a4a2a], [.34, .5, .8, -376.9, 30.3, -808, 0xe8b090], [.3, .24, 1, -376.95, 31.6, -809, 0xf4ecd8], [.3, .24, 1, -376.95, 31.6, -807, 0xf4ecd8], [.3, .7, .24, -376.95, 31.9, -809.5, 0xf4ecd8], [.3, .7, .24, -376.95, 31.9, -806.5, 0xf4ecd8], [.3, .2, .2, -376.9, 31, -808.3, 0x14101c], [.3, .2, .2, -376.9, 31, -807.7, 0x14101c]);
    // l'enduit clair de la façade, puis les plaques bleu nuit des Gros Nounours (par-dessus les blocs, aucun bloc en plus)
    var mur = function (y0, y1, z0, z1) { c.push([.06, y1 - y0, z1 - z0, -376.99, (y0 + y1) / 2, (z0 + z1) / 2, 0xe6c98e]); }, k; mur(25, 26, -825, -810); mur(25, 26, -806, -792); mur(26, 27, -825, -792); mur(28, 29, -825, -792); mur(31, 33, -825, -792);
    for (k = 1; k < 9; k++) { var ec = Math.ceil(k / .42) - 1; if (BZ0 + ec < BZ1 - ec) mur(32 + k, 33 + k, BZ0 + ec, BZ1 - ec + 1); }
    var pl = function (y0, y1, x0, x1) { c.push([x1 - x0, y1 - y0, .06, (x0 + x1) / 2, (y0 + y1) / 2, -830.99, 0x34508c]); }; pl(23, 25, -377, -371); pl(23, 25, -367, -360); pl(27, 28, -377, -360); pl(25, 27, -377, -374); pl(25, 27, -372, -371); pl(25, 27, -367, -364); pl(25, 27, -362, -360);
    c.push([.06, 2, 14, -359.98, 24, -838, 0x34508c], [.06, 2, 14, -359.98, 27, -838, 0x34508c], [.07, .3, 14, -359.97, 24.9, -838, 0xffd34d]);
    c.push([.16, 9, .16, -363, 26.5, -810, 0xd8dce4], [1, 1.2, .05, -362.4, 30.2, -810, 0x2a4a9a], [1, 1.2, .05, -361.4, 30.2, -810, 0xffffff], [1, 1.2, .05, -360.4, 30.2, -810, 0xd23b3b]);
    // la statue de la cour : une botte géante
    c.push([1.5, 2.6, 1.5, -363, 24.3, -814.5, 0x8a5c32], [1.7, .5, 1.7, -363, 25.7, -814.5, 0xffd34d], [1.5, 1.1, 3, -363, 22.9, -813.8, 0x8a5c32], [1.7, .25, 3.2, -363, 22.2, -813.8, 0x3a2412], [.2, .9, .9, -362.2, 24.4, -814.5, 0xffd34d, PI / 4], [2.6, .24, 3.8, -363, 22.06, -813.8, 0xd8dce4]);
    // les Gros Nounours : tête d'ours sur le toit, corde de descente
    c.push([2.6, 2.2, 2, -369, 31.4, -838, 0xb8834a], [1, 1, .6, -370.2, 32.8, -838, 0xb8834a], [1, 1, .6, -367.8, 32.8, -838, 0xb8834a], [1.2, .8, .4, -369, 31, -836.9, 0xf0d8a8], [.5, .36, .3, -369, 31.3, -836.6, 0x2a1a12], [.3, .4, .1, -369.6, 32, -836.95, 0x14101c], [.3, .4, .1, -368.4, 32, -836.95, 0x14101c], [2.8, .5, 2.2, -369, 32.3, -838.2, 0x1c2440], [.06, 5, .06, -363, 27.5, -831.2, 0xf4ecd8]);
    K.Ln(d, c); m = nounours({ casque: 1, t: .9, dort: 1, c: 0xd8a868 }); m.position.set(-363, 27.6, -831.1); m.rotation.order = 'YXZ'; m.rotation.z = PI; m.rotation.y = PI; d.add(m); g.pendu = m;
    g.cam1 = camion(); g.cam1.position.set(GARAGE.x, 22, GARAGE.z); g.cam1.rotation.y = -.5; d.add(g.cam1);
    d = gr('ville'); g.cam2 = camion(); g.cam2.rotation.y = PI / 2; d.add(g.cam2);

    // ---- dedans ----
    d = gr('dedans'); d.add(pancartes(PANC.map(function (p, i) { return [i].concat(p.slice(3)); }).filter(function (q) { return [2, 3, 4, 5, 12].indexOf(q[0]) >= 0; })));
    c = [[3.4, 1.1, .8, -383.2, 22.55, -812.6, 0x8a5c32], [3.6, .12, 1, -383.2, 23.15, -812.6, 0xf4ecd8], [.5, .5, .1, -384.3, 23.5, -812.6, 0x1c1e24, -.2], [.9, .5, .6, -382.2, 23.45, -812.6, 0xffffff], [.9, .04, .6, -382.2, 23.72, -812.6, 0xd8e0ea], [.3, .24, .3, -383.2, 23.3, -812.4, 0xffd34d],
      // le bureau à l'envers : tout est accroché au plafond (y 27)
      [2.2, .14, 1.2, -382.6, 26, -795.6, 0x8a5c32], [.14, 1, .14, -383.6, 26.5, -796.1, 0x6a4020], [.14, 1, .14, -381.6, 26.5, -796.1, 0x6a4020], [.14, 1, .14, -383.6, 26.5, -795.1, 0x6a4020], [.14, 1, .14, -381.6, 26.5, -795.1, 0x6a4020], [.8, .6, .1, -382.9, 25.6, -795.5, 0x1c1e24], [.3, .1, .2, -382.9, 25.9, -795.5, 0x1c1e24], [.7, .14, .7, -382.6, 26.4, -797.2, 0xd23b3b], [.7, .8, .12, -382.6, 26, -797.5, 0xd23b3b], [.12, .6, .12, -382.6, 26.7, -797.2, 0x1c1e24], [1.2, 2, .5, -379.8, 26, -794, 0x6a7a8a], [.6, .5, .6, -385.3, 26.7, -794, 0xc8553a], [.5, .7, .5, -385.3, 26.1, -794, 0x3f9a4a],
      // les barreaux de la cellule, le lit du cactus
      [1.6, .4, 2.4, -379.8, 22.3, -821, 0x8a8c98], [1.6, .14, 2.4, -379.8, 22.56, -821, 0xff9ac0], [.8, .2, .5, -379.8, 22.7, -821.9, 0xffffff]];
    for (i = 0; i < 9; i++) c.push([.1, 5, .1, -385.6 + i * .85, 24.5, -818.6, 0x8a8c98]); c.push([7.4, .14, .14, -382.2, 24.6, -818.6, 0x8a8c98]);
    // le bain du capitaine, sur son estrade
    c.push([5, .3, 4, BAIN.x, 22.15, BAIN.z, 0xb03a2a], [3.4, 1, .24, BAIN.x, 22.9, BAIN.z - .9, 0xffffff], [3.4, 1, .24, BAIN.x, 22.9, BAIN.z + .9, 0xffffff], [.24, 1, 1.8, BAIN.x - 1.7, 22.9, BAIN.z, 0xffffff], [.24, 1, 1.8, BAIN.x + 1.7, 22.9, BAIN.z, 0xffffff], [3.2, .1, 1.7, BAIN.x, 23.2, BAIN.z, 0x7fd0ff], [.12, .9, .12, BAIN.x + 1.7, 23.7, BAIN.z, 0xffd34d], [.5, .12, .12, BAIN.x + 1.5, 24.1, BAIN.z, 0xffd34d]);
    for (i = 0; i < 16; i++) c.push([.45, .4, .45, BAIN.x - 1.3 + (i * 7 % 10) * .28, 23.35 + (i % 3) * .1, BAIN.z - .6 + (i * 3 % 5) * .3, 0xffffff, i, i, 0]); c.push([.3, .24, .4, BAIN.x - 1, 23.65, BAIN.z - .5, 0xffd34d], [.22, .22, .22, BAIN.x - 1, 23.85, BAIN.z - .62, 0xffd34d], [.14, .06, .1, BAIN.x - 1, 23.83, BAIN.z - .78, 0xff8a2a]);
    // le bar à lait, à l'entrée de l'arène : des bouteilles, et une trottinette-cheval garée en double file
    c.push([1, 1.1, 5, -388.6, 22.55, -819, 0x6a3a1a], [1.2, .12, 5.2, -388.6, 23.16, -819, 0xc8a46a]); for (i = 0; i < 6; i++) c.push([.22, .5, .22, -388.6, 23.45, -821 + i * .8, 0xffffff], [.14, .14, .14, -388.6, 23.75, -821 + i * .8, i % 2 ? 0xd23b3b : 0x3a8aff]);
    // les guirlandes de fanions au-dessus de l'arène, et la caisse qui grandit l'adjudant
    if (!LEGER) for (i = 0; i < 4; i++) for (var w = 0; w < 15; w++) { var gx = A.x - 10.5 + w * 1.5, gy = 30.4 - sin(w / 14 * PI) * 1.5, gz = A.z - 9 + i * 6; c.push([.62, .5, .04, gx, gy - .3, gz, [0xe03a3a, 0xffd34d, 0x3a8aff, 0x4ac05a, 0xff7ab0][(w + i) % 5]], [.3, .3, .04, gx, gy - .66, gz, [0xe03a3a, 0xffd34d, 0x3a8aff, 0x4ac05a, 0xff7ab0][(w + i) % 5]], [1.5, .05, .05, gx, gy, gz, 0xf4ecd8]); }
    c.push([1.5, .8, 1.9, -383.2, 22.4, -814.6, 0xc8a46a]);
    K.Ln(d, c);
    // le cactus, en cellule, avec une moustache et des menottes
    m = new K.Group(); K.Ln(m, [[.7, 1.9, .7, 0, .95, 0, 0x3f9a4a], [.5, .34, .4, -.55, 1.1, 0, 0x3f9a4a], [.34, .7, .36, -.72, 1.4, 0, 0x3f9a4a], [.5, .34, .4, .55, .9, 0, 0x3f9a4a], [.34, .7, .36, .72, 1.2, 0, 0x3f9a4a], [.16, .2, .04, -.17, 1.5, -.37, 0xffffff], [.16, .2, .04, .17, 1.5, -.37, 0xffffff], [.08, .1, .04, -.17, 1.48, -.4, 0x14101c], [.08, .1, .04, .17, 1.48, -.4, 0x14101c], [.5, .1, .06, 0, 1.24, -.39, 0x2a1a12], [.34, .2, .34, 0, 2, 0, 0xff6ab0], [.4, .1, .42, -.72, 1.62, 0, 0xd8dce4], [.4, .1, .42, .72, 1.42, 0, 0xd8dce4], [1.1, .05, .05, 0, 1.52, -.44, 0xd8dce4]]); m.userData.height = 2.2;
    gens.cactus = O.pnj({ id: 'gd-cactus', nom: 'Jacky le cactus', ico: '🌵', col: '#2f7a3a', pitch: 1.2, modele: m, x: -383.4, y: 22, z: -821.4, yaw: PI, parler: function (n) { n.dire(suite(n, ['Je suis innocent ! On m\'accuse d\'avoir PIQUÉ quelque chose. Mais moi, je pique TOUT LE MONDE !', 'Le juge m\'a donné trois jours de prison et un verre d\'eau. C\'était trop d\'eau.', 'Tu veux un câlin ? Non ? Personne ne veut jamais.'])); } });
    g.pub = [public_(0), public_(1)]; g.pub.forEach(function (p) { d.add(p); });
    // la boule disco
    m = new K.Mesh(new K.Box(1.2, 1.2, 1.2), new K.Lambert({ color: 0xdfe8ff, emissive: 0x4a5a8a })); var m2 = new K.Mesh(m.geometry, m.material); m2.rotation.set(PI / 4, PI / 4, 0); g.boule = new K.Group(); g.boule.add(m, m2); g.boule.position.set(A.x, 30.6, A.z); d.add(g.boule);
    // les taureaux qui attendent leur tour, contre le mur du fond
    g.box = PEAUX.map(function (p, i) { var t = taureau(p); t.position.set(-416.8, 22, A.z - 5 + i * 5); t.rotation.y = -PI / 2; d.add(t); return t; });
    // le gendarme sur son cheval-balai, qui patrouille autour de l'arène
    m = cowboy({ moustache: 0x3a2412, chap: 0xf4ecd8 }); K.Ln(m, [[.1, .1, 1.7, 0, .72, -.3, 0xc8a46a], [.3, .5, .34, 0, 1, -1.1, 0xf4ecd8, .3], [.24, .26, .4, 0, 1.12, -1.35, 0xf4ecd8], [.1, .4, .3, 0, 1.2, -.96, 0xd23b3b, .3], [.05, .07, .07, -.15, 1.16, -1.3, 0x14101c], [.05, .07, .07, .15, 1.16, -1.3, 0x14101c]]); d.add(m); g.balai = m;
  }
  function suite(n, L) { n.i_ = ((n.i_ == null ? -1 : n.i_) + 1) % L.length; return L[n.i_]; }

  // =====================================================================================
  //  4. LES PERSONNAGES
  // =====================================================================================
  function marque(qui) { return function () { var e = ETAPES[S().n]; return e && e.a === qui ? (S().n ? '?' : '!') : null; }; }
  function parler(qui, L) {
    return function (n) {
      var c = S().n, e = ETAPES[c]; if (e && e.a === qui) { n.dire(e.dit, max(7, e.dit.length * .06)); O.son('gate'); finir(c); if (e.fin) e.fin(); return; }
      if (e && e.chef === qui) { n.dire(e.indice); return; } n.dire(suite(n, L));
    };
  }
  function creerGens() {
    var m = taureau({ c: 0x8a5a38, kepi: 1, t: .9 });
    gens.meuglard = O.pnj({ id: 'gd-meuglard', nom: 'Adjudant Meuglard', ico: '🐂', col: '#24408a', pitch: .45, modele: m, x: -383.2, y: 22.8, z: -814.6, yaw: PI, marque: marque('meuglard'), parler: parler('meuglard', ['Meuh. Numéro 4 812 ? Non ? Alors attends ton tour. Tu es tout seul ? Attends quand même.', 'J\'ai mangé ta plainte. Elle était au fromage.', 'Ici, c\'est une gendarmerie SÉRIEUSE. Meuh.', 'Pour faire pipi, c\'est le formulaire 12. Pour tirer la chasse, c\'est le 13.']) });
    m = cowboy({ moustache: 0x6a3a1a, cheveux: 0x6a3a1a, haut: 0xf2c79a, ceinture: 0xf2c79a, foulard: 0xd23b3b, chap: 0x3a2a22 }); m.userData.root.scale.setScalar(1.15);
    gens.santiag = O.pnj({ id: 'gd-santiag', nom: 'Capitaine Santiag', ico: '🤠', col: '#8a4a1a', pitch: .75, modele: m, x: BAIN.x + .3, y: 22.35, z: BAIN.z, yaw: 0, marque: marque('santiag'), parler: parler('santiag', ['Je ne sors jamais de mon bain. Un chef propre est un bon chef !', 'Mon canard s\'appelle Lieutenant. Salue-le, il est plus haut gradé que toi.', 'Monte sur un taureau quand tu veux ! Le Lieutenant Canard prend les paris.']) });
    // le brigadier qui marche au plafond : un groupe posé par terre, le bonhomme accroché 5 m plus haut, tête en bas
    var p = new K.Group(); m = cowboy({ sans: 1, cheveux: 0xe8752a, lunettes: 1 }); m.rotation.z = PI; m.position.y = 4.95; p.add(m); p.userData.height = 2.3; g.plafond = m;
    gens.plafond = O.pnj({ id: 'gd-plafond', nom: 'Brigadier Plafond', ico: '🙃', col: '#3a7ac8', pitch: 1.3, modele: p, x: -384.4, y: 22, z: -796.6, yaw: PI, parler: function (n) { n.dire(suite(n, ['Pourquoi tu marches au plafond, toi ? Descends, c\'est dangereux !', 'J\'ai perdu mon stylo. Il est tombé... en haut. Enfin, en bas. Chez toi, quoi.', 'Mon café refuse de rester dans ma tasse. J\'ai ouvert une enquête.'])); } });
    gens.lulu = O.pnj({ id: 'gd-lulu', nom: 'Gendarme Lulu', ico: '👩‍🌾', col: '#b03a2a', pitch: 1.4, modele: cowboy({ cheveux: 0x3a2412, couettes: 1, chap: 0xf4ecd8 }), x: -391.5, y: 22, z: -811.6, yaw: -PI / 2, parler: function (n) { n.dire(suite(n, ['Le secret du rodéo : si le taureau penche à DROITE, appuie à GAUCHE. Et garde la bouche fermée, à cause des mouches.', 'Quand tu es bien droit, lève ton chapeau avec Espace. Le public adore ça !', 'Pour changer de taureau, va voir les boxes, au fond de l\'arène.'].map(mots))); } });
    gens.colonel = O.pnj({ id: 'gd-colonel', nom: 'Colonel Papouille', ico: '🧸', col: '#1c2440', pitch: .5, modele: nounours({ beret: 1, t: 1.2 }), x: GIGN.x + .5, y: 22, z: -836.5, yaw: PI, marque: marque('colonel'), parler: parler('colonel', ['Chez les Gros Nounours, l\'entraînement est très dur : 50 câlins par jour. Sans tricher.', 'L\'agent Ronron dort suspendu à sa corde. Il dit que c\'est pour surprendre l\'ennemi.', 'Notre devise : « On ne cogne pas, on papouille. »']) });
    gens.apres1 = O.pnj({ id: 'gd-apres1', nom: 'Agent Mimolette', ico: '🧸', col: '#1c2440', pitch: .8, modele: nounours({ casque: 1, c: 0x8a5a3a }), x: -372.6, y: 22, z: -830.4, yaw: -PI / 2, parler: function (n) { n.dire('Après vous ! Non, après VOUS ! On est bloqués devant cette porte depuis mardi.'); } });
    gens.apres2 = O.pnj({ id: 'gd-apres2', nom: 'Agent Cachou', ico: '🧸', col: '#1c2440', pitch: .95, modele: nounours({ casque: 1, c: 0xe0c090 }), x: -365.8, y: 22, z: -830.4, yaw: PI / 2, parler: function (n) { n.dire('Je vous en prie, passez d\'abord ! La politesse, c\'est notre arme secrète.'); } });
  }
  function mots(t) { return tel ? t.replace('avec Espace', 'avec le bouton Chapeau').replace(/<b>Espace<\/b>/, '<b>Chapeau</b>') : t; }

  // =====================================================================================
  //  5. LE RODÉO. Le taureau est un véhicule du jeu : même bouton E, même mode Duo.
  //     bal = l'équilibre, de -1 (à gauche) à 1 (à droite). Chaque ruade pousse d'un côté, on appuie de l'autre.
  // =====================================================================================
  var pose = { mode: 'couche', haut: .84, bal: 0, leve: 0, saut: 0 };
  function attitude(P, t) {   // l'attitude du cavalier (heros-mouvements.js) : une main sur la selle, l'autre en l'air
    var b = pose.bal, s = pose.saut, w = sin(t * 9) * .25; P('bassin', -.1, 0, 0); P('ventre', -.05 + s * .35, 0, -b * .35); P('torse', .05 + s * .3, 0, -b * .35); P('cou', -.05 - s * .2, 0, b * .2); P('tete', -.05 - s * .2, 0, b * .3);
    P('cuisseG', 1.15, 0, -.62); P('tibiaG', -1.25, 0, .25); P('piedG', .2, 0, 0); P('cuisseD', 1.15, 0, .62); P('tibiaD', -1.25, 0, -.25); P('piedD', .2, 0, 0);
    P('brasG', .75, 0, -.12); P('avG', .5, 0, 0); P('brasD', .1, 0, pose.leve > 0 ? 2.75 : 2.2 + w - b * .5); P('avD', .3 + w, 0, 0);
  }
  function creerTaureau() {
    B = new OC.Bateau(O, { kind: 'rodeo', nom: 'le taureau', modele: new K.Group(), x: A.x, z: A.z, yaw: -PI / 2, long: 2.4, large: 1, rayon: 1.2, enterR: 2.9, exitOff: 2, siege: { x: 0, y: .82, z: .3 }, boutons: [null, 'Chapeau', null, null] });
    B.marin = false; B.surf = { attitude: attitude, pose: pose }; B.spawn = { x: A.x, y: 22, z: A.z, yaw: -PI / 2 }; B.reset = function () { arreter(); B.pos.set(A.x, 22, A.z); B.yaw = -PI / 2; B.vel.set(0, 0, 0); B._snap = true; placer(0, 0, 0); }; B.update = conduire; B.camera = camera; G.vehicles.list.push(B); habiller(0); B.reset();
  }
  function habiller(i) { niveau = i; if (B.coul === i) return; B.coul = i; if (B.peau) { B.model.remove(B.peau); B.peau.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); } B.peau = propre(taureau(PEAUX[i])); B.peau.userData.mcHD = 1; B.model.add(B.peau); B.model.userData.mcHD = 1; B.name = REG.NIVEAUX[i].nom; K.sieges.rodeo.y = 1.76 * PEAUX[i].t + .02; K.sieges.rodeo.z = .3 * PEAUX[i].t; B.siegeY = K.sieges.rodeo.y; }
  function placer(y, tilt, roll) {
    var m = B.model; B.tilt = tilt; B.roll = roll; m.position.set(B.pos.x, B.pos.y + y, B.pos.z); m.rotation.set(tilt, B.yaw, roll, 'YXZ');
    if (!B._p0) { B._p0 = m.position.clone(); B._p1 = m.position.clone(); B._q0 = m.quaternion.clone(); B._q1 = m.quaternion.clone(); } B._p0.copy(B._p1); B._q0.copy(B._q1); B._p1.copy(m.position); B._q1.copy(m.quaternion); if (B._snap) { B._p0.copy(B._p1); B._q0.copy(B._q1); B._snap = false; }
  }
  function arreter() { R = null; pose.bal = pose.saut = pose.leve = 0; jauge(false); if (B && B.peau && B.peau.userData.flamme) B.peau.userData.flamme.visible = false; }
  function commencer() {
    var N = REG.NIVEAUX[niveau]; R = { N: N, t: -2.2, bal: 0, v: 0, dir: 0, tr: 0, ph: 0, pts: 0, chap: 0, haut: 0, f: max(REG.AIDE_MIN, Math.pow(REG.AIDE, chutes)) }; B._camD = null; B.cI = 0;
    O.son('alarm', { vol: .3, pitch: 1.5 }); O.toast('🐂 ' + N.nom + ' gratte le sol... Accroche-toi !', '#ffe9a8', true);
  }
  function conduire(dt, inp, conduit) {
    dt = min(dt, .05); if (!conduit && B.dedans) { B.dedans = false; if (R) { arreter(); O.toast('🐂 Tu es descendu en marche. Le public fait « oooh ».', '#ffd0a0'); } B.pos.set(A.x, 22, A.z); }
    if (!M.pres) return; var u = B.peau.userData;
    if (!conduit) {
      var am = G.duo && G.duo.etat && G.duo.etat().ami; if (am && am.visible && am.veh && am.veh === B.duoNom) { patte(B.peau, T * 14, .8); return; }   // à deux : c'est l'ami qui chevauche
      B.pos.y = 22; placer(0, 0, 0); patte(B.peau, T * 2, .05); u.tete.rotation.x = sin(T * 1.3) * .12; u.tete.rotation.z = sin(T * .9) * .08; return;
    }
    if (!B.dedans) { B.dedans = true; commencer(); }
    if (!R || I.mode !== 'playing') return; var N = R.N, tr = (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0) - (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0); if (inp.stick && abs(inp.stick.x) > .18) tr = inp.stick.x;
    R.t += dt; R.ph += dt; var go = R.t > 0, e = go ? min(1, .55 + R.t / N.duree * .45) : 0;
    if (go) {
      // une ruade : on change de côté, et la flèche prévient un peu avant
      R.tr -= dt; if (R.tr <= 0) { R.tr = N.rythme * (.8 + al() * .5); R.dir = R.dir ? (al() < .72 ? -R.dir : R.dir) : al() < .5 ? -1 : 1; if (al() < .35) O.son('villager', { pitch: .4, vol: .5 }); }
      var f = N.force * R.f * e, pousse = R.dir * f * (.55 + .45 * sin(R.ph * 7));
      R.v += (pousse + R.bal * 1.1 * R.f + tr * REG.TIENS) * dt; R.v *= Math.exp(-dt * 1.7); R.bal += R.v * dt; R.pts += dt * (abs(R.bal) < .35 ? 14 : 8);
      R.chap -= dt; if (inp.hit('Space') && R.chap <= 0) { R.chap = 1.4; if (abs(R.bal) < .4) { R.pts += 25; pose.leve = .7; O.son('coin', { pitch: 1.3 }); O.eclat(B.pos.x, B.pos.y + 4, B.pos.z, [0xffd34d, 0xffffff], 12); O.toast('🤠 Coup de chapeau ! +25', '#ffe9a8'); } else { R.v += Math.sign(R.bal) * .8; O.toast('😬 Pas quand tu penches !', '#ffd0a0'); } }
    }
    pose.leve = max(0, pose.leve - dt); var s = sin(R.ph * 7.2), j = go ? max(0, s) * (.75 + .3 * niveau) * e : 0, ti = go ? -cos(R.ph * 7.2) * .38 * e : 0;
    // Tonton Boum allume ses fusées au milieu du tour
    if (N.id === 'boum') { var vo = go && R.t > 4 && R.t < 10.5; R.haut += ((vo ? 3.6 : 0) - R.haut) * min(1, dt * 1.6); u.flamme.visible = vo && (bas(T * 20) % 3 > 0); if (vo && !R.boum) { R.boum = 1; O.son('explode', { vol: .5 }); O.toast('🚀 TONTON BOUM DÉCOLLE !', '#ffb04a', true); } if (vo && al() < dt * 20 && !LEGER && G.effects.puff) G.effects.puff(new K.V3(B.pos.x, B.pos.y + R.haut + .6, B.pos.z), { n: 1, color: 0xf0e8e0, size: .6, grow: 1.6, life: .8, rise: -1, spread: .8, alpha: .5 }); }
    // il tourne en rond dans l'arène
    if (go) { B.yaw += (.9 + .5 * niveau) * R.dir * dt * e; var fx = -sin(B.yaw), fz = -cos(B.yaw), vt = 2.6 + niveau * .7; B.pos.x += fx * vt * dt; B.pos.z += fz * vt * dt; var dx = B.pos.x - A.x, dz = B.pos.z - A.z, d = hyp(dx, dz); if (d > A.r - 4.2) { B.pos.x = A.x + dx / d * (A.r - 4.2); B.pos.z = A.z + dz / d * (A.r - 4.2); } }
    placer(j + R.haut, ti, -R.bal * .6); patte(B.peau, R.ph * 7.2 * (go ? 1 : 1.6), go ? .9 : .25); u.tete.rotation.x = go ? ti * -.9 : .5; u.tete.rotation.z = R.bal * .4; B.vel.set(0, 0, 0);
    pose.bal = R.bal; pose.saut = go ? -ti * 1.6 : 0; if (go && j < .05 && al() < dt * 14 && !LEGER && G.effects.puff && R.haut < .5) G.effects.puff(new K.V3(B.pos.x + al() - .5, 22.2, B.pos.z + al() - .5), { n: 1, color: 0xe0cc90, size: .5, grow: 1.4, life: .7, rise: .5, spread: .8, alpha: .55 });
    jauge(true); if (go && abs(R.bal) >= 1) tomber(); else if (R.t >= N.duree) gagner();
  }
  function sortirA(x, z, vx, vy, vz) { var p = G.player; G.later(0, function () { B.dedans = false; if (p.vehicle === B) G.vehicles.exit(true); p.pos.set(x, 23.2, z); p.vel.set(vx, vy, vz); B.pos.set(A.x, 22, A.z); B.yaw = -PI / 2; B._snap = true; }); }
  var CHUTE = ['Atterrissage dans la paille : 10 sur 10 !', 'Tu as volé comme une crêpe !', 'Le taureau s\'excuse. Un peu.', 'Même le canard a fermé les yeux.', 'Presque ! Tes fesses diront que non.'];
  function tomber() {
    var s = Math.sign(R.bal), a = B.yaw, x = B.pos.x + cos(a) * s * 1.4, z = B.pos.z - sin(a) * s * 1.4, t = R.t, r = record(); chutes++; O.son('jump', { pitch: .6 }); O.eclat(x, 23.5, z, [0xffe04a, 0xffffff, 0xe0cc90], 30); G.effects.addShake(.25); arreter(); sortirA(x, z, cos(a) * s * 6, 8, -sin(a) * s * 6);
    O.toast('🤸 ' + CHUTE[bas(al() * CHUTE.length)] + ' (' + t.toFixed(1) + ' s' + r + ')', '#ffd0a0', true); O.sauver();
  }
  function record() { var p = rond(R.pts), n = p > S().best; if (n) S().best = p; return ' · ' + p + ' points' + (n ? ', RECORD !' : ''); }
  function gagner() {
    var i = niveau, N = R.N, r = record(), e = ETAPES[S().n], n = S().n, neuf = S().r < i + 1; if (neuf) S().r = i + 1; chutes = 0; O.eclat(B.pos.x, B.pos.y + 3, B.pos.z, [0xffd34d, 0xff5a7a, 0x5ab0ff, 0xffffff, 0x7ad04a], 110); O.son('victory'); arreter(); sortirA(A.x + 3.4, A.z, 1, 3, 0);
    if (e && e.rodeo === i) { finir(n); O.bravo({ title: i === 2 ? 'TONTON BOUM EST DOMPTÉ !' : N.nom.toUpperCase() + ' EST DOMPTÉ !', text: '🐂 ' + ['Tu as tenu 8 secondes sans perdre ton pantalon', 'Ses lunettes de soleil sont tombées. Il est gêné.', 'Tu as fait du rodéo DANS LES AIRS'][i] + r, sub: i === 2 ? 'Va voir le capitaine, dans son bain' : 'Retourne voir le capitaine', color: '#ffd34d' }, REG.PIECES[n], 'quete'); }
    else O.toast('🏆 ' + N.nom + ' est dompté !' + r + ' ' + O.payer(REG.LIBRE, 'quete'), '#ffe9a8', true); O.sauver();
  }
  // la caméra : sur le côté du taureau, elle tourne doucement ; jamais dans un mur
  var c1, c2;
  function camera(cam, dt) {
    var m = B.model.position, t = R ? R.t : 0, h = R ? R.haut : 0, ax = A.x - m.x, az = A.z - m.z, M0 = K.reglages.sensitivity, inp = G.input; B.camYaw -= (inp.mouse.dx || 0) * M0; var a = PI / 2 + .35 * sin(t * .4) + B.camYaw; void ax; void az;
    c1.set(borne(m.x + sin(a) * 7, -417.5, -388.5), 24.9 + h * .8, borne(m.z + cos(a) * 7, -820.5, -796.5)); c2.set(m.x, B.pos.y + 2 + h, m.z); if (!B.cI) { cam.position.copy(c1); B.cI = 1; B.vis = c2.clone(); } cam.position.lerp(c1, min(1, dt * 4)); B.vis.lerp(c2, min(1, dt * 7)); cam.up.set(0, 1, 0); cam.fov += (66 - cam.fov) * min(1, dt * 3); cam.updateProjectionMatrix(); cam.lookAt(B.vis); B.camPos.copy(cam.position); B.camDir.copy(B.vis).sub(cam.position).normalize();
  }
  var el = null, aig, tps, fle;
  function jauge(oui) {
    if (!oui) { if (el) el.style.display = 'none'; return; }
    if (!el) {
      var st = document.createElement('style'); st.textContent = '#gd-j{position:fixed;left:50%;top:17%;transform:translateX(-50%);z-index:31;pointer-events:none;width:min(46vw,420px);text-align:center;font:800 20px var(--text,system-ui);color:#fff;text-shadow:0 2px 3px #000}#gd-j div{position:relative;height:26px;margin-top:6px;border:3px solid #fff;border-radius:16px;background:linear-gradient(90deg,#e0362a,#ffb02a 22%,#5ad04a 38%,#5ad04a 62%,#ffb02a 78%,#e0362a)}#gd-j i{position:absolute;top:-8px;width:10px;height:36px;margin-left:-5px;border-radius:5px;background:#fff;box-shadow:0 0 0 3px #1c2440}#gd-j b{display:block;min-height:1.3em;font-size:26px;color:#ffe04a}.touch #gd-j{top:20%;font-size:15px}.touch #gd-j b{font-size:20px}.touch #gd-j div{height:18px}.touch #gd-j i{height:28px}#oc-info .gd-i{display:block;white-space:normal;text-align:center;width:max-content;max-width:min(36vw,460px);font-size:.85em;line-height:1.25;letter-spacing:.3px}'; document.head.appendChild(st);
      el = document.createElement('section'); el.id = 'gd-j'; el.innerHTML = '<span></span><div><i></i></div><b></b>'; document.body.appendChild(el); tps = el.children[0]; aig = el.querySelector('i'); fle = el.children[2];
    }
    el.style.display = ''; aig.style.left = (50 + borne(R.bal, -1, 1) * 48) + '%'; var t = R.t < 0 ? 'Prêt ? ' + Math.ceil(-R.t) : '⏱️ ' + max(0, R.N.duree - R.t).toFixed(1) + ' s · ' + rond(R.pts) + ' points'; if (tps.textContent !== t) tps.textContent = t;
    var f = R.t < 0 ? 'Garde l\'aiguille dans le vert' : R.bal > .3 ? '⬅️ À GAUCHE !' : R.bal < -.3 ? 'À DROITE ! ➡️' : R.chap <= 0 ? mots(tel ? '🤠 Chapeau !' : '🤠 Espace : chapeau !') : ''; if (fle.textContent !== f) fle.textContent = f;
  }

  // =====================================================================================
  //  6. LES ÉTAPES DE L'HISTOIRE
  //     { a: à qui parler, dit } ou { rodeo: niveau } ou { txt, but, debut, pas } ; chef + indice : ce que rappelle le personnage
  // =====================================================================================
  function finir(n) { if (S().n !== n) return; S().n = n + 1; moi = n + 1; O.sync(); O.sauver(); }
  function arene() { return { x: A.x, y: 22, z: A.z }; }
  function rodeo(i, txt, ind) { return { rodeo: i, chef: 'santiag', indice: ind, txt: txt, but: arene, duo: ['monte sur le taureau', 'encourage ton ami'] }; }
  var ETAPES = [
    { a: 'meuglard', dit: 'Meuh. Bienvenue à la gendarmerie. Ici, tout est normal. Tu viens pour le poste de gendarme cow-boy ? Parfait. Remplis ce formulaire. Ah non, je viens de le manger. Va voir le Capitaine Santiag, dans l\'arène : il est dans son bain.' },
    { a: 'santiag', dit: 'Ferme la porte, ça fait des courants d\'air ! Chez nous, pas de voitures : on arrête les bandits à dos de TAUREAU. Montre-moi ce que tu vaux : tiens 8 secondes sur Caramel. Elle est très gentille. Sauf quand on s\'assoit dessus.' },
    rodeo(0, 'Monte sur <b>Caramel</b>, au milieu de l\'arène, et tiens <b>8 secondes</b>', 'Caramel t\'attend au milieu de l\'arène. Si elle penche à droite, appuie à gauche !'),
    { a: 'santiag', dit: 'Huit secondes ! Moi, j\'ai tenu deux secondes, et c\'était sur une chaise. Mission : nos 4 petits veaux se sont échappés pendant la sieste. Attrape-les au LASSO, puis ramène-les à l\'enclos, dehors, sur le côté de la gendarmerie.' },
    { chef: 'santiag', indice: 'Cherche les petits veaux dans les prés, autour de la gendarmerie. Approche, lance le lasso, puis emmène-les à l\'enclos.', txt: '', duo: ['cherche les veaux au nord', 'cherche les veaux au sud'], debut: veauxDebut, pas: veauxPas,
      but: function () { var suit = veaux.some(function (v) { return v.suit; }), b = null, d = 1e9; if (suit && !veaux.some(function (v) { return !v.suit && !v.la && O.dist(v.x, v.z) < 24; })) return { x: ENCLOS.x, y: 22, z: ENCLOS.z }; veaux.forEach(function (v) { if (v.suit || v.la) return; var q = O.dist(v.x, v.z); if (q < d) { d = q; b = v; } }); return b || { x: ENCLOS.x, y: 22, z: ENCLOS.z }; },
      dit2: function () { var s = veaux.filter(function (v) { return v.suit; }).length; return 'Veaux dans l\'enclos : <b>' + nk('v', 4) + ' / 4</b>' + (s ? '<br>🪢 ' + s + ' au bout du lasso : emmène-' + (s > 1 ? 'les' : 'le') + ' à l\'<b>enclos</b>' : '<br>Approche d\'un veau et lance le lasso'); } },
    { a: 'santiag', dit: 'Mes bébés ! Bon. Maintenant, du sérieux : voici TORNADE. Il porte des lunettes de soleil à l\'intérieur, donc il est dangereux. Tiens 10 secondes, et tu auras une vraie étoile de gendarme cow-boy !' },
    rodeo(1, 'Monte sur <b>Tornade</b> et tiens <b>10 secondes</b>', 'Tornade t\'attend dans l\'arène. Il change vite de côté : petites touches, pas grands coups !'),
    { a: 'colonel', dit: 'Alerte maximale ! Les POULES font une ÉMEUTE dans la cour. Elles veulent plus de maïs et elles lancent des œufs ! Nous, les Gros Nounours, on ne se bat pas : on pousse doucement. Prends le Méga-Matelas, derrière moi, et fais-les rentrer au poulailler.' },
    { chef: 'colonel', indice: 'Prends le Méga-Matelas au fond de la salle. Ensuite, place-toi DERRIÈRE les poules et avance : elles fuient devant toi.', txt: '', duo: ['pousse les poules', 'bloque le passage de l\'autre côté'], debut: poulesDebut, pas: poulesPas,
      but: function () { return !S().k.m ? { x: GIGN.x + 4, y: 22, z: -842.6 } : { x: POUL.x, y: 22, z: POUL.z }; }, dit2: function () { return !S().k.m ? 'Prends le <b>Méga-Matelas</b> chez les Gros Nounours' : '🐔 Pousse les poules vers le <b>poulailler</b> : ' + nk('p', REG.POULES) + ' / ' + REG.POULES; } },
    { a: 'colonel', dit: 'L\'émeute est finie ! Les poules ont tout avoué : leur maïs, c\'est TONTON BOUM qui l\'a mangé. Tout le maïs. Plus deux fusées. Personne n\'a jamais tenu sur son dos. File à l\'arène, et que la papouille soit avec toi.' },
    rodeo(2, 'Dernier défi : tiens <b>14 secondes</b> sur <b>Tonton Boum</b>', 'Tonton Boum est dans l\'arène. Quand il décolle, ne panique pas : c\'est pareil, mais plus haut.'),
    { a: 'santiag', dit: 'DANS LES AIRS ! J\'en ai lâché mon savon ! Tonton Boum promet de rendre le maïs, dès qu\'il ressortira. Au nom de la loi, du lait et des taureaux, je te nomme SHÉRIF DE LA GENDARMERIE. Le Lieutenant Canard te salue.', fin: function () { O.bravo({ title: 'SHÉRIF DE LA GENDARMERIE !', text: '⭐ Les taureaux, les poules et les nounours te saluent', sub: 'Reviens battre ton record de rodéo quand tu veux', color: '#ffd34d' }, 0); O.medaille('gd-sherif', 'Shérif de la gendarmerie', '🤠', 'Dompter Caramel, Tornade et Tonton Boum'); } }
  ];
  function vise(q) { if (!rayon) { rayon = K.beam(0xffb04a, 30, .5); O.racine.add(rayon); } rayon.visible = !!q; if (q) { rayon.position.x = q.x; rayon.position.z = q.z; rayon.position.y = (q.y || 22) + 15; } }
  function sol(x, z, y) { var t = O.W.topAt(bas(x), bas(z), bas(y) + 2, max(0, bas(y) - 6)); return t > 0 ? t + 1 : y; }
  function oter(m) { if (m.parent) m.parent.remove(m); m.traverse(function (o) { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }

  // ---- les 4 petits veaux : au lasso, puis à la queue leu leu
  var PRES = [[-352, -846], [-426, -842], [-420, -782], [-346, -784]];
  function dansEnclos(i) { return { x: -399.5 + i * 3, z: -783 }; }
  function veauxDebut(a) { veaux = PRES.map(function (q, i) { var m = propre(veau(i)), la = !!S().k['v' + i], d = dansEnclos(i); O.racine.add(m); return { i: i, m: m, x: la ? d.x : q[0], z: la ? d.z : q[1], x0: q[0], z0: q[1], y: la ? 22 : MT.sol(q[0], q[1]), yaw: al() * 6, la: la, suit: false, peur: 0, t: al() * 3, ph: 0 }; }); a.corde = new K.Mesh(new K.Box(.07, .07, 1), new K.Basic({ color: 0xe8c88a })); a.corde.visible = false; O.racine.add(a.corde); a.file = []; }
  function veauxPas(a, dt) {
    var p = G.player.pos, n = cur; dt = min(dt, .05); a.file = a.file.filter(function (v) { return v.suit; });
    veaux.forEach(function (v) {
      var la = !!S().k['v' + v.i], d, c, l, vit = 0, bx = v.x, bz = v.z; if (la && !v.la) { v.la = true; v.suit = false; O.eclat(v.x, v.y + 1, v.z, [0xffffff, 0xff9ac0, 0xffd34d], 24); }
      d = O.dist(v.x, v.z); v.t -= dt;
      if (v.la) { c = dansEnclos(v.i); bx = c.x; bz = c.z; vit = 4; }
      else if (v.suit) { var k = a.file.indexOf(v), q = k > 0 ? a.file[k - 1] : p; l = hyp(q.x - v.x, q.z - v.z); if (l > 2.2) { bx = q.x; bz = q.z; vit = min(12, 3 + l * 1.6); } if (d > 45) { v.suit = false; v.peur = 0; O.toast('🪢 Oh non, le lasso a lâché !', '#ffd0a0'); } if (hyp(v.x - ENCLOS.x, v.z - ENCLOS.z) < 7.5) { S().k['v' + v.i] = 1; O.son('villager', { pitch: 1.5 }); O.toast('🐮 Un veau est rentré ! ' + nk('v', 4) + ' / 4', '#c8ff9a', true); O.sauver(); } }
      else {
        if (d < 6 && v.peur <= 0) { v.peur = 1.6; v.a = Math.atan2(v.x - p.x, v.z - p.z) + (al() - .5) * 1.6; if (hyp(v.x - v.x0, v.z - v.z0) > 9) v.a = Math.atan2(v.x0 - v.x, v.z0 - v.z); } if (v.peur > 0) v.peur -= dt; if (v.peur > .3) { bx = v.x + sin(v.a) * 4; bz = v.z + cos(v.a) * 4; vit = 5; } else if (v.t < 0) { v.t = 2 + al() * 4; v.bx = v.x0 + al() * 6 - 3; v.bz = v.z0 + al() * 6 - 3; } else if (v.t < 1.6 && v.bx != null) { bx = v.bx; bz = v.bz; vit = 1.2; }
        if (d < REG.LASSO && !G.player.vehicle && O.pressE('lancer le lasso 🪢')) { v.suit = true; a.file.push(v); O.son('jump', { pitch: 1.4 }); O.eclat(v.x, v.y + 1, v.z, [0xe8c88a, 0xffffff], 16); O.toast('🪢 Attrapé ! Il te suit partout maintenant', '#ffe9a8', true); }
      }
      var ax = bx - v.x, az = bz - v.z; l = hyp(ax, az); var bouge = vit && l > .15; if (bouge) { var e = min(l, vit * dt); v.x += ax / l * e; v.z += az / l * e; v.yaw = Math.atan2(-ax, -az); v.ph += dt * (5 + vit * 1.6); } var y = sol(v.x, v.z, v.y); v.y += (y - v.y) * min(1, dt * 10);
      v.m.visible = d < 130; v.m.position.set(v.x, v.y + (bouge ? abs(sin(v.ph)) * .12 : 0), v.z); v.m.rotation.y += angle(v.yaw - v.m.rotation.y) * min(1, dt * 8); patte(v.m, bouge ? v.ph : T * 2, bouge ? .7 : .04);
    });
    var f = a.file[0]; a.corde.visible = !!f; if (f) { var h = p.y + 1.1, dx = f.x - p.x, dy = f.y + .9 - h, dz = f.z - p.z; a.corde.position.set(p.x + dx / 2, h + dy / 2, p.z + dz / 2); a.corde.scale.z = hyp(dx, dy, dz); a.corde.lookAt(f.x, f.y + .9, f.z); }
    if (nk('v', 4) >= 4) { finir(n); O.bravo({ title: 'TOUS LES VEAUX SONT RENTRÉS !', text: '🐮 Ils promettent de ne plus s\'échapper avant demain', sub: 'Retourne voir le capitaine', color: '#c8ff9a' }, REG.PIECES[4], 'quete'); }
  }

  // ---- l'émeute des poules : elles fuient devant le matelas
  function dansMur(x, z) { return x < -375.6 || x > -346 || z < -829.6 && !(x > -346) || z > -780 || x > -374.5 && x < -362.8 && z > -790 && !(z < -788 && x > -371 && x < -366); }
  function poulesDebut(a) {
    poules = []; for (var i = 0; i < REG.POULES; i++) { var m = propre(poule(i)), np = 0; m.traverse(function (o) { if (o.isMesh && np++) o.castShadow = false; }); var la = !!S().k['p' + i]; if (i < 3) { m.add(pancartes([[8 + i, 0, 1.9, .1, 1.9, .62, PI]])); K.Ln(m, [[.07, 1.1, .07, 0, 1.2, .14, 0x8a5c32]]); } O.racine.add(m); poules.push({ i: i, m: m, x: COUR.x - 5 + (i % 4) * 3.4, z: COUR.z - 6 + bas(i / 4) * 4, yaw: al() * 6, la: la, t: al() * 2, ph: al() * 9, oe: 3 + al() * 6, v: 0 }); m.visible = !la; }
    a.mat = new K.Group(); K.Ln(a.mat, [[2.6, 1.7, .4, 0, 0, 0, 0xf4f0ff], [2.64, .24, .42, 0, .4, 0, 0x7fb0ff], [2.64, .24, .42, 0, -.4, 0, 0x7fb0ff], [.5, .5, .44, 0, 0, 0, 0xffd34d, 0, 0, PI / 4]]); O.racine.add(propre(a.mat));
  }
  function poulesPas(a, dt) {
    var pl = G.player, p = pl.pos, n = cur; dt = min(dt, .05); var mat = !!S().k.m, F = [[p.x, p.z]], am = G.duo && G.duo.etat && G.duo.etat().ami; if (am && am.visible && am.pos) F.push([am.pos.x, am.pos.z]);
    if (!mat) { a.mat.position.set(GIGN.x + 4, 23.1 + sin(T * 2) * .05, -843.6); a.mat.rotation.y = 0; a.mat.visible = true; if (O.pres(GIGN.x + 4, 22, -842.6, 2.8) && O.pressE('prendre le Méga-Matelas 🛏️')) { S().k.m = 1; O.son('pickup'); O.toast('🛏️ Méga-Matelas équipé ! Pousse les poules doucement', '#cfe8ff', true); O.sauver(); } }
    else { var yw = pl.model.rotation.y, mp = pl.model.position; a.mat.visible = !pl.vehicle && pl.view !== 'first'; a.mat.position.set(mp.x - sin(yw) * .95, mp.y + 1, mp.z - cos(yw) * .95); a.mat.rotation.y = yw; }
    poules.forEach(function (q) {
      var la = !!S().k['p' + q.i], u = q.m.userData.p; if (la) { if (!q.la) { q.la = true; O.eclat(q.x, 23, q.z, [0xffffff, 0xffe9a8], 14); } q.m.visible = false; return; }
      var fx = 0, fz = 0, peur = 0, r = mat ? 7.5 : 3; F.forEach(function (f) { var dx = q.x - f[0], dz = q.z - f[1], d = hyp(dx, dz) || 1; if (d < r) { var k = (r - d) / r; fx += dx / d * k * 2; fz += dz / d * k * 2; peur = max(peur, k); } });
      poules.forEach(function (o) { if (o === q || o.la) return; var dx = q.x - o.x, dz = q.z - o.z, d = hyp(dx, dz); if (d < 1.1 && d > .01) { fx += dx / d * .5; fz += dz / d * .5; } });
      var gx = POUL.x - q.x, gz = POUL.z + .8 - q.z, gd = hyp(gx, gz); if (mat && gd < 9) { fx += gx / gd * (peur > 0 ? 1.4 : .5); fz += gz / gd * (peur > 0 ? 1.4 : .5); } else if (mat && peur > 0) { fx += gx / gd * .45; fz += gz / gd * .45; }   // un petit coup de pouce vers la porte
      q.t -= dt; if (!fx && !fz && q.t < 0) { q.t = 1.5 + al() * 3; q.a = al() * 6.3; } if (!fx && !fz && q.t < 1) { fx = sin(q.a) * .25; fz = cos(q.a) * .25; }
      var l = hyp(fx, fz), vit = min(5.6, l * 5), nx = q.x + (l ? fx / l * vit * dt : 0), nz = q.z + (l ? fz / l * vit * dt : 0); if (!dansMur(nx, nz)) { q.x = nx; q.z = nz; } else if (!dansMur(nx, q.z)) q.x = nx; else if (!dansMur(q.x, nz)) q.z = nz; else if (peur) { q.x += (COUR.x - q.x) * dt * .8; q.z += (COUR.z - q.z) * dt * .8; }
      if (l > .1) q.yaw = Math.atan2(-fx, -fz); q.ph += dt * (3 + vit * 4); var y = sol(q.x, q.z, 22), saut = vit > 3 ? abs(sin(q.ph * .5)) * .25 : 0; q.m.visible = O.dist(q.x, q.z) < 110; q.m.position.set(q.x, y + saut, q.z); q.m.rotation.y += angle(q.yaw - q.m.rotation.y) * min(1, dt * 9);
      u.j[0].rotation.x = vit > .3 ? sin(q.ph) * .8 : 0; u.j[1].rotation.x = -u.j[0].rotation.x; var w = vit > 3 ? abs(sin(q.ph)) * 1.1 : .05; u.a[0].rotation.z = -w; u.a[1].rotation.z = w;
      if (mat && gd < 1.9) { S().k['p' + q.i] = 1; O.son('villager', { pitch: 1.9, vol: .7 }); O.toast('🐔 ' + nk('p', REG.POULES) + ' / ' + REG.POULES + ' : cot cot d\'accord !', '#ffe9a8'); O.sauver(); return; }
      // les œufs : presque rien, mais ça énerve
      q.oe -= dt; var dp = O.dist(q.x, q.z); if (q.oe < 0 && dp > 4 && dp < 20 && !pl.dead) { q.oe = 5 + al() * 6; q.yaw = Math.atan2(-(p.x - q.x), -(p.z - q.z)); O.son('villager', { pitch: 2, vol: .4 }); O.tir({ x: q.x, y: y + 1, z: q.z, dx: p.x - q.x, dy: 2 + dp * .12, dz: p.z - q.z, vitesse: 12, dmg: mat ? 1 : 2, ennemi: true, taille: .22, couleur: 0xfff6e0, gravite: 7, vie: 3 }); }
    });
    if (nk('p', REG.POULES) >= REG.POULES) { finir(n); O.bravo({ title: 'L\'ÉMEUTE EST FINIE !', text: '🐔 Les poules acceptent la paix contre un sac de maïs et une berceuse', sub: 'Retourne voir le Colonel Papouille', color: '#ffe9a8' }, REG.PIECES[8], 'quete'); }
  }

  // =====================================================================================
  //  7. LE MODULE
  // =====================================================================================
  function ranger() { if (act) { if (act.corde) oter(act.corde); if (act.mat) oter(act.mat); } veaux.forEach(function (v) { oter(v.m); }); poules.forEach(function (v) { oter(v.m); }); veaux = []; poules = []; act = null; }
  function entrer(n) {
    var avant = cur; ranger(); cur = n; var e = ETAPES[n]; if (e) { act = {}; if (e.debut) e.debut(act); if (e.rodeo != null && !R) { chutes = 0; habiller(e.rodeo); } }
    if (avant >= 0 && moi !== n && n > avant) O.toast('👫 Ton ami a fait avancer l\'histoire !', '#c8ff9a');
  }
  function bandeau(t) { if (t === texte) return; texte = t; O.bandeau(t && '<span class="gd-i">' + t + '</span>'); }
  function camions() {
    var p = G.player; if (p.vehicle) return;
    if (O.pres(GARAGE.x, 22, GARAGE.z, 4) && O.pressE('rentrer en ville en panier à salade 🥗')) partir([VILLE.x - 4.5, 22.1, VILLE.z + .5], PI / 2, '🥗 Choops-sur-Mer, tout le monde descend !');
    else if (O.pres(VILLE.x, 22, VILLE.z, 4) && O.pressE('monter dans le panier à salade 🥗')) partir(ARRIVEE, PI / 2, '🥗 La Gendarmerie Rodéo ! Tu as une feuille de laitue sur la tête');
  }
  function partir(a, yaw, t) { O.son('enter'); O.fondu(function () { O.tp(a[0], a[1] + .15, a[2], yaw); G.player.pitch = 0; O.toast(t, '#c8ff9a', true); }); }

  M = {
    id: 'gendarmerie', etat: function () { return { n: 0, k: {}, r: 0, best: 0, vu: 0 }; },
    init: function (o) { O = o; K = o.K; I = o.I; G = o.game; tel = document.documentElement.classList.contains('touch'); c1 = new K.V3(); c2 = new K.V3(); decor(); creerGens(); var q; for (q in g) if (g[q].traverse) propre(g[q]); for (q in gens) propre(gens[q].m); creerTaureau(); jauge0(); g.cam2.position.set(VILLE.x, 22, VILLE.z); M.pres = false; montrer(false); },
    sync: function () { },
    update: function (dt) {
      T += dt; M.tic = (M.tic || 0) + 1; var p = G.player.pos, d = hyp(p.x - REG.X, p.z - REG.Z), dv = hyp(p.x - VILLE.x, p.z - VILLE.z), n = S().n; g.ville.visible = dv < 110; if (dv < 8) camions();
      if (d > REG.LOIN) { if (M.pres) { M.pres = false; montrer(false); ranger(); cur = -1; bandeau(''); vise(null); if (R) arreter(); } return; }
      if (!M.pres) { M.pres = true; montrer(true); texte = ''; } if (n !== cur) { entrer(n); }
      if (!S().vu && d < 60) { S().vu = 1; O.popup({ title: 'LA GENDARMERIE RODÉO', text: '🤠 Dehors, tout a l\'air normal. Dedans... pas du tout.', sub: 'Parle à l\'Adjudant Meuglard, à l\'accueil. Oui, c\'est le taureau.', color: '#ffd34d' }); }
      var dd = max(BX0 - p.x, 0, p.x - BX1 - 1), de = max(BZ0 - p.z, 0, p.z - BZ1 - 1), ins = hyp(dd, de) < (M.ins ? 26 : 22), e = ETAPES[n], i; M.ins = ins; g.dedans.visible = ins; B.model.visible = ins;
      if (M.tic % 8 === 0) { ['meuglard', 'santiag', 'plafond', 'lulu', 'cactus'].forEach(function (k) { gens[k].visible = ins; }); gens.colonel.visible = d < 120 && O.dist(-369, -838) < 34; gens.apres1.visible = gens.apres2.visible = O.dist(-369, -830) < 70; }
      if (p.y > 21.5 && p.y < 26.5 && p.x > -387 && p.x < -378 && p.z < -818.2 && p.z > -825) p.z = -818.2;   // les barreaux de la cellule
      if (ins) {
        var fete = R && R.t > 0 ? 1 : 0; for (i = 0; i < 2; i++) g.pub[i].position.y = abs(sin(T * (fete ? 7 : 2.2) + i * 1.6)) * (fete ? .45 : .08); g.boule.rotation.y = T * (fete ? 2.4 : .5);
        g.box.forEach(function (t, i) { t.visible = i !== B.coul; if (t.visible) { t.userData.tete.rotation.z = sin(T + i * 2) * .1; t.userData.queue.rotation.z = sin(T * 2 + i) * .4; } });
        var a = -T * .32, r = A.r + 2.1; g.balai.position.set(A.x + cos(a) * r, 22 + abs(sin(T * 9)) * .22, A.z + sin(a) * r); g.balai.rotation.y = PI - a; OC.animer(g.balai, T, true, false); g.balai.userData.root.position.y = 0;
        g.plafond.userData.head.rotation.z = sin(T * 1.7) * .1; g.plafond.userData.armL.rotation.z = gens.plafond.talkT > 0 ? -.7 - sin(T * 10) * .45 : -.1;
        var mg = gens.meuglard.m.userData; mg.tete.rotation.x = gens.meuglard.talkT > 0 ? sin(T * 12) * .16 : 0; mg.tete.rotation.z = sin(T * 1.1) * .07;
        if (!R) for (i = 0; i < 3; i++) if (i !== B.coul && (S().r > i || n >= ETAPES.length) && !(e && e.rodeo != null) && O.pres(-415, 22, A.z - 5 + i * 5, 2.1) && O.pressE('choisir ' + REG.NIVEAUX[i].nom + ' 🐂')) { habiller(i); chutes = 0; O.son('gate'); O.toast('🐂 ' + REG.NIVEAUX[i].nom + ' t\'attend au milieu de l\'arène', '#ffe9a8', true); }
      }
      if (g.pendu) g.pendu.rotation.x = sin(T * .9) * .12; if (O.dist(GARAGE.x, GARAGE.z) < 8) camions();
      if (e && e.pas) { e.pas(act, dt); if (S().n !== n) return; }
      var q = null; if (e) q = e.a ? (n ? gens[e.a] : d < 60 ? gens[e.a] : null) : e.but(); vise(q && !R && O.dist(q.x, q.z) > 5 ? q : null);
      if (M.tic % 6 === 0) bandeau(R || !e || !n && d > 60 ? '' : '🤠 ' + consigne(e));
    }
  };
  function consigne(e) { return e.a ? 'Va parler ' + { meuglard: 'à l\'<b>Adjudant Meuglard</b>, à l\'accueil', santiag: 'au <b>Capitaine Santiag</b>, dans son bain', colonel: 'au <b>Colonel Papouille</b>, chez les Gros Nounours' }[e.a] : e.dit2 ? e.dit2() : e.txt; }
  // la grande carte (carte.js) : les lieux et l'histoire ; sans effet si la carte n'est pas là
  (window.MCCarteAjouts = window.MCCarteAjouts || []).push(function (C) {
    C.lieu({ id: 'gendarmerie', ico: '🤠', nom: 'La Gendarmerie Rodéo', x: REG.X, z: REG.Z, y: 22, genre: 'lieu', etage: 'bas', r: 44 });
    C.lieu({ id: 'gros-nounours', ico: '🧸', nom: 'Le G.I.G.N. des Gros Nounours', x: GIGN.x, z: -838, y: 22, genre: 'lieu', etage: 'bas', r: 12 });
    C.lieu({ id: 'panier-salade', ico: '🥗', nom: 'Le panier à salade (vers la gendarmerie)', x: VILLE.x, z: VILLE.z, y: 22, genre: 'service', etage: 'bas', r: 8 });
    C.quete({ id: 'gendarmerie-rodeo', ico: '🐂', nom: 'Shérif de la gendarmerie', gain: '1050 pièces et une médaille',
      etat: function () { var n = S().n; return n >= ETAPES.length ? 3 : n ? 2 : 1; },
      quoi: function () { var e = ETAPES[S().n]; if (!e) return 'Tu es shérif !'; return (M.pres || !e.dit2 ? consigne(e) : e.indice).replace(/<br>/g, ' · ').replace(/<[^>]+>/g, ''); },
      ou: function () { var e = ETAPES[S().n], q = M.pres && e ? e.a ? gens[e.a] : e.but() : null; return q ? { x: q.x, y: q.y || 22, z: q.z } : { x: REG.X, y: 22, z: REG.Z }; },
      combien: function () { return S().n + ' / ' + ETAPES.length; } });
  });
  function jauge0() { R = { t: -1, N: REG.NIVEAUX[0], bal: 0, pts: 0, chap: 0 }; jauge(true); R = null; jauge(false); }
  function montrer(oui) { g.dehors.visible = oui; if (!oui) { g.dedans.visible = false; B.model.visible = false; } for (var k in gens) gens[k].visible = oui; }
  M.outils = { REG: REG, ETAPES: ETAPES, get R() { return R; }, get B() { return B; }, get veaux() { return veaux; }, get poules() { return poules; }, get act() { return act; }, gens: gens, habiller: habiller, g: g, pose: pose };
  OC.gendarmerie = M; OC.module(M);
})();
