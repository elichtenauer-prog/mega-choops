<?php require_once __DIR__ . '/lib.php';
// Toutes les parties d'une famille, chacune à sa place (places.js). Ouvert par un code court choisi par la famille.
// Les codes courts ne sont JAMAIS dans ce dépôt, qui est public : leurs empreintes sont dans api/codes-prives.php, envoyé à la main sur le site.
// Un code court peut être deviné : rien ici ne permet d'effacer une partie, ni de la remplacer par une plus petite, et les anciennes versions restent.
const MCF_PLACES = 60;
function mcf_codes() { $f = __DIR__ . '/codes-prives.php'; $c = is_file($f) ? (include $f) : []; return is_array($c) ? $c : []; }
function mcf_jeton($nom) { return mc_h('famille|' . $nom); }
function mcf_compte($jeton) { foreach (array_keys(mcf_codes()) as $n) if (hash_equals(mcf_jeton($n), $jeton)) return $n; return null; }
function mcf_db() { static $fait = false; $d = mc_paul_db(); if (!$fait) { $fait = true;
  $d->exec('CREATE TABLE IF NOT EXISTS places(compte TEXT, place TEXT, rev INTEGER, quand INTEGER, temps REAL, blocs INTEGER, mission INTEGER, fini INTEGER, date INTEGER, partie BLOB, PRIMARY KEY(compte, place, rev))');
  $d->exec('CREATE TABLE IF NOT EXISTS places_noms(compte TEXT, place TEXT, nom TEXT, PRIMARY KEY(compte, place))');
  $d->exec('CREATE TABLE IF NOT EXISTS essais_court(ip TEXT, quand INTEGER)'); } return $d; }
// Essai d'un code court. Rend le jeton, false si le code est faux, null s'il y a eu trop d'essais.
function mcf_essayer($code) { $d = mcf_db(); $t = time();
  $ip = (string)($_SERVER['REMOTE_ADDR'] ?? ''); $b = @inet_pton($ip); if ($b !== false && strlen($b) === 16) $ip = bin2hex(substr($b, 0, 8));
  $d->prepare('DELETE FROM essais_court WHERE quand < ?')->execute([$t - 86400]);
  $n = function ($ou, $p) use ($d) { $q = $d->prepare('SELECT COUNT(*) FROM essais_court WHERE ' . $ou); $q->execute($p); return (int)$q->fetchColumn(); };
  if ($n('ip = ? AND quand > ?', [$ip, $t - 3600]) >= 8 || $n('ip = ?', [$ip]) >= 20 || $n('1', []) >= 300) return null;
  foreach (mcf_codes() as $nom => $h) if (password_verify($code, $h)) return mcf_jeton($nom);
  $d->prepare('INSERT INTO essais_court VALUES(?,?)')->execute([$ip, $t]); return false; }
function mcf_resume($s) { return ['temps' => (float)($s['gs']['time'] ?? 0), 'blocs' => intdiv(count($s['edits']), 4), 'mission' => (int)$s['missions']['i'], 'fini' => !empty($s['gs']['quest']['p2']['done']) ? 1 : 0, 'date' => (int)($s['date'] ?? 0)]; }
function mcf_dernier($c, $p) { $q = mcf_db()->prepare('SELECT rev, temps, blocs, partie FROM places WHERE compte = ? AND place = ? ORDER BY rev DESC LIMIT 1'); $q->execute([$c, $p]); return $q->fetch(PDO::FETCH_ASSOC) ?: null; }
function mcf_liste($c) { $q = mcf_db()->prepare('SELECT p.place, p.rev, p.temps, p.blocs, p.mission, p.fini, p.date, n.nom FROM places p LEFT JOIN places_noms n ON n.compte = p.compte AND n.place = p.place WHERE p.compte = ? AND p.rev = (SELECT MAX(rev) FROM places x WHERE x.compte = p.compte AND x.place = p.place) ORDER BY p.date DESC');
  $q->execute([$c]); return array_map(function ($r) { foreach (['rev', 'blocs', 'mission', 'date'] as $k) $r[$k] = (int)$r[$k]; $r['temps'] = (float)$r['temps']; $r['fini'] = (bool)$r['fini']; return $r; }, $q->fetchAll(PDO::FETCH_ASSOC)); }
// Rend ['rev'] si c'est enregistré, sinon la raison. Garde les 10 dernières versions, une par heure sur 2 jours et une par jour sur 60 jours.
function mcf_garder($c, $p, $json, $s, $base) { $d = mcf_db(); $m = mcf_resume($s); $d->exec('BEGIN IMMEDIATE');
  try { $v = mcf_dernier($c, $p); $rev = $v ? (int)$v['rev'] : 0; $non = null;
    if ($rev !== $base) $non = 'version';
    elseif ($v && ($m['temps'] < $v['temps'] - 60 || $m['blocs'] < $v['blocs'] * .9 - 200)) $non = 'recule';
    elseif (!$v) { $q = $d->prepare('SELECT COUNT(DISTINCT place) FROM places WHERE compte = ?'); $q->execute([$c]); if ($q->fetchColumn() >= MCF_PLACES) $non = 'plein'; }
    if ($non) { $d->exec('ROLLBACK'); return ['non' => $non, 'rev' => $rev]; }
    $q = $d->prepare('INSERT INTO places VALUES(?,?,?,?,?,?,?,?,?,?)'); foreach ([$c, $p, $rev + 1, time(), $m['temps'], $m['blocs'], $m['mission'], $m['fini'], $m['date']] as $i => $x) $q->bindValue($i + 1, $x);
    $q->bindValue(10, gzencode($json, 6), PDO::PARAM_LOB); $q->execute();
    $d->prepare('DELETE FROM places WHERE compte = ? AND place = ? AND rev <= ? AND NOT (quand > ? AND rev IN (SELECT MAX(rev) FROM places WHERE compte = ? AND place = ? GROUP BY quand / 3600)) AND NOT (quand > ? AND rev IN (SELECT MAX(rev) FROM places WHERE compte = ? AND place = ? GROUP BY quand / 86400))')
      ->execute([$c, $p, $rev - 9, time() - 2 * 86400, $c, $p, time() - 60 * 86400, $c, $p]);
    $d->exec('COMMIT'); return ['rev' => $rev + 1];
  } catch (Throwable $x) { try { $d->exec('ROLLBACK'); } catch (Throwable $y) { } throw $x; } }

if (realpath($_SERVER['SCRIPT_FILENAME'] ?? '') !== __FILE__) return; // chargé par verifier.php
if ($_SERVER['REQUEST_METHOD'] !== 'POST') mc_json(['ok' => false], 400);
$c = mcf_compte((string)($_SERVER['HTTP_X_MC_JETON'] ?? '')); if ($c === null) mc_json(['ok' => false], 403);
$a = $_GET['a'] ?? ''; $p = (string)($_GET['place'] ?? '');
if ($a === 'liste') { $l = mcf_liste($c);
  // première fois : l'ancienne partie gardée sur le site (celle de la maison) entre aussi dans la liste
  if (!$l) { $v = mc_paul_lire(); $s = json_decode($v['partie'], true); if (is_array($s)) { mcf_garder($c, 'ancienne-maison', $v['partie'], $s, 0); mcf_db()->prepare('INSERT OR IGNORE INTO places_noms VALUES(?,?,?)')->execute([$c, 'ancienne-maison', 'Ancienne maison']); $l = mcf_liste($c); } }
  mc_json(['ok' => true, 'parties' => $l]); }
if (!preg_match('/^[a-z0-9-]{4,40}\z/', $p)) mc_json(['ok' => false], 400);
if ($a === 'lire') { $v = mcf_dernier($c, $p); if (!$v) mc_json(['ok' => false], 404); mc_json(['ok' => true, 'rev' => (int)$v['rev'], 'partie' => gzdecode($v['partie'])]); }
$b = file_get_contents('php://input', false, null, 0, 4000001); if (strlen($b) > 4000000) mc_json(['ok' => false], 413);
if ($a === 'nom') { $n = preg_match('/^[^\x00-\x1f<>]{0,24}/u', (string)$b, $m) ? trim($m[0]) : ''; if (!mcf_dernier($c, $p)) mc_json(['ok' => false], 404);
  mcf_db()->prepare('INSERT OR REPLACE INTO places_noms VALUES(?,?,?)')->execute([$c, $p, $n]); mc_json(['ok' => true]); }
if ($a !== 'garder') mc_json(['ok' => false], 400);
if (substr($b, 0, 2) === "\x1f\x8b") $b = @gzdecode($b, 8000000);
$s = is_string($b) ? json_decode($b, true) : null;
if (!is_array($s) || ($s['v'] ?? 0) !== 4 || !is_array($s['gs'] ?? null) || !is_array($s['player']['items'] ?? null) || !is_int($s['missions']['i'] ?? null) || !is_array($s['edits'] ?? null)) mc_json(['ok' => false], 422);
$r = mcf_garder($c, $p, $b, $s, (int)($_GET['base'] ?? -1));
mc_json(isset($r['non']) ? ['ok' => false] + $r : ['ok' => true] + $r, isset($r['non']) ? 409 : 200);
