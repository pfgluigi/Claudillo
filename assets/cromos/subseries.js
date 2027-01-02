/* Las subseries: cada una con su propio diseño. Una carta de subserie se reconoce porque lleva «sub». */
const Subseries = (() => {
  const { esc, cielo, rayos, figura, sprite, sombra, nube, rep, capa } = Cartas;
  const TIPOS = {
    instantanea: { cod: 'IN', nombre: 'Instantánea', total: 18, pct: '26 % en la cuarta carta', horizontal: true, lema: 'Un fotograma que se salvó de las tijeras', que: 'Horizontales, como un fotograma de noticiario con sus perforaciones.', valor: 60 },
    parte: { cod: 'PA', nombre: 'El Parte', total: 20, pct: '26 % en la cuarta carta', lema: 'Palabra de Claudillo', que: 'Una frase suya en portada. Hay cientos en la web de donde elegir.', valor: 80 },
    expediente: { cod: 'EX', nombre: 'Expediente', total: 24, pct: '16 % en la cuarta carta', lema: 'Pasó de verdad', que: 'Gente de la época y cosas que pasaron de verdad. Claudillo les abre ficha y siempre queda peor que ellos.', valor: 140 },
    chocolate: { cod: 'CH', nombre: 'Chocolates La Cabra', total: 18, pct: '10 % en la cuarta carta', lema: 'Venía con la onza', que: 'Como los cromos que salían en las tabletas: litografía descolorida y conocimientos inútiles.', valor: 45 },
    cartel: { cod: 'CA', nombre: 'Cartel de cine', total: 12, pct: '9 % en la quinta carta', lema: 'Autorizada para todos los públicos y una cabra', que: 'Películas que la censura dejó en doce minutos.', valor: 700 },
    firmada: { cod: 'FI', nombre: 'Firmada', total: 10, pct: '5 % en la quinta carta', lema: 'Firmada de su puño, letra o pezuña', que: 'La firma se escribe delante de ti. De cien copias salieron 114, como siempre.', valor: 1800 },
    reliquia: { cod: 'RE', nombre: 'Reliquia', total: 10, pct: '5 % en la quinta carta', lema: 'Lleva un trozo de verdad. Más o menos', que: 'Con una ventana y un trozo de tela dentro. El certificado lo firma el interesado.', valor: 2500 },
    trofeo: { cod: 'TR', nombre: 'Premio', total: 4, lema: 'Serie completa. La cabra se cuadra ante usted', que: 'No sale en ningún sobre. Solo lo tiene quien ha completado la serie.', valor: 500000 },
    desplegable: { cod: 'DE', nombre: 'Desplegable', total: 2, pct: '0,5 % en la quinta carta', lema: 'Solo existe una en todo el mundo', que: 'Uno de uno. Se abre en cuatro hojas, con cuatro firmas y cuatro trozos de tela.', valor: 114000 },
  };

  /* ---------- Políticos en pixel art: rectángulos [x, y, ancho, alto, color] ---------- */
  const px = (l) => l.map(([x, y, w, h, c]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`).join('');
  const busto = (piel, l) => `<svg viewBox="0 0 22 18" shape-rendering="crispEdges" aria-hidden="true">${px([[4, 5, 14, 8, piel], [9, 12, 4, 2, piel], ...l])}</svg>`;
  const traje = (c, camisa, corbata) => [[3, 13, 16, 1, c], [2, 14, 18, 4, c], [8, 13, 6, 1, camisa], [9, 14, 4, 2, camisa], [10, 16, 2, 1, camisa], ...(corbata ? [[10, 13, 2, 4, corbata]] : [])];
  const N = '#231B17';
  const CARAS = {
    fraga: busto('#DBA079', [[2, 14, 18, 4, '#DBA079'], [3, 13, 16, 1, '#DBA079'], [8, 14, 1, 1, '#C48860'], [13, 14, 1, 1, '#C48860'], [0, 16, 22, 2, '#4F9FC4'], [1, 15, 3, 1, '#BFE3EE'], [8, 15, 4, 1, '#BFE3EE'], [16, 15, 4, 1, '#BFE3EE'], [4, 3, 14, 2, '#2B201A'], [5, 2, 11, 1, '#2B201A'], [4, 5, 2, 2, '#2B201A'], [16, 5, 2, 2, '#2B201A'], [6, 7, 4, 1, N], [12, 7, 4, 1, N], [7, 8, 2, 1, N], [13, 8, 2, 1, N], [10, 8, 2, 2, '#C48860'], [8, 11, 6, 1, '#FFFDF6'], [7, 10, 1, 1, '#9C4A3C'], [14, 10, 1, 1, '#9C4A3C'], [3, 3, 1, 1, '#BFE3EE'], [18, 2, 1, 2, '#BFE3EE'], [2, 6, 1, 1, '#BFE3EE']]),
    serrano: busto('#EBBE9A', [...traje('#1D1B22', '#F4F1E8', '#1D1B22'), [4, 3, 14, 2, '#D9D2C0'], [5, 2, 12, 1, '#D9D2C0'], [3, 4, 2, 4, '#D9D2C0'], [17, 4, 2, 4, '#D9D2C0'], [6, 3, 9, 1, '#F1ECDD'], [7, 6, 3, 1, '#A89E88'], [12, 7, 3, 1, '#A89E88'], [7, 8, 2, 1, '#4D86A8'], [13, 8, 2, 1, '#4D86A8'], [10, 8, 2, 2, '#D5A07C'], [8, 10, 6, 1, '#8C806A'], [9, 11, 4, 1, '#9C4A3C'], [4, 15, 2, 1, '#F0B429'], [4, 16, 2, 1, '#F0B429']]),
    filek: busto('#E6B48E', [...traje('#4A4038', '#F4F1E8', '#5E7F36'), [5, 0, 12, 4, '#33291F'], [3, 4, 16, 1, '#33291F'], [5, 3, 12, 1, '#8A5A2B'], [7, 7, 3, 1, N], [12, 6, 4, 1, '#F0B429'], [12, 9, 4, 1, '#F0B429'], [12, 7, 1, 2, '#F0B429'], [15, 7, 1, 2, '#F0B429'], [13, 7, 2, 2, '#DDEFF4'], [13, 8, 1, 1, N], [7, 8, 2, 1, N], [15, 10, 1, 3, '#F0B429'], [10, 8, 2, 2, '#CF9870'], [7, 10, 7, 1, '#5A3A28'], [6, 9, 1, 1, '#5A3A28'], [9, 11, 4, 1, '#9C4A3C'], [1, 9, 2, 2, '#C4703F'], [0, 11, 4, 6, '#7FB36A'], [1, 12, 1, 4, '#D5EBC4'], [0, 17, 4, 1, '#5E8C4A']]),
    bahamontes: busto('#CE9468', [[3, 13, 16, 1, '#F7D774'], [2, 14, 18, 4, '#F7D774'], [2, 16, 18, 1, '#B3261E'], [9, 13, 4, 1, '#CE9468'], [4, 3, 14, 2, '#FFFDF6'], [6, 2, 10, 1, '#FFFDF6'], [9, 2, 3, 3, '#B3261E'], [3, 5, 8, 1, '#E4D9BE'], [15, 5, 3, 2, '#2B201A'], [7, 7, 2, 1, N], [13, 7, 2, 1, N], [7, 8, 2, 1, N], [13, 8, 2, 1, N], [10, 8, 2, 3, '#B67C52'], [8, 11, 6, 1, '#9C4A3C'], [0, 8, 3, 2, '#F4B6C2'], [1, 7, 3, 2, '#FFF3D0'], [0, 10, 4, 1, '#F4B6C2'], [1, 11, 3, 2, '#C9924E'], [1, 13, 2, 2, '#B07C3A'], [2, 15, 1, 1, '#B07C3A']]),
  };

  /* ---------- Firmas ---------- */
  const trazo = (d, c, g = 3) => `<path pathLength="1" d="${d}" fill="none" stroke="${c}" stroke-width="${g}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const FIRMAS = {
    claudillo: (c) => trazo('M34 22C14 6 2 34 20 44c12 6 20-4 22-10l8-28-8 38c4-2 10-16 14-14 4 1-4 14 2 13 6 0 7-14 10-13-3 8-2 14 2 13 5-1 8-15 12-12-5 3-8 14-2 14 7 0 10-26 14-34-4 12-8 32-4 34 4 1 6-6 8-14l-2 14c6 0 8-30 12-36-4 12-9 34-4 36 6 0 8-30 13-36-5 13-9 34-3 36 10 2 12-16 20-12 6 4-6 16-10 11-3-5 6-14 16-10', c) + trazo('M12 58c40-8 90-10 148-4-50-2-96 2-128 12 36-4 70-6 104-2', c, 2),
    cabra: () => [[36, 34, -18], [92, 26, 8], [142, 40, 22]].map(([x, y, a], i) => `<g class="pezuna" style="--d:${i}" transform="translate(${x} ${y}) rotate(${a})"><path d="M-3-18C-18-16-18 8-12 18c4 4 8 2 9-4zM3-18C18-16 18 8 12 18c-4 4-8 2-9-4z" fill="#3A2415"/></g>`).join(''),
    cunado: (c) => `<text class="a-mano" x="4" y="46" font-family="Caveat, cursive" font-weight="600" font-size="45" fill="${c}">Tu cuñado</text>` + trazo('M8 58c40-5 100-6 146 0', c, 2.5),
    censor: (c) => trazo('M14 40c0-22 14-30 20-22M14 40c2 10 14 8 20 2M44 40c6-20 12-14 10-4s-10 10-10 4M62 30v14c4-12 8-14 10-4M82 28c-8 0-8 8-2 8s6 10-4 8M96 36c8-2 8-10 2-8s-6 16 6 12', c) + '<path class="tapa" d="M4 16h132v32H4z" fill="#15100D"/>',
  };
  const firma = (k, c = '#1F4E9E') => `<svg class="firma" viewBox="0 0 172 72" aria-label="Firma">${FIRMAS[k](c)}</svg>`;

  /* ---------- Telas ---------- */
  const TELAS = {
    mantel: 'repeating-linear-gradient(0deg, rgb(179 38 30 / .62) 0 9%, transparent 9% 18%), repeating-linear-gradient(90deg, rgb(179 38 30 / .62) 0 5%, transparent 5% 10%), #FFFDF6',
    cinta: 'linear-gradient(0deg, #B3261E 0 27%, #F0B429 27% 73%, #B3261E 73%)',
    manta: 'repeating-linear-gradient(90deg, #6B4A2E 0 4%, #8A6440 4% 9%, #C9A46A 9% 10%, #8A6440 10% 15%), #7A5636',
    sabana: 'repeating-linear-gradient(0deg, #DCE8EE 0 7%, #F4F8FA 7% 14%)',
    butaca: 'radial-gradient(circle at 25% 30%, #7C1414 0 4%, transparent 5%), radial-gradient(circle at 75% 70%, #7C1414 0 4%, transparent 5%), #A32420',
    visillo: 'radial-gradient(circle, #fff 0 22%, transparent 24%) 0 0 / 7% 20%, #C9D6C4',
  };
  const tela = (k) => `<i class="tela" style="--tela:${TELAS[k]}"></i>`;

  /* ---------- Carteles ---------- */
  const teñido = (svg, c) => svg.replace(/fill="#[0-9A-Fa-f]{6}"/g, `fill="${c}"`);
  const CARTELES = {
    pantano: () => [cielo('#5A1230', '#F58A34') + '<circle cx="100" cy="128" r="58" fill="#FFD76A"/><circle cx="100" cy="128" r="74" fill="#FFD76A" opacity=".3"/>' + nube(-10, 64, 2.2, '#B8433A') + nube(124, 50, 2.6, '#8E2A3A'), '<path d="M-20 172l44-34 30 20 30-14h32l34 14 26-20 44 34v20H-20z" fill="#5B1B34"/><path d="M-20 196h240v104H-20z" fill="#3A1230"/>' + rep(9, (i) => `<path d="M${40 + (i * 37) % 60 + i * 3} ${204 + i * 9}h${70 - i * 6}v3h-${70 - i * 6}z" fill="#F58A34" opacity="${0.8 - i * 0.07}"/>`), figura(teñido(Mascota.dibujar('saluda'), '#2A0B22'), 74, 200, 74, 18 / 22) + figura(teñido(Mascota.cabra(), '#2A0B22'), 138, 200, 72, 18 / 20)],
    croqueta: () => [cielo('#7EC3D8', '#CBEAF0') + '<path d="M-20 96q15-8 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0v220H-20z" fill="#E9C98A"/><path d="M-20 96q15-8 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0v5q-15 8-30 0t-30 0-30 0-30 0-30 0-30 0-30 0-30 0z" fill="#FFF3D0"/><path d="M-20 170h240v130H-20z" fill="#B9853C" opacity=".55"/>', figura(Mascota.dibujar('marcha'), 112, 104, 34, 18 / 22) + '<path d="M84 98q28 12 56 0v20H84z" fill="#E9C98A"/>', `${sprite('croqueta', 100, 246, 150)}<path d="M58 196h84l-8 22-9-14-9 16-9-16-8 16-9-16-9 16-9-14z" fill="#2A120A"/><path d="M62 196l7 11 7-11 7 11 7-11 7 11 7-11 7 11 7-11 7 11 7-11 7 11 4-11z" fill="#FFFDF6"/>`],
    cabra: () => [cielo('#0E1A33', '#1E3357') + '<path d="M-20 206h240v140H-20z" fill="#0A1120"/>', '<path d="M40 74h120v132H40z" fill="#16233F"/><path d="M46 80h108v126H46z" fill="#F4C64B"/><path d="M46 206h108l90 120H-44z" fill="#F4C64B" opacity=".45"/>', figura(teñido(Mascota.cabra(), '#0B1222'), 102, 208, 112, 18 / 20) + '<path d="M14 64h28v146H14z" fill="#223457"/><circle cx="35" cy="146" r="3.5" fill="#F4C64B"/>'],
  };

  const K = (sub, k, nombre, mas) => ({ sub, n: `${TIPOS[sub].cod}-${String(k).padStart(2, '0')}`, nombre, rareza: 'sub', ...mas });
  const LISTA = [
    K('instantanea', 3, 'Nadie sabía cómo se paraba', { escena: 'desfile', pie: 'Paseo de la Castellana. Siguen andando.' }),
    K('instantanea', 7, 'El pez estaba de acuerdo', { escena: 'pesca', pie: 'A bordo del Azorado. El buzo no consta.' }),
    K('instantanea', 11, 'Aquí lo arreglaron todo', { escena: 'bar', pie: 'Bar Manolo, entre la segunda y la sexta.' }),
    K('parte', 1, 'Consenso', { frase: 'Me he consultado a mí mismo y hay consenso.', pose: 'saluda', suelto: 'Aplaudió él también' }),
    K('parte', 6, 'La realidad', { frase: 'Yo no me equivoco. A veces la realidad llega tarde.', pose: '', suelto: 'Se ha multado a la realidad' }),
    K('parte', 14, 'Las elecciones', { frase: 'Las elecciones salieron tan bien que no hizo falta hacerlas.', pose: 'llora', suelto: 'Ganó por 114 a nada' }),
    K('expediente', 1, 'Manuel Fraga', { cara: 'fraga', hecho: 'Se bañó en Palomares para enseñar que el agua estaba bien.', fecha: 'Almería, marzo de 1966', nota: 'Se lo pedí antes a la cabra. Dijo que no.' }),
    K('expediente', 3, 'Ramón Serrano Suñer', { cara: 'serrano', hecho: 'Era el cuñado. Le llamaban el Cuñadísimo.', fecha: 'Ministro hasta 1942', nota: 'Lo sabía todo. Hasta que le pregunté algo.' }),
    K('expediente', 6, 'Albert von Filek', { cara: 'filek', hecho: 'Vendió gasolina hecha con agua del Jarama y hierbas.', fecha: 'Recién acabada la guerra', nota: 'A mí no me engañó. Se la compré por educación.' }),
    K('expediente', 7, 'Federico Martín Bahamontes', { cara: 'bahamontes', hecho: 'Llegó arriba el primero y se paró a comerse un helado.', fecha: 'Tour de Francia, 1954', nota: 'Yo también subo puertos. En coche.' }),
    K('chocolate', 2, 'El botijo', { fig: ['botijo', 84], fondo: 'campo', saber: 'El botijo enfría el agua sudando. Es el único del ministerio que lo hace.' }),
    K('chocolate', 5, 'El seiscientos', { fig: ['coche', 132], fondo: 'carretera', saber: 'Lleva a ocho personas, un colchón y una abuela. No necesariamente en ese orden.' }),
    K('chocolate', 9, 'El águila', { fig: ['aguila', 116], fondo: 'viento', saber: 'Vuela muy alto. Se sospecha que para no oír el discurso.' }),
    K('cartel', 1, 'Lo que el Pantano se Llevó', { arte: 'pantano', titulo: 'Lo que el <b>Pantano</b> se Llevó', gancho: 'Francamente, querida, está inaugurado', credito: 'Con la Cabra, el Cuñado y 3.000 extras de cartón' }),
    K('cartel', 3, 'Croqueta', { arte: 'croqueta', titulo: '<b>Croqueta</b>', gancho: 'Va a necesitar un plato más grande', credito: 'Basada en una sobra real' }),
    K('cartel', 6, 'La Cabra Siempre Llama Dos Veces', { arte: 'cabra', titulo: 'La <b>Cabra</b> siempre llama dos veces', gancho: 'A la tercera se come la puerta', credito: 'La censura cortó la segunda llamada' }),
    K('firmada', 1, 'Claudillo', { base: 1, firma: 'claudillo', num: '114/100' }),
    K('firmada', 2, 'La Cabra', { base: 23, firma: 'cabra', num: '3/100' }),
    K('firmada', 5, 'Cuñado de Primera Clase', { base: 84, firma: 'cunado', num: '101/100' }),
    K('firmada', 7, 'El Censor', { base: 70, firma: 'censor', num: '██/100' }),
    K('reliquia', 1, 'Cinta del Pantano 614', { tela: 'cinta', certifica: 'Cortada por el interesado en persona, al tercer intento.', num: '04/05', pose: 'saluda' }),
    K('reliquia', 2, 'Mantel de la Croqueta', { tela: 'mantel', certifica: 'La mancha es de época. No lavar.', num: '02/05', fig: ['croqueta', 92] }),
    K('reliquia', 5, 'Manta de la Siesta', { tela: 'manta', certifica: 'Aún está caliente. Devuélvase antes de las siete.', num: '01/05', retrato: 'siesta' }),
    K('desplegable', 1, 'El Consejo de Ministros', { hojas: [['Claudillo', 'Presidente y público', 'claudillo', 'butaca', 'gloria', () => figura(Mascota.dibujar('saluda'), 100, 208, 112, 18 / 22)], ['La Cabra', 'Ministra de todo', 'cabra', 'cinta', 'campo', () => figura(Mascota.cabra(), 100, 207, 116, 18 / 20)], ['El Cuñado', 'Ministro de Opinión', 'cunado', 'mantel', 'bar', () => figura(Mascota.retrato('cuñado', 31), 100, 210, 108, 18 / 22)], ['El Censor', 'Ministro de ██████', 'censor', 'visillo', 'despacho', () => figura(Mascota.retrato('tijeras', 90), 100, 210, 108, 18 / 22)]] }),
  ];

  const fondo = (k, fig) => { const [a, b] = Cartas.FONDOS[k](); return capa(-1, a) + capa(0.2, b) + capa(1.4, fig); };
  const pie = (c, x = '') => `<footer>${Series.marca(c.n)}${x ? `<span>${x}</span>` : ''}</footer>`;
  const fin = '<i class="brillo"></i></article>';
  const abre = (c) => `<article class="carta sub s-${c.sub}" aria-label="${esc(c.nombre)}, ${TIPOS[c.sub].nombre}">`;

  const PINTA = {
    instantanea: (c) => `${abre(c)}<i class="dientes"></i><div class="arte"><div class="escenario">${c.escena ? Escenas.dibujar(c.escena) : `<svg class="escena" viewBox="-20 82 240 135" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Cartas.FONDOS[c.fondo]().join('')}${c.fig(1)}</svg>`}</div><i class="grano"></i></div><div class="leyenda"><h3>${esc(c.nombre)}</h3><p>${esc(c.pie)}</p></div><i class="dientes abajo"></i>${pie(c, 'Instantánea')}${fin}`,
    parte: (c) => `${abre(c)}<div class="cabecera"><b>El Parte</b><span>Diario único de la mañana</span><span>Precio: callarse</span></div><blockquote style="--t:${c.frase.length > 46 ? 9.2 : 10.6}cqw">«${esc(c.frase)}»</blockquote><p class="suelto${c.con ? ' alto' : ''}">${esc(c.suelto)}</p><div class="orla">${c.con ? `<svg viewBox="0 0 22 18" overflow="visible" shape-rendering="crispEdges" aria-hidden="true">${Mascota.dibujar(c.pose).replace('<svg ', '<svg width="22" height="18" ')}${Arte.pix(c.con)}</svg>` : Mascota.dibujar(c.pose)}</div>${pie(c, 'Edición aprobada')}${fin}`,
    expediente: (c) => `${abre(c)}<div class="pestana">Expediente ${c.n}</div><div class="hoja"><div class="foto-ex">${c.retrato || CARAS[c.cara]}</div><h3>${esc(c.nombre)}</h3><p class="motivo">Motivo del expediente:</p><blockquote>${esc(c.hecho)}</blockquote><p class="fecha">${esc(c.fecha)}</p></div><p class="nota-c">${esc(c.nota)}</p><span class="tampon">Abierto</span>${pie(c)}${fin}`,
    chocolate: (c) => `${abre(c)}<div class="marca"><b>Chocolates La Cabra</b></div><div class="arte">${fondo(c.fondo, typeof c.fig === 'function' ? c.fig(1) : sombra(100, 206, 44) + sprite(c.fig[0], 100, 207, c.fig[1]))}<i class="trama"></i></div><h3>${esc(c.nombre)}</h3><p>${esc(c.saber)}</p>${pie(c, 'Conocimientos inútiles')}${fin}`,
    cartel: (c) => `${abre(c)}<div class="arte ar-${c.arte || 'otra'}">${(c.capas || CARTELES[c.arte])().map((x, i) => capa([-1, 0.3, 1.5][i], x, 40)).join('')}</div><p class="gancho">${esc(c.gancho)}</p><h3>${c.titulo}</h3><p class="credito">${esc(c.credito)}</p>${pie(c, 'Cartel de cine')}<i class="papel"></i>${fin}`,
    firmada: (c, b = Cartas.SERIE.find((x) => x.n === c.base || x.nombre === c.base)) => Cartas.html(b, 'full').replace(Series.marca(b.n), Series.marca(c.n)).replace(`<span>Serie ${Series.de(b.n).romano}</span>`, `<span>Serie ${Series.de(c.n).romano}</span>`).replace('<article class="carta', `<article class="carta s-firmada`).replace('<i class="brillo">', `<div class="placa">${firma(c.firma)}</div><span class="num">${c.num}</span><i class="brillo">`),
    reliquia: (c) => `${abre(c)}<div class="arte">${capa(-0.6, cielo('#3B1020', '#1A060E') + rayos(100, 150, '#7C2438', 20, 0.6))}${capa(1.3, c.figura ? c.figura(1) : c.fig ? sombra(100, 176, 46) + sprite(c.fig[0], 100, 177, c.fig[1]) : figura(c.pose ? Mascota.dibujar(c.pose) : Mascota.retrato(c.retrato, 12), 100, 178, 100, 18 / 22))}</div><h3>${esc(c.nombre)}</h3><div class="ventana">${tela(c.tela)}</div><p>${esc(c.certifica)}</p><p class="certifica">Certificado auténtico, porque lo digo yo</p>${pie(c, c.num)}${fin}`,
    trofeo: (c) => `${abre(c)}<div class="rayos-tr"></div><p class="cinta-tr">Serie ${Series.de(c.n).romano} completa</p><div class="laurel"><svg viewBox="0 0 200 170" aria-hidden="true">${[-1, 1].map((l) => `<g transform="translate(100 0) scale(${l} 1)">${rep(7, (i) => `<path transform="translate(${44 + Math.sin(i / 2.1) * 38} ${150 - i * 19}) rotate(${52 - i * 15})" d="M0 0c8-13 22-13 30-6-7 11-20 14-30 6z" fill="#F7D774" stroke="#8C5B06"/>`)}</g>`).join('')}${c.figura(1)}</svg></div><h3>${esc(c.nombre)}</h3><p class="frase-tr">${esc(c.frase)}</p>${pie(c, 'Uno por completista')}<i class="papel"></i>${fin}`,
    desplegable: (c) => `<article class="carta sub s-tapa" aria-label="${c.nombre}, desplegable"><div><small>Desplegable</small><b>${c.nombre}</b>${Mascota.cabra()}<em>1 de 1</em></div>${pie(c)}${fin}`,
  };

  /** Las cuatro hojas de un desplegable abierto. */
  const abierto = (c) => `<div class="hojas-abiertas">${c.hojas.map(([nombre, cargo, f, t, fon, fig], i) => `<div class="marco-carta" style="--i:${i}"><article class="carta sub s-hoja"><div class="arte">${fondo(fon, fig())}</div><h3>${nombre}</h3><p>${cargo}</p><div class="placa">${firma(f)}</div><div class="ventana">${tela(t)}</div><i class="brillo"></i></article></div>`).join('')}</div>`;

  // Las de humor negro, en negras.js
  Object.assign(TIPOS, Negras.TIPOS);
  Object.assign(PINTA, Negras.PINTA);
  LISTA.push(...Negras.LISTA.map((x) => K(...x)));
  /** Apuntar más cartas a una subserie (lote4.js). */
  const mas = (sub, desde, lista) => lista.forEach(([k, nombre, d]) => LISTA.push(K(sub, k, nombre, d)));
  return { TIPOS, LISTA, PINTA, abierto, mas, FIRMAS, TELAS, trazo };
})();
