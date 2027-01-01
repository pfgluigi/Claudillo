<?php
defined('CLAUDILLO') || exit;
$hoy_iso = hoy()->format('Y-m-d');
$lista = consulta('SELECT * FROM referendos ORDER BY ultimo = ? DESC, ultimo IS NULL, ultimo DESC, id DESC', [$hoy_iso])->fetchAll();
$guion = $_SESSION['referendos'] ?? ['tema' => '', 'propuestas' => []];
$sin_estrenar = quedan_referendos();
[$estado, , $detalle] = explode('|', $ajustes['gemini_estado_referendo'] ?? '||', 3);
?>
<div class="titular"><h1>Referéndum</h1><p>Cada día sale uno, empezando por los que nunca han salido: quedan <?= $sin_estrenar ?>. Se comparte en <a class="enlace" href="/?referendum" target="_blank">claudillo.com/?referendum</a></p></div>
<?php if (!$f['id']): ?>
<section class="bloque">
  <h2>Pedírselos a Gemini</h2>
  <?php if (empty($ajustes['gemini_clave'])): ?>
  <p class="nota">Hace falta la clave de Gemini. Ponla en <a class="enlace" href="/admin/?p=bando">Bando</a>.</p>
  <?php else: ?>
  <p class="nota">Cuando no quede ninguno por estrenar, Gemini añade otros diez él solo.<?= $sin_estrenar ? '' : ' Toca ya: lo hará con la próxima visita a la web.' ?></p>
  <?php if ($estado === 'mal' && !$sin_estrenar): ?><p class="fallo">El último intento falló: <?= e($detalle) ?> Mientras tanto se repiten los más antiguos.</p><?php endif ?>
  <form method="post" action="/admin/" class="guion-pide guion-corto">
    <?= csrf() ?>
    <label>Tema (opcional)<input name="tema" maxlength="200" value="<?= e($guion['tema']) ?>" placeholder="comida, vecinos, el verano…"></label>
    <button class="principal-boton" name="accion" value="referendo_pedir" data-espera="Escribiendo…"><?= $guion['propuestas'] ? 'Pedir otros diez' : 'Proponer diez' ?></button>
  </form>
  <?php endif ?>
  <?php if ($guion['propuestas']): ?>
  <form method="post" action="/admin/" id="propuestas">
    <?= csrf() ?>
    <ul class="propuestas propuestas-referendo">
    <?php foreach ($guion['propuestas'] as $i => $p): ?>
      <li><input type="checkbox" name="elegida[<?= $i ?>]" value="1" aria-label="Añadir la propuesta <?= $i + 1 ?>">
        <div class="campos"><input name="texto[<?= $i ?>]" maxlength="160" value="<?= e($p['texto']) ?>" aria-label="Pregunta">
          <div class="opcion"><input name="opcion_a[<?= $i ?>]" maxlength="50" value="<?= e($p['opcion_a']) ?>" aria-label="La que gana"><input name="opcion_b[<?= $i ?>]" maxlength="50" value="<?= e($p['opcion_b']) ?>" aria-label="La otra"></div></div></li>
    <?php endforeach ?>
    </ul>
    <div class="barra-fija"><button class="principal-boton" name="accion" value="referendo_elegir">Añadir los marcados</button><button class="borrar" name="accion" value="referendo_descartar" data-seguro="¿Descartar todas las propuestas?">Descartar todas</button></div>
  </form>
  <?php endif ?>
</section>
<?php endif ?>
<form method="post" action="/admin/" class="formulario ancho">
  <h2><?= $f['id'] ? 'Editar' : 'Escribir uno' ?></h2>
  <?= csrf() ?><input type="hidden" name="id" value="<?= (int) $f['id'] ?>">
  <label>Pregunta<input name="texto" maxlength="160" required value="<?= e($f['texto']) ?>" placeholder="¿Debe ser obligatoria la siesta?"></label>
  <div class="opcion" style="grid-template-columns:1fr 1fr">
    <label>Una opción<input name="opcion_a" maxlength="50" required value="<?= e($f['opcion_a']) ?>"><small>Esta gana siempre, con el 114 %.</small></label>
    <label>La otra<input name="opcion_b" maxlength="50" required value="<?= e($f['opcion_b']) ?>"></label>
  </div>
  <?php if ($fallo): ?><p class="fallo" role="alert"><?= e($fallo) ?></p><?php endif ?>
  <div class="botonera"><button class="principal-boton" name="accion" value="referendo_guardar"><?= $f['id'] ? 'Guardar' : 'Añadir' ?></button><?php if ($f['id']): ?><a href="/admin/?p=referendo">Cancelar</a><?php endif ?></div>
</form>
<ul class="lista" style="margin-top:36px">
<?php foreach ($lista as $r): $es_hoy = $r['ultimo'] === $hoy_iso; [$a, $b] = $r['ultimo'] ? votos_de($r['id'], '2000-01-01', $hoy_iso) : [0, 0]; ?>
  <li id="f<?= $r['id'] ?>" class="<?= $r['activo'] ? '' : 'apagada' ?>">
    <form method="post" action="/admin/"><?= csrf() ?><input type="hidden" name="id" value="<?= $r['id'] ?>"><input type="hidden" name="accion" value="referendo_activar"><button class="interruptor" role="switch" aria-checked="<?= $r['activo'] ? 'true' : 'false' ?>" name="valor" value="<?= $r['activo'] ? 0 : 1 ?>" aria-label="En uso"></button></form>
    <a class="fila" href="/admin/?p=referendo&amp;id=<?= $r['id'] ?>"><span><?= e($r['texto']) ?></span>
      <small><?= $es_hoy ? '<b>El de hoy.</b> ' : ($r['ultimo'] ? 'Salió el ' . fecha_larga(new DateTimeImmutable($r['ultimo'])) . '. ' : 'Sin estrenar. ') ?><?= $r['origen'] === 'gemini' ? 'De Gemini. ' : '' ?><?= e($r['opcion_a']) ?><?= $a + $b ? ": $a" : '' ?> / <?= e($r['opcion_b']) ?><?= $a + $b ? ": $b" : '' ?></small></a>
    <?php if (!$es_hoy): ?><form method="post" action="/admin/"><?= csrf() ?><input type="hidden" name="id" value="<?= $r['id'] ?>"><button class="probar" name="accion" value="referendo_hoy">Poner hoy</button></form><?php endif ?>
    <form method="post" action="/admin/" data-confirma="¿Borrar este referéndum? No se puede deshacer."><?= csrf() ?><input type="hidden" name="id" value="<?= $r['id'] ?>"><button class="borrar" name="accion" value="referendo_borrar">Borrar</button></form>
  </li>
<?php endforeach ?>
</ul>
