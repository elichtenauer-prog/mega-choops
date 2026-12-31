/* MEGA CHOOPS - monstres, compagnons et soldats sculptés, style « Aventure » (31 décembre 2026). Suite de heros-monstres.js.
   Les formes sont fabriquées par outils/betes-sculptees/cuire.py. Chaque partie animée de l'ancien modèle (tête, bras, jambes...) reçoit
   UNE pièce sculptée à la place de ses nombreux petits blocs : mêmes articulations, mêmes mouvements, mêmes règles, bien moins de dessins par image.
   Un fichier par espèce, chargé quand on en croise une. En attendant, ou en cas d'échec, l'ancien modèle reste. */
(function () {
  'use strict';
  var M = window.MCHeros; if (!M || !M._ || !M.creatures) return;
  var _ = M._, tel = _.tel, src = document.currentScript && document.currentScript.src || '', VERSION = (/v=(\d+)/.exec(src) || [0, 1])[1], base = src.replace(/[^\/]*$/, '');
  var K, formes = {}, demandes = {}, essais = {}, mats = null, vus = new WeakSet(), faites = [], B = M.betes = { formes: formes, faites: faites, panne: null };
  function actif() { return !window.MCAventure || window.MCAventure.actif !== false; }

  /* ---------- chargement ---------- */
  function demander(n) {
    if (demandes[n] || (essais[n] || 0) > 3) return; demandes[n] = 1; essais[n] = (essais[n] || 0) + 1;
    (tel ? ['-tel'] : ['', '-tel']).forEach(function (suf) { var s = document.createElement('script'); s.src = base + 'bete-' + n + suf + '.js?v=' + VERSION; s.async = true; s.onerror = function () { s.remove(); setTimeout(function () { demandes[n] = 0; }, 9000); }; s.onload = function () { s.remove(); }; document.head.appendChild(s); });
  }
  function abandonnee(n) { return !formes[n] && (essais[n] || 0) > 3; }
  function lire(o) {
    var b = atob(o.d), n = o.n, u = new Uint8Array(b.length), i, k; for (i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); u = u.buffer;
    var P = new Int16Array(u, 0, n * 3), F = new Float32Array(n * 3), S = new Uint8Array(u, n * 9, n * 3), C = new Uint16Array(n * 3), g = new K.Geo(); k = n * 14; if (k % 2) k++;
    for (i = 0; i < n * 3; i++) { F[i] = P[i] / 32767 * o.e; var c = S[i] / 255; C[i] = Math.round((c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4)) * 65535); }
    g.setAttribute('position', new K.Attr(F, 3)); g.setAttribute('normal', new K.Attr(new Int8Array(u.slice(n * 6, n * 9)), 3, true)); g.setAttribute('color', new K.Attr(C, 3, true)); g.setAttribute('aK', new K.Attr(new Uint8Array(u.slice(n * 12, n * 14)), 2)); g.setIndex(new K.Attr(new Uint16Array(u.slice(k, k + o.t * 6)), 1));
    g.computeBoundingSphere(); g.userData.mcBx = null; return g;
  }
  window.MCBete = function (n, o) {
    try { K = _.kit(); var leger = !tel && formes[n + '?'], q = {}, p; for (p in o) q[p] = o[p].map(function (x) { return { g: lire(x), y: x.y, t: x.t }; }); var t = 0; for (p in q) q[p].forEach(function (x) { t += x.t; });
      var a = formes[n + '?'] || (formes[n + '?'] = []); a.push({ q: q, t: t }); if (a.length === (tel ? 1 : 2)) { a.sort(function (x, y) { return y.t - x.t; }); formes[n] = { fin: a[0].q, loin: a[a.length - 1].q }; }
    } catch (e) { B.panne = e; console.error('bête', n, e); }
  };

  /* ---------- la matière : une seule pour toutes, plus « touché » et « ralenti » ---------- */
  function matiere(c, f) {
    var m = new K.Lambert({ vertexColors: true });
    m.onBeforeCompile = function (s) {
      s.vertexShader = 'attribute vec2 aK;varying vec2 vK;varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=vec2(aK.x/160.,aK.y/120.);vO=position;');
      s.fragmentShader = 'varying vec2 vK;varying vec3 vO;\n' + (tel ? '' : 'float hK(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\nfloat nK(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hK(i),hK(i+vec3(1,0,0)),f.x),mix(hK(i+vec3(0,1,0)),hK(i+vec3(1,1,0)),f.x),f.y),mix(mix(hK(i+vec3(0,0,1)),hK(i+vec3(1,0,1)),f.x),mix(hK(i+vec3(0,1,1)),hK(i+vec3(1,1,1)),f.x),f.y),f.z);}\n') +
        s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + M.eclat.matieres('vK.x') +
          (tel ? '' : 'if(vK.y<.3){float gA=nK(vO*26.),gB=nK(vO*70.);diffuseColor.rgb*=1.+(gA-.5)*.22+(gB-.5)*(.16+tC*.14)+tH*(nK(vO*vec3(95.,16.,95.))-.5)*.34;diffuseColor.rgb*=1.-tP*.13*smoothstep(.56,.72,nK(vO*13.+7.));}'))
          .replace('#include <opaque_fragment>', M.eclat.lumiere + 'outgoingLight+=diffuseColor.rgb*vK.y*1.7;' + (c ? 'outgoingLight=mix(outgoingLight,vec3(' + c + '),' + f + ');' : '') + '\n#include <opaque_fragment>');
    };
    m.customProgramCacheKey = function () { return 'mcBete1' + tel + (c || ''); }; m.userData.mcHeros = 1; return m;
  }
  function lesMats() { return mats || (mats = [matiere(), matiere('1.,.97,.92', '.62'), matiere('.25,.62,1.', '.42')]); }

  /* ---------- où va chaque pièce ---------- */
  function P(m) { var u = m.userData; return u.parts || u; }
  function simples(l) { return function (m) { var p = P(m); return l.map(function (n) { return [n, p[n]]; }); }; }
  var humain = ['legL', 'legR', 'armL', 'armR'], ESPECES = {
    mutant: simples(humain.concat('torso', 'head', 'jaw')), colosse: simples(humain.concat('torso', 'head')), boumeur: simples(humain.concat('body', 'head')), megaBoumeur: simples(humain.concat('body', 'head')),
    toilet: function (m) { return [['racine', m], ['body', P(m).body], ['lid', P(m).lid]]; }, singe: simples(humain.concat('body', 'head', 'tail')), pikou: simples(['body', 'head', 'tail', 'wingL', 'wingR', 'armL', 'armR']),
    biscuit: function (m) { var u = m.userData; return [['body', u.body], ['head', u.head], ['tail', u.tail], ['oreille', u.earL], ['oreille', u.earR]].concat(u.legs.map(function (l) { return ['patte', l]; })); },
    lumi: function (m) { var u = m.userData; return [['body', u.body], ['oreilleL', u.ears[0]], ['oreilleR', u.ears[1]]]; }
    , kart: function (m) { var p = P(m); return [['body', p.body]].concat(p.wheels.map(function (w) { return ['roue', w]; })); },
    batville: function (m) { return [['coque', m], ['moteur', m.children.find(function (c) { return !c.isMesh && c.children.length; })]]; }
  };
  // la peinture du kart et le casque du pilote gardent la couleur de l'ancien modèle
  var TEINTES = {};
  function teinter(f, m) {
    var p = P(m), a = null, b = null; p.body.children.some(function (x) { if (x.isMesh) a = x.material.color; return a; }); p.pilot && p.head && p.head.traverse(function (x) { if (!b && x.isMesh) b = x.material.color; }); a = a || { r: .6, g: .05, b: .05 }; b = b || a;
    var k = [a.r, a.g, a.b, b.r, b.g, b.b].map(function (v) { return v.toFixed(3); }).join(); if (TEINTES[k]) return TEINTES[k];
    function un(g) { var n = g.clone(), c = n.attributes.color, q = g.attributes.aK, i; for (i = 0; i < c.count; i++) { var t = q.getY(i); if (t !== 1 && t !== 2) continue; var h = t === 1 ? a : b, u = Math.max(h.r, h.g, h.b) * .10; c.setXYZ(i, c.getX(i) * (h.r * .82 + u), c.getY(i) * (h.g * .82 + u), c.getZ(i) * (h.b * .82 + u)); } return n; }
    function tout(o) { return { body: o.body.map(function (x) { return { g: un(x.g), y: x.y }; }), roue: o.roue }; } return (TEINTES[k] = { fin: tout(f.fin), loin: f.loin === f.fin ? null : tout(f.loin) });
  }
  ESPECES.soldat0 = ESPECES.soldat1 = ESPECES.soldat2 = simples(humain.concat('body')); ESPECES.toiletNight = ESPECES.toilet;
  var FORME = { toiletNight: 'toilet' }, PETIT = { jaw: 1, oreille: 1, oreilleL: 1, oreilleR: 1 };
  function a(p, x, y, z) { p = p && p.position; return p && Math.abs(p.x - x) + Math.abs(p.y - y) + Math.abs(p.z - z) < .02; }
  // reconnaît une créature d'après ses articulations
  function espece(m) {
    var u = m.userData, p = u.parts; if (u.mcBete !== undefined) return u.mcBete; var r = null;
    if (!p && u.legs && u.earL && u.tail && u.legs.length === 4 && a(u.body, 0, .36, 0) && a(u.head, 0, .2, -.36)) r = 'biscuit';
    else if (u.ears && u.wings && u.star && u.tail && u.tail.length) r = 'lumi';
    else if (!p && u.wingL && u.tail && u.head && a(u.head, 0, .66, -.04) && a(u.wingL, -.2, .58, .12)) r = 'pikou';
    else if (!p && u.legL && u.armR && u.body && u.body.isMesh && !u.head && a(u.legL, -.13, .78, 0) && a(u.armL, -.37, 1.4, 0)) r = m.scale.x > 1.05 ? 'soldat2' : m.children.some(function (c) { return c.isMesh && c !== u.body; }) ? 'soldat1' : 'soldat0';
    else if (p && !u.mats && p.tail && p.legL && a(p.body, 0, .3, 0) && a(p.tail, 0, .06, .12) && a(p.head, 0, .38, 0)) { var t = 0; m.traverse(function (x) { if (x.isMesh) t += (x.geometry.index || x.geometry.attributes.position).count; }); if (t === 792) r = 'singe'; } // les singes à chapeau et à barbe gardent leur modèle
    else if (p && p.wheels && p.wheels.length === 4 && p.body && p.pilot && p.steer) r = 'kart';
    return (u.mcBete = r);
  }
  function sculpter(m, n) {
    var f = formes[FORME[n] || n], u = m.userData, L = ESPECES[n](m), M0 = lesMats(), pieces = [], plis = {}, tout = !u.mats || n === 'lumi'; if (!f) return null; if (n === 'kart') { f = teinter(f, m); if (!f.loin) f.loin = f.fin; }
    if (L.some(function (q) { return !q[1] || !q[1].isObject3D; })) return null;
    function mesh(geo, i, q, d) { var x = new K.Mesh(geo, M0[0]); x.castShadow = !tel && !PETIT[q]; x.receiveShadow = false; x.userData.mcHeros = 1; x.userData.g = [f.fin[q][i].g, f.loin[q][i].g]; pieces.push(x); if (d) d.add(x); return x; }
    L.forEach(function (q) {
      var o = q[1], F = f.fin[q[0]]; if (!F) return;
      if (n === 'kart' && q[0] === 'body') o.children.slice().forEach(function (x) { if (!x.isMesh) o.remove(x); }); // volant et pilote font partie de la pièce sculptée
      if (n === 'batville') o.children.slice().forEach(function (x) { if (x.isMesh && x.material.vertexColors) o.remove(x); }); else
      o.children.slice().forEach(function (x) { if (!x.isMesh || !(tout || u.mats.indexOf(x.material) >= 0)) return; if (x.children.length) x.geometry = new K.Geo(); else o.remove(x); });
      if (o.isMesh) { o.geometry = F[0].g; o.material = M0[0]; o.userData.mcHeros = 1; o.userData.g = [F[0].g, f.loin[q[0]][0].g]; pieces.push(o); }
      else { mesh(F[0].g, 0, q[0], o); if (F[1]) { var G = new K.Group(); G.position.y = F[1].y; G.userData.mcPli = 1; o.children.slice().forEach(function (x) { if (x.position.y < F[1].y && !x.userData.mcHeros && !x.userData.mcNoeud) { G.add(x); x.position.y -= F[1].y; } }); mesh(F[1].g, 1, q[0], G); o.add(G); plis[q[0]] = G; } }
    });
    if (/^soldat/.test(n)) m.children.slice().forEach(function (x) { if (x.isMesh && x !== u.body) m.remove(x); });
    if (n === 'singe' || n === 'biscuit' || n === 'pikou') m.traverse(function (x) { if (x.isMesh && x.userData.mcHeros) x.receiveShadow = !tel; });
    u.mcPlis = plis; m.updateMatrixWorld(true); return { m: m, n: n, x: pieces, l: 0, k: 0, mats: tout ? null : u.mats };
  }
  // rend vrai si la créature est (ou va être) sculptée : heros-monstres.js ne la redessine alors pas lui-même
  M.beteDe = function (m) { if (!actif()) return 0; var n = espece(m); if (!n) return 0; if (m.userData.mcPlis) return 1; if (m.userData.mcRate || abandonnee(FORME[n] || n)) return 0; return 2; };
  function voir(m, n) { if (vus.has(m) || m.userData.mcRate) return false; var F = FORME[n] || n; if (!formes[F]) { demander(F); return false; } vus.add(m); var e = null; try { e = sculpter(m, n); } catch (x) { B.panne = x; console.error('bête', n, x); } if (e) faites.push(e); else m.userData.mcRate = 1; return true; }
  var T = 0, tour = 0, suite = M.creatures;
  function suivre(g, dt) {
    K = _.kit(); T -= dt; var i, e, n, c = g.camera.matrixWorld.elements, neufs = 0;
    if (T <= 0) {
      T = .25; var L = g.enemies.list; for (i = 0; i < L.length && neufs < 6; i++) { e = L[i]; if (e.model.userData.mcBete === undefined) e.model.userData.mcBete = ESPECES[e.type] ? e.type : null; n = e.model.userData.mcBete; if (n && voir(e.model, n)) neufs++; }
      // les compagnons du joueur, par leur nom : ce sont eux qu'on voit de plus près
      [[g.creatures && g.creatures.pet && g.creatures.pet.model], [g.amis && g.amis.pikou], [g.part2 && g.part2.monsters && g.part2.monsters.pet && g.part2.monsters.pet.model]].forEach(function (q) { var m = q[0]; if (m && m.isObject3D && m.parent && (n = espece(m)) && voir(m, n)) neufs++; });
      L = g.vehicles.list; for (i = 0; i < L.length && neufs < 8; i++) { var vm = L[i].group || L[i].mesh || L[i].model; if (!vm || !vm.parent) continue; if (L[i].kind === 'kart') n = 'kart'; else if (L[i].kind === 'bat-ville') n = 'batville'; else continue; vm.userData.mcBete = n; if (voir(vm, n)) neufs++; }
      L = M.listeCreatures; for (i = 0; i < L.length && neufs < 8; i++) { n = espece(L[i].m); if (n && L[i].m.parent && voir(L[i].m, n)) neufs++; }
    }
    tour++; for (i = faites.length - 1; i >= 0; i--) {
      e = faites[i]; if (!e.m.parent) { e.seul = (e.seul || 0) + dt; if (e.seul > 20) { vus.delete(e.m); faites.splice(i, 1); } continue; } e.seul = 0; var j, k = 0;
      if (e.mats && e.mats[0]) { var q = e.mats[0], r = q.emissive; if (q.emissiveIntensity === .7 && r.r === 1 && r.b === 1) k = 1; else if (q.emissiveIntensity === .4 && r.b === 1 && r.g === .7) k = 2; if (k !== e.k) { e.k = k; for (j = 0; j < e.x.length; j++) e.x[j].material = mats[k]; } }
      if (!tel && (tour + i) % 8 === 0) { var w = e.m.matrixWorld.elements, d = Math.hypot(w[12] - c[12], w[13] - c[13], w[14] - c[14]) / Math.max(1, w[5]), l = d > (e.l ? 17 : 20) ? 1 : 0; if (l !== e.l) { e.l = l; for (j = 0; j < e.x.length; j++) e.x[j].geometry = e.x[j].userData.g[l]; } }
    }
  }
  M.creatures = function (g, dt) { if (actif() && !B.panne) try { suivre(g, dt); } catch (e) { B.panne = e; console.error('bêtes', e); } return suite.apply(this, arguments); };
})();
