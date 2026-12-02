<?php require __DIR__ . '/api/lib.php'; header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
$sid = is_string($_GET['session_id'] ?? null) ? $_GET['session_id'] : ''; $code = null;
try { if (mc_mode() && !mc_trop('vues', 30, 600)) $code = mc_livrer($sid); } catch (Throwable $x) { $code = null; }
$test = strpos($sid, 'cs_test_') === 0; ?>
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Merci - MEGA CHOOPS</title>
<style>@font-face{font-family:Lilita;src:url(a/lilita.woff2)format("woff2");font-display:swap}@font-face{font-family:Nunito;font-weight:800;src:url(a/nunito-800.woff2)format("woff2");font-display:swap}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1b1438;color:#fff8e6;font:800 18px/1.5 Nunito,system-ui,sans-serif;padding:24px;box-sizing:border-box}
main{max-width:520px;text-align:center}h1{font:400 clamp(34px,8vw,52px)/1.05 Lilita,system-ui,sans-serif;color:#ffe066;margin:0 0 16px}
.code{white-space:nowrap;font:400 clamp(24px,7.4vw,46px)/1 Lilita,ui-monospace,monospace;letter-spacing:.04em;background:#fff8e6;color:#1b1438;border-radius:16px;padding:22px 16px;margin:26px 0;box-shadow:0 8px 0 #0d0921;user-select:all}
a.b{display:inline-block;background:#ffb21a;color:#1b1438;text-decoration:none;font-size:22px;padding:16px 28px;border-radius:14px;box-shadow:0 6px 0 #0d0921}a.b:focus-visible{outline:3px solid #fff;outline-offset:3px}
small{display:block;margin-top:22px;opacity:.8;font-size:15px}
.acts{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin:-8px 0 26px}.acts button{font:800 16px Nunito,system-ui,sans-serif;background:none;color:#7fe6ff;border:2px solid #7fe6ff;border-radius:12px;padding:9px 14px;cursor:pointer}
.carte{display:none}
@media print{body{background:#fff;color:#1b1438;display:block;padding:0}main{display:none}.carte{display:block;max-width:560px;margin:40px auto;border:4px dashed #1b1438;border-radius:24px;padding:36px;text-align:center;font:800 18px/1.5 Nunito,system-ui,sans-serif}
.carte h2{font:400 44px/1 Lilita,system-ui,sans-serif;margin:0 0 6px}.carte .code{box-shadow:none;border:3px solid #1b1438;margin:22px 0}.carte ol{text-align:left;display:inline-block;margin:0}}.t{background:#7fe6ff;color:#1b1438;border-radius:8px;padding:4px 10px;font-size:14px;display:inline-block;margin-bottom:14px}</style></head><body><main>
<?php if ($code): ?>
<?php if ($test): ?><div class="t">Paiement de test : aucun argent n'a bougé</div><?php endif; ?>
<h1>Merci ! Le jeu est débloqué.</h1>
<p>Voici votre code. Il vous est aussi envoyé par mail.</p>
<div class="code"><?= htmlspecialchars($code) ?></div>
<div class="acts"><button type="button" data-copy>Copier le code</button><button type="button" onclick="window.print()">Imprimer la carte cadeau</button></div>
<a class="b" href="jouer/">Jouer maintenant</a>
<small>Sur un autre appareil : ouvrez megachoops.com et tapez ce code dans « J'ai déjà un code ».</small>
<script>try{localStorage.setItem('mc-debloque',<?= json_encode(mc_h('jeton|' . $code)) ?>)}catch(e){}
(function(){var c=<?= json_encode($code) ?>,k='mc-paye-'+c;try{if(!localStorage.getItem(k)){localStorage.setItem(k,'1');var src=localStorage.getItem('mc-src')||'';navigator.sendBeacon&&navigator.sendBeacon('api/compte.php',new URLSearchParams({e:'paye',s:src}))}}catch(e){}
var b=document.querySelector('[data-copy]');b&&b.addEventListener('click',function(){try{navigator.clipboard.writeText(c);b.textContent='Code copié !'}catch(e){}})})();</script>
<?php else: ?>
<h1>On vérifie votre paiement</h1>
<p>Le paiement n'est pas encore confirmé. Rechargez cette page dans une minute. Si vous avez été débité et que rien ne s'affiche, écrivez à bonjour@megachoops.com.</p>
<a class="b" href="./">Retour au site</a>
<?php endif; ?></main>
<?php if ($code): ?><div class="carte"><h2>MEGA CHOOPS</h2><p>Ce code ouvre le jeu complet, le jeu d'aventure en blocs.</p><div class="code"><?= htmlspecialchars($code) ?></div>
<ol><li>Va sur <b>megachoops.com</b></li><li>Touche « J'ai déjà un code »</li><li>Tape le code ci-dessus</li></ol><p style="margin-top:18px">Bonne aventure !</p></div><?php endif; ?>
</body></html>
