/* MEGA CHOOPS - Grand Océan : LES ABYSSES (décembre 2026)
   Le socle des deux grands lieux du fond de la mer : le Titanic (ocean-titanic.js) et la Cité d'Atlantide (ocean-atlantide.js).
   - Chaque lieu est une « zone » à part, très loin de la carte (x < -1500). Elle est construite quand on y descend,
     et retirée de la mémoire quand on remonte : le jeu ne pèse pas plus lourd à la surface.
   - De grandes plaines ouvertes, sans parois : au bord, un courant ramène doucement le joueur.
   - Des salles au sec par secteurs, dont le niveau d'eau peut monter et descendre pendant le jeu (secteur, niveau).
   - Les lumières lointaines dans la brume, la neige marine, les grandes ombres qui passent, le lecteur de scènes de cinéma.
   Règle gardée : le générateur du jeu n'est jamais modifié. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, rond = Math.round, PI = Math.PI, TAU = PI * 2, alea = Math.random;
  var X = OC.outils, lisse = X.lisse, fbm = X.fbm, bruit = X.bruit, h2 = X.h2, tel = document.documentElement.classList.contains('touch') || !!window.MCBasique;   // tel = version légère (téléphone ou Blocs basiques)

  var REG = {
    HAUT: 200,          // la « surface » des zones (très haut : on n'y nage jamais, on y arrive)
    BORD: 26,           // largeur du courant qui repousse au bord d'une zone
    VUE: tel ? .74 : 1, // sur téléphone, on voit un peu moins loin (fluidité)
    PAR_IMAGE: tel ? 2 : 5   // morceaux dessinés par image pendant un chargement
  };
  var AB = OC.abysses = { REG: REG, Z: {}, act: null, secs: new Map(), niv: new Float32Array(256), tel: tel };
  function borne(a, b, c) { return a < b ? b : a > c ? c : a; }

  // =====================================================================================
  //  1. LES ZONES : { id, nom, x, z, r, sol, relief(x, z, d) -> hauteur, etapes(C) -> [fonctions], palette(q, c, O), entrer(O), quitter(O), update(dt, O) }
  // =====================================================================================
  AB.zone = function (d) { d.niveau = REG.HAUT; AB.Z[d.id] = d; return d; };
  AB.dans = function (x) { return x < -1500; };
  function zoneDe(x, z) { for (var k in AB.Z) { var q = AB.Z[k]; if (hyp(x - q.x, z - q.z) < q.r + 190) return q; } return null; }
  AB.zoneDe = zoneDe;
  // la formule du sol (appelée par ocean.js pour x < -1500) : de grandes plaines, des dunes de vase, des pitons, aucune paroi
  AB.terrain = function (x, z, T) {
    T.h = T.t = T.m = 0; T.d = 99; var q = zoneDe(x, z); if (!q) return T;
    var d = hyp(x - q.x, z - q.z); if (q.vide && d > q.vide) return T;   // une ville qui vole : rien autour
    var h = q.sol + fbm(x * .013, z * .013) * 5 + fbm(x * .05 + 9, z * .05) * 1.6, pi = bruit(x * .045 + 3, z * .045), m = bruit(x * .06, z * .06) > .3 ? 2 : 0;
    var loin = lisse((d - q.plat) / 50); h = q.sol + (h - q.sol) * loin;
    if (pi > .5) { h += (pi - .5) * 62 * loin; if (loin > .3) m = 4; }
    if (q.relief) h = q.relief(x, z, d, h, loin);
    T.h = max(2, min(31, rond(h))); T.t = 3; T.m = h > q.sol + 6 ? 4 : m; return T;
  };

  // ---------- l'eau : partout sous le niveau de la zone, sauf dans les secteurs au sec ----------
  function cleC(cx, cy, cz) { return cx + ',' + cy + ',' + cz; }
  AB.secteur = function (x, y, z) { var a = AB.secs.get(cleC(x >> 5, y >> 5, z >> 5)); return a ? a[((y & 31) * 32 + (z & 31)) * 32 + (x & 31)] : 0; };
  AB.sec = function (x0, y0, z0, x1, y1, z1, s) { for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) for (var x = x0; x <= x1; x++) AB.sec1(x, y, z, s || 1); };
  var kSec = '', aSec = null;
  AB.sec1 = function (x, y, z, s) { var k = cleC(x >> 5, y >> 5, z >> 5); if (k !== kSec) { kSec = k; aSec = AB.secs.get(k); if (!aSec) AB.secs.set(k, aSec = new Uint8Array(32768)); } aSec[((y & 31) * 32 + (z & 31)) * 32 + (x & 31)] = s; };
  AB.eau = function (x, y, z) {
    var q = AB.act, bx = bas(x), by = bas(y), bz = bas(z); if (!q) return y < REG.HAUT; if (by < 0) return q.niveau > 0;
    var s = AB.secteur(bx, by, bz); if (y >= (s ? AB.niv[s] : q.niveau)) return false;
    var id = OC.j ? OC.j.W.get(bx, by, bz) : 0; return !(id > 0 && id < 100);
  };

  // =====================================================================================
  //  2. CONSTRUIRE ET RETIRER UNE ZONE
  // =====================================================================================
  // les outils de chantier d'une zone (écriture directe dans les morceaux, bien plus rapide)
  function outils(O, q) {
    var W = O.W, v = O.v, lk = null, lc = null, C = {
      W: W, v: v, h2: h2, bruit: bruit, fbm: fbm, hasard: X.hasard,
      ch: function (x, y, z, cree) { var cx = x >> 5, cy = y >> 5, cz = z >> 5; if (lc && lc.cx === cx && lc.cy === cy && lc.cz === cz) return lc; var c = W.chunk(cx, cy, cz, cree); if (c) { c.oc = true; lc = c; } return c; },
      set: function (x, y, z, id) { if (y < 0 || y > 255) return; var c = C.ch(x, y, z, id !== 0); if (c) c.data[((y & 31) * 32 + (z & 31)) * 32 + (x & 31)] = id; },
      get: function (x, y, z) { if (y < 0 || y > 255) return 0; var c = C.ch(x, y, z, false); return c ? c.data[((y & 31) * 32 + (z & 31)) * 32 + (x & 31)] : 0; },
      boite: function (x0, y0, z0, x1, y1, z1, id) { var a; if (x0 > x1) { a = x0; x0 = x1; x1 = a; } if (y0 > y1) { a = y0; y0 = y1; y1 = a; } if (z0 > z1) { a = z0; z0 = z1; z1 = a; } for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) for (var x = x0; x <= x1; x++) C.set(x, y, z, id); },
      // une salle au sec : les murs, le sol, le plafond ; les coordonnées sont celles de l'intérieur ; s = secteur d'eau
      salle: function (x0, y0, z0, x1, y1, z1, mur, sol, plafond, s) {
        if (mur != null) C.boite(x0 - 1, y0 - 1, z0 - 1, x1 + 1, y1 + 1, z1 + 1, mur); if (sol != null) C.boite(x0, y0 - 1, z0, x1, y0 - 1, z1, sol); if (plafond != null) C.boite(x0, y1 + 1, z0, x1, y1 + 1, z1, plafond);
        C.vide(x0, y0, z0, x1, y1, z1, s);
      },
      vide: function (x0, y0, z0, x1, y1, z1, s) { C.boite(x0, y0, z0, x1, y1, z1, 0); if (s) AB.sec(min(x0, x1), min(y0, y1), min(z0, z1), max(x0, x1), max(y0, y1), max(z0, z1), s); },
      dessus: function (x, z, de) { for (var y = de == null ? 60 : de; y >= 0; y--) { var b = C.get(x, y, z); if (b > 0 && b < 100) return y + 1; } return 1; },
      poser: function (x0, z0, x1, z1) { OC.C.poser(x0, z0, x1, z1); lc = null; },
      oublier: function () { lc = null; void lk; }
    };
    return C;
  }
  // tout ce qui est à nous dans une zone : effacé
  function effacer(O, q) {
    var W = O.W, N = OC.interne, L = [];
    W.chunks.forEach(function (c) { if (c.cx * 32 < -1500) L.push(c); });
    L.forEach(function (c) { if (c.meshes) c.meshes.forEach(function (m) { W.scene.remove(m); m.geometry.dispose(); }); W.chunks.delete(c.k); W.dirty.delete(c); var k = c.cx + ',' + c.cz; N.rempli.delete(k); N.miens.delete(k); N.cols.delete(k); });
    AB.secs.clear(); kSec = ''; aSec = null; AB.niv.fill(-1); void q;
  }
  // écran noir avec le nom du lieu et une profondeur qui défile
  function ecran(txt, sous) {
    var e = AB.ecranEl; if (!e) { e = AB.ecranEl = document.createElement('div'); e.id = 'ab-ecran'; document.body.appendChild(e); }
    if (txt == null) { e.style.opacity = 0; e.style.pointerEvents = 'none'; return; }
    e.style.opacity = 1; e.style.pointerEvents = 'auto'; e.innerHTML = '<div><b></b><span></span><i><u></u></i></div>'; e.querySelector('b').textContent = txt; e.querySelector('span').textContent = sous || ''; AB.barre = e.querySelector('u');
  }
  // aller dans une zone : écran de descente, construction en petits morceaux, puis fin()
  AB.aller = function (id, O, arrivee, fin) {
    var q = AB.Z[id], g = O.game, pl = g.player; if (!q || AB.charge) return false;
    AB.charge = { q: q, k: 0 }; ecran(q.nom, q.sous || 'Descente en cours...'); O.son('wave', { pitch: .5 });
    var L = [], i = 0, n = 0, memes = AB.act === q;
    var poursuivre = function () {
      if (!memes) L.push(function () { if (AB.act) quitter(O); effacer(O, q); if (q.avant) q.avant(); q.niveau = q.niveauDe ? q.niveauDe() : REG.HAUT; AB.act = q; AB.C = outils(O, q); });
      if (!memes) L = L.concat(q.etapes(function () { return AB.C; }));
      if (!memes) L.push(function () { edits(O); O.W.chunks.forEach(function (c) { if (c.cx * 32 < -1500) O.W.dirty.add(c); }); AB.C.oublier(); });
      L.push(function () { pl.vel.set(0, 0, 0); O.tp(arrivee[0], arrivee[1], arrivee[2], arrivee[3] || 0); if (!memes) { objets(O, true); if (q.entrer) q.entrer(O); } });
    };
    poursuivre();
    var pas = function () {
      var t0 = performance.now();
      try {
        while (i < L.length && performance.now() - t0 < 34) { L[i++](); }
        if (i >= L.length) {   // les blocs autour de l'arrivée d'abord, le reste ensuite pendant le jeu
          var W = O.W, p = pl.pos, D = []; W.dirty.forEach(function (c) { if (c.cx * 32 < -1500) D.push(c); }); D.sort(function (a, b) { return dC(a, p) - dC(b, p); });
          if (!n) n = max(1, D.length); while (D.length && performance.now() - t0 < 60 && (dC(D[0], p) < (tel ? 75 : 110))) { var c = D.shift(); W.mesh(c); W.dirty.delete(c); }
          if (!D.length || dC(D[0], p) >= (tel ? 75 : 110)) { AB.charge = null; AB.reste = D; g.applySky(1); ecran(null); if (fin) fin(); O.s.air = O.airMax(); return; }
          AB.barre.style.width = (60 + 40 * (1 - D.length / n)) + '%';
        } else AB.barre.style.width = 60 * i / L.length + '%';
      } catch (e) { console.error('abysses ' + id, e); i++; if ((AB.pannes = (AB.pannes || 0) + 1) > 30) { AB.charge = null; ecran(null); AB.sortir(O); return; } }
      AB.suite = pas;
    };
    AB.suite = pas; return true;
  };
  function dC(c, p) { return hyp(max(c.cx * 32 - p.x, 0, p.x - c.cx * 32 - 32), max(c.cy * 32 - p.y, 0, p.y - c.cy * 32 - 32), max(c.cz * 32 - p.z, 0, p.z - c.cz * 32 - 32)); }
  function edits(O) { O.W.edits.forEach(function (val, k) { var p = k.split(','), x = +p[0]; if (x > -1500 || !AB.act || zoneDe(x, +p[2]) !== AB.act) return; O.W.setRaw(x, +p[1], +p[2], val); }); }
  function objets(O, oui) { var q = AB.act; if (!q) return; if (q.g) q.g.visible = oui; }
  function quitter(O) { var q = AB.act; if (!q) return; if (q.quitter) try { q.quitter(O); } catch (e) { console.error('abysses quitter', e); } objets(O, false); AB.act = null; }
  // remonter : on retire tout
  AB.sortir = function (O) { quitter(O); effacer(O); AB.reste = null; lumieres(O, null); O.bandeau(''); };

  // =====================================================================================
  //  3. LES FORMES : un petit atelier de maillages (boîtes, cylindres, sphères, tubes) réunis en un seul dessin
  // =====================================================================================
  AB.forme = function (K, fin) {
    fin = fin || 1;
    var P = [], N = [], C = [], c = new K.Couleur(), F = {
      tri: function (a, b, d, col) { var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = hyp(nx, ny, nz) || 1; F.tri2(a, b, d, [nx / l, ny / l, nz / l], [nx / l, ny / l, nz / l], [nx / l, ny / l, nz / l], col); },
      tri2: function (a, b, d, na, nb, nd, col) { c.set(col); P.push(a[0], a[1], a[2], b[0], b[1], b[2], d[0], d[1], d[2]); N.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nd[0], nd[1], nd[2]); for (var i = 0; i < 3; i++) C.push(c.r, c.g, c.b); },
      quad: function (a, b, d, e, col) { F.tri(a, b, d, col); F.tri(a, d, e, col); },
      boite: function (x0, y0, z0, x1, y1, z1, col) {
        F.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], col); F.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], col);
        F.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], col); F.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], col);
        F.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], col); F.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], col);
      },
      // une forme tournée autour de y : profil = [[rayon, y], ...]
      tour: function (x, y, z, profil, n, col, ax) {
        for (var i = 0; i < profil.length - 1; i++) { var a = profil[i], b = profil[i + 1], dy = b[1] - a[1], dr = b[0] - a[0], l = hyp(dy, dr) || 1; for (var j = 0; j < n; j++) {
          var t0 = j / n * TAU, t1 = (j + 1) / n * TAU, q = function (p, t) { return ax === 'x' ? [x + p[1], y + cos(t) * p[0], z + sin(t) * p[0]] : ax === 'z' ? [x + sin(t) * p[0], y + cos(t) * p[0], z + p[1]] : [x + sin(t) * p[0], y + p[1], z + cos(t) * p[0]]; };
          var m = function (t) { var r = dy / l, h = -dr / l; return ax === 'x' ? [h, cos(t) * r, sin(t) * r] : ax === 'z' ? [sin(t) * r, cos(t) * r, h] : [sin(t) * r, h, cos(t) * r]; }, cc = typeof col === 'function' ? col(i, j) : col;
          F.tri2(q(a, t0), q(a, t1), q(b, t1), m(t0), m(t1), m(t1), cc); F.tri2(q(a, t0), q(b, t1), q(b, t0), m(t0), m(t1), m(t0), cc); } }
      },
      boule: function (x, y, z, r, n, col, sy) { n = rond(n * fin); var p = [], k = max(3, n >> 1); for (var i = 0; i <= k; i++) { var a = -PI / 2 + i / k * PI; p.push([cos(a) * r, sin(a) * r * (sy || 1)]); } F.tour(x, y, z, p, n, col); },
      // un tube le long d'une ligne de points [[x, y, z, r], ...]
      tube: function (L, n, col) {
        n = rond(n * fin); if (fin > 1 && L.length > 2) { var L0 = L, c0 = AB.courbe(L.map(function (q) { return q; })), cc0 = col, m = (L0.length - 1) * 3; L = []; for (var e = 0; e <= m; e++) { var q0 = c0(e / m), a0 = min(L0.length - 2, bas(e / 3)), t0 = e / 3 - a0; q0[3] = L0[a0][3] + (L0[a0 + 1][3] - L0[a0][3]) * t0; L.push(q0); } if (typeof cc0 === 'function') col = function (a, j) { return cc0(bas(a / 3), j); }; }
        var A = [], i, j; for (i = 0; i < L.length; i++) { var a = L[max(0, i - 1)], b = L[min(L.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = hyp(d[0], d[1], d[2]) || 1; d = d.map(function (e) { return e / l; }); var u = abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]], sl = hyp(s[0], s[1], s[2]) || 1; s = s.map(function (e) { return e / sl; }); var w = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]], R = []; for (j = 0; j <= n; j++) { var t = j / n * TAU, no = [s[0] * cos(t) + w[0] * sin(t), s[1] * cos(t) + w[1] * sin(t), s[2] * cos(t) + w[2] * sin(t)]; R.push([[L[i][0] + no[0] * L[i][3], L[i][1] + no[1] * L[i][3], L[i][2] + no[2] * L[i][3]], no]); } A.push(R); }
        for (i = 0; i < A.length - 1; i++) for (j = 0; j < n; j++) { var c1 = typeof col === 'function' ? col(i, j) : col, p0 = A[i][j], p1 = A[i][j + 1], p2 = A[i + 1][j + 1], p3 = A[i + 1][j]; F.tri2(p0[0], p1[0], p2[0], p0[1], p1[1], p2[1], c1); F.tri2(p0[0], p2[0], p3[0], p0[1], p2[1], p3[1], c1); }
      },
      n: function () { return P.length / 9; },
      geo: function () { var ge = new K.Geo(); ge.setAttribute('position', new K.Attr(P, 3)); ge.setAttribute('normal', new K.Attr(N, 3)); ge.setAttribute('color', new K.Attr(C, 3)); ge.computeBoundingSphere(); return ge; },
      mesh: function (mat) { return new K.Mesh(F.geo(), mat || AB.mat(K, 'mat')); }
    };
    return F;
  };
  var MATS = {};
  AB.mat = function (K, nom) {
    if (MATS[nom]) return MATS[nom]; var m;
    if (nom === 'lum') m = new K.Basic({ vertexColors: true, side: 2 });
    else if (nom === 'lueur') m = new K.Basic({ vertexColors: true, transparent: true, opacity: .16, depthWrite: false, blending: 2, side: 2 });
    else if (nom === 'verre') m = new K.Phong({ color: 0xa8f0ec, transparent: true, opacity: .15, side: 2, depthWrite: false, shininess: 90, specular: 0x8fdcd8 });
    else if (nom === 'metal') m = new K.Phong({ vertexColors: true, shininess: 60, specular: 0x55606a, side: 2 });
    else m = new K.Lambert({ vertexColors: true, side: 2 });
    return MATS[nom] = m;
  };

  // =====================================================================================
  //  4. LES LUMIÈRES LOINTAINES : des points qui percent la brume (fenêtres, lampadaires), on devine la ville de très loin
  // =====================================================================================
  function lumieres(O, L) {
    if (AB.pts) { AB.pts.parent && AB.pts.parent.remove(AB.pts); AB.pts.geometry.dispose(); AB.pts = null; } if (!L || !L.length) return;
    var K = O.K, g = O.game, n = L.length, p = new Float32Array(n * 3), c = new Float32Array(n * 4), co = new K.Couleur(), Sh = g.skyMat && g.skyMat.constructor, i; if (!Sh || !g.stars) return;
    for (i = 0; i < n; i++) { p[i * 3] = L[i][0]; p[i * 3 + 1] = L[i][1]; p[i * 3 + 2] = L[i][2]; co.set(L[i][3]); c[i * 4] = co.r; c[i * 4 + 1] = co.g; c[i * 4 + 2] = co.b; c[i * 4 + 3] = L[i][4] || 1; }
    var ge = new K.Geo(); ge.setAttribute('position', new K.Attr(p, 3)); ge.setAttribute('teinte', new K.Attr(c, 4));
    AB.uP = AB.uP || { uT: { value: 0 }, uH: { value: 500 }, uK: { value: 1 }, uL: { value: 300 } };
    var m = AB.matP || (AB.matP = new Sh({ uniforms: AB.uP, transparent: true, depthWrite: false, blending: 2, fog: false,
      vertexShader: 'attribute vec4 teinte;uniform float uT,uH,uL;varying vec4 vC;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float d=-m.z;float s=fract(sin(dot(position.xz,vec2(12.9,78.2)))*43758.5);float f=.82+.18*sin(uT*(1.+s*3.)+s*40.);vC=vec4(teinte.rgb,smoothstep(26.,70.,d)*(1.-smoothstep(uL*.55,uL,d))*f);gl_PointSize=clamp(uH*teinte.a*1.5/max(d,1.),1.6,30.);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float uK;varying vec4 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=exp(-r*r*3.6)-.03;if(a<=0.)discard;gl_FragColor=vec4(vC.rgb*a*vC.a*uK,1.);}' }));
    AB.pts = new g.stars.constructor(ge, m); AB.pts.frustumCulled = false; AB.pts.renderOrder = 4; O.racine.add(AB.pts);
  }
  AB.lumieres = lumieres;

  // =====================================================================================
  //  5. LA LUMIÈRE, LE COURANT AU BORD, LA NEIGE MARINE, LES GRANDES OMBRES
  // =====================================================================================
  var NOMS = ['top', 'bottom', 'fog', 'sun', 'hs', 'hg'];
  AB.palette = function (p, O) {
    var K = O.K, q = AB.pal, k, c = O.game.camera.position, Z = AB.act, f;
    if (!q) { q = AB.pal = {}; for (k in p) q[k] = p[k]; NOMS.forEach(function (n) { q[n] = new K.Couleur(); }); AB.c1 = new K.Couleur(); }
    f = lisse((150 - c.y) / 110);   // de l'eau encore bleue, en haut, au grand fond
    q.fog.set(0x0b4a74).lerp(AB.c1.set(0x0b3a4c), f); q.top.copy(q.fog).multiplyScalar(1.15); q.bottom.copy(q.fog).multiplyScalar(.7);
    q.sun.set(0xa8dcff); q.hs.set(0x7fc0e0).lerp(AB.c1.set(0x86c4dc), f); q.hg.set(0x1c4860).lerp(AB.c1.set(0x2a5a68), f);
    q.near = 6; q.far = 128; q.sunI = 1.1 - .3 * f; q.hi = 2.1; q.exp = 1.04; q.bloom = .9; q.elev = 74; q.stars = 0;
    if (AB.lampe) { q.far = 142; q.near = 10; }
    if (Z && Z.palette) { var r = Z.palette(q, c, O, p); if (r === false) return p; }
    q.far *= REG.VUE; O.palActive = true; return q;
  };
  AB.jour = function () { return !!(AB.act && AB.act.jour && AB.act.jour()); };
  AB.limites = function (q, e, dire, dt, O) {
    var Z = AB.act; if (!Z) return; var dx = q.x - Z.x, dz = q.z - Z.z, R = hyp(dx, dz), d = R - (Z.r - REG.BORD);
    if (d > 0) { var k = min(1, d / REG.BORD), f = k * k * 26 * dt; q.x -= dx / R * f; q.z -= dz / R * f; if (R > Z.r) { q.x = Z.x + dx / R * Z.r; q.z = Z.z + dz / R * Z.r; } if (k > .35) dire(Z.niveau < 0 ? '💨 Un grand vent doux te ramène vers la ville' : '🌊 Un grand courant froid te ramène vers les lumières'); }
    void e; void O;
  };
  // la neige marine et les ombres géantes au loin : tout dans un même petit groupe qui suit la caméra
  function ambiance(O) {
    var K = O.K, N = tel ? 260 : 620, S = 46, r = X.hasard(88), p = new Float32Array(N * 3), g = O.game, Sh = g.skyMat && g.skyMat.constructor, i; if (!Sh || !g.stars) return;
    for (i = 0; i < N * 3; i++) p[i] = r(); var ge = new K.Geo(); ge.setAttribute('position', new K.Attr(p, 3));
    AB.uN = { uC: { value: new K.V3() }, uT: { value: 0 }, uH: { value: 500 }, uA: { value: .5 } };
    AB.neige = new g.stars.constructor(ge, new Sh({ uniforms: AB.uN, transparent: true, depthWrite: false, fog: false,
      vertexShader: 'uniform vec3 uC;uniform float uT,uH;varying float vA;void main(){float s=' + S + '.;vec3 q=position*s;q.y-=uT*(.35+position.x*.5);q.x+=sin(uT*.3+position.z*20.)*.6;vec3 w=mod(q-uC,s)-s*.5+uC;vec4 m=modelViewMatrix*vec4(w,1.);float d=-m.z;vA=smoothstep(s*.5,s*.2,d)*smoothstep(.6,2.,d);gl_PointSize=clamp(uH*(.05+position.z*.07)/max(d,.5),1.,7.);gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float uA;varying float vA;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;gl_FragColor=vec4(.72,.88,.92,(1.-r)*vA*uA);}' }));
    AB.neige.frustumCulled = false; AB.neige.renderOrder = 5; O.racine.add(AB.neige);
    // la baleine bleue : elle traverse lentement, très haut ou très loin
    var F = AB.forme(K), G = 0x2c5568, V = 0x8fb0b8, prof = [[0, -13], [1.1, -12.4], [2.3, -10.5], [3.1, -7], [3.4, -2], [3, 3], [2, 8], [1, 12], [.55, 14.5], [.3, 15.5]];
    F.tour(0, 0, 0, prof, 16, function (a, j) { return j > 5 && j < 11 ? V : G; }, 'z');
    F.tri([-.1, 1.8, 7], [0, 3.2, 9], [.1, 1.4, 9.6], G); [-1, 1].forEach(function (s) { F.tri([s * 2.8, -1.2, -5], [s * 7.6, -3, -1], [s * 2.8, -1.2, -1.8], G); F.boule(s * 3, .1, -9, .2, 6, 0x0a1218); });
    var b = AB.baleine = new K.Group(); b.add(F.mesh(AB.mat(K, 'mat'))); var F2 = AB.forme(K); [-1, 1].forEach(function (s) { F2.tri([0, 0, 0], [s * 4.2, .2, 3], [s * .5, 0, 2.2], G); }); var qu = b.queue = new K.Group(); qu.add(F2.mesh(AB.mat(K, 'mat'))); qu.position.z = 15; b.add(qu); b.visible = false; O.racine.add(b); b.t = 30;
  }
  // le chant de la baleine, les grincements de l'eau (sons fabriqués ici)
  AB.note = function (O, f0, f1, dur, vol, type, coupe) { try { var a = O.game.audio, c = a && a.ctx; if (!c || !a.sfxBus || O.I.muted) return; var o = c.createOscillator(), g = c.createGain(), fi = c.createBiquadFilter(), t = c.currentTime; o.type = type || 'sine'; fi.type = 'lowpass'; fi.frequency.value = coupe || 900; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(max(1, f1), t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + min(.3, dur * .25)); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(fi); fi.connect(g); g.connect(a.sfxBus); o.start(t); o.stop(t + dur + .05); } catch (e) { } };
  AB.grince = function (O, vol) { AB.note(O, 70 + alea() * 40, 48 + alea() * 20, 2.4, vol || .07, 'sawtooth', 240); };

  // =====================================================================================
  //  6. L'EAU QUI MONTE ET QUI DESCEND dans les secteurs : AB.regler(secteur, niveau, vitesse) ; une surface brillante la montre
  // =====================================================================================
  AB.boites = {};    // secteur -> [x0, z0, x1, z1, y0, y1] : là où la surface de l'eau est dessinée
  AB.regler = function (s, y, vit) { if (!vit) { AB.niv[s] = y; delete (AB.mouv || {})[s]; } else (AB.mouv || (AB.mouv = {}))[s] = { y: y, v: vit }; };
  function niveaux(dt, O, cam) {
    var M = AB.mouv, s; if (M) for (s in M) { var d = M[s].y - AB.niv[s], p = M[s].v * dt; if (abs(d) <= p) { AB.niv[s] = M[s].y; delete M[s]; } else AB.niv[s] += d > 0 ? p : -p; }
    var S = AB.surf || (AB.surf = {}), K = O.K;
    for (s in AB.boites) { var b = AB.boites[s], y = AB.niv[s], vu = y > b[4] + .05 && y < b[5] && hyp(max(b[0] - cam.x, 0, cam.x - b[2]), max(b[1] - cam.z, 0, cam.z - b[3])) < 90, m = S[s];
      if (vu && !m) { var ge = new K.Plan(1, 1); ge.rotateX(-PI / 2); m = S[s] = new K.Mesh(ge, AB.matEau || (AB.matEau = new K.Phong({ color: 0x2f9aa8, transparent: true, opacity: .62, side: 2, depthWrite: false, shininess: 120, specular: 0xbff4ff }))); m.renderOrder = 2; O.racine.add(m); }
      if (m) { m.visible = vu; if (vu) { m.position.set((b[0] + b[2]) / 2, y + sin(O.t * 1.7) * .03, (b[1] + b[3]) / 2); m.scale.set(b[2] - b[0], 1, b[3] - b[1]); } } }
    for (s in S) if (!AB.boites[s]) S[s].visible = false;
  }

  // =====================================================================================
  //  7. LES SCÈNES DE CINÉMA : AB.cine(id, [{ duree, de: { p, l, f }, a: { p, l, f }, qui, texte, debut(), image(k, dt) }], fin)
  //     p = la caméra, l = ce qu'elle regarde, f = l'angle ; ce sont des valeurs ou des fonctions de k. Même forme que jouer/cine.js,
  //     l'outil commun du jeu : s'il est là, c'est lui qui joue la scène ; sinon, le petit lecteur ci-dessous.
  //     Tout ce qui change le jeu va dans fin(), toujours appelée, même si la scène est passée.
  // =====================================================================================
  AB.courbe = function (L) {   // une courbe douce qui passe par une liste de points : renvoie une fonction de k
    return function (k) { var n = L.length - 1, f = borne(k, 0, 1) * n, i = min(n - 1, bas(f)), t = f - i, a = L[max(0, i - 1)], b = L[i], c = L[i + 1], d = L[min(n, i + 2)], o = []; for (var j = 0; j < 3; j++) o[j] = .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t); return o; };
  };
  AB.cine = function (id, plans, fin, o) {
    var O = OC.j; O.finDire(); if (window.MCCine && MCCine.enCours && MCCine.scene && MCCine.scene.o.id === id) return;
    if (window.MCCine && MCCine.jouer) { var d = { id: id, monde: 1, entiere: true, plans: plans.map(function (p) { if (!p.secousse) return p; var q = {}, im = p.image; for (var k in p) q[k] = p[k]; q.image = function (k, dt, c) { var e = O.game.effects; e.shake = max(e.shake || 0, min(.8, p.secousse * 1.6) * (1 - k * .5)); if (im) im(k, dt, c); }; return q; }), fin: function (p) { if (fin) fin(p); } }; if (o) for (var k in o) d[k] = o[k]; MCCine.jouer(d); return; }
    if (AB.film) finFilm(true); AB.film = { L: plans, i: -1, t: 0, fin: fin }; document.body.classList.add('ab-film'); AB.cineEl.classList.add('on'); suivant();
  };
  AB.enFilm = function () { return !!AB.film || !!(window.MCCine && (typeof MCCine.enCours === 'function' ? MCCine.enCours() : MCCine.enCours)); };
  function suivant() { var f = AB.film; f.i++; f.t = 0; var p = f.L[f.i]; if (!p) { finFilm(false); return; } var e = AB.cineEl.querySelector('p'); e.innerHTML = ''; if (p.texte) { if (p.qui) { var b = document.createElement('b'); b.textContent = p.qui; e.append(b); } e.append(document.createTextNode(p.texte)); } if (p.debut) try { p.debut(); } catch (er) { console.error('film', er); } }
  AB.passer = function () { if (AB.film) finFilm(true); };
  function finFilm(passee) { var f = AB.film; if (!f) return; AB.film = null; document.body.classList.remove('ab-film'); AB.cineEl.classList.remove('on'); AB.cineEl.querySelector('.n').style.opacity = 0; var O = OC.j; O.game.camera.up.set(0, 1, 0); O.game.camera.children.forEach(function (c) { if (c._abv != null) { c.visible = c._abv; c._abv = null; } }); if (f.fin) try { f.fin(!!passee); } catch (e) { console.error('film fin', e); } }
  function val(v, k) { return typeof v === 'function' ? v(k) : v; }
  function camera(cam, dt) {
    var f = AB.film, p = f.L[f.i]; if (!p) return; var k = min(1, f.t / p.duree), e = p.doux === 'droit' ? k : k * k * (3 - 2 * k), A = p.de, B = p.a || p.de, a = val(A.p, e), b = val(B.p || A.p, e), c = val(A.l, e), d = val(B.l || A.l, e), s = (p.secousse || 0) * (1 - k * .5), r = function () { return (alea() - .5) * s; };
    cam.position.set(a[0] + (b[0] - a[0]) * e + r(), a[1] + (b[1] - a[1]) * e + r(), a[2] + (b[2] - a[2]) * e + r()); cam.up.set(0, 1, 0); cam.lookAt(c[0] + (d[0] - c[0]) * e, c[1] + (d[1] - c[1]) * e, c[2] + (d[2] - c[2]) * e);
    var f0 = val(A.f || 60, e), f1 = val(B.f || A.f || 60, e), fv = f0 + (f1 - f0) * e; if (abs(cam.fov - fv) > .05) { cam.fov = fv; cam.updateProjectionMatrix(); }
    cam.children.forEach(function (c) { if (c._abv == null) c._abv = c.visible; c.visible = false; });
    AB.cineEl.querySelector('.n').style.opacity = borne(max(f.i === 0 ? 1 - f.t / .6 : 0, f.i === f.L.length - 1 ? 1 - (p.duree - f.t) / .6 : 0), 0, 1).toFixed(2); void dt;
  }
  function dom() {
    var st = document.createElement('style');
    st.textContent = '#ab-cible{position:fixed;left:0;top:0;z-index:5;pointer-events:none;display:none;text-align:center;font:800 14px/1.15 var(--text,sans-serif);color:#ffe9b0;text-shadow:0 1px 3px #000,0 0 8px #000;white-space:nowrap;transition:opacity .3s}#ab-cible i{display:block;width:0;height:0;margin:0 auto 4px;border-left:10px solid transparent;border-right:10px solid transparent;border-bottom:17px solid #ffd34d;filter:drop-shadow(0 0 4px #ffb020)}#ab-cible b,#ab-cible span{display:block}#ab-cible span{font-size:12px;opacity:.9}body.ab-film #ab-cible{display:none!important}#ab-ecran{position:fixed;inset:0;background:radial-gradient(circle at 50% 30%,#0b3a4c,#020a10 70%);z-index:60;opacity:0;pointer-events:none;transition:opacity .7s;display:flex;align-items:center;justify-content:center;text-align:center;color:#d8fbff;font-family:var(--text,sans-serif)}#ab-ecran b{display:block;font:400 clamp(28px,6vw,58px) var(--title,sans-serif);letter-spacing:3px;color:#ffe2a0;text-shadow:0 0 26px rgba(255,200,90,.5)}#ab-ecran span{display:block;font-weight:800;font-size:clamp(15px,2vw,20px);margin:8px 0 20px}#ab-ecran i{display:block;width:min(340px,60vw);height:8px;margin:auto;border-radius:5px;background:rgba(255,255,255,.14);overflow:hidden}#ab-ecran u{display:block;height:100%;width:0;background:#ffcf6a;transition:width .2s}'
      + '#ab-cine{position:fixed;inset:0;z-index:55;pointer-events:none;opacity:0;transition:opacity .4s}#ab-cine.on{opacity:1}#ab-cine .h,#ab-cine .b{position:absolute;left:0;right:0;height:0;background:#000;transition:height .7s}#ab-cine .h{top:0}#ab-cine .b{bottom:0}#ab-cine.on .h,#ab-cine.on .b{height:11vh}#ab-cine p{position:absolute;left:50%;bottom:13vh;transform:translateX(-50%);width:min(860px,88vw);margin:0;text-align:center;font:800 clamp(16px,2.3vw,25px)/1.35 var(--text,sans-serif);color:#fff;text-shadow:0 2px 6px #000,0 0 14px #000}#ab-cine p b{display:block;color:#ffd98a;font:400 clamp(15px,2vw,21px) var(--title,sans-serif);letter-spacing:1px}#ab-cine button{position:absolute;right:18px;bottom:calc(5.5vh - 20px);min-height:40px;padding:6px 18px;border:2px solid rgba(255,255,255,.7);border-radius:20px;background:rgba(0,0,0,.6);color:#fff;font:800 16px var(--text,sans-serif);pointer-events:auto;cursor:pointer}#ab-cine .n{position:absolute;inset:0;background:#000;opacity:0}#ab-cine .f{position:absolute;inset:0;background:#fff;opacity:0}'
      + '#ab-jeu{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:50;width:min(560px,94vw);max-height:92vh;overflow:auto;box-sizing:border-box;padding:20px 22px;border:4px solid #ffcf6a;border-radius:22px;background:linear-gradient(#12384a,#071a26);color:#eafcff;text-align:center;font-family:var(--text,sans-serif);font-weight:800;box-shadow:0 10px 40px rgba(0,0,0,.6)}#ab-jeu h2{margin:0 30px 4px;font:400 clamp(20px,4vw,28px) var(--title,sans-serif);color:#ffe2a0}#ab-jeu .x{position:absolute;right:12px;top:12px;width:44px;height:44px;border:0;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:20px;cursor:pointer}#ab-jeu .ab-n{display:flex;gap:12px;justify-content:center;margin:18px 0 6px}#ab-jeu .ab-n button{width:22%;height:96px;border:0;border-radius:18px;font-size:34px;color:#10202c;opacity:.75;cursor:pointer;transition:transform .12s,opacity .12s}#ab-jeu .ab-n button.on{opacity:1;transform:scale(1.1);box-shadow:0 0 24px #fff}#ab-jeu .ab-c{display:flex;gap:12px;justify-content:center;margin:14px 0}#ab-jeu .ab-c div{display:flex;flex-direction:column;align-items:center}#ab-jeu .ab-c button{width:58px;height:46px;border:0;border-radius:12px;background:#ffcf6a;font-size:18px;cursor:pointer}#ab-jeu .ab-c b{font:400 44px/1.25 var(--title,sans-serif)}#ab-jeu .ab-l p{margin:5px 0;font-size:14px;line-height:1.3;color:#cfeef4}'
      + 'body.ab-film #hud,body.ab-film #touch,body.ab-film #oc-air,body.ab-film #oc-info,body.ab-film #oc-dialog,body.ab-film #fo-sonar,body.ab-film .hud,body.ab-film #toasts,body.ab-film #crosshair,body.mc-cine-on #oc-air,body.mc-cine-on #oc-info,body.mc-cine-on #oc-dialog,body.mc-cine-on #fo-sonar,body.mc-cine-on #ab-cible{visibility:hidden!important}';
    document.head.appendChild(st);
    var e = AB.cineEl = document.createElement('div'); e.id = 'ab-cine'; e.innerHTML = '<div class="n"></div><div class="h"></div><div class="b"></div><p></p><button type="button">Passer ▶</button>'; document.body.appendChild(e);
    e.querySelector('button').addEventListener('click', function (ev) { ev.stopPropagation(); AB.passer(); }); e.querySelector('button').addEventListener('touchstart', function (ev) { ev.stopPropagation(); ev.preventDefault(); AB.passer(); });
    addEventListener('keydown', function (ev) { if (AB.film && (ev.code === 'Enter' || ev.code === 'Space') && AB.film.t > 1) { ev.preventDefault(); ev.stopPropagation(); AB.passer(); } }, true);
  }

  // =====================================================================================
  //  8. LE BRANCHEMENT
  // =====================================================================================
  // la cible de la mission : une étiquette qui suit l'endroit à l'écran, et qui reste au bord quand il est derrière nous
  function fleche(O) {
    var c = AB.act && !AB.film && !AB.charge && !AB.panneau && O.I.mode === 'playing' ? AB.cible : null, e = AB.flEl; if (!e) { e = AB.flEl = document.createElement('div'); e.id = 'ab-cible'; e.innerHTML = '<i></i><b></b><span></span>'; document.body.append(e); } if (!c) { if (e._v) { e.style.display = 'none'; e._v = 0; } return; }
    var p = O.game.player.pos, cam = O.game.camera, v = AB.vf || (AB.vf = new O.K.V3()), d = hyp(c.x - p.x, c.y - p.y, c.z - p.z), W = innerWidth, H = innerHeight; v.set(c.x + (c.x % 1 ? 0 : .5), c.y + 1.6, c.z + (c.z % 1 ? 0 : .5)).project(cam); var dos = v.z > 1, x = v.x, y = v.y; if (dos) { x = -x; y = -1; } var m = max(abs(x) / .86, abs(y) / .7), bord = dos || m > 1; if (bord && m > 0) { x /= m; y /= m; }
    e.style.display = 'block'; e._v = 1; e.style.transform = 'translate(-50%,-50%) translate(' + ((x + 1) / 2 * W).toFixed(1) + 'px,' + ((1 - y) / 2 * H).toFixed(1) + 'px)'; e.style.opacity = d < 3.5 && !bord ? 0 : 1; var a = bord ? Math.atan2(x * W, y * H) : PI; e.firstChild.style.transform = 'rotate(' + a.toFixed(2) + 'rad)'; var t = c.nom || '', u = rond(d) + ' m' + (c.y - p.y > 4 ? ' ⬆' : c.y - p.y < -4 ? ' ⬇' : ''); if (e.children[1].textContent !== t) e.children[1].textContent = t; if (e.children[2].textContent !== u) e.children[2].textContent = u;
  }
  var M = OC.module({
    id: 'abysses', etat: function () { return { vu: {} }; },
    init: function (O) {
      var g = O.game, pl = g.player, inp = g.input; dom(); AB.O = O; AB.niv.fill(-1); ambiance(O);
      // pendant un film ou un chargement : le joueur ne bouge pas, ne prend pas de coups, la caméra est à nous
      var up0 = pl.update.bind(pl); pl.update = function (dt, i) { if (AB.film || AB.charge || AB.panneau) { pl.vel.set(0, 0, 0); if (pl.model && !pl.vehicle) { pl.model.position.copy(pl.pos); } return; } return up0(dt, i); };
      var hu0 = pl.hurt.bind(pl); pl.hurt = function () { if (AB.film || AB.charge || AB.panneau) return; return hu0.apply(null, arguments); };
      var ca0 = pl.updateCamera.bind(pl); pl.updateCamera = function (c, dt) { if (AB.film) return camera(c, dt); return ca0(c, dt); };
      var ve = g.vehicles, eu0 = ve.update.bind(ve); ve.update = function (dt, i) { var vh = pl.vehicle; if (vh && !vh._ab) { vh._ab = true; var vc = vh.camera; vh.camera = function (c, d) { if (AB.film) return camera(c, d); return vc.call(vh, c, d); }; } if (AB.film || AB.charge) return; return eu0(dt, i); };
      var en0 = g.enemies.update.bind(g.enemies); g.enemies.update = function (dt) { if (AB.film) return; if (AB.charge) return; return en0(dt); };
      void inp;
      // au fond, nos propres scènes suffisent : les grandes annonces restent des annonces
      if (window.MCCine && MCCine.surAnnonce) MCCine.surAnnonce({ test: function () { return !!AB.act; } }, function () { return null; });
    },
    update: function (dt, O) {
      var g = O.game, p = g.player.pos, cam = g.camera.position, f = AB.film, Z = AB.act;
      if (f) { f.t += dt; var pl = f.L[f.i]; if (pl && pl.image) try { pl.image(min(1, f.t / pl.duree), dt); } catch (e) { console.error('film', e); } if (pl && f.t >= pl.duree) suivant(); }
      // une partie rechargée au fond, ou un lieu quitté par un autre chemin : tout le monde remonte
      if (!Z) { AB.cible = null; AB.texte = ''; AB.lampe = false; if (AB.flEl) fleche(O); if (AB.neige) AB.neige.visible = AB.baleine.visible = false; return; }
      if (!AB.charge && p.x > -1500) { AB.sortir(O); return; }
      niveaux(dt, O, cam);
      // finir de dessiner les morceaux lointains, les plus proches d'abord
      if (AB.reste && AB.reste.length && !AB.charge) { if ((AB.tri = (AB.tri || 0) + 1) % 30 === 0) AB.reste.sort(function (a, b) { return dC(a, cam) - dC(b, cam); }); for (var i = 0; i < (tel ? 1 : 2) && AB.reste.length; i++) { var c = AB.reste.shift(); if (O.W.dirty.has(c)) { O.W.mesh(c); O.W.dirty.delete(c); } } }
      var jour = AB.jour(), mouille = OC.eau(cam.x, cam.y, cam.z), H = innerHeight * g.renderer.getPixelRatio() / (2 * Math.tan(g.camera.fov * PI / 360));
      if (AB.neige) { AB.neige.visible = mouille && !jour; AB.uN.uC.value.copy(cam); AB.uN.uT.value = O.t; AB.uN.uH.value = H; }
      if (AB.pts) { AB.uP.uT.value = O.t; AB.uP.uH.value = H; AB.uP.uL.value = (jour ? 420 : 330) * REG.VUE; AB.uP.uK.value = Z.eclat ? Z.eclat() : 1; }
      var b = AB.baleine; if (b) { b.t -= dt; if (b.t < 0 && !b.visible && !jour && p.y < 150) { b.visible = true; b.a = alea() * TAU; b.d = -130; b.y = p.y + 30 + alea() * 22; b.cx = p.x; b.cz = p.z; AB.note(O, 190, 90, 3.2, .09, 'sine', 500); O.game.later(3.6, function () { AB.note(O, 120, 210, 2.6, .07, 'sine', 500); }); }
        if (b.visible) { b.d += dt * 7.5; var l = 26; b.position.set(b.cx - sin(b.a) * b.d + cos(b.a) * l, b.y + sin(O.t * .4) * 1.5, b.cz - cos(b.a) * b.d - sin(b.a) * l); b.rotation.set(sin(O.t * .4) * .06, b.a, 0); b.queue.rotation.x = sin(O.t * 1.1) * .4; if (b.d > 140 || jour) { b.visible = false; b.t = 50 + alea() * 60; } } }
      if (Z.update && !AB.charge) Z.update(dt, O);
      fleche(O);
      if (!jour && !AB.film && (AB.grT = (AB.grT || 20) - dt) < 0) { AB.grT = 18 + alea() * 30; AB.grince(O); }
    }
  });
  // un petit jeu à l'écran (notes, roues) : la souris est rendue au joueur, le héros ne bouge pas
  AB.fermer = function () { if (AB.panneau) AB.panneau.remove(); AB.panneau = null; AB.libre(false); };
  // rejouer une mélodie, de plus en plus longue : AB.simon(O, titre, sous-titre, tours, fin)
  AB.simon = function (O, titre, sous, tours, fin) {
    if (AB.panneau) return; var NO = [523, 659, 784, 988], suite = [], tour = 0, i = 0, bloque = true, el = document.createElement('div'); el.id = 'ab-jeu'; el.innerHTML = '<h2></h2><small></small><button class="x" type="button">✕</button><div class="ab-n"></div>'; el.children[0].textContent = titre; el.children[1].textContent = sous; el.children[2].addEventListener('click', AB.fermer); document.body.append(el); AB.panneau = el; AB.libre(true);
    var ici = function () { return AB.panneau === el; }, B = ['#ff7a6a', '#ffd34d', '#5fe0a8', '#6fb8ff'].map(function (c, n) { var b = document.createElement('button'); b.type = 'button'; b.style.background = c; b.textContent = '♪'; b.addEventListener('click', function () { if (!bloque) jouer(n); }); el.children[3].append(b); return b; });
    function son(n) { AB.note(O, NO[n], NO[n] * .998, .7, .16, 'triangle', 4000); B[n].classList.add('on'); setTimeout(function () { B[n].classList.remove('on'); }, 330); }
    function montrer() { if (!ici()) return; bloque = true; i = 0; while (suite.length < 3 + tour) suite.push(bas(alea() * 4)); suite.forEach(function (n, k) { setTimeout(function () { if (!ici()) return; son(n); if (k === suite.length - 1) setTimeout(function () { bloque = false; }, 380); }, 700 + k * 560); }); }
    function jouer(n) { son(n); if (n !== suite[i]) { bloque = true; O.son('hit'); setTimeout(montrer, 700); return; } if (++i < suite.length) return; tour++; bloque = true; setTimeout(function () { if (!ici()) return; if (tour >= tours) { AB.fermer(); fin(); } else montrer(); }, 600); }
    el.reussir = function () { AB.fermer(); fin(); }; montrer();
  };
  AB.libre = function (oui) { if (oui && document.exitPointerLock && document.pointerLockElement) document.exitPointerLock(); AB.fige = oui; };
  // le chargement avance même quand le jeu ne calcule pas : une étape par image
  (function boucle() { var f = AB.suite; if (f) { AB.suite = null; f(); } requestAnimationFrame(boucle); })();
  AB.module = M;
})();
