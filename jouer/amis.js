/* MEGA CHOOPS - Le Camp des Amis (décembre 2026)
   Bande des 4 héros, Pikou, Capitaine Moustache, Bébé Yéti : 3 petites histoires sur l'île de départ.
   Branché dans jouer/index.html par outils/brancher-amis.py (window.MCAmis est créé par le jeu). */
(function () {
  'use strict';
  var TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;

  // ---------- personnages (devant = -z) ----------
  // [largeur, hauteur, profondeur, x, y, z, couleur, rotx, roty, rotz]
  function yeux(x, y, z, s, iris) {
    var o = [];
    [-x, x].forEach(function (k) {
      o.push([.17 * s, .2 * s, .03, k, y, z, 0xffffff]);
      o.push([.12 * s, .15 * s, .03, k, y - .01 * s, z - .015, iris]);
      o.push([.07 * s, .1 * s, .03, k, y - .01 * s, z - .03, 0x14101c]);
      o.push([.035 * s, .035 * s, .02, k - .02 * s, y + .035 * s, z - .05, 0xffffff]);
    });
    return o;
  }
  function base(K, scale) { var g = new K.Group(), r = new K.Group(); r.scale.setScalar(scale || 1); g.add(r); return { g: g, r: r }; }

  function pikou(K) {
    var b = base(K, 1), L = K.Ln, c = 0x35c9b0, d = 0x1f9c8a, v = 0xfff0c2, o = 0xff9a3d;
    var body = L(b.r, [[.5, .5, .46, 0, .42, 0, c], [.36, .4, .04, 0, .4, -.23, v], [.3, .03, .05, 0, .34, -.24, 0xf0d998], [.3, .03, .05, 0, .46, -.24, 0xf0d998],
      [.16, .14, .24, -.15, .1, -.05, d], [.16, .14, .24, .15, .1, -.05, d], [.1, .12, .1, 0, .68, .2, o], [.1, .12, .1, 0, .5, .25, o]]);
    var tail = L(b.r, [[.2, .2, .28, 0, 0, .12, c], [.14, .14, .24, 0, .03, .34, c], [.2, .04, .18, 0, .05, .52, o]], 0, .3, .2);
    var head = L(b.r, [[.72, .6, .6, 0, .3, 0, c], [.5, .24, .18, 0, .16, -.36, c], [.44, .05, .03, 0, .08, -.46, d], [.05, .05, .03, -.1, .24, -.46, d], [.05, .05, .03, .1, .24, -.46, d],
      [.1, .07, .03, -.28, .16, -.31, 0xff9fb0], [.1, .07, .03, .28, .16, -.31, 0xff9fb0],
      [.1, .22, .1, -.24, .68, .06, v, .2, 0, .25], [.1, .22, .1, .24, .68, .06, v, .2, 0, -.25], [.1, .16, .12, 0, .66, 0, o], [.1, .14, .12, 0, .6, .2, o]].concat(yeux(.2, .36, -.31, 1.25, 0xffb020)), 0, .66, -.04);
    var wL = L(b.r, [[.46, .05, .34, -.26, 0, 0, d], [.4, .03, .26, -.26, .03, 0, o]], -.2, .58, .12), wR = L(b.r, [[.46, .05, .34, .26, 0, 0, d], [.4, .03, .26, .26, .03, 0, o]], .2, .58, .12);
    var aL = L(b.r, [[.1, .24, .12, 0, -.1, 0, c]], -.28, .56, -.1), aR = L(b.r, [[.1, .24, .12, 0, -.1, 0, c]], .28, .56, -.1);
    b.g.userData = { root: b.r, body: body, head: head, armL: aL, armR: aR, wingL: wL, wingR: wR, tail: tail, height: 1.4 };
    return b.g;
  }
  function oeuf(K) {
    var b = base(K, 1), L = K.Ln, c = 0x4fdcc4, j = 0xffd34d, n = [];
    for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; n.push([.5, .16, .18, cos(a) * .55, .1 + (i % 2) * .08, sin(a) * .55, i % 2 ? 0xd9a94f : 0xb9853a, 0, -a + 1.57, .12]); }
    L(b.r, n);
    var egg = L(b.r, [[.46, .12, .46, 0, .06, 0, c], [.64, .14, .64, 0, .18, 0, c], [.74, .16, .74, 0, .32, 0, c], [.74, .16, .74, 0, .46, 0, c], [.68, .14, .68, 0, .6, 0, c], [.58, .12, .58, 0, .72, 0, c], [.44, .1, .44, 0, .82, 0, c], [.28, .08, .28, 0, .9, 0, c],
      [.18, .16, .02, -.16, .36, -.375, j], [.13, .12, .02, .18, .6, -.345, j], [.11, .1, .02, .18, .32, -.375, j], [.12, .1, .02, -.1, .7, -.295, j], [.02, .18, .18, -.375, .42, .1, j], [.02, .14, .14, .375, .46, -.08, j], [.16, .16, .02, .08, .46, .375, j]], 0, .12, 0);
    var crack = L(b.r, [[.05, .2, .03, -.05, .78, -.36, 0x14443c, 0, 0, .5], [.05, .2, .03, .05, .68, -.36, 0x14443c, 0, 0, -.5], [.05, .2, .03, -.04, .56, -.385, 0x14443c, 0, 0, .5], [.05, .16, .03, .05, .46, -.385, 0x14443c, 0, 0, -.5]], 0, .12, 0);
    crack.visible = false;
    b.g.userData = { root: b.r, egg: egg, crack: crack, height: 1.3 };
    return b.g;
  }
  function moustache(K) {
    var b = base(K, 1.12), L = K.Ln, peau = 0xf2b98a, bleu = 0x27418f, or = 0xffcf4a, roux = 0xe0682a, noir = 0x241c2e, blanc = 0xfff6e6, rouge = 0xd23b3b;
    var lL = L(b.r, [[.24, .34, .26, 0, -.17, 0, blanc], [.28, .3, .36, 0, -.42, -.04, noir], [.3, .06, .3, 0, -.29, 0, or]], -.17, .57, 0), lR = L(b.r, [[.24, .34, .26, 0, -.17, 0, blanc], [.28, .3, .36, 0, -.42, -.04, noir], [.3, .06, .3, 0, -.29, 0, or]], .17, .57, 0);
    var body = L(b.r, [[.8, .74, .5, 0, .92, 0, bleu], [.34, .66, .04, 0, .92, -.25, blanc], [.82, .12, .58, 0, .66, 0, noir], [.16, .16, .04, 0, .66, -.29, or], [.06, .06, .03, -.26, 1.1, -.26, or], [.06, .06, .03, -.26, .9, -.26, or], [.06, .06, .03, .26, 1.1, -.26, or], [.06, .06, .03, .26, .9, -.26, or], [.86, .34, .52, 0, .5, .03, bleu], [.5, .12, .46, 0, 1.3, 0, rouge]]);
    var bras = function (x) { return L(b.r, [[.24, .46, .28, 0, -.2, 0, bleu], [.28, .12, .32, 0, -.4, 0, or], [.2, .18, .22, 0, -.53, 0, peau]], x, 1.22, 0); };
    var aL = bras(-.52), aR = bras(.52);
    var head = L(b.r, [[.62, .56, .54, 0, .28, 0, peau], [.16, .16, .14, 0, .24, -.32, 0xe89a72], [.64, .3, .3, 0, .2, .16, roux],
      [.34, .15, .12, -.2, .1, -.33, roux, 0, 0, .18], [.34, .15, .12, .2, .1, -.33, roux, 0, 0, -.18], [.2, .12, .1, -.44, .16, -.32, roux, 0, 0, -.5], [.2, .12, .1, .44, .16, -.32, roux, 0, 0, .5], [.1, .16, .09, -.53, .27, -.32, roux], [.1, .16, .09, .53, .27, -.32, roux],
      [.2, .05, .04, -.16, .5, -.29, roux, 0, 0, .12], [.2, .05, .04, .16, .5, -.29, roux, 0, 0, -.12],
      [1.02, .1, .84, 0, .6, 0, noir], [.98, .2, .1, 0, .7, -.4, noir], [.1, .2, .7, -.46, .7, 0, noir], [.1, .2, .7, .46, .7, 0, noir], [.6, .3, .54, 0, .76, .02, noir], [1, .05, .05, 0, .81, -.41, or], [.2, .2, .03, 0, .7, -.46, or], [.08, .34, .08, .34, .98, .1, rouge, -.3, 0, -.3]].concat(yeux(.15, .36, -.275, .85, 0x3a7ac8)), 0, 1.34, 0);
    b.g.userData = { root: b.r, body: body, head: head, armL: aL, armR: aR, legL: lL, legR: lR, height: 2.6 };
    return b.g;
  }
  function yeti(K, maman) {
    var b = base(K, maman ? 2.3 : 1), L = K.Ln, p = 0xf4f9ff, o = 0xd3e4f5, f = 0x8cc3ea, c = 0x7d6f9a;
    var lL = L(b.r, [[.24, .2, .26, 0, -.08, 0, p], [.28, .1, .38, 0, -.2, -.06, f]], -.17, .25, 0), lR = L(b.r, [[.24, .2, .26, 0, -.08, 0, p], [.28, .1, .38, 0, -.2, -.06, f]], .17, .25, 0);
    var body = L(b.r, [[.68, .52, .52, 0, .48, 0, p], [.42, .34, .04, 0, .46, -.27, o], [.76, .14, .58, 0, .3, 0, o]].concat(maman ? [[.5, .1, .05, 0, .7, -.27, 0xe77aa0]] : [[.62, .13, .54, 0, .74, 0, 0xe23f4e], [.14, .3, .05, .18, .58, -.29, 0xe23f4e], [.14, .05, .06, .18, .46, -.29, 0xffffff]]));
    var aL = L(b.r, [[.2, .42, .24, 0, -.16, 0, p], [.22, .12, .24, 0, -.38, 0, f]], -.42, .72, 0), aR = L(b.r, [[.2, .42, .24, 0, -.16, 0, p], [.22, .12, .24, 0, -.38, 0, f]], .42, .72, 0);
    var head = L(b.r, [[.78, .62, .6, 0, .3, 0, p], [.56, .4, .04, 0, .26, -.31, f], [.1, .07, .04, 0, .2, -.34, 0x41618f], [.2, .03, .03, 0, .1, -.34, 0x41618f], [.06, .07, .03, -.06, .07, -.345, 0xffffff],
      [.1, .06, .03, -.24, .15, -.335, 0xffa5bd], [.1, .06, .03, .24, .15, -.335, 0xffa5bd], [.3, .14, .3, 0, .66, 0, p], [.14, .16, .14, -.12, .68, -.1, o, 0, 0, .4], [.14, .16, .14, .12, .7, .05, o, 0, 0, -.4],
      [.1, .2, .1, -.36, .6, 0, c, 0, 0, .4], [.1, .2, .1, .36, .6, 0, c, 0, 0, -.4], [.12, .22, .2, -.42, .26, 0, o], [.12, .22, .2, .42, .26, 0, o]].concat(yeux(.16, .32, -.335, 1.1, 0x3a8ad0)), 0, .78, 0);
    b.g.userData = { root: b.r, body: body, head: head, armL: aL, armR: aR, legL: lL, legR: lR, height: maman ? 3.9 : 1.75 };
    return b.g;
  }
  function tente(K, col, col2) {
    var g = new K.Group(), p = [], n = 7;
    for (var i = 0; i < n; i++) { var k = i / (n - 1), w = 1.5 * (1 - k); p.push([.2, .42, 2.5, -w + .05, .18 + i * .34, 0, i % 2 ? col2 : col, 0, 0, -.6], [.2, .42, 2.5, w - .05, .18 + i * .34, 0, i % 2 ? col2 : col, 0, 0, .6]); }
    for (var j = 0; j < 6; j++) { var h = .2 + j * .36; p.push([2.7 * (1 - j / 6.3), .38, .1, 0, h, 1.2, 0x5a4632]); }
    p.push([2.6, .06, 2.4, 0, .03, 0, 0x7a5a3a], [.1, .5, .1, 0, 2.5, -1.2, 0x6a4a2a], [.4, .24, .04, .22, 2.65, -1.2, 0xffd34d]);
    K.Ln(g, p); return g;
  }
  function pancarte(K) {
    var g = new K.Group();
    K.Ln(g, [[.14, 1.7, .14, -.9, .85, 0, 0x6a4a2a], [.14, 1.7, .14, .9, .85, 0, 0x6a4a2a], [2.5, .8, .12, 0, 1.6, 0, 0x8a5c32], [2.6, .1, .16, 0, 2.02, 0, 0x5c3c20], [2.6, .1, .16, 0, 1.2, 0, 0x5c3c20]]);
    var t = K.label('Camp des Amis', '#ffe9a8', 1, 'rgba(0,0,0,0)'); t.position.set(0, 2.6, 0); g.add(t); return g;
  }
  function pierre(K) { var g = new K.Group(), s = new K.Group(); g.add(s); K.Ln(s, [[.44, .3, .4, 0, 0, 0, 0xff7a2e], [.3, .36, .3, .04, .04, .02, 0xffb347], [.2, .2, .44, -.08, 0, 0, 0xffe08a]]); g.add(K.beam(0xff9a3d, 7)); g.userData = { spin: s }; return g; }
  function piece(K) { var g = new K.Group(), s = new K.Group(); g.add(s); K.Ln(s, [[.5, .3, .1, 0, 0, 0, 0xffcf3a], [.3, .5, .1, 0, 0, 0, 0xffcf3a], [.42, .42, .09, 0, 0, 0, 0xffcf3a], [.1, .28, .13, 0, 0, 0, 0xfff0a8]]); g.add(K.beam(0xffe066, 7)); g.userData = { spin: s }; return g; }

  // ---------- textes ----------
  var HEROS = ['Léo', 'Maya', 'Nao', 'Zoé'], HCOL = ['#2f9aa2', '#e0553a', '#3a4f9a', '#c9792a'], HICO = ['🥽', '🤠', '🥷', '🔧'];
  var BLABLA = [
    ["J'ai déjà volé jusqu'à l'île Volcan. Enfin... presque jusqu'à l'île Volcan.", "L'avion est juste à côté. Plein gaz, et tire vers le haut !", "Quand tu tombes dans les nuages, souris. Ça fait plus aventurier."],
    ["J'ai une carte de toutes les îles. Elle est un peu mâchouillée. C'est Biscuit.", "Sous les nuages, il y a une grande île avec des villes entières !", "Un explorateur regarde toujours derrière les cascades."],
    ["Chut... je m'entraîne à être invisible. Tu me vois ? Zut.", "VORTAX est grand. Mais les grands font beaucoup de bruit.", "Un vrai ninja range sa chambre. Sans bruit."],
    ["J'ai construit un grille-pain qui vole. Il est parti avec les tartines.", "Les grilles s'ouvrent avec du calcul. Moi, je trouve ça génial.", "Il me manque juste un boulon pour réparer le monde."]
  ];
  var NARGUE = ["Des amis ? Ha ! J'en ai mangé de plus gros au petit déjeuner.", "Un campement ? J'espère que vous avez pris vos doudous.", "Riez, riez. Je vous attends au bout du portail."];

  function Amis(game, K) {
    this.game = game; this.K = K; this.t = 0; this.film = false; this.s = this.fresh();
    this.root = new K.Group(); game.scene.add(this.root);
    this.items = { oeuf: [], pirate: [] }; this.talk = 0; this.built = false; this.hint = 25; this.healT = 0;
    this.dom();
  }
  var P = Amis.prototype;
  P.fresh = function () { return { v: 1, oeuf: { stage: 0, got: [] }, pirate: { stage: 0, got: [] }, yeti: { stage: 0 }, bla: [0, 0, 0, 0] }; };
  P.serialize = function () { return JSON.parse(JSON.stringify(this.s)); };
  P.deserialize = function (d) { this.s = this.fresh(); if (d && d.v === 1) { for (var k in this.s) if (d[k]) this.s[k] = JSON.parse(JSON.stringify(d[k])); } this.sync(); };
  P.sol = function (x, z, haut, bas) { var y = this.game.world.topAt(x, z, haut == null ? 95 : haut, bas == null ? 60 : bas); return y < 0 ? null : y + 1; };

  P.dom = function () {
    if (typeof document === 'undefined') return;
    var st = document.createElement('style');
    st.textContent = '#am-dialog{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);width:min(660px,calc(100vw - 32px));background:rgba(255,250,240,.97);color:#2a2238;border:4px solid #2a2238;border-radius:18px;padding:12px 18px 14px;font-family:var(--text,sans-serif);font-weight:800;font-size:19px;line-height:1.35;box-shadow:0 6px 0 rgba(0,0,0,.3);z-index:7;pointer-events:none}#am-dialog b{display:block;font-family:var(--title,sans-serif);font-weight:400;font-size:21px;margin-bottom:3px;letter-spacing:.5px}#am-dialog.cache{display:none}@media(max-height:480px){#am-dialog{left:45%;bottom:84px;width:min(390px,calc(100vw - 440px));min-width:260px;font-size:14px;line-height:1.25;padding:7px 12px 9px;border-width:3px}#am-dialog b{font-size:17px}}';
    document.head.appendChild(st);
    this.dlg = document.createElement('div'); this.dlg.id = 'am-dialog'; this.dlg.className = 'cache'; document.body.appendChild(this.dlg);
  };

  P.build = function () {
    var self = this, K = this.K, g = this.game, C = { x: -12, z: 16 };
    this.built = true; this.camp = new K.Group(); this.root.add(this.camp);
    function pose(m, x, z, yaw, parent) { m.position.set(x, self.sol(x, z, 78, 70) || 76, z); m.rotation.y = yaw || 0; (parent || self.camp).add(m); return m; }
    pose(tente(K, 0xe0553a, 0xfff0dc), C.x - 4.5, C.z + 2.6, -.75); pose(tente(K, 0x2f9aa2, 0xfff0dc), C.x + 4, C.z + 3.4, .5);
    pose(pancarte(K), C.x + 7.4, C.z + 2.6, -.9);
    this.feu = pose(K.fire(), C.x, C.z, 0); this.feu.userData.setLit(1);
    this.npcs = [];
    function npc(o) { o.yaw0 = o.yaw; o.talkT = 0; pose(o.m, o.x, o.z, o.yaw, o.parent); o.y = o.m.position.y; o.mark = K.marker(); self.root.add(o.mark); self.npcs.push(o); return o; }
    var faceFeu = function (x, z) { return Math.atan2(-(C.x - x), -(C.z - z)); };
    [[2.3, .9], [-2.5, .4], [-.6, 2.6], [1.4, -2.3]].forEach(function (p, i) {
      var x = C.x + p[0], z = C.z + p[1]; npc({ id: 'h' + i, hero: i, nom: HEROS[i], ico: HICO[i], col: HCOL[i], pitch: [1.05, 1.25, 1.1, 1.35][i], m: K.hero(g.textures, i), h: 1.9, x: x, z: z, yaw: faceFeu(x, z) });
    });
    npc({ id: 'oeuf', nom: 'Un œuf mystérieux', ico: '🥚', col: '#1f9c8a', pitch: 2.2, m: oeuf(K), h: 1.4, x: C.x - 1.6, z: C.z - 2.6, yaw: 0 });
    npc({ id: 'pirate', nom: 'Capitaine Moustache', ico: '🏴‍☠️', col: '#27418f', pitch: .7, m: moustache(K), h: 2.75, x: C.x + 6.6, z: C.z - .6, yaw: -.6 });
    npc({ id: 'yeti', nom: 'Bébé Yéti', ico: '❄️', col: '#3a8ac8', pitch: 1.8, m: yeti(K, false), h: 1.8, x: C.x - 4.4, z: C.z - 1.6, yaw: -.4 });
    this.maman = yeti(K, true); var mx = -72.5, mz = 27.5; this.maman.position.set(mx, this.sol(mx, mz, 97, 80) || 90, mz); this.maman.rotation.y = -1.57; this.root.add(this.maman);
    this.pikou = pikou(K); this.root.add(this.pikou); this.pk = { x: 0, y: 0, z: 0, yaw: 0 };
    [[-24, -10], [0, -26], [18, 0]].forEach(function (p) { var m = pierre(K); pose(m, p[0] + .5, p[1] + .5, 0, self.root); self.items.oeuf.push(m); });
    [[-24, 2], [-6, -22], [14, -22], [24, 14], [6, 18]].forEach(function (p) { var m = piece(K); pose(m, p[0] + .5, p[1] + .5, 0, self.root); self.items.pirate.push(m); });
    this.by = {}; this.npcs.forEach(function (n) { self.by[n.id] = n; });
    this.sync();
  };

  P.heroVisible = function (pref) { var c = this.game.player.character || 0; return pref === c ? (pref + 2) % 4 : pref; };
  P.sync = function () {
    if (!this.built) return; var s = this.s, c = this.game.player.character || 0, self = this;
    this.npcs.forEach(function (n) { if (n.hero != null) n.m.visible = self.film || n.hero !== c; });
    this.by.oeuf.m.visible = this.film || s.oeuf.stage < 3; this.pikou.visible = this.film || s.oeuf.stage === 3;
    this.items.oeuf.forEach(function (m, i) { m.visible = s.oeuf.stage === 1 && s.oeuf.got.indexOf(i) < 0; });
    this.items.pirate.forEach(function (m, i) { m.visible = s.pirate.stage === 1 && s.pirate.got.indexOf(i) < 0; });
  };

  P.say = function (who, txt, dur) {
    var a = this.game.audio; if (a) a.play('villager', { pitch: who.pitch || 1 });
    who.talkT = 2.6; this.parle = who; this.talk = dur || 9;
    if (!this.dlg) return; this.dlg.innerHTML = ''; var b = document.createElement('b'), d = document.createElement('div');
    b.textContent = who.ico + ' ' + who.nom; b.style.color = who.col; d.textContent = this.K.tx(txt); this.dlg.append(b, d); this.dlg.classList.remove('cache');
  };
  P.demander = function (o) { this.fin(); this.game.riddles.ask(o); };
  P.fin = function () { this.talk = 0; this.parle = null; if (this.dlg) this.dlg.classList.add('cache'); };
  P.narguer = function () { var K = this.K, i = this.faites() - 1; this.game.later(7, function () { K.toast('👑 VORTAX : « ' + (NARGUE[i] || NARGUE[0]) + ' »', '#ff7a7a'); }); };
  P.faites = function () { var s = this.s; return (s.oeuf.stage === 3) + (s.pirate.stage === 3) + (s.yeti.stage === 3); };
  P.bravo = function (o) {
    var self = this, K = this.K; K.popup(o); if (this.game.audio) this.game.audio.play('victory'); this.sync();
    if (this.faites() === 3) this.game.later(6, function () { K.emit('medal', { id: 'camp-amis', title: 'La bande au complet', icon: '⛺', desc: 'Les 3 histoires du Camp des Amis' }); self.game.player.heal(999); });
    this.narguer(); this.game.saver && this.game.saver.save && this.game.saver.save();
  };

  P.parler = function (n) {
    var self = this, s = this.s, K = this.K, g = this.game, c = g.player.character || 0;
    if (n.id === 'oeuf') {
      var h = this.by['h' + this.heroVisible(1)];
      if (s.oeuf.stage === 0) { s.oeuf.stage = 1; this.say(h, "Regarde, un œuf ! On l'a trouvé ce matin, il est tout froid. Rapporte 3 PIERRES CHAUDES : elles brillent en orange sur l'île.", 14); K.toast('🥚 Mission : trouve les 3 pierres chaudes', '#ff9a3d'); }
      else if (s.oeuf.stage === 1) { var r = 3 - s.oeuf.got.length; this.say(h, 'Encore ' + r + (r > 1 ? ' pierres chaudes' : ' pierre chaude') + " ! Suis les rayons orange."); }
      else if (s.oeuf.stage === 2) this.demander({ title: "🥚 Le secret de l'œuf", intro: "Il faut la bonne chaleur ! Réponds juste à 2 calculs pour réchauffer l'œuf.", need: 2, cat: 'calcul', level: 1, onSuccess: function () { self.eclore(); } });
    } else if (n.id === 'pirate') {
      if (s.pirate.stage === 0) { s.pirate.stage = 1; this.say(n, "Mille sabords ! Le vent a retourné mon navire et mes 5 PIÈCES D'OR ont volé partout sur l'île. Ramène-les, moussaillon, et on partage !", 14); K.toast("🏴‍☠️ Mission : retrouve les 5 pièces d'or", '#ffe066'); }
      else if (s.pirate.stage === 1) { var q = 5 - s.pirate.got.length; this.say(n, 'Encore ' + q + (q > 1 ? ' pièces' : ' pièce') + ' ! Cherche les rayons jaunes. Ma moustache ne se trompe jamais.'); }
      else if (s.pirate.stage === 2) this.demander({ title: '🏴‍☠️ Le partage du trésor', intro: 'Un bon pirate sait compter ! Réponds juste à 2 calculs pour partager le trésor.', need: 2, cat: 'calcul', level: 1, onSuccess: function () { self.tresor(); } });
      else this.say(n, "Avec toi, moussaillon, on trouverait un trésor au fond d'un nuage !");
    } else if (n.id === 'yeti') {
      if (s.yeti.stage === 0) { s.yeti.stage = 1; this.say(n, "Snif... j'ai glissé de mon île en faisant de la luge. Tu me ramènes à ma maman ? Elle est sur l'ÎLE GLACÉE, au bout de la route blanche.", 14); K.toast("❄️ Mission : raccompagne Bébé Yéti sur l'Île Glacée", '#bfe8ff'); }
      else this.say(n, ["Brrr ! Enfin non, moi j'aime bien.", "C'est encore loin ? C'est encore loin ? C'est encore loin ?", "Maman fait les meilleures glaces. À la neige."][Math.floor(Math.random() * 3)], 5);
    } else if (n.hero != null) {
      var calc = c === 3 ? 2 : 3, i = n.hero;
      if (i === calc && s.bla[i] % 3 === 2) { s.bla[i]++; this.demander({ title: '🔧 Le défi de ' + n.nom, intro: 'Un petit calcul, juste pour le plaisir !', need: 1, cat: 'calcul', level: 1, onSuccess: function () { g.player.heal(999); self.say(n, 'Exact ! Tiens, ta vie est remplie à fond.', 5); } }); }
      else this.say(n, BLABLA[i][s.bla[i]++ % 3], 7);
    }
    this.sync();
  };
  P.eclore = function () {
    var s = this.s, o = this.by.oeuf, K = this.K; if (s.oeuf.stage === 3) return; s.oeuf.stage = 3;
    this.game.effects.burst(new K.V3(o.x, o.y + 1, o.z), [0x4fdcc4, 0xffd34d, 0xffffff], 60, 7, 1.2, .2);
    this.pk.x = o.x; this.pk.y = o.y + 1; this.pk.z = o.z;
    this.bravo({ title: 'PIKOU EST NÉ !', text: '🐉 Un bébé dragon te prend pour sa maman', sub: 'Il te suit partout et te soigne quand tu es blessé', color: '#4fdcc4', legendary: true });
  };
  P.tresor = function () {
    var s = this.s, p = this.game.player, v = this.K.blocs; if (s.pirate.stage === 3) return; s.pirate.stage = 3;
    p.build[v.DIAMOND] = (p.build[v.DIAMOND] || 0) + 40; if (!p.buildType) p.buildType = v.DIAMOND; this.K.emit('hud:items');
    this.bravo({ title: 'LE TRÉSOR EST PARTAGÉ !', text: '💎 40 blocs de diamant pour toi', sub: 'Touche [B] pour choisir tes blocs', color: '#ffd34d', legendary: true });
  };
  P.maison = function () {
    var s = this.s, q = this.game.skyQuests; if (s.yeti.stage === 3) return; s.yeti.stage = 3;
    q.Q.bonusHearts = (q.Q.bonusHearts || 0) + 1; q.applyHearts(); this.game.player.heal(999);
    this.game.effects.burst(new this.K.V3(this.maman.position.x, this.maman.position.y + 2, this.maman.position.z), [0xffffff, 0xbfe8ff, 0xff8fb0], 60, 7, 1.2, .2);
    this.bravo({ title: 'BÉBÉ YÉTI EST RENTRÉ !', text: '❤️ Un cœur en plus, offert par Maman Yéti', sub: 'Il a déjà repris sa luge...', color: '#bfe8ff', legendary: true });
  };

  P.animer = function (m, t, marche, parle) {
    var u = m.userData, w = sin(t * 11);
    if (u.legL && u.legR) { u.legL.rotation.x = marche ? w * .8 : 0; u.legR.rotation.x = marche ? -w * .8 : 0; }
    if (u.armL && u.armR) {
      u.armL.rotation.x = marche ? -w * .7 : 0; u.armR.rotation.x = marche ? w * .7 : 0;
      u.armL.rotation.z = parle ? -.7 - sin(t * 10) * .45 : -.1 - sin(t * 2) * .05; u.armR.rotation.z = parle === 2 ? .7 + sin(t * 10) * .45 : .1 + sin(t * 2) * .05;
    }
    if (u.head) u.head.rotation.z = sin(t * 1.7) * .06;
    if (u.wingL) { var a = sin(t * 16) * .7; u.wingL.rotation.z = -a; u.wingR.rotation.z = a; }
    if (u.tail) u.tail.rotation.y = sin(t * 5) * .4;
    if (u.root) u.root.position.y = marche ? Math.abs(w) * .07 : Math.abs(sin(t * 2)) * .025;
  };

  P.update = function (dt) {
    var g = this.game, pl = g.player, p = pl.pos, I = this.K.I, self = this, s = this.s;
    if (!this.built) { if (I.world !== 'iles') return; this.build(); }
    this.t += dt; var t = this.t;
    if (this.film) { this.root.visible = true; return; }
    if (this.cPrec !== pl.character) { this.cPrec = pl.character; this.sync(); }
    this.root.visible = I.world === 'iles';
    if (this.talk > 0) { this.talk -= dt; var w = this.parle; if (this.talk <= 0 || !w || I.world !== 'iles' || Math.hypot(p.x - w.m.position.x, p.z - w.m.position.z) > 9) this.fin(); }
    if (I.world !== 'iles') return;
    var loin = Math.hypot(p.x + 12, p.z - 16) > 90 || Math.abs(p.y - 76) > 45; this.camp.visible = !loin;

    if (!loin) {
      this.feu.userData.animate(t, dt);
      if (this.hint > 0 && this.faites() === 0 && !s.oeuf.stage && !s.pirate.stage && !s.yeti.stage) { this.hint -= dt; if (this.hint <= 0) this.K.toast("⛺ Des amis t'attendent au Camp, à côté de l'avion !", '#ffe066'); }
      var pres = null, dmin = 3;
      this.npcs.forEach(function (n) {
        var m = n.m; n.talkT = Math.max(0, n.talkT - dt); if (!m.visible) { n.mark.visible = false; return; }
        var d = Math.hypot(p.x - m.position.x, p.z - m.position.z), suit = n.id === 'yeti' && s.yeti.stage === 1, st = s[n.id] && s[n.id].stage, k = st === 0 ? '!' : st === 2 ? '?' : null;
        n.mark.userData.set(k); if (k) n.mark.position.set(m.position.x, m.position.y + n.h + .5 + sin(t * 3) * .1, m.position.z);
        if (n.id === 'oeuf') { var u = m.userData; u.crack.visible = s.oeuf.stage === 2; u.egg.rotation.z = u.crack.rotation.z = s.oeuf.stage === 2 ? sin(t * 18) * .07 : Math.max(0, sin(t * 1.3) - .9) * sin(t * 30) * .8; }
        else if (!suit) {
          var v = (d < 8 ? Math.atan2(-(p.x - m.position.x), -(p.z - m.position.z)) : n.yaw0) - m.rotation.y; m.rotation.y += Math.atan2(sin(v), cos(v)) * Math.min(1, dt * 5);
          self.animer(m, t + (n.hero || 0) * 1.3, false, n.talkT > 0 ? 1 : 0);
        }
        if (d < dmin && Math.abs(p.y - m.position.y) < 2.5 && !suit) { dmin = d; pres = n; }
      });
      if (pres && !pl.vehicle && !(g.vehicles.nearest && g.vehicles.nearest()) && g.skyQuests.pressE((pres.id === 'oeuf' ? "regarder l'œuf " : 'parler à ' + pres.nom + ' ') + pres.ico)) this.parler(pres);
    }
    // objets à ramasser
    [['oeuf', 3, '🔥 Pierre chaude ', "🥚 Les 3 pierres chaudes ! Retourne vite voir l'œuf", '#ff9a3d'], ['pirate', 5, '🪙 Pièce ', '🪙 Les 5 pièces ! Retourne voir Capitaine Moustache', '#ffe066']].forEach(function (q) {
      var e = s[q[0]]; if (e.stage !== 1) return;
      self.items[q[0]].forEach(function (m, i) {
        if (!m.visible) return; var sp = m.userData.spin; sp.rotation.y = t * 2.2; sp.position.y = .9 + sin(t * 2.5 + i) * .14;
        if (Math.hypot(p.x - m.position.x, p.z - m.position.z) < 1.5 && Math.abs(p.y - m.position.y) < 2.4) {
          e.got.push(i); m.visible = false; g.effects.burst(new self.K.V3(m.position.x, m.position.y + 1, m.position.z), [0xffe08a, 0xff9a3d, 0xffffff], 18, 4, .6, .14); if (g.audio) g.audio.play('pickup');
          if (e.got.length >= q[1]) { e.stage = 2; self.K.toast(q[3], q[4], true); } else self.K.toast(q[2] + e.got.length + '/' + q[1], q[4]);
        }
      });
    });
    // Bébé Yéti : suit le joueur, puis retrouve sa maman
    var y = this.by.yeti, ym = y.m, M = this.maman.position;
    this.animer(this.maman, t * .6, false, s.yeti.stage === 3 && Math.hypot(p.x - M.x, p.z - M.z) < 14 ? 2 : 0);
    if (s.yeti.stage === 1) {
      ym.visible = !pl.vehicle; if (ym.parent !== this.root) this.root.add(ym);
      var tx = p.x + sin(pl.yaw) * 1.8 + cos(pl.yaw) * .9, tz = p.z + cos(pl.yaw) * 1.8 - sin(pl.yaw) * .9, dx = tx - ym.position.x, dz = tz - ym.position.z, D = Math.hypot(dx, dz), va = D > .5;
      if (D > 18 || Math.abs(p.y - ym.position.y) > 8 || pl.vehicle) ym.position.set(tx, p.y, tz);
      else if (va) { var vit = Math.min(D, Math.min(11, 2 + D * 2) * dt); ym.position.x += dx / D * vit; ym.position.z += dz / D * vit; }
      var sol = this.sol(ym.position.x, ym.position.z, ym.position.y + 2, ym.position.y - 6); if (sol == null) sol = p.y; ym.position.y += (sol - ym.position.y) * Math.min(1, dt * 12);
      var a = va ? Math.atan2(-dx, -dz) : Math.atan2(-(p.x - ym.position.x), -(p.z - ym.position.z)), da = a - ym.rotation.y; ym.rotation.y += Math.atan2(sin(da), cos(da)) * Math.min(1, dt * 8);
      this.animer(ym, t, va, y.talkT > 0 ? 1 : 0);
      if (!pl.vehicle && Math.hypot(p.x - M.x, p.z - M.z) < 7 && Math.abs(p.y - M.y) < 5) this.maison();
    }
    if (s.yeti.stage === 3) { ym.visible = true; if (ym.parent !== this.root) this.root.add(ym); var an = t * .9; ym.position.set(M.x + 2.2 + cos(an) * .9, M.y, M.z + sin(an) * .9); ym.position.y = this.sol(ym.position.x, ym.position.z, M.y + 3, M.y - 4) || M.y; ym.rotation.y = -an + Math.PI; this.animer(ym, t, true, 0); }
    // Pikou vole à côté du joueur
    if (s.oeuf.stage === 3) {
      var k = this.pk, P2 = this.pikou; P2.visible = !pl.vehicle;
      var gx = p.x - cos(pl.yaw) * 1.8 - sin(pl.yaw) * 1.9, gz = p.z + sin(pl.yaw) * 1.8 - cos(pl.yaw) * 1.9, gy = p.y + 1 + sin(t * 2.4) * .15, e = Math.min(1, dt * 4);
      if (Math.hypot(gx - k.x, gy - k.y, gz - k.z) > 25) { k.x = gx; k.y = gy; k.z = gz; }
      k.x += (gx - k.x) * e; k.y += (gy - k.y) * e; k.z += (gz - k.z) * e; var dy = pl.yaw - k.yaw; k.yaw += Math.atan2(sin(dy), cos(dy)) * e;
      P2.position.set(k.x, k.y, k.z); P2.rotation.y = k.yaw; this.animer(P2, t, false, 0);
      this.healT -= dt; if (this.healT <= 0 && pl.hp > 0 && pl.hp < 50) { this.healT = 20; pl.heal(25); this.K.toast('🐉 Pikou te fait un câlin : +25 de vie', '#4fdcc4'); g.effects.burst(new this.K.V3(k.x, k.y + .6, k.z), [0x4fdcc4, 0xff8fb0], 14, 3, .7, .12); }
    }
  };
  Amis.modeles = { pikou: pikou, oeuf: oeuf, moustache: moustache, yeti: yeti, tente: tente };
  window.MCAmis = Amis;
})();
