"use strict";
/* Datos de las tareas semanales (los mantiene Nacho). Es lo único que hay que tocar cuando cambie algo;
   el reparto de cada semana lo calcula tareas.js. Tras editar, sube VERSION en sw.js.

   Cómo rota (igual que el Excel «Tareas Semanales 2026»): las plazas van en el orden de TAREAS y la
   semana 1 se reparten en el orden de PERSONAS. Cada semana todos avanzan una plaza hacia atrás
   (quien hacía Liturgia pasa a Chantre). Tras la semana 19 vuelve a empezar.
   Las semanas van de lunes a domingo. Una semana cuyo lunes cae dentro de una PAUSA no cuenta: la rotación
   se para y sigue donde iba al volver. */
const TAREAS_DATOS = {
  // Semana de referencia: el lunes en que empezó la semana indicada (sin contar pausas desde ahí).
  referencia: { lunes: "2026-11-30", semana: 11, grupoCocina: 5 },

  // Orden de la semana 1 (fila 1 del Excel, de izquierda a derecha).
  personas: ["Mario", "Fernando", "Nelsin", "Odorico", "Álvaro", "Alvin", "Alberto", "Ignacio", "Gorka", "Daniel",
    "Henry", "Miguel", "José Luis", "Jorge", "Samuel", "Elmer", "Ricardo", "Juan Manuel", "S. Clavijo"],

  // Tareas en el orden de las columnas; «plazas» es cuántos la hacen. La suma tiene que ser igual al número de personas.
  tareas: [
    { nombre: "Liturgia", plazas: 1 },
    { nombre: "Pasillo habitaciones", plazas: 2 },
    { nombre: "Escalera madera y ascensor", plazas: 2 },
    { nombre: "Sala de limpieza", plazas: 1 },
    { nombre: "Capilla y sacristía", plazas: 1 },
    { nombre: "Sala común", plazas: 2 },
    { nombre: "Pasillo planta baja", plazas: 2 },
    { nombre: "Carro", plazas: 1 },
    { nombre: "Basura", plazas: 1 },
    { nombre: "Lavandería y pasillo", plazas: 2 },
    { nombre: "Escalera principal", plazas: 2 },
    { nombre: "Auxiliar y cine", plazas: 1 },
    { nombre: "Chantre", plazas: 1 },
  ],

  // Cocina: un grupo por semana, en este orden. Los nombres, como en «personas».
  cocina: [
    ["Fernando", "Odorico", "Alberto"],
    ["Álvaro", "Ignacio", "José Luis"],
    ["Miguel", "Samuel", "Nelsin", "S. Clavijo"],
    ["Alvin", "Henry", "Jorge"],
    ["Gorka", "Daniel", "Elmer"],
    ["Mario", "Ricardo", "Juan Manuel"],
  ],

  // Vacaciones: del primer al último día (ambos incluidos).
  pausas: [
    { desde: "2026-12-19", hasta: "2027-01-08", nombre: "Navidad" },
  ],

  // Cambios puntuales: en la semana que empieza ese lunes, las dos personas se intercambian todo
  // (tarea y cocina). Ejemplo: { lunes: "2026-12-07", entre: ["Jorge", "Samuel"] }
  permutas: [
  ],
};
if (typeof module !== "undefined") module.exports = TAREAS_DATOS;
