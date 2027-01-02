<?php
defined('CLAUDILLO') || exit;

/* Enviar correos por SMTP, sin librerías. Los datos del servidor se ponen en /admin y la contraseña se guarda cifrada. */
require_once __DIR__ . '/gemini.php'; // cifra() y descifra()

/** Un fallo con un mensaje que se puede enseñar en /admin. A las visitas no se les enseña. */
class CorreoFallo extends RuntimeException
{
}

const SMTP_SEGURIDAD = ['ssl' => 'SSL/TLS, normalmente el puerto 465', 'starttls' => 'STARTTLS, normalmente el puerto 587', 'nada' => 'Sin cifrar, solo si está en esta misma máquina'];

/** Los datos del servidor, con la contraseña ya descifrada, o null si faltan. */
function smtp_datos(array $ajustes): ?array
{
    $d = json_decode($ajustes['smtp'] ?? 'null', true);
    if (!is_array($d)) {
        return null;
    }
    $d['clave'] = ($d['clave'] ?? '') === '' ? '' : descifra($d['clave']);
    return $d;
}

/** Una cabecera con tildes, partida como manda la norma. */
function correo_cabecera(string $texto): string
{
    if (!preg_match('/[^\x20-\x7e]/', $texto)) {
        return $texto;
    }
    $trozos = [];
    while ($texto !== '') {
        $trozo = mb_strcut($texto, 0, 42, 'UTF-8');
        $trozos[] = '=?UTF-8?B?' . base64_encode($trozo) . '?=';
        $texto = substr($texto, strlen($trozo));
    }
    return implode("\r\n ", $trozos);
}

/** El mensaje entero, en texto y en HTML. */
function correo_mensaje(array $smtp, string $para, string $asunto, string $texto, string $html): string
{
    $raya = 'claudillo-' . bin2hex(random_bytes(12));
    $dominio = substr(strrchr($smtp['remitente'], '@'), 1);
    $parte = fn (string $tipo, string $cuerpo) => "--$raya\r\nContent-Type: $tipo; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($cuerpo), 76, "\r\n");
    return implode("\r\n", [
        'Date: ' . date(DATE_RFC2822),
        'From: ' . correo_cabecera($smtp['nombre']) . " <{$smtp['remitente']}>",
        "To: <$para>",
        'Subject: ' . correo_cabecera($asunto),
        'Message-ID: <' . bin2hex(random_bytes(16)) . "@$dominio>",
        'Auto-Submitted: auto-generated',
        'MIME-Version: 1.0',
        "Content-Type: multipart/alternative; boundary=\"$raya\"",
        '',
        $parte('text/plain', $texto) . $parte('text/html', $html) . "--$raya--",
    ]);
}

function correo_envia(array $smtp, string $para, string $asunto, string $texto, string $html): void
{
    if ($smtp['clave'] === null) {
        throw new CorreoFallo('No puedo leer la contraseña guardada, seguramente porque ha cambiado config.php. Vuelve a escribirla.');
    }
    foreach ([$para, $smtp['remitente']] as $correo) {
        if (!filter_var($correo, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n<>]/', $correo)) {
            throw new CorreoFallo("«{$correo}» no es un correo válido.");
        }
    }
    $local = in_array($smtp['servidor'], ['localhost', '127.0.0.1', '::1'], true);
    if ($smtp['seguridad'] === 'nada' && !$local) {
        throw new CorreoFallo('Sin cifrar solo se puede si el servidor de correo está en esta misma máquina.');
    }
    $contexto = stream_context_create(['ssl' => ['peer_name' => $smtp['servidor'], 'verify_peer' => !$local, 'verify_peer_name' => !$local, 'allow_self_signed' => $local]]);
    $motivo = '';
    set_error_handler(function (int $n, string $m) use (&$motivo): bool {
        $motivo = preg_replace('/^.*?: /', '', $m);
        return true;
    });
    try {
        $c = stream_socket_client(($smtp['seguridad'] === 'ssl' ? 'ssl' : 'tcp') . "://{$smtp['servidor']}:{$smtp['puerto']}", $num, $error, 8, STREAM_CLIENT_CONNECT, $contexto);
        if (!$c) {
            throw new CorreoFallo("No se puede conectar con {$smtp['servidor']}, puerto {$smtp['puerto']}. " . ($error ?: $motivo));
        }
        stream_set_timeout($c, 12);
        $lee = function (array $bien, string $paso) use ($c): string {
            $todo = '';
            do {
                $linea = fgets($c, 1024);
                if ($linea === false) {
                    throw new CorreoFallo("El servidor de correo ha colgado al $paso.");
                }
                $todo .= $linea;
            } while (isset($linea[3]) && $linea[3] === '-');
            if (!in_array((int) $linea, $bien, true)) {
                throw new CorreoFallo("El servidor de correo no acepta al $paso: " . mb_strimwidth(trim(preg_replace('/\s+/', ' ', mb_scrub($todo))), 0, 200, '…'));
            }
            return $todo;
        };
        $di = function (string $orden, array $bien, string $paso) use ($c, $lee): string {
            fwrite($c, $orden . "\r\n");
            return $lee($bien, $paso);
        };
        $yo = parse_url(WEB, PHP_URL_HOST);
        $lee([220], 'saludar');
        $sabe = $di("EHLO $yo", [250], 'presentarse');
        if ($smtp['seguridad'] === 'starttls') {
            $di('STARTTLS', [220], 'pedir el cifrado');
            if (!stream_socket_enable_crypto($c, true, STREAM_CRYPTO_METHOD_TLSv1_2_CLIENT | STREAM_CRYPTO_METHOD_TLSv1_3_CLIENT)) {
                throw new CorreoFallo("No se ha podido cifrar la conexión. $motivo");
            }
            $sabe = $di("EHLO $yo", [250], 'presentarse');
        }
        if ($smtp['usuario'] !== '') {
            if (preg_match('/^250[ -]AUTH\b.*\bPLAIN\b/mi', $sabe)) {
                $di('AUTH PLAIN ' . base64_encode("\0{$smtp['usuario']}\0{$smtp['clave']}"), [235], 'comprobar el usuario y la contraseña');
            } else {
                $di('AUTH LOGIN', [334], 'pedir la entrada');
                $di(base64_encode($smtp['usuario']), [334], 'comprobar el usuario');
                $di(base64_encode($smtp['clave']), [235], 'comprobar la contraseña');
            }
        }
        $di("MAIL FROM:<{$smtp['remitente']}>", [250], "enviar desde {$smtp['remitente']}");
        $di("RCPT TO:<$para>", [250, 251], "enviar a $para");
        $di('DATA', [354], 'recibir el mensaje');
        // Un punto solo en una línea cierra el mensaje, así que los del texto se doblan
        fwrite($c, preg_replace('/^\./m', '..', correo_mensaje($smtp, $para, $asunto, $texto, $html)) . "\r\n");
        $di('.', [250], 'entregar el mensaje');
        fwrite($c, "QUIT\r\n");
        fclose($c);
    } finally {
        restore_error_handler();
    }
}

/** El HTML de un correo: un título, párrafos y, si hace falta, un código grande y un botón. */
function correo_html(string $titulo, array $parrafos, string $codigo = '', ?array $boton = null): string
{
    $p = fn (string $t) => '<p style="margin:0 0 16px;font:16px/1.55 Arial,sans-serif;color:#1C1A16">' . e($t) . '</p>';
    $antes = array_shift($parrafos);
    return '<!DOCTYPE html><html lang="es"><body style="margin:0;background:#FAF9F5;padding:32px 16px"><div style="max-width:480px;margin:0 auto">'
        . '<p style="margin:0 0 28px;font:bold 22px Georgia,serif;color:#1C1A16">Claudillo</p>'
        . '<h1 style="margin:0 0 16px;font:normal 30px/1.15 Georgia,serif;color:#1C1A16">' . e($titulo) . '</h1>' . $p($antes)
        . ($codigo !== '' ? '<p style="margin:0 0 20px;font:bold 38px/1.2 Arial,sans-serif;letter-spacing:8px;color:#B8452A">' . e($codigo) . '</p>' : '')
        . ($boton ? '<p style="margin:0 0 24px"><a href="' . e($boton[1]) . '" style="display:inline-block;background:#B8452A;color:#fff;text-decoration:none;font:bold 16px Arial,sans-serif;padding:13px 22px;border-radius:10px">' . e($boton[0]) . '</a></p>' : '')
        . implode('', array_map($p, $parrafos))
        . '<p style="margin:28px 0 0;font:13px/1.5 Arial,sans-serif;color:#6B685E">Claudillo es una parodia. <a href="' . WEB . '/legal.php" style="color:#6B685E">Aviso legal y privacidad</a></p></div></body></html>';
}
