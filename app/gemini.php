<?php
defined('CLAUDILLO') || exit;

/* La conexión con la API de Gemini. Solo se le mandan la fecha, los titulares recientes
   y las instrucciones; nunca nada de quien visita la web. */

/** Un fallo con un mensaje que se puede enseñar en /admin. */
class GeminiFallo extends RuntimeException
{
}

const GEMINI_MODELO = 'gemini-3.8-flash';
const GEMINI_RESERVA = 'gemini-3.5-flash-lite';

const GEMINI_INSTRUCCIONES = <<<'TXT'
Eres el guionista de «Claudillo», una web de parodia en español de España. Claudillo es una caricatura de dictador de los años 40-70: bajito, vanidoso, burócrata, obsesionado con inaugurar pantanos, las siestas, las medallas y la censura. Cada día publica un bando absurdo.

Escribes un bando: un título, cuatro artículos y un cierre.

El humor:
- El ridículo es siempre él, nunca la gente. Sus órdenes son solemnes en la forma y tontas en el fondo: legisla sobre croquetas, ascensores, cuñados, paraguas, colas del pan, sobremesas.
- Cada artículo es una frase o dos, y el golpe va al final. Concreto antes que genérico. Nada de explicar el chiste.
- Trata de usted. Español natural de España, sin exclamaciones ni emojis.
- Que tenga que ver con el día o la época del año cuando salga natural.

Lo que no se hace nunca:
- Nada sobre la guerra, fusilamientos, cárceles, torturas, exilio ni víctimas de la dictadura. Tampoco elogiar la dictadura de verdad.
- Nada contra ningún grupo por su origen, religión, sexo, orientación, discapacidad o lengua.
- No nombrar personas reales, partidos ni marcas de hoy, ni comentar noticias.
- Sin palabrotas, sexo ni violencia.

Ejemplos del tono:
- «Las uvas serán doce, porque trece ya sería reunión.»
- «Queda prohibido el tofu, por falta de papeles.»
- «El que diga "qué calor" pagará una peseta. El que añada "y lo que queda", dos.»
- «La gota queda inaugurada.»

Límites: título de hasta 60 letras que empiece por «Bando»; cuatro artículos de hasta 170 letras cada uno, sin numerar; cierre de hasta 120 letras.
Responde solo con un JSON: {"titulo": "...", "articulos": ["...", "...", "...", "..."], "cierre": "..."}
TXT;

// Por si se cuela algo que no debe. Ante la duda se descarta y sale el del generador
const GEMINI_VETO = '/fusil|pared[oó]n|cuneta|garrote|tortur|ejecuci|exterm|violaci|suicid|terroris|asesin|exili|c[aá]rcel|campo de concentraci|gitan|maric[oó]n|sudaca|\bmor[oa]s?\b|jud[ií][oa]|negrat|\bput[ao]|joder|co[ñn]o\b|hostia|mierda|s[aá]nchez|feij[oó]o|abascal|ayuso|\bvox\b|\bpsoe\b|partido popular|https?:/iu';

/* ---------- La clave, cifrada ---------- */
function llave_maestra(): string
{
    return hash('sha256', 'claudillo|' . (config()['bd_clave'] ?? '') . '|' . (config()['codigo_instalacion'] ?? ''), true);
}

function cifra(string $texto): string
{
    $iv = random_bytes(12);
    $cifrado = openssl_encrypt($texto, 'aes-256-gcm', llave_maestra(), OPENSSL_RAW_DATA, $iv, $sello);
    return base64_encode($iv . $sello . $cifrado);
}

/** Null si no se puede, por ejemplo si ha cambiado la contraseña de MySQL en config.php. */
function descifra(string $guardado): ?string
{
    $crudo = (string) base64_decode($guardado, true);
    if (strlen($crudo) < 29) {
        return null;
    }
    $texto = openssl_decrypt(substr($crudo, 28), 'aes-256-gcm', llave_maestra(), OPENSSL_RAW_DATA, substr($crudo, 0, 12), substr($crudo, 12, 16));
    return $texto === false ? null : $texto;
}

/* ---------- Peticiones ---------- */
/** Devuelve [código HTTP, respuesta]. */
function gemini_llama(string $clave, string $ruta, ?array $cuerpo = null): array
{
    if (!function_exists('curl_init')) {
        throw new GeminiFallo('Falta la extensión curl de PHP.');
    }
    $c = curl_init((config()['gemini_url'] ?? 'https://generativelanguage.googleapis.com/v1beta/') . $ruta);
    curl_setopt_array($c, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_CONNECTTIMEOUT => 8,
        CURLOPT_TIMEOUT => 45,
        CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'x-goog-api-key: ' . $clave],
    ]);
    if ($cuerpo !== null) {
        curl_setopt($c, CURLOPT_POSTFIELDS, a_json($cuerpo));
    }
    $respuesta = curl_exec($c);
    if ($respuesta === false) {
        throw new GeminiFallo('Tu servidor no ha podido conectar con Google: ' . curl_error($c));
    }
    return [curl_getinfo($c, CURLINFO_RESPONSE_CODE), json_decode($respuesta, true) ?? []];
}

function gemini_explica(int $codigo, array $r): string
{
    $motivo = $r['error']['details'][0]['reason'] ?? '';
    $detalle = mb_substr((string) ($r['error']['message'] ?? ''), 0, 200);
    return match (true) {
        $motivo === 'API_KEY_INVALID' || $codigo === 401 => 'Google no reconoce esa clave. Cópiala otra vez entera.',
        $codigo === 403 => 'Google no deja usar esa clave: ' . $detalle,
        $codigo === 404 => 'Ese modelo ya no existe. Elige otro en la lista.',
        $codigo === 429 => 'Google dice que no quedan consultas por ahora. Prueba más tarde.',
        $codigo >= 500 => 'Google está fallando. Prueba dentro de un rato.',
        default => "Google responde con un error $codigo. $detalle",
    };
}

/** Los modelos de texto que admite la clave. Sirve también para comprobarla. */
function gemini_modelos(string $clave): array
{
    [$codigo, $r] = gemini_llama($clave, 'models?pageSize=200');
    if ($codigo !== 200) {
        throw new GeminiFallo(gemini_explica($codigo, $r));
    }
    $modelos = [];
    foreach ($r['models'] ?? [] as $m) {
        $nombre = str_replace('models/', '', $m['name'] ?? '');
        if (in_array('generateContent', $m['supportedGenerationMethods'] ?? [], true)
            && preg_match('/^gemini-.*flash/', $nombre) && !preg_match('/tts|image|live|audio|transcribe|embedding|omni|robotics/', $nombre)) {
            $modelos[] = $nombre;
        }
    }
    if (!$modelos) {
        throw new GeminiFallo('La clave vale, pero no da acceso a ningún modelo Flash de texto.');
    }
    return $modelos;
}

/**
 * Pide algo a Gemini y devuelve lo que diga $lee, que recibe el JSON contestado y da un array
 * o, si no vale, el motivo. Lanza GeminiFallo si no hay manera.
 */
function gemini_pide(array $ajustes, string $sistema, string $encargo, array $esquema, callable $lee): array
{
    $clave = descifra($ajustes['gemini_clave'] ?? '');
    if ($clave === null) {
        throw new GeminiFallo('No puedo leer la clave guardada. Vuelve a pegarla.');
    }
    $completo = [
        'temperature' => 1.2,
        'maxOutputTokens' => 12000, // lo que el modelo piensa también cuenta
        'responseMimeType' => 'application/json',
        'responseJsonSchema' => $esquema,
        'thinkingConfig' => ['thinkingLevel' => 'LOW'],
    ];
    $sencillo = ['maxOutputTokens' => 12000, 'responseMimeType' => 'application/json'];

    $fallo = 'Gemini no ha contestado nada aprovechable.';
    $elegido = $ajustes['gemini_modelo'] ?? GEMINI_MODELO;
    // Si el modelo elegido no admite algún ajuste, se le pide sin adornos; si no está o no quedan consultas, al de reserva
    foreach ([[$elegido, $completo], [$elegido, $sencillo], [GEMINI_RESERVA, $sencillo]] as $i => [$modelo, $opciones]) {
        if ($i === 1 && ($codigo ?? 0) !== 400) {
            continue;
        }
        if ($i === 2 && $modelo === $elegido) {
            break;
        }
        [$codigo, $r] = gemini_llama($clave, 'models/' . rawurlencode($modelo) . ':generateContent', [
            'systemInstruction' => ['parts' => [['text' => $sistema]]],
            'contents' => [['role' => 'user', 'parts' => [['text' => $encargo]]]],
            'generationConfig' => $opciones,
        ]);
        if ($codigo !== 200) {
            $fallo = gemini_explica($codigo, $r);
            if ($codigo === 401 || $codigo === 403 || ($r['error']['details'][0]['reason'] ?? '') === 'API_KEY_INVALID') {
                break;
            }
            continue;
        }
        $dato = gemini_json($r);
        $leido = is_array($dato) ? $lee($dato) : $dato;
        if (is_array($leido)) {
            return $leido;
        }
        $fallo = $leido;
    }
    throw new GeminiFallo($fallo);
}

/** El JSON que ha contestado, o por qué no lo hay. */
function gemini_json(array $r): array|string
{
    if (isset($r['promptFeedback']['blockReason'])) {
        return 'El filtro de Google ha bloqueado la petición.';
    }
    $c = $r['candidates'][0] ?? [];
    if (($c['finishReason'] ?? '') !== 'STOP') {
        return 'Gemini se ha quedado a medias (' . ($c['finishReason'] ?? 'sin respuesta') . ').';
    }
    $texto = '';
    foreach ($c['content']['parts'] ?? [] as $p) {
        if (empty($p['thought'])) {
            $texto .= $p['text'] ?? '';
        }
    }
    $dato = json_decode(preg_replace('/^\s*```(?:json)?|```\s*$/', '', $texto), true);
    return is_array($dato) ? $dato : 'Gemini ha contestado algo que no se entiende.';
}

/** Pide un bando para ese día. */
function pide_bando(DateTimeImmutable $d, array $ajustes): array
{
    $recientes = consulta("SELECT titulo, articulos FROM bandos WHERE LENGTH(dia) = 10 AND origen <> 'fecha' ORDER BY dia DESC LIMIT 12")->fetchAll();
    $encargo = 'Escribe el bando para el ' . SEMANA[(int) $d->format('N')] . ' ' . fecha_larga($d, true) . '.';
    if ($recientes) {
        $encargo .= "\n\nNo repitas temas ni chistes de los últimos días:\n" . implode("\n", array_map(fn ($b) => '- ' . $b['titulo'] . ': ' . str_replace("\n", ' / ', $b['articulos']), $recientes));
    }
    if (trim($ajustes['gemini_extra'] ?? '') !== '') {
        $encargo .= "\n\nIndicaciones de la dirección, siempre dentro de las normas:\n" . $ajustes['gemini_extra'];
    }
    $texto = ['type' => 'string'];
    return gemini_pide($ajustes, GEMINI_INSTRUCCIONES, $encargo, [
        'type' => 'object',
        'properties' => ['titulo' => $texto, 'articulos' => ['type' => 'array', 'items' => $texto, 'minItems' => 4, 'maxItems' => 4], 'cierre' => $texto],
        'required' => ['titulo', 'articulos', 'cierre'],
    ], lee_bando(...));
}

/** Revisa el bando contestado. Si no vale, devuelve por qué. */
function lee_bando(array $b): array|string
{
    if (!is_string($b['titulo'] ?? null) || !is_string($b['cierre'] ?? null) || !is_array($b['articulos'] ?? null)) {
        return 'Gemini ha contestado algo que no es un bando.';
    }
    $limpia = fn (mixed $t) => is_string($t) ? trim(preg_replace('/\s+/u', ' ', preg_replace('/^\s*(?:\d+[.)ºª]|[-•])\s*|[*_`#]/u', '', $t))) : '';
    $articulos = array_values(array_filter(array_map($limpia, $b['articulos']), 'strlen'));
    $bando = ['titulo' => $limpia($b['titulo']), 'articulos' => implode("\n", $articulos), 'cierre' => $limpia($b['cierre']), 'origen' => 'gemini'];
    if (count($articulos) < 3 || count($articulos) > 6 || max(array_map('mb_strlen', $articulos)) > 260
        || mb_strlen($bando['titulo']) < 5 || mb_strlen($bando['titulo']) > 100 || $bando['cierre'] === '' || mb_strlen($bando['cierre']) > 220) {
        return 'El bando de Gemini no tenía las medidas de un bando.';
    }
    if (preg_match(GEMINI_VETO, implode(' ', $bando))) {
        return 'El bando de Gemini se salía de tono y lo he descartado.';
    }
    return $bando;
}

/* ---------- El guionista de respuestas ---------- */
const GUIONISTA_INSTRUCCIONES = <<<'TXT'
Eres el guionista de «Claudillo», una web de parodia en español de España. Parece un chat con una inteligencia artificial, pero quien contesta es la caricatura de un dictador de los años 40-70: bajito, vanidoso, burócrata, obsesionado con inaugurar pantanos, las siestas, las medallas y la censura. Nunca ayuda a nadie.

Escribes respuestas para cuando alguien pregunta por un tema.

El humor:
- El ridículo es siempre él, nunca la gente. Se delata solo: presume y queda fatal.
- Corto: una frase que plantea y otra que remata. El golpe, al final. Sin explicar el chiste.
- Trata de usted. Español natural de España, sin exclamaciones ni emojis.
- Concreto: mejor un botijo, un primo en el Ministerio o la ventanilla 4 que una idea general.
- Todas distintas entre sí, en forma y en chiste. No empieces todas igual.

Lo que no se hace nunca:
- Nada sobre fusilamientos, cárceles, torturas, exilio ni víctimas de la dictadura. Tampoco elogiar la dictadura de verdad.
- Nada contra ningún grupo por su origen, religión, sexo, orientación, discapacidad o lengua.
- Si el tema es una persona real, solo cosas públicas y conocidas, sin acusarla de nada ni inventarle frases.
- Sin palabrotas, sexo ni violencia.

Formato de cada respuesta: de uno a tres párrafos separados por una línea en blanco, hasta 350 letras en total. El remate puede ir entre **dobles asteriscos**. De vez en cuando, una lista corta con guiones o números.
Con cada una, de dos a seis palabras clave en minúsculas y sin tildes: las que escribiría alguien que pregunta por ese tema. Nada de palabras comunes como «que», «casa» o «cosa».

Responde solo con un JSON: {"respuestas": [{"texto": "...", "claves": ["...", "..."]}]}
TXT;

const TONOS = [
    'normal' => ['Como siempre', ''],
    'facha' => ['Más facha', 'Sube el tono: más orden, más bandera y más ordeno y mando, siempre a su costa.'],
    'absurdo' => ['Más absurdo', 'Más absurdas y menos políticas: que descoloquen.'],
    'cunado' => ['Más cuñado', 'En plan cuñado en la barra de un bar: sabe de todo, lo arregla todo y conoce a uno.'],
];

/** Propone respuestas sobre un tema: [['texto' => …, 'claves' => 'a, b'], …]. */
function pide_respuestas(string $tema, int $cuantas, string $tono, array $ajustes): array
{
    // Unas cuantas de las que más gustan, o al azar si aún no se sabe, para que coja el tono
    $ejemplos = consulta("SELECT r.contenido FROM respuestas r LEFT JOIN contadores c ON c.clave = r.id AND c.que IN ('comparte', 'bien')
        WHERE r.tipo = 'texto' AND r.activa = 1 AND CHAR_LENGTH(r.contenido) < 330 AND INSTR(r.contenido, '```') = 0 AND INSTR(r.contenido, '|') = 0 GROUP BY r.id, r.contenido ORDER BY COALESCE(SUM(c.total), 0) DESC, RAND() LIMIT 8")->fetchAll(PDO::FETCH_COLUMN);
    $ya = consulta("SELECT contenido FROM respuestas WHERE tipo = 'texto' AND (INSTR(claves, ?) > 0 OR INSTR(contenido, ?) > 0) ORDER BY id DESC LIMIT 12", [$tema, $tema])->fetchAll(PDO::FETCH_COLUMN);
    $lista = fn (array $filas) => implode("\n", array_map(fn ($c) => '- ' . str_replace("\n", ' ', json_decode($c, true)['texto']), $filas));
    $encargo = "Escribe $cuantas respuestas sobre este tema: $tema";
    if (TONOS[$tono][1] !== '') {
        $encargo .= "\n\nTono: " . TONOS[$tono][1];
    }
    $encargo .= "\n\nEjemplos del tono de la casa:\n" . $lista($ejemplos);
    if ($ya) {
        $encargo .= "\n\nSobre esto ya hay estas. No las repitas:\n" . $lista($ya);
    }
    $texto = ['type' => 'string'];
    $una = ['type' => 'object', 'properties' => ['texto' => $texto, 'claves' => ['type' => 'array', 'items' => $texto]], 'required' => ['texto', 'claves']];
    return gemini_pide($ajustes, GUIONISTA_INSTRUCCIONES, $encargo, [
        'type' => 'object',
        'properties' => ['respuestas' => ['type' => 'array', 'items' => $una]],
        'required' => ['respuestas'],
    ], function (array $dato) use ($cuantas): array|string {
        $buenas = [];
        foreach (is_array($dato['respuestas'] ?? null) ? $dato['respuestas'] : [] as $r) {
            $texto = is_string($r['texto'] ?? null) ? trim(str_replace("\r", '', $r['texto'])) : '';
            if ($texto === '' || mb_strlen($texto) > 900) {
                continue;
            }
            $claves = array_filter(array_map(fn ($c) => is_string($c) ? mb_strtolower(trim(preg_replace('/[\s,]+/u', ' ', $c))) : '', (array) ($r['claves'] ?? [])), fn ($c) => mb_strlen($c) > 1 && mb_strlen($c) < 40);
            $buenas[] = ['texto' => $texto, 'claves' => implode(', ', array_slice(array_unique($claves), 0, 8))];
        }
        return $buenas ? array_slice($buenas, 0, $cuantas) : 'Gemini no ha escrito ninguna respuesta aprovechable.';
    });
}

/* ---------- Referendos ---------- */
const REFERENDO_INSTRUCCIONES = <<<'TXT'
Eres el guionista de «Claudillo», una web de parodia en español de España protagonizada por la caricatura de un dictador de los años 40-70: bajito, vanidoso, burócrata, obsesionado con los pantanos, las siestas y las medallas. Cada día convoca un referéndum absurdo con dos opciones. Gane quien gane, el resultado oficial es la primera opción con el 114 %.

Escribes preguntas para el referéndum:
- Temas cotidianos de España sobre los que todo el mundo tiene opinión: comida, vecinos, cuñados, el tiempo, el sofá, las manías de casa. De vez en cuando, algo sobre él.
- La pregunta, normal y corta. La gracia va en las opciones, sobre todo en la segunda.
- Lo más importante: las dos opciones contestan de verdad a la pregunta. Si preguntas «¿A o B?», una opción es A y la otra es B, cada una con su coletilla. Si es de sí o no, las dos empiezan por sí o por no, o dejan claro cuál son.
- Trata de usted. Sin exclamaciones ni emojis.

Ejemplos buenos:
- «¿Aire acondicionado o ventana abierta?»: «Ventana, que es gratis» / «Aire, si lo paga el vecino»
- «¿Debe ser obligatoria la siesta?»: «Sí» / «También»
- «¿Se debe prohibir el lunes?»: «Sí» / «Sí, y el martes por cómplice»
- «¿Lleva cebolla la tortilla?»: «Con cebolla» / «Que me detengan»
Ejemplo malo, porque no contesta: «¿Aire acondicionado o ventana abierta?»: «Abanico» / «Rebeca»

Lo que no se hace nunca: nada sobre víctimas, guerra, violencia o sexo; nada contra ningún grupo de personas; ni política de hoy, ni personas reales, ni palabrotas.

Límites: pregunta de hasta 90 letras, con sus signos de interrogación; cada opción, hasta 40 letras.
Responde solo con un JSON: {"referendos": [{"pregunta": "...", "a": "...", "b": "..."}]}
TXT;

/** Propone diez referendos: [['texto' => …, 'opcion_a' => …, 'opcion_b' => …], …]. */
function pide_referendos(string $tema, array $ajustes): array
{
    $ya = consulta('SELECT texto FROM referendos ORDER BY id DESC LIMIT 120')->fetchAll(PDO::FETCH_COLUMN);
    $encargo = 'Escribe 10 referendos' . ($tema !== '' ? " sobre este tema: $tema" : ' de temas variados') . '.';
    if ($ya) {
        $encargo .= "\n\nYa existen estos. No los repitas ni los parafrasees:\n- " . implode("\n- ", $ya);
    }
    $texto = ['type' => 'string'];
    $uno = ['type' => 'object', 'properties' => ['pregunta' => $texto, 'a' => $texto, 'b' => $texto], 'required' => ['pregunta', 'a', 'b']];
    return gemini_pide($ajustes, REFERENDO_INSTRUCCIONES, $encargo, [
        'type' => 'object',
        'properties' => ['referendos' => ['type' => 'array', 'items' => $uno]],
        'required' => ['referendos'],
    ], function (array $dato) use ($ya): array|string {
        $limpia = fn (mixed $t) => is_string($t) ? trim(preg_replace('/\s+/u', ' ', str_replace(['*', '«', '»', '"'], '', $t))) : '';
        $vistos = array_map('mb_strtolower', $ya);
        $buenos = [];
        foreach (is_array($dato['referendos'] ?? null) ? $dato['referendos'] : [] as $r) {
            $f = ['texto' => $limpia($r['pregunta'] ?? ''), 'opcion_a' => $limpia($r['a'] ?? ''), 'opcion_b' => $limpia($r['b'] ?? '')];
            if (in_array('', $f, true) || mb_strlen($f['texto']) > 160 || max(mb_strlen($f['opcion_a']), mb_strlen($f['opcion_b'])) > 50
                || in_array(mb_strtolower($f['texto']), $vistos, true)) {
                continue;
            }
            $vistos[] = mb_strtolower($f['texto']);
            $buenos[] = $f;
        }
        return $buenos ?: 'Gemini no ha propuesto ninguno aprovechable.';
    });
}
