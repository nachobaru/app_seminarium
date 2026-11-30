"use strict";
/* Seminarium: portada con los módulos, pantalla «Hoy» y ajustes. Sin dependencias. */

const CLAVE_AJUSTES = "seminarium.v1.ajustes";
const CLAVE_HOY = "seminarium.v1.hoy";        // copia de la última hoja vista, para abrir sin conexión
const $ = (id) => document.getElementById(id);

/* ---------- almacenamiento (puede fallar: modo privado, datos bloqueados) ---------- */
function leer(clave, porDefecto) {
  try { const t = localStorage.getItem(clave); return t ? JSON.parse(t) : porDefecto; } catch (e) { return porDefecto; }
}
function escribir(clave, valor) { try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* nada */ } }
const ajustes = () => ({ ocultos: [], ...leer(CLAVE_AJUSTES, {}) });

/* ---------- iconos (trazos simples, se pintan en oro) ---------- */
const ICONOS = {
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  libro: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M19 19v2H6"/><path d="M11.5 6.5v6M9 9h5"/>',
  coche: '<path d="M5 16V12l2-5h10l2 5v4"/><path d="M3 16h18v2H3z"/><circle cx="7.5" cy="18.5" r="1.5"/><circle cx="16.5" cy="18.5" r="1.5"/><path d="M5 12h14"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2"/>',
};
const icono = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ""}</svg>`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- fechas (hora local del dispositivo) ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function domingoDe(fecha) { const d = new Date(fecha + "T12:00:00"); d.setDate(d.getDate() - d.getDay()); return iso(d); }
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const largo = (f) => { const d = new Date(f + "T12:00:00"); return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`; };

/* ---------- portada ---------- */
function pintarInicio() {
  const h = new Date().getHours();
  $("saludo").innerHTML = `${h < 13 ? "Buenos días" : h < 20 ? "Buenas tardes" : "Buenas noches"}. Hoy es <b>${esc(largo(iso(new Date())))}</b>.`;
  const ocultos = new Set(ajustes().ocultos);
  const caja = $("tarjetas"); caja.replaceChildren();
  for (const m of MODULOS) {
    if (m.ocultable && ocultos.has(m.id)) continue;
    const t = document.createElement(m.proximamente ? "div" : "a");
    t.className = "tarjeta" + (m.proximamente ? " prox" : "");
    if (!m.proximamente) t.href = m.url;
    t.innerHTML = `<div class="ico">${icono(m.icono)}</div><div><h2>${esc(m.nombre)}${m.proximamente ? '<span class="etiqueta">Pronto</span>' : ""}</h2>`
      + `<p>${esc(m.desc)}</p></div>${m.proximamente ? "" : '<span class="flecha" aria-hidden="true">›</span>'}`;
    caja.appendChild(t);
  }
  resumenHoy();
  resumenTarea();
}

async function resumenHoy() {
  const r = $("resumen-hoy");
  const hoy = iso(new Date());
  const sem = await semana(domingoDe(hoy));
  if (sem && sem.hoja.tiempo && !$("saludo").querySelector(".tiempo")) {
    const s = document.createElement("span"); s.className = "tiempo";
    const tp = sem.hoja.tiempo;
    s.textContent = (tp === "Ordinario" ? "Tiempo ordinario" : `Tiempo de ${tp}`) + (sem.hoja.salterio ? ` · Salterio ${sem.hoja.salterio}` : "");
    $("saludo").appendChild(s);
  }
  const dia = sem && sem.hoja.dias.find((d) => d.fecha === hoy);
  r.hidden = false;
  if (!dia) {
    r.dataset.color = "";
    r.innerHTML = `<small>Hoy</small><strong>Liturgia del día</strong><span>${sem ? "La hoja de la semana empieza el lunes. Ver la semana ›" : "Ver la hoja de la semana ›"}</span>`;
    return;
  }
  r.dataset.color = dia.color || "";
  r.innerHTML = `<small>Hoy · ${esc(dia.color || "")}</small><strong>${esc(dia.celebracion)}</strong>`
    + `<span>${dia.cantos && dia.cantos.entrada ? "Entrada: " + esc(sinNumero(dia.cantos.entrada)) + " · " : ""}Ver la liturgia del día ›</span>`;
}

/* ---------- datos de la semana ---------- */
let base = null;          // hoy.json de Liturgia
const publicadas = {};    // semana -> hoja publicada (o null)

async function cargarBase() {
  if (base) return base;
  try {
    const r = await fetch(HOY_JSON, { cache: "no-cache" });
    if (!r.ok) throw new Error(r.status);
    base = await r.json();
  } catch (e) { base = null; }
  return base;
}

/* La hoja publicada por el encargado (hoja de Google) manda; si no hay, la de Liturgia (revisada o borrador). */
async function semana(id) {
  const b = await cargarBase();
  if (b && b.publicacion_url && !(id in publicadas)) {
    try {
      const r = await fetch(`${b.publicacion_url}?semana=${encodeURIComponent(id)}`);
      const j = await r.json();
      publicadas[id] = j && j.hoja && j.hoja.dias ? j : null;
    } catch (e) { publicadas[id] = undefined; }
  }
  let res = null;
  if (publicadas[id]) res = { hoja: publicadas[id].hoja, origen: "publicada", cuando: publicadas[id].publicada };
  else if (b && b.semanas && b.semanas[id]) res = { hoja: b.semanas[id], origen: b.semanas[id].revisada ? "revisada" : "borrador" };
  const copia = leer(CLAVE_HOY, {});
  if (res && publicadas[id] !== undefined) { copia[id] = res; escribir(CLAVE_HOY, copia); return res; }
  return copia[id] ? { ...copia[id], sinConexion: true } : res;   // sin conexión: lo último que se vio
}

/* ---------- pantalla Hoy ---------- */
const sinNumero = (t) => String(t || "").replace(/^\s*\d{1,3}\s*·\s*/, "");
function canto(t) {
  const m = /^\s*(\d{1,3})\s*·\s*/.exec(t || "");
  return m ? `${esc(t.slice(m[0].length))} <span class="n">(n.º ${m[1]})</span>` : esc(t);
}
const filas = (pares) => "<dl>" + pares.filter(([, v]) => v).map(([k, v, html]) => `<dt>${k}</dt><dd>${html ? v : esc(v)}</dd>`).join("") + "</dl>";

function htmlDia(d) {
  let h = `<article class="dia" data-color="${esc(d.color)}"><div class="fecha">${esc(largo(d.fecha))}</div>`
    + `<h2>${esc(d.celebracion)}</h2><span class="color">Color litúrgico: ${esc(d.color || "—")}</span>`;
  if (d.laudes) {
    h += `<div class="bloque"><h3>${d.laudes_con_eucaristia && d.eucaristia ? "Laudes y Eucaristía" : "Laudes"}</h3>`
      + filas([["Himno", d.laudes.himno], ["Salmodia", d.laudes.salmodia], ["Benedictus", d.laudes.benedictus]]) + "</div>";
  }
  if (d.eucaristia) {
    h += `<div class="bloque">${d.laudes && d.laudes_con_eucaristia ? "" : "<h3>Eucaristía</h3>"}`
      + filas([["Formulario", d.eucaristia.formulario], ["Prefacio", d.eucaristia.prefacio]]) + "</div>";
  }
  if (d.cantos && Object.values(d.cantos).some(Boolean)) {
    h += `<div class="bloque"><h3>Cantos</h3>` + filas([["Entrada", d.cantos.entrada && canto(d.cantos.entrada), 1],
      ["Ofertorio", d.cantos.ofertorio && canto(d.cantos.ofertorio), 1], ["Comunión", d.cantos.comunion && canto(d.cantos.comunion), 1]]) + "</div>";
  }
  if (d.visperas) {
    h += `<div class="bloque"><h3>${d.visperas.de ? "I Vísperas" : "Vísperas"}</h3>`
      + filas([["De", d.visperas.de], ["Himno", d.visperas.himno], ["Salmodia", d.visperas.salmodia], ["Magnificat", d.visperas.magnificat]]) + "</div>";
  }
  return h + "</article>";
}

function htmlOrigen(s) {
  const extra = s.sinConexion ? " Sin conexión: es la última copia guardada." : "";
  if (s.origen === "publicada") {
    const c = s.cuando ? new Date(s.cuando) : null;
    return `<p class="origen">Hoja publicada por el encargado de liturgia${c && !isNaN(c) ? ` el ${c.getDate()} de ${MESES[c.getMonth()]}` : ""}.${extra}</p>`;
  }
  if (s.origen === "revisada") return `<p class="origen">Hoja revisada de la semana.${extra}</p>`;
  return `<p class="origen borrador">Borrador calculado: el encargado de liturgia aún no ha publicado la hoja de esta semana, así que los cantos pueden cambiar.${extra}</p>`;
}

let diaElegido = null;
async function pintarHoy() {
  const caja = $("hoy"), tabs = $("dias-semana");
  const hoy = iso(new Date());
  const elegido = diaElegido || hoy;
  const id = domingoDe(elegido);
  caja.innerHTML = '<p class="vacio">Cargando la hoja…</p>';
  const s = await semana(id);
  tabs.replaceChildren();
  if (!s) {
    caja.innerHTML = '<p class="vacio">No se ha podido cargar la hoja de esta semana. Comprueba la conexión y vuelve a intentarlo.</p>';
    return;
  }
  for (const d of s.hoja.dias) {
    const b = document.createElement("button"); b.type = "button"; b.setAttribute("role", "tab");
    b.setAttribute("aria-selected", String(d.fecha === elegido));
    if (d.fecha === hoy) b.classList.add("es-hoy");
    b.innerHTML = `<small>${esc(DIAS[new Date(d.fecha + "T12:00:00").getDay()].slice(0, 3).toUpperCase())}</small><b>${parseInt(d.fecha.slice(8), 10)}</b>`;
    b.addEventListener("click", () => { diaElegido = d.fecha; pintarHoy(); });
    tabs.appendChild(b);
  }
  const dia = s.hoja.dias.find((d) => d.fecha === elegido);
  let h = dia ? htmlDia(dia)
    : `<p class="vacio">Hoy es ${esc(largo(elegido))}: la hoja de la semana empieza el lunes. Elige un día arriba.</p>`;
  if (s.hoja.avisos) h += `<div class="panel" style="margin-top:14px"><h3>Avisos de la semana</h3><p class="avisos">${esc(s.hoja.avisos)}</p></div>`;
  caja.innerHTML = h + htmlOrigen(s);
  caja.classList.remove("cambia"); void caja.offsetWidth; caja.classList.add("cambia");   // transición al cambiar de día
}

/* ---------- tareas semanales (datos en tareas-datos.js, cálculo en tareas.js) ---------- */
const CLAVE_TAREAS = "seminarium.v1.tareas";   // { yo: "Nombre" }: quién es el de este móvil
const T = Tareas.crear(TAREAS_DATOS);
const yo = () => { const p = leer(CLAVE_TAREAS, {}).yo; return T.personas.includes(p) ? p : ""; };
const corto = (f) => { const d = new Date(f + "T12:00:00"); return `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };
const conQuien = (t) => (t.con.length ? `con ${t.con.map(esc).join(" y ")}` : "tú solo");
// La semana que se enseña al abrir: el domingo ya es la siguiente (así nadie necesita aviso).
const lunesActual = () => Tareas.lunesDe(iso(new Date()));
const lunesPorDefecto = () => (new Date().getDay() === 0 ? Tareas.sumar(lunesActual(), 7) : lunesActual());

function resumenTarea() {
  const r = $("resumen-tarea"), p = yo();
  r.hidden = ajustes().ocultos.includes("tareas");
  if (!p) { r.innerHTML = "<small>Tareas</small><strong>¿Quién eres?</strong><span>Elige tu nombre para ver tu tarea de la semana ›</span>"; return; }
  let s = T.semana(lunesPorDefecto()), antes = "";
  if (s.pausa) { antes = `${esc(s.pausa.nombre || "Vacaciones")} · a la vuelta`; s = T.semana(s.vuelta); }
  else antes = new Date().getDay() === 0 ? "la semana que viene" : `semana ${s.ciclo}`;
  const t = T.de(s, p);
  r.innerHTML = `<small>Tu tarea · ${antes}</small><strong>${esc(t.tarea)}</strong>`
    + `<span>${s.lunes !== lunesPorDefecto() ? `Desde el ${esc(largo(s.lunes))}, ` : ""}${conQuien(t)}`
    + `${t.cocina ? ` · Cocina (grupo ${s.cocina.grupo})` : ""} ›</span>`;
}

let tareasLunes = null;
function pintarTareas() {
  const sel = $("tareas-yo"), p = yo();
  if (sel.options.length === 1) {
    for (const n of [...T.personas].sort((a, b) => a.localeCompare(b, "es"))) sel.add(new Option(n, n));
    sel.addEventListener("change", () => { escribir(CLAVE_TAREAS, { yo: sel.value }); pintarTareas(); });
  }
  sel.value = p;
  const s = T.semana(tareasLunes || lunesPorDefecto());
  const fechas = `${corto(s.lunes)} – ${corto(s.domingo)}${s.lunes === lunesActual() ? " · esta semana" : s.lunes === Tareas.sumar(lunesActual(), 7) ? " · la que viene" : ""}`;
  $("tareas-titulo").innerHTML = `<b>${s.pausa ? esc(s.pausa.nombre || "Vacaciones") : "Semana " + s.ciclo}</b><small>${fechas}</small>`;
  if (s.pausa) {
    $("tareas").innerHTML = `<p class="vacio">Vacaciones: esta semana no hay tareas.<br>Se retoma el ${esc(largo(s.vuelta))}.</p>`;
    return;
  }
  const marca = (n) => (n === p ? `<mark>${esc(n)}</mark>` : esc(n));
  let h = "";
  if (p) {
    const t = T.de(s, p);
    h += `<div class="mi-tarea"><small>Tu tarea</small><strong>${esc(t.tarea)}</strong>`
      + `<span>${conQuien(t)}${t.cocina ? ` · también te toca cocina (grupo ${s.cocina.grupo})` : ""}</span></div>`;
  }
  h += '<div class="panel lista-tareas"><dl>' + s.reparto.map((r) => `<dt>${esc(r.tarea)}</dt><dd>${r.personas.map(marca).join(", ")}</dd>`).join("")
    + `<dt class="cocina">Cocina · grupo ${s.cocina.grupo}</dt><dd class="cocina">${s.cocina.personas.map(marca).join(", ")}</dd></dl></div>`;
  if (p) {
    const filas = [];
    for (let l = T.siguienteActiva(s.lunes); filas.length < 6; l = T.siguienteActiva(l)) {
      const x = T.semana(l), t = T.de(x, p);
      filas.push(`<li><span>${corto(x.lunes)}</span><b>${esc(t.tarea)}</b>${t.cocina ? "<em>cocina</em>" : ""}</li>`);
    }
    h += `<div class="panel"><h3>Tus próximas semanas</h3><ul class="proximas">${filas.join("")}</ul></div>`;
  }
  $("tareas").innerHTML = h;
}
$("tareas-ant").addEventListener("click", () => { tareasLunes = Tareas.sumar(tareasLunes || lunesPorDefecto(), -7); pintarTareas(); });
$("tareas-sig").addEventListener("click", () => { tareasLunes = Tareas.sumar(tareasLunes || lunesPorDefecto(), 7); pintarTareas(); });

/* ---------- ajustes ---------- */
function pintarAjustes() {
  const caja = $("ajustes-modulos"); caja.replaceChildren();
  const a = ajustes();
  for (const m of MODULOS.filter((x) => x.ocultable)) {
    const l = document.createElement("label"); l.className = "interruptor";
    l.innerHTML = `<span>${esc(m.nombre)}<small>${esc(m.desc)}</small></span>`;
    const c = document.createElement("input"); c.type = "checkbox"; c.checked = !a.ocultos.includes(m.id);
    c.setAttribute("aria-label", `Mostrar ${m.nombre} en la portada`);
    c.addEventListener("change", () => {
      const ocultos = new Set(ajustes().ocultos);
      if (c.checked) ocultos.delete(m.id); else ocultos.add(m.id);
      escribir(CLAVE_AJUSTES, { ...ajustes(), ocultos: [...ocultos] });
    });
    l.appendChild(c); caja.appendChild(l);
  }
}

/* ---------- navegación ---------- */
function ir() {
  const v = location.hash.replace("#", "") || "inicio";
  for (const n of ["inicio", "hoy", "tareas", "ajustes"]) $("v-" + n).hidden = n !== v;
  if (v === "inicio") pintarInicio();
  if (v === "hoy") { diaElegido = null; pintarHoy(); }
  if (v === "tareas") { tareasLunes = null; pintarTareas(); }
  if (v === "ajustes") pintarAjustes();
  window.scrollTo(0, 0);
}
addEventListener("hashchange", ir);
ir();

/* ---------- instalación y funcionamiento sin conexión ---------- */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
let aviso = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); aviso = e; $("instalar").hidden = false; });
$("instalar").addEventListener("click", async () => { if (!aviso) return; aviso.prompt(); await aviso.userChoice; aviso = null; $("instalar").hidden = true; });
addEventListener("appinstalled", () => { $("instalar").hidden = true; $("instalar-texto").textContent = "Ya está instalada en este dispositivo."; });
if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) $("instalar-texto").textContent = "Ya está instalada en este dispositivo.";
else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) $("instalar-texto").textContent = "En iPhone o iPad: en Safari, pulsa Compartir y luego «Añadir a pantalla de inicio».";
