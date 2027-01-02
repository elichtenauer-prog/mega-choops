/* MEGA CHOOPS - Véhicules et armes « plus vrais » (décembre 2026)
   Demande : « les véhicules en général plus réalistes » et « les armes plus réalistes aussi, fais un peu mieux ».
   Ici « plus réaliste » = de meilleures sensations et un meilleur rendu, sans rendre le jeu plus dur ni changer son équilibre.
   RÈGLE : ce fichier ne modifie aucun autre fichier. Il se pose PAR-DESSUS le jeu au démarrage de la partie :
   il enveloppe quelques fonctions (mise à jour et caméra des véhicules, tir, animation du héros, impact des projectiles,
   son du moteur) et n'ajoute que du VISUEL et du SON LOCAL. Rien de la simulation n'est changé : ni les vitesses,
   ni les dégâts, ni la position des véhicules, ni la visée, ni ce qui part sur le réseau en mode Duo.
   Les bateaux et le sous-marin (marin === true) ne sont pas touchés.
   Tout se coupe avec les interrupteurs de REG, juste en dessous (ou en jeu : MCRealisme.REG.ACTIF = false). */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;

  // =====================================================================================
  //  RÉGLAGES (tout se change ici). Les intensités : 0 = rien, 1 = normal, 2 = très fort.
  // =====================================================================================
  var REG = {
    ACTIF: true,          // l'interrupteur général : false = le jeu redevient exactement comme avant
    VEHICULES: true,      // carrosserie qui bouge, suspension, poussière, gerbes d'eau, phares, feux stop, traînées des avions
    CAMERA: true,         // caméra des véhicules : champ de vision, secousses, penche dans les virages
    SONS: true,           // passages de vitesses, vent à haute vitesse, crissement au freinage, choc à l'atterrissage
    ARMES: true,          // recul, coup de caméra, douilles, traînées, impacts, marques, viseur, rechargement, détails des armes
    V: {
      roulis: 1,          // la carrosserie penche dans les virages
      tangage: 1,         // elle pique du nez au freinage et se cabre à l'accélération
      suspension: 1,      // elle rebondit sur les bosses et à l'atterrissage d'un saut
      poussiere: 1,       // poussière sur le sable, l'herbe et la neige, gerbes dans l'eau, fumée au freinage
      phares: true,       // phares allumés la nuit (matériaux lumineux, aucune vraie lumière)
      phareJoueur: true,  // UNE vraie lumière pour le véhicule du joueur (jamais sur téléphone)
      feuxStop: true,     // feux arrière rouges quand on freine
      nuit: 0.35,         // à partir de quelle « nuit » (0 à 1) les phares s'allument
      trainees: 1,        // traînées au bout des ailes des avions, souffle de l'hélico au sol
      tremblement: 1      // l'avion tremble un peu quand il roule vite avant de décoller
    },
    C: {
      fov: 1,             // le champ de vision s'ouvre encore un peu à très grande vitesse
      secousse: 1,        // petite secousse aux chocs et à l'atterrissage
      penche: 1,          // la caméra penche légèrement dans les virages
      vibration: 1        // toute petite vibration à très grande vitesse
    },
    S: {
      rapports: true,     // le moteur « passe les vitesses » (la hauteur du son retombe puis remonte)
      vent: 1,            // souffle du vent à haute vitesse
      crissement: 1,      // crissement des pneus au gros freinage
      chocs: 1,           // bruit sourd à l'atterrissage d'un saut
      impacts: 1          // petit « toc » quand un tir touche un mur tout près
    },
    A: {
      recul: 1,           // l'arme recule dans la main
      coupCamera: 1,      // léger coup de caméra vers le haut, qui revient tout seul (la visée ne bouge pas)
      douilles: 1,        // douilles ou petits éclats de couleur éjectés
      fumee: 1,           // petite fumée et étincelles à la bouche du canon
      trainees: 1,        // traînée lumineuse derrière les projectiles
      impacts: 1,         // étincelles sur la pierre, éclats de bois, poussière de sable, éclaboussure dans l'eau
      marques: 1,         // petite marque sombre sur le mur, qui s'efface toute seule
      dureeMarque: 7,     // secondes
      viseur: 1,          // le viseur s'écarte quand on tire et se resserre
      rechargement: 1,    // animation de rechargement plus lisible
      details: true       // détails en blocs ajoutés aux armes principales (viseur, chargeur, canon)
    },
    MOBILE: 0.5           // sur téléphone ou tablette : quantité d'effets multipliée par ce nombre
  };

  var sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, hyp = Math.hypot, rnd = Math.random, PI = Math.PI;
  function borne(v, a, b) { return v < a ? a : v > b ? b : v; }
  function angle(a) { return Math.atan2(sin(a), cos(a)); }

  var game, K, I, W, fx, PL, leger = false, Q = 1, tic = 0, clarte = 1;   // clarte : la fumée est plus sombre la nuit
  var PANNE = { veh: 0, cam: 0, son: 0, arme: 0, fx: 0 }, ERR = {};
  function erreur(f, e) { ERR[f] = (ERR[f] || 0) + 1; if (ERR[f] < 4) console.error('realisme ' + f, e); if (ERR[f] > 30) PANNE[f] = 1; }
  function oui(f) { return REG.ACTIF && REG[f]; }

  // objets partagés (aucune allocation pendant le jeu)
  var V1, V2, V3, Qa, Qb, M1, M0, C1, AXE, AXEZ, ECH;

  // =====================================================================================
  //  1. LES RÉSERVES D'EFFETS (des objets créés une fois pour toutes, réutilisés en boucle)
  // =====================================================================================
  // ---- éclats : petits blocs qui volent et retombent (douilles, éclats de bois, cailloux, gouttes) ----
  var E = null;
  function creerEclats(n) {
    var m = new K.Instances(new K.Box(1, 1, 1), new K.Lambert({ color: 0xffffff, emissive: 0x222222 }), n), F = function () { return new Float32Array(n); };
    m.frustumCulled = false; m.castShadow = false;
    E = { n: n, i: 0, m: m, x: F(), y: F(), z: F(), vx: F(), vy: F(), vz: F(), vie: F(), max: F(), t: F(), sx: F(), rot: F(), g: F(), reb: new Uint8Array(n), vivants: 0 };
    for (var i = 0; i < n; i++) { m.setMatrixAt(i, M0); m.setColorAt(i, C1.set(0xffffff)); }
    m.userData.commun = true; game.scene.add(m);
  }
  function eclat(x, y, z, vx, vy, vz, taille, vie, couleur, grav, sx, rebonds) {
    if (!E) return; var i = E.i; E.i = (i + 1) % E.n;
    E.x[i] = x; E.y[i] = y; E.z[i] = z; E.vx[i] = vx; E.vy[i] = vy; E.vz[i] = vz; E.vie[i] = E.max[i] = vie; E.t[i] = taille; E.sx[i] = sx || 1; E.rot[i] = rnd() * 6; E.g[i] = grav == null ? 16 : grav; E.reb[i] = rebonds || 0;
    E.m.setColorAt(i, C1.set(couleur)); E.m.instanceColor.needsUpdate = true; E.vivants++;
  }
  function majEclats(dt) {
    if (!E || E.vivants <= 0) return; var n = E.n, m = E.m, viv = 0;
    for (var i = 0; i < n; i++) {
      if (E.vie[i] <= 0) continue;
      E.vie[i] -= dt; if (E.vie[i] <= 0) { m.setMatrixAt(i, M0); continue; }
      viv++; E.vy[i] -= E.g[i] * dt; E.x[i] += E.vx[i] * dt; E.y[i] += E.vy[i] * dt; E.z[i] += E.vz[i] * dt;
      if (E.reb[i] && E.vy[i] < 0 && W.solid(E.x[i], E.y[i], E.z[i])) { E.y[i] = bas(E.y[i]) + 1.02; E.vy[i] *= -0.35; E.vx[i] *= 0.5; E.vz[i] *= 0.5; E.reb[i]--; }
      E.rot[i] += dt * 7;
      var s = E.t[i] * min(1, E.vie[i] / E.max[i] * 2.5);
      Qa.setFromAxisAngle(AXE, E.rot[i]); M1.compose(V1.set(E.x[i], E.y[i], E.z[i]), Qa, ECH.set(s * E.sx[i], s, s)); m.setMatrixAt(i, M1);
    }
    E.vivants = viv; m.instanceMatrix.needsUpdate = true;
  }

  // ---- lueurs : traits lumineux (étincelles qui volent, morceaux de traînée qui s'effacent) ----
  var L = null;
  function creerLueurs(n) {
    var m = new K.Instances(new K.Box(1, 1, 1), new K.Basic({ color: 0xffffff, transparent: true, blending: 2, depthWrite: false }), n), F = function () { return new Float32Array(n); };
    m.frustumCulled = false; m.renderOrder = 3;
    L = { n: n, i: 0, m: m, x: F(), y: F(), z: F(), vx: F(), vy: F(), vz: F(), dx: F(), dy: F(), dz: F(), vie: F(), max: F(), ep: F(), lg: F(), g: F(), fixe: new Uint8Array(n), vivants: 0 };
    for (var i = 0; i < n; i++) { m.setMatrixAt(i, M0); m.setColorAt(i, C1.set(0xffffff)); }
    m.userData.commun = true; game.scene.add(m);
  }
  // une étincelle qui vole (elle s'étire dans le sens où elle va)
  function etincelle(x, y, z, vx, vy, vz, ep, vie, couleur, grav, force) {
    if (!L) return; var i = L.i; L.i = (i + 1) % L.n;
    L.x[i] = x; L.y[i] = y; L.z[i] = z; L.vx[i] = vx; L.vy[i] = vy; L.vz[i] = vz; L.vie[i] = L.max[i] = vie; L.ep[i] = ep; L.lg[i] = 0; L.g[i] = grav == null ? 12 : grav; L.fixe[i] = 0;
    L.m.setColorAt(i, C1.set(couleur).multiplyScalar(force || 1.6)); L.m.instanceColor.needsUpdate = true; L.vivants++;
  }
  // un trait immobile entre deux points, qui s'amincit puis disparaît (traînée)
  function trait(x0, y0, z0, x1, y1, z1, ep, vie, couleur, force) {
    if (!L) return; var dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < 0.02) return;
    var i = L.i; L.i = (i + 1) % L.n;
    L.x[i] = (x0 + x1) / 2; L.y[i] = (y0 + y1) / 2; L.z[i] = (z0 + z1) / 2; L.dx[i] = dx / d; L.dy[i] = dy / d; L.dz[i] = dz / d; L.lg[i] = d; L.vie[i] = L.max[i] = vie; L.ep[i] = ep; L.fixe[i] = 1;
    L.m.setColorAt(i, C1.set(couleur).multiplyScalar(force || 1.4)); L.m.instanceColor.needsUpdate = true; L.vivants++;
  }
  function majLueurs(dt) {
    if (!L || L.vivants <= 0) return; var n = L.n, m = L.m, viv = 0;
    for (var i = 0; i < n; i++) {
      if (L.vie[i] <= 0) continue;
      L.vie[i] -= dt; if (L.vie[i] <= 0) { m.setMatrixAt(i, M0); continue; }
      viv++; var k = L.vie[i] / L.max[i], lg;
      if (L.fixe[i]) { lg = L.lg[i]; V2.set(L.dx[i], L.dy[i], L.dz[i]); }
      else {
        L.vy[i] -= L.g[i] * dt; L.x[i] += L.vx[i] * dt; L.y[i] += L.vy[i] * dt; L.z[i] += L.vz[i] * dt;
        var v = Math.sqrt(L.vx[i] * L.vx[i] + L.vy[i] * L.vy[i] + L.vz[i] * L.vz[i]) || 1; V2.set(L.vx[i] / v, L.vy[i] / v, L.vz[i] / v); lg = max(0.06, v * 0.035);
      }
      Qa.setFromUnitVectors(AXEZ, V2); M1.compose(V1.set(L.x[i], L.y[i], L.z[i]), Qa, ECH.set(L.ep[i] * k, L.ep[i] * k, lg)); m.setMatrixAt(i, M1);
    }
    L.vivants = viv; m.instanceMatrix.needsUpdate = true;
  }

  // ---- fumée : des points doux (poussière, fumée, embruns). Même dessin que la fumée du jeu, mais dans NOTRE réserve ----
  var F = null;
  function creerFumee(n) {
    try {
      var p0 = fx.puffs[0], Pts = p0.pts.constructor, BA = p0.geo.attributes.position.constructor, g = new K.Geo(), mat = p0.pts.material.clone();
      g.setAttribute('position', new BA(new Float32Array(n * 3), 3)); g.setAttribute('size', new BA(new Float32Array(n), 1)); g.setAttribute('alpha', new BA(new Float32Array(n), 1)); g.setAttribute('color', new BA(new Float32Array(n * 3), 3));
      mat.uniforms.map.value = p0.pts.material.uniforms.map.value;
      var pts = new Pts(g, mat), A = function () { return new Float32Array(n); }; pts.frustumCulled = false; pts.renderOrder = 2; pts.visible = false; pts.userData.commun = true; g.setDrawRange(0, 0); game.scene.add(pts);
      F = { n: n, i: 0, pts: pts, geo: g, mat: mat, src: p0.pts.material, x: A(), y: A(), z: A(), vx: A(), vy: A(), vz: A(), vie: A(), max: A(), t: A(), gr: A(), al: A(), r: A(), g: A(), b: A(), vivants: 0 };
    } catch (e) { F = null; erreur('fx', e); }
  }
  function fumee(x, y, z, vx, vy, vz, taille, grossit, vie, alpha, couleur) {
    if (!F) { if (fx.puff) fx.puff(V3.set(x, y, z), { n: 1, color: couleur, size: taille, grow: grossit, life: vie, rise: vy, spread: 0.2, alpha: alpha }); return; }
    var i = F.i; F.i = (i + 1) % F.n; if (F.vie[i] <= 0) F.vivants++;
    F.x[i] = x; F.y[i] = y; F.z[i] = z; F.vx[i] = vx; F.vy[i] = vy; F.vz[i] = vz; F.vie[i] = F.max[i] = vie; F.t[i] = taille * (0.75 + rnd() * 0.5); F.gr[i] = grossit; F.al[i] = alpha;
    C1.set(couleur); F.r[i] = C1.r * clarte; F.g[i] = C1.g * clarte; F.b[i] = C1.b * clarte;
  }
  function majFumee(dt) {
    if (!F || F.vivants <= 0) { if (F && F.pts.visible) F.pts.visible = false; return; }
    var n = F.n, at = F.geo.attributes, P = at.position.array, S = at.size.array, A = at.alpha.array, Cc = at.color.array, l = 0, fr = Math.exp(-dt * 1.5);
    for (var i = 0; i < n; i++) {
      if (F.vie[i] <= 0) continue;
      F.vie[i] -= dt; if (F.vie[i] <= 0) continue;
      F.x[i] += F.vx[i] * dt; F.y[i] += F.vy[i] * dt; F.z[i] += F.vz[i] * dt; F.vx[i] *= fr; F.vy[i] *= fr; F.vz[i] *= fr;
      var c = 1 - F.vie[i] / F.max[i];
      P[l * 3] = F.x[i]; P[l * 3 + 1] = F.y[i]; P[l * 3 + 2] = F.z[i]; S[l] = F.t[i] + F.gr[i] * c; A[l] = F.al[i] * min(1, (1 - c) * 2.2) * min(1, c * 12 + 0.3); Cc[l * 3] = F.r[i]; Cc[l * 3 + 1] = F.g[i]; Cc[l * 3 + 2] = F.b[i]; l++;
    }
    F.vivants = l; F.geo.setDrawRange(0, l); at.position.needsUpdate = at.size.needsUpdate = at.alpha.needsUpdate = at.color.needsUpdate = true; F.pts.visible = l > 0;
    F.mat.uniforms.scale.value = F.src.uniforms.scale.value;
  }

  // ---- marques : petites taches sombres collées sur les blocs, qui s'effacent ----
  var D = null;
  function creerMarques(n) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 32; var c = cv.getContext('2d'), gr = c.createRadialGradient(16, 16, 1, 16, 16, 15);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.45, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 32, 32);
    c.globalCompositeOperation = 'destination-out'; for (var k = 0; k < 7; k++) { var a = k / 7 * PI * 2 + 0.3; c.beginPath(); c.arc(16 + cos(a) * 14, 16 + sin(a) * 14, 3 + (k % 3), 0, PI * 2); c.fill(); }
    var tx = new K.CanvasTex(cv), m = new K.Instances(new K.Plan(1, 1), new K.Basic({ color: 0xffffff, map: tx, transparent: true, opacity: 0.72, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }), n), A = function () { return new Float32Array(n); };
    m.frustumCulled = false; m.renderOrder = 1;
    D = { n: n, i: 0, m: m, x: A(), y: A(), z: A(), nx: A(), ny: A(), nz: A(), vie: A(), t: A(), rot: A(), vivants: 0 };
    for (var i = 0; i < n; i++) { m.setMatrixAt(i, M0); m.setColorAt(i, C1.set(0x000000)); }
    m.userData.commun = true; game.scene.add(m);
  }
  function poserMarque(i, s) { Qa.setFromUnitVectors(AXEZ, V2.set(D.nx[i], D.ny[i], D.nz[i])); Qb.setFromAxisAngle(AXEZ, D.rot[i]); Qa.multiply(Qb); M1.compose(V1.set(D.x[i], D.y[i], D.z[i]), Qa, ECH.set(s, s, s)); D.m.setMatrixAt(i, M1); D.m.instanceMatrix.needsUpdate = true; }
  function marque(x, y, z, nx, ny, nz, taille, couleur, vie) {
    if (!D) return; var i = D.i; D.i = (i + 1) % D.n; if (D.vie[i] <= 0) D.vivants++;
    D.x[i] = x; D.y[i] = y; D.z[i] = z; D.nx[i] = nx; D.ny[i] = ny; D.nz[i] = nz; D.vie[i] = vie; D.t[i] = taille; D.rot[i] = rnd() * 6;
    D.m.setColorAt(i, C1.set(couleur)); D.m.instanceColor.needsUpdate = true; poserMarque(i, taille);
  }
  function majMarques(dt) {
    if (!D || D.vivants <= 0) return; var n = D.n, viv = 0;
    for (var i = 0; i < n; i++) {
      if (D.vie[i] <= 0) continue;
      D.vie[i] -= dt;
      // le bloc a été cassé : la marque part avec lui
      if ((i + tic) % 20 === 0 && !W.solid(D.x[i] - D.nx[i] * 0.2, D.y[i] - D.ny[i] * 0.2, D.z[i] - D.nz[i] * 0.2)) D.vie[i] = 0;
      if (D.vie[i] <= 0) { D.m.setMatrixAt(i, M0); D.m.instanceMatrix.needsUpdate = true; continue; }
      viv++; if (D.vie[i] < 1) poserMarque(i, D.t[i] * (0.25 + 0.75 * D.vie[i]));
    }
    D.vivants = viv;
  }
  function qte(n) { return max(1, Math.round(n * Q)); }

  // =====================================================================================
  //  2. LA MATIÈRE DES BLOCS (pour choisir le bon effet d'impact et la bonne poussière)
  // =====================================================================================
  var PIERRE = 1, METAL = 2, BOIS = 3, SABLE = 4, TERRE = 5, FEUILLE = 6, NEIGE = 7, VERRE = 8, ROUTE = 9;
  var CLASSE = new Uint8Array(256);
  function classer() {
    var v = K.blocs, mets = function (c, noms) { noms.split(' ').forEach(function (n) { if (v[n] != null && v[n] > 0 && v[n] < 256) CLASSE[v[n]] = c; }); };
    mets(PIERRE, 'STONE BRICK CONCRETE MARBLE OBSIDIAN MAGMA FURN ROOF CRYSTAL STAR VOID VOIDGEM PAD LINE LINEX');
    mets(ROUTE, 'ROAD LINE LINEX');
    mets(METAL, 'IRON GOLD GOLDBRICK GATE DIAMOND');
    mets(BOIS, 'PLANKS WOOD BARK SIGN BOARD HATCH');
    mets(SABLE, 'SAND GRAVEL');
    mets(TERRE, 'GRASS DIRT FARM MOSS CARPET');
    mets(FEUILLE, 'LEAVES JLEAVES');
    mets(NEIGE, 'SNOW ICE ICEBRICK');
    mets(VERRE, 'WINDOW LAMP GOLDLAMP');
  }
  function matiere(x, y, z) { var id = W.get(bas(x), bas(y), bas(z)); return id > 0 && id < 256 ? (CLASSE[id] || PIERRE) : 0; }
  var COUL_POUSSIERE = [0, 0xb9b6ae, 0xb9b6ae, 0xc9a877, 0xdcc48c, 0xa89878, 0x8fb86a, 0xf2f8ff, 0xe6f4ff, 0xa8a8a8];
  var COUL_ECLAT = [[0x8a8a8a], [0x8e8e92, 0x6e6e74, 0xa6a6aa], [0xc8ccd4, 0xffd34d, 0x9aa0ac], [0x9a6a3a, 0x7a4e26, 0xc08a4e], [0xe0c88e, 0xcdb378], [0x7a5a36, 0x5c4226, 0x5fae3a], [0x4f9a3a, 0x6fbf4a, 0x3a7a2e], [0xffffff, 0xdff2ff], [0xdff6ff, 0xffffff, 0xa8e0ff], [0x55555a, 0x77777c]];
  var COUL_MARQUE = [0x151515, 0x1c1c20, 0x18181c, 0x2a1a0c, 0x6e5a36, 0x2c2012, 0x1e3212, 0x7d93a8, 0x3a4a58, 0x101012];
  function pioche(t) { return t[bas(rnd() * t.length)]; }

  // =====================================================================================
  //  3. LES VÉHICULES
  // =====================================================================================
  var ROUE = 1, LOURD = 2, AILE = 3, HELI = 4;
  var suivis = [], KIT = null, phare = null, vent = null, dernierVeh = null;
  function famille(v) {
    if (!v || v.marin || v.fixed || !v.model || !v.pos || typeof v.update !== 'function') return 0;
    var k = v.kind;
    if (k === 'plane' || k === 'jet') return AILE;
    if (k === 'heli') return HELI;
    if (k === 'tank') return LOURD;
    if ((k === 'car' || k === 'gunjeep') && v.vel && typeof v.visY === 'number') return ROUE;
    return 0;   // inconnu (bateau, sous-marin, sulfateuse...) : on n'y touche pas
  }
  function brancherVehicule(v) {
    if (v._mcr) return; var f = famille(v), S = v._mcr = { f: f }; if (!f) return;
    S.neuf = 1; S.x = S.y = S.z = 0; S.u = 0; S.acc = 0; S.yaw = v.yaw || 0; S.yr = 0; S.lat = 0; S.pitch = 0; S.roll = 0; S.h = 0; S.hv = 0; S.air = 0; S.vyAvant = 0; S.frein = false; S.eau = false;
    S.acP = 0; S.acE = 0; S.acF = 0; S.bosse = 0; S.sonT = 0; S.fovX = 0; S.cr = 0; S.cd = 0; S.cdv = 0; S.sol = true; S.alt = 9; S.model = null; S.kit = null; S.roues = null; S.pose = false; S.tx = [0, 0]; S.ty = [0, 0]; S.tz = [0, 0]; S.tOk = 0; S.pas = 0;
    suivis.push(v);
    var u0 = v.update;
    v.update = function (dt, inp, conduit) {
      var r = u0.call(this, dt, inp, conduit);
      if (REG.ACTIF && REG.VEHICULES && !PANNE.veh) { try { apresVehicule(this, S, dt, conduit); } catch (e) { erreur('veh', e); } }
      else if (S.pose) reposVehicule(this, S);
      return r;
    };
    var c0 = v.camera;
    if (typeof c0 === 'function') v.camera = function (cam, dt) {
      if (S.fovX) { cam.fov -= S.fovX; S.fovX = 0; }
      var r = c0.call(this, cam, dt);
      if (REG.ACTIF && REG.CAMERA && !PANNE.cam) { try { cameraVehicule(this, S, cam, dt); } catch (e) { erreur('cam', e); } }
      return r;
    };
  }
  function scruter() { var l = game.vehicles && game.vehicles.list; if (!l) return; var i; for (i = suivis.length - 1; i >= 0; i--) if (l.indexOf(suivis[i]) < 0) { suivis[i]._mcr.kit = null; suivis[i]._mcr.model = null; suivis.splice(i, 1); }   // vendu ou retiré
    for (i = 0; i < l.length; i++) if (l[i]._mcr) { if (l[i]._mcr.f && suivis.indexOf(l[i]) < 0) suivis.push(l[i]); } else { try { brancherVehicule(l[i]); } catch (e) { erreur('veh', e); } } }

  // la boîte du modèle (dans son propre repère), pour placer les phares, les feux et les bouts d'ailes
  function boiteModele(m) {
    var b = { x0: 1e9, y0: 1e9, z0: 1e9, x1: -1e9, y1: -1e9, z1: -1e9 }, inv = new K.Mat4(), rel = new K.Mat4(), p = new K.V3();
    m.updateMatrixWorld(true); inv.copy(m.matrixWorld).invert();
    m.traverse(function (o) {
      if (!o.isMesh || !o.geometry || o.userData.mcReal) return; var g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); var bb = g.boundingBox; if (!bb) return;
      rel.multiplyMatrices(inv, o.matrixWorld);
      for (var i = 0; i < 8; i++) { p.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(rel); if (!isFinite(p.x + p.y + p.z)) continue; b.x0 = min(b.x0, p.x); b.y0 = min(b.y0, p.y); b.z0 = min(b.z0, p.z); b.x1 = max(b.x1, p.x); b.y1 = max(b.y1, p.y); b.z1 = max(b.z1, p.z); }
    });
    if (b.x0 > b.x1) b = { x0: -0.9, y0: 0, z0: -1.5, x1: 0.9, y1: 1.6, z1: 1.5 };
    return b;
  }
  function creerKit() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 64; var c = cv.getContext('2d'), gr = c.createRadialGradient(32, 40, 2, 32, 34, 31);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
    var cone = new K.Cone(1.5, 6.5, 20, 1, true); cone.rotateX(PI / 2); cone.translate(0, 0, -3.25);
    // le faisceau s'efface en s'éloignant (sinon son bout fait une grosse forme jaune quand on passe à côté)
    var po = cone.attributes.position, te = new Float32Array(po.count * 3); for (var t = 0; t < po.count; t++) te[t * 3] = te[t * 3 + 1] = te[t * 3 + 2] = max(0, 1 + po.getZ(t) / 6.5); cone.setAttribute('color', new po.constructor(te, 3));
    var sol = new K.Plan(5.5, 8); sol.rotateX(-PI / 2);
    KIT = {
      gLampe: new K.Box(0.3, 0.17, 0.06), gCone: cone, gSol: sol, gStop: new K.Box(0.34, 0.15, 0.07),
      mLampe: new K.Basic({ color: 0xfff6d0 }),
      mCone: new K.Basic({ color: 0xfff0b0, transparent: true, opacity: 0.075, vertexColors: true, blending: 2, depthWrite: false, side: 2 }),
      mSol: new K.Basic({ color: 0xffeeb0, map: new K.CanvasTex(cv), transparent: true, opacity: 0.3, blending: 2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
      mStop1: new K.Basic({ color: 0xff2414 }), mStopNuit: new K.Basic({ color: 0xa01410 })
    };
  }
  function preparerModele(v, S) {
    var m = v.model, i; S.kit = null; S.roues = null;
    var b = S.bb = boiteModele(m), sy = m.scale.y || 1;
    if (S.f === ROUE) {
      var w = m.userData && m.userData.wheels; S.roues = [];
      if (w && w.length) for (i = 0; i < w.length; i++) if (w[i] && w[i].parent === m && w[i].position) S.roues.push({ o: w[i], y0: w[i].position.y, x: w[i].position.x, z: w[i].position.z });
      S.sy = sy; S.demi = max(0.5, min(-b.x0, b.x1) * 0.86); S.arr = b.z1 * 0.72; S.av = -b.z0;
      if (!KIT) creerKit();
      // où sont les phares et les feux : on connaît le buggy, la jeep et les bolides de la boutique ; sinon on les pose au jugé sur la boîte du modèle
      var kit = new K.Group(), ph = new K.Group(), lx = max(0.3, min(-b.x0, b.x1) * 0.62), ly = b.y0 + (b.y1 - b.y0) * 0.38, ax = lx, ay = ly, zav = b.z0 - 0.03, zar = b.z1 + 0.03, la = 1, r0 = S.roues[0], r2 = S.roues[2];
      var pr = m.userData && m.userData.mcPhares;   // les modèles détaillés disent où sont leurs phares
      if (pr) { lx = pr[0]; ly = pr[1]; zav = pr[2]; ax = pr[3]; ay = pr[4]; zar = pr[5]; }
      else if (abs(b.z0 + 1.53) < 0.07 && abs(b.z1 - 1.77) < 0.07) { lx = ax = 0.56; ly = ay = 0.8; zav = -1.44; zar = 1.41; }
      else if (abs(b.z0 + 1.78) < 0.07 && abs(b.z1 - 1.83) < 0.07) { lx = ax = 0.62; ly = 1.12; ay = 1.05; zav = -1.62; zar = 1.6; }
      else if (r0 && r2 && abs(r0.z + 1.32) < 0.03 && abs(r2.z - 1.36) < 0.03) { lx = 0.62; ly = 0.66; ax = 0.58; ay = 0.72; zav = -2.19; zar = 2.19; la = 1.5; }
      var mk = function (g, mat, x, y, z, parent) { var o = new K.Mesh(g, mat); o.position.set(x, y, z); o.userData.mcReal = 1; o.frustumCulled = false; parent.add(o); return o; };
      mk(KIT.gLampe, KIT.mLampe, -lx, ly, zav, ph).scale.x = la; mk(KIT.gLampe, KIT.mLampe, lx, ly, zav, ph).scale.x = la;
      mk(KIT.gCone, KIT.mCone, -lx, ly, zav - 0.03, ph).rotation.x = -0.05; mk(KIT.gCone, KIT.mCone, lx, ly, zav - 0.03, ph).rotation.x = -0.05;
      mk(KIT.gSol, KIT.mSol, 0, b.y0 + 0.07, zav - 4.6, ph).renderOrder = 1;
      S.stops = [mk(KIT.gStop, KIT.mStopNuit, -ax, ay, zar, kit), mk(KIT.gStop, KIT.mStopNuit, ax, ay, zar, kit)]; S.stops[0].scale.x = S.stops[1].scale.x = la; S.stops[0].visible = S.stops[1].visible = false;
      ph.visible = false; kit.add(ph); kit.userData.mcReal = 1; m.add(kit); S.kit = kit; S.ph = ph; S.stopEtat = -1;
    } else if (S.f === AILE) { S.demi = max(1.5, min(-b.x0, b.x1) * 0.97); S.aileY = v.kind === 'plane' ? 1.35 : b.y0 + (b.y1 - b.y0) * 0.42; S.arr = b.z1; }
  }
  function reposVehicule(v, S) {
    S.pose = false; S.pitch = S.roll = S.h = S.hv = 0;
    if (S.roues) for (var i = 0; i < S.roues.length; i++) S.roues[i].o.position.y = S.roues[i].y0;
    if (S.kit) S.kit.visible = false;
  }

  // ---- après la mise à jour d'un véhicule par le jeu : on ajoute la vie de la carrosserie et les effets ----
  function apresVehicule(v, S, dt, conduit) {
    var m = v.model; if (S.model !== m) { S.model = m; preparerModele(v, S); S.neuf = 1; }
    if (S.kit && !S.kit.visible) S.kit.visible = true;
    var x = v.pos.x, y = v.pos.y, z = v.pos.z, dx = x - S.x, dy = y - S.y, dz = z - S.z; S.x = x; S.y = y; S.z = z;
    if (S.neuf || dx * dx + dz * dz > 6 || dt <= 0) { S.neuf = 0; S.u = 0; S.acc = 0; S.yaw = v.yaw; S.yr = 0; S.lat = 0; S.pitch = S.roll = S.h = S.hv = 0; S.air = 0; S.tOk = 0; S.pose = false; if (S.roues) for (var r0 = 0; r0 < S.roues.length; r0++) S.roues[r0].o.position.y = S.roues[r0].y0; return; }
    var yaw = v.yaw, fxx = -sin(yaw), fz = -cos(yaw), gx = cos(yaw), gz = -sin(yaw);
    var u = (dx * fxx + dz * fz) / dt, lat = (dx * gx + dz * gz) / dt, acc = borne((u - S.u) / dt, -60, 60), yr = angle(yaw - S.yaw) / dt;
    S.u = u; S.yaw = yaw; S.lat = lat; S.acc += (acc - S.acc) * min(1, dt * 9); S.yr += (yr - S.yr) * min(1, dt * 10);
    var a = abs(u), cp = game.camera.position, loin = (x - cp.x) * (x - cp.x) + (z - cp.z) * (z - cp.z) > 80 * 80, f = S.f;
    if (f === AILE) { avion(v, S, dt, conduit, loin); return; }
    if (f === HELI) { helico(v, S, dt, conduit, loin); return; }

    // --- sol, saut, atterrissage ---
    var sol = f === ROUE ? v.vy === 0 : true, VV = REG.V;
    if (!sol) { S.air += dt; S.vyAvant = v.vy; }
    else if (S.air > 0) {
      var choc = S.air > 0.12 ? min(16, -S.vyAvant) : 0; S.air = 0;
      if (choc > 2) {
        S.hv -= choc * 0.17 * VV.suspension;
        if (choc > 5 && !loin) {
          for (var k = qte(choc * VV.poussiere); k > 0; k--) { var an = rnd() * 6.28; fumee(x + cos(an) * 1.1, y + 0.15, z + sin(an) * 1.1, cos(an) * 2.6, 0.5, sin(an) * 2.6, 0.6, 2.4, 0.9, 0.34, COUL_POUSSIERE[matiere(x, y - 0.5, z) || PIERRE]); }
          if (conduit) { S.cdv -= choc * 0.07; if (oui('CAMERA')) fx.addShake(min(0.3, choc * 0.02) * REG.C.secousse); if (oui('SONS') && REG.S.chocs > 0) son('hit', { vol: min(0.7, choc * 0.05) * REG.S.chocs, pitch: 0.55 }); }
        }
      }
    }
    // --- la carrosserie : tangage (accélération, freinage), roulis (virage, glissade), suspension ---
    var kL = f === LOURD ? 0.55 : 1;
    var pn = f === ROUE ? borne(v.lean || 0, -0.4, 0.4) : 0;   // le jeu penche déjà la voiture dans les virages
    var pc = borne(S.acc * 0.0042, -0.085, 0.07) * VV.tangage * kL;
    var rc = f === ROUE ? borne(-S.yr * min(1, a / 15) * 0.075 - borne(lat, -9, 9) * 0.006, -0.11, 0.11) * VV.roulis : 0;
    S.pitch += (pc - S.pitch) * min(1, dt * 7); S.roll += (rc - S.roll) * min(1, dt * 6);
    if (sol && abs(dy) > 0.02 && abs(dy) < 1.5) S.hv -= dy * 3.2 * VV.suspension;
    var mat = sol && !loin && a > 3 ? matiere(x, y - 0.5, z) : 0;
    if (mat && (mat === SABLE || mat === TERRE || mat === NEIGE) && (S.bosse -= dt) <= 0) { S.bosse = 0.1 + rnd() * 0.22; S.hv += (rnd() - 0.5) * 0.9 * min(1, a / 16) * VV.suspension * kL; }
    S.hv += (-150 * S.h - 13 * S.hv) * dt; S.h = borne(S.h + S.hv * dt, -0.17, 0.13);
    if (abs(S.h) < 0.0005 && abs(S.hv) < 0.005) { S.h = 0; S.hv = 0; }
    var pt = S.roll + pn * 0.35; m.rotation.x += S.pitch; m.rotation.z += pt - pn; m.position.y += S.h;
    if (S.roues && S.roues.length) for (var i = 0; i < S.roues.length; i++) { var w = S.roues[i]; w.o.position.y = w.y0 - borne(S.h / S.sy - w.z * S.pitch + w.x * pt, -0.13, 0.13); }
    // le braquage : les roues avant tournent en douceur (le jeu les faisait sauter d'un coup d'un côté à l'autre dans les virages et les dérapages)
    if (S.roues && S.roues.length > 1) { S.br = (S.br || 0) + (borne(S.roues[0].o.rotation.y, -0.42, 0.42) - (S.br || 0)) * min(1, dt * 9); S.roues[0].o.rotation.y = S.roues[1].o.rotation.y = S.br; }
    if (v._p1) { v._p1.copy(m.position); v._q1.copy(m.quaternion); }
    S.pose = true;

    // --- feux stop ---
    S.frein = sol && a > 2.5 && S.acc * (u > 0 ? 1 : -1) < -10;
    if (loin) return;
    // --- poussière, gerbes, fumée ---
    var P = VV.poussiere * Q, ax = x - fxx * (S.arr || 1.1), az = z - fz * (S.arr || 1.1), d = S.demi || 0.85, cote, n;
    var eau = W.isWater(x, y + 0.25, z);
    if (eau && a > 3) {
      if (!S.eau && a > 7) { for (k = qte(12); k > 0; k--) eclat(x + (rnd() - 0.5) * 2, y + 0.3, z + (rnd() - 0.5) * 2, (rnd() - 0.5) * 6, 4 + rnd() * 4, (rnd() - 0.5) * 6, 0.12, 0.8, 0xd6efff, 15, 1, 0); if (oui('SONS')) son('wave', { vol: 0.3, pitch: 1.3 }); }
      S.acE += dt * min(40, a * 2.2) * P;
      for (n = 0; S.acE >= 1 && n < 4; n++) { S.acE -= 1; cote = rnd() < 0.5 ? -1 : 1; eclat(x + gx * d * cote, y + 0.25, z + gz * d * cote, gx * cote * (2 + rnd() * 3) + fxx * u * 0.3, 2.5 + rnd() * 3, gz * cote * (2 + rnd() * 3) + fz * u * 0.3, 0.1, 0.6, 0xd6efff, 15, 1, 0); if (rnd() < 0.4) fumee(ax, y + 0.3, az, 0, 1.2, 0, 0.5, 1.6, 0.6, 0.4, 0xffffff); }
    }
    S.eau = eau;
    if (sol && !eau && a > 7 && (mat === SABLE || mat === TERRE || mat === NEIGE)) {
      S.acP += dt * min(mat === TERRE ? 10 : 24, a * (mat === TERRE ? 0.4 : 1)) * P;
      for (n = 0; S.acP >= 1 && n < 3; n++) {
        S.acP -= 1; cote = rnd() < 0.5 ? -1 : 1;
        fumee(ax + gx * d * cote, y + 0.15, az + gz * d * cote, -fxx * u * 0.1, 0.5 + rnd() * 0.5, -fz * u * 0.1, mat === TERRE ? 0.4 : 0.6, mat === TERRE ? 1.5 : 2.5, mat === TERRE ? 0.7 : 1.1, mat === TERRE ? 0.2 : 0.34, COUL_POUSSIERE[mat]);
        if (rnd() < 0.3) eclat(ax + gx * d * cote, y + 0.12, az + gz * d * cote, -fxx * u * 0.25 + (rnd() - 0.5) * 2, 2 + rnd() * 2.5, -fz * u * 0.25 + (rnd() - 0.5) * 2, 0.08, 0.6, pioche(COUL_ECLAT[mat]), 16, 1, 1);
      }
    }
    if (f !== ROUE) return;
    // gros freinage : traces de pneus, fumée, crissement
    if (S.frein && conduit && a > 9 && !eau) {
      if (fx.skid) for (cote = -1; cote <= 1; cote += 2) fx.skid(V3.set(ax + gx * d * cote, bas(y - 0.5) + 1.02, az + gz * d * cote), yaw);
      S.acF += dt * 16 * P; for (n = 0; S.acF >= 1 && n < 2; n++) { S.acF -= 1; cote = rnd() < 0.5 ? -1 : 1; fumee(ax + gx * d * cote, y + 0.15, az + gz * d * cote, fxx * u * 0.08, 0.6, fz * u * 0.08, 0.6, 2.2, 0.9, 0.26, 0xe6e6e0); }
      if (oui('SONS') && REG.S.crissement > 0 && (S.sonT -= dt) <= 0) { S.sonT = 0.3; son('drift', { amount: 0.4, vol: 0.55 * REG.S.crissement, pitch: 1.1 }); }
    } else S.sonT = 0;
    // démarrage : l'échappement crache un peu de fumée ; à l'arrêt, un petit nuage de temps en temps
    if (conduit && sol && ((S.acc > 8 && u > 0.3 && u < 9) || (a < 0.6 && rnd() < dt * 2.5))) {
      S.acF += dt * (a < 0.6 ? 30 : 18) * P; if (S.acF >= 1) { S.acF -= 1; fumee(x - fxx * (S.arr / 0.72 + 0.15) + gx * (rnd() < 0.5 ? -0.45 : 0.45), y + 0.5, z - fz * (S.arr / 0.72 + 0.15) + gz * (rnd() < 0.5 ? -0.45 : 0.45), -fxx * 1.5, 0.5, -fz * 1.5, 0.3, 1.3, 0.8, 0.3, 0x5c5c62); }
    }
  }
  // ---- avions : poussière au roulage, traînées au bout des ailes, petit tremblement avant le décollage ----
  function avion(v, S, dt, conduit, loin) {
    var sp = typeof v.speed === 'number' ? v.speed : abs(S.u), x = v.pos.x, y = v.pos.y, z = v.pos.z, m = v.model, VV = REG.V;
    if (++S.pas % 5 === 0 || S.alt < 3) { var top = W.topAt(x, z, y + 0.8, y - 60); S.alt = top > -900 ? y - (top + 1) : 99; }
    S.sol = v.kind === 'jet' && v.mode ? v.mode === 'ground' : S.alt < 0.7;
    if (loin) return;
    if (S.sol && sp > 6) {
      var mat = matiere(x, y - 0.6, z) || PIERRE;
      S.acP += dt * min(20, sp * 0.6) * VV.poussiere * Q * (mat === ROUTE || mat === PIERRE ? 0.35 : 1);
      if (S.acP >= 1) { S.acP -= 1; fumee(x + sin(v.yaw) * 1.5 + (rnd() - 0.5) * 2, y + 0.2, z + cos(v.yaw) * 1.5 + (rnd() - 0.5) * 2, sin(v.yaw) * sp * 0.15, 0.6, cos(v.yaw) * sp * 0.15, 0.7, 2.6, 1, 0.26, COUL_POUSSIERE[mat]); }
      // le tremblement du roulage (visuel seulement)
      if (conduit && VV.tremblement > 0 && m) { m.position.y += sin(I.time * 43) * 0.018 * min(1, sp / 14) * VV.tremblement; m.rotation.z += sin(I.time * 31) * 0.006 * min(1, sp / 14) * VV.tremblement; if (v._p1) { v._p1.copy(m.position); v._q1.copy(m.quaternion); } }
    }
    // traînées blanches au bout des ailes : à pleine vitesse ou dans un virage serré
    var fort = !S.sol && VV.trainees > 0 && (sp > (v.kind === 'plane' ? 36 : 44) || (abs(v.roll || 0) > 0.38 && sp > 22));
    if (fort && m) {
      if (leger && S.pas % 2) return;
      m.updateMatrix();
      for (var i = 0; i < 2; i++) {
        V3.set(i ? S.demi : -S.demi, S.aileY, 0.35).applyMatrix4(m.matrix);
        if (S.tOk) { var dx = V3.x - S.tx[i], dy = V3.y - S.ty[i], dz = V3.z - S.tz[i]; if (dx * dx + dy * dy + dz * dz < 36) trait(S.tx[i], S.ty[i], S.tz[i], V3.x, V3.y, V3.z, 0.07 * VV.trainees, leger ? 0.3 : 0.5, 0xdff2ff, 0.55); }
        S.tx[i] = V3.x; S.ty[i] = V3.y; S.tz[i] = V3.z;
      }
      S.tOk = 1;
    } else S.tOk = 0;
  }
  // ---- hélico : le souffle du rotor soulève la poussière près du sol ----
  function helico(v, S, dt, conduit, loin) {
    if (loin || REG.V.trainees <= 0) return; var x = v.pos.x, y = v.pos.y, z = v.pos.z;
    if (++S.pas % 6 === 0) { var top = W.topAt(x, z, y + 0.8, y - 30); S.alt = top > -900 ? y - (top + 1) : 99; }
    var tourne = conduit || !v.grounded; if (!tourne || S.alt > 7) return;
    S.acP += dt * 26 * (1 - S.alt / 7) * REG.V.poussiere * Q;
    for (var n = 0; S.acP >= 1 && n < 3; n++) { S.acP -= 1; var an = rnd() * 6.28, r = 2.4 + rnd() * 2.2, mat = matiere(x + cos(an) * r, y - S.alt - 0.5, z + sin(an) * r) || PIERRE; fumee(x + cos(an) * r, y - S.alt + 0.2, z + sin(an) * r, cos(an) * 4, 0.4, sin(an) * 4, 0.7, 2.8, 1, mat === SABLE || mat === NEIGE ? 0.34 : 0.18, COUL_POUSSIERE[mat]); }
  }
  // ---- la caméra des véhicules (après celle du jeu) ----
  function cameraVehicule(v, S, cam, dt) {
    var f = S.f, CC = REG.C, sp = f === AILE ? (typeof v.speed === 'number' ? v.speed : 0) : abs(S.u), bouge = false;
    if (f === ROUE) {
      var cible = borne((sp - 26) * 0.4, 0, 7) * CC.fov; S.fovX = cible; if (cible > 0.01) { cam.fov += cible; bouge = true; }
      var rc = borne(-S.yr * 0.022 * min(1, sp / 14), -0.04, 0.04) * CC.penche; S.cr += (rc - S.cr) * min(1, dt * 4); if (abs(S.cr) > 0.0005) cam.rotateZ(S.cr);
      if (sp > 24 && CC.vibration > 0) cam.position.y += sin(I.time * 61) * min(0.012, (sp - 24) * 0.0007) * CC.vibration;
    }
    // la secousse des chocs (le jeu l'ajoute pour le héros à pied, pas en véhicule)
    var sh = fx.shake; if (sh > 0 && CC.secousse > 0) { var k = sh * sh * 0.15 * CC.secousse; cam.position.x += (rnd() - 0.5) * k; cam.position.y += (rnd() - 0.5) * k; cam.rotateZ((rnd() - 0.5) * k * 0.2); }
    // l'atterrissage : la caméra s'enfonce un peu puis remonte
    if (S.cd || S.cdv) { S.cdv += (-90 * S.cd - 11 * S.cdv) * dt; S.cd = borne(S.cd + S.cdv * dt, -0.5, 0.3); if (abs(S.cd) < 0.001 && abs(S.cdv) < 0.01) S.cd = S.cdv = 0; cam.position.y += S.cd * CC.secousse; }
    // le roulage avant le décollage
    if (f === AILE && S.sol && sp > 5 && REG.V.tremblement > 0) { var t = min(1, sp / 14) * 0.022 * REG.V.tremblement * CC.secousse; cam.position.y += (rnd() - 0.5) * t; cam.position.x += (rnd() - 0.5) * t * 0.6; }
    if (bouge) cam.updateProjectionMatrix();
  }
  // ---- chaque image : phares la nuit, feux stop, la lumière du joueur, le vent ----
  function vehiculesImage(dt) {
    var actif = oui('VEHICULES') && I.world === 'iles', nuit = game.night || 0, allume = actif && REG.V.phares && nuit > REG.V.nuit, cp = game.camera.position, pv = PL.vehicle, i, v, S;
    if (pv !== dernierVeh) { if (dernierVeh && dernierVeh._mcr) { dernierVeh._mcr.fovX = 0; dernierVeh._mcr.cd = dernierVeh._mcr.cdv = 0; } dernierVeh = pv; }
    for (i = 0; i < suivis.length; i++) {
      v = suivis[i]; S = v._mcr; if (!S.kit) continue;
      if (!actif) { if (S.kit.visible) S.kit.visible = false; continue; }
      var pres = v.model.visible && hyp(v.pos.x - cp.x, v.pos.z - cp.z) < 110, ph = allume && pres && (v === pv || nuit > REG.V.nuit);
      if (S.ph.visible !== ph) S.ph.visible = ph;
      var e = !REG.V.feuxStop ? 0 : (S.frein && v === pv) ? 2 : ph ? 1 : 0;
      if (e !== S.stopEtat) { S.stopEtat = e; var mm = e === 2 ? KIT.mStop1 : KIT.mStopNuit; S.stops[0].material = mm; S.stops[1].material = mm; S.stops[0].visible = S.stops[1].visible = e > 0; }
    }
    // une seule vraie lumière : devant le véhicule du joueur, la nuit
    if (phare) {
      S = pv && pv._mcr; var veut = allume && REG.V.phareJoueur && S && S.f === ROUE && S.kit ? 26 : 0;
      phare.intensity += (veut - phare.intensity) * min(1, dt * 6); if (phare.intensity < 0.05) phare.intensity = 0;
      if (veut) { var mp = pv.model.position, yw = pv.yaw; phare.position.set(mp.x - sin(yw) * 1.2, mp.y + 1.2, mp.z - cos(yw) * 1.2); phare.target.position.set(mp.x - sin(yw) * 15, mp.y + 0.2, mp.z - cos(yw) * 15); phare.target.updateMatrixWorld(); }
    }
    // le vent
    var niveau = 0;
    if (oui('SONS') && REG.S.vent > 0 && pv && pv._mcr && pv._mcr.f && I.mode === 'playing' && I.world === 'iles') { S = pv._mcr; var sp = S.f === AILE ? (typeof pv.speed === 'number' ? pv.speed : 0) : abs(S.u), t0 = S.f === AILE ? 22 : S.f === HELI ? 12 : 17; niveau = borne((sp - t0) / 26, 0, 1); niveau *= niveau; }
    souffle(niveau * REG.S.vent);
  }

  // =====================================================================================
  //  4. LES SONS DES VÉHICULES (locaux : rien n'est envoyé à l'autre joueur)
  // =====================================================================================
  function son(nom, o) { var a = game.audio; if (a && a.play) try { a.play(nom, o); } catch (e) { } }
  // les passages de vitesses : la hauteur du moteur monte, retombe au changement de rapport, puis remonte
  var RAP = { g: 0, t: 0, dernier: 0 }, MONTE = [0.3, 0.54, 0.77], DESCEND = [0.2, 0.42, 0.65], BASE = [0.04, 0.2, 0.34, 0.48], PLAGE = [0.56, 0.52, 0.5, 0.56];
  function rapports(v, maintenant) {
    var g = RAP.g, dt = max(0, min(0.2, maintenant - RAP.dernier)); RAP.dernier = maintenant; if (dt > 0.15) { g = 0; RAP.t = 0; }
    if (g < 3 && v > MONTE[g]) { g++; RAP.t = 0.17; } else if (g > 0 && v < DESCEND[g - 1]) { g--; RAP.t = 0.07; }
    RAP.g = g; if (RAP.t > 0) RAP.t -= dt;
    var lo = g === 0 ? 0 : DESCEND[g - 1], hi = g === 3 ? 1.05 : MONTE[g], k = borne((v - lo) / (hi - lo), 0, 1.15), out = BASE[g] + k * PLAGE[g];
    if (RAP.t > 0) out *= 0.7;
    return borne(out, 0, 1.2);
  }
  function brancherSon() {
    var a = game.audio; if (!a || typeof a.setEngine !== 'function') return;
    var se0 = a.setEngine;
    a.setEngine = function (nom, v) {
      if (nom === 'car' && REG.ACTIF && REG.SONS && REG.S.rapports && !PANNE.son && this.ctx) {
        try { var pv = PL.vehicle, S = pv && pv._mcr; if (S && S.f === ROUE) v = rapports(v || 0, this.ctx.currentTime); } catch (e) { erreur('son', e); }
      }
      return se0.call(this, nom, v);
    };
  }
  // le vent : un souffle filtré dont le volume suit la vitesse
  function souffle(niveau) {
    var a = game.audio; if (!a || !a.ctx || !a.sfxBus || PANNE.son) return;
    try {
      var t = a.ctx.currentTime;
      if (!vent) {
        if (niveau <= 0.01 || !a.loops || !a.loops.noise) return;
        var src = a.ctx.createBufferSource(), fl = a.ctx.createBiquadFilter(), g = a.ctx.createGain(); src.buffer = a.loops.noise; src.loop = true; fl.type = 'bandpass'; fl.Q.value = 0.55; fl.frequency.value = 420; g.gain.value = 0;
        src.connect(fl); fl.connect(g); g.connect(a.sfxBus); src.start(t, rnd()); vent = { src: src, f: fl, g: g, n: -1, calme: 0 };
      }
      if (abs(niveau - vent.n) > 0.015) { vent.n = niveau; vent.g.gain.setTargetAtTime(niveau * 0.13, t, 0.18); vent.f.frequency.setTargetAtTime(380 + niveau * 1000, t, 0.25); }
      if (niveau <= 0.01) { if (!vent.calme) vent.calme = t; else if (t - vent.calme > 4) { var w = vent; vent = null; try { w.src.stop(t + 0.05); } catch (e2) { } w.src.onended = function () { try { w.src.disconnect(); w.f.disconnect(); w.g.disconnect(); } catch (e3) { } }; } }
      else vent.calme = 0;
    } catch (e) { erreur('son', e); }
  }

  // =====================================================================================
  //  5. LES ARMES
  // =====================================================================================
  var A = { kick: 0, roule: 0, ck: 0, cky: 0, ouv: 0, ouvAff: -1, rech: 0, pret: 0, tocT: 0 };
  // les armes qui tirent de vraies cartouches (les autres crachent de petits éclats de couleur)
  var CARTOUCHE = { pistol: 1, ironPistol: 1, smg: 1, rifle: 1, minigun: 1, sniper: 1, shotgun: 2, sandShotgun: 2, thunderRifle: 1 };
  function forceArme(w) { return borne(0.4 + (w.shake || 0.03) * 3.2 + (w.pellets ? 0.5 : 0) + (w.splash ? 0.35 : 0) + (w.scope ? 0.3 : 0), 0.35, 1.5); }
  function brancherArmes() {
    var f0 = PL.fire;
    PL.fire = function (w, origine, dir) {
      var n = this.stats ? this.stats.shots : 0, r = f0.apply(this, arguments);
      if (REG.ACTIF && REG.ARMES && !PANNE.arme && this.stats && this.stats.shots !== n) { try { tirFait(this, w, origine, dir); } catch (e) { erreur('arme', e); } }
      return r;
    };
    var a0 = PL.animate;
    PL.animate = function (dt) {
      a0.call(this, dt);
      if (REG.ACTIF && REG.ARMES && !PANNE.arme) { try { animerArme(this, dt); } catch (e) { erreur('arme', e); } }
    };
    var PJ = game.projectiles, i0 = PJ.impact;
    PJ.impact = function (t, e, s) {
      if (REG.ACTIF && REG.ARMES && !PANNE.arme) { try { impact(t, e, s); } catch (er) { erreur('arme', er); } }
      return i0.apply(this, arguments);
    };
    var eq0 = PL.equip;
    PL.equip = function () {
      eq0.call(this);
      try {
        var id = this.item, base = this.heldMeshes && this.heldMeshes[id], veut = REG.ACTIF && REG.ARMES && REG.A.details && DETAILS[id];
        if (!base) return;
        if (veut && !base.userData.mcDetails) { base.userData.mcDetails = ajouterDetails(base, id); eq0.call(this); }
        else if (!veut && base.userData.mcDetails) { base.remove(base.userData.mcDetails); base.userData.mcDetails = null; eq0.call(this); }
      } catch (e) { erreur('arme', e); }
    };
    try { PL.equip(); } catch (e) { erreur('arme', e); }
  }
  // ---- un tir vient de partir ----
  function tirFait(p, w, origine, dir) {
    var AA = REG.A, k = forceArme(w), id = p.item, yaw = p.yaw, rx = cos(yaw), rz = -sin(yaw), bx, by, bz;
    A.kick = min(1.6, A.kick + k); A.roule = (rnd() - 0.5) * 0.12 * k;
    A.ck = min(0.045, A.ck + 0.011 * k * AA.coupCamera * (p.zoom ? 0.5 : 1)); A.cky += (rnd() - 0.5) * 0.008 * k * AA.coupCamera;
    A.ouv = min(1.6, A.ouv + 0.28 + k * 0.3);
    // la bouche du canon (même calcul que le jeu)
    if (p.view === 'third') { bx = p.pos.x + rx * 0.42 + dir.x; by = p.pos.y + 1.35 + dir.y; bz = p.pos.z + rz * 0.42 + dir.z; }
    else { bx = origine.x + rx * 0.22 + dir.x * 0.8; by = origine.y - 0.18 + dir.y * 0.8; bz = origine.z + rz * 0.22 + dir.z * 0.8; }
    var c = w.color || 0xffe9a0, cart = CARTOUCHE[id], n;
    // étincelles et petite fumée à la bouche
    if (AA.fumee > 0) {
      for (n = qte((w.pellets ? 5 : 2) * AA.fumee); n > 0; n--) { var vv = 9 + rnd() * 9; etincelle(bx, by, bz, dir.x * vv + (rnd() - 0.5) * 5, dir.y * vv + (rnd() - 0.5) * 5, dir.z * vv + (rnd() - 0.5) * 5, 0.035, 0.12 + rnd() * 0.08, cart ? 0xffd98a : c, 4, 1.5); }
      if (cart || w.splash) fumee(bx + dir.x * 0.15, by + dir.y * 0.15, bz + dir.z * 0.15, dir.x * 1.2, 0.5, dir.z * 1.2, 0.22, 0.9, 0.55, 0.22 * min(1.5, AA.fumee), 0xd8d8d8);
    }
    // douille (le jeu en fait déjà une pour quelques armes) ou éclats de couleur pour les armes magiques
    if (AA.douilles > 0) {
      var ex = bx - dir.x * 0.6, ey = by - dir.y * 0.6, ez = bz - dir.z * 0.6;
      if (cart) { if (!(w.loot || id === 'ironPistol')) eclat(ex, ey, ez, rx * (2 + rnd()) + p.vel.x, 2.5 + rnd(), rz * (2 + rnd()) + p.vel.z, cart === 2 ? 0.07 : 0.05, 1.5, cart === 2 ? 0xd23b3b : 0xd9a441, 16, 2.2, 1); }
      else for (n = qte(2 * AA.douilles); n > 0; n--) eclat(ex, ey, ez, rx * (1 + rnd() * 2) + (rnd() - 0.5) + p.vel.x, 1.5 + rnd() * 2, rz * (1 + rnd() * 2) + (rnd() - 0.5) + p.vel.z, 0.045, 0.7, c, 12, 1, 1);
    }
  }
  // ---- l'arme dans la main : recul plus net, rechargement plus lisible ----
  function animerArme(p, dt) {
    var AA = REG.A, vm = p.viewModelItem, k = A.kick, id = p.item, arme = K.armes[id], fusil = arme && arme.kind === 'gun';
    A.kick = k > 0.002 ? k * Math.exp(-dt * 13) : 0; A.roule *= Math.exp(-dt * 10);
    if (!fusil) return;
    var r = k * AA.recul;
    if (vm) { vm.position.z += r * 0.045; vm.position.y += r * 0.012; vm.rotation.x += r * 0.11; vm.rotation.z += A.roule * AA.recul; }
    var u = p.model && p.model.userData; if (u && u.armR) u.armR.rotation.x += r * 0.13;
    // rechargement : l'arme bascule pour montrer le chargeur, un petit coup sec quand il rentre, puis elle remonte d'un geste vif
    var ch = AA.rechargement > 0 && game.plus && game.plus.chargeur ? game.plus.chargeur(id) : null, enCours = ch && ch.recharge > 0 && !p.vehicle;
    if (enCours) {
      var t = 1 - ch.recharge / ch.temps, b = min(1, t * 6, (1 - t) * 6), clac = t > 0.58 && t < 0.72 ? sin((t - 0.58) / 0.14 * PI) : 0, fin = t > 0.86 ? sin((t - 0.86) / 0.14 * PI) : 0, R = AA.rechargement;
      if (vm) { vm.rotation.z += b * 0.3 * R; vm.rotation.y = 0.08 + b * 0.35 * R; vm.position.y += clac * 0.05 * R; vm.rotation.x += -fin * 0.3 * R + clac * 0.1 * R; vm.position.z += fin * 0.05 * R; }
      if (p.held3) p.held3.rotation.z += b * 0.2 * R;
      if (u && u.armL) u.armL.rotation.x += clac * 0.35 * R;
      if (A.rech === 1 && t >= 0.6) { A.rech = 2; var px = p.pos.x + cos(p.yaw) * 0.3 - sin(p.yaw) * 0.4, pz = p.pos.z - sin(p.yaw) * 0.3 - cos(p.yaw) * 0.4; for (var n = qte(3); n > 0; n--) etincelle(px, p.pos.y + 1.25, pz, (rnd() - 0.5) * 3, 1 + rnd() * 2, (rnd() - 0.5) * 3, 0.03, 0.2, ch.son === 'magie' ? (arme.color || 0x9fe8ff) : 0xfff2c0, 9, 1.4); }
      if (!A.rech) A.rech = 1;
    } else {
      if (vm && vm.rotation.y !== 0.08 && A.rech) vm.rotation.y = 0.08;
      if (A.rech) { A.rech = 0; if (ch && ch.recharge <= 0 && ch.reste >= ch.max) { A.pret = 0.3; A.ouv = max(A.ouv, 0.9); } }
    }
  }
  // ---- chaque image : le coup de caméra, le viseur, les traînées des projectiles ----
  function armesImage(dt) {
    var actif = oui('ARMES'), AA = REG.A, cam = game.camera;
    // le coup de caméra : il monte d'un coup et redescend tout seul ; la visée (le vrai angle du héros) ne bouge pas
    if (A.ck > 0.0002 || abs(A.cky) > 0.0002) {
      if (actif && !PL.vehicle && I.mode === 'playing') { cam.rotateX(A.ck); cam.rotateY(A.cky); }
      A.ck *= Math.exp(-dt * 11); A.cky *= Math.exp(-dt * 11);
    }
    // le viseur s'écarte quand on tire (et un peu quand on court), puis se resserre
    var el = game.hud && game.hud.cross;
    if (el) {
      A.ouv = A.ouv > 0.005 ? A.ouv * Math.exp(-dt * 7.5) : 0;
      var cible = actif && AA.viseur > 0 && !PL.vehicle ? 1 + A.ouv * 0.45 * AA.viseur : 1;
      if (abs(cible - A.ouvAff) > 0.012 || (cible === 1 && A.ouvAff !== 1)) { A.ouvAff = cible; el.style.scale = cible === 1 ? '' : cible.toFixed(2); }
    }
    // les projectiles : une traînée lumineuse derrière chacun, et une gerbe quand ils entrent dans l'eau
    var liste = game.projectiles && game.projectiles.list; if (!liste || !actif || PANNE.arme) return;
    var nmax = leger ? 14 : 40, un2 = leger && (tic & 1);
    for (var i = liste.length - 1, vu = 0; i >= 0 && vu < nmax; i--, vu++) {
      var r = liste[i], p = r.pos; if (!p) continue;
      if (r._rx === undefined) { r._rx = p.x; r._ry = p.y; r._rz = p.z; r._re = W.isWater(p.x, p.y, p.z) ? 1 : 0; continue; }
      if (un2) continue;
      var dx = p.x - r._rx, dy = p.y - r._ry, dz = p.z - r._rz, d2 = dx * dx + dy * dy + dz * dz; if (d2 < 0.09) continue;
      if (AA.trainees > 0 && d2 < 400) { var ep = borne((r.size || 0.1) * 0.55, 0.03, 0.13) * AA.trainees; trait(r._rx, r._ry, r._rz, p.x, p.y, p.z, ep, r.splash ? 0.3 : 0.13, r.color == null ? 0xffe9a0 : r.color, r.owner === 'player' ? 1.25 : 0.9); }
      if (AA.impacts > 0) { var e = W.isWater(p.x, p.y, p.z) ? 1 : 0; if (e !== r._re) { r._re = e; if (e && dy < 0) plouf((r._rx + p.x) / 2, (r._ry + p.y) / 2, (r._rz + p.z) / 2, r.splash ? 2 : 1); } }
      r._rx = p.x; r._ry = p.y; r._rz = p.z;
    }
  }
  function plouf(x, y, z, force) {
    var haut = W.isWater(x, y + 0.5, z) ? y + 0.5 : y, n;
    for (n = qte(5 * force * REG.A.impacts); n > 0; n--) eclat(x + (rnd() - 0.5) * 0.3, haut + 0.1, z + (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 2.5 * force, 3 + rnd() * 3 * force, (rnd() - 0.5) * 2.5 * force, 0.08, 0.6, 0xd6efff, 15, 1, 0);
    fumee(x, haut + 0.15, z, 0, 1.6, 0, 0.35 * force, 1.3, 0.5, 0.55, 0xffffff);
  }
  // ---- un projectile touche quelque chose : l'effet dépend de la matière ----
  var HIT = { x: 0, y: 0, z: 0, nx: 0, ny: 1, nz: 0 };
  function faceTouchee(px, py, pz, dx, dy, dz) {
    var x = px, y = py, z = pz, i;
    for (i = 0; i < 10 && W.solid(x, y, z); i++) { x -= dx * 0.12; y -= dy * 0.12; z -= dz * 0.12; }
    if (i === 0 || i === 10) return false;
    for (i = 0; i < 6; i++) {
      var bx = x + dx * 0.03, by = y + dy * 0.03, bz = z + dz * 0.03;
      if (W.solid(bx, by, bz)) {
        var cx = bas(bx) !== bas(x), cy = bas(by) !== bas(y), cz = bas(bz) !== bas(z), ax = cx ? abs(dx) : -1, ay = cy ? abs(dy) : -1, az = cz ? abs(dz) : -1;
        if (!cx && !cy && !cz) { ax = abs(dx); ay = abs(dy); az = abs(dz); }
        HIT.nx = HIT.ny = HIT.nz = 0; HIT.x = x; HIT.y = y; HIT.z = z;
        if (ax >= ay && ax >= az) { HIT.nx = dx > 0 ? -1 : 1; HIT.x = (dx > 0 ? bas(bx) : bas(bx) + 1) + HIT.nx * 0.02; }
        else if (ay >= az) { HIT.ny = dy > 0 ? -1 : 1; HIT.y = (dy > 0 ? bas(by) : bas(by) + 1) + HIT.ny * 0.02; }
        else { HIT.nz = dz > 0 ? -1 : 1; HIT.z = (dz > 0 ? bas(bz) : bas(bz) + 1) + HIT.nz * 0.02; }
        return true;
      }
      x = bx; y = by; z = bz;
    }
    return false;
  }
  function impact(t, e, s) {
    var AA = REG.A; if (AA.impacts <= 0 && AA.marques <= 0) return;
    var p = e || t.pos, v = t.vel; if (!p || !v) return;
    var cp = game.camera.position, d2 = (p.x - cp.x) * (p.x - cp.x) + (p.y - cp.y) * (p.y - cp.y) + (p.z - cp.z) * (p.z - cp.z); if (d2 > 90 * 90) return;
    var vl = Math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z) || 1, dx = v.x / vl, dy = v.y / vl, dz = v.z / vl, n, c = t.color == null ? 0xffe9a0 : t.color, P = AA.impacts * (t.pellets ? 0.5 : 1);
    if (s) {   // un monstre : une gerbe d'étincelles claires qui repart vers le tireur (le jeu fait déjà le flash blanc et le recul)
      for (n = qte(5 * P); n > 0; n--) etincelle(p.x, p.y, p.z, -dx * (2 + rnd() * 4) + (rnd() - 0.5) * 6, 1 + rnd() * 4, -dz * (2 + rnd() * 4) + (rnd() - 0.5) * 6, 0.04, 0.16 + rnd() * 0.1, rnd() < 0.5 ? 0xffffff : c, 12, 1.5);
      return;
    }
    if (!faceTouchee(p.x, p.y, p.z, dx, dy, dz)) return;
    var mat = matiere(HIT.x - HIT.nx * 0.3, HIT.y - HIT.ny * 0.3, HIT.z - HIT.nz * 0.3) || PIERRE, hx = HIT.x, hy = HIT.y, hz = HIT.z, nx = HIT.nx, ny = HIT.ny, nz = HIT.nz, gros = t.splash || t.blast ? 1 : 0;
    if (AA.marques > 0 && (!leger || !t.pellets || rnd() < 0.4)) marque(hx, hy, hz, nx, ny, nz, (gros ? 0.95 : 0.2 + rnd() * 0.1) * AA.marques, gros ? 0x0c0c0c : COUL_MARQUE[mat], (gros ? 1.5 : 1) * AA.dureeMarque * (leger ? 0.6 : 1));
    if (AA.impacts <= 0 || t.blast) return;
    var ec = COUL_ECLAT[mat], cp2 = COUL_POUSSIERE[mat];
    // la direction du rebond (miroir sur la face touchée), pour lancer les éclats du bon côté
    var dn = dx * nx + dy * ny + dz * nz, ox = dx - 2 * dn * nx, oy = dy - 2 * dn * ny, oz = dz - 2 * dn * nz;
    var jet = function (nb, vit, taille, vie, grav, sx, lueur) {
      for (var q = qte(nb * P); q > 0; q--) {
        var vv = vit * (0.5 + rnd()), vx = (ox * 0.5 + nx * 0.6 + (rnd() - 0.5) * 0.9) * vv, vy = (oy * 0.5 + ny * 0.6 + (rnd() - 0.5) * 0.9) * vv + 1.2, vz = (oz * 0.5 + nz * 0.6 + (rnd() - 0.5) * 0.9) * vv;
        if (lueur) etincelle(hx, hy, hz, vx, vy, vz, taille, vie * (0.7 + rnd() * 0.6), lueur, grav, 1.7); else eclat(hx, hy, hz, vx, vy, vz, taille * (0.7 + rnd() * 0.6), vie, pioche(ec), grav, sx, 1);
      }
    };
    var nuage = function (taille, grossit, vie, alpha) { fumee(hx + nx * 0.1, hy + ny * 0.1, hz + nz * 0.1, nx * 0.8, ny * 0.8 + 0.4, nz * 0.8, taille, grossit, vie, alpha, cp2); };
    if (mat === PIERRE || mat === ROUTE) { jet(4, 7, 0.035, 0.28, 14, 1, 0xffc46a); jet(3, 4, 0.07, 0.7, 16, 1); nuage(0.3, 1, 0.5, 0.3); }
    else if (mat === METAL) { jet(8, 9, 0.035, 0.34, 13, 1, 0xfff0a0); jet(1, 4, 0.06, 0.6, 16, 1); }
    else if (mat === BOIS) { jet(6, 4.5, 0.05, 0.8, 15, 3); nuage(0.25, 0.9, 0.5, 0.25); }
    else if (mat === SABLE) { nuage(0.45, 1.6, 0.8, 0.42); nuage(0.3, 1.1, 0.6, 0.35); jet(3, 3.5, 0.055, 0.6, 16, 1); }
    else if (mat === TERRE) { jet(5, 4, 0.07, 0.7, 16, 1); nuage(0.3, 1.1, 0.6, 0.26); }
    else if (mat === FEUILLE) { jet(5, 3, 0.07, 1.1, 5, 1.6); }
    else if (mat === NEIGE) { jet(5, 4, 0.06, 0.7, 13, 1); nuage(0.35, 1.2, 0.6, 0.4); }
    else if (mat === VERRE) { jet(5, 6, 0.04, 0.3, 13, 1, 0xdff6ff); jet(4, 4.5, 0.05, 0.7, 16, 2); }
    // un petit « toc » si c'est tout près
    if (oui('SONS') && REG.S.impacts > 0 && d2 < 26 * 26 && !gros && I.time > A.tocT && (mat === PIERRE || mat === METAL || mat === BOIS || mat === ROUTE)) { A.tocT = I.time + 0.09; son('dig', { vol: 0.22 * REG.S.impacts * (1 - Math.sqrt(d2) / 30), pitch: mat === METAL ? 2.2 : mat === BOIS ? 1.25 : 1.7 }); }
  }

  // ---- détails en blocs ajoutés aux armes principales (par-dessus le modèle du jeu, qui n'est pas changé) ----
  //      [largeur, hauteur, profondeur, x, y, z, couleur] ; le canon pointe vers -z, la poignée est en (0, -0.17, -0.04)
  var ACIER = 0x2a2f3a, GRIS = 0x565e6e, LAITON = 0xd9a441, BOISC = 0x8a5c32, ROUGE = 0xd23b3b, CLAIR = 0xc8ccd4;
  var DETAILS = {
    pistol: [[0.022, 0.04, 0.022, 0, 0.135, -0.27, CLAIR], [0.02, 0.035, 0.02, -0.04, 0.132, -0.03, ACIER], [0.02, 0.035, 0.02, 0.04, 0.132, -0.03, ACIER],
      [0.02, 0.02, 0.11, 0, -0.105, -0.13, ACIER], [0.02, 0.05, 0.02, 0, -0.08, -0.185, ACIER], [0.018, 0.05, 0.018, 0, -0.085, -0.115, LAITON],
      [0.08, 0.08, 0.03, 0, 0.03, -0.475, ACIER], [0.11, 0.03, 0.14, 0, -0.295, -0.04, ACIER],
      [0.136, 0.09, 0.014, 0, 0.035, -0.03, ACIER], [0.136, 0.09, 0.014, 0, 0.035, -0.06, ACIER], [0.136, 0.09, 0.014, 0, 0.035, -0.09, ACIER], [0.012, 0.05, 0.08, 0.066, 0.045, -0.17, ACIER]],
    smg: [[0.022, 0.045, 0.022, 0, 0.14, -0.36, CLAIR], [0.05, 0.04, 0.02, 0, 0.135, -0.04, ACIER],
      [0.03, 0.03, 0.24, 0, 0.03, 0.12, ACIER], [0.05, 0.15, 0.03, 0, -0.01, 0.245, ACIER], [0.03, 0.03, 0.1, 0, -0.07, 0.2, ACIER],
      [0.085, 0.085, 0.06, 0, 0.03, -0.63, ACIER], [0.02, 0.02, 0.11, 0, -0.105, -0.13, ACIER], [0.02, 0.05, 0.02, 0, -0.08, -0.185, ACIER],
      [0.07, 0.03, 0.09, 0, -0.3, -0.231, LAITON], [0.03, 0.03, 0.05, 0.078, 0.06, -0.14, CLAIR], [0.07, 0.1, 0.07, 0, -0.12, -0.36, GRIS]],
    rifle: [[0.022, 0.05, 0.022, 0, 0.145, -0.54, CLAIR], [0.11, 0.11, 0.2, 0, 0.025, -0.64, GRIS], [0.115, 0.03, 0.03, 0, 0.025, -0.58, ACIER], [0.115, 0.03, 0.03, 0, 0.025, -0.64, ACIER], [0.115, 0.03, 0.03, 0, 0.025, -0.7, ACIER],
      [0.09, 0.09, 0.07, 0, 0.03, -0.915, ACIER], [0.06, 0.12, 0.085, 0, -0.33, -0.355, ACIER], [0.065, 0.025, 0.09, 0, -0.395, -0.365, LAITON],
      [0.1, 0.17, 0.03, 0, -0.02, 0.29, ACIER], [0.02, 0.02, 0.11, 0, -0.105, -0.13, ACIER], [0.02, 0.05, 0.02, 0, -0.08, -0.185, ACIER], [0.03, 0.03, 0.06, 0.078, 0.06, -0.2, CLAIR], [0.012, 0.05, 0.09, 0.067, 0.04, -0.3, ACIER]],
    shotgun: [[0.05, 0.05, 0.36, 0, -0.035, -0.72, ACIER], [0.03, 0.035, 0.03, 0, 0.075, -0.88, LAITON], [0.1, 0.17, 0.03, 0, -0.02, 0.29, BOISC], [0.1, 0.03, 0.26, 0, -0.105, 0.14, BOISC],
      [0.116, 0.086, 0.02, 0, -0.06, -0.44, ACIER], [0.116, 0.086, 0.02, 0, -0.06, -0.5, ACIER], [0.116, 0.086, 0.02, 0, -0.06, -0.56, ACIER],
      [0.035, 0.055, 0.035, 0.08, 0.03, -0.14, ROUGE], [0.035, 0.055, 0.035, 0.08, 0.03, -0.2, ROUGE], [0.035, 0.055, 0.035, 0.08, 0.03, -0.26, ROUGE],
      [0.037, 0.018, 0.037, 0.08, -0.005, -0.14, LAITON], [0.037, 0.018, 0.037, 0.08, -0.005, -0.2, LAITON], [0.037, 0.018, 0.037, 0.08, -0.005, -0.26, LAITON],
      [0.02, 0.02, 0.11, 0, -0.105, -0.13, ACIER], [0.02, 0.05, 0.02, 0, -0.08, -0.185, ACIER], [0.075, 0.075, 0.03, 0, 0.03, -0.9, ACIER]],
    sniper: [[0.1, 0.1, 0.09, 0, 0.03, -1.4, ACIER], [0.105, 0.03, 0.03, 0, 0.03, -1.37, GRIS], [0.105, 0.03, 0.03, 0, 0.03, -1.42, GRIS],
      [0.03, 0.03, 0.09, 0.085, 0.05, -0.12, CLAIR], [0.045, 0.045, 0.045, 0.1, 0.03, -0.07, ACIER], [0.1, 0.05, 0.2, 0, 0.075, 0.16, BOISC], [0.1, 0.18, 0.03, 0, -0.02, 0.31, ACIER],
      [0.1, 0.05, 0.04, 0, 0.115, -0.3, ACIER], [0.1, 0.05, 0.04, 0, 0.115, -0.54, ACIER], [0.02, 0.02, 0.11, 0, -0.105, -0.13, ACIER], [0.02, 0.05, 0.02, 0, -0.08, -0.185, ACIER], [0.065, 0.12, 0.09, 0, -0.14, -0.33, ACIER]]
  };
  function ajouterDetails(base, id) {
    var tmp = new K.Group(), g = K.Ln(tmp, DETAILS[id]), mesh = g && g.children && g.children[0];
    if (!mesh) return null;
    g.remove(mesh); mesh.userData.mcReal = 1; mesh.castShadow = true; base.add(mesh);   // un maillage seul (pas un groupe : le jeu fait tourner le premier groupe du minigun)
    return mesh;
  }

  // =====================================================================================
  //  6. LE BRANCHEMENT : une fois, quand la partie démarre
  // =====================================================================================
  var pret = false, etaitArme = null;
  function image(dt) {
    var arme = oui('ARMES') && REG.A.details; if (arme !== etaitArme) { if (etaitArme !== null) try { PL.equip(); } catch (e0) { } etaitArme = arme; }   // interrupteur touché en cours de jeu
    tic++; clarte = 1 - 0.6 * borne(game.night || 0, 0, 1);
    try { majEclats(dt); majLueurs(dt); majFumee(dt); majMarques(dt); } catch (e) { erreur('fx', e); }
    if (tic % 90 === 1) scruter();
    try { vehiculesImage(dt); } catch (e2) { erreur('veh', e2); }
    try { armesImage(dt); } catch (e3) { erreur('arme', e3); }
  }
  function installer(O) {
    if (pret) return; pret = true;
    game = O.game; K = O.K; I = K.I; W = game.world; fx = game.effects; PL = game.player;
    leger = !!(game.touch || game.low || (typeof document !== 'undefined' && document.documentElement.classList.contains('touch')) || (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(pointer: fine)').matches));
    Q = leger ? REG.MOBILE : 1;
    V1 = new K.V3(); V2 = new K.V3(); V3 = new K.V3(); ECH = new K.V3(); AXE = new K.V3(0.3, 1, 0.2).normalize(); AXEZ = new K.V3(0, 0, 1);
    var Quat = game.camera.quaternion.constructor; Qa = new Quat(); Qb = new Quat(); M1 = new K.Mat4(); M0 = new K.Mat4().makeScale(0, 0, 0); C1 = new K.Couleur();
    classer();
    creerEclats(leger ? 90 : 220); creerLueurs(leger ? 110 : 280); creerFumee(leger ? 90 : 240); creerMarques(leger ? 20 : 48);
    // la vraie lumière des phares du joueur : une seule, posée une fois pour toutes (éteinte = intensité 0)
    if (!leger && REG.V.phareJoueur && K.Spot) { try { phare = new K.Spot(0xfff0c8, 0, 44, 0.52, 0.6, 1.1); phare.castShadow = false; phare.userData.commun = phare.target.userData.commun = true; game.scene.add(phare, phare.target); } catch (e) { phare = null; } }
    scruter(); brancherSon(); brancherArmes();
    // notre tic de chaque image : juste après la caméra du jeu, juste avant le dessin (dans tous les mondes)
    var r0 = fx.render;
    fx.render = function (dt) { if (!PANNE.fx) { try { image(dt); } catch (e) { erreur('fx', e); } } return r0.apply(this, arguments); };
  }

  window.MCRealisme = {
    REG: REG, erreurs: ERR, pannes: PANNE,
    etat: function () { return { pret: pret, leger: leger, vehicules: suivis.length, eclats: E ? E.vivants : -1, lueurs: L ? L.vivants : -1, fumee: F ? F.vivants : -1, marques: D ? D.vivants : -1, rapport: RAP.g, kick: A.kick, ouv: A.ouv, erreurs: ERR, pannes: PANNE }; },
    // rafraîchir l'arme tenue après avoir changé REG.A.details en cours de jeu
    rafraichir: function () { try { if (PL) PL.equip(); } catch (e) { } }
  };

  OC.module({
    id: 'realisme',
    etat: function () { return {}; },   // rien à sauvegarder
    init: function (O) { try { installer(O); } catch (e) { console.error('realisme', e); } }
  });

  /* FAIT : carrosserie (roulis, tangage, suspension, roues qui restent au sol), poussière par matière, gerbes d'eau, fumée et traces
     au freinage, échappement, phares la nuit + une lumière pour le joueur, feux stop, caméra (champ de vision, penche, secousses,
     atterrissage), rapports de vitesses, vent, crissement, traînées d'ailes, tremblement au roulage, souffle de l'hélico ;
     armes : recul, coup de caméra, étincelles et fumée de bouche, douilles, traînées, impacts par matière, marques, viseur,
     rechargement, détails en blocs sur 5 armes.
     PAS TOUCHÉ : bateaux, sous-marin, sulfateuse, kart des mini-jeux, trafic, sons des tirs (déjà refaits dans sons.js). */
})();
