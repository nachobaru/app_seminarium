"use strict";
/* Datos del calendario (los mantiene Nacho). Es lo único que hay que tocar cuando cambie algo;
   la vista la pinta calendario.js. Tras editar, sube VERSION en sw.js.

   Fechas como texto AAAA-MM-DD. Cada evento puede durar varios días («hasta», incluido).
   «tipo» colorea los días de lunes a viernes en la rejilla, como el Word del ISET:
     festivo (rojo: festivos y vacaciones), examenes (verde), ejercicios (amarillo) y sinclase (sin color).
   Entre «inicio» y «fin» de cada cuatrimestre, los días laborables sin tipo son lectivos (azul).
   Si coinciden varios tipos, manda festivo > sinclase > examenes > ejercicios.
   «verificar: true» marca lo que no está claro en el original (sale con un aviso). */
const CALENDARIO_DATOS = {
  // Fuente: «ISET-Calendario 2026-27.docx» (Instituto Superior de Estudios Teológicos de Oviedo).
  curso: "2026-2027",
  cuatrimestres: [
    { inicio: "2026-09-22", fin: "2027-01-15" },
    { inicio: "2027-02-01", fin: "2027-05-21" },
  ],

  eventos: [
    // Julio 2026
    { fecha: "2026-07-01", hasta: "2026-07-31", texto: "Matrícula y solicitud de convalidaciones para el curso 2026-2027" },
    // Septiembre 2026
    { fecha: "2026-09-08", tipo: "festivo", texto: "Día de Asturias", nota: "Sale en rojo en la rejilla del ISET, pero no en su lista." },
    { fecha: "2026-09-14", hasta: "2026-09-18", tipo: "ejercicios", texto: "Ejercicios Espirituales de los seminaristas" },
    { fecha: "2026-09-21", tipo: "festivo", texto: "No lectivo. Festividad de san Mateo" },
    { fecha: "2026-09-22", texto: "Comienzo de las clases" },
    { fecha: "2026-09-24", tipo: "festivo", texto: "No lectivo. Actos de inauguración de curso" },
    // Octubre 2026
    { fecha: "2026-10-05", tipo: "sinclase", texto: "Sin clase según la rejilla del ISET", verificar: true,
      nota: "En el Word este lunes sale en blanco y la lista no lo explica." },
    { fecha: "2026-10-12", tipo: "festivo", texto: "No lectivo. Nuestra Señora del Pilar" },
    // Noviembre 2026
    { fecha: "2026-11-02", tipo: "festivo", texto: "No lectivo por traslado de la fiesta de Todos los Santos" },
    { fecha: "2026-11-25", tipo: "festivo", texto: "No lectivo. Actos de la festividad de santa Catalina de Alejandría (en Santander)" },
    // Diciembre 2026
    { fecha: "2026-12-07", tipo: "festivo", texto: "No lectivo por traslado del Día de la Constitución" },
    { fecha: "2026-12-08", tipo: "festivo", texto: "No lectivo. Inmaculada Concepción" },
    { fecha: "2026-12-18", texto: "Último día de clase antes de Navidad. Fin de la matrícula para los exámenes extraordinarios de enero" },
    { fecha: "2026-12-19", hasta: "2027-01-07", tipo: "festivo", texto: "Vacaciones de Navidad" },
    // Enero 2027
    { fecha: "2027-01-08", texto: "Se retoman las clases del primer cuatrimestre" },
    { fecha: "2027-01-15", texto: "Fin de las clases del primer cuatrimestre" },
    { fecha: "2027-01-18", hasta: "2027-01-29", tipo: "examenes", texto: "Exámenes finales del primer cuatrimestre y extraordinarios" },
    { fecha: "2027-01-28", tipo: "festivo", texto: "No lectivo. Actos de la festividad de santo Tomás de Aquino" },
    // Febrero 2027
    { fecha: "2027-02-01", texto: "Comienzan las clases del segundo cuatrimestre" },
    { fecha: "2027-02-03", texto: "Fin del plazo de entrega de notas y firma de actas", verificar: true,
      nota: "El Word pone «3 M», pero el 3 de febrero de 2027 es miércoles." },
    { fecha: "2027-02-08", tipo: "festivo", texto: "No lectivo (puente)" },
    { fecha: "2027-02-09", tipo: "festivo", texto: "No lectivo. Carnaval" },
    { fecha: "2027-02-10", tipo: "festivo", texto: "No lectivo. Miércoles de Ceniza" },
    // Marzo y abril 2027
    { fecha: "2027-03-19", tipo: "festivo", texto: "No lectivo. San José" },
    { fecha: "2027-03-20", hasta: "2027-04-04", tipo: "festivo", texto: "Vacaciones de Semana Santa" },
    { fecha: "2027-04-05", texto: "Se reanudan las clases" },
    // Mayo 2027
    { fecha: "2027-05-01", texto: "San José Obrero" },
    { fecha: "2027-05-16", texto: "Solemnidad de Pentecostés" },
    { fecha: "2027-05-18", tipo: "festivo", texto: "No lectivo. Martes de Campo" },
    { fecha: "2027-05-20", tipo: "festivo", texto: "No lectivo. Jesucristo Sumo y Eterno Sacerdote. Bodas sacerdotales" },
    { fecha: "2027-05-21", texto: "Fin de las clases del segundo cuatrimestre" },
    { fecha: "2027-05-24", hasta: "2027-06-11", tipo: "examenes", texto: "Exámenes ordinarios" },
    // Junio 2027
    { fecha: "2027-06-16", texto: "Fin del plazo de entrega de notas y firma de actas de los exámenes ordinarios" },
    { fecha: "2027-06-21", hasta: "2027-06-25", tipo: "examenes", texto: "Exámenes extraordinarios" },
    { fecha: "2027-06-30", texto: "Fin del plazo de entrega de notas y firma de actas de los exámenes extraordinarios" },
    // Julio 2027
    { fecha: "2027-07-01", texto: "Comienza la matrícula y solicitud de convalidaciones para el curso 2027-2028" },
    { fecha: "2027-07-05", hasta: "2027-07-09", tipo: "examenes", texto: "Examen de grado (convocatoria ordinaria)" },
    { fecha: "2027-07-26", hasta: "2027-07-30", tipo: "examenes", texto: "Examen de grado (convocatoria extraordinaria)" },
  ],
};
if (typeof module !== "undefined") module.exports = CALENDARIO_DATOS;
