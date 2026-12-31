<?php
/* Recibe del chat qué ha pasado, para las estadísticas: [["sale","12"],["pregunta",""]] */
require __DIR__ . '/app/nucleo.php';
require __DIR__ . '/app/contadores.php';

http_response_code(204);
header('Cache-Control: no-store');
if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !in_array($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin', ['same-origin'], true)) {
    exit;
}
$hechos = json_decode((string) file_get_contents('php://input', false, null, 0, 4096), true);
if (!is_array($hechos)) {
    exit;
}
try {
    foreach (array_slice($hechos, 0, 10) as $h) {
        if (is_array($h) && is_string($h[0] ?? null) && is_string($h[1] ?? null)) {
            apunta($h[0], $h[1]);
        }
    }
} catch (PDOException $e) {
    if (config() !== null) {
        error_log('Claudillo: no se pudo apuntar: ' . $e->getMessage());
    }
}
