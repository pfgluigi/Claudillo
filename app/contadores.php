<?php
defined('CLAUDILLO') || exit;

/* Estadísticas anónimas: solo cuántas veces pasa cada cosa al día.
   No se guarda quién, ni desde dónde, ni lo que escribe. */

/** Qué se cuenta y en qué tabla tiene que existir su número, si lo lleva. */
const SE_CUENTA = [
    'visita' => ['portada', 'respuesta', 'carne', 'cromos'],
    'pregunta' => [''],
    'sale' => 'respuestas',
    'abre' => 'respuestas',
    'comparte' => 'respuestas',
    'bien' => 'respuestas',
    'mal' => 'respuestas',
    'tema' => 'claves',
    'carne' => 'cargos',
    'carne_comparte' => 'cargos',
    'bando' => [''],
    'bando_comparte' => [''],
    'denuncia' => [''],
    'voto' => 'voto',
    'voto_comparte' => [''],
    'sobre' => ['bienvenida', 'diario', 'compartir', 'racha'],
    'cambio' => [''],
    'secreto' => [''],
    'completa' => [''],
    'cuenta' => ['abre', 'borra'],
    'cromo_comparte' => [''],
];

/** Suma uno. Lo que no exista de verdad no se apunta, para que nadie llene la tabla de basura. */
function apunta(string $que, string $clave): void
{
    $regla = SE_CUENTA[$que] ?? null;
    if ($regla === null || mb_strlen($clave) > 80) {
        return;
    }
    $vale = match (true) {
        is_array($regla) => in_array($clave, $regla, true),
        $regla === 'claves' => $clave !== '' && consulta("SELECT 1 FROM respuestas WHERE INSTR(CONCAT(', ', claves, ','), ?) > 0 LIMIT 1", [", $clave,"])->fetchColumn(),
        // Solo en el referéndum de hoy
        $regla === 'voto' => preg_match('/^(\d+)-[01]$/', $clave, $m) && consulta('SELECT 1 FROM referendos WHERE id = ? AND ultimo = ?', [$m[1], hoy()->format('Y-m-d')])->fetchColumn(),
        default => ctype_digit($clave) && consulta("SELECT 1 FROM $regla WHERE id = ?", [$clave])->fetchColumn(),
    };
    if ($vale) {
        consulta('INSERT INTO contadores (dia, que, clave, total) VALUES (?, ?, ?, 1) ON DUPLICATE KEY UPDATE total = total + 1', [hoy()->format('Y-m-d'), $que, $clave]);
    }
}

/** Totales por tipo entre dos días, los dos incluidos. */
function totales(DateTimeImmutable $desde, DateTimeImmutable $hasta): array
{
    return consulta('SELECT que, SUM(total) FROM contadores WHERE dia BETWEEN ? AND ? GROUP BY que', [$desde->format('Y-m-d'), $hasta->format('Y-m-d')])->fetchAll(PDO::FETCH_KEY_PAIR);
}

/** De un tipo, cuánto hubo cada día, con ceros donde no hubo nada. */
function por_dia(string $que, DateTimeImmutable $desde, DateTimeImmutable $hasta): array
{
    $hay = consulta('SELECT dia, SUM(total) FROM contadores WHERE que = ? AND dia BETWEEN ? AND ? GROUP BY dia', [$que, $desde->format('Y-m-d'), $hasta->format('Y-m-d')])->fetchAll(PDO::FETCH_KEY_PAIR);
    $dias = [];
    for ($d = $desde; $d <= $hasta; $d = $d->modify('+1 day')) {
        $dias[$d->format('Y-m-d')] = (int) ($hay[$d->format('Y-m-d')] ?? 0);
    }
    return $dias;
}
