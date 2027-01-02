/* MEGA CHOOPS - graphismes « Blocs basiques » (2 janvier 2027), pour les ordinateurs d'environ 2012 à 2018.
   Troisième choix à côté de « Blocs HD » et « classiques » : image dessinée directement à l'écran (ni ombres, ni halo, ni reflets, ni lampes), décor proche,
   personnages en blocs simples, eau simple. Mêmes règles, mêmes missions, même sauvegarde.
   Chargé AVANT tous les autres fichiers : il pose window.MCBasique, que les autres lisent. Une seule clé : « mc-hd » (1 = HD, 0 = classiques, 2 = basiques).
   Changer de ou vers « basiques » recharge la page (la partie est enregistrée avant). Adresse : ?hd=2. Branché par outils/brancher-basique.py. */
(function () {
  'use strict';
  var CLE = 'mc-hd', NOMS = { 1: '🎨 Graphismes : Blocs HD', 0: '🎨 Graphismes : classiques', 2: '🎨 Graphismes : Blocs basiques' }, m = /[?&]hd=([012])/.exec(location.search), v = m && m[1];
  function lire() { try { return localStorage.getItem(CLE); } catch (e) { return null; } }
  if (v == null) v = lire();
  var B = window.MCGraphismes = { mode: v === '2' ? 2 : v === '0' ? 0 : 1, nom: function (n) { return NOMS[n]; } };
  if (B.mode === 2) window.MCBasique = B;

  function choisir(n) {
    var g = window.__game, avant = B.mode; if (n === avant) return;
    try { localStorage.setItem(CLE, String(n)); } catch (e) { return; }
    if (n !== 2 && avant !== 2 && g && g.hd) { B.mode = n; g.hd.activer(n === 1); return; }
    try { if (g && g.saver && document.getElementById('menu').classList.contains('hidden')) g.saver.save(); } catch (e) { console.error('basique : enregistrer', e); }
    var u = location.href.replace(/([?&])hd=[012]&?/, '$1').replace(/[?&]$/, ''); if (u !== location.href) location.replace(u); else location.reload();
  }
  B.choisir = choisir;

  /* ---------- une fois le jeu prêt ---------- */
  B.jeu = function (g, K) {
    // le bouton de Pause fait le tour des trois choix, et le menu le propose aussi
    function bouton(ou, avant) { if (!ou) return; var b = document.createElement('button'); b.className = 'btn alt mc-graph'; b.textContent = NOMS[B.mode]; b.addEventListener('click', function (e) { e.stopPropagation(); b.textContent = '🎨 Un instant...'; var n = B.mode === 1 ? 0 : B.mode === 0 ? 2 : 1; setTimeout(function () { choisir(n); maj(); }, 30); }); ou.insertBefore(b, avant || null); }
    function maj() { Array.prototype.forEach.call(document.querySelectorAll('.mc-graph'), function (b) { b.textContent = NOMS[B.mode]; }); }
    bouton(document.querySelector('#pause .card'));
    var mc = document.querySelector('#menu .card'); if (mc && !document.documentElement.classList.contains('touch')) bouton(mc, Array.prototype.filter.call(mc.children, function (e) { return e.tagName !== 'BUTTON' && e.querySelector('kbd'); })[0]);   // un vieil ordinateur doit pouvoir choisir avant de jouer
    conseil(g, K);
    if (B.mode !== 2) return;
    var S = g.scene, R = g.renderer, c = R.domElement;
    // le Royaume Grisaille sans ses couleurs : fait par la page, pas par la carte graphique du jeu
    var gris = g.part2 && g.part2.setGrey; if (gris) g.part2.setGrey = function (oui) { c.style.filter = oui ? 'grayscale(.88)' : ''; return gris.apply(this, arguments); };
    // sans lampes, la nuit reste lisible
    var ciel0 = g.applySky; g.applySky = function () { var r = ciel0.apply(this, arguments); var h = lumiere(S); if (h) { h.intensity = Math.max(h.intensity * (1.45 + (g.night || 0) * .9), 1.5); } return r; };
  };
  var hemi = null; function lumiere(S) { if (!hemi) hemi = S.children.filter(function (o) { return o.isHemisphereLight; })[0]; return hemi; }

  /* ---------- l'ordinateur rame même au plus léger : proposer les blocs basiques ---------- */
  function conseil(g, K) {
    if (B.mode === 2) return; var vu = false; B.proposer = function (pourquoi) {
      if (vu || B.mode === 2) return; try { if (sessionStorage.getItem('mc-conseil')) return; sessionStorage.setItem('mc-conseil', '1'); } catch (e) {} vu = true;
      var d = document.createElement('div'); d.id = 'mc-conseil'; d.innerHTML = '<b>🐢 ' + (pourquoi || 'Ton appareil a du mal à suivre') + '</b><span>Avec les Blocs basiques, l\'image est plus simple et le jeu bien plus rapide. Ta partie est gardée.</span><div><button data-o>Passer en Blocs basiques</button><button data-n>Non merci</button></div><i>Avec la souris libre (Échap). Ce choix reste dans Pause.</i>';
      var s = document.createElement('style'); s.textContent = '#mc-conseil{position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:70;max-width:420px;background:#1b1438f2;border:3px solid #ffd34d;border-radius:16px;color:#fff;font:600 15px var(--text,system-ui);padding:12px 16px;text-align:center}#mc-conseil b{display:block;color:#ffd34d;font-size:18px}#mc-conseil span{display:block;margin:4px 0 8px}#mc-conseil i{display:block;font-style:normal;font-size:12px;opacity:.75;margin-top:6px}#mc-conseil button{margin:0 4px;padding:8px 12px;border:0;border-radius:10px;font:800 14px var(--text,system-ui);background:#ffd34d;color:#2a2238;cursor:pointer}#mc-conseil [data-n]{background:#4a4170;color:#fff}'; document.head.appendChild(s);
      document.body.appendChild(d); d.querySelector('[data-o]').addEventListener('click', function (e) { e.stopPropagation(); choisir(2); }); d.querySelector('[data-n]').addEventListener('click', function (e) { e.stopPropagation(); d.remove(); }); setTimeout(function () { d.remove(); }, 25000);
    };
  }
})();
