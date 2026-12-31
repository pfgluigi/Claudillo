/* El carné de adhesión: un nombre, tres preguntas y un cargo. Todo pasa en el navegador;
   el nombre no se guarda ni se envía. Los cargos llegan de la base de datos (Frases, en /admin). */
const Carne = (() => {
  const PREGUNTAS_POR_EXAMEN = 3;

  // Cada respuesta suma un punto a un rasgo, y el rasgo que gana decide el cargo y el retrato
  const PREGUNTAS = [
    ['¿La tortilla, con cebolla?', ['Con cebolla', 'cuñado'], ['Sin cebolla', 'tomate'], ['Como diga usted', 'gallina']],
    ['¿Ha tenido alguna vez una idea propia?', ['Sí, una', 'tomate'], ['Me la requisaron', 'tijeras'], ['¿Eso qué es?', 'siesta']],
    ['Son las cuatro de la tarde. ¿Dónde está usted?', ['En la cama', 'siesta'], ['En la barra', 'cuñado'], ['Vigilando al del cuarto', 'gallina']],
    ['Ve usted un río. ¿Qué hace?', ['Un pantano', 'pantano'], ['Bañarme', 'tomate'], ['Tumbarme al lado', 'siesta']],
    ['Su cuñado se pone a hablar de política.', ['El cuñado soy yo', 'cuñado'], ['Tomo nota', 'gallina'], ['Le corto', 'tijeras']],
    ['¿Qué lleva en el bolsillo?', ['Unas tijeras', 'tijeras'], ['Una cinta, por si inauguro', 'pantano'], ['Un libro', 'tomate']],
    ['Le dan una orden absurda.', ['La cumplo dos veces', 'gallina'], ['Le pongo una placa', 'pantano'], ['Pregunto por qué', 'tomate']],
    ['¿Su color favorito?', ['El rojo', 'tomate'], ['El blanco y negro', 'tijeras'], ['El de la caña', 'cuñado']],
    ['Suena el himno a las tres de la mañana.', ['Me levanto', 'gallina'], ['Me doy la vuelta', 'siesta'], ['Pido otra ronda', 'cuñado']],
    ['Una película dura tres horas.', ['La dejo en diez minutos', 'tijeras'], ['Me duermo en los créditos', 'siesta'], ['Falta un embalse', 'pantano']],
  ];
  const RASGOS = [...new Set(PREGUNTAS.flatMap(([, ...r]) => r.map(([, rasgo]) => rasgo)))];

  const el = (tag, clase, texto) => {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  };
  const azar = (lista) => lista[Math.floor(Math.random() * lista.length)];

  // Un número fijo para cada nombre: a la misma persona le toca siempre la misma cara
  const semillaDe = (nombre) => [...nombre.toLowerCase()].reduce((s, c) => (s * 31 + c.codePointAt(0)) >>> 0, 7);

  /** «rasgo: Cargo | frase» → { rasgo, cargo, frase }. Sin rasgo conocido, vale para cualquiera. */
  function leeCargos(lineas) {
    return lineas.map((l) => {
      const [, rasgo, resto] = l.match(/^\s*([^:|]+):\s*(.+)$/) || [];
      const conocido = RASGOS.includes(rasgo?.trim().toLowerCase());
      const [cargo, frase = ''] = (conocido ? resto : l).split('|').map((t) => t.trim());
      return { rasgo: conocido ? rasgo.trim().toLowerCase() : null, cargo, frase };
    }).filter((c) => c.cargo);
  }

  function cargoPara(rasgo, cargos) {
    const suyos = cargos.filter((c) => c.rasgo === rasgo || !c.rasgo);
    return azar(suyos.length ? suyos : cargos) || { cargo: 'Español de a pie', frase: 'Sin cargo, pero con muchas ganas.' };
  }

  /** El carné, como elemento de la página. */
  function tarjeta({ nombre, rasgo, cargo, frase }) {
    const semilla = semillaDe(nombre);
    const c = el('div', 'carne');
    const cab = el('div', 'carne-cab');
    cab.innerHTML = Mascota.gallina();
    const titulo = el('div');
    titulo.append(el('strong', '', 'Carné de adhesión'), el('span', '', 'Una, grande y en la nube'));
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
    campo('Caduca', 'Cuando yo diga', 'medio');

    const pie = el('div', 'carne-pie');
    pie.append(el('p', '', frase), el('span', 'sello', 'Conforme. Yo.'));
    c.append(cab, foto, datos, pie);
    return c;
  }

  /** Abre la ventanilla. alCerrar se llama al terminar, se haya sacado el carné o no. */
  function abre({ cargos, enlace, alCerrar }) {
    const lista = leeCargos(cargos);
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
      const examen = [...PREGUNTAS].sort(() => Math.random() - 0.5).slice(0, PREGUNTAS_POR_EXAMEN);
      const puntos = {};
      const pregunta = (i) => {
        if (i === examen.length) return expide(puntos);
        const [texto, ...respuestas] = examen[i];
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
      const rasgo = azar(Object.keys(puntos).filter((r) => puntos[r] === mejor));
      const datos = { nombre, rasgo, ...cargoPara(rasgo, lista) };
      const partes = cabecera('Expediente resuelto', 'Aquí tiene. No lo doble.');
      const marco = el('div', 'ventanilla-carne');
      marco.append(tarjeta(datos));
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
          Foto.ensena(await Foto.haz('', [tarjeta(datos)]), enlace);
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
