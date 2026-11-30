// Genera cumpleanos.ics (calendario de cumpleaños para Google Calendar, Apple, Outlook…) a partir de
// cumpleanos-datos.js. Ejecutar tras cambiar los cumpleaños:  node scripts/generar_ics.js
const fs = require("fs"), path = require("path");
const Calendario = require("../calendario.js");
const salida = path.join(__dirname, "..", "cumpleanos.ics");
fs.writeFileSync(salida, Calendario.ics(require("../cumpleanos-datos.js")));
console.log("Escrito", salida);
