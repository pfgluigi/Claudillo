<?php
defined('CLAUDILLO') || exit;
$partes = ['cargos' => 'Cargos', 'examen' => 'Examen', 'textos' => 'Textos'];
$interruptor = function (string $accion, int $id, bool $encendido) { ?>
    <form method="post" action="/admin/">
      <?= csrf() ?><input type="hidden" name="id" value="<?= $id ?>"><input type="hidden" name="accion" value="<?= $accion ?>">
      <button class="interruptor" role="switch" aria-checked="<?= $encendido ? 'true' : 'false' ?>" name="valor" value="<?= $encendido ? 0 : 1 ?>" aria-label="En uso"></button>
    </form>
<?php };
$borrar = function (string $accion, int $id, string $aviso) { ?>
    <form method="post" action="/admin/" data-confirma="<?= e($aviso) ?>">
      <?= csrf() ?><input type="hidden" name="id" value="<?= $id ?>">
      <button class="borrar" name="accion" value="<?= $accion ?>">Borrar</button>
    </form>
<?php };
?>
<div class="titular"><h1>Carné</h1><p>Se saca en <a class="enlace" href="/?carne" target="_blank">claudillo.com/?carne</a></p></div>
<nav class="tipos" aria-label="Partes del carné">
  <?php foreach ($partes as $clave => $texto): ?><a href="/admin/?p=carne&amp;v=<?= $clave ?>" <?= $clave === $parte ? 'aria-current="page"' : '' ?>><?= $texto ?></a><?php endforeach ?>
</nav>

<?php if ($parte === 'cargos'): $cargos = consulta('SELECT * FROM cargos ORDER BY rasgo, id DESC')->fetchAll(); ?>
<div class="herramientas">
  <p class="nota">Las respuestas del examen deciden el retrato, y de los cargos con ese retrato sale uno al azar.</p>
  <a class="principal-boton" href="/admin/?p=cargo">Nuevo cargo</a>
</div>
<?php if (!$cargos): ?><p class="vacio">No hay cargos. Mientras no añadas uno, todo el mundo será «Español de a pie».</p><?php endif ?>
<?php foreach (RASGOS + ['' => 'Con cualquier retrato'] as $rasgo => $retrato): $suyos = array_filter($cargos, fn ($c) => $c['rasgo'] === $rasgo); if (!$suyos) continue; ?>
<h2 class="grupo"><?= e($retrato) ?></h2>
<ul class="lista">
  <?php foreach ($suyos as $c): ?>
  <li id="c<?= $c['id'] ?>" class="<?= $c['activo'] ? '' : 'apagada' ?>">
    <?php $interruptor('cargo_activar', $c['id'], (bool) $c['activo']) ?>
    <a class="fila" href="/admin/?p=cargo&amp;id=<?= $c['id'] ?>"><span><?= e($c['cargo']) ?></span><small><?= e($c['frase']) ?></small></a>
    <?php $borrar('cargo_borrar', $c['id'], '¿Borrar este cargo? No se puede deshacer.') ?>
  </li>
  <?php endforeach ?>
</ul>
<?php endforeach ?>

<?php elseif ($parte === 'examen'): $preguntas = consulta('SELECT * FROM preguntas ORDER BY id DESC')->fetchAll(); ?>
<div class="herramientas">
  <form class="cuantas" method="post" action="/admin/">
    <?= csrf() ?>
    <label for="cuantas">Preguntas en cada examen</label>
    <input id="cuantas" type="number" name="carne_preguntas" min="1" max="6" value="<?= (int) $ajustes['carne_preguntas'] ?>" required>
    <button class="otro-boton" name="accion" value="examen_cuantas">Guardar</button>
  </form>
  <a class="principal-boton" href="/admin/?p=pregunta">Nueva pregunta</a>
</div>
<?php if (!$preguntas): ?><p class="vacio">No hay preguntas. El carné se dará sin examen y el retrato saldrá al azar.</p><?php endif ?>
<ul class="lista">
  <?php foreach ($preguntas as $p): ?>
  <li id="p<?= $p['id'] ?>" class="<?= $p['activa'] ? '' : 'apagada' ?>">
    <?php $interruptor('pregunta_activar', $p['id'], (bool) $p['activa']) ?>
    <a class="fila" href="/admin/?p=pregunta&amp;id=<?= $p['id'] ?>"><span><?= e($p['texto']) ?></span><small><?= e(implode(' / ', array_column(json_decode($p['opciones'], true), 0))) ?></small></a>
    <?php $borrar('pregunta_borrar', $p['id'], '¿Borrar esta pregunta? No se puede deshacer.') ?>
  </li>
  <?php endforeach ?>
</ul>

<?php else: ?>
<div class="editor">
  <form method="post" action="/admin/" class="formulario" id="carne-textos">
    <?= csrf() ?>
    <?php foreach (TEXTOS_CARNE as $clave => [$etiqueta, $ayuda]): ?>
      <label><?= $etiqueta ?><input name="<?= $clave ?>" maxlength="60" required value="<?= e($ajustes[$clave]) ?>"><?php if ($ayuda): ?><small><?= $ayuda ?></small><?php endif ?></label>
    <?php endforeach ?>
    <div class="botonera"><button class="principal-boton" name="accion" value="carne_textos">Guardar textos</button></div>
  </form>
  <section class="previa" aria-label="Vista previa"><h2>Así se verá</h2><div id="previa-carne" data-cargo="<?= e(a_json(['rasgo' => 'cuñado', 'cargo' => 'Cuñado de Primera Clase', 'frase' => 'Lo arregla todo en dos tardes.'])) ?>"></div></section>
</div>
<?php endif ?>
