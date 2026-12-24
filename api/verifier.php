<?php require __DIR__ . '/lib.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !mc_mode()) mc_json(['ok' => false], 400);
$db = mc_db(); $ip = $_SERVER['REMOTE_ADDR'] ?? '?'; $t = time();
$db->prepare('DELETE FROM essais WHERE quand < ?')->execute([$t - 900]);
$q = $db->prepare('SELECT COUNT(*) FROM essais WHERE ip = ?'); $q->execute([$ip]);
if ($q->fetchColumn() >= 10) mc_json(['ok' => false, 'attendre' => true], 429);
$in = json_decode(file_get_contents('php://input'), true); $code = mc_norm(is_array($in) && is_string($in['code'] ?? null) ? $in['code'] : '');
if (!$code) mc_json(['ok' => false]);
if (hash_equals(MC_PAUL, hash('sha256', $code))) { $p = mc_paul_lire(); mc_json(['ok' => true, 'jeton' => mc_paul_jeton(), 'partie' => $p['partie'], 'rev' => $p['rev']]); }
$r = null; if ($code) { $q = $db->prepare('SELECT session, annule, activations FROM achats WHERE code_h = ? AND mode = ?'); $q->execute([mc_h($code), mc_mode()]); $r = $q->fetch(PDO::FETCH_ASSOC); }
if (!$r || $r['annule'] || $r['activations'] >= 40) { $db->prepare('INSERT INTO essais VALUES(?,?)')->execute([$ip, $t]); mc_json(['ok' => false]); }
$db->prepare('UPDATE achats SET activations = activations + 1 WHERE session = ?')->execute([$r['session']]);
$jeton = mc_h('jeton|' . $code);
try { mc_compte_ouvrir($jeton); } catch (Throwable $x) { /* la partie gardée sur le site ne doit jamais empêcher de débloquer le jeu */ }
mc_json(['ok' => true, 'jeton' => $jeton]);
