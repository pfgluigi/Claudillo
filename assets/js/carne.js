/* El carné de adhesión: un nombre, tres preguntas y un cargo. Todo pasa en el navegador;
   el nombre no se guarda ni se envía. Todo lo demás se gestiona en /admin, sección Carné. */
const Carne = (() => {
  // Los mismos que en app/carne.php. Cada respuesta del examen suma un punto a uno
  const RASGOS = ['pantano', 'siesta', 'cuñado', 'tomate', 'tijeras', 'gallina', 'cabra'];

  const el = (tag, clase, texto) => {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  };
  const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];

  // Un número fijo para cada nombre: a la misma persona le toca siempre la misma cara
  const semillaDe = (nombre) => [...nombre.toLowerCase()].reduce((s, c) => (s * 31 + c.codePointAt(0)) >>> 0, 7);

  function cargoPara(rasgo, cargos) {
    const suyos = cargos.filter((c) => c.rasgo === rasgo || !c.rasgo);
    return azar(suyos.length ? suyos : cargos) || { cargo: 'Español de a pie', frase: 'Sin cargo, pero con muchas ganas.' };
  }

  /* El carné de una denuncia viaja tras la almohadilla del enlace, que el navegador no manda al servidor.
     Solo van los dos nombres; el cargo es un número, para que nadie se invente textos. */
  function codifica({ nombre, denuncia, id, rasgo }) {
    const bytes = new TextEncoder().encode(JSON.stringify([nombre, denuncia, String(id ?? ''), rasgo]));
    return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function descifra(almohadilla) {
    try {
      const bytes = Uint8Array.from(atob(almohadilla.replace(/^#/, '').replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
      const [nombre, denuncia, id, rasgo] = JSON.parse(new TextDecoder().decode(bytes));
      const vale = (t) => typeof t === 'string' && t.trim() && t.length <= 40;
      return vale(nombre) && vale(denuncia) && RASGOS.includes(rasgo) ? { nombre, denuncia, id: String(id), rasgo } : null;
    } catch {
      return null;
    }
  }

  /** El carné, como elemento de la página. */
  function tarjeta({ nombre, rasgo, cargo, frase, denuncia }, textos) {
    const semilla = semillaDe(nombre);
    const c = el('div', 'carne');
    const cab = el('div', 'carne-cab');
    cab.innerHTML = Mascota.cabra();
    const titulo = el('div');
    titulo.append(el('strong', '', textos.titulo), el('span', '', textos.lema));
    cab.append(titulo);

    const foto = el('div', 'carne-foto');
    foto.style.backgroundColor = ['#CFE0E3', '#E9DBBE', '#D3DEC4', '#E8D0C8'][semilla % 4];
    foto.innerHTML = Mascota.retrato(rasgo, semilla);
    foto.append(el('i', 'carne-grapa'));

    const datos = el('div', 'carne-datos');
    const campo = (nombreCampo, valor, clase = '') => {
      const d = el('div', `carne-campo ${clase}`);
      d.append(el('span', '', nombreCampo), el('b', '', valor));
      datos.append(d);
    };
    campo('Nombre', nombre, nombre.length > 22 ? 'largo' : '');
    campo('Cargo', cargo, 'cargo');
    campo('Afiliado', `N.º ${String((semilla % 1974) + 1).replace(/^(\d)(\d{3})$/, '$1.$2')} de 1.975`, 'medio');
    if (denuncia) campo('Denuncia', denuncia, 'medio');
    else campo('Caduca', textos.caduca, 'medio');

    const pie = el('div', 'carne-pie');
    pie.append(el('p', '', frase), el('span', 'sello', textos.sello));
    c.append(cab, foto, datos, pie);
    return c;
  }

  /** Abre la ventanilla. alExpedir y alCompartir reciben el cargo; alCerrar se llama siempre al final. */
  function abre({ carne: { cargos, preguntas, cuantas, textos }, enlace, recibido, alExpedir, alCompartir, alCerrar }) {
    const ventana = el('dialog', 'ventanilla');
    ventana.setAttribute('aria-labelledby', 'ventanilla-titulo');
    const cerrar = el('button', 'icono ventanilla-cierra');
    cerrar.type = 'button';
    cerrar.setAttribute('aria-label', 'Cerrar');
    cerrar.innerHTML = '<svg viewBox="0 0 20 20"><use href="#i-cierra"/></svg>';
    cerrar.onclick = () => ventana.close();
    const paso = el('div', 'ventanilla-paso');
    ventana.append(cerrar, paso);
    ventana.onclose = () => { ventana.remove(); alCerrar?.(); };

    let nombre = '';
    let denuncia = null; // quién denuncia, si el carné es para otra persona
    const cabecera = (arriba, titulo) => {
      const h = el('h2', '', titulo);
      h.id = 'ventanilla-titulo';
      h.tabIndex = -1;
      return [el('p', 'ventanilla-arriba', arriba), h];
    };

    function pideNombre() {
      denuncia = null;
      const f = el('form', '');
      const campo = el('input', '');
      Object.assign(campo, { name: 'nombre', maxLength: 40, required: true, autocomplete: 'off', placeholder: 'Nombre y, si se atreve, apellidos' });
      campo.setAttribute('aria-label', 'Su nombre');
      campo.value = nombre;
      const seguir = el('button', 'ventanilla-boton', 'Pasar al examen');
      f.append(campo, seguir, el('p', 'ventanilla-nota', 'El nombre no se guarda ni sale de su navegador.'));
      f.onsubmit = (e) => {
        e.preventDefault();
        nombre = campo.value.trim().replace(/\s+/g, ' ');
        if (!nombre) {
          campo.value = '';
          return campo.reportValidity();
        }
        examina();
      };
      const otro = el('button', 'ventanilla-otro', 'Mejor denuncio a otra persona');
      otro.type = 'button';
      otro.onclick = pideDenuncia;
      paso.replaceChildren(...cabecera('Ventanilla 4. Milagrosamente abierta.', '¿A nombre de quién?'), f, otro);
      campo.focus();
    }

    function pideDenuncia() {
      const f = el('form', 'ventanilla-denuncia');
      const caja = (etiqueta, nombreCampo, ayuda, obligatorio) => {
        const l = el('label', '', etiqueta);
        const i = el('input', '');
        Object.assign(i, { name: nombreCampo, maxLength: 40, required: obligatorio, autocomplete: 'off', placeholder: ayuda });
        l.append(i);
        f.append(l);
        return i;
      };
      const quien = caja('Denunciado', 'denunciado', 'Su cuñado, por ejemplo', true);
      const firma = caja('¿Quién lo denuncia?', 'denunciante', 'Un ciudadano ejemplar', false);
      f.append(el('button', 'ventanilla-boton', 'Presentar pruebas'), el('p', 'ventanilla-nota', 'Los nombres solo van en el enlace que usted mande. A nosotros no nos llegan.'));
      f.onsubmit = (e) => {
        e.preventDefault();
        nombre = quien.value.trim().replace(/\s+/g, ' ');
        if (!nombre) {
          quien.value = '';
          return quien.reportValidity();
        }
        denuncia = firma.value.trim().replace(/\s+/g, ' ') || 'Un ciudadano ejemplar';
        examina();
      };
      paso.replaceChildren(...cabecera('Ventanilla 5. Denuncias, con discreción relativa.', '¿A quién denunciamos?'), f);
      quien.focus();
    }

    function examina() {
      const examen = [...preguntas].sort(() => Math.random() - 0.5).slice(0, cuantas);
      const puntos = {};
      const pregunta = (i) => {
        if (i === examen.length) return expide(puntos);
        const { texto, opciones: respuestas } = examen[i];
        const opciones = el('div', 'ventanilla-opciones');
        respuestas.forEach(([t, rasgo]) => {
          const b = el('button', '', t);
          b.type = 'button';
          b.onclick = () => {
            puntos[rasgo] = (puntos[rasgo] || 0) + 1;
            pregunta(i + 1);
          };
          opciones.append(b);
        });
        const partes = cabecera(`Pregunta ${i + 1} de ${examen.length}${denuncia ? `. Conteste como lo haría ${nombre}` : ''}`, texto);
        paso.replaceChildren(...partes, opciones);
        partes[1].focus();
      };
      pregunta(0);
    }

    function expide(puntos) {
      const mejor = Math.max(...Object.values(puntos));
      // Sin preguntas no hay puntos, y decide el azar
      const rasgo = azar(Object.keys(puntos).filter((r) => puntos[r] === mejor)) || azar(RASGOS);
      const datos = { ...cargoPara(rasgo, cargos), nombre, rasgo, denuncia };
      alExpedir?.(datos);
      ensena(datos, ...(denuncia ? ['Denuncia admitida a trámite', 'Ya puede enviársela.'] : ['Expediente resuelto', textos.entrega]));
    }

    function ensena(datos, arriba, titulo) {
      Sonidos.toca('sello', 600);
      const partes = cabecera(arriba, titulo);
      const marco = el('div', 'ventanilla-carne');
      marco.append(tarjeta(datos, textos));
      const botones = el('div', 'revelado-botones');
      const aviso = el('p', 'revelado-aviso');
      aviso.setAttribute('role', 'status');
      const boton = (t, hacer) => {
        const b = el('button', '', t);
        b.type = 'button';
        b.onclick = () => hacer(b);
        botones.append(b);
      };
      if (datos.denuncia && !recibido) {
        const url = `${enlace}#${codifica(datos)}`;
        boton('Enviárselo', async () => {
          alCompartir?.(datos);
          try {
            if (navigator.share) await navigator.share({ text: `${datos.nombre}, le han denunciado. Aquí tiene su carné:`, url });
            else {
              await navigator.clipboard.writeText(url);
              aviso.textContent = 'Enlace copiado. Péguelo donde más duela.';
            }
            Premio.avisa('c');
          } catch (e) {
            if (e.name !== 'AbortError') aviso.textContent = url;
          }
        });
      }
      boton(datos.denuncia && !recibido ? 'Como imagen' : 'Compartir', async (b) => {
        b.disabled = true;
        try {
          Foto.ensena(await Foto.haz('', [tarjeta(datos, textos)]), enlace);
          alCompartir?.(datos);
        } catch (e) {
          console.error(e);
          aviso.textContent = 'La foto ha salido movida. Inténtelo otra vez.';
        }
        b.disabled = false;
      });
      if (recibido) {
        boton('Recurrir y examinarme yo', () => {
          recibido = null;
          pideNombre();
        });
        boton('Denunciar a otro', () => {
          recibido = null;
          pideDenuncia();
        });
      } else {
        boton(datos.denuncia ? 'Repetir' : 'Recurrir el resultado', examina);
        if (!datos.denuncia) boton('Denunciar a alguien', pideDenuncia);
      }
      paso.replaceChildren(...partes, marco, botones, aviso);
      partes[1].focus();
    }

    document.body.append(ventana);
    ventana.showModal();
    if (recibido) {
      nombre = recibido.nombre;
      const suyo = cargos.find((c) => String(c.id) === recibido.id) || cargoPara(recibido.rasgo, cargos);
      ensena({ ...suyo, ...recibido }, `Notificación oficial para ${recibido.nombre}`, 'Le han denunciado.');
    } else {
      pideNombre();
    }
  }

  return { abre, tarjeta, descifra, RASGOS };
})();
