<?php
declare(strict_types=1);
require __DIR__ . '/../app/nucleo.php';
require __DIR__ . '/../app/tipos.php';
require __DIR__ . '/../app/videos.php';

const INTENTOS_MAX = 8;      // fallos por IP…
const INTENTOS_MINUTOS = 15; // …en este tiempo
const CLAVE_MINIMA = 10;

header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header("Content-Security-Policy: default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-src https:; media-src https: http:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'");

$https = !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' || ($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https';
session_name('claudillo');
session_set_cookie_params(['path' => '/admin', 'httponly' => true, 'samesite' => 'Strict', 'secure' => $https]);
session_start();
$_SESSION['csrf'] ??= bin2hex(random_bytes(32));

/* ---------- Utilidades del panel ---------- */
function campo(string $nombre): string
{
    return is_string($_POST[$nombre] ?? null) ? $_POST[$nombre] : '';
}

function csrf(): string
{
    return '<input type="hidden" name="csrf" value="' . e($_SESSION['csrf']) . '">';
}

function vuelve(string $a, string $aviso = '', bool $mal = false): never
{
    if ($aviso !== '') {
        $_SESSION['aviso'] = [$aviso, $mal];
    }
    header('Location: /admin/' . $a, true, 303);
    exit;
}

function vista(string $nombre, array $datos = []): never
{
    $aviso = $_SESSION['aviso'] ?? null;
    unset($_SESSION['aviso']);
    extract($datos);
    require __DIR__ . '/../app/vistas/marco.php';
    exit;
}

function ip(): string
{
    return substr($_SERVER['REMOTE_ADDR'] ?? '', 0, 45);
}

function bloqueado(): bool
{
    consulta('DELETE FROM intentos WHERE momento < NOW() - INTERVAL 1 DAY');
    return consulta('SELECT COUNT(*) FROM intentos WHERE ip = ? AND momento > NOW() - INTERVAL ' . INTENTOS_MINUTOS . ' MINUTE', [ip()])->fetchColumn() >= INTENTOS_MAX;
}

function entra(int $id, string $usuario): void
{
    session_regenerate_id(true);
    $_SESSION['id'] = $id;
    $_SESSION['usuario'] = $usuario;
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
}

/* ---------- ¿Está todo listo? ---------- */
$accion = campo('accion');
if ($accion !== '' && !hash_equals($_SESSION['csrf'], campo('csrf'))) {
    vuelve('', 'La página llevaba mucho rato abierta. Vuelve a intentarlo.', true);
}

if (config() === null) {
    vista('sin_configurar', ['titulo' => 'Falta configurar', 'motivo' => is_file(RAIZ . '/config.php') ? 'roto' : 'falta']);
}
try {
    try {
        $hay_usuario = (bool) consulta('SELECT COUNT(*) FROM usuarios')->fetchColumn();
    } catch (PDOException $e) {
        if ($e->getCode() !== '42S02') { // solo «la tabla no existe»
            throw $e;
        }
        crea_tablas();
        $hay_usuario = false;
    }
} catch (PDOException $e) {
    error_log('Claudillo: ' . $e->getMessage());
    vista('sin_configurar', ['titulo' => 'Sin base de datos', 'motivo' => (string) ($e->errorInfo[1] ?? $e->getCode())]);
}

/* ---------- Primer usuario ---------- */
if (!$hay_usuario) {
    $codigo = (string) (config()['codigo_instalacion'] ?? '');
    if (strlen($codigo) < 8) {
        vista('sin_configurar', ['titulo' => 'Falta el código', 'motivo' => 'codigo']);
    }
    if ($accion === 'instalar') {
        $usuario = trim(campo('usuario'));
        if (bloqueado()) {
            $fallo = 'Demasiados intentos. Espera ' . INTENTOS_MINUTOS . ' minutos.';
        } elseif (!hash_equals($codigo, campo('codigo'))) {
            consulta('INSERT INTO intentos (ip) VALUES (?)', [ip()]);
            $fallo = 'Ese no es el código de config.php.';
        } elseif ($usuario === '' || mb_strlen($usuario) > 60) {
            $fallo = 'Pon un nombre de usuario de hasta 60 letras.';
        } elseif (mb_strlen(campo('clave')) < CLAVE_MINIMA) {
            $fallo = 'La contraseña necesita al menos ' . CLAVE_MINIMA . ' caracteres.';
        } else {
            crea_tablas();
            siembra();
            consulta('INSERT INTO usuarios (usuario, clave) VALUES (?, ?)', [$usuario, password_hash(campo('clave'), PASSWORD_DEFAULT)]);
            entra((int) bd()->lastInsertId(), $usuario);
            vuelve('', 'Todo listo. Ya puedes mandar.');
        }
    }
    vista('instalar', ['titulo' => 'Crear tu usuario', 'fallo' => $fallo ?? '']);
}

/* ---------- Entrar ---------- */
if (isset($_SESSION['id']) && !consulta('SELECT 1 FROM usuarios WHERE id = ?', [$_SESSION['id']])->fetchColumn()) {
    unset($_SESSION['id']);
}
if (!isset($_SESSION['id'])) {
    if ($accion === 'entrar') {
        if (bloqueado()) {
            $fallo = 'Demasiados intentos. Espera ' . INTENTOS_MINUTOS . ' minutos.';
        } else {
            $u = consulta('SELECT id, usuario, clave FROM usuarios WHERE usuario = ?', [trim(campo('usuario'))])->fetch();
            // Se comprueba siempre un hash, exista o no el usuario, para no delatarlo por el tiempo
            $hash = $u['clave'] ?? password_hash('nadie', PASSWORD_DEFAULT);
            if (password_verify(campo('clave'), $hash) && $u) {
                consulta('DELETE FROM intentos WHERE ip = ?', [ip()]);
                entra((int) $u['id'], $u['usuario']);
                vuelve('');
            }
            consulta('INSERT INTO intentos (ip) VALUES (?)', [ip()]);
            $fallo = 'Usuario o contraseña incorrectos.';
        }
    }
    vista('entrar', ['titulo' => 'Entrar', 'fallo' => $fallo ?? '']);
}

importa_tandas(ajustes());

/* ---------- Acciones ---------- */
$id = (int) campo('id');
switch ($accion) {
    case 'salir':
        $_SESSION = [];
        session_regenerate_id(true);
        vuelve('');

    case 'respuesta_guardar':
        $tipo = campo('tipo');
        if (!isset(TIPOS[$tipo])) {
            vuelve('', 'Ese tipo de respuesta no existe.', true);
        }
        [$contenido, $fallo] = lee_contenido($tipo, $_POST);
        $activa = (int) (campo('activa') === '1');
        if ($fallo) {
            vista('respuesta', ['titulo' => 'Respuesta', 'r' => compact('id', 'tipo', 'contenido', 'activa'), 'fallo' => $fallo]);
        }
        if ($id) {
            consulta('UPDATE respuestas SET contenido = ?, activa = ? WHERE id = ? AND tipo = ?', [a_json($contenido), $activa, $id, $tipo]);
        } else {
            consulta('INSERT INTO respuestas (tipo, contenido, activa) VALUES (?, ?, ?)', [$tipo, a_json($contenido), $activa]);
        }
        vuelve('', $activa ? 'Guardada. Ya puede salir en el chat.' : 'Guardada, pero apagada: no sale en el chat.');

    case 'respuesta_activar':
        consulta('UPDATE respuestas SET activa = ? WHERE id = ?', [(int) (campo('valor') === '1'), $id]);
        vuelve('#r' . $id);

    case 'respuesta_borrar':
        consulta('DELETE FROM respuestas WHERE id = ?', [$id]);
        vuelve('', 'Respuesta borrada.');

    case 'video_guardar':
        $v = ['id' => $id, 'titulo' => trim(campo('titulo')), 'url' => trim(campo('url'))];
        $datos = interpreta_video($v['url']);
        if ($v['titulo'] === '' || mb_strlen($v['titulo']) > 200) {
            $fallo = 'Ponle un título de hasta 200 letras. Es lo que se lee en la carátula.';
        } elseif (!$datos) {
            $fallo = 'No reconozco ese enlace. Si la web tiene un botón de «insertar» o «embeber», pega aquí ese código.';
        } else {
            $valores = [$v['titulo'], $v['url'], $datos['embed'], (int) $datos['directo'], (int) $datos['vertical']];
            if ($id) {
                consulta('UPDATE videos SET titulo = ?, url = ?, embed = ?, directo = ?, vertical = ? WHERE id = ?', [...$valores, $id]);
            } else {
                consulta('INSERT INTO videos (titulo, url, embed, directo, vertical) VALUES (?, ?, ?, ?, ?)', $valores);
            }
            vuelve('?p=videos', 'Vídeo guardado. Pruébalo abajo antes de darlo por bueno.');
        }
        vista('videos', ['titulo' => 'Vídeos', 'v' => $v, 'fallo' => $fallo]);

    case 'video_activar':
        consulta('UPDATE videos SET activo = ? WHERE id = ?', [(int) (campo('valor') === '1'), $id]);
        vuelve('?p=videos#v' . $id);

    case 'video_borrar':
        consulta('DELETE FROM videos WHERE id = ?', [$id]);
        vuelve('?p=videos', 'Vídeo borrado.');

    case 'video_frecuencia':
        guarda_ajuste('prob_video', (string) max(0, min(100, (int) campo('prob_video'))));
        vuelve('?p=videos', 'Frecuencia guardada.');

    case 'frases_guardar':
        foreach (['pensando', 'pensamientos', 'saludos'] as $clave) {
            guarda_ajuste($clave, implode("\n", lineas(campo($clave))));
        }
        vuelve('?p=frases', 'Frases guardadas.');

    case 'clave_cambiar':
        $hash = consulta('SELECT clave FROM usuarios WHERE id = ?', [$_SESSION['id']])->fetchColumn();
        if (!password_verify(campo('actual'), $hash)) {
            vuelve('?p=cuenta', 'La contraseña actual no es esa.', true);
        }
        if (mb_strlen(campo('nueva')) < CLAVE_MINIMA) {
            vuelve('?p=cuenta', 'La nueva necesita al menos ' . CLAVE_MINIMA . ' caracteres.', true);
        }
        consulta('UPDATE usuarios SET clave = ? WHERE id = ?', [password_hash(campo('nueva'), PASSWORD_DEFAULT), $_SESSION['id']]);
        session_regenerate_id(true);
        vuelve('?p=cuenta', 'Contraseña cambiada.');
}

/* ---------- Páginas ---------- */
$pide = fn (string $n) => is_string($_GET[$n] ?? null) ? $_GET[$n] : '';
switch ($pide('p')) {
    case 'respuesta':
        if ($pide('id') !== '') {
            $r = consulta('SELECT id, tipo, contenido, activa FROM respuestas WHERE id = ?', [(int) $pide('id')])->fetch()
                ?: vuelve('', 'Esa respuesta ya no existe.', true);
            $r['contenido'] = json_decode($r['contenido'], true);
            vista('respuesta', ['titulo' => 'Editar respuesta', 'r' => $r, 'fallo' => '']);
        }
        $tipo = isset(TIPOS[$pide('tipo')]) ? $pide('tipo') : 'texto';
        vista('respuesta', ['titulo' => 'Nueva respuesta', 'r' => ['id' => 0, 'tipo' => $tipo, 'contenido' => [], 'activa' => 1], 'fallo' => '']);

    case 'videos':
        $v = $pide('id') === '' ? null : consulta('SELECT id, titulo, url FROM videos WHERE id = ?', [(int) $pide('id')])->fetch();
        vista('videos', ['titulo' => 'Vídeos', 'v' => $v ?: ['id' => 0, 'titulo' => '', 'url' => ''], 'fallo' => '']);

    case 'frases':
        vista('frases', ['titulo' => 'Frases', 'ajustes' => ajustes()]);

    case 'cuenta':
        vista('cuenta', ['titulo' => 'Cuenta']);

    default:
        $q = trim($pide('q'));
        $tipo = isset(TIPOS[$pide('tipo')]) ? $pide('tipo') : '';
        $todas = consulta('SELECT id, tipo, contenido, activa FROM respuestas ORDER BY id DESC')->fetchAll();
        $lista = [];
        foreach ($todas as $r) {
            $r['contenido'] = json_decode($r['contenido'], true);
            if (($tipo === '' || $r['tipo'] === $tipo) && ($q === '' || mb_stripos(implode("\n", $r['contenido']), $q) !== false)) {
                $lista[] = $r;
            }
        }
        vista('respuestas', [
            'titulo' => 'Respuestas', 'lista' => $lista, 'q' => $q, 'tipo' => $tipo,
            'total' => count($todas), 'activas' => count(array_filter($todas, fn ($r) => $r['activa'])),
        ]);
}
