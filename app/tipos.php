<?php
defined('CLAUDILLO') || exit;

/* Tipos de respuesta y sus campos. Cada campo: [etiqueta, forma, ayuda]
   formas: linea | texto (varias líneas) | largo | video (selector) */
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
    'nodo' => ['Noticiario animado', 'El dibujo animado del pantano, con tus subtítulos.', [
        'intro' => ['Lo que dice antes', 'linea', ''],
        'titulo' => ['Título', 'linea', ''],
        'subtitulos' => ['Subtítulos', 'texto', 'Uno por línea. La cinta se corta en el último.'],
    ]],
];

const VIDEO_OPCIONES = [
    'azar' => 'A veces, según la frecuencia de la sección Vídeos',
    'siempre' => 'Siempre',
    'nunca' => 'Nunca',
];

/** Recoge los campos de un tipo desde un formulario. Devuelve [contenido, error]. */
function lee_contenido(string $tipo, array $form): array
{
    $contenido = [];
    foreach (TIPOS[$tipo][2] as $campo => [$etiqueta, $forma]) {
        $valor = is_string($form[$campo] ?? null) ? trim(str_replace("\r\n", "\n", $form[$campo])) : '';
        if ($forma === 'video') {
            $valor = isset(VIDEO_OPCIONES[$valor]) ? $valor : 'azar';
        } elseif ($valor === '') {
            $error ??= "Falta rellenar «{$etiqueta}».";
        }
        $contenido[$campo] = $valor;
    }
    return [$contenido, $error ?? null];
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
    return mb_strimwidth(trim(preg_replace('/[*`|\s]+/u', ' ', $texto)), 0, 150, '…');
}
