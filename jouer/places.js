/* MEGA CHOOPS - plusieurs parties côte à côte (décembre 2026)
   Avant, une seule place : « Nouvelle partie », un import ou une copie reprise prenait la place de l'autre.
   Maintenant chaque partie a sa place. La partie ouverte reste dans megachoops-save-v4 (le jeu ne change pas),
   les autres attendent dans la base mc-places. Chargé juste après coffre.js, dont il se sert.
   mc-place : numéro de la partie ouverte. mc-nuage-place : numéro de celle qui est aussi gardée sur le site.
   mc-place-attente : partie mise de côté, le temps que la base l'ait bien reçue. */
(function () {
  'use strict';
  var CLE = 'megachoops-save-v4', ICI = 'mc-place', ATTENTE = 'mc-place-attente', TRI = 'mc-places-tri', REPRISE = 'megachoops-reprise-import';
  var BASE = 'mc-places', BOITE = 'places', C = window.MCCoffre;
  if (!C || !window.indexedDB) return;

  var ecrire = Storage.prototype.setItem, effacer = Storage.prototype.removeItem; // ceux du coffre : ses copies continuent
  function lis(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function pose(k, v) { try { ecrire.call(localStorage, k, v); return true; } catch (e) { return false; } }
  function ote(k) { try { effacer.call(localStorage, k); } catch (e) { /* rien */ } }
  function objet(t) { try { return JSON.parse(t); } catch (e) { return null; } }
  function valide(s) { return !!s && s.v === 4 && !!s.gs && !!s.player && !!s.missions && Array.isArray(s.edits); }
  function fini(s) { var p = s.gs.quest && s.gs.quest.p2; return !!(p && p.done); }
  function fiche(id, texte, s) { return { id: id, date: s.date || Date.now(), temps: s.gs.time || 0, blocs: s.edits.length / 4, mission: s.missions.i || 0, fini: fini(s), texte: texte }; }
  function sans(t) { return t.replace(/"date":\d+/, ''); }
  function numero() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function petite(s) { return (s.gs.time || 0) < 60 && s.edits.length / 4 < 20; } // à peine commencée

  // b est-elle la suite de a ? Le temps de jeu ne recule pas et n'avance pas plus vite que la montre.
  function suite(a, b) {
    var t = (b.gs.time || 0) - (a.gs.time || 0), d = (b.date || 0) - (a.date || 0);
    return d >= 0 && t >= -60 && t <= d / 1000 + 120 && b.edits.length >= a.edits.length - 800;
  }

  // ---------- la base ----------
  var base = null;
  function ouvrir() {
    if (!base) base = new Promise(function (oui, non) {
      var r = indexedDB.open(BASE, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(BOITE, { keyPath: 'id' }); };
      r.onsuccess = function () { oui(r.result); };
      r.onerror = r.onblocked = function () { base = null; non(r.error); };
    });
    return base;
  }
  function boite(mode, f) {
    return ouvrir().then(function (d) {
      return new Promise(function (oui, non) {
        var t = d.transaction(BOITE, mode), res = f(t.objectStore(BOITE));
        t.oncomplete = function () { oui(res && res.result); };
        t.onerror = t.onabort = function () { non(t.error); };
      });
    });
  }
  function toutes() { return boite('readonly', function (b) { return b.getAll(); }); }
  function garder(id, texte) {
    var s = objet(texte); if (!valide(s)) return Promise.resolve();
    var meme = !!window.MCMemePartie;
    // le nom donné à la partie reste
    return boite('readwrite', function (b) {
      var q = b.get(id); q.onsuccess = function () {
        var f = fiche(id, texte, s), v = q.result, vs = v && objet(v.texte);
        // jamais une autre partie par-dessus : si ce n'est pas la suite, l'ancienne garde une place à elle
        if (vs && !meme && !suite(vs, s) && !petite(vs)) { var g = fiche(numero(), v.texte, vs); if (v.nom) g.nom = v.nom; b.put(g); }
        else if (v && v.nom) f.nom = v.nom;
        b.put(f);
      };
    });
  }
  // Mettre de côté juste avant un remplacement : d'abord à côté de la sauvegarde (immédiat), puis dans la base
  function cote(id, texte) {
    var t = id + '|' + texte; pose(ATTENTE, t);
    return garder(id, texte).then(function () { if (lis(ATTENTE) === t) ote(ATTENTE); return true; }, function () { return false; });
  }
  function reprendreAttente() {
    var t = lis(ATTENTE), i = t ? t.indexOf('|') : -1; if (i < 1) return Promise.resolve();
    return cote(t.slice(0, i), t.slice(i + 1));
  }

  // Un onglet resté ouvert avec l'ancien jeu (sans ce fichier) peut écrire sa partie dans la sauvegarde : elle a sa place aussi
  function ranger(texte) {
    var s = objet(texte), t = sans(texte), id = numero(); pose(ATTENTE, id + '|' + texte);
    return toutes().then(function (l) {
      var f = (l || []).filter(function (x) { if (sans(x.texte) === t) return true; var o = objet(x.texte); return valide(o) && suite(o, s) && ancetre(o, s); })[0];
      return cote(f ? f.id : id, texte).then(function () { return f ? f.id : id; });
    });
  }

  // ---------- la partie ouverte ----------
  // Chaque onglet retient la sienne : deux onglets sur deux parties ne se marchent plus dessus
  var place = lis(ICI);
  if (!place) { place = numero(); if (lis(CLE)) pose(ICI, place); }
  var miroir = 0, mien = null; // mien : dernier état de la partie connu de cet onglet
  function resume(s) { return { v: 4, date: s.date, gs: { time: s.gs.time }, edits: { length: s.edits.length } }; }
  function relever() { var s = objet(lis(CLE)); mien = valide(s) ? resume(s) : null; }
  relever();
  Storage.prototype.setItem = function (k, v) {
    if (k === CLE && this === window.localStorage) {
      try {
        var brut = lis(CLE), a = brut && objet(brut), b = objet(String(v)), la = lis(ICI);
        if (valide(b)) {
          if (valide(a)) {
            if (la && la !== place) cote(la, brut); // un autre onglet a ouvert une autre partie
            else if (!window.MCMemePartie && mien && !suite(mien, a)) ranger(brut).catch(function () {}); // écrite par un vieil onglet
            else if (!window.MCMemePartie && !suite(a, b)) { if (!petite(a)) { cote(place, brut); place = numero(); } }
          }
          pose(ICI, place); mien = resume(b);
        }
      } catch (e) { /* jamais gêner la sauvegarde */ }
    }
    ecrire.apply(this, arguments);
    if (k === CLE && this === window.localStorage && Date.now() - miroir > 120000) { miroir = Date.now(); garder(place, String(v)).catch(function () {}); }
  };
  Storage.prototype.removeItem = function (k) {
    if (k === CLE && this === window.localStorage) try { var t = lis(CLE); if (valide(objet(t))) { cote(lis(ICI) || place, t); place = numero(); ote(ICI); } } catch (e) { /* idem */ }
    effacer.apply(this, arguments);
  };

  function liste() {
    return toutes().then(function (l) {
      var brut = lis(CLE), s = objet(brut), id = lis(ICI) || place;
      l = l || [];
      if (valide(s)) {
        var vieux = l.filter(function (f) { return f.id === id; })[0], f = fiche(id, brut, s);
        if (vieux && vieux.nom) f.nom = vieux.nom;
        f.ouverte = true; l = l.filter(function (x) { return x.id !== id; }); l.push(f);
      }
      return l.sort(function (a, b) { return !!b.ouverte - !!a.ouverte || b.date - a.date; });
    });
  }

  // Ouvre une partie. Celle d'avant va d'abord dans la base ; si la base ne répond pas, on ne change rien.
  function ouvrirPartie(id, texte) {
    var brut = lis(CLE), la = lis(ICI) || place;
    var avant = valide(objet(brut)) ? cote(la, brut) : Promise.resolve(true);
    return avant.then(function (ok) {
      if (!ok) throw new Error('partie actuelle pas mise de côté');
      var moi = place, normal = Storage.prototype.setItem;
      place = id; pose(ICI, id);
      Storage.prototype.setItem = function (k) { if (k === CLE) return; ecrire.apply(this, arguments); }; // le jeu n'écrit plus avant le rechargement
      if (!C.poser(texte)) { Storage.prototype.setItem = normal; place = moi; pose(ICI, la); throw new Error('plus de place'); }
      try { sessionStorage.setItem(REPRISE, '1'); } catch (e) { /* on passera par le menu */ }
      location.reload();
    });
  }
  function jouer(id) { return toutes().then(function (l) { var f = l.filter(function (x) { return x.id === id; })[0]; if (!f) throw new Error('partie introuvable'); return ouvrirPartie(id, f.texte); }); }
  // Une copie de secours reprise devient une partie de plus, sauf si elle est déjà là
  function reprendre(copie) {
    return liste().then(function (l) {
      var t = sans(copie.texte), f = l.filter(function (x) { return sans(x.texte) === t; })[0];
      if (f && f.ouverte) { try { sessionStorage.setItem(REPRISE, '1'); } catch (e) { /* menu */ } location.reload(); return; }
      return ouvrirPartie(f ? f.id : numero(), copie.texte);
    });
  }
  C.remplacer = reprendre;
  function nommer(id, nom) {
    return liste().then(function (l) { var f = l.filter(function (x) { return x.id === id; })[0]; if (!f) return; delete f.ouverte; f.nom = nom.slice(0, 24); return boite('readwrite', function (b) { b.put(f); }); });
  }
  // Enlever une partie de la liste : une copie protégée reste dans les copies de secours
  function enlever(f) { return Promise.resolve(C.ranger(f.texte, true)).then(function () { return boite('readwrite', function (b) { b.delete(f.id); }); }); }

  // En arrivant : si la sauvegarde n'est pas la suite de la partie de cette place, un vieil onglet l'a remplacée. Les deux gardent leur place.
  function verifier() {
    var brut = lis(CLE), s = objet(brut), id = lis(ICI); if (!valide(s) || !id) return Promise.resolve();
    return toutes().then(function (l) {
      var f = (l || []).filter(function (x) { return x.id === id; })[0], o = f && objet(f.texte);
      if (!f || !valide(o) || suite(o, s)) return garder(id, brut);
      return ranger(brut).then(function (n) { if (lis(ICI) === id && place === id) { place = n; pose(ICI, n); } });
    });
  }

  // ---------- première fois : les parties perdues de vue sont remises dans la liste ----------
  function ancetre(a, b) { // a est-elle un moment passé de b ?
    if (a.gs.time > b.gs.time || a.edits.length > b.edits.length + 800) return false;
    var vus = new Set(), i, n = 0, bons = 0, pas = 4 * Math.max(1, Math.floor(a.edits.length / 4 / 1500));
    for (i = 0; i < b.edits.length; i += 4) vus.add(b.edits[i] + ',' + b.edits[i + 1] + ',' + b.edits[i + 2]);
    for (i = 0; i < a.edits.length; i += pas) { n++; if (vus.has(a.edits[i] + ',' + a.edits[i + 1] + ',' + a.edits[i + 2])) bons++; }
    return n > 0 && bons / n > 0.9;
  }
  function trier() {
    if (lis(TRI)) return Promise.resolve();
    return Promise.all([C.liste(), liste()]).then(function (r) {
      var sures = r[1].map(function (f) { return objet(f.texte); }), neuves = [];
      r[0].filter(function (f) { return f.protegee; }).sort(function (a, b) { return b.temps - a.temps; }).forEach(function (f) {
        var s = objet(f.texte); if (!valide(s) || s.gs.time < 300) return;
        if (sures.some(function (x) { return ancetre(s, x); })) return;
        sures.push(s); neuves.push(fiche(numero(), f.texte, s));
      });
      return boite('readwrite', function (b) { neuves.forEach(function (f) { b.put(f); }); });
    }).then(function () { pose(TRI, '1'); });
  }

  // ---------- le menu ----------
  function el(nom, style, texte, parent) { var e = document.createElement(nom); if (style) e.style.cssText = style; if (texte) e.textContent = texte; if (parent) parent.appendChild(e); return e; }
  function duree(t) { t = Math.round(t / 60); return t < 60 ? t + ' min de jeu' : Math.floor(t / 60) + ' h ' + ('0' + t % 60).slice(-2) + ' de jeu'; }
  function quand(t) {
    var d = new Date(t), h = d.getHours() + 'h' + ('0' + d.getMinutes()).slice(-2), a = new Date(), hier = new Date(Date.now() - 86400000);
    if (d.toDateString() === a.toDateString()) return "aujourd'hui à " + h;
    if (d.toDateString() === hier.toDateString()) return 'hier à ' + h;
    return 'le ' + d.getDate() + ' ' + ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][d.getMonth()] + ' à ' + h;
  }
  function titre(f) { return f.nom || (f.fini ? '🏆 Jeu fini' : 'Mission ' + (f.mission + 1)); }
  function detail(f) { return (f.nom ? (f.fini ? '🏆 jeu fini · ' : 'mission ' + (f.mission + 1) + ' · ') : '') + duree(f.temps) + ' · ' + f.blocs.toLocaleString('fr-FR') + ' blocs · ' + quand(f.date); }

  function fenetre() {
    var fond = el('div', 'position:fixed;inset:0;z-index:99998;background:#0b0820cc;display:flex;align-items:center;justify-content:center;padding:16px', '', document.body);
    fond.id = 'mc-places';
    ['keydown', 'keyup', 'keypress'].forEach(function (n) { fond.addEventListener(n, function (e) { e.stopPropagation(); }); });
    var carte = el('div', 'background:#241a4a;color:#fff;border-radius:18px;max-width:560px;width:100%;max-height:86vh;overflow:auto;padding:20px;font:700 15px Nunito,system-ui,sans-serif;box-shadow:0 12px 40px #000a', '', fond);
    el('div', 'font:400 26px Lilita One,Nunito,sans-serif;margin-bottom:4px', '🎮 Mes parties', carte);
    el('div', 'opacity:.8;margin-bottom:12px', 'Chaque partie a sa place. Tu peux passer de l\'une à l\'autre, aucune ne remplace les autres.', carte);
    var corps = el('div', '', 'On ouvre tes parties...', carte);
    var gris = 'margin-top:10px;width:100%;padding:12px;border:0;border-radius:12px;background:#ffffff22;color:#fff;font:800 16px Nunito,sans-serif;cursor:pointer';
    var secours = el('button', gris, '🧰 Copies de secours', carte), fermer = el('button', gris, '✕ Fermer', carte);
    function fin() { fond.remove(); voir(); }
    fermer.addEventListener('click', fin); fond.addEventListener('click', function (e) { if (e.target === fond) fin(); });
    secours.addEventListener('click', function () { fin(); C.fenetre(); });
    function dessiner() {
      return liste().then(function (l) {
        corps.textContent = ''; if (!l.length) corps.textContent = 'Pas encore de partie. Clique sur Nouvelle partie !';
        l.forEach(function (f) {
          var ligne = el('div', 'background:' + (f.ouverte ? '#3d6b4a' : '#ffffff14') + ';border-radius:12px;padding:10px 12px;margin-bottom:8px', '', corps); ligne.setAttribute('data-partie', f.id);
          var haut = el('div', 'display:flex;gap:10px;align-items:center', '', ligne), txt = el('div', 'flex:1;min-width:0', '', haut);
          el('div', 'font-weight:900;font-size:17px;overflow-wrap:anywhere', titre(f), txt); el('div', 'opacity:.85;font-size:13px', (f.ouverte ? '👉 partie ouverte · ' : '') + detail(f), txt);
          var b = el('button', 'border:0;border-radius:10px;padding:10px 16px;background:#ffcc33;color:#222;font:900 15px Nunito,sans-serif;cursor:pointer', '▶ Jouer', haut);
          b.addEventListener('click', function () {
            b.textContent = '...';
            if (f.ouverte) { fin(); var c = document.querySelector('#menu [data-load]'); if (c && !c.classList.contains('hidden')) c.click(); else location.reload(); return; }
            jouer(f.id).catch(function () { b.textContent = 'Réessaie'; });
          });
          var bas = el('div', 'display:flex;gap:14px;margin-top:4px', '', ligne), lien = 'border:0;background:none;color:#cfc6ff;font:800 13px Nunito,sans-serif;cursor:pointer;padding:6px 0';
          var n = el('button', lien, '✏️ Donner un nom', bas);
          n.addEventListener('click', function () {
            var i = document.createElement('input'); i.maxLength = 24; i.value = f.nom || ''; i.placeholder = 'Le nom de cette partie'; i.style.cssText = 'flex:1;min-width:0;border:0;border-radius:8px;padding:8px 10px;font:800 15px Nunito,sans-serif;color:#222;background:#fff';
            bas.textContent = ''; bas.appendChild(i); var ok = el('button', 'border:0;border-radius:8px;padding:8px 14px;background:#7dff9a;color:#222;font:900 14px Nunito,sans-serif;cursor:pointer', 'OK', bas); i.focus();
            function va() { nommer(f.id, i.value.trim()).then(dessiner, dessiner); }
            ok.addEventListener('click', va); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') va(); });
          });
          if (!f.ouverte && f.id !== lis('mc-nuage-place')) { // celle gardée sur le site ne s'enlève pas
            var x = el('button', lien, '🗑 Enlever', bas);
            x.addEventListener('click', function () { if (!x.dataset.sur) { x.dataset.sur = '1'; x.textContent = '🗑 Oui, enlever de la liste'; x.style.color = '#ff9a9a'; return; } enlever(f).then(dessiner, dessiner); });
          }
        });
      }).catch(function () { corps.textContent = 'Les parties ne s\'ouvrent pas sur ce navigateur.'; });
    }
    dessiner();
  }

  var bt = null;
  function voir() {
    if (!bt) return;
    liste().then(function (l) {
      bt.style.display = l.length ? '' : 'none'; bt.textContent = '🎮 Mes parties' + (l.length > 1 ? ' (' + l.length + ')' : '');
      var c = document.querySelector('#menu [data-load] small'), o = l.filter(function (f) { return f.ouverte; })[0];
      if (c && o) c.textContent = ' ' + titre(o) + ' · ' + duree(o.temps) + ' · ' + quand(o.date);
    }).catch(function () {});
  }
  function bouton() {
    var m = document.querySelector('#menu .menu-btns'), charge = m && m.querySelector('[data-load]'); if (!m || bt) return;
    bt = el('button', 'display:none;margin-top:8px', ''); bt.id = 'mc-places-btn'; bt.className = 'btn alt sx-btn'; bt.addEventListener('click', fenetre);
    if (charge) {
      charge.insertAdjacentElement('afterend', bt);
      // « Continuer » ouvre ce qui est dans la sauvegarde : si un autre onglet a changé de partie, on suit
      charge.addEventListener('click', function () { place = lis(ICI) || place; relever(); }, true);
    } else m.appendChild(bt);
    voir(); setTimeout(function () { reprendreAttente().then(verifier).then(trier).then(voir).catch(function () {}); }, 1200);
    addEventListener('storage', function (e) { if (e.key === ICI) voir(); });
  }
  if (document.readyState === 'complete') bouton(); else addEventListener('load', bouton);

  window.MCPlaces = { liste: liste, jouer: jouer, ici: function () { return place; }, enlever: enlever, nommer: nommer, fenetre: fenetre, suite: suite };
})();
