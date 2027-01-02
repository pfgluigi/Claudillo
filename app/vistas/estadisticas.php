<?php
defined('CLAUDILLO') || exit;
const PERIODOS = [7 => '7 días', 30 => '30 días', 90 => '90 días', 365 => 'Un año'];
$n = isset(PERIODOS[$periodo]) ? $periodo : 30;
$hasta = hoy();
$desde = $hasta->modify('-' . ($n - 1) . ' days');
$ahora = totales($desde, $hasta);
$antes = totales($desde->modify("-$n days"), $desde->modify('-1 day'));
$dias = por_dia('pregunta', $desde, $hasta);
$rango = [$desde->format('Y-m-d'), $hasta->format('Y-m-d')];
$num = fn ($v) => number_format((int) $v, 0, ',', '.');
$dia = fn (string $d) => (int) substr($d, 8) . ' ' . ['', 'ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][(int) substr($d, 5, 2)];

$cifras = [
    ['Preguntas', $ahora['pregunta'] ?? 0, $antes['pregunta'] ?? 0],
    ['Visitas', $ahora['visita'] ?? 0, $antes['visita'] ?? 0],
    ['Respuestas compartidas', $ahora['comparte'] ?? 0, $antes['comparte'] ?? 0],
    ['Carnés expedidos', $ahora['carne'] ?? 0, $antes['carne'] ?? 0],
    ['Bandos leídos', $ahora['bando'] ?? 0, $antes['bando'] ?? 0],
    ['Votos', $ahora['voto'] ?? 0, $antes['voto'] ?? 0],
    ['Sobres abiertos', $ahora['sobre'] ?? 0, $antes['sobre'] ?? 0],
    ['Cromos compartidos', $ahora['cromo_comparte'] ?? 0, $antes['cromo_comparte'] ?? 0],
];

// Respuestas con sus cuentas, de más a menos según $orden
$respuestas = fn (string $orden, string $condicion) => consulta(
    "SELECT * FROM (SELECT r.id, r.contenido, r.activa,
        SUM(IF(c.que = 'sale', c.total, 0)) sale, SUM(IF(c.que = 'comparte', c.total, 0)) comparte, SUM(IF(c.que = 'abre', c.total, 0)) abre,
        SUM(IF(c.que = 'bien', c.total, 0)) bien, SUM(IF(c.que = 'mal', c.total, 0)) mal
    FROM contadores c JOIN respuestas r ON r.id = CAST(c.clave AS UNSIGNED)
    WHERE c.que IN ('sale', 'comparte', 'abre', 'bien', 'mal') AND c.dia BETWEEN ? AND ?
    GROUP BY r.id, r.contenido, r.activa) t WHERE $condicion ORDER BY $orden LIMIT 10",
    $rango,
)->fetchAll();
$mejores = $respuestas('comparte + bien DESC, abre DESC, sale DESC', 'comparte + bien > 0');
$peores = $respuestas('mal DESC, sale DESC', 'mal > 0');
$temas = consulta("SELECT clave nombre, SUM(total) total FROM contadores WHERE que = 'tema' AND dia BETWEEN ? AND ? GROUP BY clave ORDER BY total DESC, clave LIMIT 15", $rango)->fetchAll();
$cargos = consulta("SELECT g.cargo nombre, SUM(c.total) total FROM contadores c JOIN cargos g ON g.id = CAST(c.clave AS UNSIGNED) WHERE c.que = 'carne' AND c.dia BETWEEN ? AND ? GROUP BY g.id, g.cargo ORDER BY total DESC, g.cargo LIMIT 15", $rango)->fetchAll();

// Tope del eje: un número redondo por encima del máximo
$max = max(max($dias), 4);
$orden_de = 10 ** floor(log10($max / 2));
foreach ([1, 2, 3, 4, 5, 6, 8, 10] as $redondo) {
    $paso = $redondo * $orden_de;
    if ($paso * 2 >= $max) {
        break;
    }
}
$tope = $paso * 2;

$barras = function (array $filas, string $vacio, bool $con_guion = false) use ($num): void {
    if (!$filas) {
        echo '<p class="vacio">' . e($vacio) . '</p>';
        return;
    }
    $mayor = (int) $filas[0]['total'];
    echo '<table class="barras"><tbody>';
    foreach ($filas as $f) {
        printf('<tr><th scope="row">%s</th><td><i style="width:%.1f%%"></i><span>%s</span></td></tr>', $con_guion ? '<a href="/admin/?p=guionista&amp;tema=' . rawurlencode($f['nombre']) . '" title="Escribir más sobre esto">' . e($f['nombre']) . '</a>' : e($f['nombre']), $f['total'] / $mayor * 78, $num($f['total']));
    }
    echo '</tbody></table>';
};
$tabla = function (array $filas, array $columnas) use ($num): void {
    echo '<div class="tabla-datos"><table><thead><tr><th>Respuesta</th>';
    foreach ($columnas as $titulo) {
        echo '<th class="num">' . $titulo . '</th>';
    }
    echo '</tr></thead><tbody>';
    foreach ($filas as $f) {
        echo '<tr><th scope="row"><a href="/admin/?p=respuesta&amp;id=' . $f['id'] . '">' . e(resumen(json_decode($f['contenido'], true))) . '</a>' . ($f['activa'] ? '' : ' <small>Apagada</small>') . '</th>';
        foreach ($columnas as $c => $_) {
            echo '<td class="num">' . $num($f[$c]) . '</td>';
        }
        echo '</tr>';
    }
    echo '</tbody></table></div>';
};
?>
<div class="titular">
  <h1>Estadísticas</h1>
  <p>Solo se cuenta cuántas veces pasa cada cosa, no quién la hace ni qué escribe. Tus visitas desde este navegador no cuentan.</p>
</div>

<nav class="tipos" aria-label="Periodo">
  <?php foreach (PERIODOS as $d => $texto): ?><a href="/admin/?p=estadisticas&amp;dias=<?= $d ?>" <?= $d === $n ? 'aria-current="page"' : '' ?>><?= $texto ?></a><?php endforeach ?>
</nav>

<dl class="cifras">
  <?php foreach ($cifras as [$nombre_cifra, $valor, $previo]): ?>
    <div><dt><?= $nombre_cifra ?></dt><dd><?= $num($valor) ?></dd>
      <?php if ($previo): ?><dd class="previo"><?= $num($previo) ?> en el periodo anterior</dd><?php endif ?></div>
  <?php endforeach ?>
</dl>

<section class="bloque">
  <h2>Preguntas por día</h2>
  <?php if (!array_sum($dias)): ?>
    <p class="vacio">Todavía no hay preguntas en este periodo. Se empieza a contar desde que se instaló esta sección.</p>
  <?php else: ?>
  <div class="grafico" style="--dias:<?= $n ?>">
    <div class="eje" aria-hidden="true"><span><?= $num($tope) ?></span><span><?= $num($paso) ?></span><span>0</span></div>
    <div class="lienzo" id="lienzo" role="img" aria-label="Preguntas por día. Los datos están en la tabla de debajo.">
      <?php foreach ($dias as $d => $v): ?><div class="dia" data-valor="<?= $num($v) ?>" data-dia="<?= $dia($d) ?>"><i style="height:<?= round($v / $tope * 100, 2) ?>%"></i></div><?php endforeach ?>
      <div class="globo" id="globo" hidden><b></b><span></span></div>
    </div>
    <div class="fechas" aria-hidden="true"><span><?= $dia($rango[0]) ?></span><span><?= $dia($desde->modify('+' . intdiv($n, 2) . ' days')->format('Y-m-d')) ?></span><span><?= $dia($rango[1]) ?></span></div>
  </div>
  <details class="chuleta"><summary>Ver los datos en una tabla</summary>
    <table class="dias"><thead><tr><th>Día</th><th class="num">Preguntas</th></tr></thead><tbody>
    <?php foreach (array_reverse($dias, true) as $d => $v): if ($v): ?><tr><th scope="row"><?= $dia($d) ?></th><td class="num"><?= $num($v) ?></td></tr><?php endif; endforeach ?>
    </tbody></table></details>
  <?php endif ?>
</section>

<section class="bloque">
  <h2>Las que más se mueven</h2>
  <?php $mejores ? $tabla($mejores, ['comparte' => 'Compartida', 'bien' => 'Pulgar arriba', 'abre' => 'Abierta por enlace', 'sale' => 'Ha salido']) : print '<p class="vacio">Nadie ha compartido ni aplaudido ninguna en este periodo.</p>' ?>
</section>

<section class="bloque">
  <h2>Las que menos gustan</h2>
  <?php $peores ? $tabla($peores, ['mal' => 'Pulgar abajo', 'bien' => 'Pulgar arriba', 'sale' => 'Ha salido']) : print '<p class="vacio">Ningún pulgar abajo. En el chat la queja se registra como elogio, pero aquí sale la verdad.</p>' ?>
</section>

<div class="editor">
  <section>
    <h2>De qué preguntan</h2>
    <p class="nota">Palabras clave que ha escrito la gente. Pulsa una para que Gemini proponga más respuestas.</p>
    <?php $barras($temas, 'Nadie ha escrito ninguna palabra clave todavía.', true) ?>
  </section>
  <section>
    <h2>Cargos repartidos</h2>
    <p class="nota"><?= $num($ahora['carne_comparte'] ?? 0) ?> de <?= $num($ahora['carne'] ?? 0) ?> carnés se han compartido. Denuncias a otros: <?= $num($ahora['denuncia'] ?? 0) ?>.</p>
    <?php $barras($cargos, 'Todavía no se ha expedido ningún carné.') ?>
  </section>
</div>
