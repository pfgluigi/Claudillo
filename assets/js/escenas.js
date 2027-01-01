/* Las escenas animadas. Son SVG de 320 × 180 y se mueven con el CSS de escenas.css.
   Sin movimiento (o con «reducir movimiento») cada una queda en una postura que se entiende. */
const Escenas = (() => {
  const claudillo = (pose, x, y, ancho = 66) => Mascota.dibujar(pose)
    .replace('<svg ', `<svg x="${x}" y="${y}" width="${ancho}" height="${ancho * 18 / 22}" `);
  // La gallina mira a la izquierda; a la guardia se le da la vuelta para que avance hacia la derecha
  const camarera = (x, y, ancho) => Mascota.gallina(true)
    .replace('<svg ', `<svg x="${x}" y="${y}" width="${ancho}" height="${ancho * 14 / 18}" `);
  const guardia = (x, y, ancho = 36) => `<g transform="translate(${2 * x + ancho} 0) scale(-1 1)">${camarera(x, y, ancho)}</g>`;
  const cabra = (x, y, ancho) => `<g transform="translate(${2 * x + ancho} 0) scale(-1 1)">${Mascota.cabra()
    .replace('<svg ', `<svg x="${x}" y="${y}" width="${ancho}" height="${ancho * 18 / 20}" `)}</g>`;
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

    /* Desfile sin fin: la cabra abre la marcha y la guardia de gallinas la cierra */
    desfile: () => {
      const casa = (x, color, alto) => `<rect x="${x}" y="${150 - alto}" width="72" height="${alto}" fill="${color}"/>
        ${varios([10, 42], (d) => `<rect x="${x + d}" y="${164 - alto}" width="18" height="24" fill="#6F6455"/><rect x="${x + d - 3}" y="${188 - alto}" width="24" height="12" fill="#B3261E"/><rect x="${x + d - 3}" y="${191 - alto}" width="24" height="6" fill="#F0B429"/>`)}`;
      const calle = (d) => casa(d, '#E2C79C', 104) + casa(d + 80, '#D6B0A0', 86) + casa(d + 160, '#C9CDB0', 112) + casa(d + 240, '#DDBF8C', 92);
      return `${cielo()}<g class="e-calle">${calle(0)}${calle(320)}</g>
        <rect y="150" width="320" height="30" fill="#8E8778"/><g class="e-calle"><path d="${varios([...Array(16).keys()], (i) => `M${i * 40} 166h20`)}" stroke="#D9D3C4" stroke-width="3"/></g>
        ${varios([4, 48, 92], (x, i) => `<g class="e-paso" ${retraso(i, 0.11)}>${guardia(x, 122, 40)}</g>`)}
        ${claudillo('marcha', 146, 88, 78)}
        <g class="e-paso" ${retraso(1, 0.17)}>${cabra(248, 96, 62)}</g>`;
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

    /* Duerme en horario oficial. Una gallina intenta despertarlo y se arrepiente */
    siesta: () => `<rect width="320" height="152" fill="#C9D3C0"/><path d="M0 0h320v8H0z" fill="#A9B79C"/><rect y="148" width="320" height="32" fill="#9A7B55"/>
      <rect x="28" y="22" width="60" height="50" fill="#F6E9C4" stroke="#6B4430" stroke-width="4"/><path d="M58 22v50M28 47h60" stroke="#6B4430" stroke-width="3"/><circle cx="74" cy="35" r="6" fill="#F0B429"/>
      <rect x="112" y="24" width="84" height="34" fill="#FFFDF6" stroke="#231B17" stroke-width="2"/>${rotulo(154, 39, 'NO MOLESTAR', 9)}${rotulo(154, 51, 'Decreto n.º 1', 8)}
      <rect x="286" y="70" width="12" height="82" fill="#6B4430"/><rect x="140" y="102" width="10" height="50" fill="#6B4430"/>
      <rect x="206" y="78" width="78" height="42" rx="10" fill="#FFFDF6"/>
      <g class="e-respira">${claudillo('', 212, 62, 66)}</g>
      <path class="e-manta" d="M148 112q70-16 140-2v32H148z" fill="#3B5F7D"/><path d="M148 130h140v12H148z" fill="#B3261E"/><path d="M148 134h140v4H148z" fill="#F0B429"/>
      <g class="e-zetas"><text class="e-zeta" x="258" y="56" font-size="13" font-weight="700" font-family="'Instrument Sans', sans-serif" fill="#231B17">Z</text><text class="e-zeta" style="animation-delay:-1s" x="258" y="56" font-size="17" font-weight="700" font-family="'Instrument Sans', sans-serif" fill="#231B17">Z</text><text class="e-zeta" style="animation-delay:-2s" x="258" y="56" font-size="10" font-weight="700" font-family="'Instrument Sans', sans-serif" fill="#231B17">Z</text></g>
      <g class="e-despierta"><path d="M228 28h22v24h-7l-4 7-4-7h-7z" fill="#FFFDF6" stroke="#231B17" stroke-width="2"/>${rotulo(239, 47, '!', 18)}</g>
      <g class="e-recado">${guardia(76, 112, 46)}<path d="M120 116h16v20h-16z" fill="#FFFDF6" stroke="#231B17" stroke-width="1.500"/><path d="M123 121h10M123 126h10M123 131h6" stroke="#6B685E" stroke-width="1.500"/></g>`,

    /* La película entra entera por la izquierda; por la derecha sale solo el pantano */
    tijeras: () => {
      const corazon = (x, y) => `<path d="M${x} ${y + 8}l-9-9q-3-7 4-8 4 0 5 4 1-4 5-4 7 1 4 8z" fill="#B3261E"/>`;
      const libre = (x, y) => rotulo(x, y + 4, 'LIBRE', 11);
      const cuadro = (x, dibujo) => `<rect x="${x}" y="100" width="60" height="38" fill="#231B17"/><rect x="${x + 4}" y="107" width="52" height="24" fill="#FFFDF6"/>
        <path d="M${x + 4} 103.500h54M${x + 4} 134.500h54" stroke="#FFFDF6" stroke-width="3" stroke-dasharray="4 6"/>${dibujo(x + 30, 119)}`;
      const pantano = (x) => `<path d="M${x - 24} 129l12-14 9 9 10-13 16 18z" fill="#949C74"/>`;
      const tira = (dibujos, desde) => varios(dibujos, (d, i) => cuadro(desde + i * 60, d));
      return `<rect width="320" height="150" fill="#D9C7A8"/><path d="M0 0h320v10H0z" fill="#B79F78"/>
        <rect x="6" y="18" width="104" height="36" fill="#FFFDF6" stroke="#231B17" stroke-width="2"/>${rotulo(58, 34, 'JUNTA DE CENSURA', 9)}${rotulo(58, 46, 'Se atiende cortando', 8)}
        <rect x="232" y="16" width="74" height="54" fill="#231B17"/><rect x="237" y="21" width="64" height="44" fill="#FFFDF6"/>${rotulo(269, 43, 'FIN', 17)}${rotulo(269, 57, 'Dura 3 min', 8)}
        ${claudillo('', 98, 40, 78)}
        <rect y="138" width="320" height="42" fill="#7A5A3A"/><rect y="138" width="320" height="5" fill="#94714C"/>
        <svg x="0" y="0" width="186" height="180" viewBox="0 0 186 180"><g class="e-cinta">${tira([corazon, libre, corazon, libre, corazon], -114)}</g></svg>
        <svg x="186" y="0" width="134" height="180" viewBox="186 0 134 180"><g class="e-cinta">${tira([pantano, pantano, pantano, pantano, pantano], 66)}</g></svg>
        <path d="M154 158h64l-6 22h-52z" fill="#4A443A"/><path d="M150 154h72v6h-72z" fill="#5E574A"/>
        <g class="e-recorte"><rect x="166" y="128" width="40" height="22" fill="#FFFDF6" stroke="#231B17" stroke-width="2"/>${corazon(186, 139)}</g>
        <g class="e-recorte" style="animation-delay:-1.500s"><rect x="166" y="128" width="40" height="22" fill="#FFFDF6" stroke="#231B17" stroke-width="2"/>${libre(186, 139)}</g>
        <path d="M158 158h56l-1 6h-54z" fill="#4A443A"/>
        <g class="e-hoja-i"><path d="M183 88l3 44 5-44z" fill="#C9CED2" stroke="#4A4F54" stroke-width="1.500"/><circle cx="196" cy="76" r="8" fill="none" stroke="#B3261E" stroke-width="5"/></g>
        <g class="e-hoja-d"><path d="M181 88l5 44 3-44z" fill="#E4E8EA" stroke="#4A4F54" stroke-width="1.500"/><circle cx="176" cy="76" r="8" fill="none" stroke="#B3261E" stroke-width="5"/></g>
        <circle cx="186" cy="92" r="3" fill="#4A4F54"/>`;
    },

    /* En la barra, arreglando España entre trago y trago */
    bar: () => `<rect width="320" height="152" fill="#E3CDA0"/><path d="M0 96h320v56H0z" fill="#5E8A7A"/><path d="M0 96h320M0 115h320M0 134h320${varios([...Array(16).keys()], (i) => `M${i * 21} 96v56`)}" stroke="#7BA594" stroke-width="1.500"/>
      <rect x="178" y="52" width="130" height="5" fill="#6B4430"/>${varios([184, 198, 212, 226, 268, 282, 296], (x, i) => `<path d="M${x} 52V36h2v-8h4v8h2v16z" fill="${['#4C6E28', '#B3261E', '#8A5A2B', '#F0B429', '#4C6E28', '#8A5A2B', '#B3261E'][i]}"/>`)}
      ${varios([186, 216, 246, 276], (x) => `<path d="M${x + 6} 57v5" stroke="#231B17" stroke-width="1.500"/><path d="M${x + 3} 62h6l1 9q6 8 2 16-6 5-12 0-4-8 2-16z" fill="#8E3B2C"/><path d="M${x + 3} 62h6l.6 6h-7z" fill="#F1E3C8"/>`)}
      <rect y="150" width="320" height="30" fill="#A08A6A"/><path d="M30 162l8-3 3 6zM64 170l9 1-4 5zM122 160l8 4-8 2zM140 172l7-4 2 7zM12 174l6-3 3 5z" fill="#FFFDF6"/>
      ${camarera(236, 86, 46)}
      <rect x="156" y="112" width="164" height="8" fill="#D9D3C4"/><rect x="162" y="120" width="158" height="60" fill="#6B4430"/><path d="M162 172h158" stroke="#C9A66B" stroke-width="4"/>
      <path d="M196 106h26l-3 6h-20z" fill="#FFFDF6"/><circle cx="204" cy="105" r="3" fill="#6E9A3C"/><circle cx="210" cy="104" r="3" fill="#6E9A3C"/><circle cx="216" cy="105" r="3" fill="#6E9A3C"/>
      ${claudillo('', 66, 84, 84)}
      <path d="M118 131l14 4" stroke="#C9A66B" stroke-width="2"/><path class="e-espuma" d="M95 121h26v5h-4v3h-5v-3h-6v4h-5v-4h-6z" fill="#FFFDF6"/>
      <g class="e-jarra"><path d="M162 88h17l-2 24h-13z" fill="#FFFDF6" fill-opacity=".55"/><g class="e-cerveza"><path d="M163 93h15l-1.500 18h-12z" fill="#F0B429"/><path d="M161.500 87h18v7h-18z" fill="#FFFDF6"/></g><path d="M162 88h17l-2 24h-13z" fill="none" stroke="#8C8676" stroke-width="1.500"/></g>
      ${[['e-dice-1', 'ESTO LO ARREGLO YO', 'EN DOS TARDES'], ['e-dice-2', 'Y LA TORTILLA,', 'CON CEBOLLA']].map(([c, a, b]) => `<g class="e-dice ${c}"><path d="M10 12h142v40H96l-6 12-8-12H10z" fill="#FFFDF6" stroke="#231B17" stroke-width="2"/>${rotulo(81, 29, a, 11)}${rotulo(81, 44, b, 11)}</g>`).join('')}`,
  };

  return {
    existe: (nombre) => nombre in ESCENAS,
    dibujar: (nombre) => `<svg class="escena e-${nombre}" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ESCENAS[nombre]()}</svg>`,
  };
})();
