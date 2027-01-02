/* Convierte una respuesta en una imagen PNG.
   Se monta la página de la foto fuera de la vista, el navegador la maqueta, y aquí se copia
   al lienzo caja a caja y palabra a palabra. Solo entiende el CSS que usan las respuestas. */
const Foto = (() => {
  const ANCHO = 540; // píxeles CSS; la imagen sale al doble
  const ESCALA = 2;
  const LARGO_PREGUNTA = 220;

  const el = (tag, clase, texto) => {
    const n = document.createElement(tag);
    n.className = clase;
    if (texto != null) n.textContent = texto;
    return n;
  };

  function monta(pregunta, nodos) {
    const hoja = el('div', 'foto');
    hoja.style.width = `${ANCHO}px`;
    const corta = pregunta.length > LARGO_PREGUNTA ? `${pregunta.slice(0, LARGO_PREGUNTA)}…` : pregunta;
    const cuerpo = el('div', 'cuerpo');
    cuerpo.append(...nodos);
    const pie = el('div', 'foto-pie');
    pie.innerHTML = Mascota.dibujar();
    pie.append(el('strong', '', 'claudillo.com'), el('span', '', 'Parodia'));
    if (corta) hoja.append(el('div', 'pregunta', corta));
    hoja.append(cuerpo, pie);
    return hoja;
  }

  const visible = (color) => color && color !== 'transparent' && !/^rgba\(.*, 0\)$/.test(color);

  function contorno(ctx, { x, y, w, h }, radio) {
    const r = Math.max(0, Math.min(radio, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  const aGris = (color) => color.replace(/^rgba?\((\d+), (\d+), (\d+)/, (_, r, g, b) => {
    const l = Math.round(0.21 * r + 0.72 * g + 0.07 * b);
    return `rgb(${l}, ${l}, ${l}`;
  });

  /** Un SVG de la página, como imagen: se le pega dentro lo que le venía del CSS. */
  async function imagenDe(svg, w, h) {
    const copia = svg.cloneNode(true);
    const gris = svg.closest('.luto-tele');
    const originales = [svg, ...svg.querySelectorAll('*')];
    [copia, ...copia.querySelectorAll('*')].forEach((n, i) => {
      const css = getComputedStyle(originales[i]);
      const pinta = (c) => (gris ? aGris(c) : c);
      n.setAttribute('style', `display:${css.display};overflow:${css.overflow};opacity:${css.opacity};color:${pinta(css.color)};fill:${pinta(css.fill)};stroke:${pinta(css.stroke)};stroke-width:${css.strokeWidth}`);
    });
    copia.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    copia.setAttribute('width', w * ESCALA);
    copia.setAttribute('height', h * ESCALA);
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copia))}`;
    await img.decode();
    return img;
  }

  function texto(ctx, nodo, css, sitio) {
    ctx.font = `${css.fontStyle} ${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    ctx.fillStyle = css.color;
    const m = ctx.measureText('x');
    const sube = m.fontBoundingBoxAscent;
    const baja = m.fontBoundingBoxDescent;
    const rango = document.createRange();
    // Con espaciado entre letras se va letra a letra, que no todos los lienzos lo admiten
    const trozos = css.letterSpacing === 'normal' ? /\S+/g : /\S/gu;
    for (const t of nodo.data.matchAll(trozos)) {
      rango.setStart(nodo, t.index);
      rango.setEnd(nodo, t.index + t[0].length);
      const rects = [...rango.getClientRects()];
      if (!rects.length) continue;
      // Una palabra larguísima puede partirse entre líneas: entonces, letra a letra
      const partes = rects.length === 1 ? [[t[0], rects[0]]] : [...t[0]].reduce((lista, c) => {
        const i = lista.desde;
        rango.setStart(nodo, i);
        rango.setEnd(nodo, i + c.length);
        lista.desde = i + c.length;
        lista.push([c, rango.getClientRects()[0]]);
        return lista;
      }, Object.assign([], { desde: t.index }));
      for (const [letras, rect] of partes) {
        const r = sitio(rect);
        ctx.fillText(letras, r.x, r.y + (r.h - sube - baja) / 2 + sube);
        if (css.textDecorationLine === 'line-through') ctx.fillRect(r.x, r.y + r.h * 0.55, r.w, 1);
      }
    }
  }

  function vineta(ctx, li, css, sitio) {
    const rango = document.createRange();
    rango.selectNodeContents(li);
    const r = sitio(rango.getClientRects()[0]);
    ctx.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    ctx.fillStyle = css.color;
    const m = ctx.measureText('x');
    const base = r.y + (r.h - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent;
    const marca = li.parentElement.tagName === 'OL' ? `${[...li.parentElement.children].indexOf(li) + 1}.` : '•';
    ctx.textAlign = 'right';
    ctx.fillText(marca, sitio(li.getBoundingClientRect()).x - 7, base);
    ctx.textAlign = 'left';
  }

  async function pinta(ctx, n, sitio, giros) {
    const css = getComputedStyle(n);
    if (css.display === 'none' || css.opacity === '0') return;
    const caja = sitio(n.getBoundingClientRect());
    ctx.save();
    if (giros.has(n)) {
      const g = giros.get(n);
      const cx = caja.x + caja.w / 2;
      const cy = caja.y + caja.h / 2;
      ctx.translate(cx, cy);
      ctx.transform(g.a, g.b, g.c, g.d, g.e, g.f);
      ctx.translate(-cx, -cy);
    }
    if (n instanceof SVGSVGElement) {
      ctx.drawImage(await imagenDe(n, caja.w, caja.h), caja.x, caja.y, caja.w, caja.h);
      ctx.restore();
      return;
    }
    const radio = css.borderTopLeftRadius.endsWith('%') ? caja.w / 2 : parseFloat(css.borderTopLeftRadius);
    if (visible(css.backgroundColor)) {
      contorno(ctx, caja, radio);
      ctx.fillStyle = css.backgroundColor;
      ctx.fill();
    }
    const [arriba, abajo] = [parseFloat(css.borderTopWidth), parseFloat(css.borderBottomWidth)];
    if (arriba && css.borderTopStyle !== 'none' && !parseFloat(css.borderLeftWidth)) {
      ctx.fillStyle = css.borderTopColor; // solo una raya por arriba
      ctx.fillRect(caja.x, caja.y, caja.w, arriba);
    } else if (arriba && css.borderTopStyle !== 'none') {
      contorno(ctx, { x: caja.x + arriba / 2, y: caja.y + arriba / 2, w: caja.w - arriba, h: caja.h - arriba }, radio - arriba / 2);
      ctx.lineWidth = arriba;
      ctx.strokeStyle = css.borderTopColor;
      ctx.stroke();
    } else if (abajo && css.borderBottomStyle !== 'none') {
      ctx.fillStyle = css.borderBottomColor;
      ctx.fillRect(caja.x, caja.y + caja.h - abajo, caja.w, abajo);
    }
    if (css.overflowX === 'hidden') {
      contorno(ctx, caja, radio);
      ctx.clip();
    }
    if (n.tagName === 'LI') vineta(ctx, n, css, sitio);
    for (const hijo of n.childNodes) {
      if (hijo.nodeType === Node.TEXT_NODE) texto(ctx, hijo, css, sitio);
      else if (hijo.nodeType === Node.ELEMENT_NODE) await pinta(ctx, hijo, sitio, giros);
    }
    ctx.restore();
  }

  /** Devuelve un Blob PNG con la pregunta y la respuesta (nodos recién creados con Pintor). */
  async function haz(pregunta, nodos) {
    const hoja = monta(pregunta, nodos);
    document.body.append(hoja);
    try {
      await document.fonts.ready;
      // Se enderezan los elementos girados para medirlos; el giro se aplica al pintar
      const giros = new Map();
      hoja.querySelectorAll('*:not(svg, svg *)').forEach((n) => {
        const t = getComputedStyle(n).transform;
        if (t !== 'none') giros.set(n, new DOMMatrix(t));
      });
      giros.forEach((_, n) => (n.style.transform = 'none'));

      const origen = hoja.getBoundingClientRect();
      const lienzo = document.createElement('canvas');
      lienzo.width = Math.round(origen.width * ESCALA);
      lienzo.height = Math.round(origen.height * ESCALA);
      const ctx = lienzo.getContext('2d');
      ctx.scale(ESCALA, ESCALA);
      const sitio = (r) => ({ x: r.left - origen.left, y: r.top - origen.top, w: r.width, h: r.height });
      await pinta(ctx, hoja, sitio, giros);
      return await new Promise((ok, mal) => {
        lienzo.toBlob((b) => (b ? ok(b) : mal(new Error('El navegador no ha podido crear la imagen'))), 'image/png');
      });
    } finally {
      hoja.remove();
    }
  }

  /** Enseña la foto con los botones que este navegador admita, y el enlace de la respuesta si lo tiene. */
  function ensena(blob, enlace) {
    const archivo = new File([blob], 'claudillo.png', { type: 'image/png' });
    const url = URL.createObjectURL(blob);
    const ventana = el('dialog', 'revelado');
    ventana.setAttribute('aria-label', 'Compartir la respuesta');
    const img = el('img', '');
    img.src = url;
    img.alt = 'La pregunta y la respuesta, listas para compartir';
    const aviso = el('p', 'revelado-aviso');
    aviso.setAttribute('role', 'status');
    const botones = el('div', 'revelado-botones');
    const boton = (nombre, hacer) => {
      const b = el('button', '', nombre);
      b.type = 'button';
      b.onclick = hacer;
      botones.append(b);
    };
    const compartible = navigator.canShare?.({ files: [archivo] });
    if (compartible) {
      boton('Compartir', () => navigator.share({ files: [archivo] }).then(() => Premio.avisa('c')).catch((e) => {
        if (e.name !== 'AbortError') aviso.textContent = 'No se ha podido compartir. Prueba a descargarla.';
      }));
    }
    boton('Descargar', () => {
      const a = el('a', '');
      a.href = url;
      a.download = archivo.name;
      a.click();
    });
    if (enlace && navigator.clipboard) {
      boton('Copiar enlace', () => navigator.clipboard.writeText(enlace)
        .then(() => { aviso.textContent = `Copiado: ${enlace}`; Premio.avisa('c'); })
        .catch(() => (aviso.textContent = enlace)));
    }
    // En el móvil sobra: para eso está Compartir
    if (!compartible && window.ClipboardItem && navigator.clipboard?.write) {
      boton('Copiar imagen', () => navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        .then(() => { aviso.textContent = 'Copiada. Ya la puedes pegar.'; Premio.avisa('c'); })
        .catch(() => (aviso.textContent = 'Este navegador no deja copiar imágenes.')));
    }
    boton('Cerrar', () => ventana.close());
    ventana.append(img, botones, aviso);
    ventana.onclick = (e) => { if (e.target === ventana) ventana.close(); };
    ventana.onclose = () => { URL.revokeObjectURL(url); ventana.remove(); };
    document.body.append(ventana);
    ventana.showModal();
  }

  return { haz, ensena };
})();
