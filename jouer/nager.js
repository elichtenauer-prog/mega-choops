/* MEGA CHOOPS - NAGER (31 décembre 2026) : dans l'eau profonde, le héros nage, il ne marche plus au fond.
   En surface il flotte tout seul, couché dans l'eau. Sous l'eau il avance où l'on regarde (ocean.js) sans tomber au fond.
   Peu profond (moins de PIED mètres) : on marche normalement. Maj (ou regarder vers le bas et avancer) pour plonger, Espace pour remonter.
   Marche dans tous les mondes qui ont de l'eau. game.nager = { nage, surface } est lu par heros-mouvements.js (la pose).
   Branché dans jouer/index.html par outils/brancher-corrections.py. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var REG = { PIED: 1.3, FLOTTE: 1.14, FORCE: 7 }, bas = Math.floor, min = Math.min, max = Math.max, N = { nage: false, surface: false, prof: 0, surf: 0 }, O, G, I, W, t = 0, bloque = 0;

  // hauteur de la surface au-dessus d'un point dans l'eau, ou null (plafond, ou fosse sans surface)
  function surface(p) {
    var y = bas(p.y + .5), n = 0; while (n < 16 && W.isWater(p.x, y + 1.02, p.z)) { y++; n++; }
    if (n >= 16 || W.solid(p.x, y + 1.5, p.z)) return null; return y + .86;
  }
  function fond(p) { var y = p.y + .3, n = 0; while (n < 4 && !W.solid(p.x, y - n, p.z)) n++; return n >= 4 ? -1e9 : bas(y - n) + 1; }

  function avant() {
    var pl = G.player, p = pl.pos, inp = G.input; N.eau = !pl.vehicle && W.isWater(p.x, p.y + .5, p.z);
    if (!N.eau) { N.nage = false; N.surface = false; return; }
    var s = N.surf = surface(p), f = fond(p); N.prof = s == null ? 99 : s - f; N.nage = N.prof > REG.PIED; N.bas = f;
    N.plonge = inp.down('ShiftLeft') || inp.down('ShiftRight') || inp.down('KeyC');
  }
  function apres(dt, x0, z0) {
    var pl = G.player, p = pl.pos, inp = G.input; if (!N.nage || pl.vehicle || I.mode !== 'playing') { bloque = 0; return; }
    var st = inp.stick, av = st && (st.x || st.y) ? -st.y : (inp.down('KeyW') ? 1 : 0) - (inp.down('KeyS') ? 1 : 0), bouge = av || inp.down('KeyA') || inp.down('KeyD') || st && st.x;
    var but = N.surf == null ? null : N.surf - REG.FLOTTE + (I.world === 'iles' && OC.vague && Math.abs(N.surf - OC.MER) < .1 ? OC.vague(p.x, p.z) : 0), pique = N.plonge || av > .2 && pl.pitch < -.55, k = min(1, dt * REG.FORCE); N.surface = but != null && p.y > but - .45;
    t += dt;
    if (but != null && !pique && p.y > but - 1.1 && pl.vel.y < 4) {          // en surface : on flotte, avec un petit balancement
      var v = max(-2.2, min(2.6, (but + Math.sin(t * 1.9) * .05 - p.y) * 4)); pl.vel.y = v + .15;
      // le bord est là : on se hisse dessus sans devoir sauter
      var d = Math.hypot(p.x - x0, p.z - z0); bloque = bouge && d < dt * .8 ? bloque + dt : 0;
      if (bloque > .22) { bloque = 0; pl.vel.y = 6.4; }
    } else if (N.surface && pique && !N.plonge) pl.vel.y += (-3.2 - pl.vel.y) * k;       // regarder vers le bas en avançant : on plonge
    else if (!pique) {
      bloque = 0; if (!inp.down('Space') && pl.vel.y < 0) { if (Math.abs(av) < .2 || pl.pitch > -.12) pl.vel.y += (0 - pl.vel.y) * k; }   // sous l'eau, on reste où l'on est
      if (p.y < N.bas + .55) pl.vel.y = max(pl.vel.y, 1.3);                              // jamais les pieds au fond
    }
  }
  var M = OC.module({
    id: 'nager', etat: function () { return {}; },
    init: function (o) {
      O = o; G = o.game; I = o.I; W = o.W; G.nager = N; var pl = G.player, u = pl.update;
      pl.update = function (dt, i) { avant(); var x = pl.pos.x, z = pl.pos.z; u.call(pl, dt, i); N.x = x; N.z = z; if (I.world !== 'iles') apres(dt, x, z); };
    },
    update: function (dt) { if (I.world === 'iles') apres(dt, N.x, N.z); }                // après la nage d'ocean.js
  });
  void M;
})();
