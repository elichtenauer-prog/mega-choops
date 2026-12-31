/* MEGA CHOOPS - Le Goéland : LES IMAGES (navire-modele.js)
   Dehors : la coque lisse, le pont d'envol, l'îlot, les tourelles, les radars. Matières du jeu, donc jour, nuit et ombres.
   Dedans : les murs sont tirés du plan (navire-plan.js), les lampes sont calculées une fois puis « cuites » dans les couleurs :
   une salle de 20 meubles = 1 seul dessin, donc le téléphone suit. La couleur des matières du dedans sert d'interrupteur (panne, alerte rouge). */
(function () {
  'use strict';
  var OC = window.MCOcean, P = OC && OC.navirePlan; if (!P) return;
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, floor = Math.floor, hyp = Math.hypot, Y = P.Y, G = P.G, F = P.F, R = P.R, SALLES = P.SALLES, PAR = P.PAR;
  var K, H, T, X = OC.navireModele = {};
  function has(i, j) { var n = sin(i * 127.1 + j * 311.7) * 43758.5453; return n - floor(n); }
  var GRIS = 0x8d99a3, GRIS2 = 0x77838d, GRISC = 0xa9b4bc, FONCE = 0x3b444d, NOIR = 0x20252b, BLANC = 0xeef2f4, JAUNE = 0xf2c230, ROUGE = 0xc8342c, ORANGE = 0xe8762c, BOIS = 0x9a6a3c, CUIR = 0x6b3a2a, VERT = 0x4d7a4a, BLEU = 0x2f6fb0, ACIER = 0xb4bec6;

  // ================================================= LES TOILES PEINTES =================================================
  function toile(l, h, f) { var c = document.createElement('canvas'); c.width = l; c.height = h; f(c.getContext('2d'), l, h); var t = new K.CanvasTex(c); t.colorSpace = 'srgb'; t.anisotropy = 4; return t; }
  function rep(t) { t.wrapS = t.wrapT = 1000; return t; }
  function texCoque() {   // le flanc : 180 m sur 18 m. x = de l'étrave à la poupe, y = de haut (31) en bas (13)
    var S = X.petit ? 2048 : 4096, e = S / 180, h = 512, ey = h / 18;
    return toile(S, h, function (c) {
      var yy = function (y) { return (31 - y) * ey; }, i, x, y;
      c.fillStyle = '#8f9ba5'; c.fillRect(0, 0, S, h); c.fillStyle = '#23272d'; c.fillRect(0, yy(22.6), S, yy(21.7) - yy(22.6)); c.fillStyle = '#8e2f2a'; c.fillRect(0, yy(21.7), S, h);
      for (i = 0; i < 420; i++) { x = floor(has(i, 1) * 45) * 4 * e; y = floor(has(i, 2) * 7) * 2.6 * ey; c.fillStyle = has(i, 3) > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.05)'; c.fillRect(x, y, 4 * e, 2.6 * ey); }
      c.strokeStyle = 'rgba(20,28,36,.34)'; c.lineWidth = 1.2; for (x = 0; x < 180; x += 4) { c.beginPath(); c.moveTo(x * e, 0); c.lineTo(x * e, h); c.stroke(); } for (y = 0; y < 18; y += 2.6) { c.beginPath(); c.moveTo(0, y * ey); c.lineTo(S, y * ey); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(0, y * ey + 1.6); c.lineTo(S, y * ey + 1.6); c.stroke(); c.strokeStyle = 'rgba(20,28,36,.34)'; }
      for (i = 0; i < 130; i++) { x = has(i, 5) * S; y = yy(30 - has(i, 6) * 6); var L = (1 + has(i, 7) * 3.4) * ey, g = c.createLinearGradient(0, y, 0, y + L); g.addColorStop(0, has(i, 8) > .55 ? 'rgba(124,66,34,.42)' : 'rgba(40,46,52,.3)'); g.addColorStop(1, 'rgba(90,60,40,0)'); c.fillStyle = g; c.fillRect(x, y, 1.5 + has(i, 9) * 4, L); }
      for (x = 36; x < 172; x += 3) { if (x > 125 && x < 136) continue; [25.6].concat(x > 48 ? [28.4] : []).forEach(function (q) { var r = .36 * ey; c.fillStyle = '#59646e'; c.beginPath(); c.arc(x * e, yy(q), r * 1.4, 0, TAU); c.fill(); c.fillStyle = (x * 7 + q | 0) % 4 ? '#ffe0a0' : '#1c2a38'; c.beginPath(); c.arc(x * e, yy(q), r, 0, TAU); c.fill(); }); }
      for (y = 15; y < 26; y++) { c.fillStyle = '#f4f7f8'; [12.5 + (28 - y) * .3, 176].forEach(function (q) { c.fillRect(q * e, yy(y), .55 * e, .12 * ey); }); }
    });
  }
  function texPont() {   // le pont d'envol : u de -19 à 19 (x), w de -38 à 88 (y)
    var S = X.petit ? 2048 : 3072, e = S / 126, l = Math.round(38 * e / 4) * 4;
    return toile(l, S, function (c) {
      var U = function (u) { return (u + 19) * e; }, W = function (w) { return (w + 38) * e; }, i;
      c.fillStyle = '#4a5259'; c.fillRect(0, 0, l, S);
      for (i = 0; i < 9000; i++) { c.fillStyle = has(i, 1) > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)'; c.fillRect(has(i, 2) * l, has(i, 3) * S, 2 + has(i, 4) * 3, 2 + has(i, 5) * 3); }
      c.strokeStyle = 'rgba(18,22,26,.5)'; c.lineWidth = 1.5; for (i = -36; i < 88; i += 6) { c.beginPath(); c.moveTo(0, W(i)); c.lineTo(l, W(i)); c.stroke(); } for (i = -18; i < 19; i += 6) { c.beginPath(); c.moveTo(U(i), 0); c.lineTo(U(i), S); c.stroke(); }
      // la piste, à bâbord de l'îlot
      var trait = function (u, w0, w1, ep, col, dash) { c.strokeStyle = col; c.lineWidth = ep * e; c.setLineDash(dash ? [dash * e, dash * e] : []); c.beginPath(); c.moveTo(U(u), W(w0)); c.lineTo(U(u), W(w1)); c.stroke(); c.setLineDash([]); };
      trait(-16.5, -36, 86, .35, '#f1f4f5'); trait(2.5, -36, 86, .35, '#f1f4f5'); trait(-7, -30, 84, .4, '#f1f4f5', 3); trait(5.5, -36, 86, .22, '#f2c230'); trait(5.9, -36, 86, .22, '#c8342c', .8);
      for (i = -15; i <= 1; i += 2) { trait(i, -36.5, -32, .8, '#f1f4f5'); trait(i, 82, 86.5, .8, '#f1f4f5'); }
      for (i = 0; i < 34; i++) { var q = -7 + (has(i, 6) > .5 ? 2.2 : -2.2) + has(i, 7) - .5, w = -20 + has(i, 8) * 80; c.fillStyle = 'rgba(14,16,18,.22)'; c.fillRect(U(q), W(w), .4 * e, (6 + has(i, 9) * 14) * e); }
      // les brins d'arrêt, les ronds d'hélicoptère
      [56, 61, 66, 71].forEach(function (w2) { c.fillStyle = '#15181b'; c.fillRect(U(-16), W(w2), 18 * e, .16 * e); c.fillStyle = '#f2c230'; c.fillRect(U(-16.8), W(w2) - .3 * e, .8 * e, .8 * e); c.fillRect(U(2.2), W(w2) - .3 * e, .8 * e, .8 * e); });
      [[11.5, 34, 'H'], [11.5, 52, 'H'], [11.5, 70, 'H']].forEach(function (r) { c.strokeStyle = '#f1f4f5'; c.lineWidth = .4 * e; c.beginPath(); c.arc(U(r[0]), W(r[1]), 5 * e, 0, TAU); c.stroke(); c.strokeStyle = '#f2c230'; c.lineWidth = .2 * e; c.beginPath(); c.arc(U(r[0]), W(r[1]), 4.2 * e, 0, TAU); c.stroke(); c.save(); c.translate(U(r[0]), W(r[1])); c.fillStyle = '#f1f4f5'; c.font = '900 ' + 4.6 * e + 'px Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(r[2], 0, 0); c.restore(); });
      c.save(); c.translate(U(-7), W(14)); c.fillStyle = 'rgba(241,244,245,.92)'; c.font = '900 ' + 11 * e + 'px Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('43', 0, 0); c.restore();
      // l'ascenseur des avions : bandes jaunes et noires
      c.save(); c.strokeStyle = '#f2c230'; c.lineWidth = .7 * e; c.strokeRect(U(-1), W(-34), 0, 0); c.restore();
      c.strokeStyle = 'rgba(241,244,245,.5)'; c.lineWidth = .3 * e; c.strokeRect(2, 2, l - 4, S - 4);
    });
  }
  function texSol() { return rep(toile(256, 256, function (c) { c.fillStyle = '#e6e8ea'; c.fillRect(0, 0, 256, 256); var i, j; for (i = 0; i < 16; i++) for (j = 0; j < 16; j++) { c.save(); c.translate(i * 16 + 8, j * 16 + 8); c.rotate((i + j) % 2 ? .78 : -.78); c.fillStyle = 'rgba(60,66,72,.2)'; c.fillRect(-4.5, -.6, 9, 2.6); c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-4.5, -1.3, 9, 1.6); c.restore(); } c.fillStyle = 'rgba(30,34,40,.55)'; c.fillRect(0, 0, 256, 2.5); c.fillRect(0, 0, 2.5, 256); c.fillRect(0, 128, 256, 1.5); for (i = 0; i < 60; i++) { c.fillStyle = 'rgba(70,60,50,.05)'; c.beginPath(); c.arc(has(i, 1) * 256, has(i, 2) * 256, 6 + has(i, 3) * 24, 0, TAU); c.fill(); } })); }
  function texMur() {   // 4 m sur 4 m : plinthe, bande, panneaux rivetés, tuyaux en haut
    return rep(toile(512, 512, function (c) {
      var i, j; c.fillStyle = '#dfe4e7'; c.fillRect(0, 0, 512, 512); c.fillStyle = 'rgba(40,52,64,.32)'; c.fillRect(0, 330, 512, 182); c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(0, 322, 512, 7); c.fillStyle = 'rgba(20,24,30,.7)'; c.fillRect(0, 486, 512, 26);
      for (i = 0; i < 4; i++) { c.fillStyle = 'rgba(20,28,36,.5)'; c.fillRect(i * 128, 40, 3, 446); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(i * 128 + 3, 40, 2, 446); for (j = 0; j < 9; j++) { c.fillStyle = 'rgba(40,48,56,.55)'; c.beginPath(); c.arc(i * 128 + 13, 60 + j * 50, 3.4, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(i * 128 + 12, 59 + j * 50, 1.6, 0, TAU); c.fill(); } }
      [[8, '#aeb7bd', 14], [26, '#c9a24a', 7], [36, '#8f9aa2', 10]].forEach(function (q) { var g = c.createLinearGradient(0, q[0], 0, q[0] + q[2]); g.addColorStop(0, '#ffffff'); g.addColorStop(.35, q[1]); g.addColorStop(1, '#4a525a'); c.fillStyle = g; c.fillRect(0, q[0], 512, q[2]); }); for (i = 0; i < 4; i++) { c.fillStyle = '#5a636b'; c.fillRect(i * 128 + 60, 4, 10, 46); }
      c.fillStyle = 'rgba(30,36,42,.35)'; c.fillRect(150, 120, 84, 60); c.fillStyle = 'rgba(245,248,250,.65)'; for (i = 0; i < 5; i++) c.fillRect(156, 127 + i * 11, 72, 4);
      for (i = 0; i < 26; i++) { var x = has(i, 1) * 512, y = 60 + has(i, 2) * 200, g2 = c.createLinearGradient(0, y, 0, y + 120); g2.addColorStop(0, 'rgba(110,70,40,.14)'); g2.addColorStop(1, 'rgba(110,70,40,0)'); c.fillStyle = g2; c.fillRect(x, y, 3 + has(i, 3) * 5, 120); }
    }));
  }
  function texPlafond() { return rep(toile(256, 256, function (c) { c.fillStyle = '#cfd5d9'; c.fillRect(0, 0, 256, 256); var i; [0, 128].forEach(function (y) { c.fillStyle = '#8d979f'; c.fillRect(0, y, 256, 18); c.fillStyle = '#f0f4f6'; c.fillRect(0, y + 2, 256, 3); }); for (i = 0; i < 256; i += 32) { c.fillStyle = 'rgba(40,46,52,.35)'; c.fillRect(i, 18, 2, 238); } [[60, '#b9c2c8', 14], [80, '#c86a3a', 7], [180, '#a7b1b8', 20]].forEach(function (q) { var g = c.createLinearGradient(0, q[0], 0, q[0] + q[2]); g.addColorStop(0, '#ffffff'); g.addColorStop(.4, q[1]); g.addColorStop(1, '#4d565e'); c.fillStyle = g; c.fillRect(0, q[0], 256, q[2]); }); })); }

  // ================================================= LE DEDANS : LES MURS =================================================
  var DECK = [['A', 13, 18], ['B', 18, 23], ['H', 23, 30], ['I', 30, 43]];
  function deckDe(y) { return y < 18 ? 0 : y < 23 ? 1 : y < 30 ? 2 : 3; }
  var TI = {};
  function teinte(c) { return TI[c] || (TI[c] = (function () { var q = new K.Couleur(c); return [q.r, q.g, q.b]; })()); }
  function lum(s, x, y, z, o) {   // la lumière d'une salle en un point
    o[0] = o[1] = o[2] = .3 * s.force; if (s.id === 'labo') { o[0] = .26; o[1] = .22; o[2] = .4; } var L = s.lampes, c = teinte(s.lum), gd = s.h > 5 ? 26 : 9;
    for (var i = 0; i < L.length; i++) { var q = L[i], dx = q[0] - x, dy = q[1] - y, dz = q[2] - z, d2 = dx * dx + dy * dy * .5 + dz * dz; if (d2 > 400) continue; var f = s.force * .92 / (1 + d2 / gd); o[0] += c[0] * f; o[1] += c[1] * f; o[2] += c[2] * f; }
    for (i = 0; i < 3; i++) if (o[i] > 1.25) o[i] = 1.25; return o;
  }
  function plein(u, y, w) { var v = P.lire(u, y, w); return v > 0 && v < 100 && P.F[P.idx(u, y, w)] === 0; }
  var FACES = [[0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
  function mursDe(d) {   // les 3 maillages d'un pont : sols, murs, plafonds
    var B = [0, 1, 2].map(function () { return { P: [], C: [], U: [], I: [], n: 0 }; }), o = [0, 0, 0], u, y, w, k, j;
    for (y = DECK[d][1]; y < DECK[d][2]; y++) for (w = P.W0; w <= P.W1; w++) for (u = P.U0; u <= P.U1; u++) {
      var i = P.idx(u, y, w); if (G[i] === 255 || (G[i] !== 0 && F[i] !== 1) || (G[i] !== 0 && !R[i])) continue; var s = SALLES[R[i]]; if (!s) continue;
      for (k = 0; k < 6; k++) {
        var n = FACES[k]; if (!plein(u + n[0], y + n[1], w + n[2])) continue;       // un mur du côté n de cette case d'air
        var b = B[k === 1 ? 0 : k === 0 ? 2 : 1], a1 = n[0] ? [0, 0, 1] : [1, 0, 0], a2 = n[1] ? [0, 0, 1] : [0, 1, 0], c0 = [u + (n[0] > 0 ? 1 : 0), y + (n[1] > 0 ? 1 : 0), w + (n[2] > 0 ? 1 : 0)], col = teinte(k === 1 ? s.sol : k === 0 ? 0xc4ccd2 : s.mur), Q = [[0, 0], [1, 0], [1, 1], [0, 1]], ao = [], base = b.n;
        for (j = 0; j < 4; j++) {
          var p = Q[j][0], q = Q[j][1], x = c0[0] + a1[0] * p + a2[0] * q, yy = c0[1] + a1[1] * p + a2[1] * q, z = c0[2] + a1[2] * p + a2[2] * q, sp = p ? 1 : -1, sq = q ? 1 : -1;
          var s1 = plein(u + a1[0] * sp, y + a1[1] * sp, w + a1[2] * sp), s2 = plein(u + a2[0] * sq, y + a2[1] * sq, w + a2[2] * sq), s3 = plein(u + a1[0] * sp + a2[0] * sq, y + a1[1] * sp + a2[1] * sq, w + a1[2] * sp + a2[2] * sq), A = s1 && s2 ? .56 : 1 - (s1 ? .2 : 0) - (s2 ? .2 : 0) - (s3 && !s1 && !s2 ? .12 : 0);
          lum(s, x, yy, z, o); if (n[1] > 0) { o[0] *= .8; o[1] *= .8; o[2] *= .8; } else if (n[0]) { o[0] *= .93; o[1] *= .93; o[2] *= .93; }
          ao.push(A); b.P.push(x, yy, z); b.C.push(col[0] * o[0] * A, col[1] * o[1] * A, col[2] * o[2] * A);
          if (n[1]) b.U.push(x / 4, z / 4); else b.U.push((n[0] ? z : x) / 4, (yy - s.y) / (s.h > 5 ? 6 : 4));
        }
        var dir = (n[0] ? -n[0] : n[1] ? -n[1] : n[2]) > 0, fl = ao[0] + ao[2] < ao[1] + ao[3], tr = fl ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
        dir = !dir; if (!dir) tr.reverse();   // les faces regardent vers l'air
        for (j = 0; j < 6; j++) b.I.push(base + tr[j]); b.n += 4;
      }
    }
    return B;
  }
  function geo(b) {
    var g = new K.Geo(); g.setAttribute('position', new K.Attr(new Float32Array(b.P), 3)); g.setAttribute('color', new K.Attr(new Float32Array(b.C), 3)); if (b.U) g.setAttribute('uv', new K.Attr(new Float32Array(b.U), 2)); if (b.N) g.setAttribute('normal', new K.Attr(new Float32Array(b.N), 3)); g.setIndex(b.I); return g;
  }
  // les meubles : l'atelier de modeles-hd.js, puis la lumière de la salle est cuite dans les couleurs
  function cuire(t, parent, d) {
    var c = t.c, S = { P: [], C: [], I: [], n: 0 }, V = { P: [], C: [], I: [], n: 0 }, L = { P: [], C: [], I: [], n: 0 }, o = [0, 0, 0], k, i;
    for (k in c) {
      var b = c[k], D = k === 'lueur' ? L : k === 'verre' ? V : S;
      for (i = 0; i < b.n; i++) {
        var x = b.P[i * 3], y = b.P[i * 3 + 1], z = b.P[i * 3 + 2], nx = b.N[i * 3], ny = b.N[i * 3 + 1], nz = b.N[i * 3 + 2], f = 1;
        if (D === S) { var s = P.salleEn(x + nx * .3, y + ny * .3, z + nz * .3) || P.salleEn(x, y + .3, z) || P.salleEn(x + nx, y + 1, z + nz) || PAR.hangar; lum(s, x + nx * .4, y, z + nz * .4, o); f = .66 + .3 * ny + .1 * nx + .06 * nz; if (k === 'chrome') f = f * 1.05 + .16 * max(0, sin(nx * 3 + ny * 5 + nz * 2)); var h = min(1, (y - s.y) / .8); f *= .72 + .28 * max(0, h); } else o[0] = o[1] = o[2] = 1;
        D.P.push(x, y, z); D.C.push(b.C[i * 3] * o[0] * f, b.C[i * 3 + 1] * o[1] * f, b.C[i * 3 + 2] * o[2] * f);
      }
      for (i = 0; i < b.I.length; i++) D.I.push(b.I[i] + D.n); D.n += b.n;
    }
    t.c = {}; [[S, X.mMeuble], [V, X.mVitre], [L, X.mLueur]].forEach(function (q) { if (!q[0].n) return; var m = new K.Mesh(geo(q[0]), q[1]); if (q[1] === X.mVitre) m.renderOrder = 5; parent.add(m); });
    void d;
  }

  // ================================================= LES MEUBLES =================================================
  // m(u0, w0, u1, w1, h) : la place prise au sol (cases pleines) ; le dessin est fait à côté
  var fait = false;
  X.meubler = function () {   // les cases solides des meubles (utile aussi sans image : collisions et tests)
    if (fait) return; fait = true;
    function m(y, u0, w0, u1, w1, h) { P.meuble(u0, y, w0, u1, y + (h || 1) - 1, w1); }
    var B = Y.B, A = Y.A, H2 = Y.H, i;
    [-44, -41, -34, -31].forEach(function (w) { m(B, -11, w, -11, w + 1, 3); m(B, -7, w, -7, w + 1, 3); });
    [-27, -18, -15].forEach(function (w) { m(B, -10, w, -6, w); }); m(B, -5, -13, -3, -13, 1);
    m(B, -12, -10, -11, -3); m(B, -8, -8, -7, -4); m(B, -10, -1, -5, -1, 3);
    [2, 5, 9].forEach(function (w) { m(B, -12, w, -10, w); }); m(B, -8, 12, -5, 12, 2);
    m(B, -12, 15, -11, 16); m(B, -12, 18, -11, 19); m(B, -6, 14, -4, 14); m(B, -11, 24, -8, 27);
    m(B, -12, 31, -11, 43); m(B, -8, 40, -6, 42);
    [47, 49, 51, 53, 55].forEach(function (w) { m(B, -12, w, -11, w, 2); }); m(B, -7, 57, -5, 57);
    m(B, -7, -58, -6, -57, 2); m(B, -7, -55, -7, -54, 3); m(B, -7, -47, -5, -46, 2); m(B, -7, -50, -7, -49);
    for (i = -58; i <= -46; i++) if (i < -53 || i > -51) m(B, 4, i, 4, i, 4); m(B, 6, -50, 6, -48);
    m(B, 9, -43, 10, -32, 1); m(B, 5, -42, 6, -40); m(B, 5, -34, 6, -32);
    for (i = 3; i <= 11; i++) m(B, i, -5, i, -5);
    for (i = 0; i < 4; i++) { m(B, 4, 20 + i * 2, 5, 20 + i * 2); m(B, 8, 20 + i * 2, 9, 20 + i * 2); } m(B, 6, 30, 8, 30);
    m(B, 7, 35, 8, 38); m(B, 10, 41, 11, 44); m(B, 3, 33, 5, 33, 3); m(B, 11, 33, 11, 34);
    [47, 49, 51].forEach(function (w) { m(B, 11, w, 11, w); }); [54, 56].forEach(function (w) { m(B, 9, w, 11, w, 3); }); m(B, 4, 57, 7, 57);
    // pont inférieur
    m(A, -9, 22, -5, 42, 3); m(A, 4, 22, 8, 42, 3); m(A, -9, 48, -6, 53, 2); m(A, 5, 48, 8, 53, 2); m(A, -2, 44, 1, 44); m(A, -11, 58, -8, 60, 3);
    m(A, -3, -3, 2, 2, 4); m(A, -10, -5, -9, -2); m(A, 8, -5, 9, -2);
    for (i = 0; i < 3; i++) { m(A, -10, -31 + i * 8, -8, -26 + i * 8, 3); m(A, 7, -31 + i * 8, 9, -26 + i * 8, 3); } m(A, -1, -22, 0, -17);
    m(A, -5, -56, -4, -55, 3); m(A, 3, -56, 4, -54, 3); m(A, 3, -50, 4, -46); m(A, -1, -58, 1, -57);
    // hangar et vestiaire
    m(H2, -11, -10, -5, 1, 2); m(H2, 5, 24, 11, 36, 2); m(H2, 5, 40, 11, 52, 2); m(H2, -12, 50, -9, 54, 2); m(H2, -13, 6, -12, 14, 2); m(H2, -12, 60, -11, 62); m(H2, 10, -11, 12, -8, 2); m(H2, 9, 72, 12, 76, 3); m(H2, -13, 70, -10, 76, 2);
    m(H2, -10, -35, -10, -16, 3); m(H2, 9, -35, 9, -16, 3); m(H2, -6, -30, -6, -18); m(H2, 5, -30, 5, -18);
    // l'îlot
    m(Y.I1, 14, -12, 16, -10); m(Y.I1, 10, 14, 12, 15); m(Y.I2, 12, -9, 14, -5); m(Y.I2, 16, -11, 16, 3); m(Y.I2, 11, -13, 15, -13); m(Y.I3, 11, -16, 16, -16); m(Y.I3, 13, -13, 13, -13); m(Y.I3, 17, -12, 17, 2); m(Y.I3, 14, -6, 15, -3);
    // dehors : tourelles, brise-lames, lanceurs, passerelles
    function o(u0, y0, w0, u1, y1, w1) { P.boite(u0, y0, w0, u1, y1, w1, P.DUR, 1); }
    o(-3, 27, -76, 2, 30, -70); o(-4, 27, -64, 3, 32, -57); o(-2, 27, -85, -2, 27, -83); o(1, 27, -85, 1, 27, -83); o(-6, 27, -52, 5, 27, -46);
    o(10, 43, -10, 16, 46, 12); o(16, 31, 24, 18, 32, 27); o(-19, 31, 74, -17, 32, 77);
  };

  function meublesDe(d) {
    var b = new H.Tas(), i, w, u, B = Y.B, A = Y.A, h = Y.H;
    function bx(l, ht, p, x, y, z, c, cat, rx, ry, rz, ch) { b.box(cat || 'mat', l, ht, p, x, y, z, c, rx, ry, rz, ch == null ? min(.05, min(l, ht, p) * .2) : ch); }
    function ecran(x, y, z, l, ht, ry, c, ligne) { b.dans(x, y, z, 0, ry, 0, 0, function () { bx(l + .14, ht + .14, .1, 0, 0, 0, NOIR, 0, 0, 0, 0, .02); bx(l, ht, .02, 0, 0, .06, c, 'lueur', 0, 0, 0, 0); for (var q = 0; q < (ligne == null ? 4 : ligne); q++) bx(l * (.3 + .5 * has(q, x + z)), .03, .01, -l * .08, ht * (.32 - q * .18), .075, 0xeafcff, 'lueur', 0, 0, 0, 0); }); }   // face vers +z avant rotation
    function pupitre(x, y, z, l, ry, c) { b.dans(x, y, z, 0, ry, 0, 0, function () { bx(l, .8, .7, 0, .4, 0, GRIS2); bx(l, .1, .8, 0, .9, .06, FONCE, 0, .3); for (var q = 0; q < l * 5; q++) bx(.07, .05, .07, -l / 2 + .15 + q * .2, .97 + (q % 2) * .02, .12 - (q % 3) * .12, [0xff5a4a, 0x5ae06a, 0xffd34d, 0x5ac8ff][q % 4], 'lueur', .3, 0, 0, 0); ecran(0, 1.42, -.24, l * .86, .62, 0, c || 0x0d3b4a); }); }
    function chaise(x, y, z, ry, c) { b.dans(x, y, z, 0, ry, 0, 0, function () { b.cyl('mat', .28, .3, .06, 0, .04, 0, NOIR); b.cyl('chrome', .05, .05, .42, 0, .25, 0, ACIER); bx(.55, .12, .55, 0, .5, 0, c || BLEU); bx(.55, .62, .1, 0, .9, .26, c || BLEU, 0, .12); }); }
    function lampesDe(s) { s.lampes.forEach(function (q) { var g = s.h > 5; bx(g ? 2.4 : 1.5, .1, g ? .5 : .32, q[0], s.y + s.h - .07, q[2], GRISC); bx(g ? 2.2 : 1.35, .05, g ? .36 : .2, q[0], s.y + s.h - .14, q[2], s.lum === 0xb99cff ? 0xd6c2ff : 0xfff6dc, 'lueur', 0, 0, 0, 0); }); }
    function caisse(x, y, z, t, c, ry) { b.dans(x, y + t / 2, z, 0, ry || 0, 0, 0, function () { bx(t, t, t, 0, 0, 0, c); [-1, 1].forEach(function (k) { bx(t * 1.03, t * .1, t * 1.03, 0, k * t * .42, 0, FONCE); }); bx(t * .5, t * .3, .02, 0, 0, t * .51, BLANC, 0, 0, 0, 0, 0); }); }
    function baril(x, y, z, c) { b.tour('mat', [[0, 0], [.34, 0], [.36, .05], [.36, .32], [.38, .36], [.36, .4], [.36, .68], [.38, .72], [.36, .76], [.36, 1.02], [.33, 1.06], [0, 1.06]], 14, x, y, z, c); }
    function manivelle(x, y, z, ry, c, r) { b.dans(x, y, z, 0, ry, 0, 0, function () { b.tore('mat', r, r * .14, 0, 0, 0, c, 0, 0, 0, 18, 6); for (var q = 0; q < 3; q++) bx(r * 2, r * .14, r * .12, 0, 0, 0, c, 0, 0, 0, q * PI / 3, 0); b.cyl('chrome', .05, .05, .3, 0, 0, -.12, ACIER, PI / 2); }); }
    function enseigne(txt, x, y, z, ry) { X.panneaux.push([txt, x, y, z, ry]); }
    SALLES.slice(1).forEach(function (s) { if (deckDe(s.y) === d) lampesDe(s); });

    if (d === 1) {
      // --- dortoir : couchettes à 3 étages, rideaux, casiers, photo de famille ---
      [-44, -41, -34, -31].forEach(function (w, n) { [-10.5, -6.5].forEach(function (x, m) { [[-.46, .06], [.46, .06], [-.46, 1.94], [.46, 1.94]].forEach(function (q) { bx(.08, 2.9, .08, x + q[0], B + 1.45, w + q[1], ACIER, 'chrome'); }); for (var e = 0; e < 3; e++) { var y = B + .35 + e * .95; bx(1, .08, 1.95, x, y, w + 1, GRIS2); bx(.88, .16, 1.8, x, y + .12, w + 1, 0xe8e4d8); bx(.9, .08, 1.25, x, y + .22, w + 1.28, [0x3f6fa0, 0x8a3a3a, 0x4d7a4a][(n + e + m) % 3]); bx(.6, .14, .36, x, y + .26, w + .28, BLANC); } bx(.05, 2.7, .3, x + (m ? -.53 : .53), B + 1.5, w + 1.9, ACIER, 'chrome'); }); });
      for (i = 0; i < 7; i++) { bx(.86, 2.1, .1, -10.4 + i * .95, B + 1.05, -29.08, [0x5f7f9a, 0x6a8aa5][i % 2]); bx(.08, .2, .05, -10.1 + i * .95, B + 1.1, -29.16, JAUNE, 'chrome'); } bx(3.4, .03, 2.2, -5, B + .02, -37, 0x7d3f4a, 0, 0, 0, 0, 0);
      // --- cantine : tables, bancs, plateaux, comptoir ---
      [-27, -18, -15].forEach(function (w, n) { bx(4.9, .1, .9, -7.5, B + .84, w + .5, 0xc8ccd0, 'chrome'); [-9.4, -5.6].forEach(function (x) { bx(.12, .8, .6, x, B + .4, w + .5, FONCE); }); [-.35, 1.35].forEach(function (z) { bx(4.7, .1, .32, -7.5, B + .46, w + z, 0xc25a3a); [-9.2, -5.8].forEach(function (x) { bx(.08, .44, .28, x, B + .22, w + z, FONCE); }); }); for (i = 0; i < 4; i++) { bx(.5, .03, .34, -9.2 + i * 1.15, B + .91, w + .35 + (i % 2) * .32, [0x3f8fd0, 0xe8a03a][(i + n) % 2]); b.cyl('mat', .06, .05, .12, -9 + i * 1.15, B + .97, w + .35 + (i % 2) * .32, BLANC, 0, 0, 0, 8); b.cyl('mat', .11, .08, .05, -9.32 + i * 1.15, B + .95, w + .35 + (i % 2) * .32, [0xd2572a, 0x6fae4a, 0xf0d060][i % 3], 0, 0, 0, 8); } });
      bx(3, 1, .8, -3.5, B + .5, -12.5, ACIER, 'chrome'); bx(3, .06, .9, -3.5, B + 1.03, -12.5, BLANC); bx(4.4, .5, .03, -7.5, B + 2.95, -12.02, 0x2a3038); bx(.04, 1.4, 3, -11.85, B + 2, -21, 0x3f8fd0);
      // --- cuisine ---
      bx(1.5, .95, 7.8, -11.2, B + .47, -6, 0xc9d0d4, 'chrome'); for (i = 0; i < 4; i++) { b.cyl('mat', .3, .3, .04, -11.1, B + .98, -9.2 + i * 1.1, NOIR); if (i < 3) { b.cyl('chrome', .27, .25, .36, -11.1, B + 1.18, -9.2 + i * 1.1, ACIER); bx(.5, .05, .08, -10.7, B + 1.28, -9.2 + i * 1.1, NOIR); } bx(.05, .4, .7, -10.42, B + .5, -9.2 + i * 1.1, NOIR); }
      bx(1.8, .7, 5.4, -11, B + 2.7, -7.4, ACIER, 'chrome', 0, 0, .2); bx(1.8, .92, 4.8, -7, B + .46, -5.6, 0xdde3e6, 'chrome'); bx(1.9, .08, 4.9, -7, B + .96, -5.6, BOIS); [0xd2402a, 0x6fae4a, 0xf0a030, 0xe8e0c0].forEach(function (c, q) { b.boule('mat', .14, .13, .14, -7.3 + (q % 2) * .5, B + 1.12, -7 + q * .7, c, 8); }); bx(.5, .03, .1, -6.6, B + 1.02, -4.4, ACIER, 'chrome', 0, .6);
      for (i = 0; i < 3; i++) { bx(1.86, 2.5, .9, -9 + i * 2, B + 1.25, -.5, 0xe4eaed); bx(.07, .9, .07, -8.3 + i * 2, B + 1.4, -1, ACIER, 'chrome'); } for (i = 0; i < 5; i++) b.cyl('chrome', .2 + i * .02, .2 + i * .02, .06, -7, B + 2.7 - (i % 2) * .2, -7.4 + i * .85, 0xb87a4a, 0, 0, PI / 2); b.tube('chrome', [[-7, B + 3, -7.8], [-7, B + 3, -3.4]], .03, ACIER);
      // --- infirmerie ---
      [2, 5, 9].forEach(function (w) { bx(2.4, .1, .9, -10.9, B + .55, w + .5, ACIER, 'chrome'); bx(2.2, .2, .84, -10.9, B + .7, w + .5, BLANC); bx(1.2, .06, .88, -10.3, B + .83, w + .5, 0x7fc4b4); bx(.4, .14, .6, -11.7, B + .88, w + .5, 0xf6fbff); [[-1.1, -.38], [1.1, -.38], [-1.1, .38], [1.1, .38]].forEach(function (q) { b.cyl('chrome', .03, .03, .5, -10.9 + q[0], B + .25, w + .5 + q[1], ACIER, 0, 0, 0, 6); }); ecran(-11.86, B + 1.75, w + .5, .7, .5, PI / 2, 0x0c2f28, 2); b.tube('chrome', [[-9.7, B, w + .1], [-9.7, B + 1.9, w + .1], [-9.9, B + 1.9, w + .1]], .025, ACIER); bx(.16, .26, .06, -9.9, B + 1.7, w + .1, 0xbfe8ff); });
      bx(3.9, 2, .8, -6, B + 1, 12.5, 0xf0f6f6); for (i = 0; i < 8; i++) b.cyl('mat', .1, .1, .22, -7.6 + i * .45, B + 2.12, 12.5, [0xd23b3b, 0x3f8fd0, 0x5ab85a, 0xf0c040][i % 4], 0, 0, 0, 8); bx(.12, .9, .9, -2.06 - .02, B + 2.2, 2.5, BLANC); bx(.04, .62, .2, -2.16, B + 2.2, 2.5, ROUGE); bx(.04, .2, .62, -2.16, B + 2.2, 2.5, ROUGE);
      // --- sport : tapis de course, haltères, ring et sac de frappe ---
      [15, 18].forEach(function (w) { bx(1.9, .2, .9, -11, B + .15, w + 1, FONCE); bx(1.6, .04, .64, -11, B + .27, w + 1, NOIR); bx(.1, 1.2, .1, -11.9, B + .8, w + .62, ACIER, 'chrome'); bx(.1, 1.2, .1, -11.9, B + .8, w + 1.38, ACIER, 'chrome'); ecran(-11.9, B + 1.5, w + 1, .7, .35, PI / 2, 0x1c5a2a, 2); });
      bx(2.8, .5, .7, -4.5, B + .25, 14.5, FONCE); bx(2.8, .06, .6, -4.5, B + .85, 14.5, ACIER, 'chrome'); for (i = 0; i < 5; i++) { [-.18, .18].forEach(function (z) { b.boule('mat', .12 + i * .015, .12 + i * .015, .12 + i * .015, -5.6 + i * .55, B + 1, 14.5 + z, [ROUGE, BLEU, JAUNE][i % 3], 7); }); }
      bx(4, .6, 4, -9, B + .3, 26, 0x2f5a8a); bx(3.8, .05, 3.8, -9, B + .62, 26, 0xdfe6ea); [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]].forEach(function (q) { b.cyl('mat', .1, .1, 1.7, -9 + q[0], B + 1.4, 26 + q[1], ROUGE); }); [1.1, 1.55, 2].forEach(function (y, q) { [[-1.9, -1.9, 1.9, -1.9], [1.9, -1.9, 1.9, 1.9], [1.9, 1.9, -1.9, 1.9], [-1.9, 1.9, -1.9, -1.9]].forEach(function (r) { b.tube('mat', [[-9 + r[0], B + y, 26 + r[1]], [-9 + r[2], B + y, 26 + r[3]]], .035, q === 1 ? BLANC : ROUGE); }); });
      b.tube('chrome', [[-5, B + 4, 23], [-5, B + 2.6, 23]], .03, ACIER); b.tour('mat', [[0, 0], [.3, .04], [.34, .3], [.34, 1.3], [.26, 1.5], [0, 1.52]], 14, -5, B + 1.05, 23, 0xa8342c); bx(3.4, .04, 2.6, -6, B + .03, 17.6, 0x3f7fb0, 0, 0, 0, 0, 0);
      // --- atelier ---
      bx(1.8, .9, 12.8, -11.1, B + .45, 37.5, 0x5f6a72); bx(1.9, .1, 12.9, -11.1, B + .95, 37.5, BOIS); bx(.06, 1.3, 11, -11.9, B + 2.1, 37.5, 0x3a4a56); for (i = 0; i < 16; i++) { bx(.05, .5 + has(i, 1) * .4, .1, -11.84, B + 2.1, 32.4 + i * .68, [ROUGE, ACIER, JAUNE, BLEU][i % 4]); bx(.06, .12, .26, -11.84, B + 2.4 + has(i, 1) * .1, 32.4 + i * .68, ACIER, 'chrome'); }
      manivelle(-10.6, B + 1.3, 34, PI / 2, BLEU, .2); bx(.4, .5, .5, -11, B + 1.25, 40, 0x2f8f5a); bx(2.6, .5, 2.4, -6.5, B + .25, 41.5, FONCE); b.cyl('chrome', .55, .55, 2, -6.5, B + 1.05, 41.5, ACIER, PI / 2); for (i = 0; i < 3; i++) { [-.6, .6].forEach(function (x) { b.cyl('mat', .2, .24, .6, -6.5 + x, B + 1.45, 40.9 + i * .6, 0x9a5a3a, 0, 0, -x * .9); }); } baril(-3.6, B, 31, 0x2f6fb0); baril(-4.5, B, 30.7, ROUGE);
      // --- buanderie ---
      [47, 49, 51, 53, 55].forEach(function (w) { bx(1.7, 1.9, 1, -11.1, B + .95, w + .5, 0xeef4f8); b.tore('chrome', .33, .05, -10.24, B + .85, w + .5, ACIER, 0, PI / 2, 0, 18, 6); b.cyl('mat', .3, .3, .04, -10.24, B + .85, w + .5, 0x3f8fb8, 0, 0, PI / 2, 18); b.boule('mat', .05, .16, .16, -10.2, B + .76, w + .5, [0xd2572a, 0xf0f0f0, 0xffd34d, 0x7fc45a, 0xe07fb0][(w - 47) / 2], 7); bx(.05, .12, .7, -10.24, B + 1.6, w + .5, 0x2a6ac8); }); bx(2.8, .8, .8, -5.5, B + .4, 57.5, 0xc8a878); b.boule('mat', 1.2, .4, .4, -5.5, B + .85, 57.5, BLANC, 9); b.tube('mat', [[-9, B + 3, 47], [-4, B + 2.9, 47]], .02, BLANC); for (i = 0; i < 5; i++) bx(.6, .7, .03, -8.4 + i * .95, B + 2.6, 47, [0xf4f4f4, 0x2a6ac8, 0xd23b3b, 0xf4f4f4, 0xffd34d][i]);
      // --- réserve : caisses, sacs, étagère de conserves ---
      caisse(-6, B, -57, 1.7, BOIS); caisse(-6.5, B, -54.2, 1.1, 0x5f7a4a); caisse(-6.5, B + 1.1, -54.2, .9, BOIS, .3); caisse(-5.6, B, -46.1, 1.5, 0x5f7a4a); baril(-6.5, B, -49.4, 0x3f7fb0); baril(-6.4, B, -48.6, 0xd2572a); for (i = 0; i < 3; i++) { bx(.4, .05, 1.8, -7.3, B + 1.3 + i * .6, -51.5, BOIS); for (w = 0; w < 5; w++) b.cyl('mat', .12, .12, .28, -7.25, B + 1.47 + i * .6, -52.2 + w * .34, [ROUGE, VERT, JAUNE, BLEU][(i + w) % 4], 0, 0, 0, 8); }
      // --- prison ---
      for (w = -58; w <= -45.2; w += .32) if (w < -53 || w > -50.1) b.cyl('chrome', .04, .04, 4, 4.5, B + 2, w, 0x6a737b, 0, 0, 0, 6); [1.2, 2.9].forEach(function (y) { [[-58, -53], [-50, -45]].forEach(function (q) { b.tube('chrome', [[4.5, B + y, q[0]], [4.5, B + y, q[1]]], .05, 0x6a737b); }); }); bx(.9, .12, 2.8, 6.45, B + .5, -48.5, GRIS2); bx(.8, .14, 2.6, 6.45, B + .62, -48.5, 0xb0a070); bx(.6, .7, .5, 6.6, B + .35, -57.4, BLANC);
      // --- armurerie : râteliers, caisses de munitions, établi ---
      bx(1.8, .9, 11.8, 10, B + .45, -37, 0x4a5548); bx(1.9, .08, 11.9, 10, B + .94, -37, FONCE); for (i = 0; i < 11; i++) { b.dans(11, B + 1.9, -42.4 + i * 1.08, 0, 0, 0, 0, function () { var c = [0x2c3238, 0x5a4630, 0x39443a][i % 3]; bx(.14, 1.1, .14, 0, .1, 0, c); bx(.1, .5, .1, 0, .85, 0, ACIER, 'chrome'); bx(.16, .4, .24, 0, -.5, .05, BOIS); bx(.1, .3, .12, -.05, .05, .16, NOIR); bx(.05, .05, .5, .1, .4, 0, ACIER, 'chrome'); }); }
      caisse(5.5, B, -41.5, .95, 0x5f7a4a); caisse(6.4, B, -40.6, .95, 0x5f7a4a, .2); caisse(5.8, B, -40.4, .8, JAUNE); [[5.5, -33.2], [6.3, -32.5], [5.6, -32.2]].forEach(function (q, n) { caisse(q[0], B, q[1], .85, [0x5f7a4a, ROUGE, 0x5f7a4a][n]); }); bx(.05, 1.4, 2.6, 2.08, B + 2.1, -42, 0x2f5a3a); for (i = 0; i < 3; i++) b.tour('mat', [[0, 0], [.16, 0], [.16, .7], [0, 1.1]], 10, 9.5 + i * .5, B + .98, -31.6, JAUNE);
      // --- stand de tir : comptoir, couloirs, butte ---
      bx(9.2, .95, .8, 7.5, B + .47, -4.5, 0x4a545e); bx(9.3, .08, .95, 7.5, B + .98, -4.5, BOIS); for (i = 0; i < 4; i++) { bx(.08, 1.5, 1.1, 3.1 + i * 2.95, B + 1.7, -4.5, GRISC); bx(.12, .02, 22, 3.1 + i * 2.95, B + .02, -16, JAUNE, 0, 0, 0, 0, 0); } bx(9.8, 4, .4, 7, B + 2, -28.7, 0x6b4a30); for (i = 0; i < 20; i++) bx(.3, .24, .1, 2.6 + (i % 10) * .95, B + .4 + (i > 9 ? 2.6 : .6), -28.46, 0x4a3420);
      // --- briefing : fauteuils, carte du monde, estrade ---
      for (i = 0; i < 4; i++) [5, 9].forEach(function (x) { bx(1.9, .45, .8, x, B + .3, 20.5 + i * 2, 0x2f4f86); bx(1.9, .8, .18, x, B + .85, 20.14 + i * 2, 0x2f4f86, 0, .1); }); bx(2.9, 1.05, .8, 7, B + .52, 30.5, BOIS); bx(8.4, 2.4, .1, 6.8, B + 2.3, 31.9, NOIR); bx(8.1, 2.15, .04, 6.8, B + 2.3, 31.83, 0x1a5f96, 'lueur', 0, 0, 0, 0); [[-2.4, .3, 1.7, 1], [-1.2, -.4, .9, .7], [.6, .4, 1.4, .8], [2.6, -.2, 1.5, 1.1], [1.2, -.7, .5, .3]].forEach(function (q, n) { bx(q[2], q[3], .03, 6.8 + q[0], B + 2.3 + q[1], 31.8, [0x5fae5a, 0xe0c070, 0x6fbe6a][n % 3], 'lueur', 0, 0, 0, 0); }); bx(.24, .24, .03, 5.4, B + 2.6, 31.77, 0xff4a3a, 'lueur', 0, 0, .78, 0);
      // --- cabine du Commandant : bois, bureau, globe, lit, bibliothèque, hublots ---
      bx(5.4, .04, 6, 6.4, B + .03, 38.6, 0x9a2f36, 0, 0, 0, 0, 0); bx(5, .05, 5.6, 6.4, B + .04, 38.6, 0xc8a24a, 0, 0, 0, 0, 0); bx(4.8, .06, 5.4, 6.4, B + .045, 38.6, 0x8a2a32, 0, 0, 0, 0, 0); bx(1.7, .95, 3.8, 8, B + .47, 37, 0x7a4a26); bx(1.9, .1, 4, 8, B + .97, 37, 0x5a3418); bx(.5, .03, .7, 7.8, B + 1.04, 37, 0xf4ecd8); bx(.03, .4, .5, 8.3, B + 1.25, 38.2, 0xc8a24a, 'chrome'); b.cyl('chrome', .06, .1, .3, 8.2, B + 1.15, 35.8, 0xc8a24a); b.boule('lueur', .13, .13, .13, 8.2, B + 1.4, 35.8, 0xffe6a0, 8); chaise(9.6, B, 37, PI / 2, CUIR);
      bx(3, 2.9, .8, 4.5, B + 1.45, 33.5, 0x6a3f20); for (i = 0; i < 4; i++) for (w = 0; w < 11; w++) bx(.18, .42 + has(i, w) * .12, .3, 3.3 + w * .24, B + .55 + i * .68, 33.88, [0x8a2a2a, 0x2a4a7a, 0x3a6a3a, 0xc8a24a, 0x5a3a6a][(i * 3 + w) % 5]); bx(1.9, .5, 3.8, 11, B + .3, 43, 0x6a3f20); bx(1.7, .24, 3.6, 11, B + .62, 43, 0xf4f0e6); bx(1.75, .1, 2.4, 11, B + .76, 43.4, 0x1c3a6a); b.boule('mat', .42, .42, .42, 11.4, B + 1.25, 34, 0x3f8fd0, 14); b.boule('mat', .3, .25, .3, 11.2, B + 1.4, 33.9, 0x5fae5a, 9); b.tour('mat', [[.4, 0], [.3, .1], [.1, .3], [.1, .8], [.2, .86]], 12, 11.4, B, 34, 0x6a3f20); [36, 39].forEach(function (z) { b.tore('chrome', .42, .08, 11.9, B + 2.1, z, 0xc8a24a, 0, PI / 2, 0, 20, 7); b.cyl('lueur', .38, .38, .04, 11.95, B + 2.1, z, 0x9fdcff, 0, 0, PI / 2, 20); }); bx(.05, 1.2, 1.7, 1.98 + .06, B + 2.2, 42, 0xc8a24a, 'chrome'); bx(.05, 1, 1.5, 2.08, B + 2.2, 42, 0x3f8fd0); bx(.05, .3, .9, 2.1, B + 2, 42, 0x8d99a3);
      // --- douches ---
      [47, 49, 51].forEach(function (w) { bx(.7, .2, .9, 11.4, B + .85, w + .5, BLANC); b.cyl('mat', .1, .14, .8, 11.5, B + .4, w + .5, BLANC); bx(.05, .9, .8, 11.92, B + 1.85, w + .5, 0xbfe4f0); b.tube('chrome', [[11.8, B + 1, w + .5], [11.8, B + 1.2, w + .5], [11.5, B + 1.2, w + .5]], .03, ACIER); }); [54, 56].forEach(function (w) { bx(2.9, 2.6, .1, 10.5, B + 1.3, w + .5, 0x7fc4d0); b.tube('chrome', [[11.8, B + 1, w - .5], [11.8, B + 2.8, w - .5], [11.2, B + 2.8, w - .5]], .04, ACIER); b.cyl('chrome', .16, .1, .08, 11.2, B + 2.75, w - .5, ACIER); }); bx(3.8, .45, .5, 5.8, B + .23, 57.5, BOIS); [4.4, 5.5, 6.8].forEach(function (x, q) { bx(.5, 1, .05, x, B + 2, 57.9, [BLANC, 0xff9a4a, 0x5ac8ff][q]); });
      // --- la coursive : tuyaux, extincteurs, portes étanches, flèches au sol ---
      [-1.75, .78].forEach(function (x, q) { b.tube('mat', [[x, B + 3.7, -57], [x, B + 3.7, 58]], .09, q ? 0xc86a3a : 0x5f8fb0, 6); b.tube('mat', [[x + (q ? -.2 : .2), B + 3.8, -57], [x + (q ? -.2 : .2), B + 3.8, 58]], .05, JAUNE, 5); }); for (w = -48; w < 58; w += 16) { b.tour('mat', [[0, 0], [.13, .02], [.13, .5], [.05, .6], [0, .6]], 10, .82, B + .8, w, ROUGE); bx(.06, .06, .3, .82, B + 1.42, w, NOIR); } [-45.5, -29.5, 17.4, 45.4].forEach(function (z) { [[-.93, .14], [.93, .14]].forEach(function (q) { bx(q[1], 3.2, .3, q[0], B + 1.6, z, JAUNE); }); bx(2, .22, .3, 0, B + 3.2, z, JAUNE); });
    }
    if (d === 0) {
      // --- machines : 2 turbines géantes, 2 générateurs, tuyaux, pupitre ---
      [-6.5, 6.5].forEach(function (x) {
        b.tour('mat', [[0, 0], [.7, 0], [.8, .6], [1.3, 1.2], [1.5, 2], [1.5, 6], [1.62, 6.1], [1.62, 6.6], [1.5, 6.7], [1.5, 12], [1.62, 12.1], [1.62, 12.6], [1.5, 12.7], [1.45, 17], [1, 18.6], [.6, 19.4], [.6, 21], [0, 21]], 22, x, A + 1.65, 21.5, x < 0 ? 0x5f8f86 : 0x5f8f86, PI / 2); bx(4.4, .5, 19, x, A + .25, 32, FONCE); for (i = 0; i < 4; i++) bx(3.6, 1.1, .5, x, A + .75, 25 + i * 5, GRIS2);
        for (i = 0; i < 9; i++) b.tore('chrome', 1.54, .05, x, A + 1.65, 24.5 + i * 1.7, 0xc8a24a, 0, 0, 0, 22, 5); b.cyl('chrome', .3, .3, 6, x, A + 1.65, 45, ACIER, PI / 2); b.tube('mat', [[x, A + 3, 27], [x, A + 3.75, 27], [x * .3, A + 3.75, 27], [x * .3, A + 3.75, 18]], .24, 0xd8d4c8, 8); b.tube('mat', [[x, A + 3, 36], [x, A + 3.75, 36], [x * 1.55, A + 3.75, 36], [x * 1.55, A + 1, 36]], .2, 0xc8623a, 8);
        bx(3.6, 1.7, 5.6, x < 0 ? -7 : 7, A + .95, 51, 0xc8a038); for (i = 0; i < 6; i++) bx(3.7, .1, .3, x < 0 ? -7 : 7, A + 1.3, 48.8 + i * .85, NOIR); bx(3.8, .2, 5.8, x < 0 ? -7 : 7, A + .1, 51, FONCE); b.cyl('mat', .4, .4, .5, x < 0 ? -7 : 7, A + 2, 52.6, NOIR);
      });
      pupitre(0, A, 44.5, 3.8, 0, 0x5a2a10); bx(3.6, 2.7, 2.6, -9, A + 1.35, 59.6, 0x6a747c); for (i = 0; i < 3; i++) { b.cyl('mat', .28, .28, .06, -8 - i * .9, A + 2, 58.24, BLANC, PI / 2, 0, 0, 14); bx(.04, .22, .02, -8 - i * .9, A + 2.06, 58.18, ROUGE, 0, 0, 0, .5 - i * .5); } bx(1.6, .03, 40, 0, A + .03, 38, 0x8a7a3a, 0, 0, 0, 0, 0); for (i = 0; i < 14; i++) bx(.12, .02, 1.2, i % 2 ? 1.05 : -1.05, A + .04, 19 + i * 2.9, JAUNE, 0, 0, 0, 0, 0);
      [-10.6, 10.6].forEach(function (x) { b.tube('mat', [[x, A + 3.4, 17.5], [x, A + 3.4, 60]], .22, 0x5f8fb0, 8); b.tube('mat', [[x, A + 2.8, 17.5], [x, A + 2.8, 60]], .13, 0xc8623a, 7); });
      // --- la salle du Cœur ---
      b.tour('chrome', [[0, 0], [3.2, 0], [3.2, .3], [2.6, .5], [2.4, .9], [1.7, 1]], 28, 0, A, 0, 0x8a96a2); b.tour('chrome', [[1.7, 0], [2.4, .1], [2.6, .5], [3, .7], [3, .9]], 28, 0, A + 3.05, 0, 0x8a96a2); for (i = 0; i < 6; i++) { var a = i / 6 * TAU; b.tube('chrome', [[cos(a) * 1.9, A + .9, sin(a) * 1.9], [cos(a) * 1.9, A + 3.2, sin(a) * 1.9]], .1, 0x5a6670, 7); b.tube('mat', [[cos(a) * 2.9, A + .3, sin(a) * 2.9], [cos(a) * 4.6, A + .08, sin(a) * 4.6], [cos(a) * 6, A + .08, sin(a) * 6]], .12, i % 2 ? 0xc8623a : 0x3f8fb0, 6); }
      b.tore('mat', 4.2, .06, 0, A + .04, 0, JAUNE, PI / 2, 0, 0, 40, 5); pupitre(-9.4, A, -3, 3.8, PI / 2, 0x083a5a); pupitre(9.4, A, -3, 3.8, -PI / 2, 0x083a5a);
      // --- la soute aux torpilles : 3 racks de chaque côté, chariot, palan ---
      for (i = 0; i < 3; i++) [-8.5, 8.5].forEach(function (x) { var z = -28 + i * 8; for (var e = 0; e < 3; e++) { [-.72, .72].forEach(function (q, n) { b.tour('mat', [[0, 0], [.2, .05], [.32, .3], [.36, .7], [.36, 4.6], [.26, 5.1], [.1, 5.4], [0, 5.4]], 14, x + q, A + .5 + e * .95, z - 2.7, function (u) { return u < .28 ? (n ? ROUGE : JAUNE) : 0x55626c; }, PI / 2); [0, PI / 2].forEach(function (r) { bx(.9, .05, .4, x + q, A + .5 + e * .95, z + 2.4, NOIR, 0, 0, 0, r); }); }); bx(2.9, .1, .2, x, A + .1 + e * .95, z - 1.6, JAUNE); bx(2.9, .1, .2, x, A + .1 + e * .95, z + 1.4, JAUNE); } [-1.4, 1.4].forEach(function (q) { [-1.6, 1.4].forEach(function (r) { bx(.14, 3.2, .16, x + q, A + 1.6, z + r, JAUNE); }); }); });
      bx(1.6, .2, 5.4, 0, A + .5, -19, ORANGE); [[-.7, -21], [.7, -21], [-.7, -17], [.7, -17]].forEach(function (q) { b.cyl('mat', .26, .26, .16, q[0], A + .26, q[1], NOIR, 0, 0, PI / 2, 12); }); b.tour('mat', [[0, 0], [.2, .05], [.32, .3], [.36, .7], [.36, 4.6], [.26, 5.1], [.1, 5.4], [0, 5.4]], 14, 0, A + .95, -21.7, function (u) { return u < .28 ? JAUNE : 0x55626c; }, PI / 2); [-3, 3].forEach(function (x) { b.tube('mat', [[x, A + 3.7, -34], [x, A + 3.7, -8]], .1, JAUNE, 5); }); bx(6.3, .2, .3, 0, A + 3.6, -14, JAUNE); b.tube('chrome', [[1, A + 3.5, -14], [1, A + 2.3, -14]], .03, ACIER); b.tore('chrome', .16, .04, 1, A + 2.15, -14, ACIER, 0, 0, 0, 12, 5);
      // --- le laboratoire secret : cuves lumineuses, paillasse, plans ---
      [[-4, -55, 0x6affc8], [4, -54.5, 0xc89aff]].forEach(function (q) { b.tour('chrome', [[0, 0], [.9, 0], [.9, .35], [.75, .4]], 20, q[0], A, q[1], 0x5a5a78); b.tour('chrome', [[.75, 0], [.9, .05], [.9, .4], [0, .5]], 20, q[0], A + 2.7, q[1], 0x5a5a78); b.cyl('verre', .74, .74, 2.35, q[0], A + 1.55, q[1], q[2], 0, 0, 0, 20); for (i = 0; i < 7; i++) b.boule('lueur', .05 + has(i, 3) * .06, .05 + has(i, 3) * .06, .05, q[0] + has(i, 1) - .5, A + .6 + has(i, 2) * 1.9, q[1] + has(i, 4) - .5, q[2], 6); });
      bx(1.8, .9, 4.8, 4, A + .45, -47.5, 0x4a4870); bx(1.9, .08, 4.9, 4, A + .94, -47.5, 0xd0d0e8); [[3.7, -49, 0xff7ab0], [4.2, -48.4, 0x6affc8], [3.6, -47.6, 0xffd34d]].forEach(function (q) { b.tour('verre', [[.14, 0], [.14, .1], [.05, .3], [.05, .42]], 10, q[0], A + .98, q[1], q[2]); b.boule('lueur', .1, .06, .1, q[0], A + 1.06, q[1], q[2], 8); }); ecran(4.84, A + 2.3, -47.5, 2.6, 1.3, -PI / 2, 0x241a4a, 5); bx(2.8, .95, 1.6, .5, A + .47, -57, 0x4a4870); b.tour('chrome', [[.4, 0], [.3, .1], [.1, .2], [.1, .5]], 12, .5, A + .95, -57, ACIER); for (i = 0; i < 5; i++) bx(.02, .7, .5, -4.94, A + 1.8 + (i % 2) * .3, -52 + i * .9, 0xe8f0ff, 0, (i % 3 - 1) * .08, 0, 0, 0);
    }
    if (d === 2) {
      // --- le hangar : 3 avions à l'abri, tracteur, établis, ascenseur ---
      function jet(x, z, ry, c) { b.dans(x, h, z, 0, ry, 0, 1, function () { b.nappe('laque', 16, 12, function (q, v) { var a = v * TAU, r = sin(PI * Math.pow(P.mel(.02, .93, q), .7)) * .95 + .05, zz = -5.4 + q * 10.4; return [cos(a) * r * (1 + .5 * q * (1 - q)), 1.5 + sin(a) * r * .8, zz]; }, function (q) { return q < .1 ? NOIR : c; }, { auto: true, fermeV: true }); b.nappe('verre', 8, 8, function (q, v) { var a = v * PI; return [cos(a) * .5 * sin(PI * q), 2.1 + sin(a) * .62 * sin(PI * q), -3.6 + q * 2.8]; }, 0x7fd0ff, { auto: true }); [-1, 1].forEach(function (s) { b.plat('laque', s > 0 ? [[.8, 1.5, -.8], [2.6, 1.55, 1.8], [2.6, 1.55, 3], [.8, 1.5, 3]] : [[-.8, 1.5, 3], [-2.6, 1.55, 3], [-2.6, 1.55, 1.8], [-.8, 1.5, -.8]], c); b.plat('laque', s > 0 ? [[.8, 1.44, 3], [2.6, 1.49, 3], [2.6, 1.49, 1.8], [.8, 1.44, -.8]] : [[-.8, 1.44, -.8], [-2.6, 1.49, 1.8], [-2.6, 1.49, 3], [-.8, 1.44, 3]], GRIS2); b.box('laque', .1, 1.8, 1.2, s * 2.6, 2.4, 2.4, c, 0, 0, s * .15); b.plaque('laque', [[2, 2.8], [2, 4.8], [3.9, 5.2], [3.9, 4.4]], .1, s * .7, 0, 0, c, 0, 0, -s * .2); b.cyl('mat', .16, .16, 2.4, s * 1.7, 1.2, 2, BLANC, PI / 2); b.cyl('mat', .5, .5, .4, s * .42, 1.5, 4.9, NOIR, PI / 2); b.boule('lueur', .3, .3, .06, s * .42, 1.5, 5.08, 0x4a2a1a, 9); b.cyl('mat', .3, .3, .2, s * 1, .3, 1.6, NOIR, 0, 0, PI / 2); b.cyl('chrome', .06, .06, 1, s * 1, .8, 1.6, ACIER); }); b.cyl('mat', .24, .24, .16, 0, .24, -3.4, NOIR, 0, 0, PI / 2); b.cyl('chrome', .05, .05, .9, 0, .7, -3.4, ACIER); }); }
      jet(-7.5, -4.5, PI, 0x7f8f9f); jet(8.5, 30, 0, 0x8a7f6a); jet(8.5, 46, 0, 0x7f8f9f);
      b.dans(-10.5, h, 52, 0, .1, 0, 0, function () { bx(2, .8, 3.6, 0, .75, 0, JAUNE); bx(1.8, .5, 1, 0, 1.35, .9, 0xd0a020); bx(1.2, .6, .2, 0, 1.4, .2, NOIR); [[-1, -1.1], [1, -1.1], [-1, 1.2], [1, 1.2]].forEach(function (q) { b.cyl('mat', .42, .42, .34, q[0], .42, q[1], NOIR, 0, 0, PI / 2, 14); b.cyl('mat', .2, .2, .36, q[0], .42, q[1], GRISC, 0, 0, PI / 2, 10); }); b.boule('lueur', .14, .14, .14, 0, 1.75, 1, ORANGE, 8); });
      bx(1.8, 1, 8.8, -12.1, h + .5, 10.5, 0x5f6a72); bx(1.9, .1, 8.9, -12.1, h + 1.03, 10.5, BOIS); bx(.06, 1.6, 8.6, -12.94, h + 2.4, 10.5, 0x33434f); for (i = 0; i < 12; i++) bx(.06, .5 + has(i, 5) * .5, .12, -12.86, h + 2.4, 6.8 + i * .68, [ROUGE, ACIER, JAUNE, BLEU][i % 4]);
      baril(-11.2, h, 60.5, ROUGE); baril(-11.8, h, 61.5, 0x2f6fb0); baril(-11, h, 61.8, ROUGE); caisse(11.4, h, -9.6, 1.9, 0x5f7a4a); caisse(11, h, -10.8, 1.1, BOIS, .3); caisse(11.2, h, 74.6, 2.6, 0x5f7a4a); caisse(-11.6, h, 74.8, 1.9, BOIS); caisse(-11.8, h, 72, 1.9, 0x5f7a4a); caisse(-11.6, h, 71, 1.2, JAUNE, .4);
      // l'ascenseur des avions et les marques au sol
      [[-6, 56], [6, 56], [-6, 68], [6, 68]].forEach(function (q) { bx(.5, 5.8, .5, q[0], h + 2.9, q[1], JAUNE); for (i = 0; i < 5; i++) bx(.54, .3, .54, q[0], h + .5 + i * 1.2, q[1], NOIR); }); bx(11.4, .1, 11.4, 0, h + .05, 62, 0x6a737b, 0, 0, 0, 0, .02); [[0, 56.4, 11.4, .5], [0, 67.6, 11.4, .5], [-5.6, 62, .5, 11.4], [5.6, 62, .5, 11.4]].forEach(function (q) { bx(q[2], .04, q[3], q[0], h + .12, q[1], JAUNE, 0, 0, 0, 0, 0); }); bx(.16, .02, 66, -3.5, h + .02, 20, JAUNE, 0, 0, 0, 0, 0); bx(.16, .02, 66, 3.5, h + .02, 20, JAUNE, 0, 0, 0, 0, 0);
      for (w = -10; w < 78; w += 8) { bx(26, .5, .4, -.5 + 0, h + 5.7, w, 0x7f8a93); [-12.8, 12.8].forEach(function (x) { bx(.4, 6, .5, x, h + 3, w, 0x8d98a1); }); } [-12.4, 12.4].forEach(function (x) { b.tube('mat', [[x, h + 5, -11], [x, h + 5, 78]], .16, 0xc8623a, 7); b.tube('mat', [[x, h + 4.6, -11], [x, h + 4.6, 78]], .1, 0x5f8fb0, 6); });
      // le cadre de la grande porte, l'escalier de l'îlot : rampe
      [33.7, 42.3].forEach(function (z) { bx(.5, 4.4, .4, -13.8, h + 2.1, z, JAUNE); }); bx(.5, .4, 9, -13.8, h + 4.2, 38, JAUNE);
      // --- le vestiaire de combat ---
      [-9.5, 9.5].forEach(function (x, n) { for (i = 0; i < 16; i++) { bx(.9, 2.3, 1.1, x, h + 1.15, -34.4 + i * 1.2, [0x5f7a5a, 0x6a8564][i % 2]); bx(.05, .3, .06, x + (n ? -.48 : .48), h + 1.3, -34.1 + i * 1.2, ACIER, 'chrome'); bx(.03, .16, .4, x + (n ? -.47 : .47), h + 2, -34.4 + i * 1.2, BLANC); if (i % 3 === 0) b.boule('mat', .26, .2, .3, x, h + 2.5, -34.4 + i * 1.2, i % 2 ? 0x4a5a3a : ORANGE, 9); } }); [-5.5, 5.5].forEach(function (x) { bx(.8, .1, 12.8, x, h + .5, -23.5, BOIS); [-29, -23.5, -18].forEach(function (z) { bx(.6, .45, .12, x, h + .23, z, FONCE); }); [-27, -21].forEach(function (z) { bx(.5, .18, .3, x, h + .64, z, 0x2a2f26); bx(.3, .3, .5, x, h + .7, z + 1, 0x5f7a4a); }); });
    }
    if (d === 3) {
      var y1 = Y.I1, y2 = Y.I2, y3 = Y.I3;
      pupitre(15.5, y1, -10.5, 2.8, -PI / 2, 0x103a22); chaise(13.4, y1, -10.4, PI / 2); bx(2.9, .95, 1.8, 11.5, y1 + .47, 15, 0x5f6a72); for (i = 0; i < 4; i++) { bx(.9, 1.8, .08, 10.6 + i * 1.6, y1 + 1.4, 19.94, [0x3f5a78, 0x5f7a4a][i % 2]); } bx(.05, 1.2, 2, 16.95, y1 + 1.7, 0, 0xf4ecd8); bx(.06, .06, 1.6, 16.92, y1 + 1.8, 0, ROUGE);
      // le CIC : la table du sonar, les écrans, le poste d'écoute
      b.tour('mat', [[0, 0], [1.4, 0], [1.4, .8], [1.7, .9], [1.7, 1.02], [0, 1.02]], 26, 13.5, y2, -6.5, FONCE); b.cyl('lueur', 1.45, 1.45, .03, 13.5, y2 + 1.04, -6.5, 0x0c4a3a, 0, 0, 0, 26); [.5, .95, 1.4].forEach(function (r) { b.tore('lueur', r, .02, 13.5, y2 + 1.07, -6.5, 0x5affb0, PI / 2, 0, 0, 30, 4); }); bx(2.8, .02, .03, 13.5, y2 + 1.07, -6.5, 0x2aa87a, 'lueur', 0, 0, 0, 0); bx(.03, .02, 2.8, 13.5, y2 + 1.07, -6.5, 0x2aa87a, 'lueur', 0, 0, 0, 0);
      [-9.5, -6, -2.5, 1].forEach(function (z, n) { pupitre(16.45, y2, z, 2.9, -PI / 2, [0x0d3b4a, 0x0d4a2a, 0x3a2a0d, 0x0d3b4a][n]); chaise(15, y2, z, PI / 2, 0x3a4a56); }); pupitre(13.5, y2, -12.4, 4.6, 0, 0x0d4a3a); chaise(13.5, y2, -10.9, 0, 0x3a4a56);
      // la passerelle : pupitres sous les vitres, barre, fauteuil du Commandant, table à cartes
      bx(5.8, .95, .8, 14, y3 + .47, -15.5, GRIS2); bx(5.8, .08, .95, 14, y3 + .98, -15.45, FONCE, 0, .16); for (i = 0; i < 5; i++) { bx(.8, .02, .5, 11.8 + i * 1.12, y3 + 1.05, -15.4, [0x0d4a5a, 0x0d5a2a, 0x5a3a0d][i % 3], 'lueur', .16, 0, 0, 0); for (u = 0; u < 3; u++) bx(.09, .06, .09, 11.55 + i * 1.12 + u * .22, y3 + 1.1, -15.08, [0xff5a4a, 0x5ae06a, 0xffd34d][(u + i) % 3], 'lueur', 0, 0, 0, 0); }
      b.tour('mat', [[.42, 0], [.3, .1], [.22, .3], [.22, .85], [.34, 1]], 14, 13.5, y3, -12.5, GRIS2); bx(.9, .95, 14.6, 17.55, y3 + .47, -4.6, GRIS2); for (i = 0; i < 6; i++) ecran(17.7, y3 + 1.12, -10.4 + i * 2.3, 1.2, .3, -PI / 2, [0x0d3b4a, 0x0d4a2a][i % 2], 1); bx(1.8, .9, 3.8, 15, y3 + .45, -4, 0x5a4630); bx(1.7, .04, 3.6, 15, y3 + .93, -4, 0xcfe4ee); bx(.6, .02, .9, 15.2, y3 + .96, -4.6, 0xd8c890, 0, 0, .3, 0, 0); b.dans(11, y3, -9.5, 0, 0, 0, 0, function () { bx(.8, .5, .8, 0, .6, 0, CUIR); bx(.8, 1, .16, 0, 1.2, .4, CUIR); [-.44, .44].forEach(function (x) { bx(.12, .1, .7, x, 1, 0, FONCE); }); b.cyl('chrome', .1, .3, .4, 0, .2, 0, ACIER); });
    }
    // les marches et les rampes des escaliers
    P.ESCALIERS.forEach(function (e) { if (deckDe(e.y) !== d) return; var l = e.u1 - e.u0, x = (e.u0 + e.u1) / 2; for (i = 0; i < e.n; i++) { bx(l, .14, 1, x, e.y + i + .93, e.w - i - .5, 0x7c878f); bx(l, .06, .12, x, e.y + i + .98, e.w - i - .06, JAUNE); bx(l - .1, .84, .1, x, e.y + i + .44, e.w - i - .1, 0x4a535b); } if (e.w > -40) [e.u0 + .06, e.u1 - .06].forEach(function (q) { b.tube('chrome', [[q, e.y + 1.9, e.w], [q, e.y + e.n + .9, e.w - e.n]], .045, JAUNE, 6); for (i = 0; i <= e.n; i += 1) b.tube('chrome', [[q, e.y + i, e.w - i], [q, e.y + i + .95 + (i ? 0 : .95), e.w - i]], .035, ACIER, 5); bx(.08, .3, e.n * 1.36, q, e.y + e.n / 2 + .25, e.w - e.n / 2, 0x5a656e, 0, PI / 4); }); });
    return b;
  }
  // les garde-corps du dedans : là où le plan a des cases « meuble » isolées autour des trous d'escalier
  function gardes(b, d) {
    [[1, 2, 10, 2, 13], [1, 6, 10, 6, 13], [1, 2, 14, 6, 14], [2, 7, 10, 7, 13], [2, 11, 10, 11, 13], [2, 7, 14, 11, 14], [3, 13, 2, 13, 6, Y.I1], [3, 10, 7, 13, 7, Y.I1], [3, 13, 13, 13, 15, Y.I2], [3, 13, 16, 16, 16, Y.I2], [3, 13, 4, 13, 6, Y.I3], [3, 10, 7, 13, 7, Y.I3]].forEach(function (q) { if (q[0] !== d) return; var y = q[5] || (d === 1 ? Y.B : Y.H), a = [q[1] + .5, q[2]], c = [q[3] + .5, q[4] + 1]; if (q[2] === q[4]) { a = [q[1], q[2] + .5]; c = [q[3] + 1, q[2] + .5]; } [.5, .98].forEach(function (h) { b.tube('chrome', [[a[0], y + h, a[1]], [c[0], y + h, c[1]]], .045, h > .6 ? JAUNE : ACIER, 6); }); var n = Math.ceil(hyp(c[0] - a[0], c[1] - a[1])); for (var i = 0; i <= n; i++) b.cyl('chrome', .04, .04, 1, P.mel(a[0], c[0], i / n), y + .5, P.mel(a[1], c[1], i / n), ACIER, 0, 0, 0, 6); });
  }

  // ================================================= LE DEHORS =================================================
  function coque(gr) {   // les deux flancs et le fond, en bandes de 2 m, avec le trou de la grande porte
    var b = { P: [], N: [], C: [], U: [], I: [], n: 0 }, ys = [13, 14, 15, 16.2, 17.5, 19, 21, 22.5, 24, 25, 26, 27, 28, 29, 30], ws = [], w, i, j, c;
    for (w = -92; w < -76; w += 1) ws.push(w); for (; w <= 88; w += 2) ws.push(w);
    function pt(w, y, c) { var h = w < -38 ? 28 : 30, yy = min(y, h), z = max(w, P.etrave(yy)); return [c * max(.05, P.demi(max(z + .02, P.etrave(yy) + .02), yy) + .05), yy, z]; }
    [-1, 1].forEach(function (c) {
      for (i = 0; i < ws.length - 1; i++) for (j = 0; j < ys.length - 1; j++) {
        var w0 = ws[i], w1 = ws[i + 1], y0 = ys[j], y1 = ys[j + 1]; if (w0 < -38 && y0 >= 28) continue; if (c < 0 && w0 >= 34 && w1 <= 42 && y0 >= 24 && y1 <= 28) continue;
        var q = [pt(w0, y0, c), pt(w1, y0, c), pt(w1, y1, c), pt(w0, y1, c)], k = b.n;
        q.forEach(function (p) { var a = pt(p[2] + 1, p[1], c), d = pt(p[2] - 1, p[1], c), e = pt(p[2], p[1] + .4, c), f = pt(p[2], p[1] - .4, c), t = [a[0] - d[0], a[1] - d[1], a[2] - d[2]], s = [e[0] - f[0], e[1] - f[1], e[2] - f[2]], n = [t[1] * s[2] - t[2] * s[1], t[2] * s[0] - t[0] * s[2], t[0] * s[1] - t[1] * s[0]], l = hyp(n[0], n[1], n[2]) || 1, sg = n[0] * c < 0 ? -1 : 1; if (l < .01) { n = [c, 0, 0]; l = 1; sg = 1; } b.P.push(p[0], p[1], p[2]); b.N.push(n[0] / l * sg, n[1] / l * sg, n[2] / l * sg); b.C.push(1, 1, 1); b.U.push(c > 0 ? 1 - (88 - p[2]) / 180 : 1 - (88 - p[2]) / 180, (p[1] - 13) / 18); });
        if (c > 0) b.I.push(k, k + 2, k + 1, k, k + 3, k + 2); else b.I.push(k, k + 1, k + 2, k, k + 2, k + 3); b.n += 4;
      }
    });
    var m = new K.Mesh(geo(b), new K.Phong({ map: X.tCoque, vertexColors: true, specular: 0x26303a, shininess: 22 })); m.castShadow = true; m.receiveShadow = true; gr.add(m);
  }
  // un nom peint sur les deux flancs, dans le bon sens de chaque côté
  function peint(gr, txt, w0, w1, y0, y1) {
    var t = toile(512, 128, function (c) { c.textAlign = 'center'; c.textBaseline = 'middle'; var n = 124; do { c.font = '900 ' + n + 'px Arial,sans-serif'; n -= 4; } while (c.measureText(txt).width > 490); c.save(); c.translate(256, 66); if (txt.length < 4) c.scale(2.6, 1); c.fillStyle = '#1b2127'; c.fillText(txt, 4, 4); c.fillStyle = '#f4f7f8'; c.fillText(txt, 0, 0); c.restore(); }), b = { P: [], C: [], U: [], N: [], I: [], n: 0 }, i, k, N = 10;
    [-1, 1].forEach(function (c) { for (i = 0; i <= N; i++) { var w = P.mel(w0, w1, i / N); [y0, y1].forEach(function (y, j) { b.P.push(c * (P.demi(w, y) + .12), y, w); b.N.push(c, 0, 0); b.C.push(1, 1, 1); b.U.push(c < 0 ? i / N : 1 - i / N, j); }); } k = b.n; for (i = 0; i < N; i++) { var a = k + i * 2; if (c < 0) b.I.push(a, a + 2, a + 3, a, a + 3, a + 1); else b.I.push(a, a + 3, a + 2, a, a + 1, a + 3); } b.n += (N + 1) * 2; });
    var m = new K.Mesh(geo(b), new K.Lambert({ map: t, vertexColors: true, transparent: true, side: 2 })); gr.add(m);
  }
  function dehors() {
    var gr = new K.Group(), b = new H.Tas(), i, u, w, y, k;
    function bx(l, h, p, x, y, z, c, cat, rx, ry, rz, ch) { b.box(cat || 'mat', l, h, p, x, y, z, c, rx, ry, rz, ch == null ? min(.08, min(l, h, p) * .2) : ch); }
    coque(gr); peint(gr, '43', -76, -65, 23.6, 27); peint(gr, 'LE GOÉLAND', 66, 84, 25.7, 28.2);
    // l'arrière et la cloison sous l'avant du pont d'envol (avec la porte vers la plage avant)
    var L = [], yL = [13, 15, 17, 19, 21, 23, 25, 27, 30]; for (i = 0; i < yL.length - 1; i++) { var a = P.demi(87.9, yL[i]) + .05, c = P.demi(87.9, yL[i + 1]) + .05; b.plat('metal', [[-a, yL[i], 88], [a, yL[i], 88], [c, yL[i + 1], 88], [-c, yL[i + 1], 88]], yL[i] < 21.5 ? 0x8e2f2a : GRIS); } void L;
    bx(12.6, 3, .3, -8.3, 28.5, -38, GRIS, 'metal'); bx(12.6, 3, .3, 8.3, 28.5, -38, GRIS, 'metal'); bx(4, .9, .3, 0, 29.6, -38, GRIS, 'metal'); [-2.1, 2.1].forEach(function (x) { bx(.25, 2.4, .5, x, 28.2, -38, JAUNE); }); bx(4.4, .25, .5, 0, 29.3, -38, JAUNE);
    // la plage avant
    var n = 26, F1 = []; for (i = 0; i <= n; i++) { w = P.mel(-91.6, -38, i / n); F1.push([P.demi(w, 27.4) + .02, w]); }
    for (i = 0; i < n; i++) { b.plat('metal', [[-F1[i][0], 27.01, F1[i][1]], [-F1[i + 1][0], 27.01, F1[i + 1][1]], [F1[i + 1][0], 27.01, F1[i + 1][1]], [F1[i][0], 27.01, F1[i][1]]], 0x5b656d); }
    [-1, 1].forEach(function (s) { var p0 = [], p1 = []; for (i = 0; i <= n; i++) { p0.push([s * (P.demi(F1[i][1], 27.95) + .02), 27.98, F1[i][1]]); p1.push([s * max(0, F1[i][0] - .35), 27, F1[i][1]]); } b.tube('mat', p0, .16, GRISC, 7); for (i = 0; i < n; i++) b.plat('mat', s > 0 ? [p1[i], p0[i], p0[i + 1], p1[i + 1]] : [p1[i + 1], p0[i + 1], p0[i], p1[i]], GRIS2); });
    // les ancres, les cabestans, les panneaux des lance-missiles verticaux, le brise-lames
    [-1.5, 1.5].forEach(function (x) { b.tour('mat', [[.5, 0], [.5, .2], [.3, .3], [.26, .7], [.45, .85], [.45, 1], [0, 1]], 14, x, 27, -83.5, FONCE); b.tube('mat', [[x, 27.12, -84], [x * 1.3, 27.12, -88]], .1, NOIR, 5); });
    [-1, 1].forEach(function (s) { var zz = -82.5, xx = P.demi(zz, 25) + .2; b.dans(s * xx, 24.6, zz, 0, s * .35, 0, 0, function () { bx(.2, 2.2, .35, 0, 0, 0, NOIR); bx(.25, .35, 1.9, 0, -1, 0, NOIR); }); });
    for (i = 0; i < 6; i++) for (k = 0; k < 3; k++) { bx(1.7, .3, 1.9, -5 + i * 2, 27.2 + .7, -51 + k * 2.2, GRISC); bx(1.3, .06, 1.4, -5 + i * 2, 28.08, -51 + k * 2.2, i % 2 ? GRIS2 : 0x9aa5ae); bx(.12, .1, .5, -5.5 + i * 2, 28.1, -51 + k * 2.2, ROUGE); } bx(12.2, .85, 7, 0, 27.42, -48.8, GRIS2, 'metal'); bx(12, .9, .16, -5.5, 27.4, -66.4, GRIS, 'metal', 0, .4); bx(12, .9, .16, 5.5, 27.4, -66.4, GRIS, 'metal', 0, -.4);
    b.cyl('metal', 3.5, 3.8, 2.2, -.5 + .5, 28.1, -60.5, GRIS2, 0, 0, 0, 24); b.cyl('metal', 3.2, 3.4, .5, 0, 27.25, -73, GRIS2, 0, 0, 0, 24);
    // les encorbellements : du bord du pont d'envol à la coque
    [-1, 1].forEach(function (s) { var N = 42, A = [], B = []; for (i = 0; i <= N; i++) { w = P.mel(-38, 88, i / N); A.push([s * P.pontDemi(min(87.9, w)), 30, w]); B.push([s * (P.demi(min(87.9, w), 27) + .02), 27, w]); } for (i = 0; i < N; i++) b.plat('metal', s > 0 ? [B[i], A[i], A[i + 1], B[i + 1]] : [B[i + 1], A[i + 1], A[i], B[i]], GRIS2); for (i = 0; i < N; i++) { var q = [A[i], A[i + 1]]; b.plat('metal', s > 0 ? [[q[0][0], 30, q[0][2]], [q[0][0], 31, q[0][2]], [q[1][0], 31, q[1][2]], [q[1][0], 30, q[1][2]]] : [[q[1][0], 30, q[1][2]], [q[1][0], 31, q[1][2]], [q[0][0], 31, q[0][2]], [q[0][0], 30, q[0][2]]], FONCE); }
      // les filets de sécurité, les canots, les radeaux
      for (i = -34; i < 86; i += 4) { if (s > 0 && i > -20 && i < 26) continue; bx(1.4, .05, 3.7, s * (P.pontDemi(i + 2) + .7), 30.75, i + 2, 0x59636b); bx(.08, .5, .08, s * (P.pontDemi(i + 2) + 1.35), 30.95, i + .3, JAUNE); }
      for (i = 0; i < 4; i++) { var zc = 48 + i * 9; if (s < 0 && i < 1) continue; b.dans(s * 16.2, 27.6, zc, 0, 0, 0, 0, function () { b.nappe('laque', 12, 10, function (q, v) { var a = v * TAU, r = Math.pow(sin(PI * P.mel(.03, .97, q)), .45); return [cos(a) * .95 * r, sin(a) * .8 * r, -2.6 + 5.2 * q]; }, function (q, v) { return v > .5 ? BLANC : ORANGE; }, { auto: true, fermeV: true }); [-1.6, 1.6].forEach(function (z) { b.tube('mat', [[-s * 1.6, -.6, z], [-s * .3, 1.5, z], [s * .1, 1.5, z]], .1, GRISC, 6); }); }); } });
    // le pont d'envol (percé sous l'îlot)
    var D = { P: [], N: [], C: [], U: [], I: [], n: 0 }, WS = [-38]; for (w = -34; w <= 88; w += 4) WS.push(w); WS = WS.concat([-15, 22]).sort(function (a, b) { return a - b; });
    for (i = 0; i < WS.length - 1; i++) { var w0 = WS[i], w1 = WS[i + 1]; if (w1 <= w0) continue; var l0 = P.pontDemi(min(87.9, w0)), l1 = P.pontDemi(min(87.9, w1)), ilot = w0 >= -15 && w1 <= 22; (ilot ? [[-1, 9], [18, 1]] : [[-1, 1]]).forEach(function (q) { var g0 = q[0] === -1 ? -l0 : q[0], g1 = q[0] === -1 ? -l1 : q[0], d0 = q[1] === 1 ? l0 : q[1], d1 = q[1] === 1 ? l1 : q[1], k = D.n; [[g0, w0], [g1, w1], [d1, w1], [d0, w0]].forEach(function (p) { D.P.push(p[0], 31.01, p[1]); D.N.push(0, 1, 0); D.C.push(1, 1, 1); D.U.push((p[0] + 19) / 38, 1 - (p[1] + 38) / 126); }); D.I.push(k, k + 1, k + 2, k, k + 2, k + 3); D.n += 4; }); }
    var mp = new K.Mesh(geo(D), new K.Phong({ map: X.tPont, vertexColors: true, specular: 0x1a1e22, shininess: 12 })); mp.receiveShadow = true; gr.add(mp);

    // l'îlot : la peau suit exactement les cases du plan (portes et vitres comprises)
    for (y = 31; y <= 43; y++) for (w = -20; w <= 24; w++) for (u = 6; u <= 19; u++) { var ii = P.idx(u, y, w); if (!(G[ii] > 0 && G[ii] < 100) || F[ii] === 1) continue; FACES.forEach(function (n) { var j = P.idx(u + n[0], y + n[1], w + n[2]); if (F[ii] === 2) { if (n[1] === 0 && (G[j] === 255)) { var X0 = u + .5 + n[0] * .3, Z0 = w + .5 + n[2] * .3; b.box('verre', n[0] ? .06 : 1, 1, n[2] ? .06 : 1, X0, y + .5, Z0, 0x3f7f9a, 0, 0, 0, 0); if (y === 40) { b.box('mat', n[0] ? .3 : .08, 2, n[2] ? .3 : .08, X0 - (n[2] ? .5 : 0), y + 1, Z0 - (n[0] ? .5 : 0), GRIS2, 0, 0, 0, 0); } } return; } if (G[j] !== 255 || (y === 31 && n[1] < 0)) return; var o = [u + .5 + n[0] * .5, y + .5 + n[1] * .5, w + .5 + n[2] * .5], t1 = n[1] ? [1, 0, 0] : [n[2], 0, -n[0]], t2 = n[1] ? [0, 0, -n[1]] : [0, 1, 0], f = function (p, q) { return [o[0] + t1[0] * p + t2[0] * q, o[1] + t1[1] * p + t2[1] * q, o[2] + t1[2] * p + t2[2] * q]; }; b.plat('metal', [f(-.5, -.5), f(.5, -.5), f(.5, .5), f(-.5, .5)], n[1] ? 0x6b757e : GRIS); }); }
    // bandeaux, coursives extérieures, hublots, numéro
    [[34.2, 9.4, 18.6], [38.2, 9.4, 18.6]].forEach(function (q) { bx(q[2] - q[1] + .4, .22, 38, 14 - 0 + 0, q[0], 3.4, GRISC); }); [-12, -5, 1, 11, 16].forEach(function (z) { [32.9, 36.4].forEach(function (yy) { [8.95, 18.05].forEach(function (x) { b.tore('mat', .34, .07, x, yy, z + .5, GRIS2, 0, PI / 2, 0, 16, 6); b.cyl('lueur', .3, .3, .05, x, yy, z + .5, 0xffe6b0, 0, 0, PI / 2, 14); }); }); });
    [[8.94, 6, 7], [8.94, -8, -7]].forEach(function (q) { bx(.14, 2.3, .16, q[0], 32.1, q[1] - .1, JAUNE); bx(.14, 2.3, .16, q[0], 32.1, q[2] + 1.1, JAUNE); bx(.14, .18, 2.3, q[0], 33.15, (q[1] + q[2] + 1) / 2, JAUNE); });
    // le toit : cheminée, mât, radômes, antennes
    bx(8, .3, 27.4, 13.5, 43.1, -4, GRIS2); b.dans(13.5, 43, 9, 0, 0, 0, 0, function () { b.nappe('metal', 6, 24, function (q, v) { var a = v * TAU, r = P.mel(1, .82, q); return [cos(a) * 2.9 * r, q * 5.6, sin(a) * 4.4 * r + q * 1]; }, function (q) { return q > .72 ? NOIR : q > .6 ? 0xf1f4f5 : GRIS; }, { auto: true, fermeV: true }); b.boule('mat', 2.2, .1, 3.4, 0, 5.4, 1, 0x101214, 16); });
    b.tour('metal', [[1.5, 0], [1.3, 1], [.9, 6], [.5, 10], [.3, 14], [0, 14.2]], 12, 13.5, 43, -2, GRISC); [[2, 49.5, 6], [1.4, 52.5, 4.4]].forEach(function (q) { bx(q[2], .16, .5, 13.5, q[1], -2, GRISC); bx(.5, .16, q[2], 13.5, q[1], -2, GRISC); [-1, 1].forEach(function (s) { b.cyl('mat', .05, .05, 1.8, 13.5 + s * q[2] / 2, q[1] + .9, -2, NOIR, 0, 0, 0, 5); b.cyl('mat', .05, .05, 1.8, 13.5, q[1] + .9, -2 + s * q[2] / 2, NOIR, 0, 0, 0, 5); }); }); b.boule('lueur', .2, .2, .2, 13.5, 57.3, -2, 0xff4a3a, 8);
    [[11, 44.8, -9, 1.6], [16, 44.6, -9.6, 1.3], [16, 44.4, 1.6, 1.1], [13.5, 44.6, 18, 1.4]].forEach(function (q, n) { var yy = n === 3 ? q[1] - 0 : q[1]; b.cyl('mat', q[3] * .6, q[3] * .75, .9, q[0], yy - q[3] * .9, q[2], GRIS2); b.boule('laque', q[3], q[3], q[3], q[0], yy, q[2], BLANC, 16); });
    for (i = 0; i < 6; i++) b.tube('mat', [[13.5, 57, -2], [10.5 + i * 1.2, 43.2, i % 2 ? 19 : -16]], .025, NOIR, 3);
    // la grande porte, les bittes, les feux, des caisses, une grue
    [34, 42].forEach(function (z) { bx(.6, 4.4, .5, -14.7, 26, z, JAUNE); }); bx(.7, .5, 8.6, -14.7, 28.2, 38, JAUNE); [-34, 0, 40, 84].forEach(function (z) { [-18.3, 18.3].forEach(function (x) { if (x > 0 && z === 0) return; b.boule('lueur', .16, .12, .16, x, 31.1, z, z % 8 ? 0xff5a4a : 0x5affa0, 7); }); });
    bx(2.7, 1.8, 3.6, 17.5, 32, 26, 0x5f7a4a); bx(2.8, .2, 3.7, 17.5, 32.4, 26, FONCE); bx(2.6, 1.8, 3.6, -17.5, 32, 76, ORANGE); b.tour('mat', [[.7, 0], [.6, .4], [.35, 1], [.3, 5]], 12, 17.6, 31, 30.5, JAUNE); b.tube('mat', [[17.6, 36, 30.5], [17.6, 39, 40]], .22, JAUNE, 6); b.tube('mat', [[17.6, 39, 40], [17.6, 34, 40]], .04, NOIR, 4);
    b.fin(gr); gr.children.forEach(function (m) { if (m.userData.hd && m.userData.hd !== 'verre' && m.userData.hd !== 'lueur') m.receiveShadow = true; });

    // le ponton et la passerelle (visibles à l'ancre)
    var pg = new K.Group(), q = new H.Tas(); P.PONTON.forEach(function (r) { q.box('bois', r[3] - r[0] + 1, 1, r[5] - r[2] + 1, (r[0] + r[3] + 1) / 2, r[1] + .5, (r[2] + r[5] + 1) / 2, 0xb98a58, 0, 0, 0, .06); }); for (i = 28; i < 48; i += 5) { q.cyl('mat', .5, .5, 6, -23.2, 20, i + 1, 0x3a444c); q.cyl('mat', .16, .16, 1.1, -22.6, 22.5, i + 1, JAUNE); q.boule('lueur', .16, .16, .16, -22.6, 23.15, i + 1, 0xffe9a0, 8); } q.box('mat', .5, .5, 14, -23.3, 21.7, 38, 0x20252b); q.fin(pg); gr.add(pg);
    // le masque : la mer ne se voit pas dans la coque (dessiné avant l'eau, sans couleur)
    var MM = { P: [], C: [], I: [], n: 0 }; for (w = -84; w < 87; w += 3) { var h0 = P.demi(w, 21.9) - .12, h1 = P.demi(w + 3, 21.9) - .12; if (h0 <= 0 || h1 <= 0) continue; k = MM.n; MM.P.push(-h0, 21.95, w, h0, 21.95, w, h1, 21.95, w + 3, -h1, 21.95, w + 3); for (i = 0; i < 12; i++) MM.C.push(1); MM.I.push(k, k + 1, k + 2, k, k + 2, k + 3); MM.n += 4; }
    var mm = new K.Basic({ side: 2 }); mm.colorWrite = false; mm.transparent = true; var ma = new K.Mesh(geo(MM), mm); ma.renderOrder = 1.5; gr.add(ma);
    return { g: gr, ponton: pg, masque: ma };
  }
  // une tourelle double (g tourne, tubes se lèvent)
  X.tourelle = function (e) {
    var g = new K.Group(), t = new K.Group(), b = new H.Tas(), c = new H.Tas(); b.nappe('metal', 6, 28, function (q, v) { var a = v * TAU, r = Math.pow(q < .8 ? 1 : 1 - (q - .8) * 3.2, 1), k = 1 / Math.pow(Math.pow(abs(cos(a)), 4) + Math.pow(abs(sin(a)), 4), .25); return [cos(a) * 2.5 * k * r * (1 - q * .18), q * 2.3, sin(a) * 2.9 * k * r * (1 - q * .22) + .4 * q]; }, GRIS, { auto: true, fermeV: true, dur: true }); b.box('metal', 3.4, .16, 3.4, 0, 2.3, .4, GRISC); b.cyl('mat', .4, .45, .5, 1, 2.6, 1, GRIS2); b.box('mat', .5, .3, .8, -1.1, 2.5, .3, NOIR); [-1, 1].forEach(function (s) { b.box('mat', .7, .4, .3, s * 2.2, 1.7, -1.6, NOIR); });
    [-.9, .9].forEach(function (x) { c.tour('chrome', [[.42, 0], [.42, 1.2], [.28, 1.5], [.24, 6.2], [.32, 6.3], [.32, 6.8], [.2, 6.85], [.2, 6.4]], 14, x, 0, 0, 0x6a757e, -PI / 2); c.box('mat', .9, .9, .8, x, 0, .1, FONCE); });
    b.fin(g); t.position.set(0, 1.35, -2); c.fin(t); g.add(t); g.scale.setScalar(e || 1); g.userData.tubes = t; return g;
  };
  function radar(l, h) { var g = new K.Group(), b = new H.Tas(); b.nappe('mat', 8, 4, function (u, v) { var x = (u - .5) * l; return [x, (v - .5) * h, -.5 * (1 - 4 * (u - .5) * (u - .5)) * l * .16]; }, function (u, v) { return ((u * 16 | 0) + (v * 8 | 0)) % 2 ? 0x55606a : 0x8a96a0; }, {}); b.nappe('mat', 8, 4, function (u, v) { var x = (.5 - u) * l; return [x, (v - .5) * h, -.5 * (1 - 4 * (u - .5) * (u - .5)) * l * .16 + .05]; }, 0x6a757e, {}); b.box('mat', l * .7, .14, .2, 0, 0, .1, GRISC); b.cyl('mat', .16, .2, 1.4, 0, -.9, .1, GRIS2); b.fin(g); return g; }

  // ================================================= L'ENSEMBLE =================================================
  X.creer = function (O) {
    K = X.K = O.K; H = window.MCModeles; if (!H || !H.Tas) return null; H.matieres(K); X.petit = document.documentElement.classList.contains('touch') || document.body.classList.contains('touch') || ('ontouchstart' in window && min(screen.width, screen.height) < 900);
    X.meubler(); X.panneaux = []; X.plaques = []; X.tCoque = texCoque(); X.tPont = texPont();
    X.mSol = new K.Basic({ vertexColors: true, map: texSol() }); X.mMur = new K.Basic({ vertexColors: true, map: texMur() }); X.mPlafond = new K.Basic({ vertexColors: true, map: texPlafond() }); X.mMeuble = new K.Basic({ vertexColors: true, side: 2 }); X.mLueur = new K.Basic({ vertexColors: true, side: 2 }); X.mVitre = new K.Basic({ vertexColors: true, transparent: true, opacity: .34, depthWrite: false, side: 2 });
    var D = dehors(), n = new K.Group(), corps = new K.Group(); corps.position.y = -OC.MER; n.add(corps); corps.add(D.g);
    var S = { modele: n, corps: corps, dehors: D.g, ponton: D.ponton, masque: D.masque, ponts: [], radars: [], tourelles: [] };
    [[13.5, 54.2, -2, 5, 1.6, 1.1], [13.5, 47.6, 18 - 3, 0, 0, 0]].forEach(function (q) { if (!q[3]) return; var r = radar(q[3], q[4]); r.position.set(q[0], q[1], q[2] - .2); r.userData.v = q[5]; D.g.add(r); S.radars.push(r); }); var r2 = radar(6.4, 2.6); r2.position.set(13.5, 46.4, -12.5); r2.userData.v = -.6; D.g.add(r2); S.radars.push(r2);
    [[0, 27.5, -73], [0, 29.2, -60.5]].forEach(function (q) { var t = X.tourelle(1.12); t.position.set(q[0], q[1], q[2]); D.g.add(t); S.tourelles.push(t); });
    // le drapeau
    var fl = new K.Mesh(new K.Plan(3.6, 2.2, 10, 1), new K.Lambert({ map: toile(128, 80, function (c) { c.fillStyle = '#1c5fa8'; c.fillRect(0, 0, 128, 80); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(18, 48); c.quadraticCurveTo(40, 22, 62, 42); c.quadraticCurveTo(84, 20, 110, 40); c.quadraticCurveTo(84, 34, 66, 56); c.lineTo(58, 56); c.quadraticCurveTo(42, 36, 18, 48); c.fill(); }), side: 2 })); fl.position.set(13.5, 55.2, .1); fl.rotation.y = PI / 2; D.g.add(fl); S.drapeau = fl;
    return S;
  };
  // un pont intérieur à la fois (pour ne pas figer le jeu)
  X.pont = function (S, d) {
    if (S.ponts[d]) return S.ponts[d]; var g = new K.Group(), B = mursDe(d); B.forEach(function (b, i) { if (b.n) g.add(new K.Mesh(geo(b), [X.mSol, X.mMur, X.mPlafond][i])); });
    var t = meublesDe(d); gardes(t, d); cuire(t, g, d);
    // les plaques au-dessus des portes
    SALLES.slice(1).forEach(function (s) { if (deckDe(s.y) !== d) return; portesDe(s).forEach(function (q) { var l = K.label(s.nom, '#fff4d0', .62); l.position.set(q[0], q[1], q[2]); g.add(l); X.plaques.push(l); }); });
    g.visible = false; S.corps.add(g); S.ponts[d] = g; return g;
  };
  function portesDe(s) { var L = []; if (s.y === Y.B && s.id !== 'couloir') { var g = s.u0 < 0 ? -2 : 1; for (var w = s.w0; w <= s.w1; w++) if (P.lire(g, Y.B, w) === 0 && P.lire(g, Y.B, w - 1) !== 0) L.push([g < 0 ? -.85 : -.15, Y.B + 2.45, w + 1]); } else if (s.id === 'machines') L.push([.5, Y.A + 2.5, 15.6]); else if (s.id === 'coeur') { L.push([.5, Y.A + 2.5, 8.4]); } else if (s.id === 'soute') L.push([.5, Y.A + 2.5, -5.6]); else if (s.id === 'sas') L.push([0, Y.H + 2.6, -11.6]); return L; }
  // l'éclairage de tout le navire : [r, g, b] (panne = bleu nuit, alerte = rouge)
  X.lumiere = function (r, g, b) { [X.mSol, X.mMur, X.mPlafond, X.mMeuble].forEach(function (m) { m.color.setRGB(r, g, b); }); var k = max(.12, (r + g + b) / 3); X.mLueur.color.setRGB(max(k, r), k, k); };
  X.has = has; X.deckDe = deckDe; X.toile = function (l, h, f) { return toile(l, h, f); };
  X.plan = P;
})();
