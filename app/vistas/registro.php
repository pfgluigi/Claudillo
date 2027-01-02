<?php
defined('CLAUDILLO') || exit;
$smtp = json_decode($ajustes['smtp'] ?? 'null', true) ?: ['servidor' => '', 'puerto' => 465, 'seguridad' => 'ssl', 'usuario' => '', 'clave' => '', 'remitente' => $ajustes['legal_correo'] ?? '', 'nombre' => 'Claudillo'];
[$estado, $detalle] = explode('|', $ajustes['smtp_estado'] ?? '|', 2);
[$cuando_fallo, $fallo_envio] = explode('|', $ajustes['smtp_fallo'] ?? '|', 2);
$falta = cuentas_falta($ajustes);
$encendidas = cuentas_abiertas($ajustes);
$num = fn ($v) => number_format((int) $v, 0, ',', '.');
$total = consulta('SELECT COUNT(*) total, SUM(creada > NOW() - INTERVAL 30 DAY) nuevas, SUM(vista > CURRENT_DATE - INTERVAL 30 DAY) vivas, SUM(album IS NOT NULL) con_album FROM cuentas')->fetch();
$hoy_envios = consulta('SELECT COUNT(*) FROM envios WHERE momento > NOW() - INTERVAL 1 DAY')->fetchColumn();
?>
<div class="titular"><h1>Registro de usuarios</h1>
  <p><?= $encendidas ? 'Las cuentas están abiertas en <a class="enlace" href="/cuenta/" target="_blank">claudillo.com/cuenta</a>.' : 'Las cuentas están cerradas. Nadie las ve hasta que las abras.' ?></p></div>

<section class="bloque">
  <h2><?= $encendidas ? 'Abiertas' : 'Abrirlas' ?></h2>
  <?php if ($falta): ?><p class="nota"><?= $encendidas ? 'Siguen abiertas, pero falta' : 'Antes falta' ?> <?= e(implode(', ', array_slice($falta, 0, -1)) . (count($falta) > 1 ? ' y ' : '') . end($falta)) ?>.</p>
  <?php else: ?><p class="nota"><?= $encendidas ? 'Si las cierras, nadie podrá entrar ni registrarse. No se borra ninguna, y cada uno sigue con la copia de su navegador.' : 'Está todo listo. Al abrirlas aparecen en el menú del chat, en los cromos y en el aviso legal.' ?></p><?php endif ?>
  <?php if (!$falta || ($ajustes['cuentas_abiertas'] ?? '') === '1'): ?>
  <form method="post" action="/admin/" class="formulario" style="margin-top:16px"><?= csrf() ?><input type="hidden" name="valor" value="<?= $encendidas ? '0' : '1' ?>">
    <div class="botonera"><button class="<?= $encendidas ? 'otro-boton' : 'principal-boton' ?>" name="accion" value="cuentas_abrir"><?= $encendidas ? 'Cerrar las cuentas' : 'Abrir las cuentas' ?></button></div></form>
  <?php endif ?>
</section>

<dl class="cifras">
  <div><dt>Cuentas</dt><dd><?= $num($total['total']) ?></dd></div>
  <div><dt>Nuevas en 30 días</dt><dd><?= $num($total['nuevas']) ?></dd></div>
  <div><dt>Han vuelto en 30 días</dt><dd><?= $num($total['vivas']) ?></dd></div>
  <div><dt>Códigos enviados hoy</dt><dd><?= $num($hoy_envios) ?></dd><dd class="previo">Tope de <?= CUENTA_POR_DIA ?> al día</dd></div>
</dl>

<div class="editor">
<form method="post" action="/admin/" class="formulario">
  <h2>Servidor de correo (SMTP)</h2>
  <?= csrf() ?>
  <label>Servidor<input name="servidor" required maxlength="190" autocapitalize="off" spellcheck="false" placeholder="mail.tudominio.com" value="<?= e($smtp['servidor']) ?>"></label>
  <label>Seguridad<select name="seguridad"><?php foreach (SMTP_SEGURIDAD as $k => $t): ?><option value="<?= $k ?>" <?= $k === $smtp['seguridad'] ? 'selected' : '' ?>><?= $t ?></option><?php endforeach ?></select></label>
  <label>Puerto<input name="puerto" type="number" min="1" max="65535" required value="<?= (int) $smtp['puerto'] ?>"></label>
  <label>Usuario<input name="usuario" maxlength="190" autocomplete="off" autocapitalize="off" spellcheck="false" value="<?= e($smtp['usuario']) ?>"><small>Casi siempre es el correo entero.</small></label>
  <label>Contraseña<input name="clave" type="password" maxlength="300" autocomplete="new-password" placeholder="<?= $smtp['clave'] !== '' ? 'Guardada. Déjalo vacío para no cambiarla' : '' ?>"><small>Se guarda cifrada y no se vuelve a enseñar.</small></label>
  <label>Sale desde<input name="remitente" type="email" required maxlength="190" value="<?= e($smtp['remitente']) ?>"></label>
  <label>Con el nombre<input name="nombre" required maxlength="60" value="<?= e($smtp['nombre']) ?>"></label>
  <div class="botonera"><button class="principal-boton" name="accion" value="smtp_guardar">Guardar</button></div>
</form>
<div>
  <form method="post" action="/admin/" class="formulario">
    <h2>Mandar uno de prueba</h2>
    <?= csrf() ?>
    <?php if (empty($ajustes['smtp'])): ?><p class="nota">Guarda primero los datos del servidor.</p>
    <?php else: ?>
    <label>A este correo<input name="para" type="email" required maxlength="190" value="<?= e($ajustes['legal_correo'] ?? '') ?>"><small>Prueba con uno de Gmail o de Outlook y mira si cae en el spam.</small></label>
    <?php if ($estado === 'bien'): ?><p class="nota">El último salió bien, hacia <?= e($detalle) ?>.</p><?php elseif ($estado === 'mal'): ?><p class="fallo" role="alert"><?= e($detalle) ?></p><?php endif ?>
    <?php if ($fallo_envio !== '' && (int) $cuando_fallo > time() - 604800): ?><p class="fallo">El <?= (new DateTimeImmutable('@' . (int) $cuando_fallo))->setTimezone(new DateTimeZone('Europe/Madrid'))->format('j/n \a \l\a\s H:i') ?> no salió un código: <?= e($fallo_envio) ?></p><?php endif ?>
    <div class="botonera"><button class="principal-boton" name="accion" value="smtp_probar" data-espera="Enviándolo…">Enviar la prueba</button></div>
    <?php endif ?>
  </form>
  <form method="post" action="/admin/" class="formulario" style="margin-top:44px">
    <h2>Control contra robots</h2>
    <?= csrf() ?>
    <p class="nota">Opcional y gratis. Se crea en Cloudflare, en Turnstile, para el dominio claudillo.com. Sin él ya hay límites por conexión, por correo y por día.</p>
    <label>Clave del sitio<input name="sitio" maxlength="100" autocomplete="off" spellcheck="false" value="<?= e($ajustes['turnstile_sitio'] ?? '') ?>"></label>
    <label>Clave secreta<input name="secreto" type="password" maxlength="200" autocomplete="new-password" placeholder="<?= ($ajustes['turnstile_secreto'] ?? '') !== '' ? 'Guardada. Déjalo vacío para no cambiarla' : '' ?>"></label>
    <div class="botonera"><button class="otro-boton" name="accion" value="turnstile_guardar">Guardar</button><?php if (($ajustes['turnstile_sitio'] ?? '') !== ''): ?><button class="borrar" name="accion" value="turnstile_quitar" formnovalidate>Quitarlo</button><?php endif ?></div>
  </form>
</div>
</div>
