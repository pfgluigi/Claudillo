<?php
declare(strict_types=1);
require __DIR__ . '/../app/nucleo.php';
require __DIR__ . '/../app/tipos.php';
require __DIR__ . '/../app/contadores.php';
require __DIR__ . '/../app/gemini.php';
require __DIR__ . '/../app/cuentas.php';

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

actualiza_tablas(ajustes());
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
        $claves = implode(', ', array_filter(array_map('trim', preg_split('/[,\n]/', campo('claves')))));
        if (mb_strlen($claves) > 500) {
            $fallo ??= 'Demasiadas palabras clave: caben 500 letras.';
        }
        if ($fallo) {
            vista('respuesta', ['titulo' => 'Respuesta', 'r' => compact('id', 'tipo', 'contenido', 'activa', 'claves'), 'fallo' => $fallo]);
        }
        if ($id) {
            consulta('UPDATE respuestas SET contenido = ?, activa = ?, claves = ? WHERE id = ? AND tipo = ?', [a_json($contenido), $activa, $claves, $id, $tipo]);
        } else {
            consulta('INSERT INTO respuestas (tipo, contenido, activa, claves) VALUES (?, ?, ?, ?)', [$tipo, a_json($contenido), $activa, $claves]);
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
        if ($v['titulo'] === '' || mb_strlen($v['titulo']) > 200) {
            $fallo = 'Ponle un título de hasta 200 letras. Es lo que se lee en la carátula.';
        } elseif (!guarda_video($id, $v['titulo'], $v['url'])) {
            $fallo = 'No reconozco ese enlace. Si la web tiene un botón de «insertar» o «embeber», pega aquí ese código.';
        } else {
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
        guarda_ajuste('prob_tema', (string) max(0, min(100, (int) campo('prob_tema'))));
        vuelve('?p=frases', 'Frases guardadas.');

    case 'cargo_guardar':
        $c = ['id' => $id, 'cargo' => trim(campo('cargo')), 'frase' => trim(campo('frase')), 'rasgo' => campo('rasgo'), 'activo' => (int) (campo('activo') === '1')];
        if ($c['cargo'] === '' || $c['frase'] === '' || mb_strlen($c['cargo']) > 80 || mb_strlen($c['frase']) > 160) {
            vista('cargo', ['titulo' => 'Cargo', 'c' => $c, 'fallo' => 'Rellena el cargo (hasta 80 letras) y la frase (hasta 160).']);
        }
        $c['rasgo'] = isset(RASGOS[$c['rasgo']]) ? $c['rasgo'] : '';
        $valores = [$c['cargo'], $c['frase'], $c['rasgo'], $c['activo']];
        if ($id) {
            consulta('UPDATE cargos SET cargo = ?, frase = ?, rasgo = ?, activo = ? WHERE id = ?', [...$valores, $id]);
        } else {
            consulta('INSERT INTO cargos (cargo, frase, rasgo, activo) VALUES (?, ?, ?, ?)', $valores);
        }
        vuelve('?p=carne', 'Cargo guardado.');

    case 'cargo_activar':
        consulta('UPDATE cargos SET activo = ? WHERE id = ?', [(int) (campo('valor') === '1'), $id]);
        vuelve('?p=carne#c' . $id);

    case 'cargo_borrar':
        consulta('DELETE FROM cargos WHERE id = ?', [$id]);
        vuelve('?p=carne', 'Cargo borrado.');

    case 'pregunta_guardar':
        $p = ['id' => $id, 'texto' => trim(campo('texto')), 'opciones' => [], 'activa' => (int) (campo('activa') === '1')];
        for ($i = 0; $i < 4; $i++) {
            $t = mb_substr(trim(campo("opcion$i")), 0, 80);
            if ($t !== '' && isset(RASGOS[campo("rasgo$i")])) {
                $p['opciones'][] = [$t, campo("rasgo$i")];
            }
        }
        if ($p['texto'] === '' || mb_strlen($p['texto']) > 200 || count($p['opciones']) < 2) {
            vista('pregunta', ['titulo' => 'Pregunta', 'p' => $p, 'fallo' => 'Hace falta la pregunta y al menos dos respuestas.']);
        }
        if ($id) {
            consulta('UPDATE preguntas SET texto = ?, opciones = ?, activa = ? WHERE id = ?', [$p['texto'], a_json($p['opciones']), $p['activa'], $id]);
        } else {
            consulta('INSERT INTO preguntas (texto, opciones, activa) VALUES (?, ?, ?)', [$p['texto'], a_json($p['opciones']), $p['activa']]);
        }
        vuelve('?p=carne&v=examen', 'Pregunta guardada.');

    case 'pregunta_activar':
        consulta('UPDATE preguntas SET activa = ? WHERE id = ?', [(int) (campo('valor') === '1'), $id]);
        vuelve('?p=carne&v=examen#p' . $id);

    case 'pregunta_borrar':
        consulta('DELETE FROM preguntas WHERE id = ?', [$id]);
        vuelve('?p=carne&v=examen', 'Pregunta borrada.');

    case 'examen_cuantas':
        guarda_ajuste('carne_preguntas', (string) max(1, min(6, (int) campo('carne_preguntas'))));
        vuelve('?p=carne&v=examen', 'Guardado.');

    case 'carne_textos':
        foreach (TEXTOS_CARNE as $clave => $_) {
            $texto = mb_substr(trim(campo($clave)), 0, 60);
            if ($texto !== '') {
                guarda_ajuste($clave, $texto);
            }
        }
        vuelve('?p=carne&v=textos', 'Textos guardados.');

    case 'bando_gemini':
        $d = campo('dia') === 'manana' ? hoy()->modify('+1 day') : hoy();
        set_time_limit(150);
        try {
            guarda_bando($d->format('Y-m-d'), pide_bando($d, ajustes()));
            guarda_ajuste('gemini_estado', 'bien|' . time() . '|');
        } catch (GeminiFallo $e) {
            guarda_ajuste('gemini_estado', 'mal|' . time() . '|' . $e->getMessage());
            vuelve('?p=bando', $e->getMessage() . ' Se queda el que había.', true);
        }
        vuelve('?p=bando', 'Bando nuevo.');

    case 'bando_generador':
        $d = campo('dia') === 'manana' ? hoy()->modify('+1 day') : hoy();
        guarda_bando($d->format('Y-m-d'), bando_generado($d, random_int(1, 1_000_000)));
        vuelve('?p=bando', 'Bando nuevo.');

    case 'bando_senalado':
        $d = campo('dia') === 'manana' ? hoy()->modify('+1 day') : hoy();
        consulta('DELETE FROM bandos WHERE dia = ?', [$d->format('Y-m-d')]);
        vuelve('?p=bando', 'Vuelve a salir el del día señalado.');

    case 'bando_guardar':
        $b = ['dia' => campo('dia'), 'titulo' => trim(campo('titulo')), 'articulos' => implode("\n", lineas(campo('articulos'))), 'cierre' => trim(campo('cierre'))];
        // El año bisiesto, para que valga el 29 de febrero
        $dia = $b['dia'] !== '' ? $b['dia'] : (checkdate((int) campo('mes'), (int) campo('num'), 2028) ? sprintf('%02d-%02d', campo('mes'), campo('num')) : '');
        if (!preg_match('/^(\d{4}-)?\d{2}-\d{2}$/', $dia)) {
            $fallo = 'Esa fecha no existe.';
        } elseif ($b['titulo'] === '' || $b['articulos'] === '' || $b['cierre'] === '' || mb_strlen($b['titulo']) > 100 || mb_strlen($b['cierre']) > 220) {
            $fallo = 'Hacen falta el título, los artículos y el cierre.';
        } elseif ($b['dia'] === '' && consulta('SELECT 1 FROM bandos WHERE dia = ?', [$dia])->fetchColumn()) {
            $fallo = 'Ese día ya tiene bando. Edítalo en la lista.';
        }
        if (isset($fallo)) {
            vista('bando_editar', ['titulo' => 'Bando', 'b' => $b, 'fallo' => $fallo]);
        }
        guarda_bando($dia, ['origen' => strlen($dia) === 5 ? 'fecha' : 'mano'] + $b);
        vuelve('?p=bando', 'Bando guardado.');

    case 'bando_borrar':
        consulta('DELETE FROM bandos WHERE dia = ? AND LENGTH(dia) = 5', [campo('dia')]);
        vuelve('?p=bando', 'Bando borrado.');

    case 'gemini_clave':
        $clave = trim(campo('clave'));
        if (!preg_match('/^[\w.\-]{20,200}$/', $clave)) {
            vuelve('?p=bando', 'Eso no parece una clave. Cópiala entera, sin espacios.', true);
        }
        try {
            $modelos = gemini_modelos($clave);
        } catch (GeminiFallo $e) {
            vuelve('?p=bando', $e->getMessage() . ' No se ha guardado.', true);
        }
        $actual = ajustes()['gemini_modelo'] ?? '';
        guarda_ajuste('gemini_clave', cifra($clave));
        guarda_ajuste('gemini_modelos', a_json($modelos));
        foreach ([$actual, GEMINI_MODELO, GEMINI_RESERVA, $modelos[0]] as $m) {
            if (in_array($m, $modelos, true)) {
                guarda_ajuste('gemini_modelo', $m);
                break;
            }
        }
        guarda_ajuste('gemini_espera', '0');
        guarda_ajuste('gemini_espera_referendo', '0');
        guarda_ajuste('gemini_estado', 'bien|' . time() . '|');
        vuelve('?p=bando', 'La clave funciona. Ya puedes pedir un bando.');

    case 'gemini_ajustes':
        if (in_array(campo('modelo'), json_decode(ajustes()['gemini_modelos'] ?? '[]', true), true)) {
            guarda_ajuste('gemini_modelo', campo('modelo'));
        }
        guarda_ajuste('gemini_extra', mb_substr(trim(campo('extra')), 0, 1500));
        vuelve('?p=bando', 'Guardado.');

    case 'gemini_olvida':
        consulta("DELETE FROM ajustes WHERE clave IN ('gemini_clave', 'gemini_modelos', 'gemini_estado', 'gemini_espera', 'gemini_estado_referendo', 'gemini_espera_referendo')");
        vuelve('?p=bando', 'Clave quitada. Los bandos salen del generador.');

    case 'guion_pedir':
        $tema = mb_substr(trim(campo('tema')), 0, 200);
        $tono = isset(TONOS[campo('tono')]) ? campo('tono') : 'normal';
        $cuantas = in_array((int) campo('cuantas'), [5, 10, 15], true) ? (int) campo('cuantas') : 10;
        if ($tema === '') {
            vuelve('?p=guionista', 'Dime sobre qué.', true);
        }
        $_SESSION['guion'] = ['tema' => $tema, 'tono' => $tono, 'cuantas' => $cuantas, 'propuestas' => $_SESSION['guion']['propuestas'] ?? []];
        set_time_limit(150);
        session_write_close(); // que el resto del panel no se quede esperando
        try {
            $propuestas = pide_respuestas($tema, $cuantas, $tono, ajustes());
            $fallo = '';
        } catch (GeminiFallo $e) {
            $fallo = $e->getMessage();
        }
        session_start();
        if ($fallo !== '') {
            vuelve('?p=guionista', $fallo, true);
        }
        $_SESSION['guion']['propuestas'] = $propuestas;
        vuelve('?p=guionista#propuestas');

    case 'guion_guardar':
        $n = 0;
        foreach (is_array($_POST['elegida'] ?? null) ? array_keys($_POST['elegida']) : [] as $i) {
            $texto = trim(str_replace("\r\n", "\n", (string) ($_POST['texto'][$i] ?? '')));
            if ($texto === '') {
                continue;
            }
            $claves = implode(', ', array_filter(array_map('trim', explode(',', (string) ($_POST['claves'][$i] ?? '')))));
            consulta('INSERT INTO respuestas (tipo, contenido, claves) VALUES (?, ?, ?)', ['texto', a_json(['texto' => $texto, 'video' => 'azar']), mb_substr($claves, 0, 500)]);
            $n++;
        }
        if (!$n) {
            vuelve('?p=guionista#propuestas', 'No has marcado ninguna.', true);
        }
        unset($_SESSION['guion']['propuestas']);
        vuelve('?p=guionista', $n === 1 ? 'Una respuesta nueva en el chat.' : "$n respuestas nuevas en el chat.");

    case 'guion_descartar':
        unset($_SESSION['guion']['propuestas']);
        vuelve('?p=guionista');

    case 'referendo_guardar':
        $f = ['id' => $id, 'texto' => trim(campo('texto')), 'opcion_a' => trim(campo('opcion_a')), 'opcion_b' => trim(campo('opcion_b'))];
        if (in_array('', $f, true) || mb_strlen($f['texto']) > 160 || mb_strlen($f['opcion_a']) > 50 || mb_strlen($f['opcion_b']) > 50) {
            vista('referendo', ['titulo' => 'Referéndum', 'f' => $f, 'fallo' => 'Hacen falta la pregunta y las dos opciones.', 'ajustes' => ajustes()]);
        }
        if ($id) {
            consulta('UPDATE referendos SET texto = ?, opcion_a = ?, opcion_b = ? WHERE id = ?', [$f['texto'], $f['opcion_a'], $f['opcion_b'], $id]);
        } else {
            consulta('INSERT INTO referendos (texto, opcion_a, opcion_b) VALUES (?, ?, ?)', [$f['texto'], $f['opcion_a'], $f['opcion_b']]);
        }
        vuelve('?p=referendo', 'Referéndum guardado.');

    case 'referendo_pedir':
        $tema = mb_substr(trim(campo('tema')), 0, 200);
        set_time_limit(150);
        session_write_close(); // que el resto del panel no se quede esperando
        try {
            $propuestas = pide_referendos($tema, ajustes());
            $fallo = '';
        } catch (GeminiFallo $e) {
            $fallo = $e->getMessage();
        }
        session_start();
        if ($fallo !== '') {
            vuelve('?p=referendo', $fallo, true);
        }
        $_SESSION['referendos'] = ['tema' => $tema, 'propuestas' => $propuestas];
        vuelve('?p=referendo#propuestas');

    case 'referendo_elegir':
        $n = 0;
        foreach (is_array($_POST['elegida'] ?? null) ? array_keys($_POST['elegida']) : [] as $i) {
            $f = array_map(fn ($c) => trim((string) ($_POST[$c][$i] ?? '')), ['texto', 'opcion_a', 'opcion_b']);
            if (!in_array('', $f, true) && mb_strlen($f[0]) <= 160 && mb_strlen($f[1]) <= 50 && mb_strlen($f[2]) <= 50) {
                consulta("INSERT INTO referendos (texto, opcion_a, opcion_b, origen) VALUES (?, ?, ?, 'gemini')", $f);
                $n++;
            }
        }
        if (!$n) {
            vuelve('?p=referendo#propuestas', 'No has marcado ninguno.', true);
        }
        unset($_SESSION['referendos']);
        vuelve('?p=referendo', $n === 1 ? 'Un referéndum más en la lista.' : "$n referéndums más en la lista.");

    case 'referendo_descartar':
        unset($_SESSION['referendos']);
        vuelve('?p=referendo');

    case 'referendo_activar':
        consulta('UPDATE referendos SET activo = ? WHERE id = ?', [(int) (campo('valor') === '1'), $id]);
        vuelve('?p=referendo#f' . $id);

    case 'referendo_hoy':
        // Los votos que ya hubiera hoy se quedan con su pregunta
        consulta('UPDATE referendos SET ultimo = NULL WHERE ultimo = ?', [hoy()->format('Y-m-d')]);
        consulta('UPDATE referendos SET ultimo = ?, activo = 1 WHERE id = ?', [hoy()->format('Y-m-d'), $id]);
        vuelve('?p=referendo', 'Es el de hoy.');

    case 'referendo_borrar':
        consulta('DELETE FROM referendos WHERE id = ?', [$id]);
        vuelve('?p=referendo', 'Referéndum borrado.');

    case 'legal_guardar':
        $correo = trim(campo('legal_correo'));
        if ($correo !== '' && !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
            vuelve('?p=cuenta', 'Ese correo no es válido.', true);
        }
        guarda_ajuste('legal_titular', mb_substr(trim(campo('legal_titular')), 0, 100));
        guarda_ajuste('legal_correo', $correo);
        foreach (['legal_alojamiento', 'legal_cartero'] as $k) {
            guarda_ajuste($k, mb_substr(rtrim(trim(campo($k)), '.'), 0, 120));
        }
        vuelve('?p=cuenta', 'Guardado. Ya sale en el aviso legal.');

    case 'smtp_guardar':
        $antes = json_decode(ajustes()['smtp'] ?? 'null', true) ?: [];
        $nuevo = ['servidor' => trim(campo('servidor')), 'puerto' => (int) campo('puerto'), 'seguridad' => campo('seguridad'), 'usuario' => trim(campo('usuario')), 'remitente' => trim(campo('remitente')), 'nombre' => mb_substr(trim(preg_replace('/[\x00-\x1f"<>]/', '', campo('nombre'))), 0, 60)];
        if (!preg_match('/^[a-z0-9.:-]{1,190}$/i', $nuevo['servidor']) || $nuevo['puerto'] < 1 || $nuevo['puerto'] > 65535 || !isset(SMTP_SEGURIDAD[$nuevo['seguridad']])) {
            vuelve('?p=registro', 'El servidor o el puerto no están bien. El servidor va sin https:// ni barras.', true);
        }
        if (!filter_var($nuevo['remitente'], FILTER_VALIDATE_EMAIL)) {
            vuelve('?p=registro', 'El correo desde el que sale no es válido.', true);
        }
        $nuevo['clave'] = campo('clave') !== '' ? cifra(campo('clave')) : ($antes['clave'] ?? '');
        guarda_ajuste('smtp', a_json($nuevo));
        consulta("DELETE FROM ajustes WHERE clave IN ('smtp_estado', 'smtp_fallo')"); // hay que probarlo otra vez
        vuelve('?p=registro', 'Guardado. Ahora manda uno de prueba.');

    case 'smtp_probar':
        $para = trim(campo('para'));
        try {
            correo_envia(smtp_datos(ajustes()) ?? throw new CorreoFallo('Guarda primero los datos del servidor.'), $para, 'Prueba de Claudillo: ñ, á, ¿llega?', "Si lee esto, el correo funciona.\n\nAsí llegarán los códigos para entrar.", correo_html('El correo funciona.', ['Así llegarán los códigos para entrar:', 'Este es de mentira.'], '123456'));
            guarda_ajuste('smtp_estado', "bien|$para");
            consulta("DELETE FROM ajustes WHERE clave = 'smtp_fallo'");
            vuelve('?p=registro', "Enviado a $para. Mira si ha llegado, y si ha caído en el spam.");
        } catch (CorreoFallo $e) {
            guarda_ajuste('smtp_estado', 'mal|' . $e->getMessage());
            vuelve('?p=registro', 'No ha salido.', true);
        }

    case 'cuentas_abrir':
        $abre = campo('valor') === '1';
        if ($abre && cuentas_falta(ajustes())) {
            vuelve('?p=registro', 'Todavía falta algo para poder abrirlas.', true);
        }
        guarda_ajuste('cuentas_abiertas', $abre ? '1' : '0');
        vuelve('?p=registro', $abre ? 'Abiertas. Prueba a hacerte una.' : 'Cerradas.');

    case 'peticion_datos':
    case 'peticion_borrar':
        $c = consulta('SELECT id FROM cuentas WHERE correo = ?', [mb_strtolower(trim(campo('correo')))])->fetchColumn();
        if (!$c) {
            vuelve('?p=registro', 'No hay ninguna cuenta con ese correo.', true);
        }
        if ($accion === 'peticion_borrar') {
            cuenta_borra((int) $c);
            vuelve('?p=registro', 'Cuenta borrada, con su álbum y sus sesiones. Contéstale para decírselo.');
        }
        header('Content-Type: application/json; charset=utf-8');
        header('Content-Disposition: attachment; filename="claudillo-datos-de-la-cuenta.json"');
        exit(a_json(cuenta_datos((int) $c), JSON_PRETTY_PRINT));

    case 'turnstile_guardar':
        $sitio = trim(campo('sitio'));
        if (!preg_match('/^[\w.-]{10,100}$/', $sitio)) {
            vuelve('?p=registro', 'La clave del sitio no está bien.', true);
        }
        if (trim(campo('secreto')) !== '') {
            guarda_ajuste('turnstile_secreto', cifra(trim(campo('secreto'))));
        } elseif ((ajustes()['turnstile_secreto'] ?? '') === '') {
            vuelve('?p=registro', 'Falta la clave secreta.', true);
        }
        guarda_ajuste('turnstile_sitio', $sitio);
        vuelve('?p=registro', 'Guardado. Abre la página de la cuenta y comprueba que sale el control.');

    case 'turnstile_quitar':
        consulta("DELETE FROM ajustes WHERE clave IN ('turnstile_sitio', 'turnstile_secreto')");
        vuelve('?p=registro', 'Quitado.');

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
            $r = consulta('SELECT id, tipo, contenido, activa, claves FROM respuestas WHERE id = ?', [(int) $pide('id')])->fetch()
                ?: vuelve('', 'Esa respuesta ya no existe.', true);
            $r['contenido'] = json_decode($r['contenido'], true);
            vista('respuesta', ['titulo' => 'Editar respuesta', 'r' => $r, 'fallo' => '']);
        }
        $tipo = isset(TIPOS[$pide('tipo')]) ? $pide('tipo') : 'texto';
        vista('respuesta', ['titulo' => 'Nueva respuesta', 'r' => ['id' => 0, 'tipo' => $tipo, 'contenido' => [], 'activa' => 1, 'claves' => ''], 'fallo' => '']);

    case 'videos':
        $v = $pide('id') === '' ? null : consulta('SELECT id, titulo, url FROM videos WHERE id = ?', [(int) $pide('id')])->fetch();
        vista('videos', ['titulo' => 'Vídeos', 'v' => $v ?: ['id' => 0, 'titulo' => '', 'url' => ''], 'fallo' => '']);

    case 'frases':
        vista('frases', ['titulo' => 'Frases', 'ajustes' => ajustes()]);

    case 'carne':
        $parte = in_array($pide('v'), ['examen', 'textos'], true) ? $pide('v') : 'cargos';
        vista('carne', ['titulo' => 'Carné', 'parte' => $parte, 'ajustes' => ajustes()]);

    case 'cargo':
        $c = $pide('id') === '' ? null : consulta('SELECT * FROM cargos WHERE id = ?', [(int) $pide('id')])->fetch();
        vista('cargo', ['titulo' => 'Cargo', 'c' => $c ?: ['id' => 0, 'cargo' => '', 'frase' => '', 'rasgo' => 'pantano', 'activo' => 1], 'fallo' => '']);

    case 'pregunta':
        $p = $pide('id') === '' ? null : consulta('SELECT * FROM preguntas WHERE id = ?', [(int) $pide('id')])->fetch();
        if ($p) {
            $p['opciones'] = json_decode($p['opciones'], true);
        }
        vista('pregunta', ['titulo' => 'Pregunta', 'p' => $p ?: ['id' => 0, 'texto' => '', 'opciones' => [], 'activa' => 1], 'fallo' => '']);

    case 'guionista':
        $guion = ($_SESSION['guion'] ?? []) + ['tema' => '', 'tono' => 'normal', 'cuantas' => 10, 'propuestas' => []];
        if ($pide('tema') !== '') {
            $guion['tema'] = mb_substr($pide('tema'), 0, 200);
        }
        vista('guionista', ['titulo' => 'Guionista', 'guion' => $guion, 'ajustes' => ajustes()]);

    case 'referendo':
        $f = $pide('id') === '' ? null : consulta('SELECT * FROM referendos WHERE id = ?', [(int) $pide('id')])->fetch();
        vista('referendo', ['titulo' => 'Referéndum', 'f' => $f ?: ['id' => 0, 'texto' => '', 'opcion_a' => 'Sí', 'opcion_b' => 'También'], 'fallo' => '', 'ajustes' => ajustes()]);

    case 'bando':
        vista('bando', ['titulo' => 'Bando del día', 'ajustes' => ajustes()]);

    case 'bando_editar':
        $dia = preg_match('/^(\d{4}-)?\d{2}-\d{2}$/', $pide('dia')) ? $pide('dia') : '';
        $b = $dia === '' ? null : consulta('SELECT dia, titulo, articulos, cierre FROM bandos WHERE dia = ?', [$dia])->fetch();
        if (!$b && strlen($dia) === 10 && checkdate((int) substr($dia, 5, 2), (int) substr($dia, 8), (int) $dia)) {
            $b = ['dia' => $dia] + bando_de(new DateTimeImmutable($dia));
        }
        vista('bando_editar', ['titulo' => 'Bando', 'b' => $b ?: ['dia' => '', 'titulo' => 'Bando de ', 'articulos' => '', 'cierre' => ''], 'fallo' => '']);

    case 'registro':
        vista('registro', ['titulo' => 'Registro', 'ajustes' => ajustes()]);

    case 'estadisticas':
        vista('estadisticas', ['titulo' => 'Estadísticas', 'periodo' => (int) $pide('dias')]);

    case 'cuenta':
        vista('cuenta', ['titulo' => 'Cuenta', 'ajustes' => ajustes()]);

    default:
        $q = trim($pide('q'));
        $tipo = isset(TIPOS[$pide('tipo')]) ? $pide('tipo') : '';
        $todas = consulta('SELECT id, tipo, contenido, activa, claves FROM respuestas ORDER BY id DESC')->fetchAll();
        $lista = [];
        foreach ($todas as $r) {
            $r['contenido'] = json_decode($r['contenido'], true);
            if (($tipo === '' || $r['tipo'] === $tipo) && ($q === '' || mb_stripos(implode("\n", $r['contenido']) . "\n" . $r['claves'], $q) !== false)) {
                $lista[] = $r;
            }
        }
        vista('respuestas', [
            'titulo' => 'Respuestas', 'lista' => $lista, 'q' => $q, 'tipo' => $tipo,
            'total' => count($todas), 'activas' => count(array_filter($todas, fn ($r) => $r['activa'])),
        ]);
}
