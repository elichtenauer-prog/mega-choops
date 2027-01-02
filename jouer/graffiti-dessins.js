/* MEGA CHOOPS - LES GRAFFITIS : les couleurs, nos lettres, nos dessins (janvier 2027)
   Tout est dessiné ici, trait par trait : aucune police, aucune image, aucun modèle venu d'ailleurs.
   Un graffiti tient dans un petit mot (40 signes au plus, pour passer à l'ami en mode à deux) :
     'm1.5.1.3.CHOOPS'  un mot  (style 1, lettres, contour, fond)
     'd4.5.1.3'         un dessin tout prêt (numéro 4)
     'pk3f9'            un dessin fait par le joueur, rangé dans le carnet : suite de nombres (voir TRAITS)
   Toile : 200 x 100. MCGraff.peindre(contexte, largeur, hauteur, code, carnet) */
(function () {
  'use strict';
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, bas = Math.floor;
  function hasard(g) { var t = g >>> 0; return function () { t = t + 0x6D2B79F5 >>> 0; var e = t; e = Math.imul(e ^ e >>> 15, e | 1); e ^= e + Math.imul(e ^ e >>> 7, e | 61); return ((e ^ e >>> 14) >>> 0) / 4294967296; }; }
  // ---------- les bombes : [nom, couleur, effet]. L'ordre ne change jamais (il est dans les parties) ; lot = la caisse qui la donne (0 = le sac de départ)
  var BOMBES = [
    ['Blanc nuage', '#ffffff', 0, 0], ['Noir encre', '#1a1626', 0, 0], ['Rouge tomate', '#e8342c', 0, 0], ['Jaune citron', '#ffd21f', 0, 0], ['Bleu piscine', '#1f9be8', 0, 0],
    ['Orange clémentine', '#ff8a1f', 0, 1], ['Rose bonbon', '#ff6fb5', 0, 1], ['Vert pomme', '#63c83a', 0, 2], ['Violet raisin', '#7a3fd0', 0, 2], ['Turquoise lagon', '#1fd0c0', 0, 3], ['Brun chocolat', '#7a4524', 0, 3],
    ['Bleu nuit', '#1d2f7a', 0, 4], ['Pêche', '#ffc39a', 0, 4], ['Rose fluo', '#ff2fa0', 1, 5], ['Vert fluo', '#4dff3a', 1, 5], ['Jaune fluo', '#f2ff2a', 1, 6], ['Orange fluo', '#ff5a1a', 1, 6],
    ['Argent', '#c8d2dc', 2, 7], ['Or', '#ffc22e', 3, 7], ['Nuit étoilée', '#2a1f6a', 4, 8], ['Arc-en-ciel', '#ff5a8a', 5, 9]];
  function teinte(h, k) { var n = parseInt(h.slice(1), 16), f = function (d) { var v = n >> d & 255; return bas(k > 0 ? v + (255 - v) * k : v * (1 + k)); }; return 'rgb(' + f(16) + ',' + f(8) + ',' + f(0) + ')'; }
  // la peinture d'une bombe, étalée entre deux points
  function encre(c, i, x0, y0, x1, y1, plat) {
    var b = BOMBES[i] || BOMBES[0], e = b[2], g; if (plat && e < 2) return b[1]; g = c.createLinearGradient(x0, y0, x1, y1);
    if (e === 5) ['#ff3b4a', '#ff9a1f', '#ffe02a', '#4fd84a', '#2aa8ff', '#9a4bff'].forEach(function (q, n) { g.addColorStop(n / 5, q); });
    else if (e === 2 || e === 3) { var a = e === 2 ? ['#f6fbff', '#9fb0c0', '#ffffff', '#7f90a4'] : ['#fff2a0', '#e89a10', '#ffe56a', '#c87a08']; a.forEach(function (q, n) { g.addColorStop([0, .48, .56, 1][n], q); }); }
    else if (e === 4) { g.addColorStop(0, '#1a1450'); g.addColorStop(.6, '#5a2f9a'); g.addColorStop(1, '#ff7ac0'); }
    else { g.addColorStop(0, teinte(b[1], .34)); g.addColorStop(.55, b[1]); g.addColorStop(1, teinte(b[1], -.2)); }
    return g;
  }

  // =====================================================================================
  //  1. NOS LETTRES : un squelette par lettre (points de 0 à 10, le bas à 10), habillé ensuite en gros boudins
  // =====================================================================================
  var LET = {
    A: [0, 10, 2, 3, 4, 0, 6, 3, 8, 10, '/', 1.6, 6.6, 6.6, 6.2], B: [1, 10, 1, 0, 5, .4, 6.4, 2.6, 4.6, 4.8, 1.6, 5, '/', 4.6, 4.8, 7, 7.2, 5.4, 9.6, 1, 10], C: [7, 2, 4.6, 0, 1.6, 1.6, .6, 5, 1.6, 8.6, 4.6, 10, 7.2, 8.4],
    D: [1, 10, 1, 0, 5, 1, 7.4, 5, 5, 9.2, 1, 10], E: [7, .4, 1.2, 0, 1, 10, 7.2, 9.8, '/', 1.2, 5, 5.8, 4.6], F: [7.2, .2, 1.4, 0, 1, 10, '/', 1.4, 5, 6, 4.6], G: [7, 1.8, 4.4, 0, 1.4, 1.8, .6, 5.4, 2, 9, 5, 10, 7.2, 8.6, 7.2, 5.6, 4.6, 5.6],
    H: [1, 0, 1, 10, '/', 7, 0, 7, 10, '/', 1, 5.4, 7, 4.6], I: [2, 0, 2, 10], J: [6, 0, 6, 7.4, 4.4, 9.8, 1.8, 9.4, .6, 7], K: [1, 0, 1, 10, '/', 6.8, .2, 1.4, 5.4, 7.2, 10], L: [1, 0, 1, 10, 6.8, 9.6],
    M: [0, 10, 1, 0, 4.4, 6, 7.8, 0, 9, 10], N: [.8, 10, .8, 0, 7, 10, 7, 0], O: [4.2, 0, 1.2, 1.8, .6, 5, 1.4, 8.6, 4.2, 10, 7, 8.4, 7.8, 5, 7, 1.6, 4.2, 0], P: [1, 10, 1, 0, 5.2, .4, 7, 3, 5, 5.8, 1.4, 6],
    Q: [4.2, 0, 1.2, 1.8, .6, 5, 1.4, 8.4, 4.2, 9.6, 7, 8.2, 7.8, 5, 7, 1.6, 4.2, 0, '/', 5, 7, 8.2, 10.4], R: [1, 10, 1, 0, 5.2, .4, 6.8, 2.8, 4.8, 5.2, 1.4, 5.4, '/', 4.2, 5.4, 7.2, 10], S: [6.8, 1.6, 4.4, 0, 1.6, 1, 1.2, 3.6, 4, 5, 6.8, 6.6, 6.4, 9, 3.6, 10, .8, 8.6],
    T: [0, .3, 7.8, 0, '/', 4, .2, 4, 10], U: [1, 0, 1, 7, 2.6, 9.7, 5.4, 9.7, 7, 7, 7, 0], V: [.4, 0, 4, 10, 7.6, 0], W: [0, 0, 1.8, 10, 4.6, 3.6, 7.4, 10, 9.2, 0], X: [.6, 0, 7.2, 10, '/', 7.2, 0, .6, 10], Y: [.4, 0, 4, 5.2, 7.6, 0, '/', 4, 5.2, 3.8, 10], Z: [.8, .3, 7, 0, .8, 10, 7.4, 9.7],
    0: [4, 0, 1.2, 2, .8, 5, 1.4, 8.4, 4, 10, 6.6, 8.2, 7.2, 5, 6.6, 1.8, 4, 0], 1: [1, 2.6, 3.6, 0, 3.6, 10], 2: [.8, 2.4, 3.6, 0, 6.6, 1.8, 5.8, 4.6, .8, 10, 7, 9.7], 3: [1, 1, 4.6, 0, 6.4, 2.4, 3.2, 4.8, '/', 3.2, 4.8, 7, 7, 4.8, 9.8, .8, 9], 4: [5.4, 10, 5.4, 0, .6, 6.8, 7.4, 6.6],
    5: [6.6, .2, 1.6, .2, 1.2, 4.4, 4.8, 4, 7, 6.8, 4.8, 9.8, .8, 9], 6: [6, .2, 2.4, 2.8, .8, 6.8, 3.4, 10, 6.6, 8, 5.4, 5, 1.6, 5.6], 7: [.6, .2, 7.2, 0, 3, 10], 8: [4, 4.6, 1.4, 2.4, 4, 0, 6.6, 2.4, 4, 4.6, .8, 7.4, 4, 10, 7.2, 7.4, 4, 4.6], 9: [6.4, 4.4, 2.6, 5, 1.2, 2.2, 4, 0, 6.8, 2.2, 6.2, 6.6, 3, 10],
    '!': [2, 0, 2, 6.2, '/', 2, 9.6, 2.1, 9.7], '?': [.8, 2, 3.6, 0, 6.2, 2, 3.6, 4.8, 3.5, 6.4, '/', 3.5, 9.6, 3.6, 9.7], '+': [3.6, 2, 3.6, 8, '/', .6, 5, 6.6, 5], '-': [.8, 5.4, 5.6, 5]
  };
  var LARG = { I: 4, 1: 5.4, '!': 4, M: 9, W: 9.2, L: 7, J: 7, '-': 6.4, '+': 7.2, '?': 7, ' ': 4 };
  function traits(L) { var r = [[]], a = LET[L]; if (!a) return []; for (var i = 0; i < a.length; i++) { if (a[i] === '/') { r.push([]); continue; } r[r.length - 1].push([a[i], a[++i]]); } return r; }
  // le mot devient une liste de lignes placées sur la toile, avec du rythme
  function placer(mot, style) {
    var w = 0, i, n = mot.length; for (i = 0; i < n; i++) w += (LARG[mot[i]] || 8) + (style === 2 ? 1.3 : .6); var ech = min(6.4, 158 / w), x = 100 - w * ech / 2, out = [], R = hasard(n * 77 + style * 13 + mot.charCodeAt(0));
    for (i = 0; i < n; i++) {
      var la = (LARG[mot[i]] || 8) + (style === 2 ? 1.3 : .6), saut = style === 0 ? sin(i * 1.9 + .6) * 5 : style === 1 ? (i % 2 ? -3.5 : 3.5) : 0, tour = style === 0 ? (R() - .5) * .24 : style === 1 ? (i % 2 ? .06 : -.06) : 0, pen = style === 2 ? -.3 : style === 3 ? -.12 : 0, hh = min(ech, 6.2), T = traits(mot[i]), cx = x + la * ech / 2, arc = style === 3 ? -sin((i + .5) / n * PI) * 9 + 4 : 0;
      T.forEach(function (t) { out.push(t.map(function (q) { var a = (q[0] - la / 2 + .2) * ech, b = (q[1] - 5) * hh; a += b * pen; return [cx + a * cos(tour) - b * sin(tour), 49 + saut + arc + a * sin(tour) + b * cos(tour)]; })); }); x += la * ech;
    }
    out.ech = ech; return out;
  }
  function tracer(c, L, rond) { c.beginPath(); L.forEach(function (t) { c.moveTo(t[0][0], t[0][1]); if (!rond || t.length < 3) { for (var i = 1; i < t.length; i++) c.lineTo(t[i][0], t[i][1]); } else { for (i = 1; i < t.length - 1; i++) { var fin = i === t.length - 2; c.quadraticCurveTo(t[i][0], t[i][1], fin ? t[i + 1][0] : (t[i][0] + t[i + 1][0]) / 2, fin ? t[i + 1][1] : (t[i][1] + t[i + 1][1]) / 2); } } }); }

  // =====================================================================================
  //  2. LES FONDS ET LES PETITES DÉCORATIONS
  // =====================================================================================
  function halo(c, f) { c.save(); c.globalAlpha *= .55; c.shadowBlur = 0; f(); c.restore(); }
  function nuage(c, i, g) {   // le nuage de peinture derrière tout le reste
    var R = hasard(g), k; c.fillStyle = encre(c, i, 0, 4, 0, 96); c.beginPath(); for (k = 0; k < 13; k++) { var a = k / 13 * TAU, r = 13 + R() * 9, x = 100 + cos(a) * 74, y = 50 + sin(a) * 27; c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.fill(); c.beginPath(); c.ellipse(100, 50, 80, 33, 0, 0, TAU); c.fill();
    for (k = 0; k < 26; k++) { var an = R() * TAU, d = .96 + R() * .3; c.beginPath(); c.arc(100 + cos(an) * 84 * d, 50 + sin(an) * 40 * d, .6 + R() * 2.2, 0, TAU); c.fill(); }
    c.save(); c.globalAlpha *= .28; c.fillStyle = '#fff'; for (k = 0; k < 9; k++) { c.beginPath(); c.arc(28 + R() * 144, 18 + R() * 64, 2 + R() * 5, 0, TAU); c.fill(); } c.restore();
  }
  function coulures(c, i, g, n, y0) { var R = hasard(g + 5); c.fillStyle = encre(c, i, 0, 60, 0, 98, true); for (var k = 0; k < n; k++) { var x = 32 + R() * 136, l = 6 + R() * 15, w = .9 + R() * .8, y = (y0 || 74) + R() * 5; c.fillRect(x - w, y, w * 2, l); c.beginPath(); c.arc(x, y + l, w * 1.45, 0, TAU); c.fill(); } }
  function etoile(c, x, y, r, n, rot) { c.beginPath(); for (var k = 0; k < (n || 5) * 2; k++) { var a = (rot || -PI / 2) + k * PI / (n || 5), d = k % 2 ? r * .45 : r; c[k ? 'lineTo' : 'moveTo'](x + cos(a) * d, y + sin(a) * d); } c.closePath(); }
  function coeur(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.9, y - r * .2, x - r * .9, y - r * 1.5, x, y - r * .45); c.bezierCurveTo(x + r * .9, y - r * 1.5, x + r * 1.9, y - r * .2, x, y + r); c.closePath(); }
  function eclair(c, x, y, r) { c.beginPath(); [[.15, -1], [-.65, .15], [-.08, .1], [-.3, 1], [.65, -.25], [.08, -.2], [.5, -1]].forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](x + q[0] * r, y + q[1] * r); }); c.closePath(); }
  function couronne(c, x, y, r) { c.beginPath(); [[-1, .6], [-1.1, -.5], [-.5, .05], [0, -.9], [.5, .05], [1.1, -.5], [1, .6]].forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](x + q[0] * r, y + q[1] * r); }); c.closePath(); }
  function goutte(c, x, y, r) { c.beginPath(); c.moveTo(x, y - r * 1.2); c.bezierCurveTo(x + r * .2, y - r * .4, x + r, y, x + r * .8, y + r * .5); c.arc(x, y + r * .35, r * .82, .2, PI - .2); c.bezierCurveTo(x - r, y, x - r * .2, y - r * .4, x, y - r * 1.2); c.closePath(); }

  function mot(c, style, A, B, C, t) {
    var L = placer(t, style), e = L.ech * (style === 2 ? 2.1 : style === 3 ? 2.5 : 2.75), rond = style !== 2; e = min(e, 17); nuage(c, C, t.length * 31 + style); coulures(c, B, t.length * 7 + style, 6);
    c.lineCap = style === 2 ? 'square' : 'round'; c.lineJoin = style === 2 ? 'miter' : 'round'; c.miterLimit = 3;
    var o = encre(c, B, 0, 15, 0, 90, true), k; for (k = 7; k >= 0; k--) { c.save(); c.translate(k * .75, k * .75); tracer(c, L, rond); c.lineWidth = e + 6; c.strokeStyle = o; c.stroke(); c.restore(); }   // l'ombre en relief et le contour
    if (B !== 0) { tracer(c, L, rond); c.lineWidth = e + 2.2; c.strokeStyle = '#ffffff'; c.globalAlpha *= .9; c.stroke(); c.globalAlpha /= .9; }
    tracer(c, L, rond); c.lineWidth = e; c.strokeStyle = encre(c, A, 0, 18, style === 3 ? 60 : 0, 82); c.stroke();
    c.save(); c.globalAlpha *= .75; c.translate(-e * .2, -e * .22); tracer(c, L, rond); c.lineWidth = max(.9, e * .11); c.strokeStyle = '#fff'; c.setLineDash([e * 1.3, e * .8, e * .25, e * 2]); c.stroke(); c.restore();
    c.fillStyle = encre(c, A, 0, 0, 0, 40); c.strokeStyle = o; c.lineWidth = 2; c.lineJoin = 'round';
    if (style === 0) { etoile(c, 22, 24, 9); c.stroke(); c.fill(); etoile(c, 180, 72, 7); c.stroke(); c.fill(); } else if (style === 1) { couronne(c, 100, 10, 9); c.stroke(); c.fill(); } else if (style === 2) { eclair(c, 16, 50, 15); c.stroke(); c.fill(); eclair(c, 185, 50, 15); c.stroke(); c.fill(); } else { coeur(c, 20, 70, 7); c.stroke(); c.fill(); coeur(c, 181, 24, 7); c.stroke(); c.fill(); }
  }

  // =====================================================================================
  //  3. NOS DESSINS TOUT PRÊTS. A = le principal, B = le contour, C = le fond
  // =====================================================================================
  function F(c, A, B, f, lw) { f(); c.lineWidth = lw || 3.2; c.strokeStyle = encre(c, B, 0, 0, 0, 100, true); c.stroke(); c.fillStyle = A; c.fill(); }
  function oeil(c, x, y, r, dx) { c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, y, r, r * 1.15, 0, 0, TAU); c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#1a1626'; c.stroke(); c.fillStyle = '#1a1626'; c.beginPath(); c.arc(x + (dx || 0), y + r * .15, r * .52, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(x + (dx || 0) + r * .18, y - r * .1, r * .18, 0, TAU); c.fill(); }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function sourire(c, x, y, r) { c.beginPath(); c.arc(x, y, r, .15, PI - .15); c.lineWidth = 2.4; c.strokeStyle = '#1a1626'; c.stroke(); }
  function bombe(c, x, y, a, col, B) { c.save(); c.translate(x, y); c.rotate(a); F(c, col, B, function () { rr(c, -5, -8, 10, 19, 2.4); }, 2.4); F(c, '#dfe6ee', B, function () { rr(c, -3.4, -12, 6.8, 4.6, 1.6); }, 2); c.fillStyle = '#fff'; c.globalAlpha *= .6; c.fillRect(-3, -5, 1.8, 13); c.restore(); }
  var DESSINS = [
    ['Le monstre à casquette', function (c, a, B, A) { // un gros monstre poilu et gentil
      F(c, a, B, function () { c.beginPath(); c.moveTo(62, 92); for (var i = 0; i <= 22; i++) { var t = PI + i / 22 * PI, r = i % 2 ? 41 : 36; c.lineTo(100 + cos(t) * r, 56 + sin(t) * r); } c.lineTo(138, 92); for (i = 0; i < 7; i++) c.lineTo(133 - i * 11, i % 2 ? 92 : 86); c.closePath(); });
      F(c, encre(c, A === 2 ? 4 : 2, 0, 10, 0, 32), B, function () { c.beginPath(); c.moveTo(66, 34); c.quadraticCurveTo(70, 8, 100, 9); c.quadraticCurveTo(131, 8, 135, 34); c.quadraticCurveTo(152, 34, 163, 41); c.quadraticCurveTo(140, 44, 66, 38); c.closePath(); }); c.fillStyle = '#fff'; etoile(c, 100, 22, 7); c.fill();
      oeil(c, 86, 52, 10, 2); oeil(c, 113, 52, 10, 2); F(c, '#7a1f3a', B, function () { c.beginPath(); c.moveTo(78, 68); c.quadraticCurveTo(100, 74, 122, 68); c.quadraticCurveTo(118, 86, 100, 86); c.quadraticCurveTo(82, 86, 78, 68); c.closePath(); }, 2.4); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(85, 70.5); c.lineTo(90, 78); c.lineTo(94, 72); c.moveTo(107, 72); c.lineTo(111, 78); c.lineTo(116, 70.5); c.fill(); bombe(c, 48, 66, -.35, a, B); }],
    ['Le poulpe peintre', function (c, a, B) {
      var i; for (i = 0; i < 6; i++) { var s = i - 2.5, x = 100 + s * 24; c.lineCap = 'round'; [[13, encre(c, B, 0, 0, 0, 100, true)], [8.5, a]].forEach(function (q) { c.beginPath(); c.moveTo(100 + s * 9, 58); c.bezierCurveTo(100 + s * 14, 84, x, 92, x + s * 4, 78 - Math.abs(s) * 7); c.lineWidth = q[0]; c.strokeStyle = q[1]; c.stroke(); }); }
      F(c, a, B, function () { c.beginPath(); c.moveTo(72, 62); c.bezierCurveTo(60, 22, 80, 8, 100, 8); c.bezierCurveTo(120, 8, 140, 22, 128, 62); c.quadraticCurveTo(100, 76, 72, 62); c.closePath(); }); oeil(c, 88, 44, 9, -1); oeil(c, 113, 44, 9, -1); sourire(c, 100, 55, 7); bombe(c, 30, 50, -.5, '#ff6fb5', B); bombe(c, 170, 50, .5, '#ffd21f', B); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(84, 22, 8, 4, -.6, 0, TAU); c.fill(); }],
    ['La fusée', function (c, a, B) {
      c.save(); c.translate(100, 50); c.rotate(.95); F(c, encre(c, 3, 0, 20, 0, 60), B, function () { c.beginPath(); c.moveTo(-10, 26); c.quadraticCurveTo(-13, 46, -3, 44); c.quadraticCurveTo(0, 66, 4, 44); c.quadraticCurveTo(13, 46, 10, 26); c.closePath(); }); [-1, 1].forEach(function (s) { F(c, encre(c, 2, 0, 0, 0, 30), B, function () { c.beginPath(); c.moveTo(s * 12, 4); c.quadraticCurveTo(s * 30, 14, s * 25, 34); c.lineTo(s * 11, 24); c.closePath(); }); });
      F(c, a, B, function () { c.beginPath(); c.moveTo(0, -50); c.bezierCurveTo(22, -28, 19, 6, 11, 28); c.lineTo(-11, 28); c.bezierCurveTo(-19, 6, -22, -28, 0, -50); c.closePath(); }); F(c, '#bff0ff', B, function () { c.beginPath(); c.arc(0, -14, 8.5, 0, TAU); }); c.fillStyle = '#fff'; c.beginPath(); c.arc(-3, -17, 2.6, 0, TAU); c.fill(); c.restore(); c.fillStyle = '#fff'; [[38, 24, 6], [60, 12, 3.5], [165, 78, 6], [30, 50, 3], [150, 88, 3]].forEach(function (q) { etoile(c, q[0], q[1], q[2], 4); c.fill(); }); }],
    ['Le chat des toits', function (c, a, B) {
      F(c, encre(c, B, 0, 0, 0, 100, true), B, function () { c.beginPath(); c.moveTo(24, 96); c.lineTo(24, 84); c.lineTo(64, 78); c.lineTo(136, 78); c.lineTo(176, 84); c.lineTo(176, 96); c.closePath(); }); c.lineCap = 'round'; [[12, encre(c, B, 0, 0, 0, 100, true)], [7, a]].forEach(function (q) { c.beginPath(); c.moveTo(124, 74); c.bezierCurveTo(164, 78, 164, 44, 148, 34); c.lineWidth = q[0]; c.strokeStyle = q[1]; c.stroke(); });
      F(c, a, B, function () { c.beginPath(); c.moveTo(74, 80); c.quadraticCurveTo(70, 50, 100, 48); c.quadraticCurveTo(132, 50, 128, 80); c.closePath(); }); F(c, a, B, function () { c.beginPath(); c.moveTo(70, 44); c.lineTo(68, 12); c.lineTo(86, 22); c.quadraticCurveTo(100, 18, 114, 22); c.lineTo(132, 12); c.lineTo(130, 44); c.quadraticCurveTo(124, 64, 100, 64); c.quadraticCurveTo(76, 64, 70, 44); c.closePath(); });
      c.fillStyle = '#f2ff2a'; [[86, 1], [114, -1]].forEach(function (q) { c.beginPath(); c.ellipse(q[0], 38, 7.5, 6.5, 0, 0, TAU); c.fill(); c.lineWidth = 1.8; c.strokeStyle = '#1a1626'; c.stroke(); }); c.fillStyle = '#1a1626'; c.fillRect(84.6, 33, 2.8, 10); c.fillRect(112.6, 33, 2.8, 10); c.fillStyle = '#ff6fb5'; c.beginPath(); c.moveTo(96, 48); c.lineTo(104, 48); c.lineTo(100, 52); c.fill(); c.lineWidth = 1.6; c.beginPath(); [-1, 1].forEach(function (s) { c.moveTo(100 + s * 12, 50); c.lineTo(100 + s * 36, 46); c.moveTo(100 + s * 12, 53); c.lineTo(100 + s * 36, 55); }); c.stroke(); }],
    ['La grande vague', function (c, a, B) {
      F(c, a, B, function () { c.beginPath(); c.moveTo(18, 88); c.bezierCurveTo(40, 88, 50, 20, 104, 12); c.bezierCurveTo(140, 8, 158, 30, 150, 46); c.bezierCurveTo(140, 32, 118, 34, 112, 50); c.bezierCurveTo(106, 72, 140, 80, 184, 84); c.lineTo(182, 92); c.lineTo(18, 92); c.closePath(); }); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 3; [[0, 0], [9, 9], [18, 18]].forEach(function (q) { c.beginPath(); c.moveTo(42 + q[0], 84); c.bezierCurveTo(56 + q[0], 80, 60 + q[0], 34 + q[1], 102 + q[0] * .3, 22 + q[1]); c.stroke(); });
      c.fillStyle = '#fff'; [[150, 44, 6], [142, 34, 5.5], [130, 28, 5], [158, 54, 4], [164, 40, 3], [150, 60, 2.6], [120, 30, 4]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], q[2], 0, TAU); c.fill(); }); F(c, encre(c, 3, 0, 4, 0, 40), B, function () { c.beginPath(); c.arc(42, 26, 13, 0, TAU); }); }],
    ['Le robot qui danse', function (c, a, B) {
      var n = encre(c, B, 0, 0, 0, 100, true); c.lineCap = 'round'; [[9, n], [5, a]].forEach(function (q) { c.beginPath(); c.moveTo(76, 56); c.lineTo(54, 44); c.lineTo(48, 22); c.moveTo(124, 56); c.lineTo(148, 62); c.lineTo(158, 42); c.moveTo(90, 74); c.lineTo(84, 92); c.moveTo(110, 74); c.lineTo(124, 84); c.lineTo(122, 93); c.lineWidth = q[0]; c.strokeStyle = q[1]; c.stroke(); });
      F(c, a, B, function () { rr(c, 76, 44, 48, 34, 7); }); F(c, '#fff', B, function () { rr(c, 86, 52, 28, 16, 4); }, 2); c.fillStyle = '#e8342c'; coeur(c, 100, 60, 5.5); c.fill(); c.save(); c.translate(100, 26); c.rotate(-.1); c.beginPath(); c.moveTo(0, -14); c.lineTo(0, -22); c.lineWidth = 3; c.strokeStyle = n; c.stroke(); F(c, '#ffd21f', B, function () { c.beginPath(); c.arc(0, -22, 3.6, 0, TAU); }, 2); F(c, a, B, function () { rr(c, -22, -14, 44, 28, 8); }); F(c, '#1a1626', B, function () { rr(c, -17, -9, 34, 17, 6); }, 1); c.strokeStyle = '#4dff3a'; c.lineWidth = 3; c.beginPath(); c.arc(-8, 1, 4, PI, TAU); c.moveTo(12, 1); c.arc(8, 1, 4, TAU, PI, true); c.stroke(); c.restore(); c.fillStyle = '#fff'; eclair(c, 32, 62, 10); c.fill(); eclair(c, 170, 76, 8); c.fill(); }],
    ['Le bébé dragon', function (c, a, B) {
      F(c, encre(c, 5, 0, 0, 0, 50), B, function () { c.beginPath(); [[84, 20], [80, 2], [94, 14], [102, 0], [107, 15], [122, 4], [117, 22]].forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); }); F(c, a, B, function () { c.beginPath(); c.moveTo(62, 46); c.bezierCurveTo(58, 16, 92, 12, 106, 15); c.bezierCurveTo(134, 18, 140, 36, 138, 46); c.bezierCurveTo(166, 46, 172, 64, 158, 74); c.bezierCurveTo(132, 90, 78, 92, 68, 74); c.closePath(); });
      c.fillStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.ellipse(118, 72, 34, 9, -.05, 0, TAU); c.fill(); oeil(c, 92, 40, 12, 3); oeil(c, 122, 38, 10, 3); c.fillStyle = '#1a1626'; c.beginPath(); c.ellipse(148, 55, 2.4, 3.4, .3, 0, TAU); c.ellipse(158, 57, 2, 3, .3, 0, TAU); c.fill(); c.lineWidth = 2.6; c.strokeStyle = '#1a1626'; c.lineCap = 'round'; c.beginPath(); c.moveTo(92, 66); c.quadraticCurveTo(124, 80, 156, 66); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(138, 72); c.lineTo(142, 79); c.lineTo(146, 70); c.fill();
      F(c, encre(c, 2, 168, 50, 190, 70), B, function () { c.beginPath(); c.moveTo(168, 66); c.quadraticCurveTo(178, 50, 192, 54); c.quadraticCurveTo(186, 62, 194, 68); c.quadraticCurveTo(182, 76, 168, 70); c.closePath(); }, 2.4); }],
    ['Le coeur qui brille', function (c, a, B) { c.save(); c.globalAlpha *= .8; c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 4; for (var i = 0; i < 14; i++) { var t = i / 14 * TAU + .2; c.beginPath(); c.moveTo(100 + cos(t) * 56, 50 + sin(t) * 42); c.lineTo(100 + cos(t) * (72 + i % 2 * 8), 50 + sin(t) * (47 + i % 2 * 3)); c.stroke(); } c.restore(); F(c, a, B, function () { coeur(c, 100, 52, 33); }, 6); c.strokeStyle = '#fff'; c.lineCap = 'round'; c.lineWidth = 5; c.beginPath(); c.moveTo(69, 42); c.quadraticCurveTo(70, 28, 80, 24); c.stroke(); c.beginPath(); c.arc(68, 52, 1.5, 0, TAU); c.stroke(); }],
    ['La couronne', function (c, a, B) { F(c, a, B, function () { couronne(c, 100, 52, 42); }, 5); F(c, a, B, function () { rr(c, 57, 72, 86, 14, 4); }, 4); [[54, 27, 4], [100, 12, 6], [146, 27, 4]].forEach(function (q) { F(c, encre(c, 2, 0, q[1] - 5, 0, q[1] + 6), B, function () { c.beginPath(); c.arc(q[0], q[1], 6, 0, TAU); }); }); [[72, 4], [100, 2], [128, 7]].forEach(function (q) { c.fillStyle = encre(c, q[1], 0, 73, 0, 85); c.beginPath(); c.arc(q[0], 79, 4.4, 0, TAU); c.fill(); }); }],
    ['La petite fleur', function (c, a, B) { c.lineCap = 'round'; [[8, encre(c, B, 0, 0, 0, 100, true)], [4.4, encre(c, 7, 0, 50, 0, 96)]].forEach(function (q) { c.beginPath(); c.moveTo(100, 50); c.quadraticCurveTo(108, 72, 98, 95); c.lineWidth = q[0]; c.strokeStyle = q[1]; c.stroke(); }); [[1, 110, 76], [-1, 95, 82]].forEach(function (q) { F(c, encre(c, 7, 0, 60, 0, 90), B, function () { c.beginPath(); c.ellipse(q[1] + q[0] * 9, q[2], 11, 5.5, -q[0] * .5, 0, TAU); }, 2.6); }); for (var i = 0; i < 7; i++) { var t = i / 7 * TAU; F(c, a, B, function () { c.beginPath(); c.ellipse(100 + cos(t) * 20, 34 + sin(t) * 18, 12.5, 9.5, t, 0, TAU); }, 2.6); } F(c, encre(c, 3, 0, 22, 0, 46), B, function () { c.beginPath(); c.arc(100, 34, 12, 0, TAU); }, 2.6); c.fillStyle = '#1a1626'; c.beginPath(); c.arc(95.5, 32, 1.9, 0, TAU); c.arc(104.5, 32, 1.9, 0, TAU); c.fill(); sourire(c, 100, 34, 5); }]
  ];

  // =====================================================================================
  //  4. LES DESSINS DU JOUEUR : une liste de nombres
  //     TRAITS : 524288 + couleur + taille * 32 + outil * 128 = début d'un trait ; sinon x * 128 + y (x de 0 à 255, y de 0 à 127)
  //     outil : 0 bombe, 1 feutre, 2 gomme, 3 et plus = tampon (étoile, coeur, éclair, couronne, goutte)
  // =====================================================================================
  var DEB = 524288, TAILLES = [3, 7, 14, 26], TAMPONS = [etoile, coeur, eclair, couronne, goutte];
  function debut(co, ta, ou) { return DEB + co + ta * 32 + ou * 128; }
  function point(x, y) { return max(0, min(255, Math.round(x / 200 * 255))) * 128 + max(0, min(127, Math.round(y / 100 * 127))); }
  function xy(n) { return [(n >> 7) / 255 * 200, (n & 127) / 127 * 100]; }
  function unTrait(c, h, pts) {
    var co = h & 31, ta = TAILLES[h >> 5 & 3], ou = h >> 7 & 15; if (!pts.length) return; c.save();
    if (ou >= 3) { var q = xy(pts[0]), f = TAMPONS[ou - 3] || etoile, r = ta * .9 + 2; c.lineJoin = 'round'; f(c, q[0], q[1], r); c.lineWidth = 1.4 + r * .16; c.strokeStyle = co === 1 ? '#ffffff' : '#1a1626'; c.stroke(); c.fillStyle = encre(c, co, 0, q[1] - r, 0, q[1] + r); c.fill(); c.restore(); return; }
    var P = pts.map(xy), i; c.lineCap = c.lineJoin = 'round'; if (ou === 2) c.globalCompositeOperation = 'destination-out'; c.strokeStyle = ou === 2 ? '#000' : encre(c, co, 0, 0, (BOMBES[co] || [])[2] === 5 ? 200 : 60, 100, true);
    function ligne(l, al) { c.globalAlpha = al; c.lineWidth = l; c.beginPath(); c.moveTo(P[0][0], P[0][1]); if (P.length < 2) c.lineTo(P[0][0] + .01, P[0][1]); for (i = 1; i < P.length; i++) { var n = P[i + 1]; if (n) c.quadraticCurveTo(P[i][0], P[i][1], (P[i][0] + n[0]) / 2, (P[i][1] + n[1]) / 2); else c.lineTo(P[i][0], P[i][1]); } c.stroke(); }
    if (ou === 0) { ligne(ta * 1.5, .16); ligne(ta * 1.25, .3); ligne(ta * .95, .96); var R = hasard(pts[0] + pts.length); c.globalAlpha = .7; c.fillStyle = c.strokeStyle; for (i = 0; i < P.length; i++) { var a = R() * TAU, d = ta * (.6 + R() * .5); c.beginPath(); c.arc(P[i][0] + cos(a) * d, P[i][1] + sin(a) * d, .25 + R() * .5, 0, TAU); c.fill(); } } else ligne(ta, 1);
    c.restore();
  }
  function libre(c, L) { var h = null, p = []; (L || []).forEach(function (n) { if (n >= DEB) { if (h != null) unTrait(c, h, p); h = n - DEB; p = []; } else p.push(n); }); if (h != null) unTrait(c, h, p); }

  // =====================================================================================
  //  5. PEINDRE UN CODE
  // =====================================================================================
  function lire(code) { code = String(code || ''); if (code[0] === 'p') return { g: 'p', id: code.slice(1) }; var q = code.slice(1).split('.'), e = function (n, d) { n = parseInt(n, 10); return n >= 0 ? n : d; }; return { g: code[0], n: e(q[0], 0), c: [min(BOMBES.length - 1, e(q[1], 2)), min(BOMBES.length - 1, e(q[2], 1)), min(BOMBES.length - 1, e(q[3], 3))], t: propre(q[4]) }; }
  function propre(t) { return String(t || '').toUpperCase().normalize('NFD').replace(/[^A-Z0-9!?+\- ]/g, '').slice(0, 9); }
  function ecrire(o) { return o.g === 'p' ? 'p' + o.id : o.g + o.n + '.' + o.c.join('.') + (o.g === 'm' ? '.' + o.t : ''); }
  // carnet : fonction (id) -> liste de nombres, ou null
  function peindre(c, W, H, code, carnet) {
    var o = lire(code); c.save(); c.scale(W / 200, H / 100); c.lineJoin = 'round';
    try { if (o.g === 'p') { if (W >= 300) { var t = document.createElement('canvas'); t.width = W; t.height = H; var x = t.getContext('2d'); x.scale(W / 200, H / 100); libre(x, carnet && carnet(o.id)); c.drawImage(t, 0, 0, 200, 100); } else libre(c, carnet && carnet(o.id)); } else if (o.g === 'm') mot(c, o.n % 4, o.c[0], o.c[1], o.c[2], o.t || 'CHOOPS'); else { var d = DESSINS[o.n % DESSINS.length]; nuage(c, o.c[2], o.n * 17 + 3); coulures(c, o.c[2], o.n, 5, 82); c.lineJoin = 'round'; d[1](c, encre(c, o.c[0], 0, 8, 0, 92), o.c[1], o.c[0]); } } catch (e) { console.error('graffiti', code, e); }
    c.restore();
  }
  window.MCGraff = { BOMBES: BOMBES, DESSINS: DESSINS, STYLES: ['Bulles', 'Zigzag', 'Éclair', 'Arc'], TAILLES: TAILLES, TAMPONS: ['⭐', '❤️', '⚡', '👑', '💧'], peindre: peindre, libre: libre, unTrait: unTrait, lire: lire, ecrire: ecrire, propre: propre, debut: debut, point: point, DEB: DEB, encre: encre, hasard: hasard };
})();
