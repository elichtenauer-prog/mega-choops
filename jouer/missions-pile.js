/* MEGA CHOOPS - « QUI ARME LES ZOMBIES ? » (31 décembre 2026) : 7 missions qui se suivent autour de la Méga-Pile.
   Chaque mission raconte un morceau de l'histoire et laisse quelque chose qui sert pour toujours :
     1. La piste des bottes vertes   -> le radar à zombies armés
     2. Le drone voleur de ciel      -> un drone ami qui défend la base
     3. Un, deux, trois, ZOMBIE !    -> les soldats tirent plus fort
     4. Le casse-tête électrique     -> un bouclier pour la Méga-Pile
     5. Les 4 soldats perdus         -> ils gardent la Méga-Pile
     6. Les aimants géants           -> moins de zombies armés dans tout le monde
     7. La Nuit des veilleuses       -> la vérité, et un ami inattendu
   Règle du mode Duo : l'avancement (M.s) ne fait que grandir, une étape se valide en lisant M.s, sync() remet le décor d'accord.
   Aucun bloc du monde n'est modifié : les décors sont posés par-dessus. Demande jouer/assaut.js. */
(function () {
  'use strict';
  var OC = window.MCOcean, AS = window.MCAssaut; if (!OC || !AS) return;
  var hyp = Math.hypot, min = Math.min, max = Math.max, abs = Math.abs, sin = Math.sin, cos = Math.cos, PI = Math.PI, rnd = Math.random, tel = false; try { tel = matchMedia('(pointer: coarse)').matches; } catch (e) { }

  // ---------- les lieux (prairies plates de l'Île Maîtresse, vérifiées) et les réglages ----------
  var REG = {
    PISTE: [[-104, 82], [-112, 77], [-109, 69], [-118, 66], [-124, 70], [-128, 63]],
    CAMP: { x: -138, z: 42, r: 15 }, PERDUS: { x: 18, z: 176 }, USINE: { x: 24, z: 136 }, NUIT: { x: -138, z: 42, r: 15 },
    PIECES: [120, 200, 220, 160, 250, 300, 800], ROTOR: 110, LAMPE: 7, FUITE: 25
  };
  var O, K, I, W, G, D, P, L = { g: {}, t: 0 };

  var MISSIONS = [
    { titre: 'La piste des bottes vertes', ico: '🥾', but: 'Suis les traces vertes devant le portail nord',
      intro: 'Bonjour, je suis le Professeur Volt ! Cette Méga-Pile éclaire toute l\'île. Mais depuis hier, les zombies ont des ARMES et ils veulent la voler. Quelqu\'un les aide ! Il y a des traces de bottes vertes devant le portail nord. Suis-les !',
      gain: 'Radar à zombies : les zombies armés sont montrés par un point rouge', fin: '« Usine Z », c\'est écrit sur la caisse. Il y a donc une usine secrète d\'armes !', duo: ['suis les traces', 'surveille autour'] },
    { titre: 'Le drone voleur de ciel', ico: '🛸', but: 'Tire sur les 4 moteurs du drone, au-dessus de la base',
      intro: 'Regarde en l\'air ! Un énorme drone livre des armes aux zombies, juste au-dessus de nous. Vise ses 4 moteurs qui brillent. Si on le fait tomber, je le répare et il travaillera pour nous !',
      gain: 'Bzz, le drone ami : il défend la base pendant les attaques', fin: 'Dans le drone, il y a une carte : les plans des armes sont cachés dans leur camp.', duo: ['vise les moteurs', 'arrête les zombies qui tombent du drone'] },
    { titre: 'Un, deux, trois, ZOMBIE !', ico: '🧟', but: 'Vole les 3 plans dans le camp. Dans la lumière, ne bouge plus !',
      intro: 'Mets ce masque de zombie et entre dans leur camp. Le secret : quand une lumière passe sur toi, NE BOUGE PLUS. Ils croiront que tu es un zombie qui dort. Rapporte les 3 plans !',
      gain: 'Les soldats connaissent leurs points faibles : ils tirent deux fois plus fort', fin: 'Sur les plans, les armes marchent avec NOTRE électricité. La Méga-Pile fuit quelque part !', duo: ['prends les plans', 'fais le guet et préviens'] },
    { titre: 'Le casse-tête électrique', ico: '⚡', but: 'Répare le boîtier électrique, à côté de la Méga-Pile',
      intro: 'Les zombies ont branché leur usine sur notre pile ! Va au boîtier, juste à côté d\'elle, et remets les câbles dans le bon sens. Touche un câble pour le tourner.',
      gain: 'Bouclier : la Méga-Pile résiste une fois et demie plus longtemps', fin: 'Le courant est coupé ! Et j\'entends un message radio : des soldats sont perdus à l\'est...', duo: ['tourne les câbles', 'cherche le chemin du courant'] },
    { titre: 'Les 4 soldats perdus', ico: '📻', but: 'Retrouve les 4 soldats, à l\'est, sans te faire viser',
      intro: '« Krrr... ici le sergent Biscotte... des snipers nous surveillent... on n\'ose plus bouger ! » Va les chercher, dans la prairie à l\'est de la base. Quand un rayon rouge te vise, saute de côté !',
      gain: 'Les 4 soldats montent la garde autour de la Méga-Pile', fin: 'Le sergent a vu l\'usine : elle est juste à côté de leur cachette, au nord.', duo: ['délivre les soldats', 'occupe-toi des snipers'] },
    { titre: 'Les aimants géants', ico: '🧲', but: 'Colle un aimant sur les 3 machines de l\'Usine Z',
      intro: 'Voilà mon invention : l\'AIMANT GÉANT ! Colle-en un sur chaque machine de l\'Usine Z. Toutes leurs armes vont s\'envoler d\'un coup ! Mais dès que le troisième est posé, cours !',
      gain: 'L\'usine est fermée : deux fois moins de zombies armés se promènent dans le monde', fin: 'Bizarre... Dans l\'usine, il y avait surtout des petites lampes de chevet. Pourquoi des lampes ?', duo: ['pose les aimants', 'arrête les gardiens'] },
    { titre: 'La Nuit des veilleuses', ico: '🌙', but: 'Allume les 5 veilleuses dans le camp des zombies',
      intro: 'J\'ai compris ! Ces lampes de chevet... Les zombies ont PEUR DU NOIR ! Voilà pourquoi ils veulent notre lumière. Prends ces 5 veilleuses géantes et allume-les dans leur camp cette nuit. Reste près de chacune le temps qu\'elle s\'allume.',
      gain: 'Zonzon le zombie devient ton ami', fin: '', duo: ['reste près de la veilleuse', 'protège ton ami'] }
  ];

  // ---------- petits outils ----------
  function groupe(boites, x, y, z, ry) { var g = new K.Group(); if (boites) K.Ln(g, boites); g.position.set(x, y, z); g.rotation.y = ry || 0; O.racine.add(g); return g; }
  function sol(x, z) { var y = O.sol(x, z, 40, 12); return y == null ? 23 : y; }
  function fermer(nom) { var d = L.g[nom]; if (!d) return; (d.objets || []).forEach(function (g) { O.racine.remove(g); }); (d.ennemis || []).forEach(function (e) { if (!e.dead) e.die(true); }); (d.pnjs || []).forEach(function (n) { n.visible = false; O.racine.remove(n.m); O.racine.remove(n.mark); var i = O.pnjs.indexOf(n); if (i >= 0) O.pnjs.splice(i, 1); }); (d.prises || []).forEach(function (o) { O.racine.remove(o.g); var i = O.objets.indexOf(o); if (i >= 0) O.objets.splice(i, 1); }); delete L.g[nom]; bande(''); }
  function decor(nom, f) { if (L.g[nom]) return L.g[nom]; var d = L.g[nom] = { objets: [], ennemis: [], pnjs: [], prises: [] }; f(d); return d; }
  function zombie(d, type, arme, x, z, y) { var e = G.enemies.spawn(type, x, (y == null ? sol(x, z) : y) + .1, z, 'mc-pile'); if (arme) AS.armer(e, arme); e.forceEngaged = true; d.ennemis.push(e); return e; }
  function vivants(d) { var n = 0; d.ennemis.forEach(function (e) { if (!e.dead) n++; }); return n; }
  function bande(t) { if (t !== L.bande) { L.bande = t; O.bandeau(t); } }
  function jpos() { var p = G.player; return p.vehicle ? p.vehicle.pos : p.pos; }
  function pousser(liste, v) { if (liste.indexOf(v) < 0) { liste.push(v); return true; } return false; }
  function courante() { return M.s.i < 7 && M.s.pris > M.s.i ? M.s.i : -1; }
  function reussir(i) {
    if (M.s.i !== i) return; M.s.i = i + 1; var m = MISSIONS[i]; O.sync();
    O.bravo({ title: m.ico + ' ' + m.titre.toUpperCase() + ' : RÉUSSI !', text: '🎁 ' + m.gain, sub: m.fin, color: '#5dffa0' }, REG.PIECES[i], 'quete');
    if (i < 6) G.later(7, function () { if (M.s.i === i + 1) O.toast('🔋 Le Professeur Volt t\'attend près de la Méga-Pile', '#5dffa0'); });
  }

  // =====================================================================================
  //  LE PROFESSEUR VOLT
  // =====================================================================================
  function parler(n) {
    var s = M.s, i = s.i;
    if (i >= 7) { n.dire(['La Méga-Pile brille comme jamais, grâce à toi !', 'Zonzon dort comme un bébé depuis qu\'il a sa veilleuse.', 'Le Général Zombie n\'écoute personne. Reste prêt, il reviendra !'][Math.floor(rnd() * 3)]); return; }
    if (D.attack) { n.dire('Pas maintenant ! Protège la Méga-Pile !'); return; }
    if (s.pris > i) { n.dire(MISSIONS[i].but + ' ! ' + (i === 0 ? 'C\'est au nord, de l\'autre côté du portail.' : 'Suis la flèche jaune.')); L.suivre = true; return; }
    s.pris = i + 1; L.suivre = true; n.dire(MISSIONS[i].intro, 14); O.sync(); O.sauver();
    G.later(1.2, function () { var m = MISSIONS[i]; O.toast(m.ico + ' Mission ' + (i + 1) + ' / 7 : ' + m.titre, '#5dffa0', true); });
  }

  // =====================================================================================
  //  LES 7 MISSIONS
  // =====================================================================================
  var INDICES = ['👣 Des traces de bottes vertes et collantes. Beurk !', '🔩 Un boulon encore chaud. Ils transportent des machines !', '👣 Ils étaient au moins dix. Les traces sont fraîches !', '🧦 Une chaussette de zombie. Elle sent le fromage !', '🏷️ Une étiquette : « USINE Z - fragile ». Attention, on n\'est pas seuls !', ''];
  function piste(dt, j) {
    var s = M.s, d = decor('piste', function (d) {
      REG.PISTE.forEach(function (q, k) {
        var y = sol(q[0], q[1]), g; if (k < 5) { var a = REG.PISTE[k + 1], l = Math.atan2(-(a[0] - q[0]), -(a[1] - q[1])), b = []; for (var n = 0; n < 4; n++) b.push([.26, .04, .5, n % 2 ? .28 : -.28, .03, 1 - n * 1.1, 0x5dff5a], [.26, .04, .18, n % 2 ? .28 : -.28, .03, 1.4 - n * 1.1, 0x5dff5a]); g = groupe(b, q[0], y, q[1], l); }
        else { g = groupe([[1.7, 1, 1.1, 0, .5, 0, 0x6b4a2f], [1.8, .12, 1.2, 0, 1.02, 0, 0x4a3524], [.7, .5, .04, 0, .5, -.58, 0x8dff5a], [.4, .08, .05, 0, .64, -.6, 0x15171c], [.4, .08, .05, 0, .36, -.6, 0x15171c], [.36, .08, .05, 0, .5, -.6, 0x15171c, 0, 0, .7]], q[0], y, q[1], .3); }
        d.objets.push(g); g.visible = false; g.userData.k = k;
      });
    }), q = REG.PISTE[min(5, s.piste)], y = sol(q[0], q[1]);
    d.objets.forEach(function (g) { g.visible = g.userData.k <= s.piste; });
    if (s.piste >= 4 && !d.garde) { d.garde = 1; if (hyp(j.x - q[0], j.z - q[1]) < 60) { zombie(d, 'mutant', 'pistol', -132, 58); zombie(d, 'mutant', 'pistol', -122, 57); zombie(d, 'mutant', null, -134, 66); } }
    cap(q[0], y + 1.4, q[1]); bande('🥾 La piste<small>indices ' + s.piste + ' / 6</small>');
    if (hyp(j.x - q[0], j.z - q[1]) < 2.6 && abs(j.y - y) < 4) { O.eclat(q[0], y + .6, q[1], [0x5dff5a, 0xffffff], 16); O.son('pickup'); if (s.piste < 5) { O.toast(INDICES[s.piste], '#b8ff9a', true); s.piste++; } else { s.piste = 6; reussir(0); } }
  }

  function modeleDrone(k) {
    var g = new K.Group(); K.Ln(g, [[2.6, .9, 3.4, 0, 0, 0, 0x3c4452], [1.8, .5, 2.2, 0, .6, 0, 0x2a303b], [1.2, .5, .2, 0, .1, -1.76, 0xff4d5e], [.5, .2, .1, -.8, .1, -1.75, 0xffe14a], [.5, .2, .1, .8, .1, -1.75, 0xffe14a], [6.6, .22, .3, 0, .2, -1.6, 0x565f70], [6.6, .22, .3, 0, .2, 1.6, 0x565f70], [1.6, 1.1, 1.6, 0, -.95, 0, 0x6b4a2f], [.7, .5, .04, 0, -.95, -.82, 0x8dff5a]]);
    g.scale.setScalar(k); return g;
  }
  function modeleRotor() { var g = new K.Group(), h = new K.Group(); K.Ln(g, [[.9, .7, .9, 0, 0, 0, 0x2a303b], [.95, .2, .95, 0, 0, 0, 0xff8a3a]]); K.Ln(h, [[3, .06, .3, 0, 0, 0, 0xc8d0dc], [.3, .06, 3, 0, 0, 0, 0xc8d0dc]]); h.position.y = .5; g.add(h); var b = new K.Mesh(new K.Sphere(.34, 8, 6), new K.Basic({ color: 0xffb347 })); b.position.y = -.35; g.add(b); g.userData = { helice: h }; return g; }
  var COINS = [[-3.2, -1.6], [3.2, -1.6], [-3.2, 1.6], [3.2, 1.6]];
  function drone(dt, j) {
    var s = M.s, B = P.s, d = decor('drone', function (d) {
      var g = modeleDrone(1); O.racine.add(g); d.objets.push(g); d.m = g; d.t = 0; d.p = new K.V3(B.x, B.y + 15, B.z); d.colis = 8;
      d.rot = COINS.map(function (c, k) { if (s.rotors.indexOf(k) >= 0) return null; var e = O.ennemi({ type: 'rotor', nom: 'Moteur du drone', hp: REG.ROTOR, w: 1.1, h: 1.4, aggro: 0, modele: modeleRotor(), x: B.x, y: B.y + 15, z: B.z, mort: function () { pousser(M.s.rotors, k); O.son('explode'); O.toast('💥 Moteur cassé ! ' + M.s.rotors.length + ' / 4', '#ffb347', true); O.sauver(); } }); var dg = e.damage; e.damage = function (n, a, o) { if (!(o && o.ally)) dg.call(this, n, a, o); }; d.ennemis.push(e); return e; });
    }), n = s.rotors.length; d.t += dt;
    var chute = n >= 4, a = d.t * .22, r = 13, x = B.x + cos(a) * r, z = B.z + sin(a) * r;
    if (!chute) { d.p.set(x, B.y + 14.5 - n * 1.6 + sin(d.t * 1.3) * .6, z); d.m.rotation.set(sin(d.t * 2) * .05 * (1 + n), -a, n * .06 * sin(d.t * 5)); }
    else { if (!d.sol) d.sol = max(B.y + 1.6, W.topAt(d.p.x, d.p.z, d.p.y, B.y - 2) + 2.2); if (d.p.y > d.sol) { d.p.y = max(d.sol, d.p.y - dt * 7); d.m.rotation.y += dt * 4; d.m.rotation.z = .3; if (rnd() < .5) G.effects.puff(d.p.clone(), { n: 1, color: 0x5a5a5a, size: 1, grow: 1.5, life: 1, rise: 1, spread: .8, alpha: .6 }); if (d.p.y <= d.sol) { G.effects.explosion(d.p.clone(), 4); G.effects.addShake(.8); O.son('bigExplode'); } } }
    d.m.position.copy(d.p);
    d.rot.forEach(function (e, k) { if (!e || e.dead) return; if (s.rotors.indexOf(k) >= 0) { e.die(true); return; } var c = COINS[k], w = -a, cx = c[0] * cos(w) + c[1] * sin(w), cz = -c[0] * sin(w) + c[1] * cos(w); e.pos.set(d.p.x + cx, d.p.y - .1, d.p.z + cz); e.model.userData.helice.rotation.y += dt * 24; });
    // il lâche des zombies armés en parachute
    var pres = hyp(j.x - B.x, j.z - B.z) < 60; if (!chute && pres && (d.colis -= dt) < 0) { d.colis = 13; if (vivants(d) - (4 - n) < 3) { var y = W.topAt(d.p.x, d.p.z, d.p.y - 2, B.y - 2); if (y > 0) { var e = zombie(d, 'mutant', rnd() < .6 ? 'pistol' : 'smg', d.p.x, d.p.z, d.p.y - 3); d.para = d.para || []; var pa = groupe([[1.9, .3, 1.9, 0, 3.3, 0, 0xff8a3a], [1.3, .3, 1.3, 0, 3.6, 0, 0xffffff], [.05, 1.4, .05, -.7, 2.5, 0, 0xffffff], [.05, 1.4, .05, .7, 2.5, 0, 0xffffff]], e.pos.x, e.pos.y, e.pos.z); d.objets.push(pa); d.para.push([e, pa]); } } }
    (d.para || []).forEach(function (q) { var e = q[0], g = q[1]; if (!g.visible) return; if (e.dead || e.onGround) { g.visible = false; return; } e.vel.y = max(e.vel.y, -3.2); g.position.copy(e.pos); });
    cap(d.p.x, d.p.y + (chute ? 1 : 2), d.p.z); bande('🛸 Le drone<small>' + (chute ? 'touche-le pour le réparer !' : 'moteurs cassés ' + n + ' / 4') + '</small>');
    if (chute && d.p.y <= d.sol + .1 && hyp(j.x - d.p.x, j.z - d.p.z) < 5 && abs(j.y - d.p.y) < 6) reussir(1);
  }

  function tente(x, z, ry, c) { return groupe([[3.2, .16, 3, -.95, 1.15, 0, c, 0, 0, .78], [3.2, .16, 3, .95, 1.15, 0, c, 0, 0, -.78], [.12, 2.3, .12, 0, 1.15, -1.45, 0x5d4a35], [.12, 2.3, .12, 0, 1.15, 1.45, 0x5d4a35], [2.4, .08, 2.8, 0, .04, 0, 0x4a3a2c]], x, sol(x, z), z, ry); }
  function lampadaire(x, z) { return groupe([[.4, .2, .4, 0, .1, 0, 0x2a303b], [.16, 5, .16, 0, 2.5, 0, 0x3c4452], [.8, .5, .8, 0, 5.1, 0, 0x2a303b], [.6, .1, .6, 0, 4.82, 0, 0xfff0a0]], x, sol(x, z), z); }
  var PLANS = [[-6, -7], [8, -3], [-3, 6]], LUM = [[-7, 1, 7, 6, .55, .37, 0], [7, -5, 6, 7, .43, .61, 2], [0, 5, 8, 5, .37, .5, 4]];
  function campDecor(d, C) { [[-9, -9, .6, 0x6a4a86], [9, -9, -.6, 0x4a6a3a], [10, 7, -2.2, 0x6a4a86], [-10, 7, 2.2, 0x86604a]].forEach(function (q) { d.objets.push(tente(C.x + q[0], C.z + q[1], q[2], q[3])); }); if (K.fire) { try { var f = K.fire(); f.position.set(C.x, sol(C.x, C.z), C.z); O.racine.add(f); d.objets.push(f); } catch (e) { } } }
  function camp(dt, j) {
    var s = M.s, C = REG.CAMP, d = decor('camp', function (d) {
      campDecor(d, C); d.lum = LUM.map(function (l) { d.objets.push(lampadaire(C.x + l[0] * 1.4, C.z + l[1] * 1.4)); var g = new K.Group(), m = new K.Mesh(new K.Cyl(3, 3, .04, 28), new K.Basic({ color: 0xffe98a, transparent: true, opacity: .42, depthWrite: false })), c = new K.Mesh(new K.Cyl(.25, 3, 5, 20, 1, true), new K.Basic({ color: 0xffe98a, transparent: true, opacity: .1, depthWrite: false, side: 2 })); c.position.y = 2.5; g.add(m, c); O.racine.add(g); d.objets.push(g); return g; });
      d.prises = PLANS.map(function (q, k) { var x = C.x + q[0], z = C.z + q[1]; return O.objet({ boites: [[.7, .5, .05, 0, 0, 0, 0x3a7fe0], [.5, .05, .06, 0, .1, 0, 0xffffff], [.4, .05, .06, -.05, -.06, 0, 0xffffff]], x: x, y: sol(x, z), z: z, rayon: 1.8, couleur: 0x7fc0ff, hauteurFaisceau: 6, visible: function () { return courante() === 2 && M.s.plans.indexOf(k) < 0; }, pris: function (o) { o.pris = false; if (pousser(M.s.plans, k)) { O.toast('📘 Plan secret ' + M.s.plans.length + ' / 3', '#7fc0ff', true); O.sauver(); } } }); });
      d.masque = new K.Group(); K.Ln(d.masque, [[.6, .56, .56, 0, 1.62, 0, 0x6f9a4a], [.14, .14, .04, -.14, 1.68, -.3, 0xfff27a], [.14, .14, .04, .14, 1.68, -.3, 0xfff27a], [.34, .08, .04, 0, 1.46, -.3, 0x2a1f2a], [.64, .16, .6, 0, 1.9, 0, 0x4a3a56]]); d.masque.visible = false; G.player.model.add(d.masque); d.t = 0; d.vu = 0; d.px = j.x; d.pz = j.z;
    }), dc = hyp(j.x - C.x, j.z - C.z), dedans = dc < C.r + 4; d.t += dt;
    if (dc < 60 && !d.peuple) { d.peuple = 1; for (var i = 0; i < 7; i++) { var a = i / 7 * PI * 2, e = zombie(d, 'mutant', null, C.x + cos(a) * (5 + i % 3 * 3), C.z + sin(a) * (5 + i % 3 * 3)); e.forceEngaged = false; e.aggro = .01; } }
    d.ennemis.forEach(function (e) { if (!e.dead && e.aggro < 1) { if (hyp(e.pos.x - C.x, e.pos.z - C.z) > C.r - 1) { var q = Math.atan2(C.z - e.pos.z, C.x - e.pos.x); e.wander = { x: cos(q), z: sin(q), t: 3 }; } if (e.hp < e.def.hp) d.alerte = 1; } });
    var lum = false; LUM.forEach(function (l, k) { var x = C.x + l[0] + cos(d.t * l[4] + l[6]) * l[2], z = C.z + l[1] + sin(d.t * l[5] + l[6]) * l[3]; d.lum[k].position.set(x, sol(x, z) + .06, z); if (hyp(j.x - x, j.z - z) < 3) lum = true; });
    var v = hyp(j.x - d.px, j.z - d.pz) / max(dt, .001); d.px = j.x; d.pz = j.z; d.bouge = (d.bouge || 0) * .8 + min(12, v) * .2;
    if (dedans && !d.dit) { d.dit = 1; O.toast('🧟 Tu portes le masque. Dans la lumière : NE BOUGE PLUS !', '#ffe98a', true); }
    d.masque.visible = dedans;
    if (dedans && lum && d.bouge > 1) d.vu += dt * 1.5; else d.vu = max(0, d.vu - dt * .8);
    d.lum.forEach(function (g) { g.children[0].material.color.setHex(d.vu > .05 ? 0xff5a3a : 0xffe98a); });
    if (d.vu > 1 || d.alerte && !d.fache) {
      d.vu = 0; O.son('alarm');
      if (d.alerte) { d.fache = 1; d.ennemis.forEach(function (e, k) { e.aggro = 26; e.forceEngaged = true; if (k % 3 === 0) AS.armer(e, 'pistol'); }); O.toast('🚨 Tu les as réveillés ! Prends les plans quand même', '#ff4d5e', true); }
      else { O.toast('🚨 REPÉRÉ ! « Un zombie ne danse pas ! » Recommence depuis l\'entrée', '#ff7a5a', true); var ex = C.x + 2, ez = C.z + C.r + 7; O.fondu(function () { O.tp(ex, sol(ex, ez) + .3, ez, 0); }); }
    }
    var reste = null, bd = 1e9; PLANS.forEach(function (q, k) { if (s.plans.indexOf(k) >= 0) return; var r = hyp(j.x - C.x - q[0], j.z - C.z - q[1]); if (r < bd) { bd = r; reste = q; } });
    if (s.plans.length >= 3) { G.player.model.remove(d.masque); reussir(2); return; }
    cap(C.x + reste[0], sol(C.x + reste[0], C.z + reste[1]) + 2, C.z + reste[1]); bande('🧟 Un, deux, trois, ZOMBIE !<small>plans ' + s.plans.length + ' / 3' + (dedans ? lum ? ' · 🔦 NE BOUGE PLUS !' : ' · 👀 avance' : '') + '</small>');
  }

  // --- le casse-tête : des câbles à tourner ---
  function boitier() { decor('boitier', function (d) { var x = P.s.x - 4.5, z = P.s.z + .5, g = groupe([[1.5, 1.8, .5, 0, 1.2, 0, 0x4a5260], [1.3, 1.6, .06, 0, 1.2, -.27, 0x2a303b], [.1, 1.2, .05, -.35, 1.2, -.32, 0xff4d5e], [.1, 1.2, .05, 0, 1.2, -.32, 0xffe14a], [.1, 1.2, .05, .35, 1.2, -.32, 0x5dffa0], [.3, .4, .3, -.5, .2, 0, 0x2a303b], [.3, .4, .3, .5, .2, 0, 0x2a303b]], x, P.s.y, z); d.objets.push(g); d.x = x; d.z = z; }); }
  function cables(dt, j) {
    boitier(); var d = L.g.boitier; if (M.s.cables >= 2) { reussir(3); return; } cap(d.x, P.s.y + 2.8, d.z); bande('⚡ Le casse-tête électrique<small>' + M.s.cables + ' / 2</small>');
    if (!L.ecran && hyp(j.x - d.x, j.z - d.z) < 3.2 && abs(j.y - P.s.y) < 3 && !G.player.vehicle && O.pressE('ouvrir le boîtier ⚡')) puzzle();
  }
  function puzzle() {
    var N = M.s.cables ? 5 : 4, T = [], i, x = 0, y = Math.floor(rnd() * N), y0 = y, de = 8, vus = {};   // 1 nord, 2 est, 4 sud, 8 ouest
    for (i = 0; i < N * N; i++) T.push(rnd() < .55 ? 5 : 3);
    // un chemin sûr de gauche à droite
    while (x < N) { vus[x + ',' + y] = 1; var ch = [[2, 1, 0]]; if (de !== 1 && y > 0 && !vus[x + ',' + (y - 1)]) ch.push([1, 0, -1], [1, 0, -1]); if (de !== 4 && y < N - 1 && !vus[x + ',' + (y + 1)]) ch.push([4, 0, 1], [4, 0, 1]); var c = ch[Math.floor(rnd() * ch.length)]; T[y * N + x] = de | c[0]; de = { 1: 4, 2: 8, 4: 1 }[c[0]]; x += c[1]; y += c[2]; }
    var y1 = y; T = T.map(function (m) { var k = Math.floor(rnd() * 4); while (k--) m = tourne(m); return m; });
    var el = document.createElement('div'); el.id = 'mc-cables'; L.ecran = el;
    el.innerHTML = '<style>#mc-cables{position:fixed;inset:0;z-index:80;background:rgba(8,14,26,.82);display:flex;align-items:center;justify-content:center;font-family:var(--text,system-ui);color:#fff;gap:18px}#mc-cables .g{display:grid;gap:5px;background:#1b2434;padding:12px;border-radius:16px;border:3px solid #5dffa0}#mc-cables .c{width:min(13vh,13vw,82px);aspect-ratio:1;background:#2b374d;border:0;border-radius:10px;padding:0;cursor:pointer;touch-action:manipulation}#mc-cables .c svg{width:100%;height:100%;display:block;transition:transform .12s}#mc-cables path{stroke:#7b8aa5;stroke-width:16;stroke-linecap:round;fill:none}#mc-cables .on path{stroke:#ffe14a}#mc-cables .t{max-width:250px;text-align:left}#mc-cables h2{font:800 26px var(--title,system-ui);color:#5dffa0;margin:0 0 8px}#mc-cables p{font-size:17px;line-height:1.35;margin:0 0 14px}#mc-cables button.x{font:800 17px var(--text,system-ui);background:#3c4b66;color:#fff;border:0;border-radius:12px;padding:12px 18px;cursor:pointer}@media (max-width:700px) and (orientation:portrait){#mc-cables{flex-direction:column}}</style><div class="t"><h2>⚡ Panneau ' + (M.s.cables + 1) + ' / 2</h2><p>Touche les câbles pour les tourner. Amène le courant de la pile 🔋 (à gauche) jusqu\'à l\'ampoule 💡 (à droite).</p><button class="x">Fermer</button></div><div class="g" style="grid-template-columns:auto repeat(' + N + ',auto) auto"></div>';
    var gr = el.querySelector('.g'), B = []; for (var r = 0; r < N; r++) { gr.insertAdjacentHTML('beforeend', '<span style="align-self:center;font-size:30px;width:36px;text-align:center">' + (r === y0 ? '🔋' : '') + '</span>'); for (var q = 0; q < N; q++) (function (k) { var b = document.createElement('button'); b.className = 'c'; b.setAttribute('aria-label', 'câble'); b.onclick = function () { if (el.gagne) return; T[k] = tourne(T[k]); O.son('tick'); voir(); }; gr.appendChild(b); B[k] = b; })(r * N + q); gr.insertAdjacentHTML('beforeend', '<span style="align-self:center;font-size:30px;width:36px;text-align:center">' + (r === y1 ? '💡' : '') + '</span>'); }
    function voir() {
      var on = {}, pile = [[0, y0, 8]], ok = false; while (pile.length) { var a = pile.pop(), k = a[1] * N + a[0]; if (a[0] < 0 || a[1] < 0 || a[0] >= N || a[1] >= N || on[k] || !(T[k] & a[2])) continue; on[k] = 1; var m = T[k]; if (m & 1) pile.push([a[0], a[1] - 1, 4]); if (m & 4) pile.push([a[0], a[1] + 1, 1]); if (m & 8) pile.push([a[0] - 1, a[1], 2]); if (m & 2) { if (a[0] === N - 1 && a[1] === y1) ok = true; pile.push([a[0] + 1, a[1], 8]); } }
      B.forEach(function (b, k) { var m = T[k], p = ''; if (m & 1) p += 'M50 50V6'; if (m & 2) p += 'M50 50H94'; if (m & 4) p += 'M50 50V94'; if (m & 8) p += 'M50 50H6'; b.innerHTML = '<svg viewBox="0 0 100 100"><path d="' + p + '"/></svg>'; b.className = 'c' + (on[k] ? ' on' : ''); });
      if (ok && !el.gagne) { el.gagne = 1; M.s.cables++; O.son('gate'); O.sauver(); setTimeout(function () { fermerEcran(); if (M.s.cables < 2) puzzle(); }, 900); }
    }
    el.N = N; el.T = T; el.voir = voir; el.B = B; voir(); document.body.appendChild(el); el.querySelector('.x').onclick = fermerEcran; L.touche = function (e) { if (e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); fermerEcran(); } }; addEventListener('keydown', L.touche, true);
    if (I.mode === 'playing') I.mode = 'paused'; if (G.input.unlock) G.input.unlock();
  }
  function tourne(m) { return (m << 1 | m >> 3) & 15; }
  function fermerEcran() { if (!L.ecran) return; L.ecran.remove(); L.ecran = null; removeEventListener('keydown', L.touche, true); if (I.mode === 'paused') G.resume(); }

  var CACHES = [[-9, -4], [7, -7], [10, 6], [-5, 9]], NOMS = ['Sergent Biscotte', 'Caporal Pistache', 'Soldat Mimolette', 'Soldate Cannelle'];
  var LOOK = function (k) { return { haut: 0x5a6b3a, bas: 0x47552e, cheveux: [0x5a3a22, 0x1f1a16, 0xc98a3a, 0x8a3a22][k], chapeau: 'casque', couleurChapeau: 0x4f5f3a, ceinture: 0x2f3a1e, moustache: k ? 0 : 0x5a3a22 }; };
  function perdus(dt, j) {
    var s = M.s, C = REG.PERDUS, d = decor('perdus', function (d) {
      CACHES.forEach(function (q, k) {
        var x = C.x + q[0], z = C.z + q[1], y = sol(x, z); d.objets.push(groupe([[2.6, .5, .8, 0, .25, -1.2, 0xc9ae78], [2.2, .45, .75, .1, .72, -1.2, 0xbfa36c], [.8, .5, 1.6, -1.4, .25, -.2, 0xc9ae78]], x, y, z));
        if (s.sold.indexOf(k) < 0) { var n = O.pnj({ id: 'mc-perdu' + k, nom: NOMS[k], ico: '🪖', col: '#5a6b3a', look: LOOK(k), x: x, y: y, z: z, marque: function () { return '!'; } }); n.k = k; d.pnjs.push(n); }
      });
    }), dc = hyp(j.x - C.x, j.z - C.z);
    if (dc < 50 && !d.garde) { d.garde = 1; [[-14, -17, 'sniper'], [13, -18, 'sniper'], [18, 12, 'sniper'], [0, -2, 'smg'], [3, 3, 'pistol']].forEach(function (q) { var e = zombie(d, 'mutant', q[2], C.x + q[0], C.z + q[1]); e.aggro = q[2] === 'sniper' ? 44 : 18; }); O.toast('🎯 Des snipers ! Cours d\'un mur de sacs à l\'autre', '#ffb347', true); }
    var cible = null, bd = 1e9; d.pnjs.forEach(function (n) { if (s.sold.indexOf(n.k) >= 0) { n.visible = false; return; } var r = hyp(j.x - n.x, j.z - n.z); if (r < bd) { bd = r; cible = n; } });
    if (cible && bd < 2.8 && abs(j.y - cible.y) < 4 && pousser(s.sold, cible.k)) { O.eclat(cible.x, cible.y + 1, cible.z, [0x9fd36a, 0xffffff], 26); O.son('pickup'); cible.visible = false; O.toast('🪖 ' + NOMS[cible.k] + ' : ' + ['« Enfin ! Je rentre à la base ! »', '« Merci ! J\'ai eu si peur ! »', '« Tu as un sandwich ? »', '« Vite, on file ! »'][cible.k] + ' ' + s.sold.length + ' / 4', '#9fd36a', true); O.sauver(); }
    if (s.sold.length >= 4) { reussir(4); return; } if (cible) cap(cible.x, cible.y + 2.6, cible.z); bande('📻 Les soldats perdus<small>retrouvés ' + s.sold.length + ' / 4</small>');
  }

  var MACH = [[-8, 0], [0, -8], [8, 1]];
  function usine(dt, j) {
    var s = M.s, C = REG.USINE, d = decor('usine', function (d) {
      var y = sol(C.x, C.z); d.y = y;
      d.objets.push(groupe([[13, .2, 1.8, 0, .9, 0, 0x2a303b], [13, .5, .2, 0, .75, -.95, 0xffb02a], [13, .5, .2, 0, .75, .95, 0xffb02a], [.4, .9, 1.6, -6, .45, 0, 0x3c4452], [.4, .9, 1.6, 0, .45, 0, 0x3c4452], [.4, .9, 1.6, 6, .45, 0, 0x3c4452]], C.x, y, C.z + 6));
      [[-11, -9], [11, -9]].forEach(function (q) { d.objets.push(groupe([[2.4, 7, 2.4, 0, 3.5, 0, 0x8a4a3a], [2.8, .6, 2.8, 0, 7.1, 0, 0x5a2f26], [1.8, .1, 1.8, 0, 7.45, 0, 0x15171c]], C.x + q[0], sol(C.x + q[0], C.z + q[1]), C.z + q[1])); });
      d.objets.push(groupe([[9, 1.8, .3, 0, 6, 0, 0x2a303b], [.35, 6, .35, -4, 3, 0, 0x3c4452], [.35, 6, .35, 4, 3, 0, 0x3c4452], [2, .3, .1, 0, 6.6, -.2, 0x8dff5a], [2, .3, .1, 0, 5.4, -.2, 0x8dff5a], [2.1, .3, .1, 0, 6, -.2, 0x8dff5a, 0, 0, .55]], C.x, sol(C.x, C.z - 14), C.z - 14, PI));
      d.mach = MACH.map(function (q) { var g = groupe([[2.6, 2.4, 2, 0, 1.2, 0, 0x565f70], [2.7, .3, 2.1, 0, 2.2, 0, 0xffb02a], [1.4, 1, .1, 0, 1.2, -1.02, 0x15171c], [1, .5, .1, 0, 1.2, -1.06, 0xff5a3a], [.4, 1.2, .4, .8, 2.9, .5, 0x3c4452]], C.x + q[0], sol(C.x + q[0], C.z + q[1]), C.z + q[1]), a = new K.Group(); K.Ln(a, [[.4, 1.1, .4, -.5, .55, 0, 0xe03a3a], [.4, 1.1, .4, .5, .55, 0, 0xe03a3a], [1.4, .4, .4, 0, 0, 0, 0xe03a3a], [.42, .3, .42, -.5, 1.1, 0, 0xdfe6ee], [.42, .3, .42, .5, 1.1, 0, 0xdfe6ee]]); a.position.y = 2.6; a.scale.setScalar(1.4); g.add(a); d.objets.push(g); return { g: g, a: a, x: C.x + q[0], z: C.z + q[1] }; });
      d.tapis = []; if (window.MCForge) for (var i = 0; i < (tel ? 2 : 5); i++) try { var id = ['pistol', 'smg', 'sniper', 'rocket', 'pistol'][i], w = MCForge.modele(id); w.scale.setScalar(1.6); w.rotation.y = PI / 2; O.racine.add(w); d.objets.push(w); d.tapis.push(w); } catch (e) { }
      d.t = 0;
    }), dc = hyp(j.x - C.x, j.z - C.z); d.t += dt;
    if (dc < 45 && !d.garde && s.aim.length < 3) { d.garde = 1; [['mutant', 'smg', -5, -4], ['mutant', 'pistol', 6, -5], ['mutant', 'sniper', 0, 10], ['mutant', 'rocket', 11, 5], ['toilet', 'smg', -11, 6], ['colosse', 'rocket', 0, -3]].forEach(function (q) { zombie(d, q[0], q[1], C.x + q[2], C.z + q[3]); }); O.toast('🏭 L\'Usine Z ! Attention au Colosse et à ses roquettes', '#ffb347', true); }
    if (!d.boum) d.tapis.forEach(function (w, i) { var u = (d.t * .12 + i / d.tapis.length) % 1; w.position.set(C.x - 6 + u * 12, d.y + 1.25, C.z + 6); });
    d.mach.forEach(function (m, k) { m.a.visible = s.aim.indexOf(k) >= 0; if (m.a.visible) m.a.position.y = 2.6 + sin(d.t * 6) * .06; else if (!d.boum) m.g.position.x = m.x + sin(d.t * 40) * .015; });
    var cible = null, bd = 1e9; d.mach.forEach(function (m, k) { if (s.aim.indexOf(k) >= 0) return; var r = hyp(j.x - m.x, j.z - m.z); if (r < bd) { bd = r; cible = m; cible.k = k; } });
    if (cible) { cap(cible.x, d.y + 3.6, cible.z); bande('🧲 Les aimants géants<small>posés ' + s.aim.length + ' / 3</small>'); if (bd < 3.6 && !G.player.vehicle && O.pressE('coller un aimant géant 🧲') && pousser(s.aim, cible.k)) { O.son('gate'); O.eclat(cible.x, d.y + 3, cible.z, [0xe03a3a, 0xffffff], 24); O.toast('🧲 Aimant ' + s.aim.length + ' / 3' + (s.aim.length > 2 ? ' ! COURS ! Tout va s\'envoler !' : ''), '#ff8a8a', true); O.sauver(); } return; }
    // tout est collé : on s'éloigne, puis toutes les armes s'envolent
    if (d.fuite == null) d.fuite = s.boum ? 0 : REG.FUITE; if (!d.boum) { d.fuite -= dt; bande('🏃 Éloigne-toi de l\'usine !<small>' + Math.ceil(max(0, d.fuite)) + ' s</small>'); cap(C.x, d.y + 3, C.z); if (rnd() < dt * 8) O.eclat(C.x + (rnd() - .5) * 16, d.y + 2 + rnd() * 3, C.z + (rnd() - .5) * 12, [0x7fd8ff, 0xffffff], 4); if (dc > 24 && d.fuite < REG.FUITE - 3 || d.fuite <= 0) { d.boum = .01; if (dc < 14) { G.player.hurt(12, new K.V3(C.x, d.y, C.z)); O.toast('💥 Trop près ! La prochaine fois, cours plus vite', '#ffb347'); } } return; }
    if (d.boum) {
      d.boum += dt; var n = Math.floor(d.boum / .35); if (n !== d.nb && n < 9) { d.nb = n; G.effects.explosion(new K.V3(C.x + (rnd() - .5) * 18, d.y + 1 + rnd() * 3, C.z + (rnd() - .5) * 14), 4 + rnd() * 2); G.effects.addShake(.5); O.son(n % 3 ? 'explode' : 'bigExplode'); }
      d.tapis.forEach(function (w, i) { w.position.y += dt * (6 + i * 2); w.rotation.x += dt * 5; w.rotation.z += dt * 4; }); d.mach.forEach(function (m, k) { m.g.position.y += dt * (3 + k) * d.boum; m.g.rotation.z += dt * .6; }); d.ennemis.forEach(function (e) { if (!e.dead && e.arme) desarmer(e); });
      bande('💥 L\'Usine Z est fermée !'); if (d.boum > 3.6) { s.boum = 1; reussir(5); }
    }
  }
  function desarmer(e) { if (!e.arme) return; var g = e.arme.g; if (e.arme.ray) { e.arme.ray.visible = false; } e.model.remove(g); e.arme = null; e.goal = null; O.eclat(e.pos.x, e.pos.y + 1.4, e.pos.z, [0xffe14a, 0xffffff], 8); }

  var LAMPES = [[0, -10], [10, -3], [6, 9], [-6, 9], [-10, -3]];
  function veilleuse(x, z) { var g = groupe([[1.1, .3, 1.1, 0, .15, 0, 0x7a5a9a], [.3, 1.6, .3, 0, 1, 0, 0x9a7aba], [.2, .2, .1, -.2, 2.45, -.62, 0x2a2230], [.2, .2, .1, .2, 2.45, -.62, 0x2a2230], [.36, .08, .1, 0, 2.15, -.62, 0x2a2230]], x, sol(x, z), z, Math.atan2(-(REG.NUIT.x - x), -(REG.NUIT.z - z))), m = new K.Mesh(new K.Sphere(.66, 14, 10), new K.Lambert({ color: 0x8a8296, emissive: 0xffd070, emissiveIntensity: 0 })); m.position.y = 2.3; g.add(m); g.userData.boule = m; var h = new K.Mesh(new K.Cyl(7, 7, .04, 32), new K.Basic({ color: 0xffd070, transparent: true, opacity: 0, depthWrite: false })); h.position.y = .05; g.add(h); g.userData.halo = h; return g; }
  function calmer(e) { if (e.mcCalme) return; e.mcCalme = 1; desarmer(e); e.forceEngaged = false; e.aggro = .01; e.wander = { x: 0, z: 0, t: 1e9 }; e.untargetable = true; var a = e.animate; e.animate = function (dt, v) { a.call(this, dt, 0); var p = this.model.userData.parts; this.model.position.y -= .42; if (p.legL) { p.legL.rotation.x = p.legR.rotation.x = 1.5; } if (p.armL) p.armL.rotation.x = p.armR.rotation.x = .5; if (p.head) p.head.rotation.x = .1 + sin(this.t * 1.5) * .06; }; O.eclat(e.pos.x, e.pos.y + 2, e.pos.z, [0xff9ad5, 0xffd070, 0xffffff], 10); }
  function nuit(dt, j) {
    var s = M.s, C = REG.NUIT, d = decor('nuit', function (d) { campDecor(d, C); d.v = LAMPES.map(function (q) { var g = veilleuse(C.x + q[0], C.z + q[1]); d.objets.push(g); return g; }); d.ch = 0; d.vague = 0; d.fin = 0; }), dc = hyp(j.x - C.x, j.z - C.z), n = s.lampes.length;
    if (dc < 60 && !d.noir) { d.noir = 1; var di = G.dayInfo(); if (di.night < .8) { O.fondu(function () { I.dayT = .9; }); } O.toast('🌙 La nuit tombe sur le camp. Allume les 5 veilleuses !', '#ffd070', true); }
    d.v.forEach(function (g, k) { var on = s.lampes.indexOf(k) >= 0, u = g.userData, c = on ? 1 : d.k === k ? d.ch / REG.LAMPE * .6 : 0; u.boule.material.emissiveIntensity += (c * 1.5 - u.boule.material.emissiveIntensity) * min(1, dt * 4); u.halo.material.opacity = c * .3; });
    d.ennemis.forEach(function (e) { if (e.dead || e.mcCalme) return; for (var q = 0; q < 5; q++) if (s.lampes.indexOf(q) >= 0) { var g = d.v[q]; if (hyp(e.pos.x - g.position.x, e.pos.z - g.position.z) < 7) { calmer(e); return; } } });
    if (n >= 5) {
      if (!d.fin) { d.ennemis.forEach(function (e) { if (!e.dead) calmer(e); }); for (var c = 0; c < 5; c++) O.eclat(d.v[c].position.x, d.v[c].position.y + 3, d.v[c].position.z, [0xffd070, 0xff9ad5, 0xffffff], 30); d.z = O.pnj({ id: 'mc-zonzon0', nom: 'Zonzon', ico: '🧟', col: '#5f8a3a', pitch: .6, look: ZONZON, x: C.x, y: sol(C.x, C.z + 3), z: C.z + 3, marque: function () { return '!'; }, parler: function (z) { finale(z); } }); d.pnjs.push(d.z); O.son('victory'); }
      d.fin += dt; cap(C.x, sol(C.x, C.z + 3) + 2.6, C.z + 3); bande('🌙 Ils se calment tous...<small>parle au petit zombie</small>'); return;
    }
    var cible = null, bd = 1e9; d.v.forEach(function (g, k) { if (s.lampes.indexOf(k) >= 0) return; var r = hyp(j.x - g.position.x, j.z - g.position.z); if (r < bd) { bd = r; cible = k; } });
    var g = d.v[cible]; cap(g.position.x, g.position.y + 3.6, g.position.z); if (d.k !== cible) { d.k = cible; d.ch = 0; }
    if (dc < 34 && (d.vague -= dt) < 0) { d.vague = 7.5; var act = d.ennemis.filter(function (e) { return !e.dead && !e.mcCalme; }).length; if (act < (tel ? 5 : 7)) for (var i = 0; i < (n > 1 ? 2 : 1); i++) { var a = rnd() * PI * 2, x = C.x + cos(a) * 24, z = C.z + sin(a) * 24; zombie(d, rnd() < .8 ? 'mutant' : 'toilet', rnd() < .4 ? ['pistol', 'smg', 'sniper'][Math.floor(rnd() * 3)] : null, x, z).aggro = 60; } }
    if (bd < 5) { d.ch += dt; if (rnd() < dt * 6) O.eclat(g.position.x, g.position.y + 2.4, g.position.z, [0xffd070], 2); } else d.ch = max(0, d.ch - dt * .5);
    if (d.ch >= REG.LAMPE && pousser(s.lampes, cible)) { d.ch = 0; O.son('gate'); O.eclat(g.position.x, g.position.y + 2.5, g.position.z, [0xffd070, 0xffffff], 40); O.toast('💡 Veilleuse ' + s.lampes.length + ' / 5 ! Regarde : ils s\'assoient et sourient', '#ffd070', true); O.sauver(); }
    bande('🌙 La Nuit des veilleuses<small>allumées ' + n + ' / 5' + (bd < 5 ? ' · 💡 ' + Math.round(d.ch / REG.LAMPE * 100) + ' %' : '') + '</small>');
  }
  var ZONZON = { peau: 0x8fbf5a, haut: 0x7a5a9a, bas: 0x4a3a56, cheveux: 0x4a3a56, nez: 0x6f9a4a, iris: 0xffb02a, taille: .85, rayures: 0xffe98a };
  function finale(z) {
    z.dire('On ne voulait pas faire de mal... On a PEUR DU NOIR. La Méga-Pile, c\'était pour notre veilleuse. Et le Général Zombie nous a dit que les armes nous protégeraient des monstres sous le lit !', 13);
    if (L.finT) return; L.finT = 1; G.later(9, function () { L.finT = 0; if (M.s.i !== 6) return; I.dayT = .27; reussir(6); O.medaille('pile-paix', 'Gardien de la lumière', '💡', 'Découvrir pourquoi les zombies voulaient la Méga-Pile'); G.later(7, function () { O.popup({ title: '🧟 ZONZON EST TON AMI !', text: 'Il habite maintenant à côté de la Méga-Pile, avec sa veilleuse. Le Général Zombie, lui, n\'écoute personne : il attaquera encore. Mais tu sais comment te défendre !', color: '#ffd070' }); }); });
  }

  // =====================================================================================
  //  CE QU'ON GAGNE POUR TOUJOURS
  // =====================================================================================
  function radar(dt) {   // 1. le radar à zombies armés
    var e = L.rad; if (!e) { e = L.rad = document.createElement('canvas'); e.width = e.height = 120; e.id = 'mc-radar'; e.style.cssText = 'position:absolute;left:16px;top:' + (tel ? 74 : 118) + 'px;width:' + (tel ? 62 : 92) + 'px;height:' + (tel ? 62 : 92) + 'px;pointer-events:none;z-index:6;display:none'; var h = document.getElementById('hud'); (h || document.body).appendChild(e); }
    if ((L.radT = (L.radT || 0) - dt) > 0) return; L.radT = .12; var p = G.player, L2 = I.world === 'iles' ? G.enemies.list : [], pts = []; for (var i = 0; i < L2.length; i++) { var z = L2[i]; if (z.dead || !z.arme && z !== AS.A.porteur) continue; var dx = z.pos.x - p.pos.x, dz = z.pos.z - p.pos.z, d = hyp(dx, dz); if (d < 60 && abs(z.pos.y - p.pos.y) < 25) pts.push([dx, dz, d, z === AS.A.porteur]); }
    e.style.display = pts.length ? 'block' : 'none'; if (!pts.length) return; var c = e.getContext('2d'), yaw = p.yaw, s = sin(yaw), o = cos(yaw); c.clearRect(0, 0, 120, 120); c.fillStyle = 'rgba(8,30,24,.72)'; c.beginPath(); c.arc(60, 60, 56, 0, 7); c.fill(); c.strokeStyle = '#5dffa0'; c.lineWidth = 3; c.stroke(); c.globalAlpha = .35; c.lineWidth = 1.5; c.beginPath(); c.arc(60, 60, 28, 0, 7); c.stroke(); c.globalAlpha = 1; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(60, 51); c.lineTo(66, 67); c.lineTo(54, 67); c.fill();
    pts.forEach(function (q) { var x = q[0] * o - q[1] * s, y = q[0] * s + q[1] * o; c.fillStyle = q[3] ? '#5dffa0' : '#ff4d5e'; c.beginPath(); c.arc(60 + x / 60 * 52, 60 + y / 60 * 52, q[3] ? 8 : 5, 0, 7); c.fill(); });
  }
  function ami(dt) {   // 2. Bzz, le drone ami
    var B = P.s, d = L.bzz; if (!d) { d = L.bzz = { m: modeleDrone(.42), h: [], t: 0, cd: 0, p: new K.V3(B.x + 5, B.y + 5, B.z), but: new K.V3() }; COINS.forEach(function (c) { var h = new K.Group(); K.Ln(h, [[2.4, .06, .24, 0, 0, 0, 0xdfe6ee], [.24, .06, 2.4, 0, 0, 0, 0xdfe6ee]]); h.position.set(c[0], .6, c[1]); d.m.add(h); d.h.push(h); }); O.racine.add(d.m); }
    d.t += dt; var att = !!D.attack, c = null, bd = 60; if (att) { D.baseEnemies.forEach(function (e) { if (e.dead) return; var r = e === AS.A.porteur ? -1 : hyp(e.pos.x - B.x, e.pos.z - B.z); if (r < bd) { bd = r; c = e; } }); }
    if (c) d.but.set(c.pos.x, max(c.pos.y + 7, B.y + 9), c.pos.z); else d.but.set(B.x + cos(d.t * .5) * 5, B.y + 5.5 + sin(d.t * 1.4) * .4, B.z + sin(d.t * .5) * 5);
    var dx = d.but.x - d.p.x, dz = d.but.z - d.p.z, l = hyp(dx, dz); d.p.lerp(d.but, min(1, dt * (c ? 1.6 : 1))); d.m.position.copy(d.p); if (l > .5) d.m.rotation.y = Math.atan2(-dx, -dz); d.m.rotation.x = -min(.3, l * .03); d.h.forEach(function (h) { h.rotation.y += dt * 26; });
    if (c && (d.cd -= dt) < 0 && l < 5) { d.cd = 2.2; var q = c.pos.clone(); D.addTracer(d.p.clone(), q.clone().setY(q.y + 1)); G.effects.burst(q.clone().setY(q.y + 1), [0x5dffa0, 0xffffff, 0xffd34d], 14, 5, .5, .16); O.son('turret'); var t = []; D.baseEnemies.forEach(function (e) { if (!e.dead && e.pos.distanceTo(q) < 3.2) t.push(e); }); t.forEach(function (e) { e.damage(170, null, { ally: true, explosive: true }); }); }
  }
  function gardes(dt) {   // 5. les 4 soldats retrouvés
    var B = P.s; if (!L.gar) L.gar = CACHES.map(function (q, k) { var a = PI / 4 + k * PI / 2, x = B.x + cos(a) * 5, z = B.z + sin(a) * 5, n = O.pnj({ id: 'mc-garde' + k, nom: NOMS[k], ico: '🪖', col: '#5a6b3a', look: LOOK(k), x: x, y: B.y, z: z, yaw: Math.atan2(-cos(a), -sin(a)), parler: function (n) { n.dire(['« Personne ne touchera à cette pile ! »', '« Merci de nous avoir retrouvés ! »', '« Toujours pas de sandwich ? »', '« Je surveille le nord. Toi, le reste ! »'][k]); } }); n.cd = k * .3; try { var w = new K.Group(); K.Ln(w, [[.1, .14, .7, 0, 0, -.2, 0x2b2f38], [.05, .05, .4, 0, .03, -.7, 0x15171c]]); w.position.set(.34, .95, -.35); n.m.add(w); } catch (e) { } return n; });
    if (!D.attack) return; L.gar.forEach(function (n) { if ((n.cd -= dt) > 0) return; n.cd = .55 + rnd() * .2; var c = null, bd = 24; D.baseEnemies.forEach(function (e) { if (e.dead) return; var r = hyp(e.pos.x - n.x, e.pos.z - n.z); if (r < bd) { bd = r; c = e; } }); if (!c) return; n.m.rotation.y = Math.atan2(-(c.pos.x - n.x), -(c.pos.z - n.z)); var o = new K.V3(n.x, n.y + 1.1, n.z), v = c.center.clone(); if (W.raycast(o, v.clone().sub(o).normalize(), bd - 1)) return; D.hitscan(o, c, 26, 1); });
  }
  function zonzon() { if (L.zz) return; var x = P.s.x + 3.6, z = P.s.z + 3.6; L.zz = O.pnj({ id: 'mc-zonzon', nom: 'Zonzon', ico: '🧟', col: '#5f8a3a', pitch: .6, look: ZONZON, x: x, y: P.s.y, z: z, yaw: PI, parler: function (n) { n.dire(['Grrr... pardon, je voulais dire : bonjour !', 'Ma veilleuse s\'appelle Lulu.', 'Le Général Zombie dit que je suis trop gentil. Merci, mon Général !', 'Tu sais ce qui fait peur à un zombie ? Le noir. Et les brocolis.', 'J\'ai rendu mon lance-roquettes. Maintenant je collectionne les chaussettes.'][Math.floor(rnd() * 5)]); } }); var g = groupe([[.5, .16, .5, 0, .08, 0, 0x7a5a9a], [.12, .6, .12, 0, .42, 0, 0x9a7aba]], x + 1, P.s.y, z), m = new K.Mesh(new K.Sphere(.28, 12, 8), new K.Basic({ color: 0xffd070 })); m.position.y = .9; g.add(m); }

  function cap(x, y, z) { if (AS.A.vol || !L.suivre || I.world !== 'iles') return; var j = jpos(); if (hyp(j.x - x, j.z - z) > 420) { L.suivre = false; return; } G.missions.targetPos = (L.cap || (L.cap = new K.V3())).set(x, y, z); }

  var FAIRE = [piste, drone, camp, cables, perdus, usine, nuit], NOM = ['piste', 'drone', 'camp', 'boitier', 'perdus', 'usine', 'nuit'];
  var M = OC.module({
    id: 'pile', missions: MISSIONS,
    // i : missions réussies. pris : missions acceptées. Le reste : ce qui est déjà trouvé (ne fait que grandir)
    etat: function () { return { i: 0, pris: 0, piste: 0, rotors: [], plans: [], cables: 0, sold: [], aim: [], boum: 0, lampes: [] }; },
    init: function (o) {
      O = o; K = o.K; I = o.I; W = o.W; G = o.game; D = G.defense; P = AS.pile; if (!D || !P.s) { M.mort = true; return; }
      var x = P.s.x + 4.2, z = P.s.z - 1.5; L.volt = O.pnj({ id: 'mc-volt', nom: 'Professeur Volt', ico: '👩‍🔬', col: '#1f8a5a', pitch: 1.25, look: { haut: 0xf4f6fa, bas: 0x2f6f5a, cheveux: 0xffb02a, couettes: 1, lunettes: 1, foulard: 0x5dffa0 }, x: x, y: P.s.y, z: z, yaw: PI / 2, parler: parler, marque: function () { return !D.ally() || M.s.i > 6 ? null : M.s.pris > M.s.i ? '?' : '!'; } });
      var hs = D.hitscan; D.hitscan = function (a, b, n, k) { return hs.call(D, a, b, M.s.i > 2 ? n * 2 : n, k); };   // 3. les soldats tirent plus fort
      L.sauvage = AS.REG.SAUVAGE;
    },
    sync: function () {
      if (M.mort || !P.s) return; var s = M.s, c = courante(); NOM.forEach(function (n, k) { if (k !== c) { if (k === 2 && L.g.camp && L.g.camp.masque) G.player.model.remove(L.g.camp.masque); fermer(n); } });
      OC.mcPile = { bouclier: s.i > 3 }; AS.REG.SAUVAGE = s.i > 5 ? L.sauvage / 2 : L.sauvage; if (s.i > 6) zonzon();
    },
    update: function (dt) {
      if (M.mort || I.mode !== 'playing') return; L.t += dt; var s = M.s, j = jpos(), c = courante(), db = hyp(j.x - P.s.x, j.z - P.s.z);
      if (s.i > 0) radar(dt); if (s.i > 1 && db < 170) ami(dt); if (s.i > 4 && db < 170) gardes(dt);
      if (!s.vuVolt && db < 24 && D.ally() && !D.attack) { s.vuVolt = 1; O.toast('🔋 Le Professeur Volt a un message pour toi, près de la Méga-Pile', '#5dffa0', true); }
      AS.A.retour = null; if (c >= 0) { var Z = [[-116, 73], [P.s.x, P.s.z], [REG.CAMP.x, REG.CAMP.z], [P.s.x, P.s.z], [REG.PERDUS.x, REG.PERDUS.z], [REG.USINE.x, REG.USINE.z], [REG.NUIT.x, REG.NUIT.z]][c]; var dz = hyp(j.x - Z[0], j.z - Z[1]); AS.A.retour = dz < 60 && c !== 1 && c !== 3 ? [Z[0], Z[1] + (c === 0 ? 14 : 30)] : null; if (D.attack && c !== 1 && db < 130) { bande(''); return; } if (hyp(j.x - Z[0], j.z - Z[1]) < 230) { FAIRE[c](dt, j); if (c === M.s.i && hyp(j.x - Z[0], j.z - Z[1]) > 110) bande(''); } else { if (L.g[NOM[c]]) { if (c === 2) G.player.model.remove(L.g.camp.masque); fermer(NOM[c]); } } }
    }
  });
  window.MCPile = { M: M, L: L, REG: REG, MISSIONS: MISSIONS, FAIRE: FAIRE, parler: function () { parler(L.volt); } };
})();
