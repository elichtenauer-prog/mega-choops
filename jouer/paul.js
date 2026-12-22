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

  // Pose la partie de Paul sur l'appareil. Si elle y est déjà et qu'il a continué à jouer, on n'y touche pas.
  function installer(maison) {
    var brut = localStorage.getItem(CLE), ici = null;
    try { ici = JSON.parse(brut); } catch (e) { /* illisible : on repart de l'ancienne partie */ }
    if (localStorage.getItem(FAIT) && valide(ici) && ici.gs.time >= maison.gs.time) return 'gardee';
    var r = JSON.stringify(fusion(ici, maison));
    if (brut) try { localStorage.setItem(AVANT, brut); } catch (e) { /* pas de place pour la copie de secours */ }
    try { localStorage.setItem(CLE, r); } catch (e) { localStorage.removeItem(AVANT); localStorage.setItem(CLE, r); }
    localStorage.setItem(FAIT, '1');
    if (!localStorage.getItem('mc-prenom')) localStorage.setItem('mc-prenom', 'Paul');
    return valide(ici) ? 'fusion' : 'posee';
  }
  window.MCPaul = { fusion: fusion, installer: installer };
  if (typeof module !== 'undefined') module.exports = window.MCPaul;
})();
