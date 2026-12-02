<?php
// Compteur anonyme : additionne des événements (page vue, essai commencé, fin d'essai, achat...). Ni cookie ni identifiant : seuls des totaux par jour sont gardés (l'adresse IP ne sert qu'à freiner les abus et s'efface après une heure).
require __DIR__ . '/lib.php';
header('Content-Type: text/plain'); header('Cache-Control: no-store');
const MC_EVTS = ['page', 'clic_jouer', 'essai_debut', 'essai_5min', 'essai_fin', 'clic_payer', 'paye', 'partage', 'cadeau'];
$e = is_string($_POST['e'] ?? null) ? $_POST['e'] : ''; $s = is_string($_POST['s'] ?? null) ? $_POST['s'] : '';
if (!in_array($e, MC_EVTS, true)) { http_response_code(400); exit('non'); }
$s = preg_match('/^[a-z0-9_-]{1,20}$/', $s) ? $s : '';
try {
  if (mc_trop('vues_cpt', 300, 3600)) exit('ok');
  $db = mc_db();
  $db->exec('CREATE TABLE IF NOT EXISTS compteurs(jour TEXT, evt TEXT, src TEXT, n INTEGER, PRIMARY KEY(jour, evt, src))');
  $db->prepare('INSERT INTO compteurs VALUES(?,?,?,1) ON CONFLICT(jour, evt, src) DO UPDATE SET n = n + 1')->execute([gmdate('Y-m-d'), $e, $s]);
} catch (Throwable $x) { /* le compteur ne doit jamais gêner le site */ }
echo 'ok';
