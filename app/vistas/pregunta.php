<?php defined('CLAUDILLO') || exit ?>
<div class="titular"><h1><?= $p['id'] ? 'Editar pregunta' : 'Nueva pregunta' ?></h1><p>De dos a cuatro respuestas. Cada una suma un punto a un retrato, y gana el que más tenga.</p></div>
<form method="post" action="/admin/" class="formulario ancho">
  <?= csrf() ?><input type="hidden" name="id" value="<?= (int) $p['id'] ?>">
  <label>Pregunta<input name="texto" maxlength="200" required value="<?= e($p['texto']) ?>"></label>
  <?php for ($i = 0; $i < 4; $i++): [$t, $rasgo] = $p['opciones'][$i] ?? ['', '']; ?>
  <div class="opcion">
    <label>Respuesta <?= $i + 1 ?><?= $i > 1 ? ' (opcional)' : '' ?><input name="opcion<?= $i ?>" maxlength="80" <?= $i < 2 ? 'required' : '' ?> value="<?= e($t) ?>"></label>
    <label>Suma a<select name="rasgo<?= $i ?>"><?php foreach (RASGOS as $r => $retrato): ?><option value="<?= $r ?>" <?= $r === $rasgo ? 'selected' : '' ?>><?= e($retrato) ?></option><?php endforeach ?></select></label>
  </div>
  <?php endfor ?>
  <label class="marca-casilla"><input type="checkbox" name="activa" value="1" <?= $p['activa'] ? 'checked' : '' ?>> En uso</label>
  <?php if ($fallo): ?><p class="fallo" role="alert"><?= e($fallo) ?></p><?php endif ?>
  <div class="botonera"><button class="principal-boton" name="accion" value="pregunta_guardar">Guardar</button><a href="/admin/?p=carne&amp;v=examen">Cancelar</a></div>
</form>
