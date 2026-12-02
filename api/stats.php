<?php
// Totaux anonymes du compteur, lisibles seulement avec le jeton secret des réglages.
require __DIR__ . '/lib.php';
header('Content-Type: application/json'); header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
$t = is_string($_GET['t'] ?? null) ? $_GET['t'] : '';
if ($t === '' || !hash_equals(MC_SETUP_HASH, hash('sha256', $t))) { http_response_code(404); exit('{}'); }
$db = mc_db();
$db->exec('CREATE TABLE IF NOT EXISTS compteurs(jour TEXT, evt TEXT, src TEXT, n INTEGER, PRIMARY KEY(jour, evt, src))');
$rows = $db->query('SELECT jour, evt, src, n FROM compteurs ORDER BY jour DESC, evt')->fetchAll(PDO::FETCH_ASSOC);
$ventes = $db->query("SELECT COUNT(*) FROM achats WHERE annule = 0 AND mode = 'live'")->fetchColumn();
echo json_encode(['compteurs' => $rows, 'ventes_live' => (int)$ventes], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
