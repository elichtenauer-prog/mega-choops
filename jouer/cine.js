/* MEGA CHOOPS - L'OUTIL DE CINÉMATIQUES (décembre 2026) : caméra, effets spéciaux, textes, ralentis.
   Branché dans jouer/index.html par outils/brancher-cine.py, en dernier. Les scènes du jeu sont dans cine-scenes.js.

   CRÉER UNE CINÉMATIQUE
     MCCine.jouer({
       id: 'mon-moment', une: true,            // une : une seule fois par partie (gardé dans la sauvegarde)
       plans: [
         { de: { p: [x, y, z], l: [x, y, z], f: 50 },   // caméra au début : place, point regardé, angle de vue
           a:  { p: [x, y, z], l: [x, y, z], f: 40 },   // caméra à la fin (sans « a » : plan fixe)
           duree: 3, doux: 'doux',             // lin, doux, entre, sort, elan
           texte: 'Une ombre approche...', qui: 'Léo',        // sous-titre et nom de celui qui parle
           titre: { titre: 'OBSCURION', texte: 'Le Roi du Néant', sub: '', couleur: '#ff7cf0' },   // grand titre
           debut: function (c) {}, image: function (k, dt, c) {} }   // au début du plan, puis à chaque calcul (k de 0 à 1)
       ],
       fin: function (passee) { }              // TOUT ce qui change le jeu va ici : toujours appelée, une seule fois,
     });                                       // même si la scène est passée, déjà vue ou coupée dans Pause
   p, l et f acceptent aussi une fonction de k, un V3 ou un objet qui bouge. Voir la liste complète dans outils/CINEMATIQUES.md. */
(function () {
  'use strict';
  var REG = {
    ACTIF: true, CLE: 'mc-cine',     // réglage de Pause : oui, courtes, non
    BANDES: 11,                      // hauteur des bandes noires (% de l'écran)
    LECTURE: 0.062,                  // secondes par lettre : un enfant de 8 ans doit avoir le temps de lire
    RELANCE: 7,                      // secondes minimum entre deux cinématiques non importantes
    RALENTI: 0.3, REPOS_RALENTI: 9, REPOS_SAUT: 24   // côté cinéma pendant les actions
  };
  var g, K, I, P, S = null, V, V2, sombre, passe = null, choix = 'oui', tactile = false, doucement = false, camAv = null, dernierFin = -99, horloge = 0, erreurs = 0, file = [];
  var sin = Math.sin, cos = Math.cos, PI = Math.PI, min = Math.min, max = Math.max, abs = Math.abs, hyp = Math.hypot;
  function borne(x, a, b) { return x < a ? a : x > b ? b : x; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function erreur(e) { if (erreurs++ < 6) console.error('ciné', e); }
  var DOUX = {
    lin: function (k) { return k; },
    doux: function (k) { return k * k * k * (k * (6 * k - 15) + 10); },
    entre: function (k) { return k * k * k; },
    sort: function (k) { return 1 - Math.pow(1 - k, 3); },
    elan: function (k) { var c = 1.4; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }
  };
  function doux(a, b, x) { x = borne((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
  function onde(t, s) { return sin(t * 1.3 + s * 7.1) * .5 + sin(t * 2.17 + s * 3.3) * .3 + sin(t * 3.71 + s * 1.7) * .2; }
  function v3(x, y, z) { return new K.V3(x, y, z); }
  // un point peut être [x, y, z], un V3, un objet qui a une place (pos ou position) ou une fonction de k
  function point(q, k, out) {
    if (typeof q === 'function') q = q(k, S);
    if (Array.isArray(q)) return out.set(q[0], q[1], q[2]);
    if (q.isVector3) return out.copy(q);
    if (q.pos) return out.copy(q.pos); if (q.position) return out.copy(q.position);
    return out.set(q.x, q.y, q.z);
  }
  function hexa(c) { return typeof c === 'number' ? '#' + ('000000' + c.toString(16)).slice(-6) : c || '#ffffff'; }
  function nombre(c) { return typeof c === 'number' ? c : parseInt(String(c || '#ffffff').slice(1, 7), 16); }
  function propre(t) { return String(t == null ? '' : t); }

  /* =============================== l'image : une seule passe d'effets, allumée seulement quand il faut =============================== */
  var FRAG = [
    'varying vec2 vUv; uniform sampler2D tDiffuse; uniform float uT, uZoom, uAberr, uVig, uGrain, uSat, uContr, uFlou, uTourb, uFlash, uNoir, uTeinteK, uRapport, uLignes;',
    'uniform vec3 uTeinte, uFlashC, uOnde; uniform vec2 uCentre;',
    'float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
    'float br(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
    'void main(){',
    '  vec2 uv = vUv, d = uv - uCentre; vec2 dr = vec2(d.x * uRapport, d.y); float r = length(dr);',
    '  if (uTourb > .001) { float a = uTourb * 5. * smoothstep(1., 0., r); float c = cos(a), s = sin(a); dr = vec2(c*dr.x - s*dr.y, s*dr.x + c*dr.y); d = vec2(dr.x / uRapport, dr.y); uv = uCentre + d * (1. - uTourb * .35); }',
    '  if (uOnde.y > .001) { float q = r - uOnde.x; float w = exp(-q*q*260.) * uOnde.y; uv -= normalize(d + 1e-5) * w * .06; }',
    '  vec3 c = vec3(0.); float z = uZoom * .16;',
    '  vec2 ab = d * uAberr * .035 * (.3 + r * 1.6);',
    '  if (z > .0005 || uFlou > .0005) {',
    '    float j = h(uv * 913. + uT) * .16, som = 0.; float band = uFlou * smoothstep(.16, .5, abs(vUv.y - uCentre.y)) * .012;',
    '    for (int i = 0; i < 7; i++) { float k = (float(i) + j) / 7.; vec2 o = -d * z * k * smoothstep(.04, .5, r); float an = float(i) * 2.4; o += vec2(cos(an) / uRapport, sin(an)) * band * sqrt(k + .1);',
    '      c.r += texture2D(tDiffuse, uv + o + ab).r; vec4 m = texture2D(tDiffuse, uv + o); c.g += m.g; c.b += uAberr > .001 ? texture2D(tDiffuse, uv + o - ab).b : m.b; som += 1.; }',
    '    c /= som;',
    '  } else { vec4 m = texture2D(tDiffuse, uv); c = m.rgb; if (uAberr > .001) { c.r = texture2D(tDiffuse, uv + ab).r; c.b = texture2D(tDiffuse, uv - ab).b; } }',
    '  float l = dot(c, vec3(.299, .587, .114)); c = mix(vec3(l), c, uSat); c = (c - .5) * uContr + .5;',
    '  c = mix(c, c * uTeinte * 1.25 + uTeinte * .04, uTeinteK);',
    '  if (uLignes > .001) { float a = atan(dr.y, dr.x); float s = br(vec2(a * 34., uT * 9.)); s = smoothstep(.72, .95, s) * smoothstep(.26, .8, r); c += s * uLignes * .55; }',
    '  float v = smoothstep(1.05, .32, length((vUv - .5) * vec2(1.25, 1.1)) ); c *= mix(1., .35 + .65 * v, uVig);',
    '  c += (h(vUv * 700. + fract(uT) * 31.) - .5) * uGrain * .09;',
    '  c = mix(c, uFlashC, uFlash); c *= 1. - uNoir; gl_FragColor = vec4(c, 1.); }'].join('\n');
  // valeur de repos de chaque réglage : la passe s'éteint quand tout est au repos
  var REPOS = { zoom: 0, aberr: 0, vig: 0, grain: 0, sat: 1, contr: 1, flou: 0, tourb: 0, flash: 0, noir: 0, teinteK: 0, lignes: 0 };
  var NOMS = { zoom: 'uZoom', aberr: 'uAberr', vig: 'uVig', grain: 'uGrain', sat: 'uSat', contr: 'uContr', flou: 'uFlou', tourb: 'uTourb', flash: 'uFlash', noir: 'uNoir', teinteK: 'uTeinteK', lignes: 'uLignes' };
  var img = Object.assign({}, REPOS), base = Object.assign({}, REPOS), coups = [], choc = null;
  function monterPasse() {
    if (g.low || !g.limbo || !g.composer) return;
    passe = new g.limbo.constructor({ name: 'mc-cine', uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uTeinte: { value: new K.Couleur(1, 1, 1) }, uFlashC: { value: new K.Couleur(1, 1, 1) }, uOnde: { value: v3(0, 0, 0) }, uCentre: { value: g.bloom.resolution.clone().set(.5, .5) }, uRapport: { value: 1.7 }, uZoom: { value: 0 }, uAberr: { value: 0 }, uVig: { value: 0 }, uGrain: { value: 0 }, uSat: { value: 1 }, uContr: { value: 1 }, uFlou: { value: 0 }, uTourb: { value: 0 }, uFlash: { value: 0 }, uNoir: { value: 0 }, uTeinteK: { value: 0 }, uLignes: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: FRAG });
    passe.enabled = false; g.composer.addPass(passe);
  }
  // un effet d'image qui monte d'un coup puis retombe : coup({ zoom: 1, aberr: 1 }, 0.5)
  function coup(v, duree, monte) { coups.push({ v: v, d: duree || .5, m: monte || .04, t: 0 }); if (coups.length > 12) coups.shift(); }
  // éclair blanc ou coloré, toujours doux et jamais plus de 3 par seconde (yeux sensibles)
  var flashs = [];
  function flash(couleur, force, duree) {
    flashs = flashs.filter(function (t) { return horloge - t < 1; }); if (flashs.length >= 3) return; flashs.push(horloge);
    if (doucement) force = min(force || .6, .25); if (passe) { passe.uniforms.uFlashC.value.set(nombre(couleur == null ? 0xffffff : couleur)); coup({ flash: min(.85, force || .6) }, duree || .45, .03); }
  }
  function chocImage(centre, force, duree) { choc = { c: centre || null, f: force || 1, d: duree || .8, t: 0 }; }
  function peindreImage(dt) {
    var k, i, q, e, actif = false; for (k in REPOS) img[k] = base[k];
    for (i = coups.length - 1; i >= 0; i--) { q = coups[i]; q.t += dt; if (q.t > q.d) { coups.splice(i, 1); continue; } e = q.t < q.m ? q.t / q.m : Math.pow(1 - (q.t - q.m) / max(.01, q.d - q.m), 2); for (k in q.v) img[k] += (q.v[k] - (k === 'sat' || k === 'contr' ? 1 : 0)) * e; }
    if (S) for (k in S.image) img[k] = img[k] + (S.image[k] - REPOS[k]) * (S.presence == null ? 1 : S.presence);
    if (choc) { choc.t += dt; if (choc.t > choc.d) choc = null; }
    for (k in REPOS) if (abs(img[k] - REPOS[k]) > .002) actif = true; if (choc) actif = true;
    if (!passe) { if (dom) dom.noir.style.opacity = borne(img.noir + (g.low ? img.flash * .3 : 0), 0, 1); return; }
    passe.enabled = actif; if (!actif) return; var U = passe.uniforms; U.uT.value = horloge % 100; U.uRapport.value = innerWidth / innerHeight;
    for (k in NOMS) U[NOMS[k]].value = k === 'sat' || k === 'contr' ? max(0, img[k]) : borne(img[k], 0, 1.6); U.uFlash.value = min(.9, U.uFlash.value); U.uNoir.value = min(1, U.uNoir.value);
    var c = U.uCentre.value; c.x = c.y = .5; if (choc) { var kc = choc.t / choc.d; U.uOnde.value.set(kc * 1.5, choc.f * (1 - kc), 0); if (choc.c) { V.copy(choc.c).project(g.camera); if (V.z < 1 && abs(V.x) < 1.5 && abs(V.y) < 1.5) { c.x = V.x / 2 + .5; c.y = V.y / 2 + .5; } } } else U.uOnde.value.set(0, 0, 0);
  }

  /* =============================== les effets spéciaux dans le monde =============================== */
  var fxs = [], racine = null, GEO = {}, texHalo = null;
  function geo(n) {
    if (GEO[n]) return GEO[n];
    if (n === 'plan') GEO[n] = new K.Plan(1, 1); else if (n === 'sol') { GEO[n] = new K.Plan(1, 1); GEO[n].rotateX(-PI / 2); } else if (n === 'tube') { GEO[n] = new K.Cyl(1, 1, 1, 28, 1, true); GEO[n].translate(0, .5, 0); } else if (n === 'boule') GEO[n] = new K.Sphere(1, 24, 16);
    return GEO[n];
  }
  var VS = 'varying vec2 vUv; varying vec3 vN, vE; void main(){ vUv = uv; vec4 m = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vE = normalize(-m.xyz); gl_Position = projectionMatrix * m; }';
  var BR = 'float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float br(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }';
  var TETE = 'varying vec2 vUv; varying vec3 vN, vE; uniform float uT, uA, uK; uniform vec3 uC; ' + BR + ' void main(){ ', FS = {
    onde: 'vec2 p = vUv * 2. - 1.; float r = length(p), a = atan(p.y, p.x); float e = smoothstep(uK - .28, uK, r) * smoothstep(uK + .02, uK - .015, r); float n = .6 + .8 * br(vec2(a * 7., r * 9. - uT * 3.)); gl_FragColor = vec4(uC * (1. + e), e * n * uA * smoothstep(1., .85, r));',
    colonne: 'float f = pow(abs(dot(normalize(vN), normalize(vE))), 1.4); float n = br(vec2(vUv.x * 22., vUv.y * 6. - uT * 5.)) * .6 + .55; float e = smoothstep(0., .03, vUv.y) * pow(1. - vUv.y, .8); gl_FragColor = vec4(uC * (.8 + n * .8) + vec3(f * .35), f * e * n * uA);',
    boule: 'float f = 1. - abs(dot(normalize(vN), normalize(vE))); float n = br(vUv * vec2(18., 12.) + uT * vec2(1.4, -2.)); gl_FragColor = vec4(uC * (1. + f) + vec3(pow(f, 4.)), (pow(f, 2.2) + n * n * .35) * uA);',
    rayons: 'vec2 p = vUv * 2. - 1.; float r = length(p), a = atan(p.y, p.x); float s = br(vec2(a * 5.1 + uT * .5, 1.)) * .6 + br(vec2(-a * 9. + uT * .8, 7.)) * .5; s = smoothstep(.42, .95, s); float g = smoothstep(1., 0., r); gl_FragColor = vec4(uC, (s * g * .8 + pow(g, 5.) * .7) * uA * smoothstep(-.42, .05, p.y));',
    portail: 'vec2 p = vUv * 2. - 1.; float r = length(p), a = atan(p.y, p.x); float s = br(vec2(a * 3. + r * 9. - uT * 3., r * 6. - uT)); float e = smoothstep(1., .72, r); gl_FragColor = vec4(mix(uC, vec3(1.), s * s * .7), e * (.45 + s * .7) * uA);',
    voile: 'float n = br(vUv * vec2(5., 3.) + vec2(uT * .16, uT * .05)) * .6 + br(vUv * vec2(11., 7.) - vec2(uT * .2, 0.)) * .4; vec2 p = vUv * 2. - 1.; gl_FragColor = vec4(uC, smoothstep(.35, .85, n) * smoothstep(1., .1, length(p)) * uA);'
  };
  var pret = {};
  function matiere(n, c, plein) { var m = new K.Shader({ uniforms: { uT: { value: 0 }, uA: { value: 0 }, uK: { value: 0 }, uC: { value: new K.Couleur(nombre(c)) } }, vertexShader: VS, fragmentShader: TETE + FS[n] + ' }', transparent: true, depthWrite: false, side: 2, blending: plein ? 1 : 2 }); return m; }
  function lancer(q) { q.t = 0; fxs.push(q); racine.add(q.m); q.m.frustumCulled = false; q.m.renderOrder = 6; if (fxs.length > 60) retirer(0); maj(q, 0); return q; }
  function retirer(i) { var q = fxs[i]; fxs.splice(i, 1); racine.remove(q.m); if (q.mat) q.mat.dispose(); if (q.jete) q.m.geometry.dispose(); }
  function maj(q, dt) { q.t += dt; var k = min(1, q.t / q.d); if (q.mat && q.mat.uniforms) q.mat.uniforms.uT.value = q.t + q.g; q.f(q, k, dt); return k >= 1; }
  function alpha(k, a, b) { return min(1, k / (a || .12)) * min(1, (1 - k) / (b || .35)); }
  function face(m) { m.quaternion.copy(g.camera.quaternion); }
  var FX = {
    // cercle de choc au sol : FX.onde(place, { couleur, rayon, duree })
    onde: function (p, o) { o = o || {}; var mat = matiere('onde', o.couleur == null ? 0xffe0a0 : o.couleur), m = new K.Mesh(geo('sol'), mat), r = o.rayon || 10; m.position.copy(point(p, 0, V)); m.position.y += .18; m.scale.set(r * 2, 1, r * 2); return lancer({ m: m, mat: mat, d: o.duree || .9, g: 0, f: function (q, k) { mat.uniforms.uK.value = .06 + .92 * DOUX.sort(k); mat.uniforms.uA.value = (1 - k) * (o.force || 1.1); } }); },
    // colonne de lumière qui monte du sol
    colonne: function (p, o) { o = o || {}; var mat = matiere('colonne', o.couleur == null ? 0xffd34d : o.couleur), m = new K.Mesh(geo('tube'), mat), r = o.rayon || 1.2, h = o.haut || 40; m.position.copy(point(p, 0, V)); return lancer({ m: m, mat: mat, d: o.duree || 2.5, g: rnd(0, 9), f: function (q, k) { var u = DOUX.sort(min(1, k * 4)), b = 1 + .12 * sin(q.t * 23); m.scale.set(r * u * b, h * u, r * u * b); mat.uniforms.uA.value = alpha(k, .06, .4) * (o.force || 1); } }); },
    // boule d'énergie : grossit de 0 à rayon (inverse : se referme)
    boule: function (p, o) { o = o || {}; var mat = matiere('boule', o.couleur == null ? 0x7ff0ff : o.couleur), m = new K.Mesh(geo('boule'), mat), r = o.rayon || 2; return lancer({ m: m, mat: mat, d: o.duree || 1.6, g: rnd(0, 9), f: function (q, k) { point(p, k, m.position); var u = o.inverse ? 1 - DOUX.entre(k) : DOUX[o.doux || 'sort'](k); m.scale.setScalar(max(.01, r * u)); mat.uniforms.uA.value = (o.inverse ? min(1, k * 6) : 1 - k * k) * (o.force || 1); } }); },
    // grands rayons qui tournent derrière quelque chose, toujours face à la caméra
    rayons: function (p, o) { o = o || {}; var mat = matiere('rayons', o.couleur == null ? 0xffd34d : o.couleur), m = new K.Mesh(geo('plan'), mat), r = o.rayon || 6; return lancer({ m: m, mat: mat, d: o.duree || 3, g: rnd(0, 20), f: function (q, k) { point(p, k, m.position); face(m); if (o.derriere !== 0) { V2.copy(m.position).sub(g.camera.position).normalize(); m.position.addScaledVector(V2, o.derriere || 1.2); } m.scale.setScalar(r * 2 * (.4 + .6 * DOUX.sort(min(1, k * 5)))); mat.uniforms.uA.value = alpha(k, .1, .3) * (o.force || .8); } }); },
    // disque tourbillonnant, posé debout (yaw) ou à plat (plat)
    portail: function (p, o) { o = o || {}; var mat = matiere('portail', o.couleur == null ? 0x9a5cff : o.couleur), m = new K.Mesh(geo(o.plat ? 'sol' : 'plan'), mat), r = o.rayon || 2.4; m.rotation.y = o.yaw || 0; return lancer({ m: m, mat: mat, d: o.duree || 3, g: 0, f: function (q, k) { point(p, k, m.position); m.scale.setScalar(r * 2 * DOUX.elan(min(1, k * 4)) * (1 - doux(.85, 1, k))); mat.uniforms.uA.value = alpha(k, .08, .15) * (o.force || 1); } }); },
    // nappe de brume ou de fumée colorée, face à la caméra
    voile: function (p, o) { o = o || {}; var mat = matiere('voile', o.couleur == null ? 0x8a7aa8 : o.couleur, !o.brille), m = new K.Mesh(geo('plan'), mat), r = o.rayon || 8; return lancer({ m: m, mat: mat, d: o.duree || 4, g: rnd(0, 50), f: function (q, k) { point(p, k, m.position); face(m); m.scale.set(r * 2, r, 1); mat.uniforms.uA.value = alpha(k, .25, .35) * (o.force || .5); } }); },
    // éclair en zigzag de a vers b
    eclair: function (a, b, o) {
      o = o || {}; var A = point(a, 0, v3(0, 0, 0)), B = point(b, 0, v3(0, 0, 0)), geom = new K.Geo(), mat = new K.Basic({ color: nombre(o.couleur == null ? 0xbfe6ff : o.couleur), transparent: true, depthWrite: false, blending: 2, side: 2, fog: false }), m = new K.Mesh(geom, mat), n = 14, L = A.distanceTo(B), ep = o.ep || .16, pos = new Float32Array(n * 3 * 6 * 3 * 2);
      geom.setAttribute('position', new K.Attr(pos, 3)); mat.color.multiplyScalar(2.2);
      function tracer() {
        var w = 0, i, br, p0, p1, x = v3(0, 0, 0), y = v3(0, 0, 0), c = g.camera.position, d = v3(0, 0, 0);
        function ruban(U, W, e0, e1) { d.copy(W).sub(U); x.copy(U).sub(c).cross(d).normalize(); [[U, -e0], [U, e0], [W, e1], [U, -e0], [W, e1], [W, -e1]].forEach(function (q) { pos[w++] = q[0].x + x.x * q[1]; pos[w++] = q[0].y + x.y * q[1]; pos[w++] = q[0].z + x.z * q[1]; }); }
        function ligne(U, W, nb, amp, e) { p0 = U.clone(); for (i = 1; i <= nb; i++) { var k = i / nb, q = amp * (1 - k * k * .9) * (i < nb ? 1 : 0); p1 = U.clone().lerp(W, k); p1.x += rnd(-q, q); p1.y += rnd(-q, q) * .6; p1.z += rnd(-q, q); ruban(p0, p1, e * (1.15 - k * .6), e * (1.15 - k * .7)); if (i === (nb >> 1)) y.copy(p1); p0 = p1; } }
        ligne(A, B, n, L * .07, ep); for (br = 0; br < 2; br++) { var s = y.clone(); ligne(s, s.clone().add(v3(rnd(-.3, .3) * L, -rnd(.1, .3) * L, rnd(-.3, .3) * L)), 6, L * .04, ep * .45); } while (w < pos.length) pos[w++] = 0; geom.attributes.position.needsUpdate = true;
      }
      tracer(); var tt = 0; return lancer({ m: m, mat: mat, jete: true, d: o.duree || .42, g: 0, f: function (q, k, dt) { tt += dt || 0; if (tt > .07) { tt = 0; tracer(); } mat.opacity = (1 - k) * (.75 + .25 * sin(q.t * 60)); } });
    },
    // la foudre tombe : éclair du ciel, cercle, lumière, bruit
    foudre: function (p, o) { o = o || {}; var A = point(p, 0, v3(0, 0, 0)), c = o.couleur == null ? 0xbfe6ff : o.couleur; FX.eclair(v3(A.x + rnd(-5, 5), A.y + (o.haut || 26), A.z + rnd(-5, 5)), A, { couleur: c, ep: o.ep || .22, duree: .5 }); FX.onde(A, { couleur: c, rayon: o.rayon || 5, duree: .6 }); lumiere(A, c, 30, .25, 24); g.effects.burst(A.clone().setY(A.y + .3), [nombre(c), 0xffffff], 16, 8, .7, .16); if (o.son !== 0) son('foudre', o.vol || .7); },
    // des grains de lumière qui convergent vers un point (l'énergie se rassemble)
    aspire: function (p, o) { o = o || {}; return minuteur(o.duree || 1.6, function (q, k, dt) { q.r = (q.r || 0) + dt * (o.debit || 46) * (tactile ? .5 : 1); point(p, k, V2); while (q.r > 1) { q.r--; var a = rnd(0, 2 * PI), e = rnd(-.5, 1.2), r = (o.rayon || 5) * rnd(.7, 1.1), v = v3(cos(a) * cos(e) * r, sin(e) * r, sin(a) * cos(e) * r); g.effects.puff(V2.clone().add(v), { n: 1, color: nombre(o.couleur == null ? 0x7ff0ff : o.couleur), size: .28, grow: -.15, life: .62, rise: 0, spread: 0, alpha: 1, additive: true, vel: v.multiplyScalar(-2.3) }); } }); },
    // braises, flocons ou poussières qui flottent autour d'un point
    braises: function (p, o) { o = o || {}; return minuteur(o.duree || 4, function (q, k, dt) { q.r = (q.r || 0) + dt * (o.debit || 22) * (tactile ? .5 : 1); point(p, k, V2); while (q.r > 1) { q.r--; var r = o.rayon || 6; g.effects.puff(v3(V2.x + rnd(-r, r), V2.y + rnd(0, o.haut || 3), V2.z + rnd(-r, r)), { n: 1, color: nombre(o.couleur == null ? 0xffa24a : o.couleur), size: o.taille || .16, grow: 0, life: rnd(1.2, 2.4), rise: o.monte == null ? 1.4 : o.monte, spread: .8, alpha: .95, additive: o.mat ? false : true }); } }); },
    // des cubes arrachés au sol qui montent en tournant
    debris: function (p, o) { o = o || {}; return minuteur(o.duree || 2, function (q, k, dt) { q.r = (q.r || 0) + dt * (o.debit || 26); point(p, k, V2); while (q.r > 1) { q.r--; var a = rnd(0, 2 * PI), r = rnd(.3, 1) * (o.rayon || 5); g.effects.burst(v3(V2.x + cos(a) * r, V2.y + .2, V2.z + sin(a) * r), o.couleurs || [0x7a6f63, 0x9a9488, 0x57504a], 1, 1.4, rnd(1.2, 2), rnd(.16, .42), -(o.monte || 5)); } }); },
    // feu d'artifice : une fusée monte puis éclate
    feu: function (p, o) { o = o || {}; var A = point(p, 0, v3(0, 0, 0)), h = o.haut || rnd(9, 15), cs = o.couleurs || [[0xff4b4b, 0xffd34d], [0x4dd2ff, 0xffffff], [0x7cff6a, 0xffe066], [0xff6ad5, 0xffffff]][Math.floor(rnd(0, 4))]; if (o.son !== 0) son('siffle', .25); return minuteur(.7, function (q, k) { V2.set(A.x, A.y + h * DOUX.sort(k), A.z); g.effects.puff(V2.clone(), { n: 1, color: 0xffe9a0, size: .3, grow: -.2, life: .35, rise: -.5, spread: .1, alpha: 1, additive: true }); if (k >= 1 && !q.fait) { q.fait = 1; g.effects.burst(V2.clone(), cs, tactile ? 34 : 64, 11, 1.5, .24, 6); FX.boule(V2.clone(), { couleur: cs[0], rayon: 3.4, duree: .5, force: .8 }); lumiere(V2, cs[0], 24, .3, 30); if (o.son !== 0) g.audio.play('explode', { vol: .22, pitch: 1.5 }); } }); },
    feux: function (p, o) { o = o || {}; var n = 0; return minuteur(o.duree || 3, function (q, k, dt) { q.r = (q.r == null ? 1 : q.r) + dt * (o.debit || 2.4); if (q.r > 1 && k < .85) { q.r = 0; point(p, k, V2); var a = rnd(0, 2 * PI), r = o.rayon || 9; FX.feu(v3(V2.x + cos(a) * r, V2.y, V2.z + sin(a) * r), { son: n++ % 2 ? 0 : 1 }); } }); },
    confettis: function (p, o) { o = o || {}; var A = point(p, 0, v3(0, 0, 0)); for (var i = 0; i < 3; i++) g.effects.burst(v3(A.x, A.y + 2.5 + i * .5, A.z), [0xff4b4b, 0xffd34d, 0x4dd2ff, 0x7cff6a, 0xff6ad5, 0xffffff], tactile ? 18 : 36, 7, 2.6, .13, 5, { long: 1 }); },
    lumiere: lumiere,
    minuteur: minuteur
  };
  function lumiere(p, c, force, duree, portee) { var L = g.effects.light; point(p, 0, L.position); L.color.set(nombre(c == null ? 0xffc870 : c)); L.intensity = force || 24; L.distance = portee || 24; g.effects.lightT = duree || .25; }
  function minuteur(d, f) { var q = { m: new K.Group(), d: d, g: 0, f: f }; return lancer(q); }
  function majFx(dt) { for (var i = fxs.length - 1; i >= 0; i--) { var f = false; try { f = maj(fxs[i], dt); } catch (e) { erreur(e); f = true; } if (f) { var j = fxs.length > i ? i : -1; if (j >= 0) retirer(j); } } }

  /* =============================== les sons de cinéma, fabriqués par le navigateur (aucun fichier) =============================== */
  var bruitB = null;
  function son(n, vol, d) {
    try {
      var A = g.audio, c = A && A.ctx; if (!c || c.state !== 'running' || I.muted) return; var out = A.sfxBus || A.master, t = c.currentTime + .01, G = c.createGain(), o, f, s; vol = vol == null ? 1 : vol; G.connect(out);
      if (!bruitB) { bruitB = c.createBuffer(1, c.sampleRate, c.sampleRate); var x = bruitB.getChannelData(0); for (var i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
      function bruit(type, a, b, dur, q) { s = c.createBufferSource(); s.buffer = bruitB; s.loop = true; f = c.createBiquadFilter(); f.type = type; f.Q.value = q || .8; f.frequency.setValueAtTime(a, t); f.frequency.exponentialRampToValueAtTime(b, t + dur); s.connect(f); f.connect(G); s.start(t, Math.random() * .5); s.stop(t + dur + .1); }
      function note(type, a, b, dur, v, quand) { o = c.createOscillator(); var h = c.createGain(), q = t + (quand || 0); o.type = type; o.frequency.setValueAtTime(a, q); o.frequency.exponentialRampToValueAtTime(b, q + dur); h.gain.setValueAtTime(.0001, q); h.gain.exponentialRampToValueAtTime(v, q + .02); h.gain.exponentialRampToValueAtTime(.0001, q + dur); o.connect(h); h.connect(G); o.start(q); o.stop(q + dur + .05); }
      function env(att, dur, v) { G.gain.setValueAtTime(.0001, t); G.gain.exponentialRampToValueAtTime(max(.0002, v * vol), t + att); G.gain.exponentialRampToValueAtTime(.0001, t + dur); }
      if (n === 'boum') { d = d || 1.8; env(.01, d, .9); note('sine', 92, 28, d * .9, .9); bruit('lowpass', 900, 60, d * .5); }
      else if (n === 'souffle') { d = d || .7; env(d * .5, d, .35); bruit('bandpass', 300, 2600, d, 1.2); }
      else if (n === 'monte') { d = d || 2; env(d * .92, d + .08, .4); bruit('bandpass', 180, 5200, d, 2); note('sawtooth', 55, 220, d, .12); }
      else if (n === 'foudre') { d = 1.3; env(.004, d, .8); bruit('lowpass', 6500, 90, d); }
      else if (n === 'siffle') { d = .6; env(.1, d, .2); note('sine', 700, 1900, d, .25); }
      else if (n === 'magie') { env(.01, 1.8, .4); [523, 659, 784, 1047, 1319].forEach(function (q, k) { note('triangle', q, q, .9, .2, k * .075); }); }
      else if (n === 'coeur') { env(.01, .9, .8); note('sine', 70, 40, .22, .9); note('sine', 64, 36, .26, .8, .28); }
      setTimeout(function () { try { G.disconnect(); } catch (e) { } }, ((d || 2) + 1) * 1000);
    } catch (e) { erreur(e); }
  }

  /* =============================== les textes =============================== */
  var dom = null, CSS = '#mc-cine{position:fixed;inset:0;z-index:8;pointer-events:none;overflow:hidden;font-family:Nunito,system-ui,sans-serif;color:#fff;--b:0}' +
    '#mc-cine .b{position:absolute;left:0;right:0;height:calc(var(--h) * 1vh);background:#000;transition:transform .55s cubic-bezier(.2,.8,.2,1)}#mc-cine .h{top:0;transform:translateY(-101%)}#mc-cine .d{bottom:0;transform:translateY(101%)}#mc-cine.on .b{transform:none}' +
    '#mc-cine .noir{position:absolute;inset:0;background:#000;opacity:0}' +
    '#mc-cine .st{position:absolute;left:50%;bottom:calc(var(--h) * 1vh + 2.2vh);transform:translateX(-50%);max-width:min(880px,86vw);text-align:center;font-weight:800;font-size:clamp(17px,2.9vh,30px);line-height:1.28;text-shadow:0 2px 0 #000a,0 0 14px #000;opacity:0;transition:opacity .25s}#mc-cine .st.on{opacity:1}#mc-cine .st b{display:inline-block;background:#ffd34d;color:#20160a;border-radius:9px;padding:0 .5em;margin:0 0 .25em;font-size:.82em;text-shadow:none}#mc-cine .st span{display:block}' +
    '#mc-cine .ti{position:absolute;left:0;right:0;top:50%;text-align:center;transform:translateY(-50%);padding:0 5vw;opacity:0;transition:opacity .35s}#mc-cine .ti.on{opacity:1}#mc-cine .ti.bas{top:auto;bottom:calc(var(--h) * 1vh + 3vh);transform:none}#mc-cine .ti.haut{top:calc(var(--h) * 1vh + 4vh);transform:none}' +
    '#mc-cine .ti h2{font-family:"Lilita One",Nunito,sans-serif;font-weight:400;margin:0;font-size:calc(min(13vh,8.4vw) * var(--t,1));line-height:1;letter-spacing:.02em;color:var(--c,#fff);-webkit-text-stroke:.045em #150c22;paint-order:stroke fill;text-shadow:0 .055em 0 #150c22,0 0 .5em color-mix(in srgb,var(--c,#fff) 65%,transparent)}' +
    '#mc-cine .ti h2 i{display:inline-block;font-style:normal;white-space:pre;animation:mcL .55s both cubic-bezier(.2,1.5,.4,1);animation-delay:calc(var(--n) * 26ms)}#mc-cine .ti h2 u{display:inline-block;text-decoration:none;white-space:nowrap}' +
    '@keyframes mcL{from{opacity:0;transform:translateY(.5em) scale(1.7) rotate(6deg)}to{opacity:1;transform:none}}@keyframes mcM{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
    '#mc-cine .ti p{margin:.45em auto 0;max-width:34em;font-weight:900;font-size:clamp(17px,3.3vh,34px);line-height:1.22;text-shadow:0 2px 0 #000b,0 0 12px #000;animation:mcM .5s .45s both}#mc-cine .ti small{display:block;margin:.4em auto 0;max-width:38em;font-weight:800;font-size:clamp(15px,2.5vh,25px);color:#ffe9b0;text-shadow:0 2px 0 #000b,0 0 10px #000;animation:mcM .5s .75s both}#mc-cine .ti img{display:block;height:17vh;margin:0 auto 1vh;filter:drop-shadow(0 6px 10px #0009);animation:mcL .6s both}' +
    '#mc-cine .pa{position:absolute;right:calc(env(safe-area-inset-right,0px) + 18px);bottom:calc(var(--h) * .5vh - 19px);pointer-events:auto;border:0;border-radius:19px;height:38px;padding:0 17px;background:#ffffff26;color:#fff;font:900 16px Nunito,sans-serif;opacity:0;transition:opacity .3s;cursor:pointer}#mc-cine.on .pa{opacity:.85}#mc-cine .pa.vif{background:#ffd34d;color:#20160a;opacity:1}#mc-cine:not(.on) .pa{pointer-events:none}' +
    'body.mc-cine-on #mto,body.mc-cine-on #hud,body.mc-cine-on .tc{visibility:hidden!important;opacity:0!important}body.mc-cine-on #hud *{visibility:hidden!important}' +
    '@media (prefers-reduced-motion:reduce){#mc-cine .ti h2 i,#mc-cine .ti img{animation:mcM .3s both}}';
  function monterDom() {
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'mc-cine'; d.style.setProperty('--h', REG.BANDES); d.innerHTML = '<div class="noir"></div><div class="b h"></div><div class="b d"></div><div class="ti"></div><div class="st"></div><button class="pa" type="button">Passer ⏭</button>'; document.body.appendChild(d);
    dom = { d: d, noir: d.querySelector('.noir'), ti: d.querySelector('.ti'), st: d.querySelector('.st'), pa: d.querySelector('.pa') };
    dom.pa.addEventListener('click', function (e) { e.stopPropagation(); passer(); });
    // au clavier il faut appuyer deux fois : en plein combat on tape souvent sur Espace sans le vouloir
    addEventListener('keydown', function (e) {
      if (!S || e.repeat) return; if (e.code === 'Escape') { passer(); return; } if (e.code !== 'Space' && e.code !== 'Enter') return; e.preventDefault();
      if (S.t < .5) return; if (S.pre && horloge - S.pre < 2.6) passer(); else { S.pre = horloge; dom.pa.textContent = 'Encore Espace pour passer ⏭'; dom.pa.classList.add('vif'); }
    }, true);
  }
  function soustitre(t, qui) { if (!t) { dom.st.classList.remove('on'); return; } dom.st.textContent = ''; if (qui) { var b = document.createElement('b'); b.textContent = qui; dom.st.appendChild(b); } var s = document.createElement('span'); s.textContent = propre(t); dom.st.appendChild(s); dom.st.classList.add('on'); }
  function titre(o) {
    if (!o) { dom.ti.classList.remove('on'); return; } if (typeof o === 'string') o = { titre: o }; var d = dom.ti; d.textContent = ''; d.className = 'ti ' + (o.place || ''); d.style.setProperty('--c', hexa(o.couleur || '#ffd34d'));
    if (o.image) { var im = document.createElement('img'); im.src = o.image; im.alt = ''; d.appendChild(im); }
    var h = document.createElement('h2'), n = 0, tx = propre(o.titre); h.setAttribute('aria-label', tx); h.style.setProperty('--t', borne(17 / max(12, tx.length), .5, 1.15) * (o.taille || 1));
    tx.split(' ').forEach(function (mot, i, l) { var u = document.createElement('u'); Array.from(mot).forEach(function (c) { var e = document.createElement('i'); e.textContent = c; e.style.setProperty('--n', n++); u.appendChild(e); }); h.appendChild(u); if (i < l.length - 1) h.appendChild(document.createTextNode(' ')); }); d.appendChild(h);
    if (o.texte) { var p = document.createElement('p'); p.textContent = propre(o.texte); d.appendChild(p); } if (o.sub) { var s = document.createElement('small'); s.textContent = propre(o.sub); d.appendChild(s); } void d.offsetWidth; d.classList.add('on');
  }
  function lecture(o) { return o ? 1 + REG.LECTURE * (propre(o.titre).length * .5 + propre(o.texte).length + propre(o.sub).length) : 0; }
  // un titre sans arrêter le jeu : pour les moments qui arrivent juste après une cinématique
  var carte = null;
  function carton(o) { if (S) return; carte = { t: 0, d: max(2.2, min(6, lecture(o))) }; titre(Object.assign({ place: 'haut', taille: .62 }, o)); }

  /* =============================== jouer une cinématique =============================== */
  function vues() { var q = I.quest || (I.quest = {}); return q.cine || (q.cine = {}); }
  function vue(id) { return !!(I.quest && I.quest.cine && I.quest.cine[id]); }
  function jouer(o) {
    o = o || {}; var finir0 = function (p) { try { if (o.fin) o.fin(p); } catch (e) { erreur(e); } };
    if (!g || !REG.ACTIF || !o.plans || !o.plans.length || choix === 'non' && !o.force || o.une && o.id && vue(o.id) || I.mode === 'menu') { finir0(true); return null; }
    if (S) { if (o.priorite && !S.o.priorite) arreter(true); else { if (file.length < 3) file.push(o); else finir0(true); return null; } }
    if (o.une && o.id) vues()[o.id] = 1;
    S = { o: o, id: o.id || '', plans: o.plans.slice(), i: -1, t: 0, tp: 0, k: 0, image: Object.assign({ vig: .55, grain: .5, contr: 1.06, sat: 1.06 }, o.image), presence: 0, cam: { p: v3(0, 0, 0), l: v3(0, 0, 0), f: 50, r: 0 }, av: null, sortie: 0, hp: P.hp, mode: I.mode, nuit: 0, donnees: {}, api: API };
    S.sauve = { pos: P.pos.clone(), vel: P.vel.clone(), yaw: P.yaw, pitch: P.pitch, pose: P.model.position.clone(), rot: [P.model.rotation.x, P.model.rotation.y, P.model.rotation.z] };
    S.vehicule = P.vehicle; S.monde = o.monde || 0; if (o.ancre) { point(o.ancre, 0, P.pos); P.vel.set(0, 0, 0); }
    I.mode = 'cine'; vider(); if (g.audio.setEngine) g.audio.setEngine(null); carte = null; titre(null); soustitre('');
    document.body.classList.add('mc-cine-on'); dom.d.style.setProperty('--h', o.bandes === false ? 0 : tactile ? REG.BANDES * .8 : REG.BANDES); dom.d.classList.add('on'); dom.pa.textContent = 'Passer ⏭'; dom.pa.classList.remove('vif'); dom.pa.style.display = o.passer === false ? 'none' : '';
    if (choix === 'courtes' && !o.entiere) S.plans = S.plans.filter(function (p) { return !p.longue; });
    // les panneaux de nom et les « ! » au-dessus des gens disparaissent le temps de la scène
    S.panneaux = []; if (g.missions && g.missions.arrow) g.missions.arrow.traverse(function (x) { S.panneaux.push([x, x.layers.mask]); x.layers.mask = 0; }); if (o.panneaux !== true) g.scene.traverse(function (x) { if (x.isSprite && x.layers.mask && ('text' in x.userData || x.material.map && x.material.map.image && x.material.map.image.width > 128)) { S.panneaux.push([x, x.layers.mask]); x.layers.mask = 0; } });
    suivant(); return S;
  }
  function vider() { var n = g.input; n.keys.clear(); n.pressed.clear(); if (n.stick) n.stick = null; var m = n.mouse; m.left = m.right = m.leftPressed = m.rightPressed = false; m.dx = m.dy = m.wheel = 0; if (n.endFrame) n.endFrame(); }
  function appel(f, a, b, c) { if (f) try { return f(a, b, c); } catch (e) { erreur(e); } }
  function suivant() {
    if (S.plan) appel(S.plan.fin, S); S.i++; var p = S.plans[S.i]; if (!p) { arreter(false); return; }
    S.av = S.plan ? { p: S.cam.p.clone(), l: S.cam.l.clone(), f: S.cam.f } : null; S.plan = p; S.tp = 0; S.k = 0;
    S.duree = max(.1, p.duree || 3); if (p.titre) S.duree = max(S.duree, min(10, lecture(typeof p.titre === 'string' ? { titre: p.titre } : p.titre) + (p.titreA || 0))); if (p.texte) S.duree = max(S.duree, min(10, lecture({ texte: p.texte })));
    soustitre(p.texte, p.qui); if (!p.titre) titre(null); S.titreMis = false; if (p.monde != null) S.monde = p.monde; if (p.image_ || p.effet) Object.assign(S.image, p.effet || p.image_); appel(p.debut, S);
  }
  function passer() { if (!S || S.o.passer === false || S.t < .35) return; arreter(true); }
  function arreter(passee) {
    var s = S; if (!s) return; if (s.plan) appel(s.plan.fin, s); S = null; dernierFin = horloge;
    if (s.o.ancre) { P.pos.copy(s.sauve.pos); P.model.position.copy(s.sauve.pose); } if (!s.o.ancre && !s.vehicule) P.pos.copy(s.sauve.pos); P.yaw = s.sauve.yaw; P.pitch = s.sauve.pitch; P.hp = max(P.hp, s.hp); P.vel.set(0, 0, 0); if (s.regard) { P.yaw = s.regard[0]; P.pitch = s.regard[1]; }
    s.panneaux.forEach(function (q) { q[0].layers.mask = q[1]; });
    if (I.mode === 'cine') I.mode = 'playing'; P.invuln = max(P.invuln || 0, .5); vider(); document.body.classList.remove('mc-cine-on'); dom.d.classList.remove('on'); soustitre(''); titre(null); for (var k in REPOS) base[k] = REPOS[k]; dom.noir.style.opacity = 0; coups = coups.filter(function (c) { return !('noir' in c.v); });
    if (MCPose.v) MCPose.v = null; API.pose = null; if (passee) { fxs.slice().forEach(function (q) { q.t = max(q.t, q.d - .15); }); coup({ noir: .9 }, .45, .02); }
    try { if (s.o.fin) s.o.fin(!!passee); } catch (e) { erreur(e); }
    if (file.length && !S) { var n = file.shift(); setTimeout(function () { jouer(n); }, 60); }
  }
  var MCPose = { v: null };

  /* le temps d'une cinématique : le jeu est figé, ou il continue au ralenti (monde : 0 à 1), sans jamais toucher le joueur */
  var enPas = false;
  function pas(dt, pas0) {
    var s = S; s.t += dt; s.tp += dt; s.presence = min(1, s.t / .3);
    if (s.monde > 0) {
      var ps = P.pos.clone(), gele = !P.vehicle; vider(); I.mode = 'playing'; enPas = true; try { pas0.call(g, dt * s.monde); } finally { enPas = false; } if (S !== s) return;
      if (gele) { if (P.pos.distanceToSquared(ps) > 36) s.sauve.pos.copy(P.pos); else P.pos.copy(ps); P.vel.set(0, 0, 0); } P.hp = max(P.hp, s.hp); if (I.mode === 'playing') I.mode = 'cine'; else { var m = I.mode; arreter(true); I.mode = m; return; }
    } else pas0.call(g, dt);
    if (s.o.ancre) { P.model.position.copy(P.pos); }
    var p = s.plan; s.k = min(1, s.tp / s.duree); if (p.titre && !s.titreMis && s.tp >= (p.titreA || 0)) { s.titreMis = true; titre(p.titre); if (p.titre.son !== 0) son('boum', .7); }
    if (p.image) appel(p.image, s.k, dt, s); if (S !== s) return;
    base.noir = max(p.fonduE ? 1 - doux(0, p.fonduE, s.tp) : 0, p.fonduS ? doux(s.duree - p.fonduS, s.duree, s.tp) : 0);
    if (s.k >= 1) suivant();
  }
  function camera(dt) {
    var c = g.camera, s = S, q = s.cam, p = s.plan, reste = min(1, g.acc ? g.acc : 0), k = borne((s.tp + reste) / s.duree, 0, 1), e = (DOUX[p.doux || 'doux'] || DOUX.doux)(k), a = p.a || p.de; if (!p.de) p.de = p.a;
    // la caméra du jeu, calculée juste avant : sert de départ ou d'arrivée pour un raccord sans coupure
    camAv = { p: c.position.clone(), q: c.quaternion.clone(), f: c.fov };
    if (p.de) {
      if (typeof p.de.p === 'function' && !p.a) point(p.de.p, k, q.p); else { point(p.de.p, k, V); q.p.copy(V); point(a.p || p.de.p, k, V); q.p.lerp(V, e); }
      point(p.de.l, k, V); q.l.copy(V); point(a.l || p.de.l, k, V); q.l.lerp(V, e); var f0 = p.de.f || 50, f1 = a.f || f0; if (typeof f0 === 'function') q.f = f0(k); else q.f = f0 + (f1 - f0) * e; q.r = (p.de.r || 0) + ((a.r == null ? p.de.r || 0 : a.r) - (p.de.r || 0)) * e;
      if (p.mur) degager(q, p.mur === true ? q.l : point(p.mur, k, V2.clone()));
      if (p.raccord && s.av && s.tp < p.raccord) { var u = DOUX.doux(s.tp / p.raccord); q.p.lerpVectors(s.av.p, q.p.clone(), u); q.l.lerpVectors(s.av.l, q.l.clone(), u); q.f = s.av.f + (q.f - s.av.f) * u; }
      var m = (p.main == null ? .035 : p.main) * (doucement ? .3 : 1), t = s.t + reste, tr = (g.effects.shake || 0); tr = tr * tr * .3 * (doucement ? .2 : 1); var bas = c.up.clone();
      c.position.set(q.p.x + onde(t * .8, 1) * m + sin(t * 71) * tr, q.p.y + onde(t * .8, 2) * m + sin(t * 83 + 1) * tr, q.p.z + onde(t * .7, 3) * m + sin(t * 64 + 2) * tr);
      c.up.set(sin(q.r), cos(q.r), 0); c.lookAt(q.l); if (q.r) { V.set(0, 0, 1).applyQuaternion(c.quaternion); c.up.copy(bas); c.lookAt(q.l); c.rotateZ(q.r); } c.up.copy(bas); c.fov = portrait(q.f);
      // départ depuis la vue du joueur, arrivée dans la vue du joueur
      var w = 0; if (p.depuisJeu && s.tp < p.depuisJeu) w = 1 - DOUX.doux(s.tp / p.depuisJeu); if (p.versJeu && s.tp > s.duree - p.versJeu) w = max(w, DOUX.doux(borne((s.tp + reste - s.duree + p.versJeu) / p.versJeu, 0, 1))); if (w > 0) { c.position.lerp(camAv.p, w); c.quaternion.slerp(camAv.q, w); c.fov += (camAv.f - c.fov) * w; }
      c.updateProjectionMatrix(); c.updateMatrixWorld();
    }
    // les bras et l'arme de la vue à la première personne ne restent pas devant l'objectif
    s.cache = []; c.children.forEach(function (x) { if (x.visible) { x.visible = false; s.cache.push(x); } });
  }
  function portrait(f) { var r = innerWidth / innerHeight; return r > 1.5 ? f : min(95, 2 * Math.atan(Math.tan(f * PI / 360) * 1.6 / max(.6, r)) * 180 / PI); }
  // un mur entre la caméra et son sujet : elle se rapproche
  function degager(q, c) { V.copy(q.p).sub(c); var d = V.length(); if (d < .6) return; V.multiplyScalar(1 / d); var h = null; try { h = g.world.raycast(c, V, d); } catch (e) { } var but = h && h.t != null ? max(.9, h.t - .45) : d; S.mur = S.mur == null || but < S.mur ? but : S.mur + (but - S.mur) * .08; if (S.mur < d) q.p.copy(c).addScaledVector(V, S.mur); }

  /* =============================== le côté cinéma pendant les actions (sans couper le jeu) =============================== */
  var lent = null, dernierLent = -99, vueA = null, dernierSaut = -99, tues = [], explo = -9;
  function duo() { return !!(g.duo && (g.duo.connecte || g.duo.ami && g.duo.ami.present || g.duo.etat === 'jeu')); }
  function ralenti(v, duree, o) { if (choix === 'non' || S || duo()) return false; if (!(o && o.force) && horloge - dernierLent < REG.REPOS_RALENTI) return false; dernierLent = horloge; lent = { v: v || REG.RALENTI, d: duree || .5, t: 0 }; return true; }
  function vitesse(dt) { if (!lent) return 1; lent.t += dt; if (lent.t >= lent.d) { lent = null; return 1; } var k = lent.t / lent.d; return lent.v + (1 - lent.v) * doux(.65, 1, k); }
  function vol(dt) {
    var v = P.vehicle; if (vueA) { vueA.t += dt; var sol = !v || v !== vueA.v || (v.airT || 0) <= 0 && vueA.t > .12; if (sol || vueA.t > 1.9) vueA.fin = 1; vueA.w += ((vueA.fin ? 0 : 1) - vueA.w) * min(1, dt * (vueA.fin ? 11 : 9)); if (vueA.fin) { if (sol && !vueA.pose && v) { vueA.pose = 1; lent = null; coup({ zoom: .7, aberr: .5 }, .35); FX.onde(v.pos, { couleur: 0xe8dcc0, rayon: 6, duree: .6, force: .7 }); g.effects.addShake(.45); son('boum', .45, .8); } if (vueA.w < .02) { vueA = null; dernierSaut = horloge; } } return; }
    if (!v || !/car|buggy|sport/.test(v.kind || '') || choix === 'non' || S || duo() || horloge - dernierSaut < REG.REPOS_SAUT) return; if (!((v.airT || 0) > .34 && v.speed > 13)) return;
    // seulement pour un vrai saut : il faut du vide sous les roues
    var h = g.world.topAt(v.pos.x, v.pos.z, v.pos.y + .5, v.pos.y - 14); if (h > -900 && v.pos.y - h < 3.2 || h < -900) return;
    V.copy(v.vel).setY(0).normalize(); var c = Math.random() < .5 ? 1 : -1; vueA = { v: v, t: 0, w: 0, x: -V.z * c, z: V.x * c, ax: V.x, az: V.z }; ralenti(.42, 1.5, { force: true }); son('souffle', .8, 1); coup({ lignes: .8, vig: .5 }, 1.4, .2);
  }
  function camAction() { if (!vueA || vueA.w < .01) return; var v = vueA.v, c = g.camera, q = v.pos, w = DOUX.doux(vueA.w), t = vueA.t; V.set(q.x + vueA.x * 6.4 + vueA.ax * (3.4 - t * 2.4), q.y - .6 + t * .4, q.z + vueA.z * 6.4 + vueA.az * (3.4 - t * 2.4)); c.position.lerp(V, w); var q0 = c.quaternion.clone(); c.lookAt(V2.set(q.x, q.y + .7, q.z)); q0.slerp(c.quaternion, w); c.quaternion.copy(q0); c.fov += (46 - c.fov) * w; c.updateProjectionMatrix(); c.updateMatrixWorld(); }
  function actions() {
    K.on('enemy:headshot', function () { if (Math.random() < .5 && ralenti(.35, .42)) coup({ zoom: .5, aberr: .7 }, .5); });
    var k0 = I.kills; K.on('hud:kills', function () { if (I.kills <= k0) { k0 = I.kills; return; } k0 = I.kills; tues.push(horloge); tues = tues.filter(function (t) { return horloge - t < 1.6; }); if (tues.length >= 3 && ralenti(REG.RALENTI, .75)) { tues = []; coup({ zoom: .7, aberr: .8, lignes: .6 }, .8); son('boum', .5); } });
    K.on('miniboss:dead', function (e) { if (S) return; if (ralenti(.22, .95, { force: true })) { coup({ zoom: 1, aberr: 1, vig: .5 }, 1); chocImage(e && e.pos, .9, .9); son('boum', .8); if (e && e.pos) FX.onde(e.pos.clone().setY(e.pos.y - 1), { couleur: 0xffe0a0, rayon: 11 }); } });
    var E = g.effects, x0 = E.explosion; E.explosion = function (p, r) { var ret = x0.apply(this, arguments); try { if (choix !== 'non' && (r || 4) >= 5 && horloge - explo > 1.6) { var d = p.distanceTo(g.camera.position); if (d < 38) { explo = horloge; var f = 1 - d / 45; coup({ zoom: .55 * f, aberr: .9 * f, contr: 1.12 }, .45); chocImage(p.clone(), .7 * f, .6); } } } catch (e) { erreur(e); } return ret; };
  }

  /* =============================== branchement =============================== */
  function brancher(jeu, kit) {
    if (g) return; g = jeu; K = kit; I = K.I; P = g.player; V = v3(0, 0, 0); V2 = v3(0, 0, 0); tactile = document.documentElement.classList.contains('touch'); try { doucement = matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { }
    try { choix = localStorage.getItem(REG.CLE) || 'oui'; } catch (e) { } racine = new K.Group(); racine.name = 'mc-cine'; g.scene.add(racine); monterDom(); monterPasse();
    var step0 = g.step; g.step = function (dt) { if (enPas) return step0.call(this, dt); horloge += dt; if (S) { try { pas(dt, step0); } catch (e) { erreur(e); arreter(true); } majFx(dt); return; } var v = I.mode === 'playing' ? vitesse(dt) : 1; var r = step0.call(this, dt * v); if (I.mode === 'playing') vol(dt); if (I.mode !== 'paused') majFx(dt * v); return r; };
    var hurt0 = P.hurt; P.hurt = function () { if (S) return; return hurt0.apply(this, arguments); };
    // la caméra du jeu est calculée d'abord, puis la nôtre prend sa place juste avant le ciel et le dessin
    var enRendu = false, ciel0 = g.applySky; g.applySky = function () { if (enRendu) { enRendu = false; try { if (S) camera(); else camAction(); } catch (e) { erreur(e); if (S) arreter(true); } } return ciel0.apply(this, arguments); };
    var rendu0 = g.render; g.render = function (dt) {
      var c = g.camera, s = S; if (camAv) { c.position.copy(camAv.p); c.quaternion.copy(camAv.q); c.fov = camAv.f; camAv = null; }
      if (s) { if (P.vehicle) P.model.visible = true; else P.model.visible = s.plan.heros !== false && s.o.heros !== false; API.pose = s.plan.pose || s.o.pose || POSES.calme; }
      var fl = s && g.missions && g.missions.arrow, fv = fl && fl.visible; if (fl) fl.visible = false; // la flèche de mission
      enRendu = true; try { rendu0.call(this, dt); } finally { enRendu = false; if (fl) fl.visible = fv; if (s && s.cache) { s.cache.forEach(function (x) { x.visible = true; }); s.cache = null; } }
    };
    if (g.composer) { var cr = g.composer.render; g.composer.render = function (dt) { try { peindreImage(dt || .016); } catch (e) { erreur(e); } return cr.apply(this, arguments); }; } 
    // jamais de sauvegarde avec le joueur posé ailleurs pour un plan
    var col0 = g.saver.collect; g.saver.collect = function () { if (!S || !S.o.ancre) return col0.apply(this, arguments); var p = P.pos.clone(); P.pos.copy(S.sauve.pos); try { return col0.apply(this, arguments); } finally { P.pos.copy(p); } };
    var hud0 = g.hud.update; g.hud.update = function (dt) { if (carte) { carte.t += dt; if (carte.t > carte.d || this.popupOpen || I.mode === 'message') { carte = null; if (!S) titre(null); } } if (!S && I.mode === 'playing' && API.annonce && choix !== 'non') try { API.annonce(g.hud.popupQueue); } catch (e) { erreur(e); } return hud0.apply(this, arguments); };
    actions(); reglage(); if (window.MCCineScenes) try { window.MCCineScenes(API); } catch (e) { erreur(e); }
  }
  function reglage() {
    var c = document.querySelector('#pause .card'); if (!c) return; var b = document.createElement('button'), L = { oui: '🎬 Cinématiques : toutes', courtes: '🎬 Cinématiques : courtes', non: '🎬 Cinématiques : coupées' }; b.className = 'btn alt'; if (!L[choix]) choix = 'oui'; b.textContent = L[choix];
    b.addEventListener('click', function () { choix = choix === 'oui' ? 'courtes' : choix === 'courtes' ? 'non' : 'oui'; b.textContent = L[choix]; try { localStorage.setItem(REG.CLE, choix); } catch (e) { } }); c.appendChild(b);
  }
  // attitudes du héros, lues par heros-mouvements.js
  var POSES = {
    calme: { gun: false, tir: 0, vise: false, vx: 0, vy: 0, vz: 0, sol: true, frappe: false, creuse: false, bras: null },
    victoire: { gun: false, tir: 0, vise: false, vx: 0, vy: 0, vz: 0, sol: true, frappe: false, creuse: false, teteX: .16, bras: [{ x: .1, z: -.62, coude: 1.75, vrille: .9, doigt: 1, k: 1 }, { x: .25, z: 2.75, coude: .12, vrille: -.4, doigt: 1, k: 1 }] },
    montre: { gun: false, tir: 0, vise: false, vx: 0, vy: 0, vz: 0, sol: true, frappe: false, creuse: false, teteX: .3, bras: [{ x: 2.35, z: -.42, coude: .5, vrille: .2, doigt: .1, k: 1 }, { x: 2.35, z: .42, coude: .5, vrille: -.2, doigt: .1, k: 1 }] },
    peur: { gun: false, tir: 0, vise: false, vx: 0, vy: 0, vz: 0, sol: true, frappe: false, creuse: false, teteX: .1, bras: [{ x: 1.1, z: -.5, coude: 1.5, vrille: -.6, doigt: .1, k: 1 }, { x: 1.1, z: .5, coude: 1.5, vrille: .6, doigt: .1, k: 1 }] },
    arme: { bras: null, vx: 0, vy: 0, vz: 0, sol: true }
  };

  var API = window.MCCine = {
    REG: REG, brancher: brancher, peindre: function (dt) { peindreImage(dt); }, jouer: jouer, passer: passer, arreter: arreter, vue: vue, FX: FX, fx: FX, son: son, POSES: POSES, pose: null,
    coup: coup, flash: function (c, f, d) { flash(c, f, d); }, choc: chocImage, ralenti: ralenti, carton: carton, titre: titre, soustitre: soustitre, lecture: lecture, point: function (q, k) { return point(q, k || 0, v3(0, 0, 0)); }, DOUX: DOUX, lisse: doux,
    get enCours() { return !!S; }, get scene() { return S; }, get choix() { return choix; }, set choix(v) { choix = v; }, get jeu() { return g; }, get K() { return K; }, get I() { return I; }, get horloge() { return horloge; }, get depuis() { return horloge - dernierFin; }, get tactile() { return tactile; },
    etat: function () { return { erreurs: erreurs, id: S && S.id, plan: S && S.i, t: S && S.t, fx: fxs.length, passe: !!(passe && passe.enabled), choix: choix, file: file.length }; }
  };
})();
