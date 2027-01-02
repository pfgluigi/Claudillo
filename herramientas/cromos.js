/* Saca de los dibujos de assets/cromos/ el catálogo (datos/cromos.json) y las miniaturas para compartir.
   Hay que pasarla al añadir o cambiar cromos. Necesita Node con Playwright y Python con Pillow:
     node herramientas/cromos.js        el catálogo y todas las miniaturas
     node herramientas/cromos.js datos  solo el catálogo */
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const raiz = path.join(__dirname, '..');
const JS = ['js/mascota', 'js/escenas', 'cromos/cartas', 'cromos/arte', 'cromos/lote1', 'cromos/lote2', 'cromos/lote3', 'cromos/negras', 'cromos/subseries', 'cromos/lote4', 'cromos/cromo'];
const CSS = ['cromos/letras', 'css/escenas', 'cromos/cartas', 'cromos/subseries'];
const PLAYA = ['Claudillo de Veraneo', 'Botijo de Verano', 'El Hotel Delante de la Playa', 'La Torre de Benidorm', 'La Sombrilla Clavada', 'La Abuela en Bañador'];
const CABRAS = ['La Cabra', 'La Cabra de Gala', 'La Cabra con Ascenso', 'La Cabra en la Biblioteca', 'La Cabra Suplente'];

(async () => {
  const pagina = path.join(raiz, 'assets', 'taller-cromos.html');
  fs.writeFileSync(pagina, `<!DOCTYPE html><meta charset="utf-8">${CSS.map((c) => `<link rel="stylesheet" href="${c}.css">`).join('')}<style>*{box-sizing:border-box}body{margin:0;background:#4A0E12}</style><body>${JS.map((j) => `<script src="${j}.js"></script>`).join('')}`);
  const navegador = await chromium.launch();
  try {
    const p = await navegador.newPage({ viewport: { width: 1200, height: 630 } });
    await p.goto(`file://${pagina}`);
    const datos = await p.evaluate(([playa, cabras]) => {
      const serie = (r) => Cartas.SERIE.filter((c) => c.rareza === r).map((c) => c.n);
      const num = (l) => l.map((t) => Cartas.SERIE.find((c) => c.nombre === t).n);
      return {
        serie: { comun: serie('comun'), poco: serie('poco'), rara: serie('rara') },
        sub: Object.fromEntries(Object.keys(Subseries.TIPOS).map((k) => [k, Subseries.LISTA.filter((c) => c.sub === k).map((c) => c.n)])),
        playa: num(playa), cabras: num(cabras),
        nombres: Object.fromEntries(Cromo.TODAS.map((c) => [c.n, c.nombre])),
      };
    }, [PLAYA, CABRAS]);
    fs.writeFileSync(path.join(raiz, 'datos', 'cromos.json'), JSON.stringify(datos));
    console.log(Object.keys(datos.nombres).length, 'cromos en el catálogo');
    if (process.argv[2] === 'datos') return;

    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cromos-'));
    const todas = Object.keys(datos.nombres);
    await Promise.all([0, 1, 2, 3].map(async (k) => {
      const q = await navegador.newPage({ viewport: { width: 560, height: 560 } });
      await q.goto(`file://${pagina}`);
      await q.evaluate(() => document.fonts.ready);
      for (const n of todas.filter((_, i) => i % 4 === k)) {
        await q.evaluate((n) => {
          const c = Cromo.busca(n);
          document.body.innerHTML = `<div id="c" style="width:${Cromo.tumbada(c) ? 540 : 372}px"><div class="marco-carta">${Cromo.html(c, 'normal')}</div></div>`;
          document.getAnimations().forEach((a) => a.pause());
          return document.fonts.ready;
        }, n);
        await q.locator('#c').screenshot({ path: path.join(dir, `${n}.png`), animations: 'disabled' });
      }
    }));
    // La de la portada de /cromos: un abanico
    await p.evaluate(() => {
      document.body.innerHTML = `<div style="position:relative;width:1200px;height:630px;overflow:hidden;background:radial-gradient(circle at 50% 45%,#C23A26,#4A0E12 70%)">${[['CA-03', 'unica', -24, 60], ['IN-07', 0, 0, 0], [34, 'holo', -12, 250], [1, 'oro', 0, 455], ['AR-01', 'unica', 12, 660], [153, 'full', 24, 850]].filter((x) => x[1]).map(([n, a, g, x]) => `<div style="position:absolute;left:${x}px;top:${96 + Math.abs(g) * 2.4}px;width:290px;transform:rotate(${g}deg);filter:drop-shadow(0 12px 14px rgb(0 0 0 / .5))"><div class="marco-carta">${Cromo.html(Cromo.busca(n), a)}</div></div>`).join('')}<p style="position:absolute;left:0;right:0;bottom:22px;margin:0;text-align:center;font:400 58px/1 'Alfa Slab One';color:#FFE9A0;text-shadow:0 5px 0 #5A0D0D,0 0 30px #000">342 cromos. Y una cabra.</p></div>`;
      return document.fonts.ready;
    });
    await p.screenshot({ path: path.join(dir, 'portada.png'), animations: 'disabled' });
    execFileSync('python3', ['-c', `
import sys, glob, os
from PIL import Image
de, a, portada = sys.argv[1:4]
for f in glob.glob(de + '/*.png'):
    n = os.path.basename(f)
    Image.open(f).convert('RGB').quantize(96 if n != 'portada.png' else 200, dither=Image.Dither.NONE).save(portada if n == 'portada.png' else os.path.join(a, n), optimize=True)
`, dir, path.join(raiz, 'assets', 'cromos', 'img'), path.join(raiz, 'assets', 'img', 'compartir-cromos.png')]);
    fs.rmSync(dir, { recursive: true });
    console.log('miniaturas hechas');
  } finally {
    await navegador.close();
    fs.unlinkSync(pagina);
  }
})().catch((e) => { console.error(e); process.exit(1); });
