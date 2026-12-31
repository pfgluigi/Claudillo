<?php defined('CLAUDILLO') || exit ?>
<div class="titular"><h1><?= $c['id'] ? 'Editar cargo' : 'Nuevo cargo' ?></h1></div>
<div class="editor">
  <form method="post" action="/admin/" class="formulario" id="carne-cargo">
    <?= csrf() ?><input type="hidden" name="id" value="<?= (int) $c['id'] ?>">
    <label>Cargo<input name="cargo" maxlength="80" required value="<?= e($c['cargo']) ?>"></label>
    <label>Frase<input name="frase" maxlength="160" required value="<?= e($c['frase']) ?>"><small>Sale abajo, junto al sello.</small></label>
    <label>Retrato<select name="rasgo">
      <?php foreach (RASGOS + ['' => 'Cualquiera, según el examen'] as $rasgo => $retrato): ?><option value="<?= $rasgo ?>" <?= $rasgo === $c['rasgo'] ? 'selected' : '' ?>><?= e($retrato) ?></option><?php endforeach ?>
    </select></label>
    <label class="marca-casilla"><input type="checkbox" name="activo" value="1" <?= $c['activo'] ? 'checked' : '' ?>> En uso</label>
    <?php if ($fallo): ?><p class="fallo" role="alert"><?= e($fallo) ?></p><?php endif ?>
    <div class="botonera"><button class="principal-boton" name="accion" value="cargo_guardar">Guardar</button><a href="/admin/?p=carne">Cancelar</a></div>
  </form>
  <section class="previa" aria-label="Vista previa"><h2>Así se verá</h2><div id="previa-carne" data-textos="<?= e(a_json(textos_carne(ajustes()))) ?>"></div></section>
</div>
