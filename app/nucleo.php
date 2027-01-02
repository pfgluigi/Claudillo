<?php
declare(strict_types=1);

const CLAUDILLO = true;
const RAIZ = __DIR__ . '/..';
const WEB = 'https://claudillo.com'; // la miniatura al compartir necesita la dirección completa

require_once __DIR__ . '/carne.php';
require_once __DIR__ . '/bandos.php';
require_once __DIR__ . '/referendo.php';

/** Datos de config.php, o null si no existe o está mal escrito. */
function config(): ?array
{
    static $config = false;
    if ($config === false) {
        $config = null;
        if (is_file(RAIZ . '/config.php')) {
            try {
                $leido = require RAIZ . '/config.php';
                $config = is_array($leido) ? $leido : null;
            } catch (Throwable $e) {
                error_log('Claudillo: config.php no se puede leer: ' . $e->getMessage());
            }
        }
    }
    return $config;
}

/** Conexión a la base de datos. Lanza PDOException si no se puede conectar. */
function bd(): PDO
{
    static $pdo = null;
    if ($pdo === null) {
        $c = config() ?? throw new PDOException('Falta config.php');
        $pdo = new PDO(
            sprintf('mysql:host=%s;dbname=%s;charset=utf8mb4', $c['bd_servidor'] ?? 'localhost', $c['bd_nombre'] ?? ''),
            $c['bd_usuario'] ?? '',
            $c['bd_clave'] ?? '',
            [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_TIMEOUT => 3,
            ],
        );
    }
    return $pdo;
}

function consulta(string $sql, array $valores = []): PDOStatement
{
    $q = bd()->prepare($sql);
    $q->execute($valores);
    return $q;
}

function crea_tablas(): void
{
    $fin = ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci';
    bd()->exec('CREATE TABLE IF NOT EXISTS respuestas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        tipo VARCHAR(20) NOT NULL,
        contenido MEDIUMTEXT NOT NULL,
        activa TINYINT NOT NULL DEFAULT 1,
        claves VARCHAR(500) NOT NULL DEFAULT \'\',
        creada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS videos (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        titulo VARCHAR(200) NOT NULL,
        url TEXT NOT NULL,
        embed TEXT NOT NULL,
        directo TINYINT NOT NULL DEFAULT 0,
        vertical TINYINT NOT NULL DEFAULT 0,
        activo TINYINT NOT NULL DEFAULT 1,
        creado TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP)' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS ajustes (
        clave VARCHAR(40) PRIMARY KEY,
        valor MEDIUMTEXT NOT NULL)' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS usuarios (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        usuario VARCHAR(60) NOT NULL UNIQUE,
        clave VARCHAR(255) NOT NULL)' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS cargos (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        rasgo VARCHAR(20) NOT NULL,
        cargo VARCHAR(80) NOT NULL,
        frase VARCHAR(160) NOT NULL,
        activo TINYINT NOT NULL DEFAULT 1)' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS preguntas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        texto VARCHAR(200) NOT NULL,
        opciones TEXT NOT NULL,
        activa TINYINT NOT NULL DEFAULT 1)' . $fin);
    // dia: «2027-01-31» para uno suelto o «01-31» para todos los años
    bd()->exec('CREATE TABLE IF NOT EXISTS bandos (
        dia VARCHAR(10) PRIMARY KEY,
        titulo VARCHAR(120) NOT NULL,
        articulos TEXT NOT NULL,
        cierre VARCHAR(255) NOT NULL,
        origen VARCHAR(12) NOT NULL)' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS referendos (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        texto VARCHAR(160) NOT NULL,
        opcion_a VARCHAR(50) NOT NULL,
        opcion_b VARCHAR(50) NOT NULL,
        ultimo DATE NULL,
        activo TINYINT NOT NULL DEFAULT 1,
        origen VARCHAR(12) NOT NULL DEFAULT \'\')' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS contadores (
        dia DATE NOT NULL,
        que VARCHAR(20) NOT NULL,
        clave VARCHAR(80) NOT NULL,
        total INT UNSIGNED NOT NULL,
        PRIMARY KEY (dia, que, clave))' . $fin);
    // Cuentas: solo el correo y el álbum. Las contraseñas no existen: se entra con un código que llega al correo
    bd()->exec('CREATE TABLE IF NOT EXISTS cuentas (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        correo VARCHAR(190) NOT NULL UNIQUE,
        album MEDIUMTEXT NULL,
        creada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        vista DATE NOT NULL,
        avisada DATE NULL,
        KEY por_vista (vista))' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS sesiones (
        huella CHAR(64) PRIMARY KEY,
        cuenta INT UNSIGNED NOT NULL,
        vista DATE NOT NULL,
        KEY por_cuenta (cuenta))' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS entradas (
        pedido CHAR(32) PRIMARY KEY,
        correo VARCHAR(190) NOT NULL,
        codigo CHAR(64) NOT NULL,
        enlace CHAR(64) NOT NULL,
        fallos TINYINT UNSIGNED NOT NULL DEFAULT 0,
        caduca DATETIME NOT NULL,
        KEY por_enlace (enlace),
        KEY por_correo (correo))' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS envios (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        origen CHAR(64) NOT NULL,
        correo CHAR(64) NOT NULL,
        momento TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY por_momento (momento))' . $fin);
    // Qué álbum está en qué cuenta: cada uno, en una sola
    bd()->exec('CREATE TABLE IF NOT EXISTS albumes (
        album VARCHAR(16) CHARACTER SET ascii COLLATE ascii_bin PRIMARY KEY,
        cuenta INT UNSIGNED NOT NULL,
        KEY por_cuenta (cuenta))' . $fin);
    bd()->exec('CREATE TABLE IF NOT EXISTS intentos (
        id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
        ip VARCHAR(45) NOT NULL,
        momento TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        KEY por_ip (ip, momento))' . $fin);
}

/** Pone al día las tablas creadas con una versión anterior. */
function actualiza_tablas(array $ajustes): void
{
    if (($ajustes['esquema'] ?? 1) >= 7) {
        return;
    }
    crea_tablas(); // las que falten
    siembra_carne($ajustes);
    siembra_fechas();
    siembra_referendos();
    foreach (["respuestas ADD claves VARCHAR(500) NOT NULL DEFAULT ''", "referendos ADD origen VARCHAR(12) NOT NULL DEFAULT ''"] as $cambio) {
        try {
            bd()->exec("ALTER TABLE $cambio");
        } catch (PDOException $e) {
            if (($e->errorInfo[1] ?? 0) !== 1060) { // 1060: la columna ya estaba
                throw $e;
            }
        }
    }
    guarda_ajuste('esquema', '7');
}

function semilla(): array
{
    return json_decode((string) file_get_contents(RAIZ . '/datos/semilla.json'), true, 32, JSON_THROW_ON_ERROR);
}

/** Mete las respuestas y frases de fábrica si la base de datos está vacía. */
function siembra(): void
{
    $semilla = semilla();
    foreach ($semilla['ajustes'] as $clave => $valor) {
        consulta('INSERT IGNORE INTO ajustes (clave, valor) VALUES (?, ?)', [$clave, $valor]);
    }
    if (!consulta('SELECT COUNT(*) FROM respuestas')->fetchColumn()) {
        foreach ($semilla['respuestas'] as $r) {
            consulta('INSERT INTO respuestas (tipo, contenido) VALUES (?, ?)', [$r['tipo'], a_json($r['contenido'])]);
        }
    }
}

/**
 * Mete en la base de datos las tandas de datos/tandas/ que aún no hayan entrado.
 * Cada una entra una sola vez: lo que luego se edite o se borre en el panel no vuelve.
 */
function importa_tandas(array $ajustes): void
{
    foreach (glob(RAIZ . '/datos/tandas/*.json') ?: [] as $archivo) {
        $marca = 'tanda:' . basename($archivo, '.json');
        if (isset($ajustes[$marca])) {
            continue;
        }
        try {
            // Hasta que se crea el usuario en /admin no están las respuestas de fábrica, que van primero
            if (!consulta("SELECT 1 FROM ajustes WHERE clave = 'prob_video'")->fetchColumn()) {
                return;
            }
            $tanda = json_decode((string) file_get_contents($archivo), true, 32, JSON_THROW_ON_ERROR);
            bd()->beginTransaction();
            // Si dos visitas llegan a la vez, solo una consigue poner la marca
            if (consulta('INSERT IGNORE INTO ajustes (clave, valor) VALUES (?, NOW())', [$marca])->rowCount()) {
                foreach ($tanda['videos'] ?? [] as $v) {
                    guarda_video(0, $v['titulo'], $v['url']) || throw new RuntimeException("Enlace no reconocido: {$v['url']}");
                }
                foreach ($tanda['respuestas'] ?? [] as $r) {
                    // En una tanda, un vídeo concreto se indica por su enlace
                    if (str_starts_with($r['contenido']['video'] ?? '', 'https://')) {
                        $id = consulta('SELECT id FROM videos WHERE url = ?', [$r['contenido']['video']])->fetchColumn();
                        $r['contenido']['video'] = $id ? "v$id" : 'siempre';
                    }
                    consulta('INSERT INTO respuestas (tipo, contenido, claves) VALUES (?, ?, ?)', [$r['tipo'], a_json($r['contenido']), $r['claves'] ?? '']);
                }
                // Frases retocadas: se cambian donde sigan tal cual
                foreach ($tanda['cambios'] ?? [] as [$vieja, $nueva]) {
                    consulta('UPDATE respuestas SET contenido = REPLACE(contenido, ?, ?) WHERE INSTR(contenido, ?) > 0', [$vieja, $nueva, $vieja]);
                }
                foreach ($tanda['cargos'] ?? [] as $c) {
                    consulta('INSERT INTO cargos (rasgo, cargo, frase) VALUES (?, ?, ?)', $c);
                }
                foreach ($tanda['preguntas'] ?? [] as [$texto, $opciones]) {
                    consulta('INSERT INTO preguntas (texto, opciones) VALUES (?, ?)', [$texto, a_json($opciones)]);
                }
                foreach ($tanda['referendos_nuevos'] ?? [] as $f) {
                    consulta('INSERT INTO referendos (texto, opcion_a, opcion_b) VALUES (?, ?, ?)', $f);
                }
                // Referendos mejorados: solo si siguen como venían de fábrica
                foreach ($tanda['referendos'] ?? [] as [$texto, $a, $b, $nueva_a, $nueva_b]) {
                    consulta('UPDATE referendos SET opcion_a = ?, opcion_b = ? WHERE texto = ? AND opcion_a = ? AND opcion_b = ?', [$nueva_a, $nueva_b, $texto, $a, $b]);
                }
                // Palabras clave para respuestas que ya estaban, reconocidas por un trozo de su texto
                foreach ($tanda['claves'] ?? [] as $trozo => $claves) {
                    consulta("UPDATE respuestas SET claves = ? WHERE claves = '' AND INSTR(contenido, ?) > 0", [$claves, $trozo]);
                }
            }
            bd()->commit();
        } catch (Throwable $e) {
            if (bd()->inTransaction()) {
                bd()->rollBack();
            }
            error_log("Claudillo: no se pudo importar $archivo: " . $e->getMessage());
        }
    }
}

function ajustes(): array
{
    return consulta('SELECT clave, valor FROM ajustes')->fetchAll(PDO::FETCH_KEY_PAIR) + semilla()['ajustes'];
}

function guarda_ajuste(string $clave, string $valor): void
{
    consulta('REPLACE INTO ajustes (clave, valor) VALUES (?, ?)', [$clave, $valor]);
}

/** Añade un vídeo, o lo cambia si se da su id. Devuelve false si no se reconoce el enlace. */
function guarda_video(int $id, string $titulo, string $url): bool
{
    require_once __DIR__ . '/videos.php';
    if (!$datos = interpreta_video($url)) {
        return false;
    }
    $valores = [$titulo, $url, $datos['embed'], (int) $datos['directo'], (int) $datos['vertical']];
    if ($id) {
        consulta('UPDATE videos SET titulo = ?, url = ?, embed = ?, directo = ?, vertical = ? WHERE id = ?', [...$valores, $id]);
    } else {
        consulta('INSERT INTO videos (titulo, url, embed, directo, vertical) VALUES (?, ?, ?, ?, ?)', $valores);
    }
    return true;
}

function lineas(string $texto): array
{
    return array_values(array_filter(array_map('trim', explode("\n", $texto)), 'strlen'));
}

function a_json(mixed $dato, int $opciones = 0): string
{
    return json_encode($dato, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR | $opciones);
}

/** Lo que necesita la web pública. Si la base de datos no responde, sale lo de fábrica. */
function datos_publicos(): array
{
    $videos = [];
    try {
        $ajustes = ajustes();
        actualiza_tablas($ajustes);
        importa_tandas($ajustes);
        $filas = consulta('SELECT id, tipo, contenido, claves FROM respuestas WHERE activa = 1')->fetchAll();
        $respuestas = array_map(fn ($f) => ['id' => (int) $f['id'], 'claves' => $f['claves'], 'contenido' => json_decode($f['contenido'], true)] + $f, $filas);
        foreach (consulta('SELECT id, titulo, embed, directo, vertical FROM videos WHERE activo = 1') as $v) {
            $videos[] = ['id' => 'v' . $v['id'], 'titulo' => $v['titulo'], 'embed' => $v['embed'], 'directo' => (bool) $v['directo'], 'vertical' => (bool) $v['vertical']];
        }
        $carne = carne_publico($ajustes, true);
        $bando = bando_de(hoy());
        $referendo = referendo_de_hoy();
    } catch (PDOException $e) {
        if (config() !== null) {
            error_log('Claudillo: sin base de datos: ' . $e->getMessage());
        }
        $videos = [];
        ['ajustes' => $ajustes, 'respuestas' => $respuestas] = semilla();
        $carne = carne_publico($ajustes, false);
        $bando = bando_de(hoy(), false);
        $fabrica = referendos_de_fabrica();
        [$texto, $a, $b] = $fabrica[(int) hoy()->format('z') % count($fabrica)];
        $referendo = referendo_publico(['id' => 0, 'texto' => $texto, 'opcion_a' => $a, 'opcion_b' => $b], [0, 0]);
    }
    return [
        'respuestas' => array_map(fn ($r) => array_filter(['id' => $r['id'] ?? null, 'claves' => $r['claves'] ?? '']) + ['tipo' => $r['tipo']] + $r['contenido'], $respuestas),
        'videos' => $videos,
        'pensando' => lineas($ajustes['pensando']),
        'pensamientos' => lineas($ajustes['pensamientos']),
        'saludos' => lineas($ajustes['saludos']),
        'carne' => $carne,
        'hoy' => $bando,
        'referendo' => $referendo,
        'probVideo' => (int) $ajustes['prob_video'],
        'probTema' => (int) $ajustes['prob_tema'],
    ];
}

/** Una respuesta encendida, por su número. Null si no existe, está apagada o no hay base de datos. */
function respuesta_publica(mixed $id): ?array
{
    if (!is_string($id) || !ctype_digit($id)) {
        return null;
    }
    try {
        $f = consulta('SELECT id, tipo, contenido FROM respuestas WHERE id = ? AND activa = 1', [$id])->fetch();
    } catch (PDOException) {
        return null;
    }
    return $f ? ['id' => (int) $f['id'], 'tipo' => $f['tipo']] + json_decode($f['contenido'], true) : null;
}

function e(?string $texto): string
{
    return htmlspecialchars((string) $texto, ENT_QUOTES);
}

/** Ruta con la fecha del archivo, para que el navegador no use una versión vieja tras desplegar. */
function recurso(string $ruta): string
{
    return '/' . $ruta . '?v=' . filemtime(RAIZ . '/' . $ruta);
}
