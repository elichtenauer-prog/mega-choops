/* MEGA CHOOPS - Grand Océan : LA GRANDE FOSSE, LE BATHY-CHOOP ET LE TITANIC (décembre 2026)
   - un puits sombre dans la mer (lieu « fosse ») avec la plateforme du Commandant Hublot,
   - le Bathy-Choop : un mini sous-marin jaune (lampe, sonar, ballast) qui seul peut descendre,
   - la Grande Fosse : tout noir, 4000 m, et le Titanic en vrais blocs, cassé en deux, où l'on entre,
   - la mission « L'Étoile des Profondeurs » (4e Trésor des Anciens).
   Ce fichier ne touche qu'à lui-même : il se branche sur MCOcean (jouer/ocean.js). */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, rond = Math.round, PI = Math.PI;
  function borne(a, b, c) { return a < b ? b : a > c ? c : a; }
  function lisse(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    VITESSE: 9.5,        // vitesse du Bathy-Choop (blocs par seconde)
    VERTICAL: 8,         // vitesse du ballast (monter, descendre)
    VIRAGE: 1.7,         // vitesse pour tourner (touches Q/D ou joystick)
    VUE_LAMPE: 62,       // distance où l'on voit, au fond, lampe allumée
    VUE_NOIR: 20,        // et lampe éteinte
    VUE_PIED: 38,        // et à pied (petite lampe frontale)
    LAMPE: 46,           // force du projecteur
    AMBIANCE: { hi: 2.4, sunI: 1.5, hs: 0x8fc0f8, hg: 0x35507a, sun: 0xb8d8ff, fog: 0x030c18 },   // la lueur autour du sous-marin quand la lampe est allumée (au fond)
    PIECES: { permis: 100, trouve: 60, objet: 40, coffre: 400, retour: 150 },
    ARRIVEE: { x: -2655, y: 112, z: 104 }, SORTIE: 150   // où l'on arrive en haut de la Fosse
  };
  var F = OC.REG.FOSSE, MER = OC.MER;
  var L = OC.lieu({ id: 'fosse', fond: 2, plat: 13 });          // le puits : un trou étroit et profond
  var PX = L.x, PZ = L.z;                                       // centre du puits
  var PLAT = { x0: PX - 8, x1: PX + 8, z0: PZ - 28, z1: PZ - 17, y: 22 };   // la plateforme (dessus à y = 23)
  var QUAI = { x: PX + 12.6, z: PZ - 22.5, yaw: PI };          // où le Bathy-Choop est amarré
  var HUBLOT = { x: PX - 3.5, y: 23, z: PZ - 21.5 };
  var RETOUR = { x: PX + 2, z: PZ - 22, de: 'fosse' };
  var AB = OC.abysses, TI = OC.titanic, pb = TI.pb, ps = TI.ps, BX = TI.BX, TZ = TI.TZ;   // le navire : (u, h, w) -> bloc du monde
  var OBJETS = [
    { id: 'cloche', nom: 'la cloche du navire', ico: '🔔', ou: 'sur le pont avant, près de la pointe' },
    { id: 'longuevue', nom: 'la longue-vue du capitaine', ico: '🔭', ou: 'sur la passerelle du capitaine, tout en haut du navire' },
    { id: 'violon', nom: "le violon de l'orchestre", ico: '🎻', ou: 'dans la grande salle à manger, sur l\'estrade, en bas du grand escalier' },
    { id: 'poupee', nom: "la poupée d'une petite passagère", ico: '🪆', ou: 'dans une cabine de luxe, au troisième étage du grand escalier' },
    { id: 'cle', nom: 'la clé de la chambre forte', ico: '🗝️', ou: 'entre les machines géantes, dans la poupe (en Bathy-Choop, par la cassure)' }
  ];

  // =====================================================================================
  //  1. CHANTIER : le puits et la plateforme du Commandant Hublot
  // =====================================================================================
  OC.chantier(function (C) {
    var t0 = Date.now(), v = C.v, rnd = C.hasard(4242), x, y, z, d, i;
    C.poser(PX - 34, PZ - 34, PX + 34, PZ + 34);
    // le fond du puits : un disque noir, un anneau de rochers sombres, des cristaux qui luisent
    for (x = PX - 20; x <= PX + 20; x++) for (z = PZ - 20; z <= PZ + 20; z++) {
      d = hyp(x - PX, z - PZ); if (d > 19.5) continue; var h = C.dessus(x, z, 21);
      if (d < 11) { C.set(x, h - 1, z, C.h2(x, z) < .5 ? (v.VOID || v.OBSIDIAN) : v.OBSIDIAN); if (C.get(x, h, z) >= 100) C.set(x, h, z, 0); }
      else if (d < 18.5) {
        var k = C.h2(x * 3, z * 5), n = d < 15.5 ? (k < .55 ? 1 + bas(k * 9) : 0) : (k < .22 ? 1 + bas(k * 9) : 0);
        if (C.get(x, h, z) >= 100) C.set(x, h, z, 0);
        for (i = 0; i < n && h + i < 17; i++) C.set(x, h + i, z, i === n - 1 && k < .06 ? v.CRYSTAL : v.OBSIDIAN);
        C.set(x, h - 1, z, v.OBSIDIAN);
      }
    }
    for (i = 0; i < 8; i++) { var a = i / 8 * PI * 2 + .3; x = rond(PX + cos(a) * 10); z = rond(PZ + sin(a) * 10); y = C.dessus(x, z, 21); C.set(x, y, z, v.CRYSTAL); if (i % 2) C.set(x, y + 1, z, v.CRYSTAL); }
    // la plateforme : pilotis, plancher, cabane, lampadaire, escalier vers l'eau
    var P = PLAT;
    for (x = P.x0; x <= P.x1; x++) for (z = P.z0; z <= P.z1; z++) C.set(x, P.y, z, (x === P.x0 || x === P.x1 || z === P.z0 || z === P.z1) ? v.WOOD : v.PLANKS);
    [[P.x0, P.z0], [P.x1, P.z0], [P.x0, P.z1], [P.x1, P.z1], [PX, P.z0], [PX, P.z1]].forEach(function (q) { for (y = C.dessus(q[0], q[1], 21); y < P.y; y++) C.set(q[0], y, q[1], v.WOOD); });
    C.boite(P.x0, 23, P.z0, P.x0 + 5, 25, P.z0 + 4, v.PLANKS); C.boite(P.x0 + 1, 23, P.z0 + 1, P.x0 + 4, 25, P.z0 + 4, 0);                 // la cabane (ouverte au sud)
    C.boite(P.x0 - 1, 26, P.z0 - 1, P.x0 + 6, 26, P.z0 + 5, v.ROOF); C.boite(P.x0 + 1, 27, P.z0 + 1, P.x0 + 4, 27, P.z0 + 3, v.ROOF);
    C.set(P.x0 + 2, 25, P.z0 + 1, v.LAMP); C.set(P.x0, 24, P.z0 + 2, v.WINDOW); C.set(P.x0 + 3, 24, P.z0, v.WINDOW);
    C.set(P.x0 + 1, 23, P.z0 + 1, v.PLANKS); C.set(P.x0 + 4, 23, P.z0 + 1, v.GOLDBRICK);                                              // une caisse, un coffre à outils
    for (y = 23; y <= 26; y++) C.set(P.x1, y, P.z1, v.WOOD); C.set(P.x1, 27, P.z1, v.GOLDLAMP);                                       // le lampadaire
    for (y = 23; y <= 25; y++) C.set(P.x1, y, P.z0, v.WOOD); C.set(P.x1, 26, P.z0, v.LAMP);
    for (z = P.z0 + 2; z <= P.z1 - 2; z += 3) C.set(P.x1, 23, z, v.WOOD);                                                               // bittes d'amarrage côté sous-marin
    for (x = P.x0 + 7; x <= P.x1 - 2; x += 2) C.set(x, 23, P.z0, v.WOOD);                                                               // rambarde au nord
    for (i = 1; i <= 3; i++) C.boite(PX - 2, P.y - i, P.z1 + i, PX + 1, P.y - i, P.z1 + i, v.PLANKS);                                   // l'escalier qui descend dans l'eau
    for (i = 1; i <= 2; i++) C.boite(P.x1 + i, P.y - 1 - (i > 1), P.z0 + 3, P.x1 + i, P.y - 1 - (i > 1), P.z0 + 4, v.PLANKS);           // une marche vers le sous-marin
    // les 4 anneaux du permis : au-dessus du fond, sous la surface
    var R = [[PX + 23, PZ - 13], [PX + 27, PZ + 3], [PX + 17, PZ + 18], [PX - 2, PZ + 24]].map(function (q) { return { x: q[0] + .5, y: borne(C.dessus(q[0], q[1], 21) + 5, 12, 17), z: q[1] + .5 }; });
    C.poi.fosse = { anneaux: R, ms1: Date.now() - t0 };
  }, 60);

  // 2. Le Titanic lui-même (navire, décor, missions à pied) est dans ocean-titanic.js.

  // =====================================================================================
  //  3. LE BATHY-CHOOP : un mini sous-marin jaune, véhicule du jeu
  // =====================================================================================
  function modeleBathy(K) {
    var g = new K.Group(), J = 0xf5c518, J2 = 0xd9a521, G1 = 0x4a5260, G2 = 0x2a2f3a, BL = 0xf4f4f4, OR = 0xff7a1a;
    var corps = K.Ln(g, [
      [1.7, 1.5, 3.0, 0, .95, .1, J], [1.5, 1.3, .5, 0, .95, -1.6, J], [1.3, 1.1, .7, 0, .95, 1.9, J], [.8, .7, .5, 0, .95, 2.4, J2],
      [1.74, .2, 3.04, 0, .55, .1, BL], [1.74, .12, 3.04, 0, 1.45, .1, J2],
      [.9, .45, 1.1, 0, 1.9, .2, J], [.6, .12, .6, 0, 2.18, .2, G2], [.1, .5, .1, .25, 2.4, .5, G1],
      [.14, .14, 2.8, -.7, .07, .1, G1], [.14, .14, 2.8, .7, .07, .1, G1], [.1, .3, .1, -.7, .22, -.9, G1], [.1, .3, .1, .7, .22, -.9, G1], [.1, .3, .1, -.7, .22, 1.1, G1], [.1, .3, .1, .7, .22, 1.1, G1],
      [.5, .5, 1.0, -1.1, .95, 1.0, OR], [.5, .5, 1.0, 1.1, .95, 1.0, OR], [.56, .56, .2, -1.1, .95, .5, G2], [.56, .56, .2, 1.1, .95, .5, G2], [.3, .12, .5, -.9, .95, 1.0, G1], [.3, .12, .5, .9, .95, 1.0, G1],
      [.08, 1.3, .6, 0, .95, 2.4, OR], [1.5, .08, .6, 0, .95, 2.4, OR],
      [.34, .34, .4, -.6, 1.78, -1.2, G1], [.34, .34, .4, .6, 1.78, -1.2, G1],
      [.1, .1, .9, .62, .32, -1.9, G1], [.1, .1, .9, -.62, .32, -1.9, G1], [.24, .1, .2, .62, .32, -2.4, G2], [.24, .1, .2, -.62, .32, -2.4, G2],
      [.5, .5, .06, 0, .95, -1.86, G2]
    ], 0, 0, 0, new K.Lambert({ vertexColors: true, emissive: 0x6a5208, emissiveIntensity: 1 }));
    var bulle = new K.Mesh(new K.Sphere(.78, 14, 10), new K.Phong({ color: 0x9fe8ff, transparent: true, opacity: .42, shininess: 90, depthWrite: false })); bulle.position.set(0, 1.08, -1.3); bulle.scale.set(1, .92, 1.05); g.add(bulle);
    var pilote = K.Ln(g, [[.42, .4, .4, 0, 0, 0, 0xf2c79a], [.46, .14, .44, 0, .22, 0, 0x3a7ac8], [.1, .1, .04, -.1, .03, -.21, 0x14101c], [.1, .1, .04, .1, .03, -.21, 0x14101c]], 0, 1.1, -1.15); pilote.visible = false;
    var helice = new K.Group(); K.Ln(helice, [[.12, 1.1, .06, 0, 0, 0, G2], [1.1, .12, .06, 0, 0, 0, G2], [.22, .22, .2, 0, 0, 0, J2]]); helice.position.set(0, .95, 2.72); g.add(helice);
    var lum = new K.Basic({ color: 0xfff6c8 }), feu = new K.Basic({ color: 0xff3a3a });
    var ph = new K.Group(); [-.6, .6].forEach(function (x) { var m = new K.Mesh(new K.Box(.26, .26, .06), lum); m.position.set(x, 1.78, -1.42); ph.add(m); }); g.add(ph);
    var balise = new K.Mesh(new K.Box(.16, .16, .16), feu); balise.position.set(.25, 2.72, .5); g.add(balise);
    // le cône de lumière (deux cônes transparents, la pointe sur les phares)
    var cone = new K.Group(); cone.position.set(0, 1.78, -1.5); g.add(cone);
    [[3.4, 26, .022], [1.7, 26, .035]].forEach(function (q) { var ge = new K.Cone(q[0], q[1], 18, 1, true); ge.translate(0, -q[1] / 2, 0); var m = new K.Mesh(ge, new K.Basic({ color: 0xfff2c0, transparent: true, opacity: q[2], depthWrite: false, side: 2, blending: 2, fog: false })); m.rotation.x = PI / 2; m.renderOrder = 3; cone.add(m); });
    g.userData = { corps: corps, bulle: bulle, pilote: pilote, helice: helice, phares: ph, lum: lum, balise: balise, feu: feu, cone: cone };
    return g;
  }
  var PTS = [[0, .3, -1.9], [0, .3, 2.2], [.9, .3, -.7], [-.9, .3, -.7], [.9, .3, 1.1], [-.9, .3, 1.1], [0, 2.1, .2], [0, 1.6, -1.3], [0, .02, -.7], [0, .02, 1], [.9, 1.4, .2], [-.9, 1.4, .2], [0, 1.2, -2.05]];
  function Bathy(O) {
    var K = O.K; this.O = O; this.game = O.game; this.kind = 'bathy'; this.name = 'le Bathy-Choop'; this.marin = true; this.etanche = true;
    this.enterR = 5; this.exitOff = 2; this.radius = 1.7; this.heavy = true; this.armorMul = .5;
    this.spawn = { x: QUAI.x, y: MER - 1.05, z: QUAI.z, yaw: QUAI.yaw };
    this.pos = new K.V3(QUAI.x, MER - 1.05, QUAI.z); this.yaw = QUAI.yaw; this.vel = new K.V3(); this.yawRate = 0; this.aimPitch = -.06; this.tilt = 0; this.roll = 0; this.bob = 0; this.lampe = false; this.pous = 0; this.bal = 0;
    this.model = modeleBathy(K); this.model.rotation.order = 'YXZ'; O.game.scene.add(this.model); this.camPos = new K.V3(); this.camDir = new K.V3(0, 0, -1);
    this._a = new K.V3(); this._b = new K.V3(); this._c = new K.V3(); this._d = new K.V3();
    K.sieges[this.kind] = { hide: true }; K.boutons[this.kind] = ['Lampe', 'Monter', 'Descendre', 'Sonar'];
    this.place();
  }
  var BP = Bathy.prototype;
  Object.defineProperty(BP, 'speed', { get: function () { return hyp(this.vel.x, this.vel.z); } });
  Object.defineProperty(BP, 'fosse', { get: function () { return this.pos.x < -1000; } });
  BP.place = function () { this.model.position.copy(this.pos); this.model.rotation.set(this.tilt, this.yaw, this.roll, 'YXZ'); };
  BP.reset = function () { var s = this.spawn; this.pos.set(s.x, s.y, s.z); this.yaw = s.yaw; this.vel.set(0, 0, 0); this.yawRate = 0; this.tilt = this.roll = 0; this._snap = true; this.place(); };
  BP.fwd = function (o) { return (o || new this.O.K.V3()).set(-sin(this.yaw), 0, -cos(this.yaw)); };
  BP.aimDir = function (o) { o = o || new this.O.K.V3(); return this.camDir.lengthSq() > .5 ? o.copy(this.camDir) : this.fwd(o); };
  BP.hits = function (x, y, z) {
    var W = this.game.world, c = cos(this.yaw), s = sin(this.yaw);
    if (this.fosse && AB.act && !OC.eau(x, y + 1, z) && y < 190) { this.sec = this.O.I.time; return true; }   // une salle au sec : on y va à pied
    for (var i = 0; i < PTS.length; i++) { var q = PTS[i]; if (W.solid(x + c * q[0] + s * q[2], y + q[1], z - s * q[0] + c * q[2])) return true; }
    return false;
  };
  BP.choc = function (v) { var I = this.O.I; if (I.time < (this.chocT || 0) || abs(v) < 2) return; this.chocT = I.time + .6; if (this.game.player.vehicle === this) { this.game.effects.addShake(.12); this.game.audio.play('hit', { vol: .5, pitch: .6 }); } };
  BP.update = function (dt, inp, conduit) {
    var g = this.game, O = this.O, K = O.K, I = O.I, p = this.pos, V = this.vel, fosse = this.fosse, av = 0, tr = 0, up = 0, ud = this.model.userData;
    if (conduit && I.mode === 'playing' && !O.enFondu) {
      av = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') ? 1 : 0); tr = (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0) - (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0);
      if (inp.stick && (inp.stick.x || inp.stick.y)) { av = -inp.stick.y; tr = -inp.stick.x; }
      up = (inp.down('Space') ? 1 : 0) - (inp.down('ShiftLeft') || inp.down('ShiftRight') || inp.down('KeyC') ? 1 : 0);
      var M = K.reglages.sensitivity * (inp.locked ? 1 : 1.2), y0 = this.yaw; this.yaw -= inp.mouse.dx * M * .6; if (this.hits(p.x, p.y, p.z)) this.yaw = y0;
      this.aimPitch = borne(this.aimPitch - inp.mouse.dy * M, -1.15, .95);
      if (inp.hit('KeyF') || inp.mouse.leftPressed) { this.lampe = !this.lampe; K.toast(this.lampe ? '💡 Lampe allumée' : 'Lampe éteinte', '#fff2b0'); O.son('pickup', { vol: .3, pitch: this.lampe ? 1.6 : 1.1 }); }
      if (inp.mouse.rightPressed) this.ping = true;
    }
    // tourner (avec de l'inertie)
    this.yawRate += (tr * REG.VIRAGE - this.yawRate) * min(1, dt * 3.2); var y1 = this.yaw; this.yaw += this.yawRate * dt; if (this.yawRate && this.hits(p.x, p.y, p.z)) { this.yaw = y1; this.yawRate *= -.2; }
    // pousser où l'on regarde, le ballast pour monter et descendre : l'eau freine doucement
    var cp = cos(this.aimPitch), fx = -sin(this.yaw) * cp, fy = sin(this.aimPitch), fz = -cos(this.yaw) * cp, vm = REG.VITESSE * (av < 0 ? .45 : 1);
    var surf = MER - 1.05, enSurface = !fosse && p.y > surf - .25;
    if (enSurface && fy > 0) { fy = 0; }
    var tx = fx * av * vm, ty = fy * av * vm + up * REG.VERTICAL, tz = fz * av * vm, k = min(1, dt * (av ? 1.5 : .75));
    if (!conduit) ty = fosse ? 0 : 1.4;                       // vide : il remonte flotter (en mer) ou reste sur place (dans la Fosse)
    else if (!av && !up && !fosse && p.y > surf - 2.5) ty = .8;
    V.x += (tx - V.x) * k; V.z += (tz - V.z) * k; V.y += (ty - V.y) * min(1, dt * (up || av ? 2.1 : 1.1));
    this.pous += (abs(av) - this.pous) * min(1, dt * 3); this.bal += (up - this.bal) * min(1, dt * 4);
    var ax = ['x', 'y', 'z'], i, d;
    var mouille = !fosse && OC.eau(p.x, p.y + .5, p.z);
    for (i = 0; i < 3; i++) { d = V[ax[i]] * dt; if (!d) continue; p[ax[i]] += d; if (this.hits(p.x, p.y, p.z) || (mouille && !OC.eau(p.x, min(p.y + .5, MER - .3), p.z))) { p[ax[i]] -= d; this.choc(V[ax[i]]); V[ax[i]] *= -.22; } }
    if (conduit && this.sec === I.time && I.time > (this.secT || 0)) { this.secT = I.time + 7; O.toast('💨 Derrière, il y a de l\'air : le Bathy-Choop reste dehors. Sors (E) et entre à pied', '#bff8ff', true); }
    if (conduit) for (i = 0; i < 6 && this.hits(p.x, p.y, p.z); i++) p.y += .5;
    if (!fosse) { if (p.y > surf) { p.y = surf; if (V.y > 0) V.y = 0; } } else if (p.y > F.haut - 1) { p.y = F.haut - 1; if (V.y > 0) V.y = 0; }
    if (p.y < 1.2) { p.y = 1.2; V.y = 0; }
    // l'allure : il pique du nez quand il plonge, penche dans les virages, se balance en surface
    this.bob += dt; var haut = enSurface ? 1 : .35;
    this.tilt += (borne(V.y * .055, -.5, .5) - this.tilt) * min(1, dt * 2.5); this.roll += (-this.yawRate * .16 - this.roll) * min(1, dt * 3);
    this.model.position.set(p.x, p.y + sin(this.bob * 1.5) * .06 * haut, p.z); this.model.rotation.set(this.tilt + sin(this.bob * 1.1) * .015 * haut, this.yaw, this.roll + sin(this.bob * 1.3) * .03 * haut, 'YXZ');
    ud.helice.rotation.z += dt * (1.5 + this.pous * 22) * (conduit ? 1 : .2);
    ud.pilote.visible = conduit; ud.cone.visible = this.lampe; ud.cone.rotation.x = borne(this.aimPitch - this.tilt, -.9, .9); ud.lum.color.setHex(this.lampe ? 0xfff6c8 : 0x54503c);
    ud.feu.color.setHex(bas(this.bob * 1.2) % 2 ? 0xff3a3a : 0x401010);
    // les bulles : l'hélice, le ballast
    var fxp = g.effects.puff, vis = this.model.visible && O.dist(p.x, p.z) < 60;
    if (fxp && vis) {
      var bx = sin(this.yaw), bz = cos(this.yaw);
      if (this.pous > .25 && Math.random() < dt * 16 * this.pous) fxp.call(g.effects, this._a.set(p.x + bx * 2.9 + (Math.random() - .5) * .4, p.y + .95, p.z + bz * 2.9 + (Math.random() - .5) * .4), { n: 1, color: 0xdff6ff, size: .14, grow: .25, life: 1.3, rise: 1.5, spread: .3, alpha: .65 });
      if (abs(this.bal) > .3 && Math.random() < dt * 14) fxp.call(g.effects, this._a.set(p.x + (Math.random() - .5) * 1.4, p.y + (this.bal > 0 ? .1 : 2.1), p.z + (Math.random() - .5) * 2), { n: 1, color: 0xdff6ff, size: .12, grow: .2, life: 1.5, rise: 2.4, spread: .2, alpha: .6 });
      if (!av && !up && conduit && Math.random() < dt * .8) fxp.call(g.effects, this._a.set(p.x, p.y + 2.3, p.z), { n: 1, color: 0xdff6ff, size: .1, grow: .15, life: 1.6, rise: 1.6, spread: .1, alpha: .5 });
      if (enSurface && this.speed > 2 && Math.random() < dt * 12) fxp.call(g.effects, this._a.set(p.x + bx * 2 + (Math.random() - .5), MER + .05, p.z + bz * 2 + (Math.random() - .5)), { n: 1, color: 0xffffff, size: .3, grow: .8, life: .8, rise: .1, spread: .4, alpha: .55 });
    }
    // le moteur du jeu lisse les mouvements entre deux images avec ces 4 valeurs
    var m = this.model; if (!this._p0) { this._p0 = m.position.clone(); this._p1 = m.position.clone(); this._q0 = m.quaternion.clone(); this._q1 = m.quaternion.clone(); }
    this._p0.copy(this._p1); this._q0.copy(this._q1); this._p1.copy(m.position); this._q1.copy(m.quaternion);
    if (this._snap || this._p0.distanceToSquared(this._p1) > 36) { this._p0.copy(this._p1); this._q0.copy(this._q1); this._snap = false; }
  };
  BP.camera = function (cam, dt) {
    var W = this.game.world, pch = this.aimPitch, n = this.model.position, a = this.yaw;
    var dir = this._a.set(-sin(a) * cos(pch), sin(pch), -cos(a) * cos(pch)), cible = this._b.set(n.x, n.y + 2.7, n.z);
    var pos = this._c.copy(cible).addScaledVector(dir, -7.5); pos.y += .9 - pch * 2.2;
    var l = this._d.copy(pos).sub(cible), D = l.length(); l.normalize();
    var hit = W.raycast(cible, l, D), f = hit ? max(.6, hit.t - .4) : D;
    this._camD = this._camD == null ? f : this._camD + (f - this._camD) * min(1, dt * (f < this._camD ? 20 : 2.5));
    pos.copy(cible).addScaledVector(l, this._camD);
    if (!this._camInit) { cam.position.copy(pos); this._camInit = true; }
    cam.position.lerp(pos, min(1, dt * (f < this._camD - .4 ? 20 : 7)));
    var ud = this.model.userData, pres = this._camD < 2.6; ud.corps.visible = !pres; ud.bulle.visible = !pres; ud.helice.visible = !pres; ud.pilote.visible = !pres; ud.phares.visible = !pres; ud.balise.visible = !pres;
    cam.up.set(0, 1, 0); cam.fov += (72 + this.speed * .4 - cam.fov) * min(1, dt * 3); cam.updateProjectionMatrix();
    var vise = this._d.copy(cible).addScaledVector(dir, 24); cam.lookAt(vise); this.camPos.copy(cam.position); this.camDir.copy(vise).sub(cam.position).normalize();
  };
  BP.onExit = function () { var ud = this.model.userData; ud.corps.visible = ud.bulle.visible = ud.helice.visible = ud.phares.visible = ud.balise.visible = true; this._camInit = false; };

  // =====================================================================================
  //  4. LE MODULE : la mission, le sonar, la lampe, la vie de la Fosse
  // =====================================================================================
  var charge = true;   // une partie vient d'être chargée : vérifier où sont le joueur et le sous-marin
  var M = OC.module({
    id: 'fosse',
    etat: function () { charge = true; return { etape: 0, permis: 0, obj: {}, porte: 0, coffre: 0, vu: {} }; },

    init: function (O) {
      var K = O.K, g = O.game, m = this, poi = OC.poi.fosse || {}, s; this.O = O; this.poi = poi; this.t = 0;
      var sub = this.sub = new Bathy(O); g.vehicles.list.push(sub);
      // le Bathy-Choop est fermé à clé tant qu'on n'a pas parlé au Commandant
      var en0 = g.vehicles.enter.bind(g.vehicles); g.vehicles.enter = function (vh) { if (vh === sub && m.s.etape < 1) { K.toast('🔒 Le Bathy-Choop est fermé à clé. Parle d\'abord au Commandant Hublot, sur la plateforme !', '#ffd0a0'); return false; } var r = en0(vh); if (r && vh === sub) m.monte(O); return r; };
      // la lampe : un seul vrai projecteur
      this.cHs = new K.Couleur(); this.cHg = new K.Couleur(); this.cSun = new K.Couleur(); this.cFog = new K.Couleur();
      var spot = this.spot = new K.Spot(0xfff2c8, 0, 80, .78, .65, .9); spot.visible = false; g.scene.add(spot); g.scene.add(spot.target);
      // ---- la plateforme : le Commandant Hublot, le panneau, la bouée ----
      this.hublot = O.pnj({
        id: 'hublot', nom: 'Commandant Hublot', ico: '🤿', col: '#b5651d', pitch: .7, x: HUBLOT.x, y: HUBLOT.y, z: HUBLOT.z, yaw: PI,
        look: { peau: 0xb9c4cc, haut: 0xc9772e, bas: 0x7a4a22, chaussures: 0x3a3a44, chapeau: 'plongee', couleurChapeau: 0xd9a521, moustache: 0xffffff, ceinture: 0x3a3a44, taille: 1.08 },
        marque: function () { var e = m.s.etape; return e === 0 || e === 5 ? '!' : e < 6 ? '?' : null; },
        parler: function (n) { m.parler(n, O); }
      });
      var pan = K.label('⚓ Base du Bathy-Choop', '#ffd34d', 1.5); pan.position.set(PX, 29.5, PZ - 22); O.racine.add(pan); this.pan = pan;
      var bouee = this.bouee = new K.Group(); K.Ln(bouee, [[1.3, .8, 1.3, 0, .1, 0, 0xd23b3b], [1.1, .3, 1.1, 0, .65, 0, 0xf4f4f4], [.9, .3, .9, 0, .95, 0, 0xd23b3b], [.16, 1.7, .16, 0, 1.9, 0, 0x4a5260], [.7, .5, .08, 0, 2.3, 0, 0xffd34d]]);
      this.boueeFeu = new K.Mesh(new K.Box(.36, .3, .36), new K.Basic({ color: 0xffe066 })); this.boueeFeu.position.y = 2.95; bouee.add(this.boueeFeu);
      var bl = K.label('⚠️ GRANDE FOSSE', '#ff8a6a', 1.2); bl.position.y = 4.2; bouee.add(bl); bouee.position.set(PX + 9, MER, PZ + 8); O.racine.add(bouee);
      this.lueur = K.beam(0x7fe0ff, 17, 5.5); this.lueur.position.set(PX, 2 + 8.5, PZ); this.lueur.material.opacity = .13; O.racine.add(this.lueur);
      // ---- les 4 anneaux du permis ----
      this.anneaux = (poi.anneaux || []).map(function (a, i, T) {
        var r = new K.Mesh(new K.Tore(3.1, .3, 8, 26), new K.Basic({ color: 0xffd34d })), nx = T[(i + 1) % T.length], pv = i ? T[i - 1] : { x: QUAI.x, z: QUAI.z + 6 };
        r.position.set(a.x, a.y, a.z); r.rotation.y = Math.atan2(a.x - pv.x, a.z - pv.z); void nx; O.racine.add(r); return r;
      });
      // ---- les 5 objets à retrouver, le coffre de la chambre forte ----
      var LUM = this.LUM = new K.Basic({ vertexColors: true });
      var formes = {
        cloche: [[.5, .5, .5, 0, .3, 0, 0xffd34d], [.66, .2, .66, 0, .1, 0, 0xe8b020], [.3, .2, .3, 0, .62, 0, 0xffd34d], [.1, .16, .1, 0, .78, 0, 0xb5651d], [.12, .12, .12, 0, -.04, 0, 0x8a5c32]],
        longuevue: [[.2, .2, .5, 0, .4, .3, 0xb5651d], [.16, .16, .5, 0, .4, -.15, 0xffd34d], [.12, .12, .4, 0, .4, -.55, 0xb5651d], [.22, .22, .06, 0, .4, .56, 0xffd34d], [.1, .1, .04, 0, .4, -.76, 0x9fe8ff]],
        violon: [[.4, .1, .5, 0, .3, .2, 0xb5651d], [.3, .1, .3, 0, .3, -.15, 0xb5651d], [.08, .08, .6, 0, .34, -.5, 0x5a3a1e], [.14, .1, .12, 0, .34, -.82, 0x5a3a1e], [.04, .04, .9, .25, .4, -.1, 0xf4f0e0]],
        poupee: [[.3, .3, .26, 0, .72, 0, 0xf7d2b0], [.34, .12, .3, 0, .88, 0, 0x8a5c32], [.36, .4, .24, 0, .38, 0, 0xff7ab8], [.5, .14, .3, 0, .16, 0, 0xff7ab8], [.1, .1, .04, -.08, .74, -.14, 0x14101c], [.1, .1, .04, .08, .74, -.14, 0x14101c], [.1, .3, .1, -.25, .42, 0, 0xf7d2b0], [.1, .3, .1, .25, .42, 0, 0xf7d2b0]],
        cle: [[.14, .7, .08, 0, .45, 0, 0xffd34d], [.34, .3, .08, 0, .9, 0, 0xffd34d], [.14, .12, .1, 0, .9, 0, 0x14101c], [.2, .1, .08, .14, .2, 0, 0xffd34d], [.2, .1, .08, .14, .4, 0, 0xffd34d]]
      };
      var ou = { cloche: pb(234, 30, 0), longuevue: pb(201, 32, -8), violon: pb(200, 13, 0), poupee: pb(178, 22, 9), cle: ps(48, 2, 0) };
      this.ou = ou; this.objets = {};
      OBJETS.forEach(function (d) {
        var mo = new K.Group(); K.Ln(mo, formes[d.id], 0, 0, 0, LUM); mo.scale.setScalar(1.5);
        var halo = new K.Mesh(new K.Sphere(1.1, 10, 8), new K.Basic({ color: 0xffe08a, transparent: true, opacity: .16, depthWrite: false, blending: 2 })); halo.position.y = .5; mo.add(halo);
        var q = ou[d.id];
        m.objets[d.id] = O.objet({ modele: mo, x: q.x + .5, y: q.y, z: q.z + .5, rayon: 3.2, haut: 3.6, couleur: 0xffe08a, hauteurFaisceau: 4, flotte: .5,
          visible: function () { return m.s.etape >= 3 && !m.s.obj[d.id]; },
          pris: function () { m.trouve(d, O); } });
      });
      var cf = pb(225, 2, 0);
      this.coffre = O.coffre({ x: cf.x + .5, y: cf.y, z: cf.z + .5, yaw: PI / 2, texte: 'ouvrir le coffre de la chambre forte 🧰',
        ouvert: function () { return !!m.s.coffre; }, ouvrir: function () { m.tresor(O); } });
      this.porteP = pb(220, 3, 0);
      // ---- la guirlande du Commandant : des lanternes qui descendent vers le Titanic ----
      var A = REG.ARRIVEE, fin = { x: BX + 80, y: 58, z: TZ + 26 }, bo = [], i, n = 26;
      for (i = 0; i < n; i++) { var f = i / (n - 1), e = f * f * (3 - 2 * f); bo.push([.5, .5, .5, A.x + (fin.x - A.x) * e, A.y - 8 + (fin.y - A.y + 8) * f, A.z - 6 + (fin.z - A.z + 6) * e, i % 2 ? 0xffe08a : 0x7fe0ff], [.06, 1.2, .06, A.x + (fin.x - A.x) * e, A.y - 8 + (fin.y - A.y + 8) * f + .8, A.z - 6 + (fin.z - A.z + 6) * e, 0x5a6a7a]); }
      this.guirlande = new K.Group(); K.Ln(this.guirlande, bo, 0, 0, 0, LUM); O.racine.add(this.guirlande);
      // ---- la vie de la Fosse ----
      this.vie(O);
      // ---- le sonar (en bas à gauche de l'écran) ----
      if (typeof document !== 'undefined') {
        var st = document.createElement('style');
        st.textContent = '#fo-sonar{position:fixed;left:14px;top:64px;z-index:6;pointer-events:none;display:none;text-align:center;font:800 12px var(--text,system-ui);color:#bfffe0;text-shadow:0 1px 2px #000;width:104px}#fo-sonar .c{position:relative;width:84px;height:84px;margin:0 auto 3px;border:3px solid #5fe0a8;border-radius:50%;background:radial-gradient(circle,rgba(20,90,70,.75) 0,rgba(4,30,30,.85) 70%);box-shadow:0 0 10px rgba(95,224,168,.5);overflow:hidden}#fo-sonar .c:before{content:"";position:absolute;inset:18px;border:1px solid rgba(95,224,168,.45);border-radius:50%}#fo-sonar .o{position:absolute;inset:0;border-radius:50%;border:2px solid #bfffe0;opacity:0;transform:scale(.1)}#fo-sonar.bip .o{animation:fo-bip .9s ease-out}@keyframes fo-bip{0%{opacity:.9;transform:scale(.1)}100%{opacity:0;transform:scale(1)}}#fo-sonar i{position:absolute;left:50%;top:50%;width:0;height:0;margin:-34px 0 0 -9px;border-left:9px solid transparent;border-right:9px solid transparent;border-bottom:22px solid #ffe066;transform-origin:9px 34px;filter:drop-shadow(0 0 3px #ffe066)}#fo-sonar b{display:block;font-size:12px;line-height:1.15}#fo-sonar span{font-size:12px;opacity:.9}@media(max-height:480px){#fo-sonar{top:44px;left:8px;width:80px}#fo-sonar .c{width:58px;height:58px}#fo-sonar i{margin:-25px 0 0 -7px;border-left-width:7px;border-right-width:7px;border-bottom-width:16px;transform-origin:7px 25px}#fo-sonar b,#fo-sonar span{font-size:10px}}';
        document.head.appendChild(st);
        var el = this.sonarEl = document.createElement('div'); el.id = 'fo-sonar'; el.innerHTML = '<div class="c"><div class="o"></div><i></i></div><b></b><span></span>'; document.body.appendChild(el);
        this.sonarI = el.querySelector('i'); this.sonarB = el.querySelector('b'); this.sonarS = el.querySelector('span');
      }
      if (K.on) K.on('world:change', function () { m.cacher(O); });
      this.sonarT = 0; this.zone = false;
    },

    // ---------- petits outils ----------
    cacher: function (O) { if (this.sonarEl) this.sonarEl.style.display = 'none'; this.ronron(O, 0, 0); if (this.zone) { this.zone = false; O.bandeau(''); } if (this.spot) this.spot.intensity = 0; },
    // le bip du sonar et le ronron du moteur électrique (sons fabriqués ici)
    bip: function (O, freq, vol) { try { var a = O.game.audio, c = a && a.ctx; if (!c || !a.sfxBus) return; var o = c.createOscillator(), ga = c.createGain(), t = c.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * .9, t + .6); ga.gain.setValueAtTime(.0001, t); ga.gain.exponentialRampToValueAtTime(vol, t + .02); ga.gain.exponentialRampToValueAtTime(.0001, t + .8); o.connect(ga); ga.connect(a.sfxBus); o.start(t); o.stop(t + .85); } catch (e) { } },
    ronron: function (O, niveau, pous) {
      try {
        var a = O.game.audio, c = a && a.ctx; if (!c || !a.sfxBus) return; var r = this.moteur;
        if (!r) { if (!niveau) return; r = this.moteur = { o1: c.createOscillator(), o2: c.createOscillator(), g: c.createGain(), f: c.createBiquadFilter() }; r.o1.type = 'sawtooth'; r.o2.type = 'triangle'; r.f.type = 'lowpass'; r.f.frequency.value = 220; r.g.gain.value = 0; r.o1.connect(r.f); r.o2.connect(r.f); r.f.connect(r.g); r.g.connect(a.sfxBus); r.o1.start(); r.o2.start(); }
        var t = c.currentTime; r.g.gain.setTargetAtTime(niveau, t, .15); r.o1.frequency.setTargetAtTime(42 + pous * 34, t, .2); r.o2.frequency.setTargetAtTime(84 + pous * 70, t, .2); r.f.frequency.setTargetAtTime(180 + pous * 260, t, .2);
      } catch (e) { }
    },
    monte: function (O) {
      var s = this.s; if (!s.vu.bathy) { s.vu.bathy = 1; O.popup({ title: 'LE BATHY-CHOOP', text: '🟡 Il avance là où tu regardes. Espace = monter · Maj = descendre', sub: 'F ou clic = la lampe · clic droit = le sonar · E = sortir', color: '#ffd34d' }); }
    },
    parler: function (n, O) {
      var s = this.s, m = this, sub = this.sub;
      if (n.q && n.q.length) { n.dire(n.q.shift()); if (!n.q.length && n.fin) { var f = n.fin; n.fin = null; f(); } return; }
      if (s.etape >= 1 && O.game.player.vehicle !== sub && hyp(sub.pos.x - QUAI.x, sub.pos.z - QUAI.z) > 30) { sub.reset(); O.son('wave', { pitch: 1.3 }); n.dire('Fiiiiit ! Je siffle, et hop : le Bathy-Choop revient tout seul à sa place, au bout de la plateforme. Brave bête.'); return; }
      function suite(lignes, fin) { n.q = lignes.slice(1); n.fin = fin || null; n.dire(lignes[0]); if (!n.q.length && n.fin) { var f2 = n.fin; n.fin = null; f2(); } }
      if (s.etape === 0) suite([
        'Bip-bop ! Commandant Hublot, robot-scaphandrier. 312 ans de plongée et pas une seule fuite ! Enfin... presque. (Appuie encore sur E)',
        'Tu vois ce trou tout noir ? C\'est la Grande Fosse. Tout en bas, à 4000 mètres, dort le Titanic : le plus grand paquebot du monde.',
        'Une nuit, il a croisé un énorme glaçon. Tous les passagers sont partis en canot, et lui, il est descendu faire une très longue sieste au fond.',
        'Dans son coffre-fort brille l\'Étoile des Profondeurs, un Trésor des Anciens. Mais c\'est trop profond pour nager, et il y fait tout noir.',
        'Alors je te prête mon Bathy-Choop ! D\'abord, ton permis : monte dedans et passe dans les 4 anneaux dorés, sous l\'eau.'
      ], function () { s.etape = 1; O.toast('🟡 Le Bathy-Choop est à toi ! Il est amarré au bout de la plateforme : approche-toi et appuie sur E', '#ffd34d', true); O.son('pickup'); O.sauver(); });
      else if (s.etape === 1) n.dire('Monte dans le Bathy-Choop, au bout de la plateforme, et passe dans les anneaux dorés (' + s.permis + ' sur 4). Maj pour descendre, Espace pour monter !');
      else if (s.etape === 2) n.dire('Permis en poche ! Maintenant, place le Bathy-Choop au milieu du puits, près de la bouée, et descends avec Maj. En bas, suis les lanternes et le bip-bip du sonar.');
      else if (s.etape === 3) { var r = OBJETS.filter(function (d) { return !s.obj[d.id]; }); n.dire('Il reste ' + r.length + ' objet' + (r.length > 1 ? 's' : '') + ' à retrouver dans le Titanic. Cherche ' + r[0].nom + ' : ' + r[0].ou + '. Le sonar te montre le chemin !'); }
      else if (s.etape === 4) n.dire('Tu as la clé ! La chambre forte est tout au fond de la proue. Descends par la grande trappe du pont avant, derrière le mât.');
      else if (s.etape === 5) suite([
        'Par mes boulons ! L\'Étoile des Profondeurs ! Elle brille encore plus que mon casque un jour de grand ménage.',
        'Les objets que tu as remontés iront au musée du Port des Coquillages. Le Titanic, lui, peut continuer sa sieste tranquille. Bravo, Éclaireur !'
      ], function () { s.etape = 6; O.medaille('ocean-titanic', 'Explorateur du Titanic', '🚢', 'Trouver l\'Étoile des Profondeurs dans la Grande Fosse'); O.bravo({ title: 'MISSION RÉUSSIE !', text: '🚢 Tu as exploré le Titanic et rapporté l\'Étoile des Profondeurs', sub: 'Le Bathy-Choop reste à toi', color: '#ffd34d' }, REG.PIECES.retour, 'Retour de la Grande Fosse'); });
      else {
        var ab = m.abysses(O), T = ['Le Bathy-Choop est à toi, Éclaireur. Va dire bonjour au calmar géant de ma part : il s\'appelle Gédéon et il adore la lampe.', 'Tu savais que mon casque fait aussi cocotte-minute ? Bip-bop. Je plaisante. Quoique.', ab === 2 ? 'Tu connais déjà les Abysses, la mer grise du Port des Abysses ? Mon vieux tunnel y mène : c\'est l\'anneau bleu, sous la plateforme. Passe dedans avec le Bathy-Choop !' : 'On raconte qu\'une autre mer, toute grise, se cache derrière la brume : les Abysses. Son sous-marin t\'attend au Port des Abysses, dans la Grisaille.'];
        n.tour = ((n.tour || 0) + 1) % T.length; n.dire(T[n.tour]);
      }
    },
    // le monde secret « Abysses » du jeu : 0 = pas là, 1 = pas encore visité, 2 = déjà visité (on peut y retourner par le tunnel)
    abysses: function (O) { try { var a = O.game.part2 && O.game.part2.abysses; if (!a || !a.A || !a.sub || !a.finishDive) return 0; return a.s && a.s.visited ? 2 : 1; } catch (e) { return 0; } },
    trouve: function (d, O) {
      var s = this.s; s.obj[d.id] = 1; var n = OBJETS.filter(function (o) { return s.obj[o.id]; }).length;
      O.popup({ title: d.ico + ' ' + n + ' / 5', text: 'Tu as retrouvé ' + d.nom + ' !', sub: O.payer(REG.PIECES.objet, 'Objet du Titanic') + (n < 5 ? ' · le sonar montre le suivant' : ''), color: '#ffe08a' });
      if (n >= 5 && s.etape < 4) { s.etape = 4; O.game.later(4, function () { O.popup({ title: 'LES 5 OBJETS !', text: '🗝️ Tu as la clé : va ouvrir la chambre forte, au fond de la proue', sub: 'Descends par la grande trappe du pont avant', color: '#ffd34d', legendary: true }); }); }
      O.sauver();
    },
    tresor: function (O) {
      var s = this.s; s.coffre = 1; if (s.etape < 5) s.etape = 5; O.relique('etoile');
      O.game.later(6, function () { O.bravo({ title: 'L\'ÉTOILE DES PROFONDEURS', text: '💎 Un diamant bleu en forme d\'étoile, qui brille même dans le noir', sub: 'Remonte la montrer au Commandant Hublot', color: '#7fe0ff' }, REG.PIECES.coffre, 'La chambre forte du Titanic'); });
    },

    sync: function (O) {
      var s = this.s, m = this; if (!this.sub) return;
      OBJETS.forEach(function (d) { var o = m.objets[d.id]; if (o) o.pris = !!s.obj[d.id]; });
      if (TI.poi.porte.length && AB.act === TI.zone) O.blocs(TI.poi.porte, s.porte ? 0 : null);
      this.anneaux.forEach(function (r, i) { r.visible = s.etape === 1 && i >= s.permis; });
    },

    // ---------- la vie de la Fosse : poissons-lanternes, méduses, calmar géant, neige marine ----------
    vie: function (O) {
      var K = O.K, g = new K.Group(), LUM = this.LUM, i; this.faune = g; g.visible = false; O.racine.add(g);
      var MED = new K.Basic({ vertexColors: true, transparent: true, opacity: .8, depthWrite: false });
      this.poissons = []; this.meduses = [];
      for (i = 0; i < 9; i++) { var c = [0x7fe0ff, 0xffe066, 0x9dff8a][i % 3], p = new K.Group(); K.Ln(p, [[.22, .3, .6, 0, 0, 0, 0x23405e], [.16, .2, .3, 0, 0, .4, 0x1b3148], [.04, .34, .26, 0, 0, .62, 0x2f5a80], [.08, .08, .04, .1, .06, -.3, 0xffffff], [.08, .08, .04, -.1, .06, -.3, 0xffffff], [.03, .3, .03, 0, .28, -.28, 0x2f5a80], [.16, .16, .16, 0, .46, -.42, c], [.24, .04, .4, 0, -.1, 0, c]], 0, 0, 0, LUM); p.scale.setScalar(.9 + (i % 4) * .25); g.add(p); this.poissons.push({ m: p, x: 0, y: -999, z: 0, a: i * 2.1, v: 1.6 + (i % 3) * .6, ph: i * 1.7 }); }
      for (i = 0; i < 6; i++) { var c2 = [0xff8ad8, 0x8ae8ff, 0xc9a0ff, 0x9dffc8][i % 4], q = new K.Group(), bo = [[.9, .3, .9, 0, .35, 0, c2], [.66, .22, .66, 0, .6, 0, c2], [1.02, .12, 1.02, 0, .16, 0, 0xffffff]]; [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3], [0, 0]].forEach(function (t, k) { bo.push([.07, 1 + k * .2, .07, t[0], -.45 - k * .1, t[1], c2]); }); K.Ln(q, bo, 0, 0, 0, MED); q.scale.setScalar(.55 + (i % 3) * .25); g.add(q); this.meduses.push({ m: q, x: 0, y: -999, z: 0, ph: i * 2.3 }); }
      // Gédéon le calmar géant : curieux et gentil, il aime la lampe
      var cal = new K.Group(), R1 = 0xd2553f, R2 = 0xe8826a, R3 = 0xb03a2c;
      var fc = AB.forme(K), fl = AB.forme(K); fc.tour(0, 0, 0, [[0, 5.6], [.5, 5.1], [.95, 3.8], [1.05, 2.2], [.9, .8], [.55, .1], [.72, -.5], [.6, -1.2], [.2, -1.5]], 18, function (a, j) { return (a * 5 + j * 3) % 7 === 0 ? R3 : a > 4 ? R2 : R1; }, 'z');
      [-1, 1].forEach(function (c) { fc.tri([c * .5, 0, 5], [c * 2.3, 0, 3.6], [c * .8, 0, 2.6], R2); fl.boule(c * .62, .16, -.5, .34, 12, 0xffffff); fl.boule(c * .76, .16, -.62, .24, 10, 0xffc040); fl.boule(c * .86, .16, -.7, .14, 8, 0x14101c); }); for (i = 0; i < 16; i++) fl.boule(sin(i * 2.4) * .92, cos(i * 2.4) * .92, 1 + i * .17, .07, 6, 0x7fe0ff);
      cal.add(fc.mesh(AB.mat(K, 'mat'))); cal.add(fl.mesh(AB.mat(K, 'lum')));
      var bras = []; for (i = 0; i < 8; i++) { var b = new K.Group(), a = i / 8 * PI * 2, fb = AB.forme(K), lo = i % 4 === 0 ? 7.5 : 4.4; fb.tube([[0, 0, 0, .24], [cos(a) * .5, sin(a) * .5, -lo * .3, .2], [cos(a) * .6, sin(a) * .6, -lo * .65, .13], [cos(a) * .2, sin(a) * .2, -lo, lo > 5 ? .22 : .03]], 7, function (k) { return k % 2 ? R2 : R1; }); b.add(fb.mesh(AB.mat(K, 'mat'))); b.position.set(cos(a) * .34, sin(a) * .34, -1.1); cal.add(b); bras.push(b); }
      cal.visible = false; O.racine.add(cal); this.calmar = { m: cal, bras: bras, x: 0, y: -999, z: 0, yaw: 0, vx: 0, vy: 0, vz: 0, la: false };
    },
    vivre: function (dt, O, cam) {
      var g = O.game, W = g.world, t = this.t, sub = this.sub, i, o, d;
      var fx = -sin(g.player.yaw), fz = -cos(g.player.yaw);
      // les poissons-lanternes : ils tournent en rond, et reviennent devant quand on les a semés
      for (i = 0; i < this.poissons.length; i++) {
        o = this.poissons[i]; d = hyp(o.x - cam.x, o.y - cam.y, o.z - cam.z);
        if (d > 40 || o.y < -900) { var an = Math.random() * 2.4 - 1.2, di = 16 + Math.random() * 16; o.x = cam.x + (fx * cos(an) - fz * sin(an)) * di; o.z = cam.z + (fz * cos(an) + fx * sin(an)) * di; o.y = max(cam.y + (Math.random() - .5) * 16, 14); o.a = Math.random() * 6.3; }
        o.a += dt * (.25 + .12 * sin(t * .3 + o.ph)); var nx = o.x - sin(o.a) * o.v * dt, nz = o.z - cos(o.a) * o.v * dt, ny = o.y + sin(t * .6 + o.ph) * .35 * dt;
        if (W.solid(nx, ny, nz)) o.a += 2.2; else { o.x = nx; o.y = ny; o.z = nz; }
        o.m.visible = OC.eau(o.x, o.y, o.z); o.m.position.set(o.x, o.y, o.z); o.m.rotation.y = o.a + sin(t * 6 + o.ph) * .12;
      }
      // les méduses : elles montent en pulsant
      for (i = 0; i < this.meduses.length; i++) {
        o = this.meduses[i]; d = hyp(o.x - cam.x, o.y - cam.y, o.z - cam.z);
        if (d > 42 || o.y < -900) { var an2 = Math.random() * 6.3, di2 = 12 + Math.random() * 22; o.x = cam.x + cos(an2) * di2; o.z = cam.z + sin(an2) * di2; o.y = max(cam.y - 12 + Math.random() * 16, 13); }
        var pu = sin(t * 1.8 + o.ph); o.y += (.25 + max(0, pu) * .5) * dt; o.x += sin(t * .2 + o.ph) * .2 * dt;
        o.m.visible = OC.eau(o.x, o.y, o.z); o.m.position.set(o.x, o.y, o.z); var e = o.m.scale.y; o.m.scale.x = o.m.scale.z = e * (1 + pu * .14); o.m.rotation.y = o.ph + t * .1;
      }
      // Gédéon : il vient voir la lampe, garde ses distances, repart quand on éteint
      var c = this.calmar, p = sub.pos, veut = cam.y < 120 && (g.player.vehicle === sub || hyp(cam.x - p.x, cam.z - p.z) < 40);
      if (veut && !c.la) { c.la = true; c.x = p.x - sin(sub.yaw) * 30 + cos(sub.yaw) * 16; c.z = p.z - cos(sub.yaw) * 30 - sin(sub.yaw) * 16; c.y = p.y + 8; c.m.visible = true; }
      if (!veut && c.la && hyp(c.x - cam.x, c.z - cam.z) > 45) { c.la = false; c.m.visible = false; }
      if (c.la) {
        var cote = sin(t * .13) > 0 ? 1 : -1, dl = sub.lampe ? 11 : 17, cx = p.x - sin(sub.yaw) * dl + cos(sub.yaw) * 9 * cote, cz = p.z - cos(sub.yaw) * dl - sin(sub.yaw) * 9 * cote, cy = max(p.y + 4 + sin(t * .4) * 2, 13);
        var ex = cx - c.x, ey = cy - c.y, ez = cz - c.z, el = hyp(ex, ey, ez) || 1, vt = min(el * .9, sub.lampe ? 6.5 : 3.5), ds = hyp(c.x - p.x, c.y - p.y, c.z - p.z);
        if (ds < 6.5) { ex = c.x - p.x; ey = c.y - p.y + .5; ez = c.z - p.z; el = hyp(ex, ey, ez) || 1; vt = 4; }
        c.vx += (ex / el * vt - c.vx) * min(1, dt * 1.2); c.vy += (ey / el * vt - c.vy) * min(1, dt * 1.2); c.vz += (ez / el * vt - c.vz) * min(1, dt * 1.2);
        var qx = c.x + c.vx * dt, qy = c.y + c.vy * dt, qz = c.z + c.vz * dt;
        if (W.solid(qx, qy, qz) || W.solid(qx, qy - 1, qz)) { c.vx *= -.3; c.vz *= -.3; c.y += dt * 3; } else { c.x = qx; c.y = qy; c.z = qz; }
        var ya = Math.atan2(-(p.x - c.x), -(p.z - c.z)), dd = ya - c.yaw; c.yaw += Math.atan2(sin(dd), cos(dd)) * min(1, dt * 1.6);
        c.m.position.set(c.x, c.y + sin(t * 1.1) * .3, c.z); c.m.rotation.set(sin(t * .7) * .08, c.yaw, sin(t * .5) * .1);
        for (i = 0; i < c.bras.length; i++) { c.bras[i].rotation.x = sin(t * 1.6 + i) * .22; c.bras[i].rotation.y = cos(t * 1.3 + i * 1.7) * .22; }
        if (ds < 22 && !this.s.vu.calmar && O.I.mode === 'playing') { this.s.vu.calmar = 1; O.popup({ title: 'UN CALMAR GÉANT !', text: '🦑 N\'aie pas peur : c\'est Gédéon. Il est très curieux et il adore la lumière', sub: 'Éteins la lampe (F) et il s\'éloigne, rallume-la et il revient', color: '#ff9a7a' }); O.son('villager', { pitch: .5 }); }
      }
    },

    // ---------- chaque image ----------
    update: function (dt, O) {
      var g = O.game, K = O.K, I = O.I, pl = g.player, p = pl.pos, s = this.s, sub = this.sub, sp = sub.pos, m = this, conduit = pl.vehicle === sub, i;
      this.t += dt; var t = this.t;
      // une partie vient d'être chargée : personne ne reste coincé dans la Fosse
      if (charge && I.mode === 'playing') {
        charge = false;
        if (O.dansFosse && !AB.act && p.x < -3200 && OC.atlantide) { var as = OC.atlantide.module.asc; O.tp(as.x, as.y + .2, as.z + 3, 0); O.s.air = O.airMax(); O.toast('🐠 Te voilà au petit dôme d\'Atlantis. L\'ascenseur t\'attend', '#ffd34d'); }
        else if (O.dansFosse && !AB.act) { if (pl.vehicle) g.vehicles.exit(true); O.tp(RETOUR.x + .5, 23.3, RETOUR.z + .5, 0); O.s.air = O.airMax(); O.toast('⚓ Le Commandant Hublot t\'a remonté à la plateforme', '#ffd34d'); }
        if (!conduit || sub.fosse) { if (hyp(sp.x - QUAI.x, sp.z - QUAI.z) > 70 || sub.fosse) sub.reset(); }
        this.sync(O); return;
      }
      var dP = hyp(p.x - PX, p.z - PZ), fosse = O.dansFosse && AB.act === TI.zone && !AB.charge, zone = fosse || dP < 150 || conduit;
      if (!zone) { if (this.zone) { this.cacher(O); this.faune.visible = false; this.calmar.m.visible = false; this.calmar.la = false; this.spot.visible = false; if (O.s.retour && O.s.retour.de === 'fosse' && dP > 260) O.s.retour = null; } if (sub.fosse && !conduit && !AB.charge) sub.reset(); return; }
      if (AB.charge) { this.sonarEl.style.display = 'none'; return; }
      this.zone = true;
      if (!O.s.retour || O.s.retour.de !== 'fosse') { if (fosse || dP < 60) O.s.retour = RETOUR; }
      var cam = g.camera.position;
      // ----- la plateforme et le puits -----
      if (!fosse) {
        this.bouee.position.y = MER + sin(t * 1.4) * .12; this.bouee.rotation.z = sin(t * 1.1) * .06; this.boueeFeu.material.color.setHex(bas(t * 1.5) % 2 ? 0xffe066 : 0x5a4a10);
        this.lueur.material.opacity = .1 + sin(t * 1.3) * .04;
        if (dP < 50 && Math.random() < dt * 5) O.bulles(PX + (Math.random() - .5) * 14, 3 + Math.random() * 3, PZ + (Math.random() - .5) * 14, 2);
        // le permis : les 4 anneaux, dans l'ordre
        if (s.etape === 1) {
          var r = this.anneaux[s.permis];
          if (r) { r.scale.setScalar(1 + sin(t * 4) * .06); r.material.color.setHex(bas(t * 3) % 2 ? 0xffe066 : 0xffb020); if (conduit && hyp(sp.x - r.position.x, sp.y + 1 - r.position.y, sp.z - r.position.z) < 2.9) { s.permis++; O.eclat(r.position.x, r.position.y, r.position.z, [0xffd34d, 0xffffff], 30); O.son('pickup', { pitch: 1 + s.permis * .15 }); if (s.permis >= 4) { s.etape = 2; O.bravo({ title: 'PERMIS DE BATHY-CHOOP !', text: '🟡 Tu pilotes comme un vrai capitaine des profondeurs', sub: 'Va au milieu du puits (près de la bouée) et descends avec Maj', color: '#ffd34d' }, REG.PIECES.permis, 'Permis de Bathy-Choop'); } else O.toast('⭕ Anneau ' + s.permis + ' sur 4 !', '#ffd34d', true); this.sync(O); } }
        }
        // le puits : avec le Bathy-Choop on plonge, à la nage on est remonté
        var dS = hyp(sp.x - PX, sp.z - PZ);
        if (conduit && dS < 9 && sp.y < 8.5 && !O.enFondu) {
          if (s.etape < 2) { sub.vel.y = 5; if (I.time > (this.ditT || 0)) { this.ditT = I.time + 5; O.toast('🚧 Passe d\'abord ton permis : les 4 anneaux dorés !', '#ffd0a0', true); } }
          else this.plonger(O);
        }
        if (!pl.vehicle && dP < 12.5 && p.y < 10.5) { pl.vel.y = max(pl.vel.y, 6.5); if (I.time > (this.ditT || 0)) { this.ditT = I.time + 5; O.toast('🫧 Trop profond ! Il te faut le Bathy-Choop pour descendre', '#ffd0a0', true); } }
        if (conduit && s.etape >= 2 && s.etape < 5 && dS < 14 && sp.y > 12 && I.time > (this.ditT2 || 0)) { this.ditT2 = I.time + 12; O.toast('⬇ Tu es au-dessus du puits : garde Maj appuyé pour plonger dans la Grande Fosse', '#7fe0ff', true); }
        // le tunnel des Abysses (rappel du monde secret du jeu)
        this.tunnel(dt, O, conduit);
      } else {
        // ----- dans la Grande Fosse -----
        AB.lampe = sub.lampe && hyp(cam.x - sp.x, cam.y - sp.y, cam.z - sp.z) < 30;
        if (!O.enFondu && (conduit ? sp.y : p.y) > REG.SORTIE) this.remonter(O, conduit);
        if (s.etape === 2 && !AB.enFilm() && hyp(p.x - (BX + 90), p.z - TZ) < 95 && p.y < 86) this.decouvre(O);
        if (s.etape >= 4 && !s.porte && hyp(p.x - this.porteP.x, p.z - this.porteP.z) < 7 && abs(p.y - this.porteP.y) < 4) { s.porte = 1; O.son('gate'); O.eclat(this.porteP.x + .5, this.porteP.y + .5, this.porteP.z + .5, [0xffd34d, 0xffffff], 40); O.toast('🗝️ Clic ! La chambre forte s\'ouvre. Sors du Bathy-Choop (E) et entre : il y a de l\'air dedans', '#ffd34d', true); this.sync(O); O.sauver(); }
        this.conseils(O, conduit);
        if (!s.vu.air && !pl.vehicle && !O.teteSousEau && p.y < 14) { s.vu.air = 1; O.toast('💨 Une poche d\'air ! Ici tu peux respirer et marcher', '#bff8ff', true); }
      }
      this.faune.visible = fosse; this.guirlande.visible = fosse; this.pan.visible = this.bouee.visible = this.lueur.visible = !fosse;
      if (fosse) this.vivre(dt, O, cam); else if (this.calmar.la) { this.calmar.la = false; this.calmar.m.visible = false; }
      // ----- la lampe du Bathy-Choop -----
      var spot = this.spot; spot.visible = true;
      var allume = sub.lampe && sub.model.visible; spot.intensity += ((allume ? REG.LAMPE : 0) - spot.intensity) * min(1, dt * 8);
      if (allume) { var cy = cos(sub.aimPitch), ax = -sin(sub.yaw), az = -cos(sub.yaw); spot.position.set(sp.x + ax * 1.6, sp.y + 1.8, sp.z + az * 1.6); spot.target.position.set(sp.x + ax * cy * 20, sp.y + 1.8 + sin(sub.aimPitch) * 20, sp.z + az * cy * 20); spot.target.updateMatrixWorld(); }
      // ----- le ronron du moteur -----
      this.ronron(O, conduit && I.mode === 'playing' ? .05 + sub.pous * .07 + abs(sub.bal) * .03 : 0, sub.pous);
      // ----- le sonar et l'indicateur de mission -----
      this.sonar(dt, O, conduit, fosse);
      this.indic(O, fosse, dP);
    },
    // des conseils, une fois chacun, quand on passe près d'une entrée ou d'un objet qu'il faut aller chercher à pied
    conseils: function (O, conduit) {
      var s = this.s, p = O.game.player.pos, L = this.aides, I = O.I, i, a;
      if (!L) { var c = function (q) { return [q.x + .5, q.y, q.z + .5]; }; L = this.aides = [
        { p: c(pb(159, 42, 0)), r: 13, t: '🕳️ La coupole du grand escalier est cassée ! Gare le Bathy-Choop, sors (E) et descends dedans : il y a de l\'air', si: function () { return s.etape >= 3; }, sub: 1 },
        { p: c(pb(181, 15, 22)), r: 11, t: '🍽️ Un grand trou dans la coque : la salle à manger est derrière. Sors du Bathy-Choop (E) et entre à la nage', si: function () { return s.etape >= 3; }, sub: 1 },
        { p: c(pb(201, 33, 18)), r: 10, t: '🔭 La passerelle du capitaine ! La porte est ouverte sur le côté : sors (E) et entre', si: function () { return s.etape === 3 && !s.obj.longuevue; }, sub: 1 },
        { p: c(pb(213, 33, 0)), r: 11, t: '⬇ La grande trappe de la cale : la chambre forte est tout en bas, on y descend en Bathy-Choop', si: function () { return s.etape >= 3 && !s.coffre; } },
        { p: c(pb(99, 14, 0)), r: 16, t: '🚢 La cassure ! Le navire s\'est coupé en deux. On voit tous les étages', si: function () { return true; } },
        { p: c(ps(104, 10, 0)), r: 15, t: '⚙️ La poupe : entre par la cassure, les machines géantes sont au bout', si: function () { return s.etape === 3 && !s.obj.cle; } },
        { p: c(pb(217, 2, 0)), r: 6, t: '🔒 La chambre forte est fermée. Il faut la clé (retrouve les 5 objets)', si: function () { return s.etape === 3; } }
      ]; }
      if (I.time < (this.aideT || 0)) return;
      for (i = 0; i < L.length; i++) { a = L[i]; if (a.vu || (a.sub && !conduit)) continue; if (hyp(p.x - a.p[0], p.y - a.p[1], p.z - a.p[2]) < a.r && a.si()) { a.vu = 1; this.aideT = I.time + 6; O.toast(a.t, '#bff8ff', true); return; } }
    },
    plonger: function (O) {
      var m = this, s = this.s, sub = this.sub, A = REG.ARRIVEE;
      if (AB.charge) return; O.son('wave', { pitch: .6 }); O.game.effects.addShake(.25);
      AB.aller('titanic', O, [A.x, A.y, A.z, 0], function () {
        sub.vel.set(0, -2, 0); sub.aimPitch = -.35; sub.lampe = true; sub._camInit = false;
        if (!s.vu.fosse) { s.vu.fosse = 1; O.popup({ title: 'LES ABYSSES', text: '🌑 Tout au fond de la mer... Des lumières, là-bas ?', sub: 'Maj = descendre · suis les lanternes du Commandant et le bip du sonar', color: '#7fe0ff', legendary: true }); } else O.toast('🌑 Les abysses', '#7fe0ff', true);
        m.sonarT = 0; m.sync(O); O.sauver();
      });
    },
    // on découvre le Titanic : la caméra survole toute l'épave
    decouvre: function (O) {
      var s = this.s, c = function (q) { return [q.x + .5, q.y, q.z + .5]; };
      AB.cine('titanic-decouverte', [
        { duree: 5, de: { p: c(pb(262, 26, 30)), l: c(pb(236, 22, 0)), f: 54 }, a: { p: c(pb(250, 34, 34)), l: c(pb(214, 26, 0)), f: 60 }, qui: 'Commandant Hublot', texte: 'Par mes boulons ! Il est là. Le Titanic, le plus grand paquebot du monde...', debut: function () { AB.grince(O, .16); O.son('roar', { pitch: .35, vol: .3 }); } },
        { duree: 6, de: { p: c(pb(226, 60, 44)), l: c(pb(190, 34, 0)), f: 62 }, a: { p: c(pb(150, 66, 46)), l: c(pb(140, 30, 0)), f: 64 }, texte: 'Quatre cheminées... Non, attends. Il en manque une. Qui donc emporterait une cheminée ?' },
        { duree: 5, de: { p: c(pb(104, 34, 44)), l: c(pb(92, 14, 0)), f: 60 }, a: { p: c(pb(70, 26, 52)), l: c(ps(80, 14, 0)), f: 56 }, texte: 'Il s\'est cassé en deux en tombant. Regarde bien partout, Éclaireur, et reviens entier !' }
      ], function () { if (s.etape > 2) return; s.etape = 3; O.bravo({ title: 'LE TITANIC', text: '🚢 Endormi au fond de la mer depuis très, très longtemps...', sub: 'Retrouve 5 objets dans l\'épave : chacun brille. Le sonar montre le plus proche', color: '#7fe0ff' }, REG.PIECES.trouve, 'Tu as trouvé le Titanic'); });
    },
    remonter: function (O, conduit) {
      var sub = this.sub, g = O.game, m = this;
      O.son('wave', { pitch: 1.2 });
      O.fondu(function () {
        if (conduit) { m.ditT2 = O.I.time + 30; O.tp(PX, MER - 1.05, PZ, 0); sub.vel.set(0, 0, 0); sub.aimPitch = -.05; sub._camInit = false; O.toast('☀️ De retour à la surface ! La plateforme est juste devant', '#ffd34d', true); }
        else { if (g.player.vehicle) g.vehicles.exit(true); O.tp(RETOUR.x + .5, 23.3, RETOUR.z + .5, 0); sub.reset(); O.toast('☀️ Te voilà remonté ! Le Bathy-Choop est rentré tout seul à la plateforme', '#ffd34d', true); }
        O.s.air = O.airMax();
      });
    },
    // le tunnel des Abysses : un anneau bleu sous la plateforme. Il ne s'ouvre que si le joueur est déjà allé aux Abysses.
    tunnel: function (dt, O, conduit) {
      var K = O.K, s = this.s, sub = this.sub, I = O.I, m = this;
      if (s.etape < 2) { if (this.tun) this.tun.visible = false; return; }
      var ab = this.abysses(O); if (!ab) return;
      if (!this.tun) { var g = this.tun = new K.Group(); g.add(new K.Mesh(new K.Tore(2.9, .34, 8, 24), new K.Basic({ color: 0x4aa8ff }))); var d = new K.Mesh(new K.Cyl(2.7, 2.7, .1, 20), new K.Basic({ color: 0x0a2a66, transparent: true, opacity: .55, depthWrite: false })); d.rotation.x = PI / 2; g.add(d); var l = K.label('🔵 Tunnel des Abysses', '#8fd0ff', 1.1); l.position.y = 4.2; g.add(l); g.position.set(PX - 22, 15, PZ - 6); g.rotation.y = PI / 2; O.racine.add(g); }
      var T = this.tun; T.visible = true; T.children[0].rotation.z = this.t * .4;
      if (conduit && !O.enFondu && hyp(sub.pos.x - T.position.x, sub.pos.y + 1 - T.position.y, sub.pos.z - T.position.z) < 2.8) {
        if (ab < 2) { sub.vel.x = 5; if (I.time > (this.ditT3 || 0)) { this.ditT3 = I.time + 6; O.toast('🔒 Ce tunnel mène aux Abysses, la mer grise. Va d\'abord ouvrir la grille du Port des Abysses, dans la Grisaille', '#8fd0ff', true); } return; }
        O.fondu(function () { try { var g2 = O.game, a = g2.part2.abysses; g2.vehicles.exit(true); sub.reset(); m.cacher(O); a.finishDive(); } catch (e) { console.error('fosse tunnel', e); } });
      }
    },
    sonar: function (dt, O, conduit, fosse) {
      var el = this.sonarEl; if (!el) return; var g = O.game, pl = g.player, p = pl.pos, s = this.s, sub = this.sub, I = O.I, cible = null, nom = '', i;
      var montre = I.mode === 'playing' && (conduit || (fosse && !O.enFondu)) && s.etape >= 1;
      if (!montre) { if (el.style.display !== 'none') el.style.display = 'none'; return; }
      if (!conduit) { cible = sub.pos; nom = '🟡 Bathy-Choop'; }
      else if (!fosse) { if (s.etape === 1 && this.anneaux[s.permis]) { cible = this.anneaux[s.permis].position; nom = '⭕ Anneau ' + (s.permis + 1); } else { cible = this._puits || (this._puits = { x: PX, y: 4, z: PZ }); nom = '🌑 Le puits'; } }
      else if (s.etape <= 2) { cible = this._tit || (this._tit = { x: BX + 60, y: 40, z: TZ }); nom = '🚢 Titanic'; }
      else if (s.etape === 3) { var dm = 1e9; for (i = 0; i < OBJETS.length; i++) { var d = OBJETS[i]; if (s.obj[d.id]) continue; var q = this.ou[d.id], e = hyp(q.x - p.x, q.y - p.y, q.z - p.z); if (e < dm) { dm = e; cible = q; nom = d.ico + ' ' + d.nom.replace(/^(la|le|l') ?/, '').split(' ')[0]; } } }
      else if (s.etape === 4 && !s.coffre) { cible = this.porteP; nom = '🗝️ Chambre forte'; }
      else { cible = this._haut || (this._haut = { x: REG.ARRIVEE.x, y: REG.SORTIE + 2, z: REG.ARRIVEE.z }); nom = '⬆ Surface'; }
      if (!cible) { el.style.display = 'none'; return; }
      el.style.display = 'block';
      var dx = cible.x - p.x, dz = cible.z - p.z, dy = cible.y - p.y, dist = hyp(dx, dy, dz), yaw = conduit ? sub.yaw : pl.yaw, rel = Math.atan2(-dx, -dz) - yaw;
      this.sonarI.style.transform = 'rotate(' + (-rel * 180 / PI).toFixed(0) + 'deg)';
      var txt = rond(dist) + ' m' + (dy < -5 ? ' ⬇' : dy > 5 ? ' ⬆' : '');
      if (this.sonarB.textContent !== nom) this.sonarB.textContent = nom; if (this.sonarS.textContent !== txt) this.sonarS.textContent = txt;
      this.sonarT -= dt; if (sub.ping) { sub.ping = false; this.sonarT = 0; O.toast('📡 ' + nom + ' : ' + txt, '#bfffe0'); }
      if (this.sonarT <= 0 && conduit) { this.sonarT = borne(dist / 28, .7, 3.4); this.bip(O, dist < 25 ? 1320 : 990, .07); el.classList.remove('bip'); void el.offsetWidth; el.classList.add('bip'); }
    },
    indic: function (O, fosse, dP) {
      var s = this.s, e = s.etape, txt = '';
      if (fosse && AB.texte) { if (this.indicTxt !== AB.texte) { this.indicTxt = AB.texte; O.bandeau(AB.texte); } return; }
      if (O.I.mode === 'playing' && (fosse || dP < 90)) {
        if (e === 1) txt = '🟡 Permis de Bathy-Choop<small>anneau ' + min(4, s.permis + 1) + ' / 4</small>';
        else if (e === 2) txt = fosse ? '🚢 Trouve le Titanic<small>suis les lanternes et le sonar</small>' : '🌑 Plonge dans le puits<small>au milieu, puis Maj</small>';
        else if (e === 3) txt = '🔎 Objets du Titanic<small>' + OBJETS.map(function (d) { return s.obj[d.id] ? d.ico : '❔'; }).join(' ') + '</small>';
        else if (e === 4) txt = '🗝️ Ouvre la chambre forte<small>au fond de la proue</small>';
        else if (e === 5) txt = fosse ? '⬆ Remonte à la surface<small>Espace, tout en haut</small>' : '🤿 Montre l\'Étoile au Commandant Hublot';
      }
      if (txt !== this.indicTxt) { this.indicTxt = txt; O.bandeau(txt); }
    }
  });
  OC.fosse = { REG: REG, module: M, pb: pb, ps: ps, OBJETS: OBJETS };
})();
