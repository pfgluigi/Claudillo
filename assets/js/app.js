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

  const SALUDOS = [
    '¿Qué quiere que le prohíba hoy?',
    '¿Qué inauguramos hoy?',
    'Pregunte lo que quiera. Total…',
  ];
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

  /* ---------- Bolsa de respuestas: no repite hasta gastarlas todas ---------- */
  let bolsa = [];
  let ultima = null;
  function sacaRespuesta(id) {
    if (id) return (ultima = RESPUESTAS.find((r) => r.id === id));
    if (!bolsa.length) {
      bolsa = [...RESPUESTAS];
      for (let i = bolsa.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [bolsa[i], bolsa[j]] = [bolsa[j], bolsa[i]];
      }
    }
    const i = bolsa.findLastIndex((r) => r !== ultima);
    return (ultima = bolsa.splice(i < 0 ? 0 : i, 1)[0]);
  }

  /* ---------- Construcción de las respuestas ---------- */
  // **negrita** y *cursiva*, siempre a través de nodos de texto
  function conFormato(nodo, texto) {
    for (const trozo of texto.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/)) {
      if (trozo.startsWith('**')) nodo.append(el('strong', '', trozo.slice(2, -2)));
      else if (trozo.startsWith('*')) nodo.append(el('em', '', trozo.slice(1, -1)));
      else nodo.append(trozo);
    }
    return nodo;
  }

  function bloque(b) {
    if (b.p) return conFormato(el('p'), b.p);
    if (b.ol || b.ul) {
      const lista = el(b.ol ? 'ol' : 'ul');
      (b.ol || b.ul).forEach((t) => lista.append(conFormato(el('li'), t)));
      return lista;
    }
    if (b.tabla) {
      const marco = el('div', 'tabla');
      const tabla = el('table');
      b.tabla.forEach((fila, i) => {
        const tr = el('tr');
        fila.forEach((c, j) => tr.append(conFormato(el(i === 0 || j === 0 ? 'th' : 'td'), c)));
        tabla.append(tr);
      });
      marco.append(tabla);
      return marco;
    }
    const pre = el('pre');
    pre.dataset.lenguaje = b.lenguaje;
    pre.append(el('code', '', b.codigo));
    return pre;
  }

  const PINTORES = {
    texto: (r) => r.bloques.map(bloque),
    nodo: (r) => [bloque({ p: r.intro }), Nodo.crear(r)],
    bando(r) {
      const boton = el('button', 'adjunto');
      boton.innerHTML = `<span class="adjunto-hoja">${Mascota.gallina()}</span><span><b></b><small></small></span>`;
      $('b', boton).textContent = r.titulo;
      $('small', boton).textContent = r.subtitulo;
      boton.onclick = () => abreDocumento(r, boton);
      return [bloque({ p: r.intro }), boton];
    },
    permiso(r) {
      const caja = el('div', 'permiso');
      const frase = el('p', 'permiso-frase');
      frase.append('Claudillo quiere ', el('strong', '', r.accion));
      const botones = el('div', 'permiso-botones');
      const fin = () => {
        botones.remove();
        caja.classList.add('hecho');
        caja.append(el('p', 'permiso-hecho', r.hecho));
        ui.anuncio.textContent = r.hecho;
        alFondo();
      };
      ['Permitir', 'Permitir con entusiasmo'].forEach((t) => {
        const b = el('button', '', t);
        b.onclick = fin;
        botones.append(b);
      });
      const no = el('button', '', 'Denegar');
      no.disabled = true;
      botones.append(no, el('small', '', 'Denegar estará disponible a partir de 1978'));
      caja.append(frase, el('code', '', r.detalle), botones);
      return [bloque({ p: r.intro }), caja];
    },
    censura(r) {
      const p = el('p');
      r.texto.split(/(\[[^\]]+\])/).forEach((t) => {
        if (!t.startsWith('[')) return p.append(t);
        // El texto tachado no se escribe en el DOM: censura de verdad
        const barra = el('span', 'tachon');
        barra.style.width = `${(t.length - 2) * 0.46}em`;
        barra.setAttribute('role', 'img');
        barra.setAttribute('aria-label', 'censurado');
        p.append(barra);
      });
      const nota = el('div', 'censura-pie');
      nota.append(el('span', 'sello', 'Censurado'), el('small', '', r.nota));
      return [p, nota];
    },
    error(r) {
      const caja = el('div', 'luto');
      caja.innerHTML = `<div class="luto-tele">${Mascota.dibujar('llora')}</div>`;
      const txt = el('div');
      txt.append(el('h3', '', r.titulo), el('p', '', r.texto));
      caja.append(txt);
      return [caja];
    },
  };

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

    const r = sacaRespuesta(id);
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
    let frase = azar(FRASES_PENSANDO);
    let cambio = inicio;
    for (;;) {
      const ahora = performance.now();
      const pasado = Math.min(1, (ahora - inicio) / dura);
      if (ahora - cambio > 1900) {
        frase = azar(FRASES_PENSANDO.filter((f) => f !== frase));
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

    await escribe(cuerpo, PINTORES[r.tipo](r), vigente);
    if (!vigente()) return interrumpe(msg);

    msg.append(acciones(chat, cuerpo, pregunta, msg));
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

  function acciones(chat, cuerpo, pregunta, msg) {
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
    const hoja = el('div', 'hoja');
    hoja.innerHTML = Mascota.gallina();
    hoja.append(el('p', 'hoja-lema', 'Una, grande y en la nube'), el('h2', '', r.titulo), el('p', 'hoja-hago', 'Hago saber:'));
    const lista = el('ol');
    r.articulos.forEach((a) => lista.append(el('li', '', a)));
    hoja.append(lista, el('p', 'hoja-cierre', r.cierre), el('span', 'sello', 'Conforme. Yo.'));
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
