/* MEGA CHOOPS - Le Grand Océan : LES FONDS MARINS (décembre 2026)
   - la vie partout en mer (bancs de poissons, tortues, raies, méduses, crabes, dauphins, mouettes, algues, coraux),
   - le Récif Arc-en-Ciel devant le Port des Coquillages,
   - les petits monstres (piranhas, oursins, murènes, requins, pieuvres cracheuses),
   - 3 épaves où l'on entre (le chalutier, le galion, le cargo) et leurs 9 souvenirs,
   - 3 grottes cachées avec une poche d'air (perles géantes, vieux poulpe aux devinettes, cristaux),
   - Clapotis-les-Bains, le village englouti, et la mission de la cloche,
   - 14 trésors de la mer, et les amis : Plouf le dauphin, Bernard l'ermite, Carapatte la tortue taxi.
   S'appuie sur jouer/ocean.js (MCOcean). Ne modifie aucun autre fichier. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, rond = Math.round, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, atan2 = Math.atan2;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    RECIF: { x: 306, z: 174, fond: 15, plat: 13 },   // le Récif Arc-en-Ciel (7 m de fond : le premier plongeon)
    BANCS: 8,              // bancs de poissons autour du joueur
    MEDUSES: 5, TORTUES: 2, RAIES: 2, CRABES: 4, DAUPHINS: 3, MOUETTES: 3, DECOR: 18,
    REQUINS: [[0, 1.05, 2.6], [1, 1.15, 2.2], [2, 2.6, 1.5]],   // requins paisibles : sorte, taille, vitesse
    PIQURE: 4,             // dégâts d'une méduse
    MAX_MONSTRES: 18,      // monstres vivants en même temps
    RETOUR_MONSTRE: 40,    // secondes avant qu'un monstre vaincu revienne
    CHANCE_PERLE: .45,     // chance qu'un monstre vaincu lâche une perle
    PERLES_ECHANGE: 5, PRIX_ECHANGE: 80,   // Bernard l'ermite : 5 perles contre 80 pièces
    TRESOR: [30, 60],      // pièces d'un trésor de la mer (du plus proche au plus lointain)
    FIN_TRESORS: 400, FIN_SOUVENIRS: 400, FIN_VILLAGE: 300, FIN_PERLES: 200, FIN_POULPE: 250, COFFRE_CRISTAL: 300,
    REMORQUE: 15           // vitesse de Plouf quand il te tire (blocs par seconde)
  };
  OC.fondsREG = REG;

  // ---------- les lieux (on ajuste ceux du socle) ----------
  OC.lieu({ id: 'recif', nom: 'Le Récif Arc-en-Ciel', x: REG.RECIF.x, z: REG.RECIF.z, fond: REG.RECIF.fond, plat: REG.RECIF.plat });
  OC.lieu({ id: 'grotte1', fond: 8, plat: 18 });
  OC.lieu({ id: 'grotte2', fond: 7, plat: 18 });
  OC.lieu({ id: 'grotte3', fond: 8, plat: 18 });
  OC.lieu({ id: 'epave1', fond: 12, plat: 16 });

  // =====================================================================================
  //  1. LE CHANTIER : tout ce qui est en vrais blocs (récif, épaves, grottes, village)
  // =====================================================================================
  OC.chantier(function (C) {
    var t0 = Date.now(), v = C.v, set = C.set, get = C.get, boite = C.boite;
    var P = C.poi.fonds = { air: [], bancs: [], nids: [], abris: [], coffres: [], souvenirs: [], objets: [], grottes: {}, coraux: [], lampes: [] };
    function id(n, d) { return v[n] != null ? v[n] : v[d || 'STONE']; }
    var PL = id('PLANKS'), WD = id('WOOD', 'PLANKS'), ST = id('STONE'), MO = id('MOSS'), IR = id('IRON'), BR = id('BRICK'), RF = id('ROOF', 'BRICK'), WI = id('WINDOW', 'ICE'), CO = id('CONCRETE', 'STONE'),
      LA = id('LAMP', 'GOLD'), GL = id('GOLDLAMP', 'LAMP'), OB = id('OBSIDIAN'), GR = id('GRAVEL'), SA = id('SAND'), BK = id('BARK', 'WOOD'), GO = id('GOLD'), TU = id('TUFT', 'MOSS'), FU = id('FURN', 'IRON'),
      CR = id('CRYSTAL', 'ICE'), IC = id('ICE'), IB = id('ICEBRICK', 'ICE'), SN = id('SNOW'), DI = id('DIAMOND', 'ICE'), SR = id('STAR', 'GOLD'), MA = id('MARBLE'), GB = id('GOLDBRICK', 'GOLD');
    function vide(x0, y0, z0, x1, y1, z1) { boite(x0, y0, z0, x1, y1, z1, 0); }
    function algue(x, y, z) { if (get(x, y, z) === 0 && get(x, y - 1, z) > 0) set(x, y, z, TU); }

    // une coque de bateau le long de x. o : x0, z, n (longueur), hw (demi-largeur), ht (hauteur de la cale), y(i) (fond de la section i),
    // dir, quille, pont, mur(i, h), proue (sections effilées au bout), poupe (fermée au début)
    function coque(o) {
      for (var i = 0; i < o.n; i++) {
        var x = o.x0 + o.dir * i, y = o.y(i), w = o.hw, k = o.n - 1 - i;
        if (o.proue && k < o.proue) w = max(0, o.hw - (o.proue - k));
        for (var z = -w; z <= w; z++) {
          var bord = abs(z) === w || (o.poupe && i === 0) || (o.proue && k === 0);
          for (var yy = y; yy <= y + o.ht + 1; yy++) set(x, yy, o.z + z, yy === y ? o.quille : yy === y + o.ht + 1 ? o.pont : bord ? o.mur(i, yy - y) : 0);
        }
      }
    }

    // ------------------------------------------------------------------ le Récif Arc-en-Ciel
    function recif() {
      var L = C.lieu('recif'), cx = L.x, cz = L.z, f = L.fond, rnd = C.hasard(4242), cor = [BR, GO, SN, IC, CR, MO, SR, RF], H = {}, i, x, z, y, dx, dz;
      C.poser(cx - 16, cz - 16, cx + 16, cz + 16);
      function haut(x, z) { return H[x + ',' + z] || f; }
      for (i = 0; i < 15; i++) {
        var a = i / 15 * TAU + rnd() * .4, r = 5 + rnd() * 6.5, n = 1 + bas(rnd() * 3), col = cor[bas(rnd() * cor.length)]; x = rond(cx + cos(a) * r); z = rond(cz + sin(a) * r);
        for (dx = -1; dx <= 1; dx++) for (dz = -1; dz <= 1; dz++) { var h = n - abs(dx) - abs(dz) + (rnd() < .3 ? 1 : 0); for (y = 0; y < h; y++) set(x + dx, f + y, z + dz, y === h - 1 ? col : rnd() < .5 ? ST : col); if (h > 0) H[(x + dx) + ',' + (z + dz)] = max(haut(x + dx, z + dz), f + h); }
      }
      // l'arche de corail, au milieu : on passe dessous
      for (y = 0; y < 3; y++) { set(cx - 2, f + y, cz - 1, y % 2 ? GO : BR); set(cx + 2, f + y, cz - 1, y % 2 ? BR : GO); }
      for (x = -2; x <= 2; x++) set(cx + x, f + 3, cz - 1, x % 2 ? SR : BR);
      H[(cx - 2) + ',' + (cz - 1)] = H[(cx + 2) + ',' + (cz - 1)] = f + 4;
      for (i = 0; i < 46; i++) { var a2 = rnd() * TAU, r2 = rnd() * 13; x = rond(cx + cos(a2) * r2); z = rond(cz + sin(a2) * r2); if (get(x, f, z) === 0) set(x, f, z, [id('FLOWER_R', 'TUFT'), id('FLOWER_Y', 'TUFT'), id('FLOWER_B', 'TUFT'), TU][bas(rnd() * 4)]); }
      // les coraux en relief (un seul maillage, fabriqué par le module)
      for (i = 0; i < 64; i++) { var a3 = rnd() * TAU, r3 = 1.5 + rnd() * 12.5, fx = cx + cos(a3) * r3, fz = cz + sin(a3) * r3; if (abs(fx - cx) < 2 && abs(fz - cz + 1) < 2) continue; P.coraux.push([fx - cx, haut(bas(fx), bas(fz)) - f, fz - cz, bas(rnd() * 5), bas(rnd() * 6), rnd()]); }
      P.recif = { x: cx + .5, y: f, z: cz + .5 };
      P.air.push([cx + 4.5, f, cz + 5.5]);
      P.bancs.push([cx, f + 2.6, cz - 1], [cx - 7, f + 2, cz + 5], [cx + 8, f + 3, cz - 4]);
    }

    // ------------------------------------------------------------------ épave 1 : le petit chalutier penché
    function chalutier() {
      var L = C.lieu('epave1'), cx = L.x, cz = L.z, f = L.fond, rnd = C.hasard(101), x0 = cx - 7, i, x, z;
      C.poser(cx - 13, cz - 9, cx + 13, cz + 9);
      var yb = function (i) { return f - 1 + bas(i / 5); };
      coque({ x0: x0, z: cz, n: 15, hw: 2, ht: 3, y: yb, dir: 1, quille: WD, pont: PL, mur: function (i, h) { return h === 3 ? WD : rnd() < .12 ? MO : PL; }, proue: 2, poupe: true });
      vide(cx - 1, f + 1, cz + 2, cx + 1, f + 3, cz + 2);                // la brèche dans la coque (côté sud) : l'entrée
      set(cx - 2, f + 3, cz + 2, 0); set(cx + 2, f + 1, cz + 2, 0);
      vide(x0 + 11, f + 5, cz, x0 + 12, f + 5, cz);                      // l'écoutille de la proue
      // la cabine, sur le pont arrière
      for (x = x0; x <= x0 + 3; x++) for (z = -2; z <= 2; z++) {
        var bord = x === x0 || x === x0 + 3 || abs(z) === 2;
        if (bord) { set(x, f + 4, cz + z, PL); set(x, f + 5, cz + z, (abs(z) === 2 && x > x0 && x < x0 + 3) || (abs(z) === 1 && (x === x0 || x === x0 + 3)) || (z === 0 && x === x0) ? WI : PL); }
        set(x, f + 6, cz + z, RF);
      }
      vide(x0 + 3, f + 4, cz, x0 + 3, f + 5, cz);                        // la porte de la cabine
      for (i = 5; i <= 7; i++) set(x0 + 7, f + i, cz, WD);               // le mât et sa lanterne
      set(x0 + 8, f + 7, cz, PL); set(x0 + 9, f + 7, cz, PL); set(x0 + 9, f + 6, cz, GL);
      set(x0 + 3, f - 1, cz, LA); set(x0 + 12, f + 5, cz + 1, GL); set(x0 + 8, f, cz - 1, LA);
      set(x0 + 6, f + 4, cz - 1, 0); set(x0 + 9, f + 4, cz + 1, 0);       // des planches du pont ont lâché
      // l'ancre sur le sable, des algues
      set(cx + 10, f, cz - 5, IR); set(cx + 11, f, cz - 5, IR); set(cx + 9, f, cz - 5, IR); set(cx + 10, f, cz - 4, IR); set(cx + 10, f, cz - 6, IR);
      for (i = 0; i < 26; i++) { x = cx - 9 + bas(rnd() * 19); z = cz - 5 + bas(rnd() * 11); algue(x, C.dessus(x, z, 21, 0), z); }
      P.epave1 = { x: cx + .5, y: f, z: cz + .5, entree: [cx + .5, f + 1, cz + 4.5] };
      P.coffres.push({ id: 'e1', x: x0 + 12.5, y: f + 2, z: cz + .5, yaw: Math.PI / 2, pieces: 60 });
      P.souvenirs.push({ id: 'lanterne', x: x0 + 1.5, y: f + 4, z: cz + .5 }, { id: 'livre', x: x0 + 1.5, y: f, z: cz + .5 }, { id: 'canne', x: cx + 10.5, y: f + 1, z: cz - 4.5 });
      P.air.push([cx + .5, f, cz + 5.5]);
      P.nids.push({ t: 'oursin', x: cx - 6, y: f, z: cz - 4.5, bx: cx + 6, bz: cz - 4.5 });
      P.abris.push([cx - 8, cz - 3, cx + 8, cz + 3]);
      P.bancs.push([cx + 2, f + 7.5, cz]);
    }

    // ------------------------------------------------------------------ épave 2 : le galion cassé en deux
    function galion() {
      var L = C.lieu('epave2'), cx = L.x, cz = L.z, f = L.fond, rnd = C.hasard(202), xa = cx - 21, xb = cx - 1, zb = cz + 2, i, x, z, y;
      C.poser(cx - 26, cz - 12, cx + 24, cz + 14);
      var mur = function (i, h) { return h === 2 ? WD : rnd() < .1 ? MO : PL; };
      // la moitié arrière (posée à plat), avec le château et la cabine du capitaine
      coque({ x0: xa, z: cz, n: 15, hw: 3, ht: 3, y: function () { return f - 1; }, dir: 1, quille: WD, pont: PL, mur: mur, poupe: true });
      for (x = xa; x <= xa + 6; x++) for (z = -3; z <= 3; z++) {
        var bord = x === xa || x === xa + 6 || abs(z) === 3;
        if (bord) for (y = 4; y <= 6; y++) set(x, f + y, cz + z, y === 5 && ((x === xa && abs(z) < 3) || (abs(z) === 3 && (x === xa + 2 || x === xa + 4))) ? WI : y === 6 ? WD : PL);
        set(x, f + 7, cz + z, PL);
      }
      vide(xa + 6, f + 4, cz, xa + 6, f + 5, cz);                        // la porte de la cabine
      C.sec(xa + 1, f + 4, cz - 2, xa + 5, f + 6, cz + 2);               // la cabine du capitaine : une poche d'air
      set(xa, f + 8, cz - 3, GL); set(xa, f + 8, cz + 3, GL); set(xa + 6, f + 8, cz - 3, WD); set(xa + 6, f + 8, cz + 3, WD);
      set(xa + 3, f + 7, cz, GL);                                        // le lustre de la cabine
      vide(xa + 9, f + 3, cz - 1, xa + 10, f + 3, cz);                   // l'écoutille du pont
      for (y = 4; y <= 12; y++) set(xa + 11, f + y, cz, WD);             // le grand mât, sa vigie et sa vergue
      for (x = -1; x <= 1; x++) for (z = -1; z <= 1; z++) if (x || z) set(xa + 11 + x, f + 10, cz + z, PL);
      for (z = -3; z <= 3; z++) if (z) set(xa + 11, f + 8, cz + z, PL);
      // les canons (sabords), les tonneaux
      function canon(x, yy, zc, s) { set(x, yy, zc + s * 2, OB); set(x, yy, zc + s * 3, OB); set(x, yy, zc + s * 4, OB); set(x, yy - 1, zc + s * 2, WD); }
      canon(xa + 8, f + 1, cz, 1); canon(xa + 8, f + 1, cz, -1); canon(xa + 12, f + 1, cz, 1); canon(xa + 12, f + 1, cz, -1);
      [[2, -2, 0], [2, -1, 0], [3, -2, 0], [2, -2, 1], [5, 2, 0], [6, 2, 0], [6, 1, 0], [6, 2, 1], [10, 2, 0]].forEach(function (q) { set(xa + q[0], f + q[2], cz + q[1], BK); });
      set(xa + 4, f - 1, cz, LA); set(xa + 9, f - 1, cz + 1, LA);
      // la moitié avant (décalée et relevée vers la proue)
      var yb = function (i) { return f - 1 + bas(i / 4); };
      coque({ x0: xb, z: zb, n: 14, hw: 3, ht: 3, y: yb, dir: 1, quille: WD, pont: PL, mur: mur, proue: 3 });
      set(xb + 14, f + 6, zb, WD); set(xb + 15, f + 7, zb, WD); set(xb + 16, f + 7, zb, WD); set(xb + 17, f + 8, zb, WD);   // le beaupré
      for (y = 5; y <= 9; y++) set(xb + 6, f + y, zb, WD);               // le mât de misaine, cassé
      canon(xb + 5, f + 2, zb, 1); canon(xb + 5, f + 2, zb, -1);
      vide(xb + 9, f + 5, zb, xb + 10, f + 5, zb);                       // l'écoutille de l'avant
      set(xb + 7, f, zb + 1, LA); set(xb + 3, f, zb - 2, BK); set(xb + 3, f, zb - 1, BK);
      // les bords déchiquetés de la cassure
      for (i = 0; i < 2; i++) for (z = -3; z <= 3; z++) for (y = 1; y <= 4; y++) { if (rnd() < .5 - i * .2) set(xa + 14 - i, f - 1 + y, cz + z, 0); if (rnd() < .5 - i * .2) set(xb + i, f - 1 + y, zb + z, 0); }
      // entre les deux : le mât tombé, des tonneaux et de l'or éparpillés
      for (i = 0; i <= 9; i++) set(cx - 8 + i, f, cz + 7 + bas(i / 3), WD);
      [[-4, 1], [-3, -2], [-5, 4]].forEach(function (q) { set(cx + q[0], f, cz + q[1], BK); });
      [[-6, -1], [-3, 2], [-2, -3], [-4, 5]].forEach(function (q) { set(cx + q[0], f - 1, cz + q[1], GO); });
      for (i = 0; i < 50; i++) { x = cx - 24 + bas(rnd() * 46); z = cz - 9 + bas(rnd() * 20); algue(x, C.dessus(x, z, 21, 0), z); }
      P.epave2 = { x: cx + .5, y: f, z: cz + .5 };
      P.coffres.push({ id: 'e2a', x: xa + 1.5, y: f, z: cz + .5, yaw: -Math.PI / 2, pieces: 80 }, { id: 'e2b', x: xa + 1.5, y: f + 4, z: cz + 1.5, yaw: -Math.PI / 2, pieces: 150 }, { id: 'e2c', x: xb + 9.5, y: f + 2, z: zb + 1.5, yaw: Math.PI / 2, pieces: 80 });
      P.souvenirs.push({ id: 'longuevue', x: xa + 2.5, y: f + 4, z: cz - 1.5 }, { id: 'cloche', x: cx - 4.5, y: f, z: cz + 3.5 }, { id: 'proue', x: xb + 17.5, y: f + 5.6, z: zb + .5 });
      P.air.push([cx - 3.5, f, cz - 5.5], [xb + 3.5, f + 1, zb + 7.5]);
      P.nids.push({ t: 'murene', x: xa + 3.6, y: f + .1, z: cz - 1.5, yaw: -Math.PI / 2 }, { t: 'piranha', x: cx - 4, y: f + 3, z: cz + 2 }, { t: 'piranha', x: cx - 2, y: f + 4, z: cz - 2 }, { t: 'piranha', x: cx - 6, y: f + 2.5, z: cz + 5 }, { t: 'requin', x: cx - 4, y: f + 7, z: cz + 1, r: 21 });
      P.abris.push([xa - 1, cz - 4, xa + 15, cz + 4], [xb - 1, zb - 4, xb + 14, zb + 4]);
      P.bancs.push([cx - 10, f + 9, cz + 1], [xb + 7, f + 9, zb]);
    }

    // ------------------------------------------------------------------ épave 3 : le grand cargo rouillé
    function cargo() {
      var L = C.lieu('epave3'), cx = L.x, cz = L.z, f = L.fond, rnd = C.hasard(303), x0 = cx - 23, i, x, z, y;
      C.poser(cx - 27, cz - 10, cx + 28, cz + 10);
      coque({ x0: x0, z: cz, n: 46, hw: 5, ht: 4, y: function () { return f - 1; }, dir: 1, quille: IR, pont: CO, mur: function (i, h) { return rnd() < .07 ? MO : h <= 2 ? BR : IR; }, proue: 4, poupe: true });
      // la cloison et la salle des machines (à l'arrière, sous le château)
      for (z = -4; z <= 4; z++) for (y = 0; y <= 3; y++) set(x0 + 12, f + y, cz + z, IR);
      vide(x0 + 12, f, cz, x0 + 12, f + 1, cz);
      boite(x0 + 3, f, cz - 2, x0 + 7, f + 1, cz - 1, FU); boite(x0 + 3, f, cz + 1, x0 + 7, f + 1, cz + 2, FU);
      boite(x0 + 2, f + 3, cz - 4, x0 + 10, f + 3, cz - 4, IR); boite(x0 + 2, f + 3, cz + 4, x0 + 10, f + 3, cz + 4, IR);
      set(x0 + 5, f + 2, cz - 2, IR); set(x0 + 5, f + 3, cz - 2, IR); set(x0 + 5, f + 2, cz + 2, IR); set(x0 + 5, f + 3, cz + 2, IR);
      set(x0 + 5, f - 1, cz, LA); set(x0 + 10, f - 1, cz, LA);
      // le château : la salle du bas, puis la cabine de pilotage (poche d'air) en haut
      for (x = x0 + 2; x <= x0 + 10; x++) for (z = -4; z <= 4; z++) {
        var bord = x === x0 + 2 || x === x0 + 10 || abs(z) === 4;
        for (y = 5; y <= 12; y++) { var b = 0; if (y === 8 || y === 12) b = CO; else if (bord) b = y === 10 ? WI : y === 6 && (x + z) % 3 === 0 ? WI : y === 11 ? IR : CO; set(x, f + y, cz + z, b); }
      }
      vide(x0 + 10, f + 5, cz - 2, x0 + 10, f + 6, cz - 2); vide(x0 + 6, f + 5, cz + 4, x0 + 6, f + 6, cz + 4);          // les portes
      vide(x0 + 8, f + 4, cz + 1, x0 + 9, f + 4, cz + 2);                                                            // la trappe vers les machines
      // l'escalier vers la cabine : des marches, et le trou dans le plancher
      vide(x0 + 3, f + 8, cz, x0 + 4, f + 8, cz + 2);
      for (i = 0; i <= 3; i++) boite(x0 + 3, f + 5, cz + i, x0 + 4, f + 5 + i, cz + i, IR);
      C.sec(x0 + 3, f + 9, cz - 3, x0 + 9, f + 11, cz + 3); C.sec(x0 + 3, f + 8, cz, x0 + 4, f + 8, cz + 2);
      boite(x0 + 9, f + 9, cz - 2, x0 + 9, f + 9, cz + 2, IR); set(x0 + 9, f + 9, cz, LA); set(x0 + 6, f + 12, cz, LA); set(x0 + 6, f + 8, cz - 2, LA);
      boite(x0 + 6, f + 13, cz - 1, x0 + 7, f + 14, cz, BR); boite(x0 + 6, f + 14, cz - 1, x0 + 7, f + 14, cz, OB);  // la cheminée
      // les grandes trappes du pont, les conteneurs
      vide(x0 + 15, f + 4, cz - 3, x0 + 20, f + 4, cz + 3); vide(x0 + 30, f + 4, cz - 3, x0 + 35, f + 4, cz + 3);
      function conteneur(xa, ya, za, bloc, ouvert) { boite(xa, ya, za, xa + 5, ya + 3, za + 3, bloc); vide(xa + 1, ya + 1, za + 1, xa + 4, ya + 2, za + 2); if (ouvert > 0) vide(xa + 5, ya + 1, za + 1, xa + 5, ya + 2, za + 2); if (ouvert < 0) vide(xa, ya + 1, za + 1, xa, ya + 2, za + 2); }
      conteneur(x0 + 22, f, cz - 4, BR, 0); conteneur(x0 + 13, f, cz + 1, IB, 1); conteneur(x0 + 29, f, cz - 4, GB, -1); conteneur(x0 + 36, f, cz + 1, RF, 0);
      conteneur(x0 + 22, f + 5, cz - 4, IB, 0); conteneur(x0 + 22, f + 5, cz + 1, BR, 1); conteneur(x0 + 22, f + 9, cz - 3, RF, 0); conteneur(x0 + 36, f + 5, cz - 2, GB, 0);
      // la grande déchirure dans la coque (côté sud) : l'entrée
      vide(x0 + 24, f, cz + 5, x0 + 28, f + 2, cz + 5); set(x0 + 23, f + 1, cz + 5, 0); set(x0 + 29, f, cz + 5, 0); set(x0 + 26, f + 3, cz + 5, 0);
      // la grue, la chaîne de l'ancre
      for (y = 5; y <= 10; y++) set(x0 + 39, f + y, cz + 3, IR); for (z = 0; z <= 3; z++) set(x0 + 39, f + 10, cz + z, IR);
      for (i = 0; i <= 4; i++) set(cx + 23 + bas(i * .8), f + 4 - i, cz + 3, IR);
      set(x0 + 20, f - 1, cz, LA); set(x0 + 32, f - 1, cz, LA); set(x0 + 40, f + 4, cz, LA); set(x0 + 14, f + 4, cz - 4, GL); set(x0 + 44, f + 5, cz, GL);
      for (i = 0; i < 50; i++) { x = cx - 26 + bas(rnd() * 52); z = cz - 9 + bas(rnd() * 19); algue(x, C.dessus(x, z, 21, 0), z); }
      P.epave3 = { x: cx + .5, y: f, z: cz + .5 };
      P.coffres.push({ id: 'e3a', x: x0 + 4.5, y: f + 9, z: cz - 2.5, yaw: 0, pieces: 150 }, { id: 'e3b', x: x0 + 32.5, y: f + 1, z: cz - 2, yaw: Math.PI / 2, pieces: 100 });
      P.souvenirs.push({ id: 'cle', x: x0 + 9.5, y: f, z: cz - 2.5 }, { id: 'casque', x: x0 + 24.5, y: f + 6, z: cz + 3 }, { id: 'radio', x: x0 + 8.5, y: f + 9, z: cz + .5 });
      P.air.push([cx + 3.5, f, cz + 8.5], [x0 + 18.5, f, cz + .5]);
      P.nids.push({ t: 'oursin', x: x0 + 14, y: f, z: cz + .5, bx: x0 + 40, bz: cz + .5 }, { t: 'oursin', x: x0 + 40, y: f + 5, z: cz - 3.5, bx: x0 + 30, bz: cz - 3.5 }, { t: 'pieuvre', x: x0 + 42.5, y: f + 5, z: cz + .5 }, { t: 'murene', x: x0 + 14.6, y: f + 1.1, z: cz + 3, yaw: -Math.PI / 2 }, { t: 'requin', x: cx, y: f + 8, z: cz + 18, r: 22 }, { t: 'piranha', x: x0 - 4, y: f + 4, z: cz - 2 }, { t: 'piranha', x: x0 - 5, y: f + 5, z: cz + 3 });
      P.abris.push([x0 - 1, cz - 6, x0 + 47, cz + 6]);
      P.bancs.push([x0 + 30, f + 9, cz + 1]);
    }

    // ------------------------------------------------------------------ les grottes cachées : un gros rocher creux
    function grotte(idL, dir, style) {
      var L = C.lieu(idL), cx = L.x, cz = L.z, f = L.fond, Fr = f + 3, rnd = C.hasard(cx * 7 + cz * 3 + 11), dx = dir[0], dz = dir[1], lx = -dz, lz = dx, x, y, z, t, u, r;
      C.poser(cx - 17, cz - 17, cx + 17, cz + 17);
      var X = function (t, u) { return cx + dx * t + lx * u; }, Z = function (t, u) { return cz + dz * t + lz * u; };
      var sol = style === 'perles' ? SA : style === 'poulpe' ? GR : IB, lampe = style === 'perles' ? GL : LA;
      for (x = -14; x <= 14; x++) for (z = -14; z <= 14; z++) {
        r = hyp(x, z); var R0 = 12 + 1.6 * C.bruit((cx + x) * .31, (cz + z) * .31); if (r >= R0) continue;
        var top = min(f + 10, f + rond(10.4 * (1 - Math.pow(r / R0, 2.4)) + 1.5 * C.bruit((cx + x) * .47 + 9, (cz + z) * .47) * min(1, r / 7)));   // un rocher bosselé, jamais plus haut que y = fond + 10
        for (y = f; y < top; y++) set(cx + x, y, cz + z, y === top - 1 ? (rnd() < .35 ? MO : style === 'poulpe' && rnd() < .3 ? OB : style === 'cristal' && rnd() < .12 ? CR : ST) : ST);
        if (rnd() < .22 && top > f) set(cx + x, top, cz + z, TU);
      }
      function dedans(x, z) { return (abs(x) <= 6 && abs(z) <= 3) || (abs(x) <= 3 && abs(z) <= 6) || (abs(x) <= 5 && abs(z) <= 5); }
      for (x = -6; x <= 6; x++) for (z = -6; z <= 6; z++) { if (!dedans(x, z)) continue; r = hyp(x, z); var hi = r < 3.5 ? 5 : r < 5.5 ? 4 : 3; for (y = 0; y < hi; y++) set(cx + x, Fr + y, cz + z, 0); set(cx + x, Fr - 1, cz + z, sol); }
      // la rampe (un petit bassin : on sort de l'eau en marchant) et le boyau
      for (t = 3; t <= 6; t++) for (u = -1; u <= 1; u++) { var h0 = t === 3 ? Fr - 1 : t === 4 ? Fr - 2 : f; for (y = h0; y <= Fr + 2; y++) set(X(t, u), y, Z(t, u), 0); set(X(t, u), h0 - 1, Z(t, u), sol); }
      function boyau(ta, tb, ua, ub) { for (var t = ta; t <= tb; t++) for (var u = ua; u <= ub; u++) { set(X(t, u), f, Z(t, u), 0); set(X(t, u), f + 1, Z(t, u), 0); if (get(X(t, u), f + 2, Z(t, u)) === TU) set(X(t, u), f + 2, Z(t, u), 0); } }
      boyau(7, 9, 0, 1); boyau(9, 10, 0, 3); boyau(10, 15, 2, 3);
      for (u = 2; u <= 3; u++) { set(X(11, u), f + 2, Z(11, u), ST); set(X(11, u), f + 3, Z(11, u), MO); set(X(12, u), f + 2, Z(12, u), ST); }
      set(X(8, 2), f + 1, Z(8, 2), GL);                                 // la lueur au fond du boyau
      for (t = 12; t <= 15; t++) for (u = 0; u <= 5; u++) if (rnd() < .7) algue(X(t, u), f, Z(t, u));   // l'entrée est cachée derrière les algues
      // les lumières de la salle
      [[2, 2], [-2, 2], [2, -2], [-2, -2]].forEach(function (q) { set(cx + q[0], Fr + 5, cz + q[1], lampe); });
      [[7, 0], [-7, 0], [0, 7], [0, -7]].forEach(function (q) { if (get(cx + q[0], Fr + 1, cz + q[1])) set(cx + q[0], Fr + 1, cz + q[1], lampe); });
      C.sec(cx - 6, Fr, cz - 3, cx + 6, Fr + 5, cz + 3); C.sec(cx - 3, Fr, cz - 6, cx + 3, Fr + 5, cz + 6); C.sec(cx - 5, Fr, cz - 5, cx + 5, Fr + 5, cz + 5);
      var G = P.grottes[idL] = { x: cx + .5, y: Fr, z: cz + .5, f: f, dx: dx, dz: dz, bassin: [X(4.5, 0) + .5, Fr - .14, Z(4.5, 0) + .5], entree: [X(13, 2.5) + .5, f, Z(13, 2.5) + .5], pts: [] };
      var pt = function (t, u, y) { return [X(t, u) + .5, Fr + (y || 0), Z(t, u) + .5]; };
      if (style === 'perles') {
        [[-5, 0], [-4, -3], [-4, 3], [-2, -5], [-2, 5], [0, -4], [0, 4], [-2, 0]].forEach(function (q) { G.pts.push(pt(q[0], q[1])); });
        [[-6, 2], [-3, -6], [1, 6]].forEach(function (q) { if (get(X(q[0], q[1]), Fr, Z(q[0], q[1]))) set(X(q[0], q[1]), Fr, Z(q[0], q[1]), CR); });
      } else if (style === 'poulpe') {
        for (u = -1; u <= 1; u++) { set(X(-5, u), Fr, Z(-5, u), OB); set(X(-4, u), Fr, Z(-4, u), u ? GO : OB); }
        [-3, 0, 3].forEach(function (u) { set(X(-1, u), Fr, Z(-1, u), MA); G.pts.push(pt(-1, u, 1)); });
        G.poulpe = pt(-4.5, 0, 1); G.poulpe[0] -= dx * .5 ; G.poulpe[2] -= dz * .5; G.coffre = pt(-3, 5); G.parle = pt(-2, 0);
        P.coffres.push({ id: 'poulpe', x: G.coffre[0], y: Fr, z: G.coffre[2], yaw: atan2(lx, lz), pieces: REG.FIN_POULPE });
      } else {
        for (x = -8; x <= 8; x++) for (z = -8; z <= 8; z++) for (y = Fr - 1; y <= Fr + 5; y++) {
          var b = get(cx + x, y, cz + z); if (!b || b === lampe || b === sol || !dedans(max(-6, min(6, x)), max(-6, min(6, z)))) continue;
          if ((get(cx + x + 1, y, cz + z) === 0 || get(cx + x - 1, y, cz + z) === 0 || get(cx + x, y, cz + z + 1) === 0 || get(cx + x, y, cz + z - 1) === 0 || get(cx + x, y - 1, cz + z) === 0) && abs(x) <= 7 && abs(z) <= 7 && rnd() < .5) set(cx + x, y, cz + z, [CR, CR, IC, DI, SR, CR][bas(rnd() * 6)]);
        }
        [[-3, -3, 2], [-4, 2, 1], [0, -5, 2], [1, 4, 1], [-5, -1, 3], [-1, 5, 2], [2, -4, 1]].forEach(function (q) { for (y = 0; y < q[2]; y++) set(X(q[0], q[1]), Fr + y, Z(q[0], q[1]), y === q[2] - 1 && q[2] > 1 ? SR : CR); });
        set(X(-4, 0), Fr - 1, Z(-4, 0), GL); G.coffre = pt(-3, 0);
        P.coffres.push({ id: 'cristal', x: G.coffre[0], y: Fr, z: G.coffre[2], yaw: atan2(dx, dz), pieces: REG.COFFRE_CRISTAL });
      }
      P.air.push(G.entree);
      P.bancs.push([G.entree[0] + dx * 4, f + 3, G.entree[2] + dz * 4]);
      return G;
    }

    // ------------------------------------------------------------------ Clapotis-les-Bains, le village englouti
    function village() {
      var L = C.lieu('village'), cx = L.x, cz = L.z, f = L.fond, rnd = C.hasard(808), x, y, z, i, r;
      C.poser(cx - 40, cz - 32, cx + 44, cz + 28);
      // la place pavée, les 4 rues
      for (x = -31; x <= 31; x++) for (z = -31; z <= 31; z++) { r = hyp(x, z); if (r <= 9.3) set(cx + x, f - 1, cz + z, (x + z) & 1 ? ST : GR); else if (r < 31 && (abs(x) <= 1 || abs(z) <= 1) && rnd() < .9) set(cx + x, f - 1, cz + z, GR); }
      // la fontaine
      for (x = -4; x <= 4; x++) for (z = -4; z <= 4; z++) { r = hyp(x, z); if (r >= 2.5 && r < 3.7) set(cx + x, f, cz + z, rnd() < .2 ? MO : ST); else if (r < 2.5) set(cx + x, f - 1, cz + z, IC); }
      for (y = 0; y <= 2; y++) set(cx, f + y, cz, ST); set(cx, f + 3, cz, GL); set(cx + 1, f + 2, cz, IC); set(cx - 1, f + 2, cz, IC); set(cx, f + 2, cz + 1, IC); set(cx, f + 2, cz - 1, IC);
      // une maison abîmée : intérieur x0..x0+w-1, z0..z0+d-1. porte : 0 nord, 1 est, 2 sud, 3 ouest
      function maison(x0, z0, w, d, h, mur, porte, degat) {
        var x1 = x0 + w - 1, z1 = z0 + d - 1, x, y, z, k;
        boite(x0 - 1, f - 1, z0 - 1, x1 + 1, f - 1, z1 + 1, PL);
        for (y = 0; y < h; y++) for (x = x0 - 1; x <= x1 + 1; x++) for (z = z0 - 1; z <= z1 + 1; z++) {
          var bx = x === x0 - 1 || x === x1 + 1, bz = z === z0 - 1 || z === z1 + 1; if (!bx && !bz) { set(x, f + y, z, 0); continue; }
          var coin = bx && bz, b = rnd() < .16 ? MO : mur;
          if (!coin && y === 1 && ((bx ? z - z0 : x - x0) % 2 === 1)) b = rnd() < .55 ? WI : 0;
          if (!coin && y >= h - 1 && rnd() < degat) b = 0;
          set(x, f + y, z, b);
        }
        var px = porte === 1 ? x1 + 1 : porte === 3 ? x0 - 1 : x0 + (w >> 1), pz = porte === 0 ? z0 - 1 : porte === 2 ? z1 + 1 : z0 + (d >> 1);
        set(px, f, pz, 0); set(px, f + 1, pz, 0);
        // le toit à deux pentes (avec des trous), et ses pignons
        for (k = 0; z0 - 1 + k <= z1 + 1 - k; k++) for (x = x0 - 1; x <= x1 + 1; x++) for (z = z0 - 1 + k; z <= z1 + 1 - k; z++) {
          var rive = z === z0 - 1 + k || z === z1 + 1 - k, pignon = x === x0 - 1 || x === x1 + 1;
          if (rive) { if (rnd() > degat * .9) set(x, f + h + k, z, RF); } else if (pignon) set(x, f + h + k, z, rnd() < degat ? 0 : mur);
        }
        for (k = 0; k < 7; k++) { x = x0 - 1 + bas(rnd() * (w + 2)); z = z0 - 1 + bas(rnd() * (d + 2)); algue(x, C.dessus(x, z, 21, 0), z); }
        return { x: x0 + w / 2, y: f, z: z0 + d / 2, px: px + .5, pz: pz + .5 };
      }
      var M = [
        maison(cx - 27, cz - 13, 9, 7, 4, BR, 1, .2),    // 0 l'école
        maison(cx - 25, cz + 5, 7, 6, 3, BR, 1, .25),    // 1 la boulangerie
        maison(cx - 11, cz + 16, 6, 6, 3, PL, 0, .3),    // 2 la maison de Lila
        maison(cx + 5, cz + 17, 6, 6, 3, BR, 0, .45),    // 3
        maison(cx + 17, cz + 6, 7, 6, 4, PL, 3, .2),     // 4 la mairie
        maison(cx + 17, cz - 14, 6, 6, 3, BR, 3, .4),    // 5
        maison(cx + 7, cz - 24, 6, 6, 3, PL, 2, .3),     // 6
        maison(cx - 14, cz - 25, 6, 6, 3, BR, 2, .5),    // 7
        maison(cx + 28, cz - 16, 6, 6, 3, PL, 2, .3),    // 8 la maison du jardinier
        maison(cx - 36, cz - 3, 5, 5, 3, PL, 1, .6)      // 9 la remise
      ];
      set(cx - 25, f, cz + 5, FU); set(cx - 24, f, cz + 5, FU); set(cx - 25, f + 1, cz + 5, BR);                // le four du boulanger
      boite(cx - 26, f, cz - 12, cx - 26, f, cz - 8, PL); set(cx - 23, f, cz - 12, WD); set(cx - 21, f, cz - 12, WD); // l'estrade et les bancs de l'école
      // le clocher penché
      var bx = cx, bz = cz - 27;
      for (i = 0; i <= 9; i++) { var ox = i >= 7 ? 2 : i >= 4 ? 1 : 0; for (x = -2; x <= 2; x++) for (z = -2; z <= 2; z++) { var bord = abs(x) === 2 || abs(z) === 2, arche = i >= 7 && i <= 8 && (x === 0 || z === 0); set(bx + ox + x, f + i, bz + z, bord ? (arche ? 0 : abs(x) === 2 && abs(z) === 2 ? ST : rnd() < .12 ? MO : BR) : 0); } }
      for (x = -2; x <= 2; x++) for (z = -2; z <= 2; z++) { set(bx + 2 + x, f + 10, bz + z, RF); if (abs(x) < 2 && abs(z) < 2) set(bx + 2 + x, f + 11, bz + z, RF); }
      set(bx, f, bz + 2, 0); set(bx, f + 1, bz + 2, 0);
      C.sec(bx + 1, f + 7, bz - 1, bx + 3, f + 9, bz + 1);               // la chambre de la cloche : une poche d'air
      P.cloche = { x: bx + 2.5, y: f + 7, z: bz + .5, porte: [bx + .5, f, bz + 3.5] };
      // le moulin
      var mx = cx + 36, mz = cz + 6;
      for (x = -4; x <= 4; x++) for (z = -4; z <= 4; z++) { r = hyp(x, z); for (y = 0; y <= 10; y++) { var b2 = -1; if (y <= 7) b2 = r < 2.3 ? 0 : r < 3.4 ? (rnd() < .15 ? MO : ST) : -1; else if (y === 8) b2 = r < 3.4 ? RF : -1; else if (y === 9) b2 = r < 2.3 ? RF : -1; else b2 = r < 1 ? RF : -1; if (b2 >= 0) set(mx + x, f + y, mz + z, b2); } }
      set(mx - 3, f, mz, 0); set(mx - 3, f + 1, mz, 0); set(mx, f + 4, mz + 3, WI); set(mx, f + 4, mz - 3, WI);
      set(mx - 4, f + 6, mz, WD); for (i = 1; i <= 4; i++) { set(mx - 4, f + 6 + i, mz, PL); if (i <= 3) set(mx - 4, f + 6 - i, mz, PL); set(mx - 4, f + 6, mz - i, PL); if (i <= 2) set(mx - 4, f + 6, mz + i, PL); }
      set(mx - 4, f + 8, mz + 1, SN); set(mx - 4, f + 9, mz + 1, SN); set(mx - 4, f + 5, mz - 2, SN); set(mx - 4, f + 5, mz - 3, SN); set(mx - 4, f + 4, mz - 1, SN);
      set(mx - 6, f, mz + 3, PL); set(mx - 6, f, mz + 4, PL); set(mx - 5, f, mz + 5, SN);
      // les lampadaires (deux sont cassés), l'étal du marché, les bancs
      [[10, 10], [-10, 10], [10, -10], [-10, -10], [-17, -3], [17, 3], [3, 14], [-3, -17], [28, 3], [-30, 4]].forEach(function (q, n) {
        var X = cx + q[0], Z = cz + q[1]; if (n === 3 || n === 8) { set(X, f, Z, IR); set(X, f + 1, Z, IR); set(X + 1, f, Z, GL); return; }
        set(X, f, Z, IR); set(X, f + 1, Z, IR); set(X, f + 2, Z, IR); set(X, f + 3, Z, GL); P.lampes.push([X, f + 3, Z]);
      });
      [[-7, -12], [-4, -12], [-7, -10], [-4, -10]].forEach(function (q) { set(cx + q[0], f, cz + q[1], WD); set(cx + q[0], f + 1, cz + q[1], WD); }); boite(cx - 7, f + 2, cz - 12, cx - 4, f + 2, cz - 10, RF); set(cx - 6, f, cz - 11, BK);
      boite(cx + 5, f, cz - 5, cx + 6, f, cz - 5, PL); boite(cx - 6, f, cz + 5, cx - 5, f, cz + 5, PL);
      for (i = 0; i < 120; i++) { x = cx - 38 + bas(rnd() * 80); z = cz - 30 + bas(rnd() * 56); if (hyp(x - cx, z - cz) > 9) algue(x, C.dessus(x, z, 21, 0), z); }
      P.village = { x: cx + .5, y: f, z: cz + .5, habitant: [cx + 4.5, f, cz + 6.5] };
      P.objets.push({ id: 'doudou', x: M[2].x + 1, y: f, z: M[2].z + 1 }, { id: 'cle', x: M[0].x - 2, y: f, z: M[0].z + 1 }, { id: 'casserole', x: M[1].x + 1, y: f, z: M[1].z + 1 },
        { id: 'ballon', x: mx + .5, y: f, z: mz + .5 }, { id: 'arrosoir', x: M[8].x, y: f, z: M[8].z }, { id: 'chapeau', x: M[4].x + 1, y: f, z: M[4].z });
      P.air.push([cx - 5.5, f, cz - 5.5], [cx - 17.5, f, cz + 2.5], [cx + 29.5, f, cz + 9.5]);
      P.bancs.push([cx, f + 5.5, cz], [M[2].x, f + 1.6, M[2].z], [M[5].x, f + 1.6, M[5].z], [M[7].x, f + 1.6, M[7].z], [M[3].x, f + 1.6, M[3].z]);
      P.nids.push({ t: 'oursin', x: cx + 12, y: f, z: cz + .5, bx: cx + 27, bz: cz + .5 }, { t: 'oursin', x: cx + .5, y: f, z: cz + 12, bx: cx + .5, bz: cz + 28 }, { t: 'pieuvre', x: cx - 33.5, y: f, z: cz + 6.5 }, { t: 'piranha', x: cx + 6, y: f + 4, z: cz - 36 }, { t: 'piranha', x: cx + 9, y: f + 5, z: cz - 38 });
    }

    recif(); chalutier(); galion(); cargo(); village();
    grotte('grotte1', [0, 1], 'perles'); grotte('grotte2', [1, 0], 'poulpe'); grotte('grotte3', [0, -1], 'cristal');
    var g2 = P.grottes.grotte2, g3 = P.grottes.grotte3;
    P.nids.push({ t: 'pieuvre', x: g2.entree[0] + 6, y: g2.f, z: g2.entree[2] + 4 }, { t: 'piranha', x: g2.entree[0] + 8, y: g2.f + 3, z: g2.entree[2] - 5 }, { t: 'piranha', x: g2.entree[0] + 10, y: g2.f + 4, z: g2.entree[2] - 2 },
      { t: 'oursin', x: g3.entree[0] - 6, y: g3.f, z: g3.entree[2] - 5, bx: g3.entree[0] + 6, bz: g3.entree[2] - 5 }, { t: 'piranha', x: g3.entree[0] + 5, y: g3.f + 3, z: g3.entree[2] - 9 });
    P.ms = Date.now() - t0;
  }, 30);

  // =====================================================================================
  //  2. LES TEXTES ET LES LISTES (tout se change ici)
  // =====================================================================================
  // les 9 souvenirs d'épaves : [icône, nom, épave]
  var SOUV = {
    lanterne: ['🏮', 'la lanterne du chalutier', "L'Épave du Pêcheur"], livre: ['📔', 'le livre de bord du capitaine Morue', "L'Épave du Pêcheur"], canne: ['🎣', 'la canne à pêche porte-bonheur', "L'Épave du Pêcheur"],
    longuevue: ['🔭', 'la longue-vue du capitaine', 'Le Galion Englouti'], cloche: ['🔔', 'la cloche du galion', 'Le Galion Englouti'], proue: ['🧜', 'la figure de proue (une sirène en bois)', 'Le Galion Englouti'],
    cle: ['🔧', 'la clé à molette géante du mécano', 'Le Cargo Rouillé'], casque: ['⛑️', 'le casque du chef de quai', 'Le Cargo Rouillé'], radio: ['📻', 'la vieille radio du cargo', 'Le Cargo Rouillé']
  };
  // les 6 objets des habitants de Clapotis-les-Bains : [icône, nom, indice d'Anatole]
  var OBJ = {
    doudou: ['🧸', 'le doudou lapin de Lila', 'Le doudou de Lila est dans sa maison en bois, au sud de la place.'],
    cle: ['🗝️', "la clé de l'école", "La clé de l'école ? Dans l'école, pardi ! C'est la grande maison en briques, à l'ouest."],
    casserole: ['🍳', 'la casserole du boulanger', 'La casserole du boulanger est restée près de son four, à côté de l\'école.'],
    ballon: ['⚽', 'le ballon des enfants', 'Les enfants ont envoyé leur ballon dans le moulin, tout à l\'est.'],
    arrosoir: ['🪴', "l'arrosoir du jardinier", "L'arrosoir est chez le jardinier, la maison en bois derrière le moulin, au nord-est."],
    chapeau: ['🎩', 'le chapeau du maire', 'Le chapeau du maire est à la mairie, la grande maison en bois à l\'est de la place.']
  };
  // les 14 trésors de la mer : [x, z, sorte] (0 coffre enfoui, 1 coquillage géant, 2 vieille amphore), du plus proche du port au plus lointain
  var TRESORS = [[318, 196, 1], [372, 250, 0], [250, 330, 2], [400, 470, 1], [140, 470, 0], [590, 150, 2], [640, -40, 0], [-60, 480, 1], [700, 380, 2], [60, -525, 0], [-80, -520, 1], [-420, 470, 2], [-470, 150, 0], [-560, -260, 1]];
  var SORTES = [['🧰', 'un coffre enfoui', 'ouvrir le coffre enfoui 🧰'], ['🦪', 'un coquillage géant et sa perle', 'prendre la perle du coquillage géant 🦪'], ['🏺', 'une vieille amphore pleine de pièces', 'regarder dans la vieille amphore 🏺']];
  var DEVINETTES = [
    { q: "J'ai huit bras mais pas une seule main. Qui suis-je ?", r: ['Un crabe', 'Une pieuvre', 'Une étoile'], ok: 1 },
    { q: "Je suis pleine d'eau salée et les bateaux me chatouillent le dos. Qui suis-je ?", r: ['La mer', 'La baignoire', 'La lune'], ok: 0 },
    { q: 'Je marche de côté et je dis bonjour avec mes deux pinces. Qui suis-je ?', r: ['Le dauphin', 'La tortue', 'Le crabe'], ok: 2 }
  ];
  var INDICES = [
    "L'Épave du Pêcheur est tout près : au sud-est du récif, pas très profond. Parfait pour débuter !",
    'Au sud, il y a un village sous la mer : Clapotis-les-Bains. Son clocher penché touche presque la surface.',
    'La Grotte aux Perles se cache au sud-ouest du village, dans un gros rocher. Cherche les bulles et les algues !',
    "Tout au sud, très loin, brille une cité sous une bulle : Atlantis. On dit qu'une reine y habite.",
    "À l'ouest, attention : c'est la mer des pirates ! Leur île a la forme d'un crâne.",
    'Le Galion Englouti dort au sud-ouest, cassé en deux. Un requin tourne autour : cache-toi dans la coque !',
    'Tout à l\'ouest rouille un énorme cargo. Dans sa cabine, tout en haut, il reste de l\'air.',
    'Au nord-ouest, un vieux poulpe très sage vit dans un rocher. Il adore les devinettes.',
    "À l'est du Grand Désert, un rocher scintille : la Grotte de Cristal.",
    'Les colonnes de bulles, c\'est de l\'air ! Passe dedans pour refaire le plein.',
    'Au nord-ouest, la mer devient toute noire : c\'est la Grande Fosse. Il faut un sous-marin pour y descendre.'
  ];
  var NOMS_LIEUX = {
    recif: ['LE RÉCIF ARC-EN-CIEL', '🐠 Des coraux de toutes les couleurs ! Plonge (Maj) et va dire bonjour aux poissons.', 12],
    epave1: ["L'ÉPAVE DU PÊCHEUR", '⚓ Un petit chalutier dort sur le sable. Entre par le trou dans sa coque !', 16],
    epave2: ['LE GALION ENGLOUTI', '🏴 Un vieux bateau à voiles, cassé en deux. Il reste de l\'air dans la cabine du capitaine.', 24],
    epave3: ['LE CARGO ROUILLÉ', '🚢 Un cargo géant et ses conteneurs. Sa cabine de pilotage, tout en haut, garde une poche d\'air.', 28],
    village: ['CLAPOTIS-LES-BAINS', '🏘️ Un village entier sous la mer... Quelqu\'un t\'attend près de la fontaine.', 34]
  };

  // =====================================================================================
  //  3. LES MODÈLES (des boîtes colorées fusionnées en un seul maillage)
  // =====================================================================================
  var K = null, P = null, matDef = null, matLueur = null, matMeduse = null, matBulle = null, geoBulle = null, geoPerle = null, corbeille = null;
  function ln(parent, boites, x, y, z, mat) { return mat ? K.Ln(parent, boites, x || 0, y || 0, z || 0, mat) : K.Ln(parent, boites, x || 0, y || 0, z || 0); }
  function geo(boites) { var g = K.Ln(corbeille, boites), ge = g.children[0].geometry; if (!matDef) matDef = g.children[0].material; corbeille.remove(g); return ge; }
  function yeux(x, y, z, t, iris) { return [[.1 * t, .12 * t, .04, -x, y, z, 0xffffff], [.1 * t, .12 * t, .04, x, y, z, 0xffffff], [.05 * t, .07 * t, .04, -x, y, z - .015, iris || 0x14101c], [.05 * t, .07 * t, .04, x, y, z - .015, iris || 0x14101c]]; }
  // les modèles détaillés (modeles-hd.js) ; s'ils manquent ou échouent, on garde ceux en boîtes ci-dessous
  function hd(nom, a) { var H = window.MCModeles; if (!H || !H.REG.ACTIF) return null; try { return H[nom].apply(H, [K].concat(a || [])); } catch (e) { console.warn('modele ' + nom, e); return null; } }
  // un anneau de petits poissons qui se suivent (le groupe tourne sur lui-même)
  function anneau(n, r, c1, c2, e, sens) {
    var L = [], i;
    for (i = 0; i < n; i++) {
      var a = i / n * TAU + (i % 2) * .22, rr = r * (1 - (i % 3) * .13), x = cos(a) * rr, z = sin(a) * rr, y = ((i * 37) % 7 - 3) * .1, dx = sin(a) * sens, dz = -cos(a) * sens, th = atan2(-dx, -dz);
      L.push([.1 * e, .2 * e, .4 * e, x, y, z, c1, 0, th, 0], [.11 * e, .08 * e, .22 * e, x, y - .03 * e, z, c2, 0, th, 0], [.04 * e, .22 * e, .14 * e, x - dx * .26 * e, y, z - dz * .26 * e, c2, 0, th, 0], [.12 * e, .05 * e, .05 * e, x + dx * .12 * e, y + .04 * e, z + dz * .12 * e, 0x14101c, 0, th, 0]);
    }
    return geo(L);
  }
  function tortue(taille) {
    var h = hd('tortue', [taille]); if (h) return h;
    var g = new K.Group(), r = new K.Group(), c = 0x3f8f4f, p = 0x7fc46a; r.scale.setScalar(taille); g.add(r);
    ln(r, [[.9, .3, 1.1, 0, .1, 0, c], [.62, .14, .8, 0, .31, 0, 0x2f6f3f], [.2, .05, .2, -.18, .39, -.15, 0x55a868], [.2, .05, .2, .18, .39, .15, 0x55a868], [.8, .1, 1, 0, -.08, 0, 0xe8d89a], [.3, .26, .36, 0, .08, -.72, p], [.12, .08, .22, 0, 0, .64, p], [.3, .06, .2, -.42, -.02, .42, p], [.3, .06, .2, .42, -.02, .42, p]].concat(yeux(.16, .14, -.9, .8)));
    var aL = ln(r, [[.52, .06, .26, -.26, 0, 0, p]], -.42, 0, -.32), aR = ln(r, [[.52, .06, .26, .26, 0, 0, p]], .42, 0, -.32);
    g.userData = { aL: aL, aR: aR, height: 1 * taille, r: r }; return g;
  }
  function raie() {
    var h = hd('raie'); if (h) return h;
    var g = new K.Group(), c = 0x4a5a78;
    ln(g, [[.9, .1, .9, 0, 0, 0, c], [.4, .14, .7, 0, .05, 0, 0x5a6a8a], [.8, .04, .8, 0, -.06, 0, 0xe8eef6], [.06, .06, 1, 0, 0, .92, c], [.08, .08, .06, -.14, .1, -.4, 0x14101c], [.08, .08, .06, .14, .1, -.4, 0x14101c]]);
    var aL = ln(g, [[.7, .06, .6, -.35, 0, 0, c], [.3, .05, .3, -.8, 0, .05, 0x5a6a8a]], -.42, 0, 0), aR = ln(g, [[.7, .06, .6, .35, 0, 0, c], [.3, .05, .3, .8, 0, .05, 0x5a6a8a]], .42, 0, 0);
    g.userData = { aL: aL, aR: aR }; return g;
  }
  function meduse(i) {
    var h = hd('meduse', [i]); if (h) return h;
    var g = new K.Group(), c = [0xff9ad5, 0xb48aff, 0x7fd8ff][i % 3], c2 = [0xffd6f0, 0xe0d0ff, 0xd8f4ff][i % 3], L = [[.6, .3, .6, 0, 0, 0, c], [.4, .14, .4, 0, .2, 0, c], [.72, .08, .72, 0, -.15, 0, c2]];
    [[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2], [0, 0]].forEach(function (q, k) { L.push([.05, .6 + k * .08, .05, q[0], -.5 - k * .04, q[1], c2]); });
    ln(g, L, 0, 0, 0, matMeduse); return g;
  }
  function crabe() {
    var h = hd('crabe'); if (h) return h;
    var g = new K.Group(), c = 0xe8553a, L = [[.5, .2, .36, 0, .2, 0, c], [.4, .06, .3, 0, .32, 0, 0xff7a5a], [.06, .16, .06, -.12, .36, -.14, c], [.06, .16, .06, .12, .36, -.14, c], [.09, .09, .09, -.12, .46, -.14, 0xffffff], [.09, .09, .09, .12, .46, -.14, 0xffffff], [.05, .05, .05, -.12, .46, -.19, 0x14101c], [.05, .05, .05, .12, .46, -.19, 0x14101c], [.2, .16, .2, -.4, .24, -.2, 0xff6a4a], [.2, .16, .2, .4, .24, -.2, 0xff6a4a]];
    [-.1, .04, .18].forEach(function (z) { L.push([.24, .05, .05, -.36, .1, z, c, 0, 0, .5], [.24, .05, .05, .36, .1, z, c, 0, 0, -.5]); });
    ln(g, L); return g;
  }
  function dauphin(plouf) {
    var h = hd('dauphin', [plouf]); if (h) return h;
    var g = new K.Group(), r = new K.Group(), c = plouf ? 0x4aa0e8 : 0x5a8fc8, f = plouf ? 0x2f78c0 : 0x3f6fa8; g.add(r); g.rotation.order = 'YXZ';
    var L = [[.5, .5, 1.4, 0, 0, 0, c], [.4, .2, 1.2, 0, -.2, 0, 0xe6f2ff], [.42, .42, .4, 0, .02, -.85, c], [.18, .14, .36, 0, -.07, -1.2, c], [.16, .05, .3, 0, -.15, -1.18, 0xe6f2ff], [.08, .32, .3, 0, .38, .05, f, -.5, 0, 0], [.36, .06, .2, -.4, -.18, -.35, f, 0, 0, .4], [.36, .06, .2, .4, -.18, -.35, f, 0, 0, -.4], [.06, .08, .06, -.2, .08, -.95, 0x14101c], [.06, .08, .06, .2, .08, -.95, 0x14101c]];
    if (plouf) L.push([.46, .1, .44, 0, .2, -.55, 0xd23b3b], [.14, .1, .2, .2, .22, -.3, 0xd23b3b]);
    ln(r, L); var q = ln(r, [[.28, .28, .5, 0, 0, .25, c], [.8, .06, .3, 0, 0, .6, f]], 0, 0, .7);
    g.userData = { queue: q, height: 1.1, r: r }; return g;
  }
  function mouette() {
    var g = new K.Group(), w = 0xffffff;
    ln(g, [[.2, .18, .5, 0, 0, 0, w], [.16, .16, .18, 0, .08, -.3, w], [.06, .05, .14, 0, .06, -.44, 0xffa030], [.14, .04, .2, 0, 0, .32, 0x9aa4b0], [.04, .04, .04, -.08, .12, -.36, 0x14101c], [.04, .04, .04, .08, .12, -.36, 0x14101c]]);
    var aL = ln(g, [[.6, .04, .24, -.3, 0, 0, w], [.26, .04, .18, -.7, 0, .03, 0x6a7480]], -.1, .06, 0), aR = ln(g, [[.6, .04, .24, .3, 0, 0, w], [.26, .04, .18, .7, 0, .03, 0x6a7480]], .1, .06, 0);
    g.userData = { aL: aL, aR: aR }; return g;
  }
  function algueGeante(n, graine) {
    var L = [], i, c = [0x2f9a4a, 0x3fb85a, 0x2a8a5a];
    for (var k = 0; k < 3; k++) { var bx = (k - 1) * .35, bz = ((k * 7 + graine) % 3 - 1) * .3, h = n - k * .8; for (i = 0; i < h; i++) L.push([.16, .52, .1, bx + sin(i * 1.1 + k) * .14, .25 + i * .5, bz + cos(i * .9 + k * 2) * .1, c[(i + k) % 3], 0, i * .5, 0]), i % 2 && L.push([.34, .06, .14, bx + sin(i * 1.1 + k) * .14 + .16, .3 + i * .5, bz, c[(i + k + 1) % 3], 0, 0, .5]); }
    return geo(L);
  }
  var COULEURS_CORAIL = [0xff5a8a, 0xff8a3a, 0xb06aff, 0xffd34d, 0x4dd6c8, 0xff4d4d];
  // un corail en boîtes, ajouté à la liste L. sorte : 0 branches, 1 éventail, 2 tubes, 3 boule, 4 anémone
  function corail(L, x, y, z, sorte, c, r) {
    var e = .7 + r * .6, i;
    if (sorte === 0) { L.push([.16 * e, .9 * e, .16 * e, x, y + .45 * e, z, c], [.5 * e, .12 * e, .12 * e, x + .2 * e, y + .5 * e, z, c], [.12 * e, .4 * e, .12 * e, x + .42 * e, y + .72 * e, z, c], [.12 * e, .12 * e, .5 * e, x, y + .72 * e, z - .2 * e, c], [.12 * e, .36 * e, .12 * e, x, y + .9 * e, z - .42 * e, c], [.4 * e, .12 * e, .12 * e, x - .2 * e, y + .3 * e, z + .05, c], [.12 * e, .3 * e, .12 * e, x - .36 * e, y + .48 * e, z + .05, c]); }
    else if (sorte === 1) { L.push([.16 * e, .3 * e, .16 * e, x, y + .15 * e, z, c, 0, r * 3, 0], [1.1 * e, .8 * e, .08, x, y + .7 * e, z, c, 0, r * 3, 0], [.7 * e, .3 * e, .09, x, y + 1.2 * e, z, c, 0, r * 3, 0], [.9 * e, .06, .1, x, y + .6 * e, z, 0xffffff, 0, r * 3, 0]); }
    else if (sorte === 2) { for (i = 0; i < 3; i++) L.push([.26 * e, (.6 + i * .3) * e, .26 * e, x + (i - 1) * .3 * e, y + (.3 + i * .15) * e, z + (i % 2) * .22 * e, c], [.16 * e, .06, .16 * e, x + (i - 1) * .3 * e, y + (.6 + i * .3) * e, z + (i % 2) * .22 * e, 0x2a1a3a]); }
    else if (sorte === 3) { L.push([.9 * e, .36 * e, .9 * e, x, y + .18 * e, z, c], [.66 * e, .26 * e, .66 * e, x, y + .46 * e, z, c], [.5 * e, .05, .08, x, y + .6 * e, z, 0xffffff], [.08, .05, .5 * e, x, y + .6 * e, z, 0xffffff], [.3, .08, .1, x + .7 * e, y + .04, z + .3, 0xffa030], [.1, .08, .3, x + .7 * e, y + .04, z + .3, 0xffa030]); }
    else { L.push([.4 * e, .2 * e, .4 * e, x, y + .1 * e, z, 0x8a4ac8]); for (i = 0; i < 6; i++) L.push([.07, .4 * e, .07, x + cos(i * 1.05) * .14 * e, y + .38 * e, z + sin(i * 1.05) * .14 * e, c, sin(i * 1.05) * .35, 0, -cos(i * 1.05) * .35]); }
  }
  // ---- les monstres ----
  function mPiranha() {
    var g = new K.Group(), c = 0x5a6a7a, r = 0xd23b3b;
    ln(g, [[.22, .42, .6, 0, .3, 0, c], [.2, .2, .5, 0, .16, 0, r], [.2, .12, .2, 0, .14, -.34, r], [.16, .05, .04, 0, .22, -.43, 0xffffff], [.04, .08, .04, -.05, .2, -.44, 0xffffff], [.04, .08, .04, .05, .2, -.44, 0xffffff], [.07, .1, .08, -.11, .38, -.22, 0xffe14d], [.07, .1, .08, .11, .38, -.22, 0xffe14d], [.04, .06, .09, -.12, .38, -.24, 0x14101c], [.04, .06, .09, .12, .38, -.24, 0x14101c], [.1, .04, .16, -.11, .47, -.22, 0x222630, 0, 0, -.5], [.1, .04, .16, .11, .47, -.22, 0x222630, 0, 0, .5], [.06, .36, .2, 0, .3, .4, r], [.05, .14, .3, 0, .56, .05, 0x3a4a5a]]);
    return g;
  }
  function mOursin() {
    var g = new K.Group(), c = 0x2a2038, s = 0x5a4a88, b = ln(g, [[.56, .56, .56, 0, 0, 0, c], [.08, 1.1, .08, 0, 0, 0, s], [1.1, .08, .08, 0, 0, 0, s], [.08, .08, 1.1, 0, 0, 0, s], [.08, 1, .08, 0, 0, 0, s, .785, 0, 0], [.08, 1, .08, 0, 0, 0, s, -.785, 0, 0], [.08, 1, .08, 0, 0, 0, s, 0, 0, .785], [.08, 1, .08, 0, 0, 0, s, 0, 0, -.785], [1, .08, .08, 0, 0, 0, s, 0, .785, 0], [1, .08, .08, 0, 0, 0, s, 0, -.785, 0]], 0, .55, 0);
    ln(g, yeux(.13, .62, -.3, 1.1)); g.userData = { boule: b }; return g;
  }
  function mMurene() {
    var g = new K.Group(), c = 0x7a9a3a, d = 0x5a7a2a;
    ln(g, [[.34, .3, .5, 0, .3, -.25, c], [.3, .1, .44, 0, .1, -.22, 0xc8d86a], [.26, .05, .04, 0, .17, -.48, 0xffffff], [.08, .1, .08, -.15, .4, -.36, 0xffe14d], [.08, .1, .08, .15, .4, -.36, 0xffe14d], [.04, .06, .09, -.16, .4, -.38, 0x14101c], [.04, .06, .09, .16, .4, -.38, 0x14101c], [.3, .34, .7, 0, .3, .35, c], [.28, .32, .7, 0, .28, 1.05, d], [.26, .3, .7, 0, .26, 1.75, c], [.22, .26, .7, 0, .24, 2.4, d], [.06, .1, 2.6, 0, .5, 1.2, d]]);
    return g;
  }
  function mRequin() {
    var h = hd('requin', [0, .85]); if (h) return h;
    var g = new K.Group(), c = 0x6a7a8a, d = 0x4f5f70; g.rotation.order = 'YXZ';
    ln(g, [[.7, .7, 2, 0, .5, 0, c], [.6, .25, 1.8, 0, .22, 0, 0xeef2f6], [.6, .56, .6, 0, .5, -1.25, c], [.4, .3, .4, 0, .54, -1.7, c], [.44, .06, .3, 0, .28, -1.4, 0x3a1a1a], [.4, .07, .05, 0, .32, -1.56, 0xffffff], [.07, .09, .09, -.3, .6, -1.3, 0x14101c], [.07, .09, .09, .3, .6, -1.3, 0x14101c], [.1, .55, .5, 0, 1.08, -.1, d, -.4, 0, 0], [.7, .08, .35, -.6, .3, -.5, d, 0, 0, .35], [.7, .08, .35, .6, .3, -.5, d, 0, 0, -.35]]);
    var q = ln(g, [[.36, .4, .8, 0, 0, .4, c], [.08, .8, .36, 0, .4, .9, d, -.5, 0, 0], [.08, .4, .3, 0, -.2, .85, d]], 0, .5, 1);
    g.userData = { queue: q }; return g;
  }
  function mPieuvre(c, c2, sage) {
    var g = new K.Group(), L = [[.7, .6, .7, 0, .6, 0, c], [.5, .3, .5, 0, 1, 0, c], [.14, .12, .14, 0, .4, -.4, c2]].concat(yeux(.18, .66, -.36, 1.6)), i;
    for (i = 0; i < 8; i++) { var a = i / 8 * TAU + .39; L.push([.16, .16, .6, cos(a) * .5, .14, sin(a) * .5, c, 0, -a + Math.PI / 2, 0], [.12, .12, .3, cos(a) * .88, .08, sin(a) * .88, c2, 0, -a + Math.PI / 2, 0]); }
    if (sage) L.push([.22, .2, .04, -.18, .66, -.39, 0x222630], [.22, .2, .04, .18, .66, -.39, 0x222630], [.14, .04, .04, 0, .7, -.39, 0x222630], [.3, .2, .1, 0, .34, -.36, 0xe8e8f0], [.6, .08, .6, 0, 1.18, 0, 0x6a3aa8], [.4, .22, .4, 0, 1.32, 0, 0x6a3aa8], [.22, .2, .22, 0, 1.52, 0, 0x6a3aa8], [.1, .1, .1, 0, 1.66, 0, 0xffd34d]);
    ln(g, L); return g;
  }
  function bernard() {
    var g = new K.Group(), c = 0xff7a5a;
    ln(g, [[.6, .5, .6, 0, .42, .15, 0xe8c07a], [.44, .36, .44, 0, .8, .2, 0xd8a85a], [.26, .22, .26, 0, 1.04, .22, 0xc8904a], [.62, .06, .1, 0, .5, .15, 0xb8824a], [.36, .2, .3, 0, .16, -.25, c], [.06, .2, .06, -.1, .34, -.36, c], [.06, .2, .06, .1, .34, -.36, c], [.1, .1, .1, -.1, .46, -.36, 0xffffff], [.1, .1, .1, .1, .46, -.36, 0xffffff], [.05, .05, .05, -.1, .46, -.42, 0x14101c], [.05, .05, .05, .1, .46, -.42, 0x14101c], [.22, .18, .26, -.3, .18, -.44, 0xff5a3a], [.16, .14, .2, .28, .16, -.42, 0xff5a3a], [.2, .05, .05, -.3, .06, -.2, c], [.2, .05, .05, .3, .06, -.2, c]]);
    g.userData = { height: 1.2 }; return g;
  }
  // ---- les trésors ----
  function mTresor(sorte) {
    var g = new K.Group(), sp = null;
    if (sorte === 0) ln(g, [[1.4, .16, 1.1, 0, .04, 0, 0xe8d8a0], [.9, .5, .6, 0, .22, 0, 0x8a5c32, 0, 0, .24], [.96, .1, .66, -.07, .47, 0, 0xffd34d, 0, 0, .24], [.94, .2, .64, -.1, .6, 0, 0xb5651d, 0, 0, .24], [.14, .2, .08, -.05, .44, -.33, 0xffd34d, 0, 0, .24]]);
    else if (sorte === 1) { var L = [[1.3, .16, 1.1, 0, .08, 0, 0xf4e0f0], [1.1, .1, .9, 0, .2, 0, 0xffc6e0], [1.3, .16, 1.1, 0, .72, .5, 0xf4e0f0, -1, 0, 0]]; for (var i = -2; i <= 2; i++) L.push([.1, .06, 1, i * .26, .18, 0, 0xe0b0d0], [.1, 1, .08, i * .26, .76, .56, 0xe0b0d0, -1, 0, 0]); ln(g, L); sp = new K.Mesh(geoPerle, matLueur2(0xfff4fb)); sp.scale.setScalar(1.5); sp.position.set(0, .48, 0); g.add(sp); }
    else { var a = new K.Group(); ln(a, [[.3, .2, .3, 0, .1, 0, 0xc87a4a], [.46, .36, .46, 0, .36, 0, 0xd88a5a], [.48, .06, .48, 0, .4, 0, 0x3a6a8a], [.3, .24, .3, 0, .64, 0, 0xc87a4a], [.2, .16, .2, 0, .82, 0, 0xc87a4a], [.3, .06, .3, 0, .92, 0, 0xb86a3a], [.08, .26, .1, -.26, .66, 0, 0xb86a3a], [.08, .26, .1, .26, .66, 0, 0xb86a3a]]); a.rotation.z = .55; a.position.set(.2, .1, 0); g.add(a); ln(g, [[1.2, .14, 1, 0, .03, 0, 0xe8d8a0], [.12, .04, .12, .5, .12, .3, 0xffd34d], [.12, .04, .12, .62, .12, -.1, 0xffd34d]]); }
    var lu = new K.Group(), f = K.beam(0xffe08a, 4, .45), b = new K.Mesh(geoPerle, matLueur2(0xffe9a0, .55)); b.scale.setScalar(2.2); b.position.y = .6; lu.add(f, b); g.add(lu);
    g.userData = { lueur: lu, perle: sp }; return g;
  }
  var cacheMat = {};
  function matLueur2(c, op) { var k = c + '/' + (op || 1); return cacheMat[k] || (cacheMat[k] = new K.Basic(op ? { color: c, transparent: true, opacity: op, depthWrite: false } : { color: c })); }
  // les petits objets à ramasser (souvenirs d'épaves, objets des habitants)
  var BOITES = {
    lanterne: [[.3, .06, .3, 0, .5, 0, 0x8a6a2a], [.24, .3, .24, 0, .32, 0, 0xffe08a], [.3, .06, .3, 0, .14, 0, 0x8a6a2a], [.06, .14, .06, 0, .6, 0, 0x8a6a2a]],
    livre: [[.44, .1, .56, 0, .2, 0, 0x7a3a2a], [.4, .08, .52, 0, .22, 0, 0xf4ecd8], [.46, .02, .58, 0, .27, 0, 0x7a3a2a], [.14, .03, .2, 0, .29, 0, 0xffd34d]],
    canne: [[.05, .05, 1.1, 0, .3, 0, 0x8a5c32, .5, 0, 0], [.14, .14, .1, 0, .16, .3, 0xd23b3b], [.03, .5, .03, 0, .34, -.48, 0xffffff], [.1, .1, .1, 0, .08, -.48, 0xff5a3a]],
    longuevue: [[.2, .2, .4, 0, .3, .2, 0x8a5c32], [.16, .16, .36, 0, .3, -.16, 0xd9a521], [.12, .12, .3, 0, .3, -.46, 0x8a5c32], [.22, .22, .05, 0, .3, .4, 0xd9a521]],
    cloche: [[.16, .1, .16, 0, .7, 0, 0x8a6a2a], [.36, .2, .36, 0, .55, 0, 0xd9a521], [.48, .24, .48, 0, .34, 0, 0xd9a521], [.58, .1, .58, 0, .18, 0, 0xe8b831], [.1, .12, .1, 0, .1, 0, 0x5a4a2a]],
    proue: [[.3, .34, .3, 0, .7, 0, 0xc8905a], [.36, .5, .28, 0, .32, 0, 0x4dd6c8], [.34, .12, .34, 0, .9, .02, 0xd9a521], [.5, .1, .2, 0, .04, .08, 0x4dd6c8], [.1, .3, .1, -.24, .4, 0, 0xc8905a], [.1, .3, .1, .24, .4, 0, 0xc8905a]],
    cle: [[.14, .7, .08, 0, .4, 0, 0xb8c0cc], [.34, .2, .08, 0, .8, 0, 0xb8c0cc], [.12, .12, .1, 0, .84, 0, 0x4a5560], [.22, .14, .08, 0, .06, 0, 0xb8c0cc]],
    casque: [[.52, .3, .56, 0, .3, 0, 0xffd34d], [.6, .06, .68, 0, .16, -.04, 0xffd34d], [.1, .34, .5, 0, .34, 0, 0xffe88a], [.2, .14, .04, 0, .3, -.29, 0xffffff]],
    radio: [[.6, .4, .26, 0, .26, 0, 0x7a4a2a], [.24, .24, .04, -.14, .26, -.14, 0x2a2a2a], [.1, .1, .05, .16, .34, -.14, 0xffd34d], [.1, .1, .05, .16, .18, -.14, 0xd23b3b], [.03, .4, .03, .24, .64, 0, 0xb8c0cc]],
    doudou: [[.34, .36, .24, 0, .28, 0, 0xf4c6d8], [.3, .28, .26, 0, .6, 0, 0xf4c6d8], [.08, .3, .06, -.1, .88, 0, 0xf4c6d8], [.08, .3, .06, .1, .88, 0, 0xffffff], [.05, .05, .03, -.07, .64, -.14, 0x14101c], [.05, .05, .03, .07, .64, -.14, 0x14101c], [.12, .14, .12, -.2, .14, 0, 0xf4c6d8], [.12, .14, .12, .2, .14, 0, 0xf4c6d8]],
    cle2: [[.26, .26, .06, 0, .7, 0, 0xffd34d], [.12, .12, .08, 0, .7, 0, 0x8a6a2a], [.08, .5, .06, 0, .34, 0, 0xffd34d], [.16, .07, .06, .08, .2, 0, 0xffd34d], [.12, .07, .06, .06, .34, 0, 0xffd34d]],
    casserole: [[.5, .26, .5, 0, .22, 0, 0x8a94a0], [.44, .04, .44, 0, .34, 0, 0x3a4048], [.1, .08, .46, 0, .3, .46, 0x2a2a2a]],
    ballon: [[.5, .5, .5, 0, .4, 0, 0xffffff], [.2, .52, .2, 0, .4, 0, 0xd23b3b], [.52, .2, .2, 0, .4, 0, 0x3a7ac8], [.2, .2, .52, 0, .4, 0, 0xffd34d]],
    arrosoir: [[.4, .4, .4, 0, .3, 0, 0x3fb85a], [.1, .1, .4, 0, .4, -.36, 0x3fb85a, .5, 0, 0], [.16, .08, .12, 0, .54, -.54, 0x2f9a4a], [.08, .3, .3, 0, .46, .3, 0x2f9a4a]],
    chapeau: [[.7, .06, .7, 0, .14, 0, 0x1c1c26], [.44, .5, .44, 0, .42, 0, 0x1c1c26], [.46, .1, .46, 0, .24, 0, 0xd23b3b]]
  };

  // =====================================================================================
  //  4. LE MODULE : outils
  // =====================================================================================
  var T = { x: 0, z: 0 }, Mo = null;
  function compte(o) { var n = 0; for (var k in o) if (o[k]) n++; return n; }
  // vraie mer (pas le fleuve ni les mares du désert)
  function enMer(x, z) { var D = OC.REG.DESERT, c = OC.REG.COL; if (hyp(x - D.x, z - D.z) < D.r * 1.12 + 6) return false; if (OC.outils.dSeg(x, z, c[0][0], c[0][1], c[1][0], c[1][1]) < 42) return false; return OC.type(x, z) === 1; }
  function autour(O, dmin, dmax, devant) { var pl = O.game.player, a = devant && !pl.vehicle ? pl.yaw + (Math.random() - .5) * 2.4 : Math.random() * TAU, d = dmin + Math.random() * (dmax - dmin); T.x = pl.pos.x - sin(a) * d; T.z = pl.pos.z - cos(a) * d; }
  function cap(dx, dz) { var n = ((rond(atan2(dz, dx) / TAU * 8) % 8) + 8) % 8; return ["l'est", 'le sud-est', 'le sud', 'le sud-ouest', "l'ouest", 'le nord-ouest', 'le nord', 'le nord-est'][n]; }
  function voir(type, txt, O) { if (Mo.vus[type]) return; Mo.vus[type] = 1; O.toast(txt, '#ffd0a0', true); }
  function abrite(x, z) { var A = P.abris; for (var i = 0; i < A.length; i++) if (x >= A[i][0] && x <= A[i][2] + 1 && z >= A[i][1] && z <= A[i][3] + 1) return true; return false; }

  // =====================================================================================
  //  5. LA VIE PARTOUT : bancs de poissons, tortues, raies, méduses, crabes, dauphins, mouettes, algues et coraux
  // =====================================================================================
  function faireVie(O) {
    var R = Mo.racine, i, k, g, m;
    var PAL = [[0xff8a3a, 0xffffff], [0x4db8ff, 0xffe14d], [0xffe14d, 0x222630], [0xff5a8a, 0xfff0f5], [0x6ae08a, 0x2a7a4a], [0xb48aff, 0xffffff]];
    // chaque banc a sa ou ses espèces : [grand anneau, petit anneau, anneau large]
    var ESP = [['clown', 'chirurgien', 'clown'], ['chirurgien', 'papillon', 'chirurgien'], ['papillon', 'barbier', 'papillon'], ['barbier', 'clown', 'barbier'], ['perroquet', 'papillon', 'perroquet'], ['sardine', 'sardine', 'sardine']];
    var G = PAL.map(function (c, q) { var e = ESP[q], a = e && hd('banc', [6, 1.6, e[0], 1.05, 1]), b = a && hd('banc', [6, 1, e[1], .85, -1]), d = b && hd('banc', [5, 2.3, e[2], 1.2, 1]); if (d) return [a, b, d]; return [anneau(7, 1.6, c[0], c[1], 1, 1), anneau(6, 1, c[1], c[0], .8, -1), anneau(5, 2.3, c[0], c[1], 1.15, 1)]; });
    Mo.bancs = [];
    for (i = 0; i < REG.BANCS; i++) { g = new K.Group(); var an = []; for (k = 0; k < 3; k++) { var gk = G[i % G.length][k]; m = Array.isArray(gk) ? window.MCModeles.maille(new K.Group(), gk) : new K.Mesh(gk, matDef); m.position.y = [0, .55, -.45][k]; g.add(m); an.push(m); } g.visible = false; R.add(g); Mo.bancs.push({ g: g, an: an, on: false, x: 0, y: 0, z: 0, a: 0, e: 1, k: 1, st: null, tv: 0 }); }
    Mo.stations = P.bancs.map(function (q) { return { x: q[0], y: q[1], z: q[2], b: null }; });
    Mo.nageurs = [];
    function nageur(type, g, v) { g.visible = false; R.add(g); Mo.nageurs.push({ type: type, g: g, on: false, x: 0, y: 0, z: 0, x0: 0, z0: 0, yc: 0, a: 0, v: v, ph: Math.random() * 9, tv: 0, s: Math.random() < .5 ? 1 : -1, haut: false }); }
    for (i = 0; i < REG.TORTUES; i++) nageur('tortue', tortue(1), .9);
    for (i = 0; i < REG.RAIES; i++) nageur('raie', raie(), 1.5);
    for (i = 0; i < REG.MEDUSES; i++) nageur('meduse', meduse(i), .25);
    for (i = 0; i < REG.CRABES; i++) nageur('crabe', crabe(), .7);
    for (i = 0; i < REG.DAUPHINS; i++) nageur('dauphin', dauphin(false), 6.5 + i * .6);
    // les requins paisibles : gris, marteau, et le géant requin-baleine (aucun n'attaque ; l'aileron du gris fend la surface)
    REG.REQUINS.forEach(function (q) { var r = hd('requin', [q[0], q[1]]); if (r) { nageur('requin', r, q[2]); var n = Mo.nageurs[Mo.nageurs.length - 1]; n.e = q[1]; n.sorte = q[0]; } });
    Mo.goel = new K.Group(); Mo.goel.visible = false; R.add(Mo.goel); Mo.mouettes = []; Mo.gx = 0; Mo.gz = 0;
    for (i = 0; i < REG.MOUETTES; i++) { g = mouette(); Mo.goel.add(g); Mo.mouettes.push(g); }
    Mo.decor = []; Mo.pris = {}; Mo.nPris = 0;
    var ga = [[7, 1], [5, 2], [9, 3]].map(function (q) { return hd('algue', q) || algueGeante(q[0], q[1]); }), gc = [];
    for (k = 0; k < 6; k++) { var L = []; corail(L, 0, 0, 0, k % 5, COULEURS_CORAIL[k], .9); corail(L, .9, 0, .5, (k + 2) % 5, COULEURS_CORAIL[(k + 3) % 6], .3); corail(L, -.7, 0, -.6, (k + 3) % 5, COULEURS_CORAIL[(k + 1) % 6], .5); gc.push(hd('massif', [[[0, 0, 0, k % 5, COULEURS_CORAIL[k], .9], [.9, 0, .5, (k + 2) % 5, COULEURS_CORAIL[(k + 3) % 6], .3], [-.7, 0, -.6, (k + 3) % 5, COULEURS_CORAIL[(k + 1) % 6], .5]]]) || geo(L)); }
    for (i = 0; i < REG.DECOR; i++) { var al = i < 8; var gd = al ? ga[i % 3] : gc[i % 6]; m = Array.isArray(gd) ? window.MCModeles.maille(new K.Group(), gd) : new K.Mesh(gd, matDef); m.visible = false; R.add(m); Mo.decor.push({ m: m, algue: al, k: null, x: 0, z: 0, ph: i * 1.7 }); }
  }
  function lacherBanc(b) { b.on = false; b.g.visible = false; if (b.st) { b.st.b = null; b.st = null; } }
  function naitreBanc(b, O) {
    var S = Mo.stations, p = O.game.player.pos, best = null, bd = 50, i, d, nf = 0;
    for (i = 0; i < Mo.bancs.length; i++) if (Mo.bancs[i].st) nf++;
    if (nf < 5) for (i = 0; i < S.length; i++) if (!S[i].b) { d = hyp(S[i].x - p.x, S[i].z - p.z); if (d < bd) { bd = d; best = S[i]; } }
    if (best) { b.st = best; best.b = b; b.x = best.x; b.y = best.y; b.z = best.z; b.k = .58; }
    else {
      autour(O, 14, 40, true); var f = OC.fond(T.x, T.z); if (f > 18.5 || !enMer(T.x, T.z)) return;
      var y = f + 1.8 + Math.random() * max(0, OC.MER - 3.6 - f); if (!OC.eau(T.x, y, T.z) || !OC.eau(T.x, y - 1.2, T.z)) return;
      b.st = null; b.x = T.x; b.y = y; b.z = T.z; b.k = .75 + Math.random() * .5;
    }
    b.on = true; b.g.visible = true; b.e = 1; b.a = Math.random() * TAU; b.tv = 1.5;
  }
  function naitreNageur(n, O) {
    var p = O.game.player.pos, f, y, RC = P.recif, ty = n.type;
    if (ty === 'dauphin') { autour(O, 26, 55, false); if (hyp(T.x, T.z) < 325 || OC.fond(T.x, T.z) > 14 || !enMer(T.x, T.z)) return; n.x = T.x; n.z = T.z; n.y = OC.MER - 1; n.a = Math.random() * TAU; }
    else if (ty === 'requin') {   // jamais près des plages : en eau profonde seulement
      autour(O, 24, 46, true); f = OC.fond(T.x, T.z); if (f > (n.sorte === 2 ? 9 : 12.5) || hyp(T.x, T.z) < 330 || !enMer(T.x, T.z)) return;
      n.fend = n.sorte === 0 && Math.random() < .6; y = n.fend ? OC.MER - 1.28 * n.e : f + 2.5 * n.e * .7 + Math.random() * max(0, OC.MER - 2.2 * n.e - f - 2.5 * n.e * .7);
      if (!OC.eau(T.x, y, T.z) || !OC.eau(T.x, y - 1, T.z)) return; n.x = T.x; n.z = T.z; n.y = n.yc = y; n.a = Math.random() * TAU;
    }
    else if (ty === 'crabe') { autour(O, 7, 30, true); if (!enMer(T.x, T.z)) return; y = O.sol(T.x, T.z, 21, 0); if (y == null) return; n.x0 = n.x = T.x; n.z0 = n.z = T.z; n.y = n.yc = y; n.a = Math.random() * TAU; }
    else {
      autour(O, 15, 38, true); f = OC.fond(T.x, T.z); if (f > (ty === 'meduse' ? 15 : 17) || !enMer(T.x, T.z)) return;
      if (ty === 'meduse' && (hyp(T.x - RC.x, T.z - RC.z) < 28 || hyp(T.x - 262, T.z - 151) < 70)) return;
      y = ty === 'raie' ? f + 1.2 + Math.random() * 1.5 : f + 2 + Math.random() * max(0, OC.MER - 4 - f); if (!OC.eau(T.x, y, T.z) || !OC.eau(T.x, y - .9, T.z)) return;
      n.x = T.x; n.y = y; n.z = T.z; n.a = Math.random() * TAU;
    }
    n.on = true; n.g.visible = true; n.g.position.set(n.x, n.y, n.z); n.tv = 1;
  }
  function vie(dt, O) {
    var pl = O.game.player, p = pl.pos, t = Mo.t, i, b, n, d, g, u, sous = Mo.mer && (O.camSous || O.dansEau || p.y < OC.MER + 1.2);
    Mo.sous = sous;
    for (i = 0; i < Mo.bancs.length; i++) {
      b = Mo.bancs[i];
      if (!sous) { if (b.on) lacherBanc(b); continue; }
      if (!b.on) { if (Mo.naissance <= 0) { Mo.naissance = .12; naitreBanc(b, O); } continue; }
      d = hyp(b.x - p.x, b.z - p.z); if (d > 60) { lacherBanc(b); continue; }
      var pres = hyp(d, b.y - p.y - .9) < 4.2;
      if (!b.st) {
        b.a += sin(t * .23 + i * 2.1) * .5 * dt; var vv = pres ? 3.2 : .7, ax = pres ? (b.x - p.x) / (d || 1) : -sin(b.a), az = pres ? (b.z - p.z) / (d || 1) : -cos(b.a);
        b.x += ax * vv * dt; b.z += az * vv * dt; b.y += sin(t * .4 + i) * .15 * dt;
        if ((b.tv -= dt) < 0) { b.tv = 1.5; if (!OC.eau(b.x + ax * 2.5, b.y, b.z + az * 2.5) || !OC.eau(b.x, b.y - 1.2, b.z) || b.y > OC.MER - 1.4) { lacherBanc(b); continue; } }
      }
      b.e += ((pres ? 1.7 : 1) - b.e) * min(1, dt * 4); b.g.scale.setScalar(b.e * b.k); b.g.position.set(b.x, b.y, b.z);
      var vr = pres ? 2.6 : 1; b.an[0].rotation.y += dt * .9 * vr; b.an[1].rotation.y -= dt * 1.3 * vr; b.an[2].rotation.y += dt * .6 * vr;
    }
    for (i = 0; i < Mo.nageurs.length; i++) {
      n = Mo.nageurs[i]; g = n.g; u = g.userData; var surf = n.type === 'dauphin' || n.type === 'requin';
      if (!(surf ? Mo.mer : sous)) { if (n.on) { n.on = false; g.visible = false; } continue; }
      if (!n.on) { if (Mo.naissance <= 0) { Mo.naissance = .12; naitreNageur(n, O); } continue; }
      d = hyp(n.x - p.x, n.z - p.z); if (d > (surf ? 82 : 58)) { n.on = false; g.visible = false; continue; }
      n.ph += dt; n.tv -= dt;
      if (n.type === 'tortue' || n.type === 'raie') {
        n.a += sin(n.ph * .3) * .25 * dt; var fx = -sin(n.a), fz = -cos(n.a); n.x += fx * n.v * dt; n.z += fz * n.v * dt; n.y += sin(n.ph * .5) * .2 * dt;
        if (n.tv < 0) { n.tv = 1.2; if (!OC.eau(n.x + fx * 2.5, n.y, n.z + fz * 2.5)) n.a += 2.6; if (!OC.eau(n.x, n.y - 1, n.z)) n.y += .5; if (n.y > OC.MER - 1.3) n.y -= .4; }
        g.position.set(n.x, n.y, n.z); g.rotation.y = n.a; var w = sin(n.ph * (n.type === 'raie' ? 3 : 2.2)) * (n.type === 'raie' ? .38 : .5); u.aL.rotation.z = w; u.aR.rotation.z = -w;
      } else if (n.type === 'requin') {
        // il tourne en grands cercles, vire devant les obstacles et s'incline dans ses virages
        var but = n.s * (.12 + .1 * sin(n.ph * .21)), rx = -sin(n.a), rz = -cos(n.a); if (n.vire > 0) { n.vire -= dt; but = n.s * .9; }
        n.va = (n.va || 0) + (but - (n.va || 0)) * min(1, dt * 1.6); n.a += n.va * dt; n.x += rx * n.v * dt; n.z += rz * n.v * dt; n.y += (n.yc + sin(n.ph * .35) * (n.fend ? .12 : .7) - n.y) * min(1, dt);
        if (n.tv < 0) { n.tv = .8; var lo = 4 + 2.5 * n.e; if (!OC.eau(n.x + rx * lo, n.y, n.z + rz * lo) || OC.fond(n.x + rx * lo, n.z + rz * lo) > 13.5) n.vire = 1.6; if (!OC.eau(n.x, n.y - 1.2, n.z)) n.yc = min(OC.MER - 1.28 * n.e, n.yc + 1); }
        g.position.set(n.x, n.y, n.z); g.rotation.set(sin(n.ph * .35) * -.05, n.a, n.va * .45);
        if (n.sorte === 2 && sous && d < 26) voir('baleine', "🐋 Un requin-baleine ! C'est le plus grand poisson du monde, et il est très gentil.", O); else if (n.sorte < 2 && sous && d < 14) voir('paisible', '🦈 Ce requin se promène tranquillement. Celui-là ne mord pas !', O);
      } else if (n.type === 'meduse') {
        n.y += sin(n.ph * .8) * .35 * dt; n.x += sin(n.ph * .2 + i) * .12 * dt; var sq = sin(n.ph * 2.4); g.scale.set(1 + sq * .12, 1 - sq * .16, 1 + sq * .12); g.position.set(n.x, n.y, n.z);
        if (!pl.vehicle && t > Mo.piqT && hyp(d, n.y - p.y - .9) < 1.05) { Mo.piqT = t + 2.5; O.blesser(REG.PIQURE, n.x, n.y, n.z); O.toast('🪼 Aïe ! Une méduse, ça pique un peu. Ne la touche pas !', '#ffb0e0'); }
      } else if (n.type === 'crabe') {
        var k = sin(n.ph * .9) * 2.2; n.x = n.x0 + cos(n.a) * k; n.z = n.z0 + sin(n.a) * k;
        if (n.tv < 0) { n.tv = .4; var sol = O.sol(n.x, n.z, n.y + 2.5, n.y - 3); if (sol != null) n.yc = sol; }
        n.y += (n.yc - n.y) * min(1, dt * 8); g.position.set(n.x, n.y + abs(sin(n.ph * 9)) * .04, n.z); g.rotation.y = -n.a;
      } else {
        n.a += dt * .22 * n.s; var dx = -sin(n.a), dz = -cos(n.a), sv = sin(n.ph * 2.1); n.x += dx * n.v * dt; n.z += dz * n.v * dt; n.y = OC.MER - 1 + sv * 2.1;
        if (n.tv < 0) { n.tv = 1; if (OC.fond(n.x + dx * 9, n.z + dz * 9) > 16 || !enMer(n.x + dx * 9, n.z + dz * 9)) n.a += 2.2; }
        if ((sv > 0) !== n.haut) { n.haut = sv > 0; if (d < 60 && O.game.effects.puff) { Mo.v3.set(n.x, OC.MER + .1, n.z); O.game.effects.puff(Mo.v3, { n: 3, color: 0xffffff, size: .3, grow: .8, life: .7, rise: .6, spread: .5, alpha: .7 }); } }
        g.position.set(n.x, n.y, n.z); g.rotation.set(atan2(cos(n.ph * 2.1) * 4.4, n.v), n.a, 0); u.queue.rotation.x = sin(n.ph * 9) * .35;
      }
    }
    // les mouettes, au-dessus de la mer
    var haut = Mo.mer && !O.camSous && hyp(p.x, p.z) > 282 && p.y < 45;
    if (haut !== Mo.goel.visible) { Mo.goel.visible = haut; Mo.gx = p.x; Mo.gz = p.z; }
    if (haut) {
      Mo.gx += (p.x - sin(pl.yaw) * 10 - Mo.gx) * min(1, dt * .5); Mo.gz += (p.z - cos(pl.yaw) * 10 - Mo.gz) * min(1, dt * .5);
      for (i = 0; i < Mo.mouettes.length; i++) { g = Mo.mouettes[i]; var sg = i % 2 ? -1 : 1, an = t * .45 * sg + i * 2.1, r = 9 + i * 3.5; g.position.set(Mo.gx + cos(an) * r, 31 + i * 1.6 + sin(t * .7 + i) * .8, Mo.gz + sin(an) * r); g.rotation.y = -an + (sg > 0 ? Math.PI : 0); var fl = sin(t * 6 + i * 2) * .5; g.userData.aL.rotation.z = -fl; g.userData.aR.rotation.z = fl; }
    }
    // les grandes algues ondulent
    for (i = 0; i < Mo.decor.length; i++) { b = Mo.decor[i]; if (b.k && b.algue) { b.m.rotation.z = sin(t * 1.2 + b.ph) * .07; b.m.rotation.x = cos(t * .9 + b.ph) * .06; } }
  }
  // grandes algues et coraux : toujours aux mêmes endroits (tirés au sort par case de 9 blocs), posés seulement près du joueur
  function decor(O) {
    var p = O.game.player.pos, D = Mo.decor, i, e, C = 9, cx0 = bas(p.x / C), cz0 = bas(p.z / C), a, b, h2 = OC.outils.h2;
    for (i = 0; i < D.length; i++) { e = D[i]; if (e.k && hyp(e.x - p.x, e.z - p.z) > 52) { delete Mo.pris[e.k]; e.k = null; e.m.visible = false; } }
    if (Mo.nPris > 800) { Mo.pris = {}; Mo.nPris = 0; for (i = 0; i < D.length; i++) if (D[i].k) Mo.pris[D[i].k] = 1; }
    for (a = -4; a <= 4; a++) for (b = -4; b <= 4; b++) {
      var cx = cx0 + a, cz = cz0 + b, h = h2(cx * 3 + 11, cz * 5 - 7); if (h < .4) continue;
      var k = cx + ',' + cz; if (Mo.pris[k] != null) continue;
      var x = (cx + .15 + h2(cx, cz + 99) * .7) * C, z = (cz + .15 + h2(cx + 99, cz) * .7) * C; if (hyp(x - p.x, z - p.z) > 44) continue;
      var al = h > .7, f = OC.fond(x, z);
      if (f > (al ? 15 : 18) || !enMer(x, z)) { Mo.pris[k] = 0; Mo.nPris++; continue; }
      var sol = O.sol(x, z, 21.5, 0); if (sol == null) continue; if (sol !== f) { Mo.pris[k] = 0; Mo.nPris++; continue; }
      for (i = 0; i < D.length; i++) if (!D[i].k && D[i].algue === al) break; if (i >= D.length) continue;
      e = D[i]; e.k = k; e.x = x; e.z = z; Mo.pris[k] = 1; Mo.nPris++; e.m.position.set(x, sol - .05, z); e.m.rotation.set(0, h * 40, 0); e.m.scale.setScalar(al ? min(1.15, (OC.MER - 1 - f) / 4.6) * (.7 + h2(cx + 5, cz) * .3) : .85 + h2(cx + 5, cz) * .5); e.m.visible = true;
    }
  }
  function faireRecif(O) {
    var L = [], R = P.recif; P.coraux.forEach(function (q) { corail(L, q[0], q[1], q[2], q[3], COULEURS_CORAIL[q[4]], q[5]); });
    var h = hd('massif', [P.coraux.map(function (q) { return [q[0], q[1], q[2], q[3], COULEURS_CORAIL[q[4]], q[5]]; })]);
    if (h) { var m = window.MCModeles.maille(new K.Group(), h); m.position.set(R.x - .5, R.y, R.z - .5); Mo.racine.add(m); } else ln(Mo.racine, L, R.x - .5, R.y, R.z - .5);
    Mo.recifM = Mo.racine.children[Mo.racine.children.length - 1];
  }

  // =====================================================================================
  //  6. LES SOURCES DE BULLES (de l'air à attraper) et les perles
  // =====================================================================================
  function faireAir(O) {
    Mo.airs = P.air.map(function (q) { var g = new K.Group(); for (var k = 0; k < 4; k++) g.add(new K.Mesh(geoBulle, matBulle)); g.position.set(q[0], q[1], q[2]); g.visible = false; Mo.racine.add(g); return { x: q[0], y: q[1], z: q[2], g: g }; });
    Mo.perles = []; for (var i = 0; i < 5; i++) { var m = new K.Mesh(geoPerle, matLueur2(0xfff0fa)); m.visible = false; Mo.racine.add(m); Mo.perles.push({ m: m, on: false, x: 0, y: 0, z: 0, fin: 0 }); }
  }
  function airs(O) {
    var p = O.game.player.pos, t = Mo.t, A = Mo.airs, i, k, s, d, b, h;
    for (i = 0; i < A.length; i++) {
      s = A[i]; d = hyp(p.x - s.x, p.z - s.z); s.g.visible = d < 46; if (d >= 46) continue;
      for (k = 0; k < 4; k++) { b = s.g.children[k]; h = (t * 1.5 + k * 1.45 + i) % 5.8; b.position.set(sin(t * 2 + k * 2) * .22, h, cos(t * 1.7 + k) * .22); b.scale.setScalar(.7 + h * .14); }
      if (d < 1.5 && p.y > s.y - 1.6 && p.y < s.y + 6 && O.teteSousEau) { O.bulleAir = .3; if (O.s.air < O.airMax() - 3 && t > Mo.airT) { Mo.airT = t + 5; O.s.air = O.airMax(); O.toast('🫧 Une source de bulles ! Tu as refait le plein d\'air.'); O.son('pickup'); } }
    }
  }
  function lacherPerle(x, y, z) { var L = Mo.perles; for (var i = 0; i < L.length; i++) if (!L[i].on) { var q = L[i]; q.on = true; q.x = x; q.y = y; q.z = z; q.fin = Mo.t + 45; q.m.visible = true; return; } }
  function perles(O) {
    var p = O.game.player.pos, L = Mo.perles, s = Mo.s, i, q;
    for (i = 0; i < L.length; i++) {
      q = L[i]; if (!q.on) continue; q.m.position.set(q.x, q.y + sin(Mo.t * 3 + i) * .12, q.z);
      if (Mo.t > q.fin) { q.on = false; q.m.visible = false; }
      else if (hyp(p.x - q.x, p.y + .8 - q.y, p.z - q.z) < 1.6) { q.on = false; q.m.visible = false; s.perles++; O.son('pickup'); O.eclat(q.x, q.y, q.z, [0xffffff, 0xffd6f0], 12); O.toast('🫧 Une perle ! Tu en as ' + s.perles + '. Bernard l\'ermite, au récif, les échange contre des pièces.', '#ffd6f0'); }
    }
  }

  // =====================================================================================
  //  7. LES PETITS MONSTRES (ils naissent près des lieux, jamais près de la plage)
  // =====================================================================================
  function approche(e, tx, ty, tz, v, dt, O) {
    var q = e.pos, dx = tx - q.x, dy = ty - q.y, dz = tz - q.z, d = hyp(dx, dy, dz); if (d < .05) return d;
    var k = min(1, v * dt / d), nx = q.x + dx * k, ny = q.y + dy * k, nz = q.z + dz * k;
    if (OC.eau(nx, ny + .3, nz)) q.set(nx, ny, nz); else if (OC.eau(q.x, q.y + .3 + v * dt, q.z)) q.y += v * dt * .8;
    if (abs(dx) + abs(dz) > .01) e.model.rotation.y = atan2(-dx, -dz);
    return d;
  }
  function uPiranha(e, dt, j, O) {
    var n = e.d.nid, m = e.mem, px = j.pos.x, py = j.pos.y + .7, pz = j.pos.z, cible = !j.vehicle && O.dansEau && hyp(px - n.x, pz - n.z) < 15 && abs(py - n.y) < 9;
    m.cd = (m.cd || 0) - dt;
    if (cible && m.cd < .8) { if (approche(e, px, py - .3, pz, 4.3, dt, O) < 1.15 && m.cd <= 0) { m.cd = 1.6; O.blesser(4, e.pos.x, e.pos.y, e.pos.z); } voir('piranha', '🐟 Un piranha grognon ! Tape-le, ou nage plus vite que lui.', O); }
    else if (cible) approche(e, e.pos.x * 2 - px, e.pos.y + .6, e.pos.z * 2 - pz, 3, dt, O);
    else approche(e, n.x + cos(e.t * .8 + n.ph) * 2.2, n.y + sin(e.t * .6) * .6, n.z + sin(e.t * .8 + n.ph) * 2.2, 2.2, dt, O);
    e.model.rotation.z = sin(e.t * 9) * .08;
  }
  function uOursin(e, dt, j, O) {
    var n = e.d.nid, m = e.mem, L = hyp(n.bx - n.x, n.bz - n.z) || 1; if (m.k == null) { m.k = 0; m.s = 1; m.y = n.y; m.cd = 0; m.tv = 0; }
    m.k += m.s * 1.7 * dt / L; if (m.k > 1) { m.k = 1; m.s = -1; } if (m.k < 0) { m.k = 0; m.s = 1; }
    var x = n.x + (n.bx - n.x) * m.k, z = n.z + (n.bz - n.z) * m.k; if ((m.tv -= dt) < 0) { m.tv = .3; var sol = O.sol(x, z, n.y + 2.5, n.y - 3); m.y = sol == null ? n.y : sol; }
    e.pos.set(x, e.pos.y + (m.y - e.pos.y) * min(1, dt * 8), z);
    var b = e.model.userData.boule; b.rotation.x -= dt * 3; e.model.rotation.y = atan2(-(n.bx - n.x) * m.s, -(n.bz - n.z) * m.s);
    m.cd -= dt; if (!j.vehicle && m.cd <= 0 && hyp(j.pos.x - x, j.pos.z - z) < 1.1 && abs(j.pos.y + .3 - e.pos.y) < 1.4) { m.cd = 1.5; O.blesser(6, x, e.pos.y, z); voir('oursin', '🦔 Aïe ! Un oursin qui roule : ça pique. Laisse-le passer ou tape-le.', O); }
  }
  function uMurene(e, dt, j, O) {
    var n = e.d.nid, m = e.mem, px = j.pos.x, py = j.pos.y + .5, pz = j.pos.z, dx = px - n.x, dy = py - n.y, dz = pz - n.z, d = hyp(dx, dy, dz) || 1, pres = !j.vehicle && O.dansEau && d < 5.5;
    if (m.e == null) { m.e = 0; m.cd = 0; m.ax = -sin(n.yaw || 0); m.ay = 0; m.az = -cos(n.yaw || 0); }
    m.cd -= dt; var but = pres && m.cd <= 0 ? 1 : 0; m.e += (but - m.e) * min(1, dt * (but ? 5 : 2));
    if (pres) { m.ax = dx / d; m.ay = max(-.3, min(.5, dy / d)); m.az = dz / d; }
    var L = .2 + m.e * 2.5; e.pos.set(n.x + m.ax * L, n.y + m.ay * L, n.z + m.az * L); e.model.rotation.y = atan2(-m.ax, -m.az);
    if (pres && m.e > .8 && m.cd <= 0) { m.cd = 2.4; if (d < 3.5) O.blesser(7, e.pos.x, e.pos.y, e.pos.z); voir('murene', '🐍 Une murène jaillit de sa cachette ! Ne reste pas devant elle.', O); }
  }
  function uRequin(e, dt, j, O) {
    var n = e.d.nid, m = e.mem, px = j.pos.x, py = j.pos.y + .5, pz = j.pos.z, dn = hyp(px - n.x, pz - n.z), d = hyp(px - e.pos.x, py - e.pos.y - .5, pz - e.pos.z);
    if (m.cd == null) { m.cd = 0; m.fuit = 0; } m.cd -= dt; m.fuit -= dt;
    var chasse = !j.vehicle && O.dansEau && dn < n.r + 5 && d < 17 && m.fuit <= 0 && !abrite(px, pz);
    if (chasse) {
      approche(e, px, py - .9, pz, 4.9, dt, O); voir('requin', n.large ? '🦈 Un requin qui a faim ! Remonte dans ton bateau ou sème-le.' : '🦈 Un requin ! Cache-toi dans l\'épave (il est trop gros pour entrer) ou sème-le.', O);
      if (d < 1.9 && m.cd <= 0) { m.cd = 2.2; m.fuit = 2.6; O.blesser(10, e.pos.x, e.pos.y, e.pos.z); }
    } else { var a = e.t * (3.2 / (n.r * .62)) + n.ph; approche(e, n.x + cos(a) * n.r * .62, n.y + sin(e.t * .3) * 1.2, n.z + sin(a) * n.r * .62, m.fuit > 0 ? 6 : 3.4, dt, O); }
    e.model.userData.queue.rotation.y = sin(e.t * (chasse ? 9 : 5)) * .45;
  }
  function uPieuvre(e, dt, j, O) {
    var n = e.d.nid, m = e.mem, px = j.pos.x, py = j.pos.y + .8, pz = j.pos.z, d = hyp(px - n.x, py - n.y - .9, pz - n.z);
    if (m.cd == null) m.cd = 1.5; m.cd -= dt; e.pos.y = n.y + abs(sin(e.t * 1.5)) * .15;
    if (!j.vehicle && O.dansEau && d < 14) {
      e.model.rotation.y = atan2(-(px - n.x), -(pz - n.z));
      if (m.cd <= 0) { m.cd = 3.2; O.tir({ x: n.x, y: n.y + .9, z: n.z, dx: px - n.x, dy: py - n.y - .9, dz: pz - n.z, vitesse: 7.5, dmg: 5, ennemi: true, taille: .34, couleur: 0x1a1030, vie: 2.6 }); if (O.game.effects.puff) { Mo.v3.set(n.x, n.y + .9, n.z); O.game.effects.puff(Mo.v3, { n: 4, color: 0x2a1a44, size: .4, grow: 1, life: 1.2, rise: .3, spread: .5, alpha: .7 }); } O.son('shot', { vol: .3, pitch: .5 }); voir('pieuvre', '🐙 Une pieuvre cracheuse d\'encre ! Évite ses boulettes noires.', O); }
    }
  }
  var DEF = {
    piranha: { nom: 'Piranha grognon', hp: 14, w: .5, h: .6, modele: mPiranha, update: uPiranha },
    oursin: { nom: 'Oursin qui roule', hp: 22, w: .7, h: 1, modele: mOursin, update: uOursin },
    murene: { nom: 'Murène', hp: 30, w: .6, h: .7, modele: mMurene, update: uMurene },
    requin: { nom: 'Requin', hp: 90, w: 1.3, h: 1.1, modele: mRequin, update: uRequin },
    pieuvre: { nom: 'Pieuvre cracheuse', hp: 34, w: .9, h: 1.3, modele: function () { return mPieuvre(0x9a5ad8, 0x6a3aa8, false); }, update: uPieuvre }
  };
  function mortMonstre(e, O) {
    var n = e.d.nid, x = e.pos.x, y = e.pos.y + .5, z = e.pos.z; n.retour = Mo.t + REG.RETOUR_MONSTRE; O.bulles(x, y, z, 14); O.bulles(x, y + .6, z, 8);
    if (n.t === 'requin') { lacherPerle(x, y, z); lacherPerle(x + .8, y + .3, z + .5); O.toast('🦈 Le requin s\'envole en bulles ! Il boude et reviendra plus tard.', '#7fe0ff', true); }
    else if (Math.random() < REG.CHANCE_PERLE) lacherPerle(x, y, z);
  }
  function monstres(O) {
    var p = O.game.player.pos, N = Mo.nids, i, n, d, vivants = 0;
    for (i = 0; i < N.length; i++) { n = N[i]; if (n.e && n.e.dead) n.e = null; if (n.e) { if (hyp(p.x - n.x, p.z - n.z) > 112) { n.e.die(true); n.e = null; } else vivants++; } }
    for (i = 0; i < N.length && vivants < REG.MAX_MONSTRES; i++) {
      n = N[i]; if (n.e || Mo.t < n.retour) continue; d = hyp(p.x - n.x, p.z - n.z); if (d > 64) continue;
      var D = DEF[n.t]; if (!n.m) n.m = D.modele(); n.m.scale.setScalar(1);
      n.e = O.ennemi({ type: 'mer-' + n.t, nom: D.nom, hp: D.hp, w: D.w, h: D.h, aggro: 14, modele: n.m, x: n.x, y: n.y, z: n.z, home: 'fonds', update: D.update, mort: mortMonstre, nid: n }); vivants++;
    }
  }

  // =====================================================================================
  //  8. LES TRÉSORS DE LA MER, LES SOUVENIRS D'ÉPAVES, LES COFFRES
  // =====================================================================================
  function faireTresors(O) {
    Mo.tres = TRESORS.map(function (q, i) {
      // si la place est prise (monde secret, île), on cherche de la vraie mer juste à côté
      for (var k = 0; k < 25 && !(OC.type(q[0], q[1]) === 1 && OC.fond(q[0], q[1]) <= 18); k++) q = [TRESORS[i][0] + rond(cos(k * 2.4) * (30 + k * 5)), TRESORS[i][1] + rond(sin(k * 2.4) * (30 + k * 5)), q[2]];
      var y = OC.fond(q[0], q[1]), g = mTresor(q[2]); g.position.set(q[0] + .5, y - .1, q[1] + .5); g.rotation.y = i * 1.3; g.visible = false; Mo.racine.add(g); return { i: i, x: q[0] + .5, y: y, z: q[1] + .5, sorte: q[2], g: g }; });
  }
  function tresors(O) {
    var pl = O.game.player, p = pl.pos, s = Mo.s, L = Mo.tres, i, q, d, u;
    for (i = 0; i < L.length; i++) {
      q = L[i]; d = hyp(p.x - q.x, p.z - q.z); q.g.visible = d < 70; if (d >= 70) continue;
      var pris = !!s.tres[i]; u = q.g.userData; u.lueur.visible = !pris && d < 17; if (u.perle) u.perle.visible = !pris; if (u.lueur.visible) u.lueur.children[1].scale.setScalar(2 + sin(Mo.t * 3) * .4);
      if (!pris && d < 2.5 && abs(p.y - q.y) < 3 && !pl.vehicle && O.pressE(SORTES[q.sorte][2])) prendreTresor(q, O);
    }
  }
  function prendreTresor(q, O) {
    var s = Mo.s, S = SORTES[q.sorte], N = TRESORS.length; s.tres[q.i] = 1; var n = compte(s.tres), pieces = rond((REG.TRESOR[0] + (REG.TRESOR[1] - REG.TRESOR[0]) * q.i / (N - 1)) / 5) * 5;
    if (q.sorte === 1) s.perles += 3;
    O.eclat(q.x, q.y + .6, q.z, [0xffd34d, 0xfff0a8, 0xffffff], 40); O.son('gate');
    O.popup({ title: 'TRÉSOR DE LA MER ' + n + ' / ' + N, text: S[0] + ' Tu as trouvé ' + S[1] + ' !', sub: O.payer(pieces, 'Trésor de la mer') + (q.sorte === 1 ? ' · +3 perles' : '') + (n < N ? ' · Bernard l\'ermite sent où sont les autres' : ''), color: '#ffd34d' });
    if (n === N && !s.fin.tres) { s.fin.tres = 1; O.game.later(5, function () { O.bravo({ title: 'TOUS LES TRÉSORS DE LA MER !', text: '🏆 Les ' + N + ' trésors cachés sont à toi. Même les pirates sont jaloux !', color: '#ffd34d' }, REG.FIN_TRESORS, 'Les trésors de la mer'); O.medaille('fonds-tresors', 'Chasseur de trésors', '🧰', 'Trouver les ' + N + ' trésors de la mer'); }); }
    O.sauver();
  }
  function prendreSouvenir(id, O) {
    var s = Mo.s, S = SOUV[id]; s.souv[id] = 1; var n = compte(s.souv);
    O.popup({ title: 'SOUVENIR D\'ÉPAVE ' + n + ' / 9', text: S[0] + ' Tu as retrouvé ' + S[1] + ' !', sub: S[2] + ' · ' + O.payer(40, 'Souvenir d\'épave'), color: '#7fe0ff' });
    if (n === 9 && !s.fin.souv) { s.fin.souv = 1; O.game.later(5, function () { O.bravo({ title: 'LE MUSÉE DES ÉPAVES EST COMPLET !', text: '⚓ Les 9 souvenirs des trois bateaux sont retrouvés. Bravo, grand explorateur !', color: '#7fe0ff' }, REG.FIN_SOUVENIRS, 'Les souvenirs d\'épaves'); O.medaille('fonds-souvenirs', 'Explorateur d\'épaves', '⚓', 'Retrouver les 9 souvenirs d\'épaves'); }); }
    O.sauver();
  }
  function prendreObjet(id, O) {
    var s = Mo.s, S = OBJ[id]; s.obj[id] = 1; var n = compte(s.obj);
    if (n >= 6) { s.vil = 2; O.popup({ title: 'LES 6 OBJETS SONT RETROUVÉS !', text: S[0] + ' Et voilà ' + S[1] + ' ! Il ne manque plus rien.', sub: 'Maintenant, monte dans le clocher penché et fais sonner la cloche 🔔', color: '#ffd34d' }); O.son('victory'); }
    else O.toast(S[0] + ' Tu as retrouvé ' + S[1] + ' ! (' + n + ' / 6)', '#ffe08a', true);
    O.sauver();
  }
  function ouvrirCoffre(q, O) {
    Mo.s.cof[q.id] = 1;
    if (q.id === 'poulpe') { O.bravo({ title: 'LE TRÉSOR DE MAÎTRE OCTAVE', text: '🐙 Le coffre du vieux poulpe déborde de pièces et de perles !', sub: '+6 perles', color: '#b48aff' }, q.pieces, 'Le trésor de Maître Octave'); Mo.s.perles += 6; O.medaille('fonds-poulpe', 'Ami du poulpe sage', '🐙', 'Répondre aux 3 devinettes de Maître Octave'); }
    else if (q.id === 'cristal') { O.bravo({ title: 'LE COFFRE DE CRISTAL', text: '💎 Au cœur de la grotte qui brille, un coffre rempli de pièces scintillantes !', color: '#7fe0ff' }, q.pieces, 'Le coffre de la Grotte de Cristal'); }
    else O.popup({ title: 'COFFRE DE L\'ÉPAVE', text: '🧰 Des pièces d\'or toutes mouillées !', sub: O.payer(q.pieces, 'Coffre d\'épave'), color: '#ffd34d' });
  }
  function faireObjets(O) {
    Mo.objs = [];
    P.souvenirs.forEach(function (q) { var o = O.objet({ boites: BOITES[q.id], x: q.x, y: q.y, z: q.z, couleur: 0x7fe0ff, hauteurFaisceau: 3.5, flotte: .3, rayon: 1.5, visible: function () { return !Mo.s.souv[q.id]; }, pris: function (o, O) { prendreSouvenir(q.id, O); } }); o.cle = q.id; o.souv = true; Mo.objs.push(o); });
    P.objets.forEach(function (q) { var o = O.objet({ boites: BOITES[q.id === 'cle' ? 'cle2' : q.id], x: q.x, y: q.y, z: q.z, couleur: 0xffd34d, hauteurFaisceau: 9, flotte: .3, rayon: 1.5, visible: function () { return Mo.s.vil === 1 && !Mo.s.obj[q.id]; }, pris: function (o, O) { prendreObjet(q.id, O); } }); o.cle = q.id; o.souv = false; Mo.objs.push(o); });
    P.coffres.forEach(function (q) { O.coffre({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, ouvert: function () { return !!Mo.s.cof[q.id]; }, verrou: q.id === 'poulpe' ? function () { return Mo.s.dev < 3 ? '🐙 Maître Octave garde ce coffre : réponds d\'abord à ses 3 devinettes !' : null; } : null, ouvrir: function (c, O) { ouvrirCoffre(q, O); } }); });
  }
  function lieux(O) {
    var p = O.game.player.pos, s = Mo.s, id, L;
    if (p.y > OC.MER + 3) return;
    for (id in NOMS_LIEUX) { if (s.vu[id]) continue; L = P[id]; if (hyp(p.x - L.x, p.z - L.z) < NOMS_LIEUX[id][2]) { s.vu[id] = 1; O.popup({ title: NOMS_LIEUX[id][0], text: NOMS_LIEUX[id][1], color: '#7fe0ff' }); O.son('enter'); return; } }
  }

  // =====================================================================================
  //  9. LES GROTTES : les perles géantes, Maître Octave et ses devinettes, le coffre de cristal
  // =====================================================================================
  var IDG = ['grotte1', 'grotte2', 'grotte3'], NOMG = [['LA GROTTE AUX PERLES', '🦪 Une salle secrète pleine de perles géantes ! Ici il y a de l\'air : respire.'], ['LA GROTTE DU POULPE', '🐙 Quelqu\'un de très vieux et de très sage habite ici...'], ['LA GROTTE DE CRISTAL', '💎 Tout brille ! Les cristaux gardent un coffre.']];
  function faireGrottes(O) {
    var matEau = new K.Basic({ color: 0x3aa6e6, transparent: true, opacity: .55, side: 2, depthWrite: false });
    Mo.bassins = IDG.map(function (id) { var G = P.grottes[id], m = new K.Mesh(new K.Plan(G.dx ? 4 : 3, G.dx ? 3 : 4), matEau); m.rotation.x = -Math.PI / 2; m.position.set(G.bassin[0], G.bassin[1], G.bassin[2]); m.visible = false; Mo.racine.add(m); return m; });
    // les coquillages géants de la Grotte aux Perles
    var G1 = P.grottes.grotte1, L = [];
    Mo.g1 = G1.pts.map(function (q, k) {
      var x = q[0] - G1.x, z = q[2] - G1.z, i; L.push([1.2, .16, 1, x, .08, z, 0xf4e0f0], [1, .1, .8, x, .2, z, 0xffc6e0], [1.2, .14, 1, x, .66, z + .48, 0xf4e0f0, -1, 0, 0]); for (i = -2; i <= 2; i++) L.push([.09, .06, .9, x + i * .24, .18, z, 0xe0b0d0]);
      var m = new K.Mesh(geoPerle, matLueur2(k % 2 ? 0xfff0fa : 0xf0f8ff)); m.scale.setScalar(1.7); m.position.set(q[0], q[1] + .5, q[2]); Mo.racine.add(m); return { m: m, x: q[0], y: q[1], z: q[2] };
    });
    ln(Mo.racine, L, G1.x, G1.y, G1.z);
    // Maître Octave et les réponses des devinettes
    var G2 = P.grottes.grotte2, mo = mPieuvre(0x4a7ad8, 0x2f58b0, true); mo.scale.setScalar(1.5); mo.userData.height = 2.6;
    Mo.octave = O.pnj({ id: 'octave', nom: 'Maître Octave', ico: '🐙', col: '#3a5ab8', pitch: .6, modele: mo, x: G2.poulpe[0], y: G2.poulpe[1], z: G2.poulpe[2], yaw: atan2(-G2.dx, -G2.dz),
      parler: function (n, O) {
        var s = Mo.s;
        if (s.dev >= 3) { n.dire(s.cof.poulpe ? 'Bloup ! Reviens me voir quand tu veux. Un secret : la Grotte de Cristal brille à l\'est du Grand Désert, et la Grotte aux Perles au sud-est du monde.' : 'Trois sur trois ! Mon coffre est à toi : il est juste là, contre le mur.'); return; }
        Mo.devOn = true; n.dire((s.vu.octave ? '' : 'Bloup, un visiteur ! Je suis Maître Octave, le plus vieux poulpe de la mer. Réponds à mes 3 devinettes et mon trésor est à toi. ') + 'Devinette ' + (s.dev + 1) + ' : ' + DEVINETTES[s.dev].q + ' (Va devant la bonne réponse et appuie sur E.)', 40); s.vu.octave = 1;
      },
      marque: function () { return Mo.s.dev >= 3 ? null : Mo.devOn ? '?' : '!'; } });
    Mo.etiq = DEVINETTES.map(function (q) { return q.r.map(function (txt, k) { var e = K.label(txt, '#ffe066', .6); e.position.set(G2.pts[k][0], G2.pts[k][1] + .75, G2.pts[k][2]); e.visible = false; Mo.racine.add(e); return e; }); });
  }
  function repondre(k, O) {
    var s = Mo.s, q = DEVINETTES[s.dev], n = Mo.octave;
    if (k !== q.ok) { O.son('hit'); n.dire('Hmm... presque ! Écoute encore : ' + q.q, 40); return; }
    s.dev++; O.son('victory'); O.eclat(n.x, n.y + 2, n.z, [0xb48aff, 0xffffff, 0xffd34d], 30);
    if (s.dev < 3) n.dire('Bravo, c\'est ça ! Devinette ' + (s.dev + 1) + ' : ' + DEVINETTES[s.dev].q, 40);
    else { Mo.devOn = false; n.dire('Trois sur trois ! Tu es aussi malin qu\'un poulpe. Mon coffre est à toi : il est juste là, contre le mur.', 12); }
    O.sauver();
  }
  function grottes(O) {
    var p = O.game.player.pos, s = Mo.s, i, k, G, d, q;
    for (i = 0; i < 3; i++) {
      G = P.grottes[IDG[i]]; d = hyp(p.x - G.x, p.z - G.z); Mo.bassins[i].visible = d < 40;
      if (i === 0) for (k = 0; k < Mo.g1.length; k++) Mo.g1[k].m.visible = d < 60 && !s.g1[k];
      if (d > 30) { if (i === 1 && Mo.devOn) Mo.devOn = false; continue; }
      if (d < 6.5 && p.y > G.y - .7 && p.y < G.y + 5 && !s.vu[IDG[i]]) {
        s.vu[IDG[i]] = 1; O.popup({ title: NOMG[i][0], text: NOMG[i][1], color: '#7fe0ff', legendary: true }); O.son('enter');
        if (s.vu.grotte1 && s.vu.grotte2 && s.vu.grotte3) O.medaille('fonds-grottes', 'Spéléologue des mers', '🕳️', 'Découvrir les 3 grottes cachées');
        O.sauver();
      }
      if (i === 0) for (k = 0; k < Mo.g1.length; k++) {
        q = Mo.g1[k]; if (s.g1[k]) continue; q.m.position.y = q.y + .5 + sin(Mo.t * 2 + k) * .05;
        if (hyp(p.x - q.x, p.z - q.z) < 1.3 && abs(p.y - q.y) < 2.5) {
          s.g1[k] = 1; s.perles += 2; var n = compte(s.g1); O.eclat(q.x, q.y + .6, q.z, [0xffffff, 0xffd6f0, 0xfff0a8], 24); O.son('pickup');
          if (n >= Mo.g1.length && !s.fin.g1) { s.fin.g1 = 1; O.bravo({ title: 'LE CHAMP DE PERLES GÉANTES', text: '🦪 Tu as cueilli les ' + n + ' perles géantes de la grotte !', sub: '+' + n * 2 + ' perles pour Bernard l\'ermite', color: '#ffd6f0' }, REG.FIN_PERLES, 'Les perles géantes'); O.medaille('fonds-perles', 'Collier de perles', '🦪', 'Cueillir toutes les perles géantes'); }
          else { O.toast('🦪 Une perle géante ! (' + n + ' / ' + Mo.g1.length + ') · +2 perles', '#ffd6f0', true); O.sauver(); }
        }
      }
      if (i === 1) {
        var Q = s.dev < 3 ? DEVINETTES[s.dev] : null;
        for (k = 0; k < Mo.etiq.length; k++) for (var a = 0; a < 3; a++) Mo.etiq[k][a].visible = Mo.devOn && k === s.dev;
        if (Q && Mo.devOn) for (k = 0; k < 3; k++) { q = G.pts[k]; if (hyp(p.x - q[0], p.z - q[2]) < 1.5 && abs(p.y - G.y) < 2.5 && O.pressE('répondre : ' + Q.r[k])) { repondre(k, O); break; } }
      }
    }
  }

  // =====================================================================================
  //  10. CLAPOTIS-LES-BAINS : Anatole le scaphandrier, les 6 objets, la cloche
  // =====================================================================================
  function faireVillage(O) {
    var V = P.village, c = P.cloche;
    Mo.anatole = O.pnj({ id: 'anatole', nom: 'Anatole le scaphandrier', ico: '🤿', col: '#b06a1e', pitch: .7, look: { chapeau: 'plongee', couleurChapeau: 0xd9a521, haut: 0xb07a3a, bas: 0x8a5c32, chaussures: 0x555a66, ceinture: 0x5a3a1e }, x: V.habitant[0], y: V.habitant[1], z: V.habitant[2], yaw: Math.PI,
      parler: function (n, O) {
        var s = Mo.s, id;
        if (s.vil === 0) { s.vil = 1; n.dire('Bloub bloub... Bonjour, Éclaireur ! Je suis Anatole, le gardien de Clapotis-les-Bains. Quand le Grand Cœur s\'est brisé, la mer est montée d\'un coup et tout le monde est parti en barque. Moi, je garde le village. Les habitants ont oublié 6 objets : retrouve-les, et la cloche sonnera de nouveau !', 16); O.son('enter'); return; }
        if (s.vil === 1) { for (id in OBJ) if (!s.obj[id]) break; n.dire('Il manque encore ' + (6 - compte(s.obj)) + ' objet' + (compte(s.obj) < 5 ? 's' : '') + '. ' + OBJ[id][2] + ' Si tu manques d\'air, passe dans les colonnes de bulles.'); return; }
        if (s.vil === 2) { n.dire('Tu as tout retrouvé, merci ! Maintenant, la cloche : entre dans le clocher penché, au nord de la place, et nage tout en haut. Là-haut il y a de l\'air. Fais-la sonner bien fort !'); return; }
        n.dire('Grâce à toi, tout le monde sait que Clapotis-les-Bains est toujours là. Quand le Grand Cœur sera rallumé, la mer redescendra peut-être... En attendant, les poissons adorent nos maisons !');
      },
      marque: function () { var v = Mo.s.vil; return v === 0 ? '!' : v < 3 ? '?' : null; } });
    Mo.cloche = ln(Mo.racine, [[.16, .5, .16, 0, -.25, 0, 0x8a6a2a], [.5, .2, .5, 0, -.6, 0, 0xd9a521], [.7, .4, .7, 0, -.9, 0, 0xd9a521], [.86, .14, .86, 0, -1.16, 0, 0xe8b831], [.14, .2, .14, 0, -1.32, 0, 0x5a4a2a]], c.x, c.y + 3, c.z);
    Mo.dong = 0;
  }
  function village(dt, O) {
    var p = O.game.player.pos, V = P.village, c = P.cloche, s = Mo.s; if (hyp(p.x - V.x, p.z - V.z) > 70) return;
    if (Mo.dong > 0) { Mo.dong -= dt; Mo.cloche.rotation.z = sin(Mo.t * 9) * .4 * min(1, Mo.dong); }
    if (hyp(p.x - c.x, p.z - c.z) < 2.3 && p.y > c.y - 3.5 && p.y < c.y + 2 && O.pressE('faire sonner la cloche 🔔')) {
      Mo.dong = 3; O.son('gate', { pitch: .6 }); O.game.later(.7, function () { O.son('gate', { pitch: .6 }); }); O.bulles(c.x, c.y + 1, c.z, 12);
      if (s.vil === 2) {
        s.vil = 3; P.lampes.forEach(function (q) { O.eclat(q[0] + .5, q[1] + .5, q[2] + .5, [0xffe08a, 0xffffff], 16); });
        O.bravo({ title: 'LA CLOCHE DE CLAPOTIS SONNE !', text: '🔔 DONG ! DONG ! On l\'entend jusqu\'au port : les habitants savent que leur village n\'est pas oublié.', color: '#ffd34d' }, REG.FIN_VILLAGE, 'La cloche de Clapotis-les-Bains');
        O.medaille('fonds-village', 'Sonneur de Clapotis', '🔔', 'Retrouver les 6 objets et faire sonner la cloche du village englouti');
      } else if (s.vil < 2) O.toast('🔔 Dong... La cloche sonne tout doucement. Anatole, près de la fontaine, sait comment la réveiller.', '#ffe08a', true);
      else O.toast('🔔 DONG ! DONG ! Les poissons dansent.', '#ffe08a');
    }
  }

  // =====================================================================================
  //  11. LES AMIS DE LA MER : Plouf le dauphin, Bernard l'ermite, Carapatte la tortue taxi
  // =====================================================================================
  function faireAmis(O) {
    var R = P.recif, e1 = P.epave1, V = P.village, g1 = P.grottes.grotte1, YS = 19.2;
    Mo.ploufMaison = { x: R.x + 7, y: YS, z: R.z - 9 }; Mo.ind = 0;
    Mo.plouf = O.pnj({ id: 'plouf', nom: 'Plouf', ico: '🐬', col: '#1c6fb0', pitch: 1.6, modele: dauphin(true), x: R.x + 7, y: YS, z: R.z - 9, nage: true,
      parler: function (n, O) {
        var s = Mo.s, pl = O.game.player, p = pl.pos, E = [['epave1', "l'Épave du Pêcheur"], ['epave2', 'le Galion Englouti'], ['epave3', 'le Cargo Rouillé']], i, best = null, bd = 1e9, d;
        if (!s.plouf) { s.plouf = 1; n.dire('Clic clic ! Moi c\'est Plouf ! Bienvenue dans le Grand Océan. Juste en dessous, c\'est le Récif Arc-en-Ciel : plonge avec Maj, remonte avec Espace. Reparle-moi et je te tire jusqu\'à une épave, très vite !', 12); return; }
        if (Mo.tow) return;
        for (i = 0; i < 3; i++) { d = hyp(P[E[i][0]].x - p.x, P[E[i][0]].z - p.z) + (s.vu[E[i][0]] ? 5000 : 0); if (d < bd) { bd = d; best = E[i]; } }
        var L = P[best[0]], dx = L.x - p.x, dz = L.z - p.z; d = hyp(dx, dz);
        if (d < 14) { n.dire(best[1].charAt(0).toUpperCase() + best[1].slice(1) + ' est juste en dessous de nous ! Plonge avec Maj. ' + INDICES[Mo.ind++ % INDICES.length]); return; }
        var loin = d > 130; n.dire(loin ? best[1].charAt(0).toUpperCase() + best[1].slice(1) + ', c\'est très loin vers ' + cap(dx, dz) + ' : je te lance dans la bonne direction, mais il te faudra un bateau du port ! ' + INDICES[Mo.ind++ % INDICES.length] : 'Accroche-toi à ma nageoire : direction ' + best[1] + ' ! Clic clic !', loin ? 12 : 5);
        Mo.tow = { dx: dx / d, dz: dz / d, reste: min(d - 4, 95), nom: best[1], loin: loin, cap: cap(dx, dz) };
      },
      marque: function () { return Mo.s.plouf ? null : '!'; } });
    var bx = R.x - 5, bz = R.z + 4, by = O.sol(bx, bz, 21, 0); if (by == null) by = R.y;
    Mo.bernard = O.pnj({ id: 'bernard', nom: "Bernard l'ermite", ico: '🦀', col: '#c8501e', pitch: 1.2, modele: bernard(), x: bx, y: by, z: bz,
      parler: function (n, O) {
        var s = Mo.s, p = O.game.player.pos, i, best = -1, bd = 1e9, d, txt;
        if (s.perles >= REG.PERLES_ECHANGE) { s.perles -= REG.PERLES_ECHANGE; O.son('pickup'); n.dire('Oh, les jolies perles ! Marché conclu : ' + O.payer(REG.PRIX_ECHANGE, 'Les perles de Bernard') + '. Il t\'en reste ' + s.perles + '.'); O.sauver(); return; }
        txt = s.vu.bernard ? '' : 'Pince-moi, un Éclaireur ! Je suis Bernard, je collectionne les perles : apporte-m\'en ' + REG.PERLES_ECHANGE + ' et je te donne ' + REG.PRIX_ECHANGE + ' pièces. Les monstres vaincus en lâchent, les coquillages géants aussi. '; s.vu.bernard = 1;
        for (i = 0; i < Mo.tres.length; i++) if (!s.tres[i]) { d = hyp(Mo.tres[i].x - p.x, Mo.tres[i].z - p.z); if (d < bd) { bd = d; best = i; } }
        if (best < 0) txt += 'Tu as trouvé tous les trésors de la mer, chapeau ! ' + INDICES[Mo.ind++ % INDICES.length];
        else if ((Mo.ind++) % 2 === 0) txt += 'Mes antennes sentent un trésor à ' + max(10, rond(bd / 10) * 10) + ' pas d\'ici, vers ' + cap(Mo.tres[best].x - p.x, Mo.tres[best].z - p.z) + '. Cherche une petite lueur dorée sur le fond !';
        else txt += INDICES[Mo.ind % INDICES.length];
        n.dire(txt + ' (Tu as ' + s.perles + ' perle' + (s.perles > 1 ? 's' : '') + '.)');
      },
      marque: function () { return Mo.s.perles >= REG.PERLES_ECHANGE ? '!' : Mo.s.vu.bernard ? null : '?'; } });
    Mo.taxi = [{ nom: 'le Récif Arc-en-Ciel', x: R.x - 9, z: R.z - 7 }, { nom: "l'Épave du Pêcheur", x: e1.x + 6, z: e1.z - 10 }, { nom: 'Clapotis-les-Bains, le village englouti', x: V.x + 8, z: V.z + 14 }, { nom: 'la Grotte aux Perles', x: g1.entree[0] + 1, z: g1.entree[2] + 8 }];
    var mt = tortue(1.5); mt.userData.r.add(ln(new K.Group(), [[.5, .22, .06, 0, .56, -.1, 0xffd34d], [.06, .2, .06, 0, .44, -.1, 0x222630], [.16, .1, .03, -.14, .18, -.92, 0x222630], [.16, .1, .03, .14, .18, -.92, 0x222630]]).parent);
    var et = K.label('TAXI', '#222630', .5, 'rgba(255,211,77,0.95)'); et.position.set(0, 1.25, -.1); mt.add(et);
    Mo.taxiPret = 0;
    Mo.mamie = O.pnj({ id: 'mamie', nom: 'Carapatte', ico: '🐢', col: '#2f7a3f', pitch: .8, modele: mt, x: Mo.taxi[0].x, y: YS, z: Mo.taxi[0].z, nage: true,
      parler: function (n, O) {
        var s = Mo.s, nx = (s.taxi + 1) % Mo.taxi.length, st = Mo.taxi[nx];
        if (Mo.t < Mo.taxiPret) {
          Mo.taxiPret = 0; n.dire('Accroche-toi à ma carapace... C\'est parti, tout doucement mais très vite !', 4);
          O.fondu(function () { s.taxi = nx; n.va(st.x, YS, st.z); O.tp(st.x + 1.7, 20.4, st.z + 1.7); O.toast('🐢 Terminus : ' + st.nom + ' ! C\'est juste en dessous.', '#b8f0c0', true); O.sauver(); });
        } else { Mo.taxiPret = Mo.t + 15; n.dire((s.vu.taxi ? '' : 'Bonjour mon petit ! Je suis Carapatte, j\'ai 103 ans et je fais le taxi. C\'est gratuit pour les Éclaireurs ! ') + 'Prochain arrêt : ' + st.nom + '. Reparle-moi pour partir !'); s.vu.taxi = 1; }
      },
      marque: function () { return Mo.s.vu.taxi ? null : '!'; } });
  }
  function amis(dt, O) {
    var pl = O.game.player, p = pl.pos, w = Mo.tow, n = Mo.plouf, t = Mo.t, h = Mo.ploufMaison;
    if (hyp(p.x - n.x, p.z - n.z) < 90) { n.m.position.y = n.y + sin(t * 2) * .14; if (n.m.userData.queue) n.m.userData.queue.rotation.x = sin(t * 6) * .3; }
    var ma = Mo.mamie; if (hyp(p.x - ma.x, p.z - ma.z) < 90) { ma.m.position.y = ma.y + sin(t * 1.3) * .1; var fl = sin(t * 2) * .4; ma.m.userData.aL.rotation.z = fl; ma.m.userData.aR.rotation.z = -fl; }
    // pendant qu'on lit sa bulle, on flotte à côté de l'ami au lieu de couler (sauf si on veut plonger)
    if (O.talk > 0 && (O.parle === n || O.parle === ma) && !pl.vehicle && O.dansEau && p.y > 13 && !O.game.input.down('ShiftLeft')) { p.y += (20.4 - p.y) * min(1, dt * 1.5); if (pl.vel.y < 0) pl.vel.y = 0; }
    if (!w) { if (Mo.ploufRetour && t > Mo.ploufRetour) { Mo.ploufRetour = 0; n.va(h.x, h.y, h.z); } return; }
    var pas = REG.REMORQUE * dt, nx = p.x + w.dx * pas, nz = p.z + w.dz * pas, W = O.W;
    if (pl.vehicle || w.reste <= 0 || W.solid(nx, 20.5, nz) || W.solid(nx, 21.4, nz) || !OC.eau(nx, 20.6, nz)) {
      Mo.tow = null; Mo.ploufRetour = t + 30;
      if (!pl.vehicle) n.dire(w.loin ? 'Ouf, je suis essoufflé ! Continue tout droit vers ' + w.cap + ' avec un bateau. Moi, je retourne au récif.' : 'Et voilà : ' + w.nom + ' est juste en dessous. Plonge avec Maj ! Moi, je retourne au récif.', 8);
      return;
    }
    p.x = nx; p.z = nz; p.y += (20.42 - p.y) * min(1, dt * 5); pl.vel.set(0, 0, 0); w.reste -= pas;
    n.va(p.x + w.dx * 1.8 + w.dz * .9, 19.6, p.z + w.dz * 1.8 - w.dx * .9); n.m.rotation.y = atan2(-w.dx, -w.dz);
    if (Math.random() < dt * 12 && O.game.effects.puff) { Mo.v3.set(p.x, OC.MER + .1, p.z); O.game.effects.puff(Mo.v3, { n: 1, color: 0xffffff, size: .35, grow: .9, life: .8, rise: .2, spread: .5, alpha: .7 }); }
  }

  // =====================================================================================
  //  12. LE MODULE
  // =====================================================================================
  Mo = OC.module({
    id: 'fonds',
    etat: function () { return { v: 1, tres: {}, souv: {}, cof: {}, obj: {}, g1: {}, vu: {}, fin: {}, perles: 0, vil: 0, dev: 0, plouf: 0, taxi: 0 }; },
    init: function (O) {
      K = O.K; P = OC.poi && OC.poi.fonds; if (!P || !P.recif) { P = null; return; }
      Mo.t = 0; Mo.tm = 0; Mo.td = 0; Mo.naissance = 0; Mo.mer = false; Mo.sous = false; Mo.vus = {}; Mo.piqT = 0; Mo.airT = 0; Mo.tow = null; Mo.ploufRetour = 0; Mo.devOn = false; Mo.v3 = new K.V3();
      Mo.racine = new K.Group(); O.racine.add(Mo.racine); corbeille = new K.Group();
      matLueur = new K.Basic({ vertexColors: true }); matMeduse = new K.Lambert({ vertexColors: true, transparent: true, opacity: .82 }); matBulle = new K.Basic({ color: 0xdff6ff, transparent: true, opacity: .5, depthWrite: false });
      geoBulle = new K.Sphere(.17, 8, 6); geoPerle = new K.Sphere(.2, 10, 8);
      // trois requins affamés rôdent au large, loin des plages et des lieux à visiter
      if (P.nids.length && !P.nids.large) { P.nids.large = 1; for (var rq = 0, ra = 0; ra < 40 && rq < 3; ra++) { var rr = 430 + (ra * 53) % 150, rt = ra * 2.4, rx = cos(rt) * rr, rz = sin(rt) * rr; if (OC.fond(rx, rz) > 10 || OC.fond(rx + 14, rz) > 11 || OC.fond(rx, rz + 14) > 11 || !enMer(rx, rz) || OC.LIEUX.some(function (l) { return hyp(l.x - rx, l.z - rz) < 95; })) continue; rq++; ra += 4; P.nids.push({ t: 'requin', x: rx, y: OC.MER - 5, z: rz, r: 18, large: true }); } }
      Mo.nids = P.nids.map(function (q, i) { var n = {}; for (var k in q) n[k] = q[k]; n.e = null; n.m = null; n.retour = 0; n.ph = i * 1.9; return n; });
      faireVie(O); faireRecif(O); faireAir(O); faireTresors(O); faireObjets(O); faireGrottes(O); faireVillage(O); faireAmis(O);
    },
    update: function (dt, O) {
      if (!P) return; var p = O.game.player.pos; Mo.t += dt; Mo.naissance -= dt;
      if ((Mo.tm -= dt) < 0) { Mo.tm = .25; var R = hyp(p.x, p.z); Mo.mer = !O.dansFosse && p.y < 60 && R > 255 && (enMer(p.x, p.z) || R < 335); }
      vie(dt, O);
      if ((Mo.td -= dt) < 0) { Mo.td = .6; if (Mo.sous) decor(O); monstres(O); lieux(O); }
      airs(O); tresors(O); perles(O); grottes(O); village(dt, O); amis(dt, O);
    },
    sync: function (O) {
      if (!P || !Mo.objs) return; var s = Mo.s;
      Mo.objs.forEach(function (o) { o.pris = !!(o.souv ? s.souv[o.cle] : s.obj[o.cle]); });
      var st = Mo.taxi[s.taxi % Mo.taxi.length]; if (st && !O.enFondu) Mo.mamie.va(st.x, 19.2, st.z);
    }
  });
  OC.fonds = Mo;
  /* ÉTAT DU CHANTIER (fonds marins)
     FAIT : récif, 3 épaves + 9 souvenirs + 6 coffres, 3 grottes (perles géantes, devinettes de Maître Octave, coffre de cristal),
            Clapotis-les-Bains (Anatole, 6 objets, la cloche), 14 trésors, vie ambiante, 5 sortes de monstres, sources de bulles,
            Plouf (remorque), Bernard (perles contre pièces, indices), Carapatte (taxi à 4 arrêts).
     RESTE (idées) : sons propres aux animaux, carte des trésors, plus de stations pour le taxi quand les autres lieux seront finis. */
})();
