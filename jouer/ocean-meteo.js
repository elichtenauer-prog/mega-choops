/* MEGA CHOOPS - La météo du monde principal (décembre 2026)
   Le temps change tout seul, doucement : grand beau, quelques nuages, ciel couvert, pluie fine, grosse averse,
   orage (éclairs AU LOIN + tonnerre), brume du matin, vent. Neige sur la glace, chaleur et vent de sable au désert,
   arc-en-ciel après la pluie, beaux levers et couchers de soleil, étoiles filantes la nuit.
   - Rien n'est changé quand la caméra est sous l'eau ou dans la Grande Fosse (game.ocean.palActive), ni dans les autres mondes.
   - Les autres fichiers lisent window.MCMeteo = { pluie, vent, orage, nuages, brume, neige, sable, eclair, ventX, ventZ, nom, icone }
     (des nombres de 0 à 1, mis à jour à chaque image). Pour essayer : MCMeteo.forcer('orage') puis MCMeteo.auto().
   - Tout est dessiné par la carte graphique : 1 maillage pour la pluie / la neige / le sable, 1 pour les éclaboussures,
     1 voile de nuages, 1 éclair, 1 arc-en-ciel, 1 étoile filante. Aucune lumière en plus, aucune allocation par image. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var sin = Math.sin, cos = Math.cos, hyp = Math.hypot, min = Math.min, max = Math.max, abs = Math.abs, bas = Math.floor, PI = Math.PI;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    ACTIF: true,               // false = plus de météo du tout (le ciel du jeu d'avant)
    DEPART: 'beau',            // le temps au début d'une nouvelle partie
    DUREE: [110, 230],         // un temps dure entre 110 et 230 secondes (multiplié par « d » de chaque temps)
    TRANSITION: 32,            // secondes pour passer doucement d'un temps au suivant
    JOUR: 1,                   // vitesse du jour et de la nuit (1 = comme le jeu : 8 minutes ; 0.5 = deux fois plus long)
    PARTICULES: 1600,          // gouttes ou flocons sur ordinateur
    PARTICULES_TEL: 600,       // ... sur téléphone et tablette
    ECLABOUSSURES: 40,         // ronds sur le sol et sur l'eau en même temps (ordinateur)
    ECLABOUSSURES_TEL: 16,
    VOLUME: 1,                 // volume de la pluie, du vent et du tonnerre (0 = muet)
    SOMBRE: 1,                 // à quel point le mauvais temps assombrit (0 = pas du tout)
    ECLAIR: [7, 17],           // un éclair toutes les 7 à 17 secondes pendant l'orage
    ECLAIR_LOIN: [170, 250],   // distance des éclairs (jamais sur le joueur)
    ARC_EN_CIEL: 85,           // secondes d'arc-en-ciel après la pluie (0 = jamais)
    FILANTE: [25, 70],         // une étoile filante toutes les 25 à 70 secondes, la nuit par ciel clair (null = jamais)
    INDICATEUR: true,          // la petite icône du temps
    // les temps : n = nuages, p = pluie, v = vent, o = orage, b = brume (de 0 à 1), d = durée (x DUREE)
    TEMPS: {
      beau:    { ico: '☀️', nom: 'Grand beau',       n: .06, p: 0,   v: .12, o: 0, b: 0, d: 1.3 },
      nuageux: { ico: '⛅', nom: 'Quelques nuages',  n: .42, p: 0,   v: .25, o: 0, b: 0, d: 1.05 },
      couvert: { ico: '☁️', nom: 'Ciel couvert',     n: .88, p: 0,   v: .3,  o: 0, b: 0, d: .65 },
      bruine:  { ico: '🌦️', nom: 'Pluie fine',       n: .85, p: .32, v: .3,  o: 0, b: 0, d: .8 },
      averse:  { ico: '🌧️', nom: 'Grosse averse',    n: 1,   p: 1,   v: .55, o: 0, b: 0, d: .8 },
      orage:   { ico: '⛈️', nom: 'Orage',            n: 1,   p: .9,  v: .85, o: 1, b: 0, d: .7 },
      brume:   { ico: '🌫️', nom: 'Brume du matin',   n: .3,  p: 0,   v: .04, o: 0, b: 1, d: .6 },
      vent:    { ico: '🍃', nom: 'Grand vent',       n: .34, p: 0,   v: 1,   o: 0, b: 0, d: .7 }
    },
    // après un temps, lequel vient ? (des poids : plus le nombre est grand, plus c'est probable). Le beau temps gagne.
    SUITE: {
      beau:    { beau: 2, nuageux: 5, vent: 1.2 },
      nuageux: { beau: 4, couvert: 4, vent: 1 },
      couvert: { nuageux: 1.5, bruine: 3, averse: 2.5 },
      bruine:  { nuageux: 3, averse: 2.5, couvert: .5 },
      averse:  { nuageux: 3, orage: 2.5, bruine: 1.5 },
      orage:   { nuageux: 3, averse: 2 },
      brume:   { beau: 4, nuageux: 1.5 },
      vent:    { beau: 3.5, nuageux: 2 }
    },                         // avec ces poids : environ 70 % de beau temps, 10 % de ciel couvert, 18 % de pluie (dont 3 % d'orage)
    BRUME_MATIN: 4.5           // poids de la brume quand le soleil se lève (0 = jamais de brume)
  };

  if (window.MCBasique) { REG.SOMBRE = .3; REG.PARTICULES = 260; REG.ECLABOUSSURES = 6; Object.keys(REG.TEMPS).forEach(function (t) { REG.TEMPS[t].n *= .5; }); }   // blocs basiques : pluie légère, ciel clair

  // ---------- ce que les autres fichiers peuvent lire ----------
  var MC = window.MCMeteo = {
    REG: REG, pluie: 0, vent: 0, orage: 0, nuages: 0, brume: 0, neige: 0, sable: 0, eclair: 0, ventX: 1, ventZ: 0, nom: REG.DEPART, icone: '☀️',
    liste: Object.keys(REG.TEMPS),
    // MCMeteo.forcer('orage') : ce temps tout de suite et il reste ; MCMeteo.forcer('orage', 60) : pendant 60 secondes ; MCMeteo.auto() : le temps reprend sa vie
    forcer: function (nom, duree) { if (!REG.TEMPS[nom]) return false; force = duree ? 0 : 1; changer(nom, duree || 1e9, true); return true; },
    auto: function () { force = 0; if (mod && mod.s) mod.s.reste = min(mod.s.reste, 20); },
    couper: function (oui) { REG.ACTIF = !oui; }
  };

  var mod, O, game, K, I, W, v, tel = false, pret = false, force = 0;
  var cur = { n: .06, p: 0, v: .12, o: 0, b: 0 };          // les valeurs du ciel en ce moment (elles glissent vers le temps voulu)
  var loc = { desert: 0, glace: 0, abri: 0, dedans: 0, fond: 0 };              // là où est le joueur : désert, glace, sous un toit (de 0 à 1)
  var T = 0, tic = 0, ventA = .6, flash = 0, flashT = 0, eclairT = 9, tonnerre = [], arcT = 0, arcA = 0, mouille = 0, filT = 40, fil = null, sousEau = false;
  var M = {};                                               // nos maillages
  var u = {};                                               // les réglages des dessins (uniforms)
  var c1, c2, c3, c4;                                       // couleurs de travail
  var son = null, gen = 0;

  function lisse(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function entre(a) { return a[0] + Math.random() * (a[1] - a[0]); }
  function vers(a, b, pas) { return a < b ? min(b, a + pas) : max(b, a - pas); }

  // ---------- le temps qui change ----------
  function changer(nom, duree, direct) {
    var t = REG.TEMPS[nom]; if (!t) { nom = 'beau'; t = REG.TEMPS.beau; }
    if (mod && mod.s) { mod.s.nom = nom; mod.s.reste = duree != null ? duree : entre(REG.DUREE) * (t.d || 1); }
    MC.nom = nom;
    if (direct) { cur.n = t.n; cur.p = t.p; cur.v = t.v; cur.o = t.o; cur.b = t.b; }
  }
  function suivant() {
    var s = REG.SUITE[mod.s.nom] || REG.SUITE.beau, tot = 0, k, r, dt = I.dayT == null ? .3 : I.dayT;
    var matin = dt > .2 && dt < .31 && (mod.s.nom === 'beau' || mod.s.nom === 'nuageux') ? REG.BRUME_MATIN : 0;
    for (k in s) if (REG.TEMPS[k]) tot += s[k]; tot += matin; r = Math.random() * tot;
    if (matin && (r -= matin) < 0) return 'brume';
    for (k in s) if (REG.TEMPS[k] && (r -= s[k]) < 0) return k;
    return 'beau';
  }
  function boss() { var b = game.enemies && game.enemies.boss; return !!(b && !b.dead); }

  // ---------- les maillages ----------
  function construire() {
    var Shader = game.skyMat.constructor, N = tel ? REG.PARTICULES_TEL : REG.PARTICULES, i, j, g, pos, coin, idx, m;
    c1 = new K.Couleur(); c2 = new K.Couleur(); c3 = new K.Couleur(); c4 = new K.Couleur();

    // --- la pluie, la neige, le sable : N petits traits qui tombent dans une boîte autour de la caméra, recyclés par la carte graphique
    pos = new Float32Array(N * 12); coin = new Float32Array(N * 8); idx = [];
    var rnd = OC.outils.hasard(4242);
    for (i = 0; i < N; i++) {
      var a = rnd(), b = rnd(), c = rnd();
      for (j = 0; j < 4; j++) { pos[i * 12 + j * 3] = a; pos[i * 12 + j * 3 + 1] = b; pos[i * 12 + j * 3 + 2] = c; coin[i * 8 + j * 2] = j & 1 ? 1 : -1; coin[i * 8 + j * 2 + 1] = j & 2 ? 1 : 0; }
      idx.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    }
    g = new K.Geo(); g.setAttribute('position', new K.Attr(pos, 3)); g.setAttribute('coin', new K.Attr(coin, 2)); g.setIndex(idx);
    u.p = { uCam: { value: new K.V3() }, uOff: { value: new K.V3() }, uBox: { value: new K.V3(tel ? 32 : 40, tel ? 22 : 26, tel ? 32 : 40) }, uDir: { value: new K.V3(0, -1, 0) }, uLong: { value: .8 }, uLarg: { value: .03 }, uCol: { value: new K.Couleur(0xcfe4f5) }, uAlpha: { value: 0 }, uAbri: { value: 0 }, uDanse: { value: 0 }, uT: { value: 0 }, uBas: { value: -99 } };
    m = new Shader({
      uniforms: u.p, transparent: true, depthWrite: false, fog: false, side: 2,
      vertexShader: 'attribute vec2 coin; uniform vec3 uCam; uniform vec3 uOff; uniform vec3 uBox; uniform vec3 uDir; uniform float uLong; uniform float uLarg; uniform float uAlpha; uniform float uAbri; uniform float uDanse; uniform float uT; uniform float uBas; varying float vA; varying vec2 vC;\n' +
        'void main(){ vec3 p = position * uBox + uOff; p.x += sin(uT * 1.3 + position.y * 40.0) * uDanse; p.z += cos(uT * 1.1 + position.x * 37.0) * uDanse;\n' +
        ' vec3 r = mod(p - uCam, uBox) - uBox * 0.5; vec3 w = uCam + r; float dh = length(r.xz); float d = length(w - cameraPosition);\n' +
        ' vA = uAlpha * (1.0 - smoothstep(0.72, 1.0, dh / (uBox.x * 0.5))) * smoothstep(0.8, 3.6, d) * (0.65 + 0.35 * fract(position.z * 57.0));\n' +
        ' if (uAbri > 0.0) vA *= smoothstep(uAbri, uAbri + 2.5, dh); if (w.y < uBas) vA = 0.0;\n' +
        ' vec3 cote = normalize(cross(uDir, w - cameraPosition)); w += -uDir * uLong * coin.y + cote * uLarg * coin.x; vC = coin;\n' +
        ' gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }',
      fragmentShader: 'uniform vec3 uCol; varying float vA; varying vec2 vC; void main(){ float a = vA * (1.0 - abs(vC.x) * 0.5); if (a < 0.01) discard; gl_FragColor = vec4(uCol, a); }'
    });
    M.p = new K.Mesh(g, m); M.p.frustumCulled = false; M.p.renderOrder = 4; M.p.visible = false; M.N = N; O.racine.add(M.p);

    // --- les éclaboussures au sol et les ronds sur l'eau : quelques petits carrés posés à plat, qui grandissent et s'effacent
    var NE = tel ? REG.ECLABOUSSURES_TEL : REG.ECLABOUSSURES; pos = new Float32Array(NE * 12); coin = new Float32Array(NE * 8); var ne = new Float32Array(NE * 8); idx = [];
    for (i = 0; i < NE; i++) { for (j = 0; j < 4; j++) { coin[i * 8 + j * 2] = j & 1 ? 1 : -1; coin[i * 8 + j * 2 + 1] = j & 2 ? 1 : -1; ne[i * 8 + j * 2] = -99; pos[i * 12 + j * 3 + 1] = -500; } idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); }
    g = new K.Geo(); g.setAttribute('position', new K.Attr(pos, 3)); g.setAttribute('coin', new K.Attr(coin, 2)); g.setAttribute('ne', new K.Attr(ne, 2)); g.setIndex(idx);
    u.e = { uT: { value: 0 }, uCol: { value: new K.Couleur(0xe6f4ff) }, uAlpha: { value: .6 } };
    m = new Shader({
      uniforms: u.e, transparent: true, depthWrite: false, fog: false, side: 2,
      vertexShader: 'attribute vec2 coin; attribute vec2 ne; uniform float uT; varying vec2 vC; varying float vAge;\n' +
        'void main(){ float vie = mix(0.38, 1.25, ne.y); vAge = (uT - ne.x) / vie; float t = clamp(vAge, 0.0, 1.0); float s = mix(mix(0.06, 0.26, t), mix(0.1, 0.85, t), ne.y);\n' +
        ' vC = coin; gl_Position = projectionMatrix * viewMatrix * vec4(position + vec3(coin.x * s, 0.0, coin.y * s), 1.0); }',
      fragmentShader: 'uniform vec3 uCol; uniform float uAlpha; varying vec2 vC; varying float vAge; void main(){ if (vAge > 1.0 || vAge < 0.0) discard; float r = length(vC); float k = smoothstep(0.5, 0.74, r) * (1.0 - smoothstep(0.86, 1.0, r)); float a = k * (1.0 - vAge) * uAlpha; if (a < 0.01) discard; gl_FragColor = vec4(uCol, a); }'
    });
    M.e = new K.Mesh(g, m); M.e.frustumCulled = false; M.e.renderOrder = 3; M.e.visible = false; M.NE = NE; M.ei = 0; M.eAcc = 0; O.racine.add(M.e);

    // --- le voile de nuages : une coupole au-dessus de la caméra, dessinée avec un bruit (plus ou moins couverte)
    u.n = { uOff: { value: new K.V3() }, uCouv: { value: 0 }, uA: { value: new K.Couleur(0xffffff) }, uB: { value: new K.Couleur(0x8792a0) }, uAlpha: { value: 1 } };
    m = new Shader({
      uniforms: u.n, transparent: true, depthWrite: false, fog: false, side: 1,
      vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'precision highp float; uniform vec3 uOff; uniform float uCouv; uniform vec3 uA; uniform vec3 uB; uniform float uAlpha; varying vec3 vP;\n' +
        'float h(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\n' +
        'float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }\n' +
        'void main(){ vec3 d = normalize(vP); if (d.y < 0.015 || uCouv < 0.01) discard; vec2 q = d.xz / (d.y + 0.14) * 1.15 + uOff.xz;\n' +
        ' float f = n(q) * 0.56 + n(q * 2.3 + 7.0 - uOff.xz * 0.6) * 0.29 + n(q * 5.3 + 3.0) * 0.15; float th = mix(0.80, 0.16, uCouv);\n' +
        ' float k = smoothstep(th, th + 0.2, f); float s = smoothstep(th + 0.04, th + 0.5, f);\n' +
        ' float a = k * uAlpha * smoothstep(0.015, 0.17, d.y); if (a < 0.01) discard; gl_FragColor = vec4(mix(uA, uB, s), a); }'
    });
    M.n = new K.Mesh(new K.Sphere(300, 20, 10), m); M.n.frustumCulled = false; M.n.renderOrder = -.5; M.n.visible = false; O.racine.add(M.n);

    // --- l'éclair : un zigzag blanc, très loin
    var L = [], x = 0, y = 150, lg = 3.4;
    while (y > 0) { var h = 12 + rnd() * 14, nx = x + (rnd() - .5) * 26; L.push([lg, h + 2, 1.5, (x + nx) / 2, y - h / 2, 0, 0xffffff, 0, 0, Math.atan2(nx - x, h)]); if (y < 110 && y > 50 && rnd() < .5) L.push([2.4, 30, 1, nx + 9, y - h - 12, 0, 0xeaf2ff, 0, 0, -.7]); x = nx; y -= h; lg = max(1.8, lg - .2); }
    M.z = new K.Group(); K.Ln(M.z, L); M.z.traverse(function (o) { if (o.material) { o.material = new K.Basic({ color: 0xffffff, transparent: true, opacity: 1, fog: false, depthWrite: false }); o.material.color.setRGB(2.6, 2.7, 3.2); M.zm = o.material; o.frustumCulled = false; } });
    M.z.visible = false; O.racine.add(M.z);

    // --- l'arc-en-ciel : un demi-anneau transparent, toujours à l'opposé du soleil
    pos = []; var uv = []; idx = []; var SEG = 40, R0 = 104, R1 = 122;
    for (i = 0; i <= SEG; i++) { var an = PI * i / SEG; pos.push(cos(an) * R0, sin(an) * R0, 0, cos(an) * R1, sin(an) * R1, 0); uv.push(0, i / SEG, 1, i / SEG); if (i < SEG) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); }
    g = new K.Geo(); g.setAttribute('position', new K.Attr(pos, 3)); g.setAttribute('uv', new K.Attr(uv, 2)); g.setIndex(idx);
    u.a = { uAlpha: { value: 0 } };
    m = new Shader({
      uniforms: u.a, transparent: true, depthWrite: false, fog: false, side: 2,
      vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uAlpha; varying vec2 vU; void main(){ float hh = (1.0 - vU.x) * 0.78; vec3 c = clamp(abs(mod(hh * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); c = c * c * 0.9 + 0.1;\n' +
        ' float a = uAlpha * pow(sin(vU.x * 3.14159), 0.7) * smoothstep(0.0, 0.16, vU.y) * smoothstep(1.0, 0.84, vU.y); if (a < 0.004) discard; gl_FragColor = vec4(c, a); }'
    });
    M.a = new K.Mesh(g, m); M.a.frustumCulled = false; M.a.renderOrder = -.4; M.a.visible = false; O.racine.add(M.a);

    // --- l'étoile filante : un petit trait clair qui traverse le ciel
    M.f = new K.Mesh(new K.Box(1.2, 1.2, 1), new K.Basic({ color: 0xfff6d8, transparent: true, opacity: 0, fog: false, depthWrite: false })); M.f.material.color.setRGB(3, 2.8, 2.3); M.f.frustumCulled = false; M.f.visible = false; O.racine.add(M.f);
    fil = { t: 9, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  }

  // ---------- l'icône ----------
  function dom() {
    if (typeof document === 'undefined' || !REG.INDICATEUR) return;
    var st = document.createElement('style');
    st.textContent = '#mto{position:fixed;left:16px;top:70px;z-index:6;pointer-events:none;font-size:22px;line-height:1;padding:5px 6px;border-radius:12px;background:rgba(12,22,44,.38);opacity:0;transition:opacity .5s}#mto.vu{opacity:.92}@media(max-height:480px){#mto{font-size:17px;padding:3px 4px;top:46px;left:10px}}';
    document.head.appendChild(st);
    M.ico = document.createElement('div'); M.ico.id = 'mto'; document.body.appendChild(M.ico); M.icoTxt = ''; M.icoVu = false;
  }
  // sur écran tactile, le coin en haut à gauche est pris par les boutons : l'icône se range à droite du compteur de pièces
  function placer() {
    var b = document.getElementById('bq-or'), tc = document.getElementById('tc'), st = M.ico.style, r = tc && tc.offsetWidth > 0 && b && b.offsetWidth > 0 ? b.getBoundingClientRect() : null;
    if (r && r.left < window.innerWidth / 2) { st.left = Math.round(r.right + 8) + 'px'; st.top = Math.round(r.top + r.height / 2 - 13) + 'px'; }
    else if (st.left) { st.left = ''; st.top = ''; }
  }
  function icone(vu) {
    if (!M.ico) return;
    if (vu && !(I.time < M.icoT)) { M.icoT = I.time + 2; placer(); }
    var t = REG.TEMPS[MC.nom] || REG.TEMPS.beau, ic = t.ico, nuit = (game.night || 0) > .6;
    if (MC.neige > .3 && cur.p > .15) ic = '🌨️'; else if (MC.sable > .35) ic = '🏜️'; else if (loc.desert > .6 && t.p > 0) ic = nuit ? '🌙' : '☀️'; else if (nuit && MC.nom === 'beau') ic = '🌙'; else if (nuit && MC.nom === 'nuageux') ic = '☁️';
    MC.icone = ic;
    if (ic !== M.icoTxt) { M.icoTxt = ic; M.ico.textContent = ic; M.ico.title = t.nom; }
    if (vu !== M.icoVu) { M.icoVu = vu; M.ico.className = vu ? 'vu' : ''; }
  }

  // ---------- les sons : la pluie et le vent (un bruit fabriqué, très doux), le tonnerre (celui du jeu) ----------
  function sons(pluie, vent) {
    var a = game.audio; if (!a || !a.ctx || !REG.VOLUME) return;
    if (!son) {
      try {
        var c = a.ctx, n = c.sampleRate * 2, buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0), i, sortie = a.sfxBus || a.master; if (!sortie) return;
        for (i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; for (i = 0; i < 2000; i++) { var k = i / 2000; d[i] = d[i] * k + d[n - 2000 + i] * (1 - k); }
        var mk = function (type, f, q) { var s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = buf; s.loop = true; fl.type = type; fl.frequency.value = f; fl.Q.value = q; g.gain.value = 0; s.connect(fl); fl.connect(g); g.connect(sortie); s.start(); return { g: g, f: fl, v: 0 }; };
        son = { c: c, pluie: mk('bandpass', 2600, .45), vent: mk('lowpass', 380, 1.6) }; son.vent.f.frequency.value = 380;
      } catch (e) { son = { mort: true }; }
    }
    if (son.mort) return;
    var t = son.c.currentTime;
    if (abs(pluie - son.pluie.v) > .004) { son.pluie.v = pluie; son.pluie.g.gain.setTargetAtTime(pluie, t, .25); }
    if (abs(vent - son.vent.v) > .004) { son.vent.v = vent; son.vent.g.gain.setTargetAtTime(vent, t, .4); }
    if (vent > .01 && tic % 20 === 0) son.vent.f.frequency.setTargetAtTime(300 + 220 * (.5 + .5 * sin(T * .7)) + 120 * sin(T * 1.9), t, .5);
  }

  // ---------- un éclair, au loin ----------
  function eclair() {
    var cam = game.camera.position, pl = game.player, a = (pl.vehicle && pl.vehicle.yaw != null ? pl.vehicle.yaw : pl.yaw) + (Math.random() - .5) * 2.3, d = entre(REG.ECLAIR_LOIN);
    var x = cam.x - sin(a) * d, z = cam.z - cos(a) * d;
    M.z.position.set(x, 26 + Math.random() * 12, z); M.z.rotation.y = Math.atan2(cam.x - x, cam.z - z); M.z.scale.set(Math.random() < .5 ? 1 : -1, .85 + Math.random() * .4, 1);
    flashT = .0001; MC.dernierEclair = { x: x, z: z, d: d };
    tonnerre.push(T + .5 + d / 160 + Math.random() * .6);
  }

  // ---------- chaque image de jeu (monde principal seulement) : le temps avance ----------
  function update(dt) {
    var s = mod.s, t, k, pl = game.player, p = pl.pos;
    T += dt; tic++;
    if (!REG.ACTIF) { cur.p = vers(cur.p, 0, dt); cur.n = vers(cur.n, 0, dt); cur.v = vers(cur.v, .1, dt); cur.o = 0; cur.b = vers(cur.b, 0, dt); }
    else {
      if (I.mode === 'playing') s.reste -= dt;
      if (boss()) { t = REG.TEMPS[s.nom]; if (t && (t.p > 0 || t.o > 0 || t.b > 0 || t.n > .6)) { changer('nuageux', 60); force = 0; } if (s.reste < 20) s.reste = 20; }   // pas de mauvais temps pendant un combat de boss
      if (s.reste <= 0) changer(force ? s.nom : suivant());
      t = REG.TEMPS[s.nom] || REG.TEMPS.beau; k = dt / max(2, REG.TRANSITION) * (boss() ? 5 : 1);
      cur.n = vers(cur.n, t.n, k); cur.v = vers(cur.v, t.v, k); cur.b = vers(cur.b, t.b, k * 1.3);
      cur.p = vers(cur.p, t.p * lisse((cur.n - .5) / .3), k * 1.4);       // la pluie attend les nuages
      cur.o = vers(cur.o, cur.p > .55 ? t.o : 0, k * 1.5);
    }
    if (REG.JOUR !== 1 && I.mode === 'playing') { var dT = (I.dayT == null ? .3 : I.dayT) + dt / 480 * (REG.JOUR - 1) * (sin(((I.dayT || .3) - .25) * PI * 2) < -.12 ? 2.6 : 1); I.dayT = ((dT % 1) + 1) % 1; }

    // là où est le joueur : désert, glace, sous un toit (regardé quelques fois par seconde, pas à chaque image)
    if (tic % 12 === 0) {
      var D = OC.REG.DESERT, dd = hyp(p.x - D.x, p.z - D.z), des = 1 - lisse((dd - D.r + 25) / 45), gl = 0, px = bas(p.x), pz = bas(p.z), y, id, i, n = 0;
      if (des > 0 && p.y > 60) des = 0;
      var toits = 0;
      for (i = 0; i < 5; i++) { var ox = i === 1 ? 5 : i === 2 ? -5 : 0, oz = i === 3 ? 5 : i === 4 ? -5 : 0; if (W.topAt(px + ox, pz + oz, p.y + 34, p.y + 2.6) > 0) toits++; y = W.topAt(px + ox, pz + oz, p.y + 3, p.y - 26); if (y < 0) continue; id = W.get(px + ox, y, pz + oz); n++; if (id === v.SNOW || id === v.ICE || id === v.ICEBRICK) gl++; }
      gl = n ? gl / n : 0;
      var isl = game.meta && game.meta.islands, giv = null; if (isl) for (i = 0; i < isl.length; i++) if (isl[i].id === 'givre') giv = isl[i];
      if (giv && p.y > 46 && hyp(p.x - giv.x, p.z - giv.z) < giv.r + 16) gl = max(gl, 1);
      loc.desertC = des; loc.glaceC = gl > .35 ? 1 : 0;
      y = W.topAt(px, pz, p.y + 34, p.y + 2.6); loc.abriC = y > 0 ? 1 : 0; loc.dedansC = toits >= 5 ? 1 : 0; loc.fondC = p.y < OC.MER - 2.5 ? 1 : 0;   // dedans = un toit partout autour (maison, pyramide) ; fond = plus bas que la mer (grotte, dôme sous l'eau)
    }
    loc.desert = vers(loc.desert, loc.desertC || 0, dt * .5); loc.glace = vers(loc.glace, loc.glaceC || 0, dt * .4); loc.abri = vers(loc.abri, loc.abriC || 0, dt * 2.5); loc.dedans = vers(loc.dedans, loc.dedansC || 0, dt * 1.5); loc.fond = vers(loc.fond, loc.fondC || 0, dt * 1.5);

    // ce que les autres lisent
    ventA += dt * .012 * sin(T * .05 + 1); MC.ventX = sin(ventA); MC.ventZ = cos(ventA);
    var sec = 1 - loc.desert;
    MC.neige = loc.glace * max(cur.p, lisse((cur.n - .55) / .3) * .3) * sec;
    MC.pluie = cur.p * sec * (1 - loc.glace); MC.orage = cur.o * sec; MC.nuages = cur.n * (1 - .5 * loc.desert); MC.brume = cur.b * sec; MC.vent = cur.v;
    MC.sable = loc.desert * lisse((cur.v - .42) / .4);
    MC.chaleur = loc.desert * (1 - cur.n * .5);

    // l'herbe bouge plus quand il y a du vent
    if (game.windUniform) game.windUniform.value += dt * cur.v * 1.6;

    // l'orage : des éclairs au loin, puis le tonnerre
    if (MC.orage > .5 && !sousEau && I.mode === 'playing') { eclairT -= dt; if (eclairT <= 0) { eclairT = entre(REG.ECLAIR); eclair(); } }
    if (flashT > 0) { flashT += dt; var f = flashT; flash = f < .09 ? 1 : f < .16 ? .25 : f < .26 ? .85 : max(0, 1 - (f - .26) / .45) * .6; if (f > .75) { flashT = 0; flash = 0; } }
    if (tonnerre.length && T > tonnerre[0]) { tonnerre.shift(); if (!sousEau) O.son('thunder', { vol: .55 * REG.VOLUME * (loc.abri ? .7 : 1), pitch: .8 + Math.random() * .3 }); }
    MC.eclair = flash;

    // l'arc-en-ciel : quand la pluie s'arrête et qu'il fait jour
    if (MC.pluie > .25) mouille = 1;
    else if (mouille && MC.pluie < .04 && cur.p < .04) { mouille = 0; if (REG.ARC_EN_CIEL && (game.night || 0) < .2) arcT = REG.ARC_EN_CIEL; }
    if (arcT > 0) arcT -= dt;

    // les éclaboussures et les ronds sur l'eau
    eclabousser(dt, p);

    // les étoiles filantes
    if (REG.FILANTE && (game.night || 0) > .75 && cur.n < .5 && !sousEau) {
      filT -= dt;
      if (filT <= 0) {
        filT = entre(REG.FILANTE); var cam = game.camera.position, az = pl.yaw + (Math.random() - .5) * 2.4, el = .45 + Math.random() * .5, r = 240, ta = az + (Math.random() < .5 ? 1.2 : -1.2);
        fil.x = -sin(az) * cos(el) * r; fil.y = sin(el) * r; fil.z = -cos(az) * cos(el) * r; fil.vx = -sin(ta) * 150; fil.vy = -45 - Math.random() * 40; fil.vz = -cos(ta) * 150; fil.t = 0; void cam;
      }
    }
    if (fil.t < 1) fil.t += dt / .85;
  }

  function eclabousser(dt, p) {
    if (MC.pluie < .05 || sousEau || loc.fond > .5) return;
    var g = M.e.geometry, P = g.attributes.position.array, E = g.attributes.ne.array, n, i, j, x, z, y, eau, a, r, cam = game.camera.position, pl = game.player, yaw = pl.vehicle && pl.vehicle.yaw != null ? pl.vehicle.yaw : pl.yaw;
    M.eAcc += dt * MC.pluie * M.NE * 1.6; n = min(4, bas(M.eAcc)); if (!n) return; M.eAcc -= n;
    while (n-- > 0) {
      a = yaw + (Math.random() - .5) * 2.6; r = 1.5 + Math.random() * Math.random() * 20; x = cam.x - sin(a) * r; z = cam.z - cos(a) * r;
      eau = OC.eau(x, OC.MER - .2, z) && !W.solid(x, OC.MER + .3, z);
      if (eau) y = OC.MER + .05; else { y = W.topAt(x, z, p.y + 7, p.y - 9); if (y < 0) continue; if (W.topAt(x, z, y + 30, y + 3) > 0) continue; y += 1.04; }
      i = M.ei; M.ei = (M.ei + 1) % M.NE;
      for (j = 0; j < 4; j++) { P[i * 12 + j * 3] = x; P[i * 12 + j * 3 + 1] = y; P[i * 12 + j * 3 + 2] = z; E[i * 8 + j * 2] = T; E[i * 8 + j * 2 + 1] = eau ? 1 : 0; }
    }
    g.attributes.position.needsUpdate = true; g.attributes.ne.needsUpdate = true;
  }

  // ---------- après le ciel du jeu (à chaque image, dans tous les mondes) : nos couleurs et nos dessins ----------
  function ciel() {
    var iles = I.world === 'iles', cam = game.camera.position, S = game.scene, fog = S.fog, U = game.skyMat.uniforms, dt = min(.1, max(0, I.time - (M.t0 == null ? I.time : M.t0))); M.t0 = I.time;
    var actif = iles && pret && !O.palActive && !O.dansFosse && (REG.ACTIF || cur.n > .01 || cur.p > .01 || cur.b > .01); sousEau = iles && !!(O.palActive || O.dansFosse);
    var jeu = I.mode === 'playing';
    if (!pret) return;
    if (!actif) {   // sous l'eau, dans la Fosse, dans un autre monde : rien de nous
      M.p.visible = M.e.visible = M.n.visible = M.z.visible = M.a.visible = M.f.visible = false;
      sons(iles && jeu ? MC.pluie * .02 * REG.VOLUME : 0, 0); icone(iles && jeu && !O.dansFosse && REG.ACTIF); return;
    }
    var nuit = game.night || 0, jour = 1 - nuit, dT = I.dayT == null ? .3 : I.dayT, h = sin((dT - .25) * PI * 2), q = (h + .04) / .18, crep = Math.exp(-q * q) * (1 - nuit * .6);
    var couv = lisse((MC.nuages - .3) / .6), pluie = max(MC.pluie, MC.neige * .5), fo = REG.SOMBRE, top = U.top.value, bot = U.bottom.value, sombre = 1 - .82 * nuit;

    // 1. lever et coucher de soleil : des teintes chaudes (moins quand le ciel est couvert)
    var cr = crep * (1 - couv * .75);
    if (cr > .01) { bot.lerp(c1.set(0xff9450), .5 * cr); top.lerp(c1.set(0x6a58b0), .36 * cr); fog.color.lerp(c1.set(0xffb27c), .26 * cr); game.sun.color.lerp(c1.set(0xff8c4a), .35 * cr); }

    // 2. le désert : chaleur dorée, et le vent de sable
    var ch = (MC.chaleur || 0) * jour;
    if (ch > .01) { game.sun.color.lerp(c1.set(0xffd27a), .4 * ch); bot.lerp(c1.set(0xf4deb0), .3 * ch); fog.color.lerp(c1.set(0xecd9ae), .3 * ch); game.renderer.toneMappingExposure *= 1 + .05 * ch; }
    if (MC.sable > .01) { var sa = MC.sable; c1.set(0xd9bd88).multiplyScalar(sombre); fog.color.lerp(c1, .75 * sa); bot.lerp(c1, .6 * sa); top.lerp(c1, .3 * sa); fog.far += (78 - fog.far) * .78 * sa; fog.near *= 1 - .75 * sa; game.sun.intensity *= 1 - .25 * sa; }

    // 3. les nuages, la pluie, l'orage : le ciel devient gris, la lumière baisse un peu, le brouillard se rapproche
    if (couv > .01 || pluie > .01) {
      var gr = couv * .86 * fo, noir = 1 - (.3 * pluie + .2 * MC.orage) * fo;
      top.lerp(c1.set(0x66758a).multiplyScalar(sombre), gr).multiplyScalar(noir); bot.lerp(c2.set(0xa3afba).multiplyScalar(sombre), gr).multiplyScalar(noir); fog.color.lerp(c2, gr * .9).multiplyScalar(noir);
      fog.far *= 1 - (.14 * couv + .4 * pluie) * fo; fog.near *= 1 - .5 * pluie * fo;
      game.sun.intensity *= 1 - (.55 * couv + .2 * pluie) * fo; game.sun.color.lerp(c1.set(0xcfd6de), couv * .6);
      game.hemi.intensity *= 1 - (.12 * couv + .13 * pluie + .06 * MC.orage) * fo; game.hemi.color.lerp(c1.set(0xb4bfcc), couv * .5);
      if (game.stars) game.stars.material.opacity *= 1 - couv;
      if (game.clouds) game.clouds.material.color.multiplyScalar(1 - .42 * couv * fo);
    }
    if (MC.neige > .01) { fog.color.lerp(c1.set(0xe8f0f8).multiplyScalar(sombre), .35 * MC.neige); }

    // 4. la brume du matin : blanche, douce, tout près
    if (MC.brume > .01) { var br = MC.brume; c1.set(0xe6edf2).multiplyScalar(1 - .7 * nuit); c1.lerp(c3.set(0xffd9b0), .35 * crep); fog.color.lerp(c1, .85 * br); bot.lerp(c1, .8 * br); top.lerp(c1, .35 * br); fog.far += (62 - fog.far) * .85 * br; fog.near *= 1 - .96 * br; game.sun.intensity *= 1 - .3 * br; }

    // 5. l'éclair : le ciel s'allume d'un coup (un simple flash de la lumière du ciel, pas de lumière en plus)
    if (flash > 0) { c1.set(0xdfe8ff); game.hemi.intensity += flash * 1.5; top.lerp(c1, flash * .6); bot.lerp(c1, flash * .6); fog.color.lerp(c1, flash * .45); }
    M.z.visible = flashT > 0 && flash > .2; if (M.z.visible) M.zm.opacity = min(1, flash * 1.2);

    // par ciel dégagé, les nuages dessinés par Blocs HD se font plus rares
    if (U.uNua) U.uNua.value *= .5 + .5 * lisse(MC.nuages / .4);
    var hd = game.hd && game.hd.U; if (hd && hd.uCielH) { hd.uCielH.value.copy(top); hd.uCielB.value.copy(bot); if (hd.uSolC) hd.uSolC.value.copy(game.sun.color).multiplyScalar(game.sun.intensity); }

    // 6. le voile de nuages
    var nu = M.n, un = u.n;
    nu.visible = MC.nuages > .03 && MC.brume < .9;
    if (nu.visible) {
      nu.position.copy(cam); un.uCouv.value = MC.nuages; un.uAlpha.value = (1 - MC.brume * .8) * (1 - MC.sable * .6);
      un.uOff.value.x += MC.ventX * dt * (.004 + .03 * MC.vent); un.uOff.value.z += MC.ventZ * dt * (.004 + .03 * MC.vent);
      var lum = (1 - .86 * nuit) * (1 - .3 * pluie * fo - .12 * couv * fo) + flash * .5;
      un.uA.value.set(0xffffff).lerp(c1.set(0xffc49a), .55 * crep).multiplyScalar(lum);
      un.uB.value.set(0x8a95a4).lerp(c1.set(0x555f70), couv * .5 + pluie * .4).lerp(c3.set(0xc9788a), .4 * crep * (1 - couv)).multiplyScalar(lum);
    }

    // 7. la pluie, la neige ou le sable qui vole
    var up = u.p, mode = MC.sable > .08 && MC.sable > MC.pluie ? 2 : MC.neige > MC.pluie ? 1 : 0, force2 = mode === 2 ? MC.sable : mode === 1 ? MC.neige : MC.pluie, vx, vy, vz, l;
    force2 *= 1 - loc.fond; M.p.visible = force2 > .02;
    if (M.p.visible) {
      if (mode === 0) { vx = MC.ventX * 7 * MC.vent; vy = -19 - 6 * MC.pluie; vz = MC.ventZ * 7 * MC.vent; up.uLong.value = .45 + .6 * MC.pluie; up.uLarg.value = .017; up.uCol.value.set(0xcfe2f4).multiplyScalar(1 - .55 * nuit + flash); up.uAlpha.value = .42 + .16 * MC.pluie; up.uDanse.value = 0; }
      else if (mode === 1) { vx = MC.ventX * (1 + 4 * MC.vent); vy = -2.3; vz = MC.ventZ * (1 + 4 * MC.vent); up.uLong.value = .12; up.uLarg.value = .06; up.uCol.value.set(0xffffff).multiplyScalar(1 - .45 * nuit); up.uAlpha.value = .92; up.uDanse.value = .45; }
      else { vx = MC.ventX * 13; vy = -.7; vz = MC.ventZ * 13; up.uLong.value = .55; up.uLarg.value = .035; up.uCol.value.set(0xe6c98f).multiplyScalar(1 - .6 * nuit); up.uAlpha.value = .5; up.uDanse.value = .25; }
      l = hyp(vx, vy, vz) || 1; up.uDir.value.set(vx / l, vy / l, vz / l);
      var B = up.uBox.value, of = up.uOff.value; of.x = (((of.x + vx * dt) % B.x) + B.x) % B.x; of.y = (((of.y + vy * dt) % B.y) + B.y) % B.y; of.z = (((of.z + vz * dt) % B.z) + B.z) % B.z;
      up.uCam.value.copy(cam); up.uT.value = T % 628.318; up.uAbri.value = loc.dedans > .5 ? 10 : loc.abri > .5 ? 4.5 : 0;
      M.p.geometry.setDrawRange(0, 6 * max(8, bas(M.N * min(1, force2 * (mode === 1 ? 1.3 : 1.05)))));
    }
    M.e.visible = MC.pluie > .03 || (T - (M.eFin || 0)) < 1.3; if (MC.pluie > .03) M.eFin = T; u.e.uT.value = T; u.e.uAlpha.value = .62 * (1 - .5 * nuit);

    // 8. l'arc-en-ciel
    var aa = arcT > 0 ? min(1, arcT / 10, (REG.ARC_EN_CIEL - arcT) / 8) * jour * (1 - couv * .5) * (1 - MC.brume) : 0; arcA = aa;
    M.a.visible = aa > .01;
    if (M.a.visible) { var sd = game.sunDir, sl = hyp(sd.x, sd.z) || 1, ax = cam.x - sd.x / sl * 255, az2 = cam.z - sd.z / sl * 255; M.a.position.set(ax, 14, az2); M.a.rotation.y = Math.atan2(cam.x - ax, cam.z - az2); u.a.uAlpha.value = aa * .72; }

    // 9. l'étoile filante
    M.f.visible = fil.t < 1 && nuit > .5;
    if (M.f.visible) { var ft = fil.t * .85, fx = cam.x + fil.x + fil.vx * ft, fy = cam.y + fil.y + fil.vy * ft, fz = cam.z + fil.z + fil.vz * ft; M.f.position.set(fx, fy, fz); M.f.lookAt(fx + fil.vx, fy + fil.vy, fz + fil.vz); M.f.scale.set(1, 1, 16 + 26 * sin(fil.t * PI)); M.f.material.opacity = sin(fil.t * PI) * .95; }

    // 10. les sons et l'icône
    var vol = jeu ? REG.VOLUME : 0;
    var etouffe = (loc.abri > .5 ? .6 : 1) * (1 - .5 * max(loc.dedans, loc.fond));
    sons(vol * (MC.pluie * .15 + MC.sable * .03) * etouffe, vol * (lisse((MC.vent - .3) / .7) * .09 + MC.sable * .05) * etouffe);
    icone(jeu);
  }

  // notre habillage du ciel doit passer en DERNIER (après Blocs HD et le socle) : on se remet au-dessus si quelqu'un d'autre s'est ajouté
  function habiller() {
    var avant = game.applySky, moi = ++gen;
    var f = function () { var r = avant.apply(game, arguments); if (moi === gen) { try { ciel(); } catch (e) { if ((M.err = (M.err || 0) + 1) < 4) console.error('meteo ciel', e); } } return r; };
    f.meteo = true; game.applySky = f;
  }

  mod = OC.module({
    id: 'meteo',
    etat: function () { return { nom: REG.DEPART, reste: entre(REG.DUREE) }; },
    init: function (o) {
      O = o; game = O.game; K = O.K; I = K.I; W = O.W; v = K.blocs;
      tel = !!(('ontouchstart' in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia('(pointer:coarse)').matches));
      construire(); dom(); habiller(); pret = true;
    },
    sync: function () { var s = mod.s; if (!REG.TEMPS[s.nom]) s.nom = 'beau'; if (!(s.reste > 0)) s.reste = 30; if (s.reste > 900) s.reste = 60; if (s.nom !== MC.nom || !M.sync) { M.sync = 1; changer(s.nom, s.reste, true); } },
    update: function (dt) { if (!pret) return; if (!game.applySky.meteo) habiller(); update(dt); }
  });
  // pour les essais : MCMeteo.essai.eclair(), .arc(), .filante()
  MC.essai = { suivant: function (nom) { var a = mod.s.nom; if (nom) mod.s.nom = nom; var r = suivant(); mod.s.nom = a; return r; }, eclair: function () { if (pret) eclair(); }, arc: function () { arcT = REG.ARC_EN_CIEL - 10; }, filante: function () { filT = 0; } };
  MC.etat = function () { return { nom: MC.nom, reste: mod.s && mod.s.reste, cur: cur, loc: loc, arc: arcA, flash: flash, tel: tel, N: M.N, son: son ? (son.mort ? 'mort' : 'ok') : null }; };
})();
/* FAIT : 8 temps qui s'enchaînent tout seuls, pluie / neige / vent de sable, éclaboussures et ronds sur l'eau, voile de nuages,
   éclairs au loin + tonnerre, brume du matin, arc-en-ciel, lever et coucher de soleil, étoiles filantes, sons de pluie et de vent,
   icône, pas de mauvais temps pendant un boss, rien sous l'eau ni dans les autres mondes, état dans la sauvegarde (nom, reste).
   RESTE (idées) : la couleur de la mer ne change pas encore avec le temps (le rendu de l'eau peut lire MCMeteo) ;
   la pluie traverse les îles volantes très hautes ; les bateaux peuvent tanguer plus avec MCMeteo.vent. */
