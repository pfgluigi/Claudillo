<?php
defined('CLAUDILLO') || exit;
$lista = consulta('SELECT * FROM videos ORDER BY id DESC')->fetchAll();
$frecuencia = (int) ajustes()['prob_video'];
?>
<div class="titular">
  <h1>Vídeos</h1>
  <p>Claudillo saca uno al azar cuando le apetece.</p>
</div>

<div class="editor">
  <form method="post" action="/admin/" class="formulario">
    <h2><?= $v['id'] ? 'Editar vídeo' : 'Añadir un vídeo' ?></h2>
    <?= csrf() ?>
    <input type="hidden" name="id" value="<?= (int) $v['id'] ?>">
    <label>Enlace<textarea name="url" rows="3" required placeholder="https://www.youtube.com/watch?v=…"><?= "\n" . e($v['url']) ?></textarea>
      <small>YouTube, Vimeo, Archive.org o un archivo .mp4. De otras webs, como RTVE, pega el código de «insertar». Para empezar en el minuto 1:30 de YouTube, añade <code>&amp;t=90</code>.</small></label>
    <label>Título<input name="titulo" maxlength="200" required value="<?= e($v['titulo']) ?>"><small>Se lee en la carátula, antes de darle al play.</small></label>
    <?php if ($fallo): ?><p class="fallo" role="alert"><?= e($fallo) ?></p><?php endif ?>
    <div class="botonera">
      <button class="principal-boton" name="accion" value="video_guardar"><?= $v['id'] ? 'Guardar' : 'Añadir' ?></button>
      <?php if ($v['id']): ?><a href="/admin/?p=videos">Cancelar</a><?php endif ?>
    </div>
  </form>

  <form method="post" action="/admin/" class="formulario">
    <h2>Con qué frecuencia salen</h2>
    <?= csrf() ?>
    <label><span class="frecuencia"><output id="frecuencia"><?= $frecuencia ?></output> % de las respuestas de texto</span>
      <input type="range" name="prob_video" min="0" max="100" step="5" value="<?= $frecuencia ?>" data-muestra="frecuencia">
      <small>No afecta a las respuestas marcadas como «Siempre» o «Nunca» con vídeo.</small></label>
    <div class="botonera"><button class="otro-boton" name="accion" value="video_frecuencia">Guardar frecuencia</button></div>
  </form>
</div>

<?php if (!$lista): ?>
  <p class="vacio">Todavía no hay vídeos. Hasta que añadas uno, el noticiario pone el dibujo animado.</p>
<?php endif ?>
<ul class="lista">
<?php foreach ($lista as $f): ?>
  <li id="v<?= $f['id'] ?>" class="<?= $f['activo'] ? '' : 'apagada' ?>">
    <form method="post" action="/admin/">
      <?= csrf() ?><input type="hidden" name="id" value="<?= $f['id'] ?>"><input type="hidden" name="accion" value="video_activar">
      <button class="interruptor" role="switch" aria-checked="<?= $f['activo'] ? 'true' : 'false' ?>" name="valor" value="<?= $f['activo'] ? 0 : 1 ?>" aria-label="Puede salir en el chat"></button>
    </form>
    <a class="fila" href="/admin/?p=videos&amp;id=<?= $f['id'] ?>">
      <span><?= e($f['titulo']) ?></span>
      <small><?= e(parse_url($f['embed'], PHP_URL_HOST)) ?></small>
    </a>
    <button type="button" class="probar" data-video="<?= e(a_json(['titulo' => $f['titulo'], 'embed' => $f['embed'], 'directo' => (bool) $f['directo'], 'vertical' => (bool) $f['vertical']])) ?>">Probar</button>
    <form method="post" action="/admin/" data-confirma="¿Borrar este vídeo de la lista? No se puede deshacer.">
      <?= csrf() ?><input type="hidden" name="id" value="<?= $f['id'] ?>">
      <button class="borrar" name="accion" value="video_borrar">Borrar</button>
    </form>
  </li>
<?php endforeach ?>
</ul>
