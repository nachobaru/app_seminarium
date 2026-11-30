"use strict";
/* Cálculo del calendario a partir de calendario-datos.js y cumpleanos-datos.js. Sin pantalla: la usa app.js
   y se puede probar con Node (node scripts/probar_calendario.js). Fechas como texto AAAA-MM-DD, en hora local. */
const Calendario = (function () {
  const fecha = (s) => new Date(s + "T12:00:00");
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const sumar = (s, dias) => { const d = fecha(s); d.setDate(d.getDate() + dias); return iso(d); };
  const entre = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
  const PRIORIDAD = ["festivo", "sinclase", "examenes", "ejercicios"];
  const TIPOS = {
    lectivo: "Lectivo", festivo: "Festivo o vacaciones", examenes: "Exámenes", ejercicios: "Ejercicios espirituales", sinclase: "Sin clase",
  };

  function crear(D, C) {
    const eventos = D.eventos.map((e) => ({ ...e, hasta: e.hasta || e.fecha })).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const cumples = C.slice().sort((a, b) => a.dia.localeCompare(b.dia) || a.nombre.localeCompare(b.nombre, "es"));

    const eventosDe = (f) => eventos.filter((e) => e.fecha <= f && f <= e.hasta);
    // 29 de febrero: en los años no bisiestos se celebra el 28.
    const cumplesDe = (f) => {
      const md = f.slice(5), bisiesto = fecha(f.slice(0, 4) + "-02-29").getMonth() === 1;
      return cumples.filter((c) => c.dia === md || (!bisiesto && md === "02-28" && c.dia === "02-29")).map((c) => c.nombre);
    };

    /* Color del día en la rejilla (solo de lunes a viernes); null si no tiene. */
    function tipoDia(f) {
      const dow = fecha(f).getDay();
      if (dow === 0 || dow === 6) return null;
      const tipos = eventosDe(f).map((e) => e.tipo).filter(Boolean);
      for (const t of PRIORIDAD) if (tipos.includes(t)) return t;
      return D.cuatrimestres.some((c) => c.inicio <= f && f <= c.fin) ? "lectivo" : null;
    }

    const dia = (f) => ({ fecha: f, tipo: tipoDia(f), eventos: eventosDe(f), cumples: cumplesDe(f) });

    /* Rejilla de un mes (m de 1 a 12): semanas de lunes a domingo; los días de fuera llevan fuera: true. */
    function mes(a, m) {
      const primero = `${a}-${String(m).padStart(2, "0")}-01`;
      let f = sumar(primero, -((fecha(primero).getDay() + 6) % 7));
      const semanas = [];
      do {
        const s = [];
        for (let i = 0; i < 7; i++, f = sumar(f, 1)) s.push({ ...dia(f), fuera: f.slice(0, 7) !== primero.slice(0, 7) });
        semanas.push(s);
      } while (f.slice(0, 7) === primero.slice(0, 7));
      return semanas;
    }

    /* Eventos que tocan un mes (empiezan, acaban o lo cruzan). */
    const eventosMes = (a, m) => {
      const ini = `${a}-${String(m).padStart(2, "0")}-01`, fin = sumar(sumar(ini, 31).slice(0, 8) + "01", -1);
      return eventos.filter((e) => e.fecha <= fin && e.hasta >= ini);
    };

    /* Próximos eventos que empiezan después de «desde» (sin incluirlo), en los «dias» siguientes. */
    const proximos = (desde, dias = 60, max = 5) =>
      eventos.filter((e) => e.fecha > desde && entre(desde, e.fecha) <= dias).slice(0, max);

    /* Próximos cumpleaños desde «desde» (incluido), con los días que faltan. Si el último día tiene
       varios, salen todos (así no se queda nadie fuera por el límite). */
    function proximosCumples(desde, max = 3) {
      const res = [];
      for (let i = 0; i < 366 && res.length < max; i++) {
        const f = sumar(desde, i);
        for (const n of cumplesDe(f)) res.push({ nombre: n, fecha: f, faltan: i });
      }
      return res;
    }

    return { dia, mes, eventosMes, proximos, proximosCumples, cumples, eventos, tipoDia, cumplesDe, eventosDe };
  }

  /* Calendario de cumpleaños en formato iCalendar (Google Calendar, Apple, Outlook…): un evento anual de día entero por persona. */
  function ics(C) {
    const limpio = (t) => String(t).replace(/[\\;,]/g, (c) => "\\" + c);
    const uid = (t) => t.normalize("NFD").replace(/[^\w]/g, "").toLowerCase();
    const l = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Seminario Metropolitano de Oviedo//Seminarium//ES", "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH", "X-WR-CALNAME:Cumpleaños del Seminario", "X-WR-TIMEZONE:Europe/Madrid", "REFRESH-INTERVAL;VALUE=DURATION:P1D",
      "X-PUBLISHED-TTL:P1D"];
    for (const c of C) {
      const [mm, dd] = c.dia.split("-"), inicio = `2026${mm}${dd}`;
      const fin = iso(new Date(2026, +mm - 1, +dd + 1)).replace(/-/g, "");
      l.push("BEGIN:VEVENT", `UID:cumple-${uid(c.nombre)}-${mm}${dd}@seminarium`, "DTSTAMP:20261130T000000Z",
        `DTSTART;VALUE=DATE:${inicio}`, `DTEND;VALUE=DATE:${fin}`, "RRULE:FREQ=YEARLY", `SUMMARY:${limpio("Cumpleaños de " + c.nombre)}`,
        "TRANSP:TRANSPARENT", "END:VEVENT");
    }
    l.push("END:VCALENDAR");
    return l.join("\r\n") + "\r\n";
  }

  return { crear, ics, iso, sumar, entre, TIPOS };
})();
if (typeof module !== "undefined") module.exports = Calendario;
