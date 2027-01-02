/* MEGA CHOOPS - PRISON ET MENU « TOUT POSER » (2 janvier 2027)
   1. Grilles, grande grille et porte de prison : trois meubles de plus (ils se posent, s'enregistrent et se partagent comme les autres).
   2. Menotter un zombie affaibli ([E]), l'emmener, l'enfermer. Un prisonnier reste là, même après avoir quitté le jeu. Si la porte reste ouverte, il s'échappe.
   3. Le menu « Tout poser » (touche P, ou 📦 au doigt) : avion, hélicoptère, voiture, zombie, grille, prison toute prête... ou une demande écrite : « 3 zombies ».
   Une cellule est « fermée » quand un zombie ne peut pas en sortir à pied : n'importe quels blocs comptent, pas seulement les grilles.
   État partagé à plusieurs : des listes de mots « numéro;sorte;x;y;z » qui ne font que grandir (captifs, sortis, engins, ranges).
   Branché dans jouer/index.html par outils/brancher-prison.py, après assaut.js et AVANT le jeu. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var hyp = Math.hypot, min = Math.min, max = Math.max, abs = Math.abs, bas = Math.floor, rnd = Math.random, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  var tel = false; try { tel = matchMedia('(pointer: coarse)').matches; } catch (e) { }

  // ---------- réglages ----------
  var REG = {
    FAIBLE: .32,                  // part de vie sous laquelle on peut menotter un zombie
    PRES: 3.4,                    // distance pour menotter
    CORDE: 3,                     // zombies menottés en même temps
    PRISONNIERS: tel ? 8 : 14, LIBRES: tel ? 10 : 20, ENGINS: tel ? 5 : 8,
    CELLULE: 260,                 // cases au plus dans une cellule fermée
    FUITE: 11,                    // secondes porte ouverte avant l'évasion
    PRIME: 50, PRIMES: 10,        // pièces par zombie capturé, et combien de fois
    PORTEE: 34                    // jusqu'où on peut poser
  };
  var MEUBLES = {
    grille: { name: 'Grille de prison', icon: '⛓️', w: 1, d: 1, h: 3 },
    grilleGrande: { name: 'Grande grille', icon: '🚧', w: 3, d: 1, h: 3 },
    grillePorte: { name: 'Porte de prison', icon: '🔐', w: 1, d: 1, h: 3, use: 'door' }
  };
  var MONSTRES = { mutant: ['🧟', 'Zombie'], arme: ['🔫', 'Zombie armé'], casque: ['⛑️', 'Zombie casqué'], toilet: ['🚽', 'Toilette'], boumeur: ['💣', 'Boumeur'], squelette: ['💀', 'Squelette'], colosse: ['👹', 'Colosse'] };
  var ENGINS = { avion: ['✈️', 'Avion', 5], jet: ['🛩️', 'Jet de chasse', 6], heli: ['🚁', 'Hélicoptère', 5], voiture: ['🚗', 'Voiture', 2.6], jeep: ['🚙', 'Jeep de combat', 3], tank: ['🪖', 'Tank', 4] };
  var PRISON = { cellule: ['🏛️', 'Prison toute prête'], grille: ['⛓️', 'Grille'], grilleGrande: ['🚧', 'Grande grille'], grillePorte: ['🔐', 'Porte de prison'] };

  // =====================================================================================
  //  1. LES GRILLES (appelé par le jeu quand il prépare ses meubles)
  // =====================================================================================
  var geos = {};
  function fondre(K, boites) {   // des boîtes de couleur fondues en une seule pièce : une grille = un seul dessin
    var pos = [], nor = [], col = [], c = new K.Couleur();
    boites.forEach(function (b) {
      var g = b[7] ? new K.Cyl(b[0], b[0], b[1], 7).toNonIndexed() : new K.Box(b[0], b[1], b[2]).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; c.setHex(b[6]);
      for (var i = 0; i < p.count; i++) { pos.push(p.getX(i) + b[3], p.getY(i) + b[4], p.getZ(i) + b[5]); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); }
    });
    var G0 = new K.Geo(); G0.setAttribute('position', new K.Attr(new Float32Array(pos), 3)); G0.setAttribute('normal', new K.Attr(new Float32Array(nor), 3)); G0.setAttribute('color', new K.Attr(new Float32Array(col), 3)); return G0;
  }
  var FER = 0x79838f, NOIR = 0x3a424d, OR = 0xffc93a, ROUGE = 0xd8452e;
  function boitesGrille(w) {
    var B = [[w, .14, .16, w / 2, .07, .5, NOIR], [w, .14, .16, w / 2, 2.93, .5, NOIR], [w, .08, .12, w / 2, 1.5, .5, NOIR]], n = w * 4, i;
    for (i = 0; i < n; i++) B.push([.045, 2.8, 0, (i + .5) / 4, 1.5, .5, FER, 1]);
    for (i = 0; i <= w; i += w) B.push([.1, 3, .18, min(w - .05, max(.05, i)), 1.5, .5, NOIR]); return B;
  }
  function modele(id, K) {
    var d = MEUBLES[id]; if (!d) return null; var t = new K.Group(), e = { parts: {} }, g = geos[id], m = modele.mat || (modele.mat = new K.Lambert({ vertexColors: true }));
    if (id !== 'grillePorte') { if (!g) g = geos[id] = fondre(K, boitesGrille(d.w)); t.add(new K.Mesh(g, m)); }
    else {
      if (!g) {
        var B = [[.9, .12, .1, .45, .1, 0, NOIR], [.9, .12, .1, .45, 2.66, 0, NOIR], [.9, .3, .12, .45, 1.28, 0, NOIR], [.09, 2.6, .1, .04, 1.38, 0, NOIR], [.09, 2.6, .1, .86, 1.38, 0, NOIR], [.2, .22, .18, .74, 1.28, 0, OR], [.05, .09, .2, .74, 1.27, 0, 0x14181f]];
        for (var i = 0; i < 3; i++) B.push([.045, 2.5, 0, .24 + i * .21, 1.38, 0, FER, 1]);
        g = geos[id] = [fondre(K, B), fondre(K, [[.08, 3, .2, .04, 1.5, .5, ROUGE], [.08, 3, .2, .96, 1.5, .5, ROUGE], [1, .2, .2, .5, 2.9, .5, ROUGE]])];
      }
      var h = new K.Group(); h.position.set(.05, 0, .5); h.add(new K.Mesh(g[0], m)); t.add(h, new K.Mesh(g[1], m)); e.parts.hinge = h;
    }
    t.traverse(function (o) { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); t.userData = e; return t;
  }
  window.MCPrison = { meubles: function (pi) { for (var k in MEUBLES) pi[k] = MEUBLES[k]; return Object.keys(MEUBLES).length; }, modele: modele, REG: REG };

  // =====================================================================================
  //  2. CELLULES, MENOTTES ET PRISONNIERS
  // =====================================================================================
  var O, K, I, W, G, D, AS, F, A = { t: 0, corde: [], dedans: [], libres: [], engins: {}, outil: null, tic: 0 };
  function id5() { return bas(rnd() * 6e7).toString(36); }
  function vide(x, y, z) { return !W.solid(x + .5, y + .5, z + .5); }
  // les cases où un zombie posé là peut marcher ; null si c'est ouvert
  function cellule(px, py, pz) {
    var x = bas(px), y = bas(py + .25), z = bas(pz), i = 0; while (i++ < 4 && !vide(x, y, z)) y++; i = 0; while (i++ < 4 && vide(x, y - 1, z)) y--; if (!vide(x, y, z) || !vide(x, y + 1, z)) return null;
    var vu = new Set([x + ',' + z]), L = [[x, y, z]], D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (i = 0; i < L.length; i++) {
      if (L.length > REG.CELLULE) return null; var c = L[i];
      for (var k = 0; k < 4; k++) {
        var nx = c[0] + D4[k][0], nz = c[2] + D4[k][1], cle = nx + ',' + nz, ny = c[1]; if (vu.has(cle)) continue;
        if (!vide(nx, ny, nz)) { if (!vide(nx, ny + 1, nz) || !vide(nx, ny + 2, nz) || !vide(c[0], ny + 2, c[2])) continue; ny++; }   // une marche : il saute dessus
        else { if (!vide(nx, ny + 1, nz)) continue; var b = 0; while (vide(nx, ny - 1, nz)) { ny--; if (++b > 5) return null; } }
        vu.add(cle); L.push([nx, ny, nz]);
      }
    }
    return { L: L, vu: vu };
  }
  function dans(c, p) { return c.vu.has(bas(p.x) + ',' + bas(p.z)); }

  function capturable(e) { return !e.dead && !e.duoCopie && !e.mcCap && !e.mcPrison && !e.mcSort && !e.isBoss && !e.def.miniboss && ['mutant', 'toilet', 'squelette', 'boumeur'].indexOf(e.kind) >= 0 && e.world === 'iles' && !(AS && AS.A.porteur === e) && e.def.h < 2.6 && e.hp <= e.def.hp * REG.FAIBLE && !e.untargetable; }
  // on remplace le zombie battu par un captif : la vague, l'attaque ou la mission le compte comme vaincu
  function remplacer(e, home) {
    var t = e.type === 'squelette' || e.kind === 'boumeur' || e.kind === 'toilet' ? e.type : 'mutant', p = e.pos.clone(), yaw = e.yaw, prime = !e.mcPose; if (e.arme && AS) AS.lacher(e); e.die(true); I.kills++; K.emit('hud:kills');
    var n = naitre(t, p.x, p.y, p.z, home); n.yaw = yaw; n.prime = prime; return n;
  }
  function naitre(t, x, y, z, home) {
    var e = G.enemies.spawn(t, x, y, z, home); if (e.kind === 'squelette') { e.state = 'walk'; e.buryOff = 0; e.model.visible = true; } return e;
  }
  function calme(e) { e.amical = true; e.untargetable = true; e.forceEngaged = false; e.fuse = -1; e.windup = -1; e.cd = e.shootCd = 9; if (e.bar) e.bar.visible = false; }
  function menotter(e) {
    e = remplacer(e, 'mc-prison'); e.mcCap = { t: 0, r: 0 }; calme(e); var c = e.mcCap;
    c.g = new K.Group(); K.Ln(c.g, [[.5, .16, .2, 0, 1.18, -.5, 0xc9d1da], [.12, .1, .24, 0, 1.18, -.5, 0x4a535e]]); e.model.add(c.g);
    c.ch = new K.Mesh(new K.Box(.07, .07, 1), new K.Lambert({ color: 0x9aa4b0 })); c.ch.frustumCulled = false; O.racine.add(c.ch);
    c.but = { pos: new K.V3(), vehicle: null, hurt: function () { } }; e.def = Object.assign({}, e.def, { speed: 6.4, reach: 2.6, aggro: 60 }); e.aggro = 60;
    e.goal = function (j) { c.but.pos.copy(j.pos); this.cd = this.shootCd = 9; this.fuse = -1; return c.but; }; e.forceEngaged = true; A.corde.push(e);
    O.son('gate'); O.eclat(e.pos.x, e.pos.y + 1.2, e.pos.z, [0xffffff, 0xc9d1da, 0xffd34d], 20);
    if (!M.s.tutoMenotte) { M.s.tutoMenotte = 1; O.popup({ title: 'ZOMBIE ARRÊTÉ !', text: '⛓️ Il te suit partout. Emmène-le près d\'une cellule fermée, puis appuie sur ' + (G.touch ? '✋' : 'E') + ' pour l\'enfermer', sub: 'Pas de prison ? ' + (G.touch ? 'Touche 📦' : 'Appuie sur P') + ' et choisis « Prison toute prête »', color: '#ffd34d' }); } else O.toast('⛓️ Zombie menotté ! Emmène-le en prison', '#ffd34d', true);
    return e;
  }
  function detacher(e) { var c = e.mcCap; if (!c) return; if (c.g) e.model.remove(c.g); if (c.ch) { O.racine.remove(c.ch); c.ch.geometry.dispose(); } e.mcCap = null; var i = A.corde.indexOf(e); if (i >= 0) A.corde.splice(i, 1); }
  function suivre(e, dt, j) {
    var c = e.mcCap, p = e.pos, d, a; if (e.dead) { detacher(e); return; } e.cd = e.shootCd = 9; e.windup = -1;
    d = hyp(j.pos.x - p.x, j.pos.z - p.z); c.loin = (d > 9 || abs(j.pos.y - p.y) > 5) && !j.vehicle && j.onGround ? (c.loin || 0) + dt : 0;
    if (c.loin > 2.5 || I.world === 'iles' && d > 70) { c.loin = 0; var s = poser1(j.pos.x + sin(j.yaw) * 2, j.pos.z + cos(j.yaw) * 2, j.pos.y); if (s) { p.set(s.x, s.y, s.z); e.vel.set(0, 0, 0); if (AS) AS.sortir(e, .8); } }   // trop loin ou coincé : il passe sous terre et te rejoint
    var vis = d < 9 && !j.vehicle && I.world === 'iles' && e.model.visible; c.ch.visible = vis; c.g.visible = true; if (!vis) return;
    a = A.v1.set(j.pos.x + cos(j.yaw) * .35, j.pos.y + .95, j.pos.z - sin(j.yaw) * .35); var b = A.v2.set(p.x - sin(e.yaw) * .5, p.y + 1.15 - (e.buryOff || 0), p.z - cos(e.yaw) * .5); c.ch.scale.z = max(.1, a.distanceTo(b)); c.ch.position.copy(a).add(b).multiplyScalar(.5); c.ch.lookAt(b);
  }
  function grilleProche(j) {   // une cellule fermée, dont une grille ou la porte est à portée de main
    var L = F.list, best = null, bd = 4.2, i, f; for (i = 0; i < L.length; i++) { f = L[i]; if (!MEUBLES[f.id] || f.open || (f.world || 'iles') !== 'iles') continue; var q = F.cells(f), m = q[bas(q.length / 2)], d = hyp(m[0] + .5 - j.pos.x, m[2] + .5 - j.pos.z); if (d < bd && abs(f.y - j.pos.y) < 3) { bd = d; best = f; } }
    if (!best) return null; var c0 = F.cells(best)[0], cote = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (i = 0; i < 4; i++) { var x = c0[0] + cote[i][0], z = c0[2] + cote[i][1]; if (!vide(x, best.y, z)) continue; var c = cellule(x + .5, best.y, z + .5); if (c && !dans(c, j.pos)) return c; } return null;
  }
  function enfermer(e, c) {
    var q = c.L.slice().sort(function () { return rnd() - .5; }), s = q[0], i; for (i = 0; i < q.length; i++) if (!A.dedans.some(function (z) { return hyp(z.pos.x - q[i][0] - .5, z.pos.z - q[i][2] - .5) < .9; })) { s = q[i]; break; }
    var prime = e.prime; if (e.mcCap) detacher(e); e.pos.set(s[0] + .5, s[1] + .05, s[2] + .5); e.vel.set(0, 0, 0); var id = id5(); M.s.captifs.push([id, e.type, Math.round(e.pos.x * 2) / 2, Math.round(e.pos.y * 2) / 2, Math.round(e.pos.z * 2) / 2].join(';')); prisonnier(e, id, c);
    O.son('slam'); O.eclat(e.pos.x, e.pos.y + 1, e.pos.z, [0xffd34d, 0xffffff], 26); var n = enPrison().length;
    if (prime && M.s.primes < REG.PRIMES) { M.s.primes++; var g = O.payer(REG.PRIME, 'quete'); if (M.s.primes === 1) O.popup({ title: 'PREMIER PRISONNIER !', text: '🔒 Le zombie est derrière les grilles. Attention : si la porte reste ouverte, il s\'échappe !', sub: g, color: '#ffd34d', legendary: true }); else O.toast('🔒 Zombie en prison : ' + g + ' · ' + n + ' prisonnier' + (n > 1 ? 's' : ''), '#ffd34d', true); }
    else O.toast('🔒 Zombie en prison ! ' + n + ' prisonnier' + (n > 1 ? 's' : ''), '#ffd34d', true);
    O.sauver();
  }
  function prisonnier(e, id, c) {
    e.mcPrison = { id: id, c: c || null, t: rnd() * 1.2, o: 0 }; calme(e); e.aggro = -1; e.goal = null; e.def = Object.assign({}, e.def, { speed: 2.2, aggro: -1, reach: 1.7 }); A.dedans.push(e);
  }
  function enPrison() { var s = {}; M.s.sortis.forEach(function (i) { s[i] = 1; }); return M.s.captifs.map(function (t) { var q = t.split(';'); return { id: q[0], type: q[1], x: +q[2], y: +q[3], z: +q[4] }; }).filter(function (q) { return !s[q.id] && isFinite(q.x + q.y + q.z); }); }
  function liberer(e, fuite) {
    var i = A.dedans.indexOf(e), p = e.pos.clone(), t = e.type; if (i >= 0) A.dedans.splice(i, 1); if (M.s.sortis.indexOf(e.mcPrison.id) < 0) M.s.sortis.push(e.mcPrison.id); e.die(true); O.eclat(p.x, p.y + 1, p.z, [0x8a6a48, 0xffffff], 14);
    if (fuite) { var n = naitre(t, p.x, p.y, p.z, 'mc-pose'); n.mcPose = 1; A.libres.push(n); O.toast('🚨 ÉVASION ! Un prisonnier s\'est échappé', '#ff4d5e', true); G.audio.play('alarm'); }
  }
  function invite() { try { return !!(G.duo && G.duo.actif() && G.duo.role && G.duo.role() === 'i'); } catch (e) { return false; } }
  function garder(dt, j) {   // les prisonniers : revenir quand le joueur approche, tourner en rond, s'échapper si c'est ouvert
    A.pT = (A.pT || 0) - dt;
    if (A.pT < 0) {
      A.pT = 1.2; A.dedans = A.dedans.filter(function (e) { return !e.dead; }); var P = enPrison(), ids = {};
      P.forEach(function (q) { ids[q.id] = 1; }); A.dedans.slice().forEach(function (e) { if (!ids[e.mcPrison.id]) { A.dedans.splice(A.dedans.indexOf(e), 1); e.die(true); } });
      if (!invite()) P.forEach(function (q) { if (A.dedans.length >= REG.PRISONNIERS || hyp(q.x - j.pos.x, q.z - j.pos.z) > 110 || A.dedans.some(function (e) { return e.mcPrison.id === q.id; })) return; var y = q.y, k = 0; while (k++ < 5 && W.solid(q.x, y + .3, q.z)) y++; var e = naitre(q.type, q.x, y + .05, q.z, 'mc-prison'); prisonnier(e, q.id); });
    }
    for (var i = A.dedans.length - 1; i >= 0; i--) {
      var e = A.dedans[i], m = e.mcPrison; e.cd = e.shootCd = 9; e.windup = -1; e.fuse = -1; if (e.dead) continue; if (hyp(e.pos.x - j.pos.x, e.pos.z - j.pos.z) > 60) { m.o = 0; continue; }
      if ((m.t -= dt) > 0) continue; m.t = 1; var c = cellule(e.pos.x, e.pos.y, e.pos.z); if (c) { m.c = c; m.o = 0; if (rnd() < .12 && O.dist(e.pos.x, e.pos.z) < 14) G.audio.play('chomp', { pitch: .6, vol: .25 }); continue; }
      if (m.c && !dans(m.c, e.pos) && m.o < 2) { var s = m.c.L[0]; if (cellule(s[0] + .5, s[1], s[2] + .5)) { e.pos.set(s[0] + .5, s[1] + .05, s[2] + .5); m.o = 0; continue; } }
      if (m.o === 0) O.toast('🔓 La cellule est ouverte ! Referme vite, ou le prisonnier s\'échappe', '#ffb347', true); m.o += 1; if (m.o >= REG.FUITE) liberer(e, true);
    }
  }

  // =====================================================================================
  //  3. POSER
  // =====================================================================================
  function dire(t, c) { O.toast(t, c || '#ffb35c', true); }
  function poser1(x, z, y) { var h = W.topAt(x, z, y + 3, y - 8); if (h < -900 || W.isWater(x, h + 1.2, z)) return null; if (W.solid(x, h + 1.5, z) || W.solid(x, h + 2.5, z)) return null; return { x: x, y: h + 1.05, z: z }; }
  function viser() {   // le point du sol que le joueur regarde
    var j = G.player, o = j.aimOrigin(new K.V3()), d = j.aimDir(new K.V3()), r = W.raycast(o, d, REG.PORTEE), x, y, z;
    if (r) return { x: o.x + d.x * r.t, y: o.y + d.y * r.t, z: o.z + d.z * r.t, r: r };
    x = j.pos.x + d.x * 9; z = j.pos.z + d.z * 9; y = W.topAt(x, z, j.pos.y + 4, j.pos.y - 14); return y < -900 ? null : { x: x, y: y + 1, z: z, r: null };
  }
  function viserGomme() {   // 🧽 le véhicule ou le zombie sur la ligne du regard passe avant le sol qui est derrière
    var c = viser(), j = G.player, o = j.aimOrigin(new K.V3()), d = j.aimDir(new K.V3()), m = c && c.r ? c.r.t + 2 : REG.PORTEE, b = null, t0 = 1e9;
    function voir(p, h, R) { var x = p.x - o.x, y = p.y + h - o.y, z = p.z - o.z, t = x * d.x + y * d.y + z * d.z; if (t < .5 || t > m + R || t > t0) return; if (hyp(hyp(x - d.x * t, y - d.y * t), z - d.z * t) < R) { t0 = t; b = { x: p.x, y: p.y, z: p.z, r: null }; } }
    for (var id in A.engins) voir(A.engins[id].pos, 1.2, 2.4);
    A.dedans.concat(A.libres).forEach(function (e) { if (!e.dead) voir(e.pos, e.def.h / 2, .9); }); return b || c;
  }
  function monstre(nom, x, y, z) {
    A.libres = A.libres.filter(function (e) { return !e.dead; }); if (A.libres.length >= REG.LIBRES) { dire('🧟 Il y a déjà ' + REG.LIBRES + ' monstres ! Bats-en quelques-uns d\'abord'); return null; }
    var s = poser1(x, z, y); if (!s) { dire('Pas assez de place ici'); return null; } var c = cellule(s.x, s.y, s.z), t = nom === 'arme' || nom === 'casque' ? 'mutant' : nom;
    if (c && dans(c, G.player.pos)) c = null; if (c && nom !== 'colosse') { if (enPrison().length >= REG.PRISONNIERS) { dire('🔒 La prison est pleine : ' + REG.PRISONNIERS + ' prisonniers'); return null; } var p = naitre(t, s.x, s.y, s.z, 'mc-prison'); p.prime = false; enfermer(p, { L: [[bas(s.x), bas(s.y), bas(s.z)]], vu: c.vu }); p.mcPrison.c = c; if (AS) AS.sortir(p); return p; }
    var e = naitre(t, s.x, s.y, s.z, 'mc-pose'); e.mcPose = 1; if (AS) { if (nom === 'arme') AS.armer(e, ['pistol', 'smg', 'sniper'][bas(rnd() * 3)]); if (nom === 'casque') AS.tenue(e, rnd() < .5 ? 'casque' : 'bouclier'); if (e.kind !== 'squelette') AS.sortir(e); } A.libres.push(e); return e;
  }
  function fabriquer(nom, l) {
    var V = G.vehicles, ctor = { voiture: V.cars[0] && V.cars[0].constructor, tank: V.tank && V.tank.constructor, jeep: V.gunjeeps && V.gunjeeps[0] && V.gunjeeps[0].constructor, avion: K.Avion, jet: K.Jet, heli: K.Heli }[nom]; return ctor ? new ctor(G, l) : null;
  }
  function creerEngin(id, nom, l, son) {
    var v = fabriquer(nom, l); if (!v) return null; v.spawn = { x: l.x, y: l.y, z: l.z, yaw: l.yaw }; v.mcPose = id; v.duoNom = 'pose-' + id; v.yaw = l.yaw; v._snap = true; if (v.aimYaw != null) v.aimYaw = l.yaw; v.pos.set(l.x, l.y, l.z); v.model.position.copy(v.pos); v.model.rotation.set(0, l.yaw, 0, 'YXZ');
    G.vehicles.list.push(v); if (nom === 'voiture') G.vehicles.cars.push(v); A.engins[id] = v; if (son) { O.eclat(l.x, l.y + 1, l.z, [0xffd34d, 0xffffff, 0x7fe6ff], 44); G.audio.play('weapon'); } return v;
  }
  function engins() { var s = {}; M.s.ranges.forEach(function (i) { s[i] = 1; }); return M.s.engins.map(function (t) { var q = t.split(';'); return { id: q[0], nom: q[1], x: +q[2], y: +q[3], z: +q[4], yaw: +q[5] || 0 }; }).filter(function (q) { return !s[q.id] && ENGINS[q.nom] && isFinite(q.x + q.y + q.z); }); }
  function placeEngin(nom, x, y, z) {
    var r = ENGINS[nom][2], j = G.player.pos, dx = x - j.x, dz = z - j.z, d = hyp(dx, dz); if (d < r + 2) { if (d < .3) { dx = -sin(G.player.yaw); dz = -cos(G.player.yaw); d = 1; } x = j.x + dx / d * (r + 2); z = j.z + dz / d * (r + 2); }
    var h = W.topAt(x, z, y + 3, y - 10), i, k, hh = h; if (h < -900) return null; for (i = -1; i <= 1; i++) for (k = -1; k <= 1; k++) { var q = W.topAt(x + i * r * .6, z + k * r * .6, h + 2, h - 4); if (q > hh) hh = q; if (q < -900) return null; }
    if (OC.eau(x, hh + 1.2, z)) return null; for (i = -2; i <= 2; i++) for (k = -2; k <= 2; k++) for (var u = 1.5; u < 3; u++) if (W.solid(x + i * r * .45, hh + u, z + k * r * .45)) return null;
    if (G.vehicles.list.some(function (v) { return v.model.visible !== false && hyp(v.pos.x - x, v.pos.z - z) < r * .7 + (v.radius || 2) && abs(v.pos.y - hh) < 5; })) return null; return { x: x, y: hh + 1.05, z: z };
  }
  function engin(nom, x, y, z) {
    if (engins().length >= REG.ENGINS) { dire('🚗 Tu as déjà posé ' + REG.ENGINS + ' véhicules. Range-en un avec 🧽 Enlever'); return null; }
    var l = placeEngin(nom, x, y, z); if (!l) { dire(ENGINS[nom][0] + ' Il faut plus de place : vise un endroit dégagé'); return null; } l.yaw = nom === 'jet' || nom === 'avion' ? G.player.yaw : G.player.yaw + PI / 2; var id = id5();
    var n = function (q) { return Math.round(q * 10) / 10; }; M.s.engins.push([id, nom, n(l.x), n(l.y), n(l.z), n(l.yaw)].join(';')); var v = creerEngin(id, nom, l, true); if (!v) return null;
    dire(ENGINS[nom][0] + ' ' + ENGINS[nom][1] + ' posé' + (nom === 'voiture' || nom === 'jeep' ? 'e' : '') + ' ! Approche-toi et ' + (G.touch ? 'touche ✋' : 'appuie sur E'), '#7fe6ff'); O.sauver(); return v;
  }
  function rangerEngin(id) { var v = A.engins[id]; if (v) { if (G.player.vehicle === v) G.vehicles.exit(true); G.scene.remove(v.model); ['list', 'cars'].forEach(function (n) { var L = G.vehicles[n], i = L.indexOf(v); if (i >= 0) L.splice(i, 1); }); delete A.engins[id]; } if (M.s.ranges.indexOf(id) < 0) M.s.ranges.push(id); }

  // une cellule de 5 sur 5, avec des piliers aux coins et une porte face au joueur
  function planCellule(x, y, z) {
    var j = G.player, a = ((Math.round(j.yaw / (PI / 2)) % 4) + 4) % 4, cx = bas(x), cz = bas(z), fx = [0, -1, 0, 1][a], fz = [-1, 0, 1, 0][a], dx = cx - j.pos.x, dz = cz - j.pos.z, av = dx * fx + dz * fz; if (av < 5.5) { cx += Math.ceil(5.5 - av) * fx; cz += Math.ceil(5.5 - av) * fz; }
    var h = W.topAt(cx + .5, cz + .5, y + 3, y - 8), i, k, B = []; if (h < -900) return null; var n = [], c = 0; for (i = -3; i <= 3; i++) for (k = -3; k <= 3; k++) { var q = W.topAt(cx + i + .5, cz + k + .5, h + 3, h - 4); if (q < -900) return null; n.push(q); } n.sort(function (p, q) { return p - q; }); h = n[bas(n.length / 2)];
    for (i = -3; i <= 3; i++) for (k = -3; k <= 3; k++) { for (var u = 1; u <= 4; u++) if (!vide(cx + i, h + u, cz + k)) return null; if (W.get(cx + i, h + 1, cz + k) === 110) return null; var t = W.topAt(cx + i + .5, cz + k + .5, h + .5, h - 5); if (t < h) { if (t < -900) return null; for (u = t + 1; u <= h; u++) B.push([cx + i, u, cz + k]); } }
    return { x: cx, y: h + 1, z: cz, a: a, comble: B };
  }
  function batir(x, y, z) {
    var p = planCellule(x, y, z), v = O.v, j = G.player; if (!p) { dire('🏛️ La prison a besoin d\'un terrain plat et dégagé de 7 cases sur 7'); return null; }
    p.comble.forEach(function (c) { W.set(c[0], c[1], c[2], v.CONCRETE); }); for (var i = -3; i <= 3; i++) for (var k = -3; k <= 3; k++) { for (var u = 0; u < 3; u++) if (W.get(p.x + i, p.y + u, p.z + k) >= 100) W.set(p.x + i, p.y + u, p.z + k, 0); W.set(p.x + i, p.y - 1, p.z + k, v.CONCRETE); }
    [[-3, -3], [3, -3], [-3, 3], [3, 3]].forEach(function (c) { for (var u = 0; u < 3; u++) W.set(p.x + c[0], p.y + u, p.z + c[1], v.BRICK); W.set(p.x + c[0], p.y + 3, p.z + c[1], v.LAMP); });
    // chaque côté : grille, (grille, porte, grille) ou grande grille, grille. Le côté de la porte regarde le joueur.
    var cote = { 0: [0, 3], 1: [3, 0], 2: [0, -3], 3: [-3, 0] }, n = 0; [0, 1, 2, 3].forEach(function (q) {
      var s = cote[q], long = s[0] === 0, porte = q === p.a, rot = long ? 0 : 1, met = function (id, t) { if (F.place(id, p.x + (long ? t : s[0]), p.y, p.z + (long ? s[1] : -t), rot)) n++; };
      met('grille', -2); if (porte) { met('grille', -1); met('grillePorte', 0); met('grille', 1); } else met('grilleGrande', -1); met('grille', 2);
    });
    O.eclat(p.x + .5, p.y + 2, p.z + .5, [0xffd34d, 0xffffff, 0x79838f], 50); O.son('gate'); dire('🏛️ Ta prison est prête ! Affaiblis un zombie, puis menotte-le', '#ffd34d'); O.sauver(); return { plan: p, n: n };
  }
  function enlever(x, y, z, r) {
    var best = null, bd = 3.2, d; for (var id in A.engins) { var v = A.engins[id]; d = hyp(v.pos.x - x, v.pos.z - z) - 1.5; if (d < bd && abs(v.pos.y - y) < 6) { bd = d; best = { q: 'v', id: id }; } }
    A.dedans.concat(A.libres).forEach(function (e) { if (e.dead) return; d = hyp(e.pos.x - x, e.pos.z - z); if (d < bd && abs(e.pos.y - y) < 4) { bd = d; best = { q: 'e', e: e }; } });
    F.list.forEach(function (f) { if (!MEUBLES[f.id]) return; F.cells(f).forEach(function (c) { d = hyp(c[0] + .5 - x, c[2] + .5 - z) + (r && r.x === c[0] && r.y === c[1] && r.z === c[2] ? -2 : .6); if (d < bd && abs(c[1] - y) < 3) { bd = d; best = { q: 'f', f: f }; } }); });
    if (!best) { dire('🧽 Rien à enlever ici : vise un véhicule posé, une grille ou un zombie'); return false; }
    if (best.q === 'v') { O.eclat(x, y + 1, z, [0xffffff, 0x7fe6ff], 30); rangerEngin(best.id); } else if (best.q === 'e') { if (best.e.mcPrison) liberer(best.e); else { best.e.die(true); O.eclat(x, y + 1, z, [0xffffff], 16); } } else F.remove(best.f, true);
    O.son('pickup'); O.sauver(); return true;
  }
  function executer(o, c) {
    if (o.q === 'monstre') return monstre(o.n, c.x, c.y, c.z); if (o.q === 'engin') return engin(o.n, c.x, c.y, c.z); if (o.q === 'enlever') return enlever(c.x, c.y, c.z, c.r);
    if (o.n === 'cellule') return batir(c.x, c.y, c.z); var r = c.r, x, y, z; if (r) { x = r.x + r.nx; y = r.y + r.ny; z = r.z + r.nz; } else { x = bas(c.x); y = bas(c.y); z = bas(c.z); }
    if (F.place(o.n, x, y, z, null, r)) { O.son('place'); return true; } return null;
  }
  function peut() { if (I.world !== 'iles') { dire('📦 Ici, on ne peut rien poser : reviens sur les îles'); return false; } if (G.player.vehicle) { dire('📦 Descends d\'abord de ton véhicule'); return false; } return true; }

  // ---- l'outil en main : on vise, un clic pose ----
  function prendre(o) {
    if (!peut()) return; A.outil = o; o.prem = 0; o.att = .25; var B = bande(); B.innerHTML = '<b></b><button type="button">✕</button>'; B.firstChild.textContent = o.ic + ' ' + o.nom + (G.touch ? ' : vise et touche 💥' : ' : vise et clique · Échap pour finir'); B.lastChild.onclick = function (e) { e.stopPropagation(); lacher(); }; B.style.display = 'flex';
  }
  function lacher() { A.outil = null; if (A.fant) A.fant.visible = false; if (A.bande) A.bande.style.display = 'none'; }
  function bande() { if (A.bande) return A.bande; var b = A.bande = document.createElement('div'); b.id = 'mc-pose-bande'; (document.getElementById('hud') || document.body).appendChild(b); return b; }
  function fantome() { if (A.fant) return A.fant; var g = A.fant = new K.Group(), m = new K.Mesh(new K.Tore(1, .06, 6, 36), new K.Basic({ color: 0x7fe6ff, transparent: true, opacity: .9, depthWrite: false })), b = new K.Mesh(new K.Box(1, 1, 1), new K.Basic({ color: 0x7fe6ff, transparent: true, opacity: .22, depthWrite: false })); m.rotation.x = PI / 2; g.add(m, b); g.userData = { m: m, b: b }; O.racine.add(g); return g; }
  function outiller(dt, inp) {
    var o = A.outil, c = o.q === 'enlever' ? viserGomme() : viser(), f = fantome(), u = f.userData, j = G.player; o.att -= dt; o.prem -= dt; if (j.outline) j.outline.visible = false; if (j.crack) j.crack.visible = false; f.visible = !!c;
    if (c) {
      var d = MEUBLES[o.n], t = (inp.time || A.t) * 3; if (d) {
        var r = c.r, x = r ? r.x + r.nx : bas(c.x), y = r ? r.y + r.ny : bas(c.y), z = r ? r.z + r.nz : bas(c.z), rot = ((Math.round((j.yaw + PI) / (PI / 2)) % 4) + 4) % 4, C = F.cells({ id: o.n, x: x, y: y, z: z, rot: rot }), a = C[0], b = C[C.length - 1];
        f.position.set((a[0] + b[0]) / 2 + .5, y, (a[2] + b[2]) / 2 + .5); u.m.visible = false; u.b.visible = true; u.b.scale.set(abs(a[0] - b[0]) + 1, 3, abs(a[2] - b[2]) + 1); u.b.position.y = 1.5;
      } else { var R = o.q === 'engin' ? ENGINS[o.n][2] * .8 : o.n === 'cellule' ? 3.5 : .9; if (o.n === 'cellule') { f.position.set(bas(c.x) + .5, c.y, bas(c.z) + .5); u.b.visible = true; u.b.scale.set(7, 3, 7); u.b.position.y = 1.5; } else { f.position.set(c.x, c.y + .1, c.z); u.b.visible = false; } u.m.visible = true; u.m.scale.setScalar(R * (1 + sin(t) * .05)); u.m.material.color.setHex(o.q === 'enlever' ? 0xff6a5a : o.q === 'monstre' ? 0x9dff6a : 0x7fe6ff); }
    }
    if (o.att <= 0 && o.prem <= 0 && (inp.mouse.leftPressed || inp.mouse.rightPressed || G.touch && inp.mouse.left && !o.tenu)) { o.prem = .28; if (c) { j.swing = 1; var ok = executer(o, c); if (ok && (o.q === 'engin' || o.n === 'cellule')) lacher(); } else dire('Vise un endroit plus près'); }
    o.tenu = inp.mouse.left;
  }

  // =====================================================================================
  //  4. LE MENU « TOUT POSER » ET LES DEMANDES
  // =====================================================================================
  var NOMBRES = { un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10 };
  var MOTS = [
    [/prison|cellule|cage/, 'prison', 'cellule'], [/porte/, 'prison', 'grillePorte'], [/grande? grille/, 'prison', 'grilleGrande'], [/grille|barreau/, 'prison', 'grille'],
    [/helico|helicoptere/, 'engin', 'heli'], [/\bjets?\b|avions? de chasse|chasseur/, 'engin', 'jet'], [/avion/, 'engin', 'avion'], [/tank|\bchars?\b/, 'engin', 'tank'], [/jeep|4x4/, 'engin', 'jeep'], [/voiture|buggy|auto\b|bagnole/, 'engin', 'voiture'],
    [/squelette/, 'monstre', 'squelette'], [/toilette|\bwc\b/, 'monstre', 'toilet'], [/boumeur|creeper|bombe/, 'monstre', 'boumeur'], [/colosse|geant|gros zombie|gros monstre/, 'monstre', 'colosse'], [/zombies? (arme|sniper|avec (un|une|des) (arme|pistolet|fusil|sniper))|sniper/, 'monstre', 'arme'], [/casque|bouclier/, 'monstre', 'casque'], [/zombie|zombi\b|mutant|monstre|mechant|ennemi/, 'monstre', 'mutant']
  ];
  function comprendre(t) {
    t = String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, ' ').slice(0, 120); var L = [];
    t.split(/,|;|\+| et | puis | avec (?=\d|deux|trois|quatre|cinq|six|sept|huit|neuf|dix)/).forEach(function (b) { if (!b.trim()) return; for (var i = 0; i < MOTS.length; i++) if (MOTS[i][0].test(b)) { var n = 1, m = b.match(/\d+/), k; if (m) n = +m[0]; else for (k in NOMBRES) if (new RegExp('\\b' + k + '\\b').test(b)) n = max(n, NOMBRES[k]); if (n === 1 && /\bdes\b|plein|beaucoup/.test(b)) n = 3; if (/plein|beaucoup|armee/.test(b)) n = 8; L.push({ q: MOTS[i][1], n: MOTS[i][2], k: max(1, min(10, n)) }); break; } });
    return L;
  }
  function demander(t) {   // pose tout devant le joueur ; rend le nombre de choses posées, ou -1 si rien n'a été compris
    var L = comprendre(t), n = 0, j = G.player, av = 7, fait = 0; if (!L.length) return -1;
    L.forEach(function (o) {
      for (var i = 0; i < o.k; i++) {
        var q = o.q === 'engin' ? ENGINS[o.n][2] * 2 + 2 : o.n === 'cellule' ? 9 : 2, rang = bas(i / 4), col = i % 4, ec = o.k === 1 ? 0 : (col - (min(4, o.k) - 1) / 2) * (o.q === 'prison' && o.n !== 'cellule' ? MEUBLES[o.n].w : q), d = av + (o.q === 'engin' ? ENGINS[o.n][2] : o.n === 'cellule' ? 3 : 0) + rang * q, ok = null, e;
        for (e = 0; e < 7 && !ok; e++) { var a = j.yaw + (e % 2 ? 1 : -1) * Math.ceil(e / 2) * .5, x = j.pos.x - sin(a) * d + cos(a) * ec, z = j.pos.z - cos(a) * d - sin(a) * ec, y = W.topAt(x, z, j.pos.y + 4, j.pos.y - 9); if (y < -900) continue; if (o.q === 'engin' && !placeEngin(o.n, x, y + 1, z) || o.n === 'cellule' && !planCellule(x, y + 1, z) || o.q === 'monstre' && !poser1(x, z, y + 1)) continue; ok = executer(o, { x: x, y: y + 1, z: z, r: null }); if (!ok) break; }
        if (ok) n++; else if (o.q !== 'monstre') dire('Pas assez de place devant toi : avance vers un endroit dégagé'); if (!ok) break;
      }
      av += o.q === 'engin' ? 9 : 4;
    });
    return n;
  }
  function style() {
    var s = document.createElement('style'); s.textContent = '#mc-pose{position:fixed;inset:0;z-index:90;background:rgba(10,8,30,.62);display:flex;align-items:center;justify-content:center;font-family:Nunito,system-ui,sans-serif;color:#fff}' +
      '#mc-pose .b{width:min(720px,94vw);max-height:92vh;overflow:auto;background:#1b1438f5;border:3px solid #ffd34d;border-radius:20px;padding:14px 18px 16px;box-sizing:border-box;-webkit-overflow-scrolling:touch}#mc-pose h2{margin:0;font:900 25px Nunito,sans-serif;color:#ffd34d;display:flex;justify-content:space-between;align-items:center}#mc-pose h3{margin:12px 0 6px;font:900 15px Nunito,sans-serif;color:#b9c4ff}' +
      '#mc-pose button{font:800 14px Nunito,sans-serif;color:#fff;cursor:pointer;touch-action:manipulation}#mc-pose .x{width:44px;height:44px;border-radius:12px;border:2px solid #ffffff55;background:#2b2358;font-size:20px}#mc-pose .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}#mc-pose .g button{min-height:74px;border-radius:12px;border:2px solid #44507a;background:#24305e;padding:6px 4px;line-height:1.15}#mc-pose .g button:hover,#mc-pose .g button:focus-visible{border-color:#ffd34d;background:#31407a}#mc-pose .g i{display:block;font-style:normal;font-size:28px;line-height:1.2}' +
      '#mc-pose form{display:flex;gap:8px;margin-top:10px}#mc-pose input{flex:1;min-width:0;height:46px;border-radius:12px;border:2px solid #7fe6ff;background:#0f1230;color:#fff;font:800 17px Nunito,sans-serif;padding:0 14px;box-sizing:border-box;user-select:text;-webkit-user-select:text}#mc-pose input::placeholder{color:#a9b3d9}#mc-pose .ok{height:46px;padding:0 18px;border-radius:12px;border:0;background:#ffd34d;color:#1b1438;font-weight:900;font-size:16px}#mc-pose .r{min-height:20px;margin-top:6px;font-weight:800;font-size:14px;color:#ffb35c}' +
      '#mc-pose-b{position:fixed;left:14px;top:calc(50% + 86px);z-index:6;padding:6px 10px;border-radius:14px;border:3px solid #ffd34d;background:rgba(27,20,56,.86);color:#fff;font:800 15px Nunito,sans-serif;box-shadow:0 4px 0 rgba(0,0,0,.5);cursor:pointer;pointer-events:auto}html.touch #mc-pose-b{display:none}.mc-ailleurs #mc-pose-b,.mc-cine-on #mc-pose-b,.mc-cine-on #mc-pose-bande{display:none!important}' +
      '#mc-pose-bande{position:absolute;left:50%;bottom:118px;transform:translateX(-50%);display:none;align-items:center;gap:10px;padding:7px 8px 7px 16px;border-radius:14px;border:3px solid #7fe6ff;background:#1b1438e6;color:#fff;font:900 16px Nunito,sans-serif;white-space:nowrap;pointer-events:auto;z-index:9}#mc-pose-bande button{width:38px;height:38px;border-radius:10px;border:0;background:#ff6a5a;color:#fff;font:900 18px Nunito,sans-serif;cursor:pointer;touch-action:manipulation}html.touch #mc-pose-bande{bottom:auto;top:calc(var(--st) + 62px);font-size:14px}' +
      '@media (max-height:460px){#mc-pose .b{padding:8px 12px 10px}#mc-pose h2{font-size:19px}#mc-pose h3{margin:7px 0 4px;font-size:13px}#mc-pose .g{grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px}#mc-pose .g button{min-height:56px;font-size:12px}#mc-pose .g i{font-size:21px}#mc-pose input,#mc-pose .ok{height:42px}}'; document.head.appendChild(s);
  }
  function ouvrir() {
    if (A.menu || I.mode !== 'playing') return; if (!peut()) return; lacher(); var el = A.menu = document.createElement('div'), b = document.createElement('div'), h = document.createElement('h2'), x = document.createElement('button'); el.id = 'mc-pose'; b.className = 'b'; h.textContent = '📦 TOUT POSER'; x.type = 'button'; x.className = 'x'; x.textContent = '✕'; x.setAttribute('aria-label', 'Fermer'); x.onclick = function () { fermer(); }; h.appendChild(x); b.appendChild(h);
    var f = document.createElement('form'), i = document.createElement('input'), ok = document.createElement('button'), r = document.createElement('div'); i.type = 'text'; i.maxLength = 80; i.autocomplete = 'off'; i.placeholder = 'Demande : 3 zombies, un avion...'; i.setAttribute('aria-label', 'Ta demande'); ok.type = 'submit'; ok.className = 'ok'; ok.textContent = 'Je veux ça !'; r.className = 'r'; f.append(i, ok); b.append(f, r);
    f.onsubmit = function (e) { e.preventDefault(); var t = i.value; if (!comprendre(t).length) { r.textContent = t.trim() ? 'Je connais : zombie, squelette, colosse, avion, hélico, voiture, tank, prison, grille...' : 'Écris ce que tu veux, par exemple : 3 zombies'; return; } i.blur(); fermer(); demander(t); };
    [['Véhicules', 'engin', ENGINS], ['Zombies et monstres', 'monstre', MONSTRES], ['Prison', 'prison', PRISON]].forEach(function (c) {
      var t = document.createElement('h3'), g = document.createElement('div'); t.textContent = c[0]; g.className = 'g'; Object.keys(c[2]).forEach(function (n) { carte(g, c[2][n][0], c[2][n][1], { q: c[1], n: n }); }); if (c[1] === 'prison') carte(g, '🧽', 'Enlever', { q: 'enlever', n: 'enlever' }); b.append(t, g);
    });
    function carte(g, ic, nom, o) { var q = document.createElement('button'), s = document.createElement('i'); q.type = 'button'; s.textContent = ic; q.append(s, nom); q.onclick = function () { fermer(); o.ic = ic; o.nom = nom; prendre(o); }; g.appendChild(q); }
    el.appendChild(b); el.addEventListener('pointerdown', function (e) { if (e.target === el) fermer(); }); document.body.appendChild(el);
    A.touche = function (e) { if (e.code === 'Escape' || e.code === 'KeyP' && e.target !== i) { e.preventDefault(); e.stopPropagation(); fermer(); } else if (e.target === i) e.stopPropagation(); }; addEventListener('keydown', A.touche, true); ['keyup', 'keypress'].forEach(function (n) { i.addEventListener(n, function (e) { e.stopPropagation(); }); });
    I.mode = 'paused'; if (G.input.unlock) G.input.unlock();
  }
  function fermer() { if (!A.menu) return; A.menu.remove(); A.menu = null; removeEventListener('keydown', A.touche, true); if (I.mode === 'paused') G.resume(); }

  // =====================================================================================
  //  LE BRANCHEMENT
  // =====================================================================================
  var M = OC.module({
    id: 'prison', etat: function () { return { captifs: [], sortis: [], engins: [], ranges: [], primes: 0, tutoMenotte: 0, posT: {} }; },
    init: function (o) {
      O = o; K = o.K; I = o.I; W = o.W; G = o.game; D = G.defense; F = G.furniture; AS = window.MCAssaut; A.v1 = new K.V3(); A.v2 = new K.V3(); style();
      var P = G.player, ui = P.useItem; P.useItem = function (dt, e) { if (A.outil) { outiller(dt, e); return; } return ui.apply(this, arguments); };
      var V = G.vehicles, lo = V.locked; V.locked = function (v) { return v.mcPose ? false : lo.apply(this, arguments); };
      var nu = F.nearestUsable; F.nearestUsable = function () { var f = nu.apply(this, arguments); return f && f.id === 'grillePorte' && A.veut ? null : f; };   // E sur la porte enferme d'abord le zombie menotté
      // les tourelles laissent les prisonniers tranquilles
      ['nearestEnemy', 'findTarget', 'target', 'aimAt'].forEach(function (n) { var f = D[n]; if (typeof f !== 'function') return; D[n] = function () { if (!A.dedans.length && !A.corde.length) return f.apply(this, arguments); var L = G.enemies.list; G.enemies.list = L.filter(function (e) { return !e.amical; }); try { return f.apply(this, arguments); } finally { G.enemies.list = L; } }; });
      var rs = P.respawn; P.respawn = function () { lacher(); var r = rs.apply(this, arguments); A.corde.slice().forEach(function (e) { detacher(e); e.die(true); O.toast('⛓️ Ton zombie menotté en a profité pour filer', '#ffb347'); }); return r; };
      var b = document.createElement('button'); b.type = 'button'; b.id = 'mc-pose-b'; b.innerHTML = '📦 Tout poser : P'; b.addEventListener('click', function (e) { e.stopPropagation(); ouvrir(); }); A.bouton = b; (document.getElementById('hud') || document.body).appendChild(b);
      if (G.touch && G.touch.top) { var t = document.createElement('div'); t.className = 'tc-btn tc-ico'; t.textContent = '📦'; t.title = 'Tout poser'; t.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); }); t.addEventListener('pointerup', function (e) { e.preventDefault(); e.stopPropagation(); ouvrir(); }); G.touch.top.appendChild(t); A.boutonT = t; }
      addEventListener('keydown', function (e) { if (e.code === 'Escape' && A.outil && !A.menu) lacher(); });
      var c0 = G.saver.collect; G.saver.collect = function () { M.s.posT = {}; for (var id in A.engins) { var v = A.engins[id], p = v.pos; if (p.y > 3) M.s.posT[id] = [p.x, p.y, p.z, v.yaw].map(function (n) { return Math.round(n * 100) / 100; }); } return c0.apply(this, arguments); };
      G.prison = window.MCPrison; var X = window.MCPrison; X.A = A; X.demander = demander; X.comprendre = comprendre; X.cellule = cellule; X.ouvrir = ouvrir; X.fermer = fermer; X.prendre = prendre; X.executer = executer; X.menotter = menotter; X.prisonniers = enPrison; X.engins = engins; X.batir = batir; X.grilleProche = grilleProche; X.enfermer = enfermer;
    },
    sync: function () {   // les véhicules posés, d'accord avec l'état (partie reprise, ou posés par un ami)
      if (!G) return; var P = engins(), ids = {}; P.forEach(function (q) { ids[q.id] = 1; if (A.engins[q.id]) return; var t = M.s.posT && M.s.posT[q.id], l = t && t.length === 4 && t.every(isFinite) ? { x: t[0], y: t[1] + .05, z: t[2], yaw: t[3] } : { x: q.x, y: q.y, z: q.z, yaw: q.yaw }; creerEngin(q.id, q.nom, l); }); for (var id in A.engins) if (!ids[id]) rangerEngin(id);
      if (M.s.captifs.length > 150 && !(G.duo && G.duo.actif())) { M.s.captifs = enPrison().map(function (q) { return [q.id, q.type, q.x, q.y, q.z].join(';'); }); M.s.sortis = []; }
      if (M.s.engins.length > 150 && !(G.duo && G.duo.actif())) { M.s.engins = P.map(function (q) { return [q.id, q.nom, q.x, q.y, q.z, q.yaw].join(';'); }); M.s.ranges = []; }
    },
    update: function (dt) {
      var j = G.player, i; A.t += dt; A.tic++; if (I.mode !== 'playing') return; if (G.input.hit('KeyP')) { G.input.pressed.delete('KeyP'); if (A.outil) lacher(); ouvrir(); return; }
      if (A.outil && (j.vehicle || I.world !== 'iles')) lacher(); if (!A.outil && A.fant) A.fant.visible = false;
      if (A.tic % 30 === 0 && A.bouton) A.bouton.style.display = j.vehicle ? 'none' : '';
      for (i = A.corde.length - 1; i >= 0; i--) suivre(A.corde[i], dt, j);
      A.cible = null; if (A.corde.length && !j.vehicle) { if (A.tic % 8 === 0 || !A.cel0) A.cel0 = [grilleProche(j)]; var c = A.cible = A.cel0[0]; if (c && enPrison().length < REG.PRISONNIERS && O.pressE('enfermer le zombie 🔒')) { enfermer(A.corde[0], c); A.cel0 = null; } }
      else A.cel0 = null; A.veut = !!A.cible;
      if (!A.cible && A.corde.length < REG.CORDE && !j.vehicle && j.hp > 0) {
        var L = G.enemies.list, e = null, bd = REG.PRES, d; for (i = 0; i < L.length; i++) { d = hyp(L[i].pos.x - j.pos.x, L[i].pos.z - j.pos.z); if (d < bd && abs(L[i].pos.y - j.pos.y) < 2.5 && capturable(L[i])) { bd = d; e = L[i]; } }
        if (e && O.pressE('menotter le zombie ⛓️')) menotter(e);
      }
      garder(dt, j);
    }
  });
})();
