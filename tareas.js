"use strict";
/* Cálculo de las tareas semanales a partir de tareas-datos.js. Sin pantalla: la usa app.js y se puede
   probar con Node (node scripts/probar_tareas.js). Fechas como texto AAAA-MM-DD, en hora local. */
const Tareas = (function () {
  const fecha = (s) => new Date(s + "T12:00:00");
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const sumar = (s, dias) => { const d = fecha(s); d.setDate(d.getDate() + dias); return iso(d); };
  const lunesDe = (s) => sumar(s, -((fecha(s).getDay() + 6) % 7));
  const mod = (a, n) => ((a % n) + n) % n;

  function crear(D) {
    const P = D.personas.length;
    const plazas = D.tareas.flatMap((t) => Array(t.plazas).fill(t.nombre));
    if (plazas.length !== P) throw new Error(`Hay ${plazas.length} plazas y ${P} personas: tienen que coincidir.`);
    const ref = lunesDe(D.referencia.lunes);

    const pausaDe = (lunes) => D.pausas.find((p) => lunes >= p.desde && lunes <= p.hasta) || null;

    /* Número de semana (contando sin pausas) de la semana que empieza ese lunes; null si está en pausa. */
    function numero(lunes) {
      if (pausaDe(lunes)) return null;
      let n = D.referencia.semana;
      if (lunes >= ref) { for (let l = sumar(ref, 7); l <= lunes; l = sumar(l, 7)) if (!pausaDe(l)) n++; }
      else { for (let l = lunes; l < ref; l = sumar(l, 7)) if (!pausaDe(l)) n--; }
      return n;
    }

    function semana(dia) {
      const lunes = lunesDe(dia), domingo = sumar(lunes, 6), pausa = pausaDe(lunes);
      if (pausa) return { lunes, domingo, pausa, vuelta: siguienteActiva(lunes) };
      const n = numero(lunes), giro = mod(n - 1, P);
      const reparto = D.tareas.map((t) => ({ tarea: t.nombre, personas: [] }));
      plazas.forEach((t, k) => reparto.find((r) => r.tarea === t).personas.push(D.personas[(k + giro) % P]));
      const g = mod(D.referencia.grupoCocina - 1 + n - D.referencia.semana, D.cocina.length);
      const cocina = { grupo: g + 1, personas: D.cocina[g].slice() };
      for (const p of D.permutas.filter((x) => x.lunes === lunes)) {
        const [a, b] = p.entre, cambia = (x) => (x === a ? b : x === b ? a : x);
        for (const r of reparto) r.personas = r.personas.map(cambia);
        cocina.personas = cocina.personas.map(cambia);
      }
      return { lunes, domingo, numero: n, ciclo: mod(n - 1, P) + 1, reparto, cocina };
    }

    function siguienteActiva(lunes) { let l = sumar(lunes, 7); while (pausaDe(l)) l = sumar(l, 7); return l; }

    /* Lo que le toca a una persona en una semana ya calculada. */
    function de(s, persona) {
      if (!s.reparto) return null;
      const r = s.reparto.find((x) => x.personas.includes(persona));
      return r && { tarea: r.tarea, con: r.personas.filter((x) => x !== persona), cocina: s.cocina.personas.includes(persona) };
    }

    return { personas: D.personas.slice(), semana, siguienteActiva, de, lunesDe, sumar };
  }
  return { crear, lunesDe, sumar, iso };
})();
if (typeof module !== "undefined") module.exports = Tareas;
