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
    N: '#4A443A', // barrotes
    V: '#4C7A2E', // verde
    g: '#4F6B3A', // gorrillo de la cabra
    c: '#B8A68C', // pelo de la cabra
    C: '#93806A',
    h: '#5B4636', // cuernos y barba
    Z: '#3B5F7D', // gorro de dormir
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

  // La cabra de la Legión: gorrillo con borla, barba y manta con la bandera
  const CABRA = [
    '....g...............',
    '...gggg.............',
    '..gggggg............',
    '..RRRRRRhhh.........',
    '.R.cccccchh.........',
    '.R.cDcccc.hh........',
    '.G.cccccCc.h........',
    '..Dcccccc..........c',
    '..ccccccc.........cc',
    '...hcccccRRRRRRRccc.',
    '...h.ccccGGGGGGGccc.',
    '...h.ccccGGGGGGGccc.',
    '.....ccccRRRRRRRccc.',
    '.....cccccccccccccc.',
    '.....cc.cc....cc.cc.',
    '.....cC.cC....cC.cC.',
    '.....cC.cC....cC.cC.',
    '.....DD.DD....DD.DD.',
  ];

  /* Retratos del carné. S: camisa, H: pelo y P: piel cambian con cada persona */
  const CUERPO = ['', '', '', '', '', '',
    '....PPPPPPPPPPPPPP....', '....PPPPPPPPPPPPPP....', '....PPPPPPPPPPPPPP....', '....PPPPPPPPPPPPPP....',
    '....PPPPPPPPPPPPPP....', '....PPPPPPPPPPPPPP....', '....PPPPPPPPPPPPPP....',
    '...SSSSSSSSSSSSSSSS...', '..SSSSSSSWWWWSSSSSSS..', '..SSSSSSSSWWSSSSSSSS..', '..SSSSSSSSSSSSSSSSSS..', '..SSSSSSSSSSSSSSSSSS..'];
  const OJOS = ['', '', '', '', '', '', '', '', '.......DD....DD.......', '.......DD....DD.......'];
  const BOCA = ['', '', '', '', '', '', '', '', '', '', '', '.........DDDD.........'];
  const PELO = ['', '', '', '', '......HHHHHHHHHH......', '....HHHHHHHHHHHHHH....', '....HHHH......HHHH....', '....H............H....'];
  const RETRATOS = {
    pantano: [CUERPO, OJOS, BOCA, ['', '', '.......GGGGGGGG.......', '.....GGGGGWWGGGGG.....', '....GGGGGGWWGGGGGG....', '...GGGGGGGGGGGGGGGG...']],
    siesta: [CUERPO, BOCA, ['', '', '', '', '', '', '', '', '', '......DDDD..DDDD......'],
      ['.......ZZZZZZ.........', '......ZZZZZZZZZZ......', '.....ZZWWZZZZZZZZZ....', '....ZZZZZZZWWZZZZZZ...', '....ZZZZZZZZZZZZ.ZZZ..', '....WWWWWWWWWWWWWW.WW.', '..................WWW.']],
    'cuñado': [CUERPO, PELO, ['', '', '', '', '', '', '', '', '....DDDDDDDDDDDDDD....', '.....DDDDD..DDDDD.....', '.....DDDD....DDDD.....', '........DDDDDD........', '............GGGGG.....']],
    tijeras: [CUERPO, OJOS, BOCA, ['', '', '', '', '....VVVVVVVVVVVVVV....', '...VVVVVVVVVVVVVVVV...', '', '.....DDDDDDDDDDDD.....', '.....DWWWDDDDWWWD.....', '.....DWDWD..DWDWD.....', '.....DDDDD..DDDDD.....']],
    tomate: [['', '', '..........VV..........', '..........VV..........', '......VVVVVVVVVV......', '.....RRVVRRRRVVRR.....', '....RRRRRRRRRRRRRR....', '...RRRRRRRRRRRRRRRR...',
      '...RRRWWWRRRRWWWRRR...', '...RRRWDWRRRRWDWRRR...', '...RRRRRRRRRRRRRRRR...', '...RRRRRRDDDDRRRRRR...', '...RRRRRDRRRRDRRRRR...', '...RRRRRRRRRRRRRRRR...', '....RRRRRRRRRRRRRR....', '......RRRRRRRRRR......', '......DD......DD......', '.....DDD......DDD.....'],
      Array(18).fill('.N....N....N....N....N')],
  };
  const PIELES = ['#E0A27A', '#C98B5E', '#8A5A3C', '#F0C09A', '#D2694A', '#A8704C'];
  const PELOS = ['#231B17', '#5A3A28', '#8C8676', '#B8893F', '#7A2E1C'];
  const CAMISAS = ['#3B5F7D', '#6E7F4E', '#7A4B5B', '#4F6B66', '#A65A1E'];

  const TRICORNIO = '<path d="M2 0h9v-2h-1v-2h-7v2h-1z" fill="#231B17"/>';

  // Une los píxeles seguidos del mismo color en un solo rectángulo
  const pixeles = (filas, extra = {}) => filas.map((fila, y) => {
    let out = '';
    for (let x = 0; x < fila.length;) {
      const c = fila[x];
      let ancho = 1;
      while (fila[x + ancho] === c) ancho++;
      const color = extra[c] || COLOR[c];
      if (color) out += `<rect x="${x}" y="${y}" width="${ancho}" height="1" fill="${color}"/>`;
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
    /** Cara para el carné. La semilla decide piel, pelo y camisa. */
    retrato(rasgo, semilla) {
      if (rasgo === 'cabra') return svg('0 -1 20 19', pixeles(CABRA), 'retrato');
      if (!RETRATOS[rasgo]) return svg('-2 -5 22 19', pixeles(GALLINA) + TRICORNIO, 'retrato');
      const de = (lista, salto) => lista[Math.floor(semilla / salto) % lista.length];
      const suyos = { P: de(PIELES, 1), H: de(PELOS, 7), S: de(CAMISAS, 41) };
      return svg('0 0 22 18', RETRATOS[rasgo].map((filas) => pixeles(filas, suyos)).join(''), 'retrato');
    },
    /** El escudo: la cabra, que es lo que dio el presupuesto. */
    cabra: () => svg('0 0 20 18', pixeles(CABRA), 'cabra'),
    /** Con tricornio, si está de guardia. */
    gallina: (guardia = false) => svg('0 0 18 14', pixeles(GALLINA) + (guardia ? TRICORNIO : ''), 'gallina'),
  };
})();
