<?php
defined('CLAUDILLO') || exit;

/* El bando del día. Para cada fecha manda, por este orden: el que ya tenga la fecha exacta,
   el de su día señalado (12-25, todos los años) y el generador, que siempre tiene algo.
   Gemini prepara con un día de margen el de mañana, para que dé tiempo a verlo en /admin. */

const MESES = ['', 'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const SEMANA = ['', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const ORIGENES = ['gemini' => 'Escrito por Gemini', 'generador' => 'Del generador', 'mano' => 'Escrito por ti', 'fecha' => 'Día señalado'];

function hoy(): DateTimeImmutable
{
    return new DateTimeImmutable('today', new DateTimeZone('Europe/Madrid'));
}

function fecha_larga(DateTimeImmutable $d, bool $con_anio = false): string
{
    return $d->format('j') . ' de ' . MESES[(int) $d->format('n')] . ($con_anio ? ' de ' . $d->format('Y') : '');
}

/** Siempre el mismo bando para la misma semilla. */
function bando_generado(DateTimeImmutable $d, int $intento = 0): array
{
    static $piezas = null;
    $piezas ??= json_decode((string) file_get_contents(RAIZ . '/datos/generador.json'), true, 32, JSON_THROW_ON_ERROR);
    $azar = new Random\Randomizer(new Random\Engine\Mt19937(crc32($d->format('Y-m-d') . '#' . $intento)));
    $una = fn (array $lista) => $lista[$azar->getInt(0, count($lista) - 1)];
    $formas = [
        fn () => 'Queda prohibido ' . $una($piezas['accion']) . ' ' . $una($piezas['lugar']) . ', salvo ' . $una($piezas['excepcion']) . '.',
        fn () => 'Todo español deberá ' . $una($piezas['obligacion']) . ' ' . $una($piezas['cuando']) . '.',
        fn () => ucfirst($una($piezas['cosa'])) . ' se declara ' . $una($piezas['declara']) . '. ' . $una($piezas['consecuencia']),
        fn () => 'El que ' . $una($piezas['falta']) . ' ' . $una($piezas['pena']) . '.',
    ];
    $propio = $azar->getInt(0, 2) ? $piezas['dia'][$d->format('N')] : $piezas['mes'][$d->format('n')];
    $articulos = [$una($propio)];
    foreach (array_slice($azar->shuffleArray($formas), 0, 3) as $forma) {
        $articulos[] = $forma();
    }
    return [
        'titulo' => 'Bando del ' . SEMANA[(int) $d->format('N')],
        'articulos' => implode("\n", $articulos),
        'cierre' => $una($piezas['cierre']),
        'origen' => 'generador',
    ];
}

/** El de una fecha exacta o el de su día señalado, si lo hay. */
function bando_escrito(DateTimeImmutable $d): ?array
{
    return consulta(
        'SELECT dia, titulo, articulos, cierre, origen FROM bandos WHERE dia IN (?, ?) ORDER BY LENGTH(dia) DESC LIMIT 1',
        [$d->format('Y-m-d'), $d->format('m-d')],
    )->fetch() ?: null;
}

/** El bando de un día, siempre. */
function bando_de(DateTimeImmutable $d, bool $con_bd = true): array
{
    $b = ($con_bd ? bando_escrito($d) : null) ?? bando_generado($d);
    return ['fecha' => fecha_larga($d, true)] + $b;
}

function guarda_bando(string $dia, array $b): void
{
    consulta('REPLACE INTO bandos (dia, titulo, articulos, cierre, origen) VALUES (?, ?, ?, ?, ?)', [$dia, $b['titulo'], $b['articulos'], $b['cierre'], $b['origen']]);
}

function siembra_fechas(): void
{
    bd()->beginTransaction();
    if (consulta("INSERT IGNORE INTO ajustes (clave, valor) VALUES ('sembrado:fechas', NOW())")->rowCount()) {
        foreach (json_decode((string) file_get_contents(RAIZ . '/datos/fechas.json'), true, 32, JSON_THROW_ON_ERROR) as $f) {
            consulta('INSERT IGNORE INTO bandos (dia, titulo, articulos, cierre, origen) VALUES (?, ?, ?, ?, ?)', [$f['dia'], $f['titulo'], implode("\n", $f['articulos']), $f['cierre'], 'fecha']);
        }
    }
    bd()->commit();
}

/**
 * Se llama tras servir la portada, cuando la visita ya tiene su página.
 * Si falta el bando de mañana y hay clave, se lo pide a Gemini. Si falla, lo reintenta
 * pasadas dos horas; y si no llega a tiempo, ese día sale el del generador.
 */
function prepara_manana(array $ajustes): void
{
    if (empty($ajustes['gemini_clave']) || (int) ($ajustes['gemini_espera'] ?? 0) > time()) {
        return;
    }
    $manana = hoy()->modify('+1 day');
    if (bando_escrito($manana)) {
        return;
    }
    // Solo una visita a la vez
    if (!consulta("SELECT GET_LOCK('claudillo-bando', 0)")->fetchColumn()) {
        return;
    }
    try {
        if (!bando_escrito($manana)) {
            guarda_ajuste('gemini_espera', (string) (time() + 7200));
            require_once __DIR__ . '/gemini.php';
            guarda_bando($manana->format('Y-m-d'), pide_bando($manana, $ajustes));
            guarda_ajuste('gemini_estado', 'bien|' . time() . '|');
        }
    } catch (GeminiFallo $e) {
        guarda_ajuste('gemini_estado', 'mal|' . time() . '|' . $e->getMessage());
    } finally {
        consulta("SELECT RELEASE_LOCK('claudillo-bando')");
    }
}
