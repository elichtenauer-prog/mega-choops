/* MEGA CHOOPS - LA GRANDE HISTOIRE (décembre 2026)
   - l'introduction en 6 images au début d'une nouvelle partie (bouton « Passer »),
   - Papi Quartz, le dernier gardien, sur l'île de départ : il raconte, il conseille, il fait voyager,
   - le monument du GRAND CŒUR : un cristal en forme de cœur, brisé en deux, et 4 socles qui s'allument,
   - le suivi « Trésors des Anciens n / 4 » (écran du monument, et une page dans le carnet, touche J),
   - le voyage rapide entre les lieux déjà découverts (Papi Quartz, le monument, les Pierres de Voyage),
   - la finale quand les 4 Trésors sont réunis.
   Ne modifie aucun autre fichier : tout passe par MCOcean.module(). */
(function () {
  'use strict';
  var OC = window.MCOcean; if (!OC) return;
  var TAU = Math.PI * 2, PI = Math.PI, sin = Math.sin, cos = Math.cos, hyp = Math.hypot, abs = Math.abs, min = Math.min, max = Math.max, rond = Math.round, bas = Math.floor;

  // ---------- réglages (tout se change ici) ----------
  var REG = {
    INTRO: true,            // l'introduction en images au début d'une nouvelle partie
    PLACE: null,            // [x, z] pour choisir soi-même la place du monument sur l'île de départ (null = trouvée toute seule)
    PRES: 14,               // distance minimale entre le départ du joueur et le monument
    CADEAU: 60,             // pièces offertes par Papi Quartz pour chaque Trésor montré
    APPEL: 11,              // secondes entre le 4e Trésor et l'invitation « Le Grand Cœur t'appelle »
    ACCUEIL: 80,            // secondes de jeu avant que Papi Quartz fasse signe au joueur (une fois passées les premières annonces du jeu)
    INVITES: 75             // secondes pendant lesquelles les invités restent après la finale
  };
  var ORDRE = ['soleil', 'boussole', 'perle', 'etoile'];     // l'ordre conseillé par Papi Quartz
  var TRESORS = {
    soleil: { ico: '☀️', nom: 'Le Soleil de Sable', x: 392, z: -505, col: '#ffb52e', c3: 0xffc63a, lieu: 'dans la Grande Pyramide du désert', court: 'Traverse la Grande Oasis, puis suis le rayon doré.',
      aide: function () { return "Le Soleil de Sable dort dans la Grande Pyramide, au milieu du désert. Va à la Grande Oasis, passe le pont et suis le rayon doré. Une momie le garde. Elle s'appelle Toutankharton, et elle est surtout très grognon !"; } },
    boussole: { ico: '🧭', nom: 'La Boussole des Pirates', x: -532, z: 330, col: '#e8574a', c3: 0xff7a5a, lieu: "chez les pirates, à l'Île du Crâne", court: 'Parle d\'abord au capitaine Bigorneau, au Port des Coquillages.',
      ou: function () { var b = etatDe('bateaux'); return !b || b.ami ? null : b.perro === 2 ? [-500, 530] : b.perro === 1 ? [-70, 500] : [264, 152]; },
      aide: function () { var b = etatDe('bateaux') || {}; return b.ami ? "Barbe-Corail est ton ami ! Il t'attend sur son galion, à l'Île du Crâne, loin à l'ouest. Réussis ses 4 épreuves de pirate, et la Boussole est à toi." : b.perro === 2 ? "Tu as retrouvé Jacasse, le perroquet ! Ramène-le au Requin Noir, le bateau pirate, au sud-ouest. Avec lui, personne ne te tirera dessus." : b.perro === 1 ? "Le capitaine Barbe-Corail boude : il a perdu Jacasse, son perroquet. Il est posé sur la Bouée Rouge, au sud du monde. Suis le rayon vert !" : "La Boussole est chez le capitaine Barbe-Corail, un pirate qui crie fort mais qui a un cœur en guimauve. Pour devenir son ami, commence par le Port des Coquillages : le capitaine Bigorneau te prêtera un bateau et t'expliquera tout."; } },
    perle: { ico: '🫧', nom: "La Perle d'Atlantis", x: 60, z: 640, col: '#3fb8ff', c3: 0x9fe8ff, ou: function (O) { return O.a('masque') ? null : [264, 158]; }, lieu: 'dans la cité d\'Atlantis, au fond de la mer', court: 'Au sud du monde, sous l\'eau. Il faut un masque !',
      aide: function (O) { return (O.a('masque') ? '' : "D'abord, achète un masque et des palmes à Mamie Bernique, au Port des Coquillages. ") + "La Perle éclairait Atlantis, la cité sous la mer, au sud du monde. Un gros poulpe, Krakoss, l'a chipée. Va voir la Reine Coralia dans son palais."; } },
    etoile: { ico: '⭐', nom: "L'Étoile des Profondeurs", x: -520, z: -582, col: '#a67cff', c3: 0xfff08a, lieu: 'dans le Titanic, au fond de la Grande Fosse', court: 'Prends la barque du port de Choops-sur-Mer, puis cap au nord-ouest.',
      aide: function () { return "L'Étoile est tout au fond de la Grande Fosse, dans un très vieux bateau. Là-bas il fait noir comme dans une chaussette ! Le Commandant Hublot et son petit sous-marin jaune t'attendent sur une plateforme, en pleine mer. Le plus court : la barque Sardine Joyeuse, au port de Choops-sur-Mer, puis cap au nord-ouest !"; } }
  };
  // le voyage rapide. at : point d'arrivée connu d'avance. Sinon, on garde l'endroit où le joueur a posé le pied la première fois.
  var LIEUX = [
    { id: 'maison', ico: '🏝️', nom: "L'Île de départ" },
    { id: 'port', ico: '🐚', nom: 'Le Port des Coquillages', x: 264, z: 152, r: 34, at: [268.5, 23, 152.5], yaw: -PI / 2 },
    { id: 'oasis', ico: '🌴', nom: 'La Grande Oasis', x: 300, z: -470, r: 46, at: [288.5, 22, -446.5], yaw: 0 },
    { id: 'grandville', ico: '🏙️', nom: 'Grand-Ville', x: -60, z: 30, r: 42 },
    { id: 'ville', ico: '☕', nom: 'Choops-sur-Mer', x: -310, z: -265, r: 100, at: [-309, 22, -288], yaw: 0 },
    { id: 'pyramide', ico: '🔺', nom: 'La Grande Pyramide', x: 392, z: -505, r: 62 },
    { id: 'portsable', ico: '⛵', nom: 'Le Port des Sables', x: 521, z: -470, r: 40 },
    { id: 'porteavions', ico: '🛩️', nom: 'Le Porte-Avions', x: -241, z: 344, r: 52 },
    { id: 'crane', ico: '🏴‍☠️', nom: "L'Île du Crâne", x: -590, z: 330, r: 92, toit: true },
    { id: 'atlantis', ico: '🔱', nom: 'Atlantis', x: 60, z: 640, r: 92, fond: true },
    { id: 'fosse', ico: '⚓', nom: 'La Plateforme de la Fosse', x: -520, z: -582, r: 24 },
    { id: 'ile1', ico: '🐒', r: 42 }, { id: 'ile2', ico: '🐢', r: 40 }, { id: 'ile3', ico: '✨', r: 42 }, { id: 'ile4', ico: '🌋', r: 46 }, { id: 'ile5', ico: '🗿', r: 40 }
  ];
  LIEUX.push.apply(LIEUX, OC.voyagesPlus || []);   // les Terres Vivantes (terres-vie.js)
  OC.voyages = { L: LIEUX };   // le navire (navire.js) change de place : il met à jour son point d'arrivée
  function lieu(id) { for (var i = 0; i < LIEUX.length; i++) if (LIEUX[i].id === id) return LIEUX[i]; return null; }
  var HEROS = ['Léo', 'Maya', 'Nao', 'Zoé'];

  // ---------- petites aides ----------
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var CARD = ["à l'est", 'au sud-est', 'au sud', 'au sud-ouest', "à l'ouest", 'au nord-ouest', 'au nord', 'au nord-est'];
  function cardinal(dx, dz) { return CARD[(rond(Math.atan2(dz, dx) / (PI / 4)) + 8) % 8]; }
  function etatDe(id) { for (var i = 0; i < OC.modules.length; i++) if (OC.modules[i].id === id) return OC.modules[i].s; return null; }
  function cible(id, O) { // direction, distance et flèche tournée par rapport au regard du joueur (vers la prochaine étape, si le Trésor en a une)
    var T = TRESORS[id], q = T.ou && T.ou(O), p = O.game.player.pos, dx = (q ? q[0] : T.x) - p.x, dz = (q ? q[1] : T.z) - p.z, d = hyp(dx, dz); if (O.dansFosse) return { d: 0, txt: id === 'etoile' ? "ici, au fond de la Fosse !" : 'remonte d\'abord à la surface', deg: null };
    var a = Math.atan2(-dx, -dz) - O.game.player.yaw; return { d: d, txt: d < 60 ? 'tout près de toi !' : cardinal(dx, dz) + ', à ' + (rond(d / 10) * 10) + ' m', deg: -a / PI * 180 };
  }

  // =====================================================================================
  //  1. L'INTRODUCTION : 6 tableaux en petits blocs, dessinés sur une image de 320 x 180
  // =====================================================================================
  var TEXTES = [
    "Il y a très longtemps, un cristal géant, le Grand Cœur, tenait ensemble le ciel, la terre et la mer.",
    "Mais Vortax voulait sa lumière pour lui tout seul. Il a tiré, tiré, tiré... et CRAC !",
    "Les îles se sont envolées, des couleurs se sont éteintes, et les 4 Trésors des Anciens ont disparu.",
    "Cette nuit-là, un enfant s'est réveillé dans les nuages, avec un petit éclat tout chaud autour du cou.",
    "Cet enfant, c'est toi, {nom} ! Et ta famille, les Choops, est éparpillée sur toutes les îles.",
    "Retrouve les 4 Trésors, rallume le Grand Cœur, et rassemble tout le monde !"
  ];
  var COEUR = ['.XX...XX.', 'XXXX.XXXX', 'XXXXXXXXX', 'XXXXXXXXX', '.XXXXXXX.', '..XXXXX..', '...XXX...', '....X....'];
  function coteCoeur(l, c) { return c < 4 ? -1 : c > 4 ? 1 : l % 2 ? -1 : 1; }   // la cassure en zigzag au milieu
  function teinteCoeur(l, c) { return l < 3 && c > 0 && c < 3 ? (l === 1 && c === 1 ? 0xffffff : 0xffc2dd) : l < 2 ? 0xff8fbd : l < 4 ? 0xff5f9e : l < 6 ? 0xe63f86 : 0xb92a70; }
  function css(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }

  function dessinateur(cv) {
    var c = cv.getContext('2d'), A = { c: c };
    function b(x, y, w, h, col) { c.fillStyle = col; c.fillRect(rond(x), rond(y), rond(w), rond(h)); }
    A.b = b;
    A.ciel = function (cols) { var h = Math.ceil(180 / cols.length); cols.forEach(function (k, i) { b(0, i * h, 320, h + 1, k); }); };
    A.etoiles = function (t) { for (var i = 0; i < 46; i++) { var x = (i * 73 + 11) % 320, y = (i * 47 + 7) % 120, k = sin(t * 2 + i) > .3; b(x, y, k ? 2 : 1, k ? 2 : 1, k ? '#ffffff' : '#a9a2e0'); } };
    A.mer = function (y, t, c1, c2) { b(0, y, 320, 180 - y, c1 || '#2f8fd8'); for (var i = 0; i < 26; i++) b((i * 53 + t * 9 + (i % 3) * 20) % 340 - 20, y + 5 + (i * 29) % max(8, 170 - y), 12 + i % 4 * 4, 2, c2 || '#6fc0f2'); };
    A.nuage = function (x, y, s, col) { b(x, y, 34 * s, 8 * s, col); b(x + 6 * s, y - 6 * s, 20 * s, 8 * s, col); b(x + 12 * s, y - 10 * s, 9 * s, 6 * s, col); };
    A.arbre = function (x, y, col) { b(x - 1, y - 7, 3, 7, '#7a4a2a'); b(x - 6, y - 17, 13, 10, col || '#3f9a3a'); b(x - 3, y - 21, 7, 5, col || '#3f9a3a'); };
    A.maison = function (x, y, col, lum) { b(x, y - 11, 15, 11, '#fff0d0'); for (var i = 0; i < 4; i++) b(x - 2 + i * 2, y - 14 - i * 3, 19 - i * 4, 3, col); b(x + 3, y - 7, 4, 7, '#7a4a2a'); b(x + 9, y - 8, 4, 4, lum || '#8fd8ff'); };
    A.ile = function (x, y, w, herbe) { b(x, y, w, 6, herbe || '#5fbf4a'); b(x, y + 5, w, 2, '#3f9238'); for (var i = 0; i < 5; i++) b(x + w * .08 * (i + .4), y + 7 + i * 6, w * (1 - .16 * (i + .4)), 7, i % 2 ? '#8a6242' : '#9d7350'); };
    A.coeur = function (x, y, s, trou, angle, eteint) { // trou = écart entre les deux moitiés
      [-1, 1].forEach(function (k) {
        c.save(); c.translate(rond(x + k * trou / 2), rond(y)); c.rotate(k * angle);
        for (var l = 0; l < 8; l++) for (var q = 0; q < 9; q++) if (COEUR[l][q] === 'X' && coteCoeur(l, q) === k) { c.fillStyle = eteint ? (l < 2 ? '#8d8398' : l < 5 ? '#756b82' : '#5d5469') : css(teinteCoeur(l, q)); c.fillRect((q - 4.5) * s, (l - 4) * s, s + .4, s + .4); }
        c.restore();
      });
    };
    A.halo = function (x, y, r, col, a) { var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, col + '00'); c.globalAlpha = a; c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.globalAlpha = 1; };
    A.rayons = function (x, y, t, col) { c.save(); c.translate(x, y); c.rotate(t * .12); c.fillStyle = col; for (var i = 0; i < 10; i++) { c.rotate(TAU / 10); c.beginPath(); c.moveTo(0, 0); c.lineTo(-14, -190); c.lineTo(14, -190); c.fill(); } c.restore(); };
    // le héros : 4 tenues, comme dans le jeu
    A.heros = function (x, y, s, n, eclat, assis) {
      var P = [['#2f7f86', '#ff7a1a', '#4b5240', '#2a6a70', '#f1c29d'], ['#d84530', '#ffd34d', '#8a7a50', '#cdb27a', '#c68642'], ['#26345a', '#d8344a', '#1e2448', '#d8344a', '#f6d8b8'], ['#ffd34d', '#5fd2ff', '#6a3f8a', '#1c1108', '#8d5524']][n] || [], q = function (a, d, w, h, col) { b(x + a * s, y + d * s, w * s, h * s, col); };
      if (assis) { q(-4, -4, 4, 4, P[2]); q(1, -4, 4, 4, P[2]); q(-5, -2, 3, 2, '#5a3a2a'); q(3, -2, 3, 2, '#5a3a2a'); y -= 3 * s; } else { q(-3, -6, 3, 6, P[2]); q(1, -6, 3, 6, P[2]); q(-3, -1, 3, 2, '#5a3a2a'); q(1, -1, 3, 2, '#5a3a2a'); y -= 5 * s; }
      q(-4, -8, 9, 8, P[0]); q(-6, -8, 2, 6, P[0]); q(5, -8, 2, 6, P[0]); q(-6, -2, 2, 2, P[4]); q(5, -2, 2, 2, P[4]); q(-4, -9, 9, 2, P[1]);
      q(-5, -18, 11, 9, P[4]); q(-5, -20, 11, 4, P[3]); if (n === 1) q(-7, -17, 15, 1, P[3]); if (n === 3) { q(-7, -22, 4, 4, P[3]); q(4, -22, 4, 4, P[3]); } if (n === 0) { q(-4, -18, 4, 2, '#7fe6ff'); q(1, -18, 4, 2, '#7fe6ff'); }
      q(-3, -14, 2, 3, '#1b1438'); q(2, -14, 2, 3, '#1b1438'); q(-1, -11, 3, 1, '#a84a3a');
      if (eclat) { q(0, -7, 2, 3, '#ff5f9e'); q(0, -7, 1, 1, '#ffffff'); }
    };
    A.vortax = function (x, y, s, t) {
      var q = function (a, d, w, h, col) { b(x + a * s, y + d * s, w * s, h * s, col); };
      q(-13, 0, 26, 34, '#3a1a4e'); q(-10, 4, 20, 30, '#54246e'); q(-3, 6, 6, 9, '#ff6a3a'); q(-9, -16, 18, 17, '#2a1238'); q(-6, -10, 4, 3, '#ffd34d'); q(3, -10, 4, 3, '#ffd34d'); q(-7, -12, 5, 2, '#1a0a26'); q(3, -12, 5, 2, '#1a0a26'); q(-5, -4, 10, 2, '#ff6a3a');
      for (var i = 0; i < 5; i++) q(-9 + i * 4, -21 - (i % 2 ? 2 : 5) - abs(sin(t * 5 + i)) * 2, 3, 9, i % 2 ? '#ff6a3a' : '#ffb21a');
    };
    A.tresor = function (id, x, y, s) {
      var q = function (a, d, w, h, col) { b(x + a * s, y + d * s, w * s, h * s, col); };
      if (id === 'soleil') { q(-4, -4, 8, 8, '#ffc63a'); q(-2, -2, 4, 4, '#fff0a8'); [[-1, -8, 2, 3], [-1, 5, 2, 3], [-8, -1, 3, 2], [5, -1, 3, 2], [-6, -6, 2, 2], [4, -6, 2, 2], [-6, 4, 2, 2], [4, 4, 2, 2]].forEach(function (r) { q(r[0], r[1], r[2], r[3], '#ff9a2e'); }); }
      else if (id === 'boussole') { q(-4, -6, 8, 12, '#c98a3a'); q(-6, -4, 12, 8, '#c98a3a'); q(-4, -4, 8, 8, '#fff6e0'); q(-1, -4, 2, 4, '#e23b3b'); q(-1, 0, 2, 4, '#3a4f9a'); }
      else if (id === 'perle') { q(-7, 1, 14, 4, '#ff9ac0'); q(-5, 4, 10, 2, '#d8709a'); q(-3, -5, 7, 7, '#e8f8ff'); q(-2, -4, 2, 2, '#ffffff'); q(1, 0, 3, 2, '#a8d8f0'); }
      else { q(-1.5, -7, 3, 14, '#fff08a'); q(-7, -2, 14, 3, '#fff08a'); q(-4, -4, 8, 8, '#ffe04d'); q(-5, 4, 3, 3, '#fff08a'); q(2, 4, 3, 3, '#fff08a'); q(-1, -3, 2, 2, '#ffffff'); }
    };
    return A;
  }
  var SCENES = [
    function (A, t) {
      A.ciel(['#6fc6ff', '#8fd6ff', '#b0e6ff', '#d4f3ff']); A.rayons(160, 58, t, 'rgba(255,240,190,.28)'); A.nuage((t * 5) % 380 - 50, 34, 1, '#ffffff'); A.nuage((t * 3 + 210) % 380 - 50, 52, .8, '#f4fbff');
      A.mer(138, t); var c = A.b; c(20, 122, 280, 18, '#5fbf4a'); c(36, 116, 248, 8, '#6fcf58'); c(20, 138, 280, 4, '#f0dc9a'); for (var i = 0; i < 6; i++) { c(40 + i * 6, 116 - i * 7, 60 - i * 12 + 4, 8, i > 3 ? '#ffffff' : '#8d95a5'); }
      A.arbre(120, 118); A.arbre(196, 117, '#58ad3e'); A.arbre(272, 119); A.maison(136, 118, '#d8503a'); A.maison(172, 117, '#3a7ac8'); A.maison(218, 118, '#8a46d0'); A.maison(244, 118, '#e8a02e');
      A.halo(160, 60, 70, '#ff8fc0', .55); A.coeur(160, 60 + sin(t * 2) * 3, 7.5, 0, 0);
      for (i = 0; i < 9; i++) { var a = t * .8 + i * TAU / 9; c(160 + cos(a) * 56, 60 + sin(a) * 30, 3, 3, i % 2 ? '#fff3b0' : '#ffffff'); }
    },
    function (A, t) {
      A.ciel(['#1d0f36', '#33164f', '#5a1f5e', '#8a2f58']); A.etoiles(t); var f = min(1, t / 2.2), casse = t > 2.2, k = casse ? min(1, (t - 2.2) * 2) : 0, tr = casse ? 0 : sin(t * 40) * f * 2;
      A.b(0, 156, 320, 24, '#2a1a3a'); A.b(0, 154, 320, 4, '#4a2f5e'); A.halo(160, 86, 80, '#ff5f9e', .5 - k * .25);
      A.vortax(62 - k * 6, 90, 1.9, t); A.b(88 - k * 8, 104, 46 - f * 6, 9, '#3a1a4e'); A.b(126 - f * 4 - k * 14, 98, 12, 20, '#54246e');
      A.coeur(166 + tr, 86, 9, k * 26, k * .22); if (casse && t < 2.75) A.b(0, 0, 320, 180, 'rgba(255,255,255,' + max(0, .9 - (t - 2.2) * 1.7) + ')');
      if (casse) for (var i = 0; i < 16; i++) { var a = i * 2.4, r = min(130, (t - 2.2) * (50 + i * 6)); A.b(166 + cos(a) * r, 86 + sin(a) * r * .7, 4, 4, i % 2 ? '#ffc2dd' : '#ff5f9e'); }
      else for (i = 0; i < 6; i++) A.b(120 - i * 4, 78 + i * 9, 6, 2, '#ffe066');
    },
    function (A, t) {
      A.ciel(['#4a5f9e', '#7288c0', '#a3b2da', '#cfd6ec']); A.mer(150, t, '#2f6fae', '#5a9ad0'); var m = 30 * (1 - Math.exp(-t * .7));
      [[14, 112, 78, 0], [122, 96, 84, 1], [232, 116, 76, 2]].forEach(function (I) { var y = I[1] - m - I[3] * 6 * (m / 30) + sin(t * 1.4 + I[3] * 2) * 2, h = I[3] === 2 ? '#a3a3ac' : null; A.ile(I[0], y, I[2], h); A.arbre(I[0] + 16, y, h ? '#7f7f8a' : null); A.maison(I[0] + 36, y, h ? '#8b8b96' : I[3] ? '#3a7ac8' : '#d8503a'); if (I[3] < 2) A.arbre(I[0] + 64, y, '#58ad3e'); for (var i = 0; i < 4; i++) A.b(I[0] + 14 + i * 15, y + 42 + (i * 13 + t * 14) % 26, 4, 4, '#8a6242'); });
      ORDRE.forEach(function (id, i) { var u = (t * .22 + i * .25) % 1, sx = [-1, -.4, .4, 1][i], x = 160 + sx * u * 170, y = 30 - sin(u * PI) * 24 + u * 118; A.halo(x, y, 20, css(TRESORS[id].c3), .6); A.tresor(id, x, y, 1.25); });
    },
    function (A, t) {
      A.ciel(['#120c2e', '#1b1446', '#2a2060', '#3d2f7c']); A.etoiles(t); A.b(252, 18, 26, 26, '#fff3c8'); A.b(248, 23, 34, 16, '#fff3c8'); A.b(258, 24, 5, 5, '#e6d49a'); A.b(268, 33, 4, 4, '#e6d49a');
      A.nuage((t * 4) % 400 - 80, 70, 1.2, '#4f4396'); A.nuage((t * 2.5 + 190) % 400 - 70, 100, 1.5, '#5a4da6');
      var y = 140 + sin(t * 1.2) * 2; A.nuage(70, y, 5, '#b9b0ea'); A.nuage(96, y + 14, 4, '#d8d2fa'); A.b(0, 168, 320, 12, '#8f84cf'); A.halo(161, y - 34, 46 + sin(t * 3) * 6, '#ff6fa8', .75); A.heros(160, y - 6, 2.4, A.n, true, true);
      for (var i = 0; i < 7; i++) { var u = (t * .3 + i / 7) % 1; A.b(140 + i * 7, y - 30 - u * 40, 2, 2, 'rgba(255,190,220,' + (1 - u) + ')'); }
    },
    function (A, t) {
      A.ciel(['#ff9a6a', '#ffb884', '#ffd3a0', '#ffe9c4']); A.nuage((t * 4 + 60) % 380 - 50, 40, 1, '#fff6ea'); A.nuage((t * 3 + 260) % 380 - 50, 22, .8, '#fff0dc');
      [[8, 62, 52, '#d8503a', '#5fbf4a'], [258, 50, 54, '#3a7ac8', '#d8ecff'], [196, 34, 40, '#8a46d0', '#f0c870'], [66, 26, 38, '#e8a02e', '#c86a4a']].forEach(function (I, i) { var y = I[1] + sin(t * 1.3 + i) * 2; A.ile(I[0], y, I[2], I[4]); A.maison(I[0] + I[2] / 2 - 8, y, I[3], sin(t * 3 + i * 2) > -.4 ? '#ffe066' : '#c8a040'); for (var q = 1; q < 7; q++) { var u = (q + (t * 1.4) % 1) / 7; A.b(160 + (I[0] + I[2] / 2 - 160) * u, 116 + (y + 10 - 116) * u, 2, 2, '#ff5f9e'); } });
      A.ile(76, 146, 168); A.b(76, 178, 168, 4, '#8a6242'); A.arbre(92, 146); A.arbre(230, 146, '#58ad3e'); A.halo(161, 124, 26, '#ff6fa8', .6); A.heros(160, 146, 2, A.n, true);
      var am = [0, 1, 2, 3].filter(function (k) { return k !== A.n; }); am.forEach(function (k, i) { A.heros([116, 204, 136][i], 146 - abs(sin(t * 5 + i)) * (i === 2 ? 0 : 3), i === 2 ? 1.1 : 1.3, k); });
    },
    function (A, t) {
      A.ciel(['#241552', '#4a2585', '#8a3fa8', '#e0609a']); A.etoiles(t); A.rayons(160, 74, t, 'rgba(255,170,210,.16)'); A.b(0, 152, 320, 28, '#3a7a3a'); A.b(0, 150, 320, 5, '#5fbf4a'); A.b(124, 138, 72, 13, '#c8c4d8'); A.b(132, 130, 56, 9, '#e4e0f0');
      var k = .5 + .5 * sin(t * 2); A.halo(160, 74, 60 + k * 14, '#ff6fa8', .35 + k * .4); A.coeur(160, 76 + sin(t * 1.6) * 2, 8, 12 - k * 5, .07); 
      ORDRE.forEach(function (id, i) { var x = [44, 96, 224, 276][i], y = [84, 112, 112, 84][i] + sin(t * 2 + i) * 3; A.halo(x, y, 24, css(TRESORS[id].c3), .75); A.tresor(id, x, y, 1.6); });
      A.heros(66 + min(52, t * 14), 151 - abs(sin(t * 8)) * (t < 3.7 ? 3 : 0), 1.7, A.n, true);
    }
  ];

  function styles() {
    if (document.getElementById('hi-css')) return; var st = document.createElement('style'); st.id = 'hi-css';
    st.textContent = '#hi-intro{position:fixed;inset:0;z-index:55;background:radial-gradient(circle at 50% 35%,#3a2470,#120a28 75%);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.2vh,20px);padding:max(10px,env(safe-area-inset-top)) max(12px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(12px,env(safe-area-inset-left));box-sizing:border-box;font-family:var(--text,sans-serif);color:#fff;user-select:none;-webkit-user-select:none;cursor:pointer;touch-action:manipulation}' +
      '#hi-intro canvas{display:block;width:min(calc(100vw - 24px),calc((100vh - 190px)*16/9),960px);width:min(calc(100vw - 24px),calc((100dvh - 190px)*16/9),960px);aspect-ratio:16/9;image-rendering:pixelated;border:5px solid #fff3d8;border-radius:16px;box-shadow:0 8px 0 rgba(0,0,0,.45);background:#120a28}' +
      '#hi-intro p{margin:0;max-width:860px;min-height:2.6em;text-align:center;font-weight:800;font-size:clamp(17px,2.9vh,27px);line-height:1.3;text-wrap:balance;text-shadow:0 2px 0 rgba(0,0,0,.5)}' +
      '#hi-intro .hi-pied{display:flex;align-items:center;gap:18px}#hi-intro .hi-pts{display:flex;gap:7px}#hi-intro .hi-pts i{width:11px;height:11px;border-radius:3px;background:rgba(255,255,255,.28)}#hi-intro .hi-pts i.on{background:#ff6fa8}' +
      '.hi-bt{font:400 21px var(--title,sans-serif);letter-spacing:.5px;color:#1b1438;background:#ffe066;border:4px solid #1b1438;border-radius:14px;padding:8px 20px;min-height:48px;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.45);touch-action:manipulation}.hi-bt:hover{filter:brightness(1.07)}.hi-bt:focus-visible{outline:4px solid #7fe6ff;outline-offset:2px}.hi-bt.gris{background:#e9e4f6}' +
      '#hi-passer{position:absolute;top:max(12px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));background:#fff}' +
      '#hi-ecran{position:fixed;inset:0;z-index:55;background:rgba(14,8,32,.76);display:flex;align-items:center;justify-content:center;padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));box-sizing:border-box;font-family:var(--text,sans-serif);color:#2a2238;touch-action:manipulation}' +
      '#hi-ecran .hi-page{width:min(820px,100%);max-height:100%;box-sizing:border-box;display:flex;flex-direction:column;background:#fff7f0;border:5px solid #2a2238;border-radius:22px;box-shadow:0 8px 0 rgba(0,0,0,.4);overflow:hidden}' +
      '#hi-ecran .hi-tete{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:12px 16px 10px;background:#ffd9e8;border-bottom:4px solid #2a2238}#hi-ecran h2{flex:1 1 auto;margin:0;font:400 27px/1.05 var(--title,sans-serif)}#hi-ecran h2 small{display:block;font:800 15px var(--text,sans-serif);color:#a02a66;margin-top:3px}' +
      '#hi-ecran .hi-tete .hi-bt{font-size:17px;padding:5px 13px;min-height:42px;border-width:3px;box-shadow:0 3px 0 rgba(0,0,0,.3);background:#fff}#hi-ecran .hi-tete .hi-bt.on{background:#ff6fa8;color:#fff}#hi-ecran .hi-corps{overflow:auto;padding:12px 16px 14px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain}' +
      '.hi-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.hi-t{display:flex;gap:11px;align-items:flex-start;background:#fff;border:3px solid #e2d8ea;border-radius:15px;padding:9px 11px;font-weight:700;font-size:15px;line-height:1.3}.hi-t.ok{background:#fff6cf;border-color:#ffc93a}.hi-t>span{font-size:35px;line-height:1.1}.hi-t:not(.ok)>span{filter:grayscale(1);opacity:.55}.hi-t b{display:block;font:400 18px/1.15 var(--title,sans-serif)}.hi-t em{display:block;font-style:normal;color:#a02a66;font-weight:800;margin-top:3px}.hi-t em svg{width:16px;height:16px;margin-right:6px;vertical-align:-3px}.hi-t.suivant{border-color:#ff6fa8;box-shadow:0 0 0 3px #ffd0e2}' +
      '.hi-dit{margin:10px 2px 0;font-weight:800;font-size:16px;line-height:1.35}.hi-v{font:400 18px/1.15 var(--title,sans-serif);display:flex;align-items:center;gap:10px;text-align:left;background:#ffe066;color:#2a2238;border:3px solid #2a2238;border-radius:14px;padding:8px 12px;min-height:52px;cursor:pointer;box-shadow:0 3px 0 rgba(0,0,0,.3);touch-action:manipulation}.hi-v span{font-size:26px;line-height:1}.hi-v[disabled]{background:#ece6f0;color:#7d728c;border-color:#c9bfd4;box-shadow:none;cursor:default}.hi-v:focus-visible{outline:4px solid #2a8fff;outline-offset:1px}.hi-v small{display:block;font:700 12.5px var(--text,sans-serif);opacity:.75;margin-top:2px}' +
      '.hi-dit .hi-bt{font-size:17px;min-height:44px;padding:5px 16px}#hi-ecran.hi-appel .hi-page{width:min(560px,100%);text-align:center}#hi-ecran.hi-appel .hi-corps{display:flex;flex-wrap:wrap;gap:12px;justify-content:center;align-items:center;font-weight:800;font-size:18px;line-height:1.35}#hi-ecran.hi-appel p{flex:1 1 100%;margin:0}' +
      '#av-carnet .hi-cc{background:#ffe3ee;border:3px solid #ff8fbd;border-radius:14px;padding:7px 10px;margin:6px 0 10px}#av-carnet .hi-cc h3{margin:0 0 5px;color:#a02a66}' +
      '@media(max-height:480px){#hi-intro{gap:7px}#hi-intro canvas{width:min(calc(100vw - 24px),calc((100vh - 134px)*16/9));width:min(calc(100vw - 24px),calc((100dvh - 134px)*16/9));border-width:4px}#hi-intro p{font-size:16px;min-height:0;max-width:760px}#hi-intro .hi-bt{font-size:18px;min-height:44px;padding:4px 16px}#hi-ecran h2{font-size:21px}#hi-ecran h2 small{font-size:13px;margin-top:1px}#hi-ecran .hi-tete{padding:6px 12px;flex-wrap:nowrap;gap:7px}#hi-ecran .hi-tete .hi-bt{font-size:15px;padding:3px 10px;white-space:nowrap}#hi-ecran .hi-corps{padding:8px 12px 10px}.hi-t{font-size:13.5px;padding:6px 9px;line-height:1.22}.hi-t b{font-size:16px}.hi-t>span{font-size:28px}.hi-g{gap:7px}.hi-v{font-size:15.5px;min-height:44px;padding:5px 10px}.hi-dit{font-size:14px;margin-top:7px}}' +
      '@media(max-width:620px){.hi-g{grid-template-columns:1fr}#hi-ecran .hi-tete{flex-wrap:wrap}#hi-ecran h2{flex-basis:100%}}@media(prefers-reduced-motion:no-preference){#hi-intro p{animation:hi-mot .45s ease}@keyframes hi-mot{0%{opacity:0;transform:translateY(8px)}}}';
    document.head.appendChild(st);
  }

  // l'introduction : fin() est toujours appelé une fois (à la fin, ou avec « Passer »)
  function intro(game, fin) {
    styles(); var el = document.createElement('div'), n = -1, t0 = 0, raf = 0, fini = false, calme = false; try { calme = matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { }
    el.id = 'hi-intro'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', "L'histoire de Mega Choops");
    el.innerHTML = '<button id="hi-passer" class="hi-bt">Passer ⏭</button><canvas width="640" height="360"></canvas><p aria-live="polite"></p><div class="hi-pied"><div class="hi-pts">' + TEXTES.map(function () { return '<i></i>'; }).join('') + '</div><button class="hi-bt" id="hi-suite">Suite ▶</button></div>';
    document.body.appendChild(el); var cv = el.querySelector('canvas'), A = dessinateur(cv), p = el.querySelector('p'), bt = el.querySelector('#hi-suite'), pts = el.querySelectorAll('.hi-pts i'); A.n = game.player.character || 0;
    function son(q, o) { try { game.audio.play(q, o); } catch (e) { } }
    function finir() { if (fini) return; fini = true; cancelAnimationFrame(raf); removeEventListener('keydown', touche, true); el.remove(); fin(); }
    function va(k) { if (k >= TEXTES.length) { son('victory'); return finir(); } n = max(0, k); t0 = performance.now(); el._crac = false; p.textContent = TEXTES[n].replace('{nom}', HEROS[A.n] || 'Léo'); p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; bt.textContent = n === TEXTES.length - 1 ? "C'est parti ! 🚀" : 'Suite ▶'; for (var i = 0; i < pts.length; i++) pts[i].className = i <= n ? 'on' : ''; peindre(); }
    function peindre() { var t = (performance.now() - t0) / 1000; if (calme) t = 3.2; A.c.setTransform(2, 0, 0, 2, 0, 0); SCENES[n](A, t); if (n === 1 && t > 2.2 && !el._crac) { el._crac = true; son('gate', { pitch: .6 }); } }
    function boucle() { if (fini) return; try { peindre(); } catch (e) { } raf = requestAnimationFrame(boucle); }
    function touche(e) { if (e.ctrlKey || e.metaKey || e.altKey || e.code === 'Tab') return; e.stopImmediatePropagation(); if (e.repeat) return; e.preventDefault(); if (e.code === 'Escape') return finir(); if (e.code === 'ArrowLeft' || e.code === 'Backspace') return va(n - 1); if ((e.code === 'Enter' || e.code === 'Space') && document.activeElement && document.activeElement.id === 'hi-passer') return finir(); if (['Enter', 'NumpadEnter', 'Space', 'ArrowRight', 'KeyE'].indexOf(e.code) >= 0) { son('click'); va(n + 1); } }
    el.addEventListener('click', function (e) { e.stopPropagation(); if (e.target.id === 'hi-passer') return finir(); son('click'); va(n + 1); });
    addEventListener('keydown', touche, true); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); va(0); boucle(); return { finir: finir, va: va, el: el };
  }

  // =====================================================================================
  //  2. LES MODÈLES : le cœur, les socles, les trésors, la Pierre de Voyage, Papi Quartz
  // =====================================================================================
  function matCristal(K, col) { return new K.Lambert({ vertexColors: true, color: 0xffffff, emissive: col, emissiveIntensity: .1 }); }
  function moitie(K, parent, k, mat) {
    var L = [], s = .62; for (var l = 0; l < 8; l++) for (var c = 0; c < 9; c++) if (COEUR[l][c] === 'X' && coteCoeur(l, c) === k) {
      var bord = l === 0 || l > 5 || c === 0 || c === 8 || (l === 1 && (c === 3 || c === 5)), prof = bord ? .75 : l > 1 && l < 5 && c > 1 && c < 7 ? 1.75 : 1.3, n = teinteCoeur(l, c); if ((l * 5 + c * 3) % 7 === 0) n = l < 4 ? 0xffa8cc : 0xff5f9e;
      L.push([s, s, prof, (c - 4) * s, (3.5 - l) * s, 0, n]);
    }
    // quelques pointes de cristal qui dépassent
    [[-1, -2.7, 1.2, .5], [-1, -2.3, -.5, .8], [1, 2.8, .9, -.5], [1, 2.2, -.8, -.8]].forEach(function (q) { if (q[0] === k) L.push([.34, 1, .34, q[1], q[2], .35, 0xffc2dd, .3, .6, q[3]], [.2, .5, .2, q[1] + (k < 0 ? -.32 : .32), q[2] + .55, .5, 0xffffff, .3, .6, q[3]]); });
    var g = K.Ln(parent, L, 0, 0, 0, mat); return g;
  }
  var MINI = {
    soleil: function () { var L = [[.62, .62, .18, 0, 0, 0, 0xffc63a], [.62, .62, .16, 0, 0, 0, 0xffb02e, 0, 0, .785], [.36, .36, .26, 0, 0, 0, 0xfff0a8]]; for (var i = 0; i < 8; i++) { var a = i * TAU / 8; L.push([.12, .3, .1, -sin(a) * .62, cos(a) * .62, 0, i % 2 ? 0xff9a2e : 0xffd34d, 0, 0, a]); } return L; },
    boussole: function () { return [[.9, .9, .16, 0, 0, 0, 0xb97a2e], [.9, .9, .15, 0, 0, 0, 0xc98a3a, 0, 0, .785], [.68, .68, .22, 0, 0, 0, 0xfff6e0], [.12, .36, .28, .06, .15, 0, 0xe23b3b, 0, 0, -.35], [.12, .36, .28, -.06, -.15, 0, 0x3a4f9a, 0, 0, -.35], [.2, .16, .14, 0, .7, 0, 0xffd34d]]; },
    perle: function () { var L = [[.56, .56, .56, 0, .12, 0, 0xf4fcff], [.44, .7, .44, 0, .12, 0, 0xe0f4ff], [.7, .44, .44, 0, .12, 0, 0xe8f8ff], [.44, .44, .7, 0, .12, 0, 0xd4eefa], [.16, .16, .1, -.12, .3, -.32, 0xffffff]]; for (var i = -2; i <= 2; i++) L.push([.22, .12, .8 - abs(i) * .12, i * .23, -.36 + abs(i) * .07, 0, i % 2 ? 0xff9ac0 : 0xffb8d4, 0, 0, i * .22], [.22, .9 - abs(i) * .16, .1, i * .23, .1, .42, i % 2 ? 0xff9ac0 : 0xffb8d4, .25, 0, -i * .12]); return L; },
    etoile: function () { var L = [[.52, .52, .3, 0, 0, 0, 0xffe04d], [.52, .52, .28, 0, 0, 0, 0xffe04d, 0, 0, .785], [.22, .22, .4, 0, 0, 0, 0xffffff]]; for (var i = 0; i < 5; i++) { var a = i * TAU / 5; L.push([.3, .34, .22, -sin(a) * .42, cos(a) * .42, 0, 0xfff08a, 0, 0, a], [.16, .24, .16, -sin(a) * .68, cos(a) * .68, 0, 0xfff6c0, 0, 0, a]); } return L; }
  };
  function mSocle(K, col) {
    var g = new K.Group(); K.Ln(g, [[1.3, .28, 1.3, 0, .14, 0, 0xb8b2c8], [1.02, .2, 1.02, 0, .36, 0, 0x8f88a4], [.74, .9, .74, 0, .85, 0, 0xd8d3e4], [1, .2, 1, 0, 1.36, 0, 0xb8b2c8], [.16, .5, .04, 0, .85, -.385, 0x8f88a4], [.16, .5, .04, 0, .85, .385, 0x8f88a4]]);
    var m = new K.Mesh(new K.Cyl(.42, .42, .07, 16), new K.Basic({ color: 0x4a4458 })); m.position.y = 1.48; g.add(m); g.userData = { rond: m, col: col }; return g;
  }
  function mPierre(K) {
    var g = new K.Group(), cr = new K.Group(); K.Ln(g, [[1.2, .24, 1.2, 0, .12, 0, 0xb8b2c8], [.8, .3, .8, 0, .36, 0, 0xd8d3e4], [.9, .1, .9, 0, .55, 0, 0x8f88a4]]); g.add(cr); cr.position.y = 1.35;
    K.Ln(cr, [[.34, .7, .34, 0, 0, 0, 0xff6fa8, 0, .785, 0], [.24, .3, .24, 0, .46, 0, 0xffc2dd, 0, .785, 0], [.24, .3, .24, 0, -.46, 0, 0xd83a80, 0, .785, 0], [.14, .3, .14, .34, -.1, 0, 0xffa8cc, 0, .5, -.3], [.14, .26, .14, -.32, .12, .06, 0xffa8cc, 0, .5, .3]], 0, 0, 0, matCristal(K, 0xff4f94)).children[0].material.emissiveIntensity = .5;
    var b = K.beam(0xff8fbd, 6, .22); b.position.y = 5; g.add(b); g.userData = { cr: cr }; return g;
  }
  function mQuartz(K) {
    var m = OC.perso(K, { peau: 0xe8b890, haut: 0x5a4596, bas: 0x4a3a80, chaussures: 0x3a2a5a, ceinture: 0xffd34d, barbe: 0xc8ecff, moustache: 0xe6f7ff, chauve: 1, taille: 1.02 }), u = m.userData;
    K.Ln(u.head, [[.4, .3, .1, 0, -.12, -.27, 0xb0e0ff], [.24, .24, .09, 0, -.34, -.27, 0x9fd4ff], [.12, .28, .12, 0, .66, .02, 0xff8fbd, 0, .5, 0], [.1, .2, .1, -.16, .6, .04, 0xffc2dd, 0, .5, .4], [.1, .2, .1, .16, .6, .04, 0xffc2dd, 0, .5, -.4], [.16, .07, .05, -.14, .5, -.27, 0xe6f7ff, 0, 0, .15], [.16, .07, .05, .14, .5, -.27, 0xe6f7ff, 0, 0, -.15], [.22, .025, .03, -.14, .24, -.3, 0xffd34d], [.22, .025, .03, .14, .24, -.3, 0xffd34d], [.025, .2, .03, -.25, .34, -.3, 0xffd34d], [.025, .2, .03, .25, .34, -.3, 0xffd34d], [.08, .025, .03, 0, .34, -.3, 0xffd34d], [.6, .2, .16, 0, .24, .24, 0xd8f0ff]]);
    K.Ln(u.body, [[.74, .3, .46, 0, .44, 0, 0x5a4596], [.8, .1, .5, 0, .28, 0, 0xffd34d], [.2, .5, .04, 0, .86, -.225, 0x7a62c0]]);
    K.Ln(u.armR, [[.08, 1.9, .08, .02, -.28, -.2, 0x7a4a2a], [.24, .4, .24, .02, .82, -.2, 0xff6fa8, 0, .785, 0], [.14, .16, .14, .02, 1.08, -.2, 0xffc2dd, 0, .785, 0]]);
    return m;
  }

  // =====================================================================================
  //  3. LE MODULE
  // =====================================================================================
  var M, QUI = { ico: '💎', nom: 'Papi Quartz', col: '#7a4ac0', pitch: .62 };
  function S() { return M.s; }
  function nb(O) { return O.nbReliques(); }
  function suivant(O) { for (var i = 0; i < ORDRE.length; i++) if (!O.s.rel[ORDRE[i]]) return ORDRE[i]; return null; }
  function vaincu(b) { var I = OC.j.I; return !!(I.bossesDone && I.bossesDone.has && I.bossesDone.has(b)); }
  function gris() { var p = OC.j.game.part2, q = p && (p.q || p.s); return !!(q && q.done); }

  // ---------- trouver une place libre et plate sur l'île de départ ----------
  function trouverPlace(O) {
    var g = O.game, W = O.W, me = g.meta, sp = me.spawn, isl = (me.islands || []).filter(function (i) { return i.id === 'depart'; })[0] || { x: 0, z: 0, y: 75, r: 36 }, v = O.v, N = 42, T = [], x, z, i, j;
    if (REG.PLACE) return { x: REG.PLACE[0], z: REG.PLACE[1], y: (W.topAt(bas(REG.PLACE[0]), bas(REG.PLACE[1]), isl.y + 30, isl.y - 10)) + 1 };
    var ev = [[sp.x, sp.z, REG.PRES], [-12, 16, 13]], add = function (p, r) { if (p && p.x != null && (p.y == null || p.y > 60 && p.y < 120)) ev.push([p.x, p.z, r]); };
    var A = g.aventures; if (A) { (A.npcs || []).forEach(function (n) { add(n, 9); }); (A.perchoirs || []).forEach(function (n) { add(n, 5); }); (A.pieces || []).forEach(function (n) { add(n, 4.5); }); (A.croix || []).forEach(function (n) { add(n, 7); }); }
    if (g.boutique) (g.boutique.gens || []).forEach(function (n) { add(n, 11); }); (g.vehicles.list || []).forEach(function (q) { add(q.pos, q.kind === 'plane' ? 13 : 9); }); add(me.portal, 11); add(me.plane, 13); (me.pads || []).forEach(function (q) { add(q, 8); }); (me.campfires || []).forEach(function (q) { add(q, 6); }); (me.chests || []).forEach(function (q) { add(q, 6); }); (me.signs || []).forEach(function (q) { add(q, 5); }); ((g.secrets && g.secrets.quizzes) || []).forEach(function (q) { add(q, 9.5); });
    (g.pickups.loot || []).forEach(function (l) { if (l.mesh) add(l.mesh.position, 5); }); var am = g.amis; if (am && am.items) ['oeuf', 'pirate'].forEach(function (k) { (am.items[k] || []).forEach(function (m) { add(m.position, 5); }); });
    try { (window.MCGrandMonde.j.vues || []).forEach(function (q) { add(q.q, 7); }); } catch (e) { }
    var h = function (a, b) { return a < -N || b < -N || a > N || b > N ? -1 : T[(b + N) * (2 * N + 1) + a + N]; };
    for (z = -N; z <= N; z++) for (x = -N; x <= N; x++) { var y = W.topAt(isl.x + x, isl.z + z, isl.y + 30, isl.y - 8); T.push(y >= 0 && W.get(isl.x + x, y, isl.z + z) === v.GRASS ? y : -1); }
    var best = null, note = 1e9;
    for (z = -36; z <= 36; z++) for (x = -36; x <= 36; x++) {
      var y0 = h(x, z), X = isl.x + x + .5, Z = isl.z + z + .5; if (y0 < 0 || abs(y0 + 1 - sp.y) > 4) continue; var ok = true;
      for (i = 0; ok && i < ev.length; i++) if (hyp(X - ev[i][0], Z - ev[i][1]) < ev[i][2]) ok = false; if (!ok) continue;
      var mal = 0; for (j = -7; j <= 7; j++) for (i = -7; i <= 7; i++) { var d = hyp(i, j); if (d > 7.3) continue; if (h(x + i, z + j) !== y0) mal += d < 4.9 ? 3 : 1; }
      var no = hyp(X - sp.x, Z - sp.z) * .5 + mal * 1.2; if (no < note) { note = no; best = { x: X, y: y0 + 1, z: Z, note: mal }; }
    }
    return best;
  }

  // ---------- construire le monument et Papi Quartz ----------
  function batir(O) {
    var K = O.K, s = S(), pl = s.place, g = O.game, sp = g.meta.spawn; if (pl && O.W.topAt(bas(pl.x), bas(pl.z), pl.y + 3, pl.y - 6) + 1 !== pl.y) pl = null;   // la place gardée n'est plus bonne : on en cherche une autre
    pl = pl || trouverPlace(O); if (!pl) { M.sansPlace = true; return; } s.place = { x: pl.x, y: pl.y, z: pl.z }; M.p = pl;
    var G = M.g = new K.Group(); G.position.set(pl.x, pl.y, pl.z); var face = M.face = Math.atan2(-(sp.x - pl.x), -(sp.z - pl.z)); G.rotation.y = face; O.racine.add(G);   // le cœur regarde le départ
    // le socle rond, des marches, une couronne de petits cristaux
    var L = [], i, a; [[2.5, .3, .15, 0xb8b2c8], [2.05, .3, .42, 0xd8d3e4], [1.5, .34, .72, 0xb8b2c8]].forEach(function (q) { for (i = 0; i < 4; i++) L.push([q[0] * 1.84, q[1], q[0] * .78, 0, q[2], 0, q[3], 0, i * PI / 4, 0]); });
    for (i = 0; i < 10; i++) { a = i * TAU / 10 + .3; L.push([.2, .5 + (i % 3) * .22, .2, cos(a) * 1.7, .8, sin(a) * 1.7, i % 2 ? 0xffa8cc : 0xc9a2ff, sin(a) * .3, a, -cos(a) * .3]); }
    for (i = 0; i < 8; i++) { a = i * TAU / 8 + .39; L.push([.12, .05, .9, cos(a) * 2.05, .59, sin(a) * 2.05, 0xffd34d, 0, -a + PI / 2, 0]); }
    K.Ln(G, L);
    M.mat = matCristal(K, 0xff3d88); var H = M.coeur = new K.Group(); H.position.y = 4.3; G.add(H); M.mg = moitie(K, H, -1, M.mat); M.md = moitie(K, H, 1, M.mat);
    M.eclats = new K.Group(); G.add(M.eclats); M.eclats.position.y = 4.2; var E = []; for (i = 0; i < 9; i++) { a = i * TAU / 9; E.push([.22 + i % 3 * .08, .5, .22, cos(a) * (3.3 + i % 2 * .5), sin(a * 2) * 1.2, sin(a) * (3.3 + i % 2 * .5), i % 2 ? 0xffc2dd : 0xff6fa8, a, a * 2, .6]); } K.Ln(M.eclats, E, 0, 0, 0, M.mat);
    M.rayon = K.beam(0xff8fbd, 60, .9); M.rayon.position.y = 37; G.add(M.rayon);
    M.socles = ORDRE.map(function (id, k) {
      var an = PI / 4 + k * PI / 2, r = 4.3, sx = cos(an) * r, sz = sin(an) * r, m = mSocle(K, TRESORS[id].c3); m.position.set(sx, 0, sz); G.add(m);
      var mi = new K.Group(), mt = matCristal(K, TRESORS[id].c3); K.Ln(mi, MINI[id](), 0, 0, 0, mt); mi.position.set(sx, 2.35, sz); G.add(mi); var b = K.beam(TRESORS[id].c3, 9, .3); b.position.set(sx, 6, sz); G.add(b);
      return { id: id, m: m, mini: mi, mat: mt, b: b, x: pl.x + cos(face) * sx + sin(face) * sz, z: pl.z - sin(face) * sx + cos(face) * sz, lx: sx, lz: sz };
    });
    var et = M.etiq = K.label('💗 Le Grand Cœur', '#ffd0e4', 1.5); et.position.set(0, 8.3, 0); G.add(et);
    M.toursion = 0;
    // Papi Quartz, devant le monument, un peu sur le côté
    var pq = null; [.62, -.62, .95, -.95, 1.4, -1.4, 0].some(function (da) { return [6.6, 7.4, 5.9].some(function (r) { var q = face + da, x = pl.x - sin(q) * r, z = pl.z - cos(q) * r, y = O.sol(x, z, pl.y + 3, pl.y - 3); if (y == null || abs(y - pl.y) > 1) return false; if (O.W.solid(x, y + .5, z) || O.W.solid(x, y + 1.5, z)) return false; pq = { x: x, y: y, z: z }; M.cote = da < 0 ? -1 : 1; return true; }); });
    pq = pq || { x: pl.x - sin(face) * 6, y: pl.y, z: pl.z - cos(face) * 6 };
    M.sage = O.pnj({ id: 'quartz', nom: QUI.nom, ico: QUI.ico, col: QUI.col, pitch: QUI.pitch, modele: mQuartz(K), x: pq.x, y: pq.y, z: pq.z, yaw: Math.atan2(-(sp.x - pq.x), -(sp.z - pq.z)), parler: function () { parler(O); }, marque: function () { return !S().sage || nouveaux(O).length || (nb(O) === 4 && !S().finale) ? '!' : null; } });
    // l'arrivée des voyages : devant le cœur, tourné vers lui
    var QZ = (g.secrets && g.secrets.quizzes) || [], ar = null; [0, .2, .38, 1.25, 1.57, 1.8, 2.7, 3.1].some(function (da) { return [1, -1].some(function (sg) { return [8, 7].some(function (r) { var q = face - da * sg * (M.cote || 1), x = pl.x - sin(q) * r, z = pl.z - cos(q) * r, y = O.sol(x, z, pl.y + 4, pl.y - 4); if (y == null || abs(y - pl.y) > 1 || hyp(x - pq.x, z - pq.z) < 3 || QZ.some(function (k) { return hyp(k.x + .5 - x, k.z + .5 - z) < 4.4 && abs(k.y - y) < 6; })) return false; ar = { x: x, y: y, z: z, yaw: q + PI }; return true; }); }); });
    M.arr = ar || { x: pl.x - sin(face) * 8, y: pl.y, z: pl.z - cos(face) * 8, yaw: face + PI };
    M.bati = true; etat(O);
  }
  function nouveaux(O) { var f = S().fel; return ORDRE.filter(function (k) { return O.s.rel[k] && !f[k]; }); }

  // remettre le monument dans l'état de la sauvegarde
  function etat(O) {
    if (!M.bati || M.film) return; var n = nb(O), fin = S().finale;
    M.socles.forEach(function (q) { allumer(q, !!O.s.rel[q.id]); }); souder(fin ? 1 : 0); briller(fin ? 1 : n / 4 * .55); M.eclats.visible = !fin; M.rayon.visible = true;
  }
  function allumer(q, oui) { q.m.userData.rond.material.color.set(oui ? q.m.userData.col : 0x4a4458); q.mat.color.set(oui ? 0xffffff : 0x4e4860); q.mat.emissiveIntensity = oui ? .3 : 0; q.b.visible = oui; q.ok = oui; }
  function souder(k) { var e = .52 * (1 - k), a = .13 * (1 - k); M.mg.position.set(-e, 0, 0); M.md.position.set(e, -.18 * (1 - k), 0); M.mg.rotation.z = a; M.md.rotation.z = -a; }
  function briller(k) { M.k = k; }

  // ---------- parler à Papi Quartz ----------
  function dire(O, lignes, fin) {
    var A = O.game.aventures; if (A && A.dire && A.dlg) { O.finDire(); A.dire(M.sage, lignes, fin); return; }
    var t = lignes.map(function (l) { return typeof l === 'string' ? l : l.q; })[0]; O.dire(M.sage, t, 10); if (fin) fin();
  }
  function choixVoyage(O) { return [['🐚 Au port', function () { voyager(O, 'port'); }], ["🌴 À l'oasis", function () { voyager(O, 'oasis'); }], ['Plus tard', "Tu as raison, prends ton temps. Quand tu voudras, demande-moi « Voyager » : je connais aussi une jolie ville au bord de la mer."]]; }
  function parler(O) {
    var s = S(), n = nb(O), nv = nouveaux(O), L = [], sv = suivant(O);
    if (n === 4 && !s.finale) { s.sage = 1; nv.forEach(function (k) { s.fel[k] = 1; }); dire(O, ["Les 4 Trésors ! Tu les as tous ! Attends, j'essuie mes lunettes... Non, ce sont mes yeux.", "Recule un peu. Je crois que le Grand Cœur t'a reconnu."], function () { finale(O); }); return; }
    if (!s.sage) {
      s.sage = 1; s.vus.port = s.vus.port || 1; s.vus.oasis = s.vus.oasis || 1; s.vus.ville = s.vus.ville || 1;
      L = ["Oh ! Cette petite lumière autour de ton cou... C'est bien toi ! Je t'attends depuis mille ans. Bon, depuis mardi. Mais c'était long.",
        "Je suis Papi Quartz, le dernier gardien du Grand Cœur. Avant, ce cristal tenait ensemble le ciel, la terre et la mer.",
        "Vortax était mon élève. Il a voulu garder toute la lumière pour lui. Il a tiré... CRAC ! Et les îles se sont envolées.",
        "Pour le rallumer, il faut les 4 Trésors des Anciens : un dans le désert, un chez les pirates, un sous la mer, et un tout au fond du noir."];
      if (n) { nv.forEach(function (k) { s.fel[k] = 1; }); L.push('Mais... tu en as déjà ' + n + ' ! Eh bien, tu ne perds pas de temps, toi !'); }
      if (vaincu('vortax')) L.push("Et tu as même battu Vortax ! Alors plus personne ne peut nous empêcher de réparer le Cœur.");
      L.push({ q: 'Mes cristaux font voyager en un clin d\'œil. Tu veux partir tout de suite ?', r: choixVoyage(O) }); dire(O, L); O.sauver(); return;
    }
    if (nv.length) {
      nv.forEach(function (k) { s.fel[k] = 1; }); var der = nv[nv.length - 1];
      L.push({ soleil: "Le Soleil de Sable ! Sens comme il est chaud. Le Grand Cœur a frissonné, tu as vu ?", boussole: "La Boussole des Pirates ! Elle montre toujours le chemin du Cœur. Et Barbe-Corail te l'a DONNÉE ? Quel charmeur, celui-là !", perle: "La Perle d'Atlantis ! On entend la mer chanter dedans. Écoute... Ah non, c'est mon ventre.", etoile: "L'Étoile des Profondeurs ! Tu es descendu dans le noir tout au fond. Moi, je dors encore avec une veilleuse." }[der]);
      L.push('Regarde, son socle s\'allume ! ' + n + ' sur 4. ' + ['', 'Le Cœur commence à battre, tout doucement.', 'La moitié ! Le Cœur est déjà tout tiède.', 'Plus qu\'un seul ! Le Cœur bat si fort que je n\'arrive plus à faire la sieste.', ''][n]);
      O.payer(REG.CADEAU * nv.length, 'Le cadeau de Papi Quartz'); O.sauver();
    } else if (n === 4) {
      dire(O, [["Le ciel, la terre et la mer se parlent de nouveau. Et tout ça grâce à un petit éclat autour d'un petit cou.", "Vortax ne savait pas une chose : une lumière qu'on garde pour soi s'éteint. Une lumière qu'on partage grandit.", "Je vais enfin prendre ma retraite. Non, je plaisante : qui raconterait l'histoire ?"][(M.q = (M.q || 0) + 1) % 3], { q: 'Où veux-tu aller, gardien du Grand Cœur ?', r: [['✨ Voyager', function () { ecran(O, 'voyage'); }], ['📖 Revoir l\'histoire', function () { revoir(O); }], ['Au revoir', null]] }]); return;
    } else L.push([["Ah, te revoilà ! Le Cœur s'ennuyait. Moi aussi, un peu.", "Avant, on allait du ciel à la mer à pied, avec un pique-nique. Tu verras, ça reviendra.", "Tes amis, les marchands, les pirates... Avant, on était tous voisins. Tu nous rapproches un peu plus à chaque Trésor."], ["Un Trésor sur 4 ! J'ai retrouvé une dent. Elle n'a rien à voir, mais je suis content.", "Le Cœur bat déjà un peu. Pose l'oreille dessus, tu verras !"], ["Deux Trésors ! La moitié du chemin, c'est là que les héros mangent un goûter.", "Le soir, on voit des îles se rapprocher. Un tout petit peu."], ["Plus qu'un ! Je n'ose même plus aller faire pipi, j'ai peur de rater ça."]][n][(M.q = (M.q || 0) + 1) % [3, 2, 2, 1][n]]);
    if (vaincu('vortax') && !s.vortax) { s.vortax = 1; L.push("Tu as battu Vortax ! Il n'était pas méchant quand il était petit. Il avait juste oublié de partager. Peut-être qu'un jour il s'en souviendra."); }
    if (gris() && !s.gris) { s.gris = 1; L.push("Et le Royaume Grisaille a retrouvé ses couleurs ! C'est Mornax, le frère de Vortax, qui les avait emportées. Le monde se répare, morceau par morceau."); }
    L.push({ q: 'Qu\'est-ce que je peux faire pour toi ?', r: [['🧭 Quel Trésor chercher ?', function () { conseil(O, sv); }], ['✨ Voyager', function () { ecran(O, 'voyage'); }], ['📖 L\'histoire', function () { raconter(O); }]] }); dire(O, L);
  }
  function conseil(O, id) {
    var T = TRESORS[id], c = cible(id, O), r = id === 'soleil' ? 'oasis' : id === 'boussole' ? (S().vus.crane ? 'crane' : 'port') : id === 'perle' ? (S().vus.atlantis ? 'atlantis' : 'port') : (S().vus.fosse ? 'fosse' : 'ville');
    dire(O, [T.aide(O), 'C\'est ' + c.txt + (c.d < 60 ? ' ' : ' d\'ici. ') + (r === 'port' ? 'Je peux t\'envoyer au port, d\'où partent les bateaux.' : 'Je peux te rapprocher !'), { q: 'On y va ?', r: [['✨ Oui : ' + lieu(r).nom, function () { voyager(O, r); }], ['🗺️ Voir les 4 Trésors', function () { ecran(O, 'tresors'); }], ['Plus tard', null]] }]);
  }
  function raconter(O) {
    dire(O, ["Au début, il n'y avait qu'un seul pays, et le Grand Cœur au milieu. Le ciel, la terre et la mer se tenaient par la main.", "Vortax et Mornax, son frère, étaient mes élèves. Un jour, Vortax a voulu le Cœur pour lui tout seul. Il l'a brisé en deux.",
      "Les îles se sont envolées. La mer est montée. Et Mornax a emporté des couleurs dans un royaume tout gris.", "Le plus petit éclat, lui, est tombé dans les nuages, près d'un enfant endormi. Il l'a gardé au chaud toute la nuit. Tu devines qui c'était ?", { q: 'Tu veux revoir l\'histoire en images ?', r: [['📖 Oui !', function () { revoir(O); }], ['Non merci', null]] }]);
  }

  // ---------- les écrans : on met le jeu en pause, comme la boutique ----------
  function ouvrir(O) { var I = O.I; if (M.ec || I.mode !== 'playing') return false; I.mode = 'paused'; if (O.game.input.unlock) O.game.input.unlock(); if (O.game.audio.setEngine) O.game.audio.setEngine(null); return true; }
  function fermer(O) { if (!M.ec) return; M.ec.remove(); M.ec = null; removeEventListener('keydown', M.tch, true); if (O.I.mode === 'paused') O.game.resume(); }
  function revoir(O) { if (M.ec) { M.ec.remove(); M.ec = null; removeEventListener('keydown', M.tch, true); } else if (!ouvrir(O)) return;   // depuis l'écran : le jeu reste en pause
    M.ec = { remove: function () { } }; M.tch = function () { }; intro(O.game, function () { fermer(O); }); }
  function clavier(O, el) {
    M.tch = function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return; var c = e.code, B = [].slice.call(el.querySelectorAll('button:not([disabled])')), i = B.indexOf(document.activeElement); if (c === 'Tab') return; e.stopImmediatePropagation(); e.preventDefault(); if (e.repeat) return;
      if (c === 'Escape' || c === 'KeyJ' || c === 'KeyE' && i < 0) return fermer(O);
      if (c === 'ArrowRight' || c === 'ArrowDown') B[(i + 1) % B.length].focus(); else if (c === 'ArrowLeft' || c === 'ArrowUp') B[(i - 1 + B.length) % B.length].focus(); else if ((c === 'Enter' || c === 'NumpadEnter' || c === 'Space' || c === 'KeyE') && i >= 0) B[i].click();
    }; addEventListener('keydown', M.tch, true);
  }
  function cartes(O, sv) {
    return ORDRE.map(function (id) { var T = TRESORS[id], ok = O.s.rel[id], c = cible(id, O); return '<div class="hi-t' + (ok ? ' ok' : id === sv ? ' suivant' : '') + '"><span>' + T.ico + '</span><div><b>' + esc(T.nom) + (ok ? ' ✅' : '') + '</b>' + (ok ? 'Retrouvé ! Son socle brille au monument.' : esc(T.lieu.charAt(0).toUpperCase() + T.lieu.slice(1)) + '. ' + esc(T.court) + '<em>' + (c.deg == null ? '' : '<svg viewBox="0 0 20 20" aria-hidden="true" style="transform:rotate(' + rond(c.deg) + 'deg)"><path d="M10 1l8 9h-5v9H7v-9H2z" fill="#ff3d88"/></svg>') + esc(c.txt) + '</em>') + '</div></div>'; }).join('');
  }
  function ecran(O, onglet) {
    if (!M.ec && !ouvrir(O)) return; var s = S(), n = nb(O), sv = suivant(O), el = M.ec; styles();
    if (!el) { el = M.ec = document.createElement('div'); el.id = 'hi-ecran'; document.body.appendChild(el); clavier(O, el); el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button'); if (!b) { if (e.target === el) fermer(O); return; } if (b.disabled) return; O.son('click'); var a = b.dataset.a; if (a === 'x') fermer(O); else if (a === 'intro') revoir(O); else if (a === 'go') { fermer(O); voyager(O, b.dataset.l); } else ecran(O, a); }); }
    var h = '<div class="hi-page"><div class="hi-tete"><h2>💗 Le Grand Cœur<small>Trésors des Anciens : ' + n + ' / 4</small></h2><button class="hi-bt' + (onglet === 'tresors' ? ' on' : '') + '" data-a="tresors">🧭 Trésors</button><button class="hi-bt' + (onglet === 'voyage' ? ' on' : '') + '" data-a="voyage">✨ Voyager</button><button class="hi-bt" data-a="x" aria-label="Fermer">✖</button></div><div class="hi-corps">';
    if (onglet === 'voyage') {
      var p = O.game.player.pos, ici = M.arr && hyp(p.x - M.arr.x, p.z - M.arr.z) < 24 && p.y > 60 ? 'maison' : null; if (!ici && p.y < 60) LIEUX.forEach(function (l) { if (l.x != null && hyp(p.x - l.x, p.z - l.z) < l.r) ici = ici || l.id; });
      var con = LIEUX.filter(function (l) { return l.id === 'maison' ? M.arr : s.vus[l.id]; }), reste = LIEUX.length - con.length;
      h += '<div class="hi-g">' + con.map(function (l) { return '<button class="hi-v" data-a="go" data-l="' + l.id + '"' + (l.id === ici ? ' disabled' : '') + '><span>' + l.ico + '</span><div>' + esc(l.nom) + (l.id === ici ? '<small>Tu es ici</small>' : '') + '</div></button>'; }).join('') + '</div>';
      h += '<p class="hi-dit">' + (reste ? '🗺️ Encore ' + reste + ' lieu' + (reste > 1 ? 'x' : '') + ' à découvrir ! Vas-y une fois à pied, à la nage ou en bateau : il s\'ajoutera ici.' : '🗺️ Tu as découvert tous les lieux du voyage. Bravo !') + '</p>';
    } else {
      h += '<div class="hi-g">' + cartes(O, sv) + '</div><p class="hi-dit">' + (n === 4 ? (s.finale ? '💖 Le Grand Cœur brille. Le ciel, la terre et la mer sont réunis, et c\'est grâce à toi !' : '💖 Les 4 Trésors sont là ! Va parler à Papi Quartz, au monument.') : '💡 Conseil de Papi Quartz : cherche d\'abord ' + esc(TRESORS[sv].nom.charAt(0).toLowerCase() + TRESORS[sv].nom.slice(1)) + '.') + '</p><p class="hi-dit"><button class="hi-bt gris" data-a="intro">📖 Revoir l\'histoire</button></p>';
    }
    el.innerHTML = h + '</div></div>';
  }
  function appel(O) {
    if (!ouvrir(O)) return; styles(); S().appel = 1; var el = M.ec = document.createElement('div'); el.id = 'hi-ecran'; el.className = 'hi-appel';
    el.innerHTML = '<div class="hi-page"><div class="hi-tete"><h2>💗 Le Grand Cœur t\'appelle !</h2></div><div class="hi-corps"><p>Ton petit éclat brille très fort. Les 4 Trésors sont réunis : Papi Quartz t\'attend au monument, sur l\'île de départ.</p><button class="hi-bt" data-a="oui">💖 J\'y vais !</button><button class="hi-bt gris" data-a="non">Plus tard</button></div></div>';
    document.body.appendChild(el); clavier(O, el); el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('button'); if (!b) return; fermer(O); if (b.dataset.a === 'oui') finale(O); else O.toast('💗 Parle à Papi Quartz ou touche le Grand Cœur quand tu voudras', '#ffb0d0', true); });
  }

  // ---------- le voyage rapide ----------
  function descendre(O) { var g = O.game; if (g.player.vehicle) try { g.vehicles.exit(true); } catch (e) { g.player.vehicle = null; } }
  function arrivee(O, id) { if (id === 'maison') return M.arr && [M.arr.x, M.arr.y, M.arr.z, M.arr.yaw]; var l = lieu(id), q = S().vus[id]; return l && l.at ? [l.at[0], l.at[1], l.at[2], l.yaw] : q && q.length ? q : null; }
  function voyager(O, id, fait) {
    var a = arrivee(O, id), l = lieu(id); if (!a || O.enFondu) return false; if (id !== 'maison' && !S().vus[id]) S().vus[id] = 1; O.son('portal'); var p = O.game.player.pos; O.eclat(p.x, p.y + 1, p.z, [0xff8fbd, 0xffffff, 0xffd34d], 40); descendre(O);
    O.fondu(function () {
      O.tp(a[0], a[1] + .15, a[2], a[3]); O.game.player.pitch = 0; var W = O.W, P = O.game.player.pos; for (var i = 0; i < 24 && (W.solid(P.x, P.y + .4, P.z) || W.solid(P.x, P.y + 1.5, P.z)); i++) P.y = bas(P.y) + 1.05; O.s.air = O.airMax(); annonces(O, id);
      if (fait) fait(); else { O.toast('✨ ' + l.nom, '#ffd0e4', true); if (!S().pierre && id !== 'maison') { S().pierre = 1; O.game.later(7, function () { O.toast('💗 Pour repartir, touche la Pierre de Voyage : le petit cristal rose', '#ffb0d0', true); }); } } O.sauver();
    }); return true;
  }
  // en arrivant quelque part, les grandes annonces « le monde a grandi » ne doivent pas se mettre par-dessus celles du lieu
  function annonces(O, id) {
    if (id === 'maison') return; O.s.intro = 1; var G = window.MCGrandMonde, q = G && G.j && G.j.s; if (q && !q.intro) { q.intro = 1; O.game.later(90, function () { if (G.j.s === q) q.intro = 0; }); }
  }
  // un K.O. loin du monde : on revient au lieu connu le plus proche (le socle ne connaît que le port)
  function secours(O) {
    var p = O.game.player.pos, s = S(), r = O.s.retour, b = null, bd = 1e9; if (O.dansFosse || !O.loinDuMonde() || (r && r.de === 'fosse')) return;
    LIEUX.forEach(function (l) { if (l.fond || l.id === 'maison' || l.id === 'grandville' || !s.vus[l.id]) return; var a = arrivee(O, l.id); if (!a) return; var d = hyp(p.x - a[0], p.z - a[2]); if (d < bd && (d > 150 || abs(O.W.topAt(bas(a[0]), bas(a[2]), 60, 0) + 1 - a[1]) < 1.6)) { bd = d; b = a; } });
    if (b) O.s.retour = { x: bas(b[0]), z: bas(b[2]), de: 'voyage' };
  }
  function decouvrir(O) {
    var g = O.game, pl = g.player, p = pl.pos, s = S(); if (pl.vehicle || !pl.onGround || O.dansEau || O.teteSousEau || O.dansFosse || p.y > 55 || O.enFondu) return;
    for (var i = 1; i < LIEUX.length; i++) {
      var l = LIEUX[i], v = s.vus[l.id]; if (l.x == null || (v && (v.length || l.at) && v !== 1) || (v && l.at && s.la[l.id]) || hyp(p.x - l.x, p.z - l.z) > l.r) continue;
      if (l.fond ? p.y > 19 : (p.y < 21 || !l.toit && O.W.topAt(bas(p.x), bas(p.z), min(54, bas(p.y) + 24), 0) >= bas(p.y + .2))) continue;   // dehors, sous le ciel (sauf Atlantis et le galion, couvert par ses voiles)
      s.vus[l.id] = l.at ? 1 : [+p.x.toFixed(1), rond(p.y * 100) / 100, +p.z.toFixed(1), +pl.yaw.toFixed(2)]; s.la[l.id] = 1; M.pierres[l.id] = null;
      if (!v || !l.at) O.toast('🗺️ ' + l.nom + ' : nouveau lieu de voyage !', '#ffb0d0'); O.sauver(); return;
    }
  }
  // les Pierres de Voyage : une par lieu connu, posée sur un sol libre à côté de l'arrivée
  function placePierre(O, a) {
    var W = O.W, y = bas(a[1] + .1), A = [.3, -.3, .8, -.8, .55, -.55, 1.1, -1.1, 1.5, -1.5, 1.9, -1.9, 2.5, -2.5]; if (!W.solid(a[0], y - .5, a[2])) y--;
    // 1er essai : place dégagée, sous le ciel ; 2e : même couverte ; 3e : une seule case libre suffit
    for (var tour = 0; tour < 3; tour++) for (var r = tour === 2 ? 2 : 4; r <= 7; r++) for (var k = 0; k < A.length; k++) {
      var an = a[3] + A[k], x = bas(a[0] - sin(an) * r), z = bas(a[2] - cos(an) * r), ok = true, n = tour === 2 ? 0 : 1;
      for (var i = -n; ok && i <= n; i++) for (var j = -n; ok && j <= n; j++) if (!W.solid(x + i + .5, y - .5, z + j + .5) || W.solid(x + i + .5, y + .5, z + j + .5) || W.solid(x + i + .5, y + 1.5, z + j + .5)) ok = false;
      if (ok && !tour && y > 20 && W.topAt(x, z, 50, 0) >= y) ok = false; if (ok && O.pnjs.some(function (q) { return hyp(q.x - x, q.z - z) < (tour === 2 ? 3 : 5.2) && abs(q.y - y) < 4; })) ok = false;
      if (ok) return { x: x + .5, y: y, z: z + .5 };
    } return null;
  }
  function pierres(O, dt) {
    var p = O.game.player.pos, s = S(), i;
    if (O.tic % 30 === 7) for (i = 1; i < LIEUX.length; i++) {
      var l = LIEUX[i], a = l.at || (s.vus[l.id] && s.vus[l.id].length) ? arrivee(O, l.id) : null, q = M.pierres[l.id]; if (!a) continue; var d = hyp(p.x - a[0], p.z - a[2]);
      if (!q) { if (d < 45 && abs(p.y - a[1]) < 40 && !O.enFondu) { q = placePierre(O, a); if (!q) { M.essais[l.id] = (M.essais[l.id] || 0) + 1; if (M.essais[l.id] < 6) continue; q = { x: a[0], y: a[1], z: a[2] }; } if (!q.g) { q.g = mPierre(O.K); q.g.position.set(q.x, q.y, q.z); O.racine.add(q.g); if (l._g) O.racine.remove(l._g); l._g = q.g; } M.pierres[l.id] = q; } } else q.g.visible = d < 95;
    }
    for (var id in M.pierres) { var u = M.pierres[id]; if (!u || !u.g || !u.g.visible) continue; var cr = u.g.userData.cr; cr.rotation.y = M.t * 1.3; cr.position.y = 1.35 + sin(M.t * 2) * .1; if (abs(p.x - u.x) < 2.2 && abs(p.z - u.z) < 2.2 && abs(p.y - u.y) < 2 && O.pressE('toucher la Pierre de Voyage 💗')) { if (!s.vus[id]) { s.vus[id] = 1; O.toast('🗺️ ' + lieu(id).nom + ' : nouveau lieu de voyage !', '#ffb0d0'); } ecran(O, 'voyage'); return; } }
  }

  // ---------- la finale ----------
  var INVITES = [
    { nom: 'Naïma', ico: '🧕', col: '#8a3fb0', pitch: 1.25, look: { peau: 0xc68a5a, haut: 0x8a3fb0, bas: 0x4a2a6a, chapeau: 'turban', couleurChapeau: 0xffd34d, foulard: 0xff8a3a, cheveuxLongs: 1, cheveux: 0x2a1a12, ceinture: 0xffd34d }, dit: "Ce matin, le désert a fleuri. En une seule nuit ! Bravo, petit Éclaireur !" },
    { nom: 'Capitaine Barbe-Corail', ico: '🏴‍☠️', col: '#b03a3a', pitch: .7, look: { chapeau: 'pirate', barbe: 0xff7a5a, moustache: 0xff7a5a, cacheOeil: 1, haut: 0x7a1a2a, ceinture: 0x1a1a22, crochet: 1, jambeBois: 1, taille: 1.2 }, dit: "Par ma barbe ! Un pirate ne pleure pas. J'ai juste de la mer dans l'œil. Hourra, moussaillon !" },
    { nom: 'Reine Coralia', ico: '👑', col: '#c0408a', pitch: 1.3, look: { sirene: 0x2fb8a8, nageoire: 0x7fe0ff, haut: 0xff8fc0, cheveuxLongs: 1, cheveux: 0xff6a8a, chapeau: 'couronne', couleurChapeau: 0x7fe0ff }, nage: true, dit: "Écoute... La mer chante de nouveau avec le ciel. Atlantis ne t'oubliera jamais." },
    { nom: 'Commandant Hublot', ico: '🤿', col: '#b07a10', pitch: .6, look: { chapeau: 'plongee', couleurChapeau: 0xd9a521, haut: 0xb07a3a, bas: 0x8a5c32, chaussures: 0x555a66, taille: 1.1 }, dit: "Mes instruments sont formels : c'est magnifique. Bip-bop. Je pleure dans mon casque, c'est très embêtant." }
  ];
  function feu(O) { var c = [[0xff5f9e, 0xffc2dd, 0xffffff], [0xffd34d, 0xfff0a8, 0xff9a2e], [0x5fd2ff, 0xffffff, 0x3a7ac8], [0x7dff9a, 0xffffff, 0x35c9b0], [0xc9a2ff, 0xffffff, 0x8a46d0]][bas(Math.random() * 5)], a = Math.random() * TAU, r = 5 + Math.random() * 12, P = M.p; O.game.effects.burst(new O.K.V3(P.x + cos(a) * r, P.y + 11 + Math.random() * 8, P.z + sin(a) * r), c, 34, 8, 1.5, .26, 4); O.son(Math.random() < .5 ? 'shot' : 'pickup', { vol: .3, pitch: .5 + Math.random() * .5 }); }
  function finale(O) {
    if (!M.bati || M.film || nb(O) < 4) return; var go = function () { S().sage = 1; ORDRE.forEach(function (k) { S().fel[k] = 1; }); M.film = { t: 0, e: 0, feu: 0 }; O.finDire(); if (O.game.aventures && O.game.aventures.fin) O.game.aventures.fin(); M.socles.forEach(function (q) { allumer(q, false); q.vol = null; }); souder(0); briller(.1); M.eclats.visible = true; };
    var p = O.game.player.pos; if (hyp(p.x - M.arr.x, p.z - M.arr.z) < 3 && abs(p.y - M.arr.y) < 3) go(); else voyager(O, 'maison', go);
  }
  function inviter(O) {
    var K = O.K, P = M.p; M.inv = INVITES.map(function (d, i) { var a = M.arr.yaw - PI + (M.cote > 0 ? [-.72, 1.08, -1.14, 1.5] : [.72, -1.08, 1.14, -1.5])[i], r = 6.7, x = P.x - sin(a) * r, z = P.z - cos(a) * r, y = O.sol(x, z, P.y + 4, P.y - 4); if (y == null || abs(y - P.y) > 2) y = P.y; var m = OC.perso(K, d.look); m.position.set(x, y, z); O.racine.add(m); O.eclat(x, y + 1, z, [0xffffff, 0xff8fbd], 22); return { nom: d.nom, ico: d.ico, col: d.col, pitch: d.pitch, m: m, x: x, y: y, z: z, talkT: 0, d: d }; }); O.son('pickup');
  }
  function renvoyer(O) { (M.inv || []).forEach(function (n) { O.eclat(n.x, n.y + 1, n.z, [0xffffff, 0xff8fbd], 14); O.racine.remove(n.m); }); M.inv = null; }
  function film(O, dt) {
    var f = M.film, P = M.p, p = O.game.player.pos, K = O.K, i, t; f.t += dt; t = f.t;
    if (hyp(p.x - P.x, p.z - P.z) > 70 || abs(p.y - P.y) > 40) { M.film = null; renvoyer(O); if (f.e >= 6) S().finale = 1; etat(O); return; }   // le joueur s'en va : on range tout
    var fait = function (n, q) { if (f.e === n && t >= q) { f.e++; return true; } return false; };
    // 1. les 4 Trésors s'envolent du sac du joueur jusqu'à leurs socles
    for (i = 0; i < 4; i++) { var q = M.socles[i], d0 = .8 + i * 1.5, u = (t - d0) / 1.3; if (u > 0 && u < 1) { if (!q.vol) { q.vol = { x: p.x, y: p.y + 1.2, z: p.z }; q.mat.color.set(0xffffff); q.mat.emissiveIntensity = .4; O.son('pickup', { pitch: .8 + i * .15 }); }
      var G = M.g, lx = q.vol.x - P.x, lz = q.vol.z - P.z, c = cos(M.face), s = sin(M.face), ax = c * lx - s * lz, az = s * lx + c * lz, w = u * u * (3 - 2 * u); q.mini.position.set(ax + (q.lx - ax) * w, (q.vol.y - P.y) + (2.35 - (q.vol.y - P.y)) * w + sin(u * PI) * 3.2, az + (q.lz - az) * w); q.mini.rotation.y = t * 9; void G; }
      else if (u >= 1 && !q.ok) { q.mini.position.set(q.lx, 2.35, q.lz); allumer(q, true); O.eclat(q.x, P.y + 2.4, q.z, [q.m.userData.col, 0xffffff], 34); O.son('gate', { pitch: 1 + i * .12 }); briller(.15 + i * .12); } }
    // 2. le dernier éclat : celui du héros
    if (fait(0, 7.4)) { O.dire(M.sage, "Il manque encore un tout petit morceau... Regarde ton cou ! Le dernier éclat, c'est toi qui l'as depuis le début.", 6); M.eclat = M.eclat || (function () { var g = new K.Group(); K.Ln(g, [[.22, .4, .22, 0, 0, 0, 0xff8fbd, 0, .785, 0], [.14, .2, .14, 0, .28, 0, 0xffffff, 0, .785, 0]], 0, 0, 0, new K.Basic({ vertexColors: true })); g.add(K.beam(0xffa8cc, 3, .2)); O.racine.add(g); return g; })(); f.ex = p.x; f.ey = p.y + 1.2; f.ez = p.z; }
    if (f.e === 1 && t > 11) { var k = min(1, (t - 11) / 2.4), w2 = k * k * (3 - 2 * k); M.eclat.visible = true; M.eclat.position.set(f.ex + (P.x - f.ex) * w2, f.ey + (P.y + 4.3 - f.ey) * w2 + sin(k * PI) * 2, f.ez + (P.z - f.ez) * w2); M.eclat.rotation.y = t * 6; } else if (M.eclat) M.eclat.visible = false;
    // 3. le Cœur se ressoude
    if (fait(1, 13.4)) { if (M.eclat) M.eclat.visible = false; O.son('wave', { pitch: 1.3 }); }
    if (t > 13.4) { var j = min(1, (t - 13.4) / 1.4); souder(j * j); briller(.5 + .5 * j); }
    if (fait(2, 14.8)) { M.eclats.visible = false; O.finDire(); O.son('victory'); if (O.game.effects.addShake) O.game.effects.addShake(.5); for (i = 0; i < 5; i++) O.eclat(P.x, P.y + 4.3, P.z, [0xff5f9e, 0xffc2dd, 0xffffff, 0xffd34d], 40); S().finale = 1; O.sauver(); }
    if (fait(3, 16)) inviter(O);
    for (i = 0; i < 4; i++) if (f.e === 4 + i && t >= 17 + i * 5.2) { f.e++; O.dire(M.inv[i], INVITES[i].dit, 5); M.inv[i].saut = 1; }
    if (fait(8, 38)) O.dire(M.sage, "Vortax voulait la lumière pour lui tout seul. Toi, tu l'as partagée. Et regarde comme elle a grandi ! Merci, gardien du Grand Cœur.", 9);
    if (fait(9, 45)) { O.K.popup({ title: 'LE MONDE EST RÉUNI !', text: '💖 Le ciel, la terre et la mer battent ensemble, avec le Grand Cœur.', sub: 'Tu peux continuer à explorer : il reste des îles cachées et des secrets partout !', color: '#ff9ad5', legendary: true }); O.son('victory'); }
    if (t > 14.8 && t < 46) { f.feu -= dt; if (f.feu <= 0) { f.feu = .45 + Math.random() * .5; feu(O); } }
    if (t > 45 + REG.INVITES) { M.film = null; renvoyer(O); etat(O); }
  }

  // ---------- le carnet (touche J) et la pastille à gauche : on ajoute une page sans toucher à leur fichier ----------
  function brancherCarnet(O) {
    var A = O.game.aventures; if (!A || A._hi || !A.carnet) return; A._hi = 1; styles(); var c0 = A.carnet, p0 = A.peindreChip;
    A.carnet = function (o) { c0.call(A, o); if (!o || !A.cnt) return; try { var h2 = A.cnt.querySelector('h2'), d = document.createElement('div'); if (!h2) return; d.className = 'hi-cc'; d.innerHTML = '<h3>💗 La grande quête : Trésors des Anciens ' + nb(O) + ' / 4</h3><div class="hi-g">' + cartes(O, suivant(O)) + '</div>' + (S().sage ? '' : '<div class="hi-dit">Papi Quartz peut t\'aider : il est à côté du Grand Cœur, sur l\'Île de départ.</div>'); h2.after(d); } catch (e) { } };
    if (p0) A.peindreChip = function () { p0.call(A); var c = A.chip; if (!c || !c.firstChild) return; var e = c.querySelector('.hi-chip'), n = nb(O); if (!S().sage && !n) { if (e) e.remove(); return; } if (!e) { e = document.createElement('i'); e.className = 'hi-chip'; c.insertBefore(e, c.firstChild.nextSibling); } var t = '💗 ' + n + ' / 4'; if (e.textContent !== t) e.textContent = t; };
  }

  M = OC.module({
    id: 'histoire',
    etat: function () { return { v: 1, sage: 0, vus: {}, la: {}, fel: {}, finale: 0, appel: 0, pierre: 0, vortax: 0, gris: 0, place: null }; },
    init: function (O) { OC.voyages.M = M; this.t = 0; this.pierres = {}; this.essais = {}; this.att = 0; this.appelT = 0; LIEUX.forEach(function (l) { var q = OC.lieuDe(l.id); if (q && /^ile/.test(l.id)) { l.x = q.x; l.z = q.z; l.nom = q.nom; } }); styles(); brancherCarnet(O); },
    sync: function (O) { if (this.bati) { if (!this.s.place && this.p) this.s.place = { x: this.p.x, y: this.p.y, z: this.p.z }; etat(O); } },
    update: function (dt, O) {
      var g = O.game, p = g.player.pos, s = this.s, i, vh = g.player.vehicle; this.t += dt;
      if (vh && vh.O === O && typeof vh.yaw === 'number') g.player.yaw = vh.yaw + (vh.camYaw || 0);   // la boussole du haut de l'écran suit le bateau (sinon elle reste bloquée)
      // le monument attend que la boutique et Dame Serrure soient posées (elles choisissent leur place toutes seules)
      if (!this.bati) { if (this.sansPlace) return; this.att += dt; if (((g.boutique ? g.boutique.pret : 1) && (g.aventures ? g.aventures.built : 1) && this.att > .3) || this.att > 6) batir(O); return; }
      if (O.tic % 45 === 20) decouvrir(O); if (O.tic % 60 === 40) secours(O);
      if (!s.sage && !s.signe && O.I.time > REG.ACCUEIL && O.I.mode === 'playing' && this.sage && !(g.aventures && g.aventures.conv) && O.pres(this.p.x, this.p.y, this.p.z, 90, 25)) { s.signe = 1; O.toast('💗 Ton petit éclat brille... Papi Quartz t\'attend près du grand cœur rose !', '#ffb0d0', true); } pierres(O, dt);
      if (nb(O) === 4 && !s.finale && !s.appel && !this.film && O.I.mode === 'playing' && O.s.fin) { this.appelT += dt; if (this.appelT > REG.APPEL && !O.enFondu) appel(O); }
      var P = this.p, dx = p.x - P.x, dz = p.z - P.z, d = hyp(dx, dz), dy = p.y - P.y, vu = d < 210 && dy < 90 && dy > -30; this.g.visible = vu; if (!vu) { if (this.film) film(O, dt); return; }
      if (this.film) film(O, dt);
      if (this.inv) this.inv.forEach(function (n, k) { n.talkT = max(0, n.talkT - dt); var a = Math.atan2(-(p.x - n.x), -(p.z - n.z)) - n.m.rotation.y; n.m.rotation.y += Math.atan2(sin(a), cos(a)) * min(1, dt * 5); n.m.position.y = n.y + (n.d.nage ? .25 : 0) + abs(sin(M.t * 5 + k * 1.3)) * (n.talkT > 0 ? .12 : .3); OC.animer(n.m, M.t + k, false, n.talkT > 0 || M.t % 4 < 2, n.d.nage); });
      // le Cœur bat : plus il y a de Trésors, plus il bat fort
      var t = this.t, k = this.k || 0, bat = max(0, sin(t * (2.2 + k * 2.6))), b2 = bat * bat * bat; this.kv = this.kv == null ? k : this.kv + (k - this.kv) * min(1, dt * 2.5); k = this.kv;
      this.coeur.position.y = 4.3 + sin(t * 1.1) * .14; this.coeur.rotation.y = sin(t * .5) * .22; this.coeur.scale.setScalar(1 + b2 * (.015 + k * .05)); this.mat.color.setRGB(.17 + k * .83, .2 + k * .8, .26 + k * .74); this.mat.emissiveIntensity = k * .26 + b2 * (.035 + k * .16);
      this.eclats.rotation.y = t * .25; this.eclats.position.y = 4.2 + sin(t * .9) * .2; this.rayon.scale.x = this.rayon.scale.z = .25 + k * .75 + b2 * .15 * k;
      for (i = 0; i < 4; i++) { var q = this.socles[i]; if (q.ok || !this.film) { q.mini.rotation.y = q.ok ? t * 1.2 + i : i; q.mini.position.y = 2.35 + (q.ok ? sin(t * 2 + i) * .1 : -.12); } }
      if (s.finale && d < 50 && O.tic % 24 === 0 && g.effects.puff) { this.pv = this.pv || new O.K.V3(); this.pv.set(P.x + (Math.random() - .5) * 5, P.y + 1.5, P.z + (Math.random() - .5) * 5); g.effects.puff(this.pv, { n: 1, color: 0xffb0d4, size: .16, grow: .05, life: 2.2, rise: 1.6, spread: .3, alpha: .8 }); }
      // on ne traverse pas le monument
      if (d > 9 || dy > 6 || dy < -1.5 || g.player.vehicle) return;
      if (d < 2.85 && d > .01 && dy < 3) { p.x = P.x + dx / d * 2.85; p.z = P.z + dz / d * 2.85; }
      for (i = 0; i < 4; i++) { var o = this.socles[i], ex = p.x - o.x, ez = p.z - o.z, e = hyp(ex, ez); if (e < .98 && e > .01 && dy < 1.6) { p.x = o.x + ex / e * .98; p.z = o.z + ez / e * .98; } }
      if (d < 5.7 && !this.film && !(g.aventures && g.aventures.conv) && hyp(p.x - this.sage.x, p.z - this.sage.z) > 3.4 && O.pressE('toucher le Grand Cœur 💗')) { if (nb(O) === 4 && !s.finale) finale(O); else ecran(O, 'tresors'); }
    }
  });
  // la souris ne doit pas être reprise par le jeu pendant un de nos écrans
  document.addEventListener('pointerlockchange', function () { if (document.pointerLockElement && (M.ec || document.getElementById('hi-intro')) && document.exitPointerLock) document.exitPointerLock(); });
  OC.histoire = { module: M, REG: REG, intro: intro, ecran: function (o) { ecran(OC.j, o || 'tresors'); }, fermer: function () { fermer(OC.j); }, voyager: function (id) { return voyager(OC.j, id); }, finale: function () { finale(OC.j); }, LIEUX: LIEUX, TRESORS: TRESORS };

  // ---------- au début d'une NOUVELLE partie : l'histoire en images, puis le jeu démarre comme d'habitude ----------
  var jeu0 = OC.jeu; OC.jeu = function (game, K) {
    var J = jeu0(game, K); if (!J || !REG.INTRO || typeof document === 'undefined') return J; var s0 = game.start, en = false;
    game.start = function (reprise) {
      var self = this, args = arguments; if (reprise || en || !game.newGame || K.I.mode !== 'menu') return s0.apply(self, args);
      en = true; var ch = document.getElementById('chars'), lance = function () { en = false; if (ch) ch.classList.add('hidden'); s0.apply(self, args); };
      // l'écran des héros reste « ouvert » dessous : le temps de l'histoire n'est pas compté dans l'essai gratuit
      try { if (game.audio.init) game.audio.init(); if (ch) ch.classList.remove('hidden'); OC.histoire.enCours = intro(game, lance); } catch (e) { console.error('histoire intro', e); var el = document.getElementById('hi-intro'); if (el) el.remove(); if (en) lance(); }
    }; return J;
  };
})();
