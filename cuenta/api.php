<?php
/* Entrar, salir, juntar álbumes, descargar los datos y borrar la cuenta. */
require __DIR__ . '/../app/nucleo.php';
require __DIR__ . '/../app/cuentas.php';
require __DIR__ . '/../app/contadores.php';

header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');

function contesta(array $dato, int $codigo = 200): never
{
    http_response_code($codigo);
    header('Content-Type: application/json; charset=utf-8');
    exit(a_json($dato));
}

try {
    $ajustes = ajustes();

    // Los datos de la cuenta, en un archivo
    if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['descarga'])) {
        $yo = cuenta_actual($ajustes) ?? contesta(['error' => 'Antes tiene que entrar.'], 401);
        $nombres = cromos_catalogo()['nombres'];
        $cromos = [];
        foreach ($yo['album']['c'] ?? [] as $n => $tiene) {
            foreach ($tiene as $i => $cuantas) {
                if ($cuantas) {
                    $cromos[] = ['cromo' => $nombres[$n] ?? $n, 'numero' => (string) $n, 'acabado' => ctype_digit((string) $n) ? CROMOS_ACABADOS[$i] : 'unica', 'copias' => $cuantas];
                }
            }
        }
        header('Content-Type: application/json; charset=utf-8');
        header('Content-Disposition: attachment; filename="claudillo-mis-datos.json"');
        exit(a_json(['correo' => $yo['correo'], 'cuenta_creada' => $yo['creada'], 'sesiones_abiertas' => (int) consulta('SELECT COUNT(*) FROM sesiones WHERE cuenta = ?', [$yo['id']])->fetchColumn(), 'cromos' => $cromos, 'album_tal_y_como_se_guarda' => $yo['album']], JSON_PRETTY_PRINT));
    }

    if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !in_array($_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'same-origin', ['same-origin'], true) || !str_starts_with($_SERVER['CONTENT_TYPE'] ?? '', 'application/json')) {
        contesta(['error' => 'Por aquí no se pasa.'], 405);
    }
    if (!cuentas_abiertas($ajustes)) {
        contesta(['error' => 'Las cuentas todavía no están abiertas.'], 403);
    }
    $pide = json_decode((string) file_get_contents('php://input', false, null, 0, 60000), true);
    $pide = is_array($pide) ? $pide : [];
    $texto = fn (string $k) => is_string($pide[$k] ?? null) ? $pide[$k] : '';
    $cartilla = $texto('cartilla') ?: null;

    // Tras entrar: junta el álbum del navegador con el de la cuenta y cuenta cómo queda
    $dentro = function (string $correo) use ($cartilla): never {
        [$id, $nueva] = cuenta_entra($correo);
        $nueva && apunta('cuenta', 'abre');
        [$album, $dice] = cuenta_junta($id, $cartilla);
        contesta(['correo' => $correo, 'nueva' => $nueva, 'dice' => $dice, 'estado' => $album ? cromos_estado($album) : null]);
    };

    switch ($pide['que'] ?? null) {
        case 'pide':
            // «web» es un campo que no se ve: si llega relleno, es un robot, y se le deja creer que ha funcionado
            if ($texto('web') !== '') {
                contesta(['pedido' => bin2hex(random_bytes(16))]);
            }
            if (($pide['conforme'] ?? false) !== true) {
                throw new CuentaNo('Falta confirmar la edad y la privacidad.');
            }
            cuenta_correo($texto('correo'));
            if (!cuentas_humano($ajustes, $texto('prueba'))) {
                throw new CuentaNo('No nos ha quedado claro que sea usted una persona. Pruebe otra vez.');
            }
            contesta(['pedido' => cuenta_pide($ajustes, $texto('correo'))]);

        case 'codigo':
            $dentro(cuenta_confirma($texto('pedido'), preg_replace('/\D/', '', $texto('codigo'))));

        case 'enlace':
            $dentro(cuenta_confirma(null, $texto('enlace')));
    }

    $yo = cuenta_actual($ajustes) ?? contesta(['error' => 'La sesión ha caducado. Vuelva a entrar.', 'fuera' => true], 401);
    switch ($pide['que'] ?? null) {
        case 'junta':
            [$album, $dice] = cuenta_junta($yo['id'], $cartilla);
            contesta(['dice' => $dice, 'estado' => $album ? cromos_estado($album) : null]);

        case 'sale':
        case 'sale-de-todas':
            cuenta_sale($pide['que'] === 'sale-de-todas', $yo['id']);
            contesta([]);

        case 'borra':
            cuenta_borra($yo['id']);
            apunta('cuenta', 'borra');
            cuenta_galleta('');
            contesta([]);
    }
    contesta(['error' => 'No se entiende la instancia.'], 400);
} catch (CuentaNo $e) {
    contesta(['error' => $e->getMessage()], 409);
} catch (PDOException $e) {
    if (config() !== null) {
        error_log('Claudillo: cuentas sin base de datos: ' . $e->getMessage());
    }
    contesta(['error' => 'El registro está de siesta. Pruebe dentro de un rato.'], 503);
}
