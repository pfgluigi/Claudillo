/* La ceremonia: rasgar el sobre, sacar las cartas y descubrirlas una a una.
   Lo que trae cada sobre lo decide el servidor; aquí solo se enseña. */
const Sobre = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const espera = (ms) => new Promise((ok) => setTimeout(ok, Efectos.calma() ? Math.min(ms, 60) : ms));
  const LUZ = { normal: ['#FFE9A0', '#F0B429'], holo: ['#FF6B8B', '#FFD24D', '#5CFFB0', '#5CC8FF', '#B08CFF'], full: ['#FFF4D6', '#FF8A3D', '#FFD24D'], nodo: ['#FFFFFF', '#9A9A9A'], censurada: ['#FF3B2E', '#2A1512', '#FF3B2E'], oro: ['#FFF6CF', '#FFD24D', '#E39A12'], cartel: ['#FF8A3D', '#FFE9A0', '#B3261E'], firmada: ['#FFFDF6', '#6FA8FF', '#FFD24D'], reliquia: ['#C95A78', '#F7D774', '#7C2438'], trofeo: ['#FFF6CF', '#FFD24D', '#FFFFFF'], desplegable: ['#FFF6CF', '#7FB0FF', '#FFD24D', '#FFFFFF'] };
  const luz = (x) => LUZ[x.c.sub] || LUZ[x.a];
  const GORDAS = ['trofeo', 'cartel', 'firmada', 'reliquia', 'desplegable'];
  let fase = 'quieto', caja, escena, hueco, rotulo, pista, casa;

  /* ---------- El sobre ---------- */
  const QUIEN = [
    () => Mascota.dibujar('saluda').replace('<svg ', '<svg x="64" y="142" width="122" height="100" '),
    () => Mascota.cabra().replace('<svg ', '<svg x="72" y="146" width="106" height="95" '),
    () => Cartas.sprite('croqueta', 125, 240, 98),
    () => Mascota.retrato('tijeras', 90).replace('<svg ', '<svg x="66" y="146" width="118" height="97" '),
  ];
  function frente(serie) {
    const [c1, c2, c3, c4, rayo] = serie.foil;
    const foil = `foil${serie.i}`;
    const linea = (t, y, color) => `<text x="125" y="${y}" text-anchor="middle" font-family="'Alfa Slab One', serif" font-size="${Math.min(30, 236 / t.length * 1.5)}" fill="${color}" stroke="${c4}" stroke-width="5" paint-order="stroke" stroke-linejoin="round">${t}</text>`;
    return `<svg viewBox="0 0 250 360" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="${foil}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset=".35" stop-color="${c2}"/><stop offset=".55" stop-color="${c3}"/><stop offset="1" stop-color="${c4}"/></linearGradient><linearGradient id="oro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0B0"/><stop offset=".5" stop-color="#F0B429"/><stop offset="1" stop-color="#B9770E"/></linearGradient></defs>
      <rect width="250" height="360" fill="url(#${foil})"/>${Cartas.rayos(125, 200, rayo, 20, 0.5)}
      <circle cx="125" cy="200" r="60" fill="url(#oro)"/><circle cx="125" cy="200" r="53" fill="${c2}"/><circle cx="125" cy="200" r="53" fill="#fff" opacity=".1"/>
      ${(QUIEN[serie.i] || QUIEN[0])()}
      <rect x="0" y="256" width="250" height="42" fill="#FFF4D6"/><rect x="0" y="256" width="250" height="4" fill="url(#oro)"/><rect x="0" y="294" width="250" height="4" fill="url(#oro)"/>
      <text x="125" y="285" text-anchor="middle" font-family="'Alfa Slab One', serif" font-size="25" fill="${serie.tinta}">Claudillo</text>
      <svg x="62" y="44" width="15" height="15" viewBox="0 0 12 12" fill="#FFF4D6">${serie.simbolo}</svg><text x="84" y="57" font-family="'Instrument Sans', sans-serif" font-weight="700" font-size="14" fill="#FFF4D6">Serie ${serie.romano}</text>
      ${linea(serie.titulo[0], 92, '#FFF4D6')}${linea(serie.titulo[1], 124, '#F7D774')}
      <text x="125" y="319" text-anchor="middle" font-family="'Instrument Sans', sans-serif" font-weight="600" font-size="12" fill="#FFF0CF">5 cromos. No se admiten quejas.</text>
      <g fill="url(#oro)"><path d="M0 0h250v30H0zM0 332h250v28H0z"/></g><g stroke="#8C5B06" stroke-width="1.500" opacity=".6">${Array.from({ length: 42 }, (_, i) => `<path d="M${i * 6 + 2} 0v30M${i * 6 + 2} 332v28"/>`).join('')}</g></svg>`;
  }

  function nuevo() {
    const cual = casa.siguiente();
    escena.classList.remove('oscura');
    if (!cual) {
      fase = 'vacio';
      escena.dataset.fase = 'vacio';
      caja.hidden = true;
      rotulo.replaceChildren();
      pista.textContent = '';
      return casa.vacio(hueco);
    }
    fase = 'sobre';
    escena.dataset.fase = 'sobre';
    caja.hidden = true;
    hueco.innerHTML = `<div class="sobre" tabindex="0" role="button" aria-label="Abrir el sobre"><div class="sobre-cara cuerpo">${frente(casa.serie())}<i></i></div><div class="sobre-cara tira">${frente(casa.serie())}<i></i></div><b class="corte"></b></div>`;
    casa.alPoner?.(hueco);
    rotulo.replaceChildren();
    pista.textContent = `${cual.titulo}. Rasgue el precinto dorado, o toque el sobre.`;
    Efectos.apagaRayos();
    const s = $('.sobre', hueco);
    let p = 0, ini = null, movido = false, dentro = null;
    const pon = (v) => {
      const antes = p;
      p = Math.max(p, Math.min(1, v));
      s.style.setProperty('--p', p);
      // Se pide a medio rasgar, para que al acabar ya esté aquí
      if (!dentro && p > 0.35) (dentro = casa.pide(cual)).catch(() => {});
      if (p - antes > 0.012) {
        const r = s.getBoundingClientRect(), e = escena.getBoundingClientRect();
        Efectos.chispas(r.left - e.left + r.width * p, r.top - e.top + r.height * 0.1, 5, { fuerza: 260, abanico: 2.4 });
        Efectos.suena('rasga');
      }
      if (p >= 0.97) abre(s, dentro);
    };
    s.onpointerdown = (e) => { if (fase !== 'sobre') return; ini = e.clientX; movido = false; try { s.setPointerCapture(e.pointerId); } catch { /* da igual */ } };
    s.onpointermove = (e) => {
      if (fase !== 'sobre') return;
      const r = s.getBoundingClientRect();
      s.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 26}deg`);
      s.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 18}deg`);
      if (ini === null) return;
      if (Math.abs(e.clientX - ini) > 8) movido = true;
      if (movido) pon(p === 0 ? Math.abs(e.clientX - ini) / r.width : Math.max(p, Math.abs(e.clientX - ini) / r.width * 1.12));
    };
    s.onpointerup = () => { if (ini !== null && !movido) rasgaSolo(s, pon); ini = null; };
    s.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); rasgaSolo(s, pon); } };
  }
  async function rasgaSolo(s, pon) {
    if (fase !== 'sobre') return;
    for (let i = 1; i <= 24 && fase === 'sobre'; i++) { pon(i / 24); await espera(20); }
  }

  /* ---------- Se abre ---------- */
  async function abre(s, dentro) {
    if (fase !== 'sobre') return;
    fase = 'abriendo';
    escena.dataset.fase = 'abriendo';
    pista.textContent = '';
    let cartas;
    try {
      cartas = await dentro;
    } catch (e) {
      nuevo();
      pista.textContent = e.message;
      return;
    }
    const mejor = luz(cartas.at(-1));
    cuenta(-100, true);
    const [W, H] = Efectos.tam();
    s.classList.add('rasgado');
    Efectos.suena('abre');
    tiembla(6);
    Efectos.rayos(W / 2, H * 0.4, mejor, 0.9, 6);
    Efectos.chispas(W / 2, H * 0.3, 90, { c: mejor, fuerza: 640, abanico: 2.6, vida: 1.3 });
    await espera(620);
    reparte(cartas);
    Efectos.suena('sale');
    await espera(500);
    s.classList.add('cae');
    Efectos.apagaRayos(2);
    await espera(620);
    s.remove();
    descubre(cartas, -100);
  }
  function reparte(cartas) {
    hueco.insertAdjacentHTML('beforeend', `<div class="mazo">${cartas.map((x, i) => `<div class="naipe ${Cromo.tumbada(x.c) ? 'tumbada' : ''}" style="--i:${i}"><div class="vuelta"><div class="cara-a">${Cartas.dorso()}</div><div class="cara-b marco-carta"></div></div></div>`).join('')}</div>`);
  }
  /** Una carta que llega sin sobre: un cambio o un secreto. */
  async function suelta(cartas) {
    escena.classList.remove('oscura');
    hueco.replaceChildren();
    rotulo.replaceChildren();
    caja.hidden = true;
    reparte(cartas);
    await espera(400);
    descubre(cartas, 0);
  }

  /* ---------- Una a una ---------- */
  function descubre(cartas, suma) {
    const fin = cartas.length - 1;
    const mazo = $('.mazo', hueco);
    const naipes = [...mazo.children];
    let i = 0, ocupado = false, vista = false;
    fase = 'mazo';
    escena.dataset.fase = 'mazo';
    naipes.forEach((n, k) => (n.style.zIndex = 10 - k));
    pista.textContent = 'Toque la carta para descubrirla.';
    const avanza = async () => {
      if (ocupado || fase !== 'mazo') return;
      ocupado = true;
      const n = naipes[i], { c, a } = cartas[i];
      if (!vista) {
        $('.cara-b', n).innerHTML = Cromo.html(c, a);
        const especial = GORDAS.includes(c.sub) || c.rareza === 'secreta' || (!c.sub && a !== 'normal');
        if (especial) await redoble(n, cartas[i]);
        if (c.sub === 'firmada') n.classList.add('firmando');
        n.classList.add('vuelto');
        if (especial) await estalla(n, cartas[i]);
        else {
          Efectos.suena('gira');
          await espera(430);
          if (c.sub) { Efectos.suena('rara'); const [W, H] = Efectos.tam(); Efectos.chispas(W / 2, H * 0.45, 30, { forma: 'estrella', t: 6, fuerza: 380, g: 120, vida: 1.1 }); dice(Cromo.ficha(c).nombre, Cromo.ficha(c).lema); }
          if (c.rareza === 'rara') { Efectos.suena('rara'); const [W, H] = Efectos.tam(); Efectos.chispas(W / 2, H * 0.45, 46, { forma: 'estrella', t: 7, fuerza: 420, g: 120, vida: 1.2 }); dice('Rara', ''); }
        }
        suma += Cromo.valor(c, a);
        cuenta(suma);
        Inclina.pon(n, $('.carta', n), true);
        pista.textContent = i < fin ? 'Toque otra vez para la siguiente.' : fin ? 'Toque para verlas todas.' : 'Toque para guardarla.';
        if (c.sub === 'desplegable') pista.textContent = 'Tóquela para abrirla.';
        vista = true;
      } else if (cartas[i].c.sub === 'desplegable' && !hueco.querySelector('.hojas-abiertas')) {
        Inclina.quita(n);
        n.style.visibility = 'hidden';
        rotulo.replaceChildren();
        pista.textContent = '';
        mazo.insertAdjacentHTML('beforeend', `<div class="despliegue firmando">${Subseries.abierto(cartas[i].c)}</div>`);
        for (let k = 0; k < 4; k++) { Efectos.suena('sale'); await espera(320); }
        Efectos.suena('gloria');
        const [W, H] = Efectos.tam();
        Efectos.chispas(W / 2, H * 0.4, 120, { c: LUZ.desplegable, forma: 'papel', t: 11, fuerza: 760, g: 420, vida: 3 });
        await espera(1500);
        pista.textContent = 'Toque para verlas todas.';
      } else {
        Inclina.quita(n);
        rotulo.replaceChildren();
        n.classList.add('fuera');
        Efectos.suena('sale');
        escena.classList.remove('oscura');
        Efectos.apagaRayos(4);
        vista = false;
        i++;
        await espera(260);
        if (i > fin) return resumen(cartas);
        pista.textContent = i === fin ? 'Esta es la buena.' : 'Toque la carta para descubrirla.';
        if (i === fin) naipes[fin].classList.add('late');
      }
      ocupado = false;
    };
    mazo.onclick = avanza;
    mazo.tabIndex = 0;
    mazo.setAttribute('role', 'button');
    mazo.setAttribute('aria-label', 'Descubrir la carta');
    mazo.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); avanza(); } };
    mazo.focus({ preventScroll: true });
  }

  // Se apagan las luces, la carta tiembla cada vez más y suben los rayos
  async function redoble(n, x) {
    const [W, H] = Efectos.tam();
    const oro = x.a === 'oro' || x.c.sub === 'desplegable' || x.c.sub === 'trofeo';
    const seg = oro ? 2.7 : 1.7;
    pista.textContent = '';
    n.classList.remove('late');
    escena.classList.add('oscura');
    if (oro) cabra();
    Efectos.rayos(W / 2, H * 0.46, luz(x), 0.75, 1.1);
    Efectos.suena('redoble', seg);
    if (!Efectos.calma()) {
      const pasos = Array.from({ length: 40 }, (_, i) => { const f = (i / 39) ** 2 * 9; return { transform: `translate(${(Math.random() - 0.5) * f}px, ${(Math.random() - 0.5) * f}px) rotate(${(Math.random() - 0.5) * f * 0.5}deg) scale(${1 + (i / 39) ** 3 * 0.12})` }; });
      n.animate(pasos, { duration: seg * 1000, easing: 'linear' });
      for (let i = 0; i < seg * 7; i++) { Efectos.chispas(W / 2 + (Math.random() - 0.5) * 300, H * 0.5 + (Math.random() - 0.5) * 380, 3, { c: luz(x), g: -160, fuerza: 90, t: 2.6, vida: 1 }); await espera(140); }
    }
  }
  async function estalla(n, x) {
    const [W, H] = Efectos.tam();
    const { c, a } = x;
    const oro = a === 'oro' || c.sub === 'desplegable' || c.sub === 'trofeo';
    const f = Cromo.ficha(c, a);
    escena.classList.add('fogonazo');
    setTimeout(() => escena.classList.remove('fogonazo'), 700);
    Efectos.suena('bombo');
    tiembla(oro ? 16 : 10);
    if (!Efectos.calma()) $('.vuelta', n).animate([{ transform: 'rotateY(0deg) scale(1.1)' }, { transform: `rotateY(${a === 'oro' ? 900 : 540}deg) scale(1.16)`, offset: 0.75 }, { transform: `rotateY(${a === 'oro' ? 900 : 540}deg) scale(1)` }], { duration: oro ? 1300 : 950, easing: 'cubic-bezier(.15,.8,.3,1)' });
    Efectos.chispas(W / 2, H * 0.45, 130, { c: luz(x), fuerza: 820, forma: 'estrella', t: 8, g: 200, vida: 1.5 });
    if (a === 'censurada') { Efectos.suena('tijeras'); setTimeout(() => Efectos.suena('sello'), 520); } else if (a === 'nodo') setTimeout(() => Efectos.suena('triste'), 350); else setTimeout(() => Efectos.suena('gloria'), 380);
    if (a !== 'censurada' && a !== 'nodo') [0.14, 0.86].forEach((k) => Efectos.chispas(W * k, H * 0.9, oro ? 130 : 70, { c: [...luz(x), '#B3261E', '#F0B429'], forma: 'papel', t: 11, fuerza: 980, abanico: 0.9, hacia: -Math.PI / 2 + (k < 0.5 ? 0.35 : -0.35), g: 560, vida: 3 }));
    await espera(560);
    dice(f.nombre, f.lema);
    Efectos.rayos(W / 2, H * 0.46, luz(x), 0.55, 2);
    await espera(620);
  }
  function dice(t, lema) {
    const b = document.createElement('b'), s = document.createElement('span');
    b.textContent = t;
    s.textContent = lema;
    rotulo.replaceChildren(b, s);
  }
  function cabra() {
    if (Efectos.calma()) return;
    const d = document.createElement('div');
    d.className = 'cabra-pasa';
    d.innerHTML = Mascota.cabra();
    escena.append(d);
    setTimeout(() => Efectos.suena('balido'), 300);
    setTimeout(() => d.remove(), 2900);
  }
  function tiembla(px) {
    if (Efectos.calma()) return;
    hueco.animate(Array.from({ length: 12 }, (_, i) => ({ transform: `translate(${(Math.random() - 0.5) * px * 2 * (1 - i / 12)}px, ${(Math.random() - 0.5) * px * 2 * (1 - i / 12)}px)` })), { duration: 420 });
  }

  /* ---------- Tasación: cuánto llevas ganado o perdido ---------- */
  const pesetas = (n) => `${n < 0 ? '−' : ''}${Math.abs(n).toLocaleString('es-ES', { useGrouping: 'always' })} ptas`;
  let cifra = 0, reloj = 0;
  function cuenta(meta, seco) {
    cancelAnimationFrame(reloj);
    caja.hidden = false;
    const de = cifra, t0 = performance.now(), dur = seco || Efectos.calma() ? 1 : Math.min(1600, 400 + Math.log10(Math.abs(meta - de) + 1) * 260);
    const paso = (t) => {
      const f = Math.min(1, Math.max(0, (t - t0) / dur));
      cifra = f === 1 ? meta : Math.round(de + (meta - de) * (1 - (1 - f) ** 3));
      caja.textContent = pesetas(cifra);
      caja.dataset.signo = cifra < 0 ? 'menos' : 'mas';
      if (f < 1) reloj = requestAnimationFrame(paso);
    };
    reloj = requestAnimationFrame(paso);
    if (!seco && !Efectos.calma()) caja.animate([{ scale: 1.35 }, { scale: 1 }], { duration: 420, easing: 'ease-out' });
  }

  /* ---------- Resumen ---------- */
  function resumen(cartas) {
    fase = 'resumen';
    escena.dataset.fase = 'resumen';
    hueco.innerHTML = `<div class="abanico ${cartas.length === 1 ? 'sola' : ''}">${cartas.map((x, i) => `<div class="ficha-carta" style="--i:${i}" data-n="${x.c.n}" data-a="${x.a}" tabindex="0" role="button" aria-label="Ver ${x.c.nombre} en grande">${Cromo.hueco(x.c, x.a)}<span class="${x.nueva ? 'nueva' : ''}">${x.nueva ? 'Nueva' : 'Repetida'}</span><b>${pesetas(Cromo.valor(x.c, x.a))}</b></div>`).join('')}</div>`;
    dice('', '');
    pista.textContent = cartas.length === 1 ? 'Ya está en su álbum.' : 'Ya están en su álbum. Toque una para verla en grande.';
    const queda = casa.siguiente();
    hueco.insertAdjacentHTML('beforeend', `<div class="otra"><button id="otro-sobre">${queda ? 'Abrir otro sobre' : 'Terminar'}</button></div>`);
    $('#otro-sobre').onclick = nuevo;
    casa.alAcabar(cartas);
    hueco.querySelectorAll('.ficha-carta').forEach((f) => Inclina.pon(f, $('.carta', f)));
  }

  return {
    /** casa: siguiente(), pide(sobre), vacio(hueco) y alAcabar(cartas). */
    monta(e, c) { escena = e; casa = c; caja = $('.caja', e); hueco = $('.hueco', e); rotulo = $('.rotulo', e); pista = $('.pista', e); Efectos.monta($('canvas', e)); nuevo(); },
    nuevo, suelta, frente,
    /** Si está a medias, no se le quita de las manos. */
    libre: () => ['sobre', 'vacio', 'resumen'].includes(fase),
  };
})();

/* La carta se inclina hacia el puntero y el papel holográfico cambia con ella. */
const Inclina = (() => {
  const puestos = new WeakMap();
  return {
    pon(caja, carta, balanceo) {
      const q = (x, y, f) => {
        carta.style.setProperty('--ry', `${(x - 0.5) * 30}deg`);
        carta.style.setProperty('--rx', `${-(y - 0.5) * 24}deg`);
        carta.style.setProperty('--mx', `${x * 100}%`);
        carta.style.setProperty('--my', `${y * 100}%`);
        carta.style.setProperty('--f', f);
        caja.style.setProperty('--gy', `${(x - 0.5) * 30}deg`);
        caja.style.setProperty('--gx', `${-(y - 0.5) * 24}deg`);
      };
      let id = null;
      const baila = (t) => { q(0.5 + Math.sin(t / 900) * 0.32, 0.5 + Math.cos(t / 1300) * 0.22, 0.75); id = requestAnimationFrame(baila); };
      const mueve = (e) => { cancelAnimationFrame(id); const r = caja.getBoundingClientRect(); q(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)), 1); };
      const sale = () => { cancelAnimationFrame(id); if (balanceo && !Efectos.calma()) id = requestAnimationFrame(baila); else q(0.5, 0.5, 0); };
      caja.addEventListener('pointermove', mueve);
      caja.addEventListener('pointerleave', sale);
      puestos.set(caja, () => { cancelAnimationFrame(id); caja.removeEventListener('pointermove', mueve); caja.removeEventListener('pointerleave', sale); });
      sale();
    },
    quita(caja) { puestos.get(caja)?.(); puestos.delete(caja); },
  };
})();
