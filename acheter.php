<?php require __DIR__ . '/api/lib.php'; header('Cache-Control: no-store'); header('X-Robots-Tag: noindex');
// Envoie vers la page de paiement Stripe. Le lien réel n'est utilisé que si une clé réelle est enregistrée.
const MC_LIEN = ['test' => 'https://buy.stripe.com/test_14A28raOL7DVaDagnC8bS00', 'live' => 'https://buy.stripe.com/aFafZg9zm7d19jog4C87K00'];
$mode = mc_mode();
if ($mode === 'live' && MC_LIEN['live'] !== '') { header('Location: ' . MC_LIEN['live'], true, 302); exit; }
if ($mode === 'test' && ($_GET['test'] ?? '') === '1') { header('Location: ' . MC_LIEN['test'], true, 302); exit; }
header('Location: ./?bientot=1#prix', true, 302);
