<?php defined('CLAUDILLO') || exit ?>
<div class="titular"><h1>Cuenta</h1><p>Has entrado como <?= e($_SESSION['usuario']) ?>.</p></div>
<div class="editor">
<form method="post" action="/admin/" class="formulario">
  <h2>Cambiar la contraseña</h2>
  <?= csrf() ?>
  <input type="hidden" autocomplete="username" value="<?= e($_SESSION['usuario']) ?>">
  <label>Contraseña actual<input type="password" name="actual" autocomplete="current-password" required></label>
  <label>Contraseña nueva<input type="password" name="nueva" autocomplete="new-password" minlength="<?= CLAVE_MINIMA ?>" required><small>Al menos <?= CLAVE_MINIMA ?> caracteres.</small></label>
  <div class="botonera"><button class="principal-boton" name="accion" value="clave_cambiar">Cambiar contraseña</button></div>
</form>
<form method="post" action="/admin/" class="formulario">
  <h2>Quién sale en el aviso legal</h2>
  <?= csrf() ?>
  <label>Nombre<input name="legal_titular" maxlength="100" value="<?= e($ajustes['legal_titular'] ?? '') ?>"><small>Con cuentas abiertas tiene que ser el de verdad, no un alias.</small></label>
  <label>Correo de contacto<input type="email" name="legal_correo" maxlength="150" value="<?= e($ajustes['legal_correo'] ?? '') ?>"><small>Será público en <a class="enlace" href="/legal.php" target="_blank">la página</a>. Mejor uno que no sea el tuyo personal.</small></label>
  <label>Quién aloja la web<input name="legal_alojamiento" maxlength="120" value="<?= e($ajustes['legal_alojamiento'] ?? '') ?>" placeholder="OVHcloud, en Francia"><small>La empresa del servidor y el país donde está.</small></label>
  <label>Quién lleva el correo<input name="legal_cartero" maxlength="120" value="<?= e($ajustes['legal_cartero'] ?? '') ?>" placeholder="OVHcloud, en Francia"><small>La empresa de tu SMTP y su país. Si lo llevas en el mismo servidor, la misma.</small></label>
  <div class="botonera"><button class="principal-boton" name="accion" value="legal_guardar">Guardar</button></div>
</form>
</div>
