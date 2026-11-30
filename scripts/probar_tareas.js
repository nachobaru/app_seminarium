// Comprueba el cálculo de las tareas contra el Excel «Tareas Semanales 2026»:  node scripts/probar_tareas.js
const assert = require("assert");
const Tareas = require("../tareas.js");
const T = Tareas.crear(require("../tareas-datos.js"));

// Filas 11 y 12 del Excel, columna a columna (Liturgia … Chantre).
const FILA = {
  11: ["Henry", "Miguel", "José Luis", "Jorge", "Samuel", "Elmer", "Ricardo", "Juan Manuel", "S. Clavijo", "Mario",
    "Fernando", "Nelsin", "Odorico", "Álvaro", "Alvin", "Alberto", "Ignacio", "Gorka", "Daniel"],
  12: ["Miguel", "José Luis", "Jorge", "Samuel", "Elmer", "Ricardo", "Juan Manuel", "S. Clavijo", "Mario", "Fernando",
    "Nelsin", "Odorico", "Álvaro", "Alvin", "Alberto", "Ignacio", "Gorka", "Daniel", "Henry"],
};
const fila = (s) => s.reparto.flatMap((r) => r.personas);

let s = T.semana("2026-11-30");
assert.strictEqual(s.numero, 11); assert.deepStrictEqual(fila(s), FILA[11]); assert.strictEqual(s.cocina.grupo, 5);
assert.deepStrictEqual(T.semana("2026-12-06"), s, "el domingo sigue siendo la misma semana");
s = T.semana("2026-12-09");
assert.strictEqual(s.numero, 12); assert.deepStrictEqual(fila(s), FILA[12]); assert.strictEqual(s.cocina.grupo, 6);
s = T.semana("2026-12-14"); assert.strictEqual(s.numero, 13); assert.strictEqual(s.cocina.grupo, 1);
assert.strictEqual(s.reparto[0].personas[0], "José Luis");
for (const d of ["2026-12-21", "2026-12-28", "2027-01-04", "2027-01-08"]) {
  s = T.semana(d); assert.ok(s.pausa, d + " en pausa"); assert.strictEqual(s.vuelta, "2027-01-11");
}
s = T.semana("2027-01-11"); assert.strictEqual(s.numero, 14); assert.strictEqual(s.cocina.grupo, 2);
assert.strictEqual(s.reparto[0].personas[0], "Jorge");
// Ciclo de 19: la semana 20 repite la 1 (Mario en Liturgia).
s = T.semana(Tareas.sumar("2027-01-11", 7 * 6)); assert.strictEqual(s.numero, 20); assert.strictEqual(s.ciclo, 1);
assert.strictEqual(s.reparto[0].personas[0], "Mario");
// Hacia atrás: la semana 1 (sin pausas por medio) es la del 21 de septiembre, con la fila 1 del Excel.
s = T.semana("2026-09-21"); assert.strictEqual(s.numero, 1); assert.strictEqual(s.reparto[0].personas[0], "Mario");
assert.deepStrictEqual(T.de(T.semana("2026-11-30"), "Mario"), { tarea: "Pasillo planta baja", con: ["Fernando"], cocina: false });
assert.deepStrictEqual(T.de(T.semana("2026-11-30"), "Gorka"), { tarea: "Auxiliar y cine", con: [], cocina: true });
// Permutas
const D = JSON.parse(JSON.stringify(require("../tareas-datos.js")));
D.permutas = [{ lunes: "2026-11-30", entre: ["Henry", "Gorka"] }];
s = Tareas.crear(D).semana("2026-11-30");
assert.deepStrictEqual(s.reparto[0].personas, ["Gorka"]); assert.ok(s.cocina.personas.includes("Henry"));
// Cada persona está en un solo grupo de cocina y todos los nombres existen.
const enCocina = require("../tareas-datos.js").cocina.flat();
assert.deepStrictEqual([...enCocina].sort(), [...T.personas].sort());
console.log("Tareas: todo correcto.");
