<?php
/* Los cromos: abrir sobres y el álbum. Con ?c=23&a=oro se enseña ese, que es lo que se comparte. */
require __DIR__ . '/../app/nucleo.php';
require __DIR__ . '/../app/cuentas.php';

['abiertas' => $hay_cuentas, 'yo' => $yo] = cuentas_visita();
$ver = cromo_publico($_GET['c'] ?? null, $_GET['a'] ?? null);
$manana = hoy()->modify('+1 day');
$datos = [
    'segundos' => $manana->getTimestamp() - time(),
    'retos' => cromos_retos(cromos_nuevo()),
    'ver' => $ver,
    'cuenta' => $yo !== null,
];
$acabados = ['normal' => 'Rara de la serie', 'holo' => 'Holográfica', 'full' => 'Full art', 'nodo' => 'Noticiario', 'censurada' => 'Censurada', 'oro' => 'Generalísima'];
$subseries = ['instantanea' => 'Instantánea', 'parte' => 'El Parte', 'expediente' => 'Expediente', 'esquela' => 'Esquela', 'artista' => 'Artista invitado', 'chocolate' => 'Chocolates La Cabra', 'cartel' => 'Cartel de cine', 'firmada' => 'Firmada', 'reliquia' => 'Reliquia', 'desplegable' => 'Desplegable'];
$mini = $ver ? [
    'url' => WEB . '/cromos/?c=' . rawurlencode($ver['n']) . (in_array($ver['acabado'], ['normal', 'unica'], true) ? '' : '&a=' . $ver['acabado']),
    'titulo' => "Me ha tocado «{$ver['nombre']}»",
    'texto' => 'Abra usted su sobre, que son gratis. Cromos de Claudillo. Parodia.',
    'imagen' => WEB . '/imagen.php?cromo=' . rawurlencode($ver['n']) . '&a=' . $ver['acabado'] . '&v=' . crc32($ver['nombre']),
    'alt' => "El cromo «{$ver['nombre']}»",
] : [
    'url' => WEB . '/cromos/',
    'titulo' => 'Los cromos de Claudillo',
    'texto' => 'Un sobre gratis al día, una serie nueva cada mes y una cabra. Parodia.',
    'imagen' => WEB . recurso('assets/img/compartir-cromos.png'),
    'alt' => 'Un abanico de cromos de Claudillo',
];
$tabla = function (string $titulo, array $pesos) use ($acabados, $subseries): void {
    echo '<table><caption>' . $titulo . '</caption><tbody>';
    foreach ($pesos as $k => $p) {
        echo '<tr><th scope="row">' . ($acabados[$k] ?? $subseries[$k]) . '</th><td>' . str_replace('.', ',', (string) $p) . ' %</td></tr>';
    }
    echo '</tbody></table>';
};
header('Cache-Control: no-cache, private');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: strict-origin-when-cross-origin');
?>
<!DOCTYPE html>
<html lang="es" data-dia="<?= cromos_hoy() ?>">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cromos de Claudillo</title>
<meta name="description" content="Abra un sobre gratis al día y complete la serie antes de que salga la siguiente. Parodia.">
<link rel="icon" type="image/svg+xml" href="<?= recurso('assets/img/icono.svg') ?>">
<link rel="apple-touch-icon" href="<?= recurso('assets/img/icono-180.png') ?>">
<link rel="canonical" href="<?= WEB ?>/cromos/">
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
<link rel="preload" href="/assets/fonts/alfa-slab-one.woff2" as="font" type="font/woff2" crossorigin>
<?php foreach (['cromos/letras', 'css/escenas', 'cromos/cartas', 'cromos/subseries', 'cromos/pagina'] as $css): ?>
<link rel="stylesheet" href="<?= recurso("assets/$css.css") ?>">
<?php endforeach ?>
</head>
<body>
<p id="no-guarda" hidden>Este navegador no deja guardar nada. Puede abrir sobres, pero al cerrar se perderán.</p>
<main>
<section class="teatro" id="teatro" aria-label="Abrir un sobre">
  <canvas></canvas>
  <div class="telon izq"></div><div class="telon der"></div><div class="foco"></div>
  <header class="barra">
    <div><a class="vuelve" href="/">← Volver al chat</a><h1>Cromos de Claudillo</h1></div>
    <div class="mandos"><button id="sonido" aria-pressed="true">Sonido: sí</button></div>
  </header>
  <p class="caja" hidden></p>
  <div class="hueco"></div>
  <p class="rotulo" aria-live="polite"></p>
  <p class="pista" role="status"></p>
  <div class="fogonazo-luz"></div>
</section>

<section class="banda album" id="album">
  <div class="ancho">
    <div class="cabeza"><h2>Su álbum</h2></div>
    <div class="series" id="series" role="group" aria-label="Elegir serie"></div>
    <div class="resumen-serie"><p id="llevas"></p><button class="rojo" id="premio-serie" hidden>Recoger el premio</button></div>
    <div class="barra-album">
      <div class="elige" id="modo" role="group" aria-label="Qué ver"><button data-m="todos">Todo el álbum</button><button data-m="tengo">Los que tengo</button><button data-m="repes">Repetidos</button></div>
      <label for="busca">Buscar en todas las series</label><input id="busca" type="search" placeholder="Cabra, pantano, croqueta…" autocomplete="off">
    </div>
    <div class="elige" id="familias" role="group" aria-label="Filtrar por familia"></div>
    <p class="nada" id="nada" hidden></p>
    <div class="hojas" id="hojas" style="margin-top:20px"></div>
    <div class="mas"><button id="ver-mas"></button></div>
  </div>
</section>

<section class="banda reparto" id="sobres">
  <div class="ancho dos">
    <div>
      <div class="cabeza" style="margin-bottom:22px"><h2>Cómo se consiguen sobres</h2></div>
      <ul class="lista-sobres">
        <li><b>1</b><strong>Cada día, por entrar</strong><span>Sale a medianoche y aguanta tres días sin abrir.</span></li>
        <li><b>+1</b><strong>Cada día, por compartir algo</strong><span>Un cromo, el bando, el referéndum, su carné, una denuncia o una respuesta.</span></li>
        <li><b>+1</b><strong>Cada siete días seguidos</strong><div><span>Con holográfica segura.</span><div class="racha" id="racha" role="img"></div></div></li>
      </ul>
      <p style="margin-top:18px">No se venden, ni se venderán.</p>
    </div>
    <div class="trato">
      <h2>El estraperlo</h2>
      <p>Detrás de la cortina le cambian cinco repetidas, de la serie que sean, por un cromo que le falte. Se llevan las menos valiosas y nunca la última que le quede.</p>
      <p><strong id="sobran"></strong></p>
      <p id="cambia-de" hidden><label for="cambia-serie">Que sea de la serie</label> <select id="cambia-serie"></select></p>
      <button id="cambia">Cambiar cinco por uno</button>
      <div id="cabra-trato" aria-hidden="true"></div>
    </div>
  </div>
</section>

<section class="banda secretos" id="secretos">
  <div class="ancho">
    <div class="cabeza"><h2>Seis secretos</h2><p>No salen en ningún sobre y se pasan del total de la serie. Se ganan.</p></div>
    <ol id="retos"></ol>
  </div>
</section>

<section class="banda guarda" id="guarda">
  <div class="ancho">
    <div class="dos">
<?php if ($yo): ?>
      <div><h3>Su álbum está a salvo</h3>
        <p>Está guardado en su cuenta, <?= e($yo['correo']) ?>. Entre con ese correo desde cualquier aparato y ahí estará.</p>
        <div class="botones"><a class="boton fuerte" href="/cuenta/">Su cuenta</a></div></div>
      <div><h3>Una copia, por si acaso</h3>
        <p>También puede llevárselo en un enlace. Quien tenga el enlace puede ver el álbum.</p>
        <div class="botones"><button id="lleva">Llevarme el álbum</button></div>
        <p id="nota-lleva" role="status"></p></div>
<?php else: ?>
      <div><h3>Su álbum vive en este navegador</h3>
        <p>No lo guardamos nosotros. Si borra los datos del navegador o entra en incógnito, no estará, y en iPhone Safari puede borrarlo si pasa una semana sin venir. Llévese una copia de vez en cuando: es un enlace con todos sus cromos dentro, que se abre en cualquier aparato. Quien tenga el enlace tiene el álbum.</p>
        <div class="botones"><button class="fuerte" id="lleva">Llevarme el álbum</button><button id="borra">Borrarlo</button></div>
        <p id="nota-lleva" role="status"></p></div>
<?php if ($hay_cuentas): ?>
      <div><h3>Póngalo a salvo</h3>
        <p>Con una cuenta lo tendrá en todos sus aparatos y no se perderá aunque borre el navegador. Solo pedimos un correo, para mandarle el código con el que se entra. Es gratis y los cromos que ya tiene se van con usted.</p>
        <div class="botones"><a class="boton fuerte" href="/cuenta/">Abrir una cuenta</a></div></div>
<?php else: ?>
      <div><h3>Pronto, con cuenta</h3>
        <p>Podrá abrir una cuenta para tener siempre guardados su álbum, sus chats y su graduación, entre desde donde entre. Será gratis y solo servirá para eso. Los cromos que consiga hasta entonces se irán con usted.</p></div>
<?php endif; endif ?>
    </div>
    <details class="odds"><summary>Qué puede tocar en un sobre</summary>
      <p>Cinco cromos de la serie que elija: tres normales, comunes o poco comunes; el cuarto, de una subserie; y el quinto, el bueno. El primer sobre de bienvenida y el de los siete días llevan holográfica segura. Si una serie no trae de algo, como el desplegable, su parte se reparte entre lo demás.</p>
      <div class="dos"><?php $tabla('Cuarto cromo', CROMOS_CUARTA); $tabla('Quinto cromo', CROMOS_QUINTA) ?></div>
    </details>
  </div>
</section>
</main>
<footer class="pie">Parodia. El ridículo lo hace siempre él. Lo que cuentan los expedientes, las esquelas y los artistas pasó de verdad, o es leyenda y lo dice; lo que opina Claudillo es cosa suya. <a href="/legal.php">Aviso legal y privacidad</a></footer>
<p id="aviso" role="status"></p>

<dialog id="lupa" aria-label="Cromo en grande"><button class="cierra" id="cierra-lupa">Cerrar</button><div class="grande" id="grande"></div><div class="elige" id="acabado-lupa" role="group" aria-label="Acabado"></div>
  <div class="pasa-fila"><button class="fuerte" id="comparte">Compartir este cromo</button><button class="fuerte" id="ajeno" hidden>Abrir mis sobres, que son gratis</button></div>
  <div class="pasa"><button id="antes" aria-label="Cromo anterior">Anterior</button><span id="cual"></span><button id="despues" aria-label="Cromo siguiente">Siguiente</button></div></dialog>
<dialog id="duda"><h2></h2><p></p><div class="botones"></div></dialog>

<?php if ($yo && $yo['album']): ?><script type="application/json" id="mi-album"><?= a_json(cromos_estado($yo['album']), JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<?php endif ?>
<script type="application/json" id="datos"><?= a_json($datos, JSON_HEX_TAG | JSON_HEX_AMP) ?></script>
<?php foreach (['js/mascota', 'js/escenas', 'js/premio', 'cromos/series', 'cromos/cartas', 'cromos/arte', 'cromos/lote1', 'cromos/lote2', 'cromos/lote3', 'cromos/negras', 'cromos/subseries', 'cromos/lote4', 'cromos/cromo', 'cromos/efectos', 'cromos/sobre', 'cromos/album'] as $js): ?>
<script src="<?= recurso("assets/$js.js") ?>"></script>
<?php endforeach ?>
</body>
</html>
