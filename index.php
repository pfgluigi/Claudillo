<?php
require __DIR__ . '/app/nucleo.php';
require __DIR__ . '/app/enlaces.php';
require __DIR__ . '/app/cuentas.php';
$datos = datos_publicos();
['abiertas' => $hay_cuentas, 'yo' => $yo] = cuentas_visita();
// Con /?r=123 se abre esa respuesta y la miniatura lleva su texto
$abre = respuesta_publica($_GET['r'] ?? null);
$datos['abre'] = $abre['id'] ?? null;
$carne = isset($_GET['carne']);
if ($carne) {
    $datos['abre'] = 'carne';
}
$es_referendo = isset($_GET['referendum']) && $datos['referendo'];
if ($es_referendo) {
    $datos['abre'] = 'referendum';
}
$es_hoy = isset($_GET['hoy']);
if ($es_hoy) {
    $datos['abre'] = 'hoy';
}
$mini = $es_referendo ? [
    'url' => WEB . '/?referendum',
    'titulo' => 'Referéndum de hoy: ' . $datos['referendo']['texto'],
    'texto' => 'Vote en libertad. El resultado ya está. Parodia.',
    'imagen' => WEB . '/imagen.php?referendum&v=' . crc32($datos['referendo']['texto']),
    'alt' => 'La pregunta del referéndum de hoy',
] : ($es_hoy ? [
    'url' => WEB . '/?hoy',
    'titulo' => $datos['hoy']['titulo'] . ', ' . fecha_larga(hoy()),
    'texto' => lineas($datos['hoy']['articulos'])[0] . ' Parodia.',
    'imagen' => WEB . '/imagen.php?hoy&v=' . crc32(a_json($datos['hoy'])),
    'alt' => 'El bando de hoy de Claudillo',
] : ($carne ? [
    'url' => WEB . '/?carne',
    'titulo' => 'Sáquese el carné de Claudillo',
    'texto' => '¿Subsecretaría de Pantanos o Sospechoso de Tomate? Tres preguntas y lo sabrá. Parodia.',
    'imagen' => WEB . recurso('assets/img/compartir-carne.png'),
    'alt' => 'Un carné de adhesión con retrato en pixel art, cargo y sello',
] : ($abre ? [
    'url' => WEB . '/?r=' . $abre['id'],
    'titulo' => titular($abre),
    'texto' => 'Lo ha dicho Claudillo. Ahora pregúntele usted lo suyo. Parodia.',
    'imagen' => WEB . '/imagen.php?r=' . $abre['id'] . '&v=' . crc32(a_json($abre)),
    'alt' => 'Una respuesta de Claudillo',
] : [
    'url' => WEB . '/',
    'titulo' => 'Claudillo, la IA que manda',
    'texto' => 'Pregúntele lo que quiera. Contestará lo que le dé la gana. Parodia.',
    'imagen' => WEB . recurso('assets/img/compartir.png'),
    'alt' => 'La mascota de Claudillo, con gorrillo y bigote, saluda sobre una caja de texto',
])));
header('Cache-Control: no-cache, private');
header('X-Content-Type-Options: nosniff');
?>
<!DOCTYPE html>
<html lang="es" data-dia="<?= cromos_hoy() ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Claudillo</title>
<link rel="icon" type="image/svg+xml" href="<?= recurso('assets/img/icono.svg') ?>">
<link rel="apple-touch-icon" href="<?= recurso('assets/img/icono-180.png') ?>">
<link rel="canonical" href="<?= WEB ?>/">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:site_name" content="Claudillo">
<meta property="og:url" content="<?= e($mini['url']) ?>">
<meta property="og:title" content="<?= e($mini['titulo']) ?>">
<meta property="og:description" content="<?= e($mini['texto']) ?>">
<meta property="og:image" content="<?= e($mini['imagen']) ?>">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="<?= e($mini['alt']) ?>">
<meta name="twitter:card" content="summary_large_image">
<meta name="description" content="La única inteligencia artificial que ya sabe lo que usted debería haber preguntado. Parodia.">
<script>try { document.documentElement.style.colorScheme = localStorage.getItem('claudillo-tema') || ''; } catch {}</script>
<link rel="stylesheet" href="<?= recurso('assets/css/claudillo.css') ?>">
<link rel="stylesheet" href="<?= recurso('assets/css/escenas.css') ?>">
<link rel="stylesheet" href="<?= recurso('assets/css/carne.css') ?>">
<link rel="stylesheet" href="<?= recurso('assets/css/extras.css') ?>">
</head>
<body class="en-portada">

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs>
    <g id="i-mas"><path d="M10 4v12M4 10h12"/></g>
    <g id="i-panel"><rect x="3" y="4" width="14" height="12" rx="2.5"/><path d="M8 4v12"/></g>
    <g id="i-chats"><path d="M3.5 13.5V6A2 2 0 0 1 5.500 4h9a2 2 0 0 1 2 2v5.500a2 2 0 0 1-2 2H7.500l-4 3z"/></g>
    <g id="i-presa"><path d="M4 4h12M5.500 4 4 16h12L14.500 4M7 8h6M6.500 12h7"/></g>
    <g id="i-cine"><rect x="3" y="5" width="14" height="10" rx="1.500"/><path d="m8.500 8 3.500 2-3.500 2z"/></g>
    <g id="i-doc"><path d="M5 3h7l3.500 3.500V17H5zM12 3v4h3.500M8 10.500h5M8 13.500h5"/></g>
    <g id="i-urna"><path d="M3.500 9h13v7h-13zM7 9V3.500h6V9M7.500 12h5M8.800 6.200h2.400"/></g>
    <g id="i-carne"><rect x="3" y="5" width="14" height="10.500" rx="1.500"/><circle cx="7.500" cy="9.300" r="1.600"/><path d="M5 13c.4-1.300 4.600-1.300 5 0M12 8.500h3M12 11h3"/></g>
    <g id="i-cromos"><rect x="3.500" y="5.500" width="8" height="11" rx="1.500"/><path d="m8.500 3.700 6.300 1.400a1.500 1.500 0 0 1 1.100 1.800l-1.700 7.700M7.500 9.200l.7 1.300 1.400.2-1 1 .2 1.400-1.300-.7-1.300.7.2-1.400-1-1 1.400-.2z"/></g>
    <g id="i-sube"><path d="M10 16V4.500M5 9.500l5-5 5 5"/></g>
    <g id="i-para"><rect x="6" y="6" width="8" height="8" rx="1.500" fill="currentColor"/></g>
    <g id="i-baja"><path d="m6 8 4 4 4-4"/></g>
    <g id="i-copia"><rect x="7" y="7" width="9" height="9" rx="2"/><path d="M13 7V5.500A1.500 1.500 0 0 0 11.500 4h-6A1.500 1.500 0 0 0 4 5.500v6A1.500 1.500 0 0 0 5.500 13H7"/></g>
    <g id="i-comparte"><path d="M10 12.500V3.500M6.500 7 10 3.500 13.500 7M5 10H4v6.500h12V10h-1"/></g>
    <g id="i-voz"><path d="M4 8v4h2.500L10 15V5L6.500 8zM13 7.500a3.500 3.500 0 0 1 0 5M15 5.500a6.500 6.500 0 0 1 0 9"/></g>
    <g id="i-mudo"><path d="M4 8v4h2.500L10 15V5L6.500 8zM13.500 8l4 4M17.500 8l-4 4"/></g>
    <g id="i-bien"><path d="M4 9.500h2.500V16H4zM6.500 9.500 9.500 4c1.300 0 2 .9 1.700 2.200L10.700 8.500h4c1 0 1.600.9 1.300 1.800l-1.400 4.500c-.2.700-.8 1.200-1.500 1.200H6.500"/></g>
    <g id="i-otra"><path d="M15.500 8A6 6 0 1 0 16 11.500M16 4.500V8h-3.500"/></g>
    <g id="i-cierra"><path d="m5 5 10 10M15 5 5 15"/></g>
    <g id="i-tema"><circle cx="10" cy="10" r="6"/><path d="M10 4a6 6 0 0 1 0 12z" fill="currentColor"/></g>
    <g id="i-tabla"><rect x="3.500" y="4" width="13" height="12" rx="1.500"/><path d="M3.500 8h13M10 8v8"/></g>
  </defs>
</svg>

<aside class="lateral" id="lateral" aria-label="Conversaciones">
  <div class="lateral-cab">
    <span class="marca">Claudillo</span>
    <button class="icono" data-accion="lateral" aria-label="Cerrar la barra lateral"><svg viewBox="0 0 20 20"><use href="#i-panel"/></svg></button>
  </div>
  <nav class="menu">
    <button class="nuevo" data-accion="nuevo"><span class="nuevo-mas"><svg viewBox="0 0 20 20"><use href="#i-mas"/></svg></span>Nueva audiencia</button>
    <button data-pide="permiso"><svg viewBox="0 0 20 20"><use href="#i-presa"/></svg>Pantanos</button>
    <button data-pide="nodo"><svg viewBox="0 0 20 20"><use href="#i-cine"/></svg>Noticiario</button>
    <button data-pide="bando"><svg viewBox="0 0 20 20"><use href="#i-doc"/></svg>Bandos</button>
    <button data-pide="referendo"><svg viewBox="0 0 20 20"><use href="#i-urna"/></svg>Referéndum</button>
    <button data-accion="carne"><svg viewBox="0 0 20 20"><use href="#i-carne"/></svg>Sacarse el carné</button>
    <a href="/cromos/"><svg viewBox="0 0 20 20"><use href="#i-cromos"/></svg>Cromos<b id="sobres-hay" role="status" hidden></b></a>
  </nav>
  <h2 class="lateral-tit">Expedientes recientes</h2>
  <div class="recientes" id="recientes"></div>
  <button class="quema" id="quema" data-accion="quemar" hidden>Quemar los expedientes</button>
  <div class="ficha">
    <span class="avatar" aria-hidden="true">E</span>
    <?php if ($hay_cuentas): ?><a class="ficha-txt" href="/cuenta/"><b><?= $yo ? e($yo['correo']) : 'Español de a pie' ?></b><small><?= $yo ? 'Su cuenta' : 'Abrir cuenta' ?></small></a>
    <?php else: ?><span class="ficha-txt"><b>Español de a pie</b><small>Plan de Estabilización</small></span><?php endif ?>
    <button class="icono" id="sonido" data-accion="sonido" aria-label="Sonido" aria-pressed="false"><svg viewBox="0 0 20 20"><use href="#i-mudo"/></svg></button>
    <button class="icono" data-accion="tema" aria-label="Cambiar entre tema claro y oscuro"><svg viewBox="0 0 20 20"><use href="#i-tema"/></svg></button>
  </div>
</aside>
<div class="velo" data-accion="lateral"></div>

<main class="principal">
  <header class="barra">
    <button class="icono abre-lateral" data-accion="lateral" aria-label="Abrir la barra lateral"><svg viewBox="0 0 20 20"><use href="#i-panel"/></svg></button>
    <h1 class="titulo-chat" id="titulo-chat"></h1>
  </header>

  <div class="rollo" id="rollo">
    <div class="hilo-hueco" id="hilo"></div>
  </div>

  <div class="zona-caja">
    <p class="saludo" id="saludo"></p>
    <form class="caja" id="caja">
      <button type="button" class="percha" id="percha" aria-label="Saludar a Claudillo"></button>
      <label class="sr" for="texto">Mensaje para Claudillo</label>
      <textarea id="texto" rows="1" placeholder="Escriba su instancia…" autocomplete="off"></textarea>
      <div class="caja-pie">
        <button type="button" class="icono" data-accion="adjuntar" aria-label="Adjuntar póliza"><svg viewBox="0 0 20 20"><use href="#i-mas"/></svg></button>
        <span class="aviso-caja" id="aviso-caja" role="status"></span>
        <div class="modelo-caja">
          <button type="button" class="modelo" id="modelo" aria-haspopup="true" aria-expanded="false"><span id="modelo-nombre">Opus Dei 4.7</span><svg viewBox="0 0 20 20"><use href="#i-baja"/></svg></button>
          <div class="modelos" id="modelos" hidden></div>
        </div>
        <button class="enviar" id="enviar" aria-label="Enviar" disabled><svg viewBox="0 0 20 20"><use href="#i-sube"/></svg></button>
      </div>
    </form>
    <div class="fichas-rapidas">
      <button data-accion="carne"><svg viewBox="0 0 20 20"><use href="#i-carne"/></svg>Sacarme el carné</button>
      <button data-pide="permiso"><svg viewBox="0 0 20 20"><use href="#i-presa"/></svg>Inaugurar algo</button>
      <button data-pide="nodo"><svg viewBox="0 0 20 20"><use href="#i-cine"/></svg>Ver el noticiario</button>
      <button data-pide="bando"><svg viewBox="0 0 20 20"><use href="#i-doc"/></svg>Redactar un bando</button>
      <button data-pide="comparativa"><svg viewBox="0 0 20 20"><use href="#i-tabla"/></svg>Comparar regímenes</button>
    </div>
    <button class="bando-hoy" id="bando-hoy"><span class="bando-hoy-escudo" id="bando-hoy-escudo"></span><span><b></b><span></span></span></button>
    <p class="letra-pequena">Claudillo no se equivoca nunca. Si se equivoca, se ha equivocado usted. <span>Web de parodia, sin relación con Anthropic.</span> <a href="/legal.php">Aviso legal y privacidad</a></p>
  </div>
</main>

<aside class="documento" id="documento" aria-label="Documento" hidden></aside>
<section class="premio" id="premio" role="status" hidden>
  <span class="premio-sobre" aria-hidden="true"></span>
  <p><b>Ha difundido usted la palabra.</b> Tenga un sobre de cromos. No lo agite.</p>
  <a href="/cromos/">Abrirlo</a>
  <button class="icono" data-accion="premio" aria-label="Ahora no"><svg viewBox="0 0 20 20"><use href="#i-cierra"/></svg></button>
</section>
<div class="sr" id="anuncio" aria-live="polite"></div>

<?php if ($yo && $yo['album']): ?><script type="application/json" id="mi-album"><?= a_json(cromos_estado($yo['album']), JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<?php endif ?>
<script type="application/json" id="datos"><?= a_json($datos, JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<script src="<?= recurso('assets/js/mascota.js') ?>"></script>
<script src="<?= recurso('assets/js/escenas.js') ?>"></script>
<script src="<?= recurso('assets/js/nodo.js') ?>"></script>
<script src="<?= recurso('assets/js/pintor.js') ?>"></script>
<script src="<?= recurso('assets/js/sonidos.js') ?>"></script>
<script src="<?= recurso('assets/js/secretos.js') ?>"></script>
<script src="<?= recurso('assets/js/premio.js') ?>"></script>
<script src="<?= recurso('assets/js/foto.js') ?>"></script>
<script src="<?= recurso('assets/js/carne.js') ?>"></script>
<script src="<?= recurso('assets/js/app.js') ?>"></script>
</body>
</html>
<?php
// Con la página ya entregada, se prepara el bando de mañana sin hacer esperar a nadie
if (function_exists('fastcgi_finish_request')) {
    fastcgi_finish_request();
    ignore_user_abort(true);
    try {
        prepara_manana(ajustes());
        cuentas_limpia(ajustes());
    } catch (PDOException) {
        // sin base de datos no hay nada que preparar
    }
}
