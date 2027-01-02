# Claudillo

Parodia de un chat con inteligencia artificial. No hay IA: se finge pensar y se
suelta una respuesta al azar. Sin relación con Anthropic.

PHP y MySQL, sin dependencias ni compilación. Lo que llega a `main` se publica solo.

## Poner en marcha el panel

1. Crea una base de datos MySQL.
2. Copia `config.ejemplo.php` como `config.php`, en la misma carpeta, y rellénalo.
   No está en Git, así que el despliegue no lo toca.
3. Entra en `/admin` y crea tu usuario con el código que hayas puesto en `config.php`.
   Las tablas y las respuestas de fábrica se crean solas.

Sin `config.php`, o si MySQL no responde, la web sigue funcionando con `datos/semilla.json`.

¿Contraseña olvidada? Borra tu fila de la tabla `usuarios` y vuelve a entrar en `/admin`:
te dejará crear el usuario otra vez, sin perder las respuestas.

## Añadir respuestas por tandas

Cada archivo de `datos/tandas/` entra solo en la base de datos tras desplegarse, una única vez.
Para añadir más, crea otro archivo (`002-….json`); cambiar uno que ya entró no hace nada.
Además de `respuestas`, una tanda puede traer `videos`, `cargos`, `preguntas`, `referendos_nuevos` y `cambios` de frases.
Cada respuesta puede llevar `claves`, las palabras que la hacen más probable.

## Dónde está cada cosa

- `index.php`: el chat.
- `admin/index.php` y `app/vistas/`: el panel.
- `app/tipos.php`: los tipos de respuesta y sus campos.
- `app/enlaces.php` e `imagen.php`: el enlace de cada respuesta (`/?r=123`) y su miniatura. Usa GD; sin él, sale la general.
- `app/bandos.php`: el bando del día. `datos/generador.json` son las piezas del generador y `datos/fechas.json`, los días señalados de fábrica.
- `app/gemini.php`: la petición a la API de Gemini, las normas de tono y la revisión de lo que contesta, para el bando y para el guionista de respuestas.
- `app/referendo.php`: el referéndum del día.
- `cromos/index.php`: los cromos. `cromos/api.php` abre sobres, cambia repetidas y da los secretos; las reglas y las probabilidades están en `app/cromos.php`. El álbum vive en el navegador de cada uno, firmado por el servidor con la clave `cromos_llave` de la tabla `ajustes`: si se pierde, los álbumes dejan de valer.
- `assets/cromos/`: los dibujos y textos de cada cromo (`cartas.js`, `lote1.js` a `lote4.js`, `negras.js`), la apertura de sobres (`sobre.js`) y el álbum (`album.js`). `series.js` dice qué cromos lleva cada serie, en qué orden y qué día sale; una serie nueva es otra entrada al final. Al añadir o cambiar cromos o series hay que pasar `node herramientas/cromos.js`, que rehace `datos/cromos.json` y las miniaturas.
- `cuenta/index.php` y `cuenta/api.php`: las cuentas. Se entra con un código que llega al correo; no hay contraseñas. Las reglas están en `app/cuentas.php`, el envío por SMTP en `app/correo.php`, y se configuran y se abren en el panel, en Registro. Mientras están cerradas no se ven en ningún sitio.
- `assets/js/premio.js`: los sobres que esperan, para el menú del chat y para los cromos.
- `legal.php`: aviso legal. Si la web empieza a guardar o enviar algo nuevo, hay que contarlo ahí.
- `assets/js/sonidos.js` y `secretos.js`: los efectos y las palabras que los disparan.
- `app/carne.php`: cargos, examen y textos del carné.
- `app/contadores.php` y `suma.php`: las estadísticas. Solo totales por día, sin datos de nadie.
- `app/videos.php`: qué enlaces de vídeo se aceptan.
- `assets/js/app.js`: el motor del chat. `pintor.js` dibuja las respuestas, `nodo.js` los vídeos y el noticiario, `escenas.js` las animaciones, `foto.js` la imagen para compartir, `carne.js` el carné (`/?carne`) y `mascota.js` la mascota.
- `assets/fonts/`: cada letra con su licencia al lado (OFL, y Apache la Special Elite).

Para probar en local: `php -S localhost:8000`
