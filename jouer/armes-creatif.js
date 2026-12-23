/* MEGA CHOOPS - rechargement des armes et Creative Mode (décembre 2026)
   Branché dans jouer/index.html par outils/brancher-armes-creatif.py (window.MCPlus est appelé par le jeu).
   Ne touche jamais à la sauvegarde : chargeurs pleins et Creative Mode éteint à chaque ouverture du jeu. */
(function () {
  'use strict';

  /* chargeur : nombre de tirs avant de recharger, temps : durée du rechargement (s), son : bruit joué */
  var CHARGEURS = {
    pistol: [12, 1.1], ironPistol: [12, 1.1], smg: [30, 1.5], rifle: [30, 1.6], minigun: [60, 2.2],
    shotgun: [5, 1.8, 'lourd'], sandShotgun: [5, 1.8, 'lourd'], shardBlaster: [6, 1.5, 'lourd'],
    sniper: [5, 1.9, 'lourd'], crystalSniper: [5, 1.8, 'lourd'], iceRifle: [12, 1.4],
    rocket: [1, 1.7, 'lourd'], fireLauncher: [4, 1.7, 'lourd'], frostCannon: [6, 1.6, 'lourd'],
    thunderRifle: [25, 1.5], starBlaster: [40, 1.5, 'magie'], dragonBreath: [60, 1.8, 'magie'],
    celestialBow: [12, 1.3, 'magie'], rainbowCannon: [16, 1.5, 'magie'], confettiCannon: [16, 1.4, 'magie'],
    sapStaff: [14, 1.4, 'magie'], cometScepter: [16, 1.4, 'magie'], prismLance: [20, 1.4, 'magie'],
    paintCannon: [16, 1.4, 'magie'], bubbleLance: [18, 1.4, 'magie'], rainbowBrush: [18, 1.4, 'magie']
  };
  var DEFAUT = [20, 1.5];
  var REPOS = 2.5;       // sans tirer pendant ce temps (s), un chargeur entamé se remplit tout seul

  var VOL = 11;          // vitesse de vol (m/s)
  var MONTE = 8;         // vitesse pour monter et descendre
  var PORTEE = 9;        // distance à laquelle on peut poser un bloc
  var LAISSE = 70;       // on vole jusqu'à cette distance (m) de l'endroit où on a allumé le mode
  var CASSE = 6;         // on casse les blocs 6 fois plus vite

  var CSS =
    '#mc-anneau{position:absolute;left:50%;top:50%;width:64px;height:64px;margin:-32px 0 0 -32px;pointer-events:none}' +
    '#mc-anneau svg{width:100%;height:100%;transform:rotate(-90deg)}' +
    '#mc-anneau circle{fill:none;stroke-width:5}' +
    '#mc-anneau .f{stroke:#14102c99}#mc-anneau .p{stroke:#ffd34d;stroke-linecap:round}' +
    '#mc-anneau b{position:absolute;left:50%;top:100%;transform:translate(-50%,4px);font:400 17px "Lilita One",sans-serif;color:#ffe066;text-shadow:0 2px 0 #000;white-space:nowrap}' +
    '.slot .mun{position:absolute;right:4px;bottom:1px;font:900 15px Nunito,sans-serif;color:#fff;text-shadow:0 0 3px #000,0 1px 2px #000}' +
    '.slot .mun.peu{color:#ff8a7a}.slot .mun.rech{color:#ffd34d}' +
    '#mc-crea{position:absolute;right:112px;bottom:112px;display:flex;align-items:center;gap:8px;padding:9px 14px;border-radius:12px;border:3px solid #7fe6ff;' +
      'background:#14304acc;color:#fff;font:400 18px "Lilita One",sans-serif;cursor:pointer;pointer-events:auto;touch-action:none;-webkit-user-select:none;user-select:none}' +
    '#mc-crea kbd{font:900 14px Nunito,sans-serif;background:#fff;color:#1b1438;border-radius:6px;padding:2px 8px}' +
    '#mc-crea.on{border-color:#ffd34d;background:#7a4b00d9}' +
    '#mc-crea-aide{position:absolute;left:50%;top:70px;transform:translateX(-50%);padding:6px 14px;border-radius:12px;background:#1b1438d9;color:#fff;font:800 14px/1.35 Nunito,sans-serif;width:390px;box-sizing:border-box;text-align:center}' +
    '#mc-crea.cache,#mc-crea-aide.cache,#mc-anneau.cache{display:none}' +
    '.slot.bloc{border-color:#7fe6ff;box-shadow:none}.slot.bloc img{width:44px;height:44px;image-rendering:pixelated}.slot.bloc.sel{border-color:#fff;box-shadow:0 0 0 3px #7fe6ff,0 0 18px #7fe6ff}' +
    '.pal-crea{display:block;width:100%;margin:0 0 10px;padding:12px;border-radius:12px;border:3px solid #7fe6ff;background:#14506e;color:#fff;cursor:pointer;font:400 20px "Lilita One",sans-serif}' +
    // la barre de blocs remplace la fiche du bloc choisi ; sinon la fiche ne doit pas passer sur les armes
    'html.creatif #hud .build{display:none}html:not(.touch) #hud .build{box-sizing:border-box;max-width:calc(50vw - 235px)}' +
    'html.touch #mc-crea{right:auto;left:calc(var(--sl) + 8px);bottom:auto;top:calc(var(--st) + 114px);font-size:15px;padding:10px 12px}' +
    'html.touch #mc-crea-aide{display:none}' +
    // au doigt : on touche directement un bloc, et ⬇ passe au-dessus de la barre
    'html.touch.creatif .tc-w{display:none}html.touch.creatif .tc-down{bottom:calc(var(--sb) + 50px)}' +
    'html.touch .slot .mun{font-size:22px}';

  function creer(balise, id, html, parent) {
    var e = document.createElement(balise);
    e.id = id; e.innerHTML = html; parent.appendChild(e);
    return e;
  }

  window.MCPlus = function (g, K) {
    var P = g.player, I = K.I, A = K.armes, V = K.blocs, tactile = !!g.touch;
    var hud = document.getElementById('hud');
    var style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
    function dire(texte, couleur) { K.emit('hud:toast', { text: texte, color: couleur || '#7fe6ff' }); }

    /* ==================== RECHARGEMENT ==================== */
    var chargeurs = {};   // par arme : { reste, max, temps, son, recharge (s restantes, 0 = non), auto, repos }
    function estArme(id) { return !!A[id] && A[id].kind === 'gun'; }
    function chargeur(id) {
      if (!chargeurs[id]) {
        var c = CHARGEURS[id] || DEFAUT, w = A[id];
        // Les pauses ne doivent pas rendre les boss plus longs à battre : chaque tir fait un peu plus mal,
        // pour garder les mêmes dégâts par seconde qu'avant quand on tire sans s'arrêter.
        var avant = c[0] * w.cd, apres = (c[0] - 1) * w.cd + Math.max(w.cd, c[1]), k = apres / avant;
        var arme = Object.assign({}, w, { dmg: Math.round(w.dmg * k) });
        if (w.splashDmg) arme.splashDmg = Math.round(w.splashDmg * k);
        chargeurs[id] = { reste: c[0], max: c[0], temps: c[1], son: c[2] || 'metal', arme: arme, recharge: 0, auto: false, repos: 0 };
      }
      return chargeurs[id];
    }

    function bruit(genre, moment) { // moment : 0 on enlève le chargeur, 1 on remet, 2 prêt
      var a = g.audio, ctx = a.ctx;
      if (!ctx || I.muted || !a.sfxBus) return;
      if (a.recharge) { a.recharge(genre, moment); return; } // sons.js
      var t = ctx.currentTime, gain = ctx.createGain(), src;
      gain.connect(a.sfxBus);
      if (genre === 'magie') {
        src = ctx.createOscillator(); src.type = 'triangle';
        src.frequency.setValueAtTime([440, 660, 990][moment], t);
        src.frequency.exponentialRampToValueAtTime([520, 780, 1320][moment], t + 0.14);
        gain.gain.setValueAtTime(0.16, t); gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
        src.connect(gain); src.start(t); src.stop(t + 0.24);
      } else {
        var n = Math.floor(ctx.sampleRate * 0.09), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), i;
        // deux petits chocs rapprochés : « cla-clac »
        for (i = 0; i < n; i++) {
          var s = i / ctx.sampleRate;
          d[i] = (Math.random() * 2 - 1) * (Math.exp(-s * 190) + (s > 0.038 ? Math.exp(-(s - 0.038) * 150) : 0));
        }
        var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
        f.frequency.value = (genre === 'lourd' ? [650, 850, 1300] : [1500, 1900, 2700])[moment];
        gain.gain.value = 0.75;
        src = ctx.createBufferSource(); src.buffer = b; src.connect(f); f.connect(gain); src.start(t);
      }
      src.onended = function () { gain.disconnect(); };
    }

    function recharger(id, auto) {
      var c = chargeur(id);
      if (c.recharge > 0 || c.reste >= c.max) return false;
      c.recharge = c.temps; c.auto = !!auto; c.etape = 0;
      return true;
    }
    function avancer(dt) {
      for (var id in chargeurs) {
        var c = chargeurs[id], tenue = id === P.item && !P.vehicle && !creatif;
        if (c.recharge > 0) {
          c.recharge -= dt;
          var k = 1 - c.recharge / c.temps;
          if (c.etape < 3 && k >= [0.08, 0.6, 0.9][c.etape]) {
            if (tenue) {
              bruit(c.son, c.etape);
              if (c.etape === 0 && c.son !== 'magie') g.effects.burst(P.pos.clone().setY(P.pos.y + 1.1), [0x3a3f4c, 0x6b7280], 3, 2, 0.8, 0.12, 16, { bounce: 1 });
            }
            c.etape++;
          }
          if (c.recharge <= 0) { c.recharge = 0; c.reste = c.max; c.repos = 0; }
        } else if (c.reste < c.max) {
          c.repos += dt;
          if (c.reste <= 0 || c.repos > REPOS) recharger(id, true);
        }
      }
    }

    var tirer0 = P.fire;
    P.fire = function (w, origine, dir) {
      if (creatif) return;
      var c = chargeur(this.item);
      if (c.recharge > 0) {
        // chargeur entamé : on peut interrompre le rechargement pour se défendre
        if (c.reste <= 0 || !(c.auto || g.input.mouse.leftPressed)) return;
        c.recharge = 0;
      }
      if (c.reste <= 0) { recharger(this.item, true); return; }
      c.reste--; c.repos = 0;
      tirer0.call(this, c.arme, origine, dir);
      if (c.reste <= 0) recharger(this.item, true);
    };

    // le bras baisse l'arme, l'autre main remet le chargeur, puis l'arme remonte
    var animer0 = P.animate;
    P.animate = function (dt) {
      animer0.call(this, dt);
      var c = estArme(this.item) && chargeurs[this.item], u = this.model.userData, k = 0, b = 0;
      if (c && c.recharge > 0) { k = 1 - c.recharge / c.temps; b = Math.min(1, k * 6, (1 - k) * 6); }
      if (this.held3) this.held3.rotation.z = b * 0.55;
      if (this.viewModelItem) this.viewModelItem.rotation.z = b * 0.5;
      if (!b) return;
      u.armR.rotation.x -= b * 0.65;
      u.armL.rotation.x += b * (Math.sin(k * Math.PI * 4) * 0.4 - 0.35);
      if (this.viewModelItem) { this.viewModelItem.rotation.x -= b * 0.55; this.viewModelItem.position.y -= b * 0.1 + Math.max(0, Math.sin(k * Math.PI * 4)) * b * 0.05; }
    };

    var anneau = creer('div', 'mc-anneau', '<svg viewBox="0 0 64 64"><circle class="f" cx="32" cy="32" r="27"/><circle class="p" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="0 100"/></svg><b>RECHARGE</b>', hud);
    anneau.className = 'cache';
    var arc = anneau.querySelector('.p');
    function afficher() {
      var c = estArme(P.item) && !P.vehicle && !creatif ? chargeur(P.item) : null, r = !!c && c.recharge > 0;
      anneau.classList.toggle('cache', !r);
      if (r) arc.setAttribute('stroke-dasharray', (100 * (1 - c.recharge / c.temps)).toFixed(1) + ' 100');
      if (creatif) return;
      var cases = g.hud.hotbar.children;
      for (var i = 0; i < P.items.length && i < cases.length; i++) {
        if (!estArme(P.items[i])) continue;
        var m = cases[i].querySelector('.mun'), d = chargeur(P.items[i]);
        if (!m) { m = document.createElement('b'); cases[i].appendChild(m); }
        var texte = d.recharge > 0 ? '↻' : String(d.reste), classe = 'mun' + (d.recharge > 0 ? ' rech' : d.reste <= d.max * 0.25 ? ' peu' : '');
        if (m.textContent !== texte) m.textContent = texte;
        if (m.className !== classe) m.className = classe;
      }
    }

    /* ==================== CREATIVE MODE ==================== */
    var creatif = null;   // null = éteint, sinon { x, y, z (départ), arme (case d'avant), vy, elan (petit envol du début, s) }
    var barre = [V.PLANKS, V.BRICK, V.STONE, V.WINDOW, V.ROOF, V.WOOD, V.LAMP, V.GRASS, V.LEAVES];
    if (tactile) barre.pop();   // petit écran : 8 cases

    function interdit() {
      var b = g.enemies.boss;
      if (I.world !== 'iles') return 'Le Creative Mode marche seulement sur les îles du ciel';
      if (P.vehicle) return 'Descends d\'abord du véhicule';
      if (b && !b.dead || g.arena || g.defense && g.defense.wave) return 'Pas de Creative Mode pendant un combat';
      return '';
    }
    function allumer() {
      var non = interdit(), outil = -1;
      if (non) { dire(non, '#ffd34d'); return; }
      P.items.forEach(function (id, i) { if (outil < 0 && A[id].kind === 'tool') outil = i; });
      if (outil < 0) return;
      creatif = { x: P.pos.x, y: P.pos.y, z: P.pos.z, arme: P.slot, vy: MONTE, elan: 0.3 };
      P.setZoom(false); P.padFlight = null; P.selectSlot(outil);
      if (!P.buildType) P.buildType = V.PLANKS;
      g.effects.ring(P.pos.clone(), 0x7fe6ff, 3, 0.4);
      g.audio.play('weapon');
      dire('✨ Creative Mode : tu voles, construis ce que tu veux !');
      K.emit('hud:items');
    }
    function eteindre(sansBouger) {
      var c = creatif;
      creatif = null;
      P.selectSlot(Math.min(c.arme, P.items.length - 1));
      var sol = g.world.raycast({ x: P.pos.x, y: P.pos.y + 0.5, z: P.pos.z }, { x: 0, y: -1, z: 0 }, 255);
      // au-dessus du vide ou d'une terre très loin en dessous : retour au départ plutôt que tomber de l'île
      if (!sansBouger && (!sol || sol.t > 12 && sol.y < c.y - 12)) P.pos.set(c.x, c.y + 0.1, c.z);
      P.vel.set(0, 0, 0); P.cd = Math.max(P.cd, 0.3);
      dire('Creative Mode terminé');
      K.emit('hud:items');
    }
    function basculer() { if (creatif) eteindre(); else allumer(); }

    function rang() { return barre.indexOf(P.buildType); }
    function choisir(i) { P.buildType = barre[(i + barre.length) % barre.length]; P.line = null; P.showLine(null); K.emit('hud:items'); }

    var maj0 = P.update;
    P.update = function (dt, e) {
      avancer(dt);
      if (creatif && interdit()) eteindre(true);
      if (e.hit('KeyN') && !P.vehicle) basculer();
      if (!creatif) {
        if (e.hit('KeyR') && !P.vehicle && estArme(P.item)) { e.pressed.delete('KeyR'); recharger(P.item); }
        maj0.call(this, dt, e);
        return;
      }
      // molette et chiffres : on change de bloc au lieu de changer d'arme
      if (e.mouse.wheel) { choisir(rang() + (e.mouse.wheel > 0 ? 1 : -1)); e.mouse.wheel = 0; }
      for (var i = 1; i <= 9; i++) ['Digit', 'Numpad'].forEach(function (n) { if (e.hit(n + i)) { if (i <= barre.length) choisir(i - 1); e.pressed.delete(n + i); } });
      e.pressed.delete('KeyR'); e.pressed.delete('KeyF');
      // au doigt, pousser le joystick à fond appuie aussi sur Maj (courir) : seul le bouton ⬇ fait descendre
      var bas = tactile ? !!(g.touch.src.get('down') && g.touch.src.get('down').has('ShiftLeft')) : e.down('ShiftLeft') || e.down('ShiftRight');
      var but = (e.down('Space') ? MONTE : 0) - (bas ? MONTE : 0);
      if (creatif.elan > 0) { creatif.elan -= dt; but = MONTE; }
      creatif.vy += (but - creatif.vy) * Math.min(1, dt * 10);
      var ax = P.pos.x, ay = P.pos.y, az = P.pos.z, R = K.reglages, F = K.physique;
      var garde = { walk: R.walk, sprint: R.sprint, reach: R.reach, gravity: F.gravity };
      var touches = ['Space', 'ShiftLeft', 'ShiftRight'].filter(function (k) { return e.keys.delete(k); });
      var espace = e.pressed.delete('Space');
      P.vel.y = creatif.vy; P.padCd = 1;
      R.walk = R.sprint = VOL; R.reach = PORTEE; F.gravity = 0;
      try { maj0.call(this, dt, e); } finally {
        R.walk = garde.walk; R.sprint = garde.sprint; R.reach = garde.reach; F.gravity = garde.gravity;
        touches.forEach(function (k) { e.keys.add(k); });
        if (espace) e.pressed.add('Space');
      }
      if (P.vel.y === 0) creatif.vy = 0;
      // limites : l'endroit d'avant était libre, on y revient
      var loin = Math.hypot(P.pos.x - creatif.x, P.pos.z - creatif.z);
      if (loin > LAISSE && loin > Math.hypot(ax - creatif.x, az - creatif.z)) {
        P.pos.x = ax; P.pos.z = az; P.vel.x = P.vel.z = 0;
        dire('Tu es trop loin de ton chantier ! Quitte et rallume le Creative Mode pour construire ici.', '#ffd34d');
      }
      if (P.pos.y < 2 && P.pos.y < ay || P.pos.y > 245 && P.pos.y > ay) { P.pos.y = ay; creatif.vy = 0; }
    };

    var utiliser0 = P.useItem;
    P.useItem = function (dt, e) { utiliser0.call(this, creatif ? dt * CASSE : dt, e); };
    var blesser0 = P.hurt;
    P.hurt = function (n, d) { if (!creatif) blesser0.call(this, n, d); };
    // on construit, on ne se bat pas : la pioche ne touche plus les monstres
    var frapper0 = g.enemies.meleeTarget;
    g.enemies.meleeTarget = function () { return creatif ? null : frapper0.apply(this, arguments); };
    // une partie enregistrée en plein vol reprend à l'endroit où on a allumé le mode
    var ranger0 = g.saver.collect;
    g.saver.collect = function () {
      var s = ranger0.apply(this, arguments);
      if (creatif) { s.player.pos = [creatif.x, creatif.y, creatif.z]; s.player.slot = creatif.arme; }
      return s;
    };

    /* ---------- affichage ---------- */
    var bouton = creer('div', 'mc-crea', '', hud), aide = creer('div', 'mc-crea-aide', '<b>Espace</b> monter · <b>Maj</b> descendre · <b>clic droit</b> poser · <b>clic gauche</b> casser · <b>molette</b> changer de bloc', hud);
    aide.className = 'cache';
    bouton.addEventListener(tactile ? 'pointerdown' : 'click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (I.mode === 'playing') basculer();
    });
    var vu = '';
    function afficherBouton() {
      var montre = !P.vehicle && I.world === 'iles' && (creatif || !!P.buildType && !estArme(P.item) && A[P.item].kind !== 'throw');
      var etat = (montre ? 1 : 0) + '|' + (creatif ? 1 : 0);
      if (etat === vu) return;
      vu = etat;
      bouton.classList.toggle('cache', !montre);
      bouton.classList.toggle('on', !!creatif);
      bouton.innerHTML = (tactile ? '' : '<kbd>N</kbd>') + (creatif ? '✕ Quitter Creative' : '✨ Creative Mode');
      aide.classList.toggle('cache', !creatif);
      document.documentElement.classList.toggle('creatif', !!creatif);
    }

    var dessiner0 = g.hud.renderItems;
    g.hud.renderItems = function () {
      dessiner0.call(this);
      if (creatif) {
        var b = P.buildType, h = this.hotbar;
        if (b && barre.indexOf(b) < 0) barre[barre.length - 1] = b;   // bloc choisi dans la palette : il prend la dernière case
        h.innerHTML = '';
        barre.forEach(function (id, i) {
          var c = document.createElement('div'), img = typeof id === 'number' && K.icone(g.textures, id);
          var meuble = typeof id === 'string' && K.meubles[id.slice(2)];
          c.className = 'slot bloc' + (id === b ? ' sel' : '');
          c.innerHTML = '<em>' + (i + 1) + '</em>' + (img ? '<img src="' + img + '" alt="">' : '<span>' + (meuble ? meuble.icon : '🗼') + '</span>');
          h.appendChild(c);
        });
      }
      afficher();
    };
    var hud0 = g.hud.update;
    g.hud.update = function (dt) { hud0.call(this, dt); afficher(); afficherBouton(); };

    // dans la palette des blocs aussi, là où la souris est libre
    var palette0 = g.hud.togglePalette, gros = null;
    g.hud.togglePalette = function (t) {
      palette0.call(this, t);
      if (this.palette.classList.contains('hidden')) return;
      if (!gros) {
        gros = document.createElement('button'); gros.className = 'pal-crea';
        gros.addEventListener('click', function (e) { e.stopPropagation(); g.hud.togglePalette(false); basculer(); });
        this.palette.insertBefore(gros, this.palette.querySelector('.pal-tabs'));
      }
      gros.textContent = creatif ? '✕ Quitter le Creative Mode' : '✨ Creative Mode : vole et construis';
    };

    if (tactile) {
      var nom0 = g.touch.setLabel;
      g.touch.setLabel = function (k, texte) {
        if (creatif && k === 'down') texte = 'Descendre';
        if (creatif && k === 'jump') texte = 'Monter';
        nom0.call(this, k, texte);
      };
    }

    g.plus = { chargeur: chargeur, recharger: recharger, basculer: basculer, get creatif() { return creatif; } };
    K.emit('hud:items');
  };
})();
