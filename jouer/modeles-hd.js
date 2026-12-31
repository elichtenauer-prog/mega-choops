/* MEGA CHOOPS - Modèles détaillés (décembre 2026)
   Demande d'Edouard : bateaux, voitures, poissons et requins plus détaillés.
   Ce fichier ne fait que FABRIQUER des modèles : coques arrondies, bois à planches, peinture qui reflète le ciel, voiles gonflées,
   poissons qui ondulent. Il ne change rien au jeu (vitesses, sièges, points de vie, sauvegarde).
   Chaque modèle est fusionné par matière (au plus 8 morceaux à dessiner), donc souvent moins lourd que l'ancien assemblage de boîtes.
   Repère des modèles : l'avant vers -z, y = 0 à la surface de l'eau (bateaux) ou au sol (voitures).
   Les autres fichiers l'appellent par window.MCModeles ; s'il manque, ils gardent leurs anciens modèles.
   Branché dans jouer/index.html par outils/brancher-modeles.py. */
(function () {
  'use strict';
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, pow = Math.pow, hyp = Math.hypot;
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mel(a, b, t) { return a + (b - a) * t; }
  function doux(a, b, v) { v = borne((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function has(i, j) { var n = sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
  // courbe passant par des points [t, valeur], adoucie
  function courbe(P) { return function (t) { for (var i = 1; i < P.length; i++) if (t <= P[i][0]) { var a = P[i - 1], b = P[i], k = (t - a[0]) / (b[0] - a[0]); return mel(a[1], b[1], k * k * (3 - 2 * k) * .5 + k * .5); } return P[P.length - 1][1]; }; }

  // la même, sans aucun angle (Catmull-Rom) : pour les corps d'animaux
  function lisse(P) { return function (t) { var n = P.length, i = 1; while (i < n - 1 && t > P[i][0]) i++; var a = P[i - 1], b = P[i], h = b[0] - a[0], k = borne((t - a[0]) / h, 0, 1), z = P[i - 2] || a, y = P[i + 1] || b, m0 = i > 1 ? (b[1] - z[1]) / (b[0] - z[0]) * h : b[1] - a[1], m1 = i < n - 1 ? (y[1] - a[1]) / (y[0] - a[0]) * h : b[1] - a[1], k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * a[1] + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b[1] + (k3 - k2) * m1; }; }

  var K = null, MAT = null, TPS = { value: 0 }, BLANC = 0xf6f6f2, NOIR = 0x17181d, CHROME = 0xd8dee6, OR = 0xe0ab2c, TECK = 0xb98048, CUIR = 0x3a3038;

  // =====================================================================================
  //  1. LES MATIÈRES
  // =====================================================================================
  function toile(l, h, f) { var c = document.createElement('canvas'); c.width = l; c.height = h; f(c.getContext('2d'), l, h); return c; }
  function texture(l, h, f) { var t = new K.CanvasTex(toile(l, h, f)); t.wrapS = t.wrapT = 1000; t.colorSpace = 'srgb'; t.anisotropy = 4; return t; }
  function gris(v, a) { v = Math.round(v); return 'rgba(' + v + ',' + v + ',' + v + ',' + (a == null ? 1 : a) + ')'; }
  function texBois() {   // 4 planches dans le sens de la longueur, veines, joints et clous
    return texture(256, 256, function (c, l, h) {
      for (var p = 0; p < 4; p++) {
        var y = p * 64, b = 214 + has(p, 3) * 34; c.fillStyle = gris(b); c.fillRect(0, y, l, 64);
        for (var i = 0; i < 26; i++) { var yy = y + 3 + has(i, p) * 58, s = has(i, p + 9); c.strokeStyle = gris(120, .1 + s * .16); c.lineWidth = .6 + s * 1.2; c.beginPath(); c.moveTo(0, yy); for (var x = 0; x <= l; x += 32) c.lineTo(x, yy + sin(x / l * TAU + i) * 1.6); c.stroke(); }
        c.fillStyle = gris(60, .85); c.fillRect(0, y, l, 2.5); c.fillStyle = gris(255, .5); c.fillRect(0, y + 2.5, l, 1.5);
        var jx = Math.floor(has(p, 7) * 200) + 20; c.fillStyle = gris(60, .8); c.fillRect(jx, y, 2, 64);
        [jx - 7, jx + 8].forEach(function (x) { [14, 48].forEach(function (d) { c.fillStyle = gris(50, .8); c.beginPath(); c.arc(x, y + d, 2, 0, TAU); c.fill(); }); });
      }
    });
  }
  function texToile() {  // trame du tissu et coutures
    return texture(128, 128, function (c, l, h) {
      c.fillStyle = gris(244); c.fillRect(0, 0, l, h);
      for (var i = 0; i < 128; i += 2) { c.fillStyle = gris(200, .22 + has(i, 1) * .12); c.fillRect(i, 0, 1, h); c.fillStyle = gris(210, .2 + has(1, i) * .12); c.fillRect(0, i, l, 1); }
      c.fillStyle = gris(150, .6); c.fillRect(0, 0, l, 1.5); c.fillRect(0, 5, l, 1); for (i = 0; i < 128; i += 6) { c.fillStyle = gris(110, .7); c.fillRect(i, 2.6, 3, 1); }
    });
  }
  function texMetal() {  // tôles rivetées, légères coulures
    return texture(256, 256, function (c, l, h) {
      c.fillStyle = gris(238); c.fillRect(0, 0, l, h);
      for (var i = 0; i < 90; i++) { c.strokeStyle = gris(has(i, 2) > .5 ? 255 : 150, .1); c.beginPath(); var x = has(i, 1) * l, y = has(i, 4) * h; c.moveTo(x, y); c.lineTo(x + 6 + has(i, 5) * 40, y + has(i, 6) * 4); c.stroke(); }
      for (i = 0; i < 14; i++) { var g = c.createLinearGradient(0, 2, 0, 40 + has(i, 8) * 60), X = has(i, 9) * l; g.addColorStop(0, gris(110, .22)); g.addColorStop(1, gris(110, 0)); c.fillStyle = g; c.fillRect(X, 2, 3 + has(i, 3) * 6, 110); }
      c.fillStyle = gris(110, .8); c.fillRect(0, 0, l, 2); c.fillRect(0, 128, l, 2); c.fillRect(64, 0, 2, 128); c.fillRect(192, 128, 2, 128); c.fillStyle = gris(255, .7); c.fillRect(0, 2, l, 1); c.fillRect(0, 130, l, 1);
      for (i = 0; i < 16; i++) [6, 122, 134, 250].forEach(function (y) { c.fillStyle = gris(130); c.beginPath(); c.arc(i * 16 + 8, y, 2.2, 0, TAU); c.fill(); c.fillStyle = gris(255, .8); c.beginPath(); c.arc(i * 16 + 7.4, y - .7, 1, 0, TAU); c.fill(); });
    });
  }
  function texPeau() {   // petites écailles et taches douces
    return texture(128, 128, function (c, l, h) {
      c.fillStyle = gris(242); c.fillRect(0, 0, l, h);
      for (var i = 0; i < 60; i++) { c.fillStyle = gris(has(i, 1) > .5 ? 255 : 190, .16); c.beginPath(); c.arc(has(i, 2) * l, has(i, 3) * h, 4 + has(i, 4) * 12, 0, TAU); c.fill(); }
      c.strokeStyle = gris(150, .3); c.lineWidth = 1; for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) { c.beginPath(); c.arc(x * 8 + (y % 2) * 4, y * 8, 4.4, .2, PI - .2); c.stroke(); }
    });
  }
  function texCiel() {   // ce que la peinture et les vitres reflètent : ciel, nuages, horizon, sol
    var t = texture(512, 256, function (c, l, h) {
      var g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2f6fc4'); g.addColorStop(.3, '#79b4ea'); g.addColorStop(.47, '#eef7ff'); g.addColorStop(.5, '#ffffff'); g.addColorStop(.515, '#6d7f86'); g.addColorStop(.62, '#4a5a5c'); g.addColorStop(1, '#22302f');
      c.fillStyle = g; c.fillRect(0, 0, l, h);
      for (var i = 0; i < 46; i++) { var x = has(i, 1) * l, y = 34 + has(i, 2) * 78, r = 8 + has(i, 3) * 24; [x - l, x, x + l].forEach(function (X) { var q = c.createRadialGradient(X, y, 0, X, y, r); q.addColorStop(0, 'rgba(255,255,255,.75)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(X - r, y - r * .5, r * 2, r); }); }
    });
    t.mapping = 303; t.wrapS = 1000; t.wrapT = 1001; return t;
  }
  function onde(m, vit) {   // la nage : chaque point suit une vague (attribut aOnde = direction x amplitude, phase)
    m.onBeforeCompile = function (s) {
      s.uniforms.uTps = TPS;
      s.vertexShader = 'attribute vec4 aOnde;uniform float uTps;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed+=aOnde.xyz*sin(uTps*' + vit.toFixed(2) + '+aOnde.w);');
    };
    m.customProgramCacheKey = function () { return 'mc-onde' + vit; };
    m.onBeforeRender = function () { TPS.value = (performance.now() / 1000) % 3600; };
    return m;
  }
  function fresnel(m, base, bord) {   // comme une vraie peinture : on voit la couleur de face, le ciel sur les bords
    m.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace('#include <envmap_fragment>', 'specularStrength*=' + base.toFixed(2) + '+' + bord.toFixed(2) + '*pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.6);\n#include <envmap_fragment>'); };
    m.customProgramCacheKey = function () { return 'mc-reflet' + base + '/' + bord; }; return m;
  }
  function matieres() {
    if (MAT) return MAT;
    var ciel = texCiel(), peau = texPeau();
    MAT = {
      mat: new K.Lambert({ vertexColors: true }),
      laque: fresnel(new K.Phong({ vertexColors: true, specular: 0x3a3a3a, shininess: 110, envMap: ciel, reflectivity: .5, combine: 1 }), .08, .95),
      chrome: new K.Phong({ vertexColors: true, specular: 0x555555, shininess: 120, envMap: ciel, reflectivity: .62, combine: 1 }),
      bois: new K.Lambert({ vertexColors: true, map: texBois() }),
      toile: new K.Lambert({ vertexColors: true, map: texToile(), side: 2 }),
      metal: new K.Phong({ vertexColors: true, map: texMetal(), specular: 0x555555, shininess: 30 }),
      verre: fresnel(new K.Phong({ vertexColors: true, specular: 0x555555, shininess: 160, envMap: ciel, reflectivity: .6, combine: 1, transparent: true, opacity: .42, depthWrite: false, side: 2 }), .35, 1.1),
      peau: onde(new K.Phong({ vertexColors: true, map: peau, specular: 0x2c3640, shininess: 26, side: 2 }), 4.2),
      petit: onde(new K.Phong({ vertexColors: true, specular: 0x4a5560, shininess: 40, side: 2 }), 11),
      gelee: onde(new K.Phong({ vertexColors: true, specular: 0x444444, shininess: 80, emissive: 0x332244, transparent: true, opacity: .62, depthWrite: false, side: 2 }), 2.4),
      lueur: new K.Basic({ vertexColors: true })
    };
    // les matières pleines se dessinent des deux côtés : plus aucun trou par lequel on voit la mer ou l'herbe (l'ombre garde le réglage habituel)
    ['mat', 'laque', 'chrome', 'bois', 'metal'].forEach(function (k) { MAT[k].side = 2; MAT[k].shadowSide = 1; });
    return MAT;
  }
  var ECH = { bois: .5, toile: .8, metal: .34, peau: 1.2 };   // répétition de la texture, par unité

  // =====================================================================================
  //  2. L'ATELIER : un tas de formes, fusionnées par matière à la fin
  // =====================================================================================
  function Tas() { this.c = {}; this.M = new K.Mat4(); this.pile = []; this.o = null; this.col = new K.Couleur(); this.cache = {}; }
  var A = Tas.prototype, va, vb, vc, vn;
  A.boite = function (cat) { return this.c[cat] || (this.c[cat] = { P: [], N: [], C: [], U: [], I: [], O: [], n: 0 }); };
  A.rvb = function (c) { var q = this.cache[c]; if (!q) { this.col.set(c); q = this.cache[c] = [this.col.r, this.col.g, this.col.b]; } return q; };
  function pose(x, y, z, rx, ry, rz, s) { var m = new K.Mat4(), g = new K.Group(); g.position.set(x || 0, y || 0, z || 0); g.rotation.set(rx || 0, ry || 0, rz || 0); if (s) { if (s.length) g.scale.set(s[0], s[1], s[2]); else g.scale.setScalar(s); } g.updateMatrix(); return m.copy(g.matrix); }
  A.dans = function (x, y, z, rx, ry, rz, s, f) { this.pile.push(this.M); this.M = new K.Mat4().multiplyMatrices(this.M, pose(x, y, z, rx, ry, rz, s)); f.call(this, this); this.M = this.pile.pop(); return this; };
  A.miroir = function (f) { f.call(this, 1); f.call(this, -1); return this; };
  // un quadrilatère (ou triangle si d est absent) : points et normales
  A.face = function (cat, p, n, c, C4) {
    var b = this.boite(cat), k = b.n, i, q = this.rvb(c), e = ECH[cat] || 1, m = this.M, O = this.o;
    var ux = p[1][0] - p[0][0], uy = p[1][1] - p[0][1], uz = p[1][2] - p[0][2], wx = p[2][0] - p[0][0], wy = p[2][1] - p[0][1], wz = p[2][2] - p[0][2], fx = abs(uy * wz - uz * wy), fy = abs(uz * wx - ux * wz), fz = abs(ux * wy - uy * wx);
    for (i = 0; i < p.length; i++) {
      var a = p[i]; va.set(a[0], a[1], a[2]).applyMatrix4(m); vn.set(n[i][0], n[i][1], n[i][2]).transformDirection(m);
      b.P.push(va.x, va.y, va.z); b.N.push(vn.x, vn.y, vn.z); if (C4) q = this.rvb(C4[i]); b.C.push(q[0], q[1], q[2]);
      if (fx >= fy && fx >= fz) b.U.push(a[2] * e, a[1] * e); else if (fy >= fz) b.U.push(a[2] * e, a[0] * e); else b.U.push(a[0] * e, a[1] * e);
      if (O) { var w = O(a, va); b.O.push(w[0], w[1], w[2], w[3]); } else b.O.push(0, 0, 0, 0);
    }
    b.I.push(k, k + 1, k + 2); if (p.length > 3) b.I.push(k, k + 2, k + 3); b.n += p.length;
  };
  function nrm(a, b, c) { var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = hyp(x, y, z) || 1; return [x / l, y / l, z / l]; }
  A.plat = function (cat, p, c) { var n = nrm(p[0], p[1], p[2]); this.face(cat, p, [n, n, n, n], c); };
  // une surface f(u, v) lissée ; col = couleur ou fonction(u, v, point). o.inv retourne la face, o.auto l'oriente vers l'extérieur, o.dur = facettes
  A.nappe = function (cat, nu, nv, f, col, o) {
    o = o || {}; var P = [], N = [], i, j, k, W = nv + 1, cx = 0, cy = 0, cz = 0, s = 0, inv = !!o.inv;
    for (i = 0; i <= nu; i++) for (j = 0; j <= nv; j++) { k = f(i / nu, j / nv); P.push(k); N.push([0, 0, 0]); cx += k[0]; cy += k[1]; cz += k[2]; }
    k = P.length; cx /= k; cy /= k; cz /= k;
    function aj(a, n) { N[a][0] += n[0]; N[a][1] += n[1]; N[a][2] += n[2]; }
    for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) {
      var a = i * W + j, b = a + W, c = b + 1, d = a + 1, ax = P[c][0] - P[a][0], ay = P[c][1] - P[a][1], az = P[c][2] - P[a][2], bx = P[d][0] - P[b][0], by = P[d][1] - P[b][1], bz = P[d][2] - P[b][2], n = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
      aj(a, n); aj(b, n); aj(c, n); aj(d, n); s += n[0] * (P[a][0] + P[c][0] - 2 * cx) + n[1] * (P[a][1] + P[c][1] - 2 * cy) + n[2] * (P[a][2] + P[c][2] - 2 * cz);
    }
    // les bords qui se touchent (tube fermé) partagent leur normale
    if (o.fermeV) for (i = 0; i <= nu; i++) { a = i * W; b = a + nv; aj(a, N[b]); N[b] = N[a]; }
    if (o.fermeU) for (j = 0; j <= nv; j++) { a = j; b = nu * W + j; aj(a, N[b]); N[b] = N[a]; }
    if (o.auto && s < 0) inv = !inv;
    for (i = 0; i < N.length; i++) { if (N[i].fait) continue; var l = (hyp(N[i][0], N[i][1], N[i][2]) || 1) * (inv ? -1 : 1); N[i][0] /= l; N[i][1] /= l; N[i][2] /= l; N[i].fait = 1; }
    var CS = o.fondu ? P.map(function (p, n) { return col(Math.floor(n / W) / nu, (n % W) / nv, p); }) : null;
    for (i = 0; i < nu; i++) for (j = 0; j < nv; j++) {
      a = i * W + j; b = a + W; c = b + 1; d = a + 1; var u = (i + .5) / nu, v = (j + .5) / nv, q = typeof col === 'function' ? col(u, v, [(P[a][0] + P[c][0]) / 2, (P[a][1] + P[c][1]) / 2, (P[a][2] + P[c][2]) / 2]) : col; if (q == null) continue;
      var t = inv ? [a, d, c, b] : [a, b, c, d], pp = t.map(function (x) { return P[x]; });
      if (o.dur) this.plat(cat, pp, q); else this.face(cat, pp, t.map(function (x) { return N[x]; }), q, CS && t.map(function (x) { return CS[x]; }));
    }
    return P;
  };
  // une boîte aux arêtes adoucies
  A.box = function (cat, w, h, d, x, y, z, c, rx, ry, rz, ch) {
    var self = this; ch = ch == null ? min(.05, min(w, h, d) * .22) : ch; w /= 2; h /= 2; d /= 2;
    function go() {
      var X = w - ch, Y = h - ch, Z = d - ch, s, t, r;
      for (s = -1; s <= 1; s += 2) {
        var q = function (l) { return s > 0 ? l : l.slice().reverse(); };
        self.plat(cat, q([[s * w, -Y, Z], [s * w, -Y, -Z], [s * w, Y, -Z], [s * w, Y, Z]]), c); self.plat(cat, q([[-X, s * h, Z], [X, s * h, Z], [X, s * h, -Z], [-X, s * h, -Z]]), c); self.plat(cat, q([[-X, -Y, s * d], [X, -Y, s * d], [X, Y, s * d], [-X, Y, s * d]]), c);
        if (!ch) continue;
        for (t = -1; t <= 1; t += 2) {
          var g = function (l) { return s * t > 0 ? l : l.slice().reverse(); };
          self.plat(cat, g([[s * w, t * Y, Z], [s * w, t * Y, -Z], [s * X, t * h, -Z], [s * X, t * h, Z]]), c); self.plat(cat, g([[s * X, -Y, t * d], [s * w, -Y, t * Z], [s * w, Y, t * Z], [s * X, Y, t * d]]), c); self.plat(cat, g([[-X, s * h, t * Z], [-X, s * Y, t * d], [X, s * Y, t * d], [X, s * h, t * Z]]), c);
          for (r = -1; r <= 1; r += 2) { var e = [[s * w, t * Y, r * Z], [s * X, t * h, r * Z], [s * X, t * Y, r * d]]; self.plat(cat, s * t * r > 0 ? e : e.reverse(), c); }
        }
      }
    }
    if (x || y || z || rx || ry || rz) this.dans(x, y, z, rx, ry, rz, 0, go); else go(); return this;
  };
  // un solide de révolution autour de y : profil [[rayon, y], ...]
  A.tour = function (cat, prof, n, x, y, z, c, rx, ry, rz, s) {
    this.dans(x, y, z, rx, ry, rz, s, function (b) { var L = prof.length - 1; b.nappe(cat, L, n || 12, function (u, v) { var p = prof[Math.round(u * L)], a = v * TAU; return [cos(a) * p[0], p[1], sin(a) * p[0]]; }, typeof c === 'function' ? function (u, v) { return c(u, v); } : c, { auto: true, fermeV: true }); }); return this;
  };
  // cylindre ou cône tronqué (r1 en haut), avec bouts plats et arêtes nettes
  A.cyl = function (cat, r1, r2, h, x, y, z, c, rx, ry, rz, n) {
    n = n || 12; this.dans(x, y, z, rx, ry, rz, 0, function (b) {
      var i, y1 = h / 2, k = (r2 - r1) / h, l = hyp(1, k);
      for (i = 0; i < n; i++) { var a = i / n * TAU, e = (i + 1) / n * TAU, ca = cos(a), sa = sin(a), ce = cos(e), se = sin(e), na = [ca / l, k / l, sa / l], ne = [ce / l, k / l, se / l];
        b.face(cat, [[ca * r2, -y1, sa * r2], [ca * r1, y1, sa * r1], [ce * r1, y1, se * r1], [ce * r2, -y1, se * r2]], [na, na, ne, ne], c);
        if (r1 > 0) b.plat(cat, [[0, y1, 0], [ce * r1, y1, se * r1], [ca * r1, y1, sa * r1]], c); if (r2 > 0) b.plat(cat, [[0, -y1, 0], [ca * r2, -y1, sa * r2], [ce * r2, -y1, se * r2]], c); }
    }); return this;
  };
  A.boule = function (cat, rx, ry, rz, x, y, z, c, n) { n = n || 10; this.dans(x, y, z, 0, 0, 0, 0, function (b) { b.nappe(cat, max(4, Math.round(n * .7)), n, function (u, v) { var a = u * PI, e = v * TAU; return [sin(a) * cos(e) * rx, cos(a) * ry, sin(a) * sin(e) * rz]; }, c, { auto: true, fermeV: true }); }); return this; };
  A.tore = function (cat, R, r, x, y, z, c, rx, ry, rz, n, m, arc) { n = n || 18; m = m || 7; arc = arc || TAU; this.dans(x, y, z, rx, ry, rz, 0, function (b) { b.nappe(cat, n, m, function (u, v) { var a = u * arc, e = v * TAU; return [cos(a) * (R + cos(e) * r), sin(a) * (R + cos(e) * r), sin(e) * r]; }, c, { fermeV: true, fermeU: arc === TAU, inv: true }); }); return this; };
  // un tuyau passant par des points
  A.tube = function (cat, pts, r, c, n) {
    n = n || 6; for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = hyp(dx, dy, dz); if (L < 1e-4) continue; dx /= L; dy /= L; dz /= L; var ux = abs(dy) < .9 ? [-dz, 0, dx] : [0, dz, -dy], l = hyp(ux[0], ux[1], ux[2]); ux = [ux[0] / l, ux[1] / l, ux[2] / l]; var w = [dy * ux[2] - dz * ux[1], dz * ux[0] - dx * ux[2], dx * ux[1] - dy * ux[0]], ra = r.length ? r[i - 1] : r, rb = r.length ? r[i] : r;
      for (var k = 0; k < n; k++) { var e = k / n * TAU, g = (k + 1) / n * TAU, n1 = [0, 1, 2].map(function (q) { return ux[q] * cos(e) + w[q] * sin(e); }), n2 = [0, 1, 2].map(function (q) { return ux[q] * cos(g) + w[q] * sin(g); }); var P = function (o, d, R) { return [o[0] + d[0] * R, o[1] + d[1] * R, o[2] + d[2] * R]; }; this.face(cat, [P(a, n1, ra), P(a, n2, ra), P(b, n2, rb), P(b, n1, rb)], [n1, n2, n2, n1], c); } }
    return this;
  };
  // une plaque découpée (contour convexe [[a, b]...] dans le plan y/z), d'épaisseur e selon x
  A.plaque = function (cat, pts, e, x, y, z, c, rx, ry, rz) {
    this.dans(x, y, z, rx, ry, rz, 0, function (b) { var i, n = pts.length, h = e / 2, s = 0; for (i = 0; i < n; i++) { var p = pts[i], q = pts[(i + 1) % n]; s += p[0] * q[1] - q[0] * p[1]; } if (s < 0) pts = pts.slice().reverse();
      for (i = 1; i < n - 1; i++) { b.plat(cat, [[h, pts[0][0], pts[0][1]], [h, pts[i][0], pts[i][1]], [h, pts[i + 1][0], pts[i + 1][1]]], c); b.plat(cat, [[-h, pts[0][0], pts[0][1]], [-h, pts[i + 1][0], pts[i + 1][1]], [-h, pts[i][0], pts[i][1]]], c); }
      for (i = 0; i < n; i++) { p = pts[i]; q = pts[(i + 1) % n]; b.plat(cat, [[-h, p[0], p[1]], [-h, q[0], q[1]], [h, q[0], q[1]], [h, p[0], p[1]]], c); } }); return this;
  };
  A.geos = function () {
    var L = [], k; for (k in this.c) { var b = this.c[k], g = new K.Geo(); g.setAttribute('position', new K.Attr(new Float32Array(b.P), 3)); g.setAttribute('normal', new K.Attr(new Float32Array(b.N), 3)); g.setAttribute('color', new K.Attr(new Float32Array(b.C), 3)); g.setAttribute('uv', new K.Attr(new Float32Array(b.U), 2)); if (k === 'peau' || k === 'petit' || k === 'gelee') g.setAttribute('aOnde', new K.Attr(new Float32Array(b.O), 4)); g.setIndex(b.I); L.push([k, g]); } this.c = {}; return L;
  };
  function maille(parent, geos) { matieres(); geos.forEach(function (q) { var m = new K.Mesh(q[1], MAT[q[0]]); m.castShadow = q[0] !== 'verre' && q[0] !== 'lueur' && q[0] !== 'petit' && q[0] !== 'gelee'; if (q[0] === 'verre') m.renderOrder = 4; m.userData.hd = q[0]; parent.add(m); }); return parent; }
  A.fin = function (parent) { return maille(parent || new K.Group(), this.geos()); };
  function pret(k) { K = k || K; if (!va) { va = new K.V3(); vb = new K.V3(); vc = new K.V3(); vn = new K.V3(); } }

  // =====================================================================================
  //  3. LES COQUES
  // =====================================================================================
  // d : { z0, z1, w(t), haut(t), quille(t), e1, e2, rake, cat, col(s, t), nt, ns }   t = 0 à l'étrave, 1 à la poupe ; s = 0 à la quille, 1 au plat-bord
  function point(d, t, s, ret) {
    var a = abs(s) * PI / 2, e1 = d.e1 || .8, e2 = d.e2 || 1, hf = pow(1 - cos(a), e2), w = d.w(t) - (ret || 0), x = max(.004, w) * pow(sin(a), e1) * (1 + (d.evase || 0) * hf * (1 - t)), h = d.haut(t), q = d.quille(t) + (ret || 0), z = mel(d.z0, d.z1, t) + (d.rake || 0) * pow(1 - t, 2.2) * (1 - hf) + (d.fuite || 0) * pow(t, 6) * (1 - hf);
    return [s < 0 ? -x : x, mel(q, h, hf), z + (ret || 0) * (1 - 2 * t)];
  }
  function coque(b, d) {
    var nt = d.nt || 22, ns = d.ns || 16;
    b.nappe(d.cat, nt, ns, function (u, v) { return point(d, u, v * 2 - 1); }, function (u, v) { return d.col(abs(v * 2 - 1), u, v < .5 ? -1 : 1); }, { auto: true });
    // le tableau arrière
    var L = [], i; for (i = 0; i <= ns; i++) L.push(point(d, 1, i / ns * 2 - 1)); var c = [0, mel(d.quille(1), d.haut(1), .6), d.z1];
    for (i = 0; i <= ns; i++) b.plat(d.cat, [c, L[i], L[(i + 1) % (ns + 1)]], d.arriere || d.col(.7, 1, 1));   // jusqu'au bord du haut : sinon on voit à travers la coque
    if (d.creux) { var Q = L.map(function (p) { return [p[0] * .96, p[1], p[2] - .07]; }), q = [0, c[1], c[2] - .07]; for (i = 0; i <= ns; i++) b.plat(d.cat2 || d.cat, [q, Q[(i + 1) % (ns + 1)], Q[i]], d.dedans); }
    if (d.creux) b.nappe(d.cat2 || d.cat, nt, ns, function (u, v) { return point(d, mel(.012, .985, u), v * 2 - 1, d.creux); }, d.dedans, { inv: false, auto: false, side: 1 });
  }
  // le bord supérieur : un boudin qui suit la coque
  function listel(b, d, cat, r, c, dy, n, s, t0) { [-1, 1].forEach(function (k) { var P = []; for (var i = 0; i <= (n || 16); i++) { var p = point(d, mel(t0 || 0, 1, i / (n || 16)), k * (s || 1)); P.push([p[0], p[1] + (dy || 0), p[2]]); } b.tube(cat, P, r, c, 6); }); }
  // un pont bombé posé entre les bords, de t0 à t1
  function pont(b, d, t0, t1, dy, cat, c, bombe, nt, ret) { b.nappe(cat, nt || 14, 4, function (u, v) { var p = point(d, mel(t0, t1, u), 1), x = (v * 2 - 1) * max(.01, abs(p[0]) - (ret || 0)); return [x, p[1] + dy + (bombe || 0) * (1 - pow(v * 2 - 1, 2)), p[2]]; }, c); }
  function garde(b, pts, h, cat, c, r) { var i, n = pts.length; for (i = 0; i < n; i++) b.tube(cat, [pts[i], [pts[i][0], pts[i][1] + h, pts[i][2]]], r || .02, c, 5); [1, .55].forEach(function (k) { b.tube(cat, pts.map(function (p) { return [p[0], p[1] + h * k, p[2]]; }), (r || .02) * .8, c, 5); }); }
  function cordage(b, x, y, z, r) { for (var i = 0; i < 3; i++) b.tore('mat', r - i * .02, .028, x, y + i * .045, z, 0xcbb383, PI / 2, 0, 0, 14, 5); }
  function boueeRonde(b, x, y, z, rx, ry) { b.dans(x, y, z, rx || 0, ry || 0, 0, 0, function () { b.nappe('laque', 24, 8, function (u, v) { var a = u * TAU, e = v * TAU; return [cos(a) * (.2 + cos(e) * .065), sin(a) * (.2 + cos(e) * .065), sin(e) * .065]; }, function (u) { return Math.floor(u * 8 + .5) % 2 ? BLANC : 0xff6a1a; }, { fermeV: true, fermeU: true, inv: true }); }); }
  function drapeau(b, x, y, z, l, h, col, ph) { b.nappe('toile', 8, 4, function (u, v) { return [x + sin(u * 6 + (ph || 0)) * .07 * u * l, y - v * h, z + u * l]; }, col); }
  function volant(b, x, y, z, r, c, inc) { b.dans(x, y, z, inc == null ? -.5 : inc, 0, 0, 0, function () { b.tore('mat', r, r * .13, 0, 0, 0, c, 0, 0, 0, 18, 6); b.cyl('chrome', r * .22, r * .22, r * .2, 0, 0, 0, CHROME, PI / 2, 0, 0, 10); for (var i = 0; i < 3; i++) { var a = i / 3 * TAU + PI / 2; b.tube('chrome', [[0, 0, 0], [cos(a) * r, sin(a) * r, 0]], r * .07, CHROME, 5); } }); }
  function siege(b, x, y, z, c, c2, e) { e = e || 1; b.dans(x, y, z, 0, 0, 0, e, function () { b.box('mat', .48, .16, .5, 0, .08, 0, c, 0, 0, 0, .05); b.box('mat', .3, .06, .4, 0, .165, -.01, c2, 0, 0, 0, .025); b.box('mat', .46, .56, .13, 0, .4, .27, c, .16, 0, 0, .05); b.box('mat', .28, .42, .05, 0, .4, .195, c2, .16, 0, 0, .02); b.box('mat', .26, .17, .11, 0, .77, .33, c, .16, 0, 0, .045); [-1, 1].forEach(function (s) { b.box('mat', .09, .13, .42, s * .22, .19, 0, c, 0, 0, 0, .035); b.box('mat', .09, .46, .12, s * .21, .38, .2, c, .16, 0, 0, .035); }); }); }
  // une vitre bombée : cadre et verre
  function pareBrise(b, l, h, y, z, fuite, courb, cadre) {
    var f = function (u, v) { var a = (u * 2 - 1); return [a * l * (1 - v * .12), y + v * h, z + v * fuite + courb * a * a]; }; b.nappe('verre', 12, 3, f, 0x9fd4ee);
    var H = [], B = [], i; for (i = 0; i <= 12; i++) { H.push(f(i / 12, 1)); B.push(f(i / 12, 0)); } b.tube('chrome', H, .025, cadre, 6); b.tube('chrome', B, .02, cadre, 6); [0, 1].forEach(function (u) { b.tube('chrome', [f(u, 0), f(u, 1)], .028, cadre, 6); });
  }
  function moteurHB(b, x, y, z, c, e) {   // moteur hors-bord : capot, bande, colonne, hélice
    b.dans(x, y, z, 0, 0, 0, e || 1, function () {
      b.nappe('laque', 14, 20, function (u, v) { var a = v * TAU, q = pow(max(0, 1 - pow(u, 6)), .45) * mel(.84, 1, min(1, u * 2.2)), C = cos(a), S = sin(a), e = .62; return [pow(abs(C), e) * (C < 0 ? -1 : 1) * .22 * q, .22 + u * .52 + (S < 0 ? 0 : -.05 * S * u), pow(abs(S), e) * (S < 0 ? -1 : 1) * .33 * q + .04]; }, function (u) { return u > .26 && u < .36 ? CHROME : u < .12 ? NOIR : c; }, { auto: true, fermeV: true });
      b.box('mat', .3, .16, .46, 0, .16, .02, NOIR); b.box('mat', .13, .8, .22, 0, -.28, .08, 0x3a3f48); b.box('mat', .36, .03, .34, 0, -.42, .12, 0x3a3f48); b.boule('mat', .09, .09, .26, 0, -.68, .1, 0x3a3f48, 8); b.plaque('mat', [[-.7, .0], [-.7, .22], [-.98, .2], [-.94, .06]], .03, 0, 0, 0, 0x3a3f48);
      for (var i = 0; i < 3; i++) b.dans(0, -.68, .37, 0, 0, i / 3 * TAU, 0, function () { b.box('chrome', .13, .22, .02, 0, .13, 0, CHROME, 0, .5, 0); }); b.box('mat', .3, .3, .1, 0, .02, -.24, 0x5a616c);
    });
  }

  // ---------- la barque ----------
  function barque(k, c1, c2, moteur) {
    pret(k); var b = new Tas(), W = courbe([[0, .02], [.12, .42], [.35, .82], [.65, .95], [1, .86]]);
    var d = { z0: -3.15, z1: 2.2, w: W, haut: courbe([[0, 1.02], [.3, .76], [.7, .66], [1, .74]]), quille: courbe([[0, .1], [.2, -.22], [.7, -.28], [1, -.16]]), e1: .72, rake: .55, cat: 'bois', nt: 22, ns: 14, creux: .06, cat2: 'bois', dedans: 0xa8743f, arriere: c1, col: function (s) { return s > .82 ? c2 : s < .34 ? 0x6b2f2a : c1; } };
    coque(b, d); listel(b, d, 'bois', .06, TECK, .01); listel(b, d, 'mat', .035, 0xcbb383, -.13, 18, .97);
    (function () { var P = []; for (var i = 0; i <= 8; i++) { var p = point(d, 0, i / 8); P.push([0, p[1], p[2] - .02]); } P.push([0, 1.16, P[8][2] - .03]); b.tube('bois', P, .06, TECK, 6); })();
    b.nappe('bois', 12, 4, function (u, v) { var t = mel(.12, .97, u), p = point(d, t, .5); return [(v * 2 - 1) * abs(p[0]) * .93, .02, p[2]]; }, 0xc89a5a);
    for (var i = 0; i < 7; i++) { var t = .2 + i * .115, P = []; for (var j = 0; j <= 8; j++) { var p = point(d, t, j / 4 - 1, .075); P.push(p); } b.tube('bois', P, .032, 0x8a5a30, 5); }
    [[-.95, .8], [.45, 0], [1.55, 0]].forEach(function (q) { var t = (q[0] - d.z0) / (d.z1 - d.z0), w = W(t) - .05; b.box('bois', w * 2, .07, .36, 0, .44, q[0], TECK); b.box('bois', .08, .4, .28, 0, .22, q[0], 0x8a5a30); });
    b.box('mat', .7, .09, .34, 0, .52, .45, c2, 0, 0, 0, .04); cordage(b, 0, .06, -1.75, .2); b.box('bois', .42, .3, .34, .38, .2, -.3, 0x9a6a3a); b.box('metal', .44, .05, .36, .38, .3, -.3, 0x5a616c);
    b.cyl('metal', .05, .05, .12, 0, 1.2, -3.12, OR, 0, 0, 0, 8); b.tour('verre', [[.05, 0], [.1, .05], [.1, .16], [.05, .21]], 8, 0, 1.26, -3.12, 0xffe6a0); b.boule('lueur', .05, .07, .05, 0, 1.37, -3.12, 0xffd34d, 6); b.cyl('metal', .02, .09, .08, 0, 1.51, -3.12, OR, 0, 0, 0, 8);
    boueeRonde(b, .99, .42, 1.15, 0, PI / 2); b.miroir(function (s) { b.tore('metal', .07, .018, s * .95, .78, .1, 0xb0b6be, 0, 0, 0, 10, 5); b.boule('laque', .09, .2, .09, s * 1.0, .36, -.55, BLANC, 8); b.tube('mat', [[s * .96, .72, -.55], [s * 1.0, .54, -.55]], .012, 0xcbb383, 4); });
    if (moteur !== false) { moteurHB(b, 0, .62, 2.42, 0xd23b3b, 1); b.tube('mat', [[0, .85, 2.1], [-.16, .88, 1.55]], .025, NOIR, 6); b.cyl('mat', .035, .035, .2, -.17, .88, 1.47, NOIR, PI / 2, 0, .1, 8); }
    b.miroir(function (s) { b.dans(s * .55, .5, .2, 0, s * .04, 0, 0, function () { b.tube('bois', [[0, 0, -1.5], [0, .04, 1.3]], .028, TECK, 6); b.box('bois', .15, .025, .5, 0, .05, 1.5, c2); }); });
    return b.fin();
  }

  // ---------- L'Hirondelle, le voilier ----------
  function voilier(k, mem) {
    pret(k); var b = new Tas(), i, BL = 0x1f5fae, W = courbe([[0, .02], [.1, .34], [.3, .84], [.55, 1.14], [.8, 1.1], [1, .84]]);
    var d = { z0: -4.5, z1: 3.3, w: W, haut: courbe([[0, .92], [.3, .72], [.7, .62], [1, .7]]), quille: courbe([[0, .2], [.25, -.3], [.6, -.42], [1, .04]]), e1: .7, rake: 1.1, fuite: -.5, cat: 'laque', nt: 28, ns: 24, col: function (s) { return s > .955 ? BL : s > .78 && s < .85 ? BL : s < .42 ? 0x8a2430 : s < .5 ? BL : BLANC; } };
    coque(b, d); listel(b, d, 'bois', .045, TECK, .02, 24); pont(b, d, .015, 1, -.02, 'bois', 0xd2a46a, .05, 20, .02);
    // quille, safran
    b.nappe('laque', 8, 10, function (u, v) { var a = v * TAU, L = mel(1.7, 1.0, u); return [cos(a) * .09 * pow(abs(sin(a / 2)), .3), -.3 - u * 1.05, .3 + u * .25 + sin(a) * L / 2]; }, 0x26324a, { auto: true, fermeV: true }); b.boule('laque', .16, .15, .72, 0, -1.4, .55, 0x26324a, 10); b.plaque('laque', [[.3, 2.85], [.3, 3.25], [-.75, 3.2], [-.75, 2.8]], .08, 0, 0, 0, 0x26324a);
    // la cabine : une coque renversée aux flancs vitrés
    b.nappe('laque', 12, 14, function (u, v) { var a = v * PI, e = pow(sin(PI * borne(.14 + u * .74, 0, 1)), .5), w = mel(.55, .8, doux(0, .5, u)); return [-cos(a) / max(.55, pow(abs(cos(a)), .35) || 1) * w * (abs(cos(a)) < .001 ? 0 : 1), .64 + pow(sin(a), .4) * .52 * mel(.62, 1, doux(0, .35, u)), mel(-1.95, .95, u) - 0 * e]; }, BLANC, { auto: true });
    b.box('laque', 1.34, .5, .06, 0, .9, .95, BLANC); b.box('bois', .5, .56, .05, 0, .9, .985, 0x9a5f30); b.box('verre', .3, .16, .02, 0, 1.04, 1.015, 0x9fd4ee, 0, 0, 0, 0); b.boule('chrome', .03, .03, .03, .17, .86, 1.03, OR, 6);
    b.miroir(function (s) { [-1.1, -.45, .3].forEach(function (z, n) { b.box('mat', .03, .19, n === 0 ? .34 : .5, s * (n === 0 ? .735 : .8), .93, z, 0x10202e, 0, n === 0 ? -s * .1 : 0, 0, .012); b.box('chrome', .02, .23, n === 0 ? .4 : .56, s * (n === 0 ? .727 : .79), .93, z, CHROME, 0, n === 0 ? -s * .1 : 0, 0, .008); }); b.tube('bois', [[s * .5, 1.17, -1.0], [s * .56, 1.23, -.4], [s * .56, 1.23, .5], [s * .5, 1.17, .85]], .022, TECK, 6); });
    b.box('verre', .5, .05, .5, 0, 1.2, -1.15, 0x7fc4e8, .1, 0, 0, .02); b.box('chrome', .56, .03, .56, 0, 1.175, -1.15, CHROME, .1, 0, 0, .01);
    // cockpit, barre à roue, winchs, coussins
    b.box('bois', 1.2, .04, 1.5, 0, .67, 1.95, 0x7a5230); b.miroir(function (s) { b.box('laque', .1, .26, 1.7, s * .76, .8, 1.95, BLANC); b.box('mat', .34, .1, 1.4, s * .53, .75, 1.95, BL, 0, 0, 0, .04); b.tour('chrome', [[.1, 0], [.075, .03], [.055, .1], [.085, .15], [.085, .19], [0, .2]], 12, s * .76, .93, 1.45, CHROME); b.tube('chrome', [[s * .76, 1.13, 1.45], [s * .76, 1.14, 1.25]], .014, CHROME, 5); });
    b.tour('laque', [[.14, 0], [.1, .1], [.07, .55], [.1, .62], [0, .64]], 10, 0, .68, 2.62, BLANC); volant(b, 0, 1.24, 2.54, .34, 0x6a4326, .12); b.boule('verre', .09, .08, .09, 0, 1.35, 2.66, 0xbfe6ff, 8);
    // mât, barres de flèche, bôme, haubans
    b.tube('chrome', [[0, .7, -.6], [0, 5, -.6], [0, 8.75, -.6]], [.1, .09, .05], 0xeef1f4, 10); b.tube('bois', [[0, 1.98, -.55], [0, 2.02, 3.0]], [.075, .055], 0xb57a42, 8); b.tour('metal', [[.16, 0], [.16, .1], [.1, .14]], 10, 0, 1.16, -.6, 0x8a929c);
    b.miroir(function (s) { b.tube('chrome', [[0, 4.7, -.6], [s * .7, 4.78, -.5]], .025, CHROME, 5); b.tube('mat', [[s * 1.06, .7, -.35], [s * .7, 4.78, -.5], [0, 8.5, -.6]], .012, 0x8a929c, 4); b.tube('mat', [[s * 1.08, .7, .05], [0, 4.6, -.58]], .012, 0x8a929c, 4); b.tube('chrome', [[s * 1.06, .68, -.35], [s * 1.045, .95, -.37]], .025, CHROME, 6); });
    b.tube('mat', [[0, .98, -4.75], [0, 8.6, -.62]], .014, 0x8a929c, 4); b.tube('mat', [[0, .72, 3.2], [0, 8.7, -.58]], .012, 0x8a929c, 4); b.tube('mat', [[0, 2, 2.6], [.0, .8, 2.3]], .018, 0xf4e8c8, 4);
    // balcons et filières
    var G = [], H = []; for (i = 0; i < 6; i++) { var p = point(d, .2 + i * .145, 1); G.push([p[0] - .05, p[1], p[2]]); H.push([-p[0] + .05, p[1], p[2]]); } garde(b, G, .5, 'chrome', CHROME, .018); garde(b, H, .5, 'chrome', CHROME, .018);
    b.tube('chrome', [[.42, .82, -3.7], [.4, 1.35, -3.75], [.2, 1.42, -4.5], [0, 1.44, -4.72], [-.2, 1.42, -4.5], [-.4, 1.35, -3.75], [-.42, .82, -3.7]], .022, CHROME, 6); b.tube('chrome', [[0, .9, -4.45], [0, 1.44, -4.72]], .018, CHROME, 5); b.tube('chrome', [[.8, .7, 3.05], [.82, 1.22, 3.1], [-.82, 1.22, 3.1], [-.8, .7, 3.05]], .022, CHROME, 6);
    boueeRonde(b, .55, 1.0, 3.12); cordage(b, .25, .8, -2.7, .17); cordage(b, -.6, .74, 1.05, .1); b.miroir(function (s) { [-1.2, .6, 1.8].forEach(function (z) { b.boule('laque', .1, .24, .1, s * 1.22, .3, z, BLANC, 8); b.tube('mat', [[s * 1.12, .72, z], [s * 1.2, .5, z]], .012, 0x3a4a6a, 4); }); b.boule('lueur', .04, .04, .06, s * .4, .98, -3.95, s > 0 ? 0x35e06a : 0xff3a2a, 6); });
    b.box('metal', .1, .08, .34, 0, .93, -3.6, 0x6a727c); b.tube('metal', [[0, .9, -4.1], [0, .98, -4.75]], .05, 0x8a929c, 6); drapeau(b, 0, 9.05, -.55, .8, .34, function (u, v) { return v < .5 ? 0xd23b3b : BLANC; }); b.tube('chrome', [[0, 8.7, -.6], [0, 9.15, -.6]], .015, CHROME, 4);
    drapeau(b, 0, 1.9, 3.2, .7, .42, function (u, v) { return u < .4 && v < .55 ? 0xffd34d : BL; }, 1); b.tube('bois', [[0, 1.2, 3.12], [0, 1.95, 3.18]], .018, TECK, 5);
    var g = b.fin();
    // les voiles, bombées (le jeu les gonfle en changeant scale.x)
    var v = new Tas(), vo = new K.Group(); vo.position.set(0, 0, -.6);
    v.nappe('toile', 14, 18, function (u, q) { var y = 2.22 + q * 6.1, L = 3.45 * (1 - q) + .16 + sin(q * PI) * .42; return [sin(PI * pow(u, .7)) * (.95 - q * .55) * .9, y - u * .12 * (1 - q), .12 + u * L]; }, function (u, q) { return q > .62 && q < .74 ? 0x57aee8 : q >= .74 && q < .8 ? 0x1f5fae : 0xfbfaf2; });
    [.2, .4, .6, .8].forEach(function (q) { var P = []; for (var i = 7; i <= 14; i++) { var u = i / 14, L = 3.45 * (1 - q) + .16 + sin(q * PI) * .42; P.push([sin(PI * pow(u, .7)) * (.95 - q * .55) * .9 + .012, 2.22 + q * 6.1 - u * .12 * (1 - q), .12 + u * L]); } v.tube('mat', P, .017, 0xc9ccd0, 4); });
    v.nappe('toile', 12, 16, function (u, q) { var y0 = 1.25 + q * 6.7, za = -4.0 + q * 3.75, zb = mel(.35, -.12, q); return [sin(PI * pow(1 - u, .8)) * (.85 - q * .55), y0 + (1 - u) * .0 + u * .22 * (1 - q), mel(za, zb, u)]; }, function (u, q) { return q < .13 ? 0xff7a52 : q < .17 ? BL : 0xfbfaf2; });
    v.dans(.0, 6.0, 0, 0, 0, 0, 0, function () { v.nappe('toile', 1, 1, function (u, w) { return [.62 + .012, w * .001, u * .001]; }, BL); });
    v.fin(vo); g.add(vo); if (mem) mem.voiles = vo; return g;
  }

  // ---------- La Fusée, la vedette de course ----------
  function course(k, c1) {
    pret(k); var b = new Tas(), i, J = 0xffd34d, f = new K.Couleur(c1).multiplyScalar(.55).getHex(), W = courbe([[0, .02], [.14, .36], [.4, .86], [.7, 1.04], [1, .98]]);
    var d = { z0: -4.15, z1: 2.75, w: W, haut: courbe([[0, .66], [.35, .56], [.75, .5], [1, .5]]), quille: courbe([[0, .3], [.25, -.12], [.6, -.26], [1, -.22]]), e1: .9, e2: .8, rake: 1.2, cat: 'laque', nt: 30, ns: 26, arriere: c1, col: function (s, t) { return s > .93 ? CHROME : s < .36 ? BLANC : s > .56 && s < .66 + t * .1 && t > .16 ? J : s > .5 && s < .57 && t > .1 ? 0xff7a1a : c1; } };
    coque(b, d); listel(b, d, 'mat', .035, NOIR, .02, 22);
    // le pont avant, galbé, à bandes
    b.nappe('laque', 20, 12, function (u, v) { var t = mel(.0, .585, u), p = point(d, t, 1), a = v * 2 - 1; return [a * abs(p[0]) * .985, p[1] + .02 + (1 - pow(abs(a), 2.4)) * mel(.05, .3, doux(0, 1, u)), p[2]]; }, function (u, v) { var a = abs(v * 2 - 1) * mel(.3, 1, u); return a < .1 ? c1 : a < .28 ? 0xd4d8dc : a < .33 ? J : c1; });
    // plat-bords et plage arrière
    b.miroir(function (s) { b.nappe('laque', 10, 4, function (u, v) { var p = point(d, mel(.56, .87, u), 1); return [s * mel(abs(p[0]) * .985, .62, v), p[1] + .02 + sin(v * PI * .5) * .2 * (1 - u * .5), p[2]]; }, c1, { inv: s > 0 }); b.nappe('mat', 6, 3, function (u, v) { var p = point(d, mel(.56, .87, u), 1); return [s * .62, p[1] + .22 * (1 - u * .4) - v * .5, p[2]]; }, 0x2a2c34, { inv: s > 0 }); });
    b.box('laque', 1.86, .16, .9, 0, .5, 2.28, c1); b.box('bois', 1.6, .04, .62, 0, .6, 2.36, TECK); b.box('mat', 1.28, .05, 2.1, 0, .1, .8, 0x3a3c46); b.box('mat', 1.24, .5, .06, 0, .36, -.18, 0x22242c);
    // poste de pilotage
    b.box('mat', 1.3, .2, .3, 0, .74, -.12, 0x22242c, .3, 0, 0, .05); [-.5, -.3, .16, .36].forEach(function (x, n) { b.cyl('chrome', .07, .07, .03, x, .84, -.02, CHROME, PI / 2 - .6, 0, 0, 12); b.cyl('lueur', .05, .05, .035, x, .842, -.017, n % 2 ? 0x59d6ff : 0xff9a3a, PI / 2 - .6, 0, 0, 10); }); volant(b, -.4, .86, .16, .17, NOIR, -.5);
    siege(b, -.42, .28, .85, BLANC, c1, 1.05); siege(b, .42, .28, .85, BLANC, c1, 1.05); b.box('mat', 1.2, .22, .36, 0, .42, 1.62, BLANC, 0, 0, 0, .06); b.box('mat', 1.2, .4, .12, 0, .62, 1.8, c1, .12, 0, 0, .05);
    pareBrise(b, .86, .42, .74, -.42, .32, .5, CHROME);
    // arceau, aileron, rail, taquets
    b.miroir(function (s) { b.tube('laque', [[s * .92, .55, 1.95], [s * .86, 1.05, 2.12], [s * .72, 1.36, 2.3]], .06, f, 8); b.tube('chrome', [[s * .5, .75, -2.9], [s * .72, .92, -2.0], [s * .9, .86, -1.0]], .02, CHROME, 6); [-2.9, -2.0].forEach(function (z, n) { b.tube('chrome', [[s * (n ? .72 : .5), n ? .92 : .75, z], [s * (n ? .7 : .46), .6, z]], .016, CHROME, 5); }); b.box('chrome', .05, .05, .2, s * .86, .62, 1.75, CHROME); b.box('mat', .04, .1, .62, s * 1.03, .34, 1.2, NOIR); for (var q = 0; q < 4; q++) b.box('chrome', .03, .08, .05, s * 1.05, .34, .97 + q * .15, CHROME, .4); b.boule('lueur', .05, .04, .08, s * .3, .7, -3.5, s > 0 ? 0x35e06a : 0xff3a2a, 6); b.cyl('chrome', .07, .07, .22, s * .28, .3, 2.8, CHROME, PI / 2, 0, 0, 10); });
    b.nappe('laque', 10, 8, function (u, v) { var a = v * TAU; return [(u * 2 - 1) * 1.05, 1.38 + sin(a) * .035 - pow(u * 2 - 1, 2) * .05, 2.32 + cos(a) * .26]; }, function (u) { return abs(u - .5) < .1 ? BLANC : c1; }, { auto: true, fermeV: true }); b.miroir(function (s) { b.plaque('laque', [[1.22, 2.02], [1.22, 2.62], [1.5, 2.64], [1.44, 2.1]], .035, s * 1.06, 0, 0, J); });
    b.cyl('chrome', .05, .05, .1, 0, 1.46, 2.3, CHROME, 0, 0, 0, 8); b.boule('lueur', .05, .06, .05, 0, 1.54, 2.3, BLANC, 6);
    moteurHB(b, -.46, .42, 3.0, c1, 1.12); moteurHB(b, .46, .42, 3.0, c1, 1.12); b.tour('chrome', [[.09, 0], [.07, .05], [0, .07]], 10, 0, .79, -2.9, CHROME); void f; void i;
    return b.fin();
  }

  // ---------- le patrouilleur de la Marine ----------
  function patrouilleur(k, mem) {
    pret(k); var b = new Tas(), i, G = 0x8d97a3, G2 = 0xaab4bf, G3 = 0x59626d, W = courbe([[0, .03], [.12, .6], [.32, 1.3], [.6, 1.64], [1, 1.5]]);
    var d = { z0: -6.5, z1: 4.75, w: W, haut: courbe([[0, 1.72], [.25, 1.3], [.5, 1.06], [1, 1.02]]), quille: courbe([[0, .1], [.2, -.45], [.6, -.62], [1, -.5]]), e1: .8, evase: .12, rake: 1.7, cat: 'metal', nt: 30, ns: 24, arriere: G, col: function (s) { return s < .5 ? 0x8a2a2a : s < .56 ? NOIR : s > .95 ? G2 : G; } };
    coque(b, d); pont(b, d, .02, 1, -.03, 'metal', G3, .03, 20, .03); listel(b, d, 'metal', .045, G2, .02, 24);
    // superstructure : volumes à pans inclinés
    function bloc(w0, w1, y0, y1, za, zb, zc, zd, c) { var F = [[-w0, y0, za], [w0, y0, za], [w1, y1, zb], [-w1, y1, zb]], R = [[w0, y0, zd], [-w0, y0, zd], [-w1, y1, zc], [w1, y1, zc]]; b.plat('metal', F.slice().reverse(), c); b.plat('metal', R.slice().reverse(), c); b.plat('metal', [[w0, y0, zd], [w0, y0, za], [w1, y1, zb], [w1, y1, zc]], c); b.plat('metal', [[-w0, y0, za], [-w0, y0, zd], [-w1, y1, zc], [-w1, y1, zb]], c); b.plat('metal', [[-w1, y1, zb], [-w1, y1, zc], [w1, y1, zc], [w1, y1, zb]], c); }
    bloc(1.22, 1.14, 1, 2.35, -.7, -.35, 3.0, 3.0, G2); bloc(1.12, .95, 2.35, 3.4, -.35, .15, 2.0, 2.1, G2); b.box('metal', 2.3, .1, 2.5, 0, 3.43, 1.02, G3); b.box('metal', 2.5, .06, 3.9, 0, 2.37, 1.25, G3);
    // vitres de la passerelle, hublots, portes
    for (i = -1; i <= 1; i++) { b.box('mat', .52, .42, .04, i * .6, 3.0, -.06, 0x14283a, .44, 0, 0, .02); b.box('chrome', .56, .02, .05, i * .6, 3.2, .035, CHROME, .44); } b.miroir(function (s) { [.45, 1.05, 1.6].forEach(function (z) { b.box('mat', .04, .4, .46, s * 1.025, 2.98, z, 0x14283a, 0, 0, s * .16, .015); }); [.1, .8, 1.5].forEach(function (z) { b.cyl('chrome', .15, .15, .05, s * 1.19, 1.75, z, CHROME, 0, 0, PI / 2, 14); b.cyl('mat', .11, .11, .07, s * 1.19, 1.75, z, 0x14283a, 0, 0, PI / 2, 12); }); b.box('metal', .05, .95, .5, s * 1.185, 1.55, 2.4, G3, 0, 0, s * .06); b.tore('chrome', .08, .014, s * 1.23, 1.6, 2.4, CHROME, 0, PI / 2, 0, 10, 5); });
    // mât, antennes, projecteurs
    b.tube('metal', [[-.35, 3.45, 1.6], [0, 5.5, 1.3]], .04, G3, 6); b.tube('metal', [[.35, 3.45, 1.6], [0, 5.5, 1.3]], .04, G3, 6); b.tube('metal', [[0, 3.45, .8], [0, 5.9, 1.3]], [.07, .035], G3, 8); [3.9, 4.6, 5.1].forEach(function (y, n) { b.tube('metal', [[-.3 + n * .09, y, 1.45], [.3 - n * .09, y, 1.45]], .02, G3, 5); }); b.tube('metal', [[-.7, 5.15, 1.3], [.7, 5.15, 1.3]], .03, G3, 6); b.miroir(function (s) { b.tube('mat', [[s * .65, 5.15, 1.3], [s * .65, 6.3, 1.3]], .012, G3, 4); b.tube('mat', [[s * .95, 3.5, 2.1], [s * 1.0, 5.6, 2.4]], .012, NOIR, 4); b.cyl('metal', .13, .13, .2, s * .85, 3.65, .05, G3, PI / 2, 0, 0, 12); b.cyl('lueur', .11, .11, .02, s * .85, 3.65, -.06, 0xfff4c8, PI / 2, 0, 0, 12); }); b.boule('lueur', .08, .08, .08, 0, 5.98, 1.3, 0xff4a3a, 8); b.boule('laque', .3, .32, .3, .55, 3.72, 1.55, BLANC, 12);
    // cheminée
    b.box('metal', .85, .85, .95, 0, 2.8, 2.7, G3, -.12, 0, 0, .1); b.box('mat', .87, .2, .97, 0, 3.12, 2.66, 0x222630, -.12); b.miroir(function (s) { b.cyl('metal', .1, .1, .3, s * .2, 3.4, 2.62, NOIR, -.2, 0, 0, 10); for (var q = 0; q < 4; q++) b.box('mat', .02, .04, .6, s * .435, 2.55 + q * .1, 2.72, 0x333a44, -.12); });
    // rambardes
    var L = [], R = []; for (i = 0; i < 11; i++) { var p = point(d, .08 + i * .0915, 1); L.push([p[0] - .06, p[1], p[2]]); R.push([-p[0] + .06, p[1], p[2]]); } garde(b, L, .62, 'metal', 0xd0d6dc, .02); garde(b, R, .62, 'metal', 0xd0d6dc, .02); garde(b, [[-1.35, 1.02, 4.62], [-.45, 1.02, 4.62], [.45, 1.02, 4.62], [1.35, 1.02, 4.62]], .62, 'metal', 0xd0d6dc, .02);
    // ancre, chaîne, guindeau, bouées, radeaux, annexe
    b.miroir(function (s) { b.dans(s * .98, .95, -4.55, 0, s * .42, 0, 0, function () { b.box('metal', .07, .5, .08, 0, 0, 0, 0x2a2e36); b.tore('metal', .2, .035, 0, -.12, 0, 0x2a2e36, 0, PI / 2, PI, 10, 5, PI); }); b.cyl('laque', .24, .24, .78, s * 1.12, 1.32, 3.5, BLANC, PI / 2, 0, 0, 14); b.tore('mat', .245, .02, s * 1.12, 1.32, 3.3, 0xd23b3b, 0, 0, 0, 16, 4); b.tore('mat', .245, .02, s * 1.12, 1.32, 3.7, 0xd23b3b, 0, 0, 0, 16, 4); [-1.4, .6, 2.6].forEach(function (z) { var t = (z + 6.5) / 11.25, w = W(t); b.boule('mat', .13, .3, .13, s * (w + .16), .5, z, NOIR, 8); }); });
    boueeRonde(b, 1.25, 1.85, -.15, 0, PI / 2); boueeRonde(b, -1.25, 1.85, -.15, 0, PI / 2); b.cyl('metal', .13, .13, .5, 0, 1.55, -4.85, G3, 0, 0, PI / 2, 10); b.tube('metal', [[0, 1.55, -4.95], [0, 1.72, -5.9]], .035, 0x2a2e36, 5); cordage(b, .6, 1.08, -1.5, .22);
    b.nappe('mat', 14, 8, function (u, v) { var a = u * PI, e = v * TAU; return [cos(a) * .46 + cos(a) * cos(e) * .13, 1.32 + sin(e) * .13, 3.1 + 0 * a + mel(1.3, -.1, sin(a)) * 1 + sin(a) * cos(e) * -.13]; }, 0xff7a2a, { fermeV: true, auto: true }); b.box('mat', .66, .06, 1.0, 0, 1.25, 3.95, G3);
    // numéro de coque : 27
    b.miroir(function (s) { ['ghdbe', 'gde'].forEach(function (S, n) { var z = -2.9 - s * (n ? -.36 : .36) * -1, t = (z + 6.5) / 11.25, p = point(d, t, .84), q = point(d, t + .02, .84), L = 'ghdbe'; void L;
      b.dans(s * (abs(p[0]) + .02), .62, z, 0, Math.atan2(s * (abs(q[0]) - abs(p[0])), q[2] - p[2]), 0, 1.15, function () { (n ? ['h', 'd', 'f'] : ['h', 'd', 'm', 'g', 'b']).forEach(function (k) { var r = -s, G = { h: [.24, 0, 1], m: [0, 0, 1], b: [-.24, 0, 1], d: [.12, .15, 0], f: [-.12, .15, 0], g: [-.12, -.15, 0] }[k]; b.box('mat', .06, G[2] ? .08 : .3, G[2] ? .36 : .08, 0, G[0], G[1] * r, BLANC, 0, 0, 0, 0); }); }); }); });
    b.tube('metal', [[0, 1, 4.6], [0, 2.35, 4.7]], .025, G3, 5); drapeau(b, 0, 2.3, 4.72, 1.0, .6, function (u, v) { return v < .34 ? 0x1f5fae : v < .67 ? BLANC : 0x1f5fae; });
    var g = b.fin();
    var t = new Tas(), to = new K.Group(); to.position.set(0, 1.12, -2.7); t.cyl('metal', .62, .7, .26, 0, .13, 0, G3, 0, 0, 0, 18); t.nappe('metal', 8, 16, function (u, v) { var a = v * TAU, r = mel(.56, .34, u * u); return [cos(a) * r, .26 + u * .52, sin(a) * r * 1.15]; }, G2, { auto: true, fermeV: true }); t.boule('metal', .34, .1, .39, 0, .78, 0, G2, 12); t.box('metal', .34, .34, .4, 0, .52, -.5, G3); t.tube('metal', [[0, .55, -.6], [0, .57, -2.5]], [.13, .085], 0x3a4048, 10); t.cyl('metal', .15, .15, .34, 0, .57, -2.55, 0x2a2e36, PI / 2, 0, 0, 12); t.tore('metal', .12, .03, 0, .56, -1.4, 0x2a2e36, 0, 0, 0, 12, 5); t.box('metal', .2, .18, .3, .3, .86, .05, G3); t.cyl('lueur', .06, .06, .02, .3, .87, -.11, 0xff5a3a, PI / 2, 0, 0, 8); t.fin(to); g.add(to); if (mem) mem.tour = to;
    var r = new Tas(), ra = new K.Group(); ra.position.set(0, 4.22, 1.3); r.nappe('metal', 8, 3, function (u, v) { var a = (u * 2 - 1); return [a * .8, v * .26 - .06, a * a * .16]; }, G2); r.nappe('metal', 8, 3, function (u, v) { var a = (u * 2 - 1); return [a * .8, v * .26 - .06, a * a * .16 + .04]; }, G2, { inv: true }); r.cyl('metal', .07, .09, .28, 0, -.16, .06, G3, 0, 0, 0, 8); r.fin(ra); g.add(ra); if (mem) mem.radar = ra;
    return g;
  }

  // ---------- le Requin Noir, le galion des pirates ----------
  function galion(k, mem) {
    pret(k); var b = new Tas(), i, j, N = 0x4e382c, N2 = 0x634838, R = 0xa3262a, MA = 0x7a5230, W = courbe([[0, .08], [.08, 1.1], [.22, 2.35], [.45, 3.02], [.75, 3.0], [1, 2.45]]);
    var d = { z0: -13.2, z1: 9.6, w: W, haut: courbe([[0, 3.7], [.16, 3.35], [.34, 2.75], [.6, 2.75], [.63, 4.6], [1, 5.3]]), quille: courbe([[0, .3], [.2, -1.6], [.7, -1.9], [1, -.7]]), e1: .5, e2: .85, rake: 3, cat: 'bois', nt: 44, ns: 30, arriere: N, col: function (s, t) { return s > .955 ? OR : s > .8 && s < .845 ? OR : s > .845 && s < .9 ? R : s > .56 && s < .6 ? 0x1c1518 : s < .3 ? 0x3a4a44 : t > .6 && s > .9 ? R : (Math.floor(s * 30) % 2 ? N : N2); } };
    coque(b, d); listel(b, d, 'bois', .12, MA, .05, 40); listel(b, d, 'bois', .07, OR, 0, 40, .78);
    // les ponts : principal (2,3), château arrière (4,85), gaillard d'avant (3,6)
    b.nappe('bois', 14, 4, function (u, v) { var z = mel(-5.4, 4.5, u), t = (z - d.z0) / (d.z1 - d.z0); return [(v * 2 - 1) * (W(t) - .1), 2.3, z]; }, 0xa9794a); b.nappe('bois', 8, 4, function (u, v) { var z = mel(4.45, 9.5, u), t = (z - d.z0) / (d.z1 - d.z0); return [(v * 2 - 1) * (W(t) - .06), 4.84, z]; }, 0xa9794a); b.nappe('bois', 8, 4, function (u, v) { var z = mel(-12.2, -5.35, u), t = (z - d.z0) / (d.z1 - d.z0); return [(v * 2 - 1) * max(.1, W(t) - .06), 3.26, z]; }, 0xa9794a);
    b.box('bois', 5.7, 2.5, .16, 0, 3.55, 4.46, N2); b.box('bois', 4.6, 1.0, .14, 0, 2.75, -5.36, N2); b.box('bois', 1, 1.7, .1, 0, 3.2, 4.35, 0x6a3f22); b.box('bois', 1.2, .12, .16, 0, 4.12, 4.34, OR); b.boule('chrome', .06, .06, .06, .34, 3.15, 4.27, OR, 6); b.miroir(function (s) { b.box('bois', .12, 1.85, .16, s * .58, 3.2, 4.34, OR); b.box('lueur', .5, .6, .06, s * 1.6, 3.4, 4.37, 0xffc96a, 0, 0, 0, 0); b.box('bois', .05, .66, .1, s * 1.6, 3.4, 4.35, N); b.box('bois', .56, .05, .1, s * 1.6, 3.4, 4.35, N); });
    // escaliers et balustrades
    b.miroir(function (s) { for (i = 0; i < 7; i++) b.box('bois', .9, .1, .34, s * 2.2, 2.5 + i * .35, 2.35 + i * .33, 0x9a6b3e); b.tube('bois', [[s * 1.72, 3.2, 2.2], [s * 1.72, 5.5, 4.4]], .05, OR, 6); for (i = 0; i < 9; i++) { var z = 4.8 + i * .56, t = (z - d.z0) / (d.z1 - d.z0); b.tour('bois', [[.05, 0], [.09, .12], [.05, .3], [.08, .48], [.05, .6]], 6, s * (W(t) - .16), d.haut(t) + .02, z, OR); } b.tube('bois', [0, 1, 2, 3, 4].map(function (q) { var z = 4.7 + q * 1.18, t = (z - d.z0) / (d.z1 - d.z0); return [s * (W(t) - .16), d.haut(t) + .66, z]; }), .07, MA, 6); });
    for (i = 0; i < 9; i++) if (abs(i - 4) > 0) b.tour('bois', [[.05, 0], [.09, .12], [.05, .3], [.08, .48], [.05, .6]], 6, (i - 4) * .5, 4.86, 4.55, OR); b.tube('bois', [[-2.2, 5.5, 4.55], [2.2, 5.5, 4.55]], .07, MA, 6);
    // la galerie de poupe : fenêtres éclairées, dorures
    b.box('bois', 4.7, .3, .5, 0, 2.55, 9.72, OR); b.box('bois', 4.9, .3, .6, 0, 4.35, 9.72, OR); b.box('bois', 4.5, 1.6, .24, 0, 3.45, 9.72, 0x5a2226); for (i = -2; i <= 2; i++) { b.box('lueur', .6, .95, .06, i * .86, 3.45, 9.86, 0xffcf78, 0, 0, 0, 0); b.box('bois', .04, .98, .09, i * .86, 3.45, 9.87, N); b.box('bois', .62, .04, .09, i * .86, 3.6, 9.87, N); b.box('bois', .62, .04, .09, i * .86, 3.25, 9.87, N); b.tour('bois', [[.08, -.7], [.06, -.5], [.1, 0], [.06, .5], [.09, .7]], 6, i * .86 + .43, 3.45, 9.9, OR); }
    b.tour('bois', [[.7, 0], [.72, .1], [.5, .16], [.2, .22], [0, .24]], 14, 0, 4.98, 9.75, OR, PI / 2); b.boule('laque', .34, .36, .14, 0, 5.05, 9.98, BLANC, 10); b.miroir(function (s) { b.boule('mat', .09, .1, .05, s * .13, 5.08, 10.1, NOIR, 6); b.dans(s * 2.1, 5.2, 9.75, 0, 0, 0, 0, function () { b.tube('metal', [[0, 0, 0], [0, .5, .25]], .05, OR, 6); b.tour('metal', [[.1, 0], [.24, .08], [.26, .12]], 8, 0, .5, .25, OR); b.tour('verre', [[.2, 0], [.26, .3], [.18, .52]], 8, 0, .62, .25, 0xffe6a0); b.boule('lueur', .13, .2, .13, 0, .86, .25, 0xffc24a, 8); b.tour('metal', [[.26, 0], [.1, .2], [.03, .36], [0, .4]], 8, 0, 1.12, .25, OR); }); });
    b.plaque('bois', [[-1.6, 9.6], [2.2, 9.7], [2.2, 10.1], [-1.6, 10.5]], .2, 0, 0, 0, N2);
    // sabords, canons sur affûts
    b.miroir(function (s) {
      [-4, -1.6, .8, 3.2, 5.6].forEach(function (z) { var t = (z - d.z0) / (d.z1 - d.z0), w = W(t); b.box('mat', .1, .74, .86, s * (w - .02), 1.18, z, 0x0e0c10, 0, 0, 0, 0); b.dans(s * w, 1.18, z, 0, 0, 0, 0, function () { [[.42, 0, .1, 1.02], [-.42, 0, .1, 1.02]].forEach(function (q) { b.box('bois', .14, .1, 1.02, s * .05, q[0], 0, OR); }); [-.46, .46].forEach(function (q) { b.box('bois', .14, .8, .1, s * .05, 0, q, OR); }); b.box('bois', .08, .8, .9, s * .36, .66, 0, R, 0, 0, s * -1.05); b.tour('metal', [[.2, -.5], [.23, -.3], [.17, .4], [.14, .85], [.19, .92], [.19, 1.02], [.1, 1.03], [.1, .9]], 12, s * .15, 0, 0, 0x3a3f48, 0, 0, -s * PI / 2); }); });
      [-2.7, -.2, 2.3].forEach(function (z) { b.dans(s * 2.35, 2.32, z, 0, 0, 0, 0, function () { b.box('bois', .7, .18, .5, 0, .26, 0, 0x7a3a22); b.box('bois', .7, .24, .1, 0, .42, .2, 0x7a3a22); b.box('bois', .7, .24, .1, 0, .42, -.2, 0x7a3a22); [-.24, .24].forEach(function (x) { [-.26, .26].forEach(function (q) { b.cyl('bois', .13, .13, .08, x, .13, q, 0x3a2418, PI / 2, 0, 0, 10); }); }); b.tour('metal', [[0, -.5], [.14, -.44], [.19, -.3], [.15, .3], [.12, .72], [.17, .78], [.17, .86], [.08, .87]], 12, s * .1, .56, 0, 0x3a3f48, 0, 0, -s * PI / 2); }); });
    });
    // mâts, hunes, vergues, haubans
    var MT = [[-6.2, 13.6, .27], [1.5, 17.2, .34], [7.5, 14.2, .24]]; MT.forEach(function (m, n) {
      var y0 = n === 0 ? 3 : n === 1 ? 2 : 4.8; b.tube('bois', [[0, y0, m[0]], [0, m[1] * .62, m[0]], [0, m[1] + .5, m[0]]], [m[2], m[2] * .8, m[2] * .35], MA, 12); [.25, .42, .55].forEach(function (q) { b.tore('metal', m[2] * .92, .035, 0, y0 + (m[1] - y0) * q, m[0], 0x2a2428, PI / 2, 0, 0, 14, 5); });
      var yh = m[1] * .77; b.tour('bois', [[.3, -.5], [.78, 0], [.82, .1], [.82, .62], [.76, .62], [.74, .1], [0, .08]], 14, 0, yh, m[0], 0x8a5c34); b.tore('bois', .8, .05, 0, yh + .62, m[0], OR, PI / 2, 0, 0, 18, 5);
      b.miroir(function (s) { var t = (m[0] - d.z0) / (d.z1 - d.z0), w = W(t) + .02, yb = d.haut(t) + .02, Q = [-.7, 0, .7, 1.35]; Q.forEach(function (z) { b.tube('mat', [[s * w, yb, m[0] + z + .3], [s * .3, yh, m[0]]], .025, 0x2a2224, 4); }); for (i = 1; i < 10; i++) { var u = i / 11, xx = mel(w, .3, u), yy = mel(yb, yh, u); b.tube('mat', [[s * xx, yy, m[0] + (-.4) * (1 - u)], [s * xx, yy, m[0] + 1.65 * (1 - u)]], .015, 0x6a5a48, 3); } });
    });
    b.tube('bois', [[0, 3.1, -10.6], [0, 5.4, -17.8]], [.24, .1], MA, 10); [[-6.2, 13.9], [1.5, 17.4]].forEach(function (m, n) { b.tube('mat', [[0, n ? 13.4 : 5.4, n ? -6.2 : -17.6], [0, m[1], m[0]]], .025, 0x2a2224, 4); }); b.tube('mat', [[0, 14.4, 7.5], [0, 17.2, 1.5]], .022, 0x2a2224, 4); b.tube('mat', [[0, 14.2, 7.5], [0, 5.6, 9.7]], .022, 0x2a2224, 4);
    // les voiles noires, gonflées et déchirées
    function voile(z, yh, yb, lh, lb, gonfle, crane, gr) {
      var f = function (u, v) { var a = u * 2 - 1, dech = v > .93 ? (has(Math.round(u * 24), gr) - .3) * .9 : 0; return [a * mel(lh, lb, v), mel(yh, yb, v) - sin(v * PI) * 0 + pow(abs(a), 2) * v * -.25 + (1 - a * a) * v * .55 - dech, z - .28 - sin(PI * mel(.06, .8, v)) * gonfle * (1 - a * a * .55)]; };
      b.nappe('toile', 24, 14, f, function (u, v) { if (has(Math.floor(u * 24), Math.floor(v * 14) + gr * 7) > .986 && v > .4) return null; var a = u * 24; if (gr === 2 && u > .16 && u < .26 && v > .6 && v < .8) return 0x9a2a2c; if (gr === 1 && u > .74 && u < .84 && v > .3 && v < .5) return 0x6a5f64; return Math.floor(a / 4) % 2 ? 0x3a3742 : 0x4a4654; });
      b.tube('bois', [[-lh - .5, yh + .12, z - .3], [0, yh + .18, z - .34], [lh + .5, yh + .12, z - .3]], .12, MA, 8); for (var q = -5; q <= 5; q++) b.tore('mat', .15, .025, q / 5 * lh * .95, yh + .1, z - .3, 0xcbb383, 0, PI / 2, 0, 8, 4); b.miroir(function (s) { b.tube('mat', [f(s > 0 ? 1 : 0, 1), [s * 2.7, 3, z + 1.6]], .02, 0x6a5a48, 3); });
      if (crane) { // tête de mort peinte qui suit la voile (devant et derrière)
        var P = function (x, y, e) { var u = .5 + x / (2 * lh), v = .48 - y / (yh - yb), p = f(u, v); return [p[0], p[1], p[2] + e]; }; [-.05, .05].forEach(function (e) {
          var disque = function (cx, cy, rx, ry, c, ee) { b.nappe('toile', 3, 18, function (u, v) { var a = v * TAU; return P(cx + cos(a) * rx * u, cy + sin(a) * ry * u, e * ee); }, c); };
          [.5, -.5].forEach(function (a) { b.nappe('toile', 10, 1, function (u, v) { var l = (u * 2 - 1) * 2.0 * crane, w = (v - .5) * .3 * crane; return P(cos(a) * l - sin(a) * w, -.55 * crane + sin(a) * l + cos(a) * w, e); }, 0xe9e3d4); [-1, 1].forEach(function (s) { [-.12, .12].forEach(function (q) { disque(cos(a) * 2 * crane * s - sin(a) * q * crane, -.55 * crane + sin(a) * 2 * crane * s + cos(a) * q * crane, .17 * crane, .17 * crane, 0xe9e3d4, 1.05); }); }); });
          disque(0, .35 * crane, .92 * crane, .84 * crane, 0xf2ecde, 1.3); disque(0, -.42 * crane, .55 * crane, .46 * crane, 0xf2ecde, 1.3); disque(-.36 * crane, .26 * crane, .25 * crane, .27 * crane, 0x1c1a20, 1.8); disque(.36 * crane, .26 * crane, .25 * crane, .27 * crane, 0x1c1a20, 1.8); disque(0, -.1 * crane, .1 * crane, .15 * crane, 0x1c1a20, 1.8); for (var h = -1; h <= 1; h++) disque(h * .2 * crane, -.62 * crane, .035 * crane, .18 * crane, 0x1c1a20, 1.8); });
      }
    }
    voile(1.5, 12.6, 5.2, 4.3, 4.7, 1.5, 1.15, 2); voile(1.5, 16.7, 13.6, 2.7, 3.5, .8, 0, 1); voile(-6.2, 10.2, 5.0, 3.3, 3.7, 1.3, 0, 3); voile(-6.2, 13.3, 10.9, 2.1, 2.8, .7, 0, 4);
    b.nappe('toile', 12, 12, function (u, v) { return [sin(PI * u) * .55 * (1 - v * .6), mel(6.1, 13.2, v) + u * (1 - v) * .5, 7.65 + u * mel(3.6, .5, v)]; }, function (u, v) { return Math.floor(v * 12) % 4 === 3 ? 0x7a2a2e : 0x423e4b; }); b.tube('bois', [[0, 6.1, 7.6], [0, 6.6, 11.4]], .08, MA, 6);
    b.nappe('toile', 10, 12, function (u, v) { return [sin(PI * u) * .6 * (1 - v), mel(5.2, 12.8, v) + u * (1 - v) * -.4, mel(mel(-16.8, -6.9, v), mel(-8.4, -6.5, v), u)]; }, 0x4a4654);
    // drapeau pirate, flammes
    b.nappe('toile', 14, 8, function (u, v) { return [sin(u * 7) * .18 * u, 19.5 - v * 1.7, 1.55 + u * 2.8]; }, function (u, v) { var x = (u - .48) * 2.8, y = (.42 - v) * 1.7; if (hyp(x, y) < .1) return 0xf2ecde; return 0x17151b; }); b.tube('bois', [[0, 17.4, 1.5], [0, 19.7, 1.5]], .05, MA, 6); [-.06, .06].forEach(function (e) { [[0, 0, .42, .36, 0xf2ecde, 1], [0, -.34, .24, .2, 0xf2ecde, 1], [-.16, .02, .1, .11, 0x17151b, 1.6], [.16, .02, .1, .11, 0x17151b, 1.6]].forEach(function (q) { b.nappe('toile', 1, 12, function (u, v) { var a = v * TAU, z = q[0] + cos(a) * q[2] * u + 1.35, y = q[1] + sin(a) * q[3] * u; return [sin(z / 2.8 * 7) * .18 * z / 2.8 + e * q[5], 18.75 + y, 1.55 + z]; }, q[4]); }); }); drapeau(b, 0, 14.6, -6.1, 1.9, .5, R, 1); drapeau(b, 0, 15.1, 7.6, 1.6, .5, R, 2);
    // la figure de proue : un requin doré
    b.dans(0, 3.0, -13.5, -.42, 0, 0, 0, function () { corpsRequin(b, 'laque', 1.5, function (s, t) { return s > .42 ? 0xf0c04a : OR; }, true); });
    // ancres, roue, tonneaux, caisses, cordages, caillebotis
    b.miroir(function (s) { b.dans(s * 1.95, 1.9, -9.3, 0, s * .5, 0, 0, function () { b.tube('metal', [[0, 1, 0], [0, -.7, 0]], .08, 0x2a2e36, 7); b.tore('metal', .55, .08, 0, -.2, 0, 0x2a2e36, 0, PI / 2, PI, 12, 6, PI); b.tube('bois', [[0, .75, -.5], [0, .75, .5]], .07, 0x6a4326, 6); b.tore('metal', .14, .03, 0, 1.12, 0, 0x2a2e36, 0, PI / 2, 0, 10, 5); }); });
    b.dans(0, 5.85, 5.9, 0, 0, 0, 0, function () { b.tore('bois', .5, .05, 0, 0, 0, 0x9a5f30, 0, 0, 0, 20, 6); for (i = 0; i < 8; i++) { var a = i / 8 * TAU; b.tube('bois', [[0, 0, 0], [cos(a) * .72, sin(a) * .72, 0]], .03, 0x9a5f30, 5); } b.cyl('metal', .1, .1, .16, 0, 0, 0, OR, PI / 2, 0, 0, 10); }); b.box('bois', .3, 1, .3, 0, 5.32, 6.1, 0x7a5230);
    function tonneau(x, y, z, e) { b.tour('bois', [[0, 0], [.3, 0], [.38, .28], [.4, .45], [.38, .62], [.3, .9], [0, .88]], 14, x, y, z, 0x9a6638, 0, 0, 0, e); [.16, .72].forEach(function (h) { b.tore('metal', .355 * e, .025 * e, x, y + h * e, z, 0x3a3f48, PI / 2, 0, 0, 14, 4); }); } tonneau(-1.2, 2.32, 3.9, 1); tonneau(-.4, 2.32, -4.8, 1); tonneau(.4, 2.32, -4.7, 1); tonneau(1.7, 3.3, -8.2, .9); b.box('bois', .8, .8, .8, 1.3, 2.72, -4.6, 0xb58450); b.box('bois', .84, .1, .84, 1.3, 2.72, -4.6, 0x6a4326); cordage(b, -1.5, 2.36, .6, .36); cordage(b, 1.4, 4.9, 8.6, .3);
    b.box('bois', 1.7, .12, 2.2, 0, 2.38, -2.2, 0x6a4326); for (i = -3; i <= 3; i++) { b.box('mat', .06, .06, 2.1, i * .24, 2.45, -2.2, 0x3a2418, 0, 0, 0, 0); } for (j = -4; j <= 4; j++) b.box('mat', 1.6, .06, .06, 0, 2.46, -2.2 + j * .24, 0x3a2418, 0, 0, 0, 0);
    var g = b.fin();
    var q = new Tas(), dr = new K.Group(); q.tube('bois', [[0, 4.8, 9.3], [0, 8.2, 9.3]], .06, MA, 6); drapeau(q, 0, 8.1, 9.35, 2.3, 1.5, BLANC); q.fin(dr); dr.visible = false; g.add(dr); if (mem) mem.blanc = dr;
    return g;
  }

  // =====================================================================================
  //  4. LA VIE DE LA MER
  // =====================================================================================
  // corps de poisson fuselé : L = longueur, le nez en -z ; col(s, t) avec s = 0 au ventre, 1 au dos, t = 0 au nez, 1 à la queue
  var PROFIL = lisse([[0, 0], [.03, .3], [.1, .62], [.22, .92], [.36, 1], [.55, .88], [.75, .52], [.88, .24], [1, .13]]);
  function fuseau(b, cat, L, w, h, col, nt, ns, o) {
    o = o || {}; var pr = o.prof || PROFIL, U = function (u) { return pow(u, 1.45); }; b.nappe(cat, nt, ns, function (q, v) { var u = U(q), a = v * TAU, r = max(.004, pr(u)), y = -cos(a); return [sin(a) * w * r, y * h * r * (y < 0 ? (o.ventre || .9) : 1) + (o.dy ? o.dy(u) : 0), (u - .5) * L]; }, function (u, v, p) { return col(.5 - .5 * cos(v * TAU), U(u), v, p); }, { fermeV: true, auto: true, fondu: o.fondu });
  }
  function nage(L, amp, k) { return function (a, m) { var t = borne((a[2] + L * .5) / L, 0, 1.25); return [amp * t * t, 0, 0, -t * (k || 3.4)]; }; }
  var PR = lisse([[0, 0], [.02, .17], [.07, .4], [.15, .68], [.27, .94], [.4, 1], [.55, .84], [.72, .47], [.86, .2], [.94, .12], [1, .1]]);
  // un point de la peau du requin : u le long du corps, a l'angle depuis le ventre, k = 1 sur la peau
  function peauRequin(u, a, k) { var r = PR(u) * (k || 1), y = -cos(a); return [sin(a) * .37 * r, y * .42 * r * (y < 0 ? .8 : 1) + .05 * pow(1 - u, 3), (u - .5) * 3.4]; }
  function corpsRequin(b, cat, L, col, fige) {
    var e = L / 3.4; b.dans(0, 0, 0, 0, 0, 0, e, function () {
      var F = col(.9, .5), F2 = col(.42, .5), O0 = b.o; if (!fige) b.o = nage(3.4, .34, 3.2);
      fuseau(b, cat, 3.4, .37, .42, col, 34, 24, { prof: PR, ventre: .8, fondu: true, dy: function (u) { return .05 * pow(1 - u, 3); } });
      // nageoires épaisses au bord d'attaque, fines au bout : contour av(t), ar(t) de la base (t = 0) à la pointe (t = 1)
      var nag = function (ox, oy, oz, dir, H, av, ar, ep) { [1, -1].forEach(function (s) { b.nappe(cat, 9, 6, function (t, v) { var z = mel(av(t), ar(t), v), y = t * H, x = s * ep * (1 - t * .8) * sin(PI * pow(v, .6)); return [ox + dir[0] * y + dir[3] * x, oy + dir[1] * y + dir[4] * x, oz + dir[2] * y + z]; }, function (t) { return t > .86 ? F : t < .3 ? F2 : F; }, { inv: s < 0 }); }); };
      var arc = function (a, b0, c) { return lisse([[0, a], [.5, b0], [1, c]]); };
      nag(0, .3, -.3, [0, 1, 0, 1, 0], .74, arc(-.16, .2, .52), arc(.6, .5, .56), .045); nag(0, .14, .92, [0, 1, 0, 1, 0], .2, arc(0, .1, .22), arc(.2, .22, .26), .02);
      nag(0, .02, 1.5, [0, 1, 0, 1, 0], .82, arc(-.02, .28, .62), arc(.24, .42, .66), .035); nag(0, -.0, 1.5, [0, -1, 0, 1, 0], .46, arc(-.02, .16, .36), arc(.22, .28, .39), .03);
      b.miroir(function (s) { nag(s * .24, -.16, -.62, [s * .94, -.34, 0, .34 * s, .94], .92, arc(-.08, .26, .66), arc(.4, .5, .7), .035); nag(s * .13, -.2, .62, [s * .7, -.7, 0, .7 * s, .7], .3, arc(0, .12, .26), arc(.24, .26, .3), .02); });
      b.o = O0;
    });
  }
  function requin(k, sorte, taille) {   // sorte : 0 gris, 1 marteau, 2 requin-baleine (géant, gentil), 3 bleu
    pret(k); var b = new Tas(), e = taille || 1, D = [0x586a7c, 0x6f7568, 0x2f5870, 0x2a5f9e][sorte || 0], M = [0x7d8f9f, 0x8d9484, 0x447590, 0x4a86c2][sorte || 0], V = 0xeef2f2, L = 3.4;
    b.dans(0, .5, .12, 0, 0, 0, e, function () {
      corpsRequin(b, 'peau', L, function (s, t) { var l = s + sin(t * 23) * .02; return l < .4 ? V : l < .52 ? M : D; });
      b.o = nage(L, .34, 3.2); var i, P = peauRequin;
      b.miroir(function (s) {
        var X = sorte === 1 ? .8 : 0, p = P(.125, 1.95, 1.0), q = sorte === 1 ? [.8, .06, -1.42] : p, g = sorte === 2 ? .035 : .05;
        b.boule('peau', g * .8, g, g, s * q[0], q[1], q[2], 0x0a0c10, 10); b.boule('peau', g * .25, g * .3, g * .3, s * (q[0] + g * .68), q[1] + g * .4, q[2] - g * .35, 0xffffff, 6); if (!X && sorte !== 2) b.tube('peau', [[s * (p[0] - .02), p[1] + .05, p[2] - .07], [s * (p[0] + .025), p[1] + .055, p[2]], [s * (p[0] + .02), p[1] + .03, p[2] + .075]], .016, D, 5);
        for (i = 0; i < 5; i++) { var N = []; for (var j = 0; j <= 5; j++) { var z = P(.262 + i * .024 + sin(j / 5 * PI) * .006, mel(1.0, 1.86 - i * .05, j / 5), 1.012); N.push([s * z[0], z[1], z[2]]); } b.tube('peau', N, .009, 0x1a222a, 4); }
        var n = P(.045, 1.25, 1.03); b.boule('peau', .014, .012, .022, s * n[0], n[1], n[2], 0x1a222a, 5);
      });
      // la gueule entrouverte, collée à la peau du museau : fond sombre, gencives, dents
      var bou = function (k, d) { return P(.085 + .1 * pow(abs(k), 1.7) + d, k * 1.32, 1.018); };
      if (sorte !== 2) {
        b.nappe('peau', 20, 3, function (u, v) { var k = u * 2 - 1; return bou(k, v * .042 * (1 - k * k * .8)); }, function (u, v) { return v < .34 || v > .67 ? 0x8a3440 : 0x2a0a10; }, { auto: true });
        for (i = 0; i < 21; i++) { var k = (i / 20 * 2 - 1) * .93, o = .042 * (1 - k * k * .8), w = .045, a = bou(k - w, .002), c = bou(k + w, .002), t = bou(k, o * .55), a2 = bou(k - w, o), c2 = bou(k + w, o), t2 = bou(k, o * .5); [t, t2].forEach(function (q) { q[1] -= .02; }); b.plat('peau', [a, c, t], 0xffffff); if (i % 2) b.plat('peau', [a2, t2, c2], 0xf4f4ee); }
      } else {
        b.nappe('peau', 14, 2, function (u, v) { var a = mel(.75, 2.0, 0) + 0, x = (u * 2 - 1); return P(.018 + .02 * x * x, PI * .5 * (x < 0 ? -1 : 1) * pow(abs(x), .8) + (v - .5) * .5 * (1 - x * x) + 0 * a, 1.03); }, 0x1a222a);
        for (i = 0; i < 150; i++) { var u = .07 + has(i, 1) * .86, an = mel(1.45, PI, has(i, 2)) * (i % 2 ? 1 : -1), R = .02 + has(i, 3) * .02, z0 = P(u, an, 1.014), A1 = P(u + .01, an, 1.014), B1 = P(u, an + .06, 1.014); (function () { var d1 = [A1[0] - z0[0], A1[1] - z0[1], A1[2] - z0[2]], d2 = [B1[0] - z0[0], B1[1] - z0[1], B1[2] - z0[2]], l1 = hyp(d1[0], d1[1], d1[2]) || 1, l2 = hyp(d2[0], d2[1], d2[2]) || 1, f = function (h) { var c = cos(h) * R / l1, s = sin(h) * R / l2; return [z0[0] + d1[0] * c + d2[0] * s, z0[1] + d1[1] * c + d2[1] * s, z0[2] + d1[2] * c + d2[2] * s]; }; b.plat('peau', [f(0), f(1.05), f(2.1), f(3.14)], 0xe4f2f0); b.plat('peau', [f(3.14), f(4.19), f(5.24), f(0)], 0xe4f2f0); })(); }
      }
      if (sorte === 1) b.nappe('peau', 14, 10, function (u, v) { var x = u * 2 - 1, a = v * TAU; return [x * .8, .05 + sin(a) * .075 * (1 - pow(abs(x), 6) * .6), -1.5 + abs(x) * .1 + cos(a) * .19]; }, function (u, v) { return v > .5 ? V : D; }, { auto: true, fermeV: true });
      b.o = null;
    });
    var g = new K.Group(); g.rotation.order = 'YXZ'; b.fin(g); var q = new K.Group(); g.add(q); g.userData = { queue: q, height: 1.4 * e, hd: true }; return g;
  }
  // les espèces : longueur, demi-largeur, demi-hauteur, couleurs
  var ESPECES = {
    clown: { l: .46, w: .075, h: .125, f: 0xff7a1a, col: function (s, t) { return (t > .2 && t < .3) || (t > .5 && t < .6) || (t > .84 && t < .91) ? 0xffffff : (t > .17 && t < .33) || (t > .47 && t < .63) || t > .93 ? 0x1a1416 : 0xff7a1a; } },
    chirurgien: { l: .54, w: .06, h: .17, f: 0xffd92e, dos: 0x141a3a, col: function (s, t) { return t > .84 ? 0xffd92e : s > .48 && s < .9 && t > .28 && t < .78 && !(s > .62 && s < .76 && t > .42 && t < .62) ? 0x141a3a : 0x2468ea; } },
    papillon: { l: .42, w: .05, h: .21, f: 0xffd92e, col: function (s, t) { return t > .17 && t < .25 ? 0x1a1416 : t < .17 ? 0xffffff : t > .82 && t < .88 ? 0x1a1416 : Math.floor((t + s * .5) * 14) % 3 === 0 ? 0xf2a81a : 0xffdf4a; } },
    perroquet: { l: .64, w: .095, h: .155, f: 0xff5a9a, col: function (s, t, q) { return t < .1 ? 0xffb43a : s < .22 ? 0xffe14d : t > .1 && t < .16 ? 0xff5a9a : (Math.floor(t * 18) + Math.floor(s * 9)) % 2 ? 0x18b8a8 : 0x2a9ad8; } },
    sardine: { l: .42, w: .04, h: .062, f: 0x8aa6b8, col: function (s) { return s > .68 ? 0x2a5876 : s > .56 ? 0x58b0c8 : 0xe2ecf2; } },
    barbier: { l: .4, w: .055, h: .095, f: 0xb45aff, col: function (s, t) { return t < .45 ? 0xb45aff : t < .5 ? 0xff7ab0 : 0xffd23a; } }
  };
  function poisson(b, sorte, x, y, z, cap, e, detail) {
    var E = ESPECES[sorte], L = E.l * e, ph = has(x * 9, z * 7) * TAU, ca = cos(cap), sa = sin(cap), nt = detail ? 30 : 15, ns = detail ? 20 : 9;
    b.dans(x, y, z, 0, cap, 0, 0, function () {
      b.o = function (a) { var t = borne((a[2] + L * .5) / L, 0, 1.4), A = L * .13 * t * t; return [ca * A, 0, -sa * A, ph - t * 2.4]; };
      fuseau(b, 'petit', L, E.w * e, E.h * e, E.col, nt, ns, { ventre: .95 });
      var H = E.h * e, f = E.f, d = E.dos || f, n = detail ? 7 : 4, F = function (p, c) { b.nappe('petit', p.length - 1, 1, function (u, v) { var q = p[Math.round(u * (p.length - 1))]; return [0, v ? q[1] : q[0], (v ? q[3] : q[2]) * L]; }, c); };
      b.nappe('petit', detail ? 10 : 6, detail ? 3 : 2, function (u, v) { var q = u * 2 - 1; return [0, q * H * mel(.16, 1.02, pow(v, .8)), (.4 + v * (.17 + .15 * pow(abs(q), 1.6))) * L]; }, function (u, v) { return detail && Math.floor(u * 10) % 2 ? new K.Couleur(f).multiplyScalar(.82).getHex() : f; });   // la queue en éventail
      var dor = []; for (var i = 0; i <= n; i++) { var t = i / n, z0 = mel(-.2, .3, t); dor.push([H * .82 * PROFIL(z0 + .5), H * (.98 + .52 * sin(PI * pow(t, .7))), z0, z0 + .06]); } F(dor, d); var ana = []; for (i = 0; i <= 3; i++) { t = i / 3; z0 = mel(.06, .3, t); ana.push([-H * .72 * PROFIL(z0 + .5), -H * (.85 + .42 * sin(PI * t)), z0, z0 + .07]); } F(ana, d);
      b.miroir(function (s) { b.nappe('petit', 2, 1, function (u, v) { return [s * (E.w * e * .85 + u * H * .55), -H * .1 - u * H * .3, (mel(-.12, .02, v) + u * .13) * L]; }, f); b.boule('petit', E.w * e * .16, H * .17, H * .17, s * E.w * e * .6, H * .14, -L * .355, 0xffffff, 6); b.boule('petit', E.w * e * .14, H * .1, H * .1, s * E.w * e * .72, H * .14, -L * .36, 0x101014, 6); });
      b.o = null;
    });
  }
  // un anneau de poissons qui tourne : renvoie des géométries pretes à partager
  function banc(k, n, r, sorte, e, sens) {
    pret(k); var b = new Tas(); for (var i = 0; i < n; i++) { var a = i / n * TAU + (i % 3) * .2, rr = r * (1 - (i % 3) * .17), y = ((i * 37) % 7 - 3) * .15, dx = sin(a) * sens, dz = -cos(a) * sens; poisson(b, sorte, cos(a) * rr, y, sin(a) * rr, Math.atan2(-dx, -dz) + (has(i, 3) - .5) * .3, e * (.82 + has(i, 5) * .36)); } return b.geos();
  }
  function seul(k, sorte, e) { pret(k); var b = new Tas(); poisson(b, sorte, 0, 0, 0, 0, e, true); return b.fin(); }

  function tortue(k, taille) {
    pret(k); var b = new Tas(), g = new K.Group(), r = new K.Group(), P = 0x7a9a5a, P2 = 0x4a6a3e; r.scale.setScalar(taille); g.add(r);
    var ecaille = function (u, v, p) { var X = p[0] * 5.4, Z = p[2] * 4.6, a = 9, c = 9, i, j; for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) { var gx = Math.floor(X) + i, gz = Math.floor(Z) + j, ox = gx + .5 + (gz % 2 ? .3 : -.2), D = hyp(X - ox, Z - gz - .5); if (D < a) { c = a; a = D; } else if (D < c) c = D; } return c - a < .17 ? 0xd9c98a : a < .22 ? 0x8a5a2a : 0x5f4322; };
    b.nappe('peau', 34, 56, function (u, v) { var a = v * TAU, q = sin(u * PI / 2); return [cos(a) * .52 * q, .08 + cos(u * PI / 2) * .38 + (u > .9 ? -.02 : 0), sin(a) * .64 * q * (sin(a) > 0 ? 1.08 : 1)]; }, ecaille, { auto: true, fermeV: true, fondu: true }); b.tore('peau', .5, .045, 0, .09, 0, 0xc4b070, PI / 2, 0, 0, 26, 6); b.nappe('peau', 6, 18, function (u, v) { var a = v * TAU; return [cos(a) * .5 * u, .08 - cos(u * PI / 2) * .12, sin(a) * .62 * u]; }, function (u, v) { return Math.floor(v * 10) % 2 ? 0xe8dcae : 0xd8c88e; }, { fermeV: true });
    var tete = function (u, v, p) { return has(Math.floor(u * 9), Math.floor(v * 10)) > .55 ? P2 : P; }; b.dans(0, .12, -.82, 0, 0, 0, 0, function () { b.nappe('peau', 9, 12, function (u, v) { var a = v * TAU, q = pow(sin(PI * (.04 + u * .8)), .6); return [cos(a) * .15 * q, sin(a) * .14 * q + (1 - u) * .02, -.22 + u * .5]; }, tete, { auto: true, fermeV: true, fondu: true }); b.miroir(function (s) { b.boule('peau', .03, .045, .045, s * .125, .045, -.1, 0x0c0e12, 8); b.boule('peau', .01, .014, .014, s * .15, .062, -.115, 0xffffff, 5); }); b.box('peau', .16, .012, .02, 0, -.045, -.2, 0x3a4a2a); });
    function nag(s, L, l, z) { var q = new Tas(); q.nappe('peau', 9, 6, function (u, v) { var c = pow(u, 1.3) * L * .45, w = l * sin(PI * (.2 + u * .74)); return [s * u * L, -.02 + (v > .5 ? .015 : -.015) * (1 - u), c + (v - .5) * w]; }, function (u, v) { return has(Math.floor(u * 9), Math.floor(v * 6)) > .5 ? P2 : P; }); var o = new K.Group(); o.position.set(s * .38, .07, z); q.fin(o); r.add(o); return o; }
    b.fin(r); var aL = nag(-1, .78, .34, -.4), aR = nag(1, .78, .34, -.4); nag(-1, .36, .22, .42); nag(1, .36, .22, .42); g.userData = { aL: aL, aR: aR, height: taille, r: r }; return g;
  }
  function raie(k) {   // une raie manta : les ailes battent toutes seules (vague), aL et aR restent pour le jeu
    pret(k); var b = new Tas(), g = new K.Group(), D = 0x26344e, D2 = 0x3a4c6c;
    b.o = function (a) { var x = abs(a[0]); return [0, .34 * pow(x / 1.5, 1.5), 0, -x * 1.3 - a[2] * .4]; };
    var f = function (u, v, s) { var x = u * 2 - 1, q = pow(1 - pow(abs(x), 1.5), .8), z0 = -.62 * pow(1 - abs(x), .55) + abs(x) * .22, z1 = .6 * pow(1 - abs(x), 1.4) + abs(x) * .3; return [x * 1.5, s * .13 * q * sin(PI * v) + (1 - abs(x)) * .02, mel(z0, z1, v)]; };
    b.nappe('peau', 40, 18, function (u, v) { return f(u, v, 1); }, function (u, v) { var x = abs(u * 2 - 1); return x > .2 && x < .5 && v > .14 && v < .34 ? 0xdfe8f0 : has(Math.floor(u * 24), Math.floor(v * 10)) > .85 ? D2 : D; }, { inv: true, fondu: true }); b.nappe('peau', 24, 10, function (u, v) { return f(u, v, -1); }, function (u, v) { return abs(u - .5) > .42 ? 0x9aa8b8 : 0xf0f4f6; });
    b.miroir(function (s) { b.nappe('peau', 4, 2, function (u, v) { return [s * (.2 + v * .06 - u * .03), -.02 - u * .07 + v * .05, -.52 - u * .36]; }, D); b.boule('peau', .035, .045, .05, s * .33, .06, -.44, 0x0c0e12, 7); for (var i = 0; i < 5; i++) b.box('peau', .02, .012, .13, s * (.12 + i * .012), -.115, -.26 + i * .08, 0x5a6a7a, 0, s * 1.2, 0, 0); }); b.tube('peau', [[0, .02, .5], [0, .03, 1.1], [0, .0, 1.9]], [.04, .022, .006], D, 6); b.plaque('peau', [[.02, .5], [.16, .66], [.02, .74]], .02, 0, 0, 0, D); b.o = null;
    b.fin(g); var a = new K.Group(), c = new K.Group(); g.add(a, c); g.userData = { aL: a, aR: c }; return g;
  }
  function dauphin(k, plouf) {
    pret(k); var b = new Tas(), g = new K.Group(), r = new K.Group(), D = plouf ? 0x3f9ae0 : 0x5a7f9e, M = plouf ? 0x7cc0f0 : 0x8fadc4, V = 0xf2f6f8; g.rotation.order = 'YXZ'; g.add(r);
    b.dans(0, 0, .05, 0, 0, 0, 0, function () { fuseau(b, 'peau', 2.5, .3, .32, function (s, t) { return s < .3 ? V : s < .48 ? M : D; }, 28, 20, { fondu: true }); });
    b.nappe('peau', 6, 10, function (u, v) { var a = v * TAU, q = mel(.1, .035, u); return [cos(a) * q * 1.15 * (u > .95 ? .2 : 1), -.05 + sin(a) * q * .8 * (u > .95 ? .2 : 1), -1.02 - u * .42]; }, function (u, v) { return v > .5 ? V : D; }, { auto: true, fermeV: true }); b.miroir(function (s) { b.boule('peau', .025, .04, .04, s * .235, .05, -.82, 0x0c0e12, 7); b.boule('peau', .008, .012, .012, s * .256, .066, -.835, 0xffffff, 5); b.tube('peau', [[s * .09, -.065, -1.4], [s * .115, -.07, -1.15], [s * .2, -.03, -.95]], .008, 0x3a4a5a, 4); b.nappe('peau', 5, 3, function (u, v) { return [s * (.22 + u * .42), -.14 - u * .24, mel(-.52 + u * .38, -.2 + u * .22, v)]; }, D); });
    b.nappe('peau', 5, 3, function (u, v) { return [0, .27 + u * .38, mel(-.12 + u * .38, .28 + u * .13, v)]; }, D); if (plouf) { b.tore('mat', .27, .05, 0, .02, -.5, 0xd23b3b, 0, 0, 0, 18, 6); b.nappe('toile', 4, 3, function (u, v) { return [.1 + v * .14, .25 - u * .12, -.44 + u * .4]; }, 0xd23b3b); }
    b.fin(r); var q = new Tas(), t = new K.Group(); t.position.set(0, 0, 1.0); q.miroir(function (s) { q.nappe('peau', 6, 3, function (u, v) { return [s * u * .48, 0, mel(.0 + u * .3, .26 + u * .14 - (u < .1 ? .08 : 0), v)]; }, D); }); q.nappe('peau', 4, 10, function (u, v) { var a = v * TAU, w = mel(.1, .04, u); return [cos(a) * w * .7, sin(a) * w, u * .24 - .1]; }, D, { auto: true, fermeV: true }); q.fin(t); r.add(t); g.userData = { queue: t, height: 1.1, r: r }; return g;
  }
  function meduse(k, i) {
    pret(k); var b = new Tas(), c = [0xff8ad0, 0xa67aff, 0x5cc8ff][i % 3], c2 = [0xffd6f0, 0xe0d0ff, 0xd8f4ff][i % 3], n;
    b.nappe('gelee', 10, 20, function (u, v) { var a = v * TAU, q = sin(u * PI * .56), l = u > .85 ? sin(a * 8) * .02 : 0; return [cos(a) * (.42 * q + l), cos(u * PI * .56) * .4 - .06, sin(a) * (.42 * q + l)]; }, function (u, v) { return Math.floor(v * 20) % 5 === 0 ? c2 : u > .88 ? c2 : c; }, { auto: true, fermeV: true }); b.boule('gelee', .2, .15, .2, 0, .1, 0, c2, 10); for (n = 0; n < 4; n++) b.tore('gelee', .07, .022, cos(n * PI / 2 + .7) * .1, .2, sin(n * PI / 2 + .7) * .1, 0xffffff, PI / 2, 0, 0, 10, 5);
    b.o = function (a) { var y = max(0, -a[1] - .1); return [.13 * y, 0, .1 * y, a[1] * 4 + a[0] * 3]; }; for (n = 0; n < 14; n++) { var a = n / 14 * TAU, L = .9 + has(n, i) * .9, P = [], R = []; for (var j = 0; j <= 7; j++) { P.push([cos(a) * (.39 - j * .012), -.1 - j / 7 * L, sin(a) * (.39 - j * .012)]); R.push(.013 * (1 - j / 9)); } b.tube('gelee', P, R, c2, 4); } for (n = 0; n < 4; n++) b.nappe('gelee', 8, 2, function (u, v) { var a = n / 4 * TAU; return [cos(a) * .1 + (v - .5) * .13 * cos(u * 14 + n), -.02 - u * .95, sin(a) * .1 + (v - .5) * .13 * sin(u * 14 + n)]; }, c); b.o = null;
    return b.fin();
  }
  function crabe(k) {
    pret(k); var b = new Tas(), c = 0xd9472c, c2 = 0xf27a50; b.nappe('peau', 8, 16, function (u, v) { var a = v * TAU, q = sin(u * PI); return [cos(a) * .3 * q, .22 + cos(u * PI) * .11, sin(a) * .21 * q]; }, function (u, v) { return u > .55 ? 0xf6d8b0 : has(Math.floor(u * 8), Math.floor(v * 16)) > .7 ? c2 : c; }, { auto: true, fermeV: true });
    b.miroir(function (s) { b.tube('mat', [[s * .09, .28, -.15], [s * .11, .4, -.19]], .016, c, 5); b.boule('laque', .04, .045, .04, s * .11, .43, -.19, 0x14101c, 7); b.boule('laque', .012, .012, .012, s * .12, .45, -.225, 0xffffff, 4); for (var i = 0; i < 4; i++) { var z = -.08 + i * .075; b.tube('mat', [[s * .24, .2, z], [s * .4, .3, z * 1.5], [s * .54, .01, z * 2.1]], [.026, .02, .008], c, 5); } b.tube('mat', [[s * .22, .2, -.13], [s * .38, .22, -.24], [s * .33, .22, -.36]], [.032, .034, .04], c, 6); b.boule('laque', .075, .06, .11, s * .3, .23, -.43, c2, 8); b.plaque('laque', [[.21, -.5], [.27, -.5], [.25, -.63]], .035, s * .26, 0, 0, c2); b.plaque('laque', [[.2, -.5], [.25, -.5], [.22, -.61]], .03, s * .34, 0, 0, c2); });
    return b.fin();
  }
  // coraux : même liste de sortes que l'ancien (0 branches, 1 éventail, 2 tubes, 3 cerveau, 4 anémone)
  function corail(b, x, y, z, sorte, c, r) {
    var e = .7 + r * .6, g = has(x * 3.1, z * 1.7), clair = new K.Couleur(c).lerp(new K.Couleur(0xffffff), .45).getHex(), fonce = new K.Couleur(c).multiplyScalar(.6).getHex(), i;
    b.dans(x, y, z, 0, g * TAU, 0, e, function () {
      if (sorte === 0) { var br = function (p, d, L, R, n) { var q = [p[0] + d[0] * L, p[1] + d[1] * L, p[2] + d[2] * L]; b.tube('mat', [p, q], [R, R * .72], n > 1 ? c : fonce, 6); if (n < 3) for (var k = 0; k < (n ? 2 : 4); k++) { var a = k * (n ? PI : PI / 2) + g * 6 + n * 1.3, u = .62, l = hyp(d[0] + cos(a) * u, d[1] + .25, d[2] + sin(a) * u); br(q, [(d[0] + cos(a) * u) / l, (d[1] + .25) / l, (d[2] + sin(a) * u) / l], L * .74, R * .7, n + 1); } else b.boule('mat', R * 1.0, R * 1.0, R * 1.0, q[0], q[1], q[2], clair, 5); }; br([0, 0, 0], [0, 1, 0], .34, .1, 0); }
      else if (sorte === 1) { b.nappe('toile', 16, 12, function (u, v) { var a = mel(.25, PI - .25, u), R = (.2 + v * .95) * (1 + sin(u * 40) * .02 * v); return [cos(a) * R * .85, .1 + sin(a) * R, sin(u * 9) * .08 * v]; }, function (u, v) { return (Math.floor(u * 16) + Math.floor(v * 12)) % 5 === 0 ? null : Math.floor(u * 16) % 4 === 0 ? clair : c; }); b.tube('mat', [[0, 0, 0], [0, .35, 0]], [.09, .05], fonce, 6); for (i = 0; i < 5; i++) { var a = mel(.4, PI - .4, i / 4); b.tube('mat', [[0, .2, 0], [cos(a) * .85, .1 + sin(a) * 1.02, 0]], [.035, .012], fonce, 5); } }
      else if (sorte === 2) for (i = 0; i < 6; i++) { var A = i * 1.05, R = i ? .27 : 0, h = .55 + has(i, 4) * .75; b.tour('mat', [[.09, 0], [.1, h * .4], [.13, h * .9], [.16, h], [.12, h - .01], [.08, h - .16]], 10, cos(A) * R, 0, sin(A) * R, function (u) { return u > .72 ? 0x2a1a3a : u > .5 ? clair : c; }, sin(A) * .13, 0, -cos(A) * .13); }
      else if (sorte === 3) { b.nappe('mat', 22, 44, function (u, v) { var a = v * TAU, p = u * PI * .52, q = 1 + sin(a * 5 + sin(p * 9) * 2.2) * .035 + sin(p * 16 + sin(a * 3) * 2) * .035; return [sin(p) * cos(a) * .52 * q, cos(p) * .46 * q, sin(p) * sin(a) * .52 * q]; }, function (u, v) { return sin(v * TAU * 5 + sin(u * PI * .52 * 9) * 2.2) + sin(u * PI * .52 * 16 + sin(v * TAU * 3) * 2) > .3 ? clair : c; }, { auto: true, fermeV: true, fondu: true }); b.dans(.72, .05, .3, 0, 0, 0, 0, function () { for (i = 0; i < 5; i++) { var a = i / 5 * TAU; b.tube('mat', [[0, .02, 0], [cos(a) * .2, 0, sin(a) * .2]], [.05, .012], 0xffa030, 5); } b.boule('mat', .07, .045, .07, 0, .02, 0, 0xffc45a, 7); }); }
      else { b.tour('mat', [[.24, 0], [.2, .1], [.23, .24], [.1, .26]], 14, 0, 0, 0, 0x8a4ac8); b.o = function (a) { var q = max(0, a[1] - .2); return [.16 * q, 0, .12 * q, a[0] * 5 + a[2] * 4]; }; for (i = 0; i < 26; i++) { var t = i / 26, rr = .2 * Math.sqrt(t), aa = i * 2.4, xx = cos(aa) * rr, zz = sin(aa) * rr; b.tube('gelee', [[xx, .22, zz], [xx * 1.7, .44, zz * 1.7], [xx * 2.3, .58, zz * 2.3]], [.032, .028, .03], c, 5); b.boule('gelee', .042, .042, .042, xx * 2.3, .59, zz * 2.3, clair, 5); } b.o = null; }
    });
  }
  function massif(k, liste) { pret(k); var b = new Tas(); liste.forEach(function (q) { corail(b, q[0], q[1], q[2], q[3], q[4], q[5]); }); return b.geos(); }
  function algue(k, n, graine) {
    pret(k); var b = new Tas(), C = [0x2f8a44, 0x3fa85a, 0x267a52]; b.o = function (a) { var y = a[1] / n; return [.55 * y * y, 0, .3 * y * y, -a[1] * .8 + graine]; };
    for (var q = 0; q < 4; q++) { (function (q) { var bx = cos(q * 1.9 + graine) * .3, bz = sin(q * 1.9 + graine) * .3, H = (n * .5 + .4) * (1 - q * .13), P = [], i, X = function (y) { return bx + sin(y / H * 6.4 + q) * .1; }, Z = function (y) { return bz + cos(y / H * 5.6 + q) * .08; }; for (i = 0; i <= 10; i++) P.push([X(i / 10 * H), i / 10 * H, Z(i / 10 * H)]); b.tube('peau', P, .028, 0x5a7a30, 5);
      for (i = 1; i < H * 5; i++) (function (y, a, c) { b.nappe('peau', 5, 2, function (u, v) { var w = sin(PI * (.08 + u * .9)) * .1, R = u * .62; return [X(y) + cos(a) * R - sin(a) * (v - .5) * w * 2, y + u * .42 - u * u * .16 + sin(u * 9 + i) * .03, Z(y) + sin(a) * R + cos(a) * (v - .5) * w * 2]; }, c); b.boule('peau', .035, .045, .035, X(y) + cos(a) * .06, y + .03, Z(y) + sin(a) * .06, 0xb8b050, 5); })(i / 5, i * 2.2 + q, C[(i + q) % 3]); })(q); }
    b.o = null; return b.geos();
  }

  // =====================================================================================
  //  5. LES VOITURES ET L'AVION
  // =====================================================================================
  var GEO = {};
  function partage(cle, f) { return GEO[cle] || (GEO[cle] = f()); }
  // roue : pneu sculpté, jante à branches, disque de frein. L'axe est x.
  function roue(r, l, cj, type, parent) {
    maille(parent || (parent = new K.Group()), partage('roue' + [r, l, cj, type].join('/'), function () {
      var b = new Tas(), h = l / 2, i, G = r * .66; b.dans(0, 0, 0, 0, 0, PI / 2, 0, function () {
        b.tour('mat', [[G, -h * .8], [r * .84, -h], [r * .95, -h * .88], [r, -h * .66], [r, h * .66], [r * .95, h * .88], [r * .84, h], [G, h * .8]], 28, 0, 0, 0, function (u, v) { return u > .4 && u < .6 && Math.floor(v * 28) % 2 ? 0x0c0c0f : 0x1b1c20; });
        var n = type === 'terrain' ? 18 : 0; for (i = 0; i < n; i++) { var a = i / n * TAU; [-1, 1].forEach(function (s) { b.box('mat', type === 'terrain' ? .06 : .02, h * .84, r * (type === 'terrain' ? .13 : .07), cos(a) * r, s * h * .45, sin(a) * r, 0x222328, 0, -a, s * 0, 0); }); }
        [-1, 1].forEach(function (s) { b.tore('chrome', G * .96, r * .045, 0, s * h * .82, 0, cj, PI / 2, 0, 0, 24, 6); b.cyl('chrome', G * .24, G * .24, .05, 0, s * h * .78, 0, CHROME, 0, 0, 0, 12); b.cyl('laque', G * .15, G * .15, .06, 0, s * h * .8, 0, type === 'terrain' ? OR : 0xd41e2a, 0, 0, 0, 10); var N = type === 'terrain' ? 6 : 5; for (var j = 0; j < N; j++) { var a = j / N * TAU; if (type === 'terrain') b.box('chrome', G * .72, .05, G * .3, cos(a) * G * .56, s * h * .68, sin(a) * G * .56, cj, 0, -a, 0); else [-.12, .12].forEach(function (q) { b.box('chrome', G * .8, .045, G * .13, cos(a + q) * G * .57, s * h * .7, sin(a + q) * G * .57, cj, 0, -a - q * 1.7, 0); }); b.cyl('mat', .018, .018, .07, cos(a + .6) * G * .16, s * h * .8, sin(a + .6) * G * .16, 0x3a3f48, 0, 0, 0, 6); } });
        b.cyl('chrome', G * .72, G * .72, h * .5, 0, 0, 0, 0x7a828c, 0, 0, 0, 20); b.cyl('mat', G * .94, G * .94, h * .9, 0, 0, 0, 0x26282e, 0, 0, 0, 20);
      }); return b.geos();
    })); return parent;
  }
  // une aile galbée au-dessus d'une roue
  function aile(b, x, y, z, r, l, c, a0, a1, s) { b.dans(x, y, z, 0, 0, 0, 0, function () { b.nappe('laque', 16, 7, function (u, v) { var a = mel(a0, a1, u), e = pow(sin(PI * mel(.12, .5, v)), .5), R = r * mel(.9, 1, e) + (1 - v) * -.0; return [s * mel(l * .55, -l * .5, v), sin(a) * R + (v > .6 ? .0 : 0), -cos(a) * R]; }, c, { auto: true }); b.nappe('mat', 12, 1, function (u, v) { var a = mel(a0, a1, u), R = r * mel(.86, .94, v); return [s * l * .54, sin(a) * R, -cos(a) * R]; }, NOIR); }); }
  function coupe(q) { var X = sin((q - .5) * PI); return [X, pow(max(0, 1 - pow(abs(X), 3.6)), 1 / 2.6)]; }   // section d'un capot : plate au milieu, arrondie aux bords
  function bolide(k, v) {
    pret(k); var b = new Tas(), g = new K.Group(), c = v[6], c2 = v[7], ail = v[8], neon = v[9], f = new K.Couleur(c).multiplyScalar(.5).getHex(), i, roues = [];
    // carrosserie : une peau galbée du museau à la poupe, ouverte sur l'habitacle
    var H = courbe([[0, .5], [.06, .62], [.2, .74], [.36, .92], [.44, .97], [.68, 1.0], [.8, .98], [.93, .9], [1, .78]]), L = courbe([[0, .62], [.05, .82], [.2, .84], [.4, .82], [.6, .84], [.85, .88], [1, .8]]);
    b.nappe('laque', 44, 40, function (u, q) { var c4 = coupe(q), s = c4[0], h = H(u), yb = .3 + (u < .06 ? .06 : 0) + (u > .94 ? .1 : 0), y = yb + (h - yb) * c4[1]; return [s * L(u), y, mel(-2.2, 2.18, u)]; },
      function (u, q, p) { var z = p[2], x = abs(p[0]); if (z > -.62 && z < .78 && x < .66 && p[1] > .72) return null; if (p[1] < .4) return NOIR; if (abs(q - .5) < .072 && p[1] > .5) return c2; if (z > -.1 && z < .7 && x > .76 && p[1] > .5 && p[1] < .66) return f; return c; }, { auto: true });
    // museau : prise d'air, lame, phares ; poupe : diffuseur, feux, pots
    b.box('mat', 1.0, .15, .1, 0, .44, -2.19, 0x0c0d10); for (i = 0; i < 7; i++) b.box('chrome', .02, .14, .04, -.42 + i * .14, .44, -2.235, 0x9aa2ac, 0, 0, 0, 0); b.box('mat', 1.86, .045, .42, 0, .27, -2.14, NOIR); b.box('laque', 1.6, .03, .1, 0, .3, -2.34, c2);
    b.miroir(function (s) {
      b.boule('chrome', .2, .085, .16, s * .55, .635, -1.99, CHROME, 12); b.boule('lueur', .085, .055, .06, s * .6, .645, -2.1, 0xfff6d0, 8); b.boule('lueur', .06, .045, .05, s * .45, .625, -2.12, 0xfff6d0, 8); b.nappe('verre', 6, 8, function (u, q) { return [s * (.55 + cos(q * TAU) * .24 * sin(u * PI / 2)), .64 + sin(q * TAU) * .1 * sin(u * PI / 2) + cos(u * PI / 2) * .04, -2.02 - cos(u * PI / 2) * .16]; }, 0xd8f0ff);
      b.box('mat', .26, .13, .1, s * .72, .42, -2.13, 0x0c0d10); b.box('lueur', .46, .07, .05, s * .52, .74, 2.155, 0xff2a22); b.box('mat', .52, .13, .05, s * .52, .74, 2.14, NOIR); b.cyl('chrome', .1, .1, .2, s * .36, .4, 2.2, CHROME, PI / 2, 0, 0, 14); b.cyl('mat', .078, .078, .205, s * .36, .4, 2.203, 0x08080a, PI / 2, 0, 0, 12); for (var q = 0; q < 3; q++) b.box('mat', .03, .2, .4, s * (.12 + q * .24), .33, 2.05, NOIR, -.3);
      b.box('laque', .12, .12, 1.72, s * .9, .3, .02, f, 0, 0, 0, .04); b.box('mat', .1, .24, .46, s * .815, .66, .92, 0x0c0d10, 0, s * -.18, 0); for (q = 0; q < 3; q++) b.box('laque', .11, .02, .42, s * .83, .6 + q * .07, .92, c, 0, s * -.18, 0, 0);
      b.tube('mat', [[s * .8, .96, -.52], [s * .96, 1.08, -.5]], .022, NOIR, 5); b.boule('laque', .11, .075, .07, s * 1.02, 1.1, -.5, c, 9); b.box('chrome', .15, .09, .01, s * 1.02, 1.1, -.44, CHROME, 0, 0, 0, 0); b.box('chrome', .015, .03, .18, s * .845, .82, .18, CHROME); b.box('mat', .008, .3, .012, s * .842, .62, -.5, 0x101014, 0, 0, 0, 0); b.box('mat', .008, .3, .012, s * .845, .62, .56, 0x101014, 0, 0, 0, 0);
      siege(b, s * .36, .5, .2, CUIR, c, .92); b.tore('chrome', .17, .032, s * .36, 1.12, .72, CHROME, 0, 0, 0, 14, 7, PI); b.nappe('laque', 8, 8, function (u, q) { var a = q * PI; return [s * .36 - cos(a) * .2 * (1 - u * .6), .95 + sin(a) * .19 * (1 - u), .74 + u * .8]; }, c);
      aile(b, s * .93, .42, -1.32, .535, .5, c, .12, PI - .02, s); aile(b, s * .95, .42, 1.36, .56, .54, c, .06, PI - .1, s);
    });
    // habitacle : fond, tableau de bord, console, volant
    b.box('mat', 1.36, .06, 1.4, 0, .46, .08, 0x1c1d22); b.miroir(function (s) { b.box('mat', .05, .42, 1.4, s * .69, .72, .08, 0x26272e); b.box('mat', .06, .05, 1.36, s * .7, .955, .08, CUIR); }); b.box('mat', 1.36, .5, .06, 0, .7, .78, 0x26272e); b.box('mat', 1.36, .24, .24, 0, .88, -.52, 0x1a1b20, 0, 0, 0, .08); b.box('mat', .2, .18, .9, 0, .58, .12, 0x26272e); b.tube('chrome', [[0, .66, -.04], [0, .82, -.02]], .016, CHROME, 5); b.boule('laque', .035, .035, .035, 0, .84, -.02, c, 7); [-.47, -.28].forEach(function (x) { b.cyl('lueur', .06, .06, .02, x, .95, -.4, 0x7fe0ff, PI / 2 - .4, 0, 0, 12); b.tore('chrome', .065, .012, x, .952, -.395, CHROME, -.4, 0, 0, 14, 5); }); b.box('lueur', .26, .1, .02, .08, .92, -.395, 0x59b0ff, -.3, 0, 0, 0); volant(b, -.38, 1.0, -.27, .16, NOIR, -.5);
    pareBrise(b, .72, .36, .93, -.66, .34, .16, 0x22242c); for (i = 0; i < 5; i++) b.box('mat', .7, .02, .05, 0, .985 - i * .012, 1.12 + i * .13, NOIR, -.1, 0, 0, 0); b.cyl('chrome', .05, .05, .02, 0, .73, -1.6, OR, .14, 0, 0, 12);
    if (ail) { var h = ail > 1 ? 1.42 : 1.2; b.miroir(function (s) { b.plaque('mat', [[.85, 1.78], [.85, 1.98], [h, 2.1], [h, 1.86]], .04, s * .55, 0, 0, NOIR); b.plaque('laque', [[h - .12, 1.68], [h - .12, 2.2], [h + .1, 2.22], [h + .08, 1.74]], .03, s * .98, 0, 0, c2); }); b.nappe('laque', 12, 10, function (u, q) { var a = q * TAU; return [(u * 2 - 1) * .97, h + sin(a) * .028 + cos(a) * -.05, 1.95 + cos(a) * .24]; }, function (u) { return abs(u - .5) < .1 ? c2 : ail > 1 ? c2 : c; }, { auto: true, fermeV: true }); }
    if (neon) { b.miroir(function (s) { b.tube('lueur', [[s * .8, .22, -1.0], [s * .8, .22, 1.0]], .025, neon, 6); }); b.tube('lueur', [[-.6, .22, -1.9], [.6, .22, -1.9]], .025, neon, 6); b.tube('lueur', [[-.6, .22, 1.95], [.6, .22, 1.95]], .025, neon, 6); }
    b.fin(g);
    [[-.96, -1.32], [.96, -1.32], [-.96, 1.36], [.96, 1.36]].forEach(function (p) { var r = new K.Group(); r.rotation.order = 'YXZ'; r.position.set(p[0], .42, p[1]); roue(.42, .38, c2 === 0x17171f || c2 === 0xffffff ? 0xd6dce4 : c2, 'sport', r); g.add(r); roues.push(r); });
    g.userData = { wheels: roues, mcPhares: [.6, .645, -2.17, .52, .74, 2.19] }; return g;
  }
  function ressort(b, x0, y0, z0, x1, y1, z1, r, c) { var P = [], n = 44; for (var i = 0; i <= n; i++) { var t = i / n, a = t * TAU * 5.5; P.push([mel(x0, x1, t) + cos(a) * r, mel(y0, y1, t), mel(z0, z1, t) + sin(a) * r]); } b.tube('laque', P, .018, c, 4); b.tube('chrome', [[x0, y0, z0], [x1, y1, z1]], .03, CHROME, 6); }
  function habillerBuggy(m, c) {   // mêmes roues, même siège : on change seulement ce qu'on voit
    var w = m.userData.wheels, b = new Tas(), i, f = new K.Couleur(c).multiplyScalar(.55).getHex(); vider(m, w);
    // châssis tubulaire et planchers
    b.miroir(function (s) { b.tube('metal', [[s * .5, .42, -1.45], [s * .62, .42, -.7], [s * .66, .42, .7], [s * .5, .46, 1.5]], .045, 0x2a2d34, 7); b.tube('metal', [[s * .74, .8, -.62], [s * .72, 1.86, -.3], [s * .72, 1.9, .5], [s * .62, 1.0, 1.42]], .042, 0x8a929c, 8); b.tube('metal', [[s * .72, 1.9, .5], [s * .74, .8, .62]], .042, 0x8a929c, 8); b.tube('metal', [[s * .74, .84, -.6], [s * .72, 1.35, .56]], .03, 0x8a929c, 7); });
    [[1.86, -.3], [1.9, .5]].forEach(function (q) { b.tube('metal', [[-.72, q[0], q[1]], [.72, q[0], q[1]]], .042, 0x8a929c, 8); }); b.tube('metal', [[-.72, 1.86, -.3], [.72, 1.9, .5]], .03, 0x8a929c, 7); b.box('metal', 1.3, .06, 2.7, 0, .42, 0, 0x3a3f48);
    // capot et flancs
    b.nappe('laque', 14, 40, function (u, q) { var c4 = coupe(q), s = c4[0]; return [s * mel(.5, .74, doux(0, .8, u)), .55 + c4[1] * mel(.24, .58, doux(0, 1, u)), mel(-1.5, -.5, u)]; }, function (u, q) { var x = abs(q - .5); return x > .05 && x < .12 ? BLANC : c; }, { auto: true });
    b.miroir(function (s) { b.nappe('laque', 10, 5, function (u, q) { return [s * (.74 + sin(q * PI) * .05), mel(.5, .92 - u * .06 + sin(u * PI) * -.1, q), mel(-.55, 1.1, u)]; }, function (u, q) { return q > .4 && q < .6 ? BLANC : c; }, { inv: s < 0 }); });
    b.nappe('laque', 8, 12, function (u, q) { var a = q * PI, x = -cos(a), s = pow(abs(x), .55) * (x < 0 ? -1 : 1); return [s * mel(.7, .55, u), .56 + pow(sin(a), .5) * mel(.42, .3, u), mel(.85, 1.42, u)]; }, c, { auto: true });
    b.box('mat', .5, .13, .42, 0, 1.13, -.86, NOIR, .14); for (i = 0; i < 4; i++) b.box('chrome', .42, .02, .04, 0, 1.2, -1.0 + i * .1, CHROME, .14, 0, 0, 0);
    b.box('mat', .56, .22, .06, 0, .68, -1.49, 0x0c0d10); for (i = 0; i < 6; i++) b.box('chrome', .025, .2, .03, -.22 + i * .088, .68, -1.52, CHROME, 0, 0, 0, 0);
    // pare-chocs, treuil, phares, feux, rampe
    b.tube('metal', [[-.82, .5, -1.5], [-.6, .5, -1.68], [.6, .5, -1.68], [.82, .5, -1.5]], .055, 0x8a929c, 8); b.tube('metal', [[-.42, .5, -1.68], [-.38, .92, -1.6], [.38, .92, -1.6], [.42, .5, -1.68]], .035, 0x8a929c, 7); b.cyl('metal', .08, .08, .4, 0, .52, -1.6, 0x3a3f48, 0, 0, PI / 2, 12); b.tube('metal', [[-.8, .52, 1.52], [-.55, .52, 1.66], [.55, .52, 1.66], [.8, .52, 1.52]], .05, 0x8a929c, 8);
    b.miroir(function (s) { b.cyl('chrome', .15, .13, .14, s * .5, .82, -1.44, CHROME, PI / 2, 0, 0, 16); b.cyl('lueur', .115, .115, .02, s * .5, .82, -1.52, 0xfff6d0, PI / 2, 0, 0, 14); b.tore('chrome', .14, .018, s * .5, .82, -1.52, CHROME, 0, 0, 0, 16, 5); b.box('lueur', .2, .09, .04, s * .5, .78, 1.45, 0xff2a22); b.box('mat', .25, .14, .04, s * .5, .78, 1.435, NOIR); siege(b, s * .36, .52, .2, CUIR, f, .95); b.cyl('chrome', .065, .065, .5, s * .4, .5, 1.62, CHROME, PI / 2 - .2, 0, 0, 12); b.cyl('mat', .05, .05, .51, s * .4, .5, 1.622, 0x08080a, PI / 2 - .2, 0, 0, 10); });
    b.box('mat', 1.0, .1, .1, 0, 1.97, -.3, NOIR); for (i = -2; i <= 2; i++) { b.cyl('chrome', .085, .07, .1, i * .22, 2.0, -.36, CHROME, PI / 2, 0, 0, 12); b.cyl('lueur', .068, .068, .02, i * .22, 2.0, -.418, 0xfff6d0, PI / 2, 0, 0, 12); }
    // tableau de bord, volant, pare-brise, moteur apparent
    b.box('mat', 1.3, .22, .16, 0, 1.0, -.46, 0x22242a, 0, 0, 0, .05); b.cyl('lueur', .06, .06, .02, -.36, 1.05, -.372, 0x7fe0ff, PI / 2, 0, 0, 12); b.cyl('lueur', .05, .05, .02, -.2, 1.04, -.372, 0xff9a3a, PI / 2, 0, 0, 12); volant(b, -.36, 1.16, -.26, .16, NOIR, -.45); pareBrise(b, .66, .4, 1.08, -.55, .2, .05, 0x2a2d34);
    b.box('metal', .62, .34, .42, 0, 1.02, 1.12, 0x6a727c); b.miroir(function (s) { for (i = 0; i < 4; i++) b.box('metal', .22, .03, .32, s * .32, .94 + i * .06, 1.12, 0xaab2bc, 0, 0, s * .4, 0); }); b.tour('chrome', [[.14, 0], [.16, .06], [.16, .14], [.05, .18], [0, .18]], 14, 0, 1.2, 1.12, CHROME); b.tube('laque', [[.18, 1.2, 1.0], [.3, 1.3, 1.1], [.28, 1.05, 1.36]], .025, 0xd41e2a, 6);
    // suspensions, garde-boue, bavettes
    w.forEach(function (r) { var x = r.position.x, z = r.position.z, s = x < 0 ? -1 : 1; ressort(b, s * .62, 1.02, z, s * .84, .5, z, .065, 0xffc93a); b.tube('metal', [[s * .55, .48, z - .22], [s * .84, .44, z], [s * .55, .48, z + .22]], .032, 0x5a616c, 6); b.nappe('laque', 10, 5, function (u, q) { var a = mel(.5, PI - .35, u); return [s * mel(.8, 1.2, q), .44 + sin(a) * (.56 - (q > .7 ? .03 : 0)), z - cos(a) * .58]; }, function (u, q) { return q > .8 ? f : c; }, { inv: s < 0 }); });
    // roue de secours, jerrican, antenne et fanion
    b.dans(0, 1.3, 1.52, 0, PI / 2, .18, 0, function () { b.tour('mat', [[.2, -.1], [.32, -.1], [.36, -.04], [.36, .04], [.32, .1], [.2, .1]], 20, 0, 0, 0, 0x1b1c20, 0, 0, PI / 2); b.cyl('chrome', .2, .2, .16, 0, 0, 0, 0xd6dce4, 0, 0, PI / 2, 14); }); b.box('laque', .16, .36, .3, -.58, 1.14, 1.05, 0xd23b3b, 0, 0, 0, .03); b.tube('mat', [[.62, 1.0, 1.4], [.66, 2.7, 1.55]], .012, NOIR, 4); drapeau(b, .66, 2.68, 1.55, .5, .26, function (u) { return u < .5 ? 0xffd34d : 0xff7a1a; });
    b.fin(m); w.forEach(function (r) { while (r.children.length) r.remove(r.children[0]); roue(r === w[0] || 1 ? .44 : .44, .38, 0xd6dce4, 'terrain', r); }); m.userData.mcPhares = [.5, .82, -1.5, .5, .78, 1.49]; return m;
  }
  var MAT_SANS_OMBRE = { verre: 1, lueur: 1, petit: 1, gelee: 1 };
  function vider(m, garder) { m.children.slice().forEach(function (o) { if (garder.indexOf(o) < 0) m.remove(o); }); }
  function habillerJeep(m) {   // la tourelle et son canon ne changent pas (ce sont des armes) : châssis, carrosserie, roues
    var D = m.userData, w = D.wheels, b = new Tas(), i, V = 0x7d8a54, V2 = 0x5f6c40, G = 0x2a2d34, garde = w.concat([D.turret, D.lamp]); vider(m, garde);
    b.miroir(function (s) { b.box('metal', .12, .16, 3.5, s * .5, .5, 0, G); b.box('metal', .06, .5, 2.9, s * .92, .95, .05, V, 0, 0, 0, .02); b.box('metal', .3, .06, 1.2, s * .98, .62, 0, G); });
    b.box('metal', 1.8, .07, 3.0, 0, .68, .05, V2); b.box('metal', 1.84, .52, .08, 0, .95, 1.52, V);
    b.nappe('metal', 12, 24, function (u, q) { var c4 = coupe(q), s = c4[0]; return [s * mel(.8, .92, u), .7 + pow(c4[1], .7) * mel(.62, .76, u), mel(-1.58, -.42, u)]; }, V, { auto: true }); b.box('metal', 1.5, .5, .06, 0, 1.0, -1.58, V);
    for (i = 0; i < 7; i++) b.box('mat', .085, .36, .05, -.42 + i * .14, 1.0, -1.605, 0x101114); b.miroir(function (s) { for (i = 0; i < 3; i++) b.box('mat', .3, .025, .05, s * .42, 1.475, -1.15 + i * .14, G); b.cyl('chrome', .15, .14, .1, s * .64, 1.08, -1.6, CHROME, PI / 2, 0, 0, 18); b.cyl('lueur', .12, .12, .02, s * .64, 1.08, -1.66, 0xfff6d0, PI / 2, 0, 0, 16); b.box('metal', .06, .1, .1, s * .4, 1.45, -1.52, G); b.box('lueur', .16, .1, .04, s * .72, 1.0, 1.575, 0xff2a22); b.box('metal', .1, .5, .08, s * .62, .88, -1.76, G); });
    b.box('metal', 1.95, .2, .16, 0, .6, -1.72, G); b.cyl('metal', .1, .1, .5, 0, .78, -1.74, 0x5a616c, 0, 0, PI / 2, 14); b.box('metal', 1.8, .16, .12, 0, .6, 1.62, G);
    b.miroir(function (s) { b.tore('metal', .07, .02, s * .8, .62, -1.83, 0x8a929c, 0, 0, 0, 12, 5); b.tube('metal', [[s * .86, 1.3, .45], [s * .86, 2.2, .5], [s * .86, 2.2, 1.45], [s * .86, 1.3, 1.52]], .04, G, 8); b.tube('metal', [[s * .84, 1.44, -.42], [s * .82, 2.06, -.3]], .035, G, 7); siege(b, s * .42, 1.2, .05, 0x3a3f2e, 0x4a5038, .85); b.box('metal', .3, .46, .18, s * .66, 1.24, 1.64, 0x54603a, 0, 0, 0, .04); b.box('mat', .32, .04, .19, s * .66, 1.24, 1.64, G); b.plat('metal', s > 0 ? [[.955, .82, -.52], [.955, .82, -.12], [.955, 1.12, -.32]].reverse() : [[-.955, .82, -.52], [-.955, .82, -.12], [-.955, 1.12, -.32]], 0xffc93a); });
    b.tube('metal', [[-.86, 2.2, .5], [.86, 2.2, .5]], .04, G, 8); b.tube('metal', [[-.82, 2.06, -.3], [.82, 2.06, -.3]], .035, G, 7); b.tube('metal', [[-.84, 1.44, -.42], [.84, 1.44, -.42]], .035, G, 7); b.nappe('verre', 6, 2, function (u, q) { return [(u * 2 - 1) * .82, 1.46 + q * .58, -.42 + q * .11]; }, 0x9fd4ee);
    b.box('mat', 1.6, .22, .16, 0, 1.36, -.42, 0x22242a); volant(b, -.42, 1.52, -.2, .17, NOIR, -.5); b.box('metal', 1.7, .06, 1.2, 0, 1.27, 1.0, V2); b.miroir(function (s) { b.box('metal', .06, .3, 1.15, s * .9, 1.34, 1.0, V); });
    b.dans(0, 1.22, 1.78, 0, PI / 2, 0, 0, function () { b.tour('mat', [[.24, -.1], [.36, -.1], [.41, -.04], [.41, .04], [.36, .1], [.24, .1]], 22, 0, 0, 0, 0x1b1c20, 0, 0, PI / 2); b.cyl('metal', .24, .24, .16, 0, 0, 0, V2, 0, 0, PI / 2, 16); });
    b.box('metal', .5, .3, .36, -.42, 1.45, .75, 0x54603a, 0, 0, 0, .03); b.cyl('mat', .12, .12, .8, .3, 1.42, .72, 0x9a8a5a, 0, 0, PI / 2, 12); b.tube('mat', [[-.86, 2.2, .6], [-.9, 3.3, .8]], .012, NOIR, 4);
    w.forEach(function (r) { var x = r.position.x, z = r.position.z, s = x < 0 ? -1 : 1; ressort(b, s * .6, 1.0, z, s * .86, .55, z, .07, 0x8a929c); b.nappe('metal', 6, 4, function (u, q) { var a = mel(.35, PI - .35, u); return [s * mel(.78, 1.22, q), min(1.12, .5 + sin(a) * .72), z - cos(a) * .62]; }, V2, { inv: s < 0, dur: true }); });
    b.fin(m); w.forEach(function (r) { while (r.children.length) r.remove(r.children[0]); roue(.48, .42, V2, 'terrain', r); }); D.mcPhares = [.64, 1.08, -1.64, .72, 1.0, 1.6]; return m;
  }
  function habillerAvion(m) {
    var p = m.userData.prop, b = new Tas(), i, R = 0xe02f2f, B = 0x2f6fd8, B2 = 0x1b4a9c; vider(m, [p]); while (p.children.length) p.remove(p.children[0]);
    // fuselage galbé, bandes, moteur en étoile
    b.nappe('laque', 34, 22, function (u, v) { var a = v * TAU, r = courbeF(u), z = mel(-2.0, 3.45, u); return [cos(a) * r * .95, 1.32 + sin(a) * r + u * u * .24, z]; }, function (u, v) { return u < .06 ? 0xffc93a : u < .13 ? R : (sin(v * TAU) < -.35) ? B : abs(sin(v * TAU) - .06) < .13 ? R : u > .84 ? B : BLANC; }, { auto: true, fermeV: true });
    b.tore('chrome', .5, .06, 0, 1.32, -2.02, CHROME, 0, 0, 0, 26, 8); b.cyl('mat', .46, .46, .1, 0, 1.32, -1.98, 0x14151a, PI / 2, 0, 0, 20); for (i = 0; i < 7; i++) { var a = i / 7 * TAU; b.dans(cos(a) * .27, 1.32 + sin(a) * .27, -2.05, 0, 0, a - PI / 2, 0, function () { b.cyl('metal', .075, .085, .24, 0, 0, 0, 0x6a727c, 0, 0, 0, 10); for (var j = 0; j < 4; j++) b.cyl('metal', .1, .1, .014, 0, -.08 + j * .05, 0, 0x9aa2ac, 0, 0, 0, 10); }); } b.cyl('metal', .13, .15, .22, 0, 1.32, -2.1, 0x5a616c, PI / 2, 0, 0, 12); b.miroir(function (s) { b.tube('chrome', [[s * .44, 1.02, -1.7], [s * .58, .96, -1.3], [s * .6, .97, -.8]], .045, CHROME, 7); });
    // verrière, siège, tableau de bord
    b.nappe('verre', 12, 14, function (u, v) { var a = v * PI, r = sin(PI * mel(.06, .96, pow(u, .8))); return [-cos(a) * .4 * pow(r, .6), 1.72 + sin(a) * .5 * pow(r, .7), mel(-1.15, .45, u)]; }, 0x9fd4ee); [.18, .42, .66].forEach(function (u) { var P = []; for (var j = 0; j <= 12; j++) { var a = j / 12 * PI, r = sin(PI * mel(.06, .96, pow(u, .8))); P.push([-cos(a) * .41 * pow(r, .6), 1.72 + sin(a) * .51 * pow(r, .7), mel(-1.15, .45, u)]); } b.tube('chrome', P, .02, CHROME, 5); }); siege(b, 0, 1.4, -.1, CUIR, 0x8a5a34, .8); b.box('mat', .5, .2, .1, 0, 1.76, -.72, 0x1a1b20);
    // ailes profilées, volets, cocardes étoile, feux
    function voilure(ex, y, z0, l0, l1, ep, col, dy) { b.nappe('laque', 26, 12, function (u, v) { var x = u * 2 - 1, a = v * TAU, L = mel(l0, l1, abs(x)) * pow(1 - pow(abs(x), 10), .3), q = cos(a); return [x * ex, y + abs(x) * dy + sin(a) * ep * (q > 0 ? 1 - q * .75 : 1), z0 + q * L / 2 + L * .06]; }, col, { auto: true, fermeV: true }); }
    voilure(3.42, 1.46, -.32, 1.36, 1.0, .1, function (u, v, p) { var x = abs(p[0]); return x > 2.9 ? R : x > 2.75 ? BLANC : p[2] > .13 && x > 1.5 ? B2 : abs(p[2] - .1) < .06 && x > 1.4 ? BLANC : B; }, .12); voilure(1.28, 1.62, 3.05, .78, .55, .05, function (u, v, p) { return abs(p[0]) > 1.05 ? R : p[2] > 3.25 ? B2 : B; }, 0); b.plaque('laque', [[1.55, 2.55], [1.55, 3.5], [2.5, 3.62], [2.55, 3.25], [1.75, 2.75]], .09, 0, 0, 0, B); b.plaque('laque', [[2.2, 3.05], [2.2, 3.6], [2.5, 3.63], [2.56, 3.27]], .1, 0, 0, 0, R);
    b.miroir(function (s) { b.dans(s * 2.1, 1.645, -.42, 0, 0, s * .035, 0, function () { b.cyl('laque', .34, .34, .02, 0, 0, 0, BLANC, 0, 0, 0, 22); for (var j = 0; j < 5; j++) { var a = j / 5 * TAU - PI / 2; b.plat('laque', [[0, .013, 0], [cos(a + .63) * .13, .013, sin(a + .63) * .13], [cos(a) * .3, .013, sin(a) * .3]], R); b.plat('laque', [[0, .013, 0], [cos(a) * .3, .013, sin(a) * .3], [cos(a - .63) * .13, .013, sin(a - .63) * .13]], R); } }); b.boule('lueur', .05, .04, .07, s * 3.42, 1.58, -.4, s > 0 ? 0x35e06a : 0xff3a2a, 7); b.tube('metal', [[s * .45, 1.0, -.2], [s * 1.7, 1.5, -.25]], .035, 0x3a3f48, 7); b.cyl('metal', .045, .045, .7, s * 1.2, 1.38, -1.1, 0x2a2d34, PI / 2, 0, 0, 8); b.box('mat', .012, .02, .9, s * .55, 1.9, 1.2, 0x2a2d34, 0, 0, 0, 0);
      b.tube('metal', [[s * .4, 1.05, -.6], [s * .9, .3, -.6]], .05, 0x5a616c, 7); b.dans(s * .9, .27, -.6, 0, 0, 0, 0, function () { b.tour('mat', [[.14, -.09], [.22, -.09], [.26, -.03], [.26, .03], [.22, .09], [.14, .09]], 20, 0, 0, 0, 0x1b1c20, 0, 0, PI / 2); b.cyl('chrome', .13, .13, .16, 0, 0, 0, CHROME, 0, 0, PI / 2, 12); b.nappe('laque', 12, 10, function (u, v) { var a = v * PI, q = sin(PI * mel(.05, .95, u)); return [-cos(a) * .16 * q, .1 + sin(a) * .26 * q, mel(-.42, .62, u)]; }, R); }); });
    b.tube('metal', [[0, 1.35, 3.0], [0, .72, 3.12]], .035, 0x5a616c, 6); b.cyl('mat', .1, .1, .07, 0, .7, 3.14, 0x1b1c20, 0, 0, PI / 2, 12); b.tube('mat', [[0, 2.1, -.2], [0, 2.52, 3.3]], .008, 0x2a2d34, 3);
    b.fin(m); var q = new Tas(); for (i = 0; i < 3; i++) q.dans(0, 0, 0, 0, 0, i / 3 * TAU, 0, function () { q.nappe('laque', 9, 8, function (u, v) { var a = v * TAU, w = .11 * sin(PI * mel(.18, .93, u)), tw = mel(.9, .3, u); return [cos(a) * w * cos(tw) - sin(a) * .02 * sin(tw), .1 + u * .86, cos(a) * w * sin(tw) + sin(a) * .02]; }, function (u) { return u > .88 ? 0xffd34d : 0x22242a; }, { auto: true, fermeV: true }); }); q.tour('chrome', [[.22, 0], [.2, .14], [.12, .3], [0, .38]], 18, 0, 0, .05, OR, -PI / 2); q.fin(p); return m;
  }
  function courbeF(u) { return CF(u); } var CF = courbe([[0, .5], [.08, .56], [.3, .56], [.55, .44], [.8, .25], [1, .1]]);

  window.MCModeles = {
    REG: { ACTIF: true }, pret: pret, barque: barque, voilier: voilier, course: course, patrouilleur: patrouilleur, galion: galion, requin: requin, banc: banc, poisson: seul, tortue: tortue, raie: raie, dauphin: dauphin, meduse: meduse, crabe: crabe,
    massif: massif, algue: algue, Tas: Tas, maille: function (p, g) { return maille(p, g); }, matieres: function (k) { pret(k); return matieres(); }, bolide: bolide, buggy: function (k, m, c) { pret(k); return habillerBuggy(m, c); }, jeep: function (k, m) { pret(k); return habillerJeep(m); }, avion: function (k, m) { pret(k); return habillerAvion(m); }
  };

  // =====================================================================================
  //  6. DANS LE JEU : on habille les voitures, jeeps et avions déjà posés, et ceux que la boutique fabrique
  // =====================================================================================
  var OC = window.MCOcean, H = window.MCModeles, vus = 0;
  if (window.MCModelesOff) H.REG.ACTIF = false;
  function habiller(v) {
    var m = v.model, u = m && m.userData; if (!u || u.mcHD) return; u.mcHD = 1;
    try {
      if (v.kind === 'gunjeep' && u.wheels && u.turret && u.lamp) habillerJeep(m);
      else if (v.kind === 'plane' && u.prop) habillerAvion(m);
      else if (v.kind === 'tank' && window.MCEngins) window.MCEngins.tank(K, m);
      else if (v.kind === 'heli' && window.MCEngins) window.MCEngins.heli(K, m);
      else if (u.wheels && u.wheels.length === 4 && !u.turret && !u.mcPhares && !u.barrel) habillerBuggy(m, couleurDe(m));
    } catch (e) { console.warn('habiller ' + v.kind, e); }
  }
  // la peinture d'origine : la couleur la plus présente sur l'ancien modèle
  function couleurDe(m) { var n = {}, best = 0x2ecc71, bv = 0; m.children.forEach(function (o) { if (!o.isMesh || !o.material.color || !o.geometry) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); var b = o.geometry.boundingBox, s = o.scale, V = (b.max.x - b.min.x) * s.x * (b.max.y - b.min.y) * s.y * (b.max.z - b.min.z) * s.z, c = o.material.color.getHex(), h = {}; o.material.color.getHSL(h); if (h.s < .3) return; n[c] = (n[c] || 0) + V; if (n[c] > bv) { bv = n[c]; best = c; } }); return best; }
  function boutique(g) {
    var B = g.boutique; if (!B || B.mcHD || !B.F || !B.K) return; B.mcHD = 1;
    var f0 = B.F.bolide, b0 = B.K.buggy; B.F.bolide = function (v) { try { return bolide(K, v); } catch (e) { console.warn('bolide', e); return f0(v); } };
    B.K.buggy = function () { var m = b0.apply(this, arguments); try { habillerBuggy(m, couleurDe(m)); m.userData.mcHD = 1; } catch (e) { console.warn('buggy', e); } return m; };
    if (B.auto && B.auto.bqId) { B.auto.bqId = null; B.changerVoiture(); }
  }
  if (OC && OC.module) OC.module({
    id: 'modeles',
    init: function (O) { pret(O.K); if (H.REG.ACTIF) { boutique(O.game); O.game.vehicles.list.forEach(habiller); } },
    update: function (dt, O) {
      if (MAT) { var n = O.game.night || 0, k = 1 - .72 * n; MAT.laque.reflectivity = .5 * k; MAT.chrome.reflectivity = .62 * k; MAT.verre.reflectivity = .6 * k; }
      var L = O.game.vehicles.list; if (H.REG.ACTIF && L.length !== vus) { vus = L.length; boutique(O.game); L.forEach(habiller); }
    }
  });
})();
