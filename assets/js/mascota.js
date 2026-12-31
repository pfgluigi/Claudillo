/* La mascota y el "águila", en pixel art. Cada letra es un píxel de color.
   Se dibuja por capas para poder animar cada una por separado desde el CSS. */
const Mascota = (() => {
  const COLOR = {
    K: '#7A7B45', // caqui del gorrillo
    k: '#5B5C31', // caqui en sombra
    R: '#B3261E', // rojo
    G: '#F0B429', // gualda
    T: '#D2694A', // cuerpo
    t: '#B65337', // cuerpo en sombra
    D: '#231B17', // bigote y ojos
    B: '#6B4430', // botas de cuero
    W: '#FFFDF6',
    A: '#C4E8FF', // lágrima
  };

  const CAPAS = {
    cuerpo: [
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
      '......................',
      '....TTTTTTTTTTTTTT....',
      '....TTTTTTTTTTTTTT....',
      '....TTTTTTTTTTTTTT....',
      '....TTTTTTTTTTTTTT....',
      '....TTTTTTTTTTTTTT....',
      '....TTTTTTTTTTTTTT....',
      '....TTTTTTTTTTTTTT....',
      '....RRRRRRRRRRRRRR....',
      '....GGGGGGGGGGGGGG....',
      '....RRRRRRRRRRRRRR....',
    ],
    gorro: [
      '..........KK..........',
      '........KKKKKK........',
      '......KKKKKKKKKK......',
      '....KKKKKKKKKKKKKK....',
      '....kkkkkkkkkkkkkk....',
      '....RRRRRRRRRRRRRR....',
    ],
    borla: [
      '............RR........',
      '..............R.......',
      '..............R.......',
      '.............GGG......',
      '.............GGG......',
      '.............G.G......',
    ],
    cejas: [
      '', '', '', '', '', '', '',
      '......DDD....DDD......',
    ],
    ojos: [
      '', '', '', '', '', '', '', '',
      '.......DD....DD.......',
      '.......DD....DD.......',
    ],
    bigote: [
      '', '', '', '', '', '', '', '', '', '',
      '.........DDDD.........',
      '........DDDDDD........',
    ],
    medallas: [
      '', '', '', '', '', '', '', '', '', '', '',
      '..............R.R.....',
      '..............G.G.....',
    ],
    brazoI: [
      '', '', '', '', '', '', '', '', '',
      '..TT..................',
      '..TT..................',
      '..tt..................',
    ],
    brazoD: [
      '', '', '', '', '', '', '', '', '',
      '..................TT..',
      '..................TT..',
      '..................tt..',
    ],
    // Saludo militar: la mano a la gorra
    saludo: [
      '',
      '',
      '',
      '',
      '...............TT.....',
      '...............TTTT...',
      '..................TT..',
      '...................TT.',
      '...................TT.',
      '..................TT..',
      '..................T...',
    ],
    botaI: [
      '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
      '.....BBB..............',
      '....BBBB..............',
    ],
    botaD: [
      '', '', '', '', '', '', '', '', '', '', '', '', '', '', '', '',
      '..............BBB.....',
      '..............BBBB....',
    ],
    lagrimas: [
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '......AA.......AA.....',
      '......AA.......AA.....',
    ],
  };

  const GALLINA = [
    '.....RR...........',
    '....RRRR..........',
    '....tttt..........',
    '..GGtDtt........t.',
    '..GGtttt......ttt.',
    '....Rtttttttttttt.',
    '....Rttttttttttt..',
    '.....tttTTTTTttt..',
    '.....ttttTTTtttt..',
    '......ttttttttt...',
    '.......ttttttt....',
    '........G..G......',
    '........G..G......',
    '.......GG.GG......',
  ];

  const TRICORNIO = '<path d="M2 0h9v-2h-1v-2h-7v2h-1z" fill="#231B17"/>';

  // Une los píxeles seguidos del mismo color en un solo rectángulo
  const pixeles = (filas) => filas.map((fila, y) => {
    let out = '';
    for (let x = 0; x < fila.length;) {
      const c = fila[x];
      let ancho = 1;
      while (fila[x + ancho] === c) ancho++;
      if (COLOR[c]) out += `<rect x="${x}" y="${y}" width="${ancho}" height="1" fill="${COLOR[c]}"/>`;
      x += ancho;
    }
    return out;
  }).join('');

  const svg = (vb, contenido, clase) =>
    `<svg class="${clase}" viewBox="${vb}" shape-rendering="crispEdges" aria-hidden="true">${contenido}</svg>`;

  return {
    /** pose: '' | 'saluda' | 'marcha' | 'llora' */
    dibujar(pose = '') {
      const capas = Object.entries(CAPAS)
        .map(([nombre, filas]) => `<g class="m-${nombre}">${pixeles(filas)}</g>`).join('');
      return svg('0 0 22 18', capas, `mascota ${pose}`);
    },
    /** Con tricornio, si está de guardia. */
    gallina: (guardia = false) => svg('0 0 18 14', pixeles(GALLINA) + (guardia ? TRICORNIO : ''), 'gallina'),
  };
})();
