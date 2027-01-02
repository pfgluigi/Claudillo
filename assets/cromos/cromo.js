/* Una sola puerta para pintar cualquier carta, sea de la serie o de una subserie */
const Cromo = (() => {
  // Por series, y dentro de cada una por su número; el premio, al final
  const suelta = [...Cartas.SERIE, ...Subseries.LISTA];
  const TODAS = Series.LISTA.flatMap((s) => [...s.cartas, ...s.secretas, s.premio].map((n) => suelta.find((c) => String(c.n) === String(n))));
  const html = (c, a) => (c.sub ? Subseries.PINTA[c.sub](c) : Cartas.html(c, a));
  const tumbada = (c) => Boolean(c.sub && Subseries.TIPOS[c.sub].horizontal);
  const BASE = { normal: { comun: 5, poco: 25, rara: 110 }, holo: 260, full: 620, nodo: 900, censurada: 1400, oro: 25000 };
  return {
    TODAS, html, tumbada,
    busca: (n) => TODAS.find((c) => String(c.n) === String(n)),
    /** En un hueco vertical, las horizontales van giradas, como en un álbum de verdad. */
    hueco: (c, a) => `<div class="${tumbada(c) ? 'tumba' : ''}"><div class="marco-carta">${html(c, a)}</div></div>`,
    ficha: (c, a) => (c.sub ? Subseries.TIPOS[c.sub] : c.rareza === 'secreta' ? { nombre: 'Secreta', lema: 'Esta no estaba en el catálogo' } : Cartas.ACABADOS[a]),
    /** Tasación en pesetas, de mentira. */
    valor(c, a) {
      if (c.sub) return Subseries.TIPOS[c.sub].valor + (parseInt(c.n.slice(3), 10) * 7) % 40;
      if (c.rareza === 'secreta') return 197800;
      const b = a === 'normal' ? BASE.normal[c.rareza] : BASE[a];
      return b + (c.n * 3) % (a === 'normal' ? 15 : 90);
    },
  };
})();
