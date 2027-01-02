/* MEGA CHOOPS - LE SKATEPARK, 3 sur 3 : LA GLISSE, LES FIGURES, LES DÉFIS (janvier 2027)
   Demande d'Edouard : « un skatepark où on peut prendre des trottinettes, des skateboards, des vélos, des BMX », réaliste mais simple, avec des figures, et aller haut.
   - on prend un engin au râtelier (E), on roule partout : le parc, mais aussi les routes et la ville ;
   - Espace : garder = plier les genoux, lâcher = sauter. Sur une grande rampe, on monte tout droit et on retombe dedans ;
   - clic gauche (ou X) + une direction = figure ; clic droit (ou F) maintenu + une direction = attrape ; gauche / droite en l'air = tourner ;
     avancer / reculer en l'air = salto (pas en skateboard) ; les barres s'attrapent toutes seules ; Maj = roue arrière, ou glisser sur le bord d'une rampe ;
   - le jeu aide toujours à bien retomber : une chute ne fait pas mal, et on repart aussitôt ;
   - Tilt et ses 10 défis.
   La forme des rampes : skate-parc.js. Les engins et les figures : skate-engins.js. Branché par outils/brancher-skate.py.
   Avancement dans s, uniquement des valeurs qui grandissent (règle du mode Duo). */
(function () {
  'use strict';
  var OC = window.MCOcean, SK = window.MCSkate; if (!OC || !OC.module || !SK || !SK.ENGINS) return;
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, sq = Math.sqrt, abs = Math.abs, min = Math.min, max = Math.max, hyp = Math.hypot, bas = Math.floor, rond = Math.round;
  // ---------- réglages (tout se change ici) ----------
  var REG = {
    G: 14, GA: 12.5,               // la pesanteur sur les rampes, et en l'air (plus douce : on a le temps de faire des figures)
    SAUT: [4.4, 2.6], BORD: [1.0, 2.6],   // saut à plat (petit appui, appui complet en plus), petit coup de pouce en haut des rampes
    MEGA: 19, CHARGE: .55, VMAX: 24, POMPE: 1.6, POMPE_MAX: 15.5,
    TOLERE: 1.15,                  // à l'atterrissage, de combien on peut être de travers (radians)
    CHUTE: 1.5, IMPACT: 17, SOUFFLE: 1,  // durée d'une chute, choc maximum, temps pour enchaîner un combo
    EXEMPLAIRES: 4,                // engins de chaque sorte (un par joueur)
    VOIR: 300, SHOW: 90, SHOW_PTS: 15000, COMBO: 2000, HAUT: 3, GEANT: 8,
    PIECES: [0, 50, 60, 80, 100, 100, 150, 120, 150, 200, 400]
  };
  var DEFIS = ['', 'Prends un engin au râtelier et roule 5 secondes', 'Saute 3 fois (garde Espace, puis lâche)', 'Saute et fais une figure en l\'air (clic gauche)', 'Saute sur une barre et glisse dessus', 'Envole-toi à plus de 3 mètres au-dessus d\'une rampe', 'Attrape les 8 boulons en or', 'Fais un tour complet en l\'air : un 360', 'Réussis un combo de 2000 points', 'Descends la MÉGA RAMPE et envole-toi à plus de 8 mètres', 'LE GRAND SHOW : 15 000 points en 90 secondes'];
  var AIDES = ['', 'Choisis un engin sur le râtelier, juste derrière moi. Avance, et tourne à gauche et à droite !', 'Garde Espace appuyé pour plier les genoux, puis lâche : plus tu attends, plus tu sautes haut.', 'Pendant que tu es en l\'air, un petit clic gauche. Essaie aussi avec une direction : ça change la figure !', 'Les barres jaunes, rouges, arc-en-ciel : saute au-dessus, tu t\'accroches tout seul. Penche-toi à gauche ou à droite pour garder l\'équilibre.', 'Va dans le half-pipe bleu. Avance tout le temps, et garde Espace en montant : tu monteras plus haut à chaque passage !', 'Il y en a 8 dans le parc, et certains sont très haut au-dessus des rampes. Ils brillent !', 'En l\'air, garde gauche ou droite jusqu\'à avoir fait un tour complet. Lâche, et je t\'aide à retomber droit.', 'Un combo, c\'est plusieurs figures sans s\'arrêter. Figure, barre, encore une figure : les points se multiplient !', 'Roule sur un ascenseur jaune, tout au bout du parc. Il t\'emmène en haut de la tour. Ensuite, fonce sans freiner !', 'Tout le monde te regarde ! Dès que tu roules, tu as 90 secondes pour faire 15 000 points.'];

  var O, K, I, game, tel = false, M = { t: 0, txtT: 0, pres: null, bouge: 0 }, LES = [], G = {}, R = null, vide = { h: 0, n: [0, 1, 0], q: null, parc: false };
  var C = null, mod;            // C : le combo en cours
  function S() { return mod.s; }
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function mix(a, b, t) { return a + (b - a) * t; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function croix(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norme(a) { var l = hyp(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function tourne(v, n, t) { var c = cos(t), s = sin(t), d = dot(n, v) * (1 - c), x = croix(n, v); return [v[0] * c + x[0] * s + n[0] * d, v[1] * c + x[1] * s + n[1] * d, v[2] * c + x[2] * s + n[2] * d]; }
  function aplat(v, n) { var d = dot(v, n); return norme([v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d]); }
  function ecart(a, b, n) { return Math.atan2(dot(croix(a, b), n), dot(a, b)); }   // angle pour aller de a vers b autour de n
  function ang(a) { return Math.atan2(sin(a), cos(a)); }
  function mots(t) { return tel ? t.replace('Espace = sauter · clic gauche ou X = figure · clic droit ou F = attrape', 'Les boutons : Sauter, Figure, Attraper, Glisser').replace('(garde Espace, puis lâche)', '(garde Sauter, puis lâche)').replace('(clic gauche)', '(bouton Figure)').replace('un petit clic gauche', 'touche Figure').replace(/garde Espace/gi, 'garde Sauter').replace('clic droit', 'Attraper').replace('Maj', 'Glisser') : t; }
  function dire(t, s) { M.txt = mots(t); M.txtT = s || 2.5; }

  // =====================================================================================
  //  1. LE SOL SOUS LES ROUES : les rampes du parc, et partout ailleurs les blocs du monde
  // =====================================================================================
  function sol(x, z, y, o) {
    o = o || vide; var W = O.W, k, b, n = 0; o.n = [0, 1, 0]; o.q = null; o.parc = SK.dans(x, z);
    if (o.parc) { var q = SK.H(x - SK.X, z - SK.Z, o.Q || (o.Q = {})); o.h = SK.SOL + q.h; o.q = q; if (q.gu || q.gw) { k = 1 / sq(1 + q.gu * q.gu + q.gw * q.gw); o.n = [-q.gu * k, k, -q.gw * k]; } for (b = bas(y + 1.2); b >= 22 && b + 1 > o.h && n++ < 4; b--) if (W.solid(x, b + .5, z)) { o.h = b + 1; o.n = [0, 1, 0]; o.q = null; break; } return o; }
    for (b = bas(y + 1.3); n++ < 30 && b > 0; b--) if (W.solid(x, b + .5, z)) { o.h = b + 1; return o; } o.h = -99; return o;
  }

  // =====================================================================================
  //  2. LES ENGINS (des véhicules du jeu : même bouton E, même mode Duo)
  // =====================================================================================
  function creer(genre, n) {
    var g = new K.Group(), kind = 'glisse-' + genre, L = SK.ENGINS[genre], d = { kind: kind, nom: L.nom, modele: g, x: SK.X, z: SK.Z, yaw: 0, long: 1.2, large: .5, rayon: .45, enterR: .01, exitOff: .9, siege: { x: 0, y: .78, z: 0, stand: true }, boutons: ['Figure', 'Sauter', 'Glisser', 'Attraper'] };
    var B = new OC.Bateau(O, d), E = SK.etat(genre); B.marin = false; B.fixed = true; B.heavy = true; B.glisse = genre; B.num = n; B.E = E; B.peau = null; B.passagers = []; B.spawn = { x: SK.X, y: -30, z: SK.Z, yaw: 0 }; B.reset = function () { garer(B); };
    B.surf = { attitude: SK.attitude(E), membres: SK.membres(E), pose: { mode: 'debout', haut: .85 }, envoi: function () { return coder(E); }, recoit: function (c) { decoder(E, c); B.vuT = I.time; } };
    B.update = function (dt, inp, moi) { conduire(B, dt, inp, moi); }; B.camera = function (cam, dt) { camera(B, cam, dt); }; game.vehicles.list.push(B); LES.push(B); garer(B); return B;
  }
  // ce que l'ami doit voir : l'état de la figure, dans un seul nombre
  function coder(E) { return (E.mode + 8 * rond(borne(E.acc, 0, 1) * 7) + 64 * (E.fi < 0 ? 0 : E.fi + 1) + 1024 * rond(borne(E.fk, 0, 1) * 31) + 32768 * (E.at < 0 ? 0 : E.at + 1) + 262144 * (E.pousse > .3 ? 1 : 0) + 524288 * (E.or ? 1 : 0)) | 0; }
  function decoder(E, c) { if (typeof c !== 'number' || !isFinite(c)) return; c = c | 0; E.mode = c & 7; if (E.mode > 4) E.mode = 0; E.acc = mix(E.acc, (c >> 3 & 7) / 7, .3); var f = (c >> 6 & 15) - 1, k = (c >> 10 & 31) / 31; if (f !== 9 && f > 4) f = -1; E.fk = f === E.fi && k > E.fk ? mix(E.fk, k, .5) : k; E.fi = f; var a = (c >> 15 & 7) - 1; E.ak = mix(E.ak, a >= 0 ? 1 : 0, .25); if (a >= 0) E.at = min(a, 4); else if (E.ak < .04) E.at = -1; E.poB = c >> 18 & 1; E.or = c >> 19 & 1; E.ch = mix(E.ch, E.mode === 3 ? 1 : 0, .2); }
  function habiller(B, or) { var c = or ? 'or' : 'n'; if (B.coul === c) return; B.coul = c; if (B.peau) B.model.remove(B.peau); B.peau = SK.modele(B.glisse, B.num, or); B.E.or = or ? 1 : 0; B.model.add(B.peau); }
  function garer(B) { B.sorti = false; B.enterR = .01; B.pos.set(SK.X, -30, SK.Z); B.vel.set(0, 0, 0); B._snap = true; B.model.position.copy(B.pos); if (B._p0) { B._p0.copy(B.pos); B._p1.copy(B.pos); } B.model.visible = false; }
  function suivi(B) { return B.vuT != null && I.time - B.vuT < .6; }   // un ami est dessus
  function prendre(genre) {
    var B = null; LES.forEach(function (b) { if (!B && b.glisse === genre && !b.sorti && !suivi(b)) B = b; }); if (!B) LES.forEach(function (b) { if (!B && b.glisse === genre && !suivi(b)) B = b; }); if (!B) { dire('Ils sont tous pris !'); return; }
    LES.forEach(function (b) { if (b.sorti && b !== B && !suivi(b)) garer(b); }); B.model.visible = true; habiller(B, S().q > 10); var p = game.player.pos; B.sorti = true; B.enterR = 2; B.pos.set(p.x, p.y, p.z); B.yaw = PI; B._snap = true; game.vehicles.enter(B); if (!S().q) S().q = 1; O.son('pickup'); return B;
  }
  function commencer(B) {
    R = { B: B, mode: 0, f: [-sin(B.yaw), 0, -cos(B.yaw)], n: [0, 1, 0], v: 0, dec: 0, ch: 0, vel: [0, 0, 0], t: 0, rt: 0, flip: 0, sal: null, fig: null, att: null, man: 0, mj: 1, bon: null, L: SK.ENGINS[B.glisse] }; C = null; M.cd = null; if (game.player.view === 'first') { game.player.view = 'third'; M.vue1 = 1; }
    var q = sol(B.pos.x, B.pos.z, B.pos.y + .6); if (q.h > -50 && abs(q.h - B.pos.y) < 3) B.pos.y = q.h; M.score = M.score || 0; B.E.ch = 0;
    dire(B.glisse === 'skate' || !R.L.flip ? '🛹 Espace = sauter · clic gauche ou X = figure · clic droit ou F = attrape' : R.L.ico + ' Espace = sauter · clic gauche ou X = figure · clic droit ou F = attrape', 4.5);
  }
  function arreter(B) { bruitRoues(0); R = null; C = null; M.show = null; if (M.vue1) { game.player.view = 'first'; M.vue1 = 0; } B.surf.pose.haut = .85; B.E.mode = 0; B.E.fi = B.E.at = -1; B.E.pousse = B.E.man = B.E.acc = 0; B.vel.set(0, 0, 0); if (I.world !== 'iles') garer(B); }

  // ---------- le combo ----------
  function plus(nom, pts, cle) { if (!C) C = { pts: 0, L: [], vus: {}, n: 0, T: 0 }; var k = cle || nom, f = C.vus[k] = (C.vus[k] || 0) + 1; C.pts += pts / (1 + .5 * (f - 1)); if (f === 1) C.n++; C.L.push(nom); if (C.L.length > 30) C.L.shift(); C.T = REG.SOUFFLE; }
  function encaisser() {
    if (!C) return; var t = rond(C.pts * C.n / 5) * 5, s = S(), c = C; C = null; if (t < 20) return; M.score += t; if (M.show) M.show.pts += t; M.jauge = min(1, (M.jauge || 0) + t / 3500); if (M.jauge >= 1 && !M.pret) { M.pret = true; dire('🔥 MÉGA FIGURE PRÊTE ! Envole-toi haut et fais une figure', 4); O.son('gate', { pitch: 1.4 }); }
    var rec = t > s.rec; if (!M.gros || !M.gros.titre) M.gros = { t: t, n: c.n, T: 2.6, rec: rec && t > 300 }; if (rec) s.rec = t; O.son(t > 800 ? 'victory' : 'coin', { vol: t > 800 ? .5 : .8, pitch: 1 + min(.6, t / 4000) }); if (t > 600) M.joie = 2.2; if (t >= REG.COMBO) valide(8); O.sauver();
  }
  function perdu() { C = null; }

  // ---------- décoller, prévoir, retomber ----------
  function decoller(vel, vert, lib) {
    var p = R.B.pos; R.mode = 1; R.vel = vel; R.vert = vert || null; R.ta = 0; R.tour = 0; R.main = 0; R.y0 = lib == null ? p.y : lib; R.ym = p.y; R.auto = R.camS = 0; R.sal = null; R.flip = 0; R.saltos = 0; R.prevT = 0; R.ch = R.ch > 0 ? R.ch : 0; R.avA = R.avB = false; R.man = 0; if (dot(aplat(R.f, R.n), R.f) < .99) R.f = aplat(R.f, R.n); R.f = tourne(R.f, R.n, R.dec); R.dec = 0; prevoir();
    if (vert) { var l = R.f[0] * R.n[2] - R.f[2] * R.n[0]; R.sens = abs(l) > .04 ? (l > 0 ? 1 : -1) : M.sens || 1; }
  }
  // où et quand on va toucher : sert à tourner l'engin juste comme il faut
  var pv = { h: 0, n: null, q: null };
  function prevoir() {
    var p = R.B.pos, v = R.vel, t = 0, x = p.x, y = p.y, z = p.z, vy = v[1], h = 1 / 30; R.prevT = .1;
    if (R.vert) { var s = SK.SOL + R.vert.h - .9, d = vy * vy + 2 * REG.GA * (y - s); R.reste = d > 0 ? (vy + sq(d)) / REG.GA : 0; R.nL = R.vert.n; R.vL = [v[0], min(-2, vy - REG.GA * R.reste), v[2]]; return; }
    while (t < 5) { t += h; vy -= REG.GA * h; x += v[0] * h; y += vy * h; z += v[2] * h; if (vy < 0 || y < p.y - 1) { sol(x, z, y, pv); if (y <= pv.h) break; } } R.reste = t; R.nL = pv.n || [0, 1, 0]; R.vL = [v[0], vy, v[2]];
  }
  function visee() { var d = R.vL, n = R.n, k = dot(d, R.nL), w = [d[0] - R.nL[0] * k, d[1] - R.nL[1] * k, d[2] - R.nL[2] * k]; if (hyp(w[0], w[1], w[2]) < .6) return null; k = dot(w, n); w = [w[0] - n[0] * k, w[1] - n[1] * k, w[2] - n[2] * k]; return hyp(w[0], w[1], w[2]) < .05 ? null : norme(w); }
  function direction(c) { return c.tr > .3 ? 1 : c.tr < -.3 ? 2 : c.av > .3 ? 3 : c.av < -.3 ? 4 : 0; }

  function enLair(dt, c) {
    var B = R.B, p = B.pos, v = R.vel, E = B.E, L = R.L; R.ta += dt; R.t += dt; v[1] -= REG.GA * dt; var ox = p.x, oz = p.z, oy = p.y; p.x += v[0] * dt; p.y += v[1] * dt; p.z += v[2] * dt; R.ym = max(R.ym, p.y);
    if (R.vert) { var di = [0, 0], bd = SK.bord(R.vert, p.x - SK.X, p.z - SK.Z, di), vo = v[0] * di[0] + v[2] * di[1]; v[0] -= di[0] * vo; v[2] -= di[1] * vo; var dx = borne(-.28 - bd, -2.4 * dt, 1.2 * dt); p.x += di[0] * dx; p.z += di[1] * dx; }
    R.prevT -= dt; R.reste -= dt; if (R.prevT <= 0) prevoir();
    // l'engin se prépare à la pente d'arrivée
    if (!R.vert) { var k = min(1, dt / max(.12, R.reste) * 1.3); R.n = norme([mix(R.n[0], R.nL[0], k), mix(R.n[1], R.nL[1], k), mix(R.n[2], R.nL[2], k)]); R.f = aplat(R.f, R.n); }
    // tourner
    var da = 0, but = visee(), rel = but ? ecart(R.f, but, R.n) : 0; if (c.tr) { if (!R.main) { R.main = 1; R.sens = c.tr > 0 ? 1 : -1; } da = c.tr * L.spin * dt; R.vs = c.tr * L.spin; }
    else if (but) { if (!R.main && R.vert) { if (R.ta > .12) { var av = ang(rel); if (av * R.sens < -.25) av += R.sens * 2 * PI; da = av * min(1, dt * 2.1 / max(.1, R.reste)); } } else { var vers = abs(rel) < PI / 2 ? rel : ang(rel - PI); if (R.main && abs(vers) > .1 && vers * R.sens < 0 && R.reste > .45) vers += R.sens * PI; da = borne(vers, -7.5 * dt, 7.5 * dt) * (R.reste < .25 ? 1 : .85); } }
    R.f = tourne(R.f, R.n, da); R.tour += da;
    // figures, attrapes, saltos
    var f = R.fig; if (f) { f.t += dt; if (f.t >= f.d) { plus(f.def.n, f.def.p, 'f' + f.i); R.faites = (R.faites || 0) + 1; valide(3); O.son('coin', { pitch: 1.25, vol: .5 }); if (f.i === 9) { M.joie = 3; O.eclat(p.x, p.y + 1, p.z, [0xff7a1a, 0xffd34d, 0xff3a3a], 40); } R.fig = null; } }
    if (c.fig && !R.fig && !R.att) { var i = direction(c), def = L.fig[i]; if (M.pret && R.reste > L.mega.d + .1) { i = 9; def = L.mega; M.pret = false; M.jauge = 0; dire('🔥 ' + def.n + ' !', 2); O.son('gate', { pitch: .8 }); } var du = def.d; if (R.reste < du * .8) R.trop = 1; else if (R.reste < du + .06) du = max(.3, R.reste - .06); if (!R.trop) { R.fig = { def: def, i: i, t: 0, d: du }; O.son('jump', { pitch: 1.5, vol: .5 }); } else if (!M.txtT || M.txtT < .5) dire('Trop bas ! Saute plus haut, puis fais ta figure', 1.4); R.trop = 0; }
    if (c.att && !R.fig) { if (!R.att) { var j = direction(c); R.att = { def: L.att[j], i: j, t: 0 }; E.at = j; } R.att.t += dt; if (R.reste < .22) lacher(); } else if (R.att && !c.att) lacher();
    if (L.flip) { if (!c.av) R.neutre = 1; if (c.av && R.neutre && !R.sal && !R.fig && !R.att && R.reste > .72 && abs(c.av) > .6) { R.sal = { s: c.av > 0 ? -1 : 1, t: 0, d: min(.95, R.reste - .08) }; R.neutre = 0; } if (R.sal) { R.sal.t += dt; var u = R.sal.t / R.sal.d; R.flip = R.sal.s * 2 * PI * (u >= 1 ? 1 : u * u * (3 - 2 * u)); if (u >= 1) { R.saltos++; plus(R.sal.s > 0 ? 'SALTO ARRIÈRE' : 'SALTO AVANT', 320, 'salto' + R.sal.s); O.son('coin', { pitch: 1.4 }); R.sal = null; R.flip = 0; } } }
    // une barre ?
    if (!(R.rt > 0) && v[1] < 2 && !R.fig && !R.sal && SK.dans(p.x, p.z)) { var g = c.gl, r = SK.railPres(p.x - SK.X, p.y - SK.SOL, p.z - SK.Z, g ? 1.25 : .62, function (r) { return g || r.bord !== 1; }); if (r && accrocher(r, c)) return; } R.rt -= dt;
    // toucher
    sol(p.x, p.z, max(p.y, oy), R.q || (R.q = { n: null })); var q = R.q; if (OC.eau(p.x, p.y + .4, p.z) && q.h < OC.MER - .4) { plouf(); return; } if (p.y > q.h) return;
    if (q.h - oy > .55 && !(q.q && q.q.pc && q.n[1] < .9)) { p.x = ox; p.z = oz; v[0] *= -.25; v[2] *= -.25; if (v[1] > 0) v[1] *= .5; return; }   // un mur
    p.y = q.h; if (v[1] < 1) atterrir(q); else if (q.h - oy > .1) { R.n = q.n; }
  }
  function lacher() { var a = R.att; if (a && a.t > .16) { plus(a.def.n, 40 + a.def.p * min(1.6, a.t), 'a' + a.i); valide(3); } R.att = null; }
  function atterrir(q) {
    var v = R.vel, n = q.n, k = dot(v, n), t = [v[0] - n[0] * k, v[1] - n[1] * k, v[2] - n[2] * k], vt = hyp(t[0], t[1], t[2]), dir = vt > .4 ? norme(t) : aplat(R.f, n), fa = aplat(R.f, n), rel = ecart(fa, dir, n), ar = abs(rel), tom = false; if (R.att) lacher();
    if (R.fig) { if (R.fig.t / R.fig.d > .68) { plus(R.fig.def.n, R.fig.def.p, 'f' + R.fig.i); valide(3); } else tom = true; R.fig = null; } if (R.sal) { if (R.sal.t / R.sal.d > .78) { R.saltos++; plus('SALTO', 320, 'salto' + R.sal.s); } else tom = true; R.sal = null; } if (-k > REG.IMPACT) tom = true; if (ar > REG.TOLERE && ar < PI - REG.TOLERE && vt > 2) tom = true;
    var haut = R.ym - R.y0; R.flip = 0; R.mode = 0; R.n = n; R.v = vt; R.f = dir; R.dec = ang(-rel); R.ecr = min(1, -k / 9); O.son('hit', { vol: min(.7, .15 - k * .05), pitch: .8 });
    if (tom) { tomber(-k > REG.IMPACT ? 'Ouh là, trop haut ! Atterris sur une pente' : ''); return; }
    if (R.vert) M.sens = -(R.sens || 1);
    var d = rond(abs(R.tour) / PI) * 180, base = R.vert ? 360 : 180; if (d >= base && R.main) { plus(d + '', d * (d >= 720 ? 1.2 : .8), 'tour' + d); if (d >= 360) valide(7); }
    if (haut > 1.4) { var hh = rond(haut * 10) / 10; M.haut = { v: hh, T: 2.2 }; if (haut > 2) plus('Envol ' + String(hh).replace('.', ',') + ' m', haut * 45, 'envol'); if (hh * 10 > S().haut) S().haut = rond(hh * 10); if (R.q && R.q.parc) { if (haut >= REG.HAUT) valide(5); if (haut >= REG.GEANT && R.vert) valide(9); } if (haut > 6) M.joie = 2.5; }
    if (C) C.T = REG.SOUFFLE; if (vt > 3 && game.effects.puff && !window.MCBasique) game.effects.puff(M.v3.set(R.B.pos.x, R.B.pos.y + .1, R.B.pos.z), { n: 3, color: 0xe8e2d4, size: .25, grow: .7, life: .45, rise: .5, spread: .5, alpha: .45 });
  }
  function tomber(t) { perdu(); R.mode = 3; R.tc = REG.CHUTE; R.man = 0; R.v *= .55; O.son('hit'); O.eclat(R.B.pos.x, R.B.pos.y + .5, R.B.pos.z, [0xffffff, 0xffe04a], 12); dire(t || ['Presque ! On recommence.', 'Oups ! Même les champions tombent.', 'Aïe aïe aïe... Allez, debout !'][bas(Math.random() * 3)], 2); }
  function plouf() { var B = R.B; game.vehicles.exit(true); garer(B); game.player.pos.y = max(game.player.pos.y, OC.MER); O.son('wave'); dire('💦 Plouf ! Les roulettes ne flottent pas. Ton engin est rentré au râtelier', 4); }

  // ---------- les barres ----------
  function accrocher(r, c) {
    var o = SK.surRail(r.r, r.d, {}), v = R.vel, vh = hyp(v[0], v[2]), d = v[0] * o.d[0] + v[1] * o.d[1] + v[2] * o.d[2], a = vh > .1 ? abs(v[0] * o.d[0] + v[2] * o.d[2]) / vh : 1; if (R.vert) { if (abs(d) < .8) { d = (R.sens || 1) * 4; } } else if (a < .4 || vh < 1.5) return false;
    var P0 = R.B.pos; R.off = [P0.x - SK.X - o.u, P0.y - SK.SOL - o.y, P0.z - SK.Z - o.w]; lacherTout(); R.mode = 2; R.rail = { r: r.r, d: r.d, s: d >= 0 ? 1 : -1, v: borne(max(abs(d), vh * .85), 5, 14), t: 0, b: (Math.random() < .5 ? -1 : 1) * .05, trav: abs(c.tr) > .3 && R.L.emp < .4 ? 1 : 0 }; R.flip = 0; R.saltos = 0;
    var n = R.B.glisse === 'skate' ? (R.rail.trav ? 'Boardslide' : '50-50') : R.rail.trav ? 'Glissade en travers' : 'Grind'; plus(n + ' sur ' + r.r.nom, 90, 'g' + r.r.nom + R.rail.trav); O.son('gate', { pitch: 1.8, vol: .35 }); return true;
  }
  function lacherTout() { var d = rond(abs(R.tour) / PI) * 180; if (d >= 180 && R.main) plus(d + '', d * .8, 'tour' + d); if (R.att) lacher(); R.fig = R.sal = null; }
  function glisser(dt, c) {
    var g = R.rail, B = R.B, p = B.pos, o = SK.surRail(g.r, borne(g.d, 0, g.r.L), {}); g.t += dt; g.v = borne(g.v - REG.G * o.d[1] * g.s * dt - .5 * dt, 4, 15); g.d += g.s * g.v * dt; var fin = g.d < 0 || g.d > g.r.L; if (g.r.boucle) { g.d = (g.d + g.r.L) % g.r.L; fin = false; }
    o = SK.surRail(g.r, borne(g.d, 0, g.r.L), o); p.set(SK.X + o.u, SK.SOL + o.y, SK.Z + o.w); var d = [o.d[0] * g.s, o.d[1] * g.s, o.d[2] * g.s]; R.f = norme([mix(R.f[0], d[0], .4), mix(R.f[1], d[1], .4), mix(R.f[2], d[2], .4)]); if (dot(R.f, d) < .2) R.f = d; R.n = norme(croix(croix(d, [0, 1, 0]), d)); R.dec = mix(R.dec, g.trav ? PI / 2 : 0, min(1, dt * 12)); R.v = g.v;
    if (C) { C.pts += 130 * dt; C.T = REG.SOUFFLE; } if (g.t > .55) valide(4); g.b += (g.b * (.7 + g.t * .28) + sin(g.t * 2.3 + g.d) * .16) * dt - c.tr * 2.3 * dt * (abs(g.b) > .02 ? 1 : .3);
    if (Math.random() < dt * (window.MCBasique ? 5 : 24)) O.eclat(p.x, p.y, p.z, [0xffe08a, 0xfff6c8], 1);
    var v = [d[0] * g.v, max(0, d[1] * g.v), d[2] * g.v], lat = croix(d, [0, 1, 0]), dr = [0, 0];
    if (c.lache != null) { v[1] += REG.SAUT[0] + REG.SAUT[1] * c.lache * .6; v[0] -= lat[0] * c.tr * 2.4; v[2] -= lat[2] * c.tr * 2.4; quitterRail(v, g, dr); O.son('jump'); } else if (fin) { v[1] += .8; quitterRail(v, g, dr); } else if (abs(g.b) > 1) { var s = g.b > 0 ? -1 : 1; v[1] += 1.5; v[0] -= lat[0] * s * 1.8; v[2] -= lat[2] * s * 1.8; quitterRail(v, g, dr); dire('Perdu l\'équilibre ! Penche-toi de l\'autre côté', 1.6); }
  }
  function quitterRail(v, g) { if (g.r.bord === 1) { var p = R.B.pos, e = .5, a = SK.H(p.x - SK.X + e, p.z - SK.Z).h - SK.H(p.x - SK.X - e, p.z - SK.Z).h, b = SK.H(p.x - SK.X, p.z - SK.Z + e).h - SK.H(p.x - SK.X, p.z - SK.Z - e).h, l = hyp(a, b) || 1; v[0] -= a / l * 1.6; v[2] -= b / l * 1.6; } R.rail = null; R.rt = .35; R.neutre = 0; decoller(v, null, R.B.pos.y); }

  // ---------- rouler ----------
  function sauter(k, q) {
    var n = R.n, v = R.v, f = R.f, s = S(); k *= 1; O.son('jump'); s.sa++; if (s.sa - s.sa0 >= 3) valide(2);
    if (q && SK.estBord(q) && n[1] < .8 && f[1] > .2) { var w = v + REG.BORD[0] + REG.BORD[1] * k; envoler(q, [f[0] * w, f[1] * w, f[2] * w]); return; }
    var j = (REG.SAUT[0] + REG.SAUT[1] * k) * R.L.saut; decoller([f[0] * v + n[0] * j * .6, f[1] * v + j * (.5 + .5 * n[1]), f[2] * v + n[2] * j * .6], null);
  }
  function envoler(q, v) { var l = { pc: q.pc, sg: q.sg, h: q.pc.ax === 'bol' ? q.pc.h : q.sg.top, n: R.n.slice() }, d = [0, 0]; SK.bord(l, R.B.pos.x - SK.X, R.B.pos.z - SK.Z, d); var th = (q.pc.ax === 'bol' ? 78 : q.sg.th * 180 / PI) * PI / 180; l.n = [-d[0] * sin(th), cos(th), -d[1] * sin(th)]; R.n = l.n; R.f = aplat(R.f, R.n); decoller(v, l, SK.SOL + l.h); }
  function rouler(dt, c) {
    var B = R.B, p = B.pos, L = R.L, q = R.qa || (R.qa = {}), n, f = R.f, v = R.v; R.t += dt; sol(p.x, p.z, p.y + .1, q); n = R.n = q.n; f = R.f = aplat(f, n); R.q = q;
    if (q.h < -50) { decoller([f[0] * v, 0, f[2] * v], null); return; }
    var av = c.av, plat = n[1] > .93, g = -REG.G * f[1], poussee = 0; if (av > 0 && v < L.vmax && n[1] > .8) poussee = L.acc * av * (1 - v / L.vmax * .75) * (R.man ? .2 : 1); if (av < 0) poussee = v > .15 ? -9 : 0;
    if (n[1] < .97 && av > 0 && v < REG.POMPE_MAX && abs(f[1]) > .2) poussee += REG.POMPE + (c.saut ? .6 : 0);   // on pompe dans les courbes
    if (av > 0 && v < REG.MEGA && f[0] > .7 && q.parc && p.z - SK.Z > 15 && p.x - SK.X > -30 && p.x - SK.X < 36) poussee += 11;   // les flèches de la Méga Rampe donnent de l'élan
    if (c.ch > 0 && plat && v < L.vmax) poussee += 1.5; v += (g + poussee - .1 * (v > .1 ? 1 : 0) - .0055 * v * v) * dt; if (v > REG.VMAX) v = REG.VMAX;
    if (av < 0 && v < .2 && plat) v = 0; if (v < 0) { v = -v; f = [-f[0], -f[1], -f[2]]; R.dec = ang(R.dec + PI); }
    // tourner ; sur une pente raide et sans vitesse, l'engin se remet dans la descente
    var vt = c.tr * L.tourne * (v < .6 ? .7 : 1 / (1 + max(0, v - 5) * .05)) * (n[1] < .7 ? .8 : 1); if (v < .25 && plat && c.tr) vt *= .8; f = tourne(f, n, vt * dt); if (n[1] < .97) { var ds = aplat([0, -1, 0], n), e = ecart(f, ds, n); if (abs(e) > PI / 2) e = ang(e - PI); f = tourne(f, n, e * min(1, (1 - n[1]) * 5 / (1 + v * v * .35) * dt)); }
    R.dec = ang(R.dec); R.dec -= borne(R.dec, -8 * dt, 8 * dt); R.f = f; R.v = v; R.vt = mix(R.vt || 0, c.tr, min(1, dt * 7));
    if (c.lache != null) { sauter(c.lache, q.q); return; }
    // la roue arrière
    if (c.gl && plat && v > 2 && R.mj > 0) { if (!R.man) { R.man = 1; plus(B.glisse === 'skate' ? 'Manual' : 'Roue arrière', 50, 'man'); } R.mj -= dt / 3.4; if (C) { C.pts += 90 * dt; C.T = REG.SOUFFLE; } } else { R.man = 0; R.mj = min(1, R.mj + dt * .5); }
    // avancer
    var ox = p.x, oz = p.z, oy = p.y, nx = ox + f[0] * v * dt, nz = oz + f[2] * v * dt, ny = oy + f[1] * v * dt, r = R.qb || (R.qb = {}); sol(nx, nz, ny, r); var ec = r.h - ny, qq = q.q;
    if (OC.eau(nx, ny + .3, nz) && r.h < OC.MER - .3) { plouf(); return; }
    // le haut d'une grande rampe
    if (qq && SK.estBord(qq) && n[1] < .5 && f[1] > .1 && !(r.q && SK.estBord(r.q))) {
      if (f[1] * v > 2 || c.saut) { var w = v + (c.saut ? REG.BORD[0] + REG.BORD[1] * c.ch : 0); if (c.saut) { S().sa++; c.pris = 1; O.son('jump'); } envoler(qq, [f[0] * w, f[1] * w, f[2] * w]); return; }
      if (av > 0) { var d = [0, 0], b = SK.bord({ pc: qq.pc, sg: qq.sg }, nx - SK.X, nz - SK.Z, d); p.x = nx + d[0] * max(0, .4 - b); p.z = nz + d[1] * max(0, .4 - b); p.y = SK.SOL + (qq.pc.ax === 'bol' ? qq.pc.h : qq.sg.top); R.f = [d[0], 0, d[1]]; R.n = [0, 1, 0]; R.v = max(2.5, v); return; } R.v = 0; return;
    }
    // du haut d'une plateforme, on se laisse glisser dans la rampe
    if (r.q && SK.estBord(r.q) && r.n[1] < .5 && n[1] > .9 && ec < 0 && v < 9 && qq && qq.h > 1) { var d2 = [0, 0], b2 = SK.bord({ pc: r.q.pc, sg: r.q.sg }, nx - SK.X, nz - SK.Z, d2); p.x = nx - d2[0] * max(0, .22 + b2); p.z = nz - d2[1] * max(0, .22 + b2); sol(p.x, p.z, p.y, r); p.y = r.h; R.n = r.n; R.f = aplat([-d2[0], -2, -d2[1]], r.n); R.v = max(3, v); return; }
    if (ec > .5) {   // une marche ou un mur
      if (!r.q && ec < 1.1 && v > 2) { decoller([f[0] * v * .9, sq(2 * REG.GA * (ec + .28)), f[2] * v * .9], null); O.son('jump', { vol: .4 }); return; }
      var s1 = sol(nx, oz, ny, {}).h - ny, s2 = sol(ox, nz, ny, {}).h - ny; if (s1 < .5 && abs(f[0]) > .25 && abs(f[0]) < .97) { R.f = [Math.sign(f[0]), 0, 0]; R.v = v * abs(f[0]) * .9; } else if (s2 < .5 && abs(f[2]) > .25 && abs(f[2]) < .97) { R.f = [0, 0, Math.sign(f[2])]; R.v = v * abs(f[2]) * .9; } else { if (v > 4) { O.son('hit', { vol: .4 }); game.effects.addShake(.1); } R.f = [-f[0], 0, -f[2]]; R.dec = PI; R.v = v * .3; } return;
    }
    if (ec < -(v > 6 ? .03 : .13)) { p.x = nx; p.z = nz; p.y = ny; R.neutre = 0; decoller([f[0] * v, f[1] * v, f[2] * v], null); return; }
    p.x = nx; p.z = nz; p.y = r.h; if (q.parc || v > 1) { R.bon = [p.x, p.y, p.z]; }
    if (C && !R.man) { if (n[1] > .97) C.T -= dt; if (C.T <= 0) encaisser(); }
  }
  function chuter(dt) { R.tc -= dt; var B = R.B, p = B.pos, q = sol(p.x, p.z, p.y + .1), f = R.f; R.v *= Math.exp(-dt * 2.2); R.n = q.n; R.f = aplat(f, q.n); var nx = p.x + R.f[0] * R.v * dt, nz = p.z + R.f[2] * R.v * dt, r = sol(nx, nz, p.y, {}); if (abs(r.h - p.y) < .6) { p.x = nx; p.z = nz; p.y = r.h; } if (q.n[1] < .9 && R.tc < .8) { var d = aplat([0, -1, 0], q.n); p.x += d[0] * dt * 3; p.z += d[2] * dt * 3; p.y = sol(p.x, p.z, p.y + .1).h; } if (R.tc <= 0) { R.mode = 0; R.v = 0; R.dec = 0; } }

  function commandes(inp) {
    var a = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') ? 1 : 0), t = (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0) - (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0);
    if (inp.stick && (inp.stick.x || inp.stick.y)) { a = -inp.stick.y; t = -inp.stick.x; if (abs(t) < .2) t = 0; if (abs(a) < .25) a = 0; }
    return { av: a, tr: t, saut: inp.down('Space'), fig: inp.mouse.leftPressed || inp.hit('KeyX'), att: inp.mouse.right || inp.down('KeyF'), gl: inp.down('ShiftLeft') || inp.down('ShiftRight'), lache: null, ch: 0 };
  }
  var RIEN = { av: 0, tr: 0, saut: false, fig: false, att: false, gl: false, lache: null, ch: 0 };
  function conduire(B, dt, inp, moi) {
    var E = B.E; if (moi && B.dedans !== true) { B.dedans = true; commencer(B); } else if (!moi && B.dedans) { B.dedans = false; if (R && R.B === B) arreter(B); }
    if (!moi) { if (suivi(B)) { B.model.visible = true; habiller(B, E.or); var vv = hyp(B.pos.x - (B.ax || B.pos.x), B.pos.z - (B.az || B.pos.z)); B.ax = B.pos.x; B.az = B.pos.z; E.rou = (E.rou + vv / SK.ENGINS[E.g].roue) % (2 * PI); E.pousse = mix(E.pousse, E.poB && E.g !== 'bmx' && E.g !== 'velo' ? 1 : 0, .15); E.ppo = ((E.ppo || 0) + dt * 1.4) % 1; E.ped = ((E.ped || 0) + (E.poB ? vv * 1.5 : 0)) % (2 * PI); SK.animer(B.peau, E, dt); return; } if (!B.sorti) { if (B.pos.y > -20) garer(B); return; } if (B.peau) { E.fi = E.at = -1; E.ch = 0; E.mode = 0; SK.animer(B.peau, E, dt); } lisser(B); return; }
    if (!R || R.B !== B) commencer(B); if (!B.peau) habiller(B, S().q > 10);
    var joue = I.mode === 'playing', c = joue ? commandes(inp) : RIEN, p = B.pos; B.sorti = true; B.enterR = 2; if (joue) { var Mo = K.reglages.sensitivity * (inp.locked ? 1 : 1.2); B.camYaw = borne(B.camYaw - inp.mouse.dx * Mo, -2.6, 2.6); B.aimPitch = borne(B.aimPitch - inp.mouse.dy * Mo, -.9, .5); if (abs(inp.mouse.dx) < .5) { B.camYaw *= Math.exp(-dt * 1.5); B.aimPitch += (-.12 - B.aimPitch) * min(1, dt * .8); } }
    // plier les genoux, puis lâcher
    if (c.saut && R.mode !== 1) { R.ch = min(1, R.ch + dt / REG.CHARGE); c.ch = R.ch; } else if (R.ch > 0 && !c.saut) { if (R.mode !== 1) { c.lache = R.ch; } R.ch = 0; } if (R.mode === 1 && c.saut && !R.bloque) { R.bloque = 1; } if (R.bloque) { if (!c.saut) R.bloque = 0; R.ch = 0; c.lache = null; if (R.mode !== 1) c.ch = 0; }
    if (M.asc) ascenseur(dt); else if (R.mode === 0) rouler(dt, c); else if (R.mode === 1) enLair(dt, c); else if (R.mode === 2) glisser(dt, c); else chuter(dt); if (!R || game.player.vehicle !== B) return;
    if (C && R.mode === 1) C.T = REG.SOUFFLE; if (R.mode === 0 && R.v > 1 && S().q === 1) { M.roule = (M.roule || 0) + dt; if (M.roule > 5) valide(1); }
    // dans un trou ou hors du monde
    if (p.y < 2) { garer(B); game.vehicles.exit(true); O.tp(SK.X - 8.5, 22.2, SK.Z - 30, PI); return; }
    // ce qu'on voit
    var L = R.L, air = R.mode === 1, k = min(1, dt * 9); R.ecr = max(0, (R.ecr || 0) - dt * 2.6); E.mode = R.mode === 0 ? (R.man ? 4 : 0) : R.mode; E.acc = mix(E.acc, air ? (R.fig || R.att || R.sal ? .9 : .45) : R.mode === 2 ? .55 : max(R.ch, R.ecr, R.v > 8 ? .32 : .1), min(1, dt * 11)); E.pen = mix(E.pen, R.mode === 2 ? R.rail.b : c.tr, k); E.guid = mix(E.guid, air || R.mode === 2 ? 0 : c.tr * .8 / (1 + R.v * .15), k); E.man = mix(E.man || 0, R.man, k);
    if (R.fig) { E.fi = R.fig.i; E.fk = R.fig.t / R.fig.d; } else E.fi = -1; if (R.att) E.ak = min(1, E.ak + dt * 7); else { E.ak = max(0, E.ak - dt * 6); if (!E.ak) E.at = -1; } E.ch = R.mode === 3 ? min(1, (REG.CHUTE - R.tc) * 4) * min(1, R.tc * 3.5) : 0;
    var pousse = R.mode === 0 && c.av > 0 && R.v < L.vmax * .8 && R.n[1] > .9 && !R.ch && !R.man ? 1 : 0; E.rou = (E.rou + (air ? 4 : R.mode === 2 ? 0 : R.v) * dt / L.roue) % (2 * PI); if (L.flip && B.glisse !== 'trot') { if (c.av > 0 && R.mode === 0 && R.n[1] > .85) E.ped = (E.ped || 0) + min(9, 2 + R.v) * dt; else { var pe = Math.round((E.ped || 0) / PI) * PI; E.ped = mix(E.ped || 0, pe, k); } E.poB = pousse; } else { E.pousse = mix(E.pousse, pousse, min(1, dt * 8)); E.ppo = ((E.ppo || 0) + dt * 1.5) % 1; } SK.animer(B.peau, E, dt);
    placer(B, c); B.vel.set(0, 0, 0); var vw = R.mode === 1 ? R.vel : [R.f[0] * R.v, R.f[1] * R.v, R.f[2] * R.v]; B.vel.x = vw[0]; B.vel.z = vw[2]; var vf = tourne(R.f, R.n, R.dec); if (hyp(vf[0], vf[2]) > .2) B.yaw = Math.atan2(-vf[0], -vf[2]); lisser(B); bruitRoues(air || R.mode === 3 ? 0 : min(1, R.v / 12), R.mode === 2, L.son);
  }
  function placer(B) {   // la position et l'inclinaison de l'engin (et du héros avec lui)
    var m = B.model, f = tourne(R.f, R.n, R.dec), n = R.n, x = croix(f, n), E = B.E; M.m4.makeBasis(M.a.set(x[0], x[1], x[2]), M.b.set(n[0], n[1], n[2]), M.c.set(-f[0], -f[1], -f[2])); m.quaternion.setFromRotationMatrix(M.m4); m.position.copy(B.pos); if (R.off) { var of = R.off, kk = Math.exp(-.2); m.position.x += of[0]; m.position.y += of[1]; m.position.z += of[2]; of[0] *= kk; of[1] *= kk; of[2] *= kk; if (abs(of[0]) + abs(of[1]) + abs(of[2]) < .02) R.off = null; }   // on glisse vers la barre, sans à-coup
    var ro = R.mode === 2 ? -R.rail.b * .5 : R.mode === 0 ? (R.vt || 0) * min(1, R.v / 9) * .30 : 0; if (ro) { M.q.setFromAxisAngle(M.a.set(0, 0, 1), ro); m.quaternion.multiply(M.q); }
    if (R.flip) { M.a.set(0, .8, 0).applyQuaternion(m.quaternion); m.position.add(M.a); M.q.setFromAxisAngle(M.b.set(1, 0, 0), R.flip); m.quaternion.multiply(M.q); M.a.set(0, -.8, 0).applyQuaternion(m.quaternion); m.position.add(M.a); }
    if (E.man > .01) { var e = R.L.emp; M.a.set(0, 0, e).applyQuaternion(m.quaternion); m.position.add(M.a); M.q.setFromAxisAngle(M.b.set(1, 0, 0), E.man * (.38 + sin(R.t * 6) * .04)); m.quaternion.multiply(M.q); M.a.set(0, 0, -e).applyQuaternion(m.quaternion); m.position.add(M.a); }
  }
  // le moteur du jeu lisse les mouvements entre deux calculs avec ces 4 valeurs
  function lisser(B) { var m = B.model; if (!B._p0) { B._p0 = m.position.clone(); B._p1 = m.position.clone(); B._q0 = m.quaternion.clone(); B._q1 = m.quaternion.clone(); } B._p0.copy(B._p1); B._q0.copy(B._q1); B._p1.copy(m.position); B._q1.copy(m.quaternion); if (B._snap || B._p0.distanceToSquared(B._p1) > 36) { B._p0.copy(B._p1); B._q0.copy(B._q1); B._snap = false; } }

  // ---------- les ascenseurs de la Méga Rampe ----------
  function ascenseur(dt) { var a = M.asc, p = R.B.pos; a.t += dt; var k = borne(a.t / 1.5, 0, 1), e = k * k * (3 - 2 * k); p.set(mix(a.x, SK.X + SK.TOUR.u, e), mix(a.y, SK.SOL + SK.TOUR.h, min(1, e * 1.25)) + sin(k * PI) * 2, mix(a.z, SK.Z + SK.TOUR.w, e)); R.f = [1, 0, 0]; R.n = [0, 1, 0]; R.v = 0; R.dec = 0; R.mode = 0; if (k >= 1) { M.asc = null; R.v = 0; dire('🎢 La MÉGA RAMPE ! Avance tout droit, et garde Espace en haut du mur géant', 4); } }

  // ---------- la caméra : derrière, un peu plus bas sous les grands envols pour sentir la hauteur ----------
  function camera(B, cam, dt) {
    var m = B.model.position, v = R ? (R.mode === 1 ? R.vel : [R.f[0] * R.v, R.f[1] * R.v, R.f[2] * R.v]) : [0, 0, 0], h = hyp(v[0], v[2]), vx = v[0], vz = v[2], cd = M.cd || (M.cd = [-sin(B.yaw), -cos(B.yaw)]), t = 0;
    if (R) { if (R.mode === 1 && R.vert) { var d = [0, 0]; SK.bord(R.vert, B.pos.x - SK.X, B.pos.z - SK.Z, d); if (R.vel[1] < -2) { vx = -d[0]; vz = -d[1]; t = 2; } else { var cs = R.camS || (R.camS = R.sens || 1); vx = d[0] * .35 + d[1] * cs; vz = d[1] * .35 - d[0] * cs; t = 2.6; } h = 1; } else if (h > 1) t = R.mode === 1 ? 2 : R.n[1] < .6 ? 1.5 : 3.4; else if (R.mode === 0 && R.n[1] > .9) { vx = R.f[0]; vz = R.f[2]; h = hyp(vx, vz); t = 2.6; } }
    if (t && h > .1) { var a = Math.atan2(vx, vz), b = Math.atan2(cd[0], cd[1]), e = ang(a - b); b += borne(e * min(1, dt * t), -3.6 * dt, 3.6 * dt); cd[0] = sin(b); cd[1] = cos(b); }
    var ca = B.camYaw, fx = cd[0] * cos(ca) + cd[1] * sin(ca), fz = cd[1] * cos(ca) - cd[0] * sin(ca), vh = R && R.mode === 1 ? borne((B.pos.y - R.y0) * (R.vert ? 1 : .6), 0, 9) : 0, haut = M.hc = mix(M.hc || 0, vh, min(1, dt * 5)), di = 3.7 + haut * .28 + min(1.4, (R ? R.v : 0) * .07), y = m.y + 1.75 - B.aimPitch * 2.2 - .2 + haut * .36, x = m.x - fx * di, z = m.z - fz * di;
    if (SK.dans(x, z)) y = max(y, SK.SOL + SK.H(x - SK.X, z - SK.Z).h + .75); else if (O.W.solid(x, y, z)) { var n = 0; while (O.W.solid(x, y, z) && n++ < 6) y += .8; }
    var but = M.c1.set(x, y, z); if (B._camD == null) { cam.position.copy(but); B._camD = 1; M.vis = null; } cam.position.lerp(but, min(1, dt * 8)); var ec = cam.position.distanceTo(but); if (ec > 3) cam.position.lerp(but, 1 - 3 / ec); if (SK.dans(cam.position.x, cam.position.z)) cam.position.y = max(cam.position.y, SK.SOL + SK.H(cam.position.x - SK.X, cam.position.z - SK.Z).h + .5);
    cam.up.set(0, 1, 0); cam.fov += (70 + min(12, (R ? R.v : 0) * .6) + haut * .8 - cam.fov) * min(1, dt * 3); cam.updateProjectionMatrix(); M.c2.set(m.x + fx * .8, m.y + 1.0 - haut * .16, m.z + fz * .8); if (!M.vis || M.vis.distanceTo(M.c2) > 8) M.vis = M.c2.clone(); M.vis.lerp(M.c2, min(1, dt * 26)); cam.lookAt(M.vis); B.camPos.copy(cam.position); B.camDir.copy(M.vis).sub(cam.position).normalize();
  }

  // ---------- le bruit des roulettes ----------
  function bruitRoues(v, fer, k) {
    var A = game.audio, c = A && A.ctx; if (!c || !A.master) return; var b = M.br; if (!b) { if (!v) return; var n = c.sampleRate * 1.5 | 0, bu = c.createBuffer(1, n, c.sampleRate), d = bu.getChannelData(0), l = 0, i; for (i = 0; i < n; i++) { l = l * .86 + (Math.random() * 2 - 1) * .14; d[i] = (l * 2.6 + (i % 5200 < 160 ? (Math.random() - .5) * .35 : 0)) * min(1, i / 400, (n - i) / 400); } b = M.br = { s: c.createBufferSource(), f: c.createBiquadFilter(), g: c.createGain() }; b.s.buffer = bu; b.s.loop = true; b.f.type = 'bandpass'; b.g.gain.value = 0; b.s.connect(b.f); b.f.connect(b.g); b.g.connect(A.master); b.s.start(); }
    var t = c.currentTime; b.g.gain.setTargetAtTime(v * .30 * (k || 1) * (fer ? 1.2 : 1), t, v ? .05 : .03); b.f.frequency.setTargetAtTime(fer ? 2400 : 320 + v * 900, t, .05); b.f.Q.setTargetAtTime(fer ? 3 : .7, t, .05); b.s.playbackRate.setTargetAtTime(.7 + v * .8, t, .05);
  }

  // =====================================================================================
  //  3. À PIED SUR LES RAMPES (le jeu ne connaît que les blocs : ici, on marche vraiment sur les pentes)
  // =====================================================================================
  function aPied(pl, dt) {
    var p = pl.pos, a = M.pied; if (!SK.dans(p.x, p.z, .35)) { M.pied = null; return; } function h(x, z) { return SK.SOL + SK.H(x - SK.X, z - SK.Z).h; } var y = h(p.x, p.z); if (!a) { if (p.y < y && p.y > 21) p.y = y; a = M.pied = [p.x, p.y, p.z]; }
    if (y - p.y > .62 && y - a[1] > .62) { if (h(a[0], p.z) - p.y <= .62) { p.x = a[0]; pl.vel.x = 0; } else if (h(p.x, a[2]) - p.y <= .62) { p.z = a[2]; pl.vel.z = 0; } else { p.x = a[0]; p.z = a[2]; pl.vel.x = pl.vel.z = 0; } y = h(p.x, p.z); if (y - p.y > .9) { a[0] = p.x; a[2] = p.z; a[1] = p.y; return; } }
    var sousPied = p.y - y, q = SK.H(p.x - SK.X, p.z - SK.Z), g = q.gu * q.gu + q.gw * q.gw; if (sousPied < .03 || pl.vel.y <= .1 && M.auSol && sousPied < .4) { p.y = y; if (pl.vel.y < 0) pl.vel.y = 0; pl.onGround = true; M.auSol = true; if (g > 1.5) { p.x -= q.gu / sq(g) * dt * 4.5; p.z -= q.gw / sq(g) * dt * 4.5; } } else M.auSol = false; a[0] = p.x; a[1] = p.y; a[2] = p.z;
  }

  // =====================================================================================
  //  4. TILT, LES DÉFIS, LES BOULONS, LE PUBLIC
  // =====================================================================================
  var BOULONS = [[31, 5.6, -17.5 + 5, 0], [42, 6.0, -17.5, 1], [-34.6, 1.1, -14.6, 0], [4, 3.6, -5, 0], [-22, 3.7, 10.6, 0], [5.5, 4.2, -23.6, 1], [-4, 5.2, 20.5, 0], [38.7, 9.4, 20.5, 1]];
  var RAT = { u: -15, w: -30.5 }, TILT = { u: -5.5, w: -31 };
  function X(u) { return SK.X + u; } function Z(w) { return SK.Z + w; }
  function valide(n) {
    var s = S(); if (s.q !== n) return; s.q = n + 1; if (s.q === 2) s.sa0 = s.sa; O.son('victory', { vol: .6 }); M.joie = 3; if (R) O.eclat(R.B.pos.x, R.B.pos.y + 1.4, R.B.pos.z, [0xffd34d, 0x7dffb0, 0x7fe0ff], 26);
    M.fete = function () { if (n === 10) { O.bravo({ title: 'LÉGENDE DU SKATEPARK !', text: '🏆 Le public est debout ! Tilt t\'offre la planche, la trottinette, le BMX et le vélo EN OR', sub: 'Ils t\'attendent au râtelier', color: '#ffd34d' }, REG.PIECES[10], 'Le skatepark'); O.medaille('skate-legende', 'Légende du skatepark', '🛹', 'Réussir le Grand Show'); LES.forEach(function (b) { if (b.peau && !suivi(b)) habiller(b, true); }); rateliers(); } else { var py = O.payer(REG.PIECES[n], 'Défi du skatepark'); M.gros = { titre: 'DÉFI ' + n + ' RÉUSSI !', sous: '🛹 ' + ['', 'Tu roules comme un pro', 'Quels sauts', 'Ta première figure', 'Ça glisse', 'Tu voles', 'Les 8 boulons sont à toi', 'Un tour complet', 'Quel combo', 'Le mur géant est vaincu'][n] + ' ! ' + py, T: 4 }; dire('Suite : ' + DEFIS[n + 1], 6); O.sync(); O.sauver(); } };
  }
  function parler(n) { var s = S(); if (!s.q) { s.q = 1; n.dire('Yo ! Moi c\'est Tilt. Bienvenue dans MON skatepark ! Skate, trottinette, BMX, vélo : tout est gratuit. J\'ai 10 défis pour toi. Premier défi : choisis un engin au râtelier et roule !', 10); O.sauver(); return; } n.dire(s.q > 10 ? 'Voilà la légende ! Ton meilleur combo : ' + s.rec + ' points. Ton plus haut envol : ' + String(s.haut / 10).replace('.', ',') + ' mètres. Tu peux battre ça ?' : 'Défi ' + s.q + ' ! ' + mots(AIDES[s.q]), 10); }
  function enseigne(txt, w, h, c, fond) { var ca = SK.toile(K, rond(96 * w / h), 96, function (q, W, H) { q.fillStyle = fond; q.fillRect(0, 0, W, H); q.fillStyle = c; var t = 70; q.textAlign = 'center'; q.textBaseline = 'middle'; do { q.font = '900 ' + t + 'px Lilita One, Arial Black, sans-serif'; t -= 3; } while (t > 16 && q.measureText(txt).width > W - 30); q.fillText(txt, W / 2, 51); }); return new K.Mesh(new K.Plan(w, h), new K.Basic({ map: ca })); }
  function rateliers() { (G.exp || []).forEach(function (m) { G.g.remove(m); }); G.exp = SK.GENRES.map(function (g, i) { var m = SK.modele(g, i, S().q > 10); m.position.set(X(RAT.u + i * 2), 22 + (g === 'skate' ? .55 : .05), Z(RAT.w)); m.rotation.set(g === 'skate' ? 0 : 0, PI + .5, g === 'skate' ? 1.1 : 0, 'YXZ'); G.g.add(m); m.userData.genre = g; return m; }); }
  function decor() {
    var g = G.g = new K.Group(), L0 = [], L1 = [], i, y = 22; O.racine.add(g); SK.batir(O); SK.K = K;
    // le râtelier, l'arche de l'entrée, les lampadaires, les fanions
    L0.push([8.4, .1, .1, X(RAT.u + 3), y + .5, Z(RAT.w) - .35, 0x59606a], [8.8, .08, 1.5, X(RAT.u + 3), y + .04, Z(RAT.w), 0x3a4660]); for (i = 0; i < 5; i++) L0.push([.1, .6, .1, X(RAT.u - 1 + i * 2), y + .3, Z(RAT.w) - .35, 0xffd34d]);
    L0.push([.5, 6, .5, X(-16.2), y + 3, Z(-27.2), 0x2a2e3a], [.5, 6, .5, X(-2.4), y + 3, Z(-27.2), 0x2a2e3a], [14.4, 1.9, .4, X(-9.3), y + 6.2, Z(-27.2), 0x2a2e3a], [14.6, .2, .6, X(-9.3), y + 7.2, Z(-27.2), 0xffd34d]);
    [[-44.8, -27], [44.8, -27], [44.8, 13.2], [-15, 13.6]].forEach(function (q) { L0.push([.22, 8, .22, X(q[0]), y + 4, Z(q[1]), 0x59606a], [1.6, .25, .7, X(q[0]), y + 8, Z(q[1]), 0x2a2e3a]); G.lum = G.lum || []; var l = new K.Mesh(new K.Box(1.4, .08, .5), new K.Basic({ color: 0xfff3c8 })); l.position.set(X(q[0]), y + 7.84, Z(q[1])); g.add(l); });
    for (i = 0; i < 5; i++) { var u = -32 + i * 14; L0.push([.1, 3.6, .1, X(u), y + 1.8, Z(27.2), 0xf4f4f4], [.9, .6, .05, X(u) + .5, y + 3.2, Z(27.2), [0xff5a4a, 0xffd34d, 0x2ab8d8, 0x7ad04a, 0x8a5ae8][i]]); }
    SK.ASC.forEach(function (a) { L0.push([3, .07, 2.6, X(a.u), y + .09, Z(a.w), 0x2a2e3a]); var f = K.beam(0xffd34d, 9, 1.1); f.position.set(X(a.u), y + 4.5, Z(a.w)); g.add(f); var e = enseigne('⬆ MÉGA RAMPE', 2.9, .9, '#2a2e3a', '#ffd34d'); e.rotation.x = -PI / 2; e.rotation.z = PI; e.position.set(X(a.u), y + .14, Z(a.w)); g.add(e); });
    K.Ln(g, L0); var en = enseigne('🛹 SKATEPARK', 13.6, 1.6, '#ffe066', '#e8482f'), en2 = en.clone(); en.position.set(X(-9.3), y + 6.2, Z(-27.42)); en.rotation.y = PI; en2.position.set(X(-9.3), y + 6.2, Z(-26.98)); g.add(en, en2);
    var mu = enseigne('MÉGA RAMPE', 9, 3, '#ffffff', '#f0785a'); mu.position.set(X(-44.06), SK.SOL + 7, Z(20.5)); mu.rotation.y = -PI / 2; g.add(mu);
    // les flèches d'élan de la Méga Rampe
    for (i = 0; i < 5; i++) [-1, 1].forEach(function (k) { L1.push([1.5, .03, .32, X(20 + i * 2.6), SK.SOL + .03, Z(20.5 + k * .5), 0xffd34d, 0, k * .7, 0]); }); K.Ln(g, L1);
    // les panneaux sur le Grand Circuit
    [[-44, 1], [-62, -1]].forEach(function (q) { var x = q[0], R0 = window.MCGrandMonde.outils.rayonCircuit(Math.atan2(300, x) * 180 / PI) + 8, z = sq(max(1, R0 * R0 - x * x)), y0 = O.sol(x, z, 30) || 22, p = new K.Group(); [0, PI].forEach(function (r) { var m = enseigne('🛹 SKATEPARK ' + (r ? '↑' : '↓'), 4, 1.1, '#ffffff', '#e8482f'); m.position.set(0, 2.7, r ? -.08 : .08); m.rotation.y = r; p.add(m); }); K.Ln(p, [[.18, 2.8, .18, 0, 1.4, 0, 0x59606a], [4.2, 1.3, .1, 0, 2.7, 0, 0xffd34d]]); p.position.set(x, y0, z); g.add(p); });
    // les gradins et le public (deux groupes qui sautent de joie)
    var gr = []; for (i = 0; i < 3; i++) gr.push([40, .5 + i * .5, 1.1, X(2), y + .25 + i * .25, Z(28.3 + i * 1.1), i & 1 ? 0xb08a5a : 0x9a764a]); K.Ln(g, gr); G.pub = [[], []]; var cs = [0xff5a4a, 0xffd34d, 0x2ab8d8, 0x7ad04a, 0x8a5ae8, 0xff7ab8, 0xf4f4f4], pe = [0xf2c79a, 0xc98a5a, 0x8a5a3a, 0xffd9b0], ch = [0x3a2a1a, 0x8a4a1a, 0xe8c050, 0x1a1a22];
    for (i = 0; i < (window.MCBasique ? 14 : 36); i++) { var b = G.pub[i & 1], x = X(-16.5 + (i % 12) * 3.3 + (i * 7 % 5) * .25), r = bas(i / 12), yy = y + .5 + r * .5, z = Z(28.4 + r * 1.1); b.push([.5, .6, .34, x, yy + .35, z, cs[i * 5 % 7]], [.42, .42, .42, x, yy + .88, z, pe[i % 4]], [.46, .14, .46, x, yy + 1.1, z + .02, ch[i * 3 % 4]], [.14, .5, .14, x - .34, yy + .7, z, cs[i * 5 % 7], 0, 0, .5], [.14, .5, .14, x + .34, yy + .7, z, cs[i * 5 % 7], 0, 0, -.5], [.06, .08, .03, x - .1, yy + .9, z - .215, 0x14101c], [.06, .08, .03, x + .1, yy + .9, z - .215, 0x14101c]); }
    G.pub = G.pub.map(function (b) { return K.Ln(g, b); });
    G.bo = BOULONS.map(function (q) { var t = new K.Group(), m = new SK.Tas(K), L2 = [], k; for (k = 0; k <= 6; k++) L2.push([cos(k / 6 * 2 * PI) * .34, sin(k / 6 * 2 * PI) * .34, 0]); m.tube(L2, .15, 0xffc21f); t.add(m.fin(SK.matE || (SK.matE = new K.Phong({ vertexColors: true, side: 2, shininess: 70, specular: 0x555a62 })))); t.position.set(X(q[0]), SK.SOL + q[1], Z(q[2])); if (!window.MCBasique) { var f = new K.Mesh(new K.Sphere(.62, 10, 8), new K.Basic({ color: 0xffe04a, transparent: true, opacity: .22, depthWrite: false })); t.add(f); } g.add(t); return t; });
    rateliers(); O.pnj({ id: 'tilt', nom: 'Tilt', ico: '🛹', col: '#e8482f', pitch: 1.15, look: { peau: 0x8a5a3a, haut: 0x8a5ae8, bas: 0x2a2e3a, cheveux: 0xff7ab8, cheveuxLongs: 1, lunettes: 1, chaussures: 0xffd34d }, x: X(TILT.u), y: 22, z: Z(TILT.w), yaw: 0, marque: function () { return S().q ? null : '!'; }, parler: parler });
  }

  function hud() {
    var el = M.el; if (!el) {
      var st = document.createElement('style'); st.textContent = '#sk-hud{position:fixed;inset:0;z-index:6;pointer-events:none;color:#fff;font:800 16px var(--text,sans-serif);text-align:center;text-shadow:0 2px 0 rgba(20,10,40,.75),0 0 8px rgba(20,10,40,.55);display:none}#sk-hud>*{position:absolute;left:50%;transform:translateX(-50%);display:none}#sk-hud .ht{top:58px;max-width:min(620px,56vw);width:max-content}#sk-hud .ht s{display:inline-block;text-decoration:none;background:rgba(232,72,47,.86);border-radius:10px;padding:4px 12px;font-size:15px;text-shadow:none}#sk-hud .ht i{display:block;font-style:normal;font-size:20px;color:#fff3c8;margin-top:5px}#sk-hud .cb{bottom:118px;width:min(640px,60vw)}#sk-hud .cb b{display:block;font:400 40px/1 var(--title,sans-serif);color:#ffe066}#sk-hud .cb span{font-size:17px;color:#eaf8ff}#sk-hud .gr{top:34%;font:400 54px/1 var(--title,sans-serif);color:#7dffb0;width:max-content;max-width:80vw}#sk-hud .gr small{display:block;font:800 18px var(--text,sans-serif);color:#fff}#sk-hud .ha{top:26%;font:400 30px/1 var(--title,sans-serif);color:#9fe8ff;width:max-content}#sk-hud .eq{bottom:200px;width:190px;height:12px;border-radius:8px;background:rgba(20,10,40,.6);border:2px solid #fff}#sk-hud .eq u{position:absolute;top:-5px;width:10px;height:18px;border-radius:5px;background:#ffe066;margin-left:-5px}#sk-hud .jg{left:auto;right:16px;bottom:176px;transform:none;width:150px;text-align:right;font-size:13px}#sk-hud .jg div{height:10px;border-radius:7px;background:rgba(20,10,40,.6);border:2px solid #fff;overflow:hidden}#sk-hud .jg div u{display:block;height:100%;width:0;background:linear-gradient(90deg,#ffd34d,#ff4a1f)}#sk-hud .jg.ok{color:#ffb13a}body.sk-on .crosshair,body.sk-on #hud .mission,body.sk-on .hotbar,body.sk-on #hud .build,body.sk-on #hud .brain,body.sk-on #hud .kills,body.sk-on #hud .marker,body.sk-on #av-chip{display:none!important}body.mc-cine-on #sk-hud{display:none!important}@media(max-height:480px){#sk-hud .ht{top:44px}#sk-hud .ht s{font-size:11px;padding:2px 8px}#sk-hud .ht i{font-size:14px;margin-top:2px}#sk-hud .cb{bottom:14px;width:36vw}#sk-hud .cb b{font-size:26px}#sk-hud .cb span{font-size:12px}#sk-hud .gr{font-size:34px}#sk-hud .ha{font-size:20px;top:24%}#sk-hud .eq{bottom:72px}#sk-hud .jg{right:14px;bottom:auto;top:46px;width:96px;font-size:10px}}'; document.head.appendChild(st);
      el = M.el = document.createElement('div'); el.id = 'sk-hud'; el.innerHTML = '<div class="ht"><s></s><i></i></div><div class="ha"></div><div class="gr"></div><div class="eq"><u></u></div><div class="cb"><b></b><span></span></div><div class="jg"><em style="font-style:normal"></em><div><u></u></div></div>'; document.body.appendChild(el); M.h = {}; ['ht', 'ha', 'gr', 'eq', 'cb', 'jg'].forEach(function (k) { M.h[k] = el.querySelector('.' + k); });
    }
    var s = S(), on = I.mode === 'playing' && I.world === 'iles' && (!!R || M.pres && M.txtT > 0), h = M.h, z = {}; if (M.elV !== on) { M.elV = on; el.style.display = on ? 'block' : 'none'; } var rou = !!R && I.mode === 'playing'; if (M.rou !== rou) { M.rou = rou; document.body.classList.toggle('sk-on', rou); } if (!on) return;
    function met(k, v, e, t) { var q = k + (e ? e.tagName : ''); if (v !== null && M['v' + k] !== v) { M['v' + k] = v; h[k].style.display = v ? 'block' : 'none'; } if (v && e && M['t' + q] !== t) { M['t' + q] = t; e.textContent = t; } } void z;
    var de = M.show ? '🎪 GRAND SHOW : ' + max(0, Math.ceil(M.show.T)) + ' s · ' + M.show.pts + ' / ' + REG.SHOW_PTS : s.q > 0 && s.q < 11 ? 'Défi ' + s.q + ' : ' + mots(DEFIS[s.q]) + (s.q === 6 ? ' (' + s.bo.length + '/8)' : s.q === 2 ? ' (' + min(3, s.sa - s.sa0) + '/3)' : '') : 'Meilleur combo : ' + s.rec; met('ht', true, h.ht.firstChild, de); met('ht', true, h.ht.lastChild, M.txtT > 0 ? M.txt : '');
    met('cb', !!C && !!R, h.cb.firstChild, C ? rond(C.pts) + (C.n > 1 ? ' × ' + C.n : '') : ''); met('cb', !!C && !!R, h.cb.lastChild, C ? C.L.slice(-5).join(' + ') : '');
    var g = M.gros; if (g) { met('gr', g.T > 0, null); var t = g.T > 0 ? (g.titre || g.t) + '|' + g.rec : ''; if (t && M.grT !== t) { M.grT = t; h.gr.innerHTML = g.titre ? g.titre + '<small>' + g.sous + '</small>' : '+' + g.t + '<small>' + (g.rec ? '🏆 NOUVEAU RECORD !' : g.t > 1500 ? 'INCROYABLE !' : g.t > 700 ? 'SUPER !' : 'Bien joué !') + '</small>'; } if (g.T <= 0) { M.gros = null; M.grT = ''; } }
    var hh = R && R.mode === 1 && R.ym - R.y0 > 1.6 ? '⬆ ' + (rond((R.ym - R.y0) * 10) / 10).toFixed(1).replace('.', ',') + ' m' : M.haut && M.haut.T > 0 ? '⬆ ' + M.haut.v.toFixed(1).replace('.', ',') + ' m' : ''; met('ha', !!hh, h.ha, hh); var eq = R && R.mode === 2; met('eq', !!eq, null); if (eq) h.eq.firstChild.style.left = (50 + borne(R.rail.b, -1, 1) * 48) + '%';
    met('jg', !!R, h.jg.firstChild, M.pret ? '🔥 MÉGA PRÊTE' : 'Méga figure'); var j = rond((M.jauge || 0) * 100); if (M.jv !== j) { M.jv = j; h.jg.querySelector('u').style.width = j + '%'; h.jg.className = 'jg' + (M.pret ? ' ok' : ''); }
  }

  // =====================================================================================
  //  5. CHAQUE IMAGE (presque rien si le joueur est loin)
  // =====================================================================================
  function maj(dt) {
    var pl = game.player, p = pl.pos, s = S(), d = hyp(p.x - SK.X, p.z - SK.Z), pres = I.world === 'iles' && !O.dansFosse && p.y < 160 && d < REG.VOIR, i; if (M.txtT > 0) M.txtT = max(0, M.txtT - dt); M.t += dt; if (M.gros) M.gros.T -= dt; if (M.haut) M.haut.T -= dt; if (R && pl.vehicle !== R.B) { R.B.dedans = false; arreter(R.B); }
    if (M.fete && I.mode === 'playing' && (!R || R.mode === 0 && !C && R.t > .2)) { var fe = M.fete; M.fete = null; fe(); }
    LES.forEach(function (b) { if (b.sorti && pl.vehicle !== b && !suivi(b) && hyp(p.x - b.pos.x, p.z - b.pos.z) > 45) garer(b); });
    if (!pres) { if (M.pres !== false) { M.pres = false; if (G.g) G.g.visible = SK.groupe.visible = false; M.pied = null; } hud(); return; }
    if (!M.pres) { M.pres = true; if (!G.g) decor(); G.g.visible = SK.groupe.visible = true; }
    if (!pl.vehicle) aPied(pl, dt); else M.pied = null;
    // le public
    M.joie = max(0, (M.joie || 0) - dt); G.pub.forEach(function (g, i) { g.position.y = M.joie > 0 ? abs(sin(M.t * 9 + i * 1.6)) * .32 : abs(sin(M.t * 2 + i * 1.6)) * .04; });
    // les boulons
    for (i = 0; i < G.bo.length; i++) { var b = G.bo[i], pris = s.bo.indexOf(i) >= 0, v = !pris && s.q >= 4; b.visible = v; if (!v) continue; b.rotation.y = M.t * 2.4 + i; if (R && hyp(p.x - b.position.x, p.y + .9 - b.position.y, p.z - b.position.z) < 1.9) { s.bo.push(i); O.eclat(b.position.x, b.position.y, b.position.z, [0xffd34d, 0xfff0a0], 30); O.son('pickup'); dire('🔩 Boulon en or ' + s.bo.length + ' sur 8', 2); O.sauver(); } } if (s.q === 6 && s.bo.length >= 8) valide(6);
    // le râtelier
    if (!pl.vehicle && I.mode === 'playing' && abs(p.y - 22) < 2 && !(game.vehicles.nearest && game.vehicles.nearest())) { var best = null; G.exp.forEach(function (m) { var e = hyp(p.x - m.position.x, p.z - m.position.z); if (e < 1.9 && (!best || e < best.e)) best = { e: e, g: m.userData.genre }; }); if (best && O.pressE('prendre ' + SK.ENGINS[best.g].un + ' ' + SK.ENGINS[best.g].ico)) prendre(best.g); }
    // les ascenseurs
    if (R && R.mode === 0 && !M.asc) SK.ASC.forEach(function (a) { if (abs(p.x - X(a.u)) < 1.5 && abs(p.z - Z(a.w)) < 1.3) { M.asc = { t: 0, x: p.x, y: p.y, z: p.z }; if (C) encaisser(); O.son('gate', { pitch: 1.2 }); } });
    // le Grand Show
    if (s.q === 10 && R && R.v > 2 && !M.show && !M.fete && SK.dans(p.x, p.z)) { M.show = { T: REG.SHOW, pts: 0 }; dire('🎪 LE GRAND SHOW COMMENCE ! 90 secondes, à fond !', 3.5); O.son('victory', { vol: .5 }); M.joie = 3; }
    if (M.show) { M.show.T -= dt; if (M.show.pts >= REG.SHOW_PTS) { M.show = null; M.joie = 6; valide(10); } else if (M.show.T <= 0 && !C) { dire('⏱ ' + M.show.pts + ' points ! Il en faut ' + REG.SHOW_PTS + '. On recommence ?', 5); M.show = null; M.pauseS = 6; } }
    // ici, c'est une zone de jeu : les monstres restent dehors
    if ((M.tz = (M.tz || 0) - dt) < 0 && d < 110) { M.tz = .2; var L = game.enemies.list; for (i = 0; i < L.length; i++) { var e = L[i]; if (e.dead || e.isBoss || e.duoCopie || !e.pos || !SK.dans(e.pos.x, e.pos.z, 8)) continue; var ex = e.pos.x - SK.X, ez = e.pos.z - SK.Z; if (SK.U + 8 - abs(ex) < SK.W + 8 - abs(ez)) e.pos.x = SK.X + Math.sign(ex || 1) * (SK.U + 9); else e.pos.z = SK.Z + Math.sign(ez || 1) * (SK.W + 9); } }
    hud();
  }

  if (OC.voyages && OC.voyages.L) OC.voyages.L.push({ id: 'skatepark', ico: '🛹', nom: 'Le Skatepark', x: SK.X, z: SK.Z, r: 56, at: [SK.X + 5, 22, SK.Z - 34], yaw: PI });
  // la carte du jeu (carte.js) : le lieu et les défis
  (window.MCCarteAjouts = window.MCCarteAjouts || []).push(function (C) {
    C.lieu({ id: 'skatepark', ico: '🛹', nom: 'Le Skatepark', x: SK.X - 8, z: SK.Z - 33, y: 22, genre: 'lieu', etage: 'bas', r: 56, si: function () { return true; } });
    C.quete({ id: 'skate', ico: '🛹', nom: 'Les 10 défis de Tilt', gain: '1410 pièces et 4 engins en or', etat: function () { var q = S().q; return q > 10 ? 3 : q > 0 ? 2 : 1; }, quoi: function () { var q = S().q; return q > 10 ? 'Tu es la légende du skatepark !' : q > 0 ? 'Défi ' + q + ' : ' + mots(DEFIS[q]) : 'Va voir Tilt, à l\'entrée du skatepark'; }, ou: function () { return { x: X(TILT.u), y: 22, z: Z(TILT.w) }; }, combien: function () { return min(10, max(0, S().q - 1)) + ' / 10'; } });
  });
  mod = OC.module({
    id: 'skatepark', etat: function () { return { q: 0, sa: 0, sa0: 0, bo: [], rec: 0, haut: 0 }; },
    init: function (o) { O = o; K = SK.K = o.K; I = o.I; game = o.game; tel = document.documentElement.classList.contains('touch'); M.v3 = new K.V3(); M.c1 = new K.V3(); M.c2 = new K.V3(); M.a = new K.V3(); M.b = new K.V3(); M.c = new K.V3(); M.m4 = new K.Mat4(); M.q = game.player.model.quaternion.clone(); SK.GENRES.forEach(function (g) { for (var n = 0; n < REG.EXEMPLAIRES; n++) creer(g, n); }); },
    sync: function () { if (!Array.isArray(mod.s.bo)) mod.s.bo = []; },
    update: function (dt) { if (LES.length) maj(dt); }
  });
  SK.REG = REG; SK.M = M; SK.mod = mod; SK.LES = LES; SK.prendre = prendre; SK.sol = sol; Object.defineProperty(SK, 'R', { get: function () { return R; } }); Object.defineProperty(SK, 'C', { get: function () { return C; } });
})();
