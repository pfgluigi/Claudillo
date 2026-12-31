<?php defined('CLAUDILLO') || exit ?>
<div class="portero" data-mascota="saluda"></div>
<h1>Alto. ¿Quién vive?</h1>
<form method="post" action="/admin/" class="formulario">
  <?= csrf() ?>
  <label>Usuario<input name="usuario" autocomplete="username" required autofocus value="<?= e(campo('usuario')) ?>"></label>
  <label>Contraseña<input type="password" name="clave" autocomplete="current-password" required></label>
  <?php if ($fallo): ?><p class="fallo" role="alert"><?= e($fallo) ?></p><?php endif ?>
  <button class="principal-boton" name="accion" value="entrar">Entrar</button>
</form>
