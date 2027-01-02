/* Chispas, confeti y rayos en un lienzo, y los sonidos, fabricados aquí mismo. */
const Efectos = (() => {
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  let lienzo, ctx, W = 0, H = 0, vivos = [], rayos = null, corre = false, antes = 0;

  function mide() {
    const r = lienzo.getBoundingClientRect();
    const d = Math.min(devicePixelRatio || 1, 2);
    [W, H] = [r.width, r.height];
    lienzo.width = W * d;
    lienzo.height = H * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
  }
  function arranca() { if (!corre) { corre = true; antes = performance.now(); requestAnimationFrame(cuadro); } }

  function cuadro(t) {
    const dt = Math.min(0.04, (t - antes) / 1000);
    antes = t;
    ctx.clearRect(0, 0, W, H);
    if (rayos) {
      rayos.a += (rayos.meta - rayos.a) * Math.min(1, dt * rayos.prisa);
      rayos.giro += dt * 0.35;
      if (rayos.meta === 0 && rayos.a < 0.01) rayos = null;
      else pintaRayos();
    }
    vivos = vivos.filter((p) => (p.v -= dt) > 0);
    for (const p of vivos) {
      p.vy += p.g * dt;
      p.vx *= 1 - p.roce * dt;
      p.vy *= 1 - p.roce * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.vr * dt;
      ctx.globalAlpha = Math.min(1, p.v / p.total * 2.2);
      ctx.fillStyle = p.c;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      if (p.forma === 'papel') ctx.fillRect(-p.t / 2, -p.t * 0.3 * Math.abs(Math.cos(p.r * 2.3)), p.t, p.t * 0.6 * Math.abs(Math.cos(p.r * 2.3)) + 0.5);
      else if (p.forma === 'estrella') { ctx.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? p.t * 0.22 : p.t; ctx.lineTo(Math.cos(i * Math.PI / 4) * q, Math.sin(i * Math.PI / 4) * q); } ctx.fill(); }
      else ctx.fillRect(-p.t / 2, -p.t / 2, p.t * 1.8, p.t * 0.7);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (vivos.length || rayos) requestAnimationFrame(cuadro);
    else { corre = false; ctx.clearRect(0, 0, W, H); }
  }

  function pintaRayos() {
    const { x, y, colores, a, giro } = rayos;
    const R = Math.hypot(W, H);
    const n = 22;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + giro * (i % 2 ? 1 : -0.6);
      const ancho = 0.05 + 0.07 * Math.abs(Math.sin(i * 2.4 + giro));
      const g = ctx.createRadialGradient(x, y, 20, x, y, R * 0.72);
      const c = colores[i % colores.length];
      g.addColorStop(0, c);
      g.addColorStop(1, 'transparent');
      ctx.globalAlpha = a * (0.35 + 0.35 * Math.abs(Math.sin(i + giro * 2)));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang - ancho) * R, y + Math.sin(ang - ancho) * R);
      ctx.lineTo(x + Math.cos(ang + ancho) * R, y + Math.sin(ang + ancho) * R);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Sonido ---------- */
  let ac = null, conSonido = true;
  // Suenan al rasgar un sobre, salvo que se haya dicho que no
  try { conSonido = localStorage.getItem('claudillo-sonido') !== '0'; } catch { /* modo privado */ }
  const audio = () => { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; };
  function nota(hz, ini, dur, { tipo = 'triangle', vol = 0.08, hasta = hz } = {}) {
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + ini;
    o.type = tipo;
    o.frequency.setValueAtTime(hz, t);
    o.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ac.destination);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
  function ruido(ini, dur, { hz = 2500, hasta = hz, vol = 0.2, q = 0.8, sube = false } = {}) {
    const n = Math.ceil(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (sube ? (i / n) ** 1.6 : (1 - i / n) ** 1.6);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime + ini;
    s.buffer = b;
    f.type = 'bandpass';
    f.Q.value = q;
    f.frequency.setValueAtTime(hz, t);
    f.frequency.exponentialRampToValueAtTime(hasta, t + dur);
    g.gain.value = vol;
    s.connect(f).connect(g).connect(ac.destination);
    s.start(t);
  }
  const SON = {
    rasga() { ruido(0, 0.06, { hz: 2200 + Math.random() * 2600, vol: 0.24, q: 1.6 }); },
    abre() { ruido(0, 0.5, { hz: 1200, hasta: 6500, vol: 0.28 }); nota(180, 0.02, 0.5, { tipo: 'sine', vol: 0.3, hasta: 60 }); [523, 784, 1047].forEach((h, i) => nota(h, 0.12 + i * 0.07, 0.5, { vol: 0.05 })); },
    sale() { ruido(0, 0.28, { hz: 700, hasta: 2600, vol: 0.12 }); },
    gira() { ruido(0, 0.14, { hz: 1500, hasta: 3200, vol: 0.14 }); nota(420, 0.08, 0.12, { vol: 0.05, hasta: 640 }); },
    rara() { [784, 988, 1175, 1568].forEach((h, i) => nota(h, i * 0.07, 0.45, { vol: 0.06 })); },
    redoble(seg) { const n = Math.round(seg * 22); for (let i = 0; i < n; i++) { const t = (i / n) ** 0.82 * seg; ruido(t, 0.05, { hz: 260 + i * 3, vol: 0.1 + 0.28 * (i / n), q: 0.7 }); } nota(55, 0, seg, { tipo: 'sawtooth', vol: 0.06, hasta: 150 }); },
    bombo() { nota(130, 0, 0.9, { tipo: 'sine', vol: 0.6, hasta: 32 }); ruido(0, 0.5, { hz: 400, hasta: 120, vol: 0.5 }); ruido(0.02, 1.4, { hz: 7000, hasta: 3000, vol: 0.12, q: 0.4 }); },
    gloria() { [[523, 0, .16], [523, .17, .16], [523, .34, .16], [698, .51, .5], [880, 1.02, .22], [784, 1.25, .22], [1047, 1.48, 1.3]].forEach(([h, t, d]) => { nota(h, t, d, { tipo: 'sawtooth', vol: 0.055 }); nota(h * 1.5, t, d, { tipo: 'triangle', vol: 0.045 }); nota(h / 2, t, d, { tipo: 'sawtooth', vol: 0.04 }); }); },
    triste() { [311, 294, 277].forEach((h, i) => nota(h, i * 0.25, 0.24, { tipo: 'sawtooth', vol: 0.05 })); },
    tijeras() { [0, 0.16, 0.32].forEach((t) => { ruido(t, 0.05, { hz: 5200, vol: 0.3, q: 3 }); ruido(t + 0.07, 0.04, { hz: 3200, vol: 0.34, q: 3 }); }); },
    balido() { [0, 0.45].forEach((t) => { for (let i = 0; i < 8; i++) nota(440 - i * 9, t + i * 0.045, 0.055, { tipo: 'sawtooth', vol: 0.06, hasta: 400 - i * 9 }); }); },
    sello() { nota(150, 0, 0.18, { tipo: 'sine', vol: 0.5, hasta: 42 }); ruido(0, 0.07, { hz: 900, vol: 0.35 }); },
  };

  return {
    monta(c) { lienzo = c; ctx = c.getContext('2d'); mide(); new ResizeObserver(mide).observe(c); },
    tam: () => [W, H],
    chispas(x, y, n, { c = ['#FFE9A0', '#F0B429', '#FFFDF6'], fuerza = 320, forma = 'chispa', g = 620, t = 3, vida = 0.9, abanico = Math.PI * 2, hacia = -Math.PI / 2 } = {}) {
      if (calma.matches) return;
      for (let i = 0; i < n; i++) {
        const a = hacia + (Math.random() - 0.5) * abanico, v = fuerza * (0.25 + Math.random() * 0.95), total = vida * (0.5 + Math.random());
        vivos.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g, roce: forma === 'papel' ? 1.5 : 0.9, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, t: t * (0.6 + Math.random()), c: c[i % c.length], v: total, total, forma });
      }
      arranca();
    },
    rayos(x, y, colores, meta = 1, prisa = 3) {
      if (calma.matches) return;
      rayos = { x, y, colores, a: rayos?.a || 0, meta, prisa, giro: rayos?.giro || 0 };
      arranca();
    },
    apagaRayos(prisa = 3) { if (rayos) Object.assign(rayos, { meta: 0, prisa }); },
    suena(n, ...x) { if (!conSonido) return; try { audio(); SON[n](...x); } catch { /* sin sonido no pasa nada */ } },
    sonido(si) {
      if (si !== undefined) {
        conSonido = si;
        try { localStorage.setItem('claudillo-sonido', si ? '1' : '0'); } catch { /* modo privado */ }
      }
      return conSonido;
    },
    calma: () => calma.matches,
  };
})();
