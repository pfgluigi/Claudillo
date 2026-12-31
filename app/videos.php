<?php
defined('CLAUDILLO') || exit;

/**
 * Convierte un enlace, o el código <iframe> de «insertar», en algo que se pueda incrustar.
 * Devuelve ['embed' => …, 'directo' => bool, 'vertical' => bool] o null si no se reconoce.
 */
function interpreta_video(string $entrada): ?array
{
    $entrada = trim($entrada);
    $es_codigo = (bool) preg_match('/<iframe\b[^>]*?\bsrc\s*=\s*["\']([^"\']+)["\']/i', $entrada, $m);
    $url = $es_codigo ? html_entity_decode($m[1]) : $entrada;
    if (str_starts_with($url, '//')) {
        $url = 'https:' . $url;
    }
    $partes = parse_url($url);
    if (!filter_var($url, FILTER_VALIDATE_URL) || !in_array($partes['scheme'] ?? '', ['http', 'https'], true)) {
        return null;
    }
    $host = preg_replace('/^(www|m)\./', '', strtolower($partes['host']));
    $ruta = $partes['path'] ?? '';
    parse_str($partes['query'] ?? '', $query);
    $sale = fn (string $embed, bool $directo = false, bool $vertical = false) => compact('embed', 'directo', 'vertical');

    if (in_array($host, ['youtube.com', 'youtu.be', 'youtube-nocookie.com', 'music.youtube.com'], true)) {
        $id = $host === 'youtu.be' ? substr($ruta, 1) : ($query['v'] ?? '');
        if (preg_match('~^/(?:embed|shorts|live|v)/([\w-]{11})~', $ruta, $m)) {
            $id = $m[1];
        }
        if (!is_string($id) || !preg_match('/^[\w-]{11}$/', $id)) {
            return null;
        }
        $inicio = segundos($query['t'] ?? $query['start'] ?? '');
        return $sale("https://www.youtube-nocookie.com/embed/$id?rel=0&autoplay=1" . ($inicio ? "&start=$inicio" : ''), false, str_starts_with($ruta, '/shorts/'));
    }
    if (preg_match('/(^|\.)vimeo\.com$/', $host) && preg_match('~/(\d{5,})(?:/([0-9a-f]+))?~', $ruta, $m)) {
        $privado = $m[2] ?? $query['h'] ?? '';
        return $sale("https://player.vimeo.com/video/{$m[1]}?autoplay=1" . (is_string($privado) && $privado !== '' ? '&h=' . rawurlencode($privado) : ''));
    }
    if ($host === 'archive.org' && preg_match('~^/(?:details|embed)/([\w.-]+)~', $ruta, $m)) {
        return $sale("https://archive.org/embed/{$m[1]}?autoplay=1");
    }
    if (preg_match('/\.(mp4|webm|ogv)$/i', $ruta)) {
        return $sale($url, true);
    }
    // De cualquier otra web solo vale su código de insertar (RTVE, por ejemplo)
    return $es_codigo && $partes['scheme'] === 'https' ? $sale($url) : null;
}

/** «90», «90s» o «1m30s» a segundos. */
function segundos(mixed $t): int
{
    if (!is_string($t) || !preg_match('/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/', $t, $m)) {
        return 0;
    }
    return (int) ($m[1] ?? 0) * 3600 + (int) ($m[2] ?? 0) * 60 + (int) ($m[3] ?? 0);
}
