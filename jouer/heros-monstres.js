/* MEGA CHOOPS - monstres, animaux et petits personnages (décembre 2026). Suite de heros-mouvements.js.
   Leurs blocs prennent des bords doux, leurs bras et leurs jambes gagnent un coude et un genou. Couleurs, matières et règles du jeu inchangées. */
(function () {
  'use strict';
  var M = window.MCHeros; if (!M) return;
  var _ = M._, REG = M.REG, tel = _.tel, borne = _.borne, mix = _.mix, vers = _.vers, vd = _.vd, vx = _.vx, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, K, faits = new WeakMap(), plies = new WeakMap(), liste = [], vus = new WeakSet();
  REG.MONSTRES = 1;

  // retrouve les boîtes d'une géométrie (une ou plusieurs boîtes collées) ; rend null si ce n'en est pas
  function lire(g) {
    if (g.userData.mcBx !== undefined) return g.userData.mcBx; var p = g.attributes.position, c = g.attributes.color, r = [], n, i, j; g.userData.mcBx = null; if (!p || p.count > 9000) return null;
    n = p.count % 24 === 0 && g.index && g.index.count === p.count * 1.5 ? 24 : !g.index && p.count % 36 === 0 ? 36 : 0; if (!n) return null;
    function P(k) { return [p.getX(k), p.getY(k), p.getZ(k)]; }
    for (i = 0; i < p.count; i += n) {
      var o = [0, 0, 0], f = n === 24 ? [0, 1, 2, 3] : [0, 1, 2, 4], fc = [0, 0, 0]; for (j = 0; j < n; j++) { var q = P(i + j); o[0] += q[0] / n; o[1] += q[1] / n; o[2] += q[2] / n; }
      if (n === 36) { o = P(i); var lo = P(i), hi = P(i); } var a = P(i + f[0]), b = P(i + f[1]), d = P(i + f[2]), u = [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2, (b[2] - a[2]) / 2], v = [(d[0] - a[0]) / 2, (d[1] - a[1]) / 2, (d[2] - a[2]) / 2];
      if (n === 36) { o = [0, 0, 0]; var cle = {}, m = 0; for (j = 0; j < 36; j++) { var s = P(i + j), k = s.map(function (z) { return Math.round(z * 5e3); }).join(); if (!cle[k]) { cle[k] = 1; m++; o[0] += s[0]; o[1] += s[1]; o[2] += s[2]; } } if (m !== 8) return null; o = [o[0] / 8, o[1] / 8, o[2] / 8]; }
      fc = [a[0] + u[0] + v[0], a[1] + u[1] + v[1], a[2] + u[2] + v[2]]; var w = [fc[0] - o[0], fc[1] - o[1], fc[2] - o[2]], lu = sqrt(vd(u, u)), lv = sqrt(vd(v, v)), lw = sqrt(vd(w, w)); if (min(lu, lv, lw) < 1e-4 || abs(vd(u, v)) > .02 * lu * lv || abs(vd(u, w)) > .02 * lu * lw || abs(vd(v, w)) > .02 * lv * lw) return null;
      for (j = 0; j < n; j++) { var t = P(i + j); t = [t[0] - o[0], t[1] - o[1], t[2] - o[2]]; if (abs(abs(vd(t, u)) / lu / lu - 1) > .03 || abs(abs(vd(t, v)) / lv / lv - 1) > .03 || abs(abs(vd(t, w)) / lw / lw - 1) > .03) return null; }
      r.push({ o: o, a: [u.map(function (z) { return z / lu; }), v.map(function (z) { return z / lv; }), w.map(function (z) { return z / lw; })], d: [lu, lv, lw], c: c ? [c.getX(i), c.getY(i), c.getZ(i)] : null });
    }
    return (g.userData.mcBx = r);
  }
  function coupes(d, e, r) { return !e ? [-d, d] : r > .07 ? [-d, .42 * e - d, e - d, d - e, d - .42 * e, d] : [-d, e - d, d - e, d]; }
  // un œil ou une pupille : une pastille bombée
  function pastille(b, P, N, C, X, nv) { var v = b.d.indexOf(min(b.d[0], b.d[1], b.d[2])), u = (v + 1) % 3, w = (v + 2) % 3, droite = vd(vx(b.a[0], b.a[1]), b.a[2]) > 0, n = 14, s, i, k; for (s = -1; s < 2; s += 2) { var n0 = nv; [[0, 1], [.7, .72], [1, 0]].forEach(function (q) { for (i = 0; i < n; i++) { var t = i / n * Math.PI * 2, p = [0, 0, 0], m = [0, 0, 0]; p[u] = Math.cos(t) * q[0] * b.d[u] * 1.04; p[w] = Math.sin(t) * q[0] * b.d[w] * 1.04; p[v] = s * b.d[v] * (.6 + .7 * q[1]) * (q[1] ? 1 : 0); m[u] = Math.cos(t) * q[0] * .6; m[w] = Math.sin(t) * q[0] * .6; m[v] = s; for (k = 0; k < 3; k++) { P.push(b.o[k] + b.a[0][k] * p[0] + b.a[1][k] * p[1] + b.a[2][k] * p[2]); N.push(b.a[0][k] * m[0] + b.a[1][k] * m[1] + b.a[2][k] * m[2]); } if (C) C.push(b.c[0], b.c[1], b.c[2]); nv++; } }); for (k = 0; k < 2; k++) for (i = 0; i < n; i++) { var A = n0 + k * n + i, B = n0 + k * n + (i + 1) % n, D = A + n, E = B + n; if (s > 0 === droite) X.push(A, D, E, A, E, B); else X.push(A, E, D, A, B, E); } } return nv; }
  function estOeil(b, c) { var d = b.d.slice().sort(function (x, y) { return x - y; }), l = c[0] + c[1] + c[2]; return d[0] < .032 && d[1] > .018 && d[2] < .17 && d[2] / d[1] < 1.75 && d[0] < d[1] * .6 && (l > 2.2 || l < .3 || d[2] < .11) || d[0] < .032 && l < .3 && d[2] < .13 && d[1] > .03 && d[2] / d[1] < 2.3; }
  // des boîtes aux bords doux
  function batir(B, coul, doux_, oeil) {
    var P = [], N = [], C = [], X = [], nv = 0; B.forEach(function (b) {
      if (doux_ && estOeil(b, b.c || oeil || [.5, .5, .5])) { nv = pastille(b, P, N, coul ? C : null, X, nv); return; }
      var d = b.d, r = min(d[0], d[1], d[2]), e = doux_ && r > .016 ? min(r * .72, .17) : 0, ax, s, i, j, droite = vd(vx(b.a[0], b.a[1]), b.a[2]) > 0;
      for (ax = 0; ax < 3; ax++) for (s = -1; s < 2; s += 2) {
        var u = (ax + 1) % 3, v = (ax + 2) % 3, U = coupes(d[u], e, r), V = coupes(d[v], e, r), n0 = nv;
        for (i = 0; i < U.length; i++) for (j = 0; j < V.length; j++) {
          var p = [0, 0, 0], n = [0, 0, 0]; p[ax] = s * d[ax]; p[u] = U[i]; p[v] = V[j]; if (e) { var q = p.map(function (z, k) { return borne(z, e - d[k], d[k] - e); }); n = _.vn([p[0] - q[0], p[1] - q[1], p[2] - q[2]]); p = [q[0] + n[0] * e, q[1] + n[1] * e, q[2] + n[2] * e]; } else n[ax] = s;
          for (var k = 0; k < 3; k++) { P.push(b.o[k] + b.a[0][k] * p[0] + b.a[1][k] * p[1] + b.a[2][k] * p[2]); N.push(b.a[0][k] * n[0] + b.a[1][k] * n[1] + b.a[2][k] * n[2]); } if (coul) { var om = mix(.80, 1.04, borne((p[1] / d[1] + 1) / 2, 0, 1)); C.push(b.c[0] * om, b.c[1] * om, b.c[2] * om); } nv++;
        }
        for (i = 0; i < U.length - 1; i++) for (j = 0; j < V.length - 1; j++) { var L = V.length, A = n0 + i * L + j, Bb = A + L, D = A + 1, E = Bb + 1; if (s > 0 === droite) X.push(A, Bb, E, A, E, D); else X.push(A, E, Bb, A, D, E); }
      }
    });
    var g = new K.Geo(); g.setAttribute('position', new K.Attr(new Float32Array(P), 3)); g.setAttribute('normal', new K.Attr(new Float32Array(N), 3)); if (coul) g.setAttribute('color', new K.Attr(new Float32Array(C), 3)); g.setIndex(new K.Attr(nv > 65535 ? new Uint32Array(X) : new Uint16Array(X), 1)); return g;
  }
  function bon(x) { var m = x.material; return x.isMesh && !x.isInstancedMesh && !x.isSkinnedMesh && m && !Array.isArray(m) && !m.map && !m.alphaMap && !m.transparent && !x.userData.mcAv; }
  function rond(x) { if (x.userData.mcHeros) return; var g = x.geometry; if (faits.has(g)) { var r = faits.get(g); if (r) x.geometry = r; return; } var B = lire(g), n = null; if (B && B.length < 60) { n = batir(B, !!g.attributes.color, true, [x.material.color.r, x.material.color.g, x.material.color.b]); n.userData = Object.assign({}, g.userData); n.userData.mcBx = B; faits.set(n, n); } faits.set(g, n); if (n) x.geometry = n; }
  // coupe un membre en deux à la hauteur y et rend le groupe du bas
  function plier(m, part) {
    var L = m.children.filter(function (x) { return x.isMesh && bon(x) && abs(x.rotation.x) + abs(x.rotation.y) + abs(x.rotation.z) < .001 && lire(x.geometry); }), bas = 9, haut = -9; if (!L.length) return null;
    L.forEach(function (x) { lire(x.geometry).forEach(function (b) { var h = abs(b.a[0][1]) * b.d[0] + abs(b.a[1][1]) * b.d[1] + abs(b.a[2][1]) * b.d[2]; bas = min(bas, x.position.y + b.o[1] - h); haut = max(haut, x.position.y + b.o[1] + h); }); }); if (bas > -.42) return null;
    var y = bas * part, G = new K.Group(); G.position.y = y; G.userData.mcPli = 1;
    L.forEach(function (x) {
      var g = x.geometry, c = plies.get(g), k = y.toFixed(3) + x.position.y.toFixed(3); if (!c) plies.set(g, c = {}); if (!c[k]) {
        var H = [], D = []; lire(g).forEach(function (b) {
          var oy = b.o[1] + x.position.y, v = -1, i; for (i = 0; i < 3; i++) if (abs(b.a[i][1]) > .97) v = i; var h = v < 0 ? 0 : b.d[v];
          if (v >= 0 && oy + h > y + .06 && oy - h < y - .06) { var ep = min(b.d[(v + 1) % 3], b.d[(v + 2) % 3]) * .55, t = oy + h, z = oy - h, a = Object.assign({}, b, { d: b.d.slice(), o: b.o.slice() }), e = Object.assign({}, b, { d: b.d.slice(), o: b.o.slice() }); a.d[v] = (t - (y - ep)) / 2; a.o[1] = (t + y - ep) / 2 - x.position.y; e.d[v] = (y + ep - z) / 2; e.o[1] = (y + ep + z) / 2 - x.position.y; for (i = 1; i < 3; i++) e.d[(v + i) % 3] *= .94; H.push(a); D.push(e); }
          else (oy > y ? H : D).push(b);
        });
        c[k] = [H, D].map(function (l) { if (!l.length) return null; var n = batir(l, !!g.attributes.color, !tel); n.userData.mcBx = l; faits.set(n, n); return n; });
      }
      if (c[k][1]) { var n = new K.Mesh(c[k][1], x.material); n.position.copy(x.position); n.position.y -= y; n.castShadow = x.castShadow; n.receiveShadow = x.receiveShadow; n.renderOrder = x.renderOrder; G.add(n); } if (c[k][0]) x.geometry = c[k][0]; else x.visible = false;
    });
    // ce qui était accroché tout en bas (griffes, outils) suit l'avant-bras
    m.children.slice().forEach(function (x) { if (L.indexOf(x) < 0 && x !== G && x.position.y < y && !x.userData.mcNoeud) { G.add(x); x.position.y -= y; } }); m.add(G); return G;
  }
  var CLES = /head|leg|tete|tail|queue|wing|parts|body|corps/i, NON = /rotor|mast|mcHD|glass|wheel|rig,/;
  function chercher(scene) {
    (function voir(o, n) { if (!o.visible || o.isInstancedMesh || o.isLight || o.isMesh && !o.children.length) return; var u = o.userData; if (u.mcVivant) return; if (o.isGroup && !vus.has(o)) { var k = Object.keys(u).join() + ','; if (CLES.test(k)) { vus.add(o); if (!NON.test(k) && !u.scarfTail && !(M.gens || []).some(function (g) { return g.m === o; })) liste.push({ m: o }); return; } } else if (vus.has(o)) return; if (n > 5) return; for (var i = 0, c = o.children; i < c.length; i++) voir(c[i], n + 1); })(scene, 0);
  }
  function preparer(e) {
    var m = e.m, u = m.userData, p = u.legL ? u : u.parts || {}, S = u.mcPlis; e.p = p; if (S) { e.gG = S.legL; e.gD = S.legR; e.bG = S.armL; e.bD = S.armR; e.pret = true; e.f = [0, 0, 0, 0]; e.a = [0, 0]; return; } if (!u.rig) { if (p.legL && p.legR && p.legL.isObject3D) { e.gG = plier(p.legL, .5); e.gD = plier(p.legR, .5); } if (p.armL && p.armR && p.armL.isObject3D && p.armL !== p.armR) { e.bG = plier(p.armL, .48); e.bD = plier(p.armR, .48); } }
    if (!tel) m.traverse(function (x) { if (bon(x)) rond(x); }); e.pret = true; e.f = [0, 0, 0, 0]; e.a = [0, 0];
  }
  M.adoucir = function (m) { var e = { m: m }; K = _.kit(); preparer(e); return e; };
  function chaine(o, s) { while (o) { if (!o.visible) return false; if (o === s) return true; o = o.parent; } return false; }
  var T = 0, defaire = [];
  M.creatures = function (game, dt) {
    if (!REG.MONSTRES) return; K = _.kit(); T -= dt; if (T <= 0) { T = 1.1; if (M.chercher && M.gens) M.chercher(); chercher(game.scene); } var c = game.camera.matrixWorld.elements, i, neufs = 0, L = tel ? 30 : 60; if (M.repos == null) M.repos = 0;
    for (i = liste.length - 1; i >= 0; i--) {
      var e = liste[i], m = e.m; if (e.non) continue; if (!m.parent) { e.vieux = (e.vieux || 0) + dt; if (e.vieux > 15) { vus.delete(m); liste.splice(i, 1); } continue; } if (!chaine(m, game.scene)) continue; var w = m.matrixWorld.elements, d = Math.hypot(w[12] - c[12], w[13] - c[13], w[14] - c[14]); if (d > L) continue;
      if (!e.pret) { if (neufs >= 1 || d > 12 && M.repos > 0 || M.beteDe && M.beteDe(m) === 2) continue; neufs++; var t0 = performance.now(); try { preparer(e); M.repos = max(M.repos, min(20, (performance.now() - t0) * 1.5)); } catch (x) { e.non = true; console.error('créature', x); continue; } }
      if (d > 34) continue; var p = e.p, kd = Math.max(dt, .004);
      if (e.gG && e.gD) { [[p.legL, e.gG, 0], [p.legR, e.gD, 1]].forEach(function (q) { var r = q[0].rotation.x, v = (r - e.a[q[2]]) / kd; e.a[q[2]] = r; var f = borne(v * .20, 0, 1.15) + .10 + max(0, r) * .35; e.f[q[2]] += (f - e.f[q[2]]) * vers(dt, 16); q[1].rotation.x = -e.f[q[2]]; }); var s = (p.legL.rotation.x - p.legR.rotation.x) * .5; if (p.body && p.body.isObject3D && p.body !== m) { defaire.push(p.body, p.body.rotation.y, p.body.rotation.z); p.body.rotation.y += borne(s * .22, -.2, .2); p.body.rotation.z += borne(s * .10, -.1, .1); } }
      if (e.bG && e.bD) [[p.armL, e.bG, 2], [p.armR, e.bD, 3]].forEach(function (q) { var r = q[0].rotation.x, f = .22 + borne(r * .35 + .1, 0, .9); if (r < -.9 || r > 1.2) f = .25; e.f[q[2]] += (f - e.f[q[2]]) * vers(dt, 12); q[1].rotation.x = e.f[q[2]]; });
    }
  };
  M.creaturesFin = function () { for (var i = 0; i < defaire.length; i += 3) { defaire[i].rotation.y = defaire[i + 1]; defaire[i].rotation.z = defaire[i + 2]; } defaire.length = 0; };
  M.listeCreatures = liste;
})();
