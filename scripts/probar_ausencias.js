// Comprueba quién cubre a quién:  node scripts/probar_ausencias.js
const assert = require("assert");
const Tareas = require("../tareas.js");
const T = Tareas.crear(require("../tareas-datos.js"));
const A = require("../ausencias.js").crear(require("../ausencias-datos.js"), T);

// Semana 11 (30 nov - 6 dic): Auxiliar y cine = Gorka; Henry hace Liturgia; Miguel y José Luis, pasillo habitaciones.
const s = T.semana("2026-11-30");
const aux = s.reparto.find((r) => r.tarea === "Auxiliar y cine").personas;
assert.deepStrictEqual(aux, ["Gorka"]);

const lista = [
  { id: "a", quien: "Henry", desde: "2026-12-02", hasta: "2026-12-04", por: "Henry" },
  { id: "b", quien: "Miguel", desde: "2026-11-25", hasta: "2026-12-01", por: "Nacho" },   // empieza antes: se recorta
  { id: "c", quien: "Jorge", desde: "2026-12-07", hasta: "2026-12-09" },                    // otra semana
  { id: "d", quien: "Mario", desde: "2026-12-01", hasta: "2026-12-02", anulada: "2026-12-01T10:00:00Z" },
];
const r = A.cubrir(s, lista);
assert.deepStrictEqual(r.auxiliares, ["Gorka"]);
assert.deepStrictEqual(r.cubrir.map((x) => [x.quien, x.tarea]), [["Miguel", "Pasillo habitaciones"], ["Henry", "Liturgia"]]);
assert.strictEqual(r.cubrir[0].desde, "2026-11-30"); assert.strictEqual(r.cubrir[0].hasta, "2026-12-01");
assert.deepStrictEqual(r.cubrir[0].con, ["José Luis"]);
assert.strictEqual(A.deSemana(lista, "2026-11-30").length, 2, "la anulada y la de otra semana no cuentan");
assert.strictEqual(A.cubrir(s, lista, "2026-12-02").cubrir.length, 1, "Miguel ya volvió el 2");
// Si falta el propio auxiliar, no se cubre a sí mismo y se avisa.
const r2 = A.cubrir(s, [{ id: "e", quien: "Gorka", desde: "2026-12-03", hasta: "2026-12-03" }]);
assert.strictEqual(r2.cubrir.length, 0); assert.strictEqual(r2.auxiliarFalta.length, 1);
// Semana en pausa (Navidad): nada que cubrir.
assert.deepStrictEqual(A.cubrir(T.semana("2026-12-21"), lista).cubrir, []);
// Validación.
assert.ok(A.error("", "2026-12-01", "2026-12-02")); assert.ok(A.error("Henry", "2026-12-03", "2026-12-02"));
assert.ok(A.error("Henry", "2026-12-01", "2027-03-01")); assert.strictEqual(A.error("Henry", "2026-12-01", "2026-12-01"), "");
console.log("Ausencias: todo bien");
