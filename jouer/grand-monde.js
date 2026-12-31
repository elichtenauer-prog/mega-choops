/* MEGA CHOOPS - Le Grand Monde (décembre 2026)
   Le jeu environ 2 fois plus grand, sans rien déplacer de ce qui existe :
   - un anneau de terrain autour de la carte du bas (7 pays, un grand circuit, des routes de liaison),
   - une couronne autour de chaque île du ciel,
   - des routes plus larges (et plus de vitesse sur le bitume),
   - de petites missions dans les nouveaux lieux.
   RÈGLE D'OR : on n'écrit que là où il n'y avait rien (ou de l'herbe au bord d'une route).
   Les parties déjà jouées (dont celle de Paul) gardent donc leurs blocs à la même place.
   Branché dans jouer/index.html par outils/brancher-grand-monde.py. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, RAD = Math.PI / 180, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, rond = Math.round, bas = Math.floor;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    SOL: 22,                 // hauteur du sol de la carte du bas
    BORD: 294,               // rayon du nouvel anneau (l'ancienne carte s'arrêtait vers 200)
    CIRCUIT: 262,            // rayon du Grand Circuit
    DEMI_CIRCUIT: 4,         // demi-largeur du circuit (4 = 9 blocs de bitume)
    DEMI_LIAISON: 3,         // routes entre l'ancienne route ronde et le circuit
    DEMI_ANCIEN: 3,          // les anciennes routes passent de 5 à 7 blocs de large
    LIAISONS: [-90, 0, 55, 180], // angles des routes de liaison (0 = est, 90 = sud)
    COURONNE: 1.42,          // rayon des îles du ciel multiplié par (1.42 = surface x 2)
    VITESSE_ROUTE: 1.2,      // vitesse max sur le bitume (x), à multiplier par celle des voitures de la boutique
    VITESSE_CIRCUIT: 1.3,    // sur le Grand Circuit
    BROUILLARD: true,        // ne pas dessiner ce qui est entièrement caché par le brouillard
    TEMPS_OR: 65,            // secondes pour la coupe en or du Grand Prix
    LIMITE: 345              // rayon où les véhicules font demi-tour (290 avant)
  };
  // bosses du bord et du circuit : on contourne la base militaire (sud-ouest) et la jungle (nord-est)
  var LOBES = [{ a: 125, large: 36, bord: 44, circuit: 48 }, { a: -46, large: 29, bord: 24, circuit: 22 }, { a: 6, large: 13, bord: 14, circuit: 0 }, { a: -128, large: 16, bord: 12, circuit: 0 }];

  // ---------- hasard et bruit, séparés de ceux du jeu (ne décalent rien d'existant) ----------
  function hasard(graine) { var t = graine >>> 0; return function () { t = t + 0x6D2B79F5 >>> 0; var e = t; e = Math.imul(e ^ e >>> 15, e | 1); e ^= e + Math.imul(e ^ e >>> 7, e | 61); return ((e ^ e >>> 14) >>> 0) / 4294967296; }; }
  function h2(a, b) { var e = a * 374761393 + b * 668265263 | 0; e = Math.imul(e ^ e >>> 13, 1274126177); return ((e ^ e >>> 16) >>> 0) / 4294967296; }
  function bruit(a, b) {
    var e = bas(a), s = bas(b), n = a - e, i = b - s, o = n * n * (3 - 2 * n), r = i * i * (3 - 2 * i), l = h2(e, s), h = h2(e + 1, s), c = h2(e, s + 1), f = h2(e + 1, s + 1);
    return (l + (h - l) * o + (c - l) * r + (l - h - c + f) * o * r) * 2 - 1;
  }
  function fbm(a, b) { return bruit(a, b) * .6 + bruit(a * 2.1, b * 2.1) * .3 + bruit(a * 4.3, b * 4.3) * .1; }
  function lisse(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function ecart(a, b) { var d = (a - b) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; }
  function angle(x, z) { return Math.atan2(z, x) / RAD; }
  function bosse(th, quoi) { var s = 0; for (var i = 0; i < LOBES.length; i++) { var L = LOBES[i]; s += L[quoi] * lisse(1 - Math.abs(ecart(th, L.a)) / L.large); } return s; }
  function rayonCircuit(th) { return REG.CIRCUIT + bosse(th, 'circuit'); }
  function rayonBord(x, z) { return REG.BORD + 8 * bruit(x * .012 + 40, z * .012) + bosse(angle(x, z), 'bord'); }
  function polaire(th, r) { return { x: rond(cos(th * RAD) * r), z: rond(sin(th * RAD) * r) }; }

  // ---------- les 7 pays de l'anneau (angles en degrés, 0 = est, 90 = sud) ----------
  var PAYS = [
    { id: 'plage', nom: 'Plage des Coquillages', de: -22, a: 35 },
    { id: 'ferme', nom: 'Champs des Tournesols', de: 35, a: 96 },
    { id: 'sapins', nom: 'Bois des Sapins', de: 96, a: 163 },
    { id: 'champis', nom: 'Bois des Champignons Géants', de: 163, a: 212 },
    { id: 'monts', nom: 'Pics des Neiges', de: 212, a: 262 },
    { id: 'dunes', nom: 'Désert des Dunes', de: 262, a: 294 },
    { id: 'jungle', nom: 'Lisière de la Jungle', de: 294, a: 338 }
  ];
  function pays(x, z) {
    var th = angle(x, z) + 5 * bruit(x * .045 + 7, z * .045); th = ((th % 360) + 360) % 360;
    for (var i = 0; i < PAYS.length; i++) { var p = PAYS[i], d = p.de, f = p.a; if (d < 0) { if (th >= d + 360 || th < f) return { p: p, bord: Math.min(ecart(th, d) , f - (th > 180 ? th - 360 : th)) }; } else if (th >= d && th < f) return { p: p, bord: Math.min(th - d, f - th) }; }
    return { p: PAYS[0], bord: 0 };
  }

  // ---------- lieux (posés à plat) ----------
  var LIEUX = [
    { id: 'phare', nom: 'Phare du Bout du Monde', th: 6, r: 291, plat: 9 },
    { id: 'lagon', nom: 'Lagon Turquoise', th: -9, r: 226, plat: 0, eau: 15 },
    { id: 'paddock', nom: 'Départ du Grand Circuit', th: 22, r: 243, plat: 13 },
    { id: 'ferme', nom: 'Ferme de Mamie Tournesol', th: 68, r: 231, plat: 17 },
    { id: 'scierie', nom: 'Cabane du Bûcheron', th: 159, r: 236, plat: 9 },
    { id: 'camping', nom: 'Camping des Champignons', th: 187, r: 238, plat: 11 },
    { id: 'pic', nom: 'Pic des Neiges', th: -128, r: 287, plat: 0 },
    { id: 'temple', nom: 'Pyramide des Dunes', th: -84, r: 234, plat: 14 },
    { id: 'cabane', nom: 'Cabane Perchée', th: -21, r: 224, plat: 8 }
  ];
  LIEUX.forEach(function (l) { var p = polaire(l.th, l.r); l.x = p.x; l.z = p.z; });
  function lieu(id) { for (var i = 0; i < LIEUX.length; i++) if (LIEUX[i].id === id) return LIEUX[i]; return null; }

  var GM = window.MCGrandMonde = { version: 1, REG: REG, LIEUX: LIEUX, PAYS: PAYS, outils: { hasard: hasard, bruit: bruit, fbm: fbm, rayonCircuit: rayonCircuit, rayonBord: rayonBord, polaire: polaire, angle: angle } };

  // =====================================================================================
  //  1. LE TERRAIN (appelé une fois, juste après la création du monde d'origine)
  // =====================================================================================
  GM.terrain = function (W, meta, K) {
    var t0 = Date.now(), v = K.blocs, SOL = REG.SOL, rnd = hasard(20261224);
    var get = function (x, y, z) { return W.get(x, y, z); }, set = function (x, y, z, id) { W.setRaw(x, y, z, id); };
    var solide = function (id) { return id > 0 && id < 100; };
    var NAT = {}; [v.GRASS, v.DIRT, v.STONE, v.SAND, v.IRON, v.SNOW, v.ICE, v.GRAVEL, v.MOSS, v.MAGMA, v.LEAVES, v.WOOD, v.JLEAVES, v.BARK, v.TUFT, v.FLOWER_R, v.FLOWER_Y, v.FLOWER_B].forEach(function (b) { NAT[b] = 1; });
    var naturel = function (id) { return !id || NAT[id] === 1; };
    var stats = { anneau: 0, couronnes: 0, routes: 0, elargi: 0, arbres: 0 };

    // --- ce qui existait avant nous : une grille de la carte du bas (y de 0 à 63) ---
    var G = 416, N = G * 2, occ = new Uint8Array(N * N), haut = new Int16Array(N * N).fill(-1);
    var ix = function (x, z) { return (z + G) * N + (x + G); };
    W.chunks.forEach(function (c) {
      if (c.cy > 1 || c.cy < 0) return; var x0 = c.cx * 32, z0 = c.cz * 32, y0 = c.cy * 32, d = c.data;
      if (x0 < -G || z0 < -G || x0 + 32 > G || z0 + 32 > G) return;
      for (var y = 0; y < 32; y++) for (var z = 0; z < 32; z++) { var o = (y * 32 + z) * 32; for (var x = 0; x < 32; x++) { var b = d[o + x]; if (b) { var k = ix(x0 + x, z0 + z); occ[k] = 1; if (b < 100 && y0 + y > haut[k]) haut[k] = y0 + y; } } }
    });
    var dansGrille = function (x, z) { return x >= -G && x < G && z >= -G && z < G; };
    var libre = function (x, z) { return dansGrille(x, z) && !occ[ix(x, z)]; };
    var villes = meta.towns || [], base = meta.base;
    var enVille = function (x, z, marge) { for (var i = 0; i < villes.length; i++) if (hyp(x - villes[i].x, z - villes[i].z) < villes[i].r + marge) return true; return false; };
    var enBase = function (x, z) { return !!base && Math.max(Math.abs(x - base.x), Math.abs(z - base.z)) < (base.half || 60) + 16; };

    // --- une route, tracée comme celles du jeu (même dessin, même bordure), mais prudente ---
    var routes = new Map(); // "x,z" -> y, pour tout ce qu'on pose comme route
    function adoucir(P, tours) {
      for (var r = 0; r < (tours || 3); r++) {
        var A = [P[0]];
        for (var i = 0; i < P.length - 1; i++) { var j = P[i], l = P[i + 1]; if (i > 0) A.push(j.map(function (n, c) { return n * .75 + l[c] * .25; })); if (i < P.length - 2) A.push(j.map(function (n, c) { return n * .25 + l[c] * .75; })); }
        A.push(P[P.length - 1]); P = A;
      }
      return P;
    }
    function cellules(P, demi, boucle) {
      var A = new Map(), n = P.length;
      for (var N2 = 0; N2 < n - 1; N2++) {
        var X = P[N2][0], ot = P[N2][1], _t = P[N2][2], Lt = P[N2 + 1][0], Dt = P[N2 + 1][1], Gt = P[N2 + 1][2], At = hyp(Lt - X, Gt - _t); if (At < 1e-6) continue;
        var Xt = (Lt - X) / At, Yt = (Gt - _t) / At, jt = Math.abs(Yt) > Math.abs(Xt) ? v.LINE : v.LINEX, Wt = demi + 3;
        for (var Vt = bas(Math.min(X, Lt)) - Wt; Vt <= Math.ceil(Math.max(X, Lt)) + Wt; Vt++) for (var ne = bas(Math.min(_t, Gt)) - Wt; ne <= Math.ceil(Math.max(_t, Gt)) + Wt; ne++) {
          var pe = Vt + .5 - X, je = ne + .5 - _t, Ce = pe * Xt + je * Yt, Cn = Math.max(0, Math.min(At, Ce)), Pn = hyp(pe - Xt * Cn, je - Yt * Cn);
          var bout = !boucle && (Ce < 0 && N2 === 0 || Ce > At && N2 === n - 2);
          if (Pn > demi + 1.5 || bout && Math.abs(Ce - Cn) > 1.5) continue;
          var Ws = rond(ot + (Dt - ot) * (Cn / At)), cle = Vt + ',' + ne, n0 = A.get(cle);
          if (!n0 || Pn < n0.score) A.set(cle, { x: Vt, z: ne, y: Ws, pp: Pn, score: Pn, along: jt, t: Cn, seg: N2 });
        }
      }
      for (var tour = 0; tour < 30; tour++) {
        var change = false;
        A.forEach(function (c) { var m = Infinity; [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { var q = A.get((c.x + d[0]) + ',' + (c.z + d[1])); if (q && q.y < m) m = q.y; }); if (c.y > m + 1) { c.y = m + 1; change = true; } });
        if (!change) break;
      }
      return A;
    }
    // sol : route posée par terre (carte du bas). ciel : route en l'air avec dessous, murets et lampes.
    // un arbre sur le tracé d'une nouvelle route : on l'enlève en entier (tronc et feuillage), pas de tronc coupé
    function abattre(x, y, z) {
      for (var dx = -3; dx <= 3; dx++) for (var dz = -3; dz <= 3; dz++) for (var dy = -1; dy <= 12; dy++) { var b = get(x + dx, y + dy, z + dz); if (b === v.LEAVES || b === v.JLEAVES || (b === v.WOOD || b === v.BARK) && Math.abs(dx) <= 1 && Math.abs(dz) <= 1) set(x + dx, y + dy, z + dz, 0); }
    }
    function route(P, o) {
      o = o || {}; var demi = o.demi || 2, ancien = o.ancien || 0, n = 0;
      if (P.length > 2 && !o.brut) P = adoucir(P);
      var A = cellules(P, demi, o.boucle), lampes = [];
      A.forEach(function (c, cle) {
        var x = c.x, z = c.z, y = c.y, pp = c.pp, bord = pp > demi + .5, ici = get(x, y, z);
        var dejaRoute = ici === v.ROAD || ici === v.LINE || ici === v.LINEX;
        if (o.sol) {
          if (dejaRoute) { routes.set(cle, y); return; }
          if (o.horsVilles && (enVille(x, z, 6) || enBase(x, z))) return;
          if (ici === v.CONCRETE && bord) { routes.set(cle, y); return; }
          if (ici && ici !== v.CONCRETE && !naturel(ici)) return;
          if (ici === v.WATER || get(x, y - 1, z) === v.WATER || get(x, y + 1, z) === v.WATER) return;   // jamais dans l'eau d'un lac
          for (var h = 1; h <= 9; h++) { var bh = get(x, y + h, z); if (!naturel(bh)) return; if (o.horsVilles && (bh === v.WOOD || bh === v.BARK)) return; }
          if (o.horsVilles && ici === v.SAND) return;   // un mur, une maison, une lampe : on n'y touche pas (ni un tronc au bord d'une vieille route)
          for (h = 1; h <= 9; h++) { bh = get(x, y + h, z); if (bh === v.WOOD || bh === v.BARK) { abattre(x, y + h, z); break; } }
          if (ici === v.CONCRETE && !naturel(get(x, y - 1, z)) && get(x, y - 1, z) !== v.CONCRETE) return;
          if (!solide(get(x, y - 1, z))) { if (occ[ix(x, z)] && haut[ix(x, z)] < y - 3) return; set(x, y - 1, z, v.DIRT); }
          set(x, y, z, bord ? v.CONCRETE : pp <= .5 ? c.along : v.ROAD);
          for (h = 1; h <= 9; h++) if (get(x, y + h, z)) set(x, y + h, z, 0);
          routes.set(cle, y); n++;
        } else {
          var vieuxBord = pp > ancien + .5 && pp <= ancien + 1.5, neuf = pp > ancien + 1.5;
          if (neuf) { for (var h2b = 0; h2b <= 5; h2b++) { var b = get(x, y + h2b, z); if (b && !naturel(b) && b !== v.SAND) return; } }
          var vide = !solide(get(x, y - 2, z)) && !solide(get(x, y - 3, z));
          set(x, y - 1, z, v.CONCRETE); set(x, y, z, bord ? v.CONCRETE : pp < .5 ? c.along : v.ROAD);
          for (var k = 1; k <= 9; k++) { var q = get(x, y + k, z); if (!q || q === v.GOLD) continue; if (neuf ? naturel(q) || q === v.SAND : true) set(x, y + k, z, 0); }
          if (bord && o.murs && vide && c.score === pp) { set(x, y + 1, z, v.CONCRETE); set(x, y + 2, z, v.CONCRETE); if (rond(c.t) % 14 === 7 && pp > demi + 1) lampes.push([x, y + 3, z]); }
          routes.set(cle, y); n++; void vieuxBord;
        }
      });
      lampes.forEach(function (l) { if (get(l[0], l[1] - 1, l[2]) === v.CONCRETE) set(l[0], l[1], l[2], v.LAMP); });
      return n;
    }

    // --- 1a. routes du ciel : de 5 à 7 blocs de large ---
    function hautRoute(x, z, y) { for (var a = y + 14; a >= y - 14; a--) { var b = get(x, a, z); if (b === v.ROAD || b === v.LINE || b === v.LINEX) return a; } return null; }
    var ciel = [];
    Object.keys(meta.skyRoads || {}).forEach(function (id) { var r = meta.skyRoads[id]; ciel.push([[r.from.x - .5, r.from.y - 1, r.from.z - .5], [r.to.x - .5, r.to.y - 1, r.to.z - .5]]); });
    if (meta.fort && meta.fort.arrival) { var y19 = hautRoute(19, 9, 75), fa = meta.fort.arrival; if (y19 != null) ciel.push([[19, y19, 9], [bas(fa.x), 75, bas(fa.z)]]); }
    if (meta.descentPath) ciel.push(meta.descentPath.map(function (p) { return [p.x - .5, p.y - 1, p.z - .5]; }));
    ciel.forEach(function (P) { stats.elargi += route(P, { demi: REG.DEMI_ANCIEN, ancien: 2, murs: true }); });

    // --- 1b. le tracé des nouvelles routes du bas ---
    var circuit = []; for (var a = 0; a < 360; a += 2) { var rc = rayonCircuit(a); circuit.push([cos(a * RAD) * rc, SOL, sin(a * RAD) * rc]); }
    circuit.push(circuit[0].slice()); circuit.push(circuit[1].slice());
    var liaisons = REG.LIAISONS.map(function (th) { var rc = rayonCircuit(th); return [[rond(cos(th * RAD) * 97), SOL, rond(sin(th * RAD) * 97)], [rond(cos(th * RAD) * rc), SOL, rond(sin(th * RAD) * rc)]]; });
    var celCircuit = cellules(circuit, REG.DEMI_CIRCUIT, true), celLiaisons = liaisons.map(function (P) { return cellules(P, REG.DEMI_LIAISON); });
    var surRoute = new Set(); celCircuit.forEach(function (c, k) { surRoute.add(k); }); celLiaisons.forEach(function (A) { A.forEach(function (c, k) { surRoute.add(k); }); });
    function distRoutes(x, z) {
      var R = hyp(x, z), th = angle(x, z), d = Math.abs(R - rayonCircuit(th));
      for (var i = 0; i < REG.LIAISONS.length; i++) { var e = ecart(th, REG.LIAISONS[i]); if (Math.abs(e) < 50 && R > 90 && R < rayonCircuit(th) + 4) d = Math.min(d, Math.abs(sin(e * RAD) * R)); }
      return d;
    }

    // --- 1c. l'anneau : hauteur et matière de chaque colonne ---
    var Hh = new Int16Array(N * N).fill(-1), Pp = new Uint8Array(N * N);   // hauteur voulue, numéro de pays + 1
    function plat(x, z) { var f = 1; for (var i = 0; i < LIEUX.length; i++) { var l = LIEUX[i]; if (!l.plat) continue; var d = hyp(x - l.x, z - l.z); if (d < l.plat + 7) f = Math.min(f, lisse((d - l.plat) / 7)); } return f; }
    var LAG = lieu('lagon'), PIC = lieu('pic');
    function hauteur(x, z, R, P, bordPays) {
      var f = Math.min(lisse((distRoutes(x, z) - 7) / 9), plat(x, z)), m = lisse(bordPays / 7), h = 0, id = P.id;
      if (id === 'plage') h = Math.max(0, fbm(x * .05, z * .05)) * 2;
      else if (id === 'ferme') h = Math.max(0, fbm(x * .03 + 3, z * .03)) * 2.2;
      else if (id === 'sapins') h = Math.max(0, fbm(x * .04, z * .04 + 5)) * 5;
      else if (id === 'champis') h = Math.max(0, fbm(x * .035 + 11, z * .035)) * 4.5;
      else if (id === 'monts') { var dehors = R - rayonCircuit(angle(x, z)); h = 3 + (fbm(x * .03, z * .03 + 20) + .55) * 13 + (dehors > 0 ? 8 * lisse(dehors / 18) : 0); var dp = hyp(x - PIC.x, z - PIC.z); if (dp < 26) h = Math.max(h, 34 - dp * 1.25); h = Math.max(0, h); }
      else if (id === 'dunes') h = 1.2 + sin(x * .11 + sin(z * .05) * 2.2) * 1.6 + fbm(x * .05, z * .05) * 1.5;
      else if (id === 'jungle') h = Math.max(0, fbm(x * .05 + 30, z * .05)) * 4;
      h = Math.max(0, h) * f * (id === 'monts' ? lisse(bordPays / 5) : m);
      return SOL + rond(h);
    }
    for (var z = -G + 2; z < G - 2; z++) for (var x = -G + 2; x < G - 2; x++) {
      var R = hyp(x, z); if (R < 150 || R > 352) continue; var k = ix(x, z); if (occ[k]) continue;
      var Ro = rayonBord(x, z); if (R > Ro) continue;
      var pp = pays(x, z), y = hauteur(x, z, R, pp.p, pp.bord);
      if (R / Ro > .975 && y <= SOL + 1) y -= 1;
      if (LAG) { var dl = hyp(x - LAG.x, z - LAG.z) / LAG.eau; if (dl < 1) y = SOL - 1 - rond((1 - dl) * 3); }
      Hh[k] = y; Pp[k] = PAYS.indexOf(pp.p) + 1;
    }
    // montagnes : jamais plus d'un bloc de marche entre deux colonnes voisines (on peut toujours grimper à pied)
    var monts = []; for (k = 0; k < N * N; k++) if (Hh[k] > SOL + 1) monts.push(k);
    for (var passe = 0; passe < 40; passe++) {
      var bouge = false;
      for (var q = 0; q < monts.length; q++) { k = monts[q]; var m = Infinity, vz = [k - 1, k + 1, k - N, k + N]; for (var j = 0; j < 4; j++) { var hv = Hh[vz[j]] >= 0 ? Hh[vz[j]] : occ[vz[j]] && haut[vz[j]] >= 0 && haut[vz[j]] < 62 ? Math.max(haut[vz[j]], SOL) : -1; if (hv >= 0 && hv < m) m = hv; } if (m < Infinity && Hh[k] > m + 1) { Hh[k] = m + 1; bouge = true; } }
      if (!bouge) break;
    }
    for (z = -G + 2; z < G - 2; z++) for (x = -G + 2; x < G - 2; x++) {
      k = ix(x, z); y = Hh[k]; if (y < 0) continue;
      var R2 = hyp(x, z), Ro2 = rayonBord(x, z), P = PAYS[Pp[k] - 1], id = P.id, sr = surRoute.has(x + ',' + z);
      if (sr) y = SOL - 1;
      var prof = 3 + bas(Math.pow(Math.max(0, 1 - R2 / Ro2), .7) * 30 + (fbm(x * .1, z * .1) + 1) * 2), eau = LAG && hyp(x - LAG.x, z - LAG.z) < LAG.eau;
      var sable = id === 'dunes' || id === 'plage' && (R2 > rayonCircuit(angle(x, z)) + 9 || fbm(x * .06 + 9, z * .06) > .05 || eau || hyp(x - LAG.x, z - LAG.z) < LAG.eau + 5);
      for (var yy = Math.max(1, y - prof); yy <= y; yy++) {
        var dessus = y - yy, b;
        if (sable) b = dessus < 4 ? v.SAND : v.STONE;
        else if (id === 'monts') b = y > SOL + 15 ? (dessus === 0 ? v.SNOW : v.STONE) : y > SOL + 8 ? (dessus === 0 && h2(x, z) < .25 ? v.GRASS : v.STONE) : dessus === 0 ? v.GRASS : dessus < 3 ? v.DIRT : v.STONE;
        else if (id === 'jungle') b = dessus === 0 ? (h2(x * 3, z) < .3 ? v.MOSS : v.GRASS) : dessus < 4 ? v.DIRT : v.STONE;
        else b = dessus === 0 ? v.GRASS : dessus < 4 ? v.DIRT : v.STONE;
        if (b === v.STONE && h2(x + yy * 31, z - yy * 17) < .03) b = v.IRON;
        if (sr && dessus === 0) b = v.DIRT;
        set(x, yy, z, b); stats.anneau++;
      }
      if (eau && !sr) for (yy = y + 1; yy <= SOL - 1; yy++) set(x, yy, z, v.WATER);
    }
    GM.hauteurAnneau = function (x, z) { var kk = ix(x, z); return dansGrille(x, z) ? Hh[kk] : -1; };

    // --- 1d. les routes du bas : le Grand Circuit, les liaisons, puis les anciennes routes élargies ---
    stats.routes += route(circuit, { sol: true, demi: REG.DEMI_CIRCUIT, boucle: true, brut: true });
    liaisons.forEach(function (P) { stats.routes += route(P, { sol: true, demi: REG.DEMI_LIAISON }); });
    var ronde = []; for (var i = 0; i < 24; i++) { var hh = i / 24 * TAU; ronde.push([rond(cos(hh) * 100), rond(sin(hh) * 100)]); }
    var mont = { x: -70, z: -75, r: 42 };
    for (i = 0; i < 24; i++) { var p0 = ronde[i], p1 = ronde[(i + 1) % 24]; if (hyp(p0[0] - mont.x, p0[1] - mont.z) < mont.r * .8) continue; stats.elargi += route([[p0[0], SOL, p0[1]], [p1[0], SOL, p1[1]]], { sol: true, demi: REG.DEMI_ANCIEN, horsVilles: true }); }
    stats.elargi += route([[12, SOL, 112], [0, SOL, 100]], { sol: true, demi: REG.DEMI_ANCIEN, horsVilles: true });
    villes.forEach(function (t) { var hh2 = Math.atan2(t.z, t.x); stats.elargi += route([[t.x, SOL, t.z], [rond(cos(hh2) * 100), SOL, rond(sin(hh2) * 100)]], { sol: true, demi: REG.DEMI_ANCIEN, horsVilles: true }); });
    stats.elargi += route([[-60, SOL, 30], [0, SOL, 0]], { sol: true, demi: REG.DEMI_ANCIEN, horsVilles: true });
    stats.elargi += route([[0, SOL, 0], [75, SOL, -55]], { sol: true, demi: REG.DEMI_ANCIEN, horsVilles: true });

    // --- 1e. les couronnes des îles du ciel ---
    var iles = (meta.islands || []).filter(function (I) { return I.r >= 20; }), autres = (meta.islands || []).slice();
    if (meta.fort) autres.push({ id: 'fort', x: 118, z: 40, r: 42, y: 75, fixe: true });
    var couronnes = [];
    // les tremplins du sol qui remontent vers une île : on laisse leur couloir de vol libre
    var couloirs = []; (meta.pads || []).forEach(function (p) { if (p.world && p.world !== 'iles') return; var t = p.target && p.target !== 'spawn' ? p.target : (meta.spawn || { x: 0, y: 76, z: 0 }); if (t.y - p.y < 12) return; couloirs.push([p.x, p.z, t.x, t.z]); });
    var dansCouloir = function (x, z) { for (var i = 0; i < couloirs.length; i++) { var c = couloirs[i], ax = c[2] - c[0], az = c[3] - c[1], l2 = ax * ax + az * az || 1, t = Math.max(0, Math.min(1, ((x + .5 - c[0]) * ax + (z + .5 - c[1]) * az) / l2)); if (hyp(x + .5 - c[0] - ax * t, z + .5 - c[1] - az * t) < 4) return true; } return false; };
    iles.forEach(function (I) {
      var Rm = I.r * REG.COURONNE, lim = Math.ceil(Rm * 1.08) + 2, th = I.theme, y0 = I.y, n = 0, cols = [];
      for (var dz = -lim; dz <= lim; dz++) for (var dx = -lim; dx <= lim; dx++) {
        var x = I.x + dx, z = I.z + dz, d = hyp(dx, dz); if (d < I.r * .55) continue;
        var Re = Rm * (.9 + .16 * bruit(x * .09 + 70, z * .09)), q = d / Re; if (q > 1) continue;
        var pris = false;
        for (var j = 0; j < autres.length && !pris; j++) { var o = autres[j]; if (o.id === I.id) continue; if (Math.abs((o.y || 0) - y0) > 60) continue; var lim2 = (o.fixe || o.r < 20 ? o.r * 1.12 : o.r * REG.COURONNE * 1.06) + 6; if (hyp(x - o.x, z - o.z) < lim2) pris = true; }
        if (pris || dansCouloir(x, z)) continue;
        var T = y0 + rond(bruit(x * .09, z * .09) * 1.6 * (1 - .4 * q)); if (q > .92) T -= 1;
        if (th === 'volcano') T = y0 + rond(bruit(x * .12, z * .12) * 1.2);
        var ep = 3 + bas((1 - q) * 5 + (bruit(x * .3, z * .3) + 1) * 1.2), B = T - ep;
        // ce qui existe déjà dans la colonne (route, quai, arbre qui dépasse...)
        var lo = null; for (var yy = y0 - 34; yy <= y0 + 26; yy++) if (get(x, yy, z)) { lo = yy; break; }
        var top = T;
        if (lo != null) { if (lo - 1 < B) continue; if (lo <= T + 3) top = Math.min(T, lo - 1); }
        for (yy = B; yy <= top; yy++) {
          var dessus = T - yy, b;
          if (th === 'meadow' || th === 'forest') b = dessus === 0 ? v.GRASS : dessus < 3 ? v.DIRT : v.STONE;
          else if (th === 'ice') b = dessus === 0 ? v.SNOW : dessus < 3 || h2(x + yy, z) < .2 ? v.ICE : v.STONE;
          else if (th === 'volcano') b = h2(x * 7 + yy, z * 3) < (dessus === 0 ? .12 : .06) ? v.MAGMA : v.STONE;
          else b = dessus === 0 ? v.SNOW : v.STONE;
          if (b === v.STONE && h2(x - yy * 13, z + yy * 7) < .04) b = v.IRON;
          set(x, yy, z, b); n++;
        }
        if (top === T && lo == null) cols.push([x, T, z, q]);
      }
      stats.couronnes += n; couronnes.push({ ile: I, cols: cols, rayon: Rm });
    });

    GM.monde = { occ: occ, haut: haut, ix: ix, G: G, Hh: Hh, Pp: Pp, routes: routes, surRoute: surRoute, couronnes: couronnes, circuit: circuit, liaisons: liaisons, libre: libre };
    if (GM.decor) GM.decor(W, meta, K, { rnd: rnd, get: get, set: set, solide: solide, naturel: naturel, stats: stats, distRoutes: distRoutes, lieu: lieu });
    if (GM.acces) stats.routes += route(GM.acces, { sol: true, demi: 2 });
    meta.grandMonde = { lieux: LIEUX.map(function (l) { return { id: l.id, nom: l.nom, x: l.x, y: l.y == null ? SOL + 1 : l.y, z: l.z, r: l.plat || l.eau || 10 }; }), pays: PAYS, circuit: REG.CIRCUIT, bord: REG.BORD };
    stats.ms = Date.now() - t0; GM.stats = stats;
    return stats;
  };

  // =====================================================================================
  //  2. LE DÉCOR : arbres, rochers, et les nouveaux lieux (appelé par GM.terrain)
  // =====================================================================================
  GM.decor = function (W, meta, K, o) {
    var v = K.blocs, SOL = REG.SOL, get = o.get, set = o.set, M = GM.monde, Hh = M.Hh, Pp = M.Pp, ix = M.ix, stats = o.stats, poi = GM.poi = {};
    var anneau = function (x, z) { return Hh[ix(x, z)]; };
    var pris = new Set();   // colonnes réservées par un lieu : pas d'arbre dessus
    function reserver(x, z, r) { for (var a = -r; a <= r; a++) for (var b = -r; b <= r; b++) if (a * a + b * b <= r * r + 1) pris.add((x + a) + ',' + (z + b)); }
    function si(x, y, z, b) { if (!get(x, y, z)) set(x, y, z, b); }
    function boite(x0, y0, z0, x1, y1, z1, b) { for (var x = x0; x <= x1; x++) for (var y = y0; y <= y1; y++) for (var z = z0; z <= z1; z++) set(x, y, z, b); }
    function murs(x0, y0, z0, x1, y1, z1, b, coin) { for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) { var bx = x === x0 || x === x1, bz = z === z0 || z === z1; if (!bx && !bz) continue; for (var y = y0; y <= y1; y++) set(x, y, z, bx && bz && coin ? coin : b); } }
    function disque(cx, y, cz, r, b, seulementVide) { for (var a = -Math.ceil(r); a <= Math.ceil(r); a++) for (var c = -Math.ceil(r); c <= Math.ceil(r); c++) if (hyp(a, c) <= r) { if (!seulementVide || !get(cx + a, y, cz + c)) set(cx + a, y, cz + c, b); } }
    function toit(x0, y, z0, x1, z1, b, sens) { // toit à deux pentes, faîte le long de x (sens 'x') ou de z
      var n = 0;
      if (sens === 'x') { for (var a = z0 - 1, c = z1 + 1; a <= c; a++, c--, n++) for (var x = x0 - 1; x <= x1 + 1; x++) { set(x, y + n, a, b); set(x, y + n, c, b); if (n > 0) for (var q = a + 1; q < c; q++) if (x === x0 || x === x1) set(x, y + n - 1, q, v.PLANKS); } }
      else { for (a = x0 - 1, c = x1 + 1; a <= c; a++, c--, n++) for (var z = z0 - 1; z <= z1 + 1; z++) { set(a, y + n, z, b); set(c, y + n, z, b); if (n > 0) for (q = a + 1; q < c; q++) if (z === z0 || z === z1) set(q, y + n - 1, z, v.PLANKS); } }
    }
    function sol(x0, z0, x1, z1, b) { for (var x = x0; x <= x1; x++) for (var z = z0; z <= z1; z++) { var y = anneau(x, z); if (y >= 0 && !M.surRoute.has(x + ',' + z)) set(x, y, z, b); } }
    function panneau(x, y, z, texte, face) { var d = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[face]; set(x, y + 1, z, v.WOOD); set(x, y + 2, z, v.WOOD); (meta.signs || (meta.signs = [])).push({ x: x + .5 + d[0] * .54, y: y + 2.45, z: z + .5 + d[1] * .54, text: texte, face: face, post: [x, y + 1, z] }); pris.add(x + ',' + z); }
    function versCentre(x, z) { return Math.abs(x) > Math.abs(z) ? (x > 0 ? 'w' : 'e') : (z > 0 ? 'n' : 's'); }

    // ---------- les arbres ----------
    function chene(x, y, z, h) { for (var i = 0; i < h; i++) set(x, y + i, z, v.WOOD); var t = y + h; for (var a = -2; a <= 2; a++) for (var b = -2; b <= 1; b++) for (var c = -2; c <= 2; c++) { if (a * a + c * c + b * b > 5.3 || (a === 0 && c === 0 && b < 0)) continue; si(x + a, t + b, z + c, v.LEAVES); } set(x, t, z, v.LEAVES); }
    function sapin(x, y, z, h, neige) { for (var i = 0; i < h; i++) set(x, y + i, z, v.WOOD); var e = 0; for (var yy = y + h + 1; yy >= y + 2; yy--, e++) { var r = e === 0 ? 0 : e % 2 ? 1 : Math.min(3, 1 + (e >> 1)); for (var a = -r; a <= r; a++) for (var c = -r; c <= r; c++) { if (Math.abs(a) + Math.abs(c) > r + (r > 1 ? 1 : 0)) continue; si(x + a, yy, z + c, neige && e < 2 ? v.SNOW : v.LEAVES); } } }
    function palmier(x, y, z, h) { for (var i = 0; i < h; i++) set(x, y + i, z, v.WOOD); var t = y + h; set(x, t, z, v.LEAVES); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { si(x + d[0], t, z + d[1], v.LEAVES); si(x + d[0] * 2, t, z + d[1] * 2, v.LEAVES); si(x + d[0] * 3, t - 1, z + d[1] * 3, v.LEAVES); }); [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (d) { si(x + d[0], t, z + d[1], v.LEAVES); si(x + d[0] * 2, t - 1, z + d[1] * 2, v.LEAVES); }); }
    function arbreJungle(x, y, z, h) { for (var i = 0; i < h; i++) set(x, y + i, z, v.BARK); var t = y + h; for (var a = -3; a <= 3; a++) for (var b = -1; b <= 1; b++) for (var c = -3; c <= 3; c++) { if (a * a + c * c + b * b * 5 > 10.5) continue; si(x + a, t + b, z + c, v.JLEAVES); } for (i = 0; i < 3; i++) { var dx = [3, -3, 0][i], dz = [0, 1, 3][i]; for (var k = 1; k <= 2 + i; k++) si(x + dx, t - k, z + dz, v.JLEAVES); } }
    function champignon(x, y, z, h, r, chapeau) { for (var i = 0; i < h; i++) set(x, y + i, z, v.MARBLE); var t = y + h; for (var a = -r; a <= r; a++) for (var c = -r; c <= r; c++) { var d = hyp(a, c); if (d > r + .3) continue; var tache = (a * 7 + c * 13 + x) % 5 === 0; si(x + a, t + (d > r - .8 ? 0 : 1), z + c, tache ? v.SNOW : chapeau); if (d > r - .8 && r > 2) si(x + a, t - 1, z + c, chapeau); } }
    function cactus(x, y, z, h) { for (var i = 0; i < h; i++) set(x, y + i, z, v.MOSS); if (h > 2) { si(x + 1, y + 1, z, v.MOSS); si(x + 1, y + 2, z, v.MOSS); if (h > 3) { si(x - 1, y + 2, z, v.MOSS); si(x - 1, y + 3, z, v.MOSS); } } }
    function rocher(x, y, z, r, b) { for (var a = -r; a <= r; a++) for (var c = -r; c <= r; c++) for (var e = 0; e <= r; e++) if (a * a + c * c + e * e * 1.6 <= r * r + .6 && h2(x + a * 3 + e, z + c * 5) > .12) si(x + a, y + e, z + c, b || (h2(x + a, z + c + e) < .12 ? v.IRON : v.STONE)); }

    // ---------- les lieux ----------
    var L;
    // Le phare : une tour rayée avec un escalier en colimaçon et une lanterne dorée
    L = o.lieu('phare');
    (function () {
      var x = L.x, z = L.z, y = SOL, H = 17; reserver(x, z, 8); disque(x, y, z, 5.4, v.STONE);
      for (var yy = y + 1; yy <= y + H; yy++) for (var a = -4; a <= 4; a++) for (var c = -4; c <= 4; c++) { var d = hyp(a, c); if (d > 3.6) continue; if (d > 2.6) set(x + a, yy, z + c, bas((yy - y - 1) / 3) % 2 ? v.BRICK : v.MARBLE); else set(x + a, yy, z + c, 0); }
      var s = versCentre(x, z), dd = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[s];
      for (yy = y + 1; yy <= y + 2; yy++) { set(x + dd[0] * 3, yy, z + dd[1] * 3, 0); }
      for (yy = y + 1; yy <= y + H; yy++) set(x, yy, z, v.WOOD);
      var tour = [[1, -2], [2, -1], [2, 0], [2, 1], [1, 2], [0, 2], [-1, 2], [-2, 1], [-2, 0], [-2, -1], [-1, -2], [0, -2]], m = 0;
      for (yy = y + 1; yy <= y + H; yy++) { for (var k = 0; k < 2; k++, m++) { var p = tour[m % tour.length]; set(x + p[0], yy, z + p[1], v.PLANKS); var p2 = tour[(m + 1) % tour.length]; if (k === 1) set(x + p2[0], yy, z + p2[1], v.PLANKS); if (p[0] !== p2[0] && p[1] !== p2[1]) { var fx = Math.abs(p[0]) > Math.abs(p2[0]) ? p2[0] : p[0], fz = Math.abs(p[1]) > Math.abs(p2[1]) ? p2[1] : p[1]; set(x + fx, yy, z + fz, v.PLANKS); } } }
      // la sortie : le plancher est ouvert au-dessus des 7 dernières marches
      var sortie = {}; for (k = 2 * H - 6; k <= 2 * H; k++) { var ps = tour[k % tour.length], pn = tour[(k + 1) % tour.length]; sortie[ps[0] + ',' + ps[1]] = 1; if (ps[0] !== pn[0] && ps[1] !== pn[1]) sortie[(Math.abs(ps[0]) > Math.abs(pn[0]) ? pn[0] : ps[0]) + ',' + (Math.abs(ps[1]) > Math.abs(pn[1]) ? pn[1] : ps[1])] = 1; } var pal = tour[(2 * H + 1) % tour.length]; var libreHaut = {}; for (k in sortie) libreHaut[k] = 1; libreHaut[pal[0] + ',' + pal[1]] = 1;
      for (yy = y + 5; yy < y + H; yy += 5) { set(x + 3, yy, z, v.WINDOW); set(x - 3, yy, z, v.WINDOW); set(x, yy, z + 3, v.WINDOW); set(x, yy, z - 3, v.WINDOW); }
      var g = y + H + 1; for (a = -5; a <= 5; a++) for (c = -5; c <= 5; c++) { d = hyp(a, c); if (d > 5.3) continue; if (d > 2.6 || true) { var trou = sortie[a + ',' + c] === 1; if (!trou || d > 2.6) set(x + a, g, z + c, d > 4.3 ? v.MARBLE : v.PLANKS); } if (d > 4.3) set(x + a, g + 1, z + c, (a + c) % 2 ? v.MARBLE : 0); }
      for (yy = g + 1; yy <= g + 3; yy++) for (a = -2; a <= 2; a++) for (c = -2; c <= 2; c++) { d = hyp(a, c); if (d > 2.3 || d < 1.4) continue; if (yy <= g + 2 && (a === dd[0] * 2 && c === dd[1] * 2 || libreHaut[a + ',' + c])) continue; set(x + a, yy, z + c, v.WINDOW); }
      set(x, g, z, v.WOOD); set(x, g + 1, z, v.GOLDLAMP); set(x, g + 2, z, v.GOLDLAMP);
      for (k = 0; k < 4; k++) disque(x, g + 4 + k, z, 3.2 - k, v.ROOF); set(x, g + 8, z, v.GOLD);
      poi.phare = { x: x + .5, y: y + 1, z: z + .5, galerie: g + 1, lampe: { x: x + .5, y: g + 2, z: z + .5 }, porte: { x: x + dd[0] * 5 + .5, y: y + 1, z: z + dd[1] * 5 + .5 } };
      L.y = y + 1;
    })();
    // Le lagon : un ponton et des palmiers
    L = o.lieu('lagon');
    (function () { var x = L.x, z = L.z; reserver(x, z, L.eau + 2); for (var i = 0; i <= 9; i++) { var px = x - L.eau - 2 + i; for (var w = 0; w <= 1; w++) { if (get(px, SOL - 1, z + w) === v.WATER || !get(px, SOL, z + w)) set(px, SOL - 1 + (get(px, SOL - 1, z + w) === v.WATER ? 1 : 0), z + w, v.PLANKS); } } poi.lagon = { x: x + .5, y: SOL, z: z + .5, r: L.eau }; L.y = SOL; })();
    // Le départ du Grand Circuit : arche, damier, tribune, garage et deux buggys
    L = o.lieu('paddock');
    (function () {
      var th = L.th, rc = rayonCircuit(th), ux = cos(th * RAD), uz = sin(th * RAD), tx = -uz, tz = ux, y = SOL, demi = REG.DEMI_CIRCUIT;
      reserver(L.x, L.z, 15); disque(L.x, y, L.z, 10.5, v.CONCRETE);
      for (var w = -demi - 1; w <= demi + 1; w++) for (var e = 0; e < 2; e++) { var cx = rond(ux * (rc + w) + tx * e - .5), cz = rond(uz * (rc + w) + tz * e - .5), b = get(cx, y, cz); if (b === v.ROAD || b === v.LINE || b === v.LINEX) set(cx, y, cz, (w + e) % 2 ? v.MARBLE : v.OBSIDIAN); }
      var pil = [-demi - 2, demi + 2].map(function (w) { return [rond(ux * (rc + w) - .5), rond(uz * (rc + w) - .5)]; });
      pil.forEach(function (p) { for (var yy = y + 1; yy <= y + 7; yy++) set(p[0], yy, p[1], yy % 2 ? v.MARBLE : v.OBSIDIAN); pris.add(p[0] + ',' + p[1]); });
      for (w = -demi - 2; w <= demi + 2; w++) { cx = rond(ux * (rc + w) - .5); cz = rond(uz * (rc + w) - .5); set(cx, y + 8, cz, (w + 20) % 2 ? v.MARBLE : v.OBSIDIAN); set(cx, y + 9, cz, (w + 20) % 2 ? v.OBSIDIAN : v.MARBLE); }
      set(pil[0][0], y + 10, pil[0][1], v.GOLDLAMP); set(pil[1][0], y + 10, pil[1][1], v.GOLDLAMP);
      // tribune, de l'autre côté de la piste
      var ox = ux * (rc + demi + 5) + tx * -14, oz = uz * (rc + demi + 5) + tz * -14; for (cx = bas(ox) - 14; cx <= bas(ox) + 14; cx++) for (cz = bas(oz) - 14; cz <= bas(oz) + 14; cz++) { var du = (cx + .5 - ox) * ux + (cz + .5 - oz) * uz, dt2 = (cx + .5 - ox) * tx + (cz + .5 - oz) * tz; if (du < 0 || du >= 4 || Math.abs(dt2) > 8.5) continue; var r = bas(du); for (var yy = y + 1; yy <= y + 1 + r; yy++) set(cx, yy, cz, yy === y + 1 + r ? v.PLANKS : v.CONCRETE); pris.add(cx + ',' + cz); }
      // garage : un auvent
      var gx = L.x - rond(ux * 5), gz = L.z - rond(uz * 5);
      for (var a = -4; a <= 4; a++) for (var c = -3; c <= 3; c++) { set(gx + a, y + 5, gz + c, v.ROOF); if ((Math.abs(a) === 4) && Math.abs(c) === 3) for (yy = y + 1; yy <= y + 4; yy++) set(gx + a, yy, gz + c, v.CONCRETE); }
      set(gx, y + 4, gz, v.LAMP);
      meta.cars.push({ x: L.x + rond(tx * 4) + .5, y: y + 1, z: L.z + rond(tz * 4) + .5, yaw: Math.atan2(-tx, -tz) }, { x: L.x - rond(tx * 4) + .5, y: y + 1, z: L.z - rond(tz * 4) + .5, yaw: Math.atan2(-tx, -tz) });
      poi.paddock = { x: L.x + .5, y: y + 1, z: L.z + .5, th: th, depart: { x: ux * rc, y: y + 1, z: uz * rc }, tx: tx, tz: tz, ux: ux, uz: uz };
      GM.acces = [[L.x + rond(ux * 9), SOL, L.z + rond(uz * 9)], [rond(ux * (rc - demi)), SOL, rond(uz * (rc - demi))]];
      panneau(L.x + rond(tx * 9), y, L.z + rond(tz * 9), '🏁 GRAND CIRCUIT : 1 tour = 1,7 km', versCentre(tx, tz) === 'e' ? 'w' : 'e'); L.y = y + 1;
    })();
    // La ferme : grange, silo, deux champs de tournesols, un moulin
    L = o.lieu('ferme');
    (function () {
      var x = L.x, z = L.z, y = SOL; reserver(x, z, 19);
      boite(x - 4, y, z - 3, x + 4, y, z + 3, v.PLANKS); murs(x - 4, y + 1, z - 3, x + 4, y + 4, z + 3, v.BRICK, v.WOOD); for (var yy = y + 1; yy <= y + 3; yy++) { set(x, yy, z - 3, 0); set(x - 1, yy, z - 3, 0); } set(x + 4, y + 2, z, v.WINDOW); set(x - 4, y + 2, z, v.WINDOW); toit(x - 4, y + 5, z - 3, x + 4, z + 3, v.ROOF, 'x'); set(x, y + 3, z + 2, v.LAMP);
      var sx = x + 8, sz = z + 1; for (yy = y + 1; yy <= y + 9; yy++) for (var a = -2; a <= 2; a++) for (var c = -2; c <= 2; c++) { var d = hyp(a, c); if (d <= 2.3) set(sx + a, yy, sz + c, d > 1.3 ? v.CONCRETE : 0); } disque(sx, y + 10, sz, 2.3, v.ROOF); disque(sx, y + 11, sz, 1.2, v.ROOF);
      [[-15, -12], [-15, 2]].forEach(function (p, n) { for (var a = 0; a < 9; a++) for (var c = 0; c < 11; c++) { var fx = x + p[0] + a, fz = z + p[1] + c, bord = a === 0 || a === 8 || c === 0 || c === 10; if (bord) { if ((a + c) % 2 === 0) set(fx, y + 1, fz, v.WOOD); } else { set(fx, y, fz, v.FARM); if (a % 2 === 0) set(fx, y + 1, fz, n ? v.FLOWER_Y : (c % 3 ? v.FLOWER_Y : v.TUFT)); } } set(x + p[0] + 8, y + 1, z + p[1] + 5, 0); });
      var mx = x + 3, mz = z + 13; for (yy = y + 1; yy <= y + 9; yy++) for (a = -2; a <= 2; a++) for (c = -2; c <= 2; c++) { if (Math.abs(a) + Math.abs(c) > 3) continue; var cre = Math.abs(a) < 2 && Math.abs(c) < 2 && !(Math.abs(a) + Math.abs(c) > 1); set(mx + a, yy, mz + c, cre ? 0 : yy > y + 7 ? v.PLANKS : v.STONE); } for (yy = y + 1; yy <= y + 2; yy++) set(mx, yy, mz - 2, 0);
      disque(mx, y + 10, mz, 2.6, v.ROOF); disque(mx, y + 11, mz, 1.4, v.ROOF);
      for (var k = 1; k <= 5; k++) { set(mx + k, y + 8, mz - 3, v.PLANKS); set(mx - k, y + 8, mz - 3, v.PLANKS); set(mx, y + 8 + k, mz - 3, v.PLANKS); if (k < 5) set(mx, y + 8 - k, mz - 3, v.PLANKS); } set(mx, y + 8, mz - 3, v.WOOD);
      for (a = -2; a <= 2; a++) for (c = 5; c <= 7; c++) if ((a + c) % 2 === 0) set(x + a, y + 1, z + c, v.GOLDBRICK), pris.add((x + a) + ',' + (z + c));   // bottes de foin
      poi.ferme = { x: x + .5, y: y + 1, z: z - 5.5, grange: { x: x, z: z }, moulin: { x: mx, z: mz } }; L.y = y + 1;
      panneau(x - 3, y, z - 6, '🌻 FERME DE MAMIE TOURNESOL', 'n');
    })();
    // La cabane du bûcheron
    L = o.lieu('scierie');
    (function () {
      var x = L.x, z = L.z, y = SOL; reserver(x, z, 10);
      boite(x - 3, y, z - 2, x + 3, y, z + 2, v.PLANKS); murs(x - 3, y + 1, z - 2, x + 3, y + 3, z + 2, v.WOOD); set(x + 3, y + 1, z, 0); set(x + 3, y + 2, z, 0); set(x, y + 2, z - 2, v.WINDOW); set(x, y + 2, z + 2, v.WINDOW); toit(x - 3, y + 4, z - 2, x + 3, z + 2, v.ROOF, 'x'); set(x - 2, y + 3, z, v.LAMP);
      for (var i = 0; i < 3; i++) for (var j = 0; j < 4; j++) { set(x + 6 + j, y + 1 + (i < 2 ? 0 : 1), z - 4 + (i < 2 ? i : 0) + (i === 2 ? .5 : 0) | 0, v.WOOD); }
      [[-6, 4], [-7, -3], [5, 6]].forEach(function (p) { set(x + p[0], y + 1, z + p[1], v.WOOD); pris.add((x + p[0]) + ',' + (z + p[1])); });
      poi.scierie = { x: x + 5.5, y: y + 1, z: z + .5 }; L.y = y + 1; panneau(x + 5, y, z + 3, '🪓 CABANE DU BÛCHERON', 'e');
    })();
    // Le camping : un rond de pierres pour le feu, des bancs en rondins
    L = o.lieu('camping');
    (function () {
      var x = L.x, z = L.z, y = SOL; reserver(x, z, 12); disque(x, y, z, 2.4, v.GRAVEL);
      [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (p) { if (Math.abs(p[0]) + Math.abs(p[1]) === 2 && p[0] && p[1]) return; });
      for (var a = -4; a <= 4; a++) { if (Math.abs(a) < 2) continue; set(x + a, y + 1, z + 5, v.WOOD); set(x + a, y + 1, z - 5, v.WOOD); }
      set(x - 6, y + 1, z - 1, v.WOOD); set(x - 6, y + 1, z, v.WOOD); set(x - 6, y + 1, z + 1, v.WOOD);
      poi.camping = { x: x + .5, y: y + 1, z: z + .5 }; L.y = y + 1; panneau(x + 7, y, z + 2, '⛺ CAMPING DES CHAMPIGNONS', 'e');
    })();
    // La pyramide : 11 étages, une salle au trésor fermée par une grille
    L = o.lieu('temple');
    (function () {
      var x = L.x, z = L.z, y = SOL, n = 10; reserver(x, z, 15);
      for (var e = 0; e <= n; e++) for (var a = -n + e; a <= n - e; a++) for (var c = -n + e; c <= n - e; c++) { var bord = Math.abs(a) === n - e || Math.abs(c) === n - e; set(x + a, y + 1 + e, z + c, bord && e % 3 === 2 ? v.GOLDBRICK : v.SAND); }
      set(x, y + n + 2, z, v.GOLDLAMP);
      boite(x - 3, y + 1, z - 3, x + 3, y + 4, z + 3, 0); boite(x - 3, y, z - 3, x + 3, y, z + 3, v.GOLDBRICK);
      [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(function (p) { set(x + p[0], y + 1, z + p[1], v.GOLDBRICK); set(x + p[0], y + 2, z + p[1], v.GOLDLAMP); });
      var d = versCentre(x, z), dd = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }[d], px = -dd[1], pz = dd[0], porte = [];
      for (var k = 4; k <= n + 1; k++) for (var w = 0; w <= 1; w++) for (var yy = y + 1; yy <= y + 3; yy++) set(x + dd[0] * k + px * w, yy, z + dd[1] * k + pz * w, 0);
      for (w = 0; w <= 1; w++) for (yy = y + 1; yy <= y + 3; yy++) { var gx = x + dd[0] * 5 + px * w, gz = z + dd[1] * 5 + pz * w; set(gx, yy, gz, v.GATE); porte.push([gx, yy, gz]); }
      for (w = -1; w <= 2; w += 3) { var ox = x + dd[0] * (n + 3) + px * w, oz = z + dd[1] * (n + 3) + pz * w; for (yy = y + 1; yy <= y + 5; yy++) set(ox, yy, oz, yy === y + 5 ? v.GOLDBRICK : v.SAND); pris.add(ox + ',' + oz); }
      (meta.protected || []).push.apply(meta.protected, porte);
      poi.temple = { x: x + dd[0] * (n + 4) + .5, y: y + 1, z: z + dd[1] * (n + 4) + .5, porte: porte, salle: { x: x + .5, y: y + 1, z: z + .5 }, dir: dd, cote: [px, pz] }; L.y = y + 1;
    })();
    // La cabane perchée : un gros arbre, un escalier autour du tronc, une plate-forme
    L = o.lieu('cabane');
    (function () {
      var x = L.x, z = L.z, y = SOL, h = 9; reserver(x, z, 8);
      for (var yy = y + 1; yy <= y + h + 5; yy++) { set(x, yy, z, v.BARK); set(x + 1, yy, z, v.BARK); set(x, yy, z + 1, v.BARK); set(x + 1, yy, z + 1, v.BARK); }
      var tour = [[-1, -1], [0, -1], [1, -1], [2, -1], [2, 0], [2, 1], [2, 2], [1, 2], [0, 2], [-1, 2], [-1, 1], [-1, 0]];
      for (var i = 0; i < h; i++) { var p = tour[i % 12], p2 = tour[(i + 1) % 12]; set(x + p[0], y + 1 + i, z + p[1], v.PLANKS); set(x + p2[0], y + 1 + i, z + p2[1], v.PLANKS); }
      var g = y + h + 1; for (var a = -4; a <= 5; a++) for (var c = -4; c <= 5; c++) { if (hyp(a - .5, c - .5) > 5.2) continue; var surTronc = a >= 0 && a <= 1 && c >= 0 && c <= 1, trou = [h - 3, h - 2, h - 1, h].some(function (w) { var q = tour[w % 12]; return q[0] === a && q[1] === c; }); if (!surTronc && !trou) set(x + a, g, z + c, v.PLANKS); if (hyp(a - .5, c - .5) > 4.3 && !trou) set(x + a, g + 1, z + c, (a + c) % 2 ? v.WOOD : 0); }
      for (a = -3; a <= 4; a++) for (var b = 0; b <= 1; b++) for (c = -3; c <= 4; c++) { if ((a - .5) * (a - .5) + (c - .5) * (c - .5) + b * b * 6 > 17) continue; si(x + a, g + 5 + b, z + c, v.JLEAVES); }
      set(x - 3, g + 1, z + 3, v.LAMP);
      poi.cabane = { x: x - 2.5, y: y + 1, z: z - 2.5, haut: { x: x + 3.5, y: g + 1, z: z + 3.5 } }; L.y = y + 1;
    })();
    // Le Pic des Neiges : un mât au sommet
    L = o.lieu('pic');
    (function () {
      var best = null; for (var a = -8; a <= 8; a++) for (var c = -8; c <= 8; c++) { var hh = anneau(L.x + a, L.z + c); if (hh > 0 && (!best || hh > best.y)) best = { x: L.x + a, y: hh, z: L.z + c }; }
      if (!best) return; for (var yy = 1; yy <= 5; yy++) set(best.x, best.y + yy, best.z, v.WOOD); set(best.x + 1, best.y + 1, best.z, v.STONE); set(best.x, best.y + 1, best.z + 1, v.STONE); reserver(best.x, best.z, 3);
      poi.pic = { x: best.x + .5, y: best.y + 1, z: best.z + 1.5, mat: { x: best.x + .5, y: best.y + 5, z: best.z + .5 } }; L.x = best.x; L.z = best.z; L.y = best.y + 1;
    })();

    // ---------- arbres et rochers de l'anneau (pas sur les routes, pas sur les lieux) ----------
    var DENS = { plage: .012, ferme: .016, sapins: .085, champis: .06, monts: .03, dunes: .016, jungle: .085 }, G = M.G, CH = [v.ROOF, v.BRICK, v.ROOF, v.GOLDBRICK];
    for (var z = -G + 6; z < G - 6; z += 3) for (var x = -G + 6; x < G - 6; x += 3) {
      var ax = x + bas(h2(x, z) * 3), az = z + bas(h2(z + 5, x) * 3), k = ix(ax, az), y = Hh[k]; if (y < SOL || !Pp[k]) continue;
      var cle = ax + ',' + az; if (pris.has(cle) || M.surRoute.has(cle)) continue;
      var id = PAYS[Pp[k] - 1].id, r = h2(ax * 13 + 1, az * 7 + 2); if (r > DENS[id]) continue;
      if (o.distRoutes(ax, az) < (id === 'monts' ? 9 : 7)) continue; var top = get(ax, y, az); if (get(ax, y + 1, az)) continue;
      var rr = h2(ax * 3 + 9, az * 5 + 4), R = hyp(ax, az); if (R > rayonBord(ax, az) - 4) continue;
      if (id === 'plage') { if (top === v.SAND) palmier(ax, y + 1, az, 5 + bas(rr * 3)); else chene(ax, y + 1, az, 4 + bas(rr * 2)); }
      else if (id === 'ferme') { if (rr < .7) chene(ax, y + 1, az, 4 + bas(rr * 4)); else rocher(ax, y + 1, az, 1, v.GOLDBRICK); }
      else if (id === 'sapins') { if (rr < .9) sapin(ax, y + 1, az, 5 + bas(rr * 5), false); else rocher(ax, y + 1, az, 1 + bas(rr * 20 - 18)); }
      else if (id === 'champis') { if (rr < .62) champignon(ax, y + 1, az, 3 + bas(rr * 7), 2 + bas(rr * 4.5), CH[bas(h2(ax, az * 3) * 4)]); else if (rr < .9) chene(ax, y + 1, az, 5); else champignon(ax, y + 1, az, 1, 1, v.ROOF); }
      else if (id === 'monts') { if (y > SOL + 15) { if (rr < .5) rocher(ax, y + 1, az, 1 + bas(rr * 4), v.ICE); } else if (top === v.GRASS) sapin(ax, y + 1, az, 4 + bas(rr * 4), y > SOL + 7); else rocher(ax, y + 1, az, 1 + bas(rr * 3)); }
      else if (id === 'dunes') { if (rr < .6) cactus(ax, y + 1, az, 2 + bas(rr * 5)); else rocher(ax, y + 1, az, 1 + bas(rr * 5 - 2), v.SAND); }
      else if (id === 'jungle') arbreJungle(ax, y + 1, az, 6 + bas(rr * 6));
      stats.arbres++;
    }
    // palmiers autour du lagon
    var LG = o.lieu('lagon'); for (var i = 0; i < 9; i++) { var an = i / 9 * TAU + .3, px2 = rond(LG.x + cos(an) * (LG.eau + 3)), pz2 = rond(LG.z + sin(an) * (LG.eau + 3)), yy2 = anneau(px2, pz2); if (yy2 >= SOL && !get(px2, yy2 + 1, pz2) && !M.surRoute.has(px2 + ',' + pz2) && get(px2, yy2, pz2) === v.SAND && Math.abs(px2 - (LG.x - LG.eau - 2)) > 3) palmier(px2, yy2 + 1, pz2, 5 + i % 3); }
    // herbes et fleurs, comme sur l'ancienne carte
    for (z = -G + 4; z < G - 4; z++) for (x = -G + 4; x < G - 4; x++) { k = ix(x, z); y = Hh[k]; if (y < SOL) continue; if (get(x, y, z) !== v.GRASS || get(x, y + 1, z)) continue; var t = h2(x * 5 + 77, z * 9 + 31), idp = PAYS[Pp[k] - 1].id; if (t < .09) set(x, y + 1, z, v.TUFT); else if (t < (idp === 'ferme' ? .16 : .12)) set(x, y + 1, z, idp === 'ferme' ? v.FLOWER_Y : v.FLOWER_R + bas(h2(x, z * 3) * 3)); }

    // ---------- le décor des couronnes des îles du ciel, et une longue-vue sur chacune ----------
    poi.vues = [];
    M.couronnes.forEach(function (C) {
      var I = C.ile, th = I.theme, cols = C.cols, n = 0, veut = { meadow: 9, forest: 16, ice: 12, volcano: 7, star: 7 }[th] || 6, occupe = [];
      // la longue-vue : au bord, le plus loin possible des autres îles
      var best = null; cols.forEach(function (c) { if (c[3] < .62 || c[3] > .84) return; var s = 1e9; (meta.islands || []).forEach(function (J) { if (J.id !== I.id && J.r >= 20) s = Math.min(s, hyp(c[0] - J.x, c[2] - J.z)); }); s += 6 * h2(c[0], c[2]); if (!best || s > best.s) best = { s: s, c: c }; });
      if (best) {
        var bx = best.c[0], by = best.c[1], bz = best.c[2], ok = true; for (var a = -1; a <= 1 && ok; a++) for (var c = -1; c <= 1 && ok; c++) { var t = get(bx + a, by + 1, bz + c); if (t && t < 100) ok = false; }
        for (a = -1; a <= 1; a++) for (c = -1; c <= 1; c++) { for (var yy = by - 2; yy <= by; yy++) if (!get(bx + a, yy, bz + c) || yy === by) set(bx + a, yy, bz + c, yy === by ? v.MARBLE : v.STONE); for (yy = by + 1; yy <= by + 4; yy++) if (get(bx + a, yy, bz + c)) set(bx + a, yy, bz + c, 0); }
        set(bx + 1, by + 1, bz + 1, v.MARBLE); set(bx + 1, by + 2, bz + 1, v.GOLDLAMP);
        poi.vues.push({ ile: I.id, nom: I.name, x: bx + .5, y: by + 1, z: bz + .5 }); occupe.push([bx, bz, 5]);
      }
      for (var e = 0; e < cols.length * 3 && n < veut; e++) {
        var q = cols[bas(h2(e * 31 + I.x, e * 17 + I.z) * cols.length)], x = q[0], y = q[1], z = q[2]; if (q[3] > .88) continue;
        if (occupe.some(function (u) { return hyp(u[0] - x, u[1] - z) < u[2]; })) continue; if (get(x, y + 1, z) || get(x, y + 4, z)) continue;
        var libre = true; for (a = -2; a <= 2 && libre; a++) for (c = -2; c <= 2 && libre; c++) { var b = get(x + a, y + 1, z + c), b2 = get(x + a, y + 2, z + c); if ((b && b < 100) || (b2 && b2 < 100)) libre = false; var s2 = get(x + a, y, z + c); if (s2 === v.ROAD || s2 === v.CONCRETE || s2 === v.LINE || s2 === v.LINEX) libre = false; }
        if (!libre) continue; var rr = h2(x * 3, z * 7);
        if (th === 'meadow' || th === 'forest') chene(x, y + 1, z, 4 + bas(rr * 3));
        else if (th === 'ice') { if (I.id !== 'givre' && rr < .5) sapin(x, y + 1, z, 4 + bas(rr * 6), true); else for (yy = 1; yy <= 2 + bas(rr * 5); yy++) set(x, y + yy, z, v.ICE); }
        else if (th === 'volcano') rocher(x, y + 1, z, 1 + bas(rr * 3), rr < .4 ? v.OBSIDIAN : v.STONE);
        else rocher(x, y + 1, z, 1 + bas(rr * 2), v.SNOW);
        occupe.push([x, z, 5]); n++; stats.arbres++;
      }
      if (th === 'meadow' || th === 'forest') cols.forEach(function (c2) { if (get(c2[0], c2[1], c2[2]) !== v.GRASS || get(c2[0], c2[1] + 1, c2[2])) return; var t2 = h2(c2[0] * 5 + 7, c2[2] * 9 + 3); if (t2 < .1) set(c2[0], c2[1] + 1, c2[2], v.TUFT); else if (t2 < .13) set(c2[0], c2[1] + 1, c2[2], v.FLOWER_R + bas(h2(c2[0], c2[2]) * 3)); });
    });

    // ---------- des monstres dans quatre des nouveaux pays, et des panneaux aux carrefours ----------
    var zs = [['gm-sapins', 'Bois des Sapins', 140, 268, { mutant: 3, toilet: 2 }], ['gm-dunes', 'Désert des Dunes', -62, 262, { boumeur: 2, mutant: 2 }], ['gm-monts', 'Pics des Neiges', -140, 238, { colosse: 1, mutant: 2 }], ['gm-champis', 'Bois des Champignons Géants', 200, 232, { toilet: 2, mutant: 2 }]];
    zs.forEach(function (q) { var p = polaire(q[2], q[3]); (meta.zones || (meta.zones = [])).push({ id: q[0], name: q[1], x: p.x, z: p.z, y: SOL, r: 18, spawns: q[4] }); });
    var NOMS = { '-90': ['🏜️ PYRAMIDE DES DUNES →', '❄️ ← PIC DES NEIGES'], '0': ['🏖️ ← LAGON', '🔦 PHARE ET DÉPART DU CIRCUIT →'], '55': ['🌻 FERME DE MAMIE TOURNESOL →', '🏁 ← DÉPART DU CIRCUIT'], '180': ['🪓 ← BOIS DES SAPINS', '🍄 CAMPING DES CHAMPIGNONS →'] };
    REG.LIAISONS.forEach(function (th) {
      var ux = cos(th * RAD), uz = sin(th * RAD), tx = -uz, tz = ux, f = Math.abs(ux) > Math.abs(uz) ? (ux > 0 ? 'w' : 'e') : (uz > 0 ? 'n' : 's');
      var p = [rond(ux * 108 + tx * 6), rond(uz * 108 + tz * 6)], yb = W.topAt(p[0], p[1], SOL + 6, SOL - 2);
      if (yb > 0 && o.naturel(get(p[0], yb, p[1])) && !get(p[0], yb + 1, p[1])) panneau(p[0], yb, p[1], '🏁 GRAND CIRCUIT : tout droit', f);
      var rc = rayonCircuit(th), nn = NOMS[String(th)] || [];
      [[-1, 0], [1, 1]].forEach(function (s) { var q2 = [rond(ux * (rc - 9) + tx * s[0] * 7), rond(uz * (rc - 9) + tz * s[0] * 7)], yq = anneau(q2[0], q2[1]); if (yq >= SOL && nn[s[1]] && !get(q2[0], yq + 1, q2[1])) panneau(q2[0], yq, q2[1], nn[s[1]], f); });
    });
  };

  // =====================================================================================
  //  3. LE JEU : personnages, petites missions, vitesse sur route, mondes lointains cachés
  // =====================================================================================
  // ---------- personnages en petits blocs (devant = -z), même fabrication que le Camp des Amis ----------
  function yeux(x, y, z, iris) { var o = []; [-x, x].forEach(function (k) { o.push([.15, .17, .03, k, y, z, 0xffffff], [.09, .12, .03, k, y - .01, z - .015, iris], [.05, .07, .03, k, y - .01, z - .03, 0x14101c]); }); return o; }
  function perso(K, o) {
    var g = new K.Group(), r = new K.Group(), L = K.Ln, e = o.taille || 1; r.scale.setScalar(e); g.add(r);
    var peau = o.peau || 0xf2c79a, haut = o.haut, basC = o.bas || 0x3a4660, ch = o.cheveux || 0x5a3a22;
    var jambe = function (x) { return L(r, [[.24, .5, .26, 0, -.25, 0, basC], [.26, .12, .34, 0, -.5, -.04, o.chaussures || 0x2a2230]], x, .56, 0); }, lL = jambe(-.16), lR = jambe(.16);
    var corps = [[.7, .68, .42, 0, .9, 0, haut]]; if (o.salopette) corps.push([.5, .4, .04, 0, .84, -.22, o.salopette], [.1, .3, .04, -.2, 1.1, -.22, o.salopette], [.1, .3, .04, .2, 1.1, -.22, o.salopette]); if (o.foulard) corps.push([.5, .12, .46, 0, 1.2, 0, o.foulard], [.14, .2, .04, 0, 1.08, -.23, o.foulard]); if (o.carreaux) corps.push([.72, .1, .44, 0, 1.02, 0, o.carreaux], [.72, .1, .44, 0, .78, 0, o.carreaux], [.1, .68, .44, -.14, .9, 0, o.carreaux], [.1, .68, .44, .16, .9, 0, o.carreaux]);
    var body = L(r, corps);
    var bras = function (x) { return L(r, [[.2, .46, .24, 0, -.2, 0, haut], [.18, .16, .2, 0, -.5, 0, peau]], x, 1.2, 0); }, aL = bras(-.46), aR = bras(.46);
    var t = [[.56, .52, .5, 0, .28, 0, peau], [.1, .08, .06, 0, .2, -.27, o.nez || 0xe0a07a]].concat(yeux(.14, .34, -.255, o.iris || 0x3a6ab0));
    if (o.barbe) t.push([.5, .24, .1, 0, .08, -.26, o.barbe], [.58, .2, .3, 0, .1, -.06, o.barbe]);
    if (o.moustache) t.push([.3, .07, .05, 0, .14, -.28, o.moustache]);
    if (o.chignon) t.push([.6, .2, .54, 0, .52, .02, ch], [.26, .24, .26, 0, .62, .2, ch]); else if (!o.chauve) t.push([.6, .16, .54, 0, .54, .02, ch], [.6, .34, .14, 0, .36, .22, ch]);
    if (o.couettes) t.push([.14, .3, .14, -.36, .3, .1, ch], [.14, .3, .14, .36, .3, .1, ch]);
    var c = o.chapeau, cc = o.couleurChapeau;
    if (c === 'paille') t.push([1.02, .06, 1, 0, .58, 0, 0xe8c85a], [.56, .2, .52, 0, .7, 0, 0xe8c85a], [.58, .06, .54, 0, .64, 0, cc || 0xd23b3b]);
    else if (c === 'casque') t.push([.64, .36, .6, 0, .52, .02, cc || 0xd23b3b], [.64, .1, .1, 0, .42, -.3, 0x222630], [.1, .36, .62, 0, .54, .02, 0xffffff]);
    else if (c === 'scout') t.push([.96, .05, .94, 0, .58, 0, 0x8a6a3a], [.54, .22, .5, 0, .7, 0, 0x8a6a3a], [.56, .06, .52, 0, .63, 0, cc || 0x2f8a4a]);
    else if (c === 'colonial') t.push([.84, .06, .9, 0, .56, -.04, 0xe9dcb8], [.6, .26, .56, 0, .7, 0, 0xe9dcb8], [.62, .05, .58, 0, .62, 0, 0x8a6a3a]);
    else if (c === 'bonnet') t.push([.62, .22, .56, 0, .6, .02, cc || 0xd23b3b], [.64, .08, .58, 0, .5, .02, 0xffffff], [.16, .16, .16, 0, .78, .02, 0xffffff]);
    else if (c === 'cire') t.push([.9, .06, 1, 0, .56, .06, 0xf2c21a], [.6, .22, .56, 0, .68, 0, 0xf2c21a]);
    else if (c === 'bandeau') t.push([.6, .1, .54, 0, .46, .02, cc || 0xff7a2e]);
    if (o.lunettes) t.push([.2, .16, .03, -.14, .34, -.275, 0x222630], [.2, .16, .03, .14, .34, -.275, 0x222630], [.1, .04, .03, 0, .36, -.275, 0x222630]);
    var head = L(r, t, 0, 1.28, 0);
    g.userData = { root: r, body: body, head: head, armL: aL, armR: aR, legL: lL, legR: lR, height: 1.9 * e };
    return g;
  }
  function poule(K, i) { var g = new K.Group(), r = new K.Group(), c = [0xffffff, 0xf2d9a0, 0xb5651d, 0xffffff, 0x444a55, 0xf2d9a0][i % 6]; g.add(r); var b = K.Ln(r, [[.4, .34, .5, 0, .36, 0, c], [.3, .12, .2, 0, .5, .28, c], [.08, .2, .06, -.1, .1, 0, 0xf2a01a], [.08, .2, .06, .1, .1, 0, 0xf2a01a]]); var h = K.Ln(r, [[.24, .26, .22, 0, .12, 0, c], [.1, .07, .12, 0, .1, -.16, 0xf2a01a], [.06, .12, .16, 0, .3, 0, 0xd23b3b], [.05, .05, .03, -.09, .16, -.1, 0x14101c], [.05, .05, .03, .09, .16, -.1, 0x14101c]], 0, .52, -.22); g.userData = { root: r, body: b, head: h, height: .9 }; return g; }
  var OBJETS = {
    eclat: { b: [[.34, .34, .34, 0, 0, 0, 0xfff3a0, .8, .8, 0], [.2, .52, .2, 0, 0, 0, 0xffffff]], rayon: 0xfff3a0 },
    champidor: { b: [[.16, .3, .16, 0, -.12, 0, 0xfff6e0], [.5, .16, .5, 0, .08, 0, 0xffc928], [.34, .12, .34, 0, .2, 0, 0xffc928], [.1, .04, .1, .12, .28, .05, 0xffffff]], rayon: 0xffc928 },
    tablette: { b: [[.46, .58, .1, 0, 0, 0, 0xd9c08a], [.3, .06, .12, 0, .14, 0, 0x2aa7c9], [.06, .26, .12, -.1, -.06, 0, 0x2aa7c9], [.14, .06, .12, .08, -.12, 0, 0x2aa7c9]], rayon: 0x2aa7c9 },
    coco: { b: [[.4, .4, .4, 0, 0, 0, 0x7a4a22], [.3, .46, .3, 0, 0, 0, 0x8a5a2c], [.08, .08, .05, -.08, .06, -.21, 0x2a1a0c], [.08, .08, .05, .08, .06, -.21, 0x2a1a0c]], rayon: 0x6fd24a },
    colis: { b: [[.5, .4, .5, 0, 0, 0, 0xc99a5a], [.52, .1, .12, 0, 0, 0, 0xd23b3b], [.12, .42, .52, 0, 0, 0, 0xd23b3b]], rayon: 0xff9a3d }
  };
  function objet(K, type) { var g = new K.Group(), s = new K.Group(), d = OBJETS[type]; g.add(s); K.Ln(s, d.b); g.add(K.beam(d.rayon, 26, .42)); g.userData = { spin: s }; return g; }
  function longueVue(K) { var g = new K.Group(); K.Ln(g, [[.08, 1.1, .08, -.2, .55, .12, 0x6a4a2a, .18, 0, .18], [.08, 1.1, .08, .2, .55, .12, 0x6a4a2a, .18, 0, -.18], [.08, 1.1, .08, 0, .55, -.2, 0x6a4a2a, -.25, 0, 0], [.2, .2, .2, 0, 1.12, 0, 0x3a3340]]); var t = K.Ln(g, [[.2, .2, .9, 0, 0, 0, 0xd9a521], [.26, .26, .16, 0, 0, -.5, 0xffd34d], [.16, .16, .2, 0, 0, .5, 0x3a3340]], 0, 1.3, 0); t.rotation.x = .25; return g; }
  function drapeau(K) { var g = new K.Group(); K.Ln(g, [[.9, .5, .05, .5, 0, 0, 0xe23f4e], [.3, .18, .06, .5, .02, 0, 0xffe066]]); return g; }
  function banderole(K, texte) { var g = new K.Group(), t = K.label(texte, '#ffe9a8', 1.6, 'rgba(0,0,0,.45)'); g.add(t); return g; }

  // ---------- les textes ----------
  var PNJ = {
    gaspard: { nom: 'Gaspard le gardien', ico: '🔦', col: '#c98a12', pitch: .75, lieu: 'phare', look: { haut: 0xf2c21a, bas: 0x3a4660, chapeau: 'cire', barbe: 0xf4f4f4, taille: 1.05 } },
    mamie: { nom: 'Mamie Tournesol', ico: '🌻', col: '#b8860b', pitch: 1.25, lieu: 'ferme', look: { haut: 0x6fae4a, bas: 0x7a5a3a, salopette: 0x3f6fb5, chapeau: 'paille', cheveux: 0xe6e6e6, chignon: true, lunettes: true, taille: .95 } },
    zoom: { nom: 'Zoom la pilote', ico: '🏁', col: '#d23b3b', pitch: 1.3, lieu: 'paddock', look: { haut: 0xd23b3b, bas: 0x22262e, chapeau: 'casque', couleurChapeau: 0xffd34d, foulard: 0xffffff } },
    rondin: { nom: 'Rondin le bûcheron', ico: '🪓', col: '#a0522d', pitch: .7, lieu: 'scierie', look: { haut: 0xc0392b, carreaux: 0x2a2230, bas: 0x3a4660, chapeau: 'bonnet', couleurChapeau: 0x2f8a4a, barbe: 0x7a4a22, taille: 1.15 } },
    castor: { nom: 'Chef Castor', ico: '⛺', col: '#2f8a4a', pitch: 1, lieu: 'camping', look: { haut: 0xc9a85a, bas: 0x5a7a3a, chapeau: 'scout', foulard: 0xd23b3b, moustache: 0x5a3a22 } },
    sablier: { nom: 'Professeur Sablier', ico: '🏜️', col: '#b8792a', pitch: .9, lieu: 'temple', look: { haut: 0xe9dcb8, bas: 0x8a6a3a, chapeau: 'colonial', lunettes: true, moustache: 0xf4f4f4, cheveux: 0xf4f4f4 } },
    liane: { nom: 'Liane l\'exploratrice', ico: '🦜', col: '#2e9a6a', pitch: 1.35, lieu: 'cabane', look: { haut: 0x2e9a6a, bas: 0x7a5a3a, chapeau: 'bandeau', cheveux: 0x2a1a0c, couettes: true, peau: 0xc98e62, taille: .9 } },
    edel: { nom: 'Edelweiss la guide', ico: '🏔️', col: '#3a7ac8', pitch: 1.15, lieu: 'pied', look: { haut: 0x3a7ac8, bas: 0x2a2f3a, chapeau: 'bonnet', couleurChapeau: 0xe23f4e, foulard: 0xffffff, cheveux: 0xe0b040, couettes: true } }
  };
  // type collecte : ramasser n objets puis revenir. pieces : récompense.
  var MISSIONS = {
    phare: { pnj: 'gaspard', titre: 'Le phare éteint', objet: 'eclat', n: 3, pieces: 120, couleur: '#ffe066',
      debut: "Nom d'une crevette ! Mon phare s'est éteint : le vent a emporté ses 3 ÉCLATS DE LUMIÈRE sur la plage. Tu me les rapportes ? Ils brillent en jaune.",
      encore: ['Encore {n} éclats ! Cherche les rayons jaunes sur le sable.', 'Encore 1 éclat ! Cherche le grand rayon jaune.'], mission: '🔦 Mission : retrouve les 3 éclats de lumière sur la plage', pris: '✨ Éclat de lumière ', retour: '✨ Les 3 éclats ! Retourne voir Gaspard au phare',
      quiz: { title: '🔦 Rallumer le phare', intro: 'Il faut régler la lanterne ! Réponds juste à 2 calculs.', need: 2 },
      fin: { title: 'LE PHARE EST RALLUMÉ !', text: '🔦 Il éclaire de nouveau tout le bord du monde', sub: "Monte l'escalier : de là-haut on voit très loin" }, apres: "Grâce à toi, les bateaux des nuages ne se perdront plus. Tu peux monter tout en haut !" },
    poules: { pnj: 'mamie', titre: 'Les poules de Mamie', objet: 'poule', n: 6, pieces: 100, couleur: '#ffd34d',
      debut: "Oh, bonjour mon lapin ! J'ai laissé le poulailler ouvert et mes 6 POULES se promènent partout autour de la ferme. Tu veux bien les attraper ? Il suffit de les toucher.",
      encore: ['Encore {n} poules ! Elles ne sont jamais bien loin des champs.', 'Encore 1 poule ! Cherche son rayon doré près des champs.'], mission: '🐔 Mission : attrape les 6 poules autour de la ferme', pris: '🐔 Poule ', retour: '🐔 Les 6 poules ! Retourne voir Mamie Tournesol',
      fin: { title: 'LES POULES SONT RENTRÉES !', text: '🐔 Mamie Tournesol te fait un gros bisou', sub: 'Elle te donne aussi des œufs tout frais' }, apres: "Mes cocottes sont au chaud. Reviens quand tu veux, mon lapin !" },
    champis: { pnj: 'castor', titre: 'Les champignons dorés', objet: 'champidor', n: 5, pieces: 110, couleur: '#ffc928',
      debut: "Toujours prêt ! Pour la soupe du camp, il me faut 5 CHAMPIGNONS DORÉS. Ils poussent au pied des champignons géants, dans tout le bois. Bonne chasse, éclaireur !",
      encore: ['Encore {n} champignons dorés ! Suis les rayons dorés entre les champignons géants.', 'Encore 1 champignon doré, éclaireur !'], mission: '🍄 Mission : trouve les 5 champignons dorés', pris: '🍄 Champignon doré ', retour: '🍄 Les 5 champignons ! Retourne au camping voir Chef Castor',
      fin: { title: 'LA SOUPE EST PRÊTE !', text: '🍄 Tu gagnes le badge du Bois des Champignons', sub: 'Chef Castor te garde un bol au chaud' }, apres: "La meilleure soupe du monde. Enfin, du Grand Monde !" },
    temple: { pnj: 'sablier', titre: 'Le secret de la pyramide', objet: 'tablette', n: 3, pieces: 150, couleur: '#2aa7c9',
      debut: "Fascinant ! La grille de cette pyramide s'ouvre avec 3 TABLETTES BLEUES. Le vent du désert les a éparpillées dans les dunes. Rapporte-les, et nous verrons ce qu'elle cache !",
      encore: ['Encore {n} tablettes ! Cherche les rayons bleus dans les dunes.', 'Encore 1 tablette. Nous y sommes presque !'], mission: '🏜️ Mission : trouve les 3 tablettes bleues dans les dunes', pris: '🔷 Tablette ', retour: '🔷 Les 3 tablettes ! Retourne voir le Professeur Sablier',
      quiz: { title: '🏜️ Le code de la pyramide', intro: 'Les tablettes donnent 3 calculs. Trouve les bonnes réponses pour ouvrir la grille !', need: 3 },
      fin: { title: 'LA PYRAMIDE EST OUVERTE !', text: '🏆 Entre vite : la salle au trésor est au bout du couloir', sub: 'Le Professeur note tout dans son carnet' }, apres: "Une salle toute en or... Je vais en parler pendant cent ans !" },
    cocos: { pnj: 'liane', titre: 'Le goûter des perroquets', objet: 'coco', n: 4, pieces: 90, couleur: '#6fd24a',
      debut: "Chut, écoute... Mes perroquets ont faim ! Il leur faut 4 NOIX DE COCO. Elles sont tombées à la lisière de la jungle. Tu les trouves, et je te montre ma cabane dans l'arbre !",
      encore: ['Encore {n} noix de coco ! Suis les rayons verts au bord de la jungle.', 'Encore 1 noix de coco !'], mission: '🥥 Mission : trouve les 4 noix de coco à la lisière de la jungle', pris: '🥥 Noix de coco ', retour: '🥥 Les 4 noix de coco ! Retourne voir Liane',
      fin: { title: 'LES PERROQUETS SE RÉGALENT !', text: '🦜 La cabane perchée est à toi', sub: "Monte par l'escalier qui tourne autour du tronc" }, apres: "Tu es de la tribu maintenant. La cabane est aussi la tienne !" }
  };
  var VUES = { depart: "Tout en bas, une grande route fait le tour du monde : c'est le GRAND CIRCUIT.", foret: "Au sud du monde d'en bas, un grand moulin se dresse près des tournesols de Mamie.", glace: "À l'ouest, des champignons plus grands que des maisons. Si, si !", volcan: "À l'est, un phare rayé rouge et blanc garde le bord du monde.", etoile: "Au nord, une pyramide dort dans le sable. Qui l'a construite ?", givre: "Les Pics des Neiges ! Il paraît qu'on peut grimper tout en haut." };
  var COULEUR_PAYS = { plage: '#ffe9a8', ferme: '#ffd34d', sapins: '#7fd28a', champis: '#ff8f7a', monts: '#bfe8ff', dunes: '#f2c98a', jungle: '#6fd24a' };

  function Jeu(game, K) {
    var self = this; this.game = game; this.K = K; this.t = 0; this.s = this.fresh(); this.built = false; this.talk = 0; this.horloge = 0;
    this.root = new K.Group(); game.scene.add(this.root);
    this.baseVoiture = { maxSpeed: K.voitures.car.maxSpeed, accel: K.voitures.car.accel };
    window.MCRoute = { v: 1, a: 1 };
    this.dom();
    var m = game.missions, u0 = m.update, vu = false;
    m.update = function (dt) { u0.call(m, dt); try { self.update(dt); } catch (e) { if (!vu) { vu = true; console.error('grand-monde', e); } } };
    var sv = game.saver; if (sv && sv.collect) { var c0 = sv.collect; sv.collect = function () { var d = c0.call(sv); try { (d.mods || (d.mods = {})).grandMonde = self.serialize(); } catch (e) { } return d; }; }
  }
  var P = Jeu.prototype;
  P.fresh = function () { return { v: 1, m: {}, vues: [], pays: [], sommet: 0, tournee: 0, course: { etat: 0, record: 0, tours: 0 }, tresor: 0, intro: 0, tout: 0 }; };
  P.etat = function (id) { return this.s.m[id] || (this.s.m[id] = { stage: 0, got: [] }); };
  P.serialize = function () { return JSON.parse(JSON.stringify(this.s)); };
  P.deserialize = function (d) { this.s = this.fresh(); if (d && d.v === 1) { for (var k in this.s) if (d[k] != null) this.s[k] = JSON.parse(JSON.stringify(d[k])); } if (this.s.course.etat === 1 || this.s.course.etat === 2) this.s.course.etat = 0; this.sync(); };
  P.sol = function (x, z, haut, bas2) { var y = this.game.world.topAt(x, z, haut == null ? 70 : haut, bas2 == null ? 15 : bas2); return y < 0 ? null : y + 1; };
  // un endroit dégagé près de (x, z) : ni arbre, ni eau, ni route
  P.poseLibre = function (x, z, yRef) {
    var W = this.game.world, v = this.K.blocs, dep = yRef == null ? 60 : yRef + 3;
    for (var r = 0; r <= 7; r++) for (var i = 0; i < Math.max(1, r * 6); i++) {
      var a = i / Math.max(1, r * 6) * TAU, px = rond(x + cos(a) * r), pz = rond(z + sin(a) * r), y = W.topAt(px, pz, dep, 15); if (y < 0) continue;
      var b = W.get(px, y, pz); if (b === v.LEAVES || b === v.WOOD || b === v.JLEAVES || b === v.BARK || b === v.ROAD || b === v.CONCRETE || b === v.LINE || b === v.LINEX || b === v.MARBLE || b === v.ROOF || b === v.BRICK || b === v.GOLDBRICK || b === v.MOSS && W.get(px, y - 1, pz) === v.MOSS) continue;
      if (W.get(px, y + 1, pz) === v.WATER || W.get(px, y, pz) === v.WATER) continue;
      return { x: px + .5, y: y + 1, z: pz + .5 };
    }
    return { x: x + .5, y: (this.sol(x, z) || REG.SOL + 1), z: z + .5 };
  };
  P.dom = function () {
    if (typeof document === 'undefined') return;
    var st = document.createElement('style');
    st.textContent = '#gm-dialog{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);width:min(660px,calc(100vw - 32px));background:rgba(255,250,240,.97);color:#2a2238;border:4px solid #2a2238;border-radius:18px;padding:12px 18px 14px;font-family:var(--text,sans-serif);font-weight:800;font-size:19px;line-height:1.35;box-shadow:0 6px 0 rgba(0,0,0,.3);z-index:7;pointer-events:none}#gm-dialog b{display:block;font-family:var(--title,sans-serif);font-weight:400;font-size:21px;margin-bottom:3px;letter-spacing:.5px}#gm-dialog.cache,#gm-chrono.cache{display:none}#gm-chrono{position:fixed;left:50%;top:74px;transform:translateX(-50%);background:rgba(20,16,28,.82);color:#fff;border:3px solid #ffd34d;border-radius:14px;padding:6px 16px;font-family:var(--title,sans-serif);font-size:24px;letter-spacing:1px;z-index:7;pointer-events:none;white-space:nowrap}#gm-chrono small{font-size:15px;opacity:.85;margin-left:10px}@media(max-height:480px){#gm-dialog{left:45%;bottom:84px;width:min(390px,calc(100vw - 440px));min-width:260px;font-size:14px;line-height:1.25;padding:7px 12px 9px;border-width:3px}#gm-dialog b{font-size:17px}#gm-chrono{top:46px;font-size:17px;padding:3px 10px}}';
    document.head.appendChild(st);
    this.dlg = document.createElement('div'); this.dlg.id = 'gm-dialog'; this.dlg.className = 'cache'; document.body.appendChild(this.dlg);
    this.chrono = document.createElement('div'); this.chrono.id = 'gm-chrono'; this.chrono.className = 'cache'; document.body.appendChild(this.chrono);
  };
  P.payer = function (n, raison) {
    var A = window.MCArgent; if (A && A.gagner) { try { A.gagner(n, raison); return '+' + n + ' pièces'; } catch (e) { } }
    var p = this.game.player, v = this.K.blocs, k = Math.max(5, Math.round(n / 5)); p.build[v.GOLDBRICK] = (p.build[v.GOLDBRICK] || 0) + k; if (!p.buildType) p.buildType = v.GOLDBRICK; this.K.emit('hud:items'); return '+' + k + ' blocs dorés';
  };
  P.sauver = function () { var s = this.game.saver; if (s && s.save) s.save(); };

  P.build = function () {
    var self = this, K = this.K, g = this.game, poi = GM.poi || {}, SOL = REG.SOL; this.built = true;
    this.npcs = []; this.by = {}; this.items = {}; this.zones = [];
    var pied = polaire(-116, rayonCircuit(-116) - 9);
    var OU = { phare: poi.phare && poi.phare.porte, ferme: poi.ferme, paddock: poi.paddock && { x: poi.paddock.x + poi.paddock.tx * 14 - poi.paddock.ux * 3, z: poi.paddock.z + poi.paddock.tz * 14 - poi.paddock.uz * 3, y: poi.paddock.y }, scierie: poi.scierie, camping: poi.camping && { x: poi.camping.x + 3, z: poi.camping.z + 2, y: poi.camping.y }, temple: poi.temple && { x: poi.temple.x + poi.temple.cote[0] * 3, z: poi.temple.z + poi.temple.cote[1] * 3, y: poi.temple.y }, cabane: poi.cabane, pied: { x: pied.x, z: pied.z } };
    Object.keys(PNJ).forEach(function (id) {
      var d = PNJ[id], o = OU[d.lieu]; if (!o) return; var p = self.poseLibre(bas(o.x), bas(o.z), o.y), m = perso(K, d.look);
      m.position.set(p.x, p.y, p.z); m.rotation.y = Math.atan2(p.x, p.z); self.root.add(m);
      var n = { id: id, nom: d.nom, ico: d.ico, col: d.col, pitch: d.pitch, m: m, h: m.userData.height, x: p.x, y: p.y, z: p.z, yaw0: m.rotation.y, talkT: 0, mark: K.marker() }; self.root.add(n.mark); self.npcs.push(n); self.by[id] = n;
    });
    // les objets à ramasser
    var lg = poi.lagon || { x: 220, z: -30, r: 15 };
    var OBJ = {
      phare: [polaire(-14, 274), polaire(27, 270), { x: bas(lg.x - lg.r + 5), z: bas(lg.z) }],
      champis: [polaire(170, 248), polaire(180, 270), polaire(193, 224), polaire(199, 272), polaire(207, 246)],
      temple: [polaire(-98, 248), polaire(-71, 246), polaire(-89, 268)],
      cocos: [polaire(-30, 246), polaire(-35, 268), polaire(-14, 246), polaire(-25, 276)]
    };
    Object.keys(OBJ).forEach(function (id) { self.items[id] = OBJ[id].map(function (q, i) { var p = id === 'phare' && i === 2 ? { x: q.x + .5, y: (self.sol(q.x, q.z, 30, 15) || SOL + 1), z: q.z + .5 } : self.poseLibre(q.x, q.z), m = objet(K, MISSIONS[id].objet); m.position.set(p.x, p.y, p.z); self.root.add(m); return m; }); });
    // les poules : elles se promènent autour de leur coin
    var F = poi.ferme || { x: 87, z: 208 };
    this.items.poules = [0, 1, 2, 3, 4, 5].map(function (i) { var a = i / 6 * TAU + .5, r = 17 + (i % 3) * 6, p = self.poseLibre(bas(F.x + cos(a) * r), bas(F.z + 5 + sin(a) * r)), m = poule(K, i); m.position.set(p.x, p.y, p.z); m.add(K.beam(0xffd34d, 20, .36)); m.userData.maison = { x: p.x, z: p.z }; m.userData.cap = a; m.userData.pause = i; self.root.add(m); return m; });
    // décor vivant : feu et tentes du camping, banderole du départ, lumière du phare, drapeau du sommet, longues-vues
    if (poi.camping) { this.feu = K.fire(); this.feu.position.set(poi.camping.x, poi.camping.y, poi.camping.z); this.feu.userData.setLit(1); this.root.add(this.feu); var T = window.MCAmis && window.MCAmis.modeles && window.MCAmis.modeles.tente; if (T) [[-5, -3, .9, 0x2f8a4a], [5, -3, -.9, 0xe0553a], [-1, 6, 3.1, 0x3a7ac8]].forEach(function (q) { var t = T(K, q[3], 0xfff0dc), y = self.sol(poi.camping.x + q[0], poi.camping.z + q[1], 30, 18) || poi.camping.y; t.position.set(poi.camping.x + q[0], y, poi.camping.z + q[1]); t.rotation.y = q[2]; self.root.add(t); }); }
    if (poi.paddock) { var d = poi.paddock.depart, b = banderole(K, '🏁 GRAND CIRCUIT'); b.position.set(d.x, d.y + 10.6, d.z); this.root.add(b); }
    if (poi.phare) { this.lumiere = new K.Group(); var f1 = K.beam(0xfff2a0, 46); f1.rotation.z = Math.PI / 2; f1.position.x = 23; this.lumiere.add(f1); this.lumiere.position.set(poi.phare.lampe.x, poi.phare.lampe.y + .2, poi.phare.lampe.z); this.root.add(this.lumiere); }
    if (poi.pic) { this.drapeau = drapeau(K); this.drapeau.position.set(poi.pic.mat.x, poi.pic.mat.y + .2, poi.pic.mat.z); this.root.add(this.drapeau); this.sommetRayon = K.beam(0xbfe8ff, 16); this.sommetRayon.position.set(poi.pic.x, poi.pic.y, poi.pic.z); this.root.add(this.sommetRayon); }
    this.vues = (poi.vues || []).map(function (q) { var m = longueVue(K); m.position.set(q.x, q.y, q.z); m.rotation.y = Math.atan2(q.x - (q.cx || 0), q.z - (q.cz || 0)); self.root.add(m); var mk = K.marker(); self.root.add(mk); return { q: q, m: m, mark: mk }; });
    // la tournée : le colis porté par le joueur
    this.colis = objet(K, 'colis'); this.root.add(this.colis); this.colisRayon = K.beam(0xff9a3d, 18); this.root.add(this.colisRayon);
    // le Grand Prix : les portes à franchir (une tous les 30 degrés)
    this.portes = []; if (poi.paddock) for (var i = 0; i < 12; i++) { var th = poi.paddock.th + i * 30, rc = rayonCircuit(th); this.portes.push({ x: cos(th * RAD) * rc, z: sin(th * RAD) * rc, y: SOL + 1 }); }
    this.porteRayon = [K.beam(0x7cf0ff, 26), K.beam(0x7cf0ff, 26)]; this.porteRayon.forEach(function (r) { self.root.add(r); r.visible = false; });
    // la salle au trésor de la pyramide
    if (poi.temple) { this.coffre = new K.Group(); K.Ln(this.coffre, [[.9, .5, .6, 0, .25, 0, 0x8a5c32], [.94, .2, .64, 0, .58, 0, 0xb5651d], [.96, .08, .66, 0, .46, 0, 0xffd34d], [.14, .18, .06, 0, .44, -.33, 0xffd34d]]); this.coffre.add(K.beam(0xffd34d, 4)); this.coffre.position.set(poi.temple.salle.x, poi.temple.salle.y, poi.temple.salle.z); this.root.add(this.coffre); }
    this.sync();
  };

  P.sync = function () {
    if (!this.built) return; var s = this.s, self = this, W = this.game.world, poi = GM.poi || {};
    Object.keys(this.items).forEach(function (id) { var e = self.etat(id); self.items[id].forEach(function (m, i) { m.visible = e.stage === 1 && e.got.indexOf(i) < 0; }); });
    if (this.lumiere) this.lumiere.visible = this.etat('phare').stage === 3;
    if (this.drapeau) this.drapeau.visible = !!s.sommet; if (this.sommetRayon) this.sommetRayon.visible = this.etat('sommet').stage === 1 && !s.sommet;
    if (this.coffre) this.coffre.visible = !s.tresor;
    if (poi.temple && this.etat('temple').stage === 3) poi.temple.porte.forEach(function (c) { if (!W.get(c[0], c[1], c[2])) return; W.setRaw(c[0], c[1], c[2], 0); [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (d) { var ch = W.chunk((c[0] + d[0]) >> 5, (c[1] + d[1]) >> 5, (c[2] + d[2]) >> 5); if (ch) W.dirty.add(ch); }); });   // sans passer par les blocs du joueur : l'état de la mission suffit, et un ami en duo n'ouvre pas la pyramide de l'autre
    this.vues.forEach(function (u) { u.mark.userData.set(s.vues.indexOf(u.q.ile) < 0 ? '!' : null); });
  };

  P.say = function (who, txt, dur) {
    var a = this.game.audio; if (a) a.play('villager', { pitch: who.pitch || 1 });
    who.talkT = 2.6; this.parle = who; this.talk = dur || 10;
    if (!this.dlg) return; this.dlg.innerHTML = ''; var b = document.createElement('b'), d = document.createElement('div');
    b.textContent = who.ico + ' ' + who.nom; b.style.color = who.col; d.textContent = this.K.tx ? this.K.tx(txt) : txt; this.dlg.append(b, d); this.dlg.classList.remove('cache');
  };
  P.fin = function () { this.talk = 0; this.parle = null; if (this.dlg) this.dlg.classList.add('cache'); };
  P.faites = function () { var s = this.s, n = 0, self = this; Object.keys(MISSIONS).forEach(function (id) { if (self.etat(id).stage === 3) n++; }); return n + (s.sommet ? 1 : 0) + (s.tournee === 9 ? 1 : 0) + (s.course.tours > 0 ? 1 : 0) + (s.vues.length >= this.vues.length && this.vues.length ? 1 : 0); };
  P.TOTAL = 9;
  P.bravo = function (o, pieces, raison) {
    var K = this.K, gain = this.payer(pieces, raison), self = this; o.sub = (o.sub ? o.sub + ' · ' : '') + gain; o.legendary = true; K.popup(o); if (this.game.audio) this.game.audio.play('victory'); this.sync();
    var n = this.faites(); this.game.later(5, function () { K.toast('🗺️ Missions du Grand Monde : ' + n + ' / ' + self.TOTAL, '#ffe066'); });
    if (n >= this.TOTAL && !this.s.tout) { this.s.tout = 1; this.game.later(8, function () { K.emit('medal', { id: 'grand-monde', title: 'Le tour du Grand Monde', icon: '🗺️', desc: 'Les 9 missions des nouveaux pays' }); self.game.player.heal(999); }); }
    this.sauver();
  };
  P.terminer = function (id) {
    var e = this.etat(id), M = MISSIONS[id], poi = GM.poi || {}, self = this; if (e.stage === 3) return; e.stage = 3;
    if (id === 'phare' && poi.phare) this.game.effects.burst(new this.K.V3(poi.phare.lampe.x, poi.phare.lampe.y, poi.phare.lampe.z), [0xfff2a0, 0xffffff], 80, 9, 1.4, .25);
    if (id === 'temple' && poi.temple) { if (this.game.audio) this.game.audio.play('gate'); }
    if (id === 'champis') this.K.emit('medal', { id: 'badge-champignons', title: 'Badge des Champignons', icon: '🍄', desc: 'La soupe de Chef Castor' });
    var f = M.fin; this.bravo({ title: f.title, text: f.text, sub: f.sub, color: M.couleur }, M.pieces, M.titre); void self;
  };

  P.parler = function (n) {
    var self = this, s = this.s, K = this.K, g = this.game, M = null, id = null;
    Object.keys(MISSIONS).forEach(function (k) { if (MISSIONS[k].pnj === n.id) { M = MISSIONS[k]; id = k; } });
    // une étape de la tournée du bûcheron passe avant le reste
    var etape = { mamie: 1, gaspard: 2, sablier: 3 }[n.id];
    if (etape && s.tournee === etape) { s.tournee = etape + 1; g.effects.burst(new K.V3(n.x, n.y + 1.2, n.z), [0xc99a5a, 0xffd34d, 0xffffff], 24, 4, .8, .14); if (g.audio) g.audio.play('pickup'); if (etape < 3) { this.say(n, ["Mes planches pour le poulailler ! Merci mon lapin. Le prochain colis est pour Gaspard, au PHARE, tout à l'est.", "Du bois pour réparer ma barque ! Bien joué, moussaillon. Le dernier colis est pour le Professeur, à la PYRAMIDE, au nord."][etape - 1], 12); K.toast('📦 Colis ' + etape + ' / 3 livré ! Suis le rayon orange', '#ff9a3d', true); } else { s.tournee = 9; this.fin(); this.bravo({ title: 'TOURNÉE TERMINÉE !', text: '📦 3 colis livrés aux quatre coins du monde', sub: 'Rondin dit que tu es le meilleur facteur', color: '#ff9a3d' }, 150, 'La tournée de Rondin'); } this.sync(); return; }
    if (n.id === 'rondin') {
      if (s.tournee === 0) { s.tournee = 1; this.say(n, "Salut, costaud ! J'ai 3 COLIS de planches à livrer : chez Mamie Tournesol, au phare, puis à la pyramide. C'est loin... Prends un buggy et file sur le Grand Circuit !", 14); K.toast('📦 Mission : livre le 1er colis à Mamie Tournesol (rayon orange)', '#ff9a3d', true); }
      else if (s.tournee < 9) this.say(n, ['', 'Le 1er colis est pour Mamie Tournesol, à la FERME, au sud. Suis le rayon orange !', 'Le 2e colis est pour Gaspard, au PHARE, à l\'est.', 'Le dernier colis est pour le Professeur, à la PYRAMIDE, au nord.'][s.tournee] || '...', 8);
      else this.say(n, "Mes clients sont ravis. Tu veux une bûche pour ta maison ? Sers-toi dans le bois !", 6);
    } else if (n.id === 'zoom') {
      var c = s.course;
      if (c.etat === 0) { c.etat = 1; this.say(n, (c.tours ? "On remet ça ? " : "Salut ! Ici, c'est le GRAND CIRCUIT : 1 tour complet du monde. ") + "Monte dans un buggy, passe sous l'arche à damier, et le chrono démarre. Suis les rayons bleus !" + (c.record ? ' Ton record : ' + this.temps(c.record) + '.' : ''), 13); K.toast("🏁 Grand Prix : monte dans un buggy et passe sous l'arche", '#7cf0ff', true); }
      else if (c.etat === 1) this.say(n, "Le buggy est juste là. Passe sous l'arche à damier pour lancer le chrono !", 7);
      else this.say(n, "Fonce ! Le prochain rayon bleu t'attend.", 4);
    } else if (n.id === 'edel') {
      var e2 = this.etat('sommet');
      if (s.sommet) this.say(n, "Ton drapeau flotte tout là-haut. On le voit depuis la route !", 6);
      else if (e2.stage === 0) { e2.stage = 1; this.say(n, "Bonjour ! Tu vois le PIC DES NEIGES, là-haut ? Personne n'y a encore planté de drapeau. On peut grimper à pied, bloc après bloc. Tu essaies ?", 13); K.toast('🏔️ Mission : grimpe tout en haut du Pic des Neiges (rayon bleu clair)', '#bfe8ff', true); }
      else this.say(n, "Courage ! Monte toujours vers le rayon bleu clair. Un pas après l'autre.", 7);
    } else if (M) {
      var e = this.etat(id);
      if (e.stage === 0) { e.stage = 1; this.say(n, M.debut, 15); K.toast(M.mission, M.couleur, true); }
      else if (e.stage === 1) { var r = M.n - e.got.length; this.say(n, r > 1 ? M.encore[0].replace('{n}', r) : M.encore[1], 8); }
      else if (e.stage === 2) { if (M.quiz) { this.fin(); g.riddles.ask({ title: M.quiz.title, intro: M.quiz.intro, need: M.quiz.need, cat: 'calcul', level: 1, onSuccess: function () { self.terminer(id); } }); } else this.terminer(id); }
      else this.say(n, M.apres, 7);
    }
    this.sync();
  };
  P.temps = function (t) { var m = bas(t / 60), s2 = t - m * 60; return m + ':' + (s2 < 10 ? '0' : '') + s2.toFixed(1); };

  P.animer = function (m, t, marche, parle) {
    var u = m.userData, w = sin(t * 11);
    if (u.legL && u.legR) { u.legL.rotation.x = marche ? w * .8 : 0; u.legR.rotation.x = marche ? -w * .8 : 0; }
    if (u.armL && u.armR) { u.armL.rotation.x = marche ? -w * .7 : 0; u.armR.rotation.x = marche ? w * .7 : 0; u.armL.rotation.z = parle ? -.7 - sin(t * 10) * .45 : -.1 - sin(t * 2) * .05; u.armR.rotation.z = .1 + sin(t * 2) * .05; }
    if (u.head) u.head.rotation.z = sin(t * 1.7) * .06;
    if (u.root) u.root.position.y = marche ? Math.abs(w) * .07 : Math.abs(sin(t * 2)) * .025;
  };

  // ---------- la vitesse sur le bitume (convenu avec la boutique : chacun publie son facteur) ----------
  P.vitesse = function (dt) {
    var g = this.game, v = this.K.blocs, vh = g.player.vehicle, R = window.MCRoute, cible = 1, C = this.K.voitures.car, B = window.MCBolide || {};
    if (vh && (vh.kind === 'car' || vh.kind === 'gunjeep')) { var b = g.world.get(bas(vh.pos.x), bas(vh.pos.y - .5), bas(vh.pos.z)); if (b === v.ROAD || b === v.LINE || b === v.LINEX || b === v.MARBLE || b === v.OBSIDIAN) { var r = hyp(vh.pos.x, vh.pos.z); cible = vh.pos.y < 40 && Math.abs(r - rayonCircuit(angle(vh.pos.x, vh.pos.z))) < 7 ? REG.VITESSE_CIRCUIT : REG.VITESSE_ROUTE; } }
    R.v += (cible - R.v) * Math.min(1, dt * 1.5); R.a = 1 + (R.v - 1) * .8;
    C.maxSpeed = this.baseVoiture.maxSpeed * R.v * (B.v || 1); C.accel = this.baseVoiture.accel * R.a * (B.a || 1);
  };
  // ---------- les autres mondes (palais, néant, cristal...) sont loin autour : on ne les dessine pas depuis les îles ----------
  P.cacher = function () {
    var g = this.game, p = g.player.pos, OCN = window.MCOcean, cache = this.K.I.world === 'iles' && (OCN ? true : hyp(p.x, p.z) < 372);
    // et, partout : un morceau de monde entièrement dans le brouillard n'est plus dessiné (c'est ce qui garde le jeu fluide avec un monde 2 fois plus grand)
    var fog = g.scene.fog, cam = g.camera && g.camera.position, loinMax = REG.BROUILLARD && fog && fog.isFog && cam ? fog.far + 14 : Infinity, n = 0;
    g.world.chunks.forEach(function (c) {
      if (!c.meshes || !c.meshes.length) return; var x0 = c.cx * 32, y0 = c.cy * 32, z0 = c.cz * 32, vu = true;
      if (!cache && OCN && OCN.ailleurs && OCN.ailleurs(c)) vu = false;
      else if (cache && (OCN ? OCN.invisible(c) : hyp(x0 + 16, z0 + 16) > 400)) vu = false;
      else if (loinMax < Infinity) { var dx = Math.max(x0 - cam.x, 0, cam.x - x0 - 32), dy = Math.max(y0 - cam.y, 0, cam.y - y0 - 32), dz = Math.max(z0 - cam.z, 0, cam.z - z0 - 32); if (dx * dx + dy * dy + dz * dz > loinMax * loinMax) { dx = Math.max(x0 - p.x, 0, p.x - x0 - 32); dy = Math.max(y0 - p.y, 0, p.y - y0 - 32); dz = Math.max(z0 - p.z, 0, p.z - z0 - 32); if (dx * dx + dy * dy + dz * dz > loinMax * loinMax) vu = false; } }   // loin de la caméra ET loin du joueur
      if (!vu) n++; for (var i = 0; i < c.meshes.length; i++) c.meshes[i].visible = vu;
    });
    this.caches = n;
  };

  P.update = function (dt) {
    var g = this.game, K = this.K, I = K.I, pl = g.player, p = pl.pos, self = this, s = this.s;
    this.vitesse(dt);
    if ((this.tic = (this.tic || 0) + 1) % 3 === 0) this.cacher();
    if (!this.built) { if (I.world !== 'iles') return; this.build(); }
    this.t += dt; var t = this.t; this.root.visible = I.world === 'iles';
    if (this.talk > 0) { this.talk -= dt; var w = this.parle; if (this.talk <= 0 || !w || I.world !== 'iles' || hyp(p.x - w.x, p.z - w.z) > 10) this.fin(); }
    if (I.world !== 'iles') { if (this.chrono) this.chrono.classList.add('cache'); return; }

    var R = hyp(p.x, p.z), enBas = p.y < 62, poi = GM.poi || {};
    // premier passage : on annonce le Grand Monde, puis chaque pays découvert
    if (!s.intro && I.time > 25 && I.mode === 'playing' && enBas && !pl.vehicle && R < 250) { s.intro = 1; K.toast('🗺️ NOUVEAU : le monde a grandi ! En bas, suis une route jusqu\'au GRAND CIRCUIT', '#ffe066', true); }
    if (enBas && R > 205 && R < 350 && !pl.vehicle || enBas && R > 205 && pl.vehicle && pl.vehicle.kind !== 'plane') {
      var hA = GM.hauteurAnneau ? GM.hauteurAnneau(bas(p.x), bas(p.z)) : -1;
      if (hA >= 0) { var py = pays(p.x, p.z).p; if (s.pays.indexOf(py.id) < 0 && (this.paysT = (this.paysT || 0) + dt) > 1.2) { this.paysT = 0; s.pays.push(py.id); K.popup({ title: py.nom.toUpperCase(), text: '🗺️ Nouveau pays découvert : ' + s.pays.length + ' / 7', color: COULEUR_PAYS[py.id] || '#ffe066' }); if (g.audio) g.audio.play('pickup'); if (s.pays.length === 7) g.later(4, function () { K.emit('medal', { id: 'sept-pays', title: 'Les 7 pays', icon: '🧭', desc: 'Tu as découvert tous les nouveaux pays' }); self.payer(100, 'Les 7 pays'); }); } }
    }

    // personnages
    var pres = null, dmin = 3.2;
    this.npcs.forEach(function (n) {
      var m = n.m, d = hyp(p.x - n.x, p.z - n.z); n.talkT = Math.max(0, n.talkT - dt); m.visible = d < 150; n.mark.visible = m.visible; if (!m.visible) return;
      var k = null, id = null; Object.keys(MISSIONS).forEach(function (q) { if (MISSIONS[q].pnj === n.id) id = q; });
      if (id) { var st = self.etat(id).stage; k = st === 0 ? '!' : st === 2 ? '?' : null; }
      if (n.id === 'rondin' && s.tournee === 0) k = '!'; if (n.id === 'zoom' && s.course.etat === 0) k = '!'; if (n.id === 'edel' && self.etat('sommet').stage === 0 && !s.sommet) k = '!';
      if ({ mamie: 1, gaspard: 2, sablier: 3 }[n.id] === s.tournee) k = '?';
      n.mark.userData.set(k); if (k) n.mark.position.set(n.x, n.y + n.h + .5 + sin(t * 3) * .1, n.z);
      var a = (d < 9 ? Math.atan2(-(p.x - n.x), -(p.z - n.z)) : n.yaw0) - m.rotation.y; m.rotation.y += Math.atan2(sin(a), cos(a)) * Math.min(1, dt * 5);
      self.animer(m, t + n.x, false, n.talkT > 0 ? 1 : 0);
      if (d < dmin && Math.abs(p.y - n.y) < 2.6) { dmin = d; pres = n; }
    });
    if (pres && !pl.vehicle && !(g.vehicles.nearest && g.vehicles.nearest()) && g.skyQuests.pressE('parler à ' + pres.nom + ' ' + pres.ico)) this.parler(pres);

    // objets à ramasser (et poules à attraper)
    Object.keys(this.items).forEach(function (id) {
      var e = self.etat(id), M = MISSIONS[id]; if (e.stage !== 1) return;
      self.items[id].forEach(function (m, i) {
        if (!m.visible) return; var u = m.userData;
        if (id === 'poules') {
          u.pause -= dt; if (u.pause <= 0) { u.pause = 1.5 + h2(i, bas(t)) * 3; u.cap = h2(bas(t * 7), i * 13) * TAU; u.marche = h2(i * 5, bas(t * 3)) < .7; }
          var dj = hyp(p.x - m.position.x, p.z - m.position.z); if (dj < 6 && dj > .1) { u.cap = Math.atan2(m.position.x - p.x, m.position.z - p.z); u.marche = true; }
          if (u.marche) { var vit = (dj < 6 ? 2.6 : 1.1) * dt, nx = m.position.x + sin(u.cap) * vit, nz = m.position.z + cos(u.cap) * vit; if (hyp(nx - u.maison.x, nz - u.maison.z) < 9) { var sy = self.sol(nx, nz, m.position.y + 1.5, m.position.y - 2.5); if (sy != null && Math.abs(sy - m.position.y) <= 1.1) { m.position.x = nx; m.position.z = nz; m.position.y += (sy - m.position.y) * Math.min(1, dt * 10); } else u.cap += 2; } else u.cap = Math.atan2(u.maison.x - m.position.x, u.maison.z - m.position.z); }
          m.rotation.y = u.cap + Math.PI; u.root.position.y = u.marche ? Math.abs(sin(t * 14 + i)) * .08 : 0; u.head.rotation.x = u.marche ? 0 : Math.max(0, sin(t * 3 + i * 2)) * .7;
        } else { u.spin.rotation.y = t * 2.2; u.spin.position.y = .9 + sin(t * 2.5 + i) * .14; }
        if (hyp(p.x - m.position.x, p.z - m.position.z) < (id === 'poules' ? 1.7 : 1.6) && Math.abs(p.y - m.position.y) < 2.6) {
          e.got.push(i); m.visible = false; g.effects.burst(new K.V3(m.position.x, m.position.y + .8, m.position.z), [0xffe08a, 0xffffff, OBJETS[M.objet] ? OBJETS[M.objet].rayon : 0xffd34d], 18, 4, .6, .14); if (g.audio) g.audio.play(id === 'poules' ? 'villager' : 'pickup', id === 'poules' ? { pitch: 2.4 } : undefined);
          if (e.got.length >= M.n) { e.stage = 2; K.toast(M.retour, M.couleur, true); } else K.toast(M.pris + e.got.length + ' / ' + M.n, M.couleur);
          self.sync();
        }
      });
    });

    // le sommet
    if (poi.pic && this.etat('sommet').stage === 1 && !s.sommet && hyp(p.x - poi.pic.x, p.z - poi.pic.z) < 3.5 && Math.abs(p.y - poi.pic.y) < 3 && !pl.vehicle && g.skyQuests.pressE('planter le drapeau 🚩')) {
      s.sommet = 1; this.etat('sommet').stage = 3; var q = g.skyQuests; if (q && q.Q && q.applyHearts) { q.Q.bonusHearts = (q.Q.bonusHearts || 0) + 1; q.applyHearts(); } pl.heal(999);
      g.effects.burst(new K.V3(poi.pic.mat.x, poi.pic.mat.y, poi.pic.mat.z), [0xe23f4e, 0xffffff, 0xbfe8ff], 60, 7, 1.2, .2);
      this.bravo({ title: 'TU ES AU SOMMET !', text: '🚩 Ton drapeau flotte sur le Pic des Neiges', sub: '❤️ Un cœur en plus pour ton courage', color: '#bfe8ff' }, 150, 'Le Pic des Neiges');
    }
    if (this.drapeau && this.drapeau.visible) this.drapeau.rotation.y = sin(t * 2) * .25;
    if (this.lumiere && this.lumiere.visible) this.lumiere.rotation.y = t * .7;
    if (this.feu && this.feu.userData.animate && poi.camping && hyp(p.x - poi.camping.x, p.z - poi.camping.z) < 80) this.feu.userData.animate(t, dt);

    // le trésor de la pyramide
    if (poi.temple && !s.tresor && this.etat('temple').stage === 3 && hyp(p.x - poi.temple.salle.x, p.z - poi.temple.salle.z) < 2.2 && Math.abs(p.y - poi.temple.salle.y) < 3) {
      s.tresor = 1; var bb = pl.build, vv = K.blocs; bb[vv.GOLDBRICK] = (bb[vv.GOLDBRICK] || 0) + 30; if (!pl.buildType) pl.buildType = vv.GOLDBRICK; K.emit('hud:items');
      g.effects.burst(new K.V3(poi.temple.salle.x, poi.temple.salle.y + 1, poi.temple.salle.z), [0xffd34d, 0xfff0a8, 0xffffff], 70, 7, 1.3, .2);
      this.bravo({ title: 'LE TRÉSOR DE LA PYRAMIDE !', text: '🏆 30 blocs dorés pour construire', sub: 'Touche [B] pour choisir tes blocs', color: '#ffd34d' }, 200, 'Le trésor de la pyramide');
    }

    // la tournée de Rondin : le colis flotte à côté du joueur, un rayon montre où aller
    var dest = { 1: 'mamie', 2: 'gaspard', 3: 'sablier' }[s.tournee], nd = dest && this.by[dest];
    this.colis.visible = !!nd; this.colisRayon.visible = !!nd;
    if (nd) { // le colis se porte contre la hanche au lieu de flotter tout seul, et on rappelle à qui il est
      var cx = p.x - cos(pl.yaw) * .46, cz = p.z + sin(pl.yaw) * .46; this.colis.position.set(cx, p.y + .78, cz); this.colis.scale.setScalar(.62); this.colis.visible = !pl.vehicle && pl.view === 'third' && !(g.nager && g.nager.nage); this.colis.userData.spin.rotation.y = pl.yaw;
      if (this.colisDit !== s.tournee) { this.colisDit = s.tournee; K.toast('📦 Tu portes le colis de Rondin pour ' + ['', 'Mamie Tournesol, à la ferme', 'Gaspard, au phare', 'le Professeur, à la pyramide'][s.tournee] + ' : suis le rayon orange', '#ff9a3d', true); }
      this.colis.children[1].visible = false; this.colisRayon.position.set(nd.x, nd.y, nd.z); }

    // les longues-vues des îles du ciel
    this.vues.forEach(function (u) {
      var q = u.q, d = hyp(p.x - q.x, p.z - q.z); u.m.visible = d < 140; u.mark.visible = u.m.visible && s.vues.indexOf(q.ile) < 0; if (u.mark.visible) u.mark.position.set(q.x, q.y + 2.3 + sin(t * 3) * .1, q.z);
      if (d < 2.4 && Math.abs(p.y - q.y) < 2.5 && !pl.vehicle && g.skyQuests.pressE('regarder dans la longue-vue 🔭')) {
        var neuf = s.vues.indexOf(q.ile) < 0; if (neuf) s.vues.push(q.ile);
        K.popup({ title: '🔭 LONGUE-VUE', text: VUES[q.ile] || 'Que le monde est grand !', sub: neuf ? 'Longues-vues : ' + s.vues.length + ' / ' + self.vues.length + ' · ' + self.payer(25, 'Longue-vue') : 'Déjà regardé', color: '#ffd34d' }); if (g.audio) g.audio.play('pickup');
        if (neuf && s.vues.length >= self.vues.length) g.later(5, function () { K.emit('medal', { id: 'longues-vues', title: 'Grand explorateur', icon: '🔭', desc: 'Toutes les longues-vues des îles du ciel' }); self.bravo({ title: 'GRAND EXPLORATEUR !', text: '🔭 Tu as regardé dans toutes les longues-vues', color: '#ffd34d' }, 150, 'Les longues-vues'); });
        self.sync(); self.sauver();
      }
    });

    this.course(dt);
  };

  // ---------- le Grand Prix : un tour chronométré, dans le sens qu'on veut ----------
  P.course = function (dt) {
    var g = this.game, K = this.K, pl = g.player, c = this.s.course, P0 = this.portes, self = this, vh = pl.vehicle, R = this.porteRayon;
    if (!P0.length) return;
    var montre = function (i, k) { var q = P0[((i % 12) + 12) % 12]; R[k].visible = true; R[k].position.set(q.x, q.y, q.z); };
    R[0].visible = R[1].visible = false;
    if (c.etat === 1) {
      montre(0, 0);
      if (vh && vh.kind !== 'plane' && hyp(vh.pos.x - P0[0].x, vh.pos.z - P0[0].z) < 8 && vh.pos.y < 40) { c.etat = 2; this.cr = { t: 0, n: 0, sens: 0 }; K.toast('🏁 PARTEZ ! Fais le tour complet, dans le sens que tu veux', '#7cf0ff', true); if (g.audio) g.audio.play('pickup'); }
    } else if (c.etat === 2) {
      var r = this.cr; r.t += dt; if (!vh) { r.sans = (r.sans || 0) + dt; if (r.sans > 12) { c.etat = 0; this.chrono.classList.add('cache'); K.toast('🏁 Course arrêtée. Retourne voir Zoom pour recommencer', '#7cf0ff'); return; } } else r.sans = 0;
      var pos = vh ? vh.pos : pl.pos, prox = function (i) { var q = P0[((i % 12) + 12) % 12]; return hyp(pos.x - q.x, pos.z - q.z) < 11; };
      if (r.sens === 0) { montre(1, 0); montre(-1, 1); if (prox(1)) { r.sens = 1; r.n = 1; } else if (prox(-1)) { r.sens = -1; r.n = 1; } }
      else { var suiv = r.sens * (r.n + 1); montre(suiv, 0); if (prox(suiv)) { r.n++; if (g.audio) g.audio.play('pickup'); } }
      if (this.chrono) { this.chrono.classList.remove('cache'); this.chrono.innerHTML = '⏱️ ' + this.temps(r.t) + '<small>porte ' + Math.min(12, r.n) + ' / 12' + (c.record ? ' · record ' + this.temps(c.record) : '') + '</small>'; }
      if (r.n >= 12) {
        var tt = Math.round(r.t * 10) / 10, premier = !c.tours, mieux = !c.record || tt < c.record; c.tours++; if (mieux) c.record = tt; c.etat = 0; this.chrono.classList.add('cache');
        var or = tt <= REG.TEMPS_OR, txt = '⏱️ ' + this.temps(tt) + (mieux && !premier ? ' : nouveau record !' : '');
        if (or && !c.or) { c.or = 1; K.emit('medal', { id: 'grand-prix-or', title: 'Coupe du Grand Circuit', icon: '🏆', desc: 'Un tour en moins de ' + REG.TEMPS_OR + ' secondes' }); }
        if (premier) this.bravo({ title: 'TOUR TERMINÉ !', text: txt, sub: or ? '🏆 Temps en or !' : 'Moins de ' + REG.TEMPS_OR + ' s pour la coupe en or', color: '#7cf0ff' }, 120, 'Le Grand Prix');
        else { K.popup({ title: or ? '🏆 TEMPS EN OR !' : 'TOUR TERMINÉ !', text: txt, sub: mieux ? this.payer(40, 'Record du circuit') : 'Record : ' + this.temps(c.record), color: '#7cf0ff', legendary: or }); if (g.audio) g.audio.play('victory'); this.sauver(); }
      }
    } else if (this.chrono && !this.chrono.classList.contains('cache')) this.chrono.classList.add('cache');
    void self;
  };

  GM.jeu = function (game, K) { try { var J = new Jeu(game, K); game.grandMonde = J; GM.j = J; return J; } catch (e) { console.error('grand-monde', e); return null; } };
})();
