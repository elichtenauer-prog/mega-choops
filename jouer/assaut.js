/* MEGA CHOOPS - ASSAUT (31 décembre 2026) : des zombies plus redoutables.
   1. Zombies et monstres armés : pistolet, mitraillette, sniper (rayon rouge avant le tir), lance-roquettes (cercle au sol avant l'explosion).
   2. Pendant une vague (Île Forteresse) ou une attaque (Base Choops), plus personne ne creuse le sol :
      les zombies restent au-dessus, et celui qui se coince dans un trou ressort tout seul. Les murs, eux, se cassent toujours.
   3. La Méga-Pile, au centre de la base : les zombies essaient de la voler. Au fort, ils peuvent emporter le Cœur : il faut le rattraper.
   4. (2 janvier 2027) Zombies plus durs à battre (vie, dégâts, casque, porte-bouclier, colère), qui sortent de la terre sans laisser de trou.
      Plus aucune explosion de monstre ne creuse le sol, et les vieux trous autour de la base sont rebouchés une fois (constructions intactes).
   Rien n'est écrit dans le monde ni dans la sauvegarde, sauf deux compteurs (mods.assaut).
   Branché dans jouer/index.html par outils/brancher-assaut.py, après les fichiers ocean-*.js. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var hyp = Math.hypot, min = Math.min, max = Math.max, abs = Math.abs, bas = Math.floor, rnd = Math.random, sin = Math.sin, cos = Math.cos, PI = Math.PI;
  var tel = false; try { tel = matchMedia('(pointer: coarse)').matches; } catch (e) { }

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    ACTIF: true,
    // portee : distance de tir. garde : distance où il s'arrête pour tirer. cd : secondes entre deux tirs. dmg : dégâts au joueur (100 points de vie)
    ARMES: {
      pistol: { nom: 'pistolet', portee: 20, garde: 13, cd: 1.7, dmg: 9, vit: 26, flou: .07, taille: .11, coul: 0xffd34d, son: 'pistol', x: .8 },
      smg: { nom: 'mitraillette', portee: 22, garde: 14, cd: 2.6, dmg: 5, vit: 30, flou: .1, taille: .09, coul: 0xffa53a, rafale: 4, son: 'smg', x: .85 },
      sniper: { nom: 'sniper', portee: 46, garde: 34, cd: 4.4, dmg: 30, vit: 85, flou: 0, taille: .12, coul: 0xff4d5e, vise: 1.7, fige: .38, son: 'sniper', x: .9 },
      rocket: { nom: 'lance-roquettes', portee: 32, garde: 20, cd: 5.2, dmg: 34, vit: 19, flou: 0, taille: .24, coul: 0x5a4a3a, vise: .9, zone: 3.2, son: 'rocket', x: .95 }
    },
    MAX: tel ? 8 : 14,            // zombies armés vivants en même temps
    ECART: .55,                   // secondes au moins entre deux tirs qui visent le joueur (tous zombies réunis)
    SAUVAGE: .2,                  // part des zombies armés en dehors des batailles
    SAUVAGE_MISSION: 6,           // jamais avant cette mission (les débuts du jeu restent doux)
    ROQUETTE_BLOC: 130,           // force d'une roquette contre un mur (seulement pendant une bataille)
    TROU: .55,                    // secondes dans un trou avant de ressortir
    BLOQUE: 8,                    // secondes sans avancer avant d'être débloqué
    PILE: { hp: 900, parSec: 19, repos: 6, soin: 8, voleurs: 8, vitesse: 3, retour: .4, seule: 22 },
    // niveau 0 au tout début du jeu, 1 à partir de la mission DUR.A. hors : en promenade, bat : pendant une bataille (ils sont beaucoup)
    DUR: { DE: 2, A: 11, MIN: .25, pv: .6, pvBat: .35, dmg: .35, vit: .09, cd: .15, casque: .24, bouclier: .17, pvCasque: 70, pvBouclier: 130, rage: .35 },
    SORTIE: { d: 1.5, pres: 75 }, // secondes pour sortir de terre
    SOL: { large: 78, marge: 3, tunnel: 60, toit: 5 },   // rebouchage : distance autour de la base, blocs laissés libres autour d'une construction
    COEUR: { des: 3, retour: .35, vitesse: 2.7, seul: 18 }
  };

  var O, K, I, W, G, D, V, A = { t: 0, tirT: 0, armes: 0, rayons: [], cercles: [] }, faits = {};

  // =====================================================================================
  //  1. LES ARMES EN MAIN
  // =====================================================================================
  var BOITES = {
    pistol: [[.07, .1, .34, 0, .03, -.12, 0x2b2f38], [.06, .18, .09, 0, -.09, .02, 0x4a3a2c]],
    smg: [[.09, .13, .5, 0, .02, -.16, 0x2b2f38], [.05, .05, .2, 0, .03, -.5, 0x15171c], [.06, .22, .08, 0, -.13, -.12, 0x3c414d], [.06, .16, .08, 0, -.1, .06, 0x4a3a2c]],
    sniper: [[.08, .12, .7, 0, .02, -.1, 0x4a5a34], [.04, .04, .75, 0, .04, -.8, 0x15171c], [.07, .08, .24, 0, .14, -.12, 0x15171c], [.07, .16, .26, 0, -.03, .34, 0x4a3a2c]],
    rocket: [[.2, .2, 1.1, 0, .06, -.2, 0x4f5f3a], [.26, .26, .14, 0, .06, -.78, 0x33402a], [.15, .15, .22, 0, .06, -.92, 0xd8452e], [.07, .18, .09, 0, -.13, -.1, 0x2b2f38]]
  };
  // le vrai modèle de l'arme du jeu, fondu en une ou deux pièces pour ne pas ralentir
  function fabrique(id) {
    if (faits[id]) return faits[id].clone();
    var g = new K.Group();
    try {
      if (tel || !window.MCForge || !MCForge.MODELES[id]) throw 0;
      var src = MCForge.modele(id), tas = new Map(); src.updateMatrixWorld(true);
      src.traverse(function (o) { if (!o.isMesh) return; var L = tas.get(o.material); if (!L) tas.set(o.material, L = []); L.push(o.geometry.clone().applyMatrix4(o.matrixWorld)); });
      tas.forEach(function (L, mat) {
        var noms = Object.keys(L[0].attributes).filter(function (n) { return L.every(function (q) { return q.attributes[n]; }); }), geo = new K.Geo();
        noms.forEach(function (n) {
          var t = L[0].attributes[n].itemSize, a = [], get = ['getX', 'getY', 'getZ', 'getW'];
          L.forEach(function (q) { var at = q.attributes[n], ix = q.index, c = ix ? ix.count : at.count; for (var i = 0; i < c; i++) { var j = ix ? ix.getX(i) : i; for (var k = 0; k < t; k++) a.push(at[get[k]](j)); } });
          geo.setAttribute(n, new K.Attr(new Float32Array(a), t));
        });
        g.add(new K.Mesh(geo, mat));
      });
    } catch (e) { g = new K.Group(); K.Ln(g, BOITES[id]); }
    faits[id] = g; return g.clone();
  }
  // met une arme dans les mains d'un monstre (sert aussi au mode Duo, pour montrer l'arme de l'autre côté)
  function armer(e, id) {
    var R = REG.ARMES[id]; if (!R || !e.model || (e.arme && e.arme.id === id)) return null;
    if (e.arme) e.model.remove(e.arme.g);
    var gros = e.def.h > 3, g = fabrique(id), P = e.model.userData.parts || {}, k = (gros ? 2.1 : e.kind === 'toilet' ? 1.45 : 1.6) * R.x;
    g.scale.setScalar(k);
    var a = e.arme = { id: id, R: R, g: g, cd: 1 + rnd() * R.cd, vise: -1, raf: 0, rafT: 0, vu: 0, los: false, scan: rnd() * .3, tang: 0, yaw: 0, leve: 0, cycle: rnd() * 6, cote: 0, coteT: 0, recul: 0, gros: gros, cible: null };
    a.x = e.kind === 'toilet' ? 0 : gros ? .95 : .2; a.y = e.kind === 'toilet' ? 1.55 : gros ? 2.35 : 1.32; a.z = e.kind === 'toilet' ? -.1 : gros ? -.9 : -.62;
    if (id === 'rocket' && !gros) { a.x = .42; a.y = 1.72; a.z = -.2; }
    g.position.set(a.x, a.y, a.z); e.model.add(g);
    var an = e.animate;
    e.animate = function (dt, v) {
      var tire = a.leve > .05; if (tire && !this.duoCopie) this.yaw = a.yaw;
      an.call(this, dt, v); a.recul = max(0, a.recul - dt * 5);
      if (!tire && !this.duoCopie) { g.rotation.set(.35, 0, 0); } else g.rotation.set(a.tang + a.recul * .22, 0, 0);
      g.position.z = a.z + a.recul * .12;
      if (P.armR && P.armL && this.kind !== 'toilet' && this.kind !== 'boumeur' && !(this.windup >= 0)) {
        var t = (gros ? 1.2 : 1.35) + (tire ? a.tang : -.3); if (P.torso) P.torso.rotation.x = -.08; P.armR.rotation.x = P.armL.rotation.x = t; P.armR.rotation.z = gros ? 0 : -.2; P.armL.rotation.z = gros ? .1 : .5;
      }
    };
    return a;
  }

  // qui reçoit une arme, et laquelle
  function choisir(e) {
    var t = e.type, r = rnd(), n;
    if (e.duoCopie || e.isBoss || e.def.miniboss && t !== 'general') return null;
    var mut = t === 'mutant', toi = e.kind === 'toilet', col = t === 'colosse'; if (!mut && !toi && !col && t !== 'general') return null;
    if (e.home === 'wave' && D.wave) n = D.wave.n;
    else if (e.home === 'base' && D.attack) n = 5 + D.attack.sub * 4 + min(6, (D.basesWon || 0) * 2);
    else {   // en promenade dans le monde
      if (e.world !== 'iles' || e.home === 'depart' || !G.missions || G.missions.i < REG.SAUVAGE_MISSION || r > REG.SAUVAGE) return null;
      if (col) return 'rocket'; r = rnd(); return r < .5 ? 'pistol' : r < .8 ? 'smg' : mut ? 'sniper' : 'smg';
    }
    if (n < 3) return null;
    if (t === 'general') return 'rocket';
    if (A.armes >= REG.MAX) return null;
    if (col) return n >= 8 && r < .55 ? 'rocket' : null;
    if (r > .18 + n * .016) return null;
    r = rnd();
    if (toi) return n >= 6 ? 'smg' : 'pistol';
    if (n >= 11 && r < .16) return 'rocket';
    if (n >= 8 && r < .42) return 'sniper';
    if (n >= 5 && r < .7) return 'smg';
    return 'pistol';
  }

  // =====================================================================================
  //  2. VISER ET TIRER
  // =====================================================================================
  var v1, v2, v3;
  function centre(c, out) {
    if (c === G.player || c.hp != null && c.eye) return c.vehicle ? out.copy(c.vehicle.pos).setY(c.vehicle.pos.y + .8) : out.set(c.pos.x, c.pos.y + 1.05, c.pos.z);
    if (c.top) return out.copy(c.top); return out.set(c.pos.x, c.pos.y + (c.haut || (c === D.core ? 2 : 1.1)), c.pos.z);
  }
  function bouche(e, out) { var a = e.arme, k = a.gros ? 1.9 : .8, s = sin(e.yaw), c = cos(e.yaw), x = a.x, z = a.z - k; return out.set(e.pos.x + x * c + z * s, e.pos.y + a.y, e.pos.z - x * s + z * c); }
  function libre(de, vers) { v3.copy(vers).sub(de); var d = v3.length(); if (d < .6) return true; v3.multiplyScalar(1 / d); return !W.raycast(de, v3, d - .7); }
  function viseable(c) { return c && !c.dead && !(c.ko > 0) && !(c === G.player && c.hp <= 0); }

  function chercher(e, joueur) {
    var a = e.arme, R = a.R, best = null, bd = 1e9, bat = e.mcA && e.mcA.bat, o = bouche(e, v1);
    function essai(c, poids) { if (!viseable(c)) return; centre(c, v2); var d = v2.distanceTo(o); if (d > R.portee || d < 1.2) return; if (d * poids < bd && libre(o, v2)) { bd = d * poids; best = c; } }
    essai(joueur, bat ? .6 : 1);
    if (bat) {
      var g = e._goal; if (g && g !== joueur && (g.top || g.ko != null || g === D.core)) essai(g, .9);
      if (e.home === 'base') { if (pile.etat === 'pose' && D.zoneOf(e.pos.x, e.pos.z) === 2) essai(pile.cible, 1); var L = D.soldiers, n = 0; for (var i = bas(rnd() * 4); i < L.length && n < 7; i += 3) { if (hyp(L[i].pos.x - e.pos.x, L[i].pos.z - e.pos.z) < R.portee) { n++; essai(L[i], 1); } } }
      else if (A.vol && A.vol.quoi === 'coeur') { } else essai(D.core, 1.2);
    }
    a.cible = best; a.los = !!best; if (best) a.dist = bd;
  }

  function tirerSur(e, joueur, dt) {
    var a = e.arme, R = a.R; if (!a || e.dead) return;
    a.cd -= dt; a.scan -= dt; a.cycle += dt; a.coteT -= dt;
    var ok = I.mode === 'playing' && e.model.visible !== false && !(e.slow > 2) && (e.forceEngaged || e.chasing && G.enemies.engaged.has(e)) && e !== A.porteur;
    if (!ok) { lacher(e); a.leve = max(0, a.leve - dt * 3); return; }
    if (a.scan <= 0 && a.vise < 0 && a.raf <= 0) { a.scan = .32 + rnd() * .12; chercher(e, joueur); }
    var c = a.cible; if (!viseable(c)) { a.cible = null; a.los = false; if (a.vise >= 0) lacher(e); c = null; }
    a.leve += ((c ? 1 : 0) - a.leve) * min(1, dt * 7);
    if (!c) return;
    centre(c, v2); bouche(e, v1);
    var dx = v2.x - e.pos.x, dz = v2.z - e.pos.z, dh = hyp(dx, dz) || 1;
    if (!(a.vise >= 0 && R.fige && a.vise < R.fige)) { a.yaw = Math.atan2(-dx, -dz); a.tang = Math.atan2(v2.y - v1.y, dh); }
    // la visée : le rayon rouge du sniper, le cercle au sol de la roquette
    if (a.vise >= 0) {
      a.vise -= dt;
      if (R.fige) {
        if (a.vise > R.fige) { if (!a.dir) a.dir = new K.V3(); a.dir.copy(v2).sub(v1).normalize(); if ((a.vu += dt) > .3) { a.vu = 0; if (!libre(v1, v2)) { lacher(e); a.cd = 1; return; } } }
        rayon(e, v1, a.dir, a.vise < R.fige);
      }
      if (a.vise <= 0) { a.vise = -1; feu(e, joueur, c); lacher(e); a.cd = R.cd * (.8 + rnd() * .5); }
      return;
    }
    if (a.raf > 0) { a.rafT -= dt; if (a.rafT <= 0) { a.raf--; a.rafT = .11; feu(e, joueur, c); } return; }
    if (a.cd > 0) return;
    if (c === joueur) { if (I.time - A.tirT < REG.ECART || joueur.invuln > .6) return; A.tirT = I.time; dejaVu(e); }
    if (R.vise) {
      a.vise = R.vise; if (R.fige) { G.audio.play('tick', { pitch: 1.7, vol: .6 }); }
      else { a.but = v2.clone(); var y = W.topAt(v2.x, v2.z, v2.y + .4, v2.y - 8); if (y > -900) a.but.y = y + 1.1; cercle(a.but, R.zone, R.vise + v1.distanceTo(a.but) / R.vit); G.audio.play('fuse', { pitch: .8, vol: .7 }); }
      return;
    }
    if (R.rafale) { a.raf = R.rafale; a.rafT = 0; a.cd = R.cd * (.8 + rnd() * .5); return; }
    feu(e, joueur, c); a.cd = R.cd * (.75 + rnd() * .6);
  }
  function lacher(e) { var a = e.arme; if (!a) return; if (a.vise >= 0) a.vise = -1; a.raf = 0; if (a.ray) { a.ray.visible = false; A.rayons.push(a.ray); a.ray = null; } }

  function feu(e, joueur, c) {
    var a = e.arme, R = a.R, o = bouche(e, v1), d = v3;
    if (a.id === 'rocket') d.copy(a.but || centre(c, v2)).sub(o); else if (R.fige && a.dir) d.copy(a.dir); else d.copy(centre(c, v2)).sub(o);
    var l = d.length() || 1; d.multiplyScalar(1 / l); var f = R.flou * (c === joueur ? 1 : .5); d.x += (rnd() - .5) * 2 * f; d.y += (rnd() - .5) * f; d.z += (rnd() - .5) * 2 * f; d.normalize();
    a.recul = 1; var pr = { pos: o.clone(), vel: d.clone().multiplyScalar(R.vit), dmg: R.dmg, owner: 'enemy', size: R.taille, color: R.coul, grav: 0, life: R.portee * 1.5 / R.vit, mcZ: { a: a.id, r: R.zone || 0, k: a.gros ? 1.35 : 1 } };
    if (R.zone) { pr.splash = R.zone; pr.rocket = !tel; }
    if (c !== joueur) pr._cible = c;
    G.projectiles.spawn(pr); G.effects.muzzle(o, a.gros ? 1.1 : .6);
    var dj = o.distanceTo(joueur.pos); if (dj < 70) G.audio.play('shot', { weapon: R.son, vol: max(.12, .75 - dj / 90), pitch: .85 });
  }
  // les tirs qui visent autre chose que le joueur, et l'explosion des roquettes
  function suivreTirs(dt) {
    var L = G.projectiles.list; for (var i = L.length - 1; i >= 0; i--) {
      var p = L[i], c = p && p._cible; if (!c) continue; if (c.dead || c.ko > 0) { p._cible = null; continue; }
      centre(c, v2); var pas = p.vel.length() * dt, d = p.pos.distanceTo(v2);
      if (d < (c === pile.cible || c === D.core ? 1.9 : .9) + pas * .6) { if (!p.mcZ.r) { c.hurt(p.dmg * 1.4, p.pos); } p.pos.copy(v2); G.projectiles.impact(p); G.projectiles.remove(i); }
    }
  }
  function boum(p) {
    var z = p.mcZ.r, q = p.pos, j = G.player, d, k = p.mcZ.k || 1, i;
    if (I.world !== 'iles' && !j) return;
    var jp = j.vehicle ? j.vehicle.pos : j.pos; d = hyp(jp.x - q.x, jp.y + .9 - q.y, jp.z - q.z); if (d < z + .8) j.hurt(max(6, p.dmg * k * (1 - d / (z + 1.6))), q);
    var bat = D && (D.wave && dansFort(q.x, q.z) || D.attack && dansBase(q.x, q.z)); if (!bat || p.duoCopie) return;
    var x0 = bas(q.x), y0 = bas(q.y), z0 = bas(q.z), a, b, c; for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) for (c = -1; c <= 1; c++) if (abs(a) + abs(b) + abs(c) < 3) D.damageBlock(x0 + a, y0 + b, z0 + c, REG.ROQUETTE_BLOC * k * (a || b || c ? .7 : 1.3));
    D.list.slice().forEach(function (t) { var r = t.top.distanceTo(q); if (r < z + .6) t.hurt(55 * k * (1 - r / (z + 1.5))); });
    if (D.attack) { for (i = 0; i < D.soldiers.length; i++) { a = D.soldiers[i]; if (a.pos.distanceTo(q) < z) a.hurt(45); } if (pile.etat === 'pose' && pile.p.distanceTo(q) < z + 1.5) pile.cible.hurt(45); }
    if (D.wave && D.core.pos.distanceTo(q) < z + 1.5) D.hurtCore(40);
  }
  // le rayon rouge du sniper
  function rayon(e, de, dir, fige) {
    var a = e.arme, m = a.ray; if (!m) { m = a.ray = A.rayons.pop(); if (!m) { m = a.ray = new K.Mesh(new K.Box(1, 1, 1), new K.Basic({ color: 0xff2a3a, transparent: true, opacity: .55, depthWrite: false })); m.frustumCulled = false; m.renderOrder = 5; G.scene.add(m); } }
    var h = W.raycast(de, dir, a.R.portee * 1.2), l = a.R.portee * 1.2; if (h) { l = h.dist || h.t || h.d || (h.x != null ? hyp(h.x + .5 - de.x, h.y + .5 - de.y, h.z + .5 - de.z) : l); }
    if (a.cible === G.player && !fige) l = min(l, de.distanceTo(centre(G.player, v2)) - .3);
    var ep = fige ? .075 : .03 + .012 * sin(A.t * 30); m.visible = true; m.material.opacity = fige ? .95 : .5; m.scale.set(ep, ep, l); m.position.copy(de).addScaledVector(dir, l / 2); m.lookAt(v3.copy(de).addScaledVector(dir, l + 1));
  }
  function cercle(p, r, dur) { var m = G.enemies.warnRing(p.clone().setY(p.y - 1.05), r, 0xff5a1a, dur); A.cercles.push([m, dur + .1]); }
  function dejaVu(e) {
    var s = M.s, id = e.arme.id; if (s['vu_' + id]) return; s['vu_' + id] = 1;
    O.toast({ pistol: '🔫 Zombie armé ! Bouge, ses balles sont lentes', smg: '🔫 MITRAILLETTE ! Cache-toi derrière un mur', sniper: '🎯 SNIPER ! Rayon rouge épais : saute de côté', rocket: '🚀 ROQUETTE ! Sors vite du cercle orange' }[id], '#ffb347', true);
  }

  // =====================================================================================
  //  3. RESTER AU-DESSUS DU SOL
  // =====================================================================================
  function dansFort(x, z, m) { var f = D.fort; return f && hyp(x - f.x - .5, z - f.z - .5) < f.r + (m == null ? 6 : m); }
  function dansBase(x, z, m) { var b = D.base; return b && max(abs(x - b.x - .5), abs(z - b.z - .5)) < b.half + (m == null ? 16 : m); }
  function plancher(x, y, z) { if (!D) return false; return !!(D.wave && y <= D.fort.y && dansFort(x, z) || (D.attack || A.loin) && y <= D.base.y && dansBase(x, z)); }

  // La Base Choops ne se creuse pas : murs, sol et bâtiments résistent aux zombies et à leurs explosions. Seul le portail peut céder.
  // Les machines et les blocs que le joueur a posés comme défenses, et les explosions du joueur, gardent leurs règles.
  function dansMurs(x, y, z) {
    var b = D && D.base; if (b && (D.attack || A.loin) && !A.mien && I.world === 'iles' && y <= b.y && y > b.y - 20 && dansBase(x, z, 90)) return true;   // ni autour : plus de trous devant le portail
    if (!b || A.mien || I.world !== 'iles' || y < b.y - 14 || y > b.y + 40 || !dansBase(x + .5, z + .5, 2.6)) return false;
    return !(D.gateCells && D.gateCells.has(x + ',' + y + ',' + z)) && !(D.placeAt && D.placeAt(x, y, z));
  }
  // Tout le monde passe par le portail : on suit les chemins des soldats au lieu de foncer dans un mur.
  function praticable(p, dx, dz, w) { for (var d = .9; d <= 3.3; d += .8) { var y = W.topAt(p.x + dx * (d + w), p.z + dz * (d + w), p.y + 1.5, p.y - 4); if (y < -900 || W.solid(p.x + dx * (d + w), p.y + 2.2, p.z + dz * (d + w))) return false; } return true; }
  var DEV = [.6, -.6, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2];
  function contourner(e, x, z) {   // un vieux trou ou un rocher sur la route : on passe à côté
    var m = e.mcA, p = e.pos, a = Math.atan2(z - p.z, x - p.x), i, k = m.sens || (m.sens = rnd() < .5 ? 1 : -1); m.essais = (m.essais || 0) + 1; if (m.essais % 5 === 0) m.sens = -k;
    for (i = 0; i < DEV.length; i++) { var b = a + DEV[i] * k, dx = cos(b), dz = sin(b); if (praticable(p, dx, dz, e.def.w)) { m.dev = { x: p.x + dx * 60, z: p.z + dz * 60, t: I.time + .7 + rnd() * .8 }; return; } }
  }
  function chemin(e, g) {
    var m = e.mcA, p = e.pos, z = D.zoneOf(p.x, p.z), G = g.pos, geant = e.type === 'gigaFeu', zg = geant && z === 0 ? -1 : D.zoneOf(G.x, G.z), c = m.ch;
    if (zg === z && (z > 0 || hyp(G.x - p.x, G.z - p.z) < 16)) { m.ch = null; return g; }
    if (!c || c.z !== z || c.zg !== zg || I.time > c.t) { c = m.ch = { z: z, zg: zg, t: I.time + 5 + rnd() * 3, i: -1, L: geant && z === 0 ? D.pathTo(p, D.wp.gateFar).concat([D.wp.gateOut]) : D.pathTo(p, G) }; }
    if (c.i < 0) { c.i = 0; if (c.L.length > 1 && hyp(c.L[1].x - p.x, c.L[1].z - p.z) < hyp(c.L[1].x - c.L[0].x, c.L[1].z - c.L[0].z) + 2) c.i = 1; }   // jamais de demi-tour vers un point déjà passé
    while (c.i < c.L.length - 1 && hyp(c.L[c.i].x - p.x, c.L[c.i].z - p.z) < 1.6 + e.def.w) c.i++;
    var q = c.L[c.i]; if (!q) return g; m.vrai = g; if (!m.pc) m.pc = { pos: new K.V3(), vehicle: null, hurt: function () { } }; m.pc.pos.set(q.x, p.y, q.z);
    if (z === 0 && e._stuck && !(m.dev && I.time < m.dev.t) && !auPortail(e)) { contourner(e, q.x, q.z); e._stuck = false; }
    if (m.dev && I.time < m.dev.t) m.pc.pos.set(m.dev.x, p.y, m.dev.z); return m.pc;
  }
  function auPortail(e) { var p = e.pos, w = D.wp.gateOut; return D.zoneOf(p.x, p.z) === 0 && abs(p.x - w.x) < 5.5 && abs(p.z - w.z) < 4 + e.def.w; }
  function frapperPortail(e) {
    var p = e.pos, b = D.base; if (!D.attack || e.type === 'gigaFeu' || !auPortail(e)) return;
    var x = bas(p.x), y; for (y = 0; y < 3; y++) if (W.solid(min(b.gate.x + 3, max(b.gate.x - 3, x + .5)), b.gate.y + y + .5, b.gate.z)) { D.attackBlocks(e, { pos: { x: min(b.gate.x + 3, max(b.gate.x - 3, p.x)), y: p.y, z: b.gate.z + 2 } }); return; }
  }

  function poserSur(e, x, z, sol, bruit) {
    var h = Math.ceil(e.def.h), y = W.topAt(x, z, sol + 9, sol - 1); if (y < sol) return false;
    if (e.home === 'base') { if (y > sol + 1 || D.zoneOf(x, z) !== D.zoneOf(e.pos.x, e.pos.z)) return false; bruit = null; }   // jamais à travers ou par-dessus un mur de la base
    for (var i = 1; i <= h; i++) if (W.solid(x, y + i + .5, z)) return false;
    var p = e.pos; if (bruit !== null) terre(p.x, sol + 1, p.z); p.set(x, y + 1.05, z); e.vel.set(0, bruit === null ? 1 : 4.5, 0); e._st = null; e._stuck = false; if (e.mcA) e.mcA.bl = null;
    if (bruit !== null) terre(x, y + 1, z); if (bruit !== false && bruit !== null && O.dist(x, z) < 40) G.audio.play('break', { pitch: .7, vol: .5 }); A.sortis = (A.sortis || 0) + 1; return true;
  }
  function terre(x, y, z) { G.effects.burst(new K.V3(x, y + .2, z), [0x6b4a2f, 0x8a6a48, 0x4a3524], 9, 4, .6, .16); }
  function degager(e, sol, de, a) {
    var g = e._goal && e._goal.pos || (e.home === 'wave' ? D.core.pos : pile.p), dx = g.x - e.pos.x, dz = g.z - e.pos.z, d = hyp(dx, dz) || 1, ang = Math.atan2(dz, dx), r, k;
    for (r = de; r <= a; r += .8) for (k = 0; k < 7; k++) { var t = ang + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .5, x = bas(e.pos.x + cos(t) * min(r, d)) + .5, z = bas(e.pos.z + sin(t) * min(r, d)) + .5; if (poserSur(e, x, z, sol)) return true; }
    return false;
  }
  function auDessus(e, dt) {
    var fort = e.home === 'wave', sol, p = e.pos; if (fort ? !D.wave || !dansFort(p.x, p.z, -1) : !D.attack || !dansBase(p.x, p.z, 80)) return; sol = fort ? D.fort.y : D.base.y;
    if (!fort && D.zoneOf(p.x, p.z) === 0) { var mt = e.mcA; if (p.y < sol - 1.4) { mt.trou = (mt.trou || 0) + dt; if (mt.trou > 3) { mt.trou = 0; if (!degager(e, sol, 2, 16)) mt.trou = 1.5; } } else mt.trou = 0; return; }   // tombé dans un vieux trou : il en ressort
    var m = e.mcA; if (p.y < sol + .55 && p.y > sol - 40) { m.trou = (m.trou || 0) + dt; if (m.trou > REG.TROU) { m.trou = 0; if (!degager(e, sol, 1.2, 9)) m.trou = -.6; } } else m.trou = 0;
    // celui qui n'avance plus grimpe par-dessus l'obstacle
    var g = e._goal; if (!g || !g.pos || e.type === 'gigaFeu') return; var d = hyp(g.pos.x - p.x, g.pos.z - p.z), b = m.bl;
    if (!b || b.g !== g && abs(d - b.d) > 3 || d < b.d - 1 || d < (e.def.reach || 1.7) + 1 || (e.arme && e.arme.cible) || (e._bcd || 0) > 0 && e._stuck) { m.bl = { d: d, t: 0, g: g }; return; }
    b.t += dt; if (b.t > REG.BLOQUE) { m.bl = null; degager(e, sol, 1.6, 5); }
  }

  // =====================================================================================
  //  4. LA MÉGA-PILE (base) ET LE CŒUR (fort) : À PROTÉGER À TOUT PRIX
  // =====================================================================================
  var pile = { etat: 'absente', hp: 0, max: 1, p: null, cible: null, t: 0, budget: 0, touche: -99 };
  function modelePile() {
    var g = new K.Group(), c = new K.Group(), cy = function (r1, r2, h, y, col, em, s) { var m = new K.Mesh(new K.Cyl(r1, r2, h, s || 20), new K.Lambert({ color: col, emissive: em || 0, emissiveIntensity: em ? .55 : 0 })); m.position.y = y; m.castShadow = true; c.add(m); return m; };
    cy(.86, .86, 1.5, 1.05, 0x23c26a, 0x0a5a2c); cy(.88, .88, .42, .3, 0x20262f); cy(.88, .88, .3, 1.92, 0xffc93a, 0x6a4a00); cy(.8, .87, .14, 2.13, 0xe0a51e); cy(.34, .34, .26, 2.32, 0xdfe6ee);
    K.Ln(c, [[.17, .3, .05, -.27, 1.34, -.85, 0xffffff], [.17, .3, .05, .27, 1.34, -.85, 0xffffff], [.09, .16, .05, -.27, 1.3, -.88, 0x14181f], [.09, .16, .05, .27, 1.3, -.88, 0x14181f], [.34, .06, .05, 0, 1.02, -.88, 0x14181f], [.06, .1, .05, -.18, 1.06, -.87, 0x14181f], [.06, .1, .05, .18, 1.06, -.87, 0x14181f], [.14, .08, .04, -.46, 1.1, -.76, 0xff8fa8], [.14, .08, .04, .46, 1.1, -.76, 0xff8fa8]]); K.Ln(c, [[.12, .34, .04, .07, .92, .87, 0xffe14a], [.12, .34, .04, -.07, .68, .87, 0xffe14a], [.3, .1, .04, 0, .8, .87, 0xffe14a]]);
    var so = new K.Mesh(new K.Cyl(1.8, 2.05, .22, 8), new K.Lambert({ color: 0x4a5260 })); so.position.y = .11; so.receiveShadow = true; var an = new K.Mesh(new K.Tore(1.66, .07, 8, 32), new K.Basic({ color: 0x5dffa0 })); an.rotation.x = PI / 2; an.position.y = .24;
    c.position.y = .2; g.add(so, an, c); g.userData = { corps: c, anneau: an }; c.scale.setScalar(1.45); return g;
  }
  function modeleCoeur() { var g = new K.Group(), m = new K.Mesh(new K.Sphere(.5, 4, 2), new K.Lambert({ color: 0x9ff3ff, emissive: 0x3fd8ff, emissiveIntensity: .9 })); m.scale.y = 1.5; g.add(m); return g; }
  function placer() {   // un bout de sol plat au milieu de la base
    var b = D.base, c = b.center, y = b.y, best = null; for (var r = 3; r < 26 && !best; r++) for (var k = 0; k < r * 6; k++) {
      var t = k / (r * 6) * PI * 2, x = bas(c.x + cos(t) * r), z = bas(c.z + sin(t) * r), ok = D.zoneOf(x, z) === 2; for (var i = -3; i <= 3 && ok; i++) for (var j = -3; j <= 3 && ok; j++) if (W.topAt(x + i, z + j, y + 12, y - 1) !== y) ok = false;
      if (ok) { best = { x: x + .5, y: y + 1, z: z + .5 }; break; }
    }
    return best || { x: c.x, y: y + 1, z: c.z + 4 };
  }
  function creerPile() {
    if (!D.base) return; pile.s = placer(); pile.p = new K.V3(pile.s.x, pile.s.y, pile.s.z); pile.m = modelePile(); pile.m.position.copy(pile.p); pile.m.rotation.y = 0; O.racine.add(pile.m); pile.max = pile.hp = pvPile(); pile.etat = M.s.vols > M.s.rendues ? 'volee' : 'pose';
    pile.sac = pile.m.userData.corps; pile.rayon = K.beam(0x5dffa0, 26, .35); pile.rayon.visible = false; O.racine.add(pile.rayon);
    pile.cible = { pos: pile.p, vehicle: null, dead: false, haut: 1.8, pile: true, hurt: function (n) {
      if (pile.etat !== 'pose' || !D.attack) return; if (!D.ally()) return; var q = min(n, pile.budget); if (q <= 0) return; pile.budget -= q; pile.hp -= q; pile.touche = A.t; pile.choc = 1;
      if (pile.hp < pile.max * .5 && !pile.m50) { pile.m50 = 1; O.toast('🔋 La Méga-Pile n\'a plus que la moitié de son énergie ! Chasse les zombies autour d\'elle', '#ffb347', true); }
      if (pile.hp < pile.max * .2 && !pile.m20) { pile.m20 = 1; O.toast('🚨 VITE ! Ils vont arracher la Méga-Pile !', '#ff4d5e', true); G.audio.play('alarm'); }
      if (pile.hp <= 0) { pile.hp = 0; voler('pile'); }
    } };
  }
  function pvPile() { var n = OC.mcPile && OC.mcPile.bouclier ? 1.5 : 1; return REG.PILE.hp * n; }

  // un zombie s'empare de l'objet et file vers la sortie
  function voler(quoi, pres) {
    var set = quoi === 'pile' ? D.baseEnemies : D.waveEnemies, de = pres || (quoi === 'pile' ? pile.p : D.core.pos), best = null, bd = 1e9;
    set.forEach(function (e) { if (e.dead || e.type === 'general' || e.type === 'gigaFeu' || e.kind === 'boumeur') return; var d = hyp(e.pos.x - de.x, e.pos.z - de.z) + (e.type === 'colosse' ? 6 : 0) + (e.arme ? 3 : 0); if (d < bd) { bd = d; best = e; } });
    if (!best || bd > 40) { if (quoi === 'pile') pile.hp = pile.max * .1; return false; }
    var v = A.vol || (A.vol = { quoi: quoi, n: 0 }); v.etat = 'porte'; v.t = 0; v.n++; A.porteur = best; lacher(best);
    best.def = Object.assign({}, best.def, { speed: quoi === 'pile' ? REG.PILE.vitesse : REG.COEUR.vitesse }); best.hp = max(best.hp, best.def.hp * .8);
    if (!v.g) { v.g = new K.Group(); v.obj = quoi === 'pile' ? pile.sac : modeleCoeur(); v.obj.position.set(0, 0, 0); v.g.add(v.obj); v.ray = K.beam(quoi === 'pile' ? 0x5dffa0 : 0x5ff0ff, 30, .3); v.g.add(v.ray); O.racine.add(v.g); }
    v.obj.scale.setScalar(quoi === 'pile' ? .62 : 1); v.p = v.p || new K.V3(); v.route = sortie(quoi, best); v.i = 0;
    if (quoi === 'pile') pile.etat = 'porte';
    if (v.n === 1) O.popup(quoi === 'pile' ? { title: '🚨 ILS ONT VOLÉ LA MÉGA-PILE !', text: 'Un zombie s\'enfuit avec elle vers le portail nord. Rattrape-le avant qu\'il sorte de la base !', sub: 'Suis la flèche et le rayon vert', color: '#ff4d5e' } : { title: '🚨 ILS EMPORTENT LE CŒUR DU FORT !', text: 'Un zombie l\'a pris sur son dos. Bats-le avant qu\'il quitte l\'île !', sub: 'Suis la flèche et le rayon bleu', color: '#ff4d5e' });
    else O.toast('🚨 Un autre zombie l\'a reprise !', '#ff4d5e', true);
    G.audio.play('alarm'); return true;
  }
  function sortie(quoi, e) {
    if (quoi === 'pile') { var f = D.wp.gateFar, L = D.pathTo(e.pos, f).map(function (q) { return { x: q.x, z: q.z }; }); L.push({ x: f.x, z: f.z - 6 }); return L; }
    var c = D.core.pos, b = null, m = -1; D.fort.spawns.forEach(function (s) { var d = hyp(s.x - c.x, s.z - c.z), a = d - hyp(s.x - e.pos.x, s.z - e.pos.z) * .6; if (d > 18 && a > m) { m = a; b = s; } }); return [b || D.fort.spawns[0]];
  }
  function tomber() { var v = A.vol, e = A.porteur; v.etat = 'sol'; v.t = 0; v.p.copy(e.pos); var y = W.topAt(v.p.x, v.p.z, v.p.y + 2, v.p.y - 30); if (y > -900) v.p.y = y + 1; A.porteur = null; if (v.quoi === 'pile') pile.etat = 'sol'; O.toast(v.quoi === 'pile' ? '🔋 La Méga-Pile est par terre ! Touche-la pour la remettre à sa place' : '💎 Le Cœur est par terre ! Touche-le pour le remettre à sa place', '#5bd75b', true); }
  function rendre(qui) {
    var v = A.vol; if (!v) return; O.eclat(v.p.x, v.p.y + 1, v.p.z, [0x5dffa0, 0xffffff, 0xffd34d], 40); fermerVol(); O.son('gate');
    if (v.quoi === 'pile') { pile.etat = 'pose'; pile.hp = max(pile.hp, pile.max * REG.PILE.retour); pile.m20 = 0; } else D.core.hp = max(D.core.hp, D.core.max * REG.COEUR.retour);
    O.toast((v.quoi === 'pile' ? '🔋 La Méga-Pile est revenue à sa place' : '💎 Le Cœur est revenu à sa place') + (qui ? ' grâce aux soldats' : ' ! Bien joué'), '#5bd75b', true);
  }
  function fermerVol() { var v = A.vol; if (!v) return; if (v.quoi === 'pile') { pile.sac.scale.setScalar(1.45); pile.sac.position.set(0, .2, 0); pile.m.add(pile.sac); } O.racine.remove(v.g); A.vol = null; A.porteur = null; if (D.coreModel) D.coreModel.visible = true; }
  function perdu() {
    var v = A.vol, q = v.quoi; fermerVol();
    if (q === 'coeur') { D.wave && (D.wave._mcVol = 2); D.hurtCore(1e6); return; }
    pile.etat = 'volee'; pile.hp = 0; M.s.vols++; D.endBaseAttack(false); camp(); O.sauver();
    O.popup({ title: 'LA MÉGA-PILE EST PARTIE...', text: 'Les zombies l\'ont emportée dans leur cachette, au nord de la base. Rien n\'est perdu : va la reprendre !', sub: 'Suis la flèche. Elle est bien gardée', color: '#ffb347' }); O.son('portal');
  }
  function volVivant(dt, joueur) {
    var v = A.vol, e = A.porteur, P = REG[v.quoi === 'pile' ? 'PILE' : 'COEUR']; v.t += dt; if (v.invite) { v.g.position.copy(v.p); return; }
    if (v.quoi === 'pile' ? !D.attack : !D.wave) { if (v.quoi === 'pile') { rendre(true); } else fermerVol(); return; }
    if (v.quoi === 'coeur') { D.coreModel.visible = false; }
    if (v.etat === 'porte') {
      if (!e || e.dead) { if (e) tomber(); else { v.etat = 'sol'; v.t = 0; } return; }
      v.p.set(e.pos.x, e.pos.y + e.def.h * .98, e.pos.z); v.g.position.copy(v.p); v.g.rotation.y = e.yaw + sin(A.t * 9) * .12;
      var q = v.route[v.i]; if (q && hyp(q.x - e.pos.x, q.z - e.pos.z) < max(2, (e.def.reach || 1.7) * .75)) v.i++; if (v.i >= v.route.length) perdu();
    } else {
      v.g.position.set(v.p.x, v.p.y + .3 + abs(sin(A.t * 2.4)) * .3, v.p.z); v.g.rotation.y = A.t * 1.5;
      if (hyp(joueur.pos.x - v.p.x, joueur.pos.z - v.p.z) < 2.4 && abs(joueur.pos.y - v.p.y) < 3.5 && joueur.hp > 0) { rendre(); return; }
      var set = v.quoi === 'pile' ? D.baseEnemies : D.waveEnemies, pris = null; if (v.t > 3) set.forEach(function (z) { if (!z.dead && z.type !== 'general' && z.type !== 'gigaFeu' && z.kind !== 'boumeur' && hyp(z.pos.x - v.p.x, z.pos.z - v.p.z) < 1.8 && abs(z.pos.y - v.p.y) < 2.5) pris = z; });
      if (pris) voler(v.quoi, v.p); else if (v.t > (P.seule || P.seul)) rendre(true);
    }
  }
  // la cachette des voleurs : on va y reprendre la pile
  function camp() {
    if (A.camp || !D.base) return; var f = D.wp.gateFar, x, z, y, k = 0; do { x = f.x + (rnd() - .5) * 50; z = f.z - 38 - rnd() * 22; y = O.sol(x, z, 48, 12); } while (++k < 30 && (y == null || W.isWater(x, y + .1, z) || abs(y - D.base.y) > 9)); if (y == null) { M.s.rendues = M.s.vols; pile.etat = 'pose'; return; }
    var g = new K.Group(); K.Ln(g, [[1.3, .1, 1.3, 0, .05, 0, 0x6b4a2f], [1.6, 1.1, .1, 0, .6, .9, 0x7a4a86], [.1, 1.1, 1.6, .9, .6, 0, 0x5d3a68]]); var c = modelePile().userData.corps; c.scale.setScalar(.8); g.add(c); g.add(K.beam(0x5dffa0, 40, .5)); g.position.set(x, y, z); O.racine.add(g); A.camp = { x: x, y: y, z: z, g: g, z0: false };
  }
  function campVivant(j) {
    var c = A.camp, d = hyp(j.pos.x - c.x, j.pos.z - c.z); c.g.visible = d < 200; cap(c.x, c.y + 1.5, c.z, d < 260);
    if (!c.z0 && d < 42) { c.z0 = true; c.L = ['mutant', 'mutant', 'mutant', 'toilet', 'mutant'].map(function (t, i) { var a = i / 5 * PI * 2, x = c.x + cos(a) * 4, z = c.z + sin(a) * 4, y = O.sol(x, z, c.y + 8, c.y - 8), e = G.enemies.spawn(t, x, (y == null ? c.y : y) + .1, z, 'mc-camp'); e.forceEngaged = true; adopter(e); armer(e, ['sniper', 'pistol', 'smg', 'smg', 'pistol'][i]); return e; }); O.toast('🔋 La Méga-Pile est là ! Bats ses gardiens et reprends-la', '#5dffa0', true); }
    if (d < 2.4 && abs(j.pos.y - c.y) < 3.5 && c.z0 && c.L.every(function (e) { return e.dead || hyp(e.pos.x - c.x, e.pos.z - c.z) > 14; })) { finCamp(); O.bravo({ title: 'MÉGA-PILE RETROUVÉE !', text: '🔋 Elle est déjà de retour au centre de la base. Les soldats t\'applaudissent !', color: '#5dffa0' }, 150, 'quete'); }
  }
  function finCamp() { M.s.rendues = M.s.vols; if (A.camp) { O.racine.remove(A.camp.g); A.camp = null; } if (pile.p) { pile.etat = 'pose'; pile.max = pvPile(); pile.hp = pile.max; } }
  function cap(x, y, z, ok) { if (ok !== false && I.world === 'iles') { var m = G.missions; m.targetPos = (A.cap || (A.cap = new K.V3())).set(x, y, z); } }

  // =====================================================================================
  //  5. OÙ VA CHAQUE ZOMBIE
  // =====================================================================================
  // chacun attaque la pile par son côté, sans entrer dedans
  function aLaPile(e) { var q = e.mcA.pp || (e.mcA.pp = { pos: new K.V3(), vehicle: null, pile: true, hurt: function (n) { pile.cible.hurt(n); } }), dx = e.pos.x - pile.p.x, dz = e.pos.z - pile.p.z, d = hyp(dx, dz) || 1; q.pos.set(pile.p.x + dx / d * 1.1, pile.p.y, pile.p.z + dz / d * 1.1); return q; }
  function point(e, x, y, z) { var q = e.mcA.pt || (e.mcA.pt = { pos: new K.V3(), vehicle: null, hurt: function () { } }); q.pos.set(x, y, z); return q; }
  function adopter(e) {
    var m = e.mcA = { bat: e.home === 'wave' ? 'fort' : e.home === 'base' ? 'base' : '' };
    redresser(e); if (e.duoCopie) return; if (doitSortir(e)) sortir(e); var g00 = e.goal, g0 = m.bat !== 'base' || !g00 ? g00 : function (j) { var s = e._side; if (D.zoneOf(e.pos.x, e.pos.z) === 0) { e._side = 0; e._wallX = D.base.gate.x; } else e._wallX = void 0; if (m.pc && e._goal === m.pc) e._goal = m.vrai || null; var g = g00.call(e, j); e._side = s; return g; }, id = e.arme ? null : choisir(e);
    if (id) { armer(e, id); if (!m.bat) { e.aggro = max(e.def.aggro, REG.ARMES[id].portee * .8); } }
    if (m.bat === 'base' && !e.arme && (e.type === 'mutant' || e.kind === 'toilet')) m.voleur = rnd() < .4;
    endurcir(e); if (e.mcPrison || !m.bat && !e.arme && e.home !== 'mc-camp') return;
    e.goal = function (j) { var g = g0 ? g0.call(e, j) : null, r = but(e, j, g); if (m.bat === 'base' && r && e !== A.porteur && !(r === m.pt && e.arme)) r = chemin(e, r); if (r !== g && m.bat && r) e._goal = r; return r; };
    if (m.bat === 'base' && e.def.h > 2.9 && e.type !== 'gigaFeu') e.def = Object.assign({}, e.def, { h: 2.9 });   // les grands passent sous le portail
  }
  // les mutants et les colosses se penchaient en arrière, les bras dans le dos : on les remet dans le bon sens
  function redresser(e) {
    if (e.type !== 'mutant' && e.type !== 'colosse') return; var P = e.model && e.model.userData.parts; if (!P || !P.torso || !P.armL) return;
    var an = e.animate; e.animate = function (dt, v) { an.call(this, dt, v); if (this.arme && !(this.windup >= 0)) return; P.torso.rotation.x *= -.4; P.armL.rotation.x *= -1; P.armR.rotation.x *= -1; };
  }
  function but(e, j, g) {
    var m = e.mcA, v = A.vol, a = e.arme, p = e.pos;
    if (e === A.porteur && v) { var q = v.route[v.i] || v.route[v.route.length - 1]; e.cd = 1; return point(e, q.x, p.y, q.z); }
    if (m.bat === 'fort' && v && v.quoi === 'coeur') { if (v.etat === 'sol' && !a) { e.cd = max(e.cd, .3); return point(e, v.p.x, v.p.y, v.p.z); } if (!g || g === D.core) g = j; }
    if (m.bat === 'base' && D.attack && D.ally()) {
      if (v && v.etat === 'sol' && !a && hyp(v.p.x - p.x, v.p.z - p.z) < 26) { e.cd = max(e.cd, .3); return point(e, v.p.x, v.p.y, v.p.z); }
      if (pile.etat === 'pose' && D.zoneOf(p.x, p.z) === 2 && e.type !== 'gigaFeu') { var soldat = g && g.ko != null, jo = g === j; if (m.voleur && A.voleurs < REG.PILE.voleurs || !soldat && !jo && !e._side) { A.voleurs2 = (A.voleurs2 || 0) + 1; g = aLaPile(e); } }
    }
    // un tireur garde ses distances : il s'arrête, tire, fait un pas de côté, puis avance de nouveau
    if (a && a.cible && a.leve > .3) {
      var d = a.dist || 99, tient = m.bat ? a.cycle % 14 < 9 : true, G0 = a.R.garde;
      if (d < G0 * 1.15 && tient && (d > 2.6 || a.cible !== j)) {
        e._bcd = .5; e.cd = max(e.cd, .4); if (a.coteT <= 0) { a.coteT = 1 + rnd() * 1.4; a.cote = a.vise >= 0 || rnd() < .4 ? 0 : rnd() < .5 ? -1 : 1; }
        var s = sin(a.yaw), c = cos(a.yaw), dos = d < G0 * .45 && !m.bat ? -4 : 0; if (a.vise >= 0 || a.raf > 0) dos = 0;
        var l = a.vise >= 0 || a.raf > 0 ? 0 : a.cote * 4.5; return l || dos ? point(e, p.x + c * l - s * dos, p.y, p.z - s * l - c * dos) : point(e, p.x - s * .3, p.y, p.z - c * .3);
      }
    }
    return g;
  }

  // =====================================================================================
  //  5 bis. PLUS DURS À BATTRE
  // =====================================================================================
  function niveau() { var R = REG.DUR, i = G.missions ? G.missions.i : 0; return max(R.MIN, min(1, (i - R.DE) / (R.A - R.DE))); }
  function endurcir(e) {
    var R = REG.DUR, d = e.def; if (e.mcDur || e.duoCopie || e.isBoss || e.type === 'gigaFeu' || e.type === 'general' || d.miniboss || !(d.dmg > 0) || !(e instanceof A.Classe)) return; e.mcDur = 1;
    var n = niveau() * (e.home === 'depart' ? .5 : 1), bat = e.home === 'wave' || e.home === 'base', k = 1 + n * (bat ? R.pvBat : R.pv); e.hp *= k;
    e.def = Object.assign({}, d, { hp: d.hp * k, dmg: d.dmg * (1 + n * R.dmg), shotDmg: d.shotDmg && d.shotDmg * (1 + n * R.dmg), speed: d.speed * (1 + n * R.vit), cd: d.cd && d.cd * (1 - n * R.cd) });
    if (e.type !== 'mutant' || e.home === 'mc-prison' || n < .4) return; var r = rnd(); if (r < R.casque * n) tenue(e, 'casque'); else if (!e.arme && r < (R.casque + R.bouclier) * n) tenue(e, 'bouclier');
  }
  // un casque (il encaisse les tirs dans la tête) ou une porte en guise de bouclier (il arrête les coups de face)
  function tenue(e, nom) {
    if (!e.model || e.mcT) return; var P = e.model.userData.parts || {}, g = new K.Group();
    if (nom === 'casque') {
      var m = new K.Mesh(new K.Sphere(.33, 14, 7, 0, PI * 2, 0, PI * .56), new K.Lambert({ color: 0x6f7a86 })); m.scale.set(1, .95, 1.08); m.castShadow = true; g.add(m); K.Ln(g, [[.74, .06, .8, 0, -.05, 0, 0x4a535e], [.1, .2, .72, 0, .2, 0, 0xd8452e]]);
      g.position.set(0, (e.headY ? 0 : 0) + 1.72, -.12); e.model.add(g); g.userData.tete = P.head || null;
    } else {
      K.Ln(g, [[1.02, 1.62, .1, 0, 0, 0, 0x7a5230], [.9, .12, .14, 0, .5, 0, 0x4a535e], [.9, .12, .14, 0, -.5, 0, 0x4a535e], [.1, .1, .16, .34, 0, -.02, 0xffd34d], [.3, .24, .12, -.12, .18, -.01, 0x2b2f38]]);
      g.position.set(0, .98, -.62); g.rotation.x = .06; e.model.add(g); e.def = Object.assign({}, e.def, { speed: e.def.speed * .88 });
    }
    e.mcT = { nom: nom, g: g, pv: nom === 'casque' ? REG.DUR.pvCasque : REG.DUR.pvBouclier }; return e.mcT;
  }
  function suivreTete(e) { var q = e.mcT, t = q.g.userData.tete; if (!t) return; e.model.updateMatrixWorld(true); v1.set(0, .17, .02); t.localToWorld(v1); e.model.worldToLocal(v1); q.g.position.copy(v1); q.g.rotation.set(t.rotation.x * .5, 0, t.rotation.z); }
  // combien de dégâts passent vraiment (0 : le coup est arrêté)
  function encaisser(e, n, dir, o) {
    var q = e.mcT, p; if (!q || o && o.sacred) return n; var face = false, tete = !!(o && o.head);
    if (q.nom === 'bouclier') { if (!dir || o && o.explosive) { q.pv -= n * .6; if (q.pv <= 0) casser(e); return n; } p = hyp(dir.x, dir.z) || 1; face = (-sin(e.yaw) * dir.x - cos(e.yaw) * dir.z) / p < -.3; } else face = tete;
    if (!face) return n; q.pv -= n; v1.set(e.pos.x - sin(e.yaw) * .7, e.pos.y + (tete ? 1.9 : 1.1), e.pos.z - cos(e.yaw) * .7); G.effects.burst(v1, [0xffe08a, 0xffffff, 0x9aa4b0], 5, 4, .3, .09);
    if (I.time - (A.ting || -9) > .09) { A.ting = I.time; G.audio.play('hit', { pitch: 1.9, vol: .5 }); }
    K.emit('hud:dmg', { enemy: e, amount: 0, pos: v1.clone().setY(e.pos.y + 2.3), shield: true });
    if (!M.s['vu_' + q.nom]) { M.s['vu_' + q.nom] = 1; O.toast(q.nom === 'casque' ? '⛑️ Il a un CASQUE ! Vise le corps, ou casse son casque' : '🚪 Il se cache derrière une PORTE ! Passe sur le côté ou fais-la exploser', '#ffb347', true); }
    if (q.pv <= 0) casser(e); return 0;
  }
  function casser(e) { var q = e.mcT; if (!q) return; e.mcT = null; e.model.remove(q.g); G.effects.burst(new K.V3(e.pos.x, e.pos.y + (q.nom === 'casque' ? 1.9 : 1.1), e.pos.z), q.nom === 'casque' ? [0x6f7a86, 0xd8452e, 0xffffff] : [0x7a5230, 0x4a3524, 0xffd34d], 18, 6, .7, .18); G.audio.play('break', { pitch: 1.1 }); }
  // blessé, il se met en colère : plus rapide, il frappe plus souvent
  function colere(e) {
    if (e.mcRage || !e.mcDur || e.mcCap || e.hp <= 0 || e.hp > e.def.hp * REG.DUR.rage || niveau() < .4 || e.type !== 'mutant' && e.type !== 'colosse') return; e.mcRage = 1; var d = e.def; e.def = Object.assign({}, d, { speed: d.speed * 1.3, cd: d.cd * .75 });
    if (O.dist(e.pos.x, e.pos.z) < 40) { G.audio.play('roar', { pitch: 1.5, vol: .22 }); G.effects.burst(e.center.clone().setY(e.pos.y + 2.1), [0xff4d2a, 0xffa53a], 10, 3, .6, .14); }
  }

  // =====================================================================================
  //  5 ter. ILS SORTENT DE LA TERRE, ET LA TERRE RESTE ENTIÈRE
  // =====================================================================================
  function naturel(x, y, z) { return W.edits.get(x + ',' + y + ',' + z) === undefined; }
  // vrai si une explosion ne doit pas enlever ce bloc. Monstre : jamais le terrain (les murs du fort cèdent encore pendant une vague). Joueur : jamais le sol de la base ni celui d'autour.
  function terreGardee(x, y, z) {
    if (I.world !== 'iles' || !D || !naturel(x, y, z)) return false;
    if (A.monstre) return !(D.wave && y > D.fort.y && dansFort(x, z));
    var b = D.base; return !!b && y > b.y - 22 && y <= b.y + 14 && TERRE[W.get(x, y, z)] === 1 && dansBase(x, z, 90) && !(y > b.y && dansBase(x, z, 1));
  }
  var TERRE = {};
  function brancherClasse() {
    ['GRASS', 'DIRT', 'STONE', 'SAND', 'ROAD', 'LINE', 'LINEX', 'SNOW', 'ICE', 'GRAVEL', 'PATH'].forEach(function (n) { if (V[n] != null) TERRE[V[n]] = 1; });
    var ex = W.explode; W.explode = function (x, y, z, r, f) { return ex.call(W, x, y, z, r, function (a, b, c) { return terreGardee(a, b, c) || !!(f && f(a, b, c)); }); };
    var m = G.enemies, e = new (fauxPrototype(m))(); A.Classe = e.constructor; var p = A.Classe.prototype, bo = p.explode, da = p.damage, up = p.update;
    p.explode = function () { A.monstre = true; try { return bo.apply(this, arguments); } finally { A.monstre = false; } };
    p.damage = function (n, dir, o) { if (this.mcT && !this.dead && !this.untargetable) { n = encaisser(this, n, dir, o || {}); if (!n) return; } var r = da.call(this, n, dir, o || {}); if (!this.dead) colere(this); return r; };
    p.update = function (dt, j) { if (this.mcSort) return monterDeTerre(this, dt, j); up.call(this, dt, j); if (this.mcT && this.mcT.nom === 'casque' && !this.dead && this.model.visible) suivreTete(this); };
  }
  function fauxPrototype(m) { var e = m.list.find(function (x) { return x.headCfg && x.toPile; }), c; if (e) c = e.constructor; else { e = m.spawn('mutant', 0, -50, 0, 'mc-rien'); c = e.constructor; e.die(true); m.list.splice(m.list.indexOf(e), 1); } function F() { } F.prototype = c.prototype; return F; }
  // il pousse la terre et se hisse dehors, sans enlever un seul bloc
  function sortir(e, duree) {
    if (e.mcSort || e.dead) return; var h = e.def.h + .25; e.mcSort = { t: 0, d: duree || REG.SORTIE.d * (e.def.big || e.def.h > 3 ? 1.5 : 1), h: h, b: 0 }; e.buryOff = h; e.untargetable = true; e.vel.set(0, 0, 0); if (e.bar) e.bar.visible = false;
    if (O.dist(e.pos.x, e.pos.z) < 45 && I.time - (A.sortT || -9) > .5) { A.sortT = I.time; G.audio.play('break', { pitch: .6, vol: .6 }); G.audio.play('roar', { pitch: 1.8, vol: .2 }); }
  }
  function monterDeTerre(e, dt, j) {
    var s = e.mcSort, k, p = e.pos, P = e.model.userData.parts || {}; s.t += dt; k = min(1, s.t / s.d); e.t += dt; e.buryOff = s.h * (1 - k) * (1 - k * .35); e.yaw = Math.atan2(-(j.pos.x - p.x), -(j.pos.z - p.z));
    if ((s.b -= dt) < 0) { s.b = .09; v1.set(p.x + (rnd() - .5) * e.def.w * 2.4, p.y + .12, p.z + (rnd() - .5) * e.def.w * 2.4); G.effects.burst(v1, [0x6b4a2f, 0x8a6a48, 0x4a3524], tel ? 2 : 4, 3.4, .6, .17); }
    if (P.armL && P.armR && e.anim == null) { e.animate(dt, 0); var up = (1 - k) * 2.6, w = sin(s.t * 13) * .3 * (1 - k); P.armL.rotation.x = -up + w; P.armR.rotation.x = -up - w; } else e.animate(dt, 0);
    if (k >= 1) { e.mcSort = null; e.buryOff = 0; e.untargetable = false; e.cd = max(e.cd, .5); }
  }
  function doitSortir(e) {
    if (A.t < 3 || e.duoCopie || e.world !== 'iles' || e.isBoss || e.def.miniboss || e.home === 'mc-prison' || e.kind === 'squelette' || e.type === 'gigaFeu' || e.type === 'general' || ['mutant', 'colosse', 'toilet'].indexOf(e.kind) < 0 || e.t > 11.5) return false;
    var p = e.pos; return O.dist(p.x, p.z) < REG.SORTIE.pres && !W.isWater(p.x, p.y, p.z) && (W.solid(p.x, p.y - .6, p.z) || W.solid(p.x, p.y - 1.4, p.z));
  }
  // un zombie coincé au fond d'un trou du terrain : il rentre sous terre et ressort juste à côté (un piège construit par le joueur, lui, marche toujours)
  var AUTOUR = [[1, 0], [-1, 0], [0, 1], [0, -1], [.75, .75], [-.75, .75], [.75, -.75], [-.75, -.75]];
  function auFond(e, j) {
    var p = e.pos, i, y, n = 0; if (!e.chasing || j.pos.y < p.y + 1.1 || O.dist(p.x, p.z) > 45 || W.topAt(p.x, p.z, p.y + 24, p.y + 1) > -900) return false;
for (i = 0; i < 8; i++) for (var r = 1.2; r < 4.6; r += .8) { var x = p.x + AUTOUR[i][0] * r, z = p.z + AUTOUR[i][1] * r; y = W.topAt(x, z, p.y + 9, p.y + .6); if (y < p.y + 1) continue; if (!naturel(bas(x), y, bas(z))) return false; n++; break; } return n >= 6;
  }
  function ressortir(e, j) {
    var p = e.pos, a0 = Math.atan2(j.pos.z - p.z, j.pos.x - p.x), r, k, i, h = Math.ceil(e.def.h);
    for (r = 2; r < 15; r += 1) for (k = 0; k < 9; k++) {
      var a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .7, x = bas(p.x + cos(a) * r) + .5, z = bas(p.z + sin(a) * r) + .5, y = W.topAt(x, z, p.y + 14, p.y + .5); if (y < -900 || !W.solid(x, y, z) || hyp(x - j.pos.x, z - j.pos.z) < 2.5 || y < j.pos.y - 4) continue; var ok = true; for (i = 1; i <= h && ok; i++) if (W.solid(x, y + i + .5, z)) ok = false;
      if (!ok || !naturel(bas(x), y, bas(z))) continue; terre(p.x, p.y, p.z); p.set(x, y + 1.05, z); sortir(e); A.sortis = (A.sortis || 0) + 1; return true;
    }
    return false;
  }

  // =====================================================================================
  //  5 quater. REBOUCHER LES VIEUX TROUS AUTOUR DE LA BASE (une seule fois par partie)
  // =====================================================================================
  // juste avant que la partie enregistrée soit posée sur le monde, on note les blocs de terre qu'elle enlève
  function noter(t) {
    A.orig = null; var b = G.defense && G.defense.base, E = t && t.edits, L = new Map(), m, i; if (!b || !E || I.world !== 'iles' && E.length < 4) return; m = b.half + REG.SOL.large; var w = G.world;
    for (i = 0; i < E.length; i += 4) { if (E[i + 3] !== 0) continue; var x = E[i], y = E[i + 1], z = E[i + 2]; if (y > b.y + 14 || y < b.y - 18 || abs(x - b.x) > m || abs(z - b.z) > m) continue; var c = x + ',' + y + ',' + z; if (w.edits.has(c)) continue; var v = w.get(x, y, z); if (v) L.set(c, v); }
    A.orig = L;
  }
  function reboucher() {
    var L = A.orig, s = M.s; A.orig = null; if (s.sol || !L || I.world !== 'iles') return 0; s.sol = 1; var b = D.base, R = REG.SOL, n = 0, pris = new Map(), col = new Map(), F = [], couv = new Set(), vus = new Set();
    // ce que le joueur a construit : on laisse de la place autour (sous, dessus et sur les côtés)
    W.edits.forEach(function (v, k) { if (!v) return; var p = k.split(','), x = +p[0], y = +p[1], z = +p[2]; if (abs(x - b.x) > b.half + R.large + 4 || abs(z - b.z) > b.half + R.large + 4) return; for (var i = -R.marge; i <= R.marge; i++) for (var j = -R.marge; j <= R.marge; j++) { var c = (x + i) + ',' + (z + j), q = pris.get(c); if (!q) pris.set(c, [y, y]); else { if (y < q[0]) q[0] = y; if (y > q[1]) q[1] = y; } } });
    L.forEach(function (v, k) {
      var p = k.split(','), x = +p[0], y = +p[1], z = +p[2]; if (TERRE[v] !== 1 || W.get(x, y, z) !== 0 || W.edits.get(k) !== 0 || max(abs(x - b.x), abs(z - b.z)) <= b.half) return;
      var q = pris.get(x + ',' + z); if (q && y > q[0] - 6 && y < q[1] + 4) return; F.push([x, y, z, v, k]); if (W.topAt(x, z, y + 24, y + 1) > -900) couv.add(k);
    });
    // une longue galerie profonde est peut-être une mine du joueur : on la garde, on refait seulement le sol au-dessus
    var garde = new Map(), D6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    couv.forEach(function (k) { if (vus.has(k)) return; var P = [k], T = []; vus.add(k); while (P.length) { var c = P.pop(), p = c.split(',').map(Number); T.push(p); D6.forEach(function (d) { var q = (p[0] + d[0]) + ',' + (p[1] + d[1]) + ',' + (p[2] + d[2]); if (couv.has(q) && !vus.has(q)) { vus.add(q); P.push(q); } }); } if (T.length >= R.tunnel) T.forEach(function (p) { if (p[1] < b.y - R.toit) garde.set(p.join(','), 1); }); });
    F.forEach(function (c) { if (garde.has(c[4])) return; W.set(c[0], c[1], c[2], c[3]); W.edits.delete(c[4]); n++; });
    if (n) { var j = G.player, dedans = function (p) { for (var i = 0; i < 40 && (W.solid(p.x, p.y + .2, p.z) || W.solid(p.x, p.y + 1.2, p.z)); i++) p.y = bas(p.y) + 1.05; }; if (!j.vehicle) dedans(j.pos); G.vehicles.list.forEach(function (v) { if (!v.marin && !v.fixed && dansBase(v.pos.x, v.pos.z, R.large)) { dedans(v.pos); v._snap = true; if (v.visY !== undefined) v.visY = v.pos.y; } }); G.enemies.list.forEach(function (e) { dedans(e.pos); }); }
    A.bouches = n; if (n > 150 && D.ally && D.ally()) A.direSol = 6; return n;
  }

  // =====================================================================================
  //  6. L'AFFICHAGE
  // =====================================================================================
  function affiche() {
    if (A.loin && A.t - A.loin > 6) A.loin = 0;   // plus de nouvelles de l'ami
    var h = A.hud; if (!h) { h = A.hud = document.createElement('div'); h.className = 'def-wave hidden'; h.style.borderColor = '#5dffa0'; h.innerHTML = '<b style="color:#8dffbe"></b><div class="core"><i style="background:linear-gradient(90deg,#23c26a,#c8ff5a)"></i></div>'; A.hT = h.querySelector('b'); A.hB = h.querySelector('i'); }
    var hud = document.getElementById('hud'); if (hud && !h.isConnected) hud.appendChild(h);
    var on = !!((D.attack && D.near || A.loin && dansBase(G.player.pos.x, G.player.pos.z, 90)) && D.ally() && pile.p && I.world === 'iles'), v = A.vol, k = Math.round(pile.hp / pile.max * 100), txt = v ? (v.etat === 'porte' ? '🚨 RATTRAPE LE VOLEUR !' : '🔋 Ramasse la Méga-Pile !') : '🔋 MÉGA-PILE ' + k + ' %', gen = D.attack && D.attack.general;
    h.classList.toggle('hidden', !on); h.classList.toggle('with-boss', !!(gen && !gen.dead || D.attack && A.geant)); if (!on) return; if (txt !== A.hTxt) { A.hTxt = txt; A.hT.textContent = txt; A.hB.style.width = k + '%'; }
  }

  // =====================================================================================
  //  LE BRANCHEMENT
  // =====================================================================================
  var jeu0 = OC.jeu; if (jeu0) OC.jeu = function (game) { var r = jeu0.apply(this, arguments); try { var sv = game.saver, ap = sv.apply; G = game; I = I || (OC.j && OC.j.I) || { world: 'iles' }; sv.apply = function (t) { try { noter(t); } catch (e) { console.error('assaut sol', e); } return ap.apply(this, arguments); }; } catch (e) { console.error('assaut sol', e); } return r; };
  var M = OC.module({
    id: 'assaut', etat: function () { return { vols: 0, rendues: 0, defendues: 0 }; },
    init: function (o) {
      O = o; K = o.K; I = o.I; W = o.W; G = o.game; D = G.defense; V = o.v; v1 = new K.V3(); v2 = new K.V3(); v3 = new K.V3(); if (!REG.ACTIF || !D) { M.mort = true; return; }
      var ip = G.isProtected; G.isProtected = function (x, y, z) { return plancher(x, y, z) || dansMurs(x, y, z) || ip.call(G, x, y, z); };
      var P = G.projectiles, im = P.impact; P.impact = function (t) { A.mien = t.owner === 'player'; try { im.apply(P, arguments); } finally { A.mien = false; } if (t.mcZ && t.mcZ.r) try { boum(t); } catch (e) { console.error('assaut', e); } };
      var rs = G.player.respawn; G.player.respawn = function (msg) {   // K.O. pendant une bataille : on revient à côté, pas à l'autre bout du monde
        var p = G.player.pos, f = D.wave && I.world === 'iles' && dansFort(p.x, p.z, 20), b = D.attack && D.ally() && I.world === 'iles' && dansBase(p.x, p.z, 30) && pile.p, q = !f && !b && I.world === 'iles' && A.retour; rs.call(G.player, msg);
        if (f) { p.set(D.fort.core.x + 3, D.fort.y + 1.2, D.fort.core.z + 3); monter(p); } else if (b) { p.set(pile.s.x, pile.s.y + .3, pile.s.z + 3); monter(p); } else if (q) { p.set(q[0], (O.sol(q[0], q[1], 40, 12) || 23) + .3, q[1]); monter(p); } if (f || b || q) { G.player.invuln = 3; O.flux && O.flux(true); }
      };
      var hc = D.hurtCore; D.hurtCore = function (n) {
        var w = D.wave; if (w && A.vol && A.vol.quoi === 'coeur') return;
        if (w && w.n >= REG.COEUR.des && !w._mcVol && D.core.hp - n <= 0 && D.core.hp > 0) { w._mcVol = 1; D.core.hp = 1; if (voler('coeur')) return; }
        return hc.call(D, n);
      };
      var sa = D.startBaseAttack; D.startBaseAttack = function () {
        if (A.loin && A.t - A.loin < 5) return;   // à deux : la base est déjà attaquée chez l'ami, une seule attaque à la fois
        sa.call(D); if (!D.attack || !pile.p) return; if (pile.etat === 'volee') { finCamp(); O.toast('🔋 Les soldats ont installé une pile de secours', '#9fd36a'); } pile.etat = 'pose'; pile.max = pvPile(); pile.hp = pile.max; pile.m50 = pile.m20 = 0; A.dit = 7;
      };
      var ea = D.endBaseAttack; D.endBaseAttack = function (win) {
        var on = !!D.attack, k = pile.hp / (pile.max || 1); if (A.vol && A.vol.quoi === 'pile') { fermerVol(); pile.etat = 'pose'; } ea.call(D, win); if (on && win && D.near && pile.p && D.ally()) { M.s.defendues++; var n = 80 + Math.round(k * 12) * 10; O.payer(n, 'quete'); O.toast('🔋 Méga-Pile sauvée à ' + Math.round(k * 100) + ' % : +' + n + ' pièces', '#5dffa0', true); }
      };
      var ew = D.endWave; D.endWave = function (win) { if (A.vol && A.vol.quoi === 'coeur') { if (win) D.core.hp = max(D.core.hp, D.core.max * REG.COEUR.retour); fermerVol(); } return ew.call(D, win); };
      try { brancherClasse(); } catch (e) { console.error('assaut classe', e); }
      var fp = G.furniture && G.furniture.place; if (fp) G.furniture.place = function () { A.mien = true; try { return fp.apply(this, arguments); } finally { A.mien = false; } };   // une trappe se pose aussi dans le sol de la base
      try { creerPile(); } catch (e) { console.error('assaut pile', e); }
      G.assaut = API;
    },
    sync: function () { if (M.mort) return; try { reboucher(); } catch (e) { console.error('assaut sol', e); } if (!pile.p) return; if (M.s.vols > M.s.rendues) { if (!D.attack) { pile.etat = 'volee'; pile.hp = 0; camp(); } } else if (pile.etat === 'volee') finCamp(); },
    update: function (dt) {
      if (M.mort) return; A.t += dt; var j = G.player, L = G.enemies.list, i, e, n = 0; if (I.mode !== 'playing') return;
      A.voleurs = 0; A.geant = false;
      for (i = 0; i < L.length; i++) { e = L[i]; if (e.dead) continue; if (!e.mcA) adopter(e); if (e.type === 'gigaFeu') A.geant = true; if (e._goal && e._goal.pile && e.mcA.voleur) A.voleurs++; if (e.arme && !e.duoCopie) { n++; tirerSur(e, j, dt); if (e.dead) lacher(e); } if (!e.mcA.bat && !e.duoCopie && !e.mcPrison && !e.mcCap && !e.mcSort && e.world === 'iles') { e.mcA.ft = (e.mcA.ft || rnd()) - dt; if (e.mcA.ft < 0) { e.mcA.ft = .6; if (auFond(e, j)) { if ((e.mcA.fond = (e.mcA.fond || 0) + 1) > 3) { e.mcA.fond = ressortir(e, j) ? 0 : 1; } } else e.mcA.fond = 0; } } if (e.mcA.bat && !e.duoCopie && !e.mcSort) { auDessus(e, dt); if (e.mcA.bat === 'base') frapperPortail(e); } }
      A.armes = n; suivreTirs(dt); if (A.direSol > 0 && (A.direSol -= dt) <= 0) O.popup({ title: 'LE SOL EST RÉPARÉ !', text: '🚧 Les soldats ont rebouché les trous devant la base. Les zombies ne creusent plus : maintenant, ils sortent de la terre !', sub: 'Tes constructions n\'ont pas bougé', color: '#9fd36a' });
      for (i = A.cercles.length - 1; i >= 0; i--) if ((A.cercles[i][1] -= dt) <= 0) { G.enemies.dropRing(A.cercles[i][0]); A.cercles.splice(i, 1); }
      // un sniper battu pendant qu'il vise : son rayon s'éteint
      (A.tireurs || []).forEach(function (z) { if (z.dead && z.arme) lacher(z); }); A.tireurs = L.filter(function (z) { return z.arme && z.arme.ray; });
      if (pile.p) {
        pile.budget = min(REG.PILE.parSec, pile.budget + REG.PILE.parSec * dt); if (pile.etat === 'pose' && A.t - pile.touche > REG.PILE.repos) pile.hp = min(pile.max, pile.hp + REG.PILE.soin * dt);
        var d = hyp(j.pos.x - pile.s.x, j.pos.z - pile.s.z), vu = I.world === 'iles' && d < 170, k = pile.hp / pile.max; pile.m.visible = vu;
        if (vu) { pile.choc = max(0, (pile.choc || 0) - dt * 4); var c = pile.sac; if (pile.etat === 'pose') { c.visible = true; c.scale.set(1.45 + pile.choc * .08, 1.45 + sin(A.t * 3) * .03 - pile.choc * .12, 1.45 + pile.choc * .08); c.position.x = pile.choc ? sin(A.t * 50) * .05 * pile.choc : 0; c.rotation.y = D.attack ? sin(A.t * 6) * .12 : Math.atan2(-(j.pos.x - pile.s.x), -(j.pos.z - pile.s.z)); } else if (pile.etat === 'volee') c.visible = false; else c.visible = true; pile.m.userData.anneau.material.color.setHex(pile.etat !== 'pose' ? 0x5a2a2a : k > .5 ? 0x5dffa0 : k > .2 ? 0xffb347 : 0xff4d5e); pile.rayon.visible = !!D.attack && pile.etat === 'pose' && d > 14; pile.rayon.position.set(pile.s.x, pile.s.y, pile.s.z); }
        if (pile.etat === 'pose' && !D.attack && d < 4 && D.ally() && j.hp < 100 && !j.vehicle) { j.heal(dt * 12); if (!M.s.soin) { M.s.soin = 1; O.toast('🔋 La Méga-Pile te redonne de l\'énergie : reste près d\'elle pour te soigner', '#5dffa0'); } }
        if (D.attack && D.attack.sub !== A.sub) { if (D.attack.sub > (A.sub || 0) && pile.etat === 'pose') { pile.hp = min(pile.max, pile.hp + pile.max * .35); pile.m50 = pile.m20 = 0; } A.sub = D.attack.sub; }
        if (A.dit > 0 && D.attack && (A.dit -= dt) <= 0 && D.ally()) O.toast('🔋 Protège la MÉGA-PILE au centre de la base : les zombies viennent la voler !', '#5dffa0', true);
      }
      if (A.vol) { volVivant(dt, j); if (A.vol) cap(A.vol.p.x, A.vol.p.y + 1, A.vol.p.z); } else if (A.camp) campVivant(j);
      affiche();
    }
  });
  function monter(p) { for (var i = 0; i < 12 && (W.solid(p.x, p.y + .2, p.z) || W.solid(p.x, p.y + 1.3, p.z)); i++) p.y = bas(p.y) + 1.1; }

  // ce que les autres fichiers (missions, mode Duo) peuvent demander
  var API = window.MCAssaut = {
    REG: REG, A: A, pile: pile, tenue: function (e, nom) { return tenue(e, nom); }, sortir: function (e, d) { sortir(e, d); }, naturel: function (x, y, z) { return naturel(x, y, z); }, niveau: niveau, lacher: function (e) { lacher(e); }, armer: function (e, id) { if (!e.mcA) adopter(e); return armer(e, id); }, etat: function () { return { armes: A.armes, sortis: A.sortis || 0, vol: A.vol && A.vol.quoi + ' ' + A.vol.etat, pile: pile.etat, hp: Math.round(pile.hp), max: pile.max, voleurs: A.voleurs }; },
    instantane: function () { var v = A.vol, r = function (n) { return Math.round(n * 100) / 100; }; return { e: pile.etat, h: Math.round(pile.hp), m: pile.max, a: D.attack ? 1 : 0, v: v ? { q: v.quoi, e: v.etat, x: r(v.p.x), y: r(v.p.y), z: r(v.p.z) } : null }; },
    appliquer: function (o) {
      if (!o || !pile.p || D.attack) return;
      if (o.a && !A.loin) O.toast('🚨 La base est attaquée : défendez la Méga-Pile ensemble !', '#ff4d5e', true);
      if (!o.a && A.loin) { A.loin = 0; if (D.baseT != null) D.baseT = max(D.baseT, 240); O.toast(o.h > 0 ? '🔋 L\'attaque de la base est finie : bravo à vous deux !' : '🔋 L\'attaque de la base est finie', '#5dffa0', true); }
      if (o.a) A.loin = A.t || .01; pile.etat = o.e; pile.hp = o.h; pile.max = o.m || 1; var v = A.vol;
      if (!o.v) { if (v && v.invite) fermerVol(); return; }
      if (!v) { v = A.vol = { quoi: o.v.q, invite: true, n: 1, t: 0, p: new K.V3(), g: new K.Group() }; v.obj = o.v.q === 'pile' ? pile.sac : modeleCoeur(); v.obj.position.set(0, 0, 0); v.obj.scale.setScalar(o.v.q === 'pile' ? .62 : 1); v.g.add(v.obj); v.ray = K.beam(0x5dffa0, 30, .3); v.g.add(v.ray); O.racine.add(v.g); if (o.v.q === 'coeur') D.coreModel.visible = false; }
      v.etat = o.v.e; v.p.set(o.v.x, o.v.y, o.v.z);
    }
  };
})();
