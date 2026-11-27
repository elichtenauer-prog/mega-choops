<?php require __DIR__ . '/lib.php';
$brut = file_get_contents('php://input'); $sig = $_SERVER['HTTP_STRIPE_SIGNATURE'] ?? ''; $ok = false; $c = mc_cfg();
if (preg_match('/t=(\d+)/', $sig, $mt) && preg_match_all('/v1=([0-9a-f]{64})/', $sig, $mv) && abs(time() - (int)$mt[1]) < 300)
  foreach (['live', 'test'] as $mode) if (!empty($c[$mode]['whsec'])) foreach ($mv[1] as $v)
    if (hash_equals(hash_hmac('sha256', $mt[1] . '.' . $brut, $c[$mode]['whsec']), $v)) $ok = true;
if (!$ok) { http_response_code(400); exit('signature'); }
$e = json_decode($brut, true); $db = mc_db();
if (!is_array($e) || !is_string($e['id'] ?? null) || !is_string($e['type'] ?? null)) { http_response_code(400); exit('forme'); }
if (($e['livemode'] ?? false) !== (mc_mode() === 'live')) exit('autre mode');
$q = $db->prepare('SELECT 1 FROM evts WHERE id = ?'); $q->execute([$e['id']]); if ($q->fetchColumn()) exit('deja');
$o = $e['data']['object'] ?? [];
if ($e['type'] === 'checkout.session.completed' || $e['type'] === 'checkout.session.async_payment_succeeded') { if (($o['payment_status'] ?? '') === 'paid' && in_array((string)($o['payment_link'] ?? ''), MC_PLINKS[mc_mode()], true) && mc_livrer($o['id'] ?? '') === null) { $q = $db->prepare('SELECT annule FROM achats WHERE session = ?'); $q->execute([(string)($o['id'] ?? '')]); if (!$q->fetchColumn()) { http_response_code(500); exit('a refaire'); } } }
if ($e['type'] === 'charge.refunded' || $e['type'] === 'charge.dispute.created') { $pi = $o['payment_intent'] ?? ''; if (is_string($pi) && $pi !== '') { $db->prepare('INSERT OR IGNORE INTO annulations VALUES(?)')->execute([$pi]); $db->prepare('UPDATE achats SET annule = 1 WHERE intent = ?')->execute([$pi]); } }
$db->prepare('INSERT OR IGNORE INTO evts VALUES(?,?)')->execute([$e['id'], time()]);
echo 'ok';
