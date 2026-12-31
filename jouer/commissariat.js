/* MEGA CHOOPS - LE COMMISSARIAT DE CHOOPS-SUR-MER ET LA BANDE DES RATONS CHIPEURS (décembre 2026)
   Le bâtiment (murs, cellules, étages) est dans ocean-ville.js : bat('commissariat'). Ici : la voiture de police, l'hélico du toit,
   les policiers, le chien Flair, 7 enquêtes, puis des patrouilles sans fin.
   On ATTRAPE les voleurs, on ne les bat pas : un coup les étourdit, puis [E] passe les menottes. Ils vont en cellule, où on peut leur parler.
   À deux (règle de /jeu-mode-duo) : s.n = l'étape en cours, ne fait qu'augmenter ; s.k = les petits morceaux d'étape déjà faits ; s.pat = patrouilles.
   Chaque joueur voit ses propres fuyards, une arrestation compte pour les deux. Ne jamais réordonner ETAPES : s.n est enregistré. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC || !OC.villePlan || !OC.villePlan.PAR.commissariat) return;
  var P = OC.villePlan, PAR = P.PAR, BAT = PAR.commissariat, PI = Math.PI, hyp = Math.hypot, abs = Math.abs, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, bas = Math.floor, al = Math.random;
  // ---------- réglages ----------
  var REG = { ELAN: 1.3,   // au réveil, le voleur démarre comme une flèche : on ne l'attrape pas tout de suite
   
    LOIN: 300,                       // au-delà, rien ne tourne et rien n'est dessiné
    COURSE: 7.3, EVEIL: 13,          // vitesse d'un voleur à pied (le héros : 6,2 en marchant, 9,8 en courant), distance où il s'enfuit
    ESSOUFFLE: [6, 2.4],             // il court 6 s, puis reprend son souffle 2,4 s
    ETOURDI: 2.6,                    // après un coup
    MENOTTES: 2.7,                   // distance pour l'attraper
    FOURGON: 14, FILET: 11, JAUGE: 2.4,   // vitesse du fourgon, distance du filet, secondes pour le lancer
    BARRAGES: 75,                    // secondes pour poser les 3 barrages
    PIECES: [150, 200, 200, 250, 250, 300, 600], PATROUILLE: 40
  };
  var K, O, G, M = { id: 'police', etat: function () { return { n: 0, k: {}, pat: 0, bonjour: 0 }; } };
  var T = 0, cur = -1, act = null, gens = [], voleurs = [], decor = [], rayon = null, texte = '', chien = null, auto = null, kepi, fixes = [], geoles = [], patrouille = null, moi = -1;
  function S() { return M.s; }
  function et(e) { return e ? 27 + (e - 1) * 4 : 22; }
  function B(u, k, e) { var q = P.pt(BAT, u, k); return { x: q.x, z: q.z, y: et(e || 0) }; }
  function devant(id, k, du) { var b = PAR[id], q = P.pt(b, b.pu + b.pl / 2 + (du || 0), -(k || 2)); return { x: q.x, z: q.z, y: 22 }; }
  function nk(p, n) { var c = 0; for (var i = 0; i < n; i++) if (S().k[p + i]) c++; return c; }

  // =====================================================================================
  //  1. LES MODÈLES
  // =====================================================================================
  // un raton : debout, masque noir, queue rayée. o = { pull, raies, chapeau, taille }
  function raton(o) {
    var g = new K.Group(), r = new K.Group(), L = K.Ln, GR = 0x8a8c98, CL = 0xc8c8d2, N = 0x1a1622, pu = o.pull || 0x2f3444, ra = o.raies || 0xffffff; r.scale.setScalar(o.taille || .9); g.add(r);
    var jambe = function (x) { return L(r, [[.24, .4, .26, 0, -.2, 0, 0x3a3a46], [.28, .12, .36, 0, -.42, -.05, N]], x, .48, 0); }, lL = jambe(-.17), lR = jambe(.17);
    var corps = L(r, [[.74, .66, .5, 0, .8, 0, pu], [.76, .1, .52, 0, .96, 0, ra], [.76, .1, .52, 0, .72, 0, ra], [.26, .26, .3, 0, .62, .38, GR, .5], [.28, .28, .22, 0, .78, .6, N, .7], [.28, .28, .22, 0, .96, .76, CL, .9], [.26, .26, .2, 0, 1.15, .84, N, 1.1]]);
    var bras = function (x) { return L(r, [[.2, .44, .24, 0, -.2, 0, pu], [.18, .16, .2, 0, -.48, 0, N]], x, 1.06, 0); }, aL = bras(-.47), aR = bras(.47);
    var t = [[.72, .56, .56, 0, .28, 0, GR], [.76, .22, .5, 0, .32, -.06, N], [.74, .1, .52, 0, .5, -.04, CL], [.34, .24, .26, 0, .14, -.36, CL], [.12, .1, .08, 0, .22, -.5, N], [.2, .2, .1, -.26, .64, .02, GR], [.2, .2, .1, .26, .64, .02, GR], [.1, .1, .04, -.26, .64, -.05, 0xf0a8b8], [.1, .1, .04, .26, .64, -.05, 0xf0a8b8]];
    [-.17, .17].forEach(function (x) { t.push([.16, .16, .04, x, .33, -.31, 0xffffff], [.08, .1, .04, x, .32, -.33, 0x14101c]); });
    if (o.chapeau === 'casquette') t.push([.66, .16, .56, 0, .62, 0, o.cc || 0xd23b3b], [.5, .05, .3, 0, .56, -.38, o.cc || 0xd23b3b]);
    if (o.chapeau === 'haut') t.push([.96, .07, .9, 0, .6, 0, 0x1a1622], [.6, .5, .54, 0, .86, 0, 0x1a1622], [.62, .1, .56, 0, .68, 0, 0xd23b3b]);
    if (o.chapeau === 'kepi') t.push([.66, .2, .58, 0, .64, 0, 0x1c3f8a], [.5, .05, .26, 0, .55, -.38, 0x14101c], [.14, .12, .04, 0, .66, -.3, 0xffd34d]);
    if (o.chapeau === 'bonnet') t.push([.7, .22, .58, 0, .62, 0, o.cc || 0x3f9a5a], [.18, .18, .18, 0, .8, 0, 0xffffff]);
    if (o.cape) L(r, [[.8, .9, .06, 0, .7, .32, 0x7a1a3a]]);
    var tete = L(r, t, 0, 1.13, 0);
    if (o.sac) L(r, [[.6, .6, .5, 0, 0, 0, 0xc8a46a], [.2, .16, .2, 0, .36, 0, 0x8a6a3a], [.24, .3, .02, 0, 0, .26, 0x8a6a3a]], -.1, 1.1, .56);
    g.userData = { root: r, body: corps, head: tete, armL: aL, armR: aR, legL: lL, legR: lR, height: 1.9 * (o.taille || .9) }; return g;
  }
  var BANDE = {
    grignote: { nom: 'Grignote', pull: 0xd2703b, raies: 0xffe0a0, chapeau: 'casquette', taille: .85 },
    chouchou: { nom: 'Chouchou', pull: 0xd25a9a, raies: 0xffffff, chapeau: 'bonnet', cc: 0xd25a9a, taille: .78 },
    moustik: { nom: 'Moustik', pull: 0x3f9a5a, raies: 0xffe04a, chapeau: 'bonnet', taille: .7 },
    diva: { nom: 'Diva', pull: 0x7a4ab8, raies: 0xffd34d, taille: .95 },
    cambouis: { nom: 'Cambouis', pull: 0x3a5a8a, raies: 0x1a1622, chapeau: 'casquette', cc: 0x3a5a8a, taille: 1 },
    cameleon: { nom: 'Caméléon', pull: 0x1c3f8a, raies: 0xffd34d, chapeau: 'kepi', taille: .95 },
    baron: { nom: 'Baron Razzia', pull: 0x2f1a2a, raies: 0xd23b3b, chapeau: 'haut', cape: 1, taille: 1.15 }
  };
  function sac(o) { var c = {}; for (var k in o) c[k] = o[k]; c.sac = 1; return c; }
  function mChien() {   // Flair : l'avant vers -z
    var g = new K.Group(), c = 0xb8793f, f = 0x6a4020, p = {}; K.Ln(g, [[.42, .42, .95, 0, .62, 0, c], [.44, .2, .5, 0, .74, .1, f], [.46, .1, .2, 0, .8, -.4, 0x2f7ae8], [.12, .14, .04, 0, .7, -.52, 0xffd34d]]);
    p.tete = K.Ln(g, [[.42, .4, .4, 0, .1, -.1, c], [.24, .2, .28, 0, .02, -.4, 0xe0b080], [.12, .1, .08, 0, .08, -.55, 0x14101c], [.1, .36, .24, -.25, .04, -.06, f], [.1, .36, .24, .25, .04, -.06, f], [.07, .09, .03, -.11, .17, -.31, 0x14101c], [.07, .09, .03, .11, .17, -.31, 0x14101c], [.1, .03, .12, 0, -.1, -.42, 0xff7a9a]], 0, .95, -.45);
    p.queue = K.Ln(g, [[.1, .1, .42, 0, .1, .2, c, -.5]], 0, .78, .45); p.pat = [[-.14, -.32], [.14, -.32], [-.14, .32], [.14, .32]].map(function (q) { return K.Ln(g, [[.13, .42, .15, 0, -.21, 0, c], [.14, .08, .18, 0, -.4, -.02, 0xf4e8d8]], q[0], .44, q[1]); });
    g.userData.p = p; return g;
  }
  // une voiture en boîtes, l'avant vers -z. g : 'police' ou 'fourgon'
  function mAuto(g) {
    var m, N = 0x1c1e24, V = 0x26323e, c = [], H = window.MCModeles;
    if (g === 'police' && H && H.bolide && H.REG && H.REG.ACTIF) try {   // la belle voiture de sport du jeu, en blanc et bleu, avec un gyrophare
      m = H.bolide(K, [0, 0, 0, 0, 0, 0, 0xdfe5ec, 0x1f56c8, 0, 0]); m.userData.mcHD = 1;
      K.Ln(m, [[1.2, .07, .34, 0, 1.27, .3, 0x30343c]]); m.userData.feux = [-.36, .36].map(function (x, i) { var f = new K.Mesh(new K.Box(.46, .15, .26), new K.Basic({ color: i ? 0xff3a3a : 0x3a8aff })); f.position.set(x, 1.37, .3); m.add(f); return f; }); return m;
    } catch (er) { console.warn('police voiture', er); }
    m = new K.Group();
    if (g === 'police') {
      c = [[1.75, .5, 4, 0, .68, 0, 0xffffff], [1.78, .2, 3.6, 0, .72, 0, 0x2a5ab8], [1.65, .16, 3.8, 0, .4, 0, 0x2a2e36], [1.5, .56, 1.9, 0, 1.2, .25, V], [1.54, .1, 1.7, 0, 1.52, .25, 0xffffff], [1.2, .08, .3, 0, 1.6, .2, 0x30343c], [1.4, .06, 1, 0, .95, -1.35, 0x2a5ab8], [.44, .04, .44, 0, .99, -1.35, 0xffd34d]];
      [-1, 1].forEach(function (s) { c.push([.06, .58, .1, s * .74, 1.2, -.66, 0xffffff], [.06, .58, .1, s * .74, 1.2, .25, 0xffffff], [.06, .58, .1, s * .74, 1.2, 1.16, 0xffffff], [.36, .2, .06, s * .55, .74, -2.02, 0xfff6d0], [.3, .18, .06, s * .6, .74, 2.02, 0xd8202a], [.16, .14, .1, s * .92, 1.05, -.8, 0x2a5ab8]); });
    } else {
      c = [[1.9, 1.7, 3.2, 0, 1.35, .55, 0x3a3346], [1.86, .9, 1.2, 0, .95, -1.6, 0x3a3346], [1.7, .7, .7, 0, 1.75, -1.1, V], [1.94, .3, 3.24, 0, 1.6, .55, 0xffc23b], [1.8, .16, 4.3, 0, .42, 0, N], [1.2, .9, .06, 0, 1.4, 2.17, 0x8a8c98], [1.24, .3, .08, 0, 1.5, 2.18, N], [.16, .16, .1, -.25, 1.5, 2.19, 0xffffff], [.16, .16, .1, .25, 1.5, 2.19, 0xffffff]];
      [-1, 1].forEach(function (s) { c.push([.36, .24, .06, s * .6, .95, -2.22, 0xfff6d0], [.3, .2, .06, s * .75, .8, 2.18, 0xd8202a]); });
    }
    K.Ln(m, c); m.userData.wheels = [[-1, -1.3], [1, -1.3], [-1, 1.3], [1, 1.3]].map(function (q) { var r = new K.Group(); K.Ln(r, [[.24, .48, .7, 0, 0, 0, N], [.24, .7, .48, 0, 0, 0, N], [.27, .3, .3, 0, 0, 0, 0xd8dce4]]); r.rotation.order = 'YXZ'; r.position.set(q[0] * .82, .36, q[1]); m.add(r); return r; });
    if (g === 'police') m.userData.feux = [-.42, .42].map(function (x, i) { var f = new K.Mesh(new K.Box(.5, .18, .28), new K.Basic({ color: i ? 0xff3a3a : 0x3a8aff })); f.position.set(x, 1.72, .2); m.add(f); return f; });
    return m;
  }
  function mBarriere() { var g = new K.Group(), c = []; for (var i = 0; i < 8; i++) c.push([.8, .4, .1, -2.8 + i * .8, .95, 0, i % 2 ? 0xffffff : 0x2a5ab8]); [-2.6, 0, 2.6].forEach(function (x) { c.push([.12, 1.2, .12, x, .6, 0, 0x30343c], [.12, .1, 1, x, .06, 0, 0x30343c]); }); c.push([.3, .3, .3, -2.6, 1.35, 0, 0x3a8aff], [.3, .3, .3, 2.6, 1.35, 0, 0xff3a3a]); K.Ln(g, c); return g; }
  function mObjet(t) {
    if (t === 'tirelire') return [[.6, .5, .8, 0, .3, 0, 0xff9ac0], [.4, .4, .3, 0, .36, -.5, 0xff9ac0], [.24, .16, .1, 0, .32, -.68, 0xff6aa0], [.26, .05, .08, 0, .57, 0, 0x8a2a5a]];
    return [[.6, .5, .5, 0, .3, 0, 0xc8a46a], [.2, .16, .2, 0, .62, 0, 0x8a6a3a]];
  }

  // =====================================================================================
  //  2. LES OUTILS D'UNE ÉTAPE : tout ce qu'elle crée est rangé quand elle finit
  // =====================================================================================
  function pnj(d) { var n = O.pnj(d); gens.push(n); return n; }
  function oter(o) { if (!o) return; if (o.parent) o.parent.remove(o); o.traverse(function (m) { if (m.isSprite) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } else if (m.isMesh && m.geometry) m.geometry.dispose(); }); }
  function oterPnj(n) { var i = O.pnjs.indexOf(n); if (i >= 0) O.pnjs.splice(i, 1); if (O.parle === n) O.finDire(); oter(n.m); oter(n.mark); }
  function pose(m, x, y, z, yaw) { m.position.set(x, y, z); m.rotation.y = yaw || 0; O.racine.add(m); decor.push(m); return m; }
  function menage() { var L = G.enemies.list; for (var i = L.length - 1; i >= 0; i--) if (L[i].dead && L[i].mcPolice) L.splice(i, 1); }
  function ranger() { voleurs.forEach(function (v) { if (!v.e.dead) v.e.die(true); }); menage(); voleurs = []; gens.forEach(oterPnj); gens = []; decor.forEach(oter); decor = []; act = null; if (rayon) rayon.visible = false; }
  // l'étape n est finie : on passe à la suivante (une seule fois, même à deux)
  function finir(n) { if (S().n !== n) return; S().n = n + 1; moi = n + 1; O.sync(); O.sauver(); }
  function vise(q, couleur) { if (!rayon) { rayon = K.beam(0x5ab0ff, 30, .5); O.racine.add(rayon); } rayon.visible = !!q; if (q) { rayon.position.x = q.x; rayon.position.z = q.z; rayon.position.y += (q.y || 22) + 15 - rayon.position.y; } }

  // ---- un voleur à pied : d = { qui, ch: [[x, z]...], i0, boucle, eveil, cri, pris(), dort } ; il fuit de point en point, s'essouffle, et on l'attrape avec E
  function voleur(d) {
    var q0 = d.ch[d.i0 || 0], b = BANDE[d.qui], m = raton(d.sac === false ? b : sac(b)), v = { d: d, i: ((d.i0 || 0) + 1) % d.ch.length, etat: d.dort ? 'dort' : 'attend', t: 0, fuite: 0, abri: 0, pris: false };
    m.userData.height = 1.8; var y0 = d.y || MT(q0[0], q0[1], 23);
    var e = v.e = O.ennemi({ type: 'raton', home: 'police', nom: b.nom, hp: 1e6, w: .7, h: 1.7, aggro: 0, modele: m, x: q0[0], y: y0, z: q0[1],
      touche: function (e) { e.hp = e.hpMax; if (v.etat === 'sonne' || v.abri > 0) return; v.etat = 'sonne'; v.t = REG.ETOURDI; v.abri = REG.ETOURDI + 3; O.son('hit'); },
      update: function (e, dt, joueur) { dt = min(dt, .05); bouger(v, e, dt, joueur || G.player); } });
    e.mcPolice = 1; voleurs.push(v); return v;
  }
  function MT(x, z, y) { var t = O.W.topAt(bas(x), bas(z), bas(y) + 2, max(0, bas(y) - 6)); return t > 0 ? t + 1 : y; }
  function bouger(v, e, dt, j) {
    var p = j.pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, ds = hyp(dx, dz), d = v.d, court = false; v.t -= dt; v.abri -= dt; if (v.elan > 0) v.elan -= dt;
    if (d.garde && d.garde(v, e, dt, ds)) { fini(v, e, dt, false); return; }
    if (v.etat === 'attend') { e.yaw = Math.atan2(-dx, -dz); if (ds < (d.eveil || REG.EVEIL)) { v.etat = 'court'; v.t = REG.ESSOUFFLE[0]; v.elan = REG.ELAN; O.son('villager', { pitch: 1.7 }); if (G.effects.puff) for (var k = 0; k < 5; k++) G.effects.puff(new K.V3(e.pos.x, e.pos.y + .3, e.pos.z), { n: 1, color: 0xd8d0c0, size: .5, grow: 1.4, life: .7, rise: .6, spread: .8, alpha: .6 }); O.toast('🦝 ' + BANDE[d.qui].nom + ' : « ' + (d.cri || 'Tu ne m\'attraperas jamais !') + ' »', '#ffd0a0', true); } }
    else if (v.etat === 'court') {
      if (ds > 42) { e.yaw = Math.atan2(-dx, -dz); }   // trop loin : il attend en se moquant
      else {
        var q = d.ch[v.i], ax = q[0] - e.pos.x, az = q[1] - e.pos.z, l = hyp(ax, az), vit = REG.COURSE * (e.slow > 0 ? .6 : 1) * (ds > 26 ? .55 : 1) * (v.lent || 1) * (v.elan > 0 ? 1.9 : 1) * dt; court = true;
        if (l < max(.4, vit)) { v.i = (v.i + 1) % d.ch.length; } else { e.pos.x += ax / l * vit; e.pos.z += az / l * vit; e.yaw = Math.atan2(-ax, -az); }
        if (v.t <= 0) { v.etat = 'souffle'; v.t = REG.ESSOUFFLE[1]; v.lent = max(.8, (v.lent || 1) - .04); }
      }
    } else if (v.etat === 'souffle' || v.etat === 'sonne') { if (v.t <= 0) { v.etat = 'court'; v.t = REG.ESSOUFFLE[0]; } }
    fini(v, e, dt, court);
    if (!v.pris && ds < REG.MENOTTES && abs(p.y - e.pos.y) < 3 && !G.player.vehicle && j === G.player && v.etat !== 'attend' && !(v.elan > 0) && O.pressE('passer les menottes 🚔')) attraper(v);
  }
  function fini(v, e, dt, court) {
    var y = MT(e.pos.x, e.pos.z, e.pos.y), a = e.yaw - e.model.rotation.y, u = e.model.userData; e.pos.y += (y - e.pos.y) * min(1, dt * 10); e.model.rotation.y += Math.atan2(sin(a), cos(a)) * min(1, dt * 9);
    OC.animer(e.model, e.t, court, false); u.root.rotation.x = v.etat === 'souffle' ? .35 + sin(e.t * 9) * .06 : 0; u.root.rotation.z = v.etat === 'sonne' ? sin(e.t * 8) * .22 : 0; e.model.visible = G.player.pos.distanceTo(e.pos) < 130;
    if (v.etat === 'sonne' && al() < dt * 6) O.eclat(e.pos.x, e.pos.y + 2, e.pos.z, [0xffe04a], 1);
  }
  function attraper(v) {
    v.pris = true; var e = v.e, b = BANDE[v.d.qui]; O.eclat(e.pos.x, e.pos.y + 1, e.pos.z, [0x5ab0ff, 0xffffff, 0xffd34d], 34); O.son('gate'); e.die(true); G.later(0, menage);
    O.toast('🚔 ' + b.nom + ' : « ' + (v.d.pleure || 'Bon, d\'accord... Il y a du dessert, en prison ?') + ' »', '#9fd0ff', true); if (v.d.pris) v.d.pris(v);
  }
  // aller quelque part et appuyer sur E
  function rendre(q, texteE, f) { if (O.pres(q.x, q.y, q.z, 3.6, 3) && O.pressE(texteE)) f(); }

  // =====================================================================================
  //  3. LES LIEUX ET LES CHEMINS (rues et trottoirs de la ville)
  // =====================================================================================
  var ECOLE = devant('ecole', 4), GARE = [-250, -238], TOUR = [[-306, -226.5], [-346, -226.5], [-346, -217.5], [-272, -217.5], [-272, -226.5]];
  var RUES = [[-266, -217], [-266, -336], [-350.3, -336], [-350.3, -281], [-268, -278.5], [-266, -224], [-350, -222], [-353, -240], [-353, -334], [-268, -338], [-264, -300], [-264, -217]];   // la ronde du fourgon
  var TEMOINS = [
    { id: 'temoin0', nom: 'Madame Perle-Fine', ico: '👒', x: -300, z: -275.2, look: { haut: 0xd8a0d0, cheveux: 0xffffff, chignon: 1 }, dit: 'Un voleur a pris le Grand Collier ! Je l\'ai vu de dos : il avait un CHAPEAU DE PAILLE.' },
    { id: 'temoin1', nom: 'Rémi le jongleur', ico: '🤹', x: -315, z: -292, look: { haut: 0xffc23b, rayures: 0xd23b3b, cheveux: 0xe8752a }, dit: 'Il a couru sous mes balles ! J\'ai bien vu son FOULARD ROUGE.' },
    { id: 'temoin2', nom: 'Papi Jumelles', ico: '🔭', x: -330, z: -343.5, look: { haut: 0x5a8a5a, cheveux: 0xe0e0e6, barbe: 0xe0e0e6 }, dit: 'Avec mes jumelles, je vois tout. Il portait des LUNETTES noires. Et une drôle de queue rayée !' }];
  var SUSP = [
    { nom: 'Monsieur Tapioca', look: { chapeau: 'paille', foulard: 0xd23b3b, haut: 0xf4f0e0, moustache: 0x3a2412 }, non: 'Moi ? Mais je ne porte pas de lunettes, voyons ! J\'ai une vue de faucon.' },
    { nom: 'Tante Clémentine', look: { chapeau: 'paille', foulard: 0x3f9a5a, lunettes: 1, haut: 0xe8953a, cheveuxLongs: 1 }, non: 'Regarde bien mon foulard, petit policier : il est VERT.' },
    { nom: 'Matelot Bigorneau', look: { chapeau: 'marin', foulard: 0xd23b3b, lunettes: 1, haut: 0x2f6fae, rayures: 0xffffff }, non: 'Un chapeau de paille, moi ? Jamais ! C\'est un bonnet de marin.' },
    { nom: 'Mademoiselle Dupont-Durand', look: { chapeau: 'paille', foulard: 0xd23b3b, lunettes: 1, haut: 0x7a4ab8, bas: 0x4a2a7a }, oui: 1 },
    { nom: 'Coco Bandana', look: { chapeau: 'bandana', couleurChapeau: 0xffd23b, foulard: 0xd23b3b, haut: 0x3ab0a0 }, non: 'Ni chapeau, ni lunettes ! J\'attends juste mon bus depuis mardi.' },
    { nom: 'Chef Bricole', look: { chapeau: 'casque', couleurChapeau: 0xffd23b, lunettes: 1, haut: 0xe85a2a }, non: 'Ça, c\'est un casque de chantier. Et je n\'ai pas de foulard, il se coincerait dans ma perceuse.' }];
  var AGENTS = [
    { nom: 'Agent Bouton', p: [4, 4.2, 0], look: { cheveux: 0x3a2412, moustache: 0x3a2412 }, dit: 'Un vrai policier connaît sa maison ! Moi, je sais qu\'il y a TROIS cellules au fond. Compte, tu verras.', non: 'Compte les cellules : une, deux, trois. J\'ai dit la vérité !' },
    { nom: 'Agente Sucrette', p: [16, 5, 0], look: { cheveux: 0xe8752a, couettes: 1 }, dit: 'Notre voiture de police est garée dehors, à côté. Elle est BLANCHE avec des bandes BLEUES.', non: 'Va voir la voiture dehors : blanche et bleue. J\'ai dit la vérité !' },
    { nom: 'Agent Plume', p: [16.5, 8.4, 0], look: { cheveux: 0x1a1a22, lunettes: 1 }, dit: 'Flair, notre chien, porte un collier BLEU. C\'est moi qui lui ai offert.', non: 'Regarde le collier de Flair : il est bleu. J\'ai dit la vérité !' },
    { nom: 'Agent Léon', p: [2.6, 8.4, 0], look: { cheveux: 0x8a8c98, moustache: 0x1a1622 }, dit: 'Euh... moi, je pilote l\'hélicoptère qui est sur le toit. Il est ROSE avec des pois verts. Voilà voilà.', oui: 1 }];
  var BARR = [[-346.5, -280, PI / 2, 'Grande Rue, côté port'], [-296.5, -280, PI / 2, 'Grande Rue, côté gare'], [-309, -288, 0, 'devant la place']];
  var INDICES = [{ x: -262, z: -276, t: 'De la farine par terre ! Et des petites pattes à 5 doigts.' }, { x: -326, z: -285, t: 'Un sac troué. La farine continue vers l\'ouest.' }, { x: -391, z: -283.6, t: 'Un bonnet qui sent le croissant. Ils sont tout près, sur le quai !' }];
  var PISTE = [[-261.5, -217], [-261.5, -274], [-262, -276], [-290, -284.6], [-326, -285], [-345, -284.6], [-391, -283.6], [-401, -287]];
  var QUAI = [[-401, -292], [-408, -296], [-408, -313], [-391.5, -315], [-391.5, -297]];
  var PLAGE = { x: -305, z: -361, r: 10 };
  // les rondes des patrouilles
  var RONDES = [['la place', [[-318, -290], [-318, -303.5], [-300, -308.5], [-297, -290]]], ['le port', QUAI], ['la promenade', [[-340, -344], [-300, -344], [-275, -345.5], [-300, -346], [-345, -346]]], ['la rue du Parc', TOUR], ['le quartier du Phare', [[-347.5, -170], [-347.5, -145], [-356.5, -145], [-356.5, -190], [-347.5, -190]]]];
  var BUTIN = ['une tarte aux pommes', 'le vélo du facteur', '12 paires de chaussettes', 'un nain de jardin', 'le goûter de la maîtresse', 'la perruque du maire', 'un gros saucisson'];

  // =====================================================================================
  //  4. LES 7 ENQUÊTES, étape par étape
  //     { q: numéro de l'enquête, dit: ce que dit le commissaire (étape où l'on doit lui parler) }
  //     ou { txt: la consigne, but(): où aller, debut(a), pas(a, dt), indice: ce que rappelle le commissaire, duo: rôles }
  // =====================================================================================
  function bravo(q, titre, txt, sub) { O.bravo({ title: titre, text: txt, sub: sub || '', color: '#7fc0ff' }, REG.PIECES[q], 'quete'); }
  var ETAPES = [
    // 1. La tirelire de l'école
    { q: 0, dit: 'Bienvenue au commissariat ! Je suis le commissaire Képi. La bande des Ratons Chipeurs vole toute la ville, et mes agents courent moins vite que moi. Et moi, je ne cours pas. Tiens, un badge : te voilà policier ! Première affaire : Grignote a volé la tirelire de l\'école. C\'est l\'argent de la sortie à la mer !' },
    { q: 0, txt: 'Attrape <b>Grignote</b> près de l\'école : cours, puis E quand tu es tout près', indice: 'Grignote traîne devant l\'école, rue du Parc. Il court vite, mais il s\'essouffle : c\'est là qu\'il faut l\'attraper !', but: suiveur,
      debut: function () { var n = cur; voleur({ qui: 'grignote', ch: TOUR, cri: 'Cette tirelire est à moi ! Enfin, presque !', pleure: 'Je voulais juste acheter des nouilles...', pris: function () { finir(n); } }); } },
    { q: 0, txt: 'Rapporte la <b>tirelire</b> à Nino, devant l\'école', indice: 'Rapporte la tirelire à Nino, devant l\'école.', but: function () { return ECOLE; },
      debut: function () { var n = cur; pnj({ id: 'po-nino', nom: 'Nino', ico: '🎒', col: '#2f7ad0', pitch: 1.6, look: { haut: 0x3a8ad0, taille: .72, cheveux: 0x3a2412 }, x: ECOLE.x, y: 22, z: ECOLE.z, yaw: PI, marque: function () { return '?'; }, parler: function (p) { p.dire('NOTRE TIRELIRE ! Toute l\'école va pouvoir aller voir la mer ! Tu es le meilleur policier du monde !'); finir(n); bravo(0, 'LA SORTIE EST SAUVÉE !', '🐷 Les enfants de l\'école iront à la mer', 'Grignote est en cellule : tu peux aller lui parler'); } }); } },
    // 2. Flair suit la piste
    { q: 1, dit: 'Catastrophe : plus de farine, donc plus de pain dans toute la ville ! On a volé les sacs de la boulangère. Voici Flair, notre meilleur nez. Suis-le, il va te montrer les indices.' },
    { q: 1, txt: 'Suis <b>Flair</b> et regarde les 3 indices', indice: 'Suis Flair ! S\'il s\'assoit, c\'est qu\'il t\'attend.', but: function () { return chien; }, duo: ['suis Flair', 'cherche les traces de farine'],
      debut: function (a) { var i = nk('i', 3); chien.i = i ? [0, 3, 5, 7][i] : 0; chien.mene = 1; if (i) { chien.x = INDICES[i - 1].x; chien.z = INDICES[i - 1].z; } INDICES.forEach(function (q, j) { var g = new K.Group(); K.Ln(g, [[.8, .04, .6, 0, .03, 0, 0xffffff], [.3, .05, .4, .6, .03, .3, 0xf4f0e8], [.16, .06, .2, -.6, .03, -.3, 0x8a8c98], [.16, .06, .2, -.7, .03, .4, 0x8a8c98]]); pose(g, q.x, 22, q.z); }); },
      pas: function (a, dt) {
        var i = nk('i', 3), ar = [2, 4, 6][i], n = cur; if (i >= 3) { chien.mene = 0; finir(n); return; }
        var p = G.player.pos, d = hyp(p.x - chien.x, p.z - chien.z);
        if (chien.i <= ar) { if (d < 13) { if (chien.va(PISTE[chien.i], 6.6, dt)) chien.i++; } else chien.assis(dt); }
        else { chien.renifle(dt); var q = INDICES[i]; if (O.pres(q.x, 22, q.z, 3.4) && O.pressE('regarder l\'indice 🔎')) { S().k['i' + i] = 1; O.son('pickup'); O.toast('🔎 ' + q.t, '#ffe9a8', true); O.sauver(); } }
      } },
    { q: 1, txt: 'Un, deux, trois, <b>soleil</b> ! Approche des 2 voleurs quand ils dorment, <b>ne bouge plus</b> quand ils ouvrent un œil', indice: 'Ils font la sieste au marché aux poissons, sur le quai du port. Ne bouge plus quand ils ouvrent un œil !', but: suiveur, duo: ['approche-toi', 'bloque la sortie du quai'],
      debut: function () {
        var n = cur; [['chouchou', 1], ['moustik', 3]].forEach(function (q, j) {
          if (S().k['d' + j]) return; var v = voleur({ k: 'd' + j, qui: q[0], ch: QUAI, i0: q[1], dort: 1, pleure: j ? 'Je dormais ! Ça ne compte pas !' : 'La farine, c\'était pour un gâteau géant...', pris: function () { S().k['d' + j] = 1; if (nk('d', 2) >= 2) finir(n); else O.sauver(); },
            garde: function (v, e, dt, ds) {
              if (v.etat !== 'dort') return false; var c = (T + j * 1.3) % 6.2, u = e.model.userData, pl = G.player; u.root.rotation.x = c > 4.2 ? 0 : .3; if (c > 4.2 && !v.vu && ds < 26) { v.vu = 1; O.toast('👀 Un œil s\'ouvre... NE BOUGE PLUS !', '#ffd0a0', true); O.son('villager', { pitch: 1.8, vol: .5 }); } if (c < 4) v.vu = 0;
              if (ds < 14 && c > 4.8 && hyp(pl.vel.x, pl.vel.z) > 1.4) { v.etat = 'attend'; e.model.userData.root.rotation.x = 0; }
              if (ds < REG.MENOTTES && !pl.vehicle && O.pressE('passer les menottes 🚔')) attraper(v); return true;
            } }); void v; });
        [[-404, -290], [-405.2, -291]].forEach(function (q) { var g = new K.Group(); K.Ln(g, [[.8, .9, .7, 0, .45, 0, 0xf4ecd8], [.3, .2, .3, 0, 1, 0, 0xd8c8a0]]); pose(g, q[0], 22, q[1]); });
      } },
    { q: 1, txt: 'Rapporte la <b>farine</b> à la boulangerie', indice: 'Rapporte la farine à la boulangerie, dans la Grande Rue.', but: function () { return devant('boulangerie', 2); },
      pas: function () { var n = cur; rendre(devant('boulangerie', 2), 'poser les sacs de farine 🥖', function () { finir(n); O.soigner(); bravo(1, 'IL Y A DU PAIN POUR TOUS !', '🥖 La boulangerie rouvre, et Miette t\'offre un croissant', 'Flair remue la queue'); }); } },
    // 3. Le portrait-robot
    { q: 2, dit: 'Le Grand Collier de la bijouterie a disparu. 3 témoins ont vu le voleur, mais chacun n\'a vu qu\'un morceau ! Écoute-les bien, puis trouve le coupable à la gare des bus, juste au nord du commissariat.' },
    { q: 2, txt: '', indice: 'Les 3 témoins : devant la bijouterie, sur la place, et sur la promenade de la plage.', but: function () { for (var i = 0; i < 3; i++) if (!S().k['t' + i]) return TEMOINS[i]; return null; }, duo: ['écoute les témoins de la Grande Rue', 'va voir celui de la plage'],
      debut: function () { TEMOINS.forEach(function (t, i) { pnj({ id: 'po-' + t.id, nom: t.nom, ico: t.ico, col: '#6a4a9a', pitch: 1, look: t.look, x: t.x, y: 22, z: t.z, yaw: 0, marque: function () { return S().k['t' + i] ? null : '!'; }, parler: function (n) { n.dire(t.dit, 7); S().k['t' + i] = 1; O.sauver(); } }); }); },
      dit2: function () { return 'Portrait-robot : 🎩 ' + (S().k.t0 ? '<b>chapeau de paille</b>' : '?') + ' · 🧣 ' + (S().k.t1 ? '<b>foulard rouge</b>' : '?') + ' · 🕶️ ' + (S().k.t2 ? '<b>lunettes</b>' : '?'); }, pas: function () { if (nk('t', 3) >= 3) finir(cur); } },
    { q: 2, txt: 'Trouve le coupable à la <b>gare des bus</b> : 🎩 chapeau de paille · 🧣 foulard rouge · 🕶️ lunettes', indice: 'Il lui faut les 3 à la fois : chapeau de paille, foulard rouge ET lunettes. Cherche à la gare des bus.', but: function () { return { x: GARE[0], z: GARE[1], y: 22 }; },
      debut: function () {
        var n = cur; SUSP.forEach(function (q, i) { pnj({ id: 'po-s' + i, nom: q.nom, ico: '❓', col: '#6a4a2a', pitch: .8 + i * .13, look: q.look, x: GARE[0] - 5 + (i % 3) * 4.4, y: 22, z: GARE[1] - 3 + bas(i / 3) * 6, yaw: PI / 2, parler: function (p) {
          if (!q.oui) { p.dire(q.non); O.son('hit'); return; }
          O.finDire(); S().k.x = 1; oterPnj(p); gens.splice(gens.indexOf(p), 1); O.eclat(p.x, 23, p.z, [0xffffff, 0xd8d8e0], 40); fuite(p.x, p.z);
        } }); });
        function fuite(x, z) { voleur({ qui: 'diva', eveil: 99, ch: [[x, z], [-262, -249], [-262, -272], [-272.5, -273.8], [-272.5, -227.5], [-262, -228]], cri: 'Zut ! Mon déguisement était pourtant parfait !', pleure: 'Ce collier m\'allait SI bien...', pris: function () { finir(n); } }); }
        if (S().k.x) { gens.slice().forEach(function (p) { if (p.id === 'po-s3') { gens.splice(gens.indexOf(p), 1); oterPnj(p); } }); fuite(-262, -249); }
      } },
    { q: 2, txt: 'Rapporte le <b>Grand Collier</b> à la bijouterie', indice: 'La bijouterie est dans la Grande Rue.', but: function () { return devant('bijoux', 2); },
      pas: function () { var n = cur; rendre(devant('bijoux', 2), 'rendre le Grand Collier 📿', function () { finir(n); bravo(2, 'BIEN OBSERVÉ !', '📿 Le Grand Collier brille à nouveau dans sa vitrine', 'Tu as l\'œil d\'un vrai détective'); }); } },
    // 4. La course-poursuite
    { q: 3, dit: 'ALERTE ! Cambouis s\'enfuit en fourgon avec tous les médicaments de la pharmacie ! Prends la voiture de police, juste à côté du commissariat. Reste derrière lui : le lance-filet se charge tout seul.' },
    { q: 3, txt: '', indice: 'La voiture de police est garée sur le parking, au sud du commissariat. Colle au fourgon pour charger le lance-filet, 3 fois.', but: function () { return G.player.vehicle ? act && act.f : auto && hyp(auto.pos.x - G.player.pos.x, auto.pos.z - G.player.pos.z) < 60 ? { x: auto.pos.x, y: 22, z: auto.pos.z } : act && act.f; }, duo: ['conduis la voiture de police', 'monte à côté et guide ton ami'],
      debut: function (a) { var m = mAuto('fourgon'), q = RUES[0]; pose(m, q[0], 22, q[1]); a.f = { m: m, x: q[0], z: q[1], y: 22, i: 1, yaw: 0, arret: 0 }; a.j = 0; },
      dit2: function () { var c = nk('f', 3), j = act ? act.j : 0; return (G.player.vehicle ? 'Reste derrière le <b>fourgon</b> !' : 'Monte dans la <b>voiture de police</b> (E)') + '<br>Filets : ' + '🕸️'.repeat(c) + '▫️'.repeat(3 - c) + ' &nbsp; charge ' + bas(j * 10) * 10 + ' %'; },
      pas: function (a, dt) {
        var f = a.f, v = G.player.vehicle, p = (v || G.player).pos, d = hyp(p.x - f.x, p.z - f.z), n = cur, c = nk('f', 3); dt = min(dt, .05);
        if (a.c != null && c > a.c) { f.arret = 2.2; O.eclat(f.x, 23.4, f.z, [0xffffff, 0xd8e8ff], 40); } a.c = c;
        if (c >= 3) { finir(n); O.toast('🚔 Cambouis : « Mon beau fourgon ! Bon, je me rends. Je peux garder le volant ? »', '#9fd0ff', true); return; }
        f.arret -= dt; var q = RUES[f.i], ax = q[0] - f.x, az = q[1] - f.z, l = hyp(ax, az), vit = f.arret > 0 ? 3 : d > 60 ? 6 : d < 8 ? REG.FOURGON + 3 : REG.FOURGON; if (d > 30 && !v) vit = 4;
        if (l < 1.2) f.i = (f.i + 1) % RUES.length; else { f.x += ax / l * vit * dt; f.z += az / l * vit * dt; var w = Math.atan2(-ax, -az) - f.yaw; f.yaw += Math.atan2(sin(w), cos(w)) * min(1, dt * 6); }
        f.m.position.set(f.x, 22 + abs(sin(T * 14)) * .03, f.z); f.m.rotation.y = f.yaw; f.m.visible = d < 200; f.m.userData.wheels.forEach(function (r) { r.rotation.x -= vit * dt / .36; });
        if (d < 45 && al() < dt * 8 && G.effects.puff) G.effects.puff(new K.V3(f.x + sin(f.yaw) * 2.4, 22.4, f.z + cos(f.yaw) * 2.4), { n: 1, color: 0x6a6470, size: .5, grow: 1.4, life: .9, rise: .8, spread: .3, alpha: .5 });
        if (v && d < REG.FILET && f.arret <= 0) { a.j += dt / REG.JAUGE; if (a.j >= 1) { a.j = 0; S().k['f' + c] = 1; O.son('gate'); O.toast('🕸️ Filet lancé ! ' + (c + 1) + ' / 3', '#9fe8ff', true); O.sauver(); } } else a.j = max(0, a.j - dt * .12);
      } },
    { q: 3, txt: 'Rapporte les <b>médicaments</b> à la pharmacie', indice: 'La pharmacie est dans la Grande Rue, côté port.', but: function () { return devant('pharmacie', 2); },
      pas: function () { var n = cur; rendre(devant('pharmacie', 2), 'rendre les médicaments 💊', function () { finir(n); O.soigner(); bravo(3, 'LES MALADES SONT SAUVÉS !', '💊 Papi Biscotte peut enfin soigner son rhume', 'La voiture de police est à toi quand tu veux'); }); } },
    // 5. Le faux policier
    { q: 4, dit: 'Chut... Un raton s\'est déguisé en policier, ICI, dans mon commissariat ! Il veut libérer ses amis. Parle aux 4 agents : 3 disent la vérité, 1 ment. Vérifie ce qu\'ils disent, puis reparle au menteur !' },
    { q: 4, txt: '', indice: 'Vérifie chaque phrase avec tes yeux : les cellules, la voiture dehors, le collier de Flair, l\'hélicoptère sur le toit (prends l\'ascenseur).', but: function () { return null; }, duo: ['vérifie les cellules et la voiture', 'vérifie Flair et l\'hélicoptère'],
      dit2: function () { var c = nk('a', 4); return c < 4 ? 'Parle aux <b>4 agents</b> du commissariat : ' + c + ' / 4' : 'Un agent ment ! <b>Va vérifier</b>, puis reparle au menteur'; },
      debut: function () {
        var n = cur; AGENTS.forEach(function (q, i) { var l = { haut: 0x1c3f8a, bas: 0x1a2440, chapeau: 'marin', couleurChapeau: 0x2a5ab8, ceinture: 0x14101c }, k; for (k in q.look) l[k] = q.look[k]; var w = B(q.p[0], q.p[1], q.p[2]);
          pnj({ id: 'po-a' + i, nom: q.nom, ico: '👮', col: '#1c3f8a', pitch: .8 + i * .15, look: l, x: w.x, y: w.y, z: w.z, yaw: P.cap(BAT), marque: function () { return S().k['a' + i] ? nk('a', 4) >= 4 ? '?' : null : '!'; }, parler: function (p) {
            if (!S().k['a' + i] || nk('a', 4) < 4) { p.dire(q.dit, 7); S().k['a' + i] = 1; O.sauver(); return; }
            if (!q.oui) { p.dire(q.non); O.son('hit'); return; } finir(n); O.eclat(p.x, 23, p.z, [0xffffff, 0x3a8aff], 40); O.son('alarm');
          } }); });
      } },
    { q: 4, txt: 'C\'était <b>Caméléon</b> ! Il s\'enfuit dehors, rattrape-le', indice: 'Caméléon s\'est enfui dehors, sur l\'avenue de la Gare.', but: suiveur,
      debut: function () { var n = cur; voleur({ qui: 'cameleon', sac: false, eveil: 16, ch: [[-261, -216], [-261, -250], [-261, -272], [-271.5, -274], [-271.5, -250], [-271.5, -227.5], [-271.5, -204], [-261, -204]], cri: 'Un hélicoptère rose, ça existe sûrement quelque part !', pleure: 'J\'aimais bien l\'uniforme, moi...', pris: function () { finir(n); bravo(4, 'LE FAUX POLICIER EST DÉMASQUÉ !', '🎭 Tu ne crois pas tout ce qu\'on te dit : tu vérifies !', 'Caméléon a rejoint ses amis en cellule'); } }); } },
    // 6. La nuit du grand casse
    { q: 5, dit: 'Ils attaquent la BANQUE, tous ensemble, avec l\'argent de l\'hôpital ! Il faut fermer les 3 rues avec des barrages AVANT qu\'ils sortent. Prêt ? Le temps démarre quand tu arrives devant la banque !' },
    { q: 5, txt: '', indice: 'Pose les 3 barrages dans la Grande Rue, autour de la banque, avant la fin du temps.', but: function () { if (!act.go) return devant('banque', 4); for (var i = 0; i < 3; i++) if (!S().k['b' + i]) return { x: BARR[i][0], y: 22, z: BARR[i][1] }; return null; }, duo: ['ferme le côté port', 'ferme le côté gare'],
      debut: function (a) { a.t = REG.BARRAGES; a.g = BARR.map(function (q, i) { return pose(mBarriere(), q[0], 22, q[1], q[2]); }); },
      dit2: function () { return !act.go ? 'Cours à la <b>banque</b>, dans la Grande Rue' : '🚧 Barrages : ' + nk('b', 3) + ' / 3 &nbsp; ⏱️ ' + max(0, Math.ceil(act.t)) + ' s'; },
      pas: function (a, dt) {
        var n = cur; a.g.forEach(function (g, i) { g.visible = !!S().k['b' + i]; }); if (!a.go) { if (O.dist(-331, -279) < 22) { a.go = 1; O.son('alarm'); O.toast('🚨 L\'alarme sonne ! Pose les 3 barrages !', '#ff9a8a', true); } return; }
        if (nk('b', 3) >= 3) { finir(n); return; } a.t -= dt;
        BARR.forEach(function (q, i) { if (!S().k['b' + i] && O.pres(q[0], 22, q[1], 3.6) && O.pressE('poser le barrage 🚧')) { S().k['b' + i] = 1; O.son('gate'); O.toast('🚧 Barrage posé : ' + q[3], '#9fd0ff', true); O.sauver(); } });
        if (a.t <= 0) { a.t = REG.BARRAGES; O.toast('😅 Ils comptent encore les pièces ! Vite, continue les barrages', '#ffd0a0', true); }
      } },
    { q: 5, txt: '', indice: 'Ils sont coincés dans la Grande Rue, entre les barrages. Attrape-les tous !', but: suiveur, duo: ['pousse-les vers le port', 'attends-les côté gare'],
      dit2: function () { return 'Ils sont coincés ! Attrape les <b>4 cambrioleurs</b> : ' + nk('c', 4) + ' / 4'; },
      debut: function () {
        var n = cur; BARR.forEach(function (q) { pose(mBarriere(), q[0], 22, q[1], q[2]); });
        [['grignote', 'Encore toi ? Encore moi !'], ['chouchou', 'Bon... au moins, en cellule, il y a la sieste.'], ['moustik', 'Mais qui a posé ces barrières ?!'], ['diva', 'Attention à mon pull, il est neuf !']].forEach(function (q, j) { if (S().k['c' + j]) return; voleur({ k: 'c' + j, qui: q[0], i0: j, eveil: 22, ch: j % 2 ? [[-342, -283.5], [-300, -283.5], [-300, -276.5], [-342, -276.5]] : [[-300, -282], [-343, -282], [-343, -278], [-300, -278]], cri: 'C\'est bouché partout !', pleure: q[1], pris: function () { S().k['c' + j] = 1; if (nk('c', 4) >= 4) finir(n); else O.sauver(); } }); });
      } },
    { q: 5, txt: 'Rapporte les <b>sacs de pièces</b> à la banque', indice: 'La banque est dans la Grande Rue.', but: function () { return devant('banque', 2); },
      pas: function () { var n = cur; rendre(devant('banque', 2), 'rendre les sacs 💰', function () { finir(n); bravo(5, 'LE CASSE DU SIÈCLE EST RATÉ !', '🏥 L\'hôpital pourra acheter 20 nouveaux lits', 'Il ne reste plus que leur chef...'); }); } },
    // 7. L'Aspire-Tout du Baron Razzia
    { q: 6, dit: 'Le chef de la bande est sur la plage : le BARON RAZZIA, avec l\'Aspire-Tout ! Cette machine avale tout : les parasols, les glaces, et même les moustaches. Fais-la chauffer, puis débranche ses 3 tuyaux quand elle fume. La ville compte sur toi !' },
    { q: 6, txt: '', indice: 'L\'Aspire-Tout est sur la plage, au nord de la ville. Tire dessus ou laisse-la s\'énerver : quand elle fume, débranche un tuyau !', but: function () { return act && act.e ? act.e.pos : { x: PLAGE.x, y: 22, z: PLAGE.z }; }, duo: ['fais-toi courir après', 'tire dessus et débranche les tuyaux'], debut: aspireDebut, pas: aspirePas,
      dit2: function () { var h = nk('h', 3), c = act ? min(100, bas(act.chaud)) : 0; return (act && act.fume > 0 ? '💨 Elle fume ! <b>Débranche un tuyau (E)</b> ' + Math.ceil(act.fume) + ' s' : '🔥 Fais chauffer l\'<b>Aspire-Tout</b> : ' + c + '\u00a0%') + '<br>Tuyaux débranchés : ' + h + ' / 3'; } },
    { q: 6, txt: 'Le <b>Baron Razzia</b> s\'enfuit sur la plage : attrape-le !', indice: 'Le Baron est sur la plage. Il est fort, mais il est lourd !', but: suiveur,
      debut: function () { var n = cur, x = PLAGE.x, z = PLAGE.z; voleur({ qui: 'baron', eveil: 60, ch: [[x, z], [x + 20, z + 2], [x + 20, z + 9], [x - 16, z + 9], [x - 16, z - 4], [x, z - 5]], cri: 'Mon Aspire-Tout ! Des années de bêtises, fichues !', pleure: 'Un héros aussi petit... et aussi rapide ! Chapeau.', pris: function () { finir(n); O.son('victory'); } }); } },
    { q: 6, dit: 'TOUTE la bande est derrière les vitres ! Et devine quoi : les Ratons promettent de réparer ce qu\'ils ont cassé. Au nom de la ville, je te nomme COMMISSAIRE D\'HONNEUR. Garde ton badge : si tu t\'ennuies, j\'ai toujours une patrouille pour toi !', fin: 1 }
  ];
  var FIN = ETAPES.length, NOMS = ['La tirelire de l\'école', 'Flair suit la piste', 'Le portrait-robot', 'La course-poursuite', 'Le faux policier', 'La nuit du grand casse', 'L\'Aspire-Tout'];
  function suiveur() { var b = null, d = 1e9, p = G.player.pos; voleurs.forEach(function (v) { if (v.pris || v.e.dead) return; var q = hyp(v.e.pos.x - p.x, v.e.pos.z - p.z); if (q < d) { d = q; b = v.e.pos; } }); return b; }

  // ---- l'Aspire-Tout : un gros aspirateur à chenilles. Un coup le fait chauffer, aspirer aussi. À 100 %, il fume : on débranche un tuyau.
  function mAspire() {
    var g = new K.Group(), R = 0xc83a3a, N = 0x2a2834, J = 0xffc23b; K.Ln(g, [[4, .9, 4.6, 0, .5, 0, N], [3.4, 2.6, 3.4, 0, 2.2, .3, R], [3.5, .3, 3.5, 0, 2, .3, J], [2.4, .5, 2.4, 0, 3.7, .3, N], [1.6, .9, .2, 0, 2.9, -1.44, 0xffffff], [.4, .5, .12, -.4, 2.9, -1.56, N], [.4, .5, .12, .4, 2.9, -1.56, N], [1.7, .22, .24, 0, 3.45, -1.5, N, 0, 0, .12], [.6, .6, 1.6, 0, 1.2, -2.2, 0x8a8c98], [2.8, .7, .8, 0, .7, -3.2, J], [2.5, .4, .2, 0, .6, -3.6, 0x14101c]]);
    [-1, 1].forEach(function (s) { K.Ln(g, [[.7, 1.1, 4.8, s * 2.1, .56, 0, 0x14101c], [.74, .5, .5, s * 2.1, .56, -1.6, 0x8a8c98], [.74, .5, .5, s * 2.1, .56, 0, 0x8a8c98], [.74, .5, .5, s * 2.1, .56, 1.6, 0x8a8c98]]); });
    g.userData.tuyaux = [[-1.9, 2.4, .4], [1.9, 2.4, .4], [0, 2.6, 2.3]].map(function (q) { return K.Ln(g, [[.5, 1.8, .5, 0, 0, 0, 0x5ae0ff], [.6, .2, .6, 0, .7, 0, 0xffffff], [.6, .2, .6, 0, -.7, 0, 0xffffff]], q[0], q[1], q[2]); });
    var b = raton(BANDE.baron); b.position.set(0, 3.9, .3); b.scale.setScalar(.9); g.add(b); g.userData.baron = b; return g;
  }
  function aspireDebut(a) {
    a.chaud = 0; a.fume = 0; a.cy = 0; a.h = nk('h', 3); var m = mAspire(); m.userData.tuyaux.forEach(function (t, i) { t.visible = !S().k['h' + i]; });
    a.e = O.ennemi({ type: 'aspire', home: 'police', nom: 'L\'ASPIRE-TOUT', hp: 1e6, w: 2.3, h: 4, aggro: 0, modele: m, x: PLAGE.x, y: MT(PLAGE.x, PLAGE.z, 24), z: PLAGE.z, touche: function (e, n) { e.hp = e.hpMax; if (a.fume <= 0) a.chaud += min(6, 1.5 + n * .06); }, update: function (e, dt, j) { aspireVit(a, e, min(dt, .05), j || G.player); } });
    a.e.mcPolice = 1; voleurs.push({ e: a.e, d: {}, pris: true });
  }
  function aspireVit(a, e, dt, j) {
    var p = j.pos, dx = p.x - e.pos.x, dz = p.z - e.pos.z, d = hyp(dx, dz) || 1, loin = d > 55, u = e.model.userData; OC.animer(u.baron, e.t, false, true);
    if (loin || j.dead) return;
    if (a.fume > 0) { a.fume -= dt; if (al() < dt * 14 && G.effects.puff) G.effects.puff(new K.V3(e.pos.x, e.pos.y + 4, e.pos.z), { n: 1, color: 0xd8d8e0, size: 1, grow: 2.6, life: 1.6, rise: 3, spread: 1.2, alpha: .6 }); e.model.rotation.z = sin(T * 30) * .02; if (a.fume <= 0) { a.chaud = 25; O.toast('🥶 Elle a refroidi ! Fais-la chauffer encore', '#cfe8ff', true); } return; }
    e.model.rotation.z = 0; if (a.chaud >= 100) { a.fume = 9; O.son('explode', { vol: .5 }); O.toast('💨 ELLE FUME ! Débranche un tuyau bleu !', '#9fe8ff', true); return; }
    a.cy += dt; var c = a.cy % 9, asp = c > 3.4 && c < 7, w = Math.atan2(-dx, -dz) - e.yaw; e.yaw += Math.atan2(sin(w), cos(w)) * min(1, dt * (asp ? .5 : 1.7)); e.model.rotation.y = e.yaw;
    if (asp) {   // elle aspire tout droit devant elle : on s'écarte sur le côté
      a.chaud += dt * 5; if (c < 3.4 + dt * 1.5) { O.son('alarm', { vol: .4 }); O.toast('🌪️ Elle aspire ! Écarte-toi de son nez', '#ffd0a0', true); } var fx = -sin(e.yaw), fz = -cos(e.yaw), av = (dx * fx + dz * fz) / d;
      if (av > .8 && d < 22) { j.vel.x -= dx / d * 34 * dt; j.vel.z -= dz / d * 34 * dt; }
      if (al() < dt * 20 && G.effects.puff) { var r = 4 + al() * 12, l = (al() - .5) * r * .7; G.effects.puff(new K.V3(e.pos.x + fx * r - fz * l, e.pos.y + .8 + al(), e.pos.z + fz * r + fx * l), { n: 1, color: 0xe8d8a0, size: .4, grow: .2, life: .5, rise: .2, spread: .2, alpha: .7, vel: new K.V3(-fx * 16, 0, -fz * 16) }); }
    } else if (d > 5) { var nx = e.pos.x + dx / d * 3.4 * dt, nz = e.pos.z + dz / d * 3.4 * dt; if (hyp(nx - PLAGE.x, nz - PLAGE.z) < PLAGE.r) { e.pos.x = nx; e.pos.z = nz; } }
    if (c > 7.4 && !a.tir) { a.tir = 1; for (var i = -1; i <= 1; i++) { var an = Math.atan2(dx, dz) + i * .28; O.tir({ x: e.pos.x, y: e.pos.y + 3.2, z: e.pos.z, dx: sin(an) * d, dy: 1.5, dz: cos(an) * d, vitesse: 15, dmg: 7, ennemi: true, taille: .5, couleur: [0xff8ab0, 0xffe04a, 0x7ad4c0][i + 1], gravite: 5, vie: 4 }); } O.son('shoot'); } if (c < 1) a.tir = 0;
    if (d < 3.6 && e.t > (a.cd || 0) && abs(p.y - e.pos.y) < 3) { a.cd = e.t + 1.4; j.hurt(9, e.pos.clone()); }
    e.pos.y += (MT(e.pos.x, e.pos.z, e.pos.y) - e.pos.y) * min(1, dt * 4);
  }
  function aspirePas(a, dt) {
    var h = nk('h', 3), e = a.e, n = cur, u = e.model.userData; u.tuyaux.forEach(function (t, i) { t.visible = !S().k['h' + i]; });
    if (h > a.h) { a.h = h; a.fume = 0; a.chaud = 0; O.eclat(e.pos.x, e.pos.y + 3, e.pos.z, [0x5ae0ff, 0xffffff, 0xff8ab0, 0xffe04a], 70); }
    if (h >= 3) { O.son('explode'); O.eclat(e.pos.x, e.pos.y + 2, e.pos.z, [0xffc23b, 0xff5a3a, 0xffffff, 0x5ae0ff], 120); G.effects.addShake(.5); finir(n); return; }
    if (a.fume > 0 && O.dist(e.pos.x, e.pos.z) < 5.2 && O.pressE('débrancher un tuyau 🔧')) { S().k['h' + h] = 1; O.son('gate'); O.toast('🔧 Tuyau débranché ! ' + (h + 1) + ' / 3', '#9fe8ff', true); O.sauver(); }
  }

  // =====================================================================================
  //  5. FLAIR, LA PATROUILLE, LES CELLULES
  // =====================================================================================
  function creerChien() {
    var q = B(3, 4.4), m = mChien(); O.racine.add(m); chien = { m: m, x: q.x, y: 22.2, z: q.z, x0: q.x, z0: q.z, yaw: P.cap(BAT), mene: 0, i: 0, ph: 0 };
    chien.va = function (c, v, dt) { var ax = c[0] - chien.x, az = c[1] - chien.z, l = hyp(ax, az); chien.pose = 0; if (l < v * dt + .1) return true; chien.x += ax / l * v * dt; chien.z += az / l * v * dt; chien.yaw = Math.atan2(-ax, -az); chien.court = 1; return false; };
    chien.assis = function (dt) { chien.court = 0; chien.pose = 1; chien.ab = (chien.ab || 0) - dt; if (chien.ab <= 0) { chien.ab = 4; O.son('villager', { pitch: .55, vol: .7 }); O.toast('🐶 Ouaf ! Flair t\'attend, suis le rayon bleu', '#ffe9a8'); } var p = G.player.pos; chien.yaw = Math.atan2(-(p.x - chien.x), -(p.z - chien.z)); };
    chien.renifle = function () { chien.court = 0; chien.pose = 2; };
  }
  function vieChien(dt, d) {
    if (!chien.mene && (chien.x !== chien.x0 || chien.z !== chien.z0)) { chien.x = chien.x0; chien.z = chien.z0; chien.pose = 1; chien.court = 0; chien.yaw = P.cap(BAT); }
    var u = chien.m.userData.p, w = chien.court ? sin(T * 14) * .8 : 0, y = chien.mene ? MT(chien.x, chien.z, 23) : 22.3, a = chien.yaw - chien.m.rotation.y; chien.y = y;
    chien.m.visible = O.dist(chien.x, chien.z) < (chien.mene ? 90 : 26); if (!chien.m.visible) return; chien.m.position.set(chien.x, y + (chien.court ? abs(w) * .06 : 0), chien.z); chien.m.rotation.y += Math.atan2(sin(a), cos(a)) * min(1, dt * 9);
    u.pat[0].rotation.x = u.pat[3].rotation.x = w; u.pat[1].rotation.x = u.pat[2].rotation.x = -w; u.queue.rotation.y = sin(T * 12) * .5; u.tete.rotation.x = chien.pose === 2 ? .7 + sin(T * 10) * .1 : 0; u.tete.rotation.z = chien.pose === 1 ? sin(T * 1.5) * .18 : 0;
    if (!chien.mene && O.pres(chien.x, 22, chien.z, 2.2) && O.pressE('caresser Flair 🐶')) { O.eclat(chien.x, 23.6, chien.z, [0xff6a9a, 0xff9ac0], 14); O.son('villager', { pitch: .55 }); O.toast('🐶 Flair est content. Il te fait un bisou mouillé !', '#ffd0e0'); }
  }
  function lancerPatrouille(n) {
    if (patrouille) { n.dire('Le voleur est vers ' + patrouille.ou + ' ! Suis le rayon bleu !'); return; }
    var r = RONDES[(S().pat * 3 + bas(al() * 2)) % RONDES.length], qui = ['grignote', 'chouchou', 'moustik', 'diva', 'cambouis', 'cameleon'][bas(al() * 6)], bu = BUTIN[bas(al() * BUTIN.length)]; n.dire('Patrouille ! ' + BANDE[qui].nom + ' a recommencé : il paraît que ' + bu + ' a disparu vers ' + r[0] + '. File !');
    patrouille = { ou: r[0], bu: bu, v: voleur({ qui: qui, ch: r[1], i0: 0, pris: function () { patrouille = null; S().pat++; O.toast('🚔 Patrouille n° ' + S().pat + ' réussie : ' + bu + ' est de retour ! ' + O.payer(REG.PATROUILLE, 'quete'), '#9fd0ff', true); if (S().pat === 10) O.medaille('po-pat', 'Super patrouilleur', '🚔', 'Réussir 10 patrouilles'); voleurs = []; O.sauver(); } }) };
  }
  // qui est derrière les vitres ? (un raton par affaire résolue ; pendant le casse et la fuite de Caméléon, les cellules ne changent pas)
  var GEOLE = [['grignote', 2, 2.6, 'La soupe est bonne, ici. J\'en ai volé une deuxième. Oups.'], ['chouchou', 6, 4.4, 'Chuuut. Je dors.'], ['moustik', 6, 1.8, 'J\'ai compté les briques : il y en a 1 212. Non, 1 213.'], ['diva', 10, 9, 'Cette couverture ne va PAS avec mon pull.'], ['cambouis', 13, 11.2, 'Ta voiture fait un drôle de bruit. Je pourrais la réparer, tu sais !'], ['cameleon', 17, 15.4, 'Moi ? Je suis un vrai policier qui teste la cellule.'], ['baron', FIN - 1, 17.6, 'Tu as gagné, petit héros. Je vais apprendre un vrai métier : ramasser les déchets de la plage... avec un aspirateur !']];
  function majGeole() {
    GEOLE.forEach(function (g, i) {
      var la = S().n >= g[1] && !(S().n >= 17 && S().n < 20 && /grignote|chouchou|moustik|diva/.test(g[0])) || S().n >= FIN; if (la && !geoles[i]) { var q = B(g[2], 11.7), b = BANDE[g[0]]; geoles[i] = O.pnj({ id: 'po-g' + i, nom: b.nom, ico: '🦝', col: '#5a5a6a', pitch: 1.5, modele: raton(b), x: q.x, y: 22, z: q.z, yaw: P.cap(BAT), parler: function (n) { n.dire(g[3]); } }); } else if (!la && geoles[i]) { oterPnj(geoles[i]); geoles[i] = null; }
    });
  }

  // =====================================================================================
  //  6. LE MODULE
  // =====================================================================================
  function parlerKepi(n) {
    var s = S(), e = ETAPES[s.n]; if (!e) { lancerPatrouille(n); return; }
    if (e.dit) { n.dire(e.dit, max(8, e.dit.length * .055)); O.son('gate'); if (!s.bonjour) s.bonjour = 1; var c = s.n; finir(c); if (e.fin) { O.bravo({ title: 'COMMISSAIRE D\'HONNEUR !', text: '🚔 Choops-sur-Mer peut dormir tranquille, grâce à toi', sub: 'Reparle à Képi pour partir en patrouille', color: '#ffd34d' }, REG.PIECES[6], 'quete'); O.medaille('po-honneur', 'Commissaire d\'honneur', '🚔', 'Arrêter toute la bande des Ratons Chipeurs'); } }
    else n.dire('Enquête ' + (e.q + 1) + ', « ' + NOMS[e.q] + ' ». ' + e.indice);
  }
  M.init = function (o) {
    O = o; K = O.K; G = O.game; var uni = { haut: 0x1c3f8a, bas: 0x1a2440, ceinture: 0x14101c, chapeau: 'marin', couleurChapeau: 0x2a5ab8 }, L = function (p) { var r = {}, k; for (k in uni) r[k] = uni[k]; for (k in p) r[k] = p[k]; return r; }, q = B(9, 7.7);
    kepi = O.pnj({ id: 'po-kepi', nom: 'Commissaire Képi', ico: '👮', col: '#1c3f8a', pitch: .7, look: L({ moustache: 0xd8d8e0, cheveux: 0xd8d8e0, taille: 1.1 }), x: q.x, y: 22, z: q.z, yaw: P.cap(BAT), marque: function () { var e = ETAPES[S().n]; return e && e.dit ? S().n && !e.fin ? '!' : e.fin ? '?' : '!' : null; }, parler: parlerKepi });
    var i1 = 0, D1 = ['La nuit, le gyrophare bleu du toit se voit depuis la plage !', 'L\'ascenseur doré monte à la salle d\'enquête, puis à la salle de repos, puis sur le toit.', 'Pour attraper un voleur, attends qu\'il soit essoufflé. Et n\'oublie pas de respirer, toi aussi.'];
    q = B(6.2, -1.4); fixes.push(O.pnj({ id: 'po-sifflet', nom: 'Brigadière Sifflet', ico: '👮‍♀️', col: '#1c3f8a', pitch: 1.25, look: L({ cheveux: 0x3a2412, couettes: 1 }), x: q.x, y: 22, z: q.z, yaw: P.cap(BAT), parler: function (n) { n.dire(S().n ? D1[i1++ % 3] : 'Halte ! Ah, c\'est toi le héros ? Le commissaire Képi t\'attend à l\'accueil. Il a mangé tout le stock de biscuits tellement il est inquiet.'); } }));
    // le toit : l'hélicoptère blanc et bleu, sa piste, et le gyrophare ; dehors : l'étoile et le parking
    var h = B(10, 8, 3), g = new K.Group(), ro = [], y = h.y; K.Ln(g, [[8, .06, 8, 0, .04, 0, 0x3a4254], [.6, .04, 4, -1.4, .09, 0, 0xffffff], [.6, .04, 4, 1.4, .09, 0, 0xffffff], [2.4, .04, .6, 0, .09, 0, 0xffffff],
      [1.9, 1.7, 2.8, 0, 1.6, -.6, 0xffffff], [1.94, .5, 2.84, 0, 1.4, -.6, 0x2a5ab8], [1.6, .9, .5, 0, 1.75, -2.1, 0x26323e], [.5, .5, 3.4, 0, 1.9, 2.4, 0xffffff], [.2, 1.3, .7, 0, 2.4, 4, 0x2a5ab8], [.3, .5, .3, 0, 2.65, -.5, 0x30343c], [.12, .12, 3.4, -.9, .3, -.5, 0x30343c], [.12, .12, 3.4, .9, .3, -.5, 0x30343c], [.1, .6, .1, -.9, .55, -1.2, 0x30343c], [.1, .6, .1, .9, .55, -1.2, 0x30343c], [.1, .6, .1, -.9, .55, .4, 0x30343c], [.1, .6, .1, .9, .55, .4, 0x30343c], [.24, .1, 7, 0, 2.95, -.5, 0x30343c], [7, .1, .24, 0, 2.95, -.5, 0x30343c]]);
    g.position.set(h.x, y, h.z); g.rotation.y = PI / 2; O.racine.add(g); fixes.g = [g];
    var f = P.pt(BAT, 10, -.25), e2 = new K.Group(); K.Ln(e2, [[1.7, 1.7, .2, 0, 0, 0, 0xffd34d], [1.7, 1.7, .2, 0, 0, 0, 0xffd34d, 0, 0, PI / 4], [1.1, 1.1, .26, 0, 0, 0, 0x1c3f8a], [.5, .5, .32, 0, 0, 0, 0xffffff, 0, 0, PI / 4]]); e2.position.set(f.x, 32.4, f.z); e2.rotation.y = P.cap(BAT); O.racine.add(e2); fixes.g.push(e2);
    fixes.gy = [B(1.5, 1.2, 3), B(19.5, 1.2, 3)].map(function (q, i) { var b = new K.Mesh(new K.Box(.7, .6, .7), new K.Basic({ color: i ? 0xff3a3a : 0x3a8aff })); b.position.set(q.x, q.y + .5, q.z); O.racine.add(b); fixes.g.push(b); return b; });
    fixes.g.forEach(function (g) { g.traverse(function (o) { o.castShadow = false; }); });
    creerChien();
    var C0 = G.vehicles && G.vehicles.cars && G.vehicles.cars[0]; if (C0) try { auto = new C0.constructor(G, { x: -254, y: 22, z: -201.5, yaw: PI / 2 }, { name: 'la voiture de police', model: function () { return mAuto('police'); } }); G.vehicles.list.push(auto); G.vehicles.cars.push(auto); } catch (er) { console.error('police voiture', er); }
    majGeole();
  };
  function entrer(n) {
    var avant = cur; ranger(); cur = n; patrouille = null; chien.mene = 0; majGeole(); var e = ETAPES[n]; if (!e) return; act = {}; if (e.debut) e.debut(act);
    if (avant >= 0 && moi !== n && n > avant) O.toast('👫 Ton ami a fait avancer l\'enquête !', '#c8ff9a');
  }
  function bandeau(t) {
    if (t === texte) return; texte = t;
    if (!document.getElementById('po-css')) { var st = document.createElement('style'); st.id = 'po-css'; st.textContent = '#oc-info .po-i{display:block;white-space:normal;text-align:center;width:max-content;max-width:min(33vw,440px);font-size:.85em;line-height:1.25;letter-spacing:.3px}'; document.head.appendChild(st); }
    O.bandeau(t && '<span class="po-i">' + t + '</span>');
  }
  var LOTS = { 4: ['i', 3], 5: ['d', 2, 1], 18: ['b', 3], 19: ['c', 4, 1] };
  M.update = function (dt) {
    T += dt; M.tic = (M.tic || 0) + 1; var p = G.player.pos, d = hyp(p.x + 305, p.z + 262), n = S().n;
    if (d > REG.LOIN) { if (cur !== -1) { ranger(); cur = -1; patrouille = null; bandeau(''); fixes.g.forEach(function (g) { g.visible = false; }); chien.m.visible = false; } return; }
    if (n !== cur) { entrer(n); if (S().n !== cur) return; fixes.g.forEach(function (g) { g.visible = true; }); }
    if (p.x > -249.45 && p.x < -245 && p.z > -226 && p.z < -208 && p.y > 21.8 && p.y < 25.4) p.x = -249.45;   // les barreaux des cellules
    // fluidité : ceux qui sont dedans ne se dessinent que quand on peut les voir
    if (M.tic % 8 === 0) { var db = O.dist(-251, -217); kepi.visible = db < 30; geoles.forEach(function (g) { if (g) g.visible = db < 20; }); fixes[0].visible = db < 55; fixes.g.forEach(function (g) { g.visible = db < 150; }); }
    vieChien(dt); var e = ETAPES[n], c = bas(T * 4) % 2;
    if (O.dist(-251, -217) < 160) { fixes.gy[0].visible = !c; fixes.gy[1].visible = !!c; }
    if (auto) { var dedans = G.player.vehicle === auto; auto.model.userData.feux.forEach(function (f, i) { f.visible = !dedans || bas(T * 6) % 2 === i; }); if (dedans && T > (M.sir || 0) && auto.speed > 5) { M.sir = T + 3.4; O.son('alarm', { vol: .22, pitch: 1.35 }); } }
    if (!S().bonjour && M.tic % 40 === 0 && d < 120 && O.talk <= 0 && !M.dit) { M.dit = 1; O.popup({ title: 'NOUVEAU : LE COMMISSARIAT !', text: '🚨 Des voleurs dans la ville ! Le commissaire Képi cherche un héros', sub: 'Le grand bâtiment blanc et bleu, avenue de la Gare (étoile dorée)', color: '#7fc0ff' }); }
    // à deux : ce que l'ami a déjà attrapé disparaît ici, et une étape se valide même si on finit pile en même temps
    var L = LOTS[n]; if (L) { if (L[2]) voleurs.forEach(function (v) { if (!v.pris && v.d.k && S().k[v.d.k]) { v.pris = true; v.e.die(true); G.later(0, menage); } }); if (nk(L[0], L[1]) >= L[1]) { finir(n); return; } }
    if (e && act && e.pas) { e.pas(act, dt); if (S().n !== n) return; }
    // la consigne et le rayon bleu
    var q = null; if (e && !e.dit) q = e.but && e.but(); else if (patrouille) q = suiveur(); else if (e && S().bonjour) q = kepi; vise(q && O.dist(q.x, q.z) > 5 ? q : null);
    if (M.tic % 6 === 0) { var VI = OC.modules.filter(function (m) { return m.id === 'ville'; })[0]; if (VI && VI.liv) { texte = '?'; } else bandeau(e && !e.dit ? '🚔 ' + (e.dit2 ? e.dit2() : e.txt) : patrouille ? '🚔 Patrouille : attrape le voleur vers <b>' + patrouille.ou + '</b>' : ''); }
  };
  M.sync = function () { if (O && cur !== -1 && S().n === cur) majGeole(); };
  M.outils = { ETAPES: ETAPES, get cur() { return cur; }, get act() { return act; }, get voleurs() { return voleurs; }, get auto() { return auto; }, get chien() { return chien; }, get kepi() { return kepi; } };
  OC.police = M; OC.module(M);
})();
