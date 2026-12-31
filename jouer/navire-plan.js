/* MEGA CHOOPS - Le Goéland, le grand navire militaire (décembre 2026) : LE PLAN (navire-plan.js)
   Un navire de 180 m que l'on visite (4 niveaux, une vingtaine de salles) et que l'on pilote.
   Principe : le navire n'est PAS fait de blocs du monde. C'est un plan en cases (une grille) qui voyage avec lui.
   À l'ancre, la grille dit au jeu où sont les murs et les sols (voir navire.js) ; en mer, elle est éteinte et le modèle bouge librement.
   Rien n'est donc écrit dans le monde ni dans la sauvegarde des blocs.
   Repère du navire : u = travers (+ = tribord, à droite quand on regarde l'avant), w = longueur (l'avant vers -w), y = hauteur du monde.
   Fichiers : navire-plan.js (cases), navire-modele.js (images), navire.js (vie, pilotage), navire-missions.js (histoire). */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var floor = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, pow = Math.pow;
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mel(a, b, t) { return a + (b - a) * t; }
  function courbe(P) { return function (t) { for (var i = 1; i < P.length; i++) if (t <= P[i][0]) { var a = P[i - 1], b = P[i], k = borne((t - a[0]) / (b[0] - a[0]), 0, 1); return mel(a[1], b[1], k * k * (3 - 2 * k) * .5 + k * .5); } return P[P.length - 1][1]; }; }

  // ---------- la place du navire : un peu plus au large que l'ancien porte-avions, sur un fond plat ----------
  var LIEU = OC.lieuDe('porteavions'); if (LIEU) { if (LIEU.x === -241 && LIEU.z === 344) { LIEU.x = -262; LIEU.z = 382; } LIEU.nom = 'Le Goéland'; LIEU.plat = 108; if (OC.bateaux && OC.bateaux.REG) { OC.bateaux.REG.PA.x = LIEU.x; OC.bateaux.REG.PA.z = LIEU.z; } }

  // ---------- les hauteurs (les pieds du joueur) ----------
  var Y = { A: 14, B: 19, H: 24, PLAGE: 27, PONT: 31, I1: 31, I2: 35, I3: 39 };
  // ---------- la grille ----------
  var U0 = -27, U1 = 27, W0 = -96, W1 = 94, Y0 = 11, Y1 = 46, NU = U1 - U0 + 1, NW = W1 - W0 + 1, NY = Y1 - Y0 + 1;
  var G = new Uint8Array(NU * NW * NY).fill(255);   // 255 = pas le navire (le monde), 0 = air, sinon un bloc solide incassable
  var F = new Uint8Array(NU * NW * NY);             // 1 = solide mais dessiné autrement (meuble, escalier) ; 2 = verre
  var R = new Uint8Array(NU * NW * NY);             // numéro de la salle
  var DUR = 28;                                     // le marbre du jeu : solide, incassable
  function idx(u, y, w) { return u < U0 || u > U1 || w < W0 || w > W1 || y < Y0 || y > Y1 ? -1 : ((y - Y0) * NW + (w - W0)) * NU + (u - U0); }
  function met(u, y, w, id, f) { var i = idx(u, y, w); if (i < 0) return; G[i] = id; F[i] = f || 0; }
  function boite(u0, y0, w0, u1, y1, w1, id, f, r) { for (var y = y0; y <= y1; y++) for (var w = w0; w <= w1; w++) for (var u = u0; u <= u1; u++) { var i = idx(u, y, w); if (i < 0) continue; G[i] = id; F[i] = f || 0; if (r != null) R[i] = r; } }

  // ---------- la forme de la coque ----------
  var largeur = courbe([[0, .25], [.06, 3.4], [.16, 8], [.3, 12.6], [.42, 14.6], [.9, 14.6], [1, 13]]);
  function etrave(y) { return -92 + max(0, 28 - y) * .82; }                    // l'étrave est inclinée : elle recule vers le bas
  function demi(w, y) {                                                          // demi-largeur de la coque
    var z0 = etrave(y), t = (w - z0) / (88 - z0); if (t < 0 || t > 1) return 0;
    var s = borne((y - 11.2) / 5.4, 0, 1), rond = pow(1 - pow(1 - s, 2.6), .7), ev = mel(.62, 1, pow(borne((y - 11) / 16, 0, 1), .8)), k = borne(t / .42, 0, 1);
    return largeur(t) * rond * mel(ev, 1, k * k);
  }
  function pontDemi(w) { return w < -38 ? 0 : w < -30 ? mel(15, 19, (w + 38) / 8) : w > 80 ? mel(19, 17, (w - 80) / 8) : 19; }   // demi-largeur du pont d'envol

  // ---------- les salles : [id, nom, u0, u1, w0, w1, pied, hauteur, couleur des murs, couleur du sol, lampes [couleur, force]] ----------
  var SALLES = [null], PAR = {};
  function salle(id, nom, u0, u1, w0, w1, y, h, mur, sol, lum, force) {
    var s = { n: SALLES.length, id: id, nom: nom, u0: u0, u1: u1, w0: w0, w1: w1, y: y, h: h, mur: mur, sol: sol, lum: lum || 0xfff2dc, force: force || 1, lampes: [] };
    SALLES.push(s); PAR[id] = s; boite(u0, y, w0, u1, y + h - 1, w1, 0, 0, s.n); return s;
  }
  function lampes(s, pu, pw) { var nu = max(1, Math.round((s.u1 - s.u0 + 1) / pu)), nw = max(1, Math.round((s.w1 - s.w0 + 1) / pw)); for (var i = 0; i < nu; i++) for (var j = 0; j < nw; j++) s.lampes.push([mel(s.u0, s.u1 + 1, (i + .5) / nu), s.y + s.h - .25, mel(s.w0, s.w1 + 1, (j + .5) / nw)]); }
  function porte(u0, u1, w0, w1, y, h, r) { boite(u0, y, w0, u1, y + (h || 2), w1, 0, 0, PAR[r].n); }

  var u, w, y, i;
  // 1. tout est plein, puis on creuse
  for (y = 13; y <= 29; y++) for (w = -92; w <= 87; w++) { if (w < -38 && y > 26) continue; var hw = demi(w + .5, y + .5); for (u = -16; u < 16; u++) if (abs(u + .5) <= hw) met(u, y, w, DUR); }
  for (w = -38; w <= 87; w++) for (u = -19; u < 19; u++) if (abs(u + .5) <= pontDemi(w + .5)) met(u, 30, w, DUR);
  // le bastingage de la plage avant
  for (w = -91; w < -38; w++) { var h1 = demi(w + .5, 27); for (u = -16; u < 16; u++) { var a = abs(u + .5); if (a <= h1 && (a > h1 - 1.2 || w < -88)) met(u, 27, w, DUR, 1); } }

  // 2. LE PONT INFÉRIEUR (les pieds à 14)
  var GR = 0x9aa5ae, BL = 0xb9c4cb, VE = 0x8fa89a, SA = 0xc9bfa6;
  lampes(salle('machines', 'SALLE DES MACHINES', -11, 10, 17, 60, Y.A, 4, 0x93a09a, 0x59626a, 0xffe2b0, 1.05), 7.5, 9);
  lampes(salle('coeur', 'LE CŒUR DU NAVIRE', -10, 9, -6, 6, Y.A, 4, 0x7f93a6, 0x47525e, 0xbfe8ff, .8), 10, 7);
  lampes(salle('escA', 'ESCALIER', -10, 9, 8, 15, Y.A, 4, BL, 0x6c767e), 8, 8);
  lampes(salle('soute', 'SOUTE AUX TORPILLES', -10, 9, -34, -8, Y.A, 4, 0xa39c86, 0x5e6266, 0xffe8c0, .95), 8, 9);
  lampes(salle('labo', 'LABORATOIRE SECRET', -5, 4, -58, -40, Y.A, 4, 0x8a86b0, 0x3d3a58, 0xb99cff, 1.05), 9, 6);
  porte(-1, 1, 16, 16, Y.A, 2, 'machines'); porte(-1, 1, 7, 7, Y.A, 2, 'coeur'); porte(-1, 1, -7, -7, Y.A, 2, 'coeur');

  // 3. LE PONT DE VIE (les pieds à 19)
  lampes(salle('couloir', 'COURSIVE PRINCIPALE', -1, 0, -58, 58, Y.B, 4, BL, 0x7d3f3a), 2, 7);
  function P(id, nom, w0, w1, mur, sol, lum, f) { lampes(salle(id, nom, -12, -3, w0, w1, Y.B, 4, mur, sol, lum, f), 9, 6); }
  function T(id, nom, w0, w1, mur, sol, lum, f) { lampes(salle(id, nom, 2, 11, w0, w1, Y.B, 4, mur, sol, lum, f), 9, 6); }
  lampes(salle('reserve', 'RÉSERVE', -7, -3, -58, -46, Y.B, 4, 0xa89c84, 0x6b6458, 0xffdca8, .8), 6, 7);
  P('dortoir', 'DORTOIR', -44, -30, 0xaebccb, 0x5d6b7c, 0xffe6bf, .85); P('cantine', 'CANTINE', -28, -13, 0xd8cdb2, 0x8c6b52, 0xfff0d0, 1.1); P('cuisine', 'CUISINE', -11, -1, 0xd9e0e2, 0x9aa4a8, 0xffffff, 1.15);
  P('infirmerie', 'INFIRMERIE', 1, 12, 0xdfece8, 0xa9c4bc, 0xf4ffff, 1.2); P('sport', 'SALLE DE SPORT', 14, 28, 0xb8a894, 0x3f5a78, 0xfff0d8, 1); P('atelier', 'ATELIER', 30, 44, 0xb0a58c, 0x5b5f62, 0xffe6b8, 1); P('buanderie', 'BUANDERIE', 46, 57, 0xc4d6e2, 0x7f98aa, 0xf4fbff, 1.05);
  lampes(salle('prison', 'PRISON', 2, 6, -58, -46, Y.B, 4, 0x8c9196, 0x55595e, 0xffe0b0, .7), 6, 7);
  T('armurerie', 'ARMURERIE', -44, -31, 0x8f9a86, 0x4a5046, 0xffedcc, 1); T('tir', 'STAND DE TIR', -29, 5, 0x8a8f98, 0x4d5158, 0xfff4e0, 1); T('escB', 'ESCALIER', 7, 16, BL, 0x6c767e); T('briefing', 'SALLE DE BRIEFING', 18, 31, 0x9fb0c4, 0x34507a, 0xf2f6ff, .9); T('cabine', 'CABINE DU COMMANDANT', 33, 44, 0xa8764c, 0x7a2f34, 0xffd9a0, 1); T('douches', 'DOUCHES', 46, 57, 0xc9e2e6, 0x8fb4bc, 0xffffff, 1.1);
  // la coursive fait 4 cases de large au milieu, les portes sont dans les deux cloisons
  boite(-1, Y.B, -58, 0, Y.B + 3, 58, 0, 0, PAR.couloir.n);
  function pP(id, w) { porte(-2, -2, w, w + 1, Y.B, 2, id); } function pT(id, w) { porte(1, 1, w, w + 1, Y.B, 2, id); }
  pP('reserve', -52); pP('dortoir', -38); pP('cantine', -22); pP('cuisine', -6); pP('infirmerie', 6); pP('sport', 20); pP('atelier', 36); pP('buanderie', 51); porte(-9, -6, -12, -12, Y.B, 2, 'cantine');
  pT('prison', -52); pT('armurerie', -38); pT('tir', -1); pT('escB', 8); pT('escB', 14); pT('briefing', 24); pT('cabine', 38); pT('douches', 51);

  // 4. LE HANGAR (les pieds à 24) et les locaux à l'avant du hangar
  lampes(salle('hangar', 'HANGAR', -13, 12, -12, 78, Y.H, 6, 0xaab3ba, 0x565d64, 0xfff6e6, 1.15), 9, 10);
  lampes(salle('sas', 'VESTIAIRE DE COMBAT', -10, 9, -36, -14, Y.H, 4, 0x9aa88e, 0x545a4e, 0xfff0d0, 1), 8, 8);
  porte(-2, 1, -13, -13, Y.H, 2, 'sas');
  // la grande porte du hangar (bâbord), le ponton, la porte vers la plage avant
  for (w = 34; w <= 41; w++) for (u = -16; u <= -14; u++) for (y = Y.H; y <= Y.H + 3; y++) { i = idx(u, y, w); if (G[i] !== 255) { G[i] = 0; R[i] = PAR.hangar.n; } }
  // du vestiaire à la plage avant : 3 marches
  boite(-2, 27, -40, 1, 29, -37, 0, 0, PAR.sas.n); for (i = 1; i <= 3; i++) { boite(-2, Y.H, -33 - i, 1, 23 + i, -33 - i, DUR, 1); boite(-2, 24 + i, -33 - i, 1, 29, -33 - i, 0, 0, PAR.sas.n); }

  // 5. L'ÎLOT : le château du navire, sur tribord
  boite(9, 31, -15, 17, 42, 21, DUR); boite(8, 38, -17, 18, 42, 9, DUR);
  lampes(salle('ilot', 'POSTE DE GARDE', 10, 16, -13, 19, Y.I1, 3, 0xa9b6c0, 0x4c5a68, 0xfff0d8, 1), 7, 8);
  lampes(salle('radar', "L'OREILLE DU NAVIRE", 10, 16, -13, 19, Y.I2, 3, 0x3f5568, 0x26323e, 0x7fd8ff, .8), 7, 8);
  lampes(salle('passerelle', 'PASSERELLE', 9, 17, -16, 8, Y.I3, 3, 0x8fa0ae, 0x33414e, 0xeaf6ff, 1), 7, 8);
  porte(9, 9, 6, 7, Y.I1, 2, 'ilot'); porte(9, 9, -8, -7, Y.I1, 2, 'ilot');
  // les vitres de la passerelle : on voit la mer
  for (w = -15; w <= 7; w++) { met(8, 40, w, DUR, 2); met(18, 40, w, DUR, 2); } for (u = 9; u <= 17; u++) { met(u, 40, -17, DUR, 2); met(u, 41, -17, DUR, 2); }
  for (w = -15; w <= 7; w++) { met(8, 41, w, DUR, 2); met(18, 41, w, DUR, 2); }

  // 6. LES ESCALIERS : marches de 1 case (le joueur les monte tout seul). [u0, u1, w de départ, pied, nombre, sens]
  var ESCALIERS = [];
  function escalier(ua, ub, wd, pied, n, r, trou) {   // on monte vers l'avant (-w)
    for (var k = 1; k <= n; k++) { boite(ua, pied, wd - k, ub, pied + k - 1, wd - k, DUR, 1); if (k < n) boite(ua, pied + k, wd - k, ub, pied + k + 2, wd - k, 0, 0, PAR[r].n); }
    for (k = max(1, n - 3 - (trou || 0)); k < n; k++) boite(ua, pied + n - 1, wd - k, ub, pied + n - 1, wd - k, 0, 0, PAR[r].n);
    ESCALIERS.push({ u0: ua, u1: ub + 1, w: wd, y: pied, n: n });
  }
  escalier(3, 5, 14, Y.A, 5, 'escA'); escalier(8, 10, 14, Y.B, 5, 'escB'); escalier(10, 12, 9, Y.H, 7, 'hangar'); escalier(14, 16, 16, Y.I1, 4, 'ilot'); escalier(10, 12, 7, Y.I2, 4, 'radar');
  // les garde-corps autour des trous
  function garde(ua, ub, wa, wb, pied) { var L = []; for (var q = wa; q <= wb; q++) { [ua, ub].forEach(function (k) { var i = idx(k, pied, q); if (i >= 0 && G[i] === 0) { G[i] = DUR; F[i] = 1; } }); } L = [ua, ub, wa, wb, pied]; GARDES.push(L); }
  var GARDES = [];
  garde(2, 6, 10, 13, Y.B); garde(7, 11, 10, 13, Y.H); boite(7, Y.H, 13, 11, Y.H, 13, 0); boite(7, Y.H, 14, 11, Y.H, 14, DUR, 1);
  boite(2, Y.B, 14, 6, Y.B, 14, DUR, 1);
  boite(13, Y.I1, 2, 13, Y.I1, 6, DUR, 1); boite(10, Y.I1, 7, 13, Y.I1, 7, DUR, 1);
  boite(13, Y.I2, 13, 13, Y.I2, 15, DUR, 1); boite(13, Y.I2, 16, 16, Y.I2, 16, DUR, 1);
  boite(13, Y.I3, 4, 13, Y.I3, 6, DUR, 1); boite(10, Y.I3, 7, 13, Y.I3, 7, DUR, 1);
  // le puits secret : de la réserve au laboratoire (la trappe est ouverte par navire-missions.js)
  escalier(-5, -4, -48, Y.A, 5, 'labo');
  for (w = -52; w <= -49; w++) boite(-5, Y.B - 1, w, -4, Y.B - 1, w, DUR);          // trappe fermée au départ
  for (y = Y.B; y <= Y.B + 3; y++) for (w = -58; w <= -46; w++) for (u = -7; u <= -3; u++) { i = idx(u, y, w); if (G[i] === 0) R[i] = PAR.reserve.n; }
  var TRAPPE = [-5, Y.B - 1, -52, -4, Y.B - 1, -49];

  // 7. LE PONTON (à l'ancre seulement) : bois, à fleur d'eau, puis deux marches jusqu'au hangar
  var PONTON = [];
  function pt(u0, y0, w0, u1, y1, w1) { boite(u0, y0, w0, u1, y1, w1, DUR, 1); PONTON.push([u0, y0, w0, u1, y1, w1]); }
  pt(-23, 21, 28, -17, 21, 47); pt(-17, 22, 34, -17, 22, 41); pt(-16, 23, 34, -15, 23, 41);
  pt(-20, 20, 48, -18, 20, 48); pt(-20, 19, 49, -18, 19, 49); pt(-20, 18, 50, -18, 18, 50);

  // la coque se resserre vers l'avant : là où une salle dépasserait, la paroi suit la coque
  for (y = 13; y <= 28; y++) for (w = -92; w <= 87; w++) for (u = -16; u < 16; u++) { i = idx(u, y, w); if (G[i] !== 0) continue; var ID = SALLES[R[i]].id; if ((ID === 'hangar' && u < -12) || (ID === 'sas' && y >= 27)) continue; if (abs(u + .5) > demi(w + .5, y + .5) - 1.05) { G[i] = DUR; F[i] = 0; } }

  for (w = -60; w <= 78; w++) for (u = -12; u < 12; u++) if (lire(u, 14, w) !== 255 && lire(u, 13, w) === 255) met(u, 13, w, DUR);   // le fond est toujours fermé

  function lire(u, y, w) { var i = idx(u, y, w); return i < 0 ? 255 : G[i]; }
  function salleEn(u, y, w) { var i = idx(floor(u), floor(y), floor(w)); return i < 0 || G[i] === 255 ? null : SALLES[R[i]]; }
  // un meuble : une boîte solide, dessinée par navire-modele.js
  function meuble(u0, y0, w0, u1, y1, w1) { for (var y = y0; y <= y1; y++) for (var w = w0; w <= w1; w++) for (var u = u0; u <= u1; u++) { var i = idx(u, y, w); if (i >= 0 && G[i] === 0) { G[i] = DUR; F[i] = 1; } } }

  OC.navirePlan = { Y: Y, G: G, F: F, R: R, U0: U0, U1: U1, W0: W0, W1: W1, Y0: Y0, Y1: Y1, NU: NU, NW: NW, NY: NY, DUR: DUR, idx: idx, met: met, boite: boite, lire: lire, meuble: meuble, SALLES: SALLES, PAR: PAR, salleEn: salleEn, demi: demi, etrave: etrave, pontDemi: pontDemi, ESCALIERS: ESCALIERS, GARDES: GARDES, TRAPPE: TRAPPE, PONTON: PONTON, courbe: courbe, mel: mel, borne: borne };
})();
