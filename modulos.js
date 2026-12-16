"use strict";
/* Módulos de Seminarium (la pantalla «Hoy» es fija y va siempre arriba). Para añadir uno nuevo, añade una entrada aquí.
   - url: dirección de la app (relativa: todas viven en https://nachobaru.github.io/).
   - ocultable: cada uno puede quitar la tarjeta de su portada en Ajustes.
   - proximamente: sale atenuada, sin enlace.
   No cambies las direcciones de las apps: sus datos guardados dependen de ellas. */
const MODULOS = [
  { id: "liturgia", nombre: "Liturgia", desc: "Hoja de liturgia semanal: celebraciones, himnos y cantos.",
    icono: "libro", url: "../app_semiliturgy/", ocultable: true },
  /* Horas escondida de momento (16-dic-2026): los datos de Breviarium fallan en Adviento (antífonas y lecturas de misa).
     La pantalla sigue funcionando en #horas; para volver a mostrar la tarjeta, descomenta esta línea.
  { id: "horas", nombre: "Horas", desc: "Liturgia de las Horas y lecturas de la misa de cada día.", icono: "horas",
    url: "#horas", ocultable: true }, */
  { id: "trayectos", nombre: "Trayectos", desc: "Viajes pastorales y pago de la gasolina.", icono: "coche",
    url: "../app_seminarytrips/", ocultable: true },
  { id: "tareas", nombre: "Tareas", desc: "Encargos semanales de la comunidad.", icono: "lista",
    url: "#tareas", ocultable: true },
  { id: "calendario", nombre: "Calendario", desc: "Calendario del ISET y cumpleaños de la comunidad.", icono: "calendario",
    url: "#calendario", ocultable: true },
  { id: "lavadoras", nombre: "Lavadoras", desc: "Quién ha puesto cada lavadora y cuándo acaba.", icono: "lavadora",
    url: "#lavadoras", ocultable: true },
  { id: "academia", nombre: "Academia", desc: "Latín, Lógica, Filosofía Antigua, Música, Biblia y Griego: guías, ejercicios y tests.",
    icono: "birrete", url: "../app_seminarium_academy/", ocultable: true },
];

/* Dónde está la hoja de la semana que publica Liturgia (hoy.json lo genera su GitHub Action). */
const HOY_JSON = "../app_semiliturgy/hoy.json";
