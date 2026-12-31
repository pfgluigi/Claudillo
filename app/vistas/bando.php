<?php
defined('CLAUDILLO') || exit;
$hay_clave = !empty($ajustes['gemini_clave']);
$clave = $hay_clave ? descifra($ajustes['gemini_clave']) : null;
$modelos = json_decode($ajustes['gemini_modelos'] ?? '[]', true) ?: [];
[$estado, $cuando, $detalle] = explode('|', $ajustes['gemini_estado'] ?? '||', 3);
$dias = ['hoy' => ['Hoy', hoy()], 'manana' => ['Mañana', hoy()->modify('+1 day')]];
$fijos = consulta('SELECT dia, titulo, articulos FROM bandos WHERE LENGTH(dia) = 5 ORDER BY dia')->fetchAll();
$pasados = consulta('SELECT dia, titulo, articulos, origen FROM bandos WHERE LENGTH(dia) = 10 AND dia < ? ORDER BY dia DESC LIMIT 14', [hoy()->format('Y-m-d')])->fetchAll();
?>
<div class="titular"><h1>Bando del día</h1><p>Cambia solo a medianoche. Se comparte en <a class="enlace" href="/?hoy" target="_blank">claudillo.com/?hoy</a></p></div>

<div class="editor">
<?php foreach ($dias as $cual => [$nombre_dia, $d]): $b = bando_de($d); $iso = $d->format('Y-m-d'); $propio = isset($b['dia']) && strlen($b['dia']) === 10; $senalado = array_filter($fijos, fn ($f) => $f['dia'] === $d->format('m-d')); ?>
  <section class="dia-bando">
    <h2><?= $nombre_dia ?>, <?= fecha_larga($d) ?></h2>
    <p class="nota"><?= ORIGENES[$b['origen']] ?><?= $cual === 'manana' && !$propio && !$senalado && $hay_clave ? '. Gemini lo cambiará con la próxima visita a la web' : '' ?></p>
    <div class="papel" data-bando="<?= e(a_json($b)) ?>"></div>
    <form method="post" action="/admin/" class="acciones-bando">
      <?= csrf() ?><input type="hidden" name="dia" value="<?= $cual ?>">
      <?php if ($hay_clave): ?><button class="principal-boton" name="accion" value="bando_gemini" data-espera="Pidiéndolo…">Pedir otro a Gemini</button><?php endif ?>
      <button class="otro-boton" name="accion" value="bando_generador">Otro del generador</button>
      <a href="/admin/?p=bando_editar&amp;dia=<?= $iso ?>">Editar</a>
      <?php if ($propio && $senalado): ?><button class="texto-boton" name="accion" value="bando_senalado">Volver al del día señalado</button><?php endif ?>
    </form>
  </section>
<?php endforeach ?>
</div>

<section class="bloque">
  <h2>Gemini</h2>
  <div class="editor">
    <form method="post" action="/admin/" class="formulario">
      <?= csrf() ?>
      <label><?= $hay_clave ? 'Cambiar la clave' : 'Clave de API' ?>
        <input type="password" name="clave" autocomplete="off" spellcheck="false" required placeholder="<?= $clave ? 'Guardada, acaba en ' . e(substr($clave, -4)) : 'Pégala aquí' ?>">
        <small>Se saca en <a class="enlace" href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">Google AI Studio</a>. Se comprueba al guardarla, se guarda cifrada y no se vuelve a enseñar.</small></label>
      <div class="botonera"><button class="principal-boton" name="accion" value="gemini_clave" data-espera="Comprobándola…">Guardar clave</button></div>
    </form>
    <?php if ($hay_clave): ?>
    <form method="post" action="/admin/" class="formulario">
      <?= csrf() ?>
      <label>Modelo<select name="modelo"><?php foreach ($modelos as $m): ?><option <?= $m === ($ajustes['gemini_modelo'] ?? '') ? 'selected' : '' ?>><?= e($m) ?></option><?php endforeach ?></select></label>
      <label>Indicaciones<textarea name="extra" rows="4" maxlength="1500" placeholder="Por ejemplo: más croquetas y menos ascensores."><?= "\n" . e($ajustes['gemini_extra'] ?? '') ?></textarea><small>Opcional. Se suman a las normas de tono, que no cambian.</small></label>
      <div class="botonera"><button class="otro-boton" name="accion" value="gemini_ajustes">Guardar</button>
        <button class="borrar" name="accion" value="gemini_olvida" data-seguro="¿Quitar la clave? Los bandos saldrán del generador.">Quitar la clave</button></div>
    </form>
    <?php endif ?>
  </div>
  <?php if ($hay_clave && $clave === null): ?><p class="fallo">No puedo leer la clave guardada, seguramente porque ha cambiado config.php. Vuelve a pegarla.</p>
  <?php elseif ($estado === 'mal'): ?><p class="fallo">El último intento falló (<?= (new DateTimeImmutable('@' . (int) $cuando))->setTimezone(new DateTimeZone('Europe/Madrid'))->format('j/n, H:i') ?>): <?= e($detalle) ?></p>
  <?php elseif (!$hay_clave): ?><p class="nota">Sin clave, los bandos salen del generador, que no repite en años.</p><?php endif ?>
</section>

<section class="bloque">
  <div class="herramientas"><h2>Días señalados</h2><a class="otro-boton" href="/admin/?p=bando_editar">Añadir un día</a></div>
  <ul class="lista">
  <?php foreach ($fijos as $f): ?>
    <li><a class="fila" href="/admin/?p=bando_editar&amp;dia=<?= $f['dia'] ?>"><span><?= (int) substr($f['dia'], 3) ?> de <?= MESES[(int) $f['dia']] ?>: <?= e($f['titulo']) ?></span><small><?= e(lineas($f['articulos'])[0] ?? '') ?></small></a>
      <form method="post" action="/admin/" data-confirma="¿Borrar el bando de este día? Ese día saldrá uno automático."><?= csrf() ?><input type="hidden" name="dia" value="<?= $f['dia'] ?>"><button class="borrar" name="accion" value="bando_borrar">Borrar</button></form></li>
  <?php endforeach ?>
  </ul>
</section>

<?php if ($pasados): ?>
<section class="bloque"><h2>Los últimos</h2><ul class="lista">
  <?php foreach ($pasados as $f): ?><li><div class="fila"><span><?= fecha_larga(new DateTimeImmutable($f['dia'])) ?>: <?= e($f['titulo']) ?></span><small><?= ORIGENES[$f['origen']] ?>. <?= e(lineas($f['articulos'])[0] ?? '') ?></small></div></li><?php endforeach ?>
</ul></section>
<?php endif ?>
