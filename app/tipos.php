<?php
defined('CLAUDILLO') || exit;

/* Tipos de respuesta y sus campos. Cada campo: [etiqueta, forma, ayuda]
   formas: linea | texto (varias líneas) | largo | video y escena (selectores de OPCIONES) */
const TIPOS = [
    'texto' => ['Texto', 'Una contestación normal, con o sin vídeo.', [
        'texto' => ['Respuesta', 'largo', ''],
        'video' => ['Vídeo', 'video', ''],
    ]],
    'bando' => ['Bando', 'Un documento que se abre al lado del chat.', [
        'intro' => ['Lo que dice antes', 'linea', ''],
        'titulo' => ['Título del bando', 'linea', ''],
        'subtitulo' => ['Subtítulo', 'linea', ''],
        'articulos' => ['Artículos', 'texto', 'Uno por línea. Se numeran solos.'],
        'cierre' => ['Cierre', 'linea', ''],
    ]],
    'permiso' => ['Permiso', 'Pide permiso para una barbaridad. No se puede denegar.', [
        'intro' => ['Lo que dice antes', 'linea', ''],
        'accion' => ['Claudillo quiere…', 'linea', 'Por ejemplo: inaugurar un pantano'],
        'detalle' => ['Letra técnica', 'linea', 'La línea que imita código, debajo de la acción.'],
        'hecho' => ['Al permitirlo', 'linea', ''],
    ]],
    'censura' => ['Censurada', 'Una respuesta con partes tachadas.', [
        'texto' => ['Respuesta', 'texto', 'Lo que pongas entre [corchetes] sale tachado.'],
        'nota' => ['Nota del censor', 'linea', ''],
    ]],
    'error' => ['Error', 'El servidor ha muerto.', [
        'titulo' => ['Título', 'linea', ''],
        'texto' => ['Explicación', 'texto', ''],
    ]],
    'animacion' => ['Animación', 'Un dibujo a color que se mueve solo en el chat.', [
        'intro' => ['Lo que dice antes', 'linea', ''],
        'escena' => ['Escena', 'escena', ''],
        'pie' => ['Pie', 'linea', 'Sale en pequeño debajo del dibujo.'],
    ]],
    'nodo' => ['Noticiario animado', 'Un dibujo en blanco y negro, con sonido y tus subtítulos.', [
        'escena' => ['Escena', 'escena', ''],
        'intro' => ['Lo que dice antes', 'linea', ''],
        'titulo' => ['Título', 'linea', ''],
        'subtitulos' => ['Subtítulos', 'texto', 'Uno por línea. Cada uno dura unos cuatro segundos.'],
    ]],
];

/* Las opciones de cada selector. La primera es la que sale por defecto.
   En «video» vale también uno concreto: v y su número, como v12. */
const OPCIONES = [
    'video' => [
        'azar' => 'A veces, según la frecuencia de la sección Vídeos',
        'siempre' => 'Siempre',
        'nunca' => 'Nunca',
    ],
    'escena' => [
        'pantano' => 'Inaugura un pantano sin agua',
        'rojo' => 'Detiene a un rojo (un tomate)',
        'pesca' => 'Pesca con ayuda de un buzo',
        'desfile' => 'Desfila con la cabra y las gallinas',
        'balcon' => 'Da un discurso a un público de cartón',
        'medallas' => 'Se pone medallas hasta caerse',
        'siesta' => 'Duerme la siesta de Estado',
        'tijeras' => 'Censura una película a tijeretazos',
        'bar' => 'Arregla España en la barra de un bar',
    ],
];

/** Recoge los campos de un tipo desde un formulario. Devuelve [contenido, error]. */
function lee_contenido(string $tipo, array $form): array
{
    $contenido = [];
    foreach (TIPOS[$tipo][2] as $campo => [$etiqueta, $forma]) {
        $valor = is_string($form[$campo] ?? null) ? trim(str_replace("\r\n", "\n", $form[$campo])) : '';
        if (isset(OPCIONES[$forma])) {
            $concreto = $forma === 'video' && preg_match('/^v\d+$/', $valor);
            $valor = $concreto || isset(OPCIONES[$forma][$valor]) ? $valor : array_key_first(OPCIONES[$forma]);
        } elseif ($valor === '') {
            $error ??= "Falta rellenar «{$etiqueta}».";
        }
        $contenido[$campo] = $valor;
    }
    return [$contenido, $error ?? null];
}

/** Si una respuesta sale siempre con vídeo, sea al azar o uno concreto. */
function lleva_video(array $contenido): bool
{
    return !in_array($contenido['video'] ?? 'nunca', ['azar', 'nunca'], true);
}

/** Primera frase de una respuesta, para la lista. */
function resumen(array $contenido): string
{
    $texto = $contenido['texto'] ?? '';
    if (isset($contenido['titulo'])) {
        $texto = rtrim($contenido['titulo'], '.') . '. ' . ($contenido['intro'] ?? $texto);
    } elseif (isset($contenido['accion'])) {
        $texto = 'Quiere ' . $contenido['accion'] . '. ' . $contenido['intro'];
    }
    return mb_strimwidth(trim(preg_replace('/[|\s]+/u', ' ', str_replace(['*', '`'], '', $texto))), 0, 150, '…');
}
