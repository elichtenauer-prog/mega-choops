<?php require __DIR__ . '/lib.php';
// MEGA CHOOPS - Jouer à plusieurs : un salon de 4 joueurs au plus, ouvert par un seul code de 4 dessins.
// Remplace duo.php (2 joueurs), qui reste là pour les jeux pas encore rechargés.
// Celui qui invite est 'h', les invités sont 'i', 'j' et 'k'. Chaque invité ne parle qu'à 'h', qui fait passer aux autres.
// Sert à mettre les appareils en relation (puis ils se parlent en direct), et de relais de secours si le direct ne passe pas.
// Rien de personnel n'est gardé : le code, deux clés tirées au hasard, les messages en attente (effacés dès qu'ils sont lus),
// et pendant une heure une empreinte de l'adresse de connexion, seulement pour freiner les abus.
// Base à part (mc-private/duo4.sqlite), vidée toute seule. Un salon = 4 joueurs, pas un de plus.
const DUO_ICONES = 16;        // nombre de dessins possibles par case (16 x 16 x 16 x 16 = 65 536 codes)
const DUO_ATTENTE = 900;      // le code fait entrer pendant 15 minutes ; l'hôte peut le rouvrir
const DUO_SILENCE = 240;      // un salon où plus personne ne parle s'efface après 4 minutes
const DUO_DUREE = 6 * 3600;   // durée maximale d'un salon
const DUO_MAX_MSG = 20000;    // taille maximale d'un message (octets)
const DUO_MAX_FILE = 600;     // messages en attente par joueur
const DUO_INVITES = ['i', 'j', 'k'];

if ($_SERVER['REQUEST_METHOD'] !== 'POST') mc_json(['ok' => false], 400);
$brut = file_get_contents('php://input', false, null, 0, 1500001); if (strlen($brut) > 1500000) mc_json(['ok' => false], 413);
$in = json_decode($brut, true); if (!is_array($in)) mc_json(['ok' => false], 400);

function duo_db() { static $d = null; if ($d) return $d;
  $d = new PDO('sqlite:' . mc_dir() . '/duo4.sqlite'); $d->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION); $d->exec('PRAGMA busy_timeout = 4000'); $d->exec('PRAGMA journal_mode = WAL'); $d->exec('PRAGMA synchronous = NORMAL');
  $d->exec('CREATE TABLE IF NOT EXISTS salons(code TEXT PRIMARY KEY, h TEXT, cree INTEGER, ouvert INTEGER, vu INTEGER)');
  $d->exec('CREATE TABLE IF NOT EXISTS places(code TEXT, n TEXT, cle TEXT UNIQUE, jeton TEXT, vu INTEGER, PRIMARY KEY(code, n))');
  $d->exec('CREATE TABLE IF NOT EXISTS msgs(id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT, pour TEXT, de TEXT, m TEXT)');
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
  // un salon s'efface : code périmé et personne dedans, hôte muet, ou trop vieux (CAST : sans lui, SQLite compare un nombre à un texte)
  $q = $d->prepare('SELECT code FROM salons WHERE (ouvert < CAST(? AS INTEGER) AND NOT EXISTS (SELECT 1 FROM places WHERE places.code = salons.code)) OR vu < CAST(? AS INTEGER) OR cree < CAST(? AS INTEGER)');
  $q->execute([$t, $t - DUO_SILENCE, $t - DUO_DUREE]);
  foreach ($q->fetchAll(PDO::FETCH_COLUMN) as $c) duo_fermer($c);
  $q = $d->prepare('SELECT code, n FROM places WHERE vu < CAST(? AS INTEGER)'); $q->execute([$t - DUO_SILENCE]);
  foreach ($q->fetchAll(PDO::FETCH_NUM) as $p) duo_liberer($p[0], $p[1]); }
// un invité s'en va : sa place et ses messages disparaissent, les autres continuent
function duo_liberer($code, $n) { $d = duo_db(); $d->prepare('DELETE FROM msgs WHERE code = ? AND (pour = ? OR de = ?)')->execute([$code, $n, $n]); $d->prepare('DELETE FROM places WHERE code = ? AND n = ?')->execute([$code, $n]); }
function duo_fermer($code) { $d = duo_db(); $d->prepare('DELETE FROM msgs WHERE code = ?')->execute([$code]); $d->prepare('DELETE FROM places WHERE code = ?')->execute([$code]); $d->prepare('DELETE FROM salons WHERE code = ?')->execute([$code]); }
function duo_code($v) { if (!is_array($v) || count($v) !== 4 || array_values($v) !== $v) return null; $o = [];
  foreach ($v as $n) { if (!is_int($n) || $n < 0 || $n >= DUO_ICONES) return null; $o[] = $n; } return implode('.', $o); }
function duo_cle($v) { return is_string($v) && preg_match('/^[a-f0-9]{32}\z/', $v) ? hash('sha256', $v) : null; }

$a = $in['a'] ?? ''; $d = duo_db(); $t = time();

if ($a === 'creer') {
  if (duo_trop('creer', 30, 3600)) mc_json(['ok' => false, 'attendre' => true], 429);
  duo_menage();
  $cle = bin2hex(random_bytes(16));
  for ($n = 0; $n < 40; $n++) { $c = []; for ($k = 0; $k < 4; $k++) $c[] = random_int(0, DUO_ICONES - 1);
    $q = $d->prepare('INSERT OR IGNORE INTO salons(code, h, cree, ouvert, vu) VALUES(?,?,?,?,?)'); $q->execute([implode('.', $c), hash('sha256', $cle), $t, $t + DUO_ATTENTE, $t]);
    if ($q->rowCount() === 1) mc_json(['ok' => true, 'code' => $c, 'cle' => $cle]); }
  mc_json(['ok' => false], 503);
}

if ($a === 'rejoindre') {
  if (duo_trop('rate', 12, 900, false)) mc_json(['ok' => false, 'attendre' => true], 429);
  $code = duo_code($in['code'] ?? null); if (!$code) mc_json(['ok' => false], 400);
  duo_menage();
  $cle = bin2hex(random_bytes(16)); $h = hash('sha256', $cle); $plein = false;
  $d->exec('BEGIN IMMEDIATE');
  $q = $d->prepare('SELECT ouvert FROM salons WHERE code = ?'); $q->execute([$code]); $o = $q->fetchColumn(); $q->closeCursor();
  if ($o !== false && (int)$o > $t) { $plein = true;
    foreach (DUO_INVITES as $n) { // la première place libre ; la clé (code, n) empêche d'être deux sur la même
      $q = $d->prepare('INSERT OR IGNORE INTO places(code, n, cle, jeton, vu) VALUES(?,?,?,?,?)'); $q->execute([$code, $n, $h, substr($h, 0, 8), $t]);
      if ($q->rowCount() === 1) { $d->exec('COMMIT'); mc_json(['ok' => true, 'cle' => $cle, 'n' => $n]); } } }
  $d->exec('COMMIT');
  if ($plein) mc_json(['ok' => false, 'plein' => true]);
  duo_trop('rate', 12, 900); mc_json(['ok' => false, 'inconnu' => true]);
}

$h = duo_cle($in['cle'] ?? null); if (!$h) mc_json(['ok' => false], 400);
$q = $d->prepare("SELECT code, 'h' AS n FROM salons WHERE h = ? UNION ALL SELECT code, n FROM places WHERE cle = ?"); $q->execute([$h, $h]); $s = $q->fetch(PDO::FETCH_ASSOC); $q->closeCursor();
if (!$s) mc_json(['ok' => false, 'fini' => true], 410);
$moi = $s['n']; $code = $s['code'];

if ($a === 'quitter') { if ($moi === 'h') duo_fermer($code); else duo_liberer($code, $moi); mc_json(['ok' => true]); }
if ($a === 'ouvrir' && $moi === 'h') { $d->prepare('UPDATE salons SET ouvert = ? WHERE code = ?')->execute([$t + DUO_ATTENTE, $code]); mc_json(['ok' => true]); }
if ($a === 'liberer' && $moi === 'h' && in_array($in['n'] ?? '', DUO_INVITES, true)) { duo_liberer($code, $in['n']); mc_json(['ok' => true]); }

// m : liste de [pour, message]. Un invité écrit toujours à 'h'. Réponse : m = liste de [de, message], ici = places prises
if ($a === 'echange') {
  $envoi = is_array($in['m'] ?? null) ? $in['m'] : [];
  if (count($envoi) > 240) mc_json(['ok' => false, 'trop' => true], 413);
  $d->exec('BEGIN IMMEDIATE');
  if ($moi === 'h') $d->prepare('UPDATE salons SET vu = ? WHERE code = ?')->execute([$t, $code]); else $d->prepare('UPDATE places SET vu = ? WHERE code = ? AND n = ?')->execute([$t, $code, $moi]);
  $ici = []; $q = $d->prepare('SELECT n, jeton FROM places WHERE code = ?'); $q->execute([$code]); foreach ($q->fetchAll(PDO::FETCH_NUM) as $p) $ici[$p[0]] = $p[1];
  $ins = $d->prepare('INSERT INTO msgs(code, pour, de, m) VALUES(?,?,?,?)'); $touche = [];
  foreach ($envoi as $e) { if (!is_array($e) || !isset($e[0], $e[1]) || !is_string($e[1]) || strlen($e[1]) > DUO_MAX_MSG) continue;
    $pour = $moi === 'h' ? $e[0] : 'h'; if (!is_string($pour) || $pour !== 'h' && !isset($ici[$pour]) || $pour === $moi) continue;
    $ins->execute([$code, $pour, $moi, $e[1]]); $touche[$pour] = 1; }
  foreach ($touche as $pour => $_) { // file trop longue (l'autre ne lit plus) : on jette les plus vieux
    $q = $d->prepare('SELECT COUNT(*) FROM msgs WHERE code = ? AND pour = ?'); $q->execute([$code, $pour]); $n = (int)$q->fetchColumn(); $q->closeCursor();
    if ($n > DUO_MAX_FILE) $d->prepare('DELETE FROM msgs WHERE id IN (SELECT id FROM msgs WHERE code = ? AND pour = ? ORDER BY id LIMIT ?)')->execute([$code, $pour, $n - DUO_MAX_FILE]); }
  $q = $d->prepare('SELECT id, de, m FROM msgs WHERE code = ? AND pour = ? ORDER BY id LIMIT 240'); $q->execute([$code, $moi]); $recu = []; $dernier = 0;
  foreach ($q->fetchAll(PDO::FETCH_ASSOC) as $r) { $recu[] = [$r['de'], $r['m']]; $dernier = (int)$r['id']; }
  if ($dernier) $d->prepare('DELETE FROM msgs WHERE code = ? AND pour = ? AND id <= ?')->execute([$code, $moi, $dernier]);
  $d->exec('COMMIT');
  mc_json(['ok' => true, 'm' => $recu, 'ici' => (object)$ici]);
}
mc_json(['ok' => false], 400);
