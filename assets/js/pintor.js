/* Convierte una respuesta en elementos de la página. Lo usan el chat y la vista previa de /admin.
   Todo el texto entra como nodos de texto, nunca como HTML. */
const Pintor = (() => {
  const el = (tag, clase, texto) => {
    const n = document.createElement(tag);
    if (clase) n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  };

  // **negrita** y *cursiva*
  function conFormato(nodo, texto) {
    for (const trozo of texto.split(/(\*\*[^*]+\*\*|\*[^*\n]+\*)/)) {
      if (/^\*\*.+\*\*$/s.test(trozo)) nodo.append(el('strong', '', trozo.slice(2, -2)));
      else if (/^\*.+\*$/.test(trozo)) nodo.append(el('em', '', trozo.slice(1, -1)));
      else nodo.append(trozo);
    }
    return nodo;
  }
  const parrafo = (texto) => conFormato(el('p'), texto);

  function tabla(lineas) {
    const marco = el('div', 'tabla');
    const t = el('table');
    lineas.filter((l) => !/^[|\s:-]+$/.test(l)).forEach((l, i) => {
      const tr = el('tr');
      l.trim().replace(/^\||\|$/g, '').split('|').forEach((c, j) => {
        tr.append(conFormato(el(i === 0 || j === 0 ? 'th' : 'td'), c.trim()));
      });
      t.append(tr);
    });
    marco.append(t);
    return marco;
  }

  function lista(tag, lineas, marca) {
    const l = el(tag);
    lineas.forEach((t) => l.append(conFormato(el('li'), t.replace(marca, ''))));
    return l;
  }

  const NUMERO = /^\s*\d+[.)]\s+/;
  const GUION = /^\s*[-•]\s+/;
  const BARRA = /^\s*\|/;

  /** Texto con formato sencillo a bloques: párrafos, listas, tablas y código. */
  function desdeTexto(texto) {
    const lineas = texto.split('\n');
    const nodos = [];
    const mientras = (cond) => {
      const grupo = [];
      while (lineas.length && cond(lineas[0])) grupo.push(lineas.shift());
      return grupo;
    };
    while (lineas.length) {
      const l = lineas[0];
      if (!l.trim()) lineas.shift();
      else if (l.startsWith('```')) {
        const pre = el('pre');
        pre.dataset.lenguaje = lineas.shift().slice(3).trim();
        pre.append(el('code', '', mientras((x) => !x.startsWith('```')).join('\n')));
        lineas.shift();
        nodos.push(pre);
      } else if (BARRA.test(l)) nodos.push(tabla(mientras((x) => BARRA.test(x))));
      else if (NUMERO.test(l)) nodos.push(lista('ol', mientras((x) => NUMERO.test(x)), NUMERO));
      else if (GUION.test(l)) nodos.push(lista('ul', mientras((x) => GUION.test(x)), GUION));
      else {
        nodos.push(parrafo(mientras((x) => x.trim() && !x.startsWith('```')
          && ![BARRA, NUMERO, GUION].some((r) => r.test(x))).join('\n')));
      }
    }
    return nodos;
  }

  const TIPOS = {
    texto: (r) => desdeTexto(r.texto),
    nodo: (r) => [parrafo(r.intro), Nodo.crear(r)],
    animacion: (r) => [parrafo(r.intro), Nodo.animacion(r)],
    bando(r, { abreDocumento }) {
      const boton = el('button', 'adjunto');
      boton.type = 'button';
      boton.innerHTML = `<span class="adjunto-hoja">${Mascota.gallina()}</span><span><b></b><small></small></span>`;
      boton.querySelector('b').textContent = r.titulo;
      boton.querySelector('small').textContent = r.subtitulo;
      boton.onclick = () => abreDocumento?.(r, boton);
      return [parrafo(r.intro), boton];
    },
    permiso(r, { alPermitir }) {
      const caja = el('div', 'permiso');
      const frase = el('p', 'permiso-frase');
      frase.append('Claudillo quiere ', el('strong', '', r.accion));
      const botones = el('div', 'permiso-botones');
      ['Permitir', 'Permitir con entusiasmo'].forEach((t) => {
        const b = el('button', '', t);
        b.type = 'button';
        b.onclick = () => {
          botones.replaceWith(el('p', 'permiso-hecho', r.hecho));
          alPermitir?.(r.hecho);
        };
        botones.append(b);
      });
      const no = el('button', '', 'Denegar');
      no.type = 'button';
      no.disabled = true;
      botones.append(no, el('small', '', 'Denegar estará disponible a partir de 1978'));
      caja.append(frase, el('code', '', r.detalle), botones);
      return [parrafo(r.intro), caja];
    },
    censura(r) {
      const p = el('p');
      r.texto.split(/(\[[^\]]+\])/).forEach((t) => {
        if (!t.startsWith('[')) return p.append(t);
        // Lo tachado no se escribe en la página
        const barra = el('span', 'tachon');
        barra.style.width = `${(t.length - 2) * 0.46}em`;
        barra.setAttribute('role', 'img');
        barra.setAttribute('aria-label', 'censurado');
        p.append(barra);
      });
      const pie = el('div', 'censura-pie');
      pie.append(el('span', 'sello', 'Censurado'), el('small', '', r.nota));
      return [p, pie];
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

  return {
    crear: (r, avisos = {}) => TIPOS[r.tipo](r, avisos),

    /** La hoja de papel de un bando. */
    hoja(r) {
      const hoja = el('div', 'hoja');
      hoja.innerHTML = Mascota.gallina();
      const articulos = el('ol');
      r.articulos.split('\n').filter((a) => a.trim()).forEach((a) => articulos.append(el('li', '', a)));
      hoja.append(
        el('p', 'hoja-lema', r.fecha || 'Una, grande y en la nube'), el('h2', '', r.titulo), el('p', 'hoja-hago', 'Hago saber:'),
        articulos, el('p', 'hoja-cierre', r.cierre), el('span', 'sello', 'Conforme. Yo.'),
      );
      return hoja;
    },
  };
})();
