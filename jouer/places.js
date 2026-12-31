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
    if (k === CLE && this === window.localStorage) bientot();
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
  function nommer(id, nom, duSite) {
    if (!duSite && lis(FAM)) { pose('mc-famille-nom', id); bientot(); }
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

  // ---------- code de famille : toutes les parties aussi sur le site (api/parties.php) ----------
  // mc-famille : le jeton. mc-famille-vu : pour chaque place, la version du site et l'empreinte de la partie à ce moment-là.
  // Deux appareils qui jouent la même partie chacun de leur côté : les deux restent, chacune à sa place. Rien n'est mélangé.
  var FAM = 'mc-famille', VU = 'mc-famille-vu', loin = [], etatNuage = '', enCours = null, encore = false, minuteur = 0, dernierEnvoi = 0;
  function vus() { return objet(lis(VU) || '{}') || {}; }
  function noter(id, rev, texte) { var v = vus(); var o = rev && objet(texte); if (o) v[id] = [rev, sig(texte), o.gs.time || 0, o.edits.length / 4, o.missions.i || 0, (o.gs.medals || []).length]; else delete v[id]; pose(VU, JSON.stringify(v)); }
  function sig(t) { t = sans(t); var h = 2166136261; for (var i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0) + '.' + t.length; }
  function enJeu() { var m = document.getElementById('menu'); return !!m && m.classList.contains('hidden'); }
  function appel(quoi, corps) {
    return fetch('../api/parties.php?' + quoi, { method: 'POST', headers: { 'X-MC-Jeton': lis(FAM), 'Content-Type': 'application/octet-stream' }, body: corps || '', cache: 'no-store' })
      .then(function (r) { return r.json().then(function (d) { d.st = r.status; return d; }); });
  }
  function serrer(t) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve(new Blob([t]));
    return new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
  }
  function envoyer(f, base) {
    return serrer(f.texte).then(function (b) { return appel('a=garder&place=' + f.id + '&base=' + base, b); }).then(function (d) { if (d.ok) noter(f.id, d.rev, f.texte); return d; });
  }
  function lireLoin(id) { return appel('a=lire&place=' + id).then(function (d) { if (!d.ok || !valide(objet(d.partie))) throw new Error('partie illisible'); return d; }); }
  // La version du site remplace celle d'ici, qui en est un ancien moment. Jamais pendant qu'on joue.
  function prendre(f, d) {
    if (f.ouverte && (enJeu() || lis(CLE) !== f.texte)) return Promise.resolve();
    if (sig(f.texte) !== sig(d.partie)) C.ranger(f.texte, true); // celle d'ici reste dans les copies de secours
    window.MCMemePartie = true;
    var fait = garder(f.id, d.partie); window.MCMemePartie = false;
    return fait.then(function () {
      if (f.ouverte) { if (enJeu() || lis(CLE) !== f.texte || !C.poser(d.partie)) return; relever(); }
      noter(f.id, d.rev, d.partie);
    });
  }
  // La même place a avancé ici et ailleurs : celle d'ici prend une place à elle
  function separer(f) {
    var n = numero(), g = { id: n, texte: f.texte };
    return garder(n, f.texte).then(function () {
      if (f.nom) return boite('readwrite', function (b) { var q = b.get(n); q.onsuccess = function () { q.result.nom = f.nom.slice(0, 22) + ' 2'; b.put(q.result); }; });
    }).then(function () {
      if (place === f.id) place = n; if (lis(ICI) === f.id) pose(ICI, n);
      noter(f.id, 0); return boite('readwrite', function (b) { b.delete(f.id); });
    }).then(function () { return envoyer(g, 0); });
  }
  // juste rouverte quelques instants, sans rien faire
  function pareille(f, v) { return f.temps - v[2] < 60 && f.blocs === v[3] && f.mission === v[4] && (objet(f.texte).gs.medals || []).length === v[5]; }
  // tous les blocs de a sont dans b, à l'identique
  function dedans(a, b) {
    var m = new Map(), i, e = b.edits; for (i = 0; i < e.length; i += 4) m.set(e[i] + ',' + e[i + 1] + ',' + e[i + 2], e[i + 3]);
    e = a.edits; for (i = 0; i < e.length; i += 4) if (m.get(e[i] + ',' + e[i + 1] + ',' + e[i + 2]) !== e[i + 3]) return false;
    return true;
  }
  function accorder(f, r) {
    var v = vus()[f.id], s;
    if (f.temps < 120 && !r) return Promise.resolve(); // à peine commencée
    if (!r) return envoyer(f, 0);
    s = sig(f.texte);
    if (v && r.rev === v[0]) return s === v[1] ? Promise.resolve() : envoyer(f, r.rev).then(function (d) { if (d.st === 409) return separer(f); });
    return lireLoin(f.id).then(function (d) {
      if (sig(d.partie) === s) return noter(f.id, d.rev, f.texte);
      if (v && (s === v[1] || pareille(f, v))) return prendre(f, d);
      if (v) return separer(f); // avancée ici et ailleurs
      var ici = objet(f.texte), la = objet(d.partie);
      if (suite(la, ici) && dedans(la, ici)) return envoyer(f, d.rev).then(function (e) { if (e.st === 409) return separer(f); });
      if (suite(ici, la) && dedans(ici, la)) return prendre(f, d);
      return separer(f);
    });
  }
  function synchroniser() {
    if (!lis(FAM)) return Promise.resolve();
    if (enCours) { encore = true; return enCours; }
    dernierEnvoi = Date.now();
    enCours = appel('a=liste').then(function (d) {
      if (!d.ok) { etatNuage = d.st === 403 ? '☁️ Remets ton code pour garder tes parties sur le site' : '☁️ Le site ne répond pas : tes parties sont gardées ici'; return; }
      var la = {}; d.parties.forEach(function (r) { la[r.place] = r; });
      return liste().then(function (l) {
        return l.reduce(function (p, f) {
          return p.then(function () { return accorder(f, la[f.id]); }).then(function () {
            var r = la[f.id]; if (r && r.nom && r.nom !== f.nom && lis('mc-famille-nom') !== f.id) return nommer(f.id, r.nom, true);
            if (f.nom && (!r || r.nom !== f.nom) && vus()[f.id]) return appel('a=nom&place=' + f.id, f.nom).then(function () { if (lis('mc-famille-nom') === f.id) ote('mc-famille-nom'); });
          });
        }, Promise.resolve());
      }).then(function () { return Promise.all([appel('a=liste'), liste()]); }).then(function (r) {
        if (r[0].ok) loin = r[0].parties.filter(function (x) { return !r[1].some(function (f) { return f.id === x.place; }); });
        etatNuage = '☁️ Toutes tes parties sont gardées sur le site';
      });
    }).catch(function () { etatNuage = '☁️ Pas de connexion : tes parties sont gardées ici et partiront plus tard'; })
      .then(function () { enCours = null; voir(); if (encore) { encore = false; bientot(); } });
    return enCours;
  }
  function bientot() { if (!lis(FAM)) return; clearTimeout(minuteur); minuteur = setTimeout(synchroniser, Math.max(1500, 45000 - (Date.now() - dernierEnvoi))); }
  // Une partie qui n'est que sur le site : on la prend, puis on l'ouvre
  function jouerLoin(id) { return lireLoin(id).then(function (d) { return garder(id, d.partie).then(function () { noter(id, d.rev, d.partie); return ouvrirPartie(id, d.partie); }); }); }
  function arriver() {
    if (!lis(FAM)) return Promise.resolve();
    var voile = el('div', 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#1b1436;color:#fff;font:800 22px Nunito,sans-serif', 'On va chercher tes parties...', document.documentElement);
    var fin = setTimeout(function () { voile.remove(); }, 8000);
    return synchroniser().then(function () {
      clearTimeout(fin); voile.remove();
      // appareil neuf : la partie la plus récente s'installe, « Continuer » apparaît
      if (!enJeu() && !lis(CLE) && loin.length) { var r = loin.slice().sort(function (a, b) { return b.date - a.date; })[0]; return lireLoin(r.place).then(function (d) { return garder(r.place, d.partie).then(function () { place = r.place; pose(ICI, place); noter(place, d.rev, d.partie); if (C.poser(d.partie)) location.reload(); }); }); }
    }).catch(function () {});
  }
  function essayerCode(t) {
    var c = t.toLowerCase().replace(/[^a-z0-9]/g, '');
    return fetch('../api/verifier.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: c }) }).then(function (r) { return r.json(); }).then(function (d) {
      if (d.attendre) return 'Trop d\'essais. Réessaie dans une heure.';
      if (!d.ok) return 'Ce code n\'est pas reconnu.';
      if (!d.famille) return 'Ce code se met sur la page d\'accueil de megachoops.com.';
      pose(FAM, d.jeton); pose('mc-debloque', d.jeton); location.reload(); return '✅ Code accepté !';
    }).catch(function () { return 'Pas de connexion. Réessaie plus tard.'; });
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
    var nuage = el('div', 'margin-top:12px', '', carte);
    if (lis(FAM)) nuage.textContent = etatNuage || '☁️ Code actif';
    else {
      var cb = el('button', gris, '☁️ J\'ai un code : garder toutes mes parties', nuage);
      cb.addEventListener('click', function () {
        nuage.textContent = ''; var r = el('div', 'display:flex;gap:8px', '', nuage), i = document.createElement('input'), m = el('div', 'margin-top:6px;min-height:20px', '', nuage);
        i.id = 'mc-code'; i.placeholder = 'Ton code'; i.autocapitalize = 'none'; i.autocomplete = 'off'; i.spellcheck = false; i.style.cssText = 'flex:1;min-width:0;border:0;border-radius:10px;padding:12px;font:800 18px Nunito,sans-serif;color:#222;background:#fff'; r.appendChild(i);
        var ok = el('button', 'border:0;border-radius:10px;padding:12px 18px;background:#7dff9a;color:#222;font:900 16px Nunito,sans-serif;cursor:pointer', 'OK', r); i.focus();
        function va() { if (!i.value.trim()) return; m.textContent = 'Vérification...'; essayerCode(i.value).then(function (t) { m.textContent = t; }); }
        ok.addEventListener('click', va); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') va(); });
      });
    }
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
          if (!f.ouverte && f.id !== lis('mc-nuage-place') && !(lis(FAM) && vus()[f.id])) { // celle gardée sur le site ne s'enlève pas
            var x = el('button', lien, '🗑 Enlever', bas);
            x.addEventListener('click', function () { if (!x.dataset.sur) { x.dataset.sur = '1'; x.textContent = '🗑 Oui, enlever de la liste'; x.style.color = '#ff9a9a'; return; } enlever(f).then(dessiner, dessiner); });
          }
        });
        if (lis(FAM)) loin.forEach(function (r) {
          var ligne = el('div', 'background:#ffffff14;border-radius:12px;padding:10px 12px;margin-bottom:8px;display:flex;gap:10px;align-items:center', '', corps); ligne.setAttribute('data-partie', r.place);
          var f = { id: r.place, nom: r.nom, fini: r.fini, mission: r.mission, temps: r.temps, blocs: r.blocs, date: r.date }, txt = el('div', 'flex:1;min-width:0', '', ligne);
          el('div', 'font-weight:900;font-size:17px;overflow-wrap:anywhere', titre(f), txt); el('div', 'opacity:.85;font-size:13px', '☁️ ' + detail(f), txt);
          var b = el('button', 'border:0;border-radius:10px;padding:10px 16px;background:#ffcc33;color:#222;font:900 15px Nunito,sans-serif;cursor:pointer', '▶ Jouer', ligne);
          b.addEventListener('click', function () { b.textContent = '...'; jouerLoin(r.place).catch(function () { b.textContent = 'Réessaie'; }); });
        });
      }).catch(function () { corps.textContent = 'Les parties ne s\'ouvrent pas sur ce navigateur.'; });
    }
    dessiner();
  }

  var bt = null, ligneNuage = null;
  function voir() {
    if (!bt) return;
    liste().then(function (l) {
      var n = l.length + (lis(FAM) ? loin.length : 0);
      bt.style.display = ''; bt.textContent = '🎮 Mes parties' + (n > 1 ? ' (' + n + ')' : '');
      if (etatNuage) { if (!ligneNuage) ligneNuage = el('div', 'font-weight:800;font-size:14px;text-align:center;margin-top:8px;color:#fff;text-shadow:0 2px 0 #0008', '', bt.parentNode); ligneNuage.textContent = etatNuage; }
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
    voir(); setTimeout(function () { reprendreAttente().then(verifier).then(trier).then(arriver).then(voir).catch(function () {}); }, 1200);
    addEventListener('storage', function (e) { if (e.key === ICI) voir(); });
  }
  document.addEventListener('visibilitychange', function () { if (!lis(FAM)) return; clearTimeout(minuteur); if (document.hidden) setTimeout(synchroniser, 0); else if (Date.now() - dernierEnvoi > 30000) synchroniser(); });
  addEventListener('online', function () { bientot(); });
  if (document.readyState === 'complete') bouton(); else addEventListener('load', bouton);

  window.MCPlaces = { synchroniser: synchroniser, loin: function () { return loin; }, essayerCode: essayerCode, liste: liste, jouer: jouer, ici: function () { return place; }, enlever: enlever, nommer: nommer, fenetre: fenetre, suite: suite };
})();
