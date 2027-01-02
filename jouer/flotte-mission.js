/* MEGA CHOOPS - LES FAUX ORDRES (flotte-mission.js) : l'histoire qui relie la base navale, les barrages, la station radar et la flotte.
   Une voix imite l'Amirale à la radio et envoie tous les navires faire la sieste. Des zombies déguisés en soldats gardent les barrages.
   ch : 0 parler à la Commandante, 1 2 3 les barrages, 4 le radar, 5 réveiller la flotte, 6 le navire fantôme, 7 la fête, 8 jeu libre.
   Règle du duo : s ne contient que des valeurs qui grandissent, chaque étape se valide en lisant s. */
(function () {
  'use strict';
  var OC = window.MCOcean, L = OC && OC.flotte, F = OC && OC.flotteModeles; if (!L) return;
  var PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, bas = Math.floor, rond = Math.round, MER = OC.MER, L0 = Math.random;
  var O, K, G, P = {}, V = { dem: {}, t: 0, act: 0 }, DOM = null, MI = L.mission = { V: V, P: P };
  function S() { return L.M.s; }
  function T(t, c) { O.toast(t, c || '#ffd34d', true); }
  function fx(n, p, o) { var C = window.MCCine; if (C && C.FX && C.FX[n]) try { C.FX[n](p, o || {}); } catch (e) { } }
  function aller(n) { var s = S(); if (s.ch >= n) return false; s.ch = n; V.act = 0; L.M.sync(O); O.sauver(); return true; }
  function film(id, plans, fin) { var C = window.MCCine; O.finDire(); if (!C || !C.jouer) { if (fin) fin(); return; } C.jouer({ id: 'flotte-' + id, monde: .7, entiere: true, fin: fin, plans: plans.map(function (p, i) { return { de: { p: p.a, l: p.c, f: p.f || 52 }, a: { p: p.b || p.a, l: p.d || p.c, f: p.f2 || p.f || 52 }, duree: p.t || 3, doux: 'doux', texte: p.txt, qui: p.qui, titre: p.titre, titreA: .5, mur: false, main: .25, debut: p.debut, image: p.image, heros: p.heros, versJeu: i === plans.length - 1 ? .6 : undefined }; }) }); }
  // un gros plan de quelqu'un, du côté où il regarde
  function gros(n, o) { var p = G.player.pos, dx = p.x - n.x, dz = p.z - n.z, d = hyp(dx, dz), y = n.y, c = o.cote || 1; if (d > 8 || d < .3) { dx = -sin(n.yaw0); dz = -cos(n.yaw0); d = 1; } dx /= d; dz /= d; function q(r, k, h) { return [n.x + dx * r - dz * k * c, y + h, n.z + dz * r + dx * k * c]; } o.a = q(3.9, 1.5, 1.95); o.b = q(3, .9, 1.75); o.c = [n.x, y + 1.3, n.z]; o.heros = false; return o; }
  function porter(x, y, z, yaw) { O.fondu(function () { var p = G.player; if (p.vehicle) G.vehicles.exit(); p.pos.set(x, y, z); p.vel.set(0, 0, 0); p.yaw = yaw || 0; p.pitch = -.05; }); }

  // ================= les lieux où l'on peut se faire conduire =================
  var HALTES = { navale: { nom: 'la Base navale', p: [-283, 22.1, -463, -PI / 2] }, b1: { nom: 'le Barrage de la Baie', p: [-350, 22.1, -368, 0] }, b2: { nom: 'le Barrage du Val', p: [-303, 22.1, -732, 0] }, b3: { nom: 'le Barrage du Désert', p: [358, 22.1, -890, 0] }, radar: { nom: 'la Station Radar', p: [-532, 27.1, -1052, PI / 2] }, desert: { nom: 'le Camp du Scorpion', p: [424, 22.1, -812, -PI / 2] } };
  function prochaine() { var s = S(), c = s.ch; return c === 1 ? 'b1' : c === 2 ? 'b2' : c === 3 ? 'b3' : c === 4 ? 'radar' : 'navale'; }
  function conduire(n, ici, moyen) {   // un ami nous emmène : il propose, on reparle pour dire oui
    var w = prochaine(), s = S(), k = Object.keys(HALTES).filter(function (q) { return q !== ici; }); if (s.ch < 1 || s.ch > 7 || w === ici) { n.tour = (n.tour == null ? 0 : n.tour); w = k[n.tour % k.length]; }
    if (n.pret && O.t - n.pretT < 14) { var h = HALTES[n.pret], q = n.pret; n.pret = null; n.tour = (n.tour || 0) + 1; O.finDire(); O.son('gate', { pitch: 1.3 }); porter.apply(null, h.p); O.game.later(.9, function () { T('🚁 Te voilà : ' + h.nom + ' !', '#9fe8ff'); }); return; }
    if (n.pret) n.tour = (n.tour || 0) + 1, w = s.ch < 1 || s.ch > 7 ? k[n.tour % k.length] : w; n.pret = w; n.pretT = O.t; n.dire('Je peux t\'emmener ' + (moyen || 'en hélico') + ' : ' + HALTES[w].nom + ' ! Reparle-moi tout de suite pour partir.' + (s.ch < 1 || s.ch > 7 ? ' Attends un peu si tu préfères aller ailleurs.' : ''), 9);
  }

  // un chef : dessiné avec la troupe, il se tourne vers nous et bouge les mains quand il parle
  function chef(d) { var g = new K.Group(), n; g.userData.height = d.haut || 2.05; d.modele = g; n = O.pnj(d); n.s = L.T.ajoute({ x: d.x, y: n.y, z: d.z, yaw: d.yaw || 0, pose: 'n', tenue: d.tenue, sans: 1 }); V.lies.push(n); return n; }

  // ================= les soldats des barrages : quatre à interroger, un seul est faux =================
  var BAR = {
    b1: { ch: 1, faux: 2, chef: 'Caporal Tartine', but: 'Trouve le faux soldat : demande le mot de passe', noms: ['Soldat Brioche', 'Soldate Mie', 'Soldat Croûton', 'Soldat Ficelle'],
      dit: ['« Le phare ne dort jamais ! » Et moi non plus, j\'ai bu trois chocolats.', '« Le phare ne dort jamais. » Facile, je l\'ai écrit dans ma main !', 'Euh... « Le... canard ne mord jamais » ? C\'est bien ça, hein ? Hein ?', '« Le phare ne dort jamais ! » Tu veux un bout de baguette ?'],
      vrai: ['Moi, un faux ? Mais c\'est mon vrai nez ! Tire pas dessus !', 'Hé ! J\'ai dit le bon mot de passe ! Écoute mieux les autres.', '', 'Un faux soldat, moi ? Et ma baguette, elle est fausse aussi ?'],
      intro: 'Chut ! Un de mes soldats est un FAUX. Le vrai mot de passe, c\'est : « Le phare ne dort jamais ». Demande-le à chacun !', aide: 'Le faux soldat se trompe de mot de passe. Parle-lui deux fois pour le démasquer !', bravo: 'Un zombie déguisé ! Et il portait MON casque de rechange ! Tiens, il avait ce morceau de radio.' },
    b2: { ch: 2, faux: 1, chef: 'Caporale Zigzag', but: 'Trouve le faux soldat : regarde bien ses mains et ses pieds', noms: ['Soldat Radis', 'Soldat Navet', 'Soldate Carotte', 'Soldat Poireau'],
      dit: ['Mes bottes ? Cirées ce matin. On se voit dedans !', 'Oui, je suis tout vert. C\'est... le mal de mer. Dans la forêt. Voilà. Et mes bottes sont... en vacances.', 'J\'ai un peu froid aux mains, mais elles sont bien roses.', 'Un soldat sans bottes ? Ha ! Ça n\'existe pas.'],
      vrai: ['Regarde mes belles bottes ! Un faux n\'aurait pas de bottes.', '', 'Moi ? Mes mains sont roses, regarde !', 'Ho ! Compte mes orteils : on ne les voit pas, j\'ai des BOTTES.'],
      intro: 'Ils ont tous le bon mot de passe, maintenant ! Mais un zombie, ça a les mains VERTES, et ça ne trouve jamais de bottes à sa taille.', aide: 'Cherche le soldat aux mains vertes, sans bottes. Parle-lui deux fois !', bravo: 'Pieds nus sur la route, sans rien sentir... Chapeau. Voilà le deuxième morceau de radio !' },
    b3: { ch: 3, faux: 3, chef: 'Caporal Cactus', but: 'Trouve le faux soldat : parle à Cactus pour le garde-à-vous', noms: ['Soldat Dune', 'Soldate Gourde', 'Soldat Sable', 'Soldat Mirage'],
      dit: ['On salue de la main droite. C\'est la première chose qu\'on apprend !', 'Garde-à-vous, moi je suis la plus rapide.', 'Il fait chaud. Mais un soldat ne transpire pas. Il brille.', 'Saluer ? Bien sûr que je sais saluer. Avec... une main. N\'importe laquelle, non ?'],
      vrai: ['Main DROITE, toujours ! Regarde mieux.', 'Raté ! Fais refaire le garde-à-vous, tu vas voir.', 'Moi, un faux ? C\'est la chaleur qui te joue un tour.', ''],
      intro: 'Celui-là a mis des gants ET des bottes. Mais j\'ai une idée ! Un vrai soldat salue de la main DROITE. Regarde bien... GARDE-À-VOUS !', aide: 'Regarde qui salue avec l\'autre main que les autres. GARDE-À-VOUS !', bravo: 'La main gauche ! Je savais bien que c\'était louche. Voilà le dernier morceau de radio !' }
  };
  function soldats() {
    Object.keys(BAR).concat('b4').forEach(function (k) {
      var b = BAR[k] || { libre: 1, chef: 'Caporal Ourson', noms: ['Soldat Gland', 'Soldate Noisette', 'Soldat Mousse', 'Soldat Fougère'], dit: ['Rien à signaler, à part un écureuil. Très louche, cet écureuil.', 'Je garde la route du château. Le château, lui, garde ses fantômes.', 'Tu veux passer ? Passe ! Les gentils passent toujours.', 'J\'ai compté 412 arbres. Il y en a un qui a bougé.'], vrai: [] }, c = L.LIEUX[k], q = L.sites.filter(function (s) { return s.id === k; })[0]; b.id = k; b.c = c; b.site = q; BAR[k] = b;
      b.n = c.s.map(function (s, i) { var g = new K.Group(); g.userData.height = 1.95; var n = O.pnj({ id: 'fl-' + k + i, nom: b.noms[i], ico: '🪖', col: c.sable ? '#9a7432' : '#4c6a34', pitch: .8 + i * .18, modele: g, x: s.x, y: 22, z: s.z, yaw: s.yaw, parler: function (n) { parlerSoldat(b, i, n); } }); n.s = s; V.lies.push(n); return n; });
      b.nc = chef({ id: 'fl-chef-' + k, nom: b.chef, ico: '🎖️', col: '#7a5a1a', pitch: k === 'b2' ? 1.5 : .75, tenue: { b1: 'tartine', b2: 'zigzag', b3: 'cactus', b4: 'ourson' }[k], x: c.x + 5.2, y: 22, z: c.z + 7.4, yaw: -PI / 2 + .4, parler: function (n) { parlerChef(b, n); }, marque: function () { return S().ch === b.ch && !V['vu' + k] ? '!' : null; } });
    });
  }
  function fauxDe(b) { return b.hasard != null ? b.hasard : S().ch === b.ch && S().f.indexOf(b.ch) < 0 ? b.faux : -1; }
  function saluer(b) { var f = fauxDe(b); b.n.forEach(function (n, i) { n.s.salut = 6; n.s.gauche = i === f && (b.mode || b.id) === 'b3'; }); O.son('correct', { pitch: .8 }); }
  function habiller(b) { var f = fauxDe(b), m = b.hasard != null ? b.mode : b.id; b.n.forEach(function (n, i) { if (V.fuite && V.fuite.n === n) return; n.s.tenue = i === f && m === 'b2' ? 'faux' : b.c.sable ? 'sable' : 'terre'; }); }
  function parlerChef(b, n) {
    var s = S(), act = s.ch === b.ch; V['vu' + b.id] = 1;
    if (V.fuite) return n.dire('Il s\'enfuit ! Rattrape-le, vite !');
    if (act) { n.dire(n.dit ? b.aide : b.intro, 11); if (b.id === 'b3') saluer(b); n.dit = 1; V.act = 0; return; }
    if (b.hasard != null) { n.dire(b.mode === 'b3' ? 'J\'ai un doute sur un soldat... GARDE-À-VOUS ! Regarde bien les mains.' : 'J\'ai un doute sur un soldat... Regarde bien leurs mains et leurs pieds !'); if (b.mode === 'b3') saluer(b); return; }
    if (s.ch >= 1 && s.ch < 8 && b.ch < s.ch) return conduire(n, b.id, 'en camion');
    n.dire(s.ch < 1 ? 'Halte ! Ah, c\'est toi. Passe, passe. Mais va voir la Commandante Ancrage à la Base navale, elle cherche un héros.' : s.ch >= 8 ? 'Tout est calme. Repasse de temps en temps : les zombies adorent se déguiser !' : 'Rien à signaler ici. Enfin... je crois.');
    if (s.ch >= 8) b.n.forEach(function (q) { q.s.salut = 3; q.s.gauche = false; });
  }
  function parlerSoldat(b, i, n) {
    if (V.fuite) return n.dire('Par là ! Il court par là !');
    var s = S(), f = fauxDe(b); if (f < 0) { n.s.salut = 2.5; n.s.gauche = false; return n.dire(s.ch >= 8 && b.ch ? ['Merci encore, chef !', 'Le phare ne dort jamais !', 'Ma maman sait que je te connais. Elle est très fière.', 'Aucun zombie en vue. Dommage, je m\'ennuie un peu.'][i] : b.dit[b.libre ? i : i === b.faux ? (i + 1) % 4 : i]); }
    V.act = 0; var cle = b.id + i; if (!V.dem[cle] || O.t - V.dem[cle] > 25) { V.dem[cle] = O.t; return n.dire((b.hasard != null ? (i === f ? ['Grrr... euh, bonjour !', 'Moi ? Soldat. Très soldat.', 'Cerv... euh, café ?', 'Rien à signaler. Rien du tout. Pourquoi ?'][i] : 'Mot de passe ? « Le phare ne dort jamais ! »') : b.dit[i]) + ' (Reparle-lui pour dire : c\'est toi le FAUX !)', 10); }
    V.dem[cle] = 0; if (i !== f) { O.son('wrong'); return n.dire(b.vrai[i] || 'Moi, un faux ? Pas du tout ! Cherche encore.'); } demasquer(b, n);
  }

  // ---- la poursuite : le faux soldat perd son déguisement et s'enfuit en zigzag ----
  function demasquer(b, n) {
    var s = n.s; V.fuite = { b: b, n: n, s: s, t: 0, x0: s.x, z0: s.z, a: 0, aT: 0, pause: 1.3 }; s.occupe = 1; s.tenue = 'faux'; s.pose = 'z'; s.cible = null; O.son('zombie', { pitch: 1.3 }); fx('voile', [s.x, 23, s.z], { couleur: 0x7bd84a, rayon: 1.4 }); O.eclat(s.x, 23.4, s.z, [0x7bd84a, 0x5e7348, 0xffffff], 26); O.toast('🧟 C\'est un zombie déguisé ! Il s\'enfuit : rattrape-le !', '#ff8a6a', true); n.dire('Zut ! Vous ne m\'attraperez JAMAIS ! Enfin j\'espère !', 3); b.n.forEach(function (q) { if (q !== n) { q.s.pose = 'p'; } });
  }
  function fuir(dt) {
    var q = V.fuite, s = q.s, p = G.player.pos, W = O.W, dx = s.x - p.x, dz = s.z - p.z, d = hyp(dx, dz), c = q.b.c; q.t += dt; q.pause -= dt; q.aT -= dt; V.act = 0;
    if (d > 90) { lacher(); return; }
    if (d < 2.1 && abs(s.y - p.y) < 3 && q.t > .8) { attraper(); return; }
    if (q.pause > 0) { s.v = 0; s.pose = 'z'; } else {
      if (q.pause < -2.6) { q.pause = q.t > 14 ? 1.3 : .8; O.eclat(s.x, s.y + .3, s.z, [0xffffff, 0xc8a878], 8); return; }
      if (q.aT <= 0) { q.aT = .5; var best = -1e9; for (var i = 0; i < 16; i++) { var a = i / 16 * PI * 2, ok = 1, y = s.y, r; for (r = 1; r <= 4; r++) { var X = s.x + cos(a) * r, Z = s.z + sin(a) * r, h = O.sol(X, Z, bas(y) + 2, bas(y) - 3); if (h == null || abs(h - y) > 1 || h < 22 || W.solid(bas(X), bas(h), bas(Z)) || W.solid(bas(X), bas(h) + 1, bas(Z))) { ok = 0; break; } y = h; } if (!ok) continue; var nx = s.x + cos(a) * 4, nz = s.z + sin(a) * 4, sc = hyp(nx - p.x, nz - p.z) - max(0, hyp(nx - c.x, nz - c.z) - 17) * 1.6 + cos(a - q.a) * .8 + L0() * .6; if (sc > best) { best = sc; q.b2 = a; } } if (best > -1e8) q.a = q.b2; else q.pause = .7; }
      var v = q.t > 22 ? 2.6 : 5.2; s.v = v; s.pose = 'm'; s.x += cos(q.a) * v * dt; s.z += sin(q.a) * v * dt; var g = O.sol(s.x, s.z, bas(s.y) + 2, bas(s.y) - 3); if (g != null) s.y += (g - s.y) * min(1, dt * 12); s.yaw += L.angle(Math.atan2(-cos(q.a), -sin(q.a)) - s.yaw) * min(1, dt * 9);
    }
    q.n.x = s.x; q.n.y = s.y; q.n.z = s.z; q.n.m.position.set(s.x, s.y, s.z);
  }
  function retour(q) { var s = q.s; s.x = q.x0; s.y = 22; s.z = q.z0; s.yaw = s.yaw0; s.v = 0; s.pose = 'g'; s.occupe = 0; q.n.x = s.x; q.n.y = 22; q.n.z = s.z; q.n.m.position.set(s.x, 22, s.z); q.b.n.forEach(function (n) { if (n.s.pose === 'p') n.s.pose = 'g'; }); V.fuite = null; habiller(q.b); }
  function lacher() { var q = V.fuite; retour(q); T('🧟 Il t\'a semé... et il est revenu à son poste, l\'air de rien !', '#ffd0a0'); }
  function attraper() {
    var q = V.fuite, b = q.b, s = S(), x = q.s.x, y = q.s.y, z = q.s.z; O.eclat(x, y + 1, z, [0x7bd84a, 0xffffff, 0xffd34d], 40); fx('voile', [x, y + 1, z], { couleur: 0xffffff, rayon: 2 }); O.son('correct'); retour(q);
    if (b.hasard != null) { b.hasard = null; s.chasses = (s.chasses || 0) + 1; habiller(b); O.bravo({ title: '🧟 ATTRAPÉ !', text: 'Faux soldats démasqués : ' + s.chasses, color: '#7bd84a' }, 80, 'Faux soldat'); return; }
    if (s.ch !== b.ch) return; if (s.f.indexOf(b.ch) < 0) s.f.push(b.ch); V.gagne = b; gagner(b);
  }
  function gagner(b) {
    var n = b.ch; if (S().ch > n) return;
    film('piece' + n, [gros(b.nc, { t: 4.4, qui: b.chef, txt: b.bravo })].concat(n === 3 ? [gros(b.nc, { cote: -1, t: 4, qui: b.chef, txt: 'La radio est réparée ! Écoute... « Dodo, tout le monde... » Il faut trouver d\'où vient cette voix !' })] : []), function () {
      if (!aller(n + 1)) return; O.bravo({ title: '📻 MORCEAU DE RADIO ' + n + ' / 3', text: n < 3 ? 'Prochain arrêt : ' + HALTES[prochaine()].nom : 'Va à la Station Radar pour trouver d\'où vient la voix', sub: b.chef + ' peut t\'y emmener', color: '#ffd34d' }, 60, 'Les faux ordres');
    });
  }

  // ================= les chefs des bases =================
  function parlerCommandante(n) {
    var s = S(), c = s.ch; V.act = 0;
    if (c < 1) return film('debut', [
      gros(n, { t: 4.2, qui: 'Commandante Ancrage', txt: 'Te voilà ! C\'est la catastrophe. Regarde mes navires : ils font TOUS la sieste !' }),
      { a: [-205, 34, -440], b: [-214, 31, -436], c: [-240, 25, -424], t: 4.4, qui: 'Commandante Ancrage', txt: 'Ce matin, à la radio, la voix de l\'Amirale a dit : « Dodo, tout le monde ! » Mais l\'Amirale ronfle encore dans son lit.' },
      { a: [-358, 27, -371], b: [-356, 25, -374], c: [-350, 23, -384], t: 4, qui: 'Commandante Ancrage', txt: 'Quelqu\'un imite sa voix ! Et il a envoyé de FAUX soldats garder nos barrages...' },
      gros(n, { cote: -1, t: 4, qui: 'Commandante Ancrage', txt: 'Démasque-les. Le vrai mot de passe, c\'est : « Le phare ne dort jamais ». File au Barrage de la Baie !' })], function () { if (aller(1)) O.popup({ title: '📻 LES FAUX ORDRES', text: 'Démasque le faux soldat du Barrage de la Baie', sub: 'C\'est tout près : sors de la base et suis la route à gauche', color: '#7fe0ff' }); });
    if (c < 4) return n.dire('Il reste ' + (4 - c) + (4 - c > 1 ? ' faux soldats' : ' faux soldat') + ' à démasquer. Maintenant : ' + HALTES[prochaine()].nom + '. Hélice peut t\'y emmener !');
    if (c === 4) return n.dire('La voix vient de quelque part... Va à la Station Radar, la Lieutenante Parabole entend tout. Même les fourmis.');
    if (c === 5) return n.dire('Prends la vedette La Guêpe, au bout du quai nord. Approche-toi des navires endormis et crie-leur le VRAI mot de passe !');
    if (c === 6) return n.dire('Le navire fantôme est cerné ! Casse ses haut-parleurs avec le canon de La Guêpe !');
    if (c === 7) return fete();
    n.dire(['Tous les navires sont à toi : vedette, barge, patrouilleur, corvette et sous-marin. Ramène-les entiers !', 'Coco est la meilleure radio de la flotte. Il raconte aussi la météo. Et des blagues.', 'Les zombies se déguisent encore aux barrages. Passe y jeter un œil de temps en temps !'][(n.k = (n.k || 0) + 1) % 3]);
  }
  function parlerParabole(n) {
    var s = S(); V.act = 0; if (s.ch < 4) return n.dire('Chuuut ! J\'écoute. ... Rien. C\'est ça qui est louche : une radio, normalement, ça grésille.');
    if (s.ch > 4) return n.dire('Mes oreilles sont grandes ouvertes. Enfin, surtout celle de 10 mètres.');
    n.dire('La voix change de place tout le temps ! Viens sous la parabole : quand l\'aiguille passe dans le VERT, attrape le signal. Trois fois !', 10); V.radar = 1;
  }
  function entrainer(n) {
    var s = S(); if (V.tir) return n.dire('Concentre-toi ! Il reste des cibles !'); n.dire('Huit zombies en carton, trente-cinq secondes. Ton record : ' + (s.tir || 0) + ' sur 8. PRÊT ? FEU !', 4); V.tir = { t: 36, n: 0, L: [] };
    [[418, -822], [424, -803], [446, -808], [450, -817], [441, -817], [428, -806], [459, -806], [416, -806]].forEach(function (q, i) { var g = new K.Group(), b = F.Tas(); b.box('mat', .9, 1.3, .08, 0, 1.25, 0, 0x7bb84a, 0, 0, 0, .1); b.box('mat', .62, .6, .1, 0, 2.15, 0, 0x8fd05a, 0, 0, 0, .1); [-.14, .14].forEach(function (x) { b.boule('mat', .07, .09, .04, x, 2.2, -.06, 0x1a1a1a, 8); }); b.tore('mat', .3, .04, 0, 1.25, -.06, 0xd23b3b, 0, 0, 0, 18, 5); b.boule('mat', .09, .09, .03, 0, 1.25, -.06, 0xd23b3b, 8); b.box('bois', .1, .7, .1, 0, .35, 0, 0x8a5c32); F.fin(b, g); var e = O.ennemi({ type: 'cible', nom: 'Zombie en carton', hp: 1, w: 1.1, h: 2.5, aggro: 0, modele: g, x: q[0], y: 22, z: q[1], update: function (e, dt) { e.model.rotation.y = Math.atan2(-(G.player.pos.x - e.pos.x), -(G.player.pos.z - e.pos.z)) + sin(e.t * 2 + i) * .2; if (i % 2) e.pos.x = q[0] + sin(e.t * 1.3 + i) * 1.6; }, mort: function () { if (V.tir) { V.tir.n++; O.son('correct', { pitch: 1 + V.tir.n * .06 }); } } }); V.tir.L.push(e); });
  }
  function finTir() { var s = S(), q = V.tir, b = q.n > (s.tir || 0); V.tir = null; O.bandeau(''); q.L.forEach(function (e) { if (!e.dead) e.die(true); }); var prime = b ? (q.n - (s.tir || 0)) * 15 : 5; if (b) s.tir = q.n; O.bravo({ title: q.n === 8 ? '🎯 TIR PARFAIT !' : '🎯 ' + q.n + ' CIBLES SUR 8', text: b ? 'Nouveau record !' : 'Ton record reste ' + s.tir + ' sur 8', color: '#ffd34d' }, prime, 'Entraînement du Scorpion'); }

  // ================= le radar : une aiguille, une zone verte, un seul bouton =================
  var DITS = ['« ...dodo... »', '« ...tout le monde... à la sieste... c\'est un ordre... croâ ! »', '« ...ici, dans la brume de la baie... personne ne me trouvera... croâ ! »'];
  function dom() {
    if (DOM) return DOM; var st = document.createElement('style'); st.textContent = '.mc-cine-on #fl-but,.mc-cine-on #fl-jeu,.mc-ailleurs #fl-but{display:none!important}#fl-but{position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:6;background:rgba(8,24,44,.85);color:#fff;border:3px solid #7fe0ff;border-radius:14px;padding:5px 14px;font:800 16px var(--text,system-ui);pointer-events:none;display:none;max-width:min(560px,60vw);text-align:center}#fl-but i{display:inline-block;font-style:normal;color:#7fe0ff;margin-right:8px}#fl-but small{opacity:.85;margin-left:8px}.touch #fl-but{font-size:12.5px;padding:3px 10px;left:60%;max-width:min(50vw,420px)}#fl-jeu{position:fixed;left:50%;bottom:170px;transform:translateX(-50%);z-index:7;width:min(440px,62vw);background:rgba(8,24,44,.9);border:3px solid #7fe0ff;border-radius:16px;padding:10px 14px;color:#fff;font:800 15px var(--text,system-ui);text-align:center;pointer-events:none;display:none}.touch #fl-jeu{bottom:auto;top:64px}#fl-jeu .b{position:relative;height:26px;margin-top:7px;border-radius:9px;background:repeating-linear-gradient(90deg,#143250 0 18px,#183b5e 18px 36px);overflow:hidden}#fl-jeu .v{position:absolute;top:0;bottom:0;background:#4fd866;border-radius:7px}#fl-jeu .a{position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;background:#fff;border-radius:3px;box-shadow:0 0 8px #fff}'; document.head.appendChild(st);
    function mk(id) { var d = document.createElement('div'); d.id = id; document.body.appendChild(d); return d; } DOM = { but: mk('fl-but'), jeu: mk('fl-jeu') }; DOM.jeu.innerHTML = '<div class="t"></div><div class="b"><div class="v"></div><div class="a"></div></div>'; DOM.v = DOM.jeu.querySelector('.v'); DOM.a = DOM.jeu.querySelector('.a'); DOM.t = DOM.jeu.querySelector('.t'); return DOM;
  }
  function radar(dt) {
    var s = S(), l = L.LIEUX.radar, p = G.player.pos, pres = s.ch === 4 && s.ant < 3 && hyp(p.x + 554, p.z + 1062) < 8 && !G.player.vehicle && O.I.mode === 'playing', R = L.parabole, q = V.sig || (V.sig = { t: 0, z: .7 }); DOM.jeu.style.display = pres ? 'block' : 'none';
    if (!pres) { if (R && L.sites.length) R.userData.tete.rotation.y += dt * .35; return; }
    V.act = 0; q.t += dt * (.62 + s.ant * .16); var k = .5 - .5 * cos(q.t * 2), w = .2 - s.ant * .025, z = q.z; DOM.v.style.left = (z - w / 2) * 100 + '%'; DOM.v.style.width = w * 100 + '%'; DOM.a.style.left = k * 100 + '%'; DOM.t.textContent = '📡 Attrape le signal dans le vert : ' + s.ant + ' / 3'; R.userData.tete.rotation.y = -1.4 + k * 2.8;
    if (O.pressE('attraper le signal 📡')) { if (abs(k - z) < w / 2 + .025) { s.ant++; O.son('correct', { pitch: .9 + s.ant * .15 }); fx('onde', [-554, 33, -1062], { couleur: 0x7fe0ff, rayon: 16 }); q.z = s.ant === 1 ? .28 : .5; O.toast('📻 ' + DITS[s.ant - 1], '#7fe0ff', true); O.sauver(); if (s.ant >= 3) trouver(); } else { O.son('wrong'); O.toast('📻 Krrrrr... Attends que l\'aiguille passe dans le vert', '#ffd0a0'); } }
  }
  function trouver() {
    if (V.trouve) return; V.trouve = 1; fantome(true);
    film('radar', [{ a: [-536, 33, -1046], b: [-540, 32, -1050], c: [-554, 34, -1062], t: 3.4, qui: 'Lieutenante Parabole', txt: 'JE L\'AI ! La voix vient de la baie, juste en face de la Base navale !' },
      { a: [-172, 30, -520], b: [-156, 27, -532], c: [GH.x, 28, GH.z], t: 4.6, titre: { titre: 'LE CHUCHOTEUR', texte: 'Un navire fantôme, caché dans la brume', couleur: '#9fe8ff' }, debut: function () { fx('voile', [GH.x, 24, GH.z], { couleur: 0xdfeaf2, rayon: 22 }); } },
      gros(P.par, { t: 3.8, qui: 'Lieutenante Parabole', txt: 'Seul, tu n\'y arriveras pas. Prends La Guêpe et réveille nos navires qui dorment dans la baie !' })], function () { V.trouve = 0; if (aller(5)) O.bravo({ title: '📡 SIGNAL TROUVÉ', text: 'Retourne à la Base navale et monte dans la vedette La Guêpe', sub: 'Le Pilote Hélice peut t\'y emmener', color: '#7fe0ff' }, 80, 'Les faux ordres'); });
  }

  // ================= la baie : les dormeurs et le navire fantôme =================
  var GH = { x: -110, z: -565 }, DORT = [['patrouilleur', 'Le Cormoran', -196, -520, .9, 'Hein ? Quoi ? Le phare ne dort... Oh non, on a ronflé !'], ['barge', 'Le Gros Pingouin', -66, -474, -1.6, 'Le VRAI mot de passe ! Debout là-dedans, et remettez vos chaussettes !'], ['corvette', 'La Dorade', -168, -634, 2.4, 'On dormait si bien... Moteurs ! Canons ! Et un café !']];
  function dormeurs() {
    V.D = DORT.map(function (d, i) { var n = L.navire(d[0], d[1], [[d[2], d[3]]], 0, { yaw: d[4], dort: 1, cache: 1 }); n.face = null; n.dit = d[5]; n.zzz = [0, 1, 2].map(function (k) { var l = K.label('Z', '#bfe8ff', .9 + k * .5); O.racine.add(l); l.visible = false; return l; }); n.k = 0; return n; });
    V.G = L.navire('fantome', 'Le Chuchoteur', [[GH.x, GH.z]], 0, { yaw: .6, dort: 1, cache: 1, tenue: 'faux' }); V.HP = []; V.coco = F.perroquet(); V.coco.visible = false; O.racine.add(V.coco);
  }
  function rondeDe(i, r) { var l = []; for (var k = 0; k < 10; k++) { var a = (k + i * 3.3) / 10 * PI * 2; l.push([GH.x + cos(a) * r, GH.z + sin(a) * r]); } return l; }
  function fantome(v) { if (V.G) V.G.cache = !v; }
  function surG(u, w) { var c = cos(.6), s = sin(.6); return [GH.x + c * u + s * w, GH.z - s * u + c * w]; }
  var PLACES = [[0, 6.2, -11], [-2, 4.6, 3], [1.6, 7.2, 10]];
  function hautParleurs() {
    var s = S(); if (V.HP.length || s.ch !== 6) return; PLACES.forEach(function (q, i) {
      if (s.hp.indexOf(i) >= 0) { V.HP.push(null); return; } var g = F.hautParleur(), p = surG(q[0], q[2]); g.scale.setScalar(1.7); g.userData.mats = []; var e = O.ennemi({ type: 'hautparleur', nom: 'Haut-parleur', hp: 190, w: 3.4, h: 5.6, aggro: 0, echelle: 1.7, modele: g, x: p[0], y: MER + q[1] - 2.2, z: p[1], update: function (e, dt) {
        var P0 = G.player.pos, a = Math.atan2(-(P0.x - e.pos.x), -(P0.z - e.pos.z)); e.model.rotation.y += L.angle(a - e.model.rotation.y) * min(1, dt * 2); var d = hyp(P0.x - e.pos.x, P0.z - e.pos.z); e.cd -= dt; if (e.cd <= 0 && d < 85) { e.cd = 4.5 + i * .7; fx('onde', [e.pos.x, e.pos.y + 3, e.pos.z], { couleur: 0xff9ad0, rayon: 30 }); O.son('bell', { pitch: .5, vol: .6 }); if (V.ditT < O.t) { V.ditT = O.t + 9; O.toast('📢 « ' + ['Dodooo !', 'Rangez vos canons, croâ !', 'Laissez-moi tranquille !', 'Il n\'y a personne ici !'][bas(L0() * 4)] + ' »', '#ff9ad0'); } var v = G.player.vehicle; if (v && v.vel && d < 34) { v.vel.x += (P0.x - e.pos.x) / d * 7; v.vel.z += (P0.z - e.pos.z) / d * 7; G.effects.addShake && G.effects.addShake(.25); } } },
        mort: function (e) { var s = S(); G.effects.explosion && G.effects.explosion(new K.V3(e.pos.x, e.pos.y + 3, e.pos.z), 4); if (s.hp.indexOf(i) < 0) s.hp.push(i); V.act = 0; O.sauver(); O.toast('📢 Haut-parleur cassé ! ' + s.hp.length + ' / 3', '#ffd34d', true); if (s.hp.length >= 3) coco(); } }); V.HP.push(e); });
  }
  function coco() {
    if (V.film7) return; V.film7 = 1; var p = surG(0, -5), y = MER + 4.4, k = V.coco; k.position.set(p[0], y, p[1]); k.rotation.y = .6; k.scale.setScalar(1);
    film('coco', [{ a: [GH.x - 26, 32, GH.z + 20], b: [GH.x - 14, 29, GH.z + 8], c: [p[0], y + .6, p[1]], t: 3.2, txt: 'Le silence. Puis... un tout petit bruit de plumes.', debut: function () { k.visible = true; } },
      { a: [surG(-1.6, -9)[0], y + 1.3, surG(-1.6, -9)[1]], b: [surG(-.9, -8)[0], y + 1.1, surG(-.9, -8)[1]], c: [p[0], y + .85, p[1]], f: 46, t: 4.2, qui: 'Coco', txt: 'Croâ... Ne tirez plus. C\'est moi, la voix. Je m\'appelle Coco.' },
      { a: [surG(.9, -8)[0], y + 1, surG(.9, -8)[1]], b: [surG(.6, -7.4)[0], y + .9, surG(.6, -7.4)[1]], c: [p[0], y + .85, p[1]], f: 44, t: 5, qui: 'Coco', txt: 'Mon capitaine est parti il y a longtemps. Depuis, j\'appelle à la radio... et personne ne me répond jamais.' },
      { a: [surG(-3, -12)[0], y + 2.2, surG(-3, -12)[1]], b: [surG(-2, -10)[0], y + 1.6, surG(-2, -10)[1]], c: [p[0], y + .85, p[1]], t: 4.6, qui: 'Coco', txt: 'Alors j\'ai pris la voix de l\'Amirale. Là, tout le monde m\'a écouté ! Je voulais juste... des copains.' }], function () { V.film7 = 0; if (aller(7)) O.bravo({ title: '🦜 LA VOIX, C\'ÉTAIT COCO', text: 'Il vient avec toi : ramène-le à la Commandante Ancrage', sub: 'Il a promis de ne plus imiter personne. Enfin, presque.', color: '#7bd84a' }, 120, 'Les faux ordres'); });
  }
  function fete() {
    if (V.fetee) return; V.fetee = 1; var n = P.cmd; G.player.pos.set(-286.4, 22.05, -458); G.player.yaw = PI; var k = V.coco; L.fete = 1; (L.defile || []).forEach(function (s, i) { s.x = -288 + (i % 4) * 1.6; s.z = -446 + bas(i / 4) * 1.6; s.yaw = PI; s.v = 0; s.pose = 's'; }); k.scale.setScalar(.9); k.position.set(n.x + 1, 22, n.z - .4); k.rotation.y = 0; k.visible = true;
    film('fete', [{ a: [-281.6, 24.2, -457], b: [-283, 23.8, -455.6], c: [-285.4, 23.2, -452], heros: false, t: 4.6, qui: 'Commandante Ancrage', txt: 'Un perroquet ! Tu as endormi toute ma flotte, et moi je n\'ai même pas pu faire ma sieste.' },
      { a: [-283.6, 23.2, -455], b: [-284, 23, -454.4], c: [-285, 22.6, -452.4], f: 44, heros: false, t: 3.6, qui: 'Coco', txt: 'Pardon, croâ. Vous allez me mettre en cage ?' },
      { a: [-284.6, 24, -455.8], b: [-284.9, 23.8, -455], c: [-285.8, 23.3, -452], heros: false, t: 4.8, qui: 'Commandante Ancrage', txt: 'En cage ? Avec une voix pareille ? Coco, tu es la nouvelle RADIO de la flotte. Et on te répondra. Toujours.' },
      { a: [-296, 27, -462], b: [-292, 30, -466], c: [-284, 23, -447], t: 4.8, titre: { titre: 'LE PHARE NE DORT JAMAIS', texte: 'Tous les navires de la base sont à toi', couleur: '#ffd34d' }, debut: function () { fx('feux', [-284, 34, -440], { duree: 4 }); fx('confettis', [-286, 24, -450], { rayon: 12 }); L.corne && L.corne(.5); (L.defile || []).forEach(function (s) { s.pose = 'danse'; }); } }], function () { L.fete = 0; V.fetee = 0; (L.defile || []).forEach(function (s) { s.pose = 'm'; }); if (aller(8)) { O.bravo({ title: '⚓ HÉROS DE LA FLOTTE', text: 'Patrouilleur, corvette et sous-marin : prends celui que tu veux, quand tu veux', sub: 'Et surveille les barrages : les zombies adorent se déguiser', color: '#ffd34d' }, 400, 'Les faux ordres'); O.medaille('flotte', 'Héros de la flotte', '⚓', 'Tu as démasqué la fausse voix de la radio.'); } });
  }

  // ================= la carte du jeu (carte.js) : nos lieux et nos quêtes =================
  (window.MCCarteAjouts = window.MCCarteAjouts || []).push(function (C) {
    var X = L.LIEUX; ['navale', 'radar', 'desert', 'b1', 'b2', 'b3', 'b4'].forEach(function (k) { var l = X[k]; C.lieu({ id: l.id, ico: l.ico, nom: l.nom, x: k === 'navale' ? -290 : l.x, z: l.z, y: l.h, genre: l.barrage ? 'service' : 'lieu', etage: 'bas', r: l.barrage ? 20 : 45, si: function () { return true; } }); });
    C.quete({ id: 'faux-ordres', ico: '📻', nom: 'Les faux ordres', gain: '5 navires et 800 pièces', etat: function () { var c = L.M.s ? S().ch : 0; return c >= 8 ? 3 : c ? 2 : 1; }, quoi: function () { var q = O && cible(); return q ? q.t : 'Parle à la Commandante Ancrage, à la Base navale'; }, ou: function () { var q = O && cible(); return q ? { x: q.x, z: q.z, y: 22 } : { x: -286, z: -452, y: 22 }; }, combien: function () { return min(8, S().ch) + ' / 8'; } });
    C.quete({ id: 'tir-scorpion', ico: '🎯', nom: "L'entraînement du Scorpion", gain: '120 pièces', etat: function () { var t = L.M.s && S().tir || 0; return t >= 8 ? 3 : t ? 2 : 1; }, quoi: function () { return 'Touche les 8 zombies en carton : parle au Capitaine Dromadaire'; }, ou: function () { return { x: 433, z: -807, y: 22 }; }, combien: function () { return (S().tir || 0) + ' / 8'; } });
  });

  // ================= le module appelle ceci =================
  MI.init = function (o) {
    O = o; K = o.K; G = o.game; V.ditT = 0; V.D = null; V.dem = {}; V.fuite = null; V.film7 = V.fetee = V.trouve = 0; V.lies = []; dom(); soldats(); dormeurs();
    P.cmd = chef({ id: 'fl-cmd', nom: 'Commandante Ancrage', ico: '⚓', col: '#1c2f57', pitch: 1.1, tenue: 'ancrage', x: -286, y: 22, z: -452, yaw: PI, parler: parlerCommandante, marque: function () { var c = S().ch; return c < 1 || c === 7 ? '!' : null; } });
    P.par = chef({ id: 'fl-par', nom: 'Lieutenante Parabole', ico: '📡', col: '#2a6a8a', pitch: 1.35, tenue: 'parabole', x: -546, y: 27, z: -1060, yaw: -2, parler: parlerParabole, marque: function () { return S().ch === 4 && !V.radar ? '!' : null; } });
    P.dro = chef({ id: 'fl-dro', nom: 'Capitaine Dromadaire', ico: '🐫', col: '#9a7432', pitch: .6, tenue: 'dromadaire', x: 433, y: 22, z: -807, yaw: PI / 2, parler: entrainer, marque: function () { return S().tir ? null : '?'; } });
    [['navale', -280, 22, -474], ['radar', -548, 27, -1034], ['desert', 451, 22, -818]].forEach(function (q, i) { P['hel' + i] = chef({ id: 'fl-hel' + i, nom: ['Pilote Hélice', 'Pilote Rotor', 'Pilote Turbine'][i], ico: '🚁', col: '#c85a2a', pitch: [1.4, .9, 1.2][i], tenue: ['helice', 'rotor', 'turbine'][i], x: q[1], y: q[2], z: q[3], yaw: 2.6, parler: function (n) { conduire(n, q[0]); } }); });
    MI.sync(O);
  };
  MI.sync = function () {
    var s = S(), c = s.ch; if (!V.D) return; Object.keys(BAR).forEach(function (k) { if (BAR[k].n) habiller(BAR[k]); }); fantome(c === 5 || c === 6);
    V.D.forEach(function (n, i) { var ev = s.ordres.indexOf(i) >= 0 || c > 5; n.cache = c < 5; if (ev && n.dort) { n.dort = 0; n.vMax = n.id === 'barge' ? 4.5 : 6; n.pts = rondeDe(i, 62 + i * 9); var b = 1e9; n.pts.forEach(function (p, j) { var d = hyp(p[0] - n.x, p[1] - n.z); if (d < b) { b = d; n.i = j + 1; } }); } });
    if (c === 6) hautParleurs(); else if (V.HP.length) { V.HP.forEach(function (e) { if (e && !e.dead) e.die(true); }); V.HP = []; } if (V.HP.length) s.hp.forEach(function (i) { var e = V.HP[i]; if (e && !e.dead) e.die(true); });
    if (c >= 8 && !V.fetee) { V.coco.visible = true; V.coco.scale.setScalar(.9); V.coco.position.set(-284.6, 22, -452.4); V.coco.rotation.y = 0; }
  };
  function cible() {   // où aller maintenant
    var s = S(), c = s.ch, v = G.player.vehicle, b; if (V.fuite) return { x: V.fuite.s.x, z: V.fuite.s.z, t: '🧟 Rattrape le faux soldat !' };
    if (c >= 1 && c <= 3) { b = BAR['b' + c]; return { x: b.c.x, z: b.c.z, t: '🚧 ' + b.but, l: b.c.nom }; } if (c === 4) return { x: -554, z: -1062, t: '📡 Attrape le signal sous la grande parabole', l: 'Station Radar' };
    if (c === 5) { var g = L.navires.vedette; if (!v || !v.fl) return { x: g.pos.x, z: g.pos.z, t: '🚤 Monte dans la vedette La Guêpe' }; var m = null, bd = 1e9; V.D.forEach(function (n, i) { if (s.ordres.indexOf(i) >= 0) return; var d = O.dist(n.x, n.z); if (d < bd) { bd = d; m = n; } }); return m && { x: m.x, z: m.z, t: '😴 Réveille ' + m.nom + ' : approche-toi (' + s.ordres.length + ' / 3)' }; }
    if (c === 6) return { x: GH.x, z: GH.z, t: v && v.fl ? '📢 Casse les haut-parleurs au canon : ' + s.hp.length + ' / 3' : '🚤 Reprends un navire à canon' }; if (c === 7) return { x: -286, z: -452, t: '🦜 Ramène Coco à la Commandante Ancrage' }; return null;
  }
  MI.cible = cible;
  MI.maj = function (dt) {
    var s = S(), c = s.ch, p = G.player.pos, I = O.I, jeu = I.mode === 'playing' && I.world === 'iles', D = dom(), i, k; V.act += dt; if (I.world !== 'iles') { D.but.style.display = D.jeu.style.display = 'none'; return; }
    if (V.fuite && jeu) fuir(dt); radar(dt);
    V.lies.forEach(function (n) { var q = n.s; if (q.occupe || q.cible) return; q.yaw = n.m.rotation.y; if (n.talkT > 0) { if (q.pose === 'g' || q.pose === 'n') { q.av = q.pose; q.pose = 'p'; } } else if (q.pose === 'p' && q.av && !V.fuite) { q.pose = q.av; q.av = null; } });
    if (c < 1 && !V.appel && hyp(p.x + 300, p.z + 455) < 95) { V.appel = 1; T('⚓ La Base navale ! La Commandante Ancrage a besoin de toi', '#7fe0ff'); }
    if (c === 4 && s.ant >= 3 && jeu) trouver(); if (c === 6 && s.hp.length >= 3 && jeu) coco(); if (c >= 1 && c <= 3 && s.f.indexOf(c) >= 0 && jeu && !V.fuite) { if ((V.gT = (V.gT || 0) + dt) > 3) { V.gT = 0; gagner(BAR['b' + c]); } } else V.gT = 0;
    if (c >= 5 && V.D) V.D.forEach(function (n, i) {
      var d = n.dist || 1e9; n.zzz.forEach(function (l, j) { l.visible = !!n.dort && d < 200 && !n.cache; if (l.visible) { var q = (O.t * .35 + j / 3) % 1; l.position.set(n.x + sin(O.t + j) * 1.2 + q * 3, MER + 9 + q * 8, n.z); } }); if (!n.dort || c !== 5) return;
      var v = G.player.vehicle, u = L.angle(n.yaw), cx = cos(u), sx = sin(u), X = p.x - n.x, Z = p.z - n.z, w = abs(sx * X + cx * Z), h = abs(cx * X - sx * Z), dc = hyp(max(0, w - n.d.L / 2), max(0, h - 4)); if (v && dc < 15 && jeu) { n.k += dt; if (n.k > .3 && !n.cri) { n.cri = 1; O.toast('📣 « LE PHARE NE DORT JAMAIS ! »', '#ffd34d', true); } if (n.k > 1.8) { if (s.ordres.indexOf(i) < 0) s.ordres.push(i); V.act = 0; n.crew.forEach(function (q) { q.salut = 6; }); L.corne(.6); fx('confettis', [n.x, MER + 10, n.z], { rayon: 8 }); O.toast('⚓ ' + n.nom + ' : « ' + n.dit + ' »', '#7fe0ff', true); L.M.sync(O); O.sauver(); } } else { n.k = 0; n.cri = 0; }
    });
    if (c === 5 && s.ordres.length >= 3 && jeu && !V.att6) { V.att6 = 1; G.later(2.4, function () { film('assaut', [{ a: [GH.x - 70, 40, GH.z + 52], b: [GH.x - 50, 34, GH.z + 38], c: [GH.x, 26, GH.z], t: 4, txt: 'La flotte est réveillée ! Elle entoure le navire fantôme.' }, { a: [GH.x - 15, 30, GH.z + 15], b: [GH.x - 12, 29, GH.z + 11], c: [surG(0, 0)[0], 28, surG(0, 0)[1]], t: 3.8, qui: 'La voix', txt: 'Croâ ! Euh... ici l\'AMIRALE ! Demi-tour ! Au lit ! Et brossez-vous les dents !' }], function () { V.att6 = 0; if (aller(6)) O.popup({ title: '📢 CASSE LES HAUT-PARLEURS', text: 'Vise les trois grands haut-parleurs du Chuchoteur', sub: G.touch ? 'Bouton de tir = canon' : 'Clic gauche = canon', color: '#ff9ad0' }); }); }); }
    if (c === 6 && V.D) { V.feuT = (V.feuT || 3) - dt; if (V.feuT < 0 && O.dist(GH.x, GH.z) < 170) { V.feuT = 2.5 + L0() * 2; var n = V.D[bas(L0() * 3)]; if (n && n.g.visible) { var e = new K.V3(n.x, MER + 7, n.z); G.effects.puff && G.effects.puff(e, { n: 3, color: 0xfff0c0, size: 1, grow: 2, life: .5, rise: .6, spread: .5, alpha: .8 }); O.son('shot', { pitch: .5, vol: .3 }); O.eclat(GH.x + (L0() - .5) * 30, MER + .5, GH.z + (L0() - .5) * 30, [0xffffff, 0xbfe8ff], 20); } } }
    if (V.coco && V.coco.visible) { var q = V.coco; if (c === 7 && !V.film7 && !V.fetee) { q.scale.setScalar(.8); var y = G.player.yaw; q.position.set(p.x + cos(y) * .9, p.y + 1.5 + sin(O.t * 5) * .12, p.z - sin(y) * .9); q.rotation.y = y; } q.visible = c >= 7 || V.film7; if (c >= 8 && !V.fetee) q.position.y = 22 + abs(sin(O.t * 3)) * .08; } else if (c === 7 && V.coco) V.coco.visible = true;
    // l'entraînement au tir
    if (V.tir && jeu) { V.tir.t -= dt; O.bandeau('🎯 ' + V.tir.n + ' / 8 · ' + max(0, Math.ceil(V.tir.t)) + ' s'); if (V.tir.t <= 0 || V.tir.n >= 8 || hyp(p.x - 436, p.z + 812) > 60) finTir(); }
    // jeu libre : un faux soldat se glisse parfois dans un barrage
    if (c >= 8 && !V.fuite) for (k in BAR) { var b = BAR[k], d = b.site.d; if (d > 130) { b.hasardT = b.hasardT == null ? 0 : b.hasardT; if (b.hasard != null) { b.hasard = null; habiller(b); } b.loin = 1; } else if (b.loin && d < 110) { b.loin = 0; if (O.t > (b.proch || 0) && L0() < .6) { b.proch = O.t + 240; b.hasard = bas(L0() * 4); b.mode = L0() < .5 ? 'b2' : 'b3'; habiller(b); b.dit1 = 0; } } if (b.hasard != null && d < 20 && !b.dit1) { b.dit1 = 1; T('🤨 Un de ces soldats a l\'air bizarre...', '#ffd0a0'); } }
    // où aller : une ligne en haut de l'écran
    var C = window.MCCine, e2 = C && C.etat && C.etat(), b2 = jeu && !(e2 && e2.plan != null) && !(OC.navire && (OC.navire.mer || OC.navire.but && OC.navire.dedans && OC.navire.dedans())) ? cible() : null, d2 = b2 ? O.dist(b2.x, b2.z) : 0;
    if (!b2 || (V.act > 240 && d2 > 260)) { D.but.style.display = 'none'; return; } D.but.style.display = 'block'; V.hT = (V.hT || 0) - dt; if (V.hT > 0) return; V.hT = .12; var cam = G.camera, f = new K.V3(); cam.getWorldDirection(f); var a = Math.atan2(b2.x - p.x, -(b2.z - p.z)) - Math.atan2(f.x, -f.z), deg = rond(a * 180 / PI);
    var h = '<i style="transform:rotate(' + deg + 'deg)">⬆</i>' + b2.t + (d2 > 12 ? '<small>' + (b2.l && d2 > 60 ? b2.l + ' · ' : '') + rond(d2) + ' m</small>' : ''); if (h !== V.html) { V.html = h; D.but.innerHTML = h; }
  };
})();
