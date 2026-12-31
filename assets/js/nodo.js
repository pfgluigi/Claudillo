/* El noticiario: la versión animada en SVG y la que carga un vídeo de verdad. */
const Nodo = (() => {
  const DURACION = 4200; // ms por subtítulo

  const escena = () => `
    <svg class="nodo-escena" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="320" height="180" fill="#b9b9b9"/>
      <circle cx="262" cy="36" r="15" fill="#e6e6e6"/>
      <path d="M0 92 50 48 92 84 142 34 206 90 250 60 320 96V180H0z" fill="#8d8d8d"/>
      <path d="M0 74h128l14 80H0z" fill="#d8d8d8"/>
      <path d="M0 74h128l2 9H0z" fill="#f1f1f1"/>
      <g fill="#9b9b9b"><path d="M18 92h13v24H18zM52 92h13v24H52zM86 92h13v24H86z"/></g>
      <rect y="150" width="320" height="30" fill="#5a5a5a"/>
      <g class="nodo-publico" fill="#2c2c2c">
        ${[214, 236, 258, 280, 302].map((x, i) => `
          <g style="animation-delay:${i * -0.13}s"><circle cx="${x}" cy="126" r="7"/><path d="M${x - 9} 154v-12a9 9 0 0 1 18 0v12z"/></g>`).join('')}
      </g>
      <g stroke="#3a3a3a" stroke-width="3"><path d="M134 116v38M202 116v38"/></g>
      <path class="cinta cinta-i" d="M134 124h34v6h-34z" fill="#f5f5f5"/>
      <path class="cinta cinta-d" d="M168 124h34v6h-34z" fill="#f5f5f5"/>
    </svg>
    <div class="nodo-heroe">${Mascota.dibujar('saluda')}</div>`;

  // Fanfarria propia, para no depender de música con derechos
  function fanfarria() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    const ctx = new Ctx();
    const notas = [[392, 0], [392, .18], [392, .36], [523, .54], [659, .95], [523, 1.35], [659, 1.55], [784, 1.8]];
    for (const [hz, t] of notas) {
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      const ini = ctx.currentTime + t;
      const dur = hz === 784 ? 1 : .2;
      osc.type = 'sawtooth';
      osc.frequency.value = hz;
      vol.gain.setValueAtTime(0, ini);
      vol.gain.linearRampToValueAtTime(.05, ini + .02);
      vol.gain.exponentialRampToValueAtTime(.0008, ini + dur);
      osc.connect(vol).connect(ctx.destination);
      osc.start(ini);
      osc.stop(ini + dur);
    }
    return ctx;
  }

  const PLAY = '<svg viewBox="0 0 20 20"><path d="M6 3.500v13l11-6.500z" fill="currentColor"/></svg>';
  const CARTA = '<div class="nodo-carta"><small>Noticiario</small><strong>CLAU·DO</strong><em></em></div>';

  return {
    /** Vídeo real. No carga nada de la otra web hasta que se pulsa el botón. */
    video(v) {
      const caja = document.createElement('figure');
      caja.className = `nodo video${v.vertical ? ' vertical' : ''}`;
      caja.innerHTML = `
        <div class="nodo-pantalla">${CARTA}<div class="nodo-rayas"></div>
          <button class="nodo-play" aria-label="Reproducir el vídeo">${PLAY}</button>
        </div>
        <figcaption><span></span><span class="nodo-tiempo">Imágenes de archivo</span></figcaption>`;
      caja.querySelector('em').textContent = v.titulo;
      caja.querySelector('figcaption span').textContent = v.titulo;
      caja.querySelector('.nodo-play').onclick = () => {
        const medio = document.createElement(v.directo ? 'video' : 'iframe');
        if (v.directo) {
          medio.controls = true;
          medio.autoplay = true;
          medio.playsInline = true;
        } else {
          medio.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture';
          medio.allowFullscreen = true;
          medio.referrerPolicy = 'strict-origin-when-cross-origin'; // YouTube lo exige
          medio.title = v.titulo;
        }
        medio.src = v.embed;
        caja.querySelector('.nodo-pantalla').replaceChildren(medio);
        medio.focus({ preventScroll: true });
      };
      return caja;
    },

    /** Animación con los subtítulos de la respuesta. */
    crear(r) {
      const subtitulos = r.subtitulos.split('\n').filter((s) => s.trim());
      const caja = document.createElement('figure');
      caja.className = 'nodo';
      caja.innerHTML = `
        <div class="nodo-pantalla">
          ${CARTA}
          ${escena()}
          <div class="nodo-rayas"></div>
          <p class="nodo-sub"></p>
          <button class="nodo-play" aria-label="Reproducir el noticiario">${PLAY}</button>
          <button class="nodo-stop" aria-label="Detener el noticiario"><svg viewBox="0 0 20 20"><rect x="5" y="5" width="10" height="10" fill="currentColor"/></svg></button>
        </div>
        <figcaption><span></span><span class="nodo-tiempo">Blanco y negro, como debe ser</span></figcaption>`;
      caja.querySelector('em').textContent = r.titulo;
      caja.querySelector('figcaption span').textContent = r.titulo;

      const sub = caja.querySelector('.nodo-sub');
      let reloj, audio;
      const parar = () => {
        clearInterval(reloj);
        audio?.close();
        audio = null;
        caja.classList.remove('en-marcha', 'corta');
        sub.textContent = '';
      };
      caja.querySelector('.nodo-play').onclick = () => {
        let i = 0;
        const pasa = () => {
          if (i >= subtitulos.length) return parar();
          sub.textContent = subtitulos[i];
          caja.classList.toggle('corta', i === subtitulos.length - 1);
          i++;
        };
        audio = fanfarria();
        caja.classList.add('en-marcha');
        pasa();
        reloj = setInterval(pasa, DURACION);
        caja.querySelector('.nodo-stop').focus({ preventScroll: true });
      };
      caja.querySelector('.nodo-stop').onclick = parar;
      return caja;
    },
  };
})();
