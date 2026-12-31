<?php defined('CLAUDILLO') || exit ?>
<div class="titular">
  <h1>Respuestas</h1>
  <p><?= $activas ?> de <?= $total ?> pueden salir en el chat</p>
</div>

<div class="herramientas">
  <form class="buscador" method="get" action="/admin/">
    <label class="sr" for="q">Buscar</label>
    <input id="q" type="search" name="q" placeholder="Buscar en las respuestas" value="<?= e($q) ?>">
    <label class="sr" for="tipo">Tipo</label>
    <select id="tipo" name="tipo" data-envia>
      <option value="">Todos los tipos</option>
      <?php foreach (TIPOS as $clave => [$n]): ?><option value="<?= $clave ?>" <?= $clave === $tipo ? 'selected' : '' ?>><?= $n ?></option><?php endforeach ?>
    </select>
    <noscript><button>Filtrar</button></noscript>
  </form>
  <a class="principal-boton" href="/admin/?p=respuesta">Nueva respuesta</a>
</div>

<?php if (!$lista): ?>
  <p class="vacio"><?= $total ? 'Nada coincide con la búsqueda.' : 'No queda ninguna respuesta. Mientras no añadas una, Claudillo dirá «Hoy no recibo».' ?></p>
<?php endif ?>
<ul class="lista">
<?php foreach ($lista as $r): ?>
  <li id="r<?= $r['id'] ?>" class="<?= $r['activa'] ? '' : 'apagada' ?>">
    <form method="post" action="/admin/">
      <?= csrf() ?><input type="hidden" name="id" value="<?= $r['id'] ?>"><input type="hidden" name="accion" value="respuesta_activar">
      <button class="interruptor" role="switch" aria-checked="<?= $r['activa'] ? 'true' : 'false' ?>" name="valor" value="<?= $r['activa'] ? 0 : 1 ?>" aria-label="Puede salir en el chat"></button>
    </form>
    <a class="fila" href="/admin/?p=respuesta&amp;id=<?= $r['id'] ?>">
      <span><?= e(resumen($r['contenido'])) ?></span>
      <small><?= TIPOS[$r['tipo']][0] ?? e($r['tipo']) ?><?= lleva_video($r['contenido']) ? ', siempre con vídeo' : '' ?><?= $r['claves'] !== '' ? '. Si dicen: ' . e($r['claves']) : '' ?></small>
    </a>
    <form method="post" action="/admin/" data-confirma="¿Borrar esta respuesta? No se puede deshacer. Si solo quieres que no salga, apágala.">
      <?= csrf() ?><input type="hidden" name="id" value="<?= $r['id'] ?>">
      <button class="borrar" name="accion" value="respuesta_borrar">Borrar</button>
    </form>
  </li>
<?php endforeach ?>
</ul>
