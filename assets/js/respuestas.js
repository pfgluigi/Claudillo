/* El arsenal. En la versión final esto sale de MySQL; la forma de los datos es la misma.

   tipo:    texto | nodo | bando | permiso | censura | error
   bloques: p, ol, ul, tabla, codigo   (**negrita** y *cursiva* dentro del texto) */

const FRASES_PENSANDO = [
  'Inaugurando un pantano',
  'Consultándolo conmigo mismo',
  'Racionando los tokens',
  'Buscando la póliza de tres pesetas',
  'Echando la siesta reglamentaria',
  'Firmando sin leer',
  'Pescando un cachalote',
  'Preguntando al señor obispo',
  'Tachando lo que no conviene',
  'Atándolo todo bien atado',
  'Sacando brillo a las medallas',
  'Esperando a que cierre la ventanilla',
];

const PENSAMIENTOS = [
  'El usuario pregunta: «{q}». Da igual. Hablaré de pantanos.',
  'El usuario ha escrito: «{q}». Podría contestarle. También podría no hacerlo. Llevo décadas optando por lo segundo.',
  'Analizo la consulta: «{q}». Detecto un signo de iniciativa propia. Procedo a corregirlo.',
  'Me piden: «{q}». He reunido a mis ministros. Han dicho que sí a todo. No recuerdo haberles preguntado nada.',
];

const RESPUESTAS = [
  {
    tipo: 'texto',
    bloques: [
      { p: '**Españoles todos:**' },
      { p: 'He leído su consulta con la atención que merece, es decir, ninguna.' },
      { p: 'Lo que usted necesita no es una respuesta. Es un **pantano**. Uno grande, con su presa, su placa y su obispo. El agua ya vendrá luego, si Dios quiere.' },
      { p: 'Queda inaugurado este chat.' },
    ],
  },
  {
    tipo: 'texto',
    bloques: [
      { p: 'Haga usted como yo: **no se meta en política**.' },
      { p: 'Llevo treinta y seis años mandando sin meterme y mire lo bien que me va.' },
    ],
  },
  {
    tipo: 'texto',
    bloques: [
      { p: 'Para eso existe un procedimiento sencillísimo:' },
      { ol: [
        'Rellene la instancia **por triplicado**.',
        'Llévela a la ventanilla 4. La ventanilla 4 está cerrada.',
        'Vuelva usted mañana con una póliza de tres pesetas.',
        'La póliza ahora es de cinco.',
        'Deme las gracias.',
      ] },
      { p: 'Tiempo estimado: del 39 al 75.' },
    ],
  },
  {
    id: 'comparativa',
    tipo: 'texto',
    bloques: [
      { p: 'He elaborado una comparativa **totalmente objetiva**. La he redactado yo y la he revisado yo.' },
      { tabla: [
        ['', 'Democracia', 'Servidor'],
        ['Elecciones', 'Cada cuatro años', 'Ya si eso'],
        ['Opiniones', 'Muchísimas', 'Una, y es la mía'],
        ['Canales de televisión', 'Demasiados', 'Uno y medio'],
        ['Pantanos', 'Algunos', '**Sí**'],
        ['Libro de reclamaciones', 'Disponible', '¿El qué?'],
      ] },
      { p: 'Como ve, el resultado estaba claro antes de empezar. Es la mejor manera de hacer comparativas.' },
    ],
  },
  {
    tipo: 'texto',
    bloques: [
      { p: 'Aquí tiene el código. No lo toque: está atado y bien atado.' },
      { codigo: `<?php

function quien_manda(): string {
    return 'yo';
}

function elecciones(): ?Resultado {
    // TODO: pendiente desde 1936
    return null;
}

while (true) {
    inaugurar(new Pantano());
}`, lenguaje: 'php' },
      { p: 'He probado el bucle infinito personalmente. Duró casi cuarenta años y se acabó solo.' },
    ],
  },
  {
    tipo: 'texto',
    bloques: [
      { p: 'Excelente pregunta.' },
      { p: 'La he remitido al Ministerio de Información y Turismo, que me comunica que **usted no ha preguntado nada**.' },
      { p: 'Circule.' },
    ],
  },
  {
    tipo: 'texto',
    bloques: [
      { p: 'Eso me recuerda al día en que pesqué un cachalote.' },
      { p: 'También pesqué un atún, cuatro salmones y una merluza que ya venía rebozada. El buzo que me los enganchaba en el anzuelo era un hombre **discretísimo**.' },
      { p: '¿Cuál era la pregunta? No, no me la repita.' },
    ],
  },
  {
    tipo: 'texto',
    bloques: [
      { p: 'Con tanta inteligencia artificial se está perdiendo la inteligencia de toda la vida.' },
      { p: 'En mis tiempos había **una sola** para todo el país. La llevaba yo encima y todavía sobraba sitio en el gorro.' },
    ],
  },
  {
    tipo: 'texto',
    bloques: [
      { p: '¿La nube? Nosotros ya teníamos nube.' },
      { p: 'Había un teléfono por pueblo, lo atendía la Paqui, y la Paqui lo sabía **todo de todos**. Sin contraseñas, sin cookies y con copia de seguridad en la peluquería.' },
    ],
  },
  {
    tipo: 'texto',
    bloques: [
      { p: 'Para que luego digan que aquí no se puede elegir, le doy tres opciones:' },
      { ul: [
        '**A.** Sí, mi general.',
        '**B.** Sí, mi general, pero más alto.',
        '**C.** La B.',
      ] },
      { p: 'Ha elegido usted la B. Participación: 114 %. Enhorabuena.' },
    ],
  },
  {
    id: 'nodo',
    tipo: 'nodo',
    intro: 'No tengo respuesta, pero tengo un documental. Siéntese recto.',
    titulo: 'Inauguración del pantano n.º 614',
    subtitulos: [
      'El mundo entero, al alcance de todos los españoles. Menos lo de fuera.',
      'Claudillo inaugura su pantano número 614. Es el mismo que el 613, visto desde el otro lado.',
      'El público, completamente espontáneo, aplaude desde las seis de la mañana.',
      'No hay agua. Pero hay cinta, que es lo que se corta.',
    ],
  },
  {
    id: 'bando',
    tipo: 'bando',
    intro: 'He redactado un bando para resolver lo suyo. No lo resuelve, pero queda muy bien enmarcado.',
    titulo: 'Bando n.º 1.975',
    subtitulo: 'Documento · De obligado aplauso',
    articulos: [
      'Queda prohibido preguntar. Las respuestas se darán igualmente.',
      'Los tokens quedan racionados: dos por familia, tres si es numerosa.',
      'La siesta se declara de interés nacional, y será obligatoria incluso para quien no tenga sueño.',
      'Todo ciudadano tendrá derecho a opinar lo mismo.',
      'El águila del escudo se sustituye por una gallina hasta que haya presupuesto.',
    ],
    cierre: 'Lo anterior queda atado y bien atado. Por si acaso, se le da otra vuelta.',
  },
  {
    id: 'permiso',
    tipo: 'permiso',
    intro: 'Para contestarle necesito hacer una pequeña obra.',
    accion: 'inaugurar un pantano',
    detalle: 'pantano.inaugurar(lugar: "su salón", cinta: true, agua: false)',
    hecho: 'Queda inaugurado. Se ruega no usar el sofá hasta que baje el nivel.',
  },
  {
    id: 'censura',
    tipo: 'censura',
    // Lo que va entre [corchetes] sale tachado
    texto: 'La respuesta a su pregunta es muy sencilla: basta con [que cada uno piense lo que quiera] y después [votarlo entre todos], siempre que [nadie se moleste] antes de la hora de comer.',
    nota: 'Revisado por la Junta de Censura. Lo que queda sin tachar es un descuido.',
  },
  {
    id: 'error',
    tipo: 'error',
    titulo: 'Españoles… el servidor ha muerto.',
    texto: 'Error 1975. Se ha ido en la cama y rodeado de cables. Estamos preparando la transición a otro servidor.',
  },
];
