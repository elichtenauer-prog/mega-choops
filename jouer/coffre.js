/* MEGA CHOOPS - le Coffre (décembre 2026)
   Garde d'anciennes versions de la partie dans le navigateur, pour qu'une partie ne se perde plus :
   - une copie toutes les 5 minutes de jeu (les 10 dernières, plus la dernière de chaque jour pendant 60 jours) ;
   - une copie « protégée » juste avant qu'une grande partie soit remplacée par une plus petite
     (Nouvelle partie, import, partie venue d'un autre appareil) ou effacée ;
   - un bouton « Mes parties gardées » dans le menu pour en reprendre une.
   Le jeu continue d'écrire sa sauvegarde lui-même : ce fichier regarde seulement passer les écritures. */
(function () {
  'use strict';
  var CLE = 'megachoops-save-v4', REPRISE = 'megachoops-reprise-import';
  var BASE = 'mc-coffre', BOITE = 'parties', PAUSE = 5 * 60000, AUTOS = 10, JOURS = 60, PROTEGEES = 8;
  if (!window.indexedDB) return;

  function objet(t) { try { return JSON.parse(t); } catch (e) { return null; } }
  function valide(s) { return !!s && s.v === 4 && !!s.gs && !!s.player && !!s.missions && Array.isArray(s.edits); }
  function mesure(s) { return { temps: s.gs.time || 0, blocs: s.edits.length / 4, mission: s.missions.i || 0, perso: s.character || 0 }; }
  // b est nettement plus petite que a : ce n'est pas la suite de la même partie
  function recule(a, b) { return b.temps < a.temps - 60 || b.blocs < a.blocs - 200; }
  function jour(t) { var d = new Date(t); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  var base = null;
  function ouvrir() {
    if (!base) base = new Promise(function (oui, non) {
      var r = indexedDB.open(BASE, 1);
      r.onupgradeneeded = function () { r.result.createObjectStore(BOITE, { keyPath: 'id', autoIncrement: true }); };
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
  function liste() { return boite('readonly', function (b) { return b.getAll(); }).then(function (l) { return (l || []).sort(function (a, b) { return b.quand - a.quand; }); }); }

  // Range une copie. protegee : copie faite juste avant un remplacement, gardée à part des copies automatiques.
  var derniere = 0, dernierTexte = '', dernierProtege = '';
  function ranger(texte, protegee) {
    var s = objet(texte); if (!valide(s)) return Promise.resolve();
    var sans = texte.replace(/"date":\d+/, '');
    if (sans === (protegee ? dernierProtege : dernierTexte)) return Promise.resolve();
    if (protegee) dernierProtege = sans; else { dernierTexte = sans; derniere = Date.now(); }
    var m = mesure(s), f = { quand: Date.now(), jour: jour(Date.now()), protegee: !!protegee, temps: m.temps, blocs: m.blocs, mission: m.mission, perso: m.perso, texte: texte };
    return boite('readwrite', function (b) { b.add(f); }).then(trier).catch(function () { /* coffre plein ou fermé : le jeu continue */ });
  }
  function trier() {
    return liste().then(function (l) {
      var jeter = [], vus = {}, n = 0, p = 0, limite = Date.now() - JOURS * 86400000;
      l.forEach(function (f) {
        if (f.protegee) { if (++p > PROTEGEES) jeter.push(f.id); return; }
        var premier = !vus[f.jour]; vus[f.jour] = 1;
        if (++n <= AUTOS || (premier && f.quand > limite)) return;
        jeter.push(f.id);
      });
      if (jeter.length) return boite('readwrite', function (b) { jeter.forEach(function (id) { b.delete(id); }); });
    });
  }

  // Toutes les écritures de la sauvegarde passent par ici (le jeu, l'import, la partie gardée sur le site)
  var ecrire = Storage.prototype.setItem, effacer = Storage.prototype.removeItem;
  function avant(nouveau) {
    var brut = null; try { brut = localStorage.getItem(CLE); } catch (e) { return; }
    if (!brut || brut === nouveau) return;
    var a = objet(brut), b = nouveau ? objet(nouveau) : null;
    if (!valide(a)) return;
    var m = mesure(a);
    if (m.temps < 120 && m.blocs < 20) return; // une partie de moins de 2 minutes n'encombre pas le coffre
    if (!b || !valide(b) || recule(m, mesure(b))) ranger(brut, true);
  }
  Storage.prototype.setItem = function (k, v) {
    if (k === CLE && this === window.localStorage) { try { avant(String(v)); } catch (e) { /* jamais gêner la sauvegarde */ } }
    ecrire.apply(this, arguments);
    if (k === CLE && this === window.localStorage && Date.now() - derniere > PAUSE) ranger(String(v), false);
  };
  Storage.prototype.removeItem = function (k) {
    if (k === CLE && this === window.localStorage) { try { avant(null); } catch (e) { /* idem */ } }
    effacer.apply(this, arguments);
  };

  // En arrivant : on demande au navigateur de ne pas vider le jeu tout seul, et on range la partie telle qu'elle est
  try { navigator.storage && navigator.storage.persist && navigator.storage.persist().catch(function () {}); } catch (e) { /* vieux navigateur */ }
  liste().then(function (l) {
    var auto = l.filter(function (f) { return !f.protegee; })[0];
    if (auto) { derniere = auto.quand; dernierTexte = auto.texte.replace(/"date":\d+/, ''); }
    var brut = null; try { brut = localStorage.getItem(CLE); } catch (e) { /* pas d'accès */ }
    if (brut && Date.now() - derniere > PAUSE) ranger(brut, false);
  }).catch(function () {});

  // ---------- le bouton et la fenêtre ----------
  function duree(t) { t = Math.round(t / 60); return t < 60 ? t + ' min de jeu' : Math.floor(t / 60) + ' h ' + ('0' + t % 60).slice(-2) + ' de jeu'; }
  function quand(t) {
    var d = new Date(t), j = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'][d.getDay()];
    var m = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][d.getMonth()];
    return j + ' ' + d.getDate() + ' ' + m + ' à ' + d.getHours() + 'h' + ('0' + d.getMinutes()).slice(-2);
  }
  function el(nom, style, texte, parent) { var e = document.createElement(nom); if (style) e.style.cssText = style; if (texte) e.textContent = texte; if (parent) parent.appendChild(e); return e; }

  function reprendre(f) {
    if (window.MCCoffre.remplacer) return window.MCCoffre.remplacer(f); // places.js : la copie devient une partie de plus
    var brut = null; try { brut = localStorage.getItem(CLE); } catch (e) { /* rien */ }
    var fin = function () {
      ecrire.call(localStorage, CLE, f.texte);
      try { sessionStorage.setItem(REPRISE, '1'); } catch (e) { /* on passera par le menu */ }
      location.reload();
    };
    // la partie en cours va au coffre avant d'être remplacée
    if (brut && brut !== f.texte) { ranger(brut, true).then(fin, fin); } else fin();
  }

  function fenetre() {
    var fond = el('div', 'position:fixed;inset:0;z-index:99998;background:#0b0820cc;display:flex;align-items:center;justify-content:center;padding:16px', '', document.body);
    var carte = el('div', 'background:#241a4a;color:#fff;border-radius:18px;max-width:560px;width:100%;max-height:86vh;overflow:auto;padding:20px;font:700 15px Nunito,system-ui,sans-serif;box-shadow:0 12px 40px #000a', '', fond);
    el('div', 'font:400 26px Lilita One,Nunito,sans-serif;margin-bottom:4px', '🧰 Copies de secours', carte);
    el('div', 'opacity:.8;margin-bottom:12px', 'Le jeu garde des copies de ta partie. Si elle a disparu ou si tu as recommencé par erreur, reprends-en une ici. Elle s\'ajoutera à tes parties, sans rien remplacer.', carte);
    var corps = el('div', '', 'On regarde dans le coffre...', carte);
    var fermer = el('button', 'margin-top:14px;width:100%;padding:12px;border:0;border-radius:12px;background:#ffffff22;color:#fff;font:800 16px Nunito,sans-serif;cursor:pointer', '✕ Fermer', carte);
    fermer.addEventListener('click', function () { fond.remove(); });
    fond.addEventListener('click', function (e) { if (e.target === fond) fond.remove(); });
    liste().then(function (l) {
      corps.textContent = '';
      if (!l.length) { corps.textContent = 'Le coffre est encore vide. Une copie est rangée toutes les 5 minutes de jeu.'; return; }
      l.forEach(function (f) {
        var ligne = el('div', 'display:flex;gap:10px;align-items:center;background:#ffffff14;border-radius:12px;padding:10px 12px;margin-bottom:8px', '', corps);
        var txt = el('div', 'flex:1;min-width:0', '', ligne);
        el('div', 'font-weight:900', (f.protegee ? '🛟 ' : '') + quand(f.quand), txt);
        el('div', 'opacity:.8;font-size:13px', duree(f.temps) + ' · ' + f.blocs.toLocaleString('fr-FR') + ' blocs · mission ' + (f.mission + 1) + (f.protegee ? ' · gardée avant un remplacement' : ''), txt);
        var b = el('button', 'border:0;border-radius:10px;padding:10px 14px;background:#ffcc33;color:#222;font:900 14px Nunito,sans-serif;cursor:pointer;white-space:nowrap', 'Reprendre', ligne);
        b.setAttribute('data-coffre', f.id);
        b.addEventListener('click', function () {
          if (b.dataset.sur) { b.textContent = '...'; Promise.resolve(reprendre(f)).catch(function () { b.textContent = 'Réessaie'; }); return; }
          b.dataset.sur = '1'; b.textContent = 'Oui, reprendre'; b.style.background = '#7dff9a';
        });
      });
    }).catch(function () { corps.textContent = 'Le coffre ne s\'ouvre pas sur ce navigateur.'; });
  }

  function bouton() {
    if (window.MCPlaces) return; // le bouton « Mes parties » mène aussi ici
    var m = document.querySelector('#menu .menu-btns'); if (!m || document.getElementById('mc-coffre-btn')) return;
    var b = el('button', '', '🧰 Mes parties gardées', null);
    b.id = 'mc-coffre-btn'; b.className = 'btn alt sx-btn';
    b.style.cssText = 'display:none;margin-top:8px';
    b.addEventListener('click', fenetre);
    m.appendChild(b);
    function voir() { liste().then(function (l) { b.style.display = l.length ? '' : 'none'; }).catch(function () {}); }
    voir(); setInterval(voir, 30000);
  }
  if (document.readyState === 'complete') bouton(); else addEventListener('load', bouton);

  window.MCCoffre = { liste: liste, ranger: ranger, reprendre: reprendre, fenetre: fenetre, poser: function (t) { try { ecrire.call(localStorage, CLE, t); return true; } catch (e) { return false; } } };
})();
