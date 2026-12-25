/* MEGA CHOOPS - des armes plus réelles (décembre 2026)
   Branché dans jouer/index.html par outils/brancher-boss-armes.py.
   MCForge : petit atelier commun (pièces biseautées, matière métal / bois / pierre), aussi utilisé par boss-vivants.js.
   Chaque arme est un groupe de pièces fondues par morceau mobile : corps, culasse, chargeur, pompe, canons. */
(function () {
  'use strict';
  var REG = { ACTIF: true, PIECES: true };   // PIECES : culasse, pompe et chargeur bougent quand on tire et recharge
  var K, game, tmp, C, TEMPS = { value: 0 }, sin = Math.sin, cos = Math.cos, PI = Math.PI;

  // ---------- la matière : grain, bords usés, reflets de métal, veines qui brillent (boss) ----------
  var BRUIT = 'varying float vM;varying vec3 vO;uniform float uTps;\n' +
    'float hB(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n' +
    'float nB(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hB(i),hB(i+vec3(1,0,0)),f.x),mix(hB(i+vec3(0,1,0)),hB(i+vec3(1,1,0)),f.x),f.y),mix(mix(hB(i+vec3(0,0,1)),hB(i+vec3(1,0,1)),f.x),mix(hB(i+vec3(0,1,1)),hB(i+vec3(1,1,1)),f.x),f.y),f.z);}\n';
  function matiere(o) {
    var m = new K.Lambert({ color: 0xffffff, vertexColors: true }), e = o.echelle || 1, U = { uTps: TEMPS, uVeine: { value: new K.Couleur(o.veine || 0) }, uBord: { value: new K.Couleur(o.bord || 0x8fa6c4) }, uForce: { value: o.force == null ? 1 : o.force } };
    m.userData.mcU = null;
    m.onBeforeCompile = function (s) {
      s.uniforms.uTps = U.uTps; s.uniforms.uVeine = U.uVeine; s.uniforms.uBord = U.uBord; s.uniforms.uForce = U.uForce;
      s.vertexShader = 'attribute float aM;varying float vM;varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;vO=position;');
      s.fragmentShader = 'uniform vec3 uVeine,uBord;uniform float uForce;\n' + BRUIT + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat g1=nB(vO*' + (9 / e).toFixed(3) + '),g2=nB(vO*vec3(' + (46 / e).toFixed(2) + ',' + (22 / e).toFixed(2) + ',' + (30 / e).toFixed(2) + '));diffuseColor.rgb*=mix(.72+.34*g1+.2*g2,.84+.12*g1+.16*g2,vM);')
        .replace('#include <opaque_fragment>',
          'vec3 vB=normalize(vViewPosition),nX=normalize(normal);vec3 lB=normalize((viewMatrix*vec4(.35,.8,.32,0.)).xyz);' +
          'float sB=pow(max(dot(nX,normalize(lB+vB)),0.),mix(10.,48.,vM))*mix(.05,.75,vM)*(.6+.6*g2);' +
          'vec3 rB=reflect(-vB,nX);float hautB=dot(rB,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);' +
          'vec3 cielB=mix(vec3(.10,.09,.09),vec3(.95,1.02,1.12),smoothstep(-.25,.75,hautB));' +
          'outgoingLight=mix(outgoingLight,outgoingLight*.62+diffuseColor.rgb*cielB*.75,vM*.7)+vec3(1.,.97,.9)*sB;' +
          'outgoingLight+=uBord*pow(1.-max(dot(nX,vB),0.),3.)*(.10+.10*uForce)*' + (1 + (o.propre || 0) * 5).toFixed(2) + ';' +
          (o.propre ? 'outgoingLight+=diffuseColor.rgb*(.55+.45*dot(nX,normalize(vec3(.3,.9,.6))))*' + (o.propre * 3).toFixed(2) + ';' : '') +
          (o.veine ? 'float rv=abs(nB(vO*' + (2.6 / e).toFixed(3) + '+vec3(0.,uTps*.05,0.))-.5)*2.;float vv=(1.-smoothstep(.0,.085,rv))*smoothstep(.42,.62,nB(vO*' + (1.1 / e).toFixed(3) + '+7.))*(1.-step(.5,vM));outgoingLight+=uVeine*vv*(.55+.45*sin(uTps*3.+vO.y*2.))*uForce;' : '') +
          '\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return 'mcForge' + (o.veine ? 'V' : '') + (o.propre || 0) + '/' + e; };
    m.mcU = U;
    return m;
  }

  // ---------- les pièces ----------
  // boîte aux arêtes biseautées ; t = rétrécissement du haut (+y) [x,z], u = du bas
  function boite(w, h, d, b, t, u) {
    var a = w / 2, e = h / 2, f = d / 2, P = [], i, j, k; b = Math.min(b == null ? Math.min(w, h, d) * 0.14 : b, Math.min(w, h, d) * 0.45);
    // 24 sommets : chaque coin a 3 points (un par face)
    function pt(sx, sy, sz, ax) { var x = sx * (ax === 0 ? a : a - b), y = sy * (ax === 1 ? e : e - b), z = sz * (ax === 2 ? f : f - b), q = y / h + 0.5, kx = 1, kz = 1; if (t) { kx *= 1 + (t[0] - 1) * q; kz *= 1 + (t[1] - 1) * q; } if (u) { kx *= 1 + (u[0] - 1) * (1 - q); kz *= 1 + (u[1] - 1) * (1 - q); } return [x * kx, y, z * kz]; }
    function tri(p, q, r) { var nx = (q[1] - p[1]) * (r[2] - p[2]) - (q[2] - p[2]) * (r[1] - p[1]), ny = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]), nz = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), cx = p[0] + q[0] + r[0], cy = p[1] + q[1] + r[1], cz = p[2] + q[2] + r[2]; if (nx * cx + ny * cy + nz * cz < 0) P.push(p, r, q); else P.push(p, q, r); }
    function quad(p, q, r, s) { tri(p, q, r); tri(p, r, s); }
    var S = [-1, 1];
    for (i = 0; i < 2; i++) { var s = S[i]; quad(pt(s, -1, -1, 0), pt(s, 1, -1, 0), pt(s, 1, 1, 0), pt(s, -1, 1, 0)); quad(pt(-1, s, -1, 1), pt(1, s, -1, 1), pt(1, s, 1, 1), pt(-1, s, 1, 1)); quad(pt(-1, -1, s, 2), pt(1, -1, s, 2), pt(1, 1, s, 2), pt(-1, 1, s, 2)); }
    if (b > 0.0001) {
      for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) {
        quad(pt(S[i], S[j], -1, 0), pt(S[i], S[j], 1, 0), pt(S[i], S[j], 1, 1), pt(S[i], S[j], -1, 1));
        quad(pt(S[i], -1, S[j], 0), pt(S[i], 1, S[j], 0), pt(S[i], 1, S[j], 2), pt(S[i], -1, S[j], 2));
        quad(pt(-1, S[i], S[j], 1), pt(1, S[i], S[j], 1), pt(1, S[i], S[j], 2), pt(-1, S[i], S[j], 2));
        for (k = 0; k < 2; k++) tri(pt(S[i], S[j], S[k], 0), pt(S[i], S[j], S[k], 1), pt(S[i], S[j], S[k], 2));
      }
    }
    return platN(P);
  }
  function platN(P) {
    var n = P.length, p = new Float32Array(n * 3), N = new Float32Array(n * 3), i;
    for (i = 0; i < n; i++) { p[i * 3] = P[i][0]; p[i * 3 + 1] = P[i][1]; p[i * 3 + 2] = P[i][2]; }
    for (i = 0; i < n; i += 3) {
      var a = P[i], b = P[i + 1], c = P[i + 2], x = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), y = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), z = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), l = Math.sqrt(x * x + y * y + z * z) || 1;
      for (var j = 0; j < 3; j++) { N[(i + j) * 3] = x / l; N[(i + j) * 3 + 1] = y / l; N[(i + j) * 3 + 2] = z / l; }
    }
    return { p: p, n: N };
  }
  function lisse(geo) { var g = geo.index ? geo.toNonIndexed() : geo, r = { p: g.attributes.position.array, n: g.attributes.normal.array }; if (g !== geo) g.dispose(); geo.dispose(); return r; }
  // une pâte : on y pose des pièces, elle rend une seule géométrie
  function Pate() { this.P = []; this.N = []; this.C = []; this.M = []; }
  Pate.prototype = {
    ajoute: function (g, mat, coul, k) {
      var e = mat.elements, p = g.p, n = g.n, c = coul.isColor ? coul : C.set(coul), r = c.r, v = c.g, b = c.b, i;
      for (i = 0; i < p.length; i += 3) {
        var x = p[i], y = p[i + 1], z = p[i + 2], a = n[i], o = n[i + 1], w = n[i + 2];
        this.P.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
        var nx = e[0] * a + e[4] * o + e[8] * w, ny = e[1] * a + e[5] * o + e[9] * w, nz = e[2] * a + e[6] * o + e[10] * w, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        this.N.push(nx / l, ny / l, nz / l); this.C.push(r, v, b); this.M.push(k || 0);
      }
    },
    // pièce posée : g, x,y,z, couleur, {r:[rx,ry,rz], k:métal, s:[sx,sy,sz]}
    pose: function (g, x, y, z, coul, o) { o = o || {}; tmp.position.set(x, y, z); if (o.r) tmp.rotation.set(o.r[0], o.r[1], o.r[2]); else tmp.rotation.set(0, 0, 0); if (o.s) tmp.scale.set(o.s[0], o.s[1], o.s[2]); else tmp.scale.set(1, 1, 1); tmp.updateMatrix(); this.ajoute(g, tmp.matrix, coul, o.k); return this; },
    b: function (w, h, d, x, y, z, coul, o) { o = o || {}; return this.pose(boite(w, h, d, o.b, o.t, o.u), x, y, z, coul, o); },
    // cylindre couché le long de z (r1 vers l'avant -z)
    c: function (r1, r2, l, x, y, z, coul, o) { o = o || {}; var g = lisse(new K.Cyl(r1, r2, l, o.n || 14, 1)); return this.pose(g, x, y, z, coul, { r: [-PI / 2, 0, 0], k: o.k, s: o.s }); },
    // cylindre debout, orientable
    y: function (r1, r2, l, x, y, z, coul, o) { o = o || {}; return this.pose(lisse(new K.Cyl(r1, r2, l, o.n || 10, 1)), x, y, z, coul, o); },
    // pointe (corne, griffe, dent) : base en bas, pointe en haut
    p: function (r, l, x, y, z, coul, o) { o = o || {}; return this.pose(lisse(new K.Cyl(0.0001, r, l, o.n || 5, 1)), x, y, z, coul, o); },
    // anneau autour de l'axe z
    a: function (R, r, x, y, z, coul, o) { o = o || {}; return this.pose(lisse(new K.Tore(R, r, o.m || 6, o.n || 18, o.arc || PI * 2)), x, y, z, coul, o); },
    // corne courbe : suite de tronçons ; dir = angles de départ, courbe = angle ajouté à chaque tronçon
    corne: function (r, l, n, x, y, z, coul, dir, courbe, o) {
      o = o || {}; var G = new K.Group(), g = G, i, ll = l / n; G.position.set(x, y, z); G.rotation.set(dir[0], dir[1], dir[2]);
      var suite = [];
      for (i = 0; i < n; i++) { suite.push(g); if (i < n - 1) { var s = new K.Group(); s.position.y = ll * 0.94; s.rotation.set(courbe[0], courbe[1], courbe[2]); g.add(s); g = s; } }
      G.updateMatrixWorld(true);
      for (i = 0; i < n; i++) { var a = r * (1 - i / n), b = r * (1 - (i + 1) / n), q = lisse(new K.Cyl(Math.max(0.0001, b), a, ll, o.n || 6, 1)); tmp.position.set(0, ll / 2, 0); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix(); M4.multiplyMatrices(suite[i].matrixWorld, tmp.matrix); this.ajoute(q, M4, i % 2 && o.c2 ? o.c2 : coul, o.k); }
      return this;
    },
    vide: function () { return !this.P.length; },
    geo: function () {
      var g = new K.Geo(); g.setAttribute('position', new K.Attr(new Float32Array(this.P), 3)); g.setAttribute('normal', new K.Attr(new Float32Array(this.N), 3)); g.setAttribute('color', new K.Attr(new Float32Array(this.C), 3)); g.setAttribute('aM', new K.Attr(new Float32Array(this.M), 1));
      g.computeBoundingSphere(); return g;
    }
  };
  var M4;

  // ---------- les armes ----------
  var NOIR = 0x202329, ACIER = 0x3b414b, GRIS = 0x737b87, CLAIR = 0xb4bcc6, POLY = 0x2a2d33, BOIS = 0x7d4a24, BOIS2 = 0x5c3318, LAITON = 0xd0993a, ORV = 0xe8b23a;
  var peau, eclat;   // les deux matières partagées par toutes les armes
  function Arme() { this.parts = {}; this.partie('corps'); }
  Arme.prototype = {
    partie: function (nom, x, y, z) { var q = this.parts[nom] || (this.parts[nom] = { m: new Pate(), l: new Pate(), o: [x || 0, y || 0, z || 0] }); this.m = q.m; this.l = q.l; return this; },
    fin: function () {
      var g = new K.Group(), noms = Object.keys(this.parts), moi = this;
      if (this.parts.canons) { noms.splice(noms.indexOf('canons'), 1); noms.unshift('canons'); }   // le jeu fait tourner le premier groupe qu'il trouve
      noms.forEach(function (n) {
        var q = moi.parts[n], cible = g; if (n !== 'corps') { cible = new K.Group(); cible.name = n; cible.position.set(q.o[0], q.o[1], q.o[2]); g.add(cible); }
        if (!q.m.vide()) { var a = new K.Mesh(q.m.geo(), peau); a.castShadow = true; cible.add(a); }
        if (!q.l.vide()) cible.add(new K.Mesh(q.l.geo(), eclat));
      });
      return g;
    }
  };
  // morceaux communs
  function poignee(m, z, c, o) { o = o || {}; var h = o.h || 0.22, y = o.y || -0.15; m.b(0.075, h, 0.115, 0, y, z, c, { r: [-0.28, 0, 0], b: 0.02 }); for (var i = 0; i < 5; i++) m.b(0.082, 0.012, 0.095, 0, y + 0.06 - i * 0.032, z - 0.004 + (0.06 - i * 0.032) * -0.28, NOIR, { r: [-0.28, 0, 0], b: 0.002 }); m.b(0.084, 0.022, 0.125, 0, y - h / 2, z + h * 0.14, NOIR, { r: [-0.28, 0, 0], k: 0.4 }); }
  function pontet(m, z, y) { y = y || -0.05; m.b(0.022, 0.014, 0.13, 0, y - 0.07, z, ACIER, { k: 0.8, b: 0.004 }); m.b(0.022, 0.075, 0.014, 0, y - 0.035, z - 0.062, ACIER, { k: 0.8, b: 0.004, r: [0.25, 0, 0] }); m.b(0.014, 0.05, 0.016, 0, y - 0.03, z + 0.012, CLAIR, { k: 0.9, b: 0.004, r: [0.25, 0, 0] }); }
  function rail(m, z0, z1, y, x, plat) { var l = z0 - z1, n = Math.max(3, Math.round(l / 0.045)), i; m.b(plat ? 0.012 : 0.05, plat ? 0.05 : 0.012, l, x || 0, y, (z0 + z1) / 2, NOIR, { k: 0.6, b: 0.002 }); for (i = 0; i < n; i++) m.b(plat ? 0.022 : 0.056, plat ? 0.056 : 0.02, 0.022, (x || 0) + (plat ? Math.sign(x) * 0.006 : 0), y + (plat ? 0 : 0.008), z1 + (i + 0.5) * l / n, ACIER, { k: 0.7, b: 0.003 }); }
  function vis(m, x, y, z, r) { m.pose(lisse(new K.Cyl(r || 0.012, r || 0.012, 0.012, 6, 1)), x, y, z, CLAIR, { r: [0, 0, PI / 2], k: 1 }); }
  function guidon(m, l, z, y, coul) { m.b(0.014, 0.05, 0.02, 0, y + 0.02, z, NOIR, { k: 0.7, b: 0.003 }); l.b(0.012, 0.012, 0.012, 0, y + 0.04, z + 0.008, coul || 0xff7a2a, { b: 0.002 }); }
  function hausse(m, z, y) { m.b(0.05, 0.02, 0.03, 0, y, z, NOIR, { k: 0.7, b: 0.004 }); m.b(0.014, 0.032, 0.022, -0.02, y + 0.018, z, NOIR, { k: 0.7, b: 0.003 }); m.b(0.014, 0.032, 0.022, 0.02, y + 0.018, z, NOIR, { k: 0.7, b: 0.003 }); }
  function frein(m, z, y, r) { m.c(r, r, 0.09, 0, y, z, ACIER, { k: 1 }); m.c(r * 1.18, r * 1.18, 0.018, 0, y, z - 0.045, NOIR, { k: 0.9 }); m.c(r * 0.62, r * 0.62, 0.004, 0, y, z - 0.056, 0x08090b); for (var i = -1; i < 2; i++) m.b(r * 2.3, r * 0.5, 0.013, 0, y, z + i * 0.024, 0x0c0d10, { b: 0.002 }); }
  function lunette(m, l, z, y, L, verre) { m.c(0.036, 0.036, L * 0.55, 0, y, z, NOIR, { k: 0.75 }); m.c(0.058, 0.042, L * 0.26, 0, y, z - L * 0.38, NOIR, { k: 0.75 }); m.c(0.046, 0.05, L * 0.18, 0, y, z + L * 0.35, NOIR, { k: 0.75 }); m.a(0.054, 0.006, 0, y, z - L * 0.51, CLAIR, { k: 1 }); l.c(0.05, 0.05, 0.006, 0, y, z - L * 0.505, verre, { n: 18 }); l.c(0.04, 0.04, 0.006, 0, y, z + L * 0.44, verre, { n: 18 }); m.y(0.022, 0.022, 0.04, 0, y + 0.045, z, ACIER, { k: 0.9 }); m.y(0.022, 0.022, 0.04, 0.048, y, z, ACIER, { k: 0.9, r: [0, 0, PI / 2] }); for (var i = -1; i < 2; i += 2) { m.b(0.045, 0.05, 0.035, 0, y - 0.045, z + i * L * 0.17, ACIER, { k: 0.8 }); m.a(0.04, 0.008, 0, y, z + i * L * 0.17, ACIER, { k: 0.9 }); vis(m, 0.042, y - 0.02, z + i * L * 0.17, 0.009); } }
  function crosse(m, z, c, o) { o = o || {}; var y = o.y || -0.03; m.c(0.022, 0.022, 0.16, 0, y + 0.035, z + 0.06, ACIER, { k: 0.9 }); m.b(0.06, 0.1, 0.2, 0, y - 0.01, z + 0.2, c, { b: 0.018, t: [1, 1.05] }); m.b(0.05, 0.06, 0.13, 0, y - 0.075, z + 0.22, c, { b: 0.014, r: [0.35, 0, 0] }); m.b(0.066, 0.17, 0.03, 0, y - 0.03, z + 0.31, NOIR, { b: 0.01 }); for (var i = 0; i < 4; i++) m.b(0.069, 0.01, 0.033, 0, y + 0.03 - i * 0.04, z + 0.311, 0x15171a, { b: 0.002 }); }
  function chargeurCourbe(a, z, c, n) { a.partie('chargeur', 0, -0.09, z); var i, x = 0, y = 0, an = 0; for (i = 0; i < (n || 4); i++) { a.m.b(0.05, 0.075, 0.1, 0, y, x, c, { b: 0.01, r: [an, 0, 0], k: 0.35 }); a.m.b(0.054, 0.012, 0.09, 0, y + 0.012, x, NOIR, { b: 0.003, r: [an, 0, 0], k: 0.5 }); an += 0.14; y -= 0.064 * cos(an); x -= 0.064 * sin(an); } a.m.b(0.06, 0.02, 0.11, 0, y + 0.018, x + 0.004, NOIR, { r: [an, 0, 0], k: 0.4 }); a.partie('corps'); }
  function culasseTirage(a, z, y) { a.partie('culasse', 0, 0, 0); a.m.b(0.012, 0.035, 0.13, 0.058, y, z, NOIR, { k: 0.95, b: 0.004 }); a.m.c(0.011, 0.011, 0.045, 0.078, y, z + 0.045, CLAIR, { k: 1 }); a.partie('corps'); }

  var MODELES = {
    pistol: function (a) {
      var c = 0xe0702a, m = a.m, i;
      m.b(0.078, 0.055, 0.37, 0, -0.012, -0.185, POLY, { b: 0.012 }); m.b(0.08, 0.026, 0.36, 0, 0.012, -0.18, c, { b: 0.006, k: 0.25 });
      poignee(m, 0.0, POLY); pontet(m, -0.105, -0.028); rail(m, -0.25, -0.35, -0.045);
      m.c(0.02, 0.02, 0.36, 0, 0.055, -0.21, CLAIR, { k: 1 }); m.c(0.013, 0.013, 0.004, 0, 0.055, -0.392, 0x07080a); vis(m, 0.042, -0.01, -0.05); vis(m, 0.042, -0.012, -0.2);
      a.partie('culasse'); m = a.m; m.b(0.082, 0.082, 0.39, 0, 0.066, -0.185, ACIER, { b: 0.014, k: 0.9 });
      for (i = 0; i < 6; i++) m.b(0.086, 0.06, 0.007, 0, 0.066, -0.02 - i * 0.015, NOIR, { b: 0.002, k: 0.7 });
      m.b(0.05, 0.028, 0.085, 0.022, 0.096, -0.2, 0x111317, { b: 0.004 }); m.b(0.014, 0.012, 0.09, 0.041, 0.075, -0.2, CLAIR, { k: 1, b: 0.003 }); guidon(m, a.l, -0.355, 0.105); hausse(m, -0.02, 0.115); m.b(0.02, 0.04, 0.02, 0, 0.09, 0.022, CLAIR, { k: 0.9, r: [-0.5, 0, 0] });
      a.partie('chargeur', 0, -0.26, 0.03); a.m.b(0.066, 0.03, 0.11, 0, 0, 0, c, { r: [-0.28, 0, 0], b: 0.008 }); a.partie('corps');
    },
    smg: function (a) {
      var c = 0xe8c040, m = a.m, i;
      m.b(0.095, 0.115, 0.36, 0, 0.03, -0.16, ACIER, { b: 0.018, k: 0.75 }); m.b(0.1, 0.045, 0.3, 0, 0.005, -0.17, c, { b: 0.01, k: 0.2 }); m.b(0.088, 0.06, 0.16, 0, -0.045, -0.13, POLY, { b: 0.012 });
      poignee(m, 0.0, POLY); pontet(m, -0.1, -0.055); rail(m, -0.02, -0.33, 0.096);
      m.c(0.034, 0.034, 0.19, 0, 0.03, -0.42, NOIR, { k: 0.7 }); for (i = 0; i < 4; i++) { m.b(0.072, 0.016, 0.02, 0, 0.03, -0.36 - i * 0.038, 0x0d0e11, { b: 0.003 }); m.b(0.016, 0.072, 0.02, 0, 0.03, -0.36 - i * 0.038, 0x0d0e11, { b: 0.003 }); }
      m.c(0.018, 0.018, 0.1, 0, 0.03, -0.55, CLAIR, { k: 1 }); frein(m, -0.6, 0.03, 0.028); m.b(0.04, 0.09, 0.05, 0, -0.045, -0.36, POLY, { r: [0.12, 0, 0], b: 0.012 });
      m.b(0.012, 0.012, 0.24, 0.035, 0.05, 0.12, GRIS, { k: 1 }); m.b(0.012, 0.012, 0.24, -0.035, 0.05, 0.12, GRIS, { k: 1 }); m.b(0.09, 0.13, 0.022, 0, 0.01, 0.245, POLY, { b: 0.008 });
      hausse(m, -0.03, 0.12); guidon(m, a.l, -0.31, 0.115, 0xffd34d); vis(m, 0.05, 0.03, -0.05); vis(m, 0.05, 0.03, -0.28); m.b(0.012, 0.03, 0.09, 0.047, 0.055, -0.19, 0x0f1115, { b: 0.003 });
      culasseTirage(a, -0.23, 0.07); a.partie('chargeur', 0, -0.13, -0.2); a.m.b(0.044, 0.2, 0.07, 0, -0.06, 0, NOIR, { b: 0.008, k: 0.55 }); for (i = 0; i < 4; i++) a.m.b(0.048, 0.008, 0.06, 0, 0.0 - i * 0.04, 0, ACIER, { k: 0.7, b: 0.002 }); a.m.b(0.054, 0.02, 0.082, 0, -0.165, 0, c); a.partie('corps');
    },
    shotgun: function (a) {
      var c = 0xa8323a, m = a.m, i;
      m.b(0.088, 0.13, 0.32, 0, 0.0, -0.12, ACIER, { b: 0.016, k: 0.85 }); m.b(0.09, 0.05, 0.12, 0.004, 0.02, -0.16, 0x14161a, { b: 0.006 }); m.b(0.092, 0.03, 0.28, 0, -0.045, -0.12, c, { b: 0.008, k: 0.3 });
      m.c(0.03, 0.03, 0.68, 0, 0.045, -0.6, NOIR, { k: 1 }); m.c(0.034, 0.034, 0.03, 0, 0.045, -0.93, CLAIR, { k: 1 }); m.c(0.021, 0.021, 0.004, 0, 0.045, -0.947, 0x060708); m.c(0.025, 0.025, 0.56, 0, -0.022, -0.54, ACIER, { k: 0.9 }); m.c(0.03, 0.03, 0.03, 0, -0.022, -0.82, LAITON, { k: 1 }); m.b(0.05, 0.1, 0.03, 0, 0.012, -0.78, ACIER, { k: 0.9 });
      m.b(0.016, 0.01, 0.62, 0, 0.082, -0.58, ACIER, { k: 0.8 }); for (i = 0; i < 9; i++) m.b(0.012, 0.02, 0.012, 0, 0.073, -0.32 - i * 0.065, ACIER, { k: 0.8, b: 0.002 }); a.l.b(0.014, 0.014, 0.014, 0, 0.095, -0.9, 0xff7a2a, { b: 0.004 });
      m.b(0.068, 0.12, 0.2, 0, -0.045, 0.12, BOIS, { b: 0.022, r: [0.22, 0, 0] }); m.b(0.07, 0.14, 0.26, 0, -0.085, 0.3, BOIS, { b: 0.024, r: [0.12, 0, 0] }); m.b(0.074, 0.165, 0.03, 0, -0.1, 0.435, 0x2a1a12, { b: 0.01, r: [0.12, 0, 0] }); m.b(0.072, 0.02, 0.18, 0, -0.045, 0.3, BOIS2, { b: 0.006, r: [0.12, 0, 0] });
      pontet(m, -0.03, -0.055); for (i = 0; i < 4; i++) { m.c(0.018, 0.018, 0.075, -0.056, 0.02, -0.02 - i * 0.045 + 0, 0xc8343a, { n: 10 }); } for (i = 0; i < 4; i++) { m.y(0.019, 0.019, 0.02, -0.058, -0.028, -0.03 - i * 0.045, LAITON, { k: 1 }); m.y(0.018, 0.018, 0.07, -0.058, 0.015, -0.03 - i * 0.045, 0xc8343a, {}); }
      vis(m, 0.047, -0.03, -0.02); vis(m, 0.047, -0.03, -0.24);
      a.partie('pompe'); a.m.b(0.078, 0.078, 0.23, 0, -0.024, -0.47, BOIS, { b: 0.024 }); for (i = 0; i < 6; i++) a.m.b(0.082, 0.05, 0.012, 0, -0.03, -0.38 - i * 0.034, BOIS2, { b: 0.004 }); a.partie('corps');
    },
    rifle: function (a) {
      var c = 0x3f6ad8, m = a.m, i;
      m.b(0.08, 0.1, 0.34, 0, 0.035, -0.17, ACIER, { b: 0.014, k: 0.8 }); m.b(0.076, 0.07, 0.3, 0, -0.035, -0.14, POLY, { b: 0.012 }); m.b(0.084, 0.022, 0.32, 0, 0.005, -0.17, c, { b: 0.005, k: 0.35 });
      poignee(m, 0.0, POLY); pontet(m, -0.1, -0.058); rail(m, 0.0, -0.62, 0.096); m.b(0.08, 0.03, 0.09, 0, -0.075, -0.23, POLY, { b: 0.008 });
      m.b(0.082, 0.085, 0.3, 0, 0.03, -0.48, POLY, { b: 0.02 }); for (i = 0; i < 5; i++) { m.b(0.086, 0.028, 0.034, 0, 0.045, -0.37 - i * 0.055, 0x0e1013, { b: 0.006 }); } rail(m, -0.38, -0.6, 0.02, 0.046, 1);
      m.c(0.017, 0.017, 0.26, 0, 0.035, -0.73, CLAIR, { k: 1 }); m.b(0.03, 0.06, 0.03, 0, 0.06, -0.66, NOIR, { k: 0.8 }); frein(m, -0.86, 0.035, 0.026); m.b(0.035, 0.1, 0.045, 0, -0.06, -0.5, POLY, { r: [0.15, 0, 0], b: 0.01 });
      crosse(m, 0.0, POLY); m.b(0.064, 0.02, 0.18, 0, 0.0, 0.2, c, { b: 0.004, k: 0.3 });
      m.b(0.06, 0.055, 0.09, 0, 0.135, -0.16, NOIR, { b: 0.012, k: 0.6 }); m.b(0.045, 0.05, 0.004, 0, 0.14, -0.206, 0x10141a); a.l.b(0.036, 0.038, 0.004, 0, 0.14, -0.209, 0xff3b30, { b: 0.001 }); a.l.b(0.008, 0.008, 0.004, 0, 0.14, -0.113, 0xff5040, { b: 0.001 });
      vis(m, 0.043, 0.04, -0.03); vis(m, 0.043, -0.03, -0.06); vis(m, 0.043, -0.03, -0.27); m.b(0.01, 0.034, 0.1, 0.041, 0.045, -0.19, 0x0f1115, { b: 0.003 });
      culasseTirage(a, -0.1, 0.07); chargeurCourbe(a, -0.23, 0x33373e);
    },
    sniper: function (a) {
      var c = 0x2a9a86, m = a.m, i;
      m.b(0.075, 0.085, 0.36, 0, 0.03, -0.14, ACIER, { b: 0.014, k: 0.85 }); m.b(0.082, 0.075, 0.6, 0, -0.025, -0.3, c, { b: 0.02, k: 0.1 }); for (i = 0; i < 4; i++) m.b(0.086, 0.02, 0.05, 0, -0.02, -0.42 - i * 0.045, 0x1b6a5c, { b: 0.004 });
      poignee(m, 0.02, c); pontet(m, -0.08, -0.05); m.b(0.07, 0.1, 0.24, 0, -0.03, 0.2, c, { b: 0.022 }); m.b(0.05, 0.05, 0.16, 0, 0.045, 0.19, POLY, { b: 0.014 }); m.b(0.076, 0.17, 0.035, 0, -0.03, 0.335, NOIR, { b: 0.012 }); m.b(0.03, 0.06, 0.1, 0, -0.1, 0.27, c, { b: 0.01, r: [0.4, 0, 0] });
      m.c(0.02, 0.026, 0.72, 0, 0.035, -0.68, ACIER, { k: 1 }); for (i = 0; i < 5; i++) m.b(0.05, 0.01, 0.42, cos(i / 5 * PI * 2) * 0.012, 0.035 + sin(i / 5 * PI * 2) * 0.012, -0.62, NOIR, { r: [0, 0, i / 5 * PI * 2], k: 0.8, b: 0.003 }); m.c(0.036, 0.036, 0.13, 0, 0.035, -1.1, NOIR, { k: 0.9 }); m.b(0.09, 0.024, 0.05, 0, 0.035, -1.1, 0x0c0d10, { b: 0.005 }); m.c(0.018, 0.018, 0.004, 0, 0.035, -1.167, 0x050607);
      lunette(m, a.l, -0.17, 0.155, 0.42, 0x7fd8ff);
      for (i = -1; i < 2; i += 2) { m.y(0.011, 0.011, 0.26, i * 0.055, -0.15, -0.6, ACIER, { r: [0.25, 0, i * 0.35], k: 0.9 }); m.b(0.03, 0.018, 0.04, i * 0.1, -0.275, -0.632, NOIR); } m.b(0.07, 0.03, 0.04, 0, -0.04, -0.57, ACIER, { k: 0.8 });
      vis(m, 0.043, -0.02, -0.02); vis(m, 0.043, -0.02, -0.26);
      a.partie('culasse'); a.m.c(0.015, 0.015, 0.16, 0.02, 0.055, -0.02, CLAIR, { k: 1 }); a.m.y(0.009, 0.009, 0.08, 0.065, 0.03, 0.03, CLAIR, { r: [0, 0, 1], k: 1 }); a.m.pose(boite(0.034, 0.034, 0.034, 0.012), 0.098, 0.008, 0.03, NOIR, { k: 0.5 });
      a.partie('chargeur', 0, -0.1, -0.2); a.m.b(0.052, 0.09, 0.12, 0, -0.01, 0, NOIR, { k: 0.5 }); a.m.b(0.058, 0.016, 0.126, 0, -0.056, 0, ACIER, { k: 0.8 }); a.partie('corps');
    },
    minigun: function (a) {
      var m = a.m, i, an, c = 0xd9a23d;
      m.c(0.13, 0.13, 0.34, 0, 0, -0.17, ACIER, { k: 0.85, n: 18 }); m.c(0.14, 0.14, 0.04, 0, 0, -0.02, NOIR, { k: 0.8, n: 18 }); m.c(0.142, 0.142, 0.05, 0, 0, -0.36, c, { k: 0.6, n: 18 }); m.c(0.1, 0.12, 0.08, 0, 0, 0.04, NOIR, { k: 0.7, n: 18 });
      for (i = 0; i < 8; i++) { an = i / 8 * PI * 2; m.c(0.012, 0.012, 0.02, cos(an) * 0.12, sin(an) * 0.12, -0.39, CLAIR, { k: 1, n: 6 }); }
      for (i = 0; i < 6; i++) m.b(0.012, 0.03, 0.2, cos(i / 6 * PI * 2) * 0.13, sin(i / 6 * PI * 2) * 0.13, -0.18, NOIR, { r: [0, 0, i / 6 * PI * 2 + PI / 2], k: 0.6 });
      m.b(0.06, 0.05, 0.3, 0, 0.2, -0.17, POLY, { b: 0.016 }); m.b(0.04, 0.09, 0.03, 0, 0.15, -0.05, ACIER, { k: 0.8 }); m.b(0.04, 0.09, 0.03, 0, 0.15, -0.29, ACIER, { k: 0.8 }); poignee(m, 0.0, POLY, { y: -0.22 }); pontet(m, -0.08, -0.12);
      m.b(0.12, 0.2, 0.22, 0.2, -0.06, -0.17, 0x55603a, { b: 0.014 }); m.b(0.125, 0.03, 0.225, 0.2, 0.03, -0.17, 0x3d4529, { b: 0.006 }); m.b(0.02, 0.05, 0.06, 0.265, 0.0, -0.17, CLAIR, { k: 0.9 });
      for (i = 0; i < 7; i++) { an = i / 6; m.c(0.012, 0.012, 0.09, 0.2 - an * 0.1, 0.055 + sin(an * PI) * 0.05, -0.17, LAITON, { k: 1, n: 8 }); m.c(0.004, 0.011, 0.03, 0.2 - an * 0.1, 0.055 + sin(an * PI) * 0.05, -0.23, 0xb0622a, { k: 1, n: 8 }); }
      a.partie('canons', 0, 0, -0.4); m = a.m;
      for (i = 0; i < 6; i++) { an = i / 6 * PI * 2; m.c(0.02, 0.022, 0.72, cos(an) * 0.07, sin(an) * 0.07, -0.33, GRIS, { k: 1, n: 10 }); m.c(0.012, 0.012, 0.004, cos(an) * 0.07, sin(an) * 0.07, -0.692, 0x050607, { n: 10 }); }
      m.c(0.105, 0.105, 0.025, 0, 0, -0.2, NOIR, { k: 0.9, n: 18 }); m.c(0.105, 0.105, 0.025, 0, 0, -0.45, NOIR, { k: 0.9, n: 18 }); m.c(0.1, 0.1, 0.03, 0, 0, -0.64, c, { k: 0.7, n: 18 }); m.c(0.025, 0.025, 0.66, 0, 0, -0.32, NOIR, { k: 0.7, n: 8 }); a.partie('corps');
    },
    rocket: function (a) {
      var m = a.m, i, v = 0x5a6b3e, y = 0.05;
      m.c(0.095, 0.095, 1.0, 0, y, -0.3, v, { k: 0.25, n: 20 }); m.c(0.13, 0.1, 0.12, 0, y, 0.24, 0x3e4a2b, { k: 0.3, n: 20 }); m.c(0.085, 0.085, 0.004, 0, y, 0.302, 0x08090a, { n: 20 }); m.c(0.112, 0.1, 0.09, 0, y, -0.79, 0x3e4a2b, { k: 0.4, n: 20 });
      [-0.6, -0.34, 0.02].forEach(function (z) { m.a(0.098, 0.01, 0, y, z, NOIR, { k: 0.8, n: 20 }); }); m.c(0.099, 0.099, 0.06, 0, y, -0.48, 0xe8b23a, { n: 20 }); for (i = 0; i < 5; i++) m.b(0.03, 0.004, 0.06, -0.07 + i * 0.035, y + Math.sqrt(0.01 - Math.pow(-0.07 + i * 0.035, 2)) + 0.001, -0.48, NOIR, { b: 0.0005, r: [0, 0.5, 0] });
      poignee(m, -0.02, POLY, { y: -0.15 }); pontet(m, -0.12, -0.05); m.b(0.05, 0.05, 0.2, 0, -0.055, -0.05, ACIER, { k: 0.6 }); m.b(0.05, 0.15, 0.06, 0, -0.12, -0.42, POLY, { b: 0.016, r: [0.15, 0, 0] }); m.b(0.1, 0.06, 0.2, 0, -0.06, 0.16, 0x2a2f22, { b: 0.02 });
      m.b(0.07, 0.09, 0.15, 0.13, 0.13, -0.2, NOIR, { b: 0.014, k: 0.5 }); m.b(0.03, 0.06, 0.05, 0.1, 0.08, -0.2, ACIER, { k: 0.8 }); a.l.b(0.05, 0.06, 0.004, 0.13, 0.135, -0.277, 0x8fe3ff, { b: 0.001 }); a.l.b(0.05, 0.06, 0.004, 0.13, 0.135, -0.123, 0x8fe3ff, { b: 0.001 });
      a.partie('chargeur', 0, y, -0.84); m = a.m; m.c(0.0005, 0.07, 0.14, 0, 0, -0.13, 0xe0483a, { k: 0.4, n: 16 }); m.c(0.075, 0.075, 0.08, 0, 0, -0.02, 0xd8dce2, { k: 0.5, n: 16 }); m.c(0.077, 0.077, 0.02, 0, 0, -0.05, LAITON, { k: 1, n: 16 }); a.partie('corps');
    },
    iceRifle: function (a) {
      var m = a.m, l = a.l, i, g = 0x8fe3ff, b = 0x3b74a8;
      m.b(0.095, 0.12, 0.42, 0, 0.01, -0.2, 0xd6e6f2, { b: 0.024, k: 0.5 }); m.b(0.1, 0.03, 0.4, 0, -0.03, -0.2, b, { b: 0.006, k: 0.4 }); poignee(m, 0, b); pontet(m, -0.1, -0.05); crosse(m, 0, 0xc4d8e8);
      m.c(0.024, 0.03, 0.34, 0, 0.03, -0.56, b, { k: 0.9 }); for (i = 0; i < 4; i++) m.a(0.036, 0.007, 0, 0.03, -0.46 - i * 0.07, CLAIR, { k: 1 });
      l.c(0.036, 0.036, 0.2, 0, 0.1, -0.18, g, { n: 12 }); for (i = -1; i < 2; i += 2) m.c(0.045, 0.045, 0.03, 0, 0.1, -0.18 + i * 0.11, ACIER, { k: 1 });
      for (i = 0; i < 5; i++) { var an = i / 5 * PI * 2; l.p(0.022, 0.16, cos(an) * 0.045, 0.03 + sin(an) * 0.045, -0.74, g, { r: [-PI / 2 + sin(an) * 0.3, 0, -cos(an) * 0.3], n: 4 }); } l.p(0.03, 0.2, 0, 0.03, -0.8, 0xe8fbff, { r: [-PI / 2, 0, 0], n: 4 });
      for (i = 0; i < 3; i++) m.p(0.02, 0.09 + i * 0.02, -0.05 + i * 0.004, 0.06, -0.05 - i * 0.1, 0xc8f0ff, { r: [0, 0, 1], n: 4, k: 0.5 }); vis(m, 0.05, 0.02, -0.06); vis(m, 0.05, 0.02, -0.34);
      a.partie('chargeur', 0, -0.1, -0.24); a.m.b(0.06, 0.12, 0.09, 0, -0.01, 0, ACIER, { k: 0.7 }); a.l.b(0.066, 0.07, 0.05, 0, -0.01, 0, g, { b: 0.008 }); a.partie('corps');
    },
    fireLauncher: function (a) {
      var m = a.m, l = a.l, i, r = 0xb03a22;
      m.b(0.1, 0.13, 0.4, 0, 0.0, -0.18, ACIER, { b: 0.02, k: 0.8 }); m.b(0.106, 0.04, 0.36, 0, -0.03, -0.18, r, { b: 0.008, k: 0.3 }); poignee(m, 0, POLY); pontet(m, -0.1, -0.06);
      m.c(0.05, 0.05, 0.36, 0, 0.02, -0.55, NOIR, { k: 0.85, n: 16 }); for (i = 0; i < 5; i++) m.a(0.056, 0.01, 0, 0.02, -0.42 - i * 0.055, GRIS, { k: 1 }); m.c(0.095, 0.055, 0.14, 0, 0.02, -0.78, 0x4a3a34, { k: 0.9, n: 16 }); m.a(0.09, 0.012, 0, 0.02, -0.85, LAITON, { k: 1 }); l.c(0.075, 0.03, 0.04, 0, 0.02, -0.83, 0xff7a1a, { n: 16 }); l.c(0.045, 0.02, 0.05, 0, 0.02, -0.832, 0xffe27a, { n: 12 });
      for (i = -1; i < 2; i += 2) { m.pose(lisse(new K.Cyl(0.05, 0.05, 0.3, 14, 1)), i * 0.095, -0.02, -0.2, r, { r: [PI / 2, 0, 0], k: 0.5 }); m.a(0.052, 0.008, i * 0.095, -0.02, -0.12, NOIR, { k: 0.8 }); m.a(0.052, 0.008, i * 0.095, -0.02, -0.28, NOIR, { k: 0.8 }); m.c(0.014, 0.014, 0.18, i * 0.07, 0.03, -0.43, LAITON, { k: 1 }); }
      m.y(0.03, 0.03, 0.02, 0, 0.09, -0.1, LAITON, { k: 1, n: 16 }); l.y(0.022, 0.022, 0.024, 0, 0.09, -0.1, 0xffc27a, { n: 16 }); m.b(0.05, 0.13, 0.05, 0, -0.1, -0.46, POLY, { r: [0.12, 0, 0], b: 0.014 }); rail(m, -0.16, -0.36, 0.076); vis(m, 0.053, 0.03, -0.02);
    },
    crystalSniper: function (a) {
      var m = a.m, l = a.l, i, c = 0xff7cf0;
      m.b(0.08, 0.1, 0.42, 0, 0.02, -0.18, 0x3a2f56, { b: 0.018, k: 0.7 }); m.b(0.086, 0.03, 0.62, 0, -0.03, -0.3, ORV, { b: 0.008, k: 0.9 }); poignee(m, 0.01, 0x3a2f56); pontet(m, -0.09, -0.05); crosse(m, 0.0, 0x4a3c70); lunette(m, l, -0.18, 0.15, 0.36, 0xffb8f8);
      m.b(0.02, 0.04, 0.6, 0.03, 0.03, -0.66, ORV, { k: 1 }); m.b(0.02, 0.04, 0.6, -0.03, 0.03, -0.66, ORV, { k: 1 }); for (i = 0; i < 6; i++) l.p(0.03 - i * 0.002, 0.15, 0, 0.035, -0.42 - i * 0.095, i % 2 ? c : 0xffc4fa, { r: [-PI / 2, 0, 0], n: 5 }); m.a(0.05, 0.012, 0, 0.03, -0.96, ORV, { k: 1, n: 6 }); l.p(0.035, 0.18, 0, 0.03, -1.02, c, { r: [-PI / 2, 0, 0], n: 5 });
      for (i = 0; i < 3; i++) l.p(0.018, 0.08, 0.045, 0.03 + i * 0.012, -0.05 - i * 0.07, c, { r: [0, 0, -1.1], n: 4 }); a.partie('chargeur', 0, -0.09, -0.24); a.l.p(0.045, 0.13, 0, -0.03, 0, c, { r: [PI, 0, 0], n: 5 }); a.m.b(0.07, 0.03, 0.1, 0, 0.03, 0, ORV, { k: 1 }); a.partie('corps');
    },
    starBlaster: function (a) {
      var m = a.m, l = a.l, i;
      m.b(0.1, 0.12, 0.34, 0, 0.02, -0.16, 0xf2f4f8, { b: 0.03, k: 0.5 }); m.b(0.106, 0.035, 0.3, 0, 0.0, -0.17, 0x2c3f7a, { b: 0.01, k: 0.5 }); poignee(m, 0, 0x2c3f7a); pontet(m, -0.1, -0.045); m.b(0.03, 0.06, 0.2, 0, 0.1, -0.12, ORV, { b: 0.01, k: 1, t: [1, 0.6] });
      m.c(0.05, 0.062, 0.12, 0, 0.02, -0.38, ORV, { k: 1, n: 16 }); m.c(0.028, 0.028, 0.2, 0, 0.02, -0.5, CLAIR, { k: 1 }); [0xff4d4d, 0x4dff7a, 0x5aa8ff].forEach(function (c, i) { l.a(0.046 - i * 0.006, 0.01, 0, 0.02, -0.46 - i * 0.05, c, { n: 18 }); }); l.c(0.034, 0.018, 0.05, 0, 0.02, -0.61, 0xfff2a0, { n: 14 }); m.c(0.042, 0.03, 0.05, 0, 0.02, -0.59, ORV, { k: 1, n: 14 });
      for (i = -1; i < 2; i += 2) { m.b(0.018, 0.07, 0.16, i * 0.062, 0.05, -0.02, 0xf2f4f8, { r: [0, i * 0.35, i * -0.3], k: 0.5, t: [1, 0.4] }); l.b(0.008, 0.03, 0.03, i * 0.055, 0.03, -0.24, 0x8fe3ff, { b: 0.002 }); }
      a.partie('chargeur', 0, -0.09, -0.24); a.l.pose(lisse(new K.Cyl(0.03, 0.03, 0.1, 10, 1)), 0, 0, 0, 0xffe066); a.m.y(0.036, 0.036, 0.02, 0, -0.05, 0, ORV, { k: 1 }); a.m.y(0.036, 0.036, 0.02, 0, 0.05, 0, ORV, { k: 1 }); a.partie('corps');
    },
    rainbowCannon: function (a) {
      var m = a.m, l = a.l, i, T = [0xff4d4d, 0xffa24d, 0xffef5a, 0x4dff80, 0x4dd2ff, 0xa64dff];
      m.c(0.11, 0.12, 0.7, 0, 0, -0.32, 0xeef1f6, { k: 0.55, n: 22 }); m.c(0.13, 0.13, 0.05, 0, 0, 0.02, ORV, { k: 1, n: 22 }); m.c(0.09, 0.12, 0.06, 0, 0, 0.07, 0x3a3f4a, { k: 0.8, n: 22 }); T.forEach(function (c, i) { l.a(0.12, 0.017, 0, 0, -0.1 - i * 0.09, c, { n: 24 }); m.a(0.118, 0.012, 0, 0, -0.145 - i * 0.09, 0x8a93a0, { k: 1, n: 24 }); });
      m.c(0.16, 0.115, 0.13, 0, 0, -0.73, ORV, { k: 1, n: 22 }); l.c(0.13, 0.05, 0.03, 0, 0, -0.785, 0xffffff, { n: 22 }); for (i = 0; i < 6; i++) l.c(0.02, 0.02, 0.02, cos(i / 6 * PI * 2) * 0.095, sin(i / 6 * PI * 2) * 0.095, -0.8, T[i], { n: 8 });
      poignee(m, 0, 0x3a3f4a, { y: -0.2 }); pontet(m, -0.09, -0.11); m.b(0.05, 0.12, 0.06, 0, -0.16, -0.45, 0x3a3f4a, { b: 0.016 }); m.b(0.05, 0.05, 0.2, 0, 0.15, -0.2, 0x3a3f4a, { b: 0.014 }); m.b(0.03, 0.06, 0.03, 0, 0.12, -0.12, ORV, { k: 1 }); m.b(0.03, 0.06, 0.03, 0, 0.12, -0.28, ORV, { k: 1 });
    },
    thunderRifle: function (a) {
      var m = a.m, l = a.l, i, j = 0xffe94a;
      m.b(0.09, 0.12, 0.42, 0, 0.01, -0.2, 0x2f3b5c, { b: 0.02, k: 0.7 }); m.b(0.096, 0.03, 0.4, 0, -0.02, -0.2, ORV, { b: 0.006, k: 1 }); poignee(m, 0, NOIR); pontet(m, -0.1, -0.05); crosse(m, 0, 0x2f3b5c); rail(m, -0.02, -0.38, 0.078);
      for (i = -1; i < 2; i += 2) { m.b(0.022, 0.05, 0.46, i * 0.045, 0.02, -0.62, ACIER, { k: 1, b: 0.008 }); for (var q = 0; q < 4; q++) m.a(0.02, 0.008, i * 0.045, 0.02, -0.46 - q * 0.1, 0xb8652c, { k: 1, r: [0, 0, 0] }); m.b(0.03, 0.09, 0.06, i * 0.05, 0.02, -0.85, ORV, { k: 1, r: [0, i * 0.3, 0] }); }
      l.c(0.014, 0.014, 0.44, 0, 0.02, -0.62, j, { n: 8 }); for (i = 0; i < 4; i++) l.b(0.012, 0.05, 0.02, i % 2 ? 0.012 : -0.012, 0.02, -0.46 - i * 0.1, 0xffffff, { r: [0, 0, i % 2 ? 0.7 : -0.7], b: 0.002 }); l.b(0.1, 0.02, 0.02, 0, 0.02, -0.2, j, { r: [0, 0, 0.5], b: 0.002 }); l.b(0.1, 0.02, 0.02, 0, 0.05, -0.26, j, { r: [0, 0, 0.5], b: 0.002 });
      culasseTirage(a, -0.14, 0.05); a.partie('chargeur', 0, -0.09, -0.24); a.m.b(0.056, 0.13, 0.09, 0, -0.02, 0, NOIR, { k: 0.6 }); a.l.b(0.062, 0.02, 0.06, 0, -0.01, 0, j, { b: 0.003 }); a.l.b(0.062, 0.02, 0.06, 0, -0.045, 0, j, { b: 0.003 }); a.partie('corps');
    },
    frostCannon: function (a) {
      var m = a.m, l = a.l, i, an, g = 0x9fe8ff;
      m.c(0.1, 0.12, 0.56, 0, 0.0, -0.28, 0x5b86ad, { k: 0.7, n: 8 }); m.c(0.13, 0.13, 0.06, 0, 0, 0.01, 0x9db6cb, { k: 0.7, n: 8 }); m.c(0.135, 0.11, 0.12, 0, 0, -0.6, 0x9db6cb, { k: 0.7, n: 8 }); l.c(0.1, 0.04, 0.03, 0, 0, -0.655, g, { n: 8 }); [-0.16, -0.32, -0.46].forEach(function (z) { l.a(0.116, 0.012, 0, 0, z, g, { n: 8 }); });
      for (i = 0; i < 8; i++) { an = i / 8 * PI * 2; m.p(0.032, 0.16 + (i % 2) * 0.07, cos(an) * 0.12, sin(an) * 0.12, -0.67, 0xc8f0ff, { r: [-PI / 2 + sin(an) * 0.35, 0, -cos(an) * 0.35], n: 4, k: 0.6 }); } for (i = 0; i < 4; i++) m.p(0.03, 0.12 + (i % 2) * 0.05, 0.02 * (i % 2 ? 1 : -1), 0.13, -0.08 - i * 0.12, 0xc8f0ff, { r: [0.3, 0, i % 2 ? -0.3 : 0.3], n: 4, k: 0.6 });
      poignee(m, 0, 0x2f4d6b, { y: -0.19 }); pontet(m, -0.09, -0.1); m.b(0.05, 0.12, 0.06, 0, -0.15, -0.4, 0x2f4d6b, { b: 0.016 });
    },
    celestialBow: function (a) {
      var m = a.m, l = a.l, i, s, n = 7, c = 0xbfe9ff;
      m.b(0.05, 0.24, 0.07, 0, 0, -0.1, 0x3f3672, { b: 0.018 }); for (i = 0; i < 5; i++) m.b(0.056, 0.012, 0.076, 0, -0.07 + i * 0.035, -0.1, ORV, { k: 1, b: 0.003 });
      for (s = -1; s < 2; s += 2) { var y = 0.12, z = -0.1, an = 0.55; for (i = 0; i < n; i++) { var L = 0.1; m.b(0.04 - i * 0.003, L * 1.1, 0.045 - i * 0.004, 0, s * (y + cos(an) * L / 2), z - sin(an) * L / 2, i % 2 ? ORV : 0xf4e2a4, { r: [s * -an * -1 * -1, 0, 0], k: 0.9, b: 0.01 }); if (i % 2) l.b(0.05, 0.03, 0.02, 0, s * (y + cos(an) * L / 2), z - sin(an) * L / 2 - 0.02, c, { b: 0.004 }); y += cos(an) * L; z -= sin(an) * L; an -= 0.28; } a['b' + s] = [y, z]; l.y(0.004, 0.004, Math.hypot(y, z + 0.0) * 1, 0, s * y / 2, z / 2 + 0.0, 0xffffff, { r: [s * Math.atan2(z, y), 0, 0], n: 4 }); m.p(0.03, 0.1, 0, s * (y + 0.03), z, ORV, { r: [s < 0 ? PI : 0, 0, 0], k: 1, n: 4 }); }
      l.c(0.01, 0.01, 0.62, 0, 0, -0.3, 0xffffff, { n: 6 }); l.p(0.04, 0.12, 0, 0, -0.65, c, { r: [-PI / 2, 0, 0], n: 4 }); m.a(0.06, 0.012, 0, 0, -0.16, ORV, { k: 1, n: 16 });
    },
    dragonBreath: function (a) {
      var m = a.m, l = a.l, i, s, r = 0x9a2f22, r2 = 0x6f1d17, o = 0xe8b23a;
      m.b(0.13, 0.13, 0.4, 0, 0.02, -0.2, r, { b: 0.034, k: 0.25 }); for (i = 0; i < 5; i++) m.p(0.026, 0.1, 0, 0.11, -0.03 - i * 0.08, o, { r: [0.5, 0, 0], n: 4, k: 0.7 }); for (i = 0; i < 6; i++) for (s = -1; s < 2; s += 2) m.b(0.014, 0.05, 0.05, s * 0.064, 0.04 - (i % 2) * 0.035, -0.06 - i * 0.055, r2, { r: [0.785, 0, 0], b: 0.005, k: 0.3 });
      m.b(0.17, 0.1, 0.18, 0, 0.055, -0.48, r, { b: 0.034, k: 0.25 }); m.b(0.13, 0.07, 0.2, 0, 0.045, -0.62, r, { b: 0.026, k: 0.25, r: [-0.1, 0, 0] }); m.b(0.12, 0.04, 0.24, 0, -0.045, -0.56, r2, { b: 0.014, r: [-0.28, 0, 0] });
      for (s = -1; s < 2; s += 2) { l.b(0.012, 0.024, 0.045, s * 0.083, 0.078, -0.52, 0xfff07a, { r: [0.3, 0, 0], b: 0.004 }); m.b(0.03, 0.02, 0.09, s * 0.072, 0.1, -0.52, r2, { r: [0.35, s * 0.2, 0] }); m.corne(0.026, 0.2, 4, s * 0.06, 0.09, -0.42, o, [0.9, 0, s * -0.5], [0.22, 0, 0], { k: 0.6 }); for (i = 0; i < 4; i++) { m.p(0.012, 0.05, s * 0.05, -0.002, -0.55 - i * 0.045, 0xfff6e0, { r: [PI, 0, 0], n: 4 }); m.p(0.01, 0.035, s * 0.046, -0.01, -0.57 - i * 0.04, 0xfff6e0, { n: 4 }); } m.b(0.012, 0.012, 0.02, s * 0.03, 0.08, -0.72, 0x2a0c0a); }
      l.c(0.04, 0.03, 0.1, 0, 0.0, -0.56, 0xff8a2a, { n: 10 }); poignee(m, 0, 0x3a2018); pontet(m, -0.1, -0.045); m.c(0.05, 0.06, 0.06, 0, 0.02, 0.03, o, { k: 0.9 });
    },
    pickaxe: function (a) {
      var m = a.m, i, s; m.c(0.028, 0.034, 0.84, 0, 0, -0.22, BOIS, { n: 8 }); for (i = 0; i < 5; i++) m.c(0.037, 0.037, 0.018, 0, 0, 0.12 - i * 0.032, 0x4a2c18, { n: 8 }); m.c(0.04, 0.036, 0.03, 0, 0, 0.2, ACIER, { k: 0.8, n: 8 });
      m.b(0.1, 0.13, 0.13, 0, 0, -0.58, ACIER, { b: 0.024, k: 0.8 }); m.b(0.106, 0.03, 0.05, 0, 0, -0.505, LAITON, { k: 1 }); vis(m, 0.056, 0, -0.58, 0.018);
      for (s = -1; s < 2; s += 2) { m.b(0.17, 0.085, 0.1, s * 0.12, 0, -0.585, GRIS, { b: 0.02, k: 0.85, r: [0, s * -0.12, 0] }); m.b(0.13, 0.065, 0.075, s * 0.24, 0, -0.562, CLAIR, { b: 0.016, k: 0.95, r: [0, s * -0.3, 0] }); m.pose(lisse(new K.Cyl(0.001, 0.045, 0.14, 4, 1)), s * 0.345, 0, -0.52, 0xdfe5ec, { r: [0, s * -0.42, s * -PI / 2], k: 1 }); }
    },
    sacredGrenade: function (a) {
      var m = a.m, l = a.l, i, an; m.pose(lisse(new K.Sphere(0.16, 20, 14)), 0, 0, 0, 0xf0b93a, { k: 1 }); for (i = 0; i < 3; i++) m.a(0.163, 0.012, 0, 0, 0, 0xfff0c0, { r: [0, i * PI / 3, 0], k: 1, n: 26 }); m.a(0.166, 0.02, 0, 0, 0, 0xc98a1e, { r: [PI / 2, 0, 0], k: 1, n: 26 }); for (i = 0; i < 6; i++) { an = i / 6 * PI * 2; l.pose(lisse(new K.Sphere(0.022, 8, 6)), cos(an) * 0.172, 0, sin(an) * 0.172, i % 2 ? 0xff5a6a : 0x6ad0ff); }
      m.y(0.045, 0.06, 0.05, 0, 0.175, 0, 0xc98a1e, { k: 1 }); m.b(0.035, 0.16, 0.03, 0, 0.27, 0, 0xfff0c0, { k: 1 }); m.b(0.12, 0.035, 0.03, 0, 0.29, 0, 0xfff0c0, { k: 1 }); m.b(0.02, 0.13, 0.02, 0.085, 0.13, 0, ACIER, { k: 1, r: [0, 0, 0.45] }); m.a(0.03, 0.006, -0.06, 0.19, 0, CLAIR, { k: 1 }); l.a(0.2, 0.012, 0, 0.4, 0, 0xfff6c0, { r: [PI / 2, 0, 0], n: 26 });
      for (i = -1; i < 2; i += 2) for (var q = 0; q < 3; q++) l.b(0.16 - q * 0.03, 0.04, 0.012, i * (0.22 + q * 0.01), 0.08 - q * 0.045, 0.02, 0xffffff, { r: [0, 0, i * (0.5 - q * 0.25)], b: 0.004 });
    }
  };

  // les armes trouvées, fabriquées ou gagnées : mêmes matières, même soin
  var ARC = [0xff4d4d, 0xffa24d, 0xffef5a, 0x4dff80, 0x4dd2ff, 0xa64dff];
  function manche(m, z0, z1, r, c, c2) { var l = z0 - z1, i, n = Math.round(l / 0.05); m.c(r, r, l, 0, 0, (z0 + z1) / 2, c, { n: 10 }); for (i = 0; i < n; i++) m.a(r + 0.002, 0.007, 0, 0, z1 + (i + 0.5) * l / n, c2, { n: 12, m: 5, r: [0.25, 0, 0] }); }
  function etoile(p, r, e, x, y, z, c, o) { for (var i = 0; i < 5; i++) { var an = i / 5 * PI * 2 + PI / 2; p.p(r * 0.42, r, x + cos(an) * r * 0.62, y + sin(an) * r * 0.62, z, c, { r: [0, 0, an - PI / 2], n: 4, s: [1, 1, e], k: o }); } p.pose(boite(r * 0.75, r * 0.75, r * 0.6 * e, r * 0.14), x, y, z, c, { r: [0, 0, PI / 4], k: o }); }
  var AUTRES = {
    woodSword: function (a) {
      var m = a.m, i;
      m.b(0.03, 0.12, 0.62, 0, 0, -0.48, BOIS, { b: 0.012 }); m.b(0.046, 0.05, 0.6, 0, 0, -0.47, 0x935a2e, { b: 0.012 }); m.b(0.028, 0.085, 0.085, 0, 0, -0.79, BOIS, { r: [PI / 4, 0, 0], b: 0.012 });
      for (i = 0; i < 4; i++) m.b(0.05, 0.006, 0.13, 0, 0.012 - i * 0.009, -0.27 - i * 0.12, BOIS2, { b: 0.001 }); m.b(0.036, 0.02, 0.03, 0, 0.055, -0.55, BOIS2, { r: [0.6, 0, 0] }); m.b(0.036, 0.02, 0.026, 0, -0.056, -0.38, BOIS2, { r: [-0.6, 0, 0] });
      m.b(0.06, 0.3, 0.055, 0, 0, -0.15, BOIS2, { b: 0.016 }); m.b(0.066, 0.05, 0.062, 0, 0.13, -0.15, ACIER, { k: 0.8, b: 0.01 }); m.b(0.066, 0.05, 0.062, 0, -0.13, -0.15, ACIER, { k: 0.8, b: 0.01 }); vis(m, 0.034, 0, -0.15, 0.016);
      manche(m, 0.1, -0.12, 0.024, BOIS2, 0xc9a26a); m.pose(boite(0.062, 0.062, 0.05, 0.02), 0, 0, 0.12, ACIER, { k: 0.8 });
    },
    stoneHammer: function (a) {
      var m = a.m, i, s;
      manche(m, 0.14, -0.2, 0.026, BOIS, 0x4a3524); m.c(0.024, 0.024, 0.5, 0, 0, -0.42, BOIS, { n: 10 }); m.c(0.034, 0.034, 0.04, 0, 0, 0.15, ACIER, { k: 0.8 });
      m.b(0.2, 0.4, 0.2, 0, 0, -0.66, 0x7e8794, { b: 0.035 }); for (s = -1; s < 2; s += 2) { m.b(0.235, 0.09, 0.235, 0, s * 0.18, -0.66, 0x68717d, { b: 0.03 }); m.b(0.212, 0.022, 0.212, 0, s * 0.115, -0.66, ACIER, { k: 0.9, b: 0.005 }); }
      for (i = 0; i < 5; i++) m.b(0.03 + i % 2 * 0.02, 0.05, 0.02, -0.07 + i * 0.035, -0.06 + (i * 37 % 11) * 0.012, -0.762, 0x5a626d, { r: [0, 0, i * 1.3], b: 0.006 }); for (i = 0; i < 4; i++) { m.b(0.02, 0.02, 0.21, i < 2 ? 0.1 : -0.1, i % 2 ? 0.05 : -0.05, -0.66, 0x5a626d, { r: [0, 0, i], b: 0.004 }); }
      m.a(0.045, 0.014, 0, 0, -0.55, 0xc9a26a, { r: [0, 0, 0] }); m.a(0.045, 0.014, 0, 0, -0.525, 0xb08a54); m.b(0.06, 0.06, 0.04, 0, 0, -0.78, ACIER, { k: 0.9 });
    },
    sandShotgun: function (a) {
      var m = a.m, i, s, c = 0xe3c98a;
      for (s = -1; s < 2; s += 2) { m.c(0.03, 0.034, 0.52, s * 0.033, 0.035, -0.5, 0x8a6a3c, { k: 0.8 }); m.c(0.021, 0.021, 0.004, s * 0.033, 0.035, -0.762, 0x07080a); m.a(0.032, 0.007, s * 0.033, 0.035, -0.75, LAITON, { k: 1 }); }
      m.b(0.12, 0.11, 0.28, 0, 0.015, -0.13, c, { b: 0.024 }); m.b(0.126, 0.03, 0.26, 0, -0.01, -0.13, 0xb8904e, { b: 0.007 }); m.b(0.1, 0.06, 0.24, 0, -0.03, -0.42, BOIS, { b: 0.018 }); for (i = 0; i < 4; i++) m.b(0.104, 0.03, 0.012, 0, -0.035, -0.34 - i * 0.045, BOIS2, { b: 0.003 });
      poignee(m, 0.02, BOIS); pontet(m, -0.08, -0.04); m.b(0.066, 0.12, 0.2, 0, -0.03, 0.14, BOIS, { b: 0.022, r: [0.2, 0, 0] }); m.a(0.062, 0.008, 0, 0.012, -0.3, LAITON, { k: 1 }); vis(m, 0.064, 0.035, -0.05); vis(m, 0.064, 0.035, -0.21);
      m.pose(lisse(new K.Cyl(0.045, 0.045, 0.1, 12, 1)), 0, 0.12, -0.12, 0xf2e2b4); m.y(0.05, 0.05, 0.018, 0, 0.17, -0.12, LAITON, { k: 1 }); m.y(0.05, 0.05, 0.018, 0, 0.075, -0.12, LAITON, { k: 1 });
    },
    ironPistol: function (a) {
      var m = a.m, i;
      m.b(0.07, 0.05, 0.3, 0, -0.005, -0.16, 0xa9b1bc, { b: 0.012, k: 0.9 }); poignee(m, 0, BOIS2); pontet(m, -0.1, -0.025); m.c(0.022, 0.026, 0.34, 0, 0.055, -0.32, 0xc6ccd4, { k: 1 }); m.a(0.026, 0.006, 0, 0.055, -0.48, LAITON, { k: 1 }); m.c(0.014, 0.014, 0.004, 0, 0.055, -0.492, 0x07080a);
      m.c(0.055, 0.055, 0.12, 0, 0.04, -0.13, 0x8d96a3, { k: 1, n: 12 }); for (i = 0; i < 6; i++) { var an = i / 6 * PI * 2; m.c(0.011, 0.011, 0.126, cos(an) * 0.048, 0.04 + sin(an) * 0.048, -0.13, 0x2a2e35, { k: 0.6, n: 6 }); }
      m.b(0.016, 0.012, 0.3, 0, 0.082, -0.32, 0x8d96a3, { k: 0.9 }); m.b(0.012, 0.03, 0.02, 0, 0.1, -0.46, ACIER, { k: 0.8 }); m.b(0.022, 0.06, 0.024, 0, 0.085, -0.02, 0x8d96a3, { r: [-0.6, 0, 0], k: 1 }); vis(m, 0.038, 0, -0.05); vis(m, 0.038, 0, -0.24);
    },
    confettiCannon: function (a) {
      var m = a.m, l = a.l, i, an, V = 0x7a3fd0, R = 0xff5fae;
      for (i = 0; i < 6; i++) m.c(0.085 + i * 0.008 + 0.008, 0.085 + i * 0.008, 0.09, 0, 0.02, -0.12 - i * 0.09, i % 2 ? 0xcdc4dc : R, { n: 18, k: 0.25 }); m.c(0.17, 0.13, 0.12, 0, 0.02, -0.68, V, { n: 18, k: 0.4 }); m.a(0.168, 0.016, 0, 0.02, -0.735, ORV, { k: 1, n: 22 }); m.c(0.125, 0.125, 0.004, 0, 0.02, -0.742, 0x160b28, { n: 18 });
      for (i = 0; i < 9; i++) { an = i * 2.4; l.b(0.035, 0.035, 0.006, cos(an) * (0.03 + i * 0.009), 0.02 + sin(an) * (0.03 + i * 0.009), -0.735 - (i % 3) * 0.02, ARC[i % 6], { r: [i, i * 0.7, i], b: 0.002 }); }
      m.c(0.1, 0.08, 0.08, 0, 0.02, -0.04, V, { n: 18, k: 0.4 }); m.pose(lisse(new K.Cyl(0.03, 0.06, 0.05, 12, 1)), 0, 0.02, 0.02, ORV, { r: [PI / 2, 0, 0], k: 1 }); m.a(0.028, 0.008, 0, -0.03, 0.075, ORV, { k: 1, r: [0, PI / 2, 0] }); m.y(0.006, 0.006, 0.07, 0, 0.0, 0.06, 0xf6f2ff, { r: [0.4, 0, 0] });
      poignee(m, 0, V, { y: -0.17 }); pontet(m, -0.09, -0.075); m.b(0.05, 0.11, 0.055, 0, -0.13, -0.42, V, { b: 0.016 }); for (i = 0; i < 5; i++) { etoile(l, 0.022, 0.5, i % 2 ? 0.085 : -0.085, 0.09, -0.16 - i * 0.09, ARC[(i + 2) % 6]); }
    },
    sapStaff: function (a) {
      var m = a.m, l = a.l, i, an, E = 0x5d3d22, E2 = 0x7a5530, V = 0x7dff6a;
      m.c(0.026, 0.032, 0.42, 0, 0, 0.0, E, { n: 7 }); m.c(0.03, 0.026, 0.3, 0.008, 0.006, -0.34, E2, { n: 7 }); m.c(0.036, 0.03, 0.12, 0, 0.004, -0.53, E, { n: 7 }); m.c(0.04, 0.03, 0.05, 0, 0, 0.22, E, { n: 7 });
      for (i = 0; i < 14; i++) { an = i * 0.75; m.b(0.018, 0.018, 0.055, cos(an) * 0.034, sin(an) * 0.034, 0.12 - i * 0.05, E2, { r: [sin(an) * -0.5, cos(an) * 0.5, an], b: 0.006 }); if (i % 3 === 0) l.b(0.02, 0.02, 0.02, cos(an + 2) * 0.034, sin(an + 2) * 0.034, 0.12 - i * 0.05, V, { b: 0.006, r: [an, 0, an] }); }
      for (i = 0; i < 5; i++) { an = i / 5 * PI * 2; m.corne(0.022, 0.34, 5, cos(an) * 0.025, sin(an) * 0.025, -0.56, i % 2 ? E : E2, [-PI / 2 + sin(an) * 0.95, 0, -cos(an) * 0.95], [sin(an) * -0.42, 0, cos(an) * 0.42], { n: 5 }); }
      l.pose(lisse(new K.Cyl(0.0001, 0.055, 0.09, 6, 1)), 0, 0, -0.76, V, { r: [-PI / 2, 0, 0] }); l.pose(lisse(new K.Cyl(0.0001, 0.055, 0.09, 6, 1)), 0, 0, -0.67, 0xc8ffb0, { r: [PI / 2, 0, 0] });
      for (i = 0; i < 4; i++) { an = i * 1.7 + 0.4; m.b(0.055, 0.008, 0.1, cos(an) * 0.075, sin(an) * 0.075, -0.4 - i * 0.045, i % 2 ? 0x3f9a3a : 0x5cc24a, { r: [0.5, an, an], b: 0.003, t: [0.6, 0.6] }); } m.a(0.036, 0.01, 0, 0, -0.18, 0xc9a26a); m.a(0.036, 0.01, 0, 0, -0.2, 0xb08a54);
    },
    paintCannon: function (a) {
      var m = a.m, l = a.l, i, s, c = 0xbfc6d2;
      m.b(0.11, 0.12, 0.42, 0, 0.0, -0.18, c, { b: 0.026, k: 0.35 }); m.b(0.116, 0.03, 0.4, 0, -0.035, -0.18, 0xff5fae, { b: 0.008, k: 0.2 }); poignee(m, 0, NOIR); pontet(m, -0.1, -0.055); m.c(0.05, 0.05, 0.2, 0, 0.01, -0.47, NOIR, { k: 0.7, n: 16 }); m.c(0.085, 0.055, 0.12, 0, 0.01, -0.62, 0xff5fae, { k: 0.4, n: 16 }); m.a(0.084, 0.01, 0, 0.01, -0.68, CLAIR, { k: 1, n: 20 }); l.c(0.066, 0.03, 0.02, 0, 0.01, -0.672, 0xffc4e4, { n: 16 });
      [0xff4d4d, 0xffd84a, 0x4aa8ff].forEach(function (q, i) { var z = -0.05 - i * 0.115; l.y(0.042, 0.042, 0.1, 0, 0.13, z, q, { n: 14 }); m.y(0.048, 0.048, 0.02, 0, 0.19, z, NOIR, { k: 0.7, n: 14 }); m.y(0.048, 0.048, 0.02, 0, 0.075, z, ACIER, { k: 0.9, n: 14 }); m.y(0.016, 0.016, 0.03, 0, 0.21, z, CLAIR, { k: 1 }); m.b(0.008, 0.1, 0.012, 0.044, 0.13, z, CLAIR, { k: 1 }); m.b(0.008, 0.1, 0.012, -0.044, 0.13, z, CLAIR, { k: 1 }); m.b(0.012, 0.05, 0.04, 0.06, 0.02, z, q, { b: 0.004 }); m.b(0.01, 0.03, 0.018, 0.061, -0.015, z - 0.008, q, { b: 0.004 }); });
      for (s = -1; s < 2; s += 2) m.c(0.012, 0.012, 0.26, s * 0.062, 0.045, -0.42, s > 0 ? 0xffd84a : 0x4aa8ff, { k: 0.3, n: 8 }); m.b(0.05, 0.11, 0.05, 0, -0.09, -0.42, NOIR, { b: 0.014, r: [0.12, 0, 0] }); vis(m, 0.059, 0.03, 0.0); vis(m, -0.059, 0.03, 0.0);
    },
    bubbleLance: function (a) {
      var m = a.m, l = a.l, i, B = 0x2a7f9a, c = 0x9ff4ff;
      m.b(0.09, 0.11, 0.36, 0, 0, -0.15, B, { b: 0.026, k: 0.5 }); m.b(0.096, 0.026, 0.34, 0, -0.03, -0.15, ORV, { b: 0.006, k: 1 }); poignee(m, 0, 0x174a5c); pontet(m, -0.1, -0.05); m.c(0.03, 0.036, 0.42, 0, 0.0, -0.53, B, { k: 0.7 }); for (i = 0; i < 4; i++) m.a(0.04, 0.008, 0, 0, -0.38 - i * 0.09, ORV, { k: 1 });
      m.a(0.1, 0.018, 0, 0, -0.83, ORV, { k: 1, n: 26 }); l.a(0.1, 0.006, 0, 0, -0.848, 0xe8fdff, { n: 26 }); for (i = 0; i < 3; i++) m.b(0.2, 0.012, 0.012, 0, 0, -0.812, ORV, { k: 1, r: [0, 0, i * PI / 3], b: 0.003 }); m.c(0.03, 0.036, 0.1, 0, 0, -0.77, ORV, { k: 1 });
      m.a(0.06, 0.012, 0, 0.07, -0.02, ORV, { k: 1, r: [PI / 2, 0, 0], n: 20 }); m.a(0.06, 0.012, 0, 0.07, -0.26, ORV, { k: 1, r: [PI / 2, 0, 0], n: 20 }); [[0.056, -0.02], [0.042, -0.145], [0.056, -0.26]].forEach(function (q) { l.pose(lisse(new K.Sphere(q[0], 14, 10)), 0, 0.11, q[1], c); });
      crosse(m, 0, B);
    },
    rainbowBrush: function (a) {
      var m = a.m, l = a.l, i, an;
      manche(m, 0.18, -0.12, 0.028, 0xd99a34, 0x8a4f1c); m.c(0.03, 0.026, 0.22, 0, 0, -0.23, 0xe8b23a, { k: 0.5, n: 14 }); m.c(0.05, 0.03, 0.05, 0, 0, -0.355, CLAIR, { k: 1, n: 16 }); m.c(0.062, 0.05, 0.12, 0, 0, -0.43, CLAIR, { k: 1, n: 16 }); m.a(0.058, 0.008, 0, 0, -0.41, ACIER, { k: 1 }); m.a(0.062, 0.008, 0, 0, -0.47, ACIER, { k: 1 }); m.a(0.026, 0.008, 0, 0, 0.21, ORV, { k: 1, r: [0, PI / 2, 0] });
      for (i = 0; i < 18; i++) { an = i / 18 * PI * 2; m.p(0.018, 0.27, cos(an) * 0.046, sin(an) * 0.046, -0.61, ARC[i % 6], { r: [-PI / 2 + sin(an) * 0.1, 0, -cos(an) * 0.1], n: 4 }); } for (i = 0; i < 6; i++) { an = i / 6 * PI * 2; l.p(0.02, 0.32, cos(an) * 0.018, sin(an) * 0.018, -0.63, ARC[i], { r: [-PI / 2, 0, 0], n: 4 }); }
    },
    cometScepter: function (a) {
      var m = a.m, l = a.l, i, an, N = 0x2b2f6b, c = 0x9fe8ff;
      manche(m, 0.16, -0.1, 0.026, N, ORV); m.c(0.022, 0.022, 0.36, 0, 0, -0.28, N, { k: 0.6, n: 10 }); for (i = 0; i < 3; i++) m.a(0.026, 0.009, 0, 0, -0.16 - i * 0.11, ORV, { k: 1 }); m.pose(boite(0.055, 0.055, 0.055, 0.02), 0, 0, 0.19, ORV, { k: 1, r: [0.6, 0.6, 0] }); m.c(0.06, 0.024, 0.09, 0, 0, -0.49, ORV, { k: 1, n: 12 });
      l.pose(lisse(new K.Sphere(0.07, 12, 9)), 0, 0, -0.63, 0xeafcff); m.a(0.13, 0.011, 0, 0, -0.63, ORV, { k: 1, r: [0.5, 0.4, 0], n: 28 }); m.a(0.155, 0.009, 0, 0, -0.63, CLAIR, { k: 1, r: [-0.6, 1.1, 0], n: 28 });
      for (i = 0; i < 5; i++) { an = i / 5 * PI * 2; m.corne(0.018, 0.2, 4, cos(an) * 0.045, sin(an) * 0.045, -0.53, ORV, [-PI / 2 + sin(an) * 0.8, 0, -cos(an) * 0.8], [sin(an) * -0.4, 0, cos(an) * 0.4], { n: 5, k: 1 }); }
      for (i = 0; i < 4; i++) l.p(0.03 - i * 0.004, 0.2 + i * 0.03, 0.03 * (i % 2 ? 1 : -1), 0.1 + i * 0.012, -0.54 + i * 0.05, ARC[(i + 3) % 6], { r: [1.15, 0, i % 2 ? -0.2 : 0.2], n: 4 }); etoile(l, 0.05, 0.6, 0, 0, -0.8, 0xfff2a0);
    },
    prismLance: function (a) {
      var m = a.m, l = a.l, i, s, B = 0xaab4c4, c = 0x9ff4ff;
      m.b(0.08, 0.1, 0.4, 0, 0.01, -0.18, B, { b: 0.022, k: 0.6 }); m.b(0.086, 0.024, 0.38, 0, -0.02, -0.18, 0x2c5f8a, { b: 0.006, k: 0.6 }); poignee(m, 0, 0x26364a); pontet(m, -0.1, -0.045); crosse(m, 0, B); m.c(0.045, 0.05, 0.06, 0, 0.02, -0.41, ORV, { k: 1, n: 6 });
      for (i = 0; i < 3; i++) { var an = i / 3 * PI * 2 + PI / 2; m.b(0.018, 0.024, 0.5, cos(an) * 0.052, 0.02 + sin(an) * 0.052, -0.66, B, { k: 0.8, r: [0, 0, an], b: 0.006 }); m.p(0.02, 0.1, cos(an) * 0.044, 0.02 + sin(an) * 0.044, -0.95, ORV, { k: 1, n: 4, r: [-PI / 2 - sin(an) * 0.2, 0, cos(an) * 0.2] }); }
      ARC.forEach(function (q, i) { l.pose(lisse(new K.Cyl(0.03, 0.03, 0.055, 3, 1)), 0, 0.02, -0.47 - i * 0.07, q, { r: [-PI / 2, 0, i * 0.35] }); }); l.p(0.034, 0.2, 0, 0.02, -0.99, c, { r: [-PI / 2, 0, 0], n: 3 }); l.p(0.03, 0.09, 0, 0.1, -0.14, c, { n: 3 }); m.a(0.032, 0.008, 0, 0.066, -0.14, ORV, { k: 1, r: [PI / 2, 0, 0] });
      for (s = -1; s < 2; s += 2) l.b(0.006, 0.016, 0.2, s * 0.044, 0.035, -0.2, c, { b: 0.002 });
    },
    shardBlaster: function (a) {
      var m = a.m, l = a.l, i, an, c = 0x8ff0ff, B = 0x33506e;
      m.b(0.11, 0.13, 0.34, 0, 0.0, -0.14, B, { b: 0.026, k: 0.7 }); m.b(0.116, 0.03, 0.32, 0, -0.03, -0.14, CLAIR, { b: 0.008, k: 1 }); poignee(m, 0, NOIR); pontet(m, -0.09, -0.06); m.b(0.07, 0.12, 0.2, 0, -0.03, 0.14, B, { b: 0.024, r: [0.2, 0, 0], k: 0.5 }); m.b(0.076, 0.15, 0.03, 0, -0.05, 0.25, NOIR, { b: 0.01, r: [0.2, 0, 0] });
      m.c(0.085, 0.07, 0.3, 0, 0.01, -0.45, 0x24384e, { k: 0.8, n: 8 }); m.a(0.09, 0.014, 0, 0.01, -0.58, CLAIR, { k: 1, n: 8 }); for (i = 0; i < 7; i++) { an = i / 6 * PI * 2; var r = i === 6 ? 0 : 0.05; l.p(0.024, i === 6 ? 0.2 : 0.14, cos(an) * r, 0.01 + sin(an) * r, -0.65, i % 2 ? c : 0xe4fdff, { r: [-PI / 2 + sin(an) * 0.2 * (r ? 1 : 0), 0, -cos(an) * 0.2 * (r ? 1 : 0)], n: 5 }); }
      for (i = 0; i < 5; i++) l.p(0.024 + (i % 2) * 0.01, 0.1 + (i * 7 % 4) * 0.025, (i % 2 ? 1 : -1) * 0.022, 0.1, -0.04 - i * 0.055, i % 2 ? c : 0xbdf7ff, { r: [0.35 - i * 0.12, 0, i % 2 ? -0.4 : 0.4], n: 5 }); vis(m, 0.058, 0.03, 0.0); vis(m, 0.058, 0.03, -0.28);
      a.partie('pompe'); a.m.b(0.09, 0.06, 0.18, 0, -0.085, -0.43, NOIR, { b: 0.018 }); for (i = 0; i < 4; i++) a.m.b(0.094, 0.04, 0.012, 0, -0.09, -0.37 - i * 0.038, ACIER, { b: 0.003, k: 0.5 }); a.partie('corps');
    },
    harponAtl: function (a) {
      var m = a.m, l = a.l, i, s, B = 0x1f6e7c, c = 0x5ff0e0;
      m.b(0.085, 0.1, 0.44, 0, 0.0, -0.18, B, { b: 0.024, k: 0.6 }); m.b(0.09, 0.024, 0.42, 0, -0.03, -0.18, ORV, { b: 0.006, k: 1 }); poignee(m, 0, 0x123f48); pontet(m, -0.1, -0.05); crosse(m, 0, B); m.b(0.05, 0.03, 0.42, 0, 0.035, -0.58, ORV, { k: 1, b: 0.008 }); m.b(0.06, 0.05, 0.1, 0, 0.02, -0.76, B, { k: 0.6, b: 0.012 });
      for (s = -1; s < 2; s += 2) { m.corne(0.022, 0.24, 4, s * 0.03, 0.03, -0.72, ORV, [0.3, 0, -s * 1.3], [0.28, 0, 0], { n: 6, k: 1 }); m.y(0.004, 0.004, 0.36, s * 0.125, 0.06, -0.52, 0xe8e2cc, { r: [PI / 2, 0, s * -0.62], n: 5 }); l.b(0.006, 0.014, 0.18, s * 0.046, 0.022, -0.2, c, { b: 0.002 }); }
      m.a(0.05, 0.02, 0.0, -0.09, -0.36, 0xd8c79a, { r: [0, PI / 2, 0], n: 16 }); m.pose(lisse(new K.Cyl(0.06, 0.06, 0.012, 16, 1)), 0.028, -0.09, -0.36, ORV, { r: [0, 0, PI / 2], k: 1 }); m.pose(lisse(new K.Cyl(0.06, 0.06, 0.012, 16, 1)), -0.028, -0.09, -0.36, ORV, { r: [0, 0, PI / 2], k: 1 });
      a.partie('chargeur', 0, 0.062, -0.6); m = a.m; m.c(0.013, 0.013, 0.72, 0, 0, 0, CLAIR, { k: 1, n: 8 }); m.p(0.036, 0.15, 0, 0, -0.42, CLAIR, { k: 1, n: 4, r: [-PI / 2, 0, 0] }); for (s = -1; s < 2; s += 2) { m.p(0.014, 0.09, s * 0.034, 0, -0.35, CLAIR, { k: 1, n: 4, r: [PI / 2, 0, s * 0.5] }); } a.l.a(0.018, 0.006, 0, 0, -0.32, c); a.partie('corps');
    },
    canonBulles: function (a) {
      var m = a.m, l = a.l, i, B = 0x2f6fae, c = 0xa8f2ff;
      m.c(0.1, 0.11, 0.36, 0, 0.01, -0.2, B, { k: 0.6, n: 18 }); [-0.03, -0.2, -0.37].forEach(function (z) { m.a(0.108, 0.013, 0, 0.01, z, ORV, { k: 1, n: 22 }); }); m.c(0.09, 0.1, 0.05, 0, 0.01, 0.01, 0x1d4a78, { k: 0.7, n: 18 }); m.c(0.07, 0.095, 0.1, 0, 0.01, -0.43, 0x1d4a78, { k: 0.7, n: 18 }); m.c(0.15, 0.075, 0.18, 0, 0.01, -0.57, ORV, { k: 1, n: 20 }); m.c(0.128, 0.128, 0.004, 0, 0.01, -0.662, 0x0b2036, { n: 20 }); l.a(0.146, 0.01, 0, 0.01, -0.66, c, { n: 26 });
      [[0.05, 0, 0.0], [0.034, 0.07, 0.04], [0.026, -0.06, 0.05], [0.03, 0.01, -0.07], [0.02, -0.075, -0.03]].forEach(function (q) { l.pose(lisse(new K.Sphere(q[0], 12, 9)), q[1], 0.01 + q[2], -0.66, 0xd4faff); });
      l.pose(lisse(new K.Sphere(0.075, 16, 12)), 0, 0.17, -0.2, c); m.y(0.05, 0.06, 0.04, 0, 0.115, -0.2, ORV, { k: 1, n: 16 }); m.a(0.077, 0.008, 0, 0.17, -0.2, ORV, { k: 1, n: 22 }); m.a(0.077, 0.008, 0, 0.17, -0.2, ORV, { k: 1, n: 22, r: [0, PI / 2, 0] }); m.y(0.018, 0.018, 0.025, 0, 0.255, -0.2, ORV, { k: 1 });
      poignee(m, 0, 0x1d3550, { y: -0.18 }); pontet(m, -0.09, -0.09); m.b(0.05, 0.12, 0.055, 0, -0.14, -0.36, 0x1d3550, { b: 0.016 }); for (i = 0; i < 6; i++) { var an = i / 6 * PI * 2; l.pose(lisse(new K.Cyl(0.013, 0.013, 0.01, 10, 1)), cos(an) * 0.106, 0.01 + sin(an) * 0.106, -0.115, c, { r: [0, 0, an + PI / 2] }); }
    },
    tridentAtl: function (a) {
      var m = a.m, l = a.l, i, s, c = 0x5ff0e0, T = 0x1f8f8a;
      m.c(0.02, 0.02, 0.86, 0, 0, -0.18, ORV, { k: 1, n: 12 }); manche(m, 0.14, -0.14, 0.024, T, 0x0f4d55); m.p(0.03, 0.1, 0, 0, 0.3, ORV, { k: 1, r: [PI / 2, 0, 0], n: 6 }); [0.24, -0.3, -0.42].forEach(function (z) { m.a(0.026, 0.01, 0, 0, z, ORV, { k: 1 }); }); l.pose(boite(0.05, 0.05, 0.05, 0.018), 0, 0, -0.36, c, { r: [0.78, 0.6, 0] });
      m.b(0.08, 0.055, 0.1, 0, 0, -0.58, ORV, { k: 1, b: 0.018 }); l.pose(lisse(new K.Sphere(0.032, 10, 8)), 0, 0.03, -0.58, c); m.b(0.04, 0.03, 0.34, 0, 0, -0.78, ORV, { k: 1, b: 0.01, t: [0.7, 1] }); m.p(0.05, 0.17, 0, 0, -1.0, 0xf4e2a4, { k: 1, r: [-PI / 2, 0, 0], n: 4, s: [1, 1, 0.6] }); l.b(0.01, 0.034, 0.26, 0, 0, -0.78, c, { b: 0.002 });
      for (s = -1; s < 2; s += 2) { m.corne(0.03, 0.2, 4, s * 0.03, 0, -0.6, ORV, [-PI / 2, 0, -s * 1.35], [0, 0, 0], { n: 6, k: 1 }); m.b(0.05, 0.034, 0.05, s * 0.135, 0, -0.63, ORV, { k: 1, b: 0.014 }); m.b(0.032, 0.026, 0.24, s * 0.14, 0, -0.76, ORV, { k: 1, b: 0.009 }); m.p(0.042, 0.15, s * 0.14, 0, -0.95, 0xf4e2a4, { k: 1, r: [-PI / 2, 0, 0], n: 4 }); m.p(0.018, 0.07, s * 0.175, 0, -0.86, ORV, { k: 1, r: [PI / 2, 0, s * -0.6], n: 4 }); }
    }
  };
  Object.keys(AUTRES).forEach(function (k) { MODELES[k] = AUTRES[k]; });
  var faits = {};
  function modele(id) {
    if (!faits[id]) { var a = new Arme(); MODELES[id](a); faits[id] = a.fin(); }
    return faits[id].clone();
  }

  // ---------- les pièces mobiles ----------
  function piece(o, n) { if (!o) return null; var c = o.children; for (var i = 0; i < c.length; i++) if (c[i].name === n) return c[i]; return null; }
  var coup = 0, dernier = 0;
  function bouger(o, id, ch, dt) {
    if (!o) return; if (!o.mcP) o.mcP = { cu: piece(o, 'culasse'), ch: piece(o, 'chargeur'), po: piece(o, 'pompe') };
    var P = o.mcP, t = ch && ch.recharge > 0 ? 1 - ch.recharge / ch.temps : -1;
    if (P.ch && !P.ch.mcO) P.ch.mcO = P.ch.position.clone();
    if (P.cu) { var r = Math.min(1, coup * 1.3), fin = t > 0.8 ? sin((t - 0.8) / 0.2 * PI) : 0; P.cu.position.z = (id === 'sniper' ? 0.1 * sin(Math.min(1, Math.max(0, (1 - coup) * 1.6 - 0.35)) * PI) * (coup > 0 ? 1 : 0) : 0.075 * r) + fin * 0.08; if (id === 'sniper') P.cu.rotation.z = coup > 0 && coup < 0.85 ? 0.7 * sin(Math.min(1, (1 - coup) * 1.2) * PI) : 0; }
    if (P.po) { var q = coup > 0 && coup < 0.72 ? sin((0.72 - coup) / 0.72 * PI) : 0; if (t >= 0) q = Math.abs(sin(t * PI * 3)) * 0.6; P.po.position.z = q * 0.14; }
    if (P.ch) { var b = t < 0 ? 0 : t < 0.18 ? 0 : t < 0.38 ? (t - 0.18) / 0.2 : t < 0.5 ? 1 : t < 0.64 ? 1 - (t - 0.5) / 0.14 : 0; b = b * b; P.ch.position.set(P.ch.mcO.x, P.ch.mcO.y - b * 0.4, P.ch.mcO.z + b * 0.05); P.ch.rotation.x = -b * 0.6; P.ch.visible = b < 0.98; }
  }

  // appelé très tôt (avant les icônes du menu), puis une seconde fois sans effet
  function preparer(kit) {
    if (K) return; K = kit; tmp = new K.Group(); C = new K.Couleur(); M4 = new K.Mat4();
    peau = matiere({ echelle: 0.35, force: 0.6 }); eclat = new K.Basic({ vertexColors: true });
    if (!REG.ACTIF) return;
    if (window.MCRealisme) window.MCRealisme.REG.A.details = false;   // les anciens petits détails feraient double emploi
    Object.keys(MODELES).forEach(function (id) { if (K.armes[id]) K.modele(id, function () { return modele(id); }); });
  }
  function jeu(g, kit) {
    if (game) return; preparer(kit); game = g; if (!REG.ACTIF) return;
    var PL = g.player; PL.heldMeshes = {}; try { PL.equip(); } catch (e) { console.error('armes', e); }
    var a0 = PL.animate, etait = 0;
    PL.animate = function (dt) {
      a0.apply(this, arguments); TEMPS.value += dt;
      if (!REG.PIECES) return;
      try {
        var id = this.item, w = K.armes[id]; if (!w) return;
        if (this.recoil > etait + 0.05) coup = 1; etait = this.recoil || 0;
        coup = coup > 0 ? Math.max(0, coup - dt / Math.min(0.75, Math.max(0.09, (w.cd || 0.3) * 0.8))) : 0;
        var ch = g.plus && g.plus.chargeur ? g.plus.chargeur(id) : null;
        bouger(this.viewModelItem, id, ch, dt); bouger(this.held3, id, ch, dt);
      } catch (e) { if (!dernier) { dernier = 1; console.error('armes', e); } }
    };
  }
  window.MCForge = { REG: REG, preparer: preparer, jeu: jeu, Pate: Pate, boite: boite, lisse: lisse, matiere: matiere, modele: modele, MODELES: MODELES, TEMPS: TEMPS, kit: function () { return K; } };
})();
