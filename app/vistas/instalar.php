<?php defined('CLAUDILLO') || exit ?>
<div class="portero" data-mascota="saluda"></div>
<h1>Crea tu usuario</h1>
<p class="intro">Solo pasa una vez. El código es el que pusiste en <code>config.php</code>.</p>
<form method="post" action="/admin/" class="formulario">
  <?= csrf() ?>
  <label>Código de instalación<input type="password" name="codigo" autocomplete="off" required autofocus></label>
  <label>Usuario<input name="usuario" autocomplete="username" maxlength="60" required value="<?= e(campo('usuario')) ?>"></label>
  <label>Contraseña<input type="password" name="clave" autocomplete="new-password" minlength="<?= CLAVE_MINIMA ?>" required><small>Al menos <?= CLAVE_MINIMA ?> caracteres.</small></label>
  <?php if ($fallo): ?><p class="fallo" role="alert"><?= e($fallo) ?></p><?php endif ?>
  <button class="principal-boton" name="accion" value="instalar">Crear y entrar</button>
</form>
