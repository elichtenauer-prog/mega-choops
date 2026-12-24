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
    ['casquette', 'Casquette', '🧢', 60], ['noel', 'Bonnet de Noël', '🎅', 80], ['cowboy', 'Chapeau de cow-boy', '🤠', 120], ['chat', 'Oreilles de chat', '🐱', 120],
    ['chef', 'Toque de chef', '👨‍🍳', 150], ['pirate', 'Chapeau de pirate', '🏴‍☠️', 200], ['viking', 'Casque de viking', '🪓', 250], ['hautdeforme', 'Haut-de-forme', '🎩', 250],
    ['sorcier', 'Chapeau de sorcier', '🧙', 300], ['licorne', 'Corne de licorne', '🦄', 350], ['espace', "Casque de l'espace", '🧑‍🚀', 400], ['couronne', 'Couronne royale', '👑', 600]
  ];
  // veste, gilet, manches, pantalon, écharpe, sac, cape (0 = pas de cape)
  var TENUES = [
    ['foot', 'Champion de foot', '⚽', 150, 0x1f5fd0, 0xffffff, 0x1f5fd0, 0xffffff, 0xffd23a, 0x1f5fd0, 0],
    ['jungle', 'Explorateur de la jungle', '🌴', 200, 0x4f7a2a, 0x8a6a3a, 0x4f7a2a, 0x5e4a2a, 0xe0b84a, 0x6b4a22, 0],
    ['pompier', 'Pompier', '🚒', 250, 0xc81e1e, 0xffd23a, 0xc81e1e, 0x2a2a34, 0xffd23a, 0xc81e1e, 0],
    ['noel', 'Lutin de Noël', '🎄', 250, 0x1f9d3a, 0xd41e2a, 0x1f9d3a, 0xd41e2a, 0xffffff, 0xd41e2a, 0],
    ['pirate', 'Pirate du ciel', '☠️', 300, 0xf2efe6, 0x7a1f1f, 0xf2efe6, 0x26263a, 0xd41e2a, 0x4a3320, 0],
    ['ninja', 'Ninja', '🥷', 350, 0x17171f, 0x24242e, 0x17171f, 0x17171f, 0xd41e2a, 0x17171f, 0],
    ['espace', 'Astronaute', '🚀', 400, 0xf4f6fa, 0xd9dee8, 0xf4f6fa, 0xf4f6fa, 0xff7a1a, 0xc8ced8, 0],
    ['robot', 'Robot', '🤖', 450, 0x8d98a8, 0x5d6878, 0x8d98a8, 0x5d6878, 0x3ff0ff, 0x444c58, 0],
    ['arcenciel', 'Arc-en-ciel', '🌈', 500, 0xff4d4d, 0xffd23a, 0x3fd05a, 0x2f8dff, 0x9b4dff, 0xff7ac8, 0],
    ['heros', 'Super-héros', '🦸', 600, 0x1f4fd0, 0xd41e2a, 0x1f4fd0, 0x1f4fd0, 0xffd23a, 0xd41e2a, 0xd41e2a],
    ['royal', 'Habit royal', '🤴', 800, 0x6a2fb0, 0xffd23a, 0x6a2fb0, 0xf2efe6, 0xffd23a, 0x6a2fb0, 0xb0202a]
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
    'html.touch #bq-plus{right:auto;bottom:auto;left:calc(var(--sl) + 112px);top:calc(var(--st) + 106px);font-size:15px}' +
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
    '#bq .carte .rond{width:34px;height:34px;border-radius:50%;border:3px solid #fff;margin:3px 0}' +
    '#bq .carte em{font-style:normal;font:400 16px "Lilita One",sans-serif;color:#ffe066}' +
    '#bq .carte.a em{color:#8df58d}#bq .carte.sel{border-color:#ffd34d;background:#4a3f8a}#bq .carte.mis::after{content:"✓";position:absolute;right:6px;top:3px;color:#8df58d;font:400 20px "Lilita One",sans-serif}' +
    '#bq .carte.or{grid-column:1/-1;flex-direction:row;gap:12px;text-align:left;align-items:flex-start;border-color:#ffd34d;background:linear-gradient(135deg,#5a4300,#2a2060 70%);cursor:default}' +
    '#bq .carte.or i{font-size:44px}#bq .carte.or b{display:block;font:400 20px "Lilita One",sans-serif;color:#ffe066}#bq .carte.or ul{margin:4px 0 0;padding:0;list-style:none;font-size:14px;line-height:1.45}' +
    '@media(max-height:520px){#bq .boite{padding:8px;gap:8px;height:calc(100vh - 8px);border-radius:14px}#bq .gauche{flex-basis:170px}#bq .fiche{font-size:12px;min-height:74px;padding:5px}#bq .fiche b{font-size:16px}#bq .fiche button{font-size:16px;padding:7px 12px}' +
      '#bq .haut{margin-bottom:4px}#bq .haut h2{font-size:19px}#bq .haut .sous{font-size:18px}#bq .haut .x{width:38px;height:38px}#bq .dit{display:none}#bq .onglets{margin-bottom:5px}#bq .onglets button{font-size:14px;padding:6px 2px}' +
      '#bq .liste{grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px}#bq .carte{min-height:78px;font-size:12px;padding:5px 4px}#bq .carte i{font-size:25px}#bq .carte em{font-size:14px}}' +
    '@media(max-width:560px){#bq .gauche{flex-basis:130px}}';

  function table(liste) { var t = {}; liste.forEach(function (l) { t[l[0]] = l; }); return t; }
  var T_TEINTE = table(TEINTES), T_COIF = table(COIFFURES), T_CHAP = table(CHAPEAUX), T_TENUE = table(TENUES), T_ARMURE = table(ARMURES), T_VOITURE = table(VOITURES);
  function nombre(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  /* ==================== MODÈLES ==================== */
  function fabrique(K) {
    var Z = K.Z, cache = {};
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

    return { mat: mat, decor: decor, cheveux: cheveux, chapeau: chapeau, piece: piece, etal: etal, podium: podium, bolide: bolide };
  }

  /* ==================== LA BOUTIQUE ==================== */
  function Boutique(game, K) {
    this.game = game; this.K = K; this.F = fabrique(K);
    this.s = this.fresh(); this.pret = false; this.ouvert = false; this.t = 0;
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
  P.fresh = function () { return { v: 1, or: 0, total: 0, a: {}, look: { coif: null, teinte: null, chap: null, tenue: null, armure: 'jeu', voiture: null }, ex: {}, pris: [], init: false, vuOr: false }; };
  P.serialize = function () { return JSON.parse(JSON.stringify(this.s)); };
  P.deserialize = function (d) {
    var f = this.fresh();
    if (d && d.v === 1) {
      f.or = Math.max(0, +d.or || 0); f.total = Math.max(f.or, +d.total || 0); f.init = !!d.init; f.vuOr = !!d.vuOr;
      if (d.a) for (var k in d.a) if (d.a[k]) f.a[k] = 1;
      if (d.ex) for (var e in d.ex) if (d.ex[e]) f.ex[e] = 1;
      if (Array.isArray(d.pris)) f.pris = d.pris.slice(0, 200);
      if (d.look) for (var l in f.look) if (typeof d.look[l] === 'string') f.look[l] = d.look[l];
    }
    // on ne porte que ce qu'on possède
    var k2 = f.look;
    ['chap', 'coif', 'tenue', 'voiture'].forEach(function (c) { if (k2[c] && !f.a[c + ':' + k2[c]] && !(c === 'coif' && k2[c] === 'court')) k2[c] = null; });
    if (k2.teinte && !(T_TEINTE[k2.teinte] && (!T_TEINTE[k2.teinte][3] || f.a['teinte:' + k2.teinte]))) k2.teinte = null;
    if (k2.armure !== 'aucune' && !f.a['armure:' + k2.armure]) k2.armure = 'jeu';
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
  P.habiller = function (m, look, jeu) {
    var K = this.K, F = this.F, u = m.userData, s, a = look.armure || 'jeu', def = T_ARMURE[a], vu, corps, i;
    if (u.bqOr0 === undefined) u.bqOr0 = u.goldArmorMat;
    u.goldArmorMat = u.bqOr0;
    if (def) {
      K.Zi(m, true); vu = true;
      corps = F.mat(def[5], def[6], def[7]); var bord = F.mat(new K.Couleur(def[5]).multiplyScalar(0.62).getHex(), def[6], def[7] * 0.6), lueur = F.mat(def[8], def[8], 2);
      u.body.material = u.vest.material = u.helmet.material = corps;
      u.armMeshes.forEach(function (x) { x.material = corps; }); u.legMeshes.forEach(function (x) { x.material = corps; });
      u.pads.forEach(function (x, j) { x.material = j < 2 ? bord : lueur; });
      u.hTrim.material = bord; u.hVisor.material = u.chestGlow.material = u.chestGlow2.material = lueur;
    } else if (a === 'aucune' || !jeu) { K.Zi(m, false); vu = false; }
    else { K.Zi(m, jeu); vu = true; if (u.hTrim.material !== u.goldMat) u.hTrim.material = u.goldMat; }
    var te = !vu && look.tenue ? T_TENUE[look.tenue] : null, mm = u.mats;
    if (te) {
      u.body.material = F.mat(te[4]); u.vest.material = F.mat(te[5]);
      u.armMeshes.forEach(function (x) { x.material = F.mat(te[6]); }); u.legMeshes.forEach(function (x) { x.material = F.mat(te[7]); });
    }
    u.scarf.material = u.scarfTail.material = te ? F.mat(te[8]) : mm.scarf;
    u.pack.material = te ? F.mat(te[9]) : mm.pack;
    if (u.bqCape) { m.remove(u.bqCape); u.bqCape = null; }
    if (u.bqDecor) { m.remove(u.bqDecor); u.bqDecor = null; }
    if (u.bqCimier) { u.head.remove(u.bqCimier); u.bqCimier = null; }
    if (te && te[10]) {
      var cape = new K.Group(), cm = F.mat(te[10]);
      K.vn(function () { K.Z(0.54, 0.92, 0.04, cm, 0, 1.02, 0.4, cape).rotation.x = 0.14; K.Z(0.56, 0.1, 0.36, cm, 0, 1.5, 0.02, cape); });
      cape.traverse(function (x) { if (x.isMesh) x.castShadow = true; }); m.add(cape); u.bqCape = cape;
    }
    u.pack.visible = !(te && te[10]);
    // le jeu remet l'armure dorée tant que le corps n'a pas sa matière : on lui dit que c'est déjà fait
    if (jeu === 'gold' && a !== 'jeu') u.goldArmorMat = u.body.material;
    (u.secretArmor || []).forEach(function (x) { x.visible = a === 'jeu'; });
    // la tête
    if (u.bqTete) { u.head.remove(u.bqTete); u.bqTete = null; }
    var chap = look.chap && T_CHAP[look.chap] ? look.chap : null, coif = look.coif && T_COIF[look.coif] ? look.coif : null, teinte = look.teinte && T_TEINTE[look.teinte] ? T_TEINTE[look.teinte][2] : null;
    var casque = vu && !chap, perso = !casque && (chap || coif || teinte != null);
    ['helmet', 'hVisor', 'hTrim'].forEach(function (k) { u[k].visible = casque; });
    u.cap.visible = !casque && !perso; u.visor.visible = !casque && !chap;
    if (perso) {
      var t = new K.Group();
      K.vn(function () { F.cheveux(t, chap && !coif ? 'court' : (coif || 'court'), teinte != null ? teinte : mm.hair.color.getHex()); if (chap) F.chapeau(t, chap); });
      t.traverse(function (x) { if (x.isMesh) x.castShadow = true; }); u.head.add(t); u.bqTete = t;
    }
    // l'auréole de l'Armure Dorée
    if (u.bqAura) { m.remove(u.bqAura); u.bqAura = null; }
    if (jeu === 'gold' && a === 'jeu') {
      var au = new K.Group(), om = F.mat(0xffe066, 0xffc93a, 2.2);
      K.vn(function () { for (i = 0; i < 8; i++) { var an = i / 8 * Math.PI * 2; K.Z(0.07, 0.07, 0.07, om, Math.cos(an) * 0.62, 0, Math.sin(an) * 0.62, au); } });
      au.position.y = 1.15; m.add(au); u.bqAura = au;
    }
    if (def) {
      var dc = new K.Group(), dt = new K.Group();
      K.vn(function () { F.decor(def[0], dc, dt); });
      [dc, dt].forEach(function (x) { x.traverse(function (y) { if (y.isMesh) y.castShadow = true; }); });
      m.add(dc); u.bqDecor = dc; if (casque) { u.head.add(dt); u.bqCimier = dt; }
      if (def[0] === 'ombre') u.pack.visible = false;
    }
    u.bqCorps = u.body.material; u.bqCasque = casque;
  };
  P.jeuArmure = function () { var p = this.game.player; return p.armorTier ? 'gold' : p.armor >= 4; };
  P.signature = function () { var l = this.s.look; return [l.coif, l.teinte, l.chap, l.tenue, l.armure, this.jeuArmure()].join('|'); };
  P.verifier = function () {
    var m = this.game.player.model, u = m.userData, sig = this.signature();
    if (this.modele !== m || this.sigJoueur !== sig || u.body.material !== u.bqCorps || u.helmet.visible !== u.bqCasque) {
      this.habiller(m, this.s.look, this.jeuArmure()); this.modele = m; this.sigJoueur = sig;
    }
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

  var ONGLETS = [['chap', '🎩 Chapeaux'], ['coif', '💇 Coiffures'], ['tenue', '👕 Tenues'], ['armure', '🛡️ Armures'], ['voiture', '🏎️ Voitures']];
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
      var b = document.createElement('button'); b.textContent = o[1]; b.dataset.o = o[0]; b.addEventListener('click', function () { self.onglet(o[0]); if (g.audio) g.audio.play('click'); }); self.elOnglets.appendChild(b);
    });
    this.el.classList.remove('cache'); this.affiche();
    this.onglet(mode === 'garage' ? 'voiture' : 'chap');
  };
  P.fermer = function () {
    if (!this.ouvert) return;
    this.ouvert = false; this.el.classList.add('cache'); this.sigJoueur = null;
    if (this.K.I.mode === 'paused') this.game.resume();
    this.game.saver && this.game.saver.save && this.game.saver.save();
  };
  P.onglet = function (o) {
    this.o = o; this.choix = null; this.essai = Object.assign({}, this.s.look);
    Array.prototype.forEach.call(this.elOnglets.children, function (b) { b.classList.toggle('on', b.dataset.o === o); });
    this.liste(); this.fiche(); if (this.ouvert) this.apercu();
  };
  // une ligne de la liste : genre, id, nom, icône, prix, case de la tenue
  P.articles = function () {
    var o = this.o, l = [], p = this.game.player;
    function tous(genre, liste, cas, titre) { if (titre) l.push({ titre: titre }); liste.forEach(function (x) { l.push({ g: genre, id: x[0], nom: x[1], ico: genre === 'teinte' ? null : x[2], rond: genre === 'teinte' ? x[2] : null, prix: genre === 'teinte' ? x[3] : x[3], cas: cas, def: x }); }); }
    if (o === 'chap') { l.push({ g: 'chap', id: null, nom: 'Sans chapeau', ico: '🚫', prix: 0, cas: 'chap' }); tous('chap', CHAPEAUX, 'chap'); }
    else if (o === 'coif') { l.push({ g: 'coif', id: null, nom: 'Ma coiffure de départ', ico: '🙂', prix: 0, cas: 'coif' }); tous('coif', COIFFURES, 'coif'); l.push({ titre: 'La couleur des cheveux' }); l.push({ g: 'teinte', id: null, nom: 'Ma couleur de départ', ico: '🙂', prix: 0, cas: 'teinte' }); tous('teinte', TEINTES, 'teinte'); }
    else if (o === 'tenue') { l.push({ g: 'tenue', id: null, nom: 'Mes habits de départ', ico: '🙂', prix: 0, cas: 'tenue' }); tous('tenue', TENUES, 'tenue'); }
    else if (o === 'armure') {
      l.push({ or: true });
      l.push({ g: 'armure', id: 'jeu', nom: (p.armorTier || p.armor >= 4) ? "L'armure gagnée dans le jeu" : 'Sans armure spéciale', ico: p.armorTier ? '🌟' : '🛡️', prix: 0, cas: 'armure' });
      l.push({ g: 'armure', id: 'aucune', nom: 'Montrer mes habits', ico: '👕', prix: 0, cas: 'armure' });
      tous('armure', ARMURES, 'armure');
    } else { l.push({ g: 'voiture', id: null, nom: 'Le buggy du jeu', ico: '🚙', prix: 0, cas: 'voiture' }); tous('voiture', VOITURES, 'voiture'); }
    return l;
  };
  P.aMoi = function (a) { return !a.prix || a.id == null || this.possede(a.g, a.id); };
  P.liste = function () {
    var self = this, L = this.elListe, look = this.s.look; L.innerHTML = '';
    this.articles().forEach(function (a) {
      if (a.titre) { var h = document.createElement('h3'); h.textContent = a.titre; L.appendChild(h); return; }
      if (a.or) { L.appendChild(self.carteOr()); return; }
      var c = document.createElement('div'), mien = self.aMoi(a), mis = (look[a.cas] || null) === (a.id || null) || (a.cas === 'armure' && look.armure === a.id);
      c.className = 'carte' + (mien ? ' a' : '') + (mis ? ' mis' : '') + (self.choix && self.choix.g === a.g && self.choix.id === a.id ? ' sel' : '');
      c.innerHTML = (a.rond != null ? '<span class="rond" style="background:#' + ('00000' + a.rond.toString(16)).slice(-6) + '"></span>' : '<i>' + a.ico + '</i>') + '<span></span><em></em>';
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
    this.choix = a; this.essai = Object.assign({}, this.s.look); this.essai[a.cas] = a.id;
    if (this.aMoi(a)) { this.s.look[a.cas] = a.id; if (a.cas === 'voiture') this.changerVoiture(); if (g.audio) g.audio.play('pickup'); }
    else if (g.audio) g.audio.play('click');
    this.liste(); this.fiche(); this.apercu();
  };
  P.fiche = function () {
    var self = this, a = this.choix, f = this.elFiche, g = this.game; f.innerHTML = '';
    if (!a) { f.textContent = this.achat ? 'Touche un article pour le voir sur toi.' : 'Touche un article pour le mettre.'; return; }
    var b = document.createElement('b'); b.textContent = a.g === 'voiture' && a.id ? a.nom.charAt(0).toUpperCase() + a.nom.slice(1) : a.nom; f.appendChild(b);
    var d = document.createElement('div');
    if (a.g === 'armure' && a.def) d.textContent = 'Les monstres font ' + Math.round(a.def[4] * 100) + ' % de dégâts en moins';
    else if (a.g === 'armure') d.textContent = a.id === 'jeu' ? 'Tu gardes toujours ta meilleure protection' : 'Ta protection reste la même, on voit juste tes habits';
    else if ((a.g === 'coif' || a.g === 'teinte') && this.game.player.model.userData.helmet.visible) d.textContent = 'Pour voir tes cheveux, enlève ton casque : onglet Armures, « Montrer mes habits »';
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
        self.s.a[a.g + ':' + a.id] = 1; self.s.look[a.cas] = a.id;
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
      if (this.objet) this.scene.remove(this.objet);
      var v = this.o === 'voiture', id = this.essai.voiture;
      if (v) this.objet = id && T_VOITURE[id] ? this.F.bolide(T_VOITURE[id]) : K.buggy();
      else { this.objet = K.hero(g.textures, g.player.character || 0); this.habiller(this.objet, this.essai, this.jeuArmure()); this.objet.userData.armL.rotation.z = 0.12; this.objet.userData.armR.rotation.z = -0.12; }
      this.scene.add(this.objet); this.vueAuto = v;
      if (!this.boucle) {
        this.boucle = function (ms) {
          if (!self.ouvert) { self.anim = 0; return; }
          var c = self.toile, w = c.clientWidth | 0, h = c.clientHeight | 0;
          if (w > 0 && h > 0) {
            if (self.tw !== w || self.th !== h) { self.rendu.setSize(w, h, false); self.cam.aspect = w / h; self.cam.updateProjectionMatrix(); self.tw = w; self.th = h; }
            if (self.vueAuto) { self.cam.position.set(-10.4, 5.6, -14.8); self.cam.lookAt(0, 0.55, 0); self.objet.rotation.y = ms / 1400; }
            else { self.cam.position.set(-1.2, 1.9, -5.6); self.cam.lookAt(0, 1.18, 0); self.objet.rotation.y = Math.sin(ms / 900) * 0.7; }
            self.rendu.render(self.scene, self.cam);
          }
          self.anim = requestAnimationFrame(self.boucle);
        };
      }
      if (!this.anim) this.anim = requestAnimationFrame(this.boucle);
    } catch (e) { console.warn('aperçu boutique', e); }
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
