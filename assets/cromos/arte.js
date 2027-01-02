/* Taller: cómo se escriben los dibujos. Cada pieza es «color + rectángulos»: R4,2,3,1;8,2,3,1
   Caras: «:x,y,separación» normal, «!» enfadada, «~» dormida. */
const Arte = (() => {
  const { figura, sombra, cielo, rayos, nube, rep } = Cartas;
  const COLOR = { D: '#231B17', W: '#FFFDF6', R: '#B3261E', r: '#D2453A', G: '#F0B429', Y: '#F7D774', T: '#D2694A', t: '#B65337', K: '#7A7B45', k: '#5B5C31', B: '#6B4430', b: '#C4703F', m: '#7A4A2A', n: '#5E3620', o: '#D9922E', O: '#B36F1B', s: '#E4D9BE', S: '#BFB08C', w: '#9CC7D6', A: '#3F8FC0', a: '#2D4E7E', g: '#5E7F36', v: '#3F5A2A', l: '#9DB85A', p: '#E0A27A', P: '#C98B5E', q: '#E8B7B0', Q: '#C8506A', u: '#6B5A8A', x: '#8C857A', X: '#5E574D', c: '#CFC7B6', e: '#3A302B', y: '#C9924E', i: '#DDEFF4', z: '#F3E3B6', j: '#A9B4BA', J: '#6D7A82', h: '#5B4636', H: '#93806A', C: '#B8A68C' };
  const r = (c, x, y, w = 1, h = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${COLOR[c]}"/>`;
  const pix = (t) => t.trim().split(/\s+/).filter(Boolean).map((k) => k.slice(1).split(';').map((n) => {
    const v = n.split(',').map(Number);
    if (!':!~'.includes(k[0])) return r(k[0], ...v);
    const [x, y, d = 5] = v;
    const boca = r('D', x + 2, y + 3, Math.max(1, d - 2), 1);
    if (k[0] === '~') return r('D', x, y + 1, 2, 1) + r('D', x + d, y + 1, 2, 1) + boca;
    return r('D', x, y, 2, 2) + r('D', x + d, y, 2, 2) + boca + (k[0] === '!' ? r('D', x - 1, y - 2, 2, 1) + r('D', x + 1, y - 1) + r('D', x + d + 1, y - 2, 2, 1) + r('D', x + d, y - 1) : '');
  }).join('')).join('');

  /** Un objeto en su rejilla (24 × 20 si no se dice otra cosa), apoyado en el suelo. */
  const o = (t, ancho = 112, { W = 24, H = 20, suelo = 206, x = 100, rot = 0, sin = false } = {}) => (e) => {
    const w = ancho * e, h = w * H / W;
    return `${sin ? '' : sombra(x, suelo, w * 0.42)}<svg x="${x - w / 2}" y="${suelo - h}" width="${w}" height="${h}" viewBox="0 0 ${W} ${H}" overflow="visible" shape-rendering="crispEdges"><g${rot ? ` transform="rotate(${rot} ${W / 2} ${H / 2})"` : ''}>${pix(t)}</g></svg>`;
  };
  // Un personaje con cosas delante y detrás, en su propia rejilla
  const con = (base, W, H) => (delante = '', { detras = '', ancho = 104, x = 100, suelo = 208, rot = 0, gira = false, sin = false } = {}) => (e) => {
    const k = ancho * e / W;
    const dentro = base.replace('<svg ', `<svg x="0" y="0" width="${W}" height="${H}" `);
    return `${sin ? '' : sombra(x, suelo - 1, ancho * e * 0.42)}<svg x="${x - k * (W / 2 + 8)}" y="${suelo - k * (H + 10)}" width="${k * (W + 16)}" height="${k * (H + 10)}" viewBox="-8 -10 ${W + 16} ${H + 10}" overflow="visible" shape-rendering="crispEdges"><g transform="${gira ? `translate(${W} 0) scale(-1 1) ` : ''}rotate(${rot} ${W / 2} ${H / 2})">${pix(detras)}${dentro}${pix(delante)}</g></svg>`;
  };
  const cla = (pose = '') => con(Mascota.dibujar(pose), 22, 18);
  const cabra = con(Mascota.cabra(), 20, 17);
  const gallina = con(Mascota.gallina(false), 18, 14);
  const guardia = con(Mascota.gallina(true), 18, 14);
  const cara = (rasgo, n) => con(Mascota.retrato(rasgo, n), 22, 18);
  // Una persona cualquiera: piel, pelo, ropa, y lo que lleve
  const persona = (piel, pelo, ropa, extra = '', op = {}) => o(`${piel}4,6,14,7;9,12,4,2 ${ropa}3,13,16,1;2,14,18,4 ${pelo}4,3,14,3;5,2,12,1;3,4,2,3;17,4,2,3 D7,8,2,2;13,8,2,2 ${extra}`, op.ancho || 110, { W: 22, H: 18, suelo: 208, sin: true, ...op });
  const todo = (...f) => (e) => f.map((x) => x(e)).join('');
  const svg = (t) => () => t;
  const txt = (x, y, t, n = 12, c = '#231B17', f = 'sans-serif', rot = 0) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${n}" font-weight="800" font-family="${f}" fill="${c}"${rot ? ` transform="rotate(${rot} ${x} ${y})"` : ''}>${t}</text>`;
  const letra = (...a) => svg(txt(...a));

  /* ---------- Más fondos ---------- */
  const suelo = (y, c, borde) => `<path d="M-20 ${y}h240v${340 - y}H-20z" fill="${c}"/>${borde ? `<path d="M-20 ${y}h240v6H-20z" fill="${borde}"/>` : ''}`;
  Object.assign(Cartas.FONDOS, {
    playa: () => [cielo('#58B4D8', '#E8F4E4') + '<circle cx="156" cy="92" r="17" fill="#FFF0B0"/>' + nube(22, 84, 1.4), '<path d="M-20 168h240v40H-20z" fill="#2F8FB0"/><path d="M-20 182q20-6 40 0t40 0 40 0 40 0 40 0 40 0v6H-20z" fill="#7CC4D6"/>' + suelo(194, '#EBCB8B', '#FFF6DC')],
    mar: () => [cielo('#7FC4DC', '#F4EBC8') + rayos(100, 150, '#fff', 14, 0.25) + '<circle cx="48" cy="96" r="15" fill="#FFF0B0"/>', '<path d="M-20 160h240v150H-20z" fill="#2E7FA3"/>' + rep(5, (i) => `<path d="M-20 ${172 + i * 18}q12-6 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0" fill="none" stroke="#6DB4CC" stroke-width="2.5"/>`)],
    salon: () => [cielo('#D9B08A', '#E8C9A4') + rep(40, (i) => `<path d="M${(i % 8) * 29 - 4} ${44 + Math.floor(i / 8) * 30}l7-9 7 9-7 9z" fill="#C4906A"/>`), suelo(192, '#8A5A34', '#F3E3C6') + rep(6, (i) => `<path d="M${i * 40 - 10} 198l-16 110" stroke="#744826" stroke-width="2"/>`)],
    calle: () => [cielo('#A8D4E0', '#FBEBC4') + rep(5, (i) => `<path d="M${i * 44 - 14} ${96 - (i % 3) * 18}h42v120h-42z" fill="${['#E9C3A0', '#DDB0A0', '#EBD9A8', '#C9D3B4', '#E6BFB4'][i]}"/>` + rep(4, (j) => `<path d="M${i * 44 - 6 + (j % 2) * 18} ${112 - (i % 3) * 18 + Math.floor(j / 2) * 34}h9v15h-9z" fill="#6E5A4C"/>`)), suelo(196, '#8C857A', '#CFC7B6') + rep(5, (i) => `<path d="M${i * 50 - 6} 232h26v4h-26z" fill="#F3E3C6"/>`)],
    archivo: () => [cielo('#6A5038', '#8A6A48') + rep(4, (f) => `<path d="M-20 ${84 + f * 34}h240v5H-20z" fill="#4A3322"/>` + rep(20, (i) => `<path d="M${i * 11 - 10} ${84 + f * 34}v-${18 + (i * 7 + f * 3) % 10}h8v${18 + (i * 7 + f * 3) % 10}z" fill="${['#C9A46A', '#A3261E', '#5E7F8A', '#E4D9BE', '#7A7B45'][(i + f) % 5]}"/>`)), suelo(202, '#5E3620', '#8E5D38')],
    mesa: () => [cielo('#F2D9A0', '#E8B765') + rayos(100, 150, '#FBEBC0', 16, 0.5), suelo(192, '#FFFDF6') + rep(12, (i) => `<path d="M${i * 20 - 20} 192h10v110h-10z" fill="#B3261E" opacity=".55"/>`) + rep(6, (i) => `<path d="M-20 ${192 + i * 18}h240v9H-20z" fill="#B3261E" opacity=".5"/>`)],
    estudio: () => [cielo('#23304E', '#4A3A6A') + rep(6, (i) => `<path d="M${20 + i * 34} -20l-26 230h52z" fill="#8E9CE0" opacity=".14"/>`), suelo(200, '#1B2038', '#F0B429')],
    cine: () => [cielo('#1A1420', '#2E2438') + '<path d="M100 -20L20 110h160z" fill="#fff" opacity=".1"/>', suelo(206, '#5A0D0D') + rep(9, (i) => `<path d="M${i * 25 - 14} 236v-18q0-10 11-10t11 10v18z" fill="#8E1B1B"/>`)],
    teatro: () => [cielo('#5A0D0D', '#8E1B1B') + rep(13, (i) => `<path d="M${i * 18 - 12} -20v240" stroke="#701212" stroke-width="7"/>`) + '<ellipse cx="100" cy="150" rx="82" ry="90" fill="#FFE9A0" opacity=".16"/>', suelo(200, '#6B4226', '#B98A55')],
    estacion: () => [cielo('#9CC7D6', '#F3E3B6') + '<path d="M-20 60h240v16H-20z" fill="#7A4A2A"/>' + rep(13, (i) => `<path d="M${i * 18 - 18} 76h9v9h-9z" fill="#5E3620"/>`) + '<path d="M26 76h7v130h-7zM168 76h7v130h-7z" fill="#5E3620"/>', suelo(200, '#8C857A', '#F0B429') + rep(9, (i) => `<path d="M${i * 26 - 12} 244h14v8h-14z" fill="#5E3620"/>`) + '<path d="M-20 238h240v4H-20zM-20 254h240v4H-20z" fill="#A9B4BA"/>'],
  });
  const fijos = Cartas.FONDOS;
  // «sol:cielo,abajo,rayos,suelo» y «pared:arriba,abajo,suelo»
  Cartas.FONDOS = new Proxy(fijos, { get(f, k) {
    if (f[k] || typeof k !== 'string') return f[k];
    const [tipo, l] = k.split(':'), c = l.split(',').map((x) => `#${x}`);
    return tipo === 'sol' ? () => [cielo(c[0], c[1]) + rayos(100, 148, c[2], 18, 0.6), suelo(202, c[3])] : () => [cielo(c[0], c[1]) + '<circle cx="100" cy="146" r="70" fill="#fff" opacity=".13"/>', suelo(198, c[2], '#FFF4D6')];
  } });

  /* ---------- Apuntar cromos en la serie, con el primer número libre ---------- */
  const RAR = { c: 'comun', p: 'poco', r: 'rara', s: 'secreta' };
  let n = 0;
  const libre = () => { do n++; while (Cartas.SERIE.some((c) => c.n === n)); return n; };
  const serie = (fam, lista) => lista.forEach(([linea, fondo, fig, num]) => {
    const [nombre, rar, mando, ataque, dano, texto, debil, resiste, frase] = linea.split('|');
    const k = num || libre();
    Cartas.SERIE.push({ n: k, nombre, fam, rareza: RAR[rar], mando: Number(mando), ataque, dano, texto, debil: debil === '-' ? 'Ninguna' : `${debil} ×2`, resiste, frase, fondo, fig });
  });
  return { o, cla, cabra, gallina, guardia, cara, persona, todo, svg, txt, letra, serie, pix, suelo };
})();
