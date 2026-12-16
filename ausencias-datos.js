"use strict";
/* Datos del módulo Ausencias (los mantiene Nacho). Quién falta y cuándo no va aquí: se guarda en una hoja de
   Google con el script scripts/ausencias-script.gs, para que todos lo vean al momento. Tras editar este
   fichero, sube VERSION en sw.js. */
const AUSENCIAS_DATOS = {
  // URL de la «Aplicación web» del script (acaba en /exec). Vacía: el módulo no sale hasta montarlo.
  script_url: "https://script.google.com/macros/s/AKfycbwT6gy7fcrqXVRhuwiuY3jdLSNYb8Bd9xjiknO-ujdwXcOK3pGHlt9W-l-RZ0pasVIO/exec",

  // La tarea (de tareas-datos.js) cuya persona de la semana cubre a los que faltan.
  auxiliar: "Auxiliar y cine",

  // Máximo de días que dura una ausencia que se apunta de una vez.
  max_dias: 60,
};
if (typeof module !== "undefined") module.exports = AUSENCIAS_DATOS;
