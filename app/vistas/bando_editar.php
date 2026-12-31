<?php defined('CLAUDILLO') || exit ?>
<div class="titular"><h1><?= $b['dia'] === '' ? 'Nuevo día señalado' : 'Editar bando' ?></h1>
  <p><?= strlen($b['dia']) === 10 ? 'Solo para el ' . fecha_larga(new DateTimeImmutable($b['dia']), true) . '.' : 'Sale todos los años en su fecha.' ?></p></div>
<div class="editor">
  <form method="post" action="/admin/" class="formulario" id="bando-editor">
    <?= csrf() ?><input type="hidden" name="dia" value="<?= e($b['dia']) ?>">
    <?php if ($b['dia'] === ''): ?>
      <div class="opcion"><label>Día<input type="number" name="num" min="1" max="31" required value="<?= e(campo('num')) ?>"></label>
      <label>Mes<select name="mes"><?php foreach (MESES as $i => $m): if ($i): ?><option value="<?= $i ?>" <?= (int) campo('mes') === $i ? 'selected' : '' ?>><?= $m ?></option><?php endif; endforeach ?></select></label></div>
    <?php endif ?>
    <label>Título<input name="titulo" maxlength="100" required value="<?= e($b['titulo']) ?>"></label>
    <label>Artículos<textarea name="articulos" rows="9" required><?= "\n" . e($b['articulos']) ?></textarea><small>Uno por línea. Se numeran solos. El primero es el que sale en la portada y en WhatsApp.</small></label>
    <label>Cierre<input name="cierre" maxlength="220" required value="<?= e($b['cierre']) ?>"></label>
    <?php if ($fallo): ?><p class="fallo" role="alert"><?= e($fallo) ?></p><?php endif ?>
    <div class="botonera"><button class="principal-boton" name="accion" value="bando_guardar">Guardar</button><a href="/admin/?p=bando">Cancelar</a></div>
  </form>
  <section class="previa" aria-label="Vista previa"><h2>Así se verá</h2><div id="previa-bando"></div></section>
</div>
