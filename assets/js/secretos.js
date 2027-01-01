/* Palabras que, al escribirlas, hacen algo en la pantalla. Cada una, una vez por visita. */
const Secretos = (() => {
  const calma = matchMedia('(prefers-reduced-motion: reduce)');
  const vistos = new Set();

  // Pone una capa que no estorba, y la quita al acabar
  function capa(clase, html, ms, alAcabar) {
    const n = document.createElement('div');
    n.className = `secreto ${clase}`;
    n.setAttribute('aria-hidden', 'true');
    n.innerHTML = html;
    document.body.append(n);
    setTimeout(() => { n.remove(); alAcabar?.(); }, ms);
  }

  const SECRETOS = [
    // Se va el color y él se desmaya
    [/ (democracia|constitucion|elecciones libres) /, () => {
      document.body.classList.add('sin-color');
      Sonidos.toca('golpe', 900);
      capa('desmayo', `<div>${Mascota.dibujar('llora')}</div><p>Se ha desmayado. Denle aire.</p>`, 6500, () => document.body.classList.remove('sin-color'));
    }],
    // Se escapan las gallinas
    [/ (libertad|libre|libres) /, () => {
      [0, 500, 900].forEach((t) => Sonidos.toca('gallina', t));
      capa('estampida', [0, 1, 2, 3, 4, 5, 6].map((i) => `<i style="animation-delay:${i * 0.22}s;bottom:${6 + (i * 37) % 26}%">${Mascota.gallina(i % 3 === 0)}</i>`).join(''), 5200);
    }],
    // Pasa la cabra y se come la pregunta
    [/ (cabras?|legion|legionarios?) /, () => {
      Sonidos.toca('balido', 300);
      Sonidos.toca('papel', 2700);
      capa('cabra-suelta', `<i>${Mascota.cabra()}</i><p>Se ha comido su instancia.</p>`, 6600);
    }],
    // Se apaga la luz
    [/ (siesta|dormir|sueno|cansad[oa]) /, () => {
      Sonidos.toca('ronquido', 700);
      capa('apagon', '<b>Z</b><b>Z</b><b>Z</b>', 6000);
    }],
    // Se llena, por fin
    [/ (pantanos?|embalses?) /, () => {
      Sonidos.toca('agua', 500);
      capa('riada', '<i></i>', 7000);
    }],
  ];

  return {
    /** Recibe la pregunta ya limpia: minúsculas, sin tildes y con espacios a los lados. */
    mira(limpia) {
      if (calma.matches) return;
      const i = SECRETOS.findIndex(([re], n) => !vistos.has(n) && re.test(limpia));
      if (i < 0) return;
      vistos.add(i);
      SECRETOS[i][1]();
    },
  };
})();
