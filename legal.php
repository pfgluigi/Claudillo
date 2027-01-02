<?php
/* Aviso legal y privacidad. Si cambia lo que hace la web, esto tiene que cambiar con ella. */
require __DIR__ . '/app/nucleo.php';
require __DIR__ . '/app/cuentas.php';
try {
    $a = ajustes();
} catch (PDOException) {
    $a = semilla()['ajustes'];
}
$abiertas = cuentas_abiertas($a);
// Si se cierran, lo que ya se guardaba se sigue guardando, y hay que seguir contándolo
try {
    $cuentas = $abiertas || (($a['esquema'] ?? 1) >= 7 && consulta('SELECT 1 FROM cuentas LIMIT 1')->fetchColumn());
} catch (PDOException) {
    $cuentas = $abiertas;
}
$aloja = trim($a['legal_alojamiento'] ?? '');
$cartero = trim($a['legal_cartero'] ?? '');
$cloudflare = isset($_SERVER['HTTP_CF_RAY']); // solo si la visita ha pasado por ahí
$robot = $abiertas && ($a['turnstile_sitio'] ?? '') !== '' && ($a['turnstile_secreto'] ?? '') !== '';
$titular = trim($a['legal_titular'] ?? '');
$correo = trim($a['legal_correo'] ?? '');
header('Cache-Control: no-cache');
header('X-Content-Type-Options: nosniff');
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Aviso legal y privacidad · Claudillo</title>
<meta name="description" content="Qué es Claudillo, quién lo hace y qué pasa con tus datos.">
<link rel="icon" type="image/svg+xml" href="<?= recurso('assets/img/icono.svg') ?>">
<link rel="canonical" href="<?= WEB ?>/legal.php">
<script>try { document.documentElement.style.colorScheme = localStorage.getItem('claudillo-tema') || ''; } catch {}</script>
<link rel="stylesheet" href="<?= recurso('assets/css/claudillo.css') ?>">
<link rel="stylesheet" href="<?= recurso('assets/css/legal.css') ?>">
</head>
<body class="legal">
<main>
<a class="legal-vuelve" href="/">Claudillo</a>
<h1>Aviso legal y privacidad</h1>
<p class="legal-resumen">Aquí hablamos en serio. En resumen: esto es una broma y lo que escribes no sale de tu navegador. <?= $cuentas ? 'Solo guardamos algo tuyo si abres una cuenta: tu correo y tu álbum de cromos, que puedes borrar cuando quieras.' : 'No te pedimos ningún dato, y tu álbum de cromos tampoco lo guardamos nosotros.' ?></p>

<h2>Qué es esto</h2>
<p>Claudillo es una web de humor. Es una parodia de los asistentes de inteligencia artificial y una caricatura de un dictador, y el ridículo lo hace siempre él. No defiende la dictadura ni se burla de sus víctimas.</p>
<p>No tiene relación con Anthropic, creadora de Claude, ni con ningún partido, institución o empresa. Cuando se nombra a personas públicas es en clave de sátira: las frases son de Claudillo y no se les atribuyen a ellas.</p>
<p>Algunos cromos hablan de personas reales de la época. Lo que cuentan de ellas está documentado, o es una leyenda y se dice. La nota que va debajo es un chiste de Claudillo, no algo que dijeran ellas.</p>
<p>Las respuestas son chistes elegidos al azar. No sirven como información ni como consejo de ningún tipo. Algunos textos, como el bando del día, pueden estar escritos con ayuda de inteligencia artificial.</p>

<h2>Quién la hace</h2>
<?php if ($titular !== '' || $correo !== ''): ?>
<p><?php if ($titular !== ''): ?>Responsable: <?= e($titular) ?>.<br><?php endif ?>
<?php if ($correo !== ''): ?>Contacto: <a href="mailto:<?= e($correo) ?>"><?= e($correo) ?></a>.<?php endif ?></p>
<?php else: ?>
<p>El contacto se publicará aquí en breve.</p>
<?php endif ?>
<p>Es un proyecto personal: no vende nada, no lleva publicidad y no da dinero.</p>
<p>Si apareces en la web o eres titular de algún contenido y quieres que se retire, escribe y se revisará cuanto antes. Si nos escribes, usamos tu correo para contestarte y lo conservamos solo mientras haga falta para resolverlo.</p>

<h2>Lo que escribes</h2>
<p>Tus preguntas no se envían al servidor: la respuesta se elige en tu propio navegador. Las conversaciones se guardan solo en tu dispositivo, para que no se pierdan al cerrar, y las borras cuando quieras con el botón «Quemar los expedientes».</p>
<p>El nombre que pones en el carné tampoco se envía ni se guarda. Si le mandas a alguien un carné con su nombre, ese nombre viaja dentro del enlace que tú compartes, sin pasar por nuestro servidor.</p>

<h2>Los cromos</h2>
<p><?= $cuentas ? 'Si no tienes cuenta, tu álbum se guarda solo en tu navegador.' : 'Tu álbum se guarda solo en tu navegador.' ?> Lleva un número al azar, los cromos que tienes y los datos del juego: qué sobres has abierto estos días, tu racha y cuántos días has votado, compartido o leído el bando. No lleva tu nombre ni tu correo.</p>
<p>Al abrir un sobre, cambiar repetidas o recoger un premio, tu navegador envía ese álbum a nuestro servidor. El servidor decide qué toca, lo firma para que no se puedan inventar cromos y te lo devuelve. <?= $cuentas ? 'Sin cuenta, no se queda ninguna copia.' : 'No se queda ninguna copia.' ?></p>
<p>Con «Llevarme el álbum» se crea un enlace que lo contiene entero. Quien tenga ese enlace podrá ver y usar tu álbum, así que mándaselo solo a quien quieras. Con «Borrarlo» desaparece de tu navegador.</p>
<p>Los sobres son gratis, no se compran ni se cambian por dinero, y lo que puede tocar en cada uno está publicado en la propia página.<?php if (!$cuentas): ?> Si algún día hay cuentas para guardar el álbum, aquí se explicará antes qué datos piden y para qué.<?php endif ?></p>
<?php if ($cuentas): ?>

<h2 id="cuentas">Las cuentas</h2>
<?php if (!$abiertas): ?><p>Ahora mismo están cerradas y no se puede entrar ni abrir ninguna. Seguimos guardando las que ya había, con las mismas condiciones. Si quieres la tuya o que la borremos, pídelo en el contacto de arriba.</p>
<?php endif ?>
<p>Abrir una cuenta es voluntario y gratis. Sirve para guardar tu álbum y tenerlo en todos tus aparatos, y para nada más: no mandamos publicidad, no vendemos datos y no se toma ninguna decisión sobre ti con ellos. Para abrirla hay que tener 14 años o más.</p>
<ul>
<li><strong>Qué guardamos:</strong> tu correo; tu álbum, con los cromos y los datos del juego; el día en que abriste la cuenta y el último en que entraste; y una clave por cada navegador con la sesión abierta, con el último día que se usó. No guardamos qué aparato es.</li>
<li><strong>Para qué y con qué base:</strong> para darte el servicio que pides al abrirla, es decir, para cumplir lo acordado contigo (artículo 6.1.b del RGPD). Sin un correo no se puede entrar. No lo usamos para otra cosa.</li>
<li><strong>Los códigos:</strong> para entrar te mandamos un código al correo, que caduca en <?= CUENTA_CODIGO_MINUTOS ?> minutos. Así comprobamos que es tuyo. Hasta que no lo usas no se crea ninguna cuenta. Si no lo usas, el correo que escribiste se borra en la siguiente limpieza, que es diaria. No hay contraseñas.</li>
<li><strong>Contra los abusos:</strong> al pedir un código guardamos un resumen cifrado de tu dirección IP y de tu correo, para que nadie pida miles. Se borra en la limpieza diaria cuando pasa un día. La base es nuestro interés legítimo en proteger la web y los buzones de los demás (artículo 6.1.f).</li>
<li><strong>Cuánto tiempo:</strong> hasta que borres la cuenta. Si pasas un año sin entrar, te avisamos por correo y la borramos 30 días después. Lo borrado puede seguir un tiempo en las copias de seguridad, hasta que se renuevan, y no se usa para nada más.</li>
<li><strong>Quién más interviene:</strong> <?php if ($aloja !== '' && $cartero !== ''): ?>quien aloja la web, <?= e($aloja) ?>, y quien lleva el correo, <?= e($cartero) ?>.<?php else: ?>quien aloja la web y quien lleva el correo.<?php endif ?> Solo los tratan para que esto funcione. No damos tus datos a nadie más, salvo que lo exija la ley.</li>
<li><strong>Cómo borrarla:</strong> en <a href="/cuenta/">tu cuenta</a> puedes descargar tus datos y borrarlo todo al momento. También puedes pedirlo en el contacto de arriba, desde el mismo correo de la cuenta.</li>
</ul>
<?php endif ?>

<h2>Lo que contamos</h2>
<p>Llevamos la cuenta de cuántas veces pasa cada cosa al día: preguntas, respuestas compartidas, votos, sobres abiertos o qué temas salen, según una lista cerrada de palabras. Son totales anónimos. No guardamos quién lo hace, ni su dirección IP, ni el texto que escribe.</p>

<h2>Cookies</h2>
<p>Esta web no usa cookies propias para las visitas ni de publicidad.<?php if ($cuentas): ?> Solo si entras en tu cuenta se pone una, <code>claudillo_cuenta</code>, que recuerda que has entrado. Es imprescindible para eso, dura hasta <?= CUENTA_SESION_DIAS ?> días sin usarla y se quita al cerrar sesión.<?php endif ?></p>
<p>En tu navegador se guardan también algunas cosas que no son cookies, todas para que la web haga lo que le pides: tus conversaciones, si prefieres el tema claro u oscuro, si quieres sonido y qué votaste hoy en el referéndum. No se envían, salvo el voto, que al emitirlo se suma al total sin saber de quién es. Además, tu álbum de cromos y qué días has votado, compartido o leído el bando, que se envían solo cuando abres un sobre o haces algo con el álbum. Puedes borrarlo todo desde los ajustes de tu navegador.</p>

<h2>Otros servicios</h2>
<ul>
<?php if ($cloudflare): ?>
<li><strong>Cloudflare</strong> protege la web y acelera su carga. Para eso trata datos técnicos como la dirección IP, puede usar alguna cookie de seguridad y mide las visitas de forma agregada, sin cookies. Es una empresa de Estados Unidos adherida al Marco de Privacidad de Datos con la Unión Europea. <a href="https://www.cloudflare.com/es-es/privacypolicy/" rel="noopener">Su política de privacidad</a>.</li>
<?php endif; if ($robot): ?>
<li><strong>Cloudflare Turnstile</strong> comprueba que no eres un robot al entrar en la página de la cuenta sin haber iniciado sesión. Para eso recibe tu dirección IP y datos técnicos de tu navegador. <a href="https://www.cloudflare.com/es-es/privacypolicy/" rel="noopener">Política de privacidad de Cloudflare</a>.</li>
<?php endif ?>
<li><strong>YouTube</strong> aloja los vídeos. No se carga nada suyo hasta que le das al play. A partir de ahí, Google recibe tu dirección IP y puede guardar datos en tu navegador y tratarlos también en Estados Unidos, según <a href="https://policies.google.com/privacy?hl=es" rel="noopener">su política de privacidad</a>. Cada vídeo avisa antes de dónde se carga. Si alguno está en otra web, como Vimeo, pasa lo mismo con ella.</li>
<li><strong>El servidor</strong> donde está alojada la web<?= $aloja !== '' ? ', de ' . e($aloja) . ',' : '' ?> guarda durante un tiempo registros técnicos con la dirección IP, por seguridad.</li>
</ul>
<p>Los bandos y los referéndums hechos con inteligencia artificial se piden a Google desde el servidor. En esa petición no va ningún dato de quien visita la web.</p>

<h2>Tus derechos</h2>
<p>Los datos técnicos se tratan por interés legítimo: mantener la web en marcha y a salvo. Puedes pedir acceso, rectificación, supresión, oposición o limitación a través del contacto de arriba, <?= $cuentas ? 'y, si tienes cuenta, también la portabilidad. Contestamos en un mes como mucho. Casi todo lo puedes hacer tú desde tu cuenta; si no tienes, lo más probable es que no haya nada tuyo que borrar.' : 'aunque al no guardar datos que te identifiquen lo más probable es que no haya nada que borrar.' ?> Si crees que algo no se ha hecho bien, puedes reclamar ante la <a href="https://www.aepd.es" rel="noopener">Agencia Española de Protección de Datos</a>.</p>

<h2>Vídeos e imágenes</h2>
<p>Los vídeos están alojados en YouTube y pertenecen a sus titulares; aquí solo se enlazan con su reproductor. Los dibujos, los textos y las animaciones son propios de esta web.</p>

<h2>Si lo estás pasando mal</h2>
<p>Esto es una web de chistes y no puede ayudarte. En España, el teléfono <strong>024</strong> atiende gratis y a cualquier hora a quien tiene pensamientos suicidas. Para emergencias, el <strong>112</strong>.</p>

<p class="legal-fecha">Última revisión: 2 de enero de 2027.</p>
</main>
</body>
</html>
