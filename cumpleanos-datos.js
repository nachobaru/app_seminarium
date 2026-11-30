"use strict";
/* Cumpleaños de la comunidad (los mantiene Nacho). Tras editar, sube VERSION en sw.js.
   Fuente: «cumpleaños 2025-2026.pdf» (Curso 2026-2027). La web es pública: solo nombre de pila y,
   si hay dos iguales, la inicial del apellido. «dia» es MM-DD (mes y día, sin año). */
const CUMPLEANOS_DATOS = [
  { nombre: "Ignacio", dia: "01-02" },
  { nombre: "Fernando", dia: "01-21" },
  { nombre: "Alvin", dia: "01-22" },
  { nombre: "Alberto", dia: "03-06" },
  { nombre: "D. José Antonio", dia: "03-29" },
  { nombre: "Miguel", dia: "04-09" },
  { nombre: "Juan Manuel", dia: "05-03" },
  { nombre: "Ricardo", dia: "05-13" },
  { nombre: "Elmer", dia: "05-20" },
  { nombre: "Daniel", dia: "06-15" },
  { nombre: "Odorico", dia: "07-19" },
  { nombre: "D. Jaime", dia: "07-31" },
  { nombre: "Samuel C.", dia: "07-31" },
  { nombre: "Pelayo", dia: "08-02" },
  { nombre: "Gorka", dia: "08-13" },
  { nombre: "Álvaro", dia: "08-23" },
  { nombre: "Jorge", dia: "08-26" },
  { nombre: "José Luis", dia: "09-10" },
  { nombre: "Mario", dia: "09-11" },
  { nombre: "Nelsin", dia: "09-13" },
  { nombre: "Henry", dia: "10-01" },
  { nombre: "Samuel R.", dia: "10-06" },
  { nombre: "D. Juan Ignacio", dia: "12-30" },
];
if (typeof module !== "undefined") module.exports = CUMPLEANOS_DATOS;
