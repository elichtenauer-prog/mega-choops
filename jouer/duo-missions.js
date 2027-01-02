/* MEGA CHOOPS - les missions à plusieurs, jusqu'à 4 joueurs (décembre 2026, 4 joueurs depuis janvier 2027)
   Complète duo.js. L'invité joue la partie de son ami : mêmes missions, mêmes monstres, mêmes portes ouvertes.
   - Avancement : tout ce qui GRANDIT dans I.quest et dans l'objet `s` de chaque module (étape, liste, vrai/faux) est partagé.
   - Monstres : chacun calcule les siens, l'autre en voit une copie (e.duoCopie). Un coup sur une copie part chez celui qui la calcule.
     Les grands ennemis fabriqués par les missions (dragon, géants, Krakoss...) existent chez les deux : ce sont les coups qui voyagent.
   - À terre : si l'ami est là, on n'est pas K.O. tout de suite, il peut nous relever.
   - Passagers : on monte à plusieurs dans le véhicule qu'un ami conduit, une place chacun, et on tire pendant qu'il roule.
     Un véhicule peut dire ses places : v.passagers = [[x, y, z], ...] ([] : personne ne monte), v.selle pour s'asseoir à cheval.
   - En partant, l'invité retrouve sa partie, avec ses gains.
   La règle pour écrire une mission qui marche à deux est dans la mémoire du projet (jeu-mode-duo). */
(function () {
  'use strict';

  var REG = {
    PRES: 110, LOIN: 145,       // on partage les monstres à moins de PRES mètres, on arrête au-delà de LOIN
    RESISTE: [1, 1, 1.6, 2.1, 2.6], RESISTE_BOSS: [1, 1, 1.8, 2.5, 3.2],   // à 2, 3 ou 4, les coups font d'autant moins mal aux monstres
    BONUS_TIREUR: 1.5,          // celui que le boss ne vise pas tape plus fort
    TOUR_BOSS: 10,              // secondes avant que le boss change de cible
    TERRE: 20, RELEVER: 2.2, PORTEE_RELEVER: 2.8,
    IMAGES: 6,                  // positions des monstres tous les 6 calculs (10 par seconde)
    MAX_COPIES: 90, DEGATS_MAX: 6000, PIECES_MAX: 3000
  };
  var ETATS = ['', 'buried', 'rise', 'walk', 'pile', 'reform', 'dead'];
  var GESTES = ['ground', 'leap', 'climb', 'fly', 'perch', 'dash'];
  // les places des passagers, dans chaque véhicule (x, y, z ; l'avant est vers les z négatifs)
  var NV = null, PLACES = { car: [[.42, 1, .2], [-.42, 1.1, 1.1], [.42, 1.1, 1.1]], gunjeep: [[.42, 1, .25], [-.62, 1.26, 1.4], [.62, 1.26, 1.4]], kart: [[0, .95, .95]], plane: [[0, 1.6, 1.5], [-1.6, 1.52, -.2], [1.6, 1.52, -.2]], jet: [[0, 1.75, 1.7]],
    heli: [[0, .95, -1.45], [-1.3, 1.78, 0], [1.3, 1.78, 0]], tank: [[.65, 2.33, .5], [-.65, 2.33, .2], [0, 2.33, 1.1]], dino: [[0, 2.4, 1.05]] };
  var ROLES = {   // ce que fait chacun dans les missions du début ; une mission peut porter les siens : duo: ['...', '...']
    weapon: ['trouve l\'arme', 'ouvre l\'œil : des monstres arrivent'], kill: ['attire les monstres', 'tire de loin'], craft: ['casse des blocs', 'construis un abri'],
    car: ['conduis et dérape', 'monte à côté et accroche-toi'], plane: ['pilote l\'avion', 'monte derrière et surveille'], master: ['conduis', 'monte à côté et tire'],
    crystals: ['attire le Gardien', 'vise-le de loin'], boss: ['attire le boss', 'tire quand il ne te regarde pas'], base: ['parle aux soldats', 'cherche les caisses'], runes: ['réponds aux questions', 'occupe-toi des Gardiens'],
    fulgor: ['attire Fulgor', 'tire quand il ne te regarde pas'], horn: ['attire le Yéti', 'vise-le de loin'], gelidor: ['attire Gélidor', 'tire quand il ne te regarde pas'], crystal: ['passe devant', 'couvre ton ami'],
    tree: ['suis les singes', 'cherche les lanternes'], castle: ['grimpe en premier', 'protège les arrières'], vortax: ['attire Vortax', 'tire quand il ne te regarde pas'], p2rires: ['joue aux cibles', 'joue aux ballons'], p2mornax: ['attire Mornax', 'tire quand il ne te regarde pas']
  };

  function nb(n) { return typeof n === 'number' && isFinite(n); }
  function ent(n) { return nb(n) && Math.floor(n) === n; }
  function r2(n) { return Math.round(n * 100) / 100; }
  function borne(n, a, b) { return n < a ? a : n > b ? b : n; }
  function simple(o) { if (!o || typeof o !== 'object') return false; var p = Object.getPrototypeOf(o); return p === Object.prototype || p === null; }
  var INTERDIT = { __proto__: 1, constructor: 1, prototype: 1 };
  function cleSure(k) { return typeof k === 'string' && k.length < 60 && !Object.prototype.hasOwnProperty.call(INTERDIT, k) && k !== '__proto__'; }
  function motPropre(t) { return String(t).replace(/[<>&"`\\]/g, '').slice(0, 80); }
  // une copie sans piège de ce qui vient de l'ami : nombres, mots simples, vrai/faux, listes et petits objets
  function propre(o, prof) {
    if (o === null || typeof o === 'boolean') return o;
    if (typeof o === 'number') return isFinite(o) ? o : 0;
    if (typeof o === 'string') return motPropre(o);
    if ((prof || 0) > 12) return null;
    if (Array.isArray(o)) return o.map(function (x) { return propre(x, (prof || 0) + 1); });
    if (typeof o !== 'object') return null;
    var r = {}; Object.keys(o).forEach(function (k) { if (cleSure(k)) r[motPropre(k)] = propre(o[k], (prof || 0) + 1); }); return r;
  }

  /* =====================================================================
     CE QUI GRANDIT : comparer deux photos d'un avancement et n'en garder que les progrès
     ===================================================================== */
  // jamais partagé : minuteries (…T), points de vie (…Hp), records, pièces ramassées, positions, aides déjà vues
  var SAUTE = /(T|Hp)$|^(air|course|best|record|steals|plays|kills|nom|reste|retour|bord|place|bla|pris|sacs|or|vu|vus|vues|seen|tuto|tas|pc|bourse|etoiles|cadeau|carte|flair|clueTarget|dogWear|dogGear|grenade|eq|giants|knights|mistakes|bonusHearts)$/;
  function photo(o, prof) {
    if (o === null || o === undefined) return null;
    var t = typeof o; if (t === 'boolean') return o; if (t === 'number') return ent(o) && Math.abs(o) < 1e6 ? o : undefined; if (t === 'string') return o.length <= 40 ? o : undefined;
    if ((prof || 0) > 6) return undefined;
    if (o instanceof Set) return photo(Array.from(o), prof);
    if (Array.isArray(o)) { if (o.length > 400) return undefined; var l = []; for (var i = 0; i < o.length; i++) { var v = photo(o[i], (prof || 0) + 1); if (v === undefined || (v && typeof v === 'object' && Array.isArray(v))) return undefined; l.push(v); } return l; }
    if (!simple(o)) return undefined;
    var r = {}; for (var k in o) { if (SAUTE.test(k) || !cleSure(k)) continue; var w = photo(o[k], (prof || 0) + 1); if (w !== undefined) r[k] = w; } return r;
  }
  function comparer(a, b, chemin, ops) {   // a : avant, b : après
    for (var k in b) {
      var x = a ? a[k] : undefined, y = b[k], c = chemin.concat(k);
      if (y === null || y === undefined || y === false) continue;
      if (typeof y === 'boolean') { if (!x) ops.push([c, 'v']); }
      else if (typeof y === 'number') { if (x === null || x === undefined ? y > 0 : nb(x) && y > x) ops.push([c, 'n', y]); }
      else if (typeof y === 'string') { if (x !== y) ops.push([c, x ? 'm' : 's', y]); }
      else if (Array.isArray(y)) {
        var av = Array.isArray(x) ? x : [];
        if (y.length > av.length) { var plus = y.filter(function (e) { return typeof e === 'object' || av.indexOf(e) < 0; }); if (av.length === 0 && y.every(function (e) { return e === 0 || e === false || e === null; })) continue; ops.push([c, av.length === 0 ? 'l' : 'a', plus, y.length]); }
        else if (y.length === av.length) for (var i = 0; i < y.length; i++) if (y[i] !== av[i]) { if (y[i] === true) ops.push([c.concat(i), 'v']); else if (nb(y[i]) && nb(av[i]) && y[i] > av[i]) ops.push([c.concat(i), 'n', y[i]]); }
      } else comparer(simple(x) ? x : {}, y, c, ops);
    }
    return ops;
  }
  var MOTS = /^(defense\.(step|generalStep))$/, ORDRE = ['none', 'crates', 'report', 'done'];
  function appliquer(racine, op) {   // vrai si quelque chose a changé
    var c = op[0], o = racine;
    for (var i = 1; i < c.length - 1; i++) { var k = c[i]; if (!(k in o) || o[k] === null || o[k] === undefined) { if (Array.isArray(o)) return false; o[k] = {}; } o = o[k]; if (!o || typeof o !== 'object' || o instanceof Set) return false; }
    var f = c[c.length - 1], x = o[f];
    if (op[1] === 'v') { if (x) { return false; } if (x !== undefined && x !== null && typeof x !== 'boolean' && x !== 0) return false; o[f] = x === 0 ? 1 : true; return true; }
    if (op[1] === 'n') { if (!nb(op[2])) return false; if (typeof x === 'boolean' || (x && typeof x === 'object')) return false; if (nb(x) && x >= op[2]) return false; o[f] = op[2]; return true; }
    if (op[1] === 's' || op[1] === 'm') {
      if (typeof op[2] !== 'string') return false;
      if (x === op[2]) return false;
      if (x && op[1] === 's' || op[1] === 'm') { if (!MOTS.test(c.join('.'))) return false; if (ORDRE.indexOf(op[2]) >= 0 && ORDRE.indexOf(op[2]) <= ORDRE.indexOf(x)) return false; }
      o[f] = op[2]; return true;
    }
    if (op[1] === 'a' || op[1] === 'l') {
      if (!Array.isArray(op[2]) || op[2].length > 400) return false;
      if (x instanceof Set) { var n0 = x.size; op[2].forEach(function (e) { if (typeof e !== 'object') x.add(e); }); return x.size > n0; }
      if (x === null || x === undefined) { o[f] = op[2].slice(); return true; }
      if (!Array.isArray(x)) return false;
      if (op[1] === 'l' && x.length === op[2].length && x.every(function (e) { return e === 0 || e === false; })) { op[2].forEach(function (e, j) { x[j] = e; }); return true; }
      var ch = false; op[2].forEach(function (e) { if (typeof e !== 'object' && x.indexOf(e) < 0) { x.push(e); ch = true; } }); return ch;
    }
    return false;
  }
  function opValide(op) { return Array.isArray(op) && Array.isArray(op[0]) && op[0].length >= 2 && op[0].length <= 9 && op[0].every(function (k) { return ent(k) && k >= 0 && k < 400 || cleSure(k) && !SAUTE.test(k); }) && /^[vnsmal]$/.test(op[1]); }

  /* =====================================================================
     RENTRER CHEZ SOI : ma partie d'avant + ce que j'ai gagné pendant la visite
     mienne : ma sauvegarde en arrivant ; debut et fin : la partie de l'ami, vue par moi, au début et à la fin de la visite
     ===================================================================== */
  function copie(o) { return JSON.parse(JSON.stringify(o)); }
  function histoires(d) { var w = {}; for (var id in d && d.w || {}) w[id] = { m: d.w[id].m || {} }; return { w: w }; }
  function rentrer(mienne, debut, fin) {
    var r = copie(mienne), f = copie(fin), pos = r.player && r.player.pos, monde = r.player && r.player.world;
    r.date = Date.now();
    r.player = f.player; r.player.pos = pos === undefined ? null : pos; r.player.world = monde || 'iles';   // mes armes, mon armure et mes blocs ont voyagé avec moi
    ['kills', 'time', 'mathGood', 'series', 'milestones'].forEach(function (k) { if (f.gs[k] !== undefined) r.gs[k] = f.gs[k]; });
    var med = {}; (debut.gs.medals || []).forEach(function (m) { med[m] = 1; });
    r.gs.medals = (r.gs.medals || []).concat((f.gs.medals || []).filter(function (m) { return !med[m] && (r.gs.medals || []).indexOf(m) < 0; }));
    r.mods = r.mods || {}; if (f.mods && f.mods.boutique) r.mods.boutique = f.mods.boutique;
    // mission : si mon ami n'était pas plus loin que moi, ce qu'on a fait ensemble compte aussi chez moi (sinon je sauterais des missions)
    var meme = (debut.missions.i || 0) <= (mienne.missions.i || 0), avance = 0;
    if (meme) {
      avance = Math.max(0, (f.missions.i || 0) - (mienne.missions.i || 0));
      var garde = function (s) { return { gs: { crystals: s.gs.crystals, portalOpen: s.gs.portalOpen, bossDefeated: s.gs.bossDefeated, keys: s.gs.keys, gatesOpen: s.gs.gatesOpen, bossesDone: s.gs.bossesDone, quest: s.gs.quest }, missions: s.missions, pk: { crystals: s.pickups && s.pickups.crystals }, pet: s.pet }; };
      var a = photo(garde(debut)), b = photo(garde(f)), cible = { gs: r.gs, missions: r.missions, pk: r.pickups || (r.pickups = {}), pet: { v: r.pet } };
      comparer(a, b, ['x'], []).forEach(function (op) { if (op[0][1] === 'pet') r.pet = true; else appliquer(cible, op); });
      for (var m in f.mods) {
        if (m === 'boutique' || m === 'furniture' || m === 'vehicles' || !debut.mods[m]) continue;
        if (!r.mods[m]) { if (m === 'mondes') r.mods[m] = { v: 1, w: {}, a: null }; else { r.mods[m] = f.mods[m]; continue; } }
        var q0 = debut.mods[m], q1 = f.mods[m]; if (m === 'mondes') { q0 = histoires(q0); q1 = histoires(q1); }   // des autres mondes je garde l'histoire, jamais les blocs de mon ami
        comparer(photo(q0) || {}, photo(q1) || {}, ['x'], []).forEach(function (op) { appliquer(r.mods[m], op); });
      }
      r.missions.i = Math.max(r.missions.i || 0, f.missions.i || 0);
    }
    return { partie: r, meme: meme, avance: avance };
  }
  // la partie que joue l'invité : le monde et les missions de l'hôte, avec MES affaires
  function partieDeVisite(hote, mienne, perso) {
    var d = copie(hote), neuf = { items: ['pickaxe', 'pistol'], slot: 1, ammo: {}, armor: 0, armorTier: 0, wings: false, build: {}, found: ['pistol'] };
    var w = !!(hote.player && hote.player.wings), p = mienne ? copie(mienne.player) : neuf;
    // il me faut de quoi suivre : les ailes et une arme, si mon ami en a déjà (prêtées pour la visite)
    var prets = { ailes: w && !p.wings }; if (w) p.wings = true;
    d.player = p; d.player.world = 'iles'; d.player.pos = null; d.character = mienne ? mienne.character || 0 : perso;
    d.pickups = d.pickups || {}; d.pickups.drops = [];
    var g = mienne ? mienne.gs : { kills: 0, time: 0, mathGood: 0, series: {}, milestones: [], medals: [] };
    ['kills', 'time', 'mathGood', 'series', 'milestones'].forEach(function (k) { d.gs[k] = copie(g[k] === undefined ? (k === 'series' ? {} : k === 'milestones' ? [] : 0) : g[k]); });
    d.gs.medals = (g.medals || []).concat((hote.gs.medals || []).filter(function (m) { return (g.medals || []).indexOf(m) < 0; }));   // les médailles de l'ami ne me rapportent rien
    d.mods = d.mods || {};
    if (mienne && mienne.mods && mienne.mods.boutique) d.mods.boutique = copie(mienne.mods.boutique); else delete d.mods.boutique;
    d.mods.vehicles = hote.mods && hote.mods.vehicles;
    return { partie: d, prets: prets };
  }

  /* ===================================================================== */
  window.MCDuoMissions = function (g, K, X) {
    // X : { D (état du duo), envoyer(message), ami(), nomAmi(), dire(), annonce(), son(), defi() }
    var I = K.I, P = g.player, W = g.world, E = g.enemies, V3 = K.V3, D = X.D;
    var tic = 0, reseau = 0;           // reseau > 0 : on applique quelque chose qui vient de l'ami
    var ens = false, debutT = 0;       // ens : on est ensemble (même monde, assez près)
    var tmp = new V3(), tmp2 = new V3();
    var Proto = null;                  // la classe des monstres du jeu
    var tousMondes = false;

    function actif() { return D.etat === 'jeu' && X.amis().length > 0; }
    function dernierPoint(a) { return a && a.points.length ? a.points[a.points.length - 1] : null; }
    function distDe(a, x, y, z) { var p = dernierPoint(a); return p && a.monde === I.world ? Math.hypot(p.x - x, p.y - y, p.z - z) : 1e9; }
    function ici() { return P.vehicle ? P.vehicle.pos : P.pos; }
    function calculerEns(a) {   // ce joueur est-il assez près pour partager les monstres ?
      if (!actif() || !dernierPoint(a) || a.monde !== I.world || I.mode === 'menu') return false;
      return distDe(a, ici().x, ici().y, ici().z) < (a.ens ? REG.LOIN : REG.PRES);
    }
    function proches() { return X.amis().filter(function (a) { return a.ens; }); }
    function avantMoi(a) { return X.rang(a.id) < X.rang(D.moi); }   // c'est lui qui peuple et qui décide, pas moi
    function surPlace(id) { var l = X.amis(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
    function nom(id) { var a = surPlace(id); return a && a.nom || 'Ton ami'; }

    /* ---------------------------------------------------------------- un ami, tel que les monstres le voient */
    function cibleDe(a) {
      return a.cible || (a.cible = {
        duoAmi: true, duoId: a.id, pos: new V3(), vel: new V3(), vehicle: null, hp: 100, onGround: true, yaw: 0, pitch: 0, items: [], dead: false, coups: 0, de: null,
        hurt: function (d, de) { if (!nb(d) || d <= 0) return; this.coups += d; if (de && nb(de.x)) this.de = [r2(de.x), r2(de.y), r2(de.z)]; },
        heal: function () { }, get center() { return tmp2.set(this.pos.x, this.pos.y + .9, this.pos.z); }
      });
    }
    function visable(a) { return a.ens && a.visible && !a.pause && !(a.bits & 8) && performance.now() - a.vu < 4000; }
    function visables() { return X.amis().filter(visable); }
    function plusProche(l, pos) { var r = null, m = 1e18; l.forEach(function (a) { var d = cibleDe(a).pos.distanceToSquared(pos); if (d < m) { m = d; r = a; } }); return r; }

    /* =====================================================================
       LES MONSTRES
       ===================================================================== */
    var numero = 0, miens = new Map(), copies = new Map(), morts = {}, jumeaux = new Map(), compte = {}, vusEnnemis = new WeakSet();
    var coups = {}, coupsJ = {}, creation = 0, bosses = {};
    function estBase(e) { return Proto && Object.getPrototypeOf(e) === Proto; }
    function population(e) { return !e.tag && E.spawnAreas.some(function (z) { return z.id === e.home; }); }

    var naitre0 = E.spawn;
    E.spawn = function (type, x, y, z, home) {
      if (!creation && ens && !reseau) {   // l'ami a déjà fait venir le même au même endroit : c'est le sien qu'on affronte
        var deja = pareil(copies, type, home, x, y, z); if (deja) { deja.duoPris = true; return deja; }
      }
      var e = naitre0.apply(this, arguments);
      if (!Proto) Proto = Object.getPrototypeOf(e);
      if (!creation && home === 'night' && proches().some(avantMoi)) g.later(0, function () { if (!e.dead) e.die(true); });   // la nuit, un seul du groupe fait venir les chevaliers
      return e;
    };
    function pareil(l, type, home, x, y, z) {
      var r = null, m = 14; l.forEach(function (e) { if (e.dead || e.duoPris || e.type !== type || (e.duoHome || e.home) !== home) return; var o = e.duoNe || e.pos, d = Math.hypot(o.x - x, o.y - y, o.z - z); if (d < m) { m = d; r = e; } }); return r;
    }
    var ile0 = E.spawnOnIsland;
    E.spawnOnIsland = function (zone) {   // à plusieurs, un seul peuple les îles : l'hôte s'il est là
      if (proches().some(function (a) { return avantMoi(a) && distDe(a, zone.x, zone.y || 0, zone.z) < REG.LOIN + (zone.r || 0); })) return null;
      return ile0.apply(this, arguments);
    };
    var bossN0 = E.spawnBoss;
    E.spawnBoss = function (type) {
      type = type || 'boss'; if (ens) { var b = null; copies.forEach(function (e) { if (e.type === type && !e.dead) b = e; }); if (b) { this.boss = b; return; } }
      return bossN0.apply(this, arguments);
    };

    // qui ce monstre vise : le plus proche de nous tous ; un boss change de cible toutes les 10 secondes
    function viser(e) {
      var l = visables(); if (!l.length) return P;
      if (aTerre) return cibleDe(plusProche(l, e.pos));
      if (e.isBoss || e.def && e.def.miniboss) {
        var vise = e.duoTour && l.filter(function (a) { return a.id === e.duoTour; })[0];
        if (e.duoTour === undefined || I.time > e.duoTourT || e.duoTour !== D.moi && !vise) {
          var choix = [D.moi].concat(l.map(function (a) { return a.id; })).filter(function (id) { return id !== e.duoTour; });
          e.duoTour = choix[Math.floor(Math.random() * choix.length)]; e.duoTourT = I.time + REG.TOUR_BOSS; annoncerCible(e.duoTour); X.envoyer(['mc', e.duoId || 0, e.duoTour]); vise = surPlace(e.duoTour);
        }
        return e.duoTour !== D.moi && vise ? cibleDe(vise) : P;
      }
      // le plus proche, avec un peu d'entêtement pour ne pas hésiter entre deux joueurs
      var m = null, md = e.pos.distanceToSquared(ici()) * (e.duoVise ? 1.3 : 1);
      l.forEach(function (a) { var d = e.pos.distanceToSquared(cibleDe(a).pos); d *= e.duoVise === a.id ? 1 : e.duoVise ? 1.3 : 1.33; if (d < md) { md = d; m = a; } });
      e.duoVise = m ? m.id : null; if (!m) return P;
      if (E.engaged && !E.engaged.has(e) && md < 900) E.engaged.add(e); return cibleDe(m);
    }
    var annonceT = -99;
    function annoncerCible(id) {
      if (I.time - annonceT < 4) return; annonceT = I.time;
      if (id !== D.moi) X.dire('🎯 ' + nom(id) + ' attire le boss : TIRE, tes coups font plus mal !', '#5bd75b', true); else X.dire('😈 C\'est TOI qu\'il vise : cours, ' + (X.amis().length > 1 ? 'tes amis vont' : 'ton ami va') + ' tirer !', '#ff9a5a', true);
    }
    function dur(gros) { return (gros ? REG.RESISTE_BOSS : REG.RESISTE)[Math.min(4, proches().length + 1)]; }
    function resistance(e, de) {   // de : la lettre de celui qui a donné le coup
      if (!ens) return 1;
      var gros = e.isBoss || e.def && e.def.miniboss, k = 1 / dur(gros);
      if (gros && e.duoTour !== undefined && e.duoTour !== de) k *= REG.BONUS_TIREUR;
      return k;
    }
    // on glisse nos deux fils (qui viser, combien de dégâts) sur chaque ennemi ; à refaire si un autre fichier les a retirés
    function equiper(e) {
      if (!e || e.dead || e.duoCopie || typeof e.damage !== 'function') return;
      var base = estBase(e), jum = !base && jumeau(e);
      if (!base && !jum) return;
      if (!e.damage.duo) {
        var d0 = e.damage, f = function (n, dir, o) {
          if (D.etat !== 'jeu' || enCoup || !nb(n)) return d0.apply(this, arguments);
          var parAmi = !!(o && o.duoAmi), n2 = n;
          if (base) n2 = n * resistance(this, parAmi && o.duoDe || D.moi);
          else if (!parAmi) { n2 = n / (ens ? dur(true) : 1); if (X.amis().some(function (a) { return a.monde === I.world; })) { var c = coupsJ[this.duoCle] || (coupsJ[this.duoCle] = [0, 0]); c[0] += n2; if (o && o.head) c[1] = 1; } }
          enCoup++; try { return d0.call(this, n2, dir, o || {}); } finally { enCoup--; }
        };
        f.duo = true; e.damage = f;
      }
      if (base && !e.update.duo) {
        var u0 = e.update, u = function (dt, j) { if (!ens || j !== P) return u0.apply(this, arguments); return u0.call(this, dt, viser(this)); };
        u.duo = true; e.update = u;
      }
    }
    var enCoup = 0;
    function jumeau(e) {   // un ennemi fabriqué par une mission, qui existe chez les deux
      if (e.duoCle) return true;
      if (!e.pos || !e.def || !e.model) return false;
      var cn = e.constructor && e.constructor !== Object ? e.constructor.name : '', t = e.type || cn; if (!t) return false;
      if (!cn && !e.type) return false;
      e.duoCle = (cn && !e.type ? cn : t) + '@' + (ent(e.idx) ? 'n' + e.idx : Math.round(e.pos.x) + ',' + Math.round(e.pos.z)); e.duoType = t;
      var k = e.duoCle, n = 1; while (jumeaux.has(k) && jumeaux.get(k) !== e && !jumeaux.get(k).dead) k = e.duoCle + '/' + (++n);
      e.duoCle = k; jumeaux.set(k, e); return true;
    }

    /* ----- une copie : le monstre de l'ami, montré ici ----- */
    function creerCopie(m) {   // ['mn', id, type, x, y, z, home, tag, vie, arme]
      var id = m[1]; if (typeof id !== 'string' || copies.has(id) || copies.size >= REG.MAX_COPIES || typeof m[2] !== 'string' || !nb(m[3]) || !nb(m[4]) || !nb(m[5])) return;
      if (!X.monstres || !Object.prototype.hasOwnProperty.call(X.monstres, m[2])) return;
      var home = typeof m[6] === 'string' ? motPropre(m[6]) : 'duo', autre = null;
      if (home !== 'night' && !E.spawnAreas.some(function (z) { return z.id === home; })) autre = pareil(miens, m[2], home, m[3], m[4], m[5]);
      if (autre) { if (!avantMoi(X.ami())) { X.envoyer(['mx', id, 0], X.ami().id); return; } autre.duoCede = true; autre.die(true); if (E.boss === autre) E.boss = null; }
      creation++; var e; try { e = E.spawn(m[2], m[3], m[4], m[5], home); } finally { creation--; }
      if (!e) return;
      e.duoCopie = true; e.duoId = id; e.duoHome = home; e.duoNe = new V3(m[3], m[4], m[5]); e.world = I.world; if (typeof m[7] === 'string' && m[7]) e.tag = motPropre(m[7]);
      e.duoP = { x: m[3], y: m[4], z: m[5], yaw: 0, f: 0, vu: I.time, vit: 0 };
      e.goal = function () { return P; }; e.untargetable = false; if (e.kind === 'squelette') { e.state = 'walk'; e.buryOff = 0; }
      if (nb(m[8])) e.hp = borne(m[8], 0, 1) * e.def.hp;
      if (typeof m[9] === 'string' && g.assaut && g.assaut.armer) try { g.assaut.armer(e, motPropre(m[9])); } catch (x) { }
      vetir(e, typeof m[10] === 'string' ? m[10] : '');
      e.update = suivre; e.damage = frapperCopie; copies.set(id, e);
      if (e.isBoss && (!E.boss || E.boss.dead)) { E.boss = e; K.emit('hud:boss', { hp: e.hp, max: e.def.hp, name: e.B ? e.B.name : '' }); }
    }
    function suivre(dt) {
      var q = this.duoP, s = g, f = q.f, d = this.def, u = this.model.userData;
      this.t += dt; this.flash -= dt; this.slow = f & 8 ? 1 : 0; this.shield = f & 16 ? 1 : 0; this.phase = f >> 8 & 7 || 1;
      var k = Math.min(1, dt * 11), ax = this.pos.x, az = this.pos.z, ay = this.pos.y;
      if (Math.abs(q.x - ax) + Math.abs(q.z - az) + Math.abs(q.y - ay) > 9) this.pos.set(q.x, q.y, q.z); else { this.pos.x += (q.x - ax) * k; this.pos.y += (q.y - ay) * k; this.pos.z += (q.z - az) * k; }
      this.yaw += Math.atan2(Math.sin(q.yaw - this.yaw), Math.cos(q.yaw - this.yaw)) * k;
      var v = dt > 0 ? Math.hypot(this.pos.x - ax, this.pos.z - az) / dt : 0; q.vit += (Math.min(v, 14) - q.vit) * Math.min(1, dt * 8);
      this.vel.set(0, (this.pos.y - ay) / Math.max(dt, .001), 0); this.onGround = Math.abs(this.vel.y) < 2.5; this.chasing = !!(f & 1);
      var et = ETATS[f >> 11 & 7]; if (this.kind === 'squelette') { if (et === 'pile' && this.state !== 'pile' && this.anim) this.anim.play('collapse', .5, { keep: true }); if (et === 'reform' && this.state !== 'reform' && this.anim) this.anim.play('rise', 1); this.state = et || 'walk'; this.untargetable = et === 'buried' || et === 'rise' || et === 'reform'; if (et === 'buried') { this.model.visible = false; return; } }
      else this.untargetable = !!(f & 32);
      var arme = !!(f & 2);
      if (arme && !q.arme) { this.windup = d.windup || .4; if (this.anim) this.anim.play('windup', this.windup); if (this.kind === 'colosse') this.warn = E.warnRing(tmp.set(this.pos.x - Math.sin(this.yaw) * 2, this.pos.y, this.pos.z - Math.cos(this.yaw) * 2), d.reach, 16742938, this.windup); }
      if (!arme && q.arme) { this.windup = -1; this.attackAnim = .3; if (this.anim) this.anim.play('strike', .45); E.dropRing(this.warn); this.warn = null; if (this.kind === 'colosse') { s.effects.addShake(.4); s.audio.play('slam'); } }
      q.arme = arme; if (this.windup > 0) this.windup = Math.max(.01, this.windup - dt);
      var meche = !!(f & 4);
      if (this.kind === 'boumeur') {
        if (meche && !(this.fuse >= 0)) { this.fuse = d.fuse; s.audio.play('fuse'); this.warn = E.warnRing(this.pos, d.blast, 16726832, d.fuse); }
        if (!meche && this.fuse >= 0) { this.fuse = -1; E.dropRing(this.warn); this.warn = null; }
        if (this.fuse >= 0) { this.fuse = Math.max(0, this.fuse - dt); if (this.warn) this.warn.position.set(this.pos.x, this.pos.y + .05, this.pos.z); }
        if (u.parts && u.parts.body) u.parts.body.scale.setScalar(this.fuse >= 0 ? 1 + (1 - this.fuse / d.fuse) * .35 : 1);
      }
      var blanc = !d.noFlash && (this.flash > 0 || this.fuse > 0 && Math.floor(this.fuse * 10) % 2 === 0), ms = u.mats || [];
      if (blanc !== q.blanc || this.slow !== q.lent) { q.blanc = blanc; q.lent = this.slow; for (var i = 0; i < ms.length; i++) { if (blanc) { ms[i].emissive.setRGB(1, 1, 1); ms[i].emissiveIntensity = .7; } else if (this.slow) { ms[i].emissive.setRGB(.3, .7, 1); ms[i].emissiveIntensity = .4; } else if (this.origEmissive[i]) { ms[i].emissive.copy(this.origEmissive[i][0]); ms[i].emissiveIntensity = this.origEmissive[i][1]; } } }
      if (this.isBoss) {
        var ge = GESTES[f >> 14 & 7] || 'ground'; if (this.mv && this.mv.kind !== ge) this.mv = { kind: ge };
        if (u.parts && u.parts.bubble) u.parts.bubble.visible = this.shield > 0;
        if (this.anim) this.anim.update(dt, { speed: ge === 'ground' || ge === 'dash' ? q.vit : 0, grounded: ge !== 'leap', vy: this.vel.y, mode: ge === 'leap' ? 'air' : ge === 'dash' ? 'ground' : ge });
        this.animate(dt, 0);
      } else this.animate(dt, q.vit);
    }
    function frapperCopie(n, dir, o) {
      if (this.dead || this.untargetable || !nb(n)) return; o = o || {};
      if (this.shield > 0) { K.emit('hud:dmg', { enemy: this, amount: 0, pos: this.center.clone().setY(this.pos.y + this.def.h * 1.25 + .3), shield: true }); return; }
      var c = coups[this.duoId] || (coups[this.duoId] = [0, 0, 0, 0, 0]);
      c[0] += n; if (dir && nb(dir.x)) { c[1] = r2(dir.x); c[2] = r2(dir.z); } c[3] = Math.max(c[3], nb(o.knock) ? o.knock : 3); c[4] |= (o.head ? 1 : 0) | (o.slow ? 2 : 0) | (o.explosive ? 4 : 0); if (nb(o.slow)) c[5] = o.slow;
      var gros = this.isBoss || this.def.miniboss, vrai = n * resistance(this, D.moi);
      this.flash = .12; this.flinch = .22; this.hp = Math.max(1, this.hp - vrai);
      if (this.anim) this.anim.hit(1, this.isBoss ? .5 : 1);
      if (o.head) { this.headSnap = .3; g.audio.play('hit', { pitch: 1.6, vol: .7 }); }
      K.emit('hud:dmg', { enemy: this, amount: vrai, pos: this.center.clone().setY(this.pos.y + this.def.h * (this.isBoss ? 1.25 : 1) + .3), color: o.head ? '#ff7cf0' : o.slow ? '#8fe3ff' : o.explosive ? '#ff8a3d' : null });
      if (!o.ally) K.emit('hud:hitmarker', { kill: false });
      if (this.isBoss) K.emit('hud:boss', { hp: this.hp, max: this.def.hp, name: this.B ? this.B.name : '' }); else if (this.def.miniboss) K.emit('hud:boss', { hp: this.hp, max: this.def.hp, name: this.def.name.toUpperCase() }); else this.showBar();
    }
    function finirCopie(id, cause) {
      var e = copies.get(id); if (!e) return; copies.delete(id); morts[id] = I.time;
      if (e.dead) return;
      e.untargetable = false;
      if (cause === 2) {   // il a explosé : je suis touché si je suis trop près
        var c = e.center.clone(), d = c.distanceTo(tmp.set(P.pos.x, P.pos.y + .9, P.pos.z)), b = e.def.blast || 3;
        try { g.effects.burst(c, [16747034, 16773690, 3355443, 16777215], 50, 10, .9, .3); g.effects.ring(c, 16757575, b, .4); g.effects.addShake(.6); g.audio.play(e.def.big ? 'bigExplode' : 'explode'); } catch (x) { }
        if (d < b + .5) P.hurt(e.def.dmg * (1 - d / (b + 1)), c);
        e.die(true); I.kills++; K.emit('hud:kills');
      } else { reseau++; try { e.hp = 0; e.die(cause !== 1); } finally { reseau--; } }
      if (E.boss === e) E.boss = null;
      if (cause !== 1 && (e.isBoss || e.def.miniboss)) K.emit('hud:boss', { hide: true });
    }
    function etatMonstre(e) {
      var f = (e.chasing ? 1 : 0) | (e.windup >= 0 ? 2 : 0) | (e.fuse >= 0 ? 4 : 0) | (e.slow > 0 ? 8 : 0) | (e.shield > 0 ? 16 : 0) | (e.untargetable ? 32 : 0);
      f |= ((e.phase || 1) & 7) << 8; f |= (Math.max(0, ETATS.indexOf(e.state || '')) & 7) << 11; if (e.isBoss && e.mv) f |= (Math.max(0, GESTES.indexOf(e.mv.kind)) & 7) << 14; return f;
    }
    // casque ou plaque de porte-bouclier (assaut.js) : le même chez tous
    function tenueDe(e) { return e.mcT && typeof e.mcT.nom === 'string' ? e.mcT.nom : ''; }
    function vetir(e, n) { var a = tenueDe(e); if (a === n || !g.assaut || !g.assaut.tenue) return; if (e.mcT) { e.model.remove(e.mcT.g); e.mcT = null; } if (n === 'casque' || n === 'bouclier') try { g.assaut.tenue(e, n); } catch (x) { } }
    function annoncerMonstre(e, pour) { e.duoTenue = tenueDe(e); X.envoyer(['mn', e.duoId, e.type, r2(e.pos.x), r2(e.pos.y), r2(e.pos.z), e.home || '', e.tag == null ? '' : String(e.tag), Math.round(borne(e.hp / e.def.hp, 0, 1) * 1000) / 1000, e.arme && typeof e.arme.id === 'string' ? e.arme.id : '', e.duoTenue], pour); }
    function causeMort(e) { return e.duoCede ? -1 : e.kind === 'boumeur' && e.fuse <= 0 && e.fuse > -1 && e.hp > 0 ? 2 : e.hp <= 0 ? 1 : 0; }

    function monstres() {
      var l = E.list, i, e;
      for (i = 0; i < l.length; i++) equiper(l[i]);
      miens.forEach(function (m, id) { if (m.dead || E.list.indexOf(m) < 0) { miens.delete(id); var c = causeMort(m); if (c >= 0) X.envoyer(['mx', id, c]); } });
      copies.forEach(function (m, id) { if (m.dead) { copies.delete(id); morts[id] = I.time; } else if (I.time - m.duoP.vu > 5) { var a = surPlace(id.charAt(0)); if (!a || !a.pause) finirCopie(id, 0); } });
      if (!ens) return; var pr = proches();
      for (i = 0; i < l.length; i++) {
        e = l[i]; if (e.dead || e.duoCopie || !estBase(e) || e.world !== I.world) continue;
        if (!e.duoId) e.duoId = D.moi + (++numero);
        if (!e.duoNe) e.duoNe = e.pos.clone();
        var d = 1e9; pr.forEach(function (a) { var q = cibleDe(a).pos; d = Math.min(d, Math.hypot(e.pos.x - q.x, e.pos.z - q.z)); });
        if (!miens.has(e.duoId)) { if (e.isBoss || d < 100) { miens.set(e.duoId, e); annoncerMonstre(e); } } else if (e.duoTenue !== tenueDe(e)) { e.duoTenue = tenueDe(e); X.envoyer(['mt', e.duoId, e.duoTenue]); }
        else if (!e.isBoss && d > 130) { miens.delete(e.duoId); X.envoyer(['mx', e.duoId, 0]); }
      }
      if (tic % REG.IMAGES === 0 && miens.size) {
        var m = ['ms']; miens.forEach(function (e, id) { m.push(id, r2(e.pos.x), r2(e.pos.y), r2(e.pos.z), r2(Math.atan2(Math.sin(e.yaw), Math.cos(e.yaw))), Math.round(borne(e.hp / e.def.hp, 0, 1) * 1000) / 1000, etatMonstre(e)); });
        X.envoyer(m);
      }
    }
    function envoyerCoups() {
      for (var id in coups) { var c = coups[id]; X.envoyer(['md', id, r2(c[0]), c[1], c[2], c[3], c[4], c[5] || 0], id.charAt(0)); } coups = {};
      for (var k in coupsJ) X.envoyer(['jd', k, r2(coupsJ[k][0]), coupsJ[k][1]]); coupsJ = {};
      X.amis().forEach(function (a) { var c = a.cible; if (c && c.coups > 0) { X.envoyer(['mh', r2(c.coups), c.de], a.id); c.coups = 0; c.de = null; } });
      jumeaux.forEach(function (e, k) { if (e.dead) { jumeaux.delete(k); if (!e.duoFini && X.amis().some(function (a) { return a.monde === I.world; }) && e.hp <= 0) X.envoyer(['jm', k]); } });
    }
    // les tirs ennemis et les cercles de danger sont montrés aux deux
    var tirer0 = g.projectiles.spawn;
    g.projectiles.spawn = function (t) {
      var r = tirer0.apply(this, arguments);
      if (ens && !reseau && t && t.owner === 'enemy' && t.pos && t.vel && nb(t.dmg)) X.envoyer(['tp', [r2(t.pos.x), r2(t.pos.y), r2(t.pos.z), r2(t.vel.x), r2(t.vel.y), r2(t.vel.z)], t.dmg, t.size || .25, nb(t.color) ? t.color : 0xff5a3a, t.grav || 0, t.life || 3, t.homing || 0, t.mcZ ? propre(photoTir(t.mcZ)) : null]);
      return r;
    };
    function photoTir(o) { var r = {}; for (var k in o) { var v = o[k]; if (nb(v) || typeof v === 'boolean' || typeof v === 'string' && v.length < 40) r[k] = v; } return r; }
    var cercle0 = E.warnRing, couloir0 = E.warnLane;
    function partagerDanger() { return ens && !reseau && !creation && E.boss && !E.boss.duoCopie && !E.boss.dead; }
    E.warnRing = function (p, r, c, dur) { if (partagerDanger() && nb(c)) X.envoyer(['mr', r2(p.x), r2(p.y), r2(p.z), r2(r), c, nb(dur) ? r2(dur) : 1.2]); return cercle0.apply(this, arguments); };
    E.warnLane = function (p, dir, long, large, c, dur) { if (partagerDanger() && nb(c)) X.envoyer(['ml', r2(p.x), r2(p.y), r2(p.z), r2(dir.x), r2(dir.z), r2(long), r2(large), c, nb(dur) ? r2(dur) : 1.2]); return couloir0.apply(this, arguments); };

    function changerEnsemble(a, v) {   // ce joueur arrive près de moi, ou s'éloigne
      a.ens = v; ens = proches().length > 0;
      if (v) {
        E.list.forEach(equiper);
        // les habitants des îles : on garde ceux du plus petit rang
        if (avantMoi(a)) E.list.slice().forEach(function (e) { if (!e.dead && !e.duoCopie && estBase(e) && (population(e) || e.home === 'night') && distDe(a, e.pos.x, e.pos.y, e.pos.z) < REG.LOIN) e.die(true); });
        if (!debutT) debutT = I.time;
        X.envoyer(['mq0'], a.id);
      } else {
        copies.forEach(function (e, id) { if (id.charAt(0) === a.id) finirCopie(id, 0); });
        if (!ens) { miens.clear(); copies.forEach(function (e, id) { finirCopie(id, 0); }); copies.clear(); coups = {}; descendre(true); if (aTerre) finirTerre(false); }
      }
    }

    /* =====================================================================
       L'AVANCEMENT
       ===================================================================== */
    var enregistres = {}, vu = null, forces = {}, enAttente = [];
    function racines() {   // tous les endroits où le jeu note l'avancement
      var r = { quest: I.quest || (I.quest = {}), jeu: { crystals: I.crystals, portalOpen: !!I.portalOpen, bossDefeated: !!I.bossDefeated, gatesOpen: I.gatesOpen, keys: I.keys, bossesDone: I.bossesDone || (I.bossesDone = new Set()) } };
      for (var k in g) { var m = g[k]; if (!m || typeof m !== 'object' || k === 'boutique' || k === 'player' || typeof m.serialize !== 'function') continue; if (simple(m.s)) r[k] = m.s; }
      if (g.part2) { if (g.part2.islands && simple(g.part2.islands.s)) r.p2iles = g.part2.islands.s; if (g.part2.abysses && simple(g.part2.abysses.s)) r.p2abysses = g.part2.abysses.s; }
      if (g.defense && simple(g.defense.mission)) r.defense = g.defense.mission;
      var OC = window.MCOcean; if (OC && Array.isArray(OC.modules)) OC.modules.forEach(function (m) { if (m && m.id && simple(m.s) && m.id !== 'meteo') r['oc_' + m.id] = m.s; });
      if (window.MCMondes && MCMondes.partages) { var MP = MCMondes.partages(); for (var w in MP) r['mo_' + w] = MP[w]; }   // l'histoire de chaque nouveau monde
      for (var n in enregistres) { try { var o = enregistres[n].objet(); if (simple(o)) r['x_' + n] = o; } catch (e) { } }
      return r;
    }
    function photographier() { var r = racines(), p = {}; for (var k in r) p[k] = photo(r[k]) || {}; return p; }
    // courses et jeux de mémoire : chacun joue le sien, seule la réussite compte
    function partageable(op) { var c = op[0]; return !(c[0] === 'skyQuests' && (c[1] === 'glace' || c[1] === 'etoile') && !(c[2] === 'stage' && op[2] === 3)); }
    function progres() {
      var p = photographier(), ops = [];
      if (vu) for (var k in p) comparer(vu[k] || {}, p[k], [k], ops);
      vu = p; ops = ops.filter(partageable);
      for (var i = 0; i < ops.length; i += 60) X.envoyer(['q', ops.slice(i, i + 60)]);
      return ops.length;
    }
    function recevoirProgres(ops) {
      if (!Array.isArray(ops)) return;
      progres();   // d'abord mes propres progrès, pour ne pas les perdre
      if (window.MCMondes && MCMondes.preparer) ops.slice(0, 80).forEach(function (op) { var k = Array.isArray(op) && Array.isArray(op[0]) && op[0][0]; if (typeof k === 'string' && k.indexOf('mo_') === 0) MCMondes.preparer(k.slice(3)); });   // un monde où je ne suis jamais allé
      var r = racines(), change = {}, n = 0; reseau++;
      try {
        ops.slice(0, 80).forEach(function (op) {
          op = propre(op); if (!opValide(op) || !Object.prototype.hasOwnProperty.call(r, op[0][0]) || !partageable(op)) return;
          var c = op[0], q = c[0];
          if (q === 'skyQuests' && c[2] === 'stage' && op[2] === 3) { var s = r.skyQuests[c[1]]; if (s && s.stage !== 3) { g.skyQuests.reward(c[1]); n++; } return; }   // la mission est finie : ma récompense aussi
          if (q === 'quest' && c[1] === 'wingsEarned') { if (P.hasWings) ailesOk = true; else P.giveWings(); }
          if (appliquer(r[q], op)) { change[q] = 1; n++; }
        });
        if (change.jeu) {
          if (r.jeu.portalOpen) I.portalOpen = true; if (r.jeu.bossDefeated) I.bossDefeated = true;
          g.pickups.crystals.forEach(function (c) { if (!c.taken && I.crystals.has(c.id)) { c.taken = true; g.scene.remove(c.mesh); } });
          if (I.crystals.size >= 3) I.portalOpen = true;
          (g.secrets.keys || []).forEach(function (k) { if (I.keys && I.keys.has(k.id) && k.mesh) g.scene.remove(k.mesh); });
          (g.meta.gates || []).forEach(function (p) { if (I.gatesOpen.has(p.id)) p.blocks.forEach(function (b) { if (W.get(b[0], b[1], b[2])) X.sansEcho(function () { W.set(b[0], b[1], b[2], 0); }); }); });
        }
        for (var k in change) remettre(k);
      } finally { reseau--; }
      vu = photographier();
      if (n) { K.emit('hud:items'); if (g.hud && g.hud.refresh) try { g.hud.refresh(); } catch (e) { } }
    }
    function remettre(k) {   // le décor suit
      try {
        if (k === 'quest' && g.skyQuests && g.skyQuests.applyHearts) g.skyQuests.applyHearts();
        if (k.indexOf('mo_') === 0) { if (MCMondes.actuel() === k.slice(3) && MCMondes.outils()) MCMondes.outils().sync(); return; }
        if (k.indexOf('x_') === 0) { var e = enregistres[k.slice(2)]; if (e.sync) e.sync(); return; }
        if (k.indexOf('oc_') === 0) { window.MCOcean.modules.forEach(function (m) { if ('oc_' + m.id === k && m.sync && g.ocean && g.ocean.built) m.sync(g.ocean); }); return; }
        if (k === 'p2iles') return g.part2.islands.sync && g.part2.islands.sync();
        if (k === 'p2abysses') return g.part2.abysses.sync && g.part2.abysses.sync();
        if (g[k] && typeof g[k].sync === 'function') g[k].sync();
      } catch (er) { console.warn('[duo] décor', k, er); }
    }
    // la mission en cours : une mission réussie par l'un est réussie pour les deux
    g.missions.list.forEach(function (m) { envelopper(m); });
    function envelopper(m) { if (!m || m.duoVu) return; m.duoVu = true; var d0 = m.done; m.done = function () { return D.etat === 'jeu' && forces[m.id] === true || d0.apply(this, arguments); }; }
    var faiteParMoi = {};
    K.on('mission:done', function (d) {
      if (D.etat !== 'jeu' || !d || !d.m) return;
      if (forces[d.m.id]) return; faiteParMoi[d.m.id] = 1; X.envoyer(['mi', g.missions.i, d.m.id]);
    });
    K.on('mission:new', function () { g.later(3.2, montrerRole); });
    function recevoirMission(i, id) {
      if (!ent(i) || typeof id !== 'string' || i < 0 || i >= g.missions.list.length - 1 || g.missions.list[i].id !== id || g.missions.i > i) return;
      for (var j = g.missions.i; j <= i; j++) { envelopper(g.missions.list[j]); forces[g.missions.list[j].id] = true; }
      X.dire('🎉 ' + X.nomAmi() + ' a réussi : ' + g.missions.list[i].title, '#5bd75b', true);
    }
    function alignerMission(i) {   // au cas où un message se serait perdu
      if (ent(i) && i > g.missions.i && i < g.missions.list.length) for (var j = g.missions.i; j < i; j++) { envelopper(g.missions.list[j]); forces[g.missions.list[j].id] = true; }
    }
    function roles() { var m = g.missions.current(); return m && (Array.isArray(m.duo) && m.duo.length >= 2 ? m.duo : ROLES[m.id]) || null; }
    // chacun son rôle, qui tourne d'une mission à l'autre ; à 3 ou 4, on se partage les mêmes
    function roleDe(r, id) { var l = X.amis().map(function (a) { return a.id; }).concat(D.moi).sort(function (a, b) { return X.rang(a) - X.rang(b); }); return r[(l.indexOf(id) + g.missions.i) % r.length]; }
    function monRole() { var r = roles(), a = X.amis()[0]; if (!r || !a) return null; return [roleDe(r, D.moi), roleDe(r, a.id)]; }
    var roleDit = -1;
    function montrerRole() { if (!actif() || X.defi() || roleDit === g.missions.i) return; var r = roles(); if (!r) return; roleDit = g.missions.i; X.dire('🤝 Toi : ' + roleDe(r, D.moi) + X.amis().map(function (a) { return ' · ' + (a.nom || 'Ton ami') + ' : ' + roleDe(r, a.id); }).join(''), '#7fe6ff', true); }

    /* ----- les récompenses de l'un arrivent aussi à l'autre ----- */
    var arme0 = P.giveWeapon;
    P.giveWeapon = function (id, b, o) { if (o && o.auto && !reseau && actif() && typeof id === 'string') X.envoyer(['r', 'a', id]); return arme0.apply(this, arguments); };
    var ailes0 = P.giveWings; if (ailes0) P.giveWings = function () { ailesOk = true; if (!reseau && actif()) X.envoyer(['r', 'w']); return ailes0.apply(this, arguments); };
    var arm0 = P.giveMissionArmor; if (arm0) P.giveMissionArmor = function () { if (!reseau && actif()) X.envoyer(['r', 's']); return arm0.apply(this, arguments); };
    // ce que chacun gagne déjà de son côté (monstres, missions partagées, pièces ramassées) n'est pas envoyé
    var CHACUN = { piece: 1, monstre: 1, calcul: 1, mission: 1, medaille: 1, boss: 1, miniboss: 1, cle: 1, coffre: 1, ciel: 1, cristal: 1, cadeau: 1 };
    if (g.boutique && g.boutique.gagner) {
      var or0 = g.boutique.gagner;
      g.boutique.gagner = function (n, raison) { if (!reseau && actif() && n > 0 && !CHACUN[raison] && !/arcade|échange|perles|souvenir|bouquet/i.test(String(raison))) X.envoyer(['r', 'p', Math.round(n)]); return or0.apply(this, arguments); };
    }
    var piecesT = 0, piecesN = 0;
    function recevoirGain(m) {
      reseau++;
      try {
        if (m[1] === 'a' && typeof m[2] === 'string' && Object.prototype.hasOwnProperty.call(K.armes, m[2])) { if (P.items.indexOf(m[2]) < 0) P.giveWeapon(m[2], false, { auto: true }); }
        else if (m[1] === 'w') { if (P.hasWings) ailesOk = true; else P.giveWings(); }
        else if (m[1] === 's') { if (P.giveMissionArmor) P.giveMissionArmor('soldier'); }
        else if (m[1] === 'p' && nb(m[2]) && g.boutique) { if (I.time - piecesT > 60) { piecesT = I.time; piecesN = 0; } var n = Math.min(m[2], REG.PIECES_MAX - piecesN); if (n > 0) { piecesN += n; g.boutique.gagner(n, 'quete'); } }
      } finally { reseau--; }
    }

    /* =====================================================================
       À TERRE : l'ami peut me relever
       ===================================================================== */
    var aTerre = false, terreT = 0, soin = 0, voile = null, blesser0 = P.hurt;
    function amiPeutAider() { return visables().some(function (a) { return a.dist < 70; }); }
    P.hurt = function (d, de) {
      if (aTerre) return;
      if (ens && nb(d) && this.invuln <= 0 && I.mode === 'playing' && this.hp - d * (1 - this.armorReduction()) <= 0 && amiPeutAider() && !X.defi()) return tomber();
      if (ens && nb(d) && this.invuln <= 0 && I.mode === 'playing' && I.time - (this.duoTouche || -9) > 6) this.duoTouche = I.time;
      return blesser0.apply(this, arguments);
    };
    function tomber() {
      if (P.vehicle) g.vehicles.exit(true); descendre(true);
      aTerre = true; terreT = REG.TERRE; soin = 0; P.hp = 1; P.vel.set(0, 0, 0); g.audio.play('explode'); X.envoyer(['a', 'terre']);
      K.emit('hud:hurt', { angle: null });
    }
    function finirTerre(releve) {
      if (!aTerre) return; aTerre = false; P.model.rotation.x = 0; voile.classList.remove('on');
      X.envoyer(['a', releve ? 'debout' : 'ko']);
      if (releve) { P.hp = Math.round((g.skyQuests && I.quest.bonusHearts ? 100 + 10 * I.quest.bonusHearts : 100) * .5); P.invuln = 2.5; X.annonce('💞 RELEVÉ !', X.nomAmi() + ' t\'a sauvé', '', '#5bd75b'); X.son('heal'); }
      else { P.invuln = 0; P.hp = .01; blesser0.call(P, 5, null); }
    }
    function terreTic(dt) {
      if (aTerre) {
        terreT -= dt; P.invuln = .5; P.vel.x = P.vel.z = 0; P.model.rotation.x = -1.45;
        var pas = !proches().some(function (a) { return !(a.bits & 8); }); if (terreT <= 0 || pas) return finirTerre(false);
        voile.classList.add('on'); voile.innerHTML = '<b>💔 À TERRE !</b>' + (soin > 0 ? '💞 ' + nom(soinDe) + ' te relève…' : (X.amis().length > 1 ? 'Un ami' : X.nomAmi()) + ' peut te relever : ' + Math.ceil(terreT) + ' s') + '<i style="width:' + Math.round((soin > 0 ? soin / REG.RELEVER : terreT / REG.TERRE) * 100) + '%"></i>';
        if (soin > 0) soin = Math.max(0, soin - dt * .3);
        return;
      }
      // je suis près de mon ami à terre : je le relève, sans bouton
      var a = proches().filter(function (b) { return b.aTerre; }).sort(function (b, c) { return b.dist - c.dist; })[0]; if (!a) relevant = '';
      if (a) {
        if (relevant !== a.id) { relevant = a.id; aide = 0; }
        if (a.dist < REG.PORTEE_RELEVER && !P.vehicle) {
          aide += dt; if (tic % 12 === 0) X.envoyer(['a', 'soin', r2(aide)], a.id);
          voile.classList.add('on'); voile.innerHTML = '<b>💞 Tu relèves ' + a.nom + '</b>Reste à côté de lui<i style="width:' + Math.round(aide / REG.RELEVER * 100) + '%"></i>';
          if (aide >= REG.RELEVER) { aide = 0; a.aTerre = false; X.envoyer(['a', 'releve'], a.id); voile.classList.remove('on'); X.dire('💞 Tu as sauvé ' + a.nom + ' !', '#5bd75b', true); X.son('heal'); }
        } else { aide = Math.max(0, aide - dt); voile.classList.remove('on'); }
      } else if (aide) { aide = 0; voile.classList.remove('on'); }
    }
    var aide = 0, relevant = '', soinDe = '';
    function recevoirAide(m) {
      var a = X.ami();
      if (m[1] === 'terre') { a.aTerre = true; X.dire('💔 ' + X.nomAmi() + ' est à terre : cours à côté de lui pour le relever !', '#ff9a8a', true); X.son('alarm'); }
      else if (m[1] === 'debout' || m[1] === 'ko') a.aTerre = false;
      else if (m[1] === 'soin' && aTerre && nb(m[2])) { soin = Math.max(soin, borne(m[2], .01, REG.RELEVER)); soinDe = a.id; }
      else if (m[1] === 'releve' && aTerre) finirTerre(true);
    }
    // à terre, on ne tire pas et on ne marche pas
    var joueur0 = P.update;
    P.update = function (dt, touches) {
      if (aTerre) { touches.keys.clear(); if (touches.pressed) touches.pressed.clear(); touches.mouse.left = touches.mouse.right = false; touches.mouse.leftPressed = touches.mouse.rightPressed = false; }
      return joueur0.apply(this, arguments);
    };

    /* =====================================================================
       PASSAGER
       ===================================================================== */
    // je n'ai aucun pistolet alors que la mission du premier pistolet est passée : l'ami m'en donne un
    function partagerArme() {
      var mi = g.missions && g.missions.current && g.missions.current(); if (!ens || !mi || mi.id === 'weapon') return;
      var a = proches().filter(function (b) { return K.armes[b.objet] && K.armes[b.objet].kind === 'gun'; })[0]; if (!a) return;
      if (P.items.some(function (i) { return K.armes[i] && K.armes[i].kind === 'gun'; })) return;
      reseau++; try { P.giveWeapon('pistol', false, { auto: true }); } finally { reseau--; } X.dire('🔫 ' + a.nom + ' partage son pistolet avec toi !', '#5bd75b', true);
    }
    // l'ancre du Goéland est à la même place chez les deux
    var ancreDite = ''; function direAncre() { if (!NV || !NV.m || NV.mer) return; var a = NV.m.s.ancT, s = a ? a.join() : ''; if (s && s !== ancreDite) { if (ancreDite || D.role === 'h') X.envoyer(['na', a]); ancreDite = s; } else if (!ancreDite) ancreDite = '-'; }
    var assautOn = false, assautT = -9;
    NV = window.MCOcean && window.MCOcean.navire; if (NV) PLACES['bat-goeland'] = [0, 1.6, -1.6].map(function (d) { return [NV.PONT_AMI[0] + d, NV.PONT_AMI[1] + .6 - window.MCOcean.MER, NV.PONT_AMI[2]]; });   // sur le grand pont
    var passager = null, passagerT = 0, maPlace = 0;
    function placesDe(v) { if (Array.isArray(v.passagers)) return v.passagers; var s = PLACES[v.kind], m = !s && (v.d && v.d.siege || v.siege); return s || (m ? [[m.x + .9, m.y, m.z + .4], [m.x - .9, m.y, m.z + .4], [m.x, m.y, m.z + 1.3]] : [[.8, 1, .6]]); }
    function poserSur(v, cible, i) { var l = placesDe(v), s = l[i] || l[0] || [0, 1, 0]; v.model.updateMatrixWorld(true); cible.set(s[0], s[1] - .55, s[2]); v.model.localToWorld(cible); return s; }
    /* Un passager prend toute l'orientation du véhicule (il se penche et monte avec lui). Son regard tourne sa tête ;
       s'il vise depuis une vraie place assise, il se tourne vers sa cible. À cheval (moto), seule la tête tourne. Même calcul chez moi et chez les amis. */
    var qa = null, axeY = new V3(0, 1, 0), regard = { corps: 0, tete: 0 };
    function tour(x) { return Math.atan2(Math.sin(x), Math.cos(x)); }
    function orienter(v, m, yaw, vise, s, w, dt) {
      if (!qa) qa = m.quaternion.clone(); if (m.rotation.order !== 'YXZ') m.rotation.order = 'YXZ';   // sans quoi le corps tremble quand le véhicule roule vers l'est ou l'ouest
      var d = tour(yaw - (v.yaw || 0)), selle = s && s[3] || v.selle || /dino/.test(v.kind), but = vise && !selle ? d : 0;
      w.corps = tour((w.corps || 0) + tour(but - (w.corps || 0)) * Math.min(1, dt * 12)); w.tete = borne(tour(d - w.corps), -1.15, 1.15);
      v.model.getWorldQuaternion(m.quaternion); m.quaternion.multiply(qa.setFromAxisAngle(axeY, w.corps));
    }
    function libre(v) {   // la première place où personne n'est assis, -1 si c'est plein
      var l = placesDe(v), pris = {}; X.amis().forEach(function (a) { if (a.vehPassager === v) pris[a.place] = 1; });
      for (var i = 0; i < l.length; i++) if (!pris[i]) return i; return -1;
    }
    function monter(v, force) {
      if (P.vehicle || !force && (aTerre || X.defi())) return false;
      var i = libre(v); if (i < 0) return false;
      passager = v; maPlace = i; passagerT = I.time; g.audio.play('enter'); if (v.kind === 'bat-goeland') X.dire('⚓ ' + X.nomAmi() + ' prend la barre : profite de la vue sur le pont !', '#7fe6ff', true); else X.dire('🚗 Tu es passager de ' + X.nomAmi() + ' : tu peux tirer ! ' + (g.touch ? 'Touche E pour descendre' : 'E pour descendre'), '#7fe6ff', true); return true;
    }
    function descendre(muet) {
      if (!passager) return; var v = passager;
      if (v.kind === 'bat-goeland') {   // le navire : on ne saute pas en pleine mer, on attend l'ancre
        if (NV.autre && !P.vehicle) { if (!muet) X.dire('⚓ Attends que ' + X.nomAmi() + ' jette l\'ancre pour te promener', '#ffd0a0'); return; }
        passager = null; if (!P.vehicle) NV.va(NV.PONT_AMI[0], NV.PONT_AMI[1], NV.PONT_AMI[2]); return;
      }
      passager = null; var c = placesDe(v)[maPlace], cote = (c && c[0] < 0 ? -1 : 1) * Math.max(2.4, v.exitOff || 0), rec = maPlace * .8;   // chacun saute de son côté
      P.pos.set(v.pos.x + Math.cos(v.yaw) * cote + Math.sin(v.yaw) * rec, v.pos.y + .6, v.pos.z - Math.sin(v.yaw) * cote + Math.cos(v.yaw) * rec); P.vel.set(0, 0, 0); X.degager(); if (!muet) g.audio.play('enter');
    }
    function passagerTic(dt) {
      if (!passager) return;
      var v = passager; if (!ens || P.vehicle || !X.amis().some(function (a) { return a.vehLocal === v; })) return descendre(true);
      // deux amis sur la même place : le plus petit rang la garde, l'autre se décale
      if (X.amis().some(function (a) { return a.vehPassager === v && a.place === maPlace && avantMoi(a); })) { maPlace = libre(v); if (maPlace < 0) { maPlace = 0; X.dire('🚗 Plus de place !', '#ffd34d'); return descendre(true); } }
      var pl = poserSur(v, tmp, maPlace); P.pos.copy(tmp); P.vel.set(0, 0, 0); P.onGround = true; P.padFlight = null;
      if (v.kind !== 'bat-goeland') { var w = K.armes[P.item]; orienter(v, P.model, P.yaw, w && w.kind === 'gun' && (P.zoom || (P.recoil || 0) > .05 || g.input && g.input.mouse.left), pl, regard, dt); P.model.position.copy(tmp); P.model.position.y -= .23; }
    }
    var pres0 = g.vehicles.nearest; if (pres0) g.vehicles.nearest = function () { return passager ? null : pres0.apply(this, arguments); };   // pas de « E pour monter » quand on est déjà assis
    function aMonter(marge) { return proches().filter(function (a) { return a.vehLocal && placesDe(a.vehLocal).length && a.vehLocal.pos.distanceTo(P.pos) < (a.vehLocal.enterR || 4) + marge; }).sort(function (a, b) { return a.dist - b.dist; })[0]; }
    var vmaj0 = g.vehicles.update;
    g.vehicles.update = function (dt, t) {   // E : monter à côté de l'ami, ou descendre
      if (D.etat === 'jeu' && !P.vehicle && t.hit('KeyE')) {
        if (passager) { if (I.time - passagerT > .4) descendre(); t.pressed.delete('KeyE'); }
        else { var a = aMonter(1.5); if (a && X.avec(a, function () { if (monter(a.vehLocal)) return true; if (libre(a.vehLocal) < 0) X.dire('🚗 Il n\'y a plus de place avec ' + X.nomAmi(), '#ffd34d'); return false; })) t.pressed.delete('KeyE'); }
      }
      return vmaj0.apply(this, arguments);
    };

    /* =====================================================================
       LES MESSAGES ET LE RYTHME
       ===================================================================== */
    function recevoir(m) {
      var t = m[0], e;
      if (t === 'mn') { if (X.ami().ens || calculerEns(X.ami())) creerCopie(m); return true; }
      if (t === 'ms') {
        if (!X.ami().ens) return true; var perdus = [];
        for (var i = 1; i + 6 < m.length && i < 7 * 120; i += 7) {
          e = copies.get(m[i]); if (!e) { if (typeof m[i] === 'string' && !(I.time - morts[m[i]] < 3)) perdus.push(m[i]); continue; }
          if (!nb(m[i + 1]) || !nb(m[i + 2]) || !nb(m[i + 3]) || !nb(m[i + 4]) || !nb(m[i + 5]) || !ent(m[i + 6])) continue;
          var q = e.duoP; q.x = m[i + 1]; q.y = m[i + 2]; q.z = m[i + 3]; q.yaw = m[i + 4]; q.f = m[i + 6]; q.vu = I.time;
          var hp = borne(m[i + 5], 0, 1) * e.def.hp; if (hp < e.hp || !coups[e.duoId]) { if (hp !== e.hp) { e.hp = hp; if (e.isBoss) K.emit('hud:boss', { hp: hp, max: e.def.hp, name: e.B ? e.B.name : '' }); else if (e.def.miniboss) K.emit('hud:boss', { hp: hp, max: e.def.hp, name: e.def.name.toUpperCase() }); else if (hp < e.def.hp && hp > 0) e.showBar(); } }
        }
        if (perdus.length && I.time - demandeT > 1) { demandeT = I.time; X.envoyer(['mq', perdus.slice(0, 40)], X.ami().id); }
        return true;
      }
      if (t === 'mq0') { var qui = X.ami().id; miens.forEach(function (x) { if (!x.dead) annoncerMonstre(x, qui); }); return true; }   // l'ami vient d'arriver près de moi : je lui montre tout
      if (t === 'mq') { if (ens && Array.isArray(m[1])) m[1].slice(0, 40).forEach(function (id) { var x = miens.get(id); if (x && !x.dead) annoncerMonstre(x, X.ami().id); else X.envoyer(['mx', String(id).slice(0, 12), 0], X.ami().id); }); return true; }
      if (t === 'mx') { if (m[2] === 0 && miens.has(m[1])) { e = miens.get(m[1]); miens.delete(m[1]); if (!e.dead) { e.duoCede = true; e.die(true); if (E.boss === e) E.boss = null; } } else finirCopie(m[1], m[2] | 0); return true; }
      if (t === 'mt') { e = copies.get(m[1]); if (e && typeof m[2] === 'string') vetir(e, m[2]); return true; }
      if (t === 'md') {
        e = miens.get(m[1]); if (!e || e.dead || !nb(m[2]) || m[2] <= 0) return true;
        var f = m[6] | 0; tmp.set(nb(m[3]) ? borne(m[3], -1, 1) : 0, 0, nb(m[4]) ? borne(m[4], -1, 1) : 0);
        e.damage(Math.min(m[2], REG.DEGATS_MAX), tmp.clone(), { knock: nb(m[5]) ? borne(m[5], 0, 30) : 3, head: !!(f & 1), slow: f & 2 ? borne(nb(m[7]) ? m[7] : 1, 0, 6) : 0, explosive: !!(f & 4), ally: true, duoAmi: true, duoDe: X.ami().id }); return true;
      }
      if (t === 'mc') { e = copies.get(m[1]); if (e && typeof m[2] === 'string') { e.duoTour = m[2]; annoncerCible(m[2]); } return true; }
      if (t === 'mh') { if (nb(m[1]) && m[1] > 0) P.hurt(Math.min(m[1], 120), Array.isArray(m[2]) && m[2].every(nb) && m[2].length === 3 ? new V3(m[2][0], m[2][1], m[2][2]) : null); return true; }
      if (t === 'jd') {
        e = jumeaux.get(m[1]); if (!e || e.dead) { var ty = String(m[1]).split('@')[0]; e = null; jumeaux.forEach(function (x) { if (!e && !x.dead && x.duoType === ty) e = x; }); }
        if (e && nb(m[2]) && m[2] > 0) { reseau++; try { e.damage(Math.min(m[2], REG.DEGATS_MAX), new V3(0, 0, 0), { ally: true, duoAmi: true, head: !!m[3], knock: 0 }); } finally { reseau--; } } return true;
      }
      if (t === 'jm') { e = jumeaux.get(m[1]); if (e && !e.dead && e.hp > 0) { e.duoFini = true; reseau++; try { e.shield = 0; e.damage(e.hp + 9, new V3(0, 0, 0), { ally: true, duoAmi: true, final: true }); } finally { reseau--; } } return true; }
      if (t === 'tp') {
        var p = m[1]; if (!ens || I.mode !== 'playing' || !Array.isArray(p) || p.length !== 6 || !p.every(nb) || !nb(m[2])) return true;
        var tir = { pos: new V3(p[0], p[1], p[2]), vel: new V3(p[3], p[4], p[5]), dmg: borne(m[2], 0, 80), owner: 'enemy', size: borne(+m[3] || .25, .05, 2), color: ent(m[4]) ? m[4] : 0xff5a3a, grav: +m[5] || 0, life: borne(+m[6] || 3, .1, 10), homing: borne(+m[7] || 0, 0, 5) }; if (simple(m[8])) tir.mcZ = propre(m[8]);
        reseau++; try { g.projectiles.spawn(tir); } finally { reseau--; } return true;
      }
      if (t === 'mr' || t === 'ml') {
        if (!ens || !m.slice(1).every(nb)) return true; reseau++;
        try { var du = borne(t === 'mr' ? m[6] : m[9], .2, 6), rg = t === 'mr' ? E.warnRing(new V3(m[1], m[2], m[3]), borne(m[4], .2, 40), m[5], du) : E.warnLane(new V3(m[1], m[2], m[3]), new V3(m[4], 0, m[5]), borne(m[6], 1, 80), borne(m[7], .3, 20), m[8], du); g.later(du + .15, function () { E.dropRing(rg); }); } finally { reseau--; } return true;
      }
      if (t === 'q') { if (I.mode === 'menu') return true; recevoirProgres(m[1]); return true; }
      if (t === 'mi') { recevoirMission(m[1], m[2]); return true; }
      if (t === 'mia') { alignerMission(m[1]); return true; }
      if (t === 'r') { recevoirGain(m); return true; }
      if (t === 'a') { recevoirAide(m); return true; }
      if (t === 'v') { var a = X.ami(); if (nb(m[1])) a.vie = borne(m[1], 0, 1); return true; }
      if (t === 'na') { if (NV && NV.recevoirAncre) NV.recevoirAncre(m[1]); return true; }
      if (t === 'as') { if (g.assaut && g.assaut.appliquer && simple(m[1])) try { g.assaut.appliquer(propre(m[1])); } catch (x) { console.warn('[duo] assaut', x); } return true; }
      return false;
    }
    var demandeT = -9, vieDite = -1, assautDit = '', nombre = 0;
    function tac(dt) {   // après chaque calcul du jeu
      tic++; var a = X.ami(); if (!a) return;
      X.amis().forEach(function (b) {
        var p = b.visible ? b : dernierPoint(b), c = cibleDe(b); if (p) c.pos.set(p.x, p.y, p.z); c.yaw = b.yaw; c.hp = b.aTerre ? 0 : 100;
        if (tic % 10 === 0) { var v = calculerEns(b); if (v !== b.ens) X.avec(b, function () { changerEnsemble(b, v); }); }
      });
      if (X.amis().length !== nombre) { nombre = X.amis().length; vieDite = -1; roleDit = -1; }   // un nouveau : il ne sait encore rien de moi
      if (I.mode === 'playing') { monstres(); if (tic % 4 === 0) envoyerCoups(); terreTic(dt); passagerTic(dt); }
      else if (tic % 30 === 0 && miens.size) monstres();
      if (tic % 20 === 7) progres();
      if (tic % 300 === 0) X.envoyer(['mia', g.missions.i]);
      if (tic % 30 === 11) { var h = Math.round(P.hp / Math.max(100, 100 + 10 * (I.quest.bonusHearts || 0)) * 20) / 20; if (h !== vieDite) { vieDite = h; X.envoyer(['v', h]); } }
      if (tic % 12 === 3 && ens && g.assaut && g.assaut.instantane) { var chef = false; miens.forEach(function (e) { if (e.home === 'wave' || e.home === 'base') chef = true; }); var enBase = !!(g.defense && g.defense.attack && !g.defense.attack.farT); if (chef || enBase || assautOn) try { assautOn = chef || enBase; var s = JSON.stringify(g.assaut.instantane()); if (s && (s !== assautDit || I.time - assautT > 2) && s.length < 2500) { assautDit = s; assautT = I.time; X.envoyer(['as', JSON.parse(s)]); } } catch (e) { } }
      if (tic % 40 === 7) { partagerArme(); direAncre(); }
    }

    /* ----- le début et la fin du duo ----- */
    var ailesOk = false;
    function debut() {
      vu = photographier(); forces = {}; roleDit = -1; ens = false; miens.clear(); copies.clear(); jumeaux.clear(); morts = {}; vieDite = -1; debutT = 0; aide = 0;
      g.missions.list.forEach(envelopper); E.list.forEach(function (e) { if (!Proto && e.mgr === E && e.anim !== undefined) Proto = Object.getPrototypeOf(e); });
      if (!Proto) { creation++; try { var t = naitre0.call(E, 'mutant', 0, -500, 0, 'duo'); Proto = Object.getPrototypeOf(t); t.die(true); } catch (e) { } creation--; }
      g.later(6, montrerRole);
    }
    function parti(a) { if (a.ens) changerEnsemble(a, false); copies.forEach(function (e, id) { if (id.charAt(0) === a.id) finirCopie(id, 0); }); }
    function fin() { proches().forEach(function (a) { changerEnsemble(a, false); }); ens = false; aTerre = false; if (voile) voile.classList.remove('on'); P.model.rotation.x = 0; descendre(true); forces = {}; vu = null; }

    var st = document.createElement('style');
    st.textContent = '#mc-duo-terre{position:absolute;left:50%;top:32%;transform:translateX(-50%);display:none;min-width:270px;padding:12px 20px 14px;border-radius:18px;background:#14102ce6;border:3px solid #ff9a8a;color:#fff;font:800 18px/1.35 Nunito,sans-serif;text-align:center;pointer-events:none}#mc-duo-terre.on{display:block}#mc-duo-terre b{display:block;font:400 28px "Lilita One",sans-serif;color:#ffe066}#mc-duo-terre i{display:block;height:9px;margin-top:8px;border-radius:6px;background:#5bd75b}';
    document.head.appendChild(st); voile = document.createElement('div'); voile.id = 'mc-duo-terre'; document.getElementById('hud').appendChild(voile);

    return {
      recevoir: recevoir, tac: tac, debut: debut, fin: fin, parti: parti, place: function () { return maPlace; }, reseau: function () { return reseau > 0; },
      passager: function () { return passager; }, ailesGagnees: function () { return ailesOk; }, placePassager: poserSur, orienter: orienter, regard: function () { return regard.tete; }, vehicule: function () { return passager; }, aTerre: function () { return aTerre; }, monter: monter, descendre: descendre,
      ligne: function (a) {   // sous le nom de chaque ami, dans le petit panneau
        var h = '', v = a.vehLocal;
        if (a.vie != null) h += '<span class="vie"><i style="width:' + Math.round(a.vie * 100) + '%"></i></span>';
        if (a.aTerre) h += '<small style="color:#ff9a8a">💔 À terre : va le relever !</small>';
        else if (v && !passager && !P.vehicle && a.dist < 7 && libre(v) >= 0) h += '<small>' + (g.touch ? 'E' : '<kbd>E</kbd>') + ' monter avec ' + (a.nom || 'lui') + '</small>';
        return h;
      },
      panneau: function () { var r = monRole(); return r ? '<small class="role">🤝 Toi : ' + r[0] + '</small>' : ''; },
      // pour les autres fichiers du jeu
      ensemble: function () { return ens; }, role: monRole, cible: function (pos) { var a = pos && plusProche(visables(), pos); return a && cibleDe(a).pos.distanceToSquared(pos) < ici().distanceToSquared(pos) ? cibleDe(a) : P; },
      partager: function (nom, objet, sync) { if (typeof objet === 'function' && cleSure(nom)) enregistres[nom] = { objet: objet, sync: sync }; },
      etat: function () { return { ens: ens, miens: miens.size, copies: copies.size, jumeaux: Array.from(jumeaux.keys()), aTerre: aTerre, passager: !!passager }; }
    };
  };
  window.MCDuoMissions.rentrer = rentrer; window.MCDuoMissions.partieDeVisite = partieDeVisite; window.MCDuoMissions.propre = propre; window.MCDuoMissions.REG = REG;
})();
