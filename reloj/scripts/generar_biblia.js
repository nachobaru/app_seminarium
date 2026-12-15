// Genera app/src/main/assets/biblia.json a partir de mundo-biblia/estudio-datos.js de app_seminarium_academy.
// Uso: node scripts/generar_biblia.js ruta/a/estudio-datos.js
const fs = require("fs"), path = require("path");
const js = fs.readFileSync(process.argv[2], "utf8");
const P = new Function(js + "; return BIB_PREGUNTAS;")();
const salida = P.map(p => ({
  n: p.n, tema: p.tn, titulo: p.titulo, breve: p.tipo === "B",
  ideas: p.ideas.map(i => ({ e: i.etq || "", t: i.t, s: i.sub || [] })),
  clave: p.clave || "", tabla: !!p.tabla,
}));
const destino = path.join(__dirname, "..", "app", "src", "main", "assets", "biblia.json");
fs.writeFileSync(destino, JSON.stringify(salida));
console.log(salida.length, "preguntas →", destino);
