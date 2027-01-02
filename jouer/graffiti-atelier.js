/* MEGA CHOOPS - L'ATELIER DE GRAFFITI : choisir, colorier, pschitter, dessiner soi-même (janvier 2027)
   MCGraffAtelier.ouvrir({ titre, mur: '#couleur', bombes: [numéros trouvés], depart: 'code', tag: bool (poser sans pschitter), moi: bool (commencer par ses dessins),
     carnet: fonction () -> { id: liste }, garder: fonction (liste) -> id, jeter: fonction (id), son: fonction (nom), fini: fonction (code), annule: fonction () })
   Souris, doigt ou stylet. Aucune dépendance au reste du jeu : graffiti.js s'occupe du monde. */
(function () {
  'use strict';
  var D = window.MCGraff; if (!D || typeof document === 'undefined') return;
  var REG = { RAYON: 15, FINI: .8, ENCRE: 1100, CARNET: 8 };   // taille du jet (sur une toile de 200), part à couvrir, points par dessin, dessins gardés
  var min = Math.min, max = Math.max, hyp = Math.hypot, el = null, o = null, S = null, bruitN = null;
  function css() {
    if (document.getElementById('gf-css')) return; var s = document.createElement('style'); s.id = 'gf-css'; s.textContent =
      '#gf{position:fixed;inset:0;z-index:100000;background:radial-gradient(circle at 50% 35%,#3b2d6b,#15102c 75%);color:#fff;font:800 16px Nunito,system-ui,sans-serif;display:flex;flex-direction:column;gap:8px;padding:max(10px,env(safe-area-inset-top)) max(14px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(14px,env(safe-area-inset-left));box-sizing:border-box;user-select:none;-webkit-user-select:none;touch-action:none}' +
      '#gf *{box-sizing:border-box}#gf .h{display:flex;align-items:center;gap:10px;flex:none}#gf .h h2{font:400 clamp(19px,3.4vh,32px) "Lilita One",Nunito,sans-serif;margin:0;color:#ffd34d;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '#gf button{font:800 15px Nunito,system-ui,sans-serif;color:#fff;border:0;border-radius:12px;padding:8px 13px;min-height:40px;background:#4a3d86;cursor:pointer}#gf button:focus-visible{outline:3px solid #7fe0ff}#gf button.on{background:#ffd34d;color:#221a3c}#gf button.go{background:#3fc45a;font:400 clamp(18px,3vh,24px) "Lilita One",Nunito,sans-serif;padding:8px 26px;box-shadow:0 4px 0 #1d7a34}#gf button:disabled{opacity:.4;cursor:default}' +
      '#gf .m{flex:1;min-height:0;display:flex;gap:12px}#gf .t{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}#gf .mur{position:relative;border-radius:10px;overflow:hidden;box-shadow:0 0 0 5px #0006,0 12px 30px #0008;touch-action:none}#gf .mur canvas{position:absolute;inset:0;width:100%;height:100%}' +
      '#gf .c{width:min(36vw,390px);flex:none;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;display:flex;flex-direction:column;gap:9px;padding:3px}#gf .r{display:flex;flex-wrap:wrap;gap:6px;align-items:center}#gf .l{font-size:13px;color:#cfc4ff}#gf .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:7px}#gf .v{background:#b9a98c;padding:0;min-height:0;aspect-ratio:2;border:4px solid transparent;overflow:hidden;position:relative}#gf .v.on{border-color:#ffd34d;background:#b9a98c}#gf .v canvas{width:100%;height:100%;display:block}#gf .v i{position:absolute;right:2px;top:2px;background:#c8322c;border-radius:8px;font-style:normal;font-size:12px;padding:2px 7px}' +
      '#gf .b{width:38px;height:46px;min-height:0;padding:0;border-radius:9px 9px 7px 7px;border:3px solid #0008;position:relative;margin-top:7px}#gf .b::before{content:"";position:absolute;left:8px;right:8px;top:-10px;height:8px;border-radius:4px 4px 0 0;background:#dfe6ee}#gf .b.on{border-color:#fff;transform:translateY(-4px)}#gf .p{display:flex;align-items:center;gap:7px;padding:6px 10px}#gf .p span{width:24px;height:24px;border-radius:50%;border:3px solid #fff}' +
      '#gf input{font:400 22px "Lilita One",Nunito,sans-serif;width:100%;padding:7px 12px;border-radius:12px;border:3px solid #7fe0ff;background:#fff;color:#221a3c;text-transform:uppercase;user-select:text;-webkit-user-select:text}#gf .j{width:min(100%,520px);height:18px;border-radius:10px;background:#0007;overflow:hidden;flex:none}#gf .j b{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff5a8a,#ffd21f,#4dff3a,#1f9be8);border-radius:10px}#gf .a{min-height:22px;text-align:center;color:#ffe9a8}' +
      '@media(max-height:480px){#gf{gap:5px;padding-top:6px;padding-bottom:6px}#gf button{min-height:36px;padding:5px 10px;font-size:14px}#gf .b{width:34px;height:38px}#gf .c{width:40vw;gap:6px}#gf .g{grid-template-columns:repeat(auto-fill,minmax(84px,1fr))}#gf .v{min-height:0;padding:0}}@media(orientation:portrait){#gf .m{flex-direction:column}#gf .c{width:100%;flex:1}#gf .t{flex:none}}'; document.head.appendChild(s);
  }
  function E(t, c, x, p) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (p) p.appendChild(e); return e; }
  function B(x, f, p, c) { var b = E('button', c, x, p); b.type = 'button'; b.addEventListener('click', function (e) { e.stopPropagation(); son('click'); f(b); }); return b; }
  function son(n) { if (o && o.son) o.son(n); }
  function carnet(id) { var c = o.carnet ? o.carnet() : {}; return c[id]; }
  function toile(w, h, p) { var c = E('canvas', '', null, p); c.width = w; c.height = h; return c; }
  // le mur derrière la peinture : un crépi avec ses briques
  function fond(c, W, H) {
    var R = D.hasard(77), i; c.fillStyle = o.mur || '#cdbb98'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(60,40,20,.2)'; c.lineWidth = 2; var n = 9, h = H / n, l = W / 11; for (i = 0; i < n; i++) { c.beginPath(); c.moveTo(0, i * h); c.lineTo(W, i * h); for (var x = (i % 2) * l / 2; x < W; x += l) { c.moveTo(x, i * h); c.lineTo(x, i * h + h); } c.stroke(); }
    for (i = 0; i < 260; i++) { c.fillStyle = R() < .5 ? 'rgba(255,255,255,.09)' : 'rgba(50,30,10,.08)'; c.fillRect(R() * W, R() * H, 4 + R() * 30, 2 + R() * 9); } var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(20,10,30,.22)'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  // le bruit du jet : un souffle, tant qu'on appuie
  function souffle(oui) {
    var a = o && o.audio && o.audio(); if (!a || !a.ctx) return;
    try { if (!bruitN) { if (!oui) return; var c = a.ctx, n = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; var s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; s.loop = true; f.type = 'highpass'; f.frequency.value = 3800; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(a.sortie || c.destination); s.start(); bruitN = { s: s, g: g, c: c }; } bruitN.g.gain.setTargetAtTime(oui ? .05 : 0, bruitN.c.currentTime, .03); } catch (e) { bruitN = null; }
  }
  function taille() { if (!S || !S.mur) return; var t = S.mur.parentNode, w = innerHeight > innerWidth ? min(t.clientWidth - 12, innerHeight * .8) : min(t.clientWidth - 12, (t.clientHeight - (S.res || 0)) * 2); w = max(160, w); S.mur.style.width = w + 'px'; S.mur.style.height = w / 2 + 'px'; }
  function vide() { souffle(false); S && S.stop && S.stop(); el.textContent = ''; S = {}; }
  function tete(t) { var h = E('div', 'h', null, el); E('h2', '', t, h); return h; }

  // =====================================================================================
  //  1. CHOISIR
  // =====================================================================================
  var ch = null;   // le choix en cours : { g, n, c: [lettres, contour, fond], t, id }
  function choisir() {
    vide(); var h = tete('🎨 ' + o.titre), m = E('div', 'm', null, el), t = E('div', 't', null, m), c = E('div', 'c', null, m); S.mur = E('div', 'mur', null, t); var f = toile(1000, 500, S.mur), d = toile(1000, 500, S.mur); fond(f.getContext('2d'), 1000, 500); S.res = 74;
    var bas = E('div', 'r', null, t), go = B(o.tag ? '📌 POSER' : '💨 PSCHITTER !', function () { if (ch.g === 'p' && !carnet(ch.id)) return; if (o.tag) finir(); else pschitter(); }, bas, 'go'); if (o.tag) { var ta = B('Grand', function () { o.grand = !o.grand; ta.textContent = o.grand ? 'Grand' : 'Petit'; }, bas); ta.textContent = o.grand ? 'Grand' : 'Petit'; }
    B('✖ Fermer', fermer, h); var part = ch.c0 || 0;
    function voir() { var x = d.getContext('2d'); x.clearRect(0, 0, 1000, 500); D.peindre(x, 1000, 500, D.ecrire(ch), carnet); go.disabled = ch.g === 'p' && !carnet(ch.id); }
    function vignette(code, on, f, p) { var b = B('', f, p, 'v' + (on ? ' on' : '')), k = toile(160, 80, b); D.peindre(k.getContext('2d'), 160, 80, code, carnet); return b; }
    function cote() {
      var y = c.scrollTop; c.textContent = ''; var on = E('div', 'r', null, c); [['m', '🔤 Un mot'], ['d', '🐙 Un dessin'], ['p', '✏️ Mon carnet']].forEach(function (q) { B(q[1], function () { ch.g = q[0]; var k = Object.keys(o.carnet ? o.carnet() : {}); if (q[0] === 'p' && !carnet(ch.id)) ch.id = k[0] || ''; cote(); voir(); }, on, ch.g === q[0] ? 'on' : ''); });
      if (ch.g === 'm') {
        var i = E('input', '', null, c); i.maxLength = 9; i.value = ch.t; i.setAttribute('aria-label', 'Ton mot'); i.autocomplete = 'off'; i.spellcheck = false; i.addEventListener('input', function () { ch.t = D.propre(i.value); voir(); }); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') i.blur(); });
        var s = E('div', 'r', null, c); D.STYLES.forEach(function (n, k) { B(n, function () { ch.n = k; cote(); voir(); }, s, ch.n === k ? 'on' : ''); });
      } else if (ch.g === 'd') { var g = E('div', 'g', null, c); D.DESSINS.forEach(function (q, k) { var b = vignette('d' + k + '.' + ch.c.join('.'), ch.n === k, function () { ch.n = k; cote(); voir(); }, g); b.title = q[0]; b.setAttribute('aria-label', q[0]); }); }
      else {
        var L = o.carnet ? o.carnet() : {}, ids = Object.keys(L); B('✏️ Nouveau dessin', function () { dessiner(); }, c, 'go').disabled = ids.length >= REG.CARNET; E('div', 'l', ids.length ? ids.length + ' sur ' + REG.CARNET + ' pages. Touche un dessin pour le choisir.' : 'Ton carnet est vide : dessine ce que tu veux, puis pose-le sur les murs !', c);
        g = E('div', 'g', null, c); ids.forEach(function (id) { var b = vignette('p' + id, ch.id === id, function () { ch.id = id; cote(); voir(); }, g), x = E('i', '', '🗑', b); x.addEventListener('click', function (e) { e.stopPropagation(); if (x.sur) { o.jeter(id); if (ch.id === id) ch.id = ''; cote(); voir(); } else { x.sur = 1; x.textContent = 'Sûr ?'; } }); });
      }
      if (ch.g !== 'p') {
        var p = E('div', 'r', null, c); ['Intérieur', 'Contour', 'Fond'].forEach(function (n, k) { var b = B('', function () { part = k; cote(); }, p, 'p' + (part === k ? ' on' : '')), r = E('span', '', null, b); r.style.background = D.BOMBES[ch.c[k]][1]; b.appendChild(document.createTextNode(n)); });
        palette(c, function () { return ch.c[part]; }, function (i) { ch.c[part] = i; cote(); voir(); });
        B('🎲 Couleurs au hasard', function () { ch.c = ch.c.map(function () { return o.bombes[Math.floor(Math.random() * o.bombes.length)]; }); if (ch.c[0] === ch.c[1]) ch.c[1] = ch.c[0] === 1 ? 0 : 1; cote(); voir(); }, c);
      }
      c.scrollTop = y;
    }
    cote(); voir(); taille();
  }
  function palette(p, lu, f) { var r = E('div', 'r', null, p); D.BOMBES.forEach(function (b, i) { if (o.bombes.indexOf(i) < 0) return; var e = B('', function () { f(i); }, r, 'b' + (lu() === i ? ' on' : '')); e.title = b[0]; e.setAttribute('aria-label', b[0]); e.style.background = fondBombe(i); }); var n = D.BOMBES.length - o.bombes.length; if (n > 0) E('div', 'l', '📦 Encore ' + n + ' couleur' + (n > 1 ? 's' : '') + ' à trouver en ville', p); return r; }
  function fondBombe(i) { var b = D.BOMBES[i]; return ({ 2: 'linear-gradient(135deg,#f6fbff,#8fa0b0,#fff,#7f90a4)', 3: 'linear-gradient(135deg,#fff2a0,#e89a10,#ffe56a,#c87a08)', 4: 'linear-gradient(#1a1450,#5a2f9a,#ff7ac0)', 5: 'linear-gradient(#ff3b4a,#ff9a1f,#ffe02a,#4fd84a,#2aa8ff,#9a4bff)' })[b[2]] || b[1]; }

  // =====================================================================================
  //  2. PSCHITTER : la peinture apparaît là où l'on passe la bombe
  // =====================================================================================
  function pschitter() {
    vide(); var h = tete('💨 Pschitte tout le dessin !'), m = E('div', 'm', null, el), t = E('div', 't', null, m), W = 1000, H = 500; S.res = 84; S.mur = E('div', 'mur', null, t); S.mur.style.cursor = 'none'; var f = toile(W, H, S.mur), d = toile(W, H, S.mur), j = E('div', 'j', null, t), jb = E('b', '', null, j), a = E('div', 'a', o.tactile ? 'Glisse ton doigt sur le mur' : 'Garde le bouton de la souris appuyé et bouge', t);
    B('⬅ Changer', choisir, h); B('✖ Fermer', fermer, h);
    var art = document.createElement('canvas'); art.width = W; art.height = H; D.peindre(art.getContext('2d'), W, H, D.ecrire(ch), carnet); var fx = f.getContext('2d'); fond(fx, W, H);
    // le modèle : la même forme, en craie
    var cr = document.createElement('canvas'); cr.width = W; cr.height = H; var cx = cr.getContext('2d'); cx.drawImage(art, 0, 0); cx.globalCompositeOperation = 'source-in'; cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H); fx.globalAlpha = .3; fx.drawImage(cr, 0, 0); fx.globalAlpha = .17; fx.drawImage(art, 0, 0); fx.globalAlpha = 1;
    // les cases qui comptent : celles où il y a vraiment de la peinture
    var NX = 40, NY = 20, pt = document.createElement('canvas'); pt.width = NX; pt.height = NY; var px = pt.getContext('2d', { willReadFrequently: true }); px.drawImage(art, 0, 0, NX, NY); var A = px.getImageData(0, 0, NX, NY).data, cases = [], tot = 0, fait = 0; for (var i = 0; i < NX * NY; i++) { cases[i] = A[i * 4 + 3] > 90 ? 1 : 0; tot += cases[i]; }
    var mas = document.createElement('canvas'); mas.width = W; mas.height = H; var mx = mas.getContext('2d'), dx = d.getContext('2d'), bulle = document.createElement('canvas'); bulle.width = bulle.height = 160; var bx = bulle.getContext('2d'), g = bx.createRadialGradient(80, 80, 20, 80, 80, 80); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.62, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); bx.fillStyle = g; bx.fillRect(0, 0, 160, 160);
    var bas = false, p = null, der = null, ray = REG.RAYON * 5, fini = false, raf = 0, sale = true, pg = [], t0 = performance.now(), coul = D.BOMBES[ch.g === 'p' ? 0 : ch.c[0]][1];
    function pos(e) { var r = S.mur.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
    function jet(x, y) {
      mx.drawImage(bulle, x - ray, y - ray, ray * 2, ray * 2); var cw = W / NX, c0 = max(0, Math.floor((x - ray) / cw)), c1 = min(NX - 1, Math.floor((x + ray) / cw)), l0 = max(0, Math.floor((y - ray) / cw)), l1 = min(NY - 1, Math.floor((y + ray) / cw));
      for (var l = l0; l <= l1; l++) for (var c = c0; c <= c1; c++) if (cases[l * NX + c] === 1 && hyp((c + .5) * cw - x, (l + .5) * cw - y) < ray * .78) { cases[l * NX + c] = 2; fait++; }
      for (var k = 0; k < 2; k++) pg.push([x + (Math.random() - .5) * ray * 2, y + (Math.random() - .5) * ray * 2, 1 + Math.random() * 4, .5]); sale = true;
    }
    function va(q) { if (fini) return; if (der) { var n = Math.ceil(hyp(q[0] - der[0], q[1] - der[1]) / (ray * .35)) || 1; for (var k = 1; k <= n; k++) jet(der[0] + (q[0] - der[0]) * k / n, der[1] + (q[1] - der[1]) * k / n); } else jet(q[0], q[1]); der = q; }
    S.mur.addEventListener('pointerdown', function (e) { e.preventDefault(); try { S.mur.setPointerCapture(e.pointerId); } catch (x) { } bas = true; der = null; p = pos(e); va(p); souffle(true); });
    S.mur.addEventListener('pointermove', function (e) { p = pos(e); if (bas) (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { va(pos(q)); }); sale = true; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { S.mur.addEventListener(n, function () { bas = false; der = null; souffle(false); }); });
    function image() {
      raf = requestAnimationFrame(image); if (bas && p && !fini) va(p); var pr = min(1, fait / max(1, tot) / REG.FINI); jb.style.width = (pr * 100).toFixed(1) + '%'; if (pr >= 1 && !fini) { fini = true; souffle(false); fete(); }
      if (!sale && !pg.length && !fini) return; sale = false; dx.globalCompositeOperation = 'source-over'; dx.globalAlpha = 1; dx.clearRect(0, 0, W, H); if (fini) dx.drawImage(art, 0, 0); else { dx.drawImage(mas, 0, 0); dx.globalCompositeOperation = 'source-in'; dx.drawImage(art, 0, 0); dx.globalCompositeOperation = 'source-over'; }
      pg = pg.filter(function (q) { q[3] -= .03; q[1] += 1.2; if (q[3] <= 0) return false; dx.globalAlpha = q[3]; dx.fillStyle = q[4] || coul; dx.beginPath(); dx.arc(q[0], q[1], q[2], 0, 7); dx.fill(); return true; }); dx.globalAlpha = 1;
      if (p && !fini) { dx.save(); dx.translate(p[0], p[1]); dx.strokeStyle = '#fff'; dx.lineWidth = 3; dx.globalAlpha = .7; dx.beginPath(); dx.arc(0, 0, ray * .8, 0, 7); dx.stroke(); dx.globalAlpha = 1; dx.translate(ray * .9, ray * .6); dx.rotate(-.35); dx.fillStyle = coul; dx.strokeStyle = '#1a1626'; dx.lineWidth = 5; dx.fillRect(-22, 0, 44, 84); dx.strokeRect(-22, 0, 44, 84); dx.fillStyle = '#dfe6ee'; dx.fillRect(-13, -18, 26, 18); dx.strokeRect(-13, -18, 26, 18); dx.restore(); }
    }
    function fete() {
      for (var k = 0; k < 130; k++) pg.push([Math.random() * W, Math.random() * H * .8, 3 + Math.random() * 8, .8 + Math.random() * .9, D.BOMBES[o.bombes[k % o.bombes.length]][1]]); son('victory'); S.mur.style.cursor = 'default'; a.textContent = performance.now() - t0 < 9000 ? '⚡ Ultra rapide ! Quel style !' : '🌟 Magnifique !'; j.style.display = 'none'; h.querySelectorAll('button').forEach(function (b) { b.remove(); });
      B('✅ C\'est à moi !', function () { finir(); }, t, 'go').focus({ preventScroll: true });
    }
    S.stop = function () { cancelAnimationFrame(raf); souffle(false); }; S.test = function (k) { for (var y = 0; y < H; y += 60) for (var x = 0; x < W * (k || 1); x += 60) jet(x, y); }; taille(); image();
  }

  // =====================================================================================
  //  3. DESSINER SOI-MÊME
  // =====================================================================================
  var bro = null;   // le brouillon : on ne perd pas son dessin si on change d'écran
  function dessiner() {
    vide(); var L = bro || [], co = o.bombes.indexOf(4) >= 0 ? 4 : o.bombes[0], ta = 2, ou = 0, W = 1000, H = 500, h = tete('✏️ Mon dessin'), m = E('div', 'm', null, el), t = E('div', 't', null, m), c = E('div', 'c', null, m); S.res = 74; S.mur = E('div', 'mur', null, t); S.mur.style.cursor = 'crosshair';
    var f = toile(W, H, S.mur), d = toile(W, H, S.mur), v = toile(W, H, S.mur), j = E('div', 'j', null, t), jb = E('b', '', null, j), a = E('div', 'a', '', t), dx = d.getContext('2d'), vx = v.getContext('2d'); fond(f.getContext('2d'), W, H);
    B('⬅ Retour', function () { bro = L; choisir(); }, h); var ok = B('💾 Garder', function () { var id = o.garder(L); if (!id) return; bro = null; ch.g = 'p'; ch.id = id; son('pickup'); choisir(); }, h, 'go');
    function tout() { dx.setTransform(1, 0, 0, 1, 0, 0); dx.clearRect(0, 0, W, H); dx.scale(W / 200, H / 100); D.libre(dx, L); etat(); }
    function etat() { var r = max(0, 1 - L.length / REG.ENCRE); jb.style.width = r * 100 + '%'; a.textContent = r <= 0 ? '🪫 La bombe est vide : annule un trait ou garde ton dessin' : '💨 Peinture restante'; ok.disabled = L.length < 2; }
    var tr = null, der = null; function pos(e) { var r = S.mur.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 200, (e.clientY - r.top) / r.height * 100]; }
    function enCours() { vx.setTransform(1, 0, 0, 1, 0, 0); vx.clearRect(0, 0, W, H); if (!tr || tr.length < 2) return; if ((tr[0] - D.DEB >> 7 & 15) === 2) { tout(); dx.save(); D.libre(dx, tr); dx.restore(); return; } vx.scale(W / 200, H / 100); D.libre(vx, tr); }
    function pas(q, force) { if (!tr || L.length + tr.length >= REG.ENCRE) return; var d2 = der ? hyp(q[0] - der[0], q[1] - der[1]) : 99; if (d2 < 1.6 && !force) return; tr.push(D.point(q[0], q[1])); der = q; }
    S.mur.addEventListener('pointerdown', function (e) { e.preventDefault(); if (tr || L.length + 2 > REG.ENCRE) return; try { S.mur.setPointerCapture(e.pointerId); } catch (x) { } tr = [D.debut(co, ta, ou)]; der = null; pas(pos(e)); enCours(); if (ou < 2) souffle(true); });
    S.mur.addEventListener('pointermove', function (e) { if (!tr) return; if (ou >= 3) { tr = [tr[0]]; der = null; pas(pos(e)); } else (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { pas(pos(q)); }); enCours(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { S.mur.addEventListener(n, function () { souffle(false); if (!tr) return; if (tr.length > 1) { L = L.concat(tr); if (ou >= 3) son('place'); } tr = null; vx.setTransform(1, 0, 0, 1, 0, 0); vx.clearRect(0, 0, W, H); tout(); }); });
    function cote() {
      var y = c.scrollTop; c.textContent = ''; var r = E('div', 'r', null, c); [['💨 Bombe', 0], ['🖊️ Feutre', 1], ['🧽 Gomme', 2]].forEach(function (q) { B(q[0], function () { ou = q[1]; cote(); }, r, ou === q[1] ? 'on' : ''); });
      r = E('div', 'r', null, c); E('div', 'l', 'Tampons', r); D.TAMPONS.forEach(function (q, k) { B(q, function () { ou = 3 + k; cote(); }, r, ou === 3 + k ? 'on' : ''); });
      r = E('div', 'r', null, c); E('div', 'l', 'Taille', r); ['S', 'M', 'L', 'XL'].forEach(function (q, k) { B(q, function () { ta = k; cote(); }, r, ta === k ? 'on' : ''); });
      palette(c, function () { return co; }, function (i) { co = i; if (ou === 2) ou = 0; cote(); });
      r = E('div', 'r', null, c); B('↩️ Annuler', function () { var k = L.length - 1; while (k > 0 && L[k] < D.DEB) k--; L = L.slice(0, max(0, k)); tout(); }, r); var e = B('🗑 Tout effacer', function () { if (e.sur) { L = []; tout(); cote(); } else { e.sur = 1; e.textContent = 'Vraiment tout ?'; } }, r); c.scrollTop = y;
    }
    S.stop = function () { souffle(false); }; S.trait = function (l) { L = L.concat(l); tout(); }; cote(); tout(); taille();
  }

  // =====================================================================================
  function finir() { var f = o.fini, c = D.ecrire(ch), g = o.grand; quitter(); f && f(c, g); }
  function fermer() { var f = o.annule; quitter(); f && f(); }
  function quitter() { if (!el) return; vide(); el.remove(); el = null; S = null; removeEventListener('keydown', touche, true); removeEventListener('keyup', touche, true); removeEventListener('resize', taille); if (bruitN) { try { bruitN.s.stop(); } catch (e) { } bruitN = null; } }
  function touche(e) { if (!el) return; if (e.type === 'keydown' && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); fermer(); return; } if (e.target && e.target.closest && e.target.closest('#gf')) { if (e.target.tagName !== 'INPUT' && e.code === 'Space' && !/BUTTON/.test(e.target.tagName)) e.preventDefault(); return; } e.stopImmediatePropagation(); e.preventDefault(); }
  function ouvrir(p) {
    if (el) return false; css(); o = p; if (!o.bombes || !o.bombes.length) o.bombes = [0, 1, 2, 3, 4]; el = E('div'); el.id = 'gf'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Atelier de graffiti'); document.body.appendChild(el);
    ['mousedown', 'mouseup', 'click', 'wheel', 'touchstart', 'touchmove', 'touchend', 'pointerdown', 'pointerup', 'pointermove', 'contextmenu'].forEach(function (n) { el.addEventListener(n, function (e) { e.stopPropagation(); if (n === 'contextmenu') e.preventDefault(); }, { passive: n !== 'contextmenu' }); });
    ['keydown', 'keyup', 'keypress'].forEach(function (n) { el.addEventListener(n, function (e) { e.stopPropagation(); }); });
    addEventListener('keydown', touche, true); addEventListener('keyup', touche, true); addEventListener('resize', taille);
    if (!ch || p.depart) { var q = D.lire(p.depart || 'm0.2.1.3.CHOOPS'); ch = { g: q.g, n: q.n || 0, c: q.c || [2, 1, 3], t: q.t || 'CHOOPS', id: q.id || '' }; } ch.c = ch.c.map(function (i) { return o.bombes.indexOf(i) >= 0 ? i : o.bombes[0]; }); if (p.moi) { ch.g = 'p'; if (!carnet(ch.id)) ch.id = Object.keys(o.carnet())[0] || ''; }
    choisir(); return true;
  }
  window.MCGraffAtelier = { ouvrir: ouvrir, fermer: function () { if (el) fermer(); }, ouvert: function () { return !!el; }, REG: REG, _: { pschitter: pschitter, dessiner: dessiner, get S() { return S; }, get ch() { return ch; }, finir: finir } };
})();
