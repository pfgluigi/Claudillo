<?php
/* Todo lo que se hace con un álbum: abrir, cambiar, cobrar un reto. Recibe la cartilla y devuelve la nueva.
   Sin cuenta no se guarda nada. Con cuenta, el álbum bueno es el de la cuenta. */
require __DIR__ . '/../app/nucleo.php';
require __DIR__ . '/../app/cuentas.php';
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
    // «lee» mira la cartilla que le den, sea de quien sea
    $yo = $que === 'lee' && is_string($cartilla) && !empty($pide['ajena']) ? null : cuenta_actual(ajustes());
    $album = null;
    if ($yo) {
        bd()->beginTransaction();
        $album = cuenta_album($yo['id']);
    }
    if ($album === null && $cartilla === null && $que === 'abre') {
        $album = cromos_nuevo();
    } elseif ($album === null) {
        $album = is_string($cartilla) ? cromos_lee($cartilla) : null;
        $album ?? contesta(['error' => 'Esta cartilla no la hemos sellado nosotros.', 'falsa' => true], 400);
    }
    if ($yo && !cuenta_registra_album($yo['id'], $album['i'])) {
        contesta(['error' => 'Ese álbum es de otra cuenta.'], 409);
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
    }
    if ($yo) {
        cuenta_guarda_album($yo['id'], $album);
        bd()->commit();
    }
    if ($cartas && empty($pide['jefe'])) {
        apunta(...($que === 'abre' ? ['sobre', ['b' => 'bienvenida', 'd' => 'diario', 'c' => 'compartir', 's' => 'racha'][$motivo]] : [['cambia' => 'cambio', 'reto' => 'secreto', 'premio' => 'completa'][$que], '']));
    }
    contesta(cromos_estado($album) + ['cartas' => $cartas]);
} catch (CromosNo $e) {
    contesta(['error' => $e->getMessage()], 409);
} catch (PDOException $e) {
    if (config() !== null) {
        error_log('Claudillo: cromos sin base de datos: ' . $e->getMessage());
    }
    contesta(['error' => 'La imprenta está de siesta. Pruebe dentro de un rato.'], 503);
}
