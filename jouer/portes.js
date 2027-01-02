/* MEGA CHOOPS - LES PORTES DES MONDES (31 décembre 2026) : retrouver facilement l'entrée de chaque autre monde.
   Ici, seulement la LISTE des entrées ; la carte (carte.js, touche M) les montre et guide le joueur jusqu'à la porte.
   Une porte encore fermée n'est jamais montrée : dernier argument de a() = vrai si le joueur peut entrer.
   Rien n'est écrit dans la sauvegarde. Branché par outils/brancher-corrections.py. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var O, G, I;
  function histoire() { var h = OC.modules.filter(function (m) { return m.id === 'histoire'; })[0]; return h && h.s || {}; }
  function liste() {
    var m = G.meta, p2 = m.part2 || {}, c = OC.cite && OC.cite.REG, r = m.places && m.places.river, L = [], f = window.MCFut, cap = OC.lieuDe('cap');
    function a(id, ico, nom, q, ou, y, ouverte) { if (q) L.push({ id: id, ico: ico, nom: nom, x: q.x, z: q.z, y: y == null ? q.y : y, ou: ou, ferme: ouverte === false }); }
    function boss(n) { return !!(I.bossesDone && I.bossesDone.has(n)); }
    a('cristal', '💎', 'Monde de Cristal', m.crystalGate, 'la grande porte de cristal, à côté de Grand-Ville', 23, boss('gelidor') || !!I.quest.crystalWorld);
    a('neant', '🌑', 'Monde du Néant', m.portal, 'le portail en haut, sur l\'Île de départ (monte par la route du ciel)', null, !!I.portalOpen);
    a('palais', '🏆', 'Caverne d\'Or', m.palaceDoor, 'la porte dorée au bord du lac', null, !!(I.gatesOpen && I.gatesOpen.has('palace')));
    a('crypte', '⚔️', 'La Crypte', m.cryptWell, 'saute dans le puits du Village des Prés');
    a('chaos', '🌈', 'Arène du Chaos', m.megaPortal, 'le grand portail de Grand-Ville', null, boss('vortax') || !!I.quest.crown);
    a('grisaille', '🌀', 'Royaume Grisaille et Abysses', p2.faille, 'la Faille, au centre de Grand-Ville. Les Abysses : en sous-marin, depuis le port de Grisaille', null, boss('vortax'));
    a('abime', '🕳️', 'L\'Abîme', r, 'la rivière souterraine : laisse-toi emporter par le courant', 22);
    if (f && f.PORTE) a('futur', '🤖', 'Le Futur, an 2226', { x: f.PORTE[0], y: f.PORTE[1], z: f.PORTE[2] }, 'la porte de Bip, à Choops-sur-Mer', null, !f.porteOuverte || !!f.porteOuverte());
    if (window.MCMetro) { a('metro', '🚇', 'Le Métro des Choops', { x: -48, y: 23, z: 13 }, 'une bouche de métro dans chaque ville ; la plus proche du départ est à Grand-Ville'); a('egouts', '🐀', 'Les Égouts', window.MCMetro.decouvert('egouts') && { x: -351, y: 22, z: -277 }, 'une plaque d\'égout dans une rue de Choops-sur-Mer'); a('cryptroi', '👑', 'Catacombes et crypte du roi', window.MCMetro.decouvert('crypte') && { x: 148, y: 23, z: 119 }, 'la dalle entrouverte, au fond du cimetière'); }
    if (window.MCEpoques) a('epoques', '🚗', 'Le Passé (chevaliers, Romains, dinosaures)', { x: -347, y: 23, z: -420 }, 'la voiture à voyager dans le temps, au nord de Choops-sur-Mer');
    if (cap) a('lune', '🚀', 'L\'Espace et la Lune', { x: cap.x, y: 23, z: cap.z }, 'la fusée du Cap Choops, chez le Professeur Comète');
    a('titanic', '🚢', 'Le Titanic', { x: -520, y: 22, z: -582 }, 'la plateforme de la Fosse, en pleine mer, chez le Commandant Hublot');
    a('atlantide', '🏛️', 'Atlantide, la Cité perdue', { x: (c ? c.X : 64) + 13, y: 22, z: (c ? c.Z : 640) + 11.5 }, 'l\'ascenseur doré dans le petit dôme d\'Atlantis, sous l\'eau. Il mène à la cité, même quand elle vole dans le ciel');
    return L;
  }
  // aller à une porte : c'est la carte qui guide (carte.js)
  OC.portes = { liste: liste, viser: function (l) { if (window.MCCarte) window.MCCarte.suivre('monde', l.id); } };
  OC.module({ id: 'portes', init: function (o) {
      O = o; G = o.game; I = o.I;
      // dans Pause, loin de chez soi : un bouton pour rentrer, pour ne jamais rester coincé dans un autre monde
      var carte = document.querySelector('#pause .card'), rep = carte && carte.querySelector('[data-resume]'), pause = document.getElementById('pause'); if (!rep) return;
      var bm = document.createElement('button'); bm.className = 'btn alt'; bm.id = 'mc-rentrer'; bm.textContent = '🏠 Rentrer dans mon monde'; bm.style.display = 'none'; rep.parentNode.insertBefore(bm, rep.nextSibling);
      bm.addEventListener('click', function () { G.resume(); window.MCMondes.retour(); });
      new MutationObserver(function () { bm.style.display = window.MCMondes && window.MCMondes.dedans() ? '' : 'none'; }).observe(pause, { attributes: true, attributeFilter: ['class'] });
    }
  });
})();
