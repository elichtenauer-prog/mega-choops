/* MEGA CHOOPS - AIR ZIBOU, « on vole tout doux » (janvier 2027) : le grand avion de ligne.
   La compagnie est inventée : prune, mangue et crème, avec Zibou le petit hibou sur la queue.
   Rangement : 1. réglages  2. la forge (formes réunies en un seul dessin)  3. l'avion  4. la cabine et ses passagers
               5. les trajets  6. le véhicule (pilote automatique, pilotage, caméras)  7. le parachute.
   L'avant est vers les z négatifs. L'origine du modèle est au sol, sous le ventre. */
(function () {
  'use strict';
  var AE = window.MCAeroport, OC = window.MCOcean; if (!AE) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, PI = Math.PI, K;
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function angle(a) { return Math.atan2(sin(a), cos(a)); }

  // ---------- 1. réglages ----------
  var REG = AE.REG = {
    PRUNE: 0x54287c, MANGUE: 0xffae1f, CREME: 0xfdf5e4, NUIT: 0x1d1630,
    AXE: 4, SOL: 3.1,                     // hauteur du milieu du fuselage, hauteur du plancher
    DECOLLE: 27, CROISIERE: 44, TURBO: 60, LENT: 30, ACCEL: 8, FREIN: 13, VIRAGE: .46, MONTE: .6,
    CHUTE: 34, VOILE: 4.8, OUVRE: 34,     // vitesse de chute, vitesse sous la voile, hauteur où elle s'ouvre toute seule
    SIEGES: 12, PAS: 1.35, RANG0: -7.6
  };

  // ---------- 2. la forge ----------
  function Forge() { this.p = []; this.n = []; this.c = []; }
  var F = Forge.prototype;
  F.tri = function (a, b, c, na, nb, nc, col) { var s = this; [[a, na], [b, nb], [c, nc]].forEach(function (q) { s.p.push(q[0][0], q[0][1], q[0][2]); s.n.push(q[1][0], q[1][1], q[1][2]); s.c.push(col.r, col.g, col.b); }); };
  function teinte(h) { return teinte[h] || (teinte[h] = new K.Couleur(h)); }
  function tourne(v, r) { if (!r) return v; var x = v[0], y = v[1], z = v[2], c, s, t; if (r[0]) { c = cos(r[0]); s = sin(r[0]); t = y * c - z * s; z = y * s + z * c; y = t; } if (r[1]) { c = cos(r[1]); s = sin(r[1]); t = x * c + z * s; z = -x * s + z * c; x = t; } if (r[2]) { c = cos(r[2]); s = sin(r[2]); t = x * c - y * s; y = x * s + y * c; x = t; } return [x, y, z]; }
  F.quad = function (a, b, c, d, col) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hyp(n[0], n[1], n[2]) || 1; n = [n[0] / l, n[1] / l, n[2] / l]; col = teinte(col); this.tri(a, b, c, n, n, n, col); this.tri(a, c, d, n, n, n, col); };
  // un bloc à 8 coins : 4 en bas puis 4 en haut, dans le sens (-x-z, +x-z, +x+z, -x+z)
  F.bloc = function (P, col) { var q = this; [[3, 2, 1, 0], [4, 7, 6, 5].reverse(), [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]].forEach(function (f, i) { var a = P[f[0]], b = P[f[1]], c = P[f[2]], d = P[f[3]]; void i; q.face(a, b, c, d, P, col); }); };
  F.face = function (a, b, c, d, P, col) {   // tournée vers l'extérieur, quel que soit l'ordre des coins
    var m = [0, 0, 0]; P.forEach(function (p) { for (var i = 0; i < 3; i++) m[i] += p[i] / P.length; }); var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * (a[0] - m[0]) + n[1] * (a[1] - m[1]) + n[2] * (a[2] - m[2]) < 0) this.quad(a, d, c, b, col); else this.quad(a, b, c, d, col);
  };
  F.boite = function (w, h, d, x, y, z, col, rx, ry, rz) { w /= 2; h /= 2; d /= 2; var r = rx || ry || rz ? [rx || 0, ry || 0, rz || 0] : null; this.bloc([[-w, -h, -d], [w, -h, -d], [w, -h, d], [-w, -h, d], [-w, h, -d], [w, h, -d], [w, h, d], [-w, h, d]].map(function (p) { p = tourne(p, r); return [p[0] + x, p[1] + y, p[2] + z]; }), col); return this; };
  F.boule = function (r, x, y, z, col, sx, sy, sz, haut) { sx = sx || 1; sy = sy || 1; sz = sz || 1; var lg = window.MCBasique, nu = r < .12 || lg ? 6 : 10, nv = r < .12 || lg ? 4 : 7, c = teinte(col), self = this; function pt(i, j) { var a = i / nu * 2 * PI, b = (haut || 1) * j / nv * PI, n = [sin(b) * cos(a), cos(b), sin(b) * sin(a)]; return [[x + n[0] * r * sx, y + n[1] * r * sy, z + n[2] * r * sz], n]; }
    for (var i = 0; i < nu; i++) for (var j = 0; j < nv; j++) { var A = pt(i, j), B = pt(i + 1, j), C = pt(i + 1, j + 1), D = pt(i, j + 1); self.tri(A[0], B[0], C[0], A[1], B[1], C[1], c); self.tri(A[0], C[0], D[0], A[1], C[1], D[1], c); } return this; };
  // un tube couché le long de z : stations [z, rayon]
  F.tube = function (S, x, y, col, nu, tx) { nu = nu || 16; var c = teinte(col); function pt(k, i) { var s = S[k], a = i / nu * 2 * PI, e = k ? k - 1 : 0, g = k < S.length - 1 ? k + 1 : k, dz = S[g][0] - S[e][0] || .001, p = -(S[g][1] - S[e][1]) / dz, l = hyp(1, p); return [[x + sin(a) * s[1], y + (s[2] || 0) + cos(a) * s[1], s[0]], [sin(a) / l, cos(a) / l, p / l]]; }
    for (var k = 0; k < S.length - 1; k++) for (var i = 0; i < nu; i++) { var A = pt(k, i), B = pt(k, i + 1), C = pt(k + 1, i + 1), D = pt(k + 1, i); if (tx) { var n = this.p.length / 3; } this.tri(A[0], D[0], C[0], A[1], D[1], C[1], c); this.tri(A[0], C[0], B[0], A[1], C[1], B[1], c); void n; } return this; };
  F.maille = function (mat, ombre) { var g = new K.Geo(); g.setAttribute('position', new K.Attr(this.p, 3)); g.setAttribute('normal', new K.Attr(this.n, 3)); g.setAttribute('color', new K.Attr(this.c, 3)); var m = new K.Mesh(g, mat); m.castShadow = !!ombre; m.receiveShadow = !!ombre; m.userData.mcReal = 1; return m; };
  // dans la cabine, la lumière est déjà peinte dans les couleurs : pas de soleil à calculer, rien n'éblouit
  F.cuire = function () { for (var i = 0; i < this.c.length; i += 3) { var l = .56 + .3 * max(0, this.n[i + 1]) + .1 * abs(this.n[i]) + .16 * max(0, this.n[i + 2]); this.c[i] *= l; this.c[i + 1] *= l * .97; this.c[i + 2] *= l * .95; } return this; };
  function propre(m) { m.userData.mcUsure = 1; return m; }   // un avion tout neuf : pas de peinture écaillée (graphismes-aventure.js)
  AE.Forge = Forge; AE.propre = propre;
  function toile(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); var t = new K.CanvasTex(c); t.colorSpace = 'srgb'; t.anisotropy = 4; return t; }
  AE.toile = toile;
  function css(h) { return '#' + ('000000' + h.toString(16)).slice(-6); }

  // ---------- 3. l'avion ----------
  var PROFIL = [[-18.2, .05, -.42], [-18, .45, -.42], [-17.4, .92, -.36], [-16.5, 1.4, -.26], [-15.2, 1.88, -.14], [-13.4, 2.3, -.04], [-11.6, 2.5, 0], [-4, 2.5, 0], [4, 2.5, 0], [8.6, 2.5, 0], [11.2, 2.26, .2], [13.6, 1.78, .56], [16, 1.16, 1], [18, .62, 1.34], [19, .2, 1.5]], LZ = 37.2;
  function zibou(q, x, y, s) {   // Zibou, le hibou de la compagnie
    function el(a, b, rx, ry, c) { q.fillStyle = c; q.beginPath(); q.ellipse(x + a * s, y + b * s, rx * s, ry * s, 0, 0, 2 * PI); q.fill(); }
    q.fillStyle = css(REG.MANGUE); q.beginPath(); q.moveTo(x - 46 * s, y - 62 * s); q.lineTo(x - 14 * s, y - 40 * s); q.lineTo(x - 44 * s, y - 20 * s); q.moveTo(x + 46 * s, y - 62 * s); q.lineTo(x + 14 * s, y - 40 * s); q.lineTo(x + 44 * s, y - 20 * s); q.fill();
    el(0, 4, 48, 52, css(REG.MANGUE)); el(0, 24, 30, 30, css(REG.CREME)); el(-20, -14, 21, 21, '#fff'); el(20, -14, 21, 21, '#fff'); el(-16, -12, 10, 11, css(REG.NUIT)); el(16, -12, 10, 11, css(REG.NUIT)); el(-13, -16, 3.5, 3.5, '#fff'); el(19, -16, 3.5, 3.5, '#fff');
    q.fillStyle = '#ff7a3a'; q.beginPath(); q.moveTo(x - 8 * s, y + 2 * s); q.lineTo(x + 8 * s, y + 2 * s); q.lineTo(x, y + 16 * s); q.fill(); q.strokeStyle = css(REG.PRUNE); q.lineWidth = 4 * s; [[-14, 22], [0, 26], [14, 22], [-7, 36], [7, 36]].forEach(function (p) { q.beginPath(); q.arc(x + p[0] * s, y + p[1] * s, 6 * s, .2, PI - .2); q.stroke(); });
  }
  AE.zibou = zibou;
  function livree() {   // la peau du fuselage : x = du nez à la queue, y = tour complet en partant du haut
    return toile(2048, 1024, function (q, W, H) {
      var X = function (z) { return (z + 18.2) / LZ * W; }, Y = function (a) { return a / (2 * PI) * H; }, i, c, r = OC.outils.hasard(7);
      q.fillStyle = css(REG.CREME); q.fillRect(0, 0, W, H);
      function bande(d, coul) { q.fillStyle = coul; q.beginPath(); var x; for (x = 0; x <= W; x += 16) q.lineTo(x, Y(PI / 2 + .34 + d - .5 * Math.pow(max(0, x / W - .55) / .45, 1.6) * 2.2)); for (x = W; x >= 0; x -= 16) q.lineTo(x, H - Y(PI / 2 + .34 + d - .5 * Math.pow(max(0, x / W - .55) / .45, 1.6) * 2.2)); q.fill(); }
      bande(0, css(REG.MANGUE)); bande(.13, css(REG.PRUNE));
      q.strokeStyle = 'rgba(70,50,90,.13)'; q.lineWidth = 1.5; for (i = 0; i < 26; i++) { q.beginPath(); q.moveTo(i * 80, 0); q.lineTo(i * 80, H); q.stroke(); }
      [0, 1].forEach(function (g) {   // un côté, puis l'autre
        var y = function (a) { return g ? H - Y(a) : Y(a); }, h0 = y(1.39);
        for (i = 0; i < 14; i++) { var x = X(REG.RANG0 - .35 + i * REG.PAS); if (i > 12) continue; q.fillStyle = '#c9bfd6'; rr(x - 15, h0 - 20, 30, 40, 12); q.fillStyle = '#26304a'; rr(x - 11, h0 - 16, 22, 32, 10); if (r() < .75) { c = ['#f2c79a', '#8a5a3a', '#d9a074', '#f6d7b8'][bas(r() * 4)]; q.fillStyle = c; q.beginPath(); q.arc(x + r() * 6 - 3, h0 + (g ? -5 : 5), 7, 0, 7); q.fill(); } q.fillStyle = 'rgba(190,230,255,.35)'; q.fillRect(x - 9, h0 + (g ? 4 : -13), 6, 9); }
        [-12.2, 8.9].forEach(function (z) { q.strokeStyle = css(REG.PRUNE); q.lineWidth = 4; q.strokeRect(X(z) - 24, min(y(1.06), y(2)), 48, abs(y(2) - y(1.06))); q.fillStyle = '#26304a'; rr(X(z) - 8, h0 - 12, 16, 22, 7); });
        // le pare-brise
        q.fillStyle = '#1d2740'; q.beginPath(); [[-16.9, .05], [-15.3, .05], [-15, .62], [-15.5, 1.02], [-16.5, 1.1], [-16.9, .7]].forEach(function (p) { q.lineTo(X(p[0]), y(p[1])); }); q.fill(); q.strokeStyle = css(REG.CREME); q.lineWidth = 6; q.beginPath(); q.moveTo(X(-16.9), y(.42)); q.lineTo(X(-15.1), y(.42)); q.stroke();
        q.save(); q.translate(X(-6.2), y(.86)); q.scale(g ? 1 : -1, g ? -1 : 1); q.fillStyle = css(REG.PRUNE); q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '900 104px "Lilita One",Nunito,sans-serif'; q.fillText('AIR ZIBOU', g ? 90 : -90, 0); q.font = '800 30px Nunito,sans-serif'; q.fillText('on vole tout doux', g ? 560 : -560, 14); q.restore();
      });
      function rr(x, y, w, h, r) { q.beginPath(); if (q.roundRect) q.roundRect(x, y, w, h, r); else q.rect(x, y, w, h); q.fill(); }
    });
  }
  var parts = null;
  function pieces() {   // fabriqué une fois, partagé par tous les avions de la compagnie
    if (parts) return parts; var f, g, i, k, P = [], N = [], T = [], nu = 28, y0 = REG.AXE; parts = {};
    for (k = 0; k < PROFIL.length; k++) for (i = 0; i <= nu; i++) { var s = PROFIL[k], a = i / nu * 2 * PI, e = PROFIL[max(0, k - 1)], d = PROFIL[min(PROFIL.length - 1, k + 1)], p = -(d[1] - e[1]) / (d[0] - e[0]), cy = -(d[2] - e[2]) / (d[0] - e[0]) * cos(a), l = hyp(1, p + cy); P.push(sin(a) * s[1], y0 + s[2] + cos(a) * s[1], s[0]); N.push(sin(a) / l, cos(a) / l, (p + cy) / l); T.push((s[0] + 18.2) / LZ, 1 - i / nu); }
    var X = []; for (k = 0; k < PROFIL.length - 1; k++) for (i = 0; i < nu; i++) { var o = k * (nu + 1) + i, n = o + nu + 1; X.push(o, n, n + 1, o, n + 1, o + 1); }
    g = new K.Geo(); g.setAttribute('position', new K.Attr(P, 3)); g.setAttribute('normal', new K.Attr(N, 3)); g.setAttribute('uv', new K.Attr(T, 2)); g.setIndex(X); parts.corps = g;
    parts.mCorps = propre(new K.Lambert({ map: livree(), color: 0xdcdce2 })); parts.mCoul = propre(new K.Lambert({ vertexColors: true })); parts.mVif = new K.Basic({ vertexColors: true });
    var C = REG.CREME, M = REG.MANGUE, Q = REG.PRUNE, G = 0x8d8a9c, D = 0x34304a; f = new Forge();
    [-1, 1].forEach(function (c) {
      var A = y0 - 1.25; function aile(x0, z0, z1, h0, e0, x1, z2, z3, h1, e1, col) { f.bloc([[c * x0, h0 - e0, z0], [c * x1, h1 - e1, z2], [c * x1, h1 - e1, z3], [c * x0, h0 - e0, z1], [c * x0, h0 + e0, z0], [c * x1, h1 + e1, z2], [c * x1, h1 + e1, z3], [c * x0, h0 + e0, z1]], col); }
      aile(1.4, -3.4, 4.6, A, .36, 6.2, .1, 4.9, A + .45, .25, C); aile(6.2, .1, 4.9, A + .45, .25, 15.6, 5.4, 7.6, A + 1.5, .1, C);
      aile(6.2, 4.9, 5.5, A + .47, .07, 15.6, 7.6, 7.95, A + 1.5, .04, Q); aile(1.4, 4.6, 5.3, A, .1, 6.2, 4.9, 5.5, A + .45, .08, Q);
      f.bloc([[c * 15.5, A + 1.42, 5.5], [c * 15.75, A + 1.42, 5.5], [c * 15.75, A + 1.42, 7.8], [c * 15.5, A + 1.42, 7.8], [c * 16.5, A + 3.7, 7.5], [c * 16.66, A + 3.7, 7.5], [c * 16.66, A + 3.7, 8.5], [c * 16.5, A + 3.7, 8.5]], M);
      aile(.5, 14.2, 17.4, y0 + 1.5, .17, 6.2, 17, 18.7, y0 + 2.1, .08, C); aile(.5, 17.4, 17.9, y0 + 1.5, .08, 6.2, 18.7, 19, y0 + 2.1, .04, Q);
      // les réacteurs : des gros, tout ronds
      var ex = c * 5.5, ey = y0 - 1.95; f.tube([[-4.6, 1.02], [-4.9, 1.14], [-4.6, 1.28]], ex, ey, M, 20); f.tube([[-4.6, 1.28], [-3.4, 1.36], [-1.6, 1.24], [-.6, 1]], ex, ey, Q, 20); f.tube([[-.7, .8], [.5, .52], [.9, .1]], ex, ey, G, 14); f.tube([[-4.1, .02], [-4.1, 1.06]], ex, ey, 0x221d30, 20);
      f.bloc([[ex - .16, ey + .9, -3], [ex + .16, ey + .9, -3], [ex + .16, ey + .7, .6], [ex - .16, ey + .7, .6], [ex - .16, A + .5, -.6], [ex + .16, A + .5, -.6], [ex + .16, A + .5, 2.4], [ex - .16, A + .5, 2.4]], C);
    });
    var t = y0 + 1.6; f.bloc([[-.2, t, 11.6], [.2, t, 11.6], [.2, t, 17.6], [-.2, t, 17.6], [-.1, t + 6.6, 17], [.1, t + 6.6, 17], [.1, t + 6.6, 19.6], [-.1, t + 6.6, 19.6]], Q); f.bloc([[-.16, t + .5, 17.5], [.16, t + .5, 17.5], [.16, t + .5, 18.2], [-.16, t + .5, 18.2], [-.09, t + 6.3, 19.5], [.09, t + 6.3, 19.5], [.09, t + 6.3, 20.1], [-.09, t + 6.3, 20.1]], M);
    f.boule(1, 0, y0 - 2, 1.2, Q, 2, .85, 5.4); parts.ailes = f;
    // le train d'atterrissage
    f = new Forge(); [[-2.7, 2.2, .55], [2.7, 2.2, .55], [0, -12.4, .42]].forEach(function (q, n) { f.boite(.22, 2.2, .22, q[0], 1.4, q[1], G); f.boite(n < 2 ? 1.1 : .7, .14, .14, q[0], q[2], q[1], G); (n < 2 ? [[-.42, -.5], [.42, -.5], [-.42, .6], [.42, .6]] : [[-.26, 0], [.26, 0]]).forEach(function (w) { roue(f, q[0] + w[0], q[2], q[1] + w[1], q[2], .3); }); }); parts.train = f;
    function roue(f, x, y, z, r, l) { var c = teinte(D), c2 = teinte(0xd8d4e0), nn = 14; for (var i = 0; i < nn; i++) { var a = i / nn * 2 * PI, b = (i + 1) / nn * 2 * PI, p = [0, cos(a), sin(a)], q = [0, cos(b), sin(b)], A = function (s, u, k) { return [x + s * l / 2, y + u[1] * r * k, z + u[2] * r * k]; }; f.tri(A(-1, p, 1), A(1, q, 1), A(1, p, 1), p, q, p, c); f.tri(A(-1, p, 1), A(-1, q, 1), A(1, q, 1), p, q, q, c); [-1, 1].forEach(function (s) { var N = [s, 0, 0], O = [x + s * l / 2, y, z], O2 = [x + s * (l / 2 + .02), y, z]; if (s > 0) { f.tri(O, A(s, p, 1), A(s, q, 1), N, N, N, c); f.tri(O2, [O2[0], y + p[1] * r * .5, z + p[2] * r * .5], [O2[0], y + q[1] * r * .5, z + q[2] * r * .5], N, N, N, c2); } else { f.tri(O, A(s, q, 1), A(s, p, 1), N, N, N, c); f.tri(O2, [O2[0], y + q[1] * r * .5, z + q[2] * r * .5], [O2[0], y + p[1] * r * .5, z + p[2] * r * .5], N, N, N, c2); } }); } }
    // les pales : un seul dessin par moteur
    f = new Forge(); for (i = 0; i < 12; i++) f.boite(.2, .8, .05, sin(i * PI / 6) * .58, cos(i * PI / 6) * .58, 0, i % 3 ? 0xb9b4c8 : 0xe8e4f0, 0, .5, -i * PI / 6); f.boule(.28, 0, 0, -.1, M, 1, 1, 1.5); parts.pales = f;
    f = new Forge(); f.boule(.16, -16.6, y0 + 2.4, 8, 0xff3a3a); f.boule(.16, 16.6, y0 + 2.4, 8, 0x3aff7a); f.boule(.2, 0, y0 + 2.55, -2, 0xff5a5a); f.boite(.3, .16, .1, -1, y0 - 1.1, -3.5, 0xfff6c8); f.boite(.3, .16, .1, 1, y0 - 1.1, -3.5, 0xfff6c8); parts.feux = f;
    ['ailes', 'train', 'pales', 'feux'].forEach(function (k) { parts[k] = parts[k].maille(k === 'feux' ? parts.mVif : parts.mCoul, k === 'ailes'); });
    parts.mQueue = propre(new K.Lambert({ map: toile(256, 256, function (q) { zibou(q, 128, 132, 1.7); }), transparent: true, alphaTest: .4, side: 2 })); parts.gQueue = new K.Plan(3.3, 3.3); return parts;
  }
  AE.avion = function (k) {
    K = k; var p = pieces(), g = new K.Group(), u = g.userData, c; function copie(m) { var n = new K.Mesh(m.geometry, m.material); n.castShadow = m.castShadow; n.receiveShadow = m.receiveShadow; n.userData.mcReal = 1; g.add(n); return n; }
    c = new K.Mesh(p.corps, p.mCorps); c.castShadow = c.receiveShadow = true; c.userData.mcReal = 1; g.add(c); u.corps = c; u.ailes = copie(p.ailes); u.train = copie(p.train); u.feux = copie(p.feux); u.pales = [-5.5, 5.5].map(function (x) { var m = copie(p.pales); m.position.set(x, REG.AXE - 1.95, -4.3); return m; });
    [-1, 1].forEach(function (s) { var m = new K.Mesh(p.gQueue, p.mQueue); m.position.set(s * .19, REG.AXE + 4.6, 16.6); m.rotation.y = s * PI / 2; m.rotation.order = 'YXZ'; m.rotation.x = -.02; m.userData.mcReal = 1; g.add(m); });
    g.rotation.order = 'YXZ'; u.mcHD = 1; return g;
  };

  // ---------- 4. la cabine ----------
  var PEAUX = [0xf2c79a, 0x8a5a3a, 0xd9a074, 0xf6d7b8, 0x6a4228], HABITS = [0xe85a4a, 0x3a8ad0, 0x4aa86a, 0xf0c040, 0xd25a9a, 0x7a5ac8, 0xff8a3a, 0x3ab0a8, 0xf4f0e8, 0x5a6a80], CHEV = [0x3a2412, 0x1a1420, 0xc8813a, 0xe8d8a0, 0xd8d8e0, 0x8a3a20];
  function passager(f, x, y, z, r, leve, petit) {   // assis, regarde vers l'avant (-z)
    var p = PEAUX[bas(r() * 5)], h = HABITS[bas(r() * 10)], c = CHEV[bas(r() * 6)], e = petit ? .78 : 1, b = HABITS[bas(r() * 10)], t = bas(r() * 5);
    f.boule(.3 * e, x, y + .4 * e, z + .05, h, .8, 1.25, .62); f.boite(.16 * e, .15, .5 * e, x - .12 * e, y + .1, z - .25, b); f.boite(.16 * e, .15, .5 * e, x + .12 * e, y + .1, z - .25, b); f.boite(.14, .36, .14, x - .12 * e, y - .1, z - .46 * e, b); f.boite(.14, .36, .14, x + .12 * e, y - .1, z - .46 * e, b);
    var ty = y + .98 * e; f.boule(.235, x, ty, z, p, .95, 1.06, 1); f.boule(.255, x, ty + .035, z + .03, c, 1, 1.06, 1, .5); if (t === 1) f.boule(.13, x, ty + .2, z + .2, c); if (t === 2) { f.boule(.1, x - .25, ty - .05, z + .05, c, 1, 1.7, 1); f.boule(.1, x + .25, ty - .05, z + .05, c, 1, 1.7, 1); } if (t === 3) f.boite(.42, .1, .5, x, ty + .2, z - .05, HABITS[bas(r() * 10)]);
    [-.09, .09].forEach(function (k) { f.boule(.05, x + k, ty + .02, z - .205, 0xffffff, 1, 1.2, .5); f.boule(.028, x + k, ty + .01, z - .235, 0x14101c); }); f.boite(.09, .028, .02, x, ty - .115, z - .222, 0xa84a4a); f.boite(.05, .028, .02, x - .06, ty - .1, z - .218, 0xa84a4a, 0, 0, -.6); f.boite(.05, .028, .02, x + .06, ty - .1, z - .218, 0xa84a4a, 0, 0, .6); f.boule(.035, x, ty - .035, z - .245, p);
    f.boule(.085, x - .27 * e, y + .42 * e, z - .08, h, 1, 2.1, 1); f.boule(.07, x - .24 * e, y + .22 * e, z - .26, p); if (!leve) { f.boule(.085, x + .27 * e, y + .42 * e, z - .08, h, 1, 2.1, 1); f.boule(.07, x + .24 * e, y + .22 * e, z - .26, p); if (t === 4) { f.boite(.34, .24, .03, x, y + .46, z - .36, 0xffffff, .5); f.boite(.36, .26, .02, x, y + .455, z - .345, 0x3a8ad0, .5); } }
    return h;
  }
  var COLS = [-1.66, -.9, .9, 1.66];
  AE.LEVES = [[1, 2], [4, 1], [7, 3], [10, 2]];   // rang, colonne de ceux qui demandent un plateau
  AE.LIBRE = [5, 0];                              // la place du joueur : au hublot, près de l'aile
  AE.cabine = function (k) {
    K = k; var f = new Forge(), g = new K.Group(), r = OC.outils.hasard(1204), y = REG.SOL, i, j, z0 = -11.4, z1 = 9.8, L = z1 - z0, zm = (z0 + z1) / 2, C = 0xf6efe2, P = REG.PRUNE, M = REG.MANGUE, z;
    f.boite(4.4, .1, L, 0, y - .05, zm, 0x6a5a88); f.boite(.9, .02, L, 0, y + .01, zm, 0x8a5ab0); for (z = z0 + .5; z < z1; z += 1.35) { f.boite(.05, .03, .5, -.44, y + .02, z, 0xffe9a0); f.boite(.05, .03, .5, .44, y + .02, z, 0xffe9a0); }
    [-1, 1].forEach(function (s) {   // les parois : une bande en bas, une en haut, des montants entre les hublots
      f.boite(.1, .95, L, s * 2.28, y + .47, zm, C); f.boite(.12, .1, L, s * 2.24, y + .93, zm, M); f.boite(.1, .34, L, s * 2.2, y + 1.85, zm, C, 0, 0, s * .2);
      for (i = -1; i <= 15; i++) { var zc = REG.RANG0 - .35 + i * REG.PAS + REG.PAS / 2; if (zc > z1) break; var v = i < 0 || i > 11; f.boite(.1, .76, v ? 1.35 : .6, s * 2.3, y + 1.32, zc, C); }
      f.boite(.1, .8, 2.4, s * 2.3, y + 1.32, z0 + 1, C);
      f.boite(.8, .42, L - 3.4, s * 1.66, y + 2.12, zm - .2, 0xfffaf0, 0, 0, s * .16); f.boite(.82, .05, L - 3.4, s * 1.64, y + 1.89, zm - .2, M, 0, 0, s * .16); for (i = 0; i < 11; i++) f.boite(.3, .05, .04, s * 1.27, y + 2.02, REG.RANG0 + i * REG.PAS + .6, 0xb8b0c8);
      f.boite(1.5, .08, L, s * .72, y + 2.42, zm, 0xfffaf0, 0, 0, s * -.06);
    });
    f.boite(.5, .05, L - 1, 0, y + 2.42, zm, 0xfff2c8);
    f.boite(1.7, 2.5, .1, -1.35, y + 1.25, z0 + .1, C); f.boite(1.7, 2.5, .1, 1.35, y + 1.25, z0 + .1, C); f.boite(1.1, .6, .1, 0, y + 2.2, z0 + .1, C); f.boite(1, 1.92, .08, 0, y + .96, z0 + .02, P); f.boule(.05, .36, y + .95, z0 + .1, M); f.boite(.5, .16, .04, 0, y + 2.1, z0 + .17, 0x2a9a5a);
    f.boite(4.4, 2.5, .1, 0, y + 1.25, z1 - .05, P); f.boite(3.2, .12, .12, 0, y + 1.9, z1 - .1, M);
    // l'office : les plateaux et les jus de mangue
    f.boite(.9, 1.05, 1.5, -1.72, y + .52, -9.9, 0xb8b0c8); f.boite(.94, .06, 1.54, -1.72, y + 1.07, -9.9, 0xe8e4f0); for (i = 0; i < 6; i++) { f.boite(.3, .03, .4, -1.9 + (i % 2) * .38, y + 1.12, -10.4 + bas(i / 2) * .5, M); f.boite(.1, .2, .1, -1.9 + (i % 2) * .38, y + 1.23, -10.4 + bas(i / 2) * .5, 0xff9a2a); }
    // la porte du fond, celle par où l'on saute
    f.boite(.06, 1.9, 1, 2.22, y + .98, 8.9, 0xfffaf0); f.boite(.05, .1, .5, 2.16, y + 1.1, 8.9, 0xd23b3b); f.boite(.05, .36, .36, 2.18, y + 1.55, 8.9, 0x9fd8ff); f.boite(.05, .12, .8, 2.18, y + 2.05, 8.9, 0x2a9a5a);
    var leves = [];
    for (i = 0; i < REG.SIEGES; i++) for (j = 0; j < 4; j++) {
      var x = COLS[j], zs = REG.RANG0 + i * REG.PAS, co = i % 4 === 3 ? M : P, t2 = i % 4 === 3 ? 0xc87a10 : 0x3a1a5a; f.boite(.66, .16, .6, x, y + .46, zs - .05, co); f.boite(.64, .84, .16, x, y + .92, zs + .32, co, .1); f.boite(.44, .26, .18, x, y + 1.42, zs + .36, 0xfffaf0, .1); f.boite(.1, .4, .5, x, y + .2, zs, 0x8d8a9c); [-.35, .35].forEach(function (k) { f.boite(.07, .09, .5, x + k, y + .7, zs - .02, t2); });
      var lv = AE.LEVES.findIndex(function (q) { return q[0] === i && q[1] === j; }); if (i === AE.LIBRE[0] && (j === AE.LIBRE[1] || j === AE.LIBRE[1] + 1)) continue; if (lv < 0 && r() < .16) continue;
      var h = passager(f, x, y + .54, zs, r, lv >= 0, i % 3 === 2 && j % 2); if (lv >= 0) { var b = new Forge(), q = new K.Group(); b.boule(.08, 0, .2, 0, h, 1, 2.4, 1); b.boule(.08, 0, .44, 0, PEAUX[lv % 5]); var bm = b.cuire().maille(parts.mVif); q.add(bm); q.position.set(x + .26, y + 1, zs - .04); g.add(q); leves[lv] = { g: q, x: x, z: zs }; }
    }
    g.add(f.cuire().maille(parts.mVif)); g.userData.leves = leves;
    g.visible = false; return g;
  };
  AE.poste = function (k) {   // le tableau de bord, vu du siège du pilote
    K = k; var f = new Forge(), g = new K.Group(), y = REG.SOL, z = -15.3, i; f.boite(3.1, .5, .5, 0, y + .62, z, 0x2f2a44, .35); f.boite(3.2, .1, .8, 0, y + .9, z - .16, 0x221d34); f.boite(.5, .5, 1.1, 0, y + .3, z + .8, 0x2f2a44); for (i = 0; i < 2; i++) { f.boite(.07, .36, .2, -.1 + i * .2, y + .66, z + .7, 0xd8d4e0, -.3); f.boite(.12, .1, .12, -.1 + i * .2, y + .85, z + .66, REG.MANGUE); } [-1.2, -.9, .9, 1.2].forEach(function (x, n) { f.boite(.1, .06, .04, x, y + .46, z + .3, [0x5aff8a, 0xffd34d, 0x5ac8ff, 0xff6a5a][n], .35); });
    f.boite(.07, .5, .07, -.72, y + .35, z + .62, 0x8d8a9c); f.boite(.5, .07, .07, -.72, y + .62, z + .6, REG.NUIT); f.boite(.07, .24, .08, -.96, y + .72, z + .6, REG.NUIT); f.boite(.07, .24, .08, -.48, y + .72, z + .6, REG.NUIT);
    [-1, 1].forEach(function (s) { f.boite(.12, 1.3, .12, s * 1.3, y + 1.5, z - .1, REG.CREME, .3, 0, s * .2); f.boite(.3, 1, 2.4, s * 1.72, y + .5, z + .9, REG.CREME); }); f.boite(.09, 1.1, .09, 0, y + 1.5, z - .35, REG.CREME, .4); f.boite(3, .3, .7, 0, y + 2.16, z + .1, REG.CREME, .25); g.add(f.cuire().maille(parts.mVif));
    var t = toile(512, 128, function () { }), m = new K.Mesh(new K.Plan(1.7, .42), new K.Basic({ map: t })); m.position.set(-.3, y + 1.12, z + .1); m.rotation.x = -.3; m.userData.mcReal = 1; g.add(m); g.userData.ecran = t; g.visible = false; return g;
  };

  // ---------- 5. les trajets (pilote automatique) ----------
  // un point : [x, hauteur, z, vitesse], dans le plan de la base (voir aeroport-lieu.js)
  var DEPART = [[-75, 22, -464, 0], [-62, 22, -464, 4], [-40, 22, -464, 9], [-20, 22, -465.5, 9], [-7, 22, -472, 7], [-3, 22, -485, 7], [-10, 22, -496, 7], [-22, 22, -500, 9], [-50, 22, -500, 22], [-100, 22, -500, 32], [-135, 22.2, -500, 38], [-175, 26, -500, 40], [-240, 37, -500, 42], [-320, 54, -498, 44]];
  var ARRIVEE = [[230, 66, -500, 42], [130, 45, -500, 40], [55, 29.5, -500, 36], [12, 23.4, -500, 33], [-14, 22, -500, 31], [-50, 22, -500, 27], [-110, 22, -500, 17], [-160, 22, -500, 10], [-182, 22, -499, 8], [-194, 22, -492, 7], [-196, 22, -480, 7], [-190, 22, -469, 7], [-176, 22, -464.5, 8], [-150, 22, -464, 11], [-105, 22, -464, 9], [-84, 22, -464, 4], [-75, 22, -464, 0]];
  var ESCALE = [[260, 70, -500, 42], [130, 45, -500, 40], [55, 29.5, -500, 36], [12, 23.4, -500, 33], [-14, 22, -500, 31], [-90, 22, -500, 24], [-190, 22, -500, 13], [-250, 22, -500, 9], [-272, 22, -497, 7], [-281, 22, -487, 7], [-278, 22, -473, 7], [-266, 22, -465, 7], [-256, 22, -464, 4], [-245, 22, -464, 0]];
  var REPART = [[-245, 22, -464, 0], [-236, 22, -464.5, 4], [-224, 22, -469, 7], [-217, 22, -480, 7], [-211, 22, -493, 7], [-198, 22, -500, 9], [-170, 22, -500, 20], [-110, 22, -500, 32], [-70, 22.2, -500, 38], [-30, 26, -500, 40], [60, 42, -500, 42], [180, 70, -520, 44], [330, 95, -640, 46]];
  var MILIEU = [
    [[225, 80, -30, 44], [196, 104, -130, 44], [226, 116, -240, 44], [310, 120, -350, 46], [420, 120, -470, 46], [520, 120, -640, 46], [610, 122, -860, 46], [710, 120, -1100, 46], [820, 116, -1290, 46], [896, 106, -1450, 44], [884, 92, -1570, 43], [806, 80, -1642, 43]],
    [[70, 84, -1640, 44], [-50, 110, -1560, 44], [-90, 122, -1430, 44], [-20, 118, -1290, 44], [120, 110, -1150, 44], [280, 108, -1000, 46], [470, 110, -830, 46], [660, 112, -640, 46], [830, 110, -430, 46], [950, 106, -250, 45], [1000, 98, -130, 43], [980, 88, -40, 43], [910, 76, 5, 43]],
    [[60, 98, -1640, 44], [-40, 130, -1580, 44], [-20, 164, -1480, 42], [100, 186, -1440, 40], [200, 192, -1500, 35], [250, 192, -1570, 33], [360, 188, -1600, 36], [560, 164, -1560, 42], [760, 128, -1560, 43], [840, 96, -1630, 43]]
  ];
  function decale(P, b) { var B = AE.BASES[b]; return P.map(function (p) { return [p[0] + B.DX, p[1], p[2] + B.DZ, p[3]]; }); }
  function trace(P) {   // une courbe lisse, un point tous les 2 m environ
    var X = [], i, k, s = 0; for (i = 0; i < P.length - 1; i++) {
      var a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)], l = hyp(c[0] - b[0], c[1] - b[1], c[2] - b[2]), n = max(1, Math.round(l / 2)), t1 = Math.sqrt(hyp(b[0] - a[0], b[2] - a[2])) || 1, t2 = Math.sqrt(hyp(c[0] - b[0], c[2] - b[2])) || 1, t3 = Math.sqrt(hyp(d[0] - c[0], d[2] - c[2])) || 1, m1 = [], m2 = [];
      for (k = 0; k < 3; k++) { m1[k] = i ? t2 * ((b[k] - a[k]) / t1 - (c[k] - a[k]) / (t1 + t2) + (c[k] - b[k]) / t2) : c[k] - b[k]; m2[k] = i < P.length - 2 ? t2 * ((c[k] - b[k]) / t2 - (d[k] - b[k]) / (t2 + t3) + (d[k] - c[k]) / t3) : c[k] - b[k]; }
      for (var j = 0; j < n; j++) { var u = j / n, u2 = u * u, u3 = u2 * u, q = [0, 1, 2].map(function (k) { return (2 * u3 - 3 * u2 + 1) * b[k] + (u3 - 2 * u2 + u) * m1[k] + (3 * u2 - 2 * u3) * c[k] + (u3 - u2) * m2[k]; }); if (b[1] === 22 && c[1] === 22) q[1] = 22; q[1] = max(22, q[1]); X.push([q[0], q[1], q[2], b[3] + (c[3] - b[3]) * u]); }
    }
    X.push(P[P.length - 1].slice()); X.forEach(function (p, i) { if (i) s += hyp(p[0] - X[i - 1][0], p[1] - X[i - 1][1], p[2] - X[i - 1][2]); p[4] = s; }); X.L = s; return X;
  }
  var faits = {};
  AE.trajet = function (nom) {   // '01' aller, '10' retour, 'saut', 'escale', 'repart'
    if (faits[nom]) return faits[nom]; var P; if (nom === '01') P = decale(DEPART, 0).concat(MILIEU[0], decale(ARRIVEE, 1)); else if (nom === '10') P = decale(DEPART, 1).concat(MILIEU[1], decale(ARRIVEE, 0)); else if (nom === 'saut') P = decale(DEPART, 1).concat(MILIEU[2], decale(ARRIVEE, 1)); else P = decale(nom === 'escale' ? ESCALE : REPART, 0); return faits[nom] = trace(P);
  };
  // où en est-on à s mètres du départ ? q = { x, y, z, v, yaw, pitch }
  AE.sur = function (X, s, q) {
    s = borne(s, 0, X.L); var a = q.i || 0, b; if (a >= X.length - 1 || X[a][4] > s) a = 0; while (a < X.length - 2 && X[a + 1][4] <= s) a++; q.i = a; b = X[a + 1]; a = X[a]; var k = (s - a[4]) / (b[4] - a[4] || 1); q.x = a[0] + (b[0] - a[0]) * k; q.y = a[1] + (b[1] - a[1]) * k; q.z = a[2] + (b[2] - a[2]) * k; q.v = a[3] + (b[3] - a[3]) * k;
    var e = X[max(0, q.i - 3)], f = X[min(X.length - 1, q.i + 4)], h = hyp(f[0] - e[0], f[2] - e[2]); q.yaw = Math.atan2(-(f[0] - e[0]), -(f[2] - e[2])); q.pitch = Math.atan2(f[1] - e[1], h || 1); return q;
  };

  // ---------- 6. le véhicule ----------
  // mode : 'porte' (garé), 'auto' (trajet), 'pilote' (le joueur vole). base = l'aéroport où il est garé.
  function Ligne(O) {
    K = O.K; var self = this; this.O = O; this.game = O.game; this.kind = 'liner'; this.name = 'le Grand Zibou'; this.enterR = .01; this.exitOff = 6; this.radius = 2.5; this.heavy = true; this.armorMul = 0; this.fixed = true;
    this.d = { siege: { x: -.9, y: REG.SOL + 1.1, z: -8.6 } }; K.sieges.liner = { hide: true }; K.boutons.liner = [null, null, 'Turbo', null];
    this.pos = new K.V3(); this.vel = new K.V3(); this.yaw = 0; this.pitch = 0; this.roll = 0; this.speed = 0; this.vy = 0; this.yawRate = 0; this.mode = 'porte'; this.base = 0; this.s = 0; this.q = {}; this.regard = { yaw: 0, pitch: 0 }; this.cab = { x: 0, z: 7, assis: true }; this.ext = false;
    this.model = AE.avion(K); O.game.scene.add(this.model); this.camPos = new K.V3(); this.camDir = new K.V3(0, 0, -1); this.v1 = new K.V3(); this.v2 = new K.V3(); this.v3 = new K.V3(); this.garer(0);
    this._p0 = this.model.position.clone(); this._p1 = this._p0.clone(); this._q0 = this.model.quaternion.clone(); this._q1 = this._q0.clone(); void self;
  }
  AE.Ligne = Ligne; var A = Ligne.prototype;
  A.porte = function (b) { var B = AE.BASES[b == null ? this.base : b]; return { x: AE.PLAN.PORTE[0] + B.DX, z: AE.PLAN.PORTE[1] + B.DZ }; };
  A.garer = function (b) { var p = this.porte(b); this.base = b; this.mode = 'porte'; this.pos.set(p.x, 22, p.z); this.yaw = -PI / 2; this.pitch = this.roll = this.speed = this.vy = this.yawRate = this.s = 0; this.panne = 0; this._snap = true; this.spawn = { x: p.x, y: 22, z: p.z, yaw: this.yaw }; this.place(); };
  A.reset = function () { this.garer(this.base); };
  A.place = function () { this.model.position.copy(this.pos); this.model.rotation.set(this.pitch, this.yaw, this.roll, 'YXZ'); };
  A.partir = function (nom, arrivee, suite) { this.nom = nom; this.X = AE.trajet(nom); this.s = 0; this.q = {}; this.mode = 'auto'; this.vers = arrivee; this.suite = suite || null; this.speed = .2; };
  A.aligner = function (b) { var B = AE.BASES[b]; this.mode = 'pilote'; this.base = b; this.pos.set(-16 + B.DX, 22, -500 + B.DZ); this.yaw = PI / 2; this.pitch = this.roll = this.speed = this.vy = this.yawRate = 0; this.vole = false; this.touche = 0; this._snap = true; this._cam = 0; this.place(); };
  A.enVol = function () { return this.pos.y > 23.2; };
  A.reste = function () { return this.mode === 'auto' ? this.X.L - this.s : 0; };
  A.sol = function () { var W = this.game.world, p = this.pos, t = W.topAt(p.x, p.z, p.y + 1, p.y - 90), h = t > -900 ? t + 1 : -99; if (OC.eau(p.x, OC.MER - .4, p.z)) h = max(h, 22); return h; };
  A.update = function (dt, inp, moi) {
    var u = this.model.userData, g = this.game, n = this.O.I.mode === 'playing';
    if (moi && n && !this.ext && this.role === 'passager') this.marcher(dt, inp); else if (moi && n) { var m = K.reglages.sensitivity * (inp.locked ? 1 : 1.2); this.regard.yaw -= inp.mouse.dx * m; this.regard.pitch = borne(this.regard.pitch - inp.mouse.dy * m, -1, .8); if (this.role === 'pilote' && abs(inp.mouse.dx) < .5) { this.regard.yaw = angle(this.regard.yaw) * Math.exp(-dt * .9); this.regard.pitch *= Math.exp(-dt * .9); } }
    if (this.mode === 'auto') this.auto(dt); else if (this.mode === 'pilote') this.piloter(dt, inp, moi && n);
    if (!this._p0) return; this.place(); this._p0.copy(this._p1); this._q0.copy(this._q1); this._p1.copy(this.model.position); this._q1.copy(this.model.quaternion); if (this._snap || this._p0.distanceToSquared(this._p1) > 36) { this._p0.copy(this._p1); this._q0.copy(this._q1); this._snap = false; }
    var vit = this.mode === 'porte' ? 0 : 6 + this.speed * .7; u.pales[0].rotation.z += dt * vit; u.pales[1].rotation.z += dt * (this.panne ? 2 + 2 * sin(this.O.t * 9) : vit); u.train.visible = this.pos.y < 48; u.feux.visible = this.O.t % 1.4 < .9;
    if (moi && g.audio.setEngine) g.audio.setEngine('plane', this.mode === 'porte' ? .05 : min(.75, .14 + this.speed / REG.TURBO * (this.role === 'passager' && !this.ext ? .35 : .6)));
    if (this.panne && g.effects.puff && Math.random() < dt * 16) { var v = this.v1.set(5.5, REG.AXE - 1.95, 1.4); this.model.updateMatrixWorld(true); this.model.localToWorld(v); g.effects.puff(v.clone(), { n: 1, color: Math.random() < .3 ? 0xff7ab0 : 0x6a6478, size: .8, grow: 2.4, life: 1.6, rise: 1, spread: .5, alpha: .6 }); }
  };
  A.auto = function (dt) {
    var q = this.q, X = this.X; if (this.attend && this.attend(this)) { this.speed = max(.11, this.speed - 9 * dt); if (this.speed < .2) return; }
    AE.sur(X, this.s, q); var c = max(1.2, q.v); this.speed += borne(c - this.speed, -9 * dt, 8 * dt); this.s += this.speed * dt; AE.sur(X, this.s, q);
    var w = angle(q.yaw - this.yaw) / max(dt, .001); this.yaw = q.yaw; this.pos.set(q.x, q.y, q.z); var air = q.y > 22.4; this.pitch += ((air ? q.pitch + .03 : this.s > 60 && this.s < X.L - 200 && this.speed > 34 ? .05 : 0) - this.pitch) * min(1, dt * 2.5); this.roll += ((air ? borne(w * 1.1, -.42, .42) : 0) - this.roll) * min(1, dt * 1.6);
    if (this.s >= X.L - .05) { var f = this.suite; if (this.escale) { this.mode = 'pause'; this.speed = 0; } else this.garer(this.vers); this.suite = null; if (f) f(); }
  };
  // le pilotage : Z = gaz puis monter, S = descendre / freiner au sol, Q et D = tourner, Maj = turbo. On ne peut pas s'écraser.
  A.piloter = function (dt, inp, moi) {
    dt = min(dt, .05); var av = 0, tr = 0, tu = false, p = this.pos, sol = this.sol(), auSol = p.y <= sol + .25, W = this.game.world;
    if (moi) { av = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') ? 1 : 0); tr = (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0) - (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0); if (inp.stick && (abs(inp.stick.x) > .15 || abs(inp.stick.y) > .15)) { av = -inp.stick.y; tr = -inp.stick.x; } tu = inp.down('ShiftLeft') || inp.down('ShiftRight'); }
    var c = auSol ? (av > .2 && !this.touche ? REG.CROISIERE : this.touche || av < -.2 ? 0 : max(0, this.speed - 2)) : this.panne ? 38 : tu ? REG.TURBO : p.y - sol < 26 && av <= 0 ? 34 : REG.CROISIERE; this.speed += borne(c - this.speed, -(auSol ? REG.FREIN : 7) * dt, REG.ACCEL * dt); if (!auSol) this.speed = max(REG.LENT, this.speed);
    if (this.speed >= REG.DECOLLE && !this.touche) { if (abs(av) > .15) this.pitch += av * REG.MONTE * dt; else this.pitch += (0 - this.pitch) * min(1, dt * 1.3); this.pitch = borne(this.pitch, -.3, .32); if (auSol && this.pitch < 0) this.pitch = 0; } else this.pitch += (0 - this.pitch) * min(1, dt * 3);
    // l'aide à l'atterrissage : l'avion se met dans l'axe tout seul quand on y est presque, et il arrondit près du sol
    var b = this.piste(), aide = 0; if (!auSol && b && b.axe && abs(tr) < .2) aide = borne(angle(PI / 2 - borne(b.dz * .028, -.75, .75) - this.yaw) * 1.6, -.5, .5); this.aide = !!aide;
    if (!auSol && b && b.axe && abs(av) < .2) { var voulu = sol + borne((b.dx + 45) * .085, -.5, 60), pv = borne((voulu - p.y) * .05 - .06, -.24, .16); if (b.dx < -40) pv = -.07; this.pitch += borne(pv - this.pitch, -.5 * dt, .5 * dt) * 1.6; }
    if (this.panne && !auSol) tr -= .22;   // le moteur droit tousse : l'avion tire à droite
    var h = tr * REG.VIRAGE * (auSol ? min(1, this.speed / 9) * .8 : 1) + aide; this.yawRate += (h - this.yawRate) * min(1, dt * (auSol ? 7 : 2.2)); this.yaw += this.yawRate * dt;
    var vy = this.speed * sin(this.pitch); if (!auSol && p.y - sol < 13 && vy < -3.2) { this.pitch += (-.075 - this.pitch) * min(1, dt * 2.6); } if (!auSol && p.y > 205 && this.pitch > 0) this.pitch *= Math.exp(-dt * 4);
    this.vyM = (this.vyM || 0) + (vy - (this.vyM || 0)) * min(1, dt * 5); if (!auSol && p.y - sol < 2.6 && this.pitch < -.06) this.pitch += .22 * dt;
    var hx = -sin(this.yaw) * cos(this.pitch), hz = -cos(this.yaw) * cos(this.pitch), d = this.speed * dt, nx = p.x + hx * d, nz = p.z + hz * d, ny = p.y + sin(this.pitch) * d; this.vyAv = vy;
    var mur = [[9, 2], [18, 3.5], [3, 2.5, 9], [3, 2.5, -9]].some(function (q) { var l = q[2] || 0; return W.solid(nx + hx * q[0] - hz * l, ny + q[1], nz + hz * q[0] + hx * l); });
    if (mur && (!auSol || this.vole)) { this.pitch = .32; p.y += 16 * dt; this.choc('🦉 Hop ! Zibou saute par-dessus l\'obstacle'); } else if (mur) { this.speed = min(this.speed, 1); this.yaw += dt * .6; } else { p.x = nx; p.z = nz; }
    p.y = mur && !auSol ? max(p.y, ny) : this.vole && auSol && this.pitch < .05 ? sol : ny; sol = this.sol();
    if (p.y <= sol) {
      if (this.vole) { if (b && b.dessus && abs(angle(PI / 2 - this.yaw)) < .6 || b && b.dessus && abs(angle(-PI / 2 - this.yaw)) < .6) { this.vole = false; this.touche = 1; this.pose = { vy: abs(this.vyM), dz: abs(b.dz), b: b.b }; this.O.son('slam', { vol: .4 }); var self = this; [-3, 3].forEach(function (k) { if (self.game.effects.puff) self.game.effects.puff(new K.V3(p.x, 22.3, p.z + k), { n: 8, color: 0xe8e4f0, size: 1, grow: 2.6, life: 1, rise: 1, spread: 1.4, alpha: .6 }); }); } else { this.pitch = .3; p.y = sol + .6; this.speed = max(this.speed, 36); this.choc(OC.eau(p.x, OC.MER - .4, p.z) ? '💦 Les pieds dans l\'eau ! On remonte' : '🦉 Ce n\'est pas la piste ! On remonte'); } }
      else { p.y = sol; if (this.pitch < 0) this.pitch = 0; }
    } else if (p.y > sol + 2.5) { this.vole = true; this.touche = 0; }
    this.depuis = this.vole ? (this.depuis || 0) + dt : 0;
    if (this.touche && this.speed < .3) { this.touche = 2; }
    this.roll += ((auSol ? 0 : borne(this.yawRate * .85, -.42, .42)) - this.roll) * min(1, dt * 2); if (this.panne && !auSol) this.roll += sin(this.O.t * 7) * .0015;
  };
  A.choc = function (t) { var I = this.O.I; if (I.time < (this.chT || 0)) return; this.chT = I.time + 2; this.game.effects.addShake(.3); this.O.son('hit'); this.O.toast(t, '#ffe0a0', true); };
  // la piste la plus proche : dessus = on est au-dessus, axe = on arrive bien par l'est, dz = écart (vers le sud = positif)
  A.piste = function () { var p = this.pos, r = null; AE.BASES.forEach(function (B, i) { var P = AE.PLAN.PISTE, x0 = P[0] + B.DX, x1 = P[1] + B.DX, z = P[2] + B.DZ, dz = p.z - z; if (abs(dz) < 130 && p.x > x0 - 60 && p.x < x1 + 620) r = { b: i, dz: dz, dx: p.x - x1, dessus: abs(dz) < 12.5 && p.x > x0 - 4 && p.x < x1 + 6, axe: abs(dz) < 95 && p.x > x0 + 70 && p.x < x1 + 400 && abs(angle(PI / 2 - this.yaw)) < 1.15 && !(this.base === i && this.depuis < 20) }; }, this); return r; };

  // ---- la cabine : on s'assoit, on se lève, on marche dans l'allée
  A.marcher = function (dt, inp) {
    var R = this.regard, c = this.cab, m = K.reglages.sensitivity * (inp.locked ? 1 : 1.2); R.yaw -= inp.mouse.dx * m; R.pitch = borne(R.pitch - inp.mouse.dy * m, -1.1, 1); if (c.assis) return; var n = (inp.down('KeyW') ? 1 : 0) - (inp.down('KeyS') ? 1 : 0), l = (inp.down('KeyD') ? 1 : 0) - (inp.down('KeyA') ? 1 : 0), fl = (inp.down('ArrowLeft') ? 1 : 0) - (inp.down('ArrowRight') ? 1 : 0); R.yaw += fl * 2 * dt; if (inp.down('ArrowUp')) n = 1; if (inp.down('ArrowDown')) n = -1; if (inp.stick && (inp.stick.x || inp.stick.y)) { n = -inp.stick.y; l = inp.stick.x; }
    var x = -sin(R.yaw) * n + cos(R.yaw) * l, z = -cos(R.yaw) * n - sin(R.yaw) * l, v = 2.9 * dt; c.pas = (c.pas || 0) + min(1, hyp(x, z)) * dt * 9; c.z = borne(c.z + z * v, -10.7, 9.1); var lg = c.z < -8.9 || c.z > 8.2 ? 1 : .2; c.x = borne(c.x + x * v, -lg, lg);
  };
  A.asseoir = function (o) { var c = this.cab; c.assis = o; if (o) { c.x = COLS[AE.LIBRE[1]]; c.z = REG.RANG0 + AE.LIBRE[0] * REG.PAS; } else { c.x = -.1; c.z = REG.RANG0 + AE.LIBRE[0] * REG.PAS; } };
  A.camera = function (cam, dt) {
    var g = this.game, m = this.model, R = this.regard, v = this.v1, f = 72; g.vehicles.render(); m.updateMatrixWorld(true); cam.up.set(0, 1, 0);
    var dedans = !this.ext, pa = this.role === 'passager'; if (this.interieur) this.interieur.visible = pa && dedans; if (this.cockpit) this.cockpit.visible = !pa && dedans;
    if (dedans) {
      var c = this.cab; if (pa) v.set(c.x - (c.assis ? .12 : 0), REG.SOL + (c.assis ? 1.46 : 1.72 + abs(sin(c.pas || 0)) * .035), c.z - (c.assis ? .2 : 0)); else v.set(-.72, REG.SOL + 1.56, -14.1); m.localToWorld(v); cam.position.copy(v);
      cam.quaternion.copy(m.quaternion); var e = this.e || (this.e = new K.Group()); e.rotation.set(R.pitch, R.yaw, 0, 'YXZ'); cam.quaternion.multiply(e.quaternion); f = pa ? 74 : 68; this._cam = 0;
    } else {
      var a = this.yaw + R.yaw, pi = borne(-.16 + R.pitch + this.pitch * .5, -1.1, .5), d = 36; v.set(m.position.x, m.position.y + 5.5, m.position.z); var w = this.v2.set(-sin(a) * cos(pi), sin(pi), -cos(a) * cos(pi)), q = this.v3.copy(v).addScaledVector(w, -d); q.y = max(q.y, 23.4 + (this.pos.y > 30 ? 2 : 0));
      if (!this._cam) { cam.position.copy(q); this._cam = 1; } cam.position.lerp(q, min(1, dt * 6)); var ec = cam.position.distanceTo(q); if (ec > 7) cam.position.lerp(q, 1 - 7 / ec); cam.lookAt(w.multiplyScalar(26).add(v)); cam.rotateZ(this.roll * .16); f = 70 + this.speed * .16;
    }
    cam.fov += (f - cam.fov) * min(1, dt * 5); cam.updateProjectionMatrix(); this.camPos.copy(cam.position); cam.getWorldDirection(this.camDir);
  };
  A.aimDir = function (o) { return (o || new K.V3()).copy(this.camDir); };

  // ---------- 7. le parachute ----------
  AE.voile = function (k) {
    K = k; var f = new Forge(), nu = 9, nv = 4, C = [REG.PRUNE, REG.MANGUE, REG.CREME]; function pt(i, j, e) { var a = (i / nu - .5) * 1.9, r = 4.2 + e; return [sin(a) * r * 1.12, 4.1 + cos(a) * r - 4.2 + 2.6, -1.3 + j / nv * 2.7 + abs(a) * .25]; }
    for (var i = 0; i < nu; i++) { var c = C[[0, 1, 0, 2, 1, 2, 0, 1, 0][i]]; for (var j = 0; j < nv; j++) { var b = .12 + .2 * sin((j + .5) / nv * PI), P = [pt(i, j, 0), pt(i + 1, j, 0), pt(i + 1, j + 1, 0), pt(i, j + 1, 0), pt(i, j, b), pt(i + 1, j, b), pt(i + 1, j + 1, b), pt(i, j + 1, b)]; f.bloc(P, c); } }
    for (i = 0; i <= nu; i += 1) [0, nv].forEach(function (j) { var p = pt(i, j, 0), s = p[0] < 0 ? -.2 : .2, a = [s, 1.5, 0], e = .018; f.quad([a[0] - e, a[1], a[2]], [a[0] + e, a[1], a[2]], [p[0] + e, p[1], p[2]], [p[0] - e, p[1], p[2]], 0xf0e8dc); f.quad([p[0] - e, p[1], p[2]], [p[0] + e, p[1], p[2]], [a[0] + e, a[1], a[2]], [a[0] - e, a[1], a[2]], 0xf0e8dc); });
    f.boite(.42, .5, .2, 0, 1.15, .26, REG.PRUNE); var g = new K.Group(); g.add(f.maille((parts || pieces()).mCoul, true)); g.rotation.order = 'YXZ'; g.visible = false; return g;
  };
})();
