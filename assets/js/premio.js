/* Los sobres de cromos que esperan, para el chat y para /cromos. El álbum está solo en este navegador. */
const Premio = (() => {
  const ALBUM = 'claudillo-album';
  const AVISOS = 'claudillo-cromos-avisos';
  const AGUANTA = 3; // días que un sobre espera sin abrir; lo mismo que en app/cromos.php
  const BIENVENIDA = 3;
  let hoy = Number(document.documentElement.dataset.dia);
  let memoria = {}; // si el navegador no deja guardar, dura lo que la página

  const lee = (k) => { try { return JSON.parse(localStorage.getItem(k)) ?? memoria[k] ?? null; } catch { return memoria[k] ?? null; } };
  const guarda = (k, v) => {
    memoria[k] = v;
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
  };

  const avisos = () => ({ c: [], v: [], b: [], ...lee(AVISOS) });
  const vale = (d) => d <= hoy && d > hoy - AGUANTA;

  /** Los que se pueden abrir ya, en el orden en que conviene: { motivo, n, titulo }. */
  function sobres() {
    const album = lee(ALBUM)?.album;
    const desde = album?.a ?? hoy;
    const abiertos = album?.h ?? [];
    const lista = [];
    for (let i = album?.b ?? 0; i < BIENVENIDA; i++) lista.push({ motivo: 'b', n: 0, titulo: `Sobre de bienvenida, ${i + 1} de ${BIENVENIDA}` });
    const dia = (d) => ['Sobre de hoy', 'Sobre de ayer', 'Sobre de anteayer'][hoy - d];
    for (let d = Math.max(desde, hoy - AGUANTA + 1); d <= hoy; d++) {
      if (!abiertos.includes(`d${d}`)) lista.push({ motivo: 'd', n: d, titulo: dia(d) });
      if (avisos().c.includes(d) && !abiertos.includes(`c${d}`)) lista.push({ motivo: 'c', n: d, titulo: 'Sobre por difundir la palabra' });
    }
    for (const d of album?.w ?? []) lista.push({ motivo: 's', n: d, titulo: 'Siete días seguidos. Este lleva holográfica' });
    return lista;
  }

  /** c: ha compartido algo. v: ha votado. b: ha leído el bando de hoy. */
  function avisa(que) {
    const a = avisos();
    if (a[que].includes(hoy)) return;
    a[que] = [...a[que].filter(vale), hoy];
    guarda(AVISOS, a);
    dispatchEvent(new CustomEvent('premio', { detail: que }));
    if (que === 'c') ofrece();
    pinta();
  }

  // En el chat, Claudillo le da el sobre en mano. Si hay una ventana abierta, espera a que se cierre
  function ofrece() {
    const sitio = document.querySelector('#premio');
    if (!sitio) return;
    const abierta = document.querySelector('dialog[open]');
    if (abierta) return abierta.addEventListener('close', ofrece, { once: true });
    sitio.hidden = false;
  }

  function pinta() {
    const n = document.querySelector('#sobres-hay');
    if (!n) return;
    const hay = sobres().length;
    n.hidden = !hay;
    n.textContent = hay;
    n.setAttribute('aria-label', hay === 1 ? '1 sobre sin abrir' : `${hay} sobres sin abrir`);
  }
  // Con cuenta, el álbum bueno es el suyo y llega con la página
  const deLaCuenta = document.querySelector('#mi-album');
  if (deLaCuenta) guarda(ALBUM, JSON.parse(deLaCuenta.textContent));
  pinta();
  addEventListener('storage', pinta);
  addEventListener('pageshow', pinta);

  return {
    avisa, sobres, avisos, pinta,
    hoy: (d) => { if (d) hoy = d; return hoy; },
    album: () => lee(ALBUM),
    guarda: (dato) => guarda(ALBUM, dato),
    borra() {
      memoria = {};
      try { localStorage.removeItem(ALBUM); localStorage.removeItem(AVISOS); } catch { /* no había nada */ }
    },
  };
})();
