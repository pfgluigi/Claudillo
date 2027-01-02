/* Entrar, salir y borrar la cuenta. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  document.querySelectorAll('.cuenta-mascota').forEach((n) => (n.innerHTML = Mascota.dibujar(n.dataset.pose)));

  async function pide(dato) {
    let r;
    try {
      r = await fetch('/cuenta/api.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dato) });
    } catch {
      throw new Error('No hay línea con el registro. Mire su conexión y pruebe otra vez.');
    }
    const t = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(t.error || 'El registro no responde. Pruebe dentro de un rato.'), t);
    return t;
  }

  /* ---------- Dentro ---------- */
  if ($('#dentro')) {
    const nota = $('#nota'), duda = $('#duda');
    // Lo que pasó al entrar se cuenta aquí, ya recargada la página
    try { nota.textContent = sessionStorage.getItem('claudillo-dice') || ''; sessionStorage.removeItem('claudillo-dice'); } catch { /* modo privado */ }
    const hace = async (que) => {
      try {
        await pide({ que });
        if (que !== 'borra') Premio.borra(); // al salir, el álbum se queda solo en la cuenta
        location.replace('/cuenta/');
      } catch (e) {
        if (e.fuera) return location.replace('/cuenta/');
        nota.textContent = e.message;
      }
    };
    $('.cuenta-lista').onclick = (e) => {
      const que = e.target.closest('button')?.dataset.que;
      if (que === 'borra') duda.showModal();
      else if (que) hace(que);
    };
    $('#no-borra').onclick = () => duda.close();
    $('#si-borra').onclick = () => { duda.close(); hace('borra'); };
    return;
  }

  /* ---------- En la puerta ---------- */
  const puerta = $('#puerta');
  if (!puerta) return;
  const pasos = { enlace: $('#paso-enlace'), correo: $('#paso-correo'), codigo: $('#paso-codigo') };
  let pedido = null;
  function paso(cual) {
    Object.entries(pasos).forEach(([k, n]) => (n.hidden = k !== cual));
    $('.cuenta-fallo', pasos[cual]).textContent = '';
    (cual === 'codigo' ? $('#codigo') : cual === 'correo' ? $('#correo') : $('#soy-yo')).focus({ preventScroll: true });
  }
  async function intenta(cual, boton, hacer) {
    const fallo = $('.cuenta-fallo', pasos[cual]);
    fallo.textContent = '';
    boton.disabled = true;
    try {
      await hacer();
    } catch (e) {
      fallo.textContent = e.message;
    }
    boton.disabled = false;
  }
  function yaEstoy(r) {
    if (r.estado) Premio.guarda(r.estado);
    try { sessionStorage.setItem('claudillo-dice', r.dice || (r.nueva ? 'Cuenta abierta. Bienvenido a la lista.' : '')); } catch { /* modo privado */ }
    location.replace('/cuenta/');
  }
  const cartilla = () => Premio.album()?.cartilla ?? '';

  // El control de Cloudflare solo se carga aquí, y solo si está puesto en el panel
  const sitio = puerta.dataset.sitio;
  let prueba = '', robot = null;
  if (sitio) {
    window.claudilloRobot = () => { robot = turnstile.render('#robot', { sitekey: sitio, language: 'es', callback: (t) => (prueba = t), 'expired-callback': () => (prueba = '') }); };
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?onload=claudilloRobot&render=explicit';
    s.async = true;
    document.head.append(s);
  }

  pasos.correo.onsubmit = (e) => {
    e.preventDefault();
    intenta('correo', $('#manda'), async () => {
      const correo = $('#correo').value.trim();
      if (!$('#correo').checkValidity() || !correo) { $('#correo').focus(); throw new Error('Escriba su correo, con su arroba y todo.'); }
      if (!$('#conforme').checked) { $('#conforme').focus(); throw new Error('Falta marcar la casilla de la edad y la privacidad.'); }
      if (sitio && !prueba) throw new Error('Espere un momento, que estamos comprobando que no es usted un robot.');
      try {
        ({ pedido } = await pide({ que: 'pide', correo, conforme: true, web: $('#web').value, prueba }));
      } finally {
        prueba = '';
        if (robot !== null) turnstile.reset(robot);
      }
      $('#a-quien').textContent = correo;
      $('#codigo').value = '';
      paso('codigo');
    });
  };
  const entra = () => intenta('codigo', $('#entra'), async () => {
    const codigo = $('#codigo').value.replace(/\D/g, '');
    if (codigo.length !== 6) throw new Error('Son seis números.');
    yaEstoy(await pide({ que: 'codigo', pedido, codigo, cartilla: cartilla() }));
  });
  pasos.codigo.onsubmit = (e) => { e.preventDefault(); entra(); };
  $('#codigo').oninput = (e) => { if (e.target.value.replace(/\D/g, '').length === 6 && !$('#entra').disabled) entra(); };
  $('#otro-correo').onclick = () => paso('correo');

  // Desde el enlace del correo. Se pide un toque, porque hay programas que abren los enlaces solos
  const enlace = new URLSearchParams(location.search).get('entra');
  if (enlace) {
    history.replaceState(null, '', '/cuenta/');
    paso('enlace');
    $('#soy-yo').onclick = (e) => intenta('enlace', e.currentTarget, async () => {
      try {
        yaEstoy(await pide({ que: 'enlace', enlace, cartilla: cartilla() }));
      } catch (x) {
        paso('correo');
        $('.cuenta-fallo', pasos.correo).textContent = x.message;
      }
    });
  }
})();
