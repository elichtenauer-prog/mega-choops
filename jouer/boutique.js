/* MEGA CHOOPS - l'argent du jeu, la boutique de Pépite, le garage de Turbo et l'Armure Dorée Légendaire (décembre 2026)
   Branché dans jouer/index.html par outils/brancher-boutique.py (le jeu crée window.MCBoutique).
   C'est de l'argent du jeu seulement : aucun vrai achat, aucun lien avec le paiement du site.
   Les autres fichiers du jeu donnent des pièces avec window.MCArgent.gagner(nombre, raison). */
(function () {
  'use strict';

  /* ==================== RÉGLAGES ==================== */
  var GAINS = { monstre: 2, mission: 60, medaille: 40, boss: 300, miniboss: 100, calcul: 5, cristal: 25, cle: 50, coffre: 30, ciel: 80, vague: 20, piece: 5 };
  var OR_PROTECTION = 0.8;     // l'Armure Dorée : 80 % de dégâts en moins
  var OR_SOIN = 3;             // points de vie rendus par seconde
  var OR_REPOS = 4;            // secondes sans prendre de coup avant de se soigner
  var OR_PIECES = 2;           // toutes les pièces gagnées comptent double
  var OR_PIECES_GAGNEES = 3000; // épreuve : pièces gagnées en tout depuis le début
  var CADEAU_MAX = 1500;       // cadeau de départ pour une partie déjà avancée

  // c : couleur, p : prix (0 = gratuit)
  var TEINTES = [
    ['brun', 'Brun', 0x5a3418, 0], ['noir', 'Noir', 0x1b1512, 0], ['blond', 'Blond', 0xe8c35a, 0], ['roux', 'Roux', 0xc8521c, 0],
    ['rose', 'Rose bonbon', 0xff6fb5, 60], ['bleu', 'Bleu électrique', 0x2f8dff, 60], ['vert', 'Vert slime', 0x58d832, 60],
    ['violet', 'Violet', 0x9b4dff, 60], ['blanc', 'Blanc neige', 0xf4f4f4, 60], ['feu', 'Rouge feu', 0xff3b1f, 60]
  ];
  var COIFFURES = [
    ['court', 'Coupe courte', '💇', 0], ['pics', 'Les pics', '🦔', 80], ['crete', 'La crête', '🤘', 120], ['long', 'Cheveux longs', '💁', 80],
    ['couettes', 'Les couettes', '🎀', 100], ['queue', 'Queue de cheval', '🐴', 80], ['boule', 'La grosse boule', '🎤', 150], ['chauve', 'Crâne tout lisse', '🥚', 40]
  ];
  var CHAPEAUX = [
    ['casquette', 'Casquette', '🧢', 60], ['envers', "Casquette à l'envers", '🧢', 90], ['noel', 'Bonnet de Noël', '🎅', 80], ['cowboy', 'Chapeau de cow-boy', '🤠', 120], ['chat', 'Oreilles de chat', '🐱', 120],
    ['chef', 'Toque de chef', '👨‍🍳', 150], ['pirate', 'Chapeau de pirate', '🏴‍☠️', 200], ['audio', 'Casque audio néon', '🎧', 220], ['viking', 'Casque de viking', '🪓', 250], ['hautdeforme', 'Haut-de-forme', '🎩', 250],
    ['sorcier', 'Chapeau de sorcier', '🧙', 300], ['licorne', 'Corne de licorne', '🦄', 350], ['espace', "Casque de l'espace", '🧑‍🚀', 400], ['cornes', 'Cornes de dragon', '🐲', 380], ['couronne', 'Couronne royale', '👑', 600]
  ];
  // les couleurs et les pièces cousues de chaque tenue sont plus bas : COUPES et COUTURE
  var TENUES = [
    ['foot', 'Champion de foot', '⚽', 150], ['sweat', 'Sweat Éclair', '⚡', 180], ['jungle', 'Explorateur de la jungle', '🌴', 200], ['skateur', 'Skateur', '🛹', 220],
    ['pompier', 'Pompier', '🚒', 250], ['noel', 'Lutin de Noël', '🎄', 250], ['champion', 'Blouson de champion', '🏆', 280], ['pirate', 'Pirate du ciel', '☠️', 300],
    ['ninja', 'Ninja', '🥷', 350], ['motard', 'Motard', '🏍️', 380], ['espace', 'Astronaute', '🚀', 400], ['neiges', 'Commando des neiges', '❄️', 420],
    ['robot', 'Robot', '🤖', 450], ['squelette', 'Squelette fluo', '💀', 480], ['arcenciel', 'Arc-en-ciel', '🌈', 500], ['dj', 'DJ Néon', '🎧', 550],
    ['heros', 'Super-héros', '🦸', 600], ['rockstar', 'Rock star', '🎸', 650], ['royal', 'Habit royal', '🤴', 800], ['samourai', 'Samouraï', '⛩️', 900],
    ['dragon', 'Dresseur de dragons', '🐲', 1000], ['cyber', 'Cyber ninja', '🦾', 1200], ['galaxie', 'Galaxie', '🌌', 1300], ['feu', 'Roi du feu', '🔥', 1500], ['phenix', 'Phénix légendaire', '🐦‍🔥', 1800],
    ['courant', "Courant d'Air", '🌬️', 9999, 1]   // 1 à la fin : ne se vend pas, on la gagne (super-heros.js) et elle n'apparaît qu'à ce moment-là
  ];
  // ce que la tenue pose sur la tête : 1 = on garde des cheveux courts dessous, 2 = tout est caché, 0 = les cheveux restent comme ils sont
  var COIFFES = { squelette: 2, motard: 1, dj: 0, dragon: 0, samourai: 1, cyber: 0, feu: 0, phenix: 0, jungle: 1, pompier: 1, noel: 1, pirate: 1, ninja: 2, robot: 2, heros: 0, royal: 0, courant: 1 };
  var LUNETTES = [
    ['soleil', 'Lunettes de soleil', '😎', 90], ['pixel', 'Lunettes pixel', '🕶️', 150], ['etoiles', 'Lunettes étoiles', '⭐', 140], ['moustache', 'Fausse moustache', '🥸', 100],
    ['cache', 'Bandeau de pirate', '🏴‍☠️', 110], ['ski', 'Masque de ski', '⛷️', 180], ['renard', 'Masque de renard', '🦊', 260], ['neon', 'Visière néon', '🤩', 320]
  ];
  var DOS = [
    ['caperouge', 'Cape rouge', '🧣', 200], ['skate', 'Planche de skate', '🛹', 240], ['bouclier', 'Bouclier du dragon', '🛡️', 320], ['guitare', 'Guitare électrique', '🎸', 380],
    ['epees', 'Épées croisées', '⚔️', 450], ['capeetoiles', 'Cape des étoiles', '🌌', 520], ['fusee', 'Sac fusée', '🚀', 600], ['ailesdragon', 'Ailes de dragon', '🐉', 1100]
  ];
  var PIEDS = [
    ['blanches', 'Baskets blanches', '👟', 80], ['rouges', 'Baskets montantes', '👟', 120], ['damier', 'Baskets damier', '🏁', 130], ['arc', 'Baskets arc-en-ciel', '🌈', 180],
    ['lune', 'Bottes de lune', '🌙', 220], ['neon', 'Baskets néon', '💡', 300], ['feu', 'Baskets de feu', '🔥', 380], ['or', "Baskets d'or", '🥇', 500]
  ];
  // prix, protection, couleur, lumière de la couleur, force de la lumière, couleur de la visière
  var ARMURES = [
    ['bois', 'Armure de bois', '🪵', 120, 0.10, 0x9a6a3a, 0, 0, 0xffe9a0],
    ['fer', 'Armure de fer', '⚙️', 350, 0.20, 0xb4bcc8, 0, 0, 0x7fe6ff],
    ['glace', 'Armure de glace', '🧊', 700, 0.30, 0x9fdcff, 0x2f8dff, 0.35, 0xffffff],
    ['lave', 'Armure de lave', '🌋', 1200, 0.40, 0x5a2a20, 0xff3a00, 0.22, 0xffb020],
    ['emeraude', "Armure d'émeraude", '💚', 2000, 0.50, 0x1fbf6a, 0x0a7a3a, 0.5, 0xd8ffe8],
    ['ombre', "Armure de l'ombre", '🌑', 3000, 0.55, 0x241a3a, 0x7a2fff, 0.7, 0xc89bff]
  ];
  // prix, vitesse, accélération, couleur, couleur 2, aileron (0 à 2), néon (0 = non)
  var VOITURES = [
    ['fleche', 'la Flèche Rouge', '🏎️', 1200, 1.15, 1.2, 0xd41e2a, 0xffffff, 1, 0, "Rapide et facile à conduire"],
    ['tornade', 'la Tornade Jaune', '🌪️', 2200, 1.28, 1.35, 0xffc91a, 0x17171f, 1, 0, 'Elle démarre comme une fusée'],
    ['comete', 'la Comète Bleue', '☄️', 3500, 1.4, 1.5, 0x1f6fff, 0xbfe6ff, 2, 0x3ff0ff, 'Très rapide, avec des néons'],
    ['fantome', 'le Fantôme Noir', '👻', 5000, 1.5, 1.7, 0x17171f, 0x9b4dff, 2, 0x9b4dff, 'Noir comme la nuit, avec des néons'],
    ['eclair', "l'Éclair d'Or", '⚡', 8000, 1.55, 1.9, 0xffc93a, 0xfff2b0, 2, 0xffd34d, 'Le plus rapide du jeu, tout en or']
  ];

  var CSS =
    '#bq-or{position:absolute;right:18px;bottom:254px;display:flex;align-items:center;gap:8px;padding:5px 12px 5px 10px;border-radius:14px;background:var(--panel);border:2px solid #ffd34d;color:#fff;font:400 24px "Lilita One",sans-serif;cursor:pointer;pointer-events:auto;-webkit-user-select:none;user-select:none}' +
    '#bq-or kbd{font:900 13px Nunito,sans-serif;background:#fff;color:#1b1438;border-radius:6px;padding:1px 7px}' +
    '#bq-or.pop{animation:bqpop .35s}@keyframes bqpop{40%{transform:scale(1.25)}}' +
    '#bq-plus{position:absolute;right:150px;bottom:258px;color:#ffe066;font:400 22px "Lilita One",sans-serif;text-shadow:0 2px 0 #000;pointer-events:none;opacity:0;transition:opacity .5s,transform .9s}' +
    '#bq-plus.vu{opacity:1;transform:translateY(-14px);transition:none}' +
    '#bq-auto{position:absolute;right:18px;bottom:300px;padding:8px 12px;border-radius:12px;border:3px solid #ffd34d;background:#14304acc;color:#fff;font:400 17px "Lilita One",sans-serif;cursor:pointer;pointer-events:auto;-webkit-user-select:none;user-select:none}' +
    '#bq-auto.cache,#bq.cache{display:none}' +
    '@media(max-width:1250px){#bq-or{bottom:320px}#bq-plus{bottom:324px}#bq-auto{bottom:366px}}' +
    'html.touch #bq-or{right:auto;bottom:auto;left:calc(var(--sl) + 112px);top:calc(var(--st) + 82px);font-size:15px;padding:2px 9px 2px 7px;gap:5px}html.touch #bq-or kbd{display:none}' +
    'html.touch #bq-plus{right:auto;bottom:auto;left:calc(var(--sl) + 112px);top:calc(var(--st) + 124px);font-size:15px}' +
    'html.touch #bq-auto{right:auto;bottom:auto;left:calc(var(--sl) + 8px);top:calc(var(--st) + 158px);font-size:15px;padding:9px 11px}html.touch #bq-auto kbd{display:none}' +
    '#bq{position:fixed;inset:0;z-index:30;display:flex;align-items:center;justify-content:center;background:rgba(12,8,30,.72);font-family:Nunito,sans-serif;color:#fff;-webkit-user-select:none;user-select:none}' +
    '#bq .boite{display:flex;gap:14px;width:min(1040px,calc(100vw - 24px));height:min(640px,calc(100vh - 20px));box-sizing:border-box;padding:14px;border-radius:20px;border:4px solid #ffd34d;background:#1b1438;box-shadow:0 8px 0 rgba(0,0,0,.4)}' +
    '#bq .gauche{flex:0 0 270px;display:flex;flex-direction:column;align-items:center;gap:8px;min-height:0}' +
    '#bq .gauche canvas{width:100%;flex:1;min-height:0;border-radius:14px;background:radial-gradient(circle at 50% 35%,#4a3f8a,#231a4a 75%)}' +
    '#bq .fiche{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:12px;background:#2a2060;text-align:center;font-weight:800;font-size:15px;line-height:1.3;min-height:92px}' +
    '#bq .fiche b{display:block;font:400 21px "Lilita One",sans-serif;color:#ffe066}' +
    '#bq .fiche button{margin-top:6px;padding:9px 16px;border-radius:12px;border:0;background:#5bd75b;color:#10240f;font:400 19px "Lilita One",sans-serif;cursor:pointer}' +
    '#bq .fiche button.non{background:#59557a;color:#d9d6ee;cursor:default}#bq .fiche button.gris{background:#7fe6ff;color:#0c2a3a}' +
    '#bq .droite{flex:1;display:flex;flex-direction:column;min-width:0;min-height:0}' +
    '#bq .haut{display:flex;align-items:center;gap:10px;margin-bottom:8px}' +
    '#bq .haut h2{margin:0;flex:1;font:400 26px "Lilita One",sans-serif;color:#ffe066;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '#bq .haut .sous{font:400 24px "Lilita One",sans-serif;padding:3px 12px;border-radius:12px;background:#2a2060;border:2px solid #ffd34d;white-space:nowrap}' +
    '#bq .haut .x{width:44px;height:44px;border-radius:12px;border:0;background:#ff4d5e;color:#fff;font:400 24px "Lilita One",sans-serif;cursor:pointer}' +
    '#bq .dit{margin:0 0 8px;font-weight:800;font-size:15px;color:#cfc8ff;min-height:20px}' +
    '#bq .onglets{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap}' +
    '#bq .onglets button{flex:1;padding:8px 4px;border-radius:12px;border:3px solid transparent;background:#2a2060;color:#fff;font:400 17px "Lilita One",sans-serif;cursor:pointer;white-space:nowrap}' +
    '#bq .onglets button.on{border-color:#ffd34d;background:#4a3f8a}' +
    '#bq .liste{flex:1;overflow-y:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:8px;align-content:start;grid-auto-rows:max-content;padding-right:4px;-webkit-overflow-scrolling:touch}' +
    '#bq .liste h3{grid-column:1/-1;margin:4px 0 0;font:400 18px "Lilita One",sans-serif;color:#7fe6ff}' +
    '#bq .carte{position:relative;display:flex;flex-direction:column;align-items:center;gap:2px;padding:8px 6px;border-radius:14px;border:3px solid #3a3070;background:#2a2060;color:#fff;font:800 14px/1.2 Nunito,sans-serif;text-align:center;cursor:pointer;min-height:96px}' +
    '#bq .carte i{font-style:normal;font-size:32px;line-height:1.1}' +
    '#bq .carte canvas{width:96px;height:96px;margin:-2px 0 0;pointer-events:none}#bq .gauche canvas{cursor:grab;touch-action:none}' +
    '#bq .carte .rond{width:34px;height:34px;border-radius:50%;border:3px solid #fff;margin:3px 0}' +
    '#bq .carte em{font-style:normal;font:400 16px "Lilita One",sans-serif;color:#ffe066}' +
    '#bq .carte.a em{color:#8df58d}#bq .carte.sel{border-color:#ffd34d;background:#4a3f8a}#bq .carte.mis::after{content:"✓";position:absolute;right:6px;top:3px;color:#8df58d;font:400 20px "Lilita One",sans-serif}' +
    '#bq .carte.or{grid-column:1/-1;flex-direction:row;gap:12px;text-align:left;align-items:flex-start;border-color:#ffd34d;background:linear-gradient(135deg,#5a4300,#2a2060 70%);cursor:default}' +
    '#bq .carte.or i{font-size:44px}#bq .carte.or b{display:block;font:400 20px "Lilita One",sans-serif;color:#ffe066}#bq .carte.or ul{margin:4px 0 0;padding:0;list-style:none;font-size:14px;line-height:1.45}' +
    '@media(max-height:520px){#bq .boite{padding:8px;gap:8px;height:calc(100vh - 8px);border-radius:14px}#bq .gauche{flex-basis:170px}#bq .fiche{font-size:12px;min-height:74px;padding:5px}#bq .fiche b{font-size:16px}#bq .fiche button{font-size:16px;padding:7px 12px}' +
      '#bq .haut{margin-bottom:4px}#bq .haut h2{font-size:19px}#bq .haut .sous{font-size:18px}#bq .haut .x{width:38px;height:38px}#bq .dit{display:none}#bq .onglets{margin-bottom:5px}#bq .onglets button{font-size:14px;padding:6px 2px}' +
      '#bq .liste{grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px}#bq .carte{min-height:78px;font-size:12px;padding:5px 4px}#bq .carte i{font-size:25px}#bq .carte canvas{width:70px;height:70px}#bq .carte em{font-size:14px}}' +
    '@media(max-width:760px){#bq .onglets{gap:4px;flex-wrap:nowrap}#bq .onglets button{font-size:13px;flex:1 1 auto}#bq .onglets button span{display:none}}' +
    '@media(max-width:560px){#bq .gauche{flex-basis:130px}}';

  function table(liste) { var t = Object.create(null); liste.forEach(function (l) { t[l[0]] = l; }); return t; }
  var T_TEINTE = table(TEINTES), T_COIF = table(COIFFURES), T_CHAP = table(CHAPEAUX), T_TENUE = table(TENUES), T_ARMURE = table(ARMURES), T_LUN = table(LUNETTES), T_DOS = table(DOS), T_PIED = table(PIEDS), T_VOITURE = table(VOITURES);
  function nombre(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  /* ==================== MODÈLES ==================== */
  function fabrique(K) {
    var Z = K.Z, cache = {}, PLAQUE = Z(1, 1, 0.012, K.ut(0)).geometry;
    function mat(c, lum, force) {
      var k = c + '/' + (lum || 0) + '/' + (force || 0);
      return cache[k] || (cache[k] = K.ut(c, lum || 0, force == null ? 1 : force));
    }
    function tourne(m, x, y, z) { m.rotation.set(x || 0, y || 0, z || 0); return m; }

    function cheveux(g, style, c) {
      var m = mat(c);
      if (style === 'chauve') return;
      if (style === 'crete') {
        for (var i = 0; i < 6; i++) Z(0.1, 0.2 + Math.sin(i / 5 * Math.PI) * 0.16, 0.1, m, 0, 0.58 + Math.sin(i / 5 * Math.PI) * 0.06, -0.22 + i * 0.09, g);
        Z(0.52, 0.05, 0.5, m, 0, 0.505, 0.01, g); Z(0.52, 0.2, 0.05, m, 0, 0.4, 0.245, g);
        return;
      }
      if (style === 'boule') {
        Z(0.72, 0.4, 0.7, m, 0, 0.6, 0.03, g); Z(0.56, 0.16, 0.54, m, 0, 0.86, 0.03, g); Z(0.6, 0.3, 0.1, m, 0, 0.32, 0.27, g);
        for (var s = -1; s <= 1; s += 2) Z(0.1, 0.26, 0.44, m, s * 0.3, 0.36, 0.06, g);
        return;
      }
      Z(0.52, 0.14, 0.5, m, 0, 0.5, 0.01, g); Z(0.52, 0.32, 0.08, m, 0, 0.33, 0.23, g); Z(0.5, 0.07, 0.05, m, 0, 0.47, -0.245, g);
      for (var c2 = -1; c2 <= 1; c2 += 2) Z(0.05, 0.22, 0.42, m, c2 * 0.255, 0.36, 0.02, g);
      if (style === 'pics') {
        [[-0.17, -0.12, 0.3], [0.17, -0.1, -0.3], [0, 0.02, 0], [-0.14, 0.16, 0.25], [0.15, 0.17, -0.25], [0, -0.2, 0]].forEach(function (p) {
          tourne(Z(0.11, 0.24, 0.11, m, p[0], 0.66, p[1], g), -0.25, 0, p[2]);
        });
      } else if (style === 'long') {
        Z(0.54, 0.62, 0.09, m, 0, 0.1, 0.25, g);
        for (var l = -1; l <= 1; l += 2) Z(0.07, 0.5, 0.26, m, l * 0.265, 0.18, 0.1, g);
      } else if (style === 'couettes') {
        for (var q = -1; q <= 1; q += 2) { Z(0.16, 0.16, 0.16, m, q * 0.34, 0.4, 0.06, g); tourne(Z(0.13, 0.34, 0.13, m, q * 0.4, 0.2, 0.06, g), 0, 0, q * 0.25); Z(0.08, 0.06, 0.18, mat(0xff5fa8), q * 0.3, 0.42, 0.06, g); }
      } else if (style === 'queue') {
        Z(0.16, 0.16, 0.14, m, 0, 0.44, 0.31, g); tourne(Z(0.13, 0.42, 0.12, m, 0, 0.22, 0.39, g), 0.3); Z(0.18, 0.06, 0.16, mat(0xff5fa8), 0, 0.46, 0.3, g);
      }
    }

    function chapeau(g, id) {
      var i, s;
      if (id === 'audio') { tete({ tete: g }, 'casqueAudio'); return; }
      if (id === 'cornes') { tete({ tete: g }, 'cornes'); return; }
      if (id === 'envers') { var bn = mat(0x1f4fd0); Z(0.56, 0.17, 0.54, bn, 0, 0.6, 0, g); Z(0.44, 0.04, 0.24, mat(0xffd23a), 0, 0.54, 0.37, g); Z(0.1, 0.05, 0.1, mat(0xffd23a), 0, 0.7, 0, g); Z(0.24, 0.05, 0.02, mat(0xffd23a), 0, 0.54, -0.276, g); plaque(g, 'eclair', 0.15, 0, 0.63, 0.275); return; }
      if (id === 'casquette') {
        var r = mat(0xd41e2a); Z(0.56, 0.17, 0.54, r, 0, 0.62, 0, g); Z(0.44, 0.04, 0.26, mat(0xf2efe6), 0, 0.56, -0.38, g); Z(0.1, 0.05, 0.1, mat(0xf2efe6), 0, 0.72, 0, g); Z(0.16, 0.1, 0.02, mat(0xffd23a), 0, 0.63, -0.275, g);
      } else if (id === 'noel') {
        var w = mat(0xffffff), n = mat(0xd41e2a);
        Z(0.6, 0.11, 0.58, w, 0, 0.58, 0, g); Z(0.5, 0.16, 0.48, n, 0, 0.7, 0, g); Z(0.36, 0.14, 0.34, n, 0.04, 0.84, 0.02, g); tourne(Z(0.22, 0.2, 0.22, n, 0.16, 0.95, 0.04, g), 0, 0, -0.5); Z(0.14, 0.14, 0.14, w, 0.3, 0.98, 0.04, g);
      } else if (id === 'cowboy') {
        var b = mat(0x8a5a2c); Z(0.92, 0.04, 0.68, b, 0, 0.57, 0, g); Z(0.48, 0.22, 0.42, b, 0, 0.69, 0, g); Z(0.5, 0.06, 0.44, mat(0x3a2414), 0, 0.62, 0, g);
        for (s = -1; s <= 1; s += 2) tourne(Z(0.14, 0.04, 0.66, b, s * 0.44, 0.61, 0, g), 0, 0, s * 0.6);
      } else if (id === 'chat') {
        Z(0.54, 0.05, 0.1, mat(0x24242e), 0, 0.57, 0, g);
        for (s = -1; s <= 1; s += 2) { tourne(Z(0.17, 0.2, 0.07, mat(0x24242e), s * 0.17, 0.68, 0, g), 0, 0, s * -0.25); tourne(Z(0.09, 0.11, 0.08, mat(0xff8fc0), s * 0.17, 0.67, -0.005, g), 0, 0, s * -0.25); }
      } else if (id === 'chef') {
        var bl = mat(0xffffff); Z(0.5, 0.16, 0.48, bl, 0, 0.62, 0, g); Z(0.64, 0.22, 0.62, bl, 0, 0.8, 0, g); Z(0.5, 0.08, 0.48, bl, 0, 0.94, 0, g);
      } else if (id === 'pirate') {
        var no = mat(0x1a1a22); Z(0.86, 0.05, 0.44, no, 0, 0.57, 0, g); Z(0.56, 0.24, 0.34, no, 0, 0.7, 0, g); Z(0.86, 0.14, 0.05, no, 0, 0.66, -0.2, g);
        Z(0.14, 0.12, 0.02, mat(0xffffff), 0, 0.68, -0.23, g); Z(0.2, 0.03, 0.02, mat(0xffffff), 0, 0.6, -0.23, g); Z(0.88, 0.03, 0.06, mat(0xffd23a), 0, 0.735, -0.2, g);
      } else if (id === 'viking') {
        var me = mat(0xaab2be); Z(0.56, 0.2, 0.54, me, 0, 0.62, 0, g); Z(0.58, 0.05, 0.56, mat(0xffc93a), 0, 0.54, 0, g); Z(0.08, 0.2, 0.04, me, 0, 0.42, -0.27, g);
        for (s = -1; s <= 1; s += 2) { tourne(Z(0.2, 0.1, 0.1, mat(0xf2efe6), s * 0.37, 0.66, 0, g), 0, 0, s * 0.5); tourne(Z(0.09, 0.22, 0.09, mat(0xf2efe6), s * 0.48, 0.82, 0, g), 0, 0, s * -0.15); }
      } else if (id === 'hautdeforme') {
        var hn = mat(0x17171f); Z(0.74, 0.04, 0.72, hn, 0, 0.57, 0, g); Z(0.44, 0.46, 0.42, hn, 0, 0.82, 0, g); Z(0.46, 0.08, 0.44, mat(0xd41e2a), 0, 0.64, 0, g);
      } else if (id === 'sorcier') {
        var vi = mat(0x5a2fb0); Z(0.86, 0.04, 0.84, vi, 0, 0.57, 0, g); Z(0.46, 0.2, 0.44, vi, 0, 0.69, 0, g); Z(0.32, 0.2, 0.3, vi, 0.02, 0.88, 0.02, g); tourne(Z(0.18, 0.22, 0.18, vi, 0.08, 1.05, 0.05, g), 0, 0, -0.35);
        Z(0.48, 0.06, 0.46, mat(0xffd23a), 0, 0.62, 0, g); Z(0.1, 0.1, 0.02, mat(0xffe066, 0xffd23a, 1.2), 0, 0.76, -0.23, g);
      } else if (id === 'licorne') {
        Z(0.54, 0.05, 0.1, mat(0xff8fc0), 0, 0.57, -0.1, g);
        for (i = 0; i < 4; i++) tourne(Z(0.12 - i * 0.022, 0.11, 0.12 - i * 0.022, mat(i % 2 ? 0xff8fc0 : 0xffe9a0, 0xffd23a, 0.5), 0, 0.62 + i * 0.1, -0.2 - i * 0.02, g), -0.2);
        for (s = -1; s <= 1; s += 2) tourne(Z(0.1, 0.14, 0.06, mat(0xffffff), s * 0.19, 0.64, -0.02, g), 0, 0, s * -0.3);
      } else if (id === 'espace') {
        var be = mat(0xf4f6fa); Z(0.66, 0.24, 0.64, be, 0, 0.6, 0.02, g); Z(0.66, 0.56, 0.12, be, 0, 0.24, 0.3, g);
        for (s = -1; s <= 1; s += 2) { Z(0.1, 0.5, 0.5, be, s * 0.3, 0.26, 0.06, g); Z(0.05, 0.18, 0.18, mat(0xff7a1a), s * 0.37, 0.28, 0.02, g); }
        Z(0.03, 0.24, 0.03, mat(0x8d98a8), 0.22, 0.84, 0.1, g); Z(0.08, 0.08, 0.08, mat(0xff3b1f, 0xff3b1f, 1.6), 0.22, 0.98, 0.1, g);
      } else if (id === 'couronne') {
        var o = mat(0xffc93a, 0xff9a00, 0.45), gemmes = [0xff3b5e, 0x3ff0ff, 0x58d832, 0x9b4dff, 0xff3b5e];
        Z(0.56, 0.12, 0.54, o, 0, 0.6, 0, g);
        for (i = 0; i < 5; i++) { Z(0.08, 0.16 - Math.abs(i - 2) * 0.03, 0.08, o, (i - 2) * 0.12, 0.73, -0.23, g); Z(0.06, 0.06, 0.03, mat(gemmes[i], gemmes[i], 1.2), (i - 2) * 0.12, 0.6, -0.28, g); Z(0.08, 0.13, 0.08, o, (i - 2) * 0.12, 0.72, 0.23, g); }
        for (s = -1; s <= 1; s += 2) for (i = -1; i <= 1; i++) Z(0.08, 0.13, 0.08, o, s * 0.24, 0.72, i * 0.15, g);
      }
    }

    // ce qui rend chaque armure différente : corps (sur le modèle) et casque (sur la tête)
    function decor(id, corps, tete) {
      var s, i;
      if (id === 'bois') {
        for (s = -1; s <= 1; s += 2) Z(0.2, 0.05, 0.3, mat(0x58a83a), s * 0.42, 1.6, 0, corps);
        Z(0.3, 0.06, 0.02, mat(0x6b4522), 0, 1.0, -0.185, corps); tourne(Z(0.16, 0.05, 0.1, mat(0x58a83a), 0.12, 0.6, 0, tete), 0, 0, 0.5);
      } else if (id === 'fer') {
        for (i = 0; i < 5; i++) Z(0.08, 0.16 + Math.sin(i / 4 * Math.PI) * 0.12, 0.1, mat(0xd41e2a), 0, 0.64 + Math.sin(i / 4 * Math.PI) * 0.05, -0.2 + i * 0.1, tete);
        for (s = -1; s <= 1; s += 2) Z(0.06, 0.06, 0.03, mat(0xffd23a), s * 0.18, 1.34, -0.185, corps);
      } else if (id === 'glace') {
        var gl = mat(0xdff6ff, 0x6fc8ff, 0.9);
        for (s = -1; s <= 1; s += 2) { tourne(Z(0.1, 0.34, 0.1, gl, s * 0.46, 1.72, 0, corps), 0, 0, s * -0.35); tourne(Z(0.08, 0.22, 0.08, gl, s * 0.34, 1.66, 0.08, corps), 0.2, 0, s * -0.15); tourne(Z(0.08, 0.26, 0.08, gl, s * 0.2, 0.66, 0, tete), 0, 0, s * -0.3); }
        Z(0.09, 0.3, 0.09, gl, 0, 0.7, 0, tete);
      } else if (id === 'lave') {
        var la = mat(0xff8a1a, 0xff5a00, 2.2);
        tourne(Z(0.04, 0.3, 0.02, la, -0.14, 1.12, -0.185, corps), 0, 0, 0.5); tourne(Z(0.04, 0.24, 0.02, la, 0.16, 1.0, -0.185, corps), 0, 0, -0.6); tourne(Z(0.04, 0.2, 0.02, la, 0.02, 1.36, -0.185, corps), 0, 0, 0.9);
        for (s = -1; s <= 1; s += 2) { Z(0.12, 0.14, 0.12, la, s * 0.42, 1.64, 0, corps); tourne(Z(0.1, 0.22, 0.1, mat(0x3a2420), s * 0.24, 0.66, 0, tete), 0, 0, s * -0.5); }
      } else if (id === 'emeraude') {
        var em = mat(0x7dffb0, 0x1fff7a, 1.6), orr = mat(0xffc93a, 0xff9a00, 0.4);
        tourne(Z(0.16, 0.16, 0.04, em, 0, 1.34, -0.19, corps), 0, 0, Math.PI / 4); Z(0.6, 0.05, 0.36, orr, 0, 0.92, 0, corps);
        for (s = -1; s <= 1; s += 2) Z(0.38, 0.05, 0.4, orr, s * 0.42, 1.6, 0, corps);
        tourne(Z(0.12, 0.12, 0.04, em, 0, 0.46, -0.3, tete), 0, 0, Math.PI / 4); Z(0.1, 0.2, 0.3, orr, 0, 0.64, 0.02, tete);
      } else if (id === 'ombre') {
        var om = mat(0x1a1228), vi = mat(0xb06bff, 0x8a2fff, 2);
        for (s = -1; s <= 1; s += 2) { tourne(Z(0.1, 0.3, 0.1, om, s * 0.5, 1.7, 0, corps), 0, 0, s * -0.6); tourne(Z(0.09, 0.3, 0.09, om, s * 0.22, 0.68, 0.02, tete), -0.2, 0, s * -0.45); Z(0.05, 0.05, 0.05, vi, s * 0.3, 0.84, 0.0, tete); }
        tourne(Z(0.56, 0.95, 0.04, mat(0x3a1f6a), 0, 1.0, 0.41, corps), 0.14); Z(0.2, 0.04, 0.02, vi, 0, 1.0, -0.185, corps);
      }
    }

    function piece() {
      var g = new K.Group(), t = new K.Group(); g.add(t);
      K.vn(function () {
        var d = new K.Mesh(K.Geo('bq-piece', function () { return new K.Cyl(0.3, 0.3, 0.07, 14); }), mat(0xffc93a, 0xff9a00, 0.7));
        d.rotation.x = Math.PI / 2; t.add(d); Z(0.2, 0.2, 0.09, mat(0xfff2b0, 0xffd23a, 0.9), 0, 0, 0, t);
      });
      g.userData.tourne = t; return g;
    }

    function etal(couleur, couleur2) {
      var g = new K.Group();
      K.vn(function () {
        var bois = mat(0x9a6a3a), fonce = mat(0x6b4522);
        Z(2.8, 1, 0.9, bois, 0, 0.5, 0, g); Z(3, 0.1, 1.1, fonce, 0, 1.05, 0, g);
        for (var s = -1; s <= 1; s += 2) { Z(0.14, 2.9, 0.14, fonce, s * 1.4, 1.45, 0.55, g); Z(0.14, 2.5, 0.14, fonce, s * 1.4, 1.25, -0.5, g); }
        for (var i = 0; i < 7; i++) tourne(Z(0.44, 0.07, 1.7, mat(i % 2 ? couleur2 : couleur), -1.32 + i * 0.44, 2.72, 0, g), 0.3);
        Z(3.1, 0.3, 0.06, mat(couleur), 0, 2.36, -0.86, g);
        Z(0.3, 0.26, 0.3, mat(0xffc93a, 0xff9a00, 0.5), -0.9, 1.24, 0, g); Z(0.34, 0.2, 0.3, mat(0xd41e2a), 0.1, 1.2, 0.05, g); Z(0.26, 0.34, 0.26, mat(0x2f8dff), 0.95, 1.27, 0, g);
      });
      return g;
    }

    function podium() {
      var g = new K.Group();
      K.vn(function () {
        Z(3.4, 0.24, 5, mat(0x3a3f4c), 0, 0.12, 0, g); Z(3.6, 0.08, 5.2, mat(0xffd23a), 0, 0.04, 0, g);
        for (var s = -1; s <= 1; s += 2) for (var z = -1; z <= 1; z += 2) { Z(0.12, 1.2, 0.12, mat(0xd41e2a), s * 1.8, 0.6, z * 2.6, g); Z(0.2, 0.2, 0.2, mat(0xffe066, 0xffd23a, 1.4), s * 1.8, 1.3, z * 2.6, g); }
      });
      return g;
    }

    // une voiture de sport décapotable : le pilote est assis au même endroit que dans le buggy
    function bolide(v) {
      var g = new K.Group(), c = v[6], c2 = v[7], aileron = v[8], neon = v[9], roues = [];
      K.vn(function () {
        var carro = mat(c), fonce = mat(new K.Couleur(c).multiplyScalar(0.7).getHex()), trait = mat(c2), noir = mat(0x16161c), gris = mat(0x8d98a8), siege = mat(0x2a2a34),
          vitre = mat(0xbfe9ff, 0x4fa0d0, 0.35), phare = mat(0xfff6c0, 0xfff0a0, 2.4), feu = mat(0xff2a2a, 0xff0000, 1.6), s, i;
        Z(1.7, 0.16, 4.1, noir, 0, 0.36, 0, g);
        Z(1.9, 0.3, 4.3, carro, 0, 0.58, 0, g);
        Z(1.84, 0.2, 1.5, carro, 0, 0.8, 1.38, g);                       // arrière
        tourne(Z(1.76, 0.14, 1.55, carro, 0, 0.76, -1.42, g), 0.11);       // capot qui plonge
        Z(1.9, 0.1, 0.3, fonce, 0, 0.5, -2.18, g);                        // lame avant
        Z(0.9, 0.08, 0.06, noir, 0, 0.6, -2.16, g);
        Z(0.34, 0.02, 4.32, trait, 0, 0.735, 0, g);                       // bande de course
        tourne(Z(0.34, 0.02, 1.56, trait, 0, 0.835, -1.42, g), 0.11);
        Z(0.34, 0.02, 1.5, trait, 0, 0.905, 1.38, g);
        for (s = -1; s <= 1; s += 2) {
          Z(0.1, 0.16, 2.3, fonce, s * 0.98, 0.42, 0, g);                 // bas de caisse
          Z(0.16, 0.34, 1.9, carro, s * 0.88, 0.86, 0.1, g);              // portière
          Z(0.42, 0.1, 0.06, phare, s * 0.62, 0.66, -2.14, g);
          Z(0.5, 0.1, 0.05, feu, s * 0.58, 0.72, 2.15, g);
          Z(0.18, 0.1, 0.16, fonce, s * 1.0, 1.02, -0.5, g);              // rétroviseur
          Z(0.46, 0.14, 0.5, siege, s * 0.38, 0.92, 0.2, g); Z(0.46, 0.5, 0.12, siege, s * 0.38, 1.12, 0.47, g);
          Z(0.4, 0.16, 0.3, fonce, s * 0.38, 1.0, 0.66, g);               // bosse derrière le siège
          var e = new K.Mesh(K.Geo('bq-pot', function () { return new K.Cyl(0.08, 0.08, 0.3, 8); }), gris);
          e.rotation.x = Math.PI / 2; e.position.set(s * 0.4, 0.4, 2.18); g.add(e);
        }
        Z(1.5, 0.3, 0.3, noir, 0, 0.84, 0.05, g);                         // plancher du poste de pilotage
        tourne(Z(1.5, 0.4, 0.05, vitre, 0, 1.16, -0.52, g), -0.5);        // pare-brise
        Z(1.56, 0.06, 0.08, fonce, 0, 1.0, -0.62, g);
        var vol = new K.Mesh(K.Geo('steer', function () { return new K.Tore(0.15, 0.03, 6, 14); }), noir);
        vol.position.set(-0.38, 1.16, -0.3); vol.rotation.x = 1; g.add(vol);
        if (aileron) {
          var h = aileron > 1 ? 1.42 : 1.16;
          for (s = -1; s <= 1; s += 2) { Z(0.08, h - 0.9, 0.2, noir, s * 0.6, 0.9 + (h - 0.9) / 2, 1.9, g); if (aileron > 1) Z(0.06, 0.26, 0.5, trait, s * 0.94, h, 1.9, g); }
          tourne(Z(1.9, 0.06, 0.46, aileron > 1 ? trait : carro, 0, h, 1.9, g), -0.12);
        }
        if (neon) { var ne = mat(neon, neon, 2.6); Z(1.6, 0.04, 3.4, ne, 0, 0.26, 0, g); for (s = -1; s <= 1; s += 2) Z(0.04, 0.04, 2.3, ne, s * 0.99, 0.34, 0, g); }
        var pneu = K.Geo('bq-pneu', function () { return new K.Cyl(0.42, 0.42, 0.4, 18); }), jante = K.Geo('bq-jante', function () { return new K.Cyl(0.27, 0.27, 0.42, 10); });
        [[-0.96, -1.32], [0.96, -1.32], [-0.96, 1.36], [0.96, 1.36]].forEach(function (p) {
          var r = new K.Group(); r.rotation.order = 'YXZ'; r.position.set(p[0], 0.42, p[1]);
          var a = new K.Mesh(pneu, noir); a.rotation.z = Math.PI / 2; r.add(a);
          var b = new K.Mesh(jante, mat(c2 === 0x17171f ? 0xc8ced8 : c2)); b.rotation.z = Math.PI / 2; r.add(b);
          for (i = 0; i < 3; i++) tourne(Z(0.44, 0.06, 0.4, gris, 0, 0, 0, r), i / 3 * Math.PI);
          g.add(r); roues.push(r);
          Z(0.36, 0.08, 1.0, carro, p[0] * 0.98, 0.9, p[1], g);            // aile au-dessus de la roue
        });
      });
      g.userData = { wheels: roues };
      return g;
    }

    /* ---------- LES HABITS ----------
       Chaque tenue a ses couleurs (COUPES) et ses vraies pièces cousues dessus (COUTURE) : col, poches, plaques, motifs...
       Les pièces des bras et des jambes sont accrochées aux bras et aux jambes : elles bougent avec eux. */
    // motifs dessinés en petits pixels (dans le style du jeu)
    var motifs = {};
    function hasard(n) { var x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); }
    function hexa(c) { return '#' + ('00000' + c.toString(16)).slice(-6); }
    var DESSINS = {
      galaxie: function (x) { x.fillStyle = '#1a0f45'; x.fillRect(0, 0, 32, 32); var i, c = ['#3b1c8c', '#6a24b8', '#1c4fb0', '#b0349a']; for (i = 0; i < 46; i++) { x.fillStyle = c[i % 4]; x.fillRect(hasard(i) * 32 | 0, (hasard(i) * 20 + hasard(i + 90) * 14) | 0, 4, 2); } for (i = 0; i < 26; i++) { x.fillStyle = i % 3 ? '#ffffff' : '#9fe8ff'; x.fillRect(hasard(i + 40) * 32 | 0, hasard(i + 70) * 32 | 0, 1, 1); } },
      flammes: function (x) { x.fillStyle = '#1c1216'; x.fillRect(0, 0, 32, 32); [['#a81408', 0], ['#ff4a10', 6], ['#ffa51a', 12], ['#ffe45a', 18]].forEach(function (f, k) { x.fillStyle = f[0]; for (var i = 0; i < 16; i++) { var h = 27 - f[1] - (i % 4 === 1 ? 0 : i % 4 === 2 ? 5 : i % 4 === 3 ? 10 : 7) - (hasard(i + k * 9) * 3 | 0); if (h > 0) x.fillRect(i * 2, 32 - h, 2, h); } }); },
      neige: function (x) { x.fillStyle = '#eef4fa'; x.fillRect(0, 0, 32, 32); for (var i = 0; i < 40; i++) { x.fillStyle = ['#9fb8cc', '#c9d9e6', '#6f8ca6'][i % 3]; x.fillRect((hasard(i) * 8 | 0) * 4, (hasard(i + 50) * 16 | 0) * 2, 4 + (i % 2) * 4, 2); } },
      jungle: function (x) { x.fillStyle = '#5c7a34'; x.fillRect(0, 0, 32, 32); for (var i = 0; i < 40; i++) { x.fillStyle = ['#3d5522', '#86984a', '#5a4a2a'][i % 3]; x.fillRect((hasard(i) * 8 | 0) * 4, (hasard(i + 50) * 16 | 0) * 2, 4 + (i % 2) * 4, 2); } },
      carreaux: function (x) { x.fillStyle = '#c8202c'; x.fillRect(0, 0, 32, 32); x.fillStyle = 'rgba(20,14,24,.72)'; for (var i = 0; i < 4; i++) { x.fillRect(i * 8, 0, 4, 32); x.fillRect(0, i * 8, 32, 4); } x.fillStyle = 'rgba(255,255,255,.35)'; for (i = 0; i < 4; i++) { x.fillRect(i * 8 + 6, 0, 1, 32); x.fillRect(0, i * 8 + 6, 32, 1); } },
      damier: function (x) { for (var i = 0; i < 64; i++) { x.fillStyle = ((i % 8) + (i / 8 | 0)) % 2 ? '#f6f6f6' : '#17171f'; x.fillRect(i % 8 * 4, (i / 8 | 0) * 4, 4, 4); } },
      ecailles: function (x) { x.fillStyle = '#0e5f45'; x.fillRect(0, 0, 32, 32); for (var l = 0; l < 8; l++) for (var i = -1; i < 5; i++) { var a = i * 8 + (l % 2) * 4, y = l * 4; x.fillStyle = l % 3 ? '#1fa874' : '#27c488'; x.fillRect(a + 1, y, 6, 3); x.fillStyle = '#7ff0be'; x.fillRect(a + 2, y, 3, 1); } },
      jean: function (x) { x.fillStyle = '#34588f'; x.fillRect(0, 0, 32, 32); for (var i = 0; i < 120; i++) { x.fillStyle = i % 2 ? '#40689f' : '#2b4a7c'; x.fillRect(hasard(i) * 32 | 0, hasard(i + 60) * 32 | 0, 1, 2); } },
      cuir: function (x) { x.fillStyle = '#1b1b22'; x.fillRect(0, 0, 32, 32); for (var i = 0; i < 60; i++) { x.fillStyle = i % 2 ? '#26262f' : '#131319'; x.fillRect(hasard(i) * 32 | 0, hasard(i + 60) * 32 | 0, 3, 1); } },
      paillettes: function (x) { x.fillStyle = '#7a1fc0'; x.fillRect(0, 0, 32, 32); for (var i = 0; i < 150; i++) { x.fillStyle = ['#a94bff', '#5a1292', '#ff8af0', '#ffffff'][i % 9 === 0 ? 3 : i % 3]; x.fillRect(hasard(i) * 32 | 0, hasard(i + 60) * 32 | 0, 1, 1); } },
      bandes: function (x) { ['#ff3b3b', '#ff9a1a', '#ffe03a', '#3fd05a', '#2f8dff', '#9b4dff'].forEach(function (c, i) { x.fillStyle = c; x.fillRect(0, i * 5.34 | 0, 32, 6); }); },
      plumes: function (x) { x.fillStyle = '#d8480c'; x.fillRect(0, 0, 32, 32); for (var l = 0; l < 5; l++) for (var i = -1; i < 5; i++) { var a = i * 8 + (l % 2) * 4, y = l * 7 - 2; x.fillStyle = ['#ff7a14', '#ffa21f', '#ffc53a', '#ffdf6a', '#fff0a0'][l]; x.fillRect(a + 1, y, 6, 6); x.fillRect(a + 2, y + 6, 4, 1); x.fillStyle = 'rgba(160,40,0,.45)'; x.fillRect(a + 4, y, 1, 7); } },
      or: function (x) { x.fillStyle = '#d8980f'; x.fillRect(0, 0, 32, 32); for (var i = 0; i < 32; i++) { x.fillStyle = (i % 8) < 3 ? '#ffd75a' : '#e8ae22'; x.fillRect(0, i, 32, 1); } }
    };
    // dessins posés sur une plaque transparente (devant ou dans le dos)
    function poly(x, c, p) { x.fillStyle = c; x.beginPath(); for (var i = 0; i < p.length; i += 2) x[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); x.closePath(); x.fill(); }
    function etoile(x, c, cx, cy, r) { var p = []; for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; p.push(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } poly(x, c, p); }
    function lettre(t, c, bord) { return function (x) { x.font = '900 50px Nunito, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.lineJoin = 'round'; x.strokeStyle = bord; x.strokeText(t, 32, 35); x.fillStyle = c; x.fillText(t, 32, 35); }; }
    var LOGOS = {
      vent: function (x) { x.lineCap = 'round'; [['#5a2f14', 12], ['#ffb02e', 7]].forEach(function (q) { x.strokeStyle = q[0]; x.lineWidth = q[1]; x.beginPath(); x.moveTo(6, 27); x.lineTo(40, 27); x.arc(40, 17, 10, Math.PI / 2, -Math.PI, true); x.stroke(); x.beginPath(); x.moveTo(12, 41); x.lineTo(50, 41); x.arc(50, 50, 9, -Math.PI / 2, Math.PI * .8); x.stroke(); }); },
      eclair: function (x) { poly(x, '#7a4b00', [38, 2, 10, 36, 28, 36, 22, 64, 54, 26, 36, 26, 46, 2]); poly(x, '#ffd21f', [37, 5, 14, 34, 32, 34, 26, 57, 50, 28, 32, 28, 42, 5]); },
      m: lettre('M', '#ffffff', '#101a3a'), dix: lettre('10', '#ffffff', '#0c2a6a'), sept: lettre('7', '#ffd23a', '#0c2a6a'),
      etoile: function (x) { etoile(x, '#8a5200', 32, 34, 31); etoile(x, '#ffd23a', 32, 34, 25); },
      super: function (x) { poly(x, '#8a5200', [4, 12, 14, 2, 50, 2, 60, 12, 60, 28, 32, 63, 4, 28]); poly(x, '#ffd23a', [9, 14, 16, 7, 48, 7, 55, 14, 55, 27, 32, 56, 9, 27]); poly(x, '#d41e2a', [36, 11, 20, 32, 31, 32, 26, 48, 45, 26, 34, 26, 41, 11]); },
      flamme: function (x) { poly(x, '#d41e10', [32, 1, 46, 20, 50, 14, 58, 38, 48, 58, 32, 63, 16, 58, 6, 38, 16, 22, 22, 30]); poly(x, '#ff8a1a', [33, 18, 44, 34, 46, 48, 32, 60, 18, 48, 20, 36, 27, 42]); poly(x, '#ffe45a', [32, 36, 39, 48, 32, 58, 25, 48]); },
      dragon: function (x) { var c = '#ffd23a'; poly(x, c, [6, 14, 24, 10, 40, 2, 38, 12, 56, 20, 62, 34, 50, 36, 58, 44, 40, 42, 34, 50, 40, 62, 24, 56, 14, 40, 20, 28]); poly(x, '#a81408', [36, 20, 46, 23, 38, 28]); poly(x, '#a81408', [24, 34, 32, 30, 30, 46, 24, 42]); },
      crane: function (x) { x.fillStyle = '#f2f4f6'; x.fillRect(12, 6, 40, 34); x.fillRect(8, 12, 48, 22); x.fillRect(20, 40, 24, 14); x.fillStyle = '#17171f'; x.fillRect(16, 18, 12, 13); x.fillRect(36, 18, 12, 13); x.fillRect(30, 33, 4, 5); x.fillRect(26, 45, 3, 9); x.fillRect(35, 45, 3, 9); },
      cotes: function (x) { x.fillStyle = '#eafff2'; x.fillRect(29, 2, 6, 60); for (var i = 0; i < 4; i++) { x.fillRect(8 + i * 2, 6 + i * 12, 48 - i * 4, 6); x.fillRect(8 + i * 2, 6 + i * 12, 5, 9); x.fillRect(51 - i * 2, 6 + i * 12, 5, 9); } },
      lune: function (x) { x.fillStyle = '#ffe9a0'; x.beginPath(); x.arc(30, 32, 25, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(42, 26, 21, 0, 7); x.fill(); x.globalCompositeOperation = 'source-over'; etoile(x, '#ffffff', 48, 24, 10); }
    };
    function image(nom, taille, dessin) {
      var c = document.createElement('canvas'); c.width = c.height = taille; dessin(c.getContext('2d'));
      var modele = K.images.camo, t = new modele.constructor(c);   // même sorte d'image que les textures du jeu
      t.colorSpace = modele.colorSpace; t.magFilter = modele.magFilter; t.wrapS = t.wrapT = 1000; t.needsUpdate = true; return t;
    }
    // motif sur tout un bloc ; force = lumière
    function tissu(nom, force) {
      var k = 't/' + nom + '/' + (force || 0); if (motifs[k]) return motifs[k];
      var m = K.ut(0xffffff, force ? 0xffffff : 0, force || 1); m.map = image(nom, 32, DESSINS[nom]); if (force) m.emissiveMap = m.map; m.userData.tissu = nom; return (motifs[k] = m);
    }
    function logo(nom, force) {
      var k = 'l/' + nom + '/' + (force || 0); if (motifs[k]) return motifs[k];
      var m = K.ut(0xffffff, force ? 0xffffff : 0, force || 1); m.map = image(nom, 64, LOGOS[nom]); if (force) m.emissiveMap = m.map; m.transparent = true; m.alphaTest = 0.4; return (motifs[k] = m);
    }
    // une plaque avec un dessin : devant (face au joueur) ou dans le dos
    function plaque(g, nom, larg, x, y, z, force) {
      var p = new K.Mesh(PLAQUE, logo(nom, force)); p.scale.set(larg, larg, 1); p.position.set(x, y, z); g.add(p); return p;
    }

    // v veste, g gilet (0 = comme la veste), m manches, p pantalon, b chaussures, s semelle, h gants (rien = peau), e écharpe (0 = aucune), sac (0 = aucun)
    // une couleur, ou le nom d'un motif
    var COUPES = {
      courant: { v: 0x1d9c7e, g: 0x23b08e, m: 0x1d9c7e, p: 0x1b4650, b: 0x8a4e2a, s: 0xffe9c0, h: 0x8a4e2a },
      sweat: { v: 0x23232e, m: 0x23232e, p: 0x6d7480, b: 0xf4f4f4, s: 0xffd21f }, skateur: { v: 'carreaux', g: 0xf4f4f4, m: 'carreaux', p: 'jean', b: 0x17171f, s: 0xffffff },
      champion: { v: 0x1c2f7a, m: 0xf4f4f4, p: 0x23232e, b: 0xf4f4f4, s: 0xd41e2a }, motard: { v: 'cuir', m: 'cuir', p: 0x17171f, b: 0x101014, s: 0x3a3a44, h: 0x101014 },
      neiges: { v: 'neige', g: 0x4a6076, m: 'neige', p: 'neige', b: 0x33424f, s: 0x1c262e, h: 0x33424f, sac: 0x4a6076 }, dj: { v: 0x14141c, m: 0x14141c, p: 0x14141c, b: 0x14141c, s: [0xff3bd0, 1.3], h: 0x14141c },
      squelette: { v: 0x101016, m: 0x101016, p: 0x101016, b: 0x101016, s: 0x24242e, h: 0x101016 }, rockstar: { v: 'paillettes', m: 'paillettes', p: 0x17171f, b: 0xf4f4f4, s: 0xff5fd0 },
      dragon: { v: 'ecailles', m: 'ecailles', p: 0x3a2a1c, b: 0x5a3a20, s: 0x2a1c10, h: 0x5a3a20 }, samourai: { v: 0x8c1420, m: 0x23232e, p: 0x23232e, b: 0x17171f, s: 0xd8980f, h: 0x23232e },
      galaxie: { v: ['galaxie', 0.3], m: ['galaxie', 0.3], p: ['galaxie', 0.3], b: 0x1a0f45, s: [0x7fe6ff, 1.3], h: 0x1a0f45 }, cyber: { v: 0x2b303c, g: 0x3a4152, m: 0x1a1d26, p: 0x1a1d26, b: 0x2b303c, s: [0x2ff0ff, 1.4], h: 0x2b303c },
      feu: { v: ['flammes', 0.18], g: 0x1c1216, m: ['flammes', 0.18], p: 0x1c1216, b: 0x1c1216, s: [0xff6a10, 1.0], h: 0x1c1216 }, phenix: { v: 0xfff4dc, g: 'or', m: 0xfff4dc, p: 0xfff4dc, b: 0xe8ae22, s: 0xffffff, h: 0xe8ae22 },
      foot: { v: 0x1f5fd0, m: 0x1f5fd0, p: 0xf4f4f4, b: 0xffd23a, s: 0x17171f }, jungle: { v: 'jungle', g: 0x8a6a3a, m: 'jungle', p: 0x6e5a34, b: 0x4a3320, s: 0x2a1c10, sac: 0x6b4a22 },
      pompier: { v: 0xb81a1a, m: 0xb81a1a, p: 0x2a2a34, b: 0x17171f, s: 0xffd23a, h: 0x2a2a34 }, noel: { v: 0x1f9d3a, m: 0x1f9d3a, p: 0xc81e2a, b: 0x1f6a2a, s: 0x174a1e, h: 0xffffff },
      pirate: { v: 0xf2efe6, g: 0x7a1f1f, m: 0xf2efe6, p: 0x26263a, b: 0x3a2414, s: 0x1f130a }, ninja: { v: 0x17171f, g: 0x2a2a36, m: 0x17171f, p: 0x17171f, b: 0x2a2a36, s: 0x0c0c10, h: 0x2a2a36 },
      espace: { v: 0xf4f6fa, m: 0xf4f6fa, p: 0xf4f6fa, b: 0xd9dee8, s: 0xff7a1a, h: 0xff7a1a }, robot: { v: 0x8d98a8, g: 0x5d6878, m: 0x8d98a8, p: 0x5d6878, b: 0x444c58, s: 0x2c323a, h: 0x444c58 },
      arcenciel: { v: 'bandes', m: 'bandes', p: 0xf4f4f4, b: 0xff5fa8, s: 0xffe03a }, heros: { v: 0x1f4fd0, m: 0x1f4fd0, p: 0x1f4fd0, b: 0xd41e2a, s: 0x8a1018, h: 0xd41e2a },
      royal: { v: 0x5a249c, m: 0x5a249c, p: 0xf2efe6, b: 0x3a1668, s: 0xffc93a, h: 0xffffff }
    };
    function etoffe(c) { return typeof c === 'number' ? mat(c) : typeof c === 'string' ? tissu(c) : typeof c[0] === 'string' ? tissu(c[0], c[1]) : mat(c[0], c[0], c[1]); }

    // une cape accrochée aux épaules : elle flotte quand on court (P.flotter)
    function cape(e, dessus, larg, long, bord, choisie) {
      if (e.sansDos && !choisie) return new K.Group(); var g = new K.Group(); g.position.set(0, 1.46, 0.21); g.userData.flotte = 1; e.corps.add(g);
      Z(larg, long, 0.04, etoffe(dessus), 0, -long / 2, 0.02, g); if (bord != null) { Z(larg + 0.02, 0.06, 0.05, etoffe(bord), 0, -long + 0.03, 0.02, g); for (var s = -1; s <= 1; s += 2) Z(0.05, long, 0.05, etoffe(bord), s * larg / 2, -long / 2, 0.02, g); }
      return g;
    }
    // e : corps, tete, bG, bD, jG, jD (groupes à remplir) ; b(f) et j(f) = pour chaque bras, chaque jambe
    function atelier(e) {
      e.b = function (f) { f(e.bG, -1); f(e.bD, 1); }; e.j = function (f) { f(e.jG, -1); f(e.jD, 1); };
      e.deux = function (f) { f(-1); f(1); };
      e.ceinture = function (c, boucle) { Z(0.59, 0.09, 0.35, etoffe(c), 0, 0.83, 0, e.corps); if (boucle != null) Z(0.13, 0.11, 0.03, etoffe(boucle), 0, 0.83, -0.18, e.corps); };
      e.zip = function (c) { Z(0.03, 0.62, 0.02, mat(c), 0, 1.13, -0.17, e.corps); };
      e.poignets = function (c, y) { e.b(function (g) { Z(0.23, 0.07, 0.25, etoffe(c), 0, y || -0.46, 0, g); }); };
      e.lacets = function (c) { if (!e.pied) e.j(function (g) { for (var i = 0; i < 2; i++) Z(0.16, 0.025, 0.03, mat(c), 0, -0.6 - i * 0.05, -0.2, g); }); };
      e.genoux = function (c, l) { e.j(function (g) { Z(0.21, 0.17, 0.05, etoffe(c), 0, -0.3, -0.14, g); if (l) Z(0.12, 0.05, 0.02, etoffe(l), 0, -0.3, -0.17, g); }); };
      return e;
    }
    var COUTURE = {
      courant: function (e) {   // le gardien du vent : manteau d'émeraude, cuivre, longue écharpe à deux pans, girouette sur le casque
        var c = e.corps, cr = mat(0xfff0d0), cu = mat(0xd07a3a), am = mat(0xffb02e), tu = mat(0x7ff0e0, 0x3fe0d0, 1.1);
        e.deux(function (s) { tourne(Z(0.09, 0.44, 0.03, cr, s * 0.1, 1.25, -0.178, c), 0, 0, s * 0.3); Z(0.2, 0.07, 0.38, cu, s * 0.24, 1.47, 0, c); Z(0.05, 0.05, 0.03, cu, s * 0.13, 0.98, -0.18, c); });
        plaque(c, 'vent', 0.25, 0.14, 1.1, -0.19); e.ceinture(0x8a4e2a, 0xd07a3a);
        Z(0.4, 0.13, 0.4, am, 0, 1.5, 0, c); Z(0.14, 0.12, 0.08, am, -0.12, 1.43, -0.2, c);
        // les pans du manteau et de l'écharpe flottent
        cape(e, 0x1d9c7e, 0.56, 0.66, 0xfff0d0);
        e.deux(function (s) { var g = new K.Group(); g.position.set(s * 0.11, 1.5, 0.24); g.userData.flotte = 1.15 + s * 0.12; c.add(g); Z(0.13, 1.0 + s * 0.12, 0.035, am, 0, -0.5 - s * 0.06, 0.05, g); Z(0.14, 0.1, 0.045, cr, 0, -0.94 - s * 0.12, 0.05, g); Z(0.14, 0.06, 0.045, cu, 0, -0.8 - s * 0.12, 0.05, g); });
        e.b(function (g) { Z(0.24, 0.12, 0.26, cu, 0, -0.38, 0, g); Z(0.25, 0.03, 0.27, cr, 0, -0.3, 0, g); });
        e.j(function (g, s) { if (e.pied) return; Z(0.27, 0.07, 0.29, cr, 0, -0.36, 0, g); Z(0.275, 0.05, 0.295, cu, 0, -0.45, 0, g); for (var i = 0; i < 2; i++) Z(0.02, 0.03, 0.14, tu, s * 0.142, -0.53 - i * 0.06, 0, g); });
        var t = e.tete; if (!t) return; var v = mat(0x1d9c7e);
        Z(0.57, 0.17, 0.55, v, 0, 0.52, 0.01, t); Z(0.57, 0.4, 0.17, v, 0, 0.3, 0.2, t); e.deux(function (s) { Z(0.06, 0.34, 0.24, v, s * 0.28, 0.28, 0.07, t); Z(0.05, 0.13, 0.13, cu, s * 0.31, 0.3, 0.05, t); });
        if (!e.nez) { Z(0.58, 0.05, 0.56, mat(0x6a3a1e), 0, 0.47, 0, t); e.deux(function (s) { Z(0.2, 0.14, 0.06, cu, s * 0.12, 0.49, -0.28, t); Z(0.14, 0.09, 0.03, tu, s * 0.12, 0.49, -0.315, t); }); }
        Z(0.05, 0.3, 0.05, cu, 0, 0.74, 0, t); Z(0.1, 0.07, 0.1, cu, 0, 0.64, 0, t); Z(0.05, 0.05, 0.5, cu, 0, 0.9, 0, t); tourne(Z(0.045, 0.15, 0.15, am, 0, 0.9, -0.27, t), Math.PI / 4); Z(0.045, 0.2, 0.16, v, 0, 0.92, 0.25, t);
      },
      sweat: function (e) {
        var n = mat(0x2f2f3c), j = mat(0xffd21f), bl = mat(0xf4f4f4), c = e.corps;
        Z(0.5, 0.14, 0.36, n, 0, 1.49, 0.03, c); Z(0.46, 0.26, 0.16, n, 0, 1.42, 0.24, c); Z(0.36, 0.16, 0.12, mat(0xffd21f), 0, 1.47, 0.21, c);
        e.deux(function (s) { Z(0.025, 0.2, 0.025, bl, s * 0.09, 1.34, -0.18, c); Z(0.04, 0.04, 0.035, j, s * 0.09, 1.23, -0.18, c); });
        plaque(c, 'eclair', 0.24, 0, 1.17, -0.178); plaque(c, 'eclair', 0.3, 0, 1.12, 0.17); Z(0.36, 0.15, 0.03, n, 0, 0.93, -0.165, c); Z(0.58, 0.06, 0.33, n, 0, 0.8, 0, c);
        e.b(function (g, s) { Z(0.02, 0.46, 0.06, j, s * 0.11, -0.24, 0, g); }); e.poignets(0x2f2f3c); e.j(function (g, s) { Z(0.03, 0.18, 0.15, mat(0x59606c), s * 0.13, -0.24, 0, g); Z(0.25, 0.05, 0.27, mat(0x59606c), 0, -0.52, 0, g); }); e.lacets(0xffd21f);
      },
      skateur: function (e) {
        var c = e.corps, r = tissu('carreaux'), ar = mat(0xd0d6de);
        e.deux(function (s) { Z(0.17, 0.62, 0.36, r, s * 0.215, 1.13, 0, c); tourne(Z(0.12, 0.05, 0.05, r, s * 0.14, 1.45, -0.17, c), 0, 0, s * 0.5); }); Z(0.3, 0.62, 0.06, r, 0, 1.13, 0.15, c); plaque(c, 'flamme', 0.22, 0, 1.2, -0.172);
        Z(0.52, 0.06, 0.34, mat(0x17171f), 0, 0.81, 0, c); for (var i = 0; i < 4; i++) Z(0.035, 0.05, 0.03, ar, -0.12 - i * 0.045, 0.78 - Math.sin(i / 3 * Math.PI) * 0.06, -0.18, c);
        e.b(function (g) { Z(0.225, 0.24, 0.245, e.peau, 0, -0.41, 0, g); Z(0.24, 0.08, 0.26, r, 0, -0.3, 0, g); }); e.b(function (g, s) { if (s < 0) Z(0.22, 0.07, 0.24, mat(0x17171f), 0, -0.45, 0, g); });
        e.j(function (g, s) { Z(0.26, 0.09, 0.29, mat(0x6f93c8), 0, -0.52, 0, g); if (s > 0) { Z(0.17, 0.05, 0.02, mat(0xf4f4f4), 0, -0.26, -0.135, g); Z(0.13, 0.04, 0.02, mat(0xf4f4f4), 0.01, -0.34, -0.135, g); } }); if (!e.pied) e.j(function (g, s) { Z(0.02, 0.06, 0.26, tissu('damier'), s * 0.14, -0.66, -0.03, g); });
      },
      champion: function (e) {
        var c = e.corps, or = mat(0xffd23a), bl = mat(0xf4f4f4);
        Z(0.52, 0.08, 0.35, or, 0, 1.46, 0, c); Z(0.6, 0.08, 0.34, mat(0xffd23a), 0, 0.8, 0, c); Z(0.6, 0.025, 0.35, mat(0x1c2f7a), 0, 0.8, 0, c);
        Z(0.16, 0.5, 0.01, bl, 0, 1.2, -0.168, c); for (var i = 0; i < 4; i++) Z(0.035, 0.035, 0.02, or, 0.075, 1.36 - i * 0.12, -0.175, c); plaque(c, 'm', 0.21, -0.17, 1.22, -0.178); plaque(c, 'etoile', 0.12, 0.19, 1.3, -0.178);
        plaque(c, 'etoile', 0.4, 0, 1.14, 0.17); e.b(function (g) { Z(0.225, 0.04, 0.245, mat(0x1c2f7a), 0, -0.1, 0, g); }); e.poignets(0xffd23a); e.j(function (g, s) { Z(0.02, 0.54, 0.05, or, s * 0.122, -0.28, 0, g); }); e.lacets(0xd41e2a);
      },
      motard: function (e) {
        var c = e.corps, ar = mat(0xc8d0da), r = mat(0xd41e2a);
        tourne(Z(0.035, 0.6, 0.03, ar, 0.05, 1.14, -0.178, c), 0, 0, -0.18); e.deux(function (s) { tourne(Z(0.16, 0.26, 0.04, tissu('cuir'), s * 0.15, 1.35, -0.18, c), 0, 0, s * 0.35); Z(0.13, 0.025, 0.03, ar, s * 0.18, 1.0, -0.175, c); Z(0.12, 0.08, 0.36, tissu('cuir'), s * 0.2, 1.49, 0, c); });
        plaque(c, 'flamme', 0.42, 0, 1.14, 0.168, 0.35); e.ceinture(0x101014, 0xc8d0da);
        e.b(function (g, s) { Z(0.25, 0.09, 0.27, tissu('cuir'), 0, 0.03, 0, g); for (var i = -1; i <= 1; i++) { tourne(Z(0.05, 0.08, 0.05, ar, 0, 0.1, i * 0.08, g), 0, Math.PI / 4, 0); } Z(0.02, 0.4, 0.07, r, s * 0.11, -0.25, 0, g); Z(0.2, 0.03, 0.03, ar, 0, -0.4, -0.12, g); });
        e.genoux(0x2c2c36, 0xd41e2a); e.j(function (g) { if (!e.pied) { Z(0.28, 0.04, 0.34, ar, 0, -0.58, -0.035, g); Z(0.25, 0.14, 0.27, tissu('cuir'), 0, -0.48, 0, g); } }); tete(e, 'bandanaRouge');
      },
      neiges: function (e) {
        var c = e.corps, v = mat(0x33424f), l = mat(0x7fe6ff, 0x3fc8ff, 1.0);
        for (var i = -1; i <= 1; i++) { Z(0.14, 0.15, 0.07, v, i * 0.17, 1.02, -0.19, c); Z(0.14, 0.04, 0.08, mat(0x62809a), i * 0.17, 1.09, -0.19, c); } e.deux(function (s) { Z(0.09, 0.44, 0.36, v, s * 0.19, 1.24, 0, c); }); Z(0.07, 0.1, 0.05, l, 0.19, 1.32, -0.19, c); Z(0.03, 0.2, 0.03, v, 0.24, 1.42, -0.17, c);
        Z(0.56, 0.12, 0.42, mat(0xf4f8fc), 0, 1.48, 0, c); e.ceinture(0x33424f, 0x9fb8cc); e.b(function (g) { Z(0.24, 0.14, 0.26, v, 0, -0.04, 0, g); Z(0.23, 0.08, 0.25, mat(0xf4f8fc), 0, -0.47, 0, g); }); e.genoux(0x33424f, 0x7fe6ff); e.j(function (g, s) { if (s > 0) Z(0.05, 0.2, 0.18, v, 0.14, -0.16, 0, g); if (!e.pied) Z(0.28, 0.07, 0.3, mat(0xf4f8fc), 0, -0.52, 0, g); });
      },
      dj: function (e) {
        var c = e.corps, r = mat(0xff3bd0, 0xff3bd0, 1.4), cy = mat(0x2ff0ff, 0x2ff0ff, 1.4), i;
        Z(0.52, 0.09, 0.36, mat(0x24242e), 0, 1.47, 0, c); [[-0.16, 0.12], [-0.08, 0.26], [0, 0.38], [0.08, 0.2], [0.16, 0.3]].forEach(function (b, k) { Z(0.045, b[1], 0.02, k % 2 ? r : cy, b[0], 1.02 + b[1] / 2, -0.172, c); });
        [[-0.18, 0.2], [-0.09, 0.4], [0, 0.28], [0.09, 0.46], [0.18, 0.16]].forEach(function (b, k) { Z(0.05, b[1], 0.02, k % 2 ? cy : r, b[0], 0.94 + b[1] / 2, 0.172, c); }); Z(0.585, 0.025, 0.335, cy, 0, 0.82, 0, c);
        e.b(function (g, s) { var k = s < 0 ? r : cy; for (i = 0; i < 3; i++) Z(0.225, 0.025, 0.245, k, 0, -0.12 - i * 0.13, 0, g); }); e.j(function (g, s) { Z(0.02, 0.5, 0.03, s < 0 ? cy : r, s * 0.123, -0.27, 0, g); Z(0.25, 0.025, 0.27, s < 0 ? r : cy, 0, -0.42, 0, g); }); tete(e, 'casqueAudio');
      },
      squelette: function (e) {
        var c = e.corps, o = mat(0xe8fff0, 0x6affa8, 0.6); plaque(c, 'cotes', 0.44, 0, 1.18, -0.172, 0.8); plaque(c, 'cotes', 0.44, 0, 1.18, 0.172, 0.8); Z(0.32, 0.07, 0.02, o, 0, 0.86, -0.165, c); e.deux(function (s) { Z(0.09, 0.09, 0.02, o, s * 0.11, 0.82, -0.166, c); });
        e.b(function (g) { [[-0.1, 0.17], [-0.34, 0.17]].forEach(function (b) { [-0.122, 0.122].forEach(function (z) { Z(0.05, b[1], 0.015, o, 0, b[0], z, g); Z(0.1, 0.04, 0.015, o, 0, b[0] + 0.08, z, g); Z(0.1, 0.04, 0.015, o, 0, b[0] - 0.08, z, g); }); }); for (var i = -1; i <= 1; i++) Z(0.03, 0.09, 0.015, o, i * 0.05, -0.6, -0.105, g); });
        e.j(function (g) { [[-0.14, 0.2], [-0.4, 0.2]].forEach(function (b) { [-0.137, 0.137].forEach(function (z) { Z(0.06, b[1], 0.015, o, 0, b[0], z, g); Z(0.12, 0.045, 0.015, o, 0, b[0] + 0.1, z, g); Z(0.12, 0.045, 0.015, o, 0, b[0] - 0.1, z, g); }); }); if (!e.pied) for (var i = -1; i <= 1; i++) Z(0.04, 0.015, 0.16, o, i * 0.07, -0.54, -0.12, g); }); tete(e, 'capuche');
      },
      rockstar: function (e) {
        var c = e.corps, or = mat(0xffc93a, 0xff9a00, 0.5), n = mat(0x17171f), ro = mat(0xff5fd0), i;
        Z(0.2, 0.62, 0.02, n, 0, 1.13, -0.165, c); plaque(c, 'etoile', 0.17, 0, 1.05, -0.18, 0.3); e.deux(function (s) { tourne(Z(0.13, 0.36, 0.04, ro, s * 0.15, 1.3, -0.178, c), 0, 0, s * 0.2); Z(0.05, 0.18, 0.4, ro, s * 0.26, 1.5, 0, c); }); Z(0.5, 0.2, 0.05, ro, 0, 1.55, 0.18, c);
        for (i = 0; i < 5; i++) Z(0.04, 0.04, 0.03, or, (i - 2) * 0.045, 1.36 - (2 - Math.abs(i - 2)) * 0.05, -0.19, c); e.ceinture(0x17171f, [0xffc93a, 0.5]); plaque(c, 'eclair', 0.42, 0, 1.12, 0.17, 0.4);
        e.b(function (g, s) { Z(0.27, 0.05, 0.29, or, 0, 0.03, 0, g); for (i = 0; i < 5; i++) Z(0.02, 0.11, 0.025, or, s * 0.125, -0.06, -0.1 + i * 0.05, g); }); e.poignets(0xff5fd0); e.j(function (g, s) { for (i = 0; i < 4; i++) Z(0.02, 0.05, 0.05, or, s * 0.123, -0.08 - i * 0.12, 0, g); if (s < 0) { Z(0.18, 0.03, 0.02, ro, 0, -0.27, -0.135, g); Z(0.14, 0.03, 0.02, ro, 0, -0.33, -0.135, g); } });
      },
      dragon: function (e) {
        var c = e.corps, v = tissu('ecailles'), cr = mat(0xf2e6c0), or = mat(0xffc93a, 0xff9a00, 0.4), i;
        for (i = 0; i < 4; i++) Z(0.26 - i * 0.02, 0.1, 0.04, i % 2 ? mat(0xe8c878) : cr, 0, 1.38 - i * 0.13, -0.175, c); e.ceinture(0x5a3a20, [0xffc93a, 0.5]);
        for (i = 0; i < 4; i++) tourne(Z(0.06, 0.15 - i * 0.015, 0.13, or, 0, 1.4 - i * 0.16, 0.2, c), -0.5);
        var q = new K.Group(); q.position.set(0, 0.86, 0.17); q.userData.queue = 1; c.add(q); for (i = 0; i < 5; i++) { Z(0.2 - i * 0.032, 0.18 - i * 0.028, 0.18, v, 0, -0.05 - i * 0.075, 0.07 + i * 0.13, q); Z(0.04, 0.08, 0.06, or, 0, 0.06 - i * 0.085, 0.08 + i * 0.13, q); }
        e.b(function (g, s) { Z(0.3, 0.17, 0.32, v, s * 0.03, 0.04, 0, g); Z(0.2, 0.1, 0.12, v, s * 0.03, 0.02, -0.2, g); [-1, 1].forEach(function (k) { Z(0.04, 0.04, 0.03, mat(0xffe03a, 0xffc020, 1.0), s * 0.03 + k * 0.07, 0.09, -0.165, g); tourne(Z(0.04, 0.14, 0.04, cr, s * 0.03 + k * 0.09, 0.16, 0.02, g), 0.5); Z(0.025, 0.05, 0.025, cr, s * 0.03 + k * 0.06, -0.05, -0.24, g); }); Z(0.24, 0.16, 0.26, mat(0x5a3a20), 0, -0.4, 0, g); });
        e.genoux('ecailles'); e.j(function (g) { if (!e.pied) for (var k = -1; k <= 1; k++) Z(0.05, 0.05, 0.08, cr, k * 0.08, -0.7, -0.22, g); }); tete(e, 'cornes');
      },
      samourai: function (e) {
        var c = e.corps, r = mat(0xb01a28), or = mat(0xffc93a, 0xff9a00, 0.35), n = mat(0x17171f), i;
        for (i = 0; i < 4; i++) { Z(0.61, 0.11, 0.37, i % 2 ? mat(0x8c1420) : r, 0, 1.4 - i * 0.13, 0, c); Z(0.62, 0.02, 0.38, or, 0, 1.345 - i * 0.13, 0, c); } Z(0.24, 0.24, 0.02, n, 0, 1.22, -0.19, c); plaque(c, 'dragon', 0.21, 0, 1.22, -0.205, 0.3); e.ceinture(0xf2efe6, [0xffc93a, 0.4]); Z(0.1, 0.22, 0.05, mat(0xf2efe6), -0.12, 0.72, -0.19, c);
        e.b(function (g, s) { for (i = 0; i < 3; i++) { tourne(Z(0.06, 0.13, 0.36, i % 2 ? mat(0x8c1420) : r, s * (0.13 + i * 0.03), 0.02 - i * 0.12, 0, g), 0, 0, s * 0.2); tourne(Z(0.07, 0.02, 0.37, or, s * (0.142 + i * 0.03), -0.045 - i * 0.12, 0, g), 0, 0, s * 0.2); } Z(0.24, 0.17, 0.26, r, 0, -0.41, 0, g); Z(0.25, 0.02, 0.27, or, 0, -0.33, 0, g); });
        e.j(function (g, s) { for (i = 0; i < 2; i++) { Z(0.25, 0.12, 0.05, i ? mat(0x8c1420) : r, 0, -0.08 - i * 0.13, -0.155, g); Z(0.26, 0.02, 0.055, or, 0, -0.14 - i * 0.13, -0.157, g); Z(0.05, 0.24, 0.24, r, s * 0.14, -0.12, 0, g); } Z(0.2, 0.2, 0.05, n, 0, -0.42, -0.14, g); Z(0.03, 0.2, 0.06, or, 0, -0.42, -0.15, g); }); tete(e, 'kabuto');
      },
      galaxie: function (e) {
        var c = e.corps, l = mat(0x7fe6ff, 0x5fd8ff, 1.3), v = mat(0xc89bff, 0x9b4dff, 1.2); Z(0.5, 0.06, 0.35, l, 0, 1.45, 0, c); plaque(c, 'lune', 0.26, 0, 1.2, -0.176, 0.9); Z(0.59, 0.03, 0.34, l, 0, 0.84, 0, c);
        var g0 = cape(e, ['galaxie', 0.3], 0.6, 1.02, [0x7fe6ff, 1.0]); g0.name = 'cape'; e.deux(function (s) { Z(0.1, 0.06, 0.1, v, s * 0.2, 1.48, -0.13, c); });
        e.b(function (g) { Z(0.26, 0.1, 0.28, mat(0x2a1a6a), 0, 0.03, 0, g); Z(0.27, 0.025, 0.29, l, 0, -0.02, 0, g); Z(0.225, 0.03, 0.245, v, 0, -0.44, 0, g); }); e.j(function (g) { Z(0.25, 0.03, 0.27, v, 0, -0.3, 0, g); if (!e.pied) Z(0.28, 0.03, 0.3, l, 0, -0.53, 0, g); });
      },
      cyber: function (e) {
        var c = e.corps, l = mat(0x2ff0ff, 0x2ff0ff, 1.6), n = mat(0x4b5468), r = mat(0xff2a5a, 0xff2a5a, 1.2);
        tourne(Z(0.03, 0.34, 0.02, l, -0.1, 1.24, -0.176, c), 0, 0, 0.45); tourne(Z(0.03, 0.34, 0.02, l, 0.1, 1.24, -0.176, c), 0, 0, -0.45); Z(0.1, 0.1, 0.03, r, 0, 1.08, -0.176, c); e.deux(function (s) { Z(0.2, 0.2, 0.06, n, s * 0.17, 1.32, -0.17, c); Z(0.12, 0.22, 0.36, n, s * 0.24, 0.94, 0, c); });
        for (var i = 0; i < 4; i++) Z(0.16, 0.07, 0.05, n, 0, 1.38 - i * 0.13, 0.17, c); Z(0.04, 0.5, 0.03, l, 0, 1.18, 0.19, c); e.ceinture(0x4b5468, [0x2ff0ff, 1.3]);
        e.b(function (g, s) { tourne(Z(0.3, 0.13, 0.32, n, s * 0.03, 0.04, 0, g), 0, 0, s * -0.2); Z(0.02, 0.03, 0.3, l, s * 0.18, 0.02, 0, g); Z(0.24, 0.2, 0.26, n, 0, -0.38, 0, g); Z(0.02, 0.16, 0.04, l, s * 0.125, -0.38, 0, g); if (s > 0) tourne(Z(0.03, 0.04, 0.34, l, 0.13, -0.5, -0.2, g), 0); });
        e.genoux(0x4b5468, [0x2ff0ff, 1.3]); e.j(function (g, s) { Z(0.02, 0.2, 0.03, l, s * 0.123, -0.14, 0, g); });
        var f = new K.Group(); f.position.set(0.12, 1.5, 0.2); f.userData.flotte = 1.6; c.add(f); Z(0.13, 0.62, 0.03, r, 0, -0.3, 0.02, f); Z(0.5, 0.1, 0.38, mat(0x8c1430), 0, 1.48, 0, c); tete(e, 'visiere');
      },
      feu: function (e) {
        var c = e.corps, l = mat(0xff8a1a, 0xff5a00, 1.4), n = mat(0x2a1a1e); Z(0.03, 0.62, 0.02, l, 0, 1.13, -0.172, c); plaque(c, 'flamme', 0.22, -0.14, 1.28, -0.176, 0.9);
        e.deux(function (s) { Z(0.06, 0.24, 0.4, n, s * 0.25, 1.52, 0.02, c); Z(0.065, 0.03, 0.41, l, s * 0.25, 1.64, 0.02, c); }); Z(0.5, 0.26, 0.06, n, 0, 1.54, 0.2, c); e.ceinture(0x1c1216, [0xff8a1a, 1.2]);
        cape(e, ['flammes', 0.18], 0.62, 1.12).userData.flotte = 0.8; e.b(function (g, s) { Z(0.28, 0.1, 0.3, n, s * 0.02, 0.03, 0, g); tourne(Z(0.07, 0.2, 0.07, l, s * 0.08, 0.14, 0, g), 0, 0, s * -0.4); tourne(Z(0.05, 0.14, 0.05, l, s * 0.02, 0.12, 0.1, g), 0.3, 0, 0); Z(0.23, 0.05, 0.25, l, 0, -0.47, 0, g); });
        e.j(function (g, s) { Z(0.16, 0.3, 0.02, tissu('flammes', 0.18), 0, -0.36, -0.135, g); Z(0.02, 0.3, 0.2, tissu('flammes', 0.18), s * 0.123, -0.36, 0, g); }); tete(e, 'flammes');
      },
      phenix: function (e) {
        var c = e.corps, or = tissu('or', 0.1), f = mat(0xff7a14, 0xff5a00, 1.2), pl = tissu('plumes', 0.15), i; plaque(c, 'flamme', 0.24, 0, 1.22, -0.18, 0.8); Z(0.54, 0.1, 0.38, or, 0, 1.47, 0, c); e.ceinture('or', [0xff5a1a, 1.2]);
        e.deux(function (s) { Z(0.16, 0.3, 0.05, pl, s * 0.15, 0.68, -0.17, c); });
        var a = new K.Group(); a.position.set(0, 1.42, 0.2); a.userData.flotte = 0.55; c.add(a); for (i = -3; i <= 3; i++) { var h = 0.98 - Math.abs(i) * 0.1; tourne(Z(0.17, h, 0.03, pl, i * 0.105, -h / 2, 0.03 + Math.abs(i) * 0.006, a), 0, 0, i * 0.13); tourne(Z(0.09, 0.12, 0.04, f, i * 0.105 + Math.sin(i * 0.13) * h * 0.95, -h + 0.02, 0.035, a), 0, 0, i * 0.13); }
        e.b(function (g, s) { for (i = 0; i < 3; i++) tourne(Z(0.3 - i * 0.05, 0.06, 0.32 - i * 0.05, i % 2 ? f : or, s * (0.05 + i * 0.03), 0.02 + i * 0.07, 0, g), 0, 0, s * 0.35); Z(0.24, 0.18, 0.26, or, 0, -0.4, 0, g); Z(0.08, 0.08, 0.03, f, 0, -0.4, -0.135, g); });
        e.genoux('or', [0xff5a1a, 1.0]); e.j(function (g, s) { Z(0.02, 0.5, 0.05, or, s * 0.123, -0.27, 0, g); if (!e.pied) tourne(Z(0.03, 0.2, 0.16, pl, s * 0.15, -0.58, 0.06, g), 0.4); }); tete(e, 'plumet');
      },
      // les tenues du début, recousues
      foot: function (e) { var c = e.corps, bl = mat(0xf4f4f4), i; for (i = -1; i <= 1; i++) Z(0.07, 0.62, 0.335, mat(0x174aa8), i * 0.19, 1.12, 0, c); Z(0.4, 0.05, 0.34, mat(0xffd23a), 0, 1.46, 0, c); plaque(c, 'dix', 0.3, 0, 1.18, -0.175); plaque(c, 'dix', 0.42, 0, 1.12, 0.172); e.b(function (g, s) { Z(0.225, 0.24, 0.245, e.peau, 0, -0.41, 0, g); Z(0.235, 0.05, 0.255, bl, 0, -0.28, 0, g); if (s > 0) Z(0.235, 0.08, 0.255, mat(0xffd23a), 0, -0.42, 0, g); }); e.j(function (g, s) { Z(0.245, 0.12, 0.265, e.peau, 0, -0.29, 0, g); Z(0.25, 0.2, 0.27, mat(0x1f5fd0), 0, -0.45, 0, g); for (i = 0; i < 2; i++) Z(0.255, 0.03, 0.275, bl, 0, -0.38 - i * 0.07, 0, g); Z(0.02, 0.28, 0.06, mat(0x1f5fd0), s * 0.122, -0.14, 0, g); }); e.lacets(0x17171f); },
      jungle: function (e) { var c = e.corps, m = mat(0x5c4526), k = mat(0xc8a870); e.deux(function (s) { Z(0.15, 0.13, 0.05, m, s * 0.15, 1.3, -0.18, c); Z(0.16, 0.04, 0.06, k, s * 0.15, 1.36, -0.18, c); Z(0.15, 0.14, 0.06, m, s * 0.15, 1.06, -0.18, c); }); Z(0.54, 0.09, 0.4, mat(0xe0b84a), 0, 1.47, 0, c); tourne(Z(0.16, 0.14, 0.05, mat(0xe0b84a), 0, 1.4, -0.18, c), 0, 0, Math.PI / 4); e.ceinture(0x4a3320, 0xd0b060); Z(0.07, 0.18, 0.07, mat(0x8a5a2c), 0.27, 0.76, -0.08, c); e.poignets(0x8a6a3a); e.j(function (g, s) { Z(0.05, 0.17, 0.17, mat(0x5a4a28), s * 0.13, -0.22, 0, g); if (!e.pied) Z(0.27, 0.06, 0.29, k, 0, -0.52, 0, g); }); tete(e, 'safari'); },
      pompier: function (e) { var c = e.corps, j = mat(0xfff06a, 0xd8e020, 0.7), ar = mat(0xd8dee6), i; [1.3, 1.0].forEach(function (y) { Z(0.6, 0.07, 0.345, j, 0, y, 0, c); Z(0.605, 0.025, 0.35, ar, 0, y, 0, c); }); Z(0.06, 0.6, 0.03, mat(0x2a2a34), 0, 1.13, -0.17, c); Z(0.54, 0.12, 0.38, mat(0x2a2a34), 0, 1.47, 0, c); plaque(c, 'flamme', 0.13, 0.17, 1.15, -0.18); e.deux(function (s) { Z(0.17, 0.44, 0.17, mat(0xffd23a), s * 0.11, 1.18, 0.26, c); Z(0.1, 0.06, 0.1, ar, s * 0.11, 1.43, 0.26, c); }); e.b(function (g) { Z(0.225, 0.06, 0.245, j, 0, -0.3, 0, g); Z(0.23, 0.02, 0.25, ar, 0, -0.3, 0, g); }); e.j(function (g) { Z(0.25, 0.06, 0.27, j, 0, -0.4, 0, g); Z(0.255, 0.02, 0.275, ar, 0, -0.4, 0, g); }); tete(e, 'pompier'); },
      noel: function (e) { var c = e.corps, w = mat(0xffffff), r = mat(0xc81e2a), or = mat(0xffd23a, 0xffb000, 0.5), i; Z(0.62, 0.1, 0.37, w, 0, 0.8, 0, c); Z(0.12, 0.6, 0.02, w, 0, 1.14, -0.168, c); for (i = 0; i < 3; i++) Z(0.06, 0.06, 0.03, or, 0, 1.34 - i * 0.16, -0.185, c); for (i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2; tourne(Z(0.17, 0.05, 0.13, i % 2 ? r : w, Math.sin(a) * 0.24, 1.46, Math.cos(a) * 0.17, c), 0, a, 0); Z(0.045, 0.045, 0.045, or, Math.sin(a) * 0.32, 1.42, Math.cos(a) * 0.24, c); } Z(0.59, 0.06, 0.35, mat(0x17171f), 0, 0.9, 0, c); Z(0.12, 0.1, 0.03, or, 0, 0.9, -0.18, c); e.poignets(0xffffff); e.j(function (g) { for (i = 0; i < 3; i++) Z(0.245, 0.05, 0.265, w, 0, -0.12 - i * 0.14, 0, g); if (!e.pied) { tourne(Z(0.12, 0.12, 0.12, mat(0x1f6a2a), 0, -0.6, -0.24, g), 0.6); Z(0.07, 0.07, 0.07, or, 0, -0.54, -0.3, g); } }); tete(e, 'lutin'); },
      pirate: function (e) { var c = e.corps, r = mat(0x9a2020), or = mat(0xffc93a, 0xff9a00, 0.35), w = mat(0xf8f4ea), i; e.deux(function (s) { Z(0.16, 0.66, 0.36, r, s * 0.22, 1.12, 0, c); Z(0.03, 0.66, 0.365, or, s * 0.135, 1.12, 0, c); Z(0.24, 0.34, 0.06, r, s * 0.15, 0.66, 0.16, c); for (i = 0; i < 3; i++) Z(0.04, 0.04, 0.02, or, s * 0.2, 1.36 - i * 0.14, -0.187, c); }); for (i = 0; i < 3; i++) Z(0.17 - i * 0.03, 0.07, 0.05, w, 0, 1.4 - i * 0.07, -0.17, c); e.ceinture(0x3a2414, [0xffc93a, 0.5]); tourne(Z(0.09, 0.7, 0.02, mat(0x3a2414), 0.02, 1.16, -0.19, c), 0, 0, 0.7); Z(0.3, 0.66, 0.06, r, 0, 1.12, 0.155, c); plaque(c, 'crane', 0.34, 0, 1.14, 0.192); e.b(function (g) { Z(0.25, 0.08, 0.27, r, 0, 0, 0, g); Z(0.25, 0.1, 0.27, w, 0, -0.45, 0, g); }); e.j(function (g) { if (!e.pied) { Z(0.28, 0.08, 0.3, mat(0x5a3a20), 0, -0.48, 0, g); Z(0.1, 0.08, 0.03, or, 0, -0.62, -0.2, g); } }); tete(e, 'bandanaPirate'); },
      ninja: function (e) { var c = e.corps, r = mat(0xd41e2a), ar = mat(0xc8d0da), i; tourne(Z(0.1, 0.62, 0.02, mat(0x3a3a48), -0.05, 1.2, -0.172, c), 0, 0, 0.5); tourne(Z(0.1, 0.62, 0.02, mat(0x3a3a48), 0.05, 1.2, -0.176, c), 0, 0, -0.5); Z(0.6, 0.1, 0.36, r, 0, 0.86, 0, c); Z(0.1, 0.24, 0.04, r, 0.16, 0.74, -0.18, c); var f = new K.Group(); f.position.set(0.1, 1.46, 0.2); f.userData.flotte = 1.6; c.add(f); Z(0.12, 0.55, 0.03, r, 0, -0.27, 0.02, f); Z(0.52, 0.11, 0.38, r, 0, 1.47, 0, c); tourne(Z(0.06, 0.78, 0.05, mat(0x24242e), 0, 1.24, 0.22, c), 0, 0, 0.75); tourne(Z(0.05, 0.2, 0.05, r, 0.33, 1.59, 0.22, c), 0, 0, 0.75 + Math.PI); e.b(function (g) { for (i = 0; i < 3; i++) Z(0.22, 0.03, 0.24, mat(0x4a4a5a), 0, -0.3 - i * 0.07, 0, g); Z(0.24, 0.1, 0.26, mat(0x2a2a36), 0, 0, 0, g); }); e.j(function (g, s) { for (i = 0; i < 3; i++) Z(0.25, 0.03, 0.27, mat(0x4a4a5a), 0, -0.34 - i * 0.07, 0, g); if (s > 0) tourne(Z(0.03, 0.12, 0.12, ar, 0.14, -0.14, 0, g), Math.PI / 4); }); tete(e, 'ninja'); },
      espace: function (e) { var c = e.corps, g0 = mat(0xc8ced8), o = mat(0xff7a1a), i; Z(0.62, 0.12, 0.42, g0, 0, 1.47, 0, c); Z(0.34, 0.22, 0.05, g0, 0, 1.2, -0.18, c); [[0xff3b3b, -0.1], [0x3fd05a, 0], [0x2f8dff, 0.1]].forEach(function (b) { Z(0.06, 0.06, 0.03, mat(b[0], b[0], 1.4), b[1], 1.24, -0.21, c); }); Z(0.24, 0.05, 0.03, mat(0x2a3a4a), 0, 1.15, -0.21, c); Z(0.46, 0.52, 0.2, g0, 0, 1.16, 0.25, c); e.deux(function (s) { Z(0.12, 0.46, 0.12, o, s * 0.14, 1.16, 0.36, c); }); e.ceinture(0xff7a1a, 0xc8ced8); e.b(function (g, s) { for (i = 0; i < 3; i++) Z(0.24, 0.05, 0.26, g0, 0, -0.1 - i * 0.12, 0, g); Z(0.03, 0.12, 0.12, s < 0 ? mat(0x2f8dff) : o, s * 0.11, -0.04, 0, g); }); e.j(function (g) { for (i = 0; i < 3; i++) Z(0.26, 0.05, 0.28, g0, 0, -0.12 - i * 0.14, 0, g); if (!e.pied) Z(0.29, 0.06, 0.35, o, 0, -0.58, -0.035, g); }); },
      robot: function (e) { var c = e.corps, l = mat(0x3ff0ff, 0x3ff0ff, 1.3), n = mat(0x3a424e), i; Z(0.4, 0.3, 0.05, n, 0, 1.24, -0.175, c); Z(0.12, 0.12, 0.03, l, -0.1, 1.28, -0.205, c); for (i = 0; i < 3; i++) Z(0.12, 0.03, 0.03, mat([0xff4d4d, 0xffd23a, 0x5bd75b][i], [0xff4d4d, 0xffd23a, 0x5bd75b][i], 1.2), 0.1, 1.33 - i * 0.07, -0.205, c); for (i = 0; i < 3; i++) Z(0.5, 0.025, 0.34, n, 0, 1.0 - i * 0.07, 0, c); e.deux(function (s) { Z(0.04, 0.04, 0.02, mat(0xd8dee6), s * 0.24, 1.42, -0.17, c); }); Z(0.3, 0.3, 0.12, n, 0, 1.2, 0.22, c); Z(0.12, 0.12, 0.04, l, 0, 1.2, 0.285, c); e.b(function (g, s) { Z(0.28, 0.18, 0.3, mat(0x8d98a8), s * 0.03, 0.03, 0, g); Z(0.1, 0.1, 0.03, l, s * 0.03, 0.03, -0.155, g); for (i = 0; i < 2; i++) Z(0.23, 0.03, 0.25, n, 0, -0.18 - i * 0.06, 0, g); Z(0.26, 0.16, 0.28, mat(0x6d7888), 0, -0.4, 0, g); }); e.genoux(0x8d98a8, [0x3ff0ff, 1.3]); tete(e, 'robot'); },
      arcenciel: function (e) { var c = e.corps, w = mat(0xffffff); plaque(c, 'etoile', 0.24, 0, 1.2, -0.176, 0.4); Z(0.52, 0.12, 0.38, w, 0, 1.47, 0, c); Z(0.6, 0.06, 0.34, w, 0, 0.8, 0, c); e.poignets(0xffffff); e.j(function (g, s) { ['ff3b3b', 'ffe03a', '3fd05a', '2f8dff', '9b4dff'].forEach(function (k, i) { Z(0.25, 0.05, 0.27, mat(parseInt(k, 16)), 0, -0.3 - i * 0.05, 0, g); }); }); e.lacets(0xffffff); cape(e, 'bandes', 0.56, 0.6); },
      heros: function (e) { var c = e.corps, r = mat(0xd41e2a), or = mat(0xffd23a); plaque(c, 'super', 0.32, 0, 1.24, -0.176); e.deux(function (s) { Z(0.1, 0.62, 0.335, mat(0x1a42b0), s * 0.23, 1.13, 0, c); }); e.ceinture(0xffd23a, 0xd41e2a); Z(0.5, 0.18, 0.345, r, 0, 0.74, 0, c).scale.set(0.98, 0.7, 1); cape(e, 0xd41e2a, 0.62, 1.08); e.deux(function (s) { Z(0.12, 0.08, 0.36, r, s * 0.22, 1.47, 0, c); Z(0.07, 0.07, 0.04, or, s * 0.2, 1.42, -0.18, c); }); e.b(function (g) { Z(0.24, 0.16, 0.26, r, 0, -0.42, 0, g); Z(0.25, 0.03, 0.27, or, 0, -0.34, 0, g); }); e.j(function (g) { if (!e.pied) { Z(0.27, 0.2, 0.29, r, 0, -0.46, 0, g); Z(0.28, 0.03, 0.3, or, 0, -0.36, 0, g); } }); tete(e, 'masque'); },
      royal: function (e) { var c = e.corps, or = mat(0xffc93a, 0xff9a00, 0.4), w = mat(0xf8f6f0), i; e.deux(function (s) { Z(0.03, 0.62, 0.35, or, s * 0.1, 1.13, 0, c); }); Z(0.17, 0.62, 0.02, w, 0, 1.13, -0.168, c); for (i = 0; i < 4; i++) Z(0.045, 0.045, 0.03, or, 0, 1.36 - i * 0.13, -0.18, c); tourne(Z(0.1, 0.74, 0.02, mat(0xb0202a), 0, 1.14, -0.186, c), 0, 0, 0.6); Z(0.13, 0.13, 0.03, or, 0.16, 1.28, -0.2, c); Z(0.62, 0.13, 0.44, w, 0, 1.49, 0.02, c); for (i = 0; i < 5; i++) Z(0.035, 0.06, 0.03, mat(0x17171f), (i - 2) * 0.12, 1.49, -0.2, c); e.ceinture(0xb0202a, [0xffc93a, 0.5]); var k = cape(e, 0xb0202a, 0.66, 1.18, 0xf8f6f0); for (i = 0; i < 3; i++) Z(0.04, 0.07, 0.06, mat(0x17171f), (i - 1) * 0.2, -1.15, 0.02, k); e.b(function (g, s) { Z(0.27, 0.07, 0.29, or, 0, 0.03, 0, g); for (i = 0; i < 4; i++) Z(0.025, 0.09, 0.03, or, s * 0.12, -0.05, -0.09 + i * 0.06, g); Z(0.23, 0.09, 0.25, or, 0, -0.44, 0, g); }); e.j(function (g, s) { Z(0.02, 0.54, 0.05, or, s * 0.122, -0.28, 0, g); if (!e.pied) Z(0.28, 0.06, 0.3, or, 0, -0.5, 0, g); }); tete(e, 'couronnette'); }
    };
    // ce que la tenue met sur la tête quand on n'a choisi ni chapeau ni accessoire de visage
    function tete(e, quoi) {
      var g = e.tete, i; if (!g || (e.nez && (quoi === 'visiere' || quoi === 'masque'))) return;
      function deux(f) { f(-1); f(1); }
      if (quoi === 'casqueAudio') { var r = mat(0xff3bd0, 0xff3bd0, 1.3); Z(0.6, 0.06, 0.12, mat(0x24242e), 0, 0.61, 0.02, g); deux(function (s) { Z(0.06, 0.32, 0.1, mat(0x24242e), s * 0.29, 0.45, 0.02, g); Z(0.1, 0.22, 0.2, mat(0x24242e), s * 0.31, 0.26, 0.02, g); Z(0.03, 0.13, 0.13, r, s * 0.365, 0.26, 0.02, g); }); }
      else if (quoi === 'capuche') { var ca = mat(0x101016); Z(0.6, 0.16, 0.56, ca, 0, 0.53, 0.02, g); Z(0.6, 0.6, 0.2, ca, 0, 0.26, 0.21, g); deux(function (s) { Z(0.07, 0.56, 0.5, ca, s * 0.275, 0.25, 0.02, g); }); plaque(g, 'crane', 0.17, 0, 0.54, -0.268, 0.8); }
      else if (quoi === 'cornes') { deux(function (s) { tourne(Z(0.09, 0.2, 0.09, mat(0xf2e6c0), s * 0.18, 0.64, 0.05, g), 0.4, 0, s * -0.3); tourne(Z(0.06, 0.16, 0.06, mat(0xd8c088), s * 0.23, 0.76, 0.14, g), 0.9, 0, s * -0.3); }); Z(0.54, 0.07, 0.53, tissu('ecailles'), 0, 0.47, 0, g); }
      else if (quoi === 'kabuto') { var ro = mat(0x8c1420), or = mat(0xffc93a, 0xff9a00, 0.5); Z(0.58, 0.2, 0.56, mat(0x23232e), 0, 0.56, 0.01, g); Z(0.4, 0.1, 0.4, mat(0x23232e), 0, 0.7, 0.01, g); Z(0.62, 0.05, 0.12, ro, 0, 0.47, -0.28, g); for (i = 0; i < 2; i++) { Z(0.66 + i * 0.06, 0.09, 0.4, ro, 0, 0.42 - i * 0.11, 0.17 + i * 0.03, g); } deux(function (s) { tourne(Z(0.07, 0.34, 0.03, or, s * 0.16, 0.76, -0.29, g), 0, 0, s * -0.5); }); Z(0.1, 0.1, 0.05, or, 0, 0.6, -0.29, g); }
      else if (quoi === 'visiere') { Z(0.55, 0.13, 0.06, mat(0x2ff0ff, 0x2ff0ff, 1.0), 0, 0.27, -0.27, g); Z(0.56, 0.2, 0.3, mat(0x2b303c), 0, 0.5, 0.05, g).scale.set(1, 0.6, 1.75); deux(function (s) { Z(0.05, 0.18, 0.4, mat(0x4b5468), s * 0.27, 0.28, 0, g); Z(0.02, 0.2, 0.05, mat(0x4b5468), s * 0.3, 0.5, 0.06, g); }); }
      else if (quoi === 'flammes') { [[-0.17, 0.16], [-0.08, 0.26], [0.02, 0.34], [0.11, 0.24], [0.19, 0.15]].forEach(function (f, k) { Z(0.09, f[1], 0.1, mat(k % 2 ? 0xffb020 : 0xff5a10, k % 2 ? 0xffa010 : 0xff4a00, 1.0), f[0], 0.52 + f[1] / 2, 0, g); Z(0.08, f[1] * 0.7, 0.1, mat(0xff7a10, 0xff6000, 1.4), f[0] * 0.9, 0.52 + f[1] * 0.35, 0.14, g); }); }
      else if (quoi === 'plumet') { var o = tissu('or', 0.1); Z(0.55, 0.08, 0.53, o, 0, 0.45, 0, g); Z(0.1, 0.1, 0.03, mat(0xff5a1a, 0xff4a00, 1.2), 0, 0.46, -0.28, g); for (i = -2; i <= 2; i++) tourne(Z(0.08, 0.36 - Math.abs(i) * 0.06, 0.04, tissu('plumes', 0.15), i * 0.09, 0.64 - Math.abs(i) * 0.03, 0.08, g), 0.35, 0, i * -0.22); }
      else if (quoi === 'safari') { var k1 = mat(0xc8a870); Z(0.84, 0.04, 0.82, k1, 0, 0.52, 0, g); Z(0.54, 0.18, 0.52, k1, 0, 0.61, 0, g); Z(0.555, 0.05, 0.535, mat(0x4a3320), 0, 0.56, 0, g); }
      else if (quoi === 'pompier') { var c1 = mat(0xffd23a); Z(0.68, 0.05, 0.76, c1, 0, 0.5, 0.05, g); Z(0.56, 0.2, 0.54, c1, 0, 0.61, 0, g); Z(0.1, 0.14, 0.56, mat(0xe0a818), 0, 0.7, 0, g); plaque(g, 'flamme', 0.17, 0, 0.62, -0.285); }
      else if (quoi === 'lutin') { var v = mat(0x1f9d3a); Z(0.57, 0.1, 0.55, mat(0xffffff), 0, 0.51, 0, g); Z(0.5, 0.14, 0.48, v, 0, 0.62, 0, g); Z(0.34, 0.14, 0.32, v, 0.03, 0.75, 0.02, g); tourne(Z(0.18, 0.18, 0.18, v, 0.12, 0.87, 0.04, g), 0, 0, -0.5); Z(0.1, 0.1, 0.1, mat(0xffd23a, 0xffb000, 0.8), 0.23, 0.92, 0.04, g); deux(function (s) { tourne(Z(0.14, 0.09, 0.05, mat(0xf0c090), s * 0.31, 0.3, 0.02, g), 0, 0, s * 0.4); }); }
      else if (quoi === 'bandanaPirate' || quoi === 'bandanaRouge') { var b = mat(0xc81e2a); Z(0.54, 0.13, 0.52, b, 0, 0.51, 0, g); Z(0.14, 0.1, 0.1, b, 0.1, 0.46, 0.29, g); tourne(Z(0.08, 0.24, 0.03, b, 0.16, 0.33, 0.31, g), 0.3, 0, 0.3); if (quoi === 'bandanaPirate') { plaque(g, 'crane', 0.12, 0, 0.51, -0.268); Z(0.05, 0.05, 0.03, mat(0xffc93a, 0xff9a00, 0.6), 0.29, 0.14, 0.02, g); } else Z(0.55, 0.03, 0.53, mat(0xf4f4f4), 0, 0.46, 0, g); }
      else if (quoi === 'ninja') { var n = mat(0x1c1c26); Z(0.54, 0.2, 0.52, n, 0, 0.5, 0.01, g); Z(0.53, 0.19, 0.52, n, 0, 0.09, 0, g); Z(0.53, 0.5, 0.2, n, 0, 0.27, 0.17, g); Z(0.55, 0.08, 0.53, mat(0xd41e2a), 0, 0.46, 0, g); Z(0.2, 0.09, 0.03, mat(0xc8d0da), 0, 0.46, -0.275, g); tourne(Z(0.07, 0.26, 0.03, mat(0xd41e2a), 0.06, 0.32, 0.31, g), 0.4, 0, 0.2); }
      else if (quoi === 'robot') { var m1 = mat(0x8d98a8), l1 = mat(0x3ff0ff, 0x3ff0ff, 1.3); Z(0.57, 0.16, 0.55, m1, 0, 0.51, 0, g); Z(0.57, 0.5, 0.18, m1, 0, 0.27, 0.2, g); deux(function (s) { Z(0.07, 0.16, 0.16, mat(0x5d6878), s * 0.3, 0.28, 0, g); }); Z(0.03, 0.18, 0.03, mat(0x5d6878), 0, 0.68, 0, g); Z(0.09, 0.09, 0.09, l1, 0, 0.8, 0, g); }
      else if (quoi === 'masque') { var ma = mat(0xd41e2a); Z(0.52, 0.045, 0.03, ma, 0, 0.365, -0.268, g); Z(0.52, 0.04, 0.03, ma, 0, 0.155, -0.268, g).scale.x = 0.9; deux(function (s) { Z(0.06, 0.2, 0.03, ma, s * 0.235, 0.26, -0.268, g); tourne(Z(0.1, 0.05, 0.03, ma, s * 0.25, 0.39, -0.268, g), 0, 0, s * 0.5); }); Z(0.05, 0.17, 0.03, ma, 0, 0.26, -0.268, g); }
      else if (quoi === 'couronnette') { var oo = mat(0xffc93a, 0xff9a00, 0.45); Z(0.55, 0.07, 0.53, oo, 0, 0.53, 0, g); for (i = -2; i <= 2; i++) Z(0.06, 0.11, 0.05, oo, i * 0.12, 0.6, -0.25, g); Z(0.07, 0.07, 0.03, mat(0xff3b5e, 0xff3b5e, 1.2), 0, 0.54, -0.28, g); }
    }

    function lunettes(g, id, couvert) {
      var i, s, n = mat(0x15151c), z = -0.285;
      function branches(m) { for (s = -1; s <= 1; s += 2) Z(0.025, 0.035, 0.3, m, s * 0.262, 0.29, -0.13, g); }
      if (id === 'soleil') { for (s = -1; s <= 1; s += 2) { Z(0.2, 0.13, 0.03, n, s * 0.12, 0.26, z, g); tourne(Z(0.03, 0.09, 0.01, mat(0x6a7a9a), s * 0.12 + 0.04, 0.27, z - 0.018, g), 0, 0, 0.5); } Z(0.5, 0.03, 0.035, n, 0, 0.325, z, g); branches(n); }
      else if (id === 'etoiles') { var j = mat(0xffd23a, 0xffa000, 0.5); for (s = -1; s <= 1; s += 2) { plaque(g, 'etoile', 0.31, s * 0.135, 0.255, z - 0.012 - s * 0.004, 0.3); } Z(0.08, 0.03, 0.02, j, 0, 0.27, z, g); branches(j); }
      else if (id === 'pixel') { [[-0.25, 0.3, 0.5, 0.04], [-0.21, 0.255, 0.18, 0.05], [-0.17, 0.205, 0.1, 0.05], [0.05, 0.255, 0.18, 0.05], [0.09, 0.205, 0.1, 0.05]].forEach(function (p) { Z(p[2], p[3], 0.03, n, p[0] + p[2] / 2, p[1], z, g); }); Z(0.04, 0.045, 0.01, mat(0xffffff), -0.17, 0.258, z - 0.018, g); Z(0.04, 0.045, 0.01, mat(0xffffff), 0.09, 0.258, z - 0.018, g); branches(n); }
      else if (id === 'neon') { Z(0.54, 0.11, 0.05, mat(0xff3bd0, 0xff3bd0, 1.2), 0, 0.27, z, g); Z(0.54, 0.03, 0.055, mat(0x2ff0ff, 0x2ff0ff, 1.4), 0, 0.2, z, g); for (s = -1; s <= 1; s += 2) Z(0.04, 0.12, 0.34, n, s * 0.27, 0.27, -0.1, g); }
      else if (id === 'ski') { Z(0.5, 0.2, 0.06, mat(0xf4f6fa), 0, 0.27, z + 0.01, g); Z(0.43, 0.14, 0.03, mat(0xff8a1a, 0xff5a00, 0.6), 0, 0.27, z - 0.025, g); Z(0.12, 0.14, 0.031, mat(0xffd23a, 0xffb000, 0.6), -0.08, 0.27, z - 0.026, g); Z(0.55, 0.08, 0.53, mat(0xd41e2a), 0, 0.27, 0.01, g); }
      else if (id === 'cache') { Z(0.17, 0.17, 0.03, n, 0.115, 0.26, z, g); tourne(Z(0.56, 0.035, 0.02, n, 0, 0.35, z + 0.01, g), 0, 0, -0.2); Z(0.02, 0.035, 0.5, n, -0.26, 0.41, 0, g); Z(0.02, 0.035, 0.5, n, 0.26, 0.3, 0, g); plaque(g, 'crane', 0.11, 0.115, 0.26, z - 0.017); }
      else if (id === 'renard') { var o = mat(0xff7a1a), w = mat(0xffffff); Z(0.53, 0.13, 0.05, o, 0, 0.43, z, g); Z(0.53, 0.11, 0.05, w, 0, 0.13, z, g); Z(0.1, 0.32, 0.05, o, 0, 0.24, z - 0.005, g); Z(0.12, 0.1, 0.12, w, 0, 0.15, z - 0.05, g); Z(0.07, 0.06, 0.04, n, 0, 0.19, z - 0.12, g); for (s = -1; s <= 1; s += 2) { Z(0.06, 0.3, 0.05, o, s * 0.24, 0.27, z, g); if (couvert) continue; tourne(Z(0.14, 0.18, 0.05, o, s * 0.18, 0.55, z + 0.02, g), 0, 0, s * -0.25); tourne(Z(0.07, 0.1, 0.055, w, s * 0.18, 0.54, z + 0.017, g), 0, 0, s * -0.25); } }
      else if (id === 'moustache') { for (s = -1; s <= 1; s += 2) { tourne(Z(0.13, 0.06, 0.05, mat(0x3a2414), s * 0.07, 0.155, z + 0.01, g), 0, 0, s * -0.25); tourne(Z(0.09, 0.05, 0.05, mat(0x3a2414), s * 0.16, 0.18, z + 0.01, g), 0, 0, s * 0.6); } }
    }
    function dos(e, id) {
      var g = e.corps, i, s;
      if (id === 'caperouge') cape(e, 0xc81e2a, 0.6, 1.05, 0xffd23a, true);
      else if (id === 'capeetoiles') cape(e, ['galaxie', 0.3], 0.64, 1.12, [0xffd23a, 0.8], true);
      else if (id === 'guitare') { var b = new K.Group(); b.position.set(0, 1.1, 0.27); b.rotation.z = 0.65; g.add(b); Z(0.38, 0.3, 0.08, mat(0xd41e2a), 0, -0.3, 0, b); Z(0.3, 0.2, 0.08, mat(0xd41e2a), 0, -0.08, 0, b); Z(0.2, 0.32, 0.02, mat(0xf4f4f4), 0, -0.22, 0.045, b); Z(0.07, 0.62, 0.05, mat(0x6b4522), 0, 0.32, 0.02, b); Z(0.13, 0.15, 0.05, mat(0x17171f), 0, 0.68, 0.02, b); for (i = -1; i <= 1; i++) Z(0.01, 0.9, 0.01, mat(0xffffff), i * 0.02, 0.2, 0.06, b); tourne(Z(0.06, 0.8, 0.02, mat(0x17171f), 0, 1.14, -0.185, g), 0, 0, -0.75); }
      else if (id === 'skate') { var k = new K.Group(); k.position.set(0, 1.12, 0.26); k.rotation.z = -0.35; g.add(k); Z(0.28, 0.86, 0.05, mat(0x17171f), 0, 0, 0, k); plaque(k, 'flamme', 0.28, 0, 0.05, 0.03, 0.4); [-0.28, 0.32].forEach(function (y) { for (s = -1; s <= 1; s += 2) Z(0.06, 0.09, 0.09, mat(0x3fd05a), s * 0.12, y, 0.07, k); }); tourne(Z(0.06, 0.72, 0.02, mat(0x17171f), 0.02, 1.16, -0.185, g), 0, 0, 0.6); }
      else if (id === 'epees') { for (s = -1; s <= 1; s += 2) { var q = new K.Group(); q.position.set(0, 1.16, 0.24 + (s > 0 ? 0.04 : 0)); q.rotation.z = s * 0.7; g.add(q); Z(0.08, 0.72, 0.04, mat(0xdfe8f0), 0, -0.14, 0, q); Z(0.025, 0.7, 0.05, mat(s > 0 ? 0x2ff0ff : 0xff5a10, s > 0 ? 0x2ff0ff : 0xff4a00, 1.0), 0, -0.14, 0, q); Z(0.24, 0.05, 0.07, mat(0xffc93a, 0xff9a00, 0.4), 0, 0.25, 0, q); Z(0.05, 0.2, 0.05, mat(0x3a2414), 0, 0.37, 0, q); Z(0.07, 0.07, 0.07, mat(0xffc93a, 0xff9a00, 0.4), 0, 0.49, 0, q); } }
      else if (id === 'bouclier') { Z(0.56, 0.5, 0.06, mat(0x1f4fd0), 0, 1.2, 0.23, g); Z(0.4, 0.2, 0.06, mat(0x1f4fd0), 0, 0.9, 0.23, g); Z(0.6, 0.06, 0.08, mat(0xffc93a), 0, 1.43, 0.23, g); for (s = -1; s <= 1; s += 2) Z(0.06, 0.46, 0.08, mat(0xffc93a), s * 0.27, 1.2, 0.23, g); plaque(g, 'dragon', 0.38, 0, 1.17, 0.268, 0.2); }
      else if (id === 'fusee') { for (s = -1; s <= 1; s += 2) { Z(0.18, 0.5, 0.18, mat(0xd8dee6), s * 0.13, 1.16, 0.28, g); Z(0.12, 0.12, 0.12, mat(0xd41e2a), s * 0.13, 1.46, 0.28, g); Z(0.13, 0.09, 0.13, mat(0x3a424e), s * 0.13, 0.87, 0.28, g); Z(0.09, 0.2, 0.09, mat(0xffb020, 0xff7a00, 1.6), s * 0.13, 0.74, 0.28, g).userData.jet = 1; tourne(Z(0.16, 0.22, 0.03, mat(0xd41e2a), s * 0.28, 0.98, 0.28, g), 0, 0, s * 0.5); } Z(0.14, 0.2, 0.1, mat(0x3a424e), 0, 1.16, 0.27, g); Z(0.06, 0.06, 0.03, mat(0x3ff0ff, 0x3ff0ff, 1.3), 0, 1.2, 0.33, g); }
      else if (id === 'ailesdragon') { var v = tissu('ecailles'), m = mat(0x7a1f2a, 0x4a0a10, 0.4); for (s = -1; s <= 1; s += 2) { var a = new K.Group(); a.position.set(s * 0.1, 1.36, 0.22); a.userData.aile = s; g.add(a); tourne(Z(0.62, 0.07, 0.06, v, s * 0.3, 0.14, 0, a), 0, 0, s * 0.45); tourne(Z(0.5, 0.06, 0.05, v, s * 0.76, 0.16, 0, a), 0, 0, s * -0.55); for (i = 0; i < 4; i++) { var h = 0.62 - i * 0.09; tourne(Z(0.2, h, 0.025, m, s * (0.14 + i * 0.2), 0.12 - h / 2 + (i < 3 ? i * 0.06 : 0.06), 0, a), 0, 0, s * 0.1 * i); tourne(Z(0.03, h + 0.06, 0.04, v, s * (0.23 + i * 0.2), 0.12 - h / 2 + (i < 3 ? i * 0.06 : 0.04), 0, a), 0, 0, s * 0.1 * i); } Z(0.06, 0.12, 0.06, mat(0xf2e6c0), s * 0.56, 0.33, 0, a); } }
    }
    // chaussure, semelle (couleur ou [couleur, lumière])
    var CHAUSSURES = { blanches: [0xf6f6f6, 0xd8dee6], rouges: [0xd41e2a, 0xffffff], damier: ['damier', 0xffffff], or: ['or', 0xffffff], neon: [0x17171f, [0x2ff0ff, 1.6]], feu: [['flammes', 0.2], [0xff6a10, 1.3]], lune: [0xe8ecf2, 0xff7a1a], arc: [0xff5fa8, 0xffe03a] };
    function pieds(e, id) {
      var bl = mat(0xffffff), i;
      e.j(function (g, s) {
        for (i = 0; i < 2; i++) Z(0.15, 0.025, 0.03, id === 'blanches' ? mat(0x2f8dff) : id === 'neon' ? mat(0x2ff0ff, 0x2ff0ff, 1.3) : bl, 0, -0.58 - i * 0.05, -0.205, g);
        Z(0.285, 0.07, 0.12, id === 'neon' || id === 'feu' ? mat(0x2a2a34) : bl, 0, -0.7, -0.15, g);
        if (id === 'rouges') { Z(0.28, 0.12, 0.3, mat(0xd41e2a), 0, -0.52, 0, g); Z(0.02, 0.08, 0.08, bl, s * 0.146, -0.52, 0, g); }
        if (id === 'or') { Z(0.28, 0.1, 0.3, tissu('or', 0.1), 0, -0.52, 0, g); Z(0.03, 0.09, 0.14, bl, s * 0.146, -0.62, 0, g); }
        if (id === 'blanches') Z(0.02, 0.05, 0.2, mat(0x2f8dff), s * 0.142, -0.64, -0.02, g);
        if (id === 'neon') { Z(0.28, 0.1, 0.3, mat(0x17171f), 0, -0.52, 0, g); Z(0.02, 0.04, 0.24, mat(0xff3bd0, 0xff3bd0, 1.4), s * 0.142, -0.62, -0.02, g); }
        if (id === 'feu') tourne(Z(0.03, 0.18, 0.2, mat(0xffa020, 0xff7a00, 1.2), s * 0.15, -0.56, 0.12, g), 0.6);
        if (id === 'lune') { Z(0.31, 0.24, 0.34, mat(0xf4f6fa), 0, -0.56, -0.01, g); Z(0.32, 0.04, 0.35, mat(0xff7a1a), 0, -0.56, -0.01, g); }
        if (id === 'arc') [0xff3b3b, 0xffe03a, 0x3fd05a, 0x2f8dff].forEach(function (c, k) { Z(0.02, 0.14, 0.05, mat(c), s * 0.142, -0.63, -0.12 + k * 0.06, g); });
      });
    }

    // une couture : les petites pièces d'une même matière deviennent un seul morceau (le téléphone a beaucoup moins à dessiner)
    var coupons = {};
    function patron(geo, nom) {   // pose le motif bien droit sur chaque face, quelle que soit la taille du bloc
      var k = geo.uuid + nom, n, p, i, x, y, z, a, b, c, v0, h, t = nom === 'flammes' || nom === 'plumes' || nom === 'bandes';
      if (coupons[k]) return coupons[k];
      n = geo.index ? geo.toNonIndexed() : geo.clone(); p = n.attributes.position; n.computeBoundingBox(); v0 = n.boundingBox.min.y; h = t ? n.boundingBox.max.y - v0 : 0.62;
      for (i = 0; i < p.count; i++) {
        a = Math.abs(n.attributes.normal.getX(i)); b = Math.abs(n.attributes.normal.getY(i)); c = Math.abs(n.attributes.normal.getZ(i)); x = p.getX(i); y = p.getY(i); z = p.getZ(i);
        n.attributes.uv.setXY(i, (a > b && a > c ? z : x) / 0.62 + 0.5, b > a && b > c && !t ? z / 0.62 : (y - v0) / (h || 1));
      }
      return (coupons[k] = n);
    }
    function habille(mesh, matiere) {   // change la matière d'un morceau du héros
      if (!mesh.userData.bqGeo) mesh.userData.bqGeo = mesh.geometry;
      var g0 = mesh.userData.bqGeo; mesh.material = matiere; mesh.geometry = matiere.userData.tissu ? patron(g0, matiere.userData.tissu) : g0;
    }
    function coudre(g) {
      var lots = {}, enfants = g.children.slice(), k;
      enfants.forEach(function (x) {
        if (!x.isMesh) { coudre(x); return; }
        g.remove(x); x.updateMatrix();
        var t = x.material.userData.tissu, geo = t ? patron(x.geometry, t).clone() : x.geometry.index ? x.geometry.toNonIndexed() : x.geometry.clone();
        geo.applyMatrix4(x.matrix); (lots[x.material.uuid] = lots[x.material.uuid] || { m: x.material, l: [] }).l.push(geo);
      });
      for (k in lots) {
        var l = lots[k].l, geo = l[0];
        if (l.length > 1) ['position', 'normal', 'uv'].forEach(function (a) {
          var n = 0, o = 0; l.forEach(function (q) { n += q.attributes[a].array.length; });
          var tab = new Float32Array(n), modele = l[0].attributes[a]; l.forEach(function (q) { tab.set(q.attributes[a].array, o); o += q.attributes[a].array.length; });
          lots[k][a] = new modele.constructor(tab, modele.itemSize);
        });
        if (l.length > 1) { ['position', 'normal', 'uv'].forEach(function (a) { geo.setAttribute(a, lots[k][a]); }); geo.clearGroups(); geo.setDrawRange(0, Infinity); }
        geo.boundingSphere = geo.boundingBox = null;
        var r = new K.Mesh(geo, lots[k].m); r.castShadow = !lots[k].m.transparent; r.userData.cousu = true; g.add(r);
      }
      return g;
    }

    return { coupes: COUPES, couture: COUTURE, etoffe: etoffe, atelier: atelier, habille: habille, coudre: coudre, lunettes: lunettes, dos: dos, pieds: pieds, chaussures: CHAUSSURES, mat: mat, decor: decor, cheveux: cheveux, chapeau: chapeau, piece: piece, etal: etal, podium: podium, bolide: bolide };
  }

  /* ==================== LA BOUTIQUE ==================== */
  function Boutique(game, K) {
    K.images = game.textures; this.game = game; this.K = K; this.F = fabrique(K);
    this.s = this.fresh(); this.pret = false; this.ouvert = false; this.t = 0; this.flottants = []; this.photos = {};
    this.base = Object.assign({}, K.Bp.car); window.MCBolide = { v: 1, a: 1 };
    var self = this;
    window.MCArgent = {
      gagner: function (n, raison) { return self.gagner(n, raison); },
      solde: function () { return self.s.or; },
      payer: function (n) { return self.payer(n); },
      exploit: function (id) { if (!self.s.ex[id]) { self.s.ex[id] = 1; } return true; }
    };
  }
  var P = Boutique.prototype;
  P.fresh = function () { return { v: 1, or: 0, total: 0, a: {}, look: { coif: null, teinte: null, chap: null, tenue: null, armure: 'jeu', voiture: null, lun: null, dos: null, pied: null, casque: true }, ex: {}, pris: [], init: false, vuOr: false }; };
  P.serialize = function () { return JSON.parse(JSON.stringify(this.s)); };
  P.deserialize = function (d) {
    var f = this.fresh();
    if (d && d.v === 1) {
      f.or = Math.max(0, +d.or || 0); f.total = Math.max(f.or, +d.total || 0); f.init = !!d.init; f.vuOr = !!d.vuOr;
      if (d.a) for (var k in d.a) if (d.a[k]) f.a[k] = 1;
      if (d.ex) for (var e in d.ex) if (d.ex[e]) f.ex[e] = 1;
      if (Array.isArray(d.pris)) f.pris = d.pris.slice(0, 200);
      if (d.look) for (var l in f.look) if (typeof d.look[l] === 'string') f.look[l] = d.look[l];
      f.look.casque = !(d.look && d.look.casque === false);
    }
    // on ne porte que ce qu'on possède
    var k2 = f.look;
    ['chap', 'coif', 'tenue', 'voiture', 'lun', 'dos', 'pied'].forEach(function (c) { if (k2[c] && !f.a[c + ':' + k2[c]] && !(c === 'coif' && k2[c] === 'court')) k2[c] = null; });
    if (k2.teinte && !(T_TEINTE[k2.teinte] && (!T_TEINTE[k2.teinte][3] || f.a['teinte:' + k2.teinte]))) k2.teinte = null;
    if (k2.armure !== 'aucune' && !f.a['armure:' + k2.armure]) k2.armure = 'jeu';
    // les parties d'avant : une armure cachait les habits et les cheveux choisis, on les montre enfin
    if (d && d.look && d.look.casque === undefined) { if (k2.tenue && k2.armure === 'jeu') k2.armure = 'aucune'; if (k2.coif || k2.teinte) k2.casque = false; }
    this.armVue = undefined; this.armT = this.t + 3;
    this.s = f; this.sigJoueur = null; this.suivi = false; this.affiche();
    if (this.pieces) this.pieces.forEach(function (p, i) { p.m.visible = p.ok && f.pris.indexOf(i) < 0; });
  };

  /* ---------- l'argent ---------- */
  P.dore = function () { return !!this.game.player.armorTier; };
  P.gagner = function (n, raison) {
    n = Math.round(+n || 0); if (!(n > 0)) return this.s.or;
    if (this.dore() && raison !== 'cadeau') n *= OR_PIECES;
    this.s.or += n; this.s.total += n;
    this.plus = (this.plusT > 0 ? this.plus : 0) + n; this.plusT = 1.6;
    this.affiche(true);
    return this.s.or;
  };
  P.payer = function (n) { n = Math.round(+n); if (!(n >= 0) || this.s.or < n) return false; this.s.or -= n; this.affiche(); return true; };
  P.affiche = function (pop) {
    if (!this.elOr) return;
    this.elOrN.textContent = nombre(this.s.or);
    if (pop) { this.elOr.classList.remove('pop'); void this.elOr.offsetWidth; this.elOr.classList.add('pop'); }
    if (this.plusT > 0) { this.elPlus.textContent = '+' + nombre(this.plus) + ' 🪙'; this.elPlus.classList.add('vu'); }
    if (this.elSous) this.elSous.textContent = '🪙 ' + nombre(this.s.or);
  };
  P.possede = function (genre, id) { return !!this.s.a[genre + ':' + id]; };
  P.meilleureArmure = function () { var m = 0, s = this.s; ARMURES.forEach(function (a) { if (s.a['armure:' + a[0]] && a[4] > m) m = a[4]; }); return m; };

  /* ---------- les épreuves de l'Armure Dorée ---------- */
  P.epreuves = function () {
    var I = this.K.I, sw = this.game.secretWorlds, q = I.quest || {}, b = I.bossesDone || new Set(), n = ['boss', 'fulgor', 'gelidor'].filter(function (x) { return b.has(x); }).length;
    var l = [
      { ok: n >= 3, txt: 'Battre les 3 grands boss des îles (' + n + '/3)' },
      { ok: this.s.total >= OR_PIECES_GAGNEES, txt: 'Gagner ' + nombre(OR_PIECES_GAGNEES) + ' pièces en tout (' + nombre(Math.min(this.s.total, OR_PIECES_GAGNEES)) + ')' },
      { ok: !!(q.giants || (sw && sw.s && sw.s.giantsDone)), txt: "Battre les 4 géants de pierre du Palais d'Or" },
      { ok: !!(sw && sw.s && sw.s.dragonDone), txt: 'Battre Flambaros, le Dragon Gardien' }
    ];
    if (window.MCAventures) l.splice(2, 0, { ok: !!this.s.ex.tresor, txt: 'Trouver la grande salle au trésor' });
    return l;
  };

  /* ---------- habiller un personnage ---------- */
  var COIF_DEPART = ['court', 'queue', 'pics', 'couettes'];   // Léo, Maya, Nao, Zoé quand une tenue remplace leur bonnet
  P.habiller = function (m, look, jeu) {
    var K = this.K, F = this.F, u = m.userData, a = look.armure || 'jeu', def = T_ARMURE[a], vu, corps, i, M = u.bqM, mm = u.mats;
    if (u.bqOr0 === undefined) u.bqOr0 = u.goldArmorMat;
    u.goldArmorMat = u.bqOr0;
    if (!M) {   // on repère une seule fois les morceaux du héros
      M = u.bqM = { boot: [], sole: [], glove: [], sac: [] };
      m.traverse(function (x) { if (x.isMesh) ['boot', 'sole', 'glove'].forEach(function (k) { if (x.material === mm[k]) M[k].push(x); }); });
      m.children.forEach(function (x) { if (x.isMesh && x !== u.pack && x !== u.scarfTail && x.position.z > 0.25 && x.position.y > 0.9) M.sac.push(x); });
    }
    function met(l, c) { (Array.isArray(l) ? l : [l]).forEach(function (x) { F.habille(x, c); }); }
    // tout ce qu'on avait ajouté s'en va
    (u.bqPieces || []).forEach(function (g) { if (g.parent) g.parent.remove(g); g.traverse(function (x) { if (x.userData.cousu) x.geometry.dispose(); }); });
    u.bqPieces = []; u.bqFlots = [];
    function ajoute(parent) { var g = new K.Group(); parent.add(g); u.bqPieces.push(g); return g; }
    [u.body, u.vest].concat(u.armMeshes, u.legMeshes).forEach(function (x) { if (x.userData.bqGeo) x.geometry = x.userData.bqGeo; });

    if (def) {
      K.Zi(m, true); vu = true;
      corps = F.mat(def[5], def[6], def[7]); var bord = F.mat(new K.Couleur(def[5]).multiplyScalar(0.62).getHex(), def[6], def[7] * 0.6), lueur = F.mat(def[8], def[8], 2);
      u.body.material = u.vest.material = u.helmet.material = corps;
      u.armMeshes.forEach(function (x) { x.material = corps; }); u.legMeshes.forEach(function (x) { x.material = corps; });
      u.pads.forEach(function (x, j) { x.material = j < 2 ? bord : lueur; });
      u.hTrim.material = bord; u.hVisor.material = u.chestGlow.material = u.chestGlow2.material = lueur;
    } else if (a === 'aucune' || !jeu) { K.Zi(m, false); vu = false; }
    else { K.Zi(m, jeu); vu = true; if (u.hTrim.material !== u.goldMat) u.hTrim.material = u.goldMat; }

    var secret = a === 'jeu' ? u.secretArmor || [] : [], heaume = secret.length > 0 && u.secretKind === 'knight',
      te = !vu && !heaume && look.tenue && T_TENUE[look.tenue] ? look.tenue : null, coupe = te ? F.coupes[te] : null,
      chap = look.chap && T_CHAP[look.chap] ? look.chap : null, coif = look.coif && T_COIF[look.coif] ? look.coif : null, teinte = look.teinte && T_TEINTE[look.teinte] ? T_TEINTE[look.teinte][2] : null,
      lun = look.lun && T_LUN[look.lun] ? look.lun : null, dos = look.dos && T_DOS[look.dos] ? look.dos : null, pied = look.pied && T_PIED[look.pied] ? look.pied : null,
      chevalier = heaume && !chap && look.casque !== false,   // le heaume du chevalier couvre toute la tête
      casque = vu && !chap && look.casque !== false, coiffe = !!te && !chap && look.casque !== false && te in COIFFES,
      e = F.atelier({ corps: ajoute(m), tete: coiffe ? ajoute(u.head) : null, bG: ajoute(u.armL), bD: ajoute(u.armR), jG: ajoute(u.legL), jD: ajoute(u.legR), peau: mm.skin, pied: pied, sansDos: !!dos, nez: !!lun });

    // les ailes magiques du jeu laissent la place à ce qu'on a choisi de porter dans le dos
    if (u.wings) u.wings.scale.setScalar(dos ? 0.001 : 1);
    if (heaume) { u.deco.visible = false; u.decoLimbs.forEach(function (x) { x.visible = false; }); }
    // les habits
    if (te) {
      met(u.body, F.etoffe(coupe.v)); met(u.vest, F.etoffe(coupe.g || coupe.v)); met(u.armMeshes, F.etoffe(coupe.m)); met(u.legMeshes, F.etoffe(coupe.p));
      u.deco.visible = false; u.decoLimbs.forEach(function (x) { x.visible = false; });
      K.vn(function () { F.couture[te](e); });
      // ce qu'on porte dans le dos prend la place de ce que la tenue y avait mis
      if (dos) e.corps.children.slice().forEach(function (x) { if (x.position.z > 0.2 || x.userData.flotte || (x.userData.queue && /^cape/.test(dos))) e.corps.remove(x); });
    }
    met(M.boot, pied ? F.etoffe(F.chaussures[pied][0]) : te ? F.etoffe(coupe.b) : mm.boot); met(M.sole, pied ? F.etoffe(F.chaussures[pied][1]) : te ? F.etoffe(coupe.s) : mm.sole);
    met(M.glove, te ? (coupe.h ? F.etoffe(coupe.h) : mm.skin) : mm.glove);
    u.scarf.visible = u.scarfTail.visible = !te; if (dos) u.scarfTail.visible = false;
    u.pack.material = te && coupe.sac ? F.mat(coupe.sac) : mm.pack; u.pack.visible = !dos && (!te || !!coupe.sac) && a !== 'ombre';
    M.sac.forEach(function (x) { x.visible = u.pack.visible && !te; });
    if (def) {
      K.vn(function () { var t = ajoute(u.head); F.decor(def[0], e.corps, t); if (!casque) u.head.remove(t); });
      if (dos) e.corps.children.slice().forEach(function (x) { if (x.position.z > 0.35) e.corps.remove(x); });
    }
    if (dos || pied) K.vn(function () { if (dos) F.dos(e, dos); if (pied) F.pieds(e, pied); });
    // le jeu remet l'armure dorée tant que le corps n'a pas sa matière : on lui dit que c'est déjà fait
    if (jeu === 'gold' && a !== 'jeu') u.goldArmorMat = u.body.material;

    // la tête
    (u.secretArmor || []).forEach(function (x) { x.visible = a === 'jeu' && (x.parent !== u.head || (!chap && look.casque !== false)); });
    var perso = !casque && !chevalier && (chap || coif || teinte != null || te || lun);
    ['helmet', 'hVisor', 'hTrim'].forEach(function (k) { u[k].visible = casque; });
    u.cap.visible = !casque && !chevalier && !(chap || coif || teinte != null || te); u.visor.visible = u.cap.visible && !lun;
    if (perso) {
      var t = ajoute(u.head), style = coif || COIF_DEPART[u.variant || 0];
      if (chap && chap !== 'audio' || coiffe && COIFFES[te]) { if (style === 'pics' || style === 'crete' || style === 'boule' || !coif && chap) style = coif === 'chauve' ? 'chauve' : 'court'; }
      if (style === 'boule' && (coiffe || chap)) style = 'court';   // sinon elle avalerait la couronne ou les cornes
      if (coiffe && COIFFES[te] === 2) style = 'chauve';
      K.vn(function () {
        if (!u.cap.visible) F.cheveux(t, style, teinte != null ? teinte : mm.hair.color.getHex());
        if (chap) F.chapeau(t, chap); if (lun) F.lunettes(t, lun, !!(chap || coiffe));
      });
    }
    // l'auréole de l'Armure Dorée
    if (jeu === 'gold' && a === 'jeu') {
      var au = ajoute(m), om = F.mat(0xffe066, 0xffc93a, 2.2);
      K.vn(function () { for (i = 0; i < 8; i++) { var an = i / 8 * Math.PI * 2; K.Z(0.07, 0.07, 0.07, om, Math.cos(an) * 0.62, 0, Math.sin(an) * 0.62, au); } });
      au.position.y = 1.15; u.bqAura = au;
    } else u.bqAura = null;
    u.bqPieces.forEach(function (g) { F.coudre(g); g.traverse(function (x) { var d = x.userData; if (d.flotte || d.queue || d.aile) u.bqFlots.push(x); if (d.flotte) x.rotation.x = -0.12; }); });
    if (this.flottants.indexOf(m) < 0 && u.bqFlots.length) this.flottants.push(m);
    u.bqCorps = u.body.material; u.bqCasque = casque;
  };
  // capes, queue et ailes : elles bougent, et volent plus fort quand on court
  P.flotter = function (m, dt, vite) {
    var t = this.t, l = m.userData.bqFlots || [];
    l.forEach(function (x) {
      var d = x.userData;
      if (d.flotte) x.rotation.x = -0.12 - Math.min(0.95, vite * 0.085) * Math.min(1.2, d.flotte) - Math.sin(t * (3 + vite)) * (0.03 + Math.min(0.08, vite * 0.012));
      else if (d.queue) x.rotation.y = Math.sin(t * (2.2 + vite * 0.5)) * 0.35;
      else if (d.aile) x.rotation.y = d.aile * (-0.35 + Math.sin(t * (1.8 + vite * 0.6)) * 0.22);
    });
  };
  P.jeuArmure = function () { var p = this.game.player; return p.armorTier ? 'gold' : p.armor >= 4; };
  P.signature = function () { var l = this.s.look, u = this.game.player.model.userData; return [l.coif, l.teinte, l.chap, l.tenue, l.armure, l.lun, l.dos, l.pied, l.casque, this.jeuArmure(), u.secretKind, (u.secretArmor || []).length].join('|'); };
  P.verifier = function () {
    var m = this.game.player.model, u = m.userData, l = this.s.look, j = this.jeuArmure(), rang = j === 'gold' ? 2 : j || u.secretKind === 'knight' ? 1 : 0;
    // une nouvelle armure gagnée en jouant : on la montre une fois, même si on portait une tenue
    if (this.t < (this.armT || 0) || this.armVue === undefined) this.armVue = rang;   // au début on regarde seulement ce qu'on avait déjà
    else if (rang > this.armVue) {
      this.armVue = rang;
      if (l.armure === 'aucune' || l.armure === 'jeu') l.casque = true;
      if (l.armure === 'aucune') { l.armure = 'jeu'; if (l.tenue) this.K.toast('🛡️ Tu portes ta nouvelle armure ! ' + (this.game.touch ? 'Touche 🪙' : 'Appuie sur T') + ' pour remettre ta tenue', '#ffd34d'); }
    }
    var sig = this.signature();
    if (this.modele !== m || this.sigJoueur !== sig || u.body.material !== u.bqCorps || u.helmet.visible !== u.bqCasque) {
      this.habiller(m, l, j); this.modele = m; this.sigJoueur = sig;
    }
  };
  // est-ce qu'une armure cache les habits en ce moment ?
  P.enArmure = function (look) { return !!T_ARMURE[look.armure] || look.armure !== 'aucune' && (!!this.jeuArmure() || this.game.player.model.userData.secretKind === 'knight'); };
  // LA règle : ce qu'on vient de choisir se voit toujours. On écarte donc ce qui le cacherait.
  P.mettre = function (look, cas, id) {
    look[cas] = id;
    if (cas === 'tenue') { look.armure = 'aucune'; look.casque = true; if (id in COIFFES) look.chap = null; }
    else if (cas === 'armure') { if (this.enArmure(look)) { look.casque = true; look.chap = null; } }
    else if (cas === 'casque') { if (id) look.chap = null; }
    else if (cas === 'coif' || cas === 'teinte') { if (cas === 'coif') look.chap = null; else if (look.coif === 'chauve') look.coif = null; if (this.enArmure(look) || COIFFES[look.tenue] || look.coif === 'boule' && look.tenue in COIFFES) look.casque = false; }
    else if (cas === 'lun' || cas === 'chap') { if (this.enArmure(look) || cas === 'lun' && COIFFES[look.tenue] === 2) look.casque = false; }
    return look;
  };
  P.seVoit = function (look, cas) {
    var arm = this.enArmure(look), tete = look.casque !== false && !look.chap;
    if (cas === 'tenue') return !arm;
    if (cas === 'teinte' && look.coif === 'chauve') return false;
    if (cas === 'coif' && (look.chap || !arm && tete && look.tenue in COIFFES) && (look.coif === 'boule' || (look.coif === 'pics' || look.coif === 'crete') && look.chap !== 'audio' && (look.chap || COIFFES[look.tenue]))) return false;
    if (cas === 'coif' || cas === 'teinte') return !(arm && tete) && !(!arm && tete && COIFFES[look.tenue] === 2);
    if (cas === 'lun') return !(arm && tete);
    return true;
  };

  /* ---------- mise en place ---------- */
  P.sol = function (x, z, y) { var t = this.game.world.topAt(x, z, y + 5, y - 6); return t < 0 ? null : t + 1; };
  P.place = function (pris) {
    // un endroit plat et dégagé près du départ
    var g = this.game, sp = g.meta.spawn, w = g.world, herbe = this.K.blocs && this.K.blocs.GRASS, evite = [[-12, 16, 9], [sp.x, sp.z, 4]].concat(pris), r, k, i, j;
    (g.meta.cars || []).slice(0, 1).forEach(function (c) { evite.push([c.x, c.z, 5]); });
    if (g.meta.plane) evite.push([g.meta.plane.x, g.meta.plane.z, 9]);
    for (r = 7; r <= 40; r += 2.5) for (k = 0; k < 16; k++) {
      var an = k / 16 * Math.PI * 2 + r, x = Math.floor(sp.x + Math.cos(an) * r) + 0.5, z = Math.floor(sp.z + Math.sin(an) * r) + 0.5, y = this.sol(x, z, sp.y), ok = y != null && Math.abs(y - sp.y) <= 2;
      for (i = 0; ok && i < evite.length; i++) if (Math.hypot(x - evite[i][0], z - evite[i][1]) < evite[i][2]) ok = false;
      var bord = 0;
      for (i = -3; ok && i <= 3; i++) for (j = -3; ok && j <= 3; j++) {
        if (w.topAt(x + i, z + j, y + 9, y - 4) + 1 === y && (herbe == null || w.get(Math.floor(x + i), y - 1, Math.floor(z + j)) === herbe)) continue;
        if (Math.abs(i) < 3 && Math.abs(j) < 3 || ++bord > 4) ok = false;   // le milieu doit être plat, le bord presque
      }
      if (ok) return { x: x, y: y, z: z };
    }
    return null;
  };
  P.init = function () {
    var self = this, g = this.game, K = this.K, F = this.F, pl = g.player, I = K.I;
    this.pret = true; this.root = new K.Group(); g.scene.add(this.root);
    // protection : on garde toujours la meilleure
    var avant = pl.armorReduction.bind(pl);
    pl.armorReduction = function () { return Math.max(avant(), self.meilleureArmure(), pl.armorTier ? OR_PROTECTION : 0); };
    // l'Armure Dorée ne se laisse prendre qu'après les épreuves
    var sw = g.secretWorlds;
    if (sw && sw.takeDiamondArmor) {
      var prendre = sw.takeDiamondArmor.bind(sw);
      sw.takeDiamondArmor = function () {
        var reste = self.epreuves().filter(function (e) { return !e.ok; });
        if (reste.length && !(g.debug && g.debug.unlockAll)) {
          K.popup({ title: "L'ARMURE DORÉE EST SCELLÉE", text: '🔒 Encore ' + reste.length + (reste.length > 1 ? ' épreuves' : ' épreuve') + ' : ' + reste[0].txt, sub: 'Ouvre ta tenue (le bouton 🪙), onglet Armures, pour voir toutes les épreuves', color: '#ffd34d', legendary: true });
          if (g.audio) g.audio.play('click');
          return;
        }
        prendre(); self.s.vuOr = true;
        g.later(5, function () { K.popup({ title: "L'ARMURE DORÉE LÉGENDAIRE !", text: '✨ 80 % de dégâts en moins, ta vie remonte toute seule', sub: 'Et toutes les pièces que tu gagnes comptent double !', color: '#ffd34d', legendary: true }); });
      };
    }
    // les gains
    K.on('mission:done', function () { self.gagner(GAINS.mission, 'mission'); });
    K.on('medal:won', function () { self.gagner(GAINS.medaille, 'medaille'); });
    K.on('boss:dead', function () { self.gagner(GAINS.boss, 'boss'); });
    K.on('miniboss:dead', function () { self.gagner(GAINS.miniboss, 'miniboss'); });
    K.on('quiz:correct', function () { self.gagner(GAINS.calcul, 'calcul'); });
    K.on('secret:key', function () { self.gagner(GAINS.cle, 'cle'); });
    K.on('secret:chest', function (d) { var k = 'coffre:' + (d && d.id); if (self.s.ex[k]) return; self.s.ex[k] = 1; self.gagner(GAINS.coffre, 'coffre'); });
    K.on('sky:done', function () { self.gagner(GAINS.ciel, 'ciel'); });
    K.on('defense:wave', function (d) { if (d && d.win) self.gagner(GAINS.vague, 'vague'); });
    this.dom();
    // l'étal de Pépite et le garage de Turbo
    var e1 = this.place([]), e2 = e1 ? this.place([[e1.x, e1.z, 9]]) : null;
    this.gens = [];
    function vendeur(nom, ico, hero, look, pos, dx, dz, mode) {
      var m = K.hero(g.textures, hero); self.habiller(m, look, false);
      m.position.set(pos.x + dx, pos.y, pos.z + dz); self.root.add(m);
      var et = K.label(ico + ' ' + nom, '#ffe066', 0.9); et.position.set(pos.x, pos.y + 3.6, pos.z); self.root.add(et);
      self.gens.push({ nom: nom, ico: ico, m: m, mode: mode, x: pos.x + dx, y: pos.y, z: pos.z + dz });
    }
    var sp = g.meta.spawn;
    if (e1) {
      var et1 = F.etal(0xd41e2a, 0xffffff), yaw1 = Math.atan2(-(sp.x - e1.x), -(sp.z - e1.z));
      et1.position.set(e1.x, e1.y, e1.z); et1.rotation.y = yaw1; et1.traverse(function (x) { if (x.isMesh) x.castShadow = true; }); this.root.add(et1);
      vendeur('Boutique de Pépite', '🛍️', 1, { chap: 'hautdeforme', tenue: 'royal', armure: 'aucune' }, e1, Math.sin(yaw1) * 0.9, Math.cos(yaw1) * 0.9, 'boutique');
      this.gens[0].m.rotation.y = yaw1; this.etal = e1;
    }
    if (e2) {
      var po = F.podium(); po.position.set(e2.x, e2.y, e2.z); this.root.add(po);
      this.vitrine = F.bolide(VOITURES[2]); this.vitrine.scale.setScalar(0.72); this.vitrine.position.set(e2.x, e2.y + 0.24, e2.z); this.root.add(this.vitrine);
      this.vitrine.traverse(function (x) { if (x.isMesh) x.castShadow = true; });
      var yaw2 = Math.atan2(-(sp.x - e2.x), -(sp.z - e2.z));
      vendeur('Garage de Turbo', '🏎️', 2, { chap: 'casquette', tenue: 'pompier', armure: 'aucune' }, e2, -Math.sin(yaw2) * 3.4, -Math.cos(yaw2) * 3.4, 'garage');
      this.gens[this.gens.length - 1].m.rotation.y = yaw2;
    }
    // quelques pièces faciles autour du départ, pour apprendre
    this.pieces = [];
    for (var i = 0; i < 22; i++) {
      var an = i * 2.39996, r = 6 + i * 0.95, x = Math.floor(sp.x + Math.cos(an) * r) + 0.5, z = Math.floor(sp.z + Math.sin(an) * r) + 0.5, y = this.sol(x, z, sp.y);
      if (y == null || Math.abs(y - sp.y) > 4) y = null;
      var m = F.piece(); m.position.set(x, (y == null ? sp.y : y) + 0.9, z); m.visible = y != null && this.s.pris.indexOf(i) < 0; this.root.add(m);
      this.pieces.push({ m: m, ok: y != null });
    }
  };

  /* ---------- l'affichage ---------- */
  P.dom = function () {
    var self = this, hud = document.getElementById('hud'), st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    function el(balise, id, html, parent) { var e = document.createElement(balise); if (id) e.id = id; e.innerHTML = html; parent.appendChild(e); return e; }
    this.elOr = el('div', 'bq-or', '🪙 <span>0</span> <kbd>T</kbd>', hud); this.elOrN = this.elOr.querySelector('span'); this.elOr.title = 'Ma tenue (T)';
    this.elPlus = el('div', 'bq-plus', '', hud);
    this.elAuto = el('div', 'bq-auto', '<kbd>K</kbd> 🏎️ Ma voiture', hud); this.elAuto.className = 'cache';
    function toucher(e, f) { e.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); f(); }); e.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); }); e.addEventListener('touchstart', function (ev) { ev.stopPropagation(); }, { passive: true }); }
    toucher(this.elOr, function () { self.ouvrir('vestiaire'); });
    toucher(this.elAuto, function () { self.appeler(); });
    var b = this.el = el('div', 'bq', '<div class="boite"><div class="gauche"><canvas></canvas><div class="fiche"></div></div><div class="droite"><div class="haut"><h2></h2><span class="sous"></span><button class="x" aria-label="Fermer">✕</button></div><p class="dit"></p><div class="onglets"></div><div class="liste"></div></div></div>', document.body);
    b.className = 'cache';
    this.elSous = b.querySelector('.sous'); this.elListe = b.querySelector('.liste'); this.elFiche = b.querySelector('.fiche'); this.elOnglets = b.querySelector('.onglets'); this.elTitre = b.querySelector('h2'); this.elDit = b.querySelector('.dit'); this.toile = b.querySelector('canvas');
    b.querySelector('.x').addEventListener('click', function () { self.fermer(); });
    b.addEventListener('click', function (ev) { if (ev.target === b) self.fermer(); });
    ['pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach(function (n) { b.addEventListener(n, function (ev) { ev.stopPropagation(); }, { passive: true }); });
    window.addEventListener('keydown', function (ev) {
      if (self.ouvert) { if (ev.code === 'Escape' || ev.code === 'KeyT' || ev.code === 'KeyE') { ev.preventDefault(); ev.stopImmediatePropagation(); self.fermer(); } else ev.stopImmediatePropagation(); return; }
      if (self.K.I.mode !== 'playing' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
      if (ev.code === 'KeyT') self.ouvrir('vestiaire'); else if (ev.code === 'KeyK') self.appeler();
    }, true);
    this.affiche();
  };

  var ONGLETS = [['tenue', '👕 Tenues'], ['acc', '😎 Accessoires'], ['chap', '🎩 Chapeaux'], ['coif', '💇 Coiffures'], ['armure', '🛡️ Armures'], ['voiture', '🏎️ Voitures']];
  P.ouvrir = function (mode) {
    var g = this.game, I = this.K.I, self = this;
    if (this.ouvert || I.mode !== 'playing' || !this.pret) return;
    this.ouvert = true; this.mode = mode; this.achat = mode !== 'vestiaire';
    I.mode = 'paused'; if (g.input.unlock) g.input.unlock(); if (g.audio && g.audio.setEngine) g.audio.setEngine(null);
    this.essai = Object.assign({}, this.s.look); this.choix = null;
    this.elTitre.textContent = mode === 'garage' ? '🏎️ Le garage de Turbo' : mode === 'boutique' ? '🛍️ La boutique de Pépite' : '👕 Ma tenue';
    this.elDit.textContent = mode === 'garage' ? 'Turbo : « Choisis ton bolide ! Tu peux l\'appeler partout avec ' + (g.touch ? 'le bouton Ma voiture' : 'la touche K') + '. »'
      : mode === 'boutique' ? 'Pépite : « Bienvenue ! Touche un article pour l\'essayer, il ne coûte rien de regarder. »'
        : 'Change de tenue quand tu veux. Pour acheter, va voir Pépite et Turbo près du départ.';
    this.elOnglets.innerHTML = '';
    ONGLETS.forEach(function (o) {
      if (mode === 'garage' && o[0] !== 'voiture') return; if (mode === 'boutique' && o[0] === 'voiture') return;
      var b = document.createElement('button'); var esp = o[1].indexOf(' '), ico = document.createElement('span'); ico.textContent = o[1].slice(0, esp + 1); b.appendChild(ico); b.appendChild(document.createTextNode(o[1].slice(esp + 1))); b.dataset.o = o[0]; b.addEventListener('click', function () { self.onglet(o[0]); if (g.audio) g.audio.play('click'); }); self.elOnglets.appendChild(b);
    });
    this.el.classList.remove('cache'); this.affiche();
    this.onglet(mode === 'garage' ? 'voiture' : 'tenue');
  };
  P.fermer = function () {
    if (!this.ouvert) return;
    this.ouvert = false; this.el.classList.add('cache'); this.sigJoueur = null;
    if (this.K.I.mode === 'paused') this.game.resume();
    this.game.saver && this.game.saver.save && this.game.saver.save();
  };
  P.onglet = function (o) {
    this.o = o; this.choix = null; this.essai = Object.assign({}, this.s.look); this.cadre = null; this.elListe.scrollTop = 0;
    // chaque onglet montre ce qu'on vient y regarder (sans rien changer tant qu'on n'a pas choisi)
    if (o === 'tenue' || o === 'coif') this.mettre(this.essai, o, this.essai[o]);
    Array.prototype.forEach.call(this.elOnglets.children, function (b) { b.classList.toggle('on', b.dataset.o === o); });
    this.liste(); this.fiche(); if (this.ouvert) this.apercu();
  };
  // une ligne de la liste : genre, id, nom, icône, prix, case de la tenue
  P.articles = function () {
    var o = this.o, l = [], p = this.game.player, self = this;
    function tous(genre, liste, cas, titre) { if (titre) l.push({ titre: titre }); liste.forEach(function (x) { l.push({ g: genre, id: x[0], nom: x[1], ico: genre === 'teinte' ? null : x[2], rond: genre === 'teinte' ? x[2] : null, prix: genre === 'teinte' ? x[3] : x[3], cas: cas, def: x }); }); }
    if (o === 'chap') { l.push({ g: 'chap', id: null, nom: 'Sans chapeau', ico: '🚫', prix: 0, cas: 'chap' }); tous('chap', CHAPEAUX, 'chap'); }
    else if (o === 'coif') { l.push({ g: 'coif', id: null, nom: 'Ma coiffure de départ', ico: '🙂', prix: 0, cas: 'coif' }); tous('coif', COIFFURES, 'coif'); l.push({ titre: 'La couleur des cheveux' }); l.push({ g: 'teinte', id: null, nom: 'Ma couleur de départ', ico: '🙂', prix: 0, cas: 'teinte' }); tous('teinte', TEINTES, 'teinte'); }
    else if (o === 'acc') {
      l.push({ titre: '😎 Sur le visage' }); l.push({ g: 'lun', id: null, nom: 'Rien', ico: '🚫', prix: 0, cas: 'lun' }); tous('lun', LUNETTES, 'lun');
      l.push({ titre: '🎒 Dans le dos' }); l.push({ g: 'dos', id: null, nom: 'Mon sac de départ', ico: '🎒', prix: 0, cas: 'dos' }); tous('dos', DOS, 'dos');
      l.push({ titre: '👟 Aux pieds' }); l.push({ g: 'pied', id: null, nom: 'Mes chaussures de départ', ico: '🥾', prix: 0, cas: 'pied' }); tous('pied', PIEDS, 'pied');
    } else if (o === 'tenue') { l.push({ g: 'tenue', id: null, nom: 'Mes habits de départ', ico: '🙂', prix: 0, cas: 'tenue' }); tous('tenue', TENUES.filter(function (x) { return !x[4] || self.possede('tenue', x[0]); }), 'tenue'); }
    else if (o === 'armure') {
      l.push({ or: true });
      l.push({ g: 'armure', id: 'jeu', nom: (p.armorTier || p.armor >= 4) ? "L'armure gagnée dans le jeu" : 'Sans armure spéciale', ico: p.armorTier ? '🌟' : '🛡️', prix: 0, cas: 'armure' });
      l.push({ g: 'armure', id: 'aucune', nom: 'Montrer mes habits', ico: '👕', prix: 0, cas: 'armure' });
      tous('armure', ARMURES, 'armure');
      if (this.enArmure(this.s.look)) { l.push({ titre: 'Le casque' }); l.push({ g: 'casque', id: true, nom: 'Casque mis', ico: '🪖', prix: 0, cas: 'casque' }); l.push({ g: 'casque', id: false, nom: 'Casque enlevé', ico: '🙂', prix: 0, cas: 'casque' }); }
    } else { l.push({ g: 'voiture', id: null, nom: 'Le buggy du jeu', ico: '🚙', prix: 0, cas: 'voiture' }); tous('voiture', VOITURES, 'voiture'); }
    return l;
  };
  P.aMoi = function (a) { return !a.prix || a.id == null || this.possede(a.g, a.id); };
  P.liste = function () {
    var self = this, L = this.elListe, look = this.s.look; L.innerHTML = '';
    this.articles().forEach(function (a) {
      if (a.titre) { var h = document.createElement('h3'); h.textContent = a.titre; L.appendChild(h); return; }
      if (a.or) { L.appendChild(self.carteOr()); return; }
      var c = document.createElement('div'), mien = self.aMoi(a), mis = (look[a.cas] || null) === (a.id || null) && self.seVoit(look, a.cas);
      if (a.cas === 'casque' && look.chap) mis = !a.id;
      c.className = 'carte' + (mien ? ' a' : '') + (mis ? ' mis' : '') + (self.choix && self.choix.g === a.g && self.choix.id === a.id ? ' sel' : '');
      c.innerHTML = (a.rond != null ? '<span class="rond" style="background:#' + ('00000' + a.rond.toString(16)).slice(-6) + '"></span>' : '<i>' + a.ico + '</i>') + '<span></span><em></em>';
      self.photo(a, c.firstChild);
      c.children[1].textContent = a.g === 'voiture' && a.id ? a.nom.charAt(0).toUpperCase() + a.nom.slice(1) : a.nom;
      c.lastChild.textContent = mien ? (mis ? (a.g === 'voiture' ? 'Ma voiture' : a.g === 'teinte' ? 'Choisie' : 'Sur toi') : (a.prix ? 'À toi' : 'Gratuit')) : '🪙 ' + nombre(a.prix);
      c.addEventListener('click', function () { self.choisir(a); });
      L.appendChild(c);
    });
  };
  P.carteOr = function () {
    var c = document.createElement('div'), p = this.game.player, e = this.epreuves();
    c.className = 'carte or';
    c.innerHTML = '<i>🌟</i><div><b></b><span></span><ul></ul></div>';
    c.querySelector('b').textContent = "L'Armure Dorée Légendaire";
    if (p.armorTier) c.querySelector('span').textContent = "Elle est à toi ! 80 % de dégâts en moins, ta vie remonte toute seule et tes pièces comptent double.";
    else {
      c.querySelector('span').textContent = "Elle ne s'achète pas : il faut la mériter. Elle attend au Palais d'Or, derrière la Grille Dorée du lac.";
      e.forEach(function (x) { var li = document.createElement('li'); li.textContent = (x.ok ? '✅ ' : '⬜ ') + x.txt; c.querySelector('ul').appendChild(li); });
    }
    return c;
  };
  P.choisir = function (a) {
    var g = this.game;
    this.choix = a; this.cadre = null; this.essai = this.mettre(Object.assign({}, this.s.look), a.cas, a.id);
    if (this.aMoi(a)) { this.mettre(this.s.look, a.cas, a.id); if (a.cas === 'voiture') this.changerVoiture(); if (g.audio) g.audio.play('pickup'); }
    else if (g.audio) g.audio.play('click');
    this.liste(); this.fiche(); this.apercu();
  };
  P.fiche = function () {
    var self = this, a = this.choix, f = this.elFiche, g = this.game; f.innerHTML = '';
    if (!a) { f.textContent = this.o === 'voiture' ? 'Touche une voiture pour la regarder.' : this.achat ? 'Touche un article pour le voir sur toi.' : 'Touche un article pour le mettre.'; return; }
    var b = document.createElement('b'); b.textContent = a.g === 'voiture' && a.id ? a.nom.charAt(0).toUpperCase() + a.nom.slice(1) : a.nom; f.appendChild(b);
    var d = document.createElement('div');
    if (a.g === 'armure' && a.def) d.textContent = 'Les monstres font ' + Math.round(a.def[4] * 100) + ' % de dégâts en moins';
    else if (a.g === 'armure') d.textContent = a.id === 'jeu' ? 'Tu gardes toujours ta meilleure protection' : 'Ta protection reste la même, on voit juste tes habits';
    else if (a.g === 'tenue' && (this.jeuArmure() || this.meilleureArmure())) d.textContent = 'On voit ta tenue, et ton armure te protège toujours';
    else if (a.g === 'casque') d.textContent = a.id ? 'Ton armure est complète' : 'On voit ton visage et tes cheveux';
    else if ((a.g === 'coif' || a.g === 'teinte' || a.g === 'lun') && this.enArmure(this.essai)) d.textContent = 'Casque enlevé pour bien voir ta tête';
    else if (a.g === 'voiture' && a.def) d.textContent = a.def[10] + ' (vitesse +' + Math.round((a.def[4] - 1) * 100) + ' %)';
    f.appendChild(d);
    var bt = document.createElement('button');
    if (this.aMoi(a)) {
      if (a.g === 'voiture' && a.id) { bt.textContent = '🏎️ Appeler ma voiture'; bt.className = 'gris'; bt.addEventListener('click', function () { self.fermer(); self.appeler(); }); }
      else { bt.textContent = a.g === 'voiture' ? '✓ Ma voiture' : a.g === 'teinte' ? '✓ Choisie' : '✓ Sur toi'; bt.className = 'non'; }
    } else if (!this.achat) { bt.textContent = '🪙 ' + nombre(a.prix) + ' chez ' + (a.g === 'voiture' ? 'Turbo' : 'Pépite'); bt.className = 'non'; }
    else if (this.s.or < a.prix) { bt.textContent = 'Il te manque ' + nombre(a.prix - this.s.or) + ' 🪙'; bt.className = 'non'; }
    else {
      bt.textContent = 'Acheter 🪙 ' + nombre(a.prix);
      bt.addEventListener('click', function () {
        if (self.possede(a.g, a.id) || !self.payer(a.prix)) return;
        self.s.a[a.g + ':' + a.id] = 1; self.mettre(self.s.look, a.cas, a.id);
        if (g.audio) { g.audio.play('coin'); g.audio.play('weapon'); }
        if (a.cas === 'voiture') self.changerVoiture();
        self.liste(); self.fiche(); self.apercu();
        self.elDit.textContent = (a.g === 'voiture' ? 'Turbo : « C\'est ta voiture ! Tu peux l\'appeler avec ' + (g.touch ? 'le bouton Ma voiture' : 'la touche K') + '. »' : 'Pépite : « Ça te va super bien ! »');
      });
    }
    f.appendChild(bt);
  };
  // l'aperçu en 3D
  P.apercu = function () {
    var K = this.K, self = this, g = this.game;
    try {
      if (!this.rendu) {
        var r = this.rendu = new K.Rendu({ canvas: this.toile, alpha: true, antialias: true });
        r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setClearColor(0, 0); r.outputColorSpace = K.SRGB;
        this.scene = new K.Scene(); this.scene.add(new K.Hemi(0xffffff, 0x8899aa, 2));
        var d = new K.Soleil(0xffffff, 2.2); d.position.set(-2, 4, -3); this.scene.add(d);
        this.cam = new K.Cam(30, 1, 0.1, 60);
      }
      if (this.objet) this.ranger(this.objet);
      var v = this.o === 'voiture', id = this.essai.voiture;
      if (v) this.objet = id && T_VOITURE[id] ? this.F.bolide(T_VOITURE[id]) : K.buggy();
      else this.objet = this.mannequin(this.essai, this.jeuArmure());
      this.scene.add(this.objet); this.vueAuto = v;
      // on tourne vers ce qu'il faut regarder : le dos pour une cape, de plus près pour la tête
      var g1 = this.choix ? this.choix.g : this.o, cadre = v ? 'auto' : g1 === 'chap' || g1 === 'coif' || g1 === 'teinte' || g1 === 'lun' ? 'tete' : g1 === 'pied' ? 'pieds' : g1 === 'dos' ? 'dos' : 'tout';
      if (this.cadre !== cadre) { this.cadre = cadre; this.angle = cadre === 'dos' ? Math.PI - 0.5 : cadre === 'auto' ? this.angle || 0 : -0.35; this.elan = 0; }
      if (!this.boucle) {
        this.toile.addEventListener('pointerdown', function (ev) { self.doigt = ev.clientX; self.toile.setPointerCapture && self.toile.setPointerCapture(ev.pointerId); });
        this.toile.addEventListener('pointermove', function (ev) { if (self.doigt == null) return; self.angle += (ev.clientX - self.doigt) * 0.012; self.doigt = ev.clientX; self.attente = 2.5; });
        ['pointerup', 'pointercancel'].forEach(function (n) { self.toile.addEventListener(n, function () { self.doigt = null; }); });
        this.boucle = function (ms) {
          if (!self.ouvert) { self.anim = 0; self.quand = 0; return; }
          if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();   // la souris doit toujours être libre dans la boutique
          var c = self.toile, w = c.clientWidth | 0, h = c.clientHeight | 0, dt = Math.min(0.05, (ms - (self.quand || ms)) / 1000); self.quand = ms;
          if (w > 0 && h > 0) {
            if (self.tw !== w || self.th !== h) { self.rendu.setSize(w, h, false); self.tw = w; self.th = h; }
            self.photographier();
            self.attente = Math.max(0, (self.attente || 0) - dt); self.t += dt;
            // il tourne tout seul, en prenant son temps du bon côté
            var bon = self.cadre === 'dos' ? -1 : 1; if (!self.attente && self.doigt == null) self.angle += dt * (self.cadre === 'auto' ? 0.7 : 0.35 + 1.15 * (1 - bon * Math.cos(self.angle)) / 2);
            self.viser(self.cam, self.cadre, w / h); self.objet.rotation.y = self.angle; if (!self.vueAuto) self.flotter(self.objet, dt, 1.2);
            self.rendu.render(self.scene, self.cam);
          }
          self.anim = requestAnimationFrame(self.boucle);
        };
      }
      if (!this.anim) this.anim = requestAnimationFrame(this.boucle);
    } catch (e) { console.warn('aperçu boutique', e); }
  };

  // un personnage habillé, pour l'aperçu et les petites photos
  P.mannequin = function (look, jeu) {
    var pl = this.game.player, m = this.K.hero(this.game.textures, pl.character || 0), u = m.userData, v = pl.model.userData;
    if (look.armure === 'jeu') { // les morceaux spéciaux des armures gagnées dans le jeu
      u.secretKind = v.secretKind; u.secretArmor = [];
      (v.secretArmor || []).forEach(function (x) { var ou = x.parent === v.head ? u.head : x.parent === v.armL ? u.armL : x.parent === v.armR ? u.armR : x.parent === v.legL ? u.legL : x.parent === v.legR ? u.legR : m, c = x.clone(); ou.add(c); u.secretArmor.push(c); });
    }
    if (u.wings) u.wings.visible = !!(v.wings && v.wings.visible) && look === this.essai;
    this.habiller(m, look, jeu); u.armL.rotation.z = -0.12; u.armR.rotation.z = 0.12; return m;
  };
  P.ranger = function (m) {
    this.scene.remove(m); var i = this.flottants.indexOf(m); if (i >= 0) this.flottants.splice(i, 1);
    (m.userData.bqPieces || []).forEach(function (g) { g.traverse(function (x) { if (x.userData.cousu) x.geometry.dispose(); }); });
  };
  P.viser = function (cam, cadre, ratio) {
    var recul = Math.max(1, 0.62 / ratio), d = cadre === 'tete' ? 3.1 : cadre === 'pieds' ? 2.6 : 5.4, y = cadre === 'tete' ? 1.82 : cadre === 'pieds' ? 0.36 : 1.18;
    if (cadre === 'auto') { cam.position.set(-10.4, 5.6, -14.8); cam.lookAt(0, 0.55, 0); }
    else { cam.position.set(-0.22 * d * recul, y + (cadre === 'pieds' ? 0.9 : 0.13 * d), -d * recul); cam.lookAt(0, y, 0); }
    if (cam.aspect !== ratio) { cam.aspect = ratio; cam.updateProjectionMatrix(); }
  };
  // chaque article a sa vraie photo : elle est prise une fois, puis gardée
  P.photo = function (a, case_) {
    if (a.id == null || a.rond != null || !a.def) return;
    var cle = a.g + ':' + a.id + ':' + (a.g === 'voiture' ? 0 : this.game.player.character || 0), p = this.photos[cle];
    if (!p) { p = this.photos[cle] = { a: a, toile: document.createElement('canvas') }; p.toile.width = p.toile.height = 160; }
    if (p.fait) case_.replaceWith(p.toile); else { p.case_ = case_; (this.aFaire = this.aFaire || []).push(p); }
  };
  P.photographier = function () {
    var p, n = 0, r = this.rendu, l = this.aFaire || [];
    while (n < 2 && (p = l.shift())) {
      if (p.fait || !p.case_.isConnected) { if (p.fait && p.case_.isConnected) p.case_.replaceWith(p.toile); continue; }
      n++;
      var a = p.a, g = a.g, dpr = r.getPixelRatio(), c = Math.min(this.tw, this.th, 160), look = { armure: 'aucune', casque: true }, m, cadre = g === 'voiture' ? 'auto' : g === 'dos' ? 'dos' : g === 'pied' ? 'pieds' : g === 'tenue' || g === 'armure' ? 'tout' : 'tete';
      look[g] = a.id; m = g === 'voiture' ? this.F.bolide(a.def) : this.mannequin(look, false);
      m.rotation.y = g === 'voiture' ? 0.2 : g === 'dos' ? Math.PI - 0.3 : g === 'pied' ? -0.6 : -0.12;
      this.objet.visible = false; this.scene.add(m); this.viser(this.cam, cadre, 1);
      if (cadre === 'tout' || cadre === 'dos') { this.cam.position.z *= 0.78; this.cam.position.x *= 0.78; this.cam.lookAt(0, 1.13, 0); }
      if (cadre === 'auto') this.cam.position.multiplyScalar(0.44);
      r.setViewport(0, 0, c, c); r.render(this.scene, this.cam);
      var x = p.toile.getContext('2d'), k = Math.floor(c * dpr); x.clearRect(0, 0, 160, 160); x.drawImage(this.toile, 0, this.toile.height - k, k, k, 0, 0, 160, 160);
      r.setViewport(0, 0, this.tw, this.th); this.ranger(m); this.objet.visible = true; p.fait = true; p.case_.replaceWith(p.toile);
    }
  };

  /* ---------- ma voiture ---------- */
  P.changerVoiture = function () {
    var c = this.auto, id = this.s.look.voiture, g = this.game;
    if (!c) return;
    if (!id || !T_VOITURE[id]) { if (g.player.vehicle === c) g.vehicles.exit(true); g.scene.remove(c.model); [g.vehicles.list, g.vehicles.cars].forEach(function (l) { var i = l.indexOf(c); if (i >= 0) l.splice(i, 1); }); this.auto = null; return; }
    if (c.bqId === id) return;
    var m = this.F.bolide(T_VOITURE[id]); m.rotation.order = 'YXZ'; m.traverse(function (x) { if (x.isMesh) x.castShadow = true; });
    m.position.copy(c.model.position); m.rotation.copy(c.model.rotation); m.visible = c.model.visible;
    g.scene.remove(c.model); c.model = m; g.scene.add(m); c.name = T_VOITURE[id][1]; c.bqId = id; c._snap = true;
  };
  P.appeler = function () {
    var g = this.game, K = this.K, I = K.I, p = g.player, id = this.s.look.voiture, self = this;
    if (I.mode !== 'playing' || !this.pret) return;
    if (!id || !T_VOITURE[id]) { K.toast("🏎️ Tu n'as pas encore de voiture de sport : va voir Turbo près du départ !", '#ffd34d'); return; }
    if (p.vehicle) { K.toast("🏎️ Descends d'abord de ton véhicule", '#ffd34d'); return; }
    if (I.world !== 'iles') { K.toast('🏎️ Ta voiture ne peut pas venir ici', '#ffd34d'); return; }
    var w = g.world, lieu = null;
    [[1, 0], [-1, 0], [0, -1], [0, 1], [0.7, -0.7], [-0.7, -0.7]].forEach(function (o) {
      if (lieu) return;
      var cx = Math.cos(p.yaw), sx = Math.sin(p.yaw), x = p.pos.x + (o[0] * cx - o[1] * sx) * 3.4, z = p.pos.z + (-o[0] * sx - o[1] * cx) * 3.4, t = w.topAt(x, z, p.pos.y + 1.2, p.pos.y - 5);
      if (t < 0) return; var y = t + 1, ok = true;
      for (var i = -1; ok && i <= 1; i++) for (var j = -1; ok && j <= 1; j++) if (w.solid(x + i * 1.2, y + 0.6, z + j * 1.2) || w.solid(x + i * 1.2, y + 1.5, z + j * 1.2)) ok = false;
      if (ok) lieu = { x: x, y: y, z: z, yaw: p.yaw };
    });
    if (!lieu) { K.toast("🏎️ Pas assez de place ici pour ta voiture : va sur un endroit dégagé", '#ffd34d'); return; }
    if (!this.auto) {
      this.auto = new K.Px(g, lieu, { name: T_VOITURE[id][1], model: function () { return self.F.bolide(T_VOITURE[id]); } });
      this.auto.bqId = id; g.vehicles.list.push(this.auto); g.vehicles.cars.push(this.auto);
    } else this.changerVoiture();
    var c = this.auto; c.spawn = { x: lieu.x, y: lieu.y, z: lieu.z, yaw: lieu.yaw }; c.reset(); c.model.visible = true;
    c.model.position.set(lieu.x, lieu.y, lieu.z); c.model.rotation.set(0, lieu.yaw, 0, 'YXZ');
    g.effects.burst(new K.V3(lieu.x, lieu.y + 0.8, lieu.z), [T_VOITURE[id][6], 0xffffff, 0xffe066], 40, 6, 0.9, 0.16);
    if (g.audio) g.audio.play('weapon');
    K.toast('🏎️ Voici ' + T_VOITURE[id][1] + ' ! Approche-toi et ' + (g.touch ? 'touche ✋' : 'appuie sur E'), '#7fe6ff');
  };

  /* ---------- à chaque image ---------- */
  P.update = function (dt) {
    var g = this.game, K = this.K, I = K.I, p = g.player, s = this.s, self = this, i;
    if (!this.pret) { if (!g.player || !g.world || !g.meta || !g.vehicles) return; this.init(); }
    if (I.mode !== 'playing') { this.suivi = false; return; }
    // les monstres et cristaux d'une partie qu'on vient de reprendre ne sont pas des gains
    if (!this.suivi) { this.suivi = true; this.tues = I.kills; this.cristaux = I.crystals.size; }
    this.t += dt;
    // version d'essai seulement : la page peut offrir des pièces pour tout regarder (window.MC_ESSAI_PIECES)
    if (window.MC_ESSAI_PIECES > 0 && !s.ex.essai) { s.ex.essai = 1; s.init = true; this.gagner(window.MC_ESSAI_PIECES, 'cadeau'); }
    // cadeau de départ pour une partie déjà avancée
    if (!s.init) {
      s.init = true;
      var deja = Math.min(CADEAU_MAX, Math.round((I.kills || 0) * 1 + (I.medals ? I.medals.size : 0) * GAINS.medaille + (g.missions.i || 0) * GAINS.mission + (I.bossesDone ? I.bossesDone.size : 0) * GAINS.boss));
      if (deja >= 50) { this.gagner(deja, 'cadeau'); g.later(4, function () { K.popup({ title: 'TU AS DÉJÀ ' + nombre(deja) + ' PIÈCES !', text: '🪙 Un cadeau pour tous tes exploits', sub: 'Va les dépenser chez Pépite et Turbo, près du départ', color: '#ffd34d' }); }); }
      else g.later(9, function () { K.toast('🪙 Nouveau : gagne des pièces et va voir la boutique de Pépite, près du départ !', '#ffd34d'); });
    }
    // monstres battus et cristaux
    if (I.kills > this.tues) this.gagner((I.kills - this.tues) * GAINS.monstre, 'monstre'); this.tues = I.kills;
    if (I.crystals.size > this.cristaux) this.gagner((I.crystals.size - this.cristaux) * GAINS.cristal, 'cristal'); this.cristaux = I.crystals.size;
    if (this.plusT > 0) { this.plusT -= dt; if (this.plusT <= 0) this.elPlus.classList.remove('vu'); }
    this.verifier();
    this.flottants = this.flottants.filter(function (m) {
      if (!m.parent) return false;
      var d = m.userData, x = m.position, a = d.bqPos || (d.bqPos = x.clone()), v = Math.hypot(x.x - a.x, x.z - a.z) / Math.max(dt, 0.001);
      a.copy(x); d.bqVite = (d.bqVite || 0) + (Math.min(14, v) - (d.bqVite || 0)) * Math.min(1, dt * 6);
      var assis = !!p.vehicle && m === p.model;   // assis, la cape s'arrête au siège et la queue se range
      if (d.bqAssis !== assis || assis) { d.bqAssis = assis; (d.bqFlots || []).forEach(function (f) { if (f.userData.flotte) f.scale.y = assis ? 0.5 : 1; else if (f.userData.queue) f.visible = !assis; }); }
      if (m.visible) self.flotter(m, dt, assis ? 0 : d.bqVite); return true;
    });
    // l'Armure Dorée : auréole, étincelles, soin
    var u = p.model.userData;
    if (u.bqAura) { u.bqAura.rotation.y = this.t * 1.6; u.bqAura.position.y = 1.15 + Math.sin(this.t * 2) * 0.35; }
    if (p.armorTier) {
      if (p.hp > 0 && p.hp < K.Oe.maxHp && I.time - p.lastHurt > OR_REPOS) p.hp = Math.min(K.Oe.maxHp, p.hp + OR_SOIN * dt);
      this.etinT = (this.etinT || 0) - dt;
      if (this.etinT <= 0 && u.bqAura && !p.vehicle && p.model.visible) { this.etinT = 0.35; g.effects.burst(new K.V3(p.pos.x, p.pos.y + 0.4 + Math.random() * 1.4, p.pos.z), [0xffe066, 0xffffff], 1, 0.8, 0.7, 0.07, -1.5); }
      if (!s.vuOr) { s.vuOr = true; K.popup({ title: 'TON ARMURE DORÉE EST DEVENUE LÉGENDAIRE !', text: '✨ 80 % de dégâts en moins, ta vie remonte toute seule', sub: 'Et toutes les pièces que tu gagnes comptent double !', color: '#ffd34d', legendary: true }); }
    }
    // ma voiture : elle roule plus vite que le buggy
    var c = this.auto, v = c && p.vehicle === c ? T_VOITURE[c.bqId] : null, B = K.Bp.car;
    // le fichier des routes publie window.MCRoute (bonus sur le bitume) : chacun écrit base x les deux facteurs, sans s'écraser
    var bol = window.MCBolide, route = window.MCRoute || {};
    bol.v = v ? v[4] : 1; bol.a = v ? v[5] : 1;
    B.maxSpeed = this.base.maxSpeed * bol.v * (route.v || 1); B.accel = this.base.accel * bol.a * (route.a || 1);
    B.brake = this.base.brake * (v ? 1.3 : 1); B.grip = this.base.grip * (v ? 1.15 : 1);
    var montre = !!(s.look.voiture && T_VOITURE[s.look.voiture]) && !p.vehicle && I.world === 'iles';
    if (montre !== this.autoVu) { this.autoVu = montre; this.elAuto.classList.toggle('cache', !montre); }
    if (I.world !== 'iles') { this.root.visible = false; return; }
    this.root.visible = true;
    // pièces faciles
    for (i = 0; i < this.pieces.length; i++) {
      var q = this.pieces[i]; if (!q.m.visible) continue;
      q.m.userData.tourne.rotation.y = this.t * 2.4 + i; q.m.userData.tourne.position.y = Math.sin(this.t * 2.5 + i) * 0.12;
      if (Math.abs(p.pos.x - q.m.position.x) < 1.3 && Math.abs(p.pos.z - q.m.position.z) < 1.3 && Math.abs(p.pos.y + 0.9 - q.m.position.y) < 2.2) {
        q.m.visible = false; s.pris.push(i); this.gagner(GAINS.piece, 'piece');
        g.effects.burst(q.m.position.clone(), [0xffc93a, 0xffffff], 12, 4, 0.6, 0.12); if (g.audio) g.audio.play('coin', { pitch: 1 + (s.pris.length % 5) * 0.08 });
      }
    }
    // Pépite et Turbo
    if (this.vitrine) this.vitrine.rotation.y = this.t * 0.6;
    var pres = null, dmin = 3.4;
    this.gens.forEach(function (n) {
      var d = Math.hypot(p.pos.x - n.x, p.pos.z - n.z), un = n.m.userData;
      un.armR.rotation.z = -0.12; un.armL.rotation.z = 0.12; un.armR.rotation.x = d < 9 ? -2.6 + Math.sin(self.t * 7) * 0.35 : 0; un.head.rotation.y = Math.sin(self.t * 0.8) * 0.25;
      if (d < dmin && Math.abs(p.pos.y - n.y) < 2.5) { dmin = d; pres = n; }
    });
    if (pres && !p.vehicle && !(g.vehicles.nearest && g.vehicles.nearest()) && g.skyQuests && g.skyQuests.pressE(pres.mode === 'garage' ? 'voir les voitures de Turbo 🏎️' : 'entrer dans la boutique de Pépite 🛍️')) this.ouvrir(pres.mode);
  };

  window.MCBoutique = Boutique;
})();
