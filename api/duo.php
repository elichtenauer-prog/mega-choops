<?php require __DIR__ . '/lib.php';
// MEGA CHOOPS - Mode Duo : salon à deux, ouvert par un code de 4 dessins.
// Sert à mettre deux appareils en relation (puis ils se parlent en direct), et de relais de secours si le direct ne passe pas.
// Rien de personnel n'est gardé : le code, deux clés tirées au hasard, les messages en attente (effacés dès qu'ils sont lus),
// et pendant une heure une empreinte de l'adresse de connexion, seulement pour freiner les abus.
// Base à part (mc-private/duo.sqlite), vidée toute seule. Un salon = 2 joueurs, pas un de plus.
const DUO_ICONES = 16;        // nombre de dessins possibles par case (16 x 16 x 16 x 16 = 65 536 codes)
const DUO_ATTENTE = 900;      // un salon sans invité s'efface après 15 minutes
const DUO_SILENCE = 240;      // un salon où plus personne ne parle s'efface après 4 minutes
const DUO_DUREE = 6 * 3600;   // durée maximale d'un salon
const DUO_MAX_MSG = 20000;    // taille maximale d'un message (octets)
const DUO_MAX_FILE = 400;     // messages en attente par joueur

if ($_SERVER['REQUEST_METHOD'] !== 'POST') mc_json(['ok' => false], 400);
$brut = file_get_contents('php://input', false, null, 0, 1500001); if (strlen($brut) > 1500000) mc_json(['ok' => false], 413);
$in = json_decode($brut, true); if (!is_array($in)) mc_json(['ok' => false], 400);

function duo_db() { static $d = null; if ($d) return $d;
  $d = new PDO('sqlite:' . mc_dir() . '/duo.sqlite'); $d->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION); $d->exec('PRAGMA busy_timeout = 4000'); $d->exec('PRAGMA journal_mode = WAL'); $d->exec('PRAGMA synchronous = NORMAL');
  $d->exec('CREATE TABLE IF NOT EXISTS salons(code TEXT PRIMARY KEY, h TEXT, i TEXT, cree INTEGER, vu_h INTEGER, vu_i INTEGER)');
  $d->exec('CREATE TABLE IF NOT EXISTS msgs(id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, pour TEXT, m TEXT)');
  $d->exec('CREATE INDEX IF NOT EXISTS msgs_c ON msgs(code, pour)');
  $d->exec('CREATE TABLE IF NOT EXISTS freins(ip TEXT, quoi TEXT, quand INTEGER)');
  return $d; }
function duo_ip() { $ip = (string)($_SERVER['REMOTE_ADDR'] ?? ''); $b = @inet_pton($ip); if ($b !== false && strlen($b) === 16) $ip = bin2hex(substr($b, 0, 8)); return hash('sha256', 'duo|' . $ip); }
// Vrai si cette connexion a déjà fait $max fois cette action pendant $duree secondes.
function duo_trop($quoi, $max, $duree, $compter = true) { $d = duo_db(); $ip = duo_ip();
  $d->prepare('DELETE FROM freins WHERE quand < ?')->execute([time() - 3600]);
  $q = $d->prepare('SELECT COUNT(*) FROM freins WHERE ip = ? AND quoi = ? AND quand > ?'); $q->execute([$ip, $quoi, time() - $duree]);
  $deja = (int)$q->fetchColumn(); $q->closeCursor(); if ($deja >= $max) return true;
  if ($compter) $d->prepare('INSERT INTO freins VALUES(?,?,?)')->execute([$ip, $quoi, time()]); return false; }
function duo_menage() { $d = duo_db(); $t = time();
  $q = $d->prepare('SELECT code FROM salons WHERE (i IS NULL AND cree < ?) OR (MAX(vu_h, COALESCE(vu_i, 0)) < CAST(? AS INTEGER)) OR cree < ?'); // CAST : sans lui, SQLite compare un nombre à un texte et ferme TOUS les salons
  $q->execute([$t - DUO_ATTENTE, $t - DUO_SILENCE, $t - DUO_DUREE]);
  foreach ($q->fetchAll(PDO::FETCH_COLUMN) as $c) duo_fermer($c); }
function duo_fermer($code) { $d = duo_db(); $d->prepare('DELETE FROM msgs WHERE code = ?')->execute([$code]); $d->prepare('DELETE FROM salons WHERE code = ?')->execute([$code]); }
function duo_code($v) { if (!is_array($v) || count($v) !== 4 || array_values($v) !== $v) return null; $o = [];
  foreach ($v as $n) { if (!is_int($n) || $n < 0 || $n >= DUO_ICONES) return null; $o[] = $n; } return implode('.', $o); }
function duo_cle($v) { return is_string($v) && preg_match('/^[a-f0-9]{32}\z/', $v) ? hash('sha256', $v) : null; }

$a = $in['a'] ?? ''; $d = duo_db(); $t = time();

if ($a === 'creer') {
  if (duo_trop('creer', 30, 3600)) mc_json(['ok' => false, 'attendre' => true], 429);
  duo_menage();
  $cle = bin2hex(random_bytes(16));
  for ($n = 0; $n < 40; $n++) { $c = []; for ($k = 0; $k < 4; $k++) $c[] = random_int(0, DUO_ICONES - 1);
    $q = $d->prepare('INSERT OR IGNORE INTO salons(code, h, i, cree, vu_h, vu_i) VALUES(?,?,NULL,?,?,NULL)'); $q->execute([implode('.', $c), hash('sha256', $cle), $t, $t]);
    if ($q->rowCount() === 1) mc_json(['ok' => true, 'code' => $c, 'cle' => $cle]);
    if ($n === 8) duo_menage(); }
  mc_json(['ok' => false], 503);
}

if ($a === 'rejoindre') {
  if (duo_trop('rate', 12, 900, false)) mc_json(['ok' => false, 'attendre' => true], 429);
  $code = duo_code($in['code'] ?? null); if (!$code) mc_json(['ok' => false], 400);
  $cle = bin2hex(random_bytes(16));
  // une seule place : la mise à jour ne passe que si personne n'a encore rejoint
  $q = $d->prepare('UPDATE salons SET i = ?, vu_i = ? WHERE code = ? AND i IS NULL AND cree > ?'); $q->execute([hash('sha256', $cle), $t, $code, $t - DUO_ATTENTE]);
  if ($q->rowCount() !== 1) { duo_trop('rate', 12, 900); mc_json(['ok' => false, 'inconnu' => true]); }
  mc_json(['ok' => true, 'cle' => $cle]);
}

$h = duo_cle($in['cle'] ?? null); if (!$h) mc_json(['ok' => false], 400);
$q = $d->prepare('SELECT code, h, i, vu_h, vu_i FROM salons WHERE h = ? OR i = ?'); $q->execute([$h, $h]); $s = $q->fetch(PDO::FETCH_ASSOC); $q->closeCursor();
if (!$s) mc_json(['ok' => false, 'fini' => true], 410);
$moi = hash_equals($s['h'], $h) ? 'h' : 'i'; $autre = $moi === 'h' ? 'i' : 'h';

if ($a === 'quitter') { duo_fermer($s['code']); mc_json(['ok' => true]); }

if ($a === 'echange') {
  $d->exec('BEGIN IMMEDIATE');
  $d->prepare("UPDATE salons SET vu_$moi = ? WHERE code = ?")->execute([$t, $s['code']]);
  $envoi = is_array($in['m'] ?? null) ? $in['m'] : [];
  if (count($envoi) > 80) { $d->exec('ROLLBACK'); mc_json(['ok' => false, 'trop' => true], 413); }
  $ins = $d->prepare('INSERT INTO msgs(code, pour, m) VALUES(?,?,?)');
  foreach ($envoi as $m) if (is_string($m) && strlen($m) <= DUO_MAX_MSG) $ins->execute([$s['code'], $autre, $m]);
  if ($envoi) { // file trop longue (l'autre ne lit plus) : on jette les plus vieux
    $q = $d->prepare('SELECT COUNT(*) FROM msgs WHERE code = ? AND pour = ?'); $q->execute([$s['code'], $autre]); $n = (int)$q->fetchColumn(); $q->closeCursor();
    if ($n > DUO_MAX_FILE) $d->prepare('DELETE FROM msgs WHERE id IN (SELECT id FROM msgs WHERE code = ? AND pour = ? ORDER BY id LIMIT ?)')->execute([$s['code'], $autre, $n - DUO_MAX_FILE]); }
  $q = $d->prepare('SELECT id, m FROM msgs WHERE code = ? AND pour = ? ORDER BY id LIMIT 120'); $q->execute([$s['code'], $moi]); $recu = []; $dernier = 0;
  foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $r) { $recu[] = $r['m']; $dernier = (int)$r['id']; }
  if ($dernier) $d->prepare('DELETE FROM msgs WHERE code = ? AND pour = ? AND id <= ?')->execute([$s['code'], $moi, $dernier]);
  $d->exec('COMMIT');
  $vuAutre = $s["vu_$autre"];
  mc_json(['ok' => true, 'm' => $recu, 'pair' => $s['i'] !== null, 'la' => $vuAutre !== null && $vuAutre > $t - 20]);
}
mc_json(['ok' => false], 400);
