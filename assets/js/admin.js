/* Mejoras del panel. Sin JavaScript todo funciona igual, salvo la vista previa. */
(() => {
  document.querySelectorAll('[data-mascota]').forEach((n) => (n.innerHTML = Mascota.dibujar(n.dataset.mascota)));

  document.querySelectorAll('[data-confirma]').forEach((f) => {
    f.addEventListener('submit', (e) => { if (!confirm(f.dataset.confirma)) e.preventDefault(); });
  });
  document.querySelectorAll('[data-envia]').forEach((s) => s.addEventListener('change', () => s.form.submit()));
  document.querySelectorAll('[data-muestra]').forEach((r) => {
    r.addEventListener('input', () => (document.getElementById(r.dataset.muestra).textContent = r.value));
  });

  // Encender y apagar sin recargar; si algo falla, se envía el formulario de siempre
  document.querySelectorAll('.interruptor').forEach((b) => {
    b.form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const datos = new FormData(b.form);
      datos.set('valor', b.value);
      b.disabled = true;
      try {
        const res = await fetch('/admin/', { method: 'POST', body: datos, redirect: 'manual' });
        if (res.type !== 'opaqueredirect') throw new Error('respuesta inesperada');
        const encendida = b.value === '1';
        b.value = encendida ? '0' : '1';
        b.setAttribute('aria-checked', encendida);
        b.closest('li').classList.toggle('apagada', !encendida);
      } catch {
        location.reload();
      }
      b.disabled = false;
      b.focus();
    });
  });

  document.querySelectorAll('.probar').forEach((b) => {
    b.onclick = () => {
      const li = b.closest('li');
      const abierto = li.querySelector('.video');
      b.textContent = abierto ? 'Probar' : 'Cerrar';
      if (abierto) abierto.remove();
      else li.append(Nodo.video(JSON.parse(b.dataset.video)));
    };
  });

  /* ---------- Editor con vista previa ---------- */
  const editor = document.getElementById('editor');
  if (!editor) return;
  const previa = document.getElementById('previa');
  const pinta = () => {
    const r = Object.fromEntries([...new FormData(editor)].map(([k, v]) => [k, v.replace(/\r\n/g, '\n')]));
    const nodos = Pintor.crear(r, {});
    if (r.tipo === 'bando') nodos.push(Pintor.hoja(r));
    if (r.video && r.video !== 'azar' && r.video !== 'nunca') {
      const titulo = r.video === 'siempre' ? 'Aquí, un vídeo al azar' : editor.elements.video.selectedOptions[0].text;
      nodos.push(Nodo.video({ titulo, embed: 'about:blank' }));
    }
    previa.replaceChildren(...nodos);
  };
  let cambiado = false;
  let reloj;
  editor.addEventListener('input', () => {
    cambiado = true;
    clearTimeout(reloj);
    reloj = setTimeout(pinta, 150);
  });
  editor.addEventListener('submit', () => (cambiado = false));
  addEventListener('beforeunload', (e) => { if (cambiado) e.preventDefault(); });
  pinta();
})();
