/* MEGA CHOOPS - LES PROFONDEURS (2 janvier 2027) : on ne tombe plus jamais dans le vide en creusant l'île du bas.
   - Le dessous de l'île, qui était creux, est rempli de roche jusqu'à y = 0.
   - Sous y = 0, le monde continue jusqu'à y = -64 : pierre, ardoise, roche noire, braise, puis un socle incassable.
   - Des filons d'or, des cavernes, et un minerai à nous, l'ARLEQUITE : des losanges de couleur qui glissent.
   Tout est calculé par une formule (MCSousSol.roche) : rien n'est gardé en mémoire, sauf les quelques morceaux autour du joueur.
   Les blocs cassés ou posés sont dans la sauvegarde habituelle (world.edits), comme partout ailleurs.
   Sous y = 0 il n'y a jamais d'eau, même sous la mer (le socle du fond de la mer reste incassable).
   Pour construire en bas : MCSousSol.zone({x0,y0,z0,x1,y1,z1, bloc: function (x, y, z) { return numéro, 0 (vide) ou null (roche) }}), à déclarer au chargement du fichier.
   Branché dans jouer/index.html par outils/brancher-sous-sol.py (le monde du jeu sait alors lire sous zéro : world.sous). */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var REG = {
    FOND: -64,                       // le socle incassable
    ARDOISE: -12, NOIRE: -34, BRAISE: -53,   // où commence chaque couche
    OR: -5, ARLEQUITE: -24,          // on n'en trouve pas au-dessus
    PIECES_OR: 8, PIECES_ARL: 120, POUR_PIOCHE: 5,
    AUTOUR: 1, RETIRER: 3            // morceaux de 32 m préparés autour du joueur, et distance où on les oublie
  };
  var COUCHES = [['La pierre', '#c9d2dc'], ["L'ardoise", '#8fb0d8'], ['La roche noire', '#b79cf0'], ['La braise', '#ff9a5a']];
  var bas = Math.floor, hyp = Math.hypot, min = Math.min, max = Math.max, imul = Math.imul, h2 = OC.outils.h2, fbm = OC.outils.fbm;
  var W, V, G, I, K, O, ids = window.MCBlocsPlus.id, zones = [], VIDE = new Uint8Array(32768);
  var L = new Map();                 // les morceaux d'en bas, à part : le reste du jeu ne les voit pas dans world.chunks
  var index = new Map(), indexN = -1, indexE = null;   // morceau -> nombre de blocs changés par le joueur
  var S = window.MCSousSol = { REG: REG, morceaux: L, COUCHES: COUCHES };

  function h3(a, b, c) { var e = imul(a, 374761393) + imul(b, 668265263) + imul(c, 1440662683) | 0; e = imul(e ^ e >>> 13, 1274126177); e = imul(e ^ e >>> 15, 1103515245); return ((e ^ e >>> 16) >>> 0) / 4294967296; }
  function cle(cx, cy, cz) { return -(((cx + 512) * 8 - cy) * 1024 + cz + 512); }
  S.zone = function (z) { zones.push(z); return z; };
  // il y a des profondeurs sous ce point ? (le monde principal, pas les abysses ni les autres mondes)
  function ici(x) { return !!W && x > -1500 && (!I || I.world === 'iles') && !(window.MCMondes && window.MCMondes.actuel && window.MCMondes.actuel() !== 'iles'); }
  // la hauteur où l'on est vraiment tombé dans le vide
  S.fond = function (p) { return p.y < -6 && ici(p.x) ? REG.FOND - 8 : -6; };

  // =====================================================================================
  //  1. LA FORMULE DE LA ROCHE
  // =====================================================================================
  var ox = NaN, oz = NaN, onde = 0;
  function ondule(x, z) { if (x !== ox || z !== oz) { ox = x; oz = z; onde = fbm(x * .03 + 9, z * .03) * 5; } return onde; }
  S.couche = function (x, y, z) { var Y = y + ondule(x, z); return Y > REG.ARDOISE ? 0 : Y > REG.NOIRE ? 1 : Y > REG.BRAISE ? 2 : 3; };
  // une caverne par grande case, jamais à cheval sur deux cases : un seul calcul par bloc. Rend 0 hors caverne, 1 dedans, 2 sur sa paroi
  var CX = 26, CY = 15, cav = { k: '', x: 0, y: 0, z: 0, rx: 0, ry: 0, t: 0 };
  function caverne(x, y, z) {
    var a = bas(x / CX), b = bas(y / CY), c = bas(z / CX); if (cav.a !== a || cav.b !== b || cav.c !== c) {
      cav.a = a; cav.b = b; cav.c = c; var h = h3(a, b, c); cav.t = b <= -2 && b >= -4 && h < .26 ? 1 : 0;
      if (cav.t) { cav.rx = 5 + h * 17; cav.ry = 3 + h * 7; cav.x = a * CX + CX / 2 + (h3(a, b, c + 7001) - .5) * 4; cav.y = b * CY + CY / 2 + .5; cav.z = c * CX + CX / 2 + (h3(a + 7001, b, c) - .5) * 4; cav.tresor = h < .09; if (zones.length && presZone(cav.x, cav.y, cav.z, cav.rx + 4)) cav.t = 0; }
    }
    if (!cav.t) return 0; var dx = (x + .5 - cav.x) / cav.rx, dy = (y + .5 - cav.y) / cav.ry, dz = (z + .5 - cav.z) / cav.rx, d = dx * dx + dy * dy + dz * dz;
    if (d > 2) return 0; d += (h3(x, y, z) - .5) * .22; return d < 1 ? 1 : d < 1.6 ? 2 : 0;
  }
  function presZone(x, y, z, m) { for (var i = 0; i < zones.length; i++) { var q = zones[i]; if (x >= q.x0 - m && x <= q.x1 + m && y >= q.y0 - m && y <= q.y1 + m && z >= q.z0 - m && z <= q.z1 + m) return true; } return false; }
  // un filon par petite case : un cœur et quelques blocs autour. Rend une force de 0 à 1
  function filon(x, y, z, t, graine, part, r) {
    var a = bas(x / t), b = bas(y / t), c = bas(z / t); if (h3(a + graine, b, c) > part) return false; var m = t - 2 * r, e = h3(a, b + graine, c), f = h3(a, b, c + graine), g = fract(e * 97);
    var dx = x - a * t - r - e * m, dy = y - b * t - r - g * m, dz = z - c * t - r - f * m; return dx * dx + dy * dy + dz * dz < r * r * (.55 + .6 * h3(x, y + graine, z));
  }
  function fract(v) { return v - bas(v); }
  S.roche = function (x, y, z) {
    if (y <= REG.FOND) return V.MARBLE;
    var calme = false; for (var i = 0; i < zones.length; i++) { var q = zones[i]; if (x < q.x0 - 3 || x > q.x1 + 3 || y < q.y0 - 3 || y > q.y1 + 3 || z < q.z0 - 3 || z > q.z1 + 3) continue; if (x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1 && z >= q.z0 && z <= q.z1) { var b = q.bloc(x, y, z); if (b != null) return b; } calme = true; }
    var n = S.couche(x, y, z), cv = calme ? 0 : caverne(x, y, z), h;
    if (cv === 1) { // au milieu du sol des cavernes aux trésors, un petit tas d'arlequite
      if (cav.tresor && y < REG.ARLEQUITE && y < cav.y - cav.ry * .55 && hyp(x + .5 - cav.x, z + .5 - cav.z) < 1.5) return ids.ARLEQUITE; return 0;
    }
    if (!calme) {
      if (cv === 2 && y < REG.OR && h3(x, y, z + 31) < .13) return ids.OR;
      if (y < REG.ARLEQUITE && filon(x, y, z, 13, 411, n > 1 ? .085 : .04, 1.25)) return ids.ARLEQUITE;
      if (y < REG.OR && filon(x, y, z, 8, 177, n > 1 ? .30 : n ? .20 : .10, 1.7)) return ids.OR;
    }
    h = h3(x, y, z);
    if (n === 0) return h < .018 ? V.IRON : filon(x, y, z, 9, 903, .16, 2.2) ? V.GRAVEL : V.STONE;
    if (n === 1) return h < .014 ? V.IRON : ids.ARDOISE;
    if (n === 2) return h < .006 ? V.DIAMOND : filon(x, y, z, 9, 655, .22, 2.3) ? ids.ARDOISE : V.OBSIDIAN;
    return h < .009 ? V.DIAMOND : filon(x, y, z, 7, 322, .34, 2.1) ? V.MAGMA : V.OBSIDIAN;
  };

  // =====================================================================================
  //  2. LES MORCEAUX D'EN BAS (world.sous, world.sousPoser et world.sousMorceau sont appelés par le monde du jeu pour y < 0)
  // =====================================================================================
  function indexer() { // combien de blocs changés dans chaque morceau d'en bas
    if (indexE === W.edits && indexN === W.edits.size) return; indexE = W.edits; indexN = W.edits.size; index.clear();
    W.edits.forEach(function (v, k) { var a = k.indexOf(','); if (k.charCodeAt(a + 1) !== 45) return; var p = k.split(','); noter(+p[0], +p[1], +p[2]); });
  }
  function noter(x, y, z) { var k = cle(x >> 5, y >> 5, z >> 5), a = index.get(k); if (!a) index.set(k, a = new Set()); a.add(x + ',' + y + ',' + z); }
  function creer(cx, cy, cz) {
    var k = cle(cx, cy, cz), c = L.get(k); if (c || cy < -2 || cy > -1) return c; indexer();
    var d = new Uint8Array(32768), X = cx * 32, Y = cy * 32, Z = cz * 32, i = 0, x, y, z, arl = []; c = { k: k, cx: cx, cy: cy, cz: cz, data: d, meshes: null, sous: true, arl: arl, oc: true };
    for (y = 0; y < 32; y++) for (z = 0; z < 32; z++) for (x = 0; x < 32; x++) { var b = S.roche(X + x, Y + y, Z + z); d[i++] = b; if (b === ids.ARLEQUITE) arl.push([X + x, Y + y, Z + z]); }
    var E = index.get(k); if (E) E.forEach(function (e) { var v = W.edits.get(e); if (v == null) return; var p = e.split(','); d[((p[1] & 31) * 32 + (p[2] & 31)) * 32 + (p[0] & 31)] = v; if (v === ids.ARLEQUITE) arl.push([+p[0], +p[1], +p[2]]); });
    L.set(k, c); return c;
  }
  function oublier(c) { if (c.meshes) for (var i = 0; i < c.meshes.length; i++) { W.scene.remove(c.meshes[i]); c.meshes[i].geometry.dispose(); } c.meshes = []; W.dirty.delete(c); L.delete(c.k); c.data = VIDE; c.arl = []; }
  S.creer = creer;
  function brancher(w) {
    W = w;
    w.sous = function (x, y, z) {
      if (!ici(x)) return 0; var c = L.get(cle(x >> 5, y >> 5, z >> 5)); if (c) return c.data[((y & 31) * 32 + (z & 31)) * 32 + (x & 31)];
      if (y < REG.FOND) return V.MARBLE; indexer(); if (index.size && index.has(cle(x >> 5, y >> 5, z >> 5))) { var v = w.edits.get(x + ',' + y + ',' + z); if (v != null) return v; } return S.roche(x, y, z);
    };
    w.sousPoser = function (x, y, z, id) { // un morceau pas encore préparé n'a rien à retenir : il relira la sauvegarde
      var c = L.get(cle(x >> 5, y >> 5, z >> 5)); if (!c) return; c.data[((y & 31) * 32 + (z & 31)) * 32 + (x & 31)] = id; if (id === ids.ARLEQUITE) c.arl.push([x, y, z]);
    };
    // pendant qu'une partie se charge, on ne prépare rien : ce serait fait pour rien, loin du joueur
    w.sousMorceau = function (cx, cy, cz) { var c = L.get(cle(cx, cy, cz)); if (c || !G || !ici(cx * 32) || G.saver && G.saver.loading) return c; var p = G.player.pos; if (hyp(cx * 32 + 16 - p.x, cz * 32 + 16 - p.z) > 90) return undefined; return creer(cx, cy, cz); };
  }

  // =====================================================================================
  //  3. LE DESSOUS DE L'ÎLE DU BAS : du rocher là où il y avait du vide (au chargement, avant la partie du joueur)
  // =====================================================================================
  var R0 = 236, creuxBas = null;     // pour chaque colonne : le premier bloc d'origine, tout ce qui est dessous a été rempli
  OC.remplirDessous = function (w, v) {
    V = v; L.clear(); index.clear(); indexN = -1; brancher(w); var t0 = Date.now(), n = 0, T = 2 * R0 + 1; creuxBas = new Uint8Array(T * T);
    for (var z = -R0; z <= R0; z++) for (var x = -R0; x <= R0; x++) {
      if (OC.terrain0(x, z).t) continue; var c = w.chunk(x >> 5, 0, z >> 5), c1 = null, y = 0, b, o = (z & 31) * 32 + (x & 31); if (c && c.etr) continue;
      for (; y < 60; y++) { if (y === 32) c1 = w.chunk(x >> 5, 1, z >> 5); b = y < 32 ? (c ? c.data[y * 1024 + o] : 0) : c1 ? c1.data[(y - 32) * 1024 + o] : 0; if (b && b < 100) break; }
      if (!y || y >= 60) y = y ? 20 : 0; if (!y) continue; creuxBas[(z + R0) * T + x + R0] = y; if (!c) { c = w.chunk(x >> 5, 0, z >> 5, true); }
      for (var q = 0; q < y; q++) { var r = h3(x, q, z); b = r < .02 ? v.IRON : v.STONE; if (q < 32) c.data[q * 1024 + o] = b; else { if (!c1) c1 = w.chunk(x >> 5, 1, z >> 5, true); c1.data[(q - 32) * 1024 + o] = b; } n++; }
    }
    S.stats = { ms: Date.now() - t0, remplis: n };
  };
  // un joueur avait bâti dans le vide sous l'île : on lui rend l'air autour de ses blocs (rien n'est écrit dans sa partie)
  S.degager = function () {
    if (!creuxBas) return 0; var T = 2 * R0 + 1, n = 0, B = [], ou = function (x, y, z) { return Math.abs(x) <= R0 && Math.abs(z) <= R0 && y >= 0 && y < creuxBas[(z + R0) * T + x + R0]; };
    W.edits.forEach(function (v, k) { if (!(v > 0 && v < 100)) return; var p = k.split(','), x = +p[0], y = +p[1], z = +p[2]; if (ou(x, y, z)) B.push([x, y, z]); });
    B.forEach(function (b) { for (var y = b[1] - 3; y <= b[1] + 4; y++) for (var z = b[2] - 4; z <= b[2] + 4; z++) for (var x = b[0] - 4; x <= b[0] + 4; x++) { if (y < 1 || !ou(x, y, z) || W.edits.has(x + ',' + y + ',' + z) || !W.get(x, y, z)) continue; W.setRaw(x, y, z, 0); var c = W.chunk(x >> 5, y >> 5, z >> 5); if (c) W.dirty.add(c); n++; } });
    S.stats.sous = B.length; S.stats.degages = n; return n;
  };

  // =====================================================================================
  //  4. LE JEU : préparer autour du joueur, la lumière, l'or, l'arlequite, remonter
  // =====================================================================================
  var M, lampe, pal, hud, tic = 0, naturel = true, retour = null, couche = -1, vu = null, mat, eclat = null, nEclat = -1, proche = 99, Mx, dernier = '';
  // tout ce qui grandit se partage tout seul à deux (règle du mode Duo)
  function etat() { return { or: 0, arl: 0, pioche: 0, vu: {} }; }

  function autour() { // un seul morceau préparé à la fois : jamais d'à-coup
    var p = G.player.pos, cx = bas(p.x) >> 5, cz = bas(p.z) >> 5, cy0 = bas(p.y) >> 5, r = REG.AUTOUR, best = null, bd = 1e9, a, b, cy, c, d;
    if (p.y < 9) for (a = -r; a <= r; a++) for (b = -r; b <= r; b++) for (cy = -1; cy >= -2; cy--) { if (cy < -1 && p.y > -18) continue; d = hyp((cx + a) * 32 + 16 - p.x, (cz + b) * 32 + 16 - p.z) + Math.abs(cy - cy0) * 6; if (d < bd && d < 62 && !L.has(cle(cx + a, cy, cz + b))) { bd = d; best = [cx + a, cy, cz + b]; } }
    if (best && W.dirty.size < 3) { c = creer(best[0], best[1], best[2]); W.dirty.add(c); }
    if (tic % 50 === 0) L.forEach(function (c) { if (p.y > 30 || hyp(c.cx * 32 + 16 - p.x, c.cz * 32 + 16 - p.z) > REG.RETIRER * 32) oublier(c); });
  }

  // ---- la lumière : de plus en plus sombre, une lampe de mineur autour du héros ----
  var COUL = ['top', 'bottom', 'fog', 'sun', 'hs', 'hg'], LAMPES = [0xffe6c4, 0xa8ccff, 0xd2bcff, 0xffb084], TEINTES = [[0x2c313a, 0x8b97a8, 0x4c4640], [0x1a2536, 0x7d9cc8, 0x343c4c], [0x1c1630, 0x9484cc, 0x352c50], [0x34140c, 0xe09068, 0x5c2616]];
  function palette(p) {
    var y = G.camera.position.y, f = min(1, max(0, (1 - y) / 9)), n, t, i; if (!f || !ici(G.camera.position.x)) return p;
    if (!pal) { pal = { q: {}, c: new K.Couleur() }; for (n in p) pal.q[n] = p[n]; COUL.forEach(function (n) { pal.q[n] = new K.Couleur(); }); }
    var q = pal.q, c = G.camera.position; t = TEINTES[S.couche(bas(c.x), bas(c.y), bas(c.z))];
    COUL.forEach(function (n, i) { q[n].copy(p[n]).lerp(pal.c.set(i < 3 ? t[0] : i === 3 ? 0xffffff : i === 4 ? t[1] : t[2]), f); });
    var N = { near: 8, far: window.MCBasique ? 34 : 46, sunI: .05, hi: window.MCBasique ? 1.25 : .62, exp: 1.05, bloom: .8, stars: 0 }; for (n in N) q[n] = p[n] + (N[n] - p[n]) * f; O.palActive = true; return q;
  }

  // tout en bas, on ne voit pas plus loin que la galerie : inutile de dessiner la surface, ni de calculer ses ombres
  var LEGER = !!window.MCBasique;   // « Blocs basiques » : ni lampe, vue plus courte, moitié moins de scintillements, mais plus de clarté
  var ferme = false, loin0 = 0, pres0 = 0;
  function fermer(oui) {
    var c = G.camera, o = G.sun && G.sun.shadow.camera; if (oui !== ferme) { ferme = oui; if (oui) { loin0 = c.far; pres0 = o ? o.near : 0; c.far = LEGER ? 42 : 62; } else { c.far = loin0; if (o) { o.near = pres0; o.updateProjectionMatrix(); } } c.updateProjectionMatrix(); }
    if (oui && o) { var d = G.sun.position.distanceTo(G.sun.target.position), n = max(1, d - 9); if (Math.abs(n - o.near) > .5) { o.near = n; o.updateProjectionMatrix(); } }
  }

  // ---- l'arlequite : des losanges de couleur qui glissent, le même dessin pour tous les graphismes ----
  function materiau() {
    var U = { t: { value: 0 }, fc: { value: new K.Couleur() }, fn: { value: 1 }, ff: { value: 50 } }; U.fn.value = 8;
    return new G.skyMat.constructor({
      uniforms: U, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      vertexShader: 'varying vec3 vL,vN,vV;varying float vD;void main(){vec4 w=modelMatrix*instanceMatrix*vec4(position,1.);vL=w.xyz;vN=normal;vV=cameraPosition-w.xyz;vec4 m=viewMatrix*w;vD=-m.z;gl_Position=projectionMatrix*m;}',
      fragmentShader: 'uniform float t,fn,ff;uniform vec3 fc;varying vec3 vL,vN,vV;varying float vD;' +
        'vec3 teinte(float k){k=mod(k,5.);return k<1.?vec3(.0,.30,.32):k<2.?vec3(.72,.13,.0):k<3.?vec3(.15,.02,.46):k<4.?vec3(.22,.42,.0):vec3(.62,.01,.15);}' +
        'void main(){vec3 n=abs(vN);vec2 u=n.y>.5?vL.xz:n.x>.5?vL.zy:vL.xy;vec2 a=vec2(u.x*2.+u.y,u.x*2.-u.y)*1.5+vec2(t*.22,-t*.17);vec2 i=floor(a),f=fract(a);' +
        'float s=i.x*2.+i.y*3.+floor(t*.5+fract(i.x*.37+i.y*.61));float g=smoothstep(.62,1.,fract(t*.5+fract(i.x*.37+i.y*.61)));vec3 c=mix(teinte(s),teinte(s+1.),g);' +
        'float b=min(min(f.x,1.-f.x),min(f.y,1.-f.y));float l=smoothstep(.10,.045,b);c*=.55+.75*smoothstep(.0,.5,b);c=mix(c,vec3(.85,.50,.10),l);' +
        'float e=pow(max(0.,1.-abs(dot(normalize(vV),vN))),3.);c+=e*.16;c*=(n.y>.5?1.:.84)*1.15;c=mix(c,fc,smoothstep(fn,ff,vD));gl_FragColor=vec4(c,1.);}'
    });
  }
  function briller(p) {
    var l = [], i, q; proche = 99;
    L.forEach(function (c) { for (i = 0; i < c.arl.length; i++) { q = c.arl[i]; var d = hyp(q[0] + .5 - p.x, q[1] - p.y, q[2] + .5 - p.z); if (d > (LEGER ? 30 : 46) || W.get(q[0], q[1], q[2]) !== ids.ARLEQUITE) continue; l.push([d, q]); if (d < proche && !W.edits.has(q[0] + ',' + q[1] + ',' + q[2])) proche = d; } });
    if (!l.length && !eclat) return;
    if (!eclat) { Mx = new K.Mat4(); mat = materiau(); eclat = new K.Instances(new K.Box(1.004, 1.004, 1.004), mat, 64); eclat.frustumCulled = false; eclat.castShadow = eclat.receiveShadow = false; eclat.name = 'arlequite'; G.scene.add(eclat); }
    l.sort(function (a, b) { return a[0] - b[0]; }); nEclat = min(LEGER ? 28 : 64, l.length); for (i = 0; i < nEclat; i++) { q = l[i][1]; eclat.setMatrixAt(i, Mx.makeTranslation(q[0] + .5, q[1] + .5, q[2] + .5)); } eclat.count = nEclat; eclat.instanceMatrix.needsUpdate = true;
  }

  // ---- ce que l'on trouve ----
  function trouve(type, x, y, z) {
    var s = M.s, A = window.MCArgent, n, ou = new K.V3(x + .5, y + .5, z + .5);
    if (type === ids.OR) {
      s.or++; if (A) A.gagner(REG.PIECES_OR, 'mine'); O.son('pickup'); G.effects.burst(ou, [0xffd34d, 0xfff2b0], 12, 4, .7, .12);
      if (!s.vu.or) { s.vu.or = 1; O.popup({ title: 'TU AS TROUVÉ DE L\'OR !', text: '🪙 Chaque bloc d\'or te donne ' + REG.PIECES_OR + ' pièces pour la boutique', sub: 'Plus tu creuses profond, plus il y en a', color: '#ffd34d', legendary: true }); O.sauver(); }
    } else {
      s.arl++; n = s.arl; if (A) A.gagner(REG.PIECES_ARL, 'mine'); O.son('victory'); G.effects.burst(ou, [0x16c8c0, 0xff7a1f, 0x8a3cf0, 0xa8e61d, 0xff3f78], 34, 6, 1, .16);
      if (n >= REG.POUR_PIOCHE && !s.pioche) { s.pioche = 1; O.medaille('arlequite', 'Mineur Arlequin', '💠', 'Trouver ' + REG.POUR_PIOCHE + ' blocs d\'arlequite'); O.popup({ title: 'TA PIOCHE DEVIENT ARLEQUINE !', text: '⛏️ Elle creuse maintenant deux fois plus vite, partout', sub: 'Merci à tes ' + REG.POUR_PIOCHE + ' blocs d\'arlequite', color: '#ff7ad0', legendary: true }); }
      else if (!s.vu.arl) { s.vu.arl = 1; O.popup({ title: 'DE L\'ARLEQUITE !', text: '💠 Le minerai le plus rare du monde : ses couleurs bougent toutes seules', sub: '+' + REG.PIECES_ARL + ' pièces · trouves-en ' + REG.POUR_PIOCHE + ' pour améliorer ta pioche', color: '#ff7ad0', legendary: true }); }
      else if (!s.pioche) O.toast('💠 Arlequite ' + n + ' / ' + REG.POUR_PIOCHE + ' pour améliorer ta pioche', '#ff7ad0', true);
      O.sauver();
    }
    dernier = '';
  }
  S.remonter = function () {
    var q = retour || G.meta.spawn; if (G.player.vehicle) return; 
    O.fondu(function () { // le trou par où l'on est descendu est peut-être juste là : on cherche un sol solide à côté
      var X = bas(q.x), Y = bas(q.y), Z = bas(q.z), r, i, n, x, y, z; for (r = 0; r < 14; r++) for (i = 0, n = max(1, r * 7); i < n; i++) {
        x = X + Math.round(Math.cos(i / n * 6.283) * r); z = Z + Math.round(Math.sin(i / n * 6.283) * r); y = W.topAt(x, z, Y + 3, max(1, Y - 5)) + 1;
        if (y > 0 && !W.solid(x, y, z) && !W.solid(x, y + 1, z) && !OC.eau(x + .5, y + .5, z + .5)) return O.tp(x + .5, y + .1, z + .5);
      }
      q = G.meta.spawn; O.tp(q.x, q.y + .3, q.z);
    });
  };
  function affichage() {
    var css = document.createElement('style'); css.textContent = '#mc-sous{position:fixed;left:50%;top:50px;transform:translateX(-50%);z-index:8;display:none;text-align:center;padding:5px 7px 5px 14px;border-radius:14px;background:rgba(16,14,30,.86);border:3px solid #c9d2dc;color:#fff;font:800 14px/1.25 var(--text,system-ui);white-space:nowrap;pointer-events:none}#mc-sous div{display:flex;gap:11px;align-items:center;justify-content:center}#mc-sous b{font:400 21px/1.1 var(--title,system-ui)}#mc-sous i{display:block;font-style:normal;color:#ff9ad8;padding-top:3px}#mc-sous i:empty{display:none}#mc-sous button{pointer-events:auto;cursor:pointer;touch-action:manipulation;min-height:32px;padding:0 12px;border:0;border-radius:10px;background:#ffd34d;color:#2a1c00;font:800 14px var(--text,system-ui)}html.touch #mc-sous{top:calc(var(--st,0px) + 44px);font-size:12px;padding:3px 4px 3px 9px;border-width:2px}html.touch #mc-sous div{gap:7px}html.touch #mc-sous b{font-size:16px}html.touch #mc-sous button{min-height:40px;font-size:13px}';
    document.head.appendChild(css); var e = document.createElement('div'); e.id = 'mc-sous'; e.innerHTML = '<div><b></b><span></span><em style="font-style:normal"></em><button></button></div><i></i>'; document.body.appendChild(e);
    var d = e.children[0].children, b = d[3]; hud = { e: e, m: d[0], c: d[1], n: d[2], a: e.children[1] }; b.textContent = G.touch || document.documentElement.classList.contains('touch') ? '⬆ Remonter' : '⬆ Remonter : X';
    b.addEventListener('click', function (ev) { ev.stopPropagation(); b.blur(); S.remonter(); });
  }
  function ecrire(p, bas0) {
    var s = M.s, c = COUCHES[S.couche(bas(p.x), bas(p.y), bas(p.z))], chaud = proche < 4 ? 'L\'arlequite est tout près !' : proche < 8 ? 'Ça scintille : tu chauffes !' : proche < 14 ? 'Ça scintille quelque part...' : '', t = bas0 + '|' + c[0] + '|' + s.or + '|' + s.arl + '|' + chaud; if (t === dernier) return; dernier = t;
    hud.m.textContent = '⛏ ' + bas0 + ' m'; hud.c.textContent = c[0]; hud.c.style.color = c[1]; hud.e.style.borderColor = c[1]; hud.n.textContent = '🪙 ' + s.or + ' or · 💠 ' + s.arl; hud.a.textContent = chaud && '💠 ' + chaud;
  }

  M = S.module = OC.module({
    id: 'sous-sol', etat: etat,
    init: function (o) {
      O = o; G = o.game; I = o.I; K = o.K; var pl = G.player, tp = G.targetPalette.bind(G), ob = pl.onBlockBroken, bb = W.breakBlock;
      G.targetPalette = function () { var p = tp(); try { return palette(p); } catch (e) { return p; } };
      W.breakBlock = function (x, y, z) { naturel = !W.edits.has(x + ',' + y + ',' + z); return bb.call(W, x, y, z); };
      pl.onBlockBroken = function (type, x, y, z) { ob.apply(pl, arguments); if ((type === ids.OR || type === ids.ARLEQUITE) && naturel) try { trouve(type, x, y, z); } catch (e) { console.error('sous-sol', e); } };
      var up = pl.update; pl.update = function (dt, i) { var b = pl.breaking, a = b.p; up.call(pl, dt, i); if (M.s.pioche && b.p > a && b.p < 1) b.p = min(.999, b.p + (b.p - a)); };   // la pioche arlequine
      lampe = new G.bossLight.constructor(0xffe2b8, 0, 17, 1.1); if (!LEGER) G.scene.add(lampe); affichage(); S.degager();
      // parti dans un autre monde depuis le fond (ce module n'y tourne plus) : on range l'affichage, la vue et la lampe
      setInterval(function () { if ((!vu && !ferme && !lampe.intensity) || ici(pl.pos.x)) return; vu = false; couche = -1; hud.e.style.display = 'none'; fermer(false); lampe.intensity = 0; if (eclat) eclat.count = 0; }, 300);
    },
    update: function (dt) {
      var p = G.player.pos, prof = bas(22 - p.y), dessous = p.y < -1 && ici(p.x), sombre = p.y < 4 && ici(p.x), cible; tic++;
      if (ici(p.x)) autour();
      if (!dessous && G.player.onGround && p.y >= 19 && p.y < 60 && !G.player.vehicle && tic % 30 === 0 && !O.dansEau) { retour = retour || {}; retour.x = p.x; retour.y = p.y; retour.z = p.z; }
      cible = sombre ? 9 * min(1, (4 - p.y) / 8) : 0; lampe.intensity += (cible - lampe.intensity) * min(1, dt * 4); if (lampe.intensity < .02) lampe.intensity = 0; if (lampe.intensity) lampe.position.set(p.x, p.y + 2.1, p.z);
      if (G.camera.position.y < -2 && dessous) { if (O.eau) O.eau.visible = false; if (O.fauxFond) O.fauxFond.visible = false; }
      fermer(dessous && G.camera.position.y < -5);
      if (tic % 20 === 0) { if (sombre) briller(p); else { proche = 99; if (eclat) eclat.count = 0; } }
      if (eclat) { eclat.visible = eclat.count > 0; if (eclat.visible) { var U = mat.uniforms, f = G.scene.fog; U.t.value = (U.t.value + dt) % 600; if (f) { U.fc.value.copy(f.color); U.fn.value = f.near; U.ff.value = f.far; } } }
      var montre = dessous && I.mode === 'playing'; if (montre !== vu) { vu = montre; hud.e.style.display = montre ? 'block' : 'none'; }
      if (!montre) { couche = -1; return; }
      ecrire(p, prof); if (G.input.hit('KeyX')) S.remonter();
      var n = S.couche(bas(p.x), bas(p.y), bas(p.z)), s = M.s; if (n === couche) return; couche = n; lampe.color.set(LAMPES[n]);
      if (!s.vu.bas) { s.vu.bas = 1; O.popup({ title: 'LES PROFONDEURS', text: '⛏️ Creuse : il y a plusieurs couches de roche, de l\'or et un minerai très rare', sub: 'Pour revenir en haut : touche X ou le bouton jaune', color: '#c9d2dc' }); }
      else if (n && !s.vu['c' + n]) { s.vu['c' + n] = 1; O.toast(['', '🪨 Nouvelle couche : l\'ardoise. L\'or devient plus facile à trouver', '🌑 Nouvelle couche : la roche noire. Ici se cache l\'arlequite', '🔥 Dernière couche : la braise, tout au fond du monde'][n], COUCHES[n][1], true); }
    }
  });
})();
