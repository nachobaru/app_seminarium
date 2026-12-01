// Saca el reparto que calcula tareas.js (la web) semana a semana, para comprobar que el reloj calcula lo mismo.
// Uso: node reloj/scripts/esperado_tareas.js [fichero-de-datos.js]   (lo llama la prueba TareasTest)
const path = require("path");
const Tareas = require(path.resolve(__dirname, "../../tareas.js"));
const D = require(path.resolve(process.argv[2] || path.resolve(__dirname, "../../tareas-datos.js")));
const T = Tareas.crear(D);
const salida = [];
for (let d = "2026-06-01"; d <= "2028-09-01"; d = Tareas.sumar(d, 3)) {
  const s = T.semana(d);
  salida.push(s.pausa
    ? { dia: d, lunes: s.lunes, pausa: s.pausa.nombre || "", vuelta: s.vuelta }
    : { dia: d, lunes: s.lunes, numero: s.numero, ciclo: s.ciclo, cocina: s.cocina,
        reparto: s.reparto, de: Object.fromEntries(T.personas.map((p) => [p, T.de(s, p)])) });
}
process.stdout.write(JSON.stringify(salida));
