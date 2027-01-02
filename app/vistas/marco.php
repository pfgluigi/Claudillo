<?php
defined('CLAUDILLO') || exit;
$dentro = isset($_SESSION['id']);
$secciones = ['respuestas' => ['', 'Respuestas'], 'guionista' => ['?p=guionista', 'Guionista'], 'videos' => ['?p=videos', 'Vídeos'], 'frases' => ['?p=frases', 'Frases'], 'bando' => ['?p=bando', 'Bando'], 'referendo' => ['?p=referendo', 'Referéndum'], 'carne' => ['?p=carne', 'Carné'], 'registro' => ['?p=registro', 'Registro'], 'estadisticas' => ['?p=estadisticas', 'Estadísticas'], 'cuenta' => ['?p=cuenta', 'Cuenta']];
$seccion = ['respuesta' => 'respuestas', 'cargo' => 'carne', 'pregunta' => 'carne', 'bando_editar' => 'bando'][$nombre] ?? $nombre;
?>
<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title><?= e($titulo) ?> · Claudillo</title>
<link rel="icon" type="image/svg+xml" href="<?= recurso('assets/img/icono.svg') ?>">
<link rel="stylesheet" href="<?= recurso('assets/css/claudillo.css') ?>">
<link rel="stylesheet" href="<?= recurso('assets/css/escenas.css') ?>">
<link rel="stylesheet" href="<?= recurso('assets/css/carne.css') ?>">
<link rel="stylesheet" href="<?= recurso('assets/css/admin.css') ?>">
</head>
<body class="admin <?= $dentro ? 'dentro' : 'puerta' ?>">
<?php if ($dentro): ?>
<header class="cabecera">
  <a class="marca" href="/admin/">Claudillo</a>
  <nav aria-label="Secciones">
    <?php foreach ($secciones as $clave => [$enlace, $texto]): ?>
      <a href="/admin/<?= $enlace ?>" <?= $clave === $seccion ? 'aria-current="page"' : '' ?>><?= $texto ?></a>
    <?php endforeach ?>
  </nav>
  <div class="cabecera-fin">
    <a href="/" target="_blank">Ver la web</a>
    <form method="post" action="/admin/"><?= csrf() ?><button name="accion" value="salir">Salir</button></form>
  </div>
</header>
<?php endif ?>
<main class="contenido">
<?php if ($aviso): ?>
  <p class="aviso <?= $aviso[1] ? 'mal' : '' ?>" role="status"><?= e($aviso[0]) ?></p>
<?php endif ?>
<?php if ($dentro && $seccion !== 'cuenta' && (ajustes()['legal_correo'] ?? '') === ''): ?>
  <p class="aviso">Falta tu contacto en el aviso legal. <a class="enlace" href="/admin/?p=cuenta">Ponerlo</a></p>
<?php endif ?>
<?php require __DIR__ . "/$nombre.php" ?>
</main>
<script src="<?= recurso('assets/js/mascota.js') ?>"></script>
<script src="<?= recurso('assets/js/escenas.js') ?>"></script>
<script src="<?= recurso('assets/js/nodo.js') ?>"></script>
<script src="<?= recurso('assets/js/pintor.js') ?>"></script>
<script src="<?= recurso('assets/js/carne.js') ?>"></script>
<script src="<?= recurso('assets/js/admin.js') ?>"></script>
</body>
</html>
