/* MEGA CHOOPS - Grand Océan : LE TITANIC (refait en grand, janvier 2027)
   240 blocs de long, 35 de large, 8 étages, cassé en deux au milieu d'une grande plaine des abysses.
   - la proue : on s'y promène à pied, au sec (une bulle d'air tient dedans) : grand escalier, salle de bal, salle à manger,
     bibliothèque, piscine, cabines, passerelle, chaudières, cales ;
   - la poupe : noyée, avec ses machines géantes ;
   - les 5 objets et la chambre forte (mission de ocean-fosse.js), puis « Le secret du Titanic » : 7 missions ici ;
   - Barnabé, le grand gardien du navire : une cheminée lui sert de coquille.
   Construit seulement quand on y descend (voir ocean-abysses.js). */
(function () {
  'use strict';
  var OC = window.MCOcean, AB = OC && OC.abysses; if (!AB) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, rond = Math.round, PI = Math.PI, TAU = PI * 2, alea = Math.random, lisse = OC.outils.lisse, h2 = OC.outils.h2;
  var REG = {
    Q: 6,                 // hauteur de la quille (un peu enfoncée dans la vase)
    PIECES: { lettre: 40, chaudieres: 250, poissons: 200, bernard: 500, coffre: 600, cale: 700, pilleurs: 500 },
    BERNARD: { frappe: 12, rayon: 4.2, pause: [1.7, 2.6] }
  };
  var F = OC.REG.FOSSE, Q = REG.Q, U = 240, H = 84, LW = 18, WD = LW * 2 + 1, COUPE = 100;
  var BX = F.x - 150, TZ = F.z - 14, ANG = .42, CA = cos(ANG), SA = sin(ANG), SX = F.x + 32, SZ = F.z - 2, SY = -2;
  function pb(u, h, w) { return { x: BX + U - 1 - u, y: Q + h, z: TZ + w }; }
  function ps(u, h, w) { var t = COUPE - 1 - u; return { x: rond(SX + t * CA - w * SA), y: Q + SY + h, z: rond(SZ + t * SA + w * CA) }; }
  var T = OC.titanic = { pb: pb, ps: ps, REG: REG, BX: BX, TZ: TZ, COUPE: COUPE };
  // les ponts : hauteur du plancher (on marche à h + 1)
  function FX(n, p, o) { var C = window.MCCine; if (C && C.FX && C.FX[n]) try { C.FX[n](p, o); } catch (e) { } }   // les effets de l'outil de cinéma, s'il est là
  var FL = [0, 6, 11, 16, 21, 26, 31, 36];
  function c3(q) { return [q.x + .5, q.y, q.z + .5]; }

  // =====================================================================================
  //  1. LE NAVIRE, dans un tableau
  // =====================================================================================
  var AIR = 255, SEC = 254;   // AIR = noyé, SEC = au sec
  function navire(v) {
    var A = new Uint8Array(U * H * WD), u, h, w, i, OBS = v.OBSIDIAN, ROU = v.BRICK, BLA = v.MARBLE, NEI = v.SNOW, BET = v.CONCRETE, OCR = v.GOLDBRICK, PLA = v.PLANKS, FER = v.IRON, VIT = v.WINDOW, LAM = v.LAMP, LUS = v.GOLDLAMP, BOIS = v.WOOD, OR = v.GOLD, TAP = v.CARPET;
    function S(u, h, w, id) { if (u < 0 || u >= U || h < 0 || h >= H || w < -LW || w > LW) return; A[(u * H + h) * WD + w + LW] = id; }
    function G(u, h, w) { if (u < 0 || u >= U || h < 0 || h >= H || w < -LW || w > LW) return 0; return A[(u * H + h) * WD + w + LW]; }
    function B(u0, h0, w0, u1, h1, w1, id) { for (var a = min(u0, u1); a <= max(u0, u1); a++) for (var b = min(h0, h1); b <= max(h0, h1); b++) for (var c = min(w0, w1); c <= max(w0, w1); c++) S(a, b, c, id); }
    function D(u0, h0, w0, u1, h1, w1, id) { for (var a = u0; a <= u1; a++) for (var b = h0; b <= h1; b++) for (var c = w0; c <= w1; c++) if (G(a, b, c) >= SEC) S(a, b, c, id); }   // seulement dans le vide
    // --- la coque ---
    function pont(u) { return u >= 204 ? 29 : u <= 40 ? 29 : 26; }
    function plan(u) { if (u > 176) return 16.4 * (1 - Math.pow((u - 176) / 63.5, 2.1)); if (u < 26) { var t = (26 - u) / 27; return 16.4 * Math.sqrt(max(0, 1 - t * t)); } return 16.4; }
    function demi(u, h) {
      if (h < 0 || h > pont(u)) return -1; var p = plan(u);
      if (u > 176) p *= 1 - (.58 - .58 * min(1, (h + 3) / 24)) * min(1, (u - 176) / 34);
      if (u < 34 && h < 13) { var deb = (13 - h) * 2.3; if (u < deb) return -1; p = min(p, (u - deb) * .8 + 1.5); }
      if (h === 0) p -= 5; else if (h === 1) p -= 2; else if (h === 2) p -= 1;
      return p < 0 ? -1 : rond(p);
    }
    var HW = new Int8Array(U * H); for (u = 0; u < U; u++) for (h = 0; h < H; h++) HW[u * H + h] = demi(u, h);
    function ded(u, h, w) { return u >= 0 && u < U && h >= 0 && h < H && HW[u * H + h] >= abs(w); }
    for (u = 0; u < U; u++) { var top = pont(u); for (h = 0; h <= top; h++) { var k = HW[u * H + h]; if (k < 0) continue; for (w = -k; w <= k; w++) {
      var bord = h === 0 || !ded(u + 1, h, w) || !ded(u - 1, h, w) || !ded(u, h, w + 1) || !ded(u, h, w - 1) || !ded(u, h - 1, w), id, r = h2(u * 7 + h, w * 13 + u);
      if (!bord) id = h === top ? PLA : AIR;
      else { id = h <= 9 ? (r < .06 ? FER : ROU) : (r < .06 ? FER : r < .1 ? ROU : OBS); if (h === top - 1 && abs(w) === k && k > 1) id = OCR; if ((h === 13 || h === 18 || h === 23) && abs(w) === k && k > 3 && u % 4 === 1) id = r > .5 ? LAM : VIT; }
      S(u, h, w, id);
    } } }
    // --- les ponts et les cloisons ---
    for (i = 1; i <= 4; i++) D(0, FL[i], -LW, 239, FL[i], LW, i === 1 ? BET : PLA);
    [12, 34, 60, 82].forEach(function (c) { D(c, 1, -LW, c, 25, LW, BET); });
    [116, 206].forEach(function (c) { D(c, 1, -LW, c, 28, LW, BET); }); D(228, 1, -LW, 228, 28, LW, BET);
    // --- la superstructure (pont promenade puis pont des canots) ---
    B(66, 26, -14, 204, 26, 14, PLA); B(66, 27, -14, 204, 30, 14, BLA); B(67, 27, -13, 203, 30, 13, AIR);
    for (u = 68; u <= 202; u++) if (u % 4) [-14, 14].forEach(function (c) { S(u, 28, c, h2(u * 3, c + 20) < .35 ? LAM : VIT); S(u, 29, c, VIT); });
    B(66, 31, -14, 206, 31, 14, PLA); for (u = 66; u <= 206; u++) { S(u, 31, -14, NEI); S(u, 31, 14, NEI); if (u % 2) { S(u, 32, -14, FER); S(u, 32, 14, FER); } }
    B(72, 32, -8, 196, 35, 8, NEI); B(73, 32, -7, 195, 35, 7, AIR); B(72, 36, -8, 196, 36, 8, BET);
    for (u = 74; u <= 194; u++) if (u % 3) [-8, 8].forEach(function (c) { S(u, 34, c, h2(u, c) < .35 ? LAM : VIT); });
    // la passerelle du capitaine
    B(197, 32, -14, 206, 35, 14, NEI); B(198, 32, -13, 205, 35, 13, AIR); B(197, 36, -14, 206, 36, 14, BET); for (w = -13; w <= 13; w++) { if (w % 4) { S(206, 33, w, VIT); S(206, 34, w, VIT); } }
    // --- les quatre cheminées : deux debout, une cassée, et la dernière... a disparu (Barnabé l'a prise) ---
    [[184, 62], [144, 62], [112, 48], [80, 40]].forEach(function (c, n) {
      B(c[0] - 6, 37, -4, c[0] + 6, 38, 4, BET);
      for (h = 39; h <= c[1]; h++) for (var a = -5; a <= 5; a++) for (var b = -4; b <= 4; b++) { var e = (a * a) / 27 + (b * b) / 18, e2 = (a * a) / 14 + (b * b) / 8; if (e > 1 || e2 < 1) continue; if (h > c[1] - 5 && n > 1 && h2(a * 3 + h, b * 5) < .45) continue; S(c[0] + a - bas((h - 39) / 9), h, b, h >= 56 ? OBS : h2(a + h, b * 7 + c[0]) < .07 ? ROU : OCR); }
    });
    // --- LA PROUE AU SEC : de la cloison 117 à la cloison 205 ---
    for (u = 117; u <= 205; u++) for (h = 7; h <= 35; h++) for (w = -LW; w <= LW; w++) if (G(u, h, w) === AIR) S(u, h, w, SEC);
    // le grand escalier : un puits de 17 x 15 du pont D2 au toit, balcons, volées de marches, coupole de verre
    var E0 = 151, E1 = 167;
    [3, 4, 5, 6].forEach(function (n) { B(E0 + 4, FL[n], -4, E1 - 4, FL[n], 4, SEC); for (u = E0 + 3; u <= E1 - 3; u++) [-5, 5].forEach(function (c) { S(u, FL[n] + 1, c, OCR); }); for (w = -5; w <= 5; w++) [E0 + 3, E1 - 3].forEach(function (c) { S(c, FL[n] + 1, w, OCR); }); });
    for (i = 1; i <= 5; i++) { var cote = i % 2 ? 1 : -1, f0 = FL[i]; for (h = 0; h < 5; h++) { u = E0 + 4 + h * 2; B(u, f0 + 1, cote * 7, u + 1, f0 + h + 1, cote * 10, h === 4 ? PLA : BLA); B(u, f0 + h + 1, cote * 8, u + 1, f0 + h + 1, cote * 9, TAP); B(u, f0 + h + 2, cote * 7, u + 1, f0 + h + 5, cote * 10, SEC); } B(E0 + 4, FL[i + 1], cote * 7, E0 + 11, FL[i + 1], cote * 10, SEC); for (h = 0; h < 4; h++) B(E0 + 4 + h * 2, f0 + h + 1, cote * 7, E0 + 5 + h * 2, f0 + h + 1, cote * 7, OCR); }
    B(E0, 36, -7, E1, 36, 7, NEI); B(E0 + 2, 36, -6, E1 - 2, 36, 6, VIT); B(E0 + 3, 37, -5, E1 - 3, 37, 5, VIT); B(E0 + 5, 38, -3, E1 - 5, 38, 3, VIT); B(E0 + 3, 36, -5, E1 - 3, 36, 5, SEC); B(E0 + 5, 37, -3, E1 - 5, 37, 3, SEC);
    [[E0 + 1, 12], [E0 + 1, 22], [E0 + 1, 27], [E1 - 1, 12], [E1 - 1, 22], [E1 - 1, 27]].forEach(function (q) { [-5, 5].forEach(function (c) { B(q[0], q[1], c, q[0], q[1] + 2, c, BLA); S(q[0], q[1] + 3, c, LUS); }); });
    D(E0 + 5, FL[2], -3, E1 - 5, FL[2], 3, TAP); B(E0 + 5, FL[2], -3, E1 - 5, FL[2], 3, BLA); for (u = E0 + 5; u <= E1 - 5; u++) for (w = -3; w <= 3; w++) if ((u + w) & 1) S(u, FL[2], w, OBS);
    S(159, 12, 0, OR); S(159, 13, 0, OR); S(159, 14, 0, LUS); [[158, 0], [160, 0], [159, -1], [159, 1]].forEach(function (q) { S(q[0], 12, q[1], OCR); });
    // les murs qui séparent les grandes salles, avec de larges portes
    [[150, 7], [168, 7], [150, 12], [168, 12], [150, 17], [168, 17], [150, 22], [168, 22], [150, 27], [168, 27], [150, 32], [168, 32]].forEach(function (q) { D(q[0], q[1], -LW, q[0], q[1] + (q[1] === 7 ? 3 : 3), LW, q[1] > 20 ? BLA : PLA); B(q[0], q[1], -1, q[0], q[1] + 2, 1, SEC); S(q[0], q[1] + 3, 0, LAM); });
    // PONT D2 et D3 à l'avant : la grande salle à manger, sur deux étages
    B(169, 16, -13, 198, 16, 13, SEC); D(169, 11, -LW, 205, 11, LW, PLA); for (u = 169; u <= 198; u++) for (w = -13; w <= 13; w++) if (G(u, 11, w) === PLA && (abs(w) === 9 || u === 172 || u === 195)) S(u, 11, w, TAP);
    [175, 183, 191].forEach(function (c) { [-9, 9].forEach(function (b) { B(c, 12, b, c, 19, b, BLA); S(c, 20, b, LUS); }); }); [173, 179, 187, 194].forEach(function (c) { [-12, -5, 5, 12].forEach(function (b) { if (!ded(c + 1, 12, b)) return; S(c, 12, b, NEI); S(c + 1, 12, b, NEI); if (h2(c, b) < .5) S(c, 13, b, LAM); }); });
    [177, 185, 193].forEach(function (c) { B(c, 20, -1, c + 1, 20, 1, LUS); S(c, 19, 0, OR); });
    B(199, 12, -8, 202, 12, 8, TAP); B(200, 13, 3, 201, 13, 6, OBS); S(201, 14, 6, NEI);                    // l'estrade et le piano
    D(199, 17, -LW, 199, 20, LW, PLA); B(199, 12, -9, 199, 16, 9, SEC); B(199, 13, -9, 199, 15, 9, SEC);
    // PONT D2 à l'arrière : la cuisine ; PONT D3 : la réserve et les cabines de l'équipage
    [122, 130, 138].forEach(function (c) { B(c, 12, -10, c + 4, 12, -8, FER); S(c + 1, 13, -9, OBS); S(c + 3, 13, -9, LAM); B(c, 12, 8, c + 4, 12, 9, PLA); S(c + 2, 13, 8, v.FLOWER_R); }); B(118, 12, -12, 118, 15, -4, FER); [120, 134, 146].forEach(function (c) { S(c, 15, 0, LUS); });
    [122, 129, 136, 143].forEach(function (c) { [-1, 1].forEach(function (s) { D(c, 17, min(s * 4, s * 16), c, 20, max(s * 4, s * 16), PLA); B(c + 2, 17, s * 12, c + 4, 17, s * 13, NEI); S(c + 5, 17, s * 12, BOIS); S(c + 5, 18, s * 12, LAM); }); }); [-4, 4].forEach(function (w) { D(118, 17, w, 149, 20, w, PLA); [120, 125, 132, 139, 146].forEach(function (c) { B(c, 17, w, c + 1, 19, w, SEC); }); });
    // PONT D4 : à l'avant 16 cabines de luxe, à l'arrière la bibliothèque
    [-3, 3].forEach(function (w) { D(169, 22, w, 205, 25, w, PLA); }); for (u = 169; u <= 205; u++) { S(u, 21, 0, TAP); S(u, 21, -1, TAP); S(u, 21, 1, TAP); }
    for (i = 0; i < 6; i++) { var cu = 169 + i * 6; [-1, 1].forEach(function (s) { D(cu + 5, 22, min(s * 4, s * 17), cu + 5, 25, max(s * 4, s * 17), PLA); B(cu + 2, 22, s * 3, cu + 3, 24, s * 3, SEC); var m = min(14, HW[(cu + 2) * H + 23] - 2); if (m < 8) return; B(cu, 22, s * (m - 1), cu + 1, 22, s * m, NEI); S(cu, 23, s * m, TAP); S(cu + 4, 22, s * m, BOIS); S(cu + 4, 23, s * m, LAM); B(cu + 4, 22, s * 5, cu + 4, 23, s * 6, PLA); S(cu + 2, 21, s * 8, TAP); S(cu + 3, 21, s * 8, TAP); S(cu + 2, 21, s * 7, TAP); }); if (i % 2) S(cu + 1, 25, 0, LUS); }
    D(118, 22, -13, 118, 25, 13, BOIS); [-13, 13].forEach(function (w) { D(118, 22, w, 149, 25, w, BOIS); for (u = 119; u < 149; u++) for (h = 22; h <= 24; h++) if (u % 6) S(u, h, w, [ROU, OCR, v.MOSS, OBS, TAP][bas(h2(u, h + w) * 5)]); }); [124, 132, 140].forEach(function (c) { [-7, 7].forEach(function (w) { B(c, 22, w - 1, c, 24, w + 1, BOIS); S(c, 23, w, [ROU, OCR][c % 2]); B(c + 3, 22, w, c + 4, 22, w, PLA); S(c + 3, 23, w, LAM); }); }); for (u = 120; u < 149; u++) for (w = -4; w <= 4; w++) S(u, 21, w, TAP);
    // la pièce secrète derrière la bibliothèque (entre 117 et 118 bâbord) : la cachette du capitaine
    D(118, 22, -17, 149, 25, -14, BOIS); B(122, 22, -15, 134, 24, -14, SEC); for (u = 122; u <= 134; u++) S(u, 21, -15, TAP); S(123, 22, -15, PLA); S(123, 23, -15, LAM); S(133, 24, -14, LUS);
    // PONT D1 : la piscine à l'arrière ; la salle du courrier et la laverie à l'avant
    B(122, 6, -7, 144, 6, 7, BLA); B(124, 4, -5, 142, 6, 5, SEC); B(124, 3, -5, 142, 3, 5, v.ICE); for (u = 123; u <= 143; u++) [-6, 6].forEach(function (w) { S(u, 6, w, (u & 1) ? v.ICE : BLA); }); for (h = 3; h <= 5; h++) { for (u = 123; u <= 143; u++) { S(u, h, -6, BLA); S(u, h, 6, BLA); } for (w = -6; w <= 6; w++) { S(123, h, w, BLA); S(143, h, w, BLA); } } B(124, 4, -1, 124, 4, 1, BLA); B(124, 5, -1, 124, 5, 1, SEC); B(125, 4, -1, 125, 4, 1, BLA); S(124, 5, 0, BLA); [126, 133, 140].forEach(function (c) { S(c, 10, -9, LUS); S(c, 10, 9, LUS); B(c, 7, -11, c + 2, 7, -11, PLA); });
    [172, 178, 184, 190].forEach(function (c) { B(c, 7, -9, c + 2, 8, -8, PLA); B(c, 7, 8, c + 2, 7, 9, PLA); S(c + 1, 9, -8, h2(c, 1) < .5 ? OR : NEI); }); S(180, 10, 0, LUS); S(192, 10, 0, LUS);
    // LE FOND : la salle des chaudières (noyée au début), 8 grosses chaudières ; on y descend par un escalier à l'avant
    for (u = 146; u <= 205; u++) for (h = 1; h <= 5; h++) for (w = -LW; w <= LW; w++) if (G(u, h, w) === AIR) S(u, h, w, SEC);
    D(145, 1, -LW, 145, 5, LW, BET); [150, 160, 170, 180].forEach(function (c) { [-1, 1].forEach(function (s) { B(c, 1, s * 5, c + 6, 5, s * 11, FER); B(c, 5, s * 5, c + 6, 5, s * 5, SEC); B(c, 5, s * 11, c + 6, 5, s * 11, SEC); B(c + 2, 2, s * 4, c + 4, 3, s * 5, OBS); S(c + 3, 2, s * 5, OBS); }); }); for (u = 147; u <= 200; u++) S(u, 0, 0, FER);
    B(193, 6, -2, 199, 6, 2, SEC); for (i = 0; i < 6; i++) B(199 - i, 1, -2, 199 - i, 6 - i, 2, FER); for (i = 0; i < 6; i++) B(199 - i, 7 - i, -2, 199 - i, 10, 2, SEC); B(191, 6, -3, 200, 6, -3, OCR); B(191, 7, -3, 199, 7, -3, FER); B(191, 7, 3, 199, 7, 3, FER);
    // --- la cale avant et la chambre forte (noyées : on y descend en sous-marin par la grande écoutille) ---
    B(208, 6, -5, 218, 29, 5, AIR); for (u = 207; u <= 219; u++) for (w = -6; w <= 6; w++) if (u === 207 || u === 219 || abs(w) === 6) S(u, 30, w, FER);
    B(220, 1, -5, 227, 6, 5, OCR); B(221, 2, -3, 226, 4, 3, SEC); [[226, 2, -3], [226, 3, -3], [226, 2, 3], [225, 2, 3], [225, 2, -3]].forEach(function (q) { S(q[0], q[1], q[2], OR); }); S(226, 2, 2, v.DIAMOND); S(226, 2, -2, v.DIAMOND); S(224, 5, 0, LUS);
    var porte = []; for (h = 2; h <= 4; h++) for (w = -1; w <= 1; w++) { S(220, h, w, v.GATE); porte.push(pb(220, h, w)); }
    [[209, 1, 4], [210, 1, 4], [209, 2, 4], [217, 1, -4], [216, 1, -4], [217, 2, -4], [214, 1, 4]].forEach(function (q) { S(q[0], q[1], q[2], PLA); });
    // --- les machines géantes de la poupe (noyées) ---
    B(36, 1, -14, 58, 25, 14, AIR); [38, 45, 52].forEach(function (c) { [-1, 1].forEach(function (s) { B(c, 1, s * 4, c + 4, 14, s * 10, FER); B(c + 1, 15, s * 5, c + 3, 20, s * 9, OBS); B(c, 15, s * 4, c + 4, 15, s * 10, OR); S(c + 2, 8, s * 4, LAM); S(c + 2, 21, s * 7, LUS); }); }); B(60, 1, -3, 60, 8, 3, AIR); B(82, 1, -3, 82, 8, 3, AIR); B(61, 6, -9, 99, 6, 9, AIR); B(61, 11, -5, 99, 11, 5, AIR); B(61, 16, -5, 99, 16, 5, AIR);
    [-1, 1].forEach(function (s) { for (i = 0; i < 3; i++) { var a = i / 3 * TAU + .5; for (var r0 = 0; r0 < 6; r0++) { S(23, rond(6 + sin(a) * r0), s * 10 + rond(cos(a) * r0), OR); S(24, rond(6 + sin(a) * r0), s * 10 + rond(cos(a) * r0), OR); } } B(22, 6, s * 10, 34, 6, s * 10, FER); });
    for (h = 0; h <= 14; h++) { var d0 = bas((13 - min(12, h)) * 2.3); for (i = 1; i < 6; i++) S(d0 - i, h, 0, FER); }
    // --- le pont avant : bastingage, chaînes, ancres, mât avec son nid-de-pie ---
    for (u = 206; u < U; u++) { var kk = HW[u * H + 29]; if (kk < 0) continue; S(u, 30, kk, FER); S(u, 30, -kk, FER); } for (u = 0; u <= 40; u++) { var k4 = HW[u * H + 29]; if (k4 >= 0 && u % 2) { S(u, 30, k4, FER); S(u, 30, -k4, FER); } }
    B(224, 30, -2, 236, 30, -2, FER); B(224, 30, 2, 236, 30, 2, FER); [[226, -4], [226, 4], [231, 0]].forEach(function (q) { S(q[0], 30, q[1], OR); S(q[0], 31, q[1], OR); });
    for (h = 30; h <= 68; h++) S(221 - bas((h - 30) / 8), h, 0, BOIS); for (u = 216; u <= 220; u++) for (w = -2; w <= 2; w++) if (abs(u - 218) + abs(w) < 4) S(u, 50, w, PLA); S(216, 69, 0, LAM); for (h = 27; h <= 60; h++) S(54 - bas((h - 27) / 8), h, 0, BOIS);
    [-1, 1].forEach(function (s) { var a = (HW[226 * H + 22] + 1) * s; B(226, 18, a, 226, 23, a, FER); B(224, 18, a, 228, 18, a, FER); S(224, 19, a, FER); S(228, 19, a, FER); });
    for (u = 78; u <= 192; u += 12) [-1, 1].forEach(function (s) { if (h2(u, s) < .35) return; B(u, 33, s * 12, u + 7, 34, s * 13, NEI); B(u + 1, 34, s * 12, u + 6, 34, s * 13, PLA); S(u - 1, 32, s * 12, BOIS); S(u - 1, 33, s * 12, BOIS); S(u + 8, 32, s * 12, BOIS); S(u + 8, 33, s * 12, BOIS); });
    // la salle de bal (pont promenade, à l'avant) et le salon de musique (à l'arrière)
    for (u = 170; u <= 200; u++) for (w = -11; w <= 11; w++) S(u, 26, w, (bas(u / 2) + bas((w + 20) / 2)) & 1 ? BLA : OCR); [174, 184, 194].forEach(function (c) { S(c, 30, 0, LUS); S(c, 30, -7, LUS); S(c, 30, 7, LUS); [-11, 11].forEach(function (w) { B(c, 27, w, c, 29, w, BLA); }); }); B(199, 27, -5, 202, 27, 5, TAP); [-12, 12].forEach(function (w) { B(177, 27, w, 180, 27, w, TAP); B(188, 27, w, 191, 27, w, TAP); });
    for (u = 119; u <= 148; u++) for (w = -9; w <= 9; w++) S(u, 26, w, TAP); B(126, 27, -7, 128, 27, -4, OBS); S(125, 27, -6, PLA); [122, 134, 142].forEach(function (c) { B(c, 27, 6, c + 2, 27, 6, OCR); S(c + 1, 27, 9, BOIS); S(c + 1, 28, 9, LAM); S(c, 30, 0, LUS); });
    // le pont des canots : le gymnase, la cabine radio, les quartiers du capitaine, la passerelle
    [128, 134, 140].forEach(function (c) { B(c, 32, -5, c, 33, -5, FER); S(c, 34, -5, OR); B(c, 32, 5, c + 1, 32, 5, FER); S(c, 35, 0, LUS); }); D(177, 32, -7, 177, 35, 7, PLA); B(177, 32, -1, 177, 34, 1, SEC); D(186, 32, -7, 186, 35, 7, PLA); B(186, 32, 3, 186, 34, 5, SEC); B(171, 32, -6, 175, 32, -6, PLA); S(172, 33, -6, FER); S(173, 33, -6, LAM); S(174, 33, -6, OR); B(171, 32, 5, 173, 32, 6, NEI);
    for (u = 187; u <= 194; u++) for (w = -6; w <= 6; w++) S(u, 31, w, TAP); B(189, 32, -4, 191, 32, -3, PLA); S(190, 33, -3, LAM); B(188, 32, 5, 190, 32, 6, NEI); S(190, 35, 0, LUS); B(195, 32, -1, 197, 34, 1, SEC); B(194, 32, -7, 194, 34, -5, BOIS); S(204, 32, 0, BOIS); S(204, 33, 0, OR); [-5, 5, 9, -9].forEach(function (w) { S(204, 32, w, OR); S(204, 33, w, LAM); }); S(201, 35, -6, LUS); S(201, 35, 6, LUS);
    // --- les entrées : la coupole ouverte, un grand trou à tribord dans la salle à manger, une porte de la passerelle ---
    B(E0 + 6, 37, -2, E1 - 6, 39, 2, SEC); B(E0 + 6, 38, -2, E1 - 6, 39, 2, AIR);
    for (u = 176; u <= 186; u++) for (h = 12; h <= 19; h++) if (hyp((u - 181) / 5.4, (h - 15.5) / 4.2) < 1 + h2(u, h) * .1) for (w = 13; w <= LW; w++) if (G(u, h, w)) S(u, h, w, w <= 13 ? SEC : AIR);
    B(200, 32, 14, 202, 34, 14, AIR); B(200, 32, 13, 202, 34, 13, SEC);
    // --- la rouille, les dégâts, la grande cassure ---
    for (u = 0; u < COUPE; u++) for (h = 10; h < 40; h++) for (w = -LW; w <= LW; w++) { var q0 = G(u, h, w); if (!q0 || q0 >= SEC) continue; if (h >= 27 && h2((u >> 1) + 900, (w >> 1) + (h >> 2) * 40) < (h > 31 ? .34 : .2) && abs(w) > 2) S(u, h, w, 0); else if (h < 27 && (q0 === OBS || q0 === VIT) && h2((u >> 2) * 3 + 77, (h >> 2) * 31 + (w > 0 ? 1 : 0)) < .09) S(u, h, w, AIR); else if ((q0 === BLA || q0 === NEI) && h2(u * 5 + h, w * 3 + 500) < .2) S(u, h, w, ROU); }
    for (u = COUPE; u < U; u++) for (h = 26; h < 37; h++) for (w = -LW; w <= LW; w++) { var q1 = G(u, h, w); if ((q1 === BLA || q1 === NEI) && abs(w) >= 8 && h2(u * 5 + h, w * 3 + 500) < .1) S(u, h, w, ROU); }
    return { A: A, porte: porte, G: G };
  }

  // =====================================================================================
  //  2. LA ZONE : le chantier, étape par étape
  // =====================================================================================
  var N = null, LUMS = [], POI = T.poi = { porte: [] };
  var Z = T.zone = AB.zone({
    id: 'titanic', nom: 'LES ABYSSES', sous: 'Le Bathy-Choop descend, descend, descend...', x: F.x, z: F.z, r: F.r, sol: 9, plat: 0,
    relief: function (x, z, d, h) {   // la plaine monte en dunes douces, un tombant au nord, un cratère autour du navire
      var nav = max(0, 1 - max(0, hyp(max(abs(x - F.x) - 140, 0), z - TZ) - 26) / 40); h += (Q + 3 - h) * lisse(nav); var to = lisse((z - F.z - 96) / 14) * 9; return h + to * (1 - lisse(nav));
    },
    etapes: function (get) {
      var L = [], C, v, rnd = OC.outils.hasard(1912), x0, i;
      L.push(function () { C = get(); v = C.v; N = navire(v); LUMS = []; });
      for (x0 = BX - 12; x0 < BX + 290; x0 += 32) (function (a) { L.push(function () { C.poser(a, TZ - 34, a + 31, TZ + 78); }); })(x0);
      // la proue, droite
      for (i = COUPE; i < U; i += 20) (function (u0) { L.push(function () {
        for (var u = u0; u < min(U, u0 + 20); u++) { var x = BX + U - 1 - u; for (var w = -LW; w <= LW; w++) for (var h = 0; h < H; h++) {
          var id = N.A[(u * H + h) * WD + w + LW]; if (!id) continue; if (u < COUPE + 8 && u < COUPE + bas(h2(h >> 1, (w >> 1) + 50) * 6) + (h > 26 ? 2 : 0)) continue;
          var y = Q + h, z = TZ + w; C.set(x, y, z, id >= SEC ? 0 : id); if (id === SEC) AB.sec1(x, y, z, h <= 6 && u >= 145 && u < 206 ? 3 : 1); if ((id === v.LAMP || id === v.GOLDLAMP) && (abs(w) >= 8 || h > 30) && h2(u, h + w) < .6) LUMS.push([x + .5, y + .5, z + (w > 0 ? 1.2 : -.2), id === v.LAMP ? 0xffd89a : 0xffc870, .5]);
        } }
      }); })(i);
      // la poupe, tournée
      var sx0 = bas(SX - 20), sx1 = bas(SX + 110 * CA + 12);
      for (i = sx0; i < sx1; i += 24) (function (a) { L.push(function () {
        for (var x = a; x < min(sx1, a + 24); x++) for (var z = bas(SZ - 26); z < SZ + 110 * SA + 26; z++) {
          var dx = x - SX, dz = z - SZ, t = dx * CA + dz * SA, w = rond(-dx * SA + dz * CA), u = COUPE - 1 - rond(t); if (u < 0 || u >= COUPE || abs(w) > LW) continue;
          for (var h = 0; h < H; h++) { var id = N.A[(u * H + h) * WD + w + LW]; if (!id) continue; if (u > COUPE - 2 - bas(h2((h >> 1) + 9, (w >> 1) + 7) * 6) - (h > 26 ? 4 : 0)) continue; C.set(x, Q + SY + h, z, id >= SEC ? 0 : id); if (id === v.LAMP && h2(u, h) < .25) LUMS.push([x + .5, Q + SY + h + .5, z + .5, 0x9fd8ff, .35]); }
        }
      }); })(i);
      L.push(function () { decor(C, v, rnd); });
      return L;
    },
    niveauDe: function () { return AB.REG.HAUT; },
    palette: function (q, c, O) {
      var s = AB.secteur(bas(c.x), bas(c.y), bas(c.z)), sec = s && c.y >= AB.niv[s];
      if (sec) { var on = M.s && M.s.feu >= 4; q.fog.set(on ? 0x2a1c12 : 0x0d1a22); q.top.copy(q.fog); q.bottom.copy(q.fog); q.sun.set(on ? 0xffd8a0 : 0xd8d0c0); q.hs.set(on ? 0xffe6c0 : 0xd8d4c4); q.hg.set(on ? 0x6a4a30 : 0x40464a); q.near = 10; q.far = 100; q.sunI = on ? 1.1 : .7; q.hi = on ? 2.1 : 1.7; q.bloom = 1; }
      void O;
    },
    eclat: function () { return M.s && M.s.feu >= 4 ? 1.6 : .7; },
    entrer: function (O) { M.entrer(O); }, quitter: function (O) { M.quitter(O); }, update: function (dt, O) { M.vivre(dt, O); }
  });
  // autour de l'épave : débris, forêt de vers géants, cheminées noires, squelette de baleine, allée de cristaux
  function decor(C, v, rnd) {
    var i, j, k, x, y, z, sol = function (x, z) { return C.dessus(x, z, 34); };
    for (i = 0; i < 90; i++) { x = bas(BX + 134 + rnd() * 56); z = bas(TZ - 26 + rnd() * 62); y = sol(x, z); if (y > 14) continue; var q = rnd(); if (q < .35) { var lx = 1 + bas(rnd() * 5), lz = 1 + bas(rnd() * 3); for (j = 0; j <= lx; j++) for (k = 0; k <= lz; k++) C.set(x + j, sol(x + j, z + k), z + k, rnd() < .3 ? v.IRON : v.OBSIDIAN); } else if (q < .55) C.boite(x, y, z, x, y + bas(rnd() * 3), z, v.IRON); else if (q < .7) C.set(x, y, z, v.SNOW); else if (q < .85) C.boite(x, y, z, x + 1, y, z, v.PLANKS); else C.set(x, y, z, v.GOLDBRICK); }
    // une chaudière tombée
    for (i = 0; i < 9; i++) for (j = -3; j <= 3; j++) for (k = 0; k < 7; k++) if (hyp(j, k - 3) < 3.6 && (i === 0 || i === 8 || hyp(j, k - 3) > 2.4)) C.set(BX + 158 + i, 8 + k, TZ + 22 + j, h2(i, j + k) < .2 ? v.BRICK : v.IRON);
    // le squelette de la baleine, au sud : des côtes en arc
    var wx = F.x - 40, wz = F.z + 58; for (i = 0; i < 12; i++) { var r = 7 - abs(i - 5) * .8; for (j = 0; j <= 14; j++) { var a = j / 14 * PI; y = 9 + sin(a) * r * 1.25; C.set(wx + i * 4, rond(y), wz + rond(cos(a) * r), v.SNOW); } } for (i = -8; i < 50; i++) C.set(wx + i, rond(9 + 7 * 1.2 - abs(i - 20) * .16), wz, v.MARBLE);
    // les cheminées noires qui fument, en bouquets, et les vers rouges
    POI.fumeurs = []; [[-70, 62], [-64, 70], [-78, 72], [70, 88], [78, 80], [150, 40], [-160, 50], [-150, 62], [30, 110]].forEach(function (p) { x = F.x + p[0]; z = F.z + p[1]; y = sol(x, z); var n = 7 + bas(rnd() * 12), e; for (e = -1; e < n; e++) { var ra = 2.6 * (1 - e / n) + 1; for (j = -3; j <= 3; j++) for (k = -3; k <= 3; k++) if (hyp(j, k) < ra + h2(j + e, k) * .8) C.set(x + j, y + e, z + k, e > n - 3 && h2(e, j + k) < .5 ? v.MAGMA : v.OBSIDIAN); } POI.fumeurs.push({ x: x + .5, y: y + n, z: z + .5 }); LUMS.push([x + .5, y + n, z + .5, 0xff7a30, 1.2]); });
    // des cristaux qui balisent le tour du navire
    for (i = 0; i < 64; i++) { var an = i / 64 * TAU; x = rond(F.x + 6 + cos(an) * 168); z = rond(TZ + 14 + sin(an) * 52); y = sol(x, z); if (C.get(x, y, z) || y > 26) continue; C.set(x, y, z, v.CRYSTAL); if (i % 3 === 0) { C.set(x, y + 1, z, v.CRYSTAL); C.set(x, y + 2, z, v.GOLDLAMP); LUMS.push([x + .5, y + 2.5, z + .5, 0x7ff0ff, .9]); } }
    POI.porte = N.porte.map(function (q) { return [q.x, q.y, q.z, v.GATE]; });
    N = null;
  }

  // =====================================================================================
  //  3. BARNABÉ LE GARDIEN : un bernard-l'hermite géant, la 4e cheminée du Titanic sur le dos
  // =====================================================================================
  function modeleBernard(K) {
    var g = new K.Group(), F1 = AB.forme(K, 1.8), R = 0xc8553a, R2 = 0xe8916a, R3 = 0x8a3424, OC1 = 0xd9a04a, NO = 0x1c1a20, i;
    // la coquille : la cheminée, couchée en arrière, avec ses cristaux, ses anémones et un petit canot accroché
    var co = new K.Group(); F1.tour(0, 0, 0, [[4.6, 0], [4.7, .8], [4.2, 1], [4.3, 11], [4.6, 11.2], [4.6, 12], [4.3, 12.1], [4.2, 16.5], [4.5, 16.8], [4.5, 17.5], [3.6, 17.5], [3.4, 10]], 20, function (a, j) { return a >= 6 ? NO : (j * 7 + a * 3) % 11 === 0 ? 0x9a5a34 : OC1; });
    for (i = 0; i < 26; i++) { var a = h2(i, 3) * TAU, y = 1.5 + h2(i, 7) * 13; F1.boule(sin(a) * 4.35, y, cos(a) * 4.35, .2 + h2(i, 9) * .35, 6, [0xe8e0d0, 0xd8c8b0, 0xff8ab0, 0x7fe0d0][i % 4]); }
    co.add(F1.mesh(AB.mat(K, 'metal'))); co.position.set(0, 5.2, 1.2); co.rotation.x = 1.02; g.add(co); g.coquille = co;
    // le corps : tête, thorax, yeux au bout de tiges, antennes
    var F2 = AB.forme(K, 1.8); F2.boule(0, 3.9, -1.6, 2.7, 14, R, .82); F2.boule(0, 4.1, -3.7, 1.9, 12, R2, .8); F2.boule(0, 3.2, -4.5, 1.1, 10, R3, .6); [-1, 1].forEach(function (s) { F2.boule(s * .55, 2.9, -5.2, .42, 8, R2); F2.tube([[s * .9, 5, -4.4, .1], [s * 2.4, 7.4, -7, .08], [s * 4.4, 7.6, -10.5, .04]], 5, R3); }); g.add(F2.mesh(AB.mat(K, 'mat')));
    g.yeux = [-1, 1].map(function (s) { var y = new K.Group(), f = AB.forme(K, 1.8); f.tube([[0, 0, 0, .3], [0, 1.1, -.2, .26], [0, 2.1, -.4, .3]], 8, R2); f.boule(0, 2.5, -.5, .78, 12, 0xffffff); f.boule(0, 2.5, -.98, .46, 10, 0x2a6a8a); f.boule(0, 2.5, -1.18, .28, 8, 0x0c0c12); f.boule(.16, 2.72, -1.34, .12, 6, 0xffffff); y.add(f.mesh(AB.mat(K, 'mat'))); var pa = new K.Group(), f2 = AB.forme(K, 1.8); f2.tour(0, 0, 0, [[.86, 0], [.7, .45], [.4, .75], [0, .86]], 12, R3); pa.add(f2.mesh(AB.mat(K, 'mat'))); pa.position.set(0, 2.5, -.5); y.add(pa); y.paupiere = pa; y.position.set(s * .95, 5, -4.3); g.add(y); return y; });
    // les pinces : une énorme, une petite
    g.pinces = [-1, 1].map(function (s) {
      var e = s < 0 ? 1.45 : 1, p = new K.Group(), f = AB.forme(K, 1.8); f.tube([[0, 0, 0, .7 * e], [s * 1.6, .4, -1.2, .75 * e], [s * 1.9, .3, -3, .6 * e]], 9, R); f.boule(s * 1.9, .3, -4.4 * e, 1.35 * e, 12, R2, .8); f.tube([[s * 1.5, .1, -5 * e, .8 * e], [s * 1.1, 0, -6.6 * e, .55 * e], [s * 1.9, 0, -8 * e, .12]], 8, R2); for (i = 0; i < 4; i++) f.boule(s * 1.9, .95 * e, (-3.6 - i * .5) * e, .2, 6, 0xfff0d8); p.add(f.mesh(AB.mat(K, 'mat')));
      var d = new K.Group(), f2 = AB.forme(K, 1.8); f2.tube([[0, 0, 0, .6 * e], [s * .6, 0, -1.6 * e, .5 * e], [-s * .2, 0, -3.1 * e, .1]], 8, R3); d.add(f2.mesh(AB.mat(K, 'mat'))); d.position.set(s * 2.4, .4, -4.9 * e); p.add(d); p.doigt = d; p.position.set(s * 2, 3.4, -3); g.add(p); return p;
    });
    g.pattes = []; [-1, 1].forEach(function (s) { for (i = 0; i < 3; i++) { var p = new K.Group(), f = AB.forme(K, 1.8); f.tube([[0, 0, 0, .5], [s * 2.6, 1.8, 0, .46], [s * 4.4, .2, 0, .34], [s * 5.4, -3.2, 0, .1]], 7, function (a) { return a === 1 ? R2 : a === 2 ? R3 : R; }); p.add(f.mesh(AB.mat(K, 'mat'))); p.position.set(s * 1.6, 3.2, -2.6 + i * 1.9); p.rotation.y = s * (.5 - i * .5) * -1; g.add(p); g.pattes.push(p); } });
    g.userData = { height: 13 }; g.traverse(function (o) { if (o.isMesh) o.castShadow = true; }); return g;
  }
  T.modeleBernard = modeleBernard;
  function animerBernard(b, t, marche, humeur, clin) {   // humeur : 0 en colère, 1 content
    var i, m = b.m; for (i = 0; i < 6; i++) { var p = m.pattes[i]; p.rotation.z = marche ? sin(t * 5 + (i % 3) * 2.1 + (i > 2 ? PI : 0)) * .22 : sin(t * 1.2 + i) * .03; p.position.y = 3.2 + (marche ? max(0, cos(t * 5 + (i % 3) * 2.1 + (i > 2 ? PI : 0))) * .5 : 0); }
    m.pinces.forEach(function (p, n) { var hi = b.coup && b.coup.n === n ? b.coup.k : 0; p.rotation.x = (humeur ? .1 : .35) + sin(t * 1.3 + n * 2) * .08 + hi; p.doigt.rotation.y = (n ? 1 : -1) * (.1 + (sin(t * (humeur ? 2 : 5) + n) * .5 + .5) * .4); });
    m.yeux.forEach(function (y, n) { y.rotation.x = sin(t * .9 + n) * .1; y.rotation.z = (n ? -1 : 1) * (.1 + sin(t * .7 + n) * .06); y.paupiere.rotation.x = clin ? -1.5 : humeur ? .5 : -.45; y.paupiere.rotation.z = humeur ? 0 : (n ? -.4 : .4); });
    m.coquille.rotation.z = sin(t * (marche ? 5 : 1)) * (marche ? .04 : .012);
  }

  // =====================================================================================
  //  4. LES MISSIONS : « Le secret du Titanic »
  // =====================================================================================
  var LETTRES = [
    { id: 'bal', p: [178, 27, 12], t: '« Au dernier bal, le capitaine a dansé DEUX valses avec sa vieille horloge. »', ou: 'dans la salle de bal' },
    { id: 'biblio', p: [146, 22, 7], t: '« Un livre ne se range jamais seul : pousse le mur du fond, là où il manque une lampe. »', ou: 'dans la bibliothèque' },
    { id: 'cuisine', p: [126, 12, 8], t: '« Recette du chef : CINQ sardines, jamais six ! La sixième est mon amie. »', ou: 'dans la cuisine' },
    { id: 'piscine', p: [134, 7, -11], t: '« J\'ai plongé UNE fois. L\'eau était à deux degrés. Plus jamais. »', ou: 'au bord de la piscine' },
    { id: 'gym', p: [140, 32, -5], t: '« SEPT minutes de vélo, et le capitaine dormait déjà. »', ou: 'au gymnase, tout en haut' },
    { id: 'cabine', p: [192, 22, 9], t: '« Le code de mon coffre ? Les danses, les sardines, les plongeons, le vélo. Dans cet ordre. »', ou: 'dans une cabine de luxe' }
  ];
  var CODE = [2, 5, 1, 7], NOTES = [523, 659, 784, 988];
  var PT = { pepin: [163, 12, 6], vannes: [[120, 12, -5], [172, 7, 8], [120, 32, 5]], foyers: [[153, 1, 3], [163, 1, -3], [173, 1, 3], [183, 1, -3]], filets: [[128, 4, 3], [131, 4, -3], [134, 4, 2], [137, 4, -2], [140, 4, 3]], porteS: [130, 22, -13], journal: [124, 22, -14], coffre: [188, 32, -5], cloches: [[211, 30, 8], [226, 30, 5], [226, 30, -6]], violon: [201, 27, 0] };
  var M = OC.module({
    id: 'titanic',
    etat: function () { return { q: 0, let: {}, van: [0, 0, 0], feu: 0, foy: [0, 0, 0, 0], fil: [0, 0, 0, 0, 0], secret: 0, cloches: [0, 0, 0], ami: 0, coffre: 0, cale: 0, vague: 0, vu: {} }; },
    init: function (O) { this.O = O; },

    entrer: function (O) {
      var K = O.K, m = this, s = this.s; Z.g = Z.g || new K.Group(); if (!Z.g.parent) O.racine.add(Z.g);
      if (!this.pret) { this.pret = true; this.meubler(O); }
      AB.lumieres(O, LUMS); AB.boites = {}; var a = pb(186, 0, -12), b = pb(146, 0, 13); AB.boites[3] = [a.x, a.z, b.x, b.z, Q + 1, Q + 6.4]; AB.niv[1] = -1; AB.niv[3] = this.fait(s.van) >= 3 ? -1 : Q + 6.3;
      if (O.pnjs.indexOf(this.pepin) < 0) O.pnjs.push(this.pepin); this.pepin.visible = true; this.synchro(O);
      if (OC.betes) { this.nids = [[F.x - 60, F.z + 50, 'crabe'], [F.x + 10, F.z + 60, 'gonfleur'], [F.x + 80, F.z + 70, 'lanterne'], [F.x - 130, F.z + 40, 'anguille'], [F.x + 20, F.z - 50, 'crevette'], [F.x - 90, F.z - 60, 'lanterne'], [F.x + 110, F.z - 20, 'seche']]; OC.betes.nids(this.nids); }
      void m;
    },
    quitter: function (O) { this.pepin.visible = false; if (OC.betes) OC.betes.vider(O); (this.pilleurs || []).forEach(function (e) { if (!e.dead) e.die(true); }); this.pilleurs = null; AB.cible = null; AB.texte = ''; },
    fait: function (L) { var n = 0; for (var k in L) if (L[k]) n++; return n; },

    // les meubles, les personnages et les objets qui ne sont pas des blocs
    meubler: function (O) {
      var K = O.K, m = this, G = Z.g, s = function () { return m.s; };
      // Pépin : un petit poisson dans un casque de scaphandre plein d'eau, monté sur deux pattes de fer
      var pe = new K.Group(), f = AB.forme(K), i; f.tour(0, 0, 0, [[.52, .42], [.6, .5], [.6, .62], [.5, .7]], 16, 0xd9a441); f.tour(0, 0, 0, [[.2, 1.72], [.24, 1.8], [.12, 1.92], [0, 1.94]], 10, 0xd9a441); [-1, 1].forEach(function (c) { f.tube([[c * .22, .45, 0, .07], [c * .3, .22, .06, .06], [c * .26, .04, 0, .07]], 6, 0x8a6a3a); f.boite(c * .26 - .12, 0, -.24, c * .26 + .12, .09, .1, 0xb5823a); f.tour(c * .6, 1.15, 0, [[.2, -.05], [.24, 0], [.2, .06], [0, .06]], 10, 0xd9a441, 'x'); }); pe.add(f.mesh(AB.mat(K, 'metal')));
      var po = pe.poisson = new K.Group(), f2 = AB.forme(K); f2.boule(0, 0, 0, .24, 10, 0xff8a2a, .8); f2.tri([0, 0, .2], [0, .24, .46], [0, -.24, .46], 0xffd34d); f2.tri([0, .18, -.05], [0, .36, .1], [0, .16, .16], 0xffd34d); [-1, 1].forEach(function (c) { f2.boule(c * .15, .06, -.16, .075, 8, 0xffffff); f2.boule(c * .19, .06, -.2, .04, 6, 0x101018); }); f2.boite(-.05, -.09, -.26, .05, -.06, -.22, 0xb03a2a); po.add(f2.mesh(AB.mat(K, 'mat'))); po.position.y = 1.18; pe.add(po);
      var ve = new K.Mesh(new K.Sphere(.6, 16, 12), AB.mat(K, 'verre')); ve.position.y = 1.18; ve.renderOrder = 3; pe.add(ve); pe.userData = { height: 2, root: null };
      var pp = pb.apply(null, PT.pepin); this.pepin = O.pnj({ id: 'pepin', nom: 'Pépin', ico: '🐠', col: '#d9701a', pitch: 1.9, modele: pe, x: pp.x + .5, y: pp.y, z: pp.z + .5, yaw: PI / 2, marque: function () { var q = s().q; return q === 0 || (q === 1 && m.fait(s().let) >= 6) || q === 2 && s().feu >= 4 || q === 3 && m.fait(s().fil) >= 5 && !s().vu.p3 ? '!' : q < 8 ? '?' : null; }, parler: function (n) { m.parler(n, O); } });
      // les rideaux d'eau aux entrées : on voit où commence l'air
      var ri = function (a, b) { var g = new K.Mesh(new K.Box(max(.06, abs(a.x - b.x) + 1), max(.06, abs(a.y - b.y) + 1), max(.06, abs(a.z - b.z) + 1)), AB.matR || (AB.matR = new K.Basic({ color: 0x8ff4ff, transparent: true, opacity: .2, depthWrite: false, side: 2, blending: 2 }))); g.position.set((a.x + b.x + 1) / 2, (a.y + b.y + 1) / 2, (a.z + b.z + 1) / 2); G.add(g); return g; };
      var r1 = ri(pb(157, 37, -2), pb(161, 37, 2)); r1.scale.y = .08; var r2 = ri(pb(176, 12, 13), pb(186, 19, 13)); r2.scale.z = .08; var r3 = ri(pb(200, 32, 13), pb(202, 34, 13)); r3.scale.z = .08; this.rideaux = [r1, r2, r3];
      // les lettres
      this.lettres = LETTRES.map(function (l, n) { var q = pb(l.p[0], l.p[1] + (n === 1 || n === 2 || n === 4 ? 1 : 0), l.p[2]); return O.objet({ boites: [[.5, .04, .36, 0, 0, 0, 0xf6ead0], [.1, .06, .1, 0, .02, 0, 0xc8303a], [.36, .045, .03, 0, .005, .1, 0x6a5a48], [.36, .045, .03, 0, .005, -.1, 0x6a5a48]], x: q.x + .5, y: q.y, z: q.z + .5, rayon: 2.2, haut: 3, couleur: 0xffe0a0, hauteurFaisceau: 3, flotte: .5, visible: function () { return AB.act === Z && s().q === 1 && !s().let[l.id]; }, pris: function (o) { o.pris = false; if (s().let[l.id]) return; s().let[l.id] = 1; var k = m.fait(s().let); O.popup({ title: '✉️ LETTRE ' + k + ' / 6', text: l.t, sub: k < 6 ? O.payer(REG.PIECES.lettre, 'Lettre du Titanic') : 'Montre-les à Pépin, en bas du grand escalier', color: '#ffe0a0' }); O.sauver(); } }); });
      // les vannes, les foyers, les filets, le coffre du capitaine, le journal, les cloches, le violon
      var roue = function (q, col) { var g = new K.Group(), f = AB.forme(K); f.tour(0, 0, 0, [[.44, -.07], [.56, 0], [.44, .07], [.36, 0], [.44, -.07]], 14, col, 'z'); for (i = 0; i < 3; i++) { var a = i / 3 * PI; f.tube([[cos(a) * .46, sin(a) * .46, 0, .05], [-cos(a) * .46, -sin(a) * .46, 0, .05]], 6, col); } f.boule(0, 0, 0, .13, 8, 0xffe0a0); g.add(f.mesh(AB.mat(K, 'metal'))); g.position.set(q.x + .5, q.y + 1.2, q.z + .5); var p = AB.forme(K); p.tour(q.x + .5, q.y, q.z + .75, [[.3, 0], [.3, .15], [.14, .2], [.14, 1.6], [.24, 1.7], [0, 1.75]], 10, 0x6a7078); G.add(p.mesh(AB.mat(K, 'metal'))); G.add(g); return g; };
      this.vannes = PT.vannes.map(function (p) { return roue(pb.apply(null, p), 0xd23b3b); });
      this.feux = PT.foyers.map(function (p) { var q = pb(p[0], p[1], p[2] > 0 ? 5 : -5), g = new K.Group(); g.add(K.fire ? K.fire() : new K.Group()); g.position.set(q.x + .5, q.y + .6, q.z + (p[2] > 0 ? -.4 : 1.4)); G.add(g); return g; });
      this.filets = PT.filets.map(function (p) { var q = pb.apply(null, p), g = new K.Group(), f = AB.forme(K), a, b; for (a = 0; a < 8; a++) for (b = 0; b < 5; b++) { var t0 = a / 8 * TAU, t1 = (a + 1) / 8 * TAU, r0 = sin((b + .4) / 5.4 * PI), r1 = sin((b + 1.4) / 5.4 * PI); f.tube([[cos(t0) * r0, b * .38, sin(t0) * r0, .035], [cos(t1) * r1, (b + 1) * .38, sin(t1) * r1, .035]], 3, 0xc8b08a); f.tube([[cos(t1) * r0, b * .38, sin(t1) * r0, .035], [cos(t0) * r1, (b + 1) * .38, sin(t0) * r1, .035]], 3, 0xc8b08a); } g.add(f.mesh(AB.mat(K, 'mat'))); g.position.set(q.x + .5, q.y, q.z + .5); G.add(g); return g; });
      this.banc = []; var fp = [0x5fe0ff, 0xffd34d, 0xff8ab0]; for (i = 0; i < 24; i++) { var g1 = new K.Group(), f3 = AB.forme(K); f3.boule(0, 0, 0, .2, 7, fp[i % 3], .7); f3.tri([0, 0, .15], [0, .2, .42], [0, -.2, .42], fp[(i + 1) % 3]); g1.add(f3.mesh(AB.mat(K, 'lum'))); G.add(g1); this.banc.push({ m: g1, a: i * 2.4, r: .5 + h2(i, 1) * 1.1, y: h2(i, 2) * 1.4, n: i % 5 }); }
      var qc = pb.apply(null, PT.coffre), cf = this.coffreM = new K.Group(), f4 = AB.forme(K); f4.boite(-.7, 0, -.6, .7, 1.5, .6, 0x3a4250); f4.boite(-.6, .1, .6, .6, 1.4, .66, 0x545e70); cf.add(f4.mesh(AB.mat(K, 'metal'))); var po2 = cf.porte = new K.Group(), f5 = AB.forme(K); f5.boite(0, .1, 0, 1.2, 1.4, .1, 0x6a7488); f5.tour(.6, .75, .1, [[.26, 0], [.26, .08], [.1, .12], [0, .14]], 12, 0xffd34d, 'z'); po2.add(f5.mesh(AB.mat(K, 'metal'))); po2.position.set(-.6, 0, .66); cf.add(po2); cf.position.set(qc.x + .5, qc.y, qc.z + .5); cf.rotation.y = 0; G.add(cf);
      var qj = pb.apply(null, PT.journal); this.journal = new K.Group(); K.Ln(this.journal, [[.6, .12, .44, 0, .06, 0, 0x7a2a2a], [.56, .06, .4, 0, .14, 0, 0xf6ead0], [.04, .14, .44, 0, .08, 0, 0xffd34d]]); this.journal.position.set(qj.x + .5, qj.y + .05, qj.z + .5); G.add(this.journal);
      this.cloches = PT.cloches.map(function (p) { var q = pb.apply(null, p), g = new K.Group(), f = AB.forme(K); f.boite(-1, 0, -.12, -.8, 2.6, .12, 0x6a4a2a); f.boite(.8, 0, -.12, 1, 2.6, .12, 0x6a4a2a); f.boite(-1.1, 2.5, -.16, 1.1, 2.75, .16, 0x6a4a2a); g.add(f.mesh(AB.mat(K, 'mat'))); var c = g.c = new K.Group(), f6 = AB.forme(K); f6.tour(0, 0, 0, [[.62, -1.2], [.56, -1.1], [.4, -.7], [.34, -.3], [.14, -.1], [0, 0]], 14, 0xffc84a); f6.boule(0, -1.15, 0, .16, 8, 0x8a5c32); c.add(f6.mesh(AB.mat(K, 'metal'))); c.position.y = 2.5; g.add(c); g.position.set(q.x + .5, q.y, q.z + .5); g.rotation.y = PI / 2; G.add(g); return g; });
      // les objets de la vieille épave : chandeliers, tableaux, horloge du grand escalier
      var fd = AB.forme(K), fl = AB.forme(K), lus = function (u, h, w, e) { var q = pb(u, h, w), x = q.x + .5, y = q.y, z = q.z + .5; fd.tube([[x, y + 1.6 * e, z, .05], [x, y, z, .05]], 5, 0xd9a441); [[1.3, 0], [.8, .5]].forEach(function (r) { fd.tour(x, y + r[1] * e, z, [[r[0] * e - .06, -.05], [r[0] * e + .06, 0], [r[0] * e - .06, .05]], 16, 0xffd070); for (i = 0; i < 8; i++) { var a = i / 8 * TAU; fl.boule(x + cos(a) * r[0] * e, y + r[1] * e + .2, z + sin(a) * r[0] * e, .11, 6, 0xffe9b0); fd.tube([[x + cos(a) * r[0] * e, y + r[1] * e, z + sin(a) * r[0] * e, .025], [x, y + 1.2 * e, z, .025]], 3, 0xffd070); } }); for (i = 0; i < 6; i++) { a = i / 6 * TAU; fl.boule(x + cos(a) * .5 * e, y - .4 * e, z + sin(a) * .5 * e, .09, 5, 0xc8f4ff); } }, a;
      lus(159, 30, 0, 2); lus(184, 28, 0, 1.1); lus(174, 28, 0, 1.1); lus(194, 28, 0, 1.1); lus(185, 17, 0, 1.6); lus(134, 28, 0, 1);
      var hor = pb(151, 23, 0); fd.boite(hor.x + .7, hor.y - 1, hor.z - .4, hor.x + 1.1, hor.y + 2.6, hor.z + 1.4, 0x5a3a1e); fd.tour(hor.x + .7, hor.y + 1.6, hor.z + .5, [[.75, 0], [.75, -.1], [0, -.12]], 18, 0xffe9c0, 'x'); fd.boite(hor.x + .54, hor.y + 1.55, hor.z + .46, hor.x + .58, hor.y + 2.15, hor.z + .54, 0x201818); fd.boite(hor.x + .54, hor.y + 1.56, hor.z + .5, hor.x + .58, hor.y + 1.64, hor.z + .9, 0x201818);
      for (i = 0; i < 12; i++) { var qa = pb(171 + (i % 6) * 6, 23, i < 6 ? -2 : 2), sz = i < 6 ? -.45 : 1.45; fd.boite(qa.x - .5, qa.y, qa.z + .5 + (sz > 0 ? .4 : -.44), qa.x + .7, qa.y + .9, qa.z + .5 + (sz > 0 ? .44 : -.4), 0xd9a441); fd.boite(qa.x - .4, qa.y + .1, qa.z + .5 + (sz > 0 ? .38 : -.4), qa.x + .6, qa.y + .8, qa.z + .5 + (sz > 0 ? .4 : -.38), [0x3a6a8a, 0x8a5a3a, 0x4a7a4a, 0x7a3a5a][i % 4]); }
      // des algues géantes et des vers rouges autour de l'épave
      for (i = 0; i < 150; i++) { var vx = F.x - 190 + h2(i, 11) * 380, vz = TZ + (h2(i, 5) < .5 ? -1 : 1) * (26 + h2(i, 6) * 70), vy = OC.fond(vx, vz); if (hyp(vx - F.x, vz - F.z) > 200) continue; if (i % 3) { for (var j = 0; j < 4; j++) { var ox = (h2(i, j) - .5) * 1.6, oz = (h2(i, j + 9) - .5) * 1.6, hh = .8 + h2(i, j + 4) * 2.4; fd.tube([[vx + ox, vy - .1, vz + oz, .12], [vx + ox * 1.3, vy + hh, vz + oz * 1.3, .11]], 5, 0xe8dcc8); fd.boule(vx + ox * 1.3, vy + hh + .18, vz + oz * 1.3, .24, 6, 0xd83a3a, 1.5); } } else fl.boule(vx, vy + .3, vz, .28 + h2(i, 8) * .3, 7, [0x5fffe0, 0x8a9cff, 0xffa0e0][i % 9 / 3 | 0], 1.2); }
      G.add(fd.mesh(AB.mat(K, 'mat'))); G.add(fl.mesh(AB.mat(K, 'lum')));
      // Barnabé
      var b = this.bernard = { m: modeleBernard(K), x: 0, y: 0, z: 0, yaw: 0, coup: null, cd: 2 }; G.add(b.m); this.cercles = [0, 1, 2].map(function () { var r = new K.Mesh(new K.Cyl(REG.BERNARD.rayon, REG.BERNARD.rayon, .12, 28, 1, false), new K.Basic({ color: 0xff4a2a, transparent: true, opacity: .4, depthWrite: false })); r.visible = false; G.add(r); return r; });
    },

    synchro: function (O) {
      if (!this.pret) return; var s = this.s, m = this; this.lettres.forEach(function (o) { o.pris = false; });
      if (AB.act === Z) { if (POI.porte.length) { var f = OC.fosse && OC.fosse.module.s; O.blocs(POI.porte, f && f.porte ? 0 : null); }
        if (this.fait(s.van) >= 3 && AB.niv[3] > Q + 1 && !(AB.mouv && AB.mouv[3])) AB.regler(3, -1, 1.1);
        O.blocs([0, 1, 2, 3, 4, 5].map(function (i) { var q = pb(129 + i % 2, 22 + (i >> 1), -13); return [q.x, q.y, q.z, O.v.WOOD]; }), s.secret ? 0 : O.v.WOOD); }
      this.vannes.forEach(function (r, i) { r.visible = true; r.tour = s.van[i]; }); this.feux.forEach(function (f, i) { f.visible = !!s.foy[i]; }); this.filets.forEach(function (f, i) { f.visible = !s.fil[i]; });
      this.journal.visible = !!s.secret; this.coffreM.porte.rotation.y = s.coffre ? -1.9 : 0;
      var b = this.bernard; b.m.visible = true; if (!b.place || b.q !== (s.ami ? 1 : 0)) { b.place = 1; b.q = s.ami ? 1 : 0; var p = s.ami ? pb(214, 0, 30) : { x: BX + 168, y: 9, z: TZ + 52 }; b.x = p.x; b.z = p.z; b.y = OC.fond(b.x, b.z); b.yaw = s.ami ? PI : 0; }
      void m;
    },
    sync: function (O) { this.synchro(O); },

    suite: function (n, L, fin) { n.q = L.slice(1); n.fin = fin || null; n.dire(L[0]); if (!n.q.length && n.fin) { var f = n.fin; n.fin = null; f(); } },
    parler: function (n, O) {
      var s = this.s, m = this; if (n.q && n.q.length) { n.dire(n.q.shift()); if (!n.q.length && n.fin) { var f = n.fin; n.fin = null; f(); } return; }
      if (s.q === 0) this.suite(n, ['Blub ! Un vrai visiteur ! Moi c\'est Pépin. Oui, je suis un poisson, et oui, c\'est un casque. Dedans il y a de l\'eau, dehors il y a de l\'air. Très pratique. (Appuie encore sur E)', 'Tout le navire tient dans une bulle d\'air géante. Quelqu\'un la souffle chaque nuit... BOUM, BOUM, BOUM, il frappe sur la coque. Je me cache dans mon casque.', 'Le vieux capitaine a laissé 6 lettres un peu partout. Elles racontent son secret. Tu m\'aides à les retrouver ? Je ne peux pas monter les escaliers, j\'ai des toutes petites pattes.'], function () { s.q = 1; O.popup({ title: 'LE SECRET DU TITANIC', text: '✉️ Retrouve les 6 lettres du capitaine dans tout le navire', sub: 'Monte et descends par le grand escalier · la flèche montre la plus proche', color: '#ffe0a0', legendary: true }); O.sauver(); });
      else if (s.q === 1) { if (this.fait(s.let) < 6) { var r = LETTRES.filter(function (l) { return !s.let[l.id]; }); n.dire('Encore ' + r.length + ' lettre' + (r.length > 1 ? 's' : '') + ' ! Va voir ' + r[0].ou + '.'); } else this.suite(n, ['Un coffre avec un code ! Et un mur qui bouge dans la bibliothèque ! Mais il fait trop sombre pour chercher.', 'Il faut rallumer les chaudières, tout en bas. Seulement, la salle est pleine d\'eau. Tourne les 3 grandes vannes rouges : la cuisine, la salle du courrier et le gymnase.'], function () { s.q = 2; O.popup({ title: 'RALLUMER LE NAVIRE', text: '🔧 Tourne les 3 vannes rouges pour vider la salle des chaudières', sub: 'Cuisine · salle du courrier · gymnase', color: '#ff9a5a' }); O.sauver(); }); }
      else if (s.q === 2) { if (s.feu < 4) n.dire(this.fait(s.van) < 3 ? 'Il reste des vannes rouges à tourner. Écoute les tuyaux : glou, glou, glou.' : 'L\'eau est partie ! Descends par l\'escalier de fer, sous la salle du courrier, et allume les 4 chaudières.'); else this.suite(n, ['Ooooh ! Toutes les lumières ! Je n\'avais jamais vu la couleur du tapis. Il est rouge ! J\'aurais dit bleu.', 'Mais écoute... mes cousins ! Des pilleurs d\'épaves ont tendu des filets dans la piscine. Va les libérer, je t\'en prie. Eux, ils savent ouvrir le mur de la bibliothèque.'], function () { s.q = 3; O.popup({ title: 'LES COUSINS DE PÉPIN', text: '🐟 Libère les 5 bancs de poissons, au fond de la piscine vide', sub: 'Tout en bas du grand escalier, vers l\'arrière', color: '#5fe0ff' }); O.sauver(); }); }
      else if (s.q === 3) n.dire(this.fait(s.fil) < 5 ? 'Mes cousins sont dans la piscine, sous les filets. Coupe les 5 filets !' : 'Suis la file de poissons lumineux ! Ils t\'emmènent au mur secret de la bibliothèque.');
      else if (s.q === 4) n.dire('BOUM, BOUM ! C\'est lui, le gardien ! Dans le journal, le capitaine dit qu\'il aime les cloches. Sonne les 3 cloches du pont avant, dehors. Et évite les cercles rouges !');
      else if (s.q === 5) n.dire('Il écoute ! Joue-lui la berceuse du violon, sur la scène de la salle de bal.');
      else if (s.q === 6) n.dire(s.coffre ? 'Barnabé t\'attend dehors, près de la proue.' : 'Barnabé est gentil ! Je le savais. Enfin, non. Va ouvrir le coffre du capitaine, dans son bureau, à côté de la passerelle. Les lettres donnent le code : danses, sardines, plongeons, vélo.');
      else if (s.q === 7) n.dire('Les pilleurs attaquent ! Ils sont sur le pont avant. Barnabé est déjà parti les accueillir. Vite !');
      else { var T2 = ['Barnabé m\'a proposé une balade sur sa pince. J\'ai dit peut-être. Mon casque a dit non.', 'Ce soir, il y a bal ! Barnabé fait la musique avec ses pinces. Clac, clac, clac.', 'Tu sais que tu es le premier visiteur qui n\'a pas essayé de me mettre dans un bocal plus petit ?']; n.tour = ((n.tour || 0) + 1) % T2.length; n.dire(T2[n.tour]); }
      void m;
    },
    // un geste [E] devant un point du navire
    geste: function (O, p, r, txt) { var q = pb.apply(null, p); return O.pres(q.x + .5, q.y, q.z + .5, r, 3.4) && !O.game.player.vehicle && O.pressE(txt); },

    vivre: function (dt, O) {
      var s = this.s, m = this, t = O.t, i, pl = O.game.player, p = pl.pos, cible = null, txt = '', K = O.K, film = AB.enFilm(), n;
      this.rideaux.forEach(function (r, i) { r.material.opacity = .17 + sin(t * 2 + i) * .05; });
      this.pepin.m.poisson.rotation.y = sin(t * 2) * .5; this.pepin.m.poisson.position.y = 1.18 + sin(t * 3) * .05;
      this.vannes.forEach(function (r) { r.rotation.z += ((r.tour ? 9.4 : 0) - r.rotation.z) * min(1, dt * 1.6); });
      this.cloches.forEach(function (c) { c.v = (c.v || 0) * Math.exp(-dt * .5); c.c.rotation.x = sin(t * 7) * c.v; });
      if (!s.vu.bulle && !O.teteSousEau && !pl.vehicle && AB.secteur(bas(p.x), bas(p.y + 1), bas(p.z)) === 1) { s.vu.bulle = 1; O.popup({ title: 'À BORD DU TITANIC', text: '🚢 Dedans, il y a de l\'air ! Tu peux marcher partout', sub: 'Quelqu\'un t\'appelle, en bas du grand escalier...', color: '#ffe0a0', legendary: true }); O.sauver(); }
      if (!pl.vehicle && pl.vel.y < -7 && AB.secteur(bas(p.x), bas(p.y + 1), bas(p.z)) && hyp(p.x - pb(159, 0, 0).x, p.z - TZ) < 9) { pl.vel.y = -7; if (alea() < dt * 20) O.bulles(p.x, p.y, p.z, 1); }   // dans le grand escalier, on descend doucement dans l'air
      // 1. les lettres
      if (s.q === 1) { var dm = 1e9; LETTRES.forEach(function (l) { if (s.let[l.id]) return; var q = pb.apply(null, l.p), d = hyp(q.x - p.x, (q.y - p.y) * 3, q.z - p.z); if (d < dm) { dm = d; cible = q; } }); n = this.fait(s.let); txt = '✉️ Lettres du capitaine<small>' + n + ' / 6</small>'; if (cible) cible.nom = '✉️ Lettre'; else { cible = this.pepin; cible.nom = '🐠 Pépin'; } }
      // 2. les vannes, puis les chaudières
      if (s.q === 2) {
        n = this.fait(s.van);
        if (n < 3) { for (i = 0; i < 3; i++) if (!s.van[i]) { cible = pb.apply(null, PT.vannes[i]); cible.nom = '🔧 Vanne'; if (this.geste(O, PT.vannes[i], 2.4, 'tourner la vanne 🔧')) { s.van[i] = 1; n = this.fait(s.van); O.son('gate', { pitch: .8 }); AB.grince(O, .14); O.toast('🔧 Vanne ' + n + ' / 3' + (n === 3 ? ' : l\'eau descend dans la salle des chaudières !' : ''), '#ff9a5a', true); O.sync(); O.sauver(); } } txt = '🔧 Vannes<small>' + n + ' / 3</small>'; }
        else if (s.feu < 4) { for (i = 0; i < 4; i++) if (!s.foy[i]) { cible = pb.apply(null, PT.foyers[i]); cible.nom = '🔥 Chaudière'; if (this.geste(O, PT.foyers[i], 2.6, 'allumer la chaudière 🔥')) { s.foy[i] = 1; O.son('gate', { pitch: .5 }); O.eclat(cible.x + .5, cible.y + 1, cible.z + .5, [0xff8a2a, 0xffd34d, 0xff4a1a], 40); O.game.effects.addShake(.2); O.sync(); if (this.fait(s.foy) >= 4) this.allumer(O); else O.sauver(); } } txt = '🔥 Chaudières<small>' + this.fait(s.foy) + ' / 4</small>'; }
        else { cible = this.pepin; cible.nom = '🐠 Pépin'; txt = '💡 Le navire brille ! Va voir Pépin'; }
      }
      // 3. les filets, puis la file de poissons jusqu'au mur secret
      var libres = this.fait(s.fil);
      if (s.q === 3) {
        if (libres < 5) { for (i = 0; i < 5; i++) if (!s.fil[i]) { cible = pb.apply(null, PT.filets[i]); cible.nom = '🐟 Filet'; if (this.geste(O, PT.filets[i], 2.3, 'couper le filet ✂️')) { s.fil[i] = 1; O.son('pickup', { pitch: 1 + i * .12 }); O.eclat(cible.x + .5, cible.y + 1, cible.z + .5, [0x5fe0ff, 0xffd34d, 0xffffff], 26); O.sync(); if (this.fait(s.fil) >= 5) { O.bravo({ title: 'LES COUSINS SONT LIBRES !', text: '🐟 Suis les poissons lumineux : ils connaissent un passage secret', color: '#5fe0ff' }, REG.PIECES.poissons, 'Les cousins de Pépin'); } else O.sauver(); } } txt = '🐟 Filets coupés<small>' + libres + ' / 5</small>'; }
        else { cible = pb.apply(null, s.secret ? PT.journal : PT.porteS); cible.nom = s.secret ? '📕 Journal' : '📚 Mur secret'; txt = s.secret ? '📕 Lis le journal du capitaine' : '🐟 Suis les poissons lumineux<small>jusqu\'à la bibliothèque</small>';
          if (!s.secret && this.geste(O, [130, 22, -11], 2.6, 'pousser le mur 📚')) { s.secret = 1; O.son('gate', { pitch: .6 }); O.game.effects.addShake(.3); O.eclat(cible.x + .5, cible.y + 1, cible.z + 1, [0xb5824a, 0xffe0a0], 40); O.toast('📚 Clic... Le mur s\'ouvre ! Une pièce secrète', '#ffe0a0', true); O.sync(); O.sauver(); }
          if (s.secret && this.geste(O, PT.journal, 2.4, 'lire le journal 📕')) this.lire(O); }
      }
      // 4. les cloches et la colère de Barnabé ; 5. la berceuse ; 6. le coffre, la cale ; 7. les pilleurs
      if (s.q === 4) { n = this.fait(s.cloches); for (i = 0; i < 3; i++) if (!s.cloches[i]) { cible = pb.apply(null, PT.cloches[i]); cible.nom = '🔔 Cloche'; var qc = cible; if (O.pres(qc.x + .5, qc.y, qc.z + .5, 3, 4) && O.pressE('sonner la cloche 🔔')) { s.cloches[i] = 1; this.cloches[i].v = 1; AB.note(O, NOTES[i] / 2, NOTES[i] / 2.02, 3, .2, 'triangle', 3000); n = this.fait(s.cloches); O.toast('🔔 Cloche ' + n + ' / 3', '#ffd34d', true); if (n >= 3) { s.q = 5; O.toast('🦀 Il s\'arrête... Il écoute ! Joue la berceuse du violon, dans la salle de bal', '#ffe0a0', true); } O.sync(); O.sauver(); } } txt = '🔔 Sonne les cloches du pont avant<small>' + n + ' / 3</small>'; }
      if (s.q === 5) { cible = pb.apply(null, PT.violon); cible.nom = '🎻 Violon'; txt = '🎻 Joue la berceuse<small>sur la scène du bal</small>'; if (this.geste(O, PT.violon, 3, 'jouer du violon 🎻')) this.berceuse(O); }
      if (s.q === 6) { if (!s.coffre) { cible = pb.apply(null, PT.coffre); cible.nom = '🔐 Coffre'; txt = '🔐 Ouvre le coffre du capitaine<small>danses, sardines, plongeons, vélo</small>'; if (this.geste(O, PT.coffre, 2.6, 'tourner les roues du coffre 🔐')) this.code(O); } else { cible = { x: this.bernard.x, y: 14, z: this.bernard.z, nom: '🦀 Barnabé' }; txt = '🦀 Va voir Barnabé<small>dehors, près de la proue</small>'; if (hyp(p.x - this.bernard.x, p.z - this.bernard.z) < 15 && p.y < 34 && !film && O.pressE('montrer la lettre à Barnabé 🦀')) this.attaque(O); } }
      if (s.q === 7) { cible = pb(222, 30, 0); cible.nom = '🦀 Pont avant'; txt = '⚔️ Repousse les pilleurs<small>vague ' + min(3, s.vague + 1) + ' / 3</small>'; if (!film) this.pillage(dt, O); }
      this.poissonsVie(dt, O, libres); this.bernardVie(dt, O, film);
      var f = OC.fosse && OC.fosse.module.s, ancien = f && f.etape >= 2 && f.etape < 6 && (s.q === 0 || pl.vehicle);   // en sous-marin, les objets d'abord ; à pied, le secret
      AB.cible = !ancien && cible ? cible : s.q === 0 && s.vu.bulle && !ancien ? Object.assign(this.pepin, { nom: '🐠 Quelqu\'un' }) : null; AB.texte = ancien ? '' : txt;
      // la fumée des sources chaudes et de la cheminée quand les chaudières marchent
      var fx = O.game.effects, cam = O.game.camera.position; if (!this._v) this._v = new K.V3(); if (fx.puff && POI.fumeurs) { for (i = 0; i < POI.fumeurs.length; i++) { var o = POI.fumeurs[i]; if (hyp(o.x - cam.x, o.z - cam.z) < 80 && alea() < dt * 6) fx.puff(this._v.set(o.x, o.y + .4, o.z), { n: 1, color: 0x15181c, size: 1.1, grow: 2.2, life: 3.6, rise: 3.2, spread: .6, alpha: .6 }); } if (s.feu >= 4 && alea() < dt * 9) { var ch = pb(alea() < .5 ? 182 : 142, 64, 0); fx.puff(this._v.set(ch.x + .5, ch.y, ch.z + .5), { n: 1, color: 0xcfeef4, size: .9, grow: 2, life: 4, rise: 3.4, spread: 1.6, alpha: .4 }); } }
    },

    poissonsVie: function (dt, O, libres) {
      var s = this.s, t = O.t, mur = AB.courbe([[134, 8, 0], [148, 9, 0], [156, 9, 0], [158, 14, 4], [156, 19, -4], [158, 24, 2], [150, 24, 0], [140, 24, -4], [131, 23, -11]]), vu = s.q >= 3 && s.q < 5;
      this.banc.forEach(function (b, i) { b.m.visible = vu; if (!vu) return; var x, y, z, a = b.a + t * 1.6, q; if (!s.fil[b.n] || libres < 5) { q = pb.apply(null, PT.filets[b.n]); var r = s.fil[b.n] ? b.r * 1.8 : b.r * .5; x = q.x + .5 + cos(a) * r; y = q.y + .5 + b.y + (s.fil[b.n] ? 1.5 : 0); z = q.z + .5 + sin(a) * r; } else { var k = ((t * .055 + i / 24) % 1), c = mur(k); q = pb(0, 0, 0); x = BX + U - 1 - c[0] + .5 + cos(a) * .3; y = Q + c[1] + sin(a * 1.3) * .3; z = TZ + c[2] + .5 + sin(a) * .3; } b.m.rotation.y = Math.atan2(-(x - b.m.position.x), -(z - b.m.position.z)); b.m.position.set(x, y, z); });
    },
    // les lumières s'allument : une scène de cinéma dehors, le navire entier se réveille
    allumer: function (O) {
      var s = this.s, m = this, a = pb(236, 40, -50), b = pb(150, 62, -78), c = pb(190, 24, 0), d = pb(150, 34, 0), e = pb(110, 30, 60);
      AB.cine('titanic-lumieres', [
        { duree: 4.5, de: { p: c3(a), l: c3(c), f: 58 }, a: { p: c3(b), l: c3(d), f: 62 }, qui: 'Pépin', texte: 'Écoute... Les vieilles machines se réveillent !', debut: function () { AB.grince(O, .2); O.son('gate', { pitch: .4 }); } },
        { duree: 5, de: { p: c3(b), l: c3(d), f: 62 }, a: { p: c3(e), l: c3(c), f: 56 }, texte: 'Après plus de cent ans dans le noir, le Titanic brille de nouveau.', debut: function () { s.feu = max(s.feu, 4); O.son('victory'); O.game.effects.addShake(.3); FX('colonne', c3(pb(144, 60, 0)), { couleur: 0xffd34d, duree: 3 }); FX('colonne', c3(pb(184, 60, 0)), { couleur: 0xffd34d, duree: 3 }); } }
      ], function () { s.feu = max(s.feu, 4); O.bravo({ title: 'LE TITANIC SE RALLUME !', text: '💡 Toutes les lumières du navire brillent au fond de la mer', sub: 'Retourne voir Pépin', color: '#ffd34d' }, REG.PIECES.chaudieres, 'Les chaudières du Titanic'); });
    },
    // le journal : on apprend qui est le gardien, et il arrive
    lire: function (O) {
      var s = this.s, b = this.bernard, x = BX + 24, z = TZ + 34, y = OC.fond(x, z), m = this, x0 = BX + 168, z0 = TZ + 52, y0 = OC.fond(x0, z0);
      b.x = x0; b.z = z0; b.y = y0; b.yaw = PI / 2;
      AB.cine('titanic-bernard', [
        { duree: 5, de: { p: [x0 - 26, y0 + 6, z0 + 20], l: [x0, y0 + 8, z0], f: 50 }, a: { p: [x0 - 20, y0 + 4, z0 + 16], l: [x0, y0 + 6, z0], f: 46 }, qui: 'Le journal du capitaine', texte: '« Le navire a perdu une cheminée en tombant. Je me demande bien qui l\'a ramassée... »', debut: function () { b.dort = 1; } },
        { duree: 3.6, secousse: .25, de: { p: [x0 - 20, y0 + 5, z0 + 16], l: [x0, y0 + 6, z0], f: 50 }, a: { p: [x0 - 25, y0 + 8, z0 + 17], l: [x0, y0 + 7, z0], f: 54 }, texte: 'La cheminée bouge. Elle a des pattes. Et deux gros yeux !', debut: function () { b.dort = 0; O.son('roar', { pitch: .5 }); }, image: function (k) { b.leve = lisse(k * 1.4); } },
        { duree: 5, de: { p: [x - 6, y + 6, z + 26], l: [x + 24, y + 7, z], f: 56 }, a: { p: [x - 20, y + 5, z + 18], l: [x, y + 7, z], f: 52 }, qui: 'Le journal du capitaine', texte: '« Il s\'appelle Barnabé, c\'est le grand frère de Bernard, l\'ermite du récif. Il garde mon navire. Il croit que chaque visiteur est un voleur... »', debut: function () { b.film = 1; b.x = x + 26; b.z = z; b.yaw = PI / 2; b.leve = 1; }, image: function (k) { b.x = x + 26 - 26 * k; b.y = OC.fond(b.x, b.z); } },
        { duree: 3.4, secousse: .5, de: { p: [x - 23, y + 12, z + 3], l: [x, y + 7, z], f: 60 }, a: { p: [x - 19, y + 9, z + 2], l: [x, y + 7, z], f: 54 }, texte: 'BOUM ! BOUM ! BOUM !', debut: function () { O.son('slam'); O.son('roar', { pitch: .42 }); FX('onde', [x - 5, y + .4, z], { couleur: 0x9fe8ff, rayon: 16, duree: 1.4 }); }, image: function (k) { b.coup = { n: 0, k: -1.1 * abs(sin(k * 9)) }; } }
      ], function () { b.film = 0; b.leve = 1; b.dort = 0; b.coup = null; s.q = max(s.q, 4); m.placeB(pb(214, 0, 30)); O.popup({ title: 'BARNABÉ LE GARDIEN', text: '🔔 Il est en colère, mais il adore les cloches. Sonne les 3 cloches du pont avant !', sub: 'Sors par la passerelle (en haut du navire) · évite les cercles rouges · pas besoin de te battre', color: '#ff9a5a', legendary: true }); O.sync(); O.sauver(); });
    },
    placeB: function (q) { var b = this.bernard; b.x = q.x; b.z = q.z; b.y = OC.fond(q.x, q.z); },
    bernardVie: function (dt, O, film) {
      var b = this.bernard, s = this.s, t = O.t, p = O.game.player.pos, marche = !!b.film, i, m = this, CE = this.cercles, sol = b.monte ? 0 : 0;
      if (s.q < 4 && !film) { b.dort = 1; b.leve = 0; } else if (!film) { b.dort = 0; b.leve = 1; }
      if (s.q === 4 && !film) {   // il longe la proue du côté du joueur et frappe là où un cercle rouge s'allume
        var cx = max(BX - 6, min(BX + 60, p.x)), cz = TZ + (p.z > TZ ? 1 : -1) * 27, dx = cx - b.x, dz = cz - b.z; if (abs(dz) > 20) { cx = BX - 22; dx = cx - b.x; if (abs(dx) > 6) dz = 0; } var l = hyp(dx, dz); if (l > 3) { var vt = min(9, l * 1.2); b.x += dx / l * vt * dt; b.z += dz / l * vt * dt; marche = true; } b.y += (max(OC.fond(b.x, b.z), Q + 14) - b.y) * min(1, dt * 1.5);
        b.yaw += Math.atan2(sin(Math.atan2(-(p.x - b.x), -(p.z - b.z)) - b.yaw), cos(Math.atan2(-(p.x - b.x), -(p.z - b.z)) - b.yaw)) * min(1, dt * 2);
        b.cd -= dt; if (b.cd < 0 && !b.att && hyp(p.x - b.x, p.z - b.z) < 46 && p.y > Q + 27) { var pr = pb(222, 30, 0); b.att = { t: 0, x: p.x + (alea() - .5) * 3, y: max(Q + 30, O.sol(p.x, p.z, p.y + 2, p.y - 8) || pr.y), z: p.z + (alea() - .5) * 3 }; b.cd = REG.BERNARD.pause[0] + alea() * (REG.BERNARD.pause[1] - REG.BERNARD.pause[0]); O.son('villager', { pitch: .35 }); }
      } else if (s.q >= 5 && !film && !b.film) { var by = OC.fond(b.x, b.z); b.y += (by - b.y) * min(1, dt * 2); if (s.q >= 6) { var ya = Math.atan2(-(p.x - b.x), -(p.z - b.z)); if (hyp(p.x - b.x, p.z - b.z) < 50) b.yaw += Math.atan2(sin(ya - b.yaw), cos(ya - b.yaw)) * min(1, dt * 1.2); } if (s.q === 7) marche = true; }
      var A = b.att, ce = CE[0]; ce.visible = !!A; if (A) { A.t += dt; ce.position.set(A.x, A.y + .1, A.z); var k = min(1, A.t / 1.15); ce.scale.set(.3 + .7 * k, 1, .3 + .7 * k); ce.material.opacity = .25 + .3 * k; b.coup = { n: 0, k: A.t < 1.05 ? 1.1 * lisse(A.t) : -1.2 }; if (A.t > 1.15) { O.son('slam'); O.game.effects.addShake(.45); O.eclat(A.x, A.y + .5, A.z, [0xd8f4ff, 0x8a5c32, 0xffffff], 40); if (hyp(p.x - A.x, p.z - A.z) < REG.BERNARD.rayon && abs(p.y - A.y) < 4) O.blesser(REG.BERNARD.frappe, A.x, A.y, A.z); b.att = null; O.game.later(.35, function () { b.coup = null; }); } } void i; void sol; void m;
      animerBernard(b, t, marche, s.q >= 5 ? 1 : 0, b.dort || (s.ami && sin(t * .8) > .985));
      b.m.position.set(b.x, b.y - (1 - (b.leve == null ? 1 : b.leve)) * 4.4, b.z); b.m.rotation.y = b.yaw; b.m.pattes.forEach(function (q) { q.visible = !b.dort; }); b.m.pinces.forEach(function (q) { q.visible = !b.dort; });
    },
    // la berceuse : 4 notes à refaire dans le même ordre, 3 tours
    berceuse: function (O) {
      var m = this, s = this.s; if (this.panneau) return; var suite = [], tour = 0, i = 0, bloque = true;
      var el = this.ouvrir('🎻 LA BERCEUSE DE BARNABÉ', 'Écoute, puis rejoue les notes dans le même ordre'), z = document.createElement('div'); z.className = 'ab-n'; var B = ['#ff7a6a', '#ffd34d', '#5fe0a8', '#6fb8ff'].map(function (c, n) { var b = document.createElement('button'); b.style.background = c; b.textContent = '♪'; b.addEventListener('click', function () { if (!bloque) jouer(n); }); z.append(b); return b; }); el.append(z);
      function son(n, d) { AB.note(O, NOTES[n], NOTES[n] * .998, d || .7, .16, 'triangle', 4000); B[n].classList.add('on'); setTimeout(function () { B[n].classList.remove('on'); }, 330); }
      function montrer() { bloque = true; i = 0; if (suite.length < 3 + tour) while (suite.length < 3 + tour) suite.push(bas(alea() * 4)); suite.forEach(function (n, k) { setTimeout(function () { if (m.panneau === el) { son(n); if (k === suite.length - 1) setTimeout(function () { bloque = false; }, 380); } }, 700 + k * 560); }); }
      function jouer(n) { son(n); if (n !== suite[i]) { bloque = true; O.son('hit'); setTimeout(function () { if (m.panneau === el) montrer(); }, 700); return; } if (++i === suite.length) { tour++; if (tour >= 3) { bloque = true; setTimeout(function () { if (m.panneau !== el) return; m.fermer(O); m.amis(O); }, 600); } else { bloque = true; setTimeout(montrer, 500); } } }
      montrer(); void s;
    },
    // le code du coffre : 4 roues
    code: function (O) {
      if (this.panneau) return; var m = this, V = [0, 0, 0, 0], el = this.ouvrir('🔐 LE COFFRE DU CAPITAINE', 'Danses · sardines · plongeons · minutes de vélo'), z = document.createElement('div'); z.className = 'ab-c'; var L = this.s.let, tx = document.createElement('div'); tx.className = 'ab-l'; ['bal', 'cuisine', 'piscine', 'gym'].forEach(function (k) { if (!L[k]) return; var l = LETTRES.filter(function (q) { return q.id === k; })[0], d = document.createElement('p'); d.textContent = l.t; tx.append(d); });
      V.forEach(function (_, i) { var c = document.createElement('div'), a = document.createElement('button'), b = document.createElement('b'), d = document.createElement('button'); a.textContent = '▲'; d.textContent = '▼'; b.textContent = '0'; var maj = function (q) { V[i] = (V[i] + q + 10) % 10; b.textContent = V[i]; O.son('pickup', { vol: .3, pitch: 1.6 }); if (V.join() === CODE.join()) { m.s.coffre = 1; setTimeout(function () { m.fermer(O); O.sync(); O.eclat(m.coffreM.position.x, m.coffreM.position.y + 1, m.coffreM.position.z, [0xffd34d, 0xffffff, 0x7fe0ff], 60); O.donner('scaphandre'); O.bravo({ title: 'LE COFFRE EST OUVERT !', text: '🤿 Tu gagnes le SCAPHANDRE DU CAPITAINE : +240 secondes d\'air, et le grand fond ne t\'essouffle plus', sub: 'Et une lettre... pour Barnabé. Va la lui montrer', color: '#ffd34d' }, REG.PIECES.coffre, 'Le coffre du capitaine'); }, 350); } }; a.addEventListener('click', function () { maj(1); }); d.addEventListener('click', function () { maj(-1); }); c.append(a, b, d); z.append(c); }); el.append(z, tx);
    },
    ouvrir: function (titre, sous) { var el = document.createElement('div'), m = this, O = this.O; el.id = 'ab-jeu'; el.innerHTML = '<h2></h2><small></small>'; el.querySelector('h2').textContent = titre; el.querySelector('small').textContent = sous; var x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.addEventListener('click', function () { m.fermer(O); }); el.append(x); document.body.append(el); this.panneau = AB.panneau = el; AB.libre(true); return el; },
    fermer: function () { if (this.panneau) this.panneau.remove(); this.panneau = AB.panneau = null; AB.libre(false); },
    amis: function (O) {
      var s = this.s, b = this.bernard, x = BX + 26, z = TZ + 40, y = OC.fond(x, z), m = this; if (s.q > 5) return;
      AB.cine('titanic-amis', [
        { duree: 4.6, de: { p: [x - 22, y + 11, z + 20], l: [x, y + 6, z], f: 54 }, a: { p: [x - 18, y + 8, z + 17], l: [x, y + 6.5, z], f: 48 }, texte: 'La musique traverse la coque. Barnabé ne frappe plus. Il écoute.', debut: function () { b.film = 1; b.x = x; b.z = z; b.y = y; b.yaw = PI * .75; s.vu.doux = 1; [0, 2, 3, 2, 0, 1].forEach(function (n, i) { setTimeout(function () { AB.note(O, NOTES[n], NOTES[n], 1, .12, 'triangle', 3000); }, 300 + i * 620); }); } },
        { duree: 5, de: { p: [x - 15, y + 8, z + 14], l: [x, y + 6.5, z], f: 50 }, a: { p: [x - 13, y + 7, z + 13], l: [x, y + 7, z], f: 48 }, qui: 'Barnabé', texte: 'Cette berceuse... Le capitaine me la jouait. Tu n\'es pas un voleur, toi. Pardon pour les BOUM.' },
        { duree: 4.4, de: { p: [x - 26, y + 14, z + 20], l: [x + 10, y + 12, z - 16], f: 60 }, a: { p: [x - 34, y + 20, z + 24], l: [x + 20, y + 16, z - 20], f: 66 }, qui: 'Barnabé', texte: 'C\'est moi qui souffle la bulle d\'air, toutes les nuits. Un navire, ça doit rester prêt pour ses invités.' }
      ], function () { b.film = 0; s.ami = 1; s.q = max(s.q, 6); O.medaille('titanic-bernard', 'L\'ami du gardien', '🦀', 'Apaiser Barnabé, le gardien du Titanic'); O.bravo({ title: 'BARNABÉ EST TON AMI !', text: '🦀 Le gardien du Titanic te laisse ouvrir le coffre du capitaine', sub: 'Dans le bureau, à côté de la passerelle · les lettres donnent le code', color: '#ff9a5a' }, REG.PIECES.bernard, 'L\'amitié de Barnabé'); void m; });
    },
    attaque: function (O) {
      var s = this.s, b = this.bernard, q = pb(222, 32, 0), m = this;
      AB.cine('titanic-pilleurs', [
        { duree: 4.6, de: { p: [b.x - 17, b.y + 8, b.z + 15], l: [b.x, b.y + 7, b.z], f: 50 }, a: { p: [b.x - 15, b.y + 7, b.z + 13], l: [b.x, b.y + 7, b.z], f: 48 }, qui: 'Barnabé', texte: '« Merci, vieil ami, garde mon trésor pour quelqu\'un de gentil. » Il a pensé à moi... Oh ! Tu entends ces petites pattes ?' },
        { duree: 4.2, secousse: .15, de: { p: [q.x - 24, q.y + 14, q.z + 18], l: [q.x, q.y, q.z], f: 62 }, a: { p: [q.x - 14, q.y + 7, q.z + 12], l: [q.x, q.y, q.z], f: 54 }, texte: 'Les pilleurs d\'épaves ! Des crabes-boulons montent sur le pont avant !', debut: function () { O.son('wave', { pitch: .6 }); } }
      ], function () { s.q = max(s.q, 7); O.popup({ title: 'TOUS SUR LE PONT !', text: '⚔️ Défends le Titanic avec Barnabé : 3 vagues de crabes-boulons', color: '#ff9a5a', legendary: true }); O.sync(); O.sauver(); void m; });
    },
    pillage: function (dt, O) {
      var s = this.s, L = this.pilleurs || (this.pilleurs = []), b = this.bernard, p = O.game.player.pos, q = pb(222, 30, 0), vif = L.filter(function (e) { return !e.dead; }), m = this; if (!OC.betes) return;
      var pr = hyp(p.x - q.x, p.z - q.z) < 45 && p.y > 24;
      b.x += (q.x + 4 - b.x) * min(1, dt); b.z += (q.z + 25 - b.z) * min(1, dt); b.y += (Q + 13 - b.y) * min(1, dt); b.yaw = 0;
      if (!vif.length && pr && s.vague < 3) { if (this.lancee) { this.lancee = 0; s.vague++; O.sauver(); if (s.vague >= 3) { this.finir(O); return; } this.attV = 2.5; O.toast('🌊 Vague ' + s.vague + ' repoussée !', '#5fe0ff', true); } if ((this.attV = (this.attV || 0) - dt) < 0) { this.lancee = 1; for (var i = 0; i < 4 + s.vague * 2; i++) { var a = i * 2.4; L.push(OC.betes.creer(O, i % 4 === 3 ? 'gonfleur' : 'crabe', q.x - 3 + cos(a) * (3 + i * .5), q.y + .2 + (i % 4 === 3 ? 3 : 0), q.z + sin(a) * 4, { pont: q.y })); } } }
      // Barnabé aide : de temps en temps, il en attrape un
      if (vif.length && (b.aide = (b.aide || 3) - dt) < 0) { b.aide = 3.2; var e = vif[bas(alea() * vif.length)]; b.coup = { n: 0, k: -1.2 }; O.game.later(.4, function () { b.coup = null; }); O.eclat(e.pos.x, e.pos.y + 1, e.pos.z, [0xff9a5a, 0xffffff], 30); O.son('slam', { vol: .5 }); e.damage(45); } void m;
    },
    finir: function (O) {
      var s = this.s, b = this.bernard, q = pb(214, 30, 0);
      AB.cine('titanic-fin', [
        { duree: 4.6, de: { p: [q.x - 18, q.y + 9, q.z + 14], l: [q.x, q.y + 4, q.z + 8], f: 58 }, a: { p: [q.x - 13, q.y + 7, q.z + 12], l: [q.x, q.y + 5, q.z + 10], f: 48 }, qui: 'Barnabé', texte: 'Plus personne ne volera mon navire ! Tiens, prends ta part du trésor. Moi, je garde la cheminée.' },
        { duree: 5, de: { p: [q.x - 40, q.y + 24, q.z + 44], l: [q.x + 30, q.y + 6, q.z], f: 60 }, a: { p: [q.x - 66, q.y + 40, q.z + 66], l: [q.x + 44, q.y + 2, q.z], f: 66 }, texte: 'Et au fond de la mer, le grand navire continue de briller.' }
      ], function () { s.q = max(s.q, 8); s.cale = 1; b.place = 0; O.medaille('titanic-gardien', 'Gardien du Titanic', '🚢', 'Finir toutes les missions du Titanic'); O.bravo({ title: 'GARDIEN DU TITANIC !', text: '🚢 Tu as percé le secret du grand navire et sauvé son trésor', sub: 'Barnabé et Pépin t\'attendent quand tu veux', color: '#ffd34d' }, REG.PIECES.cale, 'Le trésor de Barnabé'); });
    }
  });
  T.module = M;
})();
