/* MEGA CHOOPS - Le Goéland : LA VIE DU NAVIRE (navire.js)
   À l'ancre : la grille de navire-plan.js répond à la place du monde (W.get), donc murs, sols, tirs, caméra et monstres marchent comme partout.
   En mer : la grille est éteinte, le modèle glisse librement et le joueur est à la barre (un « bateau » de ocean.js).
   L'ancre se jette n'importe où en eau profonde ; le navire se range alors sur l'un des 4 points cardinaux.
   Rien n'est écrit dans les blocs du monde. Sauvegarde : mods.ocean.mods.navire (voir navire-missions.js) ; ancT = [x, z, quart de tour]. */
(function () {
  'use strict';
  var OC = window.MCOcean, P = OC && OC.navirePlan, X = OC && OC.navireModele; if (!P || !X) return;
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, floor = Math.floor, rond = Math.round, hyp = Math.hypot, MER = OC.MER, Y = P.Y, G = P.G;
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function angle(a) { return Math.atan2(sin(a), cos(a)); }
  var CS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  var N = OC.navire = { on: false, mer: false, ox: 0, oz: 0, q: 0, c: 1, s: 0, REG: { VITESSE: 19, CANON: { degats: 60, zone: 6, cadence: 1.5, vitesse: 92 }, FOND: 14 }, courant: 1, attache: [], bord: [], cine: null, t: 0 };
  var muet = 0, O, K, g, W;

  // ================= la place du navire =================
  function maison() { var l = OC.lieuDe('porteavions'); return [rond(l.x), rond(l.z), 0]; }
  function caler(a) { N.ox = a[0]; N.oz = a[1]; N.q = ((a[2] % 4) + 4) % 4; N.c = CS[N.q][0]; N.s = CS[N.q][1]; }
  N.maison = maison;
  N.yaw = function () { return N.mer ? N.b.yaw : N.q * PI / 2; };
  N.monde = function (u, y, w, o) { var c = N.c, s = N.s, x = N.ox, z = N.oz; if (N.mer) { c = cos(N.b.yaw); s = sin(N.b.yaw); x = N.b.pos.x; z = N.b.pos.z; } o = o || {}; o.x = x + c * u + s * w; o.y = y; o.z = z - s * u + c * w; return o; };
  N.local = function (x, y, z, o) { var c = N.c, s = N.s, ax = N.ox, az = N.oz; if (N.mer) { c = cos(N.b.yaw); s = sin(N.b.yaw); ax = N.b.pos.x; az = N.b.pos.z; } var dx = x - ax, dz = z - az; o = o || {}; o.u = c * dx - s * dz; o.y = y; o.w = s * dx + c * dz; return o; };
  // la case du navire à un endroit du monde (255 = rien)
  function caseEn(x, y, z) { if (y < P.Y0 || y > P.Y1) return 255; var dx = x + .5 - N.ox, dz = z + .5 - N.oz; if (dx > 97 || dx < -97 || dz > 97 || dz < -97) return 255; var u = floor(N.c * dx - N.s * dz), w = floor(N.s * dx + N.c * dz); if (u < P.U0 || u > P.U1 || w < P.W0 || w > P.W1) return 255; return G[((y - P.Y0) * P.NW + (w - P.W0)) * P.NU + (u - P.U0)]; }
  N.caseEn = caseEn;
  N.dedans = function () { var p = O.game.player.pos, l = N.local(p.x, p.y, p.z); return N.on && abs(l.u) < 26 && l.w > -95 && l.w < 92 && l.y > 12 && l.y < 60 ? l : null; };
  N.salle = function () { var l = N.dedans(); return l ? P.salleEn(l.u, l.y + .2, l.w) : null; };

  // branché dès la création du jeu : le joueur sauvé à bord ne tombe jamais à travers le pont
  var jeu0 = OC.jeu; OC.jeu = function (game, kit) { var J = jeu0(game, kit); try { if (J) brancher(J); } catch (e) { console.error('navire', e); } return J; };
  function brancher(J) {
    O = N.O = J; K = J.K; g = J.game; W = J.W; X.meubler(); caler(maison()); N.on = true;
    var get0 = W.get.bind(W); W.get = function (x, y, z) { if (N.on && !muet && y >= 11 && y <= 46 && J.I.world === 'iles') { var v = caseEn(x, y, z); if (v !== 255) return v; } return get0(x, y, z); };
    var pb0 = W.placeBlock.bind(W); W.placeBlock = function (x, y, z, id) { if (N.on && J.I.world === 'iles') { var l = N.local(x + .5, y, z + .5); if (abs(l.u) < 26 && l.w > -95 && l.w < 93 && y > 10 && y < 60) { if (J.I.time > (N.pbT || 0)) { N.pbT = J.I.time + 4; J.toast('⚓ Règlement de la Marine : on ne construit pas sur un navire', '#ffd0a0'); } return false; } } return pb0(x, y, z, id); };
    var e0 = OC.eau; OC.eau = function (x, y, z) { if (N.on && y > 11 && y < 24 && caseEn(floor(x), floor(y), floor(z)) !== 255) return false; return e0(x, y, z); };
    var ds = J.deserialize; J.deserialize = function (d) { ds.call(J, d); var s = N.m && N.m.s; if (s) { caler(s.ancT || maison()); ancrer(true); } };
  }
  // quand le jeu refabrique un morceau du monde, le navire ne compte pas
  function sourd() { var m0 = W.mesh; W.mesh = function (c) { muet++; try { return m0.call(W, c); } finally { muet--; } }; }

  // ================= l'eau : pas de mer dans la coque =================
  var SECS = [];
  function secs() {
    SECS.forEach(function (s) { var i = OC.secs.indexOf(s); if (i >= 0) OC.secs.splice(i, 1); }); SECS = []; if (!N.on) return;
    for (var w = -84; w < 88; w += 4) { var h = min(P.demi(w + .1, 21.8), P.demi(w + 3.9, 21.8)) - .3; if (h < 1) continue; var a = N.monde(-h, 0, w), b = N.monde(h, 0, w + 4), s = [min(a.x, b.x), 13, min(a.z, b.z), max(a.x, b.x), 24, max(a.z, b.z)]; SECS.push(s); OC.secs.push(s); }
  }

  // ================= jeter et lever l'ancre =================
  function ancrer(vite) {
    N.mer = false; N.on = true; muet = 0; secs(); champs = {}; var y = N.q * PI / 2;
    if (N.S) { N.S.modele.position.set(N.ox, MER, N.oz); N.S.modele.rotation.set(0, y, 0); N.S.ponton.visible = true; N.S.modele.updateMatrixWorld(true); }
    if (N.b) { N.b.pos.set(N.ox, MER, N.oz); N.b.yaw = y; N.b.vel.set(0, 0, 0); N.b.yawRate = 0; N.b.camYaw = 0; }
    N.attache.forEach(function (f) { try { f(!vite); } catch (e) { console.error('navire attache', e); } });
    var vo = OC.voyages; if (vo) vo.L.forEach(function (l) { if (l.id !== 'porteavions') return; var m = N.monde(-20, 22, 38); l.nom = 'Le Goéland'; l.ico = '⚓'; l.x = N.ox; l.z = N.oz; l.r = 110; l.at = [m.x, 22.05, m.z]; l.yaw = N.yaw() - PI / 2; if (vo.M && vo.M.pierres) { var pi = vo.M.pierres.porteavions; if (pi && pi.g) O.racine.remove(pi.g); vo.M.pierres.porteavions = null; } });
    if (OC.bateaux && OC.bateaux.lieux) OC.bateaux.lieux.forEach(function (q) { if (q[2] === 'pa') { q[0] = N.ox; q[1] = N.oz; } });
    placerBord();
  }
  // un objet du bord (coffre, objet, personnage) : garde sa place dans le navire
  N.fixe = function (o, u, y, w, yaw) { var f = { o: o, u: u, y: y, w: w, yaw: yaw || 0 }; N.bord.push(f); poser(f); return f; };
  var TM = {};
  function poser(f) { var o = f.o, m = N.monde(f.u, f.y, f.w, TM), a = N.yaw() + f.yaw; o.x = m.x; o.y = m.y; o.z = m.z; if (o.va) { o.va(m.x, m.y, m.z); o.yaw0 = a; if (N.mer || !f.pose) o.m.rotation.y = a; f.pose = 1; } else if (o.g) { o.g.position.set(m.x, m.y, m.z); o.g.rotation.y = a; } else if (o.position) { o.position.set(m.x, m.y, m.z); o.rotation.y = a; } }
  function placerBord() { N.bord.forEach(poser); }
  N.peutAncrer = function () {
    var q = ((rond(N.b.yaw / (PI / 2)) % 4) + 4) % 4, x = rond(N.b.pos.x), z = rond(N.b.pos.z), c = CS[q][0], s = CS[q][1];
    if (hyp(x, z) > 790) return null;
    for (var w = -92; w <= 92; w += 8) for (var u = -24; u <= 16; u += 8) { var px = x + c * u + s * w, pz = z - s * u + c * w; if (OC.type(px, pz) !== 1 || OC.fond(px, pz) > 12) return null; for (var y = 13; y <= 32; y += 3) if (W.solid(px, y, pz)) return null; }
    return [x, z, q];
  };
  N.jeter = function (a) { N.m.s.ancT = a; caler(a); ancrer(); O.son('slam', { pitch: .5, vol: .6 }); O.sauver(); };
  N.lever = function () {
    if (N.mer) return; N.mer = true; N.on = false; secs(); N.S.ponton.visible = false; N.derT = [N.ox, N.oz, N.q]; N.b.pos.set(N.ox, MER, N.oz); N.b.yaw = N.q * PI / 2; N.b.vel.set(0, 0, 0);
    // les avions et les canots restent à leur place sur le navire
    N.quais.forEach(function (v) { var l = { u: v.u, w: v.w }; v.abord = hyp(v.v.pos.x - v.v.spawn.x, v.v.pos.z - v.v.spawn.z) < 14 && g.player.vehicle !== v.v; var i = g.vehicles.list.indexOf(v.v); if (i >= 0) g.vehicles.list.splice(i, 1); void l; });
    O.son('horn', { pitch: .45, vol: .8 });
  };
  // la barre : [E] sur la passerelle
  N.prendre = function () {
    if (N.mer || g.player.vehicle) return; O.fondu(function () { N.lever(); N.b.camYaw = 0; N.b.aimPitch = -.16; g.vehicles.enter(N.b); });
  };
  var BARRE = [13.5, Y.I3, -11.5];
  function aLaBarre() { var m = N.monde(BARRE[0], BARRE[1], BARRE[2]), p = g.player; p.pos.set(m.x, m.y + .05, m.z); p.vel.set(0, 0, 0); p.yaw = N.yaw(); p.pitch = -.05; }
  N.aLaBarre = aLaBarre;
  N.va = function (u, y, w, yaw) { var m = N.monde(u, y, w), p = g.player; p.pos.set(m.x, m.y + .05, m.z); p.vel.set(0, 0, 0); if (yaw != null) p.yaw = N.yaw() + yaw; };

  // ================= les véhicules rangés sur le navire =================
  N.quais = [];
  N.ranger = function (v, u, y, w, yaw) { if (!v) return; var q = { v: v, u: u, y: y, w: w, yaw: yaw }; N.quais.push(q); };
  N.attache.push(function () {
    N.quais.forEach(function (q) {
      var v = q.v, m = N.monde(q.u, q.y, q.w), loin = N.S && !q.abord && q.vu && hyp(v.pos.x - v.spawn.x, v.pos.z - v.spawn.z) > 14; q.vu = 1; v.spawn.x = m.x; v.spawn.y = q.y; v.spawn.z = m.z; v.spawn.yaw = N.yaw() + q.yaw;
      if (g.vehicles.list.indexOf(v) < 0) g.vehicles.list.push(v); if (!loin && g.player.vehicle !== v) { v.reset(); if (v.vel) v.vel.set(0, 0, 0); v._snap = true; } q.abord = false;
    });
  });

  // ================= le navire comme véhicule =================
  function creerBateau() {
    var vide = new K.Group(), R = N.REG;
    var b = N.b = O.bateau({ kind: 'bat-goeland', nom: 'Le Goéland', modele: vide, x: N.ox, z: N.oz, yaw: N.q * PI / 2, vitesse: R.VITESSE, accel: 2.6, frein: 1.5, recul: 6, virage: .3, long: 180, large: 30, rayon: 15, enterR: .001, exitOff: 1, armure: .3, moteur: true, camLibre: true, cam: { d: 92, h: 24 }, siege: { hide: true }, boutons: ['Canons', null, null, 'Vue'], update: enMer, entre: function () { if (!N.mer) N.lever(); if (N.quand && N.quand.barre) N.quand.barre(); } });
    b.mcMoi = true; b.reset = function () { }; b.place = function () { };
    var x0 = b.update; b.update = function (dt, inp, cond) { if (!N.mer) return; x0.call(b, dt, inp, cond); };
    b.libre = function (x, z) {
      var c = cos(b.yaw), s = sin(b.yaw); if (hyp(x, z) > 800) return false;
      for (var w = -90; w <= 88; w += 13) for (var k = -1; k <= 1; k += 2) { var h = P.demi(w, 21) * k, px = x + c * h + s * w, pz = z - s * h + c * w; if (OC.type(px, pz) !== 1 || OC.fond(px, pz) > R.FOND || W.solid(px, MER - .5, pz) || W.solid(px, MER + 3, pz)) return false; }
      return true;
    };
    var cam0 = b.camera.bind(b); b.camera = function (cam, dt) {
      if (!N.vuePont) return cam0(cam, dt);
      var a = b.yaw + b.camYaw, p = borne(b.aimPitch, -.8, .5), m = N.monde(13.4, 40.75 + N.S.modele.position.y - MER, -12.9, TM); cam.position.set(m.x, m.y, m.z); cam.up.set(0, 1, 0); cam.fov += (74 - cam.fov) * min(1, dt * 6); cam.updateProjectionMatrix(); b.camDir.set(-sin(a) * cos(p), sin(p), -cos(a) * cos(p)); b.camPos.copy(cam.position); cam.lookAt(cam.position.clone().add(b.camDir)); b._camInit = false;
    };
    var VH = g.vehicles, ex0 = VH.exit.bind(VH);
    VH.exit = function (force) {
      if (g.player.vehicle !== b) return ex0(force);
      if (force) { ex0(true); var a = N.derT || maison(); caler(a); N.m.s.ancT = a; ancrer(); aLaBarre(); return; }
      if (N.quand && N.quand.retenir) { var r = N.quand.retenir(); if (r) { O.toast(r, '#ffd0a0', true); return; } }
      if (b.speed > 5) { O.toast('⚓ Trop vite pour jeter l\'ancre ! Ralentis d\'abord (S)', '#ffd0a0', true); return; }
      var p = N.peutAncrer(); if (!p) { O.toast('⚓ Impossible de jeter l\'ancre ici : va vers l\'eau profonde, loin des côtes', '#ffd0a0', true); O.son('wrong'); return; }
      O.fondu(function () { ex0(); N.jeter(p); aLaBarre(); g.player.updateCamera && (g.player.camDist = 0); O.toast('⚓ Le Goéland est à l\'ancre. Tout le navire se visite de nouveau !', '#9fe8ff'); });
    };
    // sauvé en pleine mer : le navire repart de là
    var rm = O.remonter; O.remonter = function () { var q = O.s.bord; if (q && q[0] === 'bat-goeland') { if (hyp(g.player.pos.x - q[1], g.player.pos.z - q[3]) > 60) { O.s.bord = null; return; } O.s.bord = null; if (g.player.vehicle) return; N.lever(); b.pos.set(q[1], MER, q[3]); b.yaw = q[4]; g.vehicles.enter(b); return; } return rm.call(O); };
  }
  // chaque image à la barre : canons, vue, mouvement de la coque, étrave
  function enMer(b, dt, inp, conduit) {
    var S = N.S, m = b.mem, t = O.t, v = b.speed, R = N.REG, C = R.CANON;
    m.cd = max(0, (m.cd || 0) - dt);
    if (conduit && inp.hit && (inp.hit('KeyV') || inp.hit('AltLeft'))) { N.vuePont = !N.vuePont; O.toast(N.vuePont ? '👁 Vue de la passerelle' : '👁 Vue de dehors', '#cfe8ff'); }
    var cd = b.camDir, ay = angle(Math.atan2(-cd.x, -cd.z) - b.yaw), el = borne(cd.y + .1, -.06, .5);
    S.tourelles.forEach(function (T) { var c = borne(ay, -2.35, 2.35); T.rotation.y += borne(angle(c - T.rotation.y), -dt * 1.5, dt * 1.5); var q = T.userData.tubes; q.rotation.x += (el - q.rotation.x) * min(1, dt * 4); q.position.z += (-2 - q.position.z) * min(1, dt * 3); });
    if (conduit && inp.mouse.left && O.I.mode === 'playing' && !N.film) {
      if (abs(ay) > 2.4) { if (O.I.time > (m.dit || 0)) { m.dit = O.I.time + 3; O.toast('🔫 Les canons sont à l\'avant : tourne le navire pour viser par là', '#ffd0a0'); } }
      else if (m.cd <= 0) {
        m.cd = C.cadence; m.k = ((m.k || 0) + 1) % 2; var T = S.tourelles[m.k], dx = 0, dz = 0, V = new K.V3(); 
        // on vise ce que la caméra regarde : le point de la mer (ou du ciel) sous le viseur
        var o = b.camPos, dist = cd.y < -.02 ? min(260, (o.y - MER) / -cd.y) : 260, bx = o.x + cd.x * dist, by = max(MER, o.y + cd.y * dist), bz = o.z + cd.z * dist; if (N.quand && N.quand.viser) { var c = N.quand.viser(bx, by, bz); if (c) { bx = c.x; by = c.y; bz = c.z; } }
        [-.95, .95].forEach(function (k, i) { g.later(i * .09, function () { if (!N.mer) return; V.set(k, 0, -7.4); T.userData.tubes.localToWorld(V); dx = bx - V.x; dz = bz - V.z; var d = hyp(dx, dz) || 1, tv = d / C.vitesse, G0 = 14, vy = (by - V.y) / tv + .5 * G0 * tv; O.tir({ x: V.x, y: V.y, z: V.z, dx: dx / d * C.vitesse, dy: vy, dz: dz / d * C.vitesse, vitesse: hyp(C.vitesse, vy), dmg: C.degats, zone: C.zone, gravite: G0, taille: .75, couleur: 0xffb24a, vie: tv + .4 }); T.userData.tubes.position.z = -1.1; g.effects.puff(V, { n: 6, color: 0xfff0c0, size: 1.6, grow: 5, life: .5, rise: .8, spread: 1, alpha: .85 }); g.effects.puff(V, { n: 4, color: 0x8a8f94, size: 2, grow: 5, life: 1.6, rise: 1.4, spread: 1.4, alpha: .5 }); g.later(tv, function () { gerbe(bx, bz, .8); }); }); });
        O.son('cannon', { pitch: .7 }); g.effects.addShake(.16); if (N.quand && N.quand.tir) N.quand.tir();
      }
    }
    // l'écume de l'étrave
    if (v > 3 && Math.random() < dt * 26) { var k = Math.random() < .5 ? -1 : 1, w = -80 + Math.random() * 14, q = N.monde(k * (P.demi(w, 22) + .6), MER + .3, w, TM); g.effects.puff(new K.V3(q.x, q.y, q.z), { n: 1, color: 0xffffff, size: 1 + v * .05, grow: 2.4, life: 1.1, rise: 1.4, spread: .7, alpha: .7 }); }
    if (v > 4 && t > (m.vag || 0)) { m.vag = t + 3.4; O.son('wave', { vol: .22, pitch: .6 }); }
  }
  function gerbe(x, z, e) { if (!g.effects.puff) return; for (var i = 0; i < 5; i++) g.effects.puff(new K.V3(x, MER + .3 + i * 1.3 * e, z), { n: 2, color: 0xf2fbff, size: 1.8 * e, grow: 2.6, life: 1.1 + i * .1, rise: 6 * e - i * .6, spread: .8, alpha: .8 }); O.son('wave', { vol: .4, pitch: 1.2 }); }
  N.gerbe = gerbe;
  N.dansCoque = function (x, z, marge) { var l = N.local(x, 0, z, TM); return l.w > -92 && l.w < 89 && abs(l.u) < P.demi(l.w, 24) + (marge || 0); };

  // ================= le chemin lumineux et les monstres : la carte des pas =================
  var DX = [[1, 0], [-1, 0], [0, 1], [0, -1]], champs = {}, FILE = new Int32Array(P.G.length);
  function plein(i) { return G[i] > 0 && G[i] < 100; }
  var LY = P.NU * P.NW;
  function debout(i) { return i >= LY && i < G.length - 2 * LY && !plein(i) && !plein(i + LY) && plein(i - LY); }
  N.debout = function (u, y, w) { return debout(P.idx(floor(u), floor(y), floor(w))); };
  // la distance à pied de chaque case jusqu'à (u, y, w)
  N.carte = function (u, y, w, lim, D) {
    D = D || new Int16Array(G.length); D.fill(-1); var i = P.idx(floor(u), floor(y + .3), floor(w)), a = 0, b = 0, k; if (i < 0) return D;
    for (k = 0; k < 4 && !debout(i); k++) i -= LY; if (i < 0 || !debout(i)) { var ok = false; i = P.idx(floor(u), floor(y + .3), floor(w)); for (var r = 1; r < 4 && !ok; r++) for (var du = -r; du <= r && !ok; du++) for (var dw = -r; dw <= r && !ok; dw++) { var j0 = P.idx(floor(u) + du, floor(y + .3), floor(w) + dw); if (j0 >= 0 && debout(j0)) { i = j0; ok = true; } } if (!ok) return D; }
    D[i] = 0; FILE[b++] = i;
    while (a < b) { i = FILE[a++]; var d = D[i] + 1; if (d > lim) break; var cu = i % P.NU, cw = floor(i / P.NU) % P.NW; for (k = 0; k < 4; k++) { var nu = cu + DX[k][0], nw = cw + DX[k][1]; if (nu < 0 || nu >= P.NU || nw < 0 || nw >= P.NW) continue; var j = i + DX[k][0] + DX[k][1] * P.NU; for (var e = -1; e <= 1; e++) { var n = j + e * LY; if (n < 0 || D[n] >= 0 || !debout(n)) continue; if (e > 0 && plein(i + 2 * LY)) continue; if (e < 0 && plein(n + 2 * LY)) continue; D[n] = d; FILE[b++] = n; } } }
    return D;
  };
  // la case suivante vers le but (ou null)
  N.pas = function (D, u, y, w, o) {
    var i = P.idx(floor(u), floor(y + .3), floor(w)), k, best = 1e9, m = null; if (i < 0) return null; for (k = 0; k < 3 && D[i] < 0; k++) i -= LY; if (i < 0 || D[i] < 0) return null; o = o || {}; o.d = D[i]; o.i = i;
    var cu = i % P.NU, cw = floor(i / P.NU) % P.NW; for (k = 0; k < 4; k++) { var nu = cu + DX[k][0], nw = cw + DX[k][1]; if (nu < 0 || nu >= P.NU || nw < 0 || nw >= P.NW) continue; for (var e = -1; e <= 1; e++) { var n = i + DX[k][0] + DX[k][1] * P.NU + e * LY; if (n >= 0 && D[n] >= 0 && D[n] < best && D[n] < D[i]) { best = D[n]; m = n; } } }
    if (m == null) { o.fin = true; m = i; } else o.fin = false; o.u = m % P.NU + P.U0 + .5; o.w = floor(m / P.NU) % P.NW + P.W0 + .5; o.y = floor(m / LY) + P.Y0; return o;
  };
  N.changer = function () { champs = {}; };
  // le but de la mission : [u, y, w] dans le navire, ou { x, z } dans le monde ; txt = ce qu'il faut faire
  N.but = null;
  function fil(dt) {
    var F = N.fil; if (!F) { F = N.fil = { g: new K.Group(), L: [], t: 0 }; var mt = new K.Basic({ color: 0xffd34d, transparent: true, opacity: .9, depthWrite: false }); for (var i = 0; i < 14; i++) { var c = new K.Group(); K.Ln(c, [[.42, .03, .13, -.13, 0, .05, 0xffd34d, 0, -.75, 0], [.42, .03, .13, .13, 0, .05, 0xffd34d, 0, .75, 0]], 0, 0, 0, mt); F.g.add(c); F.L.push(c); } O.racine.add(F.g); F.bal = K.beam(0xffd34d, 60, .6); O.racine.add(F.bal); F.bal2 = K.beam(0xffd34d, 3.4, .35); O.racine.add(F.bal2); }
    var b = N.but, l = N.dedans(), i2, vis = b && O.I.mode === 'playing' && !N.film && !N.mer; F.g.visible = false; F.bal.visible = false; F.bal2.visible = false; if (!vis) { return; }
    if (b.u != null) {
      var q = N.monde(b.u, b.y, b.w); F.bal2.visible = !!l; if (l) F.bal2.position.set(q.x, q.y, q.z);
      if (!l || l.y < 21) { if (!l) { var e = N.monde(-20, 22, 38); F.bal.visible = O.dist(e.x, e.z) > 14 && O.dist(e.x, e.z) < 900; F.bal.position.set(e.x, 22, e.z); return; } }
      var k = b.u + ',' + b.y + ',' + b.w; if (!champs[k]) { champs = {}; champs[k] = N.carte(b.u, b.y, b.w, 9999); }
      F.t -= dt; if (F.t <= 0) { F.t = .12; F.P = []; var o = {}, u = l.u, y = l.y, w = l.w; for (i2 = 0; i2 < 30; i2++) { var r = N.pas(champs[k], u, y, w, o); if (!r || r.fin) break; F.P.push([r.u, r.y, r.w]); u = r.u; y = r.y; w = r.w; } }
      F.g.visible = true; var ph = (O.t * 2.2) % 2; for (i2 = 0; i2 < 14; i2++) { var a = F.P && F.P[i2 * 2 + 1 + floor(ph)], n = F.P && F.P[i2 * 2 + 2 + floor(ph)] || null, c2 = F.L[i2]; c2.visible = !!a; if (!a) continue; var m = N.monde(a[0], a[1] + .12, a[2], TM); c2.position.set(m.x, m.y, m.z); if (n) c2.rotation.y = N.yaw() + Math.atan2(-(n[0] - a[0]), -(n[2] - a[2])); }
    }
  }

  // ================= les petits films : N.jouer([{ d: durée, f: function (k, cam) {}, txt: '' }], fin) =================
  var DOM = null;
  function dom() {
    if (DOM) return DOM; var st = document.createElement('style'); st.textContent = '.nv-b{position:fixed;left:0;right:0;height:0;background:#000;z-index:38;transition:height .5s;pointer-events:none}.nv-b.h{top:0}.nv-b.b{bottom:0}.nv-film .nv-b{height:12vh}#nv-txt{position:fixed;left:50%;bottom:calc(12vh + 14px);transform:translateX(-50%);z-index:39;max-width:min(760px,86vw);text-align:center;font:800 22px var(--text,system-ui);color:#fff;text-shadow:0 2px 6px #000,0 0 2px #000;pointer-events:none}#nv-pas{position:fixed;right:16px;bottom:calc(12vh + 12px);z-index:41;font:800 15px var(--text,system-ui);color:#fff;background:rgba(0,0,0,.55);border:2px solid rgba(255,255,255,.6);border-radius:12px;padding:8px 14px;cursor:pointer;display:none}.nv-film #nv-pas{display:block}.nv-film #hud,.nv-film .hud,.nv-film #oc-dialog,.nv-film #oc-info,.nv-film #nv-but,.nv-film #touch{visibility:hidden}#nv-but{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:6;background:rgba(8,24,44,.85);color:#fff;border:3px solid #ffd34d;border-radius:14px;padding:5px 14px;font:800 16px var(--text,system-ui);pointer-events:none;display:none;max-width:min(560px,60vw);text-align:center}#nv-but i{display:inline-block;font-style:normal;color:#ffd34d;margin-right:8px}#nv-but small{opacity:.85;margin-left:8px}.touch #nv-but{font-size:12.5px;padding:3px 10px;max-width:44vw}#nv-coque{position:fixed;left:50%;bottom:22px;transform:translateX(-50%);z-index:6;width:min(420px,50vw);display:none;font:800 14px var(--text,system-ui);color:#fff;text-align:center;text-shadow:0 1px 3px #000;pointer-events:none}#nv-coque div{height:14px;border:3px solid #dfeaf2;border-radius:9px;background:rgba(0,20,40,.6);overflow:hidden;margin-top:3px}#nv-coque b{display:block;height:100%;background:linear-gradient(#8ff0b0,#2fb86a)}#nv-vise{position:fixed;left:50%;top:50%;width:34px;height:34px;margin:-17px 0 0 -17px;border:2px solid rgba(255,255,255,.85);border-radius:50%;z-index:5;pointer-events:none;display:none;box-shadow:0 0 0 1px rgba(0,0,0,.4)}#nv-vise:after{content:"";position:absolute;left:13px;top:13px;width:4px;height:4px;border-radius:50%;background:#ffd34d}'; document.head.appendChild(st);
    var mk = function (id, cl) { var e = document.createElement('div'); if (id) e.id = id; if (cl) e.className = cl; document.body.appendChild(e); return e; };
    DOM = { h: mk('', 'nv-b h'), b: mk('', 'nv-b b'), txt: mk('nv-txt'), pas: mk('nv-pas'), but: mk('nv-but'), coque: mk('nv-coque'), vise: mk('nv-vise') }; DOM.pas.textContent = 'Passer ▶'; DOM.pas.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); if (N.film) N.film.saute = true; });
    DOM.coque.innerHTML = '<span></span><div><b></b></div>'; return DOM;
  }
  N.jouer = function (plans, fin) {
    if (N.film) finFilm(); var d = dom(); N.film = { P: plans, i: 0, t: 0, fin: fin, pos: g.player.pos.clone(), yaw: g.player.yaw, pitch: g.player.pitch, hp: g.player.hp, ne: 0 }; document.body.classList.add('nv-film'); d.txt.textContent = plans[0].txt || ''; O.finDire(); if (plans[0].debut) plans[0].debut();
  };
  function finFilm() { var F = N.film; if (!F) return; N.film = null; document.body.classList.remove('nv-film'); DOM.txt.textContent = ''; if (N.b) N.b._camInit = false; g.player.yaw = F.yaw; g.player.pitch = F.pitch; if (F.fin) try { F.fin(); } catch (e) { console.error('navire film', e); } g.applySky(1); }
  function tournerFilm(dt, cam) {
    var F = N.film, p = F.P[F.i]; F.t += dt; F.tot = (F.tot || 0) + dt; if (F.saute || (F.tot > .8 && g.input.hit && (g.input.hit('Space') || g.input.hit('KeyE') || g.input.hit('Enter')))) { while (F.i < F.P.length) { p = F.P[F.i]; if (p.debut && F.i > F.ne) p.debut(); if (p.apres) p.apres(); F.i++; F.ne = F.i; } finFilm(); return false; }
    var k = min(1, F.t / p.d); cam.up.set(0, 1, 0); if (abs(cam.fov - (p.fov || 58)) > .1) { cam.fov = p.fov || 58; cam.updateProjectionMatrix(); } p.f(k * k * (3 - 2 * k) * .6 + k * .4, cam, F.t); var sh = g.effects.shake; if (sh > 0) { cam.position.x += (Math.random() - .5) * sh * .5; cam.position.y += (Math.random() - .5) * sh * .5; }
    if (F.t >= p.d) { if (p.apres) p.apres(); F.i++; F.t = 0; if (F.i >= F.P.length) { finFilm(); return true; } p = F.P[F.i]; F.ne = F.i; DOM.txt.textContent = p.txt || ''; if (p.debut) p.debut(); }
    return true;
  }
  // une caméra qui va de A à B en regardant de C à D (en mètres du navire)
  N.vue = function (a, b, c, d) { var A = {}, C = {}; return function (k, cam) { N.monde(P.mel(a[0], b[0], k), P.mel(a[1], b[1], k), P.mel(a[2], b[2], k), A); d = d || c; N.monde(P.mel(c[0], d[0], k), P.mel(c[1], d[1], k), P.mel(c[2], d[2], k), C); cam.position.set(A.x, A.y, A.z); cam.lookAt(C.x, C.y, C.z); }; };
  N.dom = dom;
  function cameras() {
    var pl = g.player, u0 = pl.updateCamera.bind(pl); pl.updateCamera = function (cam, dt) { if (N.film && tournerFilm(dt, cam)) return; u0(cam, dt); };
    var c0 = N.b.camera; N.b.camera = function (cam, dt) { if (N.film && tournerFilm(dt, cam)) return; c0(cam, dt); };
    // pendant un film le joueur ne bouge pas et ne craint rien
    var st = g.step.bind(g); g.step = function (dt) { if (N.film) { var i = g.input, F = N.film, sp = i.hit && (i.hit('Space') || i.hit('KeyE') || i.hit('Enter')); if (sp && F.tot > .8) F.saute = true; i.keys && i.keys.clear(); i.pressed && i.pressed.clear(); i.mouse.left = false; i.mouse.dx = i.mouse.dy = 0; if (i.stick) i.stick.x = i.stick.y = 0; } st(dt); if (N.film) { var p = g.player; if (!p.vehicle) { p.pos.copy(N.film.pos); p.vel.set(0, 0, 0); } if (p.hp < N.film.hp) p.hp = N.film.hp; } };
    var r0 = g.render.bind(g); g.render = function (dt) { r0(dt); };
    var ob = g.scene.onBeforeRender; g.scene.onBeforeRender = function (r, s, cam) { if (ob) ob.apply(this, arguments); try { avantDessin(g.camera); } catch (e) { if (!N.err) { N.err = 1; console.error('navire dessin', e); } } };
  }

  // ================= ce que l'on dessine : seulement les ponts proches =================
  var LC = {};
  function avantDessin(cam) {
    var S = N.S; if (!S) return; var iles = O.I.world === 'iles', p = cam.position, l = N.local(p.x, p.y - (S.modele.position.y - MER), p.z, LC), loin = hyp(l.u, l.w); S.modele.visible = iles && loin < 520; if (!S.modele.visible) return;
    var u = l.u, y = l.y, w = l.w, coque = abs(u) < 17 && w > -92 && w < 88.5 && y > 12 && y < 30.6 && P.lire(floor(u), floor(y), floor(w)) !== 255, esc = w > -4 && w < 22, V = [0, 0, 0, 0];
    if (coque) { V[0] = y < 18.4 || (y < 23 && (esc || w < -42)); V[1] = y < 23.4 || esc ? (y > 17.6 || esc || w < -42) : 0; V[2] = y >= 22.6 || (y > 18.5 && esc); V[3] = y > 23 && w > -12 && w < 22 && u > 0; }
    else { V[2] = (u < -10 && u > -90 && y < 40 && w > 8 && w < 70) || (w < -34 && w > -75 && abs(u) < 20 && y < 34) || (y > 30 && abs(u) < 24 && w > -20 && w < 26); V[3] = hyp(u - 13, w - 2) < 90 && y > 26 || N.mer && loin < 160; }
    for (var d = 0; d < 4; d++) { var q = S.ponts[d]; if (V[d] && !q) { q = X.pont(S, d); } if (q) q.visible = !!V[d]; }
    S.dehors.visible = !(coque && y < 23.2 && !(w < -30));
    // la mer dans la cale
    var cale = coque && y < 23.9, e = OC.eauM || null; void e; if (O.eau) { if (cale && O.eau.visible) O.eau.visible = false; } S.masque.visible = !cale;
    N.cam = l; N.enCale = coque;
  }

  // ================= chaque image =================
  var COL = [1, 1, 1];
  N.init = function () {
    N.S = X.creer(O); if (!N.S) return false; O.racine.add(N.S.modele); sourd(); creerBateau(); cameras(); dom(); caler(N.m.s.ancT || maison());
    var B = OC.bateaux; if (B) { N.ranger(B.avion, -11, 31.05, -28, PI); N.ranger(B.jet, -2.5, 31.05, -33, PI); N.ranger(B.heli, 11.5, 31.05, 52, PI); N.ranger(B.pat2, -26.8, MER, 38, 0); N.ranger(B.canotPA, -20, MER, 25, PI / 2); if (B.amirale) N.fixe(B.amirale, 6.5, Y.PONT, 10.5, PI / 2); }
    ancrer(true);
    // qui se trouvait dans un mur (ancien porte-avions) est remis sur le ponton
    var p = g.player.pos; if (!g.player.vehicle && N.dedans() && (W.solid(p.x, p.y + .4, p.z) || W.solid(p.x, p.y + 1.4, p.z))) N.va(-20, 22, 38, -PI / 2);
    for (var i = 0; i < 4; i++) if (N.dedans()) X.pont(N.S, i);
    return true;
  };
  N.maj = function (dt) {
    var S = N.S; if (!S) return; N.t += dt; var t = O.t, m = S.modele, b = N.b;
    if (N.mer) {
      var v = min(1, b.speed / N.REG.VITESSE); m.position.set(b.pos.x, MER + sin(t * .5) * .22, b.pos.z); m.rotation.set(sin(t * .42) * .008 + v * .006, b.yaw, sin(t * .37) * .012 - b.yawRate * .16, 'YXZ');
      N.bord.forEach(poser); N.quais.forEach(function (q) { if (!q.abord) return; var o = q.v.model, k = N.monde(q.u, q.y, q.w, TM); o.position.set(k.x, k.y, k.z); o.rotation.set(0, N.yaw() + q.yaw, 0); o.visible = q.y > 25; });
      if (!g.player.vehicle && !O.enFondu) { ancrer(); }   // plus personne à la barre
    }
    S.radars.forEach(function (r) { r.rotation.y += dt * r.userData.v; });
    if (S.modele.visible && S.drapeau) { var a = S.drapeau.geometry.attributes.position; for (var i = 0; i < a.count; i++) { var x = a.getX(i) + 1.8; a.setZ(i, sin(x * 1.9 - t * 7) * .16 * x * .5); } a.needsUpdate = true; }
    // les lampes : panne, normal, alerte
    var c = N.courant === 0 ? [.27, .33, .52] : N.courant === 2 ? [.82 + sin(t * 5) * .22, .36, .33] : [1, 1, 1], k2 = min(1, dt * 3); for (i = 0; i < 3; i++) COL[i] += (c[i] - COL[i]) * k2; if (N.courant === 0 && sin(t * 23) > .985) X.lumiere(.6, .65, .75); else X.lumiere(COL[0], COL[1], COL[2]);
    fil(dt);
    var D = DOM, e = N.but, vu = e && e.txt && O.I.mode === 'playing' && (N.mer || !e.pres || N.dedans() || O.dist(N.ox, N.oz) < 260); D.but.style.display = vu ? 'block' : 'none';
    if (vu) { var p = g.player.pos, l = N.dedans(), dd = '', ic = '⚓'; if (e.u != null && l) { var dy = rond((e.y - l.y) / 5); ic = dy > 0 ? '⬆' : dy < 0 ? '⬇' : '➤'; dd = dy ? (abs(dy) + ' pont' + (abs(dy) > 1 ? 's' : '') + (dy > 0 ? ' plus haut' : ' plus bas')) : rond(hyp(e.u - l.u, e.w - l.w)) + ' m'; } else if (e.x != null) { var cm = g.camera, f = b.camDir, an = angle(Math.atan2(-(e.x - p.x), -(e.z - p.z)) - Math.atan2(-f.x, -f.z)); ic = abs(an) < .4 ? '⬆' : abs(an) > 2.6 ? '⬇' : an > 0 ? '⬅' : '➡'; dd = rond(hyp(e.x - p.x, e.z - p.z)) + ' m'; void cm; } var h = '<i>' + ic + '</i>' + (typeof e.txt === 'function' ? e.txt() : e.txt) + (dd ? '<small>' + dd + '</small>' : ''); if (h !== N.butH) { N.butH = h; D.but.innerHTML = h; } }
    D.vise.style.display = N.mer && g.player.vehicle === b && !N.film && O.I.mode === 'playing' ? 'block' : 'none';
    D.coque.style.display = N.coque && !N.film && O.I.mode === 'playing' ? 'block' : 'none'; if (N.coque) { var q2 = N.coque, r2 = max(0, q2.v / q2.max); D.coque.firstChild.textContent = q2.nom; D.coque.lastChild.firstChild.style.width = (r2 * 100).toFixed(0) + '%'; D.coque.lastChild.firstChild.style.background = r2 < .35 ? 'linear-gradient(#ffb08a,#e0442c)' : ''; }
  };
})();
