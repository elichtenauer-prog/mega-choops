/* MEGA CHOOPS - Grand Océan : ATLANTIS, LES ARMES SOUS-MARINES, LE PROPULSEUR ET KRAKOSS (décembre 2026)
   Fichier de contenu branché sur jouer/ocean.js (window.MCOcean). Ne modifie aucun autre fichier.
   - ATLANTIS (60, 640), au fond de la mer : un grand dôme de verre (place, fontaine, statue dorée, palais de la Reine Coralia)
     et 4 petits dômes (atelier du Professeur Bulle, marché, armurerie, jardin d'algues) reliés par des tunnels de verre.
     Le verre : des blocs invisibles mais solides (FURN) + un seul maillage transparent. L'intérieur est au sec.
   - 5 missions enchaînées (générateurs, engrenages, méduses, Krakoss, le collier), la Bouteille d'Air et le Propulseur.
   - 3 vraies armes ajoutées au jeu : Lance-Harpon, Canon à Bulles, Trident d'Atlantis.
   - KRAKOSS : ses tentacules attaquent les bateaux au large (z > 450), puis le boss dans son antre (-130, 735).
   Tout se règle dans REG ci-dessous. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, rond = Math.round, bas = Math.floor, abs = Math.abs, min = Math.min, max = Math.max, alea = Math.random;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    X: 64, Z: 640,                 // le centre d'Atlantis (milieu du grand dôme). Le sol est à y = 3. (64 : la cité tient dans moins de morceaux de terrain)
    AX: -112, AZ: 720,             // le centre de l'antre de Krakoss. Le sol est à y = 2. (déplacé de (-130, 735) : le cratère tient dans 9 morceaux)
    PRIX: { bouteille: 300, propulseur: 600, harponAtl: 250, canonBulles: 400 },
    PIECES: { generateurs: 150, engrenages: 200, meduses: 200, krakoss: 700, collier: 300, propulseurDeja: 300, tentacules: 20 },
    MEDUSES: 8,                    // méduses à chasser pour la mission du Capitaine
    BONUS_EAU: 1.25,               // sous l'eau, les 3 armes d'Atlantis font 25 % de dégâts en plus
    BULLE: { duree: 3.2, degats: 30, monte: 2.4 },   // Canon à Bulles : temps dans la bulle, dégâts quand elle éclate
    KRAKOSS: { hp: 12000, perle: 2, corps: 0.25, frappe: 12, encre: 9, poulpe: 6, soinSiPerdu: 0.12, arene: 38 },   // perle : dégâts x2 sur la perle ; corps : x0,25 ailleurs
    MER: { zMin: 450, premiere: [18, 30], pause: [55, 95], fondMax: 10, degats: 10, pvTentacule: 45, tentacules: 4 }
  };
  var X = REG.X, Z = REG.Z, AX = REG.AX, AZ = REG.AZ, SOL = 3;
  var EX = X + 46, MX = X - 46, RX = X - 80, JZ = Z + 46;       // atelier (est), marché (ouest), armurerie (tout à l'ouest), jardin (sud)
  var CENTRAL = [[22, 3, 9], [18, 10, 13], [13, 14, 16], [8, 17, 18]], PETIT = [[10, 3, 7], [6, 8, 10]];
  var ENT = [0.72, -0.70];        // direction de l'entrée de l'antre (vers Atlantis)

  OC.lieu({ id: 'atlantis', x: X, z: Z, fond: SOL, plat: 96 });
  OC.lieu({ id: 'antre', x: AX, z: AZ, fond: 2, plat: 42 });

  // ---------- les armes d'Atlantis : de vraies armes du jeu (table K.armes), ajoutées au démarrage ----------
  var ARMES = {
    harponAtl: { name: 'Lance-Harpon', icon: '🎯', kind: 'gun', rarity: 3, dmg: 34, cd: 0.3, speed: 88, pierce: 1, color: 0x8fe8ff, size: 0.1, shake: 0.05 },
    canonBulles: { name: 'Canon à Bulles', icon: '🫧', kind: 'gun', rarity: 4, dmg: 14, cd: 0.5, speed: 24, grav: -1.2, color: 0x7fd8ff, size: 0.42, shake: 0.04 },
    tridentAtl: { name: "Trident d'Atlantis", icon: '🔱', kind: 'gun', rarity: 5, dmg: 72, cd: 0.42, speed: 95, pierce: 2, color: 0xffe066, size: 0.16, shake: 0.1 }
  };
  var OU = { harponAtl: 'Atlantis : cadeau du Capitaine Oursin (ou armurerie)', canonBulles: 'Atlantis : chasse les méduses (ou armurerie)', tridentAtl: 'Atlantis : cadeau de la Reine Coralia' };
  function modeleArme(K, id) {
    if (window.MCForge && MCForge.REG.ACTIF && MCForge.MODELES[id]) return MCForge.modele(id);   // version détaillée (armes-reelles.js)
    var g = new K.Group(), b;
    if (id === 'harponAtl') b = [[.1, .12, .8, 0, 0, -.3, 0x2f6f8f], [.09, .22, .12, 0, -.17, -.02, 0x3a3f4c], [.14, .05, .5, 0, .08, -.3, 0xd9a521], [.04, .04, .5, 0, 0, -.9, 0xdfe6ee], [.12, .03, .12, 0, 0, -1.1, 0xdfe6ee], [.03, .12, .12, 0, 0, -1.1, 0xdfe6ee], [.05, .05, .1, 0, 0, -1.2, 0xffffff], [.06, .2, .06, 0, -.1, -.5, 0x3a3f4c], [.12, .12, .1, 0, 0, .12, 0xd9a521]];
    else if (id === 'canonBulles') b = [[.26, .26, .6, 0, 0, -.25, 0x2a8fc9], [.32, .32, .1, 0, 0, -.58, 0xd9a521], [.3, .3, .06, 0, 0, -.1, 0xd9a521], [.09, .22, .12, 0, -.22, 0, 0x3a3f4c], [.2, .2, .2, 0, .22, -.2, 0xcfeeff], [.14, .14, .14, 0, .36, -.14, 0xe8f8ff], [.22, .22, .12, 0, 0, .12, 0x1c5f8f], [.2, .2, .08, 0, 0, -.66, 0x9fe8ff]];
    else b = [[.07, .07, 1.3, 0, 0, -.35, 0xd9a521], [.42, .06, .06, 0, 0, -1, 0xffd34d], [.06, .06, .34, 0, 0, -1.18, 0xffe98a], [.06, .06, .28, -.18, 0, -1.14, 0xffe98a], [.06, .06, .28, .18, 0, -1.14, 0xffe98a], [.1, .1, .1, 0, 0, -.9, 0x7fe0ff], [.1, .1, .1, 0, 0, .32, 0x7fe0ff], [.1, .1, .16, 0, 0, -.1, 0xb5651d]];
    K.Ln(g, b); return g;
  }
  var estMienne = function (id) { return !!ARMES[id]; };
  function armesInstaller(game, K) {
    var A = K.armes, P = game.player, id; if (!A || !P) return;
    for (id in ARMES) if (!A[id]) A[id] = ARMES[id];
    if (P.heldMeshes) for (id in ARMES) try { P.heldMeshes[id] = modeleArme(K, id); } catch (e) { }
    // la sauvegarde du jeu ne contient jamais nos armes (si ce fichier est retiré un jour, la partie se charge quand même) :
    // on les garde dans l'état du module (s.armes) et on les rend au chargement.
    var sv = game.saver; if (sv && sv.collect && !sv.__cite) {
      sv.__cite = true; var c0 = sv.collect;
      sv.collect = function () { var d = c0.call(sv); try { var it = d.player.items, f = it.filter(function (i) { return !estMienne(i); }); if (f.length !== it.length) { var p = {}, k; for (k in d.player) p[k] = d.player[k]; p.items = f; p.slot = max(0, f.indexOf(it[d.player.slot])); d.player = p; } } catch (e) { } return d; };
    }
    // les tirs : plus forts sous l'eau, et un effet à l'arrivée (bulle qui enferme, éclair du trident)
    var pr = game.projectiles; if (pr && !pr.__cite) {
      pr.__cite = true; var sp0 = pr.spawn.bind(pr), im0 = pr.impact.bind(pr);
      pr.spawn = function (t) { if (t && t.owner === 'player' && ARMES[t.weapon] && OC.j && OC.j.teteSousEau) t.dmg = (t.dmg || 0) * REG.BONUS_EAU; return sp0.apply(null, arguments); };
      pr.impact = function (t, e, s) { im0(t, e, s); try { if (t && t.owner === 'player' && ARMES[t.weapon] && OC.j) impact(OC.j, t, e || t.pos, s); } catch (er) { } };
    }
  }
  var jeu0 = OC.jeu; OC.jeu = function (game, K) { var J = jeu0(game, K); try { armesInstaller(game, K); } catch (e) { console.error('ocean-cite armes', e); } return J; };

  // =====================================================================================
  //  1. LE CHANTIER : Atlantis et l'antre, en vrais blocs
  // =====================================================================================
  var POI = {}, SECS = [];
  function KK(r) { return rond(r * .42); } function MM(r) { return rond(r * .72); }
  // un octogone « art déco » : l'union de 3 boîtes (comme ça les volumes au sec sont exactement les mêmes boîtes)
  function oct(dx, dz, r) { if (r < 1) return false; var a = abs(dx), b = abs(dz), k = KK(r), m = MM(r); return (a <= r && b <= k) || (a <= k && b <= r) || (a <= m && b <= m); }
  function bordOct(dx, dz, r) { for (var j = -1; j <= 1; j++) for (var i = -1; i <= 1; i++) if ((i || j) && !oct(dx + i, dz + j, r)) return true; return false; }
  function sec(C, x0, y0, z0, x1, y1, z1) { C.sec(x0, y0, z0, x1, y1, z1); SECS.push([min(x0, x1), min(y0, y1), min(z0, z1), max(x0, x1) + 1, max(y0, y1) + 1, max(z0, z1) + 1]); }
  function dedans(x, y, z) { if (abs(x - X) > 100 || abs(z - Z) > 70 || y > 20) return false; for (var i = 0; i < SECS.length; i++) { var b = SECS[i]; if (x >= b[0] && x < b[3] && y >= b[1] && y < b[4] && z >= b[2] && z < b[5]) return true; } return false; }
  function verre(C, x, y, z) { C.set(x, y, z, C.v.FURN); POI.verre.push(x, y, z); }

  // un dôme à gradins : tiers = [[rayon, y du bas, y du haut], ...]. o.sol(dx, dz, a, b) = bloc du sol, o.oculus = trou au sommet
  function dome(C, cx, cz, tiers, o) {
    var v = C.v, n = tiers.length, i, y, dx, dz;
    for (i = 0; i < n; i++) {
      var r = tiers[i][0], y0 = tiers[i][1], y1 = tiers[i][2], rn = i + 1 < n ? tiers[i + 1][0] : 0, k = KK(r), m = MM(r);
      for (dz = -r; dz <= r; dz++) for (dx = -r; dx <= r; dx++) {
        if (!oct(dx, dz, r)) continue;
        var a = abs(dx), b = abs(dz), bord = bordOct(dx, dz, r), toit = !oct(dx, dz, rn - 1), coin = (a === r && b === k) || (a === k && b === r) || (a === m && b === m), axe = !!o.axes && ((a === r && b === 0) || (b === r && a === 0));
        for (y = y0; y <= y1; y++) {
          var id = 0;
          if (bord) id = (i === 0 && y === y0) ? v.MARBLE : (coin || axe || y === y1) ? v.GOLDBRICK : -1;
          else if (y === y1 && toit) id = (i === n - 1) ? ((o.oculus && a <= 1 && b <= 1) ? 0 : (a === b || a === 0 || b === 0) ? v.GOLDBRICK : -1) : -1;
          if (bord && y === y1 && coin) id = v.GOLDLAMP;
          if (id < 0) verre(C, cx + dx, y, cz + dz); else C.set(cx + dx, y, cz + dz, id);
        }
        if (i === 0 && !bord && o.sol) C.set(cx + dx, y0 - 1, cz + dz, o.sol(dx, dz, a, b));
      }
      sec(C, cx - r, y0, cz - k, cx + r, y1, cz + k); sec(C, cx - k, y0, cz - r, cx + k, y1, cz + r); sec(C, cx - m, y0, cz - m, cx + m, y1, cz + m);
    }
  }
  // un tunnel de verre le long de x (ax = 0) ou de z (ax = 1), de a à b compris, centré sur c
  function tunnel(C, ax, a, b, c) {
    var v = C.v, t, p, y, P = function (t, p, y, id) { if (id < 0) { if (ax) verre(C, c + p, y, t); else verre(C, t, y, c + p); } else if (ax) C.set(c + p, y, t, id); else C.set(t, y, c + p, id); };
    for (t = a; t <= b; t++) {
      var arc = (t - a) % 5 === 2, bout = t === a || t === b;
      for (p = -1; p <= 1; p++) { P(t, p, 2, p === 0 ? (arc ? v.GOLDLAMP : v.GOLDBRICK) : v.MARBLE); for (y = 3; y <= 5; y++) P(t, p, y, 0); }
      if (bout) continue;
      for (y = 3; y <= 5; y++) { P(t, -2, y, arc ? v.GOLDBRICK : -1); P(t, 2, y, arc ? v.GOLDBRICK : -1); }
      P(t, -2, 2, v.MARBLE); P(t, 2, 2, v.MARBLE);
      for (p = -2; p <= 2; p++) P(t, p, 6, arc ? (p === 0 ? v.LAMP : v.GOLDBRICK) : -1);
    }
    if (ax) sec(C, c - 1, 3, a, c + 1, 5, b); else sec(C, a, 3, c - 1, b, 5, c + 1);
  }
  // un sas : une porte dans le mur d'un dôme (wx, wz), qui donne dehors dans la direction (ox, oz)
  function sas(C, wx, wz, ox, oz, nom) {
    var v = C.v, px = -oz, pz = ox, t, y, d;
    for (t = -2; t <= 2; t++) for (y = 3; y <= 6; y++) C.set(wx + px * t, y, wz + pz * t, (abs(t) === 2 || y === 6) ? (y === 6 && t === 0 ? v.GOLDLAMP : v.GOLDBRICK) : 0);
    for (d = 1; d <= 4; d++) for (t = -2; t <= 2; t++) C.set(wx + ox * d + px * t, 2, wz + oz * d + pz * t, abs(t) === 2 ? (d % 2 ? v.LAMP : v.GOLDBRICK) : v.MARBLE);
    for (t = -2; t <= 2; t += 4) { for (y = 3; y <= 6; y++) C.set(wx + ox * 2 + px * t, y, wz + oz * 2 + pz * t, y === 6 ? v.GOLDLAMP : v.MARBLE); C.set(wx + ox * 4 + px * t, 3, wz + oz * 4 + pz * t, v.GOLDBRICK); C.set(wx + ox * 4 + px * t, 4, wz + oz * 4 + pz * t, v.LAMP); }
    for (t = -2; t <= 2; t++) C.set(wx + ox * 2 + px * t, 7, wz + oz * 2 + pz * t, abs(t) === 2 ? v.GOLDBRICK : v.MARBLE);
    for (t = -1; t <= 1; t++) C.set(wx + ox * 2 + px * t, 8, wz + oz * 2 + pz * t, t ? v.GOLDBRICK : v.GOLDLAMP);
    POI.sas.push({ x: wx + .5 + ox * 3, y: 3, z: wz + .5 + oz * 3, ox: ox, oz: oz, nom: nom });
  }
  // une tour à gradins avec son générateur (les lampes s'allument quand on le rallume)
  function tour(C, x, z, sx) {
    var v = C.v, L = [], y, i, j;
    C.boite(x - 2, 3, z - 2, x + 2, 9, z + 2, v.MARBLE); C.boite(x - 1, 10, z - 1, x + 1, 14, z + 1, v.MARBLE); C.boite(x, 15, z, x, 17, z, v.GOLDBRICK);
    for (i = -2; i <= 2; i += 4) for (j = -2; j <= 2; j += 4) for (y = 3; y <= 9; y++) C.set(x + i, y, z + j, v.GOLDBRICK);
    for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++) if (abs(i) === 2 || abs(j) === 2) C.set(x + i, 9, z + j, v.GOLDBRICK);
    for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) if (i || j) C.set(x + i, 14, z + j, v.GOLDBRICK);
    for (y = 5; y <= 7; y++) L.push([x + 2, y, z, v.LAMP], [x - 2, y, z, v.LAMP], [x, y, z + 2, v.LAMP], [x, y, z - 2, v.LAMP]);
    for (y = 11; y <= 12; y++) L.push([x + 1, y, z, v.LAMP], [x - 1, y, z, v.LAMP], [x, y, z + 1, v.LAMP], [x, y, z - 1, v.LAMP]);
    L.push([x, 18, z, v.GOLDLAMP]);
    L.forEach(function (c) { C.set(c[0], c[1], c[2], v.OBSIDIAN); });
    // le générateur : une grosse machine au pied de la tour, côté extérieur
    var gx = x + sx * 4; C.boite(gx - 1, 3, z - 1, gx + 1, 3, z + 1, v.IRON); C.set(gx, 4, z, v.DIAMOND); C.set(gx, 3, z, v.GOLDBRICK); C.set(gx + sx, 4, z, v.IRON); C.set(gx, 4, z - 1, v.IRON); C.set(gx, 4, z + 1, v.IRON);
    L.push([gx, 5, z, v.GOLDLAMP]); C.set(gx, 5, z, v.OBSIDIAN);
    POI.gen.push({ x: gx + .5 + sx * 2.2, y: 3, z: z + .5, gx: gx + .5, gz: z + .5, tx: x + .5, tz: z + .5, lampes: L });
  }
  function arche(C, x, z, ax) {
    var v = C.v, t, y, P = function (t, y, id) { if (ax) C.set(x + t, y, z, id); else C.set(x, y, z + t, id); };
    for (t = -3; t <= 3; t += 6) { for (y = 3; y <= 7; y++) P(t, y, y === 5 ? v.GOLDBRICK : v.MARBLE); }
    for (t = -3; t <= 3; t++) P(t, 8, abs(t) === 3 ? v.GOLDLAMP : v.GOLDBRICK);
    for (t = -2; t <= 2; t++) P(t, 9, v.MARBLE); for (t = -1; t <= 1; t++) P(t, 10, v.GOLDBRICK); P(0, 11, v.GOLDLAMP);
  }
  function corail(C, x, z, rnd, y0) {
    var v = C.v, M = [v.BRICK, v.ROOF, v.GOLD, v.ICE, v.JLEAVES], id = M[bas(rnd() * M.length)], h = 2 + bas(rnd() * 4), y, F = [v.FLOWER_R, v.FLOWER_Y, v.FLOWER_B];
    y0 = y0 == null ? SOL : y0;
    for (y = 0; y < h; y++) { C.set(x, y0 + y, z, id); if (y > 0 && rnd() < .55) { var dx = rnd() < .5 ? -1 : 1, dz = 0; if (rnd() < .5) { dz = dx; dx = 0; } C.set(x + dx, y0 + y, z + dz, id); if (rnd() < .6) C.set(x + dx, y0 + y + 1, z + dz, id); else C.set(x + dx, y0 + y + 1, z + dz, F[bas(rnd() * 3)]); } }
    C.set(x, y0 + h, z, F[bas(rnd() * 3)]);
  }

  OC.chantier(function (C) {
    var t0 = Date.now(), v = C.v, G = v.GOLDBRICK, MA = v.MARBLE, i, j, x, z, y, d, rnd = C.hasard(6040);
    POI = { verre: [], sas: [], gen: [], eng: [], events: [], pieds: [] }; SECS.length = 0;
    if (v.FURN == null || v.GOLDLAMP == null) { console.error('ocean-cite : blocs manquants'); return; }
    C.poser(X - 96, Z - 32, X + 95, Z + 31); C.poser(X - 32, Z + 32, X + 31, Z + 63); POI.ms1 = Date.now() - t0;
    var pose = function (x, z) { return (z >= Z - 32 && z <= Z + 31 && x >= X - 96 && x <= X + 95) || (z >= Z + 32 && z <= Z + 63 && x >= X - 32 && x <= X + 31); };

    // ---- le grand dôme : la place, la fontaine, la statue dorée, le palais de la Reine ----
    dome(C, X, Z, CENTRAL, { oculus: true, axes: true, sol: function (dx, dz, a, b) { var r = rond(hyp(dx, dz)); return (a === 0 || b === 0 || a === b) ? G : (r === 9 || r === 16) ? v.GOLD : (bas(r / 3) % 2 ? v.CONCRETE : MA); } });
    for (j = -1; j <= 1; j++) for (i = -1; i <= 1; i++) if (i || j) { if (i === 0 || j === 0) C.set(X + i * 2, 19, Z + j * 2, v.GOLDLAMP); else C.set(X + i * 2, 19, Z + j * 2, G); }
    // la fontaine (au milieu, juste sous le trou du sommet : on tombe dedans en arrivant, plouf)
    for (j = -4; j <= 4; j++) for (i = -4; i <= 4; i++) { d = rond(hyp(i, j)); if (d === 4) C.set(X + i, 3, Z + j, (i === 0 || j === 0) ? G : MA); else if (d < 4) C.set(X + i, 2, Z + j, v.ICE); }
    C.set(X + 1, 3, Z, v.CRYSTAL); C.set(X - 1, 3, Z, v.CRYSTAL); C.set(X, 3, Z + 1, v.CRYSTAL); C.set(X, 3, Z - 1, v.CRYSTAL);
    // la statue dorée (une sirène qui lève un trident), debout au milieu de la fontaine
    var sx = X, sz = Z; C.set(sx, 3, sz, G); C.boite(sx - 1, 4, sz, sx + 1, 4, sz, G); C.set(sx, 4, sz - 1, G); C.set(sx, 4, sz + 1, G);
    C.set(sx + 1, 5, sz, v.GOLD); C.boite(sx, 5, sz, sx, 8, sz, v.GOLD); C.set(sx - 1, 7, sz, v.GOLD); C.set(sx + 1, 7, sz, v.GOLD); C.set(sx, 9, sz, v.GOLD); C.set(sx, 10, sz, v.GOLDLAMP);
    C.boite(sx + 2, 7, sz, sx + 2, 12, sz, G); C.boite(sx + 1, 12, sz, sx + 3, 12, sz, G); C.set(sx + 1, 13, sz, v.GOLD); C.set(sx + 3, 13, sz, v.GOLD); C.set(sx + 2, 13, sz, v.GOLD);
    // le palais : un tapis rouge, des marches, une estrade, un trône, un grand décor en gradins derrière
    for (z = Z - 9; z <= Z - 5; z++) C.set(X, 2, z, v.CARPET);
    C.boite(X - 5, 3, Z - 10, X + 5, 3, Z - 10, MA); C.set(X - 5, 3, Z - 10, G); C.set(X + 5, 3, Z - 10, G); C.set(X, 3, Z - 10, v.CARPET);
    C.boite(X - 7, 3, Z - 15, X + 7, 4, Z - 11, MA); for (x = X - 7; x <= X + 7; x++) { C.set(x, 4, Z - 11, G); } for (z = Z - 15; z <= Z - 11; z++) { C.set(X - 7, 4, z, G); C.set(X + 7, 4, z, G); C.set(X, 4, z, v.CARPET); }
    for (i = -7; i <= 7; i++) { var a = abs(i), h = a <= 1 ? 12 : a <= 3 ? 11 : a <= 5 ? 9 : 7; C.boite(X + i, 3, Z - 17, X + i, h, Z - 16, MA); C.set(X + i, h, Z - 16, a === 0 ? v.GOLDLAMP : G); if (a === 2 || a === 4 || a === 6) C.boite(X + i, 5, Z - 16, X + i, h - 1, Z - 16, a === 4 ? v.CRYSTAL : G); }
    C.set(X, 5, Z - 14, v.GOLD); C.boite(X, 5, Z - 15, X, 8, Z - 15, v.GOLD); C.set(X - 1, 5, Z - 14, G); C.set(X + 1, 5, Z - 14, G); C.set(X - 1, 6, Z - 15, G); C.set(X + 1, 6, Z - 15, G); C.set(X, 9, Z - 15, v.DIAMOND);
    for (i = -1; i <= 1; i += 2) { C.boite(X + i * 9, 3, Z - 10, X + i * 9, 7, Z - 10, MA); C.set(X + i * 9, 5, Z - 10, G); C.set(X + i * 9, 8, Z - 10, v.GOLDLAMP); C.boite(X + i * 5, 5, Z - 12, X + i * 5, 6, Z - 12, MA); C.set(X + i * 5, 7, Z - 12, v.LAMP); }
    // des bancs et des lampadaires autour de la place
    [[-12, 6], [12, 6], [-12, -4], [12, -4], [-7, 14], [7, 14]].forEach(function (q) { C.set(X + q[0], 3, Z + q[1], G); C.set(X + q[0], 4, Z + q[1], MA); C.set(X + q[0], 5, Z + q[1], v.GOLDLAMP); });
    [[-15, 0, 1], [15, 0, 1], [-9, 9, 0], [9, 9, 0]].forEach(function (q) { for (i = -1; i <= 1; i++) C.set(X + q[0] + (q[2] ? 0 : i), 3, Z + q[1] + (q[2] ? i : 0), v.PLANKS); });

    // ---- les 4 petits dômes ----
    var damier = function (aa, bb) { return function (dx, dz) { return (dx + dz) & 1 ? aa : bb; }; };
    dome(C, EX, Z, PETIT, { sol: damier(MA, v.CONCRETE) });       // l'atelier du Professeur Bulle
    dome(C, MX, Z, PETIT, { sol: function (dx, dz, a, b) { return (a === b || a === 0 || b === 0) ? G : MA; } });   // le marché
    dome(C, RX, Z, PETIT, { sol: damier(v.CONCRETE, v.OBSIDIAN) });   // l'armurerie
    dome(C, X, JZ, PETIT, { sol: function (dx, dz) { return C.h2(dx + 9, dz + 5) < .25 ? v.MOSS : v.GRASS; } });   // le jardin d'algues
    [[EX, Z], [MX, Z], [RX, Z], [X, JZ]].forEach(function (q) { C.set(q[0], 11, q[1], G); C.set(q[0], 12, q[1], G); C.set(q[0], 13, q[1], v.GOLDLAMP); });
    tunnel(C, 0, X + 22, EX - 10, Z); tunnel(C, 0, MX + 10, X - 22, Z); tunnel(C, 0, RX + 10, MX - 10, Z); tunnel(C, 1, Z + 22, JZ - 10, X);
    sas(C, EX + 10, Z, 1, 0, 'Sas de l\'Est'); sas(C, RX - 10, Z, -1, 0, 'Sas de l\'Ouest'); sas(C, X, JZ + 10, 0, 1, 'Sas du Jardin'); sas(C, MX, Z - 10, 0, -1, 'Sas du Marché');

    // l'atelier : une grosse machine à bulles, un établi, des tuyaux
    C.boite(EX - 3, 3, Z - 7, EX + 3, 4, Z - 6, v.IRON); C.set(EX - 2, 4, Z - 6, v.DIAMOND); C.set(EX + 2, 4, Z - 6, v.GOLD); C.set(EX, 4, Z - 6, v.LAMP); C.set(EX - 3, 5, Z - 6, v.IRON); C.set(EX + 3, 5, Z - 6, v.IRON);
    C.boite(EX, 3, Z - 4, EX, 4, Z - 4, G); C.set(EX, 5, Z - 4, v.CRYSTAL); C.set(EX, 6, Z - 4, v.ICE); C.set(EX, 7, Z - 4, v.GOLDLAMP);
    C.boite(EX + 3, 3, Z + 4, EX + 5, 3, Z + 5, v.PLANKS); C.set(EX + 6, 3, Z + 4, v.IRON); C.set(EX + 6, 4, Z + 4, v.GOLD); C.boite(EX - 6, 3, Z + 4, EX - 5, 3, Z + 5, v.IRON); C.set(EX - 6, 4, Z + 5, v.DIAMOND); C.set(EX - 5, 4, Z + 4, v.LAMP);
    POI.etabli = { x: EX + 4.5, y: 4, z: Z + 5 };
    // le marché : deux étals avec leur toit rayé
    [-1, 1].forEach(function (s) {
      var zc = Z + s * 5; C.boite(MX - 3, 3, zc, MX + 3, 3, zc, v.PLANKS);
      for (i = -3; i <= 3; i += 6) for (y = 4; y <= 5; y++) C.set(MX + i, y, zc, v.WOOD);
      for (i = -3; i <= 3; i++) for (j = -1; j <= 1; j++) C.set(MX + i, 6, zc + j, (i & 1) ? v.ROOF : MA);
      C.set(MX - 2, 4, zc, v.FLOWER_R); C.set(MX + 2, 4, zc, v.FLOWER_Y);
    });
    C.boite(MX - 6, 3, Z + 3, MX - 5, 3, Z + 4, v.PLANKS); C.set(MX - 6, 4, Z + 4, v.PLANKS); C.set(MX + 6, 3, Z + 3, v.GOLD); C.set(MX + 6, 3, Z + 4, v.PLANKS);
    POI.etal = [{ x: MX - .5, y: 4, z: Z - 4.5 }, { x: MX + 1.5, y: 4, z: Z - 4.5 }];
    // l'armurerie : des râteliers et 3 socles pour les armes
    for (i = -3; i <= 3; i++) { C.set(RX + i, 3, Z - 7, v.IRON); C.set(RX + i, 4, Z - 7, (i & 1) ? v.OBSIDIAN : v.IRON); if (!(i & 1)) C.set(RX + i, 5, Z - 7, v.GOLD); }
    POI.socles = []; for (i = -1; i <= 1; i++) { C.set(RX + i * 3, 3, Z + 5, G); POI.socles.push({ x: RX + i * 3 + .5, y: 4, z: Z + 5.5 }); }
    C.set(RX - 6, 3, Z + 3, v.OBSIDIAN); C.set(RX - 6, 4, Z + 3, v.LAMP); C.set(RX + 6, 3, Z + 3, v.OBSIDIAN); C.set(RX + 6, 4, Z + 3, v.LAMP);
    // le jardin d'algues : un arbre, une mare gelée, des fleurs et des algues partout
    for (j = -8; j <= 8; j++) for (i = -8; i <= 8; i++) { if (!oct(i, j, 9) || bordOct(i, j, 9) || (abs(i) <= 1 && j < 3 && j > -10) || (abs(i) <= 1)) continue; d = C.h2(X + i, JZ + j); if (d > .45) C.set(X + i, 3, JZ + j, d > .9 ? v.FLOWER_R : d > .8 ? v.FLOWER_Y : d > .72 ? v.FLOWER_B : v.TUFT); }
    C.boite(X - 3, 3, JZ + 2, X - 3, 6, JZ + 2, v.WOOD); for (j = -1; j <= 1; j++) for (i = -1; i <= 1; i++) { C.set(X - 3 + i, 7, JZ + 2 + j, v.LEAVES); if (!i || !j) C.set(X - 3 + i, 6, JZ + 2 + j, (i || j) ? v.LEAVES : v.WOOD); } C.set(X - 3, 8, JZ + 2, v.LEAVES);
    for (j = -1; j <= 1; j++) for (i = -1; i <= 1; i++) { C.set(X + 5 + i, 2, JZ - 2 + j, v.ICE); C.set(X + 5 + i, 3, JZ - 2 + j, 0); }
    C.set(X + 5, 3, JZ + 4, G); C.set(X + 5, 4, JZ + 4, v.CRYSTAL); C.set(X - 5, 3, JZ - 4, G); C.set(X - 5, 4, JZ - 4, v.CRYSTAL);

    // ---- dehors : les 4 tours et leurs générateurs, les arches, les jardins de corail ----
    tour(C, X + 20, Z - 20, 1); tour(C, X + 20, Z + 20, 1); tour(C, X - 20, Z + 20, -1); tour(C, X - 20, Z - 20, -1);
    arche(C, EX + 18, Z, 0); arche(C, EX + 26, Z, 0); arche(C, RX - 16, Z, 0); arche(C, X, JZ + 16, 1); arche(C, MX, Z - 17, 1);
    for (x = EX + 15; x <= EX + 28; x++) for (j = -1; j <= 1; j++) C.set(x, 2, Z + j, j ? MA : ((x & 1) ? v.LAMP : G));
    [[X + 22, Z + 38], [X - 22, Z + 38], [X + 11, JZ + 13]].forEach(function (q, n) {
      for (i = 0; i < 9; i++) { var an = i / 9 * TAU + n, rc = n === 2 ? 3 + rnd() * 1.5 : 4 + rnd() * 2.5; x = rond(q[0] + cos(an) * rc); z = rond(q[1] + sin(an) * rc); if (!pose(x + 1, z + 1) || !pose(x - 1, z - 1) || C.get(x, 3, z) > 0 && C.get(x, 3, z) < 100 || dedans(x, 4, z)) continue; corail(C, x, z, rnd); }
      C.set(q[0], 2, q[1], v.GOLDLAMP); POI.eng.push({ x: q[0] + .5, y: 3.2, z: q[1] + .5 });
    });
    for (i = 0; i < 26; i++) { var an2 = rnd() * TAU, rr = 30 + rnd() * 34; x = rond(X + cos(an2) * rr * 1.25 - 8); z = rond(Z + 10 + sin(an2) * rr * .8); if (!pose(x + 1, z + 1) || !pose(x - 1, z - 1) || dedans(x, 4, z) || C.get(x, 3, z) || C.get(x + 1, 3, z) || C.get(x - 1, 3, z) || C.get(x, 3, z + 1) || C.get(x, 3, z - 1) || abs(z - Z) < 3) continue; corail(C, x, z, rnd); }

    // ---- l'antre de Krakoss : un cratère de roche sombre, des colonnes brisées, son tas de trésors ----
    POI.ms2 = Date.now() - t0; C.poser(AX - 48, AZ - 48, AX + 47, AZ + 47); POI.ms3 = Date.now() - t0;
    var ea = Math.atan2(ENT[1], ENT[0]);
    for (j = -42; j <= 42; j++) for (i = -42; i <= 42; i++) {
      d = hyp(i, j); if (d > 42) continue; x = AX + i; z = AZ + j;
      if (d < 31) { var q2 = C.h2(x * 3 + 1, z * 3); C.set(x, 1, z, q2 < .4 ? v.OBSIDIAN : q2 < .62 ? v.GRAVEL : v.STONE); if (C.get(x, 2, z) >= 100 && d < 29) C.set(x, 2, z, 0); continue; }
      var da = abs(Math.atan2(sin(Math.atan2(j, i) - ea), cos(Math.atan2(j, i) - ea))); if (da < .2) { C.set(x, 1, z, v.OBSIDIAN); continue; }
      var hh = 2 + (1 - abs(d - 36) / 6) * (8 + 4 * C.bruit(x * .16, z * .16)) * min(1, (da - .2) * 6); hh = min(15, rond(hh));
      for (y = 2; y < hh; y++) C.set(x, y, z, (C.h2(x + y * 7, z - y * 3) < .45 || y >= hh - 1) ? v.OBSIDIAN : v.STONE);
    }
    for (i = 0; i < 12; i++) { var ac = i / 12 * TAU + .26, cx = rond(AX + cos(ac) * 25), cz = rond(AZ + sin(ac) * 25), hc = 2 + bas(rnd() * 6); if (abs(Math.atan2(sin(ac - ea), cos(ac - ea))) < .3) continue; C.boite(cx - 1, 2, cz - 1, cx + 1, 2, cz + 1, MA); C.boite(cx, 3, cz, cx, 2 + hc, cz, MA); if (hc > 5) C.boite(cx - 1, 3 + hc, cz - 1, cx + 1, 3 + hc, cz + 1, MA); else for (j = 1; j <= 3; j++) C.set(cx + (i & 1 ? j + 1 : 0), 2, cz + (i & 1 ? 0 : j + 1), MA); }
    for (i = -2; i <= 2; i += 4) { x = rond(AX + ENT[0] * 33 - ENT[1] * i * 2.6); z = rond(AZ + ENT[1] * 33 + ENT[0] * i * 2.6); C.boite(x, 2, z, x, 7, z, MA); C.set(x, 8, z, v.VOIDGEM != null ? v.VOIDGEM : v.CRYSTAL); C.set(x, 5, z, G); }
    for (j = -7; j <= 7; j++) for (i = -7; i <= 7; i++) { d = hyp(i, j); if (d < 7 && d > 4.2 && C.h2(i + 40, j) < .34) { C.set(AX + i, 2, AZ + j, C.h2(i, j + 9) < .3 ? v.DIAMOND : v.GOLD); if (C.h2(i * 5, j * 3) < .3) C.set(AX + i, 3, AZ + j, v.GOLD); } }
    [[18, .9], [18, 2.6], [18, 4.3], [18, 5.6], [45, ea]].forEach(function (q) { x = rond(AX + cos(q[1]) * q[0]); z = rond(AZ + sin(q[1]) * q[0]); y = q[0] > 40 ? C.fond(x, z) : 2; for (j = -1; j <= 1; j++) for (i = -1; i <= 1; i++) C.set(x + i, y - 1, z + j, (i || j) ? v.ICE : v.LAMP); POI.events.push({ x: x + .5, y: y, z: z + .5 }); });
    POI.antre = { x: AX + .5, y: 2, z: AZ + .5 }; POI.entree = POI.events[4];
    POI.ms = Date.now() - t0; POI.ok = true;
  }, 30);

  // =====================================================================================
  //  2. LES TIRS DES ARMES D'ATLANTIS
  // =====================================================================================
  var M = null, geoBulle = null;
  function pieger(O, e) {
    if (!e || e.dead || e.isBoss || e.geant || e.bubbleT > 0) return;
    var B = REG.BULLE; if (e._bu) { e._bu.t = max(e._bu.t, B.duree * .5); return; }
    var K = O.K, def = e.def || {}, r = max((def.w || .8) * 1.7, (def.h || 1.2) * .7);
    if (!geoBulle) geoBulle = new K.Sphere(1, 14, 10);
    var mesh = new K.Mesh(geoBulle, new K.Lambert({ color: 0xcfeeff, emissive: 0x4ac8ff, emissiveIntensity: .5, transparent: true, opacity: .36, depthWrite: false }));
    mesh.scale.setScalar(r); O.game.scene.add(mesh);
    var b = e._bu = { t: B.duree, mesh: mesh, r: r, own: Object.prototype.hasOwnProperty.call(e, 'update') ? e.update : null };
    e.update = function (dt) {
      b.t -= dt; e.t = (e.t || 0) + dt; if (e.vel) e.vel.set(0, 0, 0);
      var plafond = OC.MER - (def.h || 1.2) - .3, eau = OC.eau(e.pos.x, e.pos.y + (def.h || 1.2), e.pos.z);
      if (eau && e.pos.y < plafond) e.pos.y += B.monte * dt; else if (!eau) e.pos.y += min(1, b.t) * dt * 1.2;
      if (e.model) { e.model.position.copy(e.pos); e.model.rotation.y += dt * 1.6; }
      mesh.position.set(e.pos.x, e.pos.y + (def.h || 1.2) * .5, e.pos.z); mesh.scale.setScalar(r * (1 + sin(e.t * 7) * .05));
      if (b.t <= 0) eclater(O, e, true);
    };
    M.bulles.push(e); O.son('wave', { pitch: 2.4, vol: .4 });
    if (!M.s.vu.bulle) { M.s.vu.bulle = 1; O.toast('🫧 Monstre enfermé dans une bulle : il remonte, puis PLOP !', '#8fe3ff'); }
  }
  function eclater(O, e, degats) {
    var b = e._bu; if (!b) return; e._bu = null; O.game.scene.remove(b.mesh); b.mesh.material.dispose();
    if (b.own) e.update = b.own; else delete e.update;
    var i = M.bulles.indexOf(e); if (i >= 0) M.bulles.splice(i, 1);
    if (!e.dead) { O.bulles(e.pos.x, e.pos.y + 1, e.pos.z, 10); O.son('pickup', { pitch: 1.8, vol: .5 }); if (degats) e.damage(REG.BULLE.degats, null, { knock: 0 }); }
  }
  function impact(O, t, pos, e) {
    if (t.weapon === 'canonBulles') { O.bulles(pos.x, pos.y, pos.z, 6); if (e) pieger(O, e); }
    else if (t.weapon === 'tridentAtl') {
      // un éclair qui saute sur les monstres voisins
      var L = O.game.enemies.list, n = 0; O.eclat(pos.x, pos.y, pos.z, [0xffe066, 0xffffff, 0x7fe0ff], 14);
      for (var i = 0; i < L.length && n < 2; i++) { var o = L[i]; if (o === e || o.dead || o.untargetable || o.amical) continue; if (hyp(o.pos.x - pos.x, o.pos.y - pos.y, o.pos.z - pos.z) < 6.5) { n++; o.damage(t.dmg * .4, null, { knock: 1 }); O.eclat(o.pos.x, o.pos.y + 1, o.pos.z, [0xffe066, 0xffffff], 8); } }
    } else if (O.teteSousEau) O.bulles(pos.x, pos.y, pos.z, 3);
  }
  // donner une arme d'Atlantis (et s'en souvenir dans l'état du module)
  function donnerArme(O, id, silence) {
    var P = O.game.player, K = O.K; M.s.armes[id] = 1; if (!K.armes[id]) return false;
    if (P.items.indexOf(id) >= 0) return false;
    P.giveWeapon(id, true); if (!silence) O.popup({ title: ARMES[id].name.toUpperCase() + ' !', text: ARMES[id].icon + ' ' + ({ harponAtl: 'Il tire droit et vite, même sous l\'eau', canonBulles: 'Il enferme les monstres dans une bulle qui remonte', tridentAtl: 'Ses éclairs sautent d\'un monstre à l\'autre' })[id], sub: 'Sous l\'eau, les armes d\'Atlantis sont encore plus fortes', color: '#7fe0ff', legendary: true });
    return true;
  }
  function rendreArmes(O) { var P = O.game.player, K = O.K, n = 0; for (var id in M.s.armes) if (M.s.armes[id] && K.armes[id] && P.items.indexOf(id) < 0 && P.items.length < 6) { P.items.push(id); n++; } if (n) K.emit('hud:items'); }

  // =====================================================================================
  //  3. LE MODULE : la vie d'Atlantis, les missions, Krakoss
  // =====================================================================================
  var TXT = {
    enfants: [
      ['Nino', "Tu sais nager sans queue de poisson, toi ? Trop fort !", "Moi plus tard je serai Éclaireur. Ou alors dauphin. J'hésite.", "Le Professeur Bulle a fait exploser son goûter hier. Il y avait de la confiture jusqu'au plafond !"],
      ['Coquille', "Chut ! Je joue à cache-cache avec un crabe. Il triche, il marche de travers.", "Krakoss fait peur, mais il paraît qu'il pleure quand on lui chante une berceuse.", "Si tu trouves un coquillage qui chante, c'est le mien !"],
      ['Bulline', "Regarde en l'air : on voit passer les poissons au-dessus du dôme !", "Quand la fontaine fait des bulles, je fais un vœu. Aujourd'hui j'ai demandé des frites.", "Tu viens de la surface ? Il paraît que là-haut l'eau tombe du ciel. N'importe quoi !"]
    ],
    prof: ["Mon propulseur marche avec des bulles de limonade. Chut, c'est un secret !", "Bloup ! Un jour j'inventerai le parapluie pour poissons. Ils sont toujours mouillés, les pauvres.", "Si tu vois mon crabe farceur, dis-lui que je ne suis plus fâché."],
    garde: ["Vise bien la perle sur le front de Krakoss. Et ne te laisse pas chatouiller par ses tentacules !", "Les armes d'Atlantis sont encore plus fortes sous l'eau. Parole de Capitaine !", "Tu peux reprendre tes armes sur les socles dorés, quand tu veux."]
  };

  M = OC.module({
    id: 'cite',
    etat: function () { return { q: 0, gen: [0, 0, 0, 0], eng: [0, 0, 0], med: 0, vaincu: 0, collier: 0, armes: {}, vu: {}, mer: 0 }; },
    bulles: [], meduses: [], poulpes: [], boss: null, kHp: null, premier: true,

    init: function (O) {
      var K = O.K, g = O.game, I = K.I, s, self = this; this.O = O; this.premier = true;
      if (!POI.ok) { this.panne = true; return; }
      this.cite = new K.Group(); O.racine.add(this.cite);
      this.construireVerre(O); this.construireDecor(O); this.habitants(O); this.construireBalises(O);
      this.merInit(O);
      // dans les dômes : une lumière de fond de mer, pas le ciel d'en haut
      var tp1 = g.targetPalette.bind(g); g.targetPalette = function () { var p = tp1(); if (I.world !== 'iles' || !self.auSec) return p; try { return self.palette(p, O); } catch (e) { return p; } };
      // perdre contre Krakoss : on revient à l'entrée de l'antre (avec une bulle d'air), pas au port
      var pl = g.player, rs1 = pl.respawn.bind(pl);
      pl.respawn = function (m) { var ici = I.world === 'iles' && self.combat; rs1(m); if (ici) { var e = POI.entree; pl.pos.set(e.x, e.y + .4, e.z); pl.vel.set(0, 0, 0); O.s.air = O.airMax(); O.flux(true); self.combat = false; var b = self.boss; if (b && !b.dead) b.hp = min(b.hpMax, b.hp + b.hpMax * REG.KRAKOSS.soinSiPerdu); O.toast('🫧 Reprends ton souffle dans les bulles, puis retourne voir Krakoss. Vise la perle !', '#7fe0ff', true); } };
      // le propulseur sur le dos du héros
      try { var dos = new K.Group(); K.Ln(dos, [[.2, .5, .2, -.16, 0, 0, 0x2a8fc9], [.2, .5, .2, .16, 0, 0, 0x2a8fc9], [.22, .08, .22, -.16, .27, 0, 0xd9a521], [.22, .08, .22, .16, .27, 0, 0xd9a521], [.14, .1, .14, -.16, -.3, 0, 0x3a3f4c], [.14, .1, .14, .16, -.3, 0, 0x3a3f4c], [.5, .1, .08, 0, .05, -.08, 0x3a3f4c]]); dos.position.set(0, 1.05, .32); dos.visible = false; pl.model.add(dos); this.dos = dos; } catch (e) { }
    },

    palette: function (p, O) {
      var K = O.K, q = this.pal, C = ['top', 'bottom', 'fog', 'sun', 'hs', 'hg'], k;
      if (!q) { q = this.pal = {}; C.forEach(function (n) { q[n] = new K.Couleur(); }); }
      for (k in p) if (C.indexOf(k) < 0) q[k] = p[k];
      q.top.set(0x124f7e); q.bottom.set(0x0c3a60); q.fog.set(0x10476f); q.sun.set(0xfff0d0); q.hs.set(0xcdeaff); q.hg.set(0x4a6a80);
      q.near = 6; q.far = 82; q.sunI = .95; q.hi = 1.35; q.exp = 1.05; q.bloom = .85; q.elev = 80; q.stars = 0; O.palActive = true; return q;
    },

    // ---------- le verre des dômes et des tunnels : un seul maillage transparent ----------
    construireVerre: function (O) {
      var K = O.K, W = O.W, V = POI.verre, n = V.length / 3, S = new Set(), i, f, pos = [], FU = O.v.FURN;
      var cle = function (x, y, z) { return ((x + 300) * 64 + y) * 1024 + (z - 300); };
      for (i = 0; i < n; i++) if (W.get(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]) === FU) S.add(cle(V[i * 3], V[i * 3 + 1], V[i * 3 + 2]));
      var D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
      for (i = 0; i < n; i++) {
        var x = V[i * 3], y = V[i * 3 + 1], z = V[i * 3 + 2]; if (!S.has(cle(x, y, z))) continue;
        for (f = 0; f < 6; f++) {
          var d = D[f], nx = x + d[0], ny = y + d[1], nz = z + d[2]; if (S.has(cle(nx, ny, nz))) continue; var id = W.get(nx, ny, nz); if (id > 0 && id < 100 && id !== FU) continue;
          var a = d[0] ? 0 : d[1] ? 1 : 2, u = (a + 1) % 3, w = (a + 2) % 3, c = [x, y, z], eu = [0, 0, 0], ew = [0, 0, 0]; if (d[a] > 0) c[a] += 1; eu[u] = 1; ew[w] = 1;
          pos.push(c[0], c[1], c[2], c[0] + eu[0], c[1] + eu[1], c[2] + eu[2], c[0] + eu[0] + ew[0], c[1] + eu[1] + ew[1], c[2] + eu[2] + ew[2], c[0], c[1], c[2], c[0] + eu[0] + ew[0], c[1] + eu[1] + ew[1], c[2] + eu[2] + ew[2], c[0] + ew[0], c[1] + ew[1], c[2] + ew[2]);
        }
      }
      var geo = new K.Geo(); geo.setAttribute('position', new K.Attr(pos, 3)); geo.computeBoundingSphere();
      this.verre = new K.Mesh(geo, new K.Basic({ color: 0x9fe6ff, transparent: true, opacity: .13, side: 2, depthWrite: false })); this.verre.renderOrder = 1; this.cite.add(this.verre);
      this.nbVerre = pos.length / 18;
    },

    // ---------- la bouée, la colonne de lumière, les faisceaux des sas, les étals, les socles ----------
    construireDecor: function (O) {
      var K = O.K, self = this, g, i;
      // la bouée en surface (toujours visible de loin) et sa colonne de lumière jusqu'au sommet du grand dôme
      g = this.bouee = new K.Group(); K.Ln(g, [[1.6, .5, 1.6, 0, .1, 0, 0xd23b3b], [1.2, .5, 1.2, 0, .6, 0, 0xf4f4f4], [.9, .5, .9, 0, 1.1, 0, 0xd23b3b], [.16, 1.6, .16, 0, 2.1, 0, 0x3a3f4c], [.7, .12, .7, 0, 1.4, 0, 0xd9a521]]);
      var lampe = new K.Mesh(new K.Sphere(.34, 10, 8), new K.Basic({ color: 0xfff2a0 })); lampe.position.y = 3.1; g.add(lampe); this.boueeLampe = lampe;
      var et = K.label('ATLANTIS ⬇', '#ffe066', 1.5); et.position.y = 4.6; g.add(et);
      g.position.set(X + .5, OC.MER, Z + .5); O.racine.add(g);
      var col = this.colonne = K.beam(0xfff0a0, 46, 1.5); col.position.set(X + .5, 19 + 23, Z + .5); O.racine.add(col);
      var geoH = new K.Sphere(1, 10, 8), halo = function (x, y, z, r, c, op) { var h = new K.Mesh(geoH, new K.Basic({ color: c, transparent: true, opacity: op, depthWrite: false, fog: false })); h.position.set(x, y, z); h.scale.setScalar(r); self.cite.add(h); return h; };
      this.halos = [halo(X + .5, 19.8, Z + .5, 3.2, 0xfff0a0, .6)];
      [[EX, Z], [MX, Z], [RX, Z], [X, JZ]].forEach(function (q) { self.halos.push(halo(q[0] + .5, 13.6, q[1] + .5, 1.9, 0xffe9a0, .7)); });
      POI.sas.forEach(function (q) { var b = K.beam(0x7fe0ff, 13, .7); b.position.set(q.x, 3 + 6.5, q.z); self.cite.add(b); self.halos.push(halo(q.x - q.ox, 8.6, q.z - q.oz, 1.4, 0x7fe0ff, .7)); });
      // les générateurs : un éclair qui tourne tant qu'ils sont en panne, une boule de lumière quand ils marchent
      this.genM = POI.gen.map(function (q) { var m = K.marker(); m.position.set(q.gx, 7.2, q.gz); m.userData.set('!'); self.cite.add(m); var b = new K.Mesh(new K.Sphere(1.1, 12, 9), new K.Basic({ color: 0xffe9a0, transparent: true, opacity: .75, depthWrite: false, fog: false })); b.position.set(q.tx, 19.2, q.tz); self.cite.add(b); return { m: m, b: b }; });
      // les engrenages du Professeur
      this.engO = POI.eng.map(function (q, n) {
        return O.objet({ boites: [[.9, .9, .16, 0, 0, 0, 0xd9a521], [1.2, .26, .14, 0, 0, 0, 0xffd34d], [.26, 1.2, .14, 0, 0, 0, 0xffd34d], [.86, .26, .14, 0, 0, 0, 0xffd34d, 0, 0, .785], [.26, .86, .14, 0, 0, 0, 0xffd34d, 0, 0, .785], [.3, .3, .2, 0, 0, 0, 0x3a3f4c]], x: q.x, y: q.y, z: q.z, couleur: 0xffd34d, hauteurFaisceau: 16, rayon: 2, haut: 3.2,
          visible: function () { return self.s.q === 3 && !self.s.eng[n]; },
          pris: function (o) { self.s.eng[n] = 1; o.pris = false; var k = self.nb(self.s.eng); O.toast('⚙️ Engrenage ' + k + ' / 3' + (k === 3 ? ' : rapporte-les au Professeur Bulle !' : ''), '#ffd34d', true); O.sauver(); } });
      });
      // le marché : la Bouteille d'Air et le Propulseur (on achète avec [E])
      var mBout = new K.Group(); K.Ln(mBout, [[.3, .7, .3, 0, .35, 0, 0xf2b01e], [.14, .14, .14, 0, .78, 0, 0x8a8f9c], [.34, .08, .34, 0, .2, 0, 0x3a3f4c]]);
      var mProp = new K.Group(); K.Ln(mProp, [[.22, .6, .22, -.17, .3, 0, 0x2a8fc9], [.22, .6, .22, .17, .3, 0, 0x2a8fc9], [.24, .08, .24, -.17, .62, 0, 0xd9a521], [.24, .08, .24, .17, .62, 0, 0xd9a521], [.5, .1, .1, 0, .3, 0, 0x3a3f4c]]);
      this.etals = [
        { p: POI.etal[0], id: 'bouteille', eq: true, nom: 'la Bouteille d\'Air', prix: REG.PRIX.bouteille, m: mBout, txt: '🫧 +120 secondes d\'air sous l\'eau' },
        { p: POI.etal[1], id: 'propulseur', eq: true, nom: 'le Propulseur', prix: REG.PRIX.propulseur, m: mProp, txt: '🚀 Tu nages presque 3 fois plus vite' },
        { p: POI.socles[0], id: 'harponAtl', nom: 'le Lance-Harpon', prix: REG.PRIX.harponAtl, m: modeleArme(K, 'harponAtl'), txt: '' },
        { p: POI.socles[1], id: 'canonBulles', nom: 'le Canon à Bulles', prix: REG.PRIX.canonBulles, m: modeleArme(K, 'canonBulles'), txt: '' },
        { p: POI.socles[2], id: 'tridentAtl', nom: 'le Trident d\'Atlantis', prix: 0, m: modeleArme(K, 'tridentAtl'), txt: '' }
      ];
      this.etals.forEach(function (e) { e.m.position.set(e.p.x, e.p.y + .35, e.p.z); if (!e.eq) { e.m.scale.setScalar(1.5); e.m.rotation.x = -.5; } self.cite.add(e.m); e.et = K.label(e.prix ? e.prix + ' pièces' : 'Cadeau de la Reine', '#ffe066', .8); e.et.position.set(e.p.x, e.p.y + 1.35, e.p.z); self.cite.add(e.et); });
      // le propulseur en construction sur l'établi du Professeur
      var pr = this.proto = new K.Group(); K.Ln(pr, [[.22, .6, .22, -.17, .3, 0, 0x8a8f9c], [.22, .6, .22, .17, .3, 0, 0x8a8f9c], [.5, .1, .1, 0, .3, 0, 0x3a3f4c]]); pr.position.set(POI.etabli.x, POI.etabli.y, POI.etabli.z); this.cite.add(pr);
      // les bulles d'air de l'antre : une colonne de lumière douce
      this.eventM = POI.events.map(function (q) { var b = K.beam(0xbff4ff, 9, .9); b.position.set(q.x, q.y + 4.5, q.z); O.racine.add(b); return b; });
    },

    nb: function (a) { var n = 0; for (var i = 0; i < a.length; i++) if (a[i]) n++; return n; },

    // ---------- les habitants ----------
    habitants: function (O) {
      var self = this, s = function () { return self.s; };
      this.reine = O.pnj({ id: 'coralia', nom: 'Reine Coralia', ico: '👑', col: '#c0408a', pitch: 1.3, x: X + .5, y: 5, z: Z - 11.5, yaw: PI,
        look: { sirene: 0x2ab8a8, nageoire: 0x9ff0e0, haut: 0xff8ac0, peau: 0xf6d2b0, cheveux: 0xd9368a, cheveuxLongs: true, chapeau: 'couronne', couleurChapeau: 0xff5a8a, foulard: 0xffd34d, taille: 1.15, iris: 0x2a9a8a },
        marque: function () { var q = s().q; return q === 0 || q === 6 || q === 8 || (q === 1 && self.nb(s().gen) === 4) ? '!' : (q === 1 || q === 7) ? '?' : null; },
        parler: function (n) { self.parlerReine(n, O); } });
      this.prof = O.pnj({ id: 'bulle', nom: 'Professeur Bulle', ico: '🧪', col: '#2a8fc9', pitch: .85, x: EX - 1.5, y: 3, z: Z - 2.5, yaw: PI * .75,
        look: { haut: 0xf4f4f4, bas: 0x3a4660, peau: 0xf2c79a, cheveux: 0xe8e8f0, moustache: 0xe8e8f0, lunettes: true, salopette: 0x2a8fc9, chapeau: 'plongee', couleurChapeau: 0xd9a521 },
        marque: function () { var q = s().q; return q === 2 || (q === 3 && self.nb(s().eng) === 3) ? '!' : q === 3 ? '?' : null; },
        parler: function (n) { self.parlerProf(n, O); } });
      this.garde = O.pnj({ id: 'oursin', nom: 'Capitaine Oursin', ico: '🛡️', col: '#b5651d', pitch: .7, x: RX + .5, y: 3, z: Z - 3.5, yaw: PI,
        look: { haut: 0x1c5f8f, bas: 0x1c2a44, peau: 0xe0b088, barbe: 0x8a4a22, chapeau: 'casque', couleurChapeau: 0xd9a521, ceinture: 0xd9a521, taille: 1.1 },
        marque: function () { var q = s().q; return q === 4 || (q === 5 && s().med >= REG.MEDUSES) ? '!' : q === 5 ? '?' : null; },
        parler: function (n) { self.parlerGarde(n, O); } });
      this.nacre = O.pnj({ id: 'nacre', nom: 'Madame Nacre', ico: '🐚', col: '#8a5cc0', pitch: 1.15, x: MX - 5.5, y: 3, z: Z - 5.5, yaw: PI * 1.25,
        look: { sirene: 0x8a5cc0, nageoire: 0xd0a8ff, haut: 0xffd34d, peau: 0xe8b890, cheveux: 0x3a2a4a, chignon: true, foulard: 0xff8ac0 },
        parler: function (n) { var e = O.a('bouteille'), p = O.a('propulseur'); n.dire(e && p ? "Tu as déjà tout ce que je vends, mon petit crabe ! Reviens me dire bonjour quand même." : "Bonjour mon petit crabe ! Approche-toi des objets sur mon étal et appuie sur [E] pour acheter. " + (e ? '' : "La Bouteille d'Air : " + REG.PRIX.bouteille + " pièces. ") + (p ? '' : "Le Propulseur : " + REG.PRIX.propulseur + " pièces.")); } });
      var E = [[X + 3.5, JZ + 4.5, 0xff8a3a, 0x3a2a1a], [X + 3.5, JZ - 5.5, 0x4ac0ff, 0xffd34d], [X + 5.5, Z + 5.5, 0xff6ab0, 0x8a4a22]];
      this.enfants = TXT.enfants.map(function (t, i) {
        return O.pnj({ id: 'enfant' + i, nom: t[0], ico: '🐠', col: '#2a9a8a', pitch: 1.7, x: E[i][0], y: 3, z: E[i][1], yaw: i * 2.1,
          look: { sirene: E[i][2], haut: [0xffd34d, 0xff8ac0, 0x7fe0ff][i], cheveux: E[i][3], couettes: i === 1, taille: .68 },
          parler: function (n) { n.k = ((n.k || 0) % 3) + 1; n.dire(t[n.k]); } });
      });
      // Krakoss devenu gentil : il reste dans son antre et il parle
      var mk = this.krakM = modeleKrakoss(O.K); mk.g.userData.height = 9.5;
      this.kAmi = O.pnj({ id: 'krakoss', nom: 'Krakoss', ico: '🐙', col: '#8a3fae', pitch: .45, modele: mk.g, x: AX + .5, y: 3.4, z: AZ + .5, yaw: -Math.atan2(ENT[0], -ENT[1]) + PI,
        marque: function () { return s().vaincu && !s().vu.kAmi ? '!' : null; } });
      this.kAmi.parle = function (n) { var pp = O.game.player.pos; s().vu.kAmi = 1; O.dire({ nom: n.nom, ico: n.ico, col: n.col, pitch: n.pitch, x: pp.x, z: pp.z }, s().collier ? "Regarde mon collier de coquillages ! C'est la Reine qui me l'a offert. Maintenant je garde la mer avec toi. Je fais coucou aux bateaux !" : "Bloub... Pardon pour la Perle. Elle brillait tellement ! Je voulais juste un joli collier pour être beau. Tu veux bien le dire à la Reine ?"); };
      this.kAmi.h = 9.5;
    },

    parlerReine: function (n, O) {
      var s = this.s, q = s.q, k;
      if (q === 0) { s.q = 1; n.dire("Bienvenue à Atlantis, petit Éclaireur ! Le monstre Krakoss a volé notre Perle, et sans elle la cité s'éteint. Rallume d'abord les 4 générateurs : ils sont dehors, au pied des 4 tours. Passe par un sas !", 12); O.popup({ title: 'MISSION : LES 4 GÉNÉRATEURS', text: '⚡ Sors par un sas et rallume les générateurs au pied des 4 tours', sub: 'Ils sont tout autour du grand dôme · [E] pour rallumer', color: '#ffe066' }); O.sauver(); }
      else if (q === 1) {
        k = 4 - this.nb(s.gen);
        if (k > 0) n.dire("Il reste " + k + (k > 1 ? " générateurs" : " générateur") + " à rallumer. Ils sont dehors, au pied des 4 tours autour du grand dôme.");
        else { s.q = 2; var neuf = O.donner('bouteille'); n.dire("Atlantis brille de nouveau, merci ! " + (neuf ? "Prends cette Bouteille d'Air : tu resteras sous l'eau bien plus longtemps. " : "") + "Va voir le Professeur Bulle dans son atelier, à l'est. Il prépare une surprise !", 11); O.bravo({ title: 'ATLANTIS EST RALLUMÉE !', text: neuf ? '🫧 Tu reçois la BOUTEILLE D\'AIR : +120 secondes sous l\'eau' : '⚡ Les 4 tours brillent de nouveau', sub: 'Va voir le Professeur Bulle, à l\'est', color: '#ffe066' }, REG.PIECES.generateurs, 'Les générateurs d\'Atlantis'); }
      }
      else if (q < 6) n.dire(q < 4 ? "Le Professeur Bulle t'attend dans son atelier, à l'est du grand dôme. Suis le tunnel de verre !" : "Le Capitaine Oursin a besoin de toi à l'armurerie, tout à l'ouest. Suis les tunnels de verre !");
      else if (q === 6) {
        donnerArme(O, 'tridentAtl');
        if (s.vaincu) { s.q = 8; n.dire("Quoi ? Tu as déjà battu Krakoss ? Tu es incroyable ! Garde ce Trident, tu l'as bien mérité. Parle-moi encore, j'ai une idée...", 9); }
        else { s.q = 7; n.dire("Tu es prêt. Voici le Trident d'Atlantis : il lance des éclairs, même sous l'eau ! Krakoss se cache dans son antre, à l'ouest. Sors par le sas de l'armurerie et suis les lampes violettes. Vise la perle sur son front !", 13); }
        O.sauver();
      }
      else if (q === 7) n.dire("Courage ! L'antre de Krakoss est à l'ouest, au bout des lampes violettes. Vise la perle sur son front, et respire dans les bulles qui montent du sol.");
      else if (q === 8) { s.q = 9; s.collier = 1; n.dire("Tu as repris la Perle ! Et ce gros nigaud de Krakoss voulait juste un collier... J'ai une idée : je lui envoie un beau collier de coquillages par poisson-facteur. Comme ça, il sera notre ami !", 12); O.bravo({ title: 'HÉROS D\'ATLANTIS !', text: '👑 La Perle est revenue, et Krakoss a enfin son collier', sub: 'Va lui dire bonjour dans son antre : il est gentil maintenant', color: '#ff9ad5' }, REG.PIECES.collier, 'Héros d\'Atlantis'); O.medaille('ocean-atlantis', 'Héros d\'Atlantis', '👑', 'Finir toutes les missions de la Reine Coralia'); }
      else n.dire("Atlantis te dit merci, Éclaireur. Reviens quand tu veux : tu es ici chez toi !");
    },
    parlerProf: function (n, O) {
      var s = this.s, q = s.q, k;
      if (q < 2) n.dire("Bloup ! Je suis le Professeur Bulle, inventeur. Va d'abord voir la Reine Coralia, au palais du grand dôme. Elle a besoin de toi !");
      else if (q === 2) { s.q = 3; n.dire("Bloup bloup ! Je fabrique un PROPULSEUR pour nager comme une fusée. Mais un crabe farceur a emporté mes 3 engrenages dans les jardins de corail, dehors, au sud. Tu me les rapportes ?", 12); O.popup({ title: 'MISSION : LES 3 ENGRENAGES', text: '⚙️ Cherche les 3 rayons dorés dans les jardins de corail, au sud de la cité', sub: 'Sors par le Sas du Jardin, tout au sud', color: '#ffd34d' }); O.sauver(); }
      else if (q === 3) {
        k = 3 - this.nb(s.eng);
        if (k > 0) n.dire("Il me manque encore " + k + (k > 1 ? " engrenages" : " engrenage") + ". Cherche les rayons dorés dans les jardins de corail, dehors, au sud de la cité.");
        else { s.q = 4; var neuf = O.donner('propulseur'); n.dire("Clic, clac, bloup ! Il marche ! " + (neuf ? "Voici ton PROPULSEUR : nage en regardant où tu veux aller, tu files comme un dauphin. " : "Tu as déjà un propulseur ? Alors prends ces pièces ! ") + "Le Capitaine Oursin t'attend à l'armurerie, tout à l'ouest.", 12); O.bravo({ title: neuf ? 'LE PROPULSEUR !' : 'LES 3 ENGRENAGES !', text: neuf ? '🚀 Sous l\'eau, tu nages maintenant presque 3 fois plus vite' : '⚙️ Le Professeur est ravi', sub: 'Le Capitaine Oursin t\'attend à l\'armurerie, à l\'ouest', color: '#7fe0ff' }, REG.PIECES.engrenages + (neuf ? 0 : REG.PIECES.propulseurDeja), 'Les engrenages du Professeur'); }
      }
      else { n.k = ((n.k || 0) % 3) + 1; n.dire(TXT.prof[n.k - 1]); }
    },
    parlerGarde: function (n, O) {
      var s = this.s, q = s.q, k;
      if (q < 4) n.dire("Halte ! Ah, c'est toi, l'Éclaireur. Ici, c'est l'armurerie. " + (q < 2 ? "Va d'abord voir la Reine, au palais." : "Va d'abord aider le Professeur Bulle, à l'est.") + " Tu peux regarder les armes sur les socles dorés.");
      else if (q === 4) { s.q = 5; s.med = 0; var neuf = donnerArme(O, 'harponAtl'); n.dire("Alerte ! Des méduses électriques ont envahi la cité ! " + (neuf ? "Prends ce Lance-Harpon : il tire droit et vite sous l'eau. " : "Tu as déjà un harpon, parfait. ") + "Chasse " + REG.MEDUSES + " méduses autour des dômes. Ne les touche pas, ça pique !", 12); O.popup({ title: 'MISSION : LES MÉDUSES', text: '⚡ Sors par un sas et chasse ' + REG.MEDUSES + ' méduses autour des dômes', sub: 'Tire avec le Lance-Harpon · ne les touche pas !', color: '#ff9ad5' }); O.sauver(); }
      else if (q === 5) {
        k = REG.MEDUSES - s.med;
        if (k > 0) n.dire("Encore " + k + (k > 1 ? " méduses" : " méduse") + " ! Elles flottent dehors, autour des dômes. Ne les touche pas, ça pique !");
        else { s.q = 6; var neuf2 = donnerArme(O, 'canonBulles', true); n.dire("Bravo, moussaillon ! " + (neuf2 ? "Voici le Canon à Bulles : il enferme les monstres dans une bulle qui remonte toute seule. Plop ! " : "") + "Maintenant, va voir la Reine. Elle a une mission très importante pour toi.", 11); O.bravo({ title: 'LES MÉDUSES SONT PARTIES !', text: neuf2 ? '🫧 Tu reçois le CANON À BULLES' : '🛡️ La cité est tranquille', sub: 'La Reine Coralia veut te parler', color: '#7fe0ff' }, REG.PIECES.meduses, 'L\'invasion des méduses'); }
      }
      else { n.k = ((n.k || 0) % 3) + 1; n.dire(TXT.garde[n.k - 1]); }
    },

    // ---------- les lampes-balises sur le fond : du Village Englouti à Atlantis, puis d'Atlantis à l'antre ----------
    construireBalises: function (O) {
      var K = O.K, L = this.balises = [], self = this, V = OC.lieuDe('village') || { x: 330, z: 410 };
      var ligne = function (ax, az, bx, bz, debut, fin, couleur) {
        var d = hyp(bx - ax, bz - az), n = max(1, rond((d - debut - fin) / 25));
        for (var i = 0; i <= n; i++) { var t = (debut + (d - debut - fin) * i / n) / d, x = bas(ax + (bx - ax) * t) + .5, z = bas(az + (bz - az) * t) + .5; if (OC.type(x, z) !== 1) continue; L.push({ x: x, z: z, c: couleur, m: null }); }
      };
      ligne(V.x, V.z, EX + 30, Z, 52, 0, 0x7fe0ff);
      ligne(RX - 20, Z, POI.entree.x, POI.entree.z, 0, 8, 0xc77dff);
      this.matBalise = {};
    },
    balise: function (O, b) {
      var K = O.K, g = new K.Group(), y = O.sol(b.x, b.z, 30, 0); if (y == null) y = OC.fond(b.x, b.z);
      K.Ln(g, [[.9, .3, .9, 0, .15, 0, 0xe8e4d8], [.6, .2, .6, 0, .4, 0, 0xd9a521], [.22, 2.2, .22, 0, 1.6, 0, 0xd9a521], [.7, .14, .7, 0, 2.75, 0, 0xd9a521], [.5, .1, .5, 0, 3.75, 0, 0xd9a521]]);
      var mat = this.matBalise[b.c] || (this.matBalise[b.c] = new K.Basic({ color: b.c })), l = new K.Mesh(this.geoBalise || (this.geoBalise = new K.Box(.5, .8, .5)), mat); l.position.y = 3.25; g.add(l);
      var h = K.beam(b.c, 7, .5); h.position.y = 3.6 + 3.5; g.add(h);
      g.position.set(b.x, y, b.z); O.racine.add(g); b.m = g;
    },

    sync: function (O) {
      var s = this.s, v = O.v, self = this; if (this.panne || !POI.ok) return;
      for (var i = 0; i < 4; i++) { var on = !!s.gen[i], G = POI.gen[i]; if (on) O.blocs(G.lampes); else O.blocs(G.lampes, v.OBSIDIAN); this.genM[i].m.visible = !on && s.q === 1; this.genM[i].b.visible = on; }
      if (this.engO) this.engO.forEach(function (o, n) { o.pris = false; });
      this.proto.visible = s.q < 4;
      if (this.kAmi) { this.kAmi.visible = !!s.vaincu; if (this.krakM.collier) this.krakM.collier.visible = !!s.collier; }
      var sv = O.game.saver; if (this.premier || (sv && sv.loading)) { this.premier = false; rendreArmes(O); }
      this.etalsMaj(O);
    },
    etalsMaj: function (O) {
      var s = this.s, P = O.game.player;
      this.etals.forEach(function (e) {
        var a = e.eq ? O.a(e.id) : !!s.armes[e.id], dansSac = !e.eq && P.items.indexOf(e.id) >= 0;
        e.etat = e.eq ? (a ? 0 : 1) : (dansSac ? 0 : a ? 2 : e.prix ? 1 : 3);   // 0 rien à faire, 1 à vendre, 2 à reprendre, 3 pas encore mérité
        e.m.visible = e.eq ? !a : !dansSac; e.et.visible = e.etat === 1 || e.etat === 3;
      });
    },

    // =====================================================================================
    update: function (dt, O) {
      if (this.panne) return;
      var g = O.game, pl = g.player, p = pl.pos, s = this.s, dC = hyp(p.x - X + 20, p.z - Z - 12), dA = hyp(p.x - AX, p.z - AZ), I = O.I;
      this.tic = (this.tic || 0) + 1;
      this.armesVie(dt, O);
      if (this.tic % 20 === 0) this.balisesVie(O, p);
      // la bouée
      var dB = hyp(p.x - X, p.z - Z); this.bouee.visible = dB < 320; this.colonne.visible = dB < 200;
      if (this.bouee.visible) { this.bouee.position.y = OC.MER + sin(O.t * 1.4) * .12; this.bouee.rotation.z = sin(O.t * 1.1) * .06; this.boueeLampe.visible = (O.t * 1.2) % 1 < .6; if (dB < 26 && p.y > OC.MER - 2.5 && !s.vu.bouee && I.mode === 'playing') { s.vu.bouee = 1; O.popup({ title: 'ATLANTIS EST JUSTE EN DESSOUS !', text: '🫧 Plonge sous la bouée (Maj) : le Grand Sas est le trou au sommet du dôme', sub: 'Dans les dômes, on respire. Pour ressortir : les sas avec des lampes bleues', color: '#ffe066', legendary: true }); } }
      // au sec dans la cité ?
      var cam = g.camera.position, sec = dC < 130 && (dedans(p.x, p.y + 1.5, p.z) || dedans(cam.x, cam.y, cam.z));
      if (sec !== this.auSec) { this.auSec = sec; g.applySky(.7); if (sec && !s.vu.cite) { s.vu.cite = 1; O.popup({ title: 'ATLANTIS, LA CITÉ SOUS LA MER', text: '🏛️ Ici on respire ! La Reine Coralia t\'attend au palais, au nord de la place', sub: 'Les tunnels de verre mènent à l\'atelier, au marché, à l\'armurerie et au jardin', color: '#7fe0ff', legendary: true }); O.sauver(); } }
      if (sec) { O.fauxFond.visible = false; O.cielCache(true); }
      this.cite.visible = dC < 240;
      if (dC < 150) this.citeVie(dt, O, p); else if (this.actif) this.citeQuitter(O);
      if (dA < 150 && !(OC.navire && OC.navire.mer)) this.antreVie(dt, O, p, dA); else if (this.antreActif) this.antreQuitter(O);
      this.merVie(dt, O);
    },

    balisesVie: function (O, p) {
      var L = this.balises; for (var i = 0; i < L.length; i++) { var b = L[i], d = abs(b.x - p.x) + abs(b.z - p.z); if (d < 110 && !b.m) this.balise(O, b); if (b.m) b.m.visible = d < 120; }
    },

    // les tirs en vol, les bulles, le propulseur
    armesVie: function (dt, O) {
      var g = O.game, pl = g.player, p = pl.pos, i, B = this.bulles;
      for (i = B.length - 1; i >= 0; i--) if (B[i].dead) { var b = B[i]._bu; if (b) { g.scene.remove(b.mesh); b.mesh.material.dispose(); B[i]._bu = null; } B.splice(i, 1); }
      var a = O.a('propulseur') && O.dansEau && !pl.vehicle, v = hyp(pl.vel.x, pl.vel.y, pl.vel.z);
      if (this.dos) this.dos.visible = !!a;
      if (a && v > 5) {
        if (alea() < dt * 26 && g.effects.puff) { var y = pl.yaw; this.v3 = this.v3 || new O.K.V3(); this.v3.set(p.x + sin(y) * .5 + (alea() - .5) * .3, p.y + .9 + (alea() - .5) * .3, p.z + cos(y) * .5 + (alea() - .5) * .3); g.effects.puff(this.v3, { n: 1, color: 0xe8faff, size: .16, grow: .3, life: .9, rise: 1.2, spread: .2, alpha: .75 }); }
        this.propT = (this.propT || 0) - dt; if (this.propT <= 0) { this.propT = .42; O.son('wave', { pitch: 2.6 + alea() * .3, vol: .13 }); }
        if (!this.s.vu.prop) { this.s.vu.prop = 1; O.toast('🚀 PROPULSEUR : regarde où tu veux aller et avance, tu files comme un dauphin !', '#7fe0ff', true); }
      }
    },

    // ---------- la vie de la cité ----------
    citeVie: function (dt, O, p) {
      var s = this.s, K = O.K, self = this, i, t = O.t, q = s.q; this.actif = true;
      // les générateurs
      for (i = 0; i < 4; i++) {
        var G = POI.gen[i], M2 = this.genM[i];
        if (M2.b.visible) M2.b.scale.setScalar(1 + sin(t * 3 + i) * .12);
        if (M2.m.visible) M2.m.position.y = 7.2 + sin(t * 3 + i) * .15;
        if (!s.gen[i] && q >= 1 && O.pres(G.x, G.y, G.z, 3.2, 4) && O.pressE('rallumer le générateur ⚡')) {
          s.gen[i] = 1; var k = this.nb(s.gen); O.eclat(G.gx, 5, G.gz, [0xffe066, 0xffffff, 0x7fe0ff], 40); O.son('gate'); O.game.effects.addShake(.2);
          O.toast('⚡ Générateur ' + k + ' / 4 rallumé !' + (k === 4 ? ' Retourne voir la Reine Coralia.' : ''), '#ffe066', true); O.sync(); O.sauver();
        }
      }
      // les étals du marché et les socles de l'armurerie
      for (i = 0; i < this.etals.length; i++) {
        var e = this.etals[i]; if (!e.m.visible) continue; e.m.rotation.y = t * 1.2 + i; e.m.position.y = e.p.y + .35 + sin(t * 2 + i) * .06;
        if (!e.etat || !O.pres(e.p.x, e.p.y - 1, e.p.z, 2.1, 3)) continue;
        if (e.etat === 3) { if (O.pressE('regarder ' + e.nom + ' 🔱')) O.toast('🔱 Le Trident se mérite : c\'est la Reine Coralia qui le donne aux héros', '#ffe066'); continue; }
        if (e.etat === 2) { if (O.pressE('reprendre ' + e.nom)) { donnerArme(O, e.id, true); O.son('pickup'); O.sync(); } continue; }
        if (O.pressE('acheter ' + e.nom + ' (' + e.prix + ' pièces)') && O.acheter(e.prix, e.nom)) {
          if (e.eq) { O.donner(e.id); O.popup({ title: e.nom.replace(/^l[ea] /, '').toUpperCase() + ' !', text: e.txt, sub: 'Merci, mon petit crabe !', color: '#7fe0ff', legendary: true }); } else donnerArme(O, e.id);
          O.son('victory'); O.eclat(e.p.x, e.p.y + .5, e.p.z, [0xffd34d, 0xffffff], 30); O.sync(); O.sauver();
        }
      }
      // la fontaine fait des bulles
      if (alea() < dt * 6) { var fa = alea() * TAU; O.bulles(X + .5 + cos(fa) * 2.4, 3.4, Z + .5 + sin(fa) * 2.4, 1); }
      // le bandeau de la mission en cours
      var txt = q === 1 ? '⚡ Générateurs <small>' + this.nb(s.gen) + ' / 4</small>' : q === 3 ? '⚙️ Engrenages <small>' + this.nb(s.eng) + ' / 3</small>' : q === 5 ? '🫧 Méduses chassées <small>' + min(s.med, REG.MEDUSES) + ' / ' + REG.MEDUSES + '</small>' : '';
      if (txt !== this.bandeau) { this.bandeau = txt; O.bandeau(txt); }
      // l'invasion des méduses
      this.meduses = this.meduses.filter(function (m) { return !m.dead; });
      if (q === 5 && s.med < REG.MEDUSES) { this.medT = (this.medT || 0) - dt; if (this.medT <= 0 && this.meduses.length < min(6, REG.MEDUSES - s.med + 1)) { this.medT = 1.2; this.meduse(O, p); } }
      else if (this.meduses.length && q !== 5) { this.meduses.forEach(function (m) { m.die(true); }); this.meduses = []; }
    },
    citeQuitter: function (O) { this.actif = false; if (this.bandeau) { this.bandeau = ''; O.bandeau(''); } this.meduses.forEach(function (m) { m.die(true); }); this.meduses = []; },

    meduse: function (O, p) {
      var K = O.K, self = this, a, r, x, y, z, n = 0;
      do { a = alea() * TAU; r = 12 + alea() * 16; x = p.x + cos(a) * r; z = p.z + sin(a) * r; y = 5 + alea() * 8; n++; } while (n < 12 && (dedans(x, y, z) || dedans(x, y - 2, z) || O.W.solid(x, y, z) || hyp(x - X + 20, z - Z - 12) > 95 || !OC.eau(x, y, z)));
      if (n >= 12) return;
      var g = new K.Group(), c = [0xff8ad0, 0xc08aff, 0x8ad0ff][bas(alea() * 3)];
      K.Ln(g, [[1.1, .5, 1.1, 0, 1.25, 0, c], [.8, .3, .8, 0, 1.6, 0, c], [1.2, .14, 1.2, 0, .98, 0, 0xffffff], [.14, .14, .04, -.24, 1.3, -.56, 0x1c1430], [.14, .14, .04, .24, 1.3, -.56, 0x1c1430]], 0, 0, 0, mat(K, 'meduse'));
      var fil = K.Ln(g, [[.1, .9, .1, -.35, -.45, -.3, c], [.1, 1, .1, .35, -.5, -.3, c], [.1, .8, .1, -.35, -.4, .3, c], [.1, 1, .1, .35, -.5, .3, c], [.12, .7, .12, 0, -.35, 0, 0xffffff]], 0, .95, 0, mat(K, 'meduse'));
      var e = O.ennemi({ type: 'meduseAtl', nom: 'Méduse électrique', hp: 40, w: .7, h: 1.8, aggro: 16, modele: g, x: x, y: y, z: z,
        update: function (e, dt, j) {
          var m = e.mem, d = hyp(j.pos.x - e.pos.x, j.pos.z - e.pos.z), dy = j.pos.y + .6 - e.pos.y;
          m.a = (m.a == null ? alea() * TAU : m.a) + dt * .4; var vx = cos(m.a) * .7, vz = sin(m.a) * .7, vy = sin(e.t * 1.3 + m.a) * .5;
          if (d < 13 && !dedans(j.pos.x, j.pos.y + 1, j.pos.z)) { vx = (j.pos.x - e.pos.x) / (d || 1) * 1.7; vz = (j.pos.z - e.pos.z) / (d || 1) * 1.7; vy = max(-1.2, min(1.2, dy)); }
          var nx = e.pos.x + vx * dt, ny = max(4.2, min(17, e.pos.y + vy * dt)), nz = e.pos.z + vz * dt;
          if (!O.W.solid(nx, ny + .9, nz) && !dedans(nx, ny + .9, nz)) { e.pos.x = nx; e.pos.y = ny; e.pos.z = nz; } else m.a += 1.5;
          e.model.rotation.y = Math.atan2(-vx, -vz); fil.scale.y = 1 + sin(e.t * 5) * .18; e.model.scale.y = 1 + sin(e.t * 5 + 1) * .07;
          m.cd = (m.cd || 0) - dt; if (d < 1.5 && abs(dy) < 1.9 && m.cd <= 0) { m.cd = 1.6; O.blesser(6, e.pos.x, e.pos.y, e.pos.z); O.eclat(e.pos.x, e.pos.y + 1, e.pos.z, [0xffff8a, 0xffffff], 12); O.toast('⚡ Bzzt ! La méduse pique : tire dessus de loin', '#ffd0a0'); }
        },
        mort: function (e) { if (self.s.q !== 5) return; self.s.med++; O.bulles(e.pos.x, e.pos.y + 1, e.pos.z, 8); if (self.s.med === REG.MEDUSES) { O.toast('🛡️ Toutes les méduses sont parties ! Retourne voir le Capitaine Oursin.', '#7fe0ff', true); O.son('victory'); O.sauver(); } } });
      e.def.miniboss = true; e.animate = function () { };   // protège de la bulle de la Lance à bulles du jeu (elle ne connaît pas nos monstres)
      this.meduses.push(e);
    }
  });

  // =====================================================================================
  //  4. KRAKOSS : les modèles (un tentacule = une chaîne de morceaux qui plient)
  // =====================================================================================
  var VIOLET = 0x9a48c0, VIOLET2 = 0xb86ae0, ROSE = 0xffc4e4, MATS = {};
  // des matières qui brillent un peu toutes seules : au fond de la mer tout est sombre, les monstres doivent rester lisibles
  function mat(K, nom) { if (!MATS[nom]) MATS[nom] = nom === 'yeux' ? new K.Basic({ vertexColors: true }) : new K.Lambert({ vertexColors: true, emissive: { krakoss: 0x6a2a8a, meduse: 0xc04a90, poulpe: 0xc0501a }[nom], emissiveIntensity: nom === 'krakoss' ? .6 : .5 }); return MATS[nom]; }
  function tentacule(K, parent, n, L, w0, w1) {
    var segs = [], p = parent;
    for (var i = 0; i < n; i++) { var w = w0 + (w1 - w0) * i / (n - 1), b = [[w, L + .05, w, 0, L / 2, 0, i % 2 ? VIOLET2 : VIOLET], [w * .5, .22, .1, 0, L * .3, -w / 2, ROSE], [w * .5, .22, .1, 0, L * .75, -w / 2, ROSE]]; if (i === n - 1) b.push([w * .6, .4, w * .6, 0, L + .15, 0, VIOLET2]); p = K.Ln(p, b, 0, i ? L : 0, 0, mat(K, 'krakoss')); segs.push(p); }
    return segs;
  }
  function modeleKrakoss(K) {
    var g = new K.Group(), o = { g: g, tent: [] }, i;
    // la tête : toute ronde, avec des joues roses et un petit sourire
    o.tete = K.Ln(g, [[6, 4.4, 5.6, 0, 4.6, 0, VIOLET], [5.2, 2.2, 5.2, 0, 7.6, .5, VIOLET], [4, 1.5, 4.2, 0, 9.2, 1, VIOLET2], [2.4, .9, 2.6, 0, 10.3, 1.4, VIOLET2], [6.4, 1.2, 6, 0, 2.6, 0, VIOLET2],
      [.9, .5, .2, -2.3, 3.9, -2.85, 0xff8ac0], [.9, .5, .2, 2.3, 3.9, -2.85, 0xff8ac0], [1.5, .22, .2, 0, 3.3, -2.85, 0x3a1450], [.24, .3, .2, -.8, 3.5, -2.85, 0x3a1450], [.24, .3, .2, .8, 3.5, -2.85, 0x3a1450],
      [1.1, .8, .9, -1.9, 8.9, -1.2, VIOLET2], [1.1, .8, .9, 1.9, 8.9, -1.2, VIOLET2], [1.3, .3, .3, 0, 6.2, -2.9, 0xd9a521], [.3, 1.3, .3, -.75, 6.85, -2.9, 0xd9a521], [.3, 1.3, .3, .75, 6.85, -2.9, 0xd9a521], [1.3, .3, .3, 0, 7.5, -2.9, 0xd9a521]], 0, 0, 0, mat(K, 'krakoss'));
    o.yeux = [-1, 1].map(function (s) { var y = new K.Group(); K.Ln(y, [[1.7, 1.9, .3, 0, 0, 0, 0xffffff], [1.9, .3, .34, 0, 1.05, 0, VIOLET2]], 0, 0, 0, mat(K, 'yeux')); var pu = K.Ln(y, [[.8, .9, .2, 0, 0, 0, 0x14101c], [.26, .26, .22, .18, .2, -.02, 0xffffff]], 0, 0, -.18, mat(K, 'yeux')); y.position.set(s * 1.75, 5.2, -2.9); g.add(y); return { g: y, p: pu }; });
    o.perle = new K.Mesh(new K.Sphere(.62, 14, 10), new K.Basic({ color: 0xfff4ff })); o.perle.position.set(0, 6.85, -3.05); g.add(o.perle);
    o.halo = new K.Mesh(new K.Sphere(1.05, 12, 8), new K.Basic({ color: 0xff9ad5, transparent: true, opacity: .28, depthWrite: false })); o.halo.position.copy(o.perle.position); g.add(o.halo);
    // le collier de coquillages (quand il est devenu gentil)
    o.collier = new K.Group(); var cb = []; for (i = 0; i < 9; i++) { var a = (i - 4) / 4 * 1.25; cb.push([.5, .5, .3, sin(a) * 3.1, 2.5 - cos(a) * .5, -cos(a) * 3 - .1, i % 2 ? 0xffe9c0 : 0xff9ad5]); } cb.push([.8, .8, .3, 0, 1.6, -3.15, 0xffd34d]); K.Ln(o.collier, cb, 0, 0, 0, mat(K, 'yeux')); o.collier.visible = false; g.add(o.collier);
    for (i = 0; i < 8; i++) { var an = (i + .5) / 8 * TAU, r = new K.Group(), piv = new K.Group(); r.position.set(sin(an) * 2.5, 1.4, cos(an) * 2.5); r.rotation.y = an + PI; r.add(piv); g.add(r); o.tent.push({ r: r, piv: piv, s: tentacule(K, piv, 4, 2.3, 1.25, .45), a: an }); }
    return o;
  }
  // l'animation de Krakoss : ses bras ondulent, ses yeux suivent le héros, la perle brille
  function animerKrakoss(o, t, fache, regard) {
    for (var i = 0; i < o.tent.length; i++) { var T = o.tent[i], ph = t * (fache ? 2.4 : 1.3) + i * .8; T.piv.rotation.x = -1.25 + sin(ph) * .16; for (var j = 1; j < T.s.length; j++) T.s[j].rotation.x = .42 + sin(ph - j * .7) * (fache ? .4 : .26); T.s[1].rotation.z = sin(ph * .7 + i) * .2; }
    var k = 1 + sin(t * 5) * .12; o.perle.scale.setScalar(k); o.halo.scale.setScalar(1 + sin(t * 5 + 1) * .2);
    for (i = 0; i < 2; i++) { o.yeux[i].p.position.x = (regard ? regard[0] : 0) * .32; o.yeux[i].p.position.y = (regard ? regard[1] : 0) * .3; o.yeux[i].g.scale.y = (t * .37 + i * .01) % 1 > .96 ? .15 : 1; }
    o.tete.scale.y = 1 + sin(t * 1.6) * .025;
  }

  // =====================================================================================
  //  5. KRAKOSS, LE BOSS DANS SON ANTRE
  // =====================================================================================
  M.antreVie = function (dt, O, p, dA) {
    var s = this.s, K = O.K, t = O.t, i, self = this; this.antreActif = true;
    // les bulles d'air qui montent du sol : on y reprend son souffle
    var E = POI.events, dedansBulle = false;
    for (i = 0; i < E.length; i++) {
      var q = E[i], d = hyp(p.x - q.x, p.z - q.z); this.eventM[i].visible = d < 90;
      if (d < 70 && alea() < dt * 7) O.bulles(q.x + (alea() - .5) * 1.2, q.y + .3 + alea() * 2, q.z + (alea() - .5) * 1.2, 1);
      if (d < 2.3 && p.y < q.y + 10 && O.teteSousEau) dedansBulle = true;
    }
    if (dedansBulle) { O.bulleAir = .35; if (!this.bulleDit) { this.bulleDit = 1; O.toast('🫧 Des bulles d\'air ! Reste dedans pour reprendre ton souffle', '#bff4ff', true); } }
    if (s.vaincu) {
      var kg = this.krakM.g, ca = Math.atan2(-(p.x - AX), -(p.z - AZ)); this.kYaw = this.kYaw == null ? ca : this.kYaw + Math.atan2(sin(ca - this.kYaw), cos(ca - this.kYaw)) * min(1, dt * 1.5); kg.rotation.y = this.kYaw; kg.position.y = 3.4 + sin(t * .9) * .3;
      animerKrakoss(this.krakM, t, false, [0, max(-1, min(1, (p.y - 8) / 8))]); if (this.boss) this.bossRanger(O);
      if (dA < 17 && !O.game.player.vehicle && O.pressE('parler à Krakoss 🐙')) { this.kAmi.parle(this.kAmi); O.sync(); }
      return;
    }
    if (dA < 75 && !this.boss) this.bossNaitre(O);
    if (this.boss && dA > 120) { this.bossRanger(O); return; }
    this.combat = !!this.boss && dA < 40;
    if (this.boss && dA < 60 && !this.introK) { this.introK = 1; O.popup({ title: 'KRAKOSS !', text: '🐙 Vise la PERLE qui brille sur son front : c\'est son point faible !', sub: 'Les ronds rouges annoncent ses coups · respire dans les bulles d\'air qui montent du sol', color: '#c77dff', legendary: true }); O.son('roar', { pitch: .7 }); }
    if (this.boss) { this.barreT = (this.barreT || 0) - dt; if (this.barreT <= 0) { this.barreT = .3; if (dA < 66) K.emit('hud:boss', { hp: max(0, this.boss.hp), max: this.boss.hpMax, name: '🐙 KRAKOSS' }); else K.emit('hud:boss', { hide: true }); } }
    this.frappesVie(dt, O, p);
  };
  M.antreQuitter = function (O) { this.antreActif = false; this.combat = false; if (this.boss) this.bossRanger(O); for (var i = 0; i < this.eventM.length; i++) this.eventM[i].visible = false; };
  M.bossRanger = function (O) {
    var b = this.boss; if (!b) return; this.kHp = b.dead ? null : b.hp; this.boss = null; this.combat = false;
    if (!b.dead) b.die(true); if (this.perleE && !this.perleE.dead) this.perleE.die(true);
    this.poulpes.forEach(function (e) { if (!e.dead) e.die(true); }); this.poulpes = [];
    (this.frappes || []).forEach(function (f) { f.g.visible = false; f.rond.visible = false; f.ph = 0; });
    O.K.emit('hud:boss', { hide: true });
  };
  M.bossNaitre = function (O) {
    var K = O.K, self = this, R = REG.KRAKOSS, o = modeleKrakoss(K), yaw0 = Math.atan2(-ENT[0], -ENT[1]);
    // la perle : une petite cible à part, devant le front (elle compte bien plus que le corps)
    this.perleE = O.ennemi({ type: 'perleKrakoss', nom: 'La Perle', hp: 1e6, w: 1.05, h: 2, aggro: 0, modele: new K.Group(), x: AX, y: 9, z: AZ,
      touche: function (e, n) { e.hp = 1e6; var b = self.boss; if (!b || b.dead) return; self.viaPerle = true; b.damage(n * R.perle); self.viaPerle = false; O.eclat(e.pos.x, e.pos.y + 1, e.pos.z, [0xffffff, 0xff9ad5, 0xffe066], 10); b.mem.aie = .5; if (!self.perleDit) { self.perleDit = 1; O.toast('💥 En plein dans la perle ! Continue !', '#ff9ad5', true); } } });
    this.perleE.def.miniboss = true; this.perleE.animate = function () { };
    var b = this.boss = O.ennemi({ type: 'krakoss', nom: 'Krakoss', hp: R.hp, w: 2.7, h: 9.5, aggro: 90, boss: true, modele: o.g, x: AX + .5, y: 3.4, z: AZ + .5,
      touche: function (e, n) { if (!self.viaPerle) { e.hp += n * (1 - R.corps); self.corpsN = (self.corpsN || 0) + 1; if (self.corpsN === 12 || self.corpsN === 60) O.toast('🐙 Son corps est tout mou, ça ne lui fait presque rien : vise la PERLE sur son front !', '#ffd0a0', true); } },
      update: function (e, dt, j) { self.bossVie(e, dt, j, O, o); },
      mort: function (e) { self.bossVaincu(O, e); } });
    b.def.miniboss = true; b.animate = function () { }; b.geant = true;
    if (this.kHp != null) b.hp = max(1, min(R.hp, this.kHp));
    b.mem.yaw = yaw0; b.mem.o = o; b.mem.frappe = 3; b.mem.encre = 4; b.mem.poulpe = 5; b.mem.ph = 0;
    if (!this.frappes) this.frappesInit(O);
  };
  M.bossVie = function (e, dt, j, O, o) {
    var m = e.mem, R = REG.KRAKOSS, p = j.pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = hyp(dx, dz), self = this, i;
    e.pos.y = 3.4 + sin(e.t * .9) * .35;
    var cible = Math.atan2(-dx, -dz), da = Math.atan2(sin(cible - m.yaw), cos(cible - m.yaw)); m.yaw += da * min(1, dt * 1.6); o.g.rotation.y = m.yaw;
    var ph = e.hp > e.hpMax * .66 ? 1 : e.hp > e.hpMax * .33 ? 2 : 3;
    m.aie = max(0, (m.aie || 0) - dt);
    animerKrakoss(o, e.t, ph === 3 || m.aie > 0, [max(-1, min(1, da * 2)), max(-1, min(1, (p.y - e.pos.y - 5.5) / 8))]);
    if (m.aie > 0) { o.yeux[0].g.scale.y = o.yeux[1].g.scale.y = .25; o.g.rotation.z = sin(e.t * 30) * .03; } else o.g.rotation.z = 0;
    // la perle suit le front
    var fx = -sin(m.yaw), fz = -cos(m.yaw), pe = this.perleE; if (pe && !pe.dead) pe.pos.set(e.pos.x + fx * 3.5, e.pos.y + 5.85, e.pos.z + fz * 3.5);
    if (d > REG.KRAKOSS.arene || O.I.mode !== 'playing') return;
    if (ph !== m.ph) {
      if (m.ph) { O.son('roar', { pitch: ph === 2 ? .8 : .6 }); O.game.effects.addShake(.5); O.toast(ph === 2 ? '🐙 Krakoss se fâche : il crache des boules d\'encre ! Elles sont lentes, nage sur le côté' : '🐙 Krakoss appelle ses petits poulpes ! Tiens bon, il est presque battu', '#c77dff', true); O.eclat(e.pos.x, e.pos.y + 5, e.pos.z, [0x4a1a80, 0xc77dff, 0xffffff], 50); }
      m.ph = ph;
    }
    // 1. les coups de tentacules, annoncés par un rond rouge
    m.frappe -= dt;
    if (m.frappe <= 0) { m.frappe = ph === 1 ? 3.4 : ph === 2 ? 3 : 2.4; this.frappe(O, p.x + j.vel.x * .35, p.z + j.vel.z * .35, 0); if (ph === 3) this.frappe(O, p.x + j.vel.x * 1.1 + (alea() - .5) * 5, p.z + j.vel.z * 1.1 + (alea() - .5) * 5, .35); }
    // 2. les boules d'encre, lentes
    if (ph >= 2) { m.encre -= dt; if (m.encre <= 0) { m.encre = ph === 2 ? 5.2 : 4.2; var by = e.pos.y + 3.4, bx = e.pos.x + fx * 3.2, bz = e.pos.z + fz * 3.2, ty = p.y + 1 - by; for (i = -1; i <= 1; i++) { var a = Math.atan2(dx, dz) + i * .3; O.tir({ x: bx, y: by, z: bz, dx: sin(a) * d, dy: ty, dz: cos(a) * d, vitesse: 7.5, dmg: R.encre, ennemi: true, taille: .62, couleur: 0x5a1f9a, vie: 7 }); } O.son('chomp', { pitch: .6 }); O.eclat(bx, by, bz, [0x4a1a80, 0x2a1040], 14); } }
    // 3. les petits poulpes
    if (ph === 3) { m.poulpe -= dt; this.poulpes = this.poulpes.filter(function (q) { return !q.dead; }); if (m.poulpe <= 0 && this.poulpes.length < 4) { m.poulpe = 8; this.poulpe(O, e, 1); this.poulpe(O, e, -1); } }
  };
  M.poulpe = function (O, boss, cote) {
    var K = O.K, g = new K.Group(), yaw = boss.mem.yaw, x = boss.pos.x + cos(yaw) * cote * 5, z = boss.pos.z - sin(yaw) * cote * 5;
    K.Ln(g, [[.9, .8, .9, 0, .8, 0, 0xff8a5a], [.7, .4, .7, 0, 1.3, .1, 0xff8a5a], [.26, .3, .06, -.22, .85, -.46, 0xffffff], [.26, .3, .06, .22, .85, -.46, 0xffffff], [.12, .14, .06, -.22, .83, -.49, 0x14101c], [.12, .14, .06, .22, .83, -.49, 0x14101c]], 0, 0, 0, mat(K, 'poulpe'));
    var bras = K.Ln(g, [[.16, .6, .16, -.3, -.3, -.3, 0xff6a3a], [.16, .6, .16, .3, -.3, -.3, 0xff6a3a], [.16, .6, .16, -.3, -.3, .3, 0xff6a3a], [.16, .6, .16, .3, -.3, .3, 0xff6a3a]], 0, .5, 0, mat(K, 'poulpe'));
    var e = O.ennemi({ type: 'poulpeKrakoss', nom: 'Petit poulpe', hp: 34, w: .6, h: 1.5, aggro: 40, modele: g, x: x, y: 4, z: z,
      update: function (e, dt, j) {
        var dx = j.pos.x - e.pos.x, dy = j.pos.y + .5 - e.pos.y, dz = j.pos.z - e.pos.z, d = hyp(dx, dy, dz) || 1, m = e.mem, v = m.recul > 0 ? -3 : hyp(j.pos.x - AX, j.pos.z - AZ) > 40 ? 0 : 3.3; m.recul = (m.recul || 0) - dt;
        var nx = e.pos.x + dx / d * v * dt, ny = max(2.2, e.pos.y + dy / d * v * dt), nz = e.pos.z + dz / d * v * dt; if (!O.W.solid(nx, ny + .6, nz)) { e.pos.x = nx; e.pos.y = ny; e.pos.z = nz; }
        e.model.rotation.y = Math.atan2(-dx, -dz); bras.scale.y = 1 + sin(e.t * 9) * .3;
        if (d < 1.4 && m.recul <= 0) { m.recul = 1.4; O.blesser(REG.KRAKOSS.poulpe, e.pos.x, e.pos.y, e.pos.z); }
      } });
    e.def.miniboss = true; e.animate = function () { }; this.poulpes.push(e); O.bulles(x, 4, z, 6);
  };
  // les tentacules qui jaillissent du sol : 3 modèles réutilisés, avec chacun son rond rouge d'annonce
  M.frappesInit = function (O) {
    var K = O.K; this.frappes = [];
    for (var i = 0; i < 3; i++) {
      var g = new K.Group(), segs = tentacule(K, g, 5, 2.6, 1.5, .5); g.visible = false; O.game.scene.add(g);
      var rond = new K.Group(), an = new K.Mesh(new K.Tore(2.4, .16, 6, 28), new K.Basic({ color: 0xff3a3a, transparent: true, opacity: .9, depthWrite: false })); an.rotation.x = PI / 2; rond.add(an);
      var di = new K.Mesh(new K.Cyl(2.4, 2.4, .06, 24), new K.Basic({ color: 0xff3a3a, transparent: true, opacity: .25, depthWrite: false })); rond.add(di);
      var col = K.beam(0xff5a5a, 13, .3); rond.add(col); rond.visible = false; O.game.scene.add(rond);
      this.frappes.push({ g: g, s: segs, rond: rond, di: di, ph: 0, t: 0, x: 0, z: 0, y: 2 });
    }
  };
  M.frappe = function (O, x, z, retard) {
    var F = this.frappes, f = null; for (var i = 0; i < F.length; i++) if (!F[i].ph) { f = F[i]; break; } if (!f) return;
    var d = hyp(x - AX, z - AZ); if (d > 29) { x = AX + (x - AX) / d * 29; z = AZ + (z - AZ) / d * 29; }
    f.ph = 1; f.t = -(retard || 0); f.x = x; f.z = z; f.y = (O.sol(x, z, 12, 0) || 2); f.rond.position.set(x, f.y + .08, z); f.rond.visible = true; f.g.position.set(x, f.y - 14, z); f.g.rotation.y = alea() * TAU; f.touche = false;
  };
  M.frappesVie = function (dt, O, p) {
    var F = this.frappes; if (!F) return;
    for (var i = 0; i < F.length; i++) {
      var f = F[i]; if (!f.ph) continue; f.t += dt;
      if (f.ph === 1) {   // l'annonce : 1,3 seconde
        var k = max(0, f.t / 1.3); f.di.scale.set(k, 1, k); f.rond.visible = f.t >= 0 && (f.t < .9 || (f.t * 14 % 1) < .6);
        if (f.t >= 1.3) { f.ph = 2; f.t = 0; f.rond.visible = false; f.g.visible = true; O.son('slam', { pitch: .8, vol: .7 }); O.bulles(f.x, f.y + 1, f.z, 14); }
      } else if (f.ph === 2) {   // le tentacule jaillit
        var h = min(1, f.t / .2); f.g.position.y = f.y - 14 + 13.2 * h; for (var j = 1; j < f.s.length; j++) f.s[j].rotation.x = sin(f.t * 9 + j) * .14 * h; f.s[0].rotation.z = sin(f.t * 7) * .06;
        if (!f.touche && f.t > .1 && hyp(p.x - f.x, p.z - f.z) < 2.7 && p.y < f.y + 12.5 && p.y > f.y - 2) { f.touche = true; O.blesser(REG.KRAKOSS.frappe, f.x, p.y, f.z); O.game.effects.addShake(.4); }
        if (f.t > .9) { f.ph = 3; f.t = 0; }
      } else {   // il redescend
        f.g.position.y = f.y - .8 - f.t * 22; if (f.t > .65) { f.ph = 0; f.g.visible = false; }
      }
    }
  };
  M.bossVaincu = function (O, e) {
    var s = this.s, self = this, R = REG; s.vaincu = 1; if (s.q === 7) s.q = 8; this.kHp = null; this.combat = false;
    if (this.perleE && !this.perleE.dead) this.perleE.die(true); this.poulpes.forEach(function (q) { if (!q.dead) { O.bulles(q.pos.x, q.pos.y, q.pos.z, 8); q.die(true); } }); this.poulpes = [];
    (this.frappes || []).forEach(function (f) { f.g.visible = false; f.rond.visible = false; f.ph = 0; });
    this.boss = null; O.K.emit('hud:boss', { hide: true }); O.game.effects.addShake(.8); O.soigner();
    for (var i = 0; i < 6; i++) O.bulles(AX + (alea() - .5) * 8, 4 + i * 1.5, AZ + (alea() - .5) * 8, 12);
    O.relique('perle');
    O.game.later(5, function () { O.bravo({ title: 'KRAKOSS EST BATTU !', text: '🐙 « Aïe ! Pardon... Je voulais juste un joli collier ! »', sub: (s.q >= 8 ? 'Retourne voir la Reine Coralia à Atlantis' : 'La Reine Coralia, à Atlantis, sera fière de toi'), color: '#c77dff' }, R.PIECES.krakoss, 'Krakoss'); O.medaille('ocean-krakoss', 'Dompteur de Kraken', '🐙', 'Reprendre la Perle d\'Atlantis à Krakoss'); });
    O.sync(); O.sauver();
  };

  // =====================================================================================
  //  6. KRAKOSS EN MER : ses tentacules géants sortent de l'eau autour du bateau (au large, au sud)
  // =====================================================================================
  M.merInit = function (O) {
    var K = O.K, R = REG.MER; this.mer = { st: 0, t: R.premiere[0] + alea() * (R.premiere[1] - R.premiere[0]), tent: [], cx: 0, cz: 0, verif: 0, ok: false };
    var o = this.ombre = new K.Mesh(new K.Cyl(1, 1, .05, 22), new K.Basic({ color: 0x1a0a2e, transparent: true, opacity: .5, depthWrite: false })); o.visible = false; o.renderOrder = 1; O.racine.add(o);
  };
  // l'endroit est-il bon pour une attaque ? (au large, au sud, loin des côtes, des ports, des îles et de la bouée d'Atlantis)
  M.merLibre = function (x, z) {
    var R = REG.MER; if (OC.navire && OC.navire.mer || z < R.zMin || hyp(x, z) > OC.REG.RAYON - 60 || hyp(x - X, z - Z) < 60) return false;
    if (OC.type(x, z) !== 1 || OC.fond(x, z) > R.fondMax) return false;
    for (var i = 0; i < 8; i++) { var a = i / 8 * TAU, px = x + cos(a) * 70, pz = z + sin(a) * 70; if (OC.type(px, pz) !== 1 || OC.fond(px, pz) > 14) return false; }
    return true;
  };
  M.merVie = function (dt, O) {
    var m = this.mer, g = O.game, pl = g.player, vh = pl.vehicle, R = REG.MER, s = this.s, self = this, K = O.K; if (!m) return;
    var enBateau = !!(vh && vh.marin && !vh.etanche), q = enBateau ? vh.pos : pl.pos;
    if (m.st === 0) {
      m.verif -= dt; if (m.verif <= 0) { m.verif = .7; m.ok = enBateau && O.I.mode === 'playing' && this.merLibre(q.x, q.z); }
      if (!m.ok) return; m.t -= dt; if (m.t > 0) return;
      m.st = 1; m.t = 0; m.cx = q.x; m.cz = q.z; m.ami = !!s.vaincu; this.ombre.visible = true; this.ombre.scale.set(1, 1, 1);
      if (!m.ami) { O.son('roar', { pitch: .5, vol: .5 }); if (!s.vu.mer) { s.vu.mer = 1; O.popup({ title: 'UNE OMBRE GÉANTE...', text: '🐙 C\'est KRAKOSS ! Ses tentacules vont sortir de l\'eau : avance pour les éviter, ou tire dessus !', sub: 'Les ronds rouges montrent où ils vont taper', color: '#c77dff' }); } else O.toast('🐙 Krakoss rôde sous ton bateau... Attention aux tentacules !', '#c77dff', true); }
      return;
    }
    m.t += dt;
    if (m.st === 1) {   // l'ombre grandit sous le bateau, des bulles montent
      var k = min(1, m.t / 2.6); m.cx += (q.x - m.cx) * min(1, dt * 1.5); m.cz += (q.z - m.cz) * min(1, dt * 1.5);
      this.ombre.position.set(m.cx, OC.MER - .5, m.cz); this.ombre.scale.set(3 + k * 7, 1, 3 + k * 5); this.ombre.material.opacity = .2 + k * .4;
      if (alea() < dt * 16) { var a = alea() * TAU, r = alea() * 8; O.bulles(m.cx + cos(a) * r, OC.MER + .1, m.cz + sin(a) * r, 1); }
      if (m.t > 2.8) {
        if (!enBateau || hyp(q.x - m.cx, q.z - m.cz) > 30) { this.merFin(O, false); return; }
        m.st = 2; m.t = 0; m.repousses = 0; m.touches = 0; var n = m.ami ? 1 : R.tentacules, a0 = alea() * TAU;
        for (var i = 0; i < n; i++) this.merTentacule(O, m.cx + cos(a0 + i / n * TAU) * (m.ami ? 11 : 8.5), m.cz + sin(a0 + i / n * TAU) * (m.ami ? 11 : 8.5), 2.6 + i * .8, m.ami);
        O.son('wave', { pitch: .6 }); if (m.ami) O.toast('🐙 Krakoss te fait coucou avec son tentacule !', '#ff9ad5', true);
      }
      return;
    }
    // les tentacules vivent leur vie (voir merTentacule) ; quand ils ont tous replongé, c'est fini
    this.ombre.material.opacity = max(0, this.ombre.material.opacity - dt * .1);
    var fini = true; for (var j = 0; j < m.tent.length; j++) if (!m.tent[j].mem.fini) fini = false;
    if (fini || m.t > 14 || hyp(q.x - m.cx, q.z - m.cz) > 110) this.merFin(O, fini && !m.ami);
  };
  M.merFin = function (O, bravo) {
    var m = this.mer, R = REG.MER, s = this.s;
    m.tent.forEach(function (e) { if (e.mem.rond) { O.racine.remove(e.mem.rond); } if (!e.dead) e.die(true); }); m.tent = []; this.ombre.visible = false; m.st = 0; m.verif = 0;
    m.t = (m.ami ? 2 : 1) * (R.pause[0] + alea() * (R.pause[1] - R.pause[0]));
    if (bravo) { if (m.repousses >= 2 && s.mer < 5) { s.mer++; O.toast('💪 Bien joué ! Krakoss replonge en boudant. ' + O.payer(R.tentacules, 'Tentacules repoussés'), '#7fe0ff', true); } else if (!m.touches) O.toast('🌊 Ouf ! Les tentacules ont replongé. Krakoss boude au fond de la mer.', '#7fe0ff'); }
  };
  M.merTentacule = function (O, x, z, delai, ami) {
    var K = O.K, self = this, m = this.mer, R = REG.MER, g = new K.Group(), piv = new K.Group(); g.add(piv); var segs = tentacule(K, piv, 5, 2.1, 1.5, .5), L = 10.5;
    var rond = null; if (!ami) { rond = new K.Mesh(new K.Tore(2.5, .22, 6, 26), new K.Basic({ color: 0xff3a3a, transparent: true, opacity: .9, depthWrite: false })); rond.rotation.x = PI / 2; rond.visible = false; O.racine.add(rond); }
    var e = O.ennemi({ type: 'tentKrakoss', nom: 'Tentacule de Krakoss', hp: 1e6, w: 1.1, h: 9, aggro: 0, modele: g, x: x, y: OC.MER - 12, z: z,
      touche: function (e, n) { e.hp = 1e6; var mm = e.mem; if (mm.fuit || ami) return; mm.pv -= n; if (mm.pv <= 0) { mm.fuit = true; mm.ph = 4; mm.t = 0; e.untargetable = true; m.repousses++; O.bulles(e.pos.x, OC.MER, e.pos.z, 12); O.son('chomp', { pitch: 1.4 }); if (rond) rond.visible = false; } },
      update: function (e, dt, j) {
        var mm = e.mem, vh = j.vehicle, q = vh ? vh.pos : j.pos; mm.t += dt;
        var cible = Math.atan2(-(q.x - e.pos.x), -(q.z - e.pos.z)), ond = function (amp, v) { for (var i = 1; i < segs.length; i++) segs[i].rotation.x = sin(e.t * v - i * .8) * amp; };
        if (mm.ph === 0) {   // il sort de l'eau
          e.pos.y = OC.MER - 12 + min(1, mm.t / 1.1) * 10.6; ond(.16, 4); mm.yaw = cible; g.rotation.y = mm.yaw; if (alea() < dt * 20) O.bulles(e.pos.x + (alea() - .5) * 2, OC.MER + .1, e.pos.z + (alea() - .5) * 2, 1);
          if (mm.t > 1.1) { mm.ph = 1; mm.t = 0; }
        } else if (mm.ph === 1) {   // il se balance et vise (le rond rouge suit le bateau, puis se fige)
          ond(.2, 3.2); piv.rotation.x = .12 + sin(e.t * 2.4) * .1;
          if (ami) { piv.rotation.z = sin(e.t * 5) * .35; if (mm.t > 4) { mm.ph = 4; mm.t = 0; } return; }
          var reste = delai - mm.t; if (reste > .85) { var da = Math.atan2(sin(cible - mm.yaw), cos(cible - mm.yaw)); mm.yaw += da * min(1, dt * 4); mm.d = min(L - .8, max(3, hyp(q.x - e.pos.x, q.z - e.pos.z))); }
          g.rotation.y = mm.yaw; mm.tx = e.pos.x - sin(mm.yaw) * mm.d; mm.tz = e.pos.z - cos(mm.yaw) * mm.d;
          rond.visible = reste < 1.7 && (reste > .85 || (mm.t * 12 % 1) < .6); rond.position.set(mm.tx, OC.MER + .12, mm.tz);
          if (reste <= 0) { mm.ph = 2; mm.t = 0; }
        } else if (mm.ph === 2) {   // il s'abat
          var k = min(1, mm.t / .26); piv.rotation.x = .2 - k * k * 1.72; ond(.05, 2);
          if (k >= 1) {
            mm.ph = 3; mm.t = 0; rond.visible = false; var fx = -sin(mm.yaw), fz = -cos(mm.yaw);
            for (var i = 2; i <= 10; i += 2) O.eclat(e.pos.x + fx * i, OC.MER + .3, e.pos.z + fz * i, [0xffffff, 0x9fdcff, 0x3aa6e6], 12);
            O.son('slam', { pitch: .7 }); O.son('wave', { pitch: .8 });
            var dq = OC.outils.dSeg(q.x, q.z, e.pos.x, e.pos.z, e.pos.x + fx * L, e.pos.z + fz * L);
            if (dq < 2.9 && abs(q.y - OC.MER) < 4) { m.touches++; O.blesser(R.degats, e.pos.x, q.y, e.pos.z); O.game.effects.addShake(.6); if (vh && vh.vel) { vh.vel.x += fx * 3; vh.vel.z += fz * 3; } O.toast('💥 SPLASH ! Un tentacule a tapé ton bateau. Avance pour éviter les ronds rouges !', '#ffd0a0'); }
            else if (hyp(q.x - e.pos.x, q.z - e.pos.z) < 40) O.game.effects.addShake(.25);
          }
        } else if (mm.ph === 3) { if (mm.t > 1) { mm.ph = 4; mm.t = 0; } }
        else {   // il replonge
          e.pos.y -= dt * 8; piv.rotation.x += (0 - piv.rotation.x) * min(1, dt * 2); ond(.3, 6); if (alea() < dt * 14) O.bulles(e.pos.x, OC.MER + .1, e.pos.z, 1);
          if (mm.t > 1.5) { mm.fini = true; e.untargetable = true; g.visible = false; }
        }
      } });
    e.mem.ph = 0; e.mem.t = 0; e.mem.pv = R.pvTentacule; e.mem.yaw = 0; e.mem.d = 6; e.mem.rond = rond; e.def.miniboss = true; e.animate = function () { }; e.geant = true; if (ami) { e.untargetable = true; e.amical = true; }
    m.tent.push(e);
  };

  // pour les essais : MCOcean.cite
  OC.cite = { REG: REG, M: M, poi: function () { return POI; }, dedans: dedans, ARMES: ARMES, donnerArme: function (id) { return donnerArme(OC.j, id); } };

  /* FAIT : Atlantis (5 dômes, tunnels, 4 sas + le Grand Sas du sommet, 4 tours, statue, palais), 7 habitants, 5 missions,
     Bouteille + Propulseur (mission ou marché), 3 armes (mission ou armurerie), balises, Krakoss en mer, Krakoss le boss, Krakoss gentil.
     RESTE / FRAGILE : voir le rapport de l'agent. */
})();
