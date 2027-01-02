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
  <?php if ($falta): ?><p class="nota"><?= $encendidas ? 'Siguen abiertas, pero falta' : 'Antes falta' ?> <?= e(implode(', ', array_slice($falta, 0, -1)) . (count($falta) > 1 ? ' y ' : '') . end($falta)) ?>. Lo que es del aviso legal se pone en <a class="enlace" href="/admin/?p=cuenta">Cuenta</a>.</p>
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

<section class="bloque">
  <h2>Si alguien pide sus datos o que los borres</h2>
  <p class="nota">Casi siempre podrá hacerlo cada uno desde su cuenta. Si te escriben, tienes un mes para contestar. Comprueba antes que te escriben desde ese mismo correo.</p>
  <form method="post" action="/admin/" class="formulario" style="margin-top:16px;max-width:560px"><?= csrf() ?>
    <label>Correo de la cuenta<input name="correo" type="email" required maxlength="190" autocomplete="off"></label>
    <div class="botonera"><button class="otro-boton" name="accion" value="peticion_datos">Descargar sus datos</button>
      <button class="borrar" name="accion" value="peticion_borrar" data-seguro="¿Borrar esta cuenta y su álbum? No se puede deshacer.">Borrar la cuenta</button></div>
  </form>
</section>

<section class="bloque">
  <h2>Tus papeles</h2>
  <p class="nota">La ley te pide llevar este registro. No hay que enviarlo a nadie ni publicarlo: solo tenerlo por si la Agencia Española de Protección de Datos lo pide. Se rellena solo.</p>
  <details class="chuleta"><summary>Registro de actividades de tratamiento</summary>
  <dl class="papeles">
    <dt>Responsable</dt><dd><?= e($ajustes['legal_titular'] ?? '') ?>, <?= e($ajustes['legal_correo'] ?? '') ?></dd>
    <dt>Actividad</dt><dd>Cuentas de usuario de claudillo.com</dd>
    <dt>Para qué</dt><dd>Identificar a cada usuario y guardar su álbum de cromos. Evitar abusos al pedir códigos.</dd>
    <dt>Base</dt><dd>Ejecución del servicio pedido (RGPD 6.1.b) e interés legítimo en la seguridad (6.1.f)</dd>
    <dt>De quién</dt><dd>Personas de 14 años o más que abren una cuenta</dd>
    <dt>Qué datos</dt><dd>Correo, álbum y datos del juego, fecha de alta, último día de uso, huella de las sesiones. Durante un día, huella de la IP y del correo que piden un código. Ninguno de categoría especial.</dd>
    <dt>Quién los recibe</dt><dd>Alojamiento: <?= e(($ajustes['legal_alojamiento'] ?? '') ?: 'sin indicar') ?>. Correo: <?= e(($ajustes['legal_cartero'] ?? '') ?: 'sin indicar') ?>.<?= ($ajustes['turnstile_sitio'] ?? '') !== '' ? ' Control de robots: Cloudflare, Estados Unidos, Marco de Privacidad de Datos.' : '' ?></dd>
    <dt>Cuánto tiempo</dt><dd>Hasta que se borra la cuenta, o <?= CUENTA_MESES ?> meses sin uso más 30 días de aviso. Códigos y huellas, un día.</dd>
    <dt>Seguridad</dt><dd>HTTPS, sin contraseñas de usuario, códigos y sesiones guardados solo como huella, contraseña del SMTP cifrada, límites de intentos, panel con contraseña, copias de seguridad privadas.</dd>
  </dl></details>
  <details class="chuleta"><summary>Si un día hay una fuga de datos</summary>
  <p class="nota">Cierra las cuentas, cambia las contraseñas del panel, del servidor y de la base de datos, y apunta qué ha pasado y cuándo lo supiste. Si puede perjudicar a alguien, hay que avisar a la Agencia Española de Protección de Datos antes de 72 horas desde que lo sabes, en su sede electrónica. Si el riesgo es alto, también a los afectados.</p></details>
</section>
