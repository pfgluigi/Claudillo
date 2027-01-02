/* Los cromos: datos, dibujos y acabados. Cada dibujo son capas (fondo, medio, figura) para que al
   inclinar la carta se muevan a distinta velocidad. El lienzo es 200 × 280; la ventana enseña el centro. */
const Cartas = (() => {
  const PAL = { D: '#231B17', W: '#FFFDF6', R: '#B3261E', G: '#F0B429', b: '#C4703F', B: '#96502A', o: '#D9922E', O: '#B36F1B', s: '#E4D9BE', S: '#BFB08C', w: '#9CC7D6', Y: '#F7D774', k: '#3A302B', K: '#5A4A42', m: '#7A4A2A', r: '#D2453A' };
  const SPR = {
    botijo: ['.....bbb........', '....bB.Bb.......', '....b...b..bb...', '....bb.bb.bb....', '...bbbbbbbbb....', '..bbbbbbbbbbb...', '.bWbbbbbbbbbBb..', '.bWbbDbbbDbbBb..', 'bbWbbDbbbDbbBBb.', 'bbbbbbbbbbbbBBb.', 'bbbbbbDDDbbbBBb.', '.bbbbbbbbbbBBb..', '..bbbbbbbbBBb...', '...bbbbbbBBb....', '....BBBBBBB.....'],
    croqueta: ['.....oooooo.....', '...ooOooooooo...', '..oWooooOoooOo..', '.oWoooooooooooo.', '.ooooDDooDDoooOo', 'oOoooDDooDDooooo', 'oooooooooooooOoo', 'oooOooDDDDooooo.', '.ooooooooooOooo.', '..oOoooOoooooO..', '....OoooooOO....'],
    coche: ['......KssssssK..........', '...bbbbbbbbbbbbbb.......', '...bmbbbmbbbbmbbb.......', '......rrrrrrrrr.........', '.....rwwwrwwwwwr........', '....rwwDwrwDwDwwr.......', '...rwwwwwrwwwwwwwr......', '..rrrrrrrrrrrrrrrrrr....', '.rrrrrrrRrrrrrrrrrrrr...', '.Yrrrrrrrrrrrrrrrrrrr...', '.rrrrrrrrrrrrrrrrrrrrr..', '.SSrDDDrrrrrrrrDDDrrSS..', '...DDSDD......DDSDD.....', '....DDD........DDD......'],
    aguila: ['........kkk.............', '.......kWDkYY...........', '.......kkkkY............', 'k......kkkk......k......', 'kk....kkkkkk....kk......', 'kKk..kkkkkkkk..kKk......', 'kKKkkkkKKKKkkkkKKk......', '.kKKkkKKKKKKkkKKk.......', '..kkKkkKKKKkkKkk........', '....k.kkkkkk.k..........', '......kkkkkk............', '.......k..k......bbb....', '......YY..YY....b...b...', '...............mmmmmmm..', '...............mGmmmGm..', '...............mmmmmmm..'],
  };
  const px = (filas) => filas.map((f, y) => {
    let t = '';
    for (let x = 0; x < f.length;) {
      let n = 1;
      while (f[x + n] === f[x]) n++;
      if (PAL[f[x]]) t += `<rect x="${x}" y="${y}" width="${n}" height="1" fill="${PAL[f[x]]}"/>`;
      x += n;
    }
    return t;
  }).join('');
  // Una figura apoyada en el suelo, centrada en cx
  const figura = (svg, cx, suelo, ancho, prop) => svg.replace('<svg ', `<svg x="${cx - ancho / 2}" y="${suelo - ancho * prop}" width="${ancho}" height="${ancho * prop}" `);
  const sprite = (n, cx, suelo, ancho) => {
    const f = SPR[n];
    return `<svg x="${cx - ancho / 2}" y="${suelo - ancho * f.length / f[0].length}" width="${ancho}" height="${ancho * f.length / f[0].length}" viewBox="0 0 ${f[0].length} ${f.length}" shape-rendering="crispEdges">${px(f)}</svg>`;
  };
  const sombra = (cx, y, r) => `<ellipse cx="${cx}" cy="${y}" rx="${r}" ry="${r * 0.13}" fill="#1a0c08" opacity=".32"/>`;
  const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');

  /* ---------- Fondos: [lejos, medio] ---------- */
  let gid = 0;
  const cielo = (a, b) => { const g = `g${gid++}`; return `<defs><linearGradient id="${g}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect x="-20" y="-20" width="240" height="320" fill="url(#${g})"/>`; };
  const rayos = (cx, cy, c, n = 16, o = 1) => `<g fill="${c}" opacity="${o}">${rep(n, (i) => { const a = (i / n) * Math.PI * 2, d = Math.PI / n / 1.1; return `<path d="M${cx} ${cy}L${cx + 340 * Math.cos(a - d / 2)} ${cy + 340 * Math.sin(a - d / 2)}L${cx + 340 * Math.cos(a + d / 2)} ${cy + 340 * Math.sin(a + d / 2)}z"/>`; })}</g>`;
  const nube = (x, y, s, c = '#fff') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 12c-7 0-9-10-1-11 2-9 15-9 17-1 9-3 14 12 3 12z" fill="${c}"/>`;
  const FONDOS = {
    gloria: () => [cielo('#8E1B1B', '#E0562F') + rayos(100, 150, '#F3B23A', 18, 0.9) + '<circle cx="100" cy="150" r="52" fill="#F8D26A"/>', '<path d="M-20 214q60-16 120-8t120 2v90H-20z" fill="#6E1717"/><path d="M-20 214q60-16 120-8t120 2v6q-60 6-120-2t-120 10z" fill="#A32A22"/>'],
    campo: () => [cielo('#6FB7D6', '#F6E3A8') + rayos(150, 96, '#FFF3C4', 14, 0.35) + '<circle cx="150" cy="96" r="17" fill="#FFF0B0"/>' + nube(18, 74, 1.3) + nube(104, 52, 0.9) + '<path d="M-20 170q40-34 78-12t70-16 92 20v80H-20z" fill="#A9B46B"/>', '<path d="M-20 190q52-22 108-6t132-8v124H-20z" fill="#7F9244"/><path d="M-20 212q70-12 120-2t120-6v100H-20z" fill="#657A34"/>' + rep(7, (i) => `<path d="M${6 + i * 31} ${196 + (i % 3) * 5}q4-13 8 0z" fill="#4E6128"/>`)],
    noche: () => [cielo('#161B3A', '#5A4A78') + rep(34, (i) => `<circle cx="${(i * 67) % 200}" cy="${(i * 41) % 170}" r="${0.6 + (i % 3) * 0.5}" fill="#FDF2C8"/>`) + '<path d="M150 74a20 20 0 1 0 15 33 17 17 0 1 1-15-33z" fill="#FBE7A1"/>', '<path d="M-20 196h28v-26l14-10 14 10v26h20v-36h22v36h20v-22l16-12 16 12v22h24v-30h20v30h46v110H-20z" fill="#241D3D"/>' + rep(6, (i) => `<rect x="${18 + i * 30}" y="${176 + (i % 2) * 8}" width="5" height="7" fill="#F7C64B"/>`) + '<rect x="-20" y="206" width="240" height="100" fill="#3A3157"/>'],
    bar: () => [cielo('#E8C98A', '#D7A65E') + '<rect x="20" y="92" width="160" height="6" fill="#6B3E22"/>' + rep(9, (i) => `<path d="M${26 + i * 17} 92V72h2V62h5v10h2v20z" fill="${['#3F6B34', '#A3261E', '#8A5A2B', '#E3A52C'][i % 4]}"/>`) + rep(4, (i) => `<path d="M${40 + i * 38} 98v6h6l2 12q7 9 1 20-7 7-14 0-5-10 2-20l1-12z" fill="#8A3426"/><path d="M${41 + i * 38} 98h6v7h-6z" fill="#F0DDBE"/>`), '<rect x="-20" y="196" width="240" height="110" fill="#5E3620"/><rect x="-20" y="196" width="240" height="8" fill="#E4D9C2"/>' + rep(10, (i) => `<path d="M${-10 + i * 24} 212v80" stroke="#4A2816" stroke-width="2"/>`)],
    despacho: () => [cielo('#5E6B57', '#7F8A6C') + rep(9, (i) => `<path d="M${i * 24 - 4} -20v230" stroke="#56634F" stroke-width="5"/>`) + '<rect x="24" y="76" width="42" height="52" fill="#C79A3B"/><rect x="29" y="81" width="32" height="42" fill="#EBDDB8"/><path d="M34 122v-10q11-14 22 0v10z" fill="#4A3A2E"/><circle cx="45" cy="102" r="7" fill="#C98B5E"/><rect x="128" y="70" width="58" height="96" fill="#8A5A34"/>' + rep(12, (i) => `<rect x="${131 + (i % 3) * 18}" y="${74 + Math.floor(i / 3) * 23}" width="16" height="19" fill="${i % 2 ? '#D8C69A' : '#C7B184'}"/>`), '<rect x="-20" y="204" width="240" height="100" fill="#6B4226"/><rect x="-20" y="204" width="240" height="7" fill="#8E5D38"/>'],
    cocina: () => [cielo('#F3E3BC', '#E9CB8B') + rep(70, (i) => `<rect x="${(i % 10) * 21 - 4}" y="${44 + Math.floor(i / 10) * 21}" width="19" height="19" fill="${(i + Math.floor(i / 10)) % 2 ? '#5B93A8' : '#F7F0DC'}"/>`) + rayos(100, 150, '#FFF6D0', 12, 0.25), '<rect x="-20" y="200" width="240" height="100" fill="#F3EBD6"/><rect x="-20" y="200" width="240" height="7" fill="#FFFDF6"/><ellipse cx="100" cy="206" rx="66" ry="10" fill="#D8CBAA"/><ellipse cx="100" cy="203" rx="66" ry="10" fill="#FFFDF6"/>'],
    carretera: () => [cielo('#F08A4B', '#FBD98A') + '<circle cx="100" cy="146" r="38" fill="#FFF0B0"/>' + '<path d="M-20 176l40-30 34 22 44-40 48 42 30-20 44 26v60H-20z" fill="#B65A3C"/>', '<rect x="-20" y="178" width="240" height="124" fill="#C98A48"/><path d="M84 178h32l120 124H-36z" fill="#5A4F4A"/><path d="M98 182h4l3 16h-10zM94 206h12l6 30H88zM86 246h28l9 50H77z" fill="#F3E3BC"/>'],
    viento: () => [cielo('#3F8FC0', '#BFE3EE') + nube(10, 70, 1.7) + nube(120, 110, 1.4) + nube(64, 160, 1.9) + rayos(40, 40, '#fff', 10, 0.16), nube(-14, 196, 2.9, '#F4FAFC') + nube(84, 206, 3.4, '#E3F0F5')],
    urnas: () => [cielo('#2D6E8E', '#F4C76A') + rayos(100, 158, '#FFF6D0', 20, 0.55) + '<circle cx="100" cy="158" r="44" fill="#FFF6D0"/>', '<path d="M-20 218q120-22 240 0v90H-20z" fill="#1F4C63"/>'],
  };

  const claudillo = (pose, ancho = 104) => (e) => sombra(100, 207, ancho * 0.44 * e) + figura(Mascota.dibujar(pose), 100, 208, ancho * e, 18 / 22);
  const persona = (rasgo, sem) => (e) => figura(Mascota.retrato(rasgo, sem), 100, 210, 104 * e, 18 / 22);
  const cosa = (n, ancho, suelo = 206) => (e) => sombra(100, suelo, ancho * 0.45 * e) + sprite(n, 100, suelo, ancho * e);
  const urna = (e) => `<g transform="translate(100 208) scale(${e})">${sombra(0, 0, 44)}<path d="M-38-54h76v54h-76z" fill="#DDEFF4" opacity=".92"/><path d="M-38-54h76v8h-76z" fill="#F7FCFD"/><path d="M-42-62h84v10h-84z" fill="#C9DEE6"/><path d="M-14-59h28v4h-28z" fill="#231B17"/>${rep(5, (i) => `<path transform="rotate(${[-14, 9, -4, 18, -22][i]} ${-22 + i * 11} -16)" d="M${-32 + i * 11}-26h20v14h-20z" fill="#FFFDF6" stroke="#B9A98A"/>`)}<path transform="rotate(8)" d="M-20-88h28v34h-28z" fill="#FFFDF6" stroke="#B9A98A"/><path transform="rotate(8)" d="M-14-80h16M-14-73h16M-14-66h10" stroke="#B3261E" stroke-width="2.500"/></g>`;
  const ventanilla = (e) => `<g transform="translate(100 208) scale(${e})"><path d="M-62-104h124v104h-124z" fill="#8A5A34"/><path d="M-62-104h124v20h-124z" fill="#5E3A20"/><path d="M-44-74h88v52h-88z" fill="#2A211C"/><path d="M-44-74h88v40h-88z" fill="#A9773F"/>${rep(6, (i) => `<path d="M-44 ${-70 + i * 6.500}h88" stroke="#8A5A2B" stroke-width="2"/>`)}<path d="M-54-22h108v8h-108z" fill="#D8B98A"/><path d="M-30-62h60v20h-60z" fill="#FFFDF6" transform="rotate(-4)"/><text x="0" y="-47" text-anchor="middle" font-size="12" font-weight="800" font-family="sans-serif" fill="#B3261E" transform="rotate(-4)">CERRADO</text><text x="0" y="-89" text-anchor="middle" font-size="13" font-weight="800" font-family="sans-serif" fill="#F0B429">VENTANILLA 4</text></g>`;

  /* ---------- La serie ---------- */
  const FAMILIAS = {
    mando: ['Mando', '#B3261E', '#7A1512'], fauna: ['Fauna oficial', '#5E7F36', '#3C5520'], obra: ['Obra pública', '#2E7FA3', '#1B5570'],
    despensa: ['Despensa', '#C9781F', '#8C4F10'], papeleo: ['Papeleo', '#6B5A8A', '#453963'], barra: ['Cuñadismo', '#B8502A', '#7C3216'], secreta: ['Secreta', '#1F6E78', '#0F444B'],
  };
  const C = (n, nombre, fam, rareza, mando, ataque, dano, texto, debil, resiste, frase, fondo, fig, mas = {}) => ({ n, nombre, fam, rareza, mando, ataque, dano, texto, debil, resiste, frase, fondo, fig, ...mas });
  const SERIE = [
    C(1, 'Claudillo', 'mando', 'rara', 190, 'Ordeno y mando', 114, 'El rival hace lo que tú digas. Si se niega, lo haces tú y le echas la culpa.', 'Democracia ×2', 'Opiniones', 'Mide lo que diga el parte oficial.', 'gloria', claudillo('saluda')),
    C(4, 'Claudillo Condecorado', 'mando', 'rara', 170, 'Otra medalla', 90, 'Ponle una medalla. A la novena, se cae y pierdes el turno.', 'Gravedad ×2', 'Modestia', 'Se la entregó él mismo, emocionado.', null, null, { escena: 'medallas' }),
    C(7, 'Discurso de Tres Horas', 'mando', 'poco', 80, 'Y digo más', 30, 'El rival se duerme. Tú también. Gana quien despierte antes.', 'Viento ×2', 'Aplausos', 'El público era de primera: cartón doble.', null, null, { escena: 'balcon' }),
    C(12, 'Siesta de Estado', 'mando', 'poco', 60, 'No molestar', 0, 'No pasa nada hasta las siete. Ni a ti ni a nadie.', 'Teléfono ×2', 'Urgencias', 'La lucecita era la del pasillo.', null, null, { escena: 'siesta' }),
    C(23, 'La Cabra', 'fauna', 'rara', 150, 'Comerse el expediente', 75, 'Descarta una carta del rival. Ya no consta en ningún sitio.', 'Sal ×2', 'Escaleras', 'Va la primera. Nadie sabe por qué, pero va la primera.', 'campo', (e) => sombra(100, 206, 46 * e) + figura(Mascota.cabra(), 100, 207, 112 * e, 18 / 20)),
    C(24, 'Gallina de Guardia', 'fauna', 'comun', 40, 'Alto ahí', 10, 'Pide la documentación. Si no la hay, picotea.', 'Maíz ×2', 'Noche', 'No ha puesto un huevo desde que le dieron el tricornio.', 'noche', (e) => sombra(100, 206, 38 * e) + figura(Mascota.gallina(true), 100, 207, 92 * e, 14 / 18)),
    C(27, 'El Águila que Pidió Aumento', 'fauna', 'poco', 90, 'Me lo pienso', 40, 'Vuelve a tu mano y negocia. El rival paga el taxi.', 'Presupuesto ×2', 'Cabras', 'Se fue con la maleta y el escudo a medias.', 'viento', cosa('aguila', 128, 214)),
    C(31, 'El Buzo que No Existe', 'fauna', 'rara', 110, 'Engancharlo en el anzuelo', 60, 'Saca un pez. Nadie ha visto nada. Repite: nadie.', 'Preguntas ×2', 'Agua', 'Recibió una gratificación por no haber estado.', null, null, { escena: 'pesca' }),
    C(38, 'Pantano n.º 614', 'obra', 'poco', 120, 'Cortar la cinta', 50, 'Inunda una gota. Queda inaugurada.', 'Sequía ×2', 'Críticas', 'Es el mismo que el 613, visto desde el otro lado.', null, null, { escena: 'pantano' }),
    C(41, 'Ingeniero de lo que Se Pueda', 'obra', 'comun', 50, 'El plano al revés', 20, 'Construye algo. Mañana miras qué era.', 'Nivel ×2', 'Plazos', 'Nadie dijo nada, así que siguió.', 'campo', persona('pantano', 7)),
    C(52, 'Croqueta Fundacional', 'despensa', 'poco', 70, 'La última no se ofrece', 35, 'Se la queda el más rápido. Cura 30 y crea rencor.', 'Cuñados ×2', 'Dietas', 'Entra de todo, no se pregunta y se sirve muy caliente.', 'cocina', cosa('croqueta', 104, 204)),
    C(55, 'Botijo de Estado', 'despensa', 'comun', 60, 'Trago a distancia', 15, 'Refresca sin chupar. Quien chupe, pierde.', 'Nevera ×2', 'Agosto', 'Nunca se jubila. Lleva mandando más que nadie.', 'campo', cosa('botijo', 92)),
    C(61, 'Tomate Detenido', 'despensa', 'rara', 100, 'Estoy maduro', 45, 'No dice nada sin su gazpacho delante.', 'Pan ×2', 'Interrogatorios', 'Se le acusa de ser rojo, redondo y de mancharlo todo.', null, null, { escena: 'rojo' }),
    C(70, 'El Censor', 'papeleo', 'comun', 50, 'Esto fuera', 20, 'Tacha el ataque del rival. Ya no hace eso.', 'Internet ×2', 'Besos', 'Los ve todos. Alguien tiene que hacerlo.', 'despacho', persona('tijeras', 90)),
    C(73, 'Tijeras Nacionales', 'papeleo', 'poco', 80, 'Montaje final', 40, 'La partida dura ahora tres minutos.', 'Director ×2', 'Finales felices', 'Entra una historia de amor. Sale un pantano.', null, null, { escena: 'tijeras' }),
    C(77, 'Ventanilla 4', 'papeleo', 'comun', 90, 'Vuelva usted mañana', 0, 'El rival pierde el turno. Y el de mañana.', 'Un primo ×2', 'Prisa', 'Abre de nueve a nueve y cinco.', 'despacho', ventanilla),
    C(84, 'Cuñado de Primera Clase', 'barra', 'poco', 80, 'Eso te lo saco más barato', 45, 'Copia cualquier ataque, pero peor y opinando.', 'Datos ×2', 'Razones', 'Lo arregla todo en dos tardes. No ha dicho cuáles.', 'bar', persona('cuñado', 31)),
    C(86, 'Arreglar España', 'barra', 'comun', 40, 'Ponnos otra, Manolo', 15, 'Roba una caña. Repite hasta tener razón.', 'La cuenta ×2', 'Agua', 'Fuente: una servilleta.', null, null, { escena: 'bar' }),
    C(91, 'Seiscientos a Plena Carga', 'barra', 'poco', 90, 'Caben dos más', 40, 'Mete a toda la familia. Y el colchón.', 'Cuestas ×2', 'Cinturones', 'Ocho horas a Valencia. El aire acondicionado es el codo.', 'carretera', cosa('coche', 146, 214)),
    C(98, 'El de la Siesta', 'mando', 'comun', 30, 'Cinco minutitos', 10, 'Se quedan en dos horas. No le despiertes.', 'Lunes ×2', 'Café', 'Duerme de servicio, y qué servicio.', 'noche', persona('siesta', 12)),
    C(103, 'El Gran Desfile', 'fauna', 'comun', 70, 'Paso ligero', 25, 'Avanza sin saber hacia dónde. Nadie sabe cómo se para.', 'Rotondas ×2', 'Silencio', 'La cabra sabe a dónde va. Los demás la siguen.', null, null, { escena: 'desfile' }),
    C(181, 'La Democracia', 'secreta', 'secreta', 1978, 'Que lo decida la gente', '∞', 'No se puede jugar hasta 1978. Después, gana siempre.', 'Ninguna', 'Claudillo', 'Apareció en la imprenta sola. Nadie la había encargado.', 'urnas', urna),
  ];

  /* ---------- Acabados ---------- */
  const ACABADOS = {
    normal: { nombre: 'Normal', lema: '', que: 'Cartón del bueno.', pct: 40 },
    holo: { nombre: 'Holográfica', lema: 'Brilla más que sus medallas', que: 'El dibujo lleva papel arcoíris que cambia al moverla.', pct: 20 },
    full: { nombre: 'Full art', lema: 'No cabía en el marco', que: 'El dibujo se come la carta entera, con cabras grabadas.', pct: 10 },
    nodo: { nombre: 'Noticiario', lema: 'Blanco y negro, como debe ser', que: 'Una copia en blanco y negro, rayada como una película.', pct: 6 },
    censurada: { nombre: 'Censurada', lema: 'Esto no lo ha visto usted', que: 'Alguien pasó antes el rotulador. Ninguna tacha lo mismo.', pct: 3 },
    oro: { nombre: 'Generalísima', lema: 'De estas hay 1.975 en el mundo', que: 'Dorada y numerada. Cuando se acaban, se acaban.', pct: 1.5 },
  };
  const RAREZAS = { comun: ['Común', '<circle cx="6" cy="6" r="4.500"/>'], poco: ['Poco común', '<path d="M6 0.500 11.500 6 6 11.500 0.500 6z"/>'], rara: ['Rara', '<path d="m6 0 1.800 4 4.200.4-3.200 2.900 1 4.300L6 9.400 2.200 11.600l1-4.300L0 4.400 4.200 4z"/>'], secreta: ['Secreta', '<path d="M1 11V4.500l2.500 2L6 1l2.500 5.500 2.500-2V11z"/>'] };

  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const capa = (z, dentro, arriba = 0) => `<svg class="capa" style="--z:${z}" viewBox="0 ${arriba} 200 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${dentro}</svg>`;
  // El rotulador tacha siempre lo mismo en la misma carta
  const tacha = (t, n) => t.split(' ').map((p, i) => ((i * 7 + n * 3) % 5 < 2 && p.length > 3 ? `<s>${esc(p)}</s>` : esc(p))).join(' ');

  function dibujo(c, entera) {
    if (c.escena) return `<div class="escenario">${Escenas.dibujar(c.escena)}</div>`;
    const [lejos, medio] = Cartas.FONDOS[c.fondo]();
    // A carta completa se sube la escena, que abajo va el texto
    const sube = entera ? 56 : 0;
    return capa(-1, lejos, sube) + capa(0.2, medio, sube) + capa(1.4, c.fig(entera ? 1.2 : 1), sube);
  }

  /** La carta, como texto HTML. */
  function html(c, acabado = 'normal') {
    const [familia, color, oscuro] = FAMILIAS[c.fam];
    const entera = acabado === 'full' || acabado === 'oro';
    const t = acabado === 'censurada' ? (x, k) => tacha(x, c.n + k) : esc;
    return `<article class="carta a-${acabado} ${entera ? 'entera' : ''} ${c.escena ? 'con-escena' : ''}" style="--c:${color};--co:${oscuro}" aria-label="${esc(c.nombre)}, ${ACABADOS[acabado].nombre}">
      <div class="arte">${dibujo(c, entera)}${acabado === 'normal' ? '' : '<i class="papel"></i>'}</div>
      <header><h3${c.nombre.length > 16 ? ' class="largo"' : ''}>${t(c.nombre, 1)}</h3><span class="mando"><small>Mando</small>${c.mando}</span></header>
      <p class="familia">${familia}</p>
      <div class="cuerpo-carta">
        <div class="ataque"><b>${t(c.ataque, 2)}</b><em>${c.dano}</em></div><p>${t(c.texto, 3)}</p>
        <dl><div><dt>Debilidad</dt><dd>${esc(c.debil)}</dd></div><div><dt>Inmune a</dt><dd>${esc(c.resiste)}</dd></div></dl>
      </div>
      <p class="frase">${t(c.frase, 4)}</p>
      <footer><span>${acabado === 'oro' ? `N.º ${(c.n * 137) % 1975 + 1} de 1.975` : `Serie ${Series.de(c.n).romano}`}</span><span>${Series.marca(c.n)} <svg viewBox="0 0 12 12" aria-hidden="true">${RAREZAS[c.rareza][1]}</svg></span></footer>
      ${acabado === 'censurada' ? '<span class="sello-carta">Censurado</span>' : ''}${acabado === 'nodo' ? '<i class="rayas"></i>' : ''}<i class="brillo"></i>
    </article>`;
  }
  const dorso = () => `<div class="dorso" aria-hidden="true"><div>${Mascota.cabra()}<b>Claudillo</b></div></div>`;

  return { SERIE, FAMILIAS, ACABADOS, RAREZAS, html, dorso, FONDOS, capa, rayos, cielo, figura, sprite, sombra, nube, rep, esc };
})();
