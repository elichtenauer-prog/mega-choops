/* MEGA CHOOPS - sons et musiques retravaillés.
   Le jeu fabrique tous ses sons lui-même (aucun fichier audio). Ce fichier garde les mêmes sons et les mêmes mélodies,
   et les refait plus propres : du claquant et du relief (avant : presque tout dans le très grave, inaudible sur un
   téléphone), de la stéréo, de vrais timbres d'instruments, et un mixage où la musique s'efface derrière l'action.
   Branché par outils/brancher-sons.py. Retirer la ligne <script src="sons.js"> suffit pour revenir aux anciens sons.
   Tout ce qui se règle à l'oreille est dans REGLAGES, NOUVEAUX et MUSIQUE. */
(function () {
  'use strict';

  // ---------- réglages de mixage ----------
  var MIX = { sortie: 0.9, musique: 1, bruits: 1 };
  // vol = volume, rev = réverbe de 0 à 3, v = nombre de variantes ; ce qui n'est pas écrit garde la valeur du jeu
  var REGLAGES = {
    click: { vol: 0.24 }, tick: { vol: 0.25 }, zoom: { vol: 0.28 }, unzoom: { vol: 0.28 }, thunder: { vol: 0.75 }, dig: { vol: 0.32 }, swing: { vol: 0.34 }, villager: { vol: 0.44 },
    soldier: { vol: 0.36 }, key: { vol: 0.5 }, coin: { vol: 0.38 }, ice: { vol: 0.5 }, yip: { vol: 0.42 }, roar: { vol: 0.64 }, hit: { vol: 0.7 }, door: { vol: 0.95 }, enter: { vol: 0.58 },
    shot_pistol: { vol: 0.75 }, shot_iron: { vol: 0.7 }, shot_rifle: { vol: 0.72 }, shot_smg: { vol: 0.54 }, shot_gatling: { vol: 0.88 }, shot_minigun: { vol: 0.54 }, shot_shotgun: { vol: 0.94 },
    shot_sand: { vol: 0.78 }, shot_sniper: { vol: 0.92 }, shot_rocket: { vol: 0.85 }, shot_fire: { vol: 0.66 }, shot_plane: { vol: 0.52 }, shot_default: { vol: 0.58 }, turret: { vol: 0.48 }, cannon: { vol: 0.98 }
  };
  // sons qui n'existaient pas : le klaxon était demandé par le jeu mais muet, les rechargements étaient un simple souffle
  var NOUVEAUX = {
    horn: { v: 2, vol: 0.36, rev: 1, poly: 2, jit: 0.02 },
    rech_metal0: { v: 2, vol: 0.4, rev: 0, poly: 2, jit: 0.03 }, rech_metal1: { v: 2, vol: 0.42, rev: 0, poly: 2, jit: 0.03 }, rech_metal2: { v: 2, vol: 0.46, rev: 1, poly: 2, jit: 0.03 },
    rech_lourd0: { v: 2, vol: 0.46, rev: 0, poly: 2, jit: 0.03 }, rech_lourd1: { v: 2, vol: 0.5, rev: 0, poly: 2, jit: 0.03 }, rech_lourd2: { v: 2, vol: 0.55, rev: 1, poly: 2, jit: 0.03 },
    rech_magie0: { v: 1, vol: 0.3, rev: 2, poly: 2, jit: 0 }, rech_magie1: { v: 1, vol: 0.32, rev: 2, poly: 2, jit: 0 }, rech_magie2: { v: 1, vol: 0.36, rev: 2, poly: 2, jit: 0 }
  };
  // la musique baisse un instant derrière ces sons : [niveau, durée en s]
  var EFFACE = { bigExplode: [0.4, 0.9], explode: [0.62, 0.4], thunder: [0.5, 0.8], cannon: [0.7, 0.25], slam: [0.7, 0.25], roar: [0.6, 0.9], victory: [0.3, 2.1], armor: [0.4, 1.8], weapon: [0.5, 0.9], portal: [0.55, 1.2], wave: [0.45, 1.6], door: [0.6, 1.8], key: [0.55, 0.9], chest: [0.6, 0.9], alarm: [0.65, 1.2] };
  // équilibre des étages de la musique par rapport au jeu d'origine
  var POIDS = { chords: 0.66, chords2: 0.72, bass: 0.68, arp: 0.9, harm: 0.7, lead: 0.95, drums: 1.05 };
  // par thème : vol = volume, double = instrument qui épaissit le refrain, echo / large = écho et largeur stéréo
  var MUSIQUE = {
    menu: { double: 'strings', echo: 0.12 }, depart: { double: 'epiano', echo: 0.2 }, foret: { double: 'harp', echo: 0.18 }, glace: { vol: 1.05, double: 'strings', echo: 0.3 },
    volcan: { double: 'strings', echo: 0.1 }, etoile: { vol: 1.1, double: 'epiano', echo: 0.32 }, maitre: { double: 'strings', echo: 0.14 }, ville: { vol: 1.15, double: 'pluck', echo: 0.2 },
    nuit: { vol: 1.2, double: 'strings', echo: 0.28 }, neant: { vol: 1.15, echo: 0.35 }, boss: { vol: 1.1, double: 'strings', echo: 0.08 }, megaboss: { double: 'strings', echo: 0.08 },
    palais: { vol: 0.95, double: 'strings', echo: 0.22 }, defense: { double: 'lead', echo: 0.1 }, base: { double: 'strings', echo: 0.1 }, secret: { vol: 1.1, double: 'flute', echo: 0.32 }
  };

  // ---------- atelier : ce code tourne dans le fil séparé du jeu, avec ses outils de synthèse ----------
  function atelier(T) {
    var SR = T.SR, buf = T.buf, noise = T.noise, tone = T.tone, click = T.click, partial = T.partial, bell = T.bell, crackle = T.crackle,
      ks = T.ks, synth = T.synth, hp = T.hp, lp = T.lp, fadeOut = T.fadeOut, BQ = T.BQ, looped = T.looped, S = T.SFX, I = T.INSTR, D = T.DRUMS, TAU = Math.PI * 2;
    var midi = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };

    // ----- outils de finition -----
    function copie(o) { var c = new Float32Array(o.length); c.set(o); return c; }
    function ajoute(o, b, g, at) { var s = Math.floor((at || 0) * SR); for (var i = 0; i < b.length && i + s < o.length; i++) o[i + s] += b[i] * g; return o; }
    function allonge(o, sec) { var c = buf(Math.max(sec, o.length / SR)); c.set(o); return c; }
    // allège le grave sous f (g = ce qu'on en garde)
    function allege(o, f, g) { var b = new BQ('hp', f, 0.6); for (var i = 0; i < o.length; i++) o[i] = o[i] * g + b.p(o[i]) * (1 - g); return o; }
    // relève une zone de fréquences
    function releve(o, f, q, g) { var b = new BQ('bp', f, q); for (var i = 0; i < o.length; i++) o[i] += b.p(o[i]) * g; return o; }
    // grain chaud : harmoniques du grave, pour qu'on entende le « boum » même sur un petit haut-parleur
    function chaleur(o, drive, f, q, g) { var b = new BQ('bp', f, q), l = new BQ('lp', f * 3.5, 0.7); for (var i = 0; i < o.length; i++) { var x = o[i] * drive; o[i] += l.p(b.p(Math.tanh(x + 0.35 * x * x))) * g; } return o; }
    function crete(o) { var m = 1e-9; for (var i = 0; i < o.length; i++) { var a = Math.abs(o[i]); if (a > m) m = a; } return m; }
    // finition stéréo : centre + côtés, saturation douce, même niveau des deux côtés
    function fin(c, g, d, drive, peak) {
      var L = c, R = null, i, m, k;
      if (g) { L = copie(c); R = copie(c); for (i = 0; i < c.length; i++) { L[i] += g[i] || 0; R[i] += d[i] || 0; } }
      var v = R ? [L, R] : [L];
      v.forEach(function (o) { hp(o, 38); });
      m = Math.max(crete(L), R ? crete(R) : 0); k = Math.tanh(drive);
      v.forEach(function (o) { for (var j = 0; j < o.length; j++) o[j] = drive > 1 ? Math.tanh(o[j] / m * drive) / k : o[j] / m; fadeOut(o, 0.03); });
      m = (peak || 0.95) / Math.max(crete(L), R ? crete(R) : 0);
      v.forEach(function (o) { for (var j = 0; j < o.length; j++) o[j] *= m; });
      return R ? v : L;
    }
    function cotes(sec, f) { var g = buf(sec), d = buf(sec); f(g); f(d); return [g, d]; }
    function cloche(o, at, f, amp, tau) { bell(o, { at: at, f: f, amp: amp, tau: tau, parts: [[1, 1, 1], [1.003, 0.35, 0.9], [2, 0.16, 0.5], [3.01, 0.1, 0.32], [4.2, 0.12, 0.22], [9.8, 0.03, 0.08]] }); }
    // paillettes réparties à gauche et à droite
    function paillettes(g, d, r, at, n, duree, amp, fa, fb) { for (var i = 0; i < n; i++) { var p = r(), t = at + r() * duree, f = (fa || 3000) + r() * ((fb || 7500) - (fa || 3000)), a = amp * (0.4 + 0.6 * r()); partial(g, { at: t, f: f, amp: a * p, tau: 0.07, atk: 0.001 }); partial(d, { at: t + 0.0004 * (r() - 0.5) + 0.0002, f: f, amp: a * (1 - p), tau: 0.07, atk: 0.001 }); } }
    function metal(o, at, f, amp, tau) { bell(o, { at: at, f: f, amp: amp, tau: tau, atk: 0.0004, parts: [[1, 1, 1], [1.47, 0.7, 0.8], [2.09, 0.5, 0.6], [2.56, 0.35, 0.45], [3.9, 0.2, 0.3]] }); }
    // renvoi court sur les murs, différent à gauche et à droite
    function rebonds(c, g, d, amp) { [[0.031, 0.5, 0.2], [0.047, 0.22, 0.42], [0.071, 0.3, 0.12], [0.093, 0.1, 0.26]].forEach(function (e) { ajoute(g, c, amp * e[1], e[0]); ajoute(d, c, amp * e[2], e[0]); }); lp(g, 3200); lp(d, 3200); }

    // refait un son à partir de l'original : même dessin, plus des couches
    function refaire(nom, f) { var avant = S[nom].gen; S[nom].gen = function (r) { return f(avant(r), r); }; }

    // ----- armes : corps + claque + mécanique + queue stéréo -----
    function arme(nom, p) {
      refaire(nom, function (b, r) {
        var sec = Math.max(b.length / SR, p.sec || 0), c = allonge(b, sec);
        allege(c, p.f || 210, (p.grave == null ? 0.42 : p.grave) * 0.8);
        chaleur(c, 2.2, p.corps || 420, 0.8, (p.mid == null ? 0.7 : p.mid) * 1.5);
        // claque : deux couches de bruit très courtes, c'est ce qui donne l'impact
        noise(c, r, { dur: 0.09, amp: p.claque * 2, type: 'bp', f0: p.cf || 2300, f1: (p.cf || 2300) * 0.6, glide: 0.03, q: 0.8, atk: 0.0003, tau: p.ct || 0.013 });
        noise(c, r, { dur: 0.03, amp: p.claque * 0.55, type: 'hp', f0: 5200, atk: 0.0002, tau: 0.004 });
        tone(c, { dur: 0.1, f0: (p.corps || 420) * 2.1, f1: p.corps || 420, ptau: 0.012, tau: 0.03, amp: p.claque * 0.75, atk: 0.0006 });
        if (p.meca) { metal(c, p.mt || 0.045, p.mf || 2100, p.meca, 0.018); noise(c, r, { at: p.mt || 0.045, dur: 0.03, amp: p.meca * 0.8, type: 'bp', f0: (p.mf || 2100) * 1.3, q: 2, tau: 0.006 }); }
        if (p.plus) p.plus(c, r);
        if (!p.queue) return fin(c, null, null, p.drive || 1.5);
        var q = cotes(sec, function (o) { noise(o, r, { at: 0.012, dur: sec - 0.03, amp: p.queue, type: 'bp', f0: p.qf || 1300, f1: (p.qf || 1300) * 0.35, glide: sec * 0.6, q: 0.6, atk: 0.008, tau: p.qt || 0.1 }); });
        return fin(c, q[0], q[1], p.drive || 1.5);
      });
    }
    arme('shot_pistol', { claque: 0.9, meca: 0.16, queue: 0.2, qt: 0.09 });
    arme('shot_default', { claque: 0.8, meca: 0.12, queue: 0.14, qt: 0.08 });
    arme('shot_iron', { claque: 0.85, cf: 2700, meca: 0.24, mf: 1750, queue: 0.2, plus: function (c) { metal(c, 0.002, 1320, 0.16, 0.09); } });
    arme('shot_rifle', { claque: 1.05, cf: 2700, corps: 480, meca: 0.2, mf: 2500, queue: 0.26, qf: 1600, qt: 0.13 });
    arme('shot_smg', { claque: 0.85, cf: 2900, corps: 520, meca: 0.2, mt: 0.03, mf: 2700, drive: 1.4 });
    arme('shot_gatling', { f: 150, grave: 0.55, claque: 0.95, cf: 1900, corps: 330, mid: 0.9, meca: 0.14, mt: 0.035, mf: 1700, drive: 1.7 });
    arme('shot_minigun', { claque: 0.75, cf: 2400, corps: 450, meca: 0.16, mt: 0.028, drive: 1.4 });
    arme('shot_plane', { claque: 0.65, cf: 2000, corps: 400, drive: 1.4 });
    arme('shot_shotgun', { f: 160, grave: 0.55, claque: 1.2, cf: 1700, ct: 0.024, corps: 340, mid: 0.9, queue: 0.42, qf: 1000, qt: 0.24, drive: 1.8 });
    arme('shot_sand', { f: 160, grave: 0.5, claque: 0.95, cf: 1900, ct: 0.03, corps: 330, queue: 0.4, qf: 2600, qt: 0.17, plus: function (c, r) { crackle(c, r, { at: 0.02, dur: 0.5, rate: 90, amp: 0.24, fmin: 2200, fmax: 6500, q: 2, tau: 0.25, each: 0.004 }); } });
    arme('shot_sniper', { f: 170, grave: 0.5, claque: 1.25, cf: 2600, ct: 0.016, corps: 420, meca: 0.14, mt: 0.6, mf: 1900, queue: 0.36, qf: 1500, qt: 0.4, drive: 1.6 });
    arme('shot_rocket', { grave: 0.6, claque: 0.5, cf: 1300, ct: 0.03, corps: 300, queue: 0.4, qf: 900, qt: 0.35, plus: function (c, r) { noise(c, r, { at: 0.03, dur: 0.9, amp: 0.45, type: 'bp', f0: 350, f1: 1400, glide: 0.5, q: 1.6, atk: 0.05, hold: 0.1, tau: 0.25 }); } });
    arme('shot_fire', { f: 170, grave: 0.45, claque: 0.45, cf: 1200, ct: 0.04, corps: 360, queue: 0.42, qf: 1500, qt: 0.2, plus: function (c, r) { crackle(c, r, { at: 0.03, dur: 0.5, rate: 70, amp: 0.3, fmin: 1200, fmax: 4200, q: 2.5, tau: 0.25, each: 0.007 }); } });
    arme('turret', { claque: 0.6, cf: 2500, corps: 560, meca: 0.24, mf: 2300, mt: 0.04 });
    arme('cannon', { f: 130, grave: 0.6, claque: 0.8, cf: 1100, ct: 0.04, corps: 240, mid: 1.1, queue: 0.5, qf: 700, qt: 0.4, drive: 2 });
    refaire('shot_star', function (b, r) {
      var c = allonge(b, 0.42), g = buf(0.42), d = buf(0.42);
      tone(c, { dur: 0.3, f0: 1250, f1: 420, ptau: 0.04, tau: 0.06, amp: 0.45, wave: 'tri' });
      noise(c, r, { dur: 0.05, amp: 0.3, type: 'bp', f0: 3200, q: 1, tau: 0.008 });
      cloche(c, 0.02, 1760, 0.12, 0.12); paillettes(g, d, r, 0.03, 7, 0.22, 0.2, 3200, 7000);
      return fin(c, g, d, 1.3);
    });
    refaire('shot_ice', function (b, r) {
      var c = allonge(b, 0.6), g = buf(0.6), d = buf(0.6);
      tone(c, { dur: 0.16, f0: 700, f1: 240, ptau: 0.02, tau: 0.035, amp: 0.55 });
      [g, d].forEach(function (o) { crackle(o, r, { at: 0.02, dur: 0.35, rate: 45, amp: 0.28, fmin: 3000, fmax: 7500, q: 5, tau: 0.18, each: 0.004 }); });
      paillettes(g, d, r, 0.02, 6, 0.3, 0.12, 2800, 6000);
      return fin(c, g, d, 1.3);
    });
    refaire('enemyShot', function (b, r) {
      var c = copie(b);
      tone(c, { dur: 0.3, f0: 180, f1: 520, ptau: 0.07, tau: 0.12, amp: 0.4, wave: 'tri' });
      noise(c, r, { dur: 0.3, amp: 0.3, type: 'bp', f0: 700, f1: 2600, glide: 0.12, q: 2, atk: 0.005, tau: 0.07 });
      noise(c, r, { dur: 0.02, amp: 0.4, type: 'bp', f0: 1800, q: 1, tau: 0.004 });
      return fin(c, null, null, 1.3);
    });

    // ----- explosions et gros chocs -----
    function boum(nom, p) {
      refaire(nom, function (b, r) {
        var sec = b.length / SR, c = copie(b);
        allege(c, p.f, p.grave * 0.75); chaleur(c, 2.5, p.corps, 0.7, 1.6); chaleur(c, 2, p.corps * 2.4, 0.7, 0.6);
        noise(c, r, { dur: 0.12, amp: p.claque * 1.6, type: 'bp', f0: 2400, f1: 900, glide: 0.05, q: 0.6, atk: 0.0004, tau: 0.022 });
        noise(c, r, { dur: sec * 0.7, amp: p.souffle * 1.9, type: 'bp', f0: 1100, f1: 260, glide: sec * 0.45, q: 0.6, atk: 0.003, hold: 0.03, tau: sec * 0.1 });
        var q = cotes(sec, function (o) {
          noise(o, r, { at: 0.02, dur: sec - 0.05, amp: p.souffle * 0.6, type: 'lp', f0: 2600, f1: 260, glide: sec * 0.5, atk: 0.02, tau: sec * 0.16 });
          crackle(o, r, { at: 0.06, dur: sec * 0.65, rate: p.debris, amp: 0.42, fmin: 700, fmax: 5200, q: 2.6, tau: sec * 0.24, each: 0.009 });
        });
        return fin(c, q[0], q[1], p.drive);
      });
    }
    boum('explode', { f: 120, grave: 0.6, corps: 210, claque: 0.9, souffle: 0.6, debris: 32, drive: 2.1 });
    boum('bigExplode', { f: 105, grave: 0.62, corps: 170, claque: 1, souffle: 0.75, debris: 34, drive: 2.4 });
    boum('slam', { f: 125, grave: 0.55, corps: 200, claque: 0.6, souffle: 0.45, debris: 24, drive: 1.9 });
    refaire('thunder', function (b, r) {
      var sec = b.length / SR, c = copie(b); allege(c, 130, 0.55); chaleur(c, 2, 240, 0.7, 0.8);
      for (var i = 0; i < 7; i++) noise(c, r, { at: i * 0.028 + r() * 0.02, dur: 0.12, amp: 0.75 * Math.pow(0.8, i), type: 'bp', f0: 1200 + r() * 2600, q: 0.8, atk: 0.0005, tau: 0.018 });
      var q = cotes(sec, function (o) { noise(o, r, { at: 0.1, dur: sec - 0.15, amp: 0.5, type: 'lp', f0: 1500, f1: 300, glide: 1.6, atk: 0.1 + r() * 0.15, hold: 0.2, tau: 0.6 }); });
      return fin(c, q[0], q[1], 1.9);
    });
    refaire('whoosh', function (b, r) {
      var sec = b.length / SR, c = copie(b), q = cotes(sec, function (o) { noise(o, r, { dur: sec, amp: 0.55, type: 'bp', f0: 350, f1: 2200, glide: 0.9, q: 1, atk: 0.1, hold: 0.25, tau: 0.32 }); });
      tone(c, { dur: 1.1, f0: 130, f1: 330, ptau: 0.4, tau: 0.35, amp: 0.25, atk: 0.06, wave: 'tri' });
      return fin(c, q[0], q[1], 1.3);
    });

    // ----- blocs et corps à corps -----
    function bois(o, at, f, amp) { bell(o, { at: at, f: f, amp: amp, tau: 0.045, atk: 0.0006, parts: [[1, 1, 1], [2.42, 0.45, 0.6], [4.1, 0.2, 0.4]] }); }
    refaire('break', function (b, r) {
      var c = allonge(b, 0.5), g = buf(0.5), d = buf(0.5), i, t;
      allege(c, 160, 0.5); bois(c, 0, 330 + r() * 70, 0.55); bois(c, 0.028 + r() * 0.01, 520 + r() * 120, 0.32);
      noise(c, r, { dur: 0.05, amp: 0.6, type: 'bp', f0: 1900, q: 0.8, atk: 0.0004, tau: 0.011 });
      for (i = 0; i < 9; i++) { t = 0.05 + r() * r() * 0.34; bois(r() < 0.5 ? g : d, t, 600 + r() * 1300, 0.26 * Math.exp(-t * 4)); }
      [g, d].forEach(function (o) { crackle(o, r, { at: 0.02, dur: 0.38, rate: 42, amp: 0.36, fmin: 1000, fmax: 5000, q: 2.2, tau: 0.16, each: 0.006 }); });
      return fin(c, g, d, 1.5);
    });
    refaire('dig', function (b, r) { var c = allonge(b, 0.17); bois(c, 0, 420 + r() * 160, 0.5); noise(c, r, { dur: 0.04, amp: 0.3, type: 'bp', f0: 1500 + r() * 500, q: 1.2, atk: 0.0004, tau: 0.008 }); lp(c, 7500); return fin(c, null, null, 1.3); });
    refaire('place', function (b, r) { var c = allonge(b, 0.28); allege(c, 170, 0.6); bois(c, 0, 390, 0.7); bois(c, 0.012, 610, 0.25); noise(c, r, { dur: 0.04, amp: 0.5, type: 'bp', f0: 2300, q: 1, atk: 0.0003, tau: 0.006 }); return fin(c, null, null, 1.4); });
    refaire('swing', function (b, r) { var c = copie(b); noise(c, r, { at: 0.03, dur: 0.2, amp: 0.35, type: 'bp', f0: 500, f1: 1300, glide: 0.08, q: 2, atk: 0.04, tau: 0.045 }); lp(c, 6500); return fin(c, null, null, 1.1, 0.8); });
    refaire('hit', function (b, r) {
      var c = copie(b); allege(c, 190, 0.34); chaleur(c, 2.2, 400, 0.8, 1.1);
      noise(c, r, { dur: 0.08, amp: 1.7, type: 'bp', f0: 1700, f1: 1000, glide: 0.02, q: 0.9, atk: 0.0003, tau: 0.014 });
      tone(c, { dur: 0.12, f0: 780, f1: 260, ptau: 0.014, tau: 0.034, amp: 0.85, atk: 0.0006 });
      return fin(c, null, null, 1.7);
    });
    refaire('chomp', function (b, r) { var c = copie(b); [0, 0.075].forEach(function (t) { bois(c, t, 720, 0.4); noise(c, r, { at: t, dur: 0.05, amp: 0.45, type: 'bp', f0: 2200, q: 1, atk: 0.0004, tau: 0.009 }); }); allege(c, 170, 0.6); return fin(c, null, null, 1.5); });
    refaire('kill', function (b, r) {
      var c = allonge(b, 0.8), g = buf(0.8), d = buf(0.8);
      tone(c, { dur: 0.12, f0: 420, f1: 900, ptau: 0.02, tau: 0.03, amp: 0.5 }); cloche(g, 0.045, 1568, 0.2, 0.3); cloche(d, 0.09, 2349, 0.16, 0.3);
      paillettes(g, d, r, 0.06, 8, 0.35, 0.09); return fin(c, g, d, 1.3);
    });
    refaire('ice', function (b, r) { var sec = 1, c = allonge(b, sec), g = buf(sec), d = buf(sec); tone(c, { dur: 0.12, f0: 900, f1: 380, ptau: 0.02, tau: 0.03, amp: 0.5 }); [g, d].forEach(function (o) { crackle(o, r, { at: 0.02, dur: 0.6, rate: 45, amp: 0.4, fmin: 2200, fmax: 7000, q: 6, tau: 0.25, each: 0.005 }); }); paillettes(g, d, r, 0.04, 9, 0.5, 0.12, 2200, 6000); return fin(c, g, d, 1.3); });

    // ----- personnage, véhicules, voix : on garde la voix, on enlève le côté étouffé -----
    refaire('hurt', function (b) { var c = copie(b); releve(c, 2200, 0.8, 1.6); releve(c, 900, 0.8, 0.4); return fin(c, null, null, 1.3, 0.88); });
    refaire('jump', function (b, r) { var c = allonge(b, 0.2); tone(c, { dur: 0.17, f0: 300, f1: 640, ptau: 0.05, tau: 0.045, amp: 0.3, atk: 0.006 }); noise(c, r, { dur: 0.03, amp: 0.2, type: 'bp', f0: 900, q: 1, tau: 0.008 }); return fin(c, null, null, 1.1, 0.8); });
    refaire('flap', function (b, r) { var c = copie(b), q = cotes(b.length / SR, function (o) { noise(o, r, { at: 0.005 + r() * 0.01, dur: 0.24, amp: 0.4, type: 'bp', f0: 900, f1: 380, glide: 0.1, q: 0.8, atk: 0.02, tau: 0.045 }); }); lp(c, 5200); return fin(c, q[0], q[1], 1.2); });
    refaire('roar', function (b, r) {
      var sec = b.length / SR, c = copie(b), g, i; allege(c, 130, 0.6); g = buf(sec);
      T.voice(g, r, { dur: 1.4, pitch: function (t) { return 62 - 10 * t + 4 * Math.sin(t * 31); }, formants: [[480, 1, 150], [900, 0.8, 180], [1900, 0.5, 260], [3100, 0.25, 400]], atk: 0.08, rel: 0.5, breath: 0.5, jitter: 0.12 });
      for (i = 0; i < g.length; i++) g[i] *= 0.7 + 0.3 * Math.sin(TAU * 27 * i / SR);
      ajoute(c, g, 0.9 / crete(g)); releve(c, 1500, 0.7, 0.5);
      var q = cotes(sec, function (o) { noise(o, r, { dur: sec - 0.05, amp: 0.3, type: 'bp', f0: 1500, f1: 600, q: 0.8, atk: 0.12, hold: 0.4, tau: 0.35 }); });
      return fin(c, q[0], q[1], 1.9);
    });
    ['bark', 'yip', 'whine', 'villager', 'soldier'].forEach(function (n) { refaire(n, function (b) { var c = copie(b); releve(c, n === 'villager' ? 1900 : 2600, 0.7, n === 'villager' ? 2.2 : 0.9); return fin(c, null, null, 1.15, 0.88); }); });
    refaire('bird', function (b) { var c = copie(b); lp(c, 6500); return fin(c, null, null, 1, 0.8); });
    refaire('alarm', function (b) { var c = copie(b); tone(c, { dur: 1.65, fp: function (t) { return 390 + 85 * Math.sin(TAU * 1.25 * t - Math.PI / 2); }, amp: 0.4, atk: 0.05, hold: 1.4, tau: 0.08, wave: 'tri' }); lp(c, 4200); return fin(c, null, null, 1.3, 0.8); });
    ['skid', 'drift'].forEach(function (n) { refaire(n, function (b, r) { var sec = b.length / SR, c = copie(b); lp(c, 4200); noise(c, r, { dur: sec, amp: 0.45, type: 'bp', f0: 1300, f1: 1000, q: 1.2, atk: 0.04, hold: sec * 0.25, tau: sec * 0.3 }); noise(c, r, { dur: sec, amp: 0.3, type: 'bp', f0: 420, q: 1, atk: 0.04, hold: sec * 0.2, tau: sec * 0.3 }); return fin(c, null, null, 1.3, 0.85); }); });
    refaire('enter', function (b, r) { var c = copie(b); allege(c, 180, 0.35); chaleur(c, 2, 340, 0.8, 1.2); noise(c, r, { dur: 0.05, amp: 1.1, type: 'bp', f0: 1500, q: 1, atk: 0.0004, tau: 0.01 }); metal(c, 0.035, 880, 0.14, 0.05); noise(c, r, { at: 0.075, dur: 0.04, amp: 0.3, type: 'bp', f0: 2600, q: 2, tau: 0.007 }); return fin(c, null, null, 1.5); });
    refaire('door', function (b, r) { var sec = b.length / SR, c = copie(b), i; allege(c, 140, 0.45); chaleur(c, 2, 300, 0.8, 1.4); for (i = 0; i < 12; i++) noise(c, r, { at: 0.08 + r() * 1.6, dur: 0.16, amp: 0.3, type: 'bp', f0: 500 + r() * 1300, q: 2.5, atk: 0.006, tau: 0.035 }); noise(c, r, { at: 1.85, dur: 0.15, amp: 0.7, type: 'bp', f0: 1300, q: 0.7, atk: 0.0006, tau: 0.03 }); var g = buf(sec), d = buf(sec); cloche(g, 2, 1319, 0.2, 0.8); cloche(d, 2.05, 1568, 0.2, 0.8); [g, d].forEach(function (o) { noise(o, r, { at: 0.1, dur: sec - 0.2, amp: 0.25, type: 'bp', f0: 600, q: 0.6, atk: 0.2, hold: 1.4, tau: 0.25 }); }); return fin(c, g, d, 1.6); });

    // ----- récompenses : mêmes notes, avec de l'espace, une basse douce et des paillettes -----
    function jingle(nom, f) { refaire(nom, function (b, r) { var sec = b.length / SR + 0.35, c = allonge(b, sec), g = buf(sec), d = buf(sec), drive = f(c, g, d, r, b); return fin(c, g, d, drive || 1.05, 0.9); }); }
    function echo(b, g, d, t, a) { ajoute(g, b, a, t); ajoute(d, b, a * 0.62, t * 2); lp(g, 4200); lp(d, 4200); }
    jingle('pickup', function (c, g, d, r, b) { echo(b, g, d, 0.13, 0.26); [1047, 1319, 1568, 2093].forEach(function (f, i) { bell(c, { at: i * 0.065, f: f / 2, amp: 0.2, tau: 0.16, parts: [[1, 1, 1], [3.93, 0.25, 0.25]] }); }); paillettes(g, d, r, 0.2, 8, 0.4, 0.1); });
    jingle('coin', function (c, g, d, r, b) { echo(b, g, d, 0.1, 0.18); cloche(c, 0.075, 2637, 0.12, 0.14); click(c, r, 0, 0.12); paillettes(g, d, r, 0.09, 4, 0.2, 0.08); });
    jingle('correct', function (c, g, d, r, b) { echo(b, g, d, 0.14, 0.24); [[0, 523], [0.11, 659], [0.11, 784]].forEach(function (n) { bell(c, { at: n[0], f: n[1], amp: 0.22, tau: 0.22, parts: [[1, 1, 1], [3.93, 0.25, 0.25]] }); }); paillettes(g, d, r, 0.16, 8, 0.45, 0.08); });
    jingle('wrong', function (c) { [[0, 220, 207], [0.18, 196, 165]].forEach(function (n) { tone(c, { at: n[0], dur: 0.4, f0: n[1], f1: n[2], ptau: 0.12, atk: 0.012, tau: 0.13, amp: 0.3, wave: 'tri' }); }); bois(c, 0, 440, 0.18); bois(c, 0.18, 330, 0.18); });
    jingle('heal', function (c, g, d, r, b) { echo(b, g, d, 0.12, 0.3); [330, 415, 494].forEach(function (f, i) { synth(i % 2 ? g : d, r, { f: f, dur: 1, amp: 0.1, voices: 2, det: 0.006, atk: 0.15, rel: 0.5, cut: function () { return f * 3; } }); }); paillettes(g, d, r, 0.1, 12, 0.7, 0.1); });
    jingle('weapon', function (c, g, d, r, b) { echo(b, g, d, 0.165, 0.28); [48, 55, 64].forEach(function (m, i) { synth([c, g, d][i], r, { at: 0.02, f: midi(m), dur: 1.5, amp: 0.16, voices: 3, det: 0.006, atk: 0.03, rel: 0.9, cut: function (t) { return midi(m) * (2 + 5 * Math.exp(-t / 0.25)); } }); }); noise(c, r, { dur: 0.1, amp: 0.3, type: 'bp', f0: 1800, q: 0.8, tau: 0.02 }); paillettes(g, d, r, 0.3, 18, 1, 0.12); return 1.2; });
    jingle('portal', function (c, g, d, r, b) { echo(b, g, d, 0.2, 0.3); [g, d].forEach(function (o, i) { noise(o, r, { dur: 2.3, amp: 0.4, type: 'bp', f0: 300, f1: 2600, glide: 1.5, q: 1.4, atk: 0.4 + i * 0.1, hold: 0.3, tau: 0.5 }); synth(o, r, { f: midi(48 + i * 7), dur: 2.4, amp: 0.2, voices: 3, det: 0.009, atk: 0.4, rel: 1.1, cut: function (t) { return 300 + 1400 * Math.min(1, t / 1.3); } }); }); paillettes(g, d, r, 0.3, 22, 1.7, 0.1); return 1.2; });
    jingle('key', function (c, g, d, r, b) { echo(b, g, d, 0.15, 0.28); metal(c, 0, 1900, 0.12, 0.06); [330, 494].forEach(function (f, i) { bell(i ? g : d, { at: 0.05, f: f, amp: 0.22, tau: 0.6 }); }); paillettes(g, d, r, 0.1, 16, 1.1, 0.09); });
    jingle('chest', function (c, g, d, r, b) { bois(c, 0.3, 240, 0.7); noise(c, r, { at: 0.3, dur: 0.06, amp: 0.4, type: 'bp', f0: 1500, q: 1, tau: 0.012 }); [523, 659, 784].forEach(function (f, i) { bell([c, g, d][i], { at: 0.36 + i * 0.03, f: f, amp: 0.25, tau: 0.5, parts: [[1, 1, 1], [2, 0.2, 0.5], [4, 0.15, 0.3]] }); }); paillettes(g, d, r, 0.36, 22, 1.1, 0.12); return 1.2; });
    jingle('armor', function (c, g, d, r) { metal(c, 0.02, 620, 0.35, 0.3); noise(c, r, { at: 0.02, dur: 0.08, amp: 0.5, type: 'bp', f0: 2200, q: 0.8, tau: 0.015 }); allege(c, 130, 0.7); [[g, 57], [d, 64], [g, 69], [d, 72]].forEach(function (n) { synth(n[0], r, { at: 0.15, f: midi(n[1] + 3), dur: 2.4, amp: 0.13, voices: 3, det: 0.008, atk: 0.35, rel: 1, cut: function () { return 2600; } }); }); paillettes(g, d, r, 0.5, 22, 1.6, 0.1); return 1.3; });
    jingle('victory', function (c, g, d, r, b) {
      [72, 72, 72, 76, 79, 76, 79, 84].forEach(function (m, i) { var l = i === 7 ? 1.05 : 0.14; [[g, -5], [d, -8]].forEach(function (v) { synth(v[0], r, { at: i * 0.16, f: midi(m + v[1]), dur: l, amp: 0.13, voices: 3, det: 0.006, atk: 0.018, rel: 0.09, cut: function (t) { return midi(m) * (2 + 4 * Math.exp(-t / 0.15)); } }); }); });
      [0, 0.32, 0.64, 0.96].forEach(function (t) { ajoute(c, D.snareMarch(r), 0.14, t); }); ajoute(c, D.crash(r), 0.35, 1.12); allege(c, 120, 0.6); paillettes(g, d, r, 1.15, 24, 1.1, 0.12); return 1.35;
    });
    jingle('wave', function (c, g, d, r) { [[0, 45, 0.5], [0.55, 52, 1.4]].forEach(function (n) { [[g, 12.06], [d, 11.94], [c, 19]].forEach(function (v, i) { synth(v[0], r, { at: n[0], f: midi(n[1] + v[1]), dur: n[2] + 0.1, amp: i === 2 ? 0.1 : 0.24, voices: 3, det: 0.005, atk: 0.04, rel: 0.14, scoop: 0.04, cut: function (t) { return midi(n[1] + 12) * (1.6 + 5 * (1 - Math.exp(-t / 0.09))); } }); }); ajoute(c, D.taiko(r), 0.7, n[0]); }); return 1.4; });

    // ----- interface -----
    S.click.gen = function (r) { var o = buf(0.07); bois(o, 0, 980, 0.6); noise(o, r, { dur: 0.015, amp: 0.3, type: 'bp', f0: 3400, q: 1.5, atk: 0.0003, tau: 0.003 }); return fin(o, null, null, 1.05); };
    S.tick.gen = function (r) { var o = buf(0.1); bois(o, 0, 1240, 0.55); partial(o, { f: 2480, amp: 0.15, tau: 0.02 }); noise(o, r, { dur: 0.012, amp: 0.2, type: 'bp', f0: 3800, q: 1.5, atk: 0.0003, tau: 0.003 }); return fin(o, null, null, 1); };
    ['zoom', 'unzoom'].forEach(function (n) { refaire(n, function (b, r) { var c = copie(b); lp(c, 5000); metal(c, n === 'zoom' ? 0.2 : 0.15, 1500, 0.14, 0.015); tone(c, { dur: 0.2, f0: n === 'zoom' ? 300 : 620, f1: n === 'zoom' ? 620 : 300, ptau: 0.07, tau: 0.07, amp: 0.16, atk: 0.01 }); return fin(c, null, null, 1.1); }); });
    refaire('fuse', function (b, r) { var c = copie(b); lp(c, 7000); tone(c, { dur: 0.08, f0: 950, tau: 0.018, amp: 0.4 }); return fin(c, null, null, 1.1); });

    // ----- nouveaux : klaxon et rechargements -----
    S.horn = { gen: function (r) {
      var o = buf(0.62), at, i;
      for (i = 0; i < 2; i++) { at = i * 0.17; [392, 494].forEach(function (f) { synth(o, r, { at: at, f: f, dur: i ? 0.38 : 0.11, amp: 0.4, shape: 'square', voices: 2, det: 0.004, atk: 0.008, rel: 0.04, scoop: 0.05, form: [[620, 1, 200], [1500, 0.8, 300], [2700, 0.35, 400]] }); }); }
      return fin(o, null, null, 1.4, 0.85);
    } };
    function mecanique(f, lourd, moment) {
      return function (r) {
        var o = buf(0.26), k = lourd ? 1.5 : 1, at2 = moment === 2 ? 0.075 : 0.05;
        // moment 0 : le chargeur glisse dehors ; 1 : il s'enclenche ; 2 : la culasse claque
        if (moment === 0) noise(o, r, { dur: 0.09, amp: 0.4, type: 'bp', f0: f * 1.6, f1: f * 0.8, glide: 0.07, q: 1.6, atk: 0.02, tau: 0.03 });
        [[0, 0.7], [at2, 1]].forEach(function (c, i) {
          var a = c[1] * (moment === 0 ? 0.7 : 1);
          noise(o, r, { at: c[0], dur: 0.04, amp: 0.7 * a, type: 'bp', f0: f * (i ? 1 : 1.5), q: 1.2, atk: 0.0003, tau: 0.007 * k });
          metal(o, c[0], f * 0.8 * (i ? 1 : 1.2), 0.3 * a, 0.02 * k);
          tone(o, { at: c[0], dur: 0.06, f0: lourd ? 300 : 420, f1: lourd ? 150 : 240, ptau: 0.01, tau: 0.014 * k, amp: 0.5 * a, atk: 0.0006 });
        });
        return fin(o, null, null, 1.4);
      };
    }
    [1500, 1900, 2500].forEach(function (f, m) { S['rech_metal' + m] = { gen: mecanique(f, false, m) }; });
    [750, 950, 1350].forEach(function (f, m) { S['rech_lourd' + m] = { gen: mecanique(f, true, m) }; });
    [[659], [880], [1175, 1760]].forEach(function (fs, m) { S['rech_magie' + m] = { gen: function (r) { var g = buf(0.7), d = buf(0.7), c = buf(0.7); fs.forEach(function (f, i) { cloche(c, i * 0.05, f, 0.5, 0.18); tone(c, { at: i * 0.05, dur: 0.25, f0: f * 0.5, f1: f, ptau: 0.04, tau: 0.06, amp: 0.3 }); }); paillettes(g, d, r, 0.03, 6, 0.3, 0.12); return fin(c, g, d, 1); } }; });

    // ----- moteurs : deux secondes au lieu d'une (moins répétitif), plus de médium -----
    function moteur(r, p) { var o = T.engineLoop(r, p), i, n = o.length, c = new Float32Array(n), b = new BQ('bp', p.voix, 0.7), l = new BQ('lp', 4200, 0.7); for (i = 0; i < 2 * n; i++) { var y = l.p(b.p(Math.tanh(o[i % n] * 3))); if (i >= n) c[i - n] = y; } for (i = 0; i < n; i++) o[i] = o[i] * 0.55 + c[i] * 0.75; var m = crete(o); for (i = 0; i < n; i++) o[i] *= 0.88 / m; return o; }
    var BOUCLES = {
      car: function (r) { return moteur(r, { rate: 40, dur: 2, voix: 520, res: [[82, 0.03], [165, 0.035], [330, 0.02], [690, 0.01], [1300, 0.004]], noiseAmt: 0.3, cut: 2200 }); },
      plane: function (r) { return moteur(r, { rate: 28, dur: 2, voix: 430, res: [[80, 0.045], [240, 0.03], [520, 0.014], [980, 0.006]], noiseAmt: 0.25, cut: 1500, uneven: 0.9 }); }
    };

    // ----- instruments -----
    function sec1(o, drive, peak) { hp(o, 28); var m = crete(o), k = Math.tanh(drive), i; for (i = 0; i < o.length; i++) o[i] = drive > 1 ? Math.tanh(o[i] / m * drive) / k : o[i] / m; fadeOut(o, 0.04); m = peak / crete(o); for (i = 0; i < o.length; i++) o[i] *= m; return o; }
    function frappe(nom, sec, peak, drive, f) { I[nom].render = function (h, r) { var o = buf(sec); f(o, h, r); return sec1(o, drive, peak); }; }
    function tenu(nom, sec, L0, peak, f) { I[nom].render = function (h, r) { var o = buf(sec); f(o, h, r, sec + 0.5); hp(o, 28); looped(o, L0, sec - 0.06, h); var m = peak / crete(o); for (var i = 0; i < o.length; i++) o[i] *= m; return o; }; }
    // caisse de résonance (bois) : réchauffe les cordes pincées
    function caisse(o, a) { releve(o, 210, 1.4, 0.5 * a); releve(o, 440, 1.6, 0.35 * a); }
    frappe('pluck', 1.7, 0.7, 1.05, function (o, f, r) { ks(o, r, { f: f, dur: 1.7, t60: 1.3, bright: 0.42 }); ks(o, r, { f: f * 1.0025, dur: 1.7, t60: 1.1, bright: 0.3, amp: 0.5 }); caisse(o, 1); noise(o, r, { dur: 0.02, amp: 0.05, type: 'bp', f0: 2400, q: 1, tau: 0.004 }); });
    frappe('harp', 2.8, 0.7, 1, function (o, f, r) { ks(o, r, { f: f, dur: 2.8, t60: 2.3, bright: 0.32 }); partial(o, { f: f, amp: 0.16, tau: 0.9, atk: 0.003 }); partial(o, { f: f * 2, amp: 0.05, tau: 0.6, atk: 0.003 }); caisse(o, 0.8); });
    frappe('musicbox', 2.2, 0.62, 1, function (o, f, r) { bell(o, { f: f, tau: 0.95, atk: 0.001, parts: [[1, 1, 1], [1.0018, 0.4, 1.1], [2, 0.12, 0.5], [3, 0.3, 0.4], [5.4, 0.16, 0.25], [8.9, 0.07, 0.15]] }); noise(o, r, { dur: 0.01, amp: 0.06, type: 'bp', f0: 4200, q: 2, tau: 0.002 }); });
    frappe('celesta', 2, 0.62, 1, function (o, f, r) { bell(o, { f: f, tau: 0.95, atk: 0.0012, parts: [[1, 1, 1], [1.0015, 0.35, 1.1], [2, 0.2, 0.55], [3, 0.08, 0.35], [4, 0.24, 0.32], [6.8, 0.05, 0.15], [10, 0.05, 0.1]] }); noise(o, r, { dur: 0.012, amp: 0.05, type: 'bp', f0: 2800, q: 1, tau: 0.003 }); });
    frappe('bell', 3, 0.58, 1, function (o, f) { bell(o, { f: f, tau: 1.6, atk: 0.0012, parts: [[0.5, 0.25, 1.3], [1, 1, 1], [1.002, 0.45, 1], [1.19, 0.16, 0.6], [1.5, 0.2, 0.6], [2, 0.36, 0.55], [2.003, 0.15, 0.5], [2.74, 0.2, 0.35], [4.07, 0.12, 0.25], [5.4, 0.1, 0.2]] }); });
    frappe('marimba', 1.1, 0.68, 1.1, function (o, f, r) { bell(o, { f: f, tau: 0.42, atk: 0.0012, parts: [[1, 1, 1], [1.002, 0.25, 1.1], [3.93, 0.34, 0.22], [9.2, 0.1, 0.08]] }); noise(o, r, { dur: 0.02, amp: 0.35, type: 'bp', f0: 1900, q: 0.8, tau: 0.004 }); });
    frappe('epiano', 2.2, 0.62, 1.5, function (o, f, r) { bell(o, { f: f, tau: 1.35, atk: 0.0018, parts: [[1, 1, 1], [1.0012, 0.4, 1.1], [2, 0.34, 0.4], [3, 0.14, 0.3], [4, 0.06, 0.2], [7, 0.07, 0.08], [14.1, 0.05, 0.035]] }); noise(o, r, { dur: 0.015, amp: 0.07, type: 'bp', f0: Math.min(f * 6, 5000), q: 1.5, tau: 0.003 }); });
    frappe('piano', 2.8, 0.7, 1, function (o, f, r) {
      var B = 0.00035, tm = Math.pow(220 / f, 0.35), pos = 0.12;
      [-0.0008, 0, 0.0009].forEach(function (d, c) { for (var n = 1; n <= 12; n++) { var h = n * f * Math.sqrt(1 + B * n * n) * (1 + d); if (h > SR * 0.4) break; var a = Math.pow(n, -0.95) * Math.abs(Math.sin(Math.PI * n * pos)) * 2.4 * (h > 3500 ? 0.45 : 1); partial(o, { f: h, amp: a * 0.72, tau: 0.5 * tm / (1 + 0.35 * (n - 1)), atk: 0.0015 }); if (c !== 1) partial(o, { f: h, amp: a * 0.34, tau: 2.2 * tm / (1 + 0.5 * (n - 1)), atk: 0.002 }); } });
      noise(o, r, { dur: 0.05, type: 'bp', f0: 380, q: 0.8, tau: 0.012, amp: 0.3 }); noise(o, r, { dur: 0.02, type: 'bp', f0: 2300, q: 0.9, tau: 0.004, amp: 0.14 });
    });
    frappe('slap', 1.3, 0.75, 1.7, function (o, f, r) { ks(o, r, { f: f, dur: 1.3, t60: 0.8, bright: 0.85 }); partial(o, { f: f, amp: 0.5, tau: 0.4 }); partial(o, { f: 2 * f, amp: 0.2, tau: 0.2 }); noise(o, r, { dur: 0.012, amp: 0.35, type: 'bp', f0: 2600, q: 0.8, tau: 0.003 }); });
    frappe('arp', 0.8, 0.62, 1.1, function (o, f, r) { synth(o, r, { f: f, dur: 0.8, voices: 3, det: 0.008, q: 1.3, atk: 0.002, sus: 0, dec: 0.22, rel: 0.1, cut: function (t) { return f * (1.4 + 8 * Math.exp(-t / 0.06)); } }); partial(o, { f: f * 2, amp: 0.14, tau: 0.08 }); });
    frappe('bassPluck', 1.5, 0.75, 1.9, function (o, f, r) { synth(o, r, { f: f, dur: 1.5, voices: 2, det: 0.003, sub: 0.4, q: 1.1, atk: 0.003, sus: 0.3, dec: 0.35, rel: 0.12, cut: function (t) { return f * (2.4 + 9 * Math.exp(-t / 0.08)); } }); noise(o, r, { dur: 0.012, amp: 0.12, type: 'bp', f0: 1500, q: 1, tau: 0.003 }); });
    tenu('bassSub', 1.2, 0.5, 0.75, function (o, f, r, d) { synth(o, r, { f: f, dur: d, shape: 'warm', drive: 1.7, atk: 0.008, rel: 0.001 }); });
    tenu('distBass', 1.2, 0.5, 0.7, function (o, f, r, d) { synth(o, r, { f: f, dur: d, voices: 3, det: 0.006, sub: 0.45, q: 0.9, drive: 2.8, atk: 0.003, rel: 0.001, cut: function (t) { return 1300 + 1500 * Math.exp(-t / 0.06); } }); releve(o, 750, 0.8, 0.5); lp(o, 3000); });
    tenu('flute', 1.8, 0.9, 0.6, function (o, f, r, d) { synth(o, r, { f: f, dur: d, shape: 'flute', atk: 0.05, rel: 0.001, vib: 0.0065, vibD: 0.22, scoop: 0.015, cut: function () { return f * 7; } }); noise(o, r, { dur: d, amp: 0.05, type: 'bp', f0: f * 2, q: 1.2, atk: 0.04, hold: d, tau: 1 }); noise(o, r, { dur: 0.09, amp: 0.13, type: 'bp', f0: f * 3, q: 1, atk: 0.008, tau: 0.02 }); for (var i = 0; i < o.length; i++) { var t = i / SR; o[i] *= 1 + 0.09 * Math.min(1, t / 0.6) * Math.sin(TAU * 5.5 * t); } });
    tenu('lead', 1.7, 0.85, 0.55, function (o, f, r, d) { synth(o, r, { f: f, dur: d, voices: 3, det: 0.006, sub: 0.12, q: 0.95, atk: 0.006, rel: 0.001, vib: 0.006, cut: function (t) { return f * (3.4 + 4.5 * Math.exp(-t / 0.09)); } }); releve(o, 1500, 0.8, 0.25); });
    tenu('brass', 1.7, 0.85, 0.55, function (o, f, r, d) { synth(o, r, { f: f, dur: d, voices: 3, det: 0.005, q: 0.8, atk: 0.022, rel: 0.001, scoop: 0.025, vib: 0.0045, vibD: 0.25, cut: function (t) { return f * (1.6 + 6.5 * (1 - Math.exp(-t / 0.045)) - 2.4 * (1 - Math.exp(-t / 0.3))); } }); releve(o, 1250, 1, 0.45); noise(o, r, { dur: 0.05, amp: 0.05, type: 'bp', f0: 1500, q: 1, atk: 0.006, tau: 0.012 }); });
    tenu('strings', 1.9, 0.95, 0.55, function (o, f, r, d) { synth(o, r, { f: f, dur: d, voices: 5, det: 0.008, atk: 0.11, rel: 0.001, vib: 0.0045, vibD: 0.2, vibF: 5.2, cut: function () { return Math.min(f * 8, 6500); } }); releve(o, 480, 1.2, 0.35); releve(o, 2600, 0.9, 0.35); noise(o, r, { dur: d, amp: 0.012, type: 'bp', f0: 3200, q: 0.7, atk: 0.1, hold: d, tau: 1 }); });
    tenu('pad', 2, 1, 0.55, function (o, f, r, d) { synth(o, r, { f: f, dur: d, voices: 5, det: 0.011, atk: 0.35, rel: 0.001, cut: function (t) { return f * (2.6 + 2 * Math.min(1, t / 0.8)); } }); synth(o, r, { f: f * 2, dur: d, amp: 0.14, shape: 'tri', voices: 2, det: 0.006, atk: 0.5, rel: 0.001 }); });
    tenu('choir', 2, 1, 0.55, function (o, f, r, d) { synth(o, r, { f: f, dur: d, voices: 5, det: 0.01, atk: 0.3, rel: 0.001, vib: 0.0065, vibD: 0.25, noiseAmt: 0.03, form: [[640, 1, 110], [1080, 0.62, 130], [2600, 0.3, 200], [3300, 0.16, 260]] }); });

    // ----- batterie -----
    var DR = {
      kick: function (r) { var o = buf(0.45); tone(o, { dur: 0.42, f0: 210, f1: 49, ptau: 0.026, tau: 0.13, amp: 1, atk: 0.0008 }); tone(o, { dur: 0.08, f0: 900, f1: 160, ptau: 0.008, tau: 0.014, amp: 0.45, atk: 0.0004 }); noise(o, r, { dur: 0.012, amp: 0.5, type: 'bp', f0: 3000, q: 0.8, atk: 0.0002, tau: 0.003 }); chaleur(o, 2, 190, 0.8, 0.35); return sec1(o, 1.8, 0.92); },
      snare: function (r) { var o = buf(0.36); [[188, 0.75, 0.055], [332, 0.42, 0.035], [476, 0.2, 0.022]].forEach(function (p) { tone(o, { dur: 0.25, f0: p[0] * 1.25, f1: p[0], ptau: 0.012, tau: p[2], amp: p[1], atk: 0.0005 }); }); noise(o, r, { dur: 0.3, amp: 0.75, type: 'bp', f0: 3100, q: 0.5, atk: 0.0005, tau: 0.07 }); noise(o, r, { dur: 0.02, amp: 0.7, type: 'bp', f0: 1500, q: 0.7, atk: 0.0003, tau: 0.004 }); noise(o, r, { dur: 0.25, amp: 0.42, type: 'hp', f0: 5500, tau: 0.06 }); lp(o, 14000); return sec1(o, 1.7, 0.8); },
      snareMarch: function (r) { var o = buf(0.26); tone(o, { dur: 0.12, f0: 340, f1: 262, ptau: 0.012, tau: 0.035, amp: 0.6 }); noise(o, r, { dur: 0.24, amp: 0.8, type: 'bp', f0: 3800, q: 0.6, atk: 0.0005, tau: 0.05 }); noise(o, r, { dur: 0.2, amp: 0.4, type: 'hp', f0: 6000, tau: 0.045 }); lp(o, 14000); return sec1(o, 1.6, 0.74); },
      clap: function (r) { var o = buf(0.35); [0, 0.009, 0.019, 0.031].forEach(function (t, i) { noise(o, r, { at: t, dur: 0.03, amp: 0.6 + i * 0.12, type: 'bp', f0: 1250 + i * 130, q: 1.1, atk: 0.0004, tau: 0.006 }); }); noise(o, r, { at: 0.031, dur: 0.3, amp: 0.55, type: 'bp', f0: 1700, q: 0.7, tau: 0.075 }); return sec1(o, 1.3, 0.7); },
      tomH: function (r) { var o = buf(0.45); tone(o, { dur: 0.45, f0: 330, f1: 185, ptau: 0.035, tau: 0.15, amp: 1, atk: 0.0008 }); tone(o, { dur: 0.2, f0: 480, f1: 300, ptau: 0.03, tau: 0.06, amp: 0.3 }); noise(o, r, { dur: 0.05, amp: 0.4, type: 'bp', f0: 1700, q: 0.7, tau: 0.01 }); return sec1(o, 1.5, 0.75); },
      tomL: function (r) { var o = buf(0.55); tone(o, { dur: 0.55, f0: 230, f1: 115, ptau: 0.04, tau: 0.2, amp: 1, atk: 0.0008 }); tone(o, { dur: 0.25, f0: 340, f1: 190, ptau: 0.03, tau: 0.08, amp: 0.35 }); noise(o, r, { dur: 0.05, amp: 0.4, type: 'bp', f0: 1300, q: 0.7, tau: 0.012 }); return sec1(o, 1.5, 0.75); },
      taiko: function (r) { var o = buf(1.4); tone(o, { dur: 1.35, f0: 150, f1: 66, ptau: 0.045, tau: 0.35, amp: 1, atk: 0.001 }); tone(o, { dur: 0.5, f0: 260, f1: 148, ptau: 0.04, tau: 0.12, amp: 0.5 }); noise(o, r, { dur: 0.12, amp: 0.55, type: 'bp', f0: 850, q: 0.7, atk: 0.0006, tau: 0.02 }); chaleur(o, 2, 210, 0.7, 0.5); return sec1(o, 1.7, 0.9); },
      shaker: function (r) { var o = buf(0.12); noise(o, r, { dur: 0.05, amp: 0.4, type: 'bp', f0: 5200, q: 1, atk: 0.012, tau: 0.01 }); noise(o, r, { at: 0.02, dur: 0.09, amp: 1, type: 'bp', f0: 6200, q: 1, atk: 0.01, tau: 0.02 }); return sec1(o, 1, 0.32); }
    };
    Object.keys(DR).forEach(function (k) { D[k] = DR[k]; });
    ['hatC', 'hatO', 'crash', 'swell'].forEach(function (k) { var a = D[k]; D[k] = function (r) { var o = a(r), p = crete(o); releve(o, 5200, 0.8, 0.5); lp(o, 15000); p *= k === 'crash' || k === 'swell' ? 1 : 1.25; p /= crete(o); for (var i = 0; i < o.length; i++) o[i] *= p; return o; }; });

    // ----- réverbe : un vrai lieu (premières réflexions, aigus qui s'éteignent plus vite que le grave) -----
    function lieu(sr) {
      var r = T.makeRng(11), n = Math.ceil(sr * 2), ch = [new Float32Array(n), new Float32Array(n)], c, i, l1, l2, x, t, o, pre = Math.floor(0.014 * sr);
      for (c = 0; c < 2; c++) {
        o = ch[c]; l1 = l2 = 0;
        for (i = pre; i < n; i++) { t = (i - pre) / sr; x = r() * 2 - 1; l1 += 0.62 * (x - l1); l2 += 0.11 * (x - l2); o[i] = (l2 * 2.1 * Math.exp(-t / 0.42) + (l1 - l2) * Math.exp(-t / 0.2)) * Math.min(1, t / 0.012) * 0.5 * (t > 1.7 ? Math.max(0, (1.98 - t) / 0.28) : 1); }
        [[0.0113, 0.6], [0.0171, 0.5], [0.0229, 0.42], [0.0313, 0.34], [0.0397, 0.27], [0.0531, 0.2], [0.0677, 0.14]].forEach(function (e) { var k = Math.floor((e[0] * (c ? 1.09 : 1)) * sr); for (var j = 0; j < 5; j++) o[k + j] += e[1] * (r() < 0.5 ? -1 : 1) * [0.3, 0.7, 1, 0.7, 0.3][j] * 0.6; });
      }
      return ch;
    }

    var ancien = T.renderJob;
    return function (j) {
      var r, a, b = null, x;
      if (j.t === 's') { x = S[j.k].gen(T.makeRng(j.seed | 0)); if (Array.isArray(x)) { a = x[0]; b = x[1]; } else a = x; }
      else if (j.t === 'l' && BOUCLES[j.k]) a = BOUCLES[j.k](T.makeRng(j.seed | 0));
      else if (j.t === 'r') { r = lieu(j.sr); a = r[0]; b = r[1]; }
      else return ancien(j);
      return { id: j.id, a: a, b: b, loop: a.loop || null, transfer: [a.buffer].concat(b ? [b.buffer] : []) };
    };
  }

  var code = null, secours = null;
  function source(src) {
    code = src + '\n;renderJob=(' + atelier.toString() + ')({SR:SR,BQ:BQ,buf:buf,noise:noise,tone:tone,click:click,partial:partial,bell:bell,crackle:crackle,voice:voice,ks:ks,synth:synth,hp:hp,lp:lp,fadeOut:fadeOut,looped:looped,makeRng:makeRng,engineLoop:engineLoop,renderJob:renderJob,SFX:SFX,INSTR:INSTR,DRUMS:DRUMS});\n';
    return code;
  }
  // même atelier sur le fil principal, si le fil séparé n'est pas disponible
  function rendu(j) { if (!secours) secours = new Function(code + 'return function(j){return renderJob(j)}')(); return secours(j); }

  // ---------- branchement sur le moteur audio du jeu ----------
  function brancher(au, K) {
    var bf = K.bruitages, armes = K.armes, I = K.I, k, v;
    for (k in NOUVEAUX) bf[k] = NOUVEAUX[k];
    for (k in REGLAGES) if (bf[k]) for (v in REGLAGES[k]) bf[k][v] = REGLAGES[k][v];

    var P = Object.getPrototypeOf(au);

    au.init = function () {
      var neuf = !this.ctx; P.init.call(this);
      if (!neuf || !this.ctx) return;
      var c = this.ctx, comp, lim, doux, i, courbe;
      // sortie : colle légère, puis limiteur, puis arrondi : jamais de grésillement quand tout explose à la fois
      this.master.disconnect();
      comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 2.5; comp.attack.value = 0.012; comp.release.value = 0.22;
      lim = c.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 2; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.09;
      doux = c.createWaveShaper(); courbe = new Float32Array(2049);
      for (i = 0; i < 2049; i++) { var x = i / 1024 - 1, a = Math.abs(x); courbe[i] = (x < 0 ? -1 : 1) * (a < 0.7 ? a : 0.7 + 0.27 * Math.tanh((a - 0.7) / 0.27)); }
      doux.curve = courbe;
      this.master.connect(comp); comp.connect(lim); var sortie = c.createGain(); sortie.gain.value = MIX.sortie; lim.connect(sortie); sortie.connect(doux); doux.connect(c.destination);
      // musique : un creux dans le médium pour laisser passer les bruits, et un volume qui s'efface
      var creux = c.createBiquadFilter(), bas = c.createBiquadFilter(); bas.type = 'highpass'; bas.frequency.value = 36; creux.type = 'peaking'; creux.frequency.value = 2200; creux.Q.value = 0.7; creux.gain.value = -1.5;
      var air = c.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 5000; air.gain.value = 3;
      this.efface = c.createGain(); this.musicGain.disconnect(); this.musicGain.connect(bas); bas.connect(creux); creux.connect(air); air.connect(this.efface); this.efface.gain.value = 1; this.efface.connect(this.master);
      // la réverbe ne reçoit pas le grave : l'espace reste clair, sans bouillie
      var clair = c.createBiquadFilter(); clair.type = 'highpass'; clair.frequency.value = 240; this.revIn.disconnect(); this.revIn.connect(clair); clair.connect(this.conv);
      this.sfxBus.gain.value = MIX.bruits;
    };
    au.musiqueEfface = function (niveau, duree) {
      if (!this.efface) return;
      var t = this.ctx.currentTime, g = this.efface.gain;
      if (t < (this.effaceFin || 0) && niveau > this.effaceNiv) return; // un son plus important tient déjà la musique
      this.effaceNiv = niveau; this.effaceFin = t + duree;
      g.cancelScheduledValues(t); g.setTargetAtTime(niveau, t, 0.03); g.setTargetAtTime(1, t + duree, 0.35);
    };
    // un son pas encore prêt passe en tête de file dans le fil séparé ; on ne le fabrique jamais pendant le jeu (l'image se figerait)
    au._now = function (j, doucement) {
      if (!this.worker) return P._now.call(this, j, doucement);
      this._ask(j, true); this._pump(); return false;
    };
    au.setEngine = function (nom, v) {
      if (nom && this.ctx && !(this.loops[nom] && this.loops.noise)) { if (!this._now(this.jobL(nom), true) | !this._now(this.jobL('noise'), true)) return; }
      P.setEngine.call(this, nom, v);
    };
    au._onJob = function (j) {
      if (j.b && j.a && j.id.charAt(0) === 's') {
        var e = j.id.split('|'), l = this.sfx[e[1]] || (this.sfx[e[1]] = []), b;
        this.asked.delete(j.id);
        if (!l[+e[2]]) { b = this.ctx.createBuffer(2, j.a.length, 44100); b.copyToChannel(j.a, 0); b.copyToChannel(j.b, 1); l[+e[2]] = b; }
        return;
      }
      P._onJob.call(this, j);
    };

    var dernier = {}, variante = {};
    au.play = function (nom, o) {
      o = o || {};
      if (!this.ctx || I.muted) return;
      var n = nom === 'shot' ? armes[o.weapon] || 'shot_default' : { medal: 'victory', quiz: 'coin' }[nom] || nom, d = bf[n], self = this;
      if (!d || this.active > 56) return;
      var c = this.ctx, t = c.currentTime, s = c.createBufferSource(), g = c.createGain(), fin = g, l = this.sfx[n], i, w, dist = o.dist || 0;
      // variantes : jamais deux fois la même d'affilée
      i = Math.floor(Math.random() * d.v); if (d.v > 1 && i === variante[n]) i = (i + 1) % d.v;
      if (l && !l[i]) { w = l.findIndex(Boolean); if (w >= 0) i = w; }
      variante[n] = i;
      if (!(this.sfx[n] && this.sfx[n][i]) && !this._now(this.jobS(n, i), true)) return;
      s.buffer = this.sfx[n][i];
      s.playbackRate.value = (o.pitch || 1) * (1 + (Math.random() * 2 - 1) * d.jit);
      var vol = d.vol * (o.vol != null ? o.vol : o.volume != null ? o.volume : 1) * (0.9 + Math.random() * 0.2);
      if (t - (dernier[n] || -1) < 0.03) vol *= 0.5; // plusieurs fois le même son au même instant : pas de pic
      dernier[n] = t;
      if (dist > 6) { vol *= 1 / (1 + (dist - 6) / 45); fin = c.createBiquadFilter(); fin.type = 'lowpass'; fin.frequency.value = Math.max(900, 16000 / (1 + dist / 12)); g.connect(fin); }
      g.gain.value = vol; s.connect(g); fin.connect(this.sfxBus); if (d.rev && this.sends[d.rev]) fin.connect(this.sends[d.rev]);
      if (EFFACE[n] && vol > d.vol * 0.55) this.musiqueEfface(EFFACE[n][0], EFFACE[n][1]);
      var file = this.voices[n] || (this.voices[n] = []), moi = { src: s, g: g };
      if (file.length >= d.poly) { var x = file.shift(); try { x.g.gain.setTargetAtTime(0, t, 0.015); x.src.stop(t + 0.1); } catch (e) { } }
      file.push(moi); this.active++;
      s.onended = function () { self.active--; var p = file.indexOf(moi); if (p >= 0) file.splice(p, 1); s.disconnect(); g.disconnect(); if (fin !== g) fin.disconnect(); };
      s.start(t);
    };
    au.recharge = function (genre, moment) { this.play('rech_' + (genre === 'magie' || genre === 'lourd' ? genre : 'metal') + moment); };

    // batterie : les coups doux sont aussi plus sourds, chaque élément a sa place entre gauche et droite
    var PLACE = { hatC: 0.28, hatO: 0.28, shaker: -0.35, crash: -0.22, tomH: 0.25, tomL: -0.25, rim: -0.2, tri: 0.35, clap: 0.08 };
    au.drumBuf = function (nom, force, doucement) {
      force = force || 1; var cle = nom + force, b, o, i, l = 0, a, kf;
      if (!this.drm[cle]) {
        if (!this.drmRaw[nom] && !this._now(this.jobD(nom), doucement)) return null;
        b = this.drmRaw[nom]; a = [1, 1, 0.6, 0.32][force] || 1; kf = [1, 1, 0.8, 0.6][force] || 1; o = new Float32Array(b.length);
        for (i = 0; i < b.length; i++) { l += kf * (b[i] - l); o[i] = l * a; }
        this.drm[cle] = this.toAB(o); this.drm[cle]._nom = nom;
      }
      return this.drm[cle];
    };
    au.playDrum = function (sortie, b, t) {
      if (this.mv > 72) return;
      var c = this.ctx, s = c.createBufferSource(), p = null, self = this, n = b._nom; s.buffer = b;
      if (n !== 'kick') s.playbackRate.value = 1 + (Math.random() - 0.5) * 0.03; // deux coups ne sont jamais identiques
      if (PLACE[n] && c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = PLACE[n]; s.connect(p); p.connect(sortie); } else s.connect(sortie);
      s.start(t); this.mv++; s.onended = function () { self.mv--; s.disconnect(); if (p) p.disconnect(); };
    };

    au._switch = function (zone) { P._switch.call(this, zone); if (this.song && !this.song.habille) habiller(this, this.song, zone); };
    function habiller(a, m, zone) {
      var c = a.ctx, R = MUSIQUE[zone] || {}, L = m.layers, B = {}, k, oscs = [];
      m.habille = true; for (k in L) { L[k].gain.value *= (POIDS[k] || 1) * MIX.musique * (R.vol || 1); B[k] = L[k].gain.value; }
      // largeur : les accords passent par deux voix qui flottent, une à gauche, une à droite
      if (c.createStereoPanner) [-1, 1].forEach(function (cote) {
        var d = c.createDelay(0.05), o = c.createOscillator(), og = c.createGain(), g = c.createGain(), p = c.createStereoPanner();
        d.delayTime.value = cote < 0 ? 0.013 : 0.019; o.frequency.value = cote < 0 ? 0.43 : 0.57; og.gain.value = 0.0021; o.connect(og); og.connect(d.delayTime); o.start();
        g.gain.value = 0.45; p.pan.value = cote * 0.85; L.chords.connect(d); L.chords2.connect(d); L.harm.connect(d); d.connect(g); g.connect(p); p.connect(m.bus); oscs.push(o); m.nodes.push(d, og, g, p);
      });
      // écho en rythme sur la mélodie et l'arpège, qui passe d'un côté à l'autre
      if (R.echo && c.createStereoPanner) {
        var e = c.createGain(), d1 = c.createDelay(1.5), d2 = c.createDelay(1.5), f = c.createBiquadFilter(), r = c.createGain(), p1 = c.createStereoPanner(), p2 = c.createStereoPanner(), pas = m.sd * 3;
        while (pas > 0.6) pas /= 2; e.gain.value = R.echo; d1.delayTime.value = d2.delayTime.value = pas; f.type = 'lowpass'; f.frequency.value = 2600; r.gain.value = 0.36; p1.pan.value = -0.6; p2.pan.value = 0.6;
        L.lead.connect(e); L.arp.connect(e); e.connect(f); f.connect(d1); d1.connect(p1); d1.connect(d2); d2.connect(p2); d2.connect(r); r.connect(f); p1.connect(m.bus); p2.connect(m.bus); m.nodes.push(e, d1, d2, f, r, p1, p2);
      }
      var fin = m.dispose; m.dispose = function () { fin.call(this); oscs.forEach(function (o) { try { o.stop(); o.disconnect(); } catch (x) { } }); };
      // la grosse caisse creuse un peu les accords : ça respire et ça danse
      var creuse = { pop: 0.72, four: 0.6, synth: 0.68, rock: 0.78, adventure: 0.85, half: 0.8 }[m.S.drums], tambour = m.drum;
      m.drum = function (nom, t, force) {
        tambour.call(this, nom, t, force);
        if (creuse && nom === 'kick' && force !== 3) this.queue.push({ t: t, f: function () { ['chords', 'chords2', 'arp'].forEach(function (n) { var g = L[n].gain; g.setTargetAtTime(B[n] * creuse, t, 0.008); g.setTargetAtTime(B[n], t + 0.06, 0.075); }); } });
      };
      var note = m.note, compose = m.composeBar, partie = 'intro', S = m.S;
      // refrain : la mélodie est doublée par un second instrument, plus doucement
      m.note = function (couche, instr, h, t, duree, vel) {
        note.call(this, couche, instr, h, t, duree, vel);
        if (couche === 'lead' && partie === 'C' && R.double && R.double !== instr) note.call(this, 'harm', R.double, h, t, duree, 0.75);
      };
      // changement de partie : une montée de cymbale annonce la suite
      m.composeBar = function () {
        partie = this.form[this.sec][0]; var avant = this.sec; compose.call(this);
        if (this.sec !== avant && ['soft', 'sparse', 'waltz'].indexOf(S.drums) < 0) this.drum('swell', this.nextBar - 1.5, 2);
      };
    }
    return au;
  }

  window.MCSons = { source: source, rendu: rendu, brancher: brancher, reglages: Object.assign({}, NOUVEAUX, REGLAGES) };
})();
