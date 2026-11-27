<?php require __DIR__ . '/api/lib.php'; header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
// Page de réglage à usage unique : sans le bon lien secret, elle n'existe pas.
if (!hash_equals(MC_SETUP_HASH, hash('sha256', (string)($_GET['t'] ?? '')))) { http_response_code(404); exit; }
$dir = mc_dir(); $c = mc_cfg(); $msg = '';
if (!empty($c['live']['key']) && !empty($c['live']['whsec'])) { http_response_code(404); exit; } /* tout est réglé : la page disparaît */
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
  $k = trim($_POST['key'] ?? ''); $w = trim($_POST['whsec'] ?? '');
  if (!preg_match('/^(sk|rk)_(test|live)_[A-Za-z0-9]{16,}$/', $k, $m)) $msg = "Cette clé n'a pas la bonne forme. Elle doit commencer par rk_test_, sk_test_, rk_live_ ou sk_live_.";
  elseif ($w !== '' && !preg_match('/^whsec_[A-Za-z0-9]{16,}$/', $w)) $msg = "Le secret de webhook doit commencer par whsec_.";
  elseif (!empty($c[$m[2]]['key']) && $w !== '' && hash_equals($c[$m[2]]['key'], $k)) { $c[$m[2]]['whsec'] = $w;
    file_put_contents($dir . '/config.php', '<?php return ' . var_export($c, true) . ';', LOCK_EX); mc_cfg(true); $msg = 'Secret de webhook ajouté.'; }
  elseif (!empty($c[$m[2]]['key'])) $msg = "Une clé " . ($m[2] === 'live' ? 'réelle' : 'de test') . " est déjà enregistrée. Par sécurité, elle ne se remplace pas depuis cette page. Pour ajouter le secret de webhook, recollez la même clé avec le secret.";
  elseif (mc_stripe('checkout/sessions?limit=1', $m[2], $k) === null) $msg = "Stripe a refusé cette clé, rien n'a été enregistré. Vérifiez qu'elle est complète et qu'elle a le droit « Checkout Sessions : lecture ».";
  else { if (!is_dir($dir)) { mkdir($dir, 0700, true); file_put_contents($dir . '/.htaccess', "Require all denied\n"); }
    if (empty($c['pepper'])) $c['pepper'] = bin2hex(random_bytes(32));
    $c[$m[2]] = ['key' => $k, 'whsec' => $w];
    file_put_contents($dir . '/config.php', '<?php return ' . var_export($c, true) . ';', LOCK_EX); chmod($dir . '/config.php', 0600); mc_cfg(true);
    $msg = "Clé enregistrée et vérifiée auprès de Stripe."; } }
$e = fn($mode) => empty($c[$mode]['key']) ? 'pas encore de clé' : 'clé enregistrée (...' . substr($c[$mode]['key'], -4) . ')' . (empty($c[$mode]['whsec']) ? ', sans secret de webhook' : ', avec secret de webhook'); ?>
<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Réglages paiement</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:560px;margin:40px auto;padding:0 20px;color:#1b1438}input{width:100%;padding:12px;font:15px ui-monospace,monospace;box-sizing:border-box;margin:6px 0 16px;border:2px solid #1b1438;border-radius:8px}button{background:#1b1438;color:#fff;border:0;padding:14px 22px;font:700 16px system-ui;border-radius:8px}.m{background:#ffe066;padding:12px 14px;border-radius:8px}label{font-weight:700}</style></head><body>
<h1>Réglages paiement MEGA CHOOPS</h1>
<p>Mode test : <?= htmlspecialchars($e('test')) ?><br>Mode réel : <?= htmlspecialchars($e('live')) ?></p>
<?php if ($msg): ?><p class="m" role="status"><?= htmlspecialchars($msg) ?></p><?php endif; ?>
<form method="post" autocomplete="off">
<label for="k">Clé Stripe (secrète ou limitée)</label><input id="k" name="key" type="password" required autocomplete="off" spellcheck="false">
<label for="w">Secret de webhook (facultatif pour l'instant)</label><input id="w" name="whsec" type="password" autocomplete="off" spellcheck="false">
<button>Enregistrer</button></form>
<p>La clé est rangée dans un dossier privé, hors du site. Elle n'est jamais affichée ni envoyée ailleurs qu'à Stripe.</p></body></html>
