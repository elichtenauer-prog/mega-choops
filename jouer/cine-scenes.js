/* MEGA CHOOPS - LES CINÉMATIQUES DU JEU (décembre 2026). L'outil est dans cine.js.
   Les grands moments du jeu passent tous par une annonce (hud:popup). Ici, chaque annonce importante devient une scène :
   on lit son titre, on choisit la mise en scène (TABLE, tout en bas) et le texte de l'annonce devient le titre du film.
   Un autre fichier peut ajouter ses scènes : MCCine.surAnnonce(/LE TITANIC/, function (annonce, C) { return { plans: [...] }; });
   Si la fonction renvoie null, l'annonce normale s'affiche. */
(function () {
  'use strict';
  window.MCCineScenes = function (C) {
    var g = C.jeu, K = C.K, I = C.I, P = g.player, FX = C.FX, W = g.world, sin = Math.sin, cos = Math.cos, PI = Math.PI, min = Math.min, max = Math.max;
    function v(x, y, z) { return new K.V3(x, y, z); }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function sol(x, z, y) { var h = W.topAt(x, z, y + 4, y - 14); return h > -900 ? h + 1 : y; }
    function place() { return (P.vehicle ? P.vehicle.pos : P.pos).clone(); }
    function cap() { return P.vehicle && typeof P.vehicle.yaw === 'number' ? P.vehicle.yaw : P.yaw; }
    // autour d'un point : angle 0 = devant lui, PI = derrière lui (d'après son regard yaw)
    function autour(c, yaw, a, r, h) { return [c.x - sin(yaw + a) * r, c.y + h, c.z - cos(yaw + a) * r]; }
    function texte(q) { return { titre: q.title, texte: K.texte ? K.texte(q.text || '') : q.text, sub: K.texte ? K.texte(q.sub || '') : q.sub, couleur: q.color || '#ffd34d', image: q.weapon && K.icone(q.weapon) || '' }; }
    function coul(q) { return parseInt(String(q.color || '#ffd34d').slice(1, 7), 16) || 0xffd34d; }
    // l'angle où il y a le plus de place pour la caméra
    function angleLibre(c, yaw, angles, r, h) { var best = angles[0], bd = -1; angles.forEach(function (a) { var d = v(-sin(yaw + a) * r, h, -cos(yaw + a) * r), L = d.length(), t = null; d.multiplyScalar(1 / L); try { t = W.raycast(v(c.x, c.y + 1.3, c.z), d, L); } catch (e) { } var q = t && t.t != null ? t.t : L; if (q > bd + .4) { bd = q; best = a; } }); return best; }

    /* ======================= LES GRANDS MÉCHANTS ======================= */
    var STYLE = {
      boss: { c: 0xff3df0, c2: 0x7ff0ff, teinte: 0xb79cff, cri: 1.05 }, fulgor: { c: 0xffe94a, c2: 0xbfe6ff, teinte: 0xbcd0ff, cri: .95 }, gelidor: { c: 0x9fe8ff, c2: 0xffffff, teinte: 0xb0dcff, cri: .6 },
      vortax: { c: 0xff6a2a, c2: 0xc34dff, teinte: 0xffb89a, cri: .7 }, mornax: { c: 0xb89cff, c2: 0x4b2a86, teinte: 0xc8b8ff, cri: .55 }
    };
    var NOM = { boss: ['OBSCURION', 'Le Roi du Néant', '🔮 Esquive ses orbes et saute par-dessus les anneaux !'], fulgor: ['FULGOR', "Le Seigneur de l'Orage"], gelidor: ['GÉLIDOR', 'Le Golem de Givre'], vortax: ['VORTAX', "L'Empereur du Chaos"], mornax: ['MORNAX', 'Le Dévoreur de Couleurs'] };
    function geste(e, nom, d, o) { try { if (e && e.anim && e.anim.play) e.anim.play(nom, d, o); } catch (x) { } }
    // fait vivre un boss pendant que le jeu est figé
    function vivre(e, dt) { if (!e || e.dead || !e.anim || !e.anim.update) return false; try { e.anim.update(dt, { speed: 0, grounded: true, mode: 'ground' }); e.model.position.copy(e.pos); e.model.rotation.y = e.yaw; } catch (x) { return false; } return true; }
    function ambiance(e, S, d) {
      var p = e.pos, H = e.def ? e.def.h : 4;
      if (e.type === 'fulgor') [.1, .75, 1.35].forEach(function (t, i) { C.FX.minuteur(t, function (q, k) { if (k >= 1 && !q.f) { q.f = 1; var a = i * 2.3 + .6; FX.foudre([p.x + cos(a) * 5, sol(p.x + cos(a) * 5, p.z + sin(a) * 5, p.y), p.z + sin(a) * 5], { couleur: S.c2, vol: .5 }); if (i !== 1) C.flash(0xdfeeff, .35, .3); } }); });
      else if (e.type === 'gelidor') FX.braises(p, { couleur: 0xeaf8ff, rayon: 9, haut: 9, monte: -1.6, debit: 60, duree: d, taille: .15 });
      else if (e.type === 'mornax') { FX.voile(function () { return [p.x, p.y + 2, p.z]; }, { couleur: 0x2a1746, rayon: 9, duree: d, force: .7 }); FX.debris(p, { couleurs: [0x1c1230, 0x4b2a86, 0x120a20], duree: d, rayon: 6 }); }
      else FX.braises(p, { couleur: S.c, rayon: 7, haut: 2, debit: 40, duree: d });
      if (e.type === 'boss' || e.type === 'vortax') FX.debris(p, { duree: d, rayon: 6 });
    }
    function tete(e) { var H = e.def ? e.def.h : 4; return function () { return [e.pos.x, e.pos.y + H * .8, e.pos.z]; }; }
    function bossArrive(e, q) {
      var S = STYLE[e.type] || { c: coul(q), c2: 0xffffff, teinte: 0xffffff, cri: .8 }, H = max(2.4, e.def && e.def.h || 4) * (e.type === 'gelidor' ? 1.2 : 1), N = NOM[e.type], vu = C.vue('b-' + (e.type || q.title)); (I.quest.cine = I.quest.cine || {})['b-' + (e.type || q.title)] = 1;
      if (N || e.anim) e.yaw = Math.atan2(-(P.pos.x - e.pos.x), -(P.pos.z - e.pos.z));
      var yaw = e.yaw || Math.atan2(-(P.pos.x - e.pos.x), -(P.pos.z - e.pos.z)), dx = e.pos.x - P.pos.x, dz = e.pos.z - P.pos.z, D = max(.1, Math.hypot(dx, dz)), hy = Math.atan2(-dx, -dz), b = e.pos, pp = place(), vole = b.y - pp.y > 3, fige = !!(N && e.anim), vie = function (k, dt) { if (fige) vivre(e, dt); };
      var T = N ? { titre: N[0], texte: N[1], sub: N[2] || q.text, couleur: q.color || '#ff7cf0' } : texte(q); P.yaw = hy; if (!P.vehicle) P.model.rotation.y = hy;
      var plans = [];
      if (!vu && D > 5) plans.push({ longue: true, // 1. le héros est tout petit, la bête est au loin
        de: { p: autour(pp, hy, PI - .42, 5.8, 1.0), l: [pp.x + dx * .5, pp.y + 1.2 + H * .1, pp.z + dz * .5], f: 46 }, a: { p: autour(pp, hy, PI - .3, 4.9, .7), l: vole ? [(b.x + pp.x) / 2, (b.y + H * .5 + pp.y + .6) / 2, (b.z + pp.z) / 2] : [b.x, b.y + H * .36, b.z], f: vole ? 62 : 40 }, duree: 2.1, doux: 'doux', mur: v(pp.x, pp.y + 1.3, pp.z), pose: C.POSES.peur, fonduE: .35, monde: fige ? 0 : .8, effet: { teinteK: .5, sat: .8, vig: .9 },
        debut: function (c) { if (c) { var U = 0; } C.son('monte', .8, 4); ambiance(e, S, 7); C.son('coeur', .9); geste(e, 'roar', .01); }, image: function (k, dt, s) { vie(k, dt); s.f1 = (s.f1 || 0) - dt; if (s.f1 <= 0) { s.f1 = .7; g.effects.addShake(.32); C.son('boum', .35, .6); } } });
      if (!vu) plans.push({ longue: true, // 2. la caméra monte le long du corps
        de: { p: autour(b, yaw, .6, H * 1.25, .35), l: [b.x, b.y + H * .14, b.z], f: 42, r: .1 }, a: { p: autour(b, yaw, .2, H * 1.35, H * .4), l: [b.x, b.y + H * .7, b.z], f: 40, r: -.03 }, duree: 2.2, doux: 'doux', mur: v(b.x, b.y + H * .5, b.z), heros: false, monde: fige ? 0 : .8, effet: { teinteK: .5, sat: 1, vig: .8 },
        debut: function () { FX.aspire(function () { return [b.x, b.y + H * .6, b.z]; }, { couleur: S.c, rayon: H * 1.3, duree: 2, debit: 60 }); FX.colonne([b.x, b.y - .2, b.z], { couleur: S.c, rayon: H * .42, haut: 26, duree: 2.6, force: .32 }); if (vu) ambiance(e, S, 4); }, image: vie });
      plans.push({ // 3. le cri, l'onde de choc et le nom
        de: { p: autour(b, yaw, -.34, H * 1.9, H * .16), l: [b.x, b.y + H * .66, b.z], f: 56, r: -.05 }, a: { p: autour(b, yaw, -.12, H * 2.95, H * .2), l: [b.x, b.y + H * .42, b.z], f: 44, r: .02 }, duree: vu ? 2 : 3.2, doux: 'sort', mur: v(b.x, b.y + H * .5, b.z), heros: false, monde: fige ? 0 : .8, titreA: vu ? .15 : .55, titre: Object.assign({ place: 'bas' }, T), effet: { teinteK: .35, sat: 1.12, vig: .7 },
        debut: function () { geste(e, 'roar', 1.8); g.audio.play('roar', { pitch: S.cri }); }, image: function (k, dt, s) { vie(k, dt); if (!s.cri && s.tp > .42) { s.cri = 1; C.choc(v(b.x, b.y + H * .8, b.z), 1.3, 1); C.coup({ zoom: 1, aberr: 1.2, lignes: .5 }, 1.3, .1); g.effects.addShake(1); FX.onde([b.x, sol(b.x, b.z, b.y), b.z], { couleur: S.c, rayon: 15, duree: 1.1 }); FX.onde([b.x, sol(b.x, b.z, b.y), b.z], { couleur: S.c2, rayon: 9, duree: .8 }); FX.lumiere([b.x, b.y + H, b.z], S.c, 40, .5, 40); if (e.type === 'fulgor') FX.foudre([b.x + 2.5, b.y, b.z + 1], { couleur: S.c2 }); } } });
      plans.push({ de: { p: autour(b, yaw, -.12, H * 2.95, H * .2), l: [b.x, b.y + H * .42, b.z], f: 44 }, duree: .75, versJeu: .72, heros: true, monde: fige ? 0 : .8, image: vie, debut: function () { C.son('souffle', .7, .8); } });
      return { id: 'boss-' + e.type, priorite: true, plans: plans, image: {}, fin: function () { teinter(null); P.yaw = hy; P.pitch = max(-.2, min(.4, Math.atan2(b.y + H * .5 - P.pos.y - 1.5, D))); }, avant: function () { teinter(S.teinte); } };
    }
    function teinter(c) { var p = g.composer && g.composer.passes.filter(function (x) { return x.uniforms && x.uniforms.uTeinte; })[0]; if (p) p.uniforms.uTeinte.value.set(c == null ? 0xffffff : c); }

    // la chute d'un boss : le dernier coup au ralenti, il s'écroule, puis le héros victorieux
    var chutesVues = new WeakSet();
    function surveillerChutes() {
      var L = window.MCBoss && window.MCBoss.chutes; if (!L) return;
      for (var i = 0; i < L.length; i++) { var c = L[i], e = c.M && c.M.e; if (!e || chutesVues.has(e)) continue; chutesVues.add(e); if (e.isBoss && C.choix !== 'non' && !C.enCours) bossTombe(e); }
    }
    function bossTombe(e) {
      var S = STYLE[e.type] || STYLE.boss, H = e.def.h, b = e.pos, yaw = e.yaw, n = NOM[e.type] ? NOM[e.type][0] : e.def.name.toUpperCase(), hp = place(), faits = {};
      function un(k, f) { if (!faits[k]) { faits[k] = 1; f(); } }
      C.jouer({ id: 'chute-' + e.type, priorite: true, plans: [
        { de: { p: autour(b, yaw, .7, H * 2.3, H * .3), l: [b.x, b.y + H * .52, b.z], f: 46, r: .06 }, a: { p: autour(b, yaw, .35, H * 1.9, H * .25), l: [b.x, b.y + H * .5, b.z], f: 42 }, duree: 1.7, doux: 'lin', monde: .28, mur: v(b.x, b.y + H * .5, b.z), heros: false, effet: { sat: .55, contr: 1.2, vig: .9 }, debut: function () { teinter(S.teinte); C.flash(0xffffff, .75, .5); C.coup({ zoom: 1.2, aberr: 1.4 }, 1.4, .02); C.choc(v(b.x, b.y + H * .6, b.z), 1.4, 1.2); C.son('boum', 1, 2.4); C.son('monte', .5, 1.7); } },
        { de: { p: autour(b, yaw, -.75, H * 2.6, H * .3), l: [b.x, b.y + H * .45, b.z], f: 50 }, a: { p: autour(b, yaw, -1.25, H * 2.9, H * .6), l: [b.x, b.y + H * .2, b.z], f: 52 }, duree: 2.5, doux: 'doux', monde: .95, mur: v(b.x, b.y + H * .5, b.z), heros: false, effet: { sat: 1.1, contr: 1.08, vig: .6 }, image: function (k, dt) { [.12, .3, .46, .6, .72].forEach(function (t, i) { if (k > t) un('r' + i, function () { var a = i * 2.1; FX.colonne([b.x + cos(a) * .5, b.y + .2, b.z + sin(a) * .5], { couleur: i % 2 ? S.c2 : S.c, rayon: .16 + i * .05, haut: 30, duree: 1.7, force: .42 }); g.audio.play('explode', { vol: .3, pitch: 1.3 - i * .1 }); g.effects.addShake(.3); }); }); if (k > .5) un('asp', function () { FX.aspire([b.x, b.y + H * .3, b.z], { couleur: S.c, rayon: H * 1.6, duree: 1.2, debit: 80 }); }); } },
        { de: { p: autour(b, yaw, -1.35, H * 3.2, H * .5), l: [b.x, b.y + H * .4, b.z], f: 52 }, a: { p: autour(b, yaw, -1.5, H * 3.8, H * .8), l: [b.x, b.y + H * .6, b.z], f: 56 }, duree: 1.5, doux: 'sort', monde: 1, mur: v(b.x, b.y + H * .5, b.z), heros: false, debut: function () { teinter(null); C.flash(0xffffff, .7, .45); C.choc(v(b.x, b.y + 1, b.z), 1.8, 1.4); C.coup({ zoom: 1.2, aberr: 1.2 }, .9, .03); g.effects.explosion(v(b.x, b.y + 1.2, b.z), 8); FX.boule([b.x, b.y + 1.5, b.z], { couleur: S.c, rayon: H * 1.5, duree: .9, force: .55 }); FX.onde([b.x, sol(b.x, b.z, b.y), b.z], { couleur: S.c, rayon: 24, duree: 1.4 }); FX.colonne([b.x, b.y, b.z], { couleur: S.c, rayon: .8, haut: 60, duree: 1.7, force: .5 }); C.son('boum', 1, 3); g.effects.addShake(1); } }
      ].concat(triomphe(hp, Math.atan2(-(b.x - hp.x), -(b.z - hp.z)), { titre: 'VICTOIRE !', texte: n.charAt(0) + n.slice(1).toLowerCase() + ' est vaincu !', couleur: '#ffe066', sub: e.type === 'vortax' ? 'TU AS SAUVÉ LES ÎLES !' : '' }, 0xffd34d, 3.6, true)), fin: function () { teinter(null); jeter(/^VICTOIRE/); } });
    }
    // le héros vu d'en bas, bras levé, avec les rayons, les confettis et le titre
    function triomphe(p, yaw, T, c, d, feux) {
      if (P.vehicle) return tourVehicule(T, c, d); var a = angleLibre(p, yaw, [.32, -.45, .9, -1.1, 2.2, PI], 3.6, .3);
      return [{ de: { p: autour(p, yaw, a + .22, 5.6, .5), l: [p.x, p.y + 1.02, p.z], f: 46, r: .03 }, a: { p: autour(p, yaw, a - .12, 4.7, .4), l: [p.x, p.y + 1.04, p.z], f: 44, r: -.02 }, duree: d, doux: 'sort', monde: feux ? .5 : 0, mur: v(p.x, p.y + 1.3, p.z), pose: C.POSES.victoire, titre: Object.assign({ place: 'bas' }, T), titreA: .3, effet: { sat: 1.14, contr: 1.06, vig: .5, flou: .5, teinteK: 0 }, debut: function () { FX.rayons([p.x, p.y + 1.6, p.z], { couleur: c, rayon: 7, duree: max(d, C.lecture(T)) + .6, force: .55 }); FX.confettis([p.x, p.y + .6, p.z]); FX.braises([p.x, p.y, p.z], { couleur: c, rayon: 3, haut: 2.4, duree: d }); C.son('magie', .9); if (feux) FX.feux([p.x, p.y + 2, p.z], { duree: d, rayon: 15 }); } }];
    }
    function tourVehicule(T, c, d) { var ve = P.vehicle, y = cap(), R = ({ plane: 11, jet: 12, heli: 11, tank: 8, sub: 9 })[ve.kind] || 7.5, m = function () { return ve.pos; }; return [{ de: { p: function (k) { return autour(ve.pos, y, .9 - k * 1.5, R, R * .2 + k * .8); }, l: function () { return [ve.pos.x, ve.pos.y + .7, ve.pos.z]; }, f: 44 }, duree: d, doux: 'lin', mur: false, titre: T && Object.assign({ place: 'bas' }, T), titreA: .25, debut: function () { C.son('souffle', .8, 1); if (c) FX.confettis(ve.pos); } }]; }

    /* ======================= LES TRÉSORS, ARMURES, CLÉS ======================= */
    function objet(q) {
      var c = coul(q), T = texte(q), p = place(), court = !q.legendary || q.weapon; if (P.vehicle) return { plans: tourVehicule(T, c, 2.6) }; var y = P.yaw, a = angleLibre(p, y, [.2, -.5, .9, -1.2, 2.4, PI], 3.2, .5);
      return { plans: [{ de: { p: autour(p, y, a + .5, 5.4, 1.2), l: [p.x, p.y + 1.15, p.z], f: 50 }, a: { p: autour(p, y, a - .1, 4.7, .8), l: [p.x, p.y + 1.2, p.z], f: 46 }, duree: court ? 2.4 : 3.2, doux: 'sort', mur: v(p.x, p.y + 1.3, p.z), depuisJeu: .35, pose: /ARMURE|CŒUR EN PLUS|MÉDAILLE/.test(q.title) ? C.POSES.victoire : C.POSES.montre, titre: Object.assign({ place: 'bas', taille: .9 }, T), titreA: .3, effet: { flou: .8, sat: 1.1, vig: .6 }, debut: function () { FX.rayons([p.x, p.y + 2.35, p.z], { couleur: c, rayon: 5.5, duree: 4, force: .8, derriere: .5 }); FX.boule([p.x, p.y + 2.45, p.z], { couleur: c, rayon: .55, duree: 3, force: .8, doux: 'elan' }); FX.onde([p.x, p.y, p.z], { couleur: c, rayon: 5, duree: 1 }); FX.braises([p.x, p.y, p.z], { couleur: c, rayon: 1.6, haut: 2.6, duree: 3, debit: 30 }); C.coup({ zoom: .5, aberr: .5 }, .5); C.son('magie', .8); } }, { de: { p: autour(p, y, a - .1, 4.7, .8), l: [p.x, p.y + 1.2, p.z], f: 46 }, duree: .5, versJeu: .48, mur: v(p.x, p.y + 1.3, p.z) }] };
    }
    function victoire(q) { var p = place(), T = texte(q); return { plans: triomphe(p, P.yaw, T, coul(q), 3.4, true) }; }

    /* ======================= ARRIVER QUELQUE PART ======================= */
    function decouverte(q, o) {
      o = o || {}; var p = place(), y = cap(), T = texte(q), c = coul(q), ve = !!P.vehicle, r = ve ? 9 : 5.2, a = angleLibre(p, y, [PI, PI - .5, PI + .5, 2, -2], r, 2.4), haut = 0;
      // de la place au-dessus ? sinon la caméra reste basse (grotte, maison, tunnel)
      try { var t = W.raycast(v(p.x, p.y + 1.6, p.z), v(0, 1, 0), 16); haut = t && t.t != null ? max(1.2, t.t - 1.2) : 13; } catch (e) { haut = 5; }
      var H = min(haut, o.haut || 12), loin = function (d) { return [p.x - sin(y) * d, p.y, p.z - cos(y) * d]; };
      return { une: false, plans: [
        { de: { p: autour(p, y, a - .5, r * .8, .5), l: [p.x, p.y + 1.3, p.z], f: 42 }, a: { p: autour(p, y, a - .2, r, 1.2), l: [loin(2)[0], p.y + 1.05, loin(2)[2]], f: 46 }, duree: 1.7, doux: 'entre', mur: v(p.x, p.y + 1.4, p.z), fonduE: o.monde ? .5 : 0, depuisJeu: o.monde ? 0 : .5, monde: ve ? 0 : .6, debut: function () { if (o.monde) { C.coup({ tourb: .5, aberr: .8, zoom: .6 }, .9, .01); C.son('monte', .5, 1.4); FX.onde([p.x, p.y, p.z], { couleur: c, rayon: 9 }); } else C.son('souffle', .5, 1.4); } },
        { de: { p: autour(p, y, a - .2, r, 1.2), l: [loin(2)[0], p.y + 1.05, loin(2)[2]], f: 46 }, a: { p: autour(p, y, a + .1, r + H * .75, 1.4 + H), l: [loin(16)[0], p.y + H * .25, loin(16)[2]], f: 62 }, duree: 3.4, doux: 'doux', raccord: .2, mur: v(p.x, p.y + 1.4, p.z), monde: ve ? 0 : .6, titre: Object.assign({ place: '' }, T), titreA: .5, effet: { flou: .35, sat: 1.16, vig: .5 }, debut: function () { FX.braises([p.x, p.y, p.z], { couleur: c, rayon: 9, haut: 6, duree: 4, debit: 26 }); C.son('magie', .5); } },
        { de: { p: autour(p, y, a + .1, r + H * .75, 1.4 + H), l: [loin(16)[0], p.y + H * .25, loin(16)[2]], f: 62 }, duree: .9, versJeu: .88, monde: 0 }] };
    }
    function monde(q) { return decouverte(q, { monde: true }); }

    /* ======================= LES PORTAILS ======================= */
    function portail(obj, c, larg, q, avant) {
      var m = obj.position, y = obj.rotation ? obj.rotation.y : 0, T = texte(q), s = [m.x, m.y - 1.6, m.z], h = place(), face = Math.hypot(h.x - m.x, h.z - m.z) < 30 && ((h.x - m.x) * sin(y) + (h.z - m.z) * cos(y)) < 0 ? -1 : 1, cam = function (a, r, hh) { return [m.x + sin(y + a) * r * face, m.y + hh, m.z + cos(y + a) * r * face]; }, pp = v(m.x, m.y, m.z), pres = Math.hypot(h.x - m.x, h.z - m.z) < 40;
      return { ancre: pres ? null : [m.x + sin(y) * 7 * face, m.y - 1, m.z + cos(y) * 7 * face], priorite: true, plans: (avant || []).concat([
        { de: { p: cam(.8, 11, 2.2), l: [m.x, m.y + .4, m.z], f: 48 }, a: { p: cam(.35, 7.5, .3), l: [m.x, m.y + .4, m.z], f: 42 }, duree: 2.2, doux: 'doux', heros: pres, mur: pp, fonduE: pres ? 0 : .4, monde: .5, effet: { sat: 1, vig: .8 }, debut: function () { FX.aspire([m.x, m.y + .3, m.z], { couleur: c, rayon: 7, duree: 2, debit: 80 }); C.son('monte', .9, 2.2); FX.debris(s, { duree: 2, rayon: 4 }); }, image: function (k, dt, z) { z.q = (z.q || 0) - dt; if (z.q <= 0 && k > .2) { z.q = .3; var a = rnd(0, 6.3); FX.eclair([m.x + cos(a) * 4, m.y + rnd(1, 4), m.z + sin(a) * 4], [m.x, m.y + .3, m.z], { couleur: c, ep: .06, duree: .3 }); } } },
        { de: { p: cam(-.1, 6.5, -.6), l: [m.x, m.y + .6, m.z], f: 50, r: .05 }, a: { p: cam(-.3, 12, 1.2), l: [m.x, m.y + 2, m.z], f: 56 }, duree: 3.4, doux: 'sort', heros: false, mur: pp, monde: .5, titre: Object.assign({ place: 'bas' }, T), titreA: .7, effet: { sat: 1.15, vig: .5 }, debut: function () { C.flash(0xffffff, .7, .4); C.choc(pp, 1.6, 1.3); C.coup({ zoom: 1.1, aberr: 1.2 }, .9, .03); FX.portail([m.x, m.y + .3, m.z], { couleur: c, rayon: larg * 1.5, yaw: y, duree: 4.5, force: .5 }); FX.colonne(s, { couleur: c, rayon: larg * .8, haut: 70, duree: 4.5, force: .22 }); FX.onde(s, { couleur: c, rayon: 17, duree: 1.3 }); FX.rayons([m.x, m.y + .5, m.z], { couleur: c, rayon: 10, duree: 4.5, force: .45 }); g.effects.addShake(.8); C.son('boum', 1, 2.4); g.audio.play('portal'); } }]).concat(pres ? [{ de: { p: cam(-.3, 12, 1.2), l: [m.x, m.y + 2, m.z], f: 56 }, duree: .8, versJeu: .78 }] : [{ de: { p: cam(-.3, 12, 1.2), l: [m.x, m.y + 2, m.z], f: 56 }, duree: .35, fonduS: .33, heros: false }]) };
    }
    function cristaux(q) { // les trois cristaux tournent autour du héros avant d'ouvrir le portail
      var p = place(), y = P.yaw, a = angleLibre(p, y, [.3, -.6, 1.2, PI], 3.6, .8), cs = [0x7ff0ff, 0xff7a3a, 0xffe066];
      return P.vehicle ? [] : [{ longue: true, de: { p: autour(p, y, a + .7, 5.4, .8), l: [p.x, p.y + 1.15, p.z], f: 48 }, a: { p: autour(p, y, a - .3, 4.8, .5), l: [p.x, p.y + 1.25, p.z], f: 44 }, duree: 2.6, doux: 'doux', mur: v(p.x, p.y + 1.3, p.z), pose: C.POSES.montre, texte: 'Les 3 cristaux sont réunis...', debut: function (s) { s.vrai = P.pos.clone(); P.pos.copy(p); P.model.position.copy(p); cs.forEach(function (c, i) { FX.boule(function (k) { var w = k * 9 + i * 2.094, r = 1.5 * (1 - k * k); return [p.x + cos(w) * r, p.y + 1.4 + k * 1.5, p.z + sin(w) * r]; }, { couleur: c, rayon: .32, duree: 2.6, force: 1.3, doux: 'sort' }); }); FX.braises(p, { couleur: 0xffe9a0, rayon: 2, duree: 2.6, debit: 40 }); C.son('magie', .9); C.son('monte', .7, 2.6); }, fin: function (s) { if (s.vrai) { P.pos.copy(s.vrai); P.model.position.copy(s.vrai); } } }];
    }

    /* ======================= LA TIGE GÉANTE ======================= */
    function tige(q) {
      var st = g.places && g.places.P && g.places.P.stalk, ch = g.places && g.places.P && g.places.P.castle; if (!st || !st.base) return victoire(q); var b = st.base, top = st.top, h = top.y - b.y, p = place(), y0 = Math.atan2(p.x - b.x, p.z - b.z), yF = ch ? Math.atan2(top.x - ch.x, top.z - ch.z) : y0, tours = ((yF - y0 - .3 + PI) % 6.2832 + 6.2832) % 6.2832 - PI; // la caméra finit du côté opposé au château
      return { priorite: true, plans: [
        { de: { p: [b.x + sin(y0 + .5) * 9, b.y + 1, b.z + cos(y0 + .5) * 9], l: [b.x, b.y + 2, b.z], f: 50 }, a: { p: [b.x + sin(y0 + .3) * 8, b.y + .6, b.z + cos(y0 + .3) * 8], l: [b.x, b.y + 11, b.z], f: 60 }, duree: 2, doux: 'doux', monde: .4, debut: function () { FX.onde([b.x, b.y, b.z], { couleur: 0x7cff6a, rayon: 14 }); FX.debris([b.x, b.y, b.z], { duree: 2, rayon: 5, couleurs: [0x6b4a2a, 0x4f8a3a, 0x7cff6a] }); FX.colonne([b.x, b.y, b.z], { couleur: 0x7cff6a, rayon: 5, haut: h, duree: 6, force: .1 }); g.effects.addShake(1); C.son('boum', 1, 2); C.son('monte', .8, 5); }, image: function (k, dt) { if (Math.random() < dt * 6) g.effects.addShake(.2); } },
        { de: { p: function (k) { var e = C.DOUX.doux(k), a = yF - (1 - e) * tours; return [b.x + sin(a) * (13 + e * 5), b.y + 2 + e * (h + 5), b.z + cos(a) * (13 + e * 5)]; }, l: function (k) { var e = C.DOUX.doux(k); return [b.x + (top.x - b.x) * e, b.y + 6 + e * h, b.z + (top.z - b.z) * e]; }, f: 58 }, duree: 5.2, doux: 'lin', heros: false, effet: { lignes: .25, sat: 1.15 }, texte: 'Elle monte, elle monte... plus haut que les nuages !', image: function (k, dt) { var e = C.DOUX.doux(k); if (Math.random() < dt * 14) g.effects.burst(v(b.x + rnd(-3, 3), b.y + 6 + e * h, b.z + rnd(-3, 3)), [0x7cff6a, 0x4f8a3a, 0xffffff], 4, 4, 1.2, .2, 6); } },
        { de: { p: [top.x + (ch ? (top.x - ch.x) * .4 : 14), top.y + 9, top.z + (ch ? (top.z - ch.z) * .4 : 14)], l: ch ? [ch.x, ch.y + 6, ch.z] : [top.x, top.y, top.z], f: 60 }, a: { p: [top.x + (ch ? (top.x - ch.x) * .15 : 9), top.y + 13, top.z + (ch ? (top.z - ch.z) * .15 : 9)], l: ch ? [ch.x, ch.y + 8, ch.z] : [top.x, top.y, top.z], f: 50 }, duree: 3.6, doux: 'doux', heros: false, titre: texte(q), titreA: .4, debut: function () { C.son('magie', 1); } },
        { de: { p: [b.x + sin(y0) * 9, b.y + 3, b.z + cos(y0) * 9], l: [p.x, p.y + 1, p.z], f: 55 }, duree: .9, versJeu: .85, fonduE: .3 }] };
    }

    /* ======================= LES ATTAQUES ET LES FACE-À-FACE ======================= */
    function menace(q) {
      var p = place(), T = texte(q), best = null, bs = -1e9; g.enemies.list.forEach(function (e) { if (e.dead || !e.model.visible || e.type === 'p2arbre') return; var d = e.pos.distanceTo(p); if (d > 110) return; var s = (e.def.h || 2) * 9 - d + (/general|colosse/.test(e.type) ? 40 : 0); if (s > bs) { bs = s; best = e; } });
      if (!best) return { plans: decouverte(q).plans, image: { teinteK: .4 }, avant: function () { teinter(0xff9a8a); }, fin: function () { teinter(null); } };
      var e = best, H = e.def.h || 2, y = Math.atan2(-(p.x - e.pos.x), -(p.z - e.pos.z)), hy = Math.atan2(-(e.pos.x - p.x), -(e.pos.z - p.z)), vers = [p.x - sin(hy) * 5, p.y + 1.1, p.z - cos(hy) * 5];
      return { image: { teinteK: .5, sat: .9, vig: .9 }, avant: function () { teinter(0xff9a8a); }, fin: function () { teinter(null); }, plans: [
        { de: { p: function (k) { return autour(e.pos, y, .5 - k * .5, H * 2.1 + 1.6, .5 + H * .2); }, l: function () { return [e.pos.x, e.pos.y + H * .52, e.pos.z]; }, f: 46, r: .06 }, duree: 2.2, doux: 'lin', monde: .45, mur: v(e.pos.x, e.pos.y + H * .6, e.pos.z), heros: false, depuisJeu: .3, debut: function () { C.son('monte', .7, 2); g.audio.play('roar', { pitch: .8, vol: .7 }); C.son('coeur', 1); FX.voile(function () { return [e.pos.x, e.pos.y + 1, e.pos.z]; }, { couleur: 0x7a3a3a, rayon: 9, duree: 3 }); geste(e, 'roar', 1.2); }, image: function (k, dt, s) { s.z = (s.z || 0) - dt; if (s.z < 0) { s.z = .5; g.effects.addShake(.25); C.son('boum', .3, .5); } } },
        { de: { p: autour(p, hy, PI - .85, 6, 1.6), l: vers, f: 54 }, a: { p: autour(p, hy, PI - .5, 7.4, 2.6), l: vers, f: 50 }, duree: 2.4, doux: 'sort', monde: .4, mur: v(p.x, p.y + 1.4, p.z), pose: null, titre: Object.assign({ place: 'bas' }, T), titreA: .2, debut: function () { C.coup({ zoom: .7, aberr: .7 }, .6); } },
        { de: { p: autour(p, hy, PI - .5, 7.4, 2.6), l: vers, f: 50 }, duree: .6, versJeu: .58 }] };
    }
    function furieux(q) { var e = g.enemies.boss; if (!e || e.dead || !e.def) return null; var S = STYLE[e.type] || STYLE.boss, H = max(2.4, e.def.h), y = Math.atan2(-(P.pos.x - e.pos.x), -(P.pos.z - e.pos.z)), b = e.pos.clone(), T = texte(q), rage = /FURIEUX/.test(q.title), fige = !!NOM[e.type]; return { priorite: true, image: { teinteK: .5, vig: .8 }, avant: function () { teinter(rage ? 0xff8a7a : S.teinte); }, fin: function () { teinter(null); }, plans: [{ de: { p: autour(b, y, .35, H * 2.3, H * .25), l: [b.x, b.y + H * .5, b.z], f: 50, r: .06 }, a: { p: autour(b, y, .15, H * 2.75, H * .2), l: [b.x, b.y + H * .42, b.z], f: 46, r: -.03 }, duree: 1.9, doux: 'sort', depuisJeu: .3, heros: false, monde: fige ? 0 : .5, mur: v(b.x, b.y + H * .5, b.z), titre: Object.assign({ place: 'bas' }, T), titreA: .3, debut: function () { geste(e, 'roar', 1.5); g.audio.play('roar', { pitch: S.cri * (rage ? 1.1 : .9) }); C.son('boum', .8); FX.braises(b, { couleur: rage ? 0xff4a2a : S.c, rayon: 4, duree: 2.4, debit: 60 }); FX.boule([b.x, b.y + H * .5, b.z], { couleur: rage ? 0xff4a2a : S.c, rayon: H * 1.1, duree: 1.4, force: .7 }); }, image: function (k, dt, s) { if (fige) vivre(e, dt); if (!s.c1 && s.tp > .35) { s.c1 = 1; C.choc(v(b.x, b.y + H * .7, b.z), 1.1, .8); C.coup({ zoom: .9, aberr: 1.1, lignes: .5 }, 1, .06); g.effects.addShake(.9); FX.onde([b.x, sol(b.x, b.z, b.y), b.z], { couleur: rage ? 0xff4a2a : S.c, rayon: 13 }); } } }, { de: { p: autour(b, y, .15, H * 2.75, H * .2), l: [b.x, b.y + H * .42, b.z], f: 46 }, duree: .55, versJeu: .53, image: function (k, dt) { if (fige) vivre(e, dt); } }] }; }
    function reveil(q) { var e = g.enemies.boss; if (e && !e.dead && e.pos && e.def) return bossArrive(e, q); return menace(q); }

    /* ======================= UN NOUVEL AMI ======================= */
    function ami(q) {
      if (P.vehicle) return null; var p = place(), pet = g.creatures && g.creatures.pet, T = texte(q), y = P.yaw, a, m; if (/BISCUIT/.test(q.title) && pet && pet.pos) { m = pet.pos; y = Math.atan2(-(m.x - p.x), -(m.z - p.z)); } a = angleLibre(p, y, [.8, -.8, 1.5, -1.5, .3], 3.4, .4);
      return { plans: [{ de: { p: autour(p, y, a + .3, 5.2, 1.2), l: function () { return m ? [(p.x + m.x) / 2, p.y + .7, (p.z + m.z) / 2] : [p.x, p.y + 1.1, p.z]; }, f: 46 }, a: { p: autour(p, y, a - .2, 4.6, 1), l: function () { return m ? [(p.x + m.x) / 2, p.y + .75, (p.z + m.z) / 2] : [p.x, p.y + 1.15, p.z]; }, f: 42 }, duree: 4, doux: 'doux', depuisJeu: .5, monde: 1, mur: v(p.x, p.y + 1, p.z), pose: C.POSES.victoire, titre: Object.assign({ place: 'bas' }, T), titreA: .8, effet: { flou: .8, sat: 1.15 }, debut: function () { FX.braises(p, { couleur: 0xff8fbd, rayon: 2, haut: 1.5, duree: 4, debit: 24, taille: .2 }); FX.confettis(p); C.son('magie', 1); } }, { de: { p: autour(p, y, a - .2, 4.6, 1), l: [p.x, p.y + 1.1, p.z], f: 42 }, duree: .5, versJeu: .48 }] };
    }

    /* ======================= LE DÉBUT DE L'AVENTURE ======================= */
    function debut() {
      var p = P.pos.clone(), y = P.yaw, by = sol(p.x, p.z, p.y); p.y = by; var c = v(p.x, p.y + 1.2, p.z), a = angleLibre(p, y, [.5, -.5, 1.1, -1.1, 2.2], 5, .8), haut = 62;
      C.jouer({ id: 'debut', une: true, plans: [
        { de: { p: function (k) { var e = C.DOUX.doux(k), w = y + 2.4 + e * 2.2, r = 95 - e * 58; return [p.x - sin(w) * r, p.y + haut - e * 44, p.z - cos(w) * r]; }, l: function (k) { var e = C.DOUX.doux(k); return [p.x, p.y + 6 - e * 4, p.z]; }, f: 58 }, duree: 5.4, doux: 'lin', main: .1, monde: .8, fonduE: .8, titre: { titre: 'MEGA CHOOPS', texte: 'Des îles perdues dans le ciel...', couleur: '#ffd34d', taille: 1.15 }, titreA: 1.1, effet: { sat: 1.14, flou: .25 }, debut: function () { C.son('souffle', .8, 3); } },
        { de: { p: autour(p, y, a + 2, 17, 7), l: [p.x, p.y + 1.4, p.z], f: 52 }, a: { p: autour(p, y, a + .2, 4.6, .8), l: [p.x, p.y + 1.35, p.z], f: 44 }, duree: 3, doux: 'doux', mur: c, monde: .8, texte: 'Trois méchants veulent les plonger dans le noir.', effet: { sat: 1.1 } },
        { de: { p: autour(p, y, a - .1, 5.4, .45), l: [p.x, p.y + 1.02, p.z], f: 46, r: .03 }, a: { p: autour(p, y, a - .35, 4.8, .4), l: [p.x, p.y + 1.04, p.z], f: 43, r: -.02 }, duree: 2.8, doux: 'sort', mur: c, monde: .6, pose: C.POSES.victoire, texte: "Mais toi, tu es là. L'aventure commence !", debut: function () { FX.rayons([p.x, p.y + 1.6, p.z], { rayon: 6, duree: 3.4, force: .5 }); C.coup({ zoom: .7, aberr: .6 }, .6); C.son('boum', .7); C.son('magie', .8); FX.braises(p, { couleur: 0xffe9a0, rayon: 3, duree: 3 }); } },
        { de: { p: autour(p, y, a - .35, 4.8, .4), l: [p.x, p.y + 1.04, p.z], f: 43 }, duree: 1, versJeu: .98, debut: function () { C.son('souffle', .5, .9); } }] });
    }
    var start0 = g.start; g.start = function (reprise) { var neuf = !reprise, r = start0.apply(this, arguments); if (neuf && I.mode === 'playing' && !C.vue('debut')) g.later(.25, function () { if (I.world === 'iles' && !P.vehicle) debut(); }); return r; };

    /* ======================= LA PREMIÈRE NUIT, LES VÉHICULES ======================= */
    function nuit() { var p = place(), y = cap(); C.jouer({ id: 'nuit', une: true, avant: 0, image: { teinteK: .35 }, plans: [{ de: { p: autour(p, y, PI - .3, P.vehicle ? 9 : 5.5, P.vehicle ? 2.4 : 1), l: [p.x - sin(y) * 10, p.y + 2.6, p.z - cos(y) * 10], f: 50 }, a: { p: autour(p, y, PI, P.vehicle ? 11 : 7.5, P.vehicle ? 2.4 : .9), l: [p.x - sin(y) * 10, p.y + 5.5, p.z - cos(y) * 10], f: 62 }, duree: 3.6, doux: 'doux', depuisJeu: .8, mur: v(p.x, p.y + 1.4, p.z), monde: P.vehicle ? 0 : .5, titre: { titre: 'LA NUIT TOMBE...', texte: '🌙 Les monstres sont plus nombreux dans le noir', sub: 'Trouve un abri ou reste près de la lumière !', couleur: '#9fb4ff', son: 0 }, titreA: .8, debut: function () { teinter(0xa0b4ff); C.son('coeur', .8); C.son('souffle', .5, 3); } }, { de: { p: autour(p, y, PI, P.vehicle ? 11 : 7.5, P.vehicle ? 2.4 : .9), l: [p.x - sin(y) * 10, p.y + 5.5, p.z - cos(y) * 10], f: 62 }, duree: .8, versJeu: .78 }], fin: function () { teinter(null); } }); }
    var VEH = { car: ['LE BUGGY', '🚙 Garde Espace dans un virage pour déraper'], plane: ["L'AVION", '✈️ Prends de la vitesse, puis monte'], heli: ["L'HÉLICOPTÈRE", '🚁 Le roi du ciel'], jet: ['LE JET', '🛩️ Attache ta ceinture !'], tank: ['LE TANK RHINO', '🪖 Lent, mais presque indestructible'] };
    K.on('vehicle:enter', function (e) { var d = VEH[e.kind]; if (!d || C.vue('veh-' + e.kind)) return; g.later(.12, function () { if (!P.vehicle || P.vehicle.kind !== e.kind || C.enCours) return; jeter(new RegExp(d[0].replace(/^L[AE'] ?/, ''), 'i')); C.jouer({ id: 'veh-' + e.kind, une: true, plans: tourVehicule({ titre: d[0], texte: K.texte(d[1]), couleur: '#ffd34d' }, 0, 2.8).concat([{ de: { p: autour(P.vehicle.pos, cap(), -.6, 8, 2), l: P.vehicle.pos.clone(), f: 44 }, duree: .6, versJeu: .58 }]) }); }); });

    /* ======================= QUELLE SCÈNE POUR QUELLE ANNONCE ======================= */
    var TABLE = [
      [/LE PORTAIL EST OUVERT/, function (q) { var o = g.pickups && g.pickups.portal; return o ? portail(o, 0xffc84a, 1.9, q, cristaux(q)) : victoire(q); }],
      [/^PORTAIL OUVERT/, function (q) { var o = g.secrets && g.secrets.megaPortal; return o ? portail(o, 0xff7a3a, 2.2, q) : victoire(q); }],
      [/LA TIGE GÉANTE/, tige],
      [/(SE RÉVEILLE|SURGIT) !$|^OBSCURION, LE ROI/, function (q) { return /GÉANTS/.test(q.title) ? menace(q) : reveil(q); }],
      [/EST FURIEUX !|SE PROTÈGE !|APPELLE SES PETITS|DEVIENT FURIEUX|BRILLE DE MIL/, furieux],
      [/BASE EST ATTAQUÉE|GÉNÉRAL ZOMBIE ARRIVE|ARMURES S'ANIMENT|PIRATES EN VUE|OMBRE GÉANTE/, menace],
      [/^VAGUE (5|10|15|20)\b/, menace],
      [/LE MONDE DU NÉANT|L'ARÈNE DU CHAOS|LA CAVERNE D'OR|LE ROYAUME GRISAILLE|^LES ABYSSES$|LE MONDE DE CRISTAL$|LA CRYPTE DU CHEVALIER|SALLE D'ARMES SECRÈTE/, monde],
      [/T'ADOPTE !|EST NÉ !|VIENT AVEC TOI|EST AVEC TOI !|BAMBOU ARRIVE/, ami],
      [/^LE GRAND DÉSERT$|^CHOOPS-SUR-MER$|LE PORT DES COQUILLAGES|LE VOLCAN GELÉ|LA FAILLE DE VORTAX|SALLE AUX MILLE PIÈCES/, decouverte],
      [/VICTOIRE|VAINCU|BATTU|SAUVÉ|FLEURIT|TERMINÉ|RÉUSSI|RENTRÉ|DÉFENDUE|SOMMET|RALLUMÉ|LE MONDE EST RÉUNI|RENDORMI/, function (q) { return victoire(q); }]
    ], LAISSER = /BON RETOUR|DORT|HALTE|RACCOMPAGNÉ|TU L'AS DÉJÀ|FERMÉE|BLOQUÉE|MÉROU|GARDIENNE|ORDRE DE MISSION|ROYAUME EST SAUVÉ|LE TITANIC|ATLANTIS|KRAKOSS|FOSSE|BATHY|CALMAR|ÉTOILE DES PROFONDEURS/;
    C.surAnnonce = function (motif, f) { TABLE.unshift([motif, f, true]); };
    function choisir(q) {
      var t = String(q.title || ''), i; for (i = 0; i < TABLE.length; i++) if (TABLE[i][0].test(t) && (TABLE[i][2] || !LAISSER.test(t))) { var r = TABLE[i][1](q, C); if (r || TABLE[i][2]) return r; }
      if (LAISSER.test(t)) return null; if (/Nouveau pays découvert/.test(q.text || '')) return decouverte(q); if (q.legendary) return objet(q); return null;
    }
    function jeter(m) { var L = g.hud.popupQueue; for (var i = L.length - 1; i >= 0; i--) if (m.test(L[i].title || '')) L.splice(i, 1); }
    var pasVus = 0;
    // appelé à chaque image, avant que le jeu n'ouvre la prochaine annonce
    C.annonce = function (L) {
      surveillerChutes(); if (C.enCours) return; if (window.MCAeroport && MCAeroport.occupe && MCAeroport.occupe()) return; /* dans l'avion ou en parachute : pas de scène, l'annonce s'affiche simplement */ if (g.night > .55 && !C.vue('nuit') && I.world === 'iles' && !(g.enemies.boss && !g.enemies.boss.dead) && !g.hud.popupOpen && !L.length && I.time > 60) { nuit(); return; }
      if (!L.length || g.hud.popupOpen || g.hud.popupT > .25) return; if (window.MCBoss && window.MCBoss.chutes.length && /VICTOIRE/.test(L[0].title)) return;
      var q = L[0]; if (q.mcVu) return; q.mcVu = 1; if (g.duo && g.duo.actif && g.duo.actif()) return; var gros = /RÉVEILLE|SURGIT|PORTAIL|TIGE|MONDE|ROYAUME|ARÈNE/.test(q.title);
      // deux grandes scènes de suite, ce serait trop long : la deuxième devient un titre qui ne bloque pas le jeu
      if (!gros && C.depuis < C.REG.RELANCE && q.legendary && !LAISSER.test(q.title)) { L.shift(); C.carton(texte(q)); C.son('magie', .5); return; }
      var s = null; try { s = choisir(q); } catch (e) { console.error('ciné scène', q.title, e); } if (!s) return; L.shift(); if (s.avant) s.avant(); s.id = s.id || 'annonce'; if (!C.jouer(s) && s.fin && !C.enCours) { /* coupée : fin() a déjà été appelée */ }
    };
    C.scenes = { debut: debut, nuit: nuit, bossArrive: bossArrive, bossTombe: bossTombe, triomphe: triomphe, objet: objet, decouverte: decouverte, portail: portail, menace: menace, ami: ami, tige: tige, victoire: victoire, choisir: choisir, autour: autour, angleLibre: angleLibre, teinter: teinter, jeter: jeter };
  };
})();
