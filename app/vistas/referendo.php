<?php
defined('CLAUDILLO') || exit;
$hoy_iso = hoy()->format('Y-m-d');
$lista = consulta('SELECT * FROM referendos ORDER BY ultimo = ? DESC, ultimo IS NULL, ultimo DESC, id DESC', [$hoy_iso])->fetchAll();
?>
<div class="titular"><h1>Referéndum</h1><p>Cada día sale uno, empezando por los que nunca han salido. Se comparte en <a class="enlace" href="/?referendum" target="_blank">claudillo.com/?referendum</a></p></div>
<form method="post" action="/admin/" class="formulario ancho">
  <h2><?= $f['id'] ? 'Editar' : 'Añadir uno' ?></h2>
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
      <small><?= $es_hoy ? '<b>El de hoy.</b> ' : ($r['ultimo'] ? 'Salió el ' . fecha_larga(new DateTimeImmutable($r['ultimo'])) . '. ' : 'Sin estrenar. ') ?><?= e($r['opcion_a']) ?><?= $a + $b ? ": $a" : '' ?> / <?= e($r['opcion_b']) ?><?= $a + $b ? ": $b" : '' ?></small></a>
    <?php if (!$es_hoy): ?><form method="post" action="/admin/"><?= csrf() ?><input type="hidden" name="id" value="<?= $r['id'] ?>"><button class="probar" name="accion" value="referendo_hoy">Poner hoy</button></form><?php endif ?>
    <form method="post" action="/admin/" data-confirma="¿Borrar este referéndum? No se puede deshacer."><?= csrf() ?><input type="hidden" name="id" value="<?= $r['id'] ?>"><button class="borrar" name="accion" value="referendo_borrar">Borrar</button></form>
  </li>
<?php endforeach ?>
</ul>
