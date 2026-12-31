/* MEGA CHOOPS - CHOOPS-SUR-MER : une vraie petite ville (décembre 2026)
   Sur la presqu'île du nord-ouest (lieu « ville », centre (-310, -265), on marche à y = 22).
   Les murs, sols, toits et rues sont de vrais blocs (chantier). Par-dessus, des maillages fusionnés par quartier
   ajoutent la peinture des façades, les tuiles, les stores, les balcons, les enseignes et le mobilier.
   Les repères : A = Grande Rue (z -280), B = boulevard de la Plage (z -338), C = rue du Parc (z -222),
   avenue de la Gare (x -266), rue de l'École (x -352). Le port est à l'ouest, la route du Grand Circuit au sud-est. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    VOIR: 330,              // distance où la ville peinte se voit
    DEDANS: 42,             // distance où l'intérieur des boutiques est dessiné
    HABITANTS: 10,          // nombre de promeneurs
    VOITURES: 3,            // voitures qui roulent toutes seules
    CROISSANTS: 95,         // secondes pour la livraison des croissants
    PRIX: { chocolat: 5, croissant: 4, glace: 5, ballon: 25, bouquet: 6, panier: 8, arcade: 5, cinema: 6 },
    GAINS: { lettres: 150, croissants: 200, chat: 200, enquete: 220, fin: 400 }
  };
  var S0 = 22;              // on marche à y = 22 dans la ville (le bloc du sol est à y = 21)
  OC.villeREG = REG;
  // le fond du petit port est creusé juste devant le quai
  OC.lieu({ id: 'villeport', nom: 'Le port de Choops-sur-Mer', x: -432, z: -294, fond: 15, plat: 26 });

  // =====================================================================================
  //  1. LE PLAN : tous les bâtiments. face = le côté de la porte (N, S, E, O). et = nombre d'étages (rez-de-chaussée compris).
  //     toit : plat, pente (faîte le long de la rue), pignon (triangle vers la rue), mansarde. dans = le commerce où l'on entre.
  // =====================================================================================
  var CREME = 0xf6dfb4, ROSE = 0xeaa394, BLEU = 0x9ccbe0, JAUNE = 0xf5c65c, SAUGE = 0xb7d39c, TERRE = 0xdc8154, BLANC = 0xf7f2e8, LILAS = 0xcdb6e2, MENTHE = 0x86c7b6, BRIQUE = 0xc4553f, BRIQUE2 = 0xd99a6c, CORAIL = 0xf08a72, CIEL = 0x7fb4dc;
  var TUILE = 0xc8553a, TUILE2 = 0xa8432f, ARDOISE = 0x4d5b70, ARDOISE2 = 0x5f5570, VERT = 0x3f7a5c, BOIS = 0x8a5c32, FONCE = 0x2f3444;
  var BATS = [];
  function bat(id, x0, z0, x1, z1, face, o) { o.id = id; o.x0 = x0; o.z0 = z0; o.x1 = x1; o.z1 = z1; o.face = face; o.et = o.et || 2; o.trim = o.trim || BLANC; o.mat = o.mat || 0; BATS.push(o); return o; }
  // --- la Grande Rue, côté nord (du port vers la gare) ---
  bat('cafeport', -388, -298, -379, -287, 'S', { et: 2, mur: CIEL, toit: 'pignon', tc: ARDOISE, nom: 'CAFÉ DU PORT', ec: 0x1f4f7a, store: [0x2f6fae, 0xffffff], dans: 'cafeport', vol: 0x2f5f8a });
  bat('voiles', -378, -298, -369, -287, 'S', { et: 3, mur: BLANC, toit: 'pente', tc: TUILE, nom: 'VOILES & CORDAGES', ec: 0x8a3a2a, vol: 0xc8553a, bal: 1 });
  bat('poste', -368, -298, -359, -287, 'S', { et: 3, mur: JAUNE, toit: 'mansarde', tc: ARDOISE, nom: 'LA POSTE', ec: 0x1c3f8a, tx: '#ffe04a', store: [0xffd23b, 0x1c3f8a], dans: 'poste', vol: 0x2a4a8a });
  bat('boulangerie', -345, -298, -336, -287, 'S', { et: 3, mur: CREME, toit: 'pente', tc: TUILE, nom: 'BOULANGERIE', ec: 0x7a4420, tx: '#ffe9b8', store: [0xe8953a, 0xfff2d8], dans: 'boulangerie', vol: 0x9a5a2a, bal: 1 });
  bat('fleuriste', -335, -298, -327, -287, 'S', { et: 2, mur: SAUGE, toit: 'pignon', tc: 0x7a4a5a, nom: 'AU BON BOUQUET', ec: 0x2f6a3a, tx: '#ffd0e4', store: [0xe05a8a, 0xffe4ee], dans: 'fleuriste', vol: 0xe07a9a });
  bat('cafe', -291, -298, -283, -287, 'S', { et: 3, mur: BRIQUE, mat: 1, toit: 'mansarde', tc: ARDOISE, nom: 'CHOOPS CAFÉ', ec: 0x4a2a1a, tx: '#ffe0a0', store: [0xc23a2a, 0xfff4e0], dans: 'cafe', vol: 0xf4e8d0, bal: 1 });
  bat('glacier', -282, -298, -273, -287, 'S', { et: 2, mur: 0xffc4d6, toit: 'pente', tc: 0x6fc2c0, nom: 'GLACES GIVRÉES', ec: 0xe85a94, store: [0x74d4d0, 0xffffff], dans: 'glacier', vol: 0x5ab8b4 });
  // --- la Grande Rue, côté sud ---
  bat('marin', -388, -273, -379, -262, 'N', { et: 2, mur: TERRE, toit: 'pente', tc: TUILE2, vol: 0x3a6a7a, maison: 1 });
  bat('pharmacie', -378, -273, -369, -262, 'N', { et: 3, mur: BLANC, toit: 'plat', nom: 'PHARMACIE', ec: 0x1f8a4a, store: [0x2fa85a, 0xffffff], vol: 0x4a9a6a });
  bat('chaussures', -368, -273, -359, -262, 'N', { et: 3, mur: LILAS, toit: 'pignon', tc: ARDOISE2, nom: 'CHAUSS-PATTES', ec: 0x5a3a8a, store: [0x7a5ab8, 0xf0e6ff], vol: 0x6a4a9a, bal: 1 });
  bat('jouets', -345, -273, -336, -262, 'N', { et: 2, mur: 0xffd23b, toit: 'pignon', tc: 0xd23b3b, nom: 'LE COFFRE À JOUETS', ec: 0xd23b3b, tx: '#fff27a', store: [0xd23b3b, 0xffe04a], dans: 'jouets', vol: 0x2f7ad0 });
  bat('banque', -335, -273, -327, -262, 'N', { et: 4, mur: 0xe4dccb, toit: 'mansarde', tc: ARDOISE, nom: 'BANQUE DES PIÈCES', ec: 0x2f3444, tx: '#ffd34d', vol: 0, bal: 1 });
  bat('librairie', -326, -273, -317, -262, 'N', { et: 3, mur: MENTHE, toit: 'pente', tc: TUILE2, nom: 'LIBRAIRIE', ec: 0x1f5a50, tx: '#ffe9b8', store: [0x2a7a6a, 0xe8f6ee], dans: 'librairie', vol: 0x2a6a5e });
  bat('coiffeur', -316, -273, -308, -262, 'N', { et: 2, mur: CORAIL, toit: 'plat', nom: "COUPE TIF'", ec: 0x2f3444, tx: '#ff9ad5', store: [0x2f3444, 0xff9ad5], dans: 'coiffeur', vol: 0xf7f2e8 });
  bat('bijoux', -304, -273, -296, -262, 'N', { et: 2, mur: BLEU, toit: 'plat', nom: 'BIJOUX BRILLANTS', ec: 0x24406a, tx: '#bff0ff', store: [0x3a6ab0, 0xdff0ff], vol: 0x3a5a8a });
  bat('epicerie', -295, -273, -286, -262, 'N', { et: 3, mur: BRIQUE2, mat: 1, toit: 'pente', tc: TUILE, nom: 'ÉPICERIE', ec: 0x2f7a3a, tx: '#fff4c8', store: [0x3a9a4a, 0xfff4c8], dans: 'epicerie', vol: 0x3f7a4a });
  bat('arcade', -285, -273, -273, -262, 'N', { et: 2, mur: 0x4a3a7a, trim: 0x7cf0ff, toit: 'plat', nom: 'ARCADE PIXEL', ec: 0x1a1236, tx: '#7cf0ff', store: [0xff4fd8, 0x2a1a5a], dans: 'arcade', vol: 0, neon: 1 });
  // --- la place ---
  bat('mairie', -322, -330, -296, -317, 'S', { et: 3, mur: 0xf4ead2, toit: 'mansarde', tc: ARDOISE, dans: 'mairie', vol: 0, mairie: 1 });
  bat('hotelplace', -338, -316, -327, -299, 'E', { et: 4, mur: ROSE, toit: 'mansarde', tc: ARDOISE2, nom: 'HÔTEL DE LA PLACE', ec: 0x7a2a3a, tx: '#ffe0a0', store: [0x9a2a3a, 0xffe9d0], vol: 0xf7f2e8, bal: 1 });
  bat('restaurant', -291, -316, -280, -299, 'O', { et: 3, mur: SAUGE, toit: 'pente', tc: TUILE, nom: 'CHEZ TONTON FRITE', ec: 0xb8321f, tx: '#ffe04a', store: [0xd23b3b, 0xffffff], vol: 0x4a7a4a, bal: 1 });
  // --- le boulevard de la Plage ---
  bat('hotelmer', -372, -331, -359, -319, 'N', { et: 6, mur: BLANC, trim: 0x7cc4d8, toit: 'plat', nom: 'GRAND HÔTEL DE LA MER', ec: 0x1f6a8a, bal: 2, vol: 0, cotes: 1, moderne: 1 });
  bat('immeuble1', -345, -331, -327, -319, 'N', { et: 5, mur: 0xf2b98a, toit: 'mansarde', tc: ARDOISE, bal: 2, vol: 0xf7f2e8, cotes: 1, nom: 'RÉSIDENCE BELLE VUE', ec: 0x8a4a2a });
  bat('immeuble2', -291, -331, -273, -319, 'N', { et: 4, mur: BLEU, toit: 'plat', bal: 2, vol: 0, cotes: 1, moderne: 1, nom: 'SURF & CERFS-VOLANTS', ec: 0xe8953a, store: [0xe8953a, 0xffffff] });
  // --- la ruelle des Chats ---
  bat('peintre', -316, -261, -308, -251, 'E', { et: 1, mur: 0xe8b04a, toit: 'plat', nom: 'ATELIER', ec: 0x8a4a9a, vol: 0x8a4a9a });
  bat('brocante', -304, -261, -296, -251, 'O', { et: 2, mur: 0x8fb0a0, toit: 'pente', tc: 0x7a4a3a, nom: 'BROCANTE', ec: 0x5a4030, vol: 0x5a4030 });
  // --- la rue de l'École, côté ouest ---
  bat('ville1', -370, -316, -359, -302, 'E', { et: 3, mur: 0xf0cf8a, toit: 'pente', tc: TUILE2, vol: 0x4a7a8a, maison: 1, bal: 1 });
  bat('ville2', -370, -259, -359, -248, 'E', { et: 3, mur: BRIQUE, mat: 1, toit: 'pignon', tc: ARDOISE, vol: 0xf7f2e8, maison: 1 });
  bat('ville3', -370, -247, -359, -236, 'E', { et: 2, mur: MENTHE, toit: 'pente', tc: TUILE, vol: 0xf7f2e8, maison: 1, bal: 1 });
  bat('ecole', -300, -241, -274, -229, 'S', { et: 2, mur: BRIQUE2, mat: 1, toit: 'pente', tc: TUILE, nom: 'ÉCOLE DES PETITS CHOOPS', ec: 0x2f5a8a, dans: 'ecole', vol: 0, cotes: 1 });
  // --- l'avenue de la Gare ---
  bat('immeuble3', -259, -314, -246, -302, 'O', { et: 4, mur: 0xe8d0c0, toit: 'mansarde', tc: 0x5a6a5a, bal: 1, vol: 0x7a4a4a, cotes: 1, maison: 1 });
  bat('cinema', -259, -292, -241, -268, 'O', { et: 3, mur: 0xa8283a, trim: 0xffd34d, toit: 'plat', nom: 'CINÉMA LE GRAND BLEU', ec: 0x1a1030, tx: '#ffd34d', dans: 'cinema', vol: 0, neon: 1, sansfen: 1 });
  bat('garage', -259, -264, -245, -250, 'O', { et: 2, mur: 0xd8dde4, trim: 0xe85a2a, toit: 'plat', nom: 'GARAGE BOULON', ec: 0xe85a2a, dans: 'garage', vol: 0, large: 5 });
  // --- le quartier des maisons, au sud de la rue du Parc ---
  bat('maison1', -343, -210, -334, -201, 'N', { et: 2, mur: ROSE, toit: 'pignon', tc: TUILE, vol: 0xf7f2e8, maison: 1, cotes: 1 });
  bat('maison2', -328, -209, -318, -201, 'N', { et: 1, mur: BLANC, toit: 'pente', tc: 0x3f7a8a, vol: 0x3f7a8a, maison: 1, cotes: 1 });
  bat('maison3', -312, -210, -303, -201, 'N', { et: 2, mur: JAUNE, toit: 'pente', tc: TUILE2, vol: 0x7a4a2a, maison: 1, cotes: 1 });
  bat('maison4', -297, -209, -288, -200, 'N', { et: 2, mur: SAUGE, toit: 'pignon', tc: ARDOISE, vol: 0xf7f2e8, maison: 1, cotes: 1 });
  bat('maison5', -282, -210, -273, -201, 'N', { et: 1, mur: LILAS, toit: 'pignon', tc: 0x8a4a6a, vol: 0x6a4a9a, maison: 1, cotes: 1 });
  // --- le quartier du Phare (31.12) : la rue x = -352 continue vers le sud, sur un nouveau morceau de presqu'île ---
  OC.lieu({ id: 'phareville', nom: 'Le quartier du Phare', x: -354, z: -165, terre: { r: 58, h: 22 } });
  bat('musee', -371, -213, -359, -198, 'E', { et: 2, mur: 0xf4ead2, toit: 'plat', nom: 'MUSÉE DES TRÉSORS', ec: 0x7a2a3a, tx: '#ffe0a0', vol: 0, cotes: 1 });
  bat('pizzeria', -370, -196, -359, -187, 'E', { et: 3, mur: CORAIL, toit: 'pente', tc: TUILE, nom: 'PIZZA VOLANTE', ec: 0x2f7a3a, tx: '#fff4c8', store: [0x3a9a4a, 0xffffff], vol: 0x3f7a4a, bal: 1 });
  bat('musique', -370, -186, -359, -177, 'E', { et: 3, mur: LILAS, toit: 'mansarde', tc: ARDOISE2, nom: 'DO RÉ CHOOPS', ec: 0x5a3a8a, tx: '#ffd0f4', store: [0x7a5ab8, 0xffe04a], vol: 0x6a4a9a });
  bat('immeuble4', -371, -174, -359, -159, 'E', { et: 6, mur: 0xdfe8ea, trim: 0x5ab8d8, toit: 'plat', nom: 'RÉSIDENCE DES MOUETTES', ec: 0x1f6a8a, bal: 2, vol: 0, cotes: 1, moderne: 1 });
  bat('animalerie', -370, -156, -359, -147, 'E', { et: 2, mur: MENTHE, toit: 'pignon', tc: TUILE2, nom: 'POILS ET PLUMES', ec: 0x1f5a50, tx: '#ffe9b8', store: [0x2a7a6a, 0xfff2d8], vol: 0x2a6a5e });
  bat('maison6', -369, -144, -360, -135, 'E', { et: 2, mur: JAUNE, toit: 'pente', tc: TUILE, vol: 0xf7f2e8, maison: 1, cotes: 1 });
  bat('bonbons', -345, -192, -334, -183, 'O', { et: 2, mur: 0xffb8d8, toit: 'pignon', tc: 0x7ad4c0, nom: 'BONBONS BOUM', ec: 0xd23b8a, tx: '#fff27a', store: [0xff6ab0, 0xffffff], vol: 0x5ab8b4 });
  bat('costumes', -345, -182, -334, -173, 'O', { et: 3, mur: SAUGE, toit: 'pente', tc: ARDOISE, nom: 'MILLE COSTUMES', ec: 0x2f3444, tx: '#ffd34d', store: [0x2f3444, 0xffd34d], vol: 0x4a7a4a, bal: 1 });
  bat('tourchoops', -345, -170, -332, -157, 'O', { et: 9, mur: BLEU, trim: 0xffffff, toit: 'plat', nom: 'TOUR CHOOPS', ec: 0x24406a, tx: '#bff0ff', bal: 0, vol: 0, cotes: 1, moderne: 1 });
  bat('pompiers', -345, -154, -331, -142, 'O', { et: 2, mur: 0xc83a2a, trim: 0xffffff, toit: 'plat', nom: 'POMPIERS', ec: 0x7a1a12, tx: '#ffffff', vol: 0, large: 5 });
  bat('maison7', -344, -139, -335, -130, 'O', { et: 2, mur: ROSE, toit: 'pignon', tc: ARDOISE, vol: 0xf7f2e8, maison: 1, cotes: 1 });
  // --- le commissariat (commissariat.js), à l'entrée de la ville, sur l'avenue de la Gare ---
  bat('commissariat', -259, -227, -244, -207, 'O', { et: 3, mur: 0xe8eef6, trim: 0x2a5ab8, toit: 'plat', nom: 'COMMISSARIAT', ec: 0x1c3f8a, tx: '#ffffff', store: [0x2a5ab8, 0xffffff], vol: 0, cotes: 1, dans: 'police' });
  // --- et depuis le 31.12, on entre PARTOUT : ce qu'il y a dedans (dans) et dans les étages (haut) ---
  var DANS = { voiles: 'voiles', marin: 'logis', pharmacie: 'pharmacie', chaussures: 'chaussures', banque: 'banque', bijoux: 'bijoux', hotelplace: 'hotel', restaurant: 'resto', hotelmer: 'hotel', immeuble1: 'hall', immeuble2: 'surf', peintre: 'peintre', brocante: 'brocante', ville1: 'logis', ville2: 'logis', ville3: 'logis', immeuble3: 'logis', maison1: 'logis', maison2: 'logis', maison3: 'logis', maison4: 'logis', maison5: 'logis',
    musee: 'musee', pizzeria: 'resto', musique: 'musique', immeuble4: 'hall', animalerie: 'animaux', maison6: 'logis', bonbons: 'bonbons', costumes: 'costumes', tourchoops: 'hall', pompiers: 'pompiers', maison7: 'logis' };
  var HAUT = { banque: 'bureau', mairie: 'bureau', ecole: 'classe', tourchoops: 'bureau', musee: 'musee', garage: 'stock', cinema: 'stock', epicerie: 'stock', brocante: 'stock', librairie: 'stock', poste: 'bureau', arcade: 'jeux', jouets: 'jeux', pompiers: 'dortoir', commissariat: 'police', immeuble2: 'jeux' };
  BATS.forEach(function (b) { b.neuf = !b.dans; b.dans = b.dans || DANS[b.id] || 'logis'; b.haut = HAUT[b.id] || 'chambre'; });
  var PAR = {}; BATS.forEach(function (b) { PAR[b.id] = b; });

  // ---------- le repère d'une façade : u = de gauche à droite (vu de la rue), k = vers l'intérieur (k < 0 = la rue) ----------
  function repere(b) {
    var f = b.face; b.W = f === 'N' || f === 'S' ? b.x1 - b.x0 + 1 : b.z1 - b.z0 + 1; b.D = f === 'N' || f === 'S' ? b.z1 - b.z0 + 1 : b.x1 - b.x0 + 1;
    if (f === 'S') { b.ox = b.x0; b.oz = b.z1 + 1; b.ux = 1; b.uz = 0; b.kx = 0; b.kz = -1; } else if (f === 'N') { b.ox = b.x1 + 1; b.oz = b.z0; b.ux = -1; b.uz = 0; b.kx = 0; b.kz = 1; }
    else if (f === 'E') { b.ox = b.x1 + 1; b.oz = b.z1 + 1; b.ux = 0; b.uz = -1; b.kx = -1; b.kz = 0; } else { b.ox = b.x0; b.oz = b.z0; b.ux = 0; b.uz = 1; b.kx = 1; b.kz = 0; }
    b.base = S0 + 4 + (b.et - 1) * 4;   // hauteur du dernier plancher (le toit commence à base + 1)
    // la porte : 2 de large (ou plus), un peu décalée d'une maison à l'autre
    var l = b.large || (b.maison ? 1 : 2); b.pl = l; b.pu = b.mairie || b.id === 'ecole' || b.id === 'cinema' ? bas((b.W - l) / 2) : b.maison ? bas(b.W / 2) : (b.x0 + b.z0) % 2 ? 2 : b.W - 2 - l;
    if (b.id === 'garage' || b.id === 'pompiers') b.pu = 4; if (b.id === 'commissariat') b.pu = 9; b.lu = b.pu < b.W / 2 && !(b.maison && b.W < 9) ? b.W - 2 : 1;   // lu : la colonne de l'ascenseur, à côté de la porte
    // les colonnes de fenêtres des étages
    var n = bas((b.W - 1) / 3), st = bas((b.W - (n * 3 - 2)) / 2), c = []; if (b.moderne) { n = bas((b.W - 1) / 4); st = bas((b.W - (n * 4 - 2)) / 2); for (var i = 0; i < n; i++) c.push(st + i * 4); } else for (i = 0; i < n; i++) c.push(st + i * 3); b.cols = c; b.lf = b.moderne ? 2 : 1;
    return b;
  }
  function pt(b, u, k) { return { x: b.ox + u * b.ux + k * b.kx, z: b.oz + u * b.uz + k * b.kz }; }
  function cel(b, u, k) { var x = b.ox + (u + .5) * b.ux + (k + .5) * b.kx, z = b.oz + (u + .5) * b.uz + (k + .5) * b.kz; return [bas(x), bas(z)]; }
  function cap(b) { return Math.atan2(b.kx, b.kz); }                      // le yaw de quelqu'un qui regarde vers la rue
  BATS.forEach(repere);
  // les murs de côté qui donnent sur le vide (pas de voisin collé) ont droit à des fenêtres : cg = à gauche, cd = à droite
  function libre(b, u) { for (var k = 1; k < b.D; k += 3) { var c = cel(b, u, k); for (var i = 0; i < BATS.length; i++) { var o = BATS[i]; if (o !== b && c[0] >= o.x0 && c[0] <= o.x1 && c[1] >= o.z0 && c[1] <= o.z1) return false; } } return true; }
  BATS.forEach(function (b) { b.cg = !b.sansfen && libre(b, -1); b.cd = !b.sansfen && libre(b, b.W); });
  // hauteur du toit au-dessus du dernier plancher (continue), pour les blocs et pour les tuiles
  function pente(b) { return b.toit === 'pignon' ? (b.W > 10 ? .8 : 1) : b.D > 14 ? .5 : b.maison && b.cotes ? .9 : .6; }
  function hToit(b, u, k) { var p = pente(b); if (b.toit === 'pente') return min(k, b.D - k) * p; if (b.toit === 'pignon') return min(u, b.W - u) * p; if (b.toit === 'mansarde') return min(3, min(k, b.D - k) * 2.4); return 0; }

  // les arbres, les lampadaires, les voitures garées : des listes, utilisées par les blocs ET par les maillages
  var ARBRES = [], LAMPES = [], GAREES = [];
  (function () {
    var i, x, z;
    for (x = -388; x <= -274; x += 12) { if (abs(x + 352) < 7) continue; if (!(x > -327 && x < -291)) ARBRES.push([x, -284]); ARBRES.push([x + 1, -276]); }
    for (x = -394; x <= -268; x += 12) { if (abs(x + 352) < 7) continue; LAMPES.push([x + .5, -283.6, 1], [x + 1.5, -275.4, -1]); }
    for (x = -366; x <= -275; x += 13) { if (abs(x + 352) < 7) continue; LAMPES.push([x + .5, -333.5, -1]); LAMPES.push([x + 6.5, -342.5, 1]); ARBRES.push([x + 6, -334]); }
    for (z = -326; z <= -232; z += 14) { if (abs(z + 280) < 8) continue; LAMPES.push([-347.5, z + .5, 2], [-262, z + .5, 3]); if (abs(z + 287) > 6) ARBRES.push([-358 + 2, z + 7], [-270, z + 7]); }
    for (x = -344; x <= -276; x += 14) { LAMPES.push([x + .5, -225.5, 1], [x + 7.5, -217.5, -1]); ARBRES.push([x + 5, -218]); }
    [[-324, -289], [-294, -289], [-324, -304], [-294, -304]].forEach(function (q) { LAMPES.push([q[0] + .5, q[1] + .5, 4]); });
    [[-408.5, -314], [-408.5, -300], [-408.5, -286], [-408.5, -272], [-434, -319.5], [-434, -269.5]].forEach(function (q) { LAMPES.push([q[0], q[1], 4]); });
    [[-343, -258], [-321, -258], [-343, -232], [-314, -232], [-328, -245], [-306.5, -262], [-306.5, -246]].forEach(function (q) { LAMPES.push([q[0], q[1], 4]); });
    // voitures garées : x, z, angle, couleur, genre
    [[-331, -276.6, 3, 0xd23b3b], [-300, -276.6, 3, 0x2f7ad0], [-278, -282.4, 1, 0xffc23b], [-383, -276.6, 3, 0x3f9a5a], [-341, -334.6, 3, 0xf4f4f4], [-316, -334.6, 3, 0x7a4ab8], [-286, -334.6, 3, 0x2ab0b0],
      [-262.6, -300, 0, 0x30343c], [-262.6, -323, 0, 0xe8752a], [-354.4, -310, 2, 0x5aa0e0], [-354.4, -242, 2, 0xd8d8dc], [-333, -218.6, 3, 0x9a3a2a], [-304, -218.6, 3, 0x3a4a8a], [-291, -218.6, 3, 0xf0a0b8]].forEach(function (c) { GAREES.push({ x: c[0], z: c[1], a: c[2] * PI / 2, c: c[3], g: GAREES.length % 3 }); });
  })();
  function surRue(x, z) { return z >= -283 && z <= -277 && x >= -397 && x <= -263 || z >= -341 && z <= -335 && x >= -376 && x <= -263 || z >= -225 && z <= -219 && x >= -355 && x <= -263 || x >= -269 && x <= -263 && z >= -341 && z <= -196 || x >= -355 && x <= -349 && z >= -341 && z <= -128; }

  // =====================================================================================
  //  2. LE CHANTIER : les vrais blocs
  // =====================================================================================
  OC.chantier(function (C) {
    var t0 = Date.now(), v = C.v, W = C.W, x, z, y, i, set = C.set, get = C.get, rnd = C.hasard(2412);
    C.poser(-412, -350, -240, -186); C.poser(-415, -225, -295, -105);
    // un sol : le bloc du dessus, et rien au-dessus (herbes, cactus et bosses enlevés)
    function sol(x0, z0, x1, z1, id, haut) { for (var a = x0; a <= x1; a++) for (var c = z0; c <= z1; c++) { set(a, 21, c, typeof id === 'function' ? id(a, c) : id); if (!get(a, 20, c)) set(a, 20, c, v.DIRT); if (haut !== 0) for (var h = 22; h <= 31; h++) if (get(a, h, c)) set(a, h, c, 0); } }
    // --- le terrain de la ville : de l'herbe bien plate partout où l'on construit ---
    sol(-392, -334, -238, -262, v.GRASS); sol(-374, -261, -240, -198, v.GRASS); sol(-346, -198, -262, -192, v.GRASS);
    sol(-376, -216, -328, -128, v.GRASS); sol(-260, -229, -240, -197, v.GRASS); sol(-259, -205, -246, -198, v.GRAVEL);   // le commissariat et son parking
    // --- les trottoirs, puis les rues ---
    var T = v.CONCRETE, R = v.ROAD;
    sol(-391, -286, -260, -274, T); sol(-376, -334, -260, -332, T); sol(-358, -334, -346, -216, T); sol(-272, -345, -260, -196, T); sol(-358, -228, -260, -216, T); sol(-358, -216, -346, -126, T);
    sol(-376, -349, -266, -342, function (a, c) { return c >= -345 ? T : v.PLANKS; });      // la promenade du front de mer
    sol(-397, -283, -263, -277, R); sol(-376, -341, -263, -335, R); sol(-355, -225, -263, -219, R); sol(-269, -341, -263, -196, R); sol(-355, -341, -349, -128, R);
    for (x = -396; x <= -271; x++) if (abs(x + 352) > 5) set(x, 21, -280, v.LINEX);
    for (x = -375; x <= -271; x++) if (abs(x + 352) > 5) set(x, 21, -338, v.LINEX);
    for (x = -346; x <= -271; x++) set(x, 21, -222, v.LINEX);
    [[-332, -286], [-274, -228], [-216, -200]].forEach(function (s) { for (z = s[0]; z <= s[1]; z++) set(-266, 21, z, v.LINE); });
    [[-332, -286], [-274, -228], [-216, -132]].forEach(function (s) { for (z = s[0]; z <= s[1]; z++) set(-352, 21, z, v.LINE); });
    // les passages piétons : des bandes blanches
    function pietonsX(x0, zc) { for (var a = zc - 3; a <= zc + 3; a++) for (var q = 0; q < 3; q++) set(x0 + q, 21, a, (a - zc + 4) % 2 ? v.MARBLE : R); }
    function pietonsZ(xc, z0) { for (var a = xc - 3; a <= xc + 3; a++) for (var q = 0; q < 3; q++) set(a, 21, z0 + q, (a - xc + 4) % 2 ? v.MARBLE : R); }
    pietonsX(-361, -280); pietonsX(-345, -280); pietonsX(-325, -280); pietonsX(-295, -280); pietonsX(-275, -280);
    pietonsX(-345, -338); pietonsX(-310, -338); pietonsX(-307, -222); pietonsX(-275, -222);
    pietonsZ(-266, -288); pietonsZ(-266, -273); pietonsZ(-352, -288); pietonsZ(-352, -273); pietonsZ(-352, -230); pietonsZ(-352, -216); pietonsZ(-352, -176); pietonsZ(-266, -230);

    // --- la place : grand damier clair, fontaine, kiosque, grand sapin ---
    sol(-326, -316, -292, -284, function (a, c) { var d = hyp(a + 309, c + 300); return d < 8.6 && d > 7.4 ? v.GRAVEL : a === -326 || a === -292 || c === -316 ? v.GRAVEL : (bas((a + 400) / 3) + bas((c + 400) / 3)) % 2 ? v.MARBLE : T; });
    for (x = -314; x <= -304; x++) for (z = -305; z <= -295; z++) { var d = hyp(x + 309, z + 300); if (d < 5.4) { if (d > 4.3) set(x, 22, z, v.MARBLE); else { set(x, 21, z, v.ICEBRICK); set(x, 22, z, v.WATER); } } }
    set(-309, 22, -300, v.MARBLE); set(-309, 23, -300, v.MARBLE); set(-309, 24, -300, v.GOLDLAMP);
    for (x = -323; x <= -316; x++) for (z = -314; z <= -307; z++) if (hyp(x + 319.5, z + 310.5) < 3.9) set(x, 22, z, v.PLANKS);     // l'estrade du kiosque
    // le grand sapin décoré
    for (y = 22; y < 25; y++) set(-299, y, -310, v.WOOD);
    for (y = 25; y <= 37; y++) { var rs = (38 - y) * .3 + ((y - 25) % 3 === 0 ? .8 : 0); for (x = -5; x <= 5; x++) for (z = -5; z <= 5; z++) { d = hyp(x, z); if (d <= rs + .2) set(-299 + x, y, -310 + z, d > rs - .75 && (x * 3 + z * 5 + y * 2 + 60) % 7 === 0 ? v.GOLDLAMP : v.JLEAVES); } }
    set(-299, 38, -310, v.GOLDLAMP);

    // --- les bâtiments ---
    BATS.forEach(function (b) {
      var u, k, h, q, M = v.MARBLE, B = b.base, plan = b.dans === 'cinema' ? v.CARPET : b.dans ? (b.et % 2 || b.maison ? v.PLANKS : v.MARBLE) : v.PLANKS;
      function p(u1, y1, k1, id) { var c = cel(b, u1, k1); set(c[0], y1, c[1], id); }
      b.p = p;
      for (u = 0; u < b.W; u++) for (k = 0; k < b.D; k++) {
        var bord = u === 0 || k === 0 || u === b.W - 1 || k === b.D - 1; q = cel(b, u, k);
        set(q[0], 21, q[1], plan);
        for (h = 22; h < B; h++) { if (bord) set(q[0], h, q[1], M); else if (h === 26) set(q[0], h, q[1], b.dans ? M : v.PLANKS); }
        set(q[0], B, q[1], b.toit === 'plat' ? T : v.PLANKS);
      }
      // la vitrine du rez-de-chaussée, ou des fenêtres de maison
      if (b.maison) { b.cols.forEach(function (c) { if (abs(c - b.pu) < 2) return; for (h = 23; h <= 24; h++) p(c, h, 0, v.WINDOW); }); }
      else if (b.mairie) { for (u = 2; u < b.W - 2; u += 3) if (abs(u - b.pu) > 2) for (h = 23; h <= 25; h++) p(u, h, 0, v.WINDOW); }
      else for (u = 1; u < b.W - 1; u++) { if (u >= b.pu - (b.dans ? 1 : 0) && u <= b.pu + b.pl - (b.dans ? 0 : 1)) continue; for (h = 23; h <= 24; h++) p(u, h, 0, v.WINDOW); }
      // la porte : ouverte seulement si l'on peut entrer
      if (b.dans) for (u = b.pu; u < b.pu + b.pl; u++) for (h = 22; h <= 24; h++) p(u, h, 0, 0);
      // les étages : fenêtres de 2 de haut, devant et derrière
      if (b.mairie || b.cotes) b.cols.forEach(function (c) { for (var l = 0; l < b.lf; l++) for (h = 23; h <= 24; h++) p(c + l, h, b.D - 1, v.WINDOW); });
      if (!b.sansfen) for (var e = 1; e < b.et; e++) { var fy = S0 + 5 + (e - 1) * 4; b.cols.forEach(function (c) { for (var l = 0; l < b.lf; l++) for (h = fy; h <= fy + 1; h++) { p(c + l, h, 0, v.WINDOW); p(c + l, h, b.D - 1, v.WINDOW); } }); for (k = 2; k < b.D - 2; k += 4) for (h = fy; h <= fy + 1; h++) { if (b.cg) p(0, h, k + 1, v.WINDOW); if (b.cd) p(b.W - 1, h, k + 1, v.WINDOW); } }
      // le toit, en escalier de blocs sous les tuiles
      if (b.toit !== 'plat') for (u = 0; u < b.W; u++) for (k = 0; k < b.D; k++) {
        var nb = bas(min(hToit(b, u, k), hToit(b, u + 1, k), hToit(b, u, k + 1), hToit(b, u + 1, k + 1)) + .001), cote = b.toit === 'pignon' ? k === 0 || k === b.D - 1 : u === 0 || u === b.W - 1;
        for (h = cote || b.toit === 'mansarde' && nb === 3 && min(u, b.W - 1 - u) === 0 ? 1 : max(1, nb); h <= nb; h++) p(u, B + h, k, cote ? M : v.PLANKS);
      }
      // les planchers des étages, avec une lampe au milieu
      for (var ee = 2; ee < b.et; ee++) for (u = 1; u < b.W - 1; u++) for (k = 1; k < b.D - 1; k++) p(u, 26 + 4 * (ee - 1), k, u % 5 === 3 && k % 5 === 3 ? v.LAMP : v.PLANKS);
      if (b.et > 1) for (u = 3; u < b.W - 1; u += 5) for (k = 3; k < b.D - 1; k += 5) p(u, b.base, k, v.LAMP);
      // les lampes du plafond
      if (b.dans) for (u = 2; u < b.W - 1; u += 4) for (k = 3; k < b.D - 1; k += 4) p(u, 26, k, v.LAMP);
      meubler(b, p, v);
    });
    // la tour de l'horloge de la mairie
    var m = PAR.mairie, uc = bas(m.W / 2); for (y = m.base; y <= m.base + 9; y++) for (i = -2; i <= 2; i++) for (var j = 0; j <= 4; j++) if (abs(i) === 2 || j === 0 || j === 4 || y === m.base + 9) m.p(uc + i, y, j, v.MARBLE);
    // --- la ruelle des Chats, et le chemin des toits (pour retrouver le chat du maire) ---
    sol(-307, -273, -305, -229, function (a, c) { return a === -306 ? v.GRAVEL : v.STONE; });
    for (i = 0; i < 5; i++) for (y = 22; y <= 22 + i; y++) set(-317, y, -252 - i, v.PLANKS);
    for (i = 0; i < 4; i++) for (y = 27; y <= 27 + i; y++) set(-315 + i, y, -261, v.PLANKS);
    for (x = -307; x <= -305; x++) { set(x, 30, -268, v.PLANKS); set(x, 30, -267, v.PLANKS); }

    // --- le parc : allées, étang, buissons ---
    function allee(a, c) { return (a + c) % 9 === 0 ? v.SAND : v.GRAVEL; }
    sol(-333, -261, -331, -229, allee); sol(-345, -246, -308, -244, allee);
    for (x = -345; x <= -334; x++) for (z = -260; z <= -248; z++) { d = hyp((x + 340) / 1.15, z + 254) + C.bruit(x * .3, z * .3) * .8; if (d < 4.6) { set(x, 21, z, v.WATER); set(x, 20, z, d < 3 ? v.WATER : v.SAND); if (d < 3) set(x, 19, z, v.SAND); } else if (d < 5.8) set(x, 21, z, v.SAND); }
    for (x = -345; x <= -309; x++) if (x < -334 || x > -330) { if (x % 2) set(x, 22, -229, v.LEAVES); else set(x, 22, -229, v.JLEAVES); }
    // la cour de l'école
    sol(-303, -250, -274, -242, function (a, c) { return a > -303 && a < -274 && c < -242 ? T : v.GRASS; });
    [[-298, -248], [-297, -248], [-296, -249], [-296, -247], [-295, -248], [-294, -248], [-293, -249], [-293, -247]].forEach(function (q, n) { set(q[0], 21, q[1], n % 2 ? v.CARPET : v.MARBLE); });
    // --- les jardins des maisons : une allée, une haie, des fleurs ---
    ['maison1', 'maison2', 'maison3', 'maison4', 'maison5'].forEach(function (id, n) {
      var b = PAR[id], q = cel(b, b.pu, 0); for (z = -215; z < b.z0; z++) set(q[0], 21, z, v.GRAVEL);
      for (x = b.x0 - 2; x <= b.x1 + 3; x++) for (z = -215; z <= -196; z++) { var lim = x === b.x0 - 2 || z === -215 || z === -196 || x === b.x1 + 3 && n === 4; if (lim && !(z === -215 && abs(x - q[0]) < 2)) set(x, 22, z, n % 2 ? v.JLEAVES : v.LEAVES); else if (z < b.z0 - 0 && abs(x - q[0]) > 1 && !lim && rnd() < .3) set(x, 22, z, [v.FLOWER_R, v.FLOWER_Y, v.FLOWER_B, v.TUFT][bas(rnd() * 4)]); }
    });
    // --- le quartier du Phare : les allées des portes et le phare rouge et blanc, au bout de la rue ---
    ['musee', 'pizzeria', 'musique', 'immeuble4', 'animalerie', 'maison6', 'bonbons', 'costumes', 'tourchoops', 'pompiers', 'maison7'].forEach(function (id) { var b = PAR[id]; for (var u = b.pu; u < b.pu + b.pl; u++) for (var k = -1; k > -15; k--) { var q = cel(b, u, k); if (q[0] >= -358 && q[0] <= -346) break; set(q[0], 21, q[1], v.GRAVEL); } });
    for (y = 21; y <= 46; y++) { var rp = 4.2 - (y - 21) * .05; for (x = -5; x <= 5; x++) for (z = -5; z <= 5; z++) { d = hyp(x, z); if (d > rp + .3) continue; var mur = d > rp - .8; set(-352 + x, y, -118 + z, y === 21 ? v.PLANKS : y === 46 ? v.PLANKS : mur ? (bas((y - 22) / 4) % 2 ? v.CARPET : v.MARBLE) : 0); } }
    for (y = 22; y <= 24; y++) for (x = -353; x <= -352; x++) for (z = -123; z <= -121; z++) set(x, y, z, 0);
    for (x = -6; x <= 6; x++) for (z = -6; z <= 6; z++) { d = hyp(x, z); if (d < 5.6 && d > 2.6) set(-352 + x, 46, -118 + z, v.PLANKS); if (d < 5.7 && d > 4.9) set(-352 + x, 47, -118 + z, v.IRON); if (d < 2.2) { set(-352 + x, 51, -118 + z, v.ROOF); if (d < 1.2) set(-352 + x, 52, -118 + z, v.ROOF); } if (d > 1.9 && d < 2.9 && (abs(x) === 2 && abs(z) === 2 || false)) for (y = 47; y <= 50; y++) set(-352 + x, y, -118 + z, v.IRON); }
    for (y = 47; y <= 49; y++) set(-352, y, -118, v.GOLDLAMP);
    sol(-354, -127, -350, -123, v.GRAVEL, 0);
    // --- la gare des bus : un grand quai couvert ---
    sol(-259, -247, -242, -230, function (a, c) { return c === -247 || c === -230 || a === -242 ? T : (c + 247) % 6 < 3 && a > -257 ? v.CONCRETE : R; });
    // --- le port : quai, jetées, pontons, halle aux poissons ---
    var qx = function (a, c) { return a <= -410 ? v.MARBLE : (a + c) % 6 === 0 ? v.GRAVEL : v.STONE; };
    for (x = -412; x <= -392; x++) for (z = -318; z <= -270; z++) { var f = C.fond(x, z); if (z > -276 && f > 22 && x < -404) continue; for (y = min(f, 20); y <= 20; y++) if (!get(x, y, z)) set(x, y, z, v.STONE); set(x, 21, z, x >= -397 && z >= -283 && z <= -277 ? R : qx(x, z)); for (y = 22; y <= 31; y++) if (get(x, y, z)) set(x, y, z, 0); }
    function jetee(x0, z0, x1, z1) { for (var a = x0; a <= x1; a++) for (var c = z0; c <= z1; c++) for (var h = max(1, C.fond(a, c)); h <= 21; h++) set(a, h, c, h === 21 ? T : h > 18 && (a + c) % 3 === 0 ? v.GRAVEL : v.STONE); }
    jetee(-444, -321, -410, -318); jetee(-444, -271, -412, -268); jetee(-444, -317, -441, -302); jetee(-444, -286, -441, -272);
    function ponton(x0, x1, zc) { for (var a = x0; a <= x1; a++) { set(a, 21, zc, v.PLANKS); set(a, 21, zc + 1, v.PLANKS); if ((a - x0) % 6 === 0) for (var h = C.fond(a, zc); h < 21; h++) set(a, h, zc, v.WOOD); } }
    ponton(-429, -413, -309); ponton(-431, -413, -297); ponton(-427, -413, -285);
    // la halle : 8 piliers, un toit, des étals
    for (x = -404; x <= -394; x += 5) for (z = -312; z <= -300; z += 6) for (y = 22; y <= 25; y++) set(x, y, z, v.WOOD);
    for (x = -405; x <= -393; x++) for (z = -313; z <= -299; z++) { h2 = 26 + bas(min(x + 405, -393 - x) * .5); set(x, h2, z, v.ROOF); } var h2;
    for (x = -402; x <= -396; x += 6) for (z = -310; z <= -302; z++) if (z !== -306) set(x, 22, z, v.PLANKS);
    // caisses et tonneaux sur le quai
    [[-407, -292, 2], [-407, -291, 1], [-406, -292, 1], [-394, -295, 2], [-394, -294, 1], [-408, -276, 1]].forEach(function (q) { for (y = 0; y < q[2]; y++) set(q[0], 22 + y, q[1], v.PLANKS); });
    // le petit phare rouge et blanc, au bout de la jetée nord
    for (y = 22; y <= 33; y++) for (x = -444; x <= -441; x++) for (z = -321; z <= -318; z++) { if (y > 31 ? false : bas((y - 22) / 3) % 2) set(x, y, z, v.MARBLE); else if (y <= 31) set(x, y, z, v.BRICK); else if (y === 32) set(x, y, z, (x === -444 || x === -441) && (z === -321 || z === -318) ? v.IRON : v.GOLDLAMP); else set(x, y, z, v.ROOF); }

    // --- les arbres d'alignement et ceux des jardins ---
    function arbre(ax, az, h, feuilles, fin) {
      if (get(ax, 22, az) && get(ax, 22, az) < 100) return; set(ax, 21, az, v.DIRT); for (var a = 22; a < 22 + h; a++) set(ax, a, az, v.WOOD);
      for (var dx = -2; dx <= 2; dx++) for (var dz = -2; dz <= 2; dz++) for (var dy = -1; dy <= 2; dy++) { var dd = dx * dx + dz * dz + (dy - .4) * (dy - .4) * 1.5; if (dd > (fin ? 4.3 : 5.2)) continue; var X = ax + dx, Y = 22 + h + dy, Z = az + dz; if (!get(X, Y, Z)) set(X, Y, Z, feuilles); }
    }
    ARBRES.forEach(function (q, n) { arbre(q[0], q[1], 5, n % 4 === 3 ? v.JLEAVES : v.LEAVES, true); });
    [[-344, -247], [-337, -242], [-343, -237], [-336, -233], [-326, -259], [-321, -250], [-326, -240], [-320, -236], [-314, -240], [-311, -248], [-293, -257], [-284, -259], [-277, -255], [-385, -304], [-376, -310], [-384, -318], [-388, -328], [-378, -326], [-379, -256], [-376, -244], [-247, -322], [-252, -296], [-330, -198], [-315, -198], [-300, -198], [-285, -198], [-270 - 4, -194], [-241, -224], [-241, -214]].forEach(function (q, n) { arbre(q[0], q[1], 4 + n % 3, n % 3 === 1 ? v.JLEAVES : v.LEAVES); });
    // les palmiers de la promenade
    for (x = -372; x <= -272; x += 11) { if (get(x, 22, -347)) continue; for (y = 22; y < 28; y++) set(x, y, -347, v.BARK); [[0, 0], [1, 0], [2, 0], [-1, 0], [-2, 0], [0, 1], [0, 2], [0, -1], [0, -2], [1, 1], [-1, -1], [1, -1], [-1, 1]].forEach(function (q) { set(x + q[0], 28, -347 + q[1], v.JLEAVES); }); [[3, 0], [-3, 0], [0, 3], [0, -3], [2, 2], [-2, -2], [2, -2], [-2, 2]].forEach(function (q) { set(x + q[0], 27, -347 + q[1], v.JLEAVES); }); }

    // --- la route vers le Grand Circuit : elle part de l'avenue de la Gare et rejoint le circuit au sud-est ---
    var RT = [[-265.5, -198], [-265.5, -188], [-262, -176], [-254, -166], [-243, -162], [-228, -162.5], [-212, -162.5]], cells = {}, natW = OC.outils.dLigne;
    var NAT = {}; [v.GRASS, v.DIRT, v.STONE, v.SAND, v.IRON, v.SNOW, v.ICE, v.GRAVEL, v.MOSS, v.LEAVES, v.WOOD, v.JLEAVES, v.BARK, v.TUFT, v.FLOWER_R, v.FLOWER_Y, v.FLOWER_B].forEach(function (b) { NAT[b] = 1; });
    C.poser(-280, -200, -212, -150); void cells;
    for (x = -274; x <= -209; x++) for (z = -198; z <= -152; z++) {
      d = natW(x + .5, z + .5, RT); if (d > 5.4) continue; if (z < -192 && x < -260 && surRue(x, z)) continue;
      var Y = x < -245 ? 21 : 22, ici = get(x, Y, z); if (ici === R || ici === v.LINE || ici === v.LINEX || ici === T) continue; if (ici && !NAT[ici]) continue;
      var libre = true; for (y = 1; y <= 5 && libre; y++) { var o = get(x, Y + y, z); if (o && !NAT[o]) libre = false; } if (!libre) continue;
      // un arbre sur le passage : on l'enlève en entier
      for (y = 1; y <= 9; y++) { o = get(x, Y + y, z); if (o === v.WOOD || o === v.BARK) for (var dx2 = -3; dx2 <= 3; dx2++) for (var dz2 = -3; dz2 <= 3; dz2++) for (var dy2 = -1; dy2 <= 11; dy2++) { var bb = get(x + dx2, Y + y + dy2, z + dz2); if (bb === v.LEAVES || bb === v.JLEAVES || (bb === v.WOOD || bb === v.BARK) && abs(dx2) < 2 && abs(dz2) < 2) set(x + dx2, Y + y + dy2, z + dz2, 0); } }
      for (y = 1; y <= 9; y++) { o = get(x, Y + y, z); if (o && !NAT[o]) break; if (o) set(x, Y + y, z, 0); }
      if (d > 4.4) { if (Y === 22 && !get(x, 22, z)) continue; continue; }
      for (y = Y - 1; y > Y - 5 && !(get(x, y, z) > 0 && get(x, y, z) < 100); y--) set(x, y, z, v.DIRT);
      set(x, Y, z, d > 3.5 ? T : d < .55 ? (z < -172 ? v.LINE : v.LINEX) : R);
    }
    C.poi.ville = { ms: Date.now() - t0 }; OC.villeMs = Date.now() - t0;
  }, 5);

  // ---------- les meubles en vrais blocs (comptoirs, étagères) : ce sur quoi on se cogne ----------
  function meubler(b, p, v) {
    var W = b.W, D = b.D, u, t = b.dans; if (!t) return;
    var comptoir = function (k, a, c, id) { for (u = a; u <= c; u++) p(u, 22, k, id); };
    if (t === 'boulangerie' || t === 'glacier' || t === 'fleuriste' || t === 'cafe' || t === 'cafeport' || t === 'epicerie' || t === 'jouets' || t === 'librairie' || t === 'poste') comptoir(D - 4, 2, W - 2, v.PLANKS);
    if (t === 'librairie') for (u = 3; u <= 6; u++) { p(1, 22, u, v.BARK); p(1, 23, u, v.BARK); }
    if (t === 'coiffeur') comptoir(D - 3, 5, W - 2, v.PLANKS); if (/^(voiles|pharmacie|chaussures|banque|bijoux|surf|bonbons|costumes|musique|animaux|resto|hotel)$/.test(t)) comptoir(D - 4, 2, W - 2, t === 'banque' ? v.MARBLE : v.PLANKS);
    if (t === 'police') {   // l'accueil, puis 3 cellules à barreaux au fond (commissariat.js empêche de passer entre les barreaux)
      comptoir(6, 5, 12, v.PLANKS); for (var y = 22; y <= 25; y++) for (u = 1; u <= W - 2; u++) p(u, y, 10, u === 6 || u === 13 ? v.MARBLE : y === 25 ? v.IRON : v.AIR || 0);
      for (y = 22; y <= 25; y++) for (var c = 11; c < D - 1; c++) { p(6, y, c, v.MARBLE); p(13, y, c, v.MARBLE); }
    }
    if (t === 'mairie') comptoir(D - 4, 9, 17, v.WOOD);
    if (t === 'ecole') comptoir(D - 4, 11, 15, v.PLANKS);
    if (t === 'cinema') { comptoir(4, 3, 8, v.CARPET); for (var k = 0; k < 3; k++) { for (u = 4; u <= 20; u++) if (u !== 12) p(u, 22, 9 + k * 2, v.CARPET); } }
  }
  // =====================================================================================
  //  3. LA PEINTURE : façades, tuiles, stores, enseignes et mobilier, fusionnés par quartier
  // =====================================================================================
  var K, Cc, NB = 0;
  function Tas() { this.m = [nouveau(), nouveau(), nouveau()]; }
  function nouveau() { return { p: [], n: [], c: [], u: [], i: [], v: 0 }; }
  function teinte(h) { Cc.set(h); return [Cc.r, Cc.g, Cc.b]; }
  // un quadrilatère a, b, c, d (dans l'ordre), tourné vers la normale n ; ombre : le bas (a, b) un peu plus foncé
  function quad(T, mat, a, b, c, d, n, col, ombre) {
    var ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2], bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2], M = T.m[mat];
    var cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, w = hyp(ax, ay, az), h = hyp(bx, by, bz), P, U;
    var k = typeof col === 'number' ? teinte(col) : col, o = ombre == null ? 1 : ombre, V = M.v, i;
    P = [a, b, c, d]; U = M.u; for (i = 0; i < 4; i++) { M.p.push(P[i][0], P[i][1], P[i][2]); M.n.push(n[0], n[1], n[2]); var f = i < 2 ? o : 1; M.c.push(k[0] * f, k[1] * f, k[2] * f); }
    U.push(0, 0, w, 0, w, h, 0, h); if (cx * n[0] + cy * n[1] + cz * n[2] < 0) M.i.push(V, V + 2, V + 1, V, V + 3, V + 2); else M.i.push(V, V + 1, V + 2, V, V + 2, V + 3); M.v += 4; NB++;
  }
  function vers(F, u, y, k) { return [F.ox + u * F.ux + k * F.kx, y, F.oz + u * F.uz + k * F.kz]; }
  function nor(F, u, y, k) { return [u * F.ux + k * F.kx, y, u * F.uz + k * F.kz]; }
  // une boîte dans le repère F : centre (u, y, k), taille (w, h, d)
  function boite(T, F, u, y, k, w, h, d, col, mat) {   // (la face collée au mur d'un bâtiment n'est pas dessinée)
    var a = u - w / 2, b = u + w / 2, c = y - h / 2, e = y + h / 2, f = k - d / 2, g = k + d / 2, q = teinte(col); mat = mat || 0;
    var P = function (x, yy, z) { return vers(F, x, yy, z); };
    if (!(F.id && f > F.D - .12)) quad(T, mat, P(a, c, f), P(b, c, f), P(b, e, f), P(a, e, f), nor(F, 0, 0, -1), q, .86); if (!(F.id && g > -.03 && g < .12)) quad(T, mat, P(a, c, g), P(b, c, g), P(b, e, g), P(a, e, g), nor(F, 0, 0, 1), q, .86);
    quad(T, mat, P(a, c, f), P(a, c, g), P(a, e, g), P(a, e, f), nor(F, -1, 0, 0), q, .86); quad(T, mat, P(b, c, f), P(b, c, g), P(b, e, g), P(b, e, f), nor(F, 1, 0, 0), q, .86);
    quad(T, mat, P(a, e, f), P(b, e, f), P(b, e, g), P(a, e, g), nor(F, 0, 1, 0), q); if (c > 22.12) quad(T, mat, P(a, c, f), P(b, c, f), P(b, c, g), P(a, c, g), nor(F, 0, -1, 0), q, .8);
  }
  // un cylindre (ou un cône) debout
  function rond3(T, F, u, y, k, r, r2, h, col, n) {
    n = n || 8; var q = teinte(col), i, a, b, y0 = y - h / 2, y1 = y + h / 2, haut = vers(F, u, y1, k);
    for (i = 0; i < n; i++) { a = i / n * TAU; b = (i + 1) / n * TAU; var m = (a + b) / 2, P = function (g, rr, yy) { return vers(F, u + cos(g) * rr, yy, k + sin(g) * rr); }; quad(T, 0, P(a, r, y0), P(b, r, y0), P(b, r2, y1), P(a, r2, y1), nor(F, cos(m), (r - r2) / h * .8, sin(m)), q, .86); if (r2 > .02) quad(T, 0, P(a, r2, y1), P(b, r2, y1), haut, haut, [0, 1, 0], q); }
  }
  function ici(x, z, a) { a = a || 0; return { ox: x, oz: z, ux: cos(a), uz: -sin(a), kx: -sin(a), kz: -cos(a) }; }   // un repère au milieu de la rue (k = vers l'avant pour le cap a)

  // ---- les textures (dessinées une seule fois) ----
  function toile(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); var t = new K.CanvasTex(c); t.colorSpace = 'srgb'; t.wrapS = t.wrapT = 1000; t.anisotropy = 4; return t; }
  function matieres() {
    var r = OC.outils.hasard(5), i;
    var crepi = toile(128, 128, function (c) { c.fillStyle = '#fbfaf8'; c.fillRect(0, 0, 128, 128); for (i = 0; i < 900; i++) { c.fillStyle = r() < .5 ? 'rgba(90,70,50,.05)' : 'rgba(255,255,255,.5)'; c.fillRect(r() * 128, r() * 128, 1 + r() * 4, 1 + r() * 2); } });
    var brique = toile(128, 128, function (c) { c.fillStyle = '#b9aea2'; c.fillRect(0, 0, 128, 128); for (var y = 0; y < 8; y++) for (var x = -1; x < 4; x++) { var g = 214 + bas(r() * 41); c.fillStyle = 'rgb(' + g + ',' + bas(g * .97) + ',' + bas(g * .94) + ')'; c.fillRect(x * 32 + (y % 2) * 16 + 1, y * 16 + 1, 30, 14); } });
    var tuile = toile(128, 128, function (c) { c.fillStyle = '#8a8078'; c.fillRect(0, 0, 128, 128); for (var y = 0; y < 4; y++) for (var x = -1; x < 5; x++) { var g = 205 + bas(r() * 50), X = x * 32 + (y % 2) * 16; c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.beginPath(); c.rect(X + 1, y * 32, 30, 20); c.ellipse(X + 16, y * 32 + 19, 15, 11, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(X + 1, y * 32, 30, 4); } });
    return [crepi, brique, tuile].map(function (t) { return new K.Lambert({ map: t, vertexColors: true, side: 2 }); });
  }
  var MATS;
  function maille(T, parent, mats) {
    T.m.forEach(function (M, i) { if (!M.p.length) return; var g = new K.Geo(); g.setAttribute('position', new K.Attr(new Float32Array(M.p), 3)); g.setAttribute('normal', new K.Attr(new Float32Array(M.n), 3)); g.setAttribute('color', new K.Attr(new Float32Array(M.c), 3)); g.setAttribute('uv', new K.Attr(new Float32Array(M.u), 2)); g.setIndex(M.i); g.computeBoundingSphere(); var m = new K.Mesh(g, (mats || MATS)[i]); m.receiveShadow = true; m.matrixAutoUpdate = true; parent.add(m); });
  }
  // ---- les enseignes : tous les textes dans une seule image ----
  var ENS = [], ensP = [], ensU = [];
  function enseigne(F, u, y, k, h, texte, fond, encre, w) {   // centre (u, y), devant (k)
    var id = -1; for (var i = 0; i < ENS.length; i++) if (ENS[i][0] === texte && ENS[i][1] === fond) id = i; if (id < 0) { id = ENS.length; ENS.push([texte, fond, encre || '#ffffff']); }
    w = w || h * 8; var a = vers(F, u - w / 2, y - h / 2, k), b = vers(F, u + w / 2, y - h / 2, k), c = vers(F, u + w / 2, y + h / 2, k), d = vers(F, u - w / 2, y + h / 2, k), x0 = id % 2 * .5, v1 = bas(id / 2), v0 = v1 + 1;   // (la hauteur exacte dans l'image est calculée à la fin)
    [[a, x0, v0], [b, x0 + .5, v0], [c, x0 + .5, v1], [a, x0, v0], [c, x0 + .5, v1], [d, x0, v1]].forEach(function (q) { ensP.push(q[0][0], q[0][1], q[0][2]); ensU.push(q[1], q[2]); });
  }
  function hex(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }
  function mailleEnseignes(parent) {
    var H = Math.ceil(ENS.length / 2); for (var j = 1; j < ensU.length; j += 2) ensU[j] = 1 - ensU[j] / H;
    var t = toile(1024, H * 64, function (c) { ENS.forEach(function (e, i) { var x = i % 2 * 512, y = bas(i / 2) * 64; c.fillStyle = hex(e[1]); c.fillRect(x, y, 512, 64); c.strokeStyle = e[2]; c.globalAlpha = .55; c.lineWidth = 3; c.strokeRect(x + 5, y + 5, 502, 54); c.globalAlpha = 1; var s = 46; do { c.font = '900 ' + s + 'px Nunito, Arial, sans-serif'; s -= 2; } while (s > 14 && c.measureText(e[0]).width > 472); c.fillStyle = e[2]; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(e[0], x + 256, y + 34); }); });
    var g = new K.Geo(); g.setAttribute('position', new K.Attr(new Float32Array(ensP), 3)); g.setAttribute('uv', new K.Attr(new Float32Array(ensU), 2)); g.computeBoundingSphere(); var m = new K.Mesh(g, new K.Basic({ map: t, side: 2 })); m.material.color.setScalar(.92); parent.add(m); return m;
  }
  // ---- ce qui brille : lampes et guirlandes (toujours), fenêtres et halos (la nuit) ----
  var LUM = nouveau(), FEN = { p: [], u: [] }, HAL = { p: [], u: [] };
  function lueur(F, u, y, k, w, h, d, col) { boite({ m: [LUM] }, F, u, y, k, w, h, d, col, 0); }
  function fenetreNuit(F, u, y, k, w, h) { var a = vers(F, u, y, k), b = vers(F, u + w, y, k), c = vers(F, u + w, y + h, k), d = vers(F, u, y + h, k); [[a, 0, 0], [b, w, 0], [c, w, h], [a, 0, 0], [c, w, h], [d, 0, h]].forEach(function (q) { FEN.p.push(q[0][0], q[0][1], q[0][2]); FEN.u.push(q[1], q[2]); }); }
  function halo(x, y, z, r) { [[-1, -1], [1, 1], [1, -1], [-1, -1], [-1, 1], [1, 1]].forEach(function (q) { HAL.p.push(x + q[0] * r, y, z + q[1] * r); HAL.u.push((q[0] + 1) / 2, (q[1] + 1) / 2); }); }

  // =====================================================================================
  //  4. HABILLER UN BÂTIMENT
  // =====================================================================================
  function habiller(b, T, W, v, r) {
    var B = b.base, w = b.W, D = b.D, i, h, e, col = b.mur, O = .035;
    var plein = function (id) { return id > 0 && id < 100 && id !== v.LEAVES && id !== v.JLEAVES; };
    // les quatre côtés : on peint chaque bloc de mur visible, en grands rectangles
    var cotes = [[w, function (a) { return cel(b, a, 0); }, function (a) { return cel(b, a, -1); }, function (a, y) { return vers(b, a, y, -O); }, nor(b, 0, 0, -1)], [w, function (a) { return cel(b, a, D - 1); }, function (a) { return cel(b, a, D); }, function (a, y) { return vers(b, a, y, D + O); }, nor(b, 0, 0, 1)],
      [D, function (a) { return cel(b, 0, a); }, function (a) { return cel(b, -1, a); }, function (a, y) { return vers(b, -O, y, a); }, nor(b, -1, 0, 0)], [D, function (a) { return cel(b, w - 1, a); }, function (a) { return cel(b, w, a); }, function (a, y) { return vers(b, w + O, y, a); }, nor(b, 1, 0, 0)]];
    cotes.forEach(function (s, ns) {
      var n = s[0], H = B + 1 - 22, g = new Uint8Array(n * H);
      for (var a = 0; a < n; a++) { var q = s[1](a), q2 = s[2](a); for (h = 0; h < H; h++) { var id = W.get(q[0], 22 + h, q[1]); if (!id || id === v.WINDOW || plein(W.get(q2[0], 22 + h, q2[1]))) continue; g[h * n + a] = ns === 0 && h < 4 && b.nom && !b.maison ? 2 : 1; } }
      for (h = 0; h < H; h++) for (a = 0; a < n; a++) { var t = g[h * n + a]; if (!t) continue; var a1 = a; while (a1 + 1 < n && g[h * n + a1 + 1] === t) a1++; var h1 = h, ok = true; while (ok && h1 + 1 < H) { for (i = a; i <= a1; i++) if (g[(h1 + 1) * n + i] !== t) { ok = false; break; } if (ok) h1++; } for (var y = h; y <= h1; y++) for (i = a; i <= a1; i++) g[y * n + i] = 0; quad(T, t === 2 ? 0 : b.mat, s[3](a, 22 + h), s[3](a1 + 1, 22 + h), s[3](a1 + 1, 23 + h1), s[3](a, 23 + h1), s[4], t === 2 ? b.ec : col, h === 0 && h1 < 6 ? .93 : 1); }
    });
    // la corniche, le bandeau entre la boutique et les étages, les angles
    boite(T, b, w / 2, B + .82, -.16, w + (b.cotes ? .5 : 0), .36, .36, b.trim); if (b.et > 1) boite(T, b, w / 2, 26.12, -.1, w + (b.cotes ? .2 : 0), .2, .22, b.trim);
    if (b.et > 1 && !b.moderne) for (h = 26.7; h < B + .3; h += .8) { boite(T, b, .22, h, -.06, .44, .4, .1, b.trim); boite(T, b, w - .22, h, -.06, .44, .4, .1, b.trim); }
    if (b.cotes) { boite(T, b, w / 2, B + .82, D + .14, w + .5, .36, .3, b.trim); boite(T, b, -.14, B + .82, D / 2, .3, .36, D, b.trim); boite(T, b, w + .14, B + .82, D / 2, .3, .36, D, b.trim); }
    // les fenêtres des étages : encadrement, volets, jardinières, lumière du soir
    if (!b.sansfen) for (e = b.mairie || b.cotes ? 0 : 1; e < b.et; e++) { var fy = e ? 27 + (e - 1) * 4 : 23; b.cols.forEach(function (c, nc) {
      [0, 1].forEach(function (dos) { if (!e && !dos) return;
        var k = dos ? D + .06 : -.06, u = c + b.lf / 2; boite(T, b, u, fy - .08, k + (dos ? .06 : -.06), b.lf + .36, .14, .26, b.trim); boite(T, b, u, fy + 2.12, k, b.lf + .36, .2, .14, b.trim);
        boite(T, b, c - .05, fy + 1, k, .1, 2, .1, b.trim); boite(T, b, c + b.lf + .05, fy + 1, k, .1, 2, .1, b.trim); if (b.lf === 1) boite(T, b, u, fy + 1.1, k, 1, .07, .06, b.trim);
        if (b.vol) { boite(T, b, c - .34, fy + 1, k, .46, 1.96, .09, b.vol); boite(T, b, c + b.lf + .34, fy + 1, k, .46, 1.96, .09, b.vol); }
        if (r() < .62) fenetreNuit(b, c, fy, dos ? D + .03 : -.03, b.lf, 2);
      });
      if (!e) return; var balc = b.bal === 2 || b.bal === 1 && e === 1;
      if (!balc && !b.moderne && (nc + e) % 2 === 0) { boite(T, b, c + .5, fy - .2, -.32, 1.3, .24, .34, 0x9a5a34); for (i = 0; i < 4; i++) boite(T, b, c + .05 + i * .3, fy + .03, -.32 - (i % 2) * .06, .26, .24, .28, [0xe8486a, 0xffd23b, 0xf4f4f4, 0x5a9a3a, 0xff8a3d][bas(r() * 5)]); }
    }); if (e && b.bal === 2 || b.bal === 1 && e === 1) balcon(b, T, fy, b.bal === 2); }
    [b.cg, b.cd].forEach(function (oui, cote) { if (!oui) return; for (e = 1; e < b.et; e++) for (var kk = 2; kk < D - 2; kk += 4) { var y0 = 27 + (e - 1) * 4, X = cote ? w + .06 : -.06, u0 = cote ? w + .03 : -.03; boite(T, b, X, y0 - .08, kk + 1.5, .24, .14, 1.36, b.trim); boite(T, b, X, y0 + 2.12, kk + 1.5, .14, .2, 1.36, b.trim); if (b.vol) { boite(T, b, X, y0 + 1, kk + .7, .09, 1.96, .46, b.vol); boite(T, b, X, y0 + 1, kk + 2.3, .09, 1.96, .46, b.vol); }
      if (r() < .6) { var a2 = vers(b, u0, y0, kk + 1), b2 = vers(b, u0, y0, kk + 2); FEN.p.push(a2[0], y0, a2[2], b2[0], y0, b2[2], b2[0], y0 + 2, b2[2], a2[0], y0, a2[2], b2[0], y0 + 2, b2[2], a2[0], y0 + 2, a2[2]); FEN.u.push(0, 0, 1, 0, 1, 2, 0, 0, 1, 2, 0, 2); } } });
    // le rez-de-chaussée : vitrine, porte, enseigne, store
    if (b.maison) { b.cols.forEach(function (c) { if (abs(c - b.pu) < 2) return; boite(T, b, c + .5, 22.9, -.14, 1.36, .16, .3, b.trim); if (b.vol) { boite(T, b, c - .3, 24, -.06, .5, 1.96, .09, b.vol); boite(T, b, c + 1.3, 24, -.06, .5, 1.96, .09, b.vol); } fenetreNuit(b, c, 23, -.03, 1, 2); }); }
    else if (!b.mairie) { for (i = 1; i < w - 1; i++) { var ouvre = i >= b.pu - (b.dans ? 1 : 0) && i <= b.pu + b.pl - (b.dans ? 0 : 1); if (!ouvre && b.nom && r() < .9) fenetreNuit(b, i, 23, -.03, 1, 2); } if (b.nom) { boite(T, b, b.pu / 2, 22.96, -.1, b.pu - .2, .12, .24, b.trim); boite(T, b, (w + b.pu + b.pl) / 2, 22.96, -.1, w - b.pu - b.pl - .2, .12, .24, b.trim); } }
    var pc = b.pu + b.pl / 2;
    if (!b.dans) { var pc2 = b.vol || b.ec || 0x7a4a2a; boite(T, b, pc, 23.25, -.06, b.pl - .06, 2.5, .1, pc2); boite(T, b, pc, 24.62, -.09, b.pl + .3, .24, .22, b.trim); for (i = 0; i < b.pl; i++) { boite(T, b, b.pu + i + .5, 23.9, -.13, .5, .7, .05, 0xbfe4f4); boite(T, b, b.pu + i + .5, 22.75, -.13, .56, .8, .05, b.trim); boite(T, b, b.pu + i + (i ? .16 : .84), 23.25, -.17, .09, .16, .12, 0xffd34d); } boite(T, b, pc, 22.08, -.5, b.pl + .3, .16, .8, 0xb8b2a8); }
    else { if (b.neuf) { boite(T, b, pc, 25.02, -.12, b.pl + .5, .14, .3, b.trim); boite(T, b, b.pu + .06, 23.5, .62, .1, 2.9, .98, b.vol || b.ec || 0x7a4a2a); } boite(T, b, pc, 22.03, -.6, b.pl + .2, .05, .9, b.ec || 0x9a2a3a); boite(T, b, b.pu - .06, 23.5, -.1, .16, 3, .2, b.trim); boite(T, b, b.pu + b.pl + .06, 23.5, -.1, .16, 3, .2, b.trim); }
    if (b.store) store(b, T, b.store, .35, w - .35);
    if (b.nom) { var he = b.id === 'cinema' ? 1.7 : b.moderne || b.id === 'ecole' || b.id === 'garage' ? 1.1 : min(.86, (w - .8) / 8), hy = b.id === 'cinema' ? 28.6 : 25.55; boite(T, b, w / 2, hy, -.12, he * 8 + .16, he + .14, .16, b.trim); enseigne(b, w / 2, hy, -.215, he, b.nom, b.ec, b.tx); if (b.store || b.neon) { boite(T, b, w - .3, 27.6, -.55, .08, .08, 1.1, 0x30343c); } }
    toiture(b, T, r);
  }
  function balcon(b, T, fy, tout) {
    var a = b.cols[0] - .8, z = b.cols[b.cols.length - 1] + b.lf + .8, m = (a + z) / 2, L = z - a, i, fer = b.moderne ? 0xffffff : 0x30343c;
    boite(T, b, m, fy - .1, -.55, L, .16, 1.05, b.trim); boite(T, b, m, fy + .92, -1.02, L, .08, .08, fer); boite(T, b, a + .04, fy + .92, -.52, .08, .08, 1, fer); boite(T, b, z - .04, fy + .92, -.52, .08, .08, 1, fer);
    if (b.moderne) { boite(T, b, m, fy + .42, -1.02, L, .74, .05, 0x9fd8ea); } else for (i = a + .1; i < z; i += .36) boite(T, b, i, fy + .42, -1.02, .06, .92, .06, fer);
    if (!tout) for (i = 0; i < 3; i++) boite(T, b, a + 1 + i * (L - 2) / 2, fy + .22, -.8, .5, .3, .3, 0x4f9a3a);
  }
  function store(b, T, cs, a, z) {
    var n = rond((z - a) / .55), p = (z - a) / n, i, y0 = 25.02, y1 = 24.42, k1 = -1.35;
    for (i = 0; i < n; i++) { var u0 = a + i * p, u1 = u0 + p, c = cs[i % 2]; quad(T, 0, vers(b, u0, y1, k1), vers(b, u1, y1, k1), vers(b, u1, y0, -.05), vers(b, u0, y0, -.05), nor(b, 0, .9, -.4), c); quad(T, 0, vers(b, u0, y1 - .26, k1), vers(b, u1, y1 - .26, k1), vers(b, u1, y1, k1), vers(b, u0, y1, k1), nor(b, 0, 0, -1), c, .92); }
  }
  function toiture(b, T, r) {
    var y0 = b.base + 1.03, w = b.W, D = b.D, col = b.tc || 0x6a6a72, i, p = pente(b);
    if (b.toit === 'plat') { [[w / 2, .16, w, .32], [w / 2, D - .16, w, .32], [.16, D / 2, .32, D], [w - .16, D / 2, .32, D]].forEach(function (q) { boite(T, b, q[0], y0 + .2, q[1], q[2], .44, q[3], b.trim); });
      if (b.id !== 'coiffeur' && b.id !== 'bijoux' && b.id !== 'peintre') { boite(T, b, w * .7, y0 + .55, D * .6, 1.8, 1.1, 1.4, 0xc8ccd2); boite(T, b, w * .7, y0 + .6, D * .6 - .72, 1.2, .7, .06, 0x50565e); boite(T, b, w * .25, y0 + 1.6, D * .7, .08, 3.2, .08, 0x50565e); boite(T, b, w * .25, y0 + 2.8, D * .7, 1.4, .06, .06, 0x50565e); boite(T, b, w * .25, y0 + 2.4, D * .7, 1, .06, .06, 0x50565e); }
      return; }
    var profil, mans = b.toit === 'mansarde', travers = b.toit === 'pignon', Lp = travers ? w : D, Ll = travers ? D : w, eo = b.cotes ? .35 : 0, dv = .4;
    if (mans) profil = [[-.12, -.05], [1.25, 3.05], [Lp - 1.25, 3.05], [Lp + .12, -.05]]; else profil = [[-dv, -dv * p], [Lp / 2, Lp / 2 * p], [Lp + dv, -dv * p]];
    var P = function (l, c, y) { return travers ? vers(b, c, y0 + y, l) : vers(b, l, y0 + y, c); }, N = function (c, y) { return travers ? nor(b, c, y, 0) : nor(b, 0, y, c); };
    for (i = 0; i < profil.length - 1; i++) { var a = profil[i], z = profil[i + 1], dx = z[0] - a[0], dy = z[1] - a[1], L = hyp(dx, dy); quad(T, abs(dy) < .01 ? 0 : 2, P(-eo, a[0], a[1]), P(Ll + eo, a[0], a[1]), P(Ll + eo, z[0], z[1]), P(-eo, z[0], z[1]), N(-dy / L, dx / L), col, i === 0 ? .82 : 1); }
    // les pignons (les triangles des côtés)
    var bout = function (l, s) { var pts = profil.map(function (q) { return [min(max(q[0], 0), Lp), max(0, q[1])]; }), nn = travers ? nor(b, 0, 0, s) : nor(b, s, 0, 0); for (i = 1; i < pts.length - 1; i++) quad(T, b.mat, P(l, pts[0][0], -.03), P(l, pts[i][0], pts[i][1]), P(l, pts[i + 1][0], pts[i + 1][1]), P(l, pts[i + 1][0], pts[i + 1][1]), nn, b.mur); };
    bout(-.036, -1); bout(Ll + .036, 1);
    if (!mans) { // les rives, le faîte et la cheminée
      var B2 = function (l, c, y, sl, sy, sc, cc) { if (travers) boite(T, b, c, y0 + y, l, sc, sy, sl, cc); else boite(T, b, l, y0 + y, c, sl, sy, sc, cc); };
      B2(Ll / 2, Lp / 2, Lp / 2 * p + .05, Ll + eo * 2, .16, .4, col); B2(Ll / 2, -dv, -dv * p - .06, Ll + eo * 2, .16, .16, b.trim); B2(Ll / 2, Lp + dv, -dv * p - .06, Ll + eo * 2, .16, .16, b.trim);
      var cu = w * .78, ck = D * .68, ch = hToit(b, cu, ck); boite(T, b, cu, y0 + ch + .5, ck, .9, 2, .9, 0xb0604a, 1); boite(T, b, cu, y0 + ch + 1.58, ck, 1.1, .18, 1.1, 0xe8dccb); b.fumee = vers(b, cu, y0 + ch + 1.9, ck);
      if (travers) { // un œil-de-bœuf dans le triangle de la façade
        var ho = min(w / 2 * p - 1.6, 1.7); if (ho > .8) { boite(T, b, w / 2, y0 + ho, -.08, 1.1, 1.1, .12, b.trim); boite(T, b, w / 2, y0 + ho, -.13, .8, .8, .1, 0x9fd0ea); fenetreNuit(b, w / 2 - .4, y0 + ho - .4, -.19, .8, .8); }
      }
    } else { // les lucarnes, et une petite balustrade tout en haut
      b.cols.forEach(function (c, n) { if (b.mairie && abs(c + .5 - w / 2) < 4) return; var u = c + b.lf / 2; boite(T, b, u, y0 + 1.25, .5, 1.5, 1.9, 1.5, b.trim); boite(T, b, u, y0 + 1.2, -.27, 1, 1.4, .06, 0x86b8d4); boite(T, b, u, y0 + 1.2, -.3, .07, 1.4, .06, b.trim); boite(T, b, u, y0 + 2.28, .45, 1.8, .18, 1.8, col); if ((n + b.et) % 3) fenetreNuit(b, u - .5, y0 + .5, -.32, 1, 1.4); });
      boite(T, b, w / 2, y0 + 3.2, 1.3, w, .3, .14, b.trim); boite(T, b, w / 2, y0 + 3.2, D - 1.3, w, .3, .14, b.trim); boite(T, b, w * .82, y0 + 3.8, D * .5, 1.4, 1.7, .9, 0xb0604a, 1);
    }
  }

  // =====================================================================================
  //  5. LE MOBILIER DE LA VILLE
  // =====================================================================================
  function lampadaire(T, x, z, sens) {
    var F = ici(x, z), dx = 0, dz = 0; if (sens === 1) dz = .9; else if (sens === -1) dz = -.9; else if (sens === 2) dx = -.9; else if (sens === 3) dx = .9;
    rond3(T, F, 0, 22.25, 0, .22, .16, .5, 0x26303c, 6); rond3(T, F, 0, 24.3, 0, .07, .06, 3.8, 0x2f3a48, 6);
    if (sens === 4) { boite(T, F, 0, 26.15, 0, .5, .08, .5, 0x26303c); lueur(F, 0, 26.45, 0, .36, .5, .36, 0xffe2a0); rond3(T, F, 0, 26.85, 0, .34, .02, .3, 0x26303c, 6); halo(x, 22.05, z, 4.2); }
    else { boite(T, F, dx / 2, 26.1, -dz / 2, abs(dx) || .07, .07, abs(dz) || .07, 0x2f3a48); boite(T, F, dx, 26.05, -dz, .42, .14, .42, 0x26303c); lueur(F, dx, 25.82, -dz, .32, .34, .32, 0xffe2a0); halo(x + dx, 22.05, z + dz, 4.6); }
  }
  function banc(T, x, z, a) { var F = ici(x, z, a); [-.18, 0, .18].forEach(function (k) { boite(T, F, 0, 22.46, k, 1.7, .06, .15, 0xa8703a); }); boite(T, F, 0, 22.72, -.3, 1.7, .14, .06, 0xa8703a); boite(T, F, 0, 22.94, -.34, 1.7, .14, .06, 0xa8703a); [-.7, .7].forEach(function (u) { boite(T, F, u, 22.24, 0, .08, .44, .5, 0x26303c); boite(T, F, u, 22.75, -.36, .08, .7, .06, 0x26303c); }); }
  function table(T, x, z, coul) { var F = ici(x, z, x + z); rond3(T, F, 0, 22.78, 0, .55, .55, .06, 0xf7f2e8, 10); boite(T, F, 0, 22.38, 0, .08, .76, .08, 0x30343c); [0, 1, 2].forEach(function (i) { var a = i * TAU / 3 + .5, u = cos(a) * .95, k = sin(a) * .95; boite(T, F, u, 22.46, k, .42, .06, .42, coul); [-.16, .16].forEach(function (q) { boite(T, F, u + q, 22.22, k, .05, .44, .3, 0x30343c); }); boite(T, F, u * 1.2, 22.78, k * 1.2, .4, .5, .06, coul); }); boite(T, F, .15, 22.88, .1, .12, .14, .12, 0xffffff); boite(T, F, -.2, 22.87, -.12, .12, .12, .12, 0xe8953a); }
  function parasol(T, x, z, c1, c2) { var F = ici(x, z); boite(T, F, 0, 23.3, 0, .07, 2.6, .07, 0xf0e8d8); for (var i = 0; i < 8; i++) { var a = i / 8 * TAU, b = (i + 1) / 8 * TAU, m = (a + b) / 2, h = vers(F, 0, 25, 0); quad(T, 0, vers(F, cos(a) * 1.7, 24.35, sin(a) * 1.7), vers(F, cos(b) * 1.7, 24.35, sin(b) * 1.7), h, h, nor(F, cos(m) * .4, .9, sin(m) * .4), i % 2 ? c1 : c2); } }
  function bac(T, x, z, w, d) { var F = ici(x, z), n, i, k; boite(T, F, 0, 22.25, 0, w, .5, d, 0xb8a890); boite(T, F, 0, 22.5, 0, w - .16, .06, d - .16, 0x5a3a22); for (i = -w / 2 + .3, n = 0; i < w / 2 - .1; i += .42) for (k = -d / 2 + .3; k < d / 2 - .1; k += .42, n++) boite(T, F, i, 22.68, k, .32, .36, .32, [0xe8486a, 0x5a9a3a, 0xffd23b, 0x4f8a34, 0xff8a3d, 0xc87ae0][n * 7 % 6]); }
  function poubelle(T, x, z) { var F = ici(x, z); rond3(T, F, 0, 22.45, 0, .24, .28, .9, 0x2f6a4a, 8); rond3(T, F, 0, 22.95, 0, .32, .2, .14, 0x24503a, 8); }
  // une petite voiture ; g : 0 citadine, 1 camionnette, 2 berline. F = son repère (avant = k positif)
  function voiture(T, F, c, g, y0, sansRoues) {
    var y = y0 == null ? 22 : y0, L = g === 1 ? 4 : g === 2 ? 4 : 3.3, W2 = 1.7, vit = 0x26323e, i;
    boite(T, F, 0, y + .62, 0, W2, .5, L, c); boite(T, F, 0, y + .36, 0, W2 - .1, .16, L - .1, 0x2a2e36);
    if (g === 1) { boite(T, F, 0, y + 1.35, -.45, W2, 1, L - .9, c); boite(T, F, 0, y + 1.3, L / 2 - .78, W2 - .1, .72, .5, vit); boite(T, F, 0, y + 1.75, L / 2 - .75, W2 - .08, .1, .5, c); boite(T, F, -.87, y + 1.3, -.5, .02, .5, 1.6, 0xffffff); boite(T, F, .87, y + 1.3, -.5, .02, .5, 1.6, 0xffffff); }
    else { var lc = g === 2 ? 1.9 : 1.8, kc = g === 2 ? -.25 : -.35; boite(T, F, 0, y + 1.15, kc, W2 - .2, .6, lc, vit); boite(T, F, 0, y + 1.48, kc, W2 - .16, .1, lc - .1, c); [-1, 1].forEach(function (s) { [-lc / 2 + .06, 0, lc / 2 - .06].forEach(function (k) { boite(T, F, s * .76, y + 1.15, kc + k, .06, .62, .1, c); }); }); }
    [-1, 1].forEach(function (s) { boite(T, F, s * .55, y + .68, L / 2 + .02, .34, .2, .06, 0xfff6d0); boite(T, F, s * .6, y + .7, -L / 2 - .02, .3, .18, .06, 0xd8202a); boite(T, F, s * .92, y + 1, L / 2 - 1.1, .16, .14, .1, c);
      if (!sansRoues) [-1, 1].forEach(function (t) { var k = t * (L / 2 - .7); for (i = 0; i < 2; i++) { var h = i ? .68 : .48, d = i ? .48 : .68; boite(T, F, s * .78, y + .34, k, .24, h, d, 0x1c1e24); } boite(T, F, s * .91, y + .34, k, .03, .3, .3, 0xd8dce4); }); });
    boite(T, F, 0, y + .5, L / 2 + .02, 1, .14, .06, 0x1c1e24); boite(T, F, 0, y + .5, -L / 2 - .03, .5, .16, .04, 0xffffff); boite(T, F, 0, y + .36, L / 2 + .06, W2, .14, .1, 0xc8ccd4); boite(T, F, 0, y + .36, -L / 2 - .06, W2, .14, .1, 0xc8ccd4);
  }
  function barque(T, F, c1, c2) { var y = 21.8; boite(T, F, 0, y, 0, 1.3, .2, 3, 0x8a5c32); boite(T, F, 0, y + .22, 0, 1.3, .08, 3, 0x9a6a3c); [-1, 1].forEach(function (s) { boite(T, F, s * .72, y + .3, -.1, .14, .7, 3, c1); boite(T, F, s * .72, y + .68, -.1, .2, .1, 3.1, c2); }); boite(T, F, 0, y + .3, -1.6, 1.5, .7, .14, c1); boite(T, F, 0, y + .32, 1.6, 1.1, .72, .4, c1); boite(T, F, 0, y + .36, 1.95, .6, .74, .4, c1); [-.6, .5].forEach(function (k) { boite(T, F, 0, y + .45, k, 1.3, .08, .36, 0xb07a44); }); boite(T, F, .3, y + .56, 0, .07, .07, 2.6, 0xd8b078); }

  function mobilier(tas, W) {
    var i, x, z, T, r = OC.outils.hasard(99);
    LAMPES.forEach(function (l) { lampadaire(tas(l[0], l[1]), l[0], l[1], l[2]); });
    GAREES.forEach(function (c) { voiture(tas(c.x, c.z), ici(c.x, c.z, c.a), c.c, c.g); });
    for (x = -382; x <= -276; x += 12) { if (abs(x + 352) < 8) continue; banc(tas(x, -284), x + .5, -283.8, 0); banc(tas(x, -275), x + 1.5, -275.2, PI); poubelle(tas(x, -284), x + 2, -283.6); }
    for (x = -369; x <= -274; x += 11) { banc(tas(x, -344), x + .5, -344.6, 0); poubelle(tas(x, -344), x + 2.4, -344.6); }
    // la rambarde de la promenade, avec des ouvertures vers la plage
    for (x = -376; x < -266; x += 4) { if ((x + 376) % 24 === 12) continue; T = tas(x, -349); var F = ici(x + 2, -348.7); boite(T, F, 0, 23, 0, 4, .1, .1, 0xffffff); boite(T, F, 0, 22.55, 0, 4, .06, .06, 0xffffff); [-1.9, 0].forEach(function (u) { boite(T, F, u, 22.5, 0, .12, 1, .12, 0xffffff); }); }
    // la place : terrasses, bacs à fleurs, bancs autour de la fontaine
    [[-295.4, -304, 0xd23b3b], [-295.4, -308, 0xffe04a], [-295.4, -312, 0xd23b3b], [-296.2, -296, 0xc23a2a], [-296.2, -292.4, 0xc23a2a], [-297.4, -289, 0xc23a2a], [-323.2, -302, 0x9a2a3a], [-323.2, -306, 0x9a2a3a]].forEach(function (q, n) { T = tas(q[0], q[1]); table(T, q[0], q[1], q[2]); if (n % 2 === 0) parasol(T, q[0], q[1], q[2], 0xffffff); });
    for (i = 0; i < 4; i++) { var a = i * PI / 2 + PI / 4; banc(tas(-309, -300), -308.5 + cos(a) * 7, -299.5 + sin(a) * 7, Math.atan2(-cos(a), -sin(a)) + PI); bac(tas(-309, -300), -308.5 + cos(i * PI / 2) * 8.8, -299.5 + sin(i * PI / 2) * 8.8, 1.6, 1.6); }
    [[-324, -286.2], [-314, -285.6], [-303, -285.6], [-294, -286.2]].forEach(function (q) { bac(tas(q[0], q[1]), q[0], q[1], 3, .9); });
    // le kiosque à musique
    T = tas(-319, -310); F = ici(-319, -310); for (i = 0; i < 8; i++) { a = i / 8 * TAU; rond3(T, F, cos(a) * 3.3, 24.4, sin(a) * 3.3, .1, .1, 2.8, 0xf7f2e8, 6); var a2 = (i + .5) / 8 * TAU; if (i !== 6 && i !== 7) boite(T, F, cos(a2) * 3.1, 23.6, sin(a2) * 3.1, .9, .08, .9, 0x3f8a6a); lueur(F, cos(a) * 3.3, 25.7, sin(a) * 3.3, .16, .16, .16, [0xffd34d, 0xff6a8a, 0x7cf0ff][i % 3]); } rond3(T, F, 0, 26.7, 0, 4.2, .3, 1.8, 0x3f8a6a, 8); rond3(T, F, 0, 27.9, 0, .3, .02, .9, 0xffd34d, 6);
    // la mairie : colonnes, fronton, drapeaux, horloge
    var m = PAR.mairie, uc = m.W / 2; T = tas(-309, -317); [-6, -3.6, 3.6, 6].forEach(function (u) { rond3(T, m, uc + u, 24.6, -1.1, .42, .36, 5.2, 0xffffff, 10); boite(T, m, uc + u, 22.15, -1.1, 1.1, .3, 1.1, 0xe4dccb); boite(T, m, uc + u, 27.2, -1.1, 1, .24, 1, 0xe4dccb); });
    boite(T, m, uc, 27.6, -.85, 14.4, .6, 1.9, 0xffffff); quad(T, 0, vers(m, uc - 7.2, 27.9, -1.8), vers(m, uc + 7.2, 27.9, -1.8), vers(m, uc, 30.2, -1.8), vers(m, uc, 30.2, -1.8), nor(m, 0, 0, -1), 0xf4ead2); quad(T, 2, vers(m, uc - 7.5, 27.9, -1.9), vers(m, uc, 30.4, -1.9), vers(m, uc, 30.4, 0), vers(m, uc - 7.5, 27.9, 0), nor(m, -.3, .95, 0), ARDOISE); quad(T, 2, vers(m, uc + 7.5, 27.9, -1.9), vers(m, uc, 30.4, -1.9), vers(m, uc, 30.4, 0), vers(m, uc + 7.5, 27.9, 0), nor(m, .3, .95, 0), ARDOISE);
    enseigne(m, uc, 27.6, -1.83, .5, 'MAIRIE DE CHOOPS-SUR-MER', 0xffffff, '#2a4a7a', 7);
    [[-4.5, 0x2a6ad0], [4.5, 0xe8486a]].forEach(function (q) { boite(T, m, uc + q[0], 29.4, -2.1, .07, 2.6, .07, 0xd8b04a); boite(T, m, uc + q[0] + .75, 30.2, -2.1, 1.4, .9, .04, q[1]); boite(T, m, uc + q[0] + .75, 30.2, -2.12, .4, .4, .05, 0xffd34d); });
    var B = m.base, yt = B + 10.02; for (i = 0; i < 4; i++) { } var Ft = { ox: m.ox, oz: m.oz, ux: m.ux, uz: m.uz, kx: m.kx, kz: m.kz };
    [[0, -1, uc, -.04], [0, 1, uc, 5.04], [-1, 0, uc - 2.54, 2.5], [1, 0, uc + 2.54, 2.5]].forEach(function (s) { var l = s[0] ? 1 : 0, y0 = B + 1, P = function (o, y) { return l ? vers(Ft, s[2], y, 2.5 + o) : vers(Ft, uc + o, y, s[3]); }; quad(T, 0, P(-2.5, y0), P(2.5, y0), P(2.5, yt), P(-2.5, yt), nor(Ft, s[0], 0, s[1]), 0xf4ead2, .95); });
    boite(T, m, uc, yt + .05, 2.5, 5.7, .4, 5.7, 0xffffff); boite(T, m, uc, B + 4.2, 2.5, 5.4, .3, 5.4, 0xffffff); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q, n, L) { var s = L[(n + 1) % 4], h = vers(m, uc, yt + 5.4, 2.5); quad(T, 2, vers(m, uc + q[0] * 2.9, yt + .2, 2.5 + q[1] * 2.9), vers(m, uc + s[0] * 2.9, yt + .2, 2.5 + s[1] * 2.9), h, h, nor(m, (q[0] + s[0]) / 2, .5, (q[1] + s[1]) / 2), ARDOISE); }); boite(T, m, uc, yt + 6, 2.5, .1, 1.6, .1, 0xffd34d); boite(T, m, uc, yt + 6.4, 2.5, .7, .1, .1, 0xffd34d);
    // le parc : jeux, bancs, bac à sable, trampoline
    T = tas(-325, -238); F = ici(-325, -235); boite(T, F, -1.6, 23.2, 0, 1.2, .12, 1.2, 0xe8453a); [[-2.1, -.5], [-1.1, -.5], [-2.1, .5], [-1.1, .5]].forEach(function (q) { boite(T, F, q[0], 23.2, q[1], .12, 2.4, .12, 0xffc23b); }); for (i = 0; i < 5; i++) boite(T, F, -2.3 - .1 * (4 - i), 22.3 + i * .22, 0, .08, .06, .9, 0x2f7ad0); quad(T, 0, vers(F, -1, 23.2, -.45), vers(F, -1, 23.2, .45), vers(F, 1.8, 22.15, .45), vers(F, 1.8, 22.15, -.45), nor(F, .4, .9, 0), 0x3aa0f0); [-.5, .5].forEach(function (k) { quad(T, 0, vers(F, -1, 23.2, k), vers(F, 1.8, 22.12, k), vers(F, 1.8, 22.4, k), vers(F, -1, 23.55, k), nor(F, 0, 0, k), 0x2f7ad0); }); rond3(T, F, -1.6, 25, 0, 1, .02, 1, 0xffc23b, 6);
    F = ici(-339.5, -238.5); boite(T = tas(-340, -238), F, 0, 24.8, 0, 4, .14, .14, 0xe8453a); [-2, 2].forEach(function (u) { boite(T, F, u, 23.4, -.6, .12, 2.9, .12, 0xffc23b); boite(T, F, u, 23.4, .6, .12, 2.9, .12, 0xffc23b); }); 
    T = tas(-314, -235); F = ici(-313.5, -235.5); rond3(T, F, 0, 22.35, 0, 1.75, 1.75, .3, 0x2f5ab0, 12); rond3(T, F, 0, 22.53, 0, 1.45, 1.45, .06, 0x1c2030, 12); enseigne(ici(-313.5, -232.6), 0, 22.7, 0, .4, 'TRAMPOLINE : SAUTE !', 0x2f5ab0, '#ffe04a', 3.2);
    [[-334.5, -258, PI / 2], [-330, -243.4, 0], [-322, -243.4, 0], [-334.4, -250, PI / 2], [-318.5, -246.8, PI]].forEach(function (q) { banc(tas(q[0], q[1]), q[0], q[1], q[2]); });
    // l'arrêt des bus
    T = tas(-250, -240); F = ici(-249, -238); for (i = 0; i < 2; i++) { var zz = -244.5 + i * 6; [-255, -250, -245].forEach(function (xx) { boite(T, ici(xx, zz + .5), 0, 23.6, 0, .16, 3.2, .16, 0x30343c); }); boite(T, ici(-250, zz + .5), 0, 25.3, 0, 12, .2, 3, 0x2f9ad0); boite(T, ici(-250, zz + .5), 0, 25.42, 0, 11.6, .06, 2.6, 0xbfe8fa); banc(T, -252.5, zz + .8, 0); banc(T, -247.5, zz + .8, 0); enseigne(ici(-256.02, zz + .5, -PI / 2), 0, 25.3, -.06, .34, i ? 'QUAI 2 - PLAGE' : 'QUAI 1 - GRAND CIRCUIT', 0x1c4a7a, '#ffffff', 2.7); }
    autobus(T, ici(-250, -241.2, PI / 2)); enseigne(ici(-259.4, -238.5, -PI / 2), 0, 25.6, 0, .9, 'GARE DES BUS', 0x1c4a7a, '#ffffff'); boite(T, ici(-259.3, -238.5, -PI / 2), 0, 25.6, 0, 7.4, 1.1, .12, 0xffffff); [-3.4, 3.4].forEach(function (u) { boite(T, ici(-259.3, -238.5, -PI / 2), u, 23.6, 0, .16, 3.4, .16, 0x30343c); });
    // le grand panneau d'entrée, au bord de la route
    T = tas(-262, -182); F = ici(-256.5, -183.5, .35); [-4.1, 4.1].forEach(function (u) { boite(T, F, u, 23.9, 0, .3, 4.4, .3, 0x8a5c32); }); boite(T, F, 0, 25, 0, 8, 1.9, .18, 0xffffff); enseigne(F, 0, 25.3, -.12, 1, 'CHOOPS-SUR-MER', 0x1c6fb0, '#ffffff', 7.6); enseigne(F, 0, 24.5, -.12, .5, 'Port, plages, glaces et bonne humeur', 0x1c6fb0, '#ffe04a', 7.6); enseigne(F, 0, 25.3, .12, 1, 'CHOOPS-SUR-MER', 0x1c6fb0, '#ffffff', -7.6); bac(T, -256.5, -185.4, 6, 1);
    F = ici(-233, -153.6, PI); T = tas(-233, -154); boite(T, F, 0, 24.3, 0, .2, 2.8, .2, 0x8a5c32); enseigne(F, 0, 25.4, -.1, .8, 'CHOOPS-SUR-MER >>', 0x1c6fb0, '#ffffff', 5); enseigne(F, 0, 25.4, .1, .8, 'CHOOPS-SUR-MER', 0x1c6fb0, '#ffffff', -5);
    // les panneaux du port
    F = ici(-399, -298.7); T = tas(-399, -299); boite(T, F, 0, 25.2, -.05, 7.4, 1, .1, 0xffffff); enseigne(F, 0, 25.2, -.12, .86, 'MARCHÉ AUX POISSONS', 0x1f6a8a, '#ffffff', 7.1);
    [[-402, 1], [-396, -1]].forEach(function (q) { for (z = -309.5; z <= -302; z += 1.1) { if (abs(z + 305.5) < .9) continue; T = tas(q[0], z); F = ici(q[0] + .5, z); boite(T, F, 0, 23.06, 0, 1, .12, 1, 0xdff4ff); for (i = 0; i < 3; i++) { var fc = [0xff8a5a, 0x7ab0d8, 0xc8d4e0, 0xffc23b, 0xe8607a][bas(r() * 5)]; boite(T, F, -.28 + i * .28, 23.2, 0, .18, .16, .5, fc); boite(T, F, -.28 + i * .28, 23.2, -.32, .12, .2, .12, fc); } } });
    // la grue du port
    F = ici(-406, -281, PI / 2); T = tas(-406, -281); boite(T, F, 0, 22.5, 0, 2.6, 1, 2.6, 0xf0b429); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { boite(T, F, q[0] * .7, 27, q[1] * .7, .18, 9, .18, 0xf0b429); }); for (i = 0; i < 7; i++) { boite(T, F, 0, 23.6 + i * 1.3, -.7, 1.5, .12, .12, 0xd89a1a); boite(T, F, 0, 23.6 + i * 1.3, .7, 1.5, .12, .12, 0xd89a1a); boite(T, F, .7, 24.2 + i * 1.2, 0, .12, .12, 1.5, 0xd89a1a); boite(T, F, -.7, 24.2 + i * 1.2, 0, .12, .12, 1.5, 0xd89a1a); }
    boite(T, F, 0, 32, 0, 2, 1.6, 2, 0xe85a2a); boite(T, F, 0, 32.1, 1.02, 1.6, .9, .06, 0x9fd8ea); boite(T, F, 0, 33.2, 5, .7, .5, 13, 0xf0b429); boite(T, F, 0, 33.2, -3, 1.4, 1.2, 2, 0x50565e); boite(T, F, 0, 30.4, 10.5, .06, 5.4, .06, 0x30343c); boite(T, F, 0, 27, 10.5, 1.6, 1.4, 1.6, 0xa8703a); boite(T, F, 0, 27, 10.5, 1.64, .16, 1.64, 0x5a3a1e);
    [[-416, -311.8, .2, 0x2f7ad0, 0xffffff], [-421, -306.2, PI + .1, 0xd23b3b, 0xffe04a], [-417, -299.8, 0, 0x3f9a5a, 0xffffff], [-423, -294, PI, 0xf4f4f4, 0x2f7ad0], [-418, -282, PI / 2, 0xffc23b, 0x8a3a2a], [-436, -276, .8, 0x7a4ab8, 0xffffff]].forEach(function (q) { barque(tas(q[0], q[1]), ici(q[0], q[1], q[2]), q[3], q[4]); });
    for (z = -316; z <= -272; z += 4) { T = tas(-411.6, z); rond3(T, ici(-411.4, z), 0, 22.3, 0, .2, .26, .6, 0x30343c, 6); }
    // la marelle et la barrière de l'école, les vélos, la boîte aux lettres
    for (x = -302; x <= -275; x += 2) { T = tas(x, -250); F = ici(x + 1, -250.4); boite(T, F, 0, 22.85, 0, 2, .08, .08, 0x2f7ad0); boite(T, F, 0, 22.3, 0, 2, .08, .08, 0x2f7ad0); [-.8, -.3, .3, .8].forEach(function (u, n) { boite(T, F, u, 22.5, 0, .12, 1, .08, [0xe8453a, 0xffc23b, 0x3f9a5a, 0x2f7ad0][n]); }); }
    F = ici(-357.6, -286.4); T = tas(-357, -286); boite(T, F, 0, 22.9, 0, .7, 1.2, .5, 0xffd23b); boite(T, F, 0, 23.15, -.26, .46, .08, .03, 0x1c3f8a); boite(T, F, 0, 22.2, 0, .3, .5, .3, 0x30343c);
    [[-330, -285.8, .3, 0xd23b3b], [-328.8, -285.8, .3, 0x3f9a5a], [-289, -285.7, -.2, 0x2f7ad0]].forEach(function (q) { velo(tas(q[0], q[1]), ici(q[0], q[1], q[2]), q[3]); });
    // les devantures : étals de fruits, fleurs, cornet de glace géant, bretzel, pompe
    var e = PAR.epicerie; T = tas(-290, -274); [1.5, 3, 6.8, 8.4].forEach(function (u, n) { if (u > e.pu - .8 && u < e.pu + e.pl + .8) return; boite(T, e, u, 22.5, -.7, 1.3, .5, .8, 0xa8703a); for (i = 0; i < 8; i++) boite(T, e, u - .45 + (i % 4) * .3, 22.85, -.9 + bas(i / 4) * .36, .24, .24, .24, [0xe8453a, 0xff9a2a, 0x6fb03a, 0xffd23b][n]); });
    var f = PAR.fleuriste; T = tas(-331, -286); [1, 2.4, 6.4, 7.8].forEach(function (u) { if (u > f.pu - .7 && u < f.pu + f.pl + .7) return; rond3(T, f, u, 22.3, -.7, .28, .36, .6, 0x8a9aa8, 8); for (i = 0; i < 6; i++) { var an = i * 1.05; boite(T, f, u + cos(an) * .22, 22.8 + (i % 2) * .16, -.7 + sin(an) * .22, .2, .22, .2, [0xff6a9a, 0xffd23b, 0xffffff, 0xc86ae0, 0xe8453a, 0xff9ad0][i]); } });
    var g = PAR.glacier; T = tas(-277, -286); rond3(T, g, g.W - 1.2, 23, -1.1, .05, .5, 1.6, 0xe8a860, 8); rond3(T, g, g.W - 1.2, 24.05, -1.1, .55, .4, .5, 0xffb0d0, 8); rond3(T, g, g.W - 1.2, 24.5, -1.1, .42, .1, .5, 0xfff4d0, 8); boite(T, g, g.W - 1.2, 24.85, -1.1, .2, .2, .2, 0xd23b3b);
    var ga = PAR.garage; T = tas(-262, -255); [1.4, 2.8].forEach(function (u) { boite(T, ga, u, 23, -.9, .8, 2, .6, 0xe85a2a); boite(T, ga, u, 23.5, -1.22, .5, .4, .04, 0x26323e); boite(T, ga, u, 24.1, -.9, .9, .2, .7, 0xffffff); });
    voiture(T, ici(-250, -253.6, PI / 2), 0xffd23b, 2); [0, 1, 2].forEach(function (n) { rond3(T, ga, 12.6, 22.2 + n * .34, 3, .5, .5, .3, 0x1c1e24, 10); });
    // la statue de l'enfant-poisson de l'école ? non : un simple mât avec un drapeau
    T = tas(-288, -227); boite(T, ici(-303.5, -230.4), 0, 25, 0, .1, 6, .1, 0xc8ccd4); boite(T, ici(-302.6, -230.4), 0, 27.5, 0, 1.7, 1, .05, 0xffc23b); boite(T, ici(-302.6, -230.4), 0, 27.5, 0, .5, .5, .07, 0x2f7ad0);
    // la ruelle des Chats : une fresque, des pots de fleurs, une plaque
    F = ici(-306.93, -267.5, PI / 2); T = tas(-307, -267); boite(T, F, 0, 24.2, 0, 7, 3, .04, 0xffe9c4); [[-2.1, 0xe8953a, 1], [0, 0x3a3a44, .8], [2.1, 0xe8a0b8, 1.1]].forEach(function (q) { var u = q[0], e2 = q[2], B4 = function (a, b4, w2, h2, c, k) { boite(T, F, u + a * e2, 24.1 + b4 * e2, -(k || .03), w2 * e2, h2 * e2, .04, c); }; B4(0, 0, 1.4, 1.1, q[1]); B4(-.5, .7, .36, .5, q[1]); B4(.5, .7, .36, .5, q[1]); B4(-.32, .12, .3, .34, 0xffffff, .05); B4(.32, .12, .3, .34, 0xffffff, .05); B4(-.28, .1, .14, .26, 0x14101c, .07); B4(.36, .1, .14, .26, 0x14101c, .07); B4(0, -.14, .16, .1, 0xff8aa0, .06); B4(-.75, -.16, .5, .05, 0xfff4e0, .06); B4(.75, -.16, .5, .05, 0xfff4e0, .06); });
    enseigne(ici(-306.94, -262.9, PI / 2), 0, 24.9, -.02, .36, 'RUELLE DES CHATS', 0x1c3f7a, '#ffffff', 2.4); enseigne(ici(-306, -272.96, 0), 0, 25.4, 0, .3, 'RUELLE DES CHATS', 0x1c3f7a, '#ffffff', 2.4);
    for (z = -271; z <= -252; z += 3.1) { T = tas(-305, z); rond3(T, ici(-304.45, z), 0, 22.24, 0, .24, .32, .48, 0xc87a4a, 8); for (i = 0; i < 5; i++) boite(T, ici(-304.45, z), cos(i * 1.26) * .2, 22.62 + (i % 2) * .16, sin(i * 1.26) * .2, .22, .24, .22, [0xe8486a, 0xffd23b, 0x5a9a3a, 0xffffff, 0xc86ae0][i]); }
    [[-316.08, -256, PI / 2, 'AU VOLEUR ? NON, AU PEINTRE !', 0x8a4a9a]].forEach(function (q) { enseigne(ici(q[0], q[1], -PI / 2), 0, 24.4, 0, .6, q[3], q[4], '#ffe9c4', 4.8); });
    // les guirlandes de lumières au-dessus de la Grande Rue, de la ruelle et de la place
    var GC = [0xffe08a, 0xff6a6a, 0x7ce08a, 0x7cc8ff, 0xffb04a];
    var guir = function (x0, y0, z0, x1, y1, z1, n, creux) { for (var j = 0; j <= n; j++) { var t = j / n; lueur(ici(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t), 0, y0 + (y1 - y0) * t - sin(t * PI) * creux, 0, .17, .2, .17, GC[j % 5]); } };
    for (x = -384; x <= -276; x += 9) { if (abs(x + 352) < 6 || x > -326 && x < -292) continue; guir(x, 29, -287, x, 29, -273, 14, 1.4); }
    guir(-326, 30, -287, -326, 30, -273, 14, 1.2); guir(-292, 30, -287, -292, 30, -273, 14, 1.2); for (z = -271; z <= -252; z += 5) guir(-308, 25.8, z, -304, 25.8, z, 6, .5);
    [[-326, -299], [-326, -315], [-292, -299], [-292, -315]].forEach(function (q) { guir(q[0], 28, q[1], -309, 26.6, -300, 18, 1.6); });
    var ar = PAR.arcade, ci = PAR.cinema; for (i = 0; i < 26; i++) lueur(ar, i * .5 + .2, 26.5, -.2, .2, .2, .2, i % 2 ? 0xff4fd8 : 0x7cf0ff); for (i = 0; i < 30; i++) { lueur(ci, 5.2 + i * .5, 29.8, -.3, .2, .2, .2, i % 2 ? 0xffe08a : 0xff6a4a); lueur(ci, 5.2 + i * .5, 27.4, -.3, .2, .2, .2, i % 2 ? 0xff6a4a : 0xffe08a); }
    T = tas(-260, -280); [[2.6, 0x3a8ad0, 'KRAK 2 : LE RETOUR'], [22.4, 0xe8953a, 'LE POULPE FACTEUR']].forEach(function (q) { boite(T, ci, q[0], 24.6, -.1, 3, 3.4, .16, 0xffd34d); boite(T, ci, q[0], 24.8, -.19, 2.6, 2.6, .04, q[1]); rond3(T, ci, q[0], 24.7, -.3, .6, .5, 1, 0xf4c0d0, 8); [-.3, .3].forEach(function (u) { boite(T, ci, q[0] + u, 24.9, -.85, .24, .3, .08, 0xffffff); boite(T, ci, q[0] + u, 24.88, -.9, .12, .16, .06, 0x14101c); }); enseigne(ci, q[0], 23.25, -.2, .34, q[2], 0x1a1030, '#ffd34d', 2.7); });
  }
  function velo(T, F, c) { [-.5, .5].forEach(function (k) { [0, 1, 2, 3].forEach(function (i) { var a = i * PI / 4; boite(T, F, 0, 22.36 + sin(a) * .3, k + cos(a) * .3, .05, .16, .16, 0x1c1e24); boite(T, F, 0, 22.36 - sin(a) * .3, k - cos(a) * .3, .05, .16, .16, 0x1c1e24); }); }); boite(T, F, 0, 22.62, 0, .06, .08, .9, c); boite(T, F, 0, 22.75, -.28, .06, .5, .06, c); boite(T, F, 0, 22.8, .42, .06, .7, .06, c); boite(T, F, 0, 23.02, -.28, .16, .08, .28, 0x2a2230); boite(T, F, 0, 23.14, .42, .56, .06, .06, 0x30343c); }
  function autobus(T, F) { var y = 22, i; boite(T, F, 0, y + 1.6, 0, 2.3, 2.2, 7.6, 0xf0b429); boite(T, F, 0, y + .5, 0, 2.2, .3, 7.4, 0x30343c); boite(T, F, 0, y + 2, 0, 2.34, .8, 6.8, 0x26323e); for (i = -3; i <= 3; i++) boite(T, F, 0, y + 2, i, 2.37, .84, .12, 0xf0b429); boite(T, F, 0, y + 1.9, 3.82, 2, 1.2, .06, 0x26323e); boite(T, F, 0, y + 2.76, 0, 2.1, .14, 7.2, 0xffffff); [-1, 1].forEach(function (s) { [-2.4, 2.4].forEach(function (k) { boite(T, F, s * 1.05, y + .42, k, .3, .84, .6, 0x1c1e24); boite(T, F, s * 1.05, y + .42, k, .3, .6, .84, 0x1c1e24); }); boite(T, F, s * .8, y + .9, 3.84, .36, .24, .06, 0xfff6d0); }); }
  // =====================================================================================
  //  6. L'INTÉRIEUR DES COMMERCES (dessiné seulement quand on est tout près)
  // =====================================================================================
  var MURS = { cafe: 0xf2d6a8, cafeport: 0xcfe6f2, boulangerie: 0xffe9c4, glacier: 0xffd8e6, fleuriste: 0xdff0d0, librairie: 0xd8c4a0, jouets: 0xbfe4ff, epicerie: 0xf4eccc, coiffeur: 0xf0d8ea, garage: 0xd4d8de, arcade: 0x2a1c56, poste: 0xffe9a0, mairie: 0xf4ead2, ecole: 0xe4f0d8, cinema: 0x3a1420 };
  function dedans(b, T, v, r) { b.T = T;
    var w = b.W, D = b.D, t = b.dans, c = MURS[t] || 0xf4ead2, i, u, y, k, e = .05, arr = D - 1, C5 = [0xe8453a, 0xffc23b, 0x3f9a5a, 0x2f7ad0, 0xc86ae0, 0xff8a3d];
    quad(T, 0, vers(b, 1, 22, arr - e), vers(b, w - 1, 22, arr - e), vers(b, w - 1, 26, arr - e), vers(b, 1, 26, arr - e), nor(b, 0, 0, -1), c, .85);
    quad(T, 0, vers(b, 1 + e, 22, 1), vers(b, 1 + e, 22, arr), vers(b, 1 + e, 26, arr), vers(b, 1 + e, 26, 1), nor(b, 1, 0, 0), c, .85); quad(T, 0, vers(b, w - 1 - e, 22, 1), vers(b, w - 1 - e, 22, arr), vers(b, w - 1 - e, 26, arr), vers(b, w - 1 - e, 26, 1), nor(b, -1, 0, 0), c, .85);
    var lam = t === 'arcade' || t === 'cinema' ? 0x1a1030 : b.ec || 0x9a6a3a; boite(T, b, w / 2, 22.5, arr - .08, w - 2, 1, .06, lam); boite(T, b, w / 2, 23.03, arr - .1, w - 2, .08, .12, 0xfff4e0); [1.08, w - 1.08].forEach(function (q) { boite(T, b, q, 22.5, D / 2, .06, 1, D - 2, lam); boite(T, b, q, 23.03, D / 2, .12, .08, D - 2, 0xfff4e0); });
    // les affiches aux murs
    var AF = { cafe: ['CHOCOLAT CHAUD : 5 PIÈCES', 'LE SUCRE EST GENTIL'], cafeport: ['SOUPE DE COQUILLETTES', 'ICI, LES CRABES PAIENT DOUBLE'], boulangerie: ['CROISSANTS TOUT CHAUDS', 'PAIN DU JOUR (ET DE LA NUIT)'], glacier: ['8 PARFUMS, 0 LÉGUME', 'LÉCHER VITE, ÇA COULE'], fleuriste: ['DITES-LE AVEC DES FLEURS', 'NE PAS MANGER LES ROSES'], librairie: ['CHUT ! LES LIVRES DORMENT', 'LIRE, C\'EST VOYAGER ASSIS'], jouets: ['ON PEUT TOUCHER !', 'GRANDS ENFANTS ACCEPTÉS'], epicerie: ['CAROTTES DE COURSE', 'PROMO SUR LES CORNICHONS'], coiffeur: ['BROSSE, COUPE ET RIRES', 'POUX INTERDITS'], arcade: ['MEILLEUR SCORE : MAMIE', 'ATTRAPE L\'ÉTOILE !'], poste: ['1 LETTRE = 1 SOURIRE', 'TIMBRES À LA FRAISE'], garage: ['ON RÉPARE TOUT, MÊME LES GRILLE-PAIN', 'NE PAS KLAXONNER, ON DORT'], mairie: ['LIBERTÉ, ÉGALITÉ, CHOCOLAT', 'BIENVENUE CHEZ VOUS'], ecole: ['A COMME ANANAS', 'LA RÉCRÉ, C\'EST SACRÉ'], cinema: ['POP-CORN FRAIS', 'CHUT, LE FILM COMMENCE'] }[t];
    if (AF) { var c1 = pt(b, 1.14, D * .42), c2 = pt(b, w - 1.14, D * .42), y1 = cap(b); [[c1, y1 - PI / 2, 0], [c2, y1 + PI / 2, 1]].forEach(function (q) { if (!q[2] && (t === 'cafe' || t === 'cafeport' || t === 'coiffeur')) return; boite(T, ici(q[0].x, q[0].z, q[1]), 0, 25.1, .05, 3.7, .56, .06, 0xfff4e0); enseigne(ici(q[0].x, q[0].z, q[1]), 0, 25.1, 0, .45, AF[q[2]], q[2] ? 0x7a2a4a : 0x24506a, '#fff4c8', 3.6); }); }
    var B = function (u1, y1, k1, a, h, d, co, m) { boite(T, b, u1, y1, k1, a, h, d, co, m); };
    var etagere = function (u0, u1, k0, n, f) { for (var j = 0; j < n; j++) { B((u0 + u1) / 2, 23 + j * .9, k0, u1 - u0, .08, .5, 0x8a5c32); for (var q = u0 + .25; q < u1 - .1; q += .42) f(q, 23.05 + j * .9, k0, j); } B(u0, 23.4, k0, .08, 2.8, .5, 0x6a4424); B(u1, 23.4, k0, .08, 2.8, .5, 0x6a4424); };
    var plateau = function (co) { B(w / 2, 23.04, D - 3.5, w - 3 + .1, .1, 1.16, co); };   // le dessus du comptoir
    var tab = function (u1, k1, co) { rond3(T, b, u1, 22.8, k1, .5, .5, .07, 0xf7f2e8, 10); B(u1, 22.4, k1, .08, .8, .08, 0x30343c); [-.85, .85].forEach(function (q) { B(u1 + q, 22.48, k1, .44, .08, .44, co); B(u1 + q, 22.24, k1, .1, .46, .1, 0x30343c); B(u1 + q * 1.24, 22.84, k1, .07, .6, .44, co); }); B(u1, 22.92, k1, .14, .16, .14, 0xffffff); };
    if (t === 'cafe' || t === 'cafeport') {
      plateau(0x6a4424); etagere(2, w - 2, arr - .4, 3, function (q, yy, kk, j) { B(q, yy + .16, kk, .16, .3, .16, j === 1 ? 0xffffff : C5[bas(r() * 6)]); }); tab(2.6, 4.4, t === 'cafe' ? 0xc23a2a : 0x2f6fae); tab(w - 2.6, 4.4, t === 'cafe' ? 0xc23a2a : 0x2f6fae); 
      B(w - 2.8, 23.5, D - 3.4, .9, .8, .6, 0xc8ccd4); B(w - 2.8, 23.95, D - 3.4, .7, .1, .5, 0xd23b3b); B(3, 23.25, D - 3.5, .8, .3, .5, 0xffe9c4); [2.8, 3.05, 3.3].forEach(function (q) { B(q, 23.46, D - 3.5, .18, .14, .3, 0xc87a34); });
      if (t === 'cafeport') { rond3(T, b, 1.3, 24.6, 4, .1, .1, .1, 0xffffff); for (i = 0; i < 10; i++) { var a = i / 10 * TAU; B(1.12, 24.6 + sin(a) * .5, 5 + cos(a) * .5, .12, .3, .3, i % 2 ? 0xffffff : 0xd23b3b); } } else { B(1.12, 24.6, 5, .06, 1, 1.4, 0x8a5c32); B(1.16, 24.6, 5, .06, .8, 1.2, 0x6fb0d8); B(1.2, 24.4, 5, .05, .3, 1.2, 0x3f8a4a); }
    } else if (t === 'boulangerie') {
      plateau(0xf4e2c0); etagere(2, w - 2, arr - .4, 3, function (q, yy, kk, j) { if (j === 0) B(q, yy + .14, kk, .34, .22, .4, 0xc87a34); else if (j === 1) B(q, yy + .35, kk, .14, .7, .14, 0xe0a050); else B(q, yy + .1, kk, .3, .16, .3, 0xe8b060); });
      for (i = 0; i < 5; i++) { B(2.8 + i * 1.1, 23.2, D - 3.5, .5, .22, .5, [0xffffff, 0xf28ab0, 0x6a3a1e, 0xffe27a, 0xb8e08a][i]); B(2.8 + i * 1.1, 23.36, D - 3.5, .14, .12, .14, 0xd23b3b); } B(1.6, 22.5, 3, .8, 1, .8, 0xa8703a); [0, 1, 2, 3].forEach(function (n) { B(1.4 + (n % 2) * .3, 23.3, 2.8 + (n > 1 ? .35 : 0), .13, 1.1, .13, 0xe0a050); });
    } else if (t === 'glacier') {
      plateau(0xffffff); for (i = 0; i < 6; i++) { var cg = [0xf28ab0, 0x7ad4c0, 0xfff0c0, 0x6a3a1e, 0xb890e8, 0xffa84a][i]; B(2.6 + i * .95, 23.12, D - 3.6, .8, .14, .8, 0xd8e4ea); rond3(T, b, 2.6 + i * .95, 23.28, D - 3.6, .32, .16, .26, cg, 8); } etagere(2, w - 2, arr - .4, 2, function (q, yy, kk) { rond3(T, b, q, yy + .25, kk, .04, .16, .4, 0xe8a860, 6); }); tab(2.4, 4.2, 0x74d4d0); tab(w - 2.4, 4.2, 0xf28ab0);
    } else if (t === 'fleuriste') {
      plateau(0x8ab870); for (i = 0; i < 9; i++) { u = i < 5 ? 1.5 : w - 1.5; k = 2 + (i % 5) * 1.3; rond3(T, b, u, 22.3, k, .26, .34, .6, i % 2 ? 0xc87a4a : 0x8a9aa8, 8); for (y = 0; y < 5; y++) { a = y * 1.26; B(u + cos(a) * .2, 22.9 + (y % 2) * .2, k + sin(a) * .2, .2, .22, .2, C5[(i + y) % 6]); B(u, 22.7, k, .3, .2, .3, 0x4f9a3a); } } etagere(2, w - 2, arr - .4, 2, function (q, yy, kk) { B(q, yy + .1, kk, .24, .2, .24, 0xc87a4a); B(q, yy + .32, kk, .26, .26, .26, C5[bas(r() * 6)]); });
    } else if (t === 'librairie') {
      plateau(0x6a4424); etagere(2, w - 2, arr - .4, 3, function (q, yy, kk) { for (var z = -.12; z < .2; z += .13) B(q + z, yy + .26, kk, .1, .42 + r() * .16, .3, C5[bas(r() * 6)]); }); for (k = 3; k <= 6; k++) for (i = 0; i < 5; i++) { B(2.03, 22.5, k + .1 + i * .19, .06, .5, .14, C5[bas(r() * 6)]); B(2.03, 23.5, k + .1 + i * .19, .06, .6, .14, C5[bas(r() * 6)]); } B(w - 2.6, 22.5, 3.6, 1.1, .5, 1.1, 0xd23b3b); B(w - 2.1, 22.9, 3.6, .24, 1, 1.1, 0xd23b3b); B(w - 2.6, 22.02, 5.6, 2.4, .04, 2, 0x8a3a5a); [0, 1, 2].forEach(function (n) { B(w - 2.8, 22.08 + n * .1, 5.6, .5, .1, .36, C5[n]); });
    } else if (t === 'jouets') {
      plateau(0xff8a3d); etagere(2, w - 2, arr - .4, 3, function (q, yy, kk, j) { var q2 = C5[bas(r() * 6)]; if (j === 1) { B(q, yy + .16, kk, .24, .26, .2, 0xa86a3a); B(q, yy + .38, kk, .2, .2, .18, 0xa86a3a); } else B(q, yy + .17, kk, .28, .3, .28, q2); });
      [0, 1, 2, 3, 4, 5].forEach(function (n) { B(1.5 + (n > 2 ? .5 * (n - 3) : n * .5), 22.22 + (n > 2 ? .44 : 0), 2.6, .44, .44, .44, C5[n]); }); B(w - 2.2, 22.9, 3.6, .9, 1, .7, 0xa86a3a); B(w - 2.2, 23.75, 3.6, .8, .7, .7, 0xa86a3a); [-.3, .3].forEach(function (q) { B(w - 2.2 + q, 24.15, 3.6, .24, .24, .16, 0x8a5228); B(w - 2.2 + q * .6, 23.85, 3.22, .1, .12, .04, 0x14101c); }); B(w - 2.2, 23.64, 3.2, .3, .22, .1, 0xe8c090); [2, 4, 6].forEach(function (n) { B(w / 2 - 2 + n * .6, 25.3, 4 + n % 4, .06, 1.2, .02, 0xffffff); B(w / 2 - 2 + n * .6, 24.6, 4 + n % 4, .9, .1, .5, C5[n % 6]); B(w / 2 - 2 + n * .6, 24.6, 4 + n % 4, .16, .16, 1, C5[n % 6]); });
    } else if (t === 'epicerie') {
      plateau(0x3a9a4a); etagere(2, w - 2, arr - .4, 3, function (q, yy, kk) { rond3(T, b, q, yy + .18, kk, .13, .13, .34, C5[bas(r() * 6)], 6); }); [1.6, w - 1.6].forEach(function (q, n) { for (k = 2.4; k < 7; k += 1.2) { B(q, 22.4, k, .9, .5, 1, 0xa8703a); for (i = 0; i < 6; i++) B(q - .24 + (i % 2) * .4, 22.76, k - .3 + bas(i / 2) * .3, .26, .26, .26, [0xe8453a, 0xff9a2a, 0x6fb03a, 0xffd23b][(bas(k) + n) % 4]); } });
    } else if (t === 'coiffeur') {
      [2.5, 5, 7.4].forEach(function (q, n) { if (q > w - 1.2) return; B(1.1, 24.2, q, .06, 1.5, 1.2, 0xd8b04a); B(1.15, 24.2, q, .05, 1.3, 1, 0xcfeaf4); B(1.4, 23, q, .5, .1, 1.2, 0xffffff); B(2.6, 22.6, q, .7, .16, .7, 0x2f3444); B(2.95, 23, q, .14, .8, .7, n % 2 ? 0xff9ad5 : 0xd23b3b); rond3(T, b, 2.6, 22.28, q, .3, .1, .5, 0xc8ccd4, 8); }); B(6.5, 23.04, D - 2.5, 4, .1, 1.1, 0xff9ad5); etagere(5, w - 1.4, arr - .3, 2, function (q, yy, kk) { B(q, yy + .18, kk, .14, .32, .14, C5[bas(r() * 6)]); });
    } else if (t === 'garage') {
      voiture(T, vb(b, 9.5, 6.6, PI / 2), 0xd23b3b, 0); B(9.5, 22.06, 6.6, 5.4, .08, 3, 0x50565e); B(w / 2, 22.9, arr - .5, w - 4, .12, .8, 0x8a5c32); for (i = 0; i < 9; i++) B(3 + i, 24.3 + (i % 3) * .2, arr - .1, .12, .7, .08, i % 2 ? 0xc8ccd4 : 0xe85a2a); B(3, 23.2, arr - .6, 1, .5, .5, 0xd23b3b); [0, 1, 2, 3].forEach(function (n) { rond3(T, b, 1.8, 22.2 + n * .34, 9.8, .5, .5, .3, 0x1c1e24, 10); }); rond3(T, b, 3.2, 22.5, 10.2, .36, .36, 1, 0x2f7ad0, 8);
    } else if (t === 'arcade') {
      for (i = 0; i < 8; i++) { u = i < 4 ? 1.7 : w - 1.7; k = 2.8 + (i % 4) * 1.9; var s = i < 4 ? 1 : -1, cc = C5[i % 6]; B(u, 23, k, .9, 2, 1, cc); B(u + s * .2, 22.9, k, .9, .2, .9, 0x1a1236); B(u - s * .1, 24.2, k, .7, .5, 1, 0x1a1236); lueur(b, u + s * .46, 23.55, k, .05, .6, .76, [0x7cf0ff, 0xff8ae0, 0xb0ff8a, 0xffe08a][i % 4]); lueur(b, u + s * .27, 24.2, k, .04, .26, .8, 0xff4fd8); B(u + s * .6, 23.06, k - .15, .06, .16, .06, 0xd23b3b); } B(w / 2, 22.6, arr - .7, 3, 1.2, .9, 0x4a2a8a); lueur(b, w / 2, 25, arr - .12, 5, .12, .06, 0x7cf0ff); lueur(b, w / 2, 24.4, arr - .12, 4, .12, .06, 0xff4fd8);
    } else if (t === 'poste') {
      plateau(0xffd23b); etagere(2, w - 2, arr - .4, 3, function (q, yy, kk) { if (r() < .8) { B(q, yy + .17, kk, .36, .3, .36, 0xc89a5a); B(q, yy + .17, kk - .19, .08, .3, .02, 0xf4e8c8); } }); B(1.5, 22.9, 4, .8, 1.7, .8, 0xffd23b); B(1.95, 23.4, 4, .04, .1, .5, 0x1c3f8a); B(w - 1.6, 22.4, 4.6, .8, .8, .8, 0xc89a5a); B(w - 1.7, 23, 4.7, .6, .5, .6, 0xc89a5a); enseigne(b, w / 2, 25.4, arr - .1, .5, 'LETTRES - COLIS - BONJOURS', 0x1c3f8a, '#ffe04a');
    } else if (t === 'mairie') {
      B(w / 2, 23.05, D - 3.5, 9.2, .12, 1.3, 0x6a3a1e); B(w / 2, 22.04, 5, 4, .05, 9, 0xb83040); [4, w - 4].forEach(function (q) { [4, 8].forEach(function (z) { rond3(T, b, q, 24, z, .36, .3, 4, 0xffffff, 10); }); }); B(w / 2, 24.6, arr - .12, 3.4, 2, .1, 0xd8b04a); B(w / 2, 24.6, arr - .2, 3, 1.7, .06, 0x5aa8dc); B(w / 2, 24.1, arr - .24, 3, .6, .05, 0x2f6fae); B(w / 2 + .5, 24.6, arr - .26, .6, .7, .04, 0xffffff); [6, w - 6].forEach(function (q) { B(q, 23.6, arr - .5, .08, 3.2, .08, 0xd8b04a); B(q + .4, 24.6, arr - .5, .8, .9, .05, q < 10 ? 0x2a6ad0 : 0xe8486a); }); B(w / 2 - 2.5, 23.3, D - 3.5, .5, .4, .4, 0xffffff); [2.2, w - 2.2].forEach(function (q) { B(q, 22.45, 6, .8, .1, 3, 0xa8703a); B(q, 22.2, 6, .6, .4, 2.6, 0x6a4424); });
    } else if (t === 'ecole') {
      B(13, 23.05, D - 3.5, 5.2, .1, 1.2, 0xa8703a); B(13, 24.2, arr - .12, 8, 1.8, .08, 0x2a5a44); B(13, 24.2, arr - .1, 8.3, 2.1, .06, 0x8a5c32); enseigne(b, 13, 24.5, arr - .18, .8, '2 + 2 = 22 ? NON !', 0x2a5a44, '#ffffff'); for (i = 0; i < 8; i++) { u = [4, 8, 18, 22][i % 4]; k = i < 4 ? 3.4 : 5.8; B(u, 22.78, k, 1.5, .08, .8, 0xd8a060); [-.6, .6].forEach(function (q) { B(u + q, 22.4, k, .08, .8, .6, 0x30343c); }); B(u, 22.46, k - .8, .5, .08, .5, C5[i % 6]); B(u, 22.8, k - 1.02, .5, .5, .06, C5[i % 6]); B(u + .3, 22.86, k, .4, .06, .3, 0xffffff); } rond3(T, b, 23, 23.2, D - 3, .4, .4, .5, 0x2f7ad0, 10);
    } else if (t === 'cinema') {
      B(w / 2, 24, arr - .2, 17, 3.7, .1, 0x14101c); B(w / 2, 24, arr - .28, 16, 3.2, .04, 0xe4eefc); for (i = 0; i < 9; i++) { B(3.6 + i * 2.2, 22.3, arr - .6, .8, .1, .5, 0xd23b3b); } B(6, 23.06, 4.5, 6.2, .12, 1.2, 0xffd34d); [4.4, 5.4, 6.4].forEach(function (q) { rond3(T, b, q, 23.35, 4.5, .16, .24, .46, 0xffffff, 8); rond3(T, b, q, 23.62, 4.5, .26, .16, .16, 0xffe9a0, 8); });
      for (k = 0; k < 3; k++) for (u = 4; u <= 20; u++) if (u !== 12) B(u + .5, 23.3, 9.95 + k * 2, .84, 1, .2, 0xb82a3a);
    }
    else dedansPlus(b, t, r, B, etagere, plateau, tab, C5, arr);
    if (b.nom && t !== 'cinema' && t !== 'arcade' && t !== 'garage' && t !== 'pompiers') { boite(T, b, w / 2, 22.03, 2.2, 3, .04, 1.6, b.ec); }
    if (b.et > 1 || b.toit === 'plat') cabine(T, b, 22);
  }
  // l'ascenseur : une petite cabine dorée à côté de la porte
  function cabine(T, b, y) { rond3(T, b, b.lu + .5, y + .05, 1.55, .46, .42, .08, 0xffd34d, 12); rond3(T, b, b.lu + .5, y + .1, 1.55, .3, .3, .04, 0x5ae0ff, 12); [-.42, .42].forEach(function (q) { boite(T, b, b.lu + .5 + q, y + 1.3, 1.1, .08, 2.6, .08, 0xd8a83a); }); boite(T, b, b.lu + .5, y + 2.6, 1.3, .94, .1, .5, 0xd8a83a); boite(T, b, b.lu + .5, y + 2.36, 1.14, .5, .3, .05, 0x24406a); boite(T, b, b.lu + .5, y + 2.36, 1.1, .1, .2, .05, 0xffe04a); }
  var BO = 0x8a5c32, CL = 0xf7f2e8, FO = 0x2f3444;
  function mLit(B, u, y, k, co) { B(u, y + .25, k, 1.1, .4, 2, BO); B(u, y + .52, k, 1, .2, 1.9, CL); B(u, y + .58, k - .3, 1.04, .2, 1.3, co); B(u, y + .72, k + .7, .7, .16, .36, 0xffffff); B(u, y + .7, k + 1, 1.1, .9, .1, BO); }
  function mTable(B, u, y, k, co) { B(u, y + .76, k, 1.4, .08, .9, co || 0xd8a060); [[-.6, -.35], [.6, -.35], [-.6, .35], [.6, .35]].forEach(function (q) { B(u + q[0], y + .37, k + q[1], .08, .74, .08, BO); }); }
  function mSiege(B, u, y, k, co, s) { B(u, y + .45, k, .5, .08, .5, co); B(u, y + .22, k, .1, .44, .1, FO); B(u, y + .8, k + (s || 1) * .22, .5, .66, .06, co); }
  function mCanape(B, u, y, k, co) { B(u, y + .28, k, 2, .4, .8, co); B(u, y + .7, k + .34, 2, .6, .2, co); [-.95, .95].forEach(function (q) { B(u + q, y + .45, k, .18, .5, .8, co); }); [-.4, .4].forEach(function (q) { B(u + q, y + .54, k - .02, .7, .14, .6, CL); }); }
  function mPlante(B, u, y, k) { B(u, y + .22, k, .4, .44, .4, 0xc87a4a); B(u, y + .75, k, .5, .6, .5, 0x3f8a4a); B(u, y + 1.15, k, .34, .4, .34, 0x57a85a); }
  function mTele(B, u, y, k) { B(u, y + .3, k, 1.6, .5, .5, BO); B(u, y + 1.05, k, 1.4, .8, .1, 0x14101c); B(u, y + 1.05, k - .06, 1.26, .66, .02, 0x5ab8e8); }
  function dedansPlus(b, t, r, B, etagere, plateau, tab, C5, arr) {
    var w = b.W, D = b.D, i, k, m = w / 2, H = function (u, k0) { return !(abs(u - b.lu - .5) < 1.3 && k0 < 3); };   // H : loin de l'ascenseur
    if (t === 'logis') { B(m, 22.03, 5, w - 4, .04, 4, b.vol || 0x8a3a5a); mCanape(B, w - 2.4, 22, arr - .7, C5[(b.x0 + 999) % 6]); mTable(B, 2.4, 22, 5.2); mSiege(B, 2.4, 22, 6.1, C5[(b.z0 + 999) % 6]); mSiege(B, 2.4, 22, 4.3, C5[(b.z0 + 999) % 6], -1); B(2.4, 22.95, 5.2, .5, .2, .5, 0xffffff); B(2.4, 23.1, 5.2, .24, .16, .24, 0xd23b3b); for (i = 0; i < 3; i++) B(1.6 + i * .9, 22.5, arr - .45, .86, 1, .8, [0xffffff, 0x9ad8c8, 0xffffff][i]); B(1.6, 23.04, arr - .45, .6, .06, .5, FO); B(2.5, 24.3, arr - .3, 2.6, .8, .5, 0xffffff); mPlante(B, w - 1.6, 22, 5.6); }
    else if (t === 'hotel' || t === 'hall') { if (t === 'hotel') { plateau(0x7a2a3a); for (i = 0; i < 8; i++) { B(2.6 + i * .6, 24, arr - .12, .4, .5, .06, 0xd8a83a); B(2.6 + i * .6, 23.9, arr - .18, .08, .2, .05, 0xffffff); } } else { for (i = 0; i < 10; i++) B(2 + (i % 5) * .7, 23.4 + bas(i / 5) * .5, arr - .15, .6, .42, .12, 0xc8ccd4); mCanape(B, w - 3, 22, arr - .8, 0x2a7a6a); } B(m, 22.04, D / 2, 2.4, .05, D - 3, 0xb83040); mPlante(B, w - 1.6, 22, D - 6); mPlante(B, 1.6, 22, D - 6); if (w > 11) { mCanape(B, m + 3, 22, 5, 0xd8a83a); B(m + 3, 22.4, 3.8, 1, .08, .6, 0xffffff); } }
    else if (t === 'resto') { plateau(0xd8a060); etagere(2, w - 2, arr - .4, 2, function (q, y, k0) { B(q, y + .14, k0, .3, .24, .3, 0xffffff); }); tab(2.8, 5.2, 0xd23b3b); tab(w - 2.8, 5.2, 0xd23b3b); if (D > 11) { tab(2.8, 7.6, 0x2f7a3a); tab(w - 2.8, 7.6, 0x2f7a3a); } for (i = 0; i < 4; i++) { B(3 + i * 1.3, 23.14, D - 3.5, .8, .06, .8, 0xffffff); B(3 + i * 1.3, 23.2, D - 3.5, .64, .08, .64, i % 2 ? 0xffb02a : 0xe8453a); } }
    else if (t === 'pharmacie') { plateau(0xffffff); etagere(2, w - 2, arr - .4, 3, function (q, y, k0) { B(q, y + .16, k0, .2, .3, .2, C5[bas(r() * 6)]); B(q, y + .34, k0, .12, .06, .12, 0xffffff); }); B(1.12, 24.6, 5, .06, 1.2, .4, 0x2fa85a); B(1.12, 24.6, 5, .07, .4, 1.2, 0x2fa85a); [4, 5.4, 6.8].forEach(function (q) { mSiege(B, w - 1.6, 22, q, 0x9ad8c8); }); }
    else if (t === 'chaussures') { plateau(0x7a5ab8); etagere(2, w - 2, arr - .4, 3, function (q, y, k0) { var c = C5[bas(r() * 6)]; B(q, y + .1, k0, .16, .14, .34, c); B(q, y + .22, k0 + .1, .16, .16, .14, c); }); [3.4, 5, 6.6].forEach(function (k0, n) { B(w / 2, 22.3, k0, 2.4, .5, .6, 0xf0e6ff); B(w / 2 - .5, 22.64, k0, .24, .2, .44, C5[n]); B(w / 2 + .5, 22.64, k0, .24, .2, .44, C5[n + 2]); }); }
    else if (t === 'banque') { plateau(0xd8b04a); for (i = 1; i < w - 3; i += 2) { B(1.5 + i, 24.2, D - 3.9, .06, 2.2, .06, 0xd8b04a); } B(m, 23.6, arr - .3, 2.8, 3, .4, 0xa8b0bc); B(m, 23.6, arr - .56, 2.2, 2.4, .2, 0xc8d0dc); B(m, 23.6, arr - .72, 1, .16, .1, 0xffd34d); B(m, 23.6, arr - .72, .16, 1, .1, 0xffd34d); for (i = 0; i < 14; i++) B(1.4 + (i % 4) * .28, 22.1 + bas(i / 4) * .14, arr - .5, .26, .12, .4, 0xffc93c); B(m, 22.04, 4.5, 2, .05, 6, 0x2a4a8a); }
    else if (t === 'bijoux') { plateau(0xdff0ff); [[1.6, 4], [1.6, 5.6], [w - 1.6, 4], [w - 1.6, 5.6]].forEach(function (q, n) { B(q[0], 22.45, q[1], .9, .9, 1.1, 0x3a5a8a); B(q[0], 23, q[1], .84, .2, 1, 0xcfefff); B(q[0], 23.2, q[1], .24, .3, .24, [0xff5a8a, 0x5ae0ff, 0x7aff9a, 0xffd34d][n]); }); etagere(2, w - 2, arr - .4, 2, function (q, y, k0) { B(q, y + .1, k0, .22, .16, .22, FO); B(q, y + .24, k0, .12, .14, .12, C5[bas(r() * 6)]); }); }
    else if (t === 'surf' || t === 'voiles') { plateau(0x2f8ab8); for (i = 0; i < 6; i++) { B(1.4, 23.4, 3.2 + i * 1.05, .12, 2.6, .6, C5[i]); B(1.36, 23.4, 3.2 + i * 1.05, .14, .3, .62, 0xffffff); } if (t === 'voiles') { for (i = 0; i < 5; i++) for (k = 0; k < 2; k++) { B(w - 1.8, 22.3 + k * .4, 3.2 + i * 1.1, .7, .34, .7, k ? 0xe8d0a0 : 0xc8a870); } B(m, 24.8, 5.5, 4, .1, 1.6, 0xffffff); } else for (i = 0; i < 3; i++) { B(m - 3 + i * 3, 25, 5, 1.2, .06, 1.2, C5[i], 0); B(m - 3 + i * 3, 24.4, 5, .06, 1, .06, 0xffffff); } etagere(2, w - 2, arr - .4, 2, function (q, y, k0) { B(q, y + .14, k0, .34, .2, .3, C5[bas(r() * 6)]); }); }
    else if (t === 'peintre' || t === 'brocante') { if (t === 'peintre') { for (i = 0; i < 4; i++) { k = 3 + i * 1.5; B(w - 1.2, 24, k, .06, 1, 1.2, 0xd8b04a); B(w - 1.24, 24, k, .06, .84, 1, C5[i]); B(w - 1.28, 24, k + .2, .06, .4, .3, C5[i + 2]); } B(m, 23.3, 5, 1.6, 1.4, .08, 0xffffff); B(m, 23.4, 4.94, .8, .7, .04, 0xffa0c0); B(m - .5, 22.6, 5.2, .08, 1.4, .08, BO); B(m + .5, 22.6, 5.2, .08, 1.4, .08, BO); mTable(B, 2, 22, D - 2.4); for (i = 0; i < 5; i++) B(1.6 + i * .22, 22.95, D - 2.4, .16, .22, .16, C5[i]); } else { etagere(1.6, w - 1.6, arr - .4, 3, function (q, y, k0) { B(q, y + .06 + r() * .1, k0, .2 + r() * .16, .2 + r() * .2, .2, [0xa8703a, 0xd8b04a, 0x7a8a9a, 0x9a4a3a][bas(r() * 4)]); }); B(1.6, 23, 4.4, .7, 2, .7, 0x6a4424); B(1.6, 23.5, 4.02, .5, .5, .05, 0xfff4d8); mCanape(B, w - 2.6, 22, 5.4, 0x9a4a3a); B(m, 22.5, 4, .6, 1, .6, 0x7a8a9a); B(m, 23.2, 4, .44, .44, .44, 0x9aa6b8); } }
    else if (t === 'musee') { for (i = 0; i < 6; i++) { var mu = i % 2 ? w - 2.6 : 2.6, mk = 4 + (i >> 1) * 4; if (!H(mu, mk)) continue; B(mu, 22.5, mk, 1.2, 1, 1.2, CL); B(mu, 23.5, mk, 1, 1, 1, 0xcfefff, 0); B(mu, 23.3, mk, .5, .6, .5, [0xffd34d, 0xc8503a, 0x5ae0ff, 0x9aa6b8, 0xff8ad0, 0x7aff9a][i]); } B(m, 22.04, D / 2, 2, .05, D - 3, 0xb83040); var osb = 0xf4ecd8; B(m, 22.4, arr - 2.4, 5, .5, 2, 0x8a8278); for (i = 0; i < 6; i++) { B(m - 1.6 + i * .5, 23.6, arr - 2.4, .14, 1, .9, osb); } B(m, 24.1, arr - 2.4, 4.2, .2, .2, osb); B(m + 2.2, 24.5, arr - 2.4, 1, .7, .7, osb); B(m + 2.8, 24.2, arr - 2.4, .6, .2, .5, osb); [-1.4, 1].forEach(function (q) { B(m + q, 22.9, arr - 2.2, .16, .9, .16, osb); }); }
    else if (t === 'musique') { plateau(0x5a3a8a); B(2, 22.6, 5.4, 1.2, 1.2, 2.2, 0x1a1420); B(2.8, 22.8, 5.4, .5, .12, 2, 0xffffff); for (i = 0; i < 7; i++) B(2.7, 22.88, 4.55 + i * .28, .3, .06, .1, 0x14101c); for (i = 0; i < 4; i++) { B(w - 1.2, 24, 3.6 + i * 1.1, .14, .7, .5, C5[i]); B(w - 1.2, 24.7, 3.6 + i * 1.1, .1, .9, .12, BO); } B(m, 22.5, 4.4, 1, .8, 1, 0xd23b3b); B(m, 22.94, 4.4, .96, .06, .96, 0xffffff); B(m + .9, 23.1, 4.6, .7, .04, .7, 0xffd34d); etagere(2, w - 2, arr - .4, 2, function (q, y, k0) { B(q, y + .2, k0, .3, .36, .1, C5[bas(r() * 6)]); }); }
    else if (t === 'animaux') { plateau(0x2a7a6a); for (i = 0; i < 3; i++) { k = 3.6 + i * 1.6; B(1.5, 22.5, k, .9, 1, 1.3, 0xa8703a); B(1.5, 23.4, k, .8, .8, 1.2, 0x8adcf4, 0); B(1.96, 23.3, k - .2, .06, .16, .3, 0xff8a3d); B(1.96, 23.6, k + .2, .06, .14, .26, 0xffd34d); B(w - 1.5, 22.4, k, .9, .7, 1.2, 0xd8c8a0); B(w - 1.5, 22.8, k, .5, .3, .6, [0xf4f0e8, 0xc8864a, 0x8a8a94][i]); B(w - 1.5, 23, k - .3, .3, .3, .3, [0xf4f0e8, 0xc8864a, 0x8a8a94][i]); } etagere(2, w - 2, arr - .4, 2, function (q, y, k0) { B(q, y + .18, k0, .32, .34, .24, C5[bas(r() * 6)]); }); }
    else if (t === 'bonbons') { plateau(0xff6ab0); etagere(2, w - 2, arr - .4, 3, function (q, y, k0) { B(q, y + .2, k0, .3, .36, .3, 0xe8f8ff); B(q, y + .14, k0, .26, .24, .26, C5[bas(r() * 6)]); }); [[2, 4.6], [w - 2, 4.6]].forEach(function (q, n) { B(q[0], 22.9, q[1], .12, 1.8, .12, 0xffffff); B(q[0], 24.2, q[1], 1.1, 1.1, .2, C5[n * 3]); B(q[0], 24.2, q[1], .6, .6, .24, 0xffffff); B(q[0], 24.2, q[1], .3, .3, .28, C5[n * 3 + 1]); }); }
    else if (t === 'costumes') { plateau(0x2f3444); [2.2, m, w - 2.2].forEach(function (q, n) { k = 5; B(q, 22.8, k, .1, 1.6, .1, BO); B(q, 23.5, k, .7, .9, .4, C5[n]); B(q, 24.2, k, .4, .4, .4, 0xe8c8a0); B(q, 24.5, k, .7, .1, .7, C5[n + 2]); B(q, 24.7, k, .4, .3, .4, C5[n + 2]); }); etagere(2, w - 2, arr - .4, 2, function (q, y, k0) { B(q, y + .12, k0, .36, .2, .36, C5[bas(r() * 6)]); }); }
    else if (t === 'police') {
      B(9, 23.04, 6.5, 8.2, .1, 1.2, 0x2a5ab8); B(9, 22.5, 5.96, 8, 1, .06, 0x1c3f8a); B(9, 22.6, 5.9, .7, .7, .06, 0xffd34d); B(9, 22.6, 5.88, .7, .7, .05, 0xffd34d); B(6.4, 23.4, 6.5, .8, .56, .08, FO); B(6.4, 23.4, 6.55, .7, .46, .06, 0x9fe8ff); B(11.6, 23.2, 6.5, .3, .2, .5, 0xd23b3b); B(10.6, 23.14, 6.5, .5, .1, .6, 0xffffff);
      B(10, 22.04, 3.6, 3, .05, 4.6, 0x2a5ab8); for (i = 0; i < 3; i++) { B(4 + i * 1.1, 22.45, 1.6, .9, .1, .6, 0x2a5ab8); B(4 + i * 1.1, 22.8, 1.3, .9, .6, .08, 0x2a5ab8); B(4 + i * 1.1, 22.2, 1.6, .1, .4, .1, FO); }
      for (i = 1.3; i < w - 1; i += .55) if (abs(i - 6.5) > .5 && abs(i - 13.5) > .5) B(i, 23.5, 9.93, .09, 3, .09, 0x3a4254); [22.25, 24.85].forEach(function (y) { B(m, y, 9.93, w - 2, .1, .1, 0x3a4254); });
      [3.5, 10, 17].forEach(function (q, n) { B(q, 22.45, arr - .7, 2.4, .2, 1, C5[n]); B(q, 22.2, arr - .7, 2.2, .3, .9, BO); B(q - .9, 22.66, arr - .7, .5, .2, .8, 0xffffff); B(q, 25.4, 9.86, 1, .6, .08, 0x1c3f8a); for (k = 0; k <= n; k++) B(q - .25 * n + k * .5 - 0, 25.4, 9.8, .14, .4, .04, 0xffffff); });
      B(w - 1.12, 24.1, 6.6, .06, 2, 3.4, BO); for (i = 0; i < 6; i++) { var pz = 5.4 + (i % 3) * 1.2, py = i < 3 ? 24.6 : 23.65; B(w - 1.17, py, pz, .04, .82, .9, 0xfff4d8); B(w - 1.2, py + .02, pz, .04, .4, .5, 0x9a9aa6); B(w - 1.22, py + .08, pz, .04, .14, .5, 0x14101c); [-.12, .12].forEach(function (q) { B(w - 1.24, py + .08, pz + q, .04, .07, .08, 0xffffff); }); [-.2, .2].forEach(function (q) { B(w - 1.2, py + .26, pz + q, .04, .12, .12, 0x6a6a76); }); }
      B(3, 22.12, 4.4, 1.3, .24, 1, 0xa8703a); B(3, 22.24, 4.4, 1.1, .1, .8, 0xd23b3b); mPlante(B, 1.6, 22, 2); for (i = 0; i < 4; i++) { B(1.4, 23.1, 6 + i * .8, .6, 2.1, .74, i % 2 ? 0x5a7ab8 : 0x4a6aa8); B(1.72, 23.2, 6.2 + i * .8, .04, .2, .06, 0xffd34d); }
    }
    else if (t === 'pompiers') { voiture(b.T, vb(b, 8.2, 6.4, 0), 0xd23b3b, 0); B(12.8, 24, 6, .24, 8, .24, 0xffd34d); for (i = 0; i < 5; i++) { B(1.3, 24, 3 + i * 1.3, .3, .9, .5, 0xffb02a); B(1.3, 24.7, 3 + i * 1.3, .4, .3, .4, 0xd23b3b); } B(3, 22.6, arr - .7, 1, 1, .5, 0xd23b3b); }
  }
  // les étages : construits la première fois qu'on s'approche
  var PAP = [0xffe4c4, 0xd8ecff, 0xe4f4d8, 0xffdce8, 0xf0e4ff, 0xfff4cc];
  function etages(b, T, r) {
    var w = b.W, D = b.D, arr = D - 1, e, i, m = w / 2, C5 = [0xe8453a, 0xffc23b, 0x3f9a5a, 0x2f7ad0, 0xc86ae0, 0xff8a3d], B = function (u, y, k, a, h, d, c, q) { boite(T, b, u, y, k, a, h, d, c, q); };
    for (e = 1; e < b.et; e++) {
      var y = 27 + (e - 1) * 4, c = PAP[(e + b.x0 + 999) % 6], s = .04, co = C5[(e * 2 + b.z0 + 999) % 6], h = b.haut, dr = b.lu > m;   // dr : l'ascenseur est à droite, on meuble l'autre côté
      var X = function (q) { return dr ? q : w - q; };
      B(1 + s, y + 2.5, D / 2, .06, 1, D - 2, c); B(w - 1 - s, y + 2.5, D / 2, .06, 1, D - 2, c); B(m, y + 2.5, arr - s, w - 2, 1, .06, c); B(m, y + .03, D / 2 + .3, w * .45, .05, D * .34, [0xb8584a, 0xc89a4a, 0x5a8a6a, 0x4a72a0, 0x8a6aa0, 0xc07a4a][C5.indexOf(co)]); B(m, y + .035, D / 2 + .3, w * .45 - .5, .05, D * .34 - .5, 0xf4ead2);
      cabine(T, b, y);
      if (h === 'chambre') { mLit(B, X(1.9), y, arr - 1.5, co); if (w > 9) mLit(B, X(w - 2), y, arr - 1.5, C5[(e + 1) % 6]); B(X(3), y + .3, arr - .5, .6, .6, .6, BO); B(X(3), y + .75, arr - .5, .2, .3, .2, 0xfff2a0); B(X(1.5), y + 1.1, 4.4, .7, 2.2, 1.4, BO); B(X(1.9), y + 1.1, 4.4, .04, 1.9, .04, 0xffd34d); if (D > 9) { mTable(B, X(w - 2.2), y, 4.6, 0xd8a060); mSiege(B, X(w - 2.2), y, 5.5, co); } if (w > 11) { mCanape(B, m, y, 5.6, co); } if (e % 2) mPlante(B, m, y, arr - .7); else mTele(B, m, y, arr - .5); }
      else if (h === 'bureau') { for (i = 0; i < (w > 11 ? 4 : 2); i++) { var u = i % 2 ? w - 2.8 : 2.8, k = i > 1 ? arr - 1.8 : 4.8; mTable(B, u, y, k, 0xf4f0e6); mSiege(B, u, y, k + .9, co); B(u, y + 1.1, k + .1, .7, .5, .06, FO); B(u, y + 1.1, k + .06, .6, .4, .04, 0x9fe8ff); B(u + .5, y + .86, k - .1, .3, .12, .4, 0xffffff); } mPlante(B, m, y, arr - .7); B(m, y + 1.6, arr - .1, 2, 1, .06, 0xffffff); for (i = 0; i < 4; i++) B(m - .7 + i * .45, y + 1.3 + i * .12, arr - .15, .26, .3 + i * .22, .04, C5[i]); }
      else if (h === 'classe') { for (i = 0; i < 6; i++) { mTable(B, 4 + (i % 3) * 7, y, i < 3 ? 4.6 : 7, 0xd8a060); mSiege(B, 4 + (i % 3) * 7, y, (i < 3 ? 4.6 : 7) + .8, C5[i]); } B(m, y + 1.7, arr - .1, 6, 1.4, .06, 0x2a5a44); }
      else if (h === 'stock') { for (i = 0; i < 12; i++) { var q = 1.8 + (i % 4) * .95, z = arr - .9 - bas(i / 8) * 1.1; B(X(q), y + .42 + (bas(i / 4) % 2) * .84, z, .8, .8, .8, i % 3 ? 0xc89a5a : 0xa8703a); B(X(q), y + .42 + (bas(i / 4) % 2) * .84, z - .41, .1, .8, .02, 0xf4e8c8); } B(X(w - 2), y + .9, arr - .6, 1.4, 1.8, .6, BO); }
      else if (h === 'jeux') { mTele(B, m, y, arr - .5); mCanape(B, m, y, arr - 3.4, co); B(X(2.4), y + .8, 5, 1.6, .16, 2.4, 0x2f8a4a); [[-.6, -1], [.6, -1], [-.6, 1], [.6, 1]].forEach(function (q2) { B(X(2.4) + q2[0], y + .36, 5 + q2[1], .14, .72, .14, BO); }); for (i = 0; i < 5; i++) B(X(2.4) - .4 + i * .2, y + .94, 4.4 + (i % 3) * .5, .13, .13, .13, C5[i]); }
      else if (h === 'police' && e === 1) {   // la salle d'enquête : les bureaux et le grand tableau aux fils rouges
        for (i = 0; i < 4; i++) { var pu = [4, 9, 14, 17][i], pk = [5, 8, 5, 9][i]; mTable(B, pu, y, pk, 0xf4f0e6); mSiege(B, pu, y, pk + .9, 0x2a5ab8); B(pu, y + 1.1, pk + .1, .7, .5, .06, FO); B(pu, y + 1.1, pk + .06, .6, .4, .04, 0x9fe8ff); }
        B(m, y + 1.7, arr - .1, 9, 2.2, .08, 0xb8854a); for (i = 0; i < 7; i++) { B(m - 3.8 + i * 1.27, y + 1.5 + (i % 2) * .6, arr - .18, .8, .7, .04, i % 3 ? 0xfff4d8 : 0x9fd8ff); B(m - 3.8 + i * 1.27, y + 1.55 + (i % 2) * .6, arr - .21, .4, .3, .03, i % 3 ? 0x8a8a96 : 0x3a8a5a); if (i < 6) boite(T, b, m - 3.16 + i * 1.27, y + 1.9, arr - .23, 1, .05, .03, 0xe8323a); } mPlante(B, 2, y, arr - .8);
      }
      else if (h === 'police') {   // la salle de repos et d'entraînement
        for (i = 0; i < 3; i++) mLit(B, 2.2 + i * 2.6, y, arr - 1.5, 0x2a5ab8); mTable(B, 10.5, y, 6, 0xd8a060); [9.9, 11.1].forEach(function (q) { rond3(T, b, q, y + .95, 6, .3, .3, .12, 0xf0a84a, 10); }); mCanape(B, 10.5, y, arr - 1, 0x2a5ab8); B(16.5, y + .06, 9, 4, .1, 4, 0x3a6ad0); B(16.5, y + 1.6, 11.6, .8, 1.6, .8, 0xd23b3b); B(16.5, y + 3, 11.6, .06, 1.4, .06, FO); [14.8, 18.2].forEach(function (q) { rond3(T, b, q, y + .3, 6, .3, .3, .16, FO, 8); }); B(16.5, y + .3, 6, 3.4, .08, .08, 0xc8ccd4);
      }
      else if (h === 'dortoir') { for (i = 0; i < 4; i++) mLit(B, 2 + i * 3, y, arr - 1.5, 0xd23b3b); mTable(B, 4, y, 4.6); }
      else if (h === 'musee') { for (i = 0; i < 5; i++) { B(1.12, y + 1.6, 3.6 + i * 2.3, .08, 1.3, 1.7, 0xd8b04a); B(1.17, y + 1.6, 3.6 + i * 2.3, .06, 1.1, 1.5, C5[i]); B(1.21, y + 1.4, 3.6 + i * 2.3, .05, .5, .8, C5[(i + 2) % 6]); } B(m, y + .5, D / 2, 2, 1, 2, CL); B(m, y + 1.5, D / 2, .3, 1, .3, 0xffd34d); B(m, y + 2.2, D / 2, 1, .5, 1, 0xffd34d); }
    }
  }
  function vb(b, u, k, a) { var p = pt(b, u, k), y = cap(b) + a; return ici(p.x, p.z, y); }

  // =====================================================================================
  //  7. LES HABITANTS, LEURS PHRASES ET LES MISSIONS
  // =====================================================================================
  OC.villePlan = { PAR: PAR, BATS: BATS, pt: pt, cap: cap, S0: S0 };
  var PRIX = REG.PRIX, GAINS = REG.GAINS;
  var BLAGUES = ["Pourquoi les plongeurs plongent-ils en arrière ? Parce que sinon, ils tomberaient dans le bateau !", "Que dit un escargot sur le dos d'une tortue ? Youhouuu, ça va trop vite !", "Quel est le comble pour un électricien ? De ne pas être au courant !", "Que fait une fraise sur un cheval ? Tagada, tagada !", "Pourquoi le livre de maths est triste ? Il a trop de problèmes !"];
  var INDICES = [['soleil', "Page 12 : « Le Soleil de Sable dort dans la Grande Pyramide, au nord-est, gardé par une momie très grognon qui aime les chatouilles. »"], ['boussole', "Page 34 : « La Boussole des Pirates ? Le capitaine Barbe-Corail la garde sur le Requin Noir. Il ne la donne qu'à ses amis. »"], ['perle', "Page 56 : « La Perle d'Atlantis a été volée par Krakoss. Il faut d'abord trouver la cité, très au sud, sous la mer. »"], ['etoile', "Page 78 : « L'Étoile des Profondeurs est dans le coffre du Titanic, tout au fond de la Grande Fosse. N'y va pas sans air ! »"]];
  var BONJOURS = ["Bonjour l'Éclaireur ! Tu as goûté les croissants ? Ils sont si légers qu'il faut les attacher.", "Ici, les mouettes ont priorité à droite. Et à gauche aussi.", "Moi, je viens pour la plage. Et pour les glaces. Surtout pour les glaces.", "Tu as vu l'horloge de la mairie ? Elle est toujours à l'heure, sauf quand elle a sommeil.", "Chut... Il paraît qu'il y a des îles cachées loin au large. Mon cousin y a vu un singe avec un chapeau !", "Je promène mes chaussures neuves. Elles sont contentes.", "Hier, un crabe m'a demandé l'heure. J'ai répondu : pince moins le quart !", "La nuit, la ville s'allume de partout. C'est mon moment préféré.", "Le chat du maire connaît tous les toits. Moi, je connais tous les bancs.", "Un poulpe a voulu acheter 4 paires de chaussures. La vendeuse a pleuré de joie."];
  var GLACES = ['fraise-moustache', 'vanille qui rigole', 'chocolat volcan', 'menthe polaire', 'barbe à papa', 'mangue du soleil', 'pistache secrète', 'caramel au sel de mer'];
  var FILM = ["🎬 Il était une fois un poulpe qui rêvait d'être facteur...", "🐙 Avec 8 bras, il livrait 8 lettres à la fois. Sauf que l'encre bavait partout !", "💌 Alors il a écrit toutes les lettres lui-même. Tout le monde a reçu : « Je t'aime bien. »", "👏 FIN. Dans la salle, un crabe pleure. Il dit que c'est du pop-corn dans l'œil."];
  var LETTRES = [[-309, -306.6, 22], [-339, -259.8, 22], [-306.5, -243, 22], [-368, -347.5, 22], [-400, -301, 22], [-250, -234, 22]];   // les 6 lettres perdues
  var LIVRES = [['la Poste', -363, -284.8], ["l'Hôtel de la Mer", -365, -333], ["l'École", -287, -227], ['le Garage', -261, -257], ['le Café du Port', -383, -284.8]];
  var CHAT = [[-311, 27, -254, .6], [-311, 31, -270, 0], [-299, 31, -265, 1]];   // les cachettes du chat du maire, sur les toits
  var INDS = [[-319.5, 23, -310.5, '🪶 Une plume blanche ! Le voleur est venu par les airs.'], [-317, 22, -344, '🍰 Des miettes de gâteau... Elles vont vers la mer.'], [-401, 22, -288, '🐾 Une trace de patte PALMÉE, pleine de crème !']];
  var M = null, S = function () { return M.s; }, KIT = {};
  function chatM(K, c1, c2) { var g = new K.Group(); K.Ln(g, [[.3, .28, .6, 0, .34, 0, c1], [.32, .28, .28, 0, .62, -.34, c1], [.1, .12, .06, -.1, .8, -.34, c1], [.1, .12, .06, .1, .8, -.34, c1], [.07, .08, .02, -.08, .65, -.49, 0x5ad04a], [.07, .08, .02, .08, .65, -.49, 0x5ad04a], [.06, .04, .03, 0, .57, -.49, 0xff9ab0], [.2, .1, .3, 0, .22, -.05, c2], [.08, .22, .08, -.1, .11, -.2, c2], [.08, .22, .08, .1, .11, -.2, c2], [.08, .22, .08, -.1, .11, .2, c1], [.08, .22, .08, .1, .11, .2, c1], [.07, .5, .07, 0, .62, .34, c1], [.07, .12, .07, 0, .88, .34, c2], [.34, .06, .3, 0, .5, -.3, 0xd23b3b]]); return g; }
  function goelandM(K) { var g = new K.Group(); K.Ln(g, [[.5, .5, .9, 0, .7, 0, 0xffffff], [.36, .4, .36, 0, 1.2, -.4, 0xffffff], [.14, .12, .4, 0, 1.18, -.72, 0xffa82a], [.06, .08, .02, -.12, 1.28, -.585, 0x14101c], [.06, .08, .02, .12, 1.28, -.585, 0x14101c], [.1, .3, .8, -.3, .8, .06, 0xb8c0cc], [.1, .3, .8, .3, .8, .06, 0xb8c0cc], [.3, .1, .4, 0, .8, .56, 0x30343c], [.08, .4, .08, -.12, .28, 0, 0xffa82a], [.08, .4, .08, .12, .28, 0, 0xffa82a], [.2, .05, .28, -.12, .05, -.06, 0xffa82a], [.2, .05, .28, .12, .05, -.06, 0xffa82a], [.2, .08, .1, 0, 1.1, -.92, 0xfff4e0]]); g.userData.height = 1.7; return g; }

  function boutiquier(O, id, u, k, nom, ico, col, look, parler, marque, pitch) { var b = PAR[id], p = pt(b, u, k); return ajout(O, { id: 'v-' + id, nom: nom, ico: ico, col: col, look: look, pitch: pitch, x: p.x, y: S0, z: p.z, yaw: cap(b), parler: parler, marque: marque }); }
  function ajout(O, d) { var f = d.parler; d.parler = function (n, o) { f(n, o); }; var n = O.pnj(d); n.visible = false; M.gens.push(n); return n; }
  // un vendeur : la première fois il se présente, ensuite E = acheter
  function vend(cle, intro, prix, nom, merci) { return function (n, O) { var s = S(); if (!s.vu[cle]) { s.vu[cle] = 1; n.dire(intro + ' Appuie encore sur E pour acheter (' + prix + ' pièces).'); return; } if (!O.acheter(prix, nom)) { n.dire('Il te manque quelques pièces. Reviens quand tu veux, ça ne refroidit pas !'); return; } O.son('pickup'); n.dire(typeof merci === 'function' ? merci(O) : merci); }; }

  function gens(O) {
    var s0 = S();
    boutiquier(O, 'cafe', 4, 8.4, 'Moka', '☕', '#7a3a1a', { haut: 0xc23a2a, salopette: 0xf7f2e8, cheveux: 0x2a1a12, chignon: 1, peau: 0xc98a5a }, vend('cafe', "Bienvenue au Choops Café ! Mon chocolat chaud soigne TOUT : les bobos, la pluie et les lundis.", PRIX.chocolat, 'un chocolat chaud', function (O) { O.soigner(); O.eclat(O.game.player.pos.x, O.game.player.pos.y + 1.4, O.game.player.pos.z, [0xffffff, 0xc87a4a, 0xff7a9a], 24); return ["Voilà ! Attention à la moustache de mousse... Trop tard, elle te va très bien. ❤️", "Un chocolat avec 3 guimauves. La troisième est un cadeau !", "Et hop, tous tes cœurs sont remplis. C'est mon ingrédient secret : une cuillère de rire."][bas(Math.random() * 3)]; }));
    boutiquier(O, 'cafeport', 4, 8.4, 'Marinette', '⚓', '#1f4f7a', { haut: 0x2f6fae, rayures: 0xffffff, cheveux: 0xe8e8ee, chignon: 1, lunettes: 1 }, vend('cafeport', "Installe-toi, moussaillon ! Ma soupe de coquillettes remet un marin debout en 3 secondes.", PRIX.chocolat, 'une soupe de coquillettes', function (O) { O.soigner(); return "Bois tant que c'est chaud. Ma barque est au ponton, dehors : la « Sardine Joyeuse ». Tu peux la prendre, elle connaît le chemin !"; }), null, 1.1);
    boutiquier(O, 'boulangerie', 5, 8.4, 'Miette', '🥐', '#9a5a2a', { haut: 0xffffff, salopette: 0xf4e2c0, cheveux: 0xc87a34, couettes: 1, chapeau: 'marin', couleurChapeau: 0xffffff }, function (n, O) {
      var s = S(); if (s.cro === 0) { s.cro = 1; n.dire("Catastrophe ! J'ai 5 commandes de croissants et mon livreur est tombé dans la farine. Tu m'aides ? Prends ma voiture orange devant la boutique et livre les 5 adresses avant que ça refroidisse. Reparle-moi quand tu es prêt !"); return; }
      if (s.cro === 1 && !M.liv) { lancerLivraison(O); n.dire("C'est parti ! 5 rayons orange, 5 clients, " + REG.CROISSANTS + ' secondes. La voiture est juste devant. Fonce !', 5); return; }
      if (M.liv) { n.dire('Mais ne reste pas là, ça refroidit !'); return; }
      if (!O.acheter(PRIX.croissant, 'un croissant')) { n.dire("Pas assez de pièces ? L'odeur est gratuite, respire fort !"); return; } O.soigner(); n.dire(["Un croissant tout chaud ! Il croustille tellement qu'on l'entend jusqu'au port.", "Tiens, celui-là est en forme de lune. Les autres aussi d'ailleurs."][bas(Math.random() * 2)]);
    }, function () { return S().cro < 2 && !M.liv ? '!' : null; }, 1.2);
    boutiquier(O, 'glacier', 5, 8.4, 'Givrette', '🍦', '#d23b7a', { haut: 0x74d4d0, salopette: 0xffffff, cheveux: 0xff9ad5, couettes: 1 }, vend('glacier', "Salut ! 8 parfums, 0 légume. Je choisis le parfum pour toi, c'est la surprise !", PRIX.glace, 'une glace', function (O) { O.soigner(); return 'Parfum ' + GLACES[bas(Math.random() * GLACES.length)] + " ! Si ton cerveau gèle, saute sur un pied, ça ne sert à rien mais c'est drôle."; }), null, 1.3);
    boutiquier(O, 'fleuriste', 4, 8.4, 'Pétale', '🌷', '#2f6a3a', { haut: 0xe07a9a, salopette: 0x5a9a4a, cheveux: 0x6a3a1e, cheveuxLongs: 1 }, function (n, O) { var s = S(); if (s.bouquet) { n.dire("Ton bouquet est magnifique ! Offre-le à quelqu'un qui se promène dans la rue, tu vas voir sa tête !"); return; } if (!s.vu.fleur) { s.vu.fleur = 1; n.dire("Bonjour ! Un bouquet à offrir rend 2 personnes heureuses : celle qui le reçoit et toi. Appuie encore sur E pour acheter (" + PRIX.bouquet + ' pièces).'); return; } if (O.acheter(PRIX.bouquet, 'un bouquet')) { s.bouquet = 1; n.dire("Voilà, 7 fleurs et 1 petite coccinelle offerte. Va l'offrir à un promeneur !"); } });
    boutiquier(O, 'librairie', 5, 8.4, 'Monsieur Page', '📚', '#1f5a50', { haut: 0x2a6a5e, cheveux: 0xb8b8c0, lunettes: 1, moustache: 0xb8b8c0, foulard: 0xd8b04a }, function (n, O) { var s = S(); s.page = (s.page || 0) + 1; var reste = INDICES.filter(function (q) { return !O.s.rel[q[0]]; }); if (s.page % 2 === 1 && reste.length) n.dire(reste[bas(s.page / 2) % reste.length][1]); else n.dire('Page des blagues : ' + BLAGUES[bas(s.page / 2) % BLAGUES.length]); }, null, .8);
    boutiquier(O, 'jouets', 5, 8.4, 'Toupie', '🧸', '#d23b3b', { haut: 0xffe04a, bas: 0x2f7ad0, cheveux: 0xe8752a, chapeau: 'bandana', couleurChapeau: 0x2f7ad0 }, function (n, O) { var s = S(); if (s.ballon) { s.ballon = s.ballon === 1 ? 2 : 1; n.dire(s.ballon === 1 ? 'Ton ballon est de sortie ! Il te suit partout.' : "Je garde ton ballon au chaud. Reviens me parler pour le reprendre."); return; } if (!s.vu.jouet) { s.vu.jouet = 1; n.dire("Bienvenue au Coffre à Jouets ! J'ai LE ballon rouge qui te suit partout, même au désert. Appuie encore sur E pour l'acheter (" + REG.PRIX.ballon + ' pièces).'); return; } if (O.acheter(PRIX.ballon, 'le ballon rouge')) { s.ballon = 1; O.popup({ title: 'TON BALLON ROUGE', text: '🎈 Il te suit partout ! Il répond au nom de Gonzague.', sub: 'Reparle à Toupie pour le ranger', color: '#ff8a8a' }); n.dire('Prends-en soin, il a peur des hérissons.'); } }, null, 1.25);
    boutiquier(O, 'epicerie', 5, 8.4, 'Madame Radis', '🥕', '#2f7a3a', { haut: 0x3a9a4a, salopette: 0xfff4c8, cheveux: 0x8a3a5a, chignon: 1 }, vend('epicerie', "Tout est frais, même les blagues ! Mon panier pique-nique redonne tous tes cœurs.", PRIX.panier, 'un panier pique-nique', function (O) { O.soigner(); return "Un sandwich, une pomme et un cornichon surprise. Le cornichon s'appelle Hector, sois gentil avec lui."; }));
    boutiquier(O, 'coiffeur', 6, 9.4, "Tif'Tif", '💇', '#c23a8a', { haut: 0x2f3444, foulard: 0xff9ad5, cheveux: 0x7a4ae0 }, function (n, O) { var s = S(), B = O.game.boutique; if (!s.vu.tif) { s.vu.tif = 1; n.dire('Assieds-toi ! Je ne coupe que ce qui dépasse. Appuie encore sur E : je t\'ouvre le vestiaire pour changer de coupe et de tenue.'); return; } if (B && B.ouvrir) { O.finDire(); O.game.later(.1, function () { try { B.ouvrir('vestiaire'); } catch (e) { } }); } else n.dire('Oh, mon miroir est cassé. Reviens plus tard !'); }, null, 1.15);
    boutiquier(O, 'arcade', 6.5, 9.2, 'Pixel', '👾', '#7a3ad0', { haut: 0x1a1236, rayures: 0x7cf0ff, cheveux: 0x3ae07a, lunettes: 1 }, function (n) { var s = S(); n.dire('Choisis une machine et joue à Attrape l\'Étoile (' + PRIX.arcade + ' pièces). Appuie quand la boule est SUR l\'étoile ! ' + (s.record ? 'Ton record : ' + s.record + ' / 6.' : 'Personne n\'a encore fait 6 sur 6...')); }, null, 1.4);
    boutiquier(O, 'garage', 6, 4, 'Clé-de-Douze', '🔧', '#e85a2a', { haut: 0x3a5a8a, salopette: 0xe85a2a, cheveux: 0x1a1a22, chapeau: 'casque', couleurChapeau: 0xffd23b }, function (n, O) { var s = S(); s.gar = (s.gar || 0) + 1; ramenerVoiture(O); n.dire(s.gar % 2 ? "La Croustillante, la voiture orange de la boulangerie ? Je viens de la remettre à sa place, toute propre. Tu peux l'emprunter quand tu veux !" : "J'ai réparé un grille-pain ce matin. Maintenant il roule à 80 kilomètres à l'heure. Oups."); }, null, .8);
    boutiquier(O, 'poste', 5, 8.4, 'Firmin le facteur', '📮', '#1c3f8a', { haut: 0x1c3f8a, foulard: 0xffd23b, cheveux: 0x5a3a22, moustache: 0x5a3a22, chapeau: 'casque', couleurChapeau: 0x1c3f8a }, function (n, O) {
      var s = S(); if (s.let === 0) { s.let = 1; n.dire("Oh là là ! Un coup de vent, et PFFFUIT : mes 6 lettres se sont envolées dans toute la ville ! Tu veux bien les retrouver ? Suis les rayons jaunes. Et ne lis pas la lettre rose, elle est de ma maman."); return; }
      if (s.let === 1) { n.dire(s.letP.length < 6 ? 'Tu as ' + s.letP.length + ' lettre' + (s.letP.length > 1 ? 's' : '') + ' sur 6. Regarde : la fontaine, l\'étang, la ruelle, la plage, le marché aux poissons et la gare des bus !' : ''); if (s.letP.length >= 6) finLettres(O, n); return; }
      n.dire(["La lettre rose disait : « Mets ton écharpe. » Merci maman.", "J'ai un colis pour le capitaine d'un sous-marin. Je fais comment, moi ?"][bas(Math.random() * 2)]);
    }, function () { var s = S(); return s.let === 0 ? '!' : s.let === 1 && s.letP.length >= 6 ? '?' : null; }, .9);
    boutiquier(O, 'mairie', 13.5, 11.4, 'Monsieur Papillote, le maire', '🎩', '#2a4a7a', { haut: 0x2a3a5a, foulard: 0xd23b3b, cheveux: 0xd8d8e0, moustache: 0xd8d8e0, ceinture: 0xffd34d, taille: 1.08 }, function (n, O) {
      var s = S(); if (s.chat === 0) { s.chat = 1; s.chatN = 0; n.dire("Bienvenue à Choops-sur-Mer ! Je suis le maire et je suis TRÈS embêté : mon chat Ronron se promène sur les toits de la ruelle des Chats. Il y a un escalier en bois côté parc. Tu veux bien me le ramener ?"); return; }
      if (s.chat === 1) { n.dire('Ronron est sur les toits, près de la ruelle des Chats, au sud de la Grande Rue. Il adore jouer à « attrape-moi ».'); return; }
      if (s.chat === 2) { finChat(O, n); return; }
      n.dire(s.fini ? 'Citoyen d\'honneur ! La ville entière te dit merci. Ronron aussi, mais il dort.' : "Tu devrais aider les autres habitants : le facteur, la boulangère et l'inspecteur Loupiot, sur la place.");
    }, function () { var s = S(); return s.chat === 0 ? '!' : s.chat === 2 ? '?' : null; }, .75);
    boutiquier(O, 'ecole', 13, 10.4, 'Maîtresse Virgule', '🍎', '#2f5a8a', { haut: 0xe8486a, bas: 0x2f3a6a, cheveux: 0x3a2214, chignon: 1, lunettes: 1 }, function (n) { var s = S(), F = ["Le savais-tu ? Un poulpe a 3 cœurs et 9 cerveaux. Et il oublie quand même ses clés.", "Le savais-tu ? Les loutres de mer se tiennent la patte pour dormir, pour ne pas se perdre.", "Le savais-tu ? La baleine bleue est plus lourde que 25 éléphants. Ne la laisse pas s'asseoir sur ton goûter.", "Le savais-tu ? Les étoiles de mer n'ont pas de cerveau. Elles ont quand même de bonnes notes en gym.", "Le savais-tu ? Les vagues viennent surtout du vent. C'est le ciel qui chatouille la mer."]; s.ecole = (s.ecole || 0) + 1; n.dire(F[(s.ecole - 1) % F.length]); });
    boutiquier(O, 'cinema', 6, 6.2, 'Bobine', '🎬', '#c23a4a', { haut: 0xa8283a, foulard: 0xffd34d, cheveux: 0x1a1a22, chapeau: 'marin', couleurChapeau: 0xffd34d }, function (n, O) { var s = S(); if (M.film) { n.dire('Chuuut ! Le film a commencé !'); return; } if (!s.vu.cine) { s.vu.cine = 1; n.dire('Ce soir : « Le Poulpe qui voulait être facteur ». Appuie encore sur E pour prendre un ticket (' + PRIX.cinema + ' pièces). Pop-corn compris !'); return; } if (O.acheter(PRIX.cinema, 'un ticket')) { O.soigner(); M.film = { i: 0, t: 0 }; n.dire('Voilà ton ticket ! Regarde le grand écran, ça commence !', 3); } });
    ajout(O, { id: 'v-poisson', nom: 'Poiscaille', ico: '🐟', col: '#1f6a8a', look: { haut: 0x3aa0c8, salopette: 0xf0b429, barbe: 0xe8752a, cheveux: 0xe8752a, chapeau: 'bandana', couleurChapeau: 0xf0b429 }, x: -398.5, y: S0, z: -305.5, yaw: -PI / 2, pitch: .7, parler: function (n) { var s = S(), F = ['Il est frais mon poisson ! Tellement frais qu\'il me fait la bise.', 'Méfie-toi de Krakoss, le monstre des grands fonds : il a mangé mon parapluie. Il pleut dans son ventre maintenant.', 'Pour aller loin en mer, prends la « Sardine Joyeuse », au ponton du milieu. E pour monter, et vogue !']; s.poi = (s.poi || 0) + 1; n.dire(F[(s.poi - 1) % 3]); } });
    M.loup = ajout(O, { id: 'v-loupiot', nom: 'Inspecteur Loupiot', ico: '🔎', col: '#6a4a2a', look: { haut: 0xb08a5a, bas: 0x4a3a2a, cheveux: 0x3a2214, moustache: 0x3a2214, chapeau: 'casque', couleurChapeau: 0xb08a5a, foulard: 0x8a5a3a }, x: -317, y: S0, z: -289.5, yaw: PI, pitch: .85, parler: function (n, O) {
      var s = S(); if (s.enq === 0) { s.enq = 1; n.dire("Psst ! Le gâteau d'anniversaire de la ville a été VOLÉ. Un gâteau à 6 étages ! Trouve 3 indices : un près du kiosque, un sur la promenade de la plage, un sur le quai du port. Moi, je surveille... ce banc."); return; }
      if (s.enq === 1) { n.dire(s.ind.length < 3 ? 'Indices : ' + s.ind.length + ' sur 3. Cherche au kiosque, sur la promenade et sur le quai du port. Les rayons bleus t\'aident !' : ''); if (s.ind.length >= 3) { s.enq = 2; n.dire("Une plume, la mer et une patte palmée... ÉLÉMENTAIRE ! C'est Gaston le goéland ! Va lui parler : il est au bout de la jetée du port, à côté du petit phare."); O.son('gate'); } return; }
      if (s.enq === 2) { n.dire('Gaston le goéland est au bout de la jetée nord du port, près du phare rouge et blanc. Interroge-le !'); return; }
      if (s.enq === 3) { finEnquete(O, n); return; }
      n.dire("Affaire classée. Je cherche maintenant ma loupe. Je crois que je suis assis dessus.");
    }, marque: function () { var s = S(); return s.enq === 0 ? '!' : s.enq === 1 && s.ind.length >= 3 || s.enq === 3 ? '?' : null; } });
    M.gaston = ajout(O, { id: 'v-gaston', nom: 'Gaston le goéland', ico: '🐦', col: '#5a6a7a', modele: goelandM(O.K), x: -438.5, y: S0, z: -319, yaw: -PI / 2, pitch: 1.6, parler: function (n) { var s = S(); if (s.enq === 2) { s.enq = 3; n.dire("KRÂÂÂ ! D'accord, c'est moi... Mais c'était l'anniversaire de mes 7 bébés ! On a gardé une part pour la ville, avec la cerise. Tiens. Dis-leur que je suis désolé, et que c'était délicieux."); } else n.dire(s.enq > 3 ? 'KRÂÂÂ ! Le maire m\'a invité à la prochaine fête. Avec une serviette !' : 'KRÂÂÂ ! Je n\'ai rien mangé du tout. *burp* Surtout pas un gâteau.'); }, marque: function () { return S().enq === 2 ? '?' : null; } });
    void s0;
  }
  // ---- fins de missions ----
  function finLettres(O, n) { var s = S(); s.let = 2; n.dire('Mes 6 lettres ! Tu es plus rapide qu\'un pigeon voyageur. Et tu sens meilleur.'); O.bravo({ title: 'LE COURRIER EST SAUVÉ', text: '💌 Les 6 lettres de Firmin sont retrouvées !', sub: '', color: '#ffe04a' }, GAINS.lettres, 'Le courrier'); bilan(O); }
  function finChat(O, n) { var s = S(); s.chat = 3; n.dire('RONRON ! Mon petit chamallow ! Viens voir papa... Il fait semblant de ne pas me connaître. C\'est tout lui.'); O.bravo({ title: 'RONRON EST RENTRÉ', text: '🐱 Le chat du maire est de retour sur son coussin', sub: '', color: '#ffb04a' }, GAINS.chat, 'Le chat du maire'); bilan(O); }
  function finEnquete(O, n) { var s = S(); s.enq = 4; n.dire('Une part de gâteau et une cerise ! Affaire résolue. Je vais garder cette preuve... dans mon ventre.'); O.bravo({ title: 'AFFAIRE RÉSOLUE', text: '🔎 Le mystère du gâteau volé est percé : c\'était Gaston !', sub: '', color: '#9fd8ff' }, GAINS.enquete, "L'enquête du gâteau"); bilan(O); }
  function faites() { var s = S(); return (s.let === 2 ? 1 : 0) + (s.cro === 2 ? 1 : 0) + (s.chat === 3 ? 1 : 0) + (s.enq === 4 ? 1 : 0); }
  function bilan(O) { var s = S(), n = faites(); if (n < 4) { O.game.later(5, function () { O.toast('🏘️ Missions de Choops-sur-Mer : ' + n + ' / 4', '#ffe066'); }); return; } if (s.fini) return; s.fini = 1; O.game.later(7, function () { O.bravo({ title: "CITOYEN D'HONNEUR", text: '🔑 Le maire te donne la clé de Choops-sur-Mer !', sub: 'Elle est en chocolat, ne la laisse pas au soleil', color: '#ffd34d' }, GAINS.fin, "Citoyen d'honneur"); O.medaille('ville-honneur', "Citoyen d'honneur", '🔑', 'Les 4 missions de Choops-sur-Mer'); }); }

  // ---- la livraison de croissants ----
  function lancerLivraison(O) { ramenerVoiture(O); M.liv = { t: REG.CROISSANTS, ok: [0, 0, 0, 0, 0], n: 0, sec: -1 }; O.son('gate'); }
  function majLivraison(dt, O) {
    var L = M.liv, p = O.game.player, q = (p.vehicle || p).pos, i; L.t -= dt;
    for (i = 0; i < 5; i++) { var r = M.rayons[i]; r.visible = !L.ok[i]; if (!L.ok[i] && hyp(q.x - LIVRES[i][1], q.z - LIVRES[i][2]) < 5) { L.ok[i] = 1; L.n++; O.son('pickup'); O.eclat(LIVRES[i][1], 23.5, LIVRES[i][2], [0xffb04a, 0xffe9c4, 0xffffff], 30); O.toast('🥐 Livré : ' + LIVRES[i][0] + ' ! (' + L.n + ' / 5)', '#ffd0a0', true); L.sec = -1; } }
    var sec = Math.ceil(L.t); if (sec !== L.sec) { L.sec = sec; var reste = LIVRES.filter(function (x, j) { return !L.ok[j]; }).map(function (x) { return x[0]; }).join(', '); O.bandeau('🥐 ' + L.n + ' / 5 &nbsp; ⏱️ ' + max(0, sec) + ' s<br><small>' + reste + '</small>'); }
    if (L.n >= 5) { arreterLivraison(O); S().cro = 2; O.bravo({ title: 'LIVRAISON EXPRESS', text: '🥐 Les 5 clients ont leurs croissants encore chauds !', sub: '', color: '#ffb04a' }, GAINS.croissants, 'Les croissants'); bilan(O); }
    else if (L.t <= 0) { arreterLivraison(O); O.toast('🥶 Les croissants sont froids... Retourne voir Miette pour réessayer !', '#cfe8ff', true); O.son('hit'); }
  }
  function arreterLivraison(O) { M.liv = null; O.bandeau(''); M.rayons.forEach(function (r) { r.visible = false; }); }
  function ramenerVoiture(O) { var c = M.auto; if (!c || O.game.player.vehicle === c) return; c.reset(); c._snap = true; c.model.position.copy(c.pos); c.model.rotation.set(0, c.yaw, 0, 'YXZ'); }

  // ---- la salle d'arcade : appuyer quand la boule passe sur l'étoile ----
  function majArcade(dt, O) {
    var g = O.game, p = g.player.pos, b = PAR.arcade, s = S(), i, A = M.jeu, near = -1;
    for (i = 0; i < 8; i++) { var q = M.bornes[i]; if (hyp(p.x - q.x, p.z - q.z) < 1.5) near = i; }
    if (!A) { if (near >= 0 && O.pressE("jouer à Attrape l'Étoile 👾 (" + PRIX.arcade + ' pièces)')) { if (O.acheter(PRIX.arcade, "une partie d'arcade")) { M.jeu = { m: 0, sc: 0, x: 0, d: 1, c: 7, v: 7, b: near, txt: '', pause: .5 }; O.son('gate'); } } return; }
    var fin = function (t) { M.jeu = null; O.bandeau(''); if (t) O.toast(t, '#7cf0ff', true); };
    if (near < 0) { fin('👾 Partie abandonnée'); return; }
    if (A.pause > 0) { A.pause -= dt; if (A.pause <= 0 && A.m >= 6) { var r = A.sc; fin(null); if (r > (s.record || 0)) s.record = r; if (r === 6) { O.toast('👾 6 SUR 6 ! LÉGENDE DE L\'ARCADE ! ' + (s.legende ? O.payer(15, 'Arcade') : O.payer(80, 'Arcade parfaite')), '#ffd34d', true); s.legende = 1; O.son('victory'); } else O.toast('👾 Score : ' + r + ' / 6 ' + (r ? O.payer(r * 2, 'Arcade') : '- Encore un essai ?'), '#7cf0ff', true); O.sauver(); return; } }
    else { A.x += A.d * A.v * dt; if (A.x > 12) { A.x = 12; A.d = -1; } if (A.x < 0) { A.x = 0; A.d = 1; } if (O.pressE('ATTRAPER ! ⭐')) { var ok = abs(A.x - A.c) < .95; A.m++; if (ok) A.sc++; O.son(ok ? 'pickup' : 'hit'); A.ok = ok; A.pause = .55; A.v += 1.7; A.c0 = A.c; A.nc = 1 + bas(Math.random() * 11); } }
    if (A.pause <= 0 && A.nc != null) { A.c = A.nc; A.nc = null; }
    var c = '', x = rond(A.x); for (i = 0; i <= 12; i++) c += i === x ? (A.pause > 0 && A.nc != null ? (A.ok ? '💛' : '💨') : '🟣') : i === A.c ? '⭐' : '▫️';
    c = '👾 ' + A.sc + ' / 6<br>' + c; if (c !== A.txt) { A.txt = c; O.bandeau(c); } void b;
  }

  // =====================================================================================
  //  8. LE MODULE : construire les maillages, faire vivre la ville
  // =====================================================================================
  function boucle(pts, lisser) {   // un trajet fermé : points, longueurs
    var P = pts; if (lisser) { P = []; pts.forEach(function (q, i) { var a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length], f = function (o, d) { var l = hyp(o[0] - q[0], o[1] - q[1]); return [q[0] + (o[0] - q[0]) / l * d, q[1] + (o[1] - q[1]) / l * d]; }, u = f(a, lisser), w = f(b, lisser); for (var t = 0; t <= 4; t++) { var s = t / 4; P.push([(1 - s) * (1 - s) * u[0] + 2 * s * (1 - s) * q[0] + s * s * w[0], (1 - s) * (1 - s) * u[1] + 2 * s * (1 - s) * q[1] + s * s * w[1]]); } }); }
    var L = [0], i; for (i = 0; i < P.length; i++) { var n = P[(i + 1) % P.length]; L.push(L[i] + hyp(n[0] - P[i][0], n[1] - P[i][1])); } return { p: P, l: L, t: L[P.length] };
  }
  var OUT = { x: 0, z: 0, dx: 0, dz: 0 };
  function sur(B, d) { d = (d % B.t + B.t) % B.t; var i = 0; while (i < B.p.length - 1 && B.l[i + 1] < d) i++; var a = B.p[i], b = B.p[(i + 1) % B.p.length], L = B.l[i + 1] - B.l[i] || 1, f = (d - B.l[i]) / L; OUT.x = a[0] + (b[0] - a[0]) * f; OUT.z = a[1] + (b[1] - a[1]) * f; OUT.dx = (b[0] - a[0]) / L; OUT.dz = (b[1] - a[1]) / L; return OUT; }

  function construire(O) {
    K = O.K; Cc = new K.Couleur(); MATS = matieres(); var W = O.W, v = O.v, r = OC.outils.hasard(314), g = M.g = new K.Group(), t0 = Date.now(); O.racine.add(g);
    var tas = {}, prend = function (x, z) { var k = bas((x + 460) / 52) + ',' + bas((z + 400) / 52); return tas[k] || (tas[k] = new Tas()); };
    BATS.forEach(function (b) { habiller(b, prend((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2), W, v, r); });
    mobilier(prend, W);
    M.mi = MATS.map(function (q) { return new K.Basic({ map: q.map, vertexColors: true, side: 2 }); }); M.dedans = []; M.peindre = function (T) { T.m.forEach(function (q) { for (var j = 0; j < q.v; j++) { var ny = q.n[j * 3 + 1], ff = ny > .5 ? 1 : ny < -.5 ? .5 : abs(q.n[j * 3]) > .5 ? .74 : .86; q.c[j * 3] *= ff; q.c[j * 3 + 1] *= ff * .97; q.c[j * 3 + 2] *= ff * .9; } }); }; BATS.forEach(function (b) { var T = new Tas(), gr = new K.Group(); if (!b.neuf) { dedans(b, T, v, r); M.peindre(T); maille(T, gr, M.mi); } gr.visible = false; g.add(gr); M.dedans.push({ g: gr, b: b, x: (b.x0 + b.x1) / 2, z: (b.z0 + b.z1) / 2 }); });
    M.decor = new K.Group(); g.add(M.decor); for (var k in tas) maille(tas[k], M.decor); mailleEnseignes(M.decor);
    // les lampes (toujours là), les fenêtres éclairées et les halos (seulement la nuit)
    var geo = function (q, col, idx) { var e = new K.Geo(); e.setAttribute('position', new K.Attr(new Float32Array(q.p), 3)); if (q.u) e.setAttribute('uv', new K.Attr(new Float32Array(q.u), 2)); if (col) { e.setAttribute('color', new K.Attr(new Float32Array(q.c), 3)); e.setIndex(q.i); } e.computeBoundingSphere(); return e; };
    M.lum = new K.Mesh(geo({ p: LUM.p, c: LUM.c, i: LUM.i }, 1), new K.Basic({ vertexColors: true, side: 2 })); M.decor.add(M.lum);
    var tf = toile(64, 128, function (c) { c.fillStyle = '#ffd98a'; c.fillRect(0, 0, 64, 128); var d = c.createLinearGradient(0, 0, 0, 128); d.addColorStop(0, 'rgba(255,170,60,.5)'); d.addColorStop(.6, 'rgba(255,240,190,.4)'); c.fillStyle = d; c.fillRect(0, 0, 64, 128); c.fillStyle = 'rgba(120,70,30,.85)'; c.fillRect(0, 0, 64, 4); c.fillRect(0, 124, 64, 4); c.fillRect(0, 0, 4, 128); c.fillRect(60, 0, 4, 128); c.fillRect(30, 0, 4, 128); c.fillRect(0, 62, 64, 4); });
    M.fen = new K.Mesh(geo(FEN), new K.Basic({ map: tf, side: 2, transparent: true, opacity: .9, depthWrite: false })); M.fen.visible = false; M.fen.renderOrder = 1; M.decor.add(M.fen);
    var th = toile(64, 64, function (c) { var d = c.createRadialGradient(32, 32, 2, 32, 32, 32); d.addColorStop(0, 'rgba(255,205,120,.75)'); d.addColorStop(.5, 'rgba(255,180,90,.28)'); d.addColorStop(1, 'rgba(255,170,80,0)'); c.fillStyle = d; c.fillRect(0, 0, 64, 64); });
    M.hal = new K.Mesh(geo(HAL), new K.Basic({ map: th, transparent: true, blending: 2, depthWrite: false, side: 2 })); M.hal.visible = false; M.hal.renderOrder = 1; M.decor.add(M.hal);
    // l'horloge de la mairie : un cadran et deux aiguilles qui donnent l'heure du jeu
    var m = PAR.mairie, q = vers(m, m.W / 2, m.base + 7.1, -.12), cad = new K.Group(); cad.position.set(q[0], q[1], q[2]); g.add(cad); var disque = new K.Mesh(new K.Cyl(1.5, 1.5, .1, 24), new K.Basic({ color: 0xfffbe8 })), tour = new K.Mesh(new K.Cyl(1.7, 1.7, .08, 24), new K.Lambert({ color: 0xd8b04a })); disque.rotation.x = tour.rotation.x = PI / 2; tour.position.z = -.03; cad.add(disque, tour); var tr = []; for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; tr.push([.1, i % 3 ? .16 : .32, .04, sin(a) * 1.25, cos(a) * 1.25, .08, 0x2a2238, 0, 0, -a]); } K.Ln(cad, tr);
    M.h1 = K.Ln(cad, [[.14, .8, .04, 0, .36, .12, 0x2a2238]]); M.h2 = K.Ln(cad, [[.09, 1.15, .04, 0, .52, .15, 0xc23a2a]]); M.cad = cad;
    // la fontaine : l'eau qui jaillit
    var eau = new K.Lambert({ color: 0xbfeaff, transparent: true, opacity: .62, depthWrite: false }); M.jets = new K.Group(); M.jets.position.set(-308.5, 22, -299.5); g.add(M.jets); var arcs = []; for (i = 0; i < 8; i++) { a = i / 8 * TAU; for (var j = 0; j < 7; j++) { var s = j / 6, rr = .5 + s * 2.7, hh = 2.4 + s * 3.4 * (1 - s) * 1.5 - s * 1.5; arcs.push([.16, .16 + .3 * s, .3, sin(a) * rr, hh, cos(a) * rr, 0xffffff, 0, a, 0]); } } K.Ln(M.jets, arcs, 0, 0, 0, eau); K.Ln(M.jets, [[.22, 1.6, .22, 0, 3.5, 0, 0xffffff], [.4, .3, .4, 0, 4.3, 0, 0xffffff]], 0, 0, 0, eau); M.jets.traverse(function (o) { if (o.isMesh) o.castShadow = false; });
    // la balançoire, les pigeons, les chats, le ballon rouge
    M.balan = [-.8, .8].map(function (u, n) { var b2 = new K.Group(); b2.position.set(-339.5 + u, 24.75, -238.5); K.Ln(b2, [[.04, 2, .04, -.3, -1, 0, 0xc8ccd4], [.04, 2, .04, .3, -1, 0, 0xc8ccd4], [.7, .08, .34, 0, -2, 0, n ? 0x3f9a5a : 0x2f7ad0]]); g.add(b2); return b2; });
    M.pig = []; for (i = 0; i < 9; i++) { var p = new K.Group(), g1 = [0x8a94a4, 0xa8b0bc, 0x707a8c][i % 3]; K.Ln(p, [[.16, .18, .32, 0, .2, 0, g1], [.12, .14, .12, 0, .36, -.14, 0x5a7a6a], [.04, .04, .08, 0, .35, -.23, 0xffb04a], [.12, .04, .16, 0, .2, .2, 0x50586a], [.03, .1, .03, -.04, .05, 0, 0xe8707a], [.03, .1, .03, .04, .05, 0, 0xe8707a]]); var ai = K.Ln(p, [[.7, .03, .2, 0, 0, 0, g1]], 0, .26, .02); g.add(p); M.pig.push({ m: p, a: ai, x: -304 + cos(i * 2.4) * (1 + i * .4), z: -290 + sin(i * 2.4) * (1 + i * .25), t: 0, y: 0, ph: i * 1.7, yaw: i }); p.position.set(M.pig[i].x, 22, M.pig[i].z); }
    M.ronron = chatM(K, 0xe8953a, 0xfff4e0); g.add(M.ronron); M.ronronR = K.beam(0xffb04a, 14); g.add(M.ronronR); M.moutarde = chatM(K, 0x3a3a44, 0xffffff); M.moutarde.position.set(-303.4 - 3.8, 22, -256); g.add(M.moutarde);
    M.ballon = new K.Group(); K.Ln(M.ballon, [[.5, .6, .5, 0, 0, 0, 0xe8323a], [.6, .44, .44, 0, .02, 0, 0xe8323a], [.44, .44, .6, 0, .02, 0, 0xe8323a], [.1, .1, .1, 0, -.36, 0, 0xb8222a], [.02, 1.1, .02, 0, -.9, 0, 0xffffff], [.1, .16, .02, -.15, .12, -.31, 0xffffff]]); M.ballon.visible = false; O.racine.add(M.ballon);
    // le héros du film, sur l'écran du cinéma
    var ec = vers(PAR.cinema, 12.5, 23.6, 17.3); M.star = new K.Group(); M.star.position.set(ec[0], ec[1], ec[2]); M.star.rotation.y = cap(PAR.cinema); K.Ln(M.star, [[1.1, .9, .3, 0, .7, 0, 0xe86a9a], [.9, .3, .3, 0, 1.25, 0, 0xe86a9a], [1, .2, .34, 0, 1.4, 0, 0x1c3f8a], [.5, .2, .34, 0, 1.56, 0, 0x1c3f8a], [.26, .3, .04, -.25, .8, -.17, 0xffffff], [.26, .3, .04, .25, .8, -.17, 0xffffff], [.12, .16, .04, -.22, .78, -.2, 0x14101c], [.12, .16, .04, .28, .78, -.2, 0x14101c], [.4, .06, .04, 0, .45, -.17, 0x8a2a4a], [.18, .5, .2, -.6, .1, 0, 0xe86a9a], [.18, .4, .2, -.2, .1, 0, 0xe86a9a], [.18, .4, .2, .2, .1, 0, 0xe86a9a], [.18, .5, .2, .6, .1, 0, 0xe86a9a], [.5, .34, .06, .95, .2, -.1, 0xffffff], [.5, .34, .06, -.95, .3, -.1, 0xffe9a0], [.1, .1, .07, .95, .2, -.13, 0xd23b3b]]); M.star.visible = false; g.add(M.star); M.starX = ec;
    // les rayons de la livraison
    M.rayons = LIVRES.map(function (l) { var b3 = K.beam(0xff9a3d, 30); b3.position.set(l[1], 22, l[2]); b3.visible = false; g.add(b3); return b3; });
    M.bornes = [0, 1, 2, 3, 4, 5, 6, 7].map(function (n) { return pt(PAR.arcade, n < 4 ? 2.9 : PAR.arcade.W - 2.9, 2.8 + (n % 4) * 1.9); });
    // les promeneurs
    var T1 = boucle([[-346.5, -284.6], [-271, -284.6], [-271, -332.2], [-346.5, -332.2]]), T2 = boucle([[-271, -274.5], [-346.5, -274.5], [-346.5, -226.8], [-271, -226.8]]), cer = []; for (i = 0; i < 16; i++) cer.push([-308.5 + cos(i / 16 * TAU) * 10.3, -299.5 + sin(i / 16 * TAU) * 10.3]); var T3 = boucle(cer), T4 = boucle([[-368, -342.6], [-275, -342.6], [-275, -345.8], [-368, -345.8]]), T5 = boucle([[-407, -314.5], [-407, -273], [-390.3, -273], [-390.3, -314.5]]);
    var LK = [[T1, 20, 'Lila', { haut: 0xe07a9a, cheveux: 0x6a3a1e, cheveuxLongs: 1 }], [T1, 120, 'Papi Biscotte', { haut: 0x5a7a5a, cheveux: 0xe0e0e6, chapeau: 'paille', barbe: 0xe0e0e6 }], [T1, -70, 'Tom', { haut: 0x3a8ad0, taille: .72, cheveux: 0xc87a34 }], [T2, 30, 'Nina', { haut: 0xffc23b, bas: 0x7a4ab8, cheveux: 0x1a1a22, couettes: 1, taille: .74, peau: 0x9a6a44 }], [T2, 100, 'Monsieur Pressé', { haut: 0x30343c, foulard: 0xd23b3b, lunettes: 1 }], [T2, -80, 'Rosalie', { haut: 0x3f9a5a, cheveux: 0xe8752a, chignon: 1 }], [T3, 5, 'Zazou', { haut: 0x7cf0ff, bas: 0xe85a94, cheveux: 0x3ae07a, peau: 0xc98a5a }], [T4, 40, 'Hugo', { haut: 0xf4f4f4, rayures: 0x2f6fae, chapeau: 'marin', peau: 0x8a5a3a }], [T4, 130, 'Capucine', { haut: 0xc86ae0, chapeau: 'paille', cheveux: 0xffd98a, cheveuxLongs: 1 }], [T5, 20, 'Vieux Loup', { haut: 0x24406a, barbe: 0xf4f4f4, chapeau: 'marin', cheveux: 0xf4f4f4 }]];
    M.hab = LK.slice(0, REG.HABITANTS).map(function (l, n) { var md = OC.perso(K, l[3]); g.add(md); md.traverse(function (o) { if (o.isMesh && n % 2) o.castShadow = false; }); return { nom: l[2], ico: '👋', col: '#3a6ab0', pitch: l[3].taille ? 1.6 : .8 + n % 4 * .15, m: md, b: l[0], d: l[1], v: (l[2] === 'Monsieur Pressé' ? 2.6 : 1.15 + n % 3 * .15) * (n % 2 ? -1 : 1), x: 0, z: 0, yaw: 0, talkT: 0, n: n, phrase: n, arret: 0 }; });
    // les voitures qui roulent
    var R1 = boucle([[-350.3, -278.3], [-266.7, -278.3], [-266.7, -222.7], [-350.3, -222.7]], 4), R2 = boucle([[-264.3, -280.7], [-352.7, -280.7], [-352.7, -220.3], [-264.3, -220.3]], 4), R3 = boucle([[-350.3, -336.3], [-266.7, -336.3], [-266.7, -280.7], [-350.3, -280.7]], 4);
    M.traf = [[R1, 30, 0x3f9a5a, 0], [R2, 100, 0xffc23b, 1], [R3, 60, 0x5a7ad8, 2]].slice(0, REG.VOITURES).map(function (l) { var gr = new K.Group(), T = new Tas(); voiture(T, ici(0, 0, 0), l[2], l[3], 0); maille(T, gr); gr.position.y = 22; g.add(gr); return { m: gr, b: l[0], d: l[1], v: 0, x: 0, z: 0, yaw: null }; });
    // La Croustillante : la vraie voiture qu'on peut conduire
    var C0 = O.game.vehicles && O.game.vehicles.cars && O.game.vehicles.cars[0]; if (C0) { try { var gm = new K.Group(), T6 = new Tas(); voiture(T6, ici(0, 0, 0), 0xff8a2a, 1, 0, true); boite(T6, ici(0, 0, 0), 0, 2.1, -.5, .4, .3, 1.4, 0xe0a050); boite(T6, ici(0, 0, 0), 0, 2.16, -1.2, .6, .24, .3, 0xe0a050); boite(T6, ici(0, 0, 0), 0, 2.16, .2, .6, .24, .3, 0xe0a050); maille(T6, gm); gm.userData.wheels = [[-1, -1.3], [1, -1.3], [-1, 1.3], [1, 1.3]].map(function (q) { var ro = new K.Group(); K.Ln(ro, [[.24, .48, .68, 0, 0, 0, 0x1c1e24], [.24, .68, .48, 0, 0, 0, 0x1c1e24], [.27, .3, .3, 0, 0, 0, 0xd8dce4]]); ro.rotation.order = 'YXZ'; ro.position.set(q[0] * .78, .34, q[1]); gm.add(ro); return ro; }); M.auto = new C0.constructor(O.game, { x: -338.5, y: 22, z: -282.3, yaw: PI / 2 }, { name: 'la Croustillante', model: function () { return gm; } }); O.game.vehicles.list.push(M.auto); O.game.vehicles.cars.push(M.auto); } catch (e) { console.error('ville voiture', e); } }
    // la barque à moteur du port
    var bq = new K.Group(), T7 = new Tas(); barque(T7, ici(0, 0, 0), 0xf0b429, 0x2f6fae); maille(T7, bq); bq.children.forEach(function (o) { o.position.y = -21.86; }); K.Ln(bq, [[.4, .5, .34, 0, .8, 1.7, 0x50565e], [.44, .12, .38, 0, 1.08, 1.7, 0xd23b3b], [.12, .8, .12, 0, .1, 1.8, 0x50565e]]);
    M.bateau = O.bateau({ kind: 'bat-ville', nom: 'la Sardine Joyeuse', modele: bq, x: -424, z: -299.2, yaw: PI / 2, vitesse: 13, accel: 4.5, frein: 1.7, virage: 1.35, long: 4.4, large: 1.9, enterR: 4.8, siege: { x: 0, y: .5, z: .6 }, moteur: true, gite: .09, cam: { d: 8, h: 1.8 } }); M.bateau.mcMoi = true;
    M.lampe = new K.Point(0xffdca8, 0, 15, 1.2); M.lampe.position.set(-287, 25, -293); g.add(M.lampe);
    M.ms = Date.now() - t0; M.quads = NB;
  }

  M = OC.module({
    id: 'ville',
    etat: function () { return { vu: {}, visite: 0, let: 0, letP: [], cro: 0, chat: 0, chatN: 0, enq: 0, ind: [], bouquet: 0, ballon: 0, record: 0, fini: 0 }; },
    init: function (O) {
      M.gens = []; construire(O); gens(O);
      // les 6 lettres et les 3 indices
      LETTRES.forEach(function (l, i) { O.objet({ boites: [[.6, .42, .05, 0, 0, 0, i === 3 ? 0xff9ad5 : 0xffffff], [.12, .12, .07, .18, .1, 0, 0xd23b3b], [.4, .04, .07, -.04, -.08, 0, 0x8a94a4]], x: l[0], y: l[2], z: l[1], couleur: 0xffe04a, unique: false, visible: function () { var s = S(); return s.let === 1 && s.letP.indexOf(i) < 0; }, pris: function (o, O2) { var s = S(); s.letP.push(i); O2.toast('💌 Lettre ' + s.letP.length + ' / 6' + (s.letP.length === 6 ? ' : rapporte-les à Firmin, à la Poste !' : ''), '#ffe04a', true); O2.sauver(); } }); });
      INDS.forEach(function (l, i) { O.objet({ boites: [[.5, .08, .5, 0, 0, 0, 0xffffff], [.16, .3, .06, 0, .1, 0, [0xffffff, 0xf2c078, 0xfff4e0][i]], [.3, .1, .1, 0, .1, 0, 0x7cc8ff]], x: l[0], y: l[1], z: l[2], couleur: 0x7cc8ff, unique: false, visible: function () { var s = S(); return s.enq === 1 && s.ind.indexOf(i) < 0; }, pris: function (o, O2) { var s = S(); s.ind.push(i); O2.toast(l[3] + ' (' + s.ind.length + ' / 3)', '#9fd8ff', true); if (s.ind.length === 3) O2.game.later(3, function () { O2.toast("🔎 3 indices ! Retourne voir l'inspecteur Loupiot, sur la place", '#9fd8ff', true); }); O2.sauver(); } }); });
      M.pret = true;
    },
    sync: function () { if (!M.pret) return; var s = S(), c = CHAT[min(s.chatN, 2)]; M.ronron.visible = s.chat < 2 || s.chat === 3; if (s.chat === 3) { var q = pt(PAR.mairie, 10.6, 9.5); M.ronron.position.set(q.x, 23.1, q.z); M.ronron.rotation.y = 0; } else { M.ronron.position.set(c[0], c[1], c[2]); M.ronron.rotation.y = c[3]; } M.ronronR.visible = s.chat === 1; M.ronronR.position.copy(M.ronron.position); },
    update: function (dt, O) {
      if (!M.pret) return; var g = O.game, pl = g.player, p = pl.pos, s = M.s, t = O.t, i, dc = hyp(p.x + 310, p.z + 275), pres = dc < 190;
      M.g.visible = dc < REG.VOIR + 110;
      if (s.ballon === 1) { var bl = M.ballon, vb2 = !pl.vehicle && !O.teteSousEau; bl.visible = vb2; if (vb2) { var bx = p.x + cos(pl.yaw) * .75, bz = p.z - sin(pl.yaw) * .75, f = min(1, dt * 4); if (hyp(bl.position.x - bx, bl.position.z - bz) > 12) bl.position.set(bx, p.y + 2.7, bz); bl.position.x += (bx - bl.position.x) * f; bl.position.y += (p.y + 2.7 + sin(t * 2) * .1 - bl.position.y) * f; bl.position.z += (bz - bl.position.z) * f; bl.rotation.z = sin(t * 1.3) * .1; } } else M.ballon.visible = false;
      if (M.liv) majLivraison(dt, O);
      if (!pres) { if (!M.loin) { M.loin = true; M.gens.forEach(function (n) { n.visible = false; }); if (M.jeu) { M.jeu = null; O.bandeau(''); } } return; } M.loin = false;
      var tic = M.tic = (M.tic || 0) + 1, W = O.W;
      // la nuit : fenêtres et halos
      if (tic % 15 === 1) { var d1 = 0, W0 = O.v, di = 0, n = g.night || 0, nu = n > .3; M.fen.visible = nu; M.hal.visible = nu; if (nu) { M.fen.material.opacity = min(1, n * 1.3) * .92; M.hal.material.opacity = min(1, n); } M.lum.material.color.setScalar(.95 + n * .9);
        M.dedans.forEach(function (d) { d.g.visible = hyp(p.x - d.x, p.z - d.z) < REG.DEDANS; if (d.g.visible && !d.fait && !d1) { d1 = d.fait = 1; var Th = new Tas(), rh = OC.outils.hasard(d.b.x0 * 7 + d.b.z0 + 9999); if (d.b.neuf) dedans(d.b, Th, W0, rh); etages(d.b, Th, rh); M.peindre(Th); maille(Th, d.g, M.mi); } if (p.y < 26 && p.x > d.b.x0 - 1 && p.x < d.b.x1 + 2 && p.z > d.b.z0 - 1 && p.z < d.b.z1 + 2) { M.lampe.position.set(d.x + .5, 25.2, d.z + .5); di = d.b.D > 14 || d.b.W > 14 ? 12 : 7; } }); M.lampe.intensity = di; M.gens.forEach(function (q) { q.visible = hyp(p.x - q.x, p.z - q.z) < (q === M.loup || q === M.gaston ? 80 : 38) || q === M.gaston && s.enq === 2 && dc < 180; });
        var h = (O.I.dayT == null ? .3 : O.I.dayT) * 24; M.h1.rotation.z = -h / 12 * TAU; M.h2.rotation.z = -(h % 1) * TAU; }
      // l'ascenseur : E pour monter, E en regardant par terre pour descendre
      if (!pl.vehicle && p.y < 90) for (var ia = 0; ia < BATS.length; ia++) { var ba = BATS[ia]; if (p.x < ba.x0 || p.x > ba.x1 + 1 || p.z < ba.z0 || p.z > ba.z1 + 1) continue; var np = ba.et + (ba.toit === 'plat' ? 1 : 0), pa = pt(ba, ba.lu + .5, 1.55); if (np < 2 || hyp(p.x - pa.x, p.z - pa.z) > 1.15) break; var et = p.y < 25 ? 0 : min(np - 1, rond((p.y - 27) / 4) + 1), desc = et === np - 1 || et > 0 && pl.pitch < -.55, vers2 = desc ? et - 1 : et + 1; if (et === np - 1 && et > 1 && pl.pitch > -.55) { vers2 = 0; } var nomE = vers2 === 0 ? 'au rez-de-chaussée' : vers2 >= ba.et ? 'sur le toit' : 'à l\'étage ' + vers2; if (O.pressE((ba.maison ? 'aller ' : 'ascenseur : ') + nomE + (et > 0 && et < np - 1 && !desc ? ' (regarde par terre pour descendre)' : ''))) { O.son('gate', { vol: .35, pitch: 1.5 }); (function (yy, qa) { O.fondu(function () { O.tp(qa.x, yy, qa.z, pl.yaw); }); })((vers2 === 0 ? 22 : 27 + (vers2 - 1) * 4) + .05, pa); } break; }
      // l'annonce de la première visite
      if (!s.visite && dc < 100 && p.y < 70 && O.I.mode === 'playing') { s.visite = 1; O.popup({ title: 'CHOOPS-SUR-MER', text: '🏘️ Une vraie petite ville au bord de la mer ! Entre dans les magasins, parle aux habitants', sub: 'Le maire, le facteur, la boulangère et un inspecteur ont besoin de toi', color: '#7fe0ff', legendary: true }); O.son('victory'); O.sauver(); }
      if (M.jeu || hyp(p.x + 279, p.z + 267) < 12) majArcade(dt, O);
      // le film
      M.star.visible = !!M.film; if (M.film) { M.star.position.z = M.starX[2] + sin(t * .8) * 5; M.star.position.y = M.starX[1] + abs(sin(t * 5)) * .4; M.star.rotation.z = sin(t * 5) * .12; }
      if (M.film) { M.film.t -= dt; if (hyp(p.x + 250, p.z + 280) > 18) M.film = null; else if (M.film.t <= 0) { if (M.film.i >= FILM.length) { M.film = null; O.finDire(); } else { O.dire({ nom: 'LE POULPE FACTEUR', ico: '🎞️', col: '#a8283a', x: p.x, z: p.z, pitch: .7 + M.film.i * .15 }, FILM[M.film.i++], 5.6); M.film.t = 5.8; } } }
      // le chat du maire
      if (s.chat === 1 && !pl.vehicle) { var c = CHAT[s.chatN]; M.ronron.children[0] && (M.ronron.position.y = c[1] + abs(sin(t * 3)) * .04); if (hyp(p.x - c[0], p.z - c[2]) < 2.6 && abs(p.y - c[1]) < 2) { O.eclat(c[0], c[1] + .5, c[2], [0xffb04a, 0xffffff], 14); O.son('villager', { pitch: 2.2 }); if (s.chatN < 2) { s.chatN++; O.toast(s.chatN === 1 ? '🐱 « Miaou ! Trop lent ! » Ronron a sauté sur le toit du coiffeur !' : '🐱 « Miaaaou ! » Il a traversé le petit pont, vers les Bijoux Brillants !', '#ffd0a0', true); } else { s.chat = 2; O.toast('🐱 Tu as attrapé Ronron ! Ramène-le au maire, à la mairie', '#ffd34d', true); } O.sync(); O.sauver(); } }
      // le trampoline du parc
      if (!pl.vehicle && hyp(p.x + 313.5, p.z + 235.5) < 1.8 && p.y < 22.4 && pl.vel.y <= .5) { pl.vel.y = 13.5; O.son('pickup', { pitch: 1.5 }); }
      if (dc > 150) return;
      M.jets.scale.set(1, 1 + sin(t * 5) * .05, 1); M.jets.rotation.y = t * .25; M.balan[0].rotation.x = sin(t * 1.7) * .5; M.balan[1].rotation.x = sin(t * 1.5 + 1) * .3;
      // la fumée des cheminées
      if (tic % 24 === 0 && g.effects.puff) { var bf = BATS[bas(Math.random() * BATS.length)]; if (bf.fumee && hyp(bf.fumee[0] - p.x, bf.fumee[2] - p.z) < 60) { (M.vf || (M.vf = new O.K.V3())).set(bf.fumee[0], bf.fumee[1], bf.fumee[2]); g.effects.puff(M.vf, { n: 1, color: 0xf0f0f4, size: .4, grow: .8, life: 3, rise: 1.2, spread: .1, alpha: .45 }); } }
      promeneurs(dt, O, p, pl, t); circulation(dt, O, p, pl); pigeons(dt, p, t, O);
      if (!pl.vehicle && hyp(p.x - M.moutarde.position.x, p.z - M.moutarde.position.z) < 1.8 && O.pressE('caresser le chat 🐈')) { O.son('villager', { pitch: 2.4 }); O.toast('🐈 Rrrrron... Moutarde a l\'air contente. Elle te laisse 3 poils en cadeau.', '#ffd0a0'); O.eclat(M.moutarde.position.x, 23, M.moutarde.position.z, [0xff7a9a, 0xffb0c8], 12); }
      // on ne traverse pas les voitures garées
      if (!pl.vehicle && p.y < 23.3) for (i = 0; i < GAREES.length; i++) { var q2 = GAREES[i], ddx = p.x - q2.x, ddz = p.z - q2.z; if (abs(ddx) > 3 || abs(ddz) > 3) continue; var le = abs(sin(q2.a)) > .5, hx = le ? 2.2 : 1.15, hz = le ? 1.15 : 2.2, px = hx - abs(ddx), pz = hz - abs(ddz); if (px > 0 && pz > 0) { if (px < pz) p.x += (ddx < 0 ? -px : px); else p.z += (ddz < 0 ? -pz : pz); } }
      void W;
    }
  });
  function promeneurs(dt, O, p, pl, t) {
    var s = M.s, i, h, best = null, bd = 2.7;
    for (i = 0; i < M.hab.length; i++) {
      h = M.hab[i]; var d = hyp(p.x - h.x, p.z - h.z), stop = d < 2.6 && p.y < 25 && !pl.vehicle; if (stop) { if (d < bd) { bd = d; best = h; } h.arret = .8; } else h.arret -= dt;
      var m = h.arret <= 0 || !h.x; if (m) h.d += h.v * dt; var o = sur(h.b, h.d); h.x = o.x; h.z = o.z; h.m.visible = d < 75; if (!h.m.visible && h.vu) continue; h.vu = 1; h.m.position.set(o.x, S0, o.z); h.talkT = max(0, h.talkT - dt);
      var sg = h.v < 0 ? -1 : 1, y = m ? Math.atan2(-o.dx * sg, -o.dz * sg) : Math.atan2(-(p.x - h.x), -(p.z - h.z)), e = y - h.m.rotation.y; h.m.rotation.y += Math.atan2(sin(e), cos(e)) * min(1, dt * 7); if (d < 45) OC.animer(h.m, t * (abs(h.v) > 2 ? 1.2 : .8) + i, m, h.talkT > 0, false);
    }
    if (!best) return; for (i = 0; i < M.gens.length; i++) if (M.gens[i].visible && hyp(p.x - M.gens[i].x, p.z - M.gens[i].z) < 3.4) return;
    if (s.bouquet) { if (O.pressE('offrir ton bouquet à ' + best.nom + ' 💐')) { s.bouquet = 0; s.offerts = (s.offerts || 0) + 1; O.dire(best, "Pour MOI ? Oh ! C'est le plus beau bouquet du monde. Et la coccinelle, je l'appelle Pépette. Tiens, c'est pour toi !"); O.eclat(best.x, 24, best.z, [0xff6a9a, 0xffd23b, 0xffffff, 0xc86ae0], 40); O.toast('💐 ' + best.nom + ' est aux anges ! ' + O.payer(15, 'Un bouquet offert'), '#ffd0e4'); O.sauver(); } }
    else if (O.pressE('dire bonjour à ' + best.nom + ' 👋')) { O.dire(best, BONJOURS[best.phrase % BONJOURS.length]); best.phrase += 3; }
  }
  function circulation(dt, O, p, pl) {
    var q = (pl.vehicle || pl).pos, i, j;
    for (i = 0; i < M.traf.length; i++) {
      var c = M.traf[i], fx = -sin(c.yaw || 0), fz = -cos(c.yaw || 0), stop = false, dx = q.x - c.x, dz = q.z - c.z, av = dx * fx + dz * fz, la = abs(dx * fz - dz * fx); if (av > -.5 && av < 6.5 && la < 1.9 && q.y < 25) stop = true;
      for (j = 0; j < M.traf.length && !stop; j++) if (j !== i) { var o2 = M.traf[j]; dx = o2.x - c.x; dz = o2.z - c.z; av = dx * fx + dz * fz; la = abs(dx * fz - dz * fx); if (av > .5 && av < 6 && la < 1.7 && (j < i || cos(o2.yaw - c.yaw) > .5)) stop = true; }
      if (M.auto && !stop) { dx = M.auto.pos.x - c.x; dz = M.auto.pos.z - c.z; av = dx * fx + dz * fz; la = abs(dx * fz - dz * fx); if (av > 0 && av < 5.5 && la < 1.5) stop = true; }
      c.v += ((stop ? 0 : 5.2) - c.v) * min(1, dt * (stop ? 6 : 1.4)); c.d += c.v * dt; var o = sur(c.b, c.d); c.x = o.x; c.z = o.z; var y = Math.atan2(-o.dx, -o.dz); if (c.yaw == null) c.yaw = y; var e = y - c.yaw; c.yaw += Math.atan2(sin(e), cos(e)) * min(1, dt * 6); c.m.position.x = c.x; c.m.position.z = c.z; c.m.rotation.y = c.yaw; c.m.visible = hyp(p.x - c.x, p.z - c.z) < 150;
      if (stop && c.v < .4 && !pl.vehicle && hyp(q.x - c.x, q.z - c.z) < 5 && O.I.time > (M.klax || 0)) { M.klax = O.I.time + 9; O.toast('🚗 « Pouêt pouêt ! Prends ton temps, je ne suis pas pressé ! »', '#ffe9b8'); }
    }
  }
  function pigeons(dt, p, t, O) {
    if (hyp(p.x + 304, p.z + 290) > 80) return;
    for (var i = 0; i < M.pig.length; i++) {
      var q = M.pig[i], m = q.m, d = hyp(p.x - q.x, p.z - q.z);
      if (q.t <= 0 && d < 4.2 && p.y < 26) { q.t = 7 + i * .3; q.an = Math.atan2(q.z - p.z, q.x - p.x); if (O.I.time > (M.pigS || 0)) { M.pigS = O.I.time + 4; O.son('enter', { vol: .3, pitch: 2 }); } }
      if (q.t > 0) { q.t -= dt; var T0 = 7 + i * .3, f = 1 - max(0, q.t) / T0, r = sin(f * PI) * 13, a = q.an + f * TAU; m.position.set(q.x + cos(a) * r, 22 + sin(f * PI) * 9, q.z + sin(a) * r); m.rotation.y = -a - PI * .5; q.a.rotation.z = sin(t * 26 + i) * .9; q.a.scale.x = 1.3; }
      else { q.a.rotation.z = 0; q.a.scale.x = .34; var w = sin(t * .5 + q.ph); m.position.set(q.x + sin(t * .3 + q.ph) * .8, 22, q.z + cos(t * .23 + q.ph) * .8); m.rotation.y = q.yaw + sin(t * .4 + q.ph) * 1.5; m.rotation.x = w > .3 ? abs(sin(t * 7)) * .5 : 0; }
    }
  }
  OC.ville = M; M.plan = { BATS: BATS, PAR: PAR, pt: pt, LETTRES: LETTRES, INDS: INDS, CHAT: CHAT, LIVRES: LIVRES };
  /* FAIT : 37 bâtiments (15 où l'on entre), rues, place, parc, école, gare des bus, port et barque, route vers le circuit, 18 personnages, 10 promeneurs,
     3 voitures qui roulent, La Croustillante (voiture à conduire), 4 missions + médaille, salle d'arcade, cinéma, trampoline, éclairage de nuit.
     RESTE / FRAGILE : la peinture suit le plan d'origine (une vitre cassée laisse son cadre) ; les meubles dessinés (chaises, tables) se traversent. Tests : /home/user/work/t/ville/t*.js */
})();
