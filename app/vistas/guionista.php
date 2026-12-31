<?php
defined('CLAUDILLO') || exit;
$hay_clave = !empty($ajustes['gemini_clave']);
?>
<div class="titular"><h1>Guionista</h1><p>Gemini propone respuestas y tú eliges. Ninguna sale en el chat hasta que la guardas.</p></div>
<?php if (!$hay_clave): ?>
<p class="vacio">Hace falta la clave de Gemini. Ponla en <a class="enlace" href="/admin/?p=bando">Bando</a>.</p>
<?php else: ?>
<form method="post" action="/admin/" class="guion-pide">
  <?= csrf() ?>
  <label>Sobre qué<input name="tema" maxlength="200" required value="<?= e($guion['tema']) ?>" placeholder="el alquiler, la suegra, los patinetes…" <?= $guion['propuestas'] ? '' : 'autofocus' ?>></label>
  <label>Tono<select name="tono"><?php foreach (TONOS as $clave => [$n]): ?><option value="<?= $clave ?>" <?= $clave === $guion['tono'] ? 'selected' : '' ?>><?= $n ?></option><?php endforeach ?></select></label>
  <label>Cuántas<select name="cuantas"><?php foreach ([5, 10, 15] as $n): ?><option <?= $n === $guion['cuantas'] ? 'selected' : '' ?>><?= $n ?></option><?php endforeach ?></select></label>
  <button class="principal-boton" name="accion" value="guion_pedir" data-espera="Escribiendo…"><?= $guion['propuestas'] ? 'Pedir otras' : 'Escribir' ?></button>
</form>
<?php if ($guion['propuestas']): ?>
<form method="post" action="/admin/" id="propuestas">
  <?= csrf() ?>
  <ul class="propuestas">
  <?php foreach ($guion['propuestas'] as $i => $p): ?>
    <li>
      <input type="checkbox" name="elegida[<?= $i ?>]" value="1" aria-label="Guardar la propuesta <?= $i + 1 ?>">
      <div class="campos">
        <textarea name="texto[<?= $i ?>]" rows="6" aria-label="Texto"><?= "\n" . e($p['texto']) ?></textarea>
        <input name="claves[<?= $i ?>]" value="<?= e($p['claves']) ?>" aria-label="Palabras clave">
      </div>
      <div class="cuerpo"></div>
    </li>
  <?php endforeach ?>
  </ul>
  <div class="barra-fija"><button class="principal-boton" name="accion" value="guion_guardar">Guardar las marcadas</button><button class="borrar" name="accion" value="guion_descartar" data-seguro="¿Descartar todas las propuestas?">Descartar todas</button></div>
</form>
<?php endif ?>
<?php endif ?>
