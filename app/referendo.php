<?php
defined('CLAUDILLO') || exit;

/* El referéndum del día. Sale cada vez el que lleve más tiempo sin salir. */

function referendos_de_fabrica(): array
{
    return json_decode((string) file_get_contents(RAIZ . '/datos/referendos.json'), true, 32, JSON_THROW_ON_ERROR);
}

function siembra_referendos(): void
{
    bd()->beginTransaction();
    if (consulta("INSERT IGNORE INTO ajustes (clave, valor) VALUES ('sembrado:referendos', NOW())")->rowCount()) {
        foreach (referendos_de_fabrica() as [$texto, $a, $b]) {
            consulta('INSERT INTO referendos (texto, opcion_a, opcion_b) VALUES (?, ?, ?)', [$texto, $a, $b]);
        }
    }
    bd()->commit();
}

/** El de hoy con los votos que lleva, o null si no hay ninguno encendido. */
function referendo_de_hoy(): ?array
{
    $hoy = hoy()->format('Y-m-d');
    $busca = fn () => consulta('SELECT id, texto, opcion_a, opcion_b FROM referendos WHERE ultimo = ? AND activo = 1 ORDER BY id LIMIT 1', [$hoy])->fetch();
    if (!$r = $busca()) {
        // La primera visita del día elige; las que lleguen a la vez, esperan y ven el mismo
        consulta("SELECT GET_LOCK('claudillo-referendo', 3)");
        if (!$r = $busca()) {
            $id = consulta('SELECT id FROM referendos WHERE activo = 1 ORDER BY ultimo IS NOT NULL, ultimo, RAND() LIMIT 1')->fetchColumn();
            if ($id) {
                consulta('UPDATE referendos SET ultimo = ? WHERE id = ?', [$hoy, $id]);
                $r = $busca();
            }
        }
        consulta("SELECT RELEASE_LOCK('claudillo-referendo')");
    }
    return $r ? referendo_publico($r, votos_de($r['id'], $hoy, $hoy)) : null;
}

function referendo_publico(array $r, array $votos): array
{
    return ['id' => (int) $r['id'], 'texto' => $r['texto'], 'opciones' => [$r['opcion_a'], $r['opcion_b']], 'votos' => $votos];
}

function votos_de(int $id, string $desde, string $hasta): array
{
    $hay = consulta("SELECT clave, SUM(total) FROM contadores WHERE que = 'voto' AND clave IN (?, ?) AND dia BETWEEN ? AND ? GROUP BY clave", ["$id-0", "$id-1", $desde, $hasta])->fetchAll(PDO::FETCH_KEY_PAIR);
    return [(int) ($hay["$id-0"] ?? 0), (int) ($hay["$id-1"] ?? 0)];
}

/** Cuántos encendidos no han salido nunca. */
function quedan_referendos(): int
{
    return (int) consulta('SELECT COUNT(*) FROM referendos WHERE activo = 1 AND ultimo IS NULL')->fetchColumn();
}

/** Añade los de Gemini que pasen el control: estos salen sin que los haya visto nadie. */
function repone_referendos(array $propuestas): void
{
    $buenos = array_filter($propuestas, fn ($f) => !preg_match(GEMINI_VETO, implode(' ', $f)) && contesta_a_lo_que_pregunta($f));
    if (!$buenos) {
        throw new GeminiFallo('Ninguna de las preguntas de Gemini pasaba el control.');
    }
    foreach ($buenos as $f) {
        consulta("INSERT INTO referendos (texto, opcion_a, opcion_b, origen) VALUES (?, ?, ?, 'gemini')", [$f['texto'], $f['opcion_a'], $f['opcion_b']]);
    }
}

/**
 * En «¿A o B?», cada opción tiene que nombrar algo de la pregunta, y las dos no pueden ser la misma.
 * «¿Aire acondicionado o ventana abierta?» con «Abanico» y «Rebeca» no pasa.
 */
function contesta_a_lo_que_pregunta(array $f): bool
{
    $palabras = function (string $t): array {
        $t = strtr(mb_strtolower($t), ['á' => 'a', 'é' => 'e', 'í' => 'i', 'ó' => 'o', 'ú' => 'u', 'ü' => 'u']);
        // Sin la s final, para que valgan los plurales
        return array_map(fn ($p) => rtrim($p, 's'), array_filter(preg_split('/[^a-zñ]+/u', $t), fn ($p) => mb_strlen($p) > 2 && !in_array($p, ['con', 'sin', 'para', 'por', 'que', 'los', 'las', 'del', 'una', 'uno'], true)));
    };
    if (mb_strtolower($f['opcion_a']) === mb_strtolower($f['opcion_b'])) {
        return false;
    }
    if (!preg_match('/\s[oóu]\s/u', $f['texto'])) {
        return true;
    }
    $pregunta = $palabras($f['texto']);
    $sin = preg_match('/\b(con|sin)\b.*\s[oóu]\s.*\b(con|sin)\b/iu', $f['texto']);
    foreach ([$f['opcion_a'], $f['opcion_b']] as $opcion) {
        if (!array_intersect($palabras($opcion), $pregunta) && !($sin && preg_match('/^(con|sin)\b/iu', $opcion))) {
            return false;
        }
    }
    return true;
}
