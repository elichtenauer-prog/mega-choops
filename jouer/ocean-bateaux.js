/* MEGA CHOOPS - Le Grand Océan : TOUT CE QUI FLOTTE (ocean-bateaux.js)
   - le Port des Coquillages (capitaine Bigorneau, Mamie Bernique), le Port des Sables, le Circuit des Bouées,
   - les bateaux que l'on pilote (barque, voilier, bateau de course, patrouilleur avec canon),
   - le porte-avions (avion, jet, hélico, l'Amirale Tempête),
   - les pirates du Requin Noir (galion qui navigue et qui tire), l'Île du Crâne et le galion en blocs avec son trésor.
   Ne touche à aucun autre fichier : tout passe par MCOcean.lieu(), MCOcean.chantier() et MCOcean.module(). */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round, bas = Math.floor, PI = Math.PI, MER = OC.MER;
  function angle(a) { return Math.atan2(sin(a), cos(a)); }

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    PORT_Z: 151,                       // le Port des Coquillages est sur la côte est, à cette latitude (le x de la côte est trouvé tout seul)
    SABLE_Z: -470,                     // le Port des Sables (côte est du désert)
    BOUEES: { x: 560, z: 225 },        // le radeau du Circuit des Bouées
    PA: { x: -241, z: 344 },           // le porte-avions
    ILE: { x: -610, z: 330 },          // l'Île du Crâne
    GALION_DX: 78,                     // le galion en blocs est à cette distance à l'est du centre de l'île
    PIRATES: { x: -500, z: 530, r: 70, vue: 95, portee: 62, lache: 190, vitesse: 6.8, croisiere: 4, pv: 600, degats: 10, cadence: 3.4 },
    PERROQUET: { x: -70, z: 500 },     // la Bouée Rouge où Jacasse s'est posé
    PRIX: { masque: 150, palmes: 250 },
    VITESSE: { barque: 9, voilier: 15, course: 31, patrouilleur: 19 },
    CANON: { cadence: .5, degats: 34, zone: 3.5, vitesse: 55 },
    COURSE: { or: 58, argent: 70, bronze: 95, tours: 2 },      // secondes pour les médailles du Circuit des Bouées (2 tours)
    ILE_COURSE: 120,                   // secondes pour le tour de l'Île du Crâne
    TRESOR: 700,                       // pièces dans le coffre du galion
    RETOUR: 130                        // un bateau laissé à plus de 130 m du joueur rentre à sa place
  };
  OC.bateauxREG = REG;
  OC.lieu({ id: 'port', x: 262, z: REG.PORT_Z });
  OC.lieu({ id: 'bouees', x: REG.BOUEES.x, z: REG.BOUEES.z });
  var PA = REG.PA, ILE = REG.ILE, GX = ILE.x + REG.GALION_DX, GZ = ILE.z;
  function hwGalion(w) { return w < -14 ? max(1, rond(6 - (-14 - w) * .72)) : w > 18 ? 5 : 6; }
  function dansGalion(u, w) { return w >= -21 && w <= 21 && abs(u) <= hwGalion(w); }
  function hwPA(w) { return w > 34 ? max(3, rond(10 - (w - 34) * .5)) : w < -44 ? 8 : 10; }
  function dansPA(u, w) { return w >= -48 && w <= 48 && abs(u) <= hwPA(w); }

  // =====================================================================================
  //  1. LES CHANTIERS (vrais blocs) : ports, radeau, porte-avions, Île du Crâne, galion
  // =====================================================================================
  OC.chantier(function (C) {
    var t0 = Date.now(), v = C.v, S = C.set, B = C.boite, PL = v.PLANKS, WD = v.WOOD, x, y, z, u, w, i;
    var LAMPE = v.LAMP, DORE = v.GOLDLAMP || v.LAMP, NOIR = v.OBSIDIAN || v.BARK, GRIS = v.CONCRETE || v.STONE, TAPIS = v.CARPET || v.SNOW;
    function pilier(x, z, haut) { for (var y = max(1, C.fond(x, z)); y <= haut; y++) S(x, y, z, WD); }
    function lampe(x, z, y0) { S(x, y0, z, WD); S(x, y0 + 1, z, WD); S(x, y0 + 2, z, LAMPE); }
    // des planches au-dessus de la mer (jamais sur la terre des autres), avec des pilotis
    function planches(x0, z0, x1, z1, pas) { for (var z = z0; z <= z1; z++) for (var x = x0; x <= x1; x++) { if (C.type(x, z) !== 1) continue; S(x, 22, z, PL); if (pas && (x - x0) % pas === 0 && (z === z0 || z === z1)) pilier(x, z, 21); } }
    function marches(x, z, dx, dz, y0) { for (var i = 0; i < 3; i++) S(x + dx * i, y0 - i, z + dz * i, WD); }

    // ---- le Port des Coquillages ----
    var PZ = REG.PORT_Z, X0 = 251; for (x = 232; x < 280; x++) if (C.type(x, PZ) === 1) { X0 = x; break; }
    planches(X0 - 14, PZ - 4, X0 + 6, PZ + 4, 0);                       // la passerelle depuis la plage
    planches(X0 + 7, PZ - 8, X0 + 19, PZ + 8, 4);                       // l'esplanade
    planches(X0 + 20, PZ - 1, X0 + 49, PZ + 1, 5);                      // la grande jetée
    [29, 41].forEach(function (d) { planches(X0 + d, PZ - 10, X0 + d + 1, PZ - 2, 4); planches(X0 + d, PZ + 2, X0 + d + 1, PZ + 10, 4); pilier(X0 + d, PZ - 10, 21); pilier(X0 + d + 1, PZ + 10, 21); });
    planches(X0 + 50, PZ - 6, X0 + 51, PZ + 6, 3);
    marches(X0 + 52, PZ, 1, 0, 21);
    [[24, -2], [36, 2], [47, -2]].forEach(function (q) { S(X0 + q[0], 22, PZ + q[1], PL); lampe(X0 + q[0], PZ + q[1], 23); });
    lampe(X0 + 51, PZ - 6, 23); lampe(X0 + 51, PZ + 6, 23); lampe(X0 + 7, PZ - 4, 23); lampe(X0 + 7, PZ + 4, 23);
    // la capitainerie
    var cx0 = X0 + 8, cz0 = PZ - 8;
    B(cx0, 23, cz0, cx0 + 9, 25, cz0 + 5, PL); B(cx0, 23, cz0, cx0 + 9, 23, cz0 + 5, v.BRICK || PL); C.boite(cx0 + 1, 23, cz0 + 1, cx0 + 8, 25, cz0 + 4, 0);
    B(cx0 - 1, 26, cz0 - 1, cx0 + 10, 26, cz0 + 6, v.ROOF); B(cx0, 27, cz0, cx0 + 9, 27, cz0 + 5, v.ROOF); B(cx0 + 1, 28, cz0 + 1, cx0 + 8, 28, cz0 + 4, v.ROOF);
    B(cx0 + 4, 23, cz0 + 5, cx0 + 5, 24, cz0 + 5, 0);                   // la porte (au sud)
    [1, 2, 7, 8].forEach(function (d) { S(cx0 + d, 24, cz0 + 5, v.WINDOW); }); [3, 4, 5, 6].forEach(function (d) { S(cx0 + d, 24, cz0, v.WINDOW); }); S(cx0 + 9, 24, cz0 + 2, v.WINDOW); S(cx0 + 9, 24, cz0 + 3, v.WINDOW);
    S(cx0 + 2, 23, cz0 + 1, PL); S(cx0 + 3, 23, cz0 + 1, PL); S(cx0 + 7, 25, cz0 + 2, LAMPE); if (v.BOARD) S(cx0 + 5, 24, cz0 + 1, v.BOARD);
    for (y = 29; y <= 34; y++) S(cx0 + 2, y, cz0 + 2, WD); B(cx0 + 3, 33, cz0 + 2, cx0 + 5, 34, cz0 + 2, TAPIS); S(cx0 + 2, 35, cz0 + 2, LAMPE);
    // le kiosque de Mamie Bernique
    var kx = X0 + 8, kz = PZ + 5;
    [[0, 0], [8, 0], [0, 3], [8, 3]].forEach(function (q) { B(kx + q[0], 23, kz + q[1], kx + q[0], 25, kz + q[1], WD); });
    for (x = kx - 1; x <= kx + 9; x++) for (z = kz - 1; z <= kz + 4; z++) if (C.type(x, z) === 1) S(x, 26, z, (x - kx) % 2 ? v.SNOW : TAPIS);
    B(kx + 1, 23, kz + 1, kx + 7, 23, kz + 1, PL);
    // des caisses et des tonneaux
    [[19, -8, 1], [19, -7, 2], [18, -8, 1], [19, 8, 2], [18, 8, 1], [19, 7, 1], [12, 1, 1]].forEach(function (q, n) { for (var k = 0; k < q[2]; k++) S(X0 + q[0], 23 + k, PZ + q[1], n % 2 ? WD : PL); });
    C.poi.port = { x0: X0, z: PZ };

    // ---- le Port des Sables ----
    var SZ = REG.SABLE_Z, SX = 501; for (x = 480; x < 540; x++) if (C.type(x, SZ) === 1) { SX = x; break; }
    planches(SX, SZ - 1, SX + 21, SZ + 1, 5); planches(SX + 20, SZ - 4, SX + 21, SZ + 4, 2); marches(SX + 22, SZ, 1, 0, 21);
    lampe(SX + 21, SZ - 4, 23); lampe(SX + 21, SZ + 4, 23); S(SX + 6, 22, SZ + 2, PL); lampe(SX + 6, SZ + 2, 23); S(SX + 2, 23, SZ + 1, WD); S(SX + 3, 23, SZ + 1, PL);
    C.poi.sable = { x: SX, z: SZ };

    // ---- le radeau du Circuit des Bouées ----
    var RX = REG.BOUEES.x, RZ = REG.BOUEES.z;
    B(RX - 4, 20, RZ - 3, RX + 4, 20, RZ + 3, WD); B(RX - 4, 21, RZ - 3, RX + 4, 21, RZ + 3, PL);
    S(RX + 5, 20, RZ, WD); S(RX + 6, 19, RZ, WD); S(RX + 7, 18, RZ, WD);
    [-4, 4].forEach(function (d) { B(RX + d, 22, RZ + 3, RX + d, 26, RZ + 3, WD); S(RX + d, 27, RZ + 3, LAMPE); });
    for (x = RX - 3; x <= RX + 3; x++) { S(x, 26, RZ + 3, (x & 1) ? v.SNOW : NOIR); S(x, 25, RZ + 3, (x & 1) ? NOIR : v.SNOW); }
    S(RX + 4, 22, RZ - 3, PL); S(RX + 4, 22, RZ - 2, WD);

    // ---- le porte-avions (l'ancien, en blocs : seulement si le grand navire de navire-plan.js n'est pas là) ----
    if (!OC.navireModele) {
    var CX = PA.x, CZ = PA.z, ROUTE = v.ROAD || GRIS, h;
    for (w = -48; w <= 48; w++) {
      h = hwPA(w);
      for (u = -h - 2; u <= h + 2; u++) {
        x = CX + u; z = CZ + w;
        var pont = ROUTE; if (u === 0 && w > -46 && w < 44 && (w & 3) < 2) pont = v.SNOW; else if (abs(u) === 7 && w > -46 && w < 34) pont = v.SNOW; else if (abs(u) === h + 2 || w === -48 || w === 48) pont = v.GOLD || v.SNOW;
        S(x, 27, z, pont);
        if (abs(u) > h) continue;
        var bord = !dansPA(u - 1, w) || !dansPA(u + 1, w) || !dansPA(u, w - 1) || !dansPA(u, w + 1);
        if (bord) { for (y = 18; y <= 26; y++) S(x, y, z, y === 21 ? (v.BRICK || GRIS) : GRIS); } else S(x, 21, z, GRIS);
      }
    }
    for (w = -40; w <= 30; w += 10) { S(CX - 5, 26, CZ + w, LAMPE); S(CX + 5, 26, CZ + w, LAMPE); }
    for (w = -36; w <= 28; w += 2) S(CX, 21, CZ + w, v.SNOW);            // la ligne du hangar
    B(CX - 10, 22, CZ - 2, CX - 10, 24, CZ + 2, 0);                     // la grande porte du hangar (côté ponton, à l'ouest)
    B(CX - 15, 20, CZ - 8, CX - 11, 20, CZ + 8, GRIS); B(CX - 15, 21, CZ - 8, CX - 11, 21, CZ + 8, PL);     // le ponton
    S(CX - 13, 20, CZ - 9, WD); S(CX - 13, 19, CZ - 10, WD); S(CX - 13, 18, CZ - 11, WD); S(CX - 15, 22, CZ - 8, WD); S(CX - 15, 23, CZ - 8, LAMPE); S(CX - 15, 22, CZ + 8, WD); S(CX - 15, 23, CZ + 8, LAMPE);
    for (i = 1; i <= 6; i++) { B(CX + 8, 22, CZ + 10 + i, CX + 9, 21 + i, CZ + 10 + i, i === 6 ? ROUTE : GRIS); if (i < 6) B(CX + 8, 27, CZ + 10 + i, CX + 9, 27, CZ + 10 + i, 0); }   // l'escalier du hangar au pont
    [[-8, -20], [-8, -19], [-7, -20], [7, -30], [8, -30], [-8, 24], [6, 26]].forEach(function (q, n) { S(CX + q[0], 22, CZ + q[1], n % 2 ? WD : PL); }); S(CX - 8, 23, CZ - 20, PL);
    // la tour de contrôle
    B(CX + 8, 28, CZ - 12, CX + 12, 33, CZ + 2, GRIS); B(CX + 8, 31, CZ - 11, CX + 8, 31, CZ + 1, v.WINDOW); B(CX + 9, 31, CZ + 2, CX + 11, 31, CZ + 2, v.WINDOW); B(CX + 9, 31, CZ - 12, CX + 11, 31, CZ - 12, v.WINDOW);
    B(CX + 8, 34, CZ - 9, CX + 12, 36, CZ - 1, GRIS); B(CX + 8, 35, CZ - 8, CX + 8, 35, CZ - 2, v.WINDOW); B(CX + 9, 35, CZ - 1, CX + 11, 35, CZ - 1, v.WINDOW); B(CX + 9, 35, CZ - 9, CX + 11, 35, CZ - 9, v.WINDOW); B(CX + 12, 35, CZ - 8, CX + 12, 35, CZ - 2, v.WINDOW);
    B(CX + 8, 37, CZ - 9, CX + 12, 37, CZ - 1, v.SNOW); for (y = 38; y <= 43; y++) S(CX + 10, y, CZ - 5, GRIS); S(CX + 10, 44, CZ - 5, LAMPE);
    B(CX + 8, 28, CZ - 4, CX + 8, 29, CZ - 4, v.GATE || NOIR);
    }
    C.poi.pa = { x: PA.x, z: PA.z };

    // ---- l'Île du Crâne : le rocher en forme de crâne ----
    var IX = ILE.x, IZ = ILE.z; C.poser(IX - 8, IZ - 8, IX + 8, IZ + 8);
    var yb = C.fond(IX, IZ), rnd = C.hasard(4242), dx, dy, dz;
    for (dx = -6; dx <= 6; dx++) for (dz = -7; dz <= 7; dz++) for (dy = -3; dy <= 11; dy++) {
      var plein;
      if (dy <= 3) plein = abs(dz) <= 4 && dx >= -3 && dx <= 5; else { var a = dx / 5.7, b = dz / 6.7, c = (dy - 7) / 4.9; plein = a * a * a * a + b * b * b * b + c * c * c * c <= 1; }
      if (!plein) continue;
      var id = v.STONE; if (dy === 11 || (dy > 8 && rnd() < .25)) id = v.MOSS || v.STONE;
      if (dy >= 6 && dy <= 8 && abs(dz) >= 2 && abs(dz) <= 4) { if (dx >= 3) id = 0; else if (dx === 2) id = dy === 7 && abs(dz) === 3 ? DORE : NOIR; }      // les yeux (une lueur dorée au fond)
      if (dy >= 4 && dy <= 5 && dz === 0 && dx >= 4) id = 0;                                                             // le nez
      if (dy >= 0 && dy <= 2 && abs(dz) <= 2 && dx >= 0) id = dx === 0 && dz === 0 && dy === 2 ? DORE : 0;                // la bouche : une petite grotte
      if (dx === 5 && dy === 3 && abs(dz) <= 4 && (dz & 1)) id = v.SNOW;                                                 // les dents
      if (dx === 5 && dy === 0 && abs(dz) === 2) id = v.SNOW;
      if (dy < 0 && C.get(IX + dx, yb + dy, IZ + dz)) continue;
      S(IX + dx, yb + dy, IZ + dz, id);
    }
    C.creux(IX, yb, IZ - 2, IX + 5, yb + 2, IZ + 2);
    C.poi.crane = { x: IX, y: yb, z: IZ };
    // le ponton de l'île
    planches(IX + 38, IZ - 1, GX - 7, IZ + 1, 5); marches(GX - 22, IZ + 2, 0, 1, 21); lampe(GX - 8, IZ - 2, 22); S(GX - 8, 22, IZ - 2, PL); lampe(GX - 30, IZ + 2, 22); S(GX - 30, 22, IZ + 2, PL);

    // ---- le galion en blocs, amarré au ponton (la proue au nord) ----
    C.sec(GX - 7, 18, GZ - 22, GX + 7, 21, GZ + 22);
    for (w = -21; w <= 21; w++) {
      h = hwGalion(w);
      for (u = -h; u <= h; u++) {
        x = GX + u; z = GZ + w;
        var bd = !dansGalion(u - 1, w) || !dansGalion(u + 1, w) || !dansGalion(u, w - 1) || !dansGalion(u, w + 1), haut = w <= -13 ? 25 : w >= 10 ? 27 : 23;
        S(x, 18, z, v.BARK || NOIR);
        if (bd) {
          for (y = 19; y <= haut; y++) S(x, y, z, y === 22 ? (v.BRICK || NOIR) : y === haut ? (v.BARK || NOIR) : NOIR);
          if (w >= 10 && w < 21 && (w & 1) && abs(u) === h) S(x, 24, z, v.WINDOW);
          if (w === 21 && abs(u) <= 3) { S(x, 24, z, v.WINDOW); S(x, 26, z, v.GOLD || NOIR); }
          if (abs(w) <= 1 && u === -h) S(x, 23, z, 0);                    // la coupée : on monte à bord depuis le ponton
        } else {
          S(x, 22, z, PL);
          if (w <= -13) { S(x, 23, z, PL); S(x, 24, z, PL); }             // le gaillard d'avant
          if (w >= 10) S(x, 26, z, PL);                                  // la dunette (le toit de la cabine)
          if (w === 10) for (y = 23; y <= 25; y++) S(x, y, z, u === 0 && y < 25 ? 0 : abs(u) === 3 && y === 24 ? v.WINDOW : (v.BARK || PL));   // la façade de la cabine et sa porte
          if (w === 10 && !(u === -5 || u === -4)) S(x, 27, z, v.BARK || PL);
          if (w === 11) for (y = 19; y <= 21; y++) S(x, y, z, u === 0 && y < 21 ? (v.GATE || v.GOLDBRICK) : v.GOLDBRICK);                      // le mur de la salle du trésor
        }
      }
    }
    for (u = -4; u <= 4; u++) S(GX + u, 23, GZ - 12, PL);                 // la marche du gaillard
    for (i = 0; i < 3; i++) for (u = -5; u <= -4; u++) B(GX + u, 23, GZ + 7 + i, GX + u, 23 + i, GZ + 7 + i, PL);   // l'escalier de la dunette
    for (i = 0; i < 3; i++) for (u = 3; u <= 4; u++) { S(GX + u, 22, GZ + 5 + i, 0); B(GX + u, 19, GZ + 5 + i, GX + u, 21 - i, GZ + 5 + i, PL); }   // l'écoutille et l'escalier de la cale
    [[0, -10, 19, 38], [0, 1, 19, 42], [0, 15, 23, 36]].forEach(function (q) { for (var y = q[2]; y <= q[3]; y++) S(GX + q[0], y, GZ + q[1], WD); });   // les mâts
    for (u = -1; u <= 1; u++) for (w = 0; w <= 2; w++) if (u || w !== 1) S(GX + u, 35, GZ + w, PL);                     // la hune
    [[-5, -3, 1], [-5, -4, 2], [5, -6, 1], [4, -6, 1], [5, -7, 2], [-5, 9, 1], [5, 9, 2], [-4, -11, 1]].forEach(function (q) { for (var k = 0; k < q[2]; k++) S(GX + q[0], 19 + k, GZ + q[1], WD); });   // tonneaux de la cale
    [[-5, -8], [5, -8], [-5, 2], [5, 2], [0, 16], [-4, 9]].forEach(function (q) { S(GX + q[0], 21, GZ + q[1], DORE); });
    [[-4, 19, 2], [-3, 19, 1], [4, 19, 2], [3, 19, 1], [-4, 16, 1], [4, 15, 1]].forEach(function (q) { for (var k = 0; k < q[2]; k++) S(GX + q[0], 19 + k, GZ + q[1], v.GOLD || v.GOLDBRICK); }); if (v.DIAMOND) S(GX + 4, 20, GZ + 15, v.DIAMOND);
    S(GX + 3, 23, GZ + 14, PL); S(GX + 3, 23, GZ + 15, PL); S(GX - 4, 23, GZ + 18, TAPIS); S(GX - 4, 23, GZ + 19, TAPIS); S(GX - 3, 23, GZ + 18, TAPIS); S(GX - 3, 23, GZ + 19, TAPIS); S(GX + 2, 25, GZ + 16, DORE); if (v.BOARD) S(GX + 4, 24, GZ + 20, v.BOARD);
    S(GX - 4, 28, GZ + 21, DORE); S(GX + 4, 28, GZ + 21, DORE); S(GX + 4, 23, GZ + 1, WD);
    C.poi.galion = { x: GX, z: GZ, porte: [[GX, 19, GZ + 11], [GX, 20, GZ + 11]], gate: v.GATE || v.GOLDBRICK };
    OC.bateauxMs = Date.now() - t0;
  }, 30);

  // =====================================================================================
  //  2. LES MODÈLES (des boîtes fusionnées par K.Ln, l'avant vers -z, y = 0 à la surface de l'eau)
  // =====================================================================================
  var BOIS = 0x8a5c32, BOIS2 = 0xc89a5a, FER = 0x30343c, BLANC = 0xf4f4f4;
  // les modèles détaillés (modeles-hd.js) ; s'ils manquent ou échouent, on garde ceux en boîtes ci-dessous
  function hd(nom, a) { var H = window.MCModeles; if (!H || !H.REG.ACTIF) return null; try { return H[nom].apply(H, a); } catch (e) { console.warn('modele ' + nom, e); return null; } }
  function mBarque(K, c1, c2, moteur) {
    var h = hd('barque', [K, c1, c2, moteur]); if (h) return h;
    var g = new K.Group(), b = [[1.5, .25, 3.6, 0, -.1, .2, BOIS], [.18, .75, 3.8, -.85, .28, .2, c1], [.18, .75, 3.8, .85, .28, .2, c1], [1.5, .75, .18, 0, .28, 2.1, c1],
      [1.3, .75, .5, 0, .28, -1.9, c1], [.9, .78, .5, 0, .3, -2.35, c1], [.45, .8, .45, 0, .33, -2.75, c1], [.22, .1, 3.9, -.85, .7, .2, c2], [.22, .1, 3.9, .85, .7, .2, c2], [1.9, .1, .22, 0, .7, 2.1, c2], [1, .1, .5, 0, .72, -2.2, c2],
      [1.5, .1, .45, 0, .42, .9, BOIS2], [1.5, .1, .45, 0, .42, -.7, BOIS2], [.5, .5, .12, .97, .4, .9, 0xff7a2a], [.3, .3, .14, .97, .4, .9, BLANC], [.2, .2, .2, 0, .9, -2.75, 0xffd34d]];
    if (moteur !== false) b.push([.4, .5, .34, 0, .8, 2.32, FER], [.12, .8, .12, 0, .1, 2.42, FER], [.44, .12, .38, 0, 1.08, 2.32, 0xd23b3b], [.06, .06, .7, -.2, 1, 1.9, FER]);
    else b.push([.08, .08, 2.6, -1.05, .82, .1, BOIS2, 0, .12, 0], [.08, .08, 2.6, 1.05, .82, .1, BOIS2, 0, -.12, 0], [.2, .04, .5, -1.2, .8, 1.5, BOIS2], [.2, .04, .5, 1.2, .8, 1.5, BOIS2]);
    K.Ln(g, b); return g;
  }
  // une voile faite de bandes : large en bas, pointue en haut, un peu bombée (on la gonfle en changeant scale.x)
  function bandes(n, bas0, pas, long0, moins, sens, coul, coul2) { var b = []; for (var i = 0; i < n; i++) { var L = max(.3, long0 - i * moins), ventre = .42 * sin(PI * (i + .6) / (n + .4)); b.push([.06, pas + .02, L, ventre, bas0 + i * pas, sens * (L / 2 + .18), i === 2 && coul2 ? coul2 : coul, 0, sens * .1, 0]); } return b; }
  function mVoilier(K, mem) {
    var h = hd('voilier', [K, mem]); if (h) return h;
    var g = new K.Group(), BL = 0x2a6ac8;
    K.Ln(g, [[2.2, .95, 5, 0, .12, .3, BLANC], [1.8, .95, .9, 0, .14, -2.6, BLANC], [1.25, .93, .8, 0, .17, -3.4, BLANC], [.65, .9, .7, 0, .2, -4.05, BLANC], [1.9, .85, .5, 0, .17, 3, BLANC],
      [2.26, .18, 5.02, 0, .42, .3, BL], [1.86, .18, .92, 0, .42, -2.6, BL], [1.3, .18, .82, 0, .42, -3.4, BL], [2, .08, 5.6, 0, .62, 0, BOIS2], [1.4, .55, 1.9, 0, .92, .3, BLANC], [1.44, .22, 1.3, 0, 1, .3, 0x2a4a6a], [1.5, .06, 2, 0, 1.22, .3, BL],
      [.2, 1.1, 1.6, 0, -.8, .3, 0x1c2a44], [.12, .9, .5, 0, -.5, 3.1, 0x1c2a44], [.08, .08, 1.2, 0, .95, 2.5, BOIS], [.16, 8.2, .16, 0, 4.7, -.6, BOIS2], [.12, .12, 3.9, 0, 1.95, 1.4, BOIS2], [.1, .1, 1.6, 0, .75, -4.9, BOIS2],
      [.06, .5, .06, -1, .9, 2.9, FER], [.06, .5, .06, 1, .9, 2.9, FER], [2.1, .05, .05, 0, 1.15, 2.9, FER], [.06, .5, .06, -.55, .9, -3.4, FER], [.06, .5, .06, .55, .9, -3.4, FER],
      [.05, .3, .7, 0, 8.6, -.2, 0xd23b3b], [.5, .5, .12, 1.12, .5, 1.6, 0xff7a2a]]);
    var vo = new K.Group(); vo.position.set(0, 0, -.6); K.Ln(vo, bandes(6, 2.6, 1, 3.7, .6, 1, 0xfdfdf6, 0x7fc8ff).concat(bandes(5, 1.5, 1.1, 3.4, .66, -1, 0xfdfdf6, 0xff8a6a))); g.add(vo); mem.voiles = vo;
    return g;
  }
  function mCourse(K, c1, mem) {
    var h = hd('course', [K, c1, mem]); if (h) return h;
    var g = new K.Group(), J = 0xffd34d;
    K.Ln(g, [[2, .62, 3.7, 0, .12, .9, c1], [1.7, .58, 1, 0, .15, -1.35, c1], [1.3, .52, .9, 0, .18, -2.25, c1], [.82, .44, .8, 0, .21, -3.05, c1], [.36, .36, .6, 0, .24, -3.7, c1],
      [1.8, .08, 3.5, 0, .46, .9, BLANC], [1.5, .08, 1, 0, .46, -1.35, BLANC], [1.1, .08, .9, 0, .46, -2.25, BLANC], [.34, .1, 6.6, 0, .49, -.5, c1], [1.5, .5, .1, 0, .78, -.1, 0x7fd8ff, -.5, 0, 0], [1.6, .12, .5, 0, .56, .05, FER],
      [.5, .5, .5, -.45, .72, .8, FER], [.5, .5, .5, .45, .72, .8, FER], [.5, .6, .12, -.45, .98, 1.08, c1], [.5, .6, .12, .45, .98, 1.08, c1],
      [.55, .75, .7, -.52, .62, 2.55, FER], [.55, .75, .7, .52, .62, 2.55, FER], [.6, .14, .76, -.52, 1.02, 2.55, 0xc8ccd4], [.6, .14, .76, .52, 1.02, 2.55, 0xc8ccd4], [.14, .9, .14, -.52, -.1, 2.95, FER], [.14, .9, .14, .52, -.1, 2.95, FER],
      [.1, .7, .1, -.9, .85, 2.2, c1], [.1, .7, .1, .9, .85, 2.2, c1], [2.2, .08, .6, 0, 1.24, 2.25, c1], [.06, .28, 1.6, -1.01, .22, .3, J], [.06, .28, 1.6, 1.01, .22, .3, J], [.06, .2, 1, -1.01, .22, 1.6, 0xff8a1a], [.06, .2, 1, 1.01, .22, 1.6, 0xff8a1a],
      [.3, .3, .3, 0, .55, -3.3, J]]);
    void mem; return g;
  }
  function mPatrouilleur(K, mem) {
    var h = hd('patrouilleur', [K, mem]); if (h) return h;
    var g = new K.Group(), G = 0x8a929c, G2 = 0xa8b0ba, G3 = 0x5a626c;
    K.Ln(g, [[3.2, 1.3, 7, 0, .35, 1.2, G], [2.8, 1.3, 1.4, 0, .38, -2.9, G], [2.1, 1.3, 1.3, 0, .42, -4.1, G], [1.3, 1.25, 1.1, 0, .46, -5.1, G], [.6, 1.2, .8, 0, .5, -5.9, G],
      [3.24, .34, 7.02, 0, -.2, 1.2, 0x8a2a2a], [2.84, .34, 1.42, 0, -.2, -2.9, 0x8a2a2a], [2.14, .34, 1.32, 0, -.2, -4.1, 0x8a2a2a], [3, .08, 6.8, 0, 1.02, 1.2, G3], [2.6, .08, 1.4, 0, 1.02, -2.9, G3], [1.9, .08, 1.3, 0, 1.02, -4.1, G3],
      [2.4, 1.3, 3.2, 0, 1.7, 1.4, G2], [2, 1, 2, 0, 2.85, 1, G2], [2.04, .42, 2.04, 0, 2.98, 1, 0x1c3a5a], [2.2, .1, 2.2, 0, 3.4, 1, G3], [.8, 1, 1, 0, 2.8, 2.7, G3], [.84, .2, 1.04, 0, 3.2, 2.7, 0x222630],
      [.14, 2.4, .14, 0, 4.6, 1.3, G3], [1, .08, .08, 0, 5.2, 1.3, G3], [.2, .2, .2, 0, 5.85, 1.3, 0xff5a3a],
      [.06, .6, .06, -1.5, 1.35, 4.5, G3], [.06, .6, .06, 1.5, 1.35, 4.5, G3], [.06, .6, .06, -1.5, 1.35, 3.2, G3], [.06, .6, .06, 1.5, 1.35, 3.2, G3], [3.06, .05, .05, 0, 1.65, 4.55, G3], [.05, .05, 1.4, -1.5, 1.65, 3.85, G3], [.05, .05, 1.4, 1.5, 1.65, 3.85, G3],
      [.9, .5, 1.3, -.7, 1.3, 3.8, 0xff7a2a], [.8, .5, .8, .8, 1.3, 3.7, 0x4a6a3a], [.08, 1.2, .08, 0, 1.7, 4.6, G3], [.05, .5, .8, 0, 2.05, 5, 0x2a6ac8], [.05, .25, .8, 0, 1.92, 5, BLANC],
      [.06, .5, 1.2, -1.63, .7, -1.2, BLANC], [.06, .5, 1.2, 1.63, .7, -1.2, BLANC], [.07, .5, .2, -1.63, .7, -.2, BLANC], [.07, .5, .2, 1.63, .7, -.2, BLANC]]);
    var t = new K.Group(); t.position.set(0, 1.06, -2.7); K.Ln(t, [[1.3, .5, 1.3, 0, .25, 0, G3], [1, .5, 1.1, 0, .72, .05, G], [.24, .24, 2.3, 0, .74, -1.5, FER], [.34, .34, .36, 0, .74, -2.6, FER], [.2, .2, .2, .35, 1.05, .2, 0xff5a3a]]); g.add(t); mem.tour = t;
    var r = new K.Group(); r.position.set(0, 4.2, 1.3); K.Ln(r, [[1.5, .14, .3, 0, 0, 0, G2], [.2, .3, .2, 0, -.2, 0, G3]]); g.add(r); mem.radar = r;
    return g;
  }
  // une voile de pirate : des bandes noires de longueurs inégales (déchirée), avec des pièces rouges
  function voilePirate(b, y0, z, larg, haut, e) { var N = 0x24222c, n = 5, F = [1, .78, .95, .66, .9]; b.push([larg + .8 * e, .26 * e, .26 * e, 0, y0, z, 0x6a4a2a]); for (var i = 0; i < n; i++) { var hh = haut * F[(i + abs(rond(z))) % 5], x = (i - 2) * larg / n; b.push([larg / n + .02, hh, .1, x, y0 - hh / 2, z - .05, i % 2 ? N : 0x2c2a36]); } b.push([larg * .14, larg * .14, .12, -larg * .22, y0 - haut * .45, z - .06, 0x9a2020], [larg * .1, larg * .1, .12, larg * .25, y0 - haut * .25, z - .06, 0x5a5666]); }
  function teteDeMort(b, y, z, e) { b.push([.08, 1.9 * e, 2.6 * e, 0, y, z, 0x16141c], [.12, .8 * e, .9 * e, 0, y + .2 * e, z, BLANC], [.12, .32 * e, .56 * e, 0, y - .32 * e, z, BLANC], [.14, .24 * e, .22 * e, 0, y + .24 * e, z - .2 * e, 0x16141c], [.14, .24 * e, .22 * e, 0, y + .24 * e, z + .2 * e, 0x16141c], [.11, .14 * e, 1.9 * e, 0, y - .45 * e, z, BLANC, .5, 0, 0], [.11, .14 * e, 1.9 * e, 0, y - .45 * e, z, BLANC, -.5, 0, 0]); }
  function mGalion(K, mem) {
    var h = hd('galion', [K, mem]); if (h) return h;
    var g = new K.Group(), N = 0x1c1a22, N2 = 0x2a2732, R = 0x9a2020, OR = 0xd9a521, BO = 0x6a4a2a, b = [];
    b.push([6, 2.8, 15, 0, .8, 1.5, N], [5.2, 1.6, 15, 0, -1, 1.5, N2], [5.4, 2.8, 2, 0, .85, -6.9, N], [4.4, 2.8, 1.8, 0, .9, -8.7, N], [3.2, 2.7, 1.6, 0, .95, -10.3, N], [1.8, 2.6, 1.4, 0, 1, -11.7, N], [.7, 2.4, 1, 0, 1.1, -12.8, N],
      [6.06, .36, 15.02, 0, 1.55, 1.5, R], [5.46, .36, 2.02, 0, 1.55, -6.9, R], [4.46, .36, 1.82, 0, 1.55, -8.7, R],
      [6.2, 2.4, 5.2, 0, 3.4, 7, N], [6.3, .3, 5.4, 0, 4.7, 7, OR], [6.24, 1, .2, 0, 3.4, 9.62, OR], [1, .7, .1, -1.7, 3.45, 9.74, 0xffe08a], [1, .7, .1, 0, 3.45, 9.74, 0xffe08a], [1, .7, .1, 1.7, 3.45, 9.74, 0xffe08a],
      [5.2, 1.3, 3.6, 0, 2.85, -7.2, N], [5.3, .2, 3.7, 0, 3.55, -7.2, OR], [5.6, .12, 11, 0, 2.26, .5, BO], [.2, .7, 11, -2.9, 2.55, .5, N], [.2, .7, 11, 2.9, 2.55, .5, N],
      [.42, 15, .42, 0, 9.6, 1.5, BO], [.36, 12, .36, 0, 8.2, -5.5, BO], [.32, 10, .32, 0, 9.6, 7.5, BO], [1.5, .5, 1.5, 0, 13.4, 1.5, BO], [.3, .3, 6.4, 0, 3.7, -14.6, BO, .18, 0, 0],
      [.4, .55, .4, -2.6, 5.3, 9.3, 0xffd34d], [.4, .55, .4, 2.6, 5.3, 9.3, 0xffd34d], [.1, 1.3, 1.3, 0, 5.5, 6.2, BO], [.5, .5, .5, 0, 4.95, 6.2, BO],
      [.12, .6, .6, -2.74, 2, -6.6, BLANC], [.12, .6, .6, 2.74, 2, -6.6, BLANC], [.14, .3, .3, -2.76, 2, -6.7, R], [.14, .3, .3, 2.76, 2, -6.7, R]);
    [-8.4, -9.2, -10].forEach(function (z, i) { var x = 2.3 - i * .55; b.push([.14, .5, .4, -x, .9, z, BLANC], [.14, .5, .4, x, .9, z, BLANC]); });
    [-3, 0, 3, 6].forEach(function (z) { b.push([.1, .7, .8, -3.03, 1, z, OR], [.1, .7, .8, 3.03, 1, z, OR], [1.1, .32, .32, -3.4, 1, z, FER], [1.1, .32, .32, 3.4, 1, z, FER]); });
    voilePirate(b, 12, 1.1, 9, 7.5, 1); voilePirate(b, 16.4, 1.1, 6, 3.4, .8); voilePirate(b, 11.6, -5.9, 7.4, 6.4, 1); voilePirate(b, 12.6, 7.1, 6, 5.4, 1);
    teteDeMort(b, 18.1, 2.9, 1);
    K.Ln(g, b);
    var dr = new K.Group(); K.Ln(dr, [[.12, 3.4, .12, 0, 6.3, 9.3, BO], [.06, 1.5, 2.2, 0, 7.2, 10.45, BLANC]]); dr.visible = false; g.add(dr); mem.blanc = dr;
    return g;
  }
  function mPerroquet(K, e) {
    var g = new K.Group(), r = new K.Group(); e = e || 1.5; r.scale.setScalar(e); g.add(r);
    K.Ln(r, [[.22, .3, .22, 0, .27, 0, 0x2fb84a], [.2, .2, .2, 0, .5, -.04, 0xd23b3b], [.08, .1, .14, 0, .47, -.18, 0xffd34d], [.06, .24, .2, -.14, .27, .02, 0x2a6ac8], [.06, .24, .2, .14, .27, .02, 0x2a6ac8], [.1, .08, .32, 0, .12, .2, 0xd23b3b],
      [.05, .05, .03, -.07, .53, -.15, 0x14101c], [.05, .05, .03, .07, .53, -.15, 0x14101c], [.05, .12, .05, -.06, .06, 0, 0xffd34d], [.05, .12, .05, .06, .06, 0, 0xffd34d], [.12, .06, .1, 0, .63, -.02, 0xffd34d]]);
    g.userData = { height: .8 * e }; return g;
  }
  function mBouee(K, c) { var g = new K.Group(); K.Ln(g, [[1, .6, 1, 0, .05, 0, c || 0xd23b3b], [.7, .5, .7, 0, .6, 0, BLANC], [.16, 1.3, .16, 0, 1.4, 0, 0x8a929c], [.36, .36, .36, 0, 2.2, 0, 0xffd34d], [.05, .4, .6, 0, 1.7, .36, c || 0xd23b3b]]); return g; }
  function mTonneau(K) { var g = new K.Group(); K.Ln(g, [[.9, 1.1, .9, 0, .3, 0, BOIS], [.96, .1, .96, 0, 0, 0, FER], [.96, .1, .96, 0, .6, 0, FER], [.74, .06, .74, 0, .87, 0, BLANC], [.44, .07, .44, 0, .88, 0, 0xd23b3b], [.1, 1, .1, 0, 1.3, 0, BOIS2], [.05, .4, .6, 0, 1.6, .32, 0xd23b3b]]); return g; }
  function mCible(K) { var g = new K.Group(); K.Ln(g, [[2.6, .4, 2.6, 0, .05, 0, 0xff7a2a], [.2, 2.8, .2, 0, 1.6, 0, 0x8a929c], [2.4, 2.4, .14, 0, 2.2, 0, BLANC], [1.6, 1.6, .16, 0, 2.2, 0, 0xd23b3b], [.8, .8, .18, 0, 2.2, 0, BLANC], [.3, .3, .2, 0, 2.2, 0, 0xd23b3b], [.14, 2.4, 2.4, 0, 2.2, 0, BLANC], [.16, 1.6, 1.6, 0, 2.2, 0, 0xd23b3b], [.18, .8, .8, 0, 2.2, 0, BLANC]]); return g; }
  function mCroix(K) { var g = new K.Group(); K.Ln(g, [[1.6, .06, .34, 0, .04, 0, 0xd23b3b, 0, .785, 0], [1.6, .06, .34, 0, .04, 0, 0xd23b3b, 0, -.785, 0]]); g.add(K.beam(0xff5a3a, 5, .25)); return g; }

  // =====================================================================================
  //  3. LE MODULE
  // =====================================================================================
  var M = { bateaux: [], tmp: null, t: 0 }, TV = null;
  var JACASSE = ["Crôa ! À l'abordage... du goûter !", "Jacasse veut un biscuit ! Deux biscuits ! TOUS les biscuits !", "Le capitaine ronfle comme une corne de brume, crôa !", "Tribord ! Bâbord ! Heu... c'est lequel, déjà ?", "Mille sabords de sardines !", "Qui a mangé mon biscuit ? C'est Tibia ! C'est toujours Tibia !", "Crôa ! Le trésor est caché sous... oups, c'est un secret !", "Hissez la grand-voile ! Non, pas celle-là, elle a des trous !"];
  var mod = OC.module({
    id: 'bateaux',
    etat: function () { return { v: 1, port: 0, bal: [0, 0, 0], perro: 0, ami: 0, pm: 0, pmA: 0, fin: 0, coffre: 0, crane: 0, am: 0, course: { record: 0, med: 0, n: 0 }, vu: {} }; },
    init: function (O) { init(O); },
    sync: function (O) { sync(O); },
    update: function (dt, O) { update(dt, O); }
  });
  function S() { return mod.s; }

  // ---------- les bateaux : la vie à bord (houle, gîte, écume, sillage, voiles, canon) ----------
  function vie(b, dt, inp, conduit, O) {
    var d = b.d, g = O.game, v = b.speed, r = min(1, v / d.vitesse), t = O.t, mr = b.model.rotation, mp = b.model.position, m = b.mem, fx = -sin(b.yaw), fz = -cos(b.yaw), vf = b.vel.x * fx + b.vel.z * fz;
    var ph = t * 1.2 + b.pos.x * .19 + b.pos.z * .23;
    mr.x += sin(ph) * (d.tang || .03) * (1 + r * 1.2) + (vf > 0 ? (d.cabre2 || 0) * r : 0) + (m.recul || 0);
    mr.z += cos(ph * .83) * (d.roul || .03);
    mp.y += sin(ph + .8) * .06 + (d.leve || 0) * r * r;
    if (m.recul) m.recul = max(0, m.recul - dt * .5);
    if (m.voiles) {
      var gonfle = .22 + .9 * r + (r < .15 ? sin(t * 7) * .07 : sin(t * 2.3) * .04);
      m.voiles.scale.x += (gonfle - m.voiles.scale.x) * min(1, dt * 3); m.voiles.rotation.y += ((.2 - b.yawRate * .35) * (.3 + r) - m.voiles.rotation.y) * min(1, dt * 2); mr.z -= .13 * r;
      if (conduit && r > .45 && (m.vague = (m.vague || 0) - dt) < 0) { m.vague = 2.2 + Math.random() * 2; O.son('wave', { vol: .22, pitch: 1.25 }); }
    }
    if (m.radar) m.radar.rotation.y = t * 2.2;
    if (m.tour) {
      var cd = b.camDir, ay = conduit ? angle(Math.atan2(-cd.x, -cd.z) - b.yaw) : 0; m.tour.rotation.y += angle(ay - m.tour.rotation.y) * min(1, dt * 7); m.cd = (m.cd || 0) - dt;
      if (conduit && inp.mouse.left && m.cd <= 0 && O.I.mode === 'playing') {
        m.cd = REG.CANON.cadence; var a = b.yaw + m.tour.rotation.y, dx = -sin(a), dz = -cos(a), dy = max(-.2, min(.55, cd.y + .16)), x0 = b.pos.x + fx * 2.7 + dx * 2.8, z0 = b.pos.z + fz * 2.7 + dz * 2.8;
        O.tir({ x: x0, y: MER + 1.9, z: z0, dx: dx, dy: dy, dz: dz, vitesse: REG.CANON.vitesse, dmg: REG.CANON.degats, zone: REG.CANON.zone, gravite: 7, taille: .34, couleur: 0x30343c, vie: 4 });
        O.son('shot', { pitch: .5 }); TV.set(x0, MER + 1.9, z0); if (g.effects.puff) g.effects.puff(TV, { n: 3, color: 0xfff0c0, size: .5, grow: 2, life: .35, rise: .4, spread: .3, alpha: .8 });
        b.vel.x -= dx * 1.1; b.vel.z -= dz * 1.1; m.recul = .05; if (g.effects.addShake) g.effects.addShake(.1);
      }
    }
    // l'écume à l'étrave, et la gerbe derrière les bateaux rapides
    if (b.model.visible && v > 3 && !(window.MCSillage && MCSillage.pret) && g.effects.puff && Math.random() < dt * (5 + r * (d.ecume || 10))) {
      var cote = Math.random() < .5 ? -1 : 1, L = d.long * .34;
      TV.set(b.pos.x + fx * L + cos(b.yaw) * cote * d.large * .45, MER + .15, b.pos.z + fz * L - sin(b.yaw) * cote * d.large * .45);
      g.effects.puff(TV, { n: 1, color: 0xffffff, size: .25 + r * .45, grow: 1 + r, life: .55 + r * .5, rise: .3 + r * 1.5, spread: .3, alpha: .75 });
      if (d.gerbe && r > .55) { TV.set(b.pos.x - fx * d.long * .55, MER + .3, b.pos.z - fz * d.long * .55); g.effects.puff(TV, { n: 2, color: 0xeaf8ff, size: .5, grow: 1.6, life: .8, rise: 2.6 * r, spread: .5, alpha: .7 }); }
    }
    // le sillage : un V d'écume derrière la coque
    var s = m.sillage; if (s) { s.visible = b.model.visible && v > 1.2; if (s.visible) { s.position.set(b.pos.x - fx * d.long * .42, MER + .05, b.pos.z - fz * d.long * .42); s.rotation.y = b.yaw; s.scale.set(d.large * .5 * (.8 + r * .5), 1, (.25 + r * .9) * (d.sillage || 1)); } if (window.MCSillage && MCSillage.pret) s.visible = false; }   // le vrai sillage est dans ocean-sillage.js
  }
  function sillage(O, b) {
    var K = O.K, g = new K.Group(), mat = new K.Basic({ color: 0xffffff, vertexColors: true, transparent: true, opacity: .42, depthWrite: false });
    K.Ln(g, [[.5, .02, 7.4, -.75, 0, 3.6, 0xffffff, 0, -.17, 0], [.5, .02, 7.4, .75, 0, 3.6, 0xffffff, 0, .17, 0], [.9, .02, 4.4, 0, 0, 2.2, 0xeaf8ff], [.3, .02, 3, -1.5, 0, 7.6, 0xffffff, 0, -.17, 0], [.3, .02, 3, 1.5, 0, 7.6, 0xffffff, 0, .17, 0]], 0, 0, 0, mat);
    g.traverse(function (o) { if (o.isMesh) { o.castShadow = false; o.renderOrder = 3; } }); g.visible = false; O.racine.add(g); b.mem.sillage = g;
  }
  // en descendant près d'un quai, on se retrouve debout sur le quai (pas dans l'eau)
  function surQuai(b, O) {
    var W = O.W, pl = O.game.player, bx = bas(b.pos.x), bz = bas(b.pos.z), n = Math.ceil((b.d.large || 2) / 2 + 5), best = null, bd = 1e9;
    if (pl.vehicle || !OC.eau(pl.pos.x, MER - .4, pl.pos.z) || pl.pos.y > MER + 1.6) return;
    for (var dx = -n; dx <= n; dx++) for (var dz = -n; dz <= n; dz++) { var x = bx + dx + .5, z = bz + dz + .5; for (var y = 23; y >= 21; y--) { if (!W.solid(x, y + .5, z)) continue; if (!W.solid(x, y + 1.5, z) && !W.solid(x, y + 2.5, z)) { var dd = hyp(x - b.pos.x, z - b.pos.z); if (dd < bd) { bd = dd; best = [x, y + 1.05, z]; } } break; } }
    if (best && bd < n + .5) { pl.pos.set(best[0], best[1], best[2]); pl.vel.set(0, 0, 0); }
  }
  function bateau(O, d, verrou, mem) {
    d.update = vie; d.sort = surQuai; d.houle = d.houle == null ? .05 : d.houle;
    d.entre = function (b) { var s = S(), k = 'b_' + d.type; if (!s.vu[k]) { s.vu[k] = 1; O.popup({ title: d.titre, text: d.texte, sub: d.aide || 'Z avancer · S reculer · Q/D tourner · E descendre', color: '#7fe0ff' }); } };
    var b = O.bateau(d); if (mem) for (var k in mem) b.mem[k] = mem[k]; b.mcVerrou = verrou || null; b.mcMoi = true; sillage(O, b); M.bateaux.push(b); return b;
  }
  function init(O) {
    var K = O.K, g = O.game, P = OC.poi || {}, X0 = (P.port && P.port.x0) || 251, PZ = REG.PORT_Z, SX = (P.sable && P.sable.x) || 501, RX = REG.BOUEES.x, RZ = REG.BOUEES.z, CX = PA.x, CZ = PA.z, V = REG.VITESSE, mem;
    TV = new K.V3(); M.O = O;
    // ---- portes des véhicules : nos bateaux fermés à clé, nos avions jamais « militaires » ----
    var VH = g.vehicles, e0 = VH.enter.bind(VH), l0 = VH.locked.bind(VH);
    VH.locked = function (t) { return t.mcMoi ? false : l0(t); };
    VH.enter = function (t) { if (t.mcVerrou) { var msg = t.mcVerrou(); if (msg) { O.toast(msg, '#ffd0a0', true); O.son('hit'); return false; } } return e0(t); };
    var defs = {
      barque: function (c1, c2, nom, type) { return { kind: 'bat-' + type, type: type, nom: nom, modele: mBarque(K, c1, c2), vitesse: V.barque, accel: 4, frein: 1.7, virage: 1.3, long: 5, large: 2.2, enterR: 4.8, siege: { x: 0, y: .55, z: .8 }, moteur: true, gite: .09, tang: .035, roul: .04, titre: '🚤 ' + nom.toUpperCase(), texte: 'Un petit bateau à moteur, tranquille et solide', cam: { d: 8, h: 1.8 } }; },
      course: function (c, nom, type) { return { kind: 'bat-' + type, type: type, nom: nom, modele: mCourse(K, c, {}), vitesse: V.course, accel: 13, frein: 5, recul: 6, virage: 1.75, long: 6.6, large: 2.2, enterR: 4.8, siege: { x: 0, y: .62, z: .75 }, moteur: true, gite: -.22, tang: .02, roul: .02, cabre2: .12, leve: .2, ecume: 34, gerbe: true, sillage: 1.5, titre: '🚀 ' + nom.toUpperCase(), texte: 'Le bateau le plus rapide de la mer : il se cabre et il fait une gerbe d\'écume !', cam: { d: 9.5, h: 1.9 } }; },
      patrouilleur: function (nom, type) { mem = {}; return { kind: 'bat-' + type, type: type, nom: nom, modele: mPatrouilleur(K, mem), vitesse: V.patrouilleur, accel: 6, frein: 3, virage: 1.05, long: 12, large: 3.4, tirant: 1.2, enterR: 7.2, armure: .5, moteur: true, gite: .07, tang: .018, roul: .02, ecume: 16, sillage: 1.8, boutons: ['Canon', null, null, null], titre: '⚓ LE PATROUILLEUR', texte: 'Un bateau de la Marine, costaud, avec un CANON à l\'avant', aide: 'Vise avec la souris · Clic gauche (ou bouton de tir) = CANON · E descendre', cam: { d: 15, h: 3.4 }, camLibre: true }; }
    };
    function pose(d, x, z, yaw, verrou, m2) { d.x = x; d.z = z; d.yaw = yaw; return bateau(O, d, verrou, m2); }
    M.barque = pose(defs.barque(0x2f8fd0, 0xf4f0e0, 'La Coquille', 'barque'), X0 + 24.5, PZ - 5, 0);
    mem = {}; M.voilier = pose({ kind: 'bat-voilier', type: 'voilier', nom: "L'Hirondelle", modele: mVoilier(K, mem), vitesse: V.voilier, accel: 3.6, frein: 1.3, recul: 2, virage: 1.15, long: 8, large: 2.4, tirant: 1.4, enterR: 5.4, siege: { x: 0, y: .95, z: 2.2 }, gite: .3, tang: .04, roul: .05, ecume: 12, titre: "⛵ L'HIRONDELLE", texte: 'Un voilier : pas de moteur, c\'est le vent qui pousse. Regarde les voiles se gonfler !', cam: { d: 12, h: 3 } },
      X0 + 24.5, PZ + 6.5, PI, function () { return S().port >= 2 ? null : "🔒 L'Hirondelle : passe d'abord ton permis bateau avec le capitaine Bigorneau"; }, mem);
    M.fusee2 = pose(defs.course(0x2a6ac8, "L'Éclair Bleu", 'course2'), X0 + 36, PZ + 7, PI, function () { return S().course.med >= 1 ? null : "🔒 L'Éclair Bleu : gagne une médaille au Circuit des Bouées (à l'est) pour avoir la clé"; });
    var marine = function () { return S().am >= 2 ? null : "🔒 Bateau de la Marine : il faut d'abord réussir la mission de l'Amirale Tempête, sur le porte-avions (au sud-ouest)"; };
    var d1 = defs.patrouilleur('Le Bouledogue', 'patrouilleur'), m1 = mem; M.pat1 = pose(d1, X0 + 36, PZ - 9, 0, marine, m1);
    M.canotSable = pose(defs.barque(0xe8b04a, 0x7a4a2a, 'Le Fennec des Mers', 'canot'), SX + 12.5, REG.SABLE_Z - 3.4, -PI / 2);
    M.fusee = pose(defs.course(0xd23b3b, 'La Fusée', 'course'), RX - 2, RZ - 5.2, -PI / 2);
    var d2 = defs.patrouilleur('Le Dogue', 'patrouilleur2'), m2 = mem; M.pat2 = pose(d2, CX - 18.6, CZ + 1, 0, marine, m2);
    M.canotPA = pose(defs.barque(0x8a929c, 0x30343c, "Le Canot de l'Amirale", 'canotpa'), CX - 14, CZ + 10.6, PI / 2);
    M.chaloupe = pose(defs.barque(0x2a2732, 0x9a2020, 'La Chaloupe des Pirates', 'chaloupe'), GX - 15, GZ - 3.4, PI / 2);

    // ---- les avions du porte-avions ----
    M.avions = [];
    try {
      var av = new K.Avion(g, { x: CX - 4.5, y: 28, z: CZ - 34.5 }); av.mcMoi = true; g.vehicles.list.push(av); M.avion = av; M.avions.push(av);
      var libre = function () { return S().am >= 4 ? null : "🔒 Réservé aux as : termine d'abord les 2 missions de l'Amirale Tempête"; };
      var jet = new K.Jet(g, { x: CX + 3.5, y: 28, z: CZ - 40.5, yaw: PI }); jet.mcMoi = true; jet.mcVerrou = libre; g.vehicles.list.push(jet); M.jet = jet; M.avions.push(jet);
      var he = new K.Heli(g, { x: CX - 6.5, y: 28, z: CZ + 22.5, yaw: PI }); he.mcMoi = true; he.mcVerrou = libre; g.vehicles.list.push(he); M.heli = he; M.avions.push(he);
    } catch (e) { console.error('ocean-bateaux avions', e); }

    // ---- décors en un seul maillage par lieu ----
    function decor(x, z, boites) { var gr = new K.Group(); K.Ln(gr, boites); gr.position.set(x, 0, z); O.racine.add(gr); return { g: gr, x: x, z: z }; }
    function etiquette(txt, x, y, z, e, c) { var l = K.label(txt, c || '#ffffff', e || 1.5); l.position.set(x, y, z); O.racine.add(l); return { g: l, x: x, z: z }; }
    M.decors = [];
    var kx = X0 + 8, kz = REG.PORT_Z + 6;
    M.decors.push(decor(0, 0, [[.5, .22, .3, kx + 2.5, 24.12, kz + .5, 0x2aa7c9], [.3, .12, .1, kx + 2.5, 24.14, kz + .34, 0x9fe8ff], [.5, .22, .3, kx + 3.5, 24.12, kz + .5, 0xff7a2a], [.3, .12, .1, kx + 3.5, 24.14, kz + .34, 0x9fe8ff],
      [.3, .08, .8, kx + 5, 24.05, kz + .5, 0x2fb84a], [.3, .08, .8, kx + 5.5, 24.05, kz + .5, 0x2fb84a], [.3, .08, .8, kx + 6.4, 24.05, kz + .5, 0xffd34d], [.3, .08, .8, kx + 6.9, 24.05, kz + .5, 0xffd34d],
      [.7, .7, .14, X0 + 11.5, 24.5, PZ - 1.92, 0xff7a2a], [.4, .4, .16, X0 + 11.5, 24.5, PZ - 1.92, BLANC], [.7, .7, .14, X0 + 14.5, 24.5, PZ - 1.92, 0xff7a2a], [.4, .4, .16, X0 + 14.5, 24.5, PZ - 1.92, BLANC],
      [.3, .5, .3, X0 + 25, 23.25, PZ - 1.3, FER], [.3, .5, .3, X0 + 25, 23.25, PZ + 1.3, FER], [.3, .5, .3, X0 + 36.5, 23.25, PZ - 1.3, FER], [.3, .5, .3, X0 + 36.5, 23.25, PZ + 1.3, FER], [.3, .5, .3, X0 + 46, 23.25, PZ + 1.3, FER],
      [1.4, .5, .9, X0 + 16.5, 23.25, PZ + 3.5, 0x6a8ab0], [1.2, .1, .7, X0 + 16.5, 23.52, PZ + 3.5, 0xc8dcea], [.5, .12, .2, X0 + 16.3, 23.6, PZ + 3.4, 0xff8a6a], [.5, .12, .2, X0 + 16.7, 23.6, PZ + 3.7, 0x9fb8d0],
      [.1, 2.2, .1, X0 + 14, 24.1, PZ + 8.3, BOIS], [.1, 2.2, .1, X0 + 17, 24.1, PZ + 8.3, BOIS], [3.1, 1.4, .04, X0 + 15.5, 24.3, PZ + 8.3, 0x6a8a6a]]));
    M.decors.push(etiquette('⚓ PORT DES COQUILLAGES', X0 + 12.5, 30.6, PZ - 2, 2.4, '#ffd34d'), etiquette('🤿 Chez Mamie Bernique', X0 + 12, 27.9, PZ + 4.6, 1.5, '#9fe8ff'), etiquette('⚓ Port des Sables', SX + 20.5, 27.5, REG.SABLE_Z, 1.7, '#ffd34d'), etiquette('🏁 Circuit des Bouées', RX, 29, RZ + 3, 1.8, '#7cf0ff'));
    // le porte-avions : radar, antennes, numéro, flèches du pont
    if (!OC.navireModele) M.decors.push(decor(CX, CZ, [[3, .2, .6, 10, 38.4, -7.5, 0xa8b0ba], [.2, 1, .2, 10, 37.9, -7.5, 0x5a626c], [.1, 3, .1, 11.5, 39.5, -2, 0x5a626c], [.1, 2.4, .1, 9, 39.2, -2.5, 0x5a626c], [.05, .8, 1.2, 10, 43.2, -4.2, 0x2a6ac8], [.05, .4, 1.2, 10, 42.6, -4.2, BLANC],
      [.3, .02, 3, -4.5, 28.02, -26, 0xffd34d], [1.4, .02, .3, -4.5, 28.02, -24.6, 0xffd34d, 0, .6, 0], [.3, .02, 3, -4.5, 28.02, -10, 0xffd34d], [1.4, .02, .3, -4.5, 28.02, -8.6, 0xffd34d, 0, .6, 0],
      [1.6, .9, 2.4, 5, 28.45, 26, 0xffd34d], [1.2, .5, 1, 5, 29.1, 26.4, 0x30343c], [.3, .5, .5, 4.2, 28.25, 25.2, FER], [.3, .5, .5, 5.8, 28.25, 25.2, FER], [.3, .5, .5, 4.2, 28.25, 26.9, FER], [.3, .5, .5, 5.8, 28.25, 26.9, FER],
      [.1, 1.6, .5, 7.94, 30, 0, BLANC], [.1, .3, 1, 7.94, 30.65, -.25, BLANC], [.1, 1.6, .5, 7.94, 30, -9.6, BLANC], [.1, 1.6, .5, 7.94, 30, -10.6, BLANC], [.1, .3, 1.5, 7.94, 30.65, -10.1, BLANC], [.1, .3, 1.5, 7.94, 29.35, -10.1, BLANC]]));
    // le galion en blocs : voiles noires, tête de mort, canons, hamacs, barre, pièces d'or
    var gb = []; voilePirate(gb, 36.5, -10.9, 11, 9, 1.4); voilePirate(gb, 40, .1, 13, 11.5, 1.5); voilePirate(gb, 34.5, 14.1, 9, 6.5, 1.3); teteDeMort(gb, 44.6, 2.6, 1.5); gb.push([.2, 5, .2, 0, 44.5, 1, 0x6a4a2a]);
    [-8, -4, 2].forEach(function (w) { [-1, 1].forEach(function (c) { gb.push([1.7, .5, .5, c * 5.2, 23.4, w + .5, FER], [.9, .4, .8, c * 4.5, 23.2, w + .5, BOIS], [.4, .4, .9, c * 4.6, 23.2, w + .5, 0x4a3420]); }); });
    [-16, -12].forEach(function (w) { [-1, 1].forEach(function (c) { if (abs(c * 3) <= hwGalion(w) - 2) gb.push([1, .08, 2.4, c * 2.6, 20.1, w, 0x9a8a6a], [.06, 1, .06, c * 2.6, 20.6, w - 1.2, BOIS2], [.06, 1, .06, c * 2.6, 20.6, w + 1.2, BOIS2]); }); });
    gb.push([.14, 1.3, 1.3, .5, 27.75, 12.5, BOIS], [.4, .9, .4, .5, 27.45, 12.5, BOIS], [2.2, .25, 1.8, -3.5, 19.12, 17.5, 0xffd34d], [1.2, .4, 1, -3.3, 19.3, 17.8, 0xffe08a], [2, .2, 1.6, 3.4, 19.1, 13.4, 0xffd34d], [.5, .5, .5, 2, 19.25, 19.4, 0xd23b3b], [.4, .4, .4, -1.6, 19.2, 19.6, 0x2fb84a], [.5, .3, .5, 1.2, 19.15, 14.2, 0x7fe0ff],
      [.5, 1, .5, 0, 24.4, -22.2, 0x8a929c], [.9, .5, 1.6, 0, 24.3, -23.2, 0x8a929c], [.12, .3, .3, -.46, 24.4, -23.6, BLANC], [.12, .3, .3, .46, 24.4, -23.6, BLANC], [.3, .3, 7, 0, 25.6, -24, 0x6a4a2a, .2, 0, 0]);
    M.decors.push(decor(GX, GZ, gb));

    // ---- le Requin Noir qui navigue ----
    var Z = REG.PIRATES, rm = {}; M.req = { m: mGalion(K, rm), mem: rm, x: Z.x + Z.r, z: Z.z, yaw: 0, v: 0, wp: 1, cd: 2, e: null, rendu: 0, alerte: 0, cri: 0 };
    [[0, 5.05, 6.9, 0, { chapeau: 'pirate', barbe: 0xff7a5a, cacheOeil: 1, haut: 0x7a1a2a, crochet: 1, taille: 1.25 }], [-1.8, 2.3, -1, 1.2, { chapeau: 'bandana', rayures: 0xd23b3b, haut: 0xf4f4f4 }], [1.9, 2.3, 3, -1.4, { chapeau: 'bandana', couleurChapeau: 0x2a6ac8, haut: 0x4a6a3a, jambeBois: 1 }]].forEach(function (q) { var p = OC.perso(K, q[4]); p.position.set(q[0], q[1], q[2]); p.rotation.y = q[3]; M.req.m.add(p); });
    M.req.m.visible = false; O.racine.add(M.req.m);
    M.guide = K.beam(0xffd34d, 90, 1.4); M.guide.visible = false; O.racine.add(M.guide);
    M.perro = mPerroquet(K, 1.4); M.perro.visible = false; O.racine.add(M.perro);

    // ---- les personnages ----
    var marque = function (f) { return function () { return f(S()); }; };
    M.bigo = O.pnj({ id: 'bigorneau', nom: 'Capitaine Bigorneau', ico: '⚓', col: '#1c5fa0', pitch: .8, look: { chapeau: 'marin', barbe: 0xf0f0f0, moustache: 0xf0f0f0, haut: 0x1c2a44, rayures: 0xf4f4f4, bas: 0xf4f4f4, cheveux: 0xe0e0e0 }, x: X0 + 13.5, y: 23, z: PZ - .5, yaw: PI, parler: parlerBigorneau, marque: marque(function (s) { return s.port === 0 || (s.port === 2 && !s.perro && !s.ami) ? '!' : s.port === 1 || (s.perro > 0 && s.perro < 3 && !s.ami) ? '?' : null; }) });
    M.mamie = O.pnj({ id: 'bernique', nom: 'Mamie Bernique', ico: '🤿', col: '#c0507a', pitch: 1.35, look: { chignon: 1, cheveux: 0xe8e8f0, lunettes: 1, haut: 0xff9ac0, salopette: 0x2aa7c9, bas: 0x2aa7c9, taille: .92 }, x: kx + 4.5, y: 23, z: kz + 1.6, yaw: 0, parler: parlerMamie, marque: function () { return O.a('masque') && O.a('palmes') ? null : '!'; } });
    M.zelie = O.pnj({ id: 'zelie', nom: 'Zélie Turbine', ico: '🏁', col: '#d23b3b', pitch: 1.2, look: { chapeau: 'casque', couleurChapeau: 0xd23b3b, couettes: 1, cheveux: 0x3a2a1a, haut: 0xffd34d, bas: 0x30343c, peau: 0xc68a5a }, x: RX + 2.5, y: 22, z: RZ + 1.5, yaw: 0, parler: parlerZelie, marque: marque(function (s) { return M.course ? '?' : s.course.med < 3 ? '!' : null; }) });
    M.amirale = O.pnj({ id: 'tempete', nom: 'Amirale Tempête', ico: '🎖️', col: '#3a4a6a', pitch: .95, look: { chapeau: 'marin', couleurChapeau: 0xffd34d, cheveuxLongs: 1, cheveux: 0x8a8a96, haut: 0xf4f4f4, bas: 0x1c2a44, ceinture: 0x1c2a44, foulard: 0x2a6ac8 }, x: CX + 5.5, y: 28, z: CZ + 5.5, yaw: PI / 2, parler: parlerAmirale, marque: marque(function (s) { return s.am === 0 || s.am === 2 ? '!' : s.am === 1 || s.am === 3 ? '?' : null; }) });
    M.barbe = O.pnj({ id: 'barbecorail', nom: 'Capitaine Barbe-Corail', ico: '🏴‍☠️', col: '#b03a3a', pitch: .7, look: { chapeau: 'pirate', barbe: 0xff7a5a, moustache: 0xff7a5a, cacheOeil: 1, haut: 0x7a1a2a, ceinture: 0x1a1a22, crochet: 1, jambeBois: 1, taille: 1.2 }, x: GX + 2.5, y: 23, z: GZ + 2.5, yaw: -PI / 2, parler: parlerBarbe, marque: marque(function (s) { return s.pmA ? '?' : s.fin ? null : '!'; }) });
    M.jacasse = O.pnj({ id: 'jacasse', nom: 'Jacasse', ico: '🦜', col: '#2f9a3a', pitch: 1.9, modele: mPerroquet(K, 1.5), x: GX + 4.5, y: 24, z: GZ + 1.5, yaw: -PI / 2, parler: function (n) { n.dire(JACASSE[(M.jq = (M.jq || 0) + 1) % JACASSE.length], 6); } });
    M.tibia = O.pnj({ id: 'tibia', nom: 'Tibia le Costaud', ico: '💪', col: '#6a4a2a', pitch: .6, look: { chapeau: 'bandana', chauve: 1, haut: 0xf4f4f4, rayures: 0x1a1a22, bas: 0x4a3420, taille: 1.3, moustache: 0x1a1a22 }, x: ILE.x + 50.5, y: 23, z: ILE.z + .5, yaw: -PI / 2, parler: parlerTibia });
    M.tatie = O.pnj({ id: 'tatie', nom: 'Tatie Poulpe', ico: '🍲', col: '#7a4a9a', pitch: 1.1, look: { chapeau: 'bandana', couleurChapeau: 0x7a4a9a, haut: 0x7a4a9a, salopette: 0xf4f4f4, cheveux: 0x1a1a22, chignon: 1 }, x: GX - 2.5, y: 19, z: GZ - 4.5, yaw: PI, parler: function (n) { var s = S(); n.dire(!s.ami ? "Chut ! Si le capitaine te voit dans sa cale... Bon, goûte ma soupe aux algues avant de filer. Elle est verte, c'est normal." : s.fin ? "La salle du trésor est au fond de la cale, derrière la porte dorée. Essuie tes pieds avant d'entrer !" : ["Ma soupe aux algues rend fort comme un requin. Enfin, comme un petit requin.", "Le trésor ? Il est au fond de la cale, derrière le mur doré. Le capitaine ouvre la porte seulement aux VRAIS pirates.", "Qui a encore mis une chaussette dans ma marmite ?"][(M.tq = (M.tq || 0) + 1) % 3], 8); } });

    // ---- les balises du permis bateau, le perroquet perdu, les coffres ----
    M.balises = [[X0 + 85, PZ - 45], [X0 + 120, PZ + 10], [X0 + 69, PZ + 49]].map(function (q, i) { return O.objet({ modele: mBouee(K, 0xff7a2a), x: q[0], y: MER, z: q[1], rayon: 6, haut: 6, tourne: false, couleur: 0xff9a3d, hauteurFaisceau: 46, visible: function () { return S().port === 1 && !S().bal[i]; }, pris: function () { baliseTouchee(O, i); } }); });
    var pb = new K.Group(), pq = mPerroquet(K, 1.5); pb.add(mBouee(K, 0xd23b3b)); pq.position.y = 2.38; pb.add(pq);
    M.perdu = O.objet({ modele: pb, x: REG.PERROQUET.x, y: MER, z: REG.PERROQUET.z, rayon: 6.5, haut: 7, tourne: false, couleur: 0x7fff9a, hauteurFaisceau: 70, visible: function () { return S().perro === 1 && !S().ami; }, pris: function () { var s = S(); s.perro = 2; O.popup({ title: 'JACASSE EST AVEC TOI !', text: '🦜 « Crôa ! Enfin un taxi ! Ramène-moi chez le capitaine, et que ça saute ! »', sub: 'Approche-toi du Requin Noir, au sud-ouest : avec Jacasse à bord, les pirates ne tirent pas', color: '#7fff9a' }); O.son('victory'); O.sauver(); } });
    var G = P.galion || { x: GX, z: GZ, porte: [] };
    M.coffre = O.coffre({ x: GX + .5, y: 19, z: GZ + 18.5, yaw: 0, texte: 'ouvrir le coffre au trésor 💰', ouvert: function () { return !!S().coffre; }, verrou: function () { return S().fin ? null : '🔒 Le coffre de Barbe-Corail est fermé par 3 cadenas. Seul un ami des pirates peut l\'ouvrir !'; },
      ouvrir: function () { S().coffre = 1; O.bravo({ title: 'LE TRÉSOR DU REQUIN NOIR !', text: '💰 Des pièces d\'or jusqu\'au plafond !', sub: 'Barbe-Corail te l\'offre : tu es un vrai pirate', color: '#ffd34d' }, REG.TRESOR, 'Le trésor des pirates'); O.medaille('ocean-pirate', "Pirate d'honneur", '🏴‍☠️', 'Ouvrir le trésor du Requin Noir'); } });
    var cr = P.crane || { x: ILE.x, y: 26, z: ILE.z };
    M.coffreCrane = O.coffre({ x: cr.x + 1.5, y: cr.y, z: cr.z + .5, yaw: -PI / 2, texte: 'ouvrir le coffre du Crâne 🧰', ouvert: function () { return !!S().crane; }, ouvrir: function () { S().crane = 1; O.popup({ title: 'LE COFFRE DU CRÂNE', text: '💀 Une vieille bourse de pirate, cachée dans la bouche du rocher !', sub: O.payer(50, 'Le coffre du Crâne'), color: '#ffd34d' }); O.son('victory'); } });
    M.G = G; M.lieux = [[X0 + 25, PZ, 'port'], [SX + 10, REG.SABLE_Z, 'sable'], [RX, RZ, 'bouees'], [CX, CZ, 'pa'], [ILE.x + 30, ILE.z, 'ile']];
  }

  // ---------- la sauvegarde vient d'être relue ou quelque chose a changé ----------
  function sync(O) {
    var s = S(), ami = !!s.ami; if (!M.barbe) return;
    if (M.sRef !== s) { M.sRef = s; finTmp(); finCourse(O); M.req.rendu = 0; M.req.pv = 0; M.req.moitie = 0; M.req.part = 0; M.req.e && (M.req.e.die(true), M.req.e = null); if (M.req.mem.blanc) M.req.mem.blanc.visible = false; M.anneaux && cacherAnneaux(); M.cibles && finCibles(); M.achat = null; }
    M.barbe.visible = ami; M.jacasse.visible = ami;
    M.balises.forEach(function (o, i) { o.pris = !(s.port === 1 && !s.bal[i]); }); M.perdu.pris = !(s.perro === 1 && !ami);
    if (M.G.porte && M.G.porte.length) O.blocs(M.G.porte, s.fin ? 0 : M.G.gate);
  }

  // ---------- les dialogues ----------
  function parlerBigorneau(n, O) {
    var s = S();
    if (s.port === 0) { s.port = 1; s.bal = [0, 0, 0]; n.dire("Bienvenue au Port des Coquillages, moussaillon ! Ici, chaque bateau a son caractère. Pour ton PERMIS BATEAU, prends la barque bleue, La Coquille, et va toucher les 3 BALISES orange au large. Appuie sur E près d'un bateau pour monter !", 15); O.toast('⚓ Permis bateau : touche les 3 balises orange avec La Coquille (rayons orange)', '#ff9a3d', true); }
    else if (s.port === 1) n.dire((s.bal[0] + s.bal[1] + s.bal[2] === 2 ? "Plus qu'UNE balise à toucher !" : "Il te reste " + (3 - s.bal[0] - s.bal[1] - s.bal[2]) + " balises à toucher.") + " Suis les rayons orange, au large ! La Coquille est amarrée juste là, côté nord.", 8);
    else if (s.ami) n.dire("L'ami des pirates en personne ! Tous les bateaux du port sont fiers de toi. Le voilier penche avec le vent, l'Éclair Bleu se gagne au Circuit des Bouées, et le patrouilleur gris est à l'Amirale.", 10);
    else if (!s.perro) { s.perro = 1; n.dire("Attention au large, vers le sud-ouest : le REQUIN NOIR, le galion du capitaine Barbe-Corail, tire sur tout ce qui flotte ! Il est de mauvaise humeur depuis que son perroquet JACASSE s'est envolé. Je l'ai vu sur la BOUÉE ROUGE, loin au sud du monde. Rapporte-le-lui, et les pirates deviendront tes amis !", 18); O.toast('🦜 Mission : trouve Jacasse sur la Bouée Rouge (rayon vert, au sud), puis rapporte-le au Requin Noir', '#7fff9a', true); }
    else if (s.perro === 1) n.dire("Jacasse est sur la Bouée Rouge, loin au sud, à peu près à mi-chemin du porte-avions. Cherche le grand rayon vert ! Et si les pirates te tirent dessus, file : ils sont lents.", 10);
    else n.dire("Tu as trouvé Jacasse ! Vite, ramène-le au Requin Noir, au sud-ouest, entre le porte-avions et l'Île du Crâne. Tant qu'il est avec toi, les pirates ne tirent pas.", 9);
  }
  function baliseTouchee(O, i) {
    var s = S(); s.bal[i] = 1; var n = s.bal[0] + s.bal[1] + s.bal[2];
    if (n < 3) { O.toast('⚓ Balise ' + n + ' / 3 ! Cap sur la suivante', '#ff9a3d', true); return; }
    s.port = 2; O.bravo({ title: 'PERMIS BATEAU RÉUSSI !', text: "⛵ Le capitaine Bigorneau te prête le voilier L'Hirondelle", sub: 'Retourne le voir : il a une mission de pirates pour toi', color: '#ff9a3d' }, 100, 'Le permis bateau');
  }
  function parlerMamie(n, O) {
    var a = M.achat, P = REG.PRIX, t = O.I.time, quoi = !O.a('masque') ? 'masque' : !O.a('palmes') ? 'palmes' : null;
    if (!quoi) { n.dire("Tu as tout mon magasin sur le dos, mon poussin ! Pour la bouteille d'air et le propulseur, il faut aller voir les gens d'Atlantis, tout au fond.", 8); return; }
    if (a && a.quoi === quoi && t < a.t) {
      M.achat = null; if (!O.acheter(P[quoi], quoi === 'masque' ? 'le masque' : 'les palmes')) { n.dire("Oh, il te manque quelques pièces, mon poussin. Reviens quand ta tirelire sera plus lourde !", 6); return; }
      O.donner(quoi); O.son('victory'); O.eclat(n.x, n.y + 1.5, n.z - 1.5, [0x7fe0ff, 0xffffff, 0xffd34d], 30);
      if (quoi === 'masque') { O.popup({ title: 'MASQUE DE PLONGÉE !', text: '🤿 Tu peux rester 45 secondes de plus sous l\'eau', sub: 'Ta jauge d\'AIR est plus grande', color: '#7fe0ff' }); n.dire("Et voilà ! Avec ça, tu verras les poissons dans les yeux. Il me reste aussi des PALMES, si tu veux nager comme un dauphin.", 8); }
      else { O.popup({ title: 'PALMES !', text: '🐬 Tu nages beaucoup plus vite', sub: 'Essaie tout de suite : saute de la jetée !', color: '#7fe0ff' }); n.dire("Flip, flap, flip, flap ! Attention, ne marche pas avec dans l'escalier, mon poussin.", 7); }
      O.sauver(); return;
    }
    M.achat = { quoi: quoi, t: t + 25 };
    n.dire(quoi === 'masque' ? "Bonjour mon poussin ! Tu veux voir sous l'eau ? Mon MASQUE de plongée donne 45 secondes d'air en plus. Il coûte " + P.masque + " pièces. Reparle-moi (E) pour l'acheter !" : "Mes PALMES font nager presque deux fois plus vite. Elles coûtent " + P.palmes + " pièces. Reparle-moi (E) pour les acheter !", 11);
  }
  function parlerTibia(n, O) {
    var s = S();
    if (s.ami) n.dire(["Bienvenue à bord, camarade ! Le capitaine est sur le pont. La cale est en bas, par l'escalier.", "Je garde le ponton. Personne ne passe ! Sauf toi. Et les mouettes. Je n'arrive pas à arrêter les mouettes."][(M.tiq = (M.tiq || 0) + 1) % 2], 8);
    else n.dire("Halte ! Ici, c'est l'ÎLE DU CRÂNE, le repaire des pirates. Le capitaine Barbe-Corail est en mer sur le Requin Noir, et il est de très mauvaise humeur : il a perdu son perroquet. Tu peux regarder, mais le trésor reste fermé à clé ! Ce galion-ci ? C'est notre vieux bateau : on dort dedans.", 15);
  }
  function parlerZelie(n, O) {
    var s = S(), c = s.course, R = REG.COURSE;
    if (M.course && M.course.etat === 2) { n.dire("Qu'est-ce que tu fais là ? Le chrono tourne ! Fonce !", 4); return; }
    lancerCourse(O);
    n.dire((c.n ? "On remet ça ? " : "Salut ! Ici, c'est le CIRCUIT DES BOUÉES. ") + "Monte dans LA FUSÉE, le bateau rouge, et passe entre les deux bouées vertes : le chrono démarre. Ensuite, suis les rayons bleus pendant 2 TOURS ! Or : " + R.or + " s, argent : " + R.argent + " s, bronze : " + R.bronze + " s." + (c.record ? ' Ton record : ' + temps(c.record) + '.' : ''), 14);
    O.toast('🏁 Circuit des Bouées : monte dans La Fusée et passe la porte verte', '#7cf0ff', true);
  }
  function parlerAmirale(n, O) {
    var s = S();
    if (s.am === 0) { s.am = 1; n.dire("Garde à vous, Éclaireur ! Bienvenue sur le porte-avions Le Goéland. Tu veux piloter ? Prouve-le : monte dans l'AVION au bout du pont, décolle vers le sud, et passe dans les 5 ANNEAUX dorés au-dessus de la mer. Z pour accélérer, puis Z pour monter !", 15); O.toast('✈️ Mission : décolle et passe dans les 5 anneaux dorés', '#ffd34d', true); }
    else if (s.am === 1) n.dire("L'avion t'attend au bout du pont, côté nord. Garde Z pour prendre de l'élan, il décolle tout seul. Les anneaux sont au sud !", 8);
    else if (s.am === 2) { s.am = 3; n.dire("Joli vol ! Mission numéro 2 : des CIBLES flottantes dérivent à l'ouest du navire. Prends le patrouilleur gris amarré au ponton (descends par l'escalier du hangar) et coule les 3 cibles au CANON. Vise avec la souris, tire avec le bouton de tir !", 15); O.toast('🎯 Mission : coule les 3 cibles flottantes avec le patrouilleur', '#ffd34d', true); }
    else if (s.am === 3) n.dire("Les cibles rouges et blanches flottent à l'ouest. Le patrouilleur est au ponton, en bas. Feu à volonté !", 7);
    else n.dire("Repos, pilote ! Le jet, l'hélicoptère, l'avion et les patrouilleurs sont à toi. Si tu croises le Requin Noir, salue-le de ma part... de loin.", 9);
  }
  var PM = [null,
    { titre: 'LES TONNEAUX-CIBLES', debut: "Ha ha ! Voyons si tu vises mieux que Tibia. J'ai jeté 5 TONNEAUX à la mer, à l'est du galion. Éclate-les tous ! Avec ton arme depuis le pont, ou au canon si tu as un bateau qui tire.", toast: '🎯 Mission pirate : éclate les 5 tonneaux-cibles (rayons rouges, à l\'est du galion)', encore: "Il reste des tonneaux qui flottent à l'est. Vise bien, moussaillon !", fin: '🎯 5 tonneaux éclatés : même Tibia applaudit', pieces: 150 },
    { titre: 'PIRATES À LA MER !', debut: "Catastrophe ! En dansant la gigue, 5 de mes matelots sont tombés à l'eau. Et ils nagent comme des enclumes ! Prends un bateau et va les repêcher autour de l'île, avant qu'ils boivent toute la mer.", toast: '🛟 Mission pirate : repêche les 5 pirates autour de l\'île (rayons bleus), en bateau', encore: "Mes matelots barbotent encore autour de l'île ! Passe tout près d'eux avec ton bateau.", fin: '🛟 5 pirates repêchés, et pas un seul enrhumé', pieces: 180 },
    { titre: "LA COURSE DE L'ÎLE", debut: "Les pirates adorent les courses ! Fais le TOUR de l'Île du Crâne en bateau, en passant par mes 6 portes, avant la fin du sablier : " + REG.ILE_COURSE + " secondes. Le départ est à la porte verte, juste à l'est du galion.", toast: '⏳ Mission pirate : passe la porte verte en bateau, puis fais le tour de l\'île', encore: "Le sablier t'attend ! Passe la porte verte, à l'est du galion, et fais le tour de l'île.", fin: '⏳ Le tour de l\'île avant la fin du sablier !', pieces: 200 },
    { titre: 'LA CHASSE AU TRÉSOR', debut: "Dernière épreuve, la plus belle : la CHASSE AU TRÉSOR ! J'ai caché la clé de mon coffre sur l'île. Voici ma carte : cherche les 3 CROIX ROUGES, l'une après l'autre. La première est DERRIÈRE le rocher du Crâne.", toast: '🗺️ Carte au trésor 1 / 3 : une croix rouge derrière le rocher du Crâne', encore: "Regarde bien ma carte et cherche la croix rouge sur l'île !", fin: '🗺️ Tu as trouvé la clé du coffre !', pieces: 200 }];
  function parlerBarbe(n, O) {
    var s = S();
    if (s.fin) { n.dire(s.coffre ? "Mille sabords ! Mon meilleur matelot ! Reviens quand tu veux : sur le Requin Noir, tu es chez toi." : "Le coffre est à toi, au fond de la cale, derrière la porte dorée. Descends par l'écoutille, et file tout droit vers l'arrière !", 8); return; }
    if (s.pm >= 4) {
      s.fin = 1; n.dire("Tu as réussi mes 4 épreuves : tu es un VRAI pirate ! Tiens, voici la BOUSSOLE DES PIRATES. Elle montre toujours le chemin du Grand Cœur. Et ce n'est pas tout : mon coffre au trésor est à toi. Il est au fond de la cale !", 16);
      O.relique('boussole'); O.game.later(7, function () { O.toast('💰 La porte dorée de la salle du trésor est ouverte, au fond de la cale du galion', '#ffd34d', true); }); return;
    }
    if (s.pmA) { if (!M.tmp) lancerPM(O, s.pm + 1); n.dire(PM[s.pm + 1].encore, 7); return; }
    var k = s.pm + 1; s.pmA = 1; lancerPM(O, k);
    n.dire((k === 1 ? "Te voilà, mon ami ! Sur le Requin Noir, on devient un vrai pirate en réussissant 4 épreuves. " : "Bien joué pour la dernière ! Épreuve numéro " + k + ". ") + PM[k].debut, 16); O.toast(PM[k].toast, '#ff9a8a', true);
  }
  function reussirPM(O) {
    var s = S(), k = s.pm + 1, p = PM[k]; finTmp(); s.pm = k; s.pmA = 0;
    O.bravo({ title: p.titre + ' : RÉUSSI !', text: p.fin, sub: k < 4 ? 'Retourne voir Barbe-Corail pour l\'épreuve ' + (k + 1) + ' / 4' : 'Retourne voir Barbe-Corail : il a un cadeau pour toi', color: '#ff9a8a' }, p.pieces, p.titre);
  }
  function temps(t) { return (rond(t * 10) / 10).toFixed(1) + ' s'; }

  // ---------- les petites missions (objets qui ne sont pas gardés dans la sauvegarde) ----------
  function finTmp() { var T = M.tmp, O = M.O; if (!T) return; M.tmp = null; T.objs.forEach(function (o) { if (o.e) o.e.die(true); else if (o.g) O.racine.remove(o.g); }); if (T.portes) T.portes.fin(); O.bandeau(''); }
  function poseObj(O, g, x, y, z, T) { g.position.set(x, y, z); O.racine.add(g); var o = { g: g, x: x, y: y, z: z, pris: false }; T.objs.push(o); return o; }
  function lancerPM(O, k) {
    finTmp(); var K = O.K, T = M.tmp = { k: k, objs: [], n: 0 }, i, a;
    if (k === 1) {
      [[26, -16], [34, 2], [28, 18], [44, -8], [42, 12]].forEach(function (q) {
        var m = mTonneau(K), f = K.beam(0xff5a3a, 14, .3); m.add(f);
        T.objs.push({ e: O.ennemi({ type: 'tonneau', nom: 'Tonneau-cible', hp: 18, w: .8, h: 1.3, aggro: 0, modele: m, x: GX + q[0], y: MER - .25, z: GZ + q[1], update: function (e) { e.pos.y = MER - .25 + sin(e.t * 1.7 + e.pos.x) * .08; e.model.rotation.z = sin(e.t * 1.3 + e.pos.z) * .12; }, mort: function () { if (M.tmp !== T) return; T.n++; O.son('explode', { vol: .4, pitch: 1.3 }); if (T.n >= 5) reussirPM(O); else O.toast('🎯 Tonneau ' + T.n + ' / 5 !', '#ff9a8a', true); } }) });
      });
    } else if (k === 2) {
      var noms = ['Gros-Louis', 'Bigoudi', 'La Sardine', 'Nœud-Nœud', 'Patate'], mots = ["Glou glou... merci ! J'ai avalé un poisson.", "Enfin ! Je commençais à ramollir.", "J'avais pied... ah non, c'était une tortue.", "Ne le dis pas au capitaine, mais je ne sais pas nager.", "Merci ! J'ai perdu ma chaussette, tu ne l'as pas vue ?"];
      [200, 255, 310, 105, 150].forEach(function (deg, i) {
        var r = 78 + (i % 3) * 9, x = ILE.x + cos(deg * PI / 180) * r, z = ILE.z + sin(deg * PI / 180) * r, g = new K.Group(), p = OC.perso(K, { chapeau: 'bandana', couleurChapeau: [0xd23b3b, 0x2a6ac8, 0x2fb84a, 0xffd34d, 0x7a4a9a][i], haut: 0xf4f4f4, rayures: 0x1a1a22, barbe: i % 2 ? 0x3a2a1a : 0 });
        p.position.y = -1.15; g.add(p); g.add(K.beam(0x7fe0ff, 30, .4)); var o = poseObj(O, g, x, MER, z, T); o.p = p; o.nom = noms[i]; o.mot = mots[i];
      });
    } else if (k === 3) {
      var pts = []; for (i = 0; i < 6; i++) { a = (12 + i * 60) * PI / 180; pts.push([ILE.x + cos(a) * 104, ILE.z + sin(a) * 104]); }
      T.portes = new Portes(O, pts, 10); T.etat = 0; T.portes.montrer(0, true);
    } else if (k === 4) {
      T.croix = [[ILE.x - 12.5, ILE.z + .5, 'Carte au trésor 2 / 3 : la prochaine croix est tout au NORD de l\'île, là où l\'herbe touche le sable'], [ILE.x + 1.5, ILE.z - 33.5, 'Carte au trésor 3 / 3 : la dernière croix est sur la plage, à côté du ponton'], [ILE.x + 40.5, ILE.z + 6.5, '']];
      croixSuivante(O, T);
    }
  }
  function croixSuivante(O, T) { var q = T.croix[T.n], y = O.sol(q[0], q[1], 40, 15) || OC.fond(q[0], q[1]); T.cur = poseObj(O, mCroix(O.K), q[0], y, q[1], T); }
  function majTmp(dt, O) {
    var T = M.tmp, pl = O.game.player, p = pl.pos, enBateau = pl.vehicle && pl.vehicle.marin, i, o;
    if (O.dist(ILE.x, ILE.z) > 420) { finTmp(); return; }
    if (T.k === 2) {
      for (i = 0; i < T.objs.length; i++) {
        o = T.objs[i]; if (o.pris) continue; OC.animer(o.p, O.t + i, false, true, true); o.g.position.y = MER + sin(O.t * 1.6 + i) * .1;
        if (hyp(p.x - o.x, p.z - o.z) < 5.5) { if (!enBateau) { if (O.I.time > (T.dit || 0)) { T.dit = O.I.time + 6; O.toast('🛟 « Glou ! Reviens avec un bateau, je suis trop lourd ! »', '#ffd0a0'); } continue; } o.pris = true; o.g.visible = false; T.n++; O.eclat(o.x, MER + 1, o.z, [0x7fe0ff, 0xffffff], 20); O.son('pickup'); if (T.n >= 5) { reussirPM(O); return; } O.toast('🛟 ' + o.nom + ' (' + T.n + ' / 5) : « ' + o.mot + ' »', '#7fe0ff', true); }
      }
    } else if (T.k === 3) {
      var Pz = T.portes;
      if (T.etat === 0) { if (enBateau && Pz.passe(0, p)) { T.etat = 1; T.t = 0; T.i = 1; Pz.montrer(1); O.son('gate'); O.toast('⏳ C\'est parti ! Fais le tour de l\'île par les portes bleues', '#ff9a8a', true); } }
      else {
        T.t += dt; var reste = REG.ILE_COURSE - T.t; O.bandeau('⏳ ' + max(0, reste).toFixed(0) + ' s<small>porte ' + min(6, T.i) + ' / 6</small>');
        if (reste <= 0 || !enBateau) { T.etat = 0; O.bandeau(''); Pz.montrer(0, true); O.toast(enBateau ? '⏳ Le sablier est vide ! Repasse la porte verte pour recommencer' : '⏳ Course arrêtée. Repasse la porte verte en bateau pour recommencer', '#ffd0a0', true); O.son('hit'); }
        else if (Pz.passe(T.i % 6, p)) { O.son('pickup'); if (T.i >= 6) { reussirPM(O); return; } T.i++; Pz.montrer(T.i % 6, T.i === 6); }
      }
      Pz.vivre(O.t);
    } else if (T.k === 4) {
      o = T.cur; if (o && !pl.vehicle && hyp(p.x - o.x, p.z - o.z) < 1.9 && abs(p.y - o.y) < 3) {
        O.eclat(o.x, o.y + .6, o.z, [0xffd34d, 0xffffff, 0xd23b3b], 26); O.son('pickup'); o.g.visible = false; var txt = T.croix[T.n][2]; T.n++;
        if (T.n >= 3) { reussirPM(O); return; } O.toast('🗺️ ' + txt, '#ffd34d', true); O.popup({ title: 'UN INDICE !', text: '🗺️ ' + txt, color: '#ffd34d' }); croixSuivante(O, T);
      }
    }
  }
  // des portes flottantes (deux bouées et un rayon) pour les courses
  function Portes(O, pts, rayon) {
    var K = O.K, self = this; this.O = O; this.pts = pts; this.r = rayon || 9; this.g = [];
    pts.forEach(function (q, i) {
      var g = new K.Group(), n = pts[(i + 1) % pts.length], pr = pts[(i + pts.length - 1) % pts.length], a = Math.atan2(n[0] - pr[0], n[1] - pr[1]), b1 = mBouee(K, i ? 0x2a6ac8 : 0x2fb84a), b2 = mBouee(K, i ? 0x2a6ac8 : 0x2fb84a), f = K.beam(i ? 0x4dd2ff : 0x6aff8a, 40, 1.1);
      b1.position.set(cos(a) * self.r * .8, 0, -sin(a) * self.r * .8); b2.position.set(-cos(a) * self.r * .8, 0, sin(a) * self.r * .8); g.add(b1, b2, f); g.position.set(q[0], MER, q[1]); g.userData.f = f; O.racine.add(g); self.g.push(g);
    });
  }
  Portes.prototype.montrer = function (i, depart) { this.cur = i; this.g.forEach(function (g, k) { g.userData.f.visible = k === i; g.userData.f.scale.set(1, 1, 1); }); void depart; };
  Portes.prototype.passe = function (i, p) { var q = this.pts[i]; return hyp(p.x - q[0], p.z - q[1]) < this.r; };
  Portes.prototype.vivre = function (t) { var p = this.O.game.player.pos; this.g.forEach(function (g, k) { g.visible = hyp(p.x - g.position.x, p.z - g.position.z) < 260; g.position.y = MER + sin(t * 1.5 + k) * .07; }); };
  Portes.prototype.fin = function () { var O = this.O; this.g.forEach(function (g) { O.racine.remove(g); }); this.g = []; };

  // ---------- le Circuit des Bouées ----------
  function lancerCourse(O) {
    finCourse(O); var X = REG.BOUEES.x, Z = REG.BOUEES.z;
    var pts = [[X + 22, Z - 22], [X + 62, Z - 44], [X + 96, Z - 12], [X + 70, Z + 26], [X + 96, Z + 62], [X + 52, Z + 84], [X + 12, Z + 56], [X - 28, Z + 76], [X - 46, Z + 30], [X - 22, Z - 14]];
    M.course = { etat: 1, t: 0, i: 0, sans: 0, portes: new Portes(O, pts, 9), n: pts.length, total: pts.length * (REG.COURSE.tours || 1) }; M.course.portes.montrer(0, true);
  }
  function finCourse(O) { var c = M.course; if (!c) return; c.portes.fin(); M.course = null; O.bandeau(''); }
  function majCourse(dt, O) {
    var c = M.course, s = S(), sc = s.course, pl = O.game.player, vh = pl.vehicle, p = pl.pos, R = REG.COURSE, ok = vh && vh.marin;
    if (O.dist(REG.BOUEES.x, REG.BOUEES.z) > 330) { finCourse(O); return; }
    c.portes.vivre(O.t);
    if (c.etat === 1) { if (ok && c.portes.passe(0, p)) { if (vh.d.type.indexOf('course') !== 0) { if (O.I.time > (c.dit || 0)) { c.dit = O.I.time + 6; O.toast('🏁 La course se fait avec un bateau de course : prends La Fusée, au radeau', '#ffd0a0', true); } return; } c.etat = 2; c.t = 0; c.i = 1; c.portes.montrer(1); O.son('gate'); O.toast('🏁 PARTEZ ! Suis les rayons bleus', '#7cf0ff', true); } return; }
    c.t += dt; if (!ok) { c.sans += dt; if (c.sans > 10) { finCourse(O); O.toast('🏁 Course arrêtée. Retourne voir Zélie pour recommencer', '#7cf0ff'); return; } } else c.sans = 0;
    O.bandeau('⏱️ ' + temps(c.t) + '<small>tour ' + min(R.tours || 1, bas((c.i - 1) / c.n) + 1) + ' / ' + (R.tours || 1) + ' · porte ' + ((c.i - 1) % c.n + 1) + ' / ' + c.n + (sc.record ? ' · record ' + temps(sc.record) : '') + '</small>');
    if (ok && c.portes.passe(c.i % c.n, p)) {
      O.son('pickup'); if (c.i < c.total) { c.i++; c.portes.montrer(c.i % c.n, c.i === c.total); if (c.i % c.n === 1 && c.i > 1) O.toast('🏁 Dernier tour ! Fonce !', '#7cf0ff', true); return; }
      var tt = rond(c.t * 10) / 10, med = tt <= R.or ? 3 : tt <= R.argent ? 2 : tt <= R.bronze ? 1 : 0, mieux = !sc.record || tt < sc.record, gain = 0, premier = !sc.n; sc.n++; if (mieux) sc.record = tt;
      if (med > sc.med) { gain = [0, 80, 150, 300][med] - [0, 80, 150, 300][sc.med] + (sc.med ? 0 : 0); sc.med = med; } else if (mieux && !premier) gain = 30;
      if (premier && !gain) gain = 40;
      finCourse(O);
      var noms = ['Pas encore de médaille', '🥉 Médaille de BRONZE', '🥈 Médaille d\'ARGENT', '🥇 Médaille d\'OR'];
      O.bravo({ title: med === 3 ? '🏆 TEMPS EN OR !' : 'CIRCUIT TERMINÉ !', text: '⏱️ ' + temps(tt) + (mieux && !premier ? ' : nouveau record !' : '') + ' · ' + noms[med], sub: med < 3 ? 'Prochaine médaille : moins de ' + [R.bronze, R.argent, R.or][med] + ' s' : 'Tu es le roi des bouées', color: '#7cf0ff' }, gain, 'Le Circuit des Bouées');
      if (med >= 1 && !s.vu.eclair) { s.vu.eclair = 1; O.game.later(5, function () { O.toast("🔑 Zélie t'offre la clé de L'Éclair Bleu, le bateau de course amarré au Port des Coquillages", '#7cf0ff', true); }); }
      if (med === 3) O.medaille('ocean-bouees', 'Roi des Bouées', '🏁', 'Médaille d\'or au Circuit des Bouées');
    }
  }

  // ---------- le porte-avions : les anneaux et les cibles ----------
  var ANNEAUX = [[0, 44, 120], [51, 50, 186], [111, 54, 201], [146, 48, 136], [101, 42, 61]];
  function majAmirale(dt, O) {
    var s = S(), K = O.K, pl = O.game.player, p = pl.pos, i;
    if (s.am === 1) {
      if (!M.anneaux) { M.anneaux = ANNEAUX.map(function (q, i) { var nx = ANNEAUX[min(4, i + 1)], pv = ANNEAUX[max(0, i - 1)], m = new K.Mesh(new K.Tore(6.5, .55, 8, 22), new K.Basic({ color: 0xffd34d, transparent: true, opacity: .9 })); m.position.set(PA.x + q[0], q[1], PA.z + q[2]); m.rotation.y = Math.atan2(nx[0] - pv[0], nx[2] - pv[2]); O.racine.add(m); return m; }); M.anI = 0; }
      var vole = pl.vehicle && (pl.vehicle.kind === 'plane' || pl.vehicle.kind === 'jet' || pl.vehicle.kind === 'heli');
      M.anneaux.forEach(function (m, k) { m.visible = k >= M.anI; var e = k === M.anI ? 1 + sin(O.t * 5) * .06 : .8; m.scale.setScalar(e); m.material.opacity = k === M.anI ? .95 : .5; });
      var a = M.anneaux[M.anI]; if (a && vole && hyp(p.x - a.position.x, p.y + 1 - a.position.y, p.z - a.position.z) < 7.5) {
        M.anI++; O.son('pickup'); O.eclat(a.position.x, a.position.y, a.position.z, [0xffd34d, 0xffffff], 30);
        if (M.anI >= 5) { cacherAnneaux(); s.am = 2; O.bravo({ title: 'AS DU CIEL !', text: '✈️ 5 anneaux traversés au-dessus de la mer', sub: 'Pose-toi (ou saute, E) et retourne voir l\'Amirale : les patrouilleurs sont à toi', color: '#ffd34d' }, 200, 'Les anneaux de l\'Amirale'); }
        else O.toast('✈️ Anneau ' + M.anI + ' / 5 !', '#ffd34d', true);
      }
    } else if (M.anneaux) cacherAnneaux();
    if (s.am === 3) {
      if (!M.cibles) { M.cibles = { n: 0, e: [] }; [[-70, -30], [-95, 25], [-62, 68]].forEach(function (q) { var m = mCible(K); m.add(K.beam(0xff5a3a, 30, .5)); M.cibles.e.push(O.ennemi({ type: 'cible', nom: 'Cible flottante', hp: 90, w: 1.6, h: 3.6, aggro: 0, modele: m, x: PA.x + q[0], y: MER - .1, z: PA.z + q[1], update: function (e) { e.model.rotation.y = e.t * .4; e.pos.y = MER - .1 + sin(e.t * 1.5 + e.pos.x) * .08; }, mort: function () { var c = M.cibles; if (!c) return; c.n++; O.son('explode', { vol: .5 }); if (c.n >= 3) { finCibles(); s.am = 4; O.bravo({ title: 'CIBLES COULÉES !', text: '🎯 3 sur 3 : l\'Amirale Tempête te nomme Pilote d\'Élite', sub: 'Le JET et l\'HÉLICOPTÈRE du porte-avions sont à toi', color: '#ffd34d' }, 250, 'Les cibles de l\'Amirale'); O.medaille('ocean-amirale', "Pilote d'Élite", '🎖️', 'Réussir les 2 missions de l\'Amirale Tempête'); } else O.toast('🎯 Cible ' + c.n + ' / 3 coulée !', '#ffd34d', true); } })); }); }
    } else if (M.cibles) finCibles();
    void dt; void i;
  }
  function cacherAnneaux() { var O = M.O; if (M.anneaux) M.anneaux.forEach(function (m) { O.racine.remove(m); m.geometry.dispose(); }); M.anneaux = null; }
  function finCibles() { if (M.cibles) M.cibles.e.forEach(function (e) { e.die(true); }); M.cibles = null; }

  // ---------- le Requin Noir : patrouille, poursuite, boulets, reddition, amitié ----------
  function devenirAmi(O, comment) {
    var s = S(), R = M.req; if (s.ami) return; s.ami = comment === 'canon' ? 2 : 1; s.perro = 3; if (R.e) { R.e.die(true); R.e = null; } R.part = 9;
    O.bravo({ title: 'AMI DES PIRATES !', text: comment === 'canon' ? '🏳️ « Pitié, arrête ! Tu tires mieux que nous tous ! Soyons amis ! »' : '🦜 « JACASSE ! Mon petit plumeau ! Celui qui te ramène est mon ami pour la vie ! »', sub: 'Le Requin Noir ne tirera plus jamais sur toi', color: '#ff9a8a' }, 150, 'Ami des pirates');
    O.game.later(7, function () { O.toast("⚓ Barbe-Corail jette l'ancre à l'ÎLE DU CRÂNE, à l'ouest. Monte à bord de son galion : il a des épreuves de pirate pour toi !", '#ff9a8a', true); });
  }
  function pirates(dt, O) {
    var s = S(), R = M.req, Z = REG.PIRATES, g = O.game, pl = g.player, p = pl.pos, t = O.t, d = hyp(p.x - R.x, p.z - R.z);
    if (s.ami && !(R.part > 0)) { R.m.visible = false; return; }
    var tx, tz, vit = Z.croisiere, enBateau = pl.vehicle && pl.vehicle.marin, auCentre = hyp(R.x - Z.x, R.z - Z.z), porte = s.perro === 2, chasse = false;
    if (R.part > 0) { R.part -= dt; tx = ILE.x + 90; tz = ILE.z + 60; vit = 7; if (R.part <= 0) { R.m.visible = false; return; } }
    else if (R.rendu) { vit = 0; tx = p.x; tz = p.z; R.rendu += dt; if (R.rendu > 4.5) devenirAmi(O, 'canon'); }
    else if (porte && d < 75) { vit = d < 34 ? 0 : 2.5; tx = p.x; tz = p.z; if (d < 60 && !R.vuP) { R.vuP = 1; O.toast('🏴‍☠️ « Ne tirez pas ! Il a JACASSE ! Approche, moussaillon, approche... »', '#ff9a8a', true); } if (d < 26) { devenirAmi(O, 'perroquet'); return; } }
    else if (enBateau && d < Z.vue && auCentre < Z.lache && O.I.mode === 'playing') {
      chasse = true; vit = Z.vitesse; var a0 = Math.atan2(p.x - R.x, p.z - R.z) + (d < 36 ? PI / 2 : 0); tx = R.x + sin(a0) * 30; tz = R.z + cos(a0) * 30;
      if (t > R.alerte) { R.alerte = t + 45; O.popup({ title: 'PIRATES EN VUE !', text: '🏴‍☠️ Le Requin Noir te fonce dessus et prépare ses canons !', sub: 'File vite, il est lent... ou trouve comment devenir son ami', color: '#ff7a6a' }); O.son('roar', { vol: .5 }); }
      R.cd -= dt; if (d < Z.portee && R.cd <= 0) { R.cd = Z.cadence; bordee(O, R, p, pl); }
    } else { var a = (R.wp * 60) * PI / 180; tx = Z.x + cos(a) * Z.r; tz = Z.z + sin(a) * Z.r * .8; if (hyp(tx - R.x, tz - R.z) < 14) R.wp = (R.wp + 1) % 6; if (!enBateau && d < 60 && t > R.cri) { R.cri = t + 30; O.toast('🏴‍☠️ « Un nageur ? On ne tire pas sur les sardines ! Ha ha ha ! »', '#ff9a8a'); } }
    var cap = Math.atan2(-(tx - R.x), -(tz - R.z)); if (vit > 0 || R.rendu || porte) R.yaw += max(-.5 * dt, min(.5 * dt, angle(cap - R.yaw))) * (vit > 0 ? 1 : .6);
    R.v += (vit - R.v) * min(1, dt * .8); R.x -= sin(R.yaw) * R.v * dt; R.z -= cos(R.yaw) * R.v * dt;
    var vis = d < 300; R.m.visible = vis;
    if (R.e && (d > 330 || R.e.dead)) { if (!R.e.dead) R.e.die(true); R.e = null; }
    if (!vis) return;
    if (!R.e && !R.rendu && !(R.part > 0) && !s.ami && d < 260) { R.e = O.ennemi({ type: 'requinnoir', nom: 'Le Requin Noir', hp: Z.pv, w: 6.5, h: 7, aggro: 0, modele: new O.K.Group(), x: R.x, y: MER - .5, z: R.z, touche: function (e) { if (e.hp <= Z.pv * .5 && !R.moitie) { R.moitie = 1; O.toast('🏴‍☠️ « Aïe ! Ma belle peinture noire ! »', '#ff9a8a', true); } if (e.hp <= 0) { e.hp = 1; e.untargetable = true; R.rendu = .01; R.mem.blanc.visible = true; O.son('victory'); O.popup({ title: 'LE REQUIN NOIR SE REND !', text: '🏳️ Les pirates hissent le drapeau blanc', color: '#ffffff' }); } } }); R.e.hp = max(1, min(Z.pv, R.pv || Z.pv)); }
    if (R.e) { R.e.pos.set(R.x, MER - .5, R.z); R.pv = R.e.hp; }
    R.m.position.set(R.x, MER + sin(t * .9) * .14, R.z); R.m.rotation.set(sin(t * .9 + 1) * .02, R.yaw, sin(t * .7) * .035 + (chasse ? .02 : 0), 'YXZ');
    if (window.MCSillage && MCSillage.pret) MCSillage.navire('requin', R.m, R.x, R.z, R.yaw, R.v, 22, 5); else if (R.v > 1.5 && g.effects.puff && Math.random() < dt * 10) { var k = Math.random() < .5 ? -1 : 1; TV.set(R.x - sin(R.yaw) * 11 + cos(R.yaw) * k * 2.4, MER + .2, R.z - cos(R.yaw) * 11 - sin(R.yaw) * k * 2.4); g.effects.puff(TV, { n: 1, color: 0xffffff, size: .6, grow: 1.6, life: 1, rise: .5, spread: .5, alpha: .7 }); }
  }
  // une bordée : deux boulets en cloche vers le joueur (un peu à côté, pour que ce soit drôle et pas méchant)
  function bordee(O, R, p, pl) {
    var Z = REG.PIRATES, g = O.game, rx = cos(R.yaw), rz = -sin(R.yaw), cote = ((p.x - R.x) * rx + (p.z - R.z) * rz) > 0 ? 1 : -1, vh = pl.vehicle;
    [-3, 3].forEach(function (dz, i) {
      g.later(i * .35, function () {
        if (S().ami || M.req.rendu) return;
        var x0 = R.x + rx * cote * 3.6 - sin(R.yaw) * -dz, z0 = R.z + rz * cote * 3.6 - cos(R.yaw) * -dz, y0 = MER + 1.6, e = 1.2 + Math.random() * 4.2, ae = Math.random() * 6.28;
        var cx = p.x + (vh ? vh.vel.x : 0) * .9 + cos(ae) * e, cz = p.z + (vh ? vh.vel.z : 0) * .9 + sin(ae) * e, dist = hyp(cx - x0, cz - z0), T = max(.9, dist / 24), G = 9;
        var vx = (cx - x0) / T, vz = (cz - z0) / T, vy = (MER + .6 - y0 + .5 * G * T * T) / T;
        O.tir({ x: x0, y: y0, z: z0, dx: vx, dy: vy, dz: vz, vitesse: hyp(vx, vy, vz), dmg: Z.degats, ennemi: true, gravite: G, zone: 2.5, taille: .42, couleur: 0x16141c, vie: T + .15 });
        O.son('shot', { pitch: .42, vol: .7 }); TV.set(x0, y0, z0); if (g.effects.puff) g.effects.puff(TV, { n: 3, color: 0xd8d8d8, size: .7, grow: 2.4, life: .8, rise: .6, spread: .4, alpha: .7 });
        g.later(T, function () { O.eclat(cx, MER + .3, cz, [0xffffff, 0x9fdcff, 0x3aa6e6], 22); if (O.dist(cx, cz) < 30) O.son('wave', { vol: .5, pitch: 1.3 }); });
      });
    });
  }

  // ---------- chaque image ----------
  function update(dt, O) {
    var s = S(), g = O.game, pl = g.player, p = pl.pos, t = O.t, i, b;
    M.t += dt;
    // les bateaux abandonnés rentrent à leur place ; les décors lointains sont cachés
    if ((M.tic = (M.tic || 0) + 1) % 90 === 0) {
      for (i = 0; i < M.bateaux.length; i++) { b = M.bateaux[i]; if (pl.vehicle !== b && hyp(b.pos.x - b.spawn.x, b.pos.z - b.spawn.z) > 6 && hyp(b.pos.x - p.x, b.pos.z - p.z) > REG.RETOUR) { b.reset(); if (b.mem.sillage) b.mem.sillage.visible = false; } }
      for (i = 0; i < M.avions.length; i++) { b = M.avions[i]; if (pl.vehicle !== b && hyp(b.pos.x - b.spawn.x, b.pos.z - b.spawn.z) > 12 && hyp(b.pos.x - p.x, b.pos.z - p.z) > 220) b.reset(); }
      for (i = 0; i < M.decors.length; i++) { var dc = M.decors[i]; dc.g.visible = hyp(p.x - dc.x, p.z - dc.z) < 230; }
      var pres = null; for (i = 0; i < M.lieux.length; i++) if (hyp(p.x - M.lieux[i][0], p.z - M.lieux[i][1]) < 60) pres = M.lieux[i][2];
      if (pres && !s.vu[pres] && O.I.mode === 'playing') {
        s.vu[pres] = 1;
        if (pres === 'port') O.popup({ title: 'LE PORT DES COQUILLAGES', text: '⚓ Des bateaux à piloter, un capitaine, et la boutique de Mamie Bernique', sub: 'Parle au capitaine Bigorneau, sur le quai', color: '#ffd34d' });
        else if (pres === 'pa') O.popup({ title: OC.navireModele ? 'LE GOÉLAND' : 'LE PORTE-AVIONS', text: '✈️ Le Goéland, le plus grand navire de la mer !', sub: OC.navireModele ? '180 mètres, 4 niveaux, une vraie base militaire ! Monte par le ponton et parle au Commandant' : 'Monte par le ponton (côté ouest), puis par l\'escalier du hangar', color: '#cfe8ff' });
        else if (pres === 'ile') O.popup({ title: "L'ÎLE DU CRÂNE", text: '💀 Le repaire des pirates du Requin Noir', sub: s.ami ? 'Barbe-Corail t\'attend sur le pont de son galion' : 'Un grand galion noir est amarré au ponton', color: '#ff9a8a' });
        else if (pres === 'bouees') O.popup({ title: 'LE CIRCUIT DES BOUÉES', text: '🏁 Une course chronométrée en bateau de course', sub: 'Parle à Zélie Turbine, sur le radeau', color: '#7cf0ff' });
      }
      if (pres === 'port' || pres === 'sable') { var q = OC.lieuDe(pres === 'port' ? 'port' : 'portsable'); if (q) O.s.retour = { x: q.x, z: q.z }; }
    }
    pirates(dt, O);
    // Jacasse sur l'épaule (ou sur le bateau) quand on le ramène
    var porte = s.perro === 2 && !s.ami; M.perro.visible = porte;
    if (porte) { M.perro.position.set(p.x + cos(pl.yaw) * .45, p.y + (pl.vehicle ? 2.3 : 1.75) + sin(t * 3) * .04, p.z - sin(pl.yaw) * .45); M.perro.rotation.y = pl.vehicle ? pl.vehicle.yaw : pl.yaw; if (t > (M.blabla || 0) && O.I.mode === 'playing') { if (M.blabla) O.toast('🦜 « ' + JACASSE[(M.jq = (M.jq || 0) + 1) % JACASSE.length] + ' »', '#7fff9a'); M.blabla = t + 28; } }
    // le rayon qui guide vers le prochain rendez-vous
    var gx = null, gz = 0; if (porte) { gx = M.req.x; gz = M.req.z; } else if (s.ami && !s.fin && !s.pmA) { gx = GX - 9; gz = GZ; }
    M.guide.visible = gx != null && hyp(p.x - gx, p.z - gz) > 30; if (M.guide.visible) M.guide.position.set(gx, MER, gz);
    if (M.tmp) majTmp(dt, O); else if (s.pmA && s.ami && O.dist(ILE.x, ILE.z) < 200) lancerPM(O, s.pm + 1);
    if (M.course) majCourse(dt, O);
    if (s.am === 1 || s.am === 3 || M.anneaux || M.cibles) { if (O.dist(PA.x, PA.z) < 420) majAmirale(dt, O); else { if (M.anneaux) cacherAnneaux(); if (M.cibles) finCibles(); } }
  }
  OC.bateaux = M; M.REG = REG;
  /* FAIT : ports, bateaux (5 types, 9 bateaux), porte-avions + avion/jet/hélico + 2 missions, Requin Noir mobile + amitié (perroquet ou canon),
     Île du Crâne + galion en blocs + 4 épreuves + boussole + trésor, Circuit des Bouées + médailles.
     RESTE / FRAGILE : pas de carte ni de boussole à l'écran pour trouver les lieux lointains (on suit les rayons) ; les marches dans l'eau se montent en tapotant Espace ;
     les médailles du Circuit des Bouées sont réglées sur un pilote automatique (tour en 24 s), à ajuster après essai par un enfant. Tests : /home/user/work/t/bateaux/t*.js */
})();
