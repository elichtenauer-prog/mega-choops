/* MEGA CHOOPS - Le Grand Océan et le Grand Désert (décembre 2026) : LE SOCLE
   - un désert de la taille de la carte, collé au nord-est du monde d'en bas, traversé par un fleuve,
   - de l'eau tout autour du monde et du désert, avec des fonds marins,
   - la nage (monter, plonger), l'air, la lumière sous l'eau, une Grande Fosse très profonde.
   RÈGLE D'OR (la même que grand-monde.js) : le générateur du jeu n'est jamais modifié et on n'écrit
   que là où il n'y avait rien. Le sol du désert et de la mer est calculé par une formule (terrain(x, z))
   et posé en vrais blocs seulement autour du joueur, puis retiré quand il s'éloigne : le jeu ne pèse
   pas plus lourd. Les blocs que le joueur pose ou casse sont gardés (ils sont dans sa sauvegarde).
   Les autres fichiers ocean-*.js ajoutent le contenu avec MCOcean.lieu(), MCOcean.chantier() et MCOcean.module().
   Branché dans jouer/index.html par outils/brancher-ocean.py. */
(function () {
  'use strict';
  var TAU = Math.PI * 2, RAD = Math.PI / 180, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, rond = Math.round, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    MER: 21.86,              // hauteur de la surface de l'eau (comme l'eau des lacs du jeu)
    RAYON: 900,              // rayon du monde où l'on peut aller (mer comprise)
    DESERT: { x: 300, z: -470, r: 215 },   // le Grand Désert (rayon 215 = la carte d'origine)
    COL: [[150, -236], [300, -470]],       // la langue de sable qui relie le désert au monde
    NORD: { x: 60, z: -1000, r: 1080 },    // le deuxième rond de mer, autour des Terres Vivantes (terres-vivantes.js)
    FOSSE: { x: -1600, z: 0, r: 120, haut: 200, sol: 9 },   // la Grande Fosse (très loin : on y arrive en plongeant)
    AIR: 45,                 // secondes d'air sans équipement
    VUE_MER: 84, VUE_FOND: 116,   // distance où le fond est posé (au-dessus de l'eau, sous l'eau)
    PAR_IMAGE: 2,            // morceaux de terrain posés par image
    BRUMES: false,           // les grandes colonnes de brume au-dessus des mondes secrets (ils sont déjà invisibles : inutiles)
    ILE_NUAGES: 70           // l'île cachée dans les nuages ne se voit qu'à moins de cette distance
  };
  // le fleuve du désert : une ligne brisée, adoucie (de la source au nord-ouest jusqu'à la mer à l'est)
  var FLEUVE = [[190, -610], [235, -560], [262, -505], [318, -468], [352, -420], [415, -398], [470, -415], [540, -400]];
  var PISTE = [[158, -249], [205, -330], [262, -400], [286, -448]];   // la piste de sable dur (route) du Grand Circuit à l'oasis

  // ---------- hasard et bruit, à nous (ne décalent rien du jeu) ----------
  function hasard(graine) { var t = graine >>> 0; return function () { t = t + 0x6D2B79F5 >>> 0; var e = t; e = Math.imul(e ^ e >>> 15, e | 1); e ^= e + Math.imul(e ^ e >>> 7, e | 61); return ((e ^ e >>> 14) >>> 0) / 4294967296; }; }
  function h2(a, b) { var e = a * 374761393 + b * 668265263 | 0; e = Math.imul(e ^ e >>> 13, 1274126177); return ((e ^ e >>> 16) >>> 0) / 4294967296; }
  function bruit(a, b) { var e = bas(a), s = bas(b), n = a - e, i = b - s, o = n * n * (3 - 2 * n), r = i * i * (3 - 2 * i), l = h2(e, s), h = h2(e + 1, s), c = h2(e, s + 1), f = h2(e + 1, s + 1); return (l + (h - l) * o + (c - l) * r + (l - h - c + f) * o * r) * 2 - 1; }
  function fbm(a, b) { return bruit(a, b) * .6 + bruit(a * 2.1, b * 2.1) * .3 + bruit(a * 4.3, b * 4.3) * .1; }
  function lisse(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function dSeg(x, z, ax, az, bx, bz) { var dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = ((x - ax) * dx + (z - az) * dz) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; return hyp(x - ax - dx * t, z - az - dz * t); }
  function dLigne(x, z, L) { var d = 1e9; for (var i = 0; i < L.length - 1; i++) { var e = dSeg(x, z, L[i][0], L[i][1], L[i + 1][0], L[i + 1][1]); if (e < d) d = e; } return d; }

  var OC = window.MCOcean = { version: 1, REG: REG, MER: REG.MER, LIEUX: [], chantiers: [], modules: [], creuxL: [], secs: [], interdits: [], outils: { hasard: hasard, h2: h2, bruit: bruit, fbm: fbm, lisse: lisse, dSeg: dSeg, dLigne: dLigne } };

  // =====================================================================================
  //  0. LES LIEUX (tous les fichiers s'en servent pour se placer). y vers le haut, x vers l'est, z vers le SUD.
  //     fond : hauteur voulue du sol (plat sur le rayon « plat »). ile : { r, h } fait sortir une île de l'eau.
  // =====================================================================================
  OC.lieu = function (l) { for (var i = 0; i < OC.LIEUX.length; i++) if (OC.LIEUX[i].id === l.id) { for (var k in l) OC.LIEUX[i][k] = l[k]; return OC.LIEUX[i]; } OC.LIEUX.push(l); return l; };
  OC.lieuDe = function (id) { for (var i = 0; i < OC.LIEUX.length; i++) if (OC.LIEUX[i].id === id) return OC.LIEUX[i]; return null; };
  [
    // --- la mer ---
    { id: 'port', nom: 'Port des Coquillages', x: 262, z: 151, plat: 0 },                 // sur la côte est du monde (plage)
    { id: 'epave1', nom: "L'Épave du Pêcheur", x: 350, z: 232, fond: 12, plat: 16 },
    { id: 'village', nom: 'Le Village Englouti', x: 330, z: 410, fond: 8, plat: 46 },
    { id: 'grotte1', nom: 'Grotte aux Perles', x: 190, z: 440, fond: 9, plat: 18 },
    { id: 'atlantis', nom: 'Atlantis', x: 60, z: 640, fond: 3, plat: 84 },
    { id: 'antre', nom: "L'Antre de Krakoss", x: -130, z: 735, fond: 2, plat: 42 },
    { id: 'epave2', nom: 'Le Galion Englouti', x: -330, z: 560, fond: 6, plat: 30 },
    { id: 'porteavions', nom: 'Le Porte-Avions', x: -241, z: 344, fond: 6, plat: 70 },
    { id: 'crane', nom: "L'Île du Crâne", x: -610, z: 330, ile: { r: 46, h: 26 }, fond: 10, plat: 0 },
    { id: 'epave3', nom: 'Le Cargo Rouillé', x: -640, z: -150, fond: 5, plat: 30 },
    { id: 'grotte2', nom: 'Grotte du Poulpe', x: -230, z: -600, fond: 7, plat: 18 },
    { id: 'fosse', nom: 'La Grande Fosse', x: -520, z: -560, fond: 1, plat: 40 },   // le trou noir où l'on plonge
    { id: 'grotte3', nom: 'Grotte de Cristal', x: 620, z: -120, fond: 8, plat: 18 },
    { id: 'bouees', nom: 'Le Circuit des Bouées', x: 470, z: 300, plat: 0 },
    { id: 'portsable', nom: 'Port des Sables', x: 521, z: -470, plat: 0 },             // sur la côte est du désert
    // --- le désert ---
    { id: 'oasis', nom: 'La Grande Oasis', x: 300, z: -470, sec: 22, plat: 26 },
    { id: 'oasis2', nom: "L'Oasis des Fennecs", x: 195, z: -400, sec: 22, plat: 13, mare: 7 },
    { id: 'oasis3', nom: "L'Oasis des Flamants", x: 430, z: -560, sec: 22, plat: 13, mare: 7 },
    { id: 'pyramide', nom: 'La Grande Pyramide', x: 392, z: -505, sec: 22, plat: 44 },
    { id: 'pyramide2', nom: 'La Pyramide du Scarabée', x: 250, z: -590, sec: 22, plat: 16 },
    { id: 'pyramide3', nom: 'La Pyramide du Chat', x: 440, z: -340, sec: 22, plat: 16 },
    { id: 'sesame', nom: 'Le Rocher de Sésame', x: 200, z: -500, sec: 22, plat: 30 },
    // --- la presqu'île de la ville (de la vraie terre, collée au nord-ouest du monde) ---
    { id: 'ville', nom: 'Choops-sur-Mer', x: -310, z: -265, terre: { r: 112, h: 22 } },
    // --- les îles cachées (loin au large, dans la brume) ---
    { id: 'ile1', nom: "L'Île aux Singes", x: 760, z: -400, ile: { r: 26, h: 27 } },
    { id: 'ile2', nom: "L'Île de la Tortue", x: 790, z: 210, ile: { r: 24, h: 25 } },
    { id: 'ile3', nom: "L'Île aux Lucioles", x: 270, z: 805, ile: { r: 27, h: 26 } },
    { id: 'ile4', nom: "L'Île du Volcan Endormi", x: -520, z: 680, ile: { r: 30, h: 31 } },
    { id: 'ile5', nom: "L'Île des Statues", x: -800, z: -330, ile: { r: 25, h: 26 } },
    // --- la Grande Fosse (loin, sous la mer) ---
    { id: 'titanic', nom: 'Le Titanic', x: REG.FOSSE.x, z: REG.FOSSE.z, plat: 0 }
  ].forEach(OC.lieu);

  // les zones interdites (les mondes secrets du jeu sont posés là : on les entoure de rochers), remplies par OC.terrain
  function dInterdit(x, z) { var L = OC.interdits, d = 1e9; for (var i = 0; i < L.length; i++) { var r = L[i], dx = max(r[0] - x, 0, x - r[2]), dz = max(r[1] - z, 0, z - r[3]), e = dx || dz ? hyp(dx, dz) : -min(x - r[0], r[2] - x, z - r[1], r[3] - z); if (e < d) d = e; } return d; }

  // =====================================================================================
  //  1. LA FORMULE DU TERRAIN : pour une colonne (x, z), sa hauteur et sa matière
  //     T.h = nombre de blocs pleins (le dessus est à y = h). T.t = 0 rien, 1 mer, 2 terre (désert, île), 3 fosse.
  //     T.m = 0 sable de mer, 1 roche, 2 gravier, 3 sable du désert, 4 roche sombre, 5 herbe, 6 piste, 7 rive verte
  // =====================================================================================
  var T = { h: 0, t: 0, m: 0, d: 0 };
  var bordMonde = function (x, z) { return 215; };
  // le bout du monde : le grand rond d'origine (rayon 900) + celui des Terres Vivantes, au nord. < 0 = dedans
  function horsMonde(x, z) { var N = REG.NORD, a = hyp(x, z) - REG.RAYON, b = N ? hyp(x - N.x, z - N.z) - N.r : 1e9; return a < b ? a : b; }
  OC.horsMonde = horsMonde;
  function dDesert(x, z) {
    var D = REG.DESERT, d = hyp(x - D.x, z - D.z) - D.r * (1 + .09 * bruit(x * .011 + 9, z * .011)), c = dSeg(x, z, REG.COL[0][0], REG.COL[0][1], REG.COL[1][0], REG.COL[1][1]) - 30 - 7 * bruit(x * .03, z * .03 + 4);
    return d < c ? d : c;
  }
  function terrain(x, z) {
    var F = REG.FOSSE, df = hyp(x - F.x, z - F.z);
    if (df < F.r + 30) {   // la Grande Fosse : un fond de roche sombre, des pics
      var hf = F.sol + fbm(x * .04, z * .04) * 3.2 + max(0, bruit(x * .09 + 3, z * .09) - .55) * 26;
      if (df > F.r) hf += (df - F.r) * 1.2;
      T.h = max(2, min(31, rond(hf))); T.t = 3; T.m = bruit(x * .13, z * .13) > .25 ? 2 : 4; T.d = 99; return T;
    }
    var R = hyp(x, z); T.h = 0; T.t = 0; T.m = 0; T.d = 0;
    if (horsMonde(x, z) > 70) return T;
    var dm = R - bordMonde(x, z); if (dm <= 0) return T;                       // le monde d'en bas : pas à nous
    var di = dInterdit(x, z); if (di <= 0) return T;                           // un monde secret : pas à nous
    var dd = dDesert(x, z), L = OC.LIEUX, i, l, d, h, nt = 1e9;
    if (dd >= 0 && OC.terres) { nt = OC.terres(x, z, T, dd); if (nt < 0) return T; }   // les Terres Vivantes (terres-vivantes.js)
    if (dd < 0) {                                                               // ---- le Grand Désert ----
      var e = -dd, k = lisse(e / 26), big = fbm(x * .009 + 2, z * .009) * 4.5, rides = sin(x * .075 + sin(z * .033) * 2.4) * 1.7;
      h = 22 + max(0, (1.4 + rides + big + fbm(x * .035, z * .035) * 2)) * k; T.m = 3; T.t = 2;
      var mesa = bruit(x * .012 + 31, z * .012 + 7); if (mesa > .52 && e > 40) { h += lisse((mesa - .52) / .07) * (6 + 3 * bruit(x * .2, z * .2) * 0); T.m = mesa > .56 ? 1 : 3; }
      // le fleuve : un lit creusé, des rives vertes
      var dr = dLigne(x, z, FLEUVE), lr = 5.5 + 1.5 * bruit(x * .05, z * .05);
      if (dr < lr + 9) { if (dr < lr) { h = 22 - 1 - lisse((lr - dr) / 3.5) * 3.2; T.t = 1; T.m = 0; } else { h = 22 + (h - 22) * lisse((dr - lr) / 9); if (dr < lr + 5) T.m = 7; } }
      // la piste
      var dp = dLigne(x, z, PISTE); if (dp < 9 && T.t === 2) { h = 22 + (h - 22) * lisse((dp - 3) / 6); if (dp < 2.6) T.m = 6; }
      for (i = 0; i < L.length; i++) { l = L[i]; if (l.sec == null) continue; d = hyp(x - l.x, z - l.z); if (d < l.plat + 10) { var f = lisse((d - l.plat) / 10); h = l.sec + (h - l.sec) * f; if (f < .5 && T.t === 2 && T.m !== 6) T.m = 3; if (l.mare && d < l.mare) { h = 22 - 1 - lisse((l.mare - d) / 3) * 2; T.t = 1; T.m = 0; } else if (l.mare && d < l.mare + 4) T.m = 7; } }
      if (T.t === 2 && h < 22) h = 22;
      T.h = max(2, min(31, rond(h))); T.d = dd; return T;
    }
    // ---- la presqu'île de la ville ----
    var dv = 1e9; for (i = 0; i < L.length; i++) { l = L[i]; if (!l.terre) continue; d = dTerre(x, z, l); if (d < dv) dv = d; if (d < 0 && di > 9) {
      var fa = falaise(x, z, l.x, l.z) * lisse((dm - 14) / 22), ev = -d; h = l.terre.h; T.t = 2; T.d = d; T.m = ev < 15 + 4 * bruit(x * .05, z * .05) ? 3 : 5;
      if (fa > .05) { h += fa * (ev < 4 ? 5 + ev * .6 : ev < 14 ? 7.4 : 7.4 * lisse((28 - ev) / 14)) + (ev < 24 ? fa * bruit(x * .15, z * .15) : 0); if (fa > .3) T.m = ev < 5 ? 1 : 5; }
      T.h = max(22, min(31, rond(h))); return T; } }
    // ---- le bord du monde : plages et falaises ----
    var li = littoral(x, z);
    if (li > 1 && dm < li && di > 12) {
      var fb = falaise(x, z, 0, 0); T.t = 2; T.d = dm - li;
      if (fb > .5) { h = 22 + (fb - .5) * 2 * (3 + 5 * lisse(dm / 5) * lisse((li - dm) / 2.5 + .4) + 1.5 * bruit(x * .12, z * .12)); T.m = h > 24 && li - dm < 4 ? 1 : dm < 2 ? 5 : 1; } else { h = 22; T.m = 3; }
      T.h = max(22, min(31, rond(h))); return T;
    }
    // ---- la mer ----
    T.t = 1; T.m = 0; d = min(dm - li, dd, dv, nt); T.d = d;
    if (d < 3) h = 21; else if (d < 29) h = 21 - (d - 3) * .34; else h = max(5, 12.2 - (d - 29) * .034);
    h += fbm(x * .021 + 5, z * .021) * 2.3 * lisse((d - 8) / 40);
    var crete = 1 - abs(bruit(x * .0075 + 50, z * .0075 + 13)), roche = 0;
    if (crete > .87 && d > 46) { roche = (crete - .87) / .13; h += roche * (7 + 3 * bruit(x * .06, z * .06)) * lisse((d - 46) / 30); }
    if (h > 20.4 && d >= 3) h = 20.4;
    for (i = 0; i < L.length; i++) {
      l = L[i]; d = hyp(x - l.x, z - l.z);
      if (l.ile) { var I2 = l.ile, re = I2.r * (1 + .12 * bruit(x * .05 + l.x, z * .05)); if (d < re + 40) { var hi = d < re ? 21.4 + min(I2.h - 21.4, (re - d) * .42) : 21.4 - (d - re) * .3; if (hi > h) { h = hi; if (d < re) { T.t = 2; T.m = d < re - 9 ? 5 : 3; } roche = 0; } } }
      if (l.fond != null && l.plat && d < l.plat + 14) { h = l.fond + (h - l.fond) * lisse((d - l.plat) / 14); if (d < l.plat) roche = 0; }
    }
    if (di < 22) { var mur = di < 9 ? 26 + 3 * bruit(x * .3, z * .3) + 2 * bruit(x * .07, z * .07) : 21.5 - (di - 9) * 1.3; if (mur > h) { h = mur; roche = 1; if (h >= 22) T.t = 2; } }
    if (T.t === 1 && h > 21) h = 21;
    T.h = max(1, min(31, rond(h)));
    if (T.t === 2 && roche <= 0) return T;
    T.m = roche > .25 ? 1 : T.h < 8 ? (bruit(x * .09, z * .09) > 0 ? 2 : 0) : bruit(x * .05 + 80, z * .05) > .45 ? 2 : 0;
    return T;
  }
  // la presqu'île de la ville : plate au milieu, des plages et des falaises tout autour. dTerre < 0 = dedans
  function dTerre(x, z, l) { return hyp(x - l.x, z - l.z) - l.terre.r * (1 + .07 * bruit(x * .02 + 3, z * .02)); }
  // combien c'est une falaise à cet endroit de la côte (0 = plage, 1 = falaise)
  function falaise(x, z, cx, cz) { var a = Math.atan2(z - cz, x - cx); return lisse((bruit(cos(a) * 2.3 + cx * .01 + 60, sin(a) * 2.3 + cz * .01) + .12) / .22); }
  // le bord du monde d'origine : une bande de plage ou de falaise, sauf devant le port et le phare (est)
  function littoral(x, z) { var a = Math.atan2(z, x) / RAD; if (a > -4 && a < 52) return 0; var k = min(1, min(abs(a + 4), abs(a - 52)) / 8); return k * (11 + 7 * bruit(x * .03 + 20, z * .03)); }
  OC.falaise = falaise;
  OC.terrain0 = terrain;
  // hauteur du dessus du sol calculé (sans les blocs posés à la main), et type
  OC.fond = function (x, z) { return terrain(bas(x), bas(z)).h; };
  OC.type = function (x, z) { return terrain(bas(x), bas(z)).t; };

  // =====================================================================================
  //  2. POSER LE TERRAIN EN BLOCS (un morceau de 32 x 32 à la fois)
  // =====================================================================================
  var cols = new Map();        // "cx,cz" -> { h: Uint8Array, t: Uint8Array, haut: bool }
  var rempli = new Set(), miens = new Set(), classe = new Map();
  function colonnes(cx, cz) {
    var k = cx + ',' + cz, c = cols.get(k); if (c) return c;
    var h = new Uint8Array(1024), t = new Uint8Array(1024), m = new Uint8Array(1024), n = 0, hm = 0, x0 = cx * 32, z0 = cz * 32;
    for (var z = 0; z < 32; z++) for (var x = 0; x < 32; x++) { var q = terrain(x0 + x, z0 + z), i = z * 32 + x; h[i] = q.h; t[i] = q.t; m[i] = q.m; if (q.t) { n++; if (q.h > hm) hm = q.h; } }
    c = { h: h, t: t, m: m, n: n, haut: hm >= 22 }; cols.set(k, c); if (cols.size > 900) { var it = cols.keys(); for (var j = 0; j < 200; j++) cols.delete(it.next().value); } return c;
  }
  // classement rapide d'un morceau sans tout calculer : 0 rien, 1 mer (fond seulement), 2 terre visible de loin
  function classer(cx, cz) {
    var k = cx + ',' + cz, c = classe.get(k); if (c != null) return c;
    var x0 = cx * 32, z0 = cz * 32, n = 0, haut = 0;
    for (var a = 0; a < 5; a++) for (var b = 0; b < 5; b++) { var q = terrain(x0 + min(31, a * 8), z0 + min(31, b * 8)); if (q.t) { n++; if (q.h >= 22) haut = 1; } }
    c = n ? (haut ? 2 : 1) : 0; classe.set(k, c); return c;
  }
  var editsIdx = null, editsN = -1;
  function indexEdits(W) {
    if (editsIdx && editsN === W.edits.size) return editsIdx;
    editsIdx = new Map(); W.edits.forEach(function (val, cle) { var p = cle.split(','), y = +p[1]; if (y > 95) return; var k = (+p[0] >> 5) + ',' + (+p[2] >> 5), a = editsIdx.get(k); if (!a) editsIdx.set(k, a = []); a.push(cle); });
    editsN = W.edits.size; return editsIdx;
  }
  function dansCreux(x, y, z) { var L = OC.creuxL; for (var i = 0; i < L.length; i++) { var b = L[i]; if (x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5]) return true; } return false; }
  function remplir(W, v, cx, cz) {
    var k = cx + ',' + cz; if (rempli.has(k)) return false; rempli.add(k);
    var C = colonnes(cx, cz); if (!C.n) return false;
    var avant = W.chunk(cx, 0, cz), c = avant || W.chunk(cx, 0, cz, true), d = c.data, x0 = cx * 32, z0 = cz * 32, creux = false, L = OC.creuxL;
    if (!avant) { miens.add(k); c.oc = true; }   // oc = à nous : pas dessiné depuis les autres mondes
    for (var i = 0; i < L.length; i++) { var b = L[i]; if (b[0] < x0 + 32 && b[3] >= x0 && b[2] < z0 + 32 && b[5] >= z0) { creux = true; break; } }
    for (var z = 0; z < 32; z++) for (var x = 0; x < 32; x++) {
      var q = z * 32 + x, t = C.t[q]; if (!t) continue; var h = C.h[q], m = C.m[q], X = x0 + x, Z = z0 + z, a = h2(X, Z), hv = h; if (h > 32) h = 32;
      for (var y = 0; y < h; y++) {
        var o = (y * 32 + z) * 32 + x; if (d[o]) continue; if (creux && dansCreux(X, y, Z)) continue;
        var dessus = hv - 1 - y, bl;
        if (y === 0) bl = v.MARBLE;
        else if (m > 7) bl = OC.matiere(m, dessus, a, X, Z, v);
        else if (m === 1) bl = dessus === 0 && a < .3 ? v.MOSS : v.STONE;
        else if (m === 4) bl = dessus < 2 && a < .35 ? v.OBSIDIAN : v.STONE;
        else if (m === 2) bl = dessus < 2 ? v.GRAVEL : v.STONE;
        else if (m === 5) bl = dessus === 0 ? v.GRASS : dessus < 3 ? v.DIRT : v.STONE;
        else if (m === 6) bl = dessus === 0 ? v.GRAVEL : dessus < 4 ? v.SAND : v.STONE;
        else if (m === 7) bl = dessus === 0 ? v.GRASS : dessus < 4 ? v.SAND : v.STONE;
        else bl = dessus < 4 ? v.SAND : v.STONE;
        if (bl === v.STONE && dessus > 1) { var r2 = h2(X + y * 31, Z - y * 17); if (r2 < .02) bl = v.IRON; else if (r2 < .023 && t !== 2) bl = v.DIAMOND; }
        d[o] = bl;
      }
      // le petit décor d'une seule colonne : algues et coraux sous l'eau, cactus et buissons au désert, roseaux au bord du fleuve
      if (hv < 31 && m < 8) {
        var oh = (h * 32 + z) * 32 + x; if (d[oh] || d[((h - 1) * 32 + z) * 32 + x] === 0 || (creux && dansCreux(X, h, Z))) continue;
        if (t === 1 || t === 3) { if (h <= 20) { if (m === 1 ? a > .72 : a > .93) d[oh] = a > .975 ? v.FLOWER_R : a > .955 ? v.FLOWER_Y : a > .94 ? v.FLOWER_B : v.TUFT; } else if (a > .8) d[oh] = v.TUFT; }
        else if (m === 7) { if (a > .45) d[oh] = a > .93 ? v.FLOWER_R : a > .88 ? v.FLOWER_Y : v.TUFT; }
        else if (m === 5) { if (a > .7) d[oh] = a > .95 ? v.FLOWER_Y : v.TUFT; }
        else if (m === 3 && h >= 22) { if (a > .9965 && h < 27) { var n = 2 + bas(a * 9973 % 3); for (var j = 0; j < n; j++) d[((h + j) * 32 + z) * 32 + x] = v.JLEAVES; } else if (a > .988) d[oh] = v.TUFT; else if (a < .0012) d[oh] = v.STONE; }
      }
    }
    if (OC.dessusTerre) OC.dessusTerre(W, v, cx, cz, C, c);   // montagnes, arbres, villages et ruines des Terres Vivantes
    // les blocs du joueur (posés ou cassés) passent par-dessus
    var E = indexEdits(W).get(k); if (E) for (i = 0; i < E.length; i++) { var val = W.edits.get(E[i]); if (val == null) continue; var p = E[i].split(','); W.setRaw(+p[0], +p[1], +p[2], val); }
    return c;
  }
  function retirer(W, cx, cz) {
    var k = cx + ',' + cz; if (!miens.has(k)) return false; var E = editsIdx && editsIdx.get(k); if (E && E.length) return false;
    var c = W.chunk(cx, 0, cz); if (!c) { miens.delete(k); rempli.delete(k); return false; }
    if (c.meshes) for (var i = 0; i < c.meshes.length; i++) { W.scene.remove(c.meshes[i]); c.meshes[i].geometry.dispose(); }
    if (OC.retirerHaut) OC.retirerHaut(W, k); W.chunks.delete(c.k); W.dirty.delete(c); miens.delete(k); rempli.delete(k); cols.delete(k); return true;
  }
  OC.interne = { cols: cols, rempli: rempli, miens: miens, remplir: remplir, retirer: retirer, colonnes: colonnes };

  // =====================================================================================
  //  3. AU CHARGEMENT : repérer les mondes secrets, lancer les chantiers (constructions en blocs)
  // =====================================================================================
  OC.chantier = function (f, ordre) { OC.chantiers.push({ f: f, o: ordre || 0 }); };
  OC.creux = function (x0, y0, z0, x1, y1, z1) { OC.creuxL.push([min(x0, x1), min(y0, y1), min(z0, z1), max(x0, x1), max(y0, y1), max(z0, z1)]); };
  OC.sec = function (x0, y0, z0, x1, y1, z1) { OC.secs.push([min(x0, x1), min(y0, y1), min(z0, z1), max(x0, x1) + 1, max(y0, y1) + 1, max(z0, z1) + 1]); };
  OC.terrain = function (W, meta, K) {
    var t0 = Date.now(), v = K.blocs, GMo = window.MCGrandMonde && window.MCGrandMonde.outils;
    if (GMo && GMo.rayonBord) bordMonde = GMo.rayonBord;
    if (OC.terresDebut) OC.terresDebut(); cols.clear(); rempli.clear(); miens.clear(); classe.clear(); editsIdx = null; OC.interdits.length = 0; OC.creuxL.length = 0; OC.secs.length = 0;
    // le dessous du monde (y = 0) ne se voit jamais : on ne fabrique pas ses faces (jusqu'à la moitié des triangles de la mer et du désert)
    if (!W.sansDessous) {
      W.sansDessous = true; var mesh0 = W.mesh, get0 = null, getF = function (x, y, z) { return y < 0 ? v.STONE : get0.call(W, x, y, z); };
      W.mesh = function (c) { if (c.cy !== 0) return mesh0.call(W, c); var propre = Object.prototype.hasOwnProperty.call(W, 'get'), g = W.get; get0 = g; W.get = getF; try { return mesh0.call(W, c); } finally { if (propre) W.get = g; else delete W.get; } };
    }
    // les mondes secrets : tout morceau déjà là, loin du centre. On ne les dessine plus depuis les îles (c.etr), et ceux qui
    // descendent près de l'eau sont entourés de rochers ; au-dessus, les avions sont repoussés.
    var bas0 = new Set(), vol = OC.vol = new Set();
    W.chunks.forEach(function (c) {
      var x = c.cx * 32 + 16, z = c.cz * 32 + 16; c.anc = true; c.nua = hyp(x + 190, z + 165) < 47 && c.cy * 32 + 16 > 120; if (hyp(x, z) < 372) return; c.etr = true; if (x > 1000) return;
      vol.add(c.cx + ',' + c.cz);
      if (c.cy > 0) return; var d = c.data, n = 0; for (var i = 0; i < 28 * 1024; i++) if (d[i]) { n = 1; break; } if (n) bas0.add(c.cx + ',' + c.cz);
    });
    bas0.forEach(function (k) { var p = k.split(','), cx = +p[0], cz = +p[1]; OC.interdits.push([cx * 32, cz * 32, cx * 32 + 32, cz * 32 + 32]); });
    // les chantiers : de vraies constructions en blocs (épaves, cités, pyramides...), posées une fois pour toutes
    var set = function (x, y, z, id) { W.setRaw(x, y, z, id); }, get = function (x, y, z) { return W.get(x, y, z); };
    var C = OC.C = {
      W: W, v: v, meta: meta, get: get, set: set, hasard: hasard, h2: h2, bruit: bruit, fbm: fbm, lieu: OC.lieuDe, fond: OC.fond, type: OC.type, MER: REG.MER, creux: OC.creux, sec: OC.sec, poi: OC.poi = {},
      // une boîte pleine (ou creuse si mur est donné : l'intérieur est vidé et protégé de la formule du terrain)
      boite: function (x0, y0, z0, x1, y1, z1, id) { for (var y = min(y0, y1); y <= max(y0, y1); y++) for (var z = min(z0, z1); z <= max(z0, z1); z++) for (var x = min(x0, x1); x <= max(x0, x1); x++) W.setRaw(x, y, z, id); },
      // une salle : murs, sol et plafond en « mur », intérieur vide. Les coordonnées sont celles de l'INTÉRIEUR.
      salle: function (x0, y0, z0, x1, y1, z1, mur, sol, plafond) { C.boite(x0 - 1, y0 - 1, z0 - 1, x1 + 1, y1 + 1, z1 + 1, mur); if (sol != null) C.boite(x0 - 1, y0 - 1, z0 - 1, x1 + 1, y0 - 1, z1 + 1, sol); if (plafond != null) C.boite(x0 - 1, y1 + 1, z0 - 1, x1 + 1, y1 + 1, z1 + 1, plafond); C.vide(x0, y0, z0, x1, y1, z1); },
      // vider un volume et empêcher la formule du terrain de le reboucher
      vide: function (x0, y0, z0, x1, y1, z1) { C.boite(x0, y0, z0, x1, y1, z1, 0); OC.creux(x0, y0, z0, x1, y1, z1); },
      // poser tout de suite le terrain de la formule dans une zone (utile avant de construire dessus ou de creuser dedans)
      poser: function (x0, z0, x1, z1) { for (var cz = min(z0, z1) >> 5; cz <= max(z0, z1) >> 5; cz++) for (var cx = min(x0, x1) >> 5; cx <= max(x0, x1) >> 5; cx++) { remplir(W, v, cx, cz); miens.delete(cx + ',' + cz); } },
      // le dessus du sol réel (blocs pleins) dans une colonne
      dessus: function (x, z, de, a) { return W.topAt(x, z, de == null ? 60 : de, a == null ? 0 : a) + 1; }
    };
    OC.chantiers.sort(function (a, b) { return a.o - b.o; }).forEach(function (c) { try { c.f(C); } catch (e) { console.error('ocean chantier', e); } });
    // tout morceau qui existe maintenant dans notre domaine reçoit son terrain tout de suite et reste pour toujours
    var perm = []; W.chunks.forEach(function (c) { if (c.cy === 0 && !c.etr && classer(c.cx, c.cz)) perm.push(c); });
    perm.forEach(function (c) { remplir(W, v, c.cx, c.cz); miens.delete(c.cx + ',' + c.cz); });
    W.chunks.forEach(function (c) { if (!c.anc) c.oc = true; });
    meta.ocean = { lieux: OC.LIEUX, mer: REG.MER, rayon: REG.RAYON };
    OC.stats = { ms: Date.now() - t0, permanents: perm.length, interdits: OC.interdits.length, chantiers: OC.chantiers.length };
    return OC.stats;
  };
  // ce qu'on ne dessine pas depuis les îles : les autres mondes, et l'île cachée dans les nuages tant qu'on n'est pas tout près
  var NUA = { x: -190, y: 150, z: -165 };
  OC.invisible = function (c) { return c.etr || (c.nua && !OC.presNuages); };
  // et depuis un autre monde (Néant, palais...), on ne dessine ni les îles, ni la mer, ni la ville
  OC.ailleurs = function (c) { return c.oc || (c.anc && !c.etr && hyp(c.cx * 32 + 16, c.cz * 32 + 16) < 330); };

  // =====================================================================================
  //  4. LE JEU : poser le terrain autour du joueur, l'eau, la nage, l'air, la lumière, les limites
  // =====================================================================================
  function Jeu(game, K) {
    var self = this, W = game.world, I = K.I; this.game = game; this.K = K; this.W = W; this.I = I; this.v = K.blocs; this.t = 0; this.tic = 0; this.built = false;
    this.s = this.fresh(); this.file = []; this.ref = { x: 1e9, z: 1e9 }; this.pnjs = []; this.objets = []; this.coffres = []; this.bateaux = []; this.talk = 0;
    this.racine = new K.Group(); game.scene.add(this.racine);
    this.base = { walk: K.reglages.walk, sprint: K.reglages.sprint };
    // l'eau : toute colonne de mer, sous la surface, là où il n'y a pas de bloc
    var w0 = W.isWater.bind(W); W.isWater = function (x, y, z) { return w0(x, y, z) || (I.world === 'iles' && OC.eau(x, y, z)); };
    OC.eau = function (x, y, z) {
      var F = REG.FOSSE, bx = bas(x), bz = bas(z), by = bas(y);
      if (abs(x - F.x) < F.r + 30 && abs(z - F.z) < F.r + 30) { if (y >= F.haut) return false; }
      else { if (y >= REG.MER) return false; var c = cols.get((bx >> 5) + ',' + (bz >> 5)); if (c ? c.t[(bz & 31) * 32 + (bx & 31)] !== 1 : terrain(bx, bz).t !== 1) return false; }
      var S = OC.secs; for (var i = 0; i < S.length; i++) { var b = S[i]; if (x >= b[0] && x < b[3] && y >= b[1] && y < b[4] && z >= b[2] && z < b[5]) return false; }
      var id = W.get(bx, by, bz); return !(id > 0 && id < 100);
    };
    // les blocs posés ou cassés par le joueur : on garde la liste par morceau
    var set0 = W.set.bind(W); W.set = function (x, y, z, id) { set0(x, y, z, id); if (W.track && y <= 95 && editsIdx) { var k = (x >> 5) + ',' + (z >> 5), a = editsIdx.get(k); if (!a) editsIdx.set(k, a = []); a.push(x + ',' + y + ',' + z); editsN = W.edits.size; } };
    // la lumière sous l'eau
    var tp0 = game.targetPalette.bind(game); game.targetPalette = function () { var p = tp0(); self.palActive = false; if (I.world !== 'iles') return p; try { return self.palette(p); } catch (e) { return p; } };
    // sous l'eau, la nuit du jeu ne doit pas rallonger la vue : on assombrit nous-mêmes (voir palette)
    var di0 = game.dayInfo.bind(game); this.jour = di0; game.dayInfo = function () { var d = di0(); if (self.enCiel && self.palActive) { d.night = 0; d.dusk = 0; } return d; };
    var as0 = game.applySky.bind(game); game.applySky = function (t) { self.enCiel = true; try { return as0(t == null ? 1 : t); } finally { self.enCiel = false; if (self.cielOff && game.clouds && I.world === 'iles') game.clouds.visible = false; } };
    var mz0 = game.musicZone && game.musicZone.bind(game); if (mz0) game.musicZone = function () { var z = mz0(); if (I.world !== 'iles' || z === 'menu' || z === 'boss') return z; return self.dansFosse ? 'secret' : self.teteSousEau ? 'glace' : z; };
    // revenir à la vie au bord de l'eau quand on était en mer
    var rs0 = game.player.respawn.bind(game.player); game.player.respawn = function (m) { var loin = I.world === 'iles' && self.loinDuMonde(); rs0(m); if (loin) { var q = self.s.retour || OC.lieuDe('port'), y = W.topAt(bas(q.x), bas(q.z), 60, 0); game.player.pos.set(q.x + .5, (y < 0 ? 23 : y + 1) + .3, q.z + .5); self.s.air = self.airMax(); self.flux(true); } };
    // les autres habillages du ciel (Blocs HD) passent après nous : juste avant de dessiner, on remet nos couleurs sous l'eau
    var obr = game.scene.onBeforeRender; game.scene.onBeforeRender = function () { if (obr) obr.apply(this, arguments); if (!self.palActive || I.world !== 'iles' || !game.cur) return; var c = game.cur, S = game.scene; if (S.fog) S.fog.color.copy(c.fog); if (game.skyMat) { game.skyMat.uniforms.top.value.copy(c.top); game.skyMat.uniforms.bottom.value.copy(c.bottom); } };
    var ciel0 = null; this.cielCache = function (cache) { var k = game.sky, e = game.stars; self.cielOff = cache; if (cache && ciel0 == null) { ciel0 = [k && k.visible, e && e.visible]; if (k) k.visible = false; if (e) e.visible = false; } else if (!cache && ciel0) { if (k) k.visible = ciel0[0]; if (e) e.visible = ciel0[1]; ciel0 = null; } };
    this.dom(); this.eauMesh();
    var m = game.missions, u0 = m.update, vu = 0;
    m.update = function (dt) { u0.call(m, dt); try { self.update(dt); } catch (e) { if (vu++ < 3) console.error('ocean', e); } };
    var sv = game.saver; if (sv && sv.collect) { var c0 = sv.collect; sv.collect = function () { var d = c0.call(sv); try { (d.mods || (d.mods = {})).ocean = self.serialize(); } catch (e) { } return d; }; }
    OC.modules.forEach(function (mo) { mo.s = mo.etat ? mo.etat() : {}; });
  }
  var P = Jeu.prototype;
  P.fresh = function () { return { v: 1, air: REG.AIR, eq: {}, vu: {}, rel: {}, fin: 0, intro: 0, retour: null, bord: null }; };
  P.serialize = function () { var o = JSON.parse(JSON.stringify(this.s)), vh = this.game.player.vehicle; o.mods = {};
    // sauvé en pleine mer dans un bateau : on retrouvera le même bateau au même endroit (sinon on nage, loin de tout)
    o.bord = this.I.world === 'iles' && vh && vh.marin && !this.dansFosse && vh.pos.y > 4 ? [vh.kind, rond(vh.pos.x * 10) / 10, rond(vh.pos.y * 10) / 10, rond(vh.pos.z * 10) / 10, rond(vh.yaw * 100) / 100] : (this.built ? null : this.s.bord);
    OC.modules.forEach(function (m) { try { o.mods[m.id] = JSON.parse(JSON.stringify(m.s)); } catch (e) { } }); return o; };
  P.deserialize = function (d) {
    var self = this; this.s = this.fresh(); if (d && d.v === 1) for (var k in this.s) if (d[k] != null) this.s[k] = JSON.parse(JSON.stringify(d[k]));
    OC.modules.forEach(function (m) { var f = m.etat ? m.etat() : {}, q = d && d.mods && d.mods[m.id]; if (q) for (var k2 in q) f[k2] = JSON.parse(JSON.stringify(q[k2])); m.s = f; });
    this.sync();
  };
  P.remonter = function () {
    var q = this.s.bord, g = this.game, b = null; this.s.bord = null; if (!q || g.player.vehicle || this.I.world !== 'iles' || hyp(g.player.pos.x - q[1], g.player.pos.z - q[3]) > 12) return;
    g.vehicles.list.forEach(function (v) { if (v.kind === q[0] && v.marin) b = v; }); if (!b) return;
    if (b.libre && (b.yaw = q[4], !b.libre(q[1], q[3]))) { b.yaw = b.spawn.yaw; return; }
    b.pos.set(q[1], q[2], q[3]); b.yaw = q[4]; if (b.vel) b.vel.set(0, 0, 0); b._snap = true; if (b.place) b.place(); g.vehicles.enter(b);
  };
  P.sync = function () { var O = this; if (!this.built) return; OC.modules.forEach(function (m) { if (m.sync) try { m.sync(O); } catch (e) { console.error('ocean sync ' + m.id, e); } }); };
  P.sauver = function () { var s = this.game.saver; if (s && s.save) s.save(); };
  P.loinDuMonde = function () { var p = this.game.player.pos; return hyp(p.x, p.z) > 330 || this.dansFosse; };

  // ---------- l'équipement (masque, palmes, bouteille, propulseur, scaphandre...) : des drapeaux partagés ----------
  P.a = function (id) { return !!this.s.eq[id]; };
  P.donner = function (id) { if (this.s.eq[id]) return false; this.s.eq[id] = 1; this.s.air = this.airMax(); return true; };
  P.airMax = function () { var e = this.s.eq; return REG.AIR + (e.masque ? 45 : 0) + (e.bouteille ? 120 : 0) + (e.scaphandre ? 240 : 0); };

  // ---------- la grande quête : les 4 Trésors des Anciens (un par grande aventure) ----------
  OC.RELIQUES = { soleil: ['☀️', 'le Soleil de Sable', 'la momie de la Grande Pyramide'], perle: ['🫧', "la Perle d'Atlantis", 'Krakoss, au fond de la mer'], boussole: ['🧭', 'la Boussole des Pirates', 'le capitaine du Requin Noir'], etoile: ['⭐', "l'Étoile des Profondeurs", 'le Titanic, dans la Grande Fosse'] };
  P.nbReliques = function () { var n = 0; for (var k in OC.RELIQUES) if (this.s.rel[k]) n++; return n; };
  P.relique = function (id) {
    var R = OC.RELIQUES[id], s = this.s, self = this; if (!R || s.rel[id]) return false; s.rel[id] = 1; var n = this.nbReliques();
    this.K.popup({ title: 'TRÉSOR DES ANCIENS ' + n + ' / 4', text: R[0] + ' Tu as trouvé ' + R[1] + ' !', sub: n < 4 ? 'Trouve les 4 pour rallumer le Grand Cœur du monde' : 'Tu les as tous !', color: '#ffd34d', legendary: true }); this.son('victory');
    if (n === 4 && !s.fin) { s.fin = 1; this.game.later(6, function () { self.K.popup({ title: 'LE GRAND CŒUR SE RALLUME !', text: '💖 Le ciel, la terre et la mer sont de nouveau réunis. Tu es le plus grand Éclaireur de tous les temps !', sub: self.payer(2000, 'Les 4 Trésors des Anciens'), color: '#ff9ad5', legendary: true }); self.medaille('ocean-coeur', 'Gardien du Grand Cœur', '💖', 'Réunir les 4 Trésors des Anciens'); self.son('victory'); self.sauver(); }); }
    this.sync(); this.sauver(); return true;
  };
  // acheter quelque chose avec les pièces de la boutique : renvoie true si payé
  P.acheter = function (prix, nom) { var A = window.MCArgent; if (!A || !A.payer) return true; if (A.payer(prix)) return true; this.toast('🪙 Il te manque ' + max(1, prix - (A.solde ? A.solde() : 0)) + ' pièces pour ' + nom, '#ffd0a0'); return false; };

  // ---------- la page : jauge d'air, bulle de dialogue, fondu au noir ----------
  P.dom = function () {
    if (typeof document === 'undefined') return;
    var st = document.createElement('style');
    st.textContent = '#oc-air{position:fixed;right:16px;top:32%;z-index:30;pointer-events:none;display:none;text-align:center;font:800 13px var(--text,system-ui);color:#dff8ff;text-shadow:0 1px 2px #000}#oc-air div{position:relative;width:24px;height:150px;margin:4px auto 0;border:3px solid #dff8ff;border-radius:14px;background:rgba(0,30,60,.45);overflow:hidden}#oc-air i{position:absolute;left:0;right:0;bottom:0;height:100%;background:linear-gradient(#bff8ff,#3fb8ff);border-radius:10px}.touch #oc-air{top:82px;font-size:12px}.touch #oc-air div{height:78px;margin-top:2px}.touch #oc-prof{margin-top:1px;font-size:11px}#oc-air.peu i{background:linear-gradient(#ffd0a0,#ff5a3a)}#oc-prof{display:block;margin-top:4px;font-size:12px}#oc-dialog{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);width:min(660px,calc(100vw - 32px));background:rgba(240,250,255,.97);color:#1c2a44;border:4px solid #1c2a44;border-radius:18px;padding:12px 18px 14px;font-family:var(--text,sans-serif);font-weight:800;font-size:19px;line-height:1.35;box-shadow:0 6px 0 rgba(0,0,0,.3);z-index:7;pointer-events:none}#oc-dialog b{display:block;font-family:var(--title,sans-serif);font-weight:400;font-size:21px;margin-bottom:3px;letter-spacing:.5px}#oc-dialog.cache,#oc-info.cache{display:none}#oc-noir{position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .45s;z-index:40}#oc-info{position:fixed;left:50%;top:74px;transform:translateX(-50%);background:rgba(8,24,44,.82);color:#fff;border:3px solid #7fe0ff;border-radius:14px;padding:6px 16px;font-family:var(--title,sans-serif);font-size:22px;letter-spacing:1px;z-index:7;pointer-events:none;white-space:nowrap}#oc-info small{font-size:15px;opacity:.85;margin-left:10px}@media(max-height:480px){#oc-dialog{left:45%;bottom:84px;width:min(390px,calc(100vw - 440px));min-width:260px;font-size:14px;line-height:1.25;padding:7px 12px 9px;border-width:3px}#oc-dialog b{font-size:17px}#oc-air{top:24%;right:8px}#oc-air div{height:90px}#oc-info{top:46px;font-size:16px;padding:3px 10px}}';
    document.head.appendChild(st);
    var mk = function (id, html, cache) { var e = document.createElement('div'); e.id = id; if (cache) e.className = 'cache'; if (html) e.innerHTML = html; document.body.appendChild(e); return e; };
    this.airEl = mk('oc-air', '🫧 AIR<div><i></i></div><span id="oc-prof"></span>'); this.airFill = this.airEl.querySelector('i'); this.profEl = this.airEl.querySelector('span');
    this.dlg = mk('oc-dialog', '', true); this.noir = mk('oc-noir'); this.info = mk('oc-info', '', true);
  };
  // un bandeau en haut de l'écran (chrono, compteur). texte vide = caché
  P.bandeau = function (html) { if (!this.info) return; if (!html) { this.info.classList.add('cache'); return; } this.info.innerHTML = html; this.info.classList.remove('cache'); };
  // fondu au noir, puis f() au milieu (pour les téléportations)
  P.fondu = function (f) { var self = this, n = this.noir; if (this.enFondu) return; this.enFondu = true; if (n) n.style.opacity = 1; this.game.later(.5, function () { try { f(); } catch (e) { console.error('ocean fondu', e); } self.flux(true); self.game.applySky(1); self.game.later(.25, function () { if (n) n.style.opacity = 0; self.enFondu = false; }); }); };
  P.tp = function (x, y, z, yaw) { var g = this.game, p = g.player; if (p.vehicle) { p.vehicle.pos.set(x, y, z); p.vehicle.vel && p.vehicle.vel.set(0, 0, 0); p.vehicle._snap = true; } p.pos.set(x, y, z); p.vel.set(0, 0, 0); if (yaw != null) { p.yaw = yaw; if (p.vehicle) p.vehicle.yaw = yaw; } this.flux(true); };

  // ---------- la surface de l'eau (un seul grand maillage, percé là où il y a la terre) ----------
  P.eauMesh = function () {
    var K = this.K, pos = [], uv = [], C = 16, N = 74, NZ = 135, R, q, x, z, i, j;
    var eauIci = function (x, z) { var R = horsMonde(x, z); if (R > 60) return R < 290; q = terrain(x, z); return q.t === 1; };
    for (j = -NZ; j < N; j++) for (i = -N; i < N + 10; i++) {
      x = i * C; z = j * C; if (horsMonde(x + 8, z + 8) > 290) continue;
      if (!(eauIci(x, z) || eauIci(x + C, z) || eauIci(x, z + C) || eauIci(x + C, z + C) || eauIci(x + 8, z + 8))) continue;
      pos.push(x, 0, z, x, 0, z + C, x + C, 0, z + C, x, 0, z, x + C, 0, z + C, x + C, 0, z);
      uv.push(x / 24, z / 24, x / 24, (z + C) / 24, (x + C) / 24, (z + C) / 24, x / 24, z / 24, (x + C) / 24, (z + C) / 24, (x + C) / 24, z / 24);
    }
    var g = new K.Geo(); g.setAttribute('position', new K.Attr(pos, 3)); g.setAttribute('uv', new K.Attr(uv, 2)); g.computeVertexNormals();
    var cv = document.createElement('canvas'); cv.width = cv.height = 128; var c = cv.getContext('2d'); c.fillStyle = '#3aa6e6'; c.fillRect(0, 0, 128, 128);
    var rnd = hasard(77); for (i = 0; i < 46; i++) { var a = rnd() * 128, b = rnd() * 128, l = 10 + rnd() * 26; c.fillStyle = 'rgba(255,255,255,' + (.07 + rnd() * .13) + ')'; for (var k = -1; k <= 1; k++) for (var k2 = -1; k2 <= 1; k2++) c.fillRect(a + k * 128, b + k2 * 128, l, 2 + rnd() * 2); c.fillStyle = 'rgba(10,60,120,' + (.06 + rnd() * .1) + ')'; c.fillRect(rnd() * 128, rnd() * 128, 8 + rnd() * 20, 3); }
    var tx = new K.CanvasTex(cv); tx.wrapS = tx.wrapT = 1000; tx.magFilter = 1003; tx.colorSpace = 'srgb'; this.eauTex = tx;
    var mat = new K.Lambert({ map: tx, color: 0xffffff, transparent: true, opacity: .8, side: 2, depthWrite: false });
    this.eau = new K.Mesh(g, mat); this.eau.position.y = REG.MER; this.eau.renderOrder = 2; this.eau.frustumCulled = false; this.racine.add(this.eau);
    // un faux fond bleu sombre, vu seulement d'au-dessus : il cache le vide là où le vrai fond n'est pas posé
    this.fauxFond = new K.Mesh(g, new K.Basic({ color: 0x2f8fc9 })); this.fauxFond.position.y = 4.6; this.fauxFond.frustumCulled = false; this.racine.add(this.fauxFond);
    // la brume au-dessus des mondes secrets
    this.brumes = new K.Group(); this.racine.add(this.brumes);
    var gr = []; OC.interdits.forEach(function (r) { var m = null; for (var n = 0; n < gr.length; n++) if (r[0] <= gr[n][2] + 40 && r[2] >= gr[n][0] - 40 && r[1] <= gr[n][3] + 40 && r[3] >= gr[n][1] - 40) { m = gr[n]; break; } if (m) { m[0] = min(m[0], r[0]); m[1] = min(m[1], r[1]); m[2] = max(m[2], r[2]); m[3] = max(m[3], r[3]); } else gr.push(r.slice()); });
    var self = this; if (REG.BRUMES) gr.forEach(function (r) { var ray = hyp(r[2] - r[0], r[3] - r[1]) / 2 + 6, mb = new K.Mesh(new K.Cyl(ray * .8, ray, 82, 20, 1, false), new K.Basic({ color: 0xeef6ff, transparent: true, opacity: .93, side: 2, depthWrite: false })); mb.position.set((r[0] + r[2]) / 2, 29 + 41, (r[1] + r[3]) / 2); self.brumes.add(mb); });
    OC.brumes = gr;
  };

  // ---------- la lumière : bleue sous l'eau, de plus en plus sombre, noire au fond de la Grande Fosse ----------
  P.palette = function (p) {
    var K = this.K, g = this.game, c = g.camera.position, F = REG.FOSSE, fosse = hyp(c.x - F.x, c.z - F.z) < F.r + 40;
    if (!fosse && !(c.y < REG.MER + .12 && OC.eau(c.x, min(c.y, REG.MER - .05), c.z))) return p;
    var q = this.pal; if (!q) { q = this.pal = {}; for (var k in p) q[k] = p[k]; ['top', 'bottom', 'fog', 'sun', 'hs', 'hg'].forEach(function (n) { q[n] = new K.Couleur(); }); this.palA = {}; this.palB = {}; var self = this; ['top', 'bottom', 'fog', 'sun', 'hs', 'hg'].forEach(function (n) { self.palA[n] = new K.Couleur(); self.palB[n] = new K.Couleur(); }); }
    var A = this.palA, B = this.palB, f, nA, nB;
    if (fosse) {   // de la « surface » de la fosse (bleu nuit) jusqu'au fond (noir)
      f = lisse((F.haut - c.y) / (F.haut - 60));
      A.top.set(0x0b3157); A.bottom.set(0x06223f); A.fog.set(0x08294a); A.sun.set(0x8fc8ff); A.hs.set(0x5f9fd8); A.hg.set(0x0a2238);
      B.top.set(0x010409); B.bottom.set(0x000204); B.fog.set(0x010308); B.sun.set(0x203850); B.hs.set(0x16304a); B.hg.set(0x020509);
      nA = { near: 3, far: 48, sunI: .5, hi: .7, exp: 1.02, bloom: .8 }; nB = { near: 1.5, far: 30, sunI: .02, hi: .2, exp: 1.02, bloom: .95 };
    } else {
      f = lisse((REG.MER - c.y) / 17);
      A.top.set(0x2aa2dc); A.bottom.set(0x1b78b4); A.fog.set(0x2390c6); A.sun.set(0xcff0ff); A.hs.set(0x9fdcff); A.hg.set(0x1d5a80);
      B.top.set(0x0f4f7c); B.bottom.set(0x0a3558); B.fog.set(0x0e456f); B.sun.set(0x9fd0f0); B.hs.set(0x6fb4e0); B.hg.set(0x0d2f4c);
      nA = { near: 2, far: 66, sunI: 1.15, hi: 1.2, exp: 1.05, bloom: .75 }; nB = { near: 2, far: 50, sunI: .75, hi: .9, exp: 1.05, bloom: .8 };
    }
    ['top', 'bottom', 'fog', 'sun', 'hs', 'hg'].forEach(function (n) { q[n].copy(A[n]).lerp(B[n], f); });
    for (var n in nA) q[n] = nA[n] + (nB[n] - nA[n]) * f;
    if (!fosse) { var nuit = this.jour ? this.jour().night : 0; if (nuit > 0) { var kn = 1 - .6 * nuit; ['top', 'bottom', 'fog', 'sun', 'hs', 'hg'].forEach(function (n) { q[n].multiplyScalar(kn); }); q.sunI *= 1 - .5 * nuit; q.hi *= 1 - .4 * nuit; } }
    q.elev = 80; q.stars = 0; this.palActive = true; return q;
  };

  // ---------- poser et retirer le terrain autour du joueur ----------
  P.flux = function (force) {
    var g = this.game, W = this.W, v = this.v, p = g.player.pos, cx0 = bas(p.x) >> 5, cz0 = bas(p.z) >> 5, a, b, c, k;
    // sous les pieds et autour : tout de suite (on ne tombe jamais dans le vide)
    for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { k = (cx0 + a) + ',' + (cz0 + b); if (!rempli.has(k) && classer(cx0 + a, cz0 + b)) { c = remplir(W, v, cx0 + a, cz0 + b); if (c) { if (force || (a === 0 && b === 0)) W.mesh(c); else W.dirty.add(c); } } }
    if (force || hyp(p.x - this.ref.x, p.z - this.ref.z) > 9 || this.tic % 40 === 0) {
      this.ref.x = p.x; this.ref.z = p.z;
      var fog = g.scene.fog, loin = min(300, (fog && fog.far ? max(fog.far, 120) : 260) + 30), pres = this.teteSousEau || this.dansFosse ? REG.VUE_FOND : REG.VUE_MER, n = Math.ceil(loin / 32) + 1, L = [];
      if (this.dansFosse) loin = pres;
      for (a = -n; a <= n; a++) for (b = -n; b <= n; b++) { var cx = cx0 + a, cz = cz0 + b; k = cx + ',' + cz; if (rempli.has(k)) continue; var cl = classer(cx, cz); if (!cl) continue; var d = hyp(max(cx * 32 - p.x, 0, p.x - cx * 32 - 32), max(cz * 32 - p.z, 0, p.z - cz * 32 - 32)); if (d < (cl === 2 ? loin : pres)) L.push([d, cx, cz]); }
      L.sort(function (u, w) { return u[0] - w[0]; }); this.file = L;
      var self = this, out = []; miens.forEach(function (k2) { var q = k2.split(','), cx2 = +q[0], cz2 = +q[1], d2 = hyp(cx2 * 32 + 16 - p.x, cz2 * 32 + 16 - p.z); if (d2 > (classer(cx2, cz2) === 2 ? loin : pres) + 96) out.push([cx2, cz2]); });
      out.forEach(function (q) { retirer(W, q[0], q[1]); }); void self;
    }
    for (var i = 0; i < REG.PAR_IMAGE && this.file.length; i++) { var q2 = this.file.shift(); c = remplir(W, v, q2[1], q2[2]); if (c) W.dirty.add(c); else i--; }
  };

  // ---------- chaque image ----------
  P.update = function (dt) {
    var g = this.game, K = this.K, I = this.I, pl = g.player, p = pl.pos, W = this.W, s = this.s, F = REG.FOSSE, self = this;
    this.tic++; var iles = I.world === 'iles'; this.racine.visible = iles;
    if (!iles) { this.cielCache(false); if (this.airEl) this.airEl.style.display = 'none'; if (this.talk > 0) this.finDire(); this.vitesseNage(false); this.dansEau = this.teteSousEau = this.dansFosse = false; return; }
    this.dansFosse = hyp(p.x - F.x, p.z - F.z) < F.r + 40;
    var tete = p.y + (pl.vehicle ? .9 : 1.55), cam = g.camera.position;
    var corps = !pl.vehicle && OC.eau(p.x, p.y + .5, p.z), avant = this.teteSousEau; this.dansEau = corps;
    this.teteSousEau = OC.eau(p.x, tete, p.z) && (this.dansFosse || tete < REG.MER);
    this.prof = this.dansFosse ? max(0, 400 + (F.haut - p.y) * 19) : max(0, REG.MER - p.y);
    this.flux(false);
    if (!this.built) { if (I.mode !== 'playing') return; this.build(); }
    if (s.bord && I.mode === 'playing') this.remonter();
    this.t += dt; var t = this.t;
    // la surface : les vagues glissent, la brume tourne, le faux fond ne se voit que d'en haut
    var camSous = cam.y < REG.MER && OC.eau(cam.x, cam.y, cam.z);
    if (this.eauTex) { this.eauTex.offset.x = t * .012; this.eauTex.offset.y = sin(t * .25) * .04; this.eau.material.opacity = camSous ? .55 : .9; this.fauxFond.visible = !camSous && !this.dansFosse; this.eau.visible = !this.dansFosse; }
    if (camSous !== this.camSous) { this.camSous = camSous; g.applySky(.7); }
    this.cielCache(camSous || this.dansFosse);
    this.brumes.children.forEach(function (m, i) { m.rotation.y = t * .03 * (i % 2 ? 1 : -1); m.visible = hyp(p.x - m.position.x, p.z - m.position.z) < 420; });

    // la nage : on avance où l'on regarde, Espace pour monter, Maj pour plonger
    var inp = g.input;
    if (corps && I.mode === 'playing') {
      var av = (inp.down('KeyW') ? 1 : 0) - (inp.down('KeyS') ? 1 : 0); if (inp.stick && (inp.stick.x || inp.stick.y)) av = -inp.stick.y;
      var vy = null, vn = this.vNage || 4.6;
      if (inp.down('ShiftLeft') || inp.down('ShiftRight') || inp.down('KeyC')) vy = -vn;
      else if (inp.down('Space') && this.teteSousEau) vy = vn * .9;
      else if (abs(av) > .2 && this.teteSousEau) vy = sin(pl.pitch) * vn * av * 1.15;
      else if (this.teteSousEau) vy = -.5;
      if (vy != null) pl.vel.y += (vy - pl.vel.y) * min(1, dt * 6);
    }
    this.vitesseNage(corps);
    // l'air
    var max0 = this.airMax(), auSec = !this.teteSousEau || (pl.vehicle && pl.vehicle.etanche);
    if (auSec) s.air = min(max0, s.air + max0 * dt * .6);
    else { s.air -= dt * (this.dansFosse && !s.eq.scaphandre ? 3 : 1) * (this.bulleAir > 0 ? -8 : 1); if (s.air > max0) s.air = max0; if (s.air <= 0) { s.air = 0; if ((this.etouffe = (this.etouffe || 0) + dt) > 1.2) { this.etouffe = 0; pl.hurt(10); K.toast('🫧 Plus d\'air ! Remonte vite à la surface (Espace)', '#ff8a6a', true); } } else if (s.air < 10 && !this.prevenu) { this.prevenu = 1; K.toast('🫧 Il te reste peu d\'air : remonte à la surface !', '#ffd0a0', true); if (g.audio) g.audio.play('hit'); } }
    if (s.air > 15) this.prevenu = 0; this.bulleAir = max(0, (this.bulleAir || 0) - dt);
    if (this.airEl) { var montre = (this.teteSousEau || s.air < max0 - .5) && I.mode === 'playing'; this.airEl.style.display = montre ? 'block' : 'none'; if (montre) { var r = max(0, s.air / max0); this.airFill.style.height = (r * 100).toFixed(0) + '%'; this.airEl.classList.toggle('peu', s.air < 10); this.profEl.textContent = this.prof > .5 ? '⬇ ' + rond(this.prof) + ' m' : ''; } }
    if (this.teteSousEau && !avant && !pl.vehicle) { if (g.audio) g.audio.play('wave', { vol: .5, pitch: .8 }); if (!s.vu.nage) { s.vu.nage = 1; K.popup({ title: 'SOUS L\'EAU !', text: '🫧 Regarde où tu veux aller et avance : tu nages dans cette direction', sub: 'Espace = remonter · Maj = plonger · surveille ta jauge d\'AIR à droite', color: '#7fe0ff' }); } }
    // des bulles qui montent
    if (this.teteSousEau && !pl.vehicle && g.effects.puff && Math.random() < dt * 2.2) g.effects.puff(new K.V3(p.x - sin(pl.yaw) * .3, p.y + 1.6, p.z - cos(pl.yaw) * .3), { n: 1, color: 0xdff6ff, size: .12, grow: .12, life: 1.6, rise: 1.8, spread: .15, alpha: .7 });

    this.limites(dt); if (this.tic % 10 === 1) this.cacherCiel(p);
    // première fois au bord de l'eau
    if (!s.intro && I.time > 20 && I.mode === 'playing' && p.y < 40 && hyp(p.x, p.z) > 286 && !this.dansFosse && this.talk <= 0) { s.intro = 1; K.popup({ title: 'LE GRAND OCÉAN', text: '🌊 La mer entoure maintenant tout le monde ! Tu peux nager, plonger et naviguer', sub: 'Le Port des Coquillages est à l\'est, près du Grand Circuit', color: '#7fe0ff', legendary: true }); }
    if (this.attente && this.attente.length && (this.talk <= 0 || t > this.attente[0][3])) { var at = this.attente.shift(); K.toast(at[0], at[1], at[2]); }
    // le petit exercice des 10 minutes attend la fin d'un combat de boss
    if (g.exoT > 590 && this.tic % 20 === 0) { var EL = g.enemies.list; for (var ei = 0; ei < EL.length; ei++) if (EL[ei].isBoss && !EL[ei].dead && hyp(EL[ei].pos.x - p.x, EL[ei].pos.z - p.z) < 90) { g.exoT = 585; break; } }
    this.vivre(dt);
    for (var i = 0; i < OC.modules.length; i++) { var m = OC.modules[i]; if (m.update && !m.panne) try { m.update(dt, this); } catch (e) { m.err = (m.err || 0) + 1; if (m.err < 4) console.error('ocean module ' + m.id, e); if (m.err > 200) m.panne = true; } }
  };
  // les objets (pas les blocs) des autres mondes et de l'île cachée : cachés eux aussi
  P.cacherCiel = function (p) {
    var pr = hyp(p.x - NUA.x, p.y - NUA.y, p.z - NUA.z) < REG.ILE_NUAGES; OC.presNuages = pr;
    // les nuages et les objets de l'île sont rangés dans de grands groupes posés en (0, 0, 0) : on regarde où chacun est vraiment
    if (!this.nuaObj || this.tic === 301 || this.tic === 1501) {
      var L = this.nuaObj = this.nuaObj || [], v = this._nv || (this._nv = new this.K.V3()), W = this.W, blocs = new Set(), rac = this.racine; W.chunks.forEach(function (c) { (c.meshes || []).forEach(function (m) { blocs.add(m); }); });
      var loin = function () { return hyp(v.x - NUA.x, v.z - NUA.z) > 52 || v.y < 118 || v.y > 190; };
      var voir = function (o) {
        if (o === rac || o.isLight || o === self0.game.player.model || o === self0.game.sky || o === self0.game.stars || o === self0.game.clouds || blocs.has(o)) return;
        if (o.isInstancedMesh) { var a = o.instanceMatrix.array, n = o.count; if (n) { for (var i = 0; i < n; i++) { v.set(a[i * 16 + 12], a[i * 16 + 13], a[i * 16 + 14]).applyMatrix4(o.matrixWorld); if (loin()) return; } if (L.indexOf(o) < 0) L.push(o); } return; }
        if ((o.isMesh || o.isPoints || o.isSprite)) { if (o.isSprite) v.setFromMatrixPosition(o.matrixWorld); else { var g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); v.copy(g.boundingSphere.center).applyMatrix4(o.matrixWorld); if (g.boundingSphere.radius > 45) v.y = 0; } if (!loin() && L.indexOf(o) < 0) { L.push(o); return; } }
        for (var k = 0; k < o.children.length; k++) voir(o.children[k]);
      }, self0 = this;
      this.game.scene.children.forEach(voir);
    }
    for (var i = 0; i < this.nuaObj.length; i++) { var o = this.nuaObj[i]; if (!pr) { if (o.visible) { o.visible = false; o._nua = 1; } } else if (o._nua) { o.visible = true; o._nua = 0; } }
  };
  P.vitesseNage = function (dansEau) {
    var R = this.K.reglages, e = this.s.eq, f = dansEau ? (e.propulseur ? 2.7 : e.palmes ? 1.6 : 1.15) : 1;
    this.vNage = 4.6 * (e.propulseur ? 2.2 : e.palmes ? 1.4 : 1);
    if (f !== this.facteurNage) { this.facteurNage = f; R.walk = this.base.walk * f; R.sprint = this.base.sprint * f; }
  };
  // les bords : le bout du monde, les brumes des mondes secrets, les voitures et les avions qui tombent à l'eau
  P.limites = function (dt) {
    var g = this.game, K = this.K, pl = g.player, vh = pl.vehicle, e = vh || pl, q = e.pos, F = REG.FOSSE, R, self = this;
    var dire = function (txt) { if (self.I.time > (self.limT || 0)) { self.limT = self.I.time + 5; K.toast(txt, '#cfe8ff'); } };
    if (this.dansFosse) {
      var dx = q.x - F.x, dz = q.z - F.z; R = hyp(dx, dz); if (R > F.r - 6) { q.x = F.x + dx / R * (F.r - 6); q.z = F.z + dz / R * (F.r - 6); if (e.vel) { e.vel.x *= -.2; e.vel.z *= -.2; } dire('🪨 Les parois de la Grande Fosse : impossible d\'aller plus loin'); }
    } else {
      var hm = horsMonde(q.x, q.z);
      if (hm > 0) { var N = REG.NORD, nord = N && hyp(q.x, q.z) - REG.RAYON > hm + .001, ox = nord ? N.x : 0, oz = nord ? N.z : 0, bx = q.x - ox, bz = q.z - oz; R = hyp(bx, bz); q.x -= bx / R * (hm + .2); q.z -= bz / R * (hm + .2); if (e.vel) { var vr = (e.vel.x * bx + e.vel.z * bz) / R; if (vr > 0) { e.vel.x -= bx / R * vr * 1.4; e.vel.z -= bz / R * vr * 1.4; } } if (vh && vh.yaw != null && !vh.vel) vh.yaw += Math.PI * dt; dire('🌫️ La Brume du Bout du Monde : ici, la mer s\'arrête. Fais demi-tour !'); }
      if (q.y > 30.5 && OC.vol && OC.vol.has((bas(q.x) >> 5) + ',' + (bas(q.z) >> 5))) { var b = this.bon; if (b) { q.x = b.x; q.z = b.z; if (e.vel) { e.vel.x *= -.4; e.vel.z *= -.4; } if (vh && vh.yaw != null) vh.yaw += Math.PI * .5; } dire('🌫️ Une brume mystérieuse te repousse... On dit qu\'elle cache des mondes secrets.'); }
      else (this.bon || (this.bon = { x: 0, z: 0 })).x = q.x, this.bon.z = q.z;
    }
    if (vh && !vh.marin && vh.kind !== 'sub' && OC.eau(q.x, q.y + (vh.kind === 'plane' || vh.kind === 'jet' || vh.kind === 'heli' ? .2 : 1.1), q.z)) {
      g.vehicles.exit(true); if (vh.reset) vh.reset(); pl.vel.y = 3; g.effects.burst(new K.V3(q.x, REG.MER, q.z), [0xffffff, 0x9fdcff, 0x3aa6e6], 40, 6, 1, .2); if (g.audio) g.audio.play('wave');
      K.toast('💦 PLOUF ! ' + (vh.name ? vh.name.charAt(0).toUpperCase() + vh.name.slice(1) : 'Ce véhicule') + ' ne sait pas nager. Il est rentré tout seul à sa place.', '#7fe0ff', true);
    }
  };

  // =====================================================================================
  //  5. LES OUTILS POUR LE CONTENU (personnages, dialogues, objets, coffres, ennemis, bateaux, tirs)
  // =====================================================================================
  // un message n'est pas affiché par-dessus une bulle de dialogue : il attend la fin (8 s au plus)
  P.toast = function (t, c, big) { if (this.talk > .3) { (this.attente || (this.attente = [])).push([t, c || '#7fe0ff', big, this.t + 8]); return; } this.K.toast(t, c || '#7fe0ff', big); };
  P.popup = function (o) { this.K.popup(o); };
  P.son = function (n, o) { var a = this.game.audio; if (a) try { a.play(n, o); } catch (e) { } };
  P.eclat = function (x, y, z, couleurs, n) { this.game.effects.burst(new this.K.V3(x, y, z), couleurs || [0xffe08a, 0xffffff], n || 24, 5, .8, .16); };
  P.bulles = function (x, y, z, n) { var f = this.game.effects; if (f.puff) f.puff(new this.K.V3(x, y, z), { n: n || 4, color: 0xdff6ff, size: .16, grow: .2, life: 1.8, rise: 2, spread: .5, alpha: .7 }); };
  P.payer = function (n, raison) { var A = window.MCArgent; if (A && A.gagner) { try { A.gagner(n, raison); return '+' + n + ' pièces'; } catch (e) { } } var p = this.game.player, v = this.v, k = max(5, rond(n / 5)); p.build[v.GOLDBRICK] = (p.build[v.GOLDBRICK] || 0) + k; if (!p.buildType) p.buildType = v.GOLDBRICK; this.K.emit('hud:items'); return '+' + k + ' blocs dorés'; };
  // la grande annonce d'une mission réussie (avec les pièces), puis sauvegarde
  P.bravo = function (o, pieces, raison) { if (pieces) o.sub = (o.sub ? o.sub + ' · ' : '') + this.payer(pieces, raison || o.title); o.legendary = true; this.K.popup(o); this.son('victory'); this.sync(); this.sauver(); };
  P.medaille = function (id, titre, icone, desc) { this.K.emit('medal', { id: id, title: titre, icon: icone, desc: desc }); };
  P.pressE = function (txt) { var q = this.game.skyQuests; return !!(q && q.pressE && q.pressE(txt)); };
  P.sol = function (x, z, de, a) { var y = this.W.topAt(bas(x), bas(z), de == null ? 60 : de, a == null ? 0 : a); return y < 0 ? null : y + 1; };
  P.dist = function (x, z) { var p = this.game.player.pos; return hyp(p.x - x, p.z - z); };
  P.pres = function (x, y, z, r, h) { var p = this.game.player.pos; return hyp(p.x - x, p.z - z) < r && abs(p.y - y) < (h || 3); };
  P.soigner = function () { this.game.player.heal(999); };
  P.blesser = function (n, x, y, z) { this.game.player.hurt(n, x == null ? undefined : new this.K.V3(x, y, z)); };

  // ---- dialogues ----
  P.dire = function (qui, txt, dur) {
    this.son('villager', { pitch: qui.pitch || 1 }); qui.talkT = 2.6; this.parle = qui; this.talk = dur || max(6, txt.length * .075);
    if (!this.dlg) return; this.dlg.innerHTML = ''; var b = document.createElement('b'), d = document.createElement('div');
    b.textContent = (qui.ico || '') + ' ' + qui.nom; b.style.color = qui.col || '#1c6fb0'; d.textContent = this.K.tx ? this.K.tx(txt) : txt; this.dlg.append(b, d); this.dlg.classList.remove('cache');
  };
  P.finDire = function () { this.talk = 0; this.parle = null; if (this.dlg) this.dlg.classList.add('cache'); };

  // ---- personnages : O.pnj({ id, nom, ico, col, pitch, look: {...} ou modele: Group, x, y, z, yaw, nage: bool, parler: function (n, O) {}, marque: function (n, O) { return '!' | '?' | null } })
  P.pnj = function (d) {
    var K = this.K, m = d.modele || OC.perso(K, d.look || {}), n = { id: d.id, nom: d.nom, ico: d.ico || '', col: d.col, pitch: d.pitch || 1, m: m, h: (m.userData && m.userData.height) || 1.9, x: d.x, y: d.y, z: d.z, yaw0: d.yaw || 0, talkT: 0, mark: K.marker(), d: d, visible: true };
    if (n.y == null) n.y = this.sol(d.x, d.z) || 23;
    m.position.set(n.x, n.y, n.z); m.rotation.y = n.yaw0; this.racine.add(m); this.racine.add(n.mark); n.mark.userData.set(null); this.pnjs.push(n);
    var self = this; n.dire = function (txt, dur) { self.dire(n, txt, dur); }; n.va = function (x, y, z) { n.x = x; n.y = y; n.z = z; m.position.set(x, y, z); };
    return n;
  };
  // ---- objets à ramasser : O.objet({ modele: Group (ou boites: [...]), x, y, z, rayon: 1.6, couleur: 0xffd34d, faisceau: true, tourne: true, visible: function () { return bool }, pris: function (o, O) {} })
  P.objet = function (d) {
    var K = this.K, g = new K.Group(), sp = d.modele || new K.Group(); if (!d.modele && d.boites) K.Ln(sp, d.boites); g.add(sp); if (d.faisceau !== false) { var f = K.beam(d.couleur || 0xffd34d, d.hauteurFaisceau || 22, .4); g.add(f); }
    g.position.set(d.x, d.y, d.z); this.racine.add(g); var o = { g: g, sp: sp, d: d, x: d.x, y: d.y, z: d.z, pris: false }; this.objets.push(o); return o;
  };
  // ---- coffres : O.coffre({ x, y, z, yaw, ouvert: function () { return bool }, ouvrir: function (c, O) {}, texte: 'ouvrir le coffre', verrou: function () { return 'message si fermé' ou null } })
  P.coffre = function (d) {
    var K = this.K, g = new K.Group(); K.Ln(g, [[.9, .5, .6, 0, .25, 0, 0x8a5c32], [.96, .08, .66, 0, .46, 0, 0xffd34d], [.14, .18, .06, 0, .44, -.33, 0xffd34d], [.1, .5, .62, -.3, .25, 0, 0x5a3a1e], [.1, .5, .62, .3, .25, 0, 0x5a3a1e]]);
    var cv = new K.Group(); K.Ln(cv, [[.94, .2, .64, 0, .1, .32, 0xb5651d], [.1, .22, .66, -.3, .1, .32, 0x5a3a1e], [.1, .22, .66, .3, .1, .32, 0x5a3a1e]]); cv.position.set(0, .5, -.32); g.add(cv);
    var f = K.beam(0xffd34d, 5, .3); g.add(f); g.position.set(d.x, d.y, d.z); g.rotation.y = d.yaw || 0; this.racine.add(g);
    var c = { g: g, couvercle: cv, rayon: f, d: d, x: d.x, y: d.y, z: d.z }; this.coffres.push(c); return c;
  };
  // ---- ennemis : O.ennemi({ type, nom, hp, w, h, aggro, modele: Group, x, y, z, boss: bool, update: function (e, dt, joueur, O) {}, mort: function (e, O) {}, touche: function (e, dmg) {} })
  //      Les armes du joueur les touchent comme les autres monstres. e.pos, e.vel, e.hp, e.model, e.t (temps), e.mem (ce que tu veux).
  P.ennemi = function (d) {
    // « base » porte ce qui est commun, « e » ce qui est propre : la Lance à bulles du jeu remplace damage et update, puis les efface pour revenir à la base
    var K = this.K, g = this.game, self = this, ud = d.modele.userData || (d.modele.userData = {}), e; if (!ud.mats) ud.mats = [];
    var base = {
      get center() { return this._c.set(this.pos.x, this.pos.y + this.def.h * .5, this.pos.z); }, headY: function () { return 1e9; }, animate: function () { this.model.position.copy(this.pos); },
      damage: function (n, dir, o) { if (this.dead || this.untargetable) return; this.hp -= n; this.flash = .12; self.eclat(this.pos.x, this.pos.y + this.def.h * .5, this.pos.z, [0xffffff, 0xff8a6a], 5); if (d.touche) d.touche(this, n, dir, o); if (this.hp <= 0) this.die(); },
      update: function (dt, joueur) {
        if (this.bubbleY != null) { var db = this.bubbleY - this.pos.y; this.pos.y += db * min(1, dt * 7); if (abs(db) < .05) this.bubbleY = null; }   // sorti d'une bulle : il retombe là où il était
        this.t += dt; if (d.update) d.update(this, dt, joueur, self); this.model.position.copy(this.pos); if (this.flash > 0) { this.flash -= dt; this.model.scale.setScalar((d.echelle || 1) * (1 + max(0, this.flash))); } }
    };
    e = Object.assign(Object.create(base), {
      type: d.type, kind: d.type, home: d.home || 'ocean', world: 'iles', def: { name: d.nom, hp: d.hp, w: d.w || .8, h: d.h || 1.2, aggro: d.aggro == null ? 30 : d.aggro }, pos: new K.V3(d.x, d.y, d.z), vel: new K.V3(), hp: d.hp, hpMax: d.hp,
      dead: false, isBoss: !!d.boss, shield: 0, state: '', model: d.modele, t: 0, mem: {}, d: d, _c: new K.V3(), flash: 0, yaw: 0, cd: 0, shootCd: 0, slow: 0, glow: [], origEmissive: ud.mats.map(function (m) { return [m.emissive ? m.emissive.clone() : new K.Couleur(0), m.emissiveIntensity || 0]; }),
      hurt: function (n, a, o) { this.damage(n, null, o); },
      die: function (silence) { if (this.dead) return; this.dead = true; g.scene.remove(this.model); if (silence === true) return; self.eclat(this.pos.x, this.pos.y + this.def.h * .5, this.pos.z, [0xffffff, 0x9fdcff, 0xffd34d], 26); self.son('pickup'); self.I.kills = (self.I.kills || 0) + 1; K.emit('hud:kills'); if (d.mort) try { d.mort(this, self); } catch (er) { console.error('ocean ennemi', er); } }
    });
    if (e.def.w > 1.4 || e.def.h > 4 || !e.def.aggro) e.def.miniboss = true;   // trop gros, ou un décor : on ne le met pas dans une bulle
    e.model.position.copy(e.pos); g.scene.add(e.model); g.enemies.list.push(e); return e;
  };
  // ---- tirs : O.tir({ x, y, z, dx, dy, dz (direction), vitesse, dmg, ennemi: bool (vise le joueur), taille, couleur, gravite, zone (rayon d'explosion), vie, guidage })
  P.tir = function (d) {
    var K = this.K, l = hyp(d.dx, d.dy, d.dz) || 1, vt = d.vitesse || 30;
    return this.game.projectiles.spawn({ pos: new K.V3(d.x, d.y, d.z), vel: new K.V3(d.dx / l * vt, d.dy / l * vt, d.dz / l * vt), dmg: d.dmg || 10, owner: d.ennemi ? 'enemy' : 'player', size: d.taille || .25, color: d.couleur || 0x222630, grav: d.gravite || 0, splash: d.zone || 0, splashDmg: d.zone ? (d.dmg || 10) * .6 : 0, life: d.vie || 3, homing: d.guidage || 0, weapon: d.arme || 'fireLauncher' });
  };
  // ---- poser ou enlever des blocs pendant le jeu (une porte qui s'ouvre...), sans toucher à la sauvegarde des blocs du joueur
  P.blocs = function (liste, id) { var W = this.W; liste.forEach(function (c) { var b = id == null ? c[3] : id; if (W.get(c[0], c[1], c[2]) === b) return; W.setRaw(c[0], c[1], c[2], b); [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (q) { var ch = W.chunk((c[0] + q[0]) >> 5, (c[1] + q[1]) >> 5, (c[2] + q[2]) >> 5); if (ch) W.dirty.add(ch); }); }); };

  // ---- la vie des personnages, objets et coffres ----
  P.vivre = function (dt) {
    var g = this.game, pl = g.player, p = pl.pos, t = this.t, self = this, K = this.K;
    if (this.talk > 0) { this.talk -= dt; var w = this.parle; if (this.talk <= 0 || !w || hyp(p.x - w.x, p.z - w.z) > 12) this.finDire(); }
    var pres = null, dmin = 3.4;
    this.pnjs.forEach(function (n) {
      var m = n.m, d = hyp(p.x - n.x, p.z - n.z); n.talkT = max(0, n.talkT - dt); m.visible = n.visible && d < 140; if (!m.visible) { n.mark.visible = false; return; }
      var k = n.d.marque ? n.d.marque(n, self) : null; n.mark.userData.set(k); if (k) n.mark.position.set(n.x, n.y + n.h + .5 + sin(t * 3) * .1, n.z);
      var a = (d < 9 ? Math.atan2(-(p.x - n.x), -(p.z - n.z)) : n.yaw0) - m.rotation.y; m.rotation.y += Math.atan2(sin(a), cos(a)) * min(1, dt * 5);
      OC.animer(m, t + n.x, false, n.talkT > 0, n.d.nage);
      if (d < dmin && abs(p.y - n.y) < 3 && n.d.parler) { dmin = d; pres = n; }
    });
    if (pres && !pl.vehicle && !(g.vehicles.nearest && g.vehicles.nearest()) && this.pressE('parler à ' + pres.nom + ' ' + pres.ico)) { try { pres.d.parler(pres, this); } catch (e) { console.error('ocean pnj', e); } this.sync(); }
    this.objets.forEach(function (o, i) {
      var d = o.d, vis = !o.pris && (!d.visible || d.visible(o, self)); o.g.visible = vis && hyp(p.x - o.x, p.z - o.z) < 150; if (!vis) return;
      if (d.tourne !== false) { o.sp.rotation.y = t * 2.2; o.sp.position.y = (d.flotte == null ? .9 : d.flotte) + sin(t * 2.5 + i) * .14; }
      if (hyp(p.x - o.x, p.z - o.z) < (d.rayon || 1.7) && abs(p.y + .8 - o.y - .8) < (d.haut || 2.8)) { if (d.unique !== false) o.pris = true; self.eclat(o.x, o.y + .8, o.z, [0xffe08a, 0xffffff, d.couleur || 0xffd34d], 18); self.son('pickup'); try { d.pris && d.pris(o, self); } catch (e) { console.error('ocean objet', e); } self.sync(); }
    });
    this.coffres.forEach(function (c) {
      var d = c.d, ouvert = !!(d.ouvert && d.ouvert(c, self)); c.rayon.visible = !ouvert; c.couvercle.rotation.x += ((ouvert ? -1.9 : 0) - c.couvercle.rotation.x) * min(1, dt * 5); c.g.visible = (!d.visible || d.visible(c, self)) && hyp(p.x - c.x, p.z - c.z) < 120;
      if (!ouvert && c.g.visible && !pl.vehicle && hyp(p.x - c.x, p.z - c.z) < 2.3 && abs(p.y - c.y) < 2.6 && self.pressE(d.texte || 'ouvrir le coffre 🧰')) { var v = d.verrou && d.verrou(c, self); if (v) { self.toast(v, '#ffd0a0'); return; } self.eclat(c.x, c.y + .8, c.z, [0xffd34d, 0xfff0a8, 0xffffff], 50); self.son('gate'); try { d.ouvrir(c, self); } catch (e) { console.error('ocean coffre', e); } self.sync(); self.sauver(); }
    });
  };
  P.build = function () {
    var self = this; this.built = true;
    OC.modules.forEach(function (m) { if (m.init) try { m.init(self); } catch (e) { m.panne = true; console.error('ocean init ' + m.id, e); } });
    this.sync();
  };

  // =====================================================================================
  //  6. LES BATEAUX : O.bateau({ kind, nom, modele: Group (l'avant vers -z), x, z, yaw, vitesse, accel, virage, recul, tirant,
  //       long, large, enterR, siege: {x,y,z}, cam: {d, h}, boutons: [tir, saut, bas, alt], moteur: bool, armure, etanche,
  //       update: function (b, dt, input, conduit, O) {}, entre: function (b, O) {}, sort: function (b, O) {} })
  //     Un bateau flotte à la surface, ne monte pas sur le sable, et le jeu le traite comme ses autres véhicules ([E] pour monter).
  // =====================================================================================
  function Bateau(O, d) {
    var K = O.K; this.O = O; this.game = O.game; this.d = d; this.kind = d.kind || 'bateau'; this.name = d.nom || 'le bateau'; this.marin = true; this.etanche = !!d.etanche;
    this.enterR = d.enterR || 4.5; this.exitOff = d.exitOff || (d.large || 2) / 2 + 1.2; this.radius = d.rayon || (d.long || 5) / 2; this.heavy = true; this.armorMul = d.armure || 1;
    this.spawn = { x: d.x, y: REG.MER, z: d.z, yaw: d.yaw || 0 }; this.pos = new K.V3(d.x, REG.MER + (d.flotte || 0), d.z); this.yaw = d.yaw || 0; this.vel = new K.V3(); this.yawRate = 0; this.camYaw = 0; this.aimPitch = -.12; this.bob = Math.random() * 9; this.roll = 0; this.tilt = 0;
    this.model = d.modele; this.model.rotation.order = 'YXZ'; O.game.scene.add(this.model); this.camPos = new K.V3(); this.camDir = new K.V3(0, 0, -1); this.mem = {};
    if (d.siege) K.sieges[this.kind] = d.siege; else if (!K.sieges[this.kind]) K.sieges[this.kind] = { hide: true };
    K.boutons[this.kind] = d.boutons || [null, null, null, null];
    var L = (d.long || 5) / 2, l = (d.large || 2) / 2; this.coque = d.coque || [[0, -L], [0, L], [l, -L * .5], [-l, -L * .5], [l, L * .6], [-l, L * .6]];
    this.place();
  }
  var B = Bateau.prototype;
  Object.defineProperty(B, 'speed', { get: function () { return hyp(this.vel.x, this.vel.z); } });
  B.place = function () { this.model.position.copy(this.pos); this.model.rotation.set(this.tilt, this.yaw, this.roll, 'YXZ'); };
  B.reset = function () { var s = this.spawn; this.pos.set(s.x, REG.MER + (this.d.flotte || 0), s.z); this.yaw = s.yaw; this.vel.set(0, 0, 0); this.yawRate = 0; this._snap = true; this.place(); };
  B.va = function (x, z, yaw) { this.pos.x = x; this.pos.z = z; if (yaw != null) this.yaw = yaw; this.vel.set(0, 0, 0); this._snap = true; this.place(); };
  // peut-on flotter ici ? (assez d'eau sous la coque, pas de bloc devant)
  B.libre = function (x, z) {
    var W = this.game.world, c = cos(this.yaw), s = sin(this.yaw), ti = this.d.tirant == null ? 1 : this.d.tirant, Q = this.coque;
    for (var i = 0; i < Q.length; i++) { var lx = Q[i][0], lz = Q[i][1], px = x + c * lx + s * lz, pz = z - s * lx + c * lz; if (!OC.eau(px, REG.MER - .3, pz) || W.solid(px, REG.MER - ti, pz) || W.solid(px, REG.MER + .7, pz)) return false; }
    return true;
  };
  B.update = function (dt, inp, conduit) {
    var g = this.game, d = this.d, K = this.O.K, I = this.O.I, av = 0, tr = 0;
    if (conduit && I.mode === 'playing') {
      av = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') ? 1 : 0); tr = (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0) - (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0);
      if (inp.stick && (inp.stick.x || inp.stick.y)) { av = -inp.stick.y; tr = -inp.stick.x; }
      var M = K.reglages.sensitivity * (inp.locked ? 1 : 1.2); this.camYaw -= inp.mouse.dx * M; this.aimPitch = max(-.9, min(.5, this.aimPitch - inp.mouse.dy * M));
      if (abs(inp.mouse.dx) < .5 && abs(av) > .1 && !d.camLibre) this.camYaw *= Math.exp(-dt * .8);
    }
    var vmax = (d.vitesse || 10) * (this.boost || 1), sens = this.speed > .5 || av ? 1 : 0;
    this.yawRate += (tr * (d.virage || 1.5) * sens * (.45 + .55 * min(1, this.speed / (vmax * .5 || 1))) - this.yawRate) * min(1, dt * 3.5); this.yaw += this.yawRate * dt; this.camYaw -= conduit ? 0 : 0;
    var fx = -sin(this.yaw), fz = -cos(this.yaw), vf = this.vel.x * fx + this.vel.z * fz, cible = av > 0 ? vmax * av : av < 0 ? -(d.recul || vmax * .3) : 0, acc = av ? (d.accel || 6) : (d.frein || 2.2);
    vf += Math.sign(cible - vf) * min(abs(cible - vf), acc * dt);
    var lx = (this.vel.x - fx * (this.vel.x * fx + this.vel.z * fz)) * Math.exp(-3 * dt), lz = (this.vel.z - fz * (this.vel.x * fx + this.vel.z * fz)) * Math.exp(-3 * dt);
    this.vel.x = fx * vf + lx; this.vel.z = fz * vf + lz;
    var p = this.pos, nx = p.x + this.vel.x * dt, nz = p.z + this.vel.z * dt;
    if (this.speed > .01) {
      if (this.libre(nx, nz)) { p.x = nx; p.z = nz; }
      else if (this.libre(nx, p.z)) { p.x = nx; this.vel.z *= -.2; this.choc(); }
      else if (this.libre(p.x, nz)) { p.z = nz; this.vel.x *= -.2; this.choc(); }
      else { this.vel.x *= -.3; this.vel.z *= -.3; this.choc(); }
    }
    this.bob += dt; p.y = REG.MER + (d.flotte || 0);
    var cibleTilt = (vf / (vmax || 1)) * (d.cabre || 0), cibleRoll = -this.yawRate * (d.gite == null ? .12 : d.gite);
    this.tilt += (cibleTilt - this.tilt) * min(1, dt * 3); this.roll += (cibleRoll - this.roll) * min(1, dt * 3);
    this.model.position.set(p.x, p.y + sin(this.bob * 1.6) * (d.houle == null ? .07 : d.houle), p.z); this.model.rotation.set(this.tilt + sin(this.bob * 1.1) * .012, this.yaw, this.roll + sin(this.bob * 1.3) * .025, 'YXZ');
    if (conduit && d.moteur && g.audio.setEngine) g.audio.setEngine('car', .12 + min(.4, abs(vf) / (vmax || 1) * .4));
    if (abs(vf) > 2.5 && !(window.MCSillage && MCSillage.pret) && g.effects.puff && Math.random() < dt * 14 && this.model.visible) { var L = (d.long || 5) / 2; g.effects.puff(new K.V3(p.x - fx * L + (Math.random() - .5), REG.MER + .1, p.z - fz * L + (Math.random() - .5)), { n: 1, color: 0xffffff, size: .35, grow: .9, life: .9, rise: .1, spread: .4, alpha: .6 }); }
    if (d.update) d.update(this, dt, inp, conduit, this.O);
    if (conduit && !this.dedans) { this.dedans = true; this.camYaw = 0; if (d.entre) d.entre(this, this.O); } else if (!conduit && this.dedans) { this.dedans = false; if (d.sort) d.sort(this, this.O); }
  };
  B.choc = function () { var I = this.O.I; if (I.time < (this.chocT || 0) || this.speed < 1.5) return; this.chocT = I.time + .6; if (this.game.player.vehicle === this) { this.game.effects.addShake(.15); this.game.audio.play('hit'); } };
  B.fwd = function (o) { return (o || new this.O.K.V3()).set(-sin(this.yaw), 0, -cos(this.yaw)); };
  B.aimDir = function (o) { o = o || new this.O.K.V3(); return this.camDir.lengthSq() > .5 ? o.copy(this.camDir) : this.fwd(o); };
  B.camera = function (cam, dt) {
    var K = this.O.K, d = this.d, c = d.cam || {}, dist = c.d || max(7, (d.long || 5) * 1.5), a = this.yaw + this.camYaw, pch = this.aimPitch, mp = this.model.position;
    var dir = (this._v1 || (this._v1 = new K.V3())).set(-sin(a) * cos(pch), sin(pch), -cos(a) * cos(pch)), cible = (this._v2 || (this._v2 = new K.V3())).set(mp.x, mp.y + (c.h || 2.2), mp.z);
    var pos = (this._v3 || (this._v3 = new K.V3())).copy(cible).addScaledVector(dir, -dist); pos.y += 1.2 - pch * 2.5; if (pos.y < REG.MER + .5) pos.y = REG.MER + .5;
    if (!this._camInit || this._camD == null) { cam.position.copy(pos); this._camInit = true; this._camD = 1; }
    cam.position.lerp(pos, min(1, dt * 7)); var ec = cam.position.distanceTo(pos), em = 2.5 + dist * .25; if (ec > em) cam.position.lerp(pos, 1 - em / ec); cam.up.set(0, 1, 0); cam.fov += (72 + this.speed * .35 - cam.fov) * min(1, dt * 3); cam.updateProjectionMatrix();
    var vise = (this._v4 || (this._v4 = new K.V3())).copy(cible).addScaledVector(dir, 22); cam.lookAt(vise); this.camPos.copy(cam.position); this.camDir.copy(vise).sub(cam.position).normalize();
  };
  P.bateau = function (d) { var b = new Bateau(this, d); this.game.vehicles.list.push(b); this.bateaux.push(b); return b; };
  OC.Bateau = Bateau;

  // =====================================================================================
  //  7. LES PETITS PERSONNAGES EN BLOCS (devant = -z), même fabrication que dans le Grand Monde
  //     look : { peau, haut, bas, cheveux, chaussures, taille, barbe, moustache, chauve, chignon, couettes, lunettes, foulard,
  //              salopette, rayures, chapeau: 'pirate'|'bandana'|'marin'|'couronne'|'turban'|'paille'|'casque'|'plongee', couleurChapeau,
  //              cacheOeil, sirene: couleur de la queue (remplace les jambes), crochet, jambeBois }
  // =====================================================================================
  function yeux(x, y, z, iris) { var o = []; [-x, x].forEach(function (k) { o.push([.15, .17, .03, k, y, z, 0xffffff], [.09, .12, .03, k, y - .01, z - .015, iris], [.05, .07, .03, k, y - .01, z - .03, 0x14101c]); }); return o; }
  OC.perso = function (K, o) {
    var g = new K.Group(), r = new K.Group(), L = K.Ln, e = o.taille || 1; r.scale.setScalar(e); g.add(r);
    var peau = o.peau || 0xf2c79a, haut = o.haut || 0x3a7ac8, basC = o.bas || 0x3a4660, ch = o.cheveux || 0x5a3a22, lL, lR, queue = null;
    if (o.sirene) { queue = L(r, [[.5, .4, .36, 0, -.1, 0, o.sirene], [.4, .34, .3, 0, -.42, .06, o.sirene], [.28, .26, .24, 0, -.68, .16, o.sirene], [.7, .1, .3, 0, -.86, .3, o.nageoire || 0x7fe0ff]], 0, .9, 0); lL = lR = null; }
    else { var jambe = function (x, bois) { return L(r, bois ? [[.12, .56, .12, 0, -.28, 0, 0x8a5c32]] : [[.24, .5, .26, 0, -.25, 0, basC], [.26, .12, .34, 0, -.5, -.04, o.chaussures || 0x2a2230]], x, .56, 0); }; lL = jambe(-.16, false); lR = jambe(.16, !!o.jambeBois); }
    var corps = [[.7, .68, .42, 0, .9, 0, haut]];
    if (o.salopette) corps.push([.5, .4, .04, 0, .84, -.22, o.salopette], [.1, .3, .04, -.2, 1.1, -.22, o.salopette], [.1, .3, .04, .2, 1.1, -.22, o.salopette]);
    if (o.foulard) corps.push([.5, .12, .46, 0, 1.2, 0, o.foulard], [.14, .2, .04, 0, 1.08, -.23, o.foulard]);
    if (o.rayures) corps.push([.72, .1, .44, 0, 1.08, 0, o.rayures], [.72, .1, .44, 0, .88, 0, o.rayures], [.72, .1, .44, 0, .68, 0, o.rayures]);
    if (o.ceinture) corps.push([.74, .1, .46, 0, .62, 0, o.ceinture], [.14, .12, .04, 0, .62, -.24, 0xffd34d]);
    var body = L(r, corps);
    var bras = function (x, crochet) { return L(r, [[.2, .46, .24, 0, -.2, 0, haut], crochet ? [.08, .2, .08, 0, -.5, 0, 0xc8ccd4] : [.18, .16, .2, 0, -.5, 0, peau]], x, 1.2, 0); }, aL = bras(-.46, false), aR = bras(.46, !!o.crochet);
    var t = [[.56, .52, .5, 0, .28, 0, peau], [.1, .08, .06, 0, .2, -.27, o.nez || 0xe0a07a]].concat(yeux(.14, .34, -.255, o.iris || 0x3a6ab0));
    if (o.cacheOeil) t.push([.2, .18, .04, .14, .34, -.275, 0x14101c], [.6, .05, .52, 0, .44, 0, 0x14101c]);
    if (o.barbe) t.push([.5, .24, .1, 0, .08, -.26, o.barbe], [.58, .2, .3, 0, .1, -.06, o.barbe]);
    if (o.moustache) t.push([.3, .07, .05, 0, .14, -.28, o.moustache]);
    if (o.chignon) t.push([.6, .2, .54, 0, .52, .02, ch], [.26, .24, .26, 0, .62, .2, ch]); else if (o.cheveuxLongs) t.push([.6, .16, .54, 0, .54, .02, ch], [.62, .7, .16, 0, .2, .24, ch], [.12, .5, .4, -.3, .26, .06, ch], [.12, .5, .4, .3, .26, .06, ch]); else if (!o.chauve) t.push([.6, .16, .54, 0, .54, .02, ch], [.6, .34, .14, 0, .36, .22, ch]);
    if (o.couettes) t.push([.14, .3, .14, -.36, .3, .1, ch], [.14, .3, .14, .36, .3, .1, ch]);
    var c = o.chapeau, cc = o.couleurChapeau;
    if (c === 'pirate') t.push([.9, .08, .7, 0, .6, 0, cc || 0x1a1a22], [.6, .26, .5, 0, .74, 0, cc || 0x1a1a22], [.2, .16, .04, 0, .74, -.26, 0xf4f4f4], [.92, .05, .1, 0, .66, -.34, 0xffd34d]);
    else if (c === 'bandana') t.push([.6, .16, .54, 0, .52, .02, cc || 0xd23b3b], [.16, .12, .2, .2, .46, .34, cc || 0xd23b3b]);
    else if (c === 'marin') t.push([.62, .14, .56, 0, .58, .02, 0xffffff], [.66, .06, .3, 0, .52, -.2, 0x1c2a44], [.14, .14, .14, 0, .7, .02, cc || 0xd23b3b]);
    else if (c === 'couronne') t.push([.6, .12, .54, 0, .58, .02, 0xffd34d], [.12, .16, .1, -.2, .7, -.2, 0xffd34d], [.12, .2, .1, 0, .72, -.2, 0xffd34d], [.12, .16, .1, .2, .7, -.2, 0xffd34d], [.08, .08, .04, 0, .58, -.28, cc || 0x7fe0ff]);
    else if (c === 'turban') t.push([.68, .26, .62, 0, .6, .02, cc || 0xf4f0e0], [.5, .14, .46, 0, .78, .02, cc || 0xf4f0e0], [.12, .12, .06, 0, .64, -.3, 0x2aa7c9]);
    else if (c === 'paille') t.push([1.02, .06, 1, 0, .58, 0, 0xe8c85a], [.56, .2, .52, 0, .7, 0, 0xe8c85a], [.58, .06, .54, 0, .64, 0, cc || 0xd23b3b]);
    else if (c === 'casque') t.push([.64, .36, .6, 0, .52, .02, cc || 0xd23b3b], [.64, .1, .1, 0, .42, -.3, 0x222630]);
    else if (c === 'plongee') t.push([.72, .66, .66, 0, .3, 0, cc || 0xd9a521], [.4, .34, .06, 0, .32, -.34, 0x9fe8ff], [.16, .16, .16, 0, .7, 0, cc || 0xd9a521]);
    if (o.lunettes) t.push([.2, .16, .03, -.14, .34, -.275, 0x222630], [.2, .16, .03, .14, .34, -.275, 0x222630], [.1, .04, .03, 0, .36, -.275, 0x222630]);
    var head = L(r, t, 0, 1.28, 0);
    g.userData = { root: r, body: body, head: head, armL: aL, armR: aR, legL: lL, legR: lR, queue: queue, height: 1.9 * e };
    return g;
  };
  OC.animer = function (m, t, marche, parle, nage) {
    var u = m.userData; if (!u || !u.root) return; var w = sin(t * 11);
    if (u.legL && u.legR) { u.legL.rotation.x = marche ? w * .8 : nage ? sin(t * 4) * .4 : 0; u.legR.rotation.x = marche ? -w * .8 : nage ? -sin(t * 4) * .4 : 0; }
    if (u.queue) u.queue.rotation.x = sin(t * 3) * .25;
    if (u.armL && u.armR) { u.armL.rotation.x = marche ? -w * .7 : 0; u.armR.rotation.x = marche ? w * .7 : 0; u.armL.rotation.z = parle ? -.7 - sin(t * 10) * .45 : -.1 - sin(t * 2) * .05; u.armR.rotation.z = .1 + sin(t * 2) * .05; }
    if (u.head) u.head.rotation.z = sin(t * 1.7) * .06;
    u.root.position.y = marche ? abs(w) * .07 : nage ? sin(t * 1.6) * .12 : abs(sin(t * 2)) * .025;
  };

  // enregistrer un module de contenu : { id, etat: function () { return {...} }, init: function (O) {}, update: function (dt, O) {}, sync: function (O) {} }
  // m.s = son état, gardé dans la sauvegarde. O = le jeu de l'océan (tous les outils ci-dessus).
  OC.module = function (m) { OC.modules.push(m); if (OC.j) { m.s = m.etat ? m.etat() : {}; } return m; };
  OC.jeu = function (game, K) { try { var J = new Jeu(game, K); game.ocean = J; OC.j = J; return J; } catch (e) { console.error('ocean', e); return null; } };
})();
