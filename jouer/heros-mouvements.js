/* MEGA CHOOPS - les mouvements des personnages (décembre 2026). Suite de heros-vivants.js et heros-corps.js.
   Tout est calculé à chaque image d'après ce que fait le personnage : la foulée avance de la vraie distance parcourue,
   le bassin se règle sur le pied posé, les deux mains tiennent vraiment l'arme. Les règles du jeu ne changent pas. */
(function () {
  'use strict';
  var M = window.MCHeros; if (!M) return;
  var _ = M._, REG = M.REG, IX = M.IX, OS = M.OS, NB = _.NB, TX = _.TX, qm = _.qm, qc = _.qc, qe = _.qe, qv = _.qv, qs = _.qs, qb = _.qb, vx = _.vx, vn = _.vn, va = _.va, vd = _.vd, vm = _.vm, borne = _.borne, mix = _.mix, doux = _.doux, vers = _.vers, tourAng = _.tourAng, tel = _.tel;
  var PI = Math.PI, RAD = PI / 180, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, sqrt = Math.sqrt, K, KA, game, PL, I, horloge = 0;

  /* =============================== le squelette en marche =============================== */
  function Squelette(ech) {
    this.S = ech || 1; this.q = []; this.p = []; this.wq = []; this.wp = []; this.sy = []; for (var i = 0; i < NB; i++) { var o = OS[i], r = o.p < 0 ? o.r : [o.r[0] - OS[o.p].r[0], o.r[1] - OS[o.p].r[1], o.r[2] - OS[o.p].r[2]]; this.q.push([0, 0, 0, 1]); this.p.push(r.slice()); this.wq.push([0, 0, 0, 1]); this.wp.push([0, 0, 0]); this.sy.push(1); }
    this.t = new Float32Array(TX * TX * 4); this.tex = new K.Data(this.t, TX, TX, 1023, 1015); this.tex.needsUpdate = true;
    var moi = this, id = new K.Mat4(); this.sk = { boneTexture: this.tex, boneMatrices: this.t, bones: [], update: function () { }, computeBoneTexture: function () { return moi.sk; }, dispose: function () { } }; this.id = id;
  }
  Squelette.prototype = {
    un: function (i) { var o = OS[i].p; if (o < 0) { this.wp[i] = this.p[i].slice(); this.wq[i] = this.q[i].slice(); } else { this.wp[i] = va(this.wp[o], qv(this.wq[o], this.p[i])); qm(this.wq[o], this.q[i], this.wq[i]); } },
    fk: function (de) { for (var i = de || 0; i < NB; i++) this.un(i); },
    // oriente l'os i pour que sa rotation dans le personnage soit w
    vise: function (i, w, k) { var l = qm(qc(this.wq[OS[i].p]), w); this.q[i] = k == null || k >= 1 ? l : qs(this.q[i], l, k); this.un(i); },
    envoie: function () {
      var t = this.t, S = this.S; for (var i = 0; i < NB; i++) {
        var q = this.wq[i], p = this.wp[i], r = OS[i].r, x = q[0], y = q[1], z = q[2], w = q[3], s = this.sy[i], j = i * 16, a = 1 - 2 * (y * y + z * z), b = 2 * (x * y + z * w), c = 2 * (x * z - y * w), d = 2 * (x * y - z * w) * s, e = (1 - 2 * (x * x + z * z)) * s, f = 2 * (y * z + x * w) * s, g = 2 * (x * z + y * w), h = 2 * (y * z - x * w), l = 1 - 2 * (x * x + y * y);
        t[j] = a * S; t[j + 1] = b * S; t[j + 2] = c * S; t[j + 3] = 0; t[j + 4] = d * S; t[j + 5] = e * S; t[j + 6] = f * S; t[j + 7] = 0; t[j + 8] = g * S; t[j + 9] = h * S; t[j + 10] = l * S; t[j + 11] = 0;
        t[j + 12] = (p[0] - a * r[0] - d * r[1] - g * r[2]) * S; t[j + 13] = (p[1] - b * r[0] - e * r[1] - h * r[2]) * S; t[j + 14] = (p[2] - c * r[0] - f * r[1] - l * r[2]) * S; t[j + 15] = 1;
      } this.tex.needsUpdate = true;
    },
    // matrice d'un os, pour y accrocher un objet dessiné dans l'ancien repère
    mat: function (i, m) { m.fromArray(this.t, i * 16); return m; },
    maille: function (piece) { var me = new K.Mesh(piece.geo, piece.mat); me.isSkinnedMesh = true; me.skeleton = this.sk; me.bindMode = 'attached'; me.bindMatrix = this.id; me.bindMatrixInverse = this.id; me.castShadow = true; me.userData.mcAv = 1; return me; }
  };
  // une main (ou un pied) va à un endroit précis : a, b = les deux os ; T = but ; pole = côté du coude
  function ik(s, a, b, T, pole, k, la, lb) {
    var P = s.wp[OS[a].p], S0 = va(P, qv(s.wq[OS[a].p], s.p[a])), d = va(T, S0, -1), l = sqrt(vd(d, d)), m = (la + lb) * .998; d = vn(d); if (l > m) l = m; l = max(l, abs(la - lb) + .02);
    var x = (la * la - lb * lb + l * l) / (2 * l), h = sqrt(max(0, la * la - x * x)), e = va(pole, d, -vd(pole, d)); e = vn(e); var u = vn(va([d[0] * x, d[1] * x, d[2] * x], e, h)), E = va(S0, u, la), F = va(S0, d, l), v = vn(va(F, E, -1)), n = vn(vx(e, d));
    function rep(dir) { var Y = [-dir[0], -dir[1], -dir[2]], Z = vn(vx(n, Y)); return qb(vn(vx(Y, Z)), Y, Z); }
    s.vise(a, rep(u), k); s.vise(b, rep(v), k); return F;
  }

  /* =============================== la foulée : courbes d'une vraie marche et d'une vraie course (degrés) =============================== */
  function courbe(pts) { return function (t) { t = t - Math.floor(t); var i = 0, n = pts.length; while (i < n - 1 && pts[i + 1][0] <= t) i++; var a = pts[i], b = pts[(i + 1) % n], c = pts[(i + 2) % n], z = pts[(i + n - 1) % n], tb = b[0] <= a[0] ? b[0] + 1 : b[0], u = (t - a[0]) / (tb - a[0]); return .5 * (2 * a[1] + (b[1] - z[1]) * u + (2 * z[1] - 5 * a[1] + 4 * b[1] - c[1]) * u * u + (3 * a[1] - z[1] - 3 * b[1] + c[1]) * u * u * u); }; }
  var MARCHE = { h: courbe([[0, 27], [.12, 23], [.25, 11], [.38, -3], [.5, -12], [.6, -6], [.72, 15], [.84, 29], [.93, 30]]), g: courbe([[0, 5], [.12, 17], [.25, 13], [.38, 6], [.5, 13], [.6, 36], [.72, 61], [.84, 40], [.93, 9]]), c: courbe([[0, 2], [.08, -6], [.25, 5], [.42, 10], [.54, -6], [.62, -17], [.74, -2], [.86, 4]]) };
  var COURSE = { h: courbe([[0, 38], [.1, 30], [.2, 14], [.3, -6], [.4, -20], [.5, -17], [.6, 6], [.7, 36], [.8, 56], [.9, 52]]), g: courbe([[0, 20], [.1, 38], [.2, 42], [.3, 28], [.4, 16], [.5, 46], [.6, 92], [.7, 112], [.8, 88], [.9, 40]]), c: courbe([[0, 4], [.1, 16], [.2, 24], [.3, 6], [.4, -24], [.5, -24], [.6, -8], [.7, 2], [.85, 6]]) };

  /* =============================== un personnage vivant =============================== */
  var A0 = NB * 3;
  function Vivant(m, genre, ech) {
    this.m = m; this.genre = genre; this.s = new Squelette(ech); this.but = new Float32Array(A0); this.ang = new Float32Array(A0); this.mailles = []; this.noeuds = {}; this.ph = Math.random(); this.t = Math.random() * 20;
    this.v = 0; this.hanche = 0; this.sens = 1; this.air = 0; this.ecrase = 0; this.ecV = 0; this.vise = 0; this.vy = 0; this.pen = [0, 0]; this.lacet = null; this.pasT = 0; this.coup = 1; this.arme = 0; this.chg = 1; this.kD = 0; this.kG = 0; this.regard = [0, 0]; this.regT = 1; this.clin = 2; this.clinK = 0; this.queue = [0, 0, 0, 0]; this.bas = 0; this.assis = 0; this.haut = 0; this.recul = 0; this.poing = [0, 0]; this.pos = null; this.vit = [0, 0, 0]; this.yawP = 0; this.neuf = true; this.bouche = 0; this.nage = 0; this.plane = 0; this.sourc = 0;
  }
  Vivant.prototype.noeud = function (n) { var g = this.noeuds[n]; if (!g) { g = this.noeuds[n] = new K.Group(); g.matrixAutoUpdate = false; g.userData.mcNoeud = 1; this.m.add(g); } return g; };
  Vivant.prototype.libere = function () { this.mailles.forEach(function (x) { if (x.parent) x.parent.remove(x); x.geometry.dispose(); }); this.mailles = []; };
  Vivant.prototype.habille = function (F, garde) { var moi = this; this.libere(); M.pieces(F, garde).forEach(function (p) { var x = moi.s.maille(p); x.frustumCulled = false; moi.m.add(x); moi.mailles.push(x); }); };

  // S : ce que fait le personnage. Voir etatJoueur() et etatPnj()
  Vivant.prototype.bouge = function (S, dt) {
    var a = this.but, s = this.s, i, moi = this, tt = this.t += dt, T = tt; dt = min(dt, .05); if (dt <= 0) dt = 1e-4;
    function R(n, x, y, z) { var j = IX[n] * 3; a[j] = x; a[j + 1] = y || 0; a[j + 2] = z || 0; }
    function P(n, x, y, z) { var j = IX[n] * 3; a[j] += x; a[j + 1] += y || 0; a[j + 2] += z || 0; }
    a.fill(0);
    /* --- vitesse dans le repère du personnage --- */
    var cy = cos(S.yaw), sy = sin(S.yaw), av = -(S.vx * sy + S.vz * cy), co = S.vx * cy - S.vz * sy, v = sqrt(av * av + co * co) / s.S; if (this.neuf) { this.lacet = S.yaw; this.yawP = S.yaw; }
    this.v += (v - this.v) * vers(dt, 14); v = this.v; var bouge = doux(.15, .7, v), course = doux(2.3, 4.2, v), sprint = doux(6.8, 9.4, v), sol = S.sol && !S.assis && !S.nage;
    this.air += ((sol || S.assis || S.nage ? 0 : 1) - this.air) * vers(dt, sol ? 20 : 11); var air = this.air; this.plane += ((S.plane ? 1 : 0) - this.plane) * vers(dt, 7); this.nage += ((S.nage ? 1 : 0) - this.nage) * vers(dt, 6);
    /* --- les hanches se tournent vers où l'on va, le buste reste face au regard --- */
    var dir = v > .4 ? Math.atan2(-co, av) : 0, arr = abs(dir) > (this.sens < 0 ? 1.45 : 1.85); if (arr) dir -= Math.sign(dir) * PI; this.sens = arr ? -1 : 1; this.hanche += (dir * .88 * bouge - this.hanche) * vers(dt, 10);
    var dy = tourAng(S.yaw - this.yawP) / dt; this.yawP = S.yaw; this.vir = mix(this.vir || 0, borne(dy, -6, 6), vers(dt, 9));
    // à l'arrêt, les pieds restent plantés puis font un petit pas quand le corps a trop tourné
    var ec = tourAng(S.yaw - this.lacet); if (bouge > .3 || !sol) { this.lacet = S.yaw; ec = 0; this.pasT = 0; } else { if (abs(ec) > .75 || this.pasT > 0 && abs(ec) > .06) { this.pasT = 1; this.lacet += borne(ec, -1, 1) * min(1, dt * 9); if (abs(ec) > 1.5) this.lacet = S.yaw - Math.sign(ec) * 1.5; } else this.pasT = 0; ec = tourAng(S.yaw - this.lacet); }
    this.pas = mix(this.pas || 0, this.pasT, vers(dt, 12));
    var H = this.hanche - ec;
    /* --- avancer dans la foulée : la distance parcourue commande, donc les pieds ne glissent pas --- */
    var long_ = mix(.55 + .52 * v, 1.32 + .235 * v, course), f = v / max(.6, long_); this.ph += (f * this.sens * bouge + this.pas * 1.7) * dt; var ph = this.ph - Math.floor(this.ph), ampl = bouge * mix(borne(.5 + v * .28, .5, 1), mix(.80, 1.12, sprint), course), B = [0, 0];
    var gun = S.gun && !S.assis && !S.nage, visee = this.vise;
    /* --- jambes --- */
    ['G', 'D'].forEach(function (k, n) {
      var c = n ? 1 : -1, p = ph + n * .5, h = mix(MARCHE.h(p), COURSE.h(p), course), g = mix(MARCHE.g(p), COURSE.g(p), course), ch = mix(MARCHE.c(p), COURSE.c(p), course), z, x;
      h = mix(8, h, ampl) * RAD; g = mix(12, g, min(1, ampl * 1.02)) * RAD; ch = ch * ampl * RAD;
      // à l'arrêt : poids sur une jambe, genoux souples ; en visée : un pied devant l'autre
      var repos = 1 - bouge, bal = sin(T * .55) * .5, st = visee * repos, ah = mix((n ? .05 : .10) + bal * c * .03, n ? -.13 : .40, st), ag = mix(.10 + max(0, bal * c) * .12, n ? .20 : .52, st);
      h = mix(ah, h, bouge); g = mix(ag, g, bouge); ch = mix(ag - ah, ch, bouge); // pied à plat
      var pt = max(0, sin((ph * 2 + n) * PI)) * moi.pas * repos; h += pt * .42; g += pt * .75; ch += pt * .33;
      // en l'air : on groupe en montant, on tend les jambes en descendant
      var mo = doux(-4, 5, S.vy), ha = mix(n ? .12 : .42, n ? .10 : .95, mo) + .05 * sin(T * 5 + n * 2), ga = mix(n ? .55 : .75, n ? .95 : 1.35, mo); ha = mix(ha, n ? -.22 : -.08, moi.plane); ga = mix(ga, n ? .55 : .28, moi.plane); h = mix(h, ha, air); g = mix(g, ga, air); ch = mix(ch, -.38, air);
      // dans l'eau : battements
      if (moi.nage > .01) { var bt = sin(T * (5 + v * .6) + n * PI) * (.22 + min(.2, v * .05)); h = mix(h, -.05 + bt, moi.nage); g = mix(g, .28 - bt * .7, moi.nage); ch = mix(ch, -.75, moi.nage); }
      // amorti à la réception
      h += moi.ecrase * .95; g += moi.ecrase * 1.8; ch += moi.ecrase * .85;
      z = c * mix(.05 + .03 * st, .015, bouge); x = (n ? -.12 : .1) * repos - c * .06;
      if (S.assis) { h = S.debout ? .06 : 1.42; g = S.debout ? .12 : S.selle ? 1.2 : 1.12; ch = S.debout ? .06 : .1; z = S.selle ? c * .42 : c * .09; x = 0; }
      if (S.pas_ != null) { h = S.pas_ * -c; g = max(0, -S.pas_ * -c) * .5 + .1; ch = 0; }
      R('cuisse' + k, h, x, z); R('tibia' + k, -g, 0, -z * .35); R('pied' + k, ch, -c * .08 * repos, -z * .5); R('orteils' + k, max(0, -ch) * 1.05 * (1 - air) * bouge, 0, 0); B[n] = h;
    });
    /* --- bassin et dos : inclinaison, torsion opposée, balancement --- */
    var w2 = sin(ph * 2 * PI), w4 = cos(ph * 4 * PI), penche = -(mix(.05, .21, course) + sprint * .23) * bouge * this.sens * (1 - air * .7), resp = sin(T * 1.7) * (1 - bouge * .6);
    var ax = (av - (this.avA == null ? av : this.avA)) / dt; this.avA = av; this.pen[0] += (borne(-ax * .006, -.22, .2) - this.pen[0]) * vers(dt, 6); this.pen[1] += (borne(this.vir * v * .012, -.2, .2) - this.pen[1]) * vers(dt, 7);
    var tw = cos(ph * 2 * PI) * mix(.10, .17, course) * bouge, roul = w2 * mix(.05, .035, course) * bouge;
    R('bassin', penche * .45 + this.pen[0] * .5, H + tw, roul + this.pen[1] * .5 + sin(T * .55) * .02 * (1 - bouge));
    R('ventre', penche * .3 + this.pen[0] * .3 - this.ecrase * .45, -H * .4 - tw * 1.1, -roul * .9 + this.pen[1] * .3);
    R('torse', penche * .25 + resp * .012 - this.ecrase * .3, -H * .6 - tw * 1.0, -roul * .4 - sin(T * .55) * .02 * (1 - bouge));
    var clR = resp * .02; R('clavG', 0, 0, -clR); R('clavD', 0, 0, clR);
    /* --- regard --- */
    this.regT -= dt; if (this.regT <= 0) { this.regT = 1.4 + Math.random() * 3; this.regBut = Math.random() < .45 || S.vif ? [0, 0] : [(Math.random() - .5) * .9, (Math.random() - .5) * .2]; } var rb = this.regBut || [0, 0], cal = (1 - bouge) * (1 - visee) * (S.fixe ? 0 : 1); this.regard[0] += (rb[0] * cal - this.regard[0]) * vers(dt, 5); this.regard[1] += (rb[1] * cal - this.regard[1]) * vers(dt, 5);
    var pit = borne(S.pitch || 0, -1.1, 1.1); R('cou', pit * .22 - penche * .35, this.regard[0] * .35 + (S.teteY || 0) * .4, 0); R('tete', pit * .36 - penche * .45 - this.pen[0] * .5 + (S.teteX || 0) + this.regard[1], this.regard[0] * .5 + borne(this.vir * .05, -.25, .25) + (S.teteY || 0) * .6, -this.pen[1] * .5 + (S.teteZ || 0));
    P('ventre', pit * .10 * (gun ? 1.6 : 1)); P('torse', pit * .12 * (gun ? 1.6 : 1));
    /* --- bras au naturel : à l'opposé des jambes --- */
    var el = mix(mix(.20, .34, ampl), 1.62, course), am = mix(1.0, 1.18, course) * bouge;
    [['G', -1, B[1]], ['D', 1, B[0]]].forEach(function (q) { var k = q[0], c = q[1], b = (q[2] - mix(.19, .46, course)) * am * .95, e = el + b * mix(.35, .55, course) + resp * .02; R('bras' + k, b + .04 - course * .12, c * -.12 * course, c * (.13 + .07 * course)); R('av' + k, max(.12, e), c * .3 * course, -c * .04); R('main' + k, 0, 0, c * -.06); });
    if (air > .01) { var ou = mix(.75, 1.15, doux(2, -8, S.vy)) + sin(T * 7) * .06; [['G', -1], ['D', 1]].forEach(function (q) { var k = q[0], c = q[1], pl = moi.plane, j = IX['bras' + k] * 3, e = IX['av' + k] * 3; a[j] = mix(a[j], mix(.25 + (c < 0 ? .5 : 0) * doux(0, 5, S.vy), -.2, pl), air); a[j + 2] = mix(a[j + 2], c * mix(ou, 1.32 + sin(T * 2.4) * .06, pl), air); a[e] = mix(a[e], mix(.75, .22, pl), air); }); }
    if (this.nage > .01) { [['G', -1], ['D', 1]].forEach(function (q) { var k = q[0], c = q[1], c0 = sin(T * 2.7), j = IX['bras' + k] * 3, e = IX['av' + k] * 3; a[j] = mix(a[j], 1.5 + c0 * .75, moi.nage); a[j + 2] = mix(a[j + 2], c * (.55 - c0 * .45), moi.nage); a[e] = mix(a[e], .55 + max(0, -c0) * .7, moi.nage); });
      // la nage : le corps se couche dans l'eau et les bras tournent l'un après l'autre (crawl) ; à l'arrêt, on flotte presque debout
      var al = moi.allonge = mix(moi.allonge || 0, bouge * doux(.3, 1.6, v), vers(dt, 4)), cou = mix(.22, 1.32, al) * moi.nage, plo = S.surface ? 0 : borne(S.pitch || 0, -1.1, 1.1) * al * moi.nage; moi.brasse = (moi.brasse || 0) + dt * (3.2 + v * .55);
      P('bassin', -cou + plo, 0, sin(moi.brasse) * .16 * al * moi.nage); P('cou', cou * .42); P('tete', cou * .46);
      if (al > .02) [['G', 0], ['D', PI]].forEach(function (q) { var k = q[0], f = moi.brasse + q[1], j = IX['bras' + k] * 3, e = IX['av' + k] * 3, w = al * moi.nage, dehors = max(0, sin(f)); a[j] = mix(a[j], 1.45 + 1.5 * cos(f), w); a[j + 2] = mix(a[j + 2], (k === 'G' ? -1 : 1) * (.12 + dehors * .5), w); a[e] = mix(a[e], .2 + dehors * 1.0, w); });
    } else moi.allonge = 0;
    if (S.assis) { [['G', -1], ['D', 1]].forEach(function (q) { var k = q[0], c = q[1]; R('bras' + k, .78 + sin(T * 3) * .015 + (S.braque || 0) * c * .16, 0, c * -.02); R('av' + k, .72 - (S.braque || 0) * c * .2, c * .2, 0); }); R('bassin', .06, 0, 0); R('ventre', .02 + (S.braque || 0) * 0, 0, (S.braque || 0) * -.08); R('torse', -.06, 0, (S.braque || 0) * -.06); }
    if (S.assis && (S.selle === 'moto' || S.selle === 'panier')) this.moto(S, R, T);
    if (S.surf) S.surf.attitude(R, T); // debout ou allongé sur la planche (surf.js)
    var doigt = [.34, .42]; // repos : doigts un peu pliés
    /* --- un outil ou une épée dans la main droite --- */
    this.outil = mix(this.outil || 0, S.outil && !S.assis ? 1 : 0, vers(dt, 14)); if (this.outil > .01) { var o = this.outil, jb = IX.brasD * 3, ja = IX.avD * 3, bb = (B[0] - .25) * am * .35; a[jb] = mix(a[jb], .12 + bb, o * (1 - air * .6)); a[jb + 2] = mix(a[jb + 2], .17, o * (1 - air * .6)); a[ja] = mix(a[ja], 1.12 + bb * .4, o); doigt[1] = mix(.42, 1.25, o); }
    // le coup : on arme, on frappe avec tout le corps, on revient
    if (S.frappe && this.coup >= .55) this.coup = 0; if (this.coup < 1) {
      this.coup = min(1, this.coup + dt / (S.creuse ? .36 : .42)); var c = this.coup, pr = doux(0, .28, c) * (1 - doux(.30, .5, c)), fr = doux(.30, .48, c) * (1 - doux(.62, 1, c)), en = max(pr, fr); jb = IX.brasD * 3; ja = IX.avD * 3;
      a[jb] = mix(a[jb], pr * 2.55 + fr * .72, en); a[jb + 2] = mix(a[jb + 2], pr * .35 - fr * .22, en); a[ja] = mix(a[ja], pr * 1.65 + fr * .28, en); a[IX.mainD * 3] += pr * .35 - fr * .5; P('ventre', -fr * .26 + pr * .10, (pr * -.22 + fr * .34)); P('torse', -fr * .30 + pr * .12, (pr * -.34 + fr * .46)); P('cou', fr * .1, -(pr * -.2 + fr * .3)); P('tete', fr * .12, -(pr * -.3 + fr * .4)); jb = IX.brasG * 3; a[jb] += pr * .5 - fr * .3; a[jb + 2] -= pr * .35; a[IX.avG * 3] += pr * .4; }
    /* --- gestes des personnages du décor --- */
    if (S.bras) S.bras.forEach(function (g, n) { if (!g) return; var k = n ? 'D' : 'G', c = n ? 1 : -1, w = g.k == null ? 1 : g.k, j = IX['bras' + k] * 3, e = IX['av' + k] * 3; a[j] = mix(a[j], g.x, w); a[j + 1] = mix(a[j + 1], 0, w); a[j + 2] = mix(a[j + 2], g.z, w); a[e] = mix(a[e], g.coude, w); a[e + 1] = mix(a[e + 1], g.vrille || 0, w); doigt[n] = mix(doigt[n], g.doigt == null ? .15 : g.doigt, w); });

    /* --- lisser, puis poser les os --- */
    var kl = this.neuf ? 1 : vers(dt, mix(26, 60, bouge * (1 - air))); for (i = 0; i < A0; i++) { this.ang[i] += (a[i] - this.ang[i]) * kl; } for (i = 0; i < NB; i++) qe(this.ang[i * 3], this.ang[i * 3 + 1], this.ang[i * 3 + 2], s.q[i]);
    /* --- hauteur du bassin : le pied le plus bas touche le sol --- */
    s.p[0][0] = -sin(T * .55) * .022 * (1 - bouge) * (S.assis ? 0 : 1); s.p[0][1] = OS[0].r[1]; s.p[0][2] = 0; s.fk();
    if (S.assis) this.haut = (S.surf ? S.surf.pose.haut : .84) - OS[0].r[1]; else {
      var bas = 9; ['G', 'D'].forEach(function (k) { var q = s.wq[IX['pied' + k]], p = s.wp[IX['pied' + k]]; [[0, -.095, .075], [0, -.095, -.105]].forEach(function (d) { bas = min(bas, p[1] + qv(q, d)[1]); }); var q2 = s.wq[IX['orteils' + k]]; bas = min(bas, s.wp[IX['orteils' + k]][1] + qv(q2, [0, -.03, -.085])[1]); });
      var vol = max(0, cos(4 * PI * (ph - .455))) * mix(.0, mix(.045, .06, sprint), course) * bouge, but = -bas + vol; but = mix(but, .03, max(air, this.nage)); if (this.nage > .01) but = mix(but, (S.surface ? mix(.78, 1.2, this.allonge || 0) : mix(.8, .85, this.allonge || 0)) / this.s.S - OS[0].r[1], this.nage); this.haut = this.neuf ? but : this.haut + (but - this.haut) * vers(dt, 38);
    }
    // réception d'un saut : ressort
    if (S.sol && this.solAv === false && this.vyMin < -4) { this.ecV = min(7.5, -this.vyMin * .52); } if (!S.sol) this.vyMin = min(this.vyMin || 0, S.vy); else this.vyMin = 0; this.solAv = S.sol; this.ecV += (-this.ecrase * 150 - this.ecV * 17) * dt; this.ecrase = borne(this.ecrase + this.ecV * dt, -.08, .6);
    s.p[0][1] = OS[0].r[1] + this.haut; s.fk();

    if (S.assis && (S.selle === 'moto' || S.selle === 'panier')) this.mainsMoto(S);
    /* --- l'arme à feu, tenue à deux mains --- */
    this.vise += ((S.vise && gun ? 1 : 0) - this.vise) * vers(dt, S.vise ? 17 : 5.5); if (S.objet !== this.objet) { this.objet = S.objet; this.chg = 0; } this.chg = min(1, this.chg + dt / .32); this.gun = mix(this.gun || 0, gun ? 1 : 0, this.neuf ? 1 : vers(dt, 14)); this.recul = max(0, this.recul - dt * 9); if (S.tir > (this.tirAv || 0) + .05) this.recul = 1; this.tirAv = S.tir;
    if (gun) { this.tenir(S, dt, ph, bouge, course, sprint); doigt[0] = 1.0; doigt[1] = .92; if (S.recharge > 0) doigt[0] = mix(.5, 1.1, sin(S.recharge * PI)); }
    if (S.surf && S.surf.membres) S.surf.membres(s, doigt); // mains et pieds vraiment posés sur la planche ou le vélo (skate-engins.js)
    /* --- doigts, paupières, cheveux au vent --- */
    ['G', 'D'].forEach(function (k, n) { moi.poing[n] += (doigt[n] - moi.poing[n]) * vers(dt, 16); var c = n ? -1 : 1, d = moi.poing[n]; qe(0, 0, c * d * 1.05, s.q[IX['doigts' + k]]); qe(0, 0, c * d * 1.25, s.q[IX['bouts' + k]]); qe(d * .35, c * -d * .35, c * d * .45, s.q[IX['pouce' + k]]); });
    this.clin -= dt; if (this.clin <= 0) { this.clin = Math.random() < .18 ? .22 : 2 + Math.random() * 3.4; this.clinK = .15; } this.clinK = max(0, this.clinK - dt); var ferme = this.clinK > 0 ? 1 - abs(this.clinK / .15 * 2 - 1) : 0; if (S.mal) ferme = max(ferme, .75);
    this.sourc += (((S.vise ? -1 : S.parle ? .8 : 0)) - this.sourc) * vers(dt, 10); this.bouche = mix(this.bouche, S.parle ? .5 + .5 * abs(sin(T * 11) * sin(T * 6.3)) : air > .5 && S.vy < -9 ? .8 : 0, vers(dt, 20));
    ['G', 'D'].forEach(function (k, n) { s.sy[IX['paup' + k]] = .25 + .75 * ferme + (S.vise ? .10 : 0); s.p[IX['sourcil' + k]][1] = OS[IX['sourcil' + k]].r[1] - OS[IX.tete].r[1] + moi.sourc * .009; qe(0, 0, (n ? 1 : -1) * -moi.sourc * -.10 * (S.vise ? 1.6 : 1), s.q[IX['sourcil' + k]]); s.p[IX['iris' + k]][0] = OS[IX['iris' + k]].r[0] - moi.regard[0] * .012; s.p[IX['iris' + k]][1] = OS[IX['iris' + k]].r[1] - OS[IX.tete].r[1] + moi.regard[1] * .02; }); s.sy[IX.bouche] = 1 + this.bouche * 2.4;
    this.souple(S, dt, v); s.fk(); s.envoie(); this.neuf = false;
  };
  // à moto (motos.js) : à cheval sur la selle, pieds sur les cale-pieds, dos penché ; le pilote tient le guidon, le passager tient le pilote
  Vivant.prototype.moto = function (S, R, T) {
    if (S.selle === 'panier') { R('bassin', .18, 0, 0); R('ventre', .04, 0, 0); R('torse', -.04 + sin(T * 2) * .008, 0, 0); R('tete', -.05, -(S.braque || 0) * .2, 0); [['G', -1], ['D', 1]].forEach(function (q) { R('cuisse' + q[0], 1.52, 0, q[1] * -.02); R('tibia' + q[0], -.62, 0, 0); R('pied' + q[0], .1, 0, 0); }); return; }
    var v = min(1, (S.vVeh || 0) / 24), pa = S.passager ? 1 : 0, e = S.braque || 0, pen = pa ? .10 + v * .06 : .16 + v * .2;
    R('bassin', -pen * .4, 0, 0); R('ventre', -pen * .5, 0, 0); R('torse', -pen * .5 + sin(T * 2) * .008, 0, 0); R('cou', pen * .5, e * .12, 0); R('tete', pen * .7 + (pa ? .02 : 0), e * .25 + (pa ? .28 : 0), 0);
    [['G', -1], ['D', 1]].forEach(function (q) { var k = q[0], c = q[1]; R('cuisse' + k, 1.12 + pen * .4, 0, c * .34); R('tibia' + k, -1.5, 0, c * -.18); R('pied' + k, .3, 0, c * -.1); });
  };
  Vivant.prototype.mainsMoto = function (S) {
    var s = this.s, e = (S.braque || 0) * .12, moi = this; [['G', -1], ['D', 1]].forEach(function (q) { var k = q[0], c = q[1], b = S.selle === 'panier' ? [c * .3, .96, -.3] : S.passager ? [c * .17, .98, -.42] : [c * .375 - e * .3, 1.03, -.44 + c * e], p = [b[0] / s.S, b[1] / s.S, b[2] / s.S];
      ik(s, IX['bras' + k], IX['av' + k], p, vn([c * .75, -.6, .35]), 1, _.LB, _.LA); void moi; });
  };
  // écharpe, queue de cheval, rubans : ressorts tirés par la vitesse et les rebonds
  Vivant.prototype.souple = function (S, dt, v) {
    var q = this.queue, vv = S.vy, but = borne(v * .13 + (vv < 0 ? -vv * .09 : -vv * .03), -.25, 1.65), t = this.t, on = sin(t * (6 + v)) * min(.16, .02 + v * .016), s = this.s, lat = borne(-this.vir * .10, -.5, .5); if (S.assis) but = min(1.3, (S.vVeh || 0) * .05);
    q[1] += ((but - q[0]) * 70 - q[1] * 9) * dt; q[0] += q[1] * dt; q[3] += ((q[0] * .55 + on * 1.6 - q[2]) * 60 - q[3] * 7) * dt; q[2] += q[3] * dt; q[0] = borne(q[0], -.4, 1.9); q[2] = borne(q[2], -.9, 1.3); this.lat = mix(this.lat || 0, lat, vers(dt, 7));
    var r = -max(-.05, q[0] - (this.ang[IX.torse * 3] || 0) * .5); qe(r, 0, this.lat + on * .4, s.q[IX.pan1]); qe(-q[2] * .7, 0, on, s.q[IX.pan2]); qe(-max(-.12, q[0] * .62), 0, this.lat * .8 + on * .3, s.q[IX.nat1]); qe(-q[2] * .55, 0, on * .7, s.q[IX.nat2]);
  };

  /* =============================== tenir une arme =============================== */
  var prises = {};
  // où poser la main gauche : on regarde la vraie forme de l'arme
  function prise(id, objet) {
    if (prises[id]) return prises[id]; var zmin = 0, zmax = 0, pts = [], m = new K.Mat4(), v = new K.V3(), r; objet.updateMatrixWorld(true); var inv = new K.Mat4().copy(objet.matrixWorld).invert();
    objet.traverse(function (x) { if (!x.isMesh || !x.geometry.attributes.position) return; m.multiplyMatrices(inv, x.matrixWorld); var p = x.geometry.attributes.position, i, pas = max(1, Math.floor(p.count / 1500)); for (i = 0; i < p.count; i += pas) { v.set(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m); pts.push([v.x, v.y, v.z]); if (abs(v.x) < .25) { zmin = min(zmin, v.z); zmax = max(zmax, v.z); } } });
    function dessous(z, l) { var y = 0, n = 0; pts.forEach(function (p) { if (abs(p[2] - z) < l && abs(p[0]) < .11) { y = min(y, p[1]); n++; } }); return n ? y : -.05; }
    if (zmin > -.47) r = { court: true, g: [-.012, -.155, .012], zmin: zmin }; else { var z = max(-.36, zmin * .52), y = dessous(z, .05); if (y < -.17) { y = dessous(z - .06, .03) > y + .05 ? dessous(z - .06, .03) : -.09; } r = { court: false, g: [0, max(-.15, y) - .012, z], zmin: zmin, lourd: zmin < -1.0 }; }
    var py = dessous(.0, .05); r.d = [0, max(-.17, min(-.11, py * .55)), .012]; r.e = .80; if (/rocket|fireLauncher|harpon|dragonBreath|confetti/i.test(id)) r.epaule = true; if (/minigun|rainbowCannon|frostCannon|canonBulles|paintCannon/.test(id)) r.hanche = true; return (prises[id] = r);
  }
  M.prise = prise;
  Vivant.prototype.tenir = function (S, dt, ph, bouge, course, sprint) {
    var s = this.s, w = this.vise, T = this.t, pr = S.prise || { g: [0, -.06, -.3], d: [0, -.13, .01] }, rc = this.recul * this.recul, moi = this, tq = s.wq[IX.torse], tp = s.wp[IX.torse];
    // le buste se met de profil derrière une arme longue
    var pro = (pr.court ? -.16 : -.56) * mix(.5, 1, w) * this.gun; s.q[IX.ventre] = qm(s.q[IX.ventre], qe(0, pro * .4, 0)); s.q[IX.torse] = qm(s.q[IX.torse], qe(0, pro * .6, 0)); s.q[IX.cou] = qm(qe(0, -pro * .45, 0), s.q[IX.cou]); s.q[IX.tete] = qm(qe(0, -pro * .55, 0), s.q[IX.tete]); if (!pr.court) s.q[IX.tete] = qm(s.q[IX.tete], qe(-.12 * w, 0, pr.epaule ? .05 * w : pr.hanche ? 0 : -.15 * w)); s.q[IX.clavG] = qe(0, pr.court ? -.1 : -.3, .06); s.q[IX.clavD] = qe(0, pr.court ? .1 : -.05, .05); s.fk(1);
    tq = s.wq[IX.torse]; tp = s.wp[IX.torse];
    /* visée : dans l'axe du regard, contre l'épaule */
    var pit = borne(S.pitch || 0, -1.2, 1.2), qA = qe(pit, 0, 0), ancre = [0, tp[1] + .155, tp[2] * .8], oA = pr.court ? [.045, .135, -.42] : pr.epaule ? [.295, .125, -.19] : pr.hanche ? [.17, -.15, -.23] : [.115, .085, -.25]; ancre[0] = tp[0]; var pA = va(ancre, qv(qA, oA));
    /* port : arme basse en travers, elle vit avec la foulée */
    var b1 = sin(ph * 2 * PI) * bouge, b2 = cos(ph * 4 * PI) * bouge, dir = qv(tq, [0, 0, -1]), lac = Math.atan2(-dir[0], -dir[2]), qT = qe(0, lac * .7, 0), oB = pr.epaule ? [.285, .075, -.17] : pr.court ? [.10, -.10 + course * .03, -.27] : [.135, -.185 + course * .06, -.215]; oB = va(oB, [b1 * .018, b2 * .014 + sin(T * 1.7) * .004, b1 * .012]);
    var pB = va(tp, qv(qT, oB)), qB = pr.epaule ? qm(qT, qe(.32 + b2 * .04, .22 + b1 * .04, .05)) : pr.hanche ? qm(qT, qe(mix(-.16, .04, course) + b2 * .04, .36 + b1 * .06, .06)) : qm(qT, qe(mix(pr.court ? -.75 : -.48, pr.court ? -.35 : .34, course) + b2 * .045, mix(pr.court ? .25 : .62, pr.court ? .3 : .86, course) + b1 * .07, mix(.08, .22, course) + b1 * .04));
    var p = vm(pB, pA, w), q = qs(qB, qA, w);
    /* recul : l'arme part en arrière, le canon monte, l'épaule encaisse */
    var lo = pr.court ? 1.3 : pr.lourd ? .8 : 1; p = va(p, qv(q, [0, .012 * rc * lo, .075 * rc * lo])); q = qm(q, qe(.13 * rc * lo, .02 * rc * sin(T * 40), 0));
    /* changer d'arme : elle remonte de la hanche */
    if (this.chg < 1) { var c = 1 - doux(0, 1, this.chg); p = va(p, [.05 * c, -.34 * c, .10 * c]); q = qm(q, qe(-1.1 * c, .3 * c, 0)); }
    /* recharger : l'arme bascule, la main gauche prend un chargeur à la ceinture, le remet, puis arme la culasse */
    var k = S.recharge > 0 ? S.recharge : 0, mg = null, bas = 0; if (k > 0) { bas = doux(0, .14, k) * (1 - doux(.86, 1, k)); p = va(p, qv(qT, [-.02 * bas, -.045 * bas, .035 * bas])); q = qm(q, qe(.30 * bas, .22 * bas, -.52 * bas)); var cl = k > .60 && k < .70 ? sin((k - .60) / .1 * PI) : 0, cu = k > .78 && k < .90 ? sin((k - .78) / .12 * PI) : 0; p = va(p, qv(q, [0, cl * .03, cu * .025])); }
    var qW = q, W = this.noeud('porte'); this.pW = p; this.qW = q;
    var ec = pr.e || .8; function monde(l) { return va(p, qv(q, l), ec); }
    /* main droite sur la poignée, coude vers le bas */
    var hq = qm(q, qe(PI / 2 - .30, 0, 0)), pd = monde(pr.d), poD = va(pd, qv(hq, [.076, .036, -.012])); ik(s, IX.brasD, IX.avD, poD, vn(va(qv(qT, [.62, -.85, .25]), [0, -.2 * (1 - w), 0])), this.gun, _.LB, _.LA); s.vise(IX.mainD, hq, this.gun);
    /* main gauche sous le canon */
    var gl = pr.g, gq, poG, po = [-.62, -.75, .05];
    if (pr.court) { gq = qm(q, qe(PI / 2 - .42, .18, .10)); poG = va(monde(gl), qv(gq, [-.056, .058, .01])); } else { var Y = vn(qv(q, [-.42, -.10, .90])), X = vn(va(qv(q, [0, 1, 0]), Y, -vd(qv(q, [0, 1, 0]), Y))), Z = vx(X, Y); gq = qb(X, Y, Z); poG = va(monde(gl), qv(gq, [-.036, .070, 0])); }
    if (k > 0) { // trajet : canon, chargeur, ceinture, chargeur, culasse, canon
      var ch = pr.court ? [0, -.24, .03] : [0, -.20, -.19], mgq = qm(q, qe(PI / 2 - .2, .3, .2)), pc = va(monde(ch), qv(mgq, [-.03, .07, 0])), cein = va(s.wp[IX.bassin], qv(s.wq[IX.bassin], [-.20, .02, -.10])), cul = va(monde(pr.court ? [-.03, .09, .02] : [.03, .10, -.06]), qv(mgq, [-.02, .07, 0])), gA = poG, gQ = gq, qC = qe(.5, .3, 0);
      var et = [[0, gA, gQ], [.14, pc, mgq], [.24, va(pc, [0, -.10, 0]), mgq], [.40, cein, qC], [.46, cein, qC], [.60, va(pc, [0, -.08, 0]), mgq], [.66, pc, mgq], [.78, cul, mgq], [.86, va(cul, qv(q, [0, 0, .10])), mgq], [1, gA, gQ]], j = 0; while (j < et.length - 2 && et[j + 1][0] < k) j++; var u = doux(0, 1, (k - et[j][0]) / (et[j + 1][0] - et[j][0])); poG = vm(et[j][1], et[j + 1][1], u); gq = qs(et[j][2], et[j + 1][2], u);
    }
    ik(s, IX.brasG, IX.avG, poG, vn(qv(qT, po)), this.gun, _.LB, _.LA); s.vise(IX.mainG, gq, this.gun);
    var S1 = s.S; W.matrix.compose(new K.V3(p[0] * S1, p[1] * S1, p[2] * S1), new W.quaternion.constructor(q[0], q[1], q[2], q[3]), new K.V3(S1 * ec, S1 * ec, S1 * ec)); W.matrixWorldNeedsUpdate = true;
  };
  // un outil suit la main droite
  Vivant.prototype.enMain = function (incl) {
    var W = this.noeud('porte'), m = this.s.mat(IX.mainD, W.matrix), r = OS[IX.mainD].r, t = new K.Mat4(), g = new K.Group(); g.position.set(r[0] - .02, r[1] - .075, r[2] - .002); g.rotation.set(incl == null ? .32 : incl, 0, 0); g.scale.setScalar(.86); g.updateMatrix(); m.multiply(g.matrix); W.matrixWorldNeedsUpdate = true;
  };

  /* =============================== le héros (joueur, ami, mannequin) =============================== */
  // mobile.js remet lui-même layers.mask à 1 quand on approche : une pièce remplacée garde donc un calque qui répond toujours « non »
  function calque(x, vu) { if (vu) { if (x.mcL) { x.layers = x.mcL; x.mcL = null; } } else if (!x.mcL) { var L = x.mcL = x.layers, f = Object.create(Object.getPrototypeOf(L)); Object.defineProperty(f, 'mask', { get: function () { return 0; }, set: function (v) { L.mask = v; } }); x.layers = f; } }
  function signature(m) {
    var u = m.userData, h = 7 + (M.prets ? M.prets(u.variant || 0) : 0); function mel(n) { h = (h * 31 + n) | 0; }
    (function voir(x) { if (x === u.hand || x === u.wings || x.userData.mcAv || x.userData.mcNoeud || x === u.bqAura || x.isSprite || x.isLight) return; if (!x.visible && x !== m) { mel(3); return; } if (x.isMesh) { mel(x.id); mel(x.material.id || 1); } var c = x.children; for (var i = 0; i < c.length; i++) voir(c[i]); })(m); return h;
  }
  var tmpM, tmpG, tmpV;
  function monter(m) { var a = m.userData.mcVivant; if (!a) { a = new Vivant(m, 'heros', 1); Object.defineProperty(m.userData, 'mcVivant', { value: a, enumerable: false, configurable: true }); m.userData.mcQuand = 0; } return a; }
  function refaire(m, a) {
    var u = m.userData, dt0 = REG.DETAIL; try { if (PL && m !== PL.model && !a.beau) REG.DETAIL = 0; var F = M.heros(m); a.habille(F); REG.DETAIL = dt0; } catch (e) { REG.DETAIL = dt0; if (!M.panne) { M.panne = e; console.error('héros', e); } a.rate = true; return; }
    // l'ancien modèle n'est plus dessiné, sauf ce qui flotte tout seul (capes, ailes, bijoux qui tournent)
    var libres = []; m.traverse(function (x) { if (!x.isMesh) return; var y = x, dyn = x.userData.mcAv, bouge = false; while (y && y !== m) { var d = y.userData; if (d.flotte || d.queue || d.aile || d.jet || d.gem || y === u.bqAura) bouge = true; if (y === u.hand || y === u.wings || d.mcNoeud) dyn = true; y = y.parent; } var mt = x.material, lamb = mt && (mt.isMeshLambertMaterial || mt.isMeshBasicMaterial && !mt.transparent); if (dyn || bouge || !lamb || x.isInstancedMesh) calque(x, 1); else calque(x, 0); });
    a.groupes = m.children.filter(function (g) { if (!g.isGroup || g.userData.mcNoeud || g === u.head || g === u.armL || g === u.armR || g === u.legL || g === u.legR || g === u.wings || g === u.bqAura || g === u.deco) return false; var o = false; g.traverse(function (x) { if (x.userData.flotte || x.userData.queue || x.userData.aile || x.userData.jet || x.userData.gem) o = true; }); return o; });
    a.sig = signature(m); a.rate = false;
  }
  // accroche au squelette ce qui reste de l'ancien modèle
  function accrocher(m, a) {
    var u = m.userData, s = a.s; tmpM = tmpM || new K.Mat4(); tmpG = tmpG || new K.Group();
    function lie(g, os, x, y, z, k) { g.matrixAutoUpdate = false; s.mat(IX[os], g.matrix); tmpG.position.set(x, y, z); tmpG.rotation.set(0, 0, 0); tmpG.scale.setScalar(k); tmpG.updateMatrix(); g.matrix.multiply(tmpG.matrix); g.matrixWorldNeedsUpdate = true; }
    [['head', 'tete', .86 * _.TT], ['armL', 'brasG', .8], ['armR', 'brasD', .8], ['legL', 'cuisseG', 1], ['legR', 'cuisseD', 1]].forEach(function (q) { var r = OS[IX[q[1]]].r; lie(u[q[0]], q[1], r[0], r[1], r[2], q[2]); });
    (a.groupes || []).forEach(function (g) { lie(g, 'torse', 0, .24, -.038, .86); });
    if (u.wings) { var d = a.noeud('dos'); if (u.wings.parent !== d) d.add(u.wings); lie(d, 'torse', 0, .19, -.10, .92); }
    var w = a.noeud('porte'); if (u.hand.parent !== w) { w.add(u.hand); u.hand.position.set(0, 0, 0); } u.hand.rotation.set(PI / 2, 0, 0);
  }
  function animer(m, S, dt) {
    if (!REG.ACTIF || M.panne) return; var a = monter(m); if (a.rate) return; if (!a.mailles.length || (a.tic = (a.tic || 0) + 1) % 6 === 0 && signature(m) !== a.sig) refaire(m, a); if (a.rate) return;
    a.bouge(S, dt); if (!S.gun || S.assis || S.nage) a.enMain(S.incl); var w = a.noeud('porte'); w.visible = !S.mainVide; accrocher(m, a); return a;
  }
  var REPOS = { vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, sol: true, tir: 0, fixe: true };
  M.pose = function (m, opt) { K = _.kit(); if (!K || !REG.ACTIF) return m; var a = monter(m), S = Object.assign({}, REPOS, { mainVide: !m.userData.hand.children.length, outil: false }, opt); a.neuf = true; a.beau = true; a.tic = 5; a.t = 3.1; a.clin = 9; for (var i = 0; i < 3; i++) animer(m, S, .016); return a; };

  /* ---------- ce que fait le joueur ---------- */
  var tirT = 9, cpt = {};
  function etatJoueur(p, dt) {
    var w = KA.armes[p.item] || {}, gun = w.kind === 'gun', ve = p.vehicle, S = etatJoueur.S || (etatJoueur.S = {}), ch = gun && game.plus && game.plus.chargeur ? game.plus.chargeur(p.item) : null, sg = ve && KA.sieges[ve.kind], sm = ve && ve.d && ve.d.siege;
    S.vx = p.vel.x; S.vy = p.vel.y; S.vz = p.vel.z; S.yaw = p.yaw; S.pitch = p.pitch; S.sol = p.onGround; S.gun = gun; S.objet = p.item; S.tir = p.recoil || 0; tirT += dt; var souris = game.input && game.input.mouse.left; if (S.tir > .3 || gun && souris && !ve || p.zoom) tirT = 0; if (p.aimTarget && !p.aimTarget.dead && gun) tirT = min(tirT, 1.2); S.recharge = ch && ch.recharge > 0 ? borne(1 - ch.recharge / ch.temps, .001, 1) : 0;
    S.vise = gun && tirT < 1.9; S.plane = !!p.gliding && !p.onGround; S.assis = !!ve; S.surf = ve && ve.surf || null; S.debout = !!(sg && sg.stand); S.selle = ve && (ve.selle || /dino/.test(ve.kind)); S.vVeh = ve ? abs(ve.speed || (ve.vel && Math.hypot(ve.vel.x, ve.vel.z)) || 0) : 0; S.outil = !gun; S.vif = true; S.mal = p.lastHurt != null && I.time - p.lastHurt < .25;
    var ng = game.nager; S.nage = !ve && !!(ng && ng.nage); S.surface = !!(ng && ng.surface); var br = p.breaking && p.breaking.p > 0; S.creuse = br; var pv = !ve && game.duo && game.duo.passager ? game.duo.passager() : null; if (pv && pv.kind !== 'bat-goeland') { S.assis = true; S.passager = true; var pl = pv.passagers && pv.passagers[game.duo.placePassager ? game.duo.placePassager() : 0]; S.selle = pl && pl[3] || pv.selle || /dino/.test(pv.kind); } else S.passager = false; S.frappe = br || (p.swing || 0) > (S.swAv || 0) + .1 && !gun; S.swAv = p.swing || 0; S.braque = 0; if (ve) { var y = ve.yaw || 0, d = tourAng(y - (S.yv == null ? y : S.yv)) / max(dt, .001); S.yv = y; S.br = mix(S.br || 0, borne(d * .5, -1, 1), vers(dt, 8)); S.braque = S.br; } else S.yv = null;
    p.model.userData.hand.visible = !ve || S.debout && !S.surf; // au volant, les deux mains conduisent
    if (gun && p.held3) S.prise = prise(p.item, p.held3);
    // pendant une cinématique (cine.js), le héros prend l'attitude demandée
    S.bras = null; S.teteX = 0; S.teteY = S.passager && game.duo.regard ? game.duo.regard() : 0; if (S.passager) aCheval(S, p.model.userData);
    if (window.MCCine && window.MCCine.pose) Object.assign(S, window.MCCine.pose);
    S.pas_ = null; var gr = game.grimpe; if (gr && gr.on && !ve) { grimper(S, gr.ph); p.model.userData.hand.visible = false; } return S;
  }
  // grimper à un mur (super-heros.js) : une main après l'autre, les pieds à plat contre la façade ; ph avance avec le chemin parcouru
  function grimper(S, ph) {
    var a = sin(ph), b = -a; S.sol = true; S.plane = S.gun = S.vise = S.frappe = S.creuse = false; S.vx = S.vz = S.vy = 0; S.pitch = .5; S.recharge = 0;
    S.bras = [{ x: 2.35 + a * .5, z: -.28, coude: .75 - a * .5, doigt: .5, k: 1 }, { x: 2.35 + b * .5, z: .28, coude: .75 - b * .5, doigt: .5, k: 1 }]; S.pas_ = a * .55;
  }

  /* ---------- la vue à la première personne : deux vrais bras qui tiennent l'arme ---------- */
  var bras1 = null;
  function premiere(p, dt) {
    var voir = p.view === 'first' && !p.zoom && !p.vehicle && REG.BRAS_1RE && p.viewModelItem && p.viewModel.visible; if (!voir) { if (bras1) bras1.g.visible = false; return; }
    var a = monter(p.model), sig = signature(p.model); if (!bras1 || bras1.sig !== sig) { if (bras1) { bras1.x.forEach(function (x) { x.geometry.dispose(); }); game.camera.remove(bras1.g); } var s0 = new Squelette(.80), F = M.heros(p.model), g = new K.Group(), xs = M.pieces(F, function (o) { return /^bras/.test(o.part || ''); }).map(function (q) { var x = s0.maille(q); x.castShadow = false; x.frustumCulled = false; g.add(x); return x; }); game.camera.add(g); bras1 = { g: g, s: s0, x: xs, sig: sig }; }
    var s = bras1.s, S1 = s.S, v = p.viewModelItem, vm_ = p.viewModel, id = p.item, w = KA.armes[id] || {}, gun = w.kind === 'gun'; bras1.g.visible = true; v.updateMatrix(); vm_.updateMatrix(); tmpM = tmpM || new K.Mat4(); tmpM.multiplyMatrices(vm_.matrix, v.matrix); tmpV = tmpV || new K.V3(); var Q = bras1.Q || (bras1.Q = new tmpG0().quaternion), P0 = bras1.P || (bras1.P = new K.V3()), E0 = bras1.E || (bras1.E = new K.V3()); tmpM.decompose(P0, Q, E0); var q = [Q.x, Q.y, Q.z, Q.w];
    function pt(l) { tmpV.set(l[0], l[1], l[2]).applyMatrix4(tmpM); return [tmpV.x / S1, tmpV.y / S1, tmpV.z / S1]; }
    var pr = prise(gun ? id : 'outil:' + id, v), i; for (i = 0; i < NB; i++) { s.q[i] = [0, 0, 0, 1]; }
    var g1 = pt(gun ? pr.d : [0, 0, .02]), hq = qm(q, qe(PI / 2 - .30, 0, 0)), wd = va(g1, qv(hq, gun ? [.034, .066, .004] : [.03, .07, 0])); s.p[IX.torse] = [0, 0, 0]; s.p[0] = [0, 0, 0]; s.p[1] = [0, 0, 0]; s.p[IX.clavG] = [0, 0, 0]; s.p[IX.clavD] = [0, 0, 0];
    s.p[IX.brasD] = va(wd, [.10, -.27, .36]); s.fk(); ik(s, IX.brasD, IX.avD, wd, vn([.75, -.7, .1]), 1, _.LB, _.LA); s.vise(IX.mainD, hq, 1); var ga;
    if (gun) { var ch = game.plus && game.plus.chargeur ? game.plus.chargeur(id) : null, k = ch && ch.recharge > 0 ? 1 - ch.recharge / ch.temps : 0, b = k > 0 ? doux(0, .16, k) * (1 - doux(.55, .68, k)) : 0, gq; if (pr.court) { gq = qm(q, qe(PI / 2 - .42, .18, .10)); ga = va(pt(pr.g), qv(gq, [-.056, .058, .01])); } else { var Y = vn(qv(q, [-.42, -.10, .90])), up = qv(q, [0, 1, 0]), X = vn(va(up, Y, -vd(up, Y))); gq = qb(X, Y, vx(X, Y)); ga = va(pt(pr.g), qv(gq, [-.036, .070, 0])); } ga = va(ga, [-.05 * b, -.42 * b, .14 * b]); s.p[IX.brasG] = va(ga, [-.20, -.27, .34]); s.un(IX.brasG); ik(s, IX.brasG, IX.avG, ga, vn([-.75, -.7, .1]), 1, _.LB, _.LA); s.vise(IX.mainG, gq, 1); }
    else { s.p[IX.brasG] = [0, -4, 0]; }
    ['G', 'D'].forEach(function (k, n) { var c = n ? -1 : 1, d = 1.15; qe(0, 0, c * d * 1.05, s.q[IX['doigts' + k]]); qe(0, 0, c * d * 1.25, s.q[IX['bouts' + k]]); qe(d * .35, c * -d * .35, c * d * .45, s.q[IX['pouce' + k]]); }); s.fk(); s.envoie();
  }
  function tmpG0() { return new K.Group(); }

  /* =============================== tous les autres personnages =============================== */
  var gens = [], vus = new WeakSet(), scanT = 0;
  function chercher() {
    (function voir(o, n) { if (!o.visible || o.isInstancedMesh || o.isLight) return; var u = o.userData; if (u && u.legL && u.armL && u.head && !vus.has(o)) { vus.add(o); if (u.mats && u.hand && u.eyes) { if (o !== PL.model) gens.push({ m: o, heros: true }); } else if (REG.PNJ && u.root && u.body) { var me = null; try { me = M.mesurer(o); } catch (e) { } if (me) gens.push({ m: o, me: me }); } return; } if (n > 5) return; for (var i = 0, c = o.children; i < c.length; i++) if (c[i].children.length) voir(c[i], n + 1); })(game.scene, 0);
  }
  M.chercher = chercher;
  function chaine(o) { while (o) { if (!o.visible) return false; if (o === game.scene) return true; o = o.parent; } return false; }
  function etatPnj(g, a, dt) {
    var m = g.m, u = m.userData, S = g.S || (g.S = { sol: true, vy: 0, tir: 0, pitch: 0, outil: false, gun: false }), e = m.matrixWorld.elements, x = e[12], y = e[13], z = e[14]; if (g.px == null) { g.px = x; g.py = y; g.pz = z; }
    var vx_ = (x - g.px) / dt, vz_ = (z - g.pz) / dt; if (Math.hypot(vx_, vz_) > 25) vx_ = vz_ = 0; S.vx = mix(S.vx || 0, vx_, vers(dt, 9)); S.vz = mix(S.vz || 0, vz_, vers(dt, 9)); g.px = x; g.pz = z; var yb = (y - g.py) / dt; g.py = y; S.yaw = Math.atan2(e[8], e[0] === 0 && e[8] === 0 ? 1 : e[10]); S.sol = abs(yb) < 5 || abs(yb) > 60;
    // les gestes voulus par le jeu (saluer, parler, montrer) sont lus sur l'ancien modèle
    var marche = Math.hypot(S.vx, S.vz) > .35, dz = [u.armL.rotation, u.armR.rotation], r = S.bras || (S.bras = [null, null]); S.parle = false;
    dz.forEach(function (q, n) { var c = n ? 1 : -1, haut = abs(q.x) > 1.25 || abs(q.z) > .95, parle = !haut && (abs(q.z) > .42 || q.x < -.32 && !marche || q.x > .5 && !marche); if (haut) { var on = sin(a.t * 9); r[n] = { x: .35, z: c * 2.35, coude: .55 + on * .42, vrille: c * -1.3, doigt: .02, k: 1 }; S.parle = true; } else if (parle && !marche) { var o = a.t * 2.3 + n * 1.9; r[n] = { x: .5 + .22 * sin(o), z: c * (.16 + .1 * sin(o * 1.3)), coude: 1.15 + .35 * sin(o * 1.7 + 1), vrille: c * -.5, doigt: .1, k: 1 }; S.parle = true; } else r[n] = null; });
    S.teteX = borne(u.head.rotation.x, -.5, .5); S.teteZ = borne(u.head.rotation.z, -.3, .3) * .6; S.teteY = borne(u.head.rotation.y, -.9, .9); S.pas_ = null; if (u.mcGrimpe) grimper(S, y * 2.2);
    var mo = u.mcMonte; if (mo) { S.assis = S.passager = true; S.selle = mo.selle; S.vVeh = mo.v ? abs(mo.v.speed) : 0; S.vx = S.vz = 0; S.sol = true; S.braque = 0; S.bras = null; S.parle = false; S.teteX = S.teteY = S.teteZ = 0; } else if (S.selle) S.assis = S.passager = S.selle = false; return S;
  }
  var tM1, tM2;
  function habitant(g, dt, d) {
    var m = g.m, a = g.a, me = g.me, u = m.userData; if (!a) {
      a = g.a = new Vivant(m, 'habitant', me.ech); try { var dt0 = REG.DETAIL; REG.DETAIL = 0; a.habille(M.habitant(m, me)); REG.DETAIL = dt0; } catch (e) { REG.DETAIL = null; console.error('habitant', e); g.mort = true; return; }
      g.caches = me.lus;
      g.extras = [['head', 'tete', u.head], ['armL', 'mainG', u.armL], ['armR', 'mainD', u.armR], ['body', 'torse', u.body]].filter(function (q) { return q[2].children.some(function (x) { return g.caches.indexOf(x) < 0 && (x.isMesh || x.children.length); }); });
    }
    if (!g.vivant) { g.caches.forEach(function (x) { calque(x, 0); }); a.mailles.forEach(function (x) { x.visible = true; }); g.vivant = true; a.neuf = true; }
    a.bouge(etatPnj(g, a, dt), dt);
    if (g.extras.length) { tM1 = tM1 || new K.Mat4(); tM2 = tM2 || new K.Mat4(); u.root.updateMatrix(); tM1.copy(u.root.matrix).invert(); tmpG = tmpG || new K.Group(); var S = me.S, e = u.root.scale.x / me.ech; g.extras.forEach(function (q) { var o = q[2], os = q[1]; o.matrixAutoUpdate = false; a.s.mat(IX[os], tM2); if (os === 'tete') { tmpG.position.set(0, OS[IX.tete].r[1] - S.ty * .9 * _.TT, .004); } else if (os === 'torse') tmpG.position.set(0, .96 - (S.y0 - me.by) * .9, 0); else tmpG.position.set(OS[IX[os]].r[0], OS[IX[os]].r[1] - .06 + (S.bl - .08) * e, 0); tmpG.rotation.set(0, 0, 0); tmpG.scale.setScalar(os === 'tete' ? e * _.TT : e); tmpG.updateMatrix(); o.matrix.copy(tM1).multiply(tM2).multiply(tmpG.matrix); o.matrixWorldNeedsUpdate = true; }); }
  }
  function endormir(g) { if (!g.vivant) return; g.vivant = false; g.caches.forEach(function (x) { calque(x, 1); }); g.a.mailles.forEach(function (x) { x.visible = false; }); (g.extras || []).forEach(function (q) { q[2].matrixAutoUpdate = true; }); }
  function tousLesGens(dt) {
    // un personnage habillé prend du temps : on laisse respirer quelques images avant le suivant, sauf s'il est tout près
    M.repos = max(0, (M.repos || 0) - 1); scanT -= dt; if (scanT <= 0) { scanT = 1.6; chercher(); } var loin = (tel ? REG.LOIN_TEL : REG.LOIN), c = game.camera.matrixWorld.elements, i, nes = 0; if (game.mobile && game.mobile.niveau >= 3) loin = 22;
    for (i = gens.length - 1; i >= 0; i--) {
      var g = gens[i]; if (g.mort) continue; if (!chaine(g.m)) { if (g.vivant && !g.heros) endormir(g); g.dt = 0; if (!g.m.parent && (g.vieux = (g.vieux || 0) + dt) > 20) { if (g.a) g.a.libere(); vus.delete(g.m); gens.splice(i, 1); } continue; } g.vieux = 0;
      var e = g.m.matrixWorld.elements, x = e[12] - c[12], y = e[13] - c[13], z = e[14] - c[14], d = sqrt(x * x + y * y + z * z); g.dt = (g.dt || 0) + dt; if (d > loin + (g.vivant ? 4 : 0)) { if (!g.heros) endormir(g); if (!g.heros || g.vivant) { g.dt = 0; continue; } }
      // derrière la caméra ou loin : on calcule moins souvent
      var dev = -(x * c[8] + y * c[9] + z * c[10]), pas = d > 45 ? 4 : d > 26 ? 3 : d > 14 || tel ? 2 : 1; if (dev < -2) pas = 8; if (g.vivant && (horlogeI + i) % pas) continue; if (!g.vivant && !(g.a && g.a.mailles.length)) { if (nes >= 1 || d > 12 && M.repos > 0) continue; nes++; var neuf0 = performance.now(); }
      var pdt = min(.12, g.dt || dt); g.dt = 0; if (g.heros) { if (!g.a) g.a = monter(g.m); var am = lAmi(g.m), S = am ? etatAmi(g, pdt, am) : etatPnj(g, g.a, pdt); S.mainVide = !g.m.userData.hand.children.length; animer(g.m, S, pdt); g.vivant = true; } else habitant(g, pdt, d);
      if (neuf0) { M.repos = max(M.repos, min(20, (performance.now() - neuf0) * 1.5)); neuf0 = 0; }
    }
  }
  // l'autre joueur (duo.js) : les mêmes états que mon héros, lus dans ce qu'il envoie, jamais devinés d'après ses déplacements
  function aCheval(S, u) { if (S.selle && !S.vise) { S.gun = false; S.outil = true; u.hand.visible = false; } }   // passager à cheval : ses mains tiennent le pilote, l'arme n'apparaît que pour viser
  function lAmi(m) { var l = game.duo && game.duo.amis ? game.duo.amis() : [], i; for (i = 0; i < l.length; i++) if (l[i].modele === m) return l[i]; return null; }   // à plusieurs : de quel joueur est ce modèle ?
  function etatAmi(g, dt, a) {
    var S = g.S || (g.S = {}), w = KA.armes[a.objet] || {}, b = a.bits, gun = w.kind === 'gun', u = g.m.userData, ve = a.vehLocal, passager = !!(b & 16), sg = ve && KA.sieges[ve.kind], y = a.yaw;
    S.vx = a.vx; S.vz = a.vz; S.vy = b & 1 ? 0 : borne(a.vy, -20, 12); S.yaw = y; S.pitch = borne(a.pitch, -1.4, 1.4); S.sol = !!(b & 1); S.plane = !!(b & 2) && !S.sol; S.vif = true;
    S.gun = gun; S.outil = !gun; S.objet = a.objet; S.nage = !!(b & 32); S.surface = !!(b & 64); S.vise = gun && !!(b & 128); S.recharge = gun && b & 256 ? S.rechT = min(.98, (S.rechT || 0) + dt / 1.6) : S.rechT = 0;
    S.assis = !!a.veh || passager; S.passager = passager; var vp = a.vehPassager; if (passager && vp && vp.kind === 'bat-goeland') { S.assis = false; S.sol = true; S.vx = S.vz = S.vy = 0; }
    S.surf = ve && ve.surf || null; if (S.surf) S.surf.pose.mode = b & 1024 ? 'debout' : 'couche'; S.debout = !!(sg && sg.stand) && !passager; var vs = ve || passager && vp; S.selle = !vs ? false : passager && a.siege && a.siege[3] || vs.selle || /dino/.test(vs.kind); S.vVeh = a.veh ? a.vitesse : 0;
    S.creuse = !!(b & 4); S.frappe = S.creuse || a.coups !== (S.cpAv == null ? a.coups : S.cpAv); S.cpAv = a.coups;
    S.tir = max(0, (S.tir || 0) - dt * 6); if (a.tirs !== (S.trAv == null ? a.tirs : S.trAv)) S.tir = 1; S.trAv = a.tirs;
    S.braque = 0; if (a.veh) { var d = tourAng(y - (S.yv == null ? y : S.yv)) / max(dt, .001); S.yv = y; S.br = mix(S.br || 0, borne(d * .5, -1, 1), vers(dt, 8)); S.braque = S.br; } else S.yv = null;
    if (a.aTerre) { S.sol = true; S.assis = S.nage = S.vise = S.plane = S.creuse = S.frappe = false; S.vx = S.vy = S.vz = 0; S.pitch = 0; }
    S.teteX = S.teteZ = 0; S.teteY = passager && a.assise ? a.assise.tete || 0 : 0; S.parle = false; S.bras = a.bulleT > 0 && a.bulleSigne === 0 ? [{ x: .3, z: -2.35, coude: .55 + sin(g.a.t * 9) * .42, vrille: 1.3, doigt: 0, k: 1 }, null] : null;
    S.pas_ = null; var gr = game.grimpe; if (gr && gr.ami && gr.ami(a)) { grimper(S, a.y * 2.2); gun = false; }
    u.hand.visible = (!a.veh || S.debout && !S.surf) && !S.pas_; var h = u.hand.children[0]; if (gun && h) S.prise = prise(a.objet, h); if (passager) aCheval(S, u); return S;
  }

  /* =============================== mise en route =============================== */
  var horlogeI = 0;
  M.jeu = function (g, kit) {
    if (game) return; K = _.kit(kit); KA = kit; game = g; PL = g.player; I = kit.I; if (!REG.ACTIF) return;
    var r0 = g.render; M.quitter = function () { reparer(); PL.model.userData.hand.visible = true; [PL.model].concat(gens.map(function (x) { return x.m; })).forEach(function (m) { m.children.slice().forEach(function (c) { if (c.userData.mcAv || c.userData.mcNoeud) m.remove(c); }); delete m.userData.mcVivant; }); if (bras1) g.camera.remove(bras1.g); g.render = r0; }; g.render = function (dt) {
      if (!M.panne) try {
        horlogeI++; var d = I.mode === 'paused' ? 0 : borne(dt || .016, 0, .1); if (d > 0 || !PL.model.userData.mcVivant) { if (PL.model.visible || !PL.model.userData.mcVivant) animer(PL.model, etatJoueur(PL, d || .016), d || .016); premiere(PL, d); tousLesGens(d || .016); if (M.creatures) M.creatures(g, d); }
      } catch (e) { M.panne = e; console.error('mouvements', e); reparer(); }
      var ret = r0.apply(this, arguments); if (M.creaturesFin) M.creaturesFin(); return ret;
    };
    // la boutique garde ses pièces séparées pour qu'on puisse les poser une à une, et son mannequin prend une vraie pose
    var B = g.boutique; if (B && B.F && B.F.coudre) { B.F.coudre = function () { }; if (B.F.cheveux && !B.F.cheveux.mc) { var fc = B.F.cheveux; B.F.cheveux = function (t, style, c) {
        var n = new Set(t.children), q = { style: style, c: c, pieces: null }, r = fc.apply(this, arguments); q.pieces = t.children.filter(function (x) { return !n.has(x); });
        // un vrai chapeau : une pièce large posée en haut du crâne
        q.couvert = function () { return t.children.some(function (x) { if (q.pieces.indexOf(x) >= 0 || !x.isMesh || !x.visible) return false; var g = x.geometry; if (!g.boundingBox) g.computeBoundingBox(); var b = g.boundingBox; return b.max.x - b.min.x > .4 && b.max.z - b.min.z > .4 && x.position.y + b.max.y > .5; }); }; t.userData.mcCoif = q; return r; }; B.F.cheveux.mc = fc; } var ma = B.mannequin; B.mannequin = function (look, jeu) { var m = ma.apply(this, arguments); try { M.pose(m, { fixe: true }); } catch (e) { console.error('mannequin', e); } return m; }; }
  };
  // en cas de pépin, l'ancien modèle revient tout seul : on peut toujours jouer
  function reparer() { [PL.model].concat(gens.map(function (g) { return g.m; })).forEach(function (m) { m.traverse(function (x) { calque(x, 1); if (x.userData.mcAv) x.visible = false; x.matrixAutoUpdate = !x.userData.mcNoeud; }); var u = m.userData; if (u.hand && u.armR) { u.armR.add(u.hand); u.hand.position.set(0, -.62, 0); u.hand.rotation.set(0, 0, 0); } if (u.wings && u.wings.parent !== m) m.add(u.wings); }); }
  M.etat = function () { return { gens: gens.length, vivants: gens.filter(function (g) { return g.vivant; }).length, panne: M.panne ? String(M.panne.stack || M.panne) : null }; };
  M.monter = monter; M.reveille = function (g) { habitant(g, .016, 1); }; M.animer = animer; M.etatJoueur = etatJoueur; M.gens = gens; M.prisesConnues = prises;
})();
