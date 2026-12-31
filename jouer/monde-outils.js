/* MEGA CHOOPS - Outils communs des mondes du futur (Néo-Choops et la Simulation), décembre 2026
   window.MCFut : missions par étapes, dialogues, choix, cinématiques, tours en verre, robots, voitures volantes.
   Se charge après mondes.js et avant monde-futur.js / monde-simulation.js.

   Une mission : { id, ic, t, duo: ['rôle 1', 'rôle 2'], etapes: [ ... ], gagne: { t, x, sub, n, fin: function (O, q) {} } }
   Une étape   : { aide, cible, qui: 'id du personnage à qui parler', dit: ['ligne 1', ...], choix, va: { x, y, z, r }, cine: function (O, q) { return plans; },
                   debut(O, q), update(dt, O, q), fin(O, q), progres(O, q), parle(n, O, q), ko(O, q) }
   Avancement (partagé en duo, ne fait que grandir) : s.m = missions finies, s['e' + i] = étape de la mission i, s['a' + i + '_' + k] = 1 pour chaque chose faite. */
(function () {
  'use strict';
  var F = window.MCFut = { version: 1 }, sin = Math.sin, cos = Math.cos, abs = Math.abs, hyp = Math.hypot, min = Math.min, max = Math.max, bas = Math.floor, PI = Math.PI;
  var G = null, pose = false, ui = {}, dia = null, chx = null, cin = null;
  F.h1 = function (a, b) { var t = sin(a * 127.1 + (b || 0) * 311.7) * 43758.5453; return t - bas(t); };
  F.lisse = function (k) { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };

  /* ---------- l'interface : choix, cinéma, effets d'écran ---------- */
  function el(id, p) { var d = document.createElement('div'); d.id = id; (p || document.body).appendChild(d); return d; }
  function interfaceF() {
    if (ui.choix || typeof document === 'undefined') return;
    var st = document.createElement('style');
    st.textContent = '#fut-choix{position:fixed;left:50%;bottom:16vh;transform:translateX(-50%);z-index:45;width:min(620px,88vw);background:rgba(18,16,46,.94);border:3px solid #7fe0ff;border-radius:18px;padding:16px 18px;color:#fff;font-family:var(--text,Nunito,system-ui);display:none;box-sizing:border-box}#fut-choix.on{display:block}#fut-choix b{display:block;font:400 20px/1.25 var(--title,Lilita One,system-ui);color:#7fe0ff;margin-bottom:4px}#fut-choix p{margin:0 0 12px;font-weight:700;font-size:18px;line-height:1.35}#fut-choix button{display:flex;gap:10px;align-items:center;width:100%;margin-top:8px;padding:10px 14px;border:2px solid rgba(255,255,255,.35);border-radius:12px;background:rgba(255,255,255,.1);color:#fff;font:800 17px/1.25 var(--text,Nunito,system-ui);text-align:left;min-height:44px;cursor:pointer}#fut-choix button:hover{background:rgba(127,224,255,.25)}#fut-choix kbd{background:#fff;color:#12102e;border-radius:7px;padding:2px 9px;font:900 16px var(--text,system-ui)}' +
      '#fut-cine{position:fixed;inset:0;z-index:60;pointer-events:none;opacity:0;transition:opacity .35s}#fut-cine.on{opacity:1}#fut-cine:before,#fut-cine:after{content:"";position:absolute;left:0;right:0;height:0;background:#000;transition:height .5s}#fut-cine:before{top:0}#fut-cine:after{bottom:0}#fut-cine.on:before,#fut-cine.on:after{height:11vh}#fut-cine p{position:absolute;left:50%;bottom:calc(11vh + 18px);transform:translateX(-50%);margin:0;width:min(880px,90vw);text-align:center;color:#fff;font:800 clamp(17px,2.4vw,27px)/1.3 var(--text,Nunito,system-ui);text-shadow:0 2px 6px #000,0 0 14px #000}#fut-cine span{position:absolute;right:18px;bottom:3.6vh;color:#cfd6ea;font:700 14px var(--text,system-ui);z-index:2}#fut-cine.on{pointer-events:auto}body.fut-film #hud,body.fut-film #tc,body.fut-film #oc-info{opacity:0!important}' +
      '#fut-voile{position:fixed;inset:0;z-index:40;pointer-events:none;opacity:0}';
    document.head.appendChild(st);
    ui.choix = el('fut-choix'); ui.cine = el('fut-cine'); ui.cine.innerHTML = '<p></p><span></span>'; ui.voile = el('fut-voile');
    ui.cine.addEventListener('pointerdown', function () { if (cin && !cin.commun && cin.t > 1) cin.saute = true; });
    window.addEventListener('keydown', function (e) {
      if (chx) { var n = /^(?:Digit|Numpad)([1-4])$/.exec(e.code); if (n && chx.r[n[1] - 1]) { e.preventDefault(); e.stopImmediatePropagation(); repondre(n[1] - 1); } return; }
      if (cin && !cin.commun && cin.t > 1 && (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); cin.saute = true; }
    }, true);
  }
  // un voile de couleur sur l'écran : F.voile('#0f0', .4, 1.2) puis il s'efface
  F.voile = function (couleur, force, duree) { if (!ui.voile) return; ui.voile.style.background = couleur; F._v = { f: force, t: 0, d: duree || 1 }; };

  /* ---------- choix ---------- */
  // F.choix(O, personnage, question, ['réponse 1', ...], function (i) {})
  F.choix = function (O, n, q, r, cb) {
    interfaceF(); O.finDire(); chx = { r: r, cb: cb, O: O, n: n }; var c = ui.choix, tx = O.K.tx || function (t) { return t; }; c.innerHTML = '';
    var b = document.createElement('b'), p = document.createElement('p'); b.textContent = (n && n.ico || '') + ' ' + (n && n.nom || ''); p.textContent = tx(q); c.append(b, p);
    r.forEach(function (t, i) { var k = document.createElement('button'), kb = document.createElement('kbd'), s = document.createElement('span'); kb.textContent = i + 1; s.textContent = tx(t); k.append(kb, s); k.addEventListener('pointerdown', function (e) { e.preventDefault(); e.stopPropagation(); repondre(i); }); c.append(k); });
    c.classList.add('on'); if (n) { n.talkT = 2; O.son('villager', { pitch: n.pitch || 1 }); }
  };
  function repondre(i) { var c = chx; if (!c) return; chx = null; ui.choix.classList.remove('on'); c.O.son('click'); try { c.cb(i); } catch (e) { console.error('fut choix', e); } }
  F.repondre = repondre; F.enChoix = function () { return chx; };
  F.fermer = function () { if (chx) { chx = null; ui.choix.classList.remove('on'); } dia = null; if (cin) finCine(true); };

  /* ---------- dialogues à plusieurs lignes : [E] pour la suite, sinon ça avance tout seul ---------- */
  F.dialogue = function (O, n, lignes, fin) { dia = { O: O, n: n, L: lignes, i: -1, fin: fin, t: 0 }; suivante(); };
  function suivante() { var d = dia; if (!d) return; d.i++; if (d.i >= d.L.length) { dia = null; d.O.finDire(); if (d.fin) try { d.fin(); } catch (e) { console.error('fut dialogue', e); } return; } var l = d.L[d.i], n = d.n; if (l && l.n) { n = l.n; l = l.t; } d.t = max(2.6, l.length * .062); d.O.dire(n, l, d.t + .5); }
  F.enDialogue = function () { return !!dia; };

  /* ---------- cinématiques : F.cine(O, [{ d: 3, de: [x,y,z], a: [x,y,z], vise: [x,y,z], viseA: [x,y,z], txt, son, fx: function (k, dt) {}, debut: function () {} }], fin) ---------- */
  // utilise l'outil commun (cine.js) s'il est là ; sinon, la petite caméra d'ici
  F.cine = function (O, plans, fin, o) {
    interfaceF(); F.fermer(); O.finDire(); var p = O.game.player, v = p.vehicle, C = window.MCCine;
    if (C && C.jouer && !F.simple) {
      var c = cin = { commun: true, P: plans, O: O, fin: fin }, ap = function (q) { if (q.fini) try { q.fini(); } catch (e) { console.error('fut cine', e); } };
      C.jouer(Object.assign({ id: 'fut-' + (F.nCine = (F.nCine || 0) + 1), priorite: true, entiere: true, heros: true, ancre: plans[0].vise, plans: plans.map(function (q) {
        return { de: { p: q.de, l: q.vise, f: q.f || 60 }, a: { p: q.a || q.de, l: q.viseA || q.vise, f: q.fA || q.f || 60 }, duree: q.d, doux: q.lin ? 'lin' : 'doux', texte: q.txt, qui: q.qui, titre: q.titre, effet: q.effet, mur: false, heros: q.heros, debut: function (S) { if (q.son) O.son(q.son); if (q.debut) q.debut(C.FX, C, S); }, image: function (k, dt) { if (F.vie) F.vie(dt, O); if (q.fx) q.fx(k, dt, C.FX, C); } };
      }), fin: function () { if (cin === c) cin = null; plans.forEach(ap); p.invuln = 1.5; if (fin && !c.coupe) fin(); } }, o || {})); return;
    }
    cin = { O: O, P: plans, i: -1, t: 0, tp: 0, fin: fin, v: v, x: p.pos.x, y: p.pos.y, z: p.pos.z, pos: new O.K.V3(), vise: new O.K.V3() }; if (v) { cin.vx = v.pos.x; cin.vy = v.pos.y; cin.vz = v.pos.z; }
    document.body.classList.add('fut-film'); ui.cine.classList.add('on'); ui.cine.querySelector('span').textContent = document.documentElement.classList.contains('touch') ? 'Touche pour passer' : 'Espace pour passer'; plan(0);
  };
  F.enCine = function () { return !!cin; };
  function plan(i) { var c = cin, q; c.i = i; c.tp = 0; q = c.P[i]; if (!q) return finCine(); ui.cine.querySelector('p').textContent = q.txt ? (c.O.K.tx ? c.O.K.tx(q.txt) : q.txt) : ''; if (q.son) c.O.son(q.son); if (q.debut) q.debut(); }
  function finCine(coupe) { var c = cin; if (!c) return; if (c.commun) { if (coupe) c.coupe = true; cin = null; return; } cin = null; document.body.classList.remove('fut-film'); ui.cine.classList.remove('on'); c.O.game.player.invuln = 1.5; c.P.forEach(function (q) { if (q.fini) try { q.fini(); } catch (e) { console.error('fut cine', e); } }); if (c.fin && !coupe) c.fin(); }
  function ticCine(dt) {
    if (cin.commun) return; var c = cin, q = c.P[c.i], p = c.O.game.player, L = F.lisse; c.t += dt; c.tp += dt; if (c.saute) { finCine(); return; }
    if (c.v && p.vehicle === c.v) { c.v.pos.set(c.vx, c.vy, c.vz); if (c.v.vel) c.v.vel.set(0, 0, 0); } else { p.pos.set(c.x, c.y, c.z); p.vel.set(0, 0, 0); } p.invuln = 1; p.cd = .3;
    var k = min(1, c.tp / q.d), e = q.lin ? k : L(k), a = q.a || q.de, w = q.viseA || q.vise;
    c.pos.set(q.de[0] + (a[0] - q.de[0]) * e, q.de[1] + (a[1] - q.de[1]) * e, q.de[2] + (a[2] - q.de[2]) * e); c.vise.set(q.vise[0] + (w[0] - q.vise[0]) * e, q.vise[1] + (w[1] - q.vise[1]) * e, q.vise[2] + (w[2] - q.vise[2]) * e);
    c.sec = q.secousse || 0; if (q.fx) try { q.fx(k, dt); } catch (er) { console.error('fut cine fx', er); } if (c.tp >= q.d && cin === c) plan(c.i + 1);
  }
  function camCine(cam) { var c = cin; cam.position.copy(c.pos); if (c.sec) { cam.position.x += (Math.random() - .5) * c.sec; cam.position.y += (Math.random() - .5) * c.sec; } cam.up.set(0, 1, 0); if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); } cam.lookAt(c.vise); }
  function installer(O) {
    interfaceF(); G = O.game; if (pose) return; pose = true; var P = G.player, u0 = P.updateCamera;
    P.updateCamera = function (cam, dt) { if (cin && cin.tp > 0) return camCine(cam); return u0.call(this, cam, dt); };
  }
  // la caméra d'un véhicule laisse la place au film
  function camVehicule() { var v = G.player.vehicle; if (!v || v.camFut || !v.camera) return; v.camFut = true; var c0 = v.camera; v.camera = function (cam, dt) { if (cin && cin.tp > 0) return camCine(cam); return c0.call(this, cam, dt); }; }

  function tic(dt, O) {
    if (F._v && ui.voile) { var w = F._v; w.t += dt; ui.voile.style.opacity = max(0, w.f * (1 - w.t / w.d)); if (w.t >= w.d) { ui.voile.style.opacity = 0; F._v = null; } }
    camVehicule(); if (cin) ticCine(dt);
    if (dia) { dia.t -= dt; var d = dia, p = O.game.player.pos; if (d.n && d.n.x != null && !d.L[d.i].n && hyp(p.x - d.n.x, p.z - d.n.z) > 16) { dia = null; O.finDire(); } else if (d.t <= 0 || (d.t < 60 && O.pressE('la suite'))) suivante(); }
    if (chx) { var q = O.game.player.pos; if (chx.n && chx.n.x != null && hyp(q.x - chx.n.x, q.z - chx.n.z) > 14) { chx = null; ui.choix.classList.remove('on'); } }
  }

  /* ---------- le moteur des missions ---------- */
  F.missions = function (monde, L) {
    var M = {
      id: 'missions', L: L, etat: function () { return { m: 0 }; },
      init: function (O) { installer(O); F.fermer(); this.O = O; F.M = this; this.cour = null; O.persos = O.persos || {}; },
      ko: function (O) { var q = this.cour; F.fermer(); if (!q) return; var e = q.et; if (e && e.ko) e.ko(O, q); else if (e) { q.nettoie(); q.e = -1; } },
      fin: function (O) { F.fermer(); if (this.cour) this.cour.nettoie(); this.cour = null; O.bandeau(''); },
      update: function (dt, O) {
        tic(dt, O); var s = this.s, q = this.cour, i = s.m; if (q && q.i !== i) { q.nettoie(); q = this.cour = null; } if (i >= L.length || (cin && !(q && q.et && q.et.enCine))) return;
        if (!q) q = this.cour = new Q(O, this, L[i], i); var e = s['e' + i] || 0;
        if (e >= L[i].etapes.length) { this.finir(q); return; }
        if (q.e !== e) { q.nettoie(); q.e = e; q.et = L[i].etapes[e]; q.mem = {}; q.t = 0; var et = q.et; if (et.debut) et.debut(O, q); if (et.bip) F.dialogue(O, O.persos.bip, typeof et.bip === 'function' ? et.bip(O, q) : et.bip, function () { q.suite(e); }); if (et.cine) F.cine(O, et.cine(O, q), function () { q.suite(e); }); O.sync(); return; }
        q.t += dt; var c = q.et; if (cin) return; if (c.va) { var v = typeof c.va === 'function' ? c.va(O, q) : c.va; if (O.pres(v.x, v.y, v.z, v.r || 5, v.h || 5)) { q.suite(); return; } } if (c.update) c.update(dt, O, q);
      },
      finir: function (q) {
        var d = q.d, g = d.gagne || {}, O = q.O; q.nettoie(); if (this.s.m > q.i) { this.cour = null; return; } this.s.m = q.i + 1; this.cour = null; O.soigner(); if (g.fin) g.fin(O, q);
        O.bravo({ title: g.t || d.t, text: g.x || '', sub: g.sub || '', color: g.c || '#7fe0ff' }, g.n == null ? 60 : g.n, d.t);
      },
      mission: function (O) {
        var i = this.s.m, d = L[i], q = this.cour; if (!d) return null; if (!q || q.i !== i || !q.et) return { id: d.id, icone: d.ic, titre: d.t, n: i + 1, total: L.length }; var e = q.et, a = e.aide, c = e.cible, n;
        if (typeof a === 'function') a = a(O, q); if (typeof c === 'function') c = c(O, q); if (!c && e.qui && (n = O.persos[e.qui])) { c = { x: n.x, y: n.y, z: n.z }; if (!a) a = 'Va parler à ' + n.nom + '.'; } if (!c && e.va) c = typeof e.va === 'function' ? e.va(O, q) : e.va;
        if (d.duo && G.duo && G.duo.ami && a) a += ' À 2 : ' + d.duo[0] + ', ' + d.duo[1] + '.';
        return { id: d.id, icone: d.ic, titre: d.t, aide: a || '', cible: c || null, n: i + 1, total: L.length, progres: e.progres ? e.progres(O, q) : '' };
      }
    };
    return M;
  };
  function Q(O, M, d, i) { this.O = O; this.M = M; this.d = d; this.i = i; this.e = -1; this.et = null; this.mem = {}; this.t = 0; this.T = { o: [], e: [], b: [], n: [], v: [] }; }
  var R = Q.prototype;
  R.suite = function (e) { var s = this.M.s, k = 'e' + this.i, c = s[k] || 0; if (e != null && c !== e) return; if (this.e !== c) return; if (this.et && this.et.fin) this.et.fin(this.O, this); s[k] = c + 1; this.O.bandeau(''); this.O.sync(); if (this.et && !this.et.muet && s[k] < this.d.etapes.length) this.O.son('correct'); this.O.sauver(); };
  R.met = function (k) { this.M.s['a' + this.i + '_' + k] = 1; this.O.sync(); };
  R.a = function (k) { return !!this.M.s['a' + this.i + '_' + k]; };
  R.compte = function (n, pre) { var c = 0; for (var k = 0; k < n; k++) if (this.a((pre || '') + k)) c++; return c; };
  // tout ce qui est créé par ces fonctions disparaît à la fin de l'étape
  R.temp = function (o3) { this.O.racine.add(o3); this.T.o.push(o3); return o3; };
  R.ennemi = function (d) { var e = this.O.ennemi(d); this.T.e.push(e); return e; };
  R.monstre = function (t, d) { var e = this.O.monstre(t, d); if (e) this.T.e.push(e); return e; };
  R.objet = function (d) { var o = this.O.objet(d); this.T.b.push(o); return o; };
  R.pnj = function (d) { var n = F.perso(this.O, d, true); this.T.n.push(n); return n; };
  R.vehicule = function (v) { this.O.vehicule(v); this.T.v.push(v); return v; };
  R.vivants = function () { return this.T.e.filter(function (e) { return !e.dead; }); };
  R.nettoie = function () {
    var O = this.O, T = this.T, V = G.vehicles; T.o.forEach(function (o) { if (o.parent) o.parent.remove(o); }); T.e.forEach(function (e) { if (!e.dead) { try { e.die(true); } catch (x) { } e.dead = true; } var i = G.enemies.list.indexOf(e); if (i >= 0) G.enemies.list.splice(i, 1); if (G.enemies.boss === e) { G.enemies.boss = null; O.K.emit('hud:boss', { hide: true }); } if (e.model && e.model.parent) e.model.parent.remove(e.model); });
    T.b.forEach(function (o) { O.racine.remove(o.g); var i = O.objets.indexOf(o); if (i >= 0) O.objets.splice(i, 1); }); T.n.forEach(function (n) { F.retirePerso(O, n); });
    T.v.forEach(function (v) { if (G.player.vehicle === v) V.exit(true); var i = V.list.indexOf(v); if (i >= 0) V.list.splice(i, 1); if (v.model.parent) v.model.parent.remove(v.model); });
    this.T = { o: [], e: [], b: [], n: [], v: [] };
  };

  /* ---------- les personnages : ils savent où en est l'histoire ---------- */
  F.perso = function (O, d, temporaire) {
    var par = d.parler, n;
    n = O.pnj(Object.assign({}, d, {
      marque: function (n, O2) { var q = F.M && F.M.cour, e = q && q.et; return e && e.qui === d.id ? (e.marque || '!') : d.marque ? d.marque(n, O2) : null; },
      parler: function (n, O2) {
        if (chx || cin) return; if (dia) { return; } var q = F.M && F.M.cour, e = q && q.et;
        if (e && e.qui === d.id) { if (e.parle) e.parle(n, O2, q); else if (e.dit) F.dialogue(O2, n, typeof e.dit === 'function' ? e.dit(O2, q) : e.dit, function () { if (e.choix) F.questions(O2, n, e.choix, function () { q.suite(); }); else q.suite(); }); return; }
        if (par) return par(n, O2, q); var L = d.bla || ['Bzzt ! Bonjour, petit Choops.']; if (typeof L === 'function') L = L(O2); n.nB = (n.nB == null ? 0 : n.nB + 1) % L.length; n.dire(L[n.nB]);
      }
    }));
    (O.persos || (O.persos = {}))[d.id] = n; return n;
  };
  F.retirePerso = function (O, n) { var i = O.pnjs.indexOf(n); if (i >= 0) O.pnjs.splice(i, 1); O.racine.remove(n.m); O.racine.remove(n.mark); if (O.persos[n.id] === n) delete O.persos[n.id]; if (O.parle === n) O.finDire(); };
  // une suite de questions : [{ q, r: [...], ok: 0 (ou null : toutes bonnes), oui: 'réplique', non: 'réplique' }]
  F.questions = function (O, n, L, fin) {
    var i = 0; function une() { var d = L[i]; if (!d) return fin && fin(); F.choix(O, n, d.q, d.r, function (k) { var juste = d.ok == null || d.ok === k, rep = d.rep ? d.rep[k] : juste ? d.oui : d.non; O.son(juste ? 'correct' : 'wrong'); if (juste) i++; if (rep) F.dialogue(O, n, [rep], une); else une(); }); } une();
  };

  /* ---------- robots (devant = -z), animés comme les autres petits personnages ---------- */
  F.robot = function (K, o) {
    o = o || {}; var g = new K.Group(), r = new K.Group(), L = K.Ln, c = o.c || 0xe8eef4, c2 = o.c2 || 0x3a4660, oe = o.oeil || 0x5fe6ff, f = o.forme || 'fin', e = o.taille || 1, lL, lR, aL, aR, body, head; r.scale.setScalar(e); g.add(r);
    var pied = function (x, h) { return L(r, [[.12, h * .5, .12, 0, -h * .25, 0, c2], [.17, h * .3, .17, 0, -h * .55, 0, c], [.24, .1, .34, 0, -h + .05, -.04, c2]], x, h, 0); };
    var bras = function (x, y) { return L(r, [[.16, .16, .16, 0, 0, 0, c2], [.11, .3, .11, 0, -.2, 0, c], [.13, .2, .13, 0, -.42, 0, c2], [.05, .12, .05, -.05, -.56, 0, c], [.05, .12, .05, .05, -.56, 0, c]], x, y, 0); };
    if (f === 'rond') {
      body = L(r, [[.7, .5, .6, 0, .55, 0, c], [.6, .62, .52, 0, .55, 0, c], [.54, .5, .68, 0, .55, 0, c], [.74, .08, .64, 0, .5, 0, c2], [.2, .14, .04, 0, .42, -.35, o.badge || 0xffd34d]]);
      head = L(r, [[.5, .3, .46, 0, .16, 0, c], [.56, .22, .5, 0, .16, 0, c], [.44, .2, .04, 0, .17, -.26, 0x10162c], [.04, .2, .04, 0, .42, 0, c2], [.1, .1, .1, 0, .54, 0, 0xff5a4a]], 0, .86, 0); lL = pied(-.17, .28); lR = pied(.17, .28); aL = bras(-.42, .72); aR = bras(.42, .72); g.userData.height = 1.55 * e;
    } else if (f === 'gros') {
      body = L(r, [[1.1, .8, .7, 0, 1.05, 0, c], [.9, .2, .6, 0, .6, 0, c2], [1.14, .12, .74, 0, 1.3, 0, c2], [.5, .3, .04, 0, 1.05, -.37, 0x222a3e], [.36, .06, .05, 0, 1.1, -.38, o.badge || 0xffb13a], [.36, .06, .05, 0, 1, -.38, o.badge || 0xffb13a]]);
      head = L(r, [[.6, .4, .5, 0, .22, 0, c], [.5, .2, .04, 0, .24, -.27, 0x10162c], [.7, .06, .56, 0, .44, 0, c2]], 0, 1.46, 0); lL = pied(-.28, .55); lR = pied(.28, .55); aL = bras(-.68, 1.32); aR = bras(.68, 1.32); g.userData.height = 2.1 * e;
    } else {
      body = L(r, [[.56, .5, .34, 0, 1.12, 0, c], [.34, .22, .24, 0, .8, 0, c2], [.6, .08, .38, 0, 1.32, 0, c2], [.18, .18, .03, 0, 1.14, -.19, oe]]);
      head = L(r, [[.12, .12, .12, 0, .02, 0, c2], [.44, .4, .4, 0, .28, 0, c], [.38, .18, .03, 0, .3, -.215, 0x10162c], [.05, .14, .12, -.25, .3, 0, c2], [.05, .14, .12, .25, .3, 0, c2]], 0, 1.38, 0); lL = pied(-.15, .72); lR = pied(.15, .72); aL = bras(-.38, 1.28); aR = bras(.38, 1.28); g.userData.height = 1.95 * e;
    }
    // les yeux ont leur propre matière : ils brillent et peuvent changer de couleur
    var my = new K.Basic({ color: oe }), ey = f === 'rond' ? .18 : f === 'gros' ? .24 : .3, ez = f === 'rond' ? -.29 : f === 'gros' ? -.3 : -.238, es = f === 'gros' ? .12 : .09; [-1, 1].forEach(function (k) { var y = new K.Mesh(new K.Box(es, es, .02), my); y.position.set(k * es * 1.05, ey, ez); head.add(y); });
    if (o.toque) L(head, [[.44, .1, .44, 0, .5, 0, 0xffffff], [.52, .22, .52, 0, .64, 0, 0xffffff]]); if (o.casquette) L(head, [[.52, .12, .5, 0, .42, 0, o.casquette], [.46, .04, .26, 0, .38, -.34, o.casquette]]); if (o.jardin) { L(head, [[.7, .05, .7, 0, .5, 0, 0x4a7a3a], [.4, .16, .4, 0, .58, 0, 0x4a7a3a]]); } if (o.noeud) L(body, [[.12, .14, .05, -.09, 1.28, -.2, o.noeud], [.12, .14, .05, .09, 1.28, -.2, o.noeud], [.06, .07, .06, 0, 1.28, -.2, 0xffffff]]);
    if (o.scie) { var sc = new K.Mesh(new K.Cyl(.34, .34, .05, 14), new K.Lambert({ color: 0xd8dee8 })); sc.rotation.x = PI / 2; sc.position.set(0, -.72, -.2); aR.add(sc); g.userData.scie = sc; }
    Object.assign(g.userData, { root: r, body: body, head: head, armL: aL, armR: aR, legL: lL, legR: lR, queue: null, yeux: my }); return g;
  };
  // Bip, le petit compagnon : une boule qui flotte
  F.bip = function (K, casse) {
    var g = new K.Group(), r = new K.Group(), L = K.Ln; g.add(r); var b = new K.Mesh(new K.Sphere(.34, 18, 14), new K.Lambert({ color: 0xf4f7fa })), e = new K.Mesh(new K.Sphere(.255, 16, 12), new K.Lambert({ color: 0x141a30 })); b.castShadow = true; e.position.z = -.13; r.add(b, e);
    var my = new K.Basic({ color: 0x6ff0ff }); [-1, 1].forEach(function (k) { var y = new K.Mesh(new K.Box(.085, .12, .03), my); y.position.set(k * .1, .03, -.37); r.add(y); }); var so = new K.Mesh(new K.Box(.12, .025, .03), my); so.position.set(0, -.09, -.37); r.add(so);
    var ora = new K.Lambert({ color: 0xff8a3d }), an = new K.Mesh(new K.Tore(.35, .03, 8, 24), ora); an.rotation.x = PI / 2; r.add(an); var ant = L(r, [[.03, .2, .03, 0, .42, 0, 0x3a4660], [.09, .09, .09, 0, .55, 0, 0xffd34d]]), ha = L(r, [[.08, .16, .2, -.38, -.02, 0, 0xff8a3d], [.08, .16, .2, .38, -.02, 0, 0xff8a3d]]);
    g.userData = { root: r, yeux: my, height: 1.4, antenne: ant, anses: ha }; r.position.y = casse ? .35 : 1.05; return g;
  };

  // Bip suit le joueur dans les deux mondes
  F.compagnon = function (O) { var g = F.bip(O.K), p = O.game.player.pos; g.visible = false; O.racine.add(g); (O.persos || (O.persos = {})).bip = { id: 'bip', nom: 'Bip', ico: '🤖', col: '#c05a10', pitch: 1.9, m: g, x: p.x, y: p.y, z: p.z, h: 1.4, talkT: 0 }; };
  F.ticCompagnon = function (dt, O, oui) {
    var b = O.persos.bip; if (!b) return; var P = O.game.player, p = P.pos, a = P.yaw, x = p.x + cos(a) * 1.5 + sin(a) * .5, z = p.z - sin(a) * 1.5 + cos(a) * .5, d = hyp(x - b.x, z - b.z), k = min(1, dt * 4); if (d > 25 || abs(b.y - p.y) > 25) k = 1; b.x += (x - b.x) * k; b.z += (z - b.z) * k; b.y += (p.y + .35 - b.y) * min(1, k * 1.3); b.talkT = max(0, b.talkT - dt);
    b.m.visible = oui && !P.vehicle; b.m.position.set(b.x, b.y + sin(O.t * 2.3) * .12, b.z); var r = (b.talkT > 0 ? Math.atan2(-(p.x - b.x), -(p.z - b.z)) : a) - b.m.rotation.y; b.m.rotation.y += Math.atan2(sin(r), cos(r)) * min(1, dt * 6); b.m.userData.yeux.color.set(b.talkT > 0 && bas(O.t * 9) % 2 ? 0xffffff : 0x6ff0ff); b.m.userData.anses.rotation.x = b.talkT > 0 ? sin(O.t * 12) * .5 : 0;
  };

  /* ---------- déplacer un ennemi au sol ---------- */
  F.marche = function (O, e, dt, tx, tz, v, haut) {
    var W = O.W, dx = tx - e.pos.x, dz = tz - e.pos.z, d = hyp(dx, dz) || .001, h = haut || 1.6; e.yaw = Math.atan2(-dx, -dz); var a = e.yaw - e.model.rotation.y; e.model.rotation.y += Math.atan2(sin(a), cos(a)) * min(1, dt * 7); if (e.slow > 0) { e.slow -= dt; v *= .4; }
    var pas = min(d, v * dt * (F.temps || 1)), vx = dx / d * pas, vz = dz / d * pas, essai = [[vx, vz], [vx, 0], [0, vz], [-vz * .8, vx * .8]], i, nx, nz; for (i = 0; i < 4; i++) { nx = e.pos.x + essai[i][0]; nz = e.pos.z + essai[i][1]; if (!W.solid(nx, e.pos.y + 1.25, nz) && !W.solid(nx, e.pos.y + h, nz)) { e.pos.x = nx; e.pos.z = nz; break; } }
    F.auSol(O, e, dt); return d;
  };
  F.auSol = function (O, e, dt) { var y = O.W.topAt(bas(e.pos.x), bas(e.pos.z), bas(e.pos.y + 1.2), max(0, bas(e.pos.y - 14))); if (y >= 0) { y += 1; e.pos.y += (y - e.pos.y) * min(1, dt * (y > e.pos.y ? 14 : 9)); } };
  // un robot en colère : il court vers le joueur et le touche au contact. o : { vitesse, dmg, portee, tire: secondes entre deux tirs }
  F.poursuit = function (e, dt, j, O, o) {
    var d = hyp(j.pos.x - e.pos.x, j.pos.z - e.pos.z), m = e.mem; m.cd = max(0, (m.cd || 0) - dt * (F.temps || 1)); m.ct = (m.ct == null ? 1 + Math.random() * 2 : m.ct) - dt * (F.temps || 1); var loin = o.tire ? 9 : .9 + (e.def.w || .8) * .5;
    if (d < (o.vue || 45) && d > loin) F.marche(O, e, dt, j.pos.x, j.pos.z, o.vitesse || 4, e.def.h * .8); else { F.auSol(O, e, dt); if (d < 45) { var a = Math.atan2(-(j.pos.x - e.pos.x), -(j.pos.z - e.pos.z)) - e.model.rotation.y; e.model.rotation.y += Math.atan2(sin(a), cos(a)) * min(1, dt * 7); } }
    if (d < 1.2 + e.def.w && abs(j.pos.y - e.pos.y) < 2.4 && m.cd <= 0) { m.cd = 1.2; j.hurt(o.dmg || 8, e.pos); }
    if (o.tire && d < 34 && m.ct <= 0) { m.ct = o.tire * (.8 + Math.random() * .5); var y = e.pos.y + e.def.h * .7; O.tir({ x: e.pos.x, y: y, z: e.pos.z, dx: j.pos.x - e.pos.x, dy: j.pos.y + .9 - y, dz: j.pos.z - e.pos.z, vitesse: (o.vtir || 15) * (F.temps || 1), dmg: o.dmgTir || 7, ennemi: true, couleur: o.couleur || 0xff5a5a, taille: .28 }); }
    window.MCOcean.animer(e.model, e.t, d > loin, false); if (e.model.userData.scie) e.model.userData.scie.rotation.y += dt * 20;
  };

  /* ---------- voitures volantes et montures : le contrat des véhicules du jeu ---------- */
  // d : { nom, kind, modele, x, y, z, yaw, vitesse, sol: true (roule ou marche au sol), pas: hauteur franchie, cam, siege, tire: function (v, O) {} }
  F.volante = function (O, d) {
    var K = O.K, B = window.MCOcean.Bateau.prototype, v = Object.create(B); v.O = O; v.game = O.game; v.d = d; v.kind = d.kind || 'volante'; v.name = d.nom || 'la voiture volante'; v.enterR = d.enterR || 4; v.exitOff = d.exitOff || 2.4; v.radius = d.rayon || 1.8; v.heavy = true; v.armorMul = .5;
    v.spawn = { x: d.x, y: d.y, z: d.z, yaw: d.yaw || 0 }; v.pos = new K.V3(d.x, d.y, d.z); v.vel = new K.V3(); v.yaw = d.yaw || 0; v.yawRate = 0; v.camYaw = 0; v.aimPitch = -.12; v.tilt = 0; v.roll = 0; v.bob = Math.random() * 9; v.vy = 0; v.mem = {}; v.camPos = new K.V3(); v.camDir = new K.V3(0, 0, -1); v.boost = 1; v.tirCd = 0;
    v.model = d.modele; v.model.rotation.order = 'YXZ'; O.game.scene.add(v.model); K.sieges[v.kind] = d.siege || { hide: true }; K.boutons[v.kind] = d.sol ? [d.tire ? 'Tirer' : null, null, null, null] : [d.tire ? 'Tirer' : null, 'Monter', 'Descendre', null];
    v.place = function () { this.model.position.copy(this.pos); this.model.rotation.set(this.tilt, this.yaw, this.roll, 'YXZ'); };
    v.reset = function () { var s = this.spawn; this.pos.set(s.x, s.y, s.z); this.yaw = s.yaw; this.vel.set(0, 0, 0); this.vy = 0; this.yawRate = 0; this.place(); };
    v.libre = function (x, y, z) { var W = this.game.world, r = this.radius * .75, P = [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]], b = d.sol ? (d.pas || 1.1) : .15; for (var i = 0; i < 5; i++) if (W.solid(x + P[i][0], y + b, z + P[i][1]) || W.solid(x + P[i][0], y + b + 1, z + P[i][1])) return false; return y < 246; };
    v.update = function (dt, inp, conduit) {
      var I = O.I, av = 0, tr = 0, ha = 0, p = this.pos;
      if (conduit && I.mode === 'playing' && !cin) {
        av = (inp.down('KeyW') || inp.down('ArrowUp') ? 1 : 0) - (inp.down('KeyS') || inp.down('ArrowDown') ? 1 : 0); tr = (inp.down('KeyA') || inp.down('ArrowLeft') ? 1 : 0) - (inp.down('KeyD') || inp.down('ArrowRight') ? 1 : 0); if (inp.stick && (inp.stick.x || inp.stick.y)) { av = -inp.stick.y; tr = -inp.stick.x; }
        ha = (inp.down('Space') ? 1 : 0) - (inp.down('ShiftLeft') || inp.down('ShiftRight') || inp.down('KeyC') ? 1 : 0); var S = K.reglages.sensitivity * (inp.locked ? 1 : 1.2); this.camYaw -= inp.mouse.dx * S; this.aimPitch = max(-.9, min(.6, this.aimPitch - inp.mouse.dy * S));
        this.tirCd -= dt; if (d.tire && this.tirCd <= 0 && (inp.mouse.left || inp.fire || (inp.mouse.down && inp.mouse.down[0]))) { this.tirCd = d.cadence || .25; d.tire(this, O); }
      }
      var sui = conduit ? this.camYaw * min(1, dt * 1.6) : 0; this.yaw += sui; this.camYaw -= sui; this.yawRate += (tr * (d.virage || 1.7) - this.yawRate) * min(1, dt * 5); this.yaw += this.yawRate * dt;
      var fx = -sin(this.yaw), fz = -cos(this.yaw), vm = (d.vitesse || 24) * this.boost, vf = this.vel.x * fx + this.vel.z * fz, ci = av > 0 ? vm * av : av < 0 ? vm * .4 * av : 0, ac = av ? vm * .9 : vm * .7; vf += Math.sign(ci - vf) * min(abs(ci - vf), ac * dt); var gl = Math.exp(-4 * dt), la = this.vel.x * -fz + this.vel.z * fx; la *= gl; this.vel.x = fx * vf - fz * la; this.vel.z = fz * vf + fx * la;
      var W = this.game.world, nx = p.x + this.vel.x * dt, nz = p.z + this.vel.z * dt; if (!conduit && abs(vf) < .05 && this.pose) { nx = p.x; nz = p.z; }
      if (this.libre(nx, p.y, nz)) { p.x = nx; p.z = nz; } else if (this.libre(nx, p.y, p.z)) { p.x = nx; this.vel.z *= -.2; } else if (this.libre(p.x, p.y, nz)) { p.z = nz; this.vel.x *= -.2; } else { if (abs(vf) > 9 && conduit) { this.game.effects.addShake(.2); O.son('hit'); } this.vel.x *= -.3; this.vel.z *= -.3; }
      if (d.sol) { var y = W.topAt(bas(p.x), bas(p.z), bas(p.y + (d.pas || 1.1)), max(0, bas(p.y - 40))) + 1; if (y <= 0) y = p.y; if (y > p.y) p.y += (y - p.y) * min(1, dt * 9); else { this.vy = max(-30, this.vy - 24 * dt); p.y = max(y, p.y + this.vy * dt); if (p.y === y) this.vy = 0; } }
      else {
        var cy = conduit ? ha * 11 + max(0, vf) * sin(this.aimPitch + .12) * .55 : -7; this.vy += (cy - this.vy) * min(1, dt * 4); var ny = p.y + this.vy * dt; this.pose = false;
        if (this.vy < 0) { var yy = W.topAt(bas(p.x), bas(p.z), bas(p.y + .5), max(0, bas(p.y - 3))); if (yy >= 0 && ny < yy + 1.25) { ny = max(yy + 1.25, min(p.y, yy + 1.4)); this.vy = 0; this.pose = true; } if (ny < 22.6 && yy < 0) { ny = 22.6; this.vy = 0; } } else if (!this.libre(p.x, ny + .4, p.z)) { ny = p.y; this.vy = 0; } p.y = min(244, ny);
      }
      this.bob += dt; this.tilt += ((d.sol ? 0 : -vf / vm * .12 + this.vy * .012) - this.tilt) * min(1, dt * 4); this.roll += (this.yawRate * (d.sol ? .06 : .22) - this.roll) * min(1, dt * 5); this.model.position.set(p.x, p.y + (d.sol ? 0 : sin(this.bob * 2.2) * .07), p.z); this.model.rotation.set(this.tilt, this.yaw, this.roll, 'YXZ');
      if (conduit && this.game.audio.setEngine) this.game.audio.setEngine('car', .15 + min(.5, abs(vf) / vm * .5)); if (d.anime) d.anime(this, dt, abs(vf));
      if (!d.sol && abs(vf) > 8 && this.model.visible && Math.random() < dt * 22 && this.game.effects.puff) this.game.effects.puff(new K.V3(p.x - fx * 1.9, p.y + .3, p.z - fz * 1.9), { n: 1, color: d.trainee || 0x7fe8ff, size: .28, grow: .3, life: .45, rise: 0, spread: .3, alpha: .7, additive: true });
      if (conduit && !this.dedans) { this.dedans = true; this.camYaw = 0; if (d.entre) d.entre(this, O); } else if (!conduit && this.dedans) this.dedans = false;
    };
    v.place(); return v;
  };
  F.modeleVolante = function (K, c, c2) {
    var g = new K.Group(), L = K.Ln; c = c || 0xff5a7a; c2 = c2 || 0x1c2338;
    L(g, [[1.7, .34, 3.5, 0, .5, 0, c], [1.5, .2, 3.8, 0, .44, 0, c2], [1.44, .16, .9, 0, .7, -1.25, c], [1.5, .3, .8, 0, .74, 1.4, c], [.5, .5, .5, -.36, .86, .2, 0x2a3350], [.5, .5, .5, .36, .86, .2, 0x2a3350], [.24, .5, .14, -.7, 1, 1.6, c], [.24, .5, .14, .7, 1, 1.6, c], [1.8, .08, .4, 0, 1.28, 1.62, c]]);
    var ve = new K.Mesh(new K.Box(1.36, .5, .06), new K.Lambert({ color: 0x9fe8ff, transparent: true, opacity: .4 })); ve.position.set(0, .98, -.62); ve.rotation.x = -.5; g.add(ve); var ne = new K.Basic({ color: 0x7ff0ff }), ph = new K.Basic({ color: 0xffffff }), fe = new K.Basic({ color: 0xff3a5a });
    [[-.85, 0], [.85, 0]].forEach(function (q) { var b = new K.Mesh(new K.Box(.08, .1, 3), ne); b.position.set(q[0], .3, 0); g.add(b); }); [[-.8, -1.25], [.8, -1.25], [-.8, 1.25], [.8, 1.25]].forEach(function (q) { var t = new K.Mesh(new K.Tore(.34, .09, 8, 18), ne); t.rotation.x = PI / 2; t.position.set(q[0], .22, q[1]); g.add(t); });
    [-.55, .55].forEach(function (x) { var a = new K.Mesh(new K.Box(.34, .1, .05), ph), b = new K.Mesh(new K.Box(.4, .1, .05), fe); a.position.set(x, .62, -1.78); b.position.set(x, .72, 1.82); g.add(a, b); }); return g;
  };

  /* ---------- les tours : de grands volumes légers, fenêtres dessinées par la carte graphique ---------- */
  // liste : [{ x, z, w, d, y0, y1, rond, g: grain 0 à 1, s: style 0 à 1, n: néon 0 à 1 }]. Rend { U } : uNuit, uGris, uPanne, uT, uBug
  F.tours = function (O, liste, o) {
    o = o || {}; var K = O.K, U = { uT: { value: 0 }, uNuit: { value: o.nuit || 0 }, uGris: { value: 0 }, uPanne: { value: 0 }, uBug: { value: 0 }, uRuine: { value: o.ruine ? 1 : 0 }, uCH: { value: new K.Couleur(o.cielHaut || 0x3a7ad0) }, uCB: { value: new K.Couleur(o.cielBas || 0xcfeaff) } }, m4 = new K.Mat4(), co = new K.Couleur();
    [false, true].forEach(function (rond) {
      var L = liste.filter(function (t) { return !!t.rond === rond; }); if (!L.length) return; var mat = new K.Lambert({ color: 0xffffff });
      mat.onBeforeCompile = function (s) {
        for (var k in U) s.uniforms[k] = U[k];
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFW,vFN,vFC;varying vec4 vFD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFW=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;vFN=normal;vFC=instanceColor;vFD=vec4(position.x,position.z,instanceMatrix[0][0],position.y);');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFW,vFN,vFC;varying vec4 vFD;uniform float uT,uNuit,uGris,uPanne,uBug,uRuine;uniform vec3 uCH,uCB;float fh(vec2 p){p=mod(p,289.);return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}')
          .replace('#include <color_fragment>', [
            'vec3 fE=vec3(0.);{vec3 n=normalize(vFN);float se=floor(vFC.r*91.+.5),st=vFC.g,ne=vFC.b;', rond ? 'float u=atan(vFD.y,vFD.x)*vFD.z*.5;' : 'float u=abs(n.x)>.5?vFW.z:vFW.x;',
            'float dist=length(cameraPosition-vFW);vec2 gr=vec2(u/(st>.66?2.4:3.2),vFW.y/(st>.33?3.:4.));vec2 id=floor(gr),f=fract(gr);float bl=clamp(1.-dist/420.,0.,1.);',
            'vec2 bo=vec2(st>.33?.10:.05,st>.33&&st<.66?.24:.09);vec2 aw=fwidth(gr)*1.2+.001;float ca=smoothstep(bo.x-aw.x,bo.x+aw.x,f.x)*(1.-smoothstep(1.-bo.x-aw.x,1.-bo.x+aw.x,f.x))*smoothstep(bo.y-aw.y,bo.y+aw.y,f.y)*(1.-smoothstep(1.-bo.y-aw.y,1.-bo.y+aw.y,f.y));',
            'vec3 V=normalize(cameraPosition-vFW),Rf=reflect(-V,n);float fr=pow(1.-max(0.,dot(V,n)),3.);vec3 ci=mix(uCB,uCH,clamp(Rf.y*1.4+.25,0.,1.));float h=fh(id+floor(se)+3.);',
            'vec3 te=st<.33?vec3(.10,.30,.46):st<.66?vec3(.12,.20,.28):vec3(.05,.06,.12);vec3 ve=mix(te*(.7+.6*h),ci,.34+.5*fr);vec3 mu=st<.33?vec3(.52,.60,.68):st<.66?vec3(.86,.89,.92):vec3(.10,.11,.17);',
            'float al=step(1.-mix(.10,.52,uNuit),fh(id*1.7+se));al*=step(uPanne,fh(vec2(floor(se),2.))+.001);vec3 lu=mix(vec3(1.,.72,.38),vec3(.55,.85,1.),step(.6,fh(id+9.)));',
            'if(uRuine>.5){float tr=step(.42,h);ve=mix(vec3(.012,.012,.016),vec3(.07,.08,.10),tr);mu=vec3(.13,.12,.125)*(.6+.6*fh(floor(vFW.xy*.7)+se));al=0.;}',
            'vec3 c=mix(mu,ve,ca);if(n.y>.5)c=mu*.8;else{fE+=ca*al*lu*(.30+.55*uNuit);',
            'float ab=', rond ? '1.' : 'step(.47,max(abs(vFD.x),abs(vFD.y)))*step(.44,min(abs(vFD.x),abs(vFD.y)))', ';vec3 cn=ne>.66?vec3(1.,.16,.66):ne>.33?vec3(.12,.86,1.):vec3(.55,.35,1.);float ligne=', rond ? 'step(.93,fract(vFW.y/18.))' : 'ab', ';if(uRuine<.5)fE+=cn*ligne*(.55+.45*sin(uT*1.6+se+vFW.y*.05))*(.45+.7*uNuit);}',
            'float g=dot(c,vec3(.3,.59,.11));c=mix(c,vec3(g)*.9,uGris);fE=mix(fE,vec3(dot(fE,vec3(.33)))*.6,uGris);',
            'if(uBug>.001){float b=step(1.-uBug,fh(floor(vFW.xy*.25)+floor(uT*7.)+floor(vFW.z*.25)));float px=step(.45,fh(floor(vFW.xy*1.5+vFW.z)+floor(uT*9.)));c=mix(c,vec3(0.,.02,.01),b);fE=mix(fE,vec3(.05,.95,.32)*px,b);}',
            'diffuseColor.rgb=c;}'].join('\n'))
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=fE;');
      };
      mat.customProgramCacheKey = function () { return 'fut-tours' + rond; };
      var m = new K.Instances(rond ? new K.Cyl(.5, .5, 1, 24) : new K.Box(1, 1, 1), mat, L.length); L.forEach(function (t, i) { m4.makeScale(t.w, t.y1 - t.y0, t.d); m4.setPosition(t.x, (t.y0 + t.y1) / 2, t.z); m.setMatrixAt(i, m4); co.setRGB(t.g, t.s, t.n); m.setColorAt(i, co); }); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; O.racine.add(m);
    });
    return { U: U };
  };

  /* ---------- petits décors ---------- */
  F.affiche = function (O, txt, x, y, z, yaw, w, h, fond, enc) {
    var K = O.K, c = document.createElement('canvas'); c.width = 512; c.height = bas(512 * h / w); var g = c.getContext('2d'); g.fillStyle = fond || '#12183a'; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = enc || '#5fe6ff'; g.lineWidth = 12; g.strokeRect(10, 10, c.width - 20, c.height - 20); g.fillStyle = enc || '#5fe6ff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var L = (K.tx ? K.tx(txt) : txt).split('\n'), t = min(c.height / (L.length + .6), 110); g.font = t + 'px "Lilita One",Nunito,sans-serif'; var mx = 0; L.forEach(function (l) { mx = max(mx, g.measureText(l).width); }); if (mx > 450) { t *= 450 / mx; g.font = t + 'px "Lilita One",Nunito,sans-serif'; } L.forEach(function (l, i) { g.fillText(l, 256, c.height / 2 + (i - (L.length - 1) / 2) * t * 1.12); });
    var tx = new K.CanvasTex(c); tx.colorSpace = 'srgb'; var m = new K.Mesh(new K.Plan(w, h), new K.Basic({ map: tx, side: 2 })); m.position.set(x, y, z); m.rotation.y = yaw || 0; O.racine.add(m); return m;
  };
  F.halo = function (O, x, y, z, r, couleur, op) { var K = O.K, m = new K.Mesh(new K.Sphere(r, 20, 14), new K.Basic({ color: couleur, transparent: true, opacity: op || .25, depthWrite: false, blending: 2 })); m.position.set(x, y, z); O.racine.add(m); return m; };
  F.anneau = function (O, x, y, z, r, couleur, plat) { var K = O.K, m = new K.Mesh(new K.Tore(r, .18, 8, 40), new K.Basic({ color: couleur })); m.position.set(x, y, z); if (plat) m.rotation.x = PI / 2; O.racine.add(m); return m; };
  // au moins une arme à distance pour un combat
  F.arme = function (O) { var p = O.game.player, A = O.K.armes; if (!p.items.some(function (i) { return A[i] && A[i].kind === 'gun'; })) p.giveWeapon('smg', false, { auto: true }); };
  F.jauge = function (v, m, c) { var k = max(0, min(1, v / m)); return '<span style="display:inline-block;width:130px;height:12px;border:2px solid #fff;border-radius:8px;overflow:hidden;vertical-align:middle"><span style="display:block;height:100%;width:' + Math.round(k * 100) + '%;background:' + (c || '#5be07a') + '"></span></span>'; };
  F.balise = function (O, q, x, y, z, couleur, h) { var g = new O.K.Group(); g.add(O.K.beam(couleur || 0xffd34d, h || 26, .5)); g.position.set(x, y, z); return q.temp(g); };
  F.secondes = function (t) { t = max(0, Math.ceil(t)); return t >= 60 ? bas(t / 60) + ' min ' + ('0' + t % 60).slice(-2) : t + ' s'; };
  F.O = function () { return window.MCMondes.outils(); };
})();
