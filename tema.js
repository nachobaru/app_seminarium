"use strict";
/* Botón de modo claro/oscuro. La elección se guarda en «seminarium.tema», común a Seminarium, Liturgia y
   Trayectos (viven en el mismo sitio). Sin elegir, sigue al dispositivo. La hoja impresa no cambia.
   Color de la app (Granate, Azul o Verde): se elige en Ajustes y se guarda en «seminarium.paleta», que leen también
   Liturgia, Trayectos y la Academia. Granate es el de siempre: sin nada guardado. */
const PALETAS = [
  { id: "granate", nombre: "Granate" },
  { id: "azul", nombre: "Azul" },
  { id: "verde", nombre: "Verde" },
];
(function () {
  const raiz = document.documentElement, movil = matchMedia("(prefers-color-scheme: dark)");
  const boton = document.getElementById("btn-tema");
  const meta = document.querySelector('meta[name="theme-color"]');
  function aplicar() {
    const efectivo = raiz.dataset.tema || (movil.matches ? "oscuro" : "claro");
    raiz.dataset.temaEfectivo = efectivo;
    if (boton) boton.setAttribute("aria-label", efectivo === "oscuro" ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
    // La barra del navegador, del color de la cabecera
    const c = getComputedStyle(raiz).getPropertyValue("--cab-b").trim();
    if (meta && c) meta.content = c;
  }
  // Dentro de la app de Android: la parte nativa (barras, widget, avisos) sigue el color elegido.
  function avisarApp(id) { try { if (window.SeminariumAndroid && SeminariumAndroid.paleta) SeminariumAndroid.paleta(id || ""); } catch (e) { /* nada */ } }
  avisarApp(raiz.dataset.paleta);
  if (boton) boton.addEventListener("click", () => {
    raiz.dataset.tema = raiz.dataset.temaEfectivo === "oscuro" ? "claro" : "oscuro";
    try { localStorage.setItem("seminarium.tema", raiz.dataset.tema); } catch (e) { /* nada */ }
    aplicar();
  });
  movil.addEventListener("change", aplicar);
  aplicar();

  // Selector de color en Ajustes (si la página lo tiene)
  const caja = document.getElementById("paletas");
  if (!caja) return;
  const actual = () => raiz.dataset.paleta || "granate";
  function pintar() {
    for (const b of caja.children) {
      const si = b.dataset.paleta === actual();
      b.setAttribute("aria-checked", si); b.tabIndex = si ? 0 : -1;
    }
  }
  function elegir(id) {
    avisarApp(id);
    if (id === "granate") delete raiz.dataset.paleta; else raiz.dataset.paleta = id;
    try { if (id === "granate") localStorage.removeItem("seminarium.paleta"); else localStorage.setItem("seminarium.paleta", id); } catch (e) { /* nada */ }
    pintar(); aplicar();
  }
  for (const p of PALETAS) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "paleta paleta-" + p.id; b.dataset.paleta = p.id; b.setAttribute("role", "radio");
    b.innerHTML = `<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></i>${p.nombre}`;
    b.addEventListener("click", () => elegir(p.id));
    b.addEventListener("keydown", (e) => {   // flechas, como un grupo de opciones
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const i = (PALETAS.findIndex((x) => x.id === actual()) + d + PALETAS.length) % PALETAS.length;
      elegir(PALETAS[i].id); caja.children[i].focus();
    });
    caja.appendChild(b);
  }
  pintar();
})();
