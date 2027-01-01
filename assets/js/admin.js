/* Mejoras del panel. Sin JavaScript todo funciona igual, salvo la vista previa. */
(() => {
  document.querySelectorAll('[data-mascota]').forEach((n) => (n.innerHTML = Mascota.dibujar(n.dataset.mascota)));

  // En el móvil las secciones no caben: que se vea la actual
  const seccion = document.querySelector('.cabecera nav [aria-current]');
  if (seccion) seccion.parentElement.scrollLeft = seccion.offsetLeft - 40;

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

  document.querySelectorAll('.probar[data-video]').forEach((b) => {
    b.onclick = () => {
      const li = b.closest('li');
      const abierto = li.querySelector('.video');
      b.textContent = abierto ? 'Probar' : 'Cerrar';
      if (abierto) abierto.remove();
      else li.append(Nodo.video(JSON.parse(b.dataset.video)));
    };
  });

  // Desde este navegador se administra: sus visitas al chat no cuentan en las estadísticas
  if (document.body.classList.contains('dentro')) {
    try { localStorage.setItem('claudillo-jefe', '1'); } catch { /* modo privado */ }
  }

  /* ---------- Gráfico de preguntas por día ---------- */
  const lienzo = document.getElementById('lienzo');
  if (lienzo) {
    const globo = document.getElementById('globo');
    const suelta = () => {
      globo.hidden = true;
      lienzo.querySelector('.mirado')?.classList.remove('mirado');
    };
    lienzo.addEventListener('pointermove', (e) => {
      const dia = e.target.closest('.dia');
      if (!dia) return;
      suelta();
      dia.classList.add('mirado');
      globo.querySelector('b').textContent = dia.dataset.valor;
      globo.querySelector('span').textContent = dia.dataset.dia;
      globo.hidden = false;
      const x = dia.offsetLeft + dia.offsetWidth / 2 - globo.offsetWidth / 2;
      globo.style.left = `${Math.max(0, Math.min(x, lienzo.clientWidth - globo.offsetWidth))}px`;
    });
    lienzo.addEventListener('pointerleave', suelta);
  }

  /* ---------- Bandos ---------- */
  document.querySelectorAll('[data-bando]').forEach((n) => n.append(Pintor.hoja(JSON.parse(n.dataset.bando))));
  const bandoEditor = document.getElementById('bando-editor');
  if (bandoEditor) {
    const pintaBando = () => document.getElementById('previa-bando').replaceChildren(Pintor.hoja(Object.fromEntries(new FormData(bandoEditor))));
    bandoEditor.addEventListener('input', pintaBando);
    pintaBando();
  }
  // Google tarda unos segundos: que se vea que está en ello y no se pulse dos veces
  document.querySelectorAll('form').forEach((f) => f.addEventListener('submit', (e) => {
    const b = e.submitter;
    if (b?.dataset.seguro && !confirm(b.dataset.seguro)) return e.preventDefault();
    if (b?.dataset.espera) {
      setTimeout(() => {
        b.textContent = b.dataset.espera;
        f.querySelectorAll('button').forEach((x) => (x.disabled = true));
      });
    }
  }));

  /* ---------- Guionista: cada propuesta, como se verá ---------- */
  document.querySelectorAll('.propuestas li').forEach((li) => {
    const texto = li.querySelector('textarea');
    if (!texto) return; // los referendos no llevan vista previa
    const pintaTexto = () => li.querySelector('.cuerpo').replaceChildren(...Pintor.crear({ tipo: 'texto', texto: texto.value }));
    texto.addEventListener('input', pintaTexto);
    pintaTexto();
  });

  /* ---------- Vista previa del carné ---------- */
  const previaCarne = document.getElementById('previa-carne');
  if (previaCarne) {
    const form = document.getElementById('carne-cargo') || document.getElementById('carne-textos');
    const pintaCarne = () => {
      const f = Object.fromEntries(new FormData(form));
      const textos = previaCarne.dataset.textos ? JSON.parse(previaCarne.dataset.textos)
        : { titulo: f.carne_titulo, lema: f.carne_lema, caduca: f.carne_caduca, sello: f.carne_sello };
      const cargo = previaCarne.dataset.cargo ? JSON.parse(previaCarne.dataset.cargo)
        : { cargo: f.cargo || 'Cargo', frase: f.frase, rasgo: f.rasgo || 'pantano' };
      previaCarne.replaceChildren(Carne.tarjeta({ nombre: 'Su nombre aquí', ...cargo }, textos));
    };
    form.addEventListener('input', pintaCarne);
    pintaCarne();
  }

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
