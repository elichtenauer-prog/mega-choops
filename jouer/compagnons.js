/* MEGA CHOOPS - COMPAGNONS (31 décembre 2026) : Biscuit, Pikou, le perroquet et Pastel sont un peu plus petits et ne passent plus devant la vue.
   Seul le dessin change : juste avant chaque image on écarte sur le côté celui qui se trouve entre la caméra et le héros (ou au milieu de l'écran
   en vue à la première personne), et on l'efface s'il touche presque la caméra. Après l'image, tout est remis : ni leurs chemins ni la partie ne changent.
   Branché dans jouer/index.html par outils/brancher-corrections.py. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var REG = { TAILLE: .78, BORD: .95, PENTE: .3, PENTE_1: .95, TROP_PRES: 1.7 }, L = [], C, F, R, V, der = 0;
  function liste(g) {
    var a = [], p = g.creatures && g.creatures.pet, q = g.part2 && g.part2.monsters && g.part2.monsters.pet, r = g.places && g.places.parrot, k = g.amis && g.amis.pikou;
    if (p && p.model) a.push([p.model, .35]); if (k && k.isObject3D) a.push([k, .4]); if (r && r.m) a.push([r.m, .15]); if (q && q.model) a.push([q.model, .3]); return a;
  }
  function avant(g) {
    var cam = g.camera, pl = g.player, prem = pl.view === 'first' && !pl.vehicle, t = performance.now(), dt = Math.min(.1, (t - der) / 1000), k = 1 - Math.exp(-dt * 9), joue = OC.j && OC.j.I.mode === 'playing' && !(window.MCCine && window.MCCine.pose), i; der = t;
    cam.updateMatrixWorld(); C.setFromMatrixPosition(cam.matrixWorld); F.set(0, 0, -1).transformDirection(cam.matrixWorld); R.set(1, 0, 0).transformDirection(cam.matrixWorld);
    var hero = pl.pos, zone = prem ? 3.2 : Math.min(9, Math.hypot(hero.x - C.x, hero.y + 1.2 - C.y, hero.z - C.z)) + .8;
    L = liste(g); for (i = 0; i < L.length; i++) {
      var m = L[i][0], u = m.userData, e = u.mcEcart || (u.mcEcart = { x: 0, k: 1 }); L[i][2] = m.position.x; L[i][3] = m.position.z; L[i][4] = m.scale.x; L[i][5] = m.scale.y; L[i][6] = m.scale.z;
      var but = 0, vis = 1; V.copy(m.position); V.y += L[i][1] * REG.TAILLE; V.sub(C); var pr = V.dot(F), l = V.dot(R), h = V.y - F.y * pr;
      if (joue && pr > -1 && pr < zone && Math.abs(h) < 2.2) {
        var s = Math.abs(l + e.x) > .15 ? Math.sign(l + e.x) : Math.sign(l) || 1, r = REG.BORD + (prem ? REG.PENTE_1 : REG.PENTE) * Math.max(0, pr); if (l * s < r) but = s * r - l;
        if (V.length() < REG.TROP_PRES || pr < 1.3 && pr > -.4) vis = 0;
      }
      e.x += (but - e.x) * k; e.k += (vis - e.k) * Math.min(1, k * 1.6); if (dt >= .1) { e.x = but; e.k = vis; }
      m.position.x += R.x * e.x; m.position.z += R.z * e.x; m.scale.multiplyScalar(Math.max(.001, REG.TAILLE * e.k));
    }
  }
  function apres() { for (var i = 0; i < L.length; i++) { var q = L[i], m = q[0]; m.position.x = q[2]; m.position.z = q[3]; m.scale.set(q[4], q[5], q[6]); } L = []; }
  OC.module({
    id: 'compagnons', init: function (O) {
      var g = O.game, K = O.K, r = g.render; C = new K.V3(); F = new K.V3(); R = new K.V3(); V = new K.V3();
      g.render = function () { try { avant(g); } catch (e) { if (!g._cmpErr) { g._cmpErr = 1; console.error('compagnons', e); } } try { return r.apply(g, arguments); } finally { apres(); } };
    }
  });
})();
