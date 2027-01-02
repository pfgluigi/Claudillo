<?php
/* La cuenta: entrar con un código que llega al correo y, ya dentro, los datos y cómo borrarlos. */
require __DIR__ . '/../app/nucleo.php';
require __DIR__ . '/../app/cuentas.php';

['abiertas' => $abiertas, 'yo' => $yo] = cuentas_visita();
$sitio = $quien = '';
if ($abiertas) {
    $ajustes = ajustes();
    $quien = trim($ajustes['legal_titular']);
    $sitio = ($ajustes['turnstile_secreto'] ?? '') !== '' ? $ajustes['turnstile_sitio'] ?? '' : '';
}
$tiene = $yo ? count(array_filter($yo['album']['c'] ?? [], fn ($t) => array_sum($t) > 0)) : 0;
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer'); // el enlace del correo lleva un secreto en la dirección
?>
<!DOCTYPE html>
<html lang="es" data-dia="<?= cromos_hoy() ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title><?= $yo ? 'Su cuenta' : 'Identifíquese' ?> · Claudillo</title>
<link rel="icon" type="image/svg+xml" href="<?= recurso('assets/img/icono.svg') ?>">
<script>try { document.documentElement.style.colorScheme = localStorage.getItem('claudillo-tema') || ''; } catch {}</script>
<link rel="stylesheet" href="<?= recurso('assets/css/claudillo.css') ?>">
<link rel="stylesheet" href="<?= recurso('assets/css/cuenta.css') ?>">
</head>
<body class="cuenta">
<header><a class="cuenta-marca" href="/">Claudillo</a></header>
<main>
<?php if (!$abiertas): ?>
<section>
  <div class="cuenta-mascota" data-pose=""></div>
  <h1>Todavía no se fía.</h1>
  <p>Las cuentas no están abiertas. Mientras tanto, su álbum de cromos sigue en este navegador y puede llevárselo con un enlace.</p>
  <p class="cuenta-fila"><a class="cuenta-boton" href="/cromos/">Ir a los cromos</a><a href="/">Volver al chat</a></p>
</section>
<?php elseif ($yo): ?>
<section id="dentro">
  <div class="cuenta-mascota" data-pose="saluda"></div>
  <h1>Está usted fichado.</h1>
  <p><b><?= e($yo['correo']) ?></b></p>
  <p id="resumen"><?= $tiene ? 'Tiene ' . $tiene . ($tiene === 1 ? ' cromo guardado.' : ' cromos guardados.') : 'Todavía no tiene cromos. Hay sobres esperándole.' ?></p>
  <p class="cuenta-fila"><a class="cuenta-boton" href="/cromos/">Ir a los cromos</a><a href="/">Volver al chat</a></p>
  <p class="cuenta-nota" id="nota" role="status"></p>
  <ul class="cuenta-lista">
    <li><button data-que="sale">Cerrar sesión</button><span>Quita el álbum de este navegador. En la cuenta sigue.</span></li>
    <li><button data-que="sale-de-todas">Cerrar sesión en todos los aparatos</button></li>
    <li><a href="/cuenta/api.php?descarga" download>Descargar mis datos</a><span>Todo lo que guardamos de usted, que es poco.</span></li>
    <li><button class="cuenta-rojo" data-que="borra">Borrar la cuenta</button></li>
  </ul>
</section>
<?php else: ?>
<section id="puerta" data-sitio="<?= e($sitio) ?>">
  <div class="cuenta-mascota" data-pose="saluda"></div>
  <div id="paso-enlace" hidden>
    <h1>¿Es usted?</h1>
    <p>Viene del enlace de su correo. Confírmelo y entra.</p>
    <p class="cuenta-fila"><button class="cuenta-boton" id="soy-yo">Soy yo. Ábranme</button></p>
    <p class="cuenta-fallo" role="alert"></p>
  </div>
  <form id="paso-correo" novalidate>
    <h1>Identifíquese.</h1>
    <p>Con una cuenta, su álbum de cromos no depende de un navegador: lo tendrá en todos sus aparatos. Le mandamos un código al correo y entra. No hay contraseña que olvidar.</p>
    <label for="correo">Su correo</label>
    <input id="correo" name="email" type="email" autocomplete="email" inputmode="email" maxlength="190" required>
    <label class="cuenta-trampa" aria-hidden="true">No rellene esto<input name="web" id="web" tabindex="-1" autocomplete="off"></label>
    <label class="cuenta-marca-caja"><input type="checkbox" id="conforme" required><span>Tengo 14 años o más y he leído <a href="/legal.php" target="_blank">cómo se tratan mis datos</a>.</span></label>
    <div id="robot"></div>
    <button class="cuenta-boton" id="manda">Mandarme el código</button>
    <p class="cuenta-fallo" role="alert"></p>
    <p class="cuenta-basico">Responsable: <?= e($quien) ?>. Su correo se usa para entrar y para guardar su álbum, y para nada más. Puede ver, descargar y borrar sus datos cuando quiera. <a href="/legal.php#cuentas">Todos los detalles</a>.</p>
  </form>
  <form id="paso-codigo" hidden novalidate>
    <h1>Mire su correo.</h1>
    <p>Hemos mandado un código a <b id="a-quien"></b>. Caduca en <?= CUENTA_CODIGO_MINUTOS ?> minutos. Si no llega, mire en el spam.</p>
    <label for="codigo">El código</label>
    <input id="codigo" name="codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="7" required>
    <button class="cuenta-boton" id="entra">Entrar</button>
    <p class="cuenta-fallo" role="alert"></p>
    <p class="cuenta-fila"><button type="button" class="cuenta-texto" id="otro-correo">Mandar otro o cambiar de correo</button></p>
  </form>
  <noscript><p>Para entrar hace falta JavaScript.</p></noscript>
</section>
<?php endif ?>
</main>
<footer><a href="/legal.php">Aviso legal y privacidad</a></footer>
<dialog id="duda" class="cuenta-duda"><h2>¿Borrar la cuenta?</h2><p>Se borran su correo y su álbum de nuestro servidor, ahora mismo y para siempre. En este navegador le quedará una copia de los cromos, por si cambia de idea.</p><p class="cuenta-fila"><button class="cuenta-boton" id="no-borra">No, me quedo</button><button class="cuenta-rojo" id="si-borra">Borrarla</button></p></dialog>
<script src="<?= recurso('assets/js/mascota.js') ?>"></script>
<script src="<?= recurso('assets/js/premio.js') ?>"></script>
<script src="<?= recurso('assets/js/cuenta.js') ?>"></script>
</body>
</html>
