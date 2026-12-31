/* MEGA CHOOPS - L'ÉPOQUE DES DINOSAURES (31 décembre 2026)
   Un monde chargé à part (mondes.js) avec le socle epoques.js. Courte et très nerveuse : 7 épreuves d'une traite, un chrono,
   et on repart du début de l'épreuve quand on se fait attraper. But : récupérer l'aiguille des secondes et s'enfuir.
   Deux types d'étapes à elle : fuir (quelque chose te court après) et soleil (1, 2, 3, soleil avec un tyrannosaure). */
(function () {
  'use strict';
  var E = window.MCEpoques, MM = window.MCMondes; if (!E || !MM) return;
  var U = window.MCOcean.outils, h2 = U.h2, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, rond = Math.round, bas = Math.floor, abs = Math.abs, max = Math.max, min = Math.min, atan2 = Math.atan2, ID = 'dinos', alea = Math.random;
  function angle(a) { return atan2(sin(a), cos(a)); }
  function lisse(t) { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }

  // un chemin : longueur, point à la distance s (décalé de côté), et avancée d'un point
  function chemin(P) {
    var C = [0], i, L = 0; for (i = 1; i < P.length; i++) { L += hyp(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); C.push(L); }
    return { L: L, P: P, pos: function (s, l) { s = max(0, min(L, s)); for (i = 0; i < P.length - 2 && s > C[i + 1]; i++); var a = P[i], b = P[i + 1], d = C[i + 1] - C[i], t = (s - C[i]) / d, dx = (b[0] - a[0]) / d, dz = (b[1] - a[1]) / d; l = l || 0; return [a[0] + dx * d * t - dz * l, a[1] + dz * d * t + dx * l, atan2(-dx, -dz)]; },
      proj: function (x, z) { var m = 1e9, r = 0; for (i = 0; i < P.length - 1; i++) { var a = P[i], b = P[i + 1], d = C[i + 1] - C[i], dx = (b[0] - a[0]) / d, dz = (b[1] - a[1]) / d, t = max(0, min(d, (x - a[0]) * dx + (z - a[1]) * dz)), q = hyp(x - a[0] - dx * t, z - a[1] - dz * t); if (q < m) { m = q; r = C[i] + t; } } this.d = m; return r; } };
  }

  // =====================================================================================
  //  1. LA CARTE : le volcan au milieu, la course en fait le tour
  // =====================================================================================
  var HERBES = [[0, 318], [-60, 300], [-120, 262], [-180, 262], [-236, 232]], CANYON = [[-236, 232], [-318, 130], [-346, 0], [-306, -130]], FUITE1 = [[232, -236], [300, -150], [330, -60], [318, 40]], FUITE2 = [[318, 40], [280, 130], [190, 190], [110, 262], [22, 322]], PISTE = [[60, 336], [110, 340], [160, 338], [210, 334], [262, 332], [314, 336], [366, 342], [420, 348]];
  var cH = chemin(HERBES), cC = chemin(CANYON), c1 = chemin(FUITE1), c2 = chemin(FUITE2);
  var LIEUX = [{ id: 'crash', nom: 'Là où tout a raté', x: 4, z: 332, plat: 18, h: 24 }, { id: 'pilier', nom: 'Le Pilier des Ailes', x: -130, z: -270, plat: 10, h: 84, sol: 'STONE' }, { id: 'nid', nom: 'Le nid du Tyrannosaure', x: 210, z: -262, plat: 36, h: 26, sol: 'DIRT' }, { id: 'lac', nom: 'Le lac des Longs-Cous', x: -120, z: 100, plat: 14, h: 24 }, { id: 'falaise', nom: 'Le bout du monde', x: 440, z: 350, plat: 14, h: 25 }];
  var VX = 60, VZ = 0;
  function biome(x, z) { var d = hyp(x - VX, z - VZ), a = 26 * U.bruit(x * .012, z * .012); return d < 172 + a ? 'cendre' : d > 480 + a ? 'sable' : x < -250 && z > -190 && z < 200 ? 'sec' : 'fougere'; }
  var R = E.relief({ R: 620, amp: 10, largeur: 6, lieux: LIEUX, routes: [HERBES, FUITE1.concat(FUITE2.slice(1)), [[22, 322], [60, 336]].concat(PISTE.slice(1)), CANYON], biome: biome, lacs: [{ x: -120, z: 150, r: 40 }, { x: 420, z: -260, r: 46 }, { x: -30, z: -420, r: 40 }],
    monts: [{ x: VX, z: VZ, r: 178, h: 122, cratere: .17 }, { x: -130, z: -270, r: 70, h: 14 }, { x: 330, z: -380, r: 90, h: 46 }, { x: -430, z: -260, r: 90, h: 40 }],
    haut: function (x, z, h) { if (x > -200 || z < -190 || z > 270) return h; var s = cC.proj(x, z), d = cC.d; if (d > 80) return h; var k = lisse(min(s, cC.L - s) / 34), w = 9.5 + 1.6 * U.bruit(x * .09, z * .09), H = 24 + (30 + 8 * U.bruit(x * .03, z * .03)) * k; if (d < w) return 24; if (d < w + 3) return 24 + (H - 24) * (d - w) / 3; return d < 40 ? max(h, H) : max(h, h + (H - h) * lisse((80 - d) / 40)); },
    sol: function (x, z, T, v, h) { var d = hyp(x - VX, z - VZ); if (d < 32) { T.bloc = T.dessous = d < 26 ? v.MAGMA : v.OBSIDIAN; T.plante = 0; return; } if (d < 185) { var a = atan2(z - VZ, x - VX); if (abs(sin(a * 4.5 + d * .025)) < .07 + .03 * U.bruit(x * .1, z * .1) && d < 165) { T.bloc = v.MAGMA; T.plante = 0; } else if (h > 40) T.bloc = h2(x, z) < .35 ? v.OBSIDIAN : v.STONE; return; } if (x < -200 && z > -190 && z < 260 && h > 26) { cC.proj(x, z); if (cC.d < 44) { T.bloc = h % 5 === 0 ? v.BRICK : h % 5 < 3 ? v.SAND : v.DIRT; T.dessous = T.bloc; T.plante = 0; } } } });
  function L(id) { return R.de(id); }
  function tronc(c, s) { var p = c.pos(s, 0); return { id: 'tr' + rond(p[0]) + '_' + rond(p[1]), x: p[0], z: p[1], r: 12, f: function (C, v) { for (var l = -8; l <= 8; l += .5) { var q = c.pos(s, l), x = bas(q[0]), z = bas(q[1]); C.set(x, R.h(x, z), z, v.BARK); C.set(x, R.h(x, z) + 1, z, 0); } } }; }
  function rocs(c, s, k) { var p = c.pos(s, k); return { id: 'ro' + rond(p[0]) + '_' + rond(p[1]), x: p[0], z: p[1], r: 6, f: function (C, v) { for (var a = -3; a <= 3; a++) for (var b = -3; b <= 3; b++) for (var h = 0; h < 5; h++) { var x = bas(p[0]) + a, z = bas(p[1]) + b; if (hyp(a, b, h * .9) < 3.1 + h2(x + h, z)) C.set(x, R.h(x, z) + h, z, h2(x, z + h) < .3 ? v.MOSS : v.OBSIDIAN); } } }; }
  var ZONES = [
    tronc(cH, 60), tronc(cH, 118), tronc(cH, 176), tronc(cH, 228), tronc(c1, 46), tronc(c1, 120), tronc(c2, 70), tronc(c2, 190), rocs(c1, 84, 5), rocs(c1, 150, -5), rocs(c2, 30, -5), rocs(c2, 120, 5), rocs(c2, 240, -5), rocs(c2, 290, 5),
    E.zone(L('crash'), function (B, l, v) { for (var i = 0; i < 26; i++) { var x = l.x + 2, z = l.z - 12 + i; B.set(x - 1, l.h - 1, z, v.DIRT); B.set(x + 1, l.h - 1, z, v.DIRT); if (i % 5 === 0) { B.set(x - 1, l.h - 1, z, v.MAGMA); B.set(x + 1, l.h - 1, z, v.MAGMA); } } }),
    E.zone(L('pilier'), function (B, l, v) { for (var a = -9; a <= 9; a++) for (var b = -9; b <= 9; b++) { var d = hyp(a, b); if (d > 5.5 && d < 9 && !(abs(a) < 3 && b < 0)) { B.set(l.x + a, l.h, l.z + b, h2(a, b) < .6 ? v.BARK : v.WOOD); if (d > 7) B.set(l.x + a, l.h + 1, l.z + b, v.BARK); } } [[-2, 3], [0, 4], [2, 3]].forEach(function (q) { B.boite(l.x + q[0], l.h, l.z + q[1], l.x + q[0], l.h + 1, l.z + q[1], v.CRYSTAL); }); }),
    E.zone(L('nid'), function (B, l, v) { for (var a = -15; a <= 15; a++) for (var b = -15; b <= 15; b++) { var d = hyp(a, b); if (d > 10.5 && d < 15 && !(abs(b) < 5 && a > 0) && !(abs(a) < 4 && b > 0)) { B.set(l.x + a, l.h, l.z + b, h2(a, b) < .6 ? v.BARK : v.WOOD); if (d > 12) B.set(l.x + a, l.h + 1, l.z + b, v.BARK); if (d > 13.4 && h2(b, a) < .5) B.set(l.x + a, l.h + 2, l.z + b, v.BARK); } } [[-6, 6], [-4, 7], [-6, 3]].forEach(function (q) { B.boite(l.x + q[0], l.h, l.z + q[1], l.x + q[0], l.h + 1, l.z + q[1], v.CONCRETE); });
      for (var i = 0; i < 9; i++) { var g = i / 9 * TAU + .2, X = rond(l.x + cos(g) * 25), Z = rond(l.z + sin(g) * 25); for (var h = 0; h < 6; h++) B.set(X - rond(cos(g) * h * h * .16), l.h + h, Z - rond(sin(g) * h * h * .16), v.CONCRETE); } })
  ].concat(E.semer(R, 16, 77, ['nid', 'os', 'pierres', 'os', 'nid'])).concat(E.forets(R));

  // =====================================================================================
  //  2. LES DINOSAURES
  // =====================================================================================
  E.espece('raptor', { nom: 'Raptor', hp: 70, dmg: 11, vit: 7.4, port: 2.1, h: 1.7, w: .6, elan: .3, charge: 13, pieces: 8, modele: function () { return E.CREATURES.raptor(); } });
  E.espece('trike', { nom: 'Tricératops grognon', hp: 220, dmg: 16, vit: 4, port: 3, h: 2.6, w: 1.4, charge: 15, lourd: 1, pieces: 14, modele: function () { return E.CREATURES.triceratops(); } });
  function pose(O, r, n, o, ech) { var g = E.crea(O.K, n, o); if (ech) g.scale.setScalar(ech); O.racine.add(g); r.objs.push(g); return g; }
  // la bête qui te suit : elle court sur tes traces. o = { modeles, vit, mord, dmg, nom, ico, depart }
  function chasseur(O, r, o) {
    var T = [], tot = 0, tete = 0, der = null, G = o.modeles.map(function (m) { return { g: pose(O, r, m[0], m[1], m[2]), l: m[3] || 0, r: m[4] || 0, y: null }; }), X = 0, Z = 0, sonne = 0, stun = 0; var c = { ecart: 99, g: G, mordu: 0 };   // chaque morsure la ralentit un peu : on finit toujours par y arriver
    c.raz = function () { T = []; tot = 0; tete = 0; der = null; stun = 0; }; r.ko = c.raz;
    c.maj = function (dt) {
      var p = O.game.player.pos, v = o.vit * (1 - .06 * min(4, c.mordu)), w = O.game.player.vehicle; if (der && hyp(p.x - der[0], p.z - der[1]) > 14) c.raz();
      if (!der) { var s = o.derriere, a = O.game.player.yaw; if (s) { var q0 = s.pos(0, 0); a = q0[2]; } var N = o.depart || 20; for (var i = N; i >= 0; i--) T.push([p.x + sin(a) * i, p.z + cos(a) * i, N - i]); tot = N; tete = 0; der = [p.x, p.z]; }
      var d = hyp(p.x - der[0], p.z - der[1]); if (d > .4) { tot += d; T.push([p.x, p.z, tot]); der = [p.x, p.z]; }
      var e = tot - tete; c.ecart = e; if (stun > 0) stun -= dt; else { tete += v * (e > 45 ? 1.9 : e > 28 ? 1.3 : e < 9 ? .97 : 1) * dt; if (tete > tot) tete = tot; } while (T.length > 2 && T[1][2] < tete - 6) T.shift();
      G.forEach(function (b, n) { var s2 = max(T[0][2], tete - b.r), i = 0; while (i < T.length - 2 && T[i + 1][2] < s2) i++; var a = T[i], z = T[i + 1] || a, t = z[2] > a[2] ? min(1, (s2 - a[2]) / (z[2] - a[2])) : 0, dx = z[0] - a[0], dz = z[1] - a[1], l = hyp(dx, dz) || 1, x = a[0] + dx * t - dz / l * b.l, zz = a[1] + dz * t + dx / l * b.l, h = max(R.h(x, zz), O.W.topAt(x, zz, R.h(x, zz) + 3, R.h(x, zz) - 1) + 1); b.y = b.y == null || abs(h - b.y) > 12 ? h : b.y + (h - b.y) * min(1, dt * 9); b.g.position.set(x, b.y + (o.saute ? abs(sin(O.t * 7 + n * 2)) * .5 : 0), zz); b.g.rotation.y += angle(atan2(-dx, -dz) - b.g.rotation.y) * min(1, dt * 8); E.animer(b.g, O.t + n * .3, stun > 0 ? 1 : v, false, e < 12 ? .8 : .15); if (!n) { X = x; Z = zz; } });
      sonne -= dt; if (sonne <= 0) { sonne = o.lourd ? .36 : 1.6; if (o.lourd) { O.game.effects.addShake(min(.22, 2 / max(6, e))); O.son('land', { vol: min(.9, 9 / max(9, e)), pitch: .5 }); } if (alea() < (o.lourd ? .09 : .5)) O.son('roar', { vol: min(1, 14 / max(10, e)), pitch: o.lourd ? .8 : 1.7 }); }
      if (e < o.mord && stun <= 0) { stun = 1.1; c.mordu++; tete = max(T[0][2], tot - 17); O.game.player.hurt(o.dmg, new O.K.V3(X, p.y, Z)); O.game.effects.addShake(.6); O.son('strike'); O.toast(o.cri || '🦖 CROC ! Cours !', '#ff9a8a', true); if (w && w.v) w.v *= .6; }
      O.bandeau(o.ico + ' ' + (e < 9 ? '<b style="color:#ff6a5a">' : '<b>') + max(1, rond(e)) + ' m</b> derrière toi <small>⏱️ ' + chrono(QT.mod.s.t) + '</small>');
    };
    return c;
  }
  function chrono(t) { t = max(0, t || 0); var m = bas(t / 60), s = bas(t % 60); return m + ':' + (s < 10 ? '0' : '') + s; }
  // des pierres du volcan tombent devant toi : un cercle rouge prévient
  function pluie(O, r, dt, c, s, ray) { r.pl = (r.pl == null ? 1.4 : r.pl) - dt; if (r.pl > 0) return; r.pl = .75 + alea() * .5; var q = c.pos(s + 14 + alea() * 14, (alea() - .5) * (ray || 11)), y = R.h(q[0], q[1]), V = O.K.V3; O.game.enemies.warnRing(new V(q[0], y + .1, q[1]), 2.8, 0xff6a2a, 1.05); O.game.later(1.05, function () { if (O.monde !== MM._.cour) return; O.game.effects.explosion(new V(q[0], y + .5, q[1]), 3, { ringColor: 0xff8a3a }); O.son('explode', { vol: .45 }); if (O.pres(q[0], y, q[1], 2.8, 3)) O.game.player.hurt(13, new V(q[0], y, q[1])); }); }
  // des dinosaures qui fuient avec toi, juste pour la vue
  function cortege(O, r, L2) { r.cor = L2.map(function (q) { return { g: pose(O, r, q[0], {}, q[4]), s: q[1], l: q[2], v: q[3] }; }); }
  function majCortege(O, r, dt, c, s) { (r.cor || []).forEach(function (b, i) { b.s += b.v * dt * (b.s > s + 45 ? .4 : b.s < s - 30 ? 1.6 : 1); var q = c.pos(b.s, b.l); b.g.position.set(q[0], R.h(q[0], q[1]), q[1]); b.g.rotation.y += angle(q[2] - b.g.rotation.y) * min(1, dt * 4); b.g.visible = b.s < c.L - 1; E.animer(b.g, O.t + i * .4, b.v, false, 0); }); }

  // =====================================================================================
  //  3. LES ÉPREUVES
  // =====================================================================================
  var PI1 = L('pilier'), NI = L('nid'), CR = L('crash');
  var MISSIONS = [
    { titre: 'Atterrissage raté', ico: '💥', pieces: 60, etapes: [
      { t: 'cine', txt: 'Aïe...', plans: function () { return [{ de: [60, 120, 250], a: [30, 96, 262], vise: [60, 110, 0], d: 3, son: 'monte', titreA: .4, titre: { titre: "L'ÉPOQUE DES DINOSAURES", texte: 'Il y a très, TRÈS longtemps', couleur: '#8affa0' } }, { de: [14, 28, 344], a: [11, 27, 341], vise: [4, 25, 332], d: 2.4, son: 'boum', secousse: .9, flash: .8, txt: 'La voiture est cassée. Il lui faut quelques minutes pour se réparer toute seule.', qui: 'La voiture' }, { de: [-2, 26, 330], a: [-3, 25.6, 327], vise: [-14, 25.6, 306], d: 1.8, son: 'roar', txt: 'Tu n\'as pas quelques minutes.' }]; } }] },
    { titre: 'Les hautes herbes', ico: '🌿', pieces: 120, duo: ['courez tous les deux', 'si ton ami tombe, continue !'], etapes: [
      { t: 'fuir', pts: HERBES, txt: 'COURS ! Les raptors arrivent ! [Maj] pour sprinter, [Espace] pour sauter les troncs', cri: '🦖 COURS !!!', debut: function (O, Q, r) { r.ch = chasseur(O, r, { modeles: [['raptor', {}, 1.15, 0, 0], ['raptor', { c: 0x8a5a2a }, 1.05, 2.6, 2.5], ['raptor', { c: 0x4a5a6a }, 1.05, -2.6, 3.4]], vit: 9.2, mord: 2.6, dmg: 11, ico: '🦖', saute: 1, depart: 17, derriere: cH, cri: '🦖 CLAC ! Plus vite !' }); } }] },
    { titre: 'La débandade', ico: '🦏', pieces: 150, duo: ['un à gauche', 'un à droite'], etapes: [
      { t: 'fuir', pts: CANYON, txt: 'Traverse le canyon. Les tricératops foncent sur toi : change de côté !', cri: '🦏 ILS ARRIVENT EN FACE !', debut: function (O, Q, r) { r.ch = chasseur(O, r, { modeles: [['raptor', {}, 1.15, 0, 0], ['raptor', { c: 0x8a5a2a }, 1.05, 2, 3]], vit: 8.7, mord: 2.6, dmg: 10, ico: '🦖', saute: 1, depart: 20, derriere: cC }); r.tr = []; r.att = 1.5; }, maj: function (r, dt, O, s) {
        r.att -= dt; if (r.att <= 0 && s < cC.L - 60) { r.att = 3.5; var libre = r.lib = r.lib == null ? 1 : (r.lib + 1 + bas(alea() * 2)) % 3; [0, 1, 2].forEach(function (k) { if (k === libre) return; var b = r.tr.filter(function (q) { return !q.on; })[0]; if (!b) { b = { g: pose(O, r, 'triceratops', {}, 1.15) }; r.tr.push(b); } b.on = 1; b.s = min(cC.L, s + 62 + alea() * 4); b.l = (k - 1) * 5.6; b.t = 0; b.g.visible = true; }); O.toast(['⬅️ Passe à GAUCHE !', '⬆️ Reste au MILIEU !', '➡️ Passe à DROITE !'][libre], '#ffe066', true); O.son('horn', { vol: .7, pitch: .7 }); }
        var p = O.game.player.pos; r.tr.forEach(function (b) { if (!b.on) return; b.s -= 15 * dt; var q = cC.pos(b.s, b.l); b.g.position.set(q[0], R.h(q[0], q[1]), q[1]); b.g.rotation.y = q[2] + PI; E.animer(b.g, O.t + b.l, 15, false, .4); if (alea() < dt * 9 && O.game.effects.puff) O.game.effects.puff(new O.K.V3(q[0], 24.3, q[1]), { n: 1, color: 0xd8b48a, size: .7, grow: 1.4, life: .7, rise: .5, spread: .8, alpha: .5 }); if (!b.t && hyp(p.x - q[0], p.z - q[1]) < 2.5 && p.y < 26.4) { b.t = 1; O.game.player.hurt(16, new O.K.V3(q[0], p.y, q[1])); O.game.effects.addShake(.6); O.son('slam'); } if (b.s < s - 25 || b.s < 1) { b.on = 0; b.g.visible = false; } }); } }] },
    { titre: 'Enlevé !', ico: '🪽', pieces: 150, duo: ['chacun son ptéranodon', 'suivez-vous !'], etapes: [
      { t: 'cine', txt: 'Hé ! Lâche-moi !', plans: function () { return [{ de: [-296, 30, -150], a: [-280, 44, -170], vise: [-306, 26, -130], vise2: [-240, 60, -190], d: 2.4, son: 'flap', secousse: .5, txt: 'KRIIIII !', qui: 'Une maman ptéranodon' }, { de: [PI1.x + 22, 96, PI1.z + 22], a: [PI1.x + 15, 91, PI1.z + 16], vise: [PI1.x, 85, PI1.z], d: 2.2, txt: 'Elle croit que tu es son bébé... Heureusement, Flèche, sa grande fille, a compris.' }]; }, fin: function (O) { O.tp(PI1.x + .5, PI1.h + .2, PI1.z - 1.5, 0); } },
      { t: 'monter', id: 'ptera', sur: 'ptera', txt: 'Grimpe sur Flèche !', repere: [PI1.x, PI1.z - 1, PI1.h] },
      { t: 'course', sur: 'ptera', txt: 'Vole ! Passe dans les 9 anneaux, AU-DESSUS du volcan', temps: 55, r: 9, haut: 0, pts: [[-160, -200, 88], [-150, -110, 78], [-90, -40, 90], [-20, -10, 112], [60, 0, 130], [130, -40, 112], [180, -100, 84], [205, -160, 62], [212, -214, 46]], repere: [PI1.x, PI1.z - 1, PI1.h], recommence: function (r, O) { var m = O.montures.ptera; if (m) m.va(PI1.x, PI1.h + 4, PI1.z, .4); }, maj: function (r, dt, O) { if (O.dist(VX, VZ) < 120 && alea() < dt * 1.6) { var p = O.game.player.pos, q = [p.x + (alea() - .5) * 60, p.z + (alea() - .5) * 60]; O.game.effects.explosion(new O.K.V3(q[0], p.y - 14 + alea() * 10, q[1]), 3, { ringColor: 0xff8a3a }); O.son('explode', { vol: .3 }); O.game.effects.addShake(.12); } } }] },
    { titre: 'Le nid du Tyrannosaure', ico: '🥚', pieces: 220, duo: ['un regarde ses yeux', "l'autre avance"], etapes: [
      { t: 'cine', txt: 'Chut...', plans: function (O) { return [{ de: [NI.x + 34, 38, NI.z + 26], a: [NI.x + 18, 31, NI.z + 14], vise: [NI.x, 28, NI.z], d: 2.8, son: 'coeur', txt: "L'aiguille des secondes ! Sous le nez du Tyrannosaure... qui dort." }]; }, fin: function (O) { var m = O.montures.ptera; if (O.game.player.vehicle) O.game.vehicles.exit(true); if (m) { m.model.visible = false; m.enterR = 0; m.va(0, 200, -400); m.update = function () { }; } O.tp(NI.x + 33.5, NI.h + .2, NI.z + .5, PI / 2); } },
      { t: 'soleil', x: NI.x + 6, z: NI.z, depart: [NI.x + 33, NI.z], txt: "Va prendre l'aiguille. Quand il ouvre les yeux, NE BOUGE PLUS !" }] },
    { titre: 'Le volcan explose', ico: '🌋', pieces: 260, duo: ['regardez les cercles rouges', 'ne vous arrêtez jamais'], etapes: [
      { t: 'cine', txt: 'Oh non...', plans: function () { return [{ de: [NI.x + 20, 30, NI.z + 3], a: [NI.x + 23, 28, NI.z + 4], vise: [NI.x - 3, 31, NI.z], d: 1.8, son: 'roar', secousse: .8, txt: 'GRRRRRAAAAAAOOOOH !', qui: 'Le Tyrannosaure' }, { de: [230, 74, -170], a: [222, 84, -160], vise: [VX, 112, VZ], d: 2.8, son: 'boum', flash: .9, secousse: 1, titre: { titre: 'LE VOLCAN EXPLOSE !', texte: 'COURS JUSQU\'À LA VOITURE', couleur: '#ff6a2a' }, fx: function (F) { F.colonne && F.colonne([VX, 90, VZ], { couleur: 0xff6a1a, rayon: 16, duree: 3 }); F.onde && F.onde([VX, 118, VZ], { couleur: 0xff8a3a, rayon: 90, duree: 2.4 }); F.debris && F.debris([VX, 118, VZ], { rayon: 40, duree: 3 }); } }]; }, fin: function (O) { O.tp(FUITE1[0][0], R.h(FUITE1[0][0], FUITE1[0][1]) + .2, FUITE1[0][1], c1.pos(0, 0)[2]); } },
      { t: 'fuir', pts: FUITE1, txt: 'COURS ! Évite les cercles rouges !', cri: '🦖 IL EST JUSTE DERRIÈRE TOI !', debut: function (O, Q, r) { r.ch = trex(O, r, c1); cortege(O, r, [['raptor', 20, 9, 9.4], ['raptor', 27, -9, 9.8], ['triceratops', 36, 13, 8.8], ['longcou', 60, -20, 7.5]]); }, maj: function (r, dt, O, s) { pluie(O, r, dt, c1, s); majCortege(O, r, dt, c1, s); } },
      { t: 'fuir', pts: FUITE2, txt: 'Encore ! La voiture est au bout !', cri: '🚗 La voiture est réparée ! Cours !', debut: function (O, Q, r) { r.ch = trex(O, r, c2); cortege(O, r, [['triceratops', 24, 12, 9], ['raptor', 18, -10, 9.6], ['raptor', 40, 9, 9.8], ['triceratops', 60, -14, 8.6]]); }, maj: function (r, dt, O, s) { pluie(O, r, dt, c2, s, 13); majCortege(O, r, dt, c2, s); } }] },
    { titre: 'Pleine vitesse', ico: '🚗', pieces: 600, duo: ['chacun sa voiture', 'rendez-vous à la maison'], etapes: [
      { t: 'monter', id: 'voiture', sur: 'tempo', txt: 'SAUTE DANS LA VOITURE !', repere: [16, 326] },
      { t: 'course', sur: 'tempo', txt: 'FONCE ! Tout droit, sans freiner !', r: 9, haut: 1.5, pts: PISTE, repere: [16, 326], debut: function (O, Q, r) { r.ch = chasseur(O, r, { modeles: [['trex', {}, 1.25, 0, 0]], vit: 30, mord: 6, dmg: 9, ico: '🦖', lourd: 1, depart: 24 }); }, maj: function (r, dt, O) { r.go = 1; r.ch.maj(dt); r.pl = (r.pl || .8) - dt; if (r.pl < 0) { r.pl = .5; var p = O.game.player.pos, x = p.x + 30 + alea() * 30, z = p.z + (alea() < .5 ? -1 : 1) * (7 + alea() * 14); O.game.effects.explosion(new O.K.V3(x, R.h(x, z) + .5, z), 4, { ringColor: 0xff8a3a }); O.son('explode', { vol: .4 }); } } },
      { t: 'cine', txt: 'ACCROCHE-TOI !', plans: function (O) { var x = 432, z = 350, c = E.mTempo(O.K), t = E.crea(O.K, 'trex', {}), a = O.montures.tempo; O.racine.add(c); O.racine.add(t); if (a) a.model.visible = false; return [{ de: [x + 34, 34, z + 16], a: [x + 40, 36, z + 14], vise: [x, 30, z], vise2: [x + 22, 34, z], d: 2.2, son: 'monte', secousse: .4, image: function (k) { c.position.set(x + k * 30, 25.4 + sin(k * 2) * 9, z); c.rotation.set(.3 - k * .3, -PI / 2, 0, 'YXZ'); t.position.set(x - 13 + k * 15, 25, z); t.rotation.y = -PI / 2; E.animer(t, k * 4, 9, false, k); } }, { de: [x + 52, 37, z + 3], a: [x + 49, 36, z + 2], vise: [x + 30, 34, z], d: 1.5, son: 'foudre', flash: 1.6, secousse: 1, image: function (k) { c.position.set(x + 30 + k * 14, 34, z); c.rotation.set(0, -PI / 2, 0, 'YXZ'); c.visible = k < .55; }, fx: function (F) { F.foudre && F.foudre([x + 38, 34, z]); F.portail && F.portail([x + 44, 34, z], { couleur: 0x7fe0ff, rayon: 5 }); }, titre: { titre: "L'AIGUILLE DES SECONDES", texte: 'La troisième aiguille !', couleur: '#8affa0' } }]; } }], bravo: "Tu as l'aiguille des secondes !" }
  ];
  function trex(O, r, c) { return chasseur(O, r, { modeles: [['trex', {}, 1.25, 0, 0]], vit: 9.4, mord: 5.4, dmg: 17, ico: '🦖', lourd: 1, depart: 26, derriere: c }); }

  var QT = E.quetes(ID, { relief: R, missions: MISSIONS, persos: {}, couleur: '#8affa0', titre: 'champion',
    montures: { ptera: { des: 'ptera', jusque: 'e6', x: PI1.x, z: PI1.z + 1, y: PI1.h, yaw: .4, fixe: 1, o: {} }, tempo: { des: 'voiture', x: 26, z: 332, yaw: -PI / 2, fixe: 1, o: {} } },
    init: function (O, Q) {
      if (Q.s.k >= Q.S.length) { Q.s.k = 0; Q.s.n = {}; Q.s.t = 0; } O.calme = []; [['longcou', -96, 118, 6], ['longcou', -150, 96, 5], ['longcou', 380, -200, 7], ['triceratops', -80, 236, 6], ['triceratops', 240, 250, 8], ['triceratops', -40, -360, 8], ['raptor', 380, -40, 9], ['longcou', -40, -330, 6]].forEach(function (q) { var g = E.crea(O.K, q[0], {}); O.racine.add(g); O.calme.push({ g: g, x: q[1], z: q[2], r: q[3], a: alea() * 6 }); });
      O.casse = E.mTempo(O.K, true); O.casse.position.set(CR.x, CR.h, CR.z); O.casse.rotation.set(0, 2.2, .12); O.racine.add(O.casse); O.ailes = []; for (var i = 0; i < 6; i++) { var p = E.crea(O.K, 'ptera'); O.racine.add(p); O.ailes.push(p); }
    },
    arrive: function (O, prem, Q) { if (Q.s.k > 0) { var e = Q.S[Q.s.k], q = e && (e.repere || e.pts && e.pts[0]); if (q) O.tp(q[0] + .5, (q[2] == null ? R.h(q[0], q[1]) : q[2]) + .2, q[1] + .5); } },
    update: function (dt, O, Q) {
      if (Q.s.k > 0 && Q.s.k < Q.S.length && !E.cineEnCours) Q.s.t = (Q.s.t || 0) + dt; O.casse.visible = Q.s.k < Q.numero('voiture');
      if (O.casse.visible && O.dist(CR.x, CR.z) < 60 && alea() < dt * 7 && O.game.effects.puff) O.game.effects.puff(new O.K.V3(CR.x, 26, CR.z), { n: 1, color: 0x55505a, size: .6, grow: 1.4, life: 1.8, rise: 1.6, spread: .4, alpha: .5 });
      O.calme.forEach(function (c, i) { c.a += dt * .1; var x = c.x + cos(c.a) * c.r, z = c.z + sin(c.a) * c.r; c.g.visible = O.dist(x, z) < 260; if (!c.g.visible) return; c.g.position.set(x, R.h(x, z), z); c.g.rotation.y = -c.a + PI; E.animer(c.g, O.t + i, 1, false, 0); });
      O.ailes.forEach(function (g, i) { var a = O.t * .16 + i * 1.05, r = 90 + i * 22; g.position.set(-40 + cos(a) * r, 96 + i * 5 + sin(O.t * .5 + i) * 4, -60 + sin(a) * r); g.rotation.y = -a + PI; E.animer(g, O.t + i, 8, true, 0); });
      if (O.game.effects.puff && alea() < dt * (Q.s.k > 8 ? 22 : 8)) O.game.effects.puff(new O.K.V3(VX + (alea() - .5) * 34, 112 + alea() * 10, VZ + (alea() - .5) * 34), { n: 1, color: alea() < .3 ? 0xff7a2a : 0x4a4448, size: 7, grow: 8, life: 5, rise: 8, spread: 2, alpha: .5 });
    },
    fin: function (O, Q) { var t = Q.s.t || 0, b = Q.s.best, rec = !b || t < b; if (rec) Q.s.best = t; Q.s.fini = (Q.s.fini || 0) + 1; O.game.later(1.5, function () { O.popup({ title: '⏱️ ' + chrono(t), text: rec ? 'Nouveau record ! Reviens quand tu veux pour faire encore mieux' : 'Ton record : ' + chrono(b), color: '#8affa0' }); }); O.game.later(5, function () { if (O.monde === MM._.cour) MM.retour(); }); }
  });
  // ---- fuir { pts } ----
  QT.TYPES.fuir = function (e, r, O) {
    var c = e.c || (e.c = chemin(e.pts)), s = 0; O.repere = { x: e.pts[0][0] + .5, z: e.pts[0][1] + .5, y: R.h(e.pts[0][0], e.pts[0][1]) }; r.sansRayon = true;
    r.maj = function (dt) {
      if (!r.la) { r.la = 1; O.toast(e.cri, '#ff8a6a', true); O.son('roar'); } var p = O.game.player.pos; s = c.proj(p.x, p.z); if (c.d > 45) { r.perdu = (r.perdu || 0) + dt; if (r.perdu > 2) { r.perdu = 0; O.toast('🧭 Par ici ! Suis le chemin', '#9fe8ff', true); } } var q = c.pos(s + 26, 0); r.cible = { x: q[0], y: R.h(q[0], q[1]) + 1, z: q[1] }; r.txt = rond(min(100, s / c.L * 100)) + ' %';
      if (r.ch) r.ch.maj(dt); if (e.maj) e.maj(r, dt, O, s); if (s > c.L - 5 && c.d < 16) QT.suivant(e.k);
    };
  };
  // ---- soleil : avance quand il dort, ne bouge plus quand il ouvre les yeux ----
  QT.TYPES.soleil = function (e, r, O) {
    var g = pose(O, r, 'trex', {}, 1.25), ai = E.aiguille(O.K, 0x8affa0), et = 0, t = 3, D = e.depart, l = null, u = g.userData, lev = 0; ai.scale.setScalar(.8); ai.position.set(e.x, NI.h + 1, e.z); O.racine.add(ai); r.objs.push(ai); g.position.set(NI.x - 4, NI.h, NI.z); g.rotation.y = -PI / 2; O.repere = { x: D[0], z: D[1], y: NI.h }; r.cible = { x: e.x, y: NI.h + 1, z: e.z };
    r.maj = function (dt) {
      var p = O.game.player.pos, d = O.dist(e.x, e.z), v = l ? hyp(p.x - l[0], p.z - l[1]) / dt : 0; l = [p.x, p.z]; t -= dt; if (t <= 0) { et = (et + 1) % 3; t = et === 0 ? 1.7 + alea() * 1.9 : et === 1 ? .75 : 1.5 + alea() * .8; if (et === 1) O.son('roar', { vol: .3, pitch: .6 }); if (et === 2) { O.son('alarm', { vol: .5 }); r.gr = .22; } }
      lev += ((et === 2 ? 1 : et === 1 ? .35 : 0) - lev) * min(1, dt * 6); E.animer(g, O.t * (et ? 1 : .5), 0, false, 0); u.r.position.y = -1.9 + lev * 1.7; if (u.tete) u.tete.rotation.x = -.5 + lev * .5; ai.rotation.y += dt; ai.position.y = NI.h + 1 + sin(O.t * 2) * .15; if (et === 0 && alea() < dt * 1.5) O.eclat(NI.x + 1, NI.h + 4, NI.z, [0xbfe8ff], 2);
      O.bandeau(d > 45 ? '' : et === 0 ? '💤 <b style="color:#8affa0">Il dort : AVANCE !</b>' : et === 1 ? '👂 <b style="color:#ffd34d">Il bouge... STOP !</b>' : '👁️ <b style="color:#ff6a5a">NE BOUGE PLUS !</b>'); r.sansRayon = d < 14;
      if (et === 2 && d < 40) { r.gr -= dt; if (r.gr < 0 && v > .9) { et = 0; t = 2.6; l = null; O.son('roar'); O.game.effects.addShake(.7); O.game.player.hurt(8, g.position); O.toast('👁️ Il t\'a vu ! Recommence, tout doucement', '#ff9a8a', true); O.fondu(function () { O.tp(D[0] + .5, NI.h + .2, D[1] + .5, PI / 2); }); return; } }
      if (d < 2.2) { O.son('correct'); O.eclat(e.x, NI.h + 1.5, e.z, [0x8affa0, 0xffffff], 40); QT.suivant(e.k); }
    };
  };

  // =====================================================================================
  //  4. LE MONDE
  // =====================================================================================
  var V0 = function () { return QT.O && QT.O.v; }, JOUR = { top: 0x4a9ac8, bottom: 0xfbe6b8, fog: 0xd8dcb4, sun: 0xffe2a0, hs: 0xe8f4e0, hg: 0x7a7a4a, near: 80, far: 270, sunI: 2.8, elev: 44, hi: 1.25, exp: 1.02, bloom: .5 }, FEU = { top: 0x5a2420, bottom: 0xff8a3a, fog: 0xc0603a, sun: 0xff8a3a, hs: 0xffb890, hg: 0x5a3020, near: 45, far: 220, sunI: 2.2, elev: 20, hi: 1.05, exp: 1, bloom: .9 };
  MM.monde({ id: ID, nom: "L'Époque des Dinosaures", texte: 'Accroche-toi : 66 millions d\'années en arrière...', couleur: '#4fbf6a', rayon: 620, centre: { x: 0, z: 0 }, arrivee: { x: 9, z: 326, yaw: 1.2 }, nuages: false, musique: 'depart', texteLimite: '🌊 Il y a des monstres marins ici. Demi-tour !',
    terrain: R.terrain, zones: ZONES, detail: function (x, y, z, h) { if (x > -200 || y < 24 || h < 30) return 0; var v = window.MCOcean.v || V0(); return v ? [v.SAND, v.SAND, v.DIRT, v.BRICK, v.DIRT, v.SAND, v.GRAVEL][(y + (h2(x >> 3, z >> 3) * 1.4 | 0)) % 7] : 0; }, palette: function () { return QT.O && QT.s.k > QT.numero('e9') - 1 ? FEU : JOUR; }, protege: function (x, y, z) { R.h(x, z); return !!R.lieu || R.route < 7; }, mission: function (O) { var m = QT.mission(O); if (m && m.id !== 'fini' && QT.s.t) m.progres = '⏱️ ' + chrono(QT.s.t); return m; } });
  E.mondes[ID].relief = R; E.mondes[ID].lieux = LIEUX; E.mondes[ID].biome = biome;
})();
