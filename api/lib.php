<?php
// MEGA CHOOPS - paiement et codes. Aucun secret dans ce dépôt : tout est dans un dossier privé hors du site.
const MC_SETUP_HASH = '06dea5eca126e8b44b7bdfe6bc0a798f05e1bffa5512361455c7328a7b171a51';
function mc_dir() { return dirname(__DIR__, 2) . '/mc-private'; }
// Code personnel de Paul (empreinte) : ouvre le jeu et rend sa partie, sans achat.
const MC_PAUL = 'd7dc35c2e4ff67df332615abda1a24b8c1e7644b421d1cd6cf143e5306926d91';
// Liens de paiement autorisés (identifiants publics, pas des secrets). Seul un paiement passé par eux donne un code.
const MC_PLINKS = ['test' => ['plink_1UgWo4DWZX930Iz1onO5X2eJ'], 'live' => ['plink_1UgXz2D2p5lJttNw7i4j8iPA']];
function mc_cfg($recharger = false) { static $c = null; if ($c === null || $recharger) { $f = mc_dir() . '/config.php'; $c = is_file($f) ? (include $f) : []; } return $c; }
function mc_mode() { $c = mc_cfg(); return !empty($c['live']['key']) ? 'live' : (!empty($c['test']['key']) ? 'test' : null); }
function mc_db() { static $d = null; if ($d) return $d;
  $d = new PDO('sqlite:' . mc_dir() . '/mc.sqlite'); $d->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
  $d->exec('CREATE TABLE IF NOT EXISTS achats(session TEXT PRIMARY KEY, code_h TEXT UNIQUE, mail_h TEXT, mode TEXT, cree INTEGER, mail_ok INTEGER DEFAULT 0, annule INTEGER DEFAULT 0, activations INTEGER DEFAULT 0, intent TEXT)');
  $d->exec('CREATE TABLE IF NOT EXISTS evts(id TEXT PRIMARY KEY, cree INTEGER)');
  $d->exec('CREATE TABLE IF NOT EXISTS essais(ip TEXT, quand INTEGER)');
  $d->exec('CREATE TABLE IF NOT EXISTS annulations(intent TEXT PRIMARY KEY)');
  $d->exec('CREATE TABLE IF NOT EXISTS vues(ip TEXT, quand INTEGER)');
  $d->exec('CREATE TABLE IF NOT EXISTS vues_cpt(ip TEXT, quand INTEGER)');
  return $d; }
function mc_norm($s) { $v = preg_replace('/[^A-Z0-9]/', '', strtoupper((string)$s)); $v = preg_replace('/^CH[O0][O0]PS/', '', $v);
  $v = strtr($v, ['O' => '0', 'I' => '1', 'L' => '1', 'U' => 'V']); if (strlen($v) !== 8) return null;
  return 'CHOOPS-' . substr($v, 0, 4) . '-' . substr($v, 4, 4); }
function mc_code($session) { $A = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; $h = hash_hmac('sha256', 'code|' . $session, mc_cfg()['pepper'], true); $o = '';
  for ($i = 0; $i < 8; $i++) $o .= $A[ord($h[$i]) & 31]; return 'CHOOPS-' . substr($o, 0, 4) . '-' . substr($o, 4); }
function mc_h($s) { return hash_hmac('sha256', $s, mc_cfg()['pepper']); }
function mc_stripe($path, $mode, $cle = null) { $ch = curl_init(((PHP_SAPI === 'cli-server' ? getenv('MC_STRIPE_TEST_BASE') : '') ?: 'https://api.stripe.com') . '/v1/' . $path);
  curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_USERPWD => ($cle ?? mc_cfg()[$mode]['key']) . ':', CURLOPT_TIMEOUT => 15, CURLOPT_HTTPHEADER => ['Stripe-Version: 2026-11-18.endive']]);
  $r = curl_exec($ch); $s = curl_getinfo($ch, CURLINFO_HTTP_CODE); curl_close($ch); return $s === 200 ? json_decode($r, true) : null; }
function mc_mail($to, $code) { $sujet = '=?UTF-8?B?' . base64_encode('Votre code MEGA CHOOPS') . '?=';
  $txt = "Bonjour,\r\n\r\nMerci pour votre achat. Voici votre code MEGA CHOOPS :\r\n\r\n    $code\r\n\r\nPour débloquer le jeu, ouvrez ce lien sur l'appareil de votre enfant :\r\nhttps://megachoops.com/?code=$code#code\r\n\r\nGardez ce mail : le code sert aussi sur un autre appareil.\r\n\r\nMEGA CHOOPS\r\nhttps://megachoops.com\r\n";
  return @mail($to, $sujet, $txt, "From: MEGA CHOOPS <bonjour@megachoops.com>\r\nReply-To: bonjour@megachoops.com\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit", '-fbonjour@megachoops.com'); }
// Une seule fonction pour la page de retour et pour le webhook. Renvoie le code, ou null si la session n'est pas payée.
function mc_livrer($sid) { if (!is_string($sid) || !preg_match('/^cs_(test|live)_[A-Za-z0-9]+\z/', $sid, $m)) return null; $mode = $m[1];
  if (empty(mc_cfg()[$mode]['key']) || $mode !== mc_mode()) return null; /* en mode réel, un paiement de test ne donne plus rien */
  $db = mc_db(); $q = $db->prepare('SELECT annule, mail_ok FROM achats WHERE session = ?'); $q->execute([$sid]); $r = $q->fetch();
  if ($r && $r['mail_ok']) return $r['annule'] ? null : mc_code($sid); /* déjà livré : pas de nouvel appel à Stripe */
  $s = mc_stripe('checkout/sessions/' . $sid, $mode);
  if (!$s || ($s['payment_status'] ?? '') !== 'paid') return null;
  if (!in_array((string)($s['payment_link'] ?? ''), MC_PLINKS[$mode], true)) return null;
  $code = mc_code($sid);
  $mail = $mode === 'test' ? '' : ($s['customer_details']['email'] ?? ''); /* pas de mail en mode test */
  $db->prepare('INSERT OR IGNORE INTO achats(session, code_h, mail_h, mode, cree, intent) VALUES(?,?,?,?,?,?)')->execute([$sid, mc_h($code), $mail ? mc_h(strtolower($mail)) : '', $mode, time(), (string)($s['payment_intent'] ?? '')]);
  $q = $db->prepare('UPDATE achats SET mail_ok = 1 WHERE session = ? AND mail_ok = 0'); $q->execute([$sid]);
  if ($q->rowCount() === 1 && $mail && !mc_mail($mail, $code)) $db->prepare('UPDATE achats SET mail_ok = 0 WHERE session = ?')->execute([$sid]);
  $db->prepare('UPDATE achats SET annule = 1 WHERE session = ? AND intent IN (SELECT intent FROM annulations)')->execute([$sid]);
  $q = $db->prepare('SELECT annule FROM achats WHERE session = ?'); $q->execute([$sid]); if ($q->fetchColumn()) return null; /* remboursé */
  return $code; }
function mc_trop($table, $max, $duree) { $db = mc_db(); $ip = (string)($_SERVER['REMOTE_ADDR'] ?? ''); $b = @inet_pton($ip); if ($b !== false && strlen($b) === 16) $ip = bin2hex(substr($b, 0, 8));
  $db->prepare("DELETE FROM $table WHERE quand < ?")->execute([time() - $duree]); $q = $db->prepare("SELECT COUNT(*) FROM $table WHERE ip = ?"); $q->execute([$ip]);
  if ($q->fetchColumn() >= $max) return true; $db->prepare("INSERT INTO $table VALUES(?,?)")->execute([$ip, time()]); return false; }
function mc_json($a, $st = 200) { http_response_code($st); header('Content-Type: application/json; charset=utf-8'); header('Cache-Control: no-store'); echo json_encode($a); exit; }
// Partie de Paul : une base à part de celle des paiements. Numéro 0 = son ancienne partie avec la maison, tant que rien n'a été enregistré.
function mc_paul_jeton() { return mc_h('paul|' . MC_PAUL); }
function mc_paul_db() { static $d = null; if ($d) return $d;
  $d = new PDO('sqlite:' . mc_dir() . '/parties.sqlite'); $d->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION); $d->exec('PRAGMA busy_timeout = 4000');
  $d->exec('CREATE TABLE IF NOT EXISTS paul(rev INTEGER PRIMARY KEY, quand INTEGER, jour TEXT, partie BLOB)'); return $d; }
function mc_paul_lire() { $r = mc_paul_db()->query('SELECT rev, partie FROM paul ORDER BY rev DESC LIMIT 1')->fetch(PDO::FETCH_ASSOC);
  return $r ? ['rev' => (int)$r['rev'], 'partie' => gzdecode($r['partie'])] : ['rev' => 0, 'partie' => require __DIR__ . '/partie-paul.php']; }
// Enregistre si l'appareil partait bien de la dernière version, sinon null. Garde les 10 dernières et la dernière de chaque jour sur 60 jours.
function mc_paul_garder($json, $base) { $d = mc_paul_db(); $d->exec('BEGIN IMMEDIATE');
  $rev = (int)$d->query('SELECT COALESCE(MAX(rev), 0) FROM paul')->fetchColumn(); if ($rev !== $base) { $d->exec('ROLLBACK'); return null; }
  $q = $d->prepare('INSERT INTO paul VALUES(?,?,?,?)'); $q->bindValue(1, $rev + 1, PDO::PARAM_INT); $q->bindValue(2, time(), PDO::PARAM_INT); $q->bindValue(3, date('Y-m-d')); $q->bindValue(4, gzencode($json, 6), PDO::PARAM_LOB); $q->execute();
  $d->prepare('DELETE FROM paul WHERE rev <= ? AND (quand < ? OR rev NOT IN (SELECT MAX(rev) FROM paul GROUP BY jour))')->execute([$rev - 9, time() - 60 * 86400]);
  $d->exec('COMMIT'); return $rev + 1; }
// Parties des autres joueurs (un code d'achat = une partie gardée sur le site), dans la même base à part que celle de Paul.
// Un compte est ouvert quand un code d'achat est accepté (verifier.php) : sans cela, un jeton inconnu ne peut rien enregistrer.
function mc_compte_id($jeton) { return is_string($jeton) && preg_match('/^[a-f0-9]{64}\z/', $jeton) ? mc_h('compte|' . $jeton) : null; }
function mc_parties_db() { $d = mc_paul_db();
  $d->exec('CREATE TABLE IF NOT EXISTS comptes(id TEXT PRIMARY KEY, cree INTEGER)');
  $d->exec('CREATE TABLE IF NOT EXISTS parties(id TEXT, rev INTEGER, quand INTEGER, jour TEXT, partie BLOB, PRIMARY KEY(id, rev))'); return $d; }
function mc_compte_ouvrir($jeton) { $id = mc_compte_id($jeton); if ($id) mc_parties_db()->prepare('INSERT OR IGNORE INTO comptes VALUES(?,?)')->execute([$id, time()]); }
function mc_compte_connu($id) { $q = mc_parties_db()->prepare('SELECT 1 FROM comptes WHERE id = ?'); $q->execute([$id]); return (bool)$q->fetchColumn(); }
function mc_partie_lire($id) { $q = mc_parties_db()->prepare('SELECT rev, partie FROM parties WHERE id = ? ORDER BY rev DESC LIMIT 1'); $q->execute([$id]); $r = $q->fetch(PDO::FETCH_ASSOC);
  return $r ? ['rev' => (int)$r['rev'], 'partie' => gzdecode($r['partie'])] : ['rev' => 0, 'partie' => null]; }
// Même règle que pour Paul : on n'enregistre que si l'appareil partait de la dernière version. Garde les 5 dernières et la dernière de chaque jour sur 30 jours.
function mc_partie_garder($id, $json, $base) { $d = mc_parties_db(); $d->exec('BEGIN IMMEDIATE');
  $q = $d->prepare('SELECT COALESCE(MAX(rev), 0) FROM parties WHERE id = ?'); $q->execute([$id]); $rev = (int)$q->fetchColumn(); if ($rev !== $base) { $d->exec('ROLLBACK'); return null; }
  $q = $d->prepare('INSERT INTO parties VALUES(?,?,?,?,?)'); $q->bindValue(1, $id); $q->bindValue(2, $rev + 1, PDO::PARAM_INT); $q->bindValue(3, time(), PDO::PARAM_INT); $q->bindValue(4, date('Y-m-d')); $q->bindValue(5, gzencode($json, 6), PDO::PARAM_LOB); $q->execute();
  $d->prepare('DELETE FROM parties WHERE id = ? AND rev <= ? AND (quand < ? OR rev NOT IN (SELECT MAX(rev) FROM parties WHERE id = ? GROUP BY jour))')->execute([$id, $rev - 4, time() - 30 * 86400, $id]);
  $d->exec('COMMIT'); return $rev + 1; }
