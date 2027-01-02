/* MEGA CHOOPS - LES HAUTES-TOURS (janvier 2027) : un deuxième quartier pour Choops-sur-Mer, avec de vrais gratte-ciel.
   Une nouvelle terre à l'est de la ville, 12 tours (de 15 à 70 mètres), deux rues, un boulevard, un parc, une placette pour la station.
   Rien de l'ancienne ville n'est modifié (ocean-ville.js) : on ajoute seulement là où il n'y avait que la mer.
   Léger : chaque tour est un « tampon » (terres-vivantes.js), construite quand on approche et retirée quand on s'éloigne ; les fenêtres
   sont des images posées sur les façades (4 dessins pour tout le quartier).
   Façades LISSES exprès : on grimpe dessus avec le pouvoir de Courant d'Air (super-heros.js). Ne rien faire dépasser en blocs.
   Les blocs commencent à y = 12. Placette -222..-214 / -322..-314 : réservée à la station de métro. Mur -168..-153, z = -290 : réservé aux graffitis.
   Branché par outils/brancher-super-heros.py, juste après commissariat.js. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC || !OC.tampon || !OC.villePlan) return;
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, rond = Math.round, h2 = OC.outils.h2;
  var CX = -172, CZ = -338, R = 60, ZN = -289;   // centre et rayon du quartier ; les tampons s'arrêtent à z = -289
  var REG = { VOIR: 330, DECOR: 170, VIE: 110 };

  // ---------- LES TOURS ----------
  // x, z : premier coin ; w, d : taille ; et : les étages en retrait [hauteur du haut (le toit est le bloc y = haut), retrait]
  // s : style de façade (0 verre, 1 pierre claire, 2 brique, 3 béton et balcons) ; c : teinte ; bloc ; face : côté de l'entrée
  var TOURS = [
    { id: 'vent', nom: 'TOUR DU VENT', x: -163, z: -341, w: 18, d: 18, et: [[55, 0], [76, 2], [90, 4]], s: 1, c: 0xfff4dc, bloc: 'MARBLE', face: 'o', enseigne: '#1e8f7a' },
    { id: 'miroir', nom: 'MIROIR', x: -199, z: -341, w: 18, d: 16, et: [[66, 0], [79, 3]], s: 0, c: 0xd4ecff, bloc: 'CONCRETE', face: 'e', enseigne: '#1f6fd0' },
    { id: 'citron', nom: 'CITRON', x: -221, z: -341, w: 15, d: 16, et: [[57, 0]], s: 3, c: 0xffeaa4, bloc: 'CONCRETE', face: 'n', enseigne: '#e0a000' },
    { id: 'brique', nom: 'LA VIEILLE BRIQUE', x: -211, z: -317, w: 14, d: 15, et: [[41, 0], [49, 2]], s: 2, c: 0xffffff, bloc: 'BRICK', face: 's', enseigne: '#b0402a' },
    { id: 'corail', nom: 'CORAIL', x: -195, z: -317, w: 15, d: 15, et: [[43, 0]], s: 3, c: 0xffcdbd, bloc: 'CONCRETE', face: 's', enseigne: '#e0553a' },
    { id: 'horizon', nom: 'HORIZON', x: -141, z: -341, w: 16, d: 16, et: [[60, 0], [69, 3]], s: 0, c: 0xd6f6ea, bloc: 'CONCRETE', face: 'n', enseigne: '#0f8f8f' },
    { id: 'zenith', nom: 'HÔTEL ZÉNITH', x: -163, z: -317, w: 16, d: 15, et: [[46, 0]], s: 1, c: 0xf4e6ff, bloc: 'MARBLE', face: 's', enseigne: '#8a3ad0' },
    { id: 'menthe', nom: 'MENTHE', x: -144, z: -317, w: 14, d: 14, et: [[37, 0]], s: 3, c: 0xcdf6da, bloc: 'CONCRETE', face: 's', enseigne: '#1f9d5a' },
    { id: 'nuage', nom: 'NUAGE', x: -199, z: -368, w: 17, d: 15, et: [[50, 0], [58, 3]], s: 0, c: 0xf2f5ff, bloc: 'CONCRETE', face: 's', enseigne: '#4a5ae0' },
    { id: 'gazette', nom: 'LA GAZETTE', x: -163, z: -368, w: 15, d: 15, et: [[47, 0], [59, 2]], s: 2, c: 0xffe8d0, bloc: 'BRICK', face: 's', enseigne: '#2a2a3a' },
    { id: 'mangue', nom: 'MANGUE', x: -145, z: -366, w: 14, d: 13, et: [[42, 0]], s: 3, c: 0xffd69a, bloc: 'CONCRETE', face: 's', enseigne: '#e07a00' },
    { id: 'bleuet', nom: 'BLEUET', x: -216, z: -364, w: 13, d: 11, et: [[35, 0]], s: 1, c: 0xd4deff, bloc: 'MARBLE', face: 's', enseigne: '#3a5ac0' }
  ];
  var N = { n: [0, -1], s: [0, 1], e: [1, 0], o: [-1, 0] };
  TOURS.forEach(function (t) {
    t.x1 = t.x + t.w - 1; t.z1 = t.z + t.d - 1; t.haut = t.et[t.et.length - 1][0]; t.toit = t.haut + 1; t.cx = t.x + t.w / 2; t.cz = t.z + t.d / 2;
    var n = N[t.face], k = t.et[t.et.length - 1][1]; t.n = n;
    // l'entrée : une petite salle derrière la façade ; l'ascenseur est au fond. En haut, on sort au coin opposé à l'entrée.
    t.porte = { x: n[0] ? (n[0] > 0 ? t.x1 + 1.5 : t.x - .5) : t.cx, z: n[1] ? (n[1] > 0 ? t.z1 + 1.5 : t.z - .5) : t.cz };
    t.asc = { x: n[0] ? (n[0] > 0 ? t.x1 - 4 : t.x + 5) : bas(t.cx) + .5, z: n[1] ? (n[1] > 0 ? t.z1 - 4 : t.z + 5) : bas(t.cz) + .5 };
    t.rx0 = t.x + k; t.rx1 = t.x1 - k; t.rz0 = t.z + k; t.rz1 = t.z1 - k; t.sortie = { x: t.rx0 + 2.5, z: t.rz0 + 2.5 };
  });
  var PARID = {}; TOURS.forEach(function (t) { PARID[t.id] = t; });
  var HT = OC.hautesTours = { TOURS: TOURS, PAR: PARID, CX: CX, CZ: CZ, R: R, STATION: [-222, -322, -214, -314], MUR: [-168, -290, -153], REG: REG };

  // ---------- LA TERRE ----------
  OC.lieu({ id: 'tours', nom: 'Les Hautes-Tours', x: CX, z: CZ, terre: { r: R, h: 22 } });
  function dedansQuartier(x, z) { return hyp(x - CX, z - CZ) < 55.5; }
  // ce qu'il y a par terre, y = 21. null = on laisse la terre comme elle est
  function rue(x, z) { return x >= -176 && x <= -168 && z <= -290 || z >= -300 && z <= -294 && x >= -262 || z >= -350 && z <= -344 && x >= -228 && x <= -117; }
  function sol(x, z, v) {
    if (x >= -176 && x <= -168 && z <= -290) {                                       // le boulevard du Vent, du nord au sud
      if (x === -176 || x === -168) return v.CONCRETE; if (z >= -301 && z <= -293 || z >= -351 && z <= -343) return z === -301 || z === -293 || z === -351 || z === -343 ? (x & 1 ? v.MARBLE : v.ROAD) : v.ROAD;
      return x === -172 && ((z % 4) + 4) % 4 < 2 ? v.LINE : v.ROAD;
    }
    if (z >= -300 && z <= -294 && x <= -120) return x === -177 || x === -167 ? (z & 1 ? v.MARBLE : v.ROAD) : z === -297 && ((x % 4) + 4) % 4 < 2 ? v.LINEX : v.ROAD;        // la rue de la Brise, d'ouest en est
    if (z >= -350 && z <= -344 && x >= -228 && x <= -117) return x === -177 || x === -167 ? (z & 1 ? v.MARBLE : v.ROAD) : z === -347 && ((x % 4) + 4) % 4 < 2 ? v.LINEX : v.ROAD;   // la rue de la Tempête
    return undefined;
  }
  function pose(B, x, z, id) { var h = B.sol(x, z); for (var y = min(h, 21); y < 21; y++) B.set(x, y, z, B.v.STONE); B.set(x, 20, z, B.v.STONE); B.set(x, 21, z, id); for (y = 22; y < 33; y++) B.set(x, y, z, 0); }
  OC.tampon({ id: 'tours-sol', x0: -236, z0: -398, x1: -110, z1: ZN, f: function (B) {
    var v = B.v, x, z, id, a;
    for (x = -236; x <= -110; x++) for (z = -398; z <= ZN; z++) {
      id = sol(x, z, v);
      var corridor = z >= -302 && z <= -292 && x < -215; if (!dedansQuartier(x, z) && !corridor && !(id && x >= -177 && x <= -167 && z > -397)) continue;
      if (id == null) {
        a = h2(x, z);
        if (corridor) id = v.CONCRETE;
        else if (z <= -370 && z >= -386 && x < -177 || z <= -370 && z >= -386 && x > -167) id = ((x + 400) % 12 === 5 || z === -378) ? v.GRAVEL : v.GRASS;             // le parc du nord
        else if (hyp(x - CX, z - CZ) > 52.5) id = v.GRASS;
        else id = (x + z * 3) % 7 === 0 && a < .5 ? v.MARBLE : v.CONCRETE;
      }
      pose(B, x, z, id);
      if (id === v.GRASS && h2(x + 7, z + 3) > .86) B.set(x, 22, z, a > .5 ? v.FLOWER_R : v.TUFT);
    }
    // les arbres du parc et des trottoirs
    [[-206, -374], [-196, -381], [-186, -374], [-160, -381], [-150, -374], [-140, -374], [-182, -382]].forEach(function (q) { arbre(B, q[0], q[1], 5); });
    [[-179, -336], [-179, -328], [-165, -345 + 2], [-179, -310], [-165, -321 + 1], [-179, -360], [-165, -360]].forEach(function (q) { if (q[1] !== -343) arbre(B, q[0], q[1], 4); });
    // le mur réservé aux graffitis, face au sud
    B.boite(-168, 22, -290, -153, 29, -290, v.CONCRETE);
  } });
  function arbre(B, x, z, h) { var v = B.v, y, a, b; for (y = 22; y < 22 + h; y++) B.set(x, y, z, v.WOOD); for (y = -1; y <= 2; y++) for (a = -2; a <= 2; a++) for (b = -2; b <= 2; b++) if (hyp(a, b, y * .9) < 2.35 && (a || b || y > 0) && B.get(x + a, 22 + h + y, z + b) <= 0) B.set(x + a, 22 + h + y, z + b, v.LEAVES); }

  // ---------- UNE TOUR ----------
  TOURS.forEach(function (t) {
    OC.tampon({ id: 'tour-' + t.id, x0: t.x - 1, z0: t.z - 1, x1: t.x1 + 1, z1: t.z1 + 1, f: function (B) {
      var v = B.v, y0 = 20, mat = v[t.bloc], i, k, x, y, z, n = t.n;
      t.et.forEach(function (e) { B.boite(t.x + e[1], y0, t.z + e[1], t.x1 - e[1], e[0], t.z1 - e[1], mat); y0 = e[0] + 1; });
      // le rez-de-chaussée : des vitrines tout autour
      for (x = t.x; x <= t.x1; x++) for (z = t.z; z <= t.z1; z++) { if (x > t.x && x < t.x1 && z > t.z && z < t.z1) continue; var u = (x === t.x || x === t.x1) ? z - t.z : x - t.x; for (y = 22; y <= 25; y++) B.set(x, y, z, y < 25 && u % 4 && u % 4 < 4 && u > 0 && u < ((x === t.x || x === t.x1) ? t.d : t.w) - 1 ? v.WINDOW : mat); }
      // la petite salle d'entrée, 7 x 6, et sa porte
      var fx = n[0] ? (n[0] > 0 ? t.x1 : t.x) : bas(t.cx), fz = n[1] ? (n[1] > 0 ? t.z1 : t.z) : bas(t.cz);
      function q(a, p) { return n[0] ? [fx - n[0] * p, fz + a] : [fx + a, fz - n[1] * p]; }   // a le long de la façade, p en profondeur
      for (i = -3; i <= 3; i++) for (k = 1; k <= 6; k++) { var c = q(i, k); B.set(c[0], 21, c[1], (i + k) & 1 ? v.MARBLE : v.GOLDBRICK); for (y = 22; y <= 25; y++) B.set(c[0], y, c[1], 0); B.set(c[0], 26, c[1], i === 0 && (k === 2 || k === 5) ? v.LAMP : mat); }
      for (i = -1; i <= 1; i++) for (y = 22; y <= 24; y++) { c = q(i, 0); B.set(c[0], y, c[1], 0); }
      for (i = -2; i <= 2; i++) for (y = 22; y <= 25; y++) { c = q(i, 7); B.set(c[0], y, c[1], abs(i) < 2 && y < 25 ? v.GOLDBRICK : v.MARBLE); }
      // le toit : un petit rebord d'un bloc, des choses différentes sur chaque tour
      for (x = t.rx0; x <= t.rx1; x++) for (z = t.rz0; z <= t.rz1; z++) if (x === t.rx0 || x === t.rx1 || z === t.rz0 || z === t.rz1) { if (x === t.rx0 || x === t.rx1 || (t.id !== 'vent')) B.set(x, t.toit, z, mat); }
      for (x = t.rx0 + 1; x < t.rx1; x++) for (z = t.rz0 + 1; z < t.rz1; z++) B.set(x, t.haut, z, t.id === 'corail' || t.id === 'menthe' ? v.GRASS : t.id === 'miroir' ? v.PLANKS : v.GRAVEL);
      B.boite(t.rx0 + 1, t.haut, t.rz0 + 1, t.rx0 + 3, t.haut, t.rz0 + 3, v.GOLDBRICK);   // la dalle dorée de l'ascenseur
      if (t.id === 'corail') { arbre(B, t.rx1 - 4, t.rz1 - 4, 3); for (i = 0; i < 9; i++) B.set(t.rx0 + 5 + i % 5, t.toit, t.rz0 + 4 + i, i & 1 ? v.FLOWER_R : v.TUFT); }
      if (t.id === 'menthe') for (i = 0; i < 3; i++) for (k = 5; k < 11; k++) { B.set(t.rx0 + k, t.haut, t.rz0 + 3 + i * 3, v.FARM); B.set(t.rx0 + k, t.toit, t.rz0 + 3 + i * 3, v.FLOWER_R); }
      if (t.id === 'citron' || t.id === 'mangue' || t.id === 'zenith') { B.boite(t.rx1 - 4, t.toit, t.rz1 - 4, t.rx1 - 2, t.toit + 2, t.rz1 - 2, mat); }
    } });
  });
  // au sud de z = -289 : la route qui relie l'ancienne ville (déjà posée par le tampon), et la placette devant le mur des graffitis
  OC.chantier(function (C) {
    var v = C.v, x, z, y; C.poser(-172, -288, -149, -279);
    for (x = -171; x <= -150; x++) for (z = -288; z <= -280; z++) { for (y = 22; y < 33; y++) C.set(x, y, z, 0); C.set(x, 20, z, v.STONE); C.set(x, 21, z, x === -171 || x === -150 || z === -280 ? v.GRASS : (x + z) & 1 ? v.CONCRETE : v.MARBLE); }
    OC.creux(-171, 22, -288, -150, 32, -280);
  }, 6);

  // =====================================================================================
  //  LES FAÇADES, LES ENSEIGNES, LES LAMPADAIRES, LA VIE
  // =====================================================================================
  var M = { id: 'tours', etat: function () { return { vu: 0 }; } }, K, O, G, T = 0, mats = [], jour, deco, feux, hal, taxis = [], promeneurs = [], lampes = [], leger = !!window.MCBasique;   // leger : mode « Blocs basiques » des vieux ordis, moitié moins de détails
  // une image de façade : 16 m x 16 m = 4 travées, 4 étages. f dessine le jour, la liste des fenêtres sert pour la nuit.
  function image(style) {
    var W = 256, c = document.createElement('canvas'), n = document.createElement('canvas'), x, y, a, b, i, j; c.width = c.height = n.width = n.height = W; a = c.getContext('2d'); b = n.getContext('2d'); b.fillStyle = '#000'; b.fillRect(0, 0, W, W);
    function r(q, col, x, y, w, h) { q.fillStyle = col; q.fillRect(x, y, w, h); }
    var fond = ['#a2afb8', '#efe9de', '#a5543c', '#e6e6e4'][style]; r(a, fond, 0, 0, W, W);
    if (style === 2) for (j = 0; j < 32; j++) for (i = -1; i < 16; i++) { r(a, ['#9c4c36', '#b06048', '#a85a40', '#8f4430'][bas(h2(i * 3 + style, j * 7) * 4)], i * 16 + (j & 1) * 8 + 1, j * 8 + 1, 14, 6); }
    if (style === 1) for (j = 0; j < 16; j++) { r(a, 'rgba(120,100,80,.16)', 0, j * 16, W, 1); r(a, 'rgba(255,255,255,.35)', 0, j * 16 + 1, W, 1); }
    for (j = 0; j < 4; j++) for (i = 0; i < 4; i++) {
      x = i * 64; y = j * 64; var al = h2(i * 5 + style * 17, j * 3 + 2), chaud = al > .42, lum = ['#ffd98a', '#ffe9b8', '#ffc870', '#bfe6ff'][bas(al * 97) % 4];
      function vitre(X, Y, w, h) { var g = a.createLinearGradient(X, Y, X + w * .6, Y + h); g.addColorStop(0, '#dff4ff'); g.addColorStop(.35, '#a9c4d2'); g.addColorStop(.36, '#8aa9b8'); g.addColorStop(1, '#64808e'); a.fillStyle = g; a.fillRect(X, Y, w, h); if (al > .7) { r(a, 'rgba(255,255,255,.55)', X, Y, w, h * (al - .6)); } if (chaud) { r(b, lum, X, Y, w, h); r(b, 'rgba(0,0,0,.35)', X, Y + h * .72, w * .4, h * .28); } else r(b, '#0a1626', X, Y, w, h); }
      if (style === 0) { vitre(x + 2, y + 3, 29, 50); vitre(x + 33, y + 3, 29, 50); r(a, '#74838e', x, y + 54, 64, 10); r(a, '#c8d8e4', x, y + 54, 64, 2); r(a, '#84929c', x, y, 2, 64); }
      else if (style === 1) { r(a, '#cfc6b6', x + 13, y + 7, 38, 48); vitre(x + 16, y + 10, 32, 40); r(a, '#fffaf0', x + 31, y + 10, 2, 40); r(a, '#fffaf0', x + 16, y + 24, 32, 2); r(a, '#ffffff', x + 10, y + 52, 44, 5); r(a, 'rgba(90,70,50,.3)', x + 10, y + 57, 44, 2); }
      else if (style === 2) { r(a, '#e8dcc8', x + 12, y + 8, 40, 5); vitre(x + 15, y + 13, 34, 38); r(a, '#f4ecdc', x + 15, y + 30, 34, 3); r(a, '#f4ecdc', x + 31, y + 13, 2, 38); r(a, '#e8dcc8', x + 11, y + 51, 42, 5); }
      else { vitre(x + 8, y + 6, 48, 40); r(a, '#ffffff', x + 31, y + 6, 3, 40); r(a, '#c2c2c0', x + 3, y + 46, 58, 14); r(a, '#f6f6f4', x + 3, y + 44, 58, 4); for (var k = 0; k < 9; k++) r(a, '#9c9c9a', x + 6 + k * 6.4, y + 49, 2, 10); }
    }
    function tex(c) { var t = new K.CanvasTex(c); t.colorSpace = 'srgb'; t.wrapS = t.wrapT = 1000; t.anisotropy = 4; return t; }
    return new K.Lambert({ map: tex(c), emissiveMap: tex(n), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true });
  }
  function facades() {
    var L = [0, 1, 2, 3].map(function () { return { p: [], n: [], u: [], c: [] }; }), col = new K.Couleur();
    TOURS.forEach(function (t) {
      var l = L[t.s], y0 = 26; col.set(t.c);
      t.et.forEach(function (e, ne) {
        var k = e[1], x0 = t.x + k - .03, x1 = t.x1 + 1 - k + .03, z0 = t.z + k - .03, z1 = t.z1 + 1 - k + .03, y1 = e[0] + 1, n = max(1, rond((y1 - y0) / 4)) / 4;
        [[x1, z0, x0, z0, 0, -1], [x0, z1, x1, z1, 0, 1], [x1, z1, x1, z0, 1, 0], [x0, z0, x0, z1, -1, 0]].forEach(function (f, i) {
          var w = rond(hyp(f[2] - f[0], f[3] - f[1]) / 4) / 4, o = (i + ne) * .25, P = [[f[0], y0, f[1], 0, 0], [f[2], y0, f[3], w, 0], [f[2], y1, f[3], w, n], [f[0], y0, f[1], 0, 0], [f[2], y1, f[3], w, n], [f[0], y1, f[1], 0, n]], ff = f[5] === 0 ? .9 : 1;
          P.forEach(function (q) { l.p.push(q[0], q[1], q[2]); l.n.push(f[4], 0, f[5]); l.u.push(q[3] + o, q[4] + ne * .5); l.c.push(col.r * ff, col.g * ff, col.b * ff); });
        });
        y0 = y1;
      });
    });
    L.forEach(function (l, i) { if (!l.p.length) return; var g = new K.Geo(); [['position', l.p, 3], ['normal', l.n, 3], ['uv', l.u, 2], ['color', l.c, 3]].forEach(function (q) { g.setAttribute(q[0], new K.Attr(new Float32Array(q[1]), q[2])); }); g.computeBoundingSphere(); var mt = mats[i] = image(i), m = new K.Mesh(g, mt); m.castShadow = false; m.receiveShadow = true; jour.add(m); });
  }
  // les reliefs fins : corniches, arêtes, réservoirs, antennes. En un seul morceau par famille.
  function reliefs() {
    var b = [], h = [], t0 = PARID.vent;
    TOURS.forEach(function (t) {
      var y0 = 26, cl = [0xd8e6f0, 0xfff8ea, 0xe8dcc8, 0xffffff][t.s];
      t.et.forEach(function (e) {
        var k = e[1], w = t.w - 2 * k, d = t.d - 2 * k, x = t.x + t.w / 2, z = t.z + t.d / 2;
        function ceinture(y, ep, s) { b.push([w + s, ep, .14, x, y, z - d / 2 - .07, cl], [w + s, ep, .14, x, y, z + d / 2 + .07, cl], [.14, ep, d + s, x - w / 2 - .07, y, z, cl], [.14, ep, d + s, x + w / 2 + .07, y, z, cl]); }
        ceinture(y0 - .15, .3, .28); ceinture(e[0] + 1.7, .6, .28); if (!leger && (t.s === 1 || t.s === 2)) for (var y = y0 + 12; y < e[0] - 5; y += 12) ceinture(y, .25, .28);
        if (t.s !== 2 && !leger) [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { b.push([.5, e[0] + 1 - y0, .5, x + q[0] * (w / 2 - .18), (y0 + e[0] + 1) / 2, z + q[1] * (d / 2 - .18), cl]); });
        y0 = e[0] + 1;
      });
      // l'auvent de la porte
      var n = t.n, px = n[0] ? (n[0] > 0 ? t.x1 + 2 : t.x - 1) : bas(t.cx) + .5, pz = n[1] ? (n[1] > 0 ? t.z1 + 2 : t.z - 1) : bas(t.cz) + .5; b.push([n[0] ? 2 : 4.4, .22, n[0] ? 4.4 : 2, px, 25.3, pz, 0xffffff], [n[0] ? 2.04 : 4.44, .1, n[0] ? 4.44 : 2.04, px, 25.15, pz, parseInt(t.enseigne.slice(1), 16)]);
      // la petite cabine de l'ascenseur sur le toit : deux montants dorés
      b.push([.14, 2.6, .14, t.rx0 + 1.1, t.toit + 1.3, t.rz0 + 1.1, 0xffc93a], [.14, 2.6, .14, t.rx0 + 3.9, t.toit + 1.3, t.rz0 + 1.1, 0xffc93a], [3, .2, .5, t.rx0 + 2.5, t.toit + 2.7, t.rz0 + 1.2, 0xffc93a]);
    });
    function cuve(x, y, z, c) { for (var i = 0; i < 4; i++) b.push([.25, 2.2, .25, x + (i & 1 ? 1 : -1), y + 1.1, z + (i & 2 ? 1 : -1), 0x4a3a30]); b.push([3, 2.6, 2.1, x, y + 3.4, z, c], [2.1, 2.6, 3, x, y + 3.4, z, c], [3.1, .16, 2.2, x, y + 2.7, z, 0x5a5a64], [3.1, .16, 2.2, x, y + 4.1, z, 0x5a5a64], [2.5, .5, 2.5, x, y + 4.9, z, 0x6a5a50], [1.3, .5, 1.3, x, y + 5.3, z, 0x6a5a50]); }
    var q = PARID.brique; cuve(q.rx1 - 2.5, q.toit, q.rz1 - 2.5, 0x9a6a44); q = PARID.gazette; cuve(q.rx1 - 2.5, q.toit, q.rz1 - 2.5, 0x8a5a3a);
    function antenne(t, H) { var x = t.rx1 - 2.5, z = t.rz1 - 2.5; b.push([.3, H, .3, x, t.toit + H / 2, z, 0xd8dce4], [1.6, .12, .12, x, t.toit + H * .55, z, 0xd8dce4], [.12, .12, 1.2, x, t.toit + H * .75, z, 0xd8dce4]); h.push([.4, .4, .4, x, t.toit + H + .2, z, 0xff3a3a]); }
    antenne(PARID.horizon, 7); antenne(PARID.nuage, 6); antenne(PARID.citron, 5);
    q = PARID.miroir; var cx = (q.rx0 + q.rx1 + 1) / 2 + 1, cz = (q.rz0 + q.rz1 + 1) / 2 + 1; b.push([6, .06, 6, cx, q.haut + 1.04, cz, 0x3a4254], [.5, .04, 3, cx - 1, q.haut + 1.09, cz, 0xffffff], [.5, .04, 3, cx + 1, q.haut + 1.09, cz, 0xffffff], [1.6, .04, .5, cx, q.haut + 1.09, cz, 0xffffff]);
    q = PARID.zenith; b.push([6, .1, 4, q.rx0 + 8, q.toit + .06, q.rz0 + 9, 0x35b8e8], [6.6, .3, .3, q.rx0 + 8, q.toit + .15, q.rz0 + 7, 0xffffff], [6.6, .3, .3, q.rx0 + 8, q.toit + .15, q.rz0 + 11, 0xffffff], [.3, .3, 4, q.rx0 + 4.9, q.toit + .15, q.rz0 + 9, 0xffffff], [.3, .3, 4, q.rx0 + 11.1, q.toit + .15, q.rz0 + 9, 0xffffff]);
    // les lampadaires, les bancs, les kiosques
    [[-177.5, -306], [-166.5, -306], [-177.5, -322], [-166.5, -330], [-177.5, -338], [-166.5, -356], [-177.5, -366], [-166.5, -376], [-177.5, -386], [-166.5, -390], [-240, -301.6], [-226, -301.6], [-204, -301.4], [-186, -301.4], [-150, -301.4], [-132, -301.4], [-212, -342.6], [-190, -351.4], [-150, -342.6], [-130, -351.4], [-212, -351.4], [-160, -283], [-154, -283]].forEach(function (l) { b.push([.18, 4.4, .18, l[0], 24.2, l[1], 0x2f3a44], [.5, .3, .5, l[0], 22.15, l[1], 0x2f3a44], [.7, .12, .7, l[0], 26.9, l[1], 0x2f3a44]); h.push([.42, .5, .42, l[0], 26.6, l[1], 0xfff0c0]); lampes.push(l); });
    [[-190, -377, 0], [-202, -379.5, 1], [-155, -377, 0], [-146, -379.5, 1]].forEach(function (l) { var s = l[2] ? -1 : 1; b.push([2, .12, .6, l[0], 22.5, l[1], 0xa8683a], [2, .5, .1, l[0], 22.85, l[1] + .3 * s, 0xa8683a], [.12, .5, .5, l[0] - .8, 22.25, l[1], 0x2f3a44], [.12, .5, .5, l[0] + .8, 22.25, l[1], 0x2f3a44]); });
    b.push([2.6, 2.2, 1.8, -181.5, 23.1, -353.5, 0x1e8f7a], [2.9, .2, 2.2, -181.5, 24.3, -353.5, 0xffe9a8], [2.2, .8, .06, -181.5, 23.5, -352.58, 0xfff6e0], [2.4, .12, .5, -181.5, 22.95, -352.4, 0xffe9a8]);   // le kiosque à journaux
    // la grande girouette de la Tour du Vent : un pied, elle tourne (voir update)
    var cxv = t0.cx, czv = t0.cz; b.push([2.4, .5, 2.4, cxv, t0.toit + .25, czv, 0xc8743a], [.4, 5.4, .4, cxv, t0.toit + 2.9, czv, 0xc8743a]);
    deco = new K.Group(); K.Ln(deco, b); deco.traverse(function (o) { o.castShadow = false; }); jour.add(deco);
    var tmp = new K.Group(); K.Ln(tmp, h); tmp.traverse(function (o) { if (o.isMesh) { o.material = new K.Basic({ vertexColors: !!o.geometry.attributes.color, color: 0xffffff }); feux = o; } o.castShadow = false; }); jour.add(tmp);
    M.girouette = new K.Group(); M.girouette.position.set(cxv, t0.toit + 5.6, czv); var C = 0xd88a4a, V = 0x2fb89a; K.Ln(M.girouette, [[5.4, .22, .16, 0, 0, 0, C], [.9, .9, .18, -2.9, 0, 0, V, 0, 0, PI / 4], [1.5, 1.3, .14, 2.5, 0, 0, V], [1.1, .9, .3, .2, .9, 0, C], [.7, .7, .3, -.5, 1.5, 0, C], [.3, .2, .2, -1, 1.5, 0, 0xffd34d], [.9, 1, .12, 1, 1.2, 0, V, 0, 0, -.5], [.3, .3, .2, -.5, 2, 0, 0xe0553a]]); jour.add(M.girouette);
  }
  // la nuit : une flaque de lumière sous chaque lampadaire, et les vitrines du rez-de-chaussée éclairées (un seul dessin)
  function lueurs() {
    var c = document.createElement('canvas'), x, g, p = [], u = []; c.width = 128; c.height = 64; x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 128, 64); g = x.createRadialGradient(32, 32, 2, 32, 32, 31); g.addColorStop(0, '#ffdca0'); g.addColorStop(.5, '#6a5028'); g.addColorStop(1, '#000000'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    for (var i = 0; i < 4; i++) { x.fillStyle = i ? '#d8a860' : '#000000'; x.fillRect(64 + i * 16, 0, 16, 64); x.fillStyle = '#5a4424'; x.fillRect(79 + i * 16, 0, 1, 64); }
    function quad(a, b, e, f, u0, v0, u1, v1) { [[a, u0, v0], [b, u1, v0], [e, u1, v1], [a, u0, v0], [e, u1, v1], [f, u0, v1]].forEach(function (q) { p.push(q[0][0], q[0][1], q[0][2]); u.push(q[1], q[2]); }); }
    lampes.forEach(function (l) { var R0 = 4.2, X = l[0], Z = l[1], y = 22.04; quad([X - R0, y, Z + R0], [X + R0, y, Z + R0], [X + R0, y, Z - R0], [X - R0, y, Z - R0], .01, .02, .49, .98); });
    TOURS.forEach(function (t) { [[t.x, t.z - .05, 1, 0, t.w], [t.x, t.z1 + 1.05, 1, 0, t.w], [t.x - .05, t.z, 0, 1, t.d], [t.x1 + 1.05, t.z, 0, 1, t.d]].forEach(function (f, n) { var porte = t.n[0] ? (t.n[0] > 0 ? 3 : 2) : t.n[1] > 0 ? 1 : 0, L = f[4], m = bas(L / 2); for (var i = 0; i + 4 < L; i += 4) { if (n === porte && i + 3 >= m - 1 && i <= m + 1) continue; var a = f[0] + f[2] * i, b = f[1] + f[3] * i, e = f[0] + f[2] * (i + 4), h = f[1] + f[3] * (i + 4); quad([a, 22, b], [e, 22, h], [e, 25, h], [a, 25, b], .5, .05, 1, .95); } }); });
    var q = new K.Geo(), tx = new K.CanvasTex(c); tx.colorSpace = 'srgb'; q.setAttribute('position', new K.Attr(new Float32Array(p), 3)); q.setAttribute('uv', new K.Attr(new Float32Array(u), 2)); q.computeBoundingSphere(); hal = new K.Mesh(q, new K.Basic({ map: tx, transparent: true, opacity: 0, blending: 2, depthWrite: false, side: 2 })); hal.visible = false; hal.castShadow = false; hal.renderOrder = 1; jour.add(hal);
  }
  function enseignes() {
    var W = 1024, H = 512, c = document.createElement('canvas'), x; c.width = W; c.height = H; x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; var p = [], u = [];
    TOURS.forEach(function (t, i) {
      var cx = i % 3, cy = bas(i / 3), X = cx * 341, Y = cy * 128; x.fillStyle = t.enseigne; x.fillRect(X + 4, Y + 20, 333, 88); x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.strokeRect(X + 10, Y + 26, 321, 76); x.fillStyle = '#ffffff'; var s = 58; do { x.font = '900 ' + s + 'px Nunito, Arial, sans-serif'; s -= 3; } while (x.measureText(t.nom).width > 295); x.fillText(t.nom, X + 170, Y + 66);
      // une enseigne au-dessus de la porte, une en haut de la tour, du côté de l'entrée et de l'autre côté
      var n = t.n, e0 = t.et[0], L = min(t.w, t.d) * .8, hE = L * .264;
      [[1, 27.6, 0], [1, e0[0] - 1.5, 0], [-1, e0[0] - 1.5, 0]].forEach(function (q, k) {
        var s = q[0], w = k ? L : 6, h = k ? hE : 1.6, nx = n[0] * s, nz = n[1] * s, px = nx ? (nx > 0 ? t.x1 + 1.24 : t.x - .24) : t.cx, pz = nz ? (nz > 0 ? t.z1 + 1.24 : t.z - .24) : t.cz, dx = nz, dz = -nx, a = [px - dx * w / 2, pz - dz * w / 2], b = [px + dx * w / 2, pz + dz * w / 2], y0 = q[1] - h / 2, y1 = q[1] + h / 2;
        var u0 = (X + 4) / W, u1 = (X + 337) / W, v1 = 1 - (Y + 20) / H, v0 = 1 - (Y + 108) / H;
        p.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]); u.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
      });
    });
    var g = new K.Geo(), tx = new K.CanvasTex(c); tx.colorSpace = 'srgb'; tx.anisotropy = 4; g.setAttribute('position', new K.Attr(new Float32Array(p), 3)); g.setAttribute('uv', new K.Attr(new Float32Array(u), 2)); g.computeBoundingSphere(); M.ens = new K.Mesh(g, new K.Basic({ map: tx, side: 2 })); M.ens.castShadow = false; jour.add(M.ens);
  }
  // ---------- la circulation : 3 taxis qui font le tour du pâté de maisons et s'arrêtent devant les gens ----------
  var TOUR = [[-173.8, -298.4], [-173.8, -345.6], [-226, -345.6], [-226, -348.4], [-173.8, -348.4], [-173.8, -392], [-170.2, -392], [-170.2, -348.4], [-120, -348.4], [-120, -345.6], [-170.2, -345.6], [-170.2, -295.6], [-236, -295.6], [-236, -298.4]];
  function taxi(i) {
    var m = new K.Group(), c = [0xffc81e, 0x2fb89a, 0xff7a4a][i], N0 = 0x1c1e24, b = [[1.7, .55, 3.8, 0, .7, 0, c], [1.5, .55, 1.9, 0, 1.22, .15, 0x26323e], [1.54, .12, 1.7, 0, 1.54, .15, c], [.8, .22, .34, 0, 1.7, .1, 0xffffff], [1.72, .12, 3.82, 0, .5, 0, 0xf4f4f4], [.34, .2, .06, -.55, .78, -1.92, 0xfff6d0], [.34, .2, .06, .55, .78, -1.92, 0xfff6d0], [.3, .18, .06, -.6, .78, 1.92, 0xd8202a], [.3, .18, .06, .6, .78, 1.92, 0xd8202a]];
    [[-.8, -1.2], [.8, -1.2], [-.8, 1.2], [.8, 1.2]].forEach(function (q) { b.push([.22, .66, .46, q[0], .34, q[1], N0], [.22, .46, .66, q[0], .34, q[1], N0], [.25, .26, .26, q[0], .34, q[1], 0xd8dce4]); });
    K.Ln(m, b); m.userData.mcHD = 1; jour.add(m); var j = [0, 5, 10][i]; return { m: m, i: (j + 1) % TOUR.length, x: TOUR[j][0], z: TOUR[j][1], v: 0, yaw: 0, c: 0 };
  }
  function rouler(t, dt, p) {
    var q = TOUR[t.i], ax = q[0] - t.x, az = q[1] - t.z, l = hyp(ax, az), dx = p.x - t.x, dz = p.z - t.z, dv = (dx * ax + dz * az) / (l || 1), cote = abs(dx * az - dz * ax) / (l || 1), stop = p.y < 25 && dv > 0 && dv < 7 && cote < 2;
    taxis.forEach(function (o) { if (o === t) return; var ex = o.x - t.x, ez = o.z - t.z, e = (ex * ax + ez * az) / (l || 1); if (e > 0 && e < 6 && abs(ex * az - ez * ax) / (l || 1) < 1.6) stop = true; });
    if (stop && t.v > 2 && dv < 7 && T > (t.k || 0) && p.y < 25) { t.k = T + 5; O.son('click', { vol: .4, pitch: .6 }); }
    t.v += ((stop ? 0 : min(7, 2 + l * .8)) - t.v) * min(1, dt * (stop ? 7 : 1.4)); if (l < t.v * dt + .15) { t.i = (t.i + 1) % TOUR.length; return; }
    t.x += ax / l * t.v * dt; t.z += az / l * t.v * dt; var w = Math.atan2(-ax, -az) - t.yaw; t.yaw += Math.atan2(sin(w), cos(w)) * min(1, dt * 5); t.m.position.set(t.x, 22, t.z); t.m.rotation.y = t.yaw;
    if (!G.player.vehicle && p.y < 23.4) { var c = cos(t.yaw), s = sin(t.yaw), lx = dx * c - dz * s, lz = dx * s + dz * c; if (abs(lx) < 1.15 && abs(lz) < 2.2) { if (1.15 - abs(lx) < 2.2 - abs(lz)) { var k = (lx < 0 ? -1.15 : 1.15) - lx; p.x += k * c; p.z -= k * s; } else { k = (lz < 0 ? -2.2 : 2.2) - lz; p.x += k * s; p.z += k * c; } } }
  }
  var BLABLA = [
    ['Madame Vertige', '🧣', { haut: 0x1e8f7a, cheveux: 0xe0e0e6, chignon: 1 }, [-179.5, -318], 'J\'habite au 15e étage, et j\'ai peur de l\'ascenseur. Alors je prends l\'ascenseur les yeux fermés.'],
    ['Basile le laveur de vitres', '🧽', { haut: 0x3a8ad0, chapeau: 'casque', couleurChapeau: 0xffd23b }, [-165, -322.5], 'J\'ai 2 348 fenêtres à laver. Quand j\'ai fini la dernière, la première est déjà sale !'],
    ['Joséphine', '🎈', { haut: 0xff7a9a, taille: .75, couettes: 1 }, [-192, -379.8], 'Mon ballon s\'est envolé hier. Et ce matin, il était accroché à ma fenêtre, avec un nœud tout neuf ! Qui a fait ça ?'],
    ['Monsieur Pressé', '💼', { haut: 0x3a3a4a, moustache: 0x1a1622 }, [-150, -302.3], 'Pas le temps ! Je suis en retard à mon cours de lenteur !']];

  M.init = function (o) {
    O = o; K = O.K; G = O.game; jour = new K.Group(); O.racine.add(jour); facades(); reliefs(); enseignes(); if (!leger) lueurs(); for (var i = 0; i < (leger ? 1 : 3); i++) taxis.push(taxi(i));
    BLABLA.forEach(function (b, i) { promeneurs.push(O.pnj({ id: 'ht-' + i, nom: b[0], ico: b[1], col: '#1e8f7a', pitch: [1.2, .8, 1.6, 1][i], look: b[2], x: b[3][0], y: 22, z: b[3][1], yaw: [PI / 2, -PI / 2, PI, 0][i], parler: function (n) { n.dire(b[4]); } })); });
  };
  M.update = function (dt) {
    T += dt; M.tic = (M.tic || 0) + 1; var p = G.player.pos, d = hyp(p.x - CX, p.z - CZ), v = d < REG.VOIR; jour.visible = v; if (!v) { promeneurs.forEach(function (n) { n.visible = false; }); return; }
    M.girouette.rotation.y = sin(T * .23) * 1.6 + sin(T * .9) * .15;
    if (M.tic % 10 === 1) {
      var n = G.night || 0, k = max(0, min(1, (n - .2) * 2)); mats.forEach(function (m) { m.emissiveIntensity = k * .95; }); M.ens.material.color.setScalar(.82 + k * .35); if (feux) feux.material.color.setScalar(.42 + k * 1.4); if (hal) { hal.visible = k > .05 && d < REG.DECOR; hal.material.opacity = k * .6; }
      deco.visible = feux.visible = d < REG.DECOR; taxis.forEach(function (t) { t.m.visible = d < REG.VIE; }); promeneurs.forEach(function (q) { q.visible = hyp(p.x - q.x, p.z - q.z) < 42; });
      if (!M.s.vu && d < 62 && O.I.mode === 'playing' && O.talk <= 0) { M.s.vu = 1; O.popup({ title: 'LES HAUTES-TOURS', text: '🏙️ La ville s\'agrandit : 12 tours, et un ascenseur doré dans chacune', sub: 'On dit que quelqu\'un se promène là-haut, sur les toits...', color: '#7fe8d0', legendary: true }); O.son('victory'); O.sauver(); }
    }
    if (d < REG.VIE) for (var i = 0; i < taxis.length; i++) rouler(taxis[i], min(dt, .05), p);
    // les ascenseurs
    if (!G.player.vehicle && d < 62 && !O.enFondu) for (i = 0; i < TOURS.length; i++) {
      var t = TOURS[i], h = null; if (p.y < 25 && hyp(p.x - t.asc.x, p.z - t.asc.z) < 2) h = 1; else if (abs(p.y - t.toit) < 1.5 && hyp(p.x - t.sortie.x, p.z - t.sortie.z) < 1.6) h = 0; if (h == null) continue;
      if (O.pressE(h ? 'ascenseur : monter sur le toit 🛗' : 'ascenseur : descendre dans le hall 🛗')) (function (t, h) { O.son('gate', { vol: .35, pitch: 1.5 }); O.fondu(function () { if (h) O.tp(t.sortie.x, t.toit + .05, t.sortie.z, -PI * .75); else O.tp(t.asc.x, 22.05, t.asc.z, t.n[0] ? (t.n[0] > 0 ? -PI / 2 : PI / 2) : t.n[1] > 0 ? PI : 0); }); })(t, h); break;
    }
  };
  HT.module = M; OC.module(M);
})();
