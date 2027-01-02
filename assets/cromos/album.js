/* La página de los cromos: el álbum, el estraperlo, los secretos y los enlaces. */
{
  const $ = (s, r = document) => r.querySelector(s);
  const DATOS = JSON.parse($('#datos').textContent);
  const { ACABADOS, FAMILIAS } = Cartas;
  const { TODAS } = Cromo;
  const { TIPOS } = Subseries;
  const ORDEN = Object.keys(ACABADOS);
  const el = (tag, clase, texto) => { const n = document.createElement(tag); if (clase) n.className = clase; if (texto != null) n.textContent = texto; return n; };
  let jefe = false;
  try { jefe = Boolean(localStorage.getItem('claudillo-jefe')); } catch { /* modo privado */ }
  const apunta = (...hechos) => { if (!jefe) navigator.sendBeacon?.('/suma.php', JSON.stringify(hechos)); };

  // Las cabras grabadas de las full art, como máscara
  document.documentElement.style.setProperty('--cabras', `url("data:image/svg+xml,${encodeURIComponent(Mascota.cabra().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace('viewBox="0 0 20 18"', 'viewBox="-3 -3 26 24"'))}")`);

  /* ---------- El álbum: qué tiene ---------- */
  const album = () => Premio.album()?.album ?? null;
  const copias = (n) => Object.values(album()?.c[n] ?? []);
  const cuantos = (n) => copias(n).reduce((a, b) => a + b, 0);
  const tiene = (n) => cuantos(n) > 0;
  const acabados = (c) => (c.sub ? ['unica'] : ORDEN.filter((_, i) => copias(c.n)[i] > 0));
  const mejor = (c) => acabados(c).at(-1);
  const repetidas = () => TODAS.reduce((s, c) => s + copias(c.n).reduce((a, b) => a + Math.max(0, b - 1), 0), 0);

  /* ---------- Hablar con el servidor ---------- */
  async function pide(que, mas = {}) {
    const { v, b } = Premio.avisos();
    let r;
    try {
      r = await fetch('/cromos/api.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ que, cartilla: Premio.album()?.cartilla ?? null, votos: v, bandos: b, jefe, ...mas }) });
    } catch {
      throw new Error('No hay línea con la imprenta. Mire su conexión y pruebe otra vez.');
    }
    const dato = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(dato.error || 'La imprenta no responde. Pruebe dentro de un rato.'), dato);
    Premio.hoy(dato.hoy);
    return dato;
  }
  function guarda({ album: a, cartilla, retos }) {
    $('#no-guarda').hidden = Premio.guarda({ album: a, cartilla, retos });
    Premio.pinta();
  }
  const enCartas = (l) => l.map(([n, a, nueva]) => ({ c: Cromo.busca(n), a, nueva }));

  /* ---------- El teatro ---------- */
  const casa = {
    siguiente: () => Premio.sobres()[0] ?? null,
    async pide(sobre) {
      const r = await pide('abre', { motivo: sobre.motivo, n: sobre.n });
      guarda(r);
      return enCartas(r.cartas);
    },
    vacio(hueco) {
      const caja = el('div', 'manana');
      const yaCompartio = Premio.avisos().c.includes(Premio.hoy());
      caja.innerHTML = `<div class="manana-cabra">${Mascota.cabra()}</div>`;
      caja.append(el('h2', '', 'Mañana, más'), el('p', 'faltan'));
      if (yaCompartio) caja.append(el('p', '', 'Ya ha abierto los dos de hoy. Vicioso.'));
      else {
        caja.append(el('p', '', 'Si quiere otro hoy, comparta algo: un cromo, el bando, el referéndum, su carné o una respuesta.'));
        const suyo = TODAS.filter((c) => tiene(c.n)).sort((a, b) => Cromo.valor(b, mejor(b)) - Cromo.valor(a, mejor(a)))[0];
        const botones = el('div', 'botones');
        if (suyo) {
          const b = el('button', 'fuerte', 'Presumir de mi mejor cromo');
          b.onclick = () => comparte(suyo, mejor(suyo), b);
          botones.append(b);
        }
        const chat = el('a', 'boton', 'Volver al chat');
        chat.href = '/';
        botones.append(chat);
        caja.append(botones);
      }
      hueco.replaceChildren(caja);
      pintaReloj();
    },
    alAcabar: () => pintaTodo(),
  };
  addEventListener('premio', () => { if (Sobre.libre() && $('#teatro').dataset.fase === 'vacio') Sobre.nuevo(); });

  // Lo que falta para la medianoche española, según el servidor
  const llegada = performance.now();
  function pintaReloj() {
    const quedan = DATOS.segundos - Math.floor((performance.now() - llegada) / 1000);
    if (quedan < 0) return location.reload();
    const h = Math.floor(quedan / 3600), m = Math.floor(quedan / 60) % 60;
    const t = h ? `${h} h y ${m} min` : m ? `${m} min` : 'menos de un minuto';
    document.querySelectorAll('.faltan').forEach((n) => (n.textContent = `El próximo sobre sale en ${t}.`));
  }
  setInterval(pintaReloj, 20000);

  /* ---------- Compartir un cromo ---------- */
  async function comparte(c, a, boton) {
    const url = `${location.origin}/cromos/?c=${c.n}${a && a !== 'normal' && a !== 'unica' ? `&a=${a}` : ''}`;
    const texto = `Me ha tocado «${c.nombre}»${ORDEN.includes(a) && a !== 'normal' ? `, ${ACABADOS[a].nombre.toLowerCase()}` : ''}. ¿Y a ti?`;
    const antes = boton.textContent;
    try {
      if (navigator.share) await navigator.share({ text: texto, url });
      else {
        await navigator.clipboard.writeText(`${texto} ${url}`);
        boton.textContent = 'Enlace copiado';
        setTimeout(() => (boton.textContent = antes), 2200);
      }
    } catch (e) {
      if (e.name === 'AbortError') return;
      $('#aviso').textContent = url; // que lo copie a mano
    }
    apunta(['cromo_comparte', '']);
    Premio.avisa('c');
  }

  /* ---------- Las casillas ---------- */
  const TANDA = 48;
  let filtro = '', modo = 'todos', busca = '', hasta = TANDA;
  const llano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const letraDe = (c) => llano([c.nombre, c.ataque, c.texto, c.frase, c.hecho, c.nota, c.critica, c.coletilla, c.saber, c.pie].filter((x) => typeof x === 'string').join(' '));
  const delGrupo = (k) => (c) => !k || c.fam === k || c.sub === k;
  const lista = () => TODAS.filter((c) => delGrupo(filtro)(c)
    && (modo === 'todos' || (modo === 'tengo' ? tiene(c.n) : copias(c.n).some((x) => x > 1)))
    && (!busca || (tiene(c.n) && letraDe(c).includes(busca))));
  const casilla = (c) => {
    if (!tiene(c.n)) return `<div class="casilla falta"><b>${c.rareza === 'secreta' ? '?' : c.n}</b><span>${c.sub ? TIPOS[c.sub].nombre : FAMILIAS[c.fam][0]}</span></div>`;
    const total = cuantos(c.n);
    return `<button class="casilla" data-n="${c.n}" aria-label="Ver ${c.nombre} en grande">${Cromo.hueco(c, mejor(c))}${total > 1 ? `<span class="veces">×${total}</span>` : ''}</button>`;
  };
  const GRUPOS = [['', 'Todos'], ...Object.entries(FAMILIAS).map(([k, [n]]) => [k, k === 'secreta' ? 'Secretos' : n]), ...Object.entries(TIPOS).map(([k, t]) => [k, t.nombre])];
  function pintaAlbum() {
    const l = lista();
    const llevo = TODAS.filter((c) => tiene(c.n)).length;
    $('#llevas').textContent = llevo === TODAS.length ? 'Lo ha completado. La cabra se cuadra ante usted.' : `Lleva ${llevo} de ${TODAS.length}.`;
    $('#barra').style.width = `${(llevo / TODAS.length) * 100}%`;
    $('#familias').innerHTML = GRUPOS.map(([k, n]) => { const g = TODAS.filter(delGrupo(k)); return `<button data-f="${k}" aria-pressed="${k === filtro}">${n} <small>${g.filter((c) => tiene(c.n)).length}/${g.length}</small></button>`; }).join('');
    document.querySelectorAll('#modo button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.m === modo));
    $('#hojas').innerHTML = l.slice(0, hasta).map(casilla).join('');
    $('#nada').hidden = l.length > 0;
    $('#nada').textContent = busca ? 'Entre los suyos no hay ninguno así. Todavía.' : modo === 'repes' ? 'No tiene repetidas aquí. Enhorabuena, o lástima.' : 'Aquí aún no tiene ninguno. Abra un sobre.';
    pintaMas(l);
  }
  const pintaMas = (l) => { $('#ver-mas').hidden = hasta >= l.length; $('#ver-mas').textContent = `Ver más (quedan ${l.length - hasta})`; };
  $('#ver-mas').onclick = () => {
    const l = lista(), desde = hasta;
    hasta += TANDA;
    $('#hojas').insertAdjacentHTML('beforeend', l.slice(desde, hasta).map(casilla).join(''));
    pintaMas(l);
  };
  const cambia = (f) => { f(); hasta = TANDA; pintaAlbum(); };
  $('#familias').onclick = (e) => { const b = e.target.closest('button'); if (b) { cambia(() => (filtro = b.dataset.f)); $(`#familias [data-f="${filtro}"]`).focus(); } };
  $('#modo').onclick = (e) => { const b = e.target.closest('button'); if (b) cambia(() => (modo = b.dataset.m)); };
  $('#busca').oninput = (e) => cambia(() => (busca = llano(e.target.value.trim())));
  $('#hojas').onclick = (e) => { const b = e.target.closest('button'); if (b) amplia(b.dataset.n, null, lista().filter((c) => tiene(c.n))); };

  /* ---------- En grande, con flechas para pasar ---------- */
  const lupa = $('#lupa'), grande = $('#grande');
  let pase = [], donde = 0, visto = null;
  function amplia(n, a, entre, ajeno = false) {
    const c = Cromo.busca(n);
    pase = entre?.length ? entre : [c];
    donde = pase.indexOf(c);
    $('.pasa').hidden = pase.length < 2;
    $('#cual').textContent = `${donde + 1} de ${pase.length}`;
    $('#ajeno').hidden = !ajeno;
    $('#comparte').hidden = ajeno;
    grande.className = `grande ${Cromo.tumbada(c) ? 'apaisada' : ''} ${c.sub === 'desplegable' ? 'abierta' : ''}`;
    const pinta = (ac) => {
      visto = [c, ac];
      Inclina.quita(grande);
      if (c.sub === 'desplegable') {
        grande.innerHTML = Subseries.abierto(c);
        $('#acabado-lupa').replaceChildren(el('p', '', TIPOS[c.sub].que));
        return;
      }
      grande.innerHTML = `<div class="marco-carta">${Cromo.html(c, ac)}</div>`;
      const suyos = ajeno ? [] : acabados(c);
      $('#acabado-lupa').innerHTML = c.sub ? `<p>${TIPOS[c.sub].que}</p>` : suyos.length > 1 ? suyos.map((x) => `<button data-a="${x}" aria-pressed="${x === ac}">${ACABADOS[x].nombre}</button>`).join('') : ac === 'normal' ? '' : `<p>${ACABADOS[ac].que}</p>`;
      Inclina.pon(grande, $('.carta', grande), true);
    };
    $('#acabado-lupa').onclick = (e) => { const b = e.target.closest('button'); if (b) pinta(b.dataset.a); };
    pinta(a || mejor(c));
    if (!lupa.open) lupa.showModal();
  }
  const pasa = (d) => { if (pase.length > 1) amplia(pase[(donde + d + pase.length) % pase.length].n, null, pase); };
  $('#antes').onclick = () => pasa(-1);
  $('#despues').onclick = () => pasa(1);
  $('#comparte').onclick = (e) => comparte(...visto, e.currentTarget);
  lupa.onkeydown = (e) => { if (e.key === 'ArrowLeft') pasa(-1); if (e.key === 'ArrowRight') pasa(1); };
  $('#cierra-lupa').onclick = () => lupa.close();
  $('#ajeno').onclick = () => lupa.close();
  lupa.onclick = (e) => { if (e.target === lupa) lupa.close(); };
  lupa.onclose = () => { Inclina.quita(grande); if (location.search) history.replaceState(null, '', '/cromos/'); };
  const deFicha = (e) => { const f = e.target.closest('.ficha-carta'); if (f) { e.preventDefault(); amplia(f.dataset.n, f.dataset.a); } };
  $('#teatro').addEventListener('click', deFicha);
  $('#teatro').addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.ficha-carta')) deFicha(e); });

  /* ---------- Racha, estraperlo y secretos ---------- */
  function pintaResto() {
    const a = album();
    const [dias, ultimo] = a?.r ?? [0, 0];
    const viva = ultimo >= Premio.hoy() - 1 ? dias : 0;
    const van = viva % 7 || (viva && ultimo === Premio.hoy() ? 7 : 0);
    $('#racha').innerHTML = Array.from({ length: 7 }, (_, i) => `<i class="${i < van ? 'puesto' : ''}">${i === 6 ? 'H' : i + 1}</i>`).join('');
    $('#racha').setAttribute('aria-label', `Lleva ${van} de 7 días seguidos`);
    const sobran = repetidas();
    $('#sobran').textContent = sobran === 1 ? 'Tiene 1 repetida.' : `Tiene ${sobran} repetidas.`;
    $('#cambia').disabled = sobran < 5;
    const retos = Premio.album()?.retos ?? DATOS.retos;
    $('#retos').innerHTML = retos.map(([n, que, lleva, meta]) => {
      const hecho = tiene(n);
      return `<li class="${hecho ? 'hecho' : ''}"><div><b>${hecho ? Cromo.busca(n).nombre : que}</b><span>${hecho ? 'Conseguido' : `${lleva} de ${meta}`}</span></div>${hecho ? '' : lleva >= meta ? `<button class="fuerte" data-n="${n}">Recoger</button>` : `<i class="carril"><u style="width:${(lleva / meta) * 100}%"></u></i>`}</li>`;
    }).join('');
  }
  async function premia(boton, que, mas) {
    boton.disabled = true;
    $('#aviso').textContent = '';
    try {
      if (!Sobre.libre()) throw new Error('Termine antes el sobre que tiene a medias.');
      const r = await pide(que, mas);
      guarda(r);
      $('#teatro').scrollIntoView();
      Sobre.suelta(enCartas(r.cartas));
    } catch (e) {
      $('#aviso').textContent = e.message;
    }
    boton.disabled = false;
  }
  $('#cambia').onclick = (e) => premia(e.currentTarget, 'cambia');
  $('#retos').onclick = (e) => { const b = e.target.closest('button'); if (b) premia(b, 'reto', { n: Number(b.dataset.n) }); };
  function pintaTodo() { pintaAlbum(); pintaResto(); }

  /* ---------- Llevarse el álbum ---------- */
  $('#lleva').onclick = async (e) => {
    const b = e.currentTarget, nota = $('#nota-lleva');
    const cartilla = Premio.album()?.cartilla;
    if (!cartilla) return (nota.textContent = 'Todavía no hay nada que llevarse. Abra un sobre.');
    const url = `${location.origin}/cromos/#album=${cartilla}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Mi álbum de Claudillo', url });
      else await navigator.clipboard.writeText(url);
      nota.textContent = navigator.share ? 'Guárdelo donde no lo pierda.' : 'Enlace copiado. Mándeselo a usted mismo y ábralo en el otro aparato.';
    } catch (x) {
      if (x.name === 'AbortError') return;
      nota.textContent = 'Este navegador no deja copiar. Selecciónelo a mano:';
      const t = el('textarea');
      t.value = url;
      t.readOnly = true;
      b.after(t);
      t.select();
    }
  };
  const duda = $('#duda');
  function pregunta(titulo, texto, opciones) {
    return new Promise((ok) => {
      $('h2', duda).textContent = titulo;
      $('p', duda).textContent = texto;
      $('.botones', duda).replaceChildren(...opciones.map(([t, v], i) => { const b = el('button', i ? '' : 'fuerte', t); b.onclick = () => { ok(v); duda.close(); }; return b; }));
      duda.onclose = () => ok(null);
      duda.showModal();
    });
  }
  $('#borra').onclick = async () => {
    if (await pregunta('¿Quemar el álbum?', 'Se borran los cromos de este navegador y no hay copia en ningún sitio. Sería una pena, y un clásico.', [['No, por Dios', false], ['Quemarlo', true]])) {
      Premio.borra();
      pintaTodo();
      Sobre.nuevo();
    }
  };
  async function recibe() {
    const cartilla = location.hash.match(/^#album=([\w.-]+)$/)?.[1];
    if (!cartilla) return;
    history.replaceState(null, '', '/cromos/');
    const mio = Premio.album();
    if (mio?.cartilla === cartilla) return;
    let suyo;
    try {
      suyo = await pide('lee', { cartilla, votos: [], bandos: [] });
    } catch (e) {
      return pregunta('Ese álbum no cuela', e.message, [['Entendido', null]]);
    }
    suyo.cartilla = cartilla;
    const n = (a) => Object.values(a.c).filter((x) => Object.values(x).some(Boolean)).length;
    const mismo = mio?.album.i === suyo.album.i;
    const trae = !mio || (mismo && suyo.album.v > mio.album.v)
      || (!(mismo && suyo.album.v <= mio.album.v) && await pregunta('¿Con qué álbum se queda?', `El del enlace tiene ${n(suyo.album)} cromos. El de este navegador, ${n(mio.album)}. No se pueden juntar: el otro se pierde.`, [[`El de este navegador (${n(mio.album)})`, false], [`El del enlace (${n(suyo.album)})`, true]]));
    if (!trae) return;
    guarda(suyo);
    pintaTodo();
    Sobre.nuevo();
    if (!mio || mismo) pregunta('Aquí tiene su álbum', `Han llegado ${n(suyo.album)} cromos sanos y salvos.`, [['A sus órdenes', null]]);
  }
  addEventListener('hashchange', recibe);
  // Otra pestaña ha abierto un sobre
  addEventListener('storage', () => { pintaTodo(); if (['sobre', 'vacio'].includes($('#teatro').dataset.fase)) Sobre.nuevo(); });

  /* ---------- Sonido ---------- */
  const pintaSonido = (si) => { $('#sonido').setAttribute('aria-pressed', si); $('#sonido').textContent = `Sonido: ${si ? 'sí' : 'no'}`; };
  pintaSonido(Efectos.sonido());
  $('#sonido').onclick = () => pintaSonido(Efectos.sonido(!Efectos.sonido()));

  $('#cabra-trato').innerHTML = Mascota.cabra();
  pintaTodo();
  Sobre.monta($('#teatro'), casa);
  recibe();
  // Votos y bandos leídos en el chat desde la última vez, para los retos
  {
    const { v, b } = Premio.avisos(), m = album()?.m;
    if (m && (v.some((d) => d > m[0][1]) || b.some((d) => d > m[1][1]))) pide('lee').then((r) => { guarda(r); pintaResto(); }).catch(() => {});
  }
  if (DATOS.ver) amplia(DATOS.ver.n, DATOS.ver.acabado, null, !tiene(DATOS.ver.n));
  apunta(['visita', 'cromos']);
}
