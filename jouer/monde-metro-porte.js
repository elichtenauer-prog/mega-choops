/* MEGA CHOOPS - Sur la carte du jeu : les bouches du métro (une par ville), trois plaques d'égout à Choops-sur-Mer et la dalle de la crypte, au cimetière.
   L'escalier est creusé quand on s'approche, sans rien écrire dans la partie : les blocs posés par le joueur ne sont jamais touchés. */
(function () {
  'use strict';
  var OC = window.MCOcean, M = window.MCMetro; if (!OC || !OC.module || !M || !window.MCMondes) return;
  var PI = Math.PI, hyp = Math.hypot, abs = Math.abs, bas = Math.floor, U = M.outils, L = [], LEGER = !!window.MCBasique;
  // repère d'une bouche : a = le long de l'escalier (on descend vers +a), b = en travers
  function pt(c, a, b) { return c.sens === 'z' ? [c.x + b, c.z + a] : [c.x + a, c.z + b]; }
  M.porteSortie = function (id) {
    if (id === 'crypte') return { x: 148.5, y: 23, z: 116.5, yaw: 0 }; var g = M.PAR[id], c = g && g.carte; if (!c) return null; var p = pt(c, -5, 0); return { x: p[0] + .5, y: (c.sol || 21) + 1, z: p[1] + .5, yaw: c.sens === 'z' ? 0 : PI / 2 };
  };
  OC.module({
    id: 'bouchesmetro', etat: function () { return { vu: 0 }; },
    init: function (O) {
      var K = O.K, self = this; this.L = M.GARES.filter(function (g) { return g.carte; }).map(function (g) { return { g: g, c: g.carte, m: null, t: 0 }; }); this.E = M.ECHELLES.map(function (e) { return { e: e, c: e.carte, m: null }; }); this.cr = null; this.K = K;
    },
    // le sol de la place (les blocs des villes lointaines n'existent que quand on en est proche)
    sol: function (O, c) { var m = 99; for (var i = -1; i < 2; i += 2) { var p = pt(c, -4, i * 2), y = O.W.topAt(p[0], p[1], 34, 12); if (y > 0) m = Math.min(m, y); } return m === 99 ? null : m; },
    creuse: function (O, q) {
      var c = q.c, W = O.W, v = O.v, A = [], a, b, y, s = q.y; function met(a, b, y, id) { var p = pt(c, a, b); if (W.edits.has(p[0] + ',' + y + ',' + p[1])) return; A.push([p[0], y, p[1], id]); }
      for (a = -3; a <= 4; a++) for (b = -2; b <= 2; b++) { var bord = abs(b) === 2 || a === 4, h = bord ? s : s - Math.min(4, Math.max(0, a + 3)); for (y = s - 5; y <= s; y++) met(a, b, y, y > h ? 0 : bord ? v.PANNEAU : v.CONCRETE); }
      O.blocs(A);
    },
    modele: function (O, q) {
      var K = O.K, g = new K.Group(), B = [], c = 0x1b2450, or = 0xd8b04a, tq = 0x18a8a0, i; // z négatif = vers le haut de l'escalier
      [-1, 1].forEach(function (k) { for (i = 0; i <= (LEGER ? 4 : 9); i++) B.push([.09, .9, .09, k * 2, .45, -2.8 + i * 7 / (LEGER ? 4 : 9), tq]); B.push([.16, .12, 7.4, k * 2, .95, .8, tq], [.12, .1, 7.4, k * 2, .14, .8, tq], [.26, .3, .26, k * 2, 1.05, -2.9, or]); if (!LEGER) for (i = 0; i < 4; i++) B.push([.06, .5, 1, k * 2, .52, -1.8 + i * 1.75, i % 2 ? q.g.c : or]);
        // les deux grands lampadaires, comme des tiges de fleurs
        B.push([.2, 3.2, .2, k * 2, 1.6, -3.1, tq], [.3, .3, .3, k * 2, .15, -3.1, c], [.16, .5, .16, k * 1.86, 3.3, -3.1, tq], [.5, .14, .14, k * 1.66, 3.55, -3.1, tq]); });
      B.push([4.1, .12, .16, 0, .95, 4.5, tq], [4.1, .1, .12, 0, .14, 4.5, tq], [3.3, .95, .16, 0, 3.15, -3.1, c], [3.5, .12, .22, 0, 3.66, -3.1, or], [3.5, .12, .22, 0, 2.64, -3.1, or]); for (i = -3; i <= 3; i++) if (!LEGER) B.push([.08, .9, .08, i * .55, .45, 4.5, tq]);
      U.Lp(K, g, B); var lu = new K.Basic({ color: 0xffb04a }); [-1, 1].forEach(function (k) { var s = new K.Mesh(new K.Sphere(.28, 12, 10), lu); s.scale.y = 1.25; s.position.set(k * 1.5, 3.95, -3.1); g.add(s); });
      var t = U.image(K, U.toile(512, 148, function (x) { x.fillStyle = '#1b2450'; x.fillRect(0, 0, 512, 148); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff6de'; U.ecrit(x, 'MÉTRO', 256, 56, 78, 480); x.fillStyle = '#ffd34d'; U.ecrit(x, U.tx(q.g.nom), 256, 118, 32, 480); })); [PI, 0].forEach(function (r) { var s = new K.Mesh(new K.Plan(3.2, .92), new K.Basic({ map: t })); s.position.set(0, 3.15, -3.1 + (r ? -.09 : .09)); s.rotation.y = r; g.add(s); });
      // tout en bas : la porte lumineuse du couloir
      var l = new K.Mesh(new K.Plan(2.7, 2.6), new K.Basic({ map: U.image(K, U.toile(128, 128, function (x) { x.fillStyle = '#fff6de'; x.fillRect(0, 0, 128, 128); for (var j = 0; j < 8; j++) for (var k = 0; k < 4; k++) { x.fillStyle = j % 2 ? '#f4ecd4' : '#ebe2c8'; x.fillRect(k * 32 + (j % 2) * 16 - 15, j * 16 + 1, 30, 14); } x.fillStyle = '#18a8a0'; x.fillRect(0, 100, 128, 12); x.fillStyle = '#1b2450'; x.textAlign = 'center'; x.font = '900 40px sans-serif'; x.fillText('⬇', 64, 66); })) })); l.position.set(0, -2.7, 3.46); l.rotation.y = PI; g.add(l);
      var p = [q.c.x + .5, q.c.z + .5]; g.position.set(p[0], q.y + 1, p[1]); g.rotation.y = q.c.sens === 'z' ? 0 : PI / 2; O.racine.add(g); return g;
    },
    update: function (dt, O) {
      if (O.tic % 6) { if (!this.pres) return; } var P = O.game.player, p = P.pos, self = this; this.pres = false;
      this.L.forEach(function (q) {
        var d = hyp(p.x - q.c.x, p.z - q.c.z); if (q.m) q.m.visible = d < 120; if (d > 100) return; if (q.y == null) { q.y = self.sol(O, q.c); if (q.y == null) return; q.c.sol = q.y; } if (!q.m) q.m = self.modele(O, q);
        if (O.tic % 30 === 0 && d < 90) { var s = pt(q.c, 2, 0); if (O.W.get(s[0], q.y - 1, s[1]) !== 0 && !O.W.edits.has(s[0] + ',' + (q.y - 1) + ',' + s[1])) self.creuse(O, q); }
        if (d > 7 || P.vehicle) return; self.pres = true; var l = q.c.sens === 'z' ? [p.z - q.c.z - .5, p.x - q.c.x - .5] : [p.x - q.c.x - .5, p.z - q.c.z - .5]; if (l[0] > .2 && abs(l[1]) < 2 && p.y < q.y - 1.2 && O.pressE('prendre le métro 🚇 « ' + q.g.nom + ' »')) self.entre(O, q.g.id);
      });
      // les plaques d'égout
      this.E.forEach(function (q) { var d = hyp(p.x - q.c.x - .5, p.z - q.c.z - .5); if (q.m) q.m.visible = d < 60; if (d > 60) return; if (!q.m) { var y = O.W.topAt(q.c.x, q.c.z, 34, 12); if (y < 0) return; var K = O.K, g = new K.Group(), c = new K.Mesh(new K.Cyl(.85, .85, .08, 20), new K.Lambert({ color: 0x4a5058 })); g.add(c); U.Lp(K, g, [[1.2, .05, .12, 0, .05, 0, 0x6a727c], [.12, .05, 1.2, 0, .05, 0, 0x6a727c], [.8, .05, .1, 0, .05, .35, 0x6a727c], [.8, .05, .1, 0, .05, -.35, 0x6a727c], [.22, .07, .22, 0, .06, 0, 0xffd34d]]); g.position.set(q.c.x + .5, y + 1.03, q.c.z + .5); O.racine.add(g); q.m = g; } if (d > 2.2 || P.vehicle || abs(p.y - q.m.position.y) > 2) return; self.pres = true; if (O.pressE('soulever la plaque et descendre aux égouts 🐀')) self.entre(O, q.e.id, { x: q.c.x + 2.5, y: q.m.position.y, z: q.c.z + .5 }); });
      // la dalle entrouverte du cimetière
      var d = hyp(p.x - 148.5, p.z - 119.5); if (this.cr) this.cr.visible = d < 90; if (d < 90) { if (!this.cr) { var K = O.K, g = new K.Group(); U.Lp(K, g, [[3, .5, 4, 0, .25, 0, 0x6a6678], [3.2, .16, 4.2, 0, .5, 0, 0x7e7a8e], [.24, 2.2, .5, -1.5, 1.2, 2, 0x6a6678], [.24, 2.2, .5, 1.5, 1.2, 2, 0x6a6678], [3.5, .4, .6, 0, 2.4, 2, 0x7e7a8e], [1, .5, .5, 0, 2.8, 2, 0x7e7a8e], [.5, .5, .1, 0, 2.5, 1.68, 0xe8dcc0], [.12, .12, .05, -.1, 2.52, 1.62, 0x1a1420], [.12, .12, .05, .1, 2.52, 1.62, 0x1a1420], [2.3, .2, 3, 1.1, .78, .2, 0x8a869a]]); var t = new K.Mesh(new K.Box(2.2, .02, 3), new K.Basic({ color: 0x8a4aff })); t.position.y = .6; g.add(t); g.position.set(148.5, 23, 119.5); O.racine.add(g); this.cr = g; } if (Math.random() < dt * 3) O.eclat(147.9, 24, 119.5, [0xb07aff], 1); if (d < 3.4 && !P.vehicle && abs(p.y - 23) < 3) { this.pres = true; if (O.pressE('descendre dans la crypte 👑')) this.entre(O, 'crypte'); } }
    },
    entre: function (O, id, r) { this.s.vu = 1; M.aller(id, r || M.porteSortie(id)); }
  });
})();
