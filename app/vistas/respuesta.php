<?php
defined('CLAUDILLO') || exit;
[$nombre_tipo, $explica, $campos] = TIPOS[$r['tipo']];
?>
<div class="titular">
  <h1><?= $r['id'] ? 'Editar respuesta' : 'Nueva respuesta' ?></h1>
  <p><?= e($nombre_tipo) ?>. <?= e($explica) ?></p>
</div>

<?php if (!$r['id']): ?>
<nav class="tipos" aria-label="Tipo de respuesta">
  <?php foreach (TIPOS as $clave => [$n]): ?>
    <a href="/admin/?p=respuesta&amp;tipo=<?= $clave ?>" <?= $clave === $r['tipo'] ? 'aria-current="page"' : '' ?>><?= $n ?></a>
  <?php endforeach ?>
</nav>
<?php endif ?>

<div class="editor">
  <form method="post" action="/admin/" class="formulario" id="editor" data-tipo="<?= e($r['tipo']) ?>">
    <?= csrf() ?>
    <input type="hidden" name="id" value="<?= (int) $r['id'] ?>">
    <input type="hidden" name="tipo" value="<?= e($r['tipo']) ?>">
    <?php foreach ($campos as $campo => [$etiqueta, $forma, $ayuda]): $valor = $r['contenido'][$campo] ?? ''; ?>
      <label><?= e($etiqueta) ?>
        <?php if ($forma === 'linea'): ?>
          <input name="<?= $campo ?>" value="<?= e($valor) ?>" required>
        <?php elseif (isset(OPCIONES[$forma])): ?>
          <select name="<?= $campo ?>">
            <?php foreach (OPCIONES[$forma] as $clave => $texto): ?><option value="<?= $clave ?>" <?= $clave === $valor ? 'selected' : '' ?>><?= e($texto) ?></option><?php endforeach ?>
            <?php if ($forma === 'video'): ?>
              <optgroup label="Siempre este">
                <?php foreach (consulta('SELECT id, titulo FROM videos ORDER BY id DESC') as $v): ?><option value="v<?= $v['id'] ?>" <?= "v{$v['id']}" === $valor ? 'selected' : '' ?>><?= e($v['titulo']) ?></option><?php endforeach ?>
              </optgroup>
            <?php endif ?>
          </select>
        <?php else: ?>
          <textarea name="<?= $campo ?>" rows="<?= $forma === 'largo' ? 12 : 6 ?>" required><?= "\n" . e($valor) ?></textarea>
        <?php endif ?>
        <?php if ($ayuda): ?><small><?= e($ayuda) ?></small><?php endif ?>
      </label>
      <?php if ($forma === 'largo'): ?>
        <details class="chuleta">
          <summary>Cómo dar formato</summary>
          <dl>
            <dt>**negrita**</dt><dd>Negrita</dd>
            <dt>*cursiva*</dt><dd>Cursiva</dd>
            <dt>1. Primero</dt><dd>Lista numerada, un punto por línea</dd>
            <dt>- Cosa</dt><dd>Lista con puntos</dd>
            <dt>| Uno | Dos |</dt><dd>Tabla. La primera línea es la cabecera</dd>
            <dt>```php</dt><dd>Empieza un trozo de código. Ciérralo con ```</dd>
          </dl>
        </details>
      <?php endif ?>
    <?php endforeach ?>
    <label>Palabras clave
      <input name="claves" value="<?= e($r['claves']) ?>" placeholder="fútbol, liga, penalti*">
      <small>Opcional, separadas por comas. Si alguien escribe una, esta respuesta tiene más papeletas. Dan igual las mayúsculas, las tildes y los plurales; con un asterisco vale cualquier final: «vot*» sirve para voto, votar y votación.</small>
    </label>
    <label class="marca-casilla"><input type="checkbox" name="activa" value="1" <?= $r['activa'] ? 'checked' : '' ?>> Puede salir en el chat</label>
    <?php if ($fallo): ?><p class="fallo" role="alert"><?= e($fallo) ?></p><?php endif ?>
    <div class="botonera">
      <button class="principal-boton" name="accion" value="respuesta_guardar">Guardar</button>
      <a href="/admin/">Cancelar</a>
    </div>
  </form>
  <section class="previa" aria-label="Vista previa">
    <h2>Así se verá</h2>
    <div class="cuerpo" id="previa"></div>
  </section>
</div>
