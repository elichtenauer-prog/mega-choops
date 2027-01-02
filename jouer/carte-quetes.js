/* MEGA CHOOPS - La carte : LE CATALOGUE des lieux et des quêtes annexes (carte-quetes.js)
   L'affichage est dans carte.js. Ici on LIT seulement l'avancement des autres modules : rien n'est modifié, rien n'est sauvé.
   Pas ici : la mission principale et les portes des autres mondes (carte.js les connaît déjà).
   Règle d'or : ce qui est fermé pour l'instant n'est pas montré (si: pour un lieu, etat 0 pour une quête).
   Les positions viennent du jeu quand il les donne (personnages, objets) ; les nombres écrits ici servent de secours. */
(window.MCCarteAjouts = window.MCCarteAjouts || []).push(function (C) {
  'use strict';
  var OC = window.MCOcean || {}, VIDE = {}, RAD = Math.PI / 180, hyp = Math.hypot;

  // ---------- petits outils ----------
  function s(id) { return C.etat(id) || VIDE; }
  function nb(o) { var n = 0, k; if (o) for (k in o) if (o[k]) n++; return n; }              // combien de cases cochées (objet ou liste de 0 et de 1)
  function lg(l) { return l && l.length || 0; }
  function a(l, v) { return !!l && l.indexOf(v) >= 0; }
  function p3(x, z, y) { return { x: x, z: z, y: y == null ? 22 : y }; }
  function joueur() { var p = C.game && C.game.player; return p ? p.vehicle && p.vehicle.pos || p.pos : VIDE; }
  function quete() { return C.I && C.I.quest || VIDE; }
  function outil(id) { var O = C.O; return !!(O && O.s && O.s.eq && O.s.eq[id]); }            // masque, palmes...
  function relique(id) { var O = C.O; return !!(O && O.s && O.s.rel && O.s.rel[id]); }
  // un personnage de l'océan et des terres, par son identifiant (on garde sa fiche : il peut bouger)
  var FICHES = {};
  function qui(id, x, z, y) {
    var n = FICHES[id], L = C.O && C.O.pnjs, i;
    if (!n && L) for (i = 0; i < L.length; i++) if (L[i].id === id) { n = FICHES[id] = L[i]; break; }
    return n ? p3(n.x, n.z, n.y) : p3(x, z, y);
  }
  // le plus proche du joueur dans une liste de [x, z, y] ; fait(i) = déjà pris
  function proche(L, fait) {
    var p = joueur(), b = null, dm = 1e9, i, d; for (i = 0; i < L.length; i++) if (!fait(i)) { d = hyp(L[i][0] - (p.x || 0), L[i][1] - (p.z || 0)); if (d < dm) { dm = d; b = L[i]; } }
    return b ? p3(b[0], b[1], b[2]) : null;
  }
  // pareil avec des objets du jeu { x, y, z } (ou des modèles avec .position)
  function procheO(L, fait) {
    var p = joueur(), b = null, dm = 1e9, i, q, d; if (!L) return null;
    for (i = 0; i < L.length; i++) { if (!L[i] || fait(i, L[i])) continue; q = L[i].position || L[i]; d = hyp(q.x - (p.x || 0), q.z - (p.z || 0)); if (d < dm) { dm = d; b = q; } }
    return b ? p3(b.x, b.z, b.y) : null;
  }
  function sur(n, t) { return Math.min(n, t) + ' / ' + t; }
  function et(fini, commence) { return fini ? 3 : commence ? 2 : 1; }
  // une quête ne doit jamais casser la carte : en cas de pépin elle se cache, c'est tout
  function sur0(f, r) { return f && function () { try { var v = f(); return v == null ? r : v; } catch (e) { return r; } }; }
  function Q(q) { q.etat = sur0(q.etat, 0); q.quoi = sur0(q.quoi, ''); q.ou = sur0(q.ou, null); if (q.combien) q.combien = sur0(q.combien, ''); C.quete(q); }
  function L(id, ico, nom, x, z, genre, r, plus) { var l = { id: id, ico: ico, nom: nom, x: x, z: z, genre: genre, r: r }, k; for (k in plus) l[k] = plus[k]; if (l.si) l.si = sur0(l.si, false); C.lieu(l); }

  // =====================================================================================
  //  1. LES LIEUX
  // =====================================================================================
  // ---------- les villes et les villages ----------
  L('ville', '🏙️', 'Grand-Ville', -60, 30, 'ville', 34);
  L('choops', '🏖️', 'Choops-sur-Mer', -310, -265, 'ville', 100);
  L('pres', '🏡', 'Village des Prés', 75, -55, 'village', 24);
  L('lac', '🏡', 'Village du Lac', 60, 70, 'village', 22);
  L('pont', '🏡', 'Bourg du Pont', 0, 118, 'village', 18);
  L('val', '🌾', 'Val-Fleuri', -300, -810, 'village', 50);
  L('miroir', '🪷', 'Rive-Miroir', -272, -1085, 'village', 34);
  L('hautpic', '🐐', 'Haut-Pic', -215, -1272, 'village', 38);
  L('perche', '🌳', 'Bois-Perché', 60, -1290, 'village', 44);
  L('puits', '🐪', 'Dernier-Puits', 350, -965, 'village', 38);
  L('clapotis', '🐚', 'Clapotis-les-Bains', 330, 410, 'village', 40, { y: 8 });
  L('atlantis', '🫧', 'Atlantis', 60, 640, 'ville', 92, { y: 5 });
  // ---------- les îles du ciel ----------
  L('tourciel', '🗼', 'La Tour du Ciel', -190, -165, 'lieu', 24, { y: 150, etage: 'ciel', masque: 60, si: function () { return !!(C.game.player && C.game.player.hasWings); } });
  L('chateauciel', '👑', 'Le Château du Ciel', -15, 150, 'lieu', 45, { y: 205, etage: 'ciel', si: function () { return !!quete().crown; } });
  L('depart', '🏝️', 'Île de départ', 0, 0, 'lieu', 36, { y: 76, etage: 'ciel' });
  L('foret', '🌲', 'Île Forêt', 84, -30, 'lieu', 32, { y: 84, etage: 'ciel' });
  L('glace', '❄️', 'Île Glacée', -88, 34, 'lieu', 32, { y: 90, etage: 'ciel' });
  L('volcan', '🌋', 'Île Volcan', 36, 96, 'lieu', 30, { y: 96, etage: 'ciel' });
  L('etoile', '⭐', 'Île Étoilée', -44, -92, 'lieu', 26, { y: 120, etage: 'ciel' });
  L('givre', '🏰', 'Citadelle de Givre', 8, -170, 'lieu', 32, { y: 106, etage: 'ciel', si: function () { return !!quete().horn; } });
  L('forteresse', '🛡️', 'Île Forteresse', 118, 40, 'lieu', 42, { y: 76, etage: 'ciel', si: function () { return !!quete().fortUnlocked; } });
  // ---------- autour des premiers villages ----------
  L('base', '🪖', 'Base militaire', -100, 160, 'lieu', 62);
  L('mont', '⛰️', 'Mont Tonnerre', -70, -75, 'lieu', 42);
  L('jungle', '🌴', 'La Jungle', 130, -135, 'lieu', 55);
  L('phare', '🔦', 'Phare du Bout du Monde', 289, 30, 'lieu', 20);
  L('lagon', '🐠', 'Lagon Turquoise', 223, -35, 'lieu', 20);
  L('paddock', '🏁', 'Départ du Grand Circuit', 225, 91, 'lieu', 20);
  L('ferme', '🌻', 'Ferme de Mamie Tournesol', 87, 214, 'lieu', 24);
  L('scierie', '🪓', 'Cabane du Bûcheron', -220, 85, 'lieu', 18);
  L('camping', '⛺', 'Camping des Champignons', -236, -29, 'lieu', 20);
  L('pic', '🏔️', 'Pic des Neiges', -180, -229, 'lieu', 24, { y: 51 });
  L('temple', '🔺', 'Pyramide des Dunes', 24, -233, 'lieu', 22);
  L('cabane', '🛖', 'Cabane Perchée', 209, -80, 'lieu', 18);
  L('plongeon', '🤿', 'Le Grand Plongeon', 26, -324, 'lieu', 24);
  L('surf', '🏄', 'La Côte des Vagues', -304, 5, 'lieu', 34);
  L('cap', '🚀', 'Cap Choops', 372, -138, 'lieu', 70);
  L('atelier', '⏰', 'Atelier du Temps', -326, -434, 'lieu', 30);
  // ---------- le Grand Désert ----------
  L('portsable', '⛵', 'Port des Sables', 521, -470, 'lieu', 40);
  L('oasis', '🌴', 'La Grande Oasis', 300, -470, 'lieu', 46);
  L('oasis2', '🦊', 'Oasis des Fennecs', 195, -400, 'lieu', 24);
  L('oasis3', '🦩', 'Oasis des Flamants', 430, -560, 'lieu', 24);
  L('pyramide', '☀️', 'La Grande Pyramide', 392, -505, 'lieu', 50);
  L('pyramide2', '🪲', 'Pyramide du Scarabée', 250, -590, 'lieu', 26);
  L('pyramide3', '🐈', 'Pyramide du Chat', 440, -340, 'lieu', 26);
  L('sesame', '🪨', 'Le Rocher de Sésame', 200, -500, 'lieu', 22);
  // ---------- les Terres du Nord et le Désert Profond ----------
  L('chateau', '🐻', 'Château du Roi Ours', -20, -985, 'lieu', 50);
  L('colisee', '🏛️', 'La Grande Arène', -130, -800, 'lieu', 44);
  L('jaguar', '🐆', 'Temple du Jaguar', 112, -1125, 'lieu', 38);
  L('fort', '🐦‍⬛', 'Fort du Corbeau', -480, -1235, 'lieu', 34);
  L('colonnes', '🏛️', 'Temple aux Colonnes', -462, -882, 'lieu', 28);
  L('tour', '🎵', 'Tour de la Dame du Lac', -158, -1088, 'lieu', 18);
  L('oasisv', '💧', 'L\'Oasis Perdue', 660, -820, 'lieu', 20);
  L('citadelle', '🏜️', 'Citadelle des Sables', 780, -960, 'lieu', 48);
  L('colosses', '🗿', 'Vallée des Colosses', 560, -1190, 'lieu', 32);
  L('scorpia', '🦂', 'Trou de la Reine Scorpia', 700, -1200, 'lieu', 26, { si: function () { var d = s('desertprofond'); return d.chasse >= 6 || !!d.reine; } });
  // ---------- la mer ----------
  L('port', '⚓', 'Port des Coquillages', 262, 151, 'lieu', 34);
  L('bouees', '🏁', 'Le Circuit des Bouées', 560, 225, 'lieu', 50);
  // le Goéland peut jeter l'ancre ailleurs : sa place est relue à chaque fois
  C.lieu({ id: 'goeland', ico: '🚢', nom: 'Le Goéland', get x() { return navire().x; }, get z() { return navire().z; }, y: 24, genre: 'lieu', r: 110 });
  L('crane', '🏴‍☠️', 'L\'Île du Crâne', -610, 330, 'lieu', 92);
  L('fosse', '🟡', 'Plateforme de la Fosse', -520, -582, 'lieu', 30);
  L('epave1', '🎣', 'L\'Épave du Pêcheur', 350, 232, 'lieu', 26, { y: 8 });
  L('epave2', '🏴‍☠️', 'Le Galion Englouti', -330, 560, 'lieu', 30, { y: 8 });
  L('epave3', '🛢️', 'Le Cargo Rouillé', -640, -150, 'lieu', 34, { y: 8 });
  L('grotte1', '🦪', 'Grotte aux Perles', 190, 440, 'lieu', 26, { y: 8 });
  L('grotte2', '🐙', 'Grotte du Poulpe', -230, -600, 'lieu', 26, { y: 11 });
  L('grotte3', '💎', 'Grotte de Cristal', 620, -120, 'lieu', 26, { y: 8 });
  L('antre', '🦑', 'L\'Antre de Krakoss', -130, 735, 'lieu', 44, { y: 3, si: function () { return s('cite').q >= 7; } });
  // les îles cachées : seulement avec leur bout de carte, ou si on y est déjà allé
  var ILES = { ile1: ['🐒', 'Île aux Singes', 768, -384, 26], ile2: ['🐢', 'Île de la Tortue', 800, 224, 24], ile3: ['✨', 'Île aux Lucioles', 256, 800, 27], ile4: ['🌋', 'Île du Volcan Endormi', -512, 672, 30], ile5: ['🗿', 'Île des Statues', -800, -320, 25] };
  function ileVue(k) { var c = s('cotes'); return !!(c.ile && c.ile[k] || c.bout && c.bout[k]); }
  Object.keys(ILES).forEach(function (k) { var i = ILES[k]; L(k, i[0], i[1], i[2], i[3], 'lieu', i[4] + 4, { si: function () { return ileVue(k); } }); });
  // ---------- les services : acheter, se soigner, remonter au ciel ----------
  var G0 = C.game && C.game.boutique && C.game.boutique.gens || [];
  L('pepite', '🛍️', 'Boutique de Pépite', G0[0] ? G0[0].x : -13, G0[0] ? G0[0].z : -10, 'service', 10, { y: 76, etage: 'ciel' });
  L('turbo', '🏎️', 'Garage de Turbo', G0[1] ? G0[1].x : 0, G0[1] ? G0[1].z : -17, 'service', 10, { y: 76, etage: 'ciel' });
  [['ville', 'de Grand-Ville', -55.5, 34.5], ['pres', 'des Prés', 79.5, -50.5], ['lac', 'du Lac', 64.5, 74.5], ['pont', 'du Pont', 4.5, 122.5]].forEach(function (t) { L('tremplin-' + t[0], '⏫', 'Tremplin ' + t[1], t[2], t[3], 'service', 10, { y: 23 }); });
  L('bernique', '🤿', 'Mamie Bernique (masque)', 263.5, 158.6, 'service', 12, { y: 23 });
  L('nacre', '🫧', 'Boutique de Madame Nacre', 12.5, 634.5, 'service', 12, { y: 3 });
  L('pharmacie', '💊', 'Pharmacie (soins)', -373, -263, 'service', 14);
  L('restaurant', '🍽️', 'Restaurant (soins)', -281, -307, 'service', 14);
  L('pizzeria', '🍕', 'Pizzeria (soins)', -368, -191, 'service', 14);
  L('coiffeur', '💇', 'Coiffeur Tif\'Tif', -313, -264, 'service', 14);
  L('commissariat', '🚓', 'Commissariat', -251, -217, 'service', 16);

  // =====================================================================================
  //  2. LES QUÊTES DU CIEL (Île de départ et ses voisines)
  // =====================================================================================
  // ---------- Papi Quartz : les 4 Trésors ----------
  var RELS = ['soleil', 'boussole', 'perle', 'etoile'];
  function nbRel() { var n = 0, i; for (i = 0; i < 4; i++) if (relique(RELS[i])) n++; return n; }
  Q({ id: 'tresors', ico: '💖', nom: 'Les 4 Trésors des Anciens', etage: 'ciel', gain: 'Le Grand Cœur brille',
    etat: function () { var h = s('histoire'); return et(h.finale, h.sage || nbRel()); },
    quoi: function () {
      if (nbRel() > 3) return 'Tu as les 4 Trésors ! Retourne voir Papi Quartz'; if (!s('histoire').sage && !nbRel()) return 'Parle à Papi Quartz, sur l\'Île de départ';
      return !relique('soleil') ? 'Trouve le Soleil dans la Grande Pyramide' : !relique('boussole') ? 'Gagne la Boussole chez les pirates' : !relique('perle') ? 'Trouve la Perle à Atlantis, sous la mer' : 'Trouve l\'Étoile au fond de la Grande Fosse';
    },
    ou: function () {
      if (nbRel() > 3 || !s('histoire').sage && !nbRel()) return qui('quartz', -21, -23, 76);
      return !relique('soleil') ? p3(350.5, -504.5) : !relique('boussole') ? pirates() : !relique('perle') ? outil('masque') ? qui('coralia', 64.5, 628.5, 5) : qui('bernique', 263.5, 158.6, 23) : qui('hublot', -523.5, -581.5, 23);
    },
    combien: function () { return sur(nbRel(), 4); } });

  // ---------- le Camp des Amis (amis.js) ----------
  function am(k) { var A = C.game && C.game.amis; return A && A.s && A.s[k] || VIDE; }
  function amiPos(id, x, z) { var A = C.game && C.game.amis, n = A && A.by && A.by[id]; return n && n.m ? p3(n.m.position.x, n.m.position.z, n.m.position.y) : p3(x, z, 76); }
  function amiObj(k) { var A = C.game && C.game.amis, e = am(k); return procheO(A && A.items && A.items[k], function (i) { return a(e.got, i); }); }
  Q({ id: 'oeuf', ico: '🥚', nom: 'L\'œuf mystérieux', etage: 'ciel', gain: 'Pikou, le bébé dragon', etat: function () { var t = am('oeuf').stage; return et(t === 3, t); },
    quoi: function () { var t = am('oeuf').stage; return t === 1 ? 'Ramasse les 3 pierres chaudes (rayons orange)' : t === 2 ? 'Retourne vite réchauffer l\'œuf' : 'Va voir l\'œuf au Camp des Amis'; },
    ou: function () { return am('oeuf').stage === 1 && amiObj('oeuf') || amiPos('oeuf', -13.6, 13.4); }, combien: function () { return am('oeuf').stage ? sur(lg(am('oeuf').got), 3) : ''; } });
  Q({ id: 'pirate', ico: '🪙', nom: 'Les pièces de Moustache', etage: 'ciel', gain: '40 blocs de diamant', etat: function () { var t = am('pirate').stage; return et(t === 3, t); },
    quoi: function () { var t = am('pirate').stage; return t === 1 ? 'Ramasse les 5 pièces d\'or (rayons jaunes)' : t === 2 ? 'Rapporte les pièces au Capitaine Moustache' : 'Parle au Capitaine Moustache, au Camp des Amis'; },
    ou: function () { return am('pirate').stage === 1 && amiObj('pirate') || amiPos('pirate', -5.4, 15.4); }, combien: function () { return am('pirate').stage ? sur(lg(am('pirate').got), 5) : ''; } });
  Q({ id: 'yeti', ico: '❄️', nom: 'Ramène Bébé Yéti', etage: 'ciel', gain: 'Un cœur en plus', etat: function () { var t = am('yeti').stage; return et(t === 3, t); },
    quoi: function () { return am('yeti').stage ? 'Emmène Bébé Yéti à sa maman, sur l\'Île Glacée' : 'Parle à Bébé Yéti, au Camp des Amis'; },
    ou: function () { return am('yeti').stage ? p3(-72.5, 27.5, 90) : amiPos('yeti', -16.4, 14.4); } });

  // ---------- les missions des îles du ciel (celle de Plumette fait partie de la mission principale) ----------
  function ciel(k) { var q = C.game && C.game.skyQuests; return q && q.s && q.s[k] || VIDE; }
  function cielPos(k, x, z, y) { var q = C.game && C.game.skyQuests, n = q && q.npcs && q.npcs[k]; return n ? p3(n.pos.x, n.pos.z, n.pos.y) : p3(x, z, y); }
  function cielObj(l, fait) { var q = C.game && C.game.skyQuests; return procheO(q && q[l], fait); }
  Q({ id: 'flocons', ico: '🐧', nom: 'La Course des Flocons', etage: 'ciel', gain: 'Un cœur en plus', etat: function () { var t = ciel('glace').stage; return et(t === 3, t); },
    quoi: function () { var t = ciel('glace').stage; return t === 1 ? 'Passe vite dans l\'anneau jaune' : t === 2 ? 'Réponds à la question du Capitaine Banquise' : 'Parle au Capitaine Banquise, sur l\'Île Glacée'; },
    ou: function () { var e = ciel('glace'), q = C.game.skyQuests, r = e.stage === 1 && q.rings && q.rings[e.next]; return r ? p3(r.x, r.z, r.y) : cielPos('glace', -63.5, 31.5, 90); },
    combien: function () { var e = ciel('glace'); return e.stage === 1 ? sur(e.next || 0, 6) : ''; } });
  Q({ id: 'forge', ico: '🔥', nom: 'La forge de Braise', etage: 'ciel', gain: 'Un lance-roquettes', etat: function () { var t = ciel('volcan').stage; return et(t === 3, t); },
    quoi: function () { var e = ciel('volcan'); return !e.stage ? 'Parle à Braise, sur l\'Île Volcan' : lg(e.got) < 3 ? 'Trouve les 3 Cœurs de Lave (rayons orange)' : 'Rapporte les Cœurs de Lave à Braise'; },
    ou: function () { var e = ciel('volcan'); return e.stage && lg(e.got) < 3 && cielObj('lavaHearts', function (i) { return a(e.got, i); }) || cielPos('volcan', 28.5, 80.5, 96); },
    combien: function () { var e = ciel('volcan'); return e.stage ? sur(lg(e.got), 3) : ''; } });
  Q({ id: 'constellation', ico: '✨', nom: 'La constellation de Lumi', etage: 'ciel', gain: 'L\'Armure Stellaire', etat: function () { var t = ciel('etoile').stage; return et(t === 3, t); },
    quoi: function () { return ciel('etoile').stage ? 'Touche les 5 étoiles, du plus petit nombre au plus grand' : 'Parle à Lumi, sur l\'Île Étoilée'; },
    ou: function () { return ciel('etoile').stage ? p3(-48.5, -98.5, 120) : cielPos('etoile', -37.5, -73.5, 119); }, combien: function () { var e = ciel('etoile'); return e.stage ? sur(e.lit || 0, 5) : ''; } });
  Q({ id: 'lanternes', ico: '🏮', nom: 'Les lanternes de Frimas', etage: 'ciel', gain: 'Des blocs spéciaux', etat: function () { var t = ciel('givre').stage; return t === 3 ? 3 : !quete().horn ? 0 : et(0, t); },
    quoi: function () { var e = ciel('givre'); return !e.stage ? 'Parle à Frimas, à la Citadelle de Givre' : lg(e.lit) < 3 ? 'Rallume les 3 lanternes : réponds aux questions' : 'Retourne voir Frimas'; },
    ou: function () { var e = ciel('givre'); return e.stage && lg(e.lit) < 3 && cielObj('lanterns', function (i) { return a(e.lit, i); }) || cielPos('givre', 17.5, -139.5, 106); },
    combien: function () { var e = ciel('givre'); return e.stage ? sur(lg(e.lit), 3) : ''; } });
  Q({ id: 'vagues', ico: '🏰', nom: 'Défends la Forteresse', etage: 'ciel', gain: 'Des médailles de gardien', etat: function () { var q = quete(), v = q.bestWave || 0; return v >= 20 ? 3 : !q.fortUnlocked ? 0 : et(0, v); },
    quoi: function () { return 'Sonne la cloche et gagne la vague ' + Math.min(20, (quete().bestWave || 0) + 1); }, ou: function () { return p3(90.5, 26.5, 76); }, combien: function () { return sur(quete().bestWave || 0, 20); } });

  // ---------- Dame Serrure et ses 5 clés (aventures.js) ----------
  function av() { var A = C.game && C.game.aventures; return A && A.s || VIDE; }
  function avq(k) { var q = av().q; return q && q[k] || VIDE; }
  function avPos(id, x, z, y) { var A = C.game && C.game.aventures, n = A && A.by && A.by[id]; return n && n.m ? p3(n.m.position.x, n.m.position.z, n.m.position.y) : p3(x, z, y); }
  function avVu(k) { var v = av().vus, t = avq(k).stage; return t === 3 ? 3 : v && v[k] ? et(0, t) : 0; }
  Q({ id: 'cles', ico: '🚪', nom: 'Les 5 clés de Dame Serrure', etage: 'ciel', gain: 'La Salle aux Mille Pièces', etat: function () { var t = av().porte; return et(t === 2, t); },
    quoi: function () { var A = av(); return !A.porte ? 'Parle à Dame Serrure, sur l\'Île de départ' : lg(A.cles) < 5 ? 'Aide ses amis : chacun garde une clé' : 'Tu as les 5 clés ! Cours voir Dame Serrure'; },
    ou: function () { return avPos('porte', -19.5, -3.5, 76); }, combien: function () { return av().porte ? sur(lg(av().cles), 5) : ''; } });
  Q({ id: 'taupe', ico: '⛑️', nom: 'Le flair de Taupinette', etage: 'ciel', gain: 'La Clé de Terre', etat: function () { return avVu('taupe'); },
    quoi: function () { return !avq('taupe').stage ? 'Parle à Taupinette, près de Dame Serrure' : lg(av().pris) < 10 ? 'Cherche 10 pièces cachées avec ton flair' : 'Retourne voir Taupinette'; },
    ou: function () { return avq('taupe').stage === 1 && lg(av().pris) < 10 ? null : avPos('taupe', -17.3, 1, 76); },   // les pièces restent un secret : le flair aide
    combien: function () { return avq('taupe').stage ? sur(lg(av().pris), 10) : ''; } });
  Q({ id: 'pie', ico: '🐦', nom: 'Attrape Chipeur la pie', etage: 'ciel', gain: 'La Clé du Vent', etat: function () { var e = avVu('pie'); return e === 1 && avq('pie').hop ? 2 : e; },
    quoi: function () { return avq('pie').stage === 2 ? 'Parle à Chipeur, dans son nid' : 'Cours après Chipeur, de perchoir en perchoir'; }, ou: function () { return avPos('pie', -19.5, -3.5, 82); }, combien: function () { return sur(avq('pie').hop || 0, 5); } });
  Q({ id: 'croa', ico: '🐸', nom: 'Les mouches du roi Croâ', gain: 'La Clé d\'Eau', etat: function () { return avVu('croa'); },
    quoi: function () { var t = avq('croa').stage; return t === 1 ? 'Attrape les 6 mouches dorées autour du lac' : t === 2 ? 'Retourne voir Sa Majesté Croâ' : 'Parle au roi Croâ, au bord du lac'; },
    ou: function () { var e = avq('croa'); return e.stage === 1 && procheO(C.game.aventures.mouches, function (i) { return a(e.got, i); }) || avPos('croa', 74.5, 40, 25); }, combien: function () { return avq('croa').stage ? sur(lg(avq('croa').got), 6) : ''; } });
  Q({ id: 'soupe', ico: '👨‍🍳', nom: 'La Soupe des Héros', gain: 'La Clé de Feu et un cœur', etat: function () { return avVu('chef'); },
    quoi: function () { var e = avq('chef'); return e.stage === 1 ? !a(e.got, 0) ? 'Trouve le champignon bleu sur l\'Île Forêt' : !a(e.got, 1) ? 'Trouve le glaçon sur l\'Île Glacée' : 'Trouve le piment sur l\'Île Volcan' : e.stage === 2 ? 'Rapporte tout au Chef Tambouille' : 'Parle au Chef Tambouille, au Village des Prés'; },
    ou: function () { var e = avq('chef'), I = C.game.aventures.ingr, i; if (e.stage === 1 && I) for (i = 0; i < 3; i++) if (!a(e.got, i) && I[i]) return p3(I[i].m.position.x, I[i].m.position.z, I[i].m.position.y); return avPos('chef', 64.5, -63.5, 23); },
    combien: function () { return avq('chef').stage ? sur(lg(avq('chef').got), 3) : ''; } });
  Q({ id: 'bouh', ico: '👻', nom: 'Cache-cache avec Bouh', gain: 'La Clé de Lune', etat: function () { return avVu('bouh'); },
    quoi: function () { var t = avq('bouh').stage; return t === 1 ? 'Cherche Bouh dans Grand-Ville : il rigole quand tu es près' : t === 2 ? 'Parle à Bouh' : C.game.night > .35 ? 'Parle à Bouh, à Grand-Ville' : 'Attends la nuit, puis parle à Bouh à Grand-Ville'; },
    ou: function () { return avq('bouh').stage === 1 ? p3(-60, 30, 23) : avPos('bouh', -67.5, 27.5, 23); }, combien: function () { return avq('bouh').stage ? sur(avq('bouh').n || 0, 3) : ''; } });
  Q({ id: 'barbe', ico: '👑', nom: 'Le Grand Coffre de Barbe-d\'Or', etage: 'ciel', gain: '500 pièces', etat: function () { var A = av(); return A.grand ? 3 : A.porte === 2 ? et(0, avq('barbe').stage) : 0; },
    quoi: function () { return avq('barbe').stage ? 'Entre chez Dame Serrure et ouvre le Grand Coffre' : 'Entre chez Dame Serrure et parle à Barbe-d\'Or'; }, ou: function () { return avPos('porte', -19.5, -3.5, 76); } });

  // =====================================================================================
  //  3. AUTOUR DU GRAND CIRCUIT (grand-monde.js, ocean-cotes.js, surf.js)
  // =====================================================================================
  function gm() { var J = C.game && C.game.grandMonde; return J && J.s || VIDE; }
  function gmq(k) { var m = gm().m; return m && m[k] || VIDE; }                               // on lit s.m : J.etat() écrirait dans la partie
  function gmPos(id, x, z) { var J = C.game && C.game.grandMonde, n = J && J.by && J.by[id]; return n ? p3(n.x, n.z, n.y) : p3(x, z, 23); }
  [['phare', '🔦', 'Le phare éteint', 'gaspard', 284.5, 30.5, 3, '120 pièces', 'Parle à Gaspard, au phare', 'Ramasse les 3 éclats de lumière sur la plage', 'Retourne voir Gaspard au phare'],
    ['poules', '🐔', 'Les poules de Mamie', 'mamie', 87.5, 208.5, 6, '100 pièces', 'Parle à Mamie Tournesol, à la ferme', 'Attrape les 6 poules autour de la ferme', 'Retourne voir Mamie Tournesol'],
    ['champis', '🍄', 'Les champignons dorés', 'castor', -232.5, -26.5, 5, '110 pièces et un badge', 'Parle au Chef Castor, au camping', 'Trouve les 5 champignons dorés dans le bois', 'Retourne voir le Chef Castor'],
    ['temple', '🔷', 'Le secret de la pyramide', 'sablier', 21.5, -218.5, 3, 'Un trésor en blocs dorés', 'Parle au Professeur Sablier, dans les dunes', 'Trouve les 3 tablettes bleues dans les dunes', 'Retourne voir le Professeur Sablier'],
    ['cocos', '🥥', 'Le goûter des perroquets', 'liane', 206.5, -82.5, 4, '90 pièces', 'Parle à Liane, à la Cabane Perchée', 'Trouve les 4 noix de coco près de la jungle', 'Retourne voir Liane']
  ].forEach(function (m) {
    var k = m[0]; function reste() { return k === 'temple' && gmq(k).stage === 3 && !gm().tresor; }          // la pyramide est ouverte, le coffre attend
    Q({ id: 'gm-' + k, ico: m[1], nom: m[2], gain: m[7], etat: function () { var t = gmq(k).stage; return et(t === 3 && !reste(), t); },
      quoi: function () { var t = gmq(k).stage; return reste() ? 'Entre dans la pyramide et prends le trésor' : t === 1 ? m[9] : t === 2 ? m[10] : m[8]; },
      ou: function () { var e = gmq(k), J = C.game.grandMonde; return reste() ? p3(24.5, -232.5, 23) : e.stage === 1 && procheO(J.items && J.items[k], function (i) { return a(e.got, i); }) || gmPos(m[3], m[4], m[5]); },
      combien: function () { return gmq(k).stage ? sur(lg(gmq(k).got), m[6]) : ''; } });
  });
  Q({ id: 'gm-sommet', ico: '🏔️', nom: 'Le drapeau du Pic des Neiges', gain: 'Un cœur en plus', etat: function () { return et(gm().sommet, gmq('sommet').stage); },
    quoi: function () { return gmq('sommet').stage ? 'Grimpe tout en haut du pic et plante le drapeau' : 'Parle à Edelweiss, au pied du Pic des Neiges'; }, ou: function () { return gmq('sommet').stage ? p3(-179.5, -227.5, 51) : gmPos('edel', -112.5, -227.5); } });
  Q({ id: 'gm-colis', ico: '📦', nom: 'Les colis de Rondin', gain: 'Des pièces', etat: function () { var t = gm().tournee || 0; return et(t > 3, t); },
    quoi: function () { return ['Parle à Rondin, à la Cabane du Bûcheron', 'Porte le colis à Mamie Tournesol, à la ferme', 'Porte le colis à Gaspard, au phare', 'Porte le colis au Professeur Sablier, à la pyramide'][gm().tournee || 0]; },
    ou: function () { var t = gm().tournee || 0; return t === 1 ? gmPos('mamie', 87.5, 208.5) : t === 2 ? gmPos('gaspard', 284.5, 30.5) : t === 3 ? gmPos('sablier', 21.5, -218.5) : gmPos('rondin', -214.5, 85.5); },
    combien: function () { var t = gm().tournee || 0; return t ? sur(t - 1, 3) : ''; } });
  Q({ id: 'gm-course', ico: '🏁', nom: 'La course du Grand Circuit', gain: 'Une coupe', etat: function () { var c = gm().course || VIDE; return et(c.tours > 0, c.etat); },
    quoi: function () { var t = (gm().course || VIDE).etat; return t === 2 ? 'Fonce : suis les rayons bleus' : t ? 'Monte dans un buggy et passe sous l\'arche' : 'Parle à Zoom, au départ du Grand Circuit'; },
    ou: function () { var t = (gm().course || VIDE).etat; return t ? t === 2 ? null : p3(242.9, 98.1, 23) : gmPos('zoom', 217.5, 103.5); } });
  var VUES = [['depart', -5.5, 30.5, 76], ['foret', 114.5, -51.5, 84], ['glace', -121.5, 43.5, 90], ['volcan', 65.5, 118.5, 96], ['etoile', -72.5, -88.5, 120], ['givre', 35.5, -193.5, 106]], VUESP = VUES.map(function (v) { return [v[1], v[2], v[3]]; });
  Q({ id: 'gm-vues', ico: '🔭', nom: 'Les longues-vues du ciel', etage: 'ciel', gain: '25 pièces chacune', etat: function () { var n = lg(gm().vues); return n >= 6 ? 3 : n === 5 && !a(gm().vues, 'givre') && !quete().horn ? 0 : et(0, n); },
    quoi: function () { return 'Regarde dans la longue-vue de chaque île du ciel'; }, ou: function () { return proche(VUESP, function (i) { return a(gm().vues, VUES[i][0]) || i === 5 && !quete().horn; }); }, combien: function () { return sur(lg(gm().vues), 6); } });

  // ---------- les côtes : tunnels, ballons, plongeon, bouteilles, îles cachées ----------
  function rond(deg) { var G = window.MCGrandMonde, R = G && G.outils && G.outils.rayonCircuit ? G.outils.rayonCircuit(deg) : 262; return [Math.cos(deg * RAD) * R, Math.sin(deg * RAD) * R, 23]; }
  var TUN = ['colline', 'glace', 'coquille', 'arcenciel', 'pont'], TUNP = [rond(150), rond(-107.6), rond(-15.2), rond(-169.2), rond(89), [-14, -271, 23]];
  function tunFait(i) { var c = s('cotes'); return i === 5 ? !!c.mer : !!(c.tun && c.tun[TUN[i]]); }
  function nbTun() { return nb(s('cotes').tun) + (s('cotes').mer ? 1 : 0); }
  Q({ id: 'tunnels', ico: '⛏️', nom: 'Les 6 tunnels de Taupin', gain: '150 pièces', etat: function () { return et(s('cotes').tours, nbTun()); },
    quoi: function () { return nbTun() === 5 && !s('cotes').mer ? 'Traverse le Tunnel sous la Mer en voiture' : 'Traverse les tunnels du Grand Circuit en voiture'; }, ou: function () { return proche(TUNP, tunFait); }, combien: function () { return sur(nbTun(), 6); } });
  Q({ id: 'ballons', ico: '🏐', nom: 'Les ballons de Marina', gain: '80 pièces', etat: function () { var b = s('cotes').balq; return et(b === 2, b); },
    quoi: function () { var c = s('cotes'); return !c.balq ? 'Parle à Marina, sur la plage' : nb(c.bal) < 5 ? 'Nage et attrape les 5 ballons (rayons roses)' : 'Rapporte les ballons à Marina'; },
    ou: function () { var c = s('cotes'); return c.balq === 1 && nb(c.bal) < 5 ? p3(312, -85) : qui('marina', 292, -77.7); }, combien: function () { return s('cotes').balq ? sur(nb(s('cotes').bal), 5) : ''; } });
  Q({ id: 'plongeon', ico: '🤿', nom: 'Le Grand Plongeon', gain: '150 pièces', etat: function () { var n = s('cotes').pl; return et(n >= 3, n); },
    quoi: function () { return 'Saute du plongeoir, en plein dans le cercle'; }, ou: function () { return p3(21.5, -310.5, 34); }, combien: function () { return sur(s('cotes').pl || 0, 3); } });
  var NI = Object.keys(ILES), BOUTA = [-31, 63, 84, 148, -164], BOUTP = null;
  function plages() { if (!BOUTP) { var o = OC.cotes && OC.cotes.outils; if (!o || !o.bord) return []; BOUTP = BOUTA.map(function (d) { var b = o.bord(d), R = b[0] + (b[1] - b[0]) * .72; return [Math.cos(d * RAD) * R, Math.sin(d * RAD) * R]; }); } return BOUTP; }
  Q({ id: 'bouteilles', ico: '🍾', nom: 'Les bouteilles à la mer', gain: 'La carte des îles cachées', etat: function () { var n = nb(s('cotes').bout); return et(n >= 5 || s('cotes').toutes, n); },
    quoi: function () { return 'Cherche une bouteille verte sur les plages'; }, ou: function () { var b = s('cotes').bout || VIDE; return proche(plages(), function (i) { return !!b[NI[i]]; }); }, combien: function () { return sur(nb(s('cotes').bout), 5); } });
  function ile(k, nom, id, x, z, y, total, fait, avant, apres, obj) {
    function la() { var c = s('cotes'); return !!(c.ile && c.ile[k]); }
    Q({ id: k + '-coffre', ico: ILES[k][0], nom: nom, gain: 'Le coffre de l\'île', etat: function () { var c = s('cotes'); return c.cof && c.cof[k] ? 3 : !ileVue(k) ? 0 : et(0, la()); },
      quoi: function () { return !la() ? 'Prends un bateau et va à l\'' + ILES[k][1] : fait() < total ? avant : apres; },
      ou: function () { return !la() ? p3(ILES[k][2], ILES[k][3]) : fait() < total && obj && obj() || (fait() < total && id ? qui(id, x, z, y) : p3(ILES[k][2], ILES[k][3], y)); },
      combien: function () { return la() ? sur(fait(), total) : ''; } });
  }
  function cot() { return (OC.cotes && OC.cotes.G) || VIDE; }
  ile('ile1', 'La casquette volée', 'babou', 768.5, -382.5, 31, 5, function () { return nb(s('cotes').sg); }, 'Attrape les 5 singes du Roi Babou', 'Ouvre le coffre du Roi Babou', function () { var l = s('cotes').sg || []; return procheO(cot().singes, function (i) { return !!l[i]; }); });
  ile('ile2', 'La tortue qui se gratte', 'tortuga', 776.6, 224.5, 22, 4, function () { return nb(s('cotes').cr); }, 'Remets les 4 crabes à l\'eau', 'Ouvre le coffre sur le dos de la tortue', function () { var l = s('cotes').cr || []; return procheO(cot().crabes, function (i) { return !!l[i]; }); });
  ile('ile3', 'La Fleur de Lune', 'lumi', 252.8, 801.4, 26, 7, function () { return nb(s('cotes').lu); }, 'Ramasse les 7 lucioles d\'or', 'Ouvre le coffre près de la Fleur de Lune', null);
  ile('ile4', 'L\'œuf du volcan', 'braisou', -514.6, 673.4, 24, 4, function () { var c = s('cotes'); return c.oeuf ? 4 : nb(c.pi); }, 'Trouve 3 pierres chaudes et pose-les près de l\'œuf', 'Ouvre le coffre du volcan', function () { var l = s('cotes').pi || []; return proche([[-492.5, 675, 28], [-525, 657, 28], [-510, 661.5, 28]], function (i) { return !!l[i]; }); });
  ile('ile5', 'Les 4 frères fâchés', 'caillou', -796, -316, 26, 4, function () { var l = s('cotes').st || [], n = 0, i; for (i = 0; i < 4; i++) if (l[i] === 0) n++; return n; }, 'Tourne les statues : elles doivent se regarder', 'Ouvre le coffre au milieu des statues', function () { var l = s('cotes').st || []; return procheO(cot().st, function (i) { return l[i] === 0; }); });

  Q({ id: 'surf', ico: '🏄', nom: 'Les leçons de surf de Malo', gain: 'La planche en or', etat: function () { var q = s('surf').q; return et(q > 5, q); },
    quoi: function () { return ['Parle à Malo, sur la Côte des Vagues', 'Prends une planche et tiens debout sur une vague', 'Attrape les étoiles de mer en surfant', 'Saute et fais un tour complet en l\'air', 'Passe dans le tube de la vague', 'Surfe la vague géante'][s('surf').q || 0]; },
    ou: function () { return s('surf').q ? p3(-303, 3.5) : qui('malo', -303.5, -1.5); }, combien: function () { var q = s('surf').q; return q ? sur(q - 1, 5) : ''; } });

  // =====================================================================================
  //  4. CHOOPS-SUR-MER (ocean-ville.js, terres-ville.js, commissariat.js)
  // =====================================================================================
  var LET = [[-309, -306.6], [-339, -259.8], [-306.5, -243], [-368, -347.5], [-400, -301], [-250, -234]], IND = [[-319.5, -310.5], [-317, -344], [-401, -288]], CHAT = [[-311, -254, 27], [-311, -270, 31], [-299, -265, 31]], LIV = [[-363, -284.8], [-365, -333], [-287, -227], [-261, -257], [-383, -284.8]];
  Q({ id: 'lettres', ico: '📮', nom: 'Les lettres de Firmin', gain: 'Des pièces', etat: function () { var t = s('ville').let; return et(t >= 2, t); },
    quoi: function () { var v = s('ville'); return !v.let ? 'Parle à Firmin, à la Poste' : lg(v.letP) < 6 ? 'Ramasse les lettres envolées dans la ville' : 'Rapporte les lettres à Firmin'; },
    ou: function () { var v = s('ville'); return v.let === 1 && proche(LET, function (i) { return a(v.letP, i); }) || qui('v-poste', -363, -294.4); }, combien: function () { return s('ville').let ? sur(lg(s('ville').letP), 6) : ''; } });
  Q({ id: 'croissants', ico: '🥐', nom: 'Les croissants de Miette', gain: 'Des pièces', etat: function () { var t = s('ville').cro; return et(t >= 2, t); },
    quoi: function () { return OC.ville && OC.ville.liv ? 'Vite ! Livre les croissants tout chauds' : 'Parle à Miette, à la boulangerie'; },
    ou: function () { var l = OC.ville && OC.ville.liv; return l && proche(LIV, function (i) { return !!(l.ok && l.ok[i]); }) || qui('v-boulangerie', -340, -294.4); }, combien: function () { var l = OC.ville && OC.ville.liv; return l ? sur(l.n || 0, 5) : ''; } });
  Q({ id: 'ronron', ico: '🐈', nom: 'Ronron, le chat du maire', gain: 'Des pièces', etat: function () { var t = s('ville').chat; return et(t >= 3, t); },
    quoi: function () { var t = s('ville').chat; return t === 1 ? 'Monte sur les toits et attrape Ronron' : t === 2 ? 'Ramène Ronron au maire' : 'Parle au maire, à la mairie'; },
    ou: function () { var v = s('ville'), c = CHAT[v.chatN || 0]; return v.chat === 1 && c ? p3(c[0], c[1], c[2]) : qui('v-mairie', -308.5, -327.4); }, combien: function () { var v = s('ville'); return v.chat === 1 ? sur(v.chatN || 0, 3) : ''; } });
  Q({ id: 'loupiot', ico: '🔎', nom: 'L\'enquête de Loupiot', gain: 'Des pièces', etat: function () { var t = s('ville').enq; return et(t >= 4, t); },
    quoi: function () { return ['Parle à l\'inspecteur Loupiot, sur la place', 'Trouve les 3 indices (rayons bleus)', 'Va voir Gaston le goéland, au bout du quai', 'Retourne voir l\'inspecteur Loupiot'][s('ville').enq || 0]; },
    ou: function () { var v = s('ville'); return v.enq === 1 && proche(IND, function (i) { return a(v.ind, i); }) || (v.enq === 2 ? qui('v-gaston', -438.5, -319) : qui('v-loupiot', -317, -289.5)); }, combien: function () { return s('ville').enq === 1 ? sur(lg(s('ville').ind), 3) : ''; } });
  // un point dans un bâtiment : maison, position dans la pièce (0 à 1), étage
  function dans(L) { var P = OC.villePlan; if (!P || !P.PAR || !P.pt) return []; return L.map(function (d) { var b = P.PAR[d[0]], q; if (!b) return [-310, -265, 22]; q = P.pt(b, 1.6 + (b.W - 3.2) * d[1], 1.6 + (b.D - 3.2) * d[2]); return [q.x, q.z, d[3] ? 27 + (d[3] - 1) * 4 : 22]; }); }
  var DOUP = dans([['hotelmer', .3, .45, 5], ['immeuble4', .7, .5, 3], ['tourchoops', .5, .45, 7], ['banque', .5, .45, 3], ['maison4', .5, .5, 1], ['restaurant', .5, .4, 2], ['musique', .5, .45, 2], ['immeuble3', .5, .5, 3]]), FEUP = dans([['musee', .5, .5, 2], ['immeuble4', .5, .5, 6], ['pharmacie', .5, .5, 3], ['hotelmer', .5, .5, 6]]);
  Q({ id: 'doudous', ico: '🧸', nom: 'Les 8 doudous perdus', gain: '250 pièces', etat: function () { var v = s('villeplus'); return et(v.douf, nb(v.dou)); },
    quoi: function () { var n = nb(s('villeplus').dou); return n >= 8 ? 'Rapporte les doudous à Lou' : n ? 'Cherche dans les étages des immeubles' : 'Parle à Lou : ses doudous sont dans les immeubles'; },
    ou: function () { var d = s('villeplus').dou || VIDE, n = nb(d); return n && n < 8 && proche(DOUP, function (i) { return !!d[i]; }) || qui('vp-lou', -356.5, -145.5); }, combien: function () { return sur(nb(s('villeplus').dou), 8); } });
  Q({ id: 'feux', ico: '🚒', nom: 'Éteins les 4 feux', gain: '250 pièces', etat: function () { var v = s('villeplus'); return et(v.feuf, nb(v.feu)); },
    quoi: function () { return nb(s('villeplus').feu) ? 'Monte dans l\'immeuble et arrose le feu' : 'Va voir les pompiers de Choops-sur-Mer'; },
    ou: function () { var f = s('villeplus').feu || VIDE; return nb(f) && proche(FEUP, function (i) { return !!f[i]; }) || qui('vp-pompiers', -334.5, -145); }, combien: function () { return sur(nb(s('villeplus').feu), 4); } });
  Q({ id: 'vieuxphare', ico: '🗼', nom: 'Rallume le vieux phare', gain: '200 pièces', etat: function () { return et(s('villeplus').phare, 0); }, quoi: function () { return 'Monte en haut du phare et rallume la lampe'; }, ou: function () { return p3(-351.5, -117.5); } });
  function musee() { var t = s('terres'), d = s('desertprofond'); return (t.roi ? 1 : 0) + (t.jag ? 1 : 0) + (t.arene >= 3 ? 1 : 0) + (t.livre ? 1 : 0) + (d.col ? 1 : 0) + (d.reine ? 1 : 0); }
  Q({ id: 'musee', ico: '🏺', nom: 'Les 6 trésors du musée', gain: '500 pièces', etat: function () { return et(s('villeplus').mus, musee()); },
    quoi: function () { return musee() >= 6 ? 'Tu as tout ! Parle à Madame Vitrine, au musée' : musee() ? 'Finis les grandes quêtes du nord et du désert' : 'Parle à Madame Vitrine, au musée'; },
    ou: function () { return musee() && musee() < 6 ? null : qui('vp-musee', -362.5, -208.2); }, combien: function () { return sur(musee(), 6); } });

  // ---------- le commissariat : 25 étapes, 7 enquêtes ----------
  var POL = { 1: ['Attrape Grignote près de l\'école', -306, -226.5], 2: ['Rapporte la tirelire à Nino, devant l\'école', -287, -227], 4: ['Suis Flair le chien et regarde les 3 indices', -254, -213], 5: ['Attrape les 2 voleurs qui dorment sur le quai', -404, -290], 6: ['Rapporte la farine à la boulangerie', -340, -285], 8: ['Écoute les 3 témoins'], 9: ['Trouve le coupable à la gare des bus', -250, -238], 10: ['Rapporte le collier à la bijouterie', -299.5, -274], 12: ['Prends la voiture de police et suis le fourgon', -254, -201.5], 13: ['Rapporte les médicaments à la pharmacie', -373, -274], 15: ['Parle aux 4 agents : un seul ment', -251, -217], 16: ['Attrape Caméléon, le faux policier', -261, -240], 18: ['Pose les 3 barrages autour de la banque', -331, -279], 19: ['Attrape les 4 cambrioleurs', -322, -280], 20: ['Rapporte les sacs à la banque', -331, -275], 22: ['Arrête l\'Aspire-Tout sur la plage', -305, -361], 23: ['Attrape le Baron Razzia sur la plage', -305, -361] };
  var TEM = [[-300, -275.2], [-315, -292], [-330, -343.5]], ENQ = [0, 3, 7, 11, 14, 17, 21, 25];
  Q({ id: 'police', ico: '🚓', nom: 'Les enquêtes du commissaire Képi', gain: 'Le titre de commissaire', etat: function () { var n = s('police').n; return et(n >= 25, n); },
    quoi: function () { var n = s('police').n || 0; return POL[n] ? POL[n][0] : n ? 'Retourne voir le commissaire Képi' : 'Parle au commissaire Képi, au commissariat'; },
    ou: function () {
      var v = s('police'), n = v.n || 0, e = POL[n], o = OC.police && OC.police.outils, k = v.k || VIDE, b = null; if (!e) return qui('po-kepi', -251.3, -218);
      if (n === 8) return proche(TEM, function (i) { return !!k['t' + i]; });
      if (o && o.cur === n && o.act && o.ETAPES[n].but) try { b = o.ETAPES[n].but(); } catch (er) { b = null; }        // la cible vivante (un voleur qui court, le chien...)
      return b ? p3(b.x, b.z, b.y) : p3(e[1], e[2]);
    },
    combien: function () { var n = s('police').n || 0, i = 0; while (i < 7 && n >= ENQ[i + 1]) i++; return n ? sur(i, 7) : ''; } });

  // =====================================================================================
  //  5. LES TERRES DU NORD ET LES DÉSERTS (terres-vie.js, terres-desert.js, ocean-desert.js)
  // =====================================================================================
  var AILK = ['sud', 'tour', 'arene'], AILP = [[-320, -692], [-345, -945, 23], [-130, -800]];
  Q({ id: 'moulin', ico: '🌾', nom: 'Le moulin de Mamie Blé', gain: '250 pièces et des soins', etat: function () { var t = s('terres'); return et(t.moulin, nb(t.ailes)); },
    quoi: function () { var n = nb(s('terres').ailes); return n >= 3 ? 'Rapporte les 3 ailes au moulin' : n ? 'Cherche les ailes du moulin, chez les corbeaux' : 'Parle à Mamie Blé, à Val-Fleuri'; },
    ou: function () { var l = s('terres').ailes || VIDE, n = nb(l); return n && n < 3 && proche(AILP, function (i) { return !!l[AILK[i]]; }) || qui('tv-ble', -269, -793); }, combien: function () { return sur(nb(s('terres').ailes), 3); } });
  Q({ id: 'damelac', ico: '🎵', nom: 'La chanson de la Dame du Lac', gain: 'Des palmes et 250 pièces', etat: function () { return et(s('terres').dame, 0); }, quoi: function () { return 'Parle à la Dame du Lac et rejoue sa chanson'; }, ou: function () { return qui('tv-dame', -157, -1088); } });
  var CHK = ['flocon', 'praline', 'zigzag'], CHP = [[-365, -1277], [-321, -1365], [-72, -1378]];
  Q({ id: 'chevres', ico: '🐐', nom: 'Les 3 chèvres perdues', gain: '250 pièces', etat: function () { var t = s('terres'); return et(t.chevres, nb(t.chev)); },
    quoi: function () { return nb(s('terres').chev) ? 'Trouve une chèvre et ramène-la à Haut-Pic' : 'Parle à Vieux Flocon, à Haut-Pic'; },
    ou: function () { var c = s('terres').chev || VIDE; return nb(c) && proche(CHP, function (i) { return !!c[CHK[i]]; }) || qui('tv-flocon', -210, -1268); }, combien: function () { return sur(nb(s('terres').chev), 3); } });
  Q({ id: 'lucioles', ico: '🌟', nom: 'Les lucioles de Liane', gain: '250 pièces', etat: function () { var t = s('terres'); return et(t.luc, nb(t.lu)); },
    quoi: function () { var n = nb(s('terres').lu); return n >= 5 ? 'Retourne voir Liane, à Bois-Perché' : n ? 'Attrape les lucioles autour de Bois-Perché' : 'Parle à Liane, à Bois-Perché'; },
    ou: function () { var n = nb(s('terres').lu); return n && n < 5 ? p3(60, -1290) : qui('tv-liane', 63, -1260); }, combien: function () { return sur(nb(s('terres').lu), 5); } });
  var COUK = ['chapelle', 'salle', 'tour'], COUP = [[7, -990, 26], [-50, -970, 26], [20, -1025, 26]];
  Q({ id: 'roiours', ico: '🐻', nom: 'Les couronnes du Roi Ours', gain: '500 pièces et un coffre', etat: function () { var t = s('terres'); return et(t.roi && t.cof && t.cof.roi, t.roi || nb(t.cour)); },
    quoi: function () { var t = s('terres'), n = nb(t.cour); return t.roi ? 'Ouvre le trésor du roi, au fond de la crypte' : n >= 3 ? 'Descends dans la crypte et bats le Chevalier Vide' : n ? 'Cherche les couronnes dans le château' : 'Parle au Roi Ours, dans son château'; },
    ou: function () { var t = s('terres'), c = t.cour || VIDE, n = nb(c); return t.roi ? p3(-20, -1008, 14) : n >= 3 ? p3(-20, -1000, 14) : n && proche(COUP, function (i) { return !!c[COUK[i]]; }) || qui('tv-roi', -19, -1004, 26); }, combien: function () { return s('terres').roi ? '' : sur(nb(s('terres').cour), 3); } });
  Q({ id: 'arene', ico: '🏛️', nom: 'Le champion de la Grande Arène', gain: '350 pièces', etat: function () { var n = s('terres').arene; return et(n >= 3, n); }, quoi: function () { return 'Sonne le gong et gagne les 3 manches'; }, ou: function () { return p3(-129.5, -791); }, combien: function () { return sur(s('terres').arene || 0, 3); } });
  Q({ id: 'masquejaguar', ico: '🐆', nom: 'Le Masque du Jaguar', gain: '300 pièces', etat: function () { return et(s('terres').jag, 0); }, quoi: function () { return 'Entre dans le Temple et suis les bonnes dalles'; }, ou: function () { return p3(112, -1125); } });
  var CAB = [[-374, -962], [-520, -1000], [-432, -1075], [-372, -1282], [-96, -1240], [142, -950], [-80, -1385, 38], [-400, -760]];
  Q({ id: 'carnet', ico: '📖', nom: 'Le carnet d\'Églantine', gain: '400 pièces', etat: function () { var t = s('terres'); return et(t.livre, nb(t.pages)); }, quoi: function () { return 'Trouve une page dans chaque cabane du nord'; },
    ou: function () { var p = s('terres').pages || VIDE; return proche(CAB, function (i) { return !!p[i + 1]; }); }, combien: function () { return sur(nb(s('terres').pages), 8); } });

  Q({ id: 'puitssec', ico: '🐪', nom: 'De l\'eau pour Dernier-Puits', gain: '350 pièces', etat: function () { var d = s('desertprofond'); return et(d.eau === 2, d.gourde); },
    quoi: function () { var d = s('desertprofond'); return d.eau === 1 ? 'Rapporte l\'eau à Sahel, à Dernier-Puits' : d.gourde ? 'Remplis ta gourde à l\'Oasis Perdue' : 'Parle à Sahel, à Dernier-Puits'; },
    ou: function () { var d = s('desertprofond'); return d.gourde && !d.eau ? p3(660, -820) : qui('dp-sahel', 354, -969); } });
  var GEMK = ['os', 'cita', 'oasis'], GEMP = [[608, -1046], [780, -960], [673, -806]];
  Q({ id: 'colosses', ico: '💎', nom: 'Les 3 gemmes des Colosses', gain: '350 pièces et un coffre', etat: function () { var d = s('desertprofond'); return et(d.col, nb(d.gem)); },
    quoi: function () { var n = nb(s('desertprofond').gem); return n >= 3 ? 'Pose les gemmes sur l\'autel des Colosses' : n ? 'Cherche les gemmes dans le Désert Profond' : 'Parle à Ambre, à Dernier-Puits'; },
    ou: function () { var g = s('desertprofond').gem || VIDE, n = nb(g); return n >= 3 ? p3(568, -1190) : n && proche(GEMP, function (i) { return !!g[GEMK[i]]; }) || qui('dp-ambre', 344, -962); }, combien: function () { return sur(nb(s('desertprofond').gem), 3); } });
  Q({ id: 'reinescorpia', ico: '🦂', nom: 'La Reine Scorpia', gain: '700 pièces et la Boussole du Nomade', etat: function () { var d = s('desertprofond'); return et(d.reine, d.chasse); },
    quoi: function () { return s('desertprofond').chasse >= 6 ? 'Va au grand trou et bats la Reine Scorpia' : 'Bats 6 monstres du Désert Profond'; }, ou: function () { return s('desertprofond').chasse >= 6 ? p3(700, -1200) : p3(600, -1000); }, combien: function () { var n = s('desertprofond').chasse || 0; return n < 6 ? sur(n, 6) : ''; } });

  function naima() { return qui('naima', 286.5, -456.5); }
  var FEN = [[262, -478], [247, -452], [272, -428], [318, -440], [236, -486]];
  Q({ id: 'fennecs', ico: '🦊', nom: 'Les fennecs de Naïma', gain: '150 pièces', etat: function () { var m = s('desert').m1; return et(m === 2, m); },
    quoi: function () { var d = s('desert'); return !d.m1 ? 'Parle à Naïma, à la Grande Oasis' : nb(d.fen) < 5 ? 'Attrape les 5 bébés fennecs autour de l\'oasis' : 'Retourne voir Naïma'; },
    ou: function () { var d = s('desert'), f = d.fen || []; return d.m1 === 1 && proche(FEN, function (i) { return !!f[i]; }) || naima(); }, combien: function () { return s('desert').m1 ? sur(nb(s('desert').fen), 5) : ''; } });
  Q({ id: 'bosse', ico: '🐫', nom: 'Retrouve Bosse le chameau', gain: '200 pièces', etat: function () { var d = s('desert'); return d.m2 === 3 ? 3 : d.m1 !== 2 ? 0 : et(0, d.m2); },
    quoi: function () { var m = s('desert').m2; return m === 1 ? 'Va chercher Bosse à l\'Oasis des Flamants' : m === 2 ? 'Ramène Bosse à Naïma' : 'Parle à Naïma, à la Grande Oasis'; }, ou: function () { return s('desert').m2 === 1 ? p3(440, -555) : naima(); } });
  Q({ id: 'formule', ico: '🪨', nom: 'La formule de Sésame', gain: '250 pièces et un trésor', etat: function () { var d = s('desert'); return d.m3 === 2 ? 3 : d.m2 !== 3 ? 0 : et(0, d.m3); },
    quoi: function () { var d = s('desert'), f = d.f || []; return !d.m3 ? 'Parle à Naïma, à la Grande Oasis' : d.sesame ? 'Raconte tout à Naïma' : !f[0] ? 'Trouve un bout de formule à la Pyramide du Scarabée' : !f[2] ? 'Trouve un bout de formule à la Pyramide du Chat' : !f[1] ? 'Demande le dernier bout de formule à Naïma' : 'Dis la formule au Rocher de Sésame'; },
    ou: function () { var d = s('desert'), f = d.f || []; return !d.m3 || d.sesame ? naima() : !f[0] ? p3(250, -590) : !f[2] ? p3(447, -340) : !f[1] ? naima() : p3(212.5, -499.5); }, combien: function () { return s('desert').m3 ? sur(nb(s('desert').f), 3) : ''; } });
  Q({ id: 'momie', ico: '☀️', nom: 'La momie Toutankharton', gain: 'Le Soleil de Sable', etat: function () { var d = s('desert'); return et(d.boss, d.hall || d.mur); }, quoi: function () { return 'Entre dans la Grande Pyramide et trouve la momie'; }, ou: function () { return p3(350.5, -504.5); } });

  // =====================================================================================
  //  6. LA MER (ocean-bateaux.js, ocean-fonds.js, ocean-cite.js, ocean-fosse.js, navire-missions.js)
  // =====================================================================================
  Q({ id: 'permis', ico: '⛵', nom: 'Ton permis bateau', gain: 'Un voilier et 100 pièces', etat: function () { var t = s('bateaux').port; return et(t >= 2, t); },
    quoi: function () { var b = s('bateaux'); return !b.port ? 'Parle au capitaine Bigorneau, au port' : nb(b.bal) < 3 ? 'Prends la barque bleue et touche les 3 balises' : 'Retourne voir le capitaine Bigorneau'; },
    ou: function () { var b = s('bateaux'), l = b.bal || []; return b.port === 1 && procheO(OC.bateaux && OC.bateaux.balises, function (i) { return !!l[i]; }) || qui('bigorneau', 264.5, 150.5, 23); }, combien: function () { return s('bateaux').port ? sur(nb(s('bateaux').bal), 3) : ''; } });
  // où sont les pirates : aussi la prochaine étape de la Boussole
  function pirates() {
    var b = s('bateaux'), R = OC.bateaux && OC.bateaux.req, T = OC.bateaux && OC.bateaux.tmp, n = (b.pm || 0) + 1;
    if (b.ami) {
      if (b.fin) return p3(-532, 350, 19); if (!b.pmA || n > 4) return qui('barbecorail', -529.5, 332.5, 23);
      if (T && T.k === n) { if (n === 4 && T.cur) return p3(T.cur.x, T.cur.z, T.cur.y); if (n === 2) return procheO(T.objs, function (i, o) { return !!o.pris; }) || qui('barbecorail', -529.5, 332.5, 23); }
      return n === 1 ? p3(-498, 332) : n === 3 ? p3(-508, 352) : n === 4 ? p3(-622.5, 330.5) : p3(-610, 400);
    }
    return b.perro === 1 ? p3(-70, 500) : b.perro === 2 ? R ? p3(R.x, R.z) : p3(-500, 530) : qui('bigorneau', 264.5, 150.5, 23);
  }
  Q({ id: 'perroquet', ico: '🦜', nom: 'Jacasse, le perroquet perdu', gain: 'L\'amitié des pirates', etat: function () { var b = s('bateaux'); return b.ami ? 3 : !(b.port >= 2) ? 0 : et(0, b.perro); },
    quoi: function () { var p = s('bateaux').perro; return p === 1 ? 'Va chercher Jacasse à la Bouée Rouge, en bateau' : p === 2 ? 'Ramène Jacasse au bateau pirate, le Requin Noir' : 'Parle au capitaine Bigorneau, au port'; }, ou: pirates });
  Q({ id: 'epreuves', ico: '🏴‍☠️', nom: 'Les 4 épreuves des pirates', gain: 'La Boussole et un coffre', etat: function () { var b = s('bateaux'); return b.coffre ? 3 : !b.ami ? 0 : et(0, b.pm || b.pmA); },
    quoi: function () { var b = s('bateaux'), n = (b.pm || 0) + 1; return b.fin ? 'Ouvre le coffre doré, au fond de la cale du galion' : b.pmA && n < 5 ? ['', 'Éclate les 5 tonneaux dans la mer', 'Repêche les 5 pirates tombés à l\'eau', 'Fais la course en bateau : passe les portes', 'Creuse sous les croix de la carte au trésor'][n] : 'Parle à Barbe-Corail, sur son galion'; },
    ou: pirates, combien: function () { return sur(s('bateaux').pm || 0, 4); } });
  Q({ id: 'bouees', ico: '🚤', nom: 'La course des bouées', gain: 'Le bateau Éclair Bleu', etat: function () { var c = s('bateaux').course || VIDE; return et(c.med >= 3, c.med || c.record); },
    quoi: function () { return (s('bateaux').course || VIDE).med ? 'Refais la course de Zélie et gagne l\'or' : 'Parle à Zélie et fais la course en bateau'; }, ou: function () { return qui('zelie', 562.5, 226.5); }, combien: function () { var m = (s('bateaux').course || VIDE).med || 0; return ['', 'bronze', 'argent', 'or'][m]; } });
  Q({ id: 'amirale', ico: '✈️', nom: 'Les missions de l\'Amirale', gain: 'Un jet et un hélicoptère', etat: function () { var m = s('bateaux').am; return et(m >= 4, m); },
    quoi: function () { var m = s('bateaux').am; return m === 1 ? 'Prends l\'avion du pont et passe les 5 anneaux' : m === 3 ? 'Prends le patrouilleur et coule les 3 cibles' : m === 2 ? 'Retourne voir l\'Amirale Tempête' : 'Parle à l\'Amirale Tempête, sur le Goéland'; },
    ou: function () {
      var m = s('bateaux').am, B = OC.bateaux || VIDE, b; if (m === 1 && B.anneaux && B.anneaux[B.anI]) { b = B.anneaux[B.anI].position; if (joueur() !== C.game.player.pos) return p3(b.x, b.z, b.y); }
      if (m === 3 && B.cibles) { b = procheO(B.cibles.e && B.cibles.e.map(function (e) { return e.dead ? null : e.pos; }), function () { return false; }); if (b) return b; } return qui('tempete', -268.5, 371.5, 31);
    } });

  // le Goéland : il flotte ou il navigue, sa position est toujours juste
  function navire() { var N = OC.navire, b = N && N.b; return N && N.mer && b && b.pos ? p3(b.pos.x, b.pos.z, 24) : N && (N.ox || N.oz) ? p3(N.ox, N.oz, 24) : p3(-241, 344, 24); }
  Q({ id: 'goeland', ico: '⚓', nom: 'Réveille le Goéland', gain: 'Le navire est à toi', etat: function () { var c = s('navire').ch; return et(c >= 8, c); },
    quoi: function () { var n = s('navire'); return ['Parle au commandant Cormoran, dans le hangar', n.vannes >= 4 ? 'Relance le Cœur du navire' : 'Ouvre les 4 vannes, de la plus froide à la plus chaude', n.traces ? 'Suis les traces bleues' : 'Va voir le Chef Ragoût, dans la cuisine', 'Monte voir Bigoudi, au sonar', 'Repousse les robots', 'Prends la barre et sauve les naufragés', 'Prends la barre et bats le Broyeur', 'Retourne voir le commandant Cormoran'][n.ch || 0]; },
    ou: function () { var N = OC.navire, b = N && N.but, m; if (b && b.u != null && N.monde) { m = N.monde(b.u, b.y, b.w); return p3(m.x, m.z, m.y); } if (b && b.x != null) return p3(b.x, b.z); return s('navire').ch ? navire() : qui('nv-cormoran', -254, 342, 24); },
    combien: function () { var c = s('navire').ch; return c ? sur(c, 8) : ''; } });

  function fo() { return OC.fonds || VIDE; }
  // sans masque, ces quêtes restent cachées (sinon elles s'empilent toutes sur la boutique) ; les deux grandes, elles, disent où l'acheter
  function sousMer(fini, n) { return fini ? 3 : n ? 2 : outil('masque') ? 1 : 0; }
  function sansMasque() { return outil('masque') ? '' : 'Achète un masque à Mamie Bernique, au port'; }
  function bernique() { return outil('masque') ? null : qui('bernique', 263.5, 158.6, 23); }
  Q({ id: 'clapotis', ico: '🔔', nom: 'Le village englouti', gain: '300 pièces', etat: function () { var v = s('fonds').vil; return et(v >= 3, v); },
    quoi: function () { var v = s('fonds').vil; return sansMasque() || (v === 1 ? 'Retrouve les 6 objets du village' : v === 2 ? 'Sonne la cloche du village' : 'Plonge et parle à Anatole'); },
    ou: function () { var f = s('fonds'), o = f.obj || VIDE; return bernique() || f.vil === 1 && procheO(fo().objs, function (i, q) { return q.souv || !!o[q.cle]; }) || (f.vil === 2 ? p3(332.5, 383.5, 15) : qui('anatole', 334.5, 416.5, 8)); }, combien: function () { return s('fonds').vil ? sur(nb(s('fonds').obj), 6) : ''; } });
  Q({ id: 'octave', ico: '🐙', nom: 'Les devinettes d\'Octave', gain: '250 pièces', etat: function () { var f = s('fonds'); return sousMer(f.cof && f.cof.poulpe, f.dev); },
    quoi: function () { return sansMasque() || (s('fonds').dev >= 3 ? 'Ouvre le coffre d\'Octave' : 'Réponds aux 3 devinettes d\'Octave le poulpe'); }, ou: function () { return bernique() || qui('octave', -234.5, -599.5, 11); }, combien: function () { return sur(s('fonds').dev || 0, 3); } });
  Q({ id: 'tresorsmer', ico: '🦀', nom: 'Les 14 trésors de la mer', gain: '400 pièces', etat: function () { var f = s('fonds'); return sousMer(f.fin && f.fin.tres, nb(f.tres)); }, quoi: function () { return sansMasque() || 'Plonge et cherche ce qui brille au fond'; },
    ou: function () { var t = s('fonds').tres || VIDE; return bernique() || procheO(fo().tres, function (i) { return !!t[i]; }); }, combien: function () { return sur(nb(s('fonds').tres), 14); } });
  Q({ id: 'souvenirs', ico: '🏮', nom: 'Les souvenirs des 3 épaves', gain: '400 pièces', etat: function () { var f = s('fonds'); return sousMer(f.fin && f.fin.souv, nb(f.souv)); }, quoi: function () { return sansMasque() || 'Cherche les 9 souvenirs dans les bateaux coulés'; },
    ou: function () { var t = s('fonds').souv || VIDE; return bernique() || procheO(fo().objs, function (i, q) { return !q.souv || !!t[q.cle]; }); }, combien: function () { return sur(nb(s('fonds').souv), 9); } });
  Q({ id: 'perles', ico: '🦪', nom: 'Les perles géantes', gain: '200 pièces', etat: function () { var f = s('fonds'); return sousMer(f.fin && f.fin.g1, nb(f.g1)); }, quoi: function () { return sansMasque() || 'Ramasse les perles de la Grotte aux Perles'; },
    ou: function () { var t = s('fonds').g1 || VIDE; return bernique() || procheO(fo().g1, function (i) { return !!t[i]; }) || p3(190, 440, 8); }, combien: function () { var n = lg(fo().g1); return n ? sur(nb(s('fonds').g1), n) : ''; } });

  function poi() { var c = OC.cite; return c && c.poi && c.poi() || VIDE; }
  Q({ id: 'atlantis', ico: '🫧', nom: 'La Perle d\'Atlantis', gain: 'La Perle et un trident', etat: function () { var q = s('cite').q; return et(q >= 9, q); },
    quoi: function () { return sansMasque() || ['Plonge et parle à la Reine Coralia, à Atlantis', 'Rallume les 4 générateurs d\'Atlantis', 'Va voir le Professeur Bulle', 'Trouve les 3 engrenages dorés', 'Va voir le Capitaine Oursin', 'Chasse les 8 méduses de la cité', 'Retourne voir la Reine Coralia', 'Va battre Krakoss dans son antre', 'Rapporte la Perle à la Reine Coralia'][s('cite').q || 0]; },
    ou: function () {
      var c = s('cite'), q = c.q || 0, g = c.gen || [], e = c.eng || []; if (!outil('masque')) return bernique();
      return q === 1 && procheO(poi().gen, function (i) { return !!g[i]; }) || q === 3 && procheO(poi().eng, function (i) { return !!e[i]; }) || (q === 2 || q === 3 ? qui('bulle', 108.5, 637.5, 3) : q === 4 || q === 5 ? c.med < 8 && q === 5 ? p3(64, 640, 5) : qui('oursin', -15.5, 636.5, 3) : q === 7 ? p3(-130, 735, 3) : qui('coralia', 64.5, 628.5, 5));
    },
    combien: function () { var c = s('cite'); return c.q === 1 ? sur(nb(c.gen), 4) : c.q === 3 ? sur(nb(c.eng), 3) : c.q === 5 ? sur(c.med || 0, 8) : ''; } });
  Q({ id: 'grandefosse', ico: '🟡', nom: 'Le secret du Titanic', gain: 'L\'Étoile des Profondeurs', etat: function () { var e = s('fosse').etape; return et(e >= 6, e); },
    quoi: function () { return ['Parle à Hublot, sur la Plateforme de la Fosse', 'Prends le sous-marin et passe les 4 anneaux', 'Descends en sous-marin dans la Grande Fosse', 'Trouve les 5 objets dans le Titanic', 'Ouvre la chambre forte du Titanic', 'Remonte et raconte tout à Hublot'][s('fosse').etape || 0]; },
    ou: function () { var e = s('fosse').etape || 0; return e === 1 ? p3(-507.4, -582.5) : e > 1 && e < 5 ? p3(-520, -560) : qui('hublot', -523.5, -581.5, 23); }, combien: function () { var f = s('fosse'); return f.etape === 1 ? sur(f.permis || 0, 4) : f.etape === 3 ? sur(nb(f.obj), 5) : ''; } });

  // =====================================================================================
  //  7. LES GRANDES AVENTURES (espace-base.js, missions-pile.js, epoque-voiture.js)
  // =====================================================================================
  function espace() { var l = OC.modules || [], i; for (i = 0; i < l.length; i++) if (l[i].id === 'espace') return l[i]; return null; }
  function taches(e) { return (e.plein ? 1 : 0) + (e.ecoute ? 1 : 0) + (e.caps ? 1 : 0) + (e.entr ? 1 : 0); }
  Q({ id: 'fusee', ico: '🚀', nom: 'Prépare la grande fusée', gain: 'Le voyage vers la Lune', etat: function () { var e = s('espace').etape; return et(e >= 9, e); },
    quoi: function () { var e = s('espace'); return [0, taches(e) < 4 ? 'Fais les 4 préparatifs de la fusée' : 0, 0, 'Libère les vaches : tire sur les soucoupes', 'Va voir la soucoupe tombée', lg(e.cellules) < 3 ? 'Trouve les 3 piles vertes de Zoubi' : 'Rapporte les 3 piles à Zoubi', 'Protège Zoubi des robots', 'Ramène les vaches au pré avec la soucoupe', 'Monte en haut de la tour et décolle'][e.etape || 0] || 'Parle au Professeur Comète, au Cap Choops'; },
    ou: function () {
      var e = s('espace'), m = espace(), c; if (e.etape === 5 && lg(e.cellules) < 3) return proche([[412, -159], [312, -82], [342, -171]], function (i) { return a(e.cellules, i); });
      c = e.etape && m && m.O && m.cible ? m.cible() : null; return c ? p3(c[0], c[1]) : qui('comete', 369.5, -127);
    },
    combien: function () { var e = s('espace'); return e.etape === 1 ? sur(taches(e), 4) : e.etape === 3 ? sur(lg(e.vaches), 5) : e.etape === 5 ? sur(lg(e.cellules), 3) : e.etape === 7 ? sur(lg(e.enclos), 4) : ''; } });

  var PIL = ['Suis les traces vertes devant le portail nord', 'Tire sur les 4 moteurs du drone, au-dessus de la base', 'Vole les 3 plans dans le camp des zombies', 'Répare le boîtier, à côté de la Méga-Pile', 'Retrouve les 4 soldats perdus', 'Colle un aimant sur les 3 machines de l\'Usine Z', 'Allume les 5 veilleuses dans le camp des zombies'];
  Q({ id: 'megapile', ico: '🔋', nom: 'Le mystère de la Méga-Pile', gain: 'Zonzon devient ton ami', etat: function () { var p = s('pile'); return p.i >= 7 ? 3 : !quete().baseAlly ? 0 : et(0, p.i || p.pris); },
    quoi: function () { var p = s('pile'), i = p.i || 0; return p.pris > i ? PIL[i] : 'Parle au Professeur Volt, à la base militaire'; },
    ou: function () {
      var p = s('pile'), i = p.i || 0, R = window.MCPile && window.MCPile.REG, q; if (!(p.pris > i) || i === 1 || i === 3) return qui('mc-volt', -93.3, 146, 23);
      if (!R) return p3(-116, 73, 23); q = i === 0 ? R.PISTE[Math.min(5, p.piste || 0)] : i === 2 ? R.CAMP : i === 4 ? R.PERDUS : i === 5 ? R.USINE : R.NUIT; return q.length ? p3(q[0], q[1], 23) : p3(q.x, q.z, 23);
    },
    combien: function () { return sur(s('pile').i || 0, 7); } });

  var TPI = [[-366, -452], [-312, -484], [-374, -404]], EPO = ['chevaliers', 'romains', 'dinos'];
  function aiguilles() { var M = window.MCMondes, E = window.MCEpoques, n = 0, i, e, q; if (M && M.lire && E && E.mondes) for (i = 0; i < 3; i++) { e = M.lire(EPO[i], 'quetes'); q = E.mondes[EPO[i]]; if (e && q && (e.fini > 0 || q.S && e.k >= q.S.length)) n++; } return n; }
  Q({ id: 'horloge', ico: '⏰', nom: 'L\'horloge de Tocante', gain: 'Une voiture à remonter le temps', etat: function () { var t = s('tempo'); return et(t.fin, t.vu); },
    quoi: function () { var t = s('tempo'); return !t.vu ? 'Parle à Tocante, à l\'Atelier du Temps' : !t.ok ? lg(t.p) < 3 ? 'Trouve les 3 pièces autour de l\'atelier' : 'Rapporte les 3 pièces à Tocante' : aiguilles() < 3 ? 'Prends la voiture et cherche les 3 aiguilles dans le passé' : 'Rapporte les 3 aiguilles à Tocante'; },
    ou: function () { var t = s('tempo'); return t.vu && !t.ok && lg(t.p) < 3 ? proche(TPI, function (i) { return a(t.p, i); }) : t.ok && !t.fin && aiguilles() < 3 ? p3(-347.4, -420) : qui('tocante', -336, -432); },
    combien: function () { var t = s('tempo'); return !t.vu ? '' : sur(t.ok ? aiguilles() : lg(t.p), 3); } });
});
