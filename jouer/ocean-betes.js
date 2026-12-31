/* MEGA CHOOPS - Grand Océan : LES PETITS MONSTRES DE LA MER (janvier 2027)
   Sept petits monstres, chacun avec sa façon de bouger et son point faible :
   crabe-boulon, ballonfle, baudroie-lanterne, anguille zap, crevette boxeuse, sèche fantôme, méduse-parapluie.
   Ils vivent dans toute la mer (loin des plages) et dans les abysses (nids posés par ocean-titanic.js et ocean-atlantide.js).
   OC.betes.creer(O, type, x, y, z, options) ; OC.betes.nids([[x, z, type, y], ...]) ; OC.betes.vider(O). */
(function () {
  'use strict';
  var OC = window.MCOcean, AB = OC && OC.abysses; if (!AB) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, PI = Math.PI, TAU = PI * 2, alea = Math.random, at2 = Math.atan2;
  var REG = { MER_MAX: 5, MER_TOUS: 7, NID_LOIN: 48, NID_PRES: 9, RETOUR: 45, PIECES: 4 };
  var DEF = {
    crabe: { nom: 'Crabe-boulon', hp: 30, w: .9, h: .9, conseil: '🦀 Un crabe-boulon ! Il attaque de côté : recule, puis tape' },
    gonfleur: { nom: 'Ballonfle', hp: 26, w: .9, h: 1, conseil: '🐡 Un ballonfle ! Quand il gonfle, éloigne-toi. Après, il est tout étourdi' },
    lanterne: { nom: 'Baudroie-lanterne', hp: 46, w: 1.1, h: 1.2, conseil: '🏮 Une jolie lumière... avec des dents derrière ! Évite son bond' },
    anguille: { nom: 'Anguille zap', hp: 34, w: .9, h: .8, conseil: '⚡ Une anguille zap ! Quand elle devient blanche, garde tes distances' },
    crevette: { nom: 'Crevette boxeuse', hp: 28, w: .8, h: 1.1, conseil: '🥊 Une crevette boxeuse ! Elle boxe et saute en arrière' },
    seche: { nom: 'Sèche fantôme', hp: 24, w: .8, h: .9, conseil: '👻 Une sèche fantôme ! Elle devient transparente et crache de l\'encre' },
    meduse: { nom: 'Méduse-parapluie', hp: 22, w: 1, h: 1.3, conseil: '☂️ Une méduse-parapluie ! Ne touche pas ses rubans, vise le chapeau' }
  };
  // ---------- les modèles : chaque forme n'est fabriquée qu'une fois ----------
  var GEO = {};
  function piece(K, nom, mat, f) { if (!GEO[nom]) { var F = AB.forme(K); f(F); GEO[nom] = F.geo(); } var m = new K.Mesh(GEO[nom], AB.mat(K, mat)); m.castShadow = false; return m; }
  function oeil(F, x, y, z, r, iris) { F.boule(x, y, z, r, 9, 0xffffff); F.boule(x, y, z - r * .55, r * .66, 8, iris || 0x2a7a9a); F.boule(x, y, z - r * .86, r * .42, 7, 0x0c0c14); }
  var MO = {
    crabe: function (K) {
      var g = new K.Group(), c = new K.Group(); c.add(piece(K, 'cr1', 'metal', function (F) { F.boule(0, .5, 0, .52, 12, 0xc8643a, .62); F.tour(0, .72, .04, [[.26, 0], [.26, .16], [.14, .2], [.14, .32], [0, .34]], 6, 0xa8b0b8); F.boule(-.3, .66, .2, .08, 6, 0xffd34d); F.boule(.3, .66, .2, .08, 6, 0xffd34d); [-1, 1].forEach(function (s) { F.tube([[s * .18, .7, -.32, .05], [s * .22, .98, -.4, .045]], 5, 0x8a3e22); oeil(F, s * .22, 1.04, -.42, .13, 0xffb020); }); F.boite(-.14, .36, -.52, .14, .41, -.46, 0x3a1a12); })); g.add(c);
      g.pattes = []; [-1, 1].forEach(function (s) { for (var i = 0; i < 3; i++) { var p = piece(K, 'cr2' + s, 'mat', function (F) { F.tube([[0, 0, 0, .09], [s * .34, .2, 0, .08], [s * .56, -.36, 0, .03]], 5, function (a) { return a ? 0x8a3e22 : 0xc8643a; }); }); p.position.set(s * .36, .42, -.18 + i * .24); g.add(p); g.pattes.push(p); } });
      g.pinces = [-1, 1].map(function (s) { var p = piece(K, 'cr3' + s, 'metal', function (F) { F.tube([[0, 0, 0, .09], [s * .26, .06, -.24, .1]], 6, 0x8a3e22); F.boule(s * .3, .08, -.42, .2, 9, 0xe0784a); F.tube([[s * .22, .06, -.52, .1], [s * .1, .06, -.8, .02]], 6, 0xffd34d); F.tube([[s * .38, .06, -.52, .1], [s * .34, .06, -.82, .02]], 6, 0xffd34d); }); p.position.set(s * .36, .44, -.24); g.add(p); return p; }); return g;
    },
    gonfleur: function (K) {
      var g = new K.Group(), b = g.boule = new K.Group(); b.add(piece(K, 'go1', 'mat', function (F) { F.boule(0, 0, 0, .46, 14, 0xffc23a); F.boule(0, -.1, -.02, .44, 12, 0xfff0c0, .86); var i, a, h; for (i = 0; i < 34; i++) { h = 1 - (i + .5) / 17; a = i * 2.4; var r = Math.sqrt(1 - h * h), d = [cos(a) * r, h, sin(a) * r]; if (d[2] < -.7) continue; F.tube([[d[0] * .42, d[1] * .42, d[2] * .42, .055], [d[0] * .64, d[1] * .64, d[2] * .64, .006]], 4, 0xe8842a); } }));
      g.add(b); g.add(piece(K, 'go2', 'mat', function (F) { [-1, 1].forEach(function (s) { oeil(F, s * .24, .14, -.38, .15, 0x3aa0e0); F.tri([s * .44, 0, .02], [s * .74, .2, .2], [s * .72, -.18, .22], 0xff7a3a); }); F.tour(0, -.1, -.46, [[.1, .04], [.11, -.03], [.05, -.05]], 8, 0xff8a7a, 'z'); F.tri([0, 0, .42], [0, .3, .78], [0, -.3, .78], 0xff7a3a); })); return g;
    },
    lanterne: function (K) {
      var g = new K.Group(); g.add(piece(K, 'la1', 'mat', function (F) { F.boule(0, 0, .1, .58, 14, 0x3a2f52, .86); F.boule(0, -.06, .5, .36, 10, 0x2c2442); F.tri([0, 0, .8], [0, .4, 1.26], [0, -.4, 1.26], 0x6a4a9a); F.tri([0, .42, 0], [0, .82, .4], [0, .36, .5], 0x6a4a9a); [-1, 1].forEach(function (s) { F.tri([s * .5, -.1, .1], [s * .92, -.3, .5], [s * .48, -.3, .4], 0x6a4a9a); oeil(F, s * .34, .24, -.34, .15, 0xff5a3a); }); F.tube([[0, .46, -.2, .05], [0, .96, -.5, .035], [0, .92, -.9, .03]], 5, 0x5a4a7a); F.boite(-.36, -.06, -.5, .36, .02, -.42, 0x1a1428); for (var i = -3; i <= 3; i++) F.tube([[i * .1, .02, -.5, .035], [i * .1, -.14, -.52, .004]], 4, 0xf4f0e0); }));
      var m = g.gueule = piece(K, 'la2', 'mat', function (F) { F.boule(0, -.06, -.16, .4, 12, 0x4a3a68, .42); for (var i = -3; i <= 3; i++) F.tube([[i * .105, .04, -.5 + abs(i) * .05, .04], [i * .11, .3, -.52 + abs(i) * .05, .004]], 4, 0xf4f0e0); }); m.position.set(0, -.22, 0); g.add(m);
      g.add(piece(K, 'la3', 'lum', function (F) { F.boule(0, .86, -.94, .13, 9, 0xfff0a0); })); g.add(piece(K, 'la4', 'lueur', function (F) { F.boule(0, .86, -.94, .42, 9, 0xffd34d); })); return g;
    },
    anguille: function (K) {
      var g = new K.Group(); g.segs = []; for (var i = 0; i < 9; i++) { var s = (function (i) { return piece(K, 'an' + i, 'mat', function (F) { var r = i < 2 ? .22 : .22 * (1 - (i - 2) / 7.6); F.boule(0, 0, 0, r + .03, 9, i % 2 ? 0x1f9a8a : 0x2fc8a8); F.tri([0, r, -.14], [0, r + .16, .06], [0, r, .2], 0xffe066); if (!i) { [-1, 1].forEach(function (c) { oeil(F, c * .15, .1, -.17, .085, 0xffe066); }); F.boite(-.1, -.1, -.26, .1, -.06, -.2, 0x0c3a34); } if (i === 8) F.tri([0, 0, .1], [0, .2, .46], [0, -.2, .46], 0xffe066); }); })(i); g.add(s); g.segs.push(s); }
      g.eclair = piece(K, 'anz', 'lueur', function (F) { F.boule(0, 0, 0, 1, 12, 0xbff8ff); }); g.eclair.visible = false; g.add(g.eclair); return g;
    },
    crevette: function (K) {
      var g = new K.Group(); g.add(piece(K, 'cv1', 'mat', function (F) { var C = [0x2fb98a, 0x3a8ae0, 0xe8604a, 0xffc23a]; for (var i = 0; i < 6; i++) F.boule(0, .72 - i * .1, i * .17, .25 - i * .025, 9, C[i % 4]); F.boule(0, .82, -.12, .27, 10, 0x2fb98a); F.tri([0, .22, .86], [.3, .16, 1.2], [-.3, .16, 1.2], 0xe8604a); [-1, 1].forEach(function (s) { F.tube([[s * .1, .98, -.2, .04], [s * .2, 1.2, -.3, .04]], 5, 0x3a8ae0); oeil(F, s * .22, 1.26, -.32, .12, 0xb040e0); F.tube([[s * .08, .94, -.3, .02], [s * .3, 1.3, -.7, .015], [s * .5, 1.2, -1.1, .005]], 4, 0xffc23a); for (var i = 0; i < 3; i++) F.tube([[s * .16, .5 - i * .06, .06 + i * .16, .035], [s * .3, .2, .06 + i * .18, .03], [s * .26, 0, .04 + i * .18, .015]], 4, 0xffc23a); }); }));
      g.gants = [-1, 1].map(function (s) { var p = piece(K, 'cv2', 'mat', function (F) { F.tube([[0, 0, .1, .05], [0, .02, -.2, .06]], 5, 0x3a8ae0); F.boule(0, .02, -.36, .2, 11, 0xe03a3a); F.tour(0, .02, -.2, [[.14, 0], [.15, .1]], 10, 0xffffff, 'z'); }); p.position.set(s * .26, .66, -.26); g.add(p); return p; }); return g;
    },
    seche: function (K) {
      var g = new K.Group(), mat = g.mat = new K.Lambert({ vertexColors: true, side: 2, transparent: true, opacity: 1 }); var m = piece(K, 'se1', 'mat', function (F) { F.tour(0, 0, 0, [[0, .86], [.2, .7], [.34, .3], [.36, 0], [.26, -.24], [.12, -.34]], 12, function (a, j) { return (a + j) % 3 ? 0xd890e8 : 0xf4c0ff; }, 'z'); [-1, 1].forEach(function (s) { F.tri([s * .3, 0, .64], [s * .62, 0, .3], [s * .3, 0, -.06], 0xa060c8); oeil(F, s * .26, .06, -.2, .14, 0x30e0c0); }); }); m.material = mat; g.add(m);
      g.bras = []; for (var i = 0; i < 6; i++) { var b = piece(K, 'se2', 'mat', function (F) { F.tube([[0, 0, 0, .06], [0, 0, -.4, .045], [0, 0, -.8, .012]], 5, 0xd890e8); }), a = i / 6 * TAU; b.material = mat; b.position.set(cos(a) * .13, sin(a) * .1, -.32); g.add(b); g.bras.push(b); } return g;
    },
    meduse: function (K) {
      var g = new K.Group(), c = g.chapeau = new K.Group(); c.add(piece(K, 'me1', 'mat', function (F) { F.tour(0, .5, 0, [[.66, 0], [.6, .24], [.4, .46], [.14, .56], [0, .58]], 16, function (a, j) { return j % 4 < 2 ? 0xff5a8a : 0xfff0f6; }); F.tour(0, .5, 0, [[.66, 0], [.5, .08], [0, .1]], 16, 0xffb0cc); F.boule(0, 1.1, 0, .07, 7, 0xffd34d); [-1, 1].forEach(function (s) { oeil(F, s * .2, .7, -.52, .11, 0x8a3ae0); }); })); g.add(c);
      g.rubans = []; for (var i = 0; i < 6; i++) { var r = piece(K, 'me2' + i % 2, 'lum', function (F) { F.tube([[0, 0, 0, .05], [.06, -.4, 0, .04], [-.06, -.8, 0, .03], [0, -1.2, 0, .008]], 5, i % 2 ? 0xff9ac0 : 0x8af0ff); }), a = i / 6 * TAU; r.position.set(cos(a) * .4, .5, sin(a) * .4); g.add(r); g.rubans.push(r); } return g;
    }
  };
  // ---------- leurs mouvements ----------
  var vues = {};
  function libre(x, y, z, W, pont) { return pont ? !W.solid(x, y + .5, z) : OC.eau(x, y + .4, z); }
  function vers(e, x, y, z, v, dt, O, m) {   // nager vers un point, sans traverser les murs
    var q = e.pos, dx = x - q.x, dy = y - q.y, dz = z - q.z, d = hyp(dx, dy, dz) || 1, k = min(1, v * dt / d), W = O.W; if (libre(q.x + dx * k, q.y, q.z, W)) q.x += dx * k; if (libre(q.x, q.y, q.z + dz * k, W)) q.z += dz * k; if (libre(q.x, q.y + dy * k, q.z, W) && !W.solid(q.x, q.y + dy * k, q.z)) q.y += dy * k; if (m !== false) tourne(e, dx, dz, dt); return d;
  }
  function tourne(e, dx, dz, dt) { var a = at2(-dx, -dz) - e.yaw; e.yaw += at2(sin(a), cos(a)) * min(1, dt * 6); e.model.rotation.y = e.yaw; }
  function blesse(e, j, n, force) { var q = e.pos, dx = j.pos.x - q.x, dz = j.pos.z - q.z, l = hyp(dx, dz) || 1; if (j.hurt) j.hurt(n, OC.j.K.V3 ? new OC.j.K.V3(q.x, q.y, q.z) : undefined); if (force && j.vel) { j.vel.x += dx / l * force; j.vel.z += dz / l * force; j.vel.y += force * .25; } }
  var ICI = {
    crabe: function (e, dt, j, O, T) {
      var m = e.mem, q = e.pos, g = e.model, dx = T.x - q.x, dz = T.z - q.z, d = hyp(dx, dz) || 1, vu = T.ok && d < 16, v = 0, vx = 0, vz = 0; m.cote = m.cote || (alea() < .5 ? 1 : -1); m.cd = (m.cd == null ? 1 : m.cd) - dt;
      if (vu && d > 1.5) { var a = m.cd < .6 ? 1 : .35, c = m.cd < .6 ? .3 : 1; vx = dx / d * a - dz / d * c * m.cote; vz = dz / d * a + dx / d * c * m.cote; v = m.cd < .6 ? 4.6 : 3; if (alea() < dt * .5) m.cote *= -1; } else if (!vu) { m.a = (m.a || alea() * 6) + (alea() - .5) * dt * 3; vx = sin(m.a); vz = cos(m.a); v = .8; if (hyp(q.x - e.d.x, q.z - e.d.z) > 9) { vx = e.d.x - q.x; vz = e.d.z - q.z; var l = hyp(vx, vz); vx /= l; vz /= l; m.a = at2(vx, vz); } }
      var nx = q.x + vx * v * dt, nz = q.z + vz * v * dt, s = O.sol(nx, nz, q.y + 1.4, q.y - 5); if (s != null && s - q.y < 1.3) { q.x = nx; q.z = nz; } else { m.a = (m.a || 0) + 2; m.cote *= -1; s = O.sol(q.x, q.z, q.y + 1.4, q.y - 14); } if (s != null) q.y += (s - q.y) * min(1, dt * 9);
      tourne(e, vu ? dx : -vx, vu ? dz : -vz, dt); if (vu && d < 1.7 && m.cd < 0 && abs(T.y - q.y) < 2.4) { m.cd = 1.7; m.pince = .4; blesse(e, j, 5, 4); O.son('hit', { pitch: 1.4 }); } m.pince = max(0, (m.pince || 0) - dt);
      g.pattes.forEach(function (p, i) { p.rotation.z = v ? sin(e.t * 16 + i * 2) * .3 : 0; }); g.pinces.forEach(function (p, i) { p.rotation.x = .3 + sin(e.t * 4 + i) * .15 - m.pince * 3; p.rotation.y = (i ? -1 : 1) * m.pince; });
    },
    gonfleur: function (e, dt, j, O, T) {
      var m = e.mem, q = e.pos, d = hyp(T.x - q.x, T.y - q.y, T.z - q.z), k; m.cd = (m.cd || 0) - dt;
      if (m.et > 0) { m.et -= dt; e.model.rotation.z = sin(e.t * 9) * .5; k = .8; if (OC.eau(q.x, q.y - .4, q.z)) q.y -= dt * .5; } else { e.model.rotation.z = 0;
        if (m.g > 0) { m.g -= dt; k = 1 + (1.15 - m.g) * 1.35; if (m.g <= 0) { O.eclat(q.x, q.y, q.z, [0xffffff, 0xffc23a, 0x9fe8ff], 24); O.bulles(q.x, q.y, q.z, 14); O.son('slam', { vol: .4, pitch: 1.8 }); if (T.ok && d < 3.4) blesse(e, j, 6, 13); m.et = 2.6; m.cd = 1; } } else { k = 1 + sin(e.t * 3) * .04; if (T.ok && d < 15) { vers(e, T.x, T.y + .5, T.z, 2.5, dt, O); if (d < 2.6 && m.cd < 0) { m.g = 1.15; O.son('villager', { pitch: 2.2, vol: .5 }); } } else flane(e, dt, O, 1); } }
      e.model.boule.scale.setScalar(k);
    },
    lanterne: function (e, dt, j, O, T) {
      var m = e.mem, q = e.pos, d = hyp(T.x - q.x, T.y - q.y, T.z - q.z), ou = .1; m.cd = (m.cd || 0) - dt;
      if (m.b > 0) { m.b -= dt; ou = .9; var x0 = q.x, z0 = q.z; q.x += m.dx * 13 * dt; q.y += m.dy * 13 * dt; q.z += m.dz * 13 * dt; if (!libre(q.x, q.y, q.z, O.W)) { q.x = x0; q.z = z0; m.b = 0; } if (T.ok && !m.mord && hyp(T.x - q.x, T.y - q.y, T.z - q.z) < 1.5) { m.mord = 1; blesse(e, j, 8, 6); O.son('hit'); } }
      else if (m.p > 0) { m.p -= dt; ou = 1; tourne(e, T.x - q.x, T.z - q.z, dt); e.model.position.x += sin(e.t * 50) * .05; if (m.p <= 0) { m.b = .55; m.mord = 0; m.cd = 2.6; m.dx = (T.x - q.x) / d; m.dy = (T.y - q.y) / d; m.dz = (T.z - q.z) / d; } }
      else if (T.ok && d < 18) { if (d > 5.5) vers(e, T.x, T.y + .8, T.z, 2.7, dt, O); else { tourne(e, T.x - q.x, T.z - q.z, dt); if (m.cd < 0) { m.p = .75; O.son('roar', { vol: .3, pitch: 1.9 }); } } } else flane(e, dt, O, .8);
      e.model.gueule.rotation.x += (ou * .7 - e.model.gueule.rotation.x) * min(1, dt * 12);
    },
    anguille: function (e, dt, j, O, T) {
      var m = e.mem, q = e.pos, g = e.model, d = hyp(T.x - q.x, T.y - q.y, T.z - q.z), H = m.H || (m.H = []), i; m.cd = (m.cd || 1) - dt;
      if (m.z > 0) { m.z -= dt; if (m.z <= 0) { m.ec = .22; O.son('shot', { pitch: 2.4, vol: .5 }); if (T.ok && d < 4.6) blesse(e, j, 6, 3); m.cd = 2.8; } } else if (T.ok && d < 17) { var a = e.t * 1.1; vers(e, T.x + cos(a) * 3, T.y + .4 + sin(e.t) * .6, T.z + sin(a) * 3, 4.6, dt, O); if (d < 4 && m.cd < 0) { m.z = .95; O.son('pickup', { pitch: 2.6, vol: .4 }); } } else flane(e, dt, O, 2);
      m.ec = max(0, (m.ec || 0) - dt); g.eclair.visible = m.z > 0 || m.ec > 0; g.eclair.scale.setScalar(m.ec > 0 ? 4.6 : m.z > 0 ? (1.1 - m.z) * 3.4 + sin(e.t * 50) * .2 : 1);
      H.unshift([q.x, q.y, q.z]); if (H.length > 80) H.pop(); var c = cos(e.yaw), s = sin(e.yaw); for (i = 0; i < 9; i++) { var L = g.segs[i], off = sin(e.t * 9 - i * .8) * .05 * i; L.position.set(off, sin(e.t * 3 - i * .6) * .05, i * .3); } void c; void s;
    },
    crevette: function (e, dt, j, O, T) {
      var m = e.mem, q = e.pos, dx = T.x - q.x, dz = T.z - q.z, d = hyp(dx, dz) || 1, s; m.cd = (m.cd || .6) - dt; m.co = max(0, (m.co || 0) - dt);
      if (m.r > 0) { m.r -= dt; var nx = q.x - dx / d * 9 * dt, nz = q.z - dz / d * 9 * dt; if (libre(nx, q.y + .3, nz, O.W)) { q.x = nx; q.z = nz; } q.y += dt * 2.4; } else if (T.ok && d < 15 && abs(T.y - q.y) < 7) { tourne(e, dx, dz, dt); if (d > 1.7) vers(e, T.x, T.y, T.z, 4.2, dt, O); else if (m.cd < 0) { m.co = .3; m.main = 1 - (m.main || 0); m.n = (m.n || 0) + 1; m.cd = m.n % 3 ? .38 : 2; blesse(e, j, 3, m.n % 3 ? 2 : 11); O.son('hit', { pitch: 1.2 }); if (m.n % 3 === 0) m.r = .5; } } else { s = O.sol(q.x, q.z, q.y + 1, q.y - 12); if (s != null && q.y > s + .1) q.y -= dt * 1.6; flane(e, dt, O, 1); }
      e.model.gants.forEach(function (p, i) { p.position.z = -.26 - (m.co > 0 && i === m.main ? sin(m.co / .3 * PI) * .9 : sin(e.t * 6 + i * PI) * .06); }); e.model.rotation.x = sin(e.t * 6) * .06;
    },
    seche: function (e, dt, j, O, T) {
      var m = e.mem, q = e.pos, d = hyp(T.x - q.x, T.y - q.y, T.z - q.z), vu = .16; m.cd = (m.cd || 0) - dt;
      if (m.f > 0) { m.f -= dt; vers(e, q.x * 2 - T.x, q.y + 1, q.z * 2 - T.z, 8, dt, O, false); vu = .5; } else if (T.ok && d < 16) { if (d > 4) vers(e, T.x, T.y + .8, T.z, 3.4, dt, O); else if (m.cd < 0) { m.cd = 4; m.f = 1.4; vu = 1; encre(O); blesse(e, j, 3, 0); O.son('shot', { pitch: .5, vol: .5 }); if (O.game.effects.puff) O.game.effects.puff(new O.K.V3(q.x, q.y, q.z), { n: 10, color: 0x141020, size: .6, grow: 1.6, life: 2.2, rise: .3, spread: 1, alpha: .75 }); } if (d < 6) vu = .8; } else flane(e, dt, O, 1.4);
      if (e.flash > 0) vu = 1; e.model.mat.opacity += (vu - e.model.mat.opacity) * min(1, dt * 4); e.model.bras.forEach(function (b, i) { b.rotation.x = sin(e.t * 5 + i) * .3; b.rotation.y = cos(e.t * 4 + i * 2) * .3; });
    },
    meduse: function (e, dt, j, O, T) {
      var m = e.mem, q = e.pos, d = hyp(T.x - q.x, T.y - q.y - .2, T.z - q.z), pu = sin(e.t * 2.4); m.cd = (m.cd || 0) - dt; if (T.ok && d < 14) vers(e, T.x, T.y + .3, T.z, .6 + max(0, pu) * 2.6, dt, O); else flane(e, dt, O, .5 + max(0, pu)); if (T.ok && d < 1.5 && m.cd < 0) { m.cd = 1.5; blesse(e, j, 5, 7); O.son('hit', { pitch: 1.6 }); }
      e.model.chapeau.scale.set(1 + pu * .13, 1 - pu * .12, 1 + pu * .13); e.model.rubans.forEach(function (r, i) { r.rotation.x = sin(e.t * 2.4 - 1 + i) * .3; r.rotation.z = cos(e.t * 2 + i * 1.3) * .25; });
    }
  };
  function flane(e, dt, O, v) { var m = e.mem, d = e.d; m.but = m.but || [d.x, d.y, d.z]; if (vers(e, m.but[0], m.but[1], m.but[2], v, dt, O) < 1 || (m.tb = (m.tb || 0) - dt) < 0) { m.tb = 6; var a = alea() * TAU, r = 3 + alea() * 6; m.but = [d.x + cos(a) * r, d.y + (alea() - .4) * 3, d.z + sin(a) * r]; } }
  // l'encre sur l'écran : elle coule et s'en va
  function encre() { var E = B.encreEl; if (!E) { E = B.encreEl = document.createElement('div'); E.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;opacity:0;transition:opacity 1.6s;background:radial-gradient(circle at 24% 34%,rgba(18,12,30,.95) 0 11%,transparent 19%),radial-gradient(circle at 70% 26%,rgba(18,12,30,.95) 0 14%,transparent 23%),radial-gradient(circle at 56% 74%,rgba(18,12,30,.95) 0 12%,transparent 20%),radial-gradient(circle at 88% 70%,rgba(18,12,30,.9) 0 7%,transparent 13%),radial-gradient(circle at 10% 80%,rgba(18,12,30,.9) 0 9%,transparent 16%)'; document.body.append(E); } E.style.transitionDuration = '.1s'; E.style.opacity = 1; clearTimeout(E.t); E.t = setTimeout(function () { E.style.transitionDuration = '1.8s'; E.style.opacity = 0; }, 900); }

  var B = OC.betes = { DEF: DEF, liste: [], N: [], mer: [] };
  B.creer = function (O, type, x, y, z, o) {
    var d = DEF[type], sol = type === 'crabe' || type === 'crevette', Tz = { x: 0, y: 0, z: 0, ok: false }; if (!d) return null;
    var e = O.ennemi({ type: 'bete-' + type, nom: d.nom, hp: d.hp, w: d.w, h: d.h, aggro: 18, modele: MO[type](O.K), x: x, y: y, z: z, home: 'betes', update: function (e, dt, j, O) {
      if (!j || !j.pos || AB.film) return; Tz.x = j.pos.x; Tz.y = j.pos.y + (sol ? 0 : .7); Tz.z = j.pos.z; Tz.ok = !j.vehicle && !j.dead; if (Tz.ok && !vues[type] && hyp(Tz.x - e.pos.x, Tz.z - e.pos.z) < 13) { vues[type] = 1; var S = B.module.s; if (!S.vu[type]) { S.vu[type] = 1; O.toast(d.conseil, '#bff8ff', true); } }
      ICI[type](e, dt, j, O, Tz);
    }, mort: function (e, O) { B.module.s.n++; O.payer(REG.PIECES, d.nom); if (alea() < .35 && O.s && O.s.air != null) { O.s.air = min(O.airMax(), O.s.air + 15); O.bulles(e.pos.x, e.pos.y, e.pos.z, 8); } B.collection(O, type); } });
    B.liste.push(e); void o; return e;
  };
  // le petit carnet : un monstre de chaque sorte
  B.collection = function (O, type) { var s = B.module.s, n = 0, k; if (s.pris[type]) return; s.pris[type] = 1; for (k in s.pris) n++; O.toast('📒 Carnet des monstres marins : ' + n + ' sur 7', '#ffe08a', true); if (n >= 7) { O.medaille('mer-carnet', 'Le carnet des profondeurs', '📒', 'Rencontrer les 7 petits monstres de la mer'); O.bravo({ title: 'CARNET COMPLET !', text: '📒 Tu connais les 7 petits monstres de la mer', color: '#ffe08a' }, 300, 'Carnet des monstres marins'); } };
  B.nids = function (L) { B.N = L.map(function (q) { return { x: q[0], z: q[1], t: q[2], y: q[3], e: null, r: 0 }; }); };
  B.vider = function () { B.N = []; B.liste.forEach(function (e) { if (!e.dead) e.die(true); }); B.liste = []; B.mer = []; };
  B.module = OC.module({
    id: 'betes', etat: function () { vues = {}; return { n: 0, pris: {}, vu: {} }; }, init: function () { },
    update: function (dt, O) {
      var p = O.game.player.pos, i, n, d, t = O.t; if (AB.film || AB.charge) return;
      if ((this.tic = (this.tic || 0) + 1) % 12) return; B.liste = B.liste.filter(function (e) { return !e.dead; });
      for (i = 0; i < B.N.length; i++) { n = B.N[i]; d = hyp(p.x - n.x, p.z - n.z, n.y != null ? p.y - n.y : 0); if (n.e && n.e.dead) { n.e = null; n.r = t + REG.RETOUR; } if (!n.e && t > n.r && d < REG.NID_LOIN && d > REG.NID_PRES && B.liste.length < 12) { var y = n.y != null ? n.y : OC.fond(n.x, n.z) + (n.t === 'crabe' || n.t === 'crevette' ? .1 : 3 + alea() * 2); if (OC.eau(n.x, y + .5, n.z) || n.y != null) n.e = B.creer(O, n.t, n.x, y, n.z); else n.r = t + 5; } else if (n.e && d > REG.NID_LOIN + 26) { n.e.die(true); n.e = null; } }
      // la pleine mer : ils viennent se montrer quand on nage au large
      B.mer = B.mer.filter(function (e) { if (e.dead) return false; if (hyp(e.pos.x - p.x, e.pos.z - p.z) > 62 || O.dansFosse) { e.die(true); return false; } return true; });
      if (!O.dansFosse && O.dansEau && !O.game.player.vehicle && B.mer.length < REG.MER_MAX && t > (this.tm || 0)) { this.tm = t + 5 + alea() * 5; var a = O.game.player.yaw + (alea() - .5) * 2.4, r = 17 + alea() * 9, x = p.x - sin(a) * r, z = p.z - cos(a) * r, f = OC.fond(x, z), sorte = ['crabe', 'gonfleur', 'crevette', 'meduse', 'seche', 'anguille', 'lanterne'], ty = sorte[bas(alea() * (f < 9 ? 7 : 6))], au = ty === 'crabe' || ty === 'crevette'; if (f < 14.5) { var ye = au ? f + .1 : f + 2 + alea() * max(1, OC.MER - f - 5); if (OC.eau(x, ye + .5, z)) B.mer.push(B.creer(O, ty, x, ye, z)); } }
    }
  });
})();
