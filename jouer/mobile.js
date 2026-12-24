/* MEGA CHOOPS - image plus légère, sur téléphone, tablette et ordinateur.
   Le jeu trie ce qu'il dessine et baisse tout seul la qualité d'image quand l'appareil rame.
   Sur ordinateur, le niveau 0 donne la même image qu'avant, avec beaucoup moins d'objets à dessiner.
   Branché dans index.html par outils/brancher-mobile.py.
   Ne touche jamais à la sauvegarde : une clé à lui, la qualité d'image choisie
   (« mc-mobile-q » au doigt, « mc-ordi-q » sur ordinateur). */
(function () {
  'use strict';
  var tactile = false, CLE = 'mc-mobile-q';
  // mp : millions de pixels calculés, aa : lissage des bords, ombre : ombres refaites une image sur N,
  // loin : distance de vue du décor, petit : taille minimale d'un objet lointain pour être dessiné
  var NIVEAUX = [
    { mp: 1.30, aa: 4, halo: true, ombre: 2, loin: 240, petit: 0.016 },
    { mp: 1.00, aa: 4, halo: true, ombre: 2, loin: 210, petit: 0.022 },
    { mp: 0.70, aa: 2, halo: true, ombre: 3, loin: 180, petit: 0.030 },
    { mp: 0.45, aa: 2, halo: false, ombre: 4, loin: 150, petit: 0.038 }
  ];
  // ordinateur : on part de la plus belle image, les vieux portables descendent
  var ORDI = [
    { mp: 99, aa: 4, halo: true, ombre: 1, loin: 400, petit: 0.0025 },
    { mp: 2.60, aa: 4, halo: true, ombre: 1, loin: 400, petit: 0.004 },
    { mp: 1.50, aa: 4, halo: true, ombre: 2, loin: 300, petit: 0.008 },
    { mp: 1.00, aa: 2, halo: true, ombre: 3, loin: 230, petit: 0.014 },
    { mp: 0.70, aa: 2, halo: false, ombre: 4, loin: 180, petit: 0.022 }
  ];
  var LAMPES = 4;       // lampes calculées en même temps, toujours le même nombre
  var PRES = 45;        // en dessous de cette distance (m), tout objet est dessiné
  var DETAIL = 0.0055;  // une pièce plus petite que ça à l'écran (environ 1 pixel) n'est pas dessinée
  var OMBRES = 34;      // au-delà (m), un objet ne projette plus d'ombre

  function lire() { try { return localStorage.getItem(CLE); } catch (e) { return null; } }
  function ecrire(v) { try { localStorage.setItem(CLE, v); } catch (e) {} }

  function css() {
    var s = document.createElement('style');
    s.textContent =
      // flouter l'image 3D derrière chaque bouton coûte très cher sur iPhone
      'html.touch .tc-btn,html.touch .sx{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' +
      'html.touch .tc-btn{background:#14102c80}' +
      // titre des écrans : ne plus être coupé en haut
      'html.touch #chars .title{font-size:44px!important;margin:10px 0 12px}';
    document.head.appendChild(s);
  }

  window.MCMobile = function (g) {
    if (g.low) return;
    tactile = document.documentElement.classList.contains('touch');
    if (tactile) css();
    else { NIVEAUX = ORDI; CLE = 'mc-ordi-q'; LAMPES = 6; DETAIL = 0.0022; OMBRES = 60; }
    var DERNIER = NIVEAUX.length - 1;
    var R = g.renderer, C = g.composer, S = g.scene, W = g.world, cam = g.camera;
    var v = lire(), choix = v === 'belle' || v === 'fluide' ? v : 'auto';
    var auto = /^[0-9]$/.test(v || '') ? Math.min(+v, DERNIER) : tactile ? 1 : 0;
    var n = 0, image = 0;

    /* ---------- qualité d'image ---------- */
    function taille() {
      var N = NIVEAUX[n], r = Math.sqrt(N.mp * 1e6 / Math.max(1, innerWidth * innerHeight));
      r = Math.max(0.8, Math.min(r, 2, window.devicePixelRatio || 1));
      r = Math.floor(innerWidth * r) / innerWidth;
      if (Math.abs(R.getPixelRatio() - r) > 0.01) { R.setPixelRatio(r); C.setPixelRatio(r); }
      C.setSize(innerWidth, innerHeight);
    }
    function regler(i) {
      n = Math.max(0, Math.min(DERNIER, i));
      var N = NIVEAUX[n];
      // une seule des deux images de travail reçoit la 3D : l'autre n'a pas besoin de lissage
      if (C.renderTarget2.samples !== N.aa) { C.renderTarget2.samples = N.aa; C.renderTarget2.dispose(); }
      if (C.renderTarget1.samples !== 0) { C.renderTarget1.samples = 0; C.renderTarget1.dispose(); }
      g.bloom.enabled = N.halo;
      taille();
    }
    addEventListener('resize', taille);

    /* Ajustement automatique : baisse vite si ça rame, remonte une seule fois si tout va bien. */
    var a = { t: 0, n: 0, avant: 0, essais: 0, bon: 0, fige: false, repos: 0, monte: false };
    function moyenne0() { a.t = 0; a.n = 0; }
    g.adaptRes = function (dt) {
      if (choix !== 'auto' || document.hidden) return;
      if (a.fige) { a.repos += dt; if (a.repos > 90) { a.fige = false; a.avant = 0; a.essais = 0; moyenne0(); } return; }
      a.t += dt; a.n++;
      if (a.t < 2.5) return;
      var m = a.t / a.n; moyenne0();
      if (a.saute) { a.saute = false; return; }        // première mesure après un changement : ignorée
      if (a.avant && m > a.avant * 0.92) {
        // baisser n'a rien apporté (mode économie d'énergie bloqué à 30 images/s) : on rend la belle image
        if (++a.essais >= 2) { a.fige = true; a.repos = 0; regler(a.depart); auto = n; ecrire(String(n)); return; }
      } else if (a.avant) a.essais = 0;
      if (m > 1 / 45) {
        a.bon = 0;
        if (n < DERNIER) {
          if (!a.avant) a.depart = n;
          a.avant = m; a.saute = true; regler(n + 1); auto = n; ecrire(String(n));
        } else { a.fige = true; a.repos = 0; }
      } else {
        a.avant = 0; a.essais = 0;
        if (m < 1 / 56 && !a.monte && n > 0) {
          if (++a.bon >= 16) { a.monte = true; a.saute = true; a.bon = 0; regler(n - 1); auto = n; ecrire(String(n)); }
        } else a.bon = 0;
      }
    };
    function appliquer() {
      a = { t: 0, n: 0, avant: 0, essais: 0, bon: 0, fige: false, repos: 0, monte: false };
      regler(choix === 'belle' ? 0 : choix === 'fluide' ? DERNIER : auto);
    }

    /* ---------- monde plus léger en mémoire ---------- */
    function alleger(m) {
      var G = m.geometry, A = G.attributes, no = A.normal;
      if (!no || no.itemSize !== 3 || !no.array) return;
      var BA = Object.getPrototypeOf(A.position.constructor), k = no.count, i;
      var q = new Int8Array(k * 4);
      for (i = 0; i < k; i++) { q[i * 4] = no.array[i * 3] * 127; q[i * 4 + 1] = no.array[i * 3 + 1] * 127; q[i * 4 + 2] = no.array[i * 3 + 2] * 127; }
      G.setAttribute('normal', new BA(q, 4, true));
      // l'ombre des coins aussi : un octet au lieu de quatre (environ 100 Mo de moins avec la mer et la ville)
      var co = A.color, ca = co && co.itemSize === 3 && co.array, un = !!ca;
      for (i = 0; un && i < ca.length; i += 3) if (ca[i] > 1) un = false;
      if (un) {
        var qc = new Uint8Array(k * 4);
        for (i = 0; i < k; i++) { qc[i * 4] = ca[i * 3] * 255 + 0.5; qc[i * 4 + 1] = ca[i * 3 + 1] * 255 + 0.5; qc[i * 4 + 2] = ca[i * 3 + 2] * 255 + 0.5; qc[i * 4 + 3] = 255; }
        G.setAttribute('color', new BA(qc, 4, true));
      }
      // une fois envoyée à la carte graphique, la copie en mémoire ne sert plus
      var libere = function () { this.array = null; };
      for (var nom in A) A[nom].onUpload(libere);
      G.index.onUpload(libere);
    }
    var mesh0 = W.mesh;
    W.mesh = function (c) {
      mesh0.call(W, c);
      if (c.meshes) for (var i = 0; i < c.meshes.length; i++) { if (tactile) alleger(c.meshes[i]); decor.add(c.meshes[i]); }
    };
    // blocs cassés, explosions : on reconstruit le décor par petits bouts au lieu de bloquer l'image
    var flush0 = W.flush;
    W.flush = function (k) {
      if (k !== undefined) return flush0.call(W, k);
      if (!W.dirty.size) return;
      var t = performance.now();
      do flush0.call(W, 1); while (W.dirty.size && performance.now() - t < 4);
    };
    // le lissage des bords laissait des lignes de couleur entre les blocs : on lit la texture au centre de la surface
    if (tactile) g.mats.opaque.onBeforeCompile = function (sh) {
      var v = 'centroid varying vec2 vMapUv;\ncentroid varying vec2 vEmissiveMapUv;\n';
      sh.vertexShader = sh.vertexShader.replace('#include <uv_pars_vertex>', v + 'uniform mat3 mapTransform;\nuniform mat3 emissiveMapTransform;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <uv_pars_fragment>', v);
    };
    if (tactile) g.mats.opaque.needsUpdate = true;
    var decor = new WeakSet();
    W.chunks.forEach(function (c) { (c.meshes || []).forEach(function (m) { if (tactile) alleger(m); decor.add(m); }); });
    // l'iPhone peut vider la carte graphique quand on change d'appli : on reconstruit tout au retour
    R.domElement.addEventListener('webglcontextrestored', function () {
      W.chunks.forEach(function (c) { if (c.meshes && c.meshes.length) W.mesh(c); });
      regler(n);
    });

    /* ---------- lampes : nombre fixe ----------
       Chaque lampe est calculée pour chaque pixel, et quand leur nombre change la carte graphique
       refabrique tous ses programmes (gros blocage à l'arrivée d'un boss ou dans un nouveau monde). */
    var oceanVu, lampes = [], Lampe = g.bossLight.constructor, secours = [], connus = new WeakSet();
    for (var i = 0; i < LAMPES; i++) { var l = new Lampe(0xffffff, 0, 1); l.userData.secours = true; l.visible = false; S.add(l); secours.push(l); }
    function chercher(o) { o.traverse(function (x) { if (x.isPointLight && !x.userData.secours && lampes.indexOf(x) < 0) lampes.push(x); }); }
    function allumee(o) { for (; o; o = o.parent) { if (!o.visible) return false; if (o === S) return true; } return false; }

    /* ---------- objets lointains ---------- */
    var infos = new WeakMap(), P = cam.position.clone(), Q = cam.position.clone();
    function mesurer(o) {
      var r = 0, fixe = false, pieces = [];
      o.updateWorldMatrix(true, true);
      P.setFromMatrixPosition(o.matrixWorld);
      o.traverse(function (x) {
        if (fixe || x === o && x.isGroup) return;
        if (x.isInstancedMesh || x.isPoints || x.isLight && !x.isPointLight || x.frustumCulled === false) { fixe = true; return; }
        if (!x.geometry) return;
        if (!x.geometry.boundingSphere) x.geometry.computeBoundingSphere();
        var b = x.geometry.boundingSphere;
        Q.copy(b.center).applyMatrix4(x.matrixWorld);
        var br = b.radius * x.matrixWorld.getMaxScaleOnAxis();
        r = Math.max(r, Q.distanceTo(P) + br);
        if (x.isMesh && br > 0) pieces.push({ m: x, r: br });
      });
      return { r: fixe || !(r > 0) ? Infinity : r, pieces: fixe ? [] : pieces, tri: 0, quand: image + 90 + (Math.random() * 90 | 0) };
    }
    // les toutes petites pièces d'un objet éloigné (yeux, boutons...) : invisibles à cette distance, donc sautées
    function detailler(f, d) {
      f.tri = image + 8 + (Math.random() * 6 | 0);
      var lim = d < 12 ? 0 : d * DETAIL;
      for (var j = 0; j < f.pieces.length; j++) f.pieces[j].m.layers.mask = f.pieces[j].r < lim ? 0 : 1;
    }
    function boite(o) { // simple groupe posé à l'origine du monde : on trie ce qu'il contient, pas lui
      var p = o.position, q = o.quaternion, e = o.scale;
      return o.isGroup && p.x === 0 && p.y === 0 && p.z === 0 && q.w === 1 && e.x === 1 && e.y === 1 && e.z === 1;
    }
    var echanges = [];    // { o, tout, garde, ombres } : listes d'enfants allégées, le temps d'une image
    function trier(parent, loin, petit, oeil, zoom) {
      var tout = parent.children, garde = [], ombres = [];
      echanges.push({ o: parent, tout: tout, garde: garde, ombres: ombres });
      for (var i = 0; i < tout.length; i++) {
        var o = tout[i];
        if (decor.has(o)) {
          var b = o.geometry.boundingSphere;
          if (b.center.distanceTo(oeil) - b.radius < loin) garde.push(o);
          ombres.push(o);
          continue;
        }
        if (parent === S && !connus.has(o)) { connus.add(o); chercher(o); }
        if (!o.visible) continue;
        if (o.isLight || o === cam || o.isPoints || o.isInstancedMesh || o.frustumCulled === false) { garde.push(o); ombres.push(o); continue; }
        if (boite(o)) { garde.push(o); ombres.push(o); trier(o, loin, petit, oeil, zoom); continue; }
        var dv = oeil.distanceTo(o.position), d = dv * zoom, f = infos.get(o);
        if (!f || f.quand < image) infos.set(o, f = mesurer(o));
        if (d - f.r >= PRES && f.r / d <= petit) continue;
        garde.push(o);
        if (dv - f.r < OMBRES) ombres.push(o);
        if (f.tri <= image && f.pieces.length) detailler(f, Math.max(0, dv - f.r) * zoom);
      }
    }
    function poser(quoi) { for (var i = 0; i < echanges.length; i++) echanges[i].o.children = echanges[i][quoi]; }
    var ombre0 = R.shadowMap.render;
    R.shadowMap.render = function (l, sc, c) {
      if (sc !== S || !echanges.length) return ombre0.call(R.shadowMap, l, sc, c);
      poser('ombres');
      try { ombre0.call(R.shadowMap, l, sc, c); } finally { poser('garde'); }
    };

    var rendre = C.render.bind(C);
    C.render = function (dt) {
      image++;
      var N = NIVEAUX[n], garde, i, o;
      // au-delà du brouillard on ne voit que des silhouettes : gardées quand l'image est au plus beau
      var loin = S.fog && N.loin < 390 ? Math.min(S.fog.far, N.loin) : N.loin;
      if (S.fog && S.fog.far > N.loin) { S.fog.near = Math.min(S.fog.near, N.loin * 0.35); S.fog.far = N.loin; }
      var oeil = cam.position, zoom = Math.tan(cam.fov * Math.PI / 360) / 0.7265;
      if (image % 60 === 1 || (g.ocean && g.ocean.built !== oceanVu)) { oceanVu = g.ocean && g.ocean.built; lampes = []; chercher(S); }   // la mer et la ville ajoutent leurs lampes au début de la partie
      echanges = [];
      trier(S, loin, N.petit, oeil, zoom);
      garde = echanges[0].garde;
      // les lampes les plus utiles, complétées par des lampes éteintes
      var actives = [], coupees = [];
      for (i = 0; i < lampes.length; i++) {
        o = lampes[i];
        if (!allumee(o)) continue;
        if (o.intensity > 0.01) {
          P.setFromMatrixPosition(o.matrixWorld);
          actives.push({ o: o, d: P.distanceTo(oeil) - (o.distance || 50) });
        } else { o.visible = false; coupees.push(o); }
      }
      actives.sort(function (x, y) { return x.d - y.d; });
      for (i = LAMPES; i < actives.length; i++) { actives[i].o.visible = false; coupees.push(actives[i].o); }
      var nb = Math.min(LAMPES, actives.length);
      for (i = 0; i < nb; i++) { // une lampe gardée doit être dans la liste dessinée, même si son objet est loin
        for (o = actives[i].o; o.parent; o = o.parent) for (var j = 0; j < echanges.length; j++)
          if (echanges[j].o === o.parent && echanges[j].garde.indexOf(o) < 0) echanges[j].garde.push(o);
      }
      for (i = 0; i < LAMPES; i++) secours[i].visible = i >= nb;
      for (i = 0; i < LAMPES; i++) if (garde.indexOf(secours[i]) < 0 && secours[i].visible) garde.push(secours[i]);

      R.shadowMap.autoUpdate = false;
      if (N.ombre === 1 || image % N.ombre === 1 || image < 3) R.shadowMap.needsUpdate = true;
      C.readBuffer = C.renderTarget2; C.writeBuffer = C.renderTarget1;
      poser('garde');
      try { rendre(dt); } finally {
        poser('tout'); echanges = [];
        for (i = 0; i < coupees.length; i++) coupees[i].visible = true;
        for (i = 0; i < LAMPES; i++) secours[i].visible = false;
      }
    };

    /* ---------- programmes graphiques préparés pendant le menu ---------- */
    var preparer = function () {
      try {
        var avant = R.getRenderTarget();
        R.setRenderTarget(C.renderTarget2);
        var masques = [];
        S.traverse(function (x) { if (x.isPointLight && x.visible && !x.userData.secours) { x.visible = false; masques.push(x); } });
        secours.forEach(function (x) { x.visible = true; });
        R.compile(S, cam);
        secours.forEach(function (x) { x.visible = false; });
        masques.forEach(function (x) { x.visible = true; });
        R.setRenderTarget(avant);
      } catch (e) { console.warn('mobile : préparation', e); }
    };
    setTimeout(preparer, 600);

    /* ---------- repère de mission : jamais sous les boutons de droite ---------- */
    var hud0 = g.hud.update;
    if (tactile) g.hud.update = function (dt) {
      hud0.call(g.hud, dt);
      var m = g.hud.marker, t = m && /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(m.style.transform);
      if (t && +t[1] > innerWidth - 270 && +t[2] > innerHeight - 220) m.style.transform = 'translate(' + t[1] + 'px, ' + Math.max(120, innerHeight - 220) + 'px)';
    };

    /* ---------- réglage dans Pause ---------- */
    var carte = document.querySelector('#pause .card');
    if (carte) {
      var ic = tactile ? '📱' : '🖥️', bt = document.createElement('button'), noms = { auto: ic + ' Image : automatique', belle: ic + ' Image : la plus belle', fluide: ic + ' Image : la plus fluide' };
      bt.className = 'btn alt'; bt.textContent = noms[choix];
      bt.addEventListener('click', function () {
        choix = choix === 'auto' ? 'fluide' : choix === 'fluide' ? 'belle' : 'auto';
        ecrire(choix === 'auto' ? String(auto) : choix);
        bt.textContent = noms[choix]; appliquer();
      });
      carte.appendChild(bt);
    }

    appliquer();
    g.mobile = { regler: regler, preparer: preparer, get niveau() { return n; }, get etat() { return a; } };
  };
})();
