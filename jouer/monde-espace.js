/* MEGA CHOOPS - LE VOL DANS L'ESPACE (31 décembre 2026) : entre Cap Choops et la Lune, un petit monde vide chargé par mondes.js.
   On pilote la Flèche : elle avance toute seule, on la déplace pour attraper les étoiles et éviter les rochers, et on tire.
   On ne peut pas perdre : quand le bouclier est vide, Zoubi le répare et on recule un peu.
   Le vaisseau reste au même endroit : c'est l'espace qui défile (this.obs). */
(function () {
  'use strict';
  var MM = window.MCMondes, OC = window.MCOcean; if (!MM || !OC) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI, U = OC.outils, H = 120;
  var REG = { DUREE: 88, VITESSE: 46, BOUCLIER: 5, LX: 20, LY: 11, PIECES: 150, PAR_ETOILE: 4, TIR: .17 };
  // à quel moment (en secondes) : ce qui arrive, et ce que dit la radio
  var RADIO = [[.8, '👩‍🔬 Comète : « Bravo ! Bouge la Flèche avec la souris ou les flèches, et tire avec le clic ! »'], [9, '👽 Zoubi : « Attrape les étoiles, elles donnent des pièces ! »'], [22, '👩‍🔬 Comète : « Attention, champ de rochers ! »'], [42, '👽 Zoubi : « Les robots de Grignotrou ! Vise l\'œil rouge ! »'], [64, '👽 Zoubi : « Oooh, des comètes de glace. Ne les touche pas ! »'], [80, '👩‍🔬 Comète : « La Lune, droit devant ! Accroche-toi. »']];
  function tactile() { return document.documentElement.classList.contains('touch'); }
  var M, elR = null, tR = 0;
  // la radio de bord : une ligne en bas de l'écran, pour ne jamais cacher le vaisseau
  function radio(t, d) { if (!elR) { var st = document.createElement('style'); st.textContent = '#ep-radio{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 14px);transform:translateX(-50%);max-width:min(74vw,760px);z-index:30;padding:9px 18px;border-radius:14px;background:rgba(12,16,44,.86);border:2px solid #7f9cff;color:#fff;font:800 clamp(13px,2.3vh,20px)/1.25 var(--text,Nunito,system-ui);text-align:center;pointer-events:none;opacity:0;transition:opacity .25s}#ep-radio.on{opacity:1}.ep-film #ep-radio{opacity:0}html.ep-vol #hotbar,html.ep-vol .hotbar,html.ep-vol #hud .tip,html.ep-vol .blocksel,html.ep-vol #av-chip,html.ep-vol .tc-use,html.ep-vol .tc-use-label,html.ep-vol .tc-fire{visibility:hidden!important}'; document.head.appendChild(st); elR = document.createElement('div'); elR.id = 'ep-radio'; document.body.appendChild(elR); } if (t) elR.textContent = t; elR.classList.toggle('on', !!t); tR = t ? d || 6 : 0; }
  function E() { return window.MCEspace; }
  function son() { E().outils.son.apply(null, arguments); }

  function vaisseau(K) {
    var o = E().outils, g = new K.Group(), c = new K.Group(); g.add(c); function t(a, b, l, z, col, e) { var m = o.cyl(K, c, a, b, l, 0, 0, z, col, 22, e); m.rotation.x = -PI / 2; return m; }
    t(.25, 1, 2, -3.6, 0xff6a2a); t(1, 1.15, 3.4, -.9, 0xf3f5f8); t(1.16, 1.16, .4, .1, 0x1b2233); t(1.15, .8, 1, 1.3, 0x39414f); t(.8, .95, .6, 2, 0x555f70);
    var v = new K.Mesh(new K.Sphere(.72, 18, 12), o.mat(K, 0x7fe0ff, .5)); v.scale.set(1, .8, 1.7); v.position.set(0, .75, -1.6); c.add(v);
    K.Ln(c, [[6.4, .16, 1.5, 0, -.1, .7, 0xf3f5f8], [6.6, .18, .4, 0, -.1, 1.5, 0xff6a2a], [.16, 1.7, 1.1, 0, 1.4, 1.2, 0xff6a2a], [.36, .36, 2.4, -3.2, -.1, 0, 0x39414f], [.36, .36, 2.4, 3.2, -.1, 0, 0x39414f], [.2, .2, .6, -3.2, -.1, -1.4, 0x9dff8a], [.2, .2, .6, 3.2, -.1, -1.4, 0x9dff8a]]);
    var f = new K.Group(); [[.8, 4, 0xff8a2a, .5], [.45, 2.6, 0xfff0a0, .9]].forEach(function (q) { var ge = new K.Cone(q[0], q[1], 14, 1, true); ge.rotateX(PI / 2); ge.translate(0, 0, q[1] / 2); f.add(new K.Mesh(ge, new K.Basic({ color: q[2], transparent: true, opacity: q[3], blending: 2, depthWrite: false, fog: false }))); }); f.position.z = 2.3; c.add(f);
    var b = new K.Mesh(new K.Sphere(4.2, 24, 16), new K.Basic({ color: 0x6ad0ff, transparent: true, opacity: 0, blending: 2, depthWrite: false })); g.add(b); g.userData = { c: c, flamme: f, bulle: b }; return g;
  }

  MM.monde({
    id: 'espace', nom: 'L\'espace', texte: 'La Flèche quitte la Terre...', couleur: '#7f9cff', rayon: 400, arrivee: { x: .5, y: H, z: .5, yaw: 0 }, gravite: 0, nuages: false, soleil: { x: .7, y: .5, z: .5 },
    protege: function () { return true; }, musique: function () { return M && M.T > 40 && M.T < 64 ? 'boss' : 'nuages'; },
    palette: { top: 0x070418, bottom: 0x150a34, fog: 0x0a0620, sun: 0xfff4e0, hs: 0x9a8ad8, hg: 0x4a3a70, near: 260, far: 900, sunI: 2.8, elev: 36, hi: 1.1, exp: 1.05, bloom: .7, stars: 1 },
    mission: function () { return M && M.s ? { id: 'vol', icone: '🚀', titre: 'En route vers la Lune', aide: 'Attrape les étoiles, évite les rochers, tire sur les robots', cible: null, n: 1, total: 1, progres: min(100, bas(M.T / REG.DUREE * 100)) + ' %' } : null; }
  });

  M = MM.module('espace', {
    id: 'vol', etat: function () { return { fait: 0 }; },
    init: function (O) {
      var K = O.K, m = this, o = E().outils, G = this.G = new K.Group(), i; M = this; this.O = O; O.racine.add(G); this.T = 0; this.ra = 0; this.gT = this.gE = null; this.obs = []; this.tirs = []; this.bou = REG.BOUCLIER; this.et = 0; this.inv = 0; this.x = this.y = this.vx = this.vy = 0; this.cT = 0; this.nT = 2; this.arr = 0; this.rnd = U.hasard(4); this.v3 = new K.V3(); this.t = 0;
      // le décor : la Terre derrière en bas, la Lune devant, une planète à anneaux, des nuages de couleur
      function boule(r, seg, tex) { var q = new K.Mesh(new K.Sphere(r, seg, seg * .7), new K.Lambert({ map: tex, fog: false, emissive: 0x222228 })); q.frustumCulled = false; G.add(q); return q; }
      this.lune = boule(60, 48, o.toile(K, 1024, 512, function (c, w, h) { c.fillStyle = '#b4b2ae'; c.fillRect(0, 0, w, h); var r = U.hasard(21), i; for (i = 0; i < 16; i++) { c.fillStyle = 'rgba(110,108,112,.35)'; c.beginPath(); c.ellipse(r() * w, 80 + r() * 340, 40 + r() * 80, 26 + r() * 50, r() * 3, 0, 7); c.fill(); } for (i = 0; i < 240; i++) { var x = r() * w, y = r() * h, s = 2 + r() * r() * 26; c.fillStyle = 'rgba(70,68,74,.4)'; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); c.fillStyle = 'rgba(225,222,215,.5)'; c.beginPath(); c.arc(x + s * .18, y + s * .2, s * .78, 0, 7); c.fill(); } })); this.lune.position.set(60, H + 30, -400); this.lune.scale.setScalar(.22);
      var an = boule(34, 36, o.toile(K, 256, 256, function (c, w, h) { for (var i = 0; i < h; i += 8) { c.fillStyle = ['#e8b87a', '#d89a5a', '#f0cc98', '#c8844a'][(i / 8 * 7) % 4 | 0]; c.fillRect(0, i, w, 8); } })); an.position.set(-118, H + 50, -285); an.scale.setScalar(.44); var ri = new K.Mesh(new K.Tore(56, 7, 2, 64), new K.Basic({ color: 0xe8c8a0, transparent: true, opacity: .55, fog: false })); ri.scale.z = .04; ri.rotation.x = 1.2; ri.rotation.y = .3; an.add(ri);
      [[-160, 60, 0x7a3aff, 150], [190, -70, 0x2a6aff, 170], [40, 130, 0xff3aa0, 120]].forEach(function (q) { var t = o.toile(K, 256, 256, function (c) { var g = c.createRadialGradient(128, 128, 4, 128, 128, 126); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(.4, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 256, 256); }); var s = new K.Sprite(new K.SpriteMat({ map: t, color: q[2], transparent: true, opacity: .42, blending: 2, depthWrite: false, fog: false })); s.scale.set(q[3] * 1.9, q[3] * 1.25, 1); s.position.set(q[0] * .62, H + q[1] * .55, -340); G.add(s); });
      this.traits = []; for (i = 0; i < 70; i++) { var tr = new K.Mesh(i ? this.traits[0].geometry : new K.Box(.07, .07, 4), i ? this.traits[0].material : new K.Basic({ color: 0xbfd0ff, transparent: true, opacity: .55, fog: false })); var a = Math.random() * 6.28, r = 12 + Math.random() * 60; tr.position.set(cos(a) * r, H + sin(a) * r * .7, -Math.random() * 300); G.add(tr); this.traits.push(tr); }
      this.vise = [28, 56].map(function (z, i) { var q = new K.Mesh(new K.Tore(i ? .9 : 1.5, .08, 4, 4), new K.Basic({ color: 0x9dff8a, transparent: true, opacity: .8, fog: false })); q.rotation.z = PI / 4; G.add(q); return { m: q, z: z }; });
      // le vaisseau (un véhicule comme les autres, dont on ne descend pas)
      var mo = vaisseau(K); G.add(mo); K.sieges.fleche = { hide: true }; K.boutons.fleche = ['Tirer', null, null, null];
      var v = this.v = { kind: 'fleche', name: 'la Flèche', marin: true, heavy: true, radius: .1, enterR: 9, exitOff: 1, armorMul: 0, pos: new K.V3(0, H, 0), vel: new K.V3(), yaw: 0, model: mo, aimPitch: 0, camPos: new K.V3(), speed: 20, fwd: function (o) { return (o || new K.V3()).set(0, 0, -1); }, reset: function () { }, update: function (dt, inp, c) { if (c) m.piloter(dt, inp, O); }, camera: function (cam, dt) { m.v3.set(m.x * .72, H + m.y * .72 + 4.2, 15); if (v._c == null) { cam.position.copy(m.v3); v._c = 1; } cam.position.lerp(m.v3, min(1, dt * 7)); var s = O.game.effects.shake || 0; cam.position.x += (Math.random() - .5) * s * .4; cam.up.set(sin(-m.vx * .004), 1, 0); cam.fov += (74 - cam.fov) * min(1, dt * 4); cam.updateProjectionMatrix(); cam.lookAt(m.x * .86, H + m.y * .86 + 1, -30); v.camPos.copy(cam.position); } }; v.aimDir = v.fwd; O.vehicule(v);
    },
    arrive: function (O) { document.documentElement.classList.add('ep-vol'); O.game.vehicles.enter(this.v); O.popup({ title: 'EN ROUTE VERS LA LUNE !', text: tactile() ? '🚀 Glisse le doigt pour bouger, elle tire toute seule' : '🚀 Souris ou flèches pour bouger · clic pour tirer', sub: 'Attrape les étoiles et évite les rochers', color: '#9fb4ff', legendary: true }); },
    fin: function () { radio(''); document.documentElement.classList.remove('ep-vol'); E().outils.gronde(0); this.obs = []; this.tirs = []; },

    // ---------- piloter, tirer ----------
    piloter: function (dt, inp, O) {
      var I = O.I; if (I.mode !== 'playing' || this.arr) return; var ax = (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0) - (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0), ay = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') ? 1 : 0), tel = tactile();
      if (inp.stick && (inp.stick.x || inp.stick.y)) { ax = inp.stick.x; ay = -inp.stick.y; } this.vx += (ax * 24 - this.vx) * min(1, dt * 6); this.vy += (ay * 18 - this.vy) * min(1, dt * 6);
      this.x = max(-REG.LX, min(REG.LX, this.x + this.vx * dt + inp.mouse.dx * .022)); this.y = max(-REG.LY, min(REG.LY, this.y + this.vy * dt - inp.mouse.dy * .022)); this.mx = (this.mx || 0) * .85 + inp.mouse.dx * .15;
      this.cT -= dt; if ((inp.mouse.left || inp.mouse.leftPressed || inp.down('KeyF') || inp.down('Space') || tel) && this.cT <= 0) { this.cT = REG.TIR; this.tirer(O); }
    },
    tirer: function (O) { var K = O.K, m = this; if (!this.gT) { this.gT = new K.Box(.16, .16, 3); this.mT = new K.Basic({ color: 0x9dff8a, fog: false }); } this.cote = -(this.cote || 1); var t = new K.Mesh(this.gT, this.mT); t.position.set(this.x + this.cote * 3.2, H + this.y, -3); this.G.add(t); var c = null, b = 1e9; this.obs.forEach(function (o) { if (!o.pv || o.g.position.z > -8) return; var p = o.g.position, d = hyp(p.x - m.x, p.y - H - m.y) + p.z * -.03; if (hyp(p.x - m.x, p.y - H - m.y) < 5.5 + o.r && d < b) { b = d; c = o; } }); this.tirs.push({ m: t, c: c }); son(900 + Math.random() * 120, .09, .07, 'square'); },

    // ---------- ce qui arrive de face ----------
    ajoute: function (type, x, y, z, o) { o.type = type; o.g.position.set(x, H + y, z || -330); this.G.add(o.g); this.obs.push(o); return o; },
    rocher: function (O, x, y, r) { var K = O.K, g = new K.Mesh(new K.Sphere(r, 9, 7), E().outils.mat(K, [0x7a6a62, 0x6a6470, 0x8a7460][bas(this.rnd() * 3)])), p = g.geometry.attributes.position, i; for (i = 0; i < p.count; i++) { var k = .8 + .36 * U.h2(Math.round(p.getX(i) * 9), Math.round(p.getY(i) * 9 + p.getZ(i) * 31)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.geometry.computeVertexNormals(); this.ajoute('roc', x, y, 0, { g: g, r: r * .9, pv: r > 3.4 ? 5 : 2, rx: this.rnd() - .5, ry: this.rnd() - .5 }); },
    etoile: function (O, x, y, z) { var m = this, K = O.K, g = new K.Group(); for (var i = 0; i < 5; i++) { if (!m.gE) { m.gE = new K.Cone(.52, 1.5, 4); m.gE.translate(0, .95, 0); m.gE.scale(1, 1, .5); m.mE = new K.Basic({ color: 0xffc83a, fog: false }); m.gC = new K.Sphere(.62, 12, 8); m.mC = new K.Basic({ color: 0xfff0a0, fog: false }); } var b = new K.Mesh(m.gE, m.mE); b.rotation.z = i * PI * .4; g.add(b); } g.add(new K.Mesh(m.gC, m.mC)); this.ajoute('etoile', x, y, z, { g: g, r: 2.4, ry: 2.4 }); },
    robot: function (O, x, y) { var g = E().modeles.drone(O.K, 2), q = new O.K.Group(); g.rotation.y = PI; g.position.y = -1.8; q.add(g); this.ajoute('robot', x, y, -260, { g: q, r: 2.4, pv: 4, x0: x, y0: y, ph: this.rnd() * 6, cT: 1 + this.rnd() * 1.5, vie: 15 }); },
    comete: function (O, x, y, vx) { var K = O.K, g = new K.Group(), c = new K.Mesh(new K.Sphere(2.6, 14, 10), E().outils.mat(K, 0xbfe8ff, .7)); g.add(c); var ge = new K.Cone(2.4, 26, 14, 1, true); ge.translate(0, -13, 0); ge.rotateZ(vx > 0 ? -PI / 2 : PI / 2); g.add(new K.Mesh(ge, new K.Basic({ color: 0x7fd0ff, transparent: true, opacity: .35, blending: 2, depthWrite: false, side: 2, fog: false }))); this.ajoute('comete', x, y, -240, { g: g, r: 2.6, vx: vx }); },
    semer: function (dt, O) {
      var T = this.T, r = this.rnd, m = this, i; this.nT -= dt; if (this.nT > 0 || T > REG.DUREE - 10) return; function X() { return (r() * 2 - 1) * REG.LX; } function Y() { return (r() * 2 - 1) * REG.LY; }
      if (T < 22) { var a = r() * 6.28, cx = X() * .6, cy = Y() * .5; for (i = 0; i < 6; i++) this.etoile(O, cx + sin(a + i * .5) * 8, cy + cos(a + i * .5) * 5, -240 - i * 12); if (r() > .4) this.rocher(O, X(), Y(), 2 + r() * 1.5); this.nT = 2.4; }
      else if (T < 42) { this.rocher(O, r() < .4 ? this.x + (r() - .5) * 6 : X(), r() < .4 ? this.y + (r() - .5) * 4 : Y(), 1.8 + r() * r() * 5); if (r() > .7) for (cx = X(), cy = Y(), i = 0; i < 3; i++) this.etoile(O, cx, cy, -330 - i * 9); this.nT = .42; }
      else if (T < 64) { if (this.obs.filter(function (o) { return o.type === 'robot'; }).length < 6) { a = r() * 6.28; for (i = 0; i < 3; i++) this.robot(O, cos(a + i * 2.1) * 13, sin(a + i * 2.1) * 7); } if (r() > .5) this.rocher(O, X(), Y(), 2 + r()); this.nT = 3.2; }
      else { var s = r() < .5 ? 1 : -1; this.comete(O, -s * (30 + r() * 50), Y(), s * (9 + r() * 7)); for (cx = X(), cy = Y(), i = 0; i < 4; i++) this.etoile(O, cx + i * 1.5, cy, -260 - i * 9); this.nT = 1.1; }
    },
    // une explosion sans fumée : dans l'espace elle resterait devant la caméra
    boum: function (O, p, c) { var f = O.game.effects, q = p.clone(); if (f.ring) f.ring(q, c, 5, .45); if (f.burst) f.burst(q, [c, 0xffffff, 0xffe08a], 34, 12, .8, .35); else O.eclat(p.x, p.y, p.z, [c, 0xffffff], 34); },
    casser: function (O, o, i) { this.G.remove(o.g); this.obs.splice(i, 1); },
    touche: function (O) { if (this.inv > 0) return; this.inv = 1.6; this.bou--; O.game.effects.addShake(.8); O.son('explode', { vol: .6 }); if (this.bou <= 0) { this.bou = REG.BOUCLIER; this.T = max(4, this.T - 10); this.inv = 4; radio('🔧 Zoubi répare le bouclier ! On recule un peu, et on repart.', 5); } },
    update: function (dt, O) {
      var m = this, g = O.game, i, o, V = REG.VITESSE, K = O.K; this.t += dt; if (tR > 0) { tR -= dt; if (tR <= 0) radio(''); } E().film.vivre(O, dt); O.game.player.hp = max(O.game.player.hp, 20);
      var mo = this.v.model, u = mo.userData; if (!this.arr && g.player.vehicle !== this.v) g.vehicles.enter(this.v);
      if (!this.arr) this.T += dt; this.inv = max(0, this.inv - dt); mo.position.set(this.x, H + this.y, this.arr ? mo.position.z : 0); this.v.pos.set(this.x, H + this.y, 0); var tx = this.vx * .02 + (this.mx || 0) * .02; u.c.rotation.z += (-max(-.8, min(.8, tx)) - u.c.rotation.z) * min(1, dt * 6); u.c.rotation.x += (this.vy * .015 - u.c.rotation.x) * min(1, dt * 6); u.flamme.scale.setScalar(.85 + Math.random() * .35); u.bulle.material.opacity = this.inv > 0 ? .012 + abs(sin(this.t * 9)) * .035 : 0;
      this.vise.forEach(function (q) { q.m.visible = !m.arr; q.m.position.set(m.x, H + m.y, -q.z); });
      this.traits.forEach(function (t) { t.position.z += V * 2.6 * dt; if (t.position.z > 20) t.position.z -= 320; });
      var k = min(1, this.T / REG.DUREE); if (!this.arr) { this.lune.position.set(60 * (1 - k) + 6, H + 30 * (1 - k), -400 + 40 * k * k); this.lune.scale.setScalar(.22 + .78 * k * k); this.lune.rotation.y += dt * .03; }
      if (this.arr) return; while (this.ra < RADIO.length && this.T > RADIO[this.ra][0]) { radio(tactile() && !this.ra ? '👩‍🔬 Comète : « Bravo ! Glisse le doigt pour bouger la Flèche. Elle tire toute seule ! »' : RADIO[this.ra][1], 6.5); this.ra++; }
      this.semer(dt, O);
      for (i = this.obs.length - 1; i >= 0; i--) {
        o = this.obs[i]; var p = o.g.position, rob = o.type === 'robot'; if (o.rx) o.g.rotation.x += o.rx * dt * 2; if (o.ry) o.g.rotation.y += o.ry * dt;
        if (rob) { o.vie -= dt; o.ph += dt; p.z += ((o.vie > 0 ? -58 : 40) - p.z) * dt * (o.vie > 0 ? 1.1 : .8); p.x = o.x0 + sin(o.ph) * 5; p.y = H + o.y0 + cos(o.ph * 1.3) * 3; o.cT -= dt; if (o.cT <= 0 && p.z > -120 && p.z < -30) { o.cT = 2.4 + this.rnd() * 1.5; var b = new K.Mesh(new K.Sphere(.7, 12, 8), new K.Basic({ color: 0xff3a6a, fog: false })), l = max(20, -p.z), d = l / 34; this.G.add(b); b.position.copy(p); this.obs.push({ type: 'orbe', g: b, r: .9, vx: (this.x - p.x) / d, vy: (H + this.y - p.y) / d, vz: 34 }); son(300, .16, .12, 'square'); } }
        else { p.z += (o.vz || V * (o.type === 'comete' ? .9 : 1.5)) * dt; if (o.vx) p.x += o.vx * dt; if (o.vy) p.y += o.vy * dt; }
        var dd = hyp(p.x - this.x, p.y - H - this.y); if (o.type === 'etoile') { if (abs(p.z) < 3.5 && dd < 3.6) { this.et++; O.son('pickup', { pitch: 1 + (this.et % 8) * .06 }); O.eclat(p.x, p.y, p.z, [0xffd34d, 0xffffff], 12); this.casser(O, o, i); continue; } }
        else if (abs(p.z) < o.r + 1 && dd < o.r + 1.3) { this.touche(O); if (!rob) { O.eclat(p.x, p.y, p.z - 2, [0xffb04a, 0x8a7460], 26); this.casser(O, o, i); continue; } }
        if (p.z > 24) this.casser(O, o, i);
      }
      for (i = this.tirs.length - 1; i >= 0; i--) {
        var t = this.tirs[i], q = t.m.position; q.z -= 170 * dt; if (t.c && this.obs.indexOf(t.c) >= 0) { q.x += (t.c.g.position.x - q.x) * min(1, dt * 9); q.y += (t.c.g.position.y - q.y) * min(1, dt * 9); } var fini = q.z < -300;
        for (var j = this.obs.length - 1; j >= 0 && !fini; j--) { o = this.obs[j]; if (!o.pv) continue; p = o.g.position; if (q.z < p.z + o.r && q.z > p.z - o.r - 170 * dt - 2 && hyp(q.x - p.x, q.y - p.y) < o.r + .8) { fini = true; o.pv--; O.eclat(q.x, q.y, p.z + o.r, [0x9dff8a, 0xffffff], 4); if (o.pv <= 0) { this.boum(O, p, o.type === 'robot' ? 0xff5a7a : 0xffb04a); O.son('explode', { vol: .35, pitch: 1.3 }); if (o.type === 'robot') this.et += 2; this.casser(O, o, j); } } }
        if (fini) { this.G.remove(t.m); this.tirs.splice(i, 1); }
      }
      O.bandeau('🛡️ ' + '█'.repeat(this.bou) + '░'.repeat(REG.BOUCLIER - this.bou) + ' · ⭐ ' + this.et); if (this.T >= REG.DUREE) this.arrivee(O);
    },
    arrivee: function (O) {
      O.game.vehicles.exit(true); O.tp(.5, H, 42, 0); radio(''); var m = this, f = E().film, mo = this.v.model, L = this.lune, x0 = this.x, y0 = this.y; this.arr = 1; O.bandeau(''); this.obs.forEach(function (o) { m.G.remove(o.g); }); this.obs = []; this.tirs.forEach(function (t) { m.G.remove(t.m); }); this.tirs = [];
      E().cinema(O, [{ d: 4.5, txt: 'La voilà... Elle est immense. Et elle est toute grignotée !', debut: function () { E().outils.gronde(.4); }, cam: function (k, cam) { f.vers(cam, x0 + 9 - k * 5, H + y0 + 3 + k * 3, 12 + k * 8, 0, H, -90, 62); }, maj: function (k) { m.x = x0 * (1 - k); m.y = y0 * (1 - k); mo.position.z = -k * k * 120; mo.scale.setScalar(1); L.position.set(6 * (1 - k), H, -360 + 120 * k); } }],
        function () { E().outils.gronde(0); var prem = !m.s.fait; m.s.fait = 1; if (prem && window.MCArgent) window.MCArgent.gagner(REG.PIECES + m.et * REG.PAR_ETOILE, 'quete'); var n = m.et; MM.aller('lune', { texte: '⭐ ' + n + ' étoiles attrapées ! Alunissage en cours...' }); });
    }
  });
  E().vol = { REG: REG, get M() { return M; } };
})();
