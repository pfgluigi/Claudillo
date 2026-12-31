/* El carné de adhesión: un nombre, tres preguntas y un cargo. Todo pasa en el navegador;
   el nombre no se guarda ni se envía. Todo lo demás se gestiona en /admin, sección Carné. */
const Carne = (() => {
  // Los mismos que en app/carne.php. Cada respuesta del examen suma un punto a uno
  const RASGOS = ['pantano', 'siesta', 'cuñado', 'tomate', 'tijeras', 'gallina'];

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

  /** El carné, como elemento de la página. */
  function tarjeta({ nombre, rasgo, cargo, frase }, textos) {
    const semilla = semillaDe(nombre);
    const c = el('div', 'carne');
    const cab = el('div', 'carne-cab');
    cab.innerHTML = Mascota.gallina();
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
    campo('Caduca', textos.caduca, 'medio');

    const pie = el('div', 'carne-pie');
    pie.append(el('p', '', frase), el('span', 'sello', textos.sello));
    c.append(cab, foto, datos, pie);
    return c;
  }

  /** Abre la ventanilla. alExpedir y alCompartir reciben el cargo; alCerrar se llama siempre al final. */
  function abre({ carne: { cargos, preguntas, cuantas, textos }, enlace, alExpedir, alCompartir, alCerrar }) {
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
    const cabecera = (arriba, titulo) => {
      const h = el('h2', '', titulo);
      h.id = 'ventanilla-titulo';
      h.tabIndex = -1;
      return [el('p', 'ventanilla-arriba', arriba), h];
    };

    function pideNombre() {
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
      paso.replaceChildren(...cabecera('Ventanilla 4. Milagrosamente abierta.', '¿A nombre de quién?'), f);
      campo.focus();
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
        const partes = cabecera(`Pregunta ${i + 1} de ${examen.length}`, texto);
        paso.replaceChildren(...partes, opciones);
        partes[1].focus();
      };
      pregunta(0);
    }

    function expide(puntos) {
      const mejor = Math.max(...Object.values(puntos));
      // Sin preguntas no hay puntos, y decide el azar
      const rasgo = azar(Object.keys(puntos).filter((r) => puntos[r] === mejor)) || azar(RASGOS);
      const datos = { ...cargoPara(rasgo, cargos), nombre, rasgo };
      alExpedir?.(datos);
      const partes = cabecera('Expediente resuelto', textos.entrega);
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
      boton('Compartir', async (b) => {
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
      boton('Recurrir el resultado', examina);
      paso.replaceChildren(...partes, marco, botones, aviso);
      partes[1].focus();
    }

    document.body.append(ventana);
    ventana.showModal();
    pideNombre();
  }

  return { abre, tarjeta, RASGOS };
})();
