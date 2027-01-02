<?php
/* Todo lo que se hace con un álbum: abrir, cambiar, cobrar un reto. Recibe la cartilla y devuelve la nueva.
   No se guarda: ni la cartilla, ni de quién es. */
require __DIR__ . '/../app/nucleo.php';
require __DIR__ . '/../app/cromos.php';
require __DIR__ . '/../app/contadores.php';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

function contesta(array $dato, int $codigo = 200): never
{
    http_response_code($codigo);
    exit(a_json($dato));
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !in_array($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin', ['same-origin'], true)) {
    contesta(['error' => 'Por aquí no se pasa.'], 405);
}
$pide = json_decode((string) file_get_contents('php://input', false, null, 0, 60000), true);
$que = is_array($pide) ? $pide['que'] ?? null : null;
$cartilla = is_array($pide) ? $pide['cartilla'] ?? null : null;
$dias = fn (string $k) => array_slice(is_array($pide[$k] ?? null) ? $pide[$k] : [], 0, 10);

try {
    if ($cartilla === null && $que === 'abre') {
        $album = cromos_nuevo();
    } else {
        $album = is_string($cartilla) ? cromos_lee($cartilla) : null;
        $album ?? contesta(['error' => 'Esta cartilla no la hemos sellado nosotros.', 'falsa' => true], 400);
    }
    $antes = $album;
    cromos_apunta($album, $dias('votos'), $dias('bandos'));
    $motivo = is_string($pide['motivo'] ?? null) ? $pide['motivo'] : '';
    $numero = is_int($pide['n'] ?? null) ? $pide['n'] : 0;
    $serie = is_int($pide['serie'] ?? null) ? $pide['serie'] : 0;
    $cartas = match ($que) {
        'abre' => cromos_abre($album, $motivo, $numero, $serie),
        'cambia' => cromos_cambia($album, $serie),
        'reto' => cromos_reto($album, $numero),
        'premio' => cromos_premio($album, $serie),
        'lee' => [],
        default => throw new CromosNo('No se entiende la instancia.'),
    };
    if ($album !== $antes) {
        $album['v']++;
        $cartilla = cromos_firma($album);
    }
    if ($cartas && empty($pide['jefe'])) {
        apunta(...($que === 'abre' ? ['sobre', ['b' => 'bienvenida', 'd' => 'diario', 'c' => 'compartir', 's' => 'racha'][$motivo]] : [['cambia' => 'cambio', 'reto' => 'secreto', 'premio' => 'completa'][$que], '']));
    }
    contesta(['album' => $album, 'cartilla' => $cartilla, 'cartas' => $cartas, 'retos' => cromos_retos($album), 'hoy' => cromos_hoy()]);
} catch (CromosNo $e) {
    contesta(['error' => $e->getMessage()], 409);
} catch (PDOException $e) {
    if (config() !== null) {
        error_log('Claudillo: cromos sin base de datos: ' . $e->getMessage());
    }
    contesta(['error' => 'La imprenta está de siesta. Pruebe dentro de un rato.'], 503);
}
