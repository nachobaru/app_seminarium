"use strict";
/* Estado de cada lavadora a partir de lo que guarda la hoja de Google (scripts/lavadoras-script.gs).
   Sin pantalla: la usa app.js y se prueba con Node (node scripts/probar_lavadoras.js).
   El reloj (reloj/.../datos/Lavadoras.kt) hace lo mismo: si cambias las reglas, cámbialas allí también. */
const Lavadoras = (function () {
  const MIN = 60000;

  /* reg: { quien, programa, minutos, inicio, fin, sacada } (fechas ISO) o nada. ahora: milisegundos.
     Devuelve { estado, quien, programa, inicio, fin, faltan, desde, progreso }:
       libre       nadie la usa (o ya la sacaron, o hace mucho que acabó)
       en_marcha   lavando: faltan = minutos que quedan (redondeando hacia arriba)
       terminada   ha acabado hace menos de aviso_ropa_dentro minutos: desde = minutos desde que acabó
       ropa_dentro ha acabado hace más y nadie ha dicho «Ya la he sacado» */
  function estado(reg, ahora, D) {
    const libre = { estado: "libre" };
    if (!reg || !reg.fin || reg.sacada) return libre;
    const fin = Date.parse(reg.fin), inicio = Date.parse(reg.inicio);
    if (isNaN(fin)) return libre;
    const base = { quien: reg.quien || "", programa: reg.programa || "", inicio, fin };
    if (ahora < fin) {
      const total = fin - (isNaN(inicio) ? fin : inicio);
      return { ...base, estado: "en_marcha", faltan: Math.ceil((fin - ahora) / MIN),
        progreso: total > 0 ? Math.min(1, Math.max(0, (ahora - inicio) / total)) : 0 };
    }
    const desde = Math.floor((ahora - fin) / MIN);
    if (desde >= (D.libre_tras_horas || 6) * 60) return libre;
    return { ...base, estado: desde >= (D.aviso_ropa_dentro ?? 15) ? "ropa_dentro" : "terminada", desde, progreso: 1 };
  }

  /* Todas las máquinas de los datos, en su orden, con su estado. */
  function todas(D, maquinasHoja, ahora) {
    return D.maquinas.map((m) => ({ maquina: m, ...estado((maquinasHoja || {})[m.id], ahora, D) }));
  }

  /* Minutos en texto: «45 min», «1 h», «1 h 20 min». */
  function duracion(min) {
    const h = Math.floor(min / 60), m = min % 60;
    return h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`;
  }

  return { estado, todas, duracion };
})();
if (typeof module !== "undefined") module.exports = Lavadoras;
