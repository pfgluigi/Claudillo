/* El noticiario: la versión animada en SVG y la que carga un vídeo de verdad. */
const Nodo = (() => {
  const DURACION = 4200; // ms por subtítulo

  // Los noticiarios de antes de que hubiera varias escenas no dicen cuál quieren
  const escenaDe = (r) => {
    if (Escenas.existe(r.escena)) return r.escena;
    if (/pesca/i.test(r.titulo)) return 'pesca';
    return /manifestaci|discurso/i.test(r.titulo) ? 'balcon' : 'pantano';
  };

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
      const donde = [['youtube', 'YouTube'], ['vimeo', 'Vimeo'], ['archive.org', 'Internet Archive']].find(([k]) => v.embed.includes(k));
      if (donde) caja.querySelector('.nodo-tiempo').textContent = `Al verlo se carga ${donde[1]}`;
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

    /** Escena suelta, a color y sin sonido, que se mueve sola. */
    animacion(r) {
      const caja = document.createElement('figure');
      caja.className = 'animacion';
      caja.innerHTML = `<div class="animacion-marco">${Escenas.dibujar(Escenas.existe(r.escena) ? r.escena : 'pantano')}</div><figcaption></figcaption>`;
      caja.querySelector('figcaption').textContent = r.pie;
      return caja;
    },

    /** Noticiario en blanco y negro, con los subtítulos de la respuesta. */
    crear(r) {
      const subtitulos = r.subtitulos.split('\n').filter((s) => s.trim());
      const caja = document.createElement('figure');
      caja.className = 'nodo';
      caja.innerHTML = `
        <div class="nodo-pantalla">
          ${CARTA}
          <div class="nodo-escena"></div>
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
        caja.classList.remove('en-marcha');
        caja.querySelector('.nodo-escena').replaceChildren();
        sub.textContent = '';
      };
      caja.querySelector('.nodo-play').onclick = () => {
        let i = 0;
        const pasa = () => {
          if (i >= subtitulos.length) return parar();
          sub.textContent = subtitulos[i];
          i++;
        };
        audio = fanfarria();
        // Se dibuja al empezar, para que la animación arranque desde el principio
        caja.querySelector('.nodo-escena').innerHTML = Escenas.dibujar(escenaDe(r));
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
