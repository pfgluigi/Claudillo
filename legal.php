<?php
/* Aviso legal y privacidad. Si cambia lo que hace la web, esto tiene que cambiar con ella. */
require __DIR__ . '/app/nucleo.php';
require __DIR__ . '/app/cuentas.php';
try {
    $a = ajustes();
} catch (PDOException) {
    $a = semilla()['ajustes'];
}
$cuentas = cuentas_abiertas($a);
$robot = $cuentas && ($a['turnstile_sitio'] ?? '') !== '' && ($a['turnstile_secreto'] ?? '') !== '';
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
<p>Es un proyecto personal, sin publicidad ni ánimo de lucro. El contacto se publicará aquí en breve.</p>
<?php endif ?>
<p>Si apareces en la web o eres titular de algún contenido y quieres que se retire, escribe y se revisará cuanto antes.</p>

<h2>Lo que escribes</h2>
<p>Tus preguntas no se envían al servidor: la respuesta se elige en tu propio navegador. Las conversaciones se guardan solo en tu dispositivo, para que no se pierdan al cerrar, y las borras cuando quieras con el botón «Quemar los expedientes».</p>
<p>El nombre que pones en el carné tampoco se envía ni se guarda. Si le mandas a alguien un carné con su nombre, ese nombre viaja dentro del enlace que tú compartes, sin pasar por nuestro servidor.</p>

<h2>Los cromos</h2>
<p><?= $cuentas ? 'Si no tienes cuenta, tu álbum se guarda solo en tu navegador.' : 'Tu álbum se guarda solo en tu navegador.' ?> Lleva un número al azar, los cromos que tienes y los datos del juego: qué sobres has abierto estos días, tu racha y cuántos días has votado, compartido o leído el bando. No lleva tu nombre, ni tu correo, ni nada que diga quién eres.</p>
<p>Al abrir un sobre, cambiar repetidas o recoger un premio, tu navegador envía ese álbum a nuestro servidor. El servidor decide qué toca, lo firma para que no se puedan inventar cromos y te lo devuelve. <?= $cuentas ? 'Sin cuenta, no se queda ninguna copia.' : 'No se queda ninguna copia.' ?></p>
<p>Con «Llevarme el álbum» se crea un enlace que lo contiene entero. Quien tenga ese enlace podrá ver y usar tu álbum, así que mándaselo solo a quien quieras. Con «Borrarlo» desaparece de tu navegador.</p>
<p>Los sobres son gratis, no se compran ni se cambian por dinero, y lo que puede tocar en cada uno está publicado en la propia página.<?php if (!$cuentas): ?> Si algún día hay cuentas para guardar el álbum, aquí se explicará antes qué datos piden y para qué.<?php endif ?></p>
<?php if ($cuentas): ?>

<h2 id="cuentas">Las cuentas</h2>
<p>Abrir una cuenta es voluntario y gratis. Sirve para guardar tu álbum y tenerlo en todos tus aparatos, y para nada más: no mandamos publicidad ni damos tu correo a nadie. Para abrirla hay que tener 14 años o más.</p>
<ul>
<li><strong>Qué guardamos:</strong> tu correo, tu álbum con los datos del juego, el día en que abriste la cuenta, el último día que entraste y qué navegadores tienen la sesión abierta, sin saber cuáles son.</li>
<li><strong>Para qué y por qué podemos:</strong> para darte el servicio que pides al abrirla. Sin el correo no se puede entrar.</li>
<li><strong>Los códigos:</strong> para entrar te mandamos un código al correo, que caduca en <?= CUENTA_CODIGO_MINUTOS ?> minutos. Así comprobamos que el correo es tuyo. Hasta que no lo usas no se crea ninguna cuenta, y si no lo usas, el correo que escribiste se borra en la siguiente limpieza, que es diaria. No hay contraseñas.</li>
<li><strong>Contra los abusos:</strong> durante un día guardamos una huella cifrada de la conexión y del correo que piden un código, para que nadie pida miles. Es nuestro interés legítimo en que la web funcione.</li>
<li><strong>Cuánto tiempo:</strong> hasta que borres la cuenta. Si pasas un año sin entrar, te avisamos por correo y la borramos 30 días después. En las copias de seguridad del servidor pueden quedar un tiempo más, hasta que se renuevan.</li>
<li><strong>Quién más interviene:</strong> los proveedores del alojamiento y del correo, que solo los tratan para que esto funcione.</li>
<li><strong>Cómo borrarla:</strong> en <a href="/cuenta/">tu cuenta</a> puedes descargar tus datos y borrarlo todo al momento. También puedes pedirlo al contacto de arriba.</li>
</ul>
<?php endif ?>

<h2>Lo que contamos</h2>
<p>Llevamos la cuenta de cuántas veces pasa cada cosa al día: preguntas, respuestas compartidas, votos, sobres abiertos o qué temas salen, según una lista cerrada de palabras. Son totales anónimos. No guardamos quién lo hace, ni su dirección IP, ni el texto que escribe.</p>

<h2>Cookies</h2>
<p>Esta web no usa cookies propias para las visitas ni de publicidad.<?php if ($cuentas): ?> Solo si entras en tu cuenta se pone una, <code>claudillo_cuenta</code>, que recuerda que has entrado. Es imprescindible para eso, dura hasta <?= CUENTA_SESION_DIAS ?> días sin usarla y se quita al cerrar sesión.<?php endif ?> En tu navegador se guardan, sin enviarse, tus conversaciones, si prefieres el tema claro u oscuro, si quieres sonido y si ya has votado hoy. También tu álbum de cromos, que solo se envía para lo que se explica arriba.</p>

<h2>Otros servicios</h2>
<ul>
<li><strong>Cloudflare</strong> protege la web y acelera su carga. Para eso trata datos técnicos como la dirección IP, puede usar alguna cookie de seguridad y mide las visitas de forma agregada.<?php if ($robot): ?> Al pedir un código para entrar, comprueba que no eres un robot.<?php endif ?> <a href="https://www.cloudflare.com/es-es/privacypolicy/" rel="noopener">Su política de privacidad</a>.</li>
<li><strong>YouTube</strong> aloja los vídeos. No se carga nada suyo hasta que le das al play. A partir de ahí, Google recibe tu dirección IP y puede guardar datos según <a href="https://policies.google.com/privacy?hl=es" rel="noopener">su política de privacidad</a>.</li>
<li><strong>El servidor</strong> donde está alojada la web puede guardar durante un tiempo registros técnicos con la dirección IP, por seguridad.</li>
</ul>
<p>Los bandos y los referéndums hechos con inteligencia artificial se piden a Google desde el servidor. En esa petición no va ningún dato de quien visita la web.</p>

<h2>Tus derechos</h2>
<p>Los datos técnicos se tratan por interés legítimo: mantener la web en marcha y a salvo. Puedes pedir acceso, rectificación, supresión, oposición o limitación a través del contacto de arriba, <?= $cuentas ? 'y, si tienes cuenta, también la portabilidad. Casi todo lo puedes hacer tú desde tu cuenta; si no tienes, lo más probable es que no haya nada tuyo que borrar.' : 'aunque al no guardar datos que te identifiquen lo más probable es que no haya nada que borrar.' ?> Si crees que algo no se ha hecho bien, puedes reclamar ante la <a href="https://www.aepd.es" rel="noopener">Agencia Española de Protección de Datos</a>.</p>

<h2>Vídeos e imágenes</h2>
<p>Los vídeos están alojados en YouTube y pertenecen a sus titulares; aquí solo se enlazan con su reproductor. Los dibujos, los textos y las animaciones son propios de esta web.</p>

<h2>Si lo estás pasando mal</h2>
<p>Esto es una web de chistes y no puede ayudarte. En España, el teléfono <strong>024</strong> atiende gratis y a cualquier hora a quien tiene pensamientos suicidas. Para emergencias, el <strong>112</strong>.</p>

<p class="legal-fecha">Última revisión: 2 de enero de 2027.</p>
</main>
</body>
</html>
