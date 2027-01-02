<?php
defined('CLAUDILLO') || exit;

/* Las cuentas: un correo y un álbum. No hay contraseñas: se entra con un código que llega al correo,
   y eso mismo lo confirma. Hasta que no se confirma no se crea ninguna cuenta. */
require_once __DIR__ . '/cromos.php';
require_once __DIR__ . '/correo.php';

const CUENTA_COOKIE = 'claudillo_cuenta';
const CUENTA_SESION_DIAS = 180;  // sin usarse
const CUENTA_CODIGO_MINUTOS = 20;
const CUENTA_FALLOS = 5;         // por cada código
const CUENTA_POR_IP = 8;         // códigos por hora
const CUENTA_POR_CORREO = 4;     // códigos por hora
const CUENTA_POR_DIA = 400;      // códigos en total, para que nadie use la web de metralleta
const CUENTA_ALBUMES = 6;        // álbumes distintos que se pueden juntar en una
const CUENTA_MESES = 12;         // sin entrar; después se avisa y, 30 días más tarde, se borra

/** Algo que no se puede hacer, con el motivo listo para enseñarlo. */
class CuentaNo extends RuntimeException
{
}

/** ¿Están abiertas? Para abrirlas no puede faltar nada; ya abiertas, una prueba de correo fallida no las cierra. */
function cuentas_abiertas(array $ajustes): bool
{
    return ($ajustes['cuentas_abiertas'] ?? '') === '1' && !empty($ajustes['smtp']) && trim($ajustes['legal_titular'] ?? '') !== '' && trim($ajustes['legal_correo'] ?? '') !== '';
}

/** Lo que falta para poder abrirlas. */
function cuentas_falta(array $ajustes): array
{
    return array_keys(array_filter([
        'configurar el correo' => empty($ajustes['smtp']),
        'que llegue el correo de prueba' => !str_starts_with($ajustes['smtp_estado'] ?? '', 'bien|'),
        'tu nombre en el aviso legal' => trim($ajustes['legal_titular'] ?? '') === '',
        'tu correo en el aviso legal' => trim($ajustes['legal_correo'] ?? '') === '',
        'decir quién aloja la web y quién lleva el correo' => trim($ajustes['legal_alojamiento'] ?? '') === '' || trim($ajustes['legal_cartero'] ?? '') === '',
    ]));
}

/* ---------- Secretos: en la base de datos solo queda su huella ---------- */
function cuentas_huella(string $que, string $secreto): string
{
    static $llave = null;
    if ($llave === null) {
        $lee = fn () => consulta("SELECT valor FROM ajustes WHERE clave = 'cuentas_llave'")->fetchColumn();
        if (!$lee()) {
            consulta("INSERT IGNORE INTO ajustes (clave, valor) VALUES ('cuentas_llave', ?)", [bin2hex(random_bytes(32))]);
        }
        $llave = (string) $lee();
    }
    return hash_hmac('sha256', "$que|$secreto", $llave);
}

/** Las redes de Cloudflare, de https://www.cloudflare.com/ips/ */
function ip_de_cloudflare(string $crudo): bool
{
    $redes = '173.245.48.0/20 103.21.244.0/22 103.22.200.0/22 103.31.4.0/22 141.101.64.0/18 108.162.192.0/18 190.93.240.0/20 188.114.96.0/20 197.234.240.0/22 198.41.128.0/17 162.158.0.0/15 104.16.0.0/13 104.24.0.0/14 172.64.0.0/13 131.0.72.0/22 2400:cb00::/32 2606:4700::/32 2803:f800::/32 2405:b500::/32 2405:8100::/32 2a06:98c0::/29 2c0f:f248::/32';
    $bits = fn (string $b) => implode('', array_map(fn ($c) => str_pad(decbin(ord($c)), 8, '0', STR_PAD_LEFT), str_split($b)));
    foreach (explode(' ', $redes) as $red) {
        [$base, $n] = explode('/', $red);
        $base = inet_pton($base);
        if (strlen($base) === strlen($crudo) && str_starts_with($bits($crudo), substr($bits($base), 0, (int) $n))) {
            return true;
        }
    }
    return false;
}

/** De dónde viene la petición. De una IPv6 cuenta la casa entera, que tiene millones. */
function cuentas_origen(): string
{
    $crudo = @inet_pton($_SERVER['REMOTE_ADDR'] ?? '');
    // Lo que diga Cloudflare solo vale si de verdad viene de Cloudflare: la cabecera la puede escribir cualquiera
    if ($crudo !== false && ip_de_cloudflare($crudo)) {
        $crudo = @inet_pton($_SERVER['HTTP_CF_CONNECTING_IP'] ?? '') ?: $crudo;
    }
    return $crudo === false ? 'nadie' : bin2hex(strlen($crudo) === 16 ? substr($crudo, 0, 8) : $crudo);
}

function cuentas_https(): bool
{
    return !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
}

/* ---------- Pedir el código ---------- */
function cuenta_correo(string $correo): string
{
    $correo = mb_strtolower(trim($correo));
    if (strlen($correo) > 190 || !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
        throw new CuentaNo('Ese correo no está bien escrito.');
    }
    return $correo;
}

/** Comprueba con Cloudflare que no es un robot, si está puesto en /admin. */
function cuentas_humano(array $ajustes, string $prueba): bool
{
    $secreto = ($ajustes['turnstile_secreto'] ?? '') === '' ? '' : (string) descifra($ajustes['turnstile_secreto']);
    if ($secreto === '' || ($ajustes['turnstile_sitio'] ?? '') === '') {
        return true;
    }
    if ($prueba === '' || strlen($prueba) > 2048) {
        return false;
    }
    $c = curl_init(config()['turnstile_url'] ?? 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
    curl_setopt_array($c, [CURLOPT_POST => true, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 6, CURLOPT_POSTFIELDS => http_build_query(['secret' => $secreto, 'response' => $prueba])]);
    $r = json_decode((string) curl_exec($c), true);
    return ($r['success'] ?? false) === true;
}

/** Quita las direcciones de un mensaje de error: el correo de nadie tiene que acabar en un registro. */
function sin_correos(string $t): string
{
    return preg_replace('/[^\s<>«»"\'(),;:]+@[^\s<>«»"\'(),;:]+/u', '[correo]', $t) ?? 'motivo ilegible';
}

/** Manda el código y devuelve el número de pedido, que hace falta para usarlo. */
function cuenta_pide(array $ajustes, string $correo): string
{
    $correo = cuenta_correo($correo);
    consulta('DELETE FROM envios WHERE momento < NOW() - INTERVAL 1 DAY');
    consulta('DELETE FROM entradas WHERE caduca < NOW()');
    [$de, $a] = [cuentas_huella('origen', cuentas_origen()), cuentas_huella('correo', $correo)];
    $n = consulta('SELECT COUNT(*) total, SUM(origen = ? AND momento > NOW() - INTERVAL 1 HOUR) origen, SUM(correo = ? AND momento > NOW() - INTERVAL 1 HOUR) correo FROM envios', [$de, $a])->fetch();
    if ($n['origen'] >= CUENTA_POR_IP || $n['correo'] >= CUENTA_POR_CORREO) {
        throw new CuentaNo('Ya le hemos mandado unos cuantos. Mire en el spam o pruebe dentro de una hora.');
    }
    if ($n['total'] >= CUENTA_POR_DIA) {
        throw new CuentaNo('Hoy se han acabado los sellos. Pruebe mañana, su álbum sigue en este navegador.');
    }
    consulta('INSERT INTO envios (origen, correo) VALUES (?, ?)', [$de, $a]);

    $pedido = bin2hex(random_bytes(16));
    $codigo = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
    $enlace = b64url(random_bytes(32));
    consulta('INSERT INTO entradas (pedido, correo, codigo, enlace, caduca) VALUES (?, ?, ?, ?, NOW() + INTERVAL ' . CUENTA_CODIGO_MINUTOS . ' MINUTE)', [$pedido, $correo, cuentas_huella('codigo', "$pedido|$codigo"), cuentas_huella('enlace', $enlace)]);
    $url = WEB . "/cuenta/?entra=$enlace";
    $minutos = CUENTA_CODIGO_MINUTOS;
    try {
        correo_envia(
            smtp_datos($ajustes) ?? throw new CorreoFallo('Falta configurar el correo.'),
            $correo,
            "$codigo es su código de Claudillo",
            "Identifíquese.\n\nEscriba este código en la web para confirmar que este correo es suyo:\n\n$codigo\n\nO entre con este enlace:\n$url\n\nCaducan en $minutos minutos y solo sirven una vez. Si no lo ha pedido usted, no haga nada: sin el código no entra nadie.\n\nClaudillo es una parodia. Aviso legal y privacidad: " . WEB . '/legal.php',
            correo_html('Identifíquese.', ['Escriba este código en la web para confirmar que este correo es suyo:', "Caducan en $minutos minutos y solo sirven una vez. Si no lo ha pedido usted, no haga nada: sin el código no entra nadie."], $codigo, ['O entre con este enlace', $url]),
        );
    } catch (CorreoFallo $e) {
        consulta('DELETE FROM entradas WHERE pedido = ?', [$pedido]);
        $motivo = sin_correos($e->getMessage());
        guarda_ajuste('smtp_fallo', time() . '|' . $motivo);
        error_log("Claudillo: no sale el correo: $motivo");
        throw new CuentaNo('El cartero no ha podido salir. Pruebe dentro de un rato.');
    }
    return $pedido;
}

/* ---------- Confirmar y entrar ---------- */
/** Con el pedido y el código, o con el secreto del enlace. Devuelve el correo confirmado. */
function cuenta_confirma(?string $pedido, string $secreto): string
{
    bd()->beginTransaction();
    $f = $pedido !== null
        ? consulta('SELECT * FROM entradas WHERE pedido = ? AND caduca > NOW() AND fallos < ? FOR UPDATE', [$pedido, CUENTA_FALLOS])->fetch()
        : consulta('SELECT * FROM entradas WHERE enlace = ? AND caduca > NOW() FOR UPDATE', [cuentas_huella('enlace', $secreto)])->fetch();
    if ($f && $pedido !== null && !hash_equals($f['codigo'], cuentas_huella('codigo', "$pedido|$secreto"))) {
        consulta('UPDATE entradas SET fallos = fallos + 1 WHERE pedido = ?', [$pedido]);
        bd()->commit();
        $quedan = CUENTA_FALLOS - 1 - $f['fallos'];
        throw new CuentaNo($quedan > 0 ? 'Ese no es el código. Mírelo bien.' : 'Demasiados fallos. Pida otro código.');
    }
    if (!$f) {
        bd()->rollBack();
        throw new CuentaNo('Ese código ya no vale. Pida otro.');
    }
    consulta('DELETE FROM entradas WHERE correo = ?', [$f['correo']]);
    bd()->commit();
    return $f['correo'];
}

/** Abre la sesión, y la cuenta si no la había. Devuelve [su número, si es nueva]. */
function cuenta_entra(string $correo): array
{
    $nueva = consulta('INSERT IGNORE INTO cuentas (correo, vista) VALUES (?, CURRENT_DATE)', [$correo])->rowCount() === 1;
    $id = (int) consulta('SELECT id FROM cuentas WHERE correo = ?', [$correo])->fetchColumn();
    consulta('UPDATE cuentas SET vista = CURRENT_DATE, avisada = NULL WHERE id = ?', [$id]);
    consulta('DELETE FROM sesiones WHERE vista < CURRENT_DATE - INTERVAL ' . CUENTA_SESION_DIAS . ' DAY');
    $secreto = b64url(random_bytes(32));
    consulta('INSERT INTO sesiones (huella, cuenta, vista) VALUES (?, ?, CURRENT_DATE)', [cuentas_huella('sesion', $secreto), $id]);
    cuenta_galleta($secreto);
    return [$id, $nueva];
}

function cuenta_galleta(string $secreto): void
{
    setcookie(CUENTA_COOKIE, $secreto, ['expires' => $secreto === '' ? 1 : time() + CUENTA_SESION_DIAS * 86400, 'path' => '/', 'secure' => cuentas_https(), 'httponly' => true, 'samesite' => 'Lax']);
}

/** Quién ha entrado en este navegador: id, correo y álbum. Null si nadie, o si las cuentas están cerradas. */
function cuenta_actual(array $ajustes): ?array
{
    $secreto = $_COOKIE[CUENTA_COOKIE] ?? null;
    if (!is_string($secreto) || strlen($secreto) !== 43 || !cuentas_abiertas($ajustes)) {
        return null;
    }
    $huella = cuentas_huella('sesion', $secreto);
    $f = consulta('SELECT c.id, c.correo, c.album, c.creada, s.vista < CURRENT_DATE AS renueva FROM sesiones s JOIN cuentas c ON c.id = s.cuenta WHERE s.huella = ? AND s.vista >= CURRENT_DATE - INTERVAL ' . CUENTA_SESION_DIAS . ' DAY', [$huella])->fetch();
    if (!$f) {
        return null;
    }
    if ($f['renueva']) { // una vez al día
        consulta('UPDATE sesiones SET vista = CURRENT_DATE WHERE huella = ?', [$huella]);
        consulta('UPDATE cuentas SET vista = CURRENT_DATE, avisada = NULL WHERE id = ?', [$f['id']]);
        if (!headers_sent()) {
            cuenta_galleta($secreto);
        }
    }
    return ['id' => (int) $f['id'], 'correo' => $f['correo'], 'creada' => $f['creada'], 'album' => $f['album'] === null ? null : json_decode($f['album'], true)];
}

/** Para las páginas: si hay cuentas y quién ha entrado. Sin base de datos, ni una cosa ni la otra. */
function cuentas_visita(): array
{
    try {
        $ajustes = ajustes();
        return ['abiertas' => cuentas_abiertas($ajustes), 'yo' => cuenta_actual($ajustes)];
    } catch (PDOException) {
        return ['abiertas' => false, 'yo' => null];
    }
}

function cuenta_sale(bool $de_todas, int $id): void
{
    $de_todas
        ? consulta('DELETE FROM sesiones WHERE cuenta = ?', [$id])
        : consulta('DELETE FROM sesiones WHERE huella = ?', [cuentas_huella('sesion', (string) ($_COOKIE[CUENTA_COOKIE] ?? ''))]);
    cuenta_galleta('');
}

function cuenta_borra(int $id): void
{
    bd()->beginTransaction();
    foreach (['sesiones', 'albumes'] as $tabla) {
        consulta("DELETE FROM $tabla WHERE cuenta = ?", [$id]);
    }
    consulta('DELETE FROM cuentas WHERE id = ?', [$id]);
    bd()->commit();
}

/** Todo lo que se guarda de una cuenta, para dárselo a su dueño. */
function cuenta_datos(int $id): array
{
    $c = consulta('SELECT correo, creada, vista, avisada, album FROM cuentas WHERE id = ?', [$id])->fetch();
    $album = $c['album'] === null ? null : json_decode($c['album'], true);
    $nombres = cromos_catalogo()['nombres'];
    $cromos = [];
    foreach ($album['c'] ?? [] as $n => $tiene) {
        foreach ($tiene as $i => $cuantas) {
            if ($cuantas) {
                $cromos[] = ['cromo' => $nombres[$n] ?? $n, 'numero' => (string) $n, 'acabado' => ctype_digit((string) $n) ? CROMOS_ACABADOS[$i] : 'unica', 'copias' => $cuantas];
            }
        }
    }
    return [
        'correo' => $c['correo'], 'cuenta_creada' => $c['creada'], 'ultimo_dia_que_entro' => $c['vista'], 'avisada_de_borrado' => $c['avisada'],
        'sesiones_abiertas_y_ultimo_dia_de_uso' => consulta('SELECT vista FROM sesiones WHERE cuenta = ?', [$id])->fetchAll(PDO::FETCH_COLUMN),
        'albumes_juntados' => consulta('SELECT album FROM albumes WHERE cuenta = ?', [$id])->fetchAll(PDO::FETCH_COLUMN),
        'cromos' => $cromos, 'album_tal_y_como_se_guarda' => $album,
    ];
}

/* ---------- El álbum de la cuenta ---------- */
/** Dentro de una transacción: nadie más lo toca hasta que se guarde. */
function cuenta_album(int $id): ?array
{
    $album = consulta('SELECT album FROM cuentas WHERE id = ? FOR UPDATE', [$id])->fetchColumn();
    return $album ? json_decode($album, true) : null;
}

function cuenta_guarda_album(int $id, array $album): void
{
    consulta('UPDATE cuentas SET album = ? WHERE id = ?', [a_json($album), $id]);
}

/** Cada álbum puede entrar en una sola cuenta. Devuelve false si ya es de otra. */
function cuenta_registra_album(int $id, string $album): bool
{
    consulta('INSERT IGNORE INTO albumes (album, cuenta) VALUES (?, ?)', [$album, $id]);
    return (int) consulta('SELECT cuenta FROM albumes WHERE album = ?', [$album])->fetchColumn() === $id;
}

/** Suma dos álbumes: todos los cromos y lo mejor de cada uno en lo demás. */
function cromos_suma(array $a, array $b): array
{
    foreach ($b['c'] as $n => $tiene) {
        foreach ($tiene as $i => $cuantas) {
            for ($j = count($a['c'][$n] ?? []); $j <= $i; $j++) {
                $a['c'][$n][$j] = 0;
            }
            $a['c'][$n][$i] += $cuantas;
        }
    }
    $a['a'] = min($a['a'], $b['a']);
    $a['b'] = max($a['b'], $b['b']);
    $a['h'] = array_values(array_unique([...$a['h'], ...$b['h']]));
    $a['w'] = array_values(array_unique([...$a['w'], ...$b['w']]));
    $a['r'] = $b['r'][1] >= $a['r'][1] && $b['r'][0] > $a['r'][0] ? $b['r'] : $a['r'];
    foreach ([0, 1] as $i) {
        $a['m'][$i] = [max($a['m'][$i][0], $b['m'][$i][0]), max($a['m'][$i][1], $b['m'][$i][1])];
    }
    foreach (['k', 'n', 't'] as $x) {
        $a[$x] += $b[$x];
    }
    $a['v'] = max($a['v'], $b['v']) + 1;
    return $a;
}

/** Mete en la cuenta el álbum de un navegador. Devuelve el que queda y una frase para contarlo. */
function cuenta_junta(int $id, ?string $cartilla): array
{
    $suyo = $cartilla === null ? null : cromos_lee($cartilla);
    bd()->beginTransaction();
    $mio = cuenta_album($id);
    $dice = '';
    if ($suyo !== null && $mio !== null && $suyo['i'] === $mio['i']) {
        $mio = $suyo['v'] > $mio['v'] ? $suyo : $mio;
    } elseif ($suyo !== null) {
        $visto = consulta('SELECT cuenta FROM albumes WHERE album = ?', [$suyo['i']])->fetchColumn();
        if ($visto !== false && (int) $visto !== $id) {
            $dice = 'El álbum de este navegador ya está en otra cuenta, así que no se ha juntado.';
        } elseif ($visto === false && consulta('SELECT COUNT(*) FROM albumes WHERE cuenta = ?', [$id])->fetchColumn() >= CUENTA_ALBUMES) {
            $dice = 'Ya ha juntado demasiados álbumes en esta cuenta. El de este navegador no ha entrado.';
        } elseif ($mio === null) {
            cuenta_registra_album($id, $suyo['i']);
            $mio = $suyo;
            $dice = 'Su álbum ya está a salvo.';
        } elseif ($visto === false) {
            cuenta_registra_album($id, $suyo['i']);
            $mio = cromos_suma($mio, $suyo);
            $dice = 'Hemos juntado el álbum de este navegador con el de su cuenta.';
        }
    }
    if ($mio !== null) {
        cuenta_guarda_album($id, $mio);
    }
    bd()->commit();
    return [$mio, $dice];
}

/** Lo que el navegador necesita saber de un álbum. */
function cromos_estado(array $album): array
{
    return ['album' => $album, 'cartilla' => cromos_firma($album), 'retos' => cromos_retos($album), 'hoy' => cromos_hoy()];
}

/* ---------- Limpieza, una vez al día y sin hacer esperar a nadie ---------- */
function cuentas_limpia(array $ajustes): void
{
    $hoy = hoy()->format('Y-m-d');
    // También con las cuentas cerradas: los plazos que prometemos corren igual
    if (($ajustes['esquema'] ?? 1) < 7 || ($ajustes['cuentas_limpia'] ?? '') === $hoy) {
        return;
    }
    guarda_ajuste('cuentas_limpia', $hoy);
    consulta('DELETE FROM intentos WHERE momento < NOW() - INTERVAL 1 DAY');
    consulta('DELETE FROM entradas WHERE caduca < NOW()');
    consulta('DELETE FROM envios WHERE momento < NOW() - INTERVAL 1 DAY');
    consulta('DELETE FROM sesiones WHERE vista < CURRENT_DATE - INTERVAL ' . CUENTA_SESION_DIAS . ' DAY');
    foreach (consulta('SELECT id FROM cuentas WHERE avisada < CURRENT_DATE - INTERVAL 30 DAY LIMIT 200')->fetchAll(PDO::FETCH_COLUMN) as $id) {
        cuenta_borra((int) $id);
    }
    $smtp = smtp_datos($ajustes);
    if ($smtp === null || !cuentas_abiertas($ajustes)) {
        return; // no se avisa a nadie de que entre si no puede entrar
    }
    foreach (consulta('SELECT id, correo FROM cuentas WHERE avisada IS NULL AND vista < CURRENT_DATE - INTERVAL ' . CUENTA_MESES . ' MONTH LIMIT 20')->fetchAll() as $c) {
        try {
            $frases = ['Hace un año que no entra, y no guardamos datos de quien no los usa. Dentro de 30 días borraremos su cuenta y su álbum de cromos.', 'Si quiere conservarlos, basta con que entre. Si no, no tiene que hacer nada.'];
            correo_envia($smtp, $c['correo'], 'Su cuenta de Claudillo se borrará en 30 días', implode("\n\n", $frases) . "\n\n" . WEB . '/cuenta/', correo_html('¿Sigue usted ahí?', $frases, '', ['Entrar y conservarla', WEB . '/cuenta/']));
            consulta('UPDATE cuentas SET avisada = CURRENT_DATE WHERE id = ?', [$c['id']]);
        } catch (CorreoFallo $e) {
            error_log('Claudillo: no sale el aviso de borrado: ' . sin_correos($e->getMessage()));
            break;
        }
    }
}
