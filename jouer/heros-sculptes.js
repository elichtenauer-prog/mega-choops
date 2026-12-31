/* MEGA CHOOPS - les héros sculptés, style « aventurier réaliste » (décembre 2026). Suite de heros-corps.js.
   Le corps, les plis, l'usure et la poussière sont fabriqués par outils/heros-sculptes/cuire.py. Un fichier par héros,
   chargé seulement quand on en a besoin (version légère sur téléphone). En attendant, ou en cas d'échec, l'habit de heros-corps.js reste. */
(function () {
  'use strict';
  var M = window.MCHeros; if (!M) return;
  var _ = M._, IX = M.IX, doux = _.doux, mix = _.mix, plan = _.plan, poids = _.poids, abs = Math.abs, cos = Math.cos, sin = Math.sin, sqrt = Math.sqrt, min = Math.min, max = Math.max;
  var src = document.currentScript && document.currentScript.src || '', VERSION = (/v=(\d+)/.exec(src) || [0, 1])[1], EC = .62, SX = .200, SY = 1.462, faits = {}, demandes = {}, essais = {}, base = src.replace(/[^\/]*$/, '');
  M.portraits = M.portraits || {};
  // 0 à 3 : les héros ; 4 : l'armure, teintée en fer, or, diamant... ; 5 à 8 : le visage seul, sous les tenues de la boutique
  M.pret = function (v) { return faits[v] ? 1 : 0; };
  M.prets = function (v) { return M.pret(v) + 2 * M.pret(4) + 4 * M.pret(5 + v); };
  M.demander = function (v) {
    if (faits[v] || demandes[v] || (essais[v] || 0) > 3) return; demandes[v] = 1; essais[v] = (essais[v] || 0) + 1;
    var s = document.createElement('script'); s.src = base + 'heros-sculpte-' + v + (_.tel ? '-tel' : '') + '.js?v=' + VERSION; s.async = true; s.onerror = function () { s.remove(); setTimeout(function () { demandes[v] = 0; }, 8000); }; document.head.appendChild(s);
  };
  function octets(t) { var b = atob(t), n = b.length, a = new Uint8Array(n), i; for (i = 0; i < n; i++) a[i] = b.charCodeAt(i); return a.buffer; }
  function image(b64, fini) { var i = new Image(); i.onload = function () { fini(i); }; i.onerror = function () { fini(null); }; i.src = 'data:image/jpeg;base64,' + b64; }
  // les bras sont sculptés écartés : on les ramène le long du corps ; k = part du bras
  function auBras(p) { var s = p[0] < 0 ? -1 : 1, x = abs(p[0]) - SX, y = p[1] - SY, ax = sin(EC), ay = -cos(EC), t = x * ax + y * ay, d = sqrt(Math.pow(x * ay - y * ax, 2) + p[2] * p[2]); return { s: s, k: doux(-.045, .075, t) * doux(.125, .080, d - max(0, t - .4) * .5) }; }
  function tourne(p, s, a) { var c = cos(a), n = sin(a), x = abs(p[0]) - SX, y = p[1] - SY; return [s * (SX + x * c + y * n), SY - x * n + y * c, p[2]]; }
  function deuxCotes(p, f) { var g = doux(.022, -.022, p[0]), r; if (g > .999) return f('G'); if (g < .001) return f('D'); r = f('G').map(function (w) { return [w[0], w[1] * g]; }); f('D').forEach(function (w) { r.push([w[0], w[1] * (1 - g)]); }); return r; }
  function jambe(p) { return deuxCotes(p, function (k) { return poids('jambe' + k, plan(p, 'jambe')); }); }
  function corps(p) { return poids('corps', plan(p, 'corps')); }
  function cheveux(p) { p = plan(p, 'tete'); var a = doux(1.80, 1.74, p[1]), b = doux(1.66, 1.56, p[1]); return [[IX.tete, 1 - a], [IX.nat1, a * (1 - b)], [IX.nat2, a * b]]; }
  function mainDe(p, k) { // p : le long du corps, dans les mesures du jeu
    var q = plan(p, 'bras'), y = q[1], z = q[2], pc = doux(-.030, -.046, z) * doux(.853, .838, y), a = doux(.79, .774, y) * (1 - pc), b = doux(.752, .736, y); if (y > .845) return poids('bras' + k, q);
    return [[IX['main' + k], (1 - a) * (1 - pc)], [IX['pouce' + k], pc], [IX['doigts' + k], a * (1 - b)], [IX['bouts' + k], a * b]];
  }
  function attache(cl, p, o) { // rend les os d'un point ; o.p = sa place le long du corps, o.a = angle parcouru
    var k, a, b, c, s = p[0] < 0 ? 'G' : 'D';
    switch (cl) {
      case 0: return [[IX.tete, 1]];
      case 1: b = auBras(p); if (b.k < .002) return corps(p); o.a = b.k * EC; o.p = tourne(p, b.s, o.a); a = poids('bras' + s, plan(tourne(p, b.s, EC), 'bras')); if (b.k > .998) return a; return a.map(function (w) { return [w[0], w[1] * b.k]; }).concat(corps(p).map(function (w) { return [w[0], w[1] * (1 - b.k)]; }));
      case 2: return corps(p);
      case 3: return [[IX.torse, 1]];
      case 4: k = doux(1.565, 1.615, p[1]); return [[IX.tete, k], [IX.cou, (1 - k) * .6], [IX.torse, (1 - k) * .4]];
      case 5: a = doux(1.52, 1.40, p[1]); b = doux(1.33, 1.20, p[1]); return [[IX.cou, 1 - a], [IX.pan1, a * (1 - b)], [IX.pan2, a * b]];
      case 6: case 7: o.a = EC; o.p = tourne(p, p[0] < 0 ? -1 : 1, EC); return cl === 7 ? mainDe(o.p, s) : poids('bras' + s, plan(o.p, 'bras'));
      case 8: return jambe(p);
      case 9: return [[IX['tibia' + s], .75], [IX['cuisse' + s], .25]];
      case 10: a = doux(-.085, -.125, p[2]) * doux(.14, .10, p[1]); b = doux(.085, .135, p[1]); return [[IX['pied' + s], (1 - a) * (1 - b)], [IX['orteils' + s], a * (1 - b)], [IX['tibia' + s], b]];
      case 11: return [[IX.bassin, 1]];
      case 12: case 13: return cheveux(p);
      case 15: return [[IX['clav' + s], .72], [IX['bras' + s], .28]];
      default: k = doux(.99, 1.04, p[1]); if (k <= 0) return jambe(p); if (k >= 1) return corps(p); return [[IX.bassin, 1 - k], [IX.ventre, k]];
    }
  }
  window.MCSculpte = function (v, o) {
    image(o.c, function (ic) { image(o.r, function (ir) { if (!ic || !ir) return; try { faits[v] = ranger(o, ic, ir); } catch (e) { console.error('sculpture', e); } }); });
  };
  function ranger(o, ic, ir) {
    var K = _.kit(), b = octets(o.d), n = o.n, i, j, k = 0, J = new Int16Array(b, 0, n * 3); k = n * 6; var NJ = new Int8Array(b, k, n * 3); k += n * 3; var UV = new Uint16Array(b.slice(k, k + n * 4)); k += n * 4; var CL = new Uint8Array(b, k, n); k += n; var MA = new Uint8Array(b, k, n); k += n; var TE = new Uint8Array(b, k, n); k += n; var X = new Uint16Array(b.slice(k, k + o.t * 6));
    var P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 3), S = new Uint16Array(n * 4), W = new Float32Array(n * 4), T = new Float32Array(n * 2), bras = new Uint8Array(n);
    for (i = 0; i < n; i++) {
      var p = [J[i * 3] / 12000, J[i * 3 + 1] / 12000, J[i * 3 + 2] / 12000], q = { p: p, a: 0 }, w = attache(CL[i], p, q).filter(function (x) { return x[1] > .004; }), m = {}, l = [], t = 0, s = p[0] < 0 ? -1 : 1, an = -s * q.a, nx = NJ[i * 3] / 127, ny = NJ[i * 3 + 1] / 127;
      w.forEach(function (x) { m[x[0]] = (m[x[0]] || 0) + x[1]; }); for (j in m) l.push([+j, m[j]]); l.sort(function (a, b) { return b[1] - a[1]; }); l = l.slice(0, 4); l.forEach(function (x) { t += x[1]; });
      for (j = 0; j < 4; j++) { S[i * 4 + j] = l[j] ? l[j][0] : 0; W[i * 4 + j] = l[j] ? l[j][1] / t : 0; }
      P[i * 3] = q.p[0]; P[i * 3 + 1] = q.p[1]; P[i * 3 + 2] = q.p[2]; N[i * 3] = nx * cos(an) - ny * sin(an); N[i * 3 + 1] = nx * sin(an) + ny * cos(an); N[i * 3 + 2] = NJ[i * 3 + 2] / 127; A[i * 3] = MA[i] / 4; A[i * 3 + 1] = an; A[i * 3 + 2] = TE[i]; T[i * 2] = UV[i * 2] / 65535; T[i * 2 + 1] = UV[i * 2 + 1] / 65535; bras[i] = CL[i] === 6 || CL[i] === 7 || CL[i] === 1 && q.a > EC * .5 ? 1 : 0;
    }
    function geo(ix) { var g = new K.Geo(); [['position', P, 3], ['normal', N, 3], ['aM', A, 3], ['skinIndex', S, 4], ['skinWeight', W, 4], ['uv', T, 2]].forEach(function (a) { g.setAttribute(a[0], new K.Attr(a[1], a[2])); }); g.setIndex(new K.Attr(ix, 1)); g.boundingSphere = new K.Sph(new K.V3(0, 1, 0), 1.5); return g; }
    var Tex = Object.getPrototypeOf(K.Data); function tx(im, c) { var t = new Tex(im); t.flipY = false; t.anisotropy = 4; if (c) t.colorSpace = 'srgb'; t.needsUpdate = true; return t; }
    var rel = tx(ir), carte = tx(ic, 1), mats = {}, Xb = [], Xs = []; for (i = 0; i < X.length; i += 3) if (bras[X[i]] && bras[X[i + 1]] && bras[X[i + 2]]) Xb.push(X[i], X[i + 1], X[i + 2]); for (i = 0; i < X.length; i += 3) if (CL[X[i]]) Xs.push(X[i], X[i + 1], X[i + 2]);
    function matiere(te) { var cle = te ? te.map(function (c) { return c.map(function (x) { return x.toFixed(2); }).join(); }).join('/') : ''; if (mats[cle]) return mats[cle]; var mat = mats[cle] = new K.Lambert({ map: carte });
    // le relief est donné dans le repère du personnage : il suit les os, sans couture visible
    mat.onBeforeCompile = function (s) {
      s.uniforms.rel = { value: rel }; if (te) s.uniforms.te = { value: te.reduce(function (a, c) { return a.concat(c); }, []) };
      s.vertexShader = 'attribute vec3 aM;varying float vM;varying float vT;varying mat3 vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM.x;vT=aM.z;{float c=cos(aM.y),n=sin(aM.y);mat3 z=mat3(c,n,0.,-n,c,0.,0.,0.,1.);\n#ifdef USE_SKINNING\nvR=normalMatrix*mat3(skinMatrix)*z;\n#else\nvR=normalMatrix*z;\n#endif\n}');
      s.fragmentShader = 'uniform sampler2D rel;' + (te ? 'uniform vec3 te[4];' : '') + 'varying float vT;varying float vM;varying mat3 vR;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal=normalize(vR*(texture2D(rel,vMapUv).xyz*2.-1.));').replace('#include <color_fragment>', '#include <color_fragment>\n' + (te ? 'vec3 lT=vec3(0.);if(vT>.5){vec3 q=vT<1.5?te[0]:vT<2.5?te[1]:vT<3.5?te[2]:te[3];diffuseColor.rgb*=q*1.45;if(vT>3.5)lT=te[3];}' : '') + M.eclat.matieres('vM')).replace('#include <opaque_fragment>', M.eclat.lumiere + (te ? 'outgoingLight+=lT*.9;\n' : '') + '#include <opaque_fragment>');
    };
    mat.customProgramCacheKey = function () { return 'mcSculpte2' + !!te; }; mat.userData.mcHeros = 1; return mat; }
    return { X: X, Xb: new Uint16Array(Xb), Xs: new Uint16Array(Xs), geo: geo, matiere: matiere };
  }
  // les morceaux à dessiner ; bras seuls pour la vue à la première personne
  M.sculpture = function (q, bras) { var f = faits[q.v]; return !f || bras && !f.Xb.length ? null : { geo: f.geo(bras ? f.Xb : q.sansTete ? f.Xs : f.X), mat: f.matiere(q.teintes) }; };
})();
