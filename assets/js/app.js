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

  // Elige el vídeo que acompaña a un texto y devuelve cómo dibujarlo, o nada.
  // Sin vídeos en la lista, hace sus veces un noticiario animado
  function videoPara(r) {
    if (r.tipo !== 'texto' || r.video === 'nunca') return null;
    const elSuyo = DATOS.videos.find((v) => v.id === r.video);
    if (elSuyo) return () => Nodo.video(elSuyo);
    if (!siempreConVideo(r) && (!HAY_VIDEOS || Math.random() * 100 >= DATOS.probVideo)) return null;
    if (HAY_VIDEOS) {
      const v = sacaVideo();
      return () => Nodo.video(v);
    }
    if (!RESPUESTAS.some(deTipo('nodo'))) return null;
    const n = sacaNoticiario();
    return () => Nodo.crear(n);
  }

  /* ---------- Escritura palabra a palabra ---------- */
  async function escribe(destino, nodos, vigente) {
    for (const nodo of nodos) {
      const caminante = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT);
      const textos = [];
      const interactivo = nodo.matches('figure, button, .permiso, .luto, .censura-pie');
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
  async function responde(chat, pregunta, id) {
    const turno = {};
    chat.turno = turno;
    const vigente = () => chat.turno === turno;
    pintaEnviar();

    const r = sacaRespuesta(BUSCA[id]);
    $('.remate', chat.hilo)?.remove();
    const msg = el('article', 'respuesta');
    const estado = el('div', 'pensando');
    estado.innerHTML = `${Mascota.dibujar('marcha')}<span class="pensando-frase"></span><span class="pensando-cuenta"></span>`;
    msg.append(estado);
    chat.hilo.append(msg);
    pegado = true;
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

    const idea = el('details', 'idea');
    idea.append(el('summary', '', 'Ha reflexionado durante 36 años'));
    const corta = pregunta.length > 90 ? `${pregunta.slice(0, 90)}…` : pregunta;
    idea.append(el('p', '', azar(PENSAMIENTOS).replace('{q}', () => corta)));
    const cuerpo = el('div', 'cuerpo');
    msg.append(idea, cuerpo);

    const nodos = Pintor.crear(r, {
      abreDocumento,
      alPermitir(hecho) { ui.anuncio.textContent = hecho; alFondo(); },
    });
    const video = videoPara(r);
    if (video) nodos.push(video());
    await escribe(cuerpo, nodos, vigente);
    if (!vigente()) return interrumpe(msg);

    // Para la foto se dibuja todo de nuevo: del bando sale la hoja, y del vídeo, la carátula
    const paraFoto = () => {
      const copia = Pintor.crear(r);
      if (r.tipo === 'bando') copia.splice(1, 1, Pintor.hoja(r));
      if (video) copia.push(video());
      return copia;
    };
    msg.append(acciones(chat, cuerpo, pregunta, msg, paraFoto));
    const remate = el('div', 'remate');
    remate.innerHTML = Mascota.dibujar();
    remate.append(el('span', '', '1.975 tokens, atados y bien atados'));
    chat.hilo.append(remate);
    chat.turno = null;
    ui.anuncio.textContent = cuerpo.innerText;
    pintaEnviar();
    alFondo();
  }

  function interrumpe(msg) {
    msg.append(el('p', 'interrumpido', 'Interrumpido por un elemento subversivo.'));
    alFondo();
  }

  function acciones(chat, cuerpo, pregunta, msg, paraFoto) {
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
      const t = cuerpo.innerText;
      try {
        await navigator.clipboard.writeText([t, t, t].join('\n\n— COPIA —\n\n'));
        nota.textContent = 'Copiado por triplicado.';
      } catch {
        nota.textContent = 'El navegador no deja copiar aquí.';
      }
    });
    boton('comparte', 'Compartir como imagen', async (b) => {
      b.disabled = true;
      nota.textContent = 'Revelando la foto…';
      try {
        Foto.ensena(await Foto.haz(pregunta, paraFoto()));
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
      nota.textContent = 'Naturalmente.';
    });
    boton('bien', 'Mala respuesta', () => {
      elogio.classList.add('puesto');
      nota.textContent = 'Su queja ha sido registrada como elogio.';
    }).classList.add('del-reves');
    boton('otra', 'Otra respuesta', () => {
      if (chat.turno) return;
      msg.remove();
      responde(chat, pregunta);
    });
    barra.append(nota);
    return barra;
  }

  /* ---------- Conversaciones ---------- */
  function envia(pregunta, id) {
    if (!actual) {
      actual = { titulo: pregunta, hilo: el('div', 'hilo'), turno: null };
      chats.unshift(actual);
      muestra(actual);
    }
    actual.hilo.append(el('div', 'pregunta', pregunta));
    responde(actual, pregunta, id);
  }

  function muestra(chat) {
    actual = chat;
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
  }

  /* ---------- Caja de texto ---------- */
  function pintaEnviar() {
    const ocupado = Boolean(actual?.turno);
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
    if (actual?.turno) {
      actual.turno = null;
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
      if (!actual?.turno) $('#caja').requestSubmit();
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
    avisa(azar(['¡Firmes!', 'Descanse.', 'No me toque las medallas.', 'La gallina es provisional.']));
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
    const hoja = Pintor.hoja(r);
    const cab = el('div', 'documento-cab');
    cab.append(el('span', '', r.titulo));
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

  /* ---------- Botones sueltos ---------- */
  const estrecha = matchMedia('(max-width: 800px)');
  const cierraCajon = () => document.body.classList.remove('cajon');
  const ACCIONES = {
    lateral: () => document.body.classList.toggle(estrecha.matches ? 'cajon' : 'sin-lateral'),
    nuevo: () => { muestra(null); cierraCajon(); if (!estrecha.matches) ui.texto.focus(); },
    adjuntar: () => avisa('Falta la póliza de tres pesetas.'),
    tema() {
      const oscuro = getComputedStyle(document.documentElement).colorScheme === 'dark'
        || (!document.documentElement.style.colorScheme && matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.style.colorScheme = oscuro ? 'light' : 'dark';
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

  muestra(null);
})();
