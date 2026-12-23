/* MEGA CHOOPS - confort de jeu : touches du bon clavier, repère de mission, écrans lisibles.
   Branché par outils/brancher-fluide.py (window.MCTouches et window.MCConfort sont appelés par le jeu).
   Ne touche pas à la sauvegarde. Deux clés à lui : « mc-clavier » et « mc-souris ». */
(function () {
  'use strict';
  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function ecrire(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  /* ==================== TOUCHES ====================
     Le jeu lit la place des touches : bouger marche sur tous les claviers. Mais les textes disaient toujours
     « Z Q S D ». Sur un clavier suisse, allemand ou anglais, ces touches s'appellent W A S D,
     et un enfant qui appuyait sur Z ne bougeait pas. */
  var enregistre = lire('mc-clavier');
  var wasd = enregistre ? enregistre === 'wasd' : !/^fr(-(FR|BE))?$/i.test(navigator.language || 'fr');
  var DANS = { Z: 'W', Q: 'A' }, RETOUR = { W: 'Z', A: 'Q' };

  function corrigerPage() {
    var t = wasd ? DANS : RETOUR;
    document.querySelectorAll('kbd').forEach(function (k) { if (t[k.textContent]) k.textContent = t[k.textContent]; });
  }
  function clavier(w) {
    if (enregistre && w === wasd) return;
    wasd = w; enregistre = w ? 'wasd' : 'zqsd'; ecrire('mc-clavier', enregistre);
    corrigerPage();
  }
  // appelé par le jeu pour chaque texte affiché sur ordinateur
  window.MCTouches = function (a) {
    if (!wasd) return a;
    return a.replace(/\[Z\]/g, '[W]').replace(/\[Q\]/g, '[A]')
      .replace(/<kbd>Z<\/kbd>/g, '<kbd>W</kbd>').replace(/<kbd>Q<\/kbd>/g, '<kbd>A</kbd>')
      .replace(/Z\/Q\/S\/D/g, 'W/A/S/D').replace(/Z Q S D/g, 'W A S D').replace(/\bQ( ?\/ ?)D\b/g, 'A$1D')
      .replace(/\bZ(?= avancer| monter| \/ ↑| pour| = )/g, 'W');
  };
  if (!document.documentElement.classList.contains('touch')) {
    try {
      navigator.keyboard.getLayoutMap().then(function (m) {
        var w = m.get('KeyW'); if (w) clavier(w !== 'z');
      }).catch(function () {});
    } catch (e) {}
    // Safari et Firefox ne disent pas quel clavier est branché : on l'apprend à la première touche
    addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var k = (e.key || '').toLowerCase();
      if (e.code === 'KeyW' && (k === 'w' || k === 'z')) clavier(k === 'w');
      else if (e.code === 'KeyA' && (k === 'a' || k === 'q')) clavier(k === 'a');
    }, true);
    document.addEventListener('DOMContentLoaded', corrigerPage);
  }

  var CSS =
    'html,body{overscroll-behavior:none}' +
    // pendant une pause, le jeu ne passe plus à travers les textes
    '#hud,#tc{transition:opacity .12s}html.mc-ecran #hud,html.mc-ecran #tc{opacity:0}' +
    // les grands titres étaient coupés en haut (accents)
    '.card.wide>.title{padding-top:20px;margin-bottom:14px!important}' +
    // une annonce à la fois au milieu de l'écran
    '#hud:has(.popup:not(.hidden)) .banner{visibility:hidden}' +
    // flèche du repère quand l'objectif est hors de l'écran
    '.marker.cote:before{position:absolute;top:-5px;font:400 34px/1 "Lilita One",sans-serif;color:var(--mc);text-shadow:0 0 4px #000,0 2px 0 #000;animation:mc-cote .5s infinite alternate}' +
    '.marker.gauche:before{content:"\\25C0";right:calc(50% + 24px)}.marker.droite:before{content:"\\25B6";left:calc(50% + 24px)}' +
    '@keyframes mc-cote{to{transform:scale(1.25)}}' +
    '#mc-souris{margin:12px auto 0;max-width:420px;font-size:18px;font-weight:800}#mc-souris input{width:100%;height:30px;accent-color:#ffc93a}#mc-souris b{color:var(--gold)}' +
    '#help .controls+.controls{margin-top:10px}' +
    // petits téléphones : les 4 héros sur une ligne, boussole à côté des boutons
    'html.touch .char-list{grid-template-columns:repeat(4,1fr)}' +
    '@media(max-width:740px){html.touch #hud .compass{zoom:.4;top:calc((var(--st) + 6px)/.4);left:calc(50% + 105px)}}' +
    '@media(max-width:740px){html.touch #chars .title{font-size:38px!important;margin:0 0 6px!important}html.touch .profile-row{flex-wrap:nowrap;gap:10px;font-size:14px}html.touch .pf-name input{width:120px}}' +
    '@media(max-width:740px),(max-height:360px){html.touch #chars .char-card small{display:none}html.touch .char-card img{max-height:38vh}}' +
    // un écran plus haut que la fenêtre commence par son titre, et le bouton du bas reste visible
    '.screen{align-items:safe center}' +
    // petite fenêtre d'ordinateur : les panneaux ne se chevauchent plus
    '@media(max-width:1180px){html:not(.touch) #hud .mission,html:not(.touch) #hud .compass,html:not(.touch) #hud .topleft{zoom:.75}html:not(.touch) #hud .build small{display:none}}' +
    '@media(max-width:1250px){html:not(.touch) #mc-crea{bottom:172px;right:18px}html:not(.touch) #hud .brain,html:not(.touch) #hud .kills{right:18px}html:not(.touch) #hud .kills{bottom:228px}html:not(.touch) #hud .brain{bottom:270px}}' +
    '@media(max-height:740px){html:not(.touch) .card.wide>.title{font-size:42px!important;padding-top:14px;margin-bottom:8px!important}html:not(.touch) .char-card img{max-height:34vh}html:not(.touch) .char-list{margin:10px 0}}' +
    '@media(max-height:740px){html:not(.touch) .ars-list{max-height:calc(92vh - 250px)}}';

  window.MCConfort = function (g, K) {
    var I = K.I, racine = document.documentElement, tactile = racine.classList.contains('touch');
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

    /* ---------- écrans ouverts ---------- */
    var ecrans = ['pause', 'help', 'medals', 'arsenal', 'victory'].map(function (i) { return document.getElementById(i); });
    function voir() { racine.classList.toggle('mc-ecran', ecrans.some(function (e) { return e && !e.classList.contains('hidden'); })); }
    var oeil = new MutationObserver(voir);
    ecrans.forEach(function (e) { if (e) oeil.observe(e, { attributes: true, attributeFilter: ['class'] }); });

    // appel, message, changement d'onglet : le jeu se met en pause au lieu de reprendre en plein combat
    document.addEventListener('visibilitychange', function () { if (document.hidden && I.mode === 'playing') g.pause(); });

    /* ---------- repère de mission ---------- */
    var hud0 = g.hud.update;
    g.hud.update = function (dt) {
      g.camera.updateMatrixWorld();   // sinon les repères ont une image de retard sur le décor
      hud0.call(g.hud, dt);
      var m = g.hud.marker, c = g.missions.targetPos;
      if (!c || m.classList.contains('hidden')) return;
      var p = g.hud.project(c), W = innerWidth, H = innerHeight, bord = 50;
      var hors = p.behind || p.x < bord || p.x > W - bord;
      m.classList.toggle('cote', hors);
      if (!hors) {
        m.classList.remove('gauche', 'droite');
        // jamais sur les compteurs en bas à droite
        if (!tactile && p.x > W - 380 && p.y > H - 250) m.style.transform = 'translate(' + p.x + 'px, ' + (H - 250) + 'px)';
        return;
      }
      // de quel côté tourner : on compare la direction de la caméra et celle de l'objectif
      var e = g.camera.matrixWorld.elements, q = g.camera.position;
      var droite = (c.x - q.x) * e[0] + (c.z - q.z) * e[2] > 0;
      m.classList.toggle('droite', droite); m.classList.toggle('gauche', !droite);
      m.style.transform = 'translate(' + (droite ? W - 74 : 74) + 'px, ' + Math.round(H * (tactile ? 0.42 : 0.45)) + 'px)';
    };

    /* ---------- nouvelle partie : on regarde déjà vers le premier objectif ---------- */
    var debut0 = g.start;
    g.start = function (reprise) {
      debut0.apply(g, arguments);
      if (reprise) return;
      try {
        var m = g.missions.current(), c = m.target && m.target(), p = g.player.pos;
        if (c && I.world === 'iles') { g.player.yaw = Math.atan2(p.x - c.x, p.z - c.z); g.player.lastYaw = g.player.yaw; }
      } catch (e) {}
    };

    /* ---------- pause et aide ---------- */
    var carte = document.querySelector('#pause .card');
    if (carte) {
      var b = document.createElement('button');
      b.className = 'btn alt'; b.textContent = '❓ Aide et touches';
      b.addEventListener('click', function () { g.screens.pause.classList.add('hidden'); g.toggleHelp(true); });
      var apres = carte.querySelector('[data-mute]');
      carte.insertBefore(b, apres ? apres.nextSibling : null);
      if (!tactile) {
        var base = K.reglages.sensitivity, v = Math.min(2.5, Math.max(0.4, +lire('mc-souris') || 1)), z = document.createElement('div');
        z.id = 'mc-souris';
        z.innerHTML = '<label>🖱️ Vitesse de la souris <b></b><input type="range" min="0.4" max="2.5" step="0.1"></label>';
        var r = z.querySelector('input'), t = z.querySelector('b');
        var poser = function () { K.reglages.sensitivity = base * v; t.textContent = '×' + v.toFixed(1); };
        r.value = v; poser();
        r.addEventListener('input', function () { v = +r.value; poser(); ecrire('mc-souris', String(v)); });
        carte.appendChild(z);
      }
    }
    // l'aide montre aussi les touches, qu'on ne voyait que sur l'écran titre
    var touches = document.querySelector('#menu .controls.' + (tactile ? 'touch-only' : 'desk-only')), but = document.querySelector('#help .controls');
    if (touches && but) but.parentNode.insertBefore(touches.cloneNode(true), but);
    corrigerPage();
  };
})();
