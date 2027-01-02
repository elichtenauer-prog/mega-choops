/* MEGA CHOOPS - LA BANDE DES PSCHITT : les graffitis de Choops-sur-Mer (janvier 2027)
   Une histoire à nous : Zazou, Bidon et Mamie Fluo remettent des couleurs sur les murs, Monsieur Beige et ses robots-rouleaux, les Beigeos, repassent tout en beige.
   On ne peint que les murs marqués d'une étoile : leur propriétaire a dit oui.
   Ici : les murs peignables, les étiquettes libres (touche L), les caisses de bombes, le vieux dépôt du métro sous le parc, 8 missions.
   Les dessins sont dans graffiti-dessins.js, l'écran de peinture dans graffiti-atelier.js.
   Partie gardée (et partagée à deux, règle de /jeu-mode-duo) : s.n étape en cours ; s.k morceaux d'étape ; s.f murs déjà peints une fois ; s.c caisses trouvées ;
     s.p peintures { 'mur_numéro': code } ; s.tags { id: 'x*2,y*2,z*2,face,grand|code' } ; s.d carnet { id: suite de nombres }.
   Ne jamais réordonner ETAPES : s.n est enregistré. Brancher un autre lieu : MCGraffiti.mur({...}) et MCGraffiti.entrerMetro(). */
(function () {
  'use strict';
  var OC = window.MCOcean, D = window.MCGraff, AT = window.MCGraffAtelier; if (!OC || !OC.villePlan || !D || !AT) return;
  var P = OC.villePlan, PAR = P.PAR, PI = Math.PI, hyp = Math.hypot, abs = Math.abs, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, bas = Math.floor, al = Math.random;
  // ---------- réglages ----------
  var REG = {
    LOIN: 300, VOIR: 95, OUBLI: 125,        // au-delà de LOIN rien ne tourne ; une peinture est fabriquée à VOIR et rendue à OUBLI
    TEX: 1024, TEX_TEL: 512,                // largeur d'une peinture, ordi et téléphone
    TAGS: 40, PORTEE: 7,                    // étiquettes libres gardées, distance pour en poser une
    BEIGEO: 4.6, CHARGE: 12.5, DEGATS: 9,   // vitesse d'un Beigeo, du Maxi-Rouleau, et ce qu'il fait mal
    FUTS: 3,                                // fûts de peinture à lui faire percuter
    PIECES: { premier: 100, trois: 200, caisses: 150, beigeos: 200, tour: 250, wagons: 250, rouleau: 400, fin: 500, caisse: 15, tous: 500, metro: 300 }
  };
  var K, O, G, W, T = 0, tic = 0, tel = false, cur = -1, act = null, MURS = [], parId = {}, TAGS = {}, gens = {}, decor = [], rayon = null, texte = '', bt = null, dernier = 'm0.2.1.3.CHOOPS', grand = true, craie = null, loin = true;
  var M = { id: 'graffiti', etat: function () { return { n: 0, k: {}, f: {}, c: {}, p: {}, tags: {}, d: {}, metro: 0, tous: 0 }; } };
  function S() { return M.s; } function nb(o) { var n = 0; for (var k in o) if (o[k]) n++; return n; } function nk(p, n) { var c = 0; for (var i = 0; i < n; i++) if (S().k[p + i]) c++; return c; }
  function monde() { return window.MCMondes && MCMondes.actuel ? MCMondes.actuel() : O.I.world; }
  function bombes() { var r = []; D.BOMBES.forEach(function (b, i) { if (!b[3] || S().c[b[3]]) r.push(i); }); return r; }
  function dans(id, u, k, e) { var b = PAR[id], p = P.pt(b, 1.6 + (b.W - 3.2) * u, 1.6 + (b.D - 3.2) * k); return { x: p.x, z: p.z, y: e ? 27 + (e - 1) * 4 : 22 }; }

  // =====================================================================================
  //  1. LE VIEUX DÉPÔT, SOUS LE PARC : de vrais blocs (x -345 à -309, z -261 à -229, on marche à y = 10)
  // =====================================================================================
  var DEP = { x0: -344, z0: -260, x1: -310, z1: -230, y: 10, h: 18 }, TRAPPE = { x: -322.5, y: 22, z: -240.5 }, ARR = { x: -313.5, y: 10.1, z: -234.5, yaw: PI / 2 }, WAG = [-339, -328, -317], WC = [0x3f6f8a, 0x8a4a3a, 0x4f7a4a];
  var PHAROS = [[-341, -247.5], [-327, -239.5], [-313, -248]], FUTS = [[-338, -236.5], [-331.5, -244], [-323, -235.5], [-318, -244], [-341.5, -242.5]];
  OC.creux(DEP.x0, DEP.y, DEP.z0, DEP.x1, DEP.h - 1, DEP.z1);
  OC.chantier(function (C) {
    var v = C.v, x, y, z, i, sol = v.DALLEF || v.CONCRETE; C.poser(DEP.x0 - 2, DEP.z0 - 2, DEP.x1 + 2, DEP.z1 + 2);
    for (x = DEP.x0 - 1; x <= DEP.x1 + 1; x++) for (z = DEP.z0 - 1; z <= DEP.z1 + 1; z++) {
      var mur = x < DEP.x0 || x > DEP.x1 || z < DEP.z0 || z > DEP.z1; C.set(x, DEP.y - 1, z, z <= -253 ? v.GRAVEL : z === -252 ? v.GOLDBRICK : (x + z) % 7 === 0 ? v.STONE : v.CONCRETE); C.set(x, DEP.h, z, !mur && x % 6 === 0 && (z === -233 || z === -240 || z === -247) ? v.LAMP : v.CONCRETE);
      for (y = DEP.y; y < DEP.h; y++) C.set(x, y, z, mur ? (y === DEP.y + 3 ? v.MARBLE : v.BRICK) : 0);
    } void sol;
    // les piliers, et les trois wagons de marchandises (des caisses pleines, sans fenêtre : de belles toiles)
    [-336, -318].forEach(function (a, n) { for (y = DEP.y; y < DEP.h; y++) { C.set(n ? -322 : -334, y, -250, v.MARBLE); C.set(a, y, -232, v.MARBLE); } });
    for (i = 0; i < 3; i++) for (x = WAG[i] - 4; x <= WAG[i] + 4; x++) for (z = -258; z <= -256; z++) for (y = DEP.y + 1; y <= DEP.y + 4; y++) C.set(x, y, z, v.METALF || v.IRON);
    // le mur libre, sur le toit de la Tour Choops, tourné vers la rue
    var b = PAR.tourchoops, q; for (i = 1; i <= 11; i++) for (y = 59; y <= 63; y++) { q = P.pt(b, i + .5, b.D - 1.5); C.set(bas(q.x), y, bas(q.z), v.CONCRETE); }
  }, 3);

  // =====================================================================================
  //  2. LES MURS : un panneau de peinture collé devant un vrai mur
  // =====================================================================================
  // un côté de bâtiment : c = 'g' (gauche), 'd' (droite) vu de la rue, ou 'k' (derrière), k = milieu, w = largeur (toujours deux fois la hauteur), y = le bas
  function cote(id, nom, bid, c, k, w, y) { var b = PAR[bid]; if (!b) return; var s = c === 'g' ? -1 : 1, q = c === 'k' ? P.pt(b, k, b.D + .12) : P.pt(b, c === 'g' ? -.12 : b.W + .12, k); mur({ id: id, nom: nom, x: q.x, y: (y || 22.25) + w / 4, z: q.z, yaw: c === 'k' ? P.cap(b) : Math.atan2(b.ux * s, b.uz * s), w: w, h: w / 2 }); }
  function mur(d) {   // appelable par les autres chantiers : voir l'en-tête
    var m = parId[d.id]; if (m) { vider(m); MURS.splice(MURS.indexOf(m), 1); } m = { id: String(d.id), nom: !d.nom ? 'le mur' : /^(l[ea'’]|les|un)/i.test(d.nom) ? d.nom : 'le ' + d.nom.charAt(0).toLowerCase() + d.nom.slice(1), x: d.x, y: d.y, z: d.z, yaw: d.yaw || 0, w: d.w || 8, h: d.h || (d.w || 8) / 2, monde: d.monde || 'iles', racine: d.racine || null, sig: '', bloc: d.bloc }; m.nx = sin(m.yaw); m.nz = cos(m.yaw); parId[m.id] = m; MURS.push(m); return m;
  }
  var TROIS = ['ecole', 'boulangerie', 'surf'];
  function listeMurs() {
    cote('atelier', 'le mur de l\'atelier', 'brocante', 'd', 4.5, 7.6); cote('ecole', 'le mur de l\'école', 'ecole', 'g', 6.5, 9.4); cote('boulangerie', 'le mur de la boulangerie', 'boulangerie', 'g', 6, 8.8); cote('surf', 'le mur du magasin de surf', 'immeuble2', 'g', 5.6, 9.4);
    cote('cinema', 'le mur du cinéma', 'cinema', 'g', 14.4, 8.8); cote('fleurs', 'le mur de la fleuriste', 'fleuriste', 'd', 6, 8.8); cote('jouets', 'le mur du Coffre à Jouets', 'jouets', 'd', 6, 8.4); cote('cafe', 'le mur du café', 'cafe', 'g', 6, 8.4);
    cote('garage', 'le mur du garage', 'garage', 'd', 7.5, 9.4); cote('musee', 'le mur du musée', 'musee', 'd', 6.5, 8.8); cote('bonbons', 'le mur de la confiserie', 'bonbons', 'k', 5, 8.4); cote('hotel', 'le mur du Grand Hôtel', 'hotelmer', 'g', 5.4, 9.4);
    var b = PAR.tourchoops, q = P.pt(b, 6.5, b.D - 2.12), c = P.cap(b); mur({ id: 'tour', nom: 'le mur du ciel', x: q.x, y: 61.55, z: q.z, yaw: Math.atan2(-b.kx, -b.kz), w: 9.6, h: 4.8 }); void c;
    WAG.forEach(function (x, i) { mur({ id: 'wagon' + i, nom: 'le wagon ' + (i + 1), x: x + .5, y: 13, z: -254.86, yaw: 0, w: 7.8, h: 3.9 }); });
    mur({ id: 'grand', nom: 'le Grand Mur', x: -326.5, y: 13.8, z: -230 + .84, yaw: PI, w: 14, h: 7 });
    mur({ id: 'tours', nom: 'le mur du quartier des tours', x: -160, y: 26, z: -288.86, yaw: 0, w: 15, h: 7.5, bloc: [-160, 25, -290] });   // construit par la branche ville-super-heros : ne se montre que s'il existe
  }
  function derniere(id) { var p = S().p, r = -1, c = ''; for (var k in p) { var i = k.lastIndexOf('_'); if (k.slice(0, i) === id && +k.slice(i + 1) > r) { r = +k.slice(i + 1); c = p[k]; } } return [r, c]; }
  function vider(m) { if (m.mesh) { if (m.mesh.parent) m.mesh.parent.remove(m.mesh); m.mesh.geometry.dispose(); if (m.mesh.material.map && m.mesh.material.map !== craie) m.mesh.material.map.dispose(); m.mesh.material.dispose(); m.mesh = null; } m.sig = ''; }
  function texture(w, f) { var c = document.createElement('canvas'); c.width = w; c.height = w / 2; f(c.getContext('2d'), w, w / 2); var t = new K.CanvasTex(c); t.colorSpace = 'srgb'; t.anisotropy = 4; return t; }
  function carnet(id) { return S().d[id] ? [].concat(S().d[id].a || [], S().d[id].b || [], S().d[id].c || []) : null; }
  function dessineCraie(c, w, h) { c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = w / 110; c.setLineDash([w / 22, w / 40]); c.lineCap = 'round'; c.strokeRect(w * .03, h * .06, w * .94, h * .88); c.setLineDash([]); c.translate(w / 2, h / 2); c.beginPath(); for (var k = 0; k < 10; k++) { var a = -PI / 2 + k * PI / 5, d = h * (k % 2 ? .11 : .25); c[k ? 'lineTo' : 'moveTo'](cos(a) * d, sin(a) * d); } c.closePath(); c.fillStyle = '#ffd21f'; c.globalAlpha = .9; c.fill(); c.globalAlpha = 1; c.stroke(); }
  function dessineBeige(c, w, h) { var R = D.hasard(9); c.fillStyle = '#cdbf9e'; for (var i = 0; i < 12; i++) { c.globalAlpha = .9; c.fillRect(w * .02 + R() * w * .03, h * (.04 + i * .077), w * (.92 + R() * .03), h * .085); } c.globalAlpha = .5; c.strokeStyle = '#b5a683'; c.lineWidth = 3; for (i = 0; i < 20; i++) { var y = h * (.06 + R() * .88); c.beginPath(); c.moveTo(w * .05, y); c.lineTo(w * .93, y + R() * 5); c.stroke(); } }
  function collage(w, h, map) { var m = new K.Mesh(new K.Plan(w, h), new K.Lambert({ map: map, color: 0xd2d2d2, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.renderOrder = 2; m.receiveShadow = true; m.userData.mcHD = 1; return m; }
  function beige(m) { var i = TROIS.indexOf(m.id); return i >= 0 && (S().n === 6 || S().n === 7) && !S().k['b' + i]; }
  function mettre(m, d) {   // fabrique, change ou range la peinture d'un mur selon la distance
    if (d > REG.OUBLI || m.bloc && !(W.get(m.bloc[0], m.bloc[1], m.bloc[2]) > 0)) { if (m.mesh) vider(m); return; } if (d > REG.VOIR && !m.mesh) return;
    var r = m.der || (m.der = derniere(m.id)), be = beige(m), sig = be ? 'beige' : r[1] || (S().n >= 1 || S().met ? 'craie' : ''); if (sig === m.sig) return; var avant = m.sig; vider(m); m.sig = sig; if (!sig) return;
    var w = tel ? REG.TEX_TEL : m.w > 7 ? REG.TEX : REG.TEX / 2, t = sig === 'craie' ? craie || (craie = texture(256, dessineCraie)) : texture(be ? 256 : w, be ? dessineBeige : function (c, a, b) { D.peindre(c, a, b, r[1], carnet); });
    m.mesh = collage(m.w, m.h, t); m.mesh.position.set(m.x, m.y, m.z); m.mesh.rotation.y = m.yaw; (m.racine || O.racine).add(m.mesh); if (avant && avant !== 'craie' && !be) eclatMur(m);
  }
  function eclatMur(m) { for (var i = 0; i < 5; i++) O.eclat(m.x + m.nz * (i - 2) * m.w / 5 + m.nx * .5, m.y, m.z - m.nx * (i - 2) * m.w / 5 + m.nz * .5, [0xff5a8a, 0xffd21f, 0x4dff3a, 0x1f9be8], 12); }
  function devant(m, p) { var dx = p.x - m.x, dz = p.z - m.z, f = dx * m.nx + dz * m.nz, l = dx * m.nz - dz * m.nx; return f > -.3 && f < 4.2 && abs(l) < m.w / 2 + .6 && p.y > m.y - m.h / 2 - 3.5 && p.y < m.y + m.h / 2 + 1; }
  function compte(m) { var L = m.monde !== 'iles' ? MURS.filter(function (q) { return q.monde === m.monde; }) : VILLE.indexOf(m.id) >= 0 ? VILLE.map(function (i) { return parId[i]; }) : null; return L ? ' ' + L.filter(function (q) { return S().f[q.id]; }).length + ' / ' + L.length + ' murs' : ''; }
  function pose(m, code) { var r = derniere(m.id), s = S(); for (var k in s.p) if (k.slice(0, k.lastIndexOf('_')) === m.id) delete s.p[k]; s.p[m.id + '_' + (r[0] + 1)] = code; var neuf = !s.f[m.id]; s.f[m.id] = 1; m.der = null; mettre(m, 0); eclatMur(m); O.son('craft'); if (neuf) O.toast('🎨 ' + m.nom.charAt(0).toUpperCase() + m.nom.slice(1) + ' est en couleurs !' + compte(m), '#ffd0f0', true); tousPeints(); O.sync(); O.sauver(); }
  var VILLE = ['atelier', 'ecole', 'boulangerie', 'surf', 'cinema', 'fleurs', 'jouets', 'cafe', 'garage', 'musee', 'bonbons', 'hotel', 'tour'];
  function villeFaite() { return VILLE.filter(function (i) { return S().f[i]; }).length; }
  function tousPeints() { if (S().tous || villeFaite() < VILLE.length) return; S().tous = 1; O.bravo({ title: 'TOUTE LA VILLE EN COULEURS !', text: '🌈 Les 13 murs de Choops-sur-Mer sont peints', color: '#ff8ad0' }, REG.PIECES.tous, 'quete'); O.medaille('gf-ville', 'Artiste de la ville', '🌈', 'Peindre les 13 murs étoilés de Choops-sur-Mer'); }

  // ---------- ouvrir l'atelier : le jeu se met en pause derrière ----------
  function atelier(d) {
    var I = O.I; if (AT.ouvert() || I.mode !== 'playing') return; I.mode = 'paused'; if (G.input.unlock) G.input.unlock(); if (G.audio && G.audio.setEngine) G.audio.setEngine(null);
    var rep = function () { if (I.mode === 'paused') G.resume(); };
    AT.ouvrir(Object.assign({ bombes: bombes(), carnet: function () { var r = {}; for (var k in S().d) r[k] = carnet(k); return r; }, garder: garder, jeter: function (id) { delete S().d[id]; O.sauver(); }, tactile: !!G.touch, son: function (n) { O.son(n); }, audio: function () { var a = G.audio; return a && a.ctx && !I.muted ? { ctx: a.ctx, sortie: a.sfxBus || a.master } : null; } }, d, { fini: function (c, g) { rep(); dernier = c; d.fini(c, g); }, annule: rep }));
  }
  function garder(L) { if (!L || L.length < 2 || nb(S().d) >= AT.REG.CARNET) return null; var id = 'k' + bas(al() * 1679616).toString(36), o = { a: L.slice(0, 395) }; if (L.length > 395) o.b = L.slice(395, 790); if (L.length > 790) o.c = L.slice(790, 1180); S().d[id] = o; O.sauver(); return id; }
  function peindreMur(m) { var r = derniere(m.id); atelier({ titre: m.nom.charAt(0).toUpperCase() + m.nom.slice(1), depart: r[1] || (D.lire(dernier).g === 'p' && !S().d[D.lire(dernier).id] ? '' : dernier), moi: m.id === 'grand' && !r[1], mur: m.id.indexOf('wagon') === 0 ? '#7f8d98' : m.id === 'grand' || m.monde !== 'iles' ? '#a9705a' : '#d2c09a', fini: function (c) { pose(m, c); } }); }

  // =====================================================================================
  //  3. LES ÉTIQUETTES LIBRES (touche L ou le bouton) : sur n'importe quel mur de la carte
  // =====================================================================================
  var FACES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function viser() {
    var pl = G.player, o = new K.V3(pl.pos.x, pl.pos.y + 1.5, pl.pos.z), d = new K.V3(-sin(pl.yaw), 0, -cos(pl.yaw)), h = null; try { h = W.raycast(o, d, REG.PORTEE); } catch (e) { } if (!h || h.ny || !(h.nx || h.nz)) return null;
    var f = h.nx > 0 ? 0 : h.nx < 0 ? 1 : h.nz > 0 ? 2 : 3, px = h.nx ? h.x + (h.nx > 0 ? 1 : 0) : Math.round((o.x + d.x * h.t) * 2) / 2, pz = h.nz ? h.z + (h.nz > 0 ? 1 : 0) : Math.round((o.z + d.z * h.t) * 2) / 2; return { f: f, x: px, y: Math.round((pl.pos.y + 1.6) * 2) / 2, z: pz };
  }
  function tient(q, g) { var n = FACES[q.f], w = g ? 1.9 : .9, h = g ? .95 : .45, ok = true; [-1, 0, 1].forEach(function (a) { [-1, 0, 1].forEach(function (b) { var x = q.x + n[1] * a * w, z = q.z + n[0] * a * w, y = q.y + b * h; if (!(W.get(bas(x - n[0] * .3), bas(y), bas(z - n[1] * .3)) > 0) || W.get(bas(x + n[0] * .3), bas(y), bas(z + n[1] * .3)) > 0) ok = false; }); }); return ok; }
  function tag() {
    if (!O || O.I.mode !== 'playing' || !(S().n >= 1)) return; if (monde() !== 'iles' || O.dansFosse) { O.toast('🎨 Ici, peins plutôt les murs à l\'étoile', '#ffd0f0'); return; } if (G.player.vehicle) { O.toast('🎨 Descends d\'abord du véhicule', '#ffd0f0'); return; }
    for (var i = 0; i < MURS.length; i++) if (MURS[i].mesh && devant(MURS[i], G.player.pos)) { peindreMur(MURS[i]); return; }
    var q = viser(); if (!q || !tient(q, false)) { O.toast('🎨 Mets-toi bien en face d\'un mur plat, tout près', '#ffd0f0', true); return; }
    atelier({ titre: 'Mon graffiti', tag: true, grand: grand, depart: D.lire(dernier).g === 'p' && !S().d[D.lire(dernier).id] ? '' : dernier, fini: function (c, g) { grand = !!g; if (g && !tient(q, true)) { if (tient({ f: q.f, x: q.x, y: q.y + .5, z: q.z }, true)) q.y += .5; else { g = false; O.toast('🎨 Le mur est petit : ton graffiti aussi !', '#ffd0f0'); } } poserTag(q, g, c); } });
  }
  function poserTag(q, g, code) { var s = S(), ids = Object.keys(s.tags); while (ids.length >= REG.TAGS) { var v = ids.shift(); delete s.tags[v]; oterTag(v); } s.tags['t' + Date.now().toString(36) + bas(al() * 36).toString(36)] = [q.x * 2, q.y * 2, q.z * 2, q.f, g ? 1 : 0].join(',') + '|' + code; lireTags(); O.son('place'); var n = FACES[q.f]; O.eclat(q.x + n[0] * .4, q.y, q.z + n[1] * .4, [0xff5a8a, 0xffd21f, 0x4dff3a, 0x1f9be8], 26); O.sauver(); }
  function oterTag(id) { if (TAGS[id]) { vider(TAGS[id]); delete TAGS[id]; } }
  function lireTags() { var s = S().tags, k; for (k in TAGS) if (!s[k]) oterTag(k); for (k in s) if (!TAGS[k]) { var a = String(s[k]).split('|'), q = a[0].split(',').map(Number); if (q.length < 5 || q.some(isNaN) || !FACES[q[3]]) continue; var n = FACES[q[3]]; TAGS[k] = { id: k, tag: 1, q: { f: q[3], x: q[0] / 2, y: q[1] / 2, z: q[2] / 2 }, w: q[4] ? 4 : 2, h: q[4] ? 2 : 1, x: q[0] / 2 + n[0] * .1, y: q[1] / 2, z: q[2] / 2 + n[1] * .1, yaw: Math.atan2(n[0], n[1]), nx: n[0], nz: n[1], der: [0, a[1]], sig: '', monde: 'iles' }; } }

  // =====================================================================================
  //  4. LES MODÈLES
  // =====================================================================================
  function mBeigeo() {   // un petit robot-rouleau, l'avant vers -z ; deux habits : beige, puis en couleurs
    var g = new K.Group(), L = K.Ln, B1 = 0xcdbf9e, B2 = 0xa8987a, N = 0x3a3630; function corps(c1, c2, r, o) { var q = new K.Group(); L(q, [[.9, .8, .8, 0, .75, .1, c1], [.96, .14, .86, 0, 1.1, .1, c2], [.7, .5, .6, 0, 1.45, .1, c1], [.5, .2, .06, 0, 1.5, -.21, N], [.14, .1, .05, -.12, 1.5, -.24, o], [.14, .1, .05, .12, 1.5, -.24, o], [.08, .3, .08, 0, 1.84, .1, N], [.16, .16, .16, 0, 2, .1, c2], [.1, .1, .9, -.52, .9, -.4, N], [.1, .1, .9, .52, .9, -.4, N], [1.3, .44, .44, 0, .7, -.9, r], [1.34, .3, .5, 0, .7, -.9, r], [.2, .36, .7, -.5, .22, .1, N], [.2, .36, .7, .5, .22, .1, N]]); g.add(q); return q; }
    var u = g.userData; u.a = corps(B1, B2, 0xe6dcc0, 0xff6a3a); u.b = corps(0xff6fb5, 0x1f9be8, 0xffd21f, 0x4dff3a); u.b.visible = false; u.height = 2.1; return g;
  }
  function mRouleau() {   // le Maxi-Rouleau : un gros engin et son énorme rouleau
    var g = new K.Group(), L = K.Ln, u = g.userData; u.a = new K.Group(); g.add(u.a); L(u.a, [[2.6, 1.6, 3, 0, 1.5, .8, 0xcdbf9e], [2.7, .3, 3.1, 0, 2, .8, 0xa8987a], [2, 1.1, .2, 0, 2.9, -.3, 0x26323e], [2.2, .2, 2, 0, 3.6, .5, 0xa8987a], [.16, 1.4, .16, -.95, 2.9, -.3, 0x3a3630], [.16, 1.4, .16, .95, 2.9, -.3, 0x3a3630], [.16, 1.4, .16, -.95, 2.9, 1.4, 0x3a3630], [.16, 1.4, .16, .95, 2.9, 1.4, 0x3a3630], [.3, .3, 2.2, -1.7, 1.3, -1.2, 0x3a3630], [.3, .3, 2.2, 1.7, 1.3, -1.2, 0x3a3630], [.5, .3, .1, -.8, 1.7, -.75, 0xffe9a8], [.5, .3, .1, .8, 1.7, -.75, 0xffe9a8], [.5, 1, 1, -1.4, .5, 1.6, 0x26231f], [.5, 1, 1, 1.4, .5, 1.6, 0x26231f], [.4, .8, .4, .9, 2.6, 2, 0x3a3630]]);
    u.r = new K.Group(); L(u.r, [[3.3, 1.7, .74, 0, 0, 0, 0xe6dcc0], [3.3, .74, 1.7, 0, 0, 0, 0xe6dcc0], [3.3, 1.42, 1.42, 0, 0, 0, 0xddd2b2, .785], [3.5, .4, .4, 0, 0, 0, 0x3a3630]]); u.r.position.set(0, .95, -2.3); g.add(u.r); var p = OC.perso(K, LB); p.scale.setScalar(.8); p.position.set(0, 2.3, .6); g.add(p); u.pilote = p;
    u.tache = [[1.31, 1.6, .2, 0xff2fa0], [-1.31, 1.4, 1.2, 0x1f9be8], [1.31, 1.2, 1.6, 0xffd21f], [-1.31, 1.9, 0, 0x4dff3a]].map(function (q) { var m = new K.Group(); L(m, [[.1, .9, .9, 0, 0, 0, q[3]], [.1, .5, 1.3, 0, .1, 0, q[3]], [.1, .7, .2, 0, -.6, .2, q[3]]]); m.position.set(q[0], q[1], q[2]); m.visible = false; g.add(m); return m; }); u.height = 4; return g;
  }
  var LB = { haut: 0xd8caa6, bas: 0xbfb08c, cheveux: 0xa8987a, moustache: 0xa8987a, lunettes: 1, foulard: 0xe6dcc0 };
  function caisseB(c) { return [[.9, .7, .7, 0, .35, 0, 0x8a5c32], [.94, .1, .74, 0, .2, 0, 0x5a3a1e], [.94, .1, .74, 0, .58, 0, 0x5a3a1e], [.18, .42, .18, -.24, .85, 0, c[0]], [.18, .42, .18, 0, .85, .1, c[1]], [.18, .42, .18, .24, .85, 0, c[2] || c[0]], [.1, .1, .1, -.24, 1.1, 0, 0xe8eef4], [.1, .1, .1, 0, 1.1, .1, 0xe8eef4], [.1, .1, .1, .24, 1.1, 0, 0xe8eef4]]; }
  function hex(h) { return parseInt(h.slice(1), 16); }

  // =====================================================================================
  //  5. LES MISSIONS
  // =====================================================================================
  function bravo(t, x, s, q) { O.bravo({ title: t, text: x, sub: s || '', color: '#ff9ad8' }, q, 'quete'); }
  function m(id) { return parId[id]; } function versMur(id) { var q = m(id); return { x: q.x + q.nx * 1.5, y: q.y - q.h / 2, z: q.z + q.nz * 1.5 }; }
  function enBas() { var p = G.player.pos; return p.x > DEP.x0 - 1 && p.x < DEP.x1 + 2 && p.z > DEP.z0 - 1 && p.z < DEP.z1 + 2 && p.y > DEP.y - 2 && p.y < DEP.h; }
  function bas2(f) { return function () { return enBas() ? f() : TRAPPE; }; }   // un but dans le dépôt : d'abord la trappe
  function proche(ids, f) { var p = G.player.pos, r = null, d = 1e9; ids.forEach(function (i) { if (f(i)) return; var q = versMur(i), e = hyp(p.x - q.x, p.z - q.z); if (e < d) { d = e; r = q; } }); return r; }
  // { qui: à qui parler, dit } ou { txt, but(), debut(a), pas(a, dt) }
  var ETAPES = [
    { qui: 'zazou', dit: 'Salut ! Moi, c\'est Zazou, de la bande des Pschitt. On remet des couleurs sur les murs tristes ! Notre règle : on peint SEULEMENT les murs qui ont une étoile. L\'étoile veut dire que le propriétaire est d\'accord. Tiens, un sac avec 5 bombes de peinture. Essaie sur le mur de mon atelier, juste là !' },
    { txt: 'Peins ton premier graffiti sur le <b>mur de l\'atelier</b>', but: function () { return versMur('atelier'); }, pas: function () { if (S().f.atelier || S().f['metro-ville-1']) { finir(1); bravo('TON PREMIER GRAFFITI !', '🎨 Bienvenue dans la bande des Pschitt', (G.touch ? 'Bouton 🎨' : 'Touche L') + ' : pose un graffiti où tu veux', REG.PIECES.premier); } } },
    { qui: 'zazou', dit: 'WAOUH ! Tu as le coup de bombe ! Trois voisins veulent aussi un beau mur : l\'école, la boulangerie et le magasin de surf. Choisis ton mot, ton dessin, tes couleurs : c\'est toi l\'artiste.' },
    { txt: '', dit2: function () { return 'Peins les 3 murs : ' + ['l\'école', 'la boulangerie', 'le magasin de surf'].map(function (n, i) { return (S().f[TROIS[i]] ? '✅ ' : '⬜ ') + n; }).join(' · '); }, but: function () { return proche(TROIS, function (i) { return S().f[i]; }); }, duo: ['commence par l\'école', 'commence par la boulangerie'], pas: function () { if (TROIS.every(function (i) { return S().f[i]; })) { finir(3); bravo('TROIS MURS, TROIS SOURIRES !', '🏫🥖🏄 Le quartier est déjà plus joyeux', 'Bidon te cherche, près de l\'atelier', REG.PIECES.trois); } } },
    { qui: 'bidon', dit: 'Psst ! Moi, c\'est Bidon. Je garde les stocks de la bande. Enfin, je gardais... J\'ai caché 7 caisses de bombes en ville, et j\'ai oublié où ! Chaque caisse donne de nouvelles couleurs. Trouves-en 3 pour commencer. Regarde dans les ruelles, à la plage, au port et même sur les toits.' },
    { txt: '', dit2: function () { return 'Trouve 3 <b>caisses de bombes</b> cachées en ville : ' + min(3, nb(S().c)) + ' / 3'; }, but: function () { var p = G.player.pos, r = null, d = 1e9; CAISSES.forEach(function (c) { if (S().c[c.l] || c.l > 6) return; var e = hyp(p.x - c.x, p.z - c.z); if (e < d) { d = e; r = c; } }); return r; }, duo: ['cherche dans les ruelles', 'cherche au port et à la plage'], pas: function () { if (nb(S().c) >= 3) { finir(5); bravo('LE STOCK EST RETROUVÉ !', '📦 Bidon saute de joie (et se cogne au plafond)', 'Il reste d\'autres caisses à trouver', REG.PIECES.caisses); } } },
    { qui: 'zazou', dit: 'CATASTROPHE ! La Brigade Beige est passée ! Monsieur Beige déteste les couleurs : ses robots-rouleaux, les Beigeos, ont tout recouvert. Nos 3 murs sont BEIGES ! Approche-toi d\'eux et donne un bon coup de bombe : un Beigeo en couleurs, ça ne travaille plus, ça danse !' },
    { txt: '', dit2: function () { return 'Mets de la couleur sur les 3 <b>Beigeos</b> : ' + nk('b', 3) + ' / 3'; }, but: function () { return proche(TROIS, function (i) { return S().k['b' + TROIS.indexOf(i)]; }); }, duo: ['va à l\'école', 'va à la boulangerie'],
      debut: function (a) { a.r = TROIS.map(function (id, i) { return S().k['b' + i] ? null : beigeo(i, m(id)); }); }, pas: function (a) { a.r.forEach(function (r, i) { if (r && !r.fini && S().k['b' + i]) danse(r); }); if (nk('b', 3) >= 3) { finir(7); bravo('ILS DANSENT !', '🤖 3 Beigeos ont rejoint la bande des Pschitt', 'Et tes graffitis sont revenus', REG.PIECES.beigeos); } } },
    { qui: 'zazou', dit: 'Tu as vu leur danse du rouleau ? Maintenant, on voit GRAND. Tout en haut de la Tour Choops, il y a un mur que toute la ville peut voir. Prends l\'ascenseur doré jusqu\'au toit, et peins le plus beau graffiti du ciel !' },
    { txt: 'Monte sur le toit de la <b>Tour Choops</b> et peins le mur du ciel', but: function () { var b = PAR.tourchoops, q = P.pt(b, b.pu + 1, -2); return G.player.pos.y > 50 ? versMur('tour') : { x: q.x, y: 22, z: q.z }; }, pas: function () { if (S().f.tour) { finir(9); bravo('ON TE VOIT DEPUIS LA MER !', '🏙️ Ton graffiti brille tout en haut de la ville', 'Une vieille dame t\'attend dans le parc', REG.PIECES.tour); } } },
    { qui: 'fluo', dit: 'Bonjour, mon petit. On m\'appelle Mamie Fluo. Il y a 50 ans, j\'étais la reine des bombes ! Sous ce parc dort un vieux dépôt du métro. C\'est là que se cache Monsieur Beige. Voici la clé de la trappe. D\'abord, rallume les 3 projecteurs : on ne peint pas dans le noir.' },
    { txt: '', dit2: function () { return enBas() ? 'Rallume les 3 <b>projecteurs</b> : ' + nk('l', 3) + ' / 3' : 'Descends dans le <b>vieux dépôt</b> par la trappe du parc'; }, but: bas2(function () { for (var i = 0; i < 3; i++) if (!S().k['l' + i]) return { x: PHAROS[i][0], y: 10, z: PHAROS[i][1] }; }), pas: function () { PHAROS.forEach(function (q, i) { if (!S().k['l' + i] && O.pres(q[0], 10, q[1], 2.6) && O.pressE('allumer le projecteur 💡')) { S().k['l' + i] = 1; O.son('gate'); O.eclat(q[0], 12.4, q[1], [0xfff2b0, 0xffffff], 26); O.sync(); O.sauver(); } }); if (nk('l', 3) >= 3) { finir(11); O.toast('💡 Trois vieux wagons ! Mamie Fluo te les offre : peins-les !', '#fff2b0', true); } } },
    { txt: '', dit2: function () { return 'Peins les 3 <b>wagons du métro</b> : ' + [0, 1, 2].filter(function (i) { return S().f['wagon' + i]; }).length + ' / 3'; }, but: bas2(function () { return proche(['wagon0', 'wagon1', 'wagon2'], function (i) { return S().f[i]; }); }), duo: ['peins le wagon de gauche', 'peins le wagon de droite'], pas: function () { if ([0, 1, 2].every(function (i) { return S().f['wagon' + i]; })) { finir(12); bravo('LE TRAIN DES COULEURS !', '🚇 Trois wagons, trois chefs-d\'oeuvre', 'Mais... c\'est quoi, ce bruit de moteur ?', REG.PIECES.wagons); } } },
    { txt: '', dit2: function () { return 'Le <b>Maxi-Rouleau</b> fonce ! Mets-toi devant un fût de peinture, puis écarte-toi : ' + min(REG.FUTS, nk('f', FUTS.length)) + ' / ' + REG.FUTS; }, but: bas2(function () { return null; }), duo: ['attire le Maxi-Rouleau', 'montre les fûts à ton ami'], debut: function (a) { a.boss = null; }, pas: function (a, dt) { combat(a, dt); if (nk('f', FUTS.length) >= REG.FUTS) { if (a.boss) { O.eclat(a.boss.pos.x, 12, a.boss.pos.z, [0xff2fa0, 0xffd21f, 0x4dff3a, 0x1f9be8, 0xffffff], 130); a.boss.die(true); } G.effects.addShake && G.effects.addShake(.5); O.son('explode'); finir(13); bravo('SPLASH !', '🌈 Le Maxi-Rouleau est devenu un arc-en-ciel', 'Va parler à Monsieur Beige', REG.PIECES.rouleau); } } },
    { qui: 'beige', dit: 'Arrête, arrête ! Je vais tout te dire... Quand j\'avais ton âge, j\'ai dessiné une fleur sur un mur. Tout le monde a ri. Alors j\'ai décidé que plus personne ne dessinerait. C\'était bête, hein ? Ta peinture est... jolie. Dis, tu veux bien peindre le Grand Mur, en face, pour me montrer comment on fait ?' },
    { txt: 'Peins le <b>Grand Mur</b> du dépôt. Ouvre ton carnet ✏️ et fais ton propre dessin !', but: bas2(function () { return versMur('grand'); }), pas: function () { if (S().f.grand) { finir(15); O.toast('🎨 Le Grand Mur est à toi ! Mamie Fluo a vu la lumière : va lui parler, dans le parc.', '#ffd0f0', true); } } },
    { qui: 'fluo', fin: 1, dit: 'Monsieur Beige m\'a tout raconté. Il dessine des fleurs, maintenant ! Et il signe « Monsieur Arc-en-ciel ». Toi, tu as du talent et du coeur. Je te donne ma bombe préférée, celle que je gardais depuis 50 ans : la bombe ARC-EN-CIEL. La ville est à toi, l\'artiste !' }
  ], FIN = ETAPES.length;
  var CAISSES = [];
  function finir(n) { if (S().n !== n) return; S().n = n + 1; O.sync(); O.sauver(); }
  function parler(id) {
    return function (n) {
      var s = S(), e = ETAPES[s.n], L = BLA[id], i; if (e && e.qui === id) { n.dire(e.dit, max(8, e.dit.length * .055)); O.son('gate'); i = s.n; if (e.fin) s.c[9] = 1; finir(i); if (e.fin) { bravo('LA BOMBE ARC-EN-CIEL !', '🌈 Tu es le nouveau héros des Pschitt', 'Il reste ' + (VILLE.length - villeFaite()) + ' murs étoilés à peindre en ville', REG.PIECES.fin); O.medaille('gf-pschitt', 'Roi des bombes', '🎨', 'Finir l\'histoire de la bande des Pschitt'); } return; }
      if (e && !e.qui && id !== 'beige') { n.dire((e.dit2 ? e.dit2() : e.txt).replace(/<[^>]*>/g, '').replace(/[✅⬜]/g, '')); return; } n.dire(L[(n.bla = (n.bla || 0) + 1) % L.length]);
    };
  }
  var BLA = {
    zazou: ['Un bon graffiti, c\'est trois choses : une idée, des couleurs, et pas de peinture sur le nez.', 'Tu peux repeindre un mur quand tu veux. Une ville, ça change tout le temps !', 'Dans ton carnet, tu peux dessiner ce que tu veux. Moi, je dessine surtout des pieuvres.'],
    bidon: ['Il me reste des caisses perdues. Une au sommet du phare, je crois. Ou dans mon frigo.', 'J\'ai rangé les bombes par couleur. Puis par odeur. Maintenant, je ne trouve plus rien.'],
    fluo: ['En 1976, j\'ai peint un éléphant rose grandeur nature. L\'éléphant était très content.', 'Mon secret ? Je secoue toujours la bombe en rythme. Tac, tac, tac.'],
    beige: ['Regarde, une fleur ! Elle est un peu beige... mais elle sourit.', 'Mes Beigeos prennent des cours de danse. Le mardi, c\'est disco.']
  };

  // ---------- les Beigeos ----------
  function beigeo(i, mu) {
    var r = { i: i, m: mu, t: al() * 3, s: 1, a: 0, fini: false }, mo = mBeigeo(); r.e = O.ennemi({ type: 'beigeo', home: 'graffiti', nom: 'Beigeo', hp: 1e6, w: .9, h: 1.8, aggro: 0, modele: mo, x: mu.x + mu.nx * 1.9, y: mu.y - mu.h / 2 - .2, z: mu.z + mu.nz * 1.9,
      touche: function (e) { e.hp = e.hpMax; if (!r.fini && ++r.a >= 3) colorer(r); },
      update: function (e, dt, j) {
        dt = min(dt, .05); var p = G.player.pos, d = hyp(p.x - e.pos.x, p.z - e.pos.z), M2 = r.m, ux = M2.nz, uz = -M2.nx; e.model.visible = d < 120;
        if (r.fini) { r.fete += dt; e.model.rotation.y += dt * 5 * (sin(r.fete * 2) > 0 ? 1 : -1); e.pos.y = r.y0 + abs(sin(r.fete * 7)) * .35; e.model.rotation.z = sin(r.fete * 7) * .15; if (al() < dt * 3 && d < 40) O.eclat(e.pos.x, e.pos.y + 2.2, e.pos.z, [0xff6fb5, 0xffd21f, 0x1f9be8], 3); return; }
        r.y0 = r.y0 || MT(e.pos.x, e.pos.z, e.pos.y + 1); e.pos.y = r.y0; r.t -= dt; if (r.t <= 0) { r.pause = !r.pause; r.t = r.pause ? 1.6 : 2.6 + al() * 2; } if (!r.pause) { var l = (e.pos.x - M2.x) * ux + (e.pos.z - M2.z) * uz; if (l > M2.w / 2 - .6) r.s = -1; else if (l < -M2.w / 2 + .6) r.s = 1; e.pos.x += ux * r.s * REG.BEIGEO * dt; e.pos.z += uz * r.s * REG.BEIGEO * dt; } var c = r.pause ? Math.atan2(M2.nx, M2.nz) : Math.atan2(-ux * r.s, -uz * r.s), b = c - e.model.rotation.y; e.model.rotation.y += Math.atan2(sin(b), cos(b)) * min(1, dt * 9); e.model.rotation.z = r.a ? sin(e.t * 20) * .04 : 0;
        if (d < 2.9 && abs(p.y - e.pos.y) < 3 && !G.player.vehicle && O.pressE('un coup de bombe ! 💨')) colorer(r);
      } }); return r;
  }
  function colorer(r) { S().k['b' + r.i] = 1; danse(r); O.toast('🤖 « BIP ? BIP BIP ! YOUPI ! »', '#ffd0f0', true); O.sync(); O.sauver(); }
  function danse(r) { if (r.fini) return; r.fini = true; r.fete = 0; var u = r.e.model.userData; u.a.visible = false; u.b.visible = true; O.eclat(r.e.pos.x, r.e.pos.y + 1, r.e.pos.z, [0xff2fa0, 0xffd21f, 0x4dff3a, 0x1f9be8], 50); O.son('victory'); }
  function MT(x, z, y) { var t = W.topAt(bas(x), bas(z), bas(y) + 1, max(0, bas(y) - 6)); return t > 0 ? t + 1 : y; }

  // ---------- le Maxi-Rouleau : il vise, il fonce tout droit, il se cogne ----------
  function combat(a, dt) {
    if (!enBas()) { if (a.boss) { a.boss.die(true); a.boss = null; } return; }
    if (!a.boss) { var mo = mRouleau(); a.b = { e: 'arrive', t: 2.4, c: 0 }; a.boss = O.ennemi({ type: 'maxirouleau', home: 'graffiti', nom: 'Maxi-Rouleau', hp: 1e6, w: 2.6, h: 3, aggro: 0, modele: mo, x: -327, y: 10, z: -241, touche: function (e) { e.hp = e.hpMax; if (!a.dit) { a.dit = 1; O.toast('🛡️ Il est trop solide ! Fais-le foncer dans un fût de peinture', '#ffe9a8', true); } }, update: function (e, d2, j) { rouler(a, e, min(d2, .05), j || G.player); } }); O.popup({ title: 'MAXI-ROULEAU !', text: '🚜 Monsieur Beige veut repeindre tout le dépôt', sub: 'Mets-toi devant un fût, attends qu\'il fonce, et saute sur le côté !', color: '#e6dcc0' }); O.son('alarm'); }
  }
  function rouler(a, e, dt, j) {
    var b = a.b, p = j.pos, u = e.model.userData, dx = p.x - e.pos.x, dz = p.z - e.pos.z, c = Math.atan2(-dx, -dz), w, n = nk('f', FUTS.length); b.t -= dt; u.tache.forEach(function (t, i) { t.visible = i < n + (n > 1 ? 1 : 0); });
    if (b.e === 'arrive' || b.e === 'vise') { w = c - e.yaw; e.yaw += Math.atan2(sin(w), cos(w)) * min(1, dt * 3.4); u.a.position.x = b.e === 'vise' ? sin(e.t * 40) * .03 : 0; if (b.t <= 0) { b.e = b.e === 'arrive' ? 'vise' : 'fonce'; b.t = b.e === 'vise' ? 1.3 : 2.2; b.coup = 0; if (b.e === 'vise') O.son('alarm', { vol: .3, pitch: .7 }); else O.son('explode', { vol: .3 }); } }
    else if (b.e === 'fonce') {
      var v = REG.CHARGE * min(1, (2.3 - b.t) * 3) * dt, nx = e.pos.x - sin(e.yaw) * v, nz = e.pos.z - cos(e.yaw) * v, choc = nx < DEP.x0 + 3.2 || nx > DEP.x1 - 2.2 || nz < -249.5 || nz > DEP.z1 - 2.4; if (!choc) { e.pos.x = nx; e.pos.z = nz; } u.r.rotation.x -= v;
      var fx = e.pos.x - sin(e.yaw) * 2.3, fz = e.pos.z - cos(e.yaw) * 2.3; FUTS.forEach(function (q, i) { if (S().k['f' + i] || hyp(q[0] - fx, q[1] - fz) > 2.1) return; S().k['f' + i] = 1; O.eclat(q[0], 11, q[1], [hex(D.BOMBES[[2, 3, 4, 14, 13][i]][1]), 0xffffff], 90); O.son('explode', { vol: .6 }); G.effects.addShake && G.effects.addShake(.3); O.toast('🌈 SPLASH ! Encore ' + max(0, REG.FUTS - nk('f', FUTS.length)), '#ffd0f0', true); b.e = 'sonne'; b.t = 2.6; O.sync(); O.sauver(); });
      if (!b.coup && abs(p.y - e.pos.y) < 2.6 && hyp(p.x - fx, p.z - fz) < 2) { b.coup = 1; j.hurt(REG.DEGATS, e.pos.clone()); } if (b.e === 'fonce' && (choc || b.t <= 0)) { b.e = 'sonne'; b.t = choc ? 1.8 : 1; if (choc) { O.son('hit'); G.effects.addShake && G.effects.addShake(.25); } }
    } else { e.model.rotation.z = sin(e.t * 9) * .05 * min(1, b.t); if (b.t <= 0) { b.e = 'vise'; b.t = 1.5; e.model.rotation.z = 0; O.son('alarm', { vol: .3, pitch: .7 }); } }
    e.model.rotation.y = e.yaw; e.pos.y = 10;
  }

  // =====================================================================================
  //  6. LE MODULE
  // =====================================================================================
  function mk(id) { return function () { var e = ETAPES[S().n]; return e && e.qui === id ? (e.fin ? '?' : '!') : null; }; }
  var Q = {};
  M.init = function (o) {
    O = o; K = O.K; G = O.game; W = O.W; tel = !!G.touch || !!window.MCBasique; listeMurs(); lireTags();
    var a = m('atelier'), q = { x: a.x + a.nx * 2.6 + a.nz * 5.4, z: a.z + a.nz * 2.6 - a.nx * 5.4 }; function N(id, nom, ico, col, pitch, look, x, y, z, yaw) { gens[id] = O.pnj({ id: 'gf-' + id, nom: nom, ico: ico, col: col, pitch: pitch, look: look, x: x, y: y, z: z, yaw: yaw, marque: mk(id), parler: parler(id) }); }
    N('zazou', 'Zazou', '🎨', '#c8288a', 1.45, { peau: 0xc98a5a, haut: 0xff6fb5, bas: 0x2f3a7a, cheveux: 0x1fd0c0, couettes: 1, foulard: 0xffd21f, taille: .92 }, q.x, 22, q.z, a.yaw + PI);
    N('bidon', 'Bidon', '📦', '#2f7a3a', .8, { haut: 0x63c83a, bas: 0x5a4030, cheveux: 0x3a2412, chapeau: 'bandana', couleurChapeau: 0xff8a1f, salopette: 0x3a5a8a, taille: 1.08 }, a.x + a.nx * 3 - a.nz * 5.6, 22, a.z + a.nz * 3 + a.nx * 5.6, a.yaw + PI);
    N('fluo', 'Mamie Fluo', '👵', '#8a2ab0', 1.2, { haut: 0x7a3fd0, bas: 0x3a2a5a, cheveux: 0xf2ff2a, chignon: 1, lunettes: 1, foulard: 0xff2fa0, taille: .9 }, TRAPPE.x + 6, 22, TRAPPE.z + 3.5, PI);
    N('beige', 'Monsieur Beige', '🥸', '#7a6a4a', .6, LB, -327, 10, -237, PI); gens.beige.visible = false;
    // la trappe du parc et l'échelle du dépôt
    var g = new K.Group(); K.Ln(g, [[3, .3, 3, 0, .15, 0, 0x6a6f7a], [2.3, .12, 2.3, 0, .34, 0, 0x2f3444], [.9, .1, .12, 0, .44, .6, 0xffc23b], [.16, 2.8, .16, -1.3, 1.4, -1.3, 0x2f3444], [.16, 2.8, .16, 1.3, 1.4, -1.3, 0x2f3444], [3.1, .8, .18, 0, 3, -1.3, 0x7a3fd0], [3.2, .1, .22, 0, 3.42, -1.3, 0xffd21f], [3.2, .1, .22, 0, 2.58, -1.3, 0xffd21f]]); var l = K.label('🚇 VIEUX DÉPÔT', '#ffe04a', .62); l.position.set(0, 3, -1.1); g.add(l); g.position.set(TRAPPE.x, 22, TRAPPE.z); O.racine.add(g); decor.push({ o: g, x: TRAPPE.x, z: TRAPPE.z, h: 1, d: 130 });
    g = new K.Group(); var c = [[.14, 8, .14, -.5, 4, 0, 0xffc23b], [.14, 8, .14, .5, 4, 0, 0xffc23b]]; for (var i = 0; i < 14; i++) c.push([1, .1, .12, 0, .4 + i * .56, 0, 0xffc23b]); K.Ln(g, c); g.position.set(-309.3, 10, -234.5); g.rotation.y = PI / 2; O.racine.add(g); decor.push({ o: g, b: 1 });
    // les wagons : toit, roues, tampons ; et les rails
    g = new K.Group(); c = []; WAG.forEach(function (x, i) { var X = x + .5; c.push([9.3, .3, 3.3, X, 5.1, -256.5, 0x2f3444], [9.2, .28, 3.2, X, .9, -256.5, 0x23252e], [9.06, .2, 3.06, X, 1.15, -256.5, WC[i]], [9.06, .2, 3.06, X, 4.85, -256.5, WC[i]], [.3, .3, .9, X + 4.9, 1, -256.5, 0x23252e]); [-3.4, -1.9, 1.9, 3.4].forEach(function (r) { c.push([.9, .9, .2, X + r, .45, -255.2, 0x4a4f5c], [.9, .9, .2, X + r, .45, -257.8, 0x4a4f5c]); }); }); [-255.2, -257.8].forEach(function (z) { c.push([35, .12, .16, -326.5, .06, z, 0x9aa4b0]); }); for (i = 0; i < 24; i++) c.push([.3, .06, 3.6, -343.5 + i * 1.5, .03, -256.5, 0x5a3a1e]); K.Ln(g, c); g.position.y = 10; O.racine.add(g); decor.push({ o: g, b: 1 });
    Q.ph = PHAROS.map(function (q) { var g = new K.Group(); K.Ln(g, [[.9, .1, .9, 0, .05, 0, 0x2f3444], [.12, 2, .12, 0, 1, 0, 0x2f3444], [.8, .7, .5, 0, 2.2, 0, 0xffc23b]]); var v = new K.Mesh(new K.Box(.64, .54, .06), new K.Basic({ color: 0xfff6c8 })); v.position.set(0, 2.2, -.28); g.add(v); g.position.set(q[0], 10, q[1]); O.racine.add(g); decor.push({ o: g, b: 1 }); g.userData.v = v; return g; });
    Q.fu = FUTS.map(function (q, i) { var g = new K.Group(), b = D.BOMBES[[2, 3, 4, 14, 13][i]][1]; K.Ln(g, [[1, 1.3, 1, 0, .65, 0, 0x8a92a0], [1.06, .4, 1.06, 0, .65, 0, hex(b)], [.9, .08, .9, 0, 1.32, 0, hex(b)], [.3, .5, .05, .3, 1, -.53, hex(b)]]); g.position.set(q[0], 10, q[1]); O.racine.add(g); decor.push({ o: g, b: 1 }); return g; });
    // les caisses de bombes : le numéro l = le lot de couleurs (voir BOMBES)
    var cb = PAR.brocante, pb = P.pt(cb, cb.W / 2, cb.D + 1.6), ar = dans('arcade', .5, .5, 2), po = dans('hotelmer', .5, .6, 6);
    CAISSES = [[1, pb.x, 22, pb.z], [2, -276.5, 22, -247], [3, -405.5, 22, -311.5], [4, -331.5, 22, -346.5], [5, -250.5, 22, -243], [6, ar.x, ar.y, ar.z], [7, -351.5, 47, -115.3], [8, -342.5, 10, -231.5]].map(function (q) { return { l: q[0], x: q[1], y: q[2], z: q[3] }; }); void po;
    CAISSES.forEach(function (c) { var L = D.BOMBES.filter(function (b) { return b[3] === c.l; }); O.objet({ boites: caisseB(L.map(function (b) { return hex(b[1]); }).concat([0xffffff])), x: c.x, y: c.y, z: c.z, rayon: 1.8, tourne: false, couleur: 0xff6fb5, hauteurFaisceau: 5, unique: false, visible: function () { return S().n >= 4 && !S().c[c.l] && O.dist(c.x, c.z) < 90; }, pris: function () { S().c[c.l] = 1; O.toast('📦 Caisse de bombes ! ' + L.map(function (b) { return b[0]; }).join(' et ') + ' · ' + O.payer(REG.PIECES.caisse, 'quete'), '#ffd0f0', true); O.sauver(); } }); });
    bouton(); dansMetro(); M.sync();
  };
  function bouton() {
    var st = document.createElement('style'); st.textContent = '#gf-bt{position:fixed;left:14px;top:calc(50% + 84px);z-index:6;background:rgba(27,20,56,.86);border:3px solid #ff8ad0;border-radius:14px;color:#fff;font:800 15px var(--text,sans-serif);padding:6px 10px;box-shadow:0 4px 0 rgba(0,0,0,.5);cursor:pointer;display:none}body.mc-cine-on #gf-bt,body.mc-ailleurs #gf-bt{display:none!important}@media(max-height:480px){#gf-bt{top:198px;left:226px;font-size:12px;padding:3px 8px}}#oc-info .gf-i{display:block;white-space:normal;text-align:center;width:max-content;max-width:min(33vw,440px);font-size:.85em;line-height:1.25;letter-spacing:.3px}'; document.head.appendChild(st);
    bt = document.createElement('button'); bt.id = 'gf-bt'; bt.textContent = G.touch ? '🎨 Graffiti' : '🎨 Graffiti : L'; bt.addEventListener('click', function (e) { e.stopPropagation(); bt.blur(); tag(); }); document.body.appendChild(bt);
    addEventListener('keydown', function (e) { if (e.code !== 'KeyL' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || AT.ouvert() || /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) return; if (O.I.mode === 'playing' && S().n >= 1) { e.preventDefault(); tag(); } });
  }
  function entrer(n) { var e = ETAPES[n]; if (act && act.r) act.r.forEach(function (r) { if (!r) return; if (r.fini && n === 8) G.later(14, function () { r.e.die(true); }); else r.e.die(true); }); if (act && act.boss) act.boss.die(true); cur = n; act = {}; if (e && e.debut) e.debut(act); }
  function vise(q) { if (!rayon) { rayon = K.beam(0xff6fb5, 30, .45); O.racine.add(rayon); Q.ry = rayon.position.y; } rayon.visible = !!q; if (q) rayon.position.set(q.x, Q.ry + (q.y || 22), q.z); }
  function police() { var p = OC.police; if (!p || !p.s || !p.outils) return false; var e = p.outils.ETAPES[p.s.n]; return p.outils.cur >= 0 && e && !e.dit; }
  function but() { var e = ETAPES[S().n]; if (!e) return null; if (e.qui) { if (!S().n && !S().bonjour) return null; var g = gens[e.qui]; return e.qui === 'beige' && !enBas() ? TRAPPE : { x: g.x, y: g.y, z: g.z }; } return e.but ? e.but() || null : null; }
  M.objectif = function () { if (!O) return null; var e = ETAPES[S().n], q = but(); return e && q ? { id: 'graffiti', icone: '🎨', titre: 'La bande des Pschitt', texte: (e.qui ? 'Parle à ' + gens[e.qui].nom : e.dit2 ? e.dit2() : e.txt).replace(/<[^>]*>/g, ''), x: q.x, y: q.y, z: q.z } : null; };
  M.update = function (dt) {
    T += dt; tic++; var p = G.player.pos, d = hyp(p.x + 310, p.z + 245), n = S().n, joue = O.I.mode === 'playing', i;
    if (tic % 12 === 0) { bt.style.display = joue && n >= 1 && !G.player.vehicle && !O.dansFosse && p.y > 0 ? 'block' : 'none'; if (!enBas()) for (var k in TAGS) { var t = TAGS[k], e0 = hyp(p.x - t.x, p.z - t.z); mettre(t, e0 * (t.w < 3 ? 1.6 : 1)); if (t.mesh && e0 < 25 && (tic / 12 | 0) % 6 === 0 && !tient(t.q, false) && W.get(bas(t.x), bas(t.y), bas(t.z)) >= 0) { delete S().tags[k]; oterTag(k); O.sauver(); } } }
    if (parId.tours && tic % 20 === 4) mettre(parId.tours, hyp(p.x - parId.tours.x, p.z - parId.tours.z));
    if (d > REG.LOIN) { if (!loin) { loin = true; entrer(-1); vise(null); if (texte) { texte = ''; O.bandeau(''); } decor.forEach(function (q) { q.o.visible = false; }); MURS.forEach(function (q) { if (q.monde === 'iles' && q.id !== 'tours') vider(q); }); for (i in gens) gens[i].visible = false; } return; } loin = false;
    var sous = enBas(); if (tic % 8 === 0) {
      decor.forEach(function (q) { q.o.visible = q.b ? sous : !sous && hyp(p.x - q.x, p.z - q.z) < q.d; }); Q.fu.forEach(function (g, j) { g.visible = sous && !S().k['f' + j]; }); Q.ph.forEach(function (g, j) { g.userData.v.visible = !!S().k['l' + j] || n > 11; }); gens.zazou.visible = gens.bidon.visible = gens.fluo.visible = !sous; gens.beige.visible = sous && n >= 14;
      MURS.forEach(function (q) { if (q.monde === 'iles' && q.id !== 'tours') mettre(q, sous === q.y < 20 ? hyp(p.x - q.x, p.z - q.z) : 999); });
    }
    if (n !== cur) entrer(n); var e = ETAPES[n];
    if (!S().bonjour && tic % 40 === 0 && d < 90 && !n && O.talk <= 0 && !police() && T > 6) { S().bonjour = 1; O.popup({ title: 'LA BANDE DES PSCHITT', text: '🎨 Une jeune artiste cherche de l\'aide dans le parc de la ville', sub: 'Suis le rayon rose', color: '#ff9ad8' }); }
    if (e && !e.qui && e.pas) { e.pas(act, dt); if (S().n !== n) return; }
    // la trappe et l'échelle
    if (!sous && !O.enFondu && O.pres(TRAPPE.x, 22, TRAPPE.z, 2.3)) { if (n < 11) { if (O.pressE('regarder la trappe 🔒')) O.toast('🔒 La trappe du vieux dépôt est fermée. Quelqu\'un de la bande a sûrement la clé...', '#ffe9a8', true); } else if (O.pressE('descendre dans le vieux dépôt 🚇')) O.fondu(function () { O.tp(ARR.x, ARR.y, ARR.z, ARR.yaw); }); }
    if (sous && !O.enFondu && O.pres(-310.2, 10, -234.5, 2) && O.pressE('remonter dans le parc 🌳')) O.fondu(function () { O.tp(TRAPPE.x, 22.4, TRAPPE.z + 3.4, PI); });
    if (joue && (n >= 1)) murs(p);
    if (tic % 6 === 0) { var q = but(); vise(q && hyp(q.x - p.x, q.z - p.z) > 4 ? q : null); var tx = e && !e.qui && !police() && (d < 190 || sous) ? '🎨 ' + (e.dit2 ? e.dit2() : e.txt) : ''; if (tx !== texte && !(tx === '' && police())) { texte = tx; O.bandeau(tx && '<span class="gf-i">' + tx + '</span>'); } else if (police()) texte = '?'; }
  };
  function murs(p) { if (G.player.vehicle || O.enFondu) return; for (var i = 0; i < MURS.length; i++) { var q = MURS[i]; if (!q.mesh || !devant(q, p) || beige(q) || q.id.indexOf('wagon') === 0 && S().n < 12 || q.id === 'grand' && S().n < 15) continue; if (S().n === 13 && enBas()) continue; if (O.pressE((S().f[q.id] ? 'repeindre ' : 'peindre ') + q.nom + ' 🎨')) { peindreMur(q); return; } } }
  M.sync = function () { if (!O) return; MURS.forEach(function (q) { q.der = null; }); lireTags(); };

  // =====================================================================================
  //  7. LE MÉTRO (monde « souterrains », branche metro-souterrains) : ses murs s'ajoutent tout seuls
  // =====================================================================================
  function dansMetro() {
    if (!window.MCMondes || !MCMondes.module) return; var OM = null, bid = null;
    MCMondes.module('souterrains', { id: 'graffiti', etat: function () { return {}; },
      init: function (o) { OM = o; bid = null; },
      update: function (dt, o) {
        if (!O) return; OM = o; tic++; var p = G.player.pos, L = MURS.filter(function (q) { return q.monde === 'souterrains'; }), v = parId['metro-ville-1'];
        if (v && !bid) { bid = o.pnj({ id: 'gf-metro', nom: 'Bidon', ico: '📦', col: '#2f7a3a', pitch: .8, look: { haut: 0x63c83a, bas: 0x5a4030, cheveux: 0x3a2412, chapeau: 'bandana', couleurChapeau: 0xff8a1f, salopette: 0x3a5a8a, taille: 1.08 }, x: v.x + v.nx * 2.4 + v.nz * (v.w / 2 + 1.5), y: v.y - v.h / 2, z: v.z + v.nz * 2.4 - v.nx * (v.w / 2 + 1.5), yaw: v.yaw + PI, marque: function () { return S().metro ? null : S().n ? '?' : '!'; }, parler: function (n) { if (!S().n) { n.dire('Psst ! Tu veux des couleurs ? Tiens, 5 bombes de la bande des Pschitt ! Ce mur a une étoile : tu as le droit de le peindre. Ensuite, va voir Zazou dans le parc, là-haut !', 10); S().n = 1; O.sauver(); return; } var f = L.filter(function (q) { return S().f[q.id]; }).length; n.dire(S().metro ? 'Tout le métro est en couleurs ! Les voyageurs ratent leur station exprès pour regarder.' : 'Le métro est tout gris. Il y a des murs à étoile dans chaque station : tu en as peint ' + f + ' sur ' + L.length + '. Peins-en 6 et je te donne ma tirelire !', 8); } }); }
        if (tic % 10 === 0) L.forEach(function (q) { mettre(q, hyp(p.x - q.x, p.z - q.z) + abs(p.y - q.y) * 3); });
        if (S().n >= 1 && O.I.mode === 'playing' && !G.player.vehicle) for (var i = 0; i < L.length; i++) if (L[i].mesh && devant(L[i], p) && o.pressE((S().f[L[i].id] ? 'repeindre ' : 'peindre ') + L[i].nom + ' 🎨')) { peindreMur(L[i]); break; }
        if (!S().metro && L.filter(function (q) { return S().f[q.id]; }).length >= 6) { S().metro = 1; o.bravo({ title: 'LE MÉTRO EN COULEURS !', text: '🚇 6 murs du métro sont peints', color: '#ff9ad8' }, REG.PIECES.metro, 'quete'); o.medaille('gf-metro', 'Artiste du métro', '🚇', 'Peindre 6 murs à étoile dans le métro'); }
      }, fin: function () { bid = null; MURS.filter(function (q) { return q.monde === 'souterrains'; }).forEach(function (q) { vider(q); MURS.splice(MURS.indexOf(q), 1); delete parId[q.id]; }); } });
  }
  function entrerMetro() { if (O && !S().n && !S().met) { S().met = 1; O.K.toast('🎨 Il y a des murs à étoile dans le métro... Parle à Bidon, sur le quai !', '#ffd0f0', true); } }
  window.MCGraffiti = { M: M, REG: REG, ETAPES: ETAPES, mur: mur, entrerMetro: entrerMetro, objectif: function () { return M.objectif(); }, DEPOT: { x: -341.5, y: 10.1, z: -234.5, yaw: -PI / 2 }, get murs() { return MURS; }, _: { pose: pose, tag: tag, poserTag: poserTag, viser: viser, tient: tient, garder: garder, get act() { return act; }, get caisses() { return CAISSES; }, get tags() { return TAGS; }, gens: gens, enBas: enBas } };
  // sur la carte (branche carte-navigation) : le dépôt, l'histoire, les murs et les caisses
  function restent() { return CAISSES.filter(function (c) { return !S().c[c.l]; }); }
  (window.MCCarteAjouts = window.MCCarteAjouts || []).push(function (C) {
    C.lieu({ id: 'vieux-depot', ico: '🎨', nom: 'Le vieux dépôt du métro', x: TRAPPE.x, z: TRAPPE.z, y: 22, genre: 'lieu', etage: 'bas', r: 12, si: function () { return !!O && S().n >= 11; } });
    C.quete({ id: 'graffiti', ico: '🎨', nom: 'La bande des Pschitt', gain: 'La bombe arc-en-ciel',
      etat: function () { return !O ? 0 : S().n >= FIN ? 3 : S().n > 0 ? 2 : 1; }, quoi: function () { var q = M.objectif(); return q ? q.texte : 'Parle à Zazou, dans la ruelle près du parc'; },
      ou: function () { var q = O && but(); return q ? { x: q.x, y: q.y || 22, z: q.z } : O && !S().n ? { x: gens.zazou.x, y: 22, z: gens.zazou.z } : null; }, combien: function () { return O ? min(S().n, FIN) + ' / ' + FIN : ''; } });
    C.quete({ id: 'graffiti-ville', ico: '🌈', nom: 'Toute la ville en couleurs', gain: 'Une médaille',
      etat: function () { return !O || S().n < 4 ? 0 : S().tous ? 3 : 2; }, quoi: function () { return 'Peins les 13 murs à étoile de la ville'; }, ou: function () { return O ? proche(VILLE, function (i) { return S().f[i]; }) : null; }, combien: function () { return O ? villeFaite() + ' / ' + VILLE.length : ''; } });
    C.quete({ id: 'graffiti-bombes', ico: '📦', nom: 'Les caisses de bombes', gain: 'De nouvelles couleurs',
      etat: function () { return !O || S().n < 5 ? 0 : restent().length ? 2 : 3; }, quoi: function () { return 'Trouve les caisses cachées en ville, sur les toits et au port'; }, ou: function () { return null; }, combien: function () { return O ? (CAISSES.length - restent().length) + ' / ' + CAISSES.length : ''; } });
  });
  OC.graffiti = M; OC.module(M);
})();
