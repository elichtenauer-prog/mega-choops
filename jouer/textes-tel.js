/* MEGA CHOOPS - les textes sur téléphone : rien devant le joueur.
   Demande d'Edouard du 2 janvier 2027 : « les textes en petit en haut, les importants au milieu qui s'effacent ».
   Ne fait rien sur ordinateur.

   LA RÈGLE, pour tous les chantiers (rien à faire si tu utilises K.toast et K.popup) :
   - message ordinaire   : K.toast(texte, couleur)        -> petit, en haut à droite sous MISSION, 2 au plus, s'efface tout seul
   - message important   : K.toast(texte, couleur, true)  -> au milieu en haut, un seul à la fois, s'efface
   - grande nouvelle     : K.popup({ title, text, sub })  -> pareil, titre + texte, jamais de bouton « Fermer », le jeu continue
   - info qui reste (chrono, jauge, but, vague) : donner la classe « mc-ligne » à ton élément (et data-prio="0" à "9", 0 = urgent).
     Il se range tout seul sous la boussole, 2 au plus à la fois ; les autres attendent.
   - quelqu'un parle     : classe « mc-bulle » -> bande en bas, à la place de la barre d'armes.
   - zone interdite à tout texte qui reste : de 28 à 72 % en largeur et de 32 à 86 % en hauteur. */
(function () {
  'use strict';
  // les noms de touches du clavier deviennent les boutons de l'écran (lu par mn() dans index.html, en plus de sa propre liste)
  window.MCTouchesTel = [[/\bS freiner/g, '🕹️ ↓ freiner'], [/\bQ et D tourner/g, '🕹️ ↔ tourner'], [/\bSouris viser/g, 'glisse le doigt = viser'], [/\bClic tirer/g, '💥 tirer'], [/ · V changer de vue/g, ''], [/avec la souris ou les flèches, et tire avec le clic/g, 'avec le doigt, et tire avec 💥'], [/Souris ou flèches/g, 'Glisse le doigt'], [/1…9 ou la molette|la molette ou 1…9/g, 'touche la barre en bas'],
    [/\(clic pour tirer\)/g, '(💥 pour tirer)'], [/Clic \(ou bouton Tirer\)/g, '💥'], [/ \(ou bouton de tir\)/g, ''], [/F ou (clic|💥)/g, '💥'], [/\((clic|Clic)\)/g, '(💥)'], [/\bclic pour tirer/g, '💥 pour tirer'], [/\bE = sortir/g, '✋ = sortir'], [/\bE descendre/g, '✋ descendre'],
    [/ ?\(carnet : J\)/g, ' (carnet 📖)'], [/Carnet : J/g, 'Carnet'], [/Fermer \((J|M)\)/g, 'Fermer'], [/Ralentis \(S\)/g, 'Ralentis (🕹️ ↓)'], [/d'abord \(S\)/g, "d'abord (🕹️ ↓)"],
    [/(^|[^'’a-zéèA-Z])Espace\b(?! et| infini)/g, '$1⬆'], [/\bMaj\b/g, '⬇']];
  // les infos qui restent, de la plus urgente à la moins urgente
  var LIGNES = [['#mc-duo-terre', 0], ['.boss', 0], ['#mc-pose-bande', 1], ['#gm-chrono', 1], ['#sq-race', 1], ['#tv-chaud', 2], ['.p2i-hud', 2], ['.def-wave', 2], ['#nv-coque', 3], ['#tt-gat', 3], ['#gd-j', 3], ['#ac-jauge', 3], ['#ae-hud', 3], ['#sk-hud .cb', 3], ['#sk-hud .ht', 5], ['#mc-sous', 4], ['#fl-but', 5], ['#surf-hud', 4], ['#oc-info', 5], ['#nv-but', 5], ['#mc-porte-but', 6], ['#mc-but', 6], ['.mc-ligne', 5], ['#tt-flair', 7], ['.tip', 5.5], ['.build', 9]];
  var BULLES = ['#av-dialog', '#am-dialog', '#gm-dialog', '#oc-dialog', '#sq-dialog', '.cr-dialog', '#ep-radio', '.mc-bulle'];
  var T = 'html.touch ', H = 'html.touch #hud ';
  function tous(L, suite) { return L.map(function (s) { return T + 'body ' + s + (suite || ''); }).join(','); }
  var noms = LIGNES.map(function (l) { return l[0]; }), petites = noms.filter(function (s) { return s !== '.boss' && s !== '.build'; });

  function css() {
    var st = document.createElement('style'); st.id = 'tt-css';
    st.textContent =
      // ---- messages ordinaires : sous MISSION, à droite
      H + '.toasts{zoom:1!important;left:auto!important;bottom:auto!important;right:calc(var(--sr) + 8px + var(--tt-air,0px));top:var(--tt-toast,42px)!important;transform:none;width:auto;max-width:min(230px,calc(50vw - 158px - var(--sr) - var(--tt-air,0px)));align-items:flex-end;gap:4px;z-index:3}' +
      H + '.toast,' + H + '.toast.big{font:800 11.5px/1.25 var(--text);border:0;padding:3px 9px;border-radius:9px;background:#14102cb8;text-shadow:0 1px 1px #000;text-align:right;transition:opacity .3s,transform .3s}' +
      H + '.toast.out{transform:translateX(14px)}' +
      // ---- messages importants : au milieu, en haut, sans boîte
      '#tt-annonce{position:absolute;left:50%;top:var(--tt-annonce,78px);transform:translateX(-50%);width:max-content;max-width:clamp(236px,calc(100vw - 424px - var(--sl)),390px);box-sizing:border-box;text-align:center;pointer-events:none;color:#fff;z-index:4;padding:5px 26px 7px;opacity:0;background:radial-gradient(closest-side,rgba(12,8,32,.62),rgba(12,8,32,.34) 62%,transparent)}' +
      '#tt-annonce.on{animation:ttin .26s cubic-bezier(.2,.9,.3,1.2) both}#tt-annonce.fin{animation:ttout .32s ease-in both}' +
      '@keyframes ttin{0%{opacity:0;transform:translateX(-50%) scale(.8)}100%{opacity:1;transform:translateX(-50%) scale(1)}}@keyframes ttout{0%{opacity:1;transform:translateX(-50%)}100%{opacity:0;transform:translateX(-50%) translateY(-12px)}}' +
      '#tt-annonce b{display:block;font:400 19px/1.08 var(--title);letter-spacing:.3px;text-shadow:0 2px 0 #000,0 0 5px #000;text-wrap:balance}#tt-annonce b small{display:block;font:800 10.5px/1.2 var(--text);letter-spacing:.8px;color:#ffe9a0}' +
      '#tt-annonce span{display:block;margin-top:2px;font:800 12px/1.25 var(--text);text-shadow:0 1px 0 #000,0 0 4px #000;text-wrap:balance}#tt-annonce i{display:block;margin-top:1px;font:800 11px/1.2 var(--text);color:#d9ecff;text-shadow:0 1px 0 #000,0 0 4px #000;text-wrap:balance}#tt-annonce img{display:block;width:44px;height:44px;object-fit:contain;margin:0 auto -2px;filter:drop-shadow(0 2px 3px #000a)}#tt-annonce.long b{font-size:16px}' +
      '@media(max-width:700px){#tt-annonce b{font-size:17px}#tt-annonce span{font-size:11.5px}}' +
      H + '.banner,' + H + '.popup{display:none!important}' +
      // ---- une seule colonne d'infos sous la boussole
      tous(noms) + '{zoom:1!important;left:50%!important;right:auto!important;bottom:auto!important;top:var(--tt-y,34px)!important;transform:translateX(-50%)!important;max-width:min(300px,42vw)!important;width:max-content;box-sizing:border-box}' +
      tous(petites) + '{font-size:12px!important;line-height:1.2!important;padding:2px 10px!important;border-width:2px!important;border-radius:10px!important;box-shadow:none!important;min-width:0!important;white-space:normal;text-wrap:balance}' +
      tous(petites, ' b') + '{font-size:13px!important;line-height:1.15!important}' + tous(petites, ' small') + '{font-size:11px!important}' +
      tous(noms, '.tt-att') + '{visibility:hidden!important}' +
      T + 'body #surf-hud,' + T + 'body #tv-chaud{padding:0!important}' + T + 'body #surf-hud b{font-size:17px!important}' + T + 'body #surf-hud i{font-size:12px;background:#14102cb8;border-radius:8px;padding:0 8px;width:max-content;margin:0 auto}' + T + 'body #surf-hud s{font-size:10.5px;margin:0;padding:1px 7px}' +
      T + 'body .p2i-hud{gap:10px;flex-wrap:nowrap}' + T + 'body .p2i-hud .pl{font-size:16px}' + T + 'body .def-wave{white-space:nowrap;max-width:none!important;font-size:11.5px!important}' + T + 'body .def-wave .core{width:130px;height:6px;margin-top:2px}' + T + 'body #nv-coque{width:170px;padding:0!important}' + T + 'body #nv-coque div{height:9px;border-width:2px;margin-top:1px}' +
      T + 'body #mc-but .f{font-size:14px}' + T + 'body #mc-but em{font-size:12px}' + T + 'body #mc-duo-terre i{height:6px;margin-top:3px}' + T + 'body #mc-pose-bande button{width:34px;height:30px}' + T + 'body #tt-gat>div{height:6px!important;margin-top:2px!important}' +
      // les jauges et panneaux des chantiers du 2 janvier (gendarmerie, Atlantide, aéroport, skatepark, flotte)
      T + 'body #gf-bt{left:calc(var(--sl) + 140px);top:calc(var(--tt-col,74px) + 62px);width:38px;height:38px;padding:0;box-sizing:border-box;font-size:0;border-width:2px;border-radius:11px;box-shadow:none}' + T + 'body #gf-bt:before{content:"🎨";font-size:20px;line-height:34px}' +
      // un grand titre de film passe tout seul : le reste attend
      T + 'body:has(#mc-cine .ti.haut.on) :is(#tt-annonce,#oc-info,#mc-but,.tip){visibility:hidden!important}' +
      T + 'body #gd-j,' + T + 'body #ac-jauge{width:200px!important}' + T + 'body #gd-j div,' + T + 'body #ac-jauge i{height:10px;margin-top:3px;border-width:2px}' + T + 'body #gd-j i{top:-5px;height:18px;width:7px}' + T + 'body #gd-j b{min-height:0}' +
      T + 'body #ae-hud .j{font-size:12px}' + T + 'body #ae-hud .d{font-size:12px;padding:2px 10px;margin-top:2px;max-width:100%;box-sizing:border-box}' + T + 'body #ae-hud{padding:0!important}' +
      T + 'body #sk-hud .ht{padding:0!important}' + T + 'body #sk-hud .ht s{font-size:12px;padding:2px 9px}' + T + 'body #sk-hud .ht i{font-size:12px;margin-top:2px}' + T + 'body #sk-hud .cb b{font-size:20px!important}' + T + 'body #sk-hud .cb span{font-size:11px}' + T + 'body #sk-hud .gr{top:24%;font-size:26px}' + T + 'body #sk-hud .gr small{font-size:12px}' + T + 'body #sk-hud .ha{top:22%;font-size:17px}' +
      H + '.boss{width:210px}' + H + '.boss .boss-name{font-size:12px;line-height:1.1}' + H + '.boss .boss-bar{height:8px;border-width:2px}' +
      H + '.tip{background:#14102cc4}' + H + '.tip kbd{font-size:11px!important;line-height:1.1!important;padding:0 4px!important;margin:0!important;border-width:1px;min-width:0;height:auto;display:inline-block;box-shadow:none;border-radius:4px}' + H + '.build{font-size:11.5px;padding:2px 9px;gap:6px}' + H + '.build img{width:20px;height:20px;border-width:1px}' + H + '.build .b-ico{font-size:15px}' +
      // ---- quelqu'un parle : bande en bas, à la place de la barre d'armes
      tous(BULLES) + '{zoom:1!important;left:calc(var(--sl) + 162px)!important;right:calc(var(--sr) + 198px)!important;width:auto!important;min-width:0!important;max-width:none!important;bottom:calc(var(--sb) + 6px)!important;top:auto!important;transform:none!important;animation:none!important;min-height:0!important;max-height:56vh;overflow:hidden auto;box-sizing:border-box;font-size:13px!important;line-height:1.22!important;padding:5px 12px 6px!important;border-width:3px!important;border-radius:14px!important;box-shadow:0 3px 0 rgba(0,0,0,.25)!important}' +
      tous(BULLES, ' b') + '{font-size:14px!important;margin:0 0 1px!important;line-height:1.1}' + tous(BULLES, ' small') + '{font-size:10.5px!important;margin-top:1px!important}' +
      T + 'body #av-dialog{padding-left:46px!important}' + T + 'body #av-dialog .av-tete{width:30px;height:30px;font-size:17px;left:7px;top:6px;border-width:2px}' + T + 'body #av-dialog .av-suite{position:absolute;right:10px;top:5px;margin:0;font-size:10.5px}' +
      T + 'body #av-dialog .av-choix{gap:6px;margin-top:4px}' + T + 'body #av-dialog .av-choix button{flex:1 1 0;min-width:0;min-height:36px;font-size:12.5px;line-height:1.1;padding:3px 6px;border-width:2px;border-radius:10px;touch-action:manipulation}' + T + 'body #av-dialog .av-choix button kbd{display:none}' +
      T + 'body.tt-parle #hud .hotbar,' + T + 'body.tt-parle #hud .weapon-name,' + T + 'body.tt-parle .tc-w{visibility:hidden}' +
      '@media(max-width:620px){' + tous(BULLES) + '{left:calc(var(--sl) + 122px)!important;right:calc(var(--sr) + 190px)!important;font-size:12px!important;max-height:62vh}' + T + 'body #av-dialog:has(button) .av-suite{display:none}#tt-annonce b{font-size:15.5px!important}#tt-annonce i{display:none}' + T + 'body .tip{font-size:11px!important}' + T + 'body #av-dialog .av-choix{margin-left:-34px}' + T + 'body #av-dialog .av-choix button{font-size:11px}#tt-annonce{padding:4px 12px 6px}}' +
      // ---- repères et textes qui flottent dans le monde
      H + '.marker{transition:opacity .25s;margin:-9px 0 0 -9px}' + H + '.marker .diamond{width:15px;height:15px;border-width:2px;box-shadow:0 0 8px var(--mc)}' + H + '.marker span{font-size:11px;margin-top:2px}' + H + '.marker.cote.gauche{margin-left:calc(var(--sl) + 46px)}' + H + '.marker.cote.droite{margin-left:calc(-9px - var(--sr))}' + H + '.marker.cote:before{font-size:24px}' + H + '.marker.tt-devant{opacity:.55}' +
      T + '#ab-cible{font-size:11px!important}' + T + '#ab-cible i{border-left-width:7px;border-right-width:7px;border-bottom-width:12px}' + T + '#ab-cible span{font-size:10px}' +
      H + '.floats .float{font-size:16px!important;margin-left:10px}' + H + '.crosshair .hs{font-size:13px}' +
      T + '.cr-bubble{font-size:11px;padding:2px 8px;border-width:2px;border-radius:10px;white-space:normal;width:max-content;max-width:170px;text-align:center}' + T + '.p2i-big{top:25%!important;font-size:54px!important}' + T + '.p2i-big.small{font-size:30px!important}' +
      T + '.tc-use-label{right:calc(var(--sr) + 172px);bottom:calc(var(--sb) + 190px);max-width:150px;font-size:11px;padding:3px 9px;text-align:center}' + T + 'body.tt-parle .tc-use-label,' + T + 'body.tt-annonce .tc-use-label{visibility:hidden}' + T + '.tc-btn span{font-size:10px;opacity:.8}' +
      H + '.weapon-name{zoom:1;font-size:12px;bottom:calc(var(--sb) + 46px)}' + H + '.weapon-name.show{animation-duration:1s}' +
      T + '.def-todo{left:auto!important;right:calc(var(--sr) + 8px);top:calc(var(--st) + 38px)!important;max-width:min(220px,29vw)!important;font-size:11px!important;line-height:1.3!important;padding:4px 9px!important;border-width:2px!important}' + T + '.def-todo span:not(.cur):not(:has(.cur)),' + T + '.def-todo br{display:none}' + T + '.def-todo b{font-size:12.5px}' + T + '.def-todo small{font-size:10px}' +
      // ---- coin en haut à gauche : boutons, cœurs, carte, pièces
      T + '.tc-top [title^="Aide"],' + T + '.tc-top [title^="Son"],' + T + 'body #mto{display:none!important}' +
      H + '#mc-crea{left:var(--tt-rang,240px);top:calc(var(--st) + 6px);width:40px;height:40px;padding:0;justify-content:center;font-size:0;border-radius:12px;box-sizing:border-box}' + H + '#mc-crea>*{display:none}' + H + '#mc-crea:before{content:"✨";font-size:20px}' + H + '#mc-crea.on:before{content:"✕"}' +
      T + 'body #mc-mini{left:calc(var(--sl) + 8px);top:calc(var(--tt-col,74px) + 0px);width:54px;height:54px}' + T + 'body #mc-mini span{display:none}' + T + 'body.tt-radar #mc-mini{visibility:hidden}' +
      T + 'body #tv-bt{left:calc(var(--sl) + 8px);top:calc(var(--tt-col,74px) + 2px);width:40px;height:40px;padding:0;box-sizing:border-box;font-size:0;transform:none;display:flex;align-items:center;justify-content:center;border-width:2px}' + T + 'body #tv-bt.cache{display:none}' + T + 'body #tv-bt:before{content:"🗺️";font-size:20px}' + T + 'body #tv-bt>*{display:none}' +
      T + 'body #mc-radar{left:calc(var(--sl) + 8px)!important;top:calc(var(--tt-col,74px) + 0px)!important;width:58px!important;height:58px!important}' + T + 'body #fo-sonar{left:calc(var(--sl) + 4px);top:calc(var(--tt-col,74px) + -2px);width:66px;font-size:10px}' +
      H + '#bq-or{left:calc(var(--sl) + 72px);top:calc(var(--tt-col,74px) + 1px);font-size:13px;padding:1px 8px 1px 5px;border-width:0;background:#14102c80}' + H + '#bq-plus{left:calc(var(--sl) + 128px);top:calc(var(--tt-col,74px) + 2px);font-size:13px}' +
      H + '.brain{zoom:1;left:calc(var(--sl) + 72px);top:calc(var(--tt-col,74px) + 25px);font-size:13px;padding:1px 8px 1px 5px;border-width:0;background:#14102c80}' +
      T + 'body #av-chip{left:calc(var(--sl) + 8px);top:calc(var(--tt-col,74px) + 62px);width:38px;height:38px;padding:0;box-sizing:border-box;font-size:0;transform:none;border-width:2px;border-radius:11px}' + T + 'body #av-chip:not(.cache){display:flex;align-items:center;justify-content:center}' + T + 'body #av-chip>*{display:none}' + T + 'body #av-chip:before{content:"📖";font-size:20px}' + T + 'body #av-chip.neuf{animation:ttneuf .5s ease 4}@keyframes ttneuf{50%{transform:scale(1.18);border-color:#fff}}' +
      H + '#bq-auto{left:calc(var(--sl) + 52px);top:calc(var(--tt-col,74px) + 62px);width:38px;height:38px;padding:0;box-sizing:border-box;font-size:0;border-width:2px;border-radius:11px;text-align:center}' + H + '#bq-auto:not(.cache){display:flex;align-items:center;justify-content:center}' + H + '#bq-auto>*{display:none}' + H + '#bq-auto:before{content:"🏎️";font-size:20px}' +
      T + '#mc-duo-t.on{left:calc(var(--sl) + 96px);top:calc(var(--tt-col,74px) + 59px)}' + T + '#oc-air{right:calc(var(--sr) + 10px)}' + T + '#oc-air div{height:58px}' +
      '@media(prefers-reduced-motion:reduce){#tt-annonce.on,#tt-annonce.fin{animation-duration:.01s}}';
    document.head.appendChild(st);
  }

  function vu(e) { if (!e) return false; var s = getComputedStyle(e); return s.display !== 'none' && +s.opacity > .05 && e.getBoundingClientRect().width > 2; }
  function borne(v, a, b) { return Math.max(a, Math.min(b, v)); }

  window.MCTextes = function (g, K) {
    if (!g || !g.hud || g.hud.ttOk || !document.documentElement.classList.contains('touch')) return; css();
    var hud = g.hud, I = K.I, tx = K.tx || function (t) { return t; }, R = document.documentElement.style, el = document.createElement('div'); hud.ttOk = true;
    el.id = 'tt-annonce'; hud.root.appendChild(el);
    var file = [], cours = null, reste = 0, t = 0;

    /* ---------- au milieu : un seul message à la fois, puis il s'efface ---------- */
    function annonce(o) {
      var cle = (o.haut || '') + o.titre + '|' + (o.texte || ''); if (cours && cours.cle === cle || file.some(function (f) { return f.cle === cle; })) return;
      o.cle = cle; o.ne = t; file.push(o); if (file.length > 8) for (var i = 0; i < file.length; i++) if (file[i].court) { file.splice(i, 1); break; }
    }
    function ligne(tag, txt, html) { if (!txt) return; txt = String(txt).replace(/ ([:!?»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'); var e = document.createElement(tag); if (html) e.innerHTML = txt; else e.textContent = txt; el.appendChild(e); return e; }
    function montrer(o) {
      cours = o; el.innerHTML = ''; if (o.img) { var im = document.createElement('img'); im.alt = ''; im.src = o.img; el.appendChild(im); }
      var b = ligne('b', o.titre, o.html); if (b) { b.style.color = o.couleur || '#fff'; if (o.haut) { var s = document.createElement('small'); s.textContent = o.haut; b.insertBefore(s, b.firstChild); } }
      ligne('span', o.texte); ligne('i', o.sub);
      var n = el.textContent.length; el.className = 'on' + (String(o.titre).length > 34 ? ' long' : ''); reste = borne(1.5 + n * .062, 2.2, 8.5) * (file.length > 1 ? .75 : 1) + (o.legende ? .8 : 0);
    }
    function film() { return !!(window.MCCine && window.MCCine.enCours); }
    function avancer(dt) {
      if (I.mode !== 'playing' || film() || document.querySelector('#mc-cine .ti.haut.on')) return; t += dt; reste -= dt;
      if (cours && reste <= 0) { if (!cours.part) { cours.part = true; el.className = 'fin'; reste = .34; } else { cours = null; el.className = ''; el.innerHTML = ''; } }
      while (!cours && file.length) { var o = file.shift(); if (o.court && t - o.ne > 25) continue; montrer(o); }
    }

    /* ---------- en haut à droite : les petits messages ---------- */
    hud.toast = function (o) {
      var texte = tx(String(o.text == null ? '' : o.text)); if (!texte || /^✋/.test(texte) && document.querySelector('.tc-use-label.on')) return; if (o.big) { annonce({ titre: texte, html: true, couleur: o.color, court: true }); return; }
      var L = hud.toasts, e, i; for (i = 0; i < L.children.length; i++) if (L.children[i].ttTexte === texte && !L.children[i].classList.contains('out')) return;
      e = document.createElement('div'); e.className = 'toast'; e.ttTexte = texte; e.innerHTML = texte; e.style.color = o.color || '#fff'; L.appendChild(e); while (L.children.length > 2) L.firstChild.remove();
      var d = borne(1500 + texte.length * 60, 2200, 8500); setTimeout(function () { e.classList.add('out'); }, d); setTimeout(function () { e.remove(); }, d + 320);
    };

    /* ---------- les annonces du jeu passent toutes par la même file ---------- */
    function vider() {
      // le jeu ne doit jamais ouvrir sa propre fenêtre (elle arrête la partie, et elle est cachée sur téléphone)
      if (hud.popupOpen) { var z = function (c) { return hud.popupEl.querySelector(c).textContent; }, o = { titre: z('.p-title'), texte: z('.p-text'), sub: z('.p-sub'), couleur: hud.popupEl.style.getPropertyValue('--pc') }; hud.closePopup(); annonce(o); }
      // les cinématiques choisissent d'abord dans la file (cine-scenes.js) : une annonce par image, et rien pendant un film
      var q = hud.popupQueue, E; if (film()) return; if (!hud.popupOpen && q.length && I.mode === 'playing') { E = q.shift(); annonce({ titre: tx(E.title || ''), texte: tx(E.text || ''), sub: tx(E.sub || ''), couleur: E.color, legende: !!E.legendary, img: E.weapon && K.img ? K.img(E.weapon) : '' }); }
      var b = hud.banner; if (b.classList.contains('show') && !b.classList.contains('hidden')) {
        b.classList.add('hidden'); b.classList.remove('show'); clearTimeout(hud._foldT); hud.mission.classList.add('folded');
        var h = hud.root.querySelector('.m-hint'), p = b.querySelector('.b-title').textContent; annonce({ haut: b.querySelector('.b-top').textContent, titre: p, texte: h && p.indexOf(hud.root.querySelector('.m-title').textContent) >= 0 ? h.textContent : '', couleur: '#ffd34d' });
      }
    }

    // les panneaux écrits directement par les autres fichiers passent aussi par la traduction des touches
    function traduire(n) { var w = document.createTreeWalker(n, 4), q, v; while ((q = w.nextNode())) { v = tx(q.nodeValue); if (v !== q.nodeValue) q.nodeValue = v; } }
    /* ---------- ranger : 2 infos au plus sous la boussole, bulle en bas, petits messages sous MISSION ---------- */
    var avant = {}; function poser(n, v) { if (avant[n] !== v) { avant[n] = v; R.setProperty(n, v); } }
    function ranger() {
      var W = innerWidth, L = [], i, e, y, rang = 0, boite, tc = g.touch && g.touch.top;
      if (!document.getElementById('tt-gat')) for (i = 0; i < hud.root.children.length; i++) { e = hud.root.children[i]; if (!e.id && !e.className && /SULFATEUSE/.test(e.textContent)) e.id = 'tt-gat'; }
      if (tc) { boite = tc.getBoundingClientRect(); rang = boite.right; if (boite.width) poser('--tt-rang', Math.round(boite.right + 6) + 'px'); var c = document.getElementById('mc-crea'); if (vu(c)) rang = Math.max(rang, c.getBoundingClientRect().right); }
      var fl = document.querySelector('#av-chip:not(.cache) .av-flair'), fm = document.getElementById('tt-flair'), ft = fl ? fl.textContent : ''; if (ft && !fm) { fm = document.createElement('div'); fm.id = 'tt-flair'; fm.style.cssText = 'position:absolute;background:#14102cc4;color:#ffe066;font-weight:800;pointer-events:none'; hud.root.appendChild(fm); } if (fm) { if (fm.textContent !== ft) fm.textContent = ft; fm.classList.toggle('hidden', !ft); }
      var bous = vu(hud.compass) ? hud.compass.getBoundingClientRect().bottom : 4; y = Math.round(bous + 4); if (W - 2 * rang < 300) y = Math.max(y, Math.round((boite ? boite.bottom : 46) + 3));
      LIGNES.forEach(function (l) { document.querySelectorAll(l[0]).forEach(function (n) { if (vu(n) && !L.some(function (q) { return q.n === n; })) L.push({ n: n, p: n.dataset.prio ? +n.dataset.prio : l[1] }); }); });
      var ctx = document.querySelector('.tc-use-label.on'); L.sort(function (a, b) { return a.p - b.p; }); var k = 0;
      L.forEach(function (q) { var n = q.n, cache = k >= (cours ? 1 : 2) || q.p >= 9 && k >= 1 || ctx && n === hud.tipEl && !(g.player && g.player.vehicle); n.classList.toggle('tt-att', !!cache); if (cache) return; traduire(n); var v = y + 'px'; if (n.style.getPropertyValue('--tt-y') !== v) n.style.setProperty('--tt-y', v); y += Math.round(n.getBoundingClientRect().height) + 3; k++; });
      poser('--tt-annonce', Math.round(Math.max(y + 2, innerHeight * .17)) + 'px');
      var air = document.getElementById('oc-air'), bas = hud.mission.getBoundingClientRect().bottom, td = document.querySelector('.def-todo'); if (vu(td)) bas = Math.max(bas, td.getBoundingClientRect().bottom);
      var tl = hud.root.querySelector('.topleft'); poser('--tt-col', Math.round(Math.max((boite && boite.bottom || 46) + 28, tl ? tl.getBoundingClientRect().bottom + 6 : 0)) + 'px');
      poser('--tt-toast', Math.round(Math.max(bas, 30) + 6) + 'px'); poser('--tt-air', vu(air) ? '44px' : '0px');
      var parle = false; BULLES.forEach(function (s) { document.querySelectorAll(s).forEach(function (b) { if (vu(b)) { parle = true; traduire(b); } }); }); document.body.classList.toggle('tt-parle', parle); document.body.classList.toggle('tt-annonce', !!cours && !!ctx && el.getBoundingClientRect().bottom > innerHeight * .36);
      document.body.classList.toggle('tt-radar', vu(document.getElementById('mc-radar')) || vu(document.getElementById('fo-sonar')));
    }

    /* ---------- le losange de la mission s'efface quand il passe devant le joueur ---------- */
    function losange() {
      var m = hud.marker, p = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(m.style.transform); if (!p) return;
      m.classList.toggle('tt-devant', +p[1] > innerWidth * .36 && +p[1] < innerWidth * .6 && +p[2] > innerHeight * .34 && +p[2] < innerHeight * .88);
    }
    var maj = hud.update, c = 0, astuce = '', dernier = null;
    hud.update = function (dt) { vider(); hud.popupT = Math.max(hud.popupT || 0, .2 + Math.min(dt || 0, .04)); maj.call(hud, dt); if (hud.popupOpen) vider(); avancer(dt); losange(); if ((c -= dt) <= 0 || hud.tipEl.textContent !== astuce || cours !== dernier) { c = .12; astuce = hud.tipEl.textContent; dernier = cours; ranger(); } };
    window.MCTextes.annonce = annonce; window.MCTextes.vider = function () { file.length = 0; cours = null; el.className = ''; el.innerHTML = ''; hud.toasts.innerHTML = ''; };

  };
})();
