/* MEGA CHOOPS - LA VOITURE À REMONTER LE TEMPS (31 décembre 2026)
   1. E.tempo(O, ...) : la voiture elle-même, dans le présent et dans chaque époque. [Espace] change d'époque, et à 100 km/h elle saute.
   2. Dans le monde actuel, au nord de Choops-sur-Mer : l'atelier de la Professeure Tocante et la Grande Horloge arrêtée.
      Histoire : le Baron Tic-Tac a volé les 3 aiguilles et les a cachées dans 3 époques. Sans elles, le temps ne sait plus où il va. */
(function () {
  'use strict';
  var E = window.MCEpoques, MM = window.MCMondes, OC = window.MCOcean; if (!E || !MM || !OC) return;
  var PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, rond = Math.round, abs = Math.abs, max = Math.max, min = Math.min, alea = Math.random;
  var EPO = [{ id: 'chevaliers', nom: 'Les Chevaliers', ico: '🏰', an: 'il y a 1000 ans' }, { id: 'romains', nom: 'Les Romains', ico: '🏛️', an: 'il y a 2000 ans' }, { id: 'dinos', nom: 'Les Dinosaures', ico: '🦖', an: 'il y a 66 millions d\'années' }], VSAUT = 33.5, KMH = 100 / 33.5;
  // l'atelier est à l'est de la route du nord ; la voiture attend sur la route, tout droit vers le nord
  var AT = { x: -326, z: -434 }, HO = { x: -327, z: -454 }, ROUTE = { x: -347.4, z: -420, yaw: -.119 }, PIECES = [[-366, -452, 'le ressort'], [-312, -484, 'la bobine'], [-374, -404, 'le cristal']];
  function finies(id) { var s = MM.lire(id, 'quetes'), Q = E.mondes[id]; return !!(s && Q && ((s.fini || 0) > 0 || s.k >= Q.S.length)); }

  // =====================================================================================
  //  1. LA VOITURE
  // =====================================================================================
  // d : { x, z, y, yaw, epoque: 'iles' pour rentrer, sinon elle propose les 3 époques ; libre(): peut-on partir }
  E.tempo = function (O, d) {
    var v = E.MONTURES.tempo(O, { x: d.x, z: d.z, y: d.y, yaw: d.yaw || 0 }); v.choix = d.choix || 0; v.vite = 0; v.lac = false; v.bruit = 0;
    v.d.sort = function () { O.bandeau(''); }; v.d.entre = function () { O.toast(d.epoque ? '🚗 Roule à 100 km/h, tout droit, pour rentrer dans le présent' : '🚗 [Espace] choisit l\'époque. Puis fonce tout droit : à 100 km/h, tu voyages !', '#7fe0ff', true); };
    v.d.update = function (b, dt, inp, conduit) {
      if (!conduit) { b.vite = 0; return; } if (E.cineEnCours) return; var k = max(0, b.v) * KMH, e = d.epoque ? { nom: 'Le présent', ico: '🏠', an: 'maintenant' } : EPO[b.choix], sp = inp.down('Space');
      if (sp && !b.lac && !d.epoque) { b.choix = (b.choix + 1) % 3; O.son('click'); O.eclat(b.pos.x, b.pos.y + 2, b.pos.z, [0x7fe0ff], 14); } b.lac = sp;
      O.bandeau(e.ico + ' <b>' + e.nom + '</b> <small>' + e.an + '</small> &nbsp; <b style="color:' + (k > 80 ? '#7fe0ff' : k > 45 ? '#ffd34d' : '#fff') + '">' + rond(k) + ' km/h</b>');
      b.bruit -= dt; if (b.bruit <= 0 && k > 8) { b.bruit = .32 - min(.18, k * .0018); O.son('whoosh', { vol: .1 + k * .0022, pitch: .5 + k * .008 }); } if (k > 70 && alea() < dt * 6) { O.game.effects.addShake(.08); O.eclat(b.pos.x, b.pos.y + 2, b.pos.z, [0x7fe0ff, 0xffffff], 5); }
      if (b.v >= VSAUT) b.vite += dt; else b.vite = max(0, b.vite - dt); if (b.vite > .3) { b.vite = 0; if (d.libre && !d.libre()) return; saut(O, b, d.epoque || EPO[b.choix].id, d); }
    };
    return v;
  };
  // le saut : traces de feu, éclairs, grand flash, et on est ailleurs
  function saut(O, b, id, d) {
    var p = b.pos, fx = -sin(b.yaw), fz = -cos(b.yaw), x = p.x, y = p.y, z = p.z, c = cos(b.yaw), s = sin(b.yaw), G = O.game; function pt(av, co, h) { return [x + fx * av + c * co, y + h, z + fz * av - s * co]; }
    b.force = { av: 1 }; O.bandeau('');
    E.cine(O, [
      { de: pt(20, 5, 1.2), a: pt(38, 4, 1.4), vise: pt(4, 0, 1), vise2: pt(30, 0, 1), d: 1.1, son: 'monte', secousse: .4, fx: function (F) { F.lumiere && F.lumiere(pt(16, 0, 2), { couleur: 0x7fe0ff, rayon: 14, duree: 1.2 }); F.portail && F.portail(pt(60, 0, 2.4), { couleur: 0x7fe0ff, rayon: 5 }); } },
      { de: pt(22, -7, 3.5), a: pt(30, -6, 3), vise: pt(50, 0, 1.4), d: .9, son: 'foudre', flash: 1.6, secousse: .9, effet: 'glitch', fx: function (F) { F.foudre && F.foudre(pt(52, 0, 0)); F.onde && F.onde(pt(52, 0, .4), { couleur: 0x7fe0ff, rayon: 18 }); for (var i = 0; i < 7; i++) [-.9, .9].forEach(function (co) { F.braises && F.braises(pt(8 + i * 6, co, .2), { couleur: 0xff8a2a, rayon: .8, duree: 1.6 }); }); } }
    ], function () {
      b.force = null; if (G.player.vehicle) G.vehicles.exit(true); b.reset();
      if (id === 'iles') { if (O.sauver) O.sauver(); MM.retour(M && M.y ? { x: ROUTE.x + 5, y: M.y + .3, z: ROUTE.z + 6, yaw: -PI / 2 } : null); }
      else MM.aller(id, { retour: { x: ROUTE.x + 5, y: (d.y || 24) + .3, z: ROUTE.z + 6, yaw: -PI / 2 } });
    });
  }

  // =====================================================================================
  //  2. L'ATELIER ET LA GRANDE HORLOGE (dans le monde actuel)
  // =====================================================================================
  var Y0 = 0; function sol() { return Y0 || (Y0 = window.MCTerres ? window.MCTerres.sol(AT.x, AT.z) : 24); }
  if (OC.tampon) OC.tampon({ id: 'atelier-temps', x0: -346, z0: -470, x1: -308, z1: -418, f: function (B) {
    var v = B.v, y = sol(), x, z, h, X = AT.x, Z = AT.z;
    for (x = -340; x <= -312; x++) for (z = -466; z <= -422; z++) { var bord = min(x + 340, -312 - x, z + 466, -422 - z), g = B.sol(x, z); if (bord < 2 && abs(g - y) > 1) continue; for (h = y; h < y + 24; h++) B.set(x, h, z, 0); for (h = min(g, y) - 1; h < y; h++) B.set(x, h, z, h === y - 1 ? ((x + z) % 5 && bord > 2 && x < -315 ? v.CONCRETE : v.GRASS) : v.DIRT); }
    // l'atelier : briques, grande porte ouverte vers la route, un toit en dents de scie
    B.boite(X - 7, y, Z - 6, X + 7, y + 6, Z + 6, function (a, b, c) { var m = a === X - 7 || a === X + 7 || c === Z - 6 || c === Z + 6; if (!m) return 0; if (a === X - 7 && abs(c - Z) < 4 && b < y + 5) return 0; if (b === y + 3 && a !== X - 7 && (a + c) % 4 === 0) return v.WINDOW; return b === y ? v.STONE : (a === X - 7 || a === X + 7) && (c === Z - 6 || c === Z + 6) ? v.WOOD : v.BRICK; });
    for (x = -8; x <= 8; x++) { var t = 3 - abs((x + 80) % 6 - 3); B.boite(X + x, y + 7, Z - 7, X + x, y + 7 + t, Z + 7, v.IRON); } B.boite(X - 6, y - 1, Z - 5, X + 6, y - 1, Z + 5, v.PLANKS); B.boite(X + 5, y, Z - 5, X + 6, y, Z + 5, v.WOOD); [-4, 0, 4].forEach(function (c) { B.set(X + 6, y + 1, Z + c, c ? v.CRYSTAL : v.GOLD); }); [[-5, -5], [5, 5], [-5, 5]].forEach(function (q) { B.set(X + q[0], y + 5, Z + q[1], v.LAMP); });
    B.boite(X - 8, y + 6, Z - 3, X - 8, y + 6, Z + 3, v.GOLD); for (x = X - 20; x < X - 7; x++) for (z = Z - 2; z <= Z + 2; z++) if (B.sol(x, z) > 21) B.set(x, y - 1, z, v.CONCRETE);
    // la tour de la Grande Horloge
    B.boite(HO.x - 4, y, HO.z - 4, HO.x + 4, y + 21, HO.z + 4, function (a, b, c) { var m = max(abs(a - HO.x), abs(c - HO.z)); return m === 4 ? (abs(a - HO.x) === 4 && abs(c - HO.z) === 4 ? v.MARBLE : b === y + 8 || b === y + 21 ? v.GOLDBRICK : v.BRICK) : b === y + 21 ? v.MARBLE : 0; }); for (h = 0; h < 6; h++) B.boite(HO.x - 5 + h, y + 22 + h, HO.z - 5 + h, HO.x + 5 - h, y + 22 + h, HO.z + 5 - h, h < 5 ? v.ROOF : v.GOLD); B.boite(HO.x - 4, y, HO.z - 1, HO.x - 4, y + 2, HO.z + 1, 0);
  } });

  var M = OC.module({
    id: 'tempo', etat: function () { return { p: [], ok: 0, vu: 0, fin: 0, lettre: 0, choix: 0 }; },
    init: function (O) {
      var K = O.K, self = this, s = this.s, y = this.y = sol(), i; this.O = O; this.voiture = null;
      var g = this.cadran = new K.Group(), P = [['c', 4, 4, .3, 0, 0, 0, 0xd9a521, 0, 0, PI / 2, 32], ['c', 3.6, 3.6, .36, 0, 0, 0, 0xfdf6e0, 0, 0, PI / 2, 32]]; for (i = 0; i < 12; i++) P.push(['b', .1, i % 3 ? .5 : .9, i % 3 ? .16 : .26, -.2, cos(i / 12 * TAU) * 3.05, sin(i / 12 * TAU) * 3.05, 0x2a2430, i / 12 * TAU]); g.add(E.maille(K, P)); g.position.set(HO.x - 4.2, y + 14.5, HO.z); O.racine.add(g);
      this.aig = [[0xffd34d, .85, -.4], [0xdfe8f4, 1.15, -.5], [0x8affa0, 1.3, -.6]].map(function (q) { var a = new K.Group(), m = E.aiguille(K, q[0]); m.rotation.y = -PI / 2; m.position.y = .5 * q[1]; m.scale.setScalar(q[1]); a.add(m); a.position.x = q[2]; g.add(a); return a; });
      this.prof = O.pnj({ id: 'tocante', nom: 'Professeure Tocante', ico: '⏰', col: '#2f6ab0', pitch: 1.2, modele: E.perso(K, { tunique: 0xf4f0e8, jupe: 1, cape: 0x2f6ab0, cheveux: 0xe07a3a, ech: 1.02 }), x: AT.x - 10, y: y, z: AT.z + 2, yaw: PI / 2, parler: function (n) { self.parler(n); }, marque: function () { return !s.vu || !s.fin && EPO.every(function (e) { return finies(e.id); }) || s.vu && !s.ok && s.p.length > 2 ? '!' : null; } });
      var MO = [[['c', .3, .3, .1, 0, 0, 0, 0xc8ced8], ['c', .3, .3, .1, 0, .2, 0, 0x9aa2ae], ['c', .3, .3, .1, 0, .4, 0, 0xc8ced8], ['c', .3, .3, .1, 0, .6, 0, 0x9aa2ae]], [['c', .16, .16, .8, 0, .2, 0, 0x8a5c32], ['c', .3, .3, .5, 0, .2, 0, 0xff9a3a]], [['o', .3, 0, .5, 0, .5, 0, 0x7fe0ff, 0, 0, 0, 6], ['o', .3, 0, .5, 0, 0, 0, 0x4ab8f0, PI, 0, 0, 6]]];
      PIECES.forEach(function (q, n) { var h = max(23, window.MCTerres ? window.MCTerres.sol(q[0], q[1]) : 24); O.objet({ modele: E.maille(K, MO[n]), x: q[0], y: h + .4, z: q[1], rayon: 2.6, haut: 5, couleur: 0x7fe0ff, visible: function () { return s.vu && s.p.indexOf(n) < 0; }, pris: function () { if (s.p.indexOf(n) < 0) s.p.push(n); O.toast('🔧 Tu as trouvé ' + q[2] + ' ! ' + s.p.length + ' / 3' + (s.p.length > 2 ? '. Retourne à l\'atelier !' : ''), '#7fe0ff', true); O.sauver(); } }); });
      // la lettre laissée il y a 1000 ans, dans le mur du château qui était neuf
      var cx = -20, cz = -926, cy = window.MCTerres ? window.MCTerres.sol(cx, cz) : 26; O.coffre({ x: cx + .5, y: cy, z: cz + .5, yaw: PI, ouvert: function () { return !!s.lettre; }, texte: 'ouvrir le très vieux coffre 🧰', verrou: function () { return finies('chevaliers') ? null : '🔒 Il est gravé : « Pour le héros qui n\'est pas encore venu ». Va d\'abord à l\'époque des Chevaliers !'; }, ouvrir: function () { s.lettre = 1; O.bravo({ title: '💌 UNE LETTRE VIEILLE DE 1000 ANS', text: '« Tu nous as sauvés, et tu n\'es même pas encore né. Nous gardons ce coffre pour toi. Merci, héros. » Tout le château de Hautecime', color: '#ffd34d' }, 500, 'La lettre du passé'); } });
    },
    parler: function (n) {
      var s = this.s, O = this.O, r = EPO.filter(function (e) { return finies(e.id); }).length;
      if (!s.vu) { this.l = (this.l || 0) + 1; if (this.l === 1) return n.dire('Oh, enfin quelqu\'un ! Regarde mon horloge : le Baron Tic-Tac a volé ses 3 aiguilles et les a cachées dans le PASSÉ !'); s.vu = 1; O.sauver(); O.toast('🔧 Trouve 3 pièces autour de l\'atelier : suis les rayons bleus', '#7fe0ff', true); return n.dire('J\'ai construit une voiture qui remonte le temps. Il me manque 3 pièces : un ressort, une bobine et un cristal. Elles sont tombées tout près !'); }
      if (!s.ok) { if (s.p.length < 3) return n.dire('Il me manque encore ' + PIECES.filter(function (q, i) { return s.p.indexOf(i) < 0; }).map(function (q) { return q[2]; }).join(' et ') + '. Suis les rayons bleus !'); s.ok = 1; O.son('correct'); this.devoiler(); return; }
      if (r > 2 && !s.fin) return this.finale();
      n.dire(s.fin ? 'Tic, tac, tic, tac... Quelle jolie musique ! La voiture est à toi, voyage quand tu veux.' : r ? 'Déjà ' + r + (r > 1 ? ' aiguilles' : ' aiguille') + ' ! Regarde-la briller là-haut. Il en reste ' + (3 - r) + '.' : 'Monte dans la voiture, choisis une époque avec [Espace], et fonce tout droit vers le nord. À 100 km/h : ZIOUM !');
    },
    garer: function () { if (this.voiture) return; var h = window.MCTerres ? window.MCTerres.sol(rond(ROUTE.x), ROUTE.z) : this.y; this.voiture = E.tempo(this.O, { x: ROUTE.x, y: h, z: ROUTE.z, yaw: ROUTE.yaw, choix: this.s.choix }); },
    devoiler: function () {
      var O = this.O, v; this.garer(); v = this.voiture.pos; O.sauver();
      E.cine(O, [{ de: [v.x + 7, v.y + 1, v.z - 7], a: [v.x + 5, v.y + 1.4, v.z - 6], vise: [v.x, v.y + 1, v.z], d: 3, son: 'monte', titreA: .8, titre: { titre: 'LA VOITURE DU TEMPS', texte: 'À 100 km/h, elle change d\'époque', couleur: '#7fe0ff' }, fx: function (F) { F.colonne && F.colonne([v.x, v.y, v.z], { couleur: 0x7fe0ff, rayon: 3, duree: 2.6 }); } }, { de: [v.x + 5, v.y + 2.2, v.z + 7], a: [v.x + 1, v.y + 2.4, v.z + 8], vise: [v.x, v.y + 1.4, v.z - 6], d: 2.4, txt: 'Choisis l\'époque avec [Espace], puis fonce tout droit !', qui: 'Professeure Tocante' }]);
    },
    finale: function () {
      var O = this.O, s = this.s, X = HO.x - 4, y = this.y + 14.5, Z = HO.z; s.fin = 1; this.tour = 6;
      E.cine(O, [{ de: [X - 34, y + 2, Z + 14], a: [X - 20, y, Z + 5], vise: [X, y, Z], d: 3.2, son: 'monte', txt: 'Les trois aiguilles... Remonte-toi, ma vieille horloge !', qui: 'Professeure Tocante', fx: function (F) { F.aspire && F.aspire([X - 1, y, Z], { couleur: 0xffd34d }); } }, { de: [X - 15, y - 1, Z - 3], a: [X - 19, y, Z], vise: [X, y, Z], d: 3.4, son: 'boum', flash: 1, titre: { titre: 'LE TEMPS EST RÉPARÉ !', texte: 'DONG ! DONG ! DONG !', couleur: '#ffd34d' }, fx: function (F) { F.onde && F.onde([X - 1, y, Z], { couleur: 0xffd34d, rayon: 40 }); F.feux && F.feux([X, y + 26, Z]); F.confettis && F.confettis([X - 14, y + 6, Z], { rayon: 16 }); } }, { de: [AT.x - 16, this.y + 2, AT.z + 6], a: [AT.x - 14, this.y + 2, AT.z + 5], vise: [AT.x - 10, this.y + 1.4, AT.z + 2], d: 3, txt: 'Le Baron Tic-Tac ? Il range MON atelier. Pour les 1000 prochaines années.', qui: 'Professeure Tocante' }], function () { O.bravo({ title: '⏰ MAÎTRE DU TEMPS', text: 'Tu as rapporté les 3 aiguilles de la Grande Horloge !', color: '#ffd34d' }, 2000, 'Les 3 aiguilles'); });
    },
    update: function (dt, O) {
      var s = this.s, p = O.game.player.pos, d = hyp(p.x - HO.x, p.z - HO.z), self = this; if (s.ok && !this.voiture) this.garer(); if (this.voiture) s.choix = this.voiture.choix; this.cadran.visible = d < 320; if (!this.cadran.visible) return;
      if (this.ta == null || (this.ta -= dt) < 0) { this.ta = 2; this.ont = EPO.map(function (e) { return finies(e.id); }); } this.tour = max(0, (this.tour || 0) - dt); this.h = (this.h || 0) + dt * (this.tour > 0 ? 30 : 1);
      this.aig.forEach(function (a, i) { a.visible = self.ont[i]; a.rotation.x = -(s.fin ? self.h * [.002, .02, TAU / 60][i] + i : .4 + i * 2); });
      if (!s.vu && d < 130 && !this.eclair) { this.eclair = 1; O.toast('⏰ Une horloge arrêtée ? Va voir la Professeure Tocante, à l\'atelier du temps', '#7fe0ff', true); }
      // en duo : l'ami est parti dans une époque, on peut le suivre
      var a = O.game.duo && O.game.duo.etat(), m = a && a.ami && a.etat === 'jeu' && a.ami.monde, e = m && EPO.filter(function (q) { return q.id === m; })[0]; if (e && d < 60 && !O.game.player.vehicle && O.pressE('rejoindre ton ami : ' + e.nom + ' ' + e.ico)) MM.aller(e.id, { retour: { x: ROUTE.x + 5, y: this.y + .3, z: ROUTE.z + 6, yaw: -PI / 2 } });
    }
  });
})();
