/* Motor del chat. No hay IA: se elige una respuesta al azar y se finge pensarla. */
(() => {
  const $ = (s, raiz = document) => raiz.querySelector(s);
  const el = (tag, clase, texto) => {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  };
  const icono = (id) => `<svg viewBox="0 0 20 20"><use href="#i-${id}"/></svg>`;
  const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];
  const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));

  // Llega de la base de datos a través de index.php; se gestiona desde /admin
  const DATOS = JSON.parse($('#datos').textContent);
  // Un carné enviado por otra persona. Se lee ya, porque la portada limpia la dirección, y se enseña una vez
  let carneRecibido = DATOS.abre === 'carne' && location.hash.length > 1 ? Carne.descifra(location.hash) : null;
  const SALUDOS = DATOS.saludos.length ? DATOS.saludos : ['Hable.'];
  const PENSANDO = DATOS.pensando.length ? DATOS.pensando : ['Pensando'];
  const PENSAMIENTOS = DATOS.pensamientos.length ? DATOS.pensamientos : ['El usuario pregunta: «{q}». Da igual.'];
  const HAY_VIDEOS = DATOS.videos.length > 0;
  const RESPUESTAS = DATOS.respuestas;
  if (!RESPUESTAS.length) RESPUESTAS.push({ tipo: 'texto', texto: 'Hoy no recibo.', video: 'nunca' });
  const MODELOS = [
    ['Opus Dei 4.7', 'Para rezos complejos'],
    ['Sonsonete 3.9', 'La misma matraca, más deprisa'],
    ['Jotica 1.5', 'Ligero, regional y con castañuelas'],
  ];
  const PETICIONES = {
    permiso: 'Inaugure algo, lo que sea',
    nodo: 'Póngame el noticiario',
    bando: 'Redácteme un bando',
    comparativa: '¿En qué se diferencia usted de una democracia?',
    referendo: '¿Hoy se vota algo?',
  };
  // «siempre», o el número de un vídeo concreto
  const siempreConVideo = (r) => r.tipo === 'texto' && r.video !== 'azar' && r.video !== 'nunca';
  const deTipo = (tipo) => (r) => r.tipo === tipo;
  const BUSCA = {
    permiso: deTipo('permiso'),
    bando: deTipo('bando'),
    censura: deTipo('censura'),
    error: deTipo('error'),
    nodo: (r) => r.tipo === 'nodo' || siempreConVideo(r),
    comparativa: (r) => r.tipo === 'texto' && /^\|/m.test(r.texto),
  };
  // Asuntos de ejemplo de la barra lateral: al pulsarlos se envían como primera pregunta
  const EJEMPLOS = [
    { titulo: 'Receta de lentejas', pregunta: '¿Me das una receta de lentejas?' },
    { titulo: 'Cuánto es 2 + 2', pregunta: '¿Cuánto es 2 + 2?' },
    { titulo: 'Dar mi opinión en público', pregunta: '¿Cómo puedo dar mi opinión en público?', id: 'censura' },
    { titulo: 'La web va lenta', pregunta: 'La web va un poco lenta, ¿pasa algo?', id: 'error' },
  ];

  const ui = {
    hilo: $('#hilo'), rollo: $('#rollo'), texto: $('#texto'), enviar: $('#enviar'),
    titulo: $('#titulo-chat'), recientes: $('#recientes'), aviso: $('#aviso-caja'),
    documento: $('#documento'), modelos: $('#modelos'), modelo: $('#modelo'), anuncio: $('#anuncio'),
  };

  let chats = [];
  let actual = null; // null = portada

  /* ---------- Bolsas: no repiten nada hasta haberlo gastado todo ---------- */
  function creaBolsa(todo) {
    let bolsa = [];
    let ultimo = null;
    return (filtro) => {
      const elegibles = filtro ? todo.filter(filtro) : [];
      if (elegibles.length) {
        const otros = elegibles.filter((x) => x !== ultimo);
        return (ultimo = azar(otros.length ? otros : elegibles));
      }
      if (!bolsa.length) bolsa = [...todo];
      const otros = bolsa.filter((x) => x !== ultimo);
      ultimo = azar(otros.length ? otros : bolsa);
      bolsa.splice(bolsa.indexOf(ultimo), 1);
      return ultimo;
    };
  }
  const sacaRespuesta = creaBolsa(RESPUESTAS);
  const sacaVideo = creaBolsa(DATOS.videos);

  const sacaNoticiario = creaBolsa(RESPUESTAS.filter(deTipo('nodo')));

  /* ---------- El referéndum del día ---------- */
  const HOY = DATOS.hoy.fecha;
  const VOTACION = DATOS.referendo && { tipo: 'referendo', intro: 'Vote usted en libertad. El resultado ya está.', dia: HOY, ...DATOS.referendo };
  const papeletas = new Set(); // las de hoy que haya en pantalla: al votar cambian todas
  let miVoto = null;
  try {
    const [dia, voto] = (localStorage.getItem('claudillo-voto') || '|').split('|');
    if (dia === HOY && voto) miVoto = Number(voto);
  } catch { /* modo privado */ }

  // r puede venir de una conversación de otro día: entonces ya no se vota
  function pintaPapeleta(destino, r) {
    const deHoy = r.dia === HOY;
    destino.replaceChildren(el('h2', '', deHoy ? 'Referéndum de hoy' : `Referéndum del ${r.dia}`), el('p', '', r.texto));
    if (deHoy && miVoto === null) {
      const caja = el('div', 'papeleta-opciones');
      r.opciones.forEach((o, i) => {
        const b = el('button', '', o);
        b.onclick = () => vota(i);
        caja.append(b);
      });
      return destino.append(caja);
    }
    destino.append(el('p', 'papeleta-oficial', `Resultado oficial: «${r.opciones[0]}», con el 114 %.`));
    const votos = deHoy ? VOTACION.votos : r.votos;
    const total = votos[0] + votos[1];
    if (!total) return;
    const real = el('div', 'papeleta-real');
    real.append(el('span', '', `Recuento de verdad, ${total.toLocaleString('es-ES')} ${total === 1 ? 'voto' : 'votos'}`));
    r.opciones.forEach((o, i) => {
      const parte = Math.round((votos[i] / total) * 100);
      const fila = el('div', 'papeleta-voto');
      const carril = el('div', 'papeleta-carril');
      const barra = el('i');
      barra.style.width = `${parte}%`;
      carril.append(barra);
      fila.append(el('b', '', o), el('span', '', `${parte} %`), carril);
      real.append(fila);
    });
    destino.append(real);
  }
  function vota(i) {
    if (miVoto !== null) return;
    miVoto = i;
    VOTACION.votos[i]++;
    try { localStorage.setItem('claudillo-voto', `${HOY}|${i}`); } catch { /* modo privado */ }
    Premio.avisa('v');
    if (VOTACION.id) apunta(['voto', `${VOTACION.id}-${i}`]);
    Sonidos.toca('sello');
    papeletas.forEach((p) => pintaPapeleta(p, VOTACION));
    ui.anuncio.textContent = [...papeletas].at(-1).innerText;
    alFondo();
  }
  function papeleta(r, viva = true) {
    const p = el('section', 'papeleta');
    pintaPapeleta(p, r);
    if (viva && r.dia === HOY) papeletas.add(p);
    return [...Pintor.crear({ tipo: 'texto', texto: r.intro }), p];
  }

  /* ---------- Palabras clave ---------- */
  // Minúsculas, sin tildes ni signos y con un espacio a cada lado, para comparar palabras enteras
  const enLimpio = (t) => ` ${t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const LLAVES = new Map(RESPUESTAS.filter((r) => r.claves).map((r) => [r, r.claves.split(',').map((c) => {
    const palabra = enLimpio(c).trimEnd();
    const formas = c.trim().endsWith('*') ? [palabra] : [`${palabra} `, `${palabra}s `, `${palabra}es `];
    return { clave: c.trim(), formas };
  }).filter(({ formas }) => formas[0].trim())]));
  const dichas = new Set();
  function vaDeEso(pregunta) {
    const limpia = enLimpio(pregunta);
    return (r) => LLAVES.get(r)?.some(({ formas }) => formas.some((f) => limpia.includes(f)));
  }
  // Las palabras clave que ha tocado, para las estadísticas. De «pedro sanchez» y «sanchez», la larga
  function temasDe(pregunta) {
    const limpia = enLimpio(pregunta);
    const claves = new Set([...LLAVES.values()].flat().filter(({ formas }) => formas.some((f) => limpia.includes(f))).map((l) => l.clave));
    return [...claves].filter((c) => ![...claves].some((otra) => otra !== c && otra.includes(c))).slice(0, 4);
  }

  /* ---------- Estadísticas anónimas: qué pasa y cuántas veces, nunca quién ni qué escribe ---------- */
  function apunta(...hechos) {
    try {
      if (localStorage.getItem('claudillo-jefe')) return; // quien administra no cuenta
    } catch { /* modo privado */ }
    navigator.sendBeacon?.('/suma.php', JSON.stringify(hechos));
  }

  // Lo único que no se toma a broma
  const EN_SERIO = /\b(suicid\w*|matarme|quitarme la vida|acabar con mi vida|no quiero (seguir )?vivi\w*|quiero morir\w*|autolesi\w*|hacerme dano)\b/;
  const AYUDA = `Aquí paro la broma un momento, porque esto es importante.

Si estás pensando en hacerte daño, llama al **024**. Es gratis, confidencial y atienden a cualquier hora, en toda España. Si es una emergencia, llama al **112**.

Si estás en otro país, busca su teléfono de ayuda. Y si puedes, cuéntaselo hoy a alguien de confianza.`;

  // Elige el vídeo que acompaña a un texto, o nada. Se guarda con la conversación.
  // Sin vídeos en la lista, hace sus veces un noticiario animado
  function videoPara(r) {
    if (r.tipo !== 'texto' || r.video === 'nunca') return null;
    const elSuyo = DATOS.videos.find((v) => v.id === r.video);
    if (elSuyo) return elSuyo;
    if (!siempreConVideo(r) && (!HAY_VIDEOS || Math.random() * 100 >= DATOS.probVideo)) return null;
    if (HAY_VIDEOS) return sacaVideo();
    return RESPUESTAS.some(deTipo('nodo')) ? sacaNoticiario() : null;
  }
  const dibujaVideo = (v) => (v.embed ? Nodo.video(v) : Nodo.crear(v));

  /* ---------- Escritura palabra a palabra ---------- */
  async function escribe(destino, nodos, vigente) {
    for (const nodo of nodos) {
      const caminante = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT);
      const textos = [];
      const interactivo = nodo.matches('figure, button, .permiso, .luto, .censura-pie, .papeleta');
      while (!interactivo && caminante.nextNode()) textos.push(caminante.currentNode);
      const originales = textos.map((t) => t.data);
      const filas = textos.map((t) => t.parentElement.closest('li, tr'));
      textos.forEach((t) => (t.data = ''));
      filas.forEach((f) => f && (f.hidden = true));
      destino.append(nodo);
      if (interactivo) nodo.classList.add('aparece');
      alFondo();
      for (let i = 0; i < textos.length; i++) {
        if (filas[i]) filas[i].hidden = false;
        for (const palabra of originales[i].match(/\s*\S+\s*|\s+/g) || []) {
          if (!vigente()) return;
          textos[i].data += palabra;
          alFondo();
          await espera(22 + Math.random() * 38);
        }
      }
      if (!vigente()) return;
      await espera(140);
    }
  }

  let pegado = true;
  ui.rollo.addEventListener('scroll', () => {
    pegado = ui.rollo.scrollHeight - ui.rollo.scrollTop - ui.rollo.clientHeight < 60;
  });
  const alFondo = () => { if (pegado) ui.rollo.scrollTop = ui.rollo.scrollHeight; };

  /* ---------- Un turno completo ---------- */
  // t = { q: pregunta, r: respuesta, v: su vídeo, idea: lo que «pensó» }. Sin r, quedó a medias.
  async function responde(chat, t, id, msg = el('article', 'respuesta')) {
    const vez = {};
    chat.vez = vez;
    const vigente = () => chat.vez === vez;
    t.r = null;
    pintaEnviar();

    const estado = el('div', 'pensando');
    estado.innerHTML = `${Mascota.dibujar('marcha')}<span class="pensando-frase"></span><span class="pensando-cuenta"></span>`;
    msg.replaceChildren(estado);
    if (!msg.isConnected) {
      chat.hilo.querySelector('.remate')?.remove();
      chat.hilo.append(msg);
      pegado = true;
    }
    alFondo();

    // El contador arranca en 1.936 y siempre se planta en 1.975
    const dura = 4200 + Math.random() * 1600;
    const inicio = performance.now();
    let frase = azar(PENSANDO);
    let cambio = inicio;
    for (;;) {
      const ahora = performance.now();
      const pasado = Math.min(1, (ahora - inicio) / dura);
      if (ahora - cambio > 1900) {
        frase = azar(PENSANDO.filter((f) => f !== frase)) || frase;
        cambio = ahora;
      }
      $('.pensando-frase', estado).textContent = `${frase}…`;
      $('.pensando-cuenta', estado).textContent =
        `${Math.floor((ahora - inicio) / 1000)} s · ↓ 1.${Math.round(936 + 39 * pasado)} tokens`;
      if (pasado >= 1 || !vigente()) break;
      await espera(90);
    }
    estado.remove();
    if (!vigente()) return interrumpe(msg);

    // Sobre un tema no se repite: gastadas todas sus respuestas, vuelve el azar
    const esDelTema = vaDeEso(t.q);
    const tema = (x) => !dichas.has(x) && esDelTema(x);
    const haceCaso = !id && RESPUESTAS.some(tema) && Math.random() * 100 < DATOS.probTema;
    const r = id === 'referendo' ? VOTACION : sacaRespuesta(haceCaso ? tema : BUSCA[id]);
    dichas.add(r);
    apunta(['pregunta', ''], ...(r.id && r !== VOTACION ? [['sale', String(r.id)]] : []), ...temasDe(t.q).map((c) => ['tema', c]));
    const v = videoPara(r);
    const corta = t.q.length > 90 ? `${t.q.slice(0, 90)}…` : t.q;
    const listo = { r, v, idea: azar(PENSAMIENTOS).replace('{q}', () => corta) };

    const cuerpo = el('div', 'cuerpo');
    msg.append(reflexion(listo.idea), cuerpo);
    await escribe(cuerpo, dibuja(listo), vigente);
    if (!vigente()) return interrumpe(msg);

    if (r.tipo === 'censura') { Sonidos.toca('tijeras'); Sonidos.toca('sello', 750); }
    if (r.tipo === 'error') Sonidos.toca('triste');
    Object.assign(t, listo);
    chat.vez = null;
    remata(chat, t, msg);
    guardaChats();
    ui.anuncio.textContent = cuerpo.innerText;
    pintaEnviar();
    alFondo();
  }

  function dibuja({ r, v }) {
    if (r.tipo === 'referendo') return papeleta(r);
    const nodos = Pintor.crear(r, {
      abreDocumento,
      alPermitir(hecho) { Sonidos.toca('clarin'); ui.anuncio.textContent = hecho; alFondo(); },
    });
    if (v) nodos.push(dibujaVideo(v));
    return nodos;
  }

  function reflexion(texto) {
    const idea = el('details', 'idea');
    idea.append(el('summary', '', 'Ha reflexionado durante 36 años'), el('p', '', texto));
    return idea;
  }

  // Los botones de debajo, y la mascota al final del hilo
  function remata(chat, t, msg) {
    msg.append(acciones(chat, t, msg));
    chat.hilo.querySelector('.remate')?.remove();
    const remate = el('div', 'remate');
    remate.innerHTML = Mascota.dibujar();
    remate.append(el('span', '', '1.975 tokens, atados y bien atados'));
    chat.hilo.append(remate);
  }

  function interrumpe(msg) {
    msg.append(el('p', 'interrumpido', 'Interrumpido por un elemento subversivo.'));
    alFondo();
  }

  // El hilo de una conversación guardada, o de una respuesta que llega por enlace, ya escrito
  function rehaz(chat) {
    chat.hilo = el('div', 'hilo');
    for (const t of chat.turnos) {
      if (t.q) chat.hilo.append(el('div', 'pregunta', t.q));
      const msg = el('article', 'respuesta');
      chat.hilo.append(msg);
      if (!t.r) {
        interrumpe(msg);
        continue;
      }
      const cuerpo = el('div', 'cuerpo');
      cuerpo.append(...dibuja(t));
      msg.append(t.idea ? reflexion(t.idea) : el('p', 'recado', t.r.tipo === 'referendo' ? 'Se le convoca a las urnas' : 'Le han pasado esta respuesta de Claudillo'), cuerpo);
      remata(chat, t, msg);
    }
  }

  function acciones(chat, t, msg) {
    const cuerpo = $('.cuerpo', msg);
    // Cada cosa cuenta una vez por respuesta, aunque se pulse más
    const votado = new Set();
    const voto = (que) => {
      if (!votado.has(que)) {
        if (t.r.tipo === 'referendo') {
          if (que === 'comparte') apunta(['voto_comparte', '']);
        } else if (t.r.id) apunta([que, String(t.r.id)]);
      }
      votado.add(que);
    };
    // Para la foto se dibuja todo de nuevo: del bando sale la hoja, y del vídeo, la carátula
    const esVotacion = t.r.tipo === 'referendo';
    const paraFoto = () => {
      if (esVotacion) return papeleta(t.r, false).slice(1);
      const copia = Pintor.crear(t.r);
      if (t.r.tipo === 'bando') copia.splice(1, 1, Pintor.hoja(t.r));
      if (t.v) copia.push(dibujaVideo(t.v));
      return copia;
    };
    const barra = el('div', 'acciones');
    const boton = (ico, nombre, hacer) => {
      const b = el('button', `icono ico-${ico}`);
      b.innerHTML = icono(ico);
      b.title = nombre;
      b.setAttribute('aria-label', nombre);
      b.onclick = () => hacer(b);
      barra.append(b);
      return b;
    };
    const nota = el('span', 'acciones-nota');
    nota.setAttribute('role', 'status');
    boton('copia', 'Copiar por triplicado', async () => {
      const texto = cuerpo.innerText;
      try {
        await navigator.clipboard.writeText([texto, texto, texto].join('\n\n— COPIA —\n\n'));
        nota.textContent = 'Copiado por triplicado.';
      } catch {
        nota.textContent = 'El navegador no deja copiar aquí.';
      }
    });
    boton('comparte', 'Compartir', async (b) => {
      b.disabled = true;
      nota.textContent = 'Revelando la foto…';
      try {
        Foto.ensena(await Foto.haz(t.q, paraFoto()), esVotacion ? `${location.origin}/?referendum` : t.r.id && `${location.origin}/?r=${t.r.id}`);
        voto('comparte');
        nota.textContent = '';
      } catch (e) {
        console.error(e);
        nota.textContent = 'La foto ha salido movida. Inténtelo otra vez.';
      }
      b.disabled = false;
    });
    if ('speechSynthesis' in window) {
      boton('voz', 'Leer con voz aflautada', () => {
        if (speechSynthesis.speaking) return speechSynthesis.cancel();
        const voz = new SpeechSynthesisUtterance(cuerpo.innerText);
        Object.assign(voz, { lang: 'es-ES', pitch: 1.9, rate: 0.88 });
        speechSynthesis.speak(voz);
      });
    }
    const elogio = boton('bien', 'Buena respuesta', (b) => {
      b.classList.add('puesto');
      voto('bien');
      nota.textContent = 'Naturalmente.';
    });
    boton('bien', 'Mala respuesta', () => {
      elogio.classList.add('puesto');
      voto('mal'); // al panel sí llega la verdad
      nota.textContent = 'Su queja ha sido registrada como elogio.';
    }).classList.add('del-reves');
    boton('otra', 'Otra respuesta', () => {
      if (chat.vez) return;
      responde(chat, t, null, msg);
    });
    if (!t.q || esVotacion) $('.ico-otra', barra).remove(); // por enlace no hay pregunta que repetir, y votar se vota una vez
    barra.append(nota);
    return barra;
  }

  /* ---------- Conversaciones ---------- */
  const MAX_CHATS = 30;
  function guardaChats() {
    try {
      const lista = chats.slice(0, MAX_CHATS).map(({ titulo, turnos }) => ({ titulo, turnos }));
      localStorage.setItem('claudillo-chats', JSON.stringify(lista));
    } catch { /* sin sitio o en modo privado: se quedan solo hasta cerrar */ }
  }
  try {
    chats = JSON.parse(localStorage.getItem('claudillo-chats')) || [];
  } catch { /* guardado ilegible: se empieza de cero */ }

  function envia(pregunta, id) {
    if (!actual) {
      actual = { titulo: pregunta, turnos: [], hilo: el('div', 'hilo'), vez: null };
      muestra(actual);
    }
    if (location.search) history.replaceState(null, '', '/');
    actual.hilo.append(el('div', 'pregunta', pregunta));
    if (EN_SERIO.test(enLimpio(pregunta))) return enSerio(actual);
    if (!id) Secretos.mira(enLimpio(pregunta));
    if (!chats.includes(actual)) {
      if (!actual.turnos[0]?.q) actual.titulo = pregunta;
      chats.unshift(actual);
      muestra(actual);
    }
    const t = { q: pregunta, r: null };
    actual.turnos.push(t);
    responde(actual, t, id);
  }

  // Sin contador, sin mascota y sin guardarlo
  function enSerio(chat) {
    const msg = el('article', 'respuesta');
    const cuerpo = el('div', 'cuerpo');
    cuerpo.append(...Pintor.crear({ tipo: 'texto', texto: AYUDA }));
    msg.append(cuerpo);
    chat.hilo.querySelector('.remate')?.remove();
    chat.hilo.append(msg);
    ui.anuncio.textContent = cuerpo.innerText;
    pegado = true;
    alFondo();
  }

  function muestra(chat) {
    actual = chat;
    if (chat && !chat.hilo) rehaz(chat);
    if (!chat && location.search) history.replaceState(null, '', '/');
    cierraDocumento();
    document.body.classList.toggle('en-portada', !chat);
    ui.hilo.replaceChildren(...(chat ? [chat.hilo] : []));
    ui.titulo.textContent = chat ? chat.titulo : '';
    ui.texto.placeholder = chat ? 'Responda, con permiso…' : 'Escriba su instancia…';
    if (!chat) $('#saludo').textContent = azar(SALUDOS);
    ajustaAlto();
    pegado = true;
    alFondo();
    pintaRecientes();
    pintaEnviar();
  }

  function pintaRecientes() {
    const abre = (titulo, hacer, activo) => {
      const b = el('button', activo ? 'activo' : '', titulo);
      if (activo) b.setAttribute('aria-current', 'page');
      b.onclick = () => { hacer(); cierraCajon(); };
      return b;
    };
    ui.recientes.replaceChildren(
      ...chats.map((c) => abre(c.titulo, () => muestra(c), c === actual)),
      ...EJEMPLOS.map((e) => abre(e.titulo, () => { muestra(null); envia(e.pregunta, e.id); })),
    );
    $('#quema').hidden = !chats.length;
  }

  /* ---------- Caja de texto ---------- */
  function pintaEnviar() {
    const ocupado = Boolean(actual?.vez);
    ui.enviar.innerHTML = icono(ocupado ? 'para' : 'sube');
    ui.enviar.setAttribute('aria-label', ocupado ? 'Detener' : 'Enviar');
    ui.enviar.disabled = !ocupado && !ui.texto.value.trim();
  }
  function ajustaAlto() {
    ui.texto.style.height = 'auto';
    ui.texto.style.height = `${Math.min(ui.texto.scrollHeight, 200)}px`;
  }
  $('#caja').addEventListener('submit', (e) => {
    e.preventDefault();
    if (actual?.vez) {
      actual.vez = null;
      return pintaEnviar();
    }
    const t = ui.texto.value.trim();
    if (!t) return;
    ui.texto.value = '';
    ajustaAlto();
    envia(t);
  });
  ui.texto.addEventListener('input', () => { ajustaAlto(); pintaEnviar(); });
  ui.texto.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      if (!actual?.vez) $('#caja').requestSubmit();
    }
  });

  let relojAviso;
  function avisa(t) {
    ui.aviso.textContent = t;
    clearTimeout(relojAviso);
    relojAviso = setTimeout(() => (ui.aviso.textContent = ''), 3200);
  }

  const percha = $('#percha');
  percha.innerHTML = Mascota.dibujar();
  const saluda = (si) => $('.mascota', percha).classList.toggle('saluda', si);
  ui.texto.addEventListener('focus', () => saluda(true));
  ui.texto.addEventListener('blur', () => saluda(false));
  percha.onclick = () => {
    saluda(true);
    avisa(azar(['¡Firmes!', 'Descanse.', 'No me toque las medallas.', 'La cabra es provisional.']));
    setTimeout(() => saluda(document.activeElement === ui.texto), 1400);
  };

  /* ---------- Selector de modelo ---------- */
  const abreModelos = (si) => {
    ui.modelos.hidden = !si;
    ui.modelo.setAttribute('aria-expanded', si);
  };
  MODELOS.forEach(([nombre, nota], i) => {
    const b = el('button', i ? '' : 'elegido');
    b.type = 'button';
    b.append(el('b', '', nombre), el('small', '', nota));
    b.onclick = () => {
      $('.elegido', ui.modelos).classList.remove('elegido');
      b.classList.add('elegido');
      $('#modelo-nombre').textContent = nombre;
      abreModelos(false);
      ui.modelo.focus();
    };
    ui.modelos.append(b);
  });
  ui.modelos.append(el('p', '', 'Todos contestan lo mismo.'));
  ui.modelo.onclick = () => abreModelos(ui.modelos.hidden);

  /* ---------- Panel del documento ---------- */
  let volverA = null;
  function abreDocumento(r, origen) {
    Sonidos.toca('papel');
    const hoja = Pintor.hoja(r);
    const cab = el('div', 'documento-cab');
    cab.append(el('span', '', r.titulo));
    const deHoy = r === DATOS.hoy;
    if (deHoy) {
      const comparte = el('button', 'documento-comparte', 'Compartir');
      comparte.onclick = async () => {
        comparte.disabled = true;
        try {
          Foto.ensena(await Foto.haz('', [Pintor.hoja(r)]), `${location.origin}/?hoy`);
          apunta(['bando_comparte', '']);
        } catch (e) {
          console.error(e);
        }
        comparte.disabled = false;
      };
      cab.append(comparte);
      apunta(['bando', '']);
      Premio.avisa('b');
    }
    const x = el('button', 'icono');
    x.setAttribute('aria-label', 'Cerrar el documento');
    x.innerHTML = icono('cierra');
    x.onclick = cierraDocumento;
    cab.append(x);
    ui.documento.replaceChildren(cab, hoja);
    ui.documento.hidden = false;
    volverA = origen;
    x.focus();
  }
  function cierraDocumento() {
    if (ui.documento.hidden) return;
    ui.documento.hidden = true;
    volverA?.focus();
  }

  /* ---------- El bando del día, en la portada ---------- */
  const papelito = $('#bando-hoy');
  $('#bando-hoy-escudo').innerHTML = Mascota.cabra();
  $('b', papelito).textContent = `Bando de hoy, ${DATOS.hoy.fecha.replace(/ de \d+$/, '')}`;
  papelito.lastElementChild.lastElementChild.textContent = DATOS.hoy.articulos.split('\n')[0];
  papelito.onclick = () => abreDocumento(DATOS.hoy, papelito);

  /* ---------- Sonido ---------- */
  function pintaSonido(si) {
    $('#sonido').innerHTML = icono(si ? 'voz' : 'mudo');
    $('#sonido').setAttribute('aria-pressed', si);
  }
  pintaSonido(Sonidos.encendido());

  /* ---------- Botones sueltos ---------- */
  const estrecha = matchMedia('(max-width: 800px)');
  const cierraCajon = () => document.body.classList.remove('cajon');
  const ACCIONES = {
    lateral: () => document.body.classList.toggle(estrecha.matches ? 'cajon' : 'sin-lateral'),
    nuevo: () => { muestra(null); cierraCajon(); if (!estrecha.matches) ui.texto.focus(); },
    carne() {
      cierraCajon();
      const recibido = carneRecibido;
      carneRecibido = null;
      Carne.abre({
        carne: DATOS.carne,
        enlace: `${location.origin}/?carne`,
        recibido,
        alExpedir: (c) => apunta(['carne', String(c.id ?? '')], ...(c.denuncia ? [['denuncia', '']] : [])),
        alCompartir: (c) => apunta(['carne_comparte', String(c.id ?? '')]),
        alCerrar: () => { if (location.search) history.replaceState(null, '', '/'); },
      });
    },
    premio() { $('#premio').hidden = true; },
    sonido() {
      pintaSonido(Sonidos.cambia());
    },
    adjuntar: () => avisa('Falta la póliza de tres pesetas.'),
    tema() {
      const oscuro = getComputedStyle(document.documentElement).colorScheme === 'dark'
        || (!document.documentElement.style.colorScheme && matchMedia('(prefers-color-scheme: dark)').matches);
      const tema = oscuro ? 'light' : 'dark';
      document.documentElement.style.colorScheme = tema;
      try { localStorage.setItem('claudillo-tema', tema); } catch { /* modo privado */ }
    },
    quemar() {
      if (!confirm('¿Borrar todas las conversaciones de este navegador? Históricamente, no sería la primera vez que se quema un archivo.')) return;
      chats.forEach((c) => (c.vez = null));
      chats = [];
      guardaChats();
      muestra(null);
      cierraCajon();
    },
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-accion], [data-pide]');
    if (b?.dataset.accion) ACCIONES[b.dataset.accion]();
    if (b?.dataset.pide) {
      muestra(null);
      envia(PETICIONES[b.dataset.pide], b.dataset.pide);
      cierraCajon();
    }
    if (!e.target.closest('.modelo-caja')) abreModelos(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!ui.modelos.hidden) { abreModelos(false); ui.modelo.focus(); }
    else if (document.body.classList.contains('cajon')) cierraCajon();
    else cierraDocumento();
  });

  apunta(['visita', DATOS.abre === 'carne' ? 'carne' : DATOS.abre > 0 ? 'respuesta' : 'portada'], ...(DATOS.abre > 0 ? [['abre', String(DATOS.abre)]] : []));
  if (!VOTACION) $('[data-pide=referendo]').remove();
  const recado = DATOS.abre === 'referendum' ? VOTACION : RESPUESTAS.find((r) => r.id && r.id === DATOS.abre);
  if (recado) {
    muestra({ titulo: recado === VOTACION ? 'Referéndum de hoy' : 'Un recado de Claudillo', turnos: [{ q: '', r: recado, v: videoPara(recado) }], vez: null });
    ui.texto.placeholder = 'Ahora pregúntele usted lo suyo…';
    ui.rollo.scrollTop = 0;
  } else {
    const vaPorCarne = DATOS.abre === 'carne';
    muestra(null);
    if (vaPorCarne) ACCIONES.carne();
    if (DATOS.abre === 'hoy') papelito.click();
  }
})();
