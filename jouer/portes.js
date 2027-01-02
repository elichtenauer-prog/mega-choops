/* MEGA CHOOPS - LES PORTES DES MONDES (31 décembre 2026) : retrouver facilement l'entrée de chaque autre monde.
   Sur la carte (M) : une pastille 🌀 à chaque entrée et la liste des mondes à droite. On touche un nom : un rayon et une flèche mènent à sa porte.
   Rien n'est écrit dans la sauvegarde. Appelé par terres-vie.js (ouvrirCarte), branché par outils/brancher-corrections.py. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var O, G, I, K, ray, fl, but = null, hyp = Math.hypot, PI = Math.PI;
  function histoire() { var h = OC.modules.filter(function (m) { return m.id === 'histoire'; })[0]; return h && h.s || {}; }
  function liste() {
    var m = G.meta, p2 = m.part2 || {}, c = OC.cite && OC.cite.REG, r = m.places && m.places.river, L = [], f = window.MCFut, cap = OC.lieuDe('cap');
    function a(id, ico, nom, q, ou, y) { if (q) L.push({ id: id, ico: ico, nom: nom, x: q.x, z: q.z, y: y == null ? q.y : y, ou: ou }); }
    a('cristal', '💎', 'Monde de Cristal', m.crystalGate, 'la grande porte de cristal, à côté de Grand-Ville', 23);
    a('neant', '🌑', 'Monde du Néant', m.portal, 'le portail en haut, sur l\'Île de départ (monte par la route du ciel)');
    a('palais', '🏆', 'Caverne d\'Or', m.palaceDoor, 'la porte dorée au bord du lac');
    a('crypte', '⚔️', 'La Crypte', m.cryptWell, 'saute dans le puits du Village des Prés');
    a('chaos', '🌈', 'Arène du Chaos', m.megaPortal, 'le grand portail de Grand-Ville');
    a('grisaille', '🌀', 'Royaume Grisaille et Abysses', p2.faille, 'la Faille, au centre de Grand-Ville. Les Abysses : en sous-marin, depuis le port de Grisaille');
    a('abime', '🕳️', 'L\'Abîme', r, 'la rivière souterraine : laisse-toi emporter par le courant', 22);
    if (f && f.PORTE) a('futur', '🤖', 'Le Futur, an 2226', { x: f.PORTE[0], y: f.PORTE[1], z: f.PORTE[2] }, f.porteOuverte && f.porteOuverte() ? 'la porte de Bip, à Choops-sur-Mer' : 'la porte de Bip, à Choops-sur-Mer. Elle s\'allume quand le Grand Cœur est réparé, ou quand toutes tes missions sont finies');
    if (window.MCEpoques) a('epoques', '🚗', 'Le Passé (chevaliers, Romains, dinosaures)', { x: -347, y: 23, z: -420 }, 'la voiture à voyager dans le temps, au nord de Choops-sur-Mer');
    if (cap) a('lune', '🚀', 'L\'Espace et la Lune', { x: cap.x, y: 23, z: cap.z }, 'la fusée du Cap Choops, chez le Professeur Comète');
    a('titanic', '🚢', 'Le Titanic', { x: -520, y: 22, z: -582 }, 'la plateforme de la Fosse, en pleine mer, chez le Commandant Hublot');
    a('atlantide', '🏛️', 'Atlantide, la Cité perdue', { x: (c ? c.X : 64) + 13, y: 22, z: (c ? c.Z : 640) + 11.5 }, 'sous l\'eau, l\'ascenseur dans le petit dôme d\'Atlantis (il faut un masque)');
    return L;
  }
  function viser(l) { but = l; ray.position.set(l.x, Math.max(20, (l.y || 23) - 2), l.z); O.toast(l.ico + ' ' + l.nom + ' : ' + l.ou, '#c9b3ff', true); }
  OC.portes = {
    liste: liste, viser: viser,
    carte: function (el, d, q, X, Z, fermer) {
      var L = liste(), st = document.createElement('div'); q.textAlign = 'center';
      L.forEach(function (l) { q.beginPath(); q.arc(X(l.x), Z(l.z), 15, 0, 2 * PI); q.fillStyle = '#7a4dff'; q.strokeStyle = but && but.id === l.id ? '#ffd34d' : '#fff'; q.lineWidth = 4; q.fill(); q.stroke(); q.font = '18px sans-serif'; q.fillStyle = '#fff'; q.fillText(l.ico, X(l.x), Z(l.z) + 6); });
      st.className = 'mc-portes'; st.innerHTML = '<b>🌀 Les autres mondes</b><i>Touche un nom : je te montre le chemin.</i>';
      L.forEach(function (l) { var b = document.createElement('button'); b.textContent = l.ico + ' ' + l.nom; b.title = l.ou; if (but && but.id === l.id) b.className = 'on'; b.addEventListener('click', function (e) { e.stopPropagation(); fermer(); viser(l); }); st.appendChild(b); });
      d.insertBefore(st, d.lastChild);
    }
  };
  OC.module({
    id: 'portes', init: function (o) {
      O = o; G = o.game; I = o.I; K = o.K; ray = K.beam(0xb48cff, 70, 1.1); ray.visible = false; O.racine.add(ray);
      // dans Pause, loin de chez soi : un bouton pour rentrer, pour ne jamais rester coincé dans un autre monde
      var carte = document.querySelector('#pause .card'), rep = carte && carte.querySelector('[data-resume]'), pause = document.getElementById('pause');
      if (rep) {
        var bm = document.createElement('button'); bm.className = 'btn alt'; bm.id = 'mc-rentrer'; bm.textContent = '🏠 Rentrer dans mon monde'; bm.style.display = 'none'; rep.parentNode.insertBefore(bm, rep.nextSibling);
        bm.addEventListener('click', function () { G.resume(); window.MCMondes.retour(); });
        new MutationObserver(function () { bm.style.display = window.MCMondes && window.MCMondes.dedans() ? '' : 'none'; }).observe(pause, { attributes: true, attributeFilter: ['class'] });
      }
      fl = document.createElement('div'); fl.id = 'mc-porte-but'; fl.style.display = 'none'; (document.getElementById('hud') || document.body).appendChild(fl);
      var s = document.createElement('style'); s.textContent = '#tv-carte .mc-portes{margin-top:8px;max-width:270px;max-height:54vh;overflow:auto}#tv-carte .mc-portes b{display:block;color:#d9c8ff;font-size:17px}#tv-carte .mc-portes i{display:block;font-style:normal;font-size:13px;opacity:.85;margin-bottom:4px}#tv-carte .mc-portes button{display:block;width:100%;text-align:left;margin:4px 0 0;padding:6px 10px;font-size:14px;background:#4a35a0;color:#fff;border-radius:10px}#tv-carte .mc-portes button.on{background:#ffd34d;color:#2a2238}#mc-porte-but{position:absolute;left:50%;top:64px;transform:translateX(-50%);background:rgba(27,20,56,.86);border:3px solid #b48cff;border-radius:14px;color:#fff;font:800 15px var(--text,sans-serif);padding:4px 12px;white-space:nowrap;pointer-events:none}#mc-porte-but span{display:inline-block;margin-right:8px;color:#ffd34d}@media(max-height:480px){#mc-porte-but{top:46px;font-size:12px}#tv-carte .mc-portes{max-height:46vh}#tv-carte .mc-portes button{font-size:12px;padding:4px 8px}}'; document.head.appendChild(s);
    },
    update: function () {
      var on = !!but && I.world === 'iles' && !O.dansFosse; ray.visible = on; if (!on) { if (fl.style.display !== 'none') fl.style.display = 'none'; if (but && I.world !== 'iles') but = null; return; }
      var p = G.player.vehicle ? G.player.vehicle.pos : G.player.pos, dx = but.x - p.x, dz = but.z - p.z, d = hyp(dx, dz); if (d < 5 && Math.abs(p.y - but.y) < 8) { but = null; fl.style.display = 'none'; ray.visible = false; return; }
      var a = Math.atan2(-dx, -dz) - G.player.yaw, t = Math.round(d) + ' m'; fl.style.display = ''; if (!fl.firstChild || fl.dataset.id !== but.id) { fl.dataset.id = but.id; fl.innerHTML = '<span>⬆</span><em style="font-style:normal"></em>'; } fl.firstChild.style.transform = 'rotate(' + (-a * 180 / PI).toFixed(0) + 'deg)'; if (fl.dataset.t !== t) { fl.dataset.t = t; fl.lastChild.textContent = but.nom + ' : ' + t; }
    }
  });
})();
