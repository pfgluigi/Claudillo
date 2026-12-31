<?php defined('CLAUDILLO') || exit ?>
<div class="titular"><h1>Cuenta</h1><p>Has entrado como <?= e($_SESSION['usuario']) ?>.</p></div>
<form method="post" action="/admin/" class="formulario">
  <h2>Cambiar la contraseña</h2>
  <?= csrf() ?>
  <input type="hidden" autocomplete="username" value="<?= e($_SESSION['usuario']) ?>">
  <label>Contraseña actual<input type="password" name="actual" autocomplete="current-password" required></label>
  <label>Contraseña nueva<input type="password" name="nueva" autocomplete="new-password" minlength="<?= CLAVE_MINIMA ?>" required><small>Al menos <?= CLAVE_MINIMA ?> caracteres.</small></label>
  <div class="botonera"><button class="principal-boton" name="accion" value="clave_cambiar">Cambiar contraseña</button></div>
</form>
