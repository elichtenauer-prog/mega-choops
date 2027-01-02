/* MEGA CHOOPS - Le Grand Océan : LA ROUTE À TUNNELS, LES CÔTES ET LES ÎLES CACHÉES (ocean-cotes.js)
   - 5 tunnels sur le Grand Circuit (colline, glace, coquillage, arc-en-ciel, pont couvert) + 2 zones de saut,
   - le Tunnel sous la Mer : une route au sec dans un tube de verre, de la côte nord jusqu'au désert,
   - les plages (Marina, volley, parasols) et les falaises (escaliers, belvédère, Grand Plongeon, cascade, arche),
   - les 5 îles cachées, leurs surprises, et les 5 bouteilles à la mer qui les annoncent.
   RÈGLE D'OR : dans le monde d'origine on n'écrit que dans les cases vides ou naturelles (herbe, arbres...).
   Ne touche à aucun autre fichier : tout passe par MCOcean.lieu(), MCOcean.chantier() et MCOcean.module(). */
(function () {
  'use strict';
  var OC = window.MCOcean, GM = window.MCGrandMonde; if (!OC || !GM) return;
  var TAU = Math.PI * 2, PI = Math.PI, RAD = PI / 180, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round, bas = Math.floor, MER = OC.MER, U = OC.outils;
  var rc = GM.outils.rayonCircuit;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    SOL: 22,                                   // hauteur de la route (on roule à 23)
    // les tunnels du Grand Circuit : angles en degrés (0 = est, 90 = sud). Ils évitent les portes de la course et l'angle -140 (la ville)
    TUNNELS: [
      { id: 'colline', nom: 'TUNNEL DU GÉANT MOUSSU', ico: '🌲', a: 144.8, b: 155.2, coul: '#bdf29a' },
      { id: 'glace', nom: 'TUNNEL DE GLACE', ico: '❄️', a: -112.2, b: -103, coul: '#bff0ff' },
      { id: 'coquille', nom: 'GALERIE DES COQUILLAGES', ico: '🐚', a: -19.6, b: -10.8, coul: '#ffd0e0' },
      { id: 'arcenciel', nom: 'TUNNEL ARC-EN-CIEL', ico: '🌈', a: -173.4, b: -165, coul: '#ffe066' },
      { id: 'pont', nom: 'PONT COUVERT DES FLEURS', ico: '🌻', a: 85.2, b: 93.4, coul: '#ffe08a' }
    ],
    SAUTS: [{ id: 'plage', a: 27, b: 43 }, { id: 'dunes', a: -88, b: -72.5 }],   // les zones de saut : une piste à côté de la route, vers la mer
    SOUSMER: { x: -24, z: -342, x1: 176, x2: 216, fond: 8, demi: 4 },             // le Tunnel sous la Mer
    PIECES: { tunnels: 150, sousmer: 100, saut: 30, ballons: 80, plongeon: 150, ile: 40, coffre: 120, iles: 800 },
    VOIR: 130                                  // distance où l'on cache les décors
  };
  var SM = REG.SOUSMER;
  // les îles (décalées de quelques blocs pour tenir dans 4 morceaux de terrain chacune)
  var ILES = {
    ile1: { nom: "L'ÎLE AUX SINGES", ico: '🐒', x: 768, z: -384, r: 26, txt: 'Attention à ta casquette, ils sont malins !' },
    ile2: { nom: "L'ÎLE DE LA TORTUE", ico: '🐢', x: 800, z: 224, r: 24, txt: 'Mais... cette île respire ?!' },
    ile3: { nom: "L'ÎLE AUX LUCIOLES", ico: '✨', x: 256, z: 800, r: 27, txt: 'Ici, il fait toujours un peu nuit' },
    ile4: { nom: "L'ÎLE DU VOLCAN ENDORMI", ico: '🌋', x: -512, z: 672, r: 30, txt: 'Chut... il ronfle. Grimpe jusqu\'au cratère !' },
    ile5: { nom: "L'ÎLE DES STATUES", ico: '🗿', x: -800, z: -320, r: 25, txt: 'Tu as l\'impression que les pierres te regardent...' }
  }, NI = Object.keys(ILES);
  NI.forEach(function (k) { OC.lieu({ id: k, x: ILES[k].x, z: ILES[k].z }); });
  OC.lieu({ id: 'ile4', ile: { r: 30, h: 29 } });
  // le fond de la mer est aplati le long du tunnel de verre ; un trou d'eau profond sous le plongeoir
  [6, 40, 74].forEach(function (x, i) { OC.lieu({ id: 'sousmer' + i, nom: 'Le Tunnel sous la Mer', x: x, z: SM.z - 1, fond: SM.fond, plat: 17 }); });
  var PLX = 26, PLZ = -324; OC.lieu({ id: 'plongeon', nom: 'Le Grand Plongeon', x: PLX, z: PLZ, fond: 9, plat: 9 });
  OC.cotesREG = REG;

  // ---------- se repérer le long du Grand Circuit : d = distance au milieu de la route (+ = vers la mer), s = mètres le long de la route ----------
  var ABS = [0], PEN = []; (function () { for (var i = 0; i < 1440; i++) { var a = (i - 720) / 4, r = rc(a), r2 = rc(a + .25), ds = hyp(r * .25 * RAD, r2 - r); PEN[i] = r * .25 * RAD / ds; ABS[i + 1] = ABS[i] + ds; } })();
  function sDe(a) { var q = (a + 180) * 4, i = max(0, min(1439, bas(q))); return ABS[i] + (ABS[i + 1] - ABS[i]) * (q - i); }
  function dDe(a, x, z) { return (hyp(x, z) - rc(a)) * PEN[max(0, min(1439, bas((a + 180) * 4)))]; }
  function ang(x, z) { return Math.atan2(z, x) / RAD; }
  function P(a, d) { var R = rc(a) + d; return { x: cos(a * RAD) * R, z: sin(a * RAD) * R }; }
  // le cap d'un modèle posé à cet angle : son avant (-z) regarde la route depuis le côté mer (vers le centre du monde)
  function versCentre(a) { return Math.atan2(cos(a * RAD), sin(a * RAD)); }
  function versMer(a) { return versCentre(a) + PI; }
  // chaque case d'une portion de route : f(x, z, d, s, L)
  function portion(a0, a1, dmax, dmin, f) {
    var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, a, k; dmin = dmin == null ? -dmax : dmin;
    for (a = a0; a <= a1 + .01; a += .5) for (k = 0; k < 2; k++) { var q = P(min(a, a1), k ? dmax * 1.1 : dmin * 1.1); x0 = min(x0, q.x); x1 = max(x1, q.x); z0 = min(z0, q.z); z1 = max(z1, q.z); }
    var S0 = sDe(a0), L = sDe(a1) - S0;
    for (var z = bas(z0) - 2; z <= z1 + 2; z++) for (var x = bas(x0) - 2; x <= x1 + 2; x++) { var an = ang(x + .5, z + .5); if (an < a0 || an > a1) continue; var d = dDe(an, x + .5, z + .5); if (d > dmax || d < dmin) continue; f(x, z, d, sDe(an) - S0, L); }
    return L;
  }

  // ---------- le chemin du Tunnel sous la Mer : vers le nord, un virage, puis plein est jusqu'au désert ----------
  var CH = [], RV = 16, ZD = -266; (function () {
    var x = SM.x, z, t = 0, i, px = x, pz = ZD; function p(a, b) { t += hyp(a - px, b - pz); CH.push([a, b, t]); px = a; pz = b; }
    for (z = ZD; z > SM.z + RV; z -= 2) p(x, z); for (i = 0; i <= 12; i++) { var h = i / 12 * PI / 2; p(x + RV - cos(h) * RV, SM.z + RV - sin(h) * RV); } for (x = SM.x + RV + 2; x < SM.x2; x += 2) p(x, SM.z); p(SM.x2, SM.z);
  })();
  var TL = CH[CH.length - 1][2], T0 = 6, T1 = TL - (SM.x2 - SM.x1), PLAT = REG.SOL - SM.fond;
  function yRoute(t) { var a = REG.SOL - (t - T0) / 4, b = REG.SOL - (T1 - t) / 4; return max(SM.fond, min(REG.SOL, rond(max(a, b)))); }
  var pr = { t: 0, d: 0, c: 0 };
  function chemin(x, z) {   // le point du chemin le plus proche : pr.t (mètres), pr.d (distance), pr.c (côté)
    var b = 1e9; if (z > SM.z + RV) { if (x < SM.x + RV) { pr.t = ZD - z; pr.c = x - SM.x; pr.d = abs(pr.c); if (pr.t < 0) pr.d = 99; return pr; } }
    if (x > SM.x + RV) { pr.t = CH[0][2] + (ZD - SM.z - RV) + PI / 2 * RV + x - SM.x - RV; pr.c = z - SM.z; pr.d = abs(pr.c); if (pr.t > TL + .5) pr.d = 99; return pr; }
    var dx = x - SM.x - RV, dz = z - SM.z - RV, r = hyp(dx, dz), h = Math.atan2(-dz, -dx); pr.t = ZD - SM.z - RV + max(0, min(PI / 2, h)) * RV; pr.c = RV - r; pr.d = abs(pr.c); void b; return pr;
  }
  var POI = { verre: [], secs: [] };

  // =====================================================================================
  //  1. LES CHANTIERS
  // =====================================================================================
  var ms = OC.cotesMs = {};
  function chantier(nom, ordre, f) { OC.chantier(function (C) { var t0 = Date.now(); f(C, C.v); ms[nom] = Date.now() - t0; }, ordre); }
  // la hauteur et le type du terrain calculé, lus dans le morceau déjà préparé (bien plus rapide que OC.fond, qui refait le calcul)
  function colH(x, z) { return OC.interne.colonnes(x >> 5, z >> 5).h[(z & 31) * 32 + (x & 31)]; }
  function colT(x, z) { return OC.interne.colonnes(x >> 5, z >> 5).t[(z & 31) * 32 + (x & 31)]; }
  // les cases que l'on a le droit de changer dans le monde d'origine
  var NAT = null; function naturels(v) { NAT = new Uint8Array(256); NAT[0] = 1;[v.GRASS, v.DIRT, v.STONE, v.SAND, v.IRON, v.SNOW, v.ICE, v.GRAVEL, v.MOSS, v.LEAVES, v.WOOD, v.JLEAVES, v.BARK, v.TUFT, v.FLOWER_R, v.FLOWER_Y, v.FLOWER_B].forEach(function (b) { NAT[b] = 1; }); }
  function outil(C) {
    var v = C.v; naturels(v); var o = { refus: 0 };
    o.pose = function (x, y, z, id) { var b = C.get(x, y, z); if (b === id) return true; if (!NAT[b]) { o.refus++; return false; } C.set(x, y, z, id); return true; };
    // enlever un arbre en entier (tronc et feuillage) quand son tronc est dans la zone
    o.abattre = function (x, z) {
      for (var y = 23; y < 40; y++) { var b = C.get(x, y, z); if (b !== v.WOOD && b !== v.BARK) continue; var u = C.get(x, y + 1, z); if (u !== b && u !== v.LEAVES && u !== v.JLEAVES) continue;
        for (var dx = -3; dx <= 3; dx++) for (var dz = -3; dz <= 3; dz++) for (var dy = 0; dy <= 13; dy++) { var q = C.get(x + dx, y + dy, z + dz); if (q === v.LEAVES || q === v.JLEAVES || q === v.SNOW && dy > 3 || !dx && !dz && q === b) C.set(x + dx, y + dy, z + dz, 0); } return; }
    };
    o.arbre = function (x, y, z, h, tronc, feuille, r) { for (var i = 0; i < h; i++) C.set(x, y + i, z, tronc); for (var a = -r; a <= r; a++) for (var c = -r; c <= r; c++) for (var b = -1; b <= 2; b++) { if (a * a + c * c + b * b * 2 > r * r + .8) continue; if (!C.get(x + a, y + h + b, z + c)) C.set(x + a, y + h + b, z + c, feuille); } };
    return o;
  }

  // ---- 1a. les 5 tunnels du Grand Circuit ----
  chantier('tunnels', 20, function (C, v) {
    var o = outil(C), S = o.pose, SOL = REG.SOL, h2 = C.h2, rnd = C.hasard(515), arbres = [];
    REG.TUNNELS.forEach(function (T) {
      var id = T.id, large = id === 'colline' ? 17 : id === 'glace' ? 17 : 8, H0 = 30;
      portion(T.a - .7, T.b + .7, large + 1, null, function (x, z, d) { if (abs(d) > 5) o.abattre(x, z); });
      T.L = portion(T.a, T.b, large, null, function (x, z, d, s, L) {
        var ad = abs(d), y, bs = min(s, L - s), si = bas(s), n = h2(x, z), port = bs < 1.6, pil = si % 8, b, top;
        if (ad <= 5.6) {   // le passage : rien ne gêne, 6 ou 7 blocs de haut
          for (y = 23; y <= (ad > 4.6 ? 28 : 29); y++) if (C.get(x, y, z)) S(x, y, z, 0);
          if (ad > 4.6) S(x, 29, z, id === 'pont' ? v.WOOD : id === 'glace' ? v.ICE : id === 'coquille' ? v.MARBLE : id === 'arcenciel' ? v.OBSIDIAN : port ? v.BRICK : v.STONE);
          var lampe = ad < 1.1 && si % 6 === 3;
          b = lampe ? (id === 'pont' ? v.GOLDLAMP : v.LAMP) : id === 'pont' ? v.PLANKS : id === 'glace' ? (n < .5 ? v.ICEBRICK : v.ICE) : id === 'coquille' ? (si % 4 < 2 ? v.MARBLE : v.SAND) : id === 'arcenciel' ? v.OBSIDIAN : port ? v.BRICK : n < .3 ? v.MOSS : v.STONE;
          S(x, 30, z, b);
          if (id === 'glace' && ad > 2.4 && ad < 4.6 && n > .86 && !port) S(x, 29, z, v.ICE);                    // de petites stalactites
        } else if (ad <= 7.1) {   // les murs
          var ouvert = id === 'coquille' && d > 0 && pil > 1 && !port || id === 'pont' && pil !== 0 && !port;
          for (y = 23; y <= 30; y++) {
            b = id === 'colline' ? (port ? (y % 3 === 2 ? v.MARBLE : v.BRICK) : y === 25 && si % 6 === 0 ? v.LAMP : n < .25 ? v.MOSS : v.STONE)
              : id === 'glace' ? (port ? v.ICEBRICK : y === 24 && si % 7 === 2 ? v.CRYSTAL : (n + y * .13) % 1 < .3 ? v.ICEBRICK : v.ICE)
                : id === 'coquille' ? (port ? v.MARBLE : y === 26 && si % 8 === 0 ? v.GOLDLAMP : y < 25 ? v.SAND : v.MARBLE)
                  : id === 'arcenciel' ? v.OBSIDIAN
                    : (pil === 0 || port ? v.WOOD : y < 25 || y > 28 ? v.PLANKS : 0);
            if (ouvert && (id === 'coquille' ? y < (pil === 2 || pil === 7 ? 28 : 29) : y > 24 && y < 29)) b = 0;
            if (ouvert && id === 'coquille' && y === 23) b = v.MARBLE;                                        // un muret : on ne tombe pas à la plage par hasard
            if (b || C.get(x, y, z)) S(x, y, z, b);
          }
        }
        // l'habillage du dessus
        if (id === 'pont') { var f = 31 + bas((8 - ad) * .8); if (ad <= 8) { S(x, f, z, v.ROOF); S(x, f - 1 > 30 ? f - 1 : 30, z, ad > 7.1 ? v.ROOF : f - 1 > 30 ? v.ROOF : C.get(x, 30, z)); if (port && ad < 7) for (y = 31; y < f; y++) S(x, y, z, v.PLANKS); } }
        else if (id === 'coquille') { if (ad <= 7.6) { S(x, 31, z, si % 4 < 2 ? v.MARBLE : v.CARPET); if (ad < 4) S(x, 32, z, si % 4 < 2 ? v.CARPET : v.MARBLE); } }
        else if (id === 'arcenciel') { if (ad <= 7.1) { S(x, 31, z, h2(x, z) < .05 ? v.GOLDLAMP : v.OBSIDIAN); if (ad < 5) S(x, 32, z, h2(z, x) < .06 ? v.GOLDLAMP : v.OBSIDIAN); } }
        else {   // une vraie colline (roche, mousse, herbe) ou un glacier
          var dehors = d > 0, w = id === 'glace' && dehors ? 1 : max(0, 1 - Math.pow(max(0, ad - 5) / (large - 5), 1.7)), bo = U.lisse(bs / 5);
          top = rond(SOL + (id === 'glace' ? 11 : 12) * w * (ad < 7 ? 1 : bo) + U.bruit(x * .17, z * .17) * 1.6 * w * bo);
          if (ad <= 7.6 && top < 32) top = 32; if (ad > 7.6 && port) top = SOL;
          for (y = ad <= 7.1 ? 31 : 23; y <= top; y++) { var de = top - y; b = id === 'glace' ? (de === 0 ? v.SNOW : n < .4 ? v.ICE : v.STONE) : port && ad <= 7.6 ? v.BRICK : de === 0 ? (n < .2 ? v.MOSS : v.GRASS) : de === 1 ? v.DIRT : n < .2 ? v.MOSS : v.STONE; if (!C.get(x, y, z) || C.get(x, y, z) >= 100) S(x, y, z, b); }
          if (id === 'colline' && ad < 14 && bs > 4 && rnd() < .022) arbres.push([x, top + 1, z]);
          else if (id === 'colline' && n > .8 && bs > 3 && top > 24) { if (!C.get(x, top + 1, z)) S(x, top + 1, z, n > .95 ? v.FLOWER_Y : v.TUFT); }
        }
      });
    });
    var L2 = []; arbres.forEach(function (q) { for (var i = 0; i < L2.length; i++) if (hyp(L2[i][0] - q[0], L2[i][2] - q[2]) < 5) return; L2.push(q); o.arbre(q[0], q[1], q[2], 4 + bas(rnd() * 3), v.WOOD, v.LEAVES, 2); });
    // le ruisseau sous le pont couvert
    var pt = REG.TUNNELS[4], am = (pt.a + pt.b) / 2;
    [[-24, -7.2], [7.2, 26]].forEach(function (q) { portion(am - .6, am + .6, q[1], q[0], function (x, z, d, s, L) { var b = C.get(x, 22, z); if (!b || !NAT[b] || !C.get(x, 20, z) || C.get(x, 23, z) && C.get(x, 23, z) < 100) return; if (C.get(x, 23, z)) S(x, 23, z, 0); if (s < 1 || s > L - 1) { S(x, 22, z, v.GRAVEL); return; } S(x, 22, z, 0); S(x, 21, z, v.WATER); }); });
    ms.refusTunnels = o.refus;
  });

  // ---- 1b. les zones de saut ----
  chantier('sauts', 21, function (C, v) {
    var o = outil(C), S = o.pose;
    REG.SAUTS.forEach(function (Z) {
      portion(Z.a, Z.b, 15, 5, function (x, z) { o.abattre(x, z); });
      Z.L = portion(Z.a, Z.b, 13, 5.4, function (x, z, d, s, L) {
        var ext = 11.6 * U.lisse(min(s, L - s) / 10 + .25), y, h = 0; if (d > ext + 1) return;
        var u = abs(s - L / 2); if (u < 13.5 && d > 7 && d <= 11) h = min(4, bas((16.5 - u) / 3));          // une bosse : on décolle dans les deux sens
        var b0 = C.get(x, 22, z); if (b0 && !NAT[b0]) return;
        for (y = 23; y <= 32; y++) { if (y <= 22 + h) S(x, y, z, y === 22 + h ? (bas(s) % 3 ? v.CONCRETE : v.CARPET) : v.CONCRETE); else if (C.get(x, y, z)) S(x, y, z, 0); }
        S(x, 21, z, v.STONE); S(x, 22, z, d > ext ? v.CONCRETE : h ? v.CONCRETE : bas(s) % 6 === 0 && d > 7 && d < 11 && u < 28 ? v.GOLD : v.ROAD);
      });
    });
    ms.refusSauts = o.refus;
  });

  // ---- 1c. le Tunnel sous la Mer ----
  chantier('sousmer', 22, function (C, v) {
    var o = outil(C), S = C.set, x, y, z, W = SM.demi; POI.verre.length = 0;
    C.poser(SM.x - 12, SM.z - 8, SM.x + 14, -268); C.poser(-31, SM.z - 8, SM.x2 + 6, SM.z + 9);
    function cellule(x, z) {
      var q = chemin(x + .5, z + .5), t = q.t, d = q.d, yr = yRoute(t); if (d > W + 7 || t < 0) return; if (t < 2 && d > W + .6) return;
      var vieux = hyp(x, z) < 296, couvert = yr <= 15, mer = colT(x, z) === 1, n = C.h2(x, z), ti = bas(t), b;
      var pose = vieux ? o.pose : function (a, b1, c, i) { S(a, b1, c, i); };
      if (d <= W + .6) {
        pose(x, yr - 1, z, v.CONCRETE); pose(x, yr, z, d <= .55 ? (abs(z - SM.z) < 8 && x > SM.x + RV ? v.LINEX : v.LINE) : d > W - .4 ? (ti % 6 === 0 && couvert ? v.GOLDLAMP : v.CONCRETE) : v.ROAD);
        var h = couvert ? (d < 2.6 ? 7 : d < 3.6 ? 6 : 5) : 40;
        for (y = yr + 1; y <= min(38, yr + h); y++) { b = C.get(x, y, z); if (b) pose(x, y, z, 0); }
        if (couvert) for (y = yr + h + 1; y <= yr + 8; y++) mur(x, y, z, ti, mer, n, yr, pose, true);
      } else if (d <= W + 1.65 && yr < 22) { for (y = yr - 1; y <= (couvert ? yr + 6 : 23); y++) mur(x, y, z, ti, mer && couvert, n, yr, pose, false); if (!couvert) { if (ti % 7 === 0) pose(x, 24, z, v.LAMP); for (y = 24 + (ti % 7 === 0 ? 1 : 0); y < 38; y++) if (C.get(x, y, z)) pose(x, y, z, 0); } }
      else if (!couvert && !vieux) { var lim = 23 + bas(d - W - .6); for (y = lim; y < 36; y++) if (C.get(x, y, z)) S(x, y, z, 0); }   // le petit canyon dans les dunes et les rochers
    }
    function mur(x, y, z, ti, mer, n, yr, pose, toit) {
      var cote = ti % 14 < 1; if (mer && y < 22 && y > yr && !cote) { S(x, y, z, v.FURN); POI.verre.push(x, y, z); return; }
      pose(x, y, z, mer && cote ? (y === yr + 8 || y === yr + 4 ? v.GOLDLAMP : v.MARBLE) : toit && ti % 5 === 0 ? v.LAMP : n < .3 ? v.MOSS : v.STONE);
    }
    for (z = SM.z - 12; z <= ZD; z++) for (x = SM.x - 12; x <= SM.x + RV; x++) cellule(x, z);
    for (z = SM.z - 12; z <= SM.z + 12; z++) for (x = SM.x + RV + 1; x <= SM.x2; x++) cellule(x, z);
    // les portails : une arche de marbre et d'or
    [[36, 0], [T1 - 28, 1]].forEach(function (q) { for (var c = -W - 2; c <= W + 2; c++) for (var y = 15; y <= 25; y++) { if (abs(c) <= W && y < 23) continue; var px = q[1] ? rond(SM.x + RV + q[0] - (ZD - SM.z - RV) - PI / 2 * RV) : SM.x + c, pz = q[1] ? SM.z + c : ZD - q[0]; if (y === 25 && (c & 1)) continue; S(px, y, pz, y >= 23 ? (c === 0 ? v.GOLDLAMP : y === 24 ? v.GOLDBRICK : v.MARBLE) : v.MARBLE); } });
    // au sec : un petit volume par morceau de route
    var pas = [], t, p, i; function boite(i, j) { var a = CH[i], b = CH[j], ya = yRoute(a[2]), yb = yRoute(b[2]); if (min(ya, yb) > 15) return; var hz = b[0] - a[0], vz = a[1] - b[1], m = W + .6; C.sec(bas(min(a[0], b[0]) - (vz > hz * .3 ? m : 0)), min(ya, yb), bas(min(a[1], b[1]) - (hz > vz * .3 ? m : 0)), bas(max(a[0], b[0]) + (vz > hz * .3 ? m : 0)), max(ya, yb) + 7, bas(max(a[1], b[1]) + (hz > vz * .3 ? m : 0))); }
    for (i = 0; i < CH.length - 1;) { var j = i + 1; var y0 = yRoute(CH[i][2]); while (j < CH.length - 1 && (y0 === SM.fond && yRoute(CH[j][2]) === SM.fond && CH[i][1] === SM.z && CH[j][1] === SM.z || CH[j][2] - CH[i][2] < 5)) j++; boite(i, j); i = j; }
    void pas; void t; void p;
    // au raccord avec le Grand Circuit et avec la piste du désert
    for (z = -272; z <= ZD + 2; z++) for (x = SM.x - 4; x <= SM.x + 4; x++) { var b0 = C.get(x, 22, z); if (b0 === v.ROAD || b0 === v.LINE || b0 === v.LINEX) continue; if (b0 === v.CONCRETE || NAT[b0]) { if (hyp(x + .5, z + .5) > rc(-95) + 4.3) C.set(x, 22, z, v.ROAD); } }
    ms.refusSousmer = o.refus;
  });

  // ---- 1d. les falaises : escaliers taillés, belvédère, plongeoir, arche ----
  function bord(a) { for (var R = 280; R < 370; R += .5) { var x = cos(a * RAD) * R, z = sin(a * RAD) * R; if (OC.type(x, z) === 2) break; } var r0 = R; for (; R < 400; R += .5) if (OC.type(cos(a * RAD) * R, sin(a * RAD) * R) === 1) break; return [r0, R]; }
  var ESC = [-70, 124, 133], BEL = null;
  chantier('falaises', 23, function (C, v) {
    // un bout de mur d'un monde secret (1 bloc de large) dépassait d'un morceau encore dessiné : un grand poteau gris dans le ciel
    C.W.chunks.forEach(function (c) { if (!c.anc || c.etr || c.cy < 1 || hyp(c.cx * 32 + 16, c.cz * 32 + 16) < 360) return; for (var i = 0, n = 0; i < c.data.length && n < 41; i++) if (c.data[i]) n++; if (n && n < 41) c.etr = true; });
    var S = C.set, x, y, z, i;
    ESC.forEach(function (a) {
      var b = bord(a), ux = cos(a * RAD), uz = sin(a * RAD), li = b[1] - b[0], xm = ux * (b[0] + b[1]) / 2, zm = uz * (b[0] + b[1]) / 2; C.poser(xm - 8, zm - 8, xm + 8, zm + 8);
      for (z = bas(zm) - 16; z <= zm + 16; z++) for (x = bas(xm) - 16; x <= xm + 16; x++) {
        var px = x + .5, pz = z + .5, r = px * ux + pz * uz - b[0], q = -px * uz + pz * ux; if (abs(q) > 2.6 || r < -1 || r > li + 5) continue;
        var ht = 21 + max(0, min(7, bas(min(r + 1.6, li + 3 - r) * .7)));   // pente douce : même en diagonale, jamais plus d'un bloc à monter
        if (r > li + 2) ht = 21;
        if (hyp(px, pz) < b[0] - .5 && C.get(x, 22, z) && !NAT[C.get(x, 22, z)]) continue;
        if (abs(q) > 1.7) { if (C.get(x, ht, z) && bas(r) % 4 === 0) { for (y = ht + 1; y < 33; y++) S(x, y, z, 0); S(x, ht + 1, z, v.WOOD); if (bas(r) % 8 === 0) S(x, ht + 2, z, v.LAMP); } continue; }
        for (y = max(18, ht - 3); y <= ht; y++) S(x, y, z, r > li + .5 ? v.PLANKS : y === ht ? v.GRAVEL : v.STONE); for (y = ht + 1; y < 33; y++) if (C.get(x, y, z)) S(x, y, z, 0);
      }
    });
    // le belvédère et le plongeoir (falaise nord, plein nord du monde)
    var bx = 9, z0 = -290; C.poser(bx - 4, -322, PLX + 8, -292); while (C.type(bx, z0) !== 2 && z0 > -320) z0--; var ztop = z0 - 8, Y = 30;
    for (i = 0; i <= 8; i++) for (x = bx - 1; x <= bx + 1; x++) { for (y = 21; y <= 21 + i; y++) S(x, y, z0 + 1 - i, y === 21 + i ? v.PLANKS : v.STONE); for (y = 22 + i; y < 36; y++) S(x, y, z0 + 1 - i, 0); }
    var zq = ztop + 1; // la terrasse
    for (x = bx - 5; x <= PLX + 3; x++) for (z = zq - 5; z <= zq - (x < bx + 6 ? 0 : 1); z++) {
      var yy = Y + max(0, min(7, bas((x - bx - 5) / 2))); if (x > bx + 5 && (z < zq - 4 || z > zq - 2) && x < PLX - 2) { continue; }
      for (y = yy + 1; y < 44; y++) S(x, y, z, 0); S(x, yy, z, v.PLANKS); var coin = (x - bx + 20) % 6 === 0 && (z === zq - 5 || z === zq - 1 || z === zq - 4); if (coin) for (y = yy - 1; y > max(3, colH(x, z) - 1); y--) S(x, y, z, v.WOOD);
      if (x < bx + 6 && z === zq - 5 && true || x === bx - 5) { S(x, yy + 1, z, (x + z) & 1 ? v.WOOD : v.PLANKS); if ((x + z) % 5 === 0) S(x, yy + 2, z, v.LAMP); }
    }
    for (z = zq - 9; z <= zq - 5; z++) for (x = PLX - 1; x <= PLX + 1; x++) { S(x, Y + 7, z, z === zq - 9 ? v.CARPET : v.PLANKS); for (y = Y + 8; y < Y + 12; y++) S(x, y, z, 0); }
    C.poi.bel = BEL = { x: bx, y: Y + 1, z: zq - 3, px: PLX, py: Y + 8, pz: zq - 9, bas: z0 + 3 };
    // l'arche rocheuse, au sud-ouest : on peut passer dessous en barque
    var a = 138, bb = bord(a), ux = cos(a * RAD), uz = sin(a * RAD), LA = 26; C.poser(ux * (bb[1] - 4), uz * (bb[1] - 4), ux * (bb[1] + LA), uz * (bb[1] + LA));
    for (z = bas(uz * (bb[1] - 6)) - 6; z <= uz * (bb[1] + LA) + 6; z++) for (x = bas(ux * (bb[1] + LA)) - 6; x <= ux * (bb[1] - 6) + 6; x++) {
      var r = (x + .5) * ux + (z + .5) * uz - bb[1] + 5, q2 = abs(-(x + .5) * uz + (z + .5) * ux) + U.bruit(x * .3, z * .3) * .9; if (r < 0 || r > LA + 3 || q2 > 4.2) continue; var f = r / LA, ht2 = 25 + 7.5 * sin(PI * min(1, f)) + U.bruit(x * .4, z * .4), dessous = f > .84 ? 5 : f < .16 ? 21 : 21 + 7.5 * sin(PI * (f - .1) / .8) * .85; if (f > 1 && hyp(r - LA, q2) > 3.6) continue;
      for (y = max(4, rond(dessous)); y <= ht2 - q2 * .5; y++) if (!C.get(x, y, z)) S(x, y, z, y > ht2 - q2 * .5 - 1 ? v.GRASS : C.h2(x + y, z) < .2 ? v.MOSS : v.STONE);
    }
    C.poi.arche = { x: ux * (bb[1] + 10), z: uz * (bb[1] + 10) };
  });

  // ---- 1e. les 5 îles cachées ----
  // des palmiers sur l'Île du Crâne (elle était toute nue). Après le chantier des bateaux : on ne pose que sur l'herbe libre
  chantier('palmiersCrane', 34, function (C, v) {
    var L = OC.lieuDe('crane'), rnd = C.hasard(77), i, a, r, x, y, z, k, j, n = 0; if (!L) return;
    C.poser(L.x - 44, L.z - 44, L.x + 44, L.z + 44);
    for (i = 0; i < 40 && n < 13; i++) {
      a = i * 2.4; r = 17 + (i * 7) % 17; x = rond(L.x + cos(a) * r); z = rond(L.z + sin(a) * r); y = C.dessus(x, z); if (y < 23 || y > 32 || C.get(x, y - 1, z) !== v.GRASS) continue;
      var libre = true, h = 5 + bas(rnd() * 3); for (k = -3; k <= 3 && libre; k++) for (j = -3; j <= 3 && libre; j++) if (abs(C.dessus(x + k, z + j) - y) > 1) libre = false; if (!libre) continue;
      for (k = 0; k < h; k++) C.set(x, y + k, z, v.WOOD); y += h; C.set(x, y, z, v.JLEAVES); n++;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { C.set(x + d[0], y, z + d[1], v.JLEAVES); C.set(x + d[0] * 2, y, z + d[1] * 2, v.JLEAVES); C.set(x + d[0] * 3, y - 1, z + d[1] * 3, v.JLEAVES); C.set(x + d[0] + d[1], y, z + d[1] - d[0], v.JLEAVES); });
    }
  });
  chantier('iles', 24, function (C, v) {
    var o = outil(C), S = C.set, x, y, z, i, a, k, d, I, X, Z; function sol(x, z) { return colH(x, z); }
    NI.forEach(function (k) { C.poser(ILES[k].x - 32, ILES[k].z - 32, ILES[k].x + 31, ILES[k].z + 31); });
    // pas de cactus sur les îles : ici, ce sont des palmiers
    NI.forEach(function (k) { var I = ILES[k]; for (var z = I.z - 32; z < I.z + 32; z++) for (var x = I.x - 32; x < I.x + 32; x++) { var h = colH(x, z); if (h >= 22 && C.get(x, h, z) === v.JLEAVES) for (var y = h; y < h + 5; y++) if (C.get(x, y, z) === v.JLEAVES) S(x, y, z, 0); } });
    function palmier(x, z, h) { var y = sol(x, z); if (y < 22) return; for (var i = 0; i < h; i++) S(x, y + i, z, v.WOOD); y += h; S(x, y, z, v.JLEAVES); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) { S(x + d[0], y, z + d[1], v.JLEAVES); S(x + d[0] * 2, y, z + d[1] * 2, v.JLEAVES); S(x + d[0] * 3, y - 1, z + d[1] * 3, v.JLEAVES); S(x + d[0] + d[1], y, z + d[1] - d[0], v.JLEAVES); S(x + (d[0] + d[1]) * 2, y - 1, z + (d[1] - d[0]) * 2, v.JLEAVES); }); }
    function cercle(I, n, r, f, dep) { for (var i = 0; i < n; i++) { var a = (i + (dep || 0)) / n * TAU; f(rond(I.x + cos(a) * r), rond(I.z + sin(a) * r), i, a); } }
    // -- l'Île aux Singes : grands arbres, un petit temple, des passerelles
    I = ILES.ile1; X = I.x; Z = I.z; var h0 = sol(X, Z);
    cercle(I, 6, 14, function (x, z, i) { o.arbre(x, sol(x, z), z, 8 + i % 3, v.BARK, v.JLEAVES, 3); }); cercle(I, 9, 21, function (x, z, i) { palmier(x, z, 4 + i % 3); }, .4);
    for (i = 0; i < 4; i++) for (x = X - 5 + i; x <= X + 5 - i; x++) for (z = Z - 5 + i; z <= Z + 5 - i; z++) S(x, h0 + i, z, i === 3 ? v.GOLDBRICK : C.h2(x, z + i) < .35 ? v.MOSS : v.STONE);
    [[-5, -5], [5, -5], [-5, 5], [5, 5]].forEach(function (q) { for (y = h0 + 1; y < h0 + 5; y++) S(X + q[0], y, Z + q[1], v.STONE); S(X + q[0], h0 + 5, Z + q[1], v.GOLDLAMP); });
    I.y = h0; I.cy = h0 + 4;
    // -- l'Île de la Tortue : une carapace en écailles
    I = ILES.ile2; X = I.x; Z = I.z;
    for (z = Z - 24; z <= Z + 24; z++) for (x = X - 24; x <= X + 24; x++) { d = hyp(x - X, z - Z); if (d > 21) continue; y = sol(x, z) - 1; if (y < 22) continue; var px = x - X, pz = z - Z, m1 = 99, m2 = 99, mi = 0, r0 = rond(pz / 7); for (var r = r0 - 1; r <= r0 + 1; r++) for (var q0 = rond(px / 8) - 1; q0 <= rond(px / 8) + 1; q0++) { var cx = q0 * 8 + (r & 1 ? 4 : 0), dd = hyp(px - cx, pz - r * 7); if (dd < m1) { m2 = m1; m1 = dd; mi = q0 * 3 + r; } else if (dd < m2) m2 = dd; } S(x, y, z, m2 - m1 < 1.3 ? v.BARK : m1 < 1.5 ? v.GRASS : (mi & 1) ? v.MOSS : v.JLEAVES); if (C.get(x, y + 1, z) >= 100 && m2 - m1 < 1.3) S(x, y + 1, z, 0); }
    cercle(I, 5, 16, function (x, z, i) { palmier(x, z, 4 + i % 2); }, .25); I.y = sol(X, Z); I.cy = I.y;
    // -- l'Île aux Lucioles : une forêt sombre et des champignons géants qui brillent
    I = ILES.ile3; X = I.x; Z = I.z; cercle(I, 9, 18, function (x, z, i) { var y = sol(x, z); if (y > 22) o.arbre(x, y, z, 7 + i % 4, v.BARK, v.LEAVES, 3); }, .2);
    cercle(I, 6, 10, function (x, z, i) { var y = sol(x, z), h = 4 + i % 3 * 2, r = 2 + i % 2, c = [v.CRYSTAL, v.VOIDGEM, v.CARPET][i % 3]; for (var j = 0; j < h; j++) S(x, y + j, z, v.MARBLE); for (var a = -r; a <= r; a++) for (var b = -r; b <= r; b++) { var e = hyp(a, b); if (e > r + .4) continue; S(x + a, y + h + (e > r - .7 ? 0 : 1), z + b, c); if (e > r - .7) S(x + a, y + h - 1, z + b, c); else if (e < 1.2 && e) S(x + a, y + h, z + b, v.LAMP); } }, .5);
    for (z = Z - 4; z <= Z + 4; z++) for (x = X - 4; x <= X + 4; x++) { d = hyp(x - X, z - Z); y = sol(x, z); if (d < 4.4) { if (C.get(x, y, z) >= 100) S(x, y, z, 0); S(x, y - 1, z, d > 3.4 ? v.MOSS : d > 2 ? v.MARBLE : v.CRYSTAL); } } I.y = sol(X, Z); I.cy = I.y;
    // -- l'Île du Volcan Endormi : un cône, un cratère, un chemin en colimaçon jusqu'au fond
    I = ILES.ile4; X = I.x; Z = I.z; var F = 24, H = 41;
    for (z = Z - 22; z <= Z + 22; z++) for (x = X - 22; x <= X + 22; x++) {
      var ex = x + .5 - X, ez = z + .5 - Z; d = hyp(ex, ez); if (d > 21) continue; var n = C.h2(x, z), g = sol(x, z), an = (Math.atan2(ez, ex) / TAU + 1) % 1, top = d >= 8 ? min(H, 27 + (21 - d) * 1.08 + U.bruit(x * .25, z * .25)) : 0; top = rond(top);
      if (d >= 8) { for (y = g; y <= top; y++) S(x, y, z, n < .1 && y < top ? v.MAGMA : y === top && y > 35 ? v.OBSIDIAN : y === top && y < 30 ? v.GRASS : v.STONE); if (C.get(x, top + 1, z) >= 100) S(x, top + 1, z, 0); }
      else { for (y = F; y < 46; y++) S(x, y, z, 0); S(x, F - 1, z, d < 1.6 ? v.GOLDLAMP : d < 4.6 ? (n < .28 ? v.MAGMA : v.OBSIDIAN) : v.STONE); if (d >= 4.7) { var hs = rond(H - an * (H - F + 1)); for (y = F; y <= hs; y++) S(x, y, z, y === hs ? v.GRAVEL : (n + y * .37) % 1 < .12 ? v.MAGMA : v.STONE); if (d < 5.6 && hs > F + 1 && bas(an * 34) % 3 === 0) S(x, hs + 1, z, v.WOOD); } }
    }
    cercle(I, 7, 24.5, function (x, z, i) { palmier(x, z, 4 + i % 3); }, .3); I.y = F; I.cy = F; I.haut = H + 1;
    // -- l'Île des Statues : une place ronde, des dalles
    I = ILES.ile5; X = I.x; Z = I.z; for (z = Z - 17; z <= Z + 17; z++) for (x = X - 17; x <= X + 17; x++) { d = hyp(x + .5 - X, z + .5 - Z); y = sol(x, z); if (d < 5.4 || (abs(x + .5 - X) < 1.6 || abs(z + .5 - Z) < 1.6) && d < 14) { if (C.get(x, y, z) >= 100) S(x, y, z, 0); S(x, y - 1, z, d < 2.2 ? v.GOLDBRICK : C.h2(x, z) < .3 ? v.MOSS : v.CONCRETE); } }
    I.y = sol(X, Z); I.cy = I.y; I.tetes = []; for (k = 0; k < 4; k++) { a = k * PI / 2; x = rond(X + cos(a) * 12); z = rond(Z + sin(a) * 12); y = sol(x, z); I.tetes.push({ x: x + .5, y: y, z: z + .5, a: a }); for (var u = -1; u <= 1; u++) for (var w = -1; w <= 1; w++) for (i = 0; i < 5; i++) S(x + u, y + i, z + w, v.FURN); }
    cercle(I, 6, 19, function (x, z, i) { if (i % 2) palmier(x, z, 5); }, .5);
    C.poi.iles = ILES;
  });

  // =====================================================================================
  //  2. LES MODÈLES (des boîtes colorées fusionnées en un seul maillage)
  // =====================================================================================
  // ajoute des boîtes à une liste, déplacées en (x, y, z) et tournées de yaw
  function met(L, B, x, y, z, yaw) { var c = cos(yaw || 0), s = sin(yaw || 0); B.forEach(function (b) { L.push([b[0], b[1], b[2], x + b[3] * c + b[5] * s, y + b[4], z - b[3] * s + b[5] * c, b[6], b[7] || 0, (b[8] || 0) + (yaw || 0), b[9] || 0]); }); return L; }
  var VIF = [0xff5a5a, 0xffc93c, 0x3fb8ff, 0x5fd06a, 0xff8ad0, 0xff8a3c, 0x9a7bff];
  function mParasol(c) { var L = [[.12, 2.7, .12, 0, 1.35, 0, 0xf4f0e0]], i; for (i = 0; i < 8; i++) { var a = i * PI / 4; L.push([1.15, .1, 1.5, sin(a) * .95, 2.55, cos(a) * .95, i % 2 ? 0xffffff : c, .32, a, 0]); } L.push([.9, .12, .9, 0, 2.78, 0, c], [.16, .2, .16, 0, 2.92, 0, 0xffd34d]); return L; }
  function mServiette(c) { return [[1.05, .05, 2.1, 0, .03, 0, c], [1.06, .055, .22, 0, .031, -.6, 0xffffff], [1.06, .055, .22, 0, .031, .6, 0xffffff], [.6, .14, .34, 0, .1, -.86, 0xffffff]]; }
  function mBallon(c) { return [[.5, .34, .34, 0, .28, 0, c], [.34, .5, .34, 0, .28, 0, 0xffffff], [.34, .34, .5, 0, .28, 0, 0xffd34d]]; }
  function mSeau(c) { return [[.34, .36, .34, 0, .18, 0, c], [.38, .06, .38, 0, .36, 0, 0xffffff], [.08, .5, .08, .4, .14, .1, 0xffd34d, .2, 0, 1.3], [.2, .04, .26, .66, .04, .1, 0xffd34d]]; }
  function mChateau() { var S = 0xe9cd86, D = 0xd2b06a, L = [[2.6, .3, 2.6, 0, .15, 0, D], [1.5, .8, 1.5, 0, .6, 0, S], [.8, .7, .8, 0, 1.3, 0, S], [.34, .5, .06, 0, .5, -.76, 0x9a7a44], [.05, .7, .05, 0, 1.95, 0, 0x8a5c32], [.4, .24, .04, .22, 2.18, 0, 0xff5a5a]]; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { L.push([.62, 1.15, .62, q[0], .7, q[1], S], [.74, .2, .74, q[0], 1.32, q[1], D], [.4, .26, .4, q[0], 1.52, q[1], S]); }); [-.3, .3].forEach(function (x) { L.push([.2, .2, .2, x, 1.74, -.3, D], [.2, .2, .2, x, 1.74, .3, D], [.24, .3, .24, x * 1.9, 1.12, -.62, D]); }); return L; }
  function mBarque(c) { return [[1.5, .16, 3.6, 0, .24, 0, 0x7a4e28], [.14, .6, 3.6, -.78, .52, 0, c, 0, 0, .14], [.14, .6, 3.6, .78, .52, 0, c, 0, 0, -.14], [1.5, .6, .14, 0, .52, 1.8, c], [1, .6, .14, -.36, .56, -2.05, c, 0, .75, 0], [1, .6, .14, .36, .56, -2.05, c, 0, -.75, 0], [.16, .08, 3.7, -.84, .84, 0, 0xf4f0e0], [.16, .08, 3.7, .84, .84, 0, 0xf4f0e0], [1.4, .08, .4, 0, .62, .6, 0xb5814a], [1.4, .08, .4, 0, .62, -.6, 0xb5814a], [.08, .08, 3, .3, .8, .1, 0xd9b27a, .1, .35, 0], [.24, .06, .7, .8, .92, -1.3, 0xd9b27a, 0, .35, 0]]; }
  function mCabine(c) { var L = [[1.9, .16, 1.9, 0, .08, 0, 0xb5814a], [1.7, 2.2, 1.6, 0, 1.25, 0, 0xffffff], [.72, 1.7, .06, 0, 1.05, -.82, c], [.08, .08, .08, .24, 1.05, -.88, 0xffd34d], [1.35, .12, 2, -.5, 2.62, 0, c, 0, 0, .62], [1.35, .12, 2, .5, 2.62, 0, c, 0, 0, -.62], [1.1, .5, 1.5, 0, 2.5, 0, 0xffffff], [.3, .3, .05, 0, 2.45, -.84, 0xffd34d]]; [-.72, .72].forEach(function (x) { L.push([.2, 2.2, 1.64, x, 1.25, 0, c]); }); return L; }
  function mPalmier(h, pen) { var L = [], x = 0, y = 0, i, n = 7, a = pen; for (i = 0; i < n; i++) { var l = h / n; L.push([.42 - i * .03, l + .1, .42 - i * .03, x + sin(a) * l / 2, y + cos(a) * l / 2, 0, i % 2 ? 0xa8794a : 0x946638, 0, 0, -a]); x += sin(a) * l; y += cos(a) * l; a *= .82; } for (i = 0; i < 8; i++) { var b = i * PI / 4 + .2; L.push([.5, .09, 1.7, x + sin(b) * .85, y + .1, cos(b) * .85, i % 2 ? 0x3fa347 : 0x57bb50, .18, b, 0], [.36, .08, 1.3, x + sin(b) * 2.1, y - .32, cos(b) * 2.1, i % 2 ? 0x57bb50 : 0x3fa347, .62, b, 0]); } L.push([.3, .3, .3, x + .22, y - .2, .1, 0x7a4e28], [.3, .3, .3, x - .15, y - .22, -.2, 0x7a4e28]); return L; }
  function mPoste() { var L = [], i; [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]].forEach(function (q) { L.push([.22, 2.6, .22, q[0], 1.3, q[1], 0xffffff]); }); L.push([3.4, .16, 3.4, 0, 2.6, 0, 0xd9a066], [2.4, 1.9, 2.2, 0, 3.6, .4, 0xff5a4a], [1.7, .8, .06, 0, 3.8, -.72, 0x9fe8ff], [2.9, .2, 2.9, 0, 4.66, .3, 0xffffff], [2.3, .2, 2.3, 0, 4.84, .3, 0xff5a4a], [3.4, .1, .1, 0, 3.3, -1.65, 0xffffff], [.1, .7, .1, -1.65, 3, -1.65, 0xffffff], [.1, .7, .1, 1.65, 3, -1.65, 0xffffff], [.1, 2.4, .1, 1.5, 5.6, 1.4, 0xf4f0e0], [1, .6, .05, 1, 6.4, 1.4, 0xffd34d], [1, .3, .05, 1, 6.25, 1.4, 0xff5a4a], [.9, .9, .12, -1.36, 3.7, .4, 0xffffff, 0, PI / 2, 0]); for (i = 0; i < 8; i++) L.push([1, .1, .3, 0, .3 + i * .32, -3.6 + i * .28, 0xd9a066]); L.push([.1, .1, 3.6, .5, 1.5, -2.6, 0xffffff, -.86, 0, 0], [.1, .1, 3.6, -.5, 1.5, -2.6, 0xffffff, -.86, 0, 0]); return L; }
  function mVolley() { var L = [], i; L.push([.16, 2.7, .16, -4, 1.35, 0, 0xff8a3c], [.16, 2.7, .16, 4, 1.35, 0, 0xff8a3c], [8, .12, .04, 0, 2.55, 0, 0xffffff], [8, .08, .04, 0, 1.65, 0, 0xffffff]); for (i = -9; i <= 9; i++) L.push([.03, .9, .03, i * .42, 2.1, 0, 0xf4f4f4]); for (i = 0; i < 3; i++) L.push([8, .03, .03, 0, 1.87 + i * .23, 0, 0xf4f4f4]); [[0, -5, 8, .12], [0, 5, 8, .12], [-4, 0, .12, 10], [4, 0, .12, 10]].forEach(function (q) { L.push([q[2], .04, q[3], q[0], .03, q[1], 0x3fb8ff]); }); return L; }
  function mChevron(sens) { var L = [[.12, 1.3, .12, -.9, .65, 0, 0x8a929c], [.12, 1.3, .12, .9, .65, 0, 0x8a929c], [2.6, 1.3, .1, 0, 1.6, 0, 0xe23b3b]]; [-.8, 0, .8].forEach(function (x) { L.push([.62, .2, .14, x, 1.82, 0, 0xffffff, 0, 0, -.8 * sens], [.62, .2, .14, x, 1.4, 0, 0xffffff, 0, 0, .8 * sens]); }); return L; }
  function mGliss(l, rouge) { return [[l, .34, .1, 0, .72, 0, rouge ? 0xe23b3b : 0xf4f4f4], [l, .06, .14, 0, .72, .02, 0xb8c0ca], [.12, .8, .12, 0, .4, .1, 0x8a929c]]; }
  function mDrapeau(c, h) { return [[.1, h, .1, 0, h / 2, 0, 0xe8ecf0], [1.4, .8, .05, .74, h - .5, 0, c], [1.4, .26, .055, .74, h - .5, 0, 0xffffff], [.18, .18, .18, 0, h + .05, 0, 0xffd34d]]; }
  function mTribune() { var L = []; for (var r = 0; r < 4; r++) L.push([12, .5 + r * .6, 1.1, 0, (.5 + r * .6) / 2, r * 1.1, r % 2 ? 0x4a6ab0 : 0x3a5698], [12, .1, .5, 0, .55 + r * .6, r * 1.1 - .2, 0xffffff]); L.push([.18, 5.4, .18, -6, 2.7, 3.9, 0xe8ecf0], [.18, 5.4, .18, 6, 2.7, 3.9, 0xe8ecf0]); for (r = 0; r < 8; r++) L.push([1.55, .12, 5, -5.42 + r * 1.55, 5.5, 1.8, r % 2 ? 0xffffff : 0xff5a4a, -.1, 0, 0]); return L; }
  function mFoule(quoi, rnd) { var L = []; for (var r = 0; r < 4; r++) for (var i = 0; i < 9; i++) { if (rnd() < .18 || (i + r) % 2 !== quoi) { continue; } var x = -5.2 + i * 1.3, y = .6 + r * .6, z = r * 1.1, c = VIF[bas(rnd() * 7)], p = [0xf2c79a, 0xc98a5a, 0x8a5a3a][bas(rnd() * 3)]; L.push([.5, .6, .34, x, y + .4, z, c], [.42, .4, .4, x, y + .92, z, p], [.46, .14, .44, x, y + 1.14, z, [0x3a2a1a, 0xffd34d, 0xd23b3b][bas(rnd() * 3)]], [.05, .07, .02, x - .1, y + .95, z - .21, 0x14101c], [.05, .07, .02, x + .1, y + .95, z - .21, 0x14101c], [.12, .5, .12, x - .33, y + .82, z, p, 0, 0, .3], [.12, .5, .12, x + .33, y + .82, z, p, 0, 0, -.3]); } return L; }
  function mArche(c) { var L = [], i; for (i = 0; i < 7; i++) { L.push([1.3, 1.25, 1.3, -7.4, .6 + i * 1.2, 0, i % 2 ? 0xffffff : c], [1.3, 1.25, 1.3, 7.4, .6 + i * 1.2, 0, i % 2 ? 0xffffff : c]); } for (i = 0; i < 12; i++) L.push([1.36, 1.5, 1.2, -7.48 + i * 1.36, 8.9 + (i > 1 && i < 10 ? .25 : 0), 0, i % 2 ? c : 0xffffff]); return L; }
  function mCoquille() { var L = [], i; for (i = -4; i <= 4; i++) { var a = i * .33; L.push([1.5, 5.4, .8, sin(a) * 3, cos(a) * 3 - .4, 0, i % 2 ? 0xffb3cf : 0xffd9e6, 0, 0, -a], [.9, .9, .9, sin(a) * 5.9, cos(a) * 5.9 - .4, 0, 0xfff0f5, 0, 0, -a]); } L.push([3, 1, 1.1, 0, -.4, 0, 0xff8ab5]); return L; }
  function mPoisson(c, c2) { return [[.16, .42, .8, 0, 0, 0, c], [.18, .3, .3, 0, 0, -.42, c2], [.05, .44, .28, 0, 0, .52, c2], [.05, .2, .3, 0, .28, .05, c2], [.2, .1, .1, 0, .07, -.42, 0x14101c]]; }
  function mBaleine() { return [[3, 2.6, 6, 0, 0, 0, 0x3f6fa8], [2.6, 2.2, 2.6, 0, -.05, -4, 0x3f6fa8], [2.4, .8, 6.6, 0, -1.2, -1, 0xdbe9f4], [2, 1.6, 2.4, 0, .1, 4, 0x3f6fa8], [1.1, 1, 2, 0, .3, 5.8, 0x3f6fa8], [4, .3, 1.4, 0, .4, 7.1, 0x355f92], [.3, .5, .3, -1.36, .1, -4.2, 0x14101c], [.3, .5, .3, 1.36, .1, -4.2, 0x14101c], [.12, .16, .12, -1.5, .22, -4.3, 0xffffff], [.12, .16, .12, 1.5, .22, -4.3, 0xffffff], [2.4, .24, 1.3, -2.4, -.9, -1.4, 0x355f92, 0, .3, .3], [2.4, .24, 1.3, 2.4, -.9, -1.4, 0x355f92, 0, -.3, -.3], [1.6, .1, .1, 0, -.55, -5.35, 0x24456e]]; }
  function mCorail(rnd) { var L = [], c = VIF[bas(rnd() * 7)], n = 3 + bas(rnd() * 4), i; for (i = 0; i < n; i++) { var a = rnd() * TAU, h = .7 + rnd() * 1.8; L.push([.3, h, .3, cos(a) * .5, h / 2, sin(a) * .5, c, 0, a, (rnd() - .5) * .8], [.42, .3, .42, cos(a) * .6, h + .05, sin(a) * .6, 0xffffff & (c | 0x404040), 0, a, 0]); } return L; }
  function mSinge(casq) { var B = 0x8a5a34, F = 0xf0cfa2, L = [[.46, .5, .34, 0, .62, 0, B], [.3, .34, .04, 0, .6, -.18, F], [.18, .4, .2, -.14, .2, 0, B], [.18, .4, .2, .14, .2, 0, B], [.22, .1, .32, -.14, .05, -.06, F], [.22, .1, .32, .14, .05, -.06, F], [.52, .46, .44, 0, 1.12, 0, B], [.4, .28, .06, 0, 1.14, -.23, F], [.3, .18, .14, 0, .99, -.26, F], [.09, .12, .03, -.1, 1.18, -.27, 0x14101c], [.09, .12, .03, .1, 1.18, -.27, 0x14101c], [.16, .04, .03, 0, .96, -.34, 0x7a3a2a], [.12, .22, .1, -.32, 1.14, 0, F], [.12, .22, .1, .32, 1.14, 0, F], [.1, .1, .5, 0, .5, .36, B, .5, 0, 0], [.1, .5, .1, 0, .84, .56, B], [.1, .1, .26, 0, 1.06, .46, B]]; if (casq) L.push([.56, .2, .48, 0, 1.42, 0, 0xe23b3b], [.44, .06, .3, 0, 1.36, -.34, 0xe23b3b], [.18, .14, .03, 0, 1.43, -.25, 0xffffff]); return L; }
  function mBrasSinge() { return [[.14, .5, .14, -.32, .2, 0, 0x8a5a34], [.14, .5, .14, .32, .2, 0, 0x8a5a34], [.16, .14, .16, -.32, .48, 0, 0xf0cfa2], [.16, .14, .16, .32, .48, 0, 0xf0cfa2]]; }
  function mBanane() { return [[.14, .3, .14, 0, 0, 0, 0xffd92e], [.13, .24, .13, .06, .22, 0, 0xffd92e, 0, 0, -.5], [.13, .24, .13, .06, -.22, 0, 0xffd92e, 0, 0, .5], [.08, .08, .08, .14, .34, 0, 0x6a4a1a]]; }
  function mTete() {
    var G = 0x6aad52, C = 0xb8dc88, F = 0x4a8238, L = [[4.8, 3.4, 5, 0, .3, 0, G], [4, .8, 4.4, 0, 2.3, .2, G], [4.3, 1.1, 5.2, 0, -1.7, -.5, C], [4.2, 1.8, 1.6, 0, -.5, -3, G], [3.4, 1.2, .8, 0, -.5, -4, G], [4.3, .22, 1.8, 0, -1.2, -3.1, F], [3.5, .22, 1, 0, -1.2, -4.02, F], [3.6, .9, 2.8, 0, -1.8, -2.9, C], [3.2, 2.8, 6.4, 0, -1.2, 4.6, G], [2.6, .6, 6, 0, -2.6, 4.4, C], [.3, .3, .12, -.6, -.2, -4.42, F], [.3, .3, .12, .6, -.2, -4.42, F]];
    [-1, 1].forEach(function (k) { L.push([1.3, 1.7, .5, k * 1.65, 1.3, -2.55, 0xffffff], [.5, 1.7, 1.3, k * 2.3, 1.3, -2, 0xffffff], [.8, 1.1, .2, k * 1.55, 1.15, -2.8, 0x2a6aa0], [.5, .7, .1, k * 1.55, 1.15, -2.92, 0x14101c], [.24, .24, .08, k * 1.4, 1.45, -2.98, 0xffffff], [1.7, .34, .9, k * 1.75, 2.3, -2.5, F, 0, 0, k * -.16], [.9, .2, .3, k * 2.2, -.75, -3.3, 0xff9a9a]); });
    [[-1, 2.8, .4, 1.3], [1, 2.8, 1.2, 1.1], [.3, 2.8, -1, .9], [-1.2, .5, 5, 1], [1.1, .4, 6, 1.2]].forEach(function (q) { L.push([q[3], .3, q[3], q[0], q[1], q[2], F]); }); return L;
  }
  function mNageoire() { return [[10, .9, 4.4, 5, 0, 0, 0x5f9f4a], [4, .8, 3.2, 11, 0, .9, 0x5f9f4a], [1.6, 1, 1.6, 3, .1, -.6, 0x4a7a3a], [1.4, 1, 1.4, 6, .1, .8, 0x4a7a3a], [1.2, 1, 1.2, 9, .1, -.4, 0x4a7a3a]]; }
  function mCrabe() { return [[.8, .36, .6, 0, .34, 0, 0xff5a3c], [.5, .12, .4, 0, .56, 0, 0xff8a5a], [.08, .3, .08, -.18, .66, -.2, 0xff5a3c], [.08, .3, .08, .18, .66, -.2, 0xff5a3c], [.16, .16, .16, -.18, .86, -.2, 0xffffff], [.16, .16, .16, .18, .86, -.2, 0xffffff], [.08, .08, .04, -.18, .86, -.29, 0x14101c], [.08, .08, .04, .18, .86, -.29, 0x14101c], [.34, .3, .3, -.62, .5, -.4, 0xff5a3c], [.34, .3, .3, .62, .5, -.4, 0xff5a3c], [.1, .3, .1, -.5, .16, .16, 0xd9442a, 0, 0, .5], [.1, .3, .1, .5, .16, .16, 0xd9442a, 0, 0, -.5], [.1, .3, .1, -.5, .16, -.1, 0xd9442a, 0, 0, .5], [.1, .3, .1, .5, .16, -.1, 0xd9442a, 0, 0, -.5]]; }
  function mDragon() { var R = 0xff7a3c, J = 0xffd98a; return [[.6, .56, .7, 0, .56, 0, R], [.4, .44, .06, 0, .54, -.36, J], [.6, .5, .54, 0, 1.12, -.16, R], [.4, .22, .24, 0, 1.02, -.52, J], [.12, .16, .03, -.16, 1.24, -.44, 0x14101c], [.12, .16, .03, .16, 1.24, -.44, 0x14101c], [.05, .06, .02, -.14, 1.28, -.46, 0xffffff], [.05, .06, .02, .18, 1.28, -.46, 0xffffff], [.1, .24, .1, -.2, 1.46, 0, J, .3, 0, .2], [.1, .24, .1, .2, 1.46, 0, J, .3, 0, -.2], [.2, .3, .26, -.2, .16, 0, R], [.2, .3, .26, .2, .16, 0, R], [.26, .24, .5, 0, .4, .52, R, .2, 0, 0], [.18, .18, .4, 0, .4, .9, R, -.3, 0, 0], [.2, .2, .1, 0, .54, 1.12, J], [.1, .16, .16, 0, .9, .28, J], [.1, .16, .16, 0, .7, .4, J]]; }
  function mAiles() { return [[.9, .06, .5, -.6, 0, 0, 0xffb05a, 0, 0, -.5], [.9, .06, .5, .6, 0, 0, 0xffb05a, 0, 0, .5]]; }
  function mOeuf(c, c2) { return [[.8, .5, .8, 0, .3, 0, c], [1, .7, 1, 0, .75, 0, c], [.8, .5, .8, 0, 1.3, 0, c], [.5, .3, .5, 0, 1.65, 0, c], [.3, .3, .1, -.2, .9, -.48, c2], [.24, .24, .1, .25, .6, -.48, c2], [.3, .3, .1, .15, 1.2, -.38, c2], [.1, .3, .3, -.48, .7, .1, c2], [.1, .3, .3, .48, 1, -.1, c2]]; }
  function mStatue(t) { var G = [0x9aa0a0, 0x8a918c, 0xa39a8c][t % 3], D = 0x5f6662; return [[2.7, 4.6, 2.7, 0, 2.3, 0, G], [2.9, .8, 3, 0, 3.9, 0, G], [.8, 1.7, .8, 0, 2.7, -1.5, G], [1, .4, .7, 0, 1.95, -1.55, D], [.7, .4, .14, -.72, 3.2, -1.38, 0x23292a], [.7, .4, .14, .72, 3.2, -1.36, 0x23292a], [1.5, .3, .3, 0, 1.3, -1.38, D], [1.9, .5, .4, 0, .75, -1.4, G], [.3, 1.6, .9, -1.45, 2.7, 0, D], [.3, 1.6, .9, 1.45, 2.7, 0, D], [2.4, .5, 2.4, 0, 4.75, 0, t % 2 ? 0x7a9a5a : 0xa34a3a], [.7, .2, .6, -.7, 4.6, -1.05, 0x6f9a52], [.5, .8, .1, 1.1, 1.6, -1.38, 0x6f9a52]]; }

  // =====================================================================================
  //  3. LE JEU
  // =====================================================================================
  var M = { id: 'cotes', etat: function () { return { tun: {}, tours: 0, mer: 0, saut: 0, sautN: 0, ile: {}, cof: {}, bout: {}, sg: [], cr: [], lu: [], pi: [], oeuf: 0, st: [1, 2, 3, 2], bal: [], balq: 0, pl: 0, toutes: 0 }; } };
  var K, O, W, lum, decor = [], G = {}, v0;
  function ln(p, L, x, y, z, m) { return K.Ln(p, L, x || 0, y || 0, z || 0, m); }
  // un décor : caché de loin
  function pose(g, x, y, z, yaw, r) { g.position.set(x, y, z); g.rotation.y = yaw || 0; O.racine.add(g); var e = { g: g, x: x, z: z, r: r || REG.VOIR }; g.visible = false; decor.push(e); return e; }
  function modele(L, x, y, z, yaw, r) { var g = new K.Group(); ln(g, L); return pose(g, x, y, z, yaw, r); }
  function enseigne(txt, w, h, coul, fond) {
    var c = document.createElement('canvas'), t = 64; c.height = 96; c.width = rond(96 * w / h); var q = c.getContext('2d'); q.fillStyle = fond || '#1c2a44'; q.fillRect(0, 0, c.width, 96); q.strokeStyle = coul; q.lineWidth = 7; q.strokeRect(5, 5, c.width - 10, 86); q.fillStyle = coul; q.textAlign = 'center'; q.textBaseline = 'middle';
    do { q.font = '900 ' + t + 'px Lilita One, Arial Black, sans-serif'; t -= 3; } while (t > 16 && q.measureText(txt).width > c.width - 34); q.fillText(txt, c.width / 2, 51); var tx = new K.CanvasTex(c); tx.colorSpace = 'srgb';
    return new K.Mesh(new K.Plan(w, h), new K.Basic({ map: tx }));
  }
  function libreIci(x, z) { return W.solid(x, 22.5, z) && !W.solid(x, 23.5, z) && !W.solid(x, 24.5, z) && !W.solid(x, 26.5, z); }
  function reserve(a, d) { if (abs(a + 140) < 6 || abs(a + 95.2) < 2.6) return true; var i, t; for (i = 0; i < 4; i++) { var l = [-90, 0, 55, 180][i], e = abs(a - l); if (min(e, 360 - e) < (d > 0 ? 1.5 : 3)) return true; } for (i = 0; i < 5; i++) { t = REG.TUNNELS[i]; if (a > t.a - 1 && a < t.b + 1) return true; } for (i = 0; i < 2; i++) { t = REG.SAUTS[i]; if (d > 0 && a > t.a - 1 && a < t.b + 1) return true; } return false; }

  M.init = function (o) {
    O = o; K = O.K; W = O.W; v0 = O.v; lum = new K.Basic({ vertexColors: true }); var rnd = U.hasard(99);
    initRoute(rnd); initSousMer(rnd); initCotes(rnd); initIles(rnd); initBouteilles();
    var g = O.game, tp = g.targetPalette.bind(g); g.targetPalette = function () { var p = tp(); if (!M.pal || K.I.world !== 'iles') return p; try { return palette(p); } catch (e) { return p; } };
  };
  function palette(p) {
    var q = M.q, n = ['top', 'bottom', 'fog', 'sun', 'hs', 'hg'], k; if (!q) { q = M.q = {}; n.forEach(function (a) { q[a] = new K.Couleur(); }); } for (k in p) if (n.indexOf(k) < 0) q[k] = p[k];
    if (M.pal === 1) { q.top.set(0x1a6a9c); q.bottom.set(0x10507e); q.fog.set(0x155c8a); q.sun.set(0xfff0d0); q.hs.set(0xcdeaff); q.hg.set(0x4a6a80); q.near = 8; q.far = 84; q.sunI = .95; q.hi = 1.35; q.exp = 1.05; q.bloom = .85; q.elev = 80; q.stars = 0; }
    else { q.top.set(0x141246); q.bottom.set(0x5a3a86); q.fog.set(0x3a2c6a); q.sun.set(0xa8a0ff); q.hs.set(0x8a86e0); q.hg.set(0x2c2450); q.near = 18; q.far = 95; q.sunI = .4; q.hi = .85; q.exp = 1.05; q.bloom = .95; q.stars = 1; }
    O.palActive = true; return q;
  }

  // ---------- 3a. la route ----------
  function initRoute(rnd) {
    // les noms des tunnels, au-dessus des portails, et les arceaux
    REG.TUNNELS.forEach(function (T, i) {
      T.pt = P((T.a + T.b) / 2, 0);
      [[T.a, -1], [T.b, 1]].forEach(function (e, n) {
        var q = P(e[0], 0), g = new K.Group(), haut = T.id === 'pont' ? 31.4 : T.id === 'arcenciel' ? 31.7 : 31.6, m = enseigne(T.ico + ' ' + T.nom, 9.6, 1.5, T.coul, T.id === 'pont' ? '#5a3a1e' : '#1c2a44'); m.position.set(0, haut, .25); g.add(m);
        ln(g, [[10, .16, .2, 0, haut + .84, .1, 0xffd34d], [10, .16, .2, 0, haut - .84, .1, 0xffd34d]]);
        if (T.id === 'coquille') ln(g, mCoquille(), 0, 33.6, -.6);
        if (T.id === 'glace') { var L = []; for (var k = 0; k < 11; k++) L.push([.34, 1 + rnd() * 1.4, .34, -4.6 + k * .92, 29.9 - .5 + (k % 2) * -.12, .5, k % 2 ? 0xdff6ff : 0xa8e2ff, 0, .6, 0]); L = L.filter(function (b) { b[4] = 30.4 - b[1] / 2; return true; }); ln(g, L); }
        if (T.id === 'colline') { ln(g, [[1.5, 1.5, .5, -3.4, 34.6, 0, 0xffffff], [1.5, 1.5, .5, 3.4, 34.6, 0, 0xffffff], [.8, .9, .3, -3.2, 34.5, .24, 0x14101c], [.8, .9, .3, 3.2, 34.5, .24, 0x14101c], [2.2, .5, .5, -3.4, 35.7, .1, 0x4f8a3a, 0, 0, -.2], [2.2, .5, .5, 3.4, 35.7, .1, 0x4f8a3a, 0, 0, .2], [1.6, 1.3, 1, 0, 33.6, .1, 0x7aa85a]]); }   // le portail est la bouche d'un géant
        if (T.id === 'pont') ln(g, [[.3, 2.4, .3, -7.6, 24.2, .6, 0x8a5c32], [.3, 2.4, .3, 7.6, 24.2, .6, 0x8a5c32], [.9, .9, .2, -7.6, 26, .6, 0xffc928], [.5, .5, .3, -7.6, 26, .6, 0x5a3a1e], [.9, .9, .2, 7.6, 26, .6, 0xffc928], [.5, .5, .3, 7.6, 26, .6, 0x5a3a1e]]);
        pose(g, q.x + sin(versTangente(e[0], e[1])) * 1.35, 0, q.z + cos(versTangente(e[0], e[1])) * 1.35, versTangente(e[0], e[1]), 170);
      });
    });
    // le tunnel arc-en-ciel : des arceaux de lumière, en 3 groupes qui clignotent en cascade
    var T = REG.TUNNELS[3], AR = [0xff3b4a, 0xff8a2a, 0xffe03a, 0x4ae06a, 0x3ab8ff, 0x7a6aff, 0xff5ad0]; G.arcs = [];
    for (var k = 0; k < 3; k++) { var L = [], j = 0; for (var s = 1; s < T.L - 1; s += 1.6, j++) { if (j % 3 !== k) continue; var a = T.a + (T.b - T.a) * s / T.L, q = P(a, 0), c = AR[j % 7], yaw = versTangente(a, 1); met(L, [[.12, 6, .3, -5.5, 25.9, 0, c], [.12, 6, .3, 5.5, 25.9, 0, c], [9.4, .12, .3, 0, 29.92, 0, c], [1.5, .12, .3, -5, 29.35, 0, c, 0, 0, .7], [1.5, .12, .3, 5, 29.35, 0, c, 0, 0, -.7]], q.x - T.pt.x, 0, q.z - T.pt.z, yaw); } var g = new K.Group(), mt = new K.Basic({ vertexColors: true }); ln(g, L, 0, 0, 0, mt); pose(g, T.pt.x, 0, T.pt.z, 0, 150); G.arcs.push(mt); }
    // panneaux de virage et glissières dans les courbes, drapeaux partout ailleurs (un maillage par secteur de 15 degrés)
    for (var sec = -180; sec < 180; sec += 15) {
      var c0 = P(sec + 7.5, 0), B = [], n = 0;
      for (a = sec; a < sec + 15; a += 1) {
        var i = bas((a + 180) * 4), courbe = abs(rc(a + 3) - rc(a - 3)) > 5 || abs(rc(a + 4) + rc(a - 4) - 2 * rc(a)) > .7, dd = 6.9, p = P(a, dd); void i;
        if (reserve(a, 1) || !libreIci(p.x, p.z)) continue;
        if (courbe) { met(B, mGliss(rc(a) * RAD + .3, a & 1), p.x - c0.x, 23, p.z - c0.z, versCentre(a)); if (a % 5 === 0) { p = P(a, 8.2); if (libreIci(p.x, p.z)) met(B, mChevron(a % 10 ? 1 : 1), p.x - c0.x, 23, p.z - c0.z, versMer(a)); } n++; }
        else if (a % 3 === 0) { p = P(a, 7.6); if (libreIci(p.x, p.z)) { met(B, mDrapeau(VIF[abs(a / 3) % 7], 4.6), p.x - c0.x, 23, p.z - c0.z, versMer(a)); n++; } }
      }
      if (n) modele(B, c0.x, 0, c0.z, 0, 175);
    }
    // les tribunes, avec leur public qui saute
    G.foule = []; [[-29, 9], [71, 9], [116, 9.4], [-64, 10]].forEach(function (q) { var p, ok = false; for (var e = 0; e < 14 && !ok; e++) { var an = q[0] + (e & 1 ? -1 : 1) * Math.ceil(e / 2) * .8; ok = true; for (var u = -1.5; u <= 1.6 && ok; u += .3) for (var w = 0; w < 6; w += 1.4) { p = P(an + u, q[1] + w); if (!libreIci(p.x, p.z) || W.solid(p.x, 29, p.z)) { ok = false; break; } } if (ok) q[0] = an; } if (!ok) return; p = P(q[0], q[1]); var y = 23, yaw = versCentre(q[0]); modele(mTribune(), p.x, y, p.z, yaw); for (var k = 0; k < 2; k++) G.foule.push(modele(mFoule(k, rnd), p.x, y, p.z, yaw)); });
    // les arches gonflables
    [[-52, '💨 VIRAGE DE LA JUNGLE', 0x5fd06a], [122, '🌲 GRAND VIRAGE DES SAPINS', 0xff8a3c], [48, '🏁 PLEIN GAZ !', 0x3fb8ff]].forEach(function (q) { var p = P(q[0], 0), g = new K.Group(); ln(g, mArche(q[2])); [0, 1].forEach(function (k) { var m = enseigne(q[1], 11, 1.3, '#ffffff', '#1c2a44'); m.position.set(0, 9.1, k ? .64 : -.64); m.rotation.y = k ? 0 : PI; g.add(m); }); pose(g, p.x, 23, p.z, versTangente(q[0], 1), 190); });
    // les zones de saut : fanions, flèches, panneau
    REG.SAUTS.forEach(function (Z) {
      var am = (Z.a + Z.b) / 2, c = P(am, 9), B = [], s, a, p; for (s = 3; s < Z.L - 2; s += 5) { a = Z.a + (Z.b - Z.a) * s / Z.L; p = P(a, 13); met(B, mDrapeau(VIF[bas(s) % 7], 2.6), p.x - c.x, OC.type(p.x, p.z) === 2 ? 22 : 23, p.z - c.z, versMer(a)); }
      modele(B, c.x, 0, c.z, 0, 170);
      [[Z.a + .3, -1], [Z.b - .3, 1]].forEach(function (e) { var q = P(e[0], 9), g = new K.Group(), m = enseigne('🚀 ZONE DE SAUT : À FOND !', 7.4, 1.2, '#ffe066', '#a8322a'); m.position.set(0, 6.4, .12); g.add(m); ln(g, [[.3, 7, .3, -4, 3.5, 0, 0xf4f4f4], [.3, 7, .3, 4, 3.5, 0, 0xf4f4f4], [8.3, 1.5, .16, 0, 6.4, 0, 0xffd34d]]); pose(g, q.x, 23, q.z, versTangente(e[0], e[1]), 170); });
    });
    var tq = P(143.6, 8.6); G.taupin = O.pnj({ id: 'taupin', nom: 'Taupin le Creuseur', ico: '⛏️', col: '#8a5a1a', pitch: .8, look: { peau: 0xc99a6a, haut: 0xff8a2a, bas: 0x4a4a55, moustache: 0x3a2a1a, lunettes: 1, chapeau: 'casque', couleurChapeau: 0xffc93c }, x: tq.x, z: tq.z, y: O.sol(tq.x, tq.z, 40) || 23, yaw: versCentre(143.6), marque: function () { return M.s.tours ? null : '!'; },
      parler: function (n) { var s = M.s, k = nbTunnels(); if (s.tours) n.dire('Tu as roulé dans mes 6 tunnels ! Je suis fier comme une taupe en or.'); else n.dire(k ? 'Déjà ' + k + ' tunnels sur 6 ! Cherche les autres sur le Grand Circuit... et le dernier passe SOUS LA MER, près de la falaise du nord !' : "Salut ! C'est moi qui ai creusé les tunnels du Grand Circuit. Il y en a 5 sur la route, et un secret SOUS LA MER ! Roule dans les 6 et je te donne une belle prime.", 9); } });
  }
  function versTangente(a, sens) { var p = P(a - .2, 0), q = P(a + .2, 0); return Math.atan2((q.x - p.x) * sens, (q.z - p.z) * sens); }   // le côté +z du modèle regarde vers l'extérieur du tunnel
  function nbTunnels() { var n = M.s.mer ? 1 : 0; for (var k in M.s.tun) n++; return n; }
  function tunnelFait() { var s = M.s; if (nbTunnels() >= 6 && !s.tours) { s.tours = 1; O.bravo({ title: 'LES 6 TUNNELS !', text: '⛏️ Tu as traversé tous les tunnels de Taupin, même celui sous la mer !', color: '#ffc93c' }, REG.PIECES.tunnels, 'Les 6 tunnels'); O.medaille('cotes-tunnels', 'Roi des Tunnels', '🚇', 'Traverser les 6 tunnels'); } }

  // ---------- 3b. le Tunnel sous la Mer ----------
  function initSousMer(rnd) {
    var V = POI.verre, n = V.length / 3, Q = new Set(), i, f, pos = [], FU = v0.FURN, cle = function (x, y, z) { return ((x + 300) * 64 + y) * 1024 + (z + 600); };
    for (i = 0; i < n; i++) if (W.get(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]) === FU) Q.add(cle(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]));
    var D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    for (i = 0; i < n; i++) { var x = V[i * 3], y = V[i * 3 + 1], z = V[i * 3 + 2]; if (!Q.has(cle(x, y, z))) continue; for (f = 0; f < 6; f++) { var d = D[f]; if (Q.has(cle(x + d[0], y + d[1], z + d[2]))) continue; var id = W.get(x + d[0], y + d[1], z + d[2]); if (id > 0 && id < 100 && id !== FU) continue; var a = d[0] ? 0 : d[1] ? 1 : 2, u = (a + 1) % 3, w = (a + 2) % 3, c = [x, y, z], e = [0, 0, 0], h = [0, 0, 0]; if (d[a] > 0) c[a]++; e[u] = 1; h[w] = 1; pos.push(c[0], c[1], c[2], c[0] + e[0], c[1] + e[1], c[2] + e[2], c[0] + e[0] + h[0], c[1] + e[1] + h[1], c[2] + e[2] + h[2], c[0], c[1], c[2], c[0] + e[0] + h[0], c[1] + e[1] + h[1], c[2] + e[2] + h[2], c[0] + h[0], c[1] + h[1], c[2] + h[2]); } }
    var g = new K.Group(), geo = new K.Geo(); geo.setAttribute('position', new K.Attr(pos, 3)); geo.computeBoundingSphere(); var m = new K.Mesh(geo, new K.Basic({ color: 0x9fe6ff, transparent: true, opacity: .12, side: 2, depthWrite: false })); m.renderOrder = 1; g.add(m); G.mer = g; O.racine.add(g); g.visible = false;
    // les portails
    var tx = '🐠 TUNNEL SOUS LA MER'; [[SM.x, ZD - 35.4, 0, 25.6], [SM.x + RV + (T1 - 28) - (ZD - SM.z - RV) - PI / 2 * RV + 1.2, SM.z, PI / 2, 25.6]].forEach(function (q) { var g2 = new K.Group(), e = enseigne(tx, 9, 1.5, '#9ff0ff', '#0c3a60'); e.position.set(0, 1.2, .3); g2.add(e); ln(g2, [[9.4, 1.9, .3, 0, 1.2, 0, 0xffd34d], [.8, .8, .5, -5.4, .6, 0, 0xff8ad0], [.8, .8, .5, 5.4, .6, 0, 0xff8ad0]]); pose(g2, q[0], q[3], q[1], q[2], 170); });
    var b1 = P(-93.2, -7.4), g3 = new K.Group(), e3 = enseigne('🐠 TUNNEL SOUS LA MER →', 6.6, 1.3, '#9ff0ff', '#0c3a60'), e4 = enseigne('🏜️ LE GRAND DÉSERT', 6.6, 1, '#ffe08a', '#5a3a1e'); e3.position.set(0, 3.4, .1); e4.position.set(0, 2.1, .1); g3.add(e3); g3.add(e4); ln(g3, [[.24, 4.2, .24, -3, 2.1, 0, 0x8a5c32], [.24, 4.2, .24, 3, 2.1, 0, 0x8a5c32], [6.8, 2.6, .12, 0, 2.9, 0, 0x8a5c32]]); void b1; pose(g3, -14, 23, -271, .0, 150);
    var g5 = new K.Group(), e5 = enseigne('🐠 TUNNEL SOUS LA MER ←', 6.6, 1.3, '#9ff0ff', '#0c3a60'); e5.position.set(0, 3, .1); g5.add(e5); ln(g5, [[.24, 3.8, .24, -3, 1.9, 0, 0x8a5c32], [.24, 3.8, .24, 3, 1.9, 0, 0x8a5c32], [6.8, 1.5, .12, 0, 3, 0, 0x8a5c32]]); pose(g5, SM.x2 + 1, OC.fond(SM.x2 + 1, SM.z - 8), SM.z - 8, PI / 2, 150);
    // la vie dehors : coraux, bancs de poissons, une baleine
    var L = [], LB = []; for (i = 0; i < 46; i++) { x = -14 + rnd() * 128; z = SM.z + (i % 2 ? 1 : -1) * (7.5 + rnd() * 7); if (chemin(x, z).d < 7) continue; y = OC.fond(x, z); if (y > 14) continue; met(i % 4 ? L : LB, mCorail(rnd), x, y, z, 0); } ln(g, L); ln(g, LB, 0, 0, 0, lum);
    G.bancs = []; for (i = 0; i < 6; i++) { L = []; var c1 = VIF[i % 7], c2 = [0xffffff, 0x1c4a8a, 0xffe03a][i % 3]; for (f = 0; f < 11; f++) met(L, mPoisson(c1, c2), (rnd() - .5) * 2.6, (rnd() - .5) * 2.4, (rnd() - .5) * 5, 0); var b = new K.Group(); ln(b, L); g.add(b); G.bancs.push({ g: b, z: SM.z + (i % 2 ? 1 : -1) * (8 + i), y: 11 + i % 3 * 2.4, x: -10 + i * 22, v: (i % 3 ? 1 : -1) * (2.4 + i * .3), ph: i * 2 }); }
    G.baleine = new K.Group(); ln(G.baleine, mBaleine()); g.add(G.baleine);
    // une statue de Choop engloutie, avec son trident
    ln(g, [[2.6, .6, 2.6, 0, .3, 0, 0x8a9a94], [1.4, 1.8, .9, 0, 1.6, 0, 0x9ab0a8], [1.1, 1, 1, 0, 3, 0, 0x9ab0a8], [1.3, .3, 1.2, 0, 3.6, 0, 0xffd34d], [.2, .24, .06, -.24, 3.06, -.52, 0x23404a], [.2, .24, .06, .24, 3.06, -.52, 0x23404a], [.14, 4.6, .14, 1, 2.6, -.3, 0xffd34d], [1, .14, .14, 1, 4.6, -.3, 0xffd34d], [.14, .8, .14, .56, 5, -.3, 0xffd34d], [.14, .8, .14, 1.44, 5, -.3, 0xffd34d], [.9, .3, .7, -.5, 2.55, 0, 0x5fa05a]], 44, OC.fond(44, SM.z + 10), SM.z + 10).rotation.y = 0;
  }
  function majSousMer(dt, p, cam) {
    var pres = p.x > -110 && p.x < 250 && p.z < -250 && p.z > -430; G.mer.visible = pres; if (!pres) { if (M.pal === 1) palPasse(0); return; }
    var t = O.t, i, b, q = chemin(p.x, p.z), dedans = q.d < SM.demi + .7 && p.y < 21.5, yr = yRoute(q.t), sous = dedans && p.y >= yr && p.y < yr + 8 && yr <= 13 && OC.type(cam.x, cam.z) === 1;
    if (sous) { if (M.pal !== 1) palPasse(1); } else if (M.pal === 1) palPasse(0);
    for (i = 0; i < 6; i++) { b = G.bancs[i]; b.x += b.v * dt; if (b.x > 116 || b.x < -8) { b.v *= -1; b.x += b.v * dt * 2; } b.g.position.set(b.x, b.y + sin(t * .7 + b.ph) * .6, b.z + sin(t * .4 + b.ph) * .8); b.g.rotation.set(0, (b.v > 0 ? -PI / 2 : PI / 2) + sin(t * 5 + b.ph) * .07, 0); }
    var u = (t * .035) % 2, w = u < 1 ? u : 2 - u; G.baleine.position.set(0 + w * 100, 15 + sin(t * .5) * .6, SM.z - 13.5); G.baleine.rotation.set(sin(t * .5) * .06, u < 1 ? -PI / 2 : PI / 2, 0);
    if (dedans && q.t > 60 && q.t < T1 - 40) M.traverse = M.traverse || (q.t < 150 ? 1 : 2);
    if (M.traverse && (q.t < 30 || q.t > T1 - 20 || !dedans)) { var fini = dedans && (M.traverse === 1 ? q.t > T1 - 20 : q.t < 30); if (fini && !M.s.mer) { M.s.mer = 1; O.bravo({ title: 'LE TUNNEL SOUS LA MER !', text: '🐠 Tu as roulé au fond de l\'océan sans te mouiller une seule chaussette !', color: '#7fe0ff' }, REG.PIECES.sousmer, 'Le Tunnel sous la Mer'); tunnelFait(); } M.traverse = 0; }
  }
  function palPasse(n) { M.pal = n; O.game.applySky(.7); }

  function majRoute(dt, p) {
    var g = O.game, vh = g.player.vehicle, R = hyp(p.x, p.z); if (R < 225 || R > 340 || p.y > 60) { M.dansT = 0; return; }
    var a = ang(p.x, p.z), d = dDe(a, p.x, p.z), t = O.t, i, T, k = 0;
    for (i = 0; i < 3; i++) { var c = .35 + .65 * max(0, sin(t * 5 - i * TAU / 3)); G.arcs[i].color.setScalar(c); }
    if (abs(d) < 6.5 && p.y < 31) for (i = 0; i < 5; i++) { T = REG.TUNNELS[i]; if (a > T.a && a < T.b) k = i + 1; }
    if (k && k !== M.dansT) { T = REG.TUNNELS[k - 1]; if (!M.s.tun[T.id] && vh) { M.s.tun[T.id] = 1; O.toast(T.ico + ' ' + T.nom + ' - tunnel ' + nbTunnels() + ' / 6', T.coul, true); O.son('enter'); tunnelFait(); } }
    M.dansT = k;
    for (i = 0; i < G.foule.length; i++) { var e = G.foule[i]; if (e.g.visible) e.g.position.y = 23 + max(0, sin(t * 7 + i * 1.9)) * .3; }
    // les sauts
    if (!vh || (vh.kind !== 'car' && vh.kind !== 'gunjeep')) { M.vol = null; return; }
    if (M.vol) { M.vol.t += dt; if (vh.vy === 0 && M.vol.t > .2) { var m = hyp(p.x - M.vol.x, p.z - M.vol.z), s = M.s; M.vol = null; if (m > 8) { var rec = m > s.saut + .5; s.sautN++; if (rec) s.saut = rond(m * 10) / 10; O.toast('🚀 ' + (m > 30 ? 'MÉGA SAUT' : 'JOLI SAUT') + ' : ' + rond(m) + ' m !' + (rec && s.sautN > 1 ? ' Nouveau record !' : ''), '#ffe066', true); O.son('pickup'); if (s.sautN === 1) O.toast('🪙 Premier saut : ' + O.payer(REG.PIECES.saut, 'Premier saut'), '#ffe066'); } } return; }
    if (d < 6.6 || d > 11.6 || vh.vy !== 0) return;
    for (i = 0; i < 2; i++) { var Z = REG.SAUTS[i]; if (a < Z.a || a > Z.b) continue; var sm = sDe(a) - sDe(Z.a) - Z.L / 2, v = vh.vel, pe = versCentre(a), vt = v.x * -cos(pe) + v.z * sin(pe); if (sm * vt < -.6 * abs(vt) || abs(sm) > 3.6 || vh.speed < 9) continue; vh.vy = min(9.5, 3 + vh.speed * .17); vh.pos.y += .05; M.vol = { x: p.x, z: p.z, t: 0 }; O.son('wave', { vol: .5, pitch: 1.6 }); }
  }

  // ---------- 3c. les plages et les falaises ----------
  var PLAGES = [[-33, 'parasols'], [-28, 'volley'], [-22.5, 'cabines'], [-16, 'poste'], [-12.5, 'chateau'], [59, 'parasols'], [64, 'cabines'], [70, 'chateau'], [76, 'barque'], [82, 'parasols'], [88, 'barque'], [95, 'chateau'], [102, 'parasols'], [109, 'barque'], [115, 'palmiers'], [146, 'parasols'], [151, 'chateau'], [157, 'barque'], [162, 'cabines'], [169, 'palmiers'], [-167, 'parasols'], [-161, 'barque'], [-122, 'chateau'], [-116, 'parasols'], [-109.5, 'palmiers']];
  function rive(a, k) { var b = bord(a), R = b[0] + (b[1] - b[0]) * (k == null ? .5 : k), x = cos(a * RAD) * R, z = sin(a * RAD) * R; return { x: x, z: z, y: OC.fond(x, z), l: b[1] - b[0] }; }
  function initCotes(rnd) {
    var i, L, r = function (n) { return (rnd() - .5) * n; };
    PLAGES.forEach(function (q, n) {
      var c = rive(q[0], .5); if (c.l < 5 || window.MCSkate && hyp(c.x - MCSkate.X, c.z - MCSkate.Z) < 68) return; L = []; var y = 0, c1 = VIF[n % 7], c2 = VIF[(n + 3) % 7], yaw = versMer(q[0]), ex = min(2.5, c.l / 2 - 2);
      if (q[1] === 'parasols') { for (i = -2; i <= 2; i++) { met(L, mParasol(VIF[(n + i + 7) % 7]), i * 5, y, r(ex), r(1)); met(L, mServiette(VIF[(n + i + 9) % 7]), i * 5 + 1.6, y, r(ex), r(.6)); if (i & 1) met(L, mServiette(c2), i * 5 - 1.6, y, r(ex), r(.6)); } met(L, mBallon(c1), 2.6, y, -ex, 0); met(L, mSeau(c2), -2.4, y, ex, 1); }
      else if (q[1] === 'cabines') { for (i = 0; i < 5; i++) met(L, mCabine(VIF[(i + n) % 7]), i * 2.7 - 5.4, y, 1, 0); met(L, mParasol(c1), -8.5, y, -.5, 0); met(L, mServiette(c2), -8.4, y, -1.6, .2); met(L, mBallon(c2), 8.2, y, -1, 0); }
      else if (q[1] === 'chateau') { met(L, mChateau(), 0, y, 0, .3); met(L, mSeau(c1), 2.2, y, -.6, 0); met(L, mSeau(c2), -2, y, 1, 2); met(L, mParasol(c1), 4.6, y, 1, 0); met(L, mServiette(c2), 5.6, y, -.6, .3); met(L, mPalmier(5, .5), -5, y, 1, 0); met(L, mPalmier(4, -.35), -7, y, 1.8, 1); }
      else if (q[1] === 'barque') { met(L, mBarque(c1), 0, y, -1, .5).slice(-13).forEach(function (b) { b[4] += .08; }); met(L, mPalmier(5.4, .55), 5, y, 1.6, .4); met(L, mPalmier(4.4, -.4), 6.6, y, 1, 2.4); L.push([.7, .7, .7, -3, .35, 1.4, 0xb5814a], [.72, .1, .72, -3, .5, 1.4, 0x7a4e28], [.6, .6, .6, -3.7, .3, .4, 0x9a6b3a, 0, .5, 0], [.4, .2, .4, 2.4, .1, .6, 0xff8ab5, 0, .6, 0], [.3, .16, .3, -1.6, .08, 2, 0xffd9e6]); }
      else if (q[1] === 'palmiers') { for (i = 0; i < 6; i++) met(L, mPalmier(4 + rnd() * 2.4, .3 + rnd() * .4), i * 3.4 - 8.5, y, r(ex * 1.4), rnd() * TAU); L.push([3.4, .08, 1, 0, 1.1, 0, c1], [.05, .05, 1.6, -2, 1.5, 0, 0xffffff, 0, 1.57, .5], [.05, .05, 1.6, 2, 1.5, 0, 0xffffff, 0, 1.57, -.5]); }
      else if (q[1] === 'volley') { met(L, mVolley(), 0, y, 0, 0); met(L, mParasol(c1), 7, y, 0, 0); met(L, mServiette(c2), 8.4, y, .4, 0); }
      else if (q[1] === 'poste') { met(L, mPoste(), 0, y, 1, PI); met(L, mParasol(c1), 5, y, 0, 0); met(L, mServiette(c2), 6.6, y, .4, .2); met(L, mPalmier(5.4, .4), -5.6, y, 1, .4); L.push([.6, 2.4, .16, 3, 1.2, 2.4, 0xffd34d, .16, 0, 0], [.2, 2, .18, 3, 1.2, 2.4, 0xff5a4a, .16, 0, 0], [.6, 2.4, .16, -3, 1.2, 2.4, 0x3fb8ff, .16, 0, 0]); }
      modele(L, c.x, c.y, c.z, yaw, 140);
      if (q[1] === 'volley') { G.volley = { a: OC.perso(K, { haut: 0xff5a5a, bas: 0xffffff, cheveux: 0x2a1a12, peau: 0xc98a5a }), b: OC.perso(K, { haut: 0x3fb8ff, bas: 0xffe066, cheveux: 0xe8b84a, couettes: 1 }), ballon: new K.Group(), y: c.y }; var zf = new K.Group(); ln(G.volley.ballon, mBallon(0xffffff), 0, -.28, 0); G.volley.a.position.set(0, 0, -3); G.volley.a.rotation.y = PI; G.volley.b.position.set(0, 0, 3); zf.add(G.volley.a); zf.add(G.volley.b); zf.add(G.volley.ballon); G.volley.e = pose(zf, c.x, c.y, c.z, yaw, 90); }
    });
    // Marina et ses 5 ballons partis à l'eau
    var mp = rive(-14.9, .45); G.marina = O.pnj({ id: 'marina', nom: 'Marina la maître-nageuse', ico: '🏖️', col: '#e2574c', pitch: 1.2, look: { haut: 0xff4a3a, bas: 0xff4a3a, cheveux: 0xf0c04a, chignon: 1, peau: 0xe8b98a, lunettes: 1 }, x: mp.x, y: mp.y, z: mp.z, yaw: versCentre(-14.9), marque: function () { var q = M.s.balq; return q === 0 ? '!' : q === 1 && nb(M.s.bal) >= 5 ? '?' : null; },
      parler: function (n) { var s = M.s; if (s.balq === 0) { s.balq = 1; n.dire('Bonjour ! Le vent a emporté mes 5 ballons dans l\'eau, juste devant la plage. Tu sais nager ? Rapporte-les-moi, ils brillent en rose !', 9); } else if (s.balq === 1 && nb(s.bal) >= 5) { s.balq = 2; O.bravo({ title: 'LES BALLONS SAUVÉS !', text: '🏐 Le match de volley peut reprendre. Marina te nomme sauveteur de ballons !', color: '#ff8ad0' }, REG.PIECES.ballons, 'Les ballons de Marina'); n.dire('Merci, tu nages comme un dauphin !'); } else if (s.balq === 1) n.dire('Il te reste ' + (5 - nb(s.bal)) + ' ballons à rapporter. Regarde sur l\'eau, devant la plage !'); else n.dire(['N\'oublie pas la crème solaire, même sur le bout du nez !', 'On dit qu\'il y a 5 îles cachées au large. Les vagues ramènent parfois des bouteilles avec des cartes...', 'Au nord, sur la falaise, il y a un plongeoir géant. Moi, j\'ai le vertige !'][bas(O.t) % 3]); } });
    for (i = 0; i < 5; i++) (function (i) { var a = -20.5 + i * 2.6, b = bord(a), R = b[1] + 7 + (i * 5 % 9), g = new K.Group(); ln(g, mBallon(VIF[i])); g.scale.setScalar(1.8); O.objet({ modele: g, x: cos(a * RAD) * R, y: MER - .3, z: sin(a * RAD) * R, flotte: .1, rayon: 2.4, haut: 4, couleur: 0xff8ad0, visible: function () { return M.s.balq === 1 && !M.s.bal[i]; }, unique: false, pris: function () { M.s.bal[i] = 1; O.toast('🏐 Ballon ' + nb(M.s.bal) + ' / 5' + (nb(M.s.bal) >= 5 ? ' : rapporte-les à Marina !' : ''), '#ff8ad0'); } }); })(i);
    // la falaise du nord : Gustave, la longue-vue, le Grand Plongeon, la cascade
    if (!BEL) return; var B = BEL;
    G.plouf = O.pnj({ id: 'plouf', nom: 'Gustave le plongeur', ico: '🤿', col: '#1c8ad0', pitch: 1.35, look: { haut: 0xf2c79a, bas: 0x3fb8ff, cheveux: 0x3a2a1a, chapeau: 'bandana', couleurChapeau: 0x3fb8ff, chaussures: 0xf2c79a, taille: .95 }, x: B.px - 4.5, y: B.y + 5, z: B.z + .5, yaw: 0, marque: function () { return M.s.pl < 3 ? '!' : null; },
      parler: function (n) { n.dire(M.s.pl === 0 ? 'Bienvenue au Grand Plongeon ! Va au bout de la planche, prends ton élan et saute dans le cercle qui brille. Il y en a 3, de plus en plus petits. Même pas peur ?' : M.s.pl < 3 ? 'Bien joué ! Cercle ' + (M.s.pl + 1) + ' sur 3 maintenant. Celui-là est plus petit !' : 'Tu es le roi du plongeon ! Moi, j\'ai encore de l\'eau dans les oreilles.', 8); } });
    G.plouf.y = O.sol(G.plouf.x, G.plouf.z, 44, 28) || G.plouf.y; G.plouf.va(G.plouf.x, G.plouf.y, G.plouf.z);
    G.anneaux = [[0, -4.6, 3.2, 0x5fd06a], [2, -6.4, 2.4, 0xffc93c], [-1.8, -4, 1.7, 0xff5ad0]].map(function (q) { var g = new K.Group(), m = new K.Mesh(new K.Tore(q[2], .2, 8, 28), new K.Basic({ color: q[3] })); m.rotation.x = PI / 2; g.add(m); var f = K.beam(q[3], 9, q[2] * .9); g.add(f); g.position.set(B.px + .5 + q[0], MER + .1, B.pz + q[1]); g.visible = false; O.racine.add(g); return { g: g, x: g.position.x, z: g.position.z, r: q[2] }; });
    G.lv = new K.Group(); ln(G.lv, [[.1, 1.2, .1, 0, .6, 0, 0x5a5a66], [.3, .3, 1.1, 0, 1.35, 0, 0xffd34d, .15, 0, 0], [.36, .36, .14, 0, 1.43, -.55, 0x8a5c32, .15, 0, 0]]); pose(G.lv, B.x + .5, B.y, B.z - 1.4, 0, 90);
    var tt = enseigne('🤿 LE GRAND PLONGEON', 5.4, 1, '#ffe066', '#0c5a8a'), gt = new K.Group(); tt.position.set(0, 2.6, .1); gt.add(tt); ln(gt, [[.2, 3.2, .2, -2.2, 1.6, 0, 0x8a5c32], [.2, 3.2, .2, 2.2, 1.6, 0, 0x8a5c32], [5.6, 1.2, .1, 0, 2.6, 0, 0x8a5c32]]); pose(gt, B.x + 5, 23, B.bas + 1.5, 0, 140);
    // la cascade
    var xc = 48, zc = -285, dn; while (OC.type(xc, zc) !== 2 && zc > -330) zc--; while (OC.type(xc, zc) === 2) zc--; var yt = 0; for (dn = 1; dn < 6; dn++) yt = max(yt, OC.fond(xc, zc + dn)); yt = max(27, yt);
    var cv = document.createElement('canvas'); cv.width = 32; cv.height = 64; var c = cv.getContext('2d'); c.fillStyle = '#7fd0f4'; c.fillRect(0, 0, 32, 64); for (i = 0; i < 40; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.75)' : 'rgba(40,130,200,.4)'; c.fillRect(rnd() * 32, rnd() * 64, 2, 8 + rnd() * 16); } var tx = new K.CanvasTex(cv); tx.wrapS = tx.wrapT = 1000; tx.magFilter = 1003; tx.colorSpace = 'srgb'; tx.repeat.set(1.5, 1); G.casTex = tx;
    var gc = new K.Group(), hC = yt - 21.6, m1 = new K.Mesh(new K.Plan(5, hC), new K.Basic({ map: tx, transparent: true, opacity: .88, side: 2 })); m1.position.set(0, 21.6 + hC / 2, -.2); m1.rotation.y = PI; gc.add(m1); var m2 = new K.Mesh(new K.Plan(5, 5.6), m1.material); m2.rotation.x = -PI / 2; m2.position.set(0, yt + .06, 2.6); gc.add(m2); ln(gc, [[1, 1.1, 6, -3, yt + .1 - .2, 2.4, 0x8a8f94], [1, 1.1, 6, 3, yt + .1 - .2, 2.4, 0x8a8f94], [1.4, 1.4, 1.4, -3.1, 21.8, -.6, 0x7a8086, 0, .5, 0], [1.6, 1.2, 1.4, 3.2, 21.7, -.8, 0x7a8086, 0, .3, 0], [5.4, .4, 1.2, 0, 21.95, -.8, 0xffffff], [3.8, .5, 1, 0, 22.05, -1.3, 0xf0fbff]]); pose(gc, xc, 0, zc + 1, 0, 150); G.cas = { x: xc, z: zc, y: yt };
  }
  function nb(o) { var n = 0; for (var k in o) if (o[k]) n++; return n; }
  function majCotes(dt, p) {
    var t = O.t, s = M.s, i, V = G.volley;
    if (V && V.e.g.visible) { var u = (t * .7) % 2, w = u < 1 ? u : 2 - u; V.ballon.position.set(sin(t) * .5, 1.7 + sin((u % 1) * PI) * 2.2, -2.6 + w * 5.2); V.ballon.rotation.x = t * 5; OC.animer(V.a, t, false, w < .3); OC.animer(V.b, t + 1, false, w > .7); }
    if (!BEL || hyp(p.x - BEL.px, p.z - BEL.pz) > 90) { if (G.anneaux) for (i = 0; i < 3; i++) G.anneaux[i].g.visible = false; return; }
    G.casTex.offset.y = t * 1.1; if (Math.random() < dt * 5) O.game.effects.puff && O.game.effects.puff(new K.V3(G.cas.x + (Math.random() - .5) * 4, 22, G.cas.z - .5), { n: 1, color: 0xffffff, size: .5, grow: 1.2, life: 1, rise: .6, spread: .4, alpha: .5 });
    for (i = 0; i < 3; i++) { var A = G.anneaux[i]; A.g.visible = i === min(2, s.pl); A.g.position.y = MER + .12 + sin(t * 2) * .05; }
    var pl = O.game.player; if (pl.vehicle) return;
    if (p.y > BEL.py - 2.5) M.haut = t;
    if (p.y < MER + .3 && M.haut && O.dansEau) { if (t - M.haut < 4) plongeon(p); M.haut = 0; }
    if (hyp(p.x - BEL.x - .5, p.z - BEL.z + 1.4) < 2 && abs(p.y - BEL.y) < 2 && O.pressE('regarder dans la longue-vue 🔭')) O.toast(['🔭 Tu vois... une ombre sous l\'eau : c\'est le Tunnel sous la Mer !', '🔭 Très, très loin, une île bouge un peu. Une île qui respire ?', '🔭 De la fumée au sud-ouest... Un volcan qui ronfle ?', '🔭 Une bouteille brille sur la plage. Il y a un papier dedans !'][bas(t) % 4], '#ffe066', true);
  }
  function plongeon(p) {
    var s = M.s, i = min(2, s.pl), A = G.anneaux[i], d = hyp(p.x - A.x, p.z - A.z); O.eclat(p.x, MER + .3, p.z, [0xffffff, 0x9fdcff, 0x3aa6e6], 40); O.son('wave');
    if (d > A.r + .5) { O.toast('💦 PLOUF ! À ' + rond(max(1, d - A.r)) + ' m du cercle. Remonte et recommence !', '#7fe0ff', true); return; }
    if (s.pl >= 3) { O.toast('🎯 En plein dans le cercle ! Toujours le meilleur', '#ffe066', true); return; } s.pl++;
    if (s.pl < 3) { O.toast('🎯 EN PLEIN DEDANS ! Cercle ' + s.pl + ' / 3 · ' + O.payer(25, 'Grand Plongeon'), '#ffe066', true); O.son('pickup'); O.sauver(); }
    else { O.bravo({ title: 'ROI DU PLONGEON !', text: '🤿 3 cercles sur 3 depuis le Grand Plongeoir. Même Gustave applaudit !', color: '#7fe0ff' }, REG.PIECES.plongeon, 'Le Grand Plongeon'); O.medaille('cotes-plongeon', 'Roi du Plongeon', '🤿', 'Réussir les 3 cercles du Grand Plongeon'); }
  }

  // ---------- 3d. les bouteilles à la mer : un bout de carte pour chaque île ----------
  var CARTES = { ile1: [-31, "Une tête de singe est dessinée ! Il est écrit : « Dépasse le Grand Désert et file encore vers l'EST, au bout de la mer. »"], ile2: [63, "Une tortue est dessinée ! Il est écrit : « Du Port des Coquillages, va tout droit vers l'EST, très très loin au large. »"], ile3: [84, "Des petits points qui brillent ! Il est écrit : « Va tout droit au SUD, plus loin que la cité sous la mer. Cherche les lumières. »"], ile4: [148, "Un volcan qui ronfle est dessiné ! Il est écrit : « Au SUD-OUEST, plus loin que le vieux galion. Suis la fumée. »"], ile5: [-164, "Une grosse tête en pierre ! Il est écrit : « À l'OUEST, bien plus loin que la ville au bord de la mer. Elles t'attendent. »"] };
  function initBouteilles() {
    NI.forEach(function (k) {
      var q = rive(CARTES[k][0], .72), g = new K.Group(); ln(g, [[.34, .6, .34, 0, .2, 0, 0x5fc98a, 0, 0, .5], [.16, .34, .16, -.24, .6, 0, 0x5fc98a, 0, 0, .5], [.18, .14, .18, -.34, .78, 0, 0xb5814a, 0, 0, .5], [.2, .4, .36, .02, .22, 0, 0xf6e7b8, 0, 0, .5]]); g.scale.setScalar(1.4);
      O.objet({ modele: g, x: q.x, y: q.y, z: q.z, rayon: 2.2, couleur: 0x8affc0, visible: function () { return !M.s.bout[k]; }, unique: false, pris: function () { M.s.bout[k] = 1; O.popup({ title: 'UNE BOUTEILLE À LA MER !', text: '🍾 ' + CARTES[k][1], sub: 'Bout de carte ' + nb(M.s.bout) + ' / 5 · prends un bateau, la carte t\'aidera en route', color: '#8affc0' }); O.payer(20, 'Bouteille à la mer'); O.sauver(); } });
    });
  }
  function dirDe(p, I) { var a = Math.atan2(I.z - p.z, I.x - p.x) / RAD; return ["l'est", 'le sud-est', 'le sud', 'le sud-ouest', "l'ouest", 'le nord-ouest', 'le nord', 'le nord-est'][(rond(a / 45) + 8) % 8]; }
  function indice(p) {   // en bateau au large, la carte la plus proche donne la direction
    var b = null, dm = 1e9, k, I, d; for (k in ILES) { if (!M.s.bout[k] || M.s.ile[k]) continue; I = ILES[k]; d = hyp(I.x - p.x, I.z - p.z); if (d < dm) { dm = d; b = I; } }
    if (b) O.toast('🗺️ Ta carte frémit : ' + b.ico + ' une île cachée vers ' + dirDe(p, b) + ', à ' + rond(dm / 10) * 10 + ' m', '#8affc0');
  }

  // ---------- 3e. les 5 îles cachées ----------
  function coffre(k, dx, dz, verrou, pieces, texte, visible) {
    var I = ILES[k], x = I.x + dx, z = I.z + dz, y = O.sol(x, z, k === 'ile4' ? 30 : 60) || I.cy;
    I.coffre = O.coffre({ x: x, y: y, z: z, yaw: 0, visible: visible, ouvert: function () { return !!M.s.cof[k]; }, verrou: verrou, ouvrir: function () { M.s.cof[k] = 1; var n = nb(M.s.cof); O.bravo({ title: 'TRÉSOR DE ' + I.nom, text: texte, sub: 'Trésors des îles ' + n + ' / 5', color: '#ffd34d' }, pieces, 'Trésor : ' + I.nom.toLowerCase()); if (n >= 5 && !M.s.toutes) { M.s.toutes = 1; O.game.later(6, function () { O.bravo({ title: 'LES 5 ÎLES CACHÉES !', text: '🏝️ Tu as trouvé toutes les îles que personne ne trouve. Les vagues connaissent ton nom !', color: '#7fe0ff' }, REG.PIECES.iles, 'Les 5 îles cachées'); O.medaille('cotes-iles', 'Explorateur du Bout du Monde', '🏝️', 'Ouvrir les coffres des 5 îles cachées'); }); } } });
  }
  function initIles(rnd) {
    var I, i, g, k, a;
    // les singes
    I = ILES.ile1; G.singes = []; for (i = 0; i < 5; i++) { g = new K.Group(); ln(g, mSinge(i === 0)); var br = ln(g, mBrasSinge(), 0, .74, 0); a = i / 5 * TAU; O.racine.add(g); g.visible = false; G.singes.push({ g: g, br: br, x: I.x + cos(a) * 11, z: I.z + sin(a) * 11, y: I.y, a: a, t: rnd() * 3, v: 0, cri: 2 + i }); }
    G.bananes = []; for (i = 0; i < 3; i++) { g = new K.Group(); ln(g, mBanane()); g.scale.setScalar(1.6); g.visible = false; O.racine.add(g); G.bananes.push({ g: g, t: 0, on: false, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0 }); }
    modele((function () { var L = [], q; for (q = 0; q < 14; q++) met(L, mBanane(), (rnd() - .5) * 1.6, .2 + rnd() * .5, (rnd() - .5) * 1.2, rnd() * 6); return L; })(), I.x - 2.6, I.cy - .02, I.z - 1, 0, 100);
    var roi = new K.Group(); ln(roi, mSinge(false).concat([[.56, .14, .5, 0, 1.42, 0, 0xffd34d], [.1, .18, .1, -.2, 1.54, -.2, 0xffd34d], [.1, .22, .1, 0, 1.56, -.2, 0xffd34d], [.1, .18, .1, .2, 1.54, -.2, 0xffd34d], [.7, .7, .1, 0, .6, .24, 0xd23b3b]])); roi.children[0].scale.setScalar(1.35); roi.userData.height = 2.3;
    O.pnj({ id: 'babou', nom: 'Le Roi Babou', ico: '🐵', col: '#8a5a1a', pitch: 1.6, modele: roi, x: I.x + .5, y: I.cy, z: I.z + 1.5, yaw: PI, marque: function () { return M.s.cof.ile1 ? null : nb(M.s.sg) >= 5 ? '?' : '!'; }, parler: function (n) { var c = nb(M.s.sg); n.dire(c >= 5 ? 'Ouh ouh ! Tu as attrapé tous mes filous. Voilà ta casquette, et mon coffre est ouvert ! Dedans, il y a mieux que des bananes.' : c ? 'Hi hi ! Encore ' + (5 - c) + ' singes à attraper. Ils courent vite, mais toi aussi !' : 'Ouh ouh ah ah ! Un de mes singes t\'a piqué ta casquette rouge ! Attrape mes 5 petits filous (touche-les) et je te la rends. Attention aux bananes !', 9); } });
    coffre('ile1', 2.5, -1.5, function () { return nb(M.s.sg) < 5 ? '🐒 Le Roi Babou garde le coffre : attrape d\'abord les 5 singes (' + nb(M.s.sg) + ' / 5)' : null; }, REG.PIECES.coffre, '🐒 Ta casquette, une montagne de pièces... et une banane un peu écrasée !');
    // la tortue géante
    I = ILES.ile2; var R = I.r - 4; while (OC.type(I.x - R, I.z) === 2) R++; G.tortue = new K.Group(); O.racine.add(G.tortue); G.tortue.visible = false; G.tete = new K.Group(); ln(G.tete, mTete()); G.pau = ln(G.tete, [[1.5, 1.8, 1.5, -1.7, 1.3, -2.3, 0x6aad52], [1.5, 1.8, 1.5, 1.7, 1.3, -2.3, 0x6aad52], [1.5, .14, 1.52, -1.7, .5, -2.32, 0x4a8238], [1.5, .14, 1.52, 1.7, .5, -2.32, 0x4a8238]]); G.tete.rotation.y = PI / 2; G.tortue.add(G.tete); G.tete.position.set(I.x - R - 4.4, 24.4, I.z); I.R = R;
    G.nag = [[-.72, -1], [.72, -1], [-2.5, 1], [2.5, 1]].map(function (q) { var an = PI + q[0], r = 0, g = new K.Group(); r = I.r - 6; while (OC.type(I.x + cos(an) * r, I.z + sin(an) * r) === 2) r++; ln(g, mNageoire()); g.position.set(I.x + cos(an) * (r - 1), 21.3, I.z + sin(an) * (r - 1)); g.rotation.y = -an; g.rotation.order = 'YXZ'; G.tortue.add(g); return g; });
    ln(G.tortue, [[7, 1.2, 2.4, I.x + R + 2.6, 21.2, I.z, 0x5f9f4a], [3, 1, 1.4, I.x + R + 6, 21.1, I.z, 0x5f9f4a]]);
    var vide = new K.Group(); vide.userData.height = 5.4; O.pnj({ id: 'tortuga', nom: 'Dame Tortuga', ico: '🐢', col: '#3a7a2a', pitch: .55, modele: vide, x: I.x - R + 1.6, y: OC.fond(I.x - R + 1.6, I.z), z: I.z + .5, marque: function () { return M.s.cof.ile2 ? null : nb(M.s.cr) >= 4 ? '?' : '!'; }, parler: function (n) { var c = nb(M.s.cr); G.rit = 3; n.dire(c >= 4 ? 'Aaaah, quel bonheur ! Plus rien ne me gratte. Le coffre sur mon dos est pour toi, petit Éclaireur. Ne saute pas trop fort, ça chatouille !' : c ? 'Hi hi hooo ! Encore ' + (4 - c) + ' crabes qui me pincent la carapace. Va les chercher, petit Éclaireur.' : 'Booonjouuur, petit Éclaireur. Non, ce n\'est pas une île : c\'est mon dos ! J\'ai 300 ans et 4 crabes coquins me pincent la carapace. Tu veux bien les remettre à l\'eau ?', 10); } });
    G.crabes = []; for (i = 0; i < 4; i++) { a = .6 + i * 1.55; g = new K.Group(); ln(g, mCrabe()); g.visible = false; O.racine.add(g); G.crabes.push({ g: g, x: I.x + cos(a) * (9 + i % 2 * 4), z: I.z + sin(a) * (9 + i % 2 * 4), y: 0 }); G.crabes[i].y = OC.fond(G.crabes[i].x, G.crabes[i].z); }
    coffre('ile2', 0, 0, function () { return nb(M.s.cr) < 4 ? '🐢 Dame Tortuga est trop chatouilleuse : enlève d\'abord les 4 crabes (' + nb(M.s.cr) + ' / 4)' : null; }, REG.PIECES.coffre, '🐢 300 ans d\'économies ! Dame Tortuga te fait un clin d\'œil.');
    // les lucioles
    I = ILES.ile3; G.nl = 64; G.luc = new K.Instances(new K.Box(.13, .13, .13), new K.Basic({ color: 0xfff27a }), G.nl); G.luc.frustumCulled = false; O.racine.add(G.luc); G.luc.visible = false; G.mat = new K.Mat4(); G.lp = []; for (i = 0; i < G.nl; i++) { a = rnd() * TAU; var r2 = 3 + rnd() * 19; G.lp.push([I.x + cos(a) * r2, I.y + 1 + rnd() * 5, I.z + sin(a) * r2, rnd() * 9, .5 + rnd()]); }
    var Lb = [], Lp = []; for (i = 0; i < 44; i++) { a = rnd() * TAU; r2 = 6 + rnd() * 16; var cx = I.x + cos(a) * r2, cz = I.z + sin(a) * r2, cy = O.sol(cx, cz, 30); if (cy == null || cy > 28) continue; var h = .3 + rnd() * .8, cc = [0x6affd0, 0x8a8aff, 0xff7ae0, 0x7ae0ff][i % 4]; Lp.push([.16, h, .16, cx - I.x, cy - 26 + h / 2, cz - I.z, 0xf0f0ff]); Lb.push([.7 * (.5 + h * .6), .2, .7 * (.5 + h * .6), cx - I.x, cy - 26 + h, cz - I.z, cc], [.4 * (.5 + h * .6), .16, .4 * (.5 + h * .6), cx - I.x, cy - 26 + h + .16, cz - I.z, 0xffffff]); } g = new K.Group(); ln(g, Lp); ln(g, Lb, 0, 0, 0, lum); pose(g, I.x, 26, I.z, 0, 110);
    G.fleur = new K.Group(); G.petales = []; ln(G.fleur, [[.3, 1.2, .3, 0, .6, 0, 0x3fa357], [.9, .14, .4, .5, .5, 0, 0x3fa357, 0, 0, .4]]); ln(G.fleur, [[.6, .6, .6, 0, 1.6, 0, 0xfff6b0]], 0, 0, 0, lum); for (i = 0; i < 6; i++) { var pg = new K.Group(), pp = new K.Group(); ln(pp, [[.6, 1.3, .12, 0, .65, 0, i % 2 ? 0xc9b0ff : 0xa88aff], [.4, .5, .13, 0, 1.3, 0, 0xffffff]], 0, 0, 0, lum); pp.position.set(0, 1.3, .3); pg.add(pp); pg.rotation.y = i * PI / 3; G.fleur.add(pg); G.petales.push(pp); } pose(G.fleur, I.x, I.y, I.z, 0, 110);
    O.pnj({ id: 'lumi', nom: 'Lumi le lutin', ico: '🍄', col: '#7a5aff', pitch: 1.8, look: { taille: .68, haut: 0x6a5aff, bas: 0x3a2a7a, barbe: 0xf4f4ff, chapeau: 'bandana', couleurChapeau: 0xff5a8a, cheveux: 0xf4f4ff, ceinture: 0x3a2a1a }, x: I.x - 3.2, y: O.sol(I.x - 3.2, I.z + 1.4, 30), z: I.z + 1.4, yaw: 0, marque: function () { return M.s.cof.ile3 ? null : nb(M.s.lu) >= 7 ? '?' : '!'; }, parler: function (n) { var c = nb(M.s.lu); n.dire(c >= 7 ? 'Oh ! La Fleur de Lune s\'est ouverte ! Elle n\'avait pas fleuri depuis cent ans. Son trésor est à toi.' : c ? 'Déjà ' + c + ' lucioles d\'or ! Il en faut 7 pour réveiller la fleur.' : 'Chuuut ! Tu vas réveiller les champignons. Ma Fleur de Lune dort. Ramène-lui les 7 lucioles d\'or qui dansent dans la forêt, et elle s\'ouvrira !', 9); } });
    for (i = 0; i < 7; i++) (function (i) { var a = i / 7 * TAU + .2, r = [8, 13, 20, 9, 22, 14, 19][i], x = I.x + cos(a) * r, z = I.z + sin(a) * r, g = new K.Group(); ln(g, [[.34, .34, .34, 0, 0, 0, 0xffe03a], [.6, .06, .3, 0, .16, 0, 0xffffff], [.2, .2, .2, 0, 0, -.26, 0x5a3a1e]], 0, 0, 0, lum); O.objet({ modele: g, x: x, y: O.sol(x, z, 30) || I.y, z: z, rayon: 2, haut: 4, flotte: 1.3, couleur: 0xffe03a, hauteurFaisceau: 5, visible: function () { return !M.s.lu[i]; }, unique: false, pris: function () { M.s.lu[i] = 1; O.toast('✨ Luciole d\'or ' + nb(M.s.lu) + ' / 7' + (nb(M.s.lu) >= 7 ? ' : la Fleur de Lune s\'ouvre au centre !' : ''), '#ffe66a', true); } }); })(i);
    coffre('ile3', 0, 3, null, REG.PIECES.coffre, '✨ Un trésor de lumière ! Les lucioles dansent autour de toi.', function () { return nb(M.s.lu) >= 7; });
    // le volcan
    I = ILES.ile4; G.oeuf = new K.Group(); ln(G.oeuf, mOeuf(0xff9a5a, 0xffe08a)); ln(G.oeuf, [[1.6, .3, 1.6, 0, .1, 0, 0x6a4a2a], [1.9, .2, .5, 0, .24, -.7, 0x8a6a3a], [1.9, .2, .5, 0, .24, .7, 0x8a6a3a], [.5, .2, 1.9, -.7, .24, 0, 0x8a6a3a], [.5, .2, 1.9, .7, .24, 0, 0x8a6a3a]]); pose(G.oeuf, I.x - 2.6, I.y, I.z + 1.4, 0, 90);
    var dr = new K.Group(); ln(dr, mDragon()); G.ailes = ln(dr, mAiles(), 0, .9, .12); dr.userData.height = 1.7; G.dragon = O.pnj({ id: 'braisou', nom: 'Braisou', ico: '🐲', col: '#e2571c', pitch: 2, modele: dr, x: I.x - 2.6, y: I.y, z: I.z + 1.4, yaw: PI, marque: function () { return null; }, parler: function (n) { n.dire(['Pfiou ! Atchoum ! Oups, j\'ai fait une flamme.', 'Tu es ma maman ? Mon papa ? Mon copain ? Copain, c\'est bien !', 'Moi, quand je serai grand, je chaufferai le chocolat de tout le monde.'][bas(O.t) % 3]); } });
    for (i = 0; i < 3; i++) (function (i) { var q = [[I.x + 19.5, I.z + 3], [I.x - 13, I.z - 15], [I.x + 2, I.z - 10.5]][i], g = new K.Group(); ln(g, [[.6, .5, .6, 0, 0, 0, 0xff6a2a, 0, .4, 0], [.4, .4, .4, .2, .2, .1, 0xffc93c, .3, .2, 0], [.5, .2, .5, 0, -.2, 0, 0x4a2a22]], 0, 0, 0, lum); O.objet({ modele: g, x: q[0], y: O.sol(q[0], q[1]) || 28, z: q[1], rayon: 2, haut: 4, couleur: 0xff7a2a, hauteurFaisceau: 9, visible: function () { return !M.s.pi[i]; }, unique: false, pris: function () { M.s.pi[i] = 1; O.toast('🔥 Pierre chaude ' + nb(M.s.pi) + ' / 3' + (nb(M.s.pi) >= 3 ? ' : pose-les près de l\'œuf, au fond du cratère !' : ''), '#ffb05a', true); } }); })(i);
    coffre('ile4', 2.4, -2, function () { return M.s.oeuf ? null : '🥚 Le coffre est tout froid et gelé. Réchauffe d\'abord l\'œuf !'; }, REG.PIECES.coffre, '🌋 Un trésor bien au chaud, gardé par un dragon grand comme un chat !');
    // les statues
    I = ILES.ile5; G.st = I.tetes.map(function (q, i) { var g = new K.Group(); ln(g, mStatue(i)); pose(g, q.x, q.y, q.z, 0, 150); q.g = g; return q; });
    var gp = new K.Group(); ln(gp, mStatue(1)); gp.children[0].scale.setScalar(.55); gp.userData.height = 2.9; O.pnj({ id: 'caillou', nom: 'Grand-Père Caillou', ico: '🗿', col: '#5a6a6a', pitch: .45, modele: gp, x: I.x + 4, y: O.sol(I.x + 4, I.z + 4), z: I.z + 4, yaw: PI, marque: function () { return M.s.cof.ile5 ? null : statuesOk() ? '?' : '!'; }, parler: function (n) { n.dire(statuesOk() ? 'Aaah ! Mes quatre fils se regardent enfin. Mille ans qu\'ils se tournaient le dos ! Prends leur trésor, petit être pressé.' : 'Hmmm. Un visiteur. Mes quatre fils sont fâchés : ils regardent n\'importe où. Fais-les tourner. Quand ils se regarderont tous les quatre, face au rond d\'or, le trésor viendra.', 10); } });
    coffre('ile5', 0, 0, null, REG.PIECES.coffre, '🗿 Un trésor vieux comme les montagnes. Les statues sourient (un tout petit peu).', function () { return statuesOk() || !!M.s.cof.ile5; });
    var mf = [[ILES.ile1, 'ÎLE AUX SINGES', '#ffe066'], [ILES.ile5, 'ÎLE DES STATUES', '#dfe6e6']]; void mf; void k;
  }
  function statuesOk() { for (var i = 0; i < 4; i++) if (M.s.st[i]) return false; return true; }
  function capStatue(i) { var q = G.st[i]; return Math.atan2(cos(q.a), sin(q.a)) + M.s.st[i] * PI / 2; }

  function majIles(dt, p) {
    var k, I, d, s = M.s, t = O.t, ici = null, pl = O.game.player; for (k in ILES) { I = ILES[k]; d = hyp(p.x - I.x, p.z - I.z); if (d < 130) { ici = k; break; } }
    if (ici !== M.ici) { M.ici = ici; for (var j = 0; j < 5; j++) G.singes[j].g.visible = ici === 'ile1'; G.tortue.visible = ici === 'ile2'; for (j = 0; j < 4; j++) G.crabes[j].g.visible = ici === 'ile2' && !s.cr[j]; if (ici !== 'ile3' && M.pal === 2) palPasse(0); for (j = 0; j < 3; j++) if (ici !== 'ile1') { G.bananes[j].on = false; G.bananes[j].g.visible = false; } }
    G.luc.visible = ici === 'ile3' && d < 75; if (!ici) return;
    if (!s.ile[ici] && d < I.r + 2 && p.y > 21 && p.y < 70) { s.ile[ici] = 1; var n = nb(s.ile); O.popup({ title: I.nom, text: I.ico + ' ' + I.txt, sub: 'Îles cachées ' + n + ' / 5 · ' + O.payer(REG.PIECES.ile, 'Île cachée'), color: '#ffe066', legendary: true }); O.son('victory'); O.sauver(); }
    if (ici === 'ile1') majSinges(dt, p, I, d, pl); else if (ici === 'ile2') majTortue(dt, p, I, pl); else if (ici === 'ile3') majLucioles(dt, p, I, d); else if (ici === 'ile4') majVolcan(dt, p, I, d, pl); else majStatues(dt, p, pl);
  }
  function majSinges(dt, p, I, d, pl) {
    var s = M.s, i, m, t = O.t, vmax = K.reglages.sprint / (O.facteurNage || 1) * .86;
    for (i = 0; i < 5; i++) {
      m = G.singes[i];
      if (s.sg[i]) { var b = i / 5 * PI + .3; m.x = I.x + .5 + cos(b) * 2.6; m.z = I.z + 1 + sin(b) * 2.4; m.y = I.cy; m.g.position.set(m.x, m.y + abs(sin(t * 4 + i)) * .16, m.z); m.g.rotation.y = Math.atan2(-(p.x - m.x), -(p.z - m.z)); m.br.rotation.x = -.6; continue; }
      var dx = m.x - p.x, dz = m.z - p.z, dp = hyp(dx, dz), v = 0; m.t -= dt;
      if (dp < 9 && d < I.r + 6) { m.a = Math.atan2(dz, dx) + sin(t * 1.3 + i * 2) * .7; v = vmax; m.t = .6; }                       // il file !
      else if (m.t < 0) { m.t = 1 + Math.random() * 2.4; m.a = Math.random() * TAU; m.mou = Math.random() < .6; } else if (m.mou) v = 1.8;
      var rx = m.x - I.x, rz = m.z - I.z, rr = hyp(rx, rz); if (rr > 18) { var tg = Math.atan2(rz, rx), se = sin(m.a - tg) >= 0 ? 1 : -1; if (cos(m.a - tg) > -.2) m.a = tg + se * 1.9; } else if (rr < 8) { tg = Math.atan2(rz, rx); if (cos(m.a - tg) < .2) m.a = tg + (sin(m.a - tg) >= 0 ? 1.3 : -1.3); }
      m.x += cos(m.a) * v * dt; m.z += sin(m.a) * v * dt; var y = OC.fond(m.x, m.z); m.y += (y - m.y) * min(1, dt * 10); var h = v > 2 ? abs(sin(t * 11 + i)) * .5 : 0;
      m.g.position.set(m.x, m.y + h, m.z); var ry = v > .5 ? Math.atan2(-cos(m.a), -sin(m.a)) : Math.atan2(dx, dz); m.g.rotation.y += Math.atan2(sin(ry - m.g.rotation.y), cos(ry - m.g.rotation.y)) * min(1, dt * 9); m.br.rotation.x = v > 2 ? sin(t * 14) * .8 : m.cri < .5 ? -2.4 : -.3;
      if (dp < 1.7 && abs(p.y - m.y) < 2.4 && !pl.vehicle) { s.sg[i] = 1; var n = nb(s.sg); O.eclat(m.x, m.y + 1, m.z, [0xffe03a, 0xffffff], 24); O.son('pickup'); O.toast(i === 0 ? '🧢 Tu as repris ta casquette ! Singes attrapés : ' + n + ' / 5' : '🐒 Attrapé ! Singes : ' + n + ' / 5', '#ffe066', true); if (n >= 5) O.toast('🐵 Tous attrapés ! Va voir le Roi Babou sur son temple', '#ffe066', true); O.sauver(); }
      m.cri -= dt; if (m.cri < 0) { m.cri = 2.6 + Math.random() * 3; if (dp < 17 && dp > 4) for (var j = 0; j < 3; j++) { var q = G.bananes[j]; if (q.on) continue; q.on = true; q.t = 0; q.x0 = m.x; q.y0 = m.y + 1.4; q.z0 = m.z; q.x1 = p.x + (Math.random() - .5) * 2; q.y1 = p.y + .8; q.z1 = p.z + (Math.random() - .5) * 2; q.g.visible = true; O.son('villager', { pitch: 2 }); break; } }
    }
    for (i = 0; i < 3; i++) { var B = G.bananes[i]; if (!B.on) continue; B.t += dt * 1.25; var u = B.t; B.g.position.set(B.x0 + (B.x1 - B.x0) * u, B.y0 + (B.y1 - B.y0) * u + sin(u * PI) * 3, B.z0 + (B.z1 - B.z0) * u); B.g.rotation.set(t * 9, t * 7, 0); if (u >= 1) { B.on = false; B.g.visible = false; O.eclat(B.x1, B.y1, B.z1, [0xffd92e, 0xfff3a0], 14); if (hyp(p.x - B.x1, p.z - B.z1) < 1.3 && abs(p.y + .8 - B.y1) < 2) { pl.vel.y = max(pl.vel.y, 4); O.son('hit'); O.toast('🍌 SPLOTCH ! En pleine figure ! Les singes se tordent de rire', '#ffd92e'); } } }
  }
  function majTortue(dt, p, I, pl) {
    var t = O.t, s = M.s, i; G.rit = max(0, (G.rit || 0) - dt); var par = O.parle && O.parle.d.id === 'tortuga';
    G.tete.position.y = 24.4 + sin(t * .8) * .35 + (G.rit > 0 ? sin(t * 14) * .12 : 0); G.tete.rotation.z = sin(t * .5) * .05; G.tete.rotation.x = par ? sin(t * 9) * .05 : sin(t * .8) * .04; G.pau.visible = !!((t % 5) < .22 || par && G.rit > 1.5); for (i = 0; i < 4; i++) { G.nag[i].rotation.z = sin(t * .9 + i) * .12 - .06; }
    for (i = 0; i < 4; i++) { var c = G.crabes[i]; c.g.visible = !s.cr[i]; if (s.cr[i]) continue; c.g.position.set(c.x + sin(t * 1.4 + i) * .8, c.y + abs(sin(t * 6)) * .05, c.z); c.g.rotation.y = sin(t * .7 + i) * .4; c.g.rotation.z = sin(t * 12) * .04;
      if (hyp(p.x - c.x, p.z - c.z) < 2.6 && !pl.vehicle && O.pressE('remettre le crabe à l\'eau 🦀')) { s.cr[i] = 1; G.rit = 3; O.eclat(c.x, c.y + .5, c.z, [0xff5a3c, 0xffffff, 0x9fdcff], 26); O.son('pickup'); if (O.game.effects.addShake) O.game.effects.addShake(.2); O.toast('🦀 Clac clac, à l\'eau ! ' + nb(s.cr) + ' / 4 · L\'île tremble : la tortue rigole !', '#bdf29a', true); O.sauver(); } }
  }
  function majLucioles(dt, p, I, d) {
    if (d < 34 && M.pal !== 2) palPasse(2); else if (d > 38 && M.pal === 2) palPasse(0);
    var t = O.t, i, q, m = G.mat; if (G.luc.visible) { for (i = 0; i < G.nl; i++) { q = G.lp[i]; var e = .5 + .5 * sin(t * 3 * q[4] + q[3]); m.makeScale(e + .15, e + .15, e + .15); m.setPosition(q[0] + sin(t * q[4] + q[3]) * 1.6, q[1] + sin(t * .8 + q[3] * 2) * .8, q[2] + cos(t * q[4] * .8 + q[3]) * 1.6); G.luc.setMatrixAt(i, m); } G.luc.instanceMatrix.needsUpdate = true; }
    var o = nb(M.s.lu) >= 7 ? 1.15 : .02; M.ouv = (M.ouv || 0) + (o - (M.ouv || 0)) * min(1, dt * 1.2); for (i = 0; i < 6; i++) G.petales[i].rotation.x = M.ouv;
  }
  function majVolcan(dt, p, I, d, pl) {
    var s = M.s, t = O.t; G.oeuf.visible = !s.oeuf && d < 90; G.dragon.visible = !!s.oeuf; if (s.oeuf) G.ailes.rotation.x = sin(t * 8) * .25;
    if (Math.random() < dt * 4 && O.game.effects.puff) O.game.effects.puff(new K.V3(I.x + (Math.random() - .5) * 5, I.haut + 1, I.z + (Math.random() - .5) * 5), { n: 1, color: 0x9a9298, size: 1.6, grow: 3, life: 4, rise: 2.4, spread: .6, alpha: .35 });
    // le souffle chaud au centre du cratère : il remonte le joueur jusqu'en haut
    var dc = hyp(p.x - I.x, p.z - I.z); if (dc < 1.7 && p.y < I.haut - 3 && !pl.vehicle) { M.souffle = 1.1; pl.vel.y = max(pl.vel.y, 15); if (!M.souf) { M.souf = 1; O.toast('🌬️ Le souffle du volcan te soulève !', '#ffb05a'); O.son('wave', { pitch: .7 }); } } else if (M.souf && p.y > I.haut - 3) M.souf = 0;
    if (!s.oeuf) { G.oeuf.rotation.z = nb(s.pi) ? sin(t * 9) * .03 * nb(s.pi) : 0; if (hyp(p.x - I.x + 2.6, p.z - I.z - 1.4) < 2.6 && abs(p.y - I.y) < 3 && O.pressE(nb(s.pi) >= 3 ? 'poser les 3 pierres chaudes 🔥' : 'toucher l\'œuf 🥚')) { if (nb(s.pi) >= 3) { s.oeuf = 1; O.eclat(I.x - 2.6, I.y + 1, I.z + 1.4, [0xff9a5a, 0xffe08a, 0xffffff], 60); O.son('roar', { pitch: 2, vol: .5 }); O.popup({ title: 'CRAC ! CRAC ! ... BONJOUR !', text: '🐲 L\'œuf a éclos ! Voici Braisou, le plus petit dragon du monde', sub: 'Le coffre du volcan est dégelé', color: '#ff9a5a', legendary: true }); O.sauver(); } else O.toast('🥚 Brrr, l\'œuf est tout froid ! Trouve les 3 pierres chaudes sur le volcan (' + nb(s.pi) + ' / 3)', '#ffd0a0', true); } }
  }
  function majStatues(dt, p, pl) {
    var i, q, s = M.s, ok = statuesOk(); for (i = 0; i < 4; i++) { q = G.st[i]; var c = capStatue(i), e = c - q.g.rotation.y; e = Math.atan2(sin(e), cos(e)); q.g.rotation.y += e * min(1, dt * 2.6); if (abs(e) > .1 && Math.random() < dt * 9) O.eclat(q.x + (Math.random() - .5) * 3, q.y + .2, q.z + (Math.random() - .5) * 3, [0x9aa0a0, 0x7a8080], 3); if (!ok && hyp(p.x - q.x, p.z - q.z) < 4.2 && !pl.vehicle && O.pressE('tourner la statue 🗿')) { s.st[i] = (s.st[i] + 3) % 4; O.son('gate', { pitch: .7, vol: .6 }); if (statuesOk()) { O.popup({ title: 'LES 4 FRÈRES SE REGARDENT !', text: '🗿 La terre gronde doucement... un coffre sort du rond d\'or !', color: '#ffd34d', legendary: true }); O.son('victory'); O.eclat(ILES.ile5.x, ILES.ile5.y + 1, ILES.ile5.z, [0xffd34d, 0xffffff], 60); O.sauver(); } else O.toast(s.st[i] === 0 ? '🗿 Celui-ci regarde le rond d\'or !' : '🗿 GRRRMMM... la statue tourne', '#dfe6e6'); } }
  }

  // ---------- chaque image ----------
  M.update = function (dt) {
    var p = O.game.player.pos, i, e, cam = O.game.camera.position; if (O.dansFosse) return; M.tic = (M.tic || 0) + 1;
    if (M.tic % 12 === 1) for (i = 0; i < decor.length; i++) { e = decor[i]; var d = hyp(p.x - e.x, p.z - e.z); e.g.visible = d < e.r && !(e.g === G.oeuf && M.s.oeuf); }
    majSousMer(dt, p, cam); majRoute(dt, p); if (M.pal === 2 && !M.ici) palPasse(0);
    var R = hyp(p.x, p.z); if (R > 270 && R < 360) majCotes(dt, p);
    majIles(dt, p);
    M.ind = (M.ind == null ? 8 : M.ind) - dt; if (M.ind < 0) { M.ind = 22; if (R > 360 && O.game.player.vehicle && O.game.player.vehicle.marin) indice(p); }
  };
  M.sync = function () { var s = M.s, n = M.etat(), k; for (k in n) if (s[k] == null) s[k] = n[k]; M.ici = 0; if (G.dragon) G.dragon.visible = !!s.oeuf; if (G.st) for (k = 0; k < 4; k++) G.st[k].g.rotation.y = M.poseSt ? G.st[k].g.rotation.y : capStatue(k); M.poseSt = 1; };
  M.G = G; M.outils = { P: P, sDe: sDe, dDe: dDe, chemin: chemin, yRoute: yRoute, CH: CH, rive: rive, bord: bord, ILES: ILES, T0: T0, T1: T1, TL: TL };
  OC.cotes = M; OC.module(M);
})();
/* ÉTAT : tout ce qui est décrit en haut est écrit. Voir le rapport de l'agent « cotes » pour les tests. */
