/* Efectos de sonido, fabricados aquí mismo para no cargar archivos. Apagados mientras nadie los encienda. */
const Sonidos = (() => {
  let ctx = null;
  let encendido = false;
  try { encendido = localStorage.getItem('claudillo-sonido') === '1'; } catch { /* modo privado */ }

  function nota(hz, ini, dur, { tipo = 'sawtooth', vol = 0.05, hasta = hz } = {}) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime + ini;
    osc.type = tipo;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function ruido(ini, dur, { hz = 3000, vol = 0.12, q = 1 } = {}) {
    const n = Math.ceil(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = hz;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(ctx.currentTime + ini);
  }

  const EFECTOS = {
    sello() { nota(150, 0, 0.16, { tipo: 'sine', vol: 0.4, hasta: 45 }); ruido(0, 0.07, { hz: 900, vol: 0.35 }); },
    tijeras() { [0, 0.22, 0.44].forEach((t) => { ruido(t, 0.05, { hz: 5200, vol: 0.3, q: 3 }); ruido(t + 0.09, 0.04, { hz: 3400, vol: 0.35, q: 3 }); }); },
    clarin() { [[392, 0, 0.14], [523, 0.15, 0.14], [659, 0.3, 0.14], [784, 0.45, 0.5]].forEach(([h, t, d]) => nota(h, t, d)); },
    triste() { [[311, 0], [294, 0.32], [277, 0.64]].forEach(([h, t]) => nota(h, t, 0.28)); nota(262, 0.96, 0.9, { hasta: 233 }); },
    papel() { ruido(0, 0.16, { hz: 2200, vol: 0.12, q: 0.6 }); ruido(0.1, 0.12, { hz: 3600, vol: 0.08, q: 0.6 }); },
    gallina() { [0, 0.16, 0.32].forEach((t) => nota(620, t, 0.07, { tipo: 'square', vol: 0.03, hasta: 420 })); nota(560, 0.5, 0.26, { tipo: 'square', vol: 0.035, hasta: 900 }); },
    balido() { [0, 0.5].forEach((t) => { for (let i = 0; i < 7; i++) nota(430 - i * 9, t + i * 0.05, 0.06, { vol: 0.045, hasta: 390 - i * 9 }); }); },
    ronquido() { [0, 1.5].forEach((t) => { nota(70, t, 0.8, { vol: 0.07, hasta: 95 }); ruido(t + 0.85, 0.4, { hz: 1500, vol: 0.05 }); }); },
    agua() { [0, 0.12, 0.27, 0.36, 0.52].forEach((t, i) => nota(380 + i * 70, t, 0.1, { tipo: 'sine', vol: 0.09, hasta: 900 + i * 60 })); },
    golpe() { nota(120, 0, 0.35, { tipo: 'sine', vol: 0.45, hasta: 38 }); ruido(0, 0.2, { hz: 300, vol: 0.4 }); },
  };

  return {
    encendido: () => encendido,
    /** Enciende o apaga. Tiene que venir de un clic: los navegadores no dejan sonar sin él. */
    cambia() {
      encendido = !encendido;
      try { localStorage.setItem('claudillo-sonido', encendido ? '1' : '0'); } catch { /* modo privado */ }
      if (encendido) this.toca('sello');
      return encendido;
    },
    toca(nombre, retraso = 0) {
      if (!encendido) return;
      setTimeout(() => {
        try {
          ctx ??= new (window.AudioContext || window.webkitAudioContext)();
          if (ctx.state === 'suspended') ctx.resume();
          EFECTOS[nombre]();
        } catch { /* sin sonido no pasa nada */ }
      }, retraso);
    },
    NOMBRES: Object.keys(EFECTOS),
  };
})();
