<?php
/* Miniatura de una respuesta, /imagen.php?r=123, del bando del día, /imagen.php?hoy, o de un cromo, /imagen.php?cromo=23 */
require __DIR__ . '/app/nucleo.php';
require __DIR__ . '/app/enlaces.php';
require __DIR__ . '/app/cromos.php';

$cromo = null;
if (isset($_GET['cromo'])) {
    $r = $cromo = cromo_publico($_GET['cromo'], $_GET['a'] ?? null);
} elseif (isset($_GET['hoy'])) {
    $r = ['tipo' => 'bando'] + datos_publicos()['hoy'];
} elseif (isset($_GET['referendum'])) {
    $r = datos_publicos()['referendo'];
    $r = $r ? ['tipo' => 'referendo'] + $r : null;
} else {
    $r = respuesta_publica($_GET['r'] ?? null);
}
if ($r === null || !function_exists('imagettftext')) {
    header('Location: ' . recurso(isset($_GET['cromo']) ? 'assets/img/compartir-cromos.png' : 'assets/img/compartir.png'), true, 302);
    exit;
}
header('Content-Type: image/png');
header('Cache-Control: public, max-age=86400');
header('X-Content-Type-Options: nosniff');
imagepng($cromo ? miniatura_cromo($cromo) : miniatura($r), null, 7);
