<?php
defined('CLAUDILLO') || exit;

/* Los cromos. El álbum vive en el navegador de cada uno: aquí no se guarda nada de nadie.
   El servidor reparte los sobres y firma el álbum entero, la «cartilla». Así no se puede
   inventar un cromo, y el día que haya cuentas se podrán traer los álbumes sin perder nada.
   Lo que toca en un sobre depende solo del álbum, del día y del motivo: pedirlo dos veces da lo mismo. */

const CROMOS_ACABADOS = ['normal', 'holo', 'full', 'nodo', 'censurada', 'oro'];
// En tanto por ciento. La cuarta carta es de una subserie; la quinta, la buena
const CROMOS_CUARTA = ['instantanea' => 26, 'parte' => 26, 'expediente' => 16, 'esquela' => 12, 'artista' => 10, 'chocolate' => 10];
const CROMOS_QUINTA = ['normal' => 40, 'holo' => 20, 'full' => 10, 'cartel' => 9, 'nodo' => 6, 'firmada' => 5, 'reliquia' => 5, 'censurada' => 3, 'oro' => 1.5, 'desplegable' => 0.5];
const CROMOS_BIENVENIDA = 3;
const CROMOS_AGUANTA = 3; // días que un sobre espera sin abrir
const CROMOS_RACHA = 7;
const CROMOS_CAMBIO = 5;

/** Algo que no se puede hacer, con el motivo listo para enseñarlo. */
class CromosNo extends RuntimeException
{
}

/** datos/cromos.json, que saca herramientas/cromos.js de los propios dibujos. */
function cromos_catalogo(): array
{
    static $c = null;
    return $c ??= json_decode((string) file_get_contents(RAIZ . '/datos/cromos.json'), true, 16, JSON_THROW_ON_ERROR);
}

/** Días desde 1970, en hora de España. */
function cromos_hoy(): int
{
    return intdiv((int) (new DateTimeImmutable(hoy()->format('Y-m-d'), new DateTimeZone('UTC')))->format('U'), 86400);
}

/** Las series cuyos sobres ya se pueden abrir. */
function cromos_fuera(): array
{
    return array_filter(cromos_catalogo()['series'], fn ($s) => $s['dia'] <= cromos_hoy());
}

/** Una serie que ya haya salido, por su puesto: 0 es la primera. */
function cromos_serie(int $cual): array
{
    return cromos_fuera()[$cual] ?? throw new CromosNo('Esa serie todavía no ha salido.');
}

/* ---------- La firma ---------- */
function cromos_llave(): string
{
    static $llave = null;
    if ($llave === null) {
        $lee = fn () => consulta("SELECT valor FROM ajustes WHERE clave = 'cromos_llave'")->fetchColumn();
        if (!$lee()) {
            consulta("INSERT IGNORE INTO ajustes (clave, valor) VALUES ('cromos_llave', ?)", [bin2hex(random_bytes(32))]);
        }
        $llave = (string) $lee();
    }
    return $llave;
}

function b64url(string $crudo): string
{
    return rtrim(strtr(base64_encode($crudo), '+/', '-_'), '=');
}

function cromos_firma(array $album): string
{
    $cuerpo = b64url(gzdeflate(a_json($album), 9));
    return $cuerpo . '.' . b64url(substr(hash_hmac('sha256', "album|$cuerpo", cromos_llave(), true), 0, 16));
}

/** El álbum de una cartilla, o null si no la hemos firmado nosotros. */
function cromos_lee(string $cartilla): ?array
{
    [$cuerpo, $firma] = explode('.', $cartilla, 2) + ['', ''];
    if (!hash_equals(b64url(substr(hash_hmac('sha256', "album|$cuerpo", cromos_llave(), true), 0, 16)), $firma)) {
        return null;
    }
    return json_decode((string) gzinflate((string) base64_decode(strtr($cuerpo, '-_', '+/'), true), 200000), true);
}

/* ---------- El azar, siempre el mismo para la misma semilla ---------- */
final class CromosAzar
{
    private string $resto = '';
    private int $vuelta = 0;

    public function __construct(private readonly string $semilla)
    {
    }

    /** De 0 a 1, sin llegar a 1. */
    public function num(): float
    {
        if ($this->resto === '') {
            $this->resto = hash_hmac('sha256', "sobre|$this->semilla|" . $this->vuelta++, cromos_llave(), true);
        }
        $n = unpack('N', $this->resto)[1];
        $this->resto = substr($this->resto, 4);
        return $n / 4294967296;
    }

    public function elige(array $lista): mixed
    {
        return $lista[(int) ($this->num() * count($lista))];
    }

    /** Una de las claves, según su peso. */
    public function pesa(array $pesos): string
    {
        $n = $this->num() * array_sum($pesos);
        foreach ($pesos as $clave => $peso) {
            if (($n -= $peso) < 0) {
                break;
            }
        }
        return (string) $clave;
    }
}

/** Lo que no tiene una serie no puede tocar en sus sobres: por ejemplo, el desplegable. */
function cromos_pesos(array $pesos, array $sub): array
{
    return array_filter($pesos, fn ($k) => isset($sub[$k]) || in_array($k, CROMOS_ACABADOS, true), ARRAY_FILTER_USE_KEY);
}

/** Las cinco cartas: tres de base, una subserie y la buena. Cada una es [número, acabado]. */
function cromos_sobre(string $id, string $motivo, int $dia, array $de): array
{
    ['serie' => $serie, 'sub' => $sub] = $de;
    $azar = new CromosAzar("$id|$motivo|$dia");
    $cartas = [];
    while (count($cartas) < 3) {
        $c = (string) $azar->elige($serie[$azar->pesa(['comun' => 88, 'poco' => 12])]);
        $cartas[$c] = [$c, 'normal'];
    }
    $cartas = array_values($cartas);
    $cartas[] = [$azar->elige($sub[$azar->pesa(cromos_pesos(CROMOS_CUARTA, $sub))]), 'unica'];
    // El primero de bienvenida y el de la racha llevan holográfica segura
    $que = in_array($motivo, ['b1', 's'], true) ? 'holo' : $azar->pesa(cromos_pesos(CROMOS_QUINTA, $sub));
    $cartas[] = match (true) {
        isset($sub[$que]) => [$azar->elige($sub[$que]), 'unica'],
        $que === 'normal' => [(string) $azar->elige($serie['rara']), 'normal'],
        default => [(string) $azar->elige($serie[$azar->pesa(['rara' => 25, 'poco' => 35, 'comun' => 40])]), $que],
    };
    return $cartas;
}

/* ---------- El álbum ----------
   i: nombre al azar · a: día en que empezó · c: cuántos tiene de cada uno, por acabados · b: sobres de bienvenida abiertos
   h: sobres de estos días ya abiertos · r: [días seguidos, último] · w: sobres de racha por abrir
   m: [votos, último día] y [bandos, último día] · k: sobres por compartir · n: sobres · t: cambios · v: versión */
function cromos_nuevo(): array
{
    return ['i' => b64url(random_bytes(9)), 'a' => cromos_hoy(), 'v' => 0, 'b' => 0, 'h' => [], 'r' => [0, 0], 'w' => [], 'm' => [[0, 0], [0, 0]], 'k' => 0, 'n' => 0, 't' => 0, 'c' => []];
}

/** Pega una carta. Devuelve si es nueva. */
function cromos_pega(array &$album, string $n, string $acabado): bool
{
    $i = $acabado === 'unica' ? 0 : array_search($acabado, CROMOS_ACABADOS, true);
    $tiene = $album['c'][$n] ?? [];
    for ($j = count($tiene); $j <= $i; $j++) {
        $tiene[$j] = 0;
    }
    $nueva = $tiene[$i]++ === 0;
    $album['c'][$n] = $tiene;
    return $nueva;
}

/** Abre un sobre. Devuelve [carta, acabado, si es nueva] cinco veces. */
function cromos_abre(array &$album, string $motivo, int $dia, int $cual = 0): array
{
    $serie = cromos_serie($cual);
    $hoy = cromos_hoy();
    if ($motivo === 'b') {
        $album['b'] < CROMOS_BIENVENIDA || throw new CromosNo('Ya ha abierto los sobres de bienvenida.');
        $motivo = 'b' . ++$album['b'];
        $dia = $album['a'];
    } elseif ($motivo === 's') {
        in_array($dia, $album['w'], true) || throw new CromosNo('Ese sobre no le corresponde.');
        $album['w'] = array_values(array_diff($album['w'], [$dia]));
    } elseif ($motivo === 'd' || $motivo === 'c') {
        if ($dia > $hoy || $dia <= $hoy - CROMOS_AGUANTA || $dia < $album['a']) {
            throw new CromosNo('Ese sobre ha caducado.');
        }
        !in_array($motivo . $dia, $album['h'], true) || throw new CromosNo('Ese sobre ya está abierto.');
        $album['h'] = array_values(array_filter($album['h'], fn ($h) => (int) substr($h, 1) > $hoy - CROMOS_AGUANTA));
        $album['h'][] = $motivo . $dia;
        if ($motivo === 'c') {
            $album['k']++;
        } elseif ($dia > $album['r'][1]) {
            $album['r'] = [$dia === $album['r'][1] + 1 ? $album['r'][0] + 1 : 1, $dia];
            if ($album['r'][0] % CROMOS_RACHA === 0) {
                $album['w'][] = $dia;
            }
        }
    } else {
        throw new CromosNo('Ese sobre no existe.');
    }
    $album['n']++;
    $cartas = cromos_sobre($album['i'], $motivo, $dia, $serie);
    foreach ($cartas as &$carta) {
        $carta[] = cromos_pega($album, ...$carta);
    }
    return $cartas;
}

/** Votos y bandos de estos días, para los retos. Uno por día como mucho. */
function cromos_apunta(array &$album, array $votos, array $bandos): void
{
    $hoy = cromos_hoy();
    foreach ([$votos, $bandos] as $i => $dias) {
        $dias = array_unique(array_filter($dias, 'is_int'));
        sort($dias);
        foreach ($dias as $d) {
            if ($d <= $hoy && $d > $hoy - CROMOS_AGUANTA && $d > $album['m'][$i][1]) {
                $album['m'][$i] = [$album['m'][$i][0] + 1, $d];
            }
        }
    }
}

/** Las repetidas, de la menos a la más valiosa: [carta, acabado, cuántas sobran]. */
function cromos_repetidas(array $album): array
{
    $sobran = [];
    $valiosas = ['cartel', 'firmada', 'reliquia', 'desplegable'];
    $gordas = array_merge(...array_map(fn ($s) => array_merge(...array_values(array_intersect_key($s['sub'], array_flip($valiosas)))), cromos_catalogo()['series']));
    foreach ($album['c'] as $n => $tiene) {
        foreach ($tiene as $i => $cuantas) {
            if ($cuantas > 1) {
                $serie = is_int($n) || ctype_digit((string) $n);
                $sobran[] = [(string) $n, $serie ? CROMOS_ACABADOS[$i] : 'unica', $cuantas - 1, $serie ? $i * 2 : (in_array($n, $gordas, true) ? 7 : 1)];
            }
        }
    }
    usort($sobran, fn ($a, $b) => [$a[3], -$a[2], $a[0]] <=> [$b[3], -$b[2], $b[0]]);
    return array_map(fn ($s) => array_slice($s, 0, 3), $sobran);
}

/** Los números de una serie, sin secretos ni premio. */
function cromos_de_serie(array $s): array
{
    return array_map('strval', array_merge(...array_values($s['serie']), ...array_values($s['sub'])));
}

/** El estraperlo: cinco repetidas, de la serie que sean, por una que falte de la que se pida. Los secretos no entran. */
function cromos_cambia(array &$album, int $cual = 0): array
{
    $serie = cromos_serie($cual);
    $sobran = cromos_repetidas($album);
    array_sum(array_column($sobran, 2)) >= CROMOS_CAMBIO || throw new CromosNo('Hacen falta cinco repetidas.');
    $faltan = array_values(array_filter(cromos_de_serie($serie), fn ($n) => !isset($album['c'][$n])));
    $faltan || throw new CromosNo('De esa serie ya los tiene todos. No sabemos qué más darle.');
    $quedan = CROMOS_CAMBIO;
    foreach ($sobran as [$n, $acabado, $cuantas]) {
        $quita = min($quedan, $cuantas);
        $album['c'][$n][$acabado === 'unica' ? 0 : array_search($acabado, CROMOS_ACABADOS, true)] -= $quita;
        if (!($quedan -= $quita)) {
            break;
        }
    }
    $n = (new CromosAzar("{$album['i']}|cambio|{$album['t']}"))->elige($faltan);
    $album['t']++;
    $acabado = ctype_digit($n) ? 'normal' : 'unica';
    cromos_pega($album, $n, $acabado);
    return [[$n, $acabado, true]];
}

/** Los secretos se ganan con un reto: [número, qué hay que hacer, lo que lleva, lo que hace falta]. */
function cromos_retos(array $album): array
{
    $tiene = fn (array $cuales) => count(array_filter($cuales, fn ($n) => isset($album['c'][$n])));
    $censuradas = count(array_filter($album['c'], fn ($t) => ($t[4] ?? 0) > 0));
    $cabras = cromos_catalogo()['cabras'];
    $playa = cromos_catalogo()['playa'];
    return [
        [181, 'Vote en treinta referéndums', min(30, $album['m'][0][0]), 30],
        [182, 'Consiga un cromo censurado', min(1, $censuradas), 1],
        [183, 'Lea quince bandos del día', min(15, $album['m'][1][0]), 15],
        [184, 'Reúna los seis cromos de la playa', $tiene($playa), count($playa)],
        [185, 'Abra veinte sobres por compartir', min(20, $album['k']), 20],
        [186, 'Reúna las cinco cabras de la serie', $tiene($cabras), count($cabras)],
    ];
}

function cromos_reto(array &$album, int $n): array
{
    foreach (cromos_retos($album) as [$cual, , $lleva, $hacen_falta]) {
        if ($cual === $n) {
            array_filter(cromos_fuera(), fn ($s) => in_array($n, $s['secretas'], true)) || throw new CromosNo('Ese secreto es de una serie que todavía no ha salido.');
            !isset($album['c'][$n]) || throw new CromosNo('Ese secreto ya lo tiene.');
            $lleva >= $hacen_falta || throw new CromosNo('Todavía no se lo ha ganado.');
            cromos_pega($album, (string) $n, 'normal');
            return [[(string) $n, 'normal', true]];
        }
    }
    throw new CromosNo('Ese secreto es tan secreto que no existe.');
}

/** El premio de una serie, para quien tiene todos los suyos. */
function cromos_premio(array &$album, int $cual): array
{
    $serie = cromos_serie($cual);
    !isset($album['c'][$serie['premio']]) || throw new CromosNo('Ese premio ya lo tiene.');
    array_diff(cromos_de_serie($serie), array_map('strval', array_keys($album['c']))) && throw new CromosNo('Todavía le faltan cromos de esa serie.');
    cromos_pega($album, $serie['premio'], 'unica');
    return [[$serie['premio'], 'unica', true]];
}

/** El nombre de un cromo, o null si no existe. Los secretos no se destripan. */
function cromo_publico(mixed $n, mixed $acabado): ?array
{
    $nombre = is_string($n) ? cromos_catalogo()['nombres'][$n] ?? null : null;
    if ($nombre === null) {
        return null;
    }
    $acabado = ctype_digit($n) && in_array($acabado, CROMOS_ACABADOS, true) ? $acabado : (ctype_digit($n) ? 'normal' : 'unica');
    return ['n' => $n, 'nombre' => $nombre, 'acabado' => $acabado];
}
