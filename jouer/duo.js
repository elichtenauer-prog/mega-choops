/* MEGA CHOOPS - Jouer à plusieurs, jusqu'à 4, avec des gens qu'on connaît (décembre 2026, 4 joueurs depuis janvier 2027)
   Un joueur invite : le jeu lui donne un code de 4 dessins. Ses amis choisissent les 4 mêmes dessins
   et arrivent dans SON monde : on se voit, on construit ensemble, on se fait coucou, on se lance des défis.
   Sécurité enfants : 4 joueurs au plus, aucun texte libre (que des signes tout faits), code valable 15 minutes.
   Les invités jouent la partie de l'hôte (mêmes missions, mêmes monstres : voir duo-missions.js) avec leurs propres affaires.
   En partant, chacun retrouve SA partie, avec ce qu'il a gagné.
   Qui est qui : 'h' l'hôte, 'i', 'j', 'k' les invités. Un invité n'envoie qu'à l'hôte, qui fait passer aux autres :
   ['@', de, message] vient d'un autre invité, ['>', pour, message] est destiné à un seul joueur.
   Dans ce fichier, `amis` contient tous les autres joueurs et `ami` celui dont on s'occupe à cet instant (sinon le plus proche).
   Branché par outils/brancher-duo.py. Serveur : api/duo4.php (mise en relation, puis liaison directe). */
(function () {
  'use strict';

  var VERSION = 4;           // tous les joueurs doivent avoir la même
  var API = '../api/duo4.php';
  var ICONES = [['🐉', 'dragon'], ['🍕', 'pizza'], ['🚀', 'fusée'], ['🐸', 'grenouille'], ['⭐', 'étoile'], ['🦄', 'licorne'], ['🍌', 'banane'], ['🤖', 'robot'],
    ['🐙', 'pieuvre'], ['🌈', 'arc-en-ciel'], ['🎸', 'guitare'], ['🍩', 'donut'], ['🦖', 'dino'], ['⚽', 'ballon'], ['🐧', 'pingouin'], ['🔥', 'feu']];
  var HEROS = ['Léo', 'Maya', 'Nao', 'Zoé'];
  var SIGNES = [['👋', 'Coucou !'], ['😂', 'Ha ha !'], ['👍', 'Bravo !'], ['❤️', 'Merci !'], ['🆘', 'À l\'aide !'], ['🎉', 'Youpi !']];
  var MONDES = { iles: 'les îles', neant: 'le Monde du Néant', palais: 'la Caverne d\'Or', chaos: 'l\'Arène du Chaos', grisaille: 'le Royaume Grisaille', cristal: 'le Monde de Cristal' };
  var CLE = 'megachoops-save-v4', REPRISE = 'megachoops-reprise-import';   // la sauvegarde du jeu, et « reprends-la tout de suite » après un rechargement
  var MAX_MONDE = 24e6;      // taille maximale acceptée pour le monde de l'ami (lettres)

  /* ---------- réglages ---------- */
  var ENVOI = 5;             // ma position part tous les 5 calculs (12 fois par seconde)
  var RETARD = 125, RETARD_MAX = 1300;   // l'ami est montré avec un petit retard (ms) pour bouger sans à-coups ; il s'allonge tout seul si la liaison est irrégulière
  var SILENCE = 9000;        // sans nouvelles depuis ce temps (ms), l'ami "dort"
  var PERDU = 150000;        // sans nouvelles depuis ce temps (ms), le duo s'arrête
  var PRES = 7;              // à moins de 7 m de son ami, les cœurs remontent plus vite
  var SOIN = 4;              // points de vie par seconde près de son ami
  var REJOINDRE = 8;         // secondes entre deux "rejoindre mon ami"
  var BLOCS_SECONDE = 400;   // blocs par seconde acceptés de l'ami (une grosse explosion en fait 300)
  var BLOCS_RAFALE = 3000;   // réserve pour une rafale
  var BLOCS_MONDE = 250000;  // au-delà, le monde de l'hôte n'accepte plus de blocs de l'ami (sa sauvegarde doit rester petite)
  var SIEGES = { car: [-.38, 1, .2], gunjeep: [-.38, 1, .25], kart: [0, .55, .1], plane: [0, 1.15, .35], jet: [0, 1.35, .9], heli: [0, 1, -.4], tank: [0, 2.1, 0, 1], dino: [0, 2.35, .3] };

  var COULEURS = { h: '#ffd34d', i: '#7fe6ff', j: '#ff9ad5', k: '#9dff8a' }, TEINTES = { h: 0xffd34d, i: 0x7fe6ff, j: 0xff9ad5, k: 0x9dff8a };   // une couleur par joueur
  var PRIVE = { h: 1, w0: 1, w: 1, w1: 1, b: 1, n: 1, x: 1, '@': 1, '>': 1 };   // ne passe jamais d'un invité à l'autre
  function rang(id) { return 'hijk'.indexOf(id); }   // en cas d'hésitation, le plus petit rang décide

  function r2(n) { return Math.round(n * 100) / 100; }
  function r3(n) { return Math.round(n * 1000) / 1000; }
  function alea(n) { return Math.floor(Math.random() * n); }
  function angleCourt(a, b, k) { var d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * k; }
  function ent(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  function nb(n) { return typeof n === 'number' && isFinite(n); }

  /* =====================================================================
     LA LIAISON : trois façons de se parler, choisies toutes seules
       local  : plusieurs fenêtres du même navigateur (essai sans serveur)
       rtc    : liaison directe entre deux appareils (le serveur ne sert qu'à se trouver)
       relais : si le direct ne passe pas, les messages transitent par le serveur du site
     L'hôte ('h') est au centre : un canal par invité ('i', 'j', 'k'). Un invité n'a qu'un canal, vers l'hôte.
     ===================================================================== */
  var INVITES = ['i', 'j', 'k'];
  function creerLien(cb) {
    var L = { role: '', moi: '', code: null };
    var mort = false, local = location.protocol === 'file:' || /[?&]duo=local\b/.test(location.search);
    var sansRtc = /[?&]duo=relais\b/.test(location.search);
    var bc = null, monId = String(Math.random()).slice(2);
    var canaux = {}, cle = null, sortie = [], sonde = null, enCours = false, veille = null, ouvertJusqua = 0;

    function dit(nom) { try { if (cb[nom]) cb[nom].apply(null, Array.prototype.slice.call(arguments, 1)); } catch (e) { console.warn('[duo]', e); } }
    function liste() { return Object.keys(canaux).map(function (k) { return canaux[k]; }); }
    function canal(id, jeton) { return canaux[id] = { id: id, jeton: jeton, mode: '', ouvert: false, mort: false, pc: null, dc: null, relais: false, glaces: [], decrit: false, minuterie: null, traces: {}, dernier: {} }; }
    function recu(c, m) { if (mort || c.mort || !Array.isArray(m)) return; dit('message', m, c.id); }
    function ouvrir(c, mode) { if (mort || c.mort) return; c.mode = mode; if (c.ouvert) return; c.ouvert = true; dit('ouvert', c.id, mode); }
    function couper(c) { c.mort = true; c.ouvert = false; clearTimeout(c.minuterie); try { if (c.dc) c.dc.close(); } catch (e) { } try { if (c.pc) c.pc.close(); } catch (e) { } if (canaux[c.id] === c) delete canaux[c.id]; }
    function eteindre() { mort = true; clearTimeout(sonde); clearInterval(veille); liste().forEach(couper); try { if (bc) bc.close(); } catch (e) { } }
    function finir(raison) { if (mort) return; eteindre(); cb.ferme(raison); }
    function perdre(c) { var etait = c.ouvert; couper(c); if (L.role === 'i') return finir('parti'); if (etait) dit('parti', c.id); }   // un invité s'en va : les autres restent

    /* ----- local : plusieurs fenêtres du même navigateur ----- */
    function ecouter(code) {
      try { bc = new BroadcastChannel('mc-duo4-' + code.join('.')); } catch (e) { return finir('serveur'); }
      bc.onmessage = function (e) {
        var d = e.data, c; if (!d || mort) return;
        if (L.role === 'h') {
          if (d.de === 'h') return;
          if (d.t === 'toc') {
            var n = INVITES.filter(function (x) { return !canaux[x]; })[0];
            if (!n) return bc.postMessage({ de: 'h', t: 'plein', id: d.de });
            c = canal(n, d.de); bc.postMessage({ de: 'h', t: 'entre', id: d.de, n: n }); return ouvrir(c, 'local');
          }
          c = liste().filter(function (x) { return x.jeton === d.de; })[0]; if (!c) return;
          if (d.t === 'm') recu(c, d.m); else if (d.t === 'fin') perdre(c);
        } else if (d.de === 'h' && (d.id === monId || d.id === '*')) {
          if (d.t === 'entre' && !canaux.h) { L.moi = d.n; ouvrir(canal('h', ''), 'local'); }
          else if (d.t === 'plein') finir('plein');
          else if (canaux.h && d.t === 'm') recu(canaux.h, d.m); else if (canaux.h && d.t === 'fin') finir('parti');
        }
      };
    }
    function localCreer() { local = true; L.role = L.moi = 'h'; L.code = [alea(16), alea(16), alea(16), alea(16)]; ecouter(L.code); if (!mort) dit('code', L.code, true); }
    function localRejoindre(c) {
      local = true; L.role = 'i'; L.code = c; ecouter(c); if (mort) return;
      bc.postMessage({ de: monId, t: 'toc' });
      setTimeout(function () { if (!canaux.h) finir('inconnu'); }, 1500);
    }

    /* ----- serveur du site ----- */
    function api(o) {
      return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(o), cache: 'no-store' }).then(function (r) {
        return r.text().then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { j = null; } if (!j || typeof j !== 'object') j = { ok: false, absent: chezMoi }; j.http = r.status; return j; });
      });
    }
    function versServeur(c, o) { var j = JSON.stringify(o); if (j.length > 19500) return; sortie.push([c.id, j]); if (sortie.length > 6000) sortie.splice(0, sortie.length - 6000); }
    // combien de temps avant la prochaine visite au serveur : souvent s'il porte le jeu, presque jamais si tout est en direct
    function besoin() {
      var l = liste(); if (l.some(function (c) { return c.relais; })) return 300; if (l.some(function (c) { return !c.ouvert; })) return 450;
      if (L.role === 'h') return !l.length ? 1000 : l.length < INVITES.length && Date.now() < ouvertJusqua ? 2500 : 15000; return 15000;
    }
    function sonder(ms) { clearTimeout(sonde); if (!mort) sonde = setTimeout(tour, ms == null ? besoin() : ms); }
    var panneT = 0;   // coupure d'Internet : on réessaie pendant 2 minutes avant d'arrêter
    function garder(x) { return x[1].indexOf('{"m":["S"') !== 0 && x[1].indexOf('{"v":1') !== 0; }   // après une panne, les vieilles positions ne servent plus
    function patience() { var t = performance.now(); if (!panneT) panneT = t; return t - panneT < 120000; }
    function tour() {
      if (mort) return; if (enCours) return sonder(150);
      enCours = true; var m = [], poids = 0; while (sortie.length && m.length < 150 && poids < 700000) { poids += sortie[0][1].length; m.push(sortie.shift()); }
      liste().forEach(function (c) {
        for (var d in c.dernier) m.push([c.id, c.dernier[d]]); c.dernier = {};
        for (var k in c.traces) m.push([c.id, JSON.stringify({ v: 1, m: k ? ['@', k, ['S', c.traces[k]]] : ['S', c.traces[k]] })]); c.traces = {};
      });
      function rate(min) { enCours = false; sortie = m.filter(garder).concat(sortie); if (!patience()) return finir('serveur'); sonder(Math.max(besoin(), min)); }
      api({ a: 'echange', cle: cle, m: m }).then(function (j) {
        if (mort) return; if (j.fini || j.http === 410) return finir('parti'); if (!j.ok) return rate(1000);
        enCours = false; panneT = 0;
        if (L.role === 'h') places(j.ici || {});
        (j.m || []).forEach(function (x) { var c = canaux[x[0]], o; if (!c) return; try { o = JSON.parse(x[1]); } catch (e) { return; } signal(c, o); });
        sonder();
      }, function () { if (!mort) rate(1500); });
    }
    function places(ici) {   // qui est arrivé, qui est parti
      liste().forEach(function (c) { if (ici[c.id] !== c.jeton) { sortie = sortie.filter(function (x) { return x[0] !== c.id; }); perdre(c); } });
      INVITES.forEach(function (n) { if (ici[n] && !canaux[n] && !mort) apparier(canal(n, ici[n])); });
    }
    function signal(c, o) {
      if (!o || mort || c.mort) return;
      if (o.s) rtcSignal(c, o.s);
      else if (o.relais) passerRelais(c, true);
      else if (o.m) { if (!c.ouvert) passerRelais(c, true); recu(c, o.m); }
    }
    function apparier(c) {   // les deux appareils sont dans le salon : on tente la liaison directe
      dit('trouve', c.id);
      if (sansRtc || typeof RTCPeerConnection === 'undefined') return passerRelais(c);
      c.minuterie = setTimeout(function () { passerRelais(c); }, 9000);
      if (L.role === 'h') rtc(c);
    }
    function passerRelais(c, venuDeLAutre) {
      if (mort || c.mort || c.relais) return; if (c.mode === 'rtc' && c.dc && c.dc.readyState === 'open') return;
      c.relais = true; clearTimeout(c.minuterie);
      var pc = c.pc; c.pc = null; c.dc = null; try { if (pc) pc.close(); } catch (e) { }
      if (!venuDeLAutre) versServeur(c, { relais: 1 });
      ouvrir(c, 'relais'); sonder(300);
    }
    function rtc(c) {
      var pc; try { pc = c.pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }); } catch (e) { return passerRelais(c); }
      pc.onicecandidate = function (e) { if (e.candidate && !c.mort) versServeur(c, { s: { c: e.candidate.toJSON() } }); };
      pc.onconnectionstatechange = function () { if (c.pc === pc && pc.connectionState === 'failed') directPerdu(c); };
      if (L.role === 'h') {
        brancher(c, pc.createDataChannel('duo', { ordered: true }));
        pc.createOffer().then(function (o) { return pc.setLocalDescription(o); }).then(function () { versServeur(c, { s: { d: pc.localDescription.toJSON() } }); }).catch(function () { passerRelais(c); });
      } else pc.ondatachannel = function (e) { brancher(c, e.channel); };
    }
    function brancher(c, dc) {
      c.dc = dc;
      dc.onopen = function () { if (c.relais || mort || c.mort) return; clearTimeout(c.minuterie); ouvrir(c, 'rtc'); sonder(); };
      dc.onmessage = function (e) { var o; try { o = JSON.parse(e.data); } catch (x) { return; } recu(c, o); };
      dc.onclose = function () { if (dc === c.dc) directPerdu(c); };
    }
    function directPerdu(c) { if (mort || c.mort || c.relais) return; c.mode = ''; c.dc = null; passerRelais(c); }   // le direct est tombé en route : on continue par le serveur
    function rtcSignal(c, s) {
      if (c.relais) return;
      if (!c.pc) { if (L.role !== 'i') return; rtc(c); if (!c.pc) return; }
      var p = c.pc;
      if (s.d) {
        p.setRemoteDescription(s.d).then(function () {
          c.decrit = true; c.glaces.forEach(function (x) { p.addIceCandidate(x).catch(function () { }); }); c.glaces = [];
          if (s.d.type === 'offer') return p.createAnswer().then(function (a) { return p.setLocalDescription(a); }).then(function () { versServeur(c, { s: { d: p.localDescription.toJSON() } }); sonder(200); });
        }).catch(function () { passerRelais(c); });
      } else if (s.c) { if (c.decrit) p.addIceCandidate(s.c).catch(function () { }); else c.glaces.push(s.c); }
    }

    // une demande qui échoue est refaite deux fois ; l'essai entre deux fenêtres ne sert que sur un ordinateur sans le serveur du site
    var chezMoi = /^(localhost|127\.|\[?::1)/.test(location.hostname);
    function insister(o, n) { return api(o).catch(function (e) { if (mort || n <= 0) throw e; return new Promise(function (r) { setTimeout(r, 1200); }).then(function () { return insister(o, n - 1); }); }); }
    L.creer = function () {
      if (local) return localCreer();
      insister({ a: 'creer' }, 2).then(function (j) {
        if (mort) return;
        if (j.absent || chezMoi && (j.http === 404 || j.http === 405)) return localCreer();   // pas de serveur ici : essai entre deux fenêtres
        if (!j.ok) return finir(j.attendre ? 'attendre' : 'serveur');
        cle = j.cle; L.code = j.code; L.role = L.moi = 'h'; ouvertJusqua = Date.now() + 9e5; dit('code', j.code, false); sonder(1000);
      }, function () { if (mort) return; if (chezMoi) localCreer(); else finir('serveur'); });
    };
    L.rejoindre = function (c) {
      if (local) return localRejoindre(c);
      insister({ a: 'rejoindre', code: c }, 1).then(function (j) {
        if (mort) return;
        if (j.absent || chezMoi && (j.http === 404 || j.http === 405)) return localRejoindre(c);
        if (!j.ok) return finir(j.attendre ? 'attendre' : j.plein ? 'plein' : 'inconnu');
        cle = j.cle; L.role = 'i'; L.moi = j.n; L.code = c; apparier(canal('h', '')); sonder(500);
      }, function () { if (mort) return; if (chezMoi) localRejoindre(c); else finir('serveur'); });
    };
    // l'hôte veut inviter encore quelqu'un : le même code remarche 15 minutes
    L.rouvrir = function () { if (mort || L.role !== 'h' || local || !cle || ouvertJusqua - Date.now() > 6e5) return; api({ a: 'ouvrir', cle: cle }).then(function (j) { if (j.ok) { ouvertJusqua = Date.now() + 9e5; sonder(500); } }, function () { }); };
    L.renvoyer = function (id) { var c = canaux[id]; if (!c) return; if (cle) api({ a: 'liberer', cle: cle, n: id }).catch(function () { }); if (bc) bc.postMessage({ de: 'h', t: 'fin', id: c.jeton }); couper(c); };
    L.envoyer = function (id, m) {
      var c = canaux[id]; if (mort || !c || !c.ouvert) return;
      if (c.mode === 'local') { try { bc.postMessage(L.role === 'h' ? { de: 'h', t: 'm', id: c.jeton, m: m } : { de: monId, t: 'm', m: m }); } catch (e) { } return; }
      if (c.mode === 'rtc' && c.dc && c.dc.readyState === 'open') { try { c.dc.send(JSON.stringify(m)); } catch (e) { } return; }
      var de = m[0] === '@' ? m[1] : '', x = de ? m[2] : m, t = x[0];
      if (t === 's') { var l = c.traces[de] || (c.traces[de] = []); l.push(x); if (l.length > 12) l.shift(); }   // en relais, toutes les positions depuis le dernier envoi partent ensemble
      else if (t === 'S') c.traces[de] = (c.traces[de] || []).concat(x[1]).slice(-12);
      else if (t === 'ms' || t === 'v' || t === 'as') { var j = JSON.stringify({ v: 1, m: m }); if (j.length < 19500) c.dernier[de + t] = j; }   // en relais, seul le dernier état compte
      else if (t !== 'k' || !sortie.length) versServeur(c, { m: m });
    };
    L.fermer = function () {
      if (mort) return;
      try { if (bc) bc.postMessage(L.role === 'h' ? { de: 'h', t: 'fin', id: '*' } : { de: monId, t: 'fin' }); } catch (e) { }
      if (cle) { try { var b = JSON.stringify({ a: 'quitter', cle: cle }); if (!(navigator.sendBeacon && navigator.sendBeacon(API, b))) api({ a: 'quitter', cle: cle }).catch(function () { }); } catch (e) { } }
      eteindre();
    };
    L.mode = function () { var l = liste(); return l.some(function (c) { return c.mode === 'relais'; }) ? 'relais' : l.length ? l[0].mode : ''; };
    L.places = function () { return INVITES.length - liste().length; };
    // petit signe de vie, même quand le jeu est en pause ou la fenêtre derrière une autre
    veille = setInterval(function () { liste().forEach(function (c) { if (c.ouvert) L.envoyer(c.id, ['k']); }); }, 2500);
    return L;
  }

  var CSS =
    '#mc-duo .card{max-width:760px}#mc-duo h1{font-size:64px;margin:0 0 4px}#mc-duo p{font:800 19px/1.4 Nunito,sans-serif;margin:8px auto;max-width:620px}' +
    '#mc-duo .dz{display:none}#mc-duo .dz.on{display:block}' +
    '#mc-duo .code{display:flex;justify-content:center;gap:12px;margin:14px 0 6px}' +
    '#mc-duo .code div{width:112px;padding:8px 0 6px;border-radius:18px;background:#fff8e6;color:#1b1438;box-shadow:0 6px 0 #0d0921;font:800 15px Nunito,sans-serif;text-align:center}' +
    '#mc-duo .code div b{display:block;font-size:54px;line-height:1.1;font-weight:400}#mc-duo .code div.vide{background:#ffffff33;color:#fff;box-shadow:none;border:3px dashed #ffffff88;box-sizing:border-box}' +
    '#mc-duo .grille{display:grid;grid-template-columns:repeat(8,1fr);gap:8px;max-width:640px;margin:10px auto}' +
    '#mc-duo .grille button{pointer-events:auto;cursor:pointer;border:0;border-radius:14px;background:#fff8e6;padding:6px 0 4px;font:800 11px Nunito,sans-serif;color:#1b1438;box-shadow:0 4px 0 #0d0921}' +
    '#mc-duo .grille button b{display:block;font-size:34px;line-height:1.15;font-weight:400}#mc-duo .grille button:active{transform:translateY(3px);box-shadow:0 1px 0 #0d0921}' +
    '#mc-duo .btn{font-size:26px;padding:12px 30px}#mc-duo .btn.alt{font-size:21px}#mc-duo .btn.petit{font-size:17px;padding:8px 20px}' +
    '#mc-duo .etat{color:#ffe066;min-height:28px}#mc-duo .err{color:#ff9a8a;min-height:26px}' +
    '#mc-duo .defis{display:flex;flex-wrap:wrap;justify-content:center;gap:4px}#mc-duo .score{font:400 30px "Lilita One",sans-serif;color:#ffe066;margin:6px 0}' +
    '#mc-duo .regles{text-align:left;font-size:16px;background:#ffffff1f;border-radius:14px;padding:10px 16px;max-width:600px;margin:10px auto}' +
    '#mc-duo .autres{font:800 17px Nunito,sans-serif;background:#ffffff1f;border-radius:14px;padding:8px 14px;max-width:600px;margin:8px auto}#mc-duo .autres b{font-size:26px;font-weight:400}#mc-duo .autres.hidden{display:none}#mc-duo-hud .j+.j{margin-top:5px;border-top:1px solid #ffffff2b;padding-top:4px}' +
    '#mc-duo-hud{position:absolute;left:16px;top:150px;padding:7px 12px 8px;border-radius:14px;background:#14102ccc;border:3px solid #7fe6ff;color:#fff;font:800 15px/1.35 Nunito,sans-serif;max-width:250px}' +
    '#mc-duo-hud.cache{display:none}#mc-duo-hud b{font:400 18px "Lilita One",sans-serif;color:#7fe6ff}#mc-duo-hud .fl{display:inline-block;font-size:20px;line-height:1;color:#ffe066;transition:transform .15s}' +
    '#mc-duo-hud small{display:block;font-size:12.5px;opacity:.9}#mc-duo-hud kbd{min-width:18px;font-size:13px;line-height:18px;padding:1px 5px 0;border-bottom-width:3px}' +
    '#mc-duo-hud .vie{display:block;height:7px;margin:3px 0;border-radius:5px;background:#ffffff33;overflow:hidden}#mc-duo-hud .vie i{display:block;height:100%;background:#5bd75b}#mc-duo-hud .role{color:#ffe066}' +
    '#mc-duo-hud .defi{color:#ffe066;font-size:15px;margin-top:3px}' +
    '#mc-duo-nuit{position:fixed;inset:0;z-index:40;background:#0d0921;display:none;place-items:center;text-align:center;font:400 44px/1.25 "Lilita One",sans-serif;color:#ffe066;pointer-events:none}#mc-duo-nuit.on{display:grid}' +
    '#mc-duo-signes{position:absolute;left:50%;bottom:150px;transform:translateX(-50%);display:none;gap:8px;padding:8px;border-radius:16px;background:#14102ce6;border:3px solid #7fe6ff;pointer-events:auto}#mc-duo-signes.on{display:flex}' +
    '#mc-duo-signes button{pointer-events:auto;cursor:pointer;width:58px;height:58px;border:0;border-radius:12px;background:#fff8e6;font-size:32px;padding:0;touch-action:manipulation}' +
    '#mc-duo-t{position:absolute;display:none;pointer-events:auto;touch-action:manipulation;-webkit-user-select:none;user-select:none}' +
    'html.touch #mc-duo-t.on{display:flex;gap:6px;left:calc(var(--sl,0px) + 166px);top:calc(var(--st,0px) + 113px)}' +
    '#mc-duo-t button{pointer-events:auto;width:44px;height:44px;border-radius:12px;border:3px solid #7fe6ff;background:#14304acc;font-size:22px;padding:0;color:#fff}' +
    'html.touch #mc-duo-hud{top:calc(var(--st,0px) + 6px);left:calc(50% + 92px);font-size:12px;padding:3px 8px 4px;border-width:2px;max-width:calc(50vw - 215px);min-width:96px;white-space:nowrap;overflow:hidden}html.touch #mc-duo-hud b{font-size:14px}html.touch #mc-duo-hud small{display:none}html.touch #mc-duo-hud .defi{font-size:12px;margin:0}html.touch #mc-duo-hud .fl{font-size:15px}' +
    'html.touch #mc-duo-signes{bottom:auto;top:calc(var(--st,0px) + 206px);left:calc(var(--sl,0px) + 8px);transform:none}html.touch #mc-duo-signes button{width:46px;height:46px;font-size:25px}' +
    'html.touch #mc-duo h1{font-size:40px}html.touch #mc-duo p{font-size:16px}html.touch #mc-duo .code div{width:78px}html.touch #mc-duo .code div b{font-size:38px}' +
    '@media (max-height:520px){#mc-duo h1{font-size:34px}#mc-duo .grille button b{font-size:26px}#mc-duo .code div b{font-size:34px}#mc-duo .regles{display:none}}';

  window.MCDuo = function (g, K) {
    var I = K.I, W = g.world, P = g.player, V3 = K.V3;
    var D = { etat: 'off', role: '', moi: '', lien: null, get mode() { return D.lien ? D.lien.mode() : ''; } };   // etat : off, attente (code affiché), entree, lie (reliés, on prépare), jeu
    var amis = {};             // ce qu'on sait de chaque autre joueur, par lettre
    var ami = null;            // celui dont on s'occupe maintenant ; le reste du temps, le plus proche
    var score = {};            // défis gagnés, par lettre
    var tic = 0, dernierProfil = '', moiPret = false;
    var tmp = new V3(), tmp2 = new V3();
    var mondeRecu = null, mondeT = 0;   // le monde de l'ami, morceau par morceau
    var enAttente = [];        // ce que l'ami fait pendant que je m'installe chez lui
    var visite = null;         // invité : { mienne (ma partie), debut, prets }
    var M = null;              // les missions à deux (duo-missions.js)

    function dire(texte, couleur, gros) { K.emit('hud:toast', { text: texte, color: couleur || '#7fe6ff', big: !!gros }); }
    function annonce(titre, texte, sous, couleur) { K.emit('hud:popup', { title: titre, text: texte, sub: sous || '', color: couleur || '#7fe6ff' }); }
    function son(nom, vol) { try { g.audio.play(nom, { vol: vol == null ? 1 : vol }); } catch (e) { } }
    function tous() { return Object.keys(amis).sort(function (a, b) { return rang(a) - rang(b); }).map(function (k) { return amis[k]; }); }
    function presents() { return tous().filter(function (a) { return a.la; }); }   // ceux qui jouent vraiment avec moi
    function avec(a, f) { var av = ami; ami = a; try { return f(a); } finally { ami = av && amis[av.id] === av ? av : tous()[0] || null; } }
    function envoyer(m, pour) {   // à tout le monde, ou à un seul
      if (!D.lien) return;
      if (D.role !== 'h') return D.lien.envoyer('h', pour ? ['>', pour, m] : m);
      if (pour) return D.lien.envoyer(pour, m);
      tous().forEach(function (a) { if (a.la || m[0] === 'b') D.lien.envoyer(a.id, m); });
    }
    function nomTous() { var l = presents(); return l.length > 1 ? l.slice(0, -1).map(function (a) { return a.nom || 'un ami'; }).join(', ') + ' et ' + (l[l.length - 1].nom || 'un ami') : nomAmi(); }
    function choisirAmi() {   // le plus proche, sans changer d'avis à chaque pas
      var l = presents(), m = null, md = 1e18; if (!l.length) { ami = tous()[0] || null; return; }
      l.forEach(function (a) { var d = (a.monde === I.world && a.points.length ? a.dist : 1e6) + (a === ami ? -4 : 0) + rang(a.id) * .01; if (d < md) { md = d; m = a; } }); ami = m;
    }
    function enJeu() { return I.mode !== 'menu' && !!W.track; }
    function nomAmi() { return ami && ami.nom ? ami.nom : 'Ton ami'; }

    /* =====================================================================
       LE MONDE : chaque bloc posé ou cassé part chez l'ami
       ===================================================================== */
    var distant = 0;           // > 0 pendant qu'on applique un changement venu de l'ami
    var fileBlocs = [];        // mes changements pas encore envoyés
    var fileMonde = '', meublesVus = '';
    function envoyerBlocs() { var f = fileBlocs; fileBlocs = []; for (var i = 0; i < f.length; i += 3200) envoyer(['e', f.slice(i, i + 3200), fileMonde]); }
    var poser0 = W.set, MM = window.MCMondes;   // le chargeur de mondes range à part les blocs de chaque monde
    W.set = function (x, y, z, n) {
      poser0.call(this, x, y, z, n);
      if (distant || !this.track) return;
      if (D.etat !== 'jeu') return; if (fileBlocs.length && fileMonde !== I.world) envoyerBlocs(); fileMonde = I.world; fileBlocs.push(x, y, z, n);
    };
    // Les blocs venus de l'ami : seulement de vrais blocs, pas plus vite qu'un joueur ne peut construire ou faire exploser,
    // et jamais au point de faire grossir la sauvegarde sans fin.
    var connus = {}; connus[0] = 1; Object.keys(K.blocs || {}).forEach(function (k) { connus[K.blocs[k]] = 1; });
    var credit = 0, creditT = 0;
    function poserListe(l, sansLimite) {
      var t = performance.now(); credit = Math.min(BLOCS_RAFALE, credit + (t - creditT) / 1000 * BLOCS_SECONDE); creditT = t;
      for (var i = 0; i + 3 < l.length; i += 4) {
        var x = l[i], y = l[i + 1], z = l[i + 2], n = l[i + 3];
        if (!ent(x) || !ent(y) || !ent(z) || !ent(n) || y < -64 || y > 255 || !connus[n] || Math.abs(x) > 1e5 || Math.abs(z) > 1e5) continue;
        if ((MM ? MM.bloc(x, y, z) : W.get(x, y, z)) === n) continue;                       // rien ne change : rien à retenir
        if (!sansLimite) { if (credit < 1 || W.edits.size >= BLOCS_MONDE) return; credit--; }
        W.set(x, y, z, n);
      }
    }
    // l'ami construit dans un nouveau monde où je ne suis pas : ses blocs m'y attendent
    function garderAilleurs(id, l) {
      var t = performance.now(), ok = []; credit = Math.min(BLOCS_RAFALE, credit + (t - creditT) / 1000 * BLOCS_SECONDE); creditT = t;
      for (var i = 0; i + 3 < l.length && credit >= 1; i += 4) { var x = l[i], y = l[i + 1], z = l[i + 2], n = l[i + 3]; if (!ent(x) || !ent(y) || !ent(z) || !connus[n] || y < -64 || y > 255 || Math.abs(x) > 1e5 || Math.abs(z) > 1e5) continue; credit--; ok.push(x, y, z, n); }
      if (ok.length) MM.garderBlocs(id, ok, BLOCS_MONDE);
    }
    function meubles() { try { return g.furniture ? g.furniture.serialize() : []; } catch (e) { return []; } }
    function meubleValide(m) { return Array.isArray(m) && typeof m[0] === 'string' && ent(m[1]) && ent(m[2]) && ent(m[3]) && m[2] >= 0 && m[2] <= 255 && Math.abs(m[1]) < 1e5 && Math.abs(m[3]) < 1e5 && ent(m[4]) && m[4] >= 0 && m[4] <= 3 && (m[8] == null || typeof m[8] === 'string') && (m[9] == null || ent(m[9])); }
    function poserMeubles(l) { if (!g.furniture || !Array.isArray(l)) return; try { g.furniture.deserialize(l.filter(meubleValide).slice(0, 600)); } catch (e) { console.warn('[duo] meubles', e); } }
    function degager() {   // si je me retrouve dans un bloc, je monte
      for (var i = 0; i < 40 && (W.solid(P.pos.x, P.pos.y + .2, P.pos.z) || W.solid(P.pos.x, P.pos.y + 1.4, P.pos.z)); i++) P.pos.y += 1;
    }
    /* Invité : j'arrive chez mon ami. Le jeu charge SA partie sur une page toute neuve, avec mes affaires à moi. */
    function vierge() { return I.mode === 'menu' && !W.track && !visite; }
    function maPartie() { try { var t = JSON.parse(localStorage.getItem(CLE)); return t && t.v === 4 && t.player && t.gs && t.missions ? t : null; } catch (e) { return null; } }
    function verifierMonde(d) {   // la partie de l'ami : on ne garde que des valeurs simples et de vrais blocs
      var e = d && Array.isArray(d.edits) ? d.edits : [], l = [], i, x, y, z, n;
      if (d) d.edits = [];
      d = window.MCDuoMissions.propre(d);
      if (!d || d.v !== 4 || !d.gs || !d.missions || !d.pickups || !d.player) return null;
      for (i = 0; i + 3 < e.length && l.length < 4e6; i += 4) { x = e[i]; y = e[i + 1]; z = e[i + 2]; n = e[i + 3]; if (ent(x) && ent(y) && ent(z) && y >= 0 && y <= 255 && connus[n] && Math.abs(x) <= 1e5 && Math.abs(z) <= 1e5) l.push(x, y, z, n); }
      d.edits = l;
      ['crystals', 'milestones', 'medals', 'keys', 'gatesOpen', 'bossesDone', 'chests'].forEach(function (k) { if (!Array.isArray(d.gs[k])) d.gs[k] = []; });
      if (!d.gs.quest || typeof d.gs.quest !== 'object') d.gs.quest = {};
      ['crystals', 'lootTaken'].forEach(function (k) { if (!Array.isArray(d.pickups[k])) d.pickups[k] = []; });
      if (!Array.isArray(d.quizzes)) d.quizzes = []; d.quizzes = d.quizzes.filter(function (q) { return Array.isArray(q) && q.length === 3; });
      d.missions.i = ent(d.missions.i) ? Math.max(0, Math.min(g.missions.list.length - 1, d.missions.i)) : 0;
      d.mods = d.mods && typeof d.mods === 'object' ? d.mods : {}; if (Array.isArray(d.mods.furniture)) d.mods.furniture = d.mods.furniture.filter(meubleValide).slice(0, 600); else delete d.mods.furniture;
      return d;
    }
    function arriver(texte, ou) {
      var hote; try { hote = verifierMonde(JSON.parse(texte)); } catch (e) { hote = null; }
      if (!hote || !vierge()) return arreter('serveur');
      var mienne = maPartie();
      if (!mienne) { mienne = JSON.parse(JSON.stringify(g.saver.collect())); mienne.player.pos = null; mienne.character = (ami.perso + rang(D.moi)) % 4; }   // jamais joué : je repartirai avec une partie à moi
      var v = window.MCDuoMissions.partieDeVisite(hote, mienne, mienne.character || 0), collecter = g.saver.collect;
      visite = { mienne: mienne, debut: null, ailesPretees: v.prets.ailes, avant: { m: (mienne.gs.medals || []).length, a: (mienne.player.items || []).slice(), i: mienne.missions.i || 0 } };
      distant++;
      try { g.saver.apply(v.partie); g.start(true); if (g.hud && g.hud.popupQueue) g.hud.popupQueue.length = 0; visite.debut = JSON.parse(JSON.stringify(collecter.call(g.saver))); visite.debut.edits = []; }
      catch (e) { console.warn('[duo] arrivée', e); visite = null; location.reload(); return; }
      finally { distant--; g.saver.loading = false; }
      // à partir d'ici, « sauvegarder » veut dire : MA partie, plus ce que j'ai gagné chez mon ami
      g.saver.collect = function () { return bilan(collecter.call(g.saver)).partie; };
      visite.collecter = collecter;
      if (D.mode === 'local') g.saver.blocked = true;   // deux fenêtres du même navigateur partagent la même sauvegarde : l'invitée n'écrit rien
      meublesVus = JSON.stringify(meubles()); mondeT = 0;
      enDuo();
      if (Array.isArray(ou) && nb(ou[0]) && nb(ou[1]) && nb(ou[2])) { I.mode = 'playing'; allerVers(ou[0], ou[1], ou[2], String(ou[3]), true); }
      var l = enAttente; enAttente = []; l.forEach(function (x) { recevoir(x[0], x[1]); });
    }
    function bilan(fin) {
      var f = {}; for (var k in fin) f[k] = k === 'edits' ? [] : fin[k];
      var r = window.MCDuoMissions.rentrer(visite.mienne, visite.debut, f);
      if (visite.ailesPretees && !(M && M.ailesGagnees())) r.partie.player.wings = false;
      return r;
    }
    /* Invité : je rentre. Ma partie est écrite, puis le jeu la recharge sur une page neuve. */
    function rentrerChezMoi(texte) {
      var local = g.saver.blocked, r = null, mot = texte;
      try {
        r = bilan(visite.collecter.call(g.saver)); var a = visite.avant, plus = [];
        var armes = r.partie.player.items.filter(function (x) { return a.a.indexOf(x) < 0; }).length, med = r.partie.gs.medals.length - a.m;
        if (r.avance > 0) plus.push(r.avance + (r.avance > 1 ? ' missions' : ' mission')); if (armes > 0) plus.push(armes + (armes > 1 ? ' nouvelles armes' : ' nouvelle arme')); if (med > 0) plus.push(med + (med > 1 ? ' médailles' : ' médaille'));
        if (plus.length) mot = 'Tu rapportes : ' + plus.join(', ') + ' !';
        if (!local) g.saver.save();
      } catch (e) { console.warn('[duo] retour', e); }
      g.saver.blocked = true;
      try { if (!local) { if (maPartie()) sessionStorage.setItem(REPRISE, '1'); sessionStorage.setItem('mc-duo-retour', mot); } } catch (e) { }
      if (nuit) { nuit.textContent = '🏠 Tu rentres dans ton monde…'; nuit.classList.add('on'); }
      // sans Internet, recharger la page donnerait une page d'erreur : on attend que le site réponde
      var essai = 0; setTimeout(function revenir() {
        if (local || !/^http/.test(location.protocol)) return location.reload();
        fetch(location.href.split('#')[0], { method: 'HEAD', cache: 'no-store' }).then(function (x) { if (!x.ok && x.status >= 500) throw 0; location.reload(); }).catch(function () { essai++; if (nuit) nuit.textContent = '📡 Internet est coupé. Ta partie est gardée : je te ramène chez toi dès qu\'il revient…'; setTimeout(revenir, Math.min(8000, 1500 * essai)); });
      }, 900);
    }
    // Meubles : on n'envoie que ce qui a changé (posé, enlevé, ouvert), jamais la liste entière.
    function cleMeuble(m) { return m[1] + ',' + m[2] + ',' + m[3] + ',' + (m[8] || 'iles'); }
    function envoyerMeubles() {
      var s = JSON.stringify(meubles()); if (s === meublesVus) return;
      var avant = {}, apres = {}, plus = [], moins = [];
      try { JSON.parse(meublesVus || '[]').forEach(function (m) { avant[cleMeuble(m)] = JSON.stringify(m); }); } catch (e) { }
      var l = JSON.parse(s); l.forEach(function (m) { var k = cleMeuble(m); apres[k] = 1; if (avant[k] !== JSON.stringify(m)) plus.push(m); });
      Object.keys(avant).forEach(function (k) { if (!apres[k]) moins.push(k); });
      meublesVus = s;
      for (var i = 0; i < Math.max(plus.length, moins.length); i += 40) envoyer(['f', plus.slice(i, i + 40), moins.slice(i, i + 40)]);
    }
    function recevoirMeubles(plus, moins) {
      if (!g.furniture || !Array.isArray(plus) || !Array.isArray(moins)) return;
      plus = plus.filter(meubleValide).slice(0, 40); moins = moins.filter(function (k) { return typeof k === 'string'; }).slice(0, 40);
      if (!plus.length && !moins.length) return;
      var ote = {}; moins.forEach(function (k) { ote[k] = 1; }); plus.forEach(function (m) { ote[cleMeuble(m)] = 1; });
      var l = meubles().filter(function (m) { return !ote[cleMeuble(m)]; }).concat(plus);
      distant++; try { poserMeubles(l); } finally { distant--; }
      // ce que j'ai changé de mon côté et pas encore envoyé reste à envoyer
      var vus = {}; try { JSON.parse(meublesVus || '[]').forEach(function (m) { vus[cleMeuble(m)] = m; }); } catch (e) { }
      moins.forEach(function (k) { delete vus[k]; }); plus.forEach(function (m) { vus[cleMeuble(m)] = m; });
      meublesVus = JSON.stringify(Object.keys(vus).map(function (k) { return vus[k]; }));
    }
    function envoyerMonde(a) {   // hôte : toute ma partie part chez cet invité (sans mes affaires à moi)
      if (fileBlocs.length) envoyerBlocs(); if (D.etat === 'jeu') envoyerMeubles();
      var d = g.saver.collect(), p = P.vehicle ? P.vehicle.pos : P.pos, s;
      d.player = { wings: P.hasWings }; d.mods = Object.assign({}, d.mods); delete d.mods.boutique; if (d.mods.mondes) { d.mods.mondes = Object.assign({}, d.mods.mondes); d.mods.mondes.a = null; } d.pickups = Object.assign({}, d.pickups, { drops: [] });
      s = JSON.stringify(d); meublesVus = JSON.stringify(meubles());
      var n = Math.ceil(s.length / 9000); envoyer(['w0', n], a.id);
      for (var i = 0; i < n; i++) envoyer(['w', s.slice(i * 9000, (i + 1) * 9000)], a.id);
      envoyer(['w1', [r2(p.x), r2(p.y), r2(p.z), I.world]], a.id);
      a.mondeT = performance.now();
    }

    /* =====================================================================
       L'AMI : son personnage chez moi
       ===================================================================== */
    function nouvelAmi(id) {
      return amis[id] = { id: id, la: false, pret: false, mondeT: 0, profil: null, couleur: COULEURS[id], pv: '', place: 0, vehPassager: null, placeDite: null, ens: false, nonDefi: false, perso: 0, nom: '', armure: 0, or: 0, ailes: false, objet: 'pickaxe', monde: 'iles', pause: false,
        vu: performance.now(), points: [], x: 0, y: 0, z: 0, yaw: 0, pitch: 0, bits: 1, veh: -1, vr: null,
        look: null, lookS: '', lookFait: null, modele: null, modelePerso: -1, etiquette: null, etiquetteTexte: '', bulle: null, bulleT: 0, phare: null,
        marche: 0, vitesse: 0, vx: 0, vy: 0, vz: 0, lu: null, ref: null, refN: 1e12, refT: 0, retard: 0, coups: 0, tirs: 0, dist: 0, tenu: '', tenue: '', vehLocal: null, visible: false, vie: null, aTerre: false };
    }
    function construire() {
      var a = ami; if (!a) return;
      if (a.modele && a.modelePerso === a.perso) return;
      var ancien = a.modele;
      var m = K.hero(g.textures, a.perso); m.rotation.order = 'YXZ'; m.visible = false; g.scene.add(m);
      if (ancien) { m.position.copy(ancien.position); g.scene.remove(ancien); }
      a.modele = m; a.modelePerso = a.perso; a.tenu = ''; a.tenue = ''; a.lookFait = null; a.etiquette = null; a.etiquetteTexte = ''; a.bulle = null;
      a.phare = K.beam(TEINTES[a.id] || 0x7fe6ff, 90, .45); a.phare.visible = false; m.add(a.phare);
    }
    function habiller() {
      var a = ami, m = a.modele, u = m.userData;
      var t = a.or ? 'or' : a.armure >= 4 ? 'fer' : 'rien';
      if (t !== a.tenue) { a.tenue = t; a.lookFait = null; try { K.armure(m, t === 'or' ? 'gold' : t === 'fer'); } catch (e) { } }
      if (a.lookS !== a.lookFait && g.boutique && g.boutique.habiller) { a.lookFait = a.lookS; if (a.look) { try { g.boutique.habiller(m, a.look, t === 'or' ? 'gold' : t === 'fer'); } catch (e) { } } }
      if (u.wings) u.wings.visible = !!a.ailes;
      if (a.objet !== a.tenu && u.hand) {
        a.tenu = a.objet; u.hand.clear();
        try { var o = K.tenir(a.objet, K.armes[a.objet]); o.rotation.x = -Math.PI / 2; u.hand.add(o); } catch (e) { }
      }
      var texte = (a.pause ? '⏸ ' : performance.now() - a.vu > SILENCE ? '💤 ' : '') + nomAmi();
      if (texte !== a.etiquetteTexte) {
        if (a.etiquette) m.remove(a.etiquette);
        a.etiquette = K.label(texte, a.couleur, .6); a.etiquette.position.set(0, 2.45, 0); m.add(a.etiquette); a.etiquetteTexte = texte;
      }
    }
    function oublier(a) { avec(a, lacherVehicule); if (a.modele) { g.scene.remove(a.modele); if (a.modele.parent) a.modele.parent.remove(a.modele); } delete amis[a.id]; if (ami === a) ami = tous()[0] || null; }
    function retirer(id, raison) {   // un joueur s'en va, les autres continuent
      var a = amis[id]; if (!a) return; var la = a.la, nom = a.nom || 'Ton ami';
      if (M && la) avec(a, function () { M.parti(a); });
      if (defi && la && (defi.d.par === id || presents().length < 2)) { nettoyerDefi(); dire('Le défi est arrêté', '#ffd34d'); }
      oublier(a);
      if (D.role === 'h') tous().forEach(function (b) { if (b.la) D.lien.envoyer(b.id, ['x', id]); });
      if (la) { dire('👋 ' + nom + (raison === 'perdu' ? ' a perdu la connexion' : ' est parti'), '#ffd34d', true); if (tous().length) ecran.relie(); }
    }
    /* ['s', heure de l'ami, x, y, z, yaw, pitch, bits, véhicule, rx, ry, rz]
       Chaque position porte l'heure à laquelle elle a été vécue : peu importe si le réseau la livre en retard ou par paquets,
       on la rejoue au bon rythme. Le retard d'affichage suit la régularité de la liaison (direct : 0,15 s ; secours : 0,5 s). */
    function lireEtat(m) {
      var a = ami; if (!a) return;
      for (var i = 1; i <= 7; i++) if (!nb(m[i])) return;
      if (typeof m[8] !== 'string' || m[8].length > 40) return;
      if (Math.abs(m[2]) > 1e5 || Math.abs(m[4]) > 1e5 || m[3] < -200 || m[3] > 2000 || Math.abs(m[5]) > 1e4 || Math.abs(m[6]) > 4) return;
      var p = { T: m[1], x: m[2], y: m[3], z: m[4], yaw: m[5], pitch: m[6], bits: m[7] | 0, veh: m[7] & 16 ? '' : m[8], pv: m[7] & 16 ? m[8] : '', place: m[7] & 16 && ent(m[9]) ? Math.max(0, Math.min(9, m[9])) : 0, vr: nb(m[9]) && nb(m[10]) && nb(m[11]) ? [m[9], m[10], m[11]] : null, fig: nb(m[12]) ? m[12] : null, saut: false };
      var t = performance.now(), ec = t - p.T, d = a.points.length ? a.points[a.points.length - 1] : null;
      if (d && p.T <= d.T) { if (p.T > d.T - 3000) return; d = null; }
      if (a.ref === null || !d || ec - a.ref > 2000 || p.T - d.T > 2000) { a.points.length = 0; a.ref = ec; a.refN = ec; a.refT = t; a.lu = null; a.retard = 0; d = null; }   // il revient d'une pause : on repart de zéro
      if (ec < a.ref) a.ref = ec; if (ec < a.refN) a.refN = ec;
      if (t - a.refT > 5000) { a.ref = a.refN; a.refN = ec; a.refT = t; }   // le trajet le plus rapide des dernières secondes sert de repère
      a.retard = Math.min(RETARD_MAX, Math.max(ec - a.ref, a.retard - (d ? (p.T - d.T) * .02 : 0)));
      if (d) { var e = Math.hypot(p.x - d.x, p.y - d.y, p.z - d.z); p.saut = e > 9 && e / (p.T - d.T) * 1000 > 130; }   // téléportation : pas de glissade
      a.points.push(p); if (a.points.length > 80) a.points.shift();
    }
    function placerAmi(dt) {
      var a = ami; if (!a || !a.modele) return;
      var pts = a.points, m = a.modele, u = m.userData;
      var memeMonde = a.monde === I.world && pts.length > 0;
      var cache = defi && defi.type === 'cache' && defi.phase === 'yeux' && defi.role === 'cherche' && defi.d.par === a.id;
      if (!memeMonde || cache) { m.visible = false; a.visible = false; lacherVehicule(); return; }
      // l'heure à laquelle on montre l'ami : elle avance au rythme du jeu et se recale en douceur, sans jamais sauter
      var but = performance.now() - a.ref - a.retard - RETARD, i = 0, pas = dt * 1000;
      if (a.lu === null || Math.abs(but - a.lu) > 1500) a.lu = but; else a.lu += pas + Math.max(-.25 * pas, Math.min(.25 * pas, (but - a.lu - pas) * .06));
      while (pts.length > 2 && pts[1].T < a.lu - 300) pts.shift();
      while (i < pts.length - 1 && pts[i + 1].T <= a.lu) i++;
      var p0 = pts[i], p1 = pts[i + 1] || p0, k = 0, fini = p1 === p0;
      if (!fini) k = p1.saut ? 0 : Math.max(0, Math.min(1, (a.lu - p0.T) / (p1.T - p0.T)));
      var bouge = !fini && !p1.saut && a.lu >= p0.T, h = bouge ? 1000 / (p1.T - p0.T) : 0, l = Math.min(1, dt * 12);
      a.x = p0.x + (p1.x - p0.x) * k; a.y = p0.y + (p1.y - p0.y) * k; a.z = p0.z + (p1.z - p0.z) * k;
      a.vx += ((p1.x - p0.x) * h - a.vx) * l; a.vy += ((p1.y - p0.y) * h - a.vy) * Math.min(1, dt * 20); a.vz += ((p1.z - p0.z) * h - a.vz) * l;
      a.yaw = angleCourt(p0.yaw, p1.yaw, k); a.pitch = p0.pitch + (p1.pitch - p0.pitch) * k;
      var pe = k < .5 ? p0 : p1, avant = a.bits; a.bits = pe.bits; a.veh = pe.veh; a.pv = pe.pv; a.fig = pe.fig; a.place = pe.place; a.vr = pe.vr && p0.vr && p1.vr ? [angleCourt(p0.vr[0], p1.vr[0], k), angleCourt(p0.vr[1], p1.vr[1], k), angleCourt(p0.vr[2], p1.vr[2], k)] : pe.vr;
      if ((avant ^ a.bits) & 512) a.coups++;   // il vient de donner un coup
      a.vitesse = Math.hypot(a.vx, a.vz);
      a.dist = Math.hypot(a.x - P.pos.x, a.y - P.pos.y, a.z - P.pos.z);
      a.visible = true; m.visible = true;
      var sol = !!(a.bits & 1), plane = !!(a.bits & 2), n = Math.min(1, a.vitesse / 6);
      a.aTerre = !!(a.bits & 8);
      var va = a.bits & 16 && M ? vehicule(a.pv) : null; a.vehPassager = va; a.siege = null;
      if (va) {   // il est passager : je le pose sur son siège, dans mon exemplaire du véhicule
        lacherVehicule(); a.siege = M.placePassager(va, tmp, a.place); tmp.y -= .23; m.position.copy(tmp); if (va.kind === 'bat-goeland') va.model.getWorldQuaternion(m.quaternion); else M.orienter(va, m, a.yaw, !!(a.bits & 128), a.siege, a.assise || (a.assise = {}), dt);
        u.legL.rotation.x = u.legR.rotation.x = 1.45; u.armL.rotation.x = u.armR.rotation.x = Math.PI / 2.2 + a.pitch; u.armL.rotation.z = -.4; u.head.rotation.x = a.pitch * .7; if (u.wings) u.wings.visible = false;
      } else if (a.aTerre) { lacherVehicule(); m.position.set(a.x, a.y, a.z); m.rotation.set(-1.45, a.yaw, 0); u.legL.rotation.x = u.legR.rotation.x = u.armL.rotation.x = u.armR.rotation.x = .1; }
      else if (a.veh) { asseoir(a, m, u); }
      else {
        lacherVehicule();
        a.marche += dt * a.vitesse * 1.6;
        var j = sol ? Math.sin(a.marche) * n * .75 : .3;
        u.legL.rotation.x = j; u.legR.rotation.x = -j; u.armL.rotation.x = -j * .8;
        var arme = K.armes[a.objet] && K.armes[a.objet].kind === 'gun';
        if (arme) { u.armR.rotation.x = Math.PI / 2 + a.pitch; u.armL.rotation.x = Math.PI / 2.4 + a.pitch; u.armL.rotation.z = -.5; }
        else { u.armR.rotation.x = j * .8 + (a.bits & 4 ? Math.abs(Math.sin(I.time * 9)) * 1.6 : 0); u.armL.rotation.z = 0; }
        u.armR.rotation.z = 0;
        if (a.bulleT > 0 && a.bulleSigne === 0) { u.armL.rotation.x = 0; u.armL.rotation.z = -2.5 + Math.sin(I.time * 10) * .35; }   // coucou de la main
        u.head.rotation.x = a.pitch * .7;
        m.scale.x !== 1 && m.scale.setScalar(1);
        m.position.set(a.x, a.y, a.z);
        var vole = !sol && a.ailes && !(a.bits & 32), dy = angleCourt(0, a.yaw - (a.yawAv == null ? a.yaw : a.yawAv), 1) / Math.max(dt, .001); a.yawAv = a.yaw;
        a.pique = (a.pique || 0) + ((plane ? -.5 : vole ? -.2 : 0) - (a.pique || 0)) * Math.min(1, dt * 6); a.penche = (a.penche || 0) + ((vole ? Math.max(-.55, Math.min(.55, dy * .22)) : 0) - (a.penche || 0)) * Math.min(1, dt * 5);   // comme mon propre héros
        m.rotation.set(a.pique, a.yaw, a.penche);
        if (u.scarfTail) u.scarfTail.rotation.x = .2 + n * .6;
        if (u.wingL && u.wingR && u.wings) {
          var pli = !sol && plane ? .05 : !sol && a.ailes ? .35 : 1.45;
          u.wingL.rotation.y = pli; u.wingR.rotation.y = -pli; u.wings.scale.setScalar(!sol ? 1 : .6);
        }
      }
      var secret = defi && defi.type === 'cache' && defi.role === 'cherche' && defi.d.par === a.id;
      if (a.etiquette) a.etiquette.visible = !secret;
      if (a.phare) { a.phare.visible = a.dist > 28 && !secret; a.phare.rotation.set(0, 0, 0); }
      if (a.bulle) {
        a.bulleT -= dt;
        if (a.bulleT <= 0) { m.remove(a.bulle); a.bulle = null; }
        else a.bulle.position.y = 3.05 + Math.sin(I.time * 5) * .06;
      }
    }
    /* l'ami conduit : s'il est dans un véhicule que j'ai aussi, mon exemplaire suit le sien */
    // chaque véhicule a un nom fixe, le même chez les deux (sorte + numéro) : la liste, elle, peut changer d'ordre
    function nommer() {
      var l = g.vehicles.list, pris = null, i, v, n;
      for (i = 0; i < l.length; i++) { v = l[i]; if (v.duoNom) continue; if (!pris) { pris = {}; l.forEach(function (x) { if (x.duoNom) pris[x.duoNom] = 1; }); } n = 0; var q = (v.bqId ? 'bq-' : '') + v.kind; while (pris[q + '#' + n]) n++; v.duoNom = q + '#' + n; pris[v.duoNom] = 1; }
      return l;
    }
    function vehicule(nom) { var l = nommer(); for (var i = 0; i < l.length; i++) if (l[i].duoNom === nom) return l[i]; return null; }
    nommer();
    function asseoir(a, m, u) {
      var v = a.veh.indexOf('bq-') ? vehicule(a.veh) : null;   // la voiture de sport de la boutique n'existe pas chez moi
      if (v && P.vehicle === v) {   // montés en même temps au volant : le plus petit rang conduit, l'autre se retrouve à côté
        if (rang(D.moi) > rang(a.id) && M) { g.vehicles.exit(true); M.monter(v, true); } else v = null;
      }
      if (a.vehLocal && a.vehLocal !== v) lacherVehicule();
      u.legL.rotation.x = u.legR.rotation.x = 1.45; u.armL.rotation.x = u.armR.rotation.x = 1.05; u.armL.rotation.z = 0; u.head.rotation.x = 0;
      if (u.wings) u.wings.visible = false;
      if (!v) { m.position.set(a.x, a.y + .4, a.z); m.rotation.set(0, a.yaw, 0); return; }
      a.vehLocal = v;
      var nv = v.kind === 'bat-goeland' && window.MCOcean.navire; if (nv && !nv.autre && nv.suivre() && M) M.monter(v, true);   // le Goéland appareille chez moi aussi, et m'emmène si je suis à bord
      var saute = Math.hypot(v.pos.x - a.x, v.pos.y - a.y, v.pos.z - a.z) > 6; v.pos.set(a.x, a.y, a.z); v.yaw = a.yaw; if (v.vel && v.vel.set) v.vel.set(0, 0, 0); if (Object.prototype.hasOwnProperty.call(v, 'vy')) v.vy = 0;   // l'hélico calcule son vy : y écrire plantait tout le mode à plusieurs
      if (typeof v.visY === 'number') v.visY = a.y;
      if (a.fig != null && v.surf && v.surf.recoit) v.surf.recoit(a.fig);
      var mo = v.model;
      mo.position.set(a.x, a.y, a.z);
      if (a.vr) mo.rotation.set(a.vr[0], a.vr[1], a.vr[2], 'YXZ'); else mo.rotation.set(0, a.yaw, 0, 'YXZ');
      if (v._p0) { if (!a.vp) a.vp = { v: null, p: new V3(), q: mo.quaternion.clone() }; if (a.vp.v !== v) { a.vp.v = v; saute = true; } v._p0.copy(a.vp.p); v._q0.copy(a.vp.q); v._p1.copy(mo.position); v._q1.copy(mo.quaternion); a.vp.p.copy(mo.position); a.vp.q.copy(mo.quaternion); if (saute) { v._p0.copy(v._p1); v._q0.copy(v._q1); } }
      var s = SIEGES[v.kind], sm = !s && (v.d && v.d.siege || v.siege); if (sm && nb(sm.x)) s = [sm.x, sm.y, sm.z];   // les bateaux portent leur siège avec eux
      if (!s) { m.visible = false; return; }
      mo.updateMatrixWorld(true);
      tmp.set(s[0], s[1] - .78, s[2]); mo.localToWorld(tmp); m.position.copy(tmp);
      mo.getWorldQuaternion(m.quaternion);
      if (s[3]) { u.legL.rotation.x = u.legR.rotation.x = 0; u.armL.rotation.x = u.armR.rotation.x = 1.2; }
    }
    function lacherVehicule() { if (ami && ami.vehLocal) { var v = ami.vehLocal; ami.vehLocal = null; if (v.kind === 'bat-goeland') window.MCOcean.navire.lacher(); if (v.vel && v.vel.set) v.vel.set(0, 0, 0); if (ami.modele) ami.modele.quaternion.identity(); } }
    // on ne monte pas dans le véhicule que l'ami conduit
    var monter0 = g.vehicles.enter;
    g.vehicles.enter = function (v) {
      var pilote = D.etat === 'jeu' && presents().filter(function (a) { return a.vehLocal === v; })[0];
      if (pilote) return avec(pilote, function () { if (M && !M.monter(v)) dire('🚗 ' + nomAmi() + ' conduit déjà ce véhicule, et il n\'y a plus de place', '#ffd34d'); return false; });
      if (M && D.etat === 'jeu' && M.passager()) M.descendre(true);
      return monter0.apply(this, arguments);
    };

    /* =====================================================================
       CE QUE J'ENVOIE
       ===================================================================== */
    function profil() {
      var nom = ''; try { nom = String(K.prenom() || ''); } catch (e) { }
      var look = null; try { if (g.boutique && g.boutique.s && g.boutique.s.look) look = lookPropre(g.boutique.s.look); } catch (e) { }   // tenue achetée à la boutique, si elle existe
      return { c: P.character || 0, n: nom.slice(0, 16), a: P.armor || 0, o: P.armorTier ? 1 : 0, w: P.hasWings ? 1 : 0, i: P.item, m: I.world, p: I.mode === 'playing' ? 0 : 1, l: look };
    }
    function lookPropre(l) {   // un petit objet simple, rien d'autre
      if (!l || typeof l !== 'object' || Array.isArray(l)) return null;
      var o = {}, n = 0;
      for (var k in l) { var v = l[k]; if (++n > 16 || k.length > 24) break; if (!/^[A-Za-z0-9_]+$/.test(k)) continue; if (typeof v === 'string' ? /^[A-Za-z0-9_#\-]{0,24}$/.test(v) : typeof v === 'boolean' || nb(v) || v === null) o[k] = v; }
      return o;
    }
    function envoyerProfil(force) {
      var p = profil(), s = JSON.stringify(p);
      if (s === dernierProfil && !force) return;
      dernierProfil = s; envoyer(['p', p]);
    }
    function lireProfil(p) {
      if (!ami || !p || typeof p !== 'object') return; ami.profil = p;
      ami.perso = ent(p.c) ? ((p.c % 4) + 4) % 4 : 0;
      // prénom : des lettres seulement (pas de chiffres, donc pas de numéro), 12 au plus, et il ne change plus pendant le duo
      if (!ami.nomFixe) { var nom = typeof p.n === 'string' ? p.n.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ\-]/g, '').slice(0, 12) : ''; ami.nom = nom || HEROS[ami.perso]; ami.nomFixe = true; }
      ami.armure = nb(p.a) ? p.a : 0; ami.or = p.o ? 1 : 0; ami.ailes = !!p.w;
      ami.objet = typeof p.i === 'string' && K.armes[p.i] ? p.i : 'pickaxe';
      var mo = typeof p.m === 'string' && /^[a-z0-9_]{1,20}$/.test(p.m) ? p.m : 'iles'; if (mo !== ami.monde) { ami.points.length = 0; ami.ref = null; ami.monde = mo; } ami.pause = !!p.p;
      ami.look = lookPropre(p.l); ami.lookS = ami.look ? JSON.stringify(ami.look) : '';
      construire();
    }
    var tirs = 0, tirT = 0;
    var horloge = 0, viseT = 0, swingAv = 0, coup = 0, mondeDit = '';
    function gestes(dt) {   // ce que fait mon héros, regardé à chaque calcul pour ne rater aucun coup
      horloge += dt * 1000; var w = K.armes[P.item], gun = w && w.kind === 'gun', s = P.swing || 0;
      if (gun && !P.vehicle && (g.input.mouse.left || P.zoom || (P.recoil || 0) > .3)) viseT = 1.9; else viseT = Math.max(0, viseT - dt);
      if (s > swingAv + .1 && !gun) coup ^= 1; swingAv = s;
    }
    function envoyerEtat() {
      if (I.world !== mondeDit) { mondeDit = I.world; envoyerProfil(true); }
      var v = P.vehicle; if (v) nommer();
      var p = v ? v.pos : P.pos, ng = g.nager, ch = g.plus && g.plus.chargeur ? g.plus.chargeur(P.item) : null;
      var bits = (P.onGround ? 1 : 0) | (P.gliding ? 2 : 0) | (P.breaking && P.breaking.p > 0 ? 4 : 0) | (M && M.aTerre() ? 8 : 0) | (M && M.passager() ? 16 : 0) |
        (!v && ng && ng.nage ? 32 : 0) | (!v && ng && ng.surface ? 64 : 0) | (viseT > 0 ? 128 : 0) | (ch && ch.recharge > 0 ? 256 : 0) | (coup ? 512 : 0) | (v && v.surf && v.surf.pose.mode !== 'couche' ? 1024 : 0);
      var pv = !v && M ? M.passager() : null; if (pv) nommer();
      var m = ['s', Math.round(horloge), r2(p.x), r2(p.y), r2(p.z), r3(v ? v.yaw : P.yaw), r3(P.pitch), bits, v ? v.duoNom : pv ? pv.duoNom : '']; if (pv) m.push(M.place());
      if (v && v.model) { var r = v.model.rotation; m.push(r3(r.x), r3(r.y), r3(r.z)); if (v.surf && v.surf.envoi) m.push(v.surf.envoi()); }   // la figure en cours (skatepark.js)
      envoyer(m);
    }

    /* =====================================================================
       SIGNES, REPÈRE, REJOINDRE
       ===================================================================== */
    function bulle(texte) { return K.label(texte, '#ffffff', .62, 'rgba(20,16,44,0.9)'); }
    function signe(i) {
      if (D.etat !== 'jeu' || !SIGNES[i]) return;
      envoyer(['m', i]); dire('Tu dis : ' + SIGNES[i][0] + ' ' + SIGNES[i][1], '#ffffff'); son('coin', .35);
    }
    function recevoirSigne(i) {
      if (!ami || !SIGNES[i] || !ami.modele) return;
      if (ami.bulle) ami.modele.remove(ami.bulle);
      ami.bulle = bulle(SIGNES[i][0] + ' ' + SIGNES[i][1]); ami.bulle.position.set(0, 3.05, 0); ami.modele.add(ami.bulle); ami.bulleT = 4; ami.bulleSigne = i;
      dire(nomAmi() + ' : ' + SIGNES[i][0] + ' ' + SIGNES[i][1], ami.couleur); son('coin', .5);
    }
    var reperes = [];
    function repere(x, y, z, deMoi) {
      var gr = new K.Group(); gr.position.set(x, y, z);
      gr.add(K.beam(deMoi ? 0xffffff : TEINTES[ami.id], 60, .5));
      var e = K.label(deMoi ? '📍 Ici !' : '📍 ' + nomAmi() + ' : viens voir !', deMoi ? '#ffffff' : ami.couleur, 1.1); e.position.y = 3.2; gr.add(e);
      g.scene.add(gr); reperes.push({ g: gr, t: 12, monde: I.world });
      while (reperes.length > 8) g.scene.remove(reperes.shift().g);
    }
    function montrer() {   // "viens voir" : un rayon de lumière là où je regarde
      if (D.etat !== 'jeu' || I.mode !== 'playing') return;
      var o = P.aimOrigin(tmp), d = P.aimDir(tmp2), h = W.raycast(o, d, 90);
      var x, y, z;
      if (h) { x = h.x + .5; y = h.y + 1; z = h.z + .5; } else { x = P.pos.x; y = P.pos.y; z = P.pos.z; }
      envoyer(['g', r2(x), r2(y), r2(z), I.world]); repere(x, y, z, true); son('coin', .35);
      dire('📍 Tu montres cet endroit à ' + nomTous(), '#ffffff');
    }
    var rejoindreT = 0;
    function hautDe(x, z, h, b) {   // comme topAt, mais voit aussi les profondeurs (sous-sol.js)
      var t = W.topAt(x, z, h, Math.max(0, b)), y; if (t > -900 || b >= 0 || !W.sous || I.world !== 'iles') return t;
      for (y = Math.min(-1, Math.floor(h)); y >= Math.max(-64, b); y--) if (W.solid(x, y, z)) return y;
      return t;
    }
    function solSous(x, y, z) { var t = hautDe(x, z, Math.min(255, y + 2), y - 40); return t > -900 ? t : null; }
    function allerVers(x, y, z, monde, muet) {   // me pose à côté de ce point ; faux si c'est impossible
      if (I.mode !== 'playing') return false;
      if (g.arena) { if (!muet) dire('⚔️ Finis d\'abord ton combat !', '#ffd34d'); return false; }
      var MW = window.MCMondes;   // les nouveaux mondes (mondes.js) se chargent à part : le voyage demande un petit écran de chargement
      if (monde !== I.world && MW && (MW.dedans() || MW.existe(monde))) {
        if (monde === 'espace') { if (!muet) dire('🚀 ' + nomAmi() + ' vole vers la Lune : attends l\'atterrissage', '#ffd34d'); return false; }
        if (MW.existe(monde)) return MW.aller(monde, { arrivee: { x: x, y: y, z: z } });
        if (monde === 'iles') return MW.retour({ x: x, y: y, z: z });
        if (!muet) dire('🌀 Reviens d\'abord sur la carte', '#ffd34d'); return false;
      }
      if (monde !== I.world) {
        var ws = g.meta.worldSpawns || {};
        if (monde !== 'iles' && !Object.prototype.hasOwnProperty.call(MONDES, monde) && !Object.prototype.hasOwnProperty.call(ws, monde)) { if (!muet) dire('🌀 ' + nomAmi() + ' est dans un monde secret : prends le même passage que lui', '#ffd34d'); return false; }
        g.goTo(monde, monde === 'iles' ? { x: x, y: y, z: z } : undefined);
        if (I.world !== monde) return false;
      }
      var AB = window.MCOcean && MCOcean.abysses, zone = AB && I.world === 'iles' && AB.dans(x) ? AB.zoneDe(x, z) : null;   // les abysses (Titanic, Atlantide) se construisent quand on y descend
      if (zone && (AB.act !== zone || AB.charge)) { if (AB.charge) return false; if (P.vehicle) g.vehicles.exit(true); return AB.aller(zone.id, MCOcean.j, [x, y, z, 0]); }
      if (zone && MCOcean.eau(x, y + .5, z)) { if (P.vehicle) g.vehicles.exit(true); P.pos.set(x + 1, y + .2, z); P.vel.set(0, 0, 0); degager(); return true; }
      var s = solSous(x, y, z), OC = window.MCOcean;
      if (s == null && OC && OC.type && I.world === 'iles' && OC.type(x, z) && y - OC.fond(x, z) < 45) s = OC.fond(x, z) - 1;   // au large et au désert, le sol n'est posé qu'autour de moi : on le calcule
      if (s == null) { if (monde !== 'iles') return true; if (!muet) dire('☁️ ' + nomAmi() + ' est dans les airs : attends qu\'il se pose', '#ffd34d'); return false; }
      if (P.vehicle) g.vehicles.exit(true);
      // une place libre à côté de lui
      var place = null;
      for (var i = 0; i < 8 && !place; i++) {
        var a = i * Math.PI / 4 + 1, px = x + Math.cos(a) * 1.8, pz = z + Math.sin(a) * 1.8, t = hautDe(px, pz, Math.min(255, y + 3), y - 6);
        if (t > -900 && !W.solid(px, t + 1.2, pz) && !W.solid(px, t + 2.2, pz)) place = [px, t + 1.05, pz];
      }
      if (!place) place = [x, Math.max(y, s + 1.05), z];
      P.pos.set(place[0], place[1], place[2]); P.vel.set(0, 0, 0); P.padFlight = null; degager();
      P.yaw = Math.atan2(-(x - P.pos.x), -(z - P.pos.z));
      try { g.flash(); son('portal', .6); } catch (e) { }
      return true;
    }
    // à plusieurs, on rejoint le plus proche de ceux qui ne sont pas déjà à côté de moi
    function aRejoindre() { var l = presents().filter(function (a) { return a.points.length; }), d = function (a) { return a.monde === I.world ? a.dist : 1e5; }; l.sort(function (a, b) { return d(a) - d(b); }); return l.filter(function (a) { return d(a) > 12; })[0] || l[0] || null; }
    function rejoindre(id) {
      if (D.etat !== 'jeu') return; var a = typeof id === 'string' && amis[id] || aRejoindre(); if (!a) return;
      if (defi) return dire('⏳ Pas pendant un défi !', '#ffd34d');
      if (!a.points.length) return;
      avec(a, function () {
        if (I.time < rejoindreT) return dire('⏳ Encore ' + Math.ceil(rejoindreT - I.time) + ' s avant de pouvoir rejoindre ' + nomAmi(), '#ffd34d');
        var p = a.points[a.points.length - 1], v = a.vehLocal || a.vehPassager;
        if (v && v.kind === 'bat-goeland' && a.monde === I.world && M) { if (P.vehicle) return dire('⚓ Descends d\'abord de ton véhicule', '#ffd34d'); if (M.monter(v)) rejoindreT = I.time + REJOINDRE; return; }   // en pleine mer : on arrive sur le pont
        if (allerVers(p.x, p.y, p.z, a.monde)) { rejoindreT = I.time + REJOINDRE; dire('🚀 Te voilà à côté de ' + nomAmi() + ' !', '#5bd75b'); }
      });
    }

    /* =====================================================================
       LES DÉFIS : course, chasse aux étoiles, cache-cache
       L'hôte tient les comptes : c'est lui qui dit qui a gagné.
       ===================================================================== */
    var defi = null;   // { type, phase, t, role, ... }
    var NOMS = { course: '🏁 Course', etoiles: '⭐ Chasse aux étoiles', cache: '🙈 Cache-cache' };
    var nuit = null;
    function endroitLibre(cx, cy, cz, rMin, rMax) {
      for (var i = 0; i < 60; i++) {
        var a = Math.random() * Math.PI * 2, r = rMin + Math.random() * (rMax - rMin), x = Math.floor(cx + Math.cos(a) * r) + .5, z = Math.floor(cz + Math.sin(a) * r) + .5;
        var t = W.topAt(x, z, Math.min(255, cy + 45), Math.max(1, cy - 45));
        if (t < 1 || W.isWater(x, t + 1, z) || W.isWater(x, t, z) || W.solid(x, t + 1, z) || W.solid(x, t + 2, z)) continue;
        return [x, t + 1, z];
      }
      return null;
    }
    function proposer(type) {
      if (D.etat !== 'jeu' || !ami) return 'Tu n\'es pas encore relié à un ami.';
      if (defi) return 'Un défi est déjà en cours.';
      if (g.arena) return 'Finis d\'abord ton combat.';
      var l = presents(), ici = l.filter(function (a) { return a.monde === I.world; });
      if (!ici.length) return l.length > 1 ? 'Tes amis ne sont pas dans le même monde que toi.' : nomAmi() + ' n\'est pas dans le même monde que toi.';
      if (!ici.some(function (a) { return !a.pause && performance.now() - a.vu < SILENCE; })) return (ici.length > 1 ? 'Tes amis sont en pause : attends qu\'ils reviennent.' : ici[0].nom + ' est en pause : attends qu\'il revienne.');
      var p = P.vehicle ? P.vehicle.pos : P.pos, s = solSous(p.x, p.y, p.z);
      if (s == null) return 'Pose-toi par terre pour lancer un défi.';
      var d = { type: type, par: D.moi, o: [r2(p.x), r2(p.y), r2(p.z)], m: I.world };
      if (type === 'course') {
        var b = endroitLibre(p.x, p.y, p.z, 95, 150) || endroitLibre(p.x, p.y, p.z, 50, 95);
        if (!b) return 'Pas assez de place ici pour une course : va sur une grande île.';
        d.but = b;
      } else if (type === 'etoiles') {
        d.et = [];
        for (var i = 0; i < 80 && d.et.length < 11; i++) { var e = endroitLibre(p.x, p.y, p.z, 6, 46); if (e && Math.abs(e[1] - p.y) < 14) d.et.push(e); }
        if (d.et.length < 6) return 'Pas assez de place ici : va sur une grande île.';
        if (d.et.length % 2 === 0) d.et.pop();   // nombre impair : pas d'égalité
      }
      envoyer(['d', 'go', d]); lancer(d, true);
      return '';
    }
    function point(p) { return Array.isArray(p) && nb(p[0]) && nb(p[1]) && nb(p[2]) && Math.abs(p[0]) < 1e5 && Math.abs(p[2]) < 1e5 && p[1] > -10 && p[1] < 400; }
    function lancer(d, deMoi) {
      if (d && typeof d === 'object') d.par = deMoi ? D.moi : ami.id;
      if (defi || !d || typeof d !== 'object' || !NOMS.hasOwnProperty(d.type) || !point(d.o)) return;
      if (d.type === 'course' && !point(d.but)) return;
      if (d.type === 'etoiles' && !(Array.isArray(d.et) && d.et.length >= 3 && d.et.length <= 15 && d.et.every(point))) return;
      if (typeof d.m !== 'string') return;
      if (!deMoi) {   // l'ami me propose : je le rejoins pour partir du même endroit
        if (I.mode !== 'playing' || !allerVers(d.o[0], d.o[1], d.o[2], d.m, true) && Math.hypot(P.pos.x - d.o[0], P.pos.z - d.o[2]) > 14) { envoyer(['d', 'non']); return dire('😕 ' + nomAmi() + ' voulait lancer un défi, mais tu es trop loin', '#ffd34d'); }
      } else if (P.vehicle && d.type !== 'course') g.vehicles.exit(true);
      defi = { type: d.type, phase: 'compte', t: 0, d: d, moi: deMoi, dernier: 6, objets: [], pris: [], fini: false, non: 0, par: {} };
      var mo = P.vehicle || P; defi.cale = [mo.pos.x, mo.pos.y, mo.pos.z];
      if (d.type === 'course') {
        defi.gr = new K.Group(); defi.gr.position.set(d.but[0], d.but[1], d.but[2]);
        defi.gr.add(K.beam(0xffd34d, 110, 1.3)); var e = K.label('🏁 ARRIVÉE', '#ffd34d', 1.6); e.position.y = 5; defi.gr.add(e); g.scene.add(defi.gr);
        annonce('🏁 COURSE !', 'Le premier arrivé à la colonne de lumière a gagné', 'À pied, en voiture ou en volant : tout est permis !', '#ffd34d');
      } else if (d.type === 'etoiles') {
        d.et.forEach(function (p, i) {
          var gr = new K.Group(); gr.position.set(p[0], p[1] + .9, p[2]);
          var c = K.Ln(gr, [[.55, .55, .55, 0, 0, 0, 0xffd34d], [.3, .3, .3, 0, 0, 0, 0xfff6c2]]); c.rotation.set(.6, 0, .6);
          gr.add(K.beam(0xffe066, 9, .16)); gr.userData.c = c; gr.userData.duoEtoile = true; g.scene.add(gr); defi.objets[i] = gr;
        });
        defi.pts = {};
        annonce('⭐ CHASSE AUX ÉTOILES !', d.et.length + ' étoiles sont cachées tout près', 'Celui qui en attrape le plus a gagné', '#ffe066');
      } else {
        defi.role = deMoi ? 'cache' : 'cherche'; defi.phase = 'yeux';
        if (deMoi) annonce('🙈 CACHE-CACHE !', 'Va vite te cacher : tu as 25 secondes', (presents().length > 1 ? 'Les autres ont' : nomAmi() + ' a') + ' les yeux fermés. Ne pars pas trop loin !', '#c79bff');
        else annonce('🙈 CACHE-CACHE !', nomAmi() + ' se cache : ferme les yeux 25 secondes', 'Ensuite, tu as 2 minutes pour le trouver', '#c79bff');
      }
      son('quiz', .7);
    }
    function nettoyerDefi() {
      if (!defi) return;
      if (defi.gr) g.scene.remove(defi.gr);
      defi.objets.forEach(function (o) { if (o) g.scene.remove(o); });
      if (nuit) nuit.classList.remove('on');
      defi = null;
    }
    function resultat(qui, pourquoi) {   // qui : la lettre du gagnant, ou '' (personne) ; décidé par l'hôte
      if (!defi) return;
      var nom = NOMS[defi.type], moi = qui === D.moi, lui = amis[qui] ? amis[qui].nom : 'Ton ami';
      nettoyerDefi();
      if (!qui) { annonce(nom, pourquoi || 'Égalité !', 'Personne ne marque de point', '#ffffff'); son('coin', .6); return; }
      score[qui] = (score[qui] || 0) + 1;
      if (moi) { annonce('🏆 GAGNÉ !', pourquoi || 'Bravo, tu as gagné : ' + nom, tableau(score), '#5bd75b'); son('victory', .9); P.heal(999); try { g.effects.burst(tmp.set(P.pos.x, P.pos.y + 2, P.pos.z), [0xffd34d, 0x7fe6ff, 0xff6ad5, 0x5bd75b], 40, 6, 1.4, .18); } catch (e) { } }
      else { annonce('👏 ' + lui.toUpperCase() + ' A GAGNÉ', pourquoi || 'Bien joué quand même ! La revanche ?', tableau(score), amis[qui] ? amis[qui].couleur : '#7fe6ff'); son('coin', .7); }
    }
    function trancher(qui, pourquoi) { if (D.role !== 'h' || !defi || defi.fini) return; defi.fini = true; envoyer(['d', 'res', qui, pourquoi || '']); resultat(qui, traduire(pourquoi)); }
    function tableau(pts) { return ['Toi ' + (pts[D.moi] || 0)].concat(presents().map(function (a) { return (a.nom || 'Ami') + ' ' + (pts[a.id] || 0); })).join(' · '); }   // Toi 2 · Maya 1 · Léo 0
    function marques(pts) { return Object.keys(pts).some(function (k) { return pts[k]; }); }
    function recevoirDefi(m) {
      var a = m[1];
      if (a === 'go') {   // deux défis lancés en même temps : c'est celui du plus petit rang qui compte
        if (defi && defi.phase !== 'jeu' && defi.t < 4 && rang(ami.id) < rang(defi.d.par)) nettoyerDefi();
        return lancer(m[2], false);
      }
      if (a === 'stop') { if (defi) { nettoyerDefi(); dire('Le défi est arrêté', '#ffd34d'); } return; }
      if (!defi) return;
      if (a === 'non') {
        if (!defi.moi || ++defi.non < presents().length) return dire('😕 ' + nomAmi() + ' ne peut pas jouer ce défi', '#ffd34d');
        envoyer(['d', 'stop']); nettoyerDefi(); return dire('😕 ' + nomTous() + (presents().length > 1 ? ' sont trop loin pour ce défi' : ' est trop loin pour ce défi : rejoins-le d\'abord'), '#ffd34d');
      }
      if (a === 'res') { if (ami.id === 'h') resultat(m[2] === D.moi || amis[m[2]] ? m[2] : '', traduire(m[3])); return; }
      if (defi.phase !== 'jeu') return;
      if (a === 'fin' && D.role === 'h' && defi.type === 'course') return trancher(ami.id);                                // course : cet invité est arrivé
      if (a === 'trouve' && D.role === 'h' && defi.type === 'cache' && ami.id !== defi.d.par) return trancher(ami.id, 'trouve');
      if (a === 'et?' && D.role === 'h' && defi.type === 'etoiles') return prendreEtoile(m[2] | 0, ami.id);
      if (a === 'et' && ami.id === 'h' && defi.type === 'etoiles') return etoilePrise(m[2] | 0, m[3] === D.moi || amis[m[3]] ? m[3] : 'h');
    }
    // les raisons voyagent en mots-clés : chacun les lit de son côté ("tu" ou le prénom de l'ami)
    function traduire(c) { return c === 'trouve' || c === 'temps' ? c : c === 'tard' ? 'Personne n\'est arrivé à temps' : ''; }
    function prendreEtoile(i, qui) { if (!defi || defi.pris[i] || !defi.objets[i]) return; envoyer(['d', 'et', i, qui]); etoilePrise(i, qui); }
    function etoilePrise(i, qui) {
      if (!defi || defi.pris[i] || !defi.objets[i]) return;
      defi.pris[i] = qui; var o = defi.objets[i];
      try { g.effects.burst(o.position.clone(), [0xffd34d, 0xfff6c2], 16, 4, .7, .14); } catch (e) { }
      g.scene.remove(o); defi.objets[i] = null;
      defi.pts[qui] = (defi.pts[qui] || 0) + 1; if (qui === D.moi) son('coin', .8);
      var reste = defi.objets.filter(Boolean).length, c = classement();
      if (D.role === 'h' && (!reste || c[0][1] - (c[1] ? c[1][1] : 0) > reste)) finEtoiles();
    }
    function classement() { var p = defi.pts; return Object.keys(p).map(function (k) { return [k, p[k]]; }).sort(function (a, b) { return b[1] - a[1]; }); }
    function finEtoiles() { var c = classement(); trancher(!c.length || c[1] && c[1][1] === c[0][1] ? '' : c[0][0]); }
    function defiTic(dt) {
      var f = defi; if (!f) return;
      if (!ami || D.etat !== 'jeu') return nettoyerDefi();
      f.t += dt;
      var mo = P.vehicle || P;
      if (f.phase === 'compte') {   // 5 secondes sur place, puis PARTEZ
        mo.pos.set(f.cale[0], f.cale[1], f.cale[2]); if (mo.vel) mo.vel.set(0, 0, 0); if (Object.prototype.hasOwnProperty.call(mo, 'vy')) mo.vy = 0; if (mo !== P) P.pos.copy(mo.pos);
        var n = Math.ceil(5 - f.t);
        if (n !== f.dernier && n > 0 && n <= 3) { f.dernier = n; dire(String(n), '#ffe066', true); son('coin', .5); }
        if (f.t >= 5) { f.phase = 'jeu'; f.t = 0; dire(f.type === 'course' ? '🏁 PARTEZ !' : '⭐ C\'EST PARTI !', '#5bd75b', true); son('quiz', .8); }
        return;
      }
      if (f.type === 'course') {
        var b = f.d.but, dh = Math.hypot(mo.pos.x - b[0], mo.pos.z - b[2]);
        f.reste = dh;
        if (!f.arrive && dh < 5 && Math.abs(mo.pos.y - b[1]) < 9) { f.arrive = true; if (D.role === 'h') trancher('h'); else envoyer(['d', 'fin']); }
        else if (D.role === 'h' && f.t > 240) trancher('', 'tard');
      } else if (f.type === 'etoiles') {
        for (var i = 0; i < f.objets.length; i++) {
          var o = f.objets[i]; if (!o) continue;
          o.userData.c.rotation.y += dt * 2.5; o.position.y += Math.sin(I.time * 3 + i) * .004;
          if (!f.pris[i] && !f['demande' + i] && Math.hypot(P.pos.x - o.position.x, P.pos.z - o.position.z) < 1.7 && Math.abs(P.pos.y + .9 - o.position.y) < 2.4) {
            if (D.role === 'h') prendreEtoile(i, 'h'); else { f['demande' + i] = true; envoyer(['d', 'et?', i]); }
          }
        }
        if (D.role === 'h' && f.t > 120 && defi) finEtoiles();
      } else {   // cache-cache
        var yeux = f.phase === 'yeux';
        if (yeux) {
          if (f.role === 'cherche') {
            mo.pos.set(f.cale[0], f.cale[1], f.cale[2]); if (mo.vel) mo.vel.set(0, 0, 0);
            if (nuit) { nuit.classList.add('on'); nuit.innerHTML = '🙈<br>' + (amis[f.d.par] ? amis[f.d.par].nom : 'Ton ami') + ' se cache…<br>' + Math.max(0, Math.ceil(25 - f.t)); }
          }
          if (f.t >= 25) { f.phase = 'jeu'; f.t = 0; if (nuit) nuit.classList.remove('on'); dire(f.role === 'cherche' ? '👀 Ouvre les yeux : trouve ' + (amis[f.d.par] ? amis[f.d.par].nom : 'ton ami') + ' !' : '🤫 ' + (presents().length > 1 ? 'On' : nomAmi()) + ' te cherche… ne bouge plus !', '#c79bff', true); son('quiz', .8); }
          return;
        }
        var lui = amis[f.d.par], d = 999;   // celui qui cherche : distance à celui qui se cache ; celui qui se cache : distance au plus proche
        (f.role === 'cherche' ? [lui] : presents()).forEach(function (a) { var q = a && a.monde === I.world && a.points[a.points.length - 1]; if (q) d = Math.min(d, Math.hypot(P.pos.x - q.x, P.pos.y - q.y, P.pos.z - q.z)); });
        f.chaud = d < 8 ? '🌋 Brûlant !' : d < 18 ? '🔥 Chaud' : d < 35 ? '🌤️ Tiède' : '❄️ Froid';
        f.reste = Math.max(0, 120 - f.t);
        if (f.role === 'cherche' && !f.arrive && d < 3.2) { f.arrive = true; if (D.role === 'h') trancher('h', 'trouve'); else envoyer(['d', 'trouve']); }
        if (f.role === 'cache' && Math.hypot(P.pos.x - f.d.o[0], P.pos.z - f.d.o[2]) > 75 && !f.loin) { f.loin = true; dire('↩️ Tu es trop loin : reviens te cacher plus près !', '#ffd34d', true); }
        if (f.role === 'cache' && Math.hypot(P.pos.x - f.d.o[0], P.pos.z - f.d.o[2]) < 70) f.loin = false;
        if (D.role === 'h' && f.t > 120) trancher(f.d.par, 'temps');
      }
    }
    // texte du résultat du cache-cache, selon qui lit
    var resultat0 = resultat;
    resultat = function (qui, pourquoi) {
      if (defi && defi.type === 'cache' && (pourquoi === 'trouve' || pourquoi === 'temps')) {
        var moi = qui === D.moi, n = function (id) { return amis[id] ? amis[id].nom : 'ton ami'; }, c = defi.d.par;
        pourquoi = pourquoi === 'trouve' ? (moi ? 'Tu as trouvé ' + n(c) + ' !' : n(qui) + (c === D.moi ? ' t\'a trouvé !' : ' a trouvé ' + n(c) + ' !')) : (moi ? 'Personne ne t\'a trouvé : super cachette !' : 'Le temps est écoulé : ' + n(c) + ' était trop bien caché');
      }
      resultat0(qui, pourquoi);
    };

    /* =====================================================================
       CONNEXION
       ===================================================================== */
    function messageFin(raison) {
      return { parti: '👋 ' + nomAmi() + ' est parti. La partie à plusieurs est terminée.', plein: 'Cette partie est complète : vous êtes déjà 4.', inconnu: 'Ce code ne marche pas. Vérifie les 4 dessins avec ton ami.', attendre: 'Trop d\'essais : attends quelques minutes.',
        serveur: 'La connexion ne marche pas. Vérifie Internet et réessaie.', version: 'Vous n\'avez pas la même version du jeu : fermez et rouvrez tous le jeu.', perdu: '📡 La connexion avec ' + nomAmi() + ' est perdue.', moi: 'Tu as quitté la partie à plusieurs.' }[raison] || 'La partie à plusieurs est terminée.';
    }
    function arreter(raison) {
      try { console.info('[duo-fin]', D.role, D.etat, D.mode, raison); } catch (e) { }
      if (amis.h) ami = amis.h; var etait = D.etat, texte = etait === 'attente' && raison === 'parti' ? 'Ce code a expiré : demande un nouveau code.' : messageFin(raison);
      if (D.lien) { var l = D.lien; D.lien = null; l.fermer(); }
      nettoyerDefi();
      reperes.forEach(function (r) { g.scene.remove(r.g); }); reperes.length = 0;
      if (M && etait === 'jeu') M.fin();
      mondeT = 0; mondeRecu = null; enAttente = []; installe = false;
      tous().forEach(oublier); ami = null;
      if (visite) { D.etat = 'off'; hud(); return rentrerChezMoi(texte); }
      D.etat = 'off'; D.role = ''; D.moi = ''; fileBlocs.length = 0; moiPret = false; dernierProfil = '';
      if (etait === 'jeu' || etait === 'lie') { if (raison !== 'moi') annonce('À PLUSIEURS', texte, '', '#ffd34d'); else dire(texte, '#ffd34d'); }
      ecran.fin(raison, texte, etait);
      hud();
    }
    function demarrer(role, code) {
      if (D.lien || visite) return;
      D.role = role; D.etat = role === 'h' ? 'attente' : 'entree'; score = {}; D.moi = role === 'h' ? 'h' : '';
      D.lien = creerLien({
        code: function (c, local) { ecran.code(c, local); },
        trouve: function () { ecran.etat('🔗 ' + (role === 'h' ? 'Un ami arrive…' : 'Code trouvé ! Connexion…')); },
        ouvert: function (id) {   // la liaison avec ce joueur marche
          D.moi = D.lien.moi; if (D.etat !== 'jeu') { D.etat = 'lie'; moiPret = role === 'i' || enJeu(); }
          var a = nouvelAmi(id); if (!ami) ami = a;
          envoyer(['h', { v: VERSION, pret: moiPret, p: profil() }], role === 'h' ? id : null);
          ecran.relie();
        },
        message: recevoir,
        parti: function (id) { retirer(id, 'parti'); if (!tous().length) arreter('parti'); },
        ferme: function (raison) { D.lien = null; arreter(raison); }
      });
      if (role === 'h') D.lien.creer(); else D.lien.rejoindre(code);
    }
    function entrer(code) {   // j'ai le code d'un ami : on part d'une page toute neuve, ma partie bien rangée
      if (D.etat !== 'off' || visite) return;
      if (vierge()) return demarrer('i', code);
      if (!g.saver.save()) { ecran.erreur('Ta partie n\'a pas pu être enregistrée : ton code n\'est pas perdu, réessaie dans un instant.'); return; }
      try { sessionStorage.setItem('mc-duo-code', JSON.stringify(code)); } catch (e) { ecran.erreur('Reviens à l\'écran titre (recharge la page), puis entre le code.'); return; }
      g.saver.blocked = true; location.reload();
    }
    function commencer() {   // l'hôte est dans sa partie : il l'envoie à chaque invité prêt
      if (D.role !== 'h' || D.etat === 'off' || !moiPret) return;
      tous().forEach(function (a) {
        if (a.la || !a.pret) return;
        var deja = presents(); envoyerMonde(a); a.la = true;
        deja.forEach(function (b) { envoyer(['n', b.id, b.profil], a.id); envoyer(['n', a.id, a.profil], b.id); });   // les invités font connaissance
        avec(a, function () { construire(); if (D.etat !== 'jeu') enDuo(); else { envoyerProfil(true); bienvenue(); } });
      });
    }
    function bienvenue() { dire('👋 ' + nomAmi() + ' arrive ! Vous êtes ' + (presents().length + 1), ami.couleur, true); son('victory', .6); ecran.relie(); hud(); }
    function enDuo() {
      D.etat = 'jeu'; fileBlocs.length = 0; dernierProfil = ''; if (D.role === 'i') ami.la = true; envoyerProfil(true); construire();
      if (M) M.debut();
      annonce('👫 À PLUSIEURS', D.role === 'h' ? nomAmi() + ' est arrivé dans ton monde !' : 'Te voilà dans le monde de ' + nomAmi() + ' !',
        g.touch ? 'Vous faites les missions ensemble · 🚀 pour rejoindre un ami' : 'Vous faites les missions ensemble · I : rejoindre · U : coucou · Pause : les défis', '#7fe6ff');
      son('victory', .7); ecran.relie(); hud();
    }
    var installe = false;
    function recevoir(m, de) {   // qui parle ? puis traiter()
      var a = amis[de], x; if (!a) return; a.vu = performance.now();
      if (D.role === 'h') {
        if (m[0] === '>') {
          x = m[2]; if (!Array.isArray(x) || PRIVE[x[0]]) return;
          if (m[1] !== 'h') { if (a.la && amis[m[1]] && amis[m[1]].la && m[1] !== de) D.lien.envoyer(m[1], ['@', de, x]); return; }
          m = x;
        } else if (a.la && !PRIVE[m[0]]) tous().forEach(function (b) { if (b !== a && b.la) D.lien.envoyer(b.id, ['@', de, m]); });
        return avec(a, function () { traiter(m); });
      }
      if (D.etat === 'lie' && installe && m[0] !== 'h' && m[0] !== 'b' && m[0] !== 'k') { if (enAttente.length < 6000) enAttente.push([m, de]); return; }   // je m'installe : je lirai tout ça juste après
      if (m[0] === 'n') { if (INVITES.indexOf(m[1]) < 0 || m[1] === D.moi || D.etat !== 'jeu') return; x = amis[m[1]] || nouvelAmi(m[1]); x.la = true; return avec(x, function () { lireProfil(m[2]); construire(); bienvenue(); envoyer(['p', profil()], x.id); }); }
      if (m[0] === 'x') return retirer(m[1], 'parti');
      if (m[0] === '@') { x = amis[m[1]]; if (!x || !Array.isArray(m[2]) || PRIVE[m[2][0]]) return; x.vu = a.vu; return avec(x, function () { traiter(m[2]); }); }
      avec(a, function () { traiter(m); });
    }
    function traiter(m) {
      var t = m[0];
      if (t === 's') { if (D.etat === 'jeu') lireEtat(m); return; }
      if (t === 'S') { if (D.etat === 'jeu' && Array.isArray(m[1])) m[1].slice(0, 12).forEach(function (x) { if (Array.isArray(x)) lireEtat(x); }); return; }
      if (t === 'k') return;
      if (t === 'h') {
        var h = m[1] || {};
        if (h.v !== VERSION) { if (D.role === 'h' && tous().length > 1) { D.lien.renvoyer(ami.id); return retirer(ami.id, 'parti'); } return arreter('version'); }
        if (ami.la && D.role === 'h') { if (h.attend && performance.now() - ami.mondeT > 8000) envoyerMonde(ami); return; }   // le monde s'est perdu en route : je le renvoie
        ami.pret = !!h.pret; lireProfil(h.p); ecran.relie(); commencer(); return;
      }
      if (t === 'p') return lireProfil(m[1]);
      if (t === 'b') { if (D.role !== 'h') return arreter('parti'); var parti = ami.id; D.lien.renvoyer(parti); retirer(parti, 'parti'); if (!tous().length) arreter('parti'); return; }
      if (D.role === 'i' && D.etat === 'lie') {   // j'arrive chez mon ami
        if (t === 'w0') { if (!vierge() || !ent(m[1]) || m[1] < 1 || m[1] * 9000 > MAX_MONDE) return arreter('serveur'); mondeRecu = []; mondeRecu.total = m[1]; mondeT = performance.now(); ecran.etat('🌍 Le monde de ' + nomAmi() + ' arrive…'); return; }
        if (t === 'w' && mondeRecu && typeof m[1] === 'string' && m[1].length <= 9000 && mondeRecu.length < mondeRecu.total) { mondeRecu.push(m[1]); mondeT = performance.now(); if (mondeRecu.length % 10 === 0) ecran.etat('🌍 Le monde de ' + nomAmi() + ' arrive… ' + Math.round(mondeRecu.length / mondeRecu.total * 100) + ' %'); return; }
        if (t === 'w1' && mondeRecu) { if (mondeRecu.length !== mondeRecu.total) { mondeRecu = null; return; } var texte = mondeRecu.join(''); mondeRecu = null; ecran.etat('🌍 Le monde de ' + nomAmi() + ' se prépare…'); mondeT = 0; installe = true; setTimeout(function () { installe = false; if (D.etat === 'lie') arriver(texte, m[1]); }, 60); return; }
        return;
      }
      if (D.etat !== 'jeu') return;
      if (M && M.recevoir(m)) return;
      if (t === 'e' && Array.isArray(m[1])) {
        var l = m[1], poserRecus = function () { distant++; try { poserListe(l); } finally { distant--; } }; var ou = typeof m[2] === 'string' && /^[a-z0-9_]{1,20}$/.test(m[2]) ? m[2] : ami.monde;
        if (MM && MM.garderBlocs && MM.ailleurs(ou)) garderAilleurs(ou, l); else if (MM && MM.recevoir) MM.recevoir(ou, poserRecus); else poserRecus();
        if (l.length <= 16 && ami.visible) for (var i = 0; i + 3 < l.length; i += 4) if (l[i + 3] === 0 && nb(l[i]) && Math.hypot(l[i] - P.pos.x, l[i + 2] - P.pos.z) < 30) { try { g.effects.burst(tmp.set(l[i] + .5, l[i + 1] + .5, l[i + 2] + .5), [0xffffff, 0xcfcfcf], 8, 4, .5, .13); } catch (e) { } }
      }
      else if (t === 'f') recevoirMeubles(m[1], m[2]);
      else if (t === 'm') recevoirSigne(m[1] | 0);
      else if (t === 'g' && nb(m[1]) && nb(m[2]) && nb(m[3])) { if (m[4] === I.world) { repere(m[1], m[2], m[3], false); dire('📍 ' + nomAmi() + ' te montre un endroit : suis le rayon de lumière !', ami.couleur); son('coin', .5); } }
      else if (t === 't') { ami.tirs++; if (ami.visible && ami.dist < 60 && typeof m[1] === 'string' && K.armes[m[1]]) { try { tmp.set(ami.x - Math.sin(ami.yaw) * .9, ami.y + 1.35, ami.z - Math.cos(ami.yaw) * .9); g.effects.muzzle(tmp); g.audio.play('shot', { weapon: m[1], vol: Math.max(.08, .6 * (1 - ami.dist / 60)) }); } catch (e) { } } }
      else if (t === 'j' && nb(m[1])) { if (ami.id === 'h') I.dayT = m[1]; }
      else if (t === 'qe' && typeof m[1] === 'string' && /^[a-z0-9_]{1,20}$/.test(m[1]) && window.MCEpoques && MCEpoques.recu) MCEpoques.recu(m[1], m[2], D.role);   // l'avancement d'une époque (epoques.js)
      else if (t === 'd') recevoirDefi(m);
    }

    function pres(a) { return a.visible && !a.pause && !a.aTerre && a.dist < PRES; }

    /* =====================================================================
       À CHAQUE CALCUL DU JEU
       ===================================================================== */
    function tac(dt) {
      tic++;
      if (D.etat === 'off' || D.etat === 'attente' || D.etat === 'entree') return;
      var maintenant = performance.now();
      if (D.role === 'i') { if (amis.h && maintenant - amis.h.vu > PERDU) { ami = amis.h; return arreter('perdu'); } }
      else { tous().forEach(function (a) { if (maintenant - a.vu > PERDU) { D.lien.renvoyer(a.id); retirer(a.id, 'perdu'); } }); if (!tous().length) return arreter('parti'); }
      var pret = D.role === 'i' || enJeu();
      if (pret !== moiPret) { moiPret = pret; tous().forEach(function (a) { if (!a.la) envoyer(['h', { v: VERSION, pret: pret, p: profil() }], D.role === 'h' ? a.id : null); }); commencer(); }
      if (D.etat !== 'jeu') return;
      var jeu = I.mode === 'playing';
      gestes(dt); if (tic % ENVOI === 0 && I.mode !== 'menu') envoyerEtat();   // même pendant une scène ou une annonce : l'ami doit savoir où je suis
      if (tic % 30 === 0) envoyerProfil(false);
      if (tic % 6 === 0 && fileBlocs.length) envoyerBlocs();
      if (tic % 90 === 0) envoyerMeubles();
      if (tic % 1200 === 0 && D.role === 'h') envoyer(['j', r3(I.dayT || 0)]);
      if (jeu && P.stats && P.stats.shots !== tirs) { tirs = P.stats.shots; if (I.time - tirT > .09) { tirT = I.time; envoyer(['t', P.item]); } }
      if (tic % 15 === 0) choisirAmi();
      // d'abord ceux qui marchent ou conduisent, ensuite les passagers, assis dans un véhicule déjà à sa place
      var la = presents(), pied = la.filter(function (a) { return !(a.bits & 16); }), assis = la.filter(function (a) { return a.bits & 16; });
      pied.concat(assis).forEach(function (a) { avec(a, function () { if (a.modele) try { habiller(); placerAmi(dt); } catch (e) { if (!a.panne) { a.panne = 1; console.warn('[duo] placer', e); } } }); });
      if (ami) {
        if (jeu && P.hp > 0 && !defi && !(M && M.aTerre()) && la.some(pres)) P.heal(SOIN * dt);
        if (M) M.tac(dt);
      }
      for (var r = reperes.length - 1; r >= 0; r--) { var o = reperes[r]; o.t -= dt; o.g.visible = o.monde === I.world; if (o.t <= 0) { g.scene.remove(o.g); reperes.splice(r, 1); } }
      defiTic(dt);   // même en pause : les comptes à rebours continuent
      if (tic % 8 === 0) hud();
    }
    // tant qu'on n'est pas installés : on se redit bonjour, au cas où un message se serait perdu en changeant de liaison
    var lieT = 0;
    setInterval(function () {
      if (D.etat === 'off') { lieT = 0; return; }
      var t = performance.now();
      if (D.role === 'h') { tous().forEach(function (a) { if (!a.la) envoyer(['h', { v: VERSION, pret: moiPret, p: profil() }], a.id); }); return; }
      if (D.etat !== 'lie') { lieT = 0; return; } if (!lieT) lieT = t;
      if (amis.h && t - Math.max(amis.h.vu, lieT) > 60000) return arreter('serveur');
      if (installe) return; if (mondeRecu && t - mondeT > 20000) mondeRecu = null;
      if (t - lieT > 2500) envoyer(['h', { v: VERSION, pret: moiPret, p: profil(), attend: !mondeRecu }]);
    }, 3000);
    var pas0 = g.step;
    g.step = function (dt) { pas0.call(this, dt); try { tac(dt); } catch (e) { console.warn('[duo]', e); } };
    K.on('player:ko', function () { if (D.etat === 'jeu' && ami) g.later(3, function () { if (D.etat === 'jeu') dire(g.touch ? '🚀 Touche 🚀 pour retrouver ' + nomTous() : '🚀 Appuie sur I pour retrouver ' + nomTous(), '#7fe6ff'); }); });
    addEventListener('pagehide', function () { if (visite && !g.saver.blocked) g.saver.save(); if (D.lien) { envoyer(['b']); D.lien.fermer(); } });

    /* =====================================================================
       L'AFFICHAGE : le petit panneau en jeu, les boutons, l'écran "Jouer à 2"
       ===================================================================== */
    var style = document.createElement('style'); style.textContent = CSS; document.head.appendChild(style);
    var hudEl = document.getElementById('hud');
    var panneau = document.createElement('div'); panneau.id = 'mc-duo-hud'; panneau.className = 'cache'; hudEl.appendChild(panneau);
    var barre = document.createElement('div'); barre.id = 'mc-duo-signes'; hudEl.appendChild(barre);
    SIGNES.forEach(function (s, i) { var b = document.createElement('button'); b.textContent = s[0]; b.title = s[1]; b.addEventListener('click', function (e) { e.stopPropagation(); signe(i); barre.classList.remove('on'); }); barre.appendChild(b); });
    var tactile = document.createElement('div'); tactile.id = 'mc-duo-t'; hudEl.appendChild(tactile);
    [['👋', function () { barre.classList.toggle('on'); }], ['📍', montrer], ['🚀', rejoindre]].forEach(function (x) {
      var b = document.createElement('button'); b.textContent = x[0];
      b.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
      b.addEventListener('click', function (e) { e.stopPropagation(); x[1](); }); tactile.appendChild(b);
    });
    nuit = document.createElement('div'); nuit.id = 'mc-duo-nuit'; document.body.appendChild(nuit);
    var hudTexte = '';
    function ligne(a) {   // un joueur dans le petit panneau
      var secret = defi && defi.type === 'cache' && defi.role === 'cherche' && defi.d.par === a.id, h = '<div class="j"><b style="color:' + a.couleur + '">' + (a.nom || 'Ton ami') + '</b>';
      if (a.monde !== I.world) h += '<small>est dans ' + (MONDES.hasOwnProperty(a.monde) ? MONDES[a.monde] : window.MCMondes && MCMondes.nom(a.monde) || 'un monde secret') + '</small>';
      else if (a.visible && !secret) {
        var dx = a.x - P.pos.x, dz = a.z - P.pos.z, y = P.yaw, devant = dx * -Math.sin(y) + dz * -Math.cos(y), droite = dx * Math.cos(y) + dz * -Math.sin(y);
        h += ' <span class="fl" style="transform:rotate(' + Math.round(Math.atan2(droite, devant) * 180 / Math.PI) + 'deg)">⬆</span> ' + Math.round(a.dist) + ' m';
        if (a.pause) h += '<small>⏸ en pause</small>'; else if (performance.now() - a.vu > SILENCE) h += '<small>💤 ne répond plus…</small>';
      }
      return h + (M && !defi ? M.ligne(a) : '') + '</div>';
    }
    function hud() {
      var h = '', la = presents();
      if (D.etat === 'jeu' && la.length && I.mode !== 'menu') {
        h = la.map(ligne).join('');
        if (!defi && P.hp < 99 && la.some(pres)) h += '<small>💞 Ensemble : vos cœurs remontent</small>';
        if (M && !defi) h += M.panneau();
        if (marques(score)) h += '<small>🏆 ' + tableau(score) + '</small>';
        if (defi) {
          var d = NOMS[defi.type];
          if (defi.phase === 'jeu') {
            if (defi.type === 'course') d += ' : ' + Math.round(defi.reste || 0) + ' m';
            else if (defi.type === 'etoiles') d += '<br>' + tableau(defi.pts);
            else d += ' : ' + Math.ceil(defi.reste || 0) + ' s' + (defi.role === 'cherche' ? ' · ' + (defi.chaud || '') : '');
          }
          h += '<div class="defi">' + d + '</div>';
        } else h += '<small class="clav"><kbd>U</kbd> coucou <kbd>Y</kbd> viens voir <kbd>I</kbd> rejoindre</small>';
      }
      if (h !== hudTexte) { hudTexte = h; panneau.innerHTML = h; panneau.classList.toggle('cache', !h); }
      tactile.classList.toggle('on', !!h);
      if (!h) barre.classList.remove('on');
    }
    addEventListener('keydown', function (e) {
      if (D.etat !== 'jeu' || I.mode !== 'playing' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (g.riddles && g.riddles.open) return;
      var k = (e.key || '').toLowerCase();
      if (k === 'u') signe(0); else if (k === 'y') montrer(); else if (k === 'i') rejoindre(); else if (k === 'l') signe(1); else if (k === 'o') signe(2);
    });

    /* ----- l'écran "Jouer à 2" ----- */
    var ecran = (function () {
      var el = document.createElement('div'); el.id = 'mc-duo'; el.className = 'screen hidden';
      el.innerHTML = '<div class="card"><h1 class="title">JOUER À PLUSIEURS</h1>' +
        '<div class="dz" data-z="accueil"><p>Joue <b>jusqu\'à 4</b> avec tes amis ou ta famille, chacun sur son appareil.<br>Vous faites <b>les missions ensemble</b>, vous construisez et vous vous lancez des défis !</p>' +
          '<p class="err" data-err0></p><button class="btn" data-a="inviter">🏠 J\'INVITE MES AMIS</button><br><button class="btn alt" data-a="code">🔑 J\'AI LE CODE D\'UN AMI</button>' +
          '<div class="regles">🔒 Seuls ceux qui connaissent ton code peuvent venir, et vous n\'êtes jamais plus de 4.<br>💬 Pas de messages écrits : seulement des signes (coucou, bravo, viens voir…).<br>🏠 On joue la partie de celui qui invite. Les autres viennent avec leurs armes et leur tenue, puis retrouvent leur partie avec ce qu\'ils ont gagné.</div></div>' +
        '<div class="dz" data-z="inviter"><p>Dis ces <b>4 dessins</b> à tes amis, dans l\'ordre (le même code pour tous) :</p><div class="code" data-code></div><p class="etat" data-etat></p><p data-local class="hidden" style="font-size:15px">🧪 Essai sans Internet : ouvre le jeu dans une <b>deuxième fenêtre de ce navigateur</b> et choisis « J\'ai le code d\'un ami ».</p></div>' +
        '<div class="dz" data-z="code"><p>Touche les <b>4 dessins</b> que ton ami te dit, dans l\'ordre :</p><div class="code" data-saisie></div><div class="grille" data-grille></div><p class="err" data-err></p><button class="btn alt petit" data-a="effacer">⌫ Effacer</button></div>' +
        '<div class="dz" data-z="attente"><p class="etat" data-etat2></p></div>' +
        '<div class="dz" data-z="duo"><p data-qui></p><div data-autres class="autres hidden">Encore de la place ! Le code pour venir : <span data-code2></span></div><div class="score" data-score></div><p style="font-size:17px">Lance un défi :</p><div class="defis"><button class="btn alt" data-d="course">🏁 Course</button><button class="btn alt" data-d="etoiles">⭐ Chasse aux étoiles</button><button class="btn alt" data-d="cache">🙈 Cache-cache</button></div>' +
          '<p class="err" data-err2></p><span data-rej></span> <button class="btn alt petit" data-a="stop">✋ Arrêter le défi</button><div class="regles" data-aide></div></div>' +
        '<div><button class="btn alt petit" data-a="quitter" style="display:none">🚪 Quitter la partie</button> <button class="btn petit" data-a="retour">◀ Retour</button></div></div>';
      document.body.appendChild(el);
      var q = function (s) { return el.querySelector(s); }, zone = 'accueil', saisie = [], depuis = 'menu';
      function montrerZone(z) { zone = z; Array.prototype.forEach.call(el.querySelectorAll('.dz'), function (d) { d.classList.toggle('on', d.getAttribute('data-z') === z); }); q('[data-a=quitter]').style.display = D.etat === 'off' ? 'none' : ''; }
      function cases(c, n) { var h = ''; for (var i = 0; i < n; i++) h += c[i] != null && ICONES[c[i]] ? '<div><b>' + ICONES[c[i]][0] + '</b>' + ICONES[c[i]][1] + '</div>' : '<div class="vide"><b>?</b>&nbsp;</div>'; return h; }
      var gr = q('[data-grille]');
      ICONES.forEach(function (ic, i) { var b = document.createElement('button'); b.innerHTML = '<b>' + ic[0] + '</b>' + ic[1]; b.addEventListener('click', function () { if (saisie.length >= 4 || D.etat !== 'off') return; saisie.push(i); majSaisie(); if (saisie.length === 4) { q('[data-err]').textContent = '🔎 Je cherche ton ami…'; entrer(saisie.slice()); } }); gr.appendChild(b); });
      function majSaisie() { q('[data-saisie]').innerHTML = cases(saisie, 4); }
      function ouvrir(d) {
        depuis = d; el.classList.remove('hidden'); q('[data-err]').textContent = ''; q('[data-err2]').textContent = '';
        if (d === 'menu') g.screens.menu.classList.add('hidden');
        if (D.etat === 'jeu') duo(); else if (D.etat === 'lie') { montrerZone('attente'); relie(); } else if (D.etat === 'attente') montrerZone('inviter'); else { saisie = []; majSaisie(); montrerZone('accueil'); }
      }
      function fermer() {
        el.classList.add('hidden');
        if (depuis === 'pause' && I.mode === 'paused') g.screens.pause.classList.remove('hidden');
        if (depuis === 'menu' && I.mode === 'menu' && document.getElementById('chars').classList.contains('hidden')) g.screens.menu.classList.remove('hidden');
      }
      function duo() {
        montrerZone('duo');
        q('[data-a=stop]').style.display = defi ? '' : 'none'; Array.prototype.forEach.call(el.querySelectorAll('[data-d]'), function (b) { b.style.display = defi ? 'none' : ''; });
        q('[data-rej]').innerHTML = defi ? '' : presents().map(function (a) { return '<button class="btn alt petit" data-a="rejoindre" data-id="' + a.id + '">🚀 Rejoindre ' + (a.nom || 'mon ami') + '</button> '; }).join('');
        var hote = D.role === 'h', n = presents().length, place = hote && D.lien && D.lien.places() > 0 && D.lien.code;
        q('[data-qui]').innerHTML = (hote ? '🏠 <b>' + nomTous() + '</b> ' + (n > 1 ? 'jouent' : 'joue') + ' dans ton monde.' : '🌍 Tu joues dans le monde de <b>' + (amis.h ? amis.h.nom : 'ton ami') + '</b>' + (n > 1 ? ' avec ' + presents().filter(function (a) { return a.id !== 'h'; }).map(function (a) { return a.nom; }).join(' et ') : '') + '. Tu retrouveras ta partie en quittant.') + (D.mode === 'relais' ? '<br><small>(connexion de secours : les autres peuvent bouger avec un petit retard)</small>' : '');
        q('[data-autres]').classList.toggle('hidden', !place);
        if (place) { D.lien.rouvrir(); q('[data-code2]').innerHTML = D.lien.code.map(function (c) { return '<b>' + ICONES[c][0] + '</b> ' + ICONES[c][1]; }).join(' · '); }
        q('[data-score]').textContent = marques(score) ? '🏆 ' + tableau(score) : '';
        q('[data-aide]').innerHTML = g.touch ? '👋 faire un signe · 📍 montrer un endroit · 🚀 rejoindre un ami<br>💞 Restez ensemble : vos cœurs remontent plus vite.' : '<kbd>U</kbd> coucou · <kbd>L</kbd> ha ha · <kbd>O</kbd> bravo · <kbd>Y</kbd> « viens voir » (là où tu regardes) · <kbd>I</kbd> rejoindre un ami<br>💞 Restez ensemble : vos cœurs remontent plus vite, et vous pouvez vous relever.<br>🚗 <kbd>E</kbd> près du véhicule d\'un ami : tu montes avec lui, à plusieurs s\'il y a de la place.';
      }
      function relie() {
        if (el.classList.contains('hidden')) return;
        if (D.etat === 'jeu') { if (depuis === 'menu') return fermer(); return duo(); }
        if (D.etat !== 'lie') return;
        montrerZone('attente');
        var t = '✅ Tu es relié à ' + nomAmi() + ' !';
        if (!moiPret) t += '<br>Lance ta partie pour commencer.'; else if (ami && !ami.pret) t += '<br>' + nomAmi() + ' lance sa partie…'; else t += '<br>🌍 Préparation du monde…';
        q('[data-etat2]').innerHTML = t;
        if (D.role === 'h' && !moiPret && depuis === 'menu') {   // depuis l'écran titre : on lance la partie tout de suite
          var menu = g.screens.menu, charger = menu.querySelector('[data-load]');
          setTimeout(function () { if (enJeu() || D.etat === 'off' || el.classList.contains('hidden')) return; fermer(); if (charger && !charger.classList.contains('hidden')) charger.click(); else menu.querySelector('[data-play]').click(); }, 1200);
        }
      }
      el.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('button') : null; if (!b) return;
        var a = b.getAttribute('data-a'), d = b.getAttribute('data-d');
        q('[data-err0]').textContent = '';
        if (a === 'inviter') { if (D.etat !== 'off') return; q('[data-code]').innerHTML = cases([], 4); q('[data-etat]').textContent = '⏳ Je prépare ton code…'; q('[data-local]').classList.add('hidden'); montrerZone('inviter'); demarrer('h'); }
        else if (a === 'code') { saisie = []; majSaisie(); q('[data-err]').textContent = ''; montrerZone('code'); }
        else if (a === 'effacer') { if (D.etat === 'off') { saisie = []; majSaisie(); q('[data-err]').textContent = ''; } }
        else if (a === 'quitter') { if (D.etat !== 'off') { envoyer(['b']); arreter('moi'); if (visite) return el.classList.add('hidden'); } saisie = []; majSaisie(); montrerZone('accueil'); }
        else if (a === 'rejoindre') { reprendre(); rejoindre(b.getAttribute('data-id')); }
        else if (a === 'stop') { if (defi) { envoyer(['d', 'stop']); nettoyerDefi(); dire('Le défi est arrêté', '#ffd34d'); } reprendre(); }
        else if (a === 'retour') { if ((zone === 'code' || zone === 'inviter') && D.etat === 'off') montrerZone('accueil'); else fermer(); }
        else if (d) { reprendre(); var r = proposer(d); if (r) dire('😕 ' + r, '#ffd34d'); }
      });
      function reprendre() { el.classList.add('hidden'); if (I.mode === 'paused') g.resume(); }
      // les boutons d'entrée : écran titre et pause
      var b1 = document.createElement('button'); b1.className = 'btn alt'; b1.innerHTML = '👫 JOUER À PLUSIEURS'; b1.setAttribute('data-duo', '');
      var zoneMenu = g.screens.menu.querySelector('.menu-btns'); if (zoneMenu) zoneMenu.appendChild(b1);
      b1.addEventListener('click', function () { ouvrir('menu'); });
      var b2 = document.createElement('button'); b2.className = 'btn alt'; b2.innerHTML = '👫 Jouer à plusieurs'; b2.setAttribute('data-duo', '');
      var carte = g.screens.pause.querySelector('.card'), apres = carte && carte.querySelector('[data-resume]');
      if (carte) { if (apres && apres.nextSibling) carte.insertBefore(b2, apres.nextSibling); else carte.appendChild(b2); }
      b2.addEventListener('click', function () { g.screens.pause.classList.add('hidden'); ouvrir('pause'); });
      // si on reprend le jeu autrement (Échap…), l'écran se ferme
      var reprendre0 = g.resume; g.resume = function () { el.classList.add('hidden'); return reprendre0.apply(this, arguments); };
      return {
        code: function (c, local) { q('[data-code]').innerHTML = cases(c, 4); q('[data-etat]').textContent = '⏳ J\'attends tes amis… (le code marche 15 minutes, jusqu\'à 3 amis)'; q('[data-local]').classList.toggle('hidden', !local); },
        etat: function (t) { q('[data-etat]').textContent = t; q('[data-etat2]').textContent = t; if (zone === 'code') q('[data-err]').textContent = t; },
        relie: relie,
        erreur: function (t) { saisie = []; majSaisie(); montrerZone('code'); q('[data-err]').textContent = '😕 ' + t; },
        connexion: function (c) { ouvrir('menu'); saisie = c.slice(); majSaisie(); montrerZone('code'); q('[data-err]').textContent = '🔎 Je cherche ton ami…'; },
        fin: function (raison, texte, etait) {
          if (el.classList.contains('hidden')) return;
          saisie = []; majSaisie();
          if (etait === 'entree') { montrerZone('code'); q('[data-err]').textContent = '😕 ' + texte; }
          else { montrerZone('accueil'); q('[data-err0]').textContent = raison === 'moi' ? '' : texte; }
        }
      };
    })();

    if (window.MCDuoMissions) M = window.MCDuoMissions(g, K, { D: D, envoyer: envoyer, ami: function () { return ami; }, amis: presents, avec: avec, nomTous: nomTous, rang: rang, vehicule: vehicule, nomAmi: nomAmi, dire: dire, annonce: annonce, son: son, monstres: K.monstres,
      defi: function () { return !!defi; }, degager: degager, sansEcho: function (f) { distant++; try { f(); } finally { distant--; } } });

    g.duo = { actif: function () { return D.etat === 'jeu'; }, passager: function () { return M ? M.passager() : null; }, placePassager: function () { return M && M.passager() ? M.place() : -1; }, regard: function () { return M ? M.regard() : 0; }, amis: presents, nombre: function () { return D.etat === 'jeu' ? presents().length + 1 : 1; }, etat: function () { return { etat: D.etat, role: D.role, moi: D.moi, mode: D.mode, amis: presents().map(function (a) { return { id: a.id, nom: a.nom, monde: a.monde, x: a.x, y: a.y, z: a.z, veh: a.veh, pv: a.pv, place: a.place, visible: a.visible, dist: a.dist, aTerre: a.aTerre, vie: a.vie }; }), ami: ami ? { nom: ami.nom, monde: ami.monde, x: ami.x, y: ami.y, z: ami.z, veh: ami.veh, retard: Math.round(ami.retard + RETARD), visible: ami.visible, dist: ami.dist, pause: ami.pause, aTerre: ami.aTerre, vie: ami.vie } : null, score: Object.assign({}, score), defi: defi ? { type: defi.type, phase: defi.phase, role: defi.role || '', pts: defi.pts || null } : null, invite: !!visite, code: D.lien && D.lien.code, places: D.lien ? D.lien.places() : 0, missions: M ? M.etat() : null }; },
      inviter: function () { demarrer('h'); }, rejoindre: entrer, quitter: function () { if (D.etat !== 'off') { envoyer(['b']); arreter('moi'); } },
      signe: signe, montrer: montrer, retrouver: rejoindre, defi: proposer,
      // pour les autres fichiers du jeu : est-on deux ici, qui viser, mon rôle, partager un avancement
      ensemble: function () { return !!M && M.ensemble(); }, cible: function (pos) { return M ? M.cible(pos) : P; }, role: function () { return M && D.etat === 'jeu' ? M.role() : null; }, partager: function (nom, objet, sync) { if (objet && typeof objet === 'object') { if (D.etat === 'jeu') envoyer(['qe', nom, objet]); return; } if (M) M.partager(nom, objet, sync); },
      get ami() { return ami; } };

    // après le rechargement : on finit d'entrer chez l'ami, ou on raconte le retour
    try {
      var code = JSON.parse(sessionStorage.getItem('mc-duo-code') || 'null'), retour = sessionStorage.getItem('mc-duo-retour'); sessionStorage.removeItem('mc-duo-code'); sessionStorage.removeItem('mc-duo-retour');
      if (Array.isArray(code) && code.length === 4 && code.every(function (c) { return ent(c) && ICONES[c]; })) setTimeout(function () { if (!vierge()) return; ecran.connexion(code); demarrer('i', code); }, 200);
      else if (retour) var guet = setInterval(function () { if (I.mode !== 'playing') return; clearInterval(guet); annonce('🏠 TE REVOILÀ CHEZ TOI', retour, 'Ta partie est comme tu l\'avais laissée', '#5bd75b'); }, 400);
    } catch (e) { /* stockage coupé : on reste à l'écran titre */ }
  };
})();
