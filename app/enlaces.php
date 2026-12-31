<?php
defined('CLAUDILLO') || exit;

/* El enlace propio de cada respuesta, /?r=123, y la miniatura que sale al pegarlo. */

/** El texto de una respuesta sin formato. Lo tachado se queda entre [corchetes]. */
function texto_llano(array $r): string
{
    $texto = match ($r['tipo']) {
        'texto' => preg_replace(['/^```.*?^```/ms', '/^\s*\|.*$/m', '/^\s*[-•]\s+/m'], ['', '', '· '], $r['texto']),
        'bando' => $r['titulo'] . "\n" . (lineas($r['articulos'])[0] ?? ''),
        'permiso' => 'Claudillo quiere ' . $r['accion'] . '.',
        'error' => $r['titulo'] . "\n" . $r['texto'],
        'animacion' => $r['intro'] . "\n" . $r['pie'],
        'referendo' => $r['texto'] . "\n" . implode(' / ', $r['opciones']),
        'nodo' => $r['intro'] . "\n" . $r['titulo'] . '.',
        default => $r['texto'],
    };
    $texto = implode("\n", lineas(str_replace(['*', '`'], '', $texto)));
    return $texto !== '' ? $texto : 'Claudillo ha contestado. No necesariamente a lo que se le preguntó.';
}

/** Lo mismo en una línea corta, con lo tachado tachado. */
function titular(array $r, int $largo = 90): string
{
    $texto = str_replace("\n", ' ', texto_llano($r));
    if ($r['tipo'] === 'censura') {
        $texto = preg_replace_callback('/\[[^\]]+\]/u', fn () => '█████', $texto);
    }
    return mb_strimwidth($texto, 0, $largo, '…');
}

/** Coloca el texto en líneas. Cada pieza es [x, línea, texto, tachado]. */
function compone(string $texto, string $fuente, float $cuerpo, int $ancho): array
{
    $mide = function (string $t) use ($fuente, $cuerpo): int {
        $c = imagettfbbox($cuerpo, 0, $fuente, $t);
        return $c[2] - $c[0];
    };
    $espacio = $mide('n n') - $mide('nn');
    $piezas = [];
    $linea = 0.0;
    foreach (explode("\n", $texto) as $i => $parrafo) {
        if ($i > 0) {
            $linea += 1.35;
        }
        $x = 0;
        $dentro = false;
        foreach (preg_split('/\s+/u', $parrafo, -1, PREG_SPLIT_NO_EMPTY) as $palabra) {
            $dentro = $dentro || str_starts_with($palabra, '[');
            $tachada = $dentro;
            $dentro = $dentro && !str_contains($palabra, ']');
            $palabra = str_replace(['[', ']'], '', $palabra);
            $largo = $mide($palabra);
            if ($x > 0 && $x + $largo > $ancho) {
                $x = 0;
                $linea += 1;
            }
            $piezas[] = [$x, $linea, $palabra, $tachada ? $largo : 0];
            $x += $largo + $espacio;
        }
    }
    return [$piezas, $linea + 1];
}

/** Dibuja la miniatura de 1200 × 630 y la devuelve como imagen de GD. */
function miniatura(array $r): GdImage
{
    $img = imagecreatetruecolor(1200, 630);
    $color = fn (string $hex) => imagecolorallocate($img, ...array_map('hexdec', str_split($hex, 2)));
    [$fondo, $tinta, $tenue, $raya, $blanco, $acento] = array_map($color, ['FAF9F5', '1C1A16', '6B685E', 'DEDACC', 'FFFFFF', 'B8452A']);
    $serif = __DIR__ . '/fuentes/serif.ttf';
    $gruesa = __DIR__ . '/fuentes/serif-gruesa.ttf';
    $sans = __DIR__ . '/fuentes/sans.ttf';
    imagefill($img, 0, 0, $fondo);
    imagettftext($img, 27, 0, 80, 92, $tinta, $gruesa, 'Claudillo');

    // La letra baja de tamaño hasta que el texto cabe
    $texto = mb_strimwidth(texto_llano($r), 0, 260, '…');
    $ancho = 780;
    for ($px = 62; ; $px -= 2) {
        $cuerpo = $px * 0.75; // GD mide en puntos
        [$piezas, $lineas] = compone($texto, $serif, $cuerpo, $ancho);
        if ($lineas * $px * 1.22 <= 330 || $px <= 26) {
            break;
        }
    }
    foreach ($piezas as [$x, $linea, $palabra, $tachado]) {
        $base = (int) (130 + $px + $linea * $px * 1.22);
        if ($base > 480) {
            break;
        }
        if ($tachado) {
            imagefilledrectangle($img, 80 + $x, (int) ($base - $px * 0.78), 80 + $x + $tachado, (int) ($base + $px * 0.2), $tinta);
        } else {
            imagettftext($img, $cuerpo, 0, 80 + $x, $base, $tinta, $serif, $palabra);
        }
    }

    // La mascota, de pie sobre la caja de texto
    $caja = function (int $x1, int $y1, int $x2, int $y2, int $radio, int $c) use ($img): void {
        imagefilledrectangle($img, $x1 + $radio, $y1, $x2 - $radio, $y2, $c);
        imagefilledrectangle($img, $x1, $y1 + $radio, $x2, $y2 - $radio, $c);
        foreach ([[$x1 + $radio, $y1 + $radio], [$x2 - $radio, $y1 + $radio], [$x1 + $radio, $y2 - $radio], [$x2 - $radio, $y2 - $radio]] as [$cx, $cy]) {
            imagefilledellipse($img, $cx, $cy, 2 * $radio, 2 * $radio, $c);
        }
    };
    $caja(80, 494, 1120, 586, 28, $raya);
    $caja(82, 496, 1118, 584, 26, $blanco);
    imagettftext($img, 21, 0, 114, 550, $tenue, $sans, 'Ahora pregúntele lo suyo en claudillo.com');
    $caja(1044, 512, 1100, 568, 16, $acento);
    imagesetthickness($img, 4);
    imageline($img, 1072, 553, 1072, 528, $blanco);
    imageline($img, 1061, 539, 1072, 528, $blanco);
    imageline($img, 1083, 539, 1072, 528, $blanco);
    $mascota = imagecreatefrompng(RAIZ . '/assets/img/mascota.png');
    imagecopy($img, $mascota, 868, 279, 0, 0, 264, 216);
    return $img;
}
