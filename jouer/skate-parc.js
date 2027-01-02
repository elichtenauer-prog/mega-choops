/* MEGA CHOOPS - LE SKATEPARK, 1 sur 3 : LE TERRAIN (janvier 2027)
   Une presqu'île au sud du monde, avec de vraies rampes lisses (pas des blocs).
   La même description sert deux fois : à dessiner les rampes (batir) et à rouler dessus (H). Changer une rampe ici change les deux.
   Repère du parc : u vers l'est, w vers le sud, (0, 0) = le milieu ; hauteurs au-dessus du sol du parc.
   Suite : skate-engins.js (planche, trottinette, BMX, vélo, attitudes du héros), skatepark.js (la glisse, les figures, les défis).
   Branché par outils/brancher-skate.py. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC || !OC.module) return;
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, sq = Math.sqrt, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, bas = Math.floor, RAD = PI / 180;
  var P = window.MCSkate = { X: -50, Z: 347, SOL: 22.06, U: 44, W: 26, RAYON: 62 };

  // la presqu'île (terre plate, sans falaises) : même recette que la ville et le Cap Choops
  OC.lieu({ id: 'skatepark', nom: 'Le Skatepark', x: P.X, z: P.Z, terre: { r: P.RAYON, h: 22, plate: true } });
  OC.chantier(function (C) {
    var v = C.v, x, y, z, X0 = P.X - P.U - 2, X1 = P.X + P.U + 1, Z0 = P.Z - P.W - 8, Z1 = P.Z + P.W + 5; C.poser(X0, Z0, X1, Z1);
    for (x = P.X - P.U; x < P.X + P.U; x++) for (z = P.Z - P.W; z < P.Z + P.W; z++) C.set(x, 21, z, v.CONCRETE);   // sous la dalle : pas d'herbe qui dépasse
    for (x = X0; x <= X1; x++) for (z = Z0; z <= Z1; z++) for (y = 22; y < 26; y++) if (C.get(x, y, z)) C.set(x, y, z, 0);
  }, 61);

  // =====================================================================================
  //  1. LES RAMPES. Un profil = une suite de morceaux le long de s :
  //     P plat [s0, s1, h] · L pente [s0, s1, h0, h1] · A courbe qui monte [pied, sens, rayon, angle, h0] · V dos rond qui descend [haut, sens, rayon, angle, h]
  //     ax : l'axe de s ('u' ou 'w') ; t : la largeur sur l'autre axe ; c : couleur ; m : matière ('bois' ou 'beton')
  // =====================================================================================
  function A(pied, sens, r, deg, h0) { var th = deg * RAD, l = r * sin(th); return { k: 'A', p: pied, d: sens, r: r, th: th, h0: h0 || 0, s0: min(pied, pied + sens * l), s1: max(pied, pied + sens * l), bord: pied + sens * l, top: (h0 || 0) + r * (1 - cos(th)), lip: deg > 65 }; }
  function V(haut, sens, r, deg, h) { var th = deg * RAD, l = r * sin(th); return { k: 'V', p: haut, d: sens, r: r, th: th, h0: h, s0: min(haut, haut + sens * l), s1: max(haut, haut + sens * l), fin: haut + sens * l, bas: h - r * (1 - cos(th)) }; }
  function L(s0, s1, a, b) { return { k: 'L', s0: s0, s1: s1, a: a, b: b }; }
  function T(s0, s1, h) { return { k: 'P', s0: s0, s1: s1, h0: h }; }
  function hSeg(g, s, q) {
    if (g.k === 'P') { q.h = g.h0; q.p = 0; } else if (g.k === 'L') { q.p = (g.b - g.a) / (g.s1 - g.s0); q.h = g.a + q.p * (s - g.s0); }
    else { var x = (s - g.p) * g.d, c = sq(max(1e-6, g.r * g.r - x * x)); if (g.k === 'A') { q.h = g.h0 + g.r - c; q.p = x / c * g.d; } else { q.h = g.h0 - g.r + c; q.p = -x / c * g.d; } }
  }
  var BLEU = 0x5b9fd4, CORAIL = 0xf0785a, JAUNE = 0xf2c14e, VERT = 0x66bb8a, VIOLET = 0x8a7ad0, BETON = 0xc4c0b6;
  var PIECES = [], RAILS = [], BOLS = [];
  function prof(ax, t0, t1, S, c, m) { var o = { ax: ax, t0: t0, t1: t1, S: S, s0: S[0].s0, s1: S[S.length - 1].s1, c: c, m: m || 'bois' }; PIECES.push(o); return o; }
  // un quarter : pied de la courbe, plateforme derrière. Une barre ronde (coping) court tout le long du bord
  function quarter(ax, t0, t1, pied, sens, r, deg, plat, c) { var a = A(pied, sens, r, deg), d = sens > 0 ? T(a.bord, a.bord + plat, a.top) : T(a.bord - plat, a.bord, a.top); prof(ax, t0, t1, sens > 0 ? [a, d] : [d, a], c); coping(ax, t0, t1, a); return a; }
  function pt(ax, s, t, y) { return ax === 'u' ? [s, y, t] : [t, y, s]; }
  function coping(ax, t0, t1, a) { RAILS.push({ nom: 'le bord', bord: 1, pts: [pt(ax, a.bord, t0 + .1, a.top + .03), pt(ax, a.bord, t1 - .1, a.top + .03)], r: .05, c: 0xd8dde4 }); }

  // --- la MÉGA RAMPE (au sud, d'ouest en est) : la tour, l'élan, le grand saut, l'atterrissage, le mur géant
  var mv = V(-40.5, 1, 6, 50, 12), pe = Math.tan(50 * RAD), ma = A(0, -1, 8, 50), md = (mv.bas - ma.top) / pe, mp = mv.fin + md + 8 * sin(50 * RAD); ma = A(mp, -1, 8, 50);
  var mk = A(-17, 1, 8, 35), mq = A(33.1, 1, 6, 80); P.TOUR = { u: -42.4, w: 20.5, h: 12 }; P.GEANT = { bord: mq.bord, h: mq.top };
  prof('u', 15, 26, [T(-44, -40.5, 12), mv, L(mv.fin, ma.s0, mv.bas, ma.top), ma, T(mp, -17, 0), mk, T(mk.bord, -7, 0), T(-7, 9, mk.top), L(9, 18, mk.top, 0), T(18, 33.1, 0), mq, T(mq.bord, 44, mq.top)], CORAIL); coping('u', 15, 26, mq);

  // --- le half-pipe (nord-est)
  var h1 = A(24.13, -1, 4.4, 80), h2 = A(37.87, 1, 4.4, 80); prof('u', -26, -9, [T(18, h1.bord, h1.top), h1, T(24.13, 37.87, 0), h2, T(h2.bord, 44, h2.top)], BLEU); coping('u', -26, -9, h1); coping('u', -26, -9, h2);
  // --- les deux quarters qui se regardent, et la table à sauts au milieu
  quarter('w', -2, 13, -21.26, -1, 3, 80, 1.8, VERT); quarter('w', -6, 34, 9.56, 1, 3, 80, 1.5, VIOLET);
  var f1 = A(-12, 1, 8, 30), f2 = A(2, -1, 8, 30); prof('w', -1, 9, [f1, T(f1.bord, f2.bord, f1.top), f2], JAUNE);
  // --- le bol (nord-ouest), sa pente d'accès, ses escaliers
  var HB = 3.2 * (1 - cos(78 * RAD)), LB = 3.2 * sin(78 * RAD); P.BOL = HB;
  var bol = { ax: 'bol', u0: -44, u1: -16, w0: -26, w1: -2, h: HB, r: 3.2, l: LB, C: [[-34.6, -14.6, 7.6], [-25.2, -12.4, 6.7]], O: [-30, -13.5], c: 0x58c0bd, m: 'beton' }; PIECES.push(bol); BOLS.push(bol);
  prof('w', -43, -30, [L(-2, 7, HB, 0)], BETON, 'beton'); prof('u', -21, -7, [L(-16, -8, HB, 0)], BETON, 'beton');
  prof('w', -27, -19, [L(-2, 4, HB, 0)], 0xb4b0a8, 'beton'); P.ESCALIER = { u0: -27, u1: -19, w0: -2, w1: 4, n: 8, h: HB };
  // --- la pyramide et le muret
  var pyr = { ax: 'pyr', u: 26.5, w: 0, a: 7.5, b: 6.5, p: .42, h: 1.35, c: CORAIL, m: 'bois' }; PIECES.push(pyr);
  prof('w', 38, 42, [T(-4, 5, .5)], BETON, 'beton');
  // --- les barres où l'on glisse
  function barre(nom, pts, c, r) { RAILS.push({ nom: nom, pts: pts, c: c, r: r || .06, pieds: true }); }
  barre('la barre', [[14.5, .5, -9], [14.5, .5, 3]], 0xffd34d); barre('la table', [[4, f1.top + .42, -7.6], [4, f1.top + .42, -2.4]], 0xff6a4a);
  barre('la grande descente', [[-23, HB + .55, -3.4], [-23, HB + .55, -2], [-23, .55, 4], [-23, .55, 5.4]], 0xffd34d);
  [-27, -19].forEach(function (u) { RAILS.push({ nom: 'le muret', muret: 1, pts: [[u, HB + .35, -2.2], [u, .35, 4.2]], c: 0x8a8f98, r: .17 }); });
  (function () { var L0 = [], i; for (i = 0; i <= 16; i++) { var k = i / 16; L0.push([-33 + 22 * k, .5 + 1.9 * sin(k * PI), 10.6]); } RAILS.push({ nom: 'l\'arc-en-ciel', pts: L0, c: 0, arc: 1, r: .075, pieds: true }); })();
  [38.05, 41.95].forEach(function (u) { RAILS.push({ nom: 'le muret', bord: 2, pts: [[u, .53, -4], [u, .53, 5]], c: 0xd8dde4, r: .035 }); });
  P.PIECES = PIECES; P.RAILS = RAILS;
  // les ascenseurs de la Méga Rampe : on roule dessus, ils montent en haut de la tour
  P.ASC = [{ u: -38.5, w: 11.6 }, { u: 39, w: 11.6 }];

  // =====================================================================================
  //  2. LA HAUTEUR DU SOL (en ce point du parc) : Q.h, pentes Q.gu et Q.gw, la rampe Q.pc, le morceau Q.sg
  // =====================================================================================
  var Q = { h: 0, gu: 0, gw: 0, pc: null, sg: null }, q0 = { h: 0, p: 0 };
  function sdBol(b, u, w) { var c = b.C, a = hyp(u - c[0][0], w - c[0][1]) - c[0][2], d = hyp(u - c[1][0], w - c[1][1]) - c[1][2], k = 3, h = max(k - abs(a - d), 0) / k; return min(a, d) - h * h * k * .25; }
  function hBol(b, d) { if (d >= 0) return b.h; var x = b.l + d; return x <= 0 ? 0 : b.r - sq(b.r * b.r - x * x); }
  function H(u, w, o) {
    o = o || Q; o.h = 0; o.gu = 0; o.gw = 0; o.pc = null; o.sg = null; if (abs(u) > P.U || abs(w) > P.W) return o;
    for (var i = 0; i < PIECES.length; i++) {
      var p = PIECES[i], s, t, j;
      if (p.ax === 'bol') { if (u < p.u0 || u > p.u1 || w < p.w0 || w > p.w1) continue; var d = sdBol(p, u, w), h = hBol(p, d); if (h < o.h) continue; o.h = h; o.pc = p; o.sg = d < 0 ? p : null; o.gu = o.gw = 0; if (d < 0) { var x = p.l + d, e = .05, k = x > 0 ? x / sq(p.r * p.r - x * x) : 0; o.gu = k * (sdBol(p, u + e, w) - sdBol(p, u - e, w)) / (2 * e); o.gw = k * (sdBol(p, u, w + e) - sdBol(p, u, w - e)) / (2 * e); } continue; }
      if (p.ax === 'pyr') { var a = p.a - abs(u - p.u), b = p.b - abs(w - p.w), m = min(a, b); if (m <= 0) continue; h = min(p.h, m * p.p); if (h < o.h) continue; o.h = h; o.pc = p; o.sg = null; o.gu = o.gw = 0; if (m * p.p < p.h) { if (a < b) o.gu = -Math.sign(u - p.u) * p.p; else o.gw = -Math.sign(w - p.w) * p.p; } continue; }
      if (p.ax === 'u') { s = u; t = w; } else { s = w; t = u; } if (t < p.t0 || t > p.t1 || s < p.s0 || s > p.s1) continue;
      for (j = 0; j < p.S.length - 1 && s > p.S[j].s1; j++); var g = p.S[j]; hSeg(g, s, q0); if (q0.h < o.h || q0.h === 0 && o.pc) continue; o.h = q0.h; o.pc = p; o.sg = g; o.gu = p.ax === 'u' ? q0.p : 0; o.gw = p.ax === 'w' ? q0.p : 0;
    } return o;
  }
  // distance au bord d'où l'on s'envole (positive = passé du côté de la plateforme) et direction vers la plateforme, dans dir[]
  P.bord = function (l, u, w, dir) { if (l.pc.ax === 'bol') { var e = .1, d = sdBol(l.pc, u, w), a = sdBol(l.pc, u + e, w) - d, b = sdBol(l.pc, u, w + e) - d, n = hyp(a, b) || 1; dir[0] = a / n; dir[1] = b / n; return d; } var g = l.sg; if (l.pc.ax === 'u') { dir[0] = g.d; dir[1] = 0; return (u - g.bord) * g.d; } dir[0] = 0; dir[1] = g.d; return (w - g.bord) * g.d; };
  P.estBord = function (q) { return !!(q.pc && q.sg && (q.pc.ax === 'bol' || q.sg.lip)); };
  P.H = H; P.dans = function (x, z, m) { m = m || 0; return abs(x - P.X) <= P.U + m && abs(z - P.Z) <= P.W + m; };

  // =====================================================================================
  //  3. LE DESSIN : peu de gros maillages (béton, bois, métal), rien n'est dessiné de loin
  // =====================================================================================
  function Tas(K) { this.K = K; this.P = []; this.C = []; this.T = []; this.X = []; this.c = new K.Couleur(); }
  Tas.prototype = {
    s: function (x, y, z, c, a, b) { this.P.push(x, y, z); this.c.set(c); this.C.push(this.c.r, this.c.g, this.c.b); this.T.push(a || 0, b || 0); return this.P.length / 3 - 1; },
    q: function (a, b, c, d) { this.X.push(a, b, c, a, c, d); },
    quad: function (a, b, c, d, col, e) { var k = e || 4, l = hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / k, m = hyp(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / k; this.q(this.s(a[0], a[1], a[2], col, 0, 0), this.s(b[0], b[1], b[2], col, l, 0), this.s(c[0], c[1], c[2], col, l, m), this.s(d[0], d[1], d[2], col, 0, m)); },
    boite: function (x0, y0, z0, x1, y1, z1, c, e) { var f = this; [[[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]], [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]]].forEach(function (q) { f.quad(q[0], q[1], q[2], q[3], c, e); }); },
    tube: function (L, r, col) {
      var n = 8, i, j, pr = null; for (i = 0; i < L.length; i++) { var a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hyp(d[0], d[1], d[2]) || 1; d = [d[0] / l, d[1] / l, d[2] / l]; var g = abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], x = [g[1] * d[2] - g[2] * d[1], g[2] * d[0] - g[0] * d[2], g[0] * d[1] - g[1] * d[0]], m = hyp(x[0], x[1], x[2]); x = [x[0] / m, x[1] / m, x[2] / m]; var y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], an = [], c = typeof col === 'function' ? col(i / (L.length - 1)) : col;
        for (j = 0; j <= n; j++) { var t = j / n * 2 * PI, e = cos(t) * r, f = sin(t) * r; an.push(this.s(L[i][0] + x[0] * e + y[0] * f, L[i][1] + x[1] * e + y[1] * f, L[i][2] + x[2] * e + y[2] * f, c)); } if (pr) for (j = 0; j < n; j++) this.q(pr[j], pr[j + 1], an[j + 1], an[j]); pr = an; }
    },
    fin: function (mat, ombre) { var K = this.K, g = new K.Geo(); g.setAttribute('position', new K.Attr(this.P, 3)); g.setAttribute('color', new K.Attr(this.C, 3)); g.setAttribute('uv', new K.Attr(this.T, 2)); g.setIndex(this.X); g.computeVertexNormals(); var m = new K.Mesh(g, mat); m.castShadow = ombre !== false; m.receiveShadow = true; m.userData.mcReal = 1; return m; }
  };
  P.Tas = Tas;
  function toile(K, w, h, f, rep) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new K.CanvasTex(c); t.colorSpace = 'srgb'; if (rep) t.wrapS = t.wrapT = 1000; t.anisotropy = 4; return t; }
  P.toile = toile;
  function grain(q, w, h, n, a) { for (var i = 0; i < n; i++) { q.fillStyle = (i & 1 ? 'rgba(255,255,255,' : 'rgba(40,36,30,') + (a * Math.random()).toFixed(3) + ')'; var r = .6 + Math.random() * 2.2; q.fillRect(Math.random() * w, Math.random() * h, r, r); } }
  function beton(q, w, h) { q.fillStyle = '#eeebe4'; q.fillRect(0, 0, w, h); for (var i = 0; i < 26; i++) { var x = Math.random() * w, y = Math.random() * h, r = 20 + Math.random() * 70, g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i & 1 ? 'rgba(120,110,95,.10)' : 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(x - r, y - r, 2 * r, 2 * r); } grain(q, w, h, 2600, .16); q.strokeStyle = 'rgba(90,82,70,.35)'; q.lineWidth = 2; q.strokeRect(1, 1, w - 2, h - 2); }
  function bois(q, w, h) { q.fillStyle = '#f4efe6'; q.fillRect(0, 0, w, h); var i; for (i = 0; i < 90; i++) { q.strokeStyle = 'rgba(80,60,40,' + (.03 + Math.random() * .07).toFixed(3) + ')'; q.lineWidth = .5 + Math.random() * 1.6; var y = Math.random() * h; q.beginPath(); q.moveTo(0, y); q.bezierCurveTo(w * .3, y + 5, w * .6, y - 5, w, y); q.stroke(); } q.strokeStyle = 'rgba(40,34,30,.34)'; q.lineWidth = 2; for (i = 0; i <= 2; i++) { q.beginPath(); q.moveTo(0, h * i / 2); q.lineTo(w, h * i / 2); q.stroke(); } q.beginPath(); q.moveTo(w / 2, 0); q.lineTo(w / 2, h / 2); q.moveTo(1, h / 2); q.lineTo(1, h); q.stroke(); q.fillStyle = 'rgba(60,56,52,.5)'; for (i = 0; i < 8; i++) for (var j = 0; j < 4; j++) { q.beginPath(); q.arc(12 + i * (w - 24) / 7, 10 + (j & 1 ? h / 2 - 20 : 0) + (j >> 1) * h / 2, 1.6, 0, 7); q.fill(); } for (i = 0; i < 14; i++) { q.strokeStyle = 'rgba(40,40,46,.12)'; q.lineWidth = 2 + Math.random() * 3; q.beginPath(); var x = Math.random() * w; q.moveTo(x, Math.random() * h); q.lineTo(x + Math.random() * 60 - 30, Math.random() * h); q.stroke(); } }

  function fonce(c, k) { return (((c >> 16) * k) << 16) | (((c >> 8 & 255) * k) << 8) | ((c & 255) * k); }
  // un profil : le dessus, les deux joues, les murs là où la hauteur saute
  function dessinProf(t, p) {
    var U = p.ax === 'u', g, j, i, hp = 0, sp = p.s0, joue = fonce(p.c, .8), l = 0; function q(s, y, k) { return U ? [s, y, k] : [k, y, s]; }
    function mur(s, a, b) { if (abs(a - b) > .02) t.quad(q(s, a, p.t0), q(s, a, p.t1), q(s, b, p.t1), q(s, b, p.t0), joue, 3); }
    for (j = 0; j < p.S.length; j++) {
      g = p.S[j]; var n = g.k === 'P' || g.k === 'L' ? 1 : Math.ceil(g.th / .1), L0 = []; for (i = 0; i <= n; i++) { var s; if (g.k === 'A' || g.k === 'V') { var k = g.d > 0 ? i / n : 1 - i / n; s = g.p + g.d * g.r * sin(g.th * k); } else s = mixn(g.s0, g.s1, i / n); hSeg(g, s, q0); L0.push([s, q0.h]); }
      mur(g.s0, hp, L0[0][1]); hp = L0[n][1]; if (g.k === 'P' && g.h0 === 0) continue;
      var c = g.k === 'P' ? 0xd8b384 : p.c, a = null; for (i = 0; i <= n; i++) { if (i) l += hyp(L0[i][0] - L0[i - 1][0], L0[i][1] - L0[i - 1][1]); var A0 = q(L0[i][0], L0[i][1], p.t0), B0 = q(L0[i][0], L0[i][1], p.t1), b = [t.s(A0[0], A0[1], A0[2], c, p.t0 / 4, l / 4), t.s(B0[0], B0[1], B0[2], c, p.t1 / 4, l / 4)]; if (a) { t.q(a[0], a[1], b[1], b[0]);
        [p.t0, p.t1].forEach(function (w) { t.quad(q(L0[i - 1][0], 0, w), q(L0[i][0], 0, w), q(L0[i][0], L0[i][1], w), q(L0[i - 1][0], L0[i - 1][1], w), joue, 3); }); } a = b; }
    } mur(p.s1, hp, 0);
  }
  function mixn(a, b, t) { return a + (b - a) * t; }
  function dessinBol(t, p) {
    var n = window.MCBasique ? 48 : 96, np = window.MCBasique ? 7 : 12, i, j, O = p.O, pr = null, an, deck = 0xc9c4b8; for (i = 0; i <= n; i++) {
      var a = i / n * 2 * PI, cu = cos(a), cw = sin(a), ray = function (d) { var lo = 0, hi = 20; for (var k = 0; k < 26; k++) { var m = (lo + hi) / 2; if (sdBol(p, O[0] + cu * m, O[1] + cw * m) > d) hi = m; else lo = m; } return lo; };
      an = []; for (j = 0; j <= np; j++) { var th = 78 * RAD * (1 - j / np), d = p.r * sin(th) - p.l, r = ray(d); an.push(t.s(O[0] + cu * r, max(.03, hBol(p, min(d, -1e-4))), O[1] + cw * r, j < 2 ? 0xf4f6f4 : j === 2 ? 0x2f8f9a : p.c, a * 3, j / 4)); }
      an.push(t.s(O[0], .03, O[1], p.c, a * 3, 4)); var r0 = ray(0), bu = cu > 0 ? (p.u1 - O[0]) / cu : cu < 0 ? (p.u0 - O[0]) / cu : 1e9, bw = cw > 0 ? (p.w1 - O[1]) / cw : cw < 0 ? (p.w0 - O[1]) / cw : 1e9, r1 = min(bu, bw), D = [t.s(O[0] + cu * r0, p.h, O[1] + cw * r0, deck, (O[0] + cu * r0) / 4, (O[1] + cw * r0) / 4), t.s(O[0] + cu * r1, p.h, O[1] + cw * r1, deck, (O[0] + cu * r1) / 4, (O[1] + cw * r1) / 4)];
      if (pr) { for (j = 0; j <= np; j++) t.q(pr.an[j], an[j], an[j + 1], pr.an[j + 1]); t.q(pr.D[0], pr.D[1], D[1], D[0]); } pr = { an: an, D: D };
    }
    [[p.u0, p.w0], [p.u1, p.w0], [p.u1, p.w1], [p.u0, p.w1]].forEach(function (c, k) { var da = Math.atan2(c[1] - O[1], c[0] - O[0]), e = .05, v = [da - 2 * PI / n * 1.01, da + 2 * PI / n * 1.01].map(function (a) { var cu = cos(a), cw = sin(a), r = min(cu > 0 ? (p.u1 - O[0]) / cu : (p.u0 - O[0]) / cu, cw > 0 ? (p.w1 - O[1]) / cw : (p.w0 - O[1]) / cw); return t.s(O[0] + cu * r, p.h - .005, O[1] + cw * r, deck, (O[0] + cu * r) / 4, (O[1] + cw * r) / 4); }); t.X.push(v[0], t.s(c[0], p.h - .005, c[1], deck, c[0] / 4, c[1] / 4), v[1]); void e; void k; });   // les 4 coins de la dalle
    var m = 0x9a958a; [[p.u0, p.w0, p.u1, p.w0], [p.u1, p.w0, p.u1, p.w1], [p.u1, p.w1, p.u0, p.w1], [p.u0, p.w1, p.u0, p.w0]].forEach(function (q) { t.quad([q[0], 0, q[1]], [q[2], 0, q[3]], [q[2], p.h, q[3]], [q[0], p.h, q[1]], m, 4); });
    var L0 = []; for (i = 0; i <= n; i++) { a = i / n * 2 * PI; cu = cos(a); cw = sin(a); var r2 = (function () { var lo = 0, hi = 20; for (var k = 0; k < 26; k++) { var m = (lo + hi) / 2; if (sdBol(p, O[0] + cu * m, O[1] + cw * m) > 0) hi = m; else lo = m; } return lo; })(); L0.push([O[0] + cu * r2, p.h + .03, O[1] + cw * r2]); } return L0;
  }
  // le bord du bol sert aussi de barre : ses points sont calculés une fois, ici
  (function () { var p = bol, L0 = [], n = 72; for (var i = 0; i <= n; i++) { var a = i / n * 2 * PI, lo = 0, hi = 20; for (var k = 0; k < 26; k++) { var m = (lo + hi) / 2; if (sdBol(p, p.O[0] + cos(a) * m, p.O[1] + sin(a) * m) > 0) hi = m; else lo = m; } L0.push([p.O[0] + cos(a) * lo, p.h + .03, p.O[1] + sin(a) * lo]); } RAILS.push({ nom: 'le bord du bol', bord: 1, boucle: 1, pts: L0, r: .05, c: 0xd8dde4 }); })();
  // longueur de chaque barre, pour glisser dessus à la bonne vitesse
  RAILS.forEach(function (r) { r.l = [0]; for (var i = 1; i < r.pts.length; i++) { var a = r.pts[i - 1], b = r.pts[i]; r.l.push(r.l[i - 1] + hyp(b[0] - a[0], b[1] - a[1], b[2] - a[2])); } r.L = r.l[r.l.length - 1]; });
  P.surRail = function (r, d, o) { var n = r.pts.length, i = 0; while (i < n - 2 && r.l[i + 1] < d) i++; var a = r.pts[i], b = r.pts[i + 1], k = (d - r.l[i]) / (r.l[i + 1] - r.l[i]), l = r.l[i + 1] - r.l[i]; o.u = mixn(a[0], b[0], k); o.y = mixn(a[1], b[1], k) + r.r; o.w = mixn(a[2], b[2], k); o.d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; return o; };
  // la barre la plus proche d'un point du parc : { r, d (distance le long), e (écart) }
  P.railPres = function (u, y, w, rayon, filtre) { var best = null; RAILS.forEach(function (r) { if (filtre && !filtre(r)) return; for (var i = 0; i < r.pts.length - 1; i++) { var a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l2 = dx * dx + dy * dy + dz * dz, t = max(0, min(1, ((u - a[0]) * dx + (y - a[1]) * dy + (w - a[2]) * dz) / l2)), e = hyp(u - a[0] - dx * t, (y - a[1] - dy * t) * .8, w - a[2] - dz * t); if (e < rayon && (!best || e < best.e)) best = { r: r, d: r.l[i] + sq(l2) * t, e: e }; } }); return best; };

  P.batir = function (O) {
    var K = O.K, g = new K.Group(), be = new Tas(K), bo = new Tas(K), me = new Tas(K), i, k; g.position.set(P.X, P.SOL, P.Z);
    var MB = new K.Lambert({ map: toile(K, 512, 512, beton, 1), vertexColors: true, side: 2 }), MW = new K.Lambert({ map: toile(K, 512, 512, bois, 1), vertexColors: true, side: 2 }), MM = new K.Phong({ vertexColors: true, side: 2, shininess: 90, specular: 0x8a929c }); MB.color.setScalar(1.5); MW.color.setScalar(1.3);   // le parc reste clair, même quand le soleil est bas
    // le sol : une dalle claire, et des traits de peinture
    (function () { var d = 0xbdb9b0, n = 11, m = 7, L0 = []; for (var a = 0; a <= n; a++) for (var b = 0; b <= m; b++) { var u = -P.U + 2 * P.U * a / n, w = -P.W + 2 * P.W * b / m; L0.push(be.s(u, 0, w, d, u / 4, w / 4)); } for (a = 0; a < n; a++) for (b = 0; b < m; b++) be.q(L0[a * (m + 1) + b], L0[(a + 1) * (m + 1) + b], L0[(a + 1) * (m + 1) + b + 1], L0[a * (m + 1) + b + 1]); [[-P.U, -P.W, P.U, -P.W], [P.U, -P.W, P.U, P.W], [P.U, P.W, -P.U, P.W], [-P.U, P.W, -P.U, -P.W]].forEach(function (q) { be.quad([q[0], -.1, q[1]], [q[2], -.1, q[3]], [q[2], 0, q[3]], [q[0], 0, q[1]], 0x8f8b82, 4); }); })();
    PIECES.forEach(function (p) {
      var t = p.m === 'bois' ? bo : be; if (p.ax === 'bol') return void dessinBol(t, p);
      if (p.ax === 'pyr') { var h = p.h / p.p, a = p.a, b = p.b, x = p.u, z = p.w, c = [[x - a, 0, z - b], [x + a, 0, z - b], [x + a, 0, z + b], [x - a, 0, z + b]], e = [[x - a + h, p.h, z - b + h], [x + a - h, p.h, z - b + h], [x + a - h, p.h, z + b - h], [x - a + h, p.h, z + b - h]]; for (var j = 0; j < 4; j++) t.quad(c[j], c[(j + 1) % 4], e[(j + 1) % 4], e[j], j & 1 ? p.c : JAUNE, 4); t.quad(e[0], e[1], e[2], e[3], 0xd8b384, 4); return; }
      if (p.S[0].k === 'L' && p.t0 === P.ESCALIER.u0 && p.ax === 'w') { var E = P.ESCALIER; for (k = 0; k < E.n; k++) be.boite(E.u0, 0, E.w0 + (E.w1 - E.w0) * k / E.n, E.u1, E.h * (1 - (k + .5) / E.n), E.w0 + (E.w1 - E.w0) * (k + 1) / E.n, k & 1 ? 0xb9b5ac : 0xa8a49b, 4); return; }
      dessinProf(t, p);
    });
    var ARC = [0xff4a4a, 0xff9a3a, 0xffe04a, 0x5ad06a, 0x4aa8ff, 0x9a6aff];
    RAILS.forEach(function (r) {
      if (r.muret) { var a = r.pts[0], b = r.pts[1], l = .17; be.quad([a[0] - l, a[1] + .17, a[2]], [a[0] + l, a[1] + .17, a[2]], [b[0] + l, b[1] + .17, b[2]], [b[0] - l, b[1] + .17, b[2]], 0x9fd0c8, 4); [-l, l].forEach(function (e) { be.quad([a[0] + e, 0, a[2]], [b[0] + e, 0, b[2]], [b[0] + e, b[1] + .17, b[2]], [a[0] + e, a[1] + .17, a[2]], 0x77a8a0, 4); }); be.quad([b[0] - l, 0, b[2]], [b[0] + l, 0, b[2]], [b[0] + l, b[1] + .17, b[2]], [b[0] - l, b[1] + .17, b[2]], 0x77a8a0, 4); return; }
      me.tube(r.pts, r.r, r.arc ? function (k) { return ARC[min(5, bas(k * 6))]; } : r.c); if (!r.pieds) return; var n = max(1, Math.round(r.L / 4)); for (k = 0; k <= n; k++) { var o = P.surRail(r, min(r.L - .15, max(.15, r.L * k / n)), {}), y = H(o.u, o.w).h; me.tube([[o.u, y, o.w], [o.u, o.y - r.r, o.w]], .045, 0x6a7078); }
    });
    // garde-corps des plateformes (ils ne gênent pas : on ne roule pas derrière)
    function garde(a, b) { var n = max(1, Math.round(hyp(b[0] - a[0], b[2] - a[2]) / 2.2)), i, h = .95; [h, h * .55].forEach(function (e) { me.tube([[a[0], a[1] + e, a[2]], [b[0], b[1] + e, b[2]]], .03, 0xf2c14e); }); for (i = 0; i <= n; i++) { var k = i / n, x = mixn(a[0], b[0], k), y = mixn(a[1], b[1], k), z = mixn(a[2], b[2], k); me.tube([[x, y, z], [x, y + h, z]], .03, 0x59606a); } }
    garde([-43.9, 12, 15.1], [-43.9, 12, 25.9]); garde([-43.9, 12, 15.1], [-40.7, 12, 15.1]); garde([-43.9, 12, 25.9], [-40.7, 12, 25.9]); garde([43.9, mq.top, 15.1], [43.9, mq.top, 25.9]); garde([18.1, h1.top, -25.9], [18.1, h1.top, -9.1]); garde([43.9, h2.top, -25.9], [43.9, h2.top, -9.1]); garde([-1.9, 2.48, -25.9], [12.9, 2.48, -25.9]); garde([-43.9, HB, -25.9], [-16.1, HB, -25.9]); garde([-43.9, HB, -25.9], [-43.9, HB, -2.1]);
    g.add(be.fin(MB, false), bo.fin(MW), me.fin(MM)); P.groupe = g; O.racine.add(g); return g;
  };
})();
