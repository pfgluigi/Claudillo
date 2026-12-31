<?php
/* Miniatura de una respuesta, /imagen.php?r=123, o del bando del día, /imagen.php?hoy */
require __DIR__ . '/app/nucleo.php';
require __DIR__ . '/app/enlaces.php';

if (isset($_GET['hoy'])) {
    $r = ['tipo' => 'bando'] + datos_publicos()['hoy'];
} elseif (isset($_GET['referendum'])) {
    $r = datos_publicos()['referendo'];
    $r = $r ? ['tipo' => 'referendo'] + $r : null;
} else {
    $r = respuesta_publica($_GET['r'] ?? null);
}
if ($r === null || !function_exists('imagettftext')) {
    header('Location: ' . recurso('assets/img/compartir.png'), true, 302);
    exit;
}
header('Content-Type: image/png');
header('Cache-Control: public, max-age=86400');
header('X-Content-Type-Options: nosniff');
imagepng(miniatura($r), null, 7);
