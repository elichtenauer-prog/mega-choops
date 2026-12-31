/* MEGA CHOOPS - la partie de Paul (décembre 2026)
   Chargé par la page d'accueil seulement quand le serveur accepte le code de Paul.
   Réunit la partie déjà présente sur l'appareil et l'ancienne partie de Paul (celle avec sa maison) : rien n'est perdu d'un côté ni de l'autre. */
(function () {
  'use strict';
  var CLE = 'megachoops-save-v4', AVANT = 'megachoops-save-avant-paul', FAIT = 'mc-paul';

  function valide(s) { return !!s && s.v === 4 && !!s.gs && !!s.player && Array.isArray(s.player.items) && !!s.missions && typeof s.missions.i === 'number' && Array.isArray(s.edits); }
  function avance(a, b) { return a.missions.i !== b.missions.i ? a.missions.i > b.missions.i : (a.gs.time || 0) >= (b.gs.time || 0); }
  function union(a, b, cle) {
    var vus = {}, r = [];
    (a || []).concat(b || []).forEach(function (x) { var k = cle ? cle(x) : JSON.stringify(x); if (!vus[k]) { vus[k] = 1; r.push(x); } });
    return r;
  }
  // objets : ce qui est gagné dans une des deux parties reste gagné (p = partie la plus avancée)
  function reunir(p, q) {
    if (q === undefined || q === null) return p;
    if (p === undefined || p === null) return q;
    if (Array.isArray(p) && Array.isArray(q)) return union(p, q);
    if (typeof p === 'object' && typeof q === 'object' && !Array.isArray(p) && !Array.isArray(q)) {
      var r = {}; Object.keys(p).concat(Object.keys(q)).forEach(function (k) { r[k] = reunir(p[k], q[k]); }); return r;
    }
    if (typeof p === 'boolean' && typeof q === 'boolean') return p || q;
    return p;
  }

  // ici : partie trouvée sur l'appareil (ou null), maison : ancienne partie de Paul
  function fusion(ici, maison) {
    if (!valide(maison)) throw new Error('partie de Paul illisible');
    if (!valide(ici)) return maison;
    var p = avance(ici, maison) ? ici : maison, q = p === ici ? maison : ici, r = JSON.parse(JSON.stringify(p)), g = r.gs, h = q.gs;
    ['crystals', 'milestones', 'medals', 'keys', 'gatesOpen', 'bossesDone', 'chests'].forEach(function (k) { g[k] = union(p.gs[k], h[k]); });
    ['kills', 'time', 'mathGood'].forEach(function (k) { g[k] = Math.max(p.gs[k] || 0, h[k] || 0); });
    g.portalOpen = !!(g.portalOpen || h.portalOpen); g.bossDefeated = !!(g.bossDefeated || h.bossDefeated);
    g.quest = reunir(p.gs.quest || {}, h.quest || {});
    g.quest.clueTarget = (p.gs.quest || {}).clueTarget || null;

    var a = r.player, b = q.player;
    a.found = union(a.found, b.found); a.wings = !!(a.wings || b.wings);
    a.armor = Math.max(a.armor || 0, b.armor || 0); a.armorTier = Math.max(a.armorTier || 0, b.armorTier || 0);
    a.build = a.build || {}; Object.keys(b.build || {}).forEach(function (k) { a.build[k] = Math.max(a.build[k] || 0, b.build[k]); });
    r.character = (ici.character || maison.character) || 0;

    r.pickups.crystals = union(r.pickups.crystals, q.pickups.crystals);
    r.pickups.wings = r.pickups.wings || q.pickups.wings;
    r.pickups.lootTaken = union(r.pickups.lootTaken, q.pickups.lootTaken);
    r.quizzes = union(r.quizzes, q.quizzes); r.pet = !!(r.pet || q.pet);

    // meubles et défenses des deux parties, un seul par emplacement
    var m = r.mods = r.mods || {}, n = q.mods || {};
    Object.keys(n).forEach(function (k) { if (m[k] === undefined || m[k] === null) m[k] = n[k]; });
    var iciF = (ici.mods || {}).furniture, maiF = (maison.mods || {}).furniture;
    if (Array.isArray(iciF) || Array.isArray(maiF)) m.furniture = union(iciF, maiF, function (x) { return [x[1], x[2], x[3], x[8]].join(); });
    if (m.defense && n.defense) m.defense.turrets = union(m.defense.turrets, n.defense.turrets, function (x) { return [x.x, x.y, x.z].join(); });

    // blocs : la partie de l'appareil passe en dernier, mais un trou n'efface jamais un bloc construit dans l'ancienne
    var blocs = new Map(), i, k, e = maison.edits;
    for (i = 0; i < e.length; i += 4) blocs.set(e[i] + ',' + e[i + 1] + ',' + e[i + 2], e[i + 3]);
    e = ici.edits;
    for (i = 0; i < e.length; i += 4) { k = e[i] + ',' + e[i + 1] + ',' + e[i + 2]; if (e[i + 3] || !blocs.get(k)) blocs.set(k, e[i + 3]); }
    r.edits = []; blocs.forEach(function (v, c) { c = c.split(','); r.edits.push(+c[0], +c[1], +c[2], v); });
    r.date = Date.now();
    return r;
  }

  /* La partie est aussi gardée sur le site : chaque appareil où Paul a tapé son code la lit en arrivant et l'envoie à chaque sauvegarde du jeu.
     mc-paul-rev : dernière version du site connue ici ; mc-paul-vu : empreinte, temps de jeu et nombre de blocs à ce moment-là. */
  function lis(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  // Depuis la version « sauvegarde sûre », un code d'achat garde aussi sa partie sur le site, avec les mêmes règles que celle de Paul.
  var PAUL = !!lis('mc-paul-jeton'), JETON = PAUL ? 'mc-paul-jeton' : 'mc-debloque', REV = PAUL ? 'mc-paul-rev' : 'mc-nuage-rev', VU = PAUL ? 'mc-paul-vu' : 'mc-nuage-vu', REPRISE = 'megachoops-reprise-import';
  function objet(t) { try { return JSON.parse(t); } catch (e) { return null; } }
  function sig(t) { t = t.replace(/"date":\d+/, ''); var h = 2166136261; for (var i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619); return (h >>> 0) + '.' + t.length; }
  // une seule des parties côte à côte (places.js) est gardée sur le site : la première envoyée. Les autres restent sur l'appareil, jamais mélangées.
  var LIEN = 'mc-nuage-place';
  function autre() { var l = lis(LIEN), i = lis('mc-place'); return !!l && !!i && l !== i; }
  function noter(rev, texte, s) { if (lis('mc-place')) localStorage.setItem(LIEN, lis('mc-place')); localStorage.setItem(REV, String(rev)); localStorage.setItem(VU, JSON.stringify([sig(texte), s.gs.time || 0, s.edits.length / 4])); }
  // une partie importée ou recommencée à zéro ne doit pas remplacer la grande partie
  function recule(s) { var v = objet(lis(VU)); return !!v && ((s.gs.time || 0) < v[1] - 60 || s.edits.length / 4 < v[2] - 200); }
  function poser(texte) {
    var brut = lis(CLE);
    if (brut && brut !== texte) try { localStorage.setItem(AVANT, brut); } catch (e) { /* pas de place pour la copie de secours */ }
    window.MCMemePartie = true; // la version du site est la même partie, pas une de plus
    try { try { localStorage.setItem(CLE, texte); } catch (e) { localStorage.removeItem(AVANT); localStorage.setItem(CLE, texte); } } finally { window.MCMemePartie = false; }
  }

  // Met d'accord l'appareil et le site. Rend 'gardee' (rien changé ici), 'posee' (version du site) ou 'fusion' (les deux réunies).
  function accorder(nuage, rev) {
    var brut = lis(CLE), ici = objet(brut), base = lis(REV), vu = objet(lis(VU)), r, texte;
    if (!valide(nuage)) throw new Error('partie de Paul illisible');
    var tn = JSON.stringify(nuage);
    if (!valide(ici)) { poser(tn); noter(rev, tn, nuage); return 'posee'; }
    var change = !vu || sig(brut) !== vu[0];
    if (base === String(rev) && !recule(ici)) return 'gardee';
    if (base !== null && !change) { poser(tn); noter(rev, tn, nuage); return 'posee'; }
    r = fusion(ici, nuage); texte = JSON.stringify(r); poser(texte); noter(rev, tn, nuage); return 'fusion';
  }

  // Page d'accueil, quand le code est accepté
  function installer(nuage, rev, jeton) {
    JETON = 'mc-paul-jeton'; REV = 'mc-paul-rev'; VU = 'mc-paul-vu'; // le code de Paul vient d'être accepté sur cette page
    var r = accorder(nuage, rev);
    localStorage.setItem(FAIT, '1'); localStorage.setItem(JETON, jeton);
    if (!lis('mc-prenom')) localStorage.setItem('mc-prenom', 'Paul');
    return r;
  }

  function appel(quoi, corps, garder) {
    return fetch('../api/partie.php?' + quoi, { method: 'POST', headers: { 'X-MC-Jeton': lis(JETON), 'Content-Type': 'application/octet-stream' }, body: corps || '', cache: 'no-store', keepalive: !!garder })
      .then(function (r) { return r.json().then(function (d) { d.st = r.status; return d; }); });
  }
  function serrer(t) {
    if (typeof CompressionStream === 'undefined') return Promise.resolve(new Blob([t]));
    return new Response(new Blob([t]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
  }

  // Page du jeu
  function jeu() {
    var bloque = false, conflit = false, enCours = false, encore = false, minuteur = 0, cacheA = 0, ligne = null, ecrire = Storage.prototype.setItem;
    function dire(t) {
      var m = document.querySelector('#menu .menu-btns'); if (!m) { if (document.readyState !== 'complete') addEventListener('load', function () { dire(t); }, { once: true }); return; }
      if (!ligne) { ligne = document.createElement('div'); ligne.style.cssText = 'font-weight:800;font-size:14px;text-align:center;margin-top:8px;color:#fff;text-shadow:0 2px 0 #0008'; m.appendChild(ligne); }
      ligne.textContent = t;
    }
    // le jeu écrit sa sauvegarde lui-même : on part de là pour l'envoyer, et on l'arrête pendant un rechargement
    Storage.prototype.setItem = function (k, v) { if (k === CLE && bloque) return; ecrire.call(this, k, v); if (k === CLE) { clearTimeout(minuteur); minuteur = setTimeout(envoyer, 800); } };
    function recharger(reprendre) { bloque = true; if (reprendre) try { sessionStorage.setItem(REPRISE, '1'); } catch (e) { /* on passera par le menu */ } location.reload(); }

    function envoyer(vite) {
      if (bloque) return Promise.resolve();
      if (autre()) { dire('💾 Cette partie est gardée sur cet appareil'); return Promise.resolve(); }
      if (enCours) { encore = true; return Promise.resolve(); }
      var texte = lis(CLE), s = objet(texte), vu = objet(lis(VU)), base = lis(REV);
      if (!valide(s) || (vu && vu[0] === sig(texte))) return Promise.resolve();
      enCours = true;
      var suite;
      if (!conflit && recule(s)) {
        conflit = true;
        // partie importée : on la réunit tout de suite avec la grande et on reprend. Nouvelle partie : on laisse jouer, la grande reste à l'abri.
        if (s.gs.time >= 120) suite = appel('a=lire').then(function (d) { if (!d.ok) return; accorder(objet(d.partie), d.rev); recharger(true); });
      }
      if (!suite) suite = conflit
        ? appel('a=lire').then(function (d) { if (d.ok) return serrer(JSON.stringify(fusion(s, objet(d.partie)))).then(function (b) { return appel('base=' + d.rev, b); }); })
        : serrer(texte).then(function (b) { return appel('base=' + base, b, vite === true && b.size < 63000); }).then(function (d) {
            if (d.ok) { noter(d.rev, texte, s); dire('☁️ Partie enregistrée sur le site'); }
            else if (d.st === 409) { conflit = true; encore = true; } // un autre appareil a joué entre-temps
            else if (d.st === 403) dire('☁️ Retape ton code sur megachoops.com pour garder ta partie sur le site');
          });
      return suite.catch(function () { dire('☁️ Pas de connexion : ta partie est gardée ici et sera envoyée plus tard'); })
        .then(function () { enCours = false; if (encore) { encore = false; clearTimeout(minuteur); minuteur = setTimeout(envoyer, 800); } });
    }

    // En arrivant (ou en revenant sur la page) : si un autre appareil a joué, on prend sa version avant de continuer
    function arriver(voile) {
      if (autre()) { dire('💾 Cette partie est gardée sur cet appareil'); return Promise.resolve(); }
      return appel('a=lire&rev=' + lis(REV)).then(function (d) {
        if (!d.ok) { if (d.st === 403) dire('☁️ Retape ton code sur megachoops.com pour garder ta partie sur le site'); return; }
        // code d'achat dont rien n'est encore gardé sur le site : la partie d'ici est la première
        if (d.rev === 0 && d.partie === null) { if (lis(REV) !== '0') { localStorage.setItem(REV, '0'); localStorage.removeItem(VU); } return envoyer(); }
        if (d.partie === undefined && !recule(objet(lis(CLE)) || { gs: {}, edits: [] })) { dire('☁️ Partie enregistrée sur le site'); return envoyer(); }
        if (voile && !voile.isConnected) { conflit = true; return; } // réponse trop tardive : il joue déjà
        return (d.partie === undefined ? appel('a=lire') : Promise.resolve(d)).then(function (e) { if (e.ok && accorder(objet(e.partie), e.rev) !== 'gardee') recharger(false); });
      }).catch(function () { dire('☁️ Pas de connexion : ta partie est gardée ici et sera envoyée plus tard'); });
    }
    var voile = document.createElement('div');
    voile.textContent = 'On va chercher ta partie...';
    voile.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:#1b1436;color:#fff;font:800 22px Nunito,sans-serif';
    document.documentElement.appendChild(voile);
    var fin = setTimeout(function () { voile.remove(); }, 6000);
    arriver(voile).then(function () { clearTimeout(fin); if (!bloque) voile.remove(); });
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { cacheA = Date.now(); clearTimeout(minuteur); setTimeout(function () { envoyer(true); }, 0); }
      else if (cacheA && Date.now() - cacheA > 30000) arriver(null);
    });
    addEventListener('online', function () { envoyer(); });
  }

  window.MCPaul = { fusion: fusion, installer: installer };
  if (/\/jouer\//.test(location.pathname) && lis(JETON) && !lis('mc-famille')) jeu(); // avec un code de famille, places.js garde toutes les parties
})();
