/* MEGA CHOOPS - LE CIEL DÉGAGÉ (31 décembre 2026) : depuis le sol, plus d'énormes îles au-dessus de la tête.
   Les îles volantes (départ, forêt, glace, volcan, étoilée, givre, château, jungle...) ne sont dessinées que lorsqu'on monte vers elles.
   Rien n'est retiré du monde : mêmes blocs, mêmes missions, même sauvegarde, on peut toujours y aller. Moins de dessins aussi, donc plus fluide.
   Comment : une colonne « flotte » si elle est posée au-dessus d'un grand vide. Ses triangles sont rangés à la fin de chaque morceau,
   et on ne dessine que le début. Les objets posés dessus sont cachés le temps de l'image.
   Branché dans jouer/index.html par outils/brancher-corrections.py. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var REG = { VIDE: 9, BAS: 44, GRAND: 600, RAYON: 330, PRES: 115, LOIN: 155 }, bas = Math.floor, hyp = Math.hypot, max = Math.max;
  var G, W, I, K, cols = null, GR = [], morceaux = [], tic = 0, cle = '', decor = [], V, clefs = new Set(), pret = false, C = { groupes: GR, actif: true };

  // colonne -> [hauteur du dessous, groupe]
  function sonder() {
    var parCol = new Map(), F = new Map();
    W.chunks.forEach(function (c) { if (hyp(c.cx * 32 + 16, c.cz * 32 + 16) > REG.RAYON + 24) return; var k = c.cx + ',' + c.cz, L = parCol.get(k); if (!L) parCol.set(k, L = []); L[c.cy] = c; });
    parCol.forEach(function (L, k) {
      if (L.length < 2) return; var q = k.split(','), x0 = q[0] * 32, z0 = q[1] * 32, eau = K.blocs.WATER;
      for (var i = 0; i < 1024; i++) for (var y = 0, vide = 0; y < L.length * 32; y++) { var c = L[y >> 5], b = c ? c.data[((y & 31) << 10) + i] : 0; if (b && b !== eau) { if (vide >= REG.VIDE && y >= REG.BAS) { F.set((x0 + (i & 31)) + ',' + (z0 + (i >> 5)), y); break; } vide = 0; } else vide++; }
    });
    var vu = new Set(); cols = new Map(); GR.length = 0;
    F.forEach(function (y0, k0) {
      if (vu.has(k0)) return; var st = [k0], tout = [], b = [1e9, 1e9, -1e9, -1e9], ys = []; vu.add(k0);
      while (st.length) { var k = st.pop(), p = k.split(','), x = +p[0], z = +p[1], y = F.get(k); tout.push(k); ys.push(y); b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = max(b[2], x); b[3] = max(b[3], z); for (var a = -2; a < 3; a++) for (var c = -2; c < 3; c++) { var n = (x + a) + ',' + (z + c); if (F.has(n) && !vu.has(n) && Math.abs(F.get(n) - y) < 14) { vu.add(n); st.push(n); } } }
      if (tout.length < REG.GRAND) return; ys.sort(function (u, w) { return u - w; }); var bas10 = ys[bas(ys.length * .1)], g = { id: GR.length + 1, b: b, y: bas10, seuil: bas10 - (bas10 < 72 ? 14 : 30), n: tout.length, vu: true }; GR.push(g);
      tout.forEach(function (k) { cols.set(k, [F.get(k), g.id]); });
    });
    // les miettes autour des grandes îles (tige géante, petits rochers, bouts de route) partent avec elles
    var bords = []; parCol.forEach(function (L, k) {
      if (L.length < 2) return; var q = k.split(','), x0 = q[0] * 32, z0 = q[1] * 32;
      for (var i = 0; i < 1024; i++) {
        var x = x0 + (i & 31), z = z0 + (i >> 5), kk = x + ',' + z; if (cols.has(kk)) continue; for (var y = 58, vide = 0; y < L.length * 32; y++) { var c = L[y >> 5]; if (c && c.data[((y & 31) << 10) + i]) { if (vide >= 2) break; vide = 0; } else vide++; } if (y >= L.length * 32) continue;
        var gg = 0, r, t; for (r = 2; r <= 26 && !gg; r += r < 8 ? 2 : 4) for (t = 0; t < 8 && !gg; t++) { var v = cols.get(bas(x + Math.cos(t * .785) * r + .5) + ',' + bas(z + Math.sin(t * .785) * r + .5)); if (v) gg = v[1]; } if (gg) bords.push([kk, y, gg]);
      }
    });
    bords.forEach(function (q) { cols.set(q[0], [q[1], q[2]]); });
    var S = new Set(); cols.forEach(function (v, k) { var p = k.split(','); S.add((p[0] >> 5) + ',' + (p[1] >> 5)); });
    morceaux = []; S.forEach(function (k) { var p = k.split(','); for (var cy = REG.BAS >> 5; cy < 8; cy++) morceaux.push([+p[0], cy, +p[1]]); });
    pret = true; clefs = new Set(morceaux.map(function (q) { return q.join(); }));
    if (!C.fait) { C.fait = 1; var m0 = W.mesh; W.mesh = function (c) { m0.call(W, c); if (I.world === 'iles' && c.meshes && c.meshes.length && clefs.has(c.cx + ',' + c.cy + ',' + c.cz)) try { morceau(c); } catch (e) { if (!C.erreur) { C.erreur = e; console.error('ciel', e); } } }; }
  }
  function groupeDe(x, y, z) { var c = cols.get(bas(x) + ',' + bas(z)); return c && y >= c[0] - .6 ? c[1] : 0; }
  function cache(id) { return id > 0 && !GR[id - 1].vu; }

  // range l'index d'une géométrie : ce qui se dessine d'abord, ce qui est caché ensuite
  function ranger(geo) {
    var d = geo.userData || (geo.userData = {}), ix = geo.index, P = geo.attributes.position, N = geo.attributes.normal; if (!P || d.mcCiel === cle && d.mcIx === ix) return true;
    if (!d.mcG && (!P.array || ix && !ix.array)) return false;   // sur téléphone, la mémoire de ce morceau est déjà rendue : il faut le refaire
    if (d.mcG && !d.mcAny) { d.mcCiel = cle; d.mcIx = ix; return true; }
    if (ix && !ix.array) ix.array = d.mcSrc.slice();
    d.mcCiel = cle; d.mcIx = ix; var a = ix ? ix.array : null, n = a ? a.length : P.count, vus = [], hors = 0, i, k, x, y, z, u;
    if (!d.mcG || d.mcGn !== n) { d.mcG = new Uint8Array(n / 3); d.mcGn = n; d.mcSrc = a ? a.slice() : null; d.mcAny = false; for (i = 0; i < n; i += 3) { x = y = z = 0; for (k = 0; k < 3; k++) { u = a ? a[i + k] : i + k; x += P.getX(u); y += P.getY(u); z += P.getZ(u); if (N && Math.abs(N.getY(u)) + Math.abs(N.getX(u)) + Math.abs(N.getZ(u)) > .5) { x -= N.getX(u) * .3; y -= N.getY(u) * .3; z -= N.getZ(u) * .3; } } if (d.mcG[i / 3] = groupeDe(x / 3, y / 3, z / 3)) d.mcAny = true; } }
    if (!d.mcAny) { d.mcSrc = null; return true; }
    if (!a) { for (i = 0; i < n / 3; i++) if (cache(d.mcG[i])) hors++; geo.setDrawRange(0, hors > n / 6 ? 0 : Infinity); return true; }
    var s = d.mcSrc, o = 0, f; for (f = 0; f < 2; f++) for (i = 0; i < n; i += 3) { var c = cache(d.mcG[i / 3]); if (c === !!f) { a[o++] = s[i]; a[o++] = s[i + 1]; a[o++] = s[i + 2]; if (c) hors++; } }
    ix.needsUpdate = true; geo.setDrawRange(0, hors ? n - hors * 3 : Infinity); return true;
  }
  function appliquer() { for (var i = 0; i < morceaux.length; i++) { var q = morceaux[i], c = W.chunk(q[0], q[1], q[2]); if (c && c.meshes && !morceau(c)) W.dirty.add(c); } }
  function morceau(c) { var ok = true; for (var j = 0; j < c.meshes.length; j++) { var m = c.meshes[j]; if (m.geometry && m.geometry.attributes.position && !ranger(m.geometry)) ok = false; if (m.children.length) for (var h = 0; h < m.children.length; h++) { var e = m.children[h]; if (e.isMesh && e.geometry && !e.isInstancedMesh && !ranger(e.geometry)) ok = false; } } return ok; }

  function choisir() {
    var p = G.player.vehicle ? G.player.vehicle.pos : G.player.pos, k = '';
    for (var i = 0; i < GR.length; i++) { var g = GR[i], d = hyp(max(g.b[0] - p.x, 0, p.x - g.b[2]), max(g.b[1] - p.z, 0, p.z - g.b[3])), v = I.world !== 'iles' || !C.actif || (g.vu && cle ? p.y > g.seuil - 8 && d < REG.LOIN : p.y > g.seuil && d < REG.PRES); g.vu = v; k += v ? 1 : 0; }
    if (k !== cle) { cle = k; decor = []; appliquer(); chercher(); return true; } return false;
  }
  // les objets posés sur les îles cachées (personnages, coffres, cristaux, rayons, monstres...)
  function chercher() {
    decor = []; if (cle.indexOf('0') < 0) return; var P = G.player, dehors = new Set([P.model, G.camera]);
    (function voir(o, n) {
      if (dehors.has(o) || o.isLight || o.mcMorceau) return; if (n > 0 && (o.position.x || o.position.z || o.isMesh)) { V.setFromMatrixPosition(o.matrixWorld); if ((o.position.x || o.position.z) && cache(proche(V.x, V.y, V.z))) { decor.push(o); return; } }
      if (n > 5 || o.isMesh && !o.children.length) return; for (var i = 0; i < o.children.length; i++) voir(o.children[i], n + 1);
    })(G.scene, 0);
  }
  function proche(x, y, z) { var g = groupeDe(x, y + 2, z); if (g) return g; for (var i = 0; i < 8; i++) { g = groupeDe(x + [4, -4, 0, 0, 9, -9, 0, 0][i], y + 2, z + [0, 0, 4, -4, 0, 0, 9, -9][i]); if (g) return g; } return 0; }

  OC.module({
    id: 'ciel', init: function (O) {
      G = O.game; W = O.W; I = O.I; K = O.K; V = new K.V3(); G.ciel = C;
      var r = G.render; G.render = function () {
        var L = []; if (I.world === 'iles' && W.chunks.size) try {
          if (!pret) { if (I.mode === 'playing') sonder(); }
          if (pret) { tic++; if (!choisir()) { if (tic % 12 === 0) appliquer(); if (tic % 45 === 0) chercher(); } if (cle.indexOf('0') >= 0) for (var i = 0; i < decor.length; i++) if (decor[i].visible) { decor[i].visible = false; L.push(decor[i]); } }
        } catch (e) { if (!C.erreur) { C.erreur = e; console.error('ciel', e); } }
        try { return r.apply(G, arguments); } finally { for (var j = 0; j < L.length; j++) L[j].visible = true; }
      };
    }
  });
})();
