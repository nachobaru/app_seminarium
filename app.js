"use strict";
/* Seminarium: pestañas «Hoy» (portada), «Apps» y «Ajustes», y las pantallas de cada módulo. Sin dependencias. */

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
  libro: '<path class="f" d="M3 7c3-1.2 6-1 9 .8 3-1.8 6-2 9-.8v12c-3-1.2-6-1-9 .8-3-1.8-6-2-9-.8z"/><path d="M12 7.8V19.8M3 7v12M21 7v12"/><path d="M12 1.8v3.6M10.4 3.4h3.2"/>',
  coche: '<path class="f" d="M4.5 16v-4l2-4.5h11l2 4.5v4z"/><path d="M4.5 12h15M3 16h18v1.5H3z"/><circle class="f" cx="7.5" cy="18.8" r="1.6"/><circle class="f" cx="16.5" cy="18.8" r="1.6"/><path d="M2 22h3M10.5 22h3M19 22h3"/>',
  horas: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/><path d="M12 3.5v1.5M20.5 12H19M12 20.5V19M3.5 12H5"/>',
  lista: '<rect class="f" x="5" y="4" width="14" height="17" rx="2"/><rect x="9" y="2" width="6" height="4" rx="1.2"/><path d="M8.5 11l1.2 1.2 2-2.2M13.5 11.2h2.5M8.5 16l1.2 1.2 2-2.2M13.5 16.2h2.5"/>',
  calendario: '<rect class="f" x="3.5" y="5" width="17" height="15.5" rx="2.2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M12 12.6v6M9.8 14.6h4.4"/>',
  lavadora: '<rect class="f" x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M4 7h16M7 4.8h1.5M11 4.8h.01"/><circle cx="12" cy="14" r="4.6"/><path d="M8.6 14.6c1.2-.9 2.2.9 3.4 0s2.2.9 3.4 0"/>',
  birrete: '<path class="f" d="M2 9l10-5 10 5-10 5z"/><path d="M6 11.4V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.6"/><path d="M22 9v6M22 15l-1 2.2h2z"/>',
  secadora: '<rect x="4" y="2.5" width="16" height="19" rx="2.5"/><path d="M4 7h16M7 4.8h1.5M11 4.8h.01"/><circle cx="12" cy="14" r="4.5"/><path d="M10.5 12c-.6.8.6 1.4 0 2.2M13.5 12c-.6.8.6 1.4 0 2.2"/>',
};
const icono = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ""}</svg>`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- fechas (hora local del dispositivo) ---------- */
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
function domingoDe(fecha) { const d = new Date(fecha + "T12:00:00"); d.setDate(d.getDate() - d.getDay()); return iso(d); }
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const largo = (f) => { const d = new Date(f + "T12:00:00"); return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`; };

/* ---------- carga y sin conexión ---------- */
/* Esqueletos grises mientras llegan los datos y un aviso discreto cuando se enseña la última copia guardada. */
const esq = (w, h = 14, extra = "") => `<i class="esq" style="width:${w}%;height:${h}px;${extra}"></i>`;
function cuandoGuardado(ms) {
  if (!ms) return "";
  const d = new Date(ms), hh = d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  return iso(d) === iso(new Date()) ? `hoy a las ${hh}` : `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}, ${hh}`;
}
const htmlAvisoRed = (ms) => `<p class="aviso-red" role="status">Sin conexión: mostrando lo último guardado${ms ? ` (${cuandoGuardado(ms)})` : ""}. Se actualizará sola al volver la conexión.</p>`;
const htmlSinCopia = (que) => `<p class="aviso-red" role="status">Sin conexión y aún no hay nada guardado ${que}. Se cargará sola al volver la conexión.</p>`;
const htmlEsqueletoHoy = () => `<div role="status" aria-busy="true" aria-label="Cargando la hoja">`
  + `<article class="dia esqueleto">${esq(38, 11)}${esq(70, 24, "margin-top:10px")}${esq(30, 11, "margin-top:10px")}`
  + [0, 1, 2].map(() => `<div class="bloque">${esq(25, 11)}${esq(90, 14, "margin-top:10px")}${esq(75, 14, "margin-top:6px")}</div>`).join("")
  + "</article></div>";
const htmlEsqueletoLav = () => `<div class="lav-rejilla" role="status" aria-busy="true" aria-label="Cargando las lavadoras">`
  + [0, 1].map(() => `<div class="panel esqueleto">${esq(50, 16)}<i class="esq" style="width:70%;aspect-ratio:1;margin:12px auto;border-radius:50%"></i>${esq(60, 12)}</div>`).join("") + "</div>";
let sinRedHoy = false;   // la última hoja que se enseñó era una copia guardada

/* ---------- pestaña «Hoy» (portada): saludo y tarjetas de hoy ---------- */
function pintarInicio() {
  const h = new Date().getHours();
  const nombre = yo();   // el nombre elegido en Tareas, si lo hay
  $("saludo").innerHTML = `${h < 13 ? "Buenos días" : h < 20 ? "Buenas tardes" : "Buenas noches"}${nombre ? `, ${esc(nombre)}` : ""}. Hoy es <b>${esc(largo(iso(new Date())))}</b>.`;
  resumenHoy();
  resumenTarea();
  cargarAusencias().then(resumenTarea);
  resumenCalendario();
  resumenLavadoras();
}

/* ---------- pestaña «Apps»: un acceso por app ---------- */
function pintarApps() {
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
  if (!caja.children.length) caja.innerHTML = '<p class="vacio">Has quitado todas las apps. Puedes volver a ponerlas en <a href="#ajustes">Ajustes</a>.</p>';
}

async function resumenHoy() {
  const r = $("resumen-hoy");
  const hoy = iso(new Date());
  if (!r.dataset.listo) r.innerHTML = `<small>Hoy</small>${esq(60, 20, "margin:6px 0")}${esq(45, 12)}`;   // esqueleto hasta la primera carga
  const sem = await semana(domingoDe(hoy));
  r.dataset.listo = "1";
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
  r.innerHTML = `<small>Hoy · ${esc(dia.color || "")}${sem.sinConexion ? " · sin conexión" : ""}</small><strong>${esc(dia.celebracion)}</strong>`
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
  let fallo = false;
  if (b && b.publicacion_url && !(id in publicadas)) {
    try {
      const r = await fetch(`${b.publicacion_url}?semana=${encodeURIComponent(id)}`);
      const j = await r.json();
      publicadas[id] = j && j.hoja && j.hoja.dias ? j : null;
    } catch (e) { fallo = true; }   // sin anotar: se vuelve a intentar la próxima vez
  }
  let res = null;
  if (publicadas[id]) res = { hoja: publicadas[id].hoja, origen: "publicada", cuando: publicadas[id].publicada };
  else if (b && b.semanas && b.semanas[id]) res = { hoja: b.semanas[id], origen: b.semanas[id].revisada ? "revisada" : "borrador" };
  const copia = leer(CLAVE_HOY, {});
  if (res && !fallo) { res.guardado = Date.now(); copia[id] = res; escribir(CLAVE_HOY, copia); sinRedHoy = false; return res; }
  sinRedHoy = true;
  return copia[id] ? { ...copia[id], sinConexion: true } : res && { ...res, sinConexion: true };   // sin conexión: lo último que se vio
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
  const extra = "";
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
  if (caja.dataset.semana !== id) caja.innerHTML = htmlEsqueletoHoy();   // si ya se enseña esta semana, se queda hasta que llegue lo nuevo
  const [s] = await Promise.all([semana(id), elegido === hoy ? cargarAusencias() : null]);
  const agenda = (s && s.sinConexion ? htmlAvisoRed(s.guardado) : "") + htmlCubresHoy(elegido) + htmlAgenda(elegido);
  tabs.replaceChildren();
  if (!s) {
    delete caja.dataset.semana;
    caja.innerHTML = htmlSinCopia("de esta semana") + htmlCubresHoy(elegido) + htmlAgenda(elegido);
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
  let h = agenda + (dia ? htmlDia(dia)
    : `<p class="vacio">Hoy es ${esc(largo(elegido))}: la hoja de la semana empieza el lunes. Elige un día arriba.</p>`);
  if (s.hoja.avisos) h += `<div class="panel" style="margin-top:14px"><h3>Avisos de la semana</h3><p class="avisos">${esc(s.hoja.avisos)}</p></div>`;
  caja.innerHTML = h + htmlOrigen(s);
  caja.dataset.semana = id;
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
    + `${t.cocina ? ` · Cocina (grupo ${s.cocina.grupo})` : ""} ›</span>`
    + cubresResumen(p);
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
    pintarAusencias();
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
  pintarAusencias();
}
$("tareas-ant").addEventListener("click", () => { tareasLunes = Tareas.sumar(tareasLunes || lunesPorDefecto(), -7); pintarTareas(); });
$("tareas-sig").addEventListener("click", () => { tareasLunes = Tareas.sumar(tareasLunes || lunesPorDefecto(), 7); pintarTareas(); });

/* ---------- ausencias: quien falta lo apunta, y el auxiliar de la semana ve a quién cubre
   (datos en ausencias-datos.js, hoja de Google con scripts/ausencias-script.gs, cálculo en ausencias.js) ---------- */
const CLAVE_AUS = "seminarium.v1.ausencias";   // última copia, para abrir sin conexión
const AD = AUSENCIAS_DATOS;
const A = Ausencias.crear(AD, T);
let aus = { lista: null, sinConexion: false };
let ausForm = null;      // formulario abierto: { quien, desde, hasta }
let ausEnviando = false, ausAviso = "", ausCarga = null;
const hayAusencias = () => !!AD.script_url && !ajustes().ocultos.includes("tareas");

function recibirAus(j) {
  if (!j || !j.ok || !Array.isArray(j.ausencias)) throw new Error((j && j.error) || "respuesta");
  aus = { lista: j.ausencias, sinConexion: false };
  escribir(CLAVE_AUS, { lista: aus.lista });
}
function cargarAusencias() {
  if (!AD.script_url) return Promise.resolve();
  if (ausCarga) return ausCarga;
  ausCarga = fetch(AD.script_url, { cache: "no-store" }).then((r) => r.json()).then(recibirAus).catch(() => {
    const c = leer(CLAVE_AUS, null);
    aus = { lista: aus.lista || (c && c.lista) || null, sinConexion: true };
  }).finally(() => { ausCarga = null; });
  return ausCarga;
}
async function enviarAus(cuerpo) {
  ausEnviando = true; ausAviso = ""; pintarAusencias();
  try {
    const r = await fetch(AD.script_url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(cuerpo) });
    recibirAus(await r.json());
    ausForm = null;
  } catch (e) {
    ausAviso = "No se ha podido guardar: comprueba la conexión y vuelve a intentarlo.";
  } finally { ausEnviando = false; pintarAusencias(); }
}

const diaCorto = (f) => `${DIAS[new Date(f + "T12:00:00").getDay()].slice(0, 3)} ${new Date(f + "T12:00:00").getDate()}`;
const rangoAus = (a) => (a.desde === a.hasta ? diaCorto(a.desde) : `${diaCorto(a.desde)} – ${diaCorto(a.hasta)}`);
const cuandoAus = (a) => (a.completa ? "toda la semana" : rangoAus(a));
/* Lo que cubre el auxiliar (si es el de ese lunes y eres tú). */
const cubresDe = (lunes, p, desdeDia) => { const c = A.cubrir(T.semana(lunes), aus.lista, desdeDia); return c.auxiliares.includes(p) ? c.cubrir : []; };
const textoCubre = (x) => `<b>${esc(x.quien)}</b>: ${esc(x.tarea)}${x.con.length ? ` (con ${x.con.map(esc).join(" y ")})` : ""}`;

/* Semanas que hay que mirar «hoy»: la actual y, el domingo, también la que viene. */
const semanasHoy = () => [...new Set([lunesActual(), lunesPorDefecto()])];

function cubresResumen(p) {
  if (!hayAusencias() || !aus.lista) return "";
  const hoy = iso(new Date());
  const n = semanasHoy().flatMap((l) => cubresDe(l, p, l === lunesActual() ? hoy : undefined));
  return n.length ? `<span class="cubres">Cubres a ${esc(yLista(n.map((x) => x.quien)))} ›</span>` : "";
}

/* Aviso destacado en «Hoy» para el auxiliar. */
function htmlCubresHoy(f) {
  const p = yo();
  if (f !== iso(new Date()) || !p || !hayAusencias() || !aus.lista) return "";
  const hoy = iso(new Date());
  const filas = semanasHoy().flatMap((l) => cubresDe(l, p, l === lunesActual() ? hoy : undefined)
    .map((x) => `<li><b>Cubres a ${esc(x.quien)}</b>${esc(x.tarea)}${x.cocina ? " · y su cocina" : ""} · ${esc(rangoAus(x))}</li>`));
  return filas.length ? `<a class="agenda cubres-agenda" href="#tareas"><small>Alguien falta · te toca cubrirlo${aus.sinConexion ? " · sin conexión" : ""}</small><ul>${filas.join("")}</ul></a>` : "";
}

function pintarAusencias() {
  const arriba = $("ausencias-cubres"), abajo = $("ausencias");
  const s = T.semana(tareasLunes || lunesPorDefecto());
  if (!hayAusencias() || s.pausa) { arriba.innerHTML = ""; abajo.innerHTML = ""; return; }
  if (!aus.lista) {
    arriba.innerHTML = "";
    abajo.innerHTML = '<div class="panel"><h3>Ausencias</h3><p class="suave">Cargando…</p></div>';
    cargarAusencias().then(() => { if (aus.lista) pintarAusencias(); else abajo.innerHTML = '<p class="vacio">No se han podido cargar las ausencias. Comprueba la conexión.</p>'; });
    return;
  }
  const p = yo(), c = A.cubrir(s, aus.lista), semanaDe = A.deSemana(aus.lista, s.lunes);
  // Aviso al auxiliar
  const mios = p && c.auxiliares.includes(p) ? c.cubrir : [];
  arriba.innerHTML = mios.length
    ? `<div class="mi-tarea cubres-card"><small>Alguien falta · te toca cubrirlo</small><strong>Cubres a ${esc(yLista(mios.map((x) => x.quien)))}</strong>`
      + `<ul>${mios.map((x) => `<li>${textoCubre(x)}${x.cocina ? " · y su cocina" : ""} <em>${esc(cuandoAus(x))}</em></li>`).join("")}</ul></div>`
    : "";
  // Lista y formulario
  let h = `<div class="panel"><h3>Ausencias${aus.sinConexion ? ' <small class="suave">· sin conexión</small>' : ""}</h3>`;
  if (semanaDe.length) {
    h += '<ul class="ausencias-lista">' + semanaDe.map((a) => `<li><span><b>${esc(a.quien)}</b> falta · ${esc(cuandoAus(a))}`
      + `${a.por && a.por !== a.quien ? `<small>lo ha avisado ${esc(a.por)}</small>` : ""}</span>`
      + `<button type="button" class="aus-anular" data-id="${esc(a.id)}" aria-label="Anular el aviso de ${esc(a.quien)}">Anular</button></li>`).join("") + "</ul>";
    if (c.auxiliarFalta.length) h += `<p class="aviso-aus">El auxiliar de la semana (${esc(c.auxiliares.join(", "))}) también falta: habrá que repartirlo a mano.</p>`;
    else if (!c.auxiliares.length) h += "";
    else h += `<p class="suave">Los cubre ${esc(c.auxiliares.join(" y "))}, que esta semana es ${esc(AD.auxiliar.toLowerCase())}.</p>`;
  } else h += '<p class="suave">Nadie ha avisado de que falte esta semana.</p>';
  if (ausForm) {
    const f = ausForm;
    h += `<div class="lav-form"><label class="quien">¿Quién falta? <select id="aus-quien">`
      + T.personas.slice().sort((a, b) => a.localeCompare(b, "es")).map((n) => `<option${n === f.quien ? " selected" : ""}>${esc(n)}</option>`).join("")
      + `</select></label>`
      + `<label class="quien">Desde <input type="date" id="aus-desde" value="${esc(f.desde)}"></label>`
      + `<label class="quien">Hasta (incluido) <input type="date" id="aus-hasta" value="${esc(f.hasta)}"></label>`
      + `<div class="botones"><button type="button" class="instalar" data-aus="hoy">Solo hoy</button>`
      + `<button type="button" class="instalar" data-aus="semana">Esta semana</button>`
      + `<button type="button" class="instalar" data-aus="proxima">La que viene</button></div>`
      + `<p class="suave">${f.quien !== p ? `Estás avisando por ${esc(f.quien)}. ` : ""}Verán el aviso todos los que abran Seminarium.</p>`
      + `${ausAviso ? `<p class="aviso-aus">${esc(ausAviso)}</p>` : ""}`
      + `<div class="botones"><button type="button" class="instalar primario" id="aus-guardar"${ausEnviando ? " disabled" : ""}>${ausEnviando ? "Guardando…" : "Avisar"}</button>`
      + `<button type="button" class="instalar" id="aus-cancelar">Cancelar</button></div></div>`;
  } else {
    h += `<div class="botones"><button type="button" class="instalar primario" id="aus-nueva">${p ? "Falto" : "Avisar de una ausencia"}</button></div>`
      + (ausAviso ? `<p class="aviso-aus">${esc(ausAviso)}</p>` : "");
  }
  abajo.innerHTML = h + "</div>";
}

$("v-tareas").addEventListener("click", (ev) => {
  const b = ev.target.closest("button"); if (!b || !hayAusencias()) return;
  if (b.id === "aus-nueva") {
    const hoy = iso(new Date()), l = tareasLunes || lunesPorDefecto();
    const d = l === lunesActual() ? hoy : l;
    ausForm = { quien: yo() || T.personas[0], desde: d, hasta: d }; ausAviso = ""; pintarAusencias();
  } else if (b.id === "aus-cancelar") { ausForm = null; ausAviso = ""; pintarAusencias(); }
  else if (b.dataset.aus && ausForm) {
    const hoy = iso(new Date());
    if (b.dataset.aus === "hoy") ausForm.desde = ausForm.hasta = hoy;
    else if (b.dataset.aus === "semana") { ausForm.desde = hoy; ausForm.hasta = Tareas.sumar(lunesActual(), 6); }
    else { ausForm.desde = Tareas.sumar(lunesActual(), 7); ausForm.hasta = Tareas.sumar(lunesActual(), 13); }
    ausAviso = ""; pintarAusencias();
  } else if (b.id === "aus-guardar" && ausForm && !ausEnviando) {
    const e = A.error(ausForm.quien, ausForm.desde, ausForm.hasta);
    if (e) { ausAviso = e; pintarAusencias(); return; }
    enviarAus({ accion: "faltar", quien: ausForm.quien, desde: ausForm.desde, hasta: ausForm.hasta, por: yo() || ausForm.quien });
  } else if (b.classList.contains("aus-anular") && !ausEnviando) {
    const a = (aus.lista || []).find((x) => x.id === b.dataset.id);
    if (a && confirm(`¿Anular el aviso de que falta ${a.quien}?`)) enviarAus({ accion: "anular", id: a.id, por: yo() || "" });
  }
});
$("v-tareas").addEventListener("change", (ev) => {
  if (!ausForm) return;
  const k = { "aus-quien": "quien", "aus-desde": "desde", "aus-hasta": "hasta" }[ev.target.id];
  if (!k) return;
  ausForm[k] = ev.target.value;
  if (k === "desde" && ausForm.hasta < ausForm.desde) ausForm.hasta = ausForm.desde;
  ausAviso = ""; pintarAusencias();
});

/* ---------- calendario del ISET y cumpleaños (datos en calendario-datos.js y cumpleanos-datos.js) ---------- */
const K = Calendario.crear(CALENDARIO_DATOS, CUMPLEANOS_DATOS);
const MESES_CORTOS = MESES.map((m) => m.slice(0, 3));
const diaMes = (f) => { const d = new Date(f + "T12:00:00"); return `${d.getDate()} ${MESES_CORTOS[d.getMonth()]}`; };
const rango = (e) => (e.hasta && e.hasta !== e.fecha ? `${diaMes(e.fecha)} – ${diaMes(e.hasta)}` : diaMes(e.fecha));
const yLista = (n) => (n.length < 2 ? n.join("") : n.slice(0, -1).join(", ") + " y " + n[n.length - 1]);
const cuando = (faltan) => (faltan === 0 ? "hoy" : faltan === 1 ? "mañana" : `en ${faltan} días`);
const htmlEvento = (e) => `<b>${esc(e.texto)}</b>${e.verificar ? ' <span class="verificar" title="Dato a verificar">a verificar</span>' : ""}`
  + (e.nota ? `<small>${esc(e.nota)}</small>` : "");

/* Lo que pasa un día (eventos del ISET y cumpleaños), para la pantalla Hoy. Vacío si no hay nada. */
function htmlAgenda(f) {
  if (ajustes().ocultos.includes("calendario")) return "";
  const d = K.dia(f), filas = [];
  for (const n of d.cumples) filas.push(`<li class="cumple"><b>Cumpleaños de ${esc(n)}</b></li>`);
  for (const e of d.eventos) filas.push(`<li class="t-${esc(e.tipo || "evento")}">${htmlEvento(e)}</li>`);
  return filas.length ? `<a class="agenda" href="#calendario"><small>Calendario</small><ul>${filas.join("")}</ul></a>` : "";
}

function resumenCalendario() {
  const r = $("resumen-cal");
  r.hidden = ajustes().ocultos.includes("calendario");
  if (r.hidden) return;
  const hoy = iso(new Date()), d = K.dia(hoy);
  const prox = K.proximos(hoy, 45, 1)[0], cumple = K.proximosCumples(hoy, d.cumples.length + 1).find((c) => c.faltan > 0);
  let titulo, linea = [];
  if (d.cumples.length) titulo = `Hoy cumple años ${yLista(d.cumples)}`;
  else if (d.eventos.length) titulo = d.eventos[0].texto;
  else if (prox) { titulo = prox.texto; linea.push(`${diaMes(prox.fecha)} (${cuando(Calendario.entre(hoy, prox.fecha))})`); }
  else titulo = d.tipo === "lectivo" ? "Día lectivo" : "Sin avisos";
  if ((d.cumples.length || d.eventos.length) && prox) linea.push(`Próximo: ${prox.texto.replace(/^No lectivo\. /, "")}, ${diaMes(prox.fecha)}`);
  if (cumple && !d.cumples.length) linea.push(`Cumple ${cumple.nombre} ${cuando(cumple.faltan)}`);
  const etiqueta = d.cumples.length || d.eventos.length ? "Hoy" : "Próximo";
  r.innerHTML = `<small>Calendario · ${esc(etiqueta)}</small><strong>${esc(titulo)}</strong>`
    + `<span>${esc(linea.join(" · ") || "Ver el calendario")} ›</span>`;
}

let calMes = null, calDia = null;   // mes que se ve ("AAAA-MM") y día elegido
function pintarCalendario() {
  const hoy = iso(new Date());
  calMes = calMes || hoy.slice(0, 7);
  const [a, m] = calMes.split("-").map(Number);
  $("cal-titulo").innerHTML = `<b>${MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1)} ${a}</b>`
    + `<small>${calMes === hoy.slice(0, 7) ? "este mes" : "Curso " + esc(CALENDARIO_DATOS.curso)}</small>`;

  // Próximamente (solo en el mes actual)
  const prox = calMes === hoy.slice(0, 7) ? K.proximos(hoy, 30, 3) : [];
  $("cal-proximos").innerHTML = prox.length ? `<div class="panel"><h3>Próximamente</h3><ul class="eventos">`
    + prox.map((e) => `<li class="t-${esc(e.tipo || "evento")}"><span>${rango(e)}</span><div>${htmlEvento(e)}<small>${cuando(Calendario.entre(hoy, e.fecha))}</small></div></li>`).join("")
    + "</ul></div>" : "";

  // Rejilla
  let h = ["L", "M", "X", "J", "V", "S", "D"].map((x) => `<div class="cab">${x}</div>`).join("");
  for (const sem of K.mes(a, m)) {
    for (const d of sem) {
      if (d.fuera) { h += '<div class="fuera"></div>'; continue; }
      const cls = ["d", d.tipo ? "t-" + d.tipo : "", d.fecha === hoy ? "hoy" : "", d.fecha === calDia ? "sel" : ""].filter(Boolean).join(" ");
      const marcas = (d.cumples.length ? '<i class="m-cumple"></i>' : "") + (d.eventos.some((e) => !e.tipo) ? '<i class="m-evento"></i>' : "");
      const titulo = [Calendario.TIPOS[d.tipo], ...d.eventos.map((e) => e.texto), ...d.cumples.map((n) => "Cumpleaños de " + n)].filter(Boolean).join(". ");
      h += `<button type="button" class="${cls}" data-f="${d.fecha}" aria-label="${esc(largo(d.fecha) + (titulo ? ". " + titulo : ""))}">`
        + `${parseInt(d.fecha.slice(8), 10)}<span>${marcas}</span></button>`;
    }
  }
  const rej = $("cal-rejilla");
  rej.innerHTML = h;
  rej.querySelectorAll("button").forEach((b) => b.addEventListener("click", () => { calDia = calDia === b.dataset.f ? null : b.dataset.f; pintarCalendario(); }));
  $("cal-leyenda").innerHTML = ["lectivo", "festivo", "examenes", "ejercicios"].map((t) => `<span class="t-${t}"><i></i>${Calendario.TIPOS[t]}</span>`).join("")
    + '<span><i class="m-cumple"></i>Cumpleaños</span><span><i class="m-evento"></i>Aviso</span>';

  // Día elegido
  if (calDia && calDia.startsWith(calMes)) {
    const d = K.dia(calDia), filas = [];
    for (const n of d.cumples) filas.push(`<li class="cumple"><div><b>Cumpleaños de ${esc(n)}</b></div></li>`);
    for (const e of d.eventos) filas.push(`<li class="t-${esc(e.tipo || "evento")}"><span>${rango(e)}</span><div>${htmlEvento(e)}</div></li>`);
    $("cal-detalle").innerHTML = `<div class="panel detalle-dia"><h3>${esc(largo(calDia))}</h3>`
      + `${d.tipo ? `<p class="suave">${esc(Calendario.TIPOS[d.tipo])}</p>` : ""}`
      + (filas.length ? `<ul class="eventos">${filas.join("")}</ul>` : '<p class="suave">Sin avisos este día.</p>') + "</div>";
  } else $("cal-detalle").innerHTML = "";

  // El mes
  const ev = K.eventosMes(a, m), cu = K.cumples.filter((c) => +c.dia.slice(0, 2) === m);
  let l = "";
  if (ev.length) l += '<ul class="eventos">' + ev.map((e) => `<li class="t-${esc(e.tipo || "evento")}"><span>${rango(e)}</span><div>${htmlEvento(e)}</div></li>`).join("") + "</ul>";
  if (cu.length) l += `<ul class="eventos">${cu.map((c) => `<li class="cumple"><span>${diaMes(`${a}-${c.dia}`)}</span><div><b>Cumpleaños de ${esc(c.nombre)}</b></div></li>`).join("")}</ul>`;
  $("cal-lista").innerHTML = `<div class="panel"><h3>Este mes</h3>${l || '<p class="suave">No hay nada apuntado este mes.</p>'}</div>`;
}
function moverMes(n) {
  const [a, m] = (calMes || iso(new Date()).slice(0, 7)).split("-").map(Number), d = new Date(a, m - 1 + n, 1);
  calMes = iso(d).slice(0, 7); calDia = null; pintarCalendario();
}
$("cal-ant").addEventListener("click", () => moverMes(-1));
$("cal-sig").addEventListener("click", () => moverMes(1));

function pintarCumpleanos() {
  const hoy = iso(new Date()), hoyC = K.cumplesDe(hoy), prox = K.proximosCumples(hoy, hoyC.length + 4).filter((c) => c.faltan > 0);
  let h = hoyC.length
    ? `<div class="mi-tarea"><small>Hoy, ${esc(largo(hoy))}</small><strong>¡Felicidades, ${esc(yLista(hoyC))}!</strong><span>Hoy es su cumpleaños.</span></div>`
    : prox.length ? `<div class="mi-tarea"><small>Próximo cumpleaños</small><strong>${esc(yLista(prox.filter((p) => p.fecha === prox[0].fecha).map((p) => p.nombre)))}</strong>`
      + `<span>${esc(largo(prox[0].fecha))}, ${cuando(prox[0].faltan)}</span></div>` : "";
  const siguientes = prox.filter((p) => hoyC.length || p.fecha !== prox[0].fecha);
  if (siguientes.length) h += `<div class="panel"><h3>${hoyC.length ? "Próximos" : "Después"}</h3><ul class="eventos">`
    + siguientes.map((p) => `<li class="cumple"><span>${diaMes(p.fecha)}</span><div><b>${esc(p.nombre)}</b><small>${cuando(p.faltan)}</small></div></li>`).join("") + "</ul></div>";

  // Para añadirlos al calendario de cada uno: suscripción (se actualiza sola) o descarga.
  const ics = new URL("cumpleanos.ics", location.href).href, webcal = ics.replace(/^https?:/, "webcal:");
  h += `<div class="panel"><h3>Añadir a tu calendario</h3><p class="suave">Con la suscripción te salen todos los cumpleaños cada año en tu calendario,
    y se actualizan solos si cambia alguno.</p><div class="botones">
    <a class="instalar" href="https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}" target="_blank" rel="noopener">Google Calendar</a>
    <a class="instalar" href="${esc(webcal)}">iPhone, Mac u Outlook</a>
    <a class="instalar" href="cumpleanos.ics" download="cumpleanos-seminario.ics">Descargar (.ics)</a></div>
    <p class="suave pequeno">Si no se abre solo, copia esta dirección y añádela en tu calendario como «suscripción por URL»:<br><code>${esc(ics)}</code></p></div>`;

  // Todos, por meses
  h += '<div class="panel"><h3>Todo el año</h3><dl class="por-mes">';
  for (let m = 1; m <= 12; m++) {
    const cu = K.cumples.filter((c) => +c.dia.slice(0, 2) === m);
    if (!cu.length) continue;
    h += `<dt>${MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1)}</dt><dd>`
      + cu.map((c) => { const es = c.dia === hoy.slice(5); return `<span${es ? ' class="es-hoy"' : ""}><b>${+c.dia.slice(3)}</b> ${esc(c.nombre)}</span>`; }).join("") + "</dd>";
  }
  $("cumpleanos").innerHTML = h + "</dl></div>";
}

/* ---------- lavadoras (máquinas en lavadoras-datos.js, estado en la hoja de Google, cálculo en lavadoras.js) ---------- */
const CLAVE_LAV = "seminarium.v1.lavadoras";   // última copia del estado, para abrir sin conexión
const LD = LAVADORAS_DATOS;
// hoja: lo que devuelve el script por máquina; desfase: hora del servidor menos la del móvil (la cuenta atrás no depende del móvil)
let lav = { hoja: null, desfase: 0, sinConexion: false, guardado: 0 };
let lavForm = null;        // formulario «Poner colada» abierto: { id, prog (índice o "otro"), minutos }
let lavEnviando = false, lavAviso = "", lavCarga = null, lavReloj = null;
const horaDe = (ms) => new Date(ms - lav.desfase).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
const ahoraLav = () => Date.now() + lav.desfase;

function recibirLav(j) {
  if (!j || !j.ok || typeof j.maquinas !== "object") throw new Error((j && j.error) || "respuesta");
  const s = Date.parse(j.ahora);
  lav = { hoja: j.maquinas, desfase: isNaN(s) ? 0 : s - Date.now(), sinConexion: false, guardado: Date.now() };
  escribir(CLAVE_LAV, { hoja: lav.hoja, desfase: lav.desfase, guardado: lav.guardado });
}
function cargarLavadoras() {
  if (!LD.script_url) return Promise.resolve();
  if (lavCarga) return lavCarga;   // una sola descarga a la vez
  lavCarga = fetch(LD.script_url, { cache: "no-store" }).then((r) => r.json()).then(recibirLav).catch(() => {
    const c = leer(CLAVE_LAV, null);
    lav = { hoja: lav.hoja || (c && c.hoja) || null, desfase: lav.hoja ? lav.desfase : (c && c.desfase) || 0, sinConexion: true, guardado: lav.hoja ? lav.guardado : c && c.guardado };
  }).finally(() => { lavCarga = null; });
  return lavCarga;
}
async function enviarLav(cuerpo) {
  lavEnviando = true; lavAviso = ""; pintarLavadoras();
  try {
    const r = await fetch(LD.script_url, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(cuerpo) });
    recibirLav(await r.json());
    lavForm = null;
    if (location.hash.startsWith("#lavadora/")) history.replaceState(null, "", "#lavadoras");
  } catch (e) {
    lavAviso = "No se ha podido guardar: comprueba la conexión y vuelve a intentarlo.";
  } finally { lavEnviando = false; pintarLavadoras(); }
}

const lavTodas = () => Lavadoras.todas(LD, lav.hoja, ahoraLav());
const TEXTO_EST = { libre: "Libre", en_marcha: "En marcha", terminada: "Terminada", ropa_dentro: "Ropa dentro" };
/* Una línea por máquina para la portada y «Hoy». */
function lineaLav(e) {
  const n = esc(e.maquina.nombre), q = e.quien === yo() ? "tuya" : esc(e.quien);
  if (e.estado === "libre") return `${n}: libre`;
  if (e.estado === "en_marcha") return `${n}: acaba a las ${horaDe(e.fin)} (${q})`;
  return `${n}: ${e.estado === "terminada" ? "terminada" : "ropa dentro"} (${q})`;
}
/* Una línea por lavadora (libres incluidas): número, bombo (gira mientras lava), quién la usa y a qué hora acaba. */
function chipLav(e) {
  const libre = e.estado === "libre", q = e.quien === yo() ? "Tú" : esc(e.quien || "");
  return `<div class="lav-chip est-${e.estado}" title="${esc(e.maquina.nombre)}">`
    + `<svg viewBox="0 0 32 32" aria-hidden="true"><g class="tambor"><circle class="puerta" cx="16" cy="16" r="14"/><circle class="cristal" cx="16" cy="16" r="9.5"/>`
    + `<path class="agua" d="M7.4 17.4c2.1-1.4 4.1 1.4 6.3 0s4.2 1.4 6.3 0 4.1 1.4 6.2 0A9.4 9.4 0 0 1 7.4 17.4z"/>`
    + `<path class="brillo" d="M11 11.5a6.5 6.5 0 0 1 3.6-3"/></g></svg>`
    + `<b>${esc(e.maquina.id)}${libre ? "" : ` · ${q}`}</b><span>${libre ? "libre" : `${e.estado === "en_marcha" ? "" : "acabó "}${horaDe(e.fin)}`}</span></div>`;
}
function tituloLav(todas) {
  const mia = todas.find((e) => e.estado !== "libre" && e.quien && e.quien === yo());
  if (mia) return mia.estado === "en_marcha" ? `Tu colada acaba a las ${horaDe(mia.fin)}` : "Tu colada ha terminado";
  const libres = todas.filter((e) => e.estado === "libre").length;
  return libres === todas.length ? (libres === 1 ? "Libre" : libres === 2 ? "Las dos libres" : "Todas libres")
    : libres ? `${libres} libre${libres > 1 ? "s" : ""}` : "Ninguna libre";
}

async function resumenLavadoras() {
  const r = $("resumen-lav");
  if (!LD.script_url || ajustes().ocultos.includes("lavadoras")) { r.hidden = true; return; }
  if (!lav.hoja) await cargarLavadoras();
  if (!lav.hoja) { r.hidden = true; return; }
  const todas = lavTodas();
  r.hidden = false;
  r.dataset.alerta = todas.some((e) => e.estado === "ropa_dentro" && e.quien === yo()) ? "si"
    : todas.some((e) => e.estado === "libre") ? "" : "ocupadas";
  r.innerHTML = `<div class="lav-texto"><small>Lavadoras${lav.sinConexion ? " · sin conexión" : ""}</small><strong>${esc(tituloLav(todas))}</strong></div>`
    + `<div class="lav-iconos">${todas.map(chipLav).join("")}</div>`;
}
/* Anillo de progreso con el tambor dentro (gira mientras lava). */
function anilloLav(e) {
  const r = 27, c = 2 * Math.PI * r, p = e.estado === "libre" ? 0 : e.progreso ?? 1;
  return `<div class="anillo" role="img" aria-label="${e.estado === "en_marcha" ? `${Math.round(p * 100)} % del lavado` : esc(TEXTO_EST[e.estado])}">`
    + `<svg viewBox="0 0 64 64" aria-hidden="true"><circle class="fondo" cx="32" cy="32" r="${r}"/>`
    + `<circle class="avance" cx="32" cy="32" r="${r}" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - p)).toFixed(2)}"/>`
    + `<g class="tambor"><circle class="puerta" cx="32" cy="32" r="16"/><circle class="cristal" cx="32" cy="32" r="11"/>`
    + `<path class="agua" d="M21.3 33.5c2.4-1.6 4.6 1.6 7.1 0s4.7 1.6 7.2 0 4.6 1.6 7.1 0A10.9 10.9 0 0 1 21.3 33.5z"/>`
    + `<path class="brillo" d="M25.5 27.5a8 8 0 0 1 4.5-4"/></g></svg></div>`;
}

let lavAbierta = null;   // máquina elegida: debajo de las tarjetas sale su ficha con los botones
/* Tarjeta compacta (dos por fila). Al tocarla se abre su ficha debajo. */
function htmlLavadora(e) {
  const m = e.maquina, id = esc(m.id), q = esc(e.quien), mia = e.quien && e.quien === yo();
  const grande = { libre: "Libre", en_marcha: `Acaba ${horaDe(e.fin)}`, terminada: "Terminada", ropa_dentro: "Ropa dentro" }[e.estado];
  const corto = e.estado === "libre" ? "Toca para poner" : e.estado === "en_marcha" ? `${mia ? "Tuya" : q} · ${Lavadoras.duracion(e.faltan)}`
    : `${mia ? "Tu ropa" : q}${e.desde ? ` · hace ${Lavadoras.duracion(e.desde)}` : ""}`;
  return `<button type="button" class="lavadora est-${e.estado}${mia ? " mia" : ""}" id="lav-${id}" data-maquina="${id}" aria-pressed="${lavAbierta === m.id}">`
    + `${anilloLav(e)}<span class="lav-nombre">${esc(m.nombre)}</span><span class="pastilla">${TEXTO_EST[e.estado]}</span>`
    + `<span class="lav-grande">${grande}</span><span class="lav-corto">${corto}</span></button>`;
}

/* La ficha de la máquina elegida: quién, hasta cuándo, botones o el formulario para ponerla. */
function htmlFichaLav(e) {
  const m = e.maquina, id = esc(m.id), q = esc(e.quien), mia = e.quien && e.quien === yo();
  let h = `<section class="lav-ficha est-${e.estado}" aria-label="${esc(m.nombre)}"><h3>${esc(m.nombre)}</h3>`;
  if (e.estado === "libre") h += '<p class="lav-detalle">Libre ahora mismo.</p>';
  else if (e.estado === "en_marcha") {
    h += `<p class="lav-detalle">${mia ? "<b>Es la tuya</b>" : `La ha puesto <b>${q}</b>`} · acaba a las <b>${horaDe(e.fin)}</b>, quedan ${Lavadoras.duracion(e.faltan)}</p>`;
  } else {
    h += `<p class="lav-detalle">${mia ? "<b>Es tu ropa</b>" : `Ropa de <b>${q}</b>`} · acabó a las ${horaDe(e.fin)}${e.desde ? `, hace ${Lavadoras.duracion(e.desde)}` : ""}</p>`;
  }
  if (lavForm && lavForm.id === m.id) h += htmlFormLav();
  else {
    // En marcha, solo quien la ha puesto puede decir que ya ha acabado o corregirla.
    const b = [], ajena = e.estado === "en_marcha" && !mia;
    if (ajena) b.push(`<p class="suave lav-ajena">Solo ${q} puede marcarla como acabada o corregirla.</p>`);
    else if (e.estado !== "libre") b.push(`<button type="button" class="instalar" data-sacar="${id}">${e.estado === "en_marcha" ? "Ya ha acabado" : "Ya la he sacado"}</button>`);
    if (e.estado !== "en_marcha") b.push(`<button type="button" class="instalar primario" data-poner="${id}">Poner colada</button>`);
    else if (!ajena) b.push(`<button type="button" class="instalar" data-poner="${id}">Corregir</button>`);
    h += `<div class="botones">${b.join("")}</div>`;
  }
  return h + "</section>";
}

// La duración la pone cada uno (horas y minutos, la que marque la lavadora); se recuerda la última que usó.
const CLAVE_LAV_DURACION = "seminarium.v1.lavadoras-duracion";
const minutosForm = () => lavForm.h * 60 + lavForm.m;
function nuevoFormLav(id) {
  const d = leer(CLAVE_LAV_DURACION, 60);
  return { id, h: Math.floor(d / 60), m: d % 60 };
}
function htmlFormLav() {
  let h = '<div class="lav-form">';
  if (!yo()) {
    h += `<label class="quien">¿Quién eres? <select id="lav-yo"><option value="">Elige tu nombre</option>`
      + [...T.personas].sort((a, b) => a.localeCompare(b, "es")).map((n) => `<option>${esc(n)}</option>`).join("") + "</select></label>";
  }
  const opciones = (valores, actual, txt) => valores.map((v) => `<option value="${v}"${v === actual ? " selected" : ""}>${txt(v)}</option>`).join("");
  h += '<p class="suave">¿Cuánto dura el programa?</p><div class="duracion">'
    + `<label><select id="lav-h" aria-label="Horas">${opciones([0, 1, 2, 3, 4, 5], lavForm.h, (v) => v)}</select> h</label>`
    + `<label><select id="lav-m" aria-label="Minutos">${opciones(Array.from({ length: 60 }, (_, i) => i), lavForm.m, (v) => String(v).padStart(2, "0"))}</select> min</label></div>`;
  const min = minutosForm();
  h += `<p class="lav-acaba">${min >= 1 ? `Acabará a las <b>${horaDe(ahoraLav() + min * 60000)}</b>` : "Pon cuánto dura"}</p>`;
  return h + `<div class="botones"><button type="button" class="instalar primario" id="lav-empezar"${lavEnviando ? " disabled" : ""}>${lavEnviando ? "Guardando…" : "Empezar"}</button>`
    + `<button type="button" class="instalar" id="lav-cancelar">Cancelar</button></div></div>`;
}

function pintarLavadoras() {
  const caja = $("lavadoras");
  if (!LD.script_url) {
    caja.innerHTML = `<div class="panel"><h3>Falta un paso</h3><p class="suave">Para que todos veáis lo mismo al momento, las lavadoras se apuntan en una hoja de Google.
      Hay que montarla una vez (scripts/lavadoras-script.gs) y poner su dirección en lavadoras-datos.js.</p></div>`;
    return;
  }
  if (!lav.hoja) {
    caja.innerHTML = htmlEsqueletoLav();
    cargarLavadoras().then(() => { if (lav.hoja) pintarLavadoras(); else caja.innerHTML = htmlSinCopia("de las lavadoras"); });
    return;
  }
  const todas = lavTodas(), elegida = todas.find((e) => e.maquina.id === lavAbierta);
  let h = `<div class="lav-rejilla">${todas.map(htmlLavadora).join("")}</div>` + (elegida ? htmlFichaLav(elegida) : "");
  if (lavAviso) h = `<p class="origen borrador">${esc(lavAviso)}</p>` + h;
  if (lav.sinConexion) h = htmlAvisoRed(lav.guardado) + h;
  h += '<p class="origen">Apúntate al poner la colada y pulsa «Ya la he sacado» al recogerla. Si te olvidas, a los '
    + `${LD.aviso_ropa_dentro} minutos de acabar sale «Ropa dentro».</p>`;
  caja.innerHTML = h;
}

// Botones de las tarjetas (un solo escuchador para todo lo que se repinta)
$("lavadoras").addEventListener("click", (ev) => {
  const b = ev.target.closest("button");
  if (!b || lavEnviando) return;
  if (b.dataset.maquina) {   // tarjeta: abre o cierra su ficha
    const id = b.dataset.maquina;
    lavForm = null; lavAviso = "";
    lavAbierta = lavAbierta === id ? null : id;
    pintarLavadoras();
    return;
  }
  const todas = lavTodas();
  const ajena = (mid) => { const e = todas.find((x) => x.maquina.id === mid); return e && e.estado === "en_marcha" && e.quien !== yo(); };
  if ((b.dataset.poner && ajena(b.dataset.poner)) || (b.dataset.sacar && ajena(b.dataset.sacar))) return;
  if (b.dataset.poner) {
    const m = LD.maquinas.find((x) => x.id === b.dataset.poner);
    lavForm = nuevoFormLav(m.id); lavAbierta = m.id; lavAviso = "";
    pintarLavadoras();
    document.querySelector(".lav-ficha").scrollIntoView({ block: "nearest", behavior: "smooth" });
  } else if (b.dataset.sacar) {
    const e = todas.find((x) => x.maquina.id === b.dataset.sacar);
    if (e.estado === "en_marcha" && !confirm(`Aún le quedan ${Lavadoras.duracion(e.faltan)}. ¿Seguro que ya no está en marcha?`)) return;
    enviarLav({ accion: "sacar", maquina: e.maquina.id, quien: yo() });
  } else if (b.id === "lav-cancelar") { lavForm = null; pintarLavadoras(); }
  else if (b.id === "lav-empezar") {
    const m = LD.maquinas.find((x) => x.id === lavForm.id), min = minutosForm();
    if (!yo()) { lavAviso = "Elige tu nombre para que se sepa de quién es la ropa."; pintarLavadoras(); return; }
    if (!(min >= 1 && min <= 600)) { lavAviso = "Pon cuánto dura el programa."; pintarLavadoras(); return; }
    if (ajena(m.id)) { lavForm = null; lavAviso = "Ya la ha puesto otro mientras tanto: solo quien la puso puede corregirla."; pintarLavadoras(); return; }
    escribir(CLAVE_LAV_DURACION, min);
    enviarLav({ accion: "poner", maquina: m.id, quien: yo(), programa: "", minutos: min });
  }
});
$("lavadoras").addEventListener("change", (ev) => {
  if (ev.target.id === "lav-yo") { escribir(CLAVE_TAREAS, { yo: ev.target.value }); lavAviso = ""; pintarLavadoras(); }
  if (ev.target.id === "lav-h" || ev.target.id === "lav-m") {
    lavForm[ev.target.id.slice(4)] = Number(ev.target.value); lavAviso = ""; pintarLavadoras();
  }
});

/* Mientras se ve la pantalla: la cuenta atrás cada 20 s y lo de los demás cada 30 s (si la app está delante). */
function vigilarLavadoras(si) {
  clearInterval(lavReloj); lavReloj = null;
  if (!si || !LD.script_url) return;
  let n = 0;
  lavReloj = setInterval(() => {
    if (document.hidden) return;
    if (++n % 3 === 0 && !lavForm && !lavEnviando) cargarLavadoras().then(pintarLavadoras);
    else if (!lavForm) pintarLavadoras();   // con el formulario abierto no se repinta (se cerraría el desplegable)
  }, 10000);
}
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  if (!$("v-lavadoras").hidden && !lavForm) cargarLavadoras().then(pintarLavadoras);
  else if (!$("v-inicio").hidden) cargarLavadoras().then(resumenLavadoras);
});

/* Desde el QR de cada máquina (#lavadora/ID): abre «Poner colada» de esa máquina (si no está en marcha). */
async function abrirLavadora(id) {
  const m = LD.maquinas.find((x) => x.id === id);
  if (!m || !LD.script_url) return;
  await cargarLavadoras();
  const e = lavTodas().find((x) => x.maquina.id === id);
  lavAbierta = id;
  if (e && e.estado !== "en_marcha") lavForm = nuevoFormLav(id);
  pintarLavadoras();
  const f = document.querySelector(".lav-ficha");
  if (f) f.scrollIntoView({ block: "nearest" });
}

/* ---------- ajustes ---------- */
function pintarAjustes() {
  const caja = $("ajustes-modulos"); caja.replaceChildren();
  const a = ajustes();
  for (const m of MODULOS.filter((x) => x.ocultable)) {
    const l = document.createElement("label"); l.className = "interruptor";
    l.innerHTML = `<span>${esc(m.nombre)}<small>${esc(m.desc)}</small></span>`;
    const c = document.createElement("input"); c.type = "checkbox"; c.checked = !a.ocultos.includes(m.id);
    c.setAttribute("aria-label", `Mostrar ${m.nombre}`);
    c.addEventListener("change", () => {
      const ocultos = new Set(ajustes().ocultos);
      if (c.checked) ocultos.delete(m.id); else ocultos.add(m.id);
      escribir(CLAVE_AJUSTES, { ...ajustes(), ocultos: [...ocultos] });
    });
    l.appendChild(c); caja.appendChild(l);
  }
}

/* ---------- navegación ---------- */
/* Tres pestañas abajo: «Hoy» (#, la portada), «Apps» (#apps) y «Ajustes» (#ajustes). Las demás pantallas recuerdan
   desde cuál se entró, para que «Volver» y la pestaña marcada lleven allí. */
let pestana = "inicio";
function ir() {
  let [v, arg, arg2] = location.hash.replace("#", "").split("/");
  v = v || "inicio";
  if (v === "lavadora") v = "lavadoras";   // #lavadora/ID: el QR de cada máquina
  const vistas = ["inicio", "apps", "hoy", "tareas", "calendario", "cumpleanos", "lavadoras", "horas", "ajustes"];
  if (!vistas.includes(v)) v = "inicio";
  if (v === "inicio" || v === "apps" || v === "ajustes") pestana = v;
  for (const n of vistas) $("v-" + n).hidden = n !== v;
  for (const n of ["inicio", "apps", "ajustes"]) {
    if (n === pestana) $("tab-" + n).setAttribute("aria-current", "page"); else $("tab-" + n).removeAttribute("aria-current");
  }
  for (const a of document.querySelectorAll(".volver")) {
    a.href = pestana === "apps" ? "#apps" : pestana === "ajustes" ? "#ajustes" : "#";
    a.querySelector("span").textContent = pestana === "apps" ? "Apps" : pestana === "ajustes" ? "Ajustes" : "Hoy";
  }
  vigilarLavadoras(v === "lavadoras");
  if (v === "inicio") pintarInicio();
  if (v === "apps") pintarApps();
  if (v === "hoy") { diaElegido = null; pintarHoy(); }
  if (v === "tareas") { tareasLunes = null; pintarTareas(); }
  if (v === "calendario") { calMes = null; calDia = null; pintarCalendario(); }
  if (v === "cumpleanos") pintarCumpleanos();
  if (v === "ajustes") pintarAjustes();
  if (v === "horas") Horas.abrir(arg, arg2);
  window.scrollTo(0, 0);
  if (v === "lavadoras") { lavForm = null; lavAbierta = null; lavAviso = ""; if (arg) abrirLavadora(decodeURIComponent(arg)); else { pintarLavadoras(); cargarLavadoras().then(pintarLavadoras); } }
}
addEventListener("hashchange", ir);
ir();

/* ---------- recuperarse sola al volver la conexión ---------- */
/* Si lo que se ve es una copia guardada, se reintenta al volver la red, al volver a la app y cada 30 s mientras esté abierta. */
function reintentar() {
  if (document.hidden || (!sinRedHoy && !lav.sinConexion)) return;
  const v = location.hash.replace("#", "").split("/")[0] || "inicio";
  if (v === "inicio") { resumenHoy(); resumenLavadoras(); }
  else if (v === "hoy") pintarHoy();
  else if (v === "lavadoras" && !lavForm && !lavEnviando) cargarLavadoras().then(pintarLavadoras);
}
addEventListener("online", reintentar);
document.addEventListener("visibilitychange", reintentar);
setInterval(reintentar, 30000);

/* ---------- instalación y funcionamiento sin conexión ---------- */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
let aviso = null;
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); aviso = e; $("instalar").hidden = false; });
$("instalar").addEventListener("click", async () => { if (!aviso) return; aviso.prompt(); await aviso.userChoice; aviso = null; $("instalar").hidden = true; });
addEventListener("appinstalled", () => { $("instalar").hidden = true; $("instalar-texto").textContent = "Ya está instalada en este dispositivo."; });
/* Dentro de la app de Android (movil/): sus avisos se encienden y apagan en los ajustes del móvil. */
const appAndroid = window.SeminariumAndroid;
if (appAndroid) {
  $("instalar-texto").textContent = "Estás usando la app de Android: Seminarium se actualiza sola. Para el widget, mantén pulsada la pantalla de inicio y busca Seminarium en «Widgets».";
  $("avisos-app").hidden = false;
  $("avisos-app").addEventListener("click", () => appAndroid.abrirAvisos());
} else if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) $("instalar-texto").textContent = "Ya está instalada en este dispositivo.";
else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) $("instalar-texto").textContent = "En iPhone o iPad: en Safari, pulsa Compartir y luego «Añadir a pantalla de inicio».";
if (!appAndroid && /android/i.test(navigator.userAgent)) $("instalar-android").hidden = false;
