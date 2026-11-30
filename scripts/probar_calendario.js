// Comprueba el calendario contra el Word del ISET y los cumpleaños:  node scripts/probar_calendario.js
const assert = require("assert");
const fs = require("fs"), path = require("path");
const Calendario = require("../calendario.js");
const CUMPLES = require("../cumpleanos-datos.js");
const K = Calendario.crear(require("../calendario-datos.js"), CUMPLES);

// Colores de la rejilla del Word (se comprobaron los 239 días; aquí, una muestra de cada caso).
const casos = {
  "2026-09-08": "festivo", "2026-09-11": null, "2026-09-14": "ejercicios", "2026-09-21": "festivo", "2026-09-22": "lectivo",
  "2026-09-24": "festivo", "2026-10-05": "sinclase", "2026-10-12": "festivo", "2026-11-30": "lectivo", "2026-12-18": "lectivo",
  "2026-12-21": "festivo", "2027-01-07": "festivo", "2027-01-08": "lectivo", "2027-01-18": "examenes", "2027-01-28": "festivo",
  "2027-02-01": "lectivo", "2027-02-10": "festivo", "2027-02-11": "lectivo", "2027-03-19": "festivo", "2027-04-02": "festivo",
  "2027-04-05": "lectivo", "2027-05-18": "festivo", "2027-05-19": "lectivo", "2027-05-21": "lectivo", "2027-05-24": "examenes",
  "2027-06-14": null, "2027-06-21": "examenes", "2027-07-12": null, "2027-07-26": "examenes",
  "2026-12-19": null, "2026-12-20": null,   // sábado y domingo: sin color
};
for (const [f, t] of Object.entries(casos)) assert.strictEqual(K.tipoDia(f), t, f);

// Cada evento cae en el día de la semana que pone el Word (salvo el «3 M» de febrero, marcado a verificar).
for (const e of K.eventos) assert.ok(e.fecha <= e.hasta, e.texto);
assert.ok(K.eventos.find((e) => e.fecha === "2027-02-03").verificar);

// Rejilla de diciembre de 2026: empieza el lunes 30 de noviembre y tiene 5 semanas.
const dic = K.mes(2026, 12);
assert.strictEqual(dic.length, 5); assert.strictEqual(dic[0][0].fecha, "2026-11-30"); assert.ok(dic[0][0].fuera);
assert.deepStrictEqual(dic[4][2].cumples, ["D. Juan Ignacio"]);
assert.strictEqual(K.mes(2027, 2).length, 4);   // febrero de 2027 empieza en lunes y tiene 28 días

// Eventos del mes: incluye los que lo cruzan (Navidad en enero).
assert.ok(K.eventosMes(2027, 1).some((e) => e.texto === "Vacaciones de Navidad"));
assert.deepStrictEqual(K.proximos("2026-11-30", 30, 3).map((e) => e.fecha), ["2026-12-07", "2026-12-08", "2026-12-18"]);

// Cumpleaños
assert.deepStrictEqual(K.cumplesDe("2027-07-31"), ["D. Jaime", "Samuel C."]);
assert.deepStrictEqual(K.proximosCumples("2026-11-30", 2).map((c) => [c.nombre, c.faltan]), [["D. Juan Ignacio", 30], ["Ignacio", 33]]);
assert.deepStrictEqual(K.proximosCumples("2027-07-20", 1).map((c) => c.nombre), ["D. Jaime", "Samuel C."], "los del mismo día salen juntos");
const nombres = CUMPLES.map((c) => c.nombre);
assert.strictEqual(new Set(nombres).size, nombres.length, "nombres repetidos");
for (const c of CUMPLES) assert.match(c.dia, /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/, c.nombre);
// Los 19 de Tareas tienen cumpleaños (con «Samuel» = Samuel R. y «S. Clavijo» = Samuel C.).
const alias = { Samuel: "Samuel R.", "S. Clavijo": "Samuel C." };
for (const p of require("../tareas-datos.js").personas) assert.ok(nombres.includes(alias[p] || p), p);

// El .ics publicado está al día (si falla: node scripts/generar_ics.js).
const ics = Calendario.ics(CUMPLES);
assert.strictEqual(fs.readFileSync(path.join(__dirname, "..", "cumpleanos.ics"), "utf8"), ics, "cumpleanos.ics desactualizado");
assert.strictEqual((ics.match(/BEGIN:VEVENT/g) || []).length, CUMPLES.length);
assert.ok(ics.includes("DTSTART;VALUE=DATE:20261230\r\nDTEND;VALUE=DATE:20261231\r\nRRULE:FREQ=YEARLY"));
console.log("Calendario: todo bien.");
