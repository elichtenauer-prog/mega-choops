/* MEGA CHOOPS - LA CARTE (janvier 2027) : où je suis, où je vais, qu'est-ce que je peux faire.
   Demande d'Edouard du 02.01.2027 : « un système de navigation, avec une map où on voit où on est, où est-ce qu'on peut aller, avec les différentes quêtes dessus ».
   - la mini-carte toujours à l'écran (touche M, ou toucher la mini-carte) ;
   - la grande carte : deux étages (en bas, dans le ciel), zoom, et à droite les quêtes, les lieux et les mondes ;
   - « J'y vais » : un rayon, la flèche du jeu et un bandeau mènent au but, étape après étape. Un seul but à la fois.
   Dans les autres mondes : la carte des environs. Les époques gardent leur propre carte (epoques.js).

   POUR AJOUTER UN LIEU OU UNE QUÊTE, depuis n'importe quel fichier, sans toucher à celui-ci :
     (window.MCCarteAjouts = window.MCCarteAjouts || []).push(function (C) {
       C.lieu({ id, ico, nom, x, z, y, genre: 'ville' | 'village' | 'lieu' | 'service', etage: 'bas' | 'ciel', r: 30, si: function () { return accessible; } });
       C.quete({ id, ico, nom, gain, etat: function () { return 0; }, quoi: function () { return 'Quoi faire maintenant'; }, ou: function () { return { x, z, y }; }, combien: function () { return '2 / 5'; } });
     });
   etat : 0 pas encore possible (caché), 1 à faire, 2 en cours, 3 finie. Une zone fermée n'est JAMAIS montrée (si: ou etat 0).
   Le catalogue de ce qui existe déjà est dans carte-quetes.js. Un nouveau monde : portes.js, liste(). Branché par outils/brancher-carte.py. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC || !OC.module) return;
  var PI = Math.PI, hyp = Math.hypot, min = Math.min, max = Math.max, abs = Math.abs, rond = Math.round, bas = Math.floor;
  // ---------- réglages ----------
  var REG = {
    CIEL: 60, RAYON_CIEL: 320,       // au-dessus de cette hauteur, et près du centre : on est « dans le ciel »
    MINI: 95, MINI_CIEL: 60,         // mètres montrés autour du joueur sur la mini-carte
    LISTE: 6,                        // quêtes montrées avant « Voir tout »
    ZOOMS: { loin: [1300, 12], milieu: [450, 20], pres: [0, 26] },   // largeur visible en mètres, nombre d'icônes
    NOMS: 9, ARRIVEE: 6
  };
  var MONDE = { x0: -1030, z0: -2100, x1: 1150, z1: 910 }, CIEL = { x0: -310, z0: -310, x1: 310, z1: 310 };
  var COUL = { quete: '#ffd34d', dispo: '#ffffff', monde: '#8a5cff', ville: '#ff8a3d', village: '#ffb35c', lieu: '#3fb56b', service: '#3f9be0', principale: '#ffd34d' };
  var K, O, G, I, W, v, M, LX = [], QX = [], pret = false, tic = 0, err = {};
  var C = window.MCCarte = { REG: REG, lieux: LX, quetes: QX };

  // =====================================================================================
  //  1. LE CATALOGUE
  // =====================================================================================
  function range(L, q) { if (!q || !q.id) return; for (var i = 0; i < L.length; i++) if (L[i].id === q.id) { L[i] = q; return; } L.push(q); }
  C.lieu = function (l) { l.genre = l.genre || 'lieu'; l.etage = l.etage || 'bas'; range(LX, l); return l; };
  C.quete = function (q) { range(QX, q); return q; };
  C.etat = function (id) { for (var i = 0; i < OC.modules.length; i++) if (OC.modules[i].id === id) return OC.modules[i].s || {}; return {}; };
  function ajouter(f) { try { f(C); } catch (e) { console.error('carte : ajout', e); } }
  // un appel qui ne casse jamais la carte
  function lire(q, n, d) { if (typeof q[n] !== 'function') return q[n] == null ? d : q[n]; try { var r = q[n](); return r == null ? d : r; } catch (e) { var k = q.id + n; if (!err[k]) { err[k] = 1; console.warn('carte', q.id, n, e); } return d; } }
  function ouvert(l) { return !l.si || !!lire(l, 'si', false); }
  function jpos() { var P = G.player; return P.vehicle && P.vehicle.pos || P.pos; }
  function auCiel(p) { return p.y > REG.CIEL && hyp(p.x, p.z) < REG.RAYON_CIEL; }
  function etageDe(p) { return p.etage || (p.y != null && auCiel(p) ? 'ciel' : 'bas'); }
  function dist(p) { var j = jpos(); return hyp(p.x - j.x, p.z - j.z); }
  function loin(d) { return d < 60 ? 'tout près' : d < 300 ? 'pas loin' : d < 900 ? 'loin' : 'très loin'; }
  function inconnu(l) { return (l.genre === 'ville' ? 'Ville' : l.genre === 'village' ? 'Village' : l.etage === 'ciel' ? 'Île' : 'Lieu') + ' à découvrir'; }
  function visite(l) {
    var s = M.s, n = G.missions.i; if (s.vu[l.id]) return true; var t = C.etat('terres').vu, h = C.etat('histoire').vus, id = l.id === 'choops' ? 'ville' : l.id === 'ville' ? 'grandville' : l.id;
    if (l.id === 'depart' || (l.genre === 'service') || (t && t[l.id]) || (h && (h[id] || h['tv-' + id])) || (n > 5 && l.id === 'foret') || (n > 7 && /^(ville|pres|lac|pont)$/.test(l.id)) || (n > 9 && /^(glace|volcan|etoile)$/.test(l.id)) || n > 25 && l.etage === 'ciel') { s.vu[l.id] = 1; return true; } return false;
  }
  // la mission principale, comme une quête de plus
  function principale() {
    var m = G.missions, c = m && m.current && m.current(); if (!c || !m.started || (I.world === 'iles' && m.i >= m.list.length - 1)) return null; var t = null;
    try { t = c.target && c.target(); } catch (e) { } if (!t && M.cible0) t = M.cible0;
    return { id: '*', ico: c.icon || '⭐', nom: c.title, etat: 2, quoi: String((c.dynHint ? c.dynHint() : c.hint) || '').replace(/<[^>]*>/g, ''), p: t ? { x: t.x, y: t.y, z: t.z } : null, combien: c.progress ? c.progress() : '', genre: 'principale', type: 'quete' };
  }
  // tout ce qu'on peut montrer maintenant
  function photo() {
    var Q = [], F = [], L = [], D = [], pr = principale(), j = jpos(); QX.forEach(function (q) {
      if (q.monde && q.monde !== 'iles') return; var e = lire(q, 'etat', 0); if (!e) return; if (e > 2) { F.push({ id: q.id, ico: q.ico, nom: q.nom, etat: 3, type: 'quete', gain: q.gain }); return; }
      var p = lire(q, 'ou', null); Q.push({ id: q.id, ico: q.ico, nom: q.nom, etat: e, quoi: lire(q, 'quoi', ''), combien: lire(q, 'combien', ''), gain: q.gain, p: p, d: p ? dist(p) : 9999, genre: e > 1 ? 'quete' : 'dispo', type: 'quete' });
    });
    Q.sort(function (a, b) { return b.etat - a.etat || a.d - b.d; }); if (pr) Q.unshift(pr);
    LX.forEach(function (l) { if (!ouvert(l)) return; var vu = visite(l), p = { x: l.x, z: l.z, y: l.y, etage: l.etage }; L.push({ id: l.id, ico: l.ico, nom: vu ? l.nom : inconnu(l), vu: vu, genre: l.genre, type: 'lieu', p: p, d: hyp(l.x - j.x, l.z - j.z), quoi: vu ? '' : 'Va voir ce qui se cache ici !' }); });
    L.sort(function (a, b) { return a.d - b.d; });
    if (OC.portes) OC.portes.liste().forEach(function (l) { if (l.ferme) return; D.push({ id: l.id, ico: l.ico, nom: l.nom, quoi: 'Par ici : ' + l.ou + '.', genre: 'monde', type: 'monde', p: { x: l.x, y: l.y, z: l.z }, d: hyp(l.x - j.x, l.z - j.z) }); });
    return { Q: Q, F: F, L: L, D: D };
  }
  C.photo = photo;

  // =====================================================================================
  //  2. LES FONDS : dessinés petit à petit, jamais d'un coup
  // =====================================================================================
  var TEINTE = null;
  function teintes() {
    var t = TEINTE = {}; function m(c, n) { n.split(' ').forEach(function (k) { if (v[k] != null) t[v[k]] = c; }); }
    m([118, 188, 86], 'GRASS MOSS FARM TUFT FLOWER_R FLOWER_Y FLOWER_B'); m([150, 112, 72], 'DIRT BARK'); m([140, 140, 148], 'STONE GRAVEL IRON'); m([66, 140, 64], 'LEAVES JLEAVES'); m([150, 104, 62], 'WOOD PLANKS BOARD SIGN'); m([238, 215, 140], 'SAND'); m([190, 228, 246], 'ICE ICEBRICK CRYSTAL DIAMOND'); m([246, 249, 255], 'SNOW MARBLE'); m([226, 92, 44], 'MAGMA'); m([255, 226, 110], 'STAR GOLD GOLDBRICK GOLDLAMP LAMP PAD'); m([84, 62, 120], 'VOID VOIDGEM OBSIDIAN'); m([88, 88, 98], 'ROAD LINE LINEX'); m([184, 182, 180], 'CONCRETE GATE HATCH'); m([196, 96, 70], 'BRICK ROOF CARPET'); m([130, 190, 220], 'WINDOW'); m([58, 150, 210], 'WATER');
    (window.MCBlocsPlus && window.MCBlocsPlus.liste || []).forEach(function (b) { if (b.couleur) t[b.id] = b.couleur; });
  }
  // un fond : rangées de blocs vus du dessus, entre les hauteurs haut et bas
  function fond(x0, z0, x1, z1, pas, haut, basY) { var c = document.createElement('canvas'); c.width = Math.ceil((x1 - x0) / pas); c.height = Math.ceil((z1 - z0) / pas); return { c: c, q: c.getContext('2d'), x0: x0, z0: z0, pas: pas, haut: haut, bas: basY, lig: 0, h: new Float32Array(c.width), fini: false }; }
  function avancer(F, ms) {
    if (F.fini) return true; if (!TEINTE) teintes(); var t0 = performance.now(), n = F.c.width, im = F.q.createImageData(n, 1), D = im.data, i, k, y, b, c, o;
    while (F.lig < F.c.height && performance.now() - t0 < ms) {
      var z = F.z0 + (F.lig + .5) * F.pas; for (i = 0; i < n; i++) {
        var x = F.x0 + (i + .5) * F.pas; k = i * 4; D[k + 3] = 0; if (F.rond && hyp(x - F.cx, z - F.cz) > F.rond) continue; y = W.topAt(x, z, F.haut, F.bas); b = y > -900 ? W.get(bas(x), y, bas(z)) : 0; c = TEINTE[b] || (b ? [160, 150, 150] : null);
        if (F.mer && y < 22) { var e = W.get(bas(x), 21, bas(z)); if (!b || e === v.WATER || OC.eau && OC.eau(bas(x), 21, bas(z))) { c = COULEAU; y = 21; } } if (!c) continue;
        o = 1 + max(-.28, min(.28, (y - (F.h[i] || y)) * .07)) + (F.relief ? max(-.1, min(.2, (y - 24) * .01)) : 0); F.h[i] = y; D[k] = min(255, c[0] * o); D[k + 1] = min(255, c[1] * o); D[k + 2] = min(255, c[2] * o); D[k + 3] = 255;
      } F.q.putImageData(im, 0, F.lig++);
    } return F.fini = F.lig >= F.c.height;
  }
  var COULEAU = [50, 140, 205], FC = null, FB = null, FCO = null;
  function fonds(ms) {   // le centre du monde en détail, puis les îles du ciel
    if (!FB) { FB = fond(-300, -300, 300, 300, 1.5, 46, 2); FB.rond = 298; FB.cx = FB.cz = 0; FB.mer = true; FC = fond(CIEL.x0, CIEL.z0, CIEL.x1, CIEL.z1, 1.5, 170, 58); }
    var a = (ON ? V.etage === 'ciel' : auCiel(jpos())) ? FC : FB, b = a === FC ? FB : FC; if (avancer(a, ms)) avancer(b, ms);
    var T = window.MCTerres; if (ON && T && T.dessinerCarte && !T.carte.pret) { T.carte.on = 1; T.dessinerCarte(); T.carte.on = 0; }   // le grand fond, si le jeu vient de commencer
  }

  // =====================================================================================
  //  3. LE DESSIN (grande carte et mini-carte)
  // =====================================================================================
  var V = { x: 0, z: 0, e: 1, etage: 'bas', onglet: 'quetes', choix: null, tout: false }, ON = null, cv, ctx, PH = null, PINS = [], noms = [], dpr = 1;
  function poserFond(q, F, X, Z, e, lisse) { q.imageSmoothingEnabled = lisse !== false; q.drawImage(F.c, X(F.x0), Z(F.z0), F.c.width * F.pas * e, F.c.height * F.pas * e); }
  function decor(q, w, h, X, Z, e, etage) {
    if (etage === 'coin') { q.fillStyle = '#1b1740'; q.fillRect(0, 0, w, h); if (FCO) poserFond(q, FCO, X, Z, e, e < 5); return; }
    if (etage === 'ciel') {
      q.fillStyle = '#8cc8f6'; q.fillRect(0, 0, w, h); if (!FC) return; poserFond(q, FC, X, Z, e, e < 4); var F = LX.filter(function (l) { return l.etage === 'ciel' && l.genre === 'lieu' && !ouvert(l); }); if (!F.length) return;
      F.forEach(function (l) { q.fillStyle = '#8cc8f6'; q.beginPath(); q.arc(X(l.x), Z(l.z), (l.masque || l.r * 1.5) * e, 0, 2 * PI); q.fill(); });   // une île fermée : on la couvre, puis on redessine ses voisines ouvertes
      q.save(); q.beginPath(); LX.forEach(function (l) { if (l.etage === 'ciel' && l.genre === 'lieu' && ouvert(l)) { q.moveTo(X(l.x) + l.r * 1.12 * e, Z(l.z)); q.arc(X(l.x), Z(l.z), l.r * 1.12 * e, 0, 2 * PI); } }); q.clip(); poserFond(q, FC, X, Z, e, e < 4); q.restore(); return;
    }
    q.fillStyle = '#18224a'; q.fillRect(0, 0, w, h); var T = window.MCTerres, A = T && T.carte; if (A && A.c) { q.imageSmoothingEnabled = true; q.drawImage(A.c, X(A.X0), Z(A.Z0), A.W * A.S * e, A.H * A.S * e); } if (FB) poserFond(q, FB, X, Z, e, e < 5);
    LX.forEach(function (l) { if (l.masque && l.etage !== 'ciel' && !ouvert(l)) cacher(q, X(l.x), Z(l.z), l.masque * e, '38,104,160'); });
  }
  function cacher(q, x, y, r, c) { var g = q.createRadialGradient(x, y, r * .75, x, y, r); g.addColorStop(0, 'rgba(' + c + ',1)'); g.addColorStop(1, 'rgba(' + c + ',0)'); q.fillStyle = g; q.beginPath(); q.arc(x, y, r, 0, 2 * PI); q.fill(); }
  function rondel(q, x, y, r, it, choisi) {
    var pale = it.vu === false, c = it.genre === 'principale' ? '#ffb01f' : COUL[it.genre] || '#fff'; q.globalAlpha = pale ? .8 : 1; q.beginPath(); q.arc(x, y + r * .14, r, 0, 2 * PI); q.fillStyle = 'rgba(12,8,34,.5)'; q.fill();
    q.beginPath(); q.arc(x, y, r, 0, 2 * PI); q.fillStyle = it.type === 'quete' ? '#2a1f5c' : pale ? '#8b91ad' : c; q.fill(); q.lineWidth = r * .2; q.strokeStyle = choisi ? '#7dff9a' : it.type === 'quete' ? c : '#fff'; q.stroke();
    q.font = rond(r * 1.12) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = '#fff'; if (pale) { q.font = '900 ' + rond(r * 1.3) + 'px "Lilita One",sans-serif'; q.fillText('?', x, y + r * .08); } else q.fillText(it.ico, x, y + r * .08);
    if (it.type === 'quete' && it.etat === 1 && it.id !== '*') { q.beginPath(); q.arc(x + r * .78, y - r * .74, r * .46, 0, 2 * PI); q.fillStyle = '#ff4d5e'; q.fill(); q.fillStyle = '#fff'; q.font = '900 ' + rond(r * .78) + 'px "Lilita One",sans-serif'; q.fillText('!', x + r * .78, y - r * .7); } q.globalAlpha = 1;
  }
  function etoile(q, x, y, r) { q.beginPath(); for (var i = 0; i < 10; i++) { var a = -PI / 2 + i * PI / 5, k = i % 2 ? r * .46 : r; q.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); } q.closePath(); }
  function moi(q, x, y, yaw, r, c, bat) {
    if (bat != null) { q.beginPath(); q.arc(x, y, r * (1.3 + bat * 1.5), 0, 2 * PI); q.fillStyle = 'rgba(255,70,90,' + (.42 * (1 - bat)) + ')'; q.fill(); }
    q.save(); q.translate(x, y); q.rotate(-yaw); q.beginPath(); q.moveTo(0, -r * 1.25); q.lineTo(r * .9, r * .95); q.lineTo(0, r * .45); q.lineTo(-r * .9, r * .95); q.closePath(); q.lineJoin = 'round'; q.fillStyle = c || '#ff3b4a'; q.strokeStyle = '#fff'; q.lineWidth = r * .34; q.stroke(); q.fill(); q.restore();
  }
  function texte(q, t, x, y, s, c) { q.font = '400 ' + s + 'px "Lilita One","Arial Black",sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = s * .28; q.strokeStyle = 'rgba(16,12,42,.88)'; q.strokeText(t, x, y); q.fillStyle = c || '#fff'; q.fillText(t, x, y); }
  function yaw() { var P = G.player; return P.vehicle && typeof P.vehicle.yaw === 'number' ? P.vehicle.yaw : P.yaw; }
  function perdu() { var T = window.MCTerres, p = jpos(); return I.world === 'iles' && T && T.profond && T.profond(p.x, p.z) >= .4; }   // dans le Désert Profond, le sable cache tout
  function amiIci() { var d = G.duo, a = d && d.actif && d.actif() && d.etat().ami; return a && a.visible !== false && (a.monde || 'iles') === I.world ? a : null; }
  function ordre(it) { return it.id === M.but && it.type === M.butT ? 0 : it.genre === 'principale' ? 1 : it.genre === 'quete' ? 2 : V.onglet === 'lieux' && it.type === 'lieu' ? 2.5 : V.onglet === 'mondes' && it.type === 'monde' ? 2.5 : it.genre === 'ville' ? 3 : it.genre === 'dispo' ? 4 : it.genre === 'monde' ? 5 : it.genre === 'village' ? 6 : it.genre === 'lieu' ? 7 : 8; }

  function dessiner() {
    if (!ON || !PH) return; var w = cv.width, h = cv.height, e = V.e * dpr, q = ctx, X = function (x) { return (x - V.x) * e + w / 2; }, Z = function (z) { return (z - V.z) * e + h / 2; }, t = performance.now() / 1000, large = w / e, z = large > REG.ZOOMS.loin[0] ? 'loin' : large > REG.ZOOMS.milieu[0] ? 'milieu' : 'pres', r = (G.touch ? 15 : 17) * dpr, tous = [];
    q.setTransform(1, 0, 0, 1, 0, 0); decor(q, w, h, X, Z, e, V.etage);
    PH.Q.concat(PH.L, PH.D).forEach(function (it) {
      if (!it.p || V.etage !== 'coin' && etageDe(it.p) !== V.etage || V.etage === 'coin' && it.genre !== 'principale') return; it.o = ordre(it); if (it === V.choix || V.choix && it.id === V.choix.id && it.type === V.choix.type) it.o = -1;
      if (z === 'loin' && it.o > 3 && it.genre !== 'village' || z === 'milieu' && it.o > 7) return; var x = X(it.p.x), y = Z(it.p.z); if (x < -r || y < -r || x > w + r || y > h + r) return; tous.push({ it: it, x: x, y: y, n: 1 });
    });
    tous.sort(function (a, b) { return a.it.o - b.it.o || (a.it.d || 0) - (b.it.d || 0); }); PINS = []; tous.forEach(function (p) { for (var i = 0; i < PINS.length; i++) if (hyp(PINS[i].x - p.x, PINS[i].y - p.y) < r * 1.75) { PINS[i].n++; return; } if (PINS.length < REG.ZOOMS[z][1]) PINS.push(p); });
    // la ligne en pointillés jusqu'au but
    var p = jpos(), b = M.butP, pe = V.etage === 'coin' || auCiel(p) === (V.etage === 'ciel'); if (b && pe && V.etage !== 'coin' && etageDe(b) === V.etage && !perdu()) { q.setLineDash([9 * dpr, 9 * dpr]); q.lineDashOffset = -t * 22 * dpr; q.lineWidth = 5 * dpr; q.lineCap = 'round'; q.strokeStyle = 'rgba(20,14,50,.6)'; q.beginPath(); q.moveTo(X(p.x), Z(p.z)); q.lineTo(X(b.x), Z(b.z)); q.stroke(); q.lineWidth = 3.4 * dpr; q.strokeStyle = '#7dff9a'; q.stroke(); q.setLineDash([]); }
    for (var i = PINS.length - 1; i >= 0; i--) { var n = PINS[i], ch = n.it.o === -1, k = r * (ch ? 1.35 : n.it.genre === 'principale' ? 1.25 : n.it.genre === 'service' ? .8 : 1); n.r = k; if (ch || n.it.o === 0) { q.beginPath(); q.arc(n.x, n.y, k * (1.35 + .15 * Math.sin(t * 5)), 0, 2 * PI); q.fillStyle = 'rgba(125,255,154,.5)'; q.fill(); } else if (n.it.genre === 'principale') { etoile(q, n.x, n.y, k * (1.75 + .1 * Math.sin(t * 4))); q.fillStyle = '#ffd34d'; q.strokeStyle = '#7a4300'; q.lineWidth = 2 * dpr; q.fill(); q.stroke(); } rondel(q, n.x, n.y, k, n.it, ch); if (n.n > 1) { q.beginPath(); q.arc(n.x + k * .85, n.y + k * .8, k * .52, 0, 2 * PI); q.fillStyle = '#1b1438'; q.fill(); q.lineWidth = 1.5 * dpr; q.strokeStyle = '#fff'; q.stroke(); q.fillStyle = '#fff'; q.font = '900 ' + rond(k * .68) + 'px Nunito,sans-serif'; q.fillText('+' + (n.n - 1), n.x + k * .85, n.y + k * .84); } }
    // les noms : les plus importants d'abord, jamais l'un sur l'autre
    var s = (G.touch ? 13 : 16) * dpr, B = [], N = 0; PINS.forEach(function (n) { if (N >= REG.NOMS && n.it.o > 0 || n.it.vu === false && n.it.o >= 0) return; var nom = n.it.genre === 'principale' ? 'Ta mission' : n.it.nom; q.font = '400 ' + s + 'px "Lilita One","Arial Black",sans-serif'; var lw = q.measureText(nom).width / 2 + 5 * dpr, y = n.y + n.r + s * .85, x = max(lw, min(w - lw, n.x)), a = [x - lw, y - s * .6, x + lw, y + s * .6]; if (B.some(function (o) { return a[0] < o[2] && a[2] > o[0] && a[1] < o[3] && a[3] > o[1]; }) || PINS.some(function (o) { return o !== n && o.x + o.r > a[0] && o.x - o.r < a[2] && o.y + o.r > a[1] && o.y - o.r < a[3]; })) return; B.push(a); N++; texte(q, nom, x, y, s, n.it.genre === 'principale' ? '#ffe28a' : '#fff'); });
    var am = amiIci(); if (am && (V.etage === 'coin' || auCiel(am) === (V.etage === 'ciel'))) { moi(q, X(am.x), Z(am.z), 0, r * .6, '#38b6ff'); texte(q, am.nom || 'Ton ami', X(am.x), Z(am.z) - r * 1.5, s * .9, '#bfe9ff'); }
    if (perdu() && V.etage === 'bas') texte(q, '?', X(640), Z(-1010), r * 3, '#ff6a5a'); else if (pe) { var mx = X(p.x), my = Z(p.z); moi(q, mx, my, yaw(), r * .8, null, (t * .9) % 1); if (mx > 0 && my > 0 && mx < w && my < h) texte(q, 'Tu es ici', mx, my - r * 1.9, s, '#ffd9dd'); }
  }

  // ---------- la mini-carte ----------
  var mini, mq, MT = 104;
  function mini1() {
    var p = jpos(), ciel = I.world === 'iles' && auCiel(p), coin = I.world !== 'iles', w = mini.width, R = ciel ? REG.MINI_CIEL : REG.MINI, e = w / 2 / R, q = mq, X = function (x) { return (x - p.x) * e + w / 2; }, Z = function (z) { return (z - p.z) * e + w / 2; }, d = w / MT; q.setTransform(1, 0, 0, 1, 0, 0); q.save(); q.beginPath(); q.arc(w / 2, w / 2, w / 2, 0, 2 * PI); q.clip();
    if (perdu()) { q.fillStyle = '#e9cf8c'; q.fillRect(0, 0, w, w); texte(q, '?', w / 2, w / 2, w * .5, '#c2703a'); q.restore(); return; }
    decor(q, w, w, X, Z, e, coin ? 'coin' : ciel ? 'ciel' : 'bas'); var r = 9 * d, et = ciel ? 'ciel' : 'bas';
    if (MP && !coin) { var mis = []; MP.forEach(function (it) { if (mis.length > 4 || etageDe(it.p) !== et) return; var x = X(it.p.x), y = Z(it.p.z), dc = hyp(x - w / 2, y - w / 2); if (dc > w / 2 - r * .6 || dc < r * 1.6 || mis.some(function (o) { return hyp(o[0] - x, o[1] - y) < r * 1.9; })) return; mis.push([x, y]); rondel(q, x, y, r, it); }); }
    var am = amiIci(); if (am) { var ax = X(am.x), ay = Z(am.z), ad = hyp(ax - w / 2, ay - w / 2), m = w / 2 - 8 * d; if (ad > m) { ax = w / 2 + (ax - w / 2) / ad * m; ay = w / 2 + (ay - w / 2) / ad * m; } moi(q, ax, ay, 0, 5 * d, '#38b6ff'); }
    var c = M.cap; if (c) { var x = X(c.x), y = Z(c.z), dd = hyp(x - w / 2, y - w / 2), l = w / 2 - 10 * d; if (dd > l) { x = w / 2 + (x - w / 2) / dd * l; y = w / 2 + (y - w / 2) / dd * l; } etoile(q, x, y, 9 * d); q.fillStyle = M.but && M.butP ? '#7dff9a' : '#ffd34d'; q.strokeStyle = '#1b1438'; q.lineWidth = 2.5 * d; q.stroke(); q.fill(); }
    moi(q, w / 2, w / 2, yaw(), 8 * d); q.restore();
  }
  var MP = null;
  // dans un autre monde : ce qu'il y a autour du joueur
  function coin(ms, neuf) {
    var p = jpos(), R = 150, m = I.world; if (neuf || !FCO || FCO.monde !== m || hyp(FCO.cx - p.x, FCO.cz - p.z) > 60 || abs(FCO.y - p.y) > 14) { var A = fond(p.x - R, p.z - R, p.x + R, p.z + R, 2, bas(p.y + 9), max(0, bas(p.y - 40))); A.monde = m; A.cx = p.x; A.cz = p.z; A.y = p.y; A.rond = R; A.relief = false; FCO = A; } return avancer(FCO, ms);
  }

  // =====================================================================================
  //  4. LA GRANDE CARTE
  // =====================================================================================
  function h(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function bornes() { return V.etage === 'ciel' ? CIEL : V.etage === 'coin' ? { x0: FCO.cx - 150, z0: FCO.cz - 150, x1: FCO.cx + 150, z1: FCO.cz + 150 } : MONDE; }
  function emin() { var b = bornes(); return min(cv.width / dpr / (b.x1 - b.x0), cv.height / dpr / (b.z1 - b.z0)) * .98; }
  function serrer() { var b = bornes(), m = emin(), w = cv.width / dpr, hh = cv.height / dpr; V.e = max(m, min(5, V.e)); var ax = max(0, (b.x1 - b.x0) / 2 - w / V.e / 2 + 30), az = max(0, (b.z1 - b.z0) / 2 - hh / V.e / 2 + 30), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2; if (w / V.e >= b.x1 - b.x0) ax = 0; if (hh / V.e >= b.z1 - b.z0) az = 0; V.x = max(cx - ax, min(cx + ax, V.x)); V.z = max(cz - az, min(cz + az, V.z)); }
  function zoomer(k, x, y) { var w = cv.width / dpr / 2, hh = cv.height / dpr / 2, dx = x == null ? 0 : x - w, dy = y == null ? 0 : y - hh, a = V.x + dx / V.e, b = V.z + dy / V.e; V.e = max(emin(), min(5, V.e * k)); V.x = a - dx / V.e; V.z = b - dy / V.e; serrer(); }
  function glisser(x, z, e) { V.vers = { x: x, z: z, e: e || V.e, x0: V.x, z0: V.z, e0: V.e, t: performance.now() }; }
  function etage(n) { if (V.etage === 'coin' || V.etage === n) return; V.etage = n; V.vers = null; V.x = n === 'ciel' ? 0 : jpos().x; V.z = n === 'ciel' ? -10 : jpos().z; V.e = n === 'ciel' ? cv.height / dpr / 330 : cv.width / dpr / 700; serrer(); ON.q.querySelectorAll('[data-et]').forEach(function (b) { b.classList.toggle('on', b.dataset.et === n); }); }
  function choisir(it, aller) { V.choix = it; if (it && it.p) { if (V.etage !== 'coin') etage(etageDe(it.p)); glisser(it.p.x, it.p.z, max(V.e, V.etage === 'ciel' ? cv.width / dpr / 420 : cv.width / dpr / 620)); } panneau(); if (it && ON) { var c = ON.q.querySelector('.cb-liste'); if (c) c.scrollTop = 0; } }
  function ici() { var p = jpos(), b = null, d = 1e9; if (perdu()) return 'Quelque part dans le désert...'; PH.L.forEach(function (l) { if (!l.vu || l.genre === 'service' || (l.p.etage === 'ciel') !== auCiel(p)) return; var k = l.d; if (k < d) { d = k; b = l; } }); return b && d < 130 ? b.nom : auCiel(p) ? 'Dans le ciel' : 'En pleine nature'; }

  function carteDe(it, gros) {
    var suivi = it.id === M.but && it.type === M.butT && M.butP, b = it.genre === 'principale' ? '<em class="or">Ta mission</em>' : it.etat === 2 ? '<em class="enc">En cours</em>' : it.etat === 1 ? '<em class="af">À faire</em>' : it.etat === 3 ? '<em class="fi">✔ Finie</em>' : '', d = it.p && !perdu() ? '<i>' + (V.etage !== 'coin' && auCiel(jpos()) !== (etageDe(it.p) === 'ciel') ? (etageDe(it.p) === 'ciel' ? '⬆ dans le ciel' : '⬇ en bas') : loin(hyp(it.p.x - jpos().x, it.p.z - jpos().z))) + '</i>' : '';
    var s = '<span class="cb-ico' + (it.vu === false ? ' pale' : '') + '">' + (it.vu === false ? '?' : h(it.ico)) + '</span><span class="cb-tx"><b>' + h(it.nom) + '</b>' + (gros || it.genre === 'principale' ? '' : it.quoi && it.type === 'quete' ? '<small>' + h(it.quoi) + '</small>' : '') + '<span class="cb-l">' + b + (it.combien ? '<em class="nb">' + h(it.combien) + '</em>' : '') + d + '</span></span>';
    if (!gros) return '<button class="cb-c' + (suivi ? ' suivi' : '') + '" data-id="' + h(it.id) + '" data-ty="' + it.type + '">' + s + '</button>';
    return '<div class="cb-gros">' + '<button class="cb-x" data-a="ferme" aria-label="Retour">⬅ Retour</button><div class="cb-t">' + s + '</div>' + (it.quoi ? '<p>' + h(it.quoi) + '</p>' : '') + (it.gain ? '<p class="gain">🎁 ' + h(it.gain) + '</p>' : '') + (suivi ? '<button class="cb-go stop" data-a="stop">✋ Ne plus suivre</button>' : it.p && it.etat !== 3 ? '<button class="cb-go" data-a="go">🧭 J\'y vais !</button>' : it.etat === 3 ? '' : '<p class="gain">🔎 À toi de chercher : pas de flèche pour ça !</p>') + '</div>';
  }
  function trouver(ty, id) { var L = ty === 'quete' ? PH.Q.concat(PH.F) : ty === 'lieu' ? PH.L : PH.D; for (var i = 0; i < L.length; i++) if (L[i].id === id) return L[i]; return null; }
  function panneau() {
    if (!ON) return; var c = ON.q.querySelector('.cb-liste'), s = '', L; ON.q.querySelectorAll('[data-on]').forEach(function (b) { b.classList.toggle('on', b.dataset.on === V.onglet); });
    if (V.choix) { V.choix = trouver(V.choix.type, V.choix.id) || V.choix; c.innerHTML = carteDe(V.choix, true); return; }
    if (V.etage === 'coin') { s = PH.Q[0] && PH.Q[0].genre === 'principale' ? carteDe(PH.Q[0]) : ''; c.innerHTML = s + '<p class="cb-vide">Ici, la carte montre ce qu\'il y a autour de toi. Suis l\'étoile pour trouver ton but !</p>'; return; }
    if (V.onglet === 'quetes') { L = PH.Q; var n = V.tout ? L.length : min(L.length, REG.LISTE); s = L.slice(0, n).map(function (q) { return carteDe(q); }).join(''); if (L.length > n) s += '<button class="cb-plus" data-a="tout">Voir les ' + (L.length - n) + ' autres</button>'; if (PH.F.length) s += '<h3>✔ Finies : ' + PH.F.length + '</h3>' + (V.tout ? PH.F.map(function (q) { return carteDe(q); }).join('') : ''); if (!L.length) s = '<p class="cb-vide">Plus rien à faire ici... Bravo, champion ! Va explorer les lieux et les mondes.</p>' + s; }
    else if (V.onglet === 'lieux') { var vus = PH.L.filter(function (l) { return l.vu && l.genre !== 'service'; }), nv = PH.L.filter(function (l) { return !l.vu; }), sv = PH.L.filter(function (l) { return l.genre === 'service'; }); s = '<h3>Découverts : ' + vus.length + ' / ' + (vus.length + nv.length) + '</h3>' + nv.slice(0, 3).map(function (q) { return carteDe(q); }).join('') + (sv.length ? '<h3>🛒 Acheter, se soigner, s\'envoler</h3>' + sv.slice(0, V.tout ? 99 : 3).map(function (q) { return carteDe(q); }).join('') : '') + '<h3>📍 Tu connais déjà</h3>' + vus.slice(0, V.tout ? 99 : 8).map(function (q) { return carteDe(q); }).join('') + (V.tout ? '' : '<button class="cb-plus" data-a="tout">Voir tout</button>'); }
    else s = PH.D.map(function (q) { return carteDe(q); }).join('') || '<p class="cb-vide">Aucune porte ouverte pour l\'instant. Continue ta mission !</p>';
    c.innerHTML = s;
  }
  function taille() { if (!ON) return; var b = ON.g.getBoundingClientRect(); dpr = min(2, window.devicePixelRatio || 1); cv.width = max(50, rond(b.width * dpr)); cv.height = max(50, rond(b.height * dpr)); serrer(); }
  function ouvrir() {
    if (ON || I.mode !== 'playing') return; var E = window.MCEpoques, MM = window.MCMondes; if (MM && MM.dedans && MM.dedans() && E && E.mondes && E.mondes[MM.actuel()]) { E.carte(); return; }
    if (O.dansFosse) { O.toast('🗺️ Il fait trop noir ici pour lire la carte...', '#cfe8ff'); return; }
    I.mode = 'paused'; if (G.input.unlock) G.input.unlock(); if (G.audio.setEngine) G.audio.setEngine(null); O.son('click'); var hors = I.world !== 'iles', p = jpos();
    PH = photo(); V.choix = null; V.tout = false; V.vers = null; V.onglet = 'quetes'; if (hors) { coin(20, true); V.etage = 'coin'; } else V.etage = auCiel(p) ? 'ciel' : 'bas';
    var el = document.createElement('div'); el.id = 'mc-carte'; if (G.touch) el.className = 'tel'; if (hors) el.classList.add('coin');
    el.innerHTML = '<div class="cb-g"><canvas></canvas><div class="cb-ici"><span>📍 <b></b></span></div><div class="cb-et"><button data-et="ciel">☁️ Dans le ciel</button><button data-et="bas">🌍 En bas</button></div><div class="cb-z"><button data-a="plus" aria-label="Agrandir">+</button><button data-a="moins" aria-label="Réduire">−</button><button data-a="moi" aria-label="Me retrouver">📍</button></div></div><div class="cb-d"><div class="cb-h"><h2>🗺️ ' + (hors ? 'Autour de toi' : 'La carte') + '</h2><button class="cb-f" data-a="fin">✖</button></div><div class="cb-o"><button data-on="quetes">📜 Quêtes</button><button data-on="lieux">📍 Lieux</button><button data-on="mondes">🌀 Mondes</button></div><div class="cb-liste"></div></div>';
    document.body.appendChild(el); document.body.classList.add('mc-carte-on'); ON = { q: el, g: el.querySelector('.cb-g'), t: 0 }; cv = el.querySelector('canvas'); ctx = cv.getContext('2d'); V.x = p.x; V.z = p.z; taille(); if (V.etage === 'ciel') { V.x = 0; V.z = -10; V.e = cv.height / dpr / 330; } else V.e = hors ? 0 : cv.width / dpr / 700; serrer(); if (hors) { V.x = p.x; V.z = p.z; }
    el.querySelectorAll('[data-et]').forEach(function (b) { b.classList.toggle('on', b.dataset.et === V.etage); }); el.querySelector('.cb-ici b').textContent = hors ? 'Tu es dans un autre monde' : 'Tu es ici : ' + ici(); gestes(el); panneau(); boucle();
  }
  function fermer() { if (!ON) return; ON.q.remove(); document.body.classList.remove('mc-carte-on'); ON = null; cv = ctx = null; PINS = []; if (I.mode === 'paused') G.resume(); }
  function boucle() {
    if (!ON) return; requestAnimationFrame(boucle); var t = performance.now(); if (t - ON.t < 40) return; ON.t = t; if (V.etage === 'coin') coin(10); else fonds(10);
    var m = V.vers; if (m) { var k = min(1, (t - m.t) / 420), f = 1 - Math.pow(1 - k, 3); V.x = m.x0 + (m.x - m.x0) * f; V.z = m.z0 + (m.z - m.z0) * f; V.e = m.e0 + (m.e - m.e0) * f; serrer(); if (k >= 1) V.vers = null; } try { dessiner(); } catch (e) { if (!err.d) { err.d = 1; console.error('carte', e); } }
  }
  function gestes(el) {
    var P = {}, der = null, bouge = 0, ec = 0; function pt(e) { var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; } function nbP() { return Object.keys(P); }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } P[e.pointerId] = pt(e); V.vers = null; if (nbP().length === 1) { bouge = 0; } else bouge = 99; ec = 0; });
    cv.addEventListener('pointermove', function (e) { var a = P[e.pointerId]; if (!a) { var q = pt(e); cv.style.cursor = touche(q.x, q.y) ? 'pointer' : 'grab'; return; } var n = pt(e), k = nbP(); if (k.length === 1) { bouge += abs(n.x - a.x) + abs(n.y - a.y); if (bouge > 7) { V.x -= (n.x - a.x) / V.e; V.z -= (n.y - a.y) / V.e; serrer(); } P[e.pointerId] = n; } else { P[e.pointerId] = n; var u = P[k[0]], w = P[k[1]], d = hyp(u.x - w.x, u.y - w.y); if (ec) zoomer(d / ec, (u.x + w.x) / 2, (u.y + w.y) / 2); ec = d; } });
    function fin(e) { var a = P[e.pointerId]; delete P[e.pointerId]; ec = 0; if (!a || e.type !== 'pointerup' || bouge > 7) return; var n = touche(a.x, a.y); if (!n) { if (V.choix) choisir(null); return; } if (n.n > 1 && V.e < 4.5 && n.it.o >= 0) { glisser(n.it.p.x, n.it.p.z, min(5, V.e * 2.2)); return; } O.son('click'); choisir(n.it); }
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin); cv.addEventListener('wheel', function (e) { e.preventDefault(); V.vers = null; var q = pt(e); zoomer(Math.pow(1.0016, -e.deltaY), q.x, q.y); }, { passive: false });
    el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b) return; e.stopPropagation(); b.blur(); O.son('click'); var d = b.dataset, p = jpos(); if (d.et) { V.choix = null; etage(d.et); panneau(); } else if (d.on) { V.onglet = d.on; V.choix = null; V.tout = false; panneau(); el.querySelector('.cb-liste').scrollTop = 0; } else if (d.id) choisir(trouver(d.ty, d.id));
      else if (d.a === 'fin') fermer(); else if (d.a === 'ferme') choisir(null); else if (d.a === 'tout') { V.tout = true; panneau(); } else if (d.a === 'plus') zoomer(1.6); else if (d.a === 'moins') zoomer(1 / 1.6); else if (d.a === 'moi') { if (V.etage !== 'coin') etage(auCiel(p) ? 'ciel' : 'bas'); if (!perdu()) glisser(p.x, p.z, max(V.e, cv.width / dpr / 500)); } else if (d.a === 'go') { var it = V.choix; fermer(); suivre(it.type, it.id); } else if (d.a === 'stop') { arreter(); panneau(); }
    });
    ['touchstart', 'touchmove', 'touchend', 'mousedown', 'mouseup'].forEach(function (n) { el.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
  }
  function touche(x, y) { var b = null, d = 1e9; x *= dpr; y *= dpr; PINS.forEach(function (n) { var k = hyp(n.x - x, n.y - y); if (k < max(n.r * 1.3, 22 * dpr) && k < d) { d = k; b = n; } }); return b; }

  // =====================================================================================
  //  5. LE GUIDE : « J'y vais »
  // =====================================================================================
  var ray, pil, cap3;
  function butDe(ty, id) { var i, q; if (ty === 'quete') { if (id === '*') return null; for (i = 0; i < QX.length; i++) if (QX[i].id === id) { q = QX[i]; var e = lire(q, 'etat', 0); return { nom: q.nom, ico: q.ico, fini: e > 2, perdu: !e, p: lire(q, 'ou', null), quoi: lire(q, 'quoi', ''), q: 1 }; } } else if (ty === 'lieu') { for (i = 0; i < LX.length; i++) if (LX[i].id === id) { q = LX[i]; return { nom: visite(q) ? q.nom : inconnu(q), ico: q.ico, p: { x: q.x, y: q.y, z: q.z, etage: q.etage }, r: q.genre === 'service' ? 5 : min(q.r || 12, 14), quoi: '', perdu: !ouvert(q) }; } } else if (OC.portes) { var L = OC.portes.liste(); for (i = 0; i < L.length; i++) if (L[i].id === id) return { nom: L[i].nom, ico: L[i].ico, p: L[i], quoi: L[i].ou, r: 5, perdu: L[i].ferme }; } return null; }
  function suivre(ty, id) {
    if (ty === 'quete' && id === '*') { arreter(); O.toast('⭐ Suis l\'étoile dorée : c\'est ta mission !', '#ffd34d', true); return; }
    var b = butDe(ty, id); if (!b || !b.p) return; M.but = id; M.butT = ty; M.s.nom = ty + ':' + id; M.butP = b.p; M.pres = 0; maj(); O.toast('🧭 En route ! ' + (b.quoi || b.nom), '#9dffb4', true); O.sauver && O.sauver();
  }
  function arreter() { M.but = M.butT = M.butP = M.B = null; if (M.s) M.s.nom = ''; if (ray) ray.visible = false; if (pil) pil.style.display = 'none'; }
  C.suivre = suivre; C.arreter = arreter; C.ouvrir = ouvrir; C.fermer = fermer;
  // pour monter au ciel : le tremplin le plus proche ; pour redescendre : la grande route
  function etape(p, b) {
    var haut = auCiel(p), cible = etageDe(b) === 'ciel', vh = G.player.vehicle, vol = vh && /plane|jet|heli|fusee|ufo|soucoupe/.test(vh.kind || ''), m = G.meta, i, q, d, r = null, dm = 1e9; if (haut === cible || vol) return null;
    if (cible) { (m.pads || []).forEach(function (k) { if (k.label || k.locked || k.world && k.world !== 'iles' || k.y > 50) return; d = hyp(k.x - p.x, k.z - p.z); if (d < dm) { dm = d; r = k; } }); return r && { x: r.x, y: r.y + 1.5, z: r.z, mot: 'Monte au ciel : saute sur le tremplin 🚀' }; }
    q = m.descentPath; if (!q || !q.length) return null; var n = 0; for (i = 0; i < q.length; i++) { d = hyp(q[i].x - p.x, q[i].z - p.z) + abs(q[i].y - p.y); if (d < dm) { dm = d; n = i; } } r = q[min(q.length - 1, dm < 12 ? n + 1 : n)]; return { x: r.x, y: r.y + 1.5, z: r.z, mot: 'Descends par la grande route ⬇' };
  }
  function maj() {
    if (!M.but) return; var b = butDe(M.butT, M.but); if (!b || b.perdu) { arreter(); return; } if (b.fini) { O.toast('🎉 ' + b.nom + ' : quête finie, bravo !', '#9dffb4', true); O.son('victory'); arreter(); return; } M.B = b; M.butP = b.p; if (!b.p) { M.et = null; return; } M.et = etape(jpos(), b.p);
  }
  function guider() {
    var b = M.B, on = !!M.but && !!b && I.world === 'iles' && !O.dansFosse && !perdu(), p = jpos(), c = on && (M.et || b.p); M.cible0 = null; var ms = G.missions, q; if (!c) { ray.visible = false; if (pil.style.display !== 'none' && !(on && b)) pil.style.display = 'none'; M.cap = ms.targetPos; if (on && b) ecrire(b.ico, b.nom, b.quoi, '🔎', null); return; }
    var d = hyp(c.x - p.x, c.z - p.z), y = c.y == null ? (d < 90 ? O.fond || 0 : 0) : c.y; if (c.y == null) { if (M.sx !== c.x || M.sz !== c.z || tic % 60 === 0) { M.sx = c.x; M.sz = c.z; var s = d < 120 ? W.topAt(c.x, c.z, 60, 15) : -999; M.sy = s > 0 ? s + 1 : 23; } y = M.sy; }
    ray.visible = I.mode === 'playing' && d > 5; ray.position.set(c.x, max(y - 1, 18), c.z);
    var urgence = window.MCAssaut && window.MCAssaut.A && window.MCAssaut.A.vol || G.nightMgr && G.nightMgr.refugeTarget && G.nightMgr.refugeTarget(); if (!urgence) { q = cap3 || (cap3 = new K.V3()); q.set(c.x, y + 2, c.z); ms.targetPos = q; var a = ms.arrow; if (a) { a.visible = I.mode === 'playing' && !G.player.vehicle && d > 6; if (a.visible) { a.position.set(p.x - Math.sin(G.player.yaw) * 2.4, p.y + .35 + Math.sin(I.time * 4) * .08, p.z - Math.cos(G.player.yaw) * 2.4); a.rotation.set(0, Math.atan2(-(c.x - a.position.x), -(c.z - a.position.z)), 0); } } } M.cap = ms.targetPos;
    var la = d < (b.r || REG.ARRIVEE) && (c.y == null || abs(c.y - p.y) < 9); if (la && !M.et && !b.q) { O.toast('🎉 Tu y es : ' + b.nom + ' !', '#9dffb4', true); O.son('pickup'); arreter(); return; }
    ecrire(b.ico, b.nom, M.et ? M.et.mot : la ? 'C\'est ici ! ' + b.quoi : b.quoi || 'Suis le rayon vert', rond(d) + ' m', Math.atan2(-(c.x - p.x), -(c.z - p.z)) - yaw());
  }
  function ecrire(ico, nom, quoi, m, a) { if (pil.style.display === 'none') pil.style.display = ''; var k = ico + nom + quoi; if (pil.k !== k) { pil.k = k; pil.innerHTML = '<span class="f">⬆</span><span class="t"><b>' + h(ico + ' ' + nom) + '</b><small>' + h(quoi) + '</small></span><em></em>'; pil.m = null; } if (pil.m !== m) { pil.m = m; pil.lastChild.textContent = m; } pil.firstChild.style.visibility = a == null ? 'hidden' : ''; if (a != null) pil.firstChild.style.transform = 'rotate(' + rond(-a * 180 / PI) + 'deg)'; }

  // =====================================================================================
  //  6. LE MODULE
  // =====================================================================================
  function styles() {
    var s = document.createElement('style'); s.textContent = '#mc-mini{position:fixed;left:14px;top:114px;z-index:6;width:110px;height:110px;padding:0;border:4px solid #ffd34d;border-radius:50%;background:#18224a;box-shadow:0 4px 0 rgba(0,0,0,.5);cursor:pointer;touch-action:manipulation}#mc-mini canvas{width:100%;height:100%;display:block;border-radius:50%}#mc-mini span{position:absolute;left:50%;bottom:-13px;transform:translateX(-50%);background:#ffd34d;color:#2a2238;border-radius:10px;padding:1px 9px;font:800 13px var(--text,sans-serif);white-space:nowrap}body.mc-cine-on #mc-mini,body.mc-cine-on #mc-but{display:none!important}' +
      '#mc-but{position:absolute;left:50%;top:66px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;max-width:min(440px,46vw);background:rgba(27,20,56,.9);border:3px solid #7dff9a;border-radius:14px;color:#fff;font:800 15px/1.2 var(--text,sans-serif);padding:5px 12px;pointer-events:none}#mc-but .f{color:#7dff9a;font-size:22px;line-height:1}#mc-but .t{min-width:0}#mc-but b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#mc-but small{display:block;font-size:13px;font-weight:700;color:#d9d3f5}#mc-but em{font:400 17px var(--title,sans-serif);color:#ffd34d;white-space:nowrap}' +
      '#mc-carte{position:fixed;inset:0;z-index:90;display:flex;gap:12px;padding:14px;box-sizing:border-box;background:rgba(14,10,34,.9);color:#fff;font:700 15px/1.3 var(--text,sans-serif);user-select:none;-webkit-user-select:none}#mc-carte *{box-sizing:border-box}#mc-carte button{font:inherit;color:inherit;border:0;cursor:pointer;touch-action:manipulation}#mc-carte button:focus-visible{outline:3px solid #fff;outline-offset:2px}#mc-carte .cb-g{position:relative;flex:1;min-width:0;border:4px solid #ffd34d;border-radius:20px;overflow:hidden;background:#18224a}#mc-carte canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab}' +
      '#mc-carte .cb-ici{position:absolute;left:12px;top:12px;right:12px;pointer-events:none}#mc-carte .cb-ici span{display:inline-block;max-width:100%;background:rgba(27,20,56,.9);border-radius:12px;padding:7px 13px;font-size:16px}#mc-carte .cb-et{position:absolute;left:12px;bottom:12px;display:flex;background:rgba(27,20,56,.9);border-radius:14px;padding:4px;gap:4px}#mc-carte .cb-et button{background:none;border-radius:11px;padding:9px 14px;min-height:44px}#mc-carte .cb-et button.on{background:#ffd34d;color:#2a2238}#mc-carte .cb-z{position:absolute;right:12px;bottom:12px;display:flex;flex-direction:column;gap:7px}#mc-carte .cb-z button{width:48px;height:48px;border-radius:14px;background:rgba(27,20,56,.92);border:2px solid #fff;font-size:25px;line-height:1}#mc-carte.coin .cb-et,#mc-carte.coin .cb-o{display:none}' +
      '#mc-carte .cb-d{width:clamp(270px,33vw,390px);display:flex;flex-direction:column;background:#241b4e;border:4px solid #4b3a94;border-radius:20px;padding:12px;min-height:0}#mc-carte .cb-h{display:flex;align-items:center;justify-content:space-between}#mc-carte h2{margin:0;font:400 27px/1.1 var(--title,sans-serif);color:#ffd34d}#mc-carte .cb-f{width:46px;height:46px;border-radius:14px;background:#ff5a6a;font-size:20px}#mc-carte .cb-o{display:flex;gap:6px;margin:10px 0 8px}#mc-carte .cb-o button{flex:1;background:#382b73;border-radius:12px;padding:6px 4px;min-height:44px;font-size:14px;white-space:nowrap}#mc-carte .cb-o button.on{background:#ffd34d;color:#2a2238}#mc-carte .cb-liste{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;scrollbar-width:thin;scrollbar-color:#7a67c9 transparent;padding-right:3px}' +
      '#mc-carte .cb-c{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:#33276b;border:2px solid transparent;border-radius:14px;padding:8px 10px;margin:0 0 7px;min-height:56px}#mc-carte .cb-c:hover{border-color:#8f7be0}#mc-carte .cb-c.suivi{border-color:#7dff9a}#mc-carte .cb-ico{flex:none;width:42px;height:42px;border-radius:50%;background:#1b1438;display:grid;place-items:center;font-size:23px}#mc-carte .cb-ico.pale{background:#8b91ad;font:400 24px var(--title,sans-serif)}#mc-carte .cb-tx{min-width:0;flex:1}#mc-carte .cb-tx b{display:block;font-size:16px;line-height:1.2}#mc-carte .cb-tx small{display:block;font-size:13px;color:#d6cff5;line-height:1.25;margin-top:1px}#mc-carte .cb-l{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:3px;font-size:13px}#mc-carte .cb-l i{font-style:normal;color:#b9aee8}#mc-carte .cb-l em{font-style:normal;border-radius:8px;padding:1px 8px;font-size:12px}#mc-carte em.or{background:#ffd34d;color:#3a2400}#mc-carte em.enc{background:#ffb35c;color:#3a2400}#mc-carte em.af{background:#ff4d5e}#mc-carte em.fi{background:#2f9e5a}#mc-carte em.nb{background:#1b1438}' +
      '#mc-carte h3{margin:8px 2px 6px;font:800 14px var(--text,sans-serif);color:#c9bdf7}#mc-carte .cb-plus{width:100%;min-height:44px;background:#4b3a94;border-radius:12px;margin-bottom:6px}#mc-carte .cb-vide{color:#d6cff5;padding:6px 4px;margin:0}#mc-carte .cb-gros{background:#33276b;border-radius:16px;padding:12px}#mc-carte .cb-x{background:#4b3a94;border-radius:10px;padding:6px 12px;min-height:40px;margin-bottom:10px}#mc-carte .cb-t{display:flex;gap:12px;align-items:center}#mc-carte .cb-t .cb-ico{width:58px;height:58px;font-size:32px}#mc-carte .cb-t b{font:400 21px/1.15 var(--title,sans-serif)}#mc-carte .cb-gros p{margin:10px 0 0;font-size:16px;line-height:1.35}#mc-carte .cb-gros .gain{color:#ffe28a;font-size:15px}#mc-carte .cb-go{display:block;width:100%;min-height:56px;margin-top:14px;border-radius:16px;background:#3fd06b;color:#08290f;font:400 23px var(--title,sans-serif);box-shadow:0 5px 0 #1e7a3a}#mc-carte .cb-go:active{transform:translateY(3px);box-shadow:0 2px 0 #1e7a3a}#mc-carte .cb-go.stop{background:#8b91ad;box-shadow:0 5px 0 #535a78;color:#14122b}' +
      '#mc-carte.tel{padding:calc(6px + env(safe-area-inset-top)) calc(8px + env(safe-area-inset-right)) calc(6px + env(safe-area-inset-bottom)) calc(8px + env(safe-area-inset-left));gap:8px}@media(max-height:520px){#mc-carte .cb-d{padding:7px;width:clamp(250px,36vw,330px)}#mc-carte h2{font-size:20px}#mc-carte .cb-f{width:44px;height:38px}#mc-carte .cb-o{margin:5px 0 6px;gap:4px}#mc-carte .cb-o button{font-size:12.5px;min-height:40px;padding:3px}#mc-carte .cb-ici{left:8px;top:8px}#mc-carte .cb-ici span{font-size:13px;padding:4px 10px}#mc-carte .cb-et{left:8px;bottom:8px}#mc-carte .cb-et button{padding:6px 10px;min-height:40px;font-size:13px}#mc-carte .cb-z{right:8px;bottom:8px;gap:5px}#mc-carte .cb-z button{width:44px;height:44px}#mc-carte .cb-c{padding:6px 8px;margin-bottom:5px}#mc-carte .cb-ico{width:36px;height:36px;font-size:20px}#mc-carte .cb-tx b{font-size:14.5px}#mc-carte .cb-gros{padding:8px 10px}#mc-carte .cb-x{margin-bottom:6px;padding:4px 10px}#mc-carte .cb-t .cb-ico{width:44px;height:44px;font-size:25px}#mc-carte .cb-t b{font-size:18px}#mc-carte .cb-gros p{margin-top:6px;font-size:14px}#mc-carte .cb-go{min-height:48px;margin-top:8px;font-size:20px}}' +
      'html.touch #mc-mini{left:calc(var(--sl,0px) + 200px);top:calc(var(--st,0px) + 64px);width:58px;height:58px;border-width:3px}html.touch #mc-mini span{font-size:10px;bottom:-10px;padding:0 6px}html.touch #mc-but{top:calc(var(--st,0px) + 40px);left:max(calc(var(--sl,0px) + 268px),31vw);transform:none;font-size:12px;width:max-content;max-width:38vw;padding:3px 9px;gap:7px}html.touch #mc-but small{font-size:10.5px}html.touch #mc-but .f{font-size:17px}html.touch #mc-but em{font-size:13px}@media(prefers-reduced-motion:reduce){#mc-carte .cb-go:active{transform:none}}'; document.head.appendChild(s);
    var b = M.bt = document.createElement('button'); b.id = 'mc-mini'; b.setAttribute('aria-label', 'Ouvrir la carte'); mini = document.createElement('canvas'); mini.width = mini.height = MT * min(2, window.devicePixelRatio || 1); mq = mini.getContext('2d'); b.appendChild(mini); var t = document.createElement('span'); t.textContent = G.touch ? 'Carte' : 'Carte : M'; b.appendChild(t); b.style.display = 'none'; document.body.appendChild(b);
    b.addEventListener('click', function (e) { e.stopPropagation(); b.blur(); ouvrir(); }); b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    pil = document.createElement('div'); pil.id = 'mc-but'; pil.style.display = 'none'; (document.getElementById('hud') || document.body).appendChild(pil);
    addEventListener('keydown', function (e) { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; if (ON) { if (e.code === 'KeyM' || e.code === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); if (e.code === 'Escape' && V.choix) choisir(null); else fermer(); } else if (e.code !== 'Tab' && e.code !== 'Enter' && e.code !== 'Space') e.stopImmediatePropagation(); } else if (e.code === 'KeyM' && I.mode === 'playing' && !/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) { e.preventDefault(); ouvrir(); } }, true);
    addEventListener('resize', function () { if (ON) taille(); });
  }
  M = {
    id: 'carte', etat: function () { return { vu: {}, nom: '' }; },   // nom = le but suivi (ce mot n'est pas partagé à deux : chacun suit le sien)
    init: function (o) {
      O = o; K = o.K; G = o.game; I = o.I; W = o.W; v = o.v; ray = K.beam(0x7dff9a, 80, 1.1); ray.visible = false; O.racine.add(ray); styles();
      var L = window.MCCarteAjouts || []; L.forEach(ajouter); window.MCCarteAjouts = { push: ajouter }; pret = true;
    },
    sync: function () { var n = String(M.s && M.s.nom || ''), i = n.indexOf(':'); if (!M.s.vu) M.s.vu = {}; if (i > 0 && pret) { M.butT = n.slice(0, i); M.but = n.slice(i + 1); M.butP = null; } else { M.but = M.butT = M.butP = M.B = null; } },
    update: function () {
      if (!pret) return; tic++; var joue = I.mode === 'playing', p = jpos(); if (tic % 10 === 0) { var d = joue && !O.dansFosse ? '' : 'none'; if (M.bt.style.display !== d) M.bt.style.display = d; }
      if (!joue) return; if (I.world === 'iles') { if (tic > 60 && tic % 2) fonds(1); } else if (tic % 3 === 0) coin(1.5);
      if (tic % 30 === 11) maj(); guider();
      if (tic % 60 === 29 && I.world === 'iles') { LX.forEach(function (l) { if (!M.s.vu[l.id] && ouvert(l) && hyp(l.x - p.x, l.z - p.z) < (l.r || 20) && (l.etage === 'ciel') === auCiel(p)) M.s.vu[l.id] = 1; }); var P = photo(); MP = P.Q.filter(function (q) { return q.p && q.d < 160 && q.id !== '*'; }).slice(0, 8).concat(P.D.filter(function (q) { return q.d < 160; }), P.L.filter(function (q) { return q.d < 160 && q.genre === 'service'; }).slice(0, 6)); }
      if (tic % 12 === 5 && M.bt.style.display !== 'none') try { mini1(); } catch (e) { if (!err.m) { err.m = 1; console.error('mini-carte', e); } }
    }
  };
  C.M = M; C.V = V; OC.module(M);
})();
