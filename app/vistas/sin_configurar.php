<?php
defined('CLAUDILLO') || exit;
$textos = [
    'falta' => 'Falta el archivo config.php. Copia config.ejemplo.php con ese nombre, en la misma carpeta, y rellena los datos de la base de datos.',
    'roto' => 'config.php existe, pero no se puede leer. Suele ser una comilla o una coma que falta. Si la contraseña lleva una comilla simple, escríbela como \\\'.',
    'codigo' => 'En config.php falta el codigo_instalacion, o tiene menos de 8 caracteres.',
    '1045' => 'MySQL rechaza el usuario o la contraseña de config.php.',
    '1044' => 'Ese usuario de MySQL no tiene permiso sobre la base de datos de config.php.',
    '1049' => 'La base de datos que pone en config.php no existe.',
    '2002' => 'No encuentro MySQL en el servidor que pone en config.php. Prueba con 127.0.0.1 en vez de localhost.',
];
?>
<div class="portero" data-mascota="llora"></div>
<h1><?= e($titulo) ?></h1>
<p class="intro"><?= e($textos[$motivo] ?? "La base de datos da el error $motivo. El detalle está en el registro de errores de PHP.") ?></p>
<p class="intro">Mientras tanto, la web sigue funcionando con las respuestas de fábrica.</p>
