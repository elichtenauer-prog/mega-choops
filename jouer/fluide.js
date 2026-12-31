/* MEGA CHOOPS - mouvements réguliers, sur ordinateur, tablette et téléphone.
   Le jeu calcule toujours 60 fois par seconde. Quand l'écran n'affiche pas exactement 60 images
   par seconde (appareil un peu lent, écran 75, 120 ou 144 Hz), une image pouvait avancer de zéro,
   un ou deux calculs : le décor tremblait. Ici, chaque image montre la position exacte entre
   deux calculs. Les règles du jeu ne changent pas : les vraies positions sont remises après le dessin.
   Branché par outils/brancher-fluide.py. Ne touche pas à la sauvegarde. */
(function () {
  'use strict';
  var PAS = 1 / 60, TOURS = document.documentElement.classList.contains('touch') ? 3 : 5;   // calculs rattrapés par image, au plus
  var SAUT = 3;       // au-delà (m par calcul), c'est une téléportation : pas de glissement
  var PRES = 110;     // plus loin (m), le tremblement ne se voit pas
  var VECTEURS = ['pos', 'vel', 'dir', 'pivot', 'forward'], ANGLES = ['yaw', 'pitch', 'roll', 'aimYaw', 'aimPitch', 'turretYaw'];

  window.MCFluide = function (g, K) {
    var S = g.scene, P = g.player, cam = g.camera, I = K.I;
    var avant = new WeakMap(), groupes = [], vus = 0;
    var acteurs = [], poses = [];

    /* ---------- où était chaque chose au calcul précédent ---------- */
    function fixe(o) {
      return o === cam || o.isLight || o.isPoints || o.isInstancedMesh || o === g.sky || o === g.clouds || o === g.sun.target || !o.matrixAutoUpdate;
    }
    function origine(o) {
      var p = o.position, r = o.rotation, e = o.scale;
      return o.isGroup && !p.x && !p.y && !p.z && !r.x && !r.y && !r.z && e.x === 1 && e.y === 1 && e.z === 1;
    }
    function noter(liste) {
      for (var i = 0; i < liste.length; i++) {
        var o = liste[i];
        if (!o.visible || fixe(o)) continue;
        if (origine(o) && o.children.length) { groupes.push(o); continue; }
        var a = avant.get(o), p = o.position, r = o.rotation;
        if (!a) avant.set(o, a = { x: 0, y: 0, z: 0, a: 0, b: 0, c: 0, n: 0 });
        a.x = p.x; a.y = p.y; a.z = p.z; a.a = r.x; a.b = r.y; a.c = r.z; a.n = vus;
      }
    }
    function noterActeur(o) {
      if (!o) return;
      var a = { o: o, v: {}, n: {} };
      VECTEURS.forEach(function (k) { if (Object.prototype.hasOwnProperty.call(o, k) && o[k] && o[k].isVector3) a.v[k] = o[k].clone(); });
      ANGLES.forEach(function (k) { if (Object.prototype.hasOwnProperty.call(o, k) && typeof o[k] === 'number') a.n[k] = o[k]; });
      acteurs.push(a);
    }
    function photographier() {
      vus++; groupes.length = 0; acteurs.length = 0;
      noter(S.children);
      for (var i = 0; i < groupes.length; i++) noter(groupes[i].children);
      noterActeur(P); noterActeur(P.vehicle);
    }

    /* ---------- position entre les deux derniers calculs ---------- */
    function angle(a, b, k) { // du plus court côté, sauf demi-tour brusque
      var d = b - a;
      if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
      return Math.abs(d) > 0.6 ? b : b - d * (1 - k);
    }
    function glisser(liste, k) {
      for (var i = 0; i < liste.length; i++) {
        var o = liste[i], a = avant.get(o);
        if (!a || a.n !== vus || !o.visible) continue;
        var p = o.position, r = o.rotation, dx = p.x - a.x, dy = p.y - a.y, dz = p.z - a.z, d = dx * dx + dy * dy + dz * dz;
        var tourne = r.x !== a.a || r.y !== a.b || r.z !== a.c;
        if (!d && !tourne || d > SAUT * SAUT || p.distanceToSquared(cam.position) > PRES * PRES) continue;
        poses.push(o, p.x, p.y, p.z, r.x, r.y, r.z, tourne);
        p.set(p.x - dx * (1 - k), p.y - dy * (1 - k), p.z - dz * (1 - k));
        if (tourne) r.set(angle(a.a, r.x, k), angle(a.b, r.y, k), angle(a.c, r.z, k));
      }
    }
    function remettre() {
      for (var i = 0; i < poses.length; i += 8) {
        poses[i].position.set(poses[i + 1], poses[i + 2], poses[i + 3]);
        if (poses[i + 7]) poses[i].rotation.set(poses[i + 4], poses[i + 5], poses[i + 6]);
      }
      poses.length = 0;
    }
    function dessinerEntre(dt, k) {
      var remis = [], monture = P.vehicle;
      acteurs.forEach(function (a) {
        if (a.o !== P && a.o !== monture) return;
        var saute = a.v.pos && a.v.pos.distanceToSquared(a.o.pos) > SAUT * SAUT;
        if (saute) return;
        for (var c in a.v) { var v = a.o[c]; remis.push([v, v.x, v.y, v.z]); v.lerpVectors(a.v[c], v, k); }
        for (c in a.n) { remis.push([a.o, c, a.o[c]]); a.o[c] = angle(a.n[c], a.o[c], k); }
      });
      glisser(S.children, k);
      for (var i = 0; i < groupes.length; i++) glisser(groupes[i].children, k);
      try { g.render(dt); } finally {
        remettre();
        remis.forEach(function (x) { if (x.length === 4) x[0].set(x[1], x[2], x[3]); else x[0][x[1]] = x[2]; });
      }
    }

    /* ---------- rythme de l'écran ----------
       Le chronomètre du navigateur tremble un peu : sur un écran 60 Hz, une image pouvait sauter
       un calcul et la suivante en faire deux. On reconnaît le rythme et on s'y tient. */
    var temps = [], rythme = 0;
    function regulier(dt) {
      temps.push(dt); if (temps.length > 40) temps.shift();
      if (temps.length === 40 && !(vusImages++ % 20)) {
        var t = temps.slice().sort(function (a, b) { return a - b; }), m = t[20];
        var ancien = rythme;
        rythme = 0;
        [60, 120, 30].forEach(function (hz) { if (Math.abs(m * hz - 1) < 0.05 && t[5] * hz > 0.8 && t[34] * hz < 1.2) rythme = 1 / hz; });
        if (rythme && rythme !== ancien) g.acc = 0;
      }
      return rythme ? Math.max(1, Math.round(dt / rythme)) * rythme : dt;
    }
    var vusImages = 0, demi = false, retard = 0;

    // écran 120 ou 144 Hz : le jeu calcule 60 fois par seconde, dessiner plus souvent fait forcer la carte graphique et rend le rythme inégal
    var appels = [], dernierAppel = 0, rapide = false, dessine = 0;
    function trop(t) {
      if (dernierAppel) { appels.push(t - dernierAppel); if (appels.length > 60) appels.shift(); }
      dernierAppel = t;
      if (appels.length === 60 && !(vusAppels++ % 60)) { var o = appels.slice().sort(function (a, b) { return a - b; }); rapide = o[20] < 11; }
      if (rapide && t - dessine < 13.2) return true;
      dessine = t; return false;
    }
    var vusAppels = 0;

    g.frame = function () {
      var t = performance.now(); if (trop(t)) return;
      var brut = Math.min(0.1, (t - this.last) / 1000), n = 0;
      this.last = t;
      if (this.frozen) return;
      // en pause rien ne bouge : une image sur deux suffit, l'appareil chauffe moins
      if (I.mode === 'paused') {
        demi = !demi;
        if (demi) { retard = brut; return; }
        brut = Math.min(0.1, brut + retard); retard = 0;
      } else { demi = false; retard = 0; }
      var duree = I.mode === 'paused' ? brut : regulier(brut);   // peut remettre this.acc à zéro
      this.acc += duree;
      var cale = rythme > PAS - 1e-6;   // un calcul par image (ou deux) : tout tombe juste
      while (this.acc >= PAS - 1e-6 && n < TOURS) {
        if (cale) { vus++; acteurs.length = groupes.length = 0; } else photographier();
        this.step(PAS); this.acc = Math.max(0, this.acc - PAS); n++;
      }
      if (n === TOURS) this.acc = 0;
      if (!this.testMode && I.mode !== 'paused') this.adaptRes(brut);
      var k = Math.min(1, this.acc / PAS + (rythme && !cale ? 0.5 : 0));   // à 120 Hz : un demi-pas, puis le pas entier
      // les véhicules se placent eux-mêmes entre deux calculs, d'après this.acc : on leur donne le même instant
      var acc = this.acc;
      if (cale) k = 1;
      this.acc = k * PAS;
      try {
        if (I.mode !== 'playing' || k > 0.98) this.render(brut);
        else dessinerEntre(brut, k);
      } finally { this.acc = acc; }
    };
    g.fluide = { get rythme() { return rythme; } };
  };
})();
