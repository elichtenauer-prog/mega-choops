/* MEGA CHOOPS - LE SKATEPARK, 2 sur 3 : LES ENGINS, LES FIGURES ET LES ATTITUDES DU HÉROS (janvier 2027)
   Quatre engins : skateboard, trottinette, BMX, vélo tout-terrain. Chacun a deux morceaux qui tournent séparément :
   « cadre » (la planche, ou le cadre du vélo) et « avant » (le guidon et la roue avant).
   Les pieds et les mains du héros vont vraiment se poser dessus (calcul des genoux et des coudes dans membres()).
   Une figure : { n: nom, p: points, d: durée, c: [tours x, y, z du cadre], a: tours du guidon, pieds, mains : ils lâchent l'engin }.
   Une attrape (bouton maintenu) : { n, p: points par seconde, k: l'attitude }. Ordre : sans direction, gauche, droite, haut, bas. Puis la MÉGA figure. */
(function () {
  'use strict';
  var SK = window.MCSkate; if (!SK) return;
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, K, Tas = SK.Tas;
  function mix(a, b, t) { return a + (b - a) * t; }

  SK.ENGINS = {
    skate: { nom: 'le skateboard', un: 'ce skateboard', ico: '🛹', vmax: 11, acc: 7.5, tourne: 2.9, saut: 1, spin: 6.2, roue: .03, emp: .24, son: 1,
      fig: [{ n: 'Kickflip', p: 100, d: .5, c: [0, 0, 1], pieds: 1 }, { n: 'Heelflip', p: 110, d: .5, c: [0, 0, -1], pieds: 1 }, { n: 'Shove-it 360', p: 150, d: .58, c: [0, 1, 0], pieds: 1 }, { n: 'Double kickflip', p: 220, d: .74, c: [0, 0, 2], pieds: 1 }, { n: 'Tre flip', p: 250, d: .74, c: [0, 1, 1], pieds: 1 }],
      mega: { n: 'LA TOUPIE DE FEU', p: 1500, d: 1, c: [0, 3, 2], pieds: 1, mains: 1 },
      att: [{ n: 'Indy', p: 130, k: 'indy' }, { n: 'Melon', p: 140, k: 'melon' }, { n: 'Attrape le nez', p: 150, k: 'nez' }, { n: 'Méthode', p: 190, k: 'methode' }, { n: 'Attrape la queue', p: 160, k: 'queue' }] },
    trot: { nom: 'la trottinette', un: 'cette trottinette', ico: '🛴', vmax: 10.5, acc: 8, tourne: 2.9, saut: 1, spin: 6, roue: .055, emp: .34, son: .8, flip: 1,
      fig: [{ n: 'Tailwhip', p: 150, d: .55, c: [0, 1, 0], pieds: 1 }, { n: 'Barspin', p: 130, d: .5, a: 1, mains: 1 }, { n: 'Heelwhip', p: 160, d: .55, c: [0, -1, 0], pieds: 1 }, { n: 'Double tailwhip', p: 290, d: .85, c: [0, 2, 0], pieds: 1 }, { n: 'Bri flip', p: 260, d: .75, c: [1, 1, 0], pieds: 1 }],
      mega: { n: 'L\'HÉLICO', p: 1500, d: 1.05, c: [0, 4, 0], pieds: 1 },
      att: [{ n: 'Sans les mains', p: 150, k: 'mains' }, { n: 'Une jambe dehors', p: 140, k: 'cancan' }, { n: 'Grand écart', p: 160, k: 'ecart' }, { n: 'Superman', p: 230, k: 'superman' }, { n: 'La boule', p: 130, k: 'boule' }] },
    bmx: { nom: 'le BMX', un: 'ce BMX', ico: '🚲', vmax: 12, acc: 7, tourne: 2.6, saut: 1.05, spin: 5.6, roue: .255, emp: .47, son: .6, flip: 1,
      fig: [{ n: 'Tailwhip', p: 190, d: .68, c: [0, 1, 0], pieds: 1 }, { n: 'Barspin', p: 150, d: .55, a: 1, mains: 1 }, { n: 'Tailwhip inversé', p: 210, d: .68, c: [0, -1, 0], pieds: 1 }, { n: 'Double barspin', p: 280, d: .85, a: 2, mains: 1 }, { n: 'Le décadeur', p: 300, d: .9, c: [0, -1, 0], a: 1, pieds: 1, mains: 1 }],
      mega: { n: 'LE TRIPLE TORNADE', p: 1500, d: 1.15, c: [0, 3, 0], pieds: 1 },
      att: [{ n: 'Sans les mains', p: 160, k: 'mains' }, { n: 'Can-can', p: 150, k: 'cancan' }, { n: 'X-up', p: 150, k: 'xup' }, { n: 'Superman', p: 250, k: 'superman' }, { n: 'Table à plat', p: 180, k: 'table' }] },
    velo: { nom: 'le vélo', un: 'ce vélo', ico: '🚵', vmax: 13, acc: 6.5, tourne: 2.35, saut: 1.1, spin: 5, roue: .33, emp: .55, son: .5, flip: 1,
      fig: [{ n: 'Barspin', p: 170, d: .6, a: 1, mains: 1 }, { n: 'Barspin inversé', p: 170, d: .6, a: -1, mains: 1 }, { n: 'Tailwhip', p: 230, d: .78, c: [0, 1, 0], pieds: 1 }, { n: 'Double barspin', p: 300, d: .95, a: 2, mains: 1 }, { n: 'Tailwhip inversé', p: 240, d: .78, c: [0, -1, 0], pieds: 1 }],
      mega: { n: 'L\'OURAGAN', p: 1500, d: 1.2, c: [0, 2, 0], a: 2, pieds: 1, mains: 1 },
      att: [{ n: 'Sans les mains', p: 170, k: 'mains' }, { n: 'Nac-nac', p: 150, k: 'cancan' }, { n: 'X-up', p: 150, k: 'xup' }, { n: 'Superman', p: 260, k: 'superman' }, { n: 'Table à plat', p: 190, k: 'table' }] }
  };
  SK.GENRES = ['skate', 'trot', 'bmx', 'velo'];
  var COUL = [[0xff5a4a, 0xffe04a], [0x2ab8d8, 0xfff2d0], [0x7ad04a, 0xff7ab8], [0x8a5ae8, 0xffa51f]], OR = [0xffc21f, 0xfff3b8];
  // où sont les choses sur chaque engin (l'avant vers -z) : pivot du guidon, poignées, pédalier, selle
  var GEO = {
    trot: { piv: [0, 0, -.34], poi: [.25, .97, -.30], pont: .105 },
    bmx: { piv: [0, 0, -.33], poi: [.34, 1.0, -.24], ped: [.14, .29, .10], man: .165, ar: .46, av: -.48, r: .255, sel: .60 },
    velo: { piv: [0, 0, -.36], poi: [.34, 1.06, -.30], ped: [.15, .33, .10], man: .17, ar: .54, av: -.58, r: .33, sel: .86 }
  };

  // ---------- les modèles ----------
  function roue(t, x, y, z, r, l, c, c2) { var n = 14, i, s; for (i = 0; i < n; i++) { var a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, A = [y + cos(a) * r, z + sin(a) * r], B = [y + cos(b) * r, z + sin(b) * r]; t.quad([x - l, A[0], A[1]], [x - l, B[0], B[1]], [x + l, B[0], B[1]], [x + l, A[0], A[1]], c); for (s = -1; s < 2; s += 2) { var o = t.s(x + s * l, y, z, c2), e = t.s(x + s * l, A[0], A[1], c2), f = t.s(x + s * l, B[0], B[1], c2); t.X.push(o, e, f); } } }
  function grandeRoue(c) {   // pneu, jante, rayons : tourne autour de x
    return function (r) { var t = new Tas(K), L0 = [], L1 = [], i; for (i = 0; i <= 22; i++) { var a = i / 22 * 2 * PI; L0.push([0, cos(a) * (r - .03), sin(a) * (r - .03)]); L1.push([0, cos(a) * (r - .068), sin(a) * (r - .068)]); } t.tube(L0, .03, 0x22242a); t.tube(L1, .012, c); for (i = 0; i < 10; i++) { a = i / 10 * 2 * PI; t.tube([[i & 1 ? .03 : -.03, 0, 0], [0, cos(a) * (r - .07), sin(a) * (r - .07)]], .004, 0xd8dde4); } t.tube([[-.05, 0, 0], [.05, 0, 0]], .024, 0x59606a); return t.fin(SK.matE); };
  }
  function planche(c) {   // une vraie planche : relevée devant et derrière, grip noir dessus, dessin dessous
    var t = new Tas(K), nl = 16, nc = 6, f, i, j, idx = [[], []]; for (f = 0; f < 2; f++) for (i = 0; i <= nl; i++) { var s = i / nl * 2 - 1, l = .105 * Math.pow(max(0, 1 - Math.pow(abs(s), 5)), .5), y = .088 + .055 * Math.pow(max(0, abs(s) - .58) / .42, 1.5), ligne = []; for (j = 0; j <= nc; j++) { var k = j / nc * 2 - 1; ligne.push(t.s(k * l, y + (f ? -.012 : .004) + .006 * k * k, s * .41, f ? (abs(s) < .18 ? c[1] : (i & 1) && abs(k) < .6 ? c[1] : c[0]) : 0x2b2d33)); } idx[f].push(ligne); }
    for (f = 0; f < 2; f++) for (i = 0; i < nl; i++) for (j = 0; j < nc; j++) t.q(idx[f][i][j], idx[f][i + 1][j], idx[f][i + 1][j + 1], idx[f][i][j + 1]); for (i = 0; i < nl; i++) [0, nc].forEach(function (j) { t.q(idx[0][i][j], idx[0][i + 1][j], idx[1][i + 1][j], idx[1][i][j]); });
    [-.235, .235].forEach(function (z) { t.boite(-.05, .045, z - .03, .05, .08, z + .03, 0xb8bec8); t.tube([[-.1, .032, z], [.1, .032, z]], .012, 0xb8bec8); [-.085, .085].forEach(function (x) { roue(t, x, .03, z, .03, .018, c[1], 0xffffff); }); }); return t.fin(SK.matE);
  }
  function guidonDroit(t, p, l, c, y0) { t.tube([[-p[0] - .05, p[1], p[2]], [p[0] + .05, p[1], p[2]]], .015, c); [-1, 1].forEach(function (s) { t.tube([[s * (p[0] - .06), p[1], p[2]], [s * (p[0] + .06), p[1], p[2]]], .022, 0x22242a); }); void l; void y0; }
  SK.modele = function (genre, n, or) {
    K = SK.K; if (!SK.matE) SK.matE = new K.Phong({ vertexColors: true, side: 2, shininess: 70, specular: 0x555a62 }); var c = or ? OR : COUL[n % 4], g = new K.Group(), ca = new K.Group(), av = new K.Group(), t, G = GEO[genre], r, u = g.userData; g.add(ca, av); u.ca = ca; u.av = av;
    if (genre === 'skate') { ca.add(planche(c)); return g; }
    ca.position.set(G.piv[0], 0, G.piv[2]); av.position.copy(ca.position); var pz = G.piv[2];
    if (genre === 'trot') {
      t = new Tas(K); t.boite(-.062, .07, .0, .062, .098, .74, c[0], 1); t.boite(-.055, .098, .06, .055, .104, .70, 0x2b2d33, 1); t.tube([[0, .085, .04], [0, .16, 0], [0, .24, -.005]], .024, c[0]); t.boite(-.03, .1, .66, .03, .14, .8, 0xb8bec8, 1); roue(t, 0, .055, .74, .055, .013, c[1], 0xffffff); ca.add(t.fin(SK.matE));
      t = new Tas(K); var p = [G.poi[0], G.poi[1], G.poi[2] - pz]; t.tube([[0, .10, -.035], [0, .26, -.005], [0, p[1] - .02, p[2]]], .019, 0xd8dde4); t.boite(-.03, .28, -.03, .03, .36, .03, c[1], 1); guidonDroit(t, p, 0, c[0]); t.boite(-.022, .05, -.055, .022, .13, -.02, c[0], 1); roue(t, 0, .055, -.05, .055, .013, c[1], 0xffffff); av.add(t.fin(SK.matE)); return g;
    }
    var bm = genre === 'bmx', ty = bm ? .70 : .80, P = G.ped, ar = G.ar - pz, rr = G.r, tb = .021; t = new Tas(K);
    var H1 = [0, ty, .035], H0 = [0, ty - .13, .01], BB = [0, P[1], P[2] - pz], ST = [0, G.sel - (bm ? .06 : .12), .27 - pz + (bm ? 0 : .02)], AR = [0, rr, ar];
    t.tube([H0, H1], .028, c[1]); t.tube([H1, ST], tb, c[0]); t.tube([H0, BB], tb * 1.15, c[0]); t.tube([ST, BB], tb, c[0]); [-1, 1].forEach(function (s) { t.tube([[0, BB[1], BB[2]], [s * .05, BB[1], BB[2] + .1], [s * .055, AR[1], AR[2]]], .012, c[0]); t.tube([[0, ST[1], ST[2]], [s * .05, ST[1] - .05, ST[2] + .06], [s * .055, AR[1], AR[2]]], .011, c[0]); });
    t.tube([ST, [0, G.sel, ST[2] + .012]], .015, 0xd8dde4); t.boite(-.045, G.sel, ST[2] - .12, .045, G.sel + .035, ST[2] + .02, 0x2b2d33, 1); t.boite(-.075, G.sel + .004, ST[2] + .0, .075, G.sel + .045, ST[2] + .13, 0x2b2d33, 1); roue(t, .045, BB[1], BB[2], .07, .004, 0xd8dde4, c[1]); ca.add(t.fin(SK.matE));
    r = u.ar = grandeRoue(c[1])(rr); r.position.set(0, AR[1], AR[2]); ca.add(r);
    var pe = u.pe = new K.Group(); pe.position.set(BB[0], BB[1], BB[2]); t = new Tas(K); t.tube([[-.07, 0, 0], [.07, 0, 0]], .016, 0x59606a); [-1, 1].forEach(function (s) { t.tube([[s * .07, 0, 0], [s * .075, 0, s * G.man]], .012, 0xd8dde4); }); pe.add(t.fin(SK.matE)); u.pl = [-1, 1].map(function (s) { var q = new Tas(K); q.boite(-.05, -.012, -.04, .05, .012, .04, 0x2b2d33, 1); var m = q.fin(SK.matE); m.position.set(s * P[0], 0, s * G.man); pe.add(m); return m; }); ca.add(pe);
    var za = G.av - pz; t = new Tas(K); p = [G.poi[0], G.poi[1], G.poi[2] - pz]; t.tube([[0, ty + .02, .04], [0, ty - .15, 0]], .02, 0xd8dde4); t.boite(-.06, ty - .19, -.03, .06, ty - .14, .03, c[1], 1); [-1, 1].forEach(function (s) { t.tube([[s * .05, ty - .16, 0], [s * .05, rr + .1, za * .7], [s * .05, rr, za]], .014, c[1]); });
    if (bm) { t.tube([[0, ty + .03, .035], [0, ty + .05, 0]], .025, 0x59606a); [-1, 1].forEach(function (s) { t.tube([[0, ty + .05, 0], [s * .08, ty + .05, 0], [s * .17, p[1] - .01, p[2] - .01], [s * (p[0] - .05), p[1], p[2]]], .014, c[0]); }); t.tube([[-.125, ty + .18, .03], [.125, ty + .18, .03]], .011, c[0]); } else t.tube([[0, ty + .02, .04], [0, p[1], p[2] - .02]], .022, 0x59606a);
    guidonDroit(t, p, 0, c[0]); av.add(t.fin(SK.matE)); r = u.avr = grandeRoue(c[1])(rr); r.position.set(0, rr, za); av.add(r); return g;
  };

  // ---------- l'état dessiné d'un engin : rempli par skatepark.js (moi) ou reçu de l'ami (jeu à plusieurs) ----------
  SK.etat = function (genre) { return { g: genre, mode: 0, acc: 0, pen: 0, guid: 0, pousse: 0, fi: -1, fk: 0, at: -1, ak: 0, ch: 0, rou: 0, man: 0, t: 0 }; };
  function figure(E) { var L = SK.ENGINS[E.g]; return E.fi < 0 ? null : E.fi === 9 ? L.mega : L.fig[E.fi]; }
  function attrape(E) { return E.at < 0 || E.ak < .02 ? '' : SK.ENGINS[E.g].att[E.at].k; }
  function eas(k) { return k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k) * .55 + k * .45; }
  // place le cadre, le guidon, les roues selon l'état
  SK.animer = function (m, E, dt) {
    var u = m.userData, ca = u.ca, av = u.av, f = figure(E), k = f ? eas(E.fk) : 0, T = 2 * PI, a = attrape(E), q = E.ak, G = GEO[E.g]; E.t += dt; ca.rotation.set(0, 0, 0, 'YXZ'); av.rotation.set(0, E.guid * .5, 0); ca.position.y = 0; ca.position.x = av.position.x = 0;
    if (f) { if (f.c) ca.rotation.set(f.c[0] * k * T, f.c[1] * k * T, f.c[2] * k * T, 'YXZ'); if (f.a) av.rotation.y += f.a * k * T; if (E.g === 'skate') ca.position.y = sin(min(1, E.fk) * PI) * .16; }
    if (a === 'xup') av.rotation.y += q * 2.7; if (a === 'table') { ca.rotation.z = q * 1.0; av.rotation.z = q * 1.0; av.rotation.y += q * .8; ca.position.x = av.position.x = -q * .22; } if (a === 'methode') { ca.rotation.x = q * .25; ca.rotation.z = -q * .5; }
    if (E.mode === 3) { var c = E.ch; ca.position.x = av.position.x = c * .95; ca.rotation.z = -c * (E.g === 'skate' ? PI : 1.35); av.rotation.z = -c * 1.35; ca.position.y = av.position.y = c * (E.g === 'skate' ? .15 : .08); } else av.position.y = 0;
    if (u.ar) { u.ar.rotation.x = -E.rou; u.avr.rotation.x = -E.rou; u.pe.rotation.x = -E.ped || 0; u.pl.forEach(function (p) { p.rotation.x = E.ped || 0; }); } void G;
  };

  // ---------- le héros : tronc (attitude) puis bras et jambes (membres) ----------
  SK.attitude = function (E) {
    return function (R) {
      var a = E.acc, e = E.pen, air = E.mode === 1 ? 1 : 0, k = attrape(E), q = E.ak, s = E.g === 'skate';
      if (E.mode === 3) { var c = E.ch; R('bassin', .25 * c, 0, 0); R('ventre', -.2 * c, 0, 0); R('torse', -.1, 0, sin(E.t * 7) * .08); R('cou', .1, 0, sin(E.t * 7) * .15); R('tete', .1, 0, sin(E.t * 7) * .2); R('brasG', .9, 0, -.9); R('brasD', .9, 0, .9); R('avG', .6, 0, 0); R('avD', .6, 0, 0); return; }
      if (s) {
        var r = k ? q : 0, des = .12 + a * .42 + r * .35; R('bassin', -des * .5, -1.22, 0); R('ventre', -des * .55, .28, e * -.1); R('torse', -des * .5, .34, 0); R('cou', .1 + des * .4, .36, 0); R('tete', .1 + des * .5, .36, 0);
        var o = sin(E.t * 3) * .05, h = E.mode === 2 ? .35 : air * .3; R('brasG', .30, 0, -.75 - a * .25 - h + o + e * .2); R('brasD', .05, 0, .8 + a * .25 + h + o + e * .2); R('avG', .55, 0, 0); R('avD', .6, 0, 0); return;
      }
      var p = .34 + a * .35 + (E.g === 'velo' ? .08 : 0), su = k === 'superman' ? q : 0; if (k === 'mains') p *= 1 - q * .9; p = mix(p, 1.15, su); R('bassin', -p * .5, 0, e * -.06); R('ventre', -p * .3, 0, e * -.1); R('torse', -p * .32, 0, e * -.1); R('cou', p * .42, 0, 0); R('tete', p * .5, 0, 0); R('brasG', .9, 0, -.2); R('brasD', .9, 0, .2); R('avG', .5, 0, 0); R('avD', .5, 0, 0);
    };
  };
  var H = null;
  SK.membres = function (E) {
    return function (s, doigt) {
      H = H || (function () { var M = window.MCHeros, _ = M._, IX = M.IX, OS = M.OS; function d(a, b) { var x = OS[IX[a]].r, y = OS[IX[b]].r; return hyp(x[0] - y[0], x[1] - y[1], x[2] - y[2]); } return { _: _, IX: IX, OS: OS, LC: d('cuisseG', 'tibiaG'), LT: d('tibiaG', 'piedG'), LB: d('brasG', 'avG'), LA: d('avG', 'mainG'), p: OS[IX.piedG].r[1] }; })();
      var _ = H._, IX = H.IX, OS = H.OS, qe = _.qe, qm = _.qm, qv = _.qv, va = _.va, vn = _.vn, vd = _.vd, vx = _.vx, g = E.g, a = E.acc, k = attrape(E), q = E.ak, f = figure(E), fk = f ? sin(min(1, E.fk) * PI) : 0, G = GEO[g];
      function ik(o1, o2, T, pole, la, lb, genou) {
        var P = s.wp[OS[IX[o1]].p], S0 = va(P, qv(s.wq[OS[IX[o1]].p], s.p[IX[o1]])), d = va(T, S0, -1), l = Math.sqrt(vd(d, d)), m = (la + lb) * .998; d = vn(d); l = max(min(l, m), abs(la - lb) + .03); var x = (la * la - lb * lb + l * l) / (2 * l), h = Math.sqrt(max(0, la * la - x * x)), e = vn(va(pole, d, -vd(pole, d))), u = vn(va([d[0] * x, d[1] * x, d[2] * x], e, h)), E1 = va(S0, u, la), F = va(S0, d, l), v = vn(va(F, E1, -1)), n = vn(genou ? vx(d, e) : vx(e, d));
        function rep(w) { var Y = [-w[0], -w[1], -w[2]], Z = vn(vx(n, Y)); return _.qb(vn(vx(Y, Z)), Y, Z); } s.vise(IX[o1], rep(u)); s.vise(IX[o2], rep(v)); return F;
      }
      function jambe(c, T, pole, yaw, pit) { ik('cuisse' + c, 'tibia' + c, [T[0], T[1] + H.p, T[2]], vn(pole), H.LC, H.LT, 1); s.vise(IX['pied' + c], qm(qe(0, yaw || 0, 0), qe(pit || 0, 0, 0))); }
      function bras(c, T, pole, Q) { ik('bras' + c, 'av' + c, T, vn(pole), H.LB, H.LA); if (Q) s.vise(IX['main' + c], Q); }
      function bassin(x, y, z) { s.p[0] = [x, y, z]; s.fk(); }
      var mob = g === 'skate' ? 0 : 1;
      if (E.mode === 3) { var c = E.ch; bassin(0, mix(.85, .16, c), mix(0, .1, c)); jambe('G', [-.14, mix(.1, .02, c), mix(-.1, -.72, c)], [-.3, 1, -.4], .2, mix(0, .9, c)); jambe('D', [.14, mix(.1, .02, c), mix(.2, -.62, c)], [.3, 1, -.4], -.2, mix(0, .9, c)); doigt[0] = doigt[1] = .1; return; }
      var po = E.pousse > 0 ? E.pousse : 0, cy = E.ppo || 0, sol = E.man || 0;   // le pied qui pousse par terre
      if (!mob) {
        var D = .098, bo = SK_planche(E), r = k ? q : 0, y = .90 - a * .34 - r * .16 - po * .05 + fk * .02, des = a * .10 + r * .08; bassin(-.03 - des, y, .03); var hp = f && f.pieds ? fk * .20 : 0;
        var FG = [.0, D + hp, -.20], FD = [.0, D + hp, .22]; if (k === 'methode') { FG[1] += q * .18; FD[1] += q * .18; }
        jambe('G', FG, [1, .1, -.42 - a * .3], -1.0 + po * .8, 0); if (po > .01) { var w = cy * 2 * PI, sz = cos(w), le = max(0, -sin(w)); jambe('D', [mix(.0, .17, po), mix(D, .0 + le * .16, po), mix(.22, .05 - sz * .34, po)], [.4, .1, -1], -1.45 + po * 1.4, po * -.25 * max(0, sz * -1)); } else jambe('D', FD, [1, .1, .35 + a * .3], -1.5, 0);
        if (k) { var m = { indy: ['D', [.12, .11, .05]], melon: ['G', [-.12, .11, -.05]], nez: ['G', [.03, .15, -.40]], queue: ['D', [.03, .15, .40]], methode: ['G', [-.12, .30, -.08]] }[k], F = m[1], p0 = s.wp[IX['main' + m[0]]]; bras(m[0], [mix(p0[0], F[0], q), mix(p0[1], F[1] + .07, q), mix(p0[2], F[2], q)], [m[0] === 'D' ? .3 : -.6, .2, m[0] === 'D' ? 1 : -1]); doigt[m[0] === 'D' ? 1 : 0] = .9; } void bo; return;
      }
      // engins à guidon
      var su = k === 'superman' ? q : 0, bo2 = k === 'boule' ? q : 0, mn = k === 'mains' ? q : f && f.mains ? min(1, fk * 1.6) : 0, pi = f && f.pieds ? min(1, fk * 1.5) : 0, B = g === 'trot' ? [0, .90 - a * .30 - bo2 * .2, .13 + a * .10] : g === 'bmx' ? [0, .93 - a * .20, .20 + a * .10] : [0, 1.0 - a * .14, .24 + a * .10]; if (k === 'table') B[0] += q * .12;
      B[1] += pi * .10 + su * .12; B[2] += su * .42; bassin(B[0], B[1], B[2]); var av = E.guid * .5 + (k === 'xup' ? q * 2.7 : 0) + (k === 'table' ? q * .8 : 0), cz = k === 'table' ? q : 0;
      function dansAvant(x, y, z) { var X = x, Y = y, Z = z - G.piv[2], X1 = X * cos(av) + Z * sin(av), Z1 = -X * sin(av) + Z * cos(av); if (cz) { var xx = X1 * cos(cz) - Y * sin(cz), yy = X1 * sin(cz) + Y * cos(cz); X1 = xx - cz * .22; Y = yy; } return [X1, Y, Z1 + G.piv[2]]; }
      if (k === 'xup') av = E.guid * .5 + q * 1.5;
      [['G', -1], ['D', 1]].forEach(function (o) {
        var c = o[0], n = o[1], t = dansAvant(n * G.poi[0], G.poi[1], G.poi[2]), L = [n * .78, B[1] + .62, B[2] - .12], T = [mix(t[0], L[0], mn), mix(t[1] + .055, L[1], mn), mix(t[2] + .05, L[2], mn)], Q = qm(qm(qe(0, av * (1 - mn), 0), qe(0, 0, n * PI / 2 * .9)), qe(mix(PI / 2 - .35, 1.1, mn), 0, 0)); bras(c, T, [n * .9, -.5, .35], Q); doigt[n > 0 ? 1 : 0] = mix(1.0, .1, mn);
        // les jambes
        var F, pole = [n * .28, .2, -1], yaw = n * -.12, pit = 0;
        if (g === 'trot') { F = n < 0 ? [-.01, G.pont, -.04] : [.02, G.pont, .25]; yaw = -.25; if (n > 0 && po > .01) { var w = cy * 2 * PI, le = max(0, -sin(w)); F = [mix(.02, .17, po), mix(G.pont, le * .16, po), mix(.25, .12 - cos(w) * .36, po)]; } }
        else { var an = E.ped || 0, pz = n * cos(an) * G.man, py = n * sin(an) * G.man; F = [n * G.ped[0], G.ped[1] + py + .012, G.ped[2] + pz + .03]; if (cz) { var x0 = F[0] * cos(cz) - F[1] * sin(cz), y0 = F[0] * sin(cz) + F[1] * cos(cz); F = [x0 - cz * .22, y0, F[2]]; } }
        if (pi) F = [mix(F[0], n * .17, pi), mix(F[1], B[1] - .50, pi), mix(F[2], .02, pi)]; if (su) { F = [mix(F[0], n * .12, su), mix(F[1], B[1] + .02, su), mix(F[2], B[2] + .84, su)]; pole = [n * .2, -1, -.1]; pit = -1.3 * su; }
        if (k === 'cancan' && n > 0) { F = [mix(F[0], g === 'trot' ? .62 : .66, q), mix(F[1], .62, q), mix(F[2], -.16, q)]; pole = [.3, 1, -.6]; pit = .6 * q; } if (k === 'ecart') { F = [mix(F[0], n * .68, q), mix(F[1], .48, q), mix(F[2], .0, q)]; pole = [n, .6, -.6]; } if (bo2) F = [F[0], mix(F[1], F[1] + .06, bo2), F[2]];
        jambe(c, F, pole, yaw, pit);
      }); void sol;
    };
  };
  function SK_planche(E) { return E; }
})();
