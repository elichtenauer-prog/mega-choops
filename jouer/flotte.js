/* MEGA CHOOPS - LA FLOTTE, LES BASES ET LES BARRAGES (janvier 2027). Les modèles sont dans flotte-modeles.js, la mission dans flotte-mission.js.
   - La Base navale de la Baie (au nord de la ville, par la route) : QG, caserne, hangar, tour, trois jetées et six navires à quai avec leurs marins.
   - La Station Radar (Grandes Terres, à l'ouest) et le Camp du Scorpion (désert), plus quatre barrages sur les routes.
   - Deux navires patrouillent pour de vrai autour du monde.
   Tout est posé à la demande (tampons de terres-vivantes.js) : rien en mémoire tant qu'on est loin. Les soldats sont dessinés tous ensemble. */
(function () {
  'use strict';
  var OC = window.MCOcean, MT = window.MCTerres, F = OC && OC.flotteModeles; if (!OC || !MT || !F || !OC.tampon) return;
  var sin = Math.sin, cos = Math.cos, PI = Math.PI, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, rond = Math.round, MER = OC.MER;
  var O, K, G, W, L = OC.flotte = { navires: {}, quais: [], mer: [], sites: [], t: 0 };
  function angle(a) { return Math.atan2(sin(a), cos(a)); }

  // ================= 1. LES LIEUX (à changer ici si un autre chantier a besoin de la place) =================
  var B = L.B = { x: -262, z: -455 };   // le bord du quai de la base navale
  var S = L.LIEUX = {
    navale: { id: 'fl-navale', nom: 'Base navale de la Baie', ico: '⚓', x: -322, z: -455, plat: 44, h: 22, r: 105, at: [-284, 22.05, -455.5] },
    radar: { id: 'fl-radar', nom: 'Station Radar', ico: '📡', x: -540, z: -1052, plat: 30, h: 27, r: 40, at: [-514, 27.05, -1051.5] },
    desert: { id: 'fl-desert', nom: 'Camp du Scorpion', ico: '🏕️', x: 436, z: -812, plat: 29, h: 22, r: 38, at: [410, 22.05, -811.5] },
    b1: { id: 'fl-b1', nom: 'Barrage de la Baie', ico: '🚧', x: -350, z: -383, plat: 12, h: 22, r: 16, barrage: 1 },
    b2: { id: 'fl-b2', nom: 'Barrage du Val', ico: '🚧', x: -303, z: -747, plat: 12, h: 22, r: 16, barrage: 1 },
    b3: { id: 'fl-b3', nom: 'Barrage du Désert', ico: '🚧', x: 358, z: -905, plat: 12, h: 22, r: 16, barrage: 1, sable: 1 },
    b4: { id: 'fl-b4', nom: 'Barrage du Château', ico: '🚧', x: 70, z: -958, plat: 11, h: 22, r: 16, barrage: 1 }
  };
  Object.keys(S).forEach(function (k) { var l = S[k]; MT.LIEUX.push({ id: l.id, nom: l.nom, x: l.x, z: l.z, plat: l.plat, h: l.h, type: 'militaire' }); });
  if (OC.voyages && OC.voyages.L) ['navale', 'radar', 'desert'].forEach(function (k) { var l = S[k]; OC.voyages.L.push({ id: l.id, ico: l.ico, nom: l.nom, x: l.x, z: l.z, r: l.r, at: l.at, yaw: k === 'navale' ? -PI / 2 : k === 'radar' ? PI / 2 : -PI / 2 }); });

  // ================= 2. LES CASES SOLIDES des navires à quai et des engins (on peut monter dessus), sans toucher aux blocs =================
  var cases = new Map(), muet = 0;   // "cx,cz" -> Map(case -> lot)
  function cle(x, y, z) { return ((y << 5 | (z & 31)) << 5) | (x & 31); }
  function poserCases(lot, liste) { liste.forEach(function (q) { var k = (q[0] >> 5) + ',' + (q[2] >> 5), m = cases.get(k); if (!m) cases.set(k, m = new Map()); m.set(cle(q[0], q[1], q[2]), lot); }); }
  function oterCases(lot) { cases.forEach(function (m) { m.forEach(function (v, k) { if (v === lot) m.delete(k); }); }); }
  L.solide = function (x0, y0, z0, x1, y1, z1) { var l = []; for (var x = bas(x0); x <= bas(x1); x++) for (var y = y0; y <= y1; y++) for (var z = bas(z0); z <= bas(z1); z++) l.push([x, y, z]); poserCases('decor', l); };
  var jeu0 = OC.jeu; OC.jeu = function (game, kit) {
    var J = jeu0(game, kit); if (!J) return J; W = J.W; var g0 = W.get.bind(W), m0, dernier = '', dm = null;
    W.get = function (x, y, z) { if (!muet && y > 18 && y < 40 && z < -380 && J.I.world === 'iles') { var k = (x >> 5) + ',' + (z >> 5); if (k !== dernier) { dernier = k; dm = cases.get(k); } if (dm && dm.has(cle(x, y, z))) return 28; } return g0(x, y, z); };
    L.oublie = function () { dernier = ''; };
    m0 = W.mesh; W.mesh = function (c) { muet++; try { return m0.call(W, c); } finally { muet--; } };
    return J;
  };

  // ================= 3. LES CONSTRUCTIONS EN BLOCS =================
  // un bâtiment militaire : murs, bandeau de vitres, toit plat ; face = côté de la porte (N, S, E, O) ; f(R) pose les meubles
  function batiment(C, o) {
    var v = C.v, R = MT.batir.repere(C, o.x, o.z, o.face, o.w, o.d), w = o.w, d = o.d, y = o.y || 22, n = o.et || 1, hh = o.h || 4, u, k, h, e, p = R.p, mur = o.mur || v.CONCRETE, pu = o.pu == null ? bas(w / 2) - 1 : o.pu, pl = o.pl || 2, ph = o.ph || 3;
    R.b(-1, y, -2, w, y + n * (hh + 1) + 3, d, 0); R.b(-1, y - 1, -1, w, y - 1, d, v.GRAVEL); R.b(0, y - 2, 0, w - 1, y - 1, d - 1, o.sol || v.MARBLE);
    for (e = 0; e < n; e++) { var Y = y + e * (hh + 1);
      for (u = 0; u < w; u++) for (k = 0; k < d; k++) { var bo = u === 0 || k === 0 || u === w - 1 || k === d - 1, co = (u === 0 || u === w - 1) && (k === 0 || k === d - 1); for (h = 0; h < hh; h++) if (bo) p(u, Y + h, k, co ? v.METALF : h === 0 ? (o.pied || v.STONE) : h === 2 && hh < 6 && (k > 0 && k < d - 1 ? k % 3 !== 0 : u % 3 !== 0) ? v.WINDOW : mur); p(u, Y + hh, k, bo ? v.METALF : o.plafond || v.CONCRETE); }
      for (u = 2; u < w - 1; u += 4) for (k = 2; k < d - 1; k += 4) p(u, Y + hh, k, v.LAMP); }
    for (u = pu; u < pu + pl; u++) for (h = 0; h < ph; h++) p(u, y + h, 0, 0);
    for (u = 0; u < w; u++) for (k = 0; k < d; k++) if (u === 0 || k === 0 || u === w - 1 || k === d - 1) if ((u + k) % 2 === 0) p(u, y + n * (hh + 1), k, v.STONE);
    if (o.f) o.f(R, v, y); return R;
  }
  function escalier(R, v, y, u, k0, n) { for (var i = 0; i < n; i++) { for (var h = 0; h < 4; h++) R.p(u, y + i + 1 + h, k0 + i, 0); R.p(u, y + i, k0 + i, v.PLANKS); } }
  function muret(C, x0, z0, x1, z1, trou, y) { var v = C.v; for (var x = min(x0, x1); x <= max(x0, x1); x++) for (var z = min(z0, z1); z <= max(z0, z1); z++) { if (trou && trou(x, z)) continue; var s = C.sol(x, z); if (y != null) s = y; for (var h = s - 1; h < s + 3; h++) C.set(x, h, z, h === s + 2 ? ((x + z) % 2 ? 0 : v.METALF) : (x + z) % 6 === 0 ? v.METALF : v.CONCRETE); } }

  // ---- la base navale ----
  var jetees = [{ z: -488, l: 42 }, { z: -456, l: 72 }, { z: -420, l: 98 }];
  OC.tampon({ id: 'fl-navale', x0: -349, z0: -500, x1: -160, z1: -400, f: function (C) {
    var v = C.v, x, y, z, i, h;
    // la grande dalle du port, ses bords de pierre jusqu'au fond
    for (x = -310; x < B.x; x++) for (z = -498; z <= -412; z++) { for (y = 22; y < 34; y++) C.set(x, y, z, 0); var bord = x > B.x - 3 || z < -496 || z > -415; C.set(x, 21, z, bord ? v.STONE : (x % 8 === 0 || z % 8 === 0) ? v.GRAVEL : v.CONCRETE); C.set(x, 20, z, v.STONE); if (bord && (x === B.x - 1 || z === -498 || z === -412)) for (y = 8; y < 20; y++) if (C.sol(x, z) <= y) C.set(x, y, z, v.STONE); if (x === B.x - 1 && z % 2) C.set(x, 21, z, v.GOLDBRICK); }
    jetees.forEach(function (j) { for (x = B.x; x < B.x + j.l; x++) for (z = j.z; z < j.z + 4; z++) { C.set(x, 21, z, z === j.z || z === j.z + 3 ? v.STONE : v.PLANKS); C.set(x, 20, z, v.STONE); if ((x - B.x) % 8 === 4 && (z === j.z || z === j.z + 3)) for (y = 6; y < 20; y++) C.set(x, y, z, v.BARK); } for (x = B.x + 10; x < B.x + j.l; x += 14) { C.set(x, 22, j.z + 1, v.METALF); C.set(x, 23, j.z + 1, v.METALF); C.set(x, 24, j.z + 1, v.GOLDLAMP); } });
    // la route d'entrée et le mur d'enceinte
    for (x = -348; x < -290; x++) for (z = -476; z <= -469; z++) { var s = 22; C.set(x, s - 1, z, z === -476 || z === -469 ? v.GRAVEL : v.ROAD); for (h = s; h < s + 5; h++) C.set(x, h, z, 0); if (z === -472 && (x + 600) % 6 < 3) C.set(x, s - 1, z, v.LINE); }
    muret(C, -310, -498, -310, -412, function (a, b) { return b > -478 && b < -467; }, 22); muret(C, -310, -498, -292, -498, null, 22); muret(C, -310, -412, -292, -412, null, 22);
    [[-310, -479], [-310, -466]].forEach(function (q) { C.boite(q[0] - 1, 22, q[1] - 1, q[0] + 1, 27, q[1] + 1, v.CONCRETE); C.boite(q[0] - 1, 27, q[1] - 1, q[0] + 1, 27, q[1] + 1, v.METALF); C.set(q[0] - 1, 25, q[1], v.LAMP); C.set(q[0] + 1, 25, q[1], v.LAMP); });
    for (z = -478; z <= -467; z++) { C.set(-310, 27, z, v.METALF); C.set(-310, 28, z, z % 2 ? v.METALF : v.GOLDLAMP); }
    // le QG : 2 étages, salle de commandement en haut
    batiment(C, { x: -302, z: -438, face: 'E', w: 14, d: 13, et: 2, f: function (R, v, y) {
      for (var u = 5; u < 9; u++) R.b(u, y - 1, 1, u, y - 1, 10, v.CARPET); R.b(5, y, 9, 8, y, 9, v.WOOD); R.p(6, y + 1, 9, v.GOLDLAMP); [2, 4, 6].forEach(function (k) { R.p(11, y, k, v.PLANKS); R.p(12, y, k, v.CARPET); R.p(11, y + 1, k, v.BOARD); }); R.b(1, y, 11, 3, y + 1, 11, v.BARK);
      escalier(R, v, y, 1, 3, 5); R.b(1, y + 4, 3, 1, y + 4, 6, 0);
      R.b(4, y + 5, 5, 9, y + 5, 7, v.METALF); R.b(5, y + 5, 6, 8, y + 5, 6, v.LAMP); [5, 7, 9].forEach(function (q) { R.p(q, y + 5, 11, v.METALF); R.p(q, y + 6, 11, v.BOARD); R.p(q, y + 7, 11, v.BOARD); }); R.p(12, y + 5, 3, v.GOLDBRICK); R.p(12, y + 6, 3, v.GOLDLAMP); } });
    // la caserne : des lits superposés
    batiment(C, { x: -301, z: -421, face: 'E', w: 12, d: 15, mur: v.PLANKS, f: function (R, v, y) { for (var k = 2; k < 13; k += 3) [1, 10].forEach(function (u) { R.p(u, y, k, v.MARBLE); R.p(u, y, k + 1, v.CARPET); R.p(u, y + 2, k, v.MARBLE); R.p(u, y + 2, k + 1, v.CARPET); }); R.b(5, y, 11, 6, y, 12, v.WOOD); R.p(5, y + 1, 12, v.FLOWER_Y); for (k = 1; k < 13; k++) { R.p(5, y - 1, k, v.CARPET); R.p(6, y - 1, k, v.CARPET); } } });
    // le hangar, grand ouvert sur le quai
    batiment(C, { x: -300, z: -488, face: 'E', w: 16, d: 16, h: 7, pu: 2, pl: 12, ph: 6, sol: v.CONCRETE, mur: v.PANNEAU, pied: v.METALF, f: function (R, v, y) { for (var k = 0; k < 15; k++) { R.p(10, y - 1, k, v.LINE); } R.b(1, y, 13, 3, y + 1, 14, v.WOOD); R.b(12, y, 13, 14, y, 14, v.METALF); R.p(13, y + 1, 14, v.GOLDLAMP); } });
    // l'infirmerie et la cantine, côté route
    batiment(C, { x: -303, z: -457, face: 'E', w: 9, d: 12, mur: v.MARBLE, pied: v.BRICK, f: function (R, v, y) { [2, 5, 8].forEach(function (k) { R.p(1, y, k, v.MARBLE); R.p(1, y, k + 1, v.CARPET); }); R.b(6, y, 4, 7, y, 8, v.PLANKS); R.p(7, y + 1, 5, v.LAMP); R.b(4, y, 10, 7, y + 1, 10, v.BRICK); } });
    // la tour de contrôle : l'escalier tourne jusqu'en haut
    tour(C, -273, -493, 14);
    // l'esplanade : la grande ancre peinte au sol et le mât
    for (x = -292; x <= -270; x++) for (z = -449; z <= -427; z++) { var a = x + 281, b = z + 438, r = hyp(a, b); C.set(x, 21, z, r < 10.6 && r > 9.4 ? v.GOLDBRICK : (abs(a) < 1 && b > -6 && b < 7) || (abs(b + 3) < 1 && abs(a) < 4) || (hyp(a, b + 7) < 2.3 && hyp(a, b + 7) > .9) || (hyp(a, b - 1) < 6.6 && hyp(a, b - 1) > 5.2 && b > 2) ? v.MARBLE : r < 9.5 ? v.OBSIDIAN : v.CONCRETE); }
    // les passerelles des navires à quai
    passerelle(C, -234, -417, 4, 5, -1); passerelle(C, -248, -420, 3, 4, 1); passerelle(C, -254, -456, 2, 4, 1); C.boite(-222, 22, -452, -221, 22, -450, v.PLANKS);
  } });
  // des marches qui montent vers l'est, puis un palier au bord de la jetée (le côté de l'eau : sens -1 = nord du palier intérieur)
  function passerelle(C, x, z, n, pal, sens) { var v = C.v, i; C.boite(x + n, 21 + n, z + (sens < 0 ? 1 : -1), x + n + pal - 1, 21 + n, z + (sens < 0 ? 1 : -1), v.PLANKS);   // la dernière planche avance au-dessus de l'eau
    for (i = 0; i < n; i++) C.boite(x + i, 22, z, x + i, 22 + i, z + (sens < 0 ? 0 : 1), v.PLANKS); C.boite(x + n, 22, z, x + n + pal - 1, 22 + n - 1, z + (sens < 0 ? 0 : 1), v.METALF); C.boite(x + n, 21 + n, z, x + n + pal - 1, 21 + n, z + (sens < 0 ? 0 : 1), v.PLANKS); if (sens < 0) { for (i = 0; i < n; i++) C.boite(x + i, 22, z - 1, x + i, 22 + i, z - 1, v.PLANKS); C.boite(x + n, 21 + n, z - 1, x + n + pal - 1, 21 + n, z - 1, v.PLANKS); } }
  function tour(C, x, z, n, y0) {
    var v = C.v, y = y0 || 22, i, a, b, h, A = [[-1, 2], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0], [2, -1], [2, -2], [1, -2], [0, -2], [-1, -2], [-2, -2], [-2, -1], [-2, 0], [-2, 1], [-2, 2]];
    C.boite(x - 3, y - 1, z - 3, x + 3, y - 1, z + 3, v.STONE); for (h = 0; h < n + 5; h++) for (a = -3; a <= 3; a++) for (b = -3; b <= 3; b++) { var bo = abs(a) === 3 || abs(b) === 3, coeur = abs(a) < 2 && abs(b) < 2; C.set(x + a, y + h, z + b, bo ? (h >= n ? (h === n ? v.METALF : abs(a) === 3 && abs(b) === 3 ? v.METALF : h < n + 4 ? v.WINDOW : v.METALF) : h % 5 === 3 && (a === 0 || b === 0) ? v.WINDOW : h % 7 < 2 && h > 6 ? v.BRICK : v.CONCRETE) : coeur && h < n ? v.STONE : h === n + 4 ? v.LAMP : 0); }
    for (i = 0; i < n; i++) { var q = A[i % 16]; C.set(x + q[0], y + i, z + q[1], v.PLANKS); if (i > 15) void 0; }
    for (a = -2; a <= 2; a++) for (b = -2; b <= 2; b++) { var fin = A[(n - 1) % 16], av = A[(n - 2) % 16], av2 = A[(n - 3) % 16], av3 = A[(n - 4) % 16]; if ([fin, av, av2, av3].some(function (q) { return q[0] === a && q[1] === b; })) continue; C.set(x + a, y + n - 1, z + b, v.PLANKS); }
    for (h = 0; h < 3; h++) { C.set(x - 1, y + h, z + 3, 0); C.set(x - 2, y + h, z + 3, 0); } C.set(x - 1, y, z + 2, v.PLANKS);
    C.boite(x - 4, y + n - 1, z - 4, x + 4, y + n - 1, z + 4, function (X, Y, Z) { return abs(X - x) === 4 || abs(Z - z) === 4 ? v.METALF : C.get(X, Y, Z) < 0 ? 0 : C.get(X, Y, Z); });
  }
  L.tour = tour;

  // ---- la station radar ----
  OC.tampon({ id: 'fl-radar', x0: -574, z0: -1086, x1: -474, z1: -1018, f: function (C) {
    var v = C.v, c = S.radar, x, z, y = c.h;
    for (x = c.x - 29; x <= c.x + 29; x++) for (z = c.z - 29; z <= c.z + 29; z++) { var r = hyp(x - c.x, z - c.z); if (r > 29.4) continue; for (var h = y; h < y + 12; h++) C.set(x, h, z, 0); C.set(x, y - 1, z, r > 27.5 ? v.STONE : ((x * 7 + z * 3) % 11 < 2) ? v.STONE : v.GRAVEL); if (r > 28 && !(x > c.x + 20 && abs(z - c.z) < 4)) { C.set(x, y, z, v.CONCRETE); C.set(x, y + 1, z, v.CONCRETE); if ((x + z) % 2) C.set(x, y + 2, z, v.METALF); } }
    for (x = c.x + 27; x < -480; x++) for (z = c.z - 2; z <= c.z + 2; z++) { var s = C.sol(x, z); C.set(x, s - 1, z, abs(z - c.z) < 2 ? v.GRAVEL : v.STONE); for (h = s; h < s + 4; h++) C.set(x, h, z, 0); if (abs(z - c.z) === 2 && x % 7 === 0) { C.set(x, s, z, v.WOOD); C.set(x, s + 1, z, v.GOLDLAMP); } }
    // le socle du grand radar
    for (x = -5; x <= 5; x++) for (z = -5; z <= 5; z++) if (hyp(x, z) < 5.4) C.set(-554 + x, y - 1, -1062 + z, hyp(x, z) > 4.4 ? v.GOLDBRICK : v.CONCRETE);
    batiment(C, { x: -533, z: -1066, face: 'S', w: 13, d: 10, y: y, et: 1, mur: v.CONCRETE, f: function (R, v, y) { for (var u = 2; u < 11; u += 2) { R.p(u, y, 8, v.METALF); R.p(u, y + 1, 8, v.BOARD); R.p(u, y + 2, 8, v.LAMP); } R.b(1, y, 2, 1, y + 1, 5, v.BARK); R.b(5, y, 4, 7, y, 5, v.METALF); R.p(6, y + 1, 4, v.LAMP); R.b(4, y - 1, 1, 8, y - 1, 7, v.CARPET); } });
    batiment(C, { x: -533, z: -1036, face: 'N', w: 13, d: 8, y: y, mur: v.PLANKS, f: function (R, v, y) { [1, 11].forEach(function (u) { [2, 5].forEach(function (k) { R.p(u, y, k, v.MARBLE); R.p(u, y, k + 1, v.CARPET); }); }); R.b(4, y, 5, 8, y, 5, v.PLANKS); R.p(6, y + 1, 5, v.GOLDLAMP); } });
    for (x = -6; x <= 6; x++) for (z = -6; z <= 6; z++) { r = hyp(x, z); if (r < 6.5) C.set(-554 + x, y - 1, -1038 + z, r > 5.4 ? v.GOLDBRICK : (abs(x) === 2 && abs(z) < 4) || (z === 0 && abs(x) < 3) ? v.MARBLE : v.OBSIDIAN); }
  } });

  // ---- le camp du désert ----
  OC.tampon({ id: 'fl-desert', x0: 384, z0: -846, x1: 470, z1: -778, f: function (C) {
    var v = C.v, c = S.desert, x, z, h, r;
    for (x = c.x - 28; x <= c.x + 28; x++) for (z = c.z - 28; z <= c.z + 28; z++) { r = max(abs(x - c.x), abs(z - c.z)); for (h = 22; h < 34; h++) C.set(x, h, z, 0); C.set(x, 21, z, abs(z - c.z) < 3 || (abs(x - c.x) < 2 && r < 20) ? v.GRAVEL : v.SAND); if (r === 28 && !(x < c.x && abs(z - c.z) < 4)) { C.set(x, 22, z, v.SAND); C.set(x, 23, z, v.SAND); if ((x + z) % 3) C.set(x, 24, z, v.SAND); } }
    for (x = 388; x < c.x - 27; x++) for (z = c.z - 2; z <= c.z + 2; z++) { var s = C.sol(x, z); C.set(x, s - 1, z, v.GRAVEL); for (h = s; h < s + 3; h++) C.set(x, h, z, 0); }
    tour(C, 457, -833, 10); batiment(C, { x: 452, z: -797, face: 'O', w: 13, d: 10, mur: v.SAND, pied: v.BRICK, f: function (R, v, y) { R.b(4, y, 4, 8, y, 5, v.METALF); R.b(5, y + 1, 4, 7, y + 1, 4, v.LAMP); [1, 3, 9, 11].forEach(function (u) { R.p(u, y, 8, v.METALF); R.p(u, y + 1, 8, v.BOARD); }); R.p(1, y, 2, v.WOOD); R.p(1, y + 1, 2, v.GOLDLAMP); } });
  } });

  // ---- les barrages : la route passe toujours, entre les sacs de sable ----
  ['b1', 'b2', 'b3', 'b4'].forEach(function (k) { var c = S[k]; OC.tampon({ id: c.id, x0: c.x - 13, z0: c.z - 13, x1: c.x + 13, z1: c.z + 13, f: function (C) {
    var v = C.v, x, z, h; for (x = -12; x <= 12; x++) for (z = -9; z <= 9; z++) { for (h = 22; h < 30; h++) C.set(c.x + x, h, c.z + z, 0); if (abs(x) > 4) C.set(c.x + x, 21, c.z + z, (x * 5 + z * 3) % 7 < 2 ? v.STONE : c.sable ? v.SAND : v.GRAVEL); }
    for (x = -4; x <= 4; x++) { C.set(c.x + x, 21, c.z, v.MARBLE); C.set(c.x + x, 21, c.z + 1, x % 2 ? v.MARBLE : v.OBSIDIAN); C.set(c.x + x, 21, c.z - 1, x % 2 ? v.OBSIDIAN : v.MARBLE); }
    // la guérite
    for (x = 6; x <= 9; x++) for (z = -3; z <= 0; z++) for (h = 22; h < 26; h++) { var bo = x === 6 || x === 9 || z === -3 || z === 0; C.set(c.x + x, h, c.z + z, h === 25 ? v.ROOF : bo ? (h === 23 && x !== 6 ? v.WINDOW : v.PLANKS) : 0); } C.set(c.x + 6, 22, c.z - 1, 0); C.set(c.x + 6, 23, c.z - 1, 0); C.set(c.x + 8, 24, c.z - 2, v.LAMP);
    [[-6, 4], [-6, -4], [6, 4], [6, -5]].forEach(function (q) { C.set(c.x + q[0], 22, c.z + q[1], v.CONCRETE); C.set(c.x + q[0], 23, c.z + q[1], v.GOLDLAMP); });
  } }); });

  // ================= 4. LES NAVIRES =================
  // un navire à quai : on marche dessus, on le prend avec E ; à quai il ne bouge pas, et il rentre tout seul si on l'abandonne au loin
  var QUAIS = [
    { id: 'vedette', x: -240, z: -491, yaw: -PI / 2, r: 5, sort: [-240, 22.1, -486.5] },
    { id: 'patrouilleur', x: -244, z: -460, yaw: -PI / 2, r: 6, sort: [-250, 24.1, -455.5], prix: 1 },
    { id: 'corvette', x: -232, z: -425, yaw: -PI / 2, r: 6.5, sort: [-243.5, 25.1, -419.5], prix: 1 },
    { id: 'sousmarin', x: -236, z: -449, yaw: -PI / 2, r: 5.5, sort: [-221.5, 23.1, -450.5], prix: 1 },
    { id: 'barge', x: -249, z: -471, yaw: PI / 2, r: 6.5, sort: [-263.5, 22.1, -471] },
    { id: 'fregate', x: -215, z: -409, yaw: -PI / 2, fixe: 1 }
  ];
  function casesDe(id, x, z, yaw) { var c = rond(cos(yaw)), s = rond(sin(yaw)); return F.cases(id).map(function (q) { var u = q[0] + .5, w = q[2] + .5; return [bas(x + c * u + s * w), 22 + q[1], bas(z - s * u + c * w)]; }); }
  function amarrer(b) { var q = b.quai; b.pos.set(q.x, MER, q.z); b.yaw = q.yaw; b.vel.set(0, 0, 0); b.yawRate = 0; b.aQuai = true; b.place(); oterCases(q.id); poserCases(q.id, casesDe(q.id, q.x, q.z, q.yaw)); L.oublie(); }
  function larguer(b) { if (!b.aQuai) return; b.aQuai = false; oterCases(b.quai.id); L.oublie(); O.son('gate', { vol: .5, pitch: .7 }); }
  function equipage(g, d, tenue) { var l = (d.crew || []).map(function (c) { return L.T.ajoute({ x: c[0], y: c[1] + .14, z: c[2], yaw: c[3], pose: c[4], tenue: tenue || (d.id === 'barge' ? 'terre' : 'marin'), porteur: g }); }); if (d.barreur) { var b = L.T.ajoute({ x: d.barreur[0], y: d.barreur[1] + .14, z: d.barreur[2], yaw: 0, pose: 'b', tenue: 'marin', porteur: g }); l.barreur = b; } return l; }
  function tirer(b, d, t, dir) {   // le canon du navire
    var a = b.yaw + t.rotation.y, e = d.tour[3], x = b.pos.x + cos(b.yaw) * d.tour[0] + sin(b.yaw) * d.tour[2], z = b.pos.z - sin(b.yaw) * d.tour[0] + cos(b.yaw) * d.tour[2], y = MER + d.tour[1] + .6 * e, dx = -sin(a), dz = -cos(a), dy = max(-.25, min(.6, dir));
    O.tir({ x: x + dx * 3 * e, y: y, z: z + dz * 3 * e, dx: dx, dy: dy, dz: dz, vitesse: 46, dmg: 26 + 12 * e, zone: 2 + e, gravite: 6, taille: .22 + .12 * e, couleur: 0x30343c, vie: 4 }); O.son('shot', { pitch: .75 - .15 * e });
    if (G.effects.puff) G.effects.puff(new K.V3(x + dx * 3.2 * e, y, z + dz * 3.2 * e), { n: 3, color: 0xfff0c0, size: .5 * e, grow: 2, life: .35, rise: .4, spread: .3, alpha: .8 }); if (G.effects.addShake) G.effects.addShake(.06 * e); t.userData.tubes.position.z = -.35;
  }
  function vie(b, dt, inp, conduit) {
    var d = b.fl, u = b.model.userData, t = u.tour, q = b.quai, m = b.model; if (u.radar) u.radar.rotation.y += dt * 1.4;
    if (b.aQuai) { b.pos.set(q.x, MER, q.z); b.yaw = q.yaw; b.vel.set(0, 0, 0); m.position.set(q.x, MER, q.z); m.rotation.set(0, b.yaw, 0, 'YXZ'); if (conduit) { larguer(b); } }
    if (conduit && !b.libre(b.pos.x, b.pos.z)) {   // coincé en tournant contre une jetée : on le dégage tout doucement
      if (!b.issue || (b.issueT -= dt) < 0) { b.issue = null; b.issueT = .5; for (var r = .4; r < 7 && !b.issue; r += .6) for (var i = 0; i < 12 && !b.issue; i++) { var a = i / 12 * PI * 2, X = b.pos.x + cos(a) * r, Z = b.pos.z + sin(a) * r; if (b.libre(X, Z)) b.issue = [cos(a), sin(a)]; } } if (b.issue) { b.pos.x += b.issue[0] * dt * 5; b.pos.z += b.issue[1] * dt * 5; } } else b.issue = null;
    b.crew.barreur.vis = !conduit || !d.heros;
    if (t) { t.userData.tubes.position.z += (-.7 - t.userData.tubes.position.z) * min(1, dt * 6); var cd = b.camDir, ay = conduit ? angle(Math.atan2(-cd.x, -cd.z) - b.yaw) : 0; t.rotation.y += angle(ay - t.rotation.y) * min(1, dt * 6); t.userData.tubes.rotation.x = conduit ? max(-.1, min(.5, cd.y + .12)) : 0; b.cdT = (b.cdT || 0) - dt; if (conduit && inp && inp.mouse.left && b.cdT <= 0 && O.I.mode === 'playing') { b.cdT = .34 + d.tour[3] * .3; tirer(b, d, t, cd.y + .15); } }
    // laissé au large : il rentre tout seul au port
    if (!conduit && !b.aQuai && !(G.duo && G.duo.ami && G.duo.ami.vehLocal === b)) { var p = G.player.pos; if (hyp(p.x - b.pos.x, p.z - b.pos.z) > 190) b.seulT = (b.seulT || 0) + dt; else b.seulT = 0; if (b.seulT > 8) { b.seulT = 0; amarrer(b); } } else b.seulT = 0;
  }
  function descendre(b) {   // au port : il se range et on se retrouve sur la jetée ; au large : on reste sur l'eau, à côté
    var q = b.quai, pl = G.player, d = hyp(b.pos.x - q.x, b.pos.z - q.z); if (pl.vehicle) return;
    if (d < 48 + b.fl.L * .3) { amarrer(b); pl.pos.set(q.sort[0], q.sort[1], q.sort[2]); pl.vel.set(0, 0, 0); O.toast('⚓ ' + b.name + ' est bien rangé à quai', '#9fe8ff'); }
    else { var n = bas(b.fl.L / 2 + 8), best = null, bd = 1e9; for (var x = -n; x <= n; x++) for (var z = -n; z <= n; z++) { var X = bas(b.pos.x + x), Z = bas(b.pos.z + z), dd = hyp(x, z); if (dd >= bd || dd > n) continue; for (var y = 24; y >= 21; y--) if (W.solid(X, y, Z)) { if (!W.solid(X, y + 1, Z) && !W.solid(X, y + 2, Z)) { bd = dd; best = [X + .5, y + 1.05, Z + .5]; } break; } } if (best) { pl.pos.set(best[0], best[1], best[2]); pl.vel.set(0, 0, 0); } }
  }
  function bateaux() {
    QUAIS.forEach(function (q) {
      var d = F.D[q.id], m = F.navire(q.id), b; d.id = q.id;
      if (q.fixe) { m.position.set(q.x, MER, q.z); m.rotation.y = q.yaw; O.racine.add(m); m.updateMatrixWorld(true); poserCases(q.id, casesDe(q.id, q.x, q.z, q.yaw)); L.fregate = { g: m, d: d, crew: equipage(m, d), x: q.x, z: q.z }; L.navires[q.id] = L.fregate; return; }
      b = O.bateau({ kind: 'bat-fl-' + q.id, nom: d.nom, modele: m, x: q.x, z: q.z, yaw: q.yaw, vitesse: d.vitesse, accel: d.accel, frein: max(1.6, d.accel * .6), recul: max(3, d.vitesse * .4), virage: d.virage, tirant: d.tirant || 1.2, long: d.L, large: F.D[q.id].rond ? 5 : d.W ? d.W(.5) * 2 : 3, rayon: d.rond ? 2.6 : d.W(.5) + .6, enterR: q.r, exitOff: 3, armure: .4, moteur: true, gite: q.id === 'vedette' ? -.16 : .05, cabre: q.id === 'vedette' ? .07 : 0, houle: q.id === 'vedette' ? .07 : .04, camLibre: true, cam: d.cam, siege: { hide: true }, boutons: [d.tour ? 'Canon' : null, null, null, null], update: vie, sort: descendre, entre: function (b) { if (L.entre) L.entre(b); if (q.id === 'barge') O.toast('⬇️ La barge est garée le nez au quai : recule d\'abord !', '#ffd34d'); if (!M.s.vu[q.id]) { M.s.vu[q.id] = 1; O.popup({ title: '⚓ ' + d.nom.toUpperCase(), text: 'À tes ordres, capitaine ! ' + d.classe.charAt(0).toUpperCase() + d.classe.slice(1) + ' de ' + d.L + ' mètres, équipage à son poste', sub: (G.touch ? 'Manche à gauche pour naviguer' : 'Z avancer · S reculer · Q/D tourner') + (d.tour ? ' · tir = canon' : '') + ' · E descendre', color: '#7fe0ff' }); } } });
      b.fl = d; b.quai = q; b.mcMoi = true; b.crew = equipage(m, d); b.mcVerrou = q.prix ? function () { return M.ouvert() ? null : '🔒 « Désolé ! La radio nous a ordonné de faire la sieste... » Aide d\'abord la Commandante Ancrage, sur la place de la base'; } : null; L.navires[q.id] = b; L.quais.push(b); amarrer(b);
    });
    // la coque libre : des points tout autour, pour ne pas traverser les jetées
    L.quais.forEach(function (b) { var d = b.fl, C = []; for (var i = 0; i <= 8; i++) { var t = i / 8, w = d.rond ? 2.4 : d.W(t), z = (t - .5) * d.L * .98; C.push([w, z], [-w, z]); } b.coque = C; var v0 = b.reset; b.reset = function () { v0.call(b); amarrer(b); }; });
  }

  // ---- ceux qui naviguent tout seuls : une ronde, un équipage, un coup de corne quand on passe près ----
  // pts : la route en boucle. On peut changer n.pts, n.vMax, n.cible pendant la mission
  function navire(id, nom, pts, v, o) {
    var d = F.D[id], g = F.navire(id), n = Object.assign({ id: id, nom: nom, d: d, g: g, pts: pts, i: 0, x: pts[0][0], z: pts[0][1], yaw: 0, v: 0, vMax: v, cap: 0, corneT: 0 }, o || {}); d.id = id; g.position.set(n.x, MER, n.z); g.rotation.order = 'YXZ'; O.racine.add(g); n.crew = equipage(g, d, o && o.tenue); if (pts.length > 1) n.yaw = Math.atan2(-(pts[1][0] - n.x), -(pts[1][1] - n.z)); else n.yaw = o && o.yaw || 0; L.mer.push(n); return n;
  }
  L.navire = navire; L.equipage = equipage; L.amarrer = amarrer;
  function voguer(n, dt) {
    var p = n.pts[n.i % n.pts.length], dx = p[0] - n.x, dz = p[1] - n.z, dd = hyp(dx, dz), pl = G.player.pos, d = hyp(pl.x - n.x, pl.z - n.z), t = O.t; n.dist = d;
    if (n.vMax > 0 && (n.pts.length > 1 || dd > 4)) { if (dd < max(10, n.d.L * .5) && n.pts.length > 1) n.i++; var a = angle(Math.atan2(-dx, -dz) - n.yaw), vi = (n.d.virage || .5) * .55; n.yawR = (n.yawR || 0) + (max(-vi, min(vi, a * .8)) - (n.yawR || 0)) * min(1, dt); n.yaw += n.yawR * dt * min(1, n.v / 2); var vc = n.vMax * (abs(a) > 1.2 ? .45 : 1) * (n.pts.length === 1 ? min(1, dd / 18) : 1); n.v += max(-2 * dt, min(1.6 * dt, vc - n.v)); } else { n.v = max(0, n.v - dt * 1.5); if (n.face != null) n.yaw += angle(n.face - n.yaw) * min(1, dt * .5); n.yawR = 0; }
    n.x += -sin(n.yaw) * n.v * dt; n.z += -cos(n.yaw) * n.v * dt; var g = n.g; g.visible = d < 430 && O.I.world === 'iles' && !n.cache; if (!g.visible) return;
    g.position.set(n.x, MER + sin(t * .9 + n.cap) * .08, n.z); g.rotation.set(sin(t * .7 + n.x * .1) * .01, n.yaw, sin(t * .6) * .014 - (n.yawR || 0) * .06, 'YXZ'); if (g.userData.radar) g.userData.radar.rotation.y += dt * 1.3;
    if (window.MCSillage && MCSillage.pret && n.v > .5) MCSillage.navire('fl-' + n.nom, g, n.x, n.z, n.yaw, n.v, n.d.L, n.d.rond ? 5 : n.d.W(.5) * 2);
    n.corneT -= dt; if (d < 46 && n.corneT <= 0 && !n.dort) { n.corneT = 50; n.crew.forEach(function (s) { s.salut = 4; }); corne(n.d.L > 40 ? .5 : .8); }
    // on ne traverse pas un navire : le bateau du joueur est repoussé
    var vh = G.player.vehicle; if (vh && vh.marin && !vh.fond) { var c = cos(n.yaw), s = sin(n.yaw), X = vh.pos.x - n.x, Z = vh.pos.z - n.z, u = c * X - s * Z, w = s * X + c * Z, lu = (n.d.rond ? 2.5 : n.d.W(.5)) + 2.4, lw = n.d.L / 2 + 2; if (abs(u) < lu && abs(w) < lw) { var pu = (lu - abs(u)) * (u < 0 ? -1 : 1), f = min(1, dt * 6); vh.pos.x += c * pu * f; vh.pos.z -= s * pu * f; var gl = (w < 0 ? -1 : 1) * dt * 5; vh.pos.x += s * gl; vh.pos.z += c * gl; if (vh.vel) { vh.vel.x *= 1 - f * .5; vh.vel.z *= 1 - f * .5; } } }
  }
  function corne(p) { O.son('gate', { pitch: p, vol: .5 }); var C = window.MCCine; if (C && C.son && C.son.corne) C.son.corne(); }
  L.corne = corne;

  // ================= 5. LES DÉCORS DES BASES (un seul maillage par lieu) et LES SOLDATS =================
  function lieuDecor(id, f) { L.sites.push({ id: id, l: S[id], f: f, g: null, sold: [] }); }
  function decorer(q) {
    var b = F.Tas(), g = new K.Group(), p = { b: b, g: g, anim: [], sol: function (x0, y0, z0, x1, y1, z1) { L.solide(x0, y0, z0, x1, y1, z1); }, soldat: function (x, y, z, yaw, pose, tenue, o) { var s = L.T.ajoute(Object.assign({ x: x, y: y, z: z, yaw: yaw, pose: pose, tenue: tenue, site: q.id }, o || {})); q.sold.push(s); return s; } };
    q.f(p); var h = new K.Group(); F.fin(b, h); h.children.forEach(function (m) { m.castShadow = m.userData.hd === 'mat' && !F.petit; }); g.add(h); g.visible = false; O.racine.add(g); q.g = g; q.p = p; L.oublie();
  }
  function camion(p, x, y, z, ry, bache, c) { p.b.dans(x, y, z, 0, ry, 0, 0, function () { F.camion(p.b, bache, c); }); var l = abs(sin(ry)) > .7; p.sol(x - (l ? 3.4 : 1.1), y, z - (l ? 1.1 : 3.4), x + (l ? 3.4 : 1.1), y + 1, z + (l ? 1.1 : 3.4)); }
  function blinde(p, x, y, z, ry, c) { p.b.dans(x, y, z, 0, ry, 0, 0, function () { F.blinde(p.b, c); }); var l = abs(sin(ry)) > .7; p.sol(x - (l ? 3 : 1.2), y, z - (l ? 1.2 : 3), x + (l ? 3 : 1.2), y + 1, z + (l ? 1.2 : 3)); }
  function sacs(p, x, y, z, ry, n, h) { F.sacs(p.b, x, y, z, ry, n, h); var l = n * .43, c = abs(cos(ry)), s = abs(sin(ry)); p.sol(x - l * c, y, z - l * s, x + l * c - .01, y, z + l * s - .01); }
  function caisses(p, x, y, z, c) { [[0, 0, 0, 1.1, 0], [1.5, 0, .2, 1, .2], [.7, .88, .1, .9, -.15]].forEach(function (q) { F.caisse(p.b, x + q[0], y + q[1], z + q[2], q[3], q[4], c); }); p.sol(x - .5, y, z - .4, x + 2, y, z + .5); }
  function mirador(p, x, y, z, h, tenue, yaw) { F.mirador(p.b, x, y, z, h); [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) { p.sol(x + i * 1.6, y, z + j * 1.6, x + i * 1.6, y + 2, z + j * 1.6); }); }); p.soldat(x, y + h + .1, z, yaw, 'v', tenue, { garde: 1 }); }
  function drapeau(p, x, y, z, h) { p.b.tour('mat', [[.7, 0], [.7, .3], [.45, .4], [0, .4]], 12, x, y, z, 0xd8dee2); p.b.cyl('chrome', .06, .1, h, x, y + h / 2, z, 0xd8dee2, 0, 0, 0, 8); p.b.boule('chrome', .16, .16, .16, x, y + h, z, 0xf2c230, 8); var g = new K.Group(), b = F.Tas(); b.nappe('toile', 10, 3, function (u, v) { return [u * 3.4, -v * 2, sin(u * 7) * .22 * u]; }, function (u, v) { return u < .36 ? 0x1c4f9a : v < .34 || v > .67 ? 0xf4f6f8 : 0x2a78c8; }); F.fin(b, g); g.position.set(x, y + h - .2, z); p.g.add(g); p.anim.push(function (t) { g.rotation.y = .5 + sin(t * .9) * .25; }); }
  function enseigne(p, txt, x, y, z, e) { var l = K.label(txt, '#ffffff', e || 2); l.position.set(x, y, z); p.g.add(l); }
  function helico(p, x, y, z, ry, c) { p.b.dans(x, y, z, 0, ry, 0, 0, function () { F.helico(p.b, c); }); p.sol(x - 1.2, y, z - 1.2, x + 1.2, y + 2, z + 1.2); }

  lieuDecor('navale', function (p) {
    camion(p, -299, 22, -491, PI / 2 + PI, 1); blinde(p, -299, 22, -484.5, PI * 1.5, 0x5e7348); camion(p, -285, 22, -494, PI, 0); caisses(p, -268, 22, -470); caisses(p, -266, 22, -447, 0x4a6a8a); caisses(p, -267, 22, -415); caisses(p, -289, 22, -462);
    sacs(p, -314, 22, -478, 0, 5, 3); sacs(p, -314, 22, -466.6, 0, 5, 3); drapeau(p, -281, 22, -425, 11); enseigne(p, '⚓ BASE NAVALE DE LA BAIE', -311, 30.5, -472, 2.6); enseigne(p, 'Quartier général', -294, 34.5, -438, 1.6); enseigne(p, 'Infirmerie', -296, 28.6, -457, 1.3); enseigne(p, 'Caserne', -293, 28.6, -421, 1.3);
    helico(p, -284, 22, -481, -PI / 2); [0, 1, 2, 3].forEach(function (i) { p.b.cyl('mat', .5, .5, 1.1, -270 - i * 1.2, 22.55, -475, [0xc8402a, 0x2a78c8][i % 2], 0, 0, 0, 12); }); p.sol(-274, 22, -475, -269.6, 22, -474.6);
    // la grue du quai
    p.b.dans(-266, 22, -432, 0, 0, 0, 0, function () { var b = p.b; [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) { b.tube('mat', [[i * 1.6, 0, j * 1.6], [i * .7, 8, j * .7]], .18, 0xf2c230, 6); }); b.tube('mat', [[i * 1.6, .3, -1.6], [i * .7, 7.6, .7]], .08, 0xf2c230, 5); }); b.box('mat', 2.2, 2, 2.4, 0, 9, 0, 0xf2c230, 0, 0, 0, .1); b.box('mat', 1.6, .9, .06, 0, 9.3, -1.22, 0x8fd8f2); b.tube('mat', [[0, 9.6, 0], [11, 15, 0]], .22, 0xf2c230, 6); b.tube('mat', [[0, 11, 0], [11, 15, 0]], .05, 0x1d2228, 4); b.tube('mat', [[11, 15, 0], [11, 6, 0]], .04, 0x1d2228, 4); F.caisse(b, 11, 4.8, 0, 1.4, 0, 0x4a6a8a); }); [-1, 1].forEach(function (i) { [-1, 1].forEach(function (j) { p.sol(-266 + i * 1.5, 22, -432 + j * 1.5, -266 + i * 1.5, 24, -432 + j * 1.5); }); });
    // bittes et cordages le long des jetées, amarres des navires
    jetees.forEach(function (j) { for (var x = B.x + 4; x < B.x + j.l; x += 9) [j.z + .5, j.z + 3.5].forEach(function (z) { p.b.tour('mat', [[.28, 0], [.2, .1], [.18, .4], [.3, .48], [.26, .6], [0, .62]], 10, x, 22, z, 0x1d2228); }); });
    // les gardes de l'entrée, la ronde du port, et le défilé sur l'esplanade
    p.soldat(-313.5, 22, -476.6, PI / 2, 'g', 'terre', { garde: 1 }); p.soldat(-313.5, 22, -467.8, PI / 2, 'g', 'terre', { garde: 1 }); p.soldat(-294.5, 22, -467.5, -PI / 2, 'g', 'terre'); p.soldat(-273, 36.05, -493, -PI / 2, 'v', 'marin'); p.soldat(-293.6, 22, -441, -PI / 2, 'g', 'marin'); p.soldat(-293.6, 22, -435, -PI / 2, 'g', 'marin');
    p.soldat(-294, 22, -487.5, 1, 'p', 'terre'); p.soldat(-293, 22, -488.8, -2, 'p', 'terre'); p.soldat(-302, 22, -457, 0, 'p', 'marin'); p.soldat(-226, 22, -418.5, 1.3, 'g', 'marin'); p.soldat(-198, 22, -454.5, -1, 'v', 'marin');
    [[[-266, -490], [-266, -415]], [[-292, -472], [-268, -472], [-268, -452], [-292, -452]], [[-256, -418.5], [-170, -418.5]]].forEach(function (r, i) { p.soldat(r[0][0], 22, r[0][1], 0, 'm', i === 1 ? 'terre' : 'marin', { route: r, allure: 1.3 }); });
    L.defile = []; for (var i = 0; i < 8; i++) L.defile.push(p.soldat(-281, 22, -438, 0, 'm', 'marin', { defile: i }));
  });
  lieuDecor('radar', function (p) {
    var y = S.radar.h, r = F.parabole(); r.position.set(-554, y, -1062); p.g.add(r); L.parabole = r; p.sol(-556, y, -1064, -553, y + 4, -1061); enseigne(p, '📡 STATION RADAR', -509, y + 6, -1052, 2.4); mirador(p, -518, y, -1072, 6, 'terre', -PI / 2); mirador(p, -560, y, -1046, 6, 'terre', PI / 2); helico(p, -554, y, -1038, .7); camion(p, -543, y, -1050, PI / 2, 1); drapeau(p, -522, y, -1052 - 8, 10); sacs(p, -512, y, -1057.5, PI / 2, 5, 3); sacs(p, -512, y, -1045.5, PI / 2, 5, 3); caisses(p, -524, y, -1042); p.b.cyl('chrome', .07, .18, 12, -526, y + 11, -1068, 0xaab5bf, 0, 0, 0, 6); [3, 5, 7].forEach(function (k) { p.b.box('mat', 3 - k * .2, .08, .08, -526, y + 5 + k, -1068, 0xaab5bf); });
    p.soldat(-511, y, -1056, -PI / 2, 'g', 'terre', { garde: 1 }); p.soldat(-511, y, -1047.6, -PI / 2, 'g', 'terre', { garde: 1 }); p.soldat(-548, y, -1055, 1, 'p', 'terre'); p.soldat(-531, y, -1046, PI, 'p', 'terre'); [[[-520, -1050], [-548, -1046], [-545, -1070], [-522, -1060]]].forEach(function (q) { p.soldat(q[0][0], y, q[0][1], 0, 'm', 'terre', { route: q, allure: 1.25 }); });
  });
  lieuDecor('desert', function (p) {
    var y = 22, c = 0xcdb17c; [[420, -830], [430, -830], [440, -830]].forEach(function (q) { F.tente(p.b, q[0], y, q[1], PI, 7, 0xb99d68); p.sol(q[0] - 2.7, y, q[1] - 3.4, q[0] - 2.5, y + 1, q[1] + 3.4); p.sol(q[0] + 2.5, y, q[1] - 3.4, q[0] + 2.7, y + 1, q[1] + 3.4); p.sol(q[0] - 2.4, y, q[1] - 3.5, q[0] + 2.4, y + 1, q[1] - 3.3); }); blinde(p, 420, y, -797, 0, c); blinde(p, 428, y, -797, 0, c); camion(p, 437, y, -797, PI, 1, c); helico(p, 455, y, -815, PI / 2, c); mirador(p, 412, y, -834, 6, 'sable', PI / 2); mirador(p, 412, y, -790, 6, 'sable', PI / 2); drapeau(p, 436, y, -812, 10); enseigne(p, '🏕️ CAMP DU SCORPION', 408, 29, -812, 2.4); sacs(p, 406, y, -818, PI / 2, 5, 3); sacs(p, 406, y, -806, PI / 2, 5, 3); caisses(p, 447, y, -828, 0x9a7f4a); caisses(p, 444, y, -804, 0x9a7f4a);
    p.b.cyl('mat', 1.5, 1.5, 3, 447, y + 3.6, -822, 0x4a8ab0, 0, 0, PI / 2, 16); [-1, 1].forEach(function (i) { p.b.box('mat', .3, 2.4, 2.4, 447 + i, y + 1.2, -822, 0x8a5c32); }); p.sol(445.6, y, -823, 448.4, y + 2, -821);
    // le feu de camp et ceux qui racontent des blagues autour
    for (var i = 0; i < 6; i++) p.b.cyl('bois', .1, .1, 1.1, 430 + cos(i) * .3, y + .25, -817 + sin(i) * .3, 0x6a4a2a, 1.1, i, 0, 6); p.b.boule('lueur', .3, .5, .3, 430, y + .6, -817, 0xffa030, 8); [0, 1, 2, 3].forEach(function (i) { var a = i * PI / 2 + .6; p.b.cyl('bois', .28, .28, .5, 430 + cos(a) * 2.2, y + .22, -817 + sin(a) * 2.2, 0x8a5c32, 0, 0, 0, 8); p.soldat(430 + cos(a) * 2.2, y, -817 + sin(a) * 2.2, Math.atan2(cos(a), sin(a)), i === 1 ? 'p' : 'a', 'sable'); });
    p.soldat(405, y, -815, PI / 2, 'g', 'sable', { garde: 1 }); p.soldat(405, y, -809, PI / 2, 'g', 'sable', { garde: 1 }); p.soldat(424, y, -800, 2, 'p', 'sable'); p.soldat(415, y, -812, 0, 'm', 'sable', { route: [[415, -812], [452, -806], [440, -822], [415, -822]], allure: 1.25 });
  });
  ['b1', 'b2', 'b3', 'b4'].forEach(function (k) { lieuDecor(k, function (p) {
    var c = S[k], x = c.x, z = c.z, te = c.sable ? 'sable' : 'terre', col = c.sable ? 0xcdb17c : 0x5e7348; sacs(p, x - 7.5, 22, z + 3, 0, 5, 3); sacs(p, x - 7.5, 22, z - 3.5, 0, 5, 3); sacs(p, x + 7.5, 22, z + 3.2, 0, 5, 3); F.herisson(p.b, x - 10.5, 22, z); F.herisson(p.b, x + 11, 22, z + 1.5); if (c.sable) blinde(p, x - 9.5, 22, z + 7, PI / 2, col); else camion(p, x - 9, 22, z + 7, PI / 2, k !== 'b4', col); caisses(p, x + 9, 22, z + 5.5); enseigne(p, c.ico + ' ' + c.nom.toUpperCase(), x, 29.2, z, 1.9);
    var a = F.barriere(9); a.position.set(x + 4.8, 23.1, z); a.rotation.y = PI; p.g.add(a); p.barre = a; a.userData.k = 0; [x + 4.9, x - 4.9].forEach(function (X) { p.b.box('mat', .4, 1.2, .5, X, 22.6, z, 0xf2c230, 0, 0, 0, .05); });
    p.b.dans(x - 5.8, 24.6, z - 4, 0, .5, 0, 0, function () { p.b.cyl('chrome', .3, .2, .4, 0, 0, 0, 0x4b5763, PI / 2, 0, 0, 10); });
    // les quatre soldats du barrage : la mission s'en sert (c.s)
    c.s = [[-5.4, 1.6, .6], [5.3, 1.9, -.7], [-5.5, -2, 2.4], [5.2, -4.6, -2.4]].map(function (q, i) { return p.soldat(x + q[0], 22, z + q[1], q[2], 'g', te, { garde: 1, n: i }); });
  }); });

  // ---- la vie des soldats : rondes, défilé, et ils tirent sur les zombies qui approchent ----
  function marcher(s, dt) { var r = s.route, q = r[(s.ri || 0) % r.length], dx = q[0] - s.x, dz = q[1] - s.z, d = hyp(dx, dz); if (s.arret > 0) { s.arret -= dt; s.v = 0; return; } if (d < .4) { s.ri = (s.ri || 0) + 1; if (Math.random() < .4) s.arret = 2 + Math.random() * 3; return; } var a = angle(Math.atan2(-dx, -dz) - s.yaw); s.yaw += a * min(1, dt * 5); s.v = s.allure; s.x += dx / d * s.v * dt; s.z += dz / d * s.v * dt; }
  function defiler(t) { var n = L.defile; if (!n || L.fete) return; var T = t * .9, P = 64; n.forEach(function (s, i) { var r = i >> 1, c = i % 2 ? .8 : -.8, e = (T - r * 1.5 + P * 4) % P, x, z, a; if (e < 16) { x = -289 + e; z = -446; a = -PI / 2; } else if (e < 32) { x = -273; z = -446 + e - 16; a = PI; } else if (e < 48) { x = -273 - (e - 32); z = -430; a = PI / 2; } else { x = -289; z = -430 - (e - 48); a = 0; } s.x = x + cos(a) * c; s.z = z - sin(a) * c; s.yaw += angle(a - s.yaw) * .2; s.v = .9; }); }
  function garder(s, dt) {
    s.cdT = (s.cdT == null ? Math.random() : s.cdT) - dt; if (s.cible && (s.cible.dead || hyp(s.cible.pos.x - s.x, s.cible.pos.z - s.z) > 30)) { s.cible = null; s.pose = s.pose0; }
    if (s.cible) { var p = s.cible.pos; s.yaw += angle(Math.atan2(-(p.x - s.x), -(p.z - s.z)) - s.yaw) * min(1, dt * 6); if (s.cdT <= 0) { s.cdT = .55 + Math.random() * .3; var e = s.cible, y = s.y + 1.5; G.effects.muzzle && G.effects.muzzle(new K.V3(s.x - sin(s.yaw) * .9, y, s.z - cos(s.yaw) * .9)); O.son('soldier', { vol: .25 }); e.damage(8, null, { ally: true }); } return; }
    if (s.cdT <= 0) { s.cdT = .7 + Math.random() * .4; var l = G.enemies.list, best = null, bd = 27; for (var i = 0; i < l.length; i++) { var q = l[i]; if (q.dead || q.untargetable || q.world && q.world !== 'iles' || q.home === 'ocean' || q.isBoss || !q.pos) continue; var d = hyp(q.pos.x - s.x, q.pos.z - s.z); if (d < bd && abs(q.pos.y - s.y) < 12) { bd = d; best = q; } } if (best) { s.cible = best; s.pose0 = s.pose === 't' ? 'g' : s.pose; s.pose = 't'; } else s.yaw += angle(s.yaw0 - s.yaw) * .3; }
  }
  L.garder = garder;

  // ================= 6. LE MODULE =================
  var M = L.M = OC.module({
    id: 'flotte', etat: function () { return { ch: 0, vu: {}, f: [], ant: 0, ordres: [], hp: [], chasses: 0, tir: 0 }; },
    ouvert: function () { return (this.s.ch || 0) >= 8; },
    init: function (o) {
      O = L.O = o; K = o.K; G = o.game; if (!F.pret(K)) return; F.petit = !!G.touch || !!window.MCBasique; var s = this.s, e = this.etat(); for (var k in e) if (s[k] == null) s[k] = e[k];
      L.T = new F.Troupe(O, window.MCBasique ? 26 : F.petit ? 40 : 64); bateaux(); L.sites.forEach(decorer);
      navire('corvette', 'La Raie', [[150, 380], [300, 300], [440, 190], [600, 160], [730, 130], [770, 220], [620, 290], [460, 330], [330, 500], [140, 520], [20, 420]], 6);
      navire('vedette', 'Le Frelon', [[-380, 60], [-370, 180], [-420, 260], [-500, 180], [-520, 20], [-480, -60]], 9);
      if (L.mission) L.mission.init(O); O.flux && L.oublie(); L.pretT = 1;
    },
    update: function (dt) {
      if (!L.T) return; var p = G.player.pos, t = L.t += dt, i, q; if (O.I.mode === 'paused') return;
      for (i = 0; i < L.sites.length; i++) { q = L.sites[i]; var d = hyp(p.x - q.l.x, p.z - q.l.z), pres = d < q.l.r + 130; if (q.g.visible !== pres) { q.g.visible = pres; q.sold.forEach(function (s) { s.loin = !pres; }); } q.d = d; if (!pres) continue; q.p.anim.forEach(function (f) { f(t); }); if (q.p.barre) { var k = q.p.barre.userData, v = d < 19 && !q.fermee || G.player.vehicle && d < 30 && !q.fermee ? 1 : 0; k.k += (v - k.k) * min(1, dt * 3); q.p.barre.rotation.z = -k.k * 1.25; } for (var j = 0; j < q.sold.length; j++) { var s = q.sold[j]; if (s.occupe) continue; if (s.route) marcher(s, dt); else if (s.garde) garder(s, dt); } if (q.id === 'navale') defiler(t); }
      L.sites.forEach(function (q) { q.sold.forEach(function (s) { if (s.loin && s.vis) { s.vis = false; s.cacheL = 1; } else if (!s.loin && s.cacheL) { s.vis = true; s.cacheL = 0; } }); });
      for (i = 0; i < L.mer.length; i++) voguer(L.mer[i], dt);
      L.quais.concat(L.fregate).forEach(function (b) { var m = b.model || b.g, x = b.pos ? b.pos.x : b.x, z = b.pos ? b.pos.z : b.z; m.visible = hyp(p.x - x, p.z - z) < 420 && O.I.world === 'iles'; var u = m.userData; if (u.radar && b === L.fregate) u.radar.rotation.y += dt; });
      if (L.mission) L.mission.maj(dt, O); if (O.I.world === 'iles') L.T.dessine(dt, window.MCBasique ? 52 : F.petit ? 75 : 115);
    },
    sync: function () { if (L.T && L.mission) L.mission.sync(O); }
  });
  L.angle = angle;
})();
