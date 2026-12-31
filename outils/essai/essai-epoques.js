/* Raccourcis d'essai des époques. NE JAMAIS METTRE EN LIGNE. À charger après epoque-voiture.js. */
(function () {
  var N = { chevaliers: '🏰 Chevaliers', romains: '🏛️ Romains', dinos: '🦖 Dinosaures' };
  function b(t, f) { var e = document.createElement('button'); e.textContent = t; e.style.cssText = 'display:block;width:100%;margin:3px 0;padding:7px 9px;border:0;border-radius:8px;background:#2b2b55;color:#fff;font:600 13px system-ui;text-align:left;cursor:pointer'; e.addEventListener('click', function (v) { v.stopPropagation(); f(); e.blur(); }); return e; }
  function debut(Q) { var L = []; Q.S.forEach(function (e, k) { if (!e.i) L.push(k); }); return L; }
  function va(d) { var id = MCMondes.actuel(), Q = MCEpoques.mondes[id]; if (!Q || !Q.O) return; MCEpoques.arreterCine(); if (window.MCCine) MCCine.arreter(true); var L = debut(Q), k = Q.s.k, i = 0; while (i + 1 < L.length && L[i + 1] <= k) i++; i = Math.max(0, Math.min(L.length - 1, i + d)); if (window.__game.player.vehicle) window.__game.vehicles.exit(true); Q.aller(L[i]); }
  function pose() {
    var z = document.createElement('div'), c = document.createElement('div'); z.style.cssText = 'position:fixed;left:14px;bottom:70px;z-index:9999;width:190px'; c.style.display = 'none';
    Object.keys(N).forEach(function (id) { c.appendChild(b(N[id], function () { c.style.display = 'none'; MCMondes.aller(id); })); });
    c.appendChild(b('🚗 Atelier du temps', function () { c.style.display = 'none'; var f = function () { var P = window.__game.player; P.pos.set(-340, 24, -430); }; if (MCMondes.actuel()) { MCMondes.retour(); setTimeout(f, 1500); } else f(); }));
    c.appendChild(b('⏭️ Mission suivante', function () { va(1); })); c.appendChild(b('⏮️ Mission précédente', function () { va(-1); }));
    z.appendChild(c); z.appendChild(b('🧪 Époques', function () { c.style.display = c.style.display === 'none' ? 'block' : 'none'; })); document.body.appendChild(z);
  }
  if (document.body) pose(); else addEventListener('DOMContentLoaded', pose);
})();
