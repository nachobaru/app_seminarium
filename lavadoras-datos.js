"use strict";
/* Datos del módulo Lavadoras (los mantiene Nacho). Lo que pasa en cada máquina (quién la ha puesto y cuándo
   acaba) no va aquí: se guarda en una hoja de Google con el script scripts/lavadoras-script.gs, para que todos
   vean lo mismo al momento. Tras editar este fichero, sube VERSION en sw.js.

   Para añadir una secadora (o el tendedero), copia una máquina, ponle otro id y tipo: "secadora".
   El id va en el QR pegado en la máquina (…/app_seminarium/#lavadora/ID): si lo cambias, hay que reimprimirlo. */
const LAVADORAS_DATOS = {
  // URL de la «Aplicación web» del script (acaba en /exec). Vacía: el módulo explica que falta montarlo.
  script_url: "https://script.google.com/macros/s/AKfycbwNJvvr04b1qAAPM4jDNHJelARS9OvQX97KXW2fieEWatWWY23DdZnc9DBumGvMCIv0Xg/exec",

  // Cuando acaba un programa sale «Terminada». Si pasados estos minutos nadie ha dicho «Ya la he sacado»,
  // sale «Ropa dentro» en rojo, para que el dueño se acuerde.
  aviso_ropa_dentro: 15,
  // Pasadas estas horas desde que acabó, se da por libre aunque nadie lo haya marcado.
  libre_tras_horas: 6,

  maquinas: [
    {
      id: "1", nombre: "Lavadora 1", tipo: "lavadora",
      // Programas con su duración en minutos (la que marca la lavadora). Siempre se puede elegir «Otro» y poner los minutos.
      programas: [
        { nombre: "Rápido", minutos: 30 },
        { nombre: "Mixto", minutos: 60 },
        { nombre: "Sintéticos", minutos: 75 },
        { nombre: "Algodón", minutos: 120 },
      ],
    },
    {
      id: "2", nombre: "Lavadora 2", tipo: "lavadora",
      programas: [
        { nombre: "Rápido", minutos: 30 },
        { nombre: "Mixto", minutos: 60 },
        { nombre: "Sintéticos", minutos: 75 },
        { nombre: "Algodón", minutos: 120 },
      ],
    },
  ],
};
if (typeof module !== "undefined") module.exports = LAVADORAS_DATOS;
