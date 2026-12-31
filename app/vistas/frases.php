<?php
defined('CLAUDILLO') || exit;
$bloques = [
    'pensando' => ['Mientras piensa', 'Van saliendo junto al contador de tokens. Los puntos suspensivos se ponen solos.', 14],
    'pensamientos' => ['Lo que ha reflexionado', 'Sale al desplegar «Ha reflexionado durante 36 años». Donde pongas {q} aparece lo que escribió la persona.', 8],
    'saludos' => ['Titulares de la portada', 'Sale uno al azar en cada visita.', 5],
    'cargos' => ['Cargos del carné', 'Así: «rasgo: Cargo | frase». Los rasgos salen del examen y son pantano, siesta, cuñado, tomate, tijeras y gallina. Sin rasgo, le puede tocar a cualquiera.', 14],
];
?>
<div class="titular"><h1>Frases</h1><p>Una por línea.</p></div>
<form method="post" action="/admin/" class="formulario ancho">
  <?= csrf() ?>
  <?php foreach ($bloques as $clave => [$etiqueta, $ayuda, $filas]): ?>
    <label><?= $etiqueta ?><small><?= e($ayuda) ?></small><textarea name="<?= $clave ?>" rows="<?= $filas ?>"><?= "\n" . e($ajustes[$clave]) ?></textarea></label>
  <?php endforeach ?>
  <label>Cuándo hace caso<small>Si alguien escribe una palabra clave, cuántas veces contesta con una respuesta sobre ese tema. El resto, al azar.</small>
    <span class="frecuencia"><output id="tema"><?= (int) $ajustes['prob_tema'] ?></output> % de las veces</span>
    <input type="range" name="prob_tema" min="0" max="100" step="5" value="<?= (int) $ajustes['prob_tema'] ?>" data-muestra="tema"></label>
  <div class="botonera"><button class="principal-boton" name="accion" value="frases_guardar">Guardar frases</button></div>
</form>
