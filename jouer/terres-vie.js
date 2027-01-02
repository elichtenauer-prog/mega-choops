/* MEGA CHOOPS - LES TERRES VIVANTES : LA VIE (habitants, animaux, missions, carte)
   Missions : les ailes du moulin, la chanson de la Dame du Lac, les 3 chèvres, les lucioles, la couronne du Roi Ours,
   la Grande Arène, le chemin du Jaguar, le Carnet de l'Explorateur (8 pages dans les cabanes) et 8 coffres.
   À deux joueurs : tout l'avancement est dans s et ne fait que grandir (règle de /jeu-mode-duo.md). Touche M : la carte. */
(function () {
  'use strict';
  var MT = window.MCTerres, OC = window.MCOcean; if (!MT || !OC) return;
  var U = OC.outils, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round, PI = Math.PI, TAU = PI * 2, al = Math.random;
  // ---------- réglages ----------
  var REG = { ANIMAUX: 16, ANIMAUX_TEL: 8, PIECES: { moulin: 250, dame: 250, chevres: 250, lucioles: 250, roi: 500, arene: 350, jaguar: 300, pages: 400, coffre: 60, lieu: 15 }, CHEVALIER_PV: 900, ARMURE_PV: 60, CORBEAU_PV: 24 };
  var K, O, G, W, v, T = 0, tel = false;
  var L = function (id) { return MT.lieu(id); };

  // les lieux où la Pierre de Voyage peut ramener (ocean-histoire.js les ajoute à sa liste)
  OC.voyagesPlus = [['val', '🌾', 50], ['miroir', '🎣', 34], ['hautpic', '🏔️', 38], ['perche', '🌳', 44], ['puits', '🐪', 38], ['chateau', '🏰', 50], ['colisee', '🏛️', 44], ['jaguar', '🐆', 38], ['colonnes', '🏺', 28], ['fort', '🐦‍⬛', 34], ['citadelle', '🕌', 48], ['colosses', '🗿', 32]].map(function (q) { var l = L(q[0]); return { id: 'tv-' + q[0], ico: q[1], nom: l.nom, x: l.x, z: l.z, r: q[2] }; });

  // =====================================================================================
  //  1. OUTILS PARTAGÉS (aussi pour terres-desert.js)
  // =====================================================================================
  var OU = MT.outils = {};
  // le sol sous un monstre ou un animal : les vrais blocs s'ils sont là, sinon la formule
  OU.sol = function (x, z, y) { var t = W.topAt(bas(x), bas(z), bas(y) + 3, max(0, bas(y) - 8)); return t > 0 ? t + 1 : OC.fond(x, z); };
  // un monstre qui marche : d = { type, nom, hp, w, h, vitesse, degats, portee, modele, x, z, vue, anim(e, dt, marche, d), esprit(e, dt, joueur, dist) -> true si géré, mort }
  OU.monstre = function (d) {
    var y = OU.sol(d.x, d.z, d.y == null ? OC.fond(d.x, d.z) : d.y), e = O.ennemi({ type: d.type, nom: d.nom, hp: d.hp, w: d.w || .6, h: d.h || 1.4, aggro: d.vue || 26, boss: d.boss, modele: d.modele, x: d.x, y: y, z: d.z, touche: d.touche, mort: function (e) { if (d.mort) d.mort(e); }, update: function (e, dt, joueur) {
      var p = joueur.pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, ds = hyp(dx, dz) || 1, m = e.mem, marche = false; dt = min(dt, .05);
      if (d.esprit && d.esprit(e, dt, joueur, ds, dx, dz)) return;
      if (ds < (d.vue || 26) && abs(p.y - e.pos.y) < 9 && !joueur.dead) { m.vu = 1; if (ds > (d.portee || 1.5) * .75) marche = OU.avancer(e, dx / ds, dz / ds, d.vitesse || 3, dt); e.yaw = Math.atan2(-dx, -dz); OU.mordre(e, joueur, d.degats || 8, d.portee || 1.5); }
      else { if (!m.but || e.t > m.but[2]) { var a = al() * TAU; m.but = [d.x + cos(a) * 7, d.z + sin(a) * 7, e.t + 3 + al() * 4]; } var bx = m.but[0] - e.pos.x, bz = m.but[1] - e.pos.z, bl = hyp(bx, bz); if (bl > 1) { marche = OU.avancer(e, bx / bl, bz / bl, (d.vitesse || 3) * .35, dt); e.yaw = Math.atan2(-bx, -bz); } }
      OU.tourner(e, dt); if (d.anim) d.anim(e, dt, marche, ds);
    } }); e.yaw = 0; return e;
  };
  OU.tourner = function (e, dt) { var a = e.yaw - e.model.rotation.y; e.model.rotation.y += Math.atan2(sin(a), cos(a)) * min(1, dt * 7); };
  OU.avancer = function (e, ux, uz, vit, dt) {
    var f = e.slow > 0 ? .5 : 1, nx = e.pos.x + ux * vit * f * dt, nz = e.pos.z + uz * vit * f * dt, y = OU.sol(nx, nz, e.pos.y);
    if (y - e.pos.y > 1.6 || y < 21.5 || OC.eau(nx, 21, nz)) { var a = (e.mem.cote || (e.mem.cote = al() < .5 ? 1 : -1)), tx = -uz * a, tz = ux * a; nx = e.pos.x + tx * vit * f * dt; nz = e.pos.z + tz * vit * f * dt; y = OU.sol(nx, nz, e.pos.y); if (y - e.pos.y > 1.6 || y < 21.5) { e.mem.cote = -a; return false; } }
    e.pos.x = nx; e.pos.z = nz; e.pos.y += (y - e.pos.y) * min(1, dt * 12); return true;
  };
  OU.mordre = function (e, j, deg, r) { var p = j.pos; if (hyp(p.x - e.pos.x, p.z - e.pos.z) < r && abs(p.y - e.pos.y) < 2.2 && e.t > (e.mem.cd || 0)) { e.mem.cd = e.t + 1.2; e.mem.coup = .3; j.hurt(deg, e.pos.clone()); return true; } return false; };
  // un groupe de monstres : ils sortent quand on approche, et reviennent quelques minutes après avoir été battus
  var GROUPES = []; OU.groupe = function (g) { g.L = []; g.repos = 0; GROUPES.push(g); return g; };
  function groupes() {
    var p = G.player.pos; GROUPES.forEach(function (g) {
      var d = hyp(p.x - g.x, p.z - g.z), viv = g.L.filter(function (e) { return !e.dead; });
      if (viv.length && d > (g.loin || g.r + 55)) { viv.forEach(function (e) { e.die(true); }); OU.menage(); g.L = []; return; }
      if (g.L.length && !viv.length) { g.L = []; g.repos = T + (g.pause || 150); if (g.fini) g.fini(); return; }
      if (!g.L.length && d < g.r && T > g.repos && (!g.si || g.si()) && G.player.pos.y < 60) for (var i = 0; i < g.n; i++) { var e = g.f(i); if (e) g.L.push(e); }
    });
  }
  OU.menage = function () { var EL = G.enemies.list; for (var i = EL.length - 1; i >= 0; i--) if (EL[i].dead && EL[i].d) EL.splice(i, 1); };
  // des petits modèles en boîtes, avec des parties qui bougent : parts = { nom: [boîtes, x, y, z] }
  OU.modele = function (corps, parts) { var g = new K.Group(); g.userData.p = {}; K.Ln(g, corps); for (var n in parts || {}) { var q = parts[n]; g.userData.p[n] = K.Ln(g, q[0], q[1], q[2], q[3]); } return g; };
  OU.panneau = function (txt, x, y, z, yaw, w) { var c = document.createElement('canvas'); c.width = 512; c.height = 96; var q = c.getContext('2d'), t = 56; q.fillStyle = '#5a3a1e'; q.fillRect(0, 0, 512, 96); q.strokeStyle = '#ffd98a'; q.lineWidth = 8; q.strokeRect(6, 6, 500, 84); q.fillStyle = '#fff0c8'; q.textAlign = 'center'; q.textBaseline = 'middle'; do { q.font = '900 ' + t + 'px Lilita One, Arial Black, sans-serif'; t -= 3; } while (t > 18 && q.measureText(txt).width > 460); q.fillText(txt, 256, 50); var tx = new K.CanvasTex(c); tx.colorSpace = 'srgb'; w = w || 6; var g = new K.Group(); [0, 1].forEach(function (k) { var m = new K.Mesh(new K.Plan(w, w * .19), new K.Basic({ map: tx })); m.rotation.y = k ? PI : 0; m.position.z = k ? -.09 : .09; g.add(m); }); K.Ln(g, [[w + .2, w * .19 + .2, .12, 0, 0, 0, 0x3a2412], [.2, y - 21.5, .2, -w / 2 + .2, -(y - 21.5) / 2, 0, 0x6a4526], [.2, y - 21.5, .2, w / 2 - .2, -(y - 21.5) / 2, 0, 0x6a4526]]); g.position.set(x, y, z); g.rotation.y = yaw || 0; O.racine.add(g); DECOR.push({ g: g, x: x, z: z, r: 150 }); return g; };
  var DECOR = MT.decor = [];

  // =====================================================================================
  //  2. LES MODÈLES
  // =====================================================================================
  function quatre(c, h, dx, dz, e) { var o = {}; [['a', -1, -1], ['b', 1, -1], ['c', -1, 1], ['d', 1, 1]].forEach(function (q) { o[q[0]] = [[[e || .16, h, e || .16, 0, -h / 2, 0, c]], q[1] * dx, h, q[2] * dz]; }); return o; }
  function bete(k) {
    var B = 0x14101c, o;
    if (k === 'mouton') return OU.modele([[.9, .75, 1.2, 0, .85, 0, 0xf6f2ea], [.5, .5, .45, 0, 1.2, -.72, 0x3a3038], [.56, .24, .4, 0, 1.45, -.66, 0xf6f2ea], [.08, .1, .04, -.16, 1.25, -.96, 0xffffff], [.08, .1, .04, .16, 1.25, -.96, 0xffffff], [.3, .1, .16, -.34, 1.3, -.62, 0x3a3038], [.3, .1, .16, .34, 1.3, -.62, 0x3a3038]], quatre(0x3a3038, .5, .28, .4));
    if (k === 'vache') return OU.modele([[1, .95, 1.8, 0, 1.2, 0, 0xf4f0ea], [1.03, .5, .6, 0, 1.35, .3, 0x5a3a2a], [1.03, .4, .3, 0, 1.1, -.6, 0x5a3a2a], [.6, .6, .55, 0, 1.6, -1.1, 0xf4f0ea], [.5, .26, .16, 0, 1.42, -1.42, 0xf0a8a8], [.1, .1, .04, -.18, 1.72, -1.39, B], [.1, .1, .04, .18, 1.72, -1.39, B], [.12, .24, .12, -.3, 1.98, -1.05, 0xe8dcc0], [.12, .24, .12, .3, 1.98, -1.05, 0xe8dcc0], [.4, .2, .4, 0, .68, .45, 0xf0a8a8]], quatre(0xe8e0d8, .75, .34, .65, .22));
    if (k === 'cerf') return OU.modele([[.6, .65, 1.3, 0, 1.25, 0, 0x9a6236], [.5, .2, 1.1, 0, .95, 0, 0xe8cfa8], [.3, .7, .32, 0, 1.75, -.66, 0x9a6236, -.35], [.36, .36, .56, 0, 2.12, -.92, 0xa86c3c], [.2, .16, .12, 0, 2.04, -1.22, B], [.08, .1, .04, -.19, 2.2, -1.02, B, 0, 1.57], [.08, .1, .04, .19, 2.2, -1.02, B, 0, 1.57], [.07, .7, .07, -.2, 2.6, -.8, 0xd8c09a, 0, 0, .4], [.07, .7, .07, .2, 2.6, -.8, 0xd8c09a, 0, 0, -.4], [.07, .4, .07, -.42, 2.7, -.88, 0xd8c09a, -.5, 0, .9], [.07, .4, .07, .42, 2.7, -.88, 0xd8c09a, -.5, 0, -.9], [.2, .2, .1, 0, 1.4, .68, 0xffffff]], quatre(0x7a4a28, .95, .2, .5, .13));
    if (k === 'lapin') return OU.modele([[.34, .34, .5, 0, .28, 0, 0xc8b098], [.28, .28, .28, 0, .5, -.3, 0xd4bea6], [.08, .34, .06, -.08, .78, -.26, 0xd4bea6, 0, 0, .12], [.08, .34, .06, .08, .78, -.26, 0xd4bea6, 0, 0, -.12], [.05, .06, .02, -.1, .54, -.45, B], [.05, .06, .02, .1, .54, -.45, B], [.14, .14, .12, 0, .34, .28, 0xffffff]], quatre(0xb89e84, .12, .1, .16, .1));
    if (k === 'renard') return OU.modele([[.36, .36, .8, 0, .52, 0, 0xe8742a], [.38, .34, .36, 0, .76, -.5, 0xf08038], [.2, .16, .24, 0, .68, -.74, 0xffffff], [.08, .08, .06, 0, .72, -.88, B], [.12, .18, .08, -.13, 1, -.46, 0xe8742a], [.12, .18, .08, .13, 1, -.46, 0xe8742a], [.05, .07, .02, -.1, .82, -.69, B], [.05, .07, .02, .1, .82, -.69, B], [.22, .22, .6, 0, .62, .66, 0xe8742a, .4], [.18, .18, .2, 0, .5, .96, 0xffffff]], quatre(0x3a2a24, .34, .12, .28, .1));
    if (k === 'chevre') return OU.modele([[.55, .6, 1.05, 0, .92, 0, 0xf4f0e8], [.36, .4, .42, 0, 1.42, -.64, 0xf4f0e8], [.24, .2, .2, 0, 1.32, -.9, 0xd8c8b8], [.09, .4, .09, -.12, 1.76, -.5, 0x7a6a58, .5], [.09, .4, .09, .12, 1.76, -.5, 0x7a6a58, .5], [.1, .22, .06, 0, 1.12, -.84, 0xd8d0c4], [.06, .08, .02, -.12, 1.5, -.86, B], [.06, .08, .02, .12, 1.5, -.86, B], [.58, .1, .1, 0, 1.18, -.44, 0xd23b3b], [.14, .16, .1, 0, 1.06, -.5, 0xffd34d]], quatre(0xd8d0c4, .62, .18, .36, .13));
    if (k === 'pingouin') return OU.modele([[.44, .7, .4, 0, .45, 0, 0x22283a], [.32, .54, .06, 0, .42, -.2, 0xffffff], [.36, .3, .34, 0, .92, 0, 0x22283a], [.14, .08, .16, 0, .88, -.22, 0xffa02a], [.05, .07, .02, -.1, .98, -.18, 0xffffff], [.05, .07, .02, .1, .98, -.18, 0xffffff], [.18, .06, .24, -.12, .03, -.08, 0xffa02a], [.18, .06, .24, .12, .03, -.08, 0xffa02a]], { e: [[[.08, .46, .24, 0, -.2, 0, 0x22283a]], -.25, .7, 0], f: [[[.08, .46, .24, 0, -.2, 0, 0x22283a]], .25, .7, 0] });
    if (k === 'canard') return OU.modele([[.4, .3, .6, 0, .26, 0, 0xffffff], [.24, .34, .24, 0, .52, -.26, 0x2f8a4a], [.16, .08, .2, 0, .5, -.46, 0xffa02a], [.05, .06, .02, -.09, .6, -.39, B], [.05, .06, .02, .09, .6, -.39, B], [.14, .1, .14, 0, .4, .3, 0xdedede]], {});
    if (k === 'oiseau') return OU.modele([[.2, .2, .4, 0, 0, 0, 0x4a7ac8], [.18, .18, .18, 0, .1, -.24, 0x5a8ad8], [.06, .06, .12, 0, .08, -.38, 0xffc23b]], { e: [[[.6, .04, .24, -.3, 0, 0, 0x3a66b0]], -.08, .06, 0], f: [[[.6, .04, .24, .3, 0, 0, 0x3a66b0]], .08, .06, 0] });
    void o;
  }
  function pattes(g, t, m) { var p = g.userData.p, w = m ? sin(t * 9) * .55 : 0; if (p.a) { p.a.rotation.x = w; p.d.rotation.x = w; p.b.rotation.x = -w; p.c.rotation.x = -w; } if (p.e) { var b = sin(t * 12) * .8; p.e.rotation.z = m ? b : .1; p.f.rotation.z = m ? -b : -.1; } }
  function mCorbeau() { return OU.modele([[.5, .46, .9, 0, 0, 0, 0x221a34], [.42, .4, .42, 0, .24, -.52, 0x2c2244], [.16, .14, .4, 0, .18, -.86, 0xffb02a], [.1, .12, .04, -.13, .32, -.74, 0xff4fd8], [.1, .12, .04, .13, .32, -.74, 0xff4fd8], [.5, .06, .5, 0, .02, .64, 0x181226]], { e: [[[1.1, .07, .6, -.55, 0, 0, 0x2c2244], [.5, .05, .4, -1.2, 0, .08, 0x181226]], -.2, .14, 0], f: [[[1.1, .07, .6, .55, 0, 0, 0x2c2244], [.5, .05, .4, 1.2, 0, .08, 0x181226]], .2, .14, 0] }); }
  // une armure vide : rien dedans, juste deux lueurs bleues
  function mArmure(s, or) { var A = or ? 0xe0b040 : 0x9aa6b8, D = or ? 0x8a6420 : 0x5a6474, g = OU.modele([[.8, .8, .46, 0, 1.4, 0, A], [.84, .16, .5, 0, 1.06, 0, D], [.6, .6, .56, 0, 2.14, 0, A], [.44, .1, .04, 0, 2.16, -.3, 0x101420], [.1, .08, .03, -.12, 2.16, -.32, 0x5ff0ff], [.1, .08, .03, .12, 2.16, -.32, 0x5ff0ff], [.12, .5, .7, 0, 2.6, .06, or ? 0xd23b3b : 0x7a3aa0], [.5, .4, .06, 0, 1.44, -.26, or ? 0xd23b3b : 0x3a5aa0]], { a: [[[.3, .95, .34, 0, -.45, 0, D], [.34, .2, .44, 0, -.9, -.04, A]], -.22, 1, 0], b: [[[.3, .95, .34, 0, -.45, 0, D], [.34, .2, .44, 0, -.9, -.04, A]], .22, 1, 0], c: [[[.4, .3, .44, 0, .02, 0, A], [.24, .7, .26, 0, -.4, 0, D]], -.56, 1.7, 0], d: [[[.4, .3, .44, 0, .02, 0, A], [.24, .7, .26, 0, -.4, 0, D], [.12, .12, 1.7, 0, -.8, -.7, 0xdfe8f4], [.5, .1, .1, 0, -.8, -.1, 0xffd34d]], .56, 1.7, 0] }); g.scale.setScalar(s || 1); return g; }
  function animArmure(e, dt, m) { var p = e.model.userData.p, w = m ? sin(e.t * 7) * .6 : 0; p.a.rotation.x = w; p.b.rotation.x = -w; p.c.rotation.x = -w * .7; e.mem.coup = max(0, (e.mem.coup || 0) - dt); p.d.rotation.x = e.mem.coup > 0 ? 1.5 - e.mem.coup * 5 : .35 + w * .3; }
  function mMannequin(s, c) { var g = OU.modele([[.7, .9, .5, 0, 1.3, 0, 0xb5814a], [.74, .3, .54, 0, 1.4, 0, c], [.56, .56, .52, 0, 2.05, 0, 0xd8a868], [.62, .24, .58, 0, 2.3, 0, 0xc8a030], [.14, .3, .8, 0, 2.55, 0, 0xd23b3b], [.12, .12, .04, -.13, 2.08, -.27, 0x14101c], [.12, .12, .04, .13, 2.08, -.27, 0x14101c], [.3, .06, .04, 0, 1.88, -.27, 0x14101c]], { a: [[[.26, .85, .3, 0, -.42, 0, 0x8a5c32]], -.2, .86, 0], b: [[[.26, .85, .3, 0, -.42, 0, 0x8a5c32]], .2, .86, 0], c: [[[.22, .8, .24, 0, -.36, 0, 0xb5814a], [.12, .9, .9, -.14, -.5, -.1, c]], -.5, 1.65, 0], d: [[[.22, .8, .24, 0, -.36, 0, 0xb5814a], [.1, .1, 1.1, 0, -.74, -.5, 0xd8dde4]], .5, 1.65, 0] }); g.scale.setScalar(s || 1); return g; }

  // =====================================================================================
  //  3. LES HABITANTS
  // =====================================================================================
  var M = { id: 'terres', etat: function () { return { vu: {}, moulin: 0, ailes: {}, dame: 0, chevres: 0, chev: {}, luc: 0, lu: {}, roi: 0, cour: {}, arene: 0, jag: 0, pages: {}, livre: 0, cof: {} }; } };
  function S() { return M.s; } function nbVu() { return nb(S().vu) - (S().vu.nord ? 1 : 0); } function nb(o) { var n = 0; for (var k in o) if (o[k]) n++; return n; }
  var PAGES = [
    "Page 1. Je m'appelle Églantine, exploratrice. J'ai trouvé un pays entier au nord de la mer ! Les gens d'ici parlent tous d'un roi... qui était un ours.",
    "Page 2. Le Roi Ours ouvrait les portes de son château à tout le monde. Même aux renards. Même aux chevaliers grincheux.",
    "Page 3. Il avait trois couronnes : une pour la fête, une pour la guerre (jamais servie !) et une pour le goûter.",
    "Page 4. Au sud, d'autres gens ont bâti une arène en pierre. On y courait, on y chantait. Personne ne sait où ils sont partis.",
    "Page 5. Dans la jungle, un temple garde un masque de jaguar. Le chemin s'allume une seule fois : il faut bien REGARDER avant de marcher.",
    "Page 6. Une nuit, la Grande Horloge du château s'est arrêtée. Le lendemain, il n'y avait plus que des pierres. Comme si mille ans avaient passé d'un coup.",
    "Page 7. Je ne suis plus seule dans le désert. Il y a des lumières la nuit. NE SUIVEZ PAS LES LUMIÈRES. Ce sont des scorpions.",
    "Page 8. Si quelqu'un remonte un jour l'Horloge, alors les pierres se relèveront, et le roi rira de nouveau. J'en suis sûre. Églantine."];
  function gens() {
    var P = function (d) { var l = L(d.l); d.x = l.x + d.p[0]; d.z = l.z + d.p[1]; d.y = d.p[2] || l.h; return O.pnj(d); }, dit = function (A) { var i = 0; return function (n) { n.dire(A[i++ % A.length]); }; }, s = S;
    // --- Val-Fleuri : le moulin ---
    P({ id: 'tv-ble', l: 'val', p: [31, 17], nom: 'Mamie Blé', ico: '👵', col: '#b0762a', pitch: 1.2, look: { peau: 0xf0c49a, haut: 0xd8a04a, bas: 0x6a4a8a, cheveux: 0xe8e8e8, chignon: 1, lunettes: 1, taille: .95 }, yaw: PI, marque: function () { return s().moulin ? null : nb(s().ailes) >= 3 ? '?' : '!'; }, parler: function (n) {
      if (s().moulin) { O.soigner(); n.dire("Prends une tartine de pain chaud, mon petit ! Voilà, tu es en pleine forme. Le moulin tourne grâce à toi."); O.son('pickup'); return; }
      if (nb(s().ailes) >= 3) { s().moulin = 1; n.dire("Mes ailes ! Regarde, il tourne ! Reviens me voir quand tu es fatigué : mon pain te soignera toujours."); O.bravo({ title: 'LE MOULIN TOURNE !', text: '🌾 Val-Fleuri a de nouveau du pain', sub: 'Mamie Blé te soigne quand tu veux', color: '#ffd34d' }, REG.PIECES.moulin); O.medaille('tv-moulin', 'Meunier du vent', '🌾', 'Rendre ses ailes au moulin de Val-Fleuri'); return; }
      n.dire("Des corbeaux d'ombre ont volé les ailes de mon moulin ! Une est à la Porte du Sud, une à la Tour Penchée au nord-ouest, une dans la Grande Arène à l'est. Il t'en reste " + (3 - nb(s().ailes)) + "."); } });
    P({ id: 'tv-v1', l: 'val', p: [8, -4], nom: 'Tom', ico: '👦', col: '#2f7ad0', pitch: 1.4, look: { haut: 0x3fb86a, cheveux: 0xd8862a, taille: .8, salopette: 1 }, parler: dit(["Tu viens de la ville ? En voiture ? Trop bien ! La route va jusqu'aux montagnes de neige.", "On peut entrer dans toutes les maisons. Même la mienne ! Mais range tes bottes.", "Appuie sur M pour voir la carte. Les endroits que tu as visités s'allument !"]) });
    P({ id: 'tv-v2', l: 'val', p: [-9, 6], nom: 'Gaston', ico: '🧑‍🌾', col: '#8a5a1a', pitch: .75, look: { haut: 0xc8503a, salopette: 1, chapeau: 'paille', barbe: 0x8a5a2a }, yaw: -PI / 2, parler: dit(["Mes tournesols regardent toujours le soleil. Moi je regarde toujours mes tournesols.", "Le vieux château, à l'est, on dit qu'un ours y habitait. Un ours ROI, rien que ça !", "À l'auberge, il y a toujours de la place pour les explorateurs."]) });
    // --- Rive-Miroir ---
    P({ id: 'tv-nenu', l: 'miroir', p: [21, 2], nom: 'Nénuphar', ico: '🎣', col: '#1f8a8a', pitch: .85, look: { haut: 0x2f9a9a, bas: 0x4a5a3a, chapeau: 'paille', barbe: 0xe8e8e8 }, yaw: -PI / 2, marque: function () { return s().dame ? null : '!'; }, parler: function (n) { n.dire(s().dame ? "J'entends la Dame chanter, le soir. Le lac n'a jamais été aussi beau." : "Tu vois la tour, au milieu du lac ? La Dame du Lac y vit. Elle a oublié sa chanson... Nage jusqu'à elle ! Le ponton est juste là."); } });
    P({ id: 'tv-m2', l: 'miroir', p: [15, -10], nom: 'Coline', ico: '👧', col: '#c04a8a', pitch: 1.4, look: { haut: 0xff8ad0, cheveux: 0x4a2a1a, couettes: 1, taille: .8 }, parler: dit(["J'ai compté 14 canards. Et un très gros. C'était mon papa qui nageait.", "Il y a des cabanes partout autour du pays. Une exploratrice y a laissé des pages de son carnet !"]) });
    P({ id: 'tv-dame', l: 'tour', p: [1, 0], nom: 'La Dame du Lac', ico: '🧜‍♀️', col: '#3a8ad8', pitch: 1.35, look: { peau: 0xcfeaff, haut: 0x5ac8e8, bas: 0x3a8ad8, cheveuxLongs: 1, cheveux: 0x7fe0ff, chapeau: 'couronne', couleurChapeau: 0xffffff }, marque: function () { return s().dame ? null : '!'; }, parler: function (n) { if (s().dame) { n.dire("Merci d'avoir retrouvé ma chanson. Tant que je chante, l'eau te portera plus vite."); return; } if (CH.on) { chanter(); n.dire('Écoute encore...'); return; } n.dire("Ma chanson est cachée dans ces 4 pierres. Regarde bien lesquelles s'allument, puis touche-les dans le même ordre !", 7); CH.on = 1; CH.tour = 0; O.game.later(4, chanter); } });
    // --- Haut-Pic ---
    P({ id: 'tv-flocon', l: 'hautpic', p: [5, 4], nom: 'Vieux Flocon', ico: '🏔️', col: '#4a6ab0', pitch: .65, look: { haut: 0xb03a3a, bas: 0x4a3a2a, barbe: 0xffffff, moustache: 0xffffff, chapeau: 'bandana', couleurChapeau: 0x3a6ab0, taille: 1.1 }, marque: function () { return s().chevres ? null : '!'; }, parler: function (n) { var k = nb(s().chev); if (s().chevres) { n.dire('Flocon, Praline et Zigzag sont rentrées. Elles ont mangé mon chapeau. Je suis si heureux !'); return; } n.dire(k ? 'Encore ' + (3 - k) + ' ! Cherche là où il y a une cabane ou une tour dans la montagne.' : "Mes 3 chèvres sont parties dans la montagne ! Flocon aime le lac glacé, à l'ouest. Zigzag grimpe vers la cabane de la Guetteuse, tout en haut à l'est. Praline dort au Guet du Nord. Caresse-les, elles te suivront jusqu'ici !", 9); } });
    P({ id: 'tv-h2', l: 'hautpic', p: [-8, -4], nom: 'Sorbet', ico: '🧒', col: '#3a9ad8', pitch: 1.4, look: { haut: 0x3fb8ff, cheveux: 0xffd98a, foulard: 0xff5a5a, taille: .8 }, parler: dit(["Mon bonhomme de neige n'a pas de tête. J'ai mis un bloc noir. Il fait un peu peur.", "Du haut du grand pic, on voit le désert ! Papa dit qu'il ne faut jamais y aller sans gourde."]) });
    // --- Bois-Perché ---
    P({ id: 'tv-liane', l: 'perche', p: [3, 30], nom: 'Liane', ico: '🧝‍♀️', col: '#2f8a3a', pitch: 1.25, look: { peau: 0xb87a4a, haut: 0x3f9a4a, bas: 0x6a4a2a, cheveuxLongs: 1, cheveux: 0x8a3a1a, chapeau: 'bandana', couleurChapeau: 0xffd34d }, yaw: PI, marque: function () { return s().luc ? null : nb(s().lu) >= 5 ? '?' : '!'; }, parler: function (n) { if (s().luc) { appelerLuciole(n); return; } if (nb(s().lu) >= 5) { s().luc = 1; n.dire("Les 5 lanternes vivantes ! La forêt brille de nouveau. L'une d'elles veut rester avec toi : parle-moi, et elle te montrera un lieu que tu ne connais pas."); O.bravo({ title: 'LA FORÊT S\'ALLUME !', text: '✨ Les 5 lucioles sont rentrées', sub: 'Parle à Liane : une luciole te guidera vers un lieu inconnu', color: '#c8ff7a' }, REG.PIECES.lucioles); O.medaille('tv-lucioles', 'Ami des lucioles', '✨', 'Ramener les 5 lucioles de Bois-Perché'); return; } n.dire("Nos lucioles géantes se sont sauvées dans les grands arbres ! Elles sont joueuses : quand tu approches, elles filent. Suis-les, elles se fatiguent vite. Il en manque " + (5 - nb(s().lu)) + "."); } });
    P({ id: 'tv-p2', l: 'perche', p: [4, 3, 33], nom: 'Glandu', ico: '🐿️', col: '#8a5a2a', pitch: 1.5, look: { haut: 0x8a5a2a, bas: 0x5a3a1a, cheveux: 0xc86a2a, taille: .85 }, parler: dit(["Bravo, tu es monté ! Ici, on ne descend que pour les anniversaires.", "Ne regarde pas en bas. Ou alors si, c'est joli."]) });
    // --- le Château du Roi Ours ---
    var roi = OC.perso(K, { peau: 0x9a6a42, haut: 0x7a2a8a, bas: 0x5a2a6a, cheveux: 0x8a5a34, barbe: 0x8a5a34, nez: 0x3a2418, taille: 1.6, chapeau: 'couronne', ceinture: 0xffd34d });
    P({ id: 'tv-roi', l: 'chateau', p: [1, -19], modele: roi, nom: 'Le Roi Ours', ico: '🐻', col: '#7a2a8a', pitch: .5, marque: function () { return s().roi ? null : nb(s().cour) >= 3 && s().roi < 1 ? '?' : '!'; }, yaw: PI, parler: function (n) {
      if (s().roi) { n.dire("Mon royaume est en ruine, mais mon trône a un ami. Reviens goûter quand tu veux ! Un jour, tu verras peut-être ce château ENTIER..."); return; }
      if (nb(s().cour) < 3) { n.dire("GRRR... Oh, pardon ! Je suis le fantôme du Roi Ours. Des armures vides ont pris mes 3 couronnes : une dans la chapelle, une dans la grande salle, une dans la tour du nord-est. Rapporte-les-moi !", 9); return; }
      n.dire("Mes couronnes ! Mais leur chef, le Chevalier Vide, dort dans la crypte, sous mes pieds. L'escalier est derrière moi, à gauche. Réveille-le... et rendors-le pour de bon !", 9); } });
    // --- la Grande Arène ---
    P({ id: 'tv-gradus', l: 'colisee', p: [5, -37], nom: 'Maître Gradus', ico: '🏛️', col: '#b03a2a', pitch: .7, look: { haut: 0xf4f0e6, bas: 0xf4f0e6, ceinture: 0xb03a2a, foulard: 0xb03a2a, chapeau: 'casque', couleurChapeau: 0xc8a030, barbe: 0x5a4a3a }, marque: function () { return s().arene >= 3 ? null : '!'; }, parler: dit(["Bienvenue à la Grande Arène ! Entre par la porte de l'est ou de l'ouest et frappe le gong. Mes combattants de bois adorent les visiteurs.", "3 manches ! À la dernière, tu verras Toupix. Il tourne. Beaucoup.", "Autrefois, 10 000 personnes criaient ici. Aujourd'hui, il y a moi. Je crie fort."]) });
    P({ id: 'tv-prof', l: 'jaguar', p: [-6, 28], nom: 'Professeur Mousse', ico: '🔎', col: '#3a7a3a', pitch: .95, look: { haut: 0xc8b07a, bas: 0x8a7a4a, chapeau: 'paille', lunettes: 1, moustache: 0x6a4a2a }, yaw: PI, marque: function () { return s().jag ? null : '!'; }, parler: dit(["Ce couloir mène à la chambre du Jaguar. Des dalles s'allument, puis s'éteignent. Mémorise le chemin, et traverse !", "Si tu te trompes, pas de panique : le jaguar te renvoie juste au début. Il est joueur."]) });
  }

  // =====================================================================================
  //  4. LES MISSIONS
  // =====================================================================================
  // ---------- les ailes du moulin ----------
  var AILES = { sud: [-320, 22, -692], tour: [-345, 23, -945], arene: [-130, 22, -800] }, voile = null;
  function moulin() {
    var A = [[.3, 5.6, .12, 0, 2.8, 0, 0x8a5c32], [1.5, 4.4, .06, .7, 3.2, 0, 0xfff4e0], [1.5, .1, .1, .7, 1.4, 0, 0x8a5c32], [1.5, .1, .1, .7, 3.2, 0, 0x8a5c32], [1.5, .1, .1, .7, 5, 0, 0x8a5c32]];
    voile = new K.Group(); K.Ln(voile, [[.7, .7, 1.4, 0, 0, .4, 0x6a4526]]); voile.b = []; for (var i = 0; i < 4; i++) { var b = K.Ln(voile, A); b.rotation.z = i * PI / 2; voile.b.push(b); } voile.position.set(-262, 33, -784.2); voile.rotation.y = PI; voile.scale.setScalar(1.35); O.racine.add(voile); DECOR.push({ g: voile, x: -262, z: -795, r: 240 });
    Object.keys(AILES).forEach(function (id) { var q = AILES[id]; O.objet({ boites: A.map(function (b) { b = b.slice(); return [b[0] * .4, b[1] * .4, .12, b[3] * .4, b[4] * .4 - .4, 0, b[6]]; }), x: q[0] + .5, y: q[1], z: q[2] + .5, rayon: 2.2, couleur: 0xfff4e0, visible: function () { return !S().ailes[id] && !S().moulin; }, unique: false, pris: function () { S().ailes[id] = 1; O.toast('🌾 Une aile de moulin ! ' + nb(S().ailes) + ' / 3', '#ffe9a8', true); O.sauver(); } });
      OU.groupe({ x: q[0], z: q[2], r: 34, n: 2, si: function () { return !S().ailes[id] && !S().moulin; }, f: function (i) { return corbeau(q[0], q[2], q[1] + 7, i); } }); });
  }
  function corbeau(x, z, y, i) {
    return OU.monstre({ type: 'corbeau', nom: "Corbeau d'ombre", hp: REG.CORBEAU_PV, w: .9, h: .8, modele: mCorbeau(), x: x + (i ? 5 : -5), z: z + 4, esprit: function (e, dt, j, ds, dx, dz) {
      var m = e.mem, p = j.pos, a = e.t * .9 + i * PI, tx, ty, tz, vit = 7; if (!m.pique && ds < 30 && e.t > (m.next || 2 + i * 1.5)) { m.pique = 1; m.fin = e.t + 2.4; } if (m.pique) { tx = p.x; ty = p.y + 1; tz = p.z; vit = 9; if (OU.mordre(e, j, 7, 1.6) || e.t > m.fin) { m.pique = 0; m.next = e.t + 3 + al() * 2; } } else { tx = x + cos(a) * 8; tz = z + sin(a) * 8; ty = y + sin(e.t * 2) * .8; if (ds < 30) { tx = p.x + cos(a) * 9; tz = p.z + sin(a) * 9; ty = p.y + 6; } }
      var ux = tx - e.pos.x, uy = ty - e.pos.y, uz = tz - e.pos.z, l = hyp(ux, uy, uz) || 1, pas = min(l, vit * dt); e.pos.x += ux / l * pas; e.pos.y += uy / l * pas; e.pos.z += uz / l * pas; e.yaw = Math.atan2(-ux, -uz); OU.tourner(e, dt); e.model.rotation.x = m.pique ? -.4 : 0; var q = e.model.userData.p, b = sin(e.t * (m.pique ? 6 : 13)) * .7; q.e.rotation.z = b; q.f.rotation.z = -b; void dx; void dz; return true; } });
  }
  // ---------- la chanson de la Dame du Lac ----------
  var CH = { on: 0, tour: 0, seq: [], p: 0, joue: -1, g: [] }, NOTES = [.8, 1, 1.2, 1.5], CC = [0xff5a7a, 0xffd34d, 0x5ae08a, 0x5ab8ff];
  function chanson() { var l = L('tour'); for (var i = 0; i < 4; i++) { var a = PI / 4 + i * PI / 2, x = l.x + cos(a) * 8.6, z = l.z + sin(a) * 8.6, g = new K.Group(), mt = new K.Lambert({ color: CC[i], emissive: CC[i], emissiveIntensity: .15 }), m = new K.Mesh(new K.Box(1.2, 2.2, 1.2), mt); m.position.y = 1.1; g.add(m); K.Ln(g, [[1.6, .3, 1.6, 0, .15, 0, 0x5a6474], [1.4, .2, 1.4, 0, 2.3, 0, 0x5a6474]]); g.position.set(x, 22, z); O.racine.add(g); DECOR.push({ g: g, x: x, z: z, r: 120 }); CH.g.push({ x: x, z: z, mt: mt, l: 0 }); } }
  function sonner(i) { CH.g[i].l = .55; O.son('pickup', { pitch: NOTES[i] }); }
  function chanter() { if (S().dame) return; if (CH.seq.length !== CH.tour + 3) { CH.seq = []; for (var i = 0; i < CH.tour + 3; i++) { var n = bas(al() * 4); CH.seq.push(n === CH.seq[i - 1] ? (n + 1) % 4 : n); } } CH.p = 0; CH.joue = 0; CH.t = .6; }
  function vieChanson(dt) {
    CH.g.forEach(function (g) { g.l = max(0, g.l - dt); g.mt.emissiveIntensity = .15 + g.l * 3; }); if (!CH.on || S().dame) return; var p = G.player.pos, l = L('tour'); if (hyp(p.x - l.x, p.z - l.z) > 40) { CH.on = 0; return; }
    if (CH.joue >= 0) { CH.t -= dt; if (CH.t <= 0) { if (CH.joue < CH.seq.length) { sonner(CH.seq[CH.joue]); CH.joue++; CH.t = .75; } else { CH.joue = -1; O.toast('🎵 À toi ! Touche les pierres dans le même ordre', '#bff0ff'); } } return; }
    for (var i = 0; i < 4; i++) if (hyp(p.x - CH.g[i].x, p.z - CH.g[i].z) < 2.4 && O.pressE('toucher la pierre 🎵')) { sonner(i); if (CH.seq[CH.p] === i) { if (++CH.p >= CH.seq.length) { CH.tour++; if (CH.tour >= 3) { CH.on = 0; S().dame = 1; O.donner('palmes'); O.bravo({ title: 'LA CHANSON RETROUVÉE !', text: '🎵 La Dame du Lac chante de nouveau', sub: 'Elle t\'offre ses palmes : tu nages plus vite', color: '#7fe0ff' }, REG.PIECES.dame); O.medaille('tv-dame', 'Musicien du lac', '🎵', 'Retrouver la chanson de la Dame du Lac'); } else { O.toast('✨ Bravo ! ' + CH.tour + ' / 3. Écoute la suite...', '#bff0ff', true); G.later(1.6, chanter); } } } else { O.toast('🎵 Presque ! Écoute encore une fois', '#ffd0a0'); G.later(1.2, chanter); } break; }
  }
  // ---------- les 3 chèvres ----------
  var CHV = {};
  function chevres() { [['flocon', 'Flocon', -365, -1277, -7, 14], ['praline', 'Praline', -321, -1365, 7, 16], ['zigzag', 'Zigzag', -72, -1378, 0, 18]].forEach(function (q) { var g = bete('chevre'); g.scale.setScalar(1.15); O.racine.add(g); CHV[q[0]] = { g: g, nom: q[1], x: q[2], z: q[3], x0: q[2], z0: q[3], y: OC.fond(q[2], q[3]), bx: L('hautpic').x + q[4], bz: L('hautpic').z + q[5], suit: false, mark: K.beam(0xffffff, 14, .3) }; g.add(CHV[q[0]].mark); }); }
  function vieChevres(dt) {
    var p = G.player.pos, l = L('hautpic'); for (var id in CHV) {
      var c = CHV[id], rentre = !!(S().chev[id] || S().chevres), m = false; if (rentre && !c.fini) { c.fini = 1; c.x = c.bx; c.z = c.bz; c.y = l.h; c.suit = false; }
      var d = hyp(p.x - c.x, p.z - c.z); c.g.visible = d < 130; c.mark.visible = !rentre && !c.suit; if (d > 130 && !c.suit) continue;
      if (c.suit) { if (d > 45) { c.x = p.x + 3; c.z = p.z + 3; c.y = OU.sol(c.x, c.z, p.y); d = 4; } if (d > 3.2) { var vt = min(12, d * 1.6), nx = c.x + (p.x - c.x) / d * vt * dt, nz = c.z + (p.z - c.z) / d * vt * dt; c.x = nx; c.z = nz; c.yaw = Math.atan2(-(p.x - c.x), -(p.z - c.z)); m = true; } var y = OU.sol(c.x, c.z, max(c.y, p.y)); c.y += (y - c.y) * min(1, dt * 10);
        if (hyp(c.x - l.x, c.z - l.z) < 26) { c.suit = false; S().chev[id] = 1; O.eclat(c.x, c.y + 1, c.z, [0xffffff, 0xffd34d], 30); O.toast('🐐 ' + c.nom + ' est rentrée ! ' + nb(S().chev) + ' / 3', '#dff6ff', true); O.son('pickup'); finChevres(); O.sauver(); } }
      else if (!rentre && d < 3 && abs(p.y - c.y) < 4 && O.pressE('caresser ' + c.nom + ' 🐐')) { c.suit = true; O.son('villager', { pitch: 1.7 }); O.toast('🐐 Bêêê ! ' + c.nom + ' te suit. Ramène-la à Haut-Pic !', '#dff6ff', true); }
      c.g.position.set(c.x, c.y + (m ? abs(sin(T * 9)) * .15 : 0), c.z); if (c.yaw != null) c.g.rotation.y = c.yaw; pattes(c.g, T, m); }
  }
  function finChevres() { if (nb(S().chev) >= 3 && !S().chevres) { S().chevres = 1; O.bravo({ title: 'TOUTES RENTRÉES !', text: '🐐 Flocon, Praline et Zigzag sont au chaud', sub: 'Vieux Flocon te remercie', color: '#dff6ff' }, REG.PIECES.chevres); O.medaille('tv-chevres', 'Berger des sommets', '🐐', 'Ramener les 3 chèvres de Haut-Pic'); } }
  // ---------- les lucioles ----------
  var LUC = [];
  function lucioles() { var l = L('perche'); for (var i = 0; i < 5; i++) { var a = .5 + i * 1.22, r = 58 + i % 3 * 9, P = []; for (var k = 0; k < 3; k++) { var b = a + k * .3; P.push([l.x + cos(b) * (r - k * 9), l.z + sin(b) * (r - k * 9)]); } var g = new K.Group(), mt = new K.Basic({ color: 0xe8ff8a }), m = new K.Mesh(new K.Box(.5, .5, .5), mt); g.add(m); K.Ln(g, [[.4, .3, .5, 0, 0, -.44, 0x4a3a2a], [.7, .04, .3, -.4, .26, -.1, 0xdff6ff, 0, 0, .4], [.7, .04, .3, .4, .26, -.1, 0xdff6ff, 0, 0, -.4]]); g.add(K.beam(0xc8ff7a, 16, .25)); O.racine.add(g); LUC.push({ g: g, P: P, i: 0, x: P[0][0], z: P[0][1], y: OC.fond(P[0][0], P[0][1]) + 1.6 }); } }
  function vieLucioles(dt) {
    var p = G.player.pos, loin = hyp(p.x - 60, p.z + 1290) > 170; LUC.forEach(function (u, n) {
      u.g.visible = !S().lu[n] && !S().luc && !loin; if (!u.g.visible) return; var q = u.P[u.i], dx = q[0] - u.x, dz = q[1] - u.z, d = hyp(dx, dz), ty = OC.fond(u.x, u.z) + 1.7 + sin(T * 2 + n) * .35; if (d > .2) { var pas = min(d, 9 * dt); u.x += dx / d * pas; u.z += dz / d * pas; } u.y += (ty - u.y) * min(1, dt * 4); u.g.position.set(u.x, u.y, u.z); u.g.rotation.y = T * 1.5;
      var j = hyp(p.x - u.x, p.z - u.z); if (d < 1 && j < 5 && u.i < 2) { u.i++; O.son('pickup', { pitch: 1.6 }); O.eclat(u.x, u.y, u.z, [0xe8ff8a], 10); } else if (j < 2 && abs(p.y - u.y) < 5) { S().lu[n] = 1; O.eclat(u.x, u.y, u.z, [0xe8ff8a, 0xffffff], 30); O.son('pickup'); O.toast('✨ Une luciole ! ' + nb(S().lu) + ' / 5', '#e8ff8a', true); O.sauver(); } });
  }
  // la luciole guide : elle file vers le lieu inconnu le plus proche
  var GUI = null;
  function appelerLuciole(n) { var p = G.player.pos, b = null, bd = 1e9; MT.LIEUX.forEach(function (l) { if (S().vu[l.id] || l.type === 'nid') return; var d = hyp(p.x - l.x, p.z - l.z); if (d < bd) { bd = d; b = l; } }); if (!b) { n.dire('Tu connais déjà tous nos secrets ! Même moi, je ne les connais pas tous.'); return; } n.dire('Suis-la ! Elle a senti quelque chose : « ' + b.nom + ' ».'); if (!GUI) { GUI = { g: new K.Group() }; GUI.g.add(new K.Mesh(new K.Box(.45, .45, .45), new K.Basic({ color: 0xe8ff8a }))); GUI.g.add(K.beam(0xc8ff7a, 20, .35)); O.racine.add(GUI.g); } GUI.l = b; GUI.t = 420; }
  function vieGuide(dt) { if (!GUI) return; GUI.t -= dt; var p = G.player.pos, l = GUI.l; GUI.g.visible = GUI.t > 0; if (GUI.t <= 0) return; var dx = l.x - p.x, dz = l.z - p.z, d = hyp(dx, dz) || 1; if (d < 22) { GUI.t = 0; O.toast('✨ La luciole a trouvé : ' + l.nom + ' !', '#e8ff8a', true); return; } var r = 7 + sin(T * 1.3) * 2; GUI.g.position.set(p.x + dx / d * r, p.y + 2.2 + sin(T * 3) * .3, p.z + dz / d * r); }
  // ---------- la couronne du Roi Ours ----------
  function chateau() {
    var l = L('chateau'), C = { chapelle: [27, -5], salle: [-30, 15], tour: [40, -40] };
    Object.keys(C).forEach(function (id, i) { var q = C[id]; O.objet({ boites: [[.8, .2, .8, 0, 0, 0, 0xffd34d], [.16, .4, .16, -.3, .25, -.3, 0xffd34d], [.16, .4, .16, .3, .25, -.3, 0xffd34d], [.16, .4, .16, -.3, .25, .3, 0xffd34d], [.16, .4, .16, .3, .25, .3, 0xffd34d], [.18, .18, .1, 0, .02, -.42, [0xff4a5a, 0x4ab8ff, 0x5ae08a][i]]], x: l.x + q[0] + .5, y: l.h, z: l.z + q[1] + .5, rayon: 2.2, visible: function () { return !S().cour[id] && !S().roi; }, unique: false, pris: function () { S().cour[id] = 1; O.toast('👑 Une couronne du Roi Ours ! ' + nb(S().cour) + ' / 3', '#ffd34d', true); O.sauver(); } });
      OU.groupe({ x: l.x + q[0], z: l.z + q[1], r: 22, loin: 90, n: 2, si: function () { return !S().cour[id] && !S().roi; }, f: function (k) { return armure(l.x + q[0] + (k ? 2 : -2), l.z + q[1] + (id === 'tour' ? 1 : 4), l.h); } }); });
    var zd = l.z - 15, yc = l.h - 12; OU.groupe({ x: l.x, z: zd, r: 11, loin: 60, n: 1, pause: 8, si: function () { return !S().roi && nb(S().cour) >= 3 && G.player.pos.y < yc + 4; }, f: function () { return chevalier(l.x, zd, yc); } });
    O.coffre({ x: l.x + .5, y: yc, z: zd - 8, texte: 'ouvrir le trésor du Roi 👑', ouvert: function () { return !!S().cof.roi; }, verrou: function () { return S().roi ? null : '🔒 Le Chevalier Vide garde ce coffre'; }, ouvrir: function () { S().cof.roi = 1; O.bravo({ title: 'LE TRÉSOR DU ROI OURS', text: '👑 Il contenait surtout... du miel. Et des pièces !', color: '#ffd34d' }, 300); O.soigner(); } });
  }
  function armure(x, z, y) { return OU.monstre({ type: 'armure', nom: 'Armure vide', hp: REG.ARMURE_PV, w: .7, h: 2.4, vitesse: 2.6, degats: 9, portee: 2.1, vue: 20, y: y, modele: mArmure(1), x: x + .5, z: z + .5, anim: animArmure }); }
  function chevalier(x, z, y) {
    O.popup({ title: 'LE CHEVALIER VIDE', text: '⚔️ Il lève son épée : recule ! Quand elle se plante dans le sol, attaque !', color: '#5ff0ff' }); O.son('gate');
    return OU.monstre({ type: 'chevalier', nom: 'Le Chevalier Vide', hp: REG.CHEVALIER_PV, boss: true, w: 1.3, h: 4, y: y, modele: mArmure(1.7, true), x: x + .5, z: z + .5, esprit: function (e, dt, j, ds, dx, dz) {
      var m = e.mem, p = j.pos, q = e.model.userData.p; m.c = (m.c || 0) + dt; m.ph = m.ph || 'suit'; if (p.y > y + 6) return true;
      if (m.ph === 'suit') { if (ds > 2.4) OU.avancer(e, dx / ds, dz / ds, 3.1, dt); e.yaw = Math.atan2(-dx, -dz); animArmure(e, dt, true); if (m.c > 2.2 && ds < 5.5) { m.ph = 'leve'; m.c = 0; m.x = p.x; m.z = p.z; O.son('charge'); } }
      else if (m.ph === 'leve') { q.d.rotation.x = 2.6; if (m.c > .85) { m.ph = 'plante'; m.c = 0; q.d.rotation.x = -.2; O.eclat(m.x, y + .3, m.z, [0x9aa6b8, 0xffffff, 0x5ff0ff], 36); O.son('hit'); if (G.effects.addShake) G.effects.addShake(.35); if (hyp(p.x - m.x, p.z - m.z) < 2.4) j.hurt(18, e.pos.clone()); } }
      else { if (m.c > (e.hp < REG.CHEVALIER_PV / 2 ? 1.1 : 1.9)) { m.ph = 'suit'; m.c = e.hp < REG.CHEVALIER_PV / 2 ? 1.2 : 0; } }
      OU.tourner(e, dt); return true; }, mort: function () { S().roi = 1; O.bravo({ title: 'LE ROI OURS EST LIBRE !', text: '🐻 Le Chevalier Vide s\'est endormi pour de bon', sub: 'Son trésor est au fond de la crypte', color: '#ffd34d' }, REG.PIECES.roi); O.medaille('tv-roi', 'Chevalier du Roi Ours', '🐻', 'Vaincre le Chevalier Vide'); } });
  }
  // ---------- la Grande Arène ----------
  var AR = { on: 0, L: [] };
  function arene() { var l = L('colisee'), g = new K.Group(); K.Ln(g, [[.3, 3.4, .3, -1.4, 1.7, 0, 0x8a3a2a], [.3, 3.4, .3, 1.4, 1.7, 0, 0x8a3a2a], [3.6, .3, .4, 0, 3.4, 0, 0xc8503a], [1.8, 1.8, .16, 0, 1.9, 0, 0xffc93c], [1.3, 1.3, .2, 0, 1.9, 0, 0xffe08a], [.5, .5, .26, 0, 1.9, 0, 0xffc93c]]); g.position.set(l.x + .5, l.h, l.z + 9); O.racine.add(g); DECOR.push({ g: g, x: l.x, z: l.z, r: 130 }); }
  function manche(n) { var l = L('colisee'), k = n === 0 ? 3 : n === 1 ? 4 : 1, i; AR.L = []; AR.n = n; O.popup({ title: 'MANCHE ' + (n + 1) + ' / 3', text: n === 2 ? '🌀 Voici TOUPIX ! Quand il a le tournis, attaque !' : '🏛️ Bats les combattants de bois !', color: '#ff8a5a' }); O.son('gate');
    for (i = 0; i < k; i++) { var a = i / k * TAU + .6, x = l.x + cos(a) * 14, z = l.z + sin(a) * 9; AR.L.push(n === 2 ? toupix(l.x, l.z - 8, l.h) : OU.monstre({ type: 'mannequin', nom: 'Combattant de bois', hp: 45 + n * 20, w: .7, h: 2.2, vitesse: 3 + n * .6, degats: 7, portee: 1.9, vue: 50, y: l.h, modele: mMannequin(1, n ? 0x3a6ab0 : 0xb03a2a), x: x, z: z, anim: animArmure })); } }
  function toupix(x, z, y) { return OU.monstre({ type: 'toupix', nom: 'Toupix', hp: 700, boss: true, w: 1.3, h: 3.6, y: y, modele: mMannequin(1.7, 0xffc93c), x: x, z: z, esprit: function (e, dt, j, ds, dx, dz) { var m = e.mem, l = L('colisee'); m.c = (m.c || 0) + dt; if (!m.tour) { e.model.rotation.z = sin(e.t * 5) * .12; e.yaw = Math.atan2(-dx, -dz); OU.tourner(e, dt); if (m.c > 2) { m.tour = 1; m.c = 0; m.ux = dx / ds; m.uz = dz / ds; O.son('charge'); } } else { e.model.rotation.z = 0; e.model.rotation.y += dt * 16; var nx = e.pos.x + m.ux * 10 * dt, nz = e.pos.z + m.uz * 10 * dt; if (hyp((nx - l.x) / 19, (nz - l.z) / 14) > 1) { m.ux = dx / ds; m.uz = dz / ds; m.reb = (m.reb || 0) + 1; O.eclat(e.pos.x, y + 1, e.pos.z, [0xd8a868, 0xffffff], 14); } else { e.pos.x = nx; e.pos.z = nz; } OU.mordre(e, j, 14, 2.6); if (m.c > 5) { m.tour = 0; m.c = e.hp < 350 ? .8 : 0; O.toast('💫 Toupix a le tournis !', '#ffe066'); } } return true; } }); }
  function vieArene() {
    var l = L('colisee'), p = G.player.pos, d = hyp(p.x - l.x, p.z - l.z); if (!AR.on) { if (d < 14 && hyp(p.x - l.x - .5, p.z - l.z - 9) < 3 && O.pressE(S().arene >= 3 ? 'rejouer l\'arène 🏛️' : 'frapper le gong 🏛️')) { AR.on = 1; manche(S().arene >= 3 ? 0 : S().arene); } return; }
    if (d > 60 || G.player.dead) { AR.L.forEach(function (e) { if (!e.dead) e.die(true); }); OU.menage(); AR.on = 0; return; }
    if (AR.L.length && AR.L.every(function (e) { return e.dead; })) { AR.L = []; var n = AR.n + 1, deja = S().arene >= 3; if (n > S().arene) S().arene = n; if (n < 3) { O.toast('🏆 Manche gagnée ! La suivante arrive...', '#ffe066', true); O.soigner(); G.later(4, function () { if (AR.on) manche(n); }); } else { AR.on = 0; O.bravo({ title: 'CHAMPION DE L\'ARÈNE !', text: '🏛️ Maître Gradus crie comme 10 000 personnes', color: '#ffd34d' }, deja ? 60 : REG.PIECES.arene); O.medaille('tv-arene', 'Champion de l\'arène', '🏛️', 'Gagner les 3 manches de la Grande Arène'); } O.sauver(); }
  }
  // ---------- le chemin du Jaguar : 5 colonnes, 5 rangées, un chemin à mémoriser ----------
  var JA = { d: [], ch: [], pas: -1, t: 0, vu: 0 };
  function jaguar() { var l = L('jaguar'), i, j; for (j = 0; j < 5; j++) for (i = 0; i < 5; i++) { var mt = new K.Lambert({ color: 0x5a6a5a, emissive: 0x3aff8a, emissiveIntensity: 0 }), m = new K.Mesh(new K.Box(2.7, .12, 2.3), mt); m.position.set(l.x + .5 + (i - 2) * 3, l.h + .07, l.z + 5.5 - j * 2.6); O.racine.add(m); DECOR.push({ g: m, x: l.x, z: l.z, r: 45 }); JA.d.push({ mt: mt, l: 0, r: 0 }); }
    var g = new K.Group(); K.Ln(g, [[2.4, 2, 1.4, 0, 1, 0, 0x8a918c], [1.9, 1.5, 1.4, 0, 2.6, -.3, 0xd8a03a], [.4, .5, .3, -.7, 3.5, -.3, 0xd8a03a], [.4, .5, .3, .7, 3.5, -.3, 0xd8a03a], [.9, .6, .4, 0, 2.2, -1.1, 0xf4e0b0], [.3, .2, .2, 0, 2.5, -1.3, 0x14101c], [.3, .3, .1, -.5, 2.9, -1.02, 0x3aff8a], [.3, .3, .1, .5, 2.9, -1.02, 0x3aff8a], [.3, .3, .1, -.7, 2.2, -1.02, 0x5a3a1a], [.3, .3, .1, .7, 2.2, -1.02, 0x5a3a1a]]); g.position.set(l.x + 7.5, l.h, l.z + 8); g.rotation.y = -.5; g.scale.setScalar(.7); O.racine.add(g); DECOR.push({ g: g, x: l.x, z: l.z, r: 45 });
    O.coffre({ x: l.x + .5, y: l.h, z: l.z - 8, texte: 'prendre le Masque du Jaguar 🐆', ouvert: function () { return !!S().jag; }, verrou: function () { return JA.pas >= 5 || S().jag ? null : '🐆 Il faut suivre le chemin des dalles !'; }, ouvrir: function () { S().jag = 1; O.bravo({ title: 'LE MASQUE DU JAGUAR !', text: '🐆 Tu as la mémoire d\'un grand chasseur', color: '#3aff8a' }, REG.PIECES.jaguar); O.medaille('tv-jaguar', 'Mémoire de Jaguar', '🐆', 'Traverser la chambre du Jaguar'); } }); }
  function tirerChemin() { var i = 1 + bas(al() * 3), C = [], j; for (j = 0; j < 5; j++) { C.push(i); i = max(0, min(4, i + (al() < .5 ? -1 : 1) * (al() < .8 ? 1 : 0))); } JA.ch = C; }
  function vieJaguar(dt) {
    var l = L('jaguar'), p = G.player.pos, i; if (hyp(p.x - l.x, p.z - l.z) > 14 || p.y > l.h + 5 || p.y < l.h - 1) { JA.vu = 0; return; }
    JA.d.forEach(function (q) { q.l = max(0, q.l - dt); q.mt.emissiveIntensity = q.l > 0 || q.ok ? 1.1 : 0; }); if (S().jag) return;
    if (!JA.vu) { JA.vu = 1; tirerChemin(); JA.pas = 0; JA.show = -1; O.toast('🐆 Regarde bien les dalles qui s\'allument...', '#3aff8a', true); JA.t = 1.6; }
    if (JA.show < 5) { JA.t -= dt; if (JA.t <= 0) { JA.show++; JA.t = .7; if (JA.show < 5) { JA.d[JA.show * 5 + JA.ch[JA.show]].l = 1.5; O.son('pickup', { pitch: 1 + JA.show * .12 }); } else O.toast('🐾 À toi ! Une dalle par rangée', '#3aff8a', true); } return; }
    if (hyp(p.x - l.x - 7.5, p.z - l.z - 8) < 3 && O.pressE('demander au jaguar de recommencer 🐆')) { JA.d.forEach(function (q) { q.ok = 0; }); JA.pas = 0; JA.show = -1; JA.t = .6; return; }
    var j = rond((l.z + 5.5 - p.z) / 2.6), c = rond((p.x - l.x - .5) / 3) + 2; if (j < 0 || j > 4 || abs(l.z + 5.5 - j * 2.6 - p.z) > 1 || c < 0 || c > 4 || JA.pas >= 5 || j < JA.pas) { if (JA.pas < 5 && j > 4 && p.z > l.z - 7) renvoi(); return; }
    if (j === JA.pas && c === JA.ch[j]) { JA.d[j * 5 + c].ok = 1; JA.pas++; O.son('pickup', { pitch: 1 + j * .15 }); if (JA.pas >= 5) O.toast('🐆 Le chemin est complet ! Le coffre est à toi', '#3aff8a', true); } else renvoi();
    function renvoi() { O.son('hit'); O.toast('🐾 Raté ! Le jaguar te renvoie au début. Regarde encore...', '#ffd0a0', true); O.fondu(function () { O.tp(l.x - 6, l.h + .1, l.z + 8.6, 0); }); JA.d.forEach(function (q) { q.ok = 0; }); JA.pas = 0; JA.show = -1; JA.t = 2.4; }
  }
  // ---------- le carnet d'Églantine et les coffres ----------
  function carnet() {
    for (var i = 1; i <= 8; i++) (function (i) { var l = L('c' + i); O.objet({ boites: [[.6, .06, .8, 0, 0, 0, 0xfff4d8], [.5, .07, .04, 0, .01, -.2, 0x5a3a1e], [.5, .07, .04, 0, .01, 0, 0x5a3a1e], [.4, .07, .04, -.05, .01, .2, 0x5a3a1e]], x: l.x + .5, y: l.h, z: l.z + .5, rayon: 1.6, couleur: 0xfff4d8, hauteurFaisceau: 14, visible: function () { return !S().pages[i]; }, unique: false, pris: function () { S().pages[i] = 1; var n = nb(S().pages); O.popup({ title: 'CARNET D\'ÉGLANTINE ' + n + ' / 8', text: '📖 ' + PAGES[i - 1], color: '#ffe9a8' }); if (n >= 8 && !S().livre) { S().livre = 1; G.later(9, function () { O.bravo({ title: 'CARNET COMPLET !', text: '📖 Tu connais toute l\'histoire du Roi Ours', color: '#ffd34d' }, REG.PIECES.pages); O.medaille('tv-carnet', 'Grand explorateur', '📖', 'Trouver les 8 pages du carnet d\'Églantine'); }); } O.sauver(); } }); })(i);
    [['pt1', 0, 0], ['pt2', 0, -3], ['pt3', 0, -3], ['pt4', 0, 0], ['pt5', 0, 0], ['pt6', 0, 3], ['fort', 0, -5], ['colonnes', 0, -5, 3]].forEach(function (q) { var l = L(q[0]), gros = l.type === 'ruine'; O.coffre({ x: l.x + q[1] + .5, y: l.h + (q[3] || 0), z: l.z + q[2] + .5, yaw: PI, ouvert: function () { return !!S().cof[q[0]]; }, ouvrir: function () { S().cof[q[0]] = 1; O.toast('🧰 ' + l.nom + ' : ' + O.payer(gros ? 150 : REG.PIECES.coffre, 'Coffre des ruines'), '#ffd34d', true); } }); });
    var f = L('fort'); OU.groupe({ x: f.x, z: f.z, r: 40, n: 4, pause: 300, f: function (i) { return corbeau(f.x + (i - 1.5) * 5, f.z + (i % 2 ? 8 : -2), f.h + 9, i); } });
  }

  // =====================================================================================
  //  5. LES ANIMAUX : une petite réserve, replacée autour du joueur selon le pays
  // =====================================================================================
  var ANI = [], ESP = ['mouton', 'cerf', 'lapin', 'renard', 'oiseau', 'vache', 'lapin', 'canard', 'pingouin', 'cerf', 'oiseau', 'mouton', 'chevre', 'oiseau', 'vache', 'pingouin'];
  function convient(k, x, z, q) { if (MT.sablePart(x, z) > .1) return false; if (k === 'canard') return q.t === 1 && MT.dNord(x, z) < -20; if (q.t !== 2) return false; var f = MT.foret(x, z); if (k === 'pingouin' || k === 'chevre') return q.m === 8; if (q.m === 8 || q.m === 1) return k === 'oiseau' || k === 'renard'; if (k === 'cerf' || k === 'renard') return f > .1; if (k === 'mouton' || k === 'vache') return f < .1; return true; }
  function animaux(dt) {
    var p = G.player.pos, ici = MT.dNord(p.x, p.z) < 30 && p.y < 90, cherche = M.tic % 9 === 0; ANI.forEach(function (a, n) {
      if (!ici) { a.g.visible = false; a.la = 0; return; } var d = a.la ? hyp(p.x - a.x, p.z - a.z) : 999;
      if (d > 95) { a.g.visible = false; a.la = 0; if (!cherche || (M.tic / 9 | 0) % ANI.length !== n) return; var an = al() * TAU, r = 32 + al() * 40, x = p.x + cos(an) * r, z = p.z + sin(an) * r, q = OC.terrain0(bas(x), bas(z)); if (!convient(a.k, x, z, q)) return; for (var i = 0; i < MT.LIEUX.length; i++) { var l = MT.LIEUX[i]; if (hyp(x - l.x, z - l.z) < l.plat) return; } a.x = x; a.z = z; a.y = q.t === 1 ? 21.7 : q.h; a.la = 1; a.t = 0; a.yaw = al() * TAU; a.g.visible = true; return; }
      a.t -= dt; var fuit = d < 7 && a.k !== 'canard', vol = a.k === 'oiseau'; if (a.t <= 0) { a.m = al() < .55; a.t = 1.5 + al() * 4; if (a.m) a.yaw += (al() - .5) * 2.4; } if (fuit) { a.yaw = Math.atan2(p.x - a.x, p.z - a.z) + sin(T + n) * .5; a.m = true; a.t = 1.2; }
      if (a.m || vol) { var vt = vol ? 5 : fuit ? 6 : 1.3, nx = a.x - sin(a.yaw) * vt * dt, nz = a.z - cos(a.yaw) * vt * dt, qq = OC.terrain0(bas(nx), bas(nz)); if (vol) { a.x = nx; a.z = nz; a.y += (qq.h + 9 + sin(T * .7 + n) * 3 - a.y) * dt * .6; a.yaw += sin(T * .4 + n) * dt * .5; } else if ((a.k === 'canard' ? qq.t === 1 : qq.t === 2) && (a.k === 'canard' || abs(qq.h - a.y) < 2.2)) { a.x = nx; a.z = nz; if (a.k !== 'canard') a.y += (qq.h - a.y) * min(1, dt * 10); } else a.yaw += 2; }
      a.g.position.set(a.x, a.y + (a.k === 'lapin' && a.m ? abs(sin(T * 10)) * .35 : 0), a.z); var e = a.yaw - a.g.rotation.y; a.g.rotation.y += Math.atan2(sin(e), cos(e)) * min(1, dt * 5); pattes(a.g, T + n, a.m || vol); });
  }

  // =====================================================================================
  //  6. LE FOND DE LA CARTE (la carte elle-même : carte.js)
  // =====================================================================================
  var CA = { S: 5, X0: -1030, Z0: -2100, W: 440, H: 602 };
  var COUL = { 0: [230, 214, 150], 1: [132, 132, 138], 2: [110, 110, 120], 3: [238, 215, 140], 4: [70, 70, 80], 5: [118, 188, 86], 6: [190, 160, 110], 7: [96, 204, 116], 8: [246, 249, 255], 9: [70, 70, 78], 10: [58, 130, 62], 11: [242, 204, 118], 12: [196, 194, 100], 13: [156, 136, 106] };
  function dessinerCarte() {   // le fond : calculé une fois, une bande par image
    if (CA.pret || !CA.on && T < 25) return; if (!CA.c) { CA.c = document.createElement('canvas'); CA.c.width = CA.W; CA.c.height = CA.H; CA.x = CA.c.getContext('2d'); CA.lig = 0; }
    var t0 = performance.now(), I = CA.x.createImageData(CA.W, 1), D = I.data; while (CA.lig < CA.H && performance.now() - t0 < (CA.on ? 14 : 2)) {
      for (var i = 0; i < CA.W; i++) { var x = CA.X0 + i * CA.S, z = CA.Z0 + CA.lig * CA.S, R = hyp(x, z), c, k = 1; if (OC.horsMonde(x, z) > 0) c = [24, 34, 74]; else if (R < 300) { var y = W.topAt(x, z, 40, 0), b = y > 0 ? W.get(x, y, z) : 0; c = b === v.SAND ? COUL[3] : b === v.SNOW || b === v.ICE ? COUL[8] : b === v.ROAD || b === v.LINE || b === v.LINEX || b === v.CONCRETE ? COUL[9] : b === v.WATER ? [58, 150, 210] : b === v.STONE ? COUL[1] : b === v.JLEAVES || b === v.LEAVES ? COUL[10] : COUL[5]; } else { var q = OC.terrain0(x, z); if (q.t === 2 && q.m === 1 && OC.interdits.some(function (r) { return x > r[0] - 45 && x < r[2] + 45 && z > r[1] - 45 && z < r[3] + 45; })) { k = .85; c = [50, 140, 205]; } else if (q.t === 2) { c = COUL[q.m]; k = .78 + (q.h - 22) * .012; } else { k = .45 + (q.t === 1 ? q.h / 21 : .3) * .55; c = [50, 140, 205]; } } D[i * 4] = min(255, c[0] * k); D[i * 4 + 1] = min(255, c[1] * k); D[i * 4 + 2] = min(255, c[2] * k); D[i * 4 + 3] = 255; }
      CA.x.putImageData(I, 0, CA.lig++); } if (CA.lig >= CA.H) CA.pret = true;
  }
  // le fond sert à carte.js, qui affiche la carte, la mini-carte et les quêtes
  CA.on = 0; MT.carte = CA; MT.dessinerCarte = dessinerCarte;

  // =====================================================================================
  //  7. LE MODULE
  // =====================================================================================
  M.init = function (o) {
    O = o; K = O.K; G = O.game; W = O.W; v = O.v; tel = !!G.touch; MT.O = O; MT.M = M; M.tic = 0;
    gens(); moulin(); chanson(); chevres(); lucioles(); chateau(); arene(); jaguar(); carnet();
    for (var i = 0; i < (tel ? REG.ANIMAUX_TEL : REG.ANIMAUX); i++) { var g = bete(ESP[i]); g.visible = false; O.racine.add(g); ANI.push({ g: g, k: ESP[i], la: 0, x: 0, y: 0, z: 0, t: 0, yaw: 0 }); }
    [['val', -309, 25.4, -768, 0], ['miroir', -270, 25.4, -1055, 0], ['hautpic', -207, 25.4, -1242, 0], ['perche', 68, 25.4, -1244, 0], ['puits', 338, 25.4, -954, PI / 2]].forEach(function (q) { OU.panneau(L(q[0]).nom, q[1], q[2], q[3], q[4], 5); });
    OU.panneau('⬆ Les Grandes Terres', -343, 26, -372, 0, 7); OU.panneau('🏰 Château ➡', -291, 25.4, -874, 0, 5); OU.panneau('⚠️ DÉSERT PROFOND', 392, 26, -955, -PI / 2, 7); OU.panneau('⚠️ DÉSERT PROFOND', 404, 26, -676, 0, 7);
  };
  function lieux() {
    var p = G.player.pos; if (p.y > 60) return; for (var i = 0; i < MT.LIEUX.length; i++) { var l = MT.LIEUX[i]; if (S().vu[l.id] || hyp(p.x - l.x, p.z - l.z) > l.plat + 4) continue; S().vu[l.id] = 1; var n = nbVu(); if (l.type === 'village' || l.type === 'ruine') O.popup({ title: l.nom.toUpperCase(), text: { village: '🏘️ Un nouveau village !', ruine: '🏰 De très vieilles pierres...' }[l.type], sub: 'Lieu découvert ' + n + ' / ' + MT.LIEUX.length + ' · ' + O.payer(REG.PIECES.lieu * 2, 'Exploration'), color: '#ffe9a8' }); else O.toast('📍 ' + l.nom + ' · lieu découvert ' + n + ' / ' + MT.LIEUX.length + ' · ' + O.payer(REG.PIECES.lieu, 'Exploration'), '#ffe9a8', true); O.sauver(); break; }
    if (!S().vu.nord && MT.dNord(p.x, p.z) < -8) { S().vu.nord = 1; G.later(1, function () { O.popup({ title: 'LES TERRES VIVANTES', text: '🌄 Un pays entier à explorer : 5 villages, des châteaux, des forêts, des montagnes !', sub: G.touch ? 'Touche 🗺️ pour ouvrir la carte' : 'Appuie sur M pour ouvrir la carte', color: '#c8ff9a', legendary: true }); }); }
  }
  M.update = function (dt) {
    M.tic++; T += dt; var p = G.player.pos, joue = O.I.mode === 'playing'; if (joue) dessinerCarte(); if (M.tic % 15 === 0) DECOR.forEach(function (e) { e.g.visible = hyp(p.x - e.x, p.z - e.z) < e.r; });
    if (p.z > -330) { ANI.forEach(function (a) { a.g.visible = false; a.la = 0; }); if (GUI) vieGuide(dt); return; }
    if (M.tic % 20 === 3) lieux(); if (M.tic % 15 === 8) groupes();
    if (voile && voile.visible) { var k = S().moulin ? 4 : nb(S().ailes); voile.b.forEach(function (b, i) { b.visible = S().moulin ? true : i === 0; }); void k; if (S().moulin) voile.rotation.z = T * .7; }
    animaux(dt); if (hyp(p.x + 158, p.z + 1088) < 60) vieChanson(dt); vieChevres(dt); vieLucioles(dt); vieGuide(dt); vieArene(); vieJaguar(dt);
  };
  MT.vie = { CH: CH, JA: JA };
  M.sync = function () { for (var id in CHV) if (S().chev[id]) CHV[id].suit = false; };
  OC.module(M);
})();
