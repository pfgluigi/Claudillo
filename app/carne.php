<?php
defined('CLAUDILLO') || exit;

/* El carné de adhesión: cargos, preguntas del examen y textos. Se gestionan en /admin. */

/** Cada rasgo tiene su retrato, dibujado en assets/js/mascota.js. */
const RASGOS = [
    'pantano' => 'Casco de obra',
    'siesta' => 'Gorro de dormir',
    'cuñado' => 'Gafas de sol y palillo',
    'tomate' => 'Tomate entre rejas',
    'tijeras' => 'Visera y gafas de censor',
    'gallina' => 'Gallina con tricornio',
    'cabra' => 'Cabra de la Legión',
];

/** Textos del carné: [etiqueta, ayuda]. Se guardan en la tabla de ajustes. */
const TEXTOS_CARNE = [
    'carne_titulo' => ['Título', ''],
    'carne_lema' => ['Lema', 'En pequeño, debajo del título.'],
    'carne_caduca' => ['Caducidad', ''],
    'carne_sello' => ['Sello', 'Corto, que va dentro de un recuadro.'],
    'carne_entrega' => ['Al entregarlo', 'Lo que dice la ventanilla encima del carné.'],
];

/** «rasgo: Cargo | frase», una por línea, como viene de fábrica. */
function lee_cargos(string $texto): array
{
    $cargos = [];
    foreach (lineas($texto) as $linea) {
        $rasgo = '';
        if (preg_match('/^([^:|]+):\s*(.+)$/u', $linea, $m) && isset(RASGOS[mb_strtolower(trim($m[1]))])) {
            [$rasgo, $linea] = [mb_strtolower(trim($m[1])), $m[2]];
        }
        [$cargo, $frase] = array_map('trim', explode('|', $linea, 2)) + [1 => ''];
        $cargos[] = ['rasgo' => $rasgo, 'cargo' => $cargo, 'frase' => $frase];
    }
    return $cargos;
}

/** Pasa los cargos y las preguntas de fábrica a sus tablas, una sola vez. */
function siembra_carne(array $ajustes): void
{
    bd()->beginTransaction();
    if (consulta("INSERT IGNORE INTO ajustes (clave, valor) VALUES ('sembrado:carne', NOW())")->rowCount()) {
        foreach (lee_cargos($ajustes['cargos']) as $c) {
            consulta('INSERT INTO cargos (rasgo, cargo, frase) VALUES (?, ?, ?)', [$c['rasgo'], $c['cargo'], $c['frase']]);
        }
        foreach (semilla()['examen'] as $p) {
            consulta('INSERT INTO preguntas (texto, opciones) VALUES (?, ?)', [$p['texto'], a_json($p['opciones'])]);
        }
    }
    bd()->commit();
}

/** Lo que necesita la ventanilla. Sin base de datos, lo de fábrica. */
function carne_publico(array $ajustes, bool $con_bd): array
{
    if ($con_bd) {
        $cargos = consulta('SELECT id, rasgo, cargo, frase FROM cargos WHERE activo = 1')->fetchAll();
        $preguntas = array_map(
            fn ($p) => ['texto' => $p['texto'], 'opciones' => json_decode($p['opciones'], true)],
            consulta('SELECT texto, opciones FROM preguntas WHERE activa = 1')->fetchAll(),
        );
    } else {
        $cargos = lee_cargos($ajustes['cargos']);
        $preguntas = semilla()['examen'];
    }
    return [
        'cargos' => $cargos,
        'preguntas' => $preguntas,
        'cuantas' => (int) $ajustes['carne_preguntas'],
        'textos' => textos_carne($ajustes),
    ];
}

function textos_carne(array $ajustes): array
{
    $textos = [];
    foreach (TEXTOS_CARNE as $clave => $_) {
        $textos[substr($clave, 6)] = $ajustes[$clave];
    }
    return $textos;
}
