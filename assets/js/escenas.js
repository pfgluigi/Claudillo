/* Las escenas animadas. Son SVG de 320 × 180 y se mueven con el CSS de escenas.css.
   Sin movimiento (o con «reducir movimiento») cada una queda en una postura que se entiende. */
const Escenas = (() => {
  const claudillo = (pose, x, y, ancho = 66) => Mascota.dibujar(pose)
    .replace('<svg ', `<svg x="${x}" y="${y}" width="${ancho}" height="${ancho * 18 / 22}" `);
  // El dibujo mira a la izquierda; aquí se le da la vuelta para que avance hacia la derecha
  const guardia = (x, y, ancho = 36) => `<g transform="translate(${2 * x + ancho} 0) scale(-1 1)">${Mascota.gallina(true)
    .replace('<svg ', `<svg x="${x}" y="${y}" width="${ancho}" height="${ancho * 14 / 18}" `)}</g>`;
  const varios = (lista, f) => lista.map(f).join('');
  const retraso = (i, paso = 0.13) => `style="animation-delay:${(i * -paso).toFixed(2)}s"`;
  const rotulo = (x, y, texto, tam = 9) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-size="${tam}" font-weight="700" font-family="'Instrument Sans', sans-serif" fill="#231B17">${texto}</text>`;
  const MONTES = '<path d="M0 92 50 48 92 84 142 34 206 90 250 60 320 96V160H0z" fill="#A9B08A"/><path d="M142 34 206 90H98z" fill="#949C74"/>';
  const cielo = (color = '#D5E6E4') => `<rect width="320" height="180" fill="${color}"/>`;

  const ESCENAS = {
    /* Corta la cinta, se abre la compuerta y cae una gota */
    pantano: () => `${cielo()}<circle cx="272" cy="34" r="14" fill="#F0B429"/>${MONTES}
      <path d="M0 66h118l16 88H0z" fill="#C9C3B2"/><path d="M0 66h118l2 9H0z" fill="#E9E4D6"/>
      <path d="M20 88h13v24H20zM84 88h13v24H84z" fill="#A39C88"/>
      <rect x="50" y="92" width="18" height="16" fill="#4A443A"/><rect class="e-compuerta" x="48" y="90" width="22" height="20" fill="#7C7565"/>
      <rect y="150" width="320" height="30" fill="#C59A62"/><path d="M8 160h26M60 168h40M120 160h22M196 168h34M262 160h30" stroke="#A97F4A" stroke-width="2"/>
      <path class="e-gota" d="M59 106q6 9 0 12q-6-3 0-12z" fill="#4C9CC8"/>
      ${varios([232, 254, 276, 298], (x, i) => `<g class="e-publico" ${retraso(i)}><circle cx="${x}" cy="124" r="7" fill="#E0B08A"/><path d="M${x - 9} 152v-12a9 9 0 0 1 18 0v12z" fill="${['#5B6B7A', '#7A5B5B', '#5E6E52', '#6B5B7A'][i]}"/></g>`)}
      ${claudillo('saluda', 144, 96)}
      <path d="M138 114v38M216 114v38" stroke="#6B4430" stroke-width="3"/>
      <path class="e-cinta-i" d="M138 128h39v6h-39z" fill="#B3261E"/><path class="e-cinta-d" d="M177 128h39v6h-39z" fill="#B3261E"/>`,

    /* Inspecciona a los sospechosos y se lleva detenido al único rojo: el tomate */
    rojo: () => {
      const patas = (x) => `<path d="M${x - 5} 140v11h-4M${x + 5} 140v11h4" fill="none" stroke="#231B17" stroke-width="2.5"/>`;
      const cara = (x, y) => `<circle cx="${x - 5}" cy="${y}" r="3.500" fill="#fff"/><circle cx="${x + 5}" cy="${y}" r="3.500" fill="#fff"/><circle cx="${x - 6}" cy="${y}" r="1.600" fill="#231B17"/><circle cx="${x + 4}" cy="${y}" r="1.600" fill="#231B17"/><path d="M${x - 4} ${y + 9}q4-4 8 0" fill="none" stroke="#231B17" stroke-width="1.800"/>`;
      return `${cielo('#EADFC8')}
        <rect width="320" height="152" fill="#DDCBA6"/><path d="M0 38h320M0 76h320M0 114h320M40 0v38M120 0v38M200 0v38M280 0v38M80 38v38M160 38v38M240 38v38M40 76v38M120 76v38M200 76v38M280 76v38" stroke="#CDB88D" stroke-width="2"/>
        <rect x="112" y="16" width="96" height="26" fill="#FFFDF6" stroke="#231B17" stroke-width="2"/>${rotulo(160, 33, 'SE BUSCA: ROJO', 10)}
        <rect y="152" width="320" height="28" fill="#9C8A6A"/>
        <g class="e-tiembla">${patas(178)}<path d="M164 116q0-14 14-14t14 14q0 26-14 26t-14-26z" fill="#6E9A3C"/><path d="M178 102v-8" stroke="#4C6E28" stroke-width="4"/>${cara(178, 116)}</g>
        <g class="e-tiembla" ${retraso(2)}>${patas(290)}<path d="M290 96q6 12 14 18t0 20q-14 12-28 0-8-12 0-20t14-18z" fill="#E9D9A6"/>${cara(290, 120)}</g>
        <g class="e-detenido">
          ${patas(234)}<circle cx="234" cy="124" r="19" fill="#C9302C"/><path d="M234 108l-10-4 7-1 3-7 3 7 7 1z" fill="#4C7A2E"/>${cara(234, 121)}
          <g class="e-jaula"><path d="M208 88h52v66h-52zM221 88v66M234 88v66M247 88v66" fill="none" stroke="#3A3631" stroke-width="3"/><path d="M204 86h60" stroke="#3A3631" stroke-width="5"/></g>
        </g>
        <g class="e-inspector">
          ${guardia(-34, 124)}${guardia(4, 124)}
          ${claudillo('marcha', 48, 98)}
          <g class="e-lupa"><circle cx="126" cy="116" r="10" fill="#fff" fill-opacity=".6" stroke="#231B17" stroke-width="3"/><path d="M118 124l-9 9" stroke="#231B17" stroke-width="4"/></g>
          <g class="e-aviso"><path d="M70 62h22v24h-7l-4 7-4-7h-7z" fill="#FFFDF6" stroke="#231B17" stroke-width="2"/>${rotulo(81, 81, '!', 18)}</g>
        </g>`;
    },

    /* Un buzo le engancha el pescado en el anzuelo */
    pesca: () => `${cielo('#CFE3E6')}<circle cx="40" cy="30" r="13" fill="#F0B429"/>
      <rect y="92" width="320" height="88" fill="#3E86A8"/><rect y="92" width="320" height="5" fill="#8CC3D6"/>
      <path d="M0 180v-10l30-6 40 8 50-10 60 12 50-9 90 8v7z" fill="#C5AE7C"/>
      <g class="e-barco">
        ${claudillo('', 150, 30, 56)}
        <path d="M112 74h148l-18 28H126z" fill="#FFFDF6"/><path d="M116 81h140l-4 6H120z" fill="#B3261E"/>
        <rect x="214" y="48" width="34" height="26" fill="#E9E4D6"/><path d="M220 54h8v8h-8zM234 54h8v8h-8z" fill="#3E86A8"/>
        ${rotulo(186, 98, 'EL AZORADO', 8)}
        <path d="M154 58 96 32" stroke="#6B4430" stroke-width="3"/><path d="M96 32v106" stroke="#231B17" stroke-width="1"/>
      </g>
      <g class="e-pez"><path d="M78 138q18-14 36 0q-18 14-36 0z" fill="#E08A3C"/><path d="M80 138l-12-9v18z" fill="#C97428"/><circle cx="105" cy="135" r="2" fill="#231B17"/></g>
      <g class="e-buzo">
        <path d="M14 134h34v14H14z" fill="#231B17"/><path d="M14 137-2 130M14 145l-16 6" stroke="#F0B429" stroke-width="5"/>
        <circle cx="54" cy="138" r="10" fill="#231B17"/><rect x="54" y="132" width="11" height="9" rx="2" fill="#BFE3EE"/>
        <path d="M44 146l24-4" stroke="#231B17" stroke-width="5"/><rect x="18" y="126" width="24" height="8" fill="#9AA0A6"/>
        <circle class="e-burbuja" cx="58" cy="122" r="3" fill="#D8EEF4"/><circle class="e-burbuja" ${retraso(4, 0.2)} cx="64" cy="124" r="2" fill="#D8EEF4"/>
      </g>`,

    /* Desfile sin fin, con la guardia de gallinas detrás */
    desfile: () => {
      const casa = (x, color, alto) => `<rect x="${x}" y="${150 - alto}" width="72" height="${alto}" fill="${color}"/>
        ${varios([10, 42], (d) => `<rect x="${x + d}" y="${164 - alto}" width="18" height="24" fill="#6F6455"/><rect x="${x + d - 3}" y="${188 - alto}" width="24" height="12" fill="#B3261E"/><rect x="${x + d - 3}" y="${191 - alto}" width="24" height="6" fill="#F0B429"/>`)}`;
      const calle = (d) => casa(d, '#E2C79C', 104) + casa(d + 80, '#D6B0A0', 86) + casa(d + 160, '#C9CDB0', 112) + casa(d + 240, '#DDBF8C', 92);
      return `${cielo()}<g class="e-calle">${calle(0)}${calle(320)}</g>
        <rect y="150" width="320" height="30" fill="#8E8778"/><g class="e-calle"><path d="${varios([...Array(16).keys()], (i) => `M${i * 40} 166h20`)}" stroke="#D9D3C4" stroke-width="3"/></g>
        ${varios([20, 66, 112, 158], (x, i) => `<g class="e-paso" ${retraso(i, 0.11)}>${guardia(x, 122, 40)}</g>`)}
        ${claudillo('marcha', 214, 88, 78)}`;
    },

    /* El público del discurso es de cartón: sopla el viento y se cae entero */
    balcon: () => `${cielo('#E6D7BE')}
      <rect x="86" width="148" height="152" fill="#CDB58A"/><path d="M86 20h148M86 152h148" stroke="#B39A6C" stroke-width="4"/>
      <rect x="126" y="26" width="68" height="62" fill="#6B5B45"/>
      ${claudillo('saluda', 131, 38, 58)}
      <rect x="112" y="76" width="96" height="6" fill="#8C7A58"/><path d="M118 82v18M130 82v18M142 82v18M154 82v18M166 82v18M178 82v18M190 82v18M202 82v18" stroke="#8C7A58" stroke-width="4"/>
      <rect x="140" y="82" width="40" height="24" fill="#B3261E"/><rect x="140" y="88" width="40" height="12" fill="#F0B429"/>
      <rect y="152" width="320" height="28" fill="#A79877"/>
      <g class="e-viento" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"><path d="M-60 118q20-8 40 0t40 0M-90 136q20-8 40 0t40 0"/></g>
      ${varios([22, 56, 90, 124, 196, 230, 264, 298], (x, i) => `<g class="e-carton" style="animation-delay:${(i * 0.06).toFixed(2)}s;transform-origin:${x}px 170px"><path d="M${x} 150v22" stroke="#8A6A45" stroke-width="3"/><circle cx="${x}" cy="124" r="8" fill="#D9B98C"/><path d="M${x - 11} 158v-14a11 11 0 0 1 22 0v14z" fill="#C9A06A"/><path d="M${x - 9} 138l-7-14M${x + 9} 138l7-14" stroke="#C9A06A" stroke-width="4"/></g>`)}`,

    /* Medalla a medalla, hasta que se cae por el peso */
    medallas: () => `${cielo('#7E2F2A')}
      <path d="M0 0h46q-6 80-30 152H0zM320 0h-46q6 80 30 152h16z" fill="#A33B33"/>
      <rect y="150" width="320" height="30" fill="#5C3A2A"/><path d="M96 150h128l10 12H86z" fill="#C9A66B"/>
      <g class="e-vencido">
        ${claudillo('', 105, 60, 110)}
        ${varios([[132, 116], [146, 122], [160, 116], [174, 122], [188, 116], [139, 132], [153, 136], [167, 136], [181, 132]], ([x, y], i) => `
          <g class="e-medalla e-m${i}"><path d="M${x - 4} ${y - 9}h8v8h-8z" fill="${i % 2 ? '#3B6EA5' : '#B3261E'}"/><circle cx="${x}" cy="${y + 4}" r="6" fill="#F0B429" stroke="#9C6F12" stroke-width="1.500"/></g>`)}
      </g>
      <g class="e-golpe" stroke="#F0B429" stroke-width="4" stroke-linecap="round"><path d="M232 128l14-12M240 142h18M222 116l6-16"/></g>`,
  };

  return {
    existe: (nombre) => nombre in ESCENAS,
    dibujar: (nombre) => `<svg class="escena e-${nombre}" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ESCENAS[nombre]()}</svg>`,
  };
})();
