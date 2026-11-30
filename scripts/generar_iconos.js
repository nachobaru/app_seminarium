// Genera las PNG del icono a partir de icono.svg:  node scripts/generar_iconos.js
// Necesita Playwright con Chromium. La versión «maskable» (Android recorta en círculo) va sin
// esquinas redondeadas ni filete y con el dibujo algo más pequeño, dentro de la zona segura.
const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const raiz = path.resolve(__dirname, "..");
const svg = fs.readFileSync(path.join(raiz, "icono.svg"), "utf8");
const PEQUENO = `.filete, .palabra { display: none } .cruz { transform: translate(-128px, -110px) scale(1.5); }`;
const MASCARA = `.filete { display: none } .esquinas { rx: 0 } .cruz, .palabra { transform: translate(51px, 40px) scale(.8); }`;

(async () => {
  const b = await chromium.launch();
  for (const [nombre, lado, css] of [["icono-32", 32, PEQUENO], ["icono-180", 180, ""], ["icono-192", 192, ""],
    ["icono-512", 512, ""], ["icono-maskable-512", 512, MASCARA]]) {
    const p = await b.newPage({ viewport: { width: lado, height: lado }, deviceScaleFactor: 1 });
    await p.setContent(`<!doctype html><style>html,body{margin:0;background:transparent}
      svg{display:block;width:${lado}px;height:${lado}px} ${css}</style>${svg}`);
    const destino = path.join(raiz, `${nombre}.png`);
    await p.screenshot({ path: destino, omitBackground: true });
    console.log(destino);
    await p.close();
  }
  await b.close();
})();
