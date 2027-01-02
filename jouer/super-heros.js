/* MEGA CHOOPS - COURANT D'AIR, LE GARDIEN DES TOITS (janvier 2027)
   Un super-héros à nous : l'ancien gardien de la girouette, choisi par le vent. Manteau d'émeraude, cuivre, girouette sur le casque, longue écharpe.
   Personne ne le voit jamais : « ce n'était qu'un courant d'air ». Il passe de temps en temps sur les toits des Hautes-Tours (ville-tours.js).
   Ici : ses apparitions, grimper aux murs, sauter et planer, la mission en 7 étapes, sa tenue à gagner (boutique.js : 'courant'), la Course des Toits.
   À plusieurs (règle de /jeu-mode-duo) : s.n = étape, s.k = morceaux d'étape, s.rec = record : tout ne fait que grandir. Ne jamais réordonner ETAPES.
   Branché par outils/brancher-super-heros.py, juste après ville-tours.js. */
(function () {
  'use strict';
  var OC = window.MCOcean, HT = OC && OC.hautesTours; if (!HT) return;
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, al = Math.random, PAR = HT.PAR;
  var REG = {
    MONTE: 6, COURT: 9.5, COTE: 5,        // vitesse sur un mur : normale, avec Maj, de côté
    SAUT: 8.6, ECART: 8.5,                // saut depuis un mur : vers le haut, loin du mur
    GEYSER: 20, RAFALE: 29,               // souffle des cheminées, des grilles de la rue
    PAUSE: [14, 26], RARE: [110, 190],    // secondes entre deux apparitions : pendant la mission, le reste du temps
    AIDE: 50,                             // au bout de tant de secondes, la radio de Lili dit sur quelle tour il est
    PHOTO: 85, VISEE: .17, DECLIC: .7,    // distance, angle et durée pour réussir la photo
    PIECES: [100, 150, 200, 500], COURSE: [150, 40]
  };
  var K, O, G, W, T = 0, M = { id: 'courant', etat: function () { return { n: 0, k: {}, rec: 0 }; } };
  var cur = -1, moi = -1, act = null, gens = [], decor = [], ennemis = [], lui = null, lili = null, rayon = null, texte = '', avantTexte = null, chem = [], course = null, FIN = 7;
  function S() { return M.s; }
  function nk(p, n) { var c = 0; for (var i = 0; i < n; i++) if (S().k[p + i]) c++; return c; }
  var V = PAR.vent, TOIT = { x: V.cx + 1.6, y: V.toit, z: V.cz + 2.6 }, KIOSQUE = { x: -179.3, y: 22, z: -351.6 };
  function feuilles(x, y, z, n) { O.eclat(x, y, z, [0x7ff0c8, 0xffb02e, 0xfff0d0, 0x2fb89a], n || 10); }
  function souffle(x, y, z, n, vy) { if (window.MCBasique) n = al() < .4 ? 1 : 0; if (G.effects.puff && n !== 0) for (var i = 0; i < (n || 1); i++) G.effects.puff(new K.V3(x + al() - .5, y + al() * .6, z + al() - .5), { n: 1, color: 0xe0fff6, size: .35, grow: 1.1, life: .8, rise: vy || 1, spread: .4, alpha: .42 }); }

  // =====================================================================================
  //  1. LE POUVOIR : grimper aux murs, sauter, planer
  // =====================================================================================
  var C = { on: false, ph: 0, elan: 0, ex: 0, ez: 0, cap: 0, nx: 0, nz: 0, t: 0, off: 0, hisse: 0, fixe: 0 };
  function porte() { var b = G.boutique; if (!b || !b.s || !b.s.look) return false; var l = b.s.look; return l.tenue === 'courant' && b.possede('tenue', 'courant') && !b.enArmure(l); }
  function prete() { var p = G.player.pos; return S().n >= 3 && S().n < FIN && O.I.world === 'iles' && hyp(p.x - HT.CX, p.z - HT.CZ) < 100; }   // pendant la mission, il prête son écharpe
  function pouvoir() { return !!O && (prete() || porte()); }
  C.ami = function (a) { if (!a.look || a.look.tenue !== 'courant' || a.bits & 3 || a.veh) return false; var x = a.x - sin(a.yaw) * .62, z = a.z - cos(a.yaw) * .62; return !!(W.solid(x, a.y + .9, z) && W.solid(x, a.y + .3, z)); };
  function mur(x, z, y, nx, nz) { return W.solid(x + nx * .5, y, z + nz * .5) || W.solid(x + nx * .5 - nz * .25, y, z + nz * .5 + nx * .25) || W.solid(x + nx * .5 + nz * .25, y, z + nz * .5 - nx * .25); }
  function voulu(pl, inp) {
    var st = inp.stick && (inp.stick.x || inp.stick.y) ? inp.stick : null, n = st ? -st.y : (inp.down('KeyW') ? 1 : 0) - (inp.down('KeyS') ? 1 : 0), i = st ? st.x : (inp.down('KeyD') ? 1 : 0) - (inp.down('KeyA') ? 1 : 0), s = sin(pl.yaw), c = cos(pl.yaw);
    return { x: -s * n + c * i, z: -c * n - s * i, n: n, i: i };
  }
  function lacher() { C.on = false; C.t = 0; C.hisse = 0; C.elan = 0; }
  function grimpe(u, pl, dt, inp) {
    var p = pl.pos, v, g = K.physique.gravity, ok = pouvoir() && !pl.vehicle && O.I.mode === 'playing' && !pl.padFlight && !W.isWater(p.x, p.y + .5, p.z); C.off -= dt;
    if (!ok) { if (C.on) lacher(); C.pret = false; u.call(pl, dt, inp); return; }
    C.pret = true; v = voulu(pl, inp); var ailes = pl.hasWings;
    if (C.on) {
      if (inp.hit('Space')) {                                          // on saute loin du mur, et la caméra se tourne doucement vers le vide
        if (v.x * C.nx + v.z * C.nz > .35 && mur(p.x, p.z, p.y + 2.6, C.nx, C.nz)) { lacher(); C.off = .3; pl.vel.set(C.nx * 2, 11.5, C.nz * 2); O.son('flap', { vol: .6, pitch: 1.3 }); feuilles(p.x, p.y + .4, p.z, 8); }   // en poussant vers le mur : un grand bond vers le haut
        else { var nx0 = C.nx, nz0 = C.nz; lacher(); C.off = .32; C.elan = .55; C.ex = -nx0 * REG.ECART + v.x * 3; C.ez = -nz0 * REG.ECART + v.z * 3; C.cap = Math.atan2(nx0, nz0); pl.vel.set(C.ex, REG.SAUT, C.ez); O.son('flap', { vol: .8 }); feuilles(p.x, p.y + .6, p.z, 12); }
        var st0 = pl.stamina, ve = pl.vel.y; u.call(pl, dt, inp); pl.vel.y = ve - g * dt; pl.stamina = st0; return;
      }
      var vite = inp.down('ShiftLeft') || inp.down('ShiftRight') ? REG.COURT : REG.MONTE, vers = v.x * C.nx + v.z * C.nz, cote = -v.x * C.nz + v.z * C.nx, f0 = C.nx ? p.x : p.z;
      if (C.hisse > 0) {                                               // le bord est là : on se hisse
        C.hisse -= dt; var haut = mur(p.x, p.z, p.y + .08, C.nx, C.nz); pl.vel.set(C.nx * 4, haut ? 6.5 : max(0, pl.vel.y * .6) + g * dt, C.nz * 4); u.call(pl, dt, inp); if (!haut) { pl.vel.x = C.nx * 4; pl.vel.z = C.nz * 4; } if (pl.onGround || C.hisse <= 0) { lacher(); C.off = .12; } return;
      }
      if (!mur(p.x, p.z, p.y + .1, C.nx, C.nz)) { lacher(); u.call(pl, dt, inp); return; }
      var d = abs(vers) > .15 ? max(-1, min(1, vers * 1.2)) : 0, s = abs(cote) > .25 ? cote : 0; if (inp.down('Space')) d = 1;
      pl.vel.set(-C.nz * s * REG.COTE + C.nx * .4, d * vite + g * dt, C.nx * s * REG.COTE + C.nz * .4); var y0 = p.y, a0 = C.nx ? p.z : p.x; u.call(pl, dt, inp);
      if (C.nx) p.x = f0; else p.z = f0;                               // on reste collé à la façade
      C.ph += (abs(p.y - y0) + abs((C.nx ? p.z : p.x) - a0)) * 2.2; C.fixe = p.y; pl.onGround = false; pl.gliding = false;
      if (d < 0 && abs(p.y - y0) < .002) { lacher(); pl.onGround = true; return; }   // arrivé en bas
      if (d > 0 && !mur(p.x, p.z, p.y + 1.25, C.nx, C.nz)) C.hisse = .8;
      if (al() < dt * (d ? 5 : 1)) souffle(p.x - C.nx * .2, p.y + .2, p.z - C.nz * .2, 1, -1); if (d && T > (C.bruit || 0)) { C.bruit = T + .42; O.son('place', { vol: .16, pitch: 1.8 }); }
      tourne(pl, dt); return;
    }
    // juste après le saut : l'élan nous éloigne du mur, et la caméra se retourne vers le vide
    if (C.elan > 0) { C.elan -= dt; var kc = min(1, dt * 8), w0 = C.cap - pl.yaw; pl.yaw += Math.atan2(sin(w0), cos(w0)) * kc; pl.vel.x = C.ex; pl.vel.z = C.ez; if (pl.onGround) C.elan = 0; }
    // en l'air : le vent porte même sans les ailes magiques
    if (!ailes) { pl.hasWings = true; pl.stamina = min(pl.stamina, 1); } try { u.call(pl, dt, inp); } finally { if (!ailes) pl.hasWings = false; }
    if (!ailes && pl.model.userData.wings) pl.model.userData.wings.visible = false;
    if (pl.gliding && al() < dt * 12) souffle(p.x, p.y + 1, p.z, 1, .2);
    // un mur devant ? on pousse dedans et on monte
    var m = hyp(v.x, v.z); if (C.off > 0 || m < .35) { C.t = 0; return; }
    var nx = 0, nz = 0; if (abs(v.x) > abs(v.z)) nx = v.x > 0 ? 1 : -1; else nz = v.z > 0 ? 1 : -1;
    if (!(mur(p.x, p.z, p.y + .35, nx, nz) && mur(p.x, p.z, p.y + 1.35, nx, nz))) { C.t = 0; return; }
    C.t += dt; if (C.t < (pl.onGround ? .16 : .02)) return;
    C.on = true; C.nx = nx; C.nz = nz; C.t = 0; C.hisse = 0; pl.padFlight = null; if (nx) p.x = nx > 0 ? bas(p.x + .8) - .301 : bas(p.x - .8) + 1.301; else p.z = nz > 0 ? bas(p.z + .8) - .301 : bas(p.z - .8) + 1.301; if (pl.onGround) p.y += .05; O.son('place', { vol: .35, pitch: 1.3 }); souffle(p.x, p.y + .8, p.z, 3);
  }
  function tourne(pl) { var y = Math.atan2(-C.nx, -C.nz); pl.model.rotation.set(0, y, 0); pl.model.position.set(pl.pos.x - C.nx * .06, pl.pos.y, pl.pos.z - C.nz * .06); }

  // =====================================================================================
  //  2. LES MODÈLES
  // =====================================================================================
  function mLui() {
    var m = K.hero(G.textures, 2), b = G.boutique; m.rotation.order = 'YXZ'; try { b.habiller(m, { tenue: 'courant', armure: 'aucune', casque: true, teinte: 'blanc', coif: 'court' }, false); } catch (e) { console.error('courant', e); }
    if (m.userData.hand) m.userData.hand.visible = false; m.userData.height = 2.1; return m;
  }
  function mBouchon(t) {   // un Bouchonneux : un bouchon de liège fâché
    var g = new K.Group(), r = new K.Group(), L = K.Ln, B = 0xd8a86a, F = 0xb07e48; r.scale.setScalar(t || 1); g.add(r);
    L(r, [[.7, .9, .7, 0, .85, 0, B], [.78, .28, .78, 0, 1.36, 0, B], [.2, .12, .03, .1, .62, -.36, F], [.12, .1, .03, -.2, .5, -.36, F], [.16, .1, .03, -.1, 1.38, -.4, F], [.18, .2, .05, -.17, 1.02, -.36, 0xffffff], [.18, .2, .05, .17, 1.02, -.36, 0xffffff], [.08, .1, .04, -.15, 1, -.39, 0x1a1622], [.08, .1, .04, .15, 1, -.39, 0x1a1622], [.26, .07, .05, -.17, 1.17, -.37, 0x5a3a1e, 0, 0, -.35], [.26, .07, .05, .17, 1.17, -.37, 0x5a3a1e, 0, 0, .35], [.3, .07, .04, 0, .76, -.36, 0x5a1e1e]]);
    var j = [-.2, .2].map(function (x) { return L(r, [[.16, .4, .18, 0, -.2, 0, 0x5a3a1e], [.22, .12, .34, 0, -.38, -.06, 0x2a2230]], x, .44, 0); }); g.userData = { root: r, legL: j[0], legR: j[1], height: 1.5 * (t || 1) }; return g;
  }
  function mCheminee(c) {   // une bouche de vent en cuivre, avec son énorme bouchon
    var g = new K.Group(), cu = 0xd07a3a; K.Ln(g, [[2, 1.1, 2, 0, .55, 0, cu], [2.3, .25, 2.3, 0, 1.15, 0, 0xffc07a], [2.3, .2, 2.3, 0, .1, 0, 0x8a4e2a], [1.5, .05, 1.5, 0, 1.29, 0, 0x10201e]]);
    g.userData.b = K.Ln(g, [[1.5, 1.7, 1.5, 0, 1.9, 0, 0xd8a86a], [1.75, .5, 1.75, 0, 2.9, 0, 0xd8a86a], [.4, .2, .04, .3, 2, -.77, 0xb07e48], [.3, .2, .04, -.4, 1.6, -.77, 0xb07e48], [.3, .2, .04, 0, 2.9, -.89, 0xb07e48], [.2, .6, .2, 0, 3.4, 0, 0xff3a3a]]); g.userData.c = c; return g;
  }
  function mGrille() { var g = new K.Group(), b = [[2.4, .1, 2.4, 0, .06, 0, 0xd07a3a]]; for (var i = 0; i < 5; i++) b.push([2, .06, .2, 0, .13, -.8 + i * .4, 0x1a3a36]); K.Ln(g, b); return g; }
  function mAnneau() { var g = new K.Group(), b = []; for (var i = 0; i < 12; i++) { var a = i / 12 * PI * 2; b.push([.62, .2, .2, cos(a) * 1.15, sin(a) * 1.15, 0, i % 3 ? 0x5ff0d0 : 0xffb02e, 0, 0, a + PI / 2]); } var m = K.Ln(g, b); g.traverse(function (o) { if (o.isMesh) { o.material = new K.Basic({ vertexColors: true }); o.castShadow = false; } }); void m; return g; }
  // le Professeur Bouchon : blouse trop courte, moustache, perruque qui s'envole
  function mProf() { var m = OC.perso(K, { haut: 0xf4f4f4, bas: 0x5a3a6a, moustache: 0x5a2a1a, lunettes: 1, chauve: 1, taille: 1.1 }); m.userData.perruque = K.Ln(m.userData.head, [[.66, .22, .6, 0, .62, .02, 0xe8752a], [.2, .3, .3, -.34, .46, .05, 0xe8752a], [.2, .3, .3, .34, .46, .05, 0xe8752a]]); return m; }
  // sa machine : une bouteille géante sur pattes, « LE BOUCHE-TOUT »
  function mMachine() {
    var g = new K.Group(), v = 0x1f7a4a, v2 = 0x2f9a60, or = 0xd8a030, L = K.Ln, u = g.userData;
    L(g, [[4.6, 5.4, 4.6, 0, 5, 0, v], [3.6, 5.6, 5.2, 0, 5, 0, v], [5.2, 5.6, 3.6, 0, 5, 0, v], [3.6, .9, 3.6, 0, 8.1, 0, v2], [2.4, 1, 2.4, 0, 8.9, 0, v2], [1.8, 2.2, 1.8, 0, 10.2, 0, v], [2.2, .5, 2.2, 0, 11.3, 0, or], [5.3, 2.4, 3.2, 0, 5, 0, 0xfff0d0], [3.2, 2.4, 5.3, 0, 5, 0, 0xfff0d0], [1, .5, .06, -.9, 5.7, -2.68, 0x1a1622], [1, .5, .06, .9, 5.7, -2.68, 0x1a1622], [.4, .3, .08, -.9, 5.65, -2.7, 0xff3a3a], [.4, .3, .08, .9, 5.65, -2.7, 0xff3a3a], [2.2, .3, .06, 0, 4.5, -2.68, 0x1a1622], [.3, .2, .08, -.6, 4.5, -2.7, 0xffffff], [.3, .2, .08, 0, 4.5, -2.7, 0xffffff], [.3, .2, .08, .6, 4.5, -2.7, 0xffffff], [3.6, .2, 1.3, 0, 7.4, -3, or], [3.6, .1, .1, 0, 8.2, -3.6, or], [.1, .8, .1, -1.75, 7.8, -3.6, or], [.1, .8, .1, 1.75, 7.8, -3.6, or]]);
    u.j = [[-1.7, -1.5], [1.7, -1.5], [-1.7, 1.5], [1.7, 1.5]].map(function (q) { return L(g, [[.6, 2, .6, 0, -1, 0, 0x3a3a46], [1, .4, 1.2, 0, -2.05, -.1, or]], q[0], 2.35, q[1]); });
    u.bras = [-1, 1].map(function (s) { return L(g, [[1.3, .8, .8, s * .6, 0, 0, 0x3a3a46], [.9, .9, 2.6, s * 1.4, 0, -.9, or], [.6, .6, .2, s * 1.4, 0, -2.25, 0x1a1622]], s * 2.5, 5.4, 0); });
    u.b = L(g, [[1.5, 1.2, 1.5, 0, .5, 0, 0xd8a86a], [1.9, .6, 1.9, 0, 1.2, 0, 0xd8a86a], [2.3, .12, .5, 0, 1.56, 0, 0xffe04a], [.5, .12, 2.3, 0, 1.56, 0, 0xffe04a]], 0, 11.4, 0);
    u.prof = mProf(); u.prof.position.set(0, 7.5, -3); g.add(u.prof); u.prof.traverse(function (o) { o.castShadow = false; }); return g;
  }

  // =====================================================================================
  //  3. LES OUTILS D'UNE ÉTAPE : tout ce qu'elle crée est rangé quand elle finit
  // =====================================================================================
  function oter(o) { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse(function (m) { if (m.isSprite) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } else if (m.isMesh && m.geometry) m.geometry.dispose(); }); }
  function pose(m, x, y, z, yaw) { m.position.set(x, y, z); m.rotation.y = yaw || 0; O.racine.add(m); decor.push(m); return m; }
  function menage() { var L = G.enemies.list; for (var i = L.length - 1; i >= 0; i--) if (L[i].dead && L[i].mcCourant) L.splice(i, 1); }
  function ranger() { ennemis.forEach(function (e) { if (!e.dead) e.die(true); }); menage(); ennemis = []; decor.forEach(oter); decor = []; act = null; if (rayon) rayon.visible = false; course = null; }
  function finir(n) { if (S().n !== n) return; S().n = n + 1; moi = n + 1; O.sync(); O.sauver(); }
  function marque(c) { if (S().k[c]) return; S().k[c] = 1; O.sync(); O.sauver(); }
  function vise(q) { if (!rayon) { rayon = K.beam(0x5ff0d0, 34, .6); O.racine.add(rayon); } rayon.visible = !!q; if (q) { rayon.position.x = q.x; rayon.position.z = q.z; rayon.position.y += (q.y == null ? 22 : q.y) + 17 - rayon.position.y; } }
  function bandeau(t) {
    var el = O.info; if (!document.getElementById('ca-css')) { var st = document.createElement('style'); st.id = 'ca-css'; st.textContent = '#oc-info .ca-i{display:block;white-space:normal;text-align:center;width:max-content;max-width:min(36vw,460px);font-size:.85em;line-height:1.25;letter-spacing:.3px}'; document.head.appendChild(st); }
    if (!t) { if (texte) { texte = ''; O.bandeau(avantTexte || ''); avantTexte = null; } return; }
    if (t === texte && el && el.querySelector('.ca-i')) return; if (el && !el.querySelector('.ca-i')) avantTexte = el.classList.contains('cache') ? '' : el.innerHTML; texte = t; O.bandeau('<span class="ca-i">' + t + '</span>');
  }
  function bouchonneux(t, x, z, i) {
    var e = O.ennemi({ type: 'bouchon', home: 'courant', nom: 'Un Bouchonneux', hp: 42, w: .8, h: 1.5, aggro: 14, modele: mBouchon(.95), x: x, y: t.toit, z: z, mort: function (e) { souffle(e.pos.x, e.pos.y + .5, e.pos.z, 5); O.son('pop'); },
      update: function (e, dt, j) {
        dt = min(dt, .05); j = j || G.player; var dx = j.pos.x - e.pos.x, dz = j.pos.z - e.pos.z, d = hyp(dx, dz) || 1, la = d < 16 && abs(j.pos.y - e.pos.y) < 4, v = e.slow > 0 ? 1.2 : 2.9; e.cd -= dt; e.model.visible = d < 90;
        if (la && d > 1.1) { var x = e.pos.x + dx / d * v * dt, z = e.pos.z + dz / d * v * dt; e.pos.x = max(t.rx0 + 1.5, min(t.rx1 - .5, x)); e.pos.z = max(t.rz0 + 1.5, min(t.rz1 - .5, z)); }
        if (la && d < 1.5 && e.cd <= 0) { e.cd = 1.3; j.hurt(7, e.pos.clone()); O.son('pop', { pitch: .7 }); }
        e.yaw = Math.atan2(-dx, -dz); var u = e.model.userData, w = la ? sin(e.t * 13 + i) : 0; e.model.rotation.y = e.yaw; u.legL.rotation.x = w * .8; u.legR.rotation.x = -w * .8; u.root.position.y = la ? abs(w) * .16 : 0; u.root.rotation.z = la ? w * .12 : sin(e.t * 2 + i) * .05;
      } });
    e.mcCourant = 1; ennemis.push(e); return e;
  }

  // =====================================================================================
  //  4. LUI : ses apparitions sur les toits
  // =====================================================================================
  // un passage = une suite de gestes : ['la', tour, u, v, secondes] debout sur un bord ; ['saut', tour, u, v] d'un toit à l'autre ; ['mur', tour, face, u, y0, y1] le long d'une façade
  var PASSAGES = [
    [['la', 'corail', 1, 1, 9], ['saut', 'brique', 1, 1], ['la', 'brique', 1, 1, 7], ['saut', 'citron', .5, 1], ['la', 'citron', .5, 1, 6]],
    [['mur', 'zenith', 's', .3, 24, 47], ['la', 'zenith', .3, 1, 8], ['saut', 'menthe', .5, 1], ['la', 'menthe', .5, 1, 7]],
    [['la', 'gazette', 0, 1, 9], ['saut', 'nuage', 1, 1], ['la', 'nuage', 1, 1, 8]],
    [['mur', 'miroir', 'e', .5, 26, 67], ['la', 'miroir', 1, .5, 6], ['saut', 'corail', 1, 0], ['la', 'corail', 1, 0, 6]],
    [['la', 'horizon', 0, 1, 8], ['saut', 'zenith', 1, 0], ['la', 'zenith', 1, 0, 7], ['saut', 'menthe', 0, 0], ['la', 'menthe', 0, 0, 5]],
    [['mur', 'mangue', 's', .5, 24, 43], ['la', 'mangue', .5, 1, 8], ['saut', 'gazette', 1, .5], ['la', 'gazette', 1, .5, 7]],
    [['la', 'bleuet', 1, 1, 9], ['saut', 'nuage', 0, 1], ['la', 'nuage', 0, 1, 8]]];
  function coin(t, u, v) { return { x: t.rx0 + .5 + u * (t.rx1 - t.rx0), y: t.toit + (u === 0 || u === 1 || v === 0 || v === 1 ? 1 : 0), z: t.rz0 + .5 + v * (t.rz1 - t.rz0) }; }
  function creerLui() {
    var m = mLui(), n = lui = O.pnj({ id: 'ca-lui', nom: "Courant d'Air", ico: '🌬️', col: '#1d9c7e', pitch: .95, modele: m, x: TOIT.x, y: TOIT.y, z: TOIT.z, yaw: PI * .8, marque: function () { var s = S().n; return s === 2 || s === 6 ? '!' : s === 3 && act && !act.dit ? '?' : null; }, parler: parlerLui });
    n.mode = 'pnj'; n.attente = 12; cacher();
  }
  function retire() { var i = O.pnjs.indexOf(lui); if (i >= 0) O.pnjs.splice(i, 1); lui.mark.visible = false; }
  function cacher() { retire(); lui.mode = 'cache'; lui.m.visible = false; lui.m.userData.mcGrimpe = false; lui.p = null; }
  function installer(q, yaw) { if (lui.mode === 'pnj' && lui.x === q.x && lui.z === q.z && lui.y === q.y) return; if (O.pnjs.indexOf(lui) < 0) O.pnjs.push(lui); lui.mode = 'pnj'; lui.m.userData.mcGrimpe = false; lui.m.rotation.set(0, yaw, 0); lui.yaw0 = yaw; lui.visible = true; lui.va(q.x, q.y, q.z); }
  function passer(i) { retire(); lui.mode = 'passage'; lui.p = PASSAGES[i == null ? bas(al() * PASSAGES.length) : i]; lui.i = -1; lui.vu = 0; lui.photo = false; suivant(); lui.m.visible = true; var q = lui.m.position; lui.tour = lui.p[0][1]; feuilles(q.x, q.y + 1, q.z, 16); }
  function suivant() {
    var a = lui.p[++lui.i]; lui.t = 0; lui.m.userData.mcGrimpe = false; if (!a) { partir(); return; } var t = PAR[a[1]], m = lui.m, q; lui.tour = a[1]; lui.a = a;
    if (a[0] === 'la') { q = coin(t, a[2], a[3]); m.position.set(q.x, q.y, q.z); m.rotation.set(0, Math.atan2(-(q.x - t.cx), -(q.z - t.cz)), 0); }
    else if (a[0] === 'saut') { lui.d = m.position.clone(); q = coin(t, a[2], a[3]); lui.f = new K.V3(q.x, q.y, q.z); lui.du = max(1.1, lui.d.distanceTo(lui.f) / 13); m.rotation.set(0, Math.atan2(-(q.x - lui.d.x), -(q.z - lui.d.z)), 0); O.son('flap', { vol: min(.5, 14 / (1 + O.dist(q.x, q.z))), pitch: .7 }); }
    else { var n = { s: [0, 1], e: [1, 0], n: [0, -1], o: [-1, 0] }[a[2]]; lui.nn = n; m.position.set(n[0] ? (n[0] > 0 ? t.x1 + 1.3 : t.x - .3) : t.x + a[3] * t.w, a[4], n[1] ? (n[1] > 0 ? t.z1 + 1.3 : t.z - .3) : t.z + a[3] * t.d); m.rotation.set(0, Math.atan2(n[0], n[1]), 0); m.userData.mcGrimpe = true; }
  }
  function partir() { var q = lui.m.position; feuilles(q.x, q.y + 1, q.z, 30); souffle(q.x, q.y + 1, q.z, 6, 2); var h = S().n === 1 ? REG.PAUSE : REG.RARE; lui.attente = h[0] + al() * (h[1] - h[0]); cacher(); }
  function vieLui(dt, p) {
    if (lui.mode === 'pnj') { lui.visible = hyp(p.x - lui.x, p.z - lui.z) < 90 && p.y > lui.y - 45; return; }
    if (lui.mode === 'cache') { lui.attente -= dt; if (lui.attente <= 0) { if (p.y > 70 && S().n !== 1) { lui.attente = 20; return; } var best = null, tr = 0; while (tr++ < 6) { var i = bas(al() * PASSAGES.length), q = PAR[PASSAGES[i][0][1]], d = hyp(p.x - q.cx, p.z - q.cz); if (i !== lui.der && (best == null || d < best.d) && d > 14) best = { i: i, d: d }; } if (best) { lui.der = best.i; passer(best.i); } } return; }
    var a = lui.a, m = lui.m, k; lui.t += dt; if (!a) return;
    if (a[0] === 'la') { m.userData.head.rotation.y = sin(lui.t * .9) * .7; if (lui.t > a[4]) suivant(); }
    else if (a[0] === 'saut') { k = min(1, lui.t / lui.du); m.position.lerpVectors(lui.d, lui.f, k); m.position.y += sin(k * PI) * (4 + lui.du * 1.6); if (al() < dt * 14) souffle(m.position.x, m.position.y + .8, m.position.z, 1, .3); if (k >= 1) suivant(); }
    else { m.position.y = min(a[5], a[4] + lui.t * 4.6); if (m.position.y >= a[5]) suivant(); }
    if (!lui.p) return; var c = m.position, dd = hyp(p.x - c.x, p.z - c.z);
    if (al() < dt * 2.2) feuilles(c.x, c.y + 1.4, c.z, 2); if (dd < 60 && T > (lui.carillon || 0)) { lui.carillon = T + 6.5; O.son('pickup', { vol: max(.08, .4 - dd / 160), pitch: 1.9 }); }
    // trop près : il file (sauf pendant la photo, où il reste un peu)
    if (dd < 7 && abs(p.y - c.y) < 5) { O.toast('🍃 Pfiout ! Ce n\'était qu\'un courant d\'air...', '#9ff0d8', true); O.son('flap'); partir(); return; }
    // le voir vraiment : regarder vers lui, sans rien devant
    var cam = G.camera, v = lui.v || (lui.v = new K.V3()), w = lui.w || (lui.w = new K.V3()); v.set(c.x, c.y + 1, c.z).sub(cam.position); var l = v.length(); cam.getWorldDirection(w); var ang = Math.acos(max(-1, min(1, v.dot(w) / l))), vu = l < REG.PHOTO && ang < REG.VISEE && !W.raycast(cam.position, v.clone().multiplyScalar(1 / l), l - 1.6);
    lui.vu = vu ? lui.vu + dt : max(0, lui.vu - dt * .5);
    if (lui.vu > REG.DECLIC && !lui.photo) { lui.photo = true; cliche(); }
  }
  function cliche() {
    var n = S().n; if (n === 1) { var i = nk('v', 3); marque('v' + i); O.son('pickup', { pitch: .8 }); if (window.MCCine && MCCine.flash) try { MCCine.flash(0xffffff, .7, .35); } catch (e) { } O.toast('📸 CLIC ! ' + ['C\'est lui ! On dirait qu\'il a une girouette sur la tête !', 'Encore lui ! Il vient de sauter par-dessus la rue !', 'Troisième photo ! Cette fois, il t\'a fait coucou de la main !'][i], '#9ff0d8', true); if (act) act.t = 0; }
    else if (T > (lui.sou || 0)) { lui.sou = T + 60; if (n === 0) O.toast('👀 Tu as vu ? Il y a QUELQU\'UN sur ce toit ! Le kiosque à journaux sait peut-être qui c\'est...', '#9ff0d8', true); else if (n >= FIN) O.toast('🌬️ Courant d\'Air te salue de loin. ' + O.payer(20, 'ami des toits'), '#9ff0d8', true); }
  }

  // =====================================================================================
  //  5. LA MISSION, étape par étape
  // =====================================================================================
  var CH = [['miroir', .3, .75], ['citron', .3, .75], ['gazette', .28, .75], ['horizon', .7, .28]];   // les 4 cheminées à vent
  function lieuCh(i) { var q = CH[i], t = PAR[q[0]]; return { x: t.rx0 + .5 + q[1] * (t.rx1 - t.rx0), y: t.toit, z: t.rz0 + .5 + q[2] * (t.rz1 - t.rz0), t: t }; }
  var CT = PAR.corail, LECON = [[CT.x + 11.5, 27, CT.z1 + 1.35], [CT.x + 12.5, 33, CT.z1 + 1.35], [CT.x + 11, 39, CT.z1 + 1.35], [CT.x + 11.5, CT.toit + 1.5, CT.z1 - 3]];
  var GR = [[-179.2, -322.5], [-165.3, -331]];   // les grilles de vent de la rue, près de la machine
  var ZB = -326, HB = 34.4;   // la machine : sa place, la hauteur de son bouchon
  function plan(p, l, f) { return { p: p, l: l, f: f || 50 }; }
  function cine(d) { if (window.MCCine && MCCine.jouer) { if (MCCine.jouer(d) !== undefined) return; return; } d.fin(true); }
  var DITS = ["Chut ! Ne crie pas. Ici, on m'appelle Courant d'Air. Avant, je graissais la girouette de cette tour. Un soir de tempête, le vent m'a dit : « Toi, tu n'as pas le vertige. Viens ! »",
    "Depuis, je rends les ballons aux enfants et les chapeaux aux grands-pères. Mais le vent devient faible... Quelqu'un BOUCHE mes cheminées ! Prends mon écharpe, je vais t'apprendre."];
  var ETAPES = [
    { dit: 1 },
    // 1. les 3 photos
    { txt: function () { return '📸 Photographie le héros des toits : <b>' + nk('v', 3) + ' / 3</b>. Lève les yeux, il passe de toit en toit !' + (act && act.t > REG.AIDE && lui.mode === 'passage' ? ' Il est vers la tour <b>' + PAR[lui.tour].nom + '</b>' : ''); },
      but: function () { return act && act.t > REG.AIDE && lui.mode === 'passage' ? { x: PAR[lui.tour].cx, z: PAR[lui.tour].cz, y: PAR[lui.tour].toit } : null; }, duo: ['regarde les toits du nord', 'regarde les toits du sud'],
      debut: function (a) { a.t = 0; lui.attente = min(lui.attente || 0, 6); }, pas: function (a, dt) { a.t += dt; if (nk('v', 3) >= 3) { finir(1); O.toast('📻 Lili : « Il t\'a laissé un mot : RENDEZ-VOUS EN HAUT DE LA TOUR DU VENT ! »', '#ffe9a8', true); } } },
    // 2. la rencontre
    { txt: function () { return '🌬️ Monte tout en haut de la <b>Tour du Vent</b> : il y a un ascenseur doré'; }, but: function () { return G.player.pos.y > 80 ? lui : { x: V.porte.x, z: V.porte.z, y: 22 }; }, debut: function () { installer(TOIT, PI * .8); }, pas: function () { installer(TOIT, PI * .8); } },
    // 3. la leçon
    { txt: function () { var n = nk('a', 4); return n ? '🟢 Attrape les anneaux de vent : <b>' + n + ' / 4</b>. Espace (ou Saut) pour sauter du mur, garde appuyé pour planer' : '🧗 Saute de la tour et plane jusqu\'à la tour <b>CORAIL</b>. Puis avance contre le mur : <b>tu grimpes !</b>'; },
      but: function () { for (var i = 0; i < 4; i++) if (!S().k['a' + i]) return { x: LECON[i][0], y: LECON[i][1] - 6, z: LECON[i][2] + .5 }; return null; },
      debut: function (a) { installer(TOIT, PI * .8); a.g = LECON.map(function (q) { return pose(mAnneau(), q[0], q[1], q[2], 0); }); },
      pas: function (a, dt) { a.g.forEach(function (g, i) { var ok = !!S().k['a' + i]; g.visible = !ok; if (ok) return; g.rotation.z += dt; var p = G.player.pos; if (hyp(p.x - LECON[i][0], p.y + .9 - LECON[i][1], p.z - LECON[i][2]) < 2) { marque('a' + i); feuilles(p.x, p.y + 1, p.z, 24); O.son('pickup', { pitch: 1 + i * .15 }); } }); if (nk('a', 4) >= 4) { finir(3); O.bravo({ title: 'TU GRIMPES COMME LE VENT !', text: '🌬️ Courant d\'Air est fier de toi', sub: 'Maintenant, débouche ses 4 cheminées', color: '#7fe8d0' }, REG.PIECES[0], 'quete'); } } },
    // 4. les 4 bouchons
    { txt: function () { return '🍾 Enlève les bouchons géants : <b>' + nk('c', 4) + ' / 4</b>. Grimpe sur les toits' + (act && act.pres ? '. Bats d\'abord les <b>Bouchonneux</b> !' : ', suis le rayon vert'); },
      but: function () { var b = null, d = 1e9, p = G.player.pos; for (var i = 0; i < 4; i++) { if (S().k['c' + i]) continue; var q = lieuCh(i), e = hyp(p.x - q.x, p.z - q.z); if (e < d) { d = e; b = q; } } return b; }, duo: ['commence par MIROIR et CITRON', 'commence par LA GAZETTE et HORIZON'],
      debut: function (a) { a.e = []; for (var i = 0; i < 4; i++) { a.e[i] = []; if (S().k['c' + i]) continue; var q = lieuCh(i); for (var j = 0; j < 3; j++) a.e[i].push(bouchonneux(q.t, q.x + [2.4, -2.2, .6][j] * (i === 3 ? -1 : 1), q.z - 2.2 - (j === 2 ? 1.4 : 0) * (i === 3 ? -1 : 1), i * 3 + j)); } },
      pas: function (a) {
        a.pres = false; for (var i = 0; i < 4; i++) { var reste = a.e[i].filter(function (e) { return !e.dead; }), q = lieuCh(i); if (S().k['c' + i]) { if (reste.length) { reste.forEach(function (e) { e.die(true); }); G.later(0, menage); a.e[i] = []; } continue; }
          if (O.pres(q.x, q.y, q.z, 3.4, 3)) { if (reste.length) a.pres = true; else if (O.pressE('tirer le bouchon géant 🍾')) { marque('c' + i); O.son('explode', { vol: .5, pitch: 1.5 }); feuilles(q.x, q.y + 3, q.z, 50); souffle(q.x, q.y + 2, q.z, 12, 6); G.effects.addShake(.3); O.toast('💨 PLOP ! ' + ['Le vent revient !', 'Ça souffle dans tes cheveux !', 'Une vieille dame retrouve son chapeau !', 'La dernière ! Le vent chante !'][nk('c', 4) - 1] + ' Monte sur la cheminée : elle te lance dans le ciel', '#9ff0d8', true); } } }
        if (nk('c', 4) >= 4) { finir(4); O.payer(REG.PIECES[1], 'quete'); }
      } },
    // 5. le Professeur Bouchon et sa machine
    { txt: function () { return '🤖 <b>LE BOUCHE-TOUT</b> : ' + nk('b', 3) + ' / 3. ' + (act && act.sonne > 0 ? 'Il est sonné !' : 'Grimpe sur une tour, saute et <b>atterris sur son bouchon</b> ! (les grilles de la rue te lancent en l\'air)'); },
      but: function () { return act && act.e ? { x: act.e.pos.x, y: 26, z: act.e.pos.z } : null; }, duo: ['attire la machine dans la rue', 'saute sur son bouchon'],
      debut: function (a) {
        a.sonne = 0; a.cy = 0; a.n = nk('b', 3); GR.forEach(function (q) { pose(mGrille(), q[0], 22, q[1]); }); var m = mMachine();
        a.e = O.ennemi({ type: 'bouchetout', home: 'courant', nom: 'LE BOUCHE-TOUT', hp: 1e6, w: 4.6, h: 11, aggro: 0, modele: m, x: -172, y: 22, z: ZB, touche: function (e, n) { e.hp = e.hpMax; if (a.sonne <= 0) a.coups = (a.coups || 0) + n; if (a.coups > 220) { a.coups = 0; a.sonne = 4; O.toast('💫 Il est sonné ! C\'est le moment de sauter sur sa tête', '#ffe9a8', true); } }, update: function (e, dt, j) { machine(a, e, min(dt, .05), j || G.player); } });
        a.e.mcCourant = 1; ennemis.push(a.e);
        cine({ id: 'ca-machine', une: true, monde: 1, ancre: [-172, 30, ZB], plans: [
          { de: plan([-172, 25, ZB - 21], [-172, 29, ZB], 58), a: plan([-176, 30, ZB - 17], [-172, 31, ZB], 52), duree: 3.2, texte: 'Encore du vent ? Ma perruque s\'est envolée SEPT fois cette semaine ! Ça suffit !', qui: 'Professeur Bouchon', debut: function () { G.effects.addShake(.4); } },
          { de: plan([-166, 40, ZB - 13], [-172, 34, ZB], 50), duree: 2.6, titre: { titre: 'LE BOUCHE-TOUT', texte: 'La machine qui bouche le vent', couleur: '#ffd34d' }, texte: 'Je vais mettre un bouchon sur TOUT. Même sur les volcans !', qui: 'Professeur Bouchon' },
          { de: plan([-166, 40, ZB - 13], [-172, 34, ZB], 50), duree: .8, versJeu: .8 }], fin: function () { } });
      },
      pas: function (a, dt) {
        var p = G.player, e = a.e, n = nk('b', 3), q = e.pos, h = hyp(p.pos.x - q.x, p.pos.z - q.z);
        if (n > a.n) { a.n = n; a.sonne = 4.5; O.eclat(q.x, HB + 1, q.z, [0xffffff, 0x7ff0e0, 0xd8a86a, 0xffb02e], 90); souffle(q.x, HB, q.z, 16, 9); G.effects.addShake(.6); O.son('explode', { vol: .7, pitch: 1.3 }); e.model.userData.b.visible = false; if (n < 3) O.toast(['💨 PLOP ! « Mes calculs ! Ma perruque ! » Encore 2 !', '💨 PLOP ! « Arrête ça tout de suite ! » Encore 1 !'][n - 1], '#9ff0d8', true); }
        if (a.sonne <= 0) e.model.userData.b.visible = true;
        if (n >= 3) { O.eclat(q.x, 30, q.z, [0x1f7a4a, 0xffc23b, 0xffffff, 0x7ff0e0], 140); O.son('explode'); finir(5); O.toast('🎉 La machine est toute vide ! Courant d\'Air t\'attend en haut de la Tour du Vent', '#9ff0d8', true); O.payer(REG.PIECES[2], 'quete'); return; }
        if (h < 2.3 && p.pos.y > HB - 2.2 && p.pos.y < HB + 1.6 && p.vel.y < 3 && e.model.userData.b.visible && T > (a.rep || 0)) { a.rep = T + 1; marque('b' + n); p.pos.y = HB + 1; p.vel.y = 21; C.off = .5; if (window.MCCine && MCCine.ralenti) try { MCCine.ralenti(.35, .6); } catch (er) { } }
      } },
    // 6. tu deviens Courant d'Air
    { txt: function () { return '🌬️ Retrouve <b>Courant d\'Air</b> en haut de la Tour du Vent. Tu peux grimper, maintenant !'; }, but: function () { return G.player.pos.y > 80 ? lui : { x: V.cx, z: V.cz, y: 22 }; }, debut: function () { installer(TOIT, PI * .8); }, pas: function () { installer(TOIT, PI * .8); } }
  ];
  function parlerLui(n) {
    var s = S().n;
    if (s === 2) { cine({ id: 'ca-rencontre', une: true, monde: 1, plans: [
      { de: plan([TOIT.x - 5, TOIT.y + 2.2, TOIT.z + 5], [TOIT.x, TOIT.y + 1.2, TOIT.z], 46), a: plan([TOIT.x - 3.4, TOIT.y + 1.7, TOIT.z + 4.6], [TOIT.x, TOIT.y + 1.2, TOIT.z], 44), duree: 4, titre: { titre: "COURANT D'AIR", texte: 'Le gardien des toits', couleur: '#7fe8d0', place: 'haut' }, texte: DITS[0], qui: "Courant d'Air" },
      { de: plan([TOIT.x + 4.4, TOIT.y + 2, TOIT.z + 4.6], [TOIT.x, TOIT.y + 1.2, TOIT.z], 46), duree: 4, texte: DITS[1], qui: "Courant d'Air" },
      { de: plan([TOIT.x + 4.4, TOIT.y + 2, TOIT.z + 4.6], [TOIT.x, TOIT.y + 1.2, TOIT.z], 46), duree: .7, versJeu: .7 }], fin: function () { if (S().n === 2) { finir(2); O.toast('🧣 Tu as l\'écharpe du vent ! Avance contre un mur pour grimper, saute pour planer', '#9ff0d8', true); O.son('gate'); } } }); return; }
    if (s === 3) { if (act) act.dit = 1; n.dire('Avance contre un mur, et le vent te pousse vers le haut. Saute pour te lancer, et garde le saut appuyé pour planer. N\'aie pas peur : ici, on ne tombe pas, on atterrit !', 9); return; }
    if (s === 6) { finale(); return; }
    if (s >= FIN) { if (course) { n.dire('Alors, tu dors ? La course est partie ! Suis les anneaux !'); return; } n.dire(['Prêt pour la Course des Toits ? 9 anneaux. Le vent compte les secondes... PARTEZ !', 'Encore ? J\'adore ! Tu as vu ? Un pigeon a parié sur toi. PARTEZ !'][S().rec ? 1 : 0], 5); partirCourse(); return; }
    n.dire('Le vent compte sur toi !');
  }
  function donner() { var b = G.boutique; if (!b || !b.s || b.possede('tenue', 'courant')) return; b.s.a['tenue:courant'] = 1; b.mettre(b.s.look, 'tenue', 'courant'); b.sigJoueur = null; }
  function finale() {
    var x = TOIT.x, y = TOIT.y, z = TOIT.z; cine({ id: 'ca-finale', une: false, monde: 1, plans: [
      { de: plan([x - 4.5, y + 2, z + 4.8], [x, y + 1.2, z], 46), duree: 3.6, texte: 'Tu as sauvé le vent. Moi, je vieillis : hier, j\'ai éternué et un immeuble a eu peur. Cette ville a besoin de DEUX gardiens.', qui: "Courant d'Air" },
      { de: plan([x + 7, y + 1, z + 9], [x, y + 2, z], 50), a: plan([x - 8, y + 5, z + 9], [x, y + 2, z], 54), duree: 3, texte: 'Le vent t\'a choisi, toi aussi !', qui: "Courant d'Air", debut: function () { donner(); var p = G.player.pos; feuilles(p.x, p.y + 1, p.z, 90); O.son('victory'); if (window.MCCine && MCCine.FX && MCCine.FX.onde) try { MCCine.FX.onde([p.x, p.y + .2, p.z], { couleur: 0x7ff0e0 }); } catch (e) { } }, pose: window.MCCine && MCCine.POSES && MCCine.POSES.victoire },
      { de: plan([x - 8, y + 5, z + 9], [x, y + 2, z], 54), duree: .8, versJeu: .8 }],
      fin: function () { donner(); if (S().n !== 6) return; finir(6); O.bravo({ title: "TU ES COURANT D'AIR !", text: '🌬️ La tenue est à toi : avec elle, tu grimpes et tu planes PARTOUT', sub: 'Elle est dans ta garde-robe (' + (G.touch ? 'bouton 🪙' : 'touche T') + ')', color: '#7fe8d0' }, REG.PIECES[3], 'quete'); O.medaille('ca-heros', 'Gardien des toits', '🌬️', "Devenir Courant d'Air"); } });
  }
  // ---------- la machine ----------
  function machine(a, e, dt, j) {
    var p = j.pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = hyp(dx, dz) || 1, u = e.model.userData, w = 0; OC.animer(u.prof, e.t, false, a.sonne <= 0); u.prof.visible = d < 60; u.prof.userData.perruque.position.y = a.sonne > 0 ? .5 + abs(sin(e.t * 6)) * .8 : abs(sin(e.t * 1.3)) * .06; if (d > 75) return;
    if (a.sonne > 0) { a.sonne -= dt; e.model.rotation.z = sin(e.t * 7) * .07; u.bras.forEach(function (b) { b.rotation.x = .5; }); if (al() < dt * 6) O.eclat(e.pos.x, HB, e.pos.z, [0xffe04a, 0xffffff], 2); return; }
    e.model.rotation.z = 0; a.cy += dt; var c = Math.atan2(-dx, -dz) - e.yaw; e.yaw += Math.atan2(sin(c), cos(c)) * min(1, dt * 1.3); e.model.rotation.y = e.yaw;
    if (d > 7 && p.y < 30) { var vz = Math.sign(dz) * 1.5 * dt; if (abs(dz) > 2) { e.pos.z = max(ZB - 10, min(ZB + 12, e.pos.z + vz)); w = 1; } } var s = w ? sin(e.t * 6) * .35 : 0; u.j[0].rotation.x = u.j[3].rotation.x = s; u.j[1].rotation.x = u.j[2].rotation.x = -s;
    var ph = a.cy % (a.n > 1 ? 4.2 : 5.4); u.bras.forEach(function (b, i) { b.rotation.x = Math.atan2(p.y + 1 - 27.4, d); b.position.z = ph > 3 && ph < 3.3 ? .5 : 0; void i; });
    if (ph > 3 && !a.tir) { a.tir = 1; for (var i = -1; i <= 1; i += a.n ? 1 : 2) { var an = Math.atan2(dx, dz) + i * .13; O.tir({ x: e.pos.x + sin(an) * 3.2, y: 27.4, z: e.pos.z + cos(an) * 3.2, dx: sin(an) * d, dy: p.y + 1 - 27.4 + d * .06, dz: cos(an) * d, vitesse: 17, dmg: 8, ennemi: true, taille: .55, couleur: 0xd8a86a, gravite: 2, vie: 4 }); } O.son('pop', { pitch: .6 }); } if (ph < 1) a.tir = 0;
    if (d < 3.4 && p.y < 32 && e.t > (a.cd || 0)) { a.cd = e.t + 1.4; j.hurt(9, e.pos.clone()); }
  }
  // ---------- les souffles : cheminées débouchées et grilles de la rue ----------
  function souffles(dt, p) {
    var pl = G.player, n = S().n, i; if (pl.vehicle) return;
    for (i = 0; i < 4; i++) { var q = lieuCh(i), o = chem[i], ok = !!S().k['c' + i] || n > 4; o.userData.b.visible = !ok && n >= 2; if (!ok) continue; var d = hyp(p.x - q.x, p.z - q.z); if (d < 40 && al() < dt * 9) souffle(q.x, q.y + 1.4, q.z, 1, 7); if (d < 1.5 && p.y > q.y - .5 && p.y < q.y + 2.4) lancer(pl, REG.GEYSER); }
    // on ne traverse pas la cheminée
    for (i = 0; i < 4; i++) { q = lieuCh(i); var dx = p.x - q.x, dz = p.z - q.z; if (n < 5 && !S().k['c' + i] && abs(dx) < 1.35 && abs(dz) < 1.35 && p.y < q.y + 3 && p.y > q.y - 1) { if (abs(dx) > abs(dz)) p.x = q.x + (dx < 0 ? -1.35 : 1.35); else p.z = q.z + (dz < 0 ? -1.35 : 1.35); } }
    if (n === 5) GR.forEach(function (q) { var d = hyp(p.x - q[0], p.z - q[1]); if (al() < dt * 9) souffle(q[0], 22.3, q[1], 1, 8); if (d < 1.4 && p.y < 23.2) lancer(pl, REG.RAFALE); });
  }
  function lancer(pl, v) { if (pl.vel.y > v * .6) return; lacher(); C.off = .5; pl.vel.y = v; O.son('flap', { pitch: .6 }); feuilles(pl.pos.x, pl.pos.y + .5, pl.pos.z, 14); }

  // ---------- LA COURSE DES TOITS ----------
  var ANN = [['miroir', .9, .9], ['corail', .6, .6], ['brique', .6, .6], ['citron', .6, .5], ['nuage', .5, .5], ['gazette', .5, .5], ['mangue', .5, .5], ['horizon', .5, .5], ['zenith', .5, .5]];
  function partirCourse() { course = { t: 0, i: 0, g: ANN.map(function (q) { var t = PAR[q[0]]; return pose(mAnneau(), t.rx0 + q[1] * (t.rx1 - t.rx0) + .5, t.toit + 2, t.rz0 + q[2] * (t.rz1 - t.rz0) + .5); }) }; act = { course: 1 }; O.son('alarm', { vol: .3 }); }
  function finCourse() { course.g.forEach(function (g) { oter(g); decor.splice(decor.indexOf(g), 1); }); course = null; }
  function courir(dt, p) {
    var c = course, g = c.g[c.i], q = g.position; c.t += dt; c.g.forEach(function (h, i) { h.visible = i >= c.i && i < c.i + 3; h.scale.setScalar(i === c.i ? 1.35 : .7); h.rotation.y = i === c.i ? Math.atan2(p.x - q.x, p.z - q.z) : 0; h.rotation.z += dt; });
    if (hyp(p.x - q.x, p.y + .9 - q.y, p.z - q.z) < 2.9) { c.i++; O.son('pickup', { pitch: 1 + c.i * .07 }); feuilles(q.x, q.y, q.z, 20); if (c.i >= ANN.length) { var s = Math.round(c.t * 10) / 10, r = Math.round(10000 - c.t * 10), neuf = r > S().rec, pre = !S().rec; if (neuf) S().rec = r; finCourse(); O.bravo({ title: neuf ? 'NOUVEAU RECORD !' : 'COURSE TERMINÉE !', text: '🏁 Les 9 anneaux en ' + String(s).replace('.', ',') + ' secondes', sub: neuf ? '' : 'Ton record : ' + String((10000 - S().rec) / 10).replace('.', ',') + ' s', color: '#7fe8d0' }, pre ? REG.COURSE[0] : neuf ? 60 : REG.COURSE[1], 'quete'); if (s < 75) O.medaille('ca-course', 'Plus vite que le vent', '🏁', 'La Course des Toits en moins de 75 secondes'); return; } }
    if (c.t > 240 || hyp(p.x - HT.CX, p.z - HT.CZ) > 110) { finCourse(); O.toast('🏁 La course est finie. Retourne voir Courant d\'Air pour recommencer', '#ffe9a8'); }
  }

  // =====================================================================================
  //  6. LE MODULE
  // =====================================================================================
  var LILI = ['Il a rendu son ballon à Joséphine ! Et mon crayon à moi. Je ne savais même pas que je l\'avais perdu.', 'À la une demain : LE VENT A UN VISAGE. Et une très belle écharpe.'];
  function parlerLili(n) {
    var s = S().n; if (s === 0) { n.dire('Psst ! Je suis Lili Scoop, de la Gazette. Il y a un HÉROS sur nos toits ! Personne ne me croit : on me dit « mais non, Lili, ce n\'est qu\'un courant d\'air ». Prends mon appareil photo et fais 3 photos de lui !', 10); O.son('gate'); finir(0); return; }
    if (s === 1) n.dire('Regarde les bords des toits, et les façades. Quand des feuilles vertes tombent du ciel, il n\'est pas loin. Ne t\'approche pas trop : il est timide !', 8);
    else if (s === 2) n.dire('Un rendez-vous en haut de la Tour du Vent ? Vas-y ! Moi, je garde le kiosque. Et j\'ai le vertige sur un tabouret.'); else if (s < FIN) n.dire('Alors ? Alors ? ALORS ? Je note tout ! Enfin non, j\'ai promis le secret.'); else n.dire(porte() ? 'C\'est TOI, là, avec la girouette ? Je n\'ai rien vu. Ce n\'était qu\'un courant d\'air. *clin d\'œil*' : LILI[bas(al() * 2)]);
  }
  M.init = function (o) {
    O = o; K = O.K; G = O.game; W = O.W; G.grimpe = C; var pl = G.player, u = pl.update;
    pl.update = function (dt, i) { var v = 0; try { if (dt > 0) { v = 1; grimpe(u, pl, dt, i); } else u.call(pl, dt, i); } catch (e) { if (!M.panne) { M.panne = e; console.error('grimpe', e); } lacher(); if (!v) u.call(pl, dt, i); } };
    lili = O.pnj({ id: 'ca-lili', nom: 'Lili Scoop', ico: '📰', col: '#b0402a', pitch: 1.3, look: { haut: 0xffc23b, bas: 0x3a3a5a, cheveux: 0xc8521c, couettes: 1, lunettes: 1, foulard: 0x2fb89a }, x: KIOSQUE.x, y: 22, z: KIOSQUE.z, yaw: -PI / 2, marque: function () { return S().n === 0 ? '!' : null; }, parler: parlerLili });
    chem = CH.map(function (c, i) { var q = lieuCh(i), m = mCheminee(i); m.position.set(q.x, q.y, q.z); m.traverse(function (x) { x.castShadow = false; }); O.racine.add(m); return m; });
  };
  function entrer(n) {
    var avant = cur; ranger(); cur = n; var e = ETAPES[n]; if (n !== 2 && n !== 3 && n !== 6) { if (lui.mode === 'pnj') { cacher(); lui.attente = n === 1 ? 5 : 30; } }
    act = {}; if (e && e.debut) e.debut(act); if (n >= FIN) donner();
    if (avant >= 0 && moi !== n && n > avant) O.toast('👫 Un ami a fait avancer la mission !', '#c8ff9a');
  }
  M.update = function (dt) {
    T += dt; M.tic = (M.tic || 0) + 1; var p = G.player.pos, d = hyp(p.x - HT.CX, p.z - HT.CZ), n = S().n, loin = d > 190;
    if (n >= FIN && M.tic % 60 === 7) donner();
    if (C.pret && !C.dit && porte()) { C.dit = 1; O.toast('🌬️ Avance contre un mur pour grimper. Saute, et garde le saut appuyé pour planer', '#9ff0d8', true); }
    if (loin) { if (cur !== -1) { ranger(); cur = -1; bandeau(''); if (lui) cacher(); chem.forEach(function (c) { c.visible = false; }); lili.visible = false; } return; }
    if (!lui) { if (O.I.mode !== 'playing' || !G.boutique || !G.boutique.pret) return; creerLui(); }
    if (n !== cur) { entrer(n); chem.forEach(function (c) { c.visible = true; }); if (S().n !== cur) return; }
    lili.visible = d < 120 && O.dist(KIOSQUE.x, KIOSQUE.z) < 60; if (M.tic % 10 === 0) chem.forEach(function (c) { c.visible = O.dist(c.position.x, c.position.z) < 95; });
    if (O.I.mode !== 'playing') return; dt = min(dt, .1);
    // une fois la mission finie, il attend en haut de sa tour quand on y monte, et passe sur les toits le reste du temps
    if (n >= FIN) { if (course || p.y > 78 && d < 60 && hyp(p.x - V.cx, p.z - V.cz) < 12) installer(TOIT, PI * .8); else if (lui.mode === 'pnj') { cacher(); lui.attente = 40; } }
    vieLui(dt, p); souffles(dt, p); if (course) courir(dt, p);
    var e = ETAPES[n]; if (e && act && e.pas) { e.pas(act, dt); if (S().n !== n) return; }
    var q = course ? course.g[course.i].position : n === 0 ? null : e && e.but ? e.but() : null; vise(q && hyp(p.x - q.x, p.z - q.z) > 4 ? q : null);
    if (M.tic % 6 === 0) bandeau(d > 120 ? '' : course ? '🏁 Anneau <b>' + (course.i + 1) + ' / 9</b> · ' + Math.floor(course.t) + ' s' : e && e.txt ? e.txt() : '');
  };
  M.sync = function () { };
  M.outils = { ETAPES: ETAPES, C: C, REG: REG, LECON: LECON, GR: GR, lieuCh: lieuCh, passer: function (i) { passer(i); }, donner: donner, pouvoir: pouvoir, porte: porte, TOIT: TOIT, get lui() { return lui; }, get act() { return act; }, get course() { return course; }, mMachine: mMachine };
  // la carte du jeu (si elle est là) : le quartier, la quête et la course ; jamais la position du héros
  (window.MCCarteAjouts = window.MCCarteAjouts || []).push(function (A) {
    A.lieu({ id: 'hautes-tours', ico: '🏙️', nom: 'Les Hautes-Tours', x: -172, z: -338, y: 22, genre: 'ville', etage: 'bas', r: 60, si: function () { return true; } });
    A.quete({ id: 'heros-toits', ico: '🌬️', nom: 'Le mystère des toits', gain: 'une tenue et le pouvoir de grimper', etat: function () { return S().n >= 7 ? 3 : S().n > 0 ? 2 : 1; },
      quoi: function () { return String(S().n === 1 ? 'Photographie le héros des toits. Lève les yeux dans les Hautes-Tours : il passe rarement !' : S().n < 1 ? 'Va voir Lili Scoop à son kiosque, dans les Hautes-Tours : elle a vu quelqu\'un sur les toits !' : S().n < 7 ? ETAPES[S().n].txt() : 'Tu es le gardien des toits').replace(/<[^>]+>/g, ''); },
      ou: function () { var b = S().n < 1 ? { x: -179.3, y: 22, z: -351.6 } : S().n !== 1 && S().n < 7 && ETAPES[S().n].but && ETAPES[S().n].but(); return b ? { x: b.x, y: b.y, z: b.z } : { x: -172, y: 22, z: -338 }; },
      combien: function () { return min(S().n, 7) + ' / 7'; } });
  });
  OC.courant = M; OC.module(M);
})();
