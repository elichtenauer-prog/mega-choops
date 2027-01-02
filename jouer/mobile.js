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
    { mp: 1.20, aa: 4, halo: true, ombre: 2, loin: 200, petit: 0.020 },
    { mp: 0.90, aa: 4, halo: true, ombre: 3, loin: 165, petit: 0.026 },
    { mp: 0.65, aa: 2, halo: true, ombre: 3, loin: 135, petit: 0.034 },
    { mp: 0.45, aa: 2, halo: false, ombre: 4, loin: 110, petit: 0.042 }
  ];
  // ordinateur : on part de la plus belle image, les vieux portables descendent
  var ORDI = [
    { mp: 3.20, aa: 4, halo: true, ombre: 2, loin: 400, petit: 0.0025 },
    { mp: 2.20, aa: 4, halo: true, ombre: 2, loin: 400, petit: 0.004 },
    { mp: 1.50, aa: 4, halo: true, ombre: 2, loin: 300, petit: 0.008 },
    { mp: 1.00, aa: 2, halo: true, ombre: 3, loin: 230, petit: 0.014 },
    { mp: 0.70, aa: 2, halo: false, ombre: 4, loin: 180, petit: 0.022 }
  ];
  // blocs basiques : vieux ordinateurs
  var BASIQUE = [
    { mp: 1.30, aa: 0, halo: false, ombre: 9, loin: 150, petit: 0.020 },
    { mp: 0.90, aa: 0, halo: false, ombre: 9, loin: 115, petit: 0.028 },
    { mp: 0.60, aa: 0, halo: false, ombre: 9, loin: 85, petit: 0.036 },
    { mp: 0.38, aa: 0, halo: false, ombre: 9, loin: 62, petit: 0.046 }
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
      'html.touch #chars .title{font-size:44px!important;margin:10px 0 12px}' +
      // l'image du jeu remplit toujours l'écran, même si le téléphone annonce sa taille en retard
      'html.touch #app>canvas{position:fixed;left:0;top:0;width:100%!important;height:100%!important}' +
      'html.touch #mc-regles-fin,html.touch #mc-regles-btn{display:none}' +
      // téléphone à l'horizontale : le menu tient en entier, titre à gauche, boutons à droite
      '@media(orientation:landscape) and (max-height:600px){' +
      'html.touch #menu,html.touch #chars,html.touch #pause{overflow:hidden}' +
      'html.touch #menu .card{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 34px;align-items:center;width:calc((100vw - var(--sl) - var(--sr) - 28px) / .7);max-width:1180px;padding:0 6px}' +
      'html.touch #menu .title{grid-column:1;grid-row:1;align-self:end;font-size:104px}' +
      'html.touch #menu .credits.top{grid-column:1;grid-row:2;margin:22px 0 0}' +
      'html.touch #menu .story{grid-column:1;grid-row:3;align-self:start;margin:14px auto 0;font-size:17px}' +
      'html.touch #menu .menu-btns{grid-column:2;grid-row:1/4;display:grid;grid-template-columns:1fr 1fr;gap:16px 12px;align-items:stretch}' +
      'html.touch #menu .menu-btns>*{grid-column:1/-1;margin:0!important;width:100%;min-width:0}' +
      'html.touch #menu .menu-btns>[data-duo],html.touch #menu .menu-btns>#mc-regles-btn{grid-column:auto;font-size:20px;padding:12px 8px;min-height:60px;display:block}' +
      'html.touch #menu .menu-btns>[data-load]:not(.hidden){order:-1}' +   // une partie existe : la continuer d'abord
      'html.touch #menu .sx-row{flex-wrap:nowrap}html.touch #menu .sx-row .sx-btn{flex:1;min-width:0;padding:8px 6px!important}' +
      'html.touch #menu .controls,html.touch #menu .tip-line{display:none!important}' +
      // l'invitation « sur l'écran d'accueil » passe sous le titre, plus jamais sur les boutons
      'html.touch #menu .tc-a2hs{right:auto;left:calc(var(--sl) + 12px);bottom:calc(var(--sb) + 8px);width:calc((100vw - var(--sl) - var(--sr)) / 2 - 34px);padding:7px 40px 8px 12px;font-size:12px}' +
      'html.touch #menu:has(.tc-a2hs) .story{display:none}html.touch #menu:has(.tc-a2hs) .title{font-size:88px}html.touch #menu:has(.tc-a2hs) .credits.top{margin-bottom:112px}' +
      // « Comment jouer » : les 8 explications sur une seule page
      'html.touch #menu.mc-regles .card{display:block}html.touch #menu.mc-regles .title,html.touch #menu.mc-regles .credits,html.touch #menu.mc-regles .story,html.touch #menu.mc-regles .menu-btns,html.touch #menu.mc-regles .tc-a2hs{display:none}' +
      'html.touch #menu.mc-regles .controls.touch-only{display:grid!important;grid-template-columns:repeat(4,1fr);max-width:none;margin:0 0 14px}html.touch #menu.mc-regles #mc-regles-fin{display:inline-block}' +
      // la pause : tous les boutons d'un coup, sur trois colonnes
      'html.touch #pause .card{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px 12px;align-items:stretch;width:calc((100vw - var(--sl) - var(--sr) - 28px) / .7);max-width:1180px}' +
      'html.touch #pause .card>*{margin:0;min-width:0}html.touch #pause .card>.title,html.touch #pause .card>[data-resume],html.touch #pause .card>.sx-row,html.touch #pause .card>p{grid-column:1/-1}' +
      'html.touch #pause .card>.title{font-size:46px!important}html.touch #pause .card>.btn:not([data-resume]){font-size:19px;padding:10px 8px;min-height:58px}html.touch #pause .card>[data-resume]{justify-self:center;min-width:46%}html.touch #pause .sx-row{margin:0!important}html.touch #pause .tc-sens{max-width:none;font-size:17px;align-self:center}' +
      'html.touch #help .controls{grid-template-columns:repeat(4,1fr);max-width:none}' +
      '}';
    document.head.appendChild(s);
  }

  /* ---------- écran du téléphone ----------
     L'iPhone prévient parfois de la rotation avant d'avoir sa nouvelle taille, ou pas du tout (barre d'adresse,
     lancement depuis l'écran d'accueil) : le jeu gardait l'ancienne taille jusqu'à la rotation suivante. On vérifie donc. */
  function surveillerEcran(g) {
    var c = g.renderer.domElement, vue = window.visualViewport, w = innerWidth, h = innerHeight, meta = document.querySelector('meta[name=viewport]'), texte = meta && meta.content;
    function voir() {
      if (document.hidden) return;
      var el = document.activeElement, ecrit = el && /INPUT|TEXTAREA/.test(el.tagName);
      if (!ecrit) {
        if (scrollX || scrollY) scrollTo(0, 0);
        // page restée agrandie après la rotation : on la remet à sa taille
        if (vue && vue.scale > 1.01 && meta) { meta.content = texte + ', minimum-scale=1'; setTimeout(function () { meta.content = texte; }, 60); }
      }
      var faux = Math.abs(g.camera.aspect - innerWidth / innerHeight) > 0.002 || Math.abs(c.width - innerWidth * g.renderer.getPixelRatio()) > 2;
      if (w === innerWidth && h === innerHeight && !faux) return;
      w = innerWidth; h = innerHeight;
      dispatchEvent(new Event('resize'));
    }
    function bientot() { [0, 80, 250, 600, 1200].forEach(function (t) { setTimeout(voir, t); }); }
    ['orientationchange', 'pageshow', 'focus', 'fullscreenchange', 'webkitfullscreenchange'].forEach(function (e) { addEventListener(e, bientot); });
    if (vue) vue.addEventListener('resize', bientot);
    if (screen.orientation && screen.orientation.addEventListener) screen.orientation.addEventListener('change', bientot);
    var mq = matchMedia('(orientation: portrait)'); if (mq.addEventListener) mq.addEventListener('change', bientot);
    setInterval(voir, 500); bientot();
  }

  /* ---------- écrans d'un seul coup d'œil : si un écran dépasse encore, il rétrécit juste assez ---------- */
  function ajusterEcrans() {
    var menu = document.getElementById('menu'), mb = menu && menu.querySelector('.menu-btns');
    if (mb) {
      var b = document.createElement('button'), f = document.createElement('button');
      b.id = 'mc-regles-btn'; b.className = 'btn alt'; b.textContent = '❓ Comment jouer'; mb.appendChild(b);
      f.id = 'mc-regles-fin'; f.className = 'btn alt'; f.textContent = '◀ Retour'; menu.querySelector('.card').appendChild(f);
      b.addEventListener('click', function () { menu.classList.add('mc-regles'); tout(); });
      f.addEventListener('click', function () { menu.classList.remove('mc-regles'); tout(); });
    }
    var L = ['menu', 'chars', 'pause', 'help', 'victory'].map(function (id) { var e = document.getElementById(id); return e && { e: e, c: e.querySelector('.card'), mini: id === 'help' ? 0.6 : 0.4 }; }).filter(function (x) { return x && x.c; });
    function un(x) {
      if (!x.e.offsetHeight) return;
      x.c.style.zoom = '';
      if (innerHeight > innerWidth) return;
      var st = getComputedStyle(x.e), dispo = x.e.clientHeight - parseFloat(st.paddingTop) - parseFloat(st.paddingBottom), z0 = parseFloat(getComputedStyle(x.c).zoom) || 1, z = z0;
      for (var i = 0; i < 4; i++) {
        var haut = x.c.getBoundingClientRect().height, dedans = x.c.scrollHeight > x.c.clientHeight + 2 ? x.c.scrollHeight / x.c.clientHeight : 1;
        if (haut * dedans <= dispo + 0.5 || z <= x.mini) break;
        z = Math.max(x.mini, z * Math.min(0.98, dispo / (haut * dedans))); x.c.style.zoom = z;
      }
    }
    var prevu = 0;
    function tout() { if (prevu) return; prevu = requestAnimationFrame(function () { prevu = 0; L.forEach(un); }); }
    addEventListener('resize', tout);
    var O = new MutationObserver(function (m) { for (var i = 0; i < m.length; i++) if (!(m[i].type === 'attributes' && m[i].attributeName === 'style' && L.some(function (x) { return x.c === m[i].target; }))) return tout(); });
    L.forEach(function (x) { O.observe(x.e, { attributes: true, attributeFilter: ['class', 'style'], childList: true, subtree: true }); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(tout);
    addEventListener('load', tout); tout();
  }

  /* ---------- téléphone : seulement le décor autour du joueur ----------
     Fabriquer tout le monde d'un coup prenait environ 300 Mo et plusieurs secondes : l'iPhone ralentissait
     puis fermait la page. Les blocs restent tous connus du jeu, on ne fabrique que ceux qu'on peut voir. */
  var monde = null;
  window.MCMobileMonde = function (W, meta) {
    monde = null;
    if (!document.documentElement.classList.contains('touch') || /[?&]low=1/.test(location.search)) return;
    var sp = meta.spawn, file = [], M = monde = { loin: 150, file: file, a: { x: sp.x, y: sp.y, z: sp.z }, b: { x: sp.x, y: sp.y, z: sp.z }, x: 1e9, y: 0, z: 0, l: 0, t: 0 };
    function ecart(c, p) { var x = c.cx * 32, y = c.cy * 32, z = c.cz * 32, dx = Math.max(x - p.x, 0, p.x - x - 32), dy = Math.max(y - p.y, 0, p.y - y - 32), dz = Math.max(z - p.z, 0, p.z - z - 32); return Math.sqrt(dx * dx + dy * dy + dz * dz); }
    function dist(c) { return Math.min(ecart(c, M.a), ecart(c, M.b)); }
    function ranger(c) { if (c.meshes) for (var i = 0; i < c.meshes.length; i++) { W.scene.remove(c.meshes[i]); c.meshes[i].geometry.dispose(); } c.meshes = []; c.range = true; }
    var mesh0 = W.mesh;
    W.mesh = function (c) { if (dist(c) > M.loin + 40) { ranger(c); return; } c.range = false; mesh0.call(W, c); };
    M.suivre = function (joueur, oeil) {
      M.a.x = joueur.x; M.a.y = joueur.y; M.a.z = joueur.z; M.b.x = oeil.x; M.b.y = oeil.y; M.b.z = oeil.z;
      var saut = Math.abs(oeil.x - M.x) + Math.abs(oeil.y - M.y) + Math.abs(oeil.z - M.z);
      if (saut < 8 && M.l === M.loin && M.t++ < 40) return;
      M.x = oeil.x; M.y = oeil.y; M.z = oeil.z; M.l = M.loin; M.t = 0; file.length = 0;
      W.chunks.forEach(function (c) {
        var d = dist(c);
        if (c.range || !c.meshes) { if (d < M.loin + 12) { c.dl = d; file.push(c); } } else if (d > M.loin + 40) ranger(c);
      });
      file.sort(function (p, q) { return q.dl - p.dl; });   // le plus proche à la fin
    };
    M.avancer = function (ms) {   // fabrique les morceaux qui approchent, jamais plus de quelques millisecondes par image
      var t = performance.now(), c;
      while (file.length) {
        c = file[file.length - 1]; var urgent = c.dl < 40;
        if (performance.now() - t > (urgent ? 60 : ms)) return;
        file.pop(); if (W.chunks.get(c.k) !== c || !(c.range || !c.meshes)) continue;
        W.dirty.delete(c); W.mesh(c);
      }
    };
    W.buildMeshes = function () {
      W.chunks.forEach(function (c) { if (dist(c) < 60) W.mesh(c); else { c.meshes = []; c.range = true; } });
      W.dirty.clear();
    };
  };

  /* ---------- plus jamais d'écran noir ----------
     Un seul point de l'image dont la couleur ne se calcule pas (division par zéro sur un reflet, au bon angle) était étalé
     par l'effet de halo : un grand rectangle noir couvrait l'écran le temps d'un demi-tour. Ces points sont remplacés
     avant le halo, puis une dernière fois avant l'affichage. Le test lit les bits du nombre : aucune carte graphique ne peut le sauter. */
  var SAIN = '\nbool mcMal(vec3 c){uvec3 b=floatBitsToUint(c)&uvec3(0x7f800000u);return b.x==0x7f800000u||b.y==0x7f800000u||b.z==0x7f800000u;}\n' +
    'vec4 mcSain(sampler2D t,vec2 u){vec4 c=texture2D(t,u);if(mcMal(c.rgb)){vec2 p=1.5/vec2(textureSize(t,0));c=texture2D(t,u+p);if(mcMal(c.rgb))c=texture2D(t,u-p);if(mcMal(c.rgb))c=vec4(0.,0.,0.,1.);}return vec4(clamp(c.rgb,0.,200.),c.a);}\n';
  function pasDeNoir(g) {
    [g.bloom && g.bloom.materialHighPassFilter, g.outputPass && g.outputPass.material].forEach(function (m) {
      if (!m) return;
      var s = m.fragmentShader, d = s.search(/void\s+main/), c = s.slice(d).replace(/texture2D\(\s*tDiffuse\s*,\s*vUv\s*\)/g, 'mcSain(tDiffuse,vUv)');
      if (c.indexOf('mcSain') < 0) { console.warn('image : filtre non posé'); return; }
      // le dernier filtre est écrit dans un langage plus ancien, sans lecture des bits : là, un simple test suffit
      var S = m.isRawShaderMaterial ? SAIN.replace(/bool mcMal[^}]*}/, 'bool mcMal(vec3 c){return !(c.r<=1e6&&c.g<=1e6&&c.b<=1e6);}').replace('1.5/vec2(textureSize(t,0))', 'vec2(.0008)') : SAIN;
      m.fragmentShader = s.slice(0, d) + S + c; m.needsUpdate = true;
    });
  }

  window.MCMobile = function (g) {
    var basique = !!window.MCBasique;   // « Blocs basiques » (basique.js) : image directe, sans ombres ni halo ni lampes
    if (g.low && !basique) return;
    tactile = document.documentElement.classList.contains('touch');
    if (tactile) { css(); surveillerEcran(g); ajusterEcrans(); LAMPES = 3; DETAIL = 0.008; OMBRES = 22; PRES = 32; }
    else { NIVEAUX = ORDI; CLE = 'mc-ordi-q'; LAMPES = 6; DETAIL = 0.0022; OMBRES = 42; }
    if (basique) { NIVEAUX = BASIQUE; CLE = 'mc-basique-q'; LAMPES = 0; DETAIL = 0.008; PRES = 24; }
    var leger = tactile || basique;
    var DERNIER = NIVEAUX.length - 1;
    var R = g.renderer, C = g.composer, S = g.scene, W = g.world, cam = g.camera;
    var v = lire(), choix = v === 'belle' || v === 'fluide' ? v : 'auto';
    var auto = /^[0-9]$/.test(v || '') ? Math.min(+v, DERNIER) : tactile ? 1 : 0;
    var n = 0, image = 0;
    // en jeu, on ne relit plus chaque programme graphique juste après l'avoir fabriqué : cela bloquait l'image
    if (R.debug && !g.testMode) R.debug.checkShaderErrors = false;
    if (!basique) pasDeNoir(g);

    /* ---------- qualité d'image ---------- */
    function taille() {
      var N = NIVEAUX[n], r = Math.sqrt((!tactile && choix === 'belle' ? 99 : N.mp) * 1e6 / Math.max(1, innerWidth * innerHeight));
      r = Math.max(basique ? 0.5 : 0.8, Math.min(r, 2, window.devicePixelRatio || 1));
      r = Math.floor(innerWidth * r) / innerWidth;
      if (Math.abs(R.getPixelRatio() - r) > 0.01) { R.setPixelRatio(r); C.setPixelRatio(r); }
      if (basique) R.setSize(innerWidth, innerHeight); else C.setSize(innerWidth, innerHeight);
    }
    function regler(i) {
      n = Math.max(0, Math.min(DERNIER, i));
      var N = NIVEAUX[n];
      // une seule des deux images de travail reçoit la 3D : l'autre n'a pas besoin de lissage
      if (basique) { taille(); return; }
      if (C.renderTarget2.samples !== N.aa) { C.renderTarget2.samples = N.aa; C.renderTarget2.dispose(); }
      if (C.renderTarget1.samples !== 0) { C.renderTarget1.samples = 0; C.renderTarget1.dispose(); }
      g.bloom.enabled = N.halo;
      taille();
    }
    addEventListener('resize', taille);

    /* Ajustement automatique : baisse vite si ça rame, remonte une seule fois si tout va bien. */
    var a = { rates: 0, t: 0, n: 0, avant: 0, essais: 0, bon: 0, fige: false, repos: 0, monte: false };
    function moyenne0() { a.t = 0; a.n = 0; }
    g.adaptRes = function (dt) {
      if (choix !== 'auto' || document.hidden) return;
      if (a.fige) { a.repos += dt; if (a.repos > 90) { a.fige = false; a.avant = 0; a.essais = 0; moyenne0(); } return; }
      a.t += dt; a.n++;
      if (a.t < (tactile ? 1.5 : 2.5)) return;
      var m = a.t / a.n; moyenne0();
      if (a.saute) { a.saute = false; return; }        // première mesure après un changement : ignorée
      if (a.avant && m > a.avant * 0.92) {
        // baisser n'a rien apporté (mode économie d'énergie bloqué à 30 images/s) : on rend la belle image
        if (++a.essais >= 2) { if (m > 1 / 27 && !tactile && window.MCGraphismes && MCGraphismes.proposer) MCGraphismes.proposer();   // c'est le calcul qui ne suit pas, pas l'image
          a.fige = true; a.repos = a.rates++ ? -600 : 0; if (tactile && m > 1 / 28) { regler(DERNIER); auto = n; ecrire(String(n)); return; }   // vraiment lent : on garde la plus légère
          regler(a.depart); auto = n; ecrire(String(n)); return; }
      } else if (a.avant) a.essais = 0;
      if (m > 1 / 45) {
        a.bon = 0;
        if (n < DERNIER) {
          if (!a.avant) a.depart = n;
          a.avant = m; a.saute = true; regler(n + 1); auto = n; ecrire(String(n));
        } else { a.fige = true; a.repos = 0; if (m > 1 / 30 && !tactile && window.MCGraphismes && MCGraphismes.proposer) MCGraphismes.proposer(); }
      } else {
        a.avant = 0; a.essais = 0;
        if (m < 1 / 56 && !a.monte && n > 0) {
          if (++a.bon >= 16) { a.monte = true; a.saute = true; a.bon = 0; regler(n - 1); auto = n; ecrire(String(n)); }
        } else a.bon = 0;
      }
    };
    function appliquer() {
      a = { rates: 0, t: 0, n: 0, avant: 0, essais: 0, bon: 0, fige: false, repos: 0, monte: false };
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
      if (c.meshes) for (var i = 0; i < c.meshes.length; i++) { if (leger) alleger(c.meshes[i]); decor.add(c.meshes[i]); }
    };
    // blocs cassés, explosions : on reconstruit le décor par petits bouts au lieu de bloquer l'image
    var flush0 = W.flush;
    W.flush = function (k) {
      if (k !== undefined) return flush0.call(W, k);
      if (!W.dirty.size) return;
      var t = performance.now();
      do flush0.call(W, 1); while (W.dirty.size && performance.now() - t < (tactile ? 3 : 4));
    };
    // le lissage des bords laissait des lignes de couleur entre les blocs : on lit la texture au centre de la surface
    if (tactile) g.mats.opaque.onBeforeCompile = function (sh) {
      var v = 'centroid varying vec2 vMapUv;\ncentroid varying vec2 vEmissiveMapUv;\n';
      sh.vertexShader = sh.vertexShader.replace('#include <uv_pars_vertex>', v + 'uniform mat3 mapTransform;\nuniform mat3 emissiveMapTransform;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <uv_pars_fragment>', v);
    };
    if (tactile) g.mats.opaque.needsUpdate = true;
    var decor = new WeakSet();
    W.chunks.forEach(function (c) { (c.meshes || []).forEach(function (m) { if (leger) alleger(m); decor.add(m); }); });
    // l'iPhone peut vider la carte graphique quand on change d'appli : on reconstruit tout au retour
    // une carte graphique surchargée peut aussi lâcher sur ordinateur : écran vide quelques instants. On le dit, puis on repart plus léger.
    var pannes = 0, voile = null;
    R.domElement.addEventListener('webglcontextlost', function () {
      pannes++; if (voile) return; voile = document.createElement('div'); voile.style.cssText = 'position:fixed;inset:0;z-index:4;background:#8fc4ea;color:#1b1438;display:flex;align-items:center;justify-content:center;font:800 22px var(--text,system-ui)';
      voile.textContent = '🎨 Un instant, je redessine le monde...'; document.body.appendChild(voile);
    });
    R.domElement.addEventListener('webglcontextrestored', function () {
      setTimeout(function () { if (voile) voile.remove(); voile = null; if (choix === 'auto' && n < DERNIER) { auto = n + 1; ecrire(String(auto)); regler(auto); } if (window.MCGraphismes && MCGraphismes.proposer && !tactile) MCGraphismes.proposer('La carte graphique a calé'); }, 400);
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
      var r = 0, fixe = false, pieces = [], clair = false, centre = null;
      o.updateWorldMatrix(true, true);
      P.setFromMatrixPosition(o.matrixWorld);
      o.traverse(function (x) {
        if (fixe || x === o && x.isGroup) return;
        if (x.isInstancedMesh || x.isPoints || x.isLight && !x.isPointLight || x.frustumCulled === false) { fixe = true; return; }
        if (!x.geometry) return;
        if (x.material && x.material.fog === false) clair = true;   // rayon de mission, étoile : se voit à travers le brouillard
        if (!x.geometry.boundingSphere) x.geometry.computeBoundingSphere();
        var b = x.geometry.boundingSphere;
        Q.copy(b.center).applyMatrix4(x.matrixWorld);
        var br = b.radius * x.matrixWorld.getMaxScaleOnAxis();
        r = Math.max(r, Q.distanceTo(P) + br);
        if (x.isMesh && br > 0) pieces.push({ m: x, r: br });
      });
      // un quai, une maison de la ville : dessinés à l'origine du monde mais loin d'elle, on mesure à partir de leur vrai centre
      if (leger && !fixe && o.isMesh && !o.children.length && pieces.length === 1 && Q.distanceTo(P) > 20) { centre = Q.clone(); r = pieces[0].r; }
      return { c: centre, clair: clair, r: fixe || !(r > 0) ? Infinity : r, pieces: fixe ? [] : pieces, tri: 0, quand: image + 90 + (Math.random() * 90 | 0) };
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
        var f = infos.get(o);
        if (!f || f.quand < image) infos.set(o, f = mesurer(o));
        var dv = oeil.distanceTo(f.c || o.position), d = dv * zoom;
        if (leger && !f.clair && dv - f.r > loin) continue;   // entièrement dans le brouillard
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

    var oeilBon = cam.position.clone(), tourBon = cam.quaternion.clone();
    var rendre = basique ? function () { R.render(S, cam); } : C.render.bind(C);
    C.render = function (dt) {
      image++;
      // une position de caméra impossible donnerait une image vide : on garde la dernière bonne
      var cq = cam.quaternion, cp = cam.position; if (isFinite(cp.x + cp.y + cp.z + cq.x + cq.y + cq.z + cq.w)) { oeilBon.copy(cp); tourBon.copy(cq); } else { cp.copy(oeilBon); cq.copy(tourBon); cam.updateMatrixWorld(); }
      if (basique && g.clouds && !(window.MCMondes && MCMondes.dedans && MCMondes.dedans())) g.clouds.visible = false;   // les nuages du ciel dessiné suffisent
      var N = NIVEAUX[n], garde, i, o;
      if (monde) { monde.loin = N.loin; monde.suivre(g.player.pos, cam.position); monde.avancer(W.dirty.size ? 0 : 3); }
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
      if (N.ombre === 1 || !tactile && choix === 'belle' || image % N.ombre === 1 || image < 3) R.shadowMap.needsUpdate = true;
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
        R.setRenderTarget(basique ? null : C.renderTarget2);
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
