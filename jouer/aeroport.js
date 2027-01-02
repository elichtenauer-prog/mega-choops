/* MEGA CHOOPS - LES VOLS D'AIR ZIBOU (janvier 2027) : 10 étapes, de passager à commandant de bord, et le saut en parachute.
   Le terrain : aeroport-lieu.js. L'avion, la cabine, les trajets, la voile : aeroport-avion.js. Ici : les gens, les vols, les missions.
   À deux (règle de /jeu-mode-duo) : s.n = l'étape en cours, ne fait qu'augmenter ; s.k = les petits morceaux d'étape déjà faits.
   s.volT = l'aéroport où revenir si on quitte le jeu en plein vol (-1 : pas en vol), pas partagé. NE JAMAIS réordonner ETAPES : s.n est enregistré.
   Rangement : 1. réglages  2. les outils  3. monter, voler, descendre  4. le saut  5. les anneaux du pilote  6. les 10 étapes  7. le décor vivant  8. le module */
(function () {
  'use strict';
  var AE = window.MCAeroport, OC = window.MCOcean; if (!AE || !AE.Ligne || !OC) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, PI = Math.PI, al = Math.random;
  // ---------- 1. réglages ----------
  var REG = { LOIN: 330, PIECES: { valises: 60, plateau: 15, vol: 120, saut: 200, pilote: 250, fin: 500, libre: 60, etoile: 20, anneau: 5 }, CIBLE: [5, 15, 40], PORTE: 260, VITE: 3, AVION: 200 };
  var BASES = AE.BASES, R = AE.REG, NOMS = ['Aéroport des Plumes', 'Île Mangue'];
  var K, O, G, P, L, V, M = { id: 'aeroport', etat: function () { return { n: 0, k: {}, vols: 0, sauts: 0, bonjour: 0, volT: -1 }; } };
  var T = 0, tic = 0, ici = -1, dans = -1, cur = -1, moi = -1, rayon, hud = {}, noir, plume = [], tatie, olive, gens = [], decor = [], valises = [], voyageurs = [], echelles = [], anneaux = [], suite = [], A = null, attente = null, voile, voile2, sortie = false, vue0 = null, eT = 0, charge = false, bandeau0 = null, mien = '', servi = {}, vieux = false, cible;
  function S() { return M.s; }
  function nk(p, n) { var c = 0; for (var i = 0; i < n; i++) if (S().k[p + i]) c++; return c; }
  function pied(b, pilote) { var p = L.porte(b); return { x: p.x + (pilote ? 12.2 : -8.9), y: 22, z: p.z + 10.6 }; }
  function touche() { return G.touch || document.documentElement.classList.contains('touch'); }

  // ---------- 2. les outils ----------
  function finir(n) { if (S().n !== n) return; S().n = n + 1; moi = n + 1; O.sync(); O.sauver(); }
  function bravo(titre, texte, pieces, sub) { O.bravo({ title: titre, text: texte, sub: sub || '', color: '#ffae1f' }, pieces, 'quete'); }
  function annonce(qui, t) { O.toast((qui ? qui + ' : « ' : '') + t + (qui ? ' »' : ''), '#ffe2a8', true); }
  // un fondu au noir, puis f() quand on ne voit plus rien
  function fondu(f) { if (attente) return; attente = f; noir.style.opacity = 1; G.later(.42, function () { var q = attente; attente = null; try { q(); } catch (e) { console.error('aéroport fondu', e); } G.later(.25, function () { noir.style.opacity = 0; }); }); }
  function poserJoueur(x, y, z, yaw) { P.pos.set(x, y + .05, z); P.vel.set(0, 0, 0); P.padFlight = null; P.lastGround = null; P.yaw = yaw || 0; P.pitch = .02; P.invuln = max(P.invuln || 0, 2.5); O.flux(true); }
  function vise(q, haut) { rayon.visible = !!q; if (q) { rayon.position.x = q.x; rayon.position.z = q.z; rayon.position.y += (q.y || 22) + 15 - rayon.position.y; } void haut; }
  function bandeau(t) {   // le commissariat est tout près et écrit au même endroit : on lui rend sa place en partant
    var I = O.info; if (!I) return; if (t) { if (!mien) bandeau0 = I.classList.contains('cache') ? '' : I.innerHTML; if (t !== mien || I.innerHTML.indexOf('ae-i') < 0) O.bandeau('<span class="ae-i">✈️ ' + t + '</span>'); mien = t; } else if (mien) { if (I.innerHTML.indexOf('ae-i') >= 0) O.bandeau(bandeau0 || ''); mien = ''; }
  }
  function css() {
    var s = document.createElement('style'); s.textContent = '#oc-info .ae-i{display:block;white-space:normal;text-align:center;width:max-content;max-width:min(36vw,460px);font-size:.85em;line-height:1.25;letter-spacing:.3px}' +
      '#ae-noir{position:fixed;inset:0;background:#1d1630;opacity:0;transition:opacity .38s;pointer-events:none;z-index:40}#ae-hud{position:fixed;left:50%;bottom:calc(16% + env(safe-area-inset-bottom));transform:translateX(-50%);text-align:center;color:#fff;font-family:Nunito,sans-serif;font-weight:800;pointer-events:none;z-index:12;text-shadow:0 2px 4px #000a}#ae-hud.cache{display:none}' +
      '#ae-hud .j{font-size:15px;letter-spacing:.4px}#ae-hud .j b{font-size:22px;color:#ffd34d}#ae-hud .d{display:inline-block;margin-top:5px;padding:6px 16px;border-radius:14px;background:#54287ccc;font-size:18px;max-width:min(70vw,620px)}#ae-hud .d:empty{display:none}html.touch #ae-hud{bottom:auto;top:21%}html.touch #ae-hud .d{font-size:15px;max-width:44vw}'; document.head.appendChild(s);
    noir = document.createElement('div'); noir.id = 'ae-noir'; document.body.appendChild(noir); var h = document.createElement('div'); h.id = 'ae-hud'; h.className = 'cache'; h.innerHTML = '<div class="j"></div><div class="d"></div>'; document.body.appendChild(h); hud = { el: h, j: h.children[0], d: h.children[1], a: '', b: '' };
  }
  function montre(j, d) { var v = j || d; hud.el.classList.toggle('cache', !v || O.I.mode !== 'playing'); if (j !== hud.a) hud.j.innerHTML = hud.a = j; if (d !== hud.b) hud.d.innerHTML = hud.b = d; }
  function touchE(t) { return (touche() ? '✋' : '<b>E</b> :') + ' ' + t; }
  function oter(o) { if (o && o.parent) o.parent.remove(o); if (o) o.traverse(function (m) { if (m.isMesh && m.geometry) m.geometry.dispose(); }); }

  // ---------- 3. monter, voler, descendre ----------
  function entrer(role, ext) { if (P.vehicle) G.vehicles.exit(true); L.role = role; L.ext = !!ext; K.boutons.liner = role === 'pilote' ? ['Vue', null, 'Turbo', null] : ['Vue', 'Plus vite', null, null]; L.regard.yaw = L.regard.pitch = 0; vue0 = P.view; O.finDire(); G.vehicles.enter(L); var ok = P.vehicle === L; if (ok) { S().volT = L.base; O.sauver(); } return ok; }
  function sortir(b, pilote) {   // au pied de l'escalier
    sortie = true; if (P.vehicle === L) G.vehicles.exit(true); sortie = false; var q = pied(b, pilote); poserJoueur(q.x + (pilote ? 2 : -2), 22, q.z + 1.5, PI); if (vue0) P.view = vue0; S().volT = -1; L.cab.assis = true;
  }
  function annuler() { A = null; rangerAnneaux(); L.attend = null; if (L.mode !== 'porte') L.garer(L.mode === 'auto' ? L.vers : L.base); if (vue0) P.view = vue0; S().volT = -1; }
  function dansVol() { return P.vehicle === L; }
  // un vol en passager : nom du trajet, d'où, vers où ; but = 'vol' ou 'saut'
  function embarquer(de, but) {
    if (attente) return; O.son('enter'); fondu(function () {
      L.garer(de); if (!entrer('passager')) return; var vers = but === 'saut' ? de : 1 - de; L.asseoir(true); L.regard.yaw = but === 'saut' ? 0 : 1.1; servi = {}; A = { type: but, de: de, vers: vers, t: 0, dit: 0, dep: O.t };
      if (but === 'saut') { L.cab.assis = false; L.cab.x = 0; L.cab.z = 6.6; } var t0 = T, avec = G.duo && G.duo.actif && G.duo.actif() && G.duo.ami && O.dist(G.duo.ami.x, G.duo.ami.z) < 45; if (avec) O.toast('👫 On attend tes amis : ils peuvent monter avec E !', '#c8ff9a', true); L.attend = function () { return T - t0 < (avec ? 14 : 4) || V && V.mode === 'auto' && V.s > 20 && V.s < V.X.L - 260 && de === 0; };
      annonce('🦉 Commandante Plume', but === 'saut' ? 'On monte très haut ! Quand la porte du fond s\'ouvre, tu sautes !' : 'Bienvenue à bord d\'Air Zibou ! Attachez vos ceintures, on vole tout doux.');
      L.partir(but === 'saut' ? 'saut' : de ? '10' : '01', vers, arrivee);
    });
  }
  function arrivee() {
    var a = A; if (!dansVol()) return; L.attend = null; fondu(function () {
      A = null; sortir(L.base, false); S().vols++; if (!a) return; if (a.type === 'saut') { O.toast('🪂 Tu n\'as pas sauté ! Remonte par l\'escalier arrière pour réessayer.', '#ffd0a0', true); return; }
      if (S().n === 2 && a.vers === 1) { finir(2); if (window.MCCine) ile(); bravo('TON PREMIER VOL !', '🌴 Bienvenue sur l\'Île Mangue', R0.vol, 'Tatie Gravité t\'attend au pied de l\'avion'); } else O.toast('🛬 Bienvenue : ' + NOMS[a.vers] + ' ! Merci d\'avoir volé avec Air Zibou.', '#ffe2a8', true); O.sauver();
    });
  }
  var R0 = REG.PIECES;
  // l'élève pilote, puis la pilote ou le pilote : le joueur vole de la base « de » à l'autre
  function piloter(de) {
    if (attente) return; O.son('enter'); fondu(function () {
      L.garer(de); if (!entrer('pilote', true)) return; L.aligner(de); var n = S().n; A = { type: 'pilote', de: de, vers: 1 - de, t: 0, panne: n === 8, dit: 0, i: 0, n: n }; tracer(de); cacherV();
      annonce('🦉 Commandante Plume', n === 6 ? 'À toi les commandes ! Je reste à côté de toi. Garde ' + (touche() ? 'le joystick vers le haut' : 'Z appuyé') + ' pour décoller.' : n === 8 ? 'La classe de Nino est à bord. Ils chantent déjà. Bon courage !' : 'Ils sont tous assis, commandant. Quand tu veux !');
    });
  }
  function pose() {   // l'avion est arrêté sur une piste
    var a = A, q = L.pose; if (!a || a.fini) return; if (q.b !== a.vers) { if (!a.faux) { a.faux = 1; O.toast('🦉 C\'est l\'aéroport du départ ! On recommence le décollage.', '#ffd0a0', true); fondu(function () { L.aligner(q.b); a.faux = 0; tracer(q.b); }); } return; }
    a.fini = 1; var e = q.vy < 2.6 && q.dz < 4.5 ? 3 : q.vy < 3.8 && q.dz < 8 ? 2 : 1, et = ['', '⭐', '⭐⭐', '⭐⭐⭐'][e]; annonce('👏 Les passagers', e > 2 ? 'BRAVO ! On n\'a rien senti !' : e > 1 ? 'Bravo ! Joli atterrissage !' : 'Ouf ! On est entiers. Bravo !');
    G.later(2.2, function () { if (A !== a) return; fondu(function () {
      if (A !== a) return; A = null; rangerAnneaux(); L.garer(a.vers); sortir(a.vers, true); S().vols++; var n = S().n;
      if (a.n === 6 && n === 6) { finir(6); bravo('TU SAIS PILOTER !', et + ' Ton premier atterrissage', R0.pilote, 'Va parler à la Commandante Plume'); }
      else if (a.n === 8 && n === 8) { finir(8); bravo('L\'ÉCHARPE EST RATTRAPÉE !', et + ' Posé avec un seul moteur', R0.pilote, 'Mamie Tricot te fait un gros bisou'); }
      else { var g = R0.libre + e * R0.etoile; O.toast('🛬 Vol réussi ! ' + et + ' ' + O.payer(g, 'quete'), '#ffe2a8', true); } if (e === 3) O.medaille('ae-doux', 'Atterrissage tout doux', '🦉', 'Poser l\'avion avec 3 étoiles'); O.sauver();
    }); });
  }
  // la touche E quand on est dans l'avion
  function agir() {
    if (T - eT < .3 || attente) return; eT = T; var c = L.cab;
    if (L.role === 'pilote') { if (!L.enVol() && L.speed < 3 && !L.touche) fondu(function () { A = null; rangerAnneaux(); var b = L.base; L.garer(b); sortir(b, true); }); else O.toast('🦉 Pose d\'abord l\'avion sur la piste !', '#ffd0a0', true); return; }
    if (L.ext) { L.ext = false; return; } var q = action(); if (q) q.f(); else if (!c.assis) { L.asseoir(true); } else L.asseoir(false);
  }
  function plateaux() { return dansVol() && L.role === 'passager' && A && A.type === 'vol'; }
  function prisPl(i) { return S().n === 2 ? S().k['p' + i] : servi[i]; }
  function action() {   // ce que E fait ici, à cet endroit de la cabine
    var c = L.cab; if (c.assis) return { t: 'se lever', f: function () { L.asseoir(false); } };
    if (A && A.type === 'saut' && c.z > 7.3) return A.ouvre ? { t: '🪂 SAUTER !', f: sauter } : { t: 'la porte s\'ouvrira au-dessus de l\'île', f: function () { O.toast('🚪 Patience ! La porte s\'ouvre quand on arrive au-dessus de la cible.', '#ffd0a0', true); } };
    if (plateaux()) { var v = L.interieur.userData.leves; for (var i = 0; i < v.length; i++) if (!prisPl(i) && abs(c.z - v[i].z) < 1.1) return { t: 'donner un plateau 🥭', f: servir.bind(null, i) }; }
    if (hyp(c.x - .25, c.z + 9.5) < 1.5) return { t: 'parler à Olive 🧑‍✈️', f: function () { annonce('🧑‍✈️ Olive', nkp() < 4 ? 'Coucou ! Donne un plateau aux 4 passagers qui lèvent la main. Moi, mes chaussures me font mal.' : 'Tout le monde a mangé ! Tu peux dormir, ou regarder les nuages. Celui-là ressemble à une saucisse.'); } };
    if (abs(c.z - (R.RANG0 + AE.LIBRE[0] * R.PAS)) < .8) return { t: 's\'asseoir au hublot', f: function () { L.asseoir(true); } }; return null;
  }
  function nkp() { var n = 0; for (var i = 0; i < 4; i++) if (prisPl(i)) n++; return n; }
  var MERCI = ['Miam ! Une mangue avec un petit parapluie !', 'Merci ! Tu es plus rapide que mon petit frère.', 'Oh, des nouilles ! Je peux avoir aussi ton dessert ?', 'Merci bien ! Je vais dire à tout le monde que tu es super.'];
  function servir(i) { if (S().n === 2) { S().k['p' + i] = 1; } servi[i] = 1; O.son('pickup'); O.toast('🥭 « ' + MERCI[i] + ' » ' + O.payer(R0.plateau, 'quete'), '#ffe2a8', true); if (nkp() === 4) { O.medaille('ae-service', 'Roi du plateau repas', '🥭', 'Servir les 4 passagers affamés'); } }

  // ---------- 4. le saut ----------
  var saut = null, COULS = [0xffae1f, 0xff6a9a, 0x5ac8ff];
  function couronne(x, y, z, r, c, pres) { var m = new K.Mesh(couronne.g || (couronne.g = new K.Tore(1, .09, 8, 28)), new K.Basic({ color: c, transparent: true, opacity: .85 })); m.position.set(x, y, z); m.scale.setScalar(r); m.userData.mcReal = 1; if (pres) m.rotation.x = PI / 2; O.racine.add(m); return m; }
  function sauter(libre) {
    var c = new K.V3(1.4, R.SOL, 8.9), v = L.speed, y = L.yaw, b = A && A.type === 'saut' ? L.vers : base(P.pos); if (dansVol()) { L.model.updateMatrixWorld(true); L.model.localToWorld(c); } else c.copy(P.pos);
    sortie = true; if (dansVol()) G.vehicles.exit(true); sortie = false; c.y -= 2.4; P.pos.copy(c); P.vel.set(-sin(y) * v * .5, -3, -cos(y) * v * .5); P.view = 'third'; P.yaw = y; P.pitch = -.5; P.item && G.effects; O.son('swing'); A = null; L.attend = null;
    saut = { b: b, t: 0, voile: 0, libre: libre === 1, c: BASES[b].cible, an: [] }; S().volT = b; if (!saut.libre) { var C = saut.c; [[165, 26, -14], [138, 12, 16], [110, -14, 10], [82, -10, -12], [56, 4, -4]].forEach(function (q, i) { saut.an.push(couronne(C[0] + q[1], q[0], C[1] + q[2], 6.5, COULS[i % 3], true)); }); }
  }
  function tomber(dt) {
    var s = saut, inp = G.input, n = (inp.down('KeyW') ? 1 : 0) - (inp.down('KeyS') ? 1 : 0), l = (inp.down('KeyD') ? 1 : 0) - (inp.down('KeyA') ? 1 : 0), t = O.W.topAt(P.pos.x, P.pos.z, P.pos.y + 1, P.pos.y - 210), sol = max(t > -900 ? t + 1 : 21, OC.eau(P.pos.x, OC.MER - .4, P.pos.z) ? 21.5 : -99), h = P.pos.y - sol, C = s.c, d = hyp(P.pos.x - C[0], P.pos.z - C[1]); s.t += dt; s.h = h; s.d = d;
    if (inp.stick && (inp.stick.x || inp.stick.y)) { n = -inp.stick.y; l = inp.stick.x; } var m = max(1, hyp(n, l)); n /= m; l /= m;
    if (P.vehicle || O.I.world !== 'iles') { finSaut(); return; }
    if (!s.voile && (s.t > .7 && inp.hit('Space') || h < R.OUVRE)) { s.voile = .01; O.son('flap'); O.son('portal', { vol: .3 }); G.effects.addShake(.25); }
    if (s.voile) s.voile = min(1, s.voile + dt * 2.4); var v = s.voile ? 9.5 : 17, a = s.voile ? 1.8 : 1.1, y = P.yaw, vx = (-sin(y) * n + cos(y) * l) * v, vz = (-cos(y) * n - sin(y) * l) * v; P.padFlight = { vx: 0, vz: 0, t: 9 }; P.stamina = 0; P.gliding = !s.voile;
    P.vel.x += (vx - P.vel.x) * min(1, a * dt); P.vel.z += (vz - P.vel.z) * min(1, a * dt); var vy = s.voile ? -(R.VOILE + 21 * Math.pow(1 - s.voile, 2)) : max(-R.CHUTE, P.vel.y - 15 * dt); s.vy = vy; P.vel.y = vy; P.invuln = max(P.invuln || 0, .5);
    s.an.forEach(function (r) { if (r.visible && abs(P.pos.y - r.position.y) < 2 && hyp(P.pos.x - r.position.x, P.pos.z - r.position.z) < 7) { r.visible = false; s.g = (s.g || 0) + 1; O.eclat(P.pos.x, P.pos.y, P.pos.z, [0xffd34d, 0xffffff], 24); O.son('pickup'); O.payer(10, 'quete'); O.toast('⭕ Dans l\'anneau ! +10', '#ffd34d'); } });
    voile.visible = s.voile > 0; if (voile.visible) { voile.position.copy(P.pos); voile.position.y -= .75 * s.voile; voile.rotation.set(sin(T * 1.3) * .05, P.yaw, -(P.vel.x * cos(y) - P.vel.z * sin(y)) * .025, 'YXZ'); voile.scale.set(.3 + .55 * s.voile, .4 + .5 * s.voile, .3 + .55 * s.voile); }
    else if (al() < dt * 20 && G.effects.puff) G.effects.puff(new K.V3(P.pos.x + al() - .5, P.pos.y + 1.5, P.pos.z + al() - .5), { n: 1, color: 0xffffff, size: .25, grow: 1, life: .5, rise: 4, spread: .3, alpha: .35 });
    if (s.t > .5 && (P.onGround || h < .25 || OC.eau(P.pos.x, P.pos.y + .4, P.pos.z))) atterrir(d);
  }
  function finSaut() { if (!saut) return; saut.an.forEach(function (r) { O.racine.remove(r); r.material.dispose(); }); saut = null; voile.visible = false; P.padFlight = null; P.gliding = false; P.stamina = 5; S().volT = -1; }
  function repecher(b) { G.later(1.6, function () { if (!saut && !P.vehicle) fondu(function () { var t = pied(b, false); poserJoueur(t.x - 4, 22, t.z + 4, PI); }); }); }   // tombé à l'eau : on revient près de l'avion
  function atterrir(d) {
    var s = saut, eau = OC.eau(P.pos.x, P.pos.y - .6, P.pos.z); finSaut(); if (s.libre) { O.toast(eau ? '💦 Plouf ! On te repêche.' : '🪂 Ouf ! Bien atterri.', '#ffe2a8', true); if (eau) repecher(s.b); return; } S().sauts++; var q = d < REG.CIBLE[0] ? 3 : d < REG.CIBLE[1] ? 2 : d < REG.CIBLE[2] ? 1 : 0, e = ['', '⭐', '⭐⭐', '⭐⭐⭐'][q], n = S().n;
    if (G.effects.puff) G.effects.puff(new K.V3(P.pos.x, 22.3, P.pos.z), { n: 12, color: 0xf0dca0, size: .8, grow: 2, life: 1, rise: 1, spread: 1.5, alpha: .7 }); if (q === 3) { O.eclat(P.pos.x, 23, P.pos.z, COULS, 60); O.medaille('ae-mille', 'En plein mille', '🎯', 'Atterrir au milieu de la cible en parachute'); }
    if (!q) { O.toast('🪂 Tu es tombé à ' + Math.round(d) + ' mètres de la cible. Recommence !', '#ffd0a0', true); if (eau || d > 120) repecher(s.b); O.sauver(); return; }
    var t = [0, 'SUR LA CIBLE !', 'TOUT PRÈS DU CENTRE !', 'EN PLEIN MILLE !'][q]; if (n === 4) { finir(4); bravo(t, e + ' Ton premier saut en parachute', R0.saut, 'Va parler à la Commandante Plume'); } else O.toast('🎯 ' + t + ' ' + e + ' ' + O.payer(30 + q * 20, 'quete'), '#ffe2a8', true); O.sauver();
  }

  // ---------- 5. les anneaux du pilote ----------
  function rangerAnneaux() { anneaux.forEach(function (r) { O.racine.remove(r.m); r.m.material.dispose(); }); anneaux = []; }
  function tracer(de) {
    rangerAnneaux(); var X = AE.trajet(de ? '10' : '01'), q = {}, s, i, d = -1, f = -1; for (i = 0; i < X.length; i++) { if (d < 0 && X[i][1] > 27) d = X[i][4]; if (X[i][1] > 27) f = X[i][4]; }
    var n = Math.round((f - d) / 170); for (i = 0; i <= n; i++) { s = d + (f - d) * i / n; q.i = 0; AE.sur(X, s, q); var m = couronne(q.x, q.y + R.AXE, q.z, i === n ? 11 : 15, i === n ? 0x5aff8a : 0xffc53a); m.rotation.y = q.yaw; m.visible = false; anneaux.push({ m: m, x: q.x, y: q.y + R.AXE, z: q.z, fx: -sin(q.yaw), fz: -cos(q.yaw) }); } if (A) A.i = 0;
  }
  function suivre(dt) {   // en vol, aux commandes : l'anneau suivant, et ce que dit la Commandante
    var a = A, p = L.pos, b = L.piste(), n = anneaux.length, r, t = touche(), h = p.y - 22, aide = ''; a.t += dt;
    while (a.i < n) { r = anneaux[a.i]; var dx = r.x - p.x, dz = r.z - p.z, d = hyp(dx, dz), av = dx * r.fx + dz * r.fz; if (av > 2) break; if (d < 17 && abs(p.y + R.AXE - r.y) < 17) { O.son('pickup', { pitch: 1 + (a.i % 6) * .08 }); O.eclat(r.x, r.y, r.z, [0xffd34d, 0xffffff], 30); O.payer(R0.anneau, 'quete'); a.ok = (a.ok || 0) + 1; } else if (d > 260) break; a.i++; }
    for (var i = 0; i < n; i++) { r = anneaux[i].m; r.visible = i >= a.i && i < a.i + 3; if (r.visible) r.material.opacity = i === a.i ? .95 : .45; }
    if (a.panne && !L.panne && !a.repare && a.i >= bas(n * .3) && L.enVol()) { L.panne = 1; O.son('alarm', { vol: .3 }); annonce('👵 Mamie Tricot', 'Oh non ! Mon écharpe s\'est envolée... dans le moteur !'); G.later(3.5, function () { if (A === a) annonce('🦉 Commandante Plume', 'Pas de panique ! L\'avion tire à droite : tourne un peu à gauche pour aller droit.'); }); }
    if (!L.vole && !L.touche) aide = L.speed < R.DECOLLE ? 'Garde ' + (t ? 'le joystick vers le haut ⬆' : '<b>Z</b>') + ' : on prend de la vitesse !' : 'Encore ' + (t ? '⬆' : '<b>Z</b>') + ' : l\'avion se lève !';
    else if (L.touche) aide = 'On freine tout doucement... 👏';
    else if (a.i < n) { r = anneaux[a.i]; var e = Math.atan2(-(r.x - p.x), -(r.z - p.z)) - L.yaw; e = Math.atan2(sin(e), cos(e)); d = hyp(r.x - p.x, r.z - p.z); var dy = r.y - p.y - R.AXE; aide = abs(e) > .2 ? (e > 0 ? '⬅ Tourne à gauche' + (t ? '' : ' (<b>Q</b>)') : 'Tourne à droite' + (t ? '' : ' (<b>D</b>)') + ' ➡') : dy > 9 ? '⬆ Monte' + (t ? '' : ' (<b>Z</b>)') : dy < -9 ? '⬇ Descends' + (t ? '' : ' (<b>S</b>)') : a.i > n - 4 ? 'Voilà la piste ! Passe dans les derniers anneaux' : L.panne ? 'Corrige à gauche, tout va bien !' : 'Parfait ! Passe dans l\'anneau doré'; }
    else if (b && b.dx > -290) aide = L.aide ? 'Lâche tout : l\'avion se pose presque tout seul !' : abs(b.dz) > 9 ? (b.dz > 0 === abs(Math.atan2(sin(L.yaw), cos(L.yaw))) > 0 && cos(L.yaw - PI / 2) > 0 ? 'Tourne à droite ➡' : '⬅ Tourne à gauche') : h > 8 ? '⬇ Descends doucement' : 'Tout doux...';
    else { aide = 'Tu as dépassé la piste : on refait un tour, suis les anneaux !'; a.i = max(0, n - 7); }
    montre('<b>' + Math.round(L.speed * 9) + '</b> km/h &nbsp; 🏔️ <b>' + max(0, Math.round(h * 10)) + '</b> m' + (t ? '' : ' &nbsp; <span style="opacity:.75">V : vue</span>'), aide); ecran(h);
    if (L.touche === 2) pose();
  }
  function ecran(h) { if (tic % 12 || L.ext) return; var t = L.cockpit.userData.ecran, q = t.image.getContext('2d'), e = L.pitch, w = 512; q.fillStyle = '#120e22'; q.fillRect(0, 0, w, 128); [0, 1, 2].forEach(function (i) { q.save(); q.beginPath(); q.rect(8 + i * 168, 8, 160, 112); q.clip(); if (i === 1) { q.translate(256, 64); q.rotate(L.roll); q.fillStyle = '#5ac0ff'; q.fillRect(-200, -200, 400, 200 + e * 160); q.fillStyle = '#9a6a3a'; q.fillRect(-200, e * 160, 400, 300); q.fillStyle = '#fff'; q.fillRect(-34, -2, 68, 4); } else { q.fillStyle = '#1f1a38'; q.fillRect(0, 0, 512, 128); q.fillStyle = '#ffd34d'; q.textAlign = 'center'; q.font = '900 46px Nunito,sans-serif'; q.fillText(Math.round(i ? h * 10 : L.speed * 9), 88 + i * 168, 72); q.fillStyle = '#c8b8f0'; q.font = '800 20px Nunito,sans-serif'; q.fillText(i ? 'mètres' : 'km/h', 88 + i * 168, 102); } q.restore(); }); t.needsUpdate = true; }

  // ---------- 6. les 10 étapes ----------
  // dit : on doit parler à « qui ». Sinon txt : la consigne. base : l'aéroport où ça se passe. but() : où va le rayon.
  var ETAPES = [
    { base: 0, qui: 0, dit: 'Bienvenue à l\'aéroport des Plumes ! Je suis la Commandante Plume, et voici mon avion : le Grand Zibou. Aujourd\'hui, c\'est la panique : 3 valises se sont sauvées avant le vol. Retrouve-les, et je t\'offre ton billet pour l\'Île Mangue !' },
    { base: 0, txt: function () { return 'Retrouve les <b>3 valises</b> : ' + nk('v', 3) + ' / 3. Suis les rayons orange'; }, rappel: 'Il y a une valise dans l\'aérogare, une sur le parking, et une près de la tour. Suis les rayons orange !', but: function () { for (var i = 0; i < 3; i++) if (!S().k['v' + i]) return VAL[i]; return null; }, pas: function () { if (nk('v', 3) >= 3) { finir(1); bravo('VALISES RETROUVÉES !', '🎫 Voici ton billet pour l\'Île Mangue', R0.valises, 'Monte par l\'escalier de DERRIÈRE'); } } },
    { base: 0, txt: function () { return 'Monte dans l\'avion par l\'<b>escalier de derrière</b>'; }, rappel: 'Ton avion est prêt ! Les passagers montent par l\'escalier de derrière. Celui de devant, c\'est pour les pilotes.', but: function () { return pied(0, false); } },
    { base: 1, qui: 2, dit: 'SALUUUT ! Moi, c\'est Tatie Gravité ! J\'ai sauté 4 000 fois de cet avion, et je n\'ai perdu qu\'une chaussure. Tiens, voilà ton parachute ! Remonte par l\'escalier de derrière. Quand la porte s\'ouvre, va au fond et saute ! Puis vise la grande cible.' },
    { base: 1, txt: function () { return 'Monte par l\'<b>escalier de derrière</b> pour aller sauter en parachute 🪂'; }, rappel: 'Remonte dans l\'avion par l\'escalier de derrière ! En l\'air, dirige-toi vers la cible, et ouvre le parachute avec Espace.', but: function () { return pied(1, false); } },
    { base: 1, qui: 1, dit: 'J\'ai tout vu d\'en bas : tu n\'as pas peur du vide ! Ça tombe bien, mon copilote a mangé 11 mangues et il dort. Veux-tu PILOTER le retour ? Monte par l\'escalier de DEVANT. C\'est facile : suis les anneaux dorés, et je t\'aide à te poser.' },
    { base: 1, txt: function () { return 'Monte par l\'<b>escalier de devant</b> et pilote jusqu\'à l\'aéroport des Plumes 🧑‍✈️'; }, rappel: 'Les pilotes montent par l\'escalier de DEVANT. Garde Z pour décoller, puis suis les anneaux dorés.', but: function () { return pied(1, true); } },
    { base: 0, qui: 0, dit: 'Quel vol ! Dernière épreuve pour avoir ta licence : la classe de Nino part en vacances sur l\'Île Mangue. 48 passagers, dont Mamie Tricot et son écharpe de 9 mètres. Que pourrait-il arriver ? Monte par l\'escalier de devant !' },
    { base: 0, txt: function () { return 'Monte par l\'<b>escalier de devant</b> et emmène la classe sur l\'Île Mangue 🎒'; }, rappel: 'La classe t\'attend dans l\'avion. Monte par l\'escalier de devant, et garde un œil sur l\'écharpe de Mamie Tricot !', but: function () { return pied(0, true); } },
    { base: 1, qui: 1, fin: 1, dit: 'Un moteur plein de laine, et tu poses 48 passagers sans renverser un seul jus ! C\'est décidé : je te donne ta licence. À partir d\'aujourd\'hui, tu es COMMANDANT DE BORD du Grand Zibou ! Vole quand tu veux, chaque vol est payé.' }
  ], FIN = ETAPES.length;
  var VAL = [{ x: -132.5, y: 22, z: -431.5 }, { x: -96.5, y: 22, z: -417.5 }, { x: -41, y: 22, z: -447.5 }];
  function parler(i) { return function (n) {
    var e = ETAPES[S().n]; S().bonjour = 1;
    if (!e) { n.dire(i === 2 ? 'Encore un saut ? Escalier de derrière ! Le record, c\'est EN PLEIN MILLE. Moi, j\'ai visé un jacuzzi, une fois. Raté.' : 'Bonjour, commandant ! Escalier de DEVANT pour piloter, et tu es payé. Escalier de DERRIÈRE pour te reposer' + (i ? ' ou pour sauter en parachute.' : '.')); return; }
    if (e.dit && e.qui === i) { var c = S().n; n.dire(e.dit, max(9, e.dit.length * .055)); O.son('gate'); finir(c); if (e.fin) { O.bravo({ title: 'COMMANDANT DE BORD !', text: '🧑‍✈️ Le Grand Zibou est à toi : vole quand tu veux', sub: 'Chaque vol est payé, avec un bonus pour les atterrissages tout doux', color: '#ffd34d' }, R0.fin, 'quete'); O.medaille('ae-commandant', 'Commandant de bord', '✈️', 'Obtenir sa licence de pilote chez Air Zibou'); } return; }
    if (i === 2) { n.dire(S().n < 3 ? 'Salut ! Viens me voir après ton premier vol, j\'ai un cadeau qui fait peur !' : e.rappel || 'Bravo pour ton saut ! La Commandante Plume te cherche, juste à côté.'); return; }
    var ou = S().n === 3 ? 'Va voir Tatie Gravité, la dame au casque jaune. Accroche-toi !' : e.rappel; if (e.base !== i) ou = 'La suite se passe ici : ' + NOMS[e.base] + '. Prends le prochain vol, escalier de derrière !'; n.dire(ou || 'Je t\'attends !'); O.son('villager');
  }; }
  function marque(i) { return function () { var e = ETAPES[S().n]; return e && e.dit && e.qui === i ? e.fin || S().n > 3 ? '?' : '!' : null; }; }
  function changer(n) { var av = cur; cur = n; valises.forEach(function (o, i) { o.visible = n === 1 && !S().k['v' + i]; }); if (av >= 0 && moi !== n && n > av) O.toast('👫 Un ami a fait avancer la mission !', '#c8ff9a'); }

  // ---------- 7. le décor vivant ----------
  function escaliers() {   // deux camions-escaliers : devant pour les pilotes, derrière pour les passagers
    var f = new AE.Forge(), i, c = R.PRUNE, m = R.MANGUE, n = 9; for (i = 0; i < n; i++) { f.boite(1.7, .12, .62, 0, 3 - i * .34, -2.9 + i * .62, 0xd8d4e0); f.boite(1.7, .34, .05, 0, 2.83 - i * .34, -2.6 + i * .62, c); } [-.9, .9].forEach(function (x) { f.boite(.08, .12, 6.4, x, 2.72, -.5, m, .5); f.boite(.1, .5, 6.3, x, 1.2, -.5, c, .5); for (i = 0; i < 5; i++) f.boite(.06, 1.1, .06, x, 3.1 - i * .7, -2.9 + i * 1.3, 0xd8d4e0); });
    f.boite(1.9, .1, 1.1, 0, 3.02, -3.6, 0xd8d4e0); f.boite(.12, 2.9, .12, -.8, 1.5, -3.4, 0x8d8a9c); f.boite(.12, 2.9, .12, .8, 1.5, -3.4, 0x8d8a9c); f.boite(1.9, .34, 4.6, 0, .5, -1.6, m); [[-.95, -3.2], [.95, -3.2], [-.95, .2], [.95, .2]].forEach(function (q) { f.boite(.26, .62, .62, q[0], .34, q[1], 0x2a2638); f.boite(.28, .3, .3, q[0], .34, q[1], 0xd8d4e0); }); return f;
  }
  function panneaux() {
    var OU = window.MCTerres && MCTerres.outils, t = AE.PLAN.TERMINAL; if (!OU || !OU.panneau) return; function pa(a, x, y, z, yw, w, b) { var n = O.racine.children.length; OU.panneau(a, x, y, z, yw, w); for (var i = n; i < O.racine.children.length; i++) { O.racine.children[i].userData.b = b; decor.push(O.racine.children[i]); } }
    pa('✈ AÉROPORT DES PLUMES', -105, 31, t[3] + 1.2, 0, 22, 0); pa('✈ AÉROPORT DES PLUMES', -105, 31, t[1] - .2, PI, 22, 0); pa('✈ Aéroport', -343, 25.4, -402, PI / 2, 5, 0); pa('⬆ Aéroport des Plumes', -165.5, 25, -398, 0, 6, 0);
    var X = 470, Z = -1152; pa('🌴 L\'ÎLE MANGUE', -89 + X, 29, t[1] - .2 + Z, PI, 16, 1); pa('🌴 L\'ÎLE MANGUE', -89 + X, 29, t[3] + 1.2 + Z, 0, 16, 1);
    [0, 1].forEach(function (b) { var d = pied(b, true), r = pied(b, false); pa('🧑‍✈️ PILOTES', d.x + 3.4, 24, d.z + .5, 0, 3.4, b); pa('🎫 PASSAGERS', r.x - 3.6, 24, r.z + .5, 0, 3.6, b); }); pa('🪂 SAUTS', 373, 24, -1602, PI, 3.4, 1);
  }
  function tableau() {   // le grand tableau des départs
    var t = AE.toile(1024, 340, function (q) { q.fillStyle = '#1d1630'; q.fillRect(0, 0, 1024, 340); q.fillStyle = '#ffae1f'; q.font = '900 50px Nunito,sans-serif'; q.fillText('✈ DÉPARTS', 30, 62); q.font = '800 36px Nunito,sans-serif'; [['10:10', 'Île Mangue', 'EMBARQUEMENT', '#8affa0'], ['11:30', 'Pôle Chaussette', 'RETARDÉ : il neige', '#ffd34d'], ['12:00', 'Île de la Sieste', 'le pilote dort', '#ffd34d'], ['12:45', 'Nulle-Part-les-Bains', 'ANNULÉ : introuvable', '#ff8a8a']].forEach(function (l, i) { var y = 128 + i * 56; q.fillStyle = '#fff'; q.fillText(l[0], 30, y); q.fillText(l[1], 170, y); q.fillStyle = l[3]; q.fillText(l[2], 600, y); }); });
    var m = new K.Mesh(new K.Plan(9.6, 3.2), new K.Basic({ map: t })); m.position.set(-67.5, 23.7, -426.03); m.rotation.y = PI; m.userData.b = 0; m.userData.mcReal = 1; O.racine.add(m); decor.push(m);
  }
  function mcible(b) { var f = new AE.Forge(), c = BASES[b].cible, i, k, N = 40, U = [0, 1, 0], C = [[14, 0xe8413a], [10.5, 0xfffaf0], [7, 0xe8413a], [3.5, 0xffd34d]]; C.forEach(function (q, j) { for (i = 0; i < N; i++) { var a = i / N * 2 * PI, e = (i + 1) / N * 2 * PI; k = .05 + j * .03; f.tri([0, k, 0], [cos(e) * q[0], k, sin(e) * q[0]], [cos(a) * q[0], k, sin(a) * q[0]], U, U, U, new K.Couleur(q[1])); } }); var m = f.maille(AE.propre(new K.Lambert({ vertexColors: true, side: 2 }))); m.position.set(c[0], 22, c[1]); m.userData.b = b; m.userData.loin = 1; O.racine.add(m); decor.push(m); }
  var LOOKS = [{ haut: 0xe85a4a, cheveux: 0x3a2412, chapeau: 'paille' }, { haut: 0x3a8ad0, cheveuxLongs: 1, cheveux: 0xe8b050 }, { haut: 0x4aa86a, barbe: 0x8a8c98, cheveux: 0x8a8c98 }, { haut: 0xf0c040, couettes: 1, cheveux: 0x1a1420, taille: .75 }, { haut: 0x7a5ac8, lunettes: 1, cheveux: 0x8a3a20 }];
  var CHEMINS = [[[-130, -450], [-90, -450], [-90, -440], [-105, -432]], [[-145, -420], [-105, -420], [-105, -438], [-140, -442]], [[-65, -421], [-75, -432], [-120, -433], [-75, -440]], [[-150, -450], [-175, -451], [-210, -451], [-160, -450]], [[-60, -449.5], [-20, -450], [-5, -450], [-50, -449.5]]];
  function gensQuiPassent() { var n = window.MCBasique ? 2 : touche() ? 3 : 5; for (var i = 0; i < n; i++) { var m = OC.perso(K, LOOKS[i]), q = CHEMINS[i][0]; K.Ln(m, [[.36, .5, .22, .5, .34, .25, COULS[i % 3]], [.06, .5, .06, .5, .82, .25, 0x3a3a46]]); m.traverse(function (o) { o.castShadow = false; }); O.racine.add(m); m.visible = false; voyageurs.push({ m: m, x: q[0], z: q[1], i: 1, c: CHEMINS[i], a: 0, p: 0 }); } }
  function marcher(dt) { voyageurs.forEach(function (v, j) { var d = hyp(v.x - P.pos.x, v.z - P.pos.z); v.m.visible = ici === 0 && d < 70 && !dansVol(); if (!v.m.visible) return; var q = v.c[v.i], ax = q[0] - v.x, az = q[1] - v.z, l = hyp(ax, az), va = v.p <= 0 && d > 1.6; if (v.p > 0) v.p -= dt; if (l < .3) { v.i = (v.i + 1) % v.c.length; v.p = 1 + al() * 4; } else if (va) { v.x += ax / l * 1.7 * dt; v.z += az / l * 1.7 * dt; v.a = Math.atan2(-ax, -az); } v.m.position.set(v.x, 22, v.z); var e = v.a - v.m.rotation.y; v.m.rotation.y += Math.atan2(sin(e), cos(e)) * min(1, dt * 6); OC.animer(v.m, T + j, va && l > .3, false); }); }
  // l'autre avion de la compagnie : il atterrit, se repose 25 secondes, puis repart
  function cacherV() { if (V) { V.model.visible = false; V.mode = 'porte'; V.repos = T + 35; } }
  function trafic(dt) {
    if (!V || window.MCBasique) return; var libre = ici === 0 && L.mode !== 'pilote'; if (!libre) { if (V.mode !== 'porte') cacherV(); return; }
    if (V.mode === 'porte') { if (T > (V.repos || 0) && !(dansVol() && L.base === 0) && !(L.mode === 'auto' && (L.vers === 0 || L.s < 700))) { V.escale = true; V.partir('escale', 0); AE.sur(V.X, 0, V.q); V.pos.set(V.q.x, V.q.y, V.q.z); V.yaw = V.q.yaw; V.speed = 42; V.attente = 0; V.model.visible = true; } return; }
    if (V.mode === 'pause') { V.attente += dt; if (V.attente > 25 && !(L.mode === 'auto' && L.s < 500)) { V.escale = false; V.partir('repart', 0, function () { V.model.visible = false; V.repos = T + 40; }); } }
    V.update(dt, null, false); V.model.visible = V.mode !== 'porte';
  }
  function decouverte() {
    if (!window.MCCine) return; MCCine.jouer({ id: 'aeroport', une: true, ancre: [-90, 24, -450], plans: [
      { de: { p: [-20, 62, -398], l: [-80, 24, -464], f: 52 }, a: { p: [-36, 44, -418], l: [-78, 25, -464], f: 48 }, duree: 4, titre: { titre: 'L\'AÉROPORT DES PLUMES', texte: 'Air Zibou : on vole tout doux', couleur: '#ffae1f' } },
      { de: { p: [-46, 27, -438], l: [-72, 26, -463], f: 50 }, a: { p: [-58, 25, -442], l: [-74, 26, -463], f: 46 }, duree: 3, texte: 'La Commandante Plume cherche quelqu\'un de courageux, devant l\'avion.' }] });
  }
  function ile() { MCCine.jouer({ id: 'ile-mangue', une: true, ancre: [395, 24, -1610], plans: [{ de: { p: [250, 70, -1530], l: [360, 22, -1610], f: 52 }, a: { p: [300, 52, -1548], l: [380, 23, -1612], f: 48 }, duree: 4, titre: { titre: 'L\'ÎLE MANGUE', texte: 'Du soleil, des palmiers, et une très grande cible', couleur: '#ffae1f' } }] }); }

  // ---------- 8. le module ----------
  function base(p) { var d = [0, 1].map(function (b) { var r = BASES[b].r; return hyp(max(r[0] - p.x, 0, p.x - r[2]), max(r[1] - p.z, 0, p.z - r[3])); }); base.d = min(d[0], d[1]); return d[0] < d[1] ? 0 : 1; }
  M.init = function (o) {
    O = o; K = O.K; G = O.game; P = G.player; css(); rayon = K.beam(0xffae1f, 30, .5); rayon.visible = false; O.racine.add(rayon);
    L = M.avion = new AE.Ligne(O); var tout = new K.Group(); L.model.children.slice().forEach(function (c) { tout.add(c); }); L.model.add(tout); L.tout = tout; L.interieur = AE.cabine(K); L.cockpit = AE.poste(K); L.model.add(L.interieur); L.model.add(L.cockpit);
    olive = OC.perso(K, { haut: R.PRUNE, bas: 0x3a1a5a, foulard: R.MANGUE, cheveux: 0xe8752a, chignon: 1, taille: .95 }); olive.position.set(.55, R.SOL, -9.6); olive.rotation.y = PI; olive.traverse(function (m) { m.castShadow = false; }); L.interieur.add(olive); G.vehicles.list.push(L);
    Object.defineProperty(L, 'passagers', { get: function () { return ami() ? [[.9, R.SOL + 1.1, R.RANG0 + 5 * R.PAS], [.9, R.SOL + 1.1, R.RANG0 + 6 * R.PAS], [-.9, R.SOL + 1.1, R.RANG0 + 6 * R.PAS]] : []; } });
    V = M.autre = new AE.Ligne(O); V.model.visible = false; V.repos = 4; voile = AE.voile(K); voile2 = AE.voile(K); O.racine.add(voile); O.racine.add(voile2);
    var ex = G.vehicles.exit; G.vehicles.exit = function (t) { if (P.vehicle !== L) return ex.apply(this, arguments); if (t === true) { var r = ex.call(this, true); if (!sortie) annuler(); return r; } agir(); };
    var uc = P.updateCamera; P.updateCamera = function (cam) { uc.apply(this, arguments); if (saut) { var k = saut.cam = min(1, (saut.cam || 0) + .02), a = P.yaw; cam.position.x += sin(a) * 11 * k; cam.position.z += cos(a) * 11 * k; cam.position.y += 3.6 * k; cam.updateMatrixWorld(); } };   // on recule pour voir toute la voile
    // les gens
    var U = { haut: R.PRUNE, bas: 0x2a1640, chapeau: 'marin', couleurChapeau: R.PRUNE, foulard: R.MANGUE, cheveux: 0xf0e0c0, chignon: 1 }, q = [{ x: -56, z: -452.5 }, { x: 416, z: -1604.5 }];
    plume = q.map(function (p, i) { return O.pnj({ id: 'ae-plume' + i, nom: 'Commandante Plume', ico: '🦉', col: '#54287c', pitch: 1.15, look: U, x: p.x, y: 22, z: p.z, yaw: i ? 0 : PI, marque: marque(i), parler: parler(i) }); });
    tatie = O.pnj({ id: 'ae-tatie', nom: 'Tatie Gravité', ico: '🪂', col: '#d2703b', pitch: 1.3, look: { haut: 0xff7a3a, rayures: 0xffe04a, chapeau: 'casque', couleurChapeau: 0xffd23b, lunettes: 1, cheveux: 0xd8d8e0, cheveuxLongs: 1 }, x: 378, y: 22, z: -1603.5, yaw: PI, marque: marque(2), parler: parler(2) });
    var i1 = 0, D1 = ['Une valise, ça se ferme AVANT de courir. J\'ai vu passer 11 pyjamas, ce matin.', 'Le vol pour Nulle-Part-les-Bains est annulé : personne ne sait où c\'est.', 'Hublot ou couloir ? Moi, je choisis toujours le chariot à desserts.']; gens.push(O.pnj({ id: 'ae-mirabelle', nom: 'Mirabelle', ico: '🎫', col: '#54287c', pitch: 1.3, look: { haut: R.MANGUE, foulard: R.PRUNE, cheveux: 0x8a3a20, couettes: 1 }, x: -117, y: 22, z: -433.5 + .2, yaw: PI, parler: function (n) { n.dire(D1[i1++ % 3]); } }));
    var i2 = 0, D2 = ['Ici la tour ! Je vois tout : les avions, les mouettes, et toi.', 'Quand la piste brille, c\'est moi qui ai passé le balai.', 'L\'autre avion se pose bientôt. Tu as vu comme il freine bien ?'], t = AE.PLAN.TOUR; gens.push(O.pnj({ id: 'ae-radar', nom: 'Monsieur Radar', ico: '📡', col: '#2f5a8a', pitch: .8, look: { haut: 0xf4f0e8, lunettes: 1, cheveux: 0x3a2412, moustache: 0x3a2412 }, x: t[0] + .5, y: AE.TOUR_H[0] + 1, z: t[1] + 2.5, yaw: 0, parler: function (n) { n.dire(D2[i2++ % 3]); } }));
    var fo = escaliers(), mat = AE.propre(new K.Lambert({ vertexColors: true })), g0 = fo.maille(mat, true); [0, 1].forEach(function (b) { [true, false].forEach(function (pi) { var p = pied(b, pi), m = new K.Mesh(g0.geometry, mat); m.castShadow = true; m.receiveShadow = true; m.userData.mcReal = 1; m.position.set(p.x, 22, p.z - 3.3); m.userData.b = b; O.racine.add(m); decor.push(m); echelles.push({ m: m, b: b, z: p.z - 3.3, k: 1 }); }); });
    VAL.forEach(function (v, i) { var g = new K.Group(), c = COULS[i]; K.Ln(g, [[.9, .7, .36, 0, .5, 0, c], [.94, .1, .4, 0, .5, 0, 0xfffaf0], [.3, .14, .08, 0, .94, 0, 0x3a3a46], [.14, .18, .14, -.3, .08, 0, 0x2a2638], [.14, .18, .14, .3, .08, 0, 0x2a2638], [.12, .12, .05, -.18, .66, .2, 0xffffff], [.12, .12, .05, .18, .66, .2, 0xffffff], [.06, .07, .05, -.18, .65, .23, 0x14101c], [.06, .07, .05, .18, .65, .23, 0x14101c]]); var r = K.beam(0xffae1f, 16, .4); r.position.y += 0; g.add(r); g.position.set(v.x, v.y, v.z); g.visible = false; O.racine.add(g); valises.push(g); });
    panneaux(); tableau(); mcible(0); mcible(1); gensQuiPassent(); decor.forEach(function (m) { m.visible = false; });
    if (OC.voyages && OC.voyages.L) { OC.voyages.L.push({ id: 'aero-plumes', ico: '✈️', nom: NOMS[0], x: -105, z: -450, r: 60, at: [-34, 22, -451.5], yaw: PI / 2 }); OC.voyages.L.push({ id: 'aero-mangue', ico: '🥭', nom: 'L\'Île Mangue', x: 380, z: -1600, r: 60, at: [396, 22, -1600], yaw: 0 }); }
  };
  function ami() { var d = G.duo; return d && d.actif && d.actif() && d.ami && d.ami.vehLocal === L; }
  function passagerDuo() { var d = G.duo; return !!(d && d.passager && d.passager() === L); }
  function escalier(b) {   // au pied des escaliers, quand l'avion est garé ici
    if (L.mode !== 'porte' || L.base !== b || ami() || P.vehicle || saut || attente) return; var n = S().n, d = pied(b, true), r = pied(b, false);
    if (O.pres(r.x, 22, r.z, 2.6) && n < 2) { if (O.pressE('monter à bord 🎫')) O.toast('🎫 Il te faut un billet ! ' + (n ? 'Retrouve d\'abord les 3 valises.' : 'Parle à la Commandante Plume, près de l\'avion.'), '#ffd0a0', true); }
    else if (O.pres(r.x, 22, r.z, 2.6)) { var sa = b === 1 && n === 4; if (O.pressE(sa ? 'monter pour sauter en parachute 🪂' : 'prendre l\'avion pour ' + (b ? 'l\'aéroport des Plumes' : 'l\'Île Mangue') + ' 🎫')) embarquer(b, sa ? 'saut' : 'vol'); }
    else if (O.pres(d.x, 22, d.z, 2.6)) { var ok = n >= FIN || n === 6 && b === 1 || n === 8 && b === 0; if (O.pressE('piloter l\'avion 🧑‍✈️')) { if (ok) piloter(b); else O.toast(n >= 6 ? '🧑‍✈️ Ton vol de pilote part de : ' + NOMS[n === 6 || n === 9 ? 1 : 0] + '. Prends l\'escalier de derrière !' : '🧑‍✈️ Cet escalier est réservé aux pilotes. Bientôt, ce sera toi !', '#ffd0a0', true); } }
    // après la licence : la perche de Tatie, pour sauter quand on veut
    if (b === 1 && n > 4 && n !== 6 && O.pres(tatie.x - 5, 22, tatie.z, 2.2) && O.pressE('sauter encore en parachute 🪂')) embarquer(1, 'saut');
  }
  function enVol(dt) {   // assis ou debout dans la cabine, ou aux commandes
    var inp = G.input; if (inp.hit('KeyV') || touche() && inp.mouse.leftPressed) { L.ext = !L.ext; L.regard.yaw = L.regard.pitch = 0; L._cam = 0; } if (L.mode === 'pilote') { if (A) suivre(dt); return; }
    var X = L.X, a = A, f = L.mode === 'auto' ? L.s / X.L : 0, c = L.cab, t = touche(); if (!a) return; S().volT = a.vers;
    if (inp.down('Space') && L.mode === 'auto' && !L.attend) L.auto(dt * (REG.VITE - 1)); if (L.s > 8) L.attend = null;
    // les annonces du vol
    var D = a.type === 'saut' ? [] : [[.13, '🦉 Commandante Plume', 'Et voilà, on vole ! Vous pouvez vous lever. ' + (nkp() < 4 ? '4 passagers ont faim : ils lèvent la main !' : '')], [.42, '🦉 Commandante Plume', a.de ? 'À gauche, la mer. À droite, la mer. Derrière, la mer aussi.' : 'Regardez en bas : on voit toute la ville, et même votre maison !'], [.72, '🦉 Commandante Plume', 'On descend bientôt. Relevez vos tablettes, et réveillez votre voisin.'], [.9, '🦉 Commandante Plume', 'Et hop, on se pose... tout doux.']]; if (a.dit < D.length && f > D[a.dit][0]) { annonce(D[a.dit][1], D[a.dit][2]); a.dit++; }
    if (a.type === 'saut') { var C = BASES[L.vers].cible, d = hyp(L.pos.x - C[0], L.pos.z - C[1]), o = L.pos.y > 120 && d < REG.PORTE; if (o && !a.ouvre) { O.son('gate'); O.toast('🚪 LA PORTE EST OUVERTE ! Va au fond de l\'avion et saute !', '#8affa0', true); } a.ouvre = o; a.d = d; }
    var v = L.interieur.userData.leves, serv = plateaux() && f > .1 && f < .9; v.forEach(function (q, i) { q.g.visible = plateaux() && !prisPl(i); q.g.rotation.z = sin(T * 6 + i) * .22; }); if (!L.ext && tic % 2) OC.animer(olive, T, false, false);
    var q = L.ext ? null : action(), j = '🏔️ <b>' + max(0, Math.round((L.pos.y - 22) * 10)) + '</b> m &nbsp; <span style="opacity:.8">' + (t ? '' : 'Espace : aller plus vite · V : vue dehors') + '</span>';
    var h = L.ext ? '' : q ? touchE(q.t) : !c.assis && a.type === 'saut' ? a.ouvre ? 'Cours au fond de l\'avion ! ⬇' : 'On monte... La porte du fond s\'ouvre bientôt' : serv && nkp() < 4 ? 'Passagers servis : ' + nkp() + ' / 4. Cherche les mains levées !' : ''; if (c.assis && serv && nkp() < 4 && !L.ext) h = touchE('se lever et servir les passagers'); montre(j, h);
  }
  M.update = function (dt) {
    T += dt; tic++; var s = S(), p = P.pos, b = base(p), d = base.d, n = s.n; if (!charge) { charge = true; if (s.volT >= 0 && !P.vehicle) { var v = s.volT; s.volT = -1; if (p.y > 26 || OC.eau(p.x, p.y + .2, p.z) || d > 20) { L.garer(v); var q0 = pied(v, false); poserJoueur(q0.x - 2, 22, q0.z + 2, PI); return; } } }
    if (n !== cur) changer(n); var vol = dansVol(), duo = ami(), pd = passagerDuo();
    L.enterR = duo ? 17 : .01; L.interieur.visible = vol ? L.interieur.visible : pd; if (!vol) L.cockpit.visible = false; L.tout.visible = vol || d < 420 || L.mode === 'auto' && O.dist(L.pos.x, L.pos.z) < 420; if (L.tout.visible && vol && !L.ext && L.role === 'pilote') { L.tout.visible = true; L.tout.children[0].visible = false; } else L.tout.children[0].visible = !(vol && !L.ext);
    if (M.pd && !pd && !P.vehicle && !P.onGround && p.y > 45 && !saut) { A = null; sauter(1); } M.pd = pd;   // un ami passager qui quitte l'avion en plein ciel a toujours un parachute
    ici = d < REG.LOIN ? b : -1; if (tic % 10 === 0) { decor.forEach(function (m) { m.visible = m.userData.b === ici && (m.userData.loin || O.dist(m.position.x, m.position.z) < 200); }); gens[0].visible = O.dist(-117, -433) < 45; gens[1].visible = O.dist(-30, -437) < 60; tatie.visible = plume[1].visible = ici === 1; plume[0].visible = ici === 0; }
    trafic(dt); marcher(dt); echelles.forEach(function (e) { var la = L.mode === 'porte' && L.base === e.b && !duo; e.k += ((la ? 1 : 0) - e.k) * min(1, dt * 3); if (!e.m.visible) { e.k = la ? 1 : 0; } e.m.scale.y = .3 + .7 * e.k; e.m.position.z = e.z + 8.5 * (1 - e.k); });
    if (saut) { tomber(dt); if (saut) { montre('🏔️ <b>' + max(0, Math.round(saut.h * 10)) + '</b> m &nbsp; 🎯 <b>' + Math.round(saut.d) + '</b> m', saut.voile ? '🪂 Parachute ouvert ! Vise le milieu de la cible' : 'Dirige-toi vers la cible &nbsp; ' + touchE2()); var C = saut.c; vise(saut.libre ? null : { x: C[0], y: 22, z: C[1] }); } bandeau(''); return; }
    if (vol) { enVol(dt); vise(null); bandeau(''); return; } montre('', '');
    copain(); if (duo && !pd && !P.vehicle && L.pos.y < 23 && hyp(p.x - L.pos.x, p.z - L.pos.z) < 18) montre('', touchE('monter avec ton ami ✈️')); else if (pd && L.pos.y > 30) montre('', touchE('sauter en parachute 🪂'));
    if (ici < 0) { vise(null); bandeau(''); return; }
    // l'avion attend toujours là où est le joueur
    if (L.mode === 'porte' && !duo && !pd && (L.base !== b || hyp(L.pos.x - L.porte().x, L.pos.z - L.porte().z) > 3)) L.garer(b);
    if (L.mode === 'pilote' && !duo) L.garer(b);
    if (b === 0 && d < 70 && !s.bonjour && !M.dit && !P.vehicle && O.I.mode === 'playing' && O.talk <= 0) { M.dit = 1; decouverte(); }
    var e = ETAPES[n]; if (n === 1 && b === 0) VAL.forEach(function (v, i) { if (!s.k['v' + i]) { valises[i].rotation.y = T; if (O.pres(v.x, v.y, v.z, 2.2) && !P.vehicle) { s.k['v' + i] = 1; valises[i].visible = false; O.son('pickup'); O.eclat(v.x, 23, v.z, COULS, 24); O.toast('🧳 Valise attrapée ! ' + ['Elle est pleine de chaussettes.', 'Elle ronfle, celle-là.', 'Elle sent la mangue.'][i], '#ffe2a8', true); O.sauver(); } } else valises[i].visible = false; }); if (e && e.pas && b === e.base) e.pas(); if (S().n !== n) return;
    escalier(b); if (b === 0 || b === 1) tour(b);
    var zone = d < 12, t = null, q = null; if (e) { if (e.base !== b) { t = 'La suite t\'attend : <b>' + NOMS[e.base] + '</b>. Prends l\'avion, escalier de derrière'; q = n >= 2 ? pied(b, false) : null; } else if (e.dit) { var w = e.qui === 2 ? tatie : plume[e.qui]; q = s.bonjour || n ? w : null; t = n ? 'Va parler à ' + (e.qui === 2 ? '' : 'la ') + '<b>' + w.nom + '</b>' : d < 1 ? 'Parle à la <b>Commandante Plume</b>, près de l\'avion' : null; if (!n && d < 1) q = w; } else { t = e.txt(); q = n === 1 ? null : e.but(); } }
    vise(zone && q && O.dist(q.x, q.z) > 5 ? q : null); if (tic % 6 === 0) bandeau(zone && t ? t : '');
  };
  function touchE2() { return (touche() ? 'Saut' : '<b>Espace</b>') + ' : ouvrir le parachute'; }
  function tour(b) { var t = AE.PLAN.TOUR, x = t[0] + BASES[b].DX + .5, z = t[1] + BASES[b].DZ, h = AE.TOUR_H[b]; if (P.vehicle) return; if (O.pres(x, 22, z + 3.5, 2.4) && O.pressE('monter en haut de la tour 📡')) fondu(function () { poserJoueur(x - 2.5, h + 1, z + 1.5, 0); }); else if (p2(x, h + 1, z - 2) && O.pressE('redescendre de la tour ⬇')) fondu(function () { poserJoueur(x, 22, z + 6, PI); }); }
  function p2(x, y, z) { return O.pres(x, y, z, 1.9, 2); }
  function copain() {   // à deux : on voit aussi le parachute de l'ami
    var d = G.duo, a = d && d.actif && d.actif() && d.ami, o = false; if (a && ici >= 0 && a.visible && !a.vehLocal) { var vy = (a.y - (M.ay == null ? a.y : M.ay)) / (1 / 60); M.avy = (M.avy || 0) * .94 + vy * .06; M.ay = a.y; o = M.avy < -2.5 && M.avy > -9 && a.y > 26; if (o) { voile2.position.set(a.x, a.y, a.z); voile2.rotation.y = a.yaw; } } else { M.ay = null; M.avy = 0; } voile2.visible = o;
  }
  M.sync = function () { if (O && cur >= 0 && S().n !== cur) changer(S().n); };
  M.outils = { ETAPES: ETAPES, embarquer: embarquer, piloter: piloter, sauter: sauter, agir: agir, pied: pied, fondu: fondu, get A() { return A; }, get saut() { return saut; }, get anneaux() { return anneaux; }, get L() { return L; }, get V() { return V; }, get base() { return ici; }, action: action };
  AE.occupe = function () { return !!P && (dansVol() || !!saut); };
  OC.aeroport = M; OC.module(M);
  // la grande carte (jeu-carte-navigation) : sans effet tant que carte.js n'est pas chargé
  (window.MCCarteAjouts = window.MCCarteAjouts || []).push(function (C) {
    function n() { return S() ? S().n : 0; } function et(a, z) { return function () { var k = n(); return k >= z ? 3 : k < a ? 0 : k === a && !S().bonjour ? 1 : 2; }; }
    function ou() { var e = ETAPES[n()]; if (!e) return pied(0, true); if (e.dit) return e.qui === 2 ? { x: tatie.x, y: 22, z: tatie.z } : { x: plume[e.qui].x, y: 22, z: plume[e.qui].z }; return e.but() || pied(e.base, false); }
    C.lieu({ id: 'aero-plumes', ico: '✈️', nom: NOMS[0], x: -105, z: -450, y: 22, genre: 'lieu', etage: 'bas', r: 60 }); C.lieu({ id: 'aero-mangue', ico: '🥭', nom: 'L\'Île Mangue', x: 385, z: -1600, y: 22, genre: 'lieu', etage: 'bas', r: 70, si: function () { return n() > 2; } });
    [['vol', '🎫', 'Premier vol avec Air Zibou', '180 pièces', 0, 3, 'Trouve les 3 valises, puis prends l\'avion'], ['saut', '🪂', 'Le saut en parachute', '200 pièces', 3, 5, 'Saute de l\'avion et vise la cible de l\'Île Mangue'], ['pilote', '🧑‍✈️', 'Pilote de ligne', '1000 pièces', 5, FIN, 'Pilote le Grand Zibou et obtiens ta licence']].forEach(function (q) {
      C.quete({ id: 'aero-' + q[0], ico: q[1], nom: q[2], gain: q[3], etat: et(q[4], q[5]), quoi: function () { return q[6]; }, ou: ou, combien: function () { var k = n(); return max(0, min(k, q[5]) - q[4]) + ' / ' + (q[5] - q[4]); } }); });
  });
})();
