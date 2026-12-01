// Comprueba el estado de las lavadoras:  node scripts/probar_lavadoras.js
// Los mismos casos están en el reloj (LavadorasTest.kt): si cambias uno, cambia el otro.
const assert = require("assert");
const L = require("../lavadoras.js");
const D = require("../lavadoras-datos.js");

const t = (hm) => Date.parse(`2026-12-01T${hm}:00Z`);
const reg = { quien: "Nacho", programa: "Mixto", minutos: 60, inicio: "2026-12-01T10:00:00.000Z", fin: "2026-12-01T11:00:00.000Z", sacada: "" };

assert.deepStrictEqual(L.estado(undefined, t("10:00"), D), { estado: "libre" });
let e = L.estado(reg, t("10:15"), D);
assert.strictEqual(e.estado, "en_marcha"); assert.strictEqual(e.faltan, 45); assert.strictEqual(e.progreso, 0.25);
assert.strictEqual(e.quien, "Nacho"); assert.strictEqual(e.programa, "Mixto");
assert.strictEqual(L.estado(reg, t("10:59") + 30000, D).faltan, 1, "medio minuto: queda 1 min");
e = L.estado(reg, t("11:00"), D); assert.strictEqual(e.estado, "terminada"); assert.strictEqual(e.desde, 0);
e = L.estado(reg, t("11:14"), D); assert.strictEqual(e.estado, "terminada");
e = L.estado(reg, t("11:15"), D); assert.strictEqual(e.estado, "ropa_dentro"); assert.strictEqual(e.desde, 15);
assert.strictEqual(L.estado(reg, t("16:59"), D).estado, "ropa_dentro");
assert.strictEqual(L.estado(reg, t("17:00"), D).estado, "libre", "a las 6 h se da por libre");
assert.strictEqual(L.estado({ ...reg, sacada: "2026-12-01T10:30:00.000Z" }, t("10:40"), D).estado, "libre");
assert.strictEqual(L.estado({ ...reg, fin: "" }, t("10:40"), D).estado, "libre");

const todas = L.todas(D, { 2: reg }, t("10:30"));
assert.deepStrictEqual(todas.map((x) => x.estado), ["libre", "en_marcha"]);
assert.strictEqual(todas[1].maquina.nombre, "Lavadora 2");

assert.strictEqual(L.duracion(45), "45 min"); assert.strictEqual(L.duracion(60), "1 h"); assert.strictEqual(L.duracion(80), "1 h 20 min");

// Los datos: ids únicos y válidos para el script, programas con minutos.
const ids = D.maquinas.map((m) => m.id);
assert.strictEqual(new Set(ids).size, ids.length, "ids repetidos");
for (const m of D.maquinas) {
  assert.ok(/^[\w-]{1,20}$/.test(m.id), m.id);
  for (const p of m.programas || []) assert.ok(p.minutos >= 1 && p.minutos <= 600, m.id + " " + p.nombre);
}
console.log("Lavadoras: todo bien.");
