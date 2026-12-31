/* MEGA CHOOPS - La Simulation : le monde « simulation » (terrain, ruines, le Code, la salle blanche, décor).
   Trois lieux séparés : les ruines de Néo-Choops (rayon 640 autour de 0, 0), le Code (0, -860) et la salle blanche (0, 860).
   On passe de l'un à l'autre par les missions. Quand tout est fini (m >= 14), le même endroit est vert et ensoleillé : « le vrai matin ». */
(function () {
  'use strict';
  var F = window.MCFut, N = F.Neo, U = window.MCOcean.outils, h2 = U.h2, fbm = U.fbm, lisse = U.lisse, hyp = Math.hypot, bas = Math.floor, abs = Math.abs, max = Math.max, min = Math.min, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  var S = 22, P = 44, RV = 340, L = N.L, RT = N.RT, FINI = 14, CLES = Object.keys(L);
  var SIM = F.Sim = { S: S, FINI: FINI, pluie: null, TER: [-130, 66], CODE: 60, blanc: [0, 860] };
  function etat() { return window.MCMondes.lire('simulation', 'missions') || { m: 0 }; }
  function matin() { return etat().m >= FINI; }
  SIM.m = function () { return etat().m; }; SIM.matin = matin;
  SIM.zone = function (z) { return z < -700 ? 'code' : z > 700 ? 'blanc' : 'ruines'; };
  function dl(k, x, z) { var l = L[k]; return hyp(x - l[0], z - l[1]); }

  function terrain(x, z, T, v) {
    var d = hyp(x, z), h = S, q, n, M = matin(); T.eau = 0; T.plante = 0; T.dessous = v.DIRT; T.roche = v.STONE; T.h = S;
    if (z < -700) { T.h = 3; T.bloc = T.dessous = T.roche = v.OBSIDIAN; return; }
    if (z > 700) { T.bloc = T.dessous = T.roche = v.BLANC; return; }
    n = fbm(x / 11, z / 11); T.bloc = M ? v.GRASS : n > .12 ? v.RUINE : n > -.2 ? v.GRAVEL : v.STONE;
    if (d > 640) { T.h = max(5, S - bas((d - 640) * .6)); T.bloc = T.dessous = M ? v.SAND : v.OBSIDIAN; if (M) T.eau = 19; return; }
    if (d < RV) {
      if (d < 46) { if (!M) { T.h = S - (d < 9 ? 1 : 0); T.bloc = d < 9 ? v.OBSIDIAN : bas(d) % 9 === 0 ? v.CODE : n > .05 ? v.RUINE : v.METALF; } else { T.bloc = v.GRASS; if (abs(d - 26) < 1.6) T.bloc = v.DALLEF; else if (h2(x, z) > .9) T.plante = v.FLOWER_R + bas(h2(z, x) * 3); } return; }
      for (q = 0; q < 17; q++) { var cl = CLES[q]; if (cl === 'bureau' || cl === 'solaire') continue; var dq = dl(cl, x, z); if (dq < L[cl][2]) { site(cl, dq, x, z, T, v, M); return; } }
      if (abs(d - RT) < 7) { T.bloc = abs(d - RT) < .8 ? v.NEONC : M ? v.DALLEF : v.ROAD; return; }
      var rx = ((x % P) + P) % P, rz = ((z % P) + P) % P, ex = min(rx, P - rx), ez = min(rz, P - rz), t = N.tour(bas(x / P), bas(z / P)), ht;
      if (t && (ht = N.hTour(t, x, z))) {
        if (M) { T.h = S + ht; T.bloc = T.dessous = T.roche = v.FURN; return; }
        ht = SIM.ruine(t); T.h = S + ht + bas(4 * h2(bas(x / 3), bas(z / 3))); T.bloc = T.dessous = v.RUINE; T.roche = v.FURN; return;
      }
      if (ex < 5 || ez < 5) { T.bloc = M ? v.ROAD : n > .22 ? v.RUINE : v.ROAD; if (!M && n > .34) T.h = S + 1; return; }
      if (M) { if (h2(x, z) > .93) T.plante = v.FLOWER_R + bas(h2(z, x) * 3); else if (n > .05) T.plante = v.TUFT; return; }
      T.h = S + max(0, bas(4.5 * fbm(x / 6, z / 6))); return;
    }
    var pl = 1; for (q = 0; q < CLES.length; q++) { var dd = dl(CLES[q], x, z) - L[CLES[q]][2]; if (dd < 40) pl = min(pl, lisse(dd / 40)); }
    if (dl('volcan', x, z) < 118) { site('volcan', dl('volcan', x, z), x, z, T, v, M); return; } if (dl('solaire', x, z) < 172) { site('solaire', dl('solaire', x, z), x, z, T, v, M); return; }
    h = S + max(0, 12 * fbm(x / 40, z / 40) + 16 * fbm(x / 110 - 4, z / 110 + 3) + 1) * pl * lisse((d - RV) / 60) * lisse((640 - d) / 30); T.h = Math.round(h); if (!M && T.h > S + 9) T.bloc = v.OBSIDIAN; if (M) { if (n > .1) T.plante = v.TUFT; else if (h2(x + 5, z) > .97) T.plante = v.FLOWER_R + bas(h2(z, x) * 3); }
  }
  SIM.ruine = function (t) { return bas(t.h * (.22 + .5 * t.n)); };
  function site(k, d, x, z, T, v, M) {
    var l = L[k], dx = x - l[0], dz = z - l[1], n = fbm(x / 7, z / 7);
    if (k === 'volcan') { var w = 1 - d / 118 + .05 * fbm(x / 14, z / 14), y = S + 92 * Math.pow(max(0, w), 1.45); T.bloc = T.dessous = M ? v.GRASS : v.OBSIDIAN; if (d < 20) { T.h = 84; T.bloc = T.dessous = M ? v.GRASS : v.CODE; return; } T.h = Math.round(y); if (!M && bas((Math.atan2(dz, dx) + PI) * 14 + d * .04) % 7 === 0) T.bloc = v.CODE; return; }
    if (k === 'solaire') { var m = max(abs(dx), abs(dz)), py = 42 - m; T.bloc = T.dessous = M ? v.SAND : v.RUINE; T.roche = v.SAND; if (m < 42 && (M || h2(bas(x / 4), bas(z / 4)) > .12)) T.h = S + (M ? py : min(py, 26 + bas(6 * n))); return; }
    if (M) { T.bloc = v.GRASS; if (n > .1) T.plante = v.TUFT; else if (h2(x, z) > .93) T.plante = v.FLOWER_R + bas(h2(z, x) * 3); if (k === 'ordo' && d < 12) { T.h = 104; T.bloc = T.dessous = T.roche = v.METALF; } return; }
    if (k === 'ordo' && d < 12) { T.h = S + 34 + bas(7 * h2(bas(x / 2), bas(z / 2))); T.bloc = T.dessous = T.roche = v.RUINE; return; }
    if (k === 'miroirs') { T.bloc = d > 40 ? v.RUINE : bas(d) % 10 === 0 ? v.NEONM : v.METALF; if (d > 41 && h2(bas(x / 3), bas(z / 3)) > .4) T.h = S + 3; return; }
    if (k === 'port') { T.bloc = (bas(x / 4) + bas(z / 4)) % 2 ? v.RUINE : v.METALF; return; }
    if (k.slice(0, 3) === 'lac') { T.h = S - (d < l[2] - 8 ? 3 : 0); T.bloc = v.OBSIDIAN; return; }
    if (k === 'cloche') { T.bloc = n > .1 ? v.RUINE : v.GRAVEL; return; }
    T.bloc = n > .1 ? v.RUINE : v.GRAVEL;
  }

  /* ---------- les constructions ---------- */
  var MURS = SIM.MURS = [[114, -80, 6, 0], [122, -56, 0, 6], [132, -78, 0, 7], [128, -44, 7, 0], [142, -62, 0, 8], [146, -86, 7, 0], [134, -94, 6, 0], [152, -50, 6, 0], [118, -92, 0, 5], [110, -50, 5, 0], [154, -72, 0, 6]];
  SIM.MAISONS = [[-318, -84], [-276, -84]];
  function maison(C, v, x, z) { C.boite(x, S, z, x + 14, S + 6, z + 12, v.PLANKS); C.vide(x + 1, S, z + 1, x + 13, S + 5, z + 11); C.boite(x + 1, S - 1, z + 1, x + 13, S - 1, z + 11, v.CARPET); C.boite(x, S + 6, z, x + 14, S + 6, z + 12, v.ROOF); C.vide(x + 6, S, z + 12, x + 8, S + 2, z + 12); C.set(x + 7, S + 5, z + 6, v.LAMP); C.boite(x + 3, S + 2, z, x + 4, S + 3, z, v.WINDOW); C.boite(x + 10, S + 2, z, x + 11, S + 3, z, v.WINDOW); }
  // le Code : les plateaux de l'entraînement (x = 0) et les îles de la pluie verte (x = 60)
  SIM.PADS = [[0, -760, 7], [0, -806, 6], [0, -836, 8]]; SIM.ILES = [[60, -756, 4], [60, -796, 4], [60, -836, 4], [60, -876, 6]];
  SIM.DALLES = []; (function () { for (var k = 0; k < 3; k++) for (var i = 0; i < 4; i++) SIM.DALLES.push({ x: 60 + (i % 2 ? 2 : -2), z: -764 - k * 40 - i * 8, g: i % 2, k: k }); })();
  var ZONES = [
    { id: 'terrier', x: -130, z: 66, r: 30, f: function (C, v) {
      if (matin()) return; var y = S; C.boite(-152, y, 52, -110, y + 8, 80, v.RUINE); C.vide(-151, y, 53, -111, y + 6, 79); C.boite(-151, y - 1, 53, -111, y - 1, 79, v.METALF); C.vide(-110, y, 64, -110, y + 3, 68); C.boite(-110, y + 4, 63, -110, y + 4, 69, v.NEONC);
      for (var x = -146; x < -112; x += 10) { C.set(x, y + 6, 58, v.LAMP); C.set(x, y + 6, 74, v.LAMP); } C.boite(-151, y + 1, 58, -151, y + 4, 74, v.CODE); C.boite(-148, y, 54, -138, y + 1, 55, v.IRON); C.boite(-128, y, 78, -120, y, 79, v.CARPET); [[-120, 56], [-122, 57], [-120, 55]].forEach(function (q, i) { C.boite(q[0], y, q[1], q[0], y + i % 2, q[1], v.PLANKS); });
      for (x = -154; x < -106; x++) for (var z = 50; z < 83; z++) if (h2(x, z + 3) > .7 && z !== 66 && !(x > -112 && z > 61 && z < 71) && C.get(x, y + 8, z) !== 0) C.set(x, y + 9, z, v.RUINE);
    } },
    { id: 'projecteurs', x: 132, z: -66, r: 36, f: function (C, v) { if (matin()) return; MURS.forEach(function (m) { C.boite(m[0], S, m[1], m[0] + m[2], S + 2, m[1] + m[3], v.RUINE); }); } },
    { id: 'maisons', x: -290, z: -78, r: 34, f: function (C, v) { SIM.MAISONS.forEach(function (m) { maison(C, v, m[0], m[1]); }); } },
    { id: 'decharge', x: -242, z: 154, r: 32, f: function (C, v) { if (matin()) return; for (var i = 0; i < 26; i++) { var a = h2(i, 1) * 6.28, r = 9 + 20 * h2(i, 2), x = bas(-242 + r * cos(a)), z = bas(154 + r * sin(a)), s = 1 + bas(3 * h2(i, 3)); C.boite(x, S, z, x + s, S + bas(4 * h2(i, 4)), z + 1 + bas(2 * h2(i, 5)), [v.IRON, v.RUINE, v.PANNEAU, v.CONCRETE][i % 4]); } } },
    { id: 'code', x: 0, z: -800, r: 60, f: function (C, v) { var y = SIM.CODE - 1; SIM.PADS.forEach(function (p, k) { for (var a = -p[2]; a <= p[2]; a++) for (var b = -p[2]; b <= p[2]; b++) C.set(p[0] + a, y, p[1] + b, max(abs(a), abs(b)) === p[2] ? v.CODE : v.OBSIDIAN); }); for (var z = -845; z > -884; z--) for (var a = -2; a <= 2; a++) C.set(a, y, z, abs(a) === 2 ? v.CODE : v.OBSIDIAN); for (a = -6; a <= 6; a++) for (z = -896; z <= -884; z++) C.set(a, y, z, v.NEONC); } },
    { id: 'pluie', x: 60, z: -816, r: 66, f: function (C, v) { var y = SIM.CODE - 1; SIM.ILES.forEach(function (p) { for (var a = -p[2]; a <= p[2]; a++) for (var b = -4; b <= 4; b++) C.set(p[0] + a, y, p[1] + b, max(abs(a), abs(b)) === 4 ? v.NEONC : v.PANNEAU); }); } },
    // la petite pièce cachée de la toute fin
    { id: 'atelier', x: 66, z: 88, r: 14, f: function (C, v) { C.salle(60, 7, 82, 73, 11, 94, v.PLANKS, v.PLANKS, v.PLANKS); C.boite(63, 6, 85, 70, 6, 91, v.CARPET); C.set(61, 11, 83, v.LAMP); C.set(72, 11, 93, v.LAMP); C.boite(60, 7, 93, 63, 10, 94, v.PLANKS); C.boite(73 + 1, 8, 87, 73 + 1, 9, 89, v.WINDOW); } },
    { id: 'grandarbre', x: 0, z: 0, r: 20, f: function (C, v) {
      if (!matin()) return; var y, a, b; for (y = 0; y < 26; y++) { var r = y < 3 ? 3.4 - y * .4 : 2.2 - y * .03; for (a = -4; a <= 4; a++) for (b = -4; b <= 4; b++) if (hyp(a, b) < r) C.set(a, S + y, b, v.WOOD); }
      [[0, 30, 0, 9], [8, 25, 2, 6], [-7, 26, 4, 6], [2, 25, -8, 6], [-4, 34, -3, 6], [5, 33, 5, 5]].forEach(function (f, i) { var R = f[3]; for (a = -R; a <= R; a++) for (b = -R; b <= R; b++) for (y = -R; y <= R; y++) if (hyp(a, b, y * 1.35) < R - .4 * h2(a + i, b + y) && C.get(f[0] + a, S + f[1] + y, f[2] + b) === 0) C.set(f[0] + a, S + f[1] + y, f[2] + b, v.LEAVES); });
    } }
  ];

  var CIELS = {
    ruines: { top: 0x040a10, bottom: 0x1f4038, fog: 0x14292a, sun: 0x9fd8c0, hs: 0x7fb8a4, hg: 0x2a3630, near: 45, far: 260, sunI: 1.15, elev: 34, hi: 1.4, exp: 1.2, bloom: .85, stars: 0 },
    code: { top: 0x000603, bottom: 0x02180c, fog: 0x010d07, sun: 0x9fffc0, hs: 0x7fffb0, hg: 0x1a4a2c, near: 40, far: 190, sunI: 1.2, elev: 60, hi: 1.25, exp: 1.1, bloom: 1.05, stars: 0 },
    blanc: { top: 0xffffff, bottom: 0xffffff, fog: 0xffffff, sun: 0xffffff, hs: 0xffffff, hg: 0xe8ecf4, near: 30, far: 130, sunI: 1.4, elev: 70, hi: 2.1, exp: 1.45, bloom: .15, stars: 0 },
    matin: { top: 0x4aa6ff, bottom: 0xffd9a8, fog: 0xffe6cc, sun: 0xffe2a0, hs: 0xfff4e4, hg: 0x8a9a6a, near: 130, far: 470, sunI: 3, elev: 26, hi: 1.35, exp: 1.02, bloom: .6, stars: 0 },
    atelier: { top: 0x0a0e24, bottom: 0x141a34, fog: 0x141a34, sun: 0xffd8a0, hs: 0xffdcae, hg: 0x7a5a3a, near: 60, far: 200, sunI: .5, elev: 40, hi: 1.25, exp: 1.05, bloom: .7, stars: 1 }
  };
  SIM.ciel = function (p) { var z = SIM.zone(p.z); if (z !== 'ruines') return z; return matin() ? (p.y < 15 ? 'atelier' : 'matin') : 'ruines'; };
  window.MCMondes.monde({
    id: 'simulation', nom: 'La Simulation', texte: 'Derrière le ciel, il n\'y a que du code...', couleur: '#4bff9a', rayon: 1000, arrivee: { x: .5, z: 20.5, yaw: PI / 2 }, terrain: terrain, zones: ZONES, nuages: false,
    palette: function (O) { return CIELS[SIM.ciel(SIM.vue || O.game.player.pos)]; },
    musique: function () { return matin() ? 'base' : etat().m >= 12 ? 'palais' : 'neant'; },
    protege: function (x, y, z, O) { if (SIM.zone(z) !== 'ruines' || O.W.get(x, y, z) === O.v.FURN || hyp(x, z) < 47) return true; for (var k in L) if (k.slice(0, 3) !== 'lac' && hyp(x - L[k][0], z - L[k][1]) < L[k][2] + 2) return true; return false; },
    mission: function (O) { return F.M && F.M.O === O ? F.M.mission(O) : null; }
  });

  /* ---------- les méchants de la Simulation : dessins à nous ---------- */
  // l'Effaceur : un monsieur très sérieux, avec une gomme à la place de la tête
  SIM.effaceur = function (K, o) {
    o = o || {}; var g = F.robot(K, { forme: 'fin', c: 0x3a3f4a, c2: 0x1a1c24, oeil: 0xffffff, taille: o.taille || 1.08 }), h = g.userData.head, i = o.inverse; K.Ln(h, [[.56, .3, .52, 0, i ? .56 : .2, 0, 0x3f78d8], [.56, .32, .52, 0, i ? .22 : .52, 0, 0xff8fb0], [.5, .1, .05, 0, .34, -.28, 0x0a0c14]]); K.Ln(g.userData.body, [[.1, .34, .04, 0, 1.12, -.2, o.cravate || 0xffffff], [.2, .12, .04, 0, 1.3, -.2, 0xf4f4f4]]); return g;
  };
  // le Pixel : un cube qui sautille ; le Marcheur : trois longues pattes et un œil rouge
  SIM.pixel = function (K) { var g = new K.Group(), r = new K.Group(), m = new K.Basic({ color: 0x3aff8a }); g.add(r); K.Ln(r, [[.8, .8, .8, 0, .45, 0, 0x0c1a14], [.3, .3, .3, .45, .8, .2, 0x12301f], [.24, .24, .24, -.5, .3, -.2, 0x12301f]]); [[-.18, .56], [.18, .56]].forEach(function (p) { var y = new K.Mesh(new K.Box(.16, .2, .04), m); y.position.set(p[0], p[1], -.42); r.add(y); }); g.userData = { root: r, yeux: m, height: 1 }; return g; };
  SIM.marcheur = function (K, e) {
    var g = new K.Group(), r = new K.Group(), oe = new K.Basic({ color: 0xff2a2a }), P3 = []; e = e || 1; r.scale.setScalar(e); g.add(r); K.Ln(r, [[1.2, .7, 1.2, 0, 3.2, 0, 0x2a3038], [.9, .3, .9, 0, 3.65, 0, 0x4a525e], [.3, .5, .3, .3, 3.95, .2, 0x4a525e]]); var y = new K.Mesh(new K.Sphere(.32, 14, 10), oe); y.position.set(0, 3.2, -.62); r.add(y);
    for (var i = 0; i < 3; i++) { var a = i * 2 * PI / 3 + PI / 3, p = new K.Group(); K.Ln(p, [[.22, 1.8, .22, 0, -.6, -.7, 0x5a626e, .7], [.18, 1.9, .18, 0, -2.1, -1.25, 0x3a424e, -.12], [.4, .2, .5, 0, -3.05, -1.2, 0x2a3038]]); p.position.y = 3.1; p.rotation.y = a; r.add(p); P3.push(p); }
    g.userData = { root: r, pattes: P3, yeux: oe, height: 3.8 * e }; return g;
  };
  SIM.marche = function (g, t, v) { g.userData.pattes.forEach(function (p, i) { p.rotation.x = v * .28 * sin(t * 4 + i * 2.1); p.position.y = 3.1 + v * .18 * max(0, cos(t * 4 + i * 2.1)); }); };

  /* ---------- le décor vivant ---------- */
  window.MCMondes.module('simulation', {
    id: 'decor', etat: function () { return { vu: 0, coeur: 0, pieces: 0 }; },
    init: function (O) {
      F.O2 = O; var K = O.K, T = [], i, self = this, M = this.M = matin(), tact = document.documentElement.classList.contains('touch'), m4 = new K.Mat4(), co = new K.Couleur(); this.t = 0; SIM.pluie = SIM.vue = null;
      N.tours.forEach(function (t) { var b = { x: t.x, z: t.z, g: t.g, s: t.s, n: t.n, rond: t.rond }, p = function (kw, y0, y1) { T.push(Object.assign({}, b, { w: t.w * kw, d: t.d * kw, y0: y0, y1: y1 })); }, h = M ? t.h : SIM.ruine(t); if (!M || t.et === 1) p(1, 8, S + h - (M ? 0 : 1)); else if (t.et === 2) { p(1, 8, S + bas(h * .68)); p(.78, S + bas(h * .68), S + h); } else { p(1, 8, S + bas(h * .5)); p(.78, S + bas(h * .5), S + bas(h * .8)); p(.56, S + bas(h * .8), S + h); } });
      // au loin, les géantes penchées (elles ne se touchent pas)
      this.tours = F.tours(O, T, { ruine: !M, nuit: M ? .1 : .7, cielHaut: CIELS[M ? 'matin' : 'ruines'].top, cielBas: CIELS[M ? 'matin' : 'ruines'].bottom });
      var fond = new K.Mesh(new K.Cyl(690, 660, 2, 48), new K.Lambert({ color: M ? 0x8ab86a : 0x101a1a })); fond.position.y = 12; O.racine.add(fond); this.fond = fond;
      // épaves : voitures volantes, morceaux de tram
      if (!M) { var E = []; for (i = 0; i < 60; i++) { var a = h2(i, 11) * 6.28, r = 40 + 280 * h2(i, 12), x = bas(r * cos(a) / P) * P + (h2(i, 13) - .5) * 7, z = r * sin(a); if (i % 2) { var q = x; x = z; z = q; } if (hyp(x, z) > 38 && abs(hyp(x, z) - RT) > 12 && hyp(x - 132, z + 66) > 36 && hyp(x + 130, z - 66) > 34) E.push([x, O.sol(x, z), z, h2(i, 14) * 6.28, i]); }
        var ep = new K.Instances(new K.Box(1.8, .9, 3.8), new K.Lambert({ color: 0xffffff }), E.length), ob = new K.Group(); E.forEach(function (e, k) { ob.position.set(e[0], e[1] + .35, e[2]); ob.rotation.set((h2(k, 1) - .5) * .5, e[3], (h2(k, 2) - .5) * .8); ob.updateMatrix(); ep.setMatrixAt(k, ob.matrix); co.set([0x4a3a34, 0x3a4248, 0x553028, 0x2c3436][k % 4]); ep.setColorAt(k, co); }); ep.frustumCulled = false; O.racine.add(ep);
        // le rail du tram, cassé en morceaux
        for (i = 0; i < 9; i++) { var ar = new K.Mesh(new K.Tore(RT, .5, 5, 14, .34), new K.Lambert({ color: 0x4a5258 })); ar.rotation.set(PI / 2 + (h2(i, 3) - .5) * .05, 0, i * .7 + h2(i, 5) * .3); ar.position.y = 42 - 5 * h2(i, 4); O.racine.add(ar); }
        this.oeil = N.faireOeil(K); this.oeil.position.set(226, S + 2.5, -176); this.oeil.rotation.set(-.5, .7, .4); O.racine.add(this.oeil);
        // les Marcheurs géants, à l'horizon
        this.G = [0, 1, 2, 3].map(function (k) { var g = SIM.marcheur(K, 13), c = new K.Mesh(new K.Cone(3.2, 11, 20, 1, true), new K.Basic({ color: 0xff4a3a, transparent: true, opacity: .16, side: 2, depthWrite: false })); c.position.set(0, -.6, -4.6); c.rotation.x = 1; var h = new K.Group(); h.position.y = 3.2; h.add(c); g.userData.root.add(h); O.racine.add(g); return { g: g, a: k * 1.7, r: 235 + 60 * k, v: (k % 2 ? 1 : -1) * .011 }; });
        // les braseros : de petites lumières chaudes dans le noir
        this.feux = [[-104, 60], [-104, 74], [14, 26], [-14, 26], [-88, 4], [-44, 4], [44, 40], [-236, 140], [-292, -66], [92, -66]].map(function (p) { var g = new K.Group(), f = new K.Mesh(new K.Cone(.42, 1.1, 7), new K.Basic({ color: 0xffa040 })); K.Ln(g, [[.9, .8, .9, 0, .4, 0, 0x2a2420]]); f.position.y = 1.25; g.add(f); g.userData.f = f; g.position.set(p[0] + .5, O.sol(p[0], p[1]), p[1] + .5); O.racine.add(g); return g; });
      } else SIM.leMatin(this, O);
      // la pluie de code : un grand rideau rond autour du joueur
      var UU = this.UP = { t: { value: 0 }, f: { value: 0 } }, mp = new K.Basic({ color: 0xffffff, transparent: true, side: 2, fog: false, depthWrite: false }); mp.onBeforeCompile = function (s) { s.uniforms.uPt = UU.t; s.uniforms.uPf = UU.f; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPp=position;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPp;uniform float uPt,uPf;float hp(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}').replace('#include <color_fragment>', 'float u=atan(vPp.z,vPp.x)*38.;vec2 c=vec2(floor(u*1.4),0.);float on=step(1.-uPf,hp(c+7.));if(on<.5)discard;float v=fract(vPp.y*.022+uPt*(.12+.3*hp(c))+hp(c+3.));vec2 g=vec2(u*1.4*3.,vPp.y*1.5);float px=step(.5,hp(floor(g)+floor(uPt*5.)*.37))*step(.12,fract(u*1.4))*step(fract(u*1.4),.8);float a=pow(v,3.);diffuseColor=vec4(mix(vec3(.1,1.,.4),vec3(.85,1.,.9),step(.965,v)),px*a*.75);'); };
      this.pluie = new K.Mesh(new K.Cyl(36, 36, 90, 48, 1, true), mp); this.pluie.frustumCulled = false; O.racine.add(this.pluie);
      F.vie = function (dt, O) { self.vivre(dt, O); };
    },
    fin: function () { F.vie = null; SIM.pluie = SIM.vue = null; },
    vivre: function (dt, O) { this.update(dt, O, true); },
    update: function (dt, O, film) {
      var t = this.t += dt, P = O.game.player, p = P.pos, c = O.game.camera ? O.game.camera.position : p, z = SIM.zone(film ? c.z : p.z), self = this; this.tours.U.uT.value = t; this.fond.visible = p.y > 15 && z === 'ruines';
      if (film) SIM.vue = c; else SIM.vue = null;
      if (this.G) this.G.forEach(function (q) { q.a += q.v * dt; q.g.position.set(q.r * cos(q.a), S, q.r * sin(q.a)); q.g.rotation.y = -q.a + (q.v > 0 ? PI : 0); SIM.marche(q.g, t * .35, 1); q.g.visible = z === 'ruines'; });
      if (this.feux) this.feux.forEach(function (g, i) { var f = g.userData.f; f.scale.set(1 + .15 * sin(t * 11 + i), 1 + .3 * sin(t * 13 + i * 2), 1); if (hyp(p.x - g.position.x, p.z - g.position.z) < 40 && Math.random() < dt * 2) O.eclat(g.position.x, g.position.y + 1.6, g.position.z, [0xffa040, 0xff6a2a], 1); });
      var f = SIM.pluie != null ? SIM.pluie : this.M || z === 'blanc' ? 0 : z === 'code' ? .55 : .1; this.UP.f.value += (f - this.UP.f.value) * min(1, dt * 2); this.UP.t.value = t; this.pluie.visible = this.UP.f.value > .01; this.pluie.position.set(c.x, c.y + 12, c.z);
      if (film) return; if (this.M) SIM.vieMatin(this, dt, O, p);
      // les limites de chaque lieu
      var e = P.vehicle || P, q = e.pos; if (z === 'ruines') { var d = hyp(q.x, q.z); if (d > 628) { q.x *= 628 / d; q.z *= 628 / d; if (O.I.time > (this.lim || 0)) { this.lim = O.I.time + 5; O.toast(this.M ? '🌊 La mer. La vraie. Elle est froide, fais demi-tour !' : '🌫️ Ici, le décor n\'est pas encore dessiné. Fais demi-tour !', '#cfe8ff'); } } }
      else if (z === 'blanc') { var bx = SIM.blanc, d2 = hyp(q.x - bx[0], q.z - bx[1]); if (d2 > 90) { q.x = bx[0] - (q.x - bx[0]) * .96; q.z = bx[1] - (q.z - bx[1]) * .96; } }
      // tout est fini : le monde se recharge, vert et ensoleillé (chez les deux joueurs)
      if (!this.M && matin() && !F.enCine() && !F.enDialogue()) { this.rT = (this.rT || 0) + dt; if (this.rT > 1.2 && !this.rec) { this.rec = 1; window.MCMondes.aller('simulation', { texte: 'Le soleil se lève. Pour de vrai.' }); } }
    }
  });
  SIM.CIELS = CIELS;
})();
