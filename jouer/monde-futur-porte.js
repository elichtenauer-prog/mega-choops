/* MEGA CHOOPS - Sur la carte du jeu : la porte vers Néo-Choops, à Choops-sur-Mer. Elle s'ouvre quand le Grand Cœur est réparé. */
(function () {
  'use strict';
  var OC = window.MCOcean, F = window.MCFut; if (!OC || !OC.module || !F || !window.MCMondes) return;
  var X = -298.5, Y = 22, Z = -288.5, sin = Math.sin, PI = Math.PI, hyp = Math.hypot;
  // les 27 missions du début terminées suffisent aussi : un héros qui a tout fini n'attend pas devant une porte fermée
  function fini() { var G = OC.j && OC.j.game, m = G && G.missions; return !!(m && m.list && m.list.length && m.i >= m.list.length - 1); }   // la derniere ligne de la liste est le jeu libre
  function ouvert() { if (F.porteForcee) return true; if (fini()) return true; var h = OC.modules.filter(function (m) { return m.id === 'histoire'; })[0], f = window.MCMondes.lire('futur', 'missions'); return !!(h && h.s && h.s.finale) || !!(f && (f.m > 0 || f.e0)); }
  F.porteOuverte = ouvert; F.PORTE = [X, Y, Z];
  OC.module({
    id: 'portefutur', etat: function () { return { vu: 0 }; },
    init: function (O) {
      var K = O.K, g = this.g = new K.Group(), self = this; K.Ln(g, [[5, .3, 2.6, 0, .15, 0, 0x3a4660], [.5, 5, .6, -2.3, 2.6, 0, 0xe8eef4], [.5, 5, .6, 2.3, 2.6, 0, 0xe8eef4], [5.1, .5, .6, 0, 5.2, 0, 0xe8eef4], [.14, 4.6, .7, -2, 2.6, 0, 0x6ff0ff], [.14, 4.6, .7, 2, 2.6, 0, 0xff6ac0]]);
      this.v = new K.Mesh(new K.Plan(3.8, 4.6), new K.Basic({ color: 0x6ff0ff, transparent: true, opacity: .5, side: 2, depthWrite: false })); this.v.position.y = 2.6; g.add(this.v); g.position.set(X, Y, Z); O.racine.add(g);
      this.bip = O.pnj({ id: 'bipcarte', nom: 'Bip', ico: '🤖', col: '#c05a10', pitch: 1.9, modele: F.bip(K, true), x: X + 3.6, y: Y, z: Z + 1.4, yaw: PI, marque: function () { return ouvert() && !self.s.vu ? '!' : null; }, parler: function (n) { var o = ouvert(), L = o ? [(OC.modules.some(function (m) { return m.id === 'histoire' && m.s && m.s.finale; }) ? 'Bzzt ! Le Grand Cœur bat à nouveau, et ma porte s\'est rallumée !' : 'Bzzt ! Toutes tes missions sont finies, héros, et ma porte s\'est rallumée !'), 'Elle mène en 2226. Je suis tombé en panne en la traversant. Va me réparer là-bas !'] : ['Bzzt... batterie... faible...', 'Ma porte... a besoin... du Grand Cœur réparé. Va voir Papi Quartz... ou finis tes missions... bzzt.']; self.i = ((self.i == null ? -1 : self.i) + 1) % L.length; if (o) self.s.vu = 1; n.dire(L[self.i]); } });
    },
    update: function (dt, O) {
      var p = O.game.player.pos, d = hyp(p.x - X, p.z - Z); this.g.visible = d < 160; if (d > 160) return; var o = ouvert(), t = O.t; this.v.visible = o || t % 5 < .12; this.v.material.opacity = o ? .45 + .15 * sin(t * 3) : .2; if (o && Math.random() < dt * 6) O.eclat(X + (Math.random() - .5) * 3.4, Y + 1 + Math.random() * 3.4, Z, [0x6ff0ff, 0xff6ac0], 1);
      if (o && d < 2.6 && Math.abs(p.y - Y) < 3 && !O.game.player.vehicle && O.pressE('partir en 2226 ✨')) window.MCMondes.aller('futur', { retour: { x: X, y: Y, z: Z + 5, yaw: PI } });
    }
  });
})();
