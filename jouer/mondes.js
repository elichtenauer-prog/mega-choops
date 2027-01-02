/* MEGA CHOOPS - LE CHARGEUR DE MONDES (30 décembre 2026)
   Un monde = un chargement. Quand on part dans un monde (chevaliers, Romains, futur, Lune...), la carte
   principale est mise de côté en entier (blocs, objets, ennemis, véhicules, missions, mer) et SEUL le monde
   demandé existe. Quand on revient, il est démonté et la carte principale reprend exactement où elle était.
   Mode d'emploi complet : outils/MONDES.md. Branché par outils/brancher-mondes.py.

   MCMondes.monde({ id, nom, ... })       déclarer un monde
   MCMondes.module(idMonde, { ... })      y ajouter du contenu (même forme que MCOcean.module)
   MCMondes.aller(id, { ... })            y partir (depuis la carte ou depuis un autre monde)
   MCMondes.retour({ ... })               rentrer sur la carte principale
   Sauvegarde : mods.mondes. Une partie sans mods.mondes se charge comme avant. */
(function () {
  'use strict';
  var bas = Math.floor, rond = Math.round, min = Math.min, max = Math.max, abs = Math.abs, hyp = Math.hypot;
  var TACTILE = typeof document !== 'undefined' && document.documentElement.classList.contains('touch');

  // ---------- réglages ----------
  var REG = {
    VUE: 300, VUE_TACTILE: 165,     // distance (blocs) où le terrain est posé autour du joueur
    PRET: 110, PRET_TACTILE: 60,    // distance qui doit être construite avant d'ouvrir le monde
    MARGE: 96,                      // au-delà de la vue + marge, un morceau non construit à la main est retiré
    MS_JEU: 6, MS_CHARGE: 45,       // temps de construction par image (en jeu, pendant le chargement)
    ECRAN_MIN: 1.4,                 // secondes d'écran de chargement au moins
    HAUT: 255                       // dernier bloc possible en hauteur
  };
  var DEFS = {}, MODS = {}, M = window.MCMondes = { version: 1, REG: REG, defs: DEFS };
  var G = null, W = null, I = null, K = null, J = null;       // le jeu, ses blocs, son état, la boîte à outils, les outils de l'océan
  var cour = null, mainV = null, demande = null, charge = null, installe = false, etats = {}, reprise = null, communs = null, posRetour = null;

  M.monde = function (d) { if (!d || !d.id) throw new Error('monde sans id'); if (DEFS[d.id]) for (var k in d) DEFS[d.id][k] = d[k]; else DEFS[d.id] = d; MODS[d.id] = MODS[d.id] || []; return DEFS[d.id]; };
  M.module = function (id, m) { (MODS[id] = MODS[id] || []).push(m); return m; };
  M.actuel = function () { return cour ? cour.id : 'iles'; };
  M.dedans = function () { return !!cour; };
  M.bloc = function (x, y, z) { return W.get(x, y, z); };
  M.etat = function (id) { return etats[id] || (etats[id] = { m: {}, e: null, p: null, vu: 0 }); };
  M.existe = function (id) { return Object.prototype.hasOwnProperty.call(DEFS, id); };
  M.nom = function (id) { return M.existe(id) ? DEFS[id].nom || null : null; };
  // À deux (duo-missions.js) : l'avancement de chaque monde, à lire et à compléter. Les époques ont leur propre partage (epoques.js).
  function partageable(id) { return M.existe(id) && !(window.MCEpoques && MCEpoques.mondes && MCEpoques.mondes[id]); }
  M.partages = function () { var r = {}; for (var id in etats) if (partageable(id)) { if (cour && cour.id === id) { r[id] = {}; cour.mods.forEach(function (m) { r[id][m.id] = m.s; }); } else r[id] = etats[id].m; } return r; };
  M.preparer = function (id) { if (partageable(id)) M.etat(id); };
  M.outils = function () { return cour ? cour.O : null; };
  M.enChargement = function () { return !!(charge || demande); };
  // un objet de la scène qui doit rester visible dans tous les mondes (effets, ciel...)
  M.commun = function (o) { o.userData.commun = true; return o; };

  /* =====================================================================================
     1. LES BRANCHEMENTS (outils/brancher-mondes.py)
     ===================================================================================== */
  // juste avant le terrain : tout ce qui est déjà dans la scène sert à tous les mondes
  M.avant = function (world) { communs = new Set(world.scene.children); sortirAnciens(world); };
  // avant le mode Duo, qui entoure lui aussi g.step
  M.pas = function (game) {
    G = game; W = game.world; game.mondes = M; if (!communs) communs = new Set();
    var pas0 = game.step;
    var ailleurs = null, css = document.createElement('style'); css.textContent = 'body.mc-ailleurs #tv-bt,body.mc-ailleurs #nv-but,body.mc-ailleurs #nv-coque,body.mc-ailleurs #nv-vise,body.mc-ailleurs #tv-chaud,body.mc-cine-on #tv-bt{display:none!important}'; document.head.appendChild(css);   // pas de bouton « Carte » là où la carte ne sert pas
    game.step = function (dt) {
      if (I && ailleurs !== (I.world !== 'iles')) { ailleurs = I.world !== 'iles'; document.body.classList.toggle('mc-ailleurs', ailleurs); }
      if (demande) { var d = demande; demande = null; try { executer(d); } catch (e) { console.error('mondes', e); if (d.id !== 'iles' && cour) try { quitter(d); } catch (e2) { console.error('mondes', e2); } charge = null; ecran(false); } }
      if (charge) { avancerCharge(); if (charge) return; }
      if (reprise && I && I.mode === 'playing' && pretPourPartir()) { var r = reprise; reprise = null; if (DEFS[r.id]) M.aller(r.id, { arrivee: r.p, retour: r.r, reprise: true }); }
      if (!cour) { if (ancien && ancien.file) finirAncien(); return pas0.call(this, dt); }
      return pasMonde(dt);
    };
    brancherAnciens();
  };
  // quand tout le jeu est prêt (après MCOcean.jeu)
  M.jeu = function (game, kit) {
    G = game; W = game.world; J = window.MCOcean && window.MCOcean.j; K = (J && J.K) || kit; I = kit.I;
    var sv = game.saver, c0 = sv.collect, a0 = sv.apply;
    sv.collect = function () { var d = commePrincipal(function () { return avecTousLesBlocs(function () { return c0.call(sv); }); }); var o = (d.mods || (d.mods = {})).mondes = serialiser(); blocsApart(o); return d; };
    sv.apply = function (t) {
      if (cour) quitter({ id: 'iles' }); if (ancien) G.goTo('iles'); etats = {}; reprise = null; var q = t.mods && t.mods.mondes; vieille = !(q && q.sep);
      try { return a0.call(sv, t); } finally { vieille = false; }
    };
    priorite = false; rangerDecor();
  };
  function serialiser() {
    if (cour) noter();
    var o = { v: 1, w: {}, a: null }, id;
    for (id in etats) { var e = etats[id]; o.w[id] = { m: e.m, e: e.e || [], vu: e.vu || 0 }; }
    if (cour) o.a = { id: cour.id, p: cour.O.sauvePos ? cour.O.sauvePos() : posJoueur(), r: posRetour };
    else if (reprise) o.a = reprise;
    return JSON.parse(JSON.stringify(o));
  }
  M.deserialize = function (d) {
    etats = {}; reprise = null; if (!d || d.v !== 1) return;
    for (var id in d.w) etats[id] = { m: d.w[id].m || {}, e: d.w[id].e || [], vu: d.w[id].vu || 0 };
    if (d.a && d.a.id && DEFS[d.a.id]) reprise = d.a;
    if (d.mer) blocsVers('iles', d.mer); for (id in d.anc || {}) if (ANC[id]) blocsVers(id, d.anc[id]);
  };
  function posJoueur() { var p = G.player, v = p.vehicle, q = v ? v.pos : p.pos; return { x: +q.x.toFixed(2) + (v ? 2.5 : 0), y: +q.y.toFixed(2) + (v ? 1 : 0), z: +q.z.toFixed(2), yaw: +p.yaw.toFixed(2) }; }
  // l'état du monde en cours, rangé dans « etats »
  function noter() {
    var e = M.etat(cour.id), L = []; cour.edits.forEach(function (v, k) { var p = k.split(','); L.push(+p[0], +p[1], +p[2], v); }); e.e = L; e.vu = 1;
    cour.mods.forEach(function (m) { try { e.m[m.id] = JSON.parse(JSON.stringify(m.s)); } catch (er) { console.error('mondes', er); } });
  }
  // ce que la sauvegarde du jeu lit : la carte principale, même quand on est ailleurs
  function commePrincipal(f) {
    if (!cour) return f();
    var P = G.player, ici = photo(), w = I.world, pos = P.pos.clone(), vh = P.vehicle;
    remettre(mainV); I.world = 'iles'; P.vehicle = null; if (posRetour) P.pos.set(posRetour.x, posRetour.y, posRetour.z);
    try { return f(); } finally { remettre(ici); I.world = w; P.vehicle = vh; P.pos.copy(pos); }
  }

  /* =====================================================================================
     2. PARTIR, REVENIR
     ===================================================================================== */
  // o : { arrivee: {x,y,z,yaw}, retour: {x,y,z,yaw}, fin: function (O) {}, texte, couleur }
  M.aller = function (id, o) {
    if (id === 'iles') return M.retour(o); if (!DEFS[id]) { console.error('monde inconnu : ' + id); return false; } if (demande || charge) return false;
    demande = Object.assign({}, o || {}, { id: id }); return true;
  };
  // o : { x, y, z, yaw (sinon, là d'où on est parti), fin: function () {} }
  M.retour = function (o) { if (!cour || demande || charge) return false; demande = Object.assign({}, o || {}, { id: 'iles' }); return true; };
  function pretPourPartir() { return !J || J.built; }

  function photo() {
    var E = G.enemies, V = G.vehicles, Q = G.pickups;
    return { chunks: W.chunks, edits: W.edits, dirty: W.dirty, enn: E.list, boss: E.boss, eng: E.engaged, veh: V.list, trafic: V.traffic, timers: G.timers, crystals: Q.crystals, loot: Q.loot, ailes: Q.wingsTaken, coeurs: Q.hearts };
  }
  function remettre(p) {
    var E = G.enemies, V = G.vehicles, Q = G.pickups;
    W.chunks = p.chunks; W.edits = p.edits; W.dirty = p.dirty; E.list = p.enn; E.boss = p.boss; E.engaged = p.eng; V.list = p.veh; V.traffic = p.trafic; G.timers = p.timers; Q.crystals = p.crystals; Q.loot = p.loot; Q.wingsTaken = p.ailes; Q.hearts = p.coeurs;
  }
  function vide() { return { chunks: new Map(), edits: new Map(), dirty: new Set(), enn: [], boss: null, eng: new Set(), veh: [], trafic: null, timers: [], crystals: [], loot: [], ailes: true, coeurs: [] }; }

  // ---- la scène : tout ce qui n'est pas commun est détaché, puis rattaché au retour ----
  function estCommun(o) {
    if (communs.has(o) || o.userData.commun || o.userData.secours) return true;
    var P = G.player, F = G.effects, k, pet = G.creatures && G.creatures.pet;
    if (o === G.camera || o === G.hemi || o === G.sun || o === G.sun.target || o === G.bossLight || o === G.sky || o === G.stars || o === G.clouds || o === P.model || o === P.outline || o === P.crack || o === P.line || o === G.missions.arrow || o.name === 'blocs-hd' || (pet && o === pet.model)) return true;
    for (k in F) if (F[k] === o) return true;
    for (k in P) if (P[k] === o) return true;
    var am = G.duo && G.duo.amis ? G.duo.amis() : []; return am.some(function (a) { return a.modele === o; });
  }
  function detacher() { var S = G.scene, L = [], reste = [], c = S.children, i; for (i = 0; i < c.length; i++) (estCommun(c[i]) ? reste : L).push(c[i]); c.length = 0; for (i = 0; i < reste.length; i++) c.push(reste[i]); L.forEach(function (o) { o.parent = null; }); return new Set(L); }
  function rattacher(ens) { var S = G.scene; ens.forEach(function (o) { if (o.parent) return; o.parent = S; S.children.push(o); }); ens.clear(); }
  function detruire(ens) { ens.forEach(function (o) { o.traverse(function (x) { if (x.geometry && x.geometry.dispose) x.geometry.dispose(); if (x.isInstancedMesh && x.dispose) x.dispose(); }); }); ens.clear(); }

  function executer(d) {
    if (!pretPourPartir()) { demande = d; return; }
    installer();
    if (d.id !== 'iles') entrer(d); else if (cour) quitter(d);
  }
  function quitterVehicule() { if (G.player.vehicle) G.vehicles.exit(true); }
  function commencerCharge(def, d, L) { charge = { def: def, d: d, file: L, total: 0, t0: performance.now(), n: 0 }; ecran(true, def, d); }

  function entrer(d) {
    var def = DEFS[d.id], P = G.player, e = M.etat(d.id), depuis = cour;
    // la sauvegarde d'abord : si l'onglet se ferme pendant le voyage, rien n'est perdu
    if (!d.reprise) try { G.saver.save(); } catch (er) { console.warn('mondes', er); }
    if (depuis) demonter();                    // d'un monde à l'autre, sans repasser par la carte
    else {
      if (I.world !== 'iles') G.goTo('iles');  // depuis le Néant, le palais... : on repasse par les îles
      quitterVehicule(); posRetour = d.retour || posJoueur(); if (J) { J.finDire(); J.vitesseNage(false); J.cielCache(false); if (J.airEl) J.airEl.style.display = 'none'; J.bandeau(''); }
      G.projectiles.clear(); G.arenaUnlock(true); if (G.enemies.boss) K.emit('hud:boss', { hide: true });
      mainV = photo(); mainV.missionTexte = null; mainV.scene = detacher();
      if (TACTILE) mainV.chunks.forEach(function (c) { if (c.meshes && c.meshes.length) { c.meshes.forEach(function (m) { m.geometry.dispose(); mainV.scene.delete(m); }); c.meshes = []; c.range = true; } });
    }
    if (d.retour) posRetour = d.retour;
    remettre(vide()); I.world = d.id;
    cour = creer(def, e); K.physique.gravity = 24 * (def.gravite == null ? 1 : def.gravite);
    cour.terrain.preparer();
    var a = d.arrivee || (typeof def.arrivee === 'function' ? def.arrivee(cour.O) : def.arrivee) || { x: .5, z: .5 };
    cour.arrivee = d.arrivee && !d.reprise ? d.arrivee : (typeof def.arrivee === 'function' ? def.arrivee(cour.O) : def.arrivee) || { x: .5, z: .5 };
    cour.terrain.autour(a.x, a.z, 40); poser(a);
    cour.mods.forEach(function (m) { if (m.init) try { m.init(cour.O); } catch (er) { m.panne = true; console.error('monde ' + def.id + ' init ' + m.id, er); } });
    cour.O.built = true; cour.O.sync(); cour.vuAvant = e.vu; e.vu = 1;
    G.applySky(1); K.emit('world:change', { world: d.id }); annoncer(true);
    commencerCharge(def, d, null);
  }
  function demonter() {   // le monde en cours : son état est gardé, tout le reste est rendu à la mémoire
    noter(); quitterVehicule(); G.projectiles.clear(); cour.O.finDire(); cour.O.bandeau(''); K.emit('hud:boss', { hide: true });
    cour.mods.forEach(function (m) { if (m.fin) try { m.fin(cour.O); } catch (er) { console.error('monde fin ' + m.id, er); } });
    detruire(detacher()); W.chunks.clear(); W.dirty.clear(); G.missions.targetPos = null; G.missions.arrow.visible = false; cour = null;
  }
  function quitter(d) {
    var r = d.x != null ? d : posRetour, P = G.player; demonter(); remettre(mainV); rattacher(mainV.scene); mainV = null; I.world = 'iles'; K.physique.gravity = 24;
    r = r || { x: G.meta.spawn.x, y: G.meta.spawn.y, z: G.meta.spawn.z + 2 };
    P.pos.set(r.x, r.y + .1, r.z); P.vel.set(0, 0, 0); P.padFlight = null; P.lastGround = null; if (r.yaw != null) P.yaw = r.yaw; for (var i = 0; i < 60 && (W.solid(r.x, P.pos.y + .3, r.z) || W.solid(r.x, P.pos.y + 1.4, r.z)); i++) P.pos.y += 1;
    rattraper(); posRetour = null; if (J) J.flux(true); G.applySky(1); K.emit('world:change', { world: 'iles' }); annoncer(false);
    if (d.id === 'iles') commencerCharge(ILES, d, []);
  }
  function proches(p, r) { var L = []; W.chunks.forEach(function (c) { if (hyp(c.cx * 32 + 16 - p.x, c.cy * 32 + 16 - p.y, c.cz * 32 + 16 - p.z) < r + 28 && (c.range || !c.meshes)) L.push(c); }); return L; }
  function resteAutour(p, r) { var n = 0; W.chunks.forEach(function (c) { if ((c.range || !c.meshes) && hyp(max(c.cx * 32 - p.x, 0, p.x - c.cx * 32 - 32), max(c.cy * 32 - p.y, 0, p.y - c.cy * 32 - 32), max(c.cz * 32 - p.z, 0, p.z - c.cz * 32 - 32)) < r) n++; }); return n; }
  function poser(a) {
    var P = G.player, y = a.y; if (y == null) { y = W.topAt(bas(a.x), bas(a.z), REG.HAUT, 0) + 1; if (y < 0) y = 60; }
    P.pos.set(a.x, y + .05, a.z); P.vel.set(0, 0, 0); P.padFlight = null; P.lastGround = null; if (a.yaw != null) { P.yaw = a.yaw; } P.pitch = .02; P.invuln = 3;
    for (var i = 0; i < 80 && (W.solid(a.x, P.pos.y + .3, a.z) || W.solid(a.x, P.pos.y + 1.4, a.z)); i++) P.pos.y += 1;
  }

  // ---- pendant le chargement : le jeu est arrêté, le décor se construit autour du joueur ----
  function avancerCharge() {
    var c = charge, t = performance.now(), fini, p = G.player.pos; c.n++;
    if (cour) { var R = G.testMode || TACTILE ? REG.PRET_TACTILE : REG.PRET; do { fini = cour.terrain.avancer(G.testMode ? 1e9 : REG.MS_CHARGE, R); } while (G.testMode && !fini); c.part = cour.terrain.part; }
    else { c.total = c.total || c.file.length || 1; while (c.file.length && (G.testMode || performance.now() - t < REG.MS_CHARGE)) { var q = c.file.pop(); if (q.range || !q.meshes) { W.mesh(q); W.dirty.delete(q); } } fini = !c.file.length; c.part = 1 - c.file.length / c.total; }
    if (fini && TACTILE && !G.testMode && performance.now() - c.t0 < 9000) { var reste = resteAutour(p, 64); if (reste) { fini = false; c.r0 = max(c.r0 || 1, reste); c.part = 1 - reste / c.r0; } }   // sur téléphone, c'est mobile.js qui dessine, à chaque image
    if (barre) barre.style.width = rond(100 * (fini ? 1 : min(.96, c.part || 0))) + '%';
    G.input.endFrame();
    if (!fini || (!G.testMode && performance.now() - c.t0 < (c.d.duree || REG.ECRAN_MIN) * 1000)) return;
    charge = null; ecran(false); G.last = performance.now();
    if (cour) { cour.mods.forEach(function (m) { if (m.arrive) try { m.arrive(cour.O, !cour.vuAvant); } catch (e) { console.error('monde arrive ' + m.id, e); } }); }
    if (c.d.ancien) return;
    if (c.d.fin) try { c.d.fin(cour && cour.O); } catch (e) { console.error('mondes fin', e); }
    try { G.saver.save(); } catch (e) { }
  }

  // ---- l'écran de chargement ----
  var el = null, barre = null, voile = null;
  function ecran(oui, def, d) {
    if (typeof document === 'undefined') return;
    if (!el) {
      var st = document.createElement('style');
      st.textContent = '#mc-monde{position:fixed;inset:0;z-index:70;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;box-sizing:border-box;text-align:center;color:#fff;font-family:var(--text,system-ui);background:radial-gradient(circle at 50% 40%,color-mix(in srgb,var(--mc) 55%,#10182c),#0a0f1e 75%);opacity:0;pointer-events:none;transition:opacity .35s}#mc-monde.on{opacity:1;pointer-events:auto;transition:none}#mc-monde b{font:400 clamp(30px,6vw,64px)/1.05 var(--title,Lilita One,system-ui);letter-spacing:.5px;text-shadow:0 4px 0 rgba(0,0,0,.35)}#mc-monde span{font-weight:700;font-size:clamp(15px,2vw,21px);max-width:620px;opacity:.95}#mc-monde div{width:min(420px,72vw);height:16px;border:3px solid #fff;border-radius:12px;overflow:hidden;margin-top:10px}#mc-monde i{display:block;height:100%;width:0;background:var(--mc);transition:width .15s}';
      document.head.appendChild(st); el = document.createElement('section'); el.id = 'mc-monde'; el.setAttribute('role', 'status'); el.innerHTML = '<b></b><span></span><div><i></i></div>'; document.body.appendChild(el); barre = el.querySelector('i');
    }
    if (oui && G.testMode && !M.voirEcran) return;
    if (oui) { el.style.setProperty('--mc', d.couleur || def.couleur || '#ffd34d'); el.querySelector('b').textContent = def.nom || def.id; el.querySelector('span').textContent = d.texte || def.texte || 'Le voyage commence...'; barre.style.width = '0%'; el.classList.add('on'); if (G.audio) try { G.audio.play('portal'); } catch (e) { } }
    else el.classList.remove('on');
  }

  /* =====================================================================================
     3. LE PAS DU JEU DANS UN MONDE : seulement le joueur et ce qui est à ce monde
     ===================================================================================== */
  function pasMonde(dt) {
    var g = G, inp = g.input, P = g.player, c = cour, O = c.O;
    if (I.mode === 'playing') {
      I.time += dt; for (var i = g.timers.length - 1; i >= 0; i--) { var t = g.timers[i]; if (!t) continue; t.t -= dt; if (t.t <= 0) { g.timers.splice(i, 1); try { t.fn(); } catch (e) { console.error('monde later', e); } } }
      P.update(dt, inp); g.keepInArena(dt); limites(dt); vehicules(dt, inp); g.enemies.update(dt); g.projectiles.update(dt); g.pickups.update(dt); g.secrets.promptT -= dt;
      if (g.creatures && g.creatures.pet) g.creatures.pet.update(dt);
      if (g.boutique) g.boutique.update(dt);
      g.saver.update(dt); g.medals.update(dt); c.terrain.suivre(P.vehicle ? P.vehicle.pos : P.pos);
      c.terrain.avancer(REG.MS_JEU, 1e9); O.tic++; O.t += dt; O.vivre(dt); if (O.attente && O.attente.length && O.talk <= 0) { var a = O.attente.shift(); K.toast(a[0], a[1], a[2]); }
      for (i = 0; i < c.mods.length; i++) { var m = c.mods[i]; if (cour !== c) break; if (m.update && !m.panne) try { m.update(dt, O); } catch (e2) { m.err = (m.err || 0) + 1; if (m.err < 4) console.error('monde ' + c.id + ' ' + m.id, e2); if (m.err > 200) m.panne = true; } }
      guider(); g.updateMusic(dt);
      if (inp.hit('char:m')) { I.muted = !I.muted; g.audio.setMuted(I.muted); }
      if (inp.hit('KeyH')) g.toggleHelp(true);
      inp.endFrame();
    }
    g.effects.update(dt); W.flush();
  }
  // les véhicules de ce monde : mêmes gestes que sur la carte ([E] pour monter et descendre)
  function vehicules(dt, inp) {
    var V = G.vehicles, P = G.player, L = V.list;
    if (inp.hit('KeyE')) { if (P.vehicle) { V.exit(); inp.pressed.delete('KeyE'); } else { var r = V.nearest(); if (r) { V.enter(r); inp.pressed.delete('KeyE'); } } }
    for (var i = 0; i < L.length; i++) { var v = L[i], c = P.vehicle === v, loin = !c && v.pos.distanceTo(P.pos) > 140; v.model.visible = !loin; if (!loin) v.update(dt, inp, c); }
    V.separate(); V.ordnance.update(dt); if (P.vehicle) { P.pos.copy(P.vehicle.pos); P.vel.set(0, 0, 0); }
  }
  function limites(dt) {
    var R = cour.def.rayon || 600, C = cour.def.centre || { x: 0, z: 0 }, P = G.player, e = P.vehicle || P, q = e.pos, dx = q.x - C.x, dz = q.z - C.z, d = hyp(dx, dz); if (d <= R) return;
    q.x = C.x + dx / d * (R - .1); q.z = C.z + dz / d * (R - .1); if (e.vel) { var v = (e.vel.x * dx + e.vel.z * dz) / d; if (v > 0) { e.vel.x -= dx / d * v * 1.3; e.vel.z -= dz / d * v * 1.3; } }
    if (I.time > (cour.limT || 0)) { cour.limT = I.time + 5; K.toast(cour.def.texteLimite || '🌫️ Le monde s\'arrête ici. Fais demi-tour !', '#cfe8ff'); }
  }

  // ---- la mission affichée en haut de l'écran, la flèche et la boussole : def.mission(O) ----
  var sansMission = { id: 'monde', icon: '🧭', title: 'Explore ce monde', hint: '', target: function () { return null; }, done: function () { return false; } };
  function mission() {
    var d = cour.def, q = null; if (d.mission) try { q = d.mission(cour.O); } catch (e) { if (!cour.errM) { cour.errM = 1; console.error('monde mission', e); } }
    if (!q) return cour.mis = Object.assign({}, sansMission, { title: d.nom ? 'Explore : ' + d.nom : sansMission.title });
    return cour.mis = { id: 'monde-' + cour.id + '-' + (q.id || q.titre), icon: q.icone || '⭐', title: q.titre, hint: q.aide || '', n: q.n || 1, total: q.total || 1, cible: q.cible, color: function () { return q.couleur || d.couleur || '#ffd34d'; }, progress: function () { return q.progres || ''; }, dynHint: q.aide ? function () { return q.aide; } : undefined, done: function () { return false; }, target: function () { return null; } };
  }
  function guider() {
    var c = cour; if (!c) return; if (c.O.tic % 10 !== 0 && c.mis) { fleche(); return; }
    var m = mission(); if (m.id !== c.misId) { c.misId = m.id; K.emit('mission:new', { n: m.n || 1, total: m.total || 1, m: m }); } fleche();
  }
  function fleche() {
    var m = cour.mis, ms = G.missions, P = G.player, q = m && m.cible, a = ms.arrow; if (!q) { ms.targetPos = null; a.visible = false; return; }
    var v = cour.cible || (cour.cible = new K.V3()); v.set(q.x, q.y == null ? P.pos.y : q.y, q.z); ms.targetPos = v;
    a.visible = I.mode === 'playing' && !P.vehicle && v.distanceTo(P.pos) > 6; if (!a.visible) return;
    a.position.set(P.pos.x - Math.sin(P.yaw) * 2.4, P.pos.y + .35 + Math.sin(I.time * 4) * .08, P.pos.z - Math.cos(P.yaw) * 2.4); a.rotation.set(0, Math.atan2(-(v.x - a.position.x), -(v.z - a.position.z)), 0);
  }
  function annoncer(dedans) { if (dedans) { cour.misId = null; cour.mis = null; mission(); guider(); } else { G.missions.targetPos = null; var m = G.missions; if (m.started) K.emit('mission:new', { n: m.i + 1, total: m.list.length - 1, m: m.current() }); } }

  /* =====================================================================================
     4. BRANCHEMENTS POSÉS AU PREMIER VOYAGE (après tous les autres modules, donc par-dessus)
     ===================================================================================== */
  function installer() {
    if (installe) return; installe = true;
    var S = G.scene, r0 = S.remove;
    S.remove = function () { if (mainV && mainV.scene) for (var i = 0; i < arguments.length; i++) mainV.scene.delete(arguments[i]); return r0.apply(this, arguments); };
    var tp = G.targetPalette; G.targetPalette = function () { return cour ? palette() : tp.apply(this, arguments); };
    var as = G.applySky; G.applySky = function () { var r = as.apply(this, arguments); if (cour) { var c = cour.def; G.clouds.visible = !!c.nuages; if (c.soleil) { var s = typeof c.soleil === 'function' ? c.soleil(cour.O) : c.soleil; G.sunDir.set(s.x, s.y, s.z).normalize(); G.skyMat.uniforms.sunDir.value.copy(G.sunDir); } } return r; };
    var mz = G.musicZone; G.musicZone = function () { if (!cour || I.mode === 'menu') return mz.apply(this, arguments); var b = G.enemies.boss; if (b && !b.dead) return 'boss'; var m = cour.def.musique; return (typeof m === 'function' ? m(cour.O) : m) || 'depart'; };
    var P = G.player, rs = P.respawn; P.respawn = function () { var ici = cour, r = rs.apply(this, arguments); if (ici && cour === ici) { poser(ici.O.repere || ici.arrivee); ici.terrain.suivre(P.pos, true); ici.mods.forEach(function (m) { if (m.ko) try { m.ko(ici.O); } catch (e) { console.error('monde ko', e); } }); } return r; };
    var pr = G.isProtected; G.isProtected = function (x, y, z) { if (!cour) return pr.apply(this, arguments); var d = cour.def; return y <= 0 || !!(d.protege && d.protege(x, y, z, cour.O)); };
    var ms = G.missions, cu = ms.current; ms.current = function () { return cour ? cour.mis || sansMission : cu.apply(this, arguments); };
    var F = G.furniture; if (F && F.place) { var pl = F.place; F.place = function () { if (cour) { K.toast('🪑 Les meubles restent dans ton monde à toi', '#ffd0a0'); return false; } return pl.apply(this, arguments); }; }
    var g0 = G.goTo; G.goTo = function (t, e) { if (!cour) return g0.apply(this, arguments); if (t === 'iles') M.retour(e || {}); };
  }
  // le ciel et la lumière : def.palette (objet, ou fonction appelée à chaque image). O.palette({...}) la change en cours de partie
  var PAL0 = { top: 0x4a9be8, bottom: 0xcfe8ff, fog: 0xcfe4f4, sun: 0xfff2d8, hs: 0xdff0ff, hg: 0x8a8468, near: 60, far: 260, sunI: 2.6, elev: 50, hi: 1.3, exp: 1, bloom: .5, stars: 0 }, COUL = ['top', 'bottom', 'fog', 'sun', 'hs', 'hg'];
  function palette() {
    var c = cour, d = c.def.palette, q = c.pal, k, s; if (!q) { q = c.pal = {}; COUL.forEach(function (n) { q[n] = new K.Couleur(); }); }
    s = typeof d === 'function' ? d(c.O) : d; for (k in PAL0) { var v = c.O.pal && c.O.pal[k] != null ? c.O.pal[k] : s && s[k] != null ? s[k] : PAL0[k]; if (COUL.indexOf(k) >= 0) q[k].set(v); else q[k] = v; } return q;
  }

  /* =====================================================================================
     5. LE TERRAIN D'UN MONDE : une formule posée autour du joueur + des constructions
        Contrairement à l'océan, la formule passe TOUJOURS avant les constructions : dans un chantier, C.get lit
        le vrai terrain et C.set(x, y, z, 0) creuse pour de bon (pas besoin de creux ni de poser).
     ===================================================================================== */
  function Terrain(c) { this.c = c; this.def = c.def; this.col = new Map(); this.zones = (c.def.zones || []).map(function (z) { return { d: z, fait: false }; }); this.file = []; this.ref = null; this.part = 0; this.T = { h: 0, bloc: 0, dessous: 0, roche: 0, eau: 0, plante: 0 }; this.C = outilsC(this); this.parCol = null; }
  var TP = Terrain.prototype;
  TP.formule = function (x, z) { var T = this.T, v = K.blocs; T.h = 0; T.bloc = v.GRASS; T.dessous = v.DIRT; T.roche = v.STONE; T.eau = 0; T.plante = 0; if (this.def.terrain) this.def.terrain(x, z, T, v); T.h = max(0, min(REG.HAUT, rond(T.h))); return T; };
  TP.dedans = function (cx, cz) { var R = (this.def.rayon || 600) + 48, C = this.def.centre || { x: 0, z: 0 }; return cx > -1000 && cz >= -64 && cz < 64 && hyp(cx * 32 + 16 - C.x, cz * 32 + 16 - C.z) < R + 23; };
  // une colonne de 32 x 32, du sol au ciel. Rend l'état de la colonne : { fixe: construite à la main, ch: morceaux }
  TP.colonne = function (cx, cz) {
    var k = cx + ',' + cz, q = this.col.get(k); if (q) return q; q = { cx: cx, cz: cz, fixe: false, pret: false }; this.col.set(k, q); if (!this.def.terrain || !this.dedans(cx, cz)) return q;
    var x0 = cx * 32, z0 = cz * 32, d = this.def.detail, X, Z, y, ch = [], ici = function (y) { var c = ch[y >> 5]; if (!c) { c = ch[y >> 5] = W.chunk(cx, y >> 5, cz, true).data; } return c; };
    for (var z = 0; z < 32; z++) for (var x = 0; x < 32; x++) {
      X = x0 + x; Z = z0 + z; var T = this.formule(X, Z), h = T.h, e = T.eau, b = T.bloc, s = T.dessous, r = T.roche, pl = T.plante, o = z * 32 + x;
      for (y = 0; y < h; y++) ici(y)[(y & 31) * 1024 + o] = y === h - 1 ? b : y > h - 5 ? s : d ? d(X, y, Z, h) || r : r;
      for (; y < e && y <= REG.HAUT; y++) ici(y)[(y & 31) * 1024 + o] = K.blocs.WATER;
      if (pl && e <= h && h < REG.HAUT) ici(h)[(h & 31) * 1024 + o] = pl;
    }
    return q;
  };
  // colonne + zones construites + blocs du joueur
  TP.complete = function (cx, cz) {
    var q = this.colonne(cx, cz), i, z; if (q.pret) return q; q.pret = true; var x0 = cx * 32, z0 = cz * 32;
    for (i = 0; i < this.zones.length; i++) { z = this.zones[i]; if (z.fait) continue; var d = z.d, dx = max(x0 - d.x, 0, d.x - x0 - 32), dz = max(z0 - d.z, 0, d.z - z0 - 32); if (dx * dx + dz * dz <= d.r * d.r) this.batir(z); }
    this.joueur(cx + ',' + cz); return q;
  };
  TP.batir = function (z) {
    z.fait = true; z.cols = new Set(); this.zoneEn = z; try { z.d.f(this.C, K.blocs); } catch (e) { console.error('monde zone ' + (z.d.id || ''), e); } this.zoneEn = null; var self = this;
    z.cols.forEach(function (k) { self.joueur(k); }); if (this.c.O && this.c.O.built) { this.c.O.sync(); if (z.d.apres) try { z.d.apres(this.c.O); } catch (e2) { console.error('monde zone', e2); } }
  };
  TP.joueur = function (k) { var L = this.parCol && this.parCol.get(k); if (L) for (var i = 0; i < L.length; i++) { var v = W.edits.get(L[i]); if (v == null) continue; var p = L[i].split(','); W.setRaw(+p[0], +p[1], +p[2], v); } };
  TP.preparer = function () {
    var self = this, e = M.etat(this.c.id), L = e.e || [], i; this.parCol = new Map(); for (i = 0; i < L.length; i += 4) { var cle = L[i] + ',' + L[i + 1] + ',' + L[i + 2]; W.edits.set(cle, L[i + 3]); this.noterCol(L[i], L[i + 2], cle); }
    this.c.edits = W.edits; W.track = true;
    if (!Object.prototype.hasOwnProperty.call(W, '_mondes')) { W._mondes = true; var s0 = W.set; W.set = function (x, y, z, id) { s0.call(W, x, y, z, id); if (cour && W.track) { cour.terrain.noterCol(x, z, x + ',' + y + ',' + z); var q = cour.terrain.col.get((x >> 5) + ',' + (z >> 5)); if (q) q.sale = true; } }; }
    if (this.def.chantier) { this.fixer = true; try { this.def.chantier(this.C, K.blocs); } catch (er) { console.error('monde chantier', er); } this.fixer = false; }
    this.col.forEach(function (q, k) { self.joueur(k); });
  };
  TP.noterCol = function (x, z, cle) { var k = (x >> 5) + ',' + (z >> 5), a = this.parCol.get(k); if (!a) this.parCol.set(k, a = []); if (a.indexOf(cle) < 0) a.push(cle); };
  TP.autour = function (x, z, r) { for (var cz = bas(z - r) >> 5; cz <= bas(z + r) >> 5; cz++) for (var cx = bas(x - r) >> 5; cx <= bas(x + r) >> 5; cx++) this.complete(cx, cz); };
  // la liste des colonnes à préparer et à dessiner, les plus proches d'abord
  TP.suivre = function (p, force) {
    if (this.ref && !force && hyp(p.x - this.ref.x, p.z - this.ref.z) < 10 && (this.tic = (this.tic || 0) + 1) % 60) return; this.ref = { x: p.x, z: p.z };
    var self = this, fog = G.scene.fog, V = TACTILE ? REG.VUE_TACTILE : REG.VUE, loin = min(V, max(70, (this.c.pal ? this.c.pal.far : fog && fog.far) || V) + 24), n = Math.ceil(loin / 32) + 1, cx0 = bas(p.x) >> 5, cz0 = bas(p.z) >> 5, L = [], a, b; this.loin = loin;
    for (a = -n; a <= n; a++) for (b = -n; b <= n; b++) { var cx = cx0 + a, cz = cz0 + b, d = hyp(max(cx * 32 - p.x, 0, p.x - cx * 32 - 32), max(cz * 32 - p.z, 0, p.z - cz * 32 - 32)); if (d > loin) continue; var q = this.col.get(cx + ',' + cz); if (q && q.vu) continue; L.push([d, cx, cz]); }
    L.sort(function (u, v) { return v[0] - u[0]; }); this.file = L;
    this.col.forEach(function (q, k) {   // trop loin : on enlève le dessin, et les blocs s'ils se recalculent
      var d = hyp(q.cx * 32 + 16 - p.x, q.cz * 32 + 16 - p.z); if (d < loin + REG.MARGE) return; self.effacer(q); if (!q.fixe && !q.zone) { for (var cy = 0; cy < 8; cy++) { var c = W.chunk(q.cx, cy, q.cz); if (c) { W.dirty.delete(c); W.chunks.delete(c.k); } } self.col.delete(k); }
    });
    this.zones.forEach(function (z) {    // une zone entière loin derrière : elle sera rebâtie pareille au retour
      if (!z.fait || hyp(z.d.x - p.x, z.d.z - p.z) < loin + REG.MARGE + z.d.r + 64) return; var libre = true; z.cols.forEach(function (k) { var q = self.col.get(k); if (q && (q.vu || q.fixe || (q.zone && q.zone > 1))) libre = false; }); if (!libre) return;
      z.cols.forEach(function (k) { var q = self.col.get(k); if (!q) return; for (var cy = 0; cy < 8; cy++) { var c = W.chunk(q.cx, cy, q.cz); if (c) { W.dirty.delete(c); W.chunks.delete(c.k); } } self.col.delete(k); }); z.fait = false; z.cols = null;
    });
  };
  TP.effacer = function (q) { if (!q.vu) return; q.vu = false; for (var cy = 0; cy < 8; cy++) { var c = W.chunk(q.cx, cy, q.cz); if (!c || !c.meshes) continue; c.meshes.forEach(function (m) { G.scene.remove(m); m.geometry.dispose(); }); c.meshes = null; W.dirty.delete(c); } };
  // construit pendant « ms » millisecondes. Rend true quand tout ce qui est à moins de « rayon » est prêt
  TP.avancer = function (ms, rayon) {
    var t = performance.now(), F = this.file, a, b; if (!this.ref) { this.suivre(G.player.pos, true); F = this.file; } this.total = max(this.total || 0, F.length);
    while (F.length) {
      var q = F[F.length - 1]; if (q[0] > rayon) break; if (performance.now() - t > ms) { this.avance(rayon); return false; } F.pop();
      // les voisines d'abord : sinon le bord du morceau serait dessiné comme une falaise
      for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) this.complete(q[1] + a, q[2] + b);
      var c0 = this.complete(q[1], q[2]); c0.vu = true; for (var cy = 0; cy < 8; cy++) { var c = W.chunk(q[1], cy, q[2]); if (c && !c.meshes) { W.mesh(c); W.dirty.delete(c); } }
    }
    this.part = 1; return true;
  };
  TP.avance = function (rayon) { var n = 0, i; for (i = 0; i < this.file.length; i++) if (this.file[i][0] <= rayon) n++; this.aFaire = max(this.aFaire || 1, n); this.part = 1 - n / this.aFaire; };

  // les outils des chantiers : mêmes noms que dans ocean.js
  function outilsC(T) {
    function col(x, z) { var k = (x >> 5) + ',' + (z >> 5), q = T.col.get(k) || T.colonne(x >> 5, z >> 5); if (T.zoneEn) { if (!T.zoneEn.cols.has(k)) { T.zoneEn.cols.add(k); q.zone = (q.zone || 0) + 1; } } else if (T.fixer) q.fixe = true; return q; }
    var U = (window.MCOcean && window.MCOcean.outils) || {};
    var C = {
      W: W, v: K.blocs, meta: {}, poi: {}, id: T.def.id, hasard: U.hasard, h2: U.h2, bruit: U.bruit, fbm: U.fbm, lisse: U.lisse, dSeg: U.dSeg, dLigne: U.dLigne,
      get: function (x, y, z) { x = bas(x); z = bas(z); if (!T.col.has((x >> 5) + ',' + (z >> 5))) T.colonne(x >> 5, z >> 5); return W.get(x, bas(y), z); },
      set: function (x, y, z, id) { x = bas(x); y = bas(y); z = bas(z); if (y < 0 || y > REG.HAUT) return; var q = col(x, z); W.setRaw(x, y, z, id); if (q.vu) { var c = W.chunk(x >> 5, y >> 5, z >> 5); if (c) W.dirty.add(c); } },
      fond: function (x, z) { return T.formule(bas(x), bas(z)).h; },
      boite: function (x0, y0, z0, x1, y1, z1, id) { for (var y = min(y0, y1); y <= max(y0, y1); y++) for (var z = min(z0, z1); z <= max(z0, z1); z++) for (var x = min(x0, x1); x <= max(x0, x1); x++) C.set(x, y, z, id); },
      vide: function (x0, y0, z0, x1, y1, z1) { C.boite(x0, y0, z0, x1, y1, z1, 0); },
      salle: function (x0, y0, z0, x1, y1, z1, mur, sol, plafond) { C.boite(x0 - 1, y0 - 1, z0 - 1, x1 + 1, y1 + 1, z1 + 1, mur); if (sol != null) C.boite(x0 - 1, y0 - 1, z0 - 1, x1 + 1, y0 - 1, z1 + 1, sol); if (plafond != null) C.boite(x0 - 1, y1 + 1, z0 - 1, x1 + 1, y1 + 1, z1 + 1, plafond); C.vide(x0, y0, z0, x1, y1, z1); },
      poser: function () { }, creux: function () { }, sec: function () { },
      // la hauteur où l'on pose les pieds, constructions comprises
      dessus: function (x, z, de, a) { x = bas(x); z = bas(z); C.get(x, 0, z); return W.topAt(x, z, de == null ? REG.HAUT : de, a == null ? 0 : a) + 1; }
    };
    return C;
  }

  /* =====================================================================================
     6. LES OUTILS O D'UN MONDE : ceux de l'océan (pnj, objet, coffre, ennemi, tir, dire, pressE, bravo...),
        avec leur propre groupe de scène, leurs propres listes et leur propre état
     ===================================================================================== */
  function creer(def, e) {
    var c = { id: def.id, def: def, edits: W.edits, limT: 0 }, O = c.O = Object.create(Object.getPrototypeOf(J)), n;
    c.terrain = new Terrain(c);
    O.game = G; O.K = K; O.W = W; O.I = I; O.v = K.blocs; O.t = 0; O.tic = 0; O.built = false; O.talk = 0; O.monde = c; O.C = c.terrain.C; O.poi = O.C.poi;
    O.s = { eq: {}, vu: {}, rel: {}, air: 45 }; O.pnjs = []; O.objets = []; O.coffres = []; O.bateaux = []; O.file = []; O.ref = { x: 0, z: 0 }; O.base = J.base; O.pal = null; O.repere = null;
    ['dlg', 'noir', 'info', 'airEl', 'airFill', 'profEl'].forEach(function (k) { O[k] = J[k]; });
    O.racine = new K.Group(); G.scene.add(O.racine);
    O.flux = function () { c.terrain.autour(G.player.pos.x, G.player.pos.z, 20); c.terrain.suivre(G.player.pos, true); c.terrain.avancer(40, 30); };
    O.sync = function () { if (!O.built) return; c.mods.forEach(function (m) { if (m.sync) try { m.sync(O); } catch (er) { console.error('monde sync ' + m.id, er); } }); };
    O.sol = function (x, z, de, a) { var y; c.terrain.complete(bas(x) >> 5, bas(z) >> 5); y = W.topAt(bas(x), bas(z), de == null ? REG.HAUT : de, a == null ? 0 : a); return y < 0 ? null : y + 1; };
    var en = O.ennemi; O.ennemi = function (d) { var r = en.call(O, Object.assign({ home: def.id }, d)); r.world = def.id; r.home = d.home || def.id; if (d.boss) G.enemies.boss = r; return r; };
    // un monstre du jeu : O.monstre('creeper', { x, z, y (sinon le sol) }). Les noms sont ceux des monstres de la carte (toilet, creeper, mutant...)
    O.monstre = function (type, d) { var y = d.y == null ? O.sol(d.x, d.z) : d.y, r = G.enemies.spawn(type, d.x, (y == null ? 40 : y) + .05, d.z, d.home || def.id); r.world = def.id; return r; };
    // changer le ciel en cours de partie : O.palette({ top: 0x003300, far: 90 }), O.palette(null) pour revenir à celui du monde
    O.palette = function (p) { O.pal = p ? Object.assign({}, O.pal || {}, p) : null; };
    // un véhicule terrestre du jeu : O.voiture({ x, y, z, yaw, kind: 'car', nom, modele: function () { return Group } })
    O.voiture = function (d) { var A = mainV.veh.filter(function (v) { return v.kind === 'car'; })[0], y = d.y == null ? O.sol(d.x, d.z) : d.y, o = {}; if (d.kind) o.kind = d.kind; if (d.nom) o.name = d.nom; if (d.modele) o.model = d.modele; if (d.rayon) o.radius = d.rayon; var v = new A.constructor(G, { x: d.x, y: y, z: d.z, yaw: d.yaw || 0 }, o); G.vehicles.list.push(v); return v; };
    // n'importe quel véhicule fait maison (même contrat que ceux du jeu : pos, yaw, model, update(dt, input, conduit), camera(cam, dt), reset())
    O.vehicule = function (v) { G.vehicles.list.push(v); return v; };
    O.bateau = function () { console.warn('mondes : pas de bateau ici, la mer de ocean.js reste sur la carte principale'); return null; };
    c.mods = (MODS[def.id] || []).map(function (m) { var f = m.etat ? m.etat() : {}, q = e.m[m.id]; for (n in q || {}) f[n] = JSON.parse(JSON.stringify(q[n])); m.s = f; m.panne = false; m.err = 0; return m; });
    return c;
  }
  /* =====================================================================================
     7. LES ANCIENS MONDES PARALLÈLES (Néant, palais, crypte, cristal, chaos, abîme, grisaille, abysses)
        Le générateur du jeu, jamais modifié, les fabrique tous dans la même carte, loin autour des îles. Ici on les en
        sort avant de poser la mer : chacun a ses propres morceaux et ses propres blocs posés. Ils ne reviennent que
        lorsqu'on y entre (goTo), et la mer qui est à leur place est alors mise de côté.
        Le reste du jeu (missions, coffres, boss de ces mondes) n'a pas changé : I.world, mêmes coordonnées.
     ===================================================================================== */
  var ILES = { id: 'iles', nom: 'Les Îles de Mega Choops', couleur: '#7fe0ff' };
  var ANC = {
    neant: { nom: 'Le Monde du Néant', couleur: '#c9c9d6', texte: 'Un monde d\'ombres, en noir et blanc...' }, palais: { nom: 'La Caverne d\'Or', couleur: '#ffd34d', texte: 'Tout brille au fond de la grotte...' },
    crypte: { nom: 'La Crypte', couleur: '#8fd0a0', texte: 'Il fait sombre là-dessous...' }, cristal: { nom: 'Le Monde de Cristal', couleur: '#8fe8ff', texte: 'Tout scintille autour de toi...' },
    chaos: { nom: 'L\'Arène du Chaos', couleur: '#ff6a3a', texte: 'Vortax t\'attend...' }, abime: { nom: 'L\'Abîme', couleur: '#8a7bff', texte: 'On descend, encore et encore...' },
    grisaille: { nom: 'Le Royaume Grisaille', couleur: '#b8bcc8', texte: 'Où sont passées les couleurs ?' }, abysses: { nom: 'Les Abysses', couleur: '#3fa9ff', texte: 'On plonge tout au fond...' }
  };
  var orig = new Map();       // clé d'un morceau d'origine -> son monde
  var ancien = null, priorite = false, vieille = false, principalEdits = null, vers = null, set0 = null, S0 = null;
  M.anciens = ANC;
  M.vers = function (id, f) { var v = vers; vers = id; try { return f(); } finally { vers = v; } };
  // les blocs reçus en Duo : dans le monde de l'ami, pas forcément le mien. S'ils sont pour la carte pendant que je suis ailleurs, ils attendent mon retour
  var attente = [], enChargement = false;
  M.recevoir = function (id, f) { if (cour ? id === cour.id : false) return f(); if (DEFS[id]) return; if (cour) { attente.push([id, f]); return; } return M.vers(id, f); };
  // À deux : l'ami construit dans un nouveau monde où je ne suis pas. Ses blocs m'y attendent (et partent dans la sauvegarde)
  M.ailleurs = function (id) { return M.existe(id) && !(cour && cour.id === id); };
  M.garderBlocs = function (id, L, max) { if (!M.ailleurs(id)) return; var e = M.etat(id), T = new Map(), i, v = e.e || []; for (i = 0; i + 3 < v.length; i += 4) T.set(v[i] + ',' + v[i + 1] + ',' + v[i + 2], v[i + 3]); for (i = 0; i + 3 < L.length; i += 4) { var k = L[i] + ',' + L[i + 1] + ',' + L[i + 2]; if (T.has(k) || T.size < (max || 60000)) T.set(k, L[i + 3]); } v = []; T.forEach(function (n, k) { var p = k.split(','); v.push(+p[0], +p[1], +p[2], n); }); e.e = v; };
  M.charger = function (f) { if (cour) { attente.push([null, f]); return; } var v = enChargement; enChargement = true; try { return f(); } finally { enChargement = v; } };
  function rattraper() { var L = attente; attente = []; L.forEach(function (q) { try { if (q[0]) M.vers(q[0], q[1]); else M.charger(q[1]); } catch (e) { console.error('mondes', e); } }); }
  // loin du centre, ou juste au bord avec quelques blocs seulement (un bout de l'abîme qui dépasse, voir ocean-cotes.js)
  function ancienMorceau(c, x, z) { var d = hyp(x, z), i, n; if (d >= 365) return true; if (d < 360 || c.cy < 1) return false; for (i = 0, n = 0; i < c.data.length && n < 41; i++) if (c.data[i]) n++; return n > 0 && n < 41; }
  function mondeEn(x, z) { return x > 1000 ? (z < 250 ? 'grisaille' : 'abysses') : x > 200 ? (z < 64 ? 'chaos' : 'cristal') : x < -200 ? (z < 200 ? 'palais' : 'crypte') : z < 0 ? 'abime' : 'neant'; }
  function cleDe(cx, cy, cz) { return ((cx + 64) * 8 + cy) * 128 + (cz + 64); }
  function sortirAnciens(world) {
    W = world; S0 = W.chunk; var id;
    for (id in ANC) { ANC[id].chunks = new Map(); ANC[id].edits = new Map(); ANC[id].b = null; ANC[id].decor = new Set(); }
    var OC = window.MCOcean; if (!OC || !OC.terrain || OC._mondes) return; OC._mondes = true;
    var t0 = OC.terrain; OC.terrain = function (w) {
      w.chunks.forEach(function (c) {
        var x = c.cx * 32 + 16, z = c.cz * 32 + 16; if (!ancienMorceau(c, x, z)) return; if (cleDe(c.cx, c.cy, c.cz) !== c.k) throw new Error('mondes : clé de morceau inattendue');
        var n = mondeEn(x, z), A = ANC[n], b = A.b || (A.b = [1e9, 1e9, -1e9, -1e9]); c.anc = true; c.etr = true; c.nua = false; A.chunks.set(c.k, c); orig.set(c.k, n);
        b[0] = min(b[0], c.cx); b[1] = min(b[1], c.cz); b[2] = max(b[2], c.cx); b[3] = max(b[3], c.cz);
      });
      orig.forEach(function (n, k) { var c = w.chunks.get(k); w.dirty.delete(c); w.chunks.delete(k); });
      // pendant le reste de la construction du jeu, on lit encore les anciens mondes à leur place d'origine
      w.chunk = function (cx, cy, cz, creer) { if (priorite) { var n = orig.get(cleDe(cx, cy, cz)); if (n) return ANC[n].chunks.get(cleDe(cx, cy, cz)); } return S0.call(w, cx, cy, cz, creer); };
      var m0 = w.mesh; w.mesh = function (c) { var p = priorite; priorite = false; try { return m0.call(w, c); } finally { priorite = p; } };
      var r = t0.apply(this, arguments); priorite = true; return r;
    };
  }
  // à quel monde appartient un bloc que le jeu change ? (les portes, les coffres et la sauvegarde changent des blocs à distance)
  function destination(x, y, z) {
    if (vers) return vers === 'iles' || ANC[vers] ? vers : 'iles'; var n = y < 0 ? undefined : orig.get(cleDe(x >> 5, y >> 5, z >> 5)), P = G.player && G.player.pos, loin = !P || hyp(P.x - x, P.z - z) > 64;
    if (enChargement || (G.saver && G.saver.loading)) return n || (vieille && y > 31 && region(x, z)) || 'iles';
    if (ancien) return n || (loin && !dansBoite(ANC[ancien.id].b, x, z, 4) ? 'iles' : ancien.id);
    return n && loin ? n : 'iles';
  }
  function dansBoite(b, x, z, m) { var cx = x >> 5, cz = z >> 5; return !!b && cx >= b[0] - m && cx <= b[2] + m && cz >= b[1] - m && cz <= b[3] + m; }
  function region(x, z) { if (hyp(x, z) < 365) return null; var n = mondeEn(x, z); return dansBoite(ANC[n].b, x, z, 3) ? n : null; }
  function ici() { return ancien ? ancien.id : 'iles'; }
  function morceau(id, x, y, z, creer) {   // un morceau d'un monde qui n'est pas chargé
    var k = cleDe(x >> 5, y >> 5, z >> 5), L = id === 'iles' ? ancien.cote : ANC[id].chunks, c = L.get(k); if (!c && id === 'iles') c = W.chunks.get(k);
    if (!c && creer) { c = { k: k, cx: x >> 5, cy: y >> 5, cz: z >> 5, data: new Uint8Array(32768), meshes: null, anc: id !== 'iles', etr: id !== 'iles' }; L.set(k, c); } return c;
  }
  function brancherAnciens() {
    set0 = W.set; W.set = function (x, y, z, id) {
      if (cour || !orig.size) return set0.call(W, x, y, z, id); var d = destination(x, y, z); if (d === ici()) return set0.call(W, x, y, z, id);
      if (y < 0 && d === 'iles' && y >= -64 && W.track) { principalEdits.set(x + ',' + y + ',' + z, id); return; }   // les profondeurs (sous-sol.js) reliront la sauvegarde
      if (y < 0 || y > REG.HAUT) return; var c = morceau(d, x, y, z, id !== 0); if (c) { c.data[((y & 31) * 32 + (z & 31)) * 32 + (x & 31)] = id; if (d === 'iles' && c.meshes && W.chunks.get(c.k) === c) W.dirty.add(c); else if (d === 'iles') c.sale = true; }
      if (W.track) (d === 'iles' ? principalEdits : ANC[d].edits).set(x + ',' + y + ',' + z, id);
    };
    M.bloc = function (x, y, z) { if (cour || !orig.size) return W.get(x, y, z); var d = destination(x, y, z); if (d === ici()) return W.get(x, y, z); if (y < 0 && d === 'iles') { var q = principalEdits && principalEdits.get(x + ',' + y + ',' + z); return q == null ? -1 : q; } if (y < 0 || y > REG.HAUT) return 0; var c = morceau(d, x, y, z, false); return c ? c.data[((y & 31) * 32 + (z & 31)) * 32 + (x & 31)] : 0; };
    var g0 = G.goTo; G.goTo = function (t) { if (cour) return g0.apply(this, arguments); if (t !== I.world || (ancien ? ancien.id : 'iles') !== t) { if (G.player.vehicle) G.vehicles.exit(true); changer(t); } return g0.apply(this, arguments); };
  }
  function changer(t) {
    if (!orig.size) return; var depuis = ici(); if (ancien) fermerAncien(); if (ANC[t] && ANC[t].b) ouvrirAncien(t); if (ici() === depuis) return;
    var p = arrivee(t); commencerCharge(ancien ? ANC[t] : ILES, { ancien: true, duree: ancien ? 1.2 : .6 }, ancien && !TACTILE ? proches(p, 110) : []); charge.file.sort(function (a, b) { return loinDe(b, p) - loinDe(a, p); });
  }
  function loinDe(c, p) { return hyp(c.cx * 32 + 16 - p.x, c.cz * 32 + 16 - p.z); }
  function arrivee(t) { var m = G.meta, a = (m.worldSpawns || {})[t] || { neant: m.neantSpawn, palais: m.palaceSpawn, chaos: m.chaosSpawn }[t] || m.spawn; return a; }
  function ouvrirAncien(id) {
    var A = ANC[id], cote = new Map(); A.id = id;
    W.chunks.forEach(function (c, k) { if (hyp(c.cx * 32 + 16, c.cz * 32 + 16) >= 365 && c.cx >= A.b[0] - 4 && c.cx <= A.b[2] + 4 && c.cz >= A.b[1] - 4 && c.cz <= A.b[3] + 4) cote.set(k, c); });
    cote.forEach(function (c, k) { W.chunks.delete(k); if (W.dirty.delete(c)) c.sale = true; (c.meshes || []).forEach(function (m) { G.scene.remove(m); }); });
    principalEdits = W.edits; W.edits = A.edits; ancien = { id: id, cote: cote, file: null };
    A.chunks.forEach(function (c, k) { W.chunks.set(k, c); }); ancien.file = Array.from(A.chunks.values()); A.decor.forEach(function (o) { G.scene.add(o); }); A.decor.clear();
  }
  function fermerAncien() {
    var A = ANC[ancien.id], B = A.b;
    // les morceaux créés sur place (le joueur a construit plus loin) appartiennent aussi à ce monde
    W.chunks.forEach(function (c, k) { if (!A.chunks.has(k) && hyp(c.cx * 32 + 16, c.cz * 32 + 16) >= 365 && c.cx >= B[0] - 4 && c.cx <= B[2] + 4 && c.cz >= B[1] - 4 && c.cz <= B[3] + 4) { c.etr = c.anc = true; A.chunks.set(k, c); } });
    A.chunks.forEach(function (c, k) { (c.meshes || []).forEach(function (m) { G.scene.remove(m); m.geometry.dispose(); }); c.meshes = null; c.range = false; W.dirty.delete(c); W.chunks.delete(k); });
    rangerDecor(ancien.id);
    ancien.cote.forEach(function (c, k) { W.chunks.set(k, c); (c.meshes || []).forEach(function (m) { G.scene.add(m); }); if (c.sale || !c.meshes) { c.sale = false; if (!c.range) W.dirty.add(c); } });
    W.edits = principalEdits; principalEdits = null; ancien = null;
  }
  // la suite du monde se dessine pendant qu'on joue (sur téléphone, mobile.js s'en charge déjà)
  function finirAncien() { var t = performance.now(), F = ancien.file, c; if (TACTILE) { ancien.file = null; return; } if (!F.trie) { F.sort(function (a, b) { return loinDe(b, G.player.pos) - loinDe(a, G.player.pos); }); F.trie = true; } while (F.length && (G.testMode || performance.now() - t < REG.MS_JEU)) { c = F.pop(); if (!c.meshes && W.chunks.get(c.k) === c) { W.mesh(c); W.dirty.delete(c); } } if (!F.length) ancien.file = null; }
  // les objets toujours visibles de ces mondes (les cendres du Néant, son portail...) : retirés de la scène quand on n'y est pas
  function rangerDecor(id) {
    if (!K || !orig.size) return; var chunkM = new Set(), L = []; W.chunks.forEach(function (c) { (c.meshes || []).forEach(function (m) { chunkM.add(m); }); });
    G.scene.children.forEach(function (o) {
      if (chunkM.has(o) || !o.visible || !(o.isMesh || o.isPoints) || o.isInstancedMesh || estCommun(o) && !communs.has(o) || o.userData.commun) return; var g = o.geometry; if (!g || !g.attributes || !g.attributes.position) return;
      if (!g.boundingBox) g.computeBoundingBox(); var b = g.boundingBox; if (!b || b.max.x - b.min.x > 400) return; var x = (b.min.x + b.max.x) / 2 + o.position.x, z = (b.min.z + b.max.z) / 2 + o.position.z, n = region(x, z); if (n && (!id || n === id)) L.push([n, o]);
    });
    L.forEach(function (q) { G.scene.remove(q[1]); ANC[q[0]].decor.add(q[1]); });
  }
  // ---- la sauvegarde : une seule liste de blocs, comme avant ; à part, seulement ce qui prêterait à confusion ----
  function lEdits(id) { return ancien && ancien.id === id ? W.edits : ANC[id].edits; }
  function eMain() { return ancien ? principalEdits : W.edits; }
  function origDe(k) { var p = k.split(','); return +p[1] < 0 ? undefined : orig.get(cleDe(+p[0] >> 5, +p[1] >> 5, +p[2] >> 5)); }
  M.tousLesBlocs = function () { if (!orig.size || cour) return new Map(W.edits); var T = new Map(); eMain().forEach(function (v, k) { if (!origDe(k)) T.set(k, v); }); for (var id in ANC) lEdits(id).forEach(function (v, k) { if (origDe(k) === id) T.set(k, v); }); return T; };
  function avecTousLesBlocs(f) { if (!orig.size) return f(); var a = W.edits, c = cour; cour = null; try { var T = M.tousLesBlocs(); W.edits = T; return f(); } finally { cour = c; W.edits = a; } }
  function blocsApart(o) {
    if (!orig.size) return; o.sep = 1; o.mer = []; o.anc = {}; var e = cour ? mainV.edits : eMain(); function met(L, v, k) { var p = k.split(','); L.push(+p[0], +p[1], +p[2], v); }
    e.forEach(function (v, k) { if (origDe(k)) met(o.mer, v, k); }); for (var id in ANC) { var L = []; lEdits(id).forEach(function (v, k) { if (origDe(k) !== id) met(L, v, k); }); if (L.length) o.anc[id] = L; }
  }
  function blocsVers(id, L) { M.vers(id, function () { for (var i = 0; i + 3 < L.length; i += 4) W.set(L[i], L[i + 1], L[i + 2], L[i + 3]); }); }
  M.viderBlocs = function () { eMain().clear(); for (var id in ANC) if (ANC[id].edits) lEdits(id).clear(); };

  // l'état d'un module d'un monde, lisible depuis la carte principale (« la mission de la Lune est-elle finie ? »)
  M.lire = function (id, module) { if (cour && cour.id === id) { for (var i = 0; i < cour.mods.length; i++) if (cour.mods[i].id === module) return cour.mods[i].s; } var e = etats[id]; return (e && e.m[module]) || null; };
  M._ = { get cour() { return cour; }, get charge() { return charge; }, get main() { return mainV; }, get ancien() { return ancien; }, orig: orig, get retour() { return posRetour; } };
})();
