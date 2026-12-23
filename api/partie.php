<?php require __DIR__ . '/lib.php';
// La partie de Paul gardée sur le site : lue et enregistrée seulement avec le jeton donné par son code.
if ($_SERVER['REQUEST_METHOD'] !== 'POST') mc_json(['ok' => false], 400);
if (!hash_equals(mc_paul_jeton(), (string)($_SERVER['HTTP_X_MC_JETON'] ?? ''))) mc_json(['ok' => false], 403);
if (($_GET['a'] ?? '') === 'lire') { $p = mc_paul_lire(); $connue = $_GET['rev'] ?? '';
  mc_json($connue === (string)$p['rev'] ? ['ok' => true, 'rev' => $p['rev']] : ['ok' => true, 'rev' => $p['rev'], 'partie' => $p['partie']]); }
$b = file_get_contents('php://input', false, null, 0, 4000001); if (strlen($b) > 4000000) mc_json(['ok' => false], 413);
if (substr($b, 0, 2) === "\x1f\x8b") $b = @gzdecode($b, 8000000);
$s = is_string($b) ? json_decode($b, true) : null;
if (!is_array($s) || ($s['v'] ?? 0) !== 4 || !is_array($s['gs'] ?? null) || !is_array($s['player']['items'] ?? null) || !is_int($s['missions']['i'] ?? null) || !is_array($s['edits'] ?? null)) mc_json(['ok' => false], 422);
$rev = mc_paul_garder($b, (int)($_GET['base'] ?? -1));
mc_json($rev === null ? ['ok' => false, 'rev' => mc_paul_lire()['rev']] : ['ok' => true, 'rev' => $rev], $rev === null ? 409 : 200);
