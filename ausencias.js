"use strict";
/* Quién falta y a quién le toca cubrirlo. Sin pantalla: la usa app.js y se prueba con Node
   (node scripts/probar_ausencias.js). Las ausencias vienen de la hoja de Google (scripts/ausencias-script.gs):
   { id, quien, desde, hasta, por }, con fechas AAAA-MM-DD (ambas incluidas). El auxiliar de la semana es quien
   tiene la tarea D.auxiliar en el reparto de tareas.js: él cubre la tarea de cada uno que falta. */
const Ausencias = (function () {
  const TareasM = typeof Tareas !== "undefined" ? Tareas : require("./tareas.js");
  const FECHA = /^\d{4}-\d{2}-\d{2}$/;

  function crear(D, T) {
    /* Ausencias que tocan la semana que empieza ese lunes, recortadas a ella y ordenadas. */
    function deSemana(lista, lunes) {
      const domingo = TareasM.sumar(lunes, 6);
      return (lista || [])
        .filter((a) => a && !a.anulada && FECHA.test(a.desde) && FECHA.test(a.hasta) && a.desde <= domingo && a.hasta >= lunes)
        .map((a) => {
          const desde = a.desde < lunes ? lunes : a.desde, hasta = a.hasta > domingo ? domingo : a.hasta;
          return { id: a.id, quien: a.quien, por: a.por || "", desde, hasta, completa: desde === lunes && hasta === domingo };
        })
        .sort((a, b) => a.desde.localeCompare(b.desde) || a.quien.localeCompare(b.quien, "es"));
    }

    /* Para una semana ya calculada (T.semana): quiénes son los auxiliares y qué tienen que cubrir.
       desdeDia (opcional): se ignoran las ausencias que acabaron antes de ese día.
       Devuelve { auxiliares, cubrir: [{ id, quien, tarea, con, cocina, desde, hasta }], auxiliarFalta: [ausencia] }. */
    function cubrir(s, lista, desdeDia) {
      const vacio = { auxiliares: [], cubrir: [], auxiliarFalta: [] };
      if (!s.reparto) return vacio;
      const aux = (s.reparto.find((r) => r.tarea === D.auxiliar) || { personas: [] }).personas;
      const ausentes = deSemana(lista, s.lunes).filter((a) => !desdeDia || a.hasta >= desdeDia);
      const res = { auxiliares: aux.slice(), cubrir: [], auxiliarFalta: ausentes.filter((a) => aux.includes(a.quien)) };
      for (const a of ausentes) {
        if (aux.includes(a.quien)) continue;
        const t = T.de(s, a.quien);
        if (t) res.cubrir.push({ id: a.id, quien: a.quien, tarea: t.tarea, con: t.con, cocina: t.cocina, desde: a.desde, hasta: a.hasta });
      }
      return res;
    }

    /* Comprueba lo que se va a apuntar; devuelve un texto de error o "". */
    function error(quien, desde, hasta) {
      if (!T.personas.includes(quien)) return "Elige quién falta.";
      if (!FECHA.test(desde || "") || !FECHA.test(hasta || "")) return "Pon las dos fechas.";
      if (hasta < desde) return "El último día no puede ser anterior al primero.";
      if (hasta > TareasM.sumar(desde, (D.max_dias || 60) - 1)) return `Como mucho ${D.max_dias || 60} días de una vez.`;
      return "";
    }

    return { deSemana, cubrir, error };
  }
  return { crear };
})();
if (typeof module !== "undefined") module.exports = Ausencias;
