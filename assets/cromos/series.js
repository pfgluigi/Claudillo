/* Las series, como las expansiones de cualquier colección seria. Cada carta es de una y solo de una.
   El orden de «cartas» es su número: cambiarlo cambia el número impreso. Para una serie nueva se añade otra
   entrada al final y se pasa herramientas/cromos.js, que lo lleva al servidor. «sale» es el día en que se
   pueden abrir sus sobres, a medianoche en España. */
const Series = (() => {
  const LISTA = [
    {
      nombre: 'Pantano Base', titulo: ['Pantano', 'Base'], sale: '2027-01-02', lema: 'El de siempre, pero el primero.',
      foil: ['#D9402F', '#9C1D1A', '#E2573A', '#7A1212', '#F6C545'], tinta: '#9C1D1A',
      simbolo: '<path d="M6 0C6 0 1.5 5 1.5 7.700A4.500 4.300 0 0 0 10.500 7.700C10.500 5 6 0 6 0z"/>',
      cartas: [1, 3, 4, 14, 16, 19, 26, 23, 24, 40, 46, 51, 57, 60, 38, 64, 65, 72, 80, 85, 93, 52, 55, 61, 112, 118, 120, 123, 70, 77, 133, 134, 139, 144, 146, 84, 86, 91, 163, 169, 171, 176, 178, 179, 180, 'IN-02', 'IN-03', 'IN-09', 'IN-14', 'IN-18', 'PA-01', 'PA-03', 'PA-08', 'PA-12', 'PA-17', 'EX-01', 'EX-02', 'EX-09', 'EX-15', 'EX-19', 'EX-22', 'ES-02', 'ES-03', 'ES-08', 'ES-12', 'ES-16', 'ES-21', 'AR-01', 'AR-05', 'AR-09', 'AR-14', 'CH-02', 'CH-03', 'CH-08', 'CH-13', 'CA-01', 'CA-04', 'CA-09', 'FI-01', 'FI-03', 'FI-05', 'RE-01', 'RE-05', 'DE-01'],
      secretas: [182], premio: 'TR-01',
    },
    {
      nombre: 'La Cabra Contraataca', titulo: ['La Cabra', 'Contraataca'], sale: '2027-02-01', lema: 'Ha vuelto. Tiene hambre.',
      foil: ['#7FB04A', '#33591F', '#94C862', '#24421A', '#F7D774'], tinta: '#3F6B26',
      simbolo: '<path d="M1.500.5C1 4.500 2.200 6.200 4 6.800V10l2 2 2-2V6.800C9.800 6.200 11 4.500 10.500.5 9.800 3 8.800 4 7.500 4h-3C3.200 4 2.200 3 1.500.5z"/>',
      cartas: [2, 6, 7, 9, 15, 20, 28, 29, 31, 34, 35, 36, 37, 54, 62, 103, 66, 69, 71, 74, 79, 81, 87, 94, 102, 104, 110, 113, 114, 119, 124, 125, 130, 131, 135, 140, 141, 143, 148, 150, 154, 156, 158, 161, 166, 'IN-04', 'IN-05', 'IN-07', 'IN-10', 'IN-15', 'PA-04', 'PA-06', 'PA-09', 'PA-13', 'PA-19', 'EX-03', 'EX-04', 'EX-10', 'EX-16', 'EX-20', 'EX-23', 'ES-01', 'ES-05', 'ES-09', 'ES-13', 'ES-17', 'ES-23', 'AR-02', 'AR-06', 'AR-11', 'AR-16', 'AR-18', 'CH-04', 'CH-05', 'CH-10', 'CH-16', 'CA-05', 'CA-06', 'CA-12', 'FI-02', 'FI-08', 'RE-06', 'RE-09', 'RE-10'],
      secretas: [186], premio: 'TR-02',
    },
    {
      nombre: 'Croquetas Perdidas', titulo: ['Croquetas', 'Perdidas'], sale: '2027-03-01', lema: 'Había doce. Alguien sabe algo.',
      foil: ['#F2A93A', '#B5600F', '#F8C766', '#7E3F08', '#FFF0B8'], tinta: '#A8560C',
      simbolo: '<path fill-rule="evenodd" d="M6 2C2.500 2 .3 3.800.3 6.200S2.500 10.300 6 10.300s5.700-1.800 5.700-4.100S9.500 2 6 2zM3.300 5h1.800v1.800H3.300zM7 5h1.800v1.800H7z"/>',
      cartas: [8, 11, 12, 13, 18, 22, 98, 39, 42, 44, 48, 49, 53, 58, 67, 76, 82, 88, 89, 95, 96, 97, 99, 100, 106, 107, 108, 115, 121, 126, 127, 128, 132, 136, 138, 145, 147, 157, 162, 165, 168, 172, 173, 174, 177, 'IN-06', 'IN-11', 'IN-12', 'IN-17', 'PA-05', 'PA-10', 'PA-14', 'PA-15', 'PA-20', 'EX-05', 'EX-07', 'EX-11', 'EX-13', 'EX-17', 'EX-21', 'ES-04', 'ES-06', 'ES-10', 'ES-14', 'ES-18', 'ES-24', 'AR-03', 'AR-07', 'AR-12', 'AR-15', 'AR-17', 'CH-06', 'CH-09', 'CH-11', 'CH-14', 'CH-17', 'CA-02', 'CA-03', 'CA-10', 'FI-06', 'FI-10', 'RE-02', 'RE-03', 'RE-07'],
      secretas: [184, 185], premio: 'TR-03',
    },
    {
      nombre: 'Destinos Censurados', titulo: ['Destinos', 'Censurados'], sale: '2027-04-01', lema: 'Esta serie no existe. Circulen.',
      foil: ['#7A58B4', '#2E1C50', '#9576CE', '#1B1030', '#E0708A'], tinta: '#4A3080',
      simbolo: '<path d="M1 .5 6 6l5-5.500L8 7.200A2.300 2.300 0 1 1 6 8.600a2.300 2.300 0 1 1-2-1.400z"/>',
      cartas: [5, 10, 17, 21, 25, 30, 32, 33, 27, 43, 45, 47, 50, 56, 59, 63, 41, 68, 75, 78, 83, 90, 92, 101, 105, 109, 111, 116, 117, 122, 73, 129, 137, 142, 149, 151, 152, 153, 155, 159, 160, 164, 167, 170, 175, 'IN-01', 'IN-08', 'IN-13', 'IN-16', 'PA-02', 'PA-07', 'PA-11', 'PA-16', 'PA-18', 'EX-06', 'EX-08', 'EX-12', 'EX-14', 'EX-18', 'EX-24', 'ES-07', 'ES-11', 'ES-15', 'ES-19', 'ES-20', 'ES-22', 'AR-04', 'AR-08', 'AR-10', 'AR-13', 'CH-01', 'CH-07', 'CH-12', 'CH-15', 'CH-18', 'CA-07', 'CA-08', 'CA-11', 'FI-04', 'FI-07', 'FI-09', 'RE-04', 'RE-08', 'DE-02'],
      secretas: [181, 183], premio: 'TR-04',
    },
  ];
  const ROMANO = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const donde = new Map();
  LISTA.forEach((s, i) => {
    s.i = i;
    s.romano = ROMANO[i];
    s.dia = Math.round(Date.parse(`${s.sale}T00:00:00Z`) / 864e5);
    // Los secretos se pasan del total, y el premio va fuera de numeración
    s.cartas.concat(s.secretas).forEach((n, k) => donde.set(String(n), [s, k + 1]));
    donde.set(s.premio, [s, null]);
  });
  const simbolo = (s, clase = '') => `<svg class="simbolo ${clase}" viewBox="0 0 12 12" aria-hidden="true">${s.simbolo}</svg>`;
  return {
    LISTA, simbolo,
    de: (n) => donde.get(String(n))[0],
    num: (n) => donde.get(String(n))[1],
    /** «12/84» y el símbolo, como va impreso al pie. */
    marca(n) {
      const [s, k] = donde.get(String(n));
      return `<span class="marca-serie">${simbolo(s)} ${k ? `${k}/${s.cartas.length}` : 'Premio'}</span>`;
    },
  };
})();
