/* MEGA CHOOPS - LES MISSIONS ONT UN BUT (31 décembre 2026).
   Les 27 missions gardent leur ordre, leurs règles et leurs récompenses. Ce fichier ajoute :
     - un titre qui dit POURQUOI on le fait,
     - après chaque mission, une page du journal de Papi Quartz (la grande histoire, voir HISTOIRE.md),
     - l'Éclat autour du cou du héros : il grandit avec les missions et donne 5 pouvoirs qui servent pour toujours.
   Rien n'est ajouté à la sauvegarde sauf « déjà annoncé » : les pouvoirs se calculent avec le numéro de mission, les vieilles parties les ont donc tout de suite. */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  // id : [ nouveau titre, page du journal montrée quand la mission est réussie ]
  var SENS = {
    weapon: ['Réveille-toi, Éclaireur : trouve de quoi te défendre', 'Le Grand Cœur s\'est brisé cette nuit. Un enfant a un éclat autour du cou. C\'est peut-être lui, notre dernier espoir.'],
    kill: ['Protège l\'île : bats 3 monstres', 'Les monstres ont peur de la lumière du petit éclat. Bien !'],
    craft: ['Apprends à construire : casse un bloc', 'Ce qui est cassé peut se reconstruire, bloc par bloc. C\'est le secret des Choops.'],
    car: ['Répare la route des îles : dérape en buggy', 'Mon vieux buggy roule encore ! Il faudra aller vite pour retrouver tout le monde.'],
    wings: ['Demande à Plumette les ailes des Éclaireurs', 'Plumette gardait mes ailes depuis 100 ans. Elle ne les donne qu\'aux courageux.'],
    master: ['Pars chercher ta famille en bas, sur l\'Île Maîtresse', 'Les Choops se sont cachés en bas quand le ciel s\'est cassé. Ils attendent quelqu\'un.'],
    pad: ['Rouvre le chemin du ciel avec un tremplin', 'Les tremplins relient de nouveau la terre et le ciel. Les voisins peuvent se revoir !'],
    plane: ['Pilote l\'avion pour voir où sont tombés les morceaux', 'D\'en haut, j\'ai vu trois lumières : des cristaux du Grand Cœur.'],
    crystals: ['Réunis 3 cristaux du Grand Cœur', 'Ensemble, les cristaux chantent. Ils montrent la porte du Néant.'],
    portal: ['Entre dans le portail où le Cœur a été volé', 'Derrière cette porte se cache le premier gardien de Vortax.'],
    boss: ['Libère la lumière gardée par Obscurion (boss 1/3)', 'Obscurion est tombé. Vortax était mon élève... Il voulait la lumière pour lui tout seul.'],
    base: ['Gagne des alliés : aide les soldats de la base', 'Les soldats protègent la Méga-Pile, la dernière lumière de l\'île. Aide-les bien !'],
    runes: ['Trouve les 3 Runes pour calmer l\'orage', 'Les runes racontent l\'ancien temps, quand il n\'y avait qu\'un seul pays.'],
    fulgor: ['Arrête l\'orage de Fulgor, en haut du Mont Tonnerre', 'Le ciel est redevenu calme. Les bateaux et les avions peuvent repartir.'],
    horn: ['Dégèle le chemin : prends le Cor au Yéti Mutant', 'Le Cor des Glaces fait fondre la peur. Souffle fort !'],
    gelidor: ['Réchauffe la Citadelle : bats Gélidor', 'Trois gardiens, trois lumières. Vortax commence à trembler.'],
    crystal: ['Rends sa lumière au Monde de Cristal', 'Une lumière qu\'on garde pour soi s\'éteint. Une lumière qu\'on partage grandit.'],
    tree: ['Écoute le secret de l\'Arbre Millénaire', 'Cet arbre a vu le Grand Cœur entier. Sa graine mène plus haut que les nuages.'],
    beanstalk: ['Plante l\'espoir : la Graine Céleste', 'Regarde-la pousser ! Même une toute petite graine touche le ciel.'],
    castle: ['Grimpe au château du ciel chercher la Couronne', 'La Couronne Céleste ouvre le portail arc-en-ciel. C\'est là-bas qu\'il se cache.'],
    mega: ['Ouvre le Portail Arc-en-ciel et va le voir en face', 'N\'aie pas peur. Tu n\'es plus tout seul : toute l\'île est avec toi.'],
    vortax: ['Reprends la lumière volée : bats VORTAX', 'Il a crié : « Je voulais juste ne plus avoir froid. » Mais son frère s\'est enfui avec les couleurs...'],
    p2faille: ['Suis les couleurs volées dans la faille', 'Tout est gris ici. Écoute : on n\'entend même plus rire.'],
    p2gardienne: ['Aide la Gardienne à retrouver les couleurs', 'Elle a gardé une seule couleur, cachée dans sa poche. Pour ne pas oublier.'],
    p2rires: ['Fais rire de nouveau toute l\'île', 'Un rire, puis deux, puis cent ! Le jaune est revenu.'],
    p2coeurs: ['Rends leurs couleurs aux 4 royaumes', 'Vert, rouge, bleu, violet. Le monde a de nouveau envie de danser.'],
    p2mornax: ['Rends les couleurs à tous : bats MORNAX', 'Les deux frères ont pleuré ensemble. Ce qui est cassé peut se réparer. Merci, petit Éclaireur.']
  };
  var ECLATS = [   // [ missions réussies, nom, ce que ça fait ]
    [3, 'ÉCLAT VIF', '💚 Tu te soignes deux fois plus vite'],
    [8, 'ÉCLAT COURAGEUX', '🛡️ Les tirs et les coups te font un quart de dégâts en moins'],
    [13, 'ÉCLAT GÉNÉREUX', '💖 Les monstres laissent plus souvent des cœurs'],
    [19, 'ÉCLAT ARDENT', '🔥 Toutes tes armes frappent plus fort'],
    [25, 'GRAND ÉCLAT', '✨ Il te sauve d\'un K.O. une fois toutes les 3 minutes']
  ];
  var O, G, I, sauve = -999, S = { niveau: function (n) { return G && G.missions && G.missions.i >= ECLATS[n][0]; } };
  function titres(g) { if (!g || !g.missions || !g.missions.list) return false; g.missions.list.forEach(function (m) { var s = SENS[m.id], d = Object.getOwnPropertyDescriptor(m, 'title'); if (s && d && d.writable) m.title = s[0]; }); return true; }
  // dès le menu : la première carte de mission s'affiche avant le reste
  var essai = setInterval(function () { if (titres(window.__game)) clearInterval(essai); }, 100);
  var M = OC.module({
    id: 'sens', etat: function () { return { ecl: 0 }; },
    init: function (o) {
      O = o; G = o.game; I = o.I; var K = o.K;
      titres(G);
      K.on('mission:done', function (q) { var s = q && q.m && SENS[q.m.id]; if (s && M.pret) G.later(4, function () { O.toast('📖 Journal de Papi Quartz : « ' + s[1] + ' »', '#ffe9b0'); }); });
      K.on('hud:kills', function () { if (S.niveau(2) && Math.random() < .2 && G.pickups.spawnHeart) { var p = G.player.pos; G.pickups.spawnHeart(new K.V3(p.x + (Math.random() - .5) * 3, p.y + .8, p.z + (Math.random() - .5) * 3)); } });
      var P = G.player, hu = P.hurt; P.hurt = function (n, a) {
        if (S.niveau(1)) n *= .75;
        if (S.niveau(4) && !(this.invuln > 0) && I.mode === 'playing' && this.hp - n * (1 - (this.armorReduction ? this.armorReduction() : 0)) <= 0 && I.time - sauve > 180) { sauve = I.time; this.hp = 40; this.invuln = 3; O.eclat(this.pos.x, this.pos.y + 1, this.pos.z, [0xffd34d, 0xffffff, 0xff9ad5], 50); O.son('gate'); O.toast('✨ Ton Éclat t\'a sauvé !', '#ffd34d', true); return; }
        return hu.call(this, n, a);
      };
      var J = G.projectiles, sp = J.spawn; J.spawn = function (t) { if (t && t.owner === 'player' && S.niveau(3)) { t = Object.assign({}, t, { dmg: t.dmg * 1.15 }); if (t.splashDmg) t.splashDmg *= 1.15; } return sp.call(J, t); };
      M.t = 0;
    },
    update: function (dt) {
      if (I.mode !== 'playing') return; M.pret = true; var s = M.s, i = G.missions.i, p = G.player, n = 0; ECLATS.forEach(function (e) { if (i >= e[0]) n++; });
      if (S.niveau(0) && p.hp > 0 && p.hp < 100 && I.time - (p.lastHurt || -99) > 2) p.heal(dt * 10);
      M.t += dt; if (n > s.ecl && M.t > 12 && !(G.defense && (G.defense.wave || G.defense.attack)) && !(G.enemies.boss && !G.enemies.boss.dead)) {
        var vieux = n - s.ecl > 1; s.ecl = n; M.t = 0; var e = ECLATS[n - 1];
        O.popup(vieux ? { title: '✨ TON ÉCLAT A GRANDI !', text: 'Grâce à toutes tes missions, le cristal autour de ton cou a ' + n + ' pouvoir' + (n > 1 ? 's' : '') + ' sur 5 : ' + ECLATS.slice(0, n).map(function (q) { return q[2].slice(q[2].indexOf(' ') + 1); }).join(', ').toLowerCase() + '.', color: '#ffd34d', legendary: true } : { title: '✨ ' + e[1] + ' !', text: 'Le cristal autour de ton cou grandit avec tes missions. ' + e[2], sub: n < 5 ? 'Prochain pouvoir à la mission ' + (ECLATS[n][0] + 1) : 'Tu as les 5 pouvoirs !', color: '#ffd34d', legendary: true }); O.son('victory');
      }
    }
  });
  window.MCSens = { SENS: SENS, ECLATS: ECLATS, M: M, niveau: S.niveau };
})();
