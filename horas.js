"use strict";
/* Horas: la Liturgia de las Horas (Oficio de lectura, Laudes, Tercia, Sexta, Nona, Vísperas y Completas)
   y las lecturas de la misa del día, en la interfaz de Seminarium.
   Los textos y el calendario los genera la librería abierta Breviarium (https://github.com/Breviarium-app/breviarium--core).
   Los textos son de la Liturgia de las Horas en español (CEE): NO se copian a este repositorio; la página los carga
   de la librería publicada y el service worker los guarda para usarlos sin conexión.
   Para cambiar de dónde salen, basta con cambiar FUENTE (por ejemplo a una copia local con permiso). */
const Horas = (function () {
  const FUENTE = "https://cdn.jsdelivr.net/npm/breviarium@3.2.1/dist/breviarium.es.js";
  const CLAVE = "seminarium.v1.horas";   // { tam: 0..3 }

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const aFecha = (s) => new Date(s + "T12:00:00");
  const sumar = (s, n) => { const d = aFecha(s); d.setDate(d.getDate() + n); return iso(d); };
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const largo = (s) => { const d = aFecha(s); return `${DIAS[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`; };
  const leerAj = () => { try { return JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) { return {}; } };
  const guardarAj = (o) => { try { localStorage.setItem(CLAVE, JSON.stringify({ ...leerAj(), ...o })); } catch (e) { /* nada */ } };

  /* ---------- las horas ---------- */
  const SVG = {
    oficio: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M19 19v2H6"/><path d="M9 8h6M9 11h4"/>',
    laudes: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0"/><path d="M12 5v3M4.6 9.6l2 2M19.4 9.6l-2 2M2 14h2M20 14h2"/>',
    tercia: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
    sexta: '<circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>',
    nona: '<circle cx="10" cy="12" r="4"/><path d="M10 4v2M10 18v2M2 12h2M16 12h1M4.6 6.6 6 8M14 16l1.4 1.4M4.6 17.4 6 16"/><path d="M17 8.5l4 3.5-4 3.5"/>',
    visperas: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0"/><path d="M12 9v-2M12 5l-2 2M12 5l2 2"/><path d="M2 14h2M20 14h2"/>',
    completas: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/><path d="M16 4v3M14.5 5.5h3"/>',
    misa: '<path d="M12 3v18M6 9h12"/><path d="M5 21h14"/>',
  };
  const ico = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${SVG[n]}</svg>`;
  const HORAS = [
    { id: "oficio", nombre: "Oficio de lectura", desc: "Salmos y las lecturas de la Palabra y de los Padres", fn: "getOfficium", cuando: "Cualquier hora" },
    { id: "laudes", nombre: "Laudes", desc: "Oración de la mañana", fn: "getLaudes", cuando: "Mañana" },
    { id: "tercia", nombre: "Tercia", desc: "Hora intermedia de la mañana", fn: "getTertia", cuando: "9:00" },
    { id: "sexta", nombre: "Sexta", desc: "Hora intermedia del mediodía", fn: "getSexta", cuando: "12:00" },
    { id: "nona", nombre: "Nona", desc: "Hora intermedia de la tarde", fn: "getNona", cuando: "15:00" },
    { id: "visperas", nombre: "Vísperas", desc: "Oración de la tarde", fn: "getVesperae", cuando: "Tarde" },
    { id: "completas", nombre: "Completas", desc: "Oración antes de dormir", fn: "getCompletorium", cuando: "Noche" },
  ];
  const MISA = { id: "misa", nombre: "Lecturas de la misa", desc: "Primera lectura, salmo, segunda lectura y Evangelio", fn: "getLectures", cuando: "Eucaristía" };
  const PORID = Object.fromEntries([...HORAS, MISA].map((h) => [h.id, h]));
  const CANTICO = { laudes: ["Cántico de Zacarías", "Benedictus · Lc 1, 68-79"], visperas: ["Cántico de la Virgen", "Magnificat · Lc 1, 46-55"], completas: ["Cántico de Simeón", "Nunc dimittis · Lc 2, 29-32"] };
  const SUBTITULO = { laudes: "Oración de la mañana", visperas: "Oración de la tarde", completas: "Oración antes de dormir", oficio: "Oficio de lectura", tercia: "Hora intermedia", sexta: "Hora intermedia", nona: "Hora intermedia", misa: "Palabra de Dios" };

  /* La hora que toca según el reloj (el Oficio de lectura vale a cualquier hora, no se sugiere). */
  function horaActual() {
    const m = new Date().getHours() * 60 + new Date().getMinutes();
    return m < 9 * 60 ? "laudes" : m < 11 * 60 + 30 ? "tercia" : m < 14 * 60 ? "sexta" : m < 17 * 60 ? "nona" : m < 21 * 60 ? "visperas" : "completas";
  }

  /* ---------- la librería ---------- */
  let libP = null, inst = null;
  function instancia() {
    if (!libP) libP = import(FUENTE).then((m) => { const B = m.default || m.Breviarium; inst = new B(new Date()); return inst; })
      .catch((e) => { libP = null; throw e; });
    return libP;
  }
  const memo = new Map();
  function pedir(clave, f) { if (!memo.has(clave)) memo.set(clave, f().catch((e) => { memo.delete(clave); throw e; })); return memo.get(clave); }
  const infoDe = (fecha) => pedir("i" + fecha, async () => (await instancia()).getLiturgyInformation(aFecha(fecha)));
  const horaDe = (fecha, h) => pedir(h.id + fecha, async () => (await instancia())[h.fn](aFecha(fecha)));
  const invitatorioDe = (fecha) => pedir("v" + fecha, async () => {
    const b = await instancia();
    const [ant, salmos] = await Promise.all([b.getInvitatorium(aFecha(fecha)), b.getInvitatoriumPsalms()]);
    return { ant, salmos };
  });

  /* ---------- color, tiempo y rango ---------- */
  const COLOR = { GREEN: "verde", RED: "rojo", PURPLE: "morado", ROSE: "rosa", WHITE: "blanco", GOLD: "blanco", BLUE: "azul", BLACK: "morado" };
  const TIEMPO = { ADVENT: "Adviento", CHRISTMAS_TIME: "Navidad", CHRISTMAS: "Navidad", LENT: "Cuaresma", HOLY_WEEK: "Semana Santa", EASTER_TRIDUUM: "Triduo pascual",
    EASTER_TIME: "Pascua", EASTER: "Pascua", ORDINARY_TIME: "Tiempo ordinario" };
  const RANGO = { SOLEMNITY: "Solemnidad", FEAST: "Fiesta", MEMORIAL: "Memoria", OPTIONAL_MEMORIAL: "Memoria libre", SUNDAY: "Domingo", WEEKDAY: "Feria",
    TRIDUUM: "Triduo pascual", HOLY_WEEK: "Semana Santa", COMMEMORATION: "Conmemoración" };
  function resumen(info) {
    if (!info) return { color: "", nombre: "", tiempo: "", rango: "" };
    let color = COLOR[info.color] || "blanco";
    if (/inmaculada/i.test(info.celebration || "")) color = "azul";   // privilegio de España: la Inmaculada, de azul (como en Liturgia)
    const tiempo = (info.seasons || []).map((s) => TIEMPO[s]).filter(Boolean)[0] || "";
    const sal = info.psaltery_week ? `Salterio, semana ${info.psaltery_week}` : "";
    return { color, nombre: info.celebration || "", tiempo, rango: RANGO[info.rank] || "", salterio: sal, ciclo: info.cycle ? `Ciclo ${info.cycle}` : "" };
  }

  /* ---------- texto litúrgico → HTML ---------- */
  function en(s) {   // en línea: $rúbrica$, _cursiva_, <i>
    let t = esc(s);
    t = t.replace(/\$([^$]*)\$/g, (_, x) => `<span class="rub">${x.trim()}</span>`);
    t = t.replace(/&lt;i&gt;([\s\S]*?)&lt;\/i&gt;/g, "<i>$1</i>");
    t = t.replace(/(^|[\s(¡¿«])_([^_]+)_(?=[\s).,;:!?»]|$)/g, "$1<i>$2</i>");
    return t;
  }
  function bloque(s) {   // párrafos separados por línea en blanco; los saltos simples son versos
    return String(s || "").trim().split(/\n{2,}/).filter(Boolean).map((p) =>
      `<p${/^Gloria al Padre/.test(p) ? ' class="gloria"' : ""}>${p.split("\n").map(en).join("<br>")}</p>`).join("");
  }
  function limpio(h) {   // el HTML del invitatorio: solo p, br, small, i, b y sin atributos
    return String(h || "").replace(/<\/?(?!(?:p|br|small|i|b)\b)[a-z][^>]*>/gi, "").replace(/<(p|br|small|i|b)\b[^>]*?(\/?)>/gi, "<$1$2>");
  }
  const sinGuiones = (s) => String(s || "").replace(/^_+|_+$/g, "").trim();
  const ant = (s) => (s && sinGuiones(s)) ? `<p class="ant"><b>Ant.</b> <i>${en(sinGuiones(s))}</i></p>` : "";
  const resp = (arr) => !Array.isArray(arr) || !arr.length ? "" : `<div class="resps">${arr.map((l) => `<p>${en(l)}</p>`).join("")}</div>`;
  function citaTitulo(c) {   // «Salmo 35: Depravación…» → referencia + lema
    c = String(c || "").trim();
    const i = c.indexOf(": ");
    return i > 0 ? `<span class="ref">${en(c.slice(0, i))}</span><span class="lema">${en(c.slice(i + 2))}</span>` : `<span class="ref">${en(c)}</span>`;
  }
  const arreglaCita = (c) => String(c || "").replace(/^Dibro /, "Del libro ");   // errata de los datos

  /* ---------- año I / II del Oficio de lectura ---------- */
  function anioDe(fecha) {   // el ciclo ferial va por el año civil en que termina el año litúrgico: impar → I, par → II
    const d = aFecha(fecha), y = d.getFullYear();
    const d1 = new Date(y, 10, 27); d1.setDate(d1.getDate() + ((7 - d1.getDay()) % 7));
    return (d >= d1 ? y + 1 : y) % 2 ? "i" : "p";
  }

  /* ---------- una sección y sus piezas ---------- */
  const sec = (id, titulo, html, sub) => html ? `<section class="hr-sec" id="hr-${id}"><h3>${esc(titulo)}${sub ? `<small>${esc(sub)}</small>` : ""}</h3>${html}</section>` : "";
  function salmodia(o) {
    let h = "";
    for (const n of ["primer", "segundo", "tercer"]) {
      const t = o[`${n}_salmo_texto`];
      if (!t) continue;
      h += `<div class="salmo">${ant(o[`${n}_salmo_antifona`])}<h4>${citaTitulo(o[`${n}_salmo_cita`])}</h4>${bloque(t)}</div>`;
    }
    return h;
  }
  function invitatorio(inv, sel) {
    if (!inv || !inv.salmos || !inv.salmos.length) return "";
    const s = inv.salmos.find((x) => x.id === sel) || inv.salmos[0];
    const tabs = `<div class="hr-opc" role="tablist" aria-label="Salmo del invitatorio">${inv.salmos.map((x) =>
      `<button type="button" role="tab" data-acc="inv" data-id="${esc(x.id)}" aria-selected="${x.id === s.id}">${esc((x.title || x.id).split(":")[0].replace("Salmo ", "Sal "))}</button>`).join("")}</div>`;
    return sec("inv", "Invitatorio", `<p class="rubrica">Señor, ábreme los labios. Y mi boca proclamará tu alabanza.</p>`
      + `<p class="ant"><b>Ant.</b> <i>${en(inv.ant && inv.ant.val)}</i></p>${tabs}<h4>${citaTitulo(s.title)}</h4><div class="html-salmo">${limpio(s.psalm)}</div>`, "Una vez al día");
  }
  function oracion(texto) { return texto ? sec("oracion", "Oración", bloque(texto)) : ""; }
  function lecturaBreve(cita, texto) { return texto ? sec("lectura", "Lectura breve", `<p class="cita">${en(cita)}</p>${bloque(texto)}`) : ""; }
  function cantico(hora, o) {
    const c = CANTICO[hora];
    if (!c || !o.cantico_evangelico_antifona) return "";
    return sec("cantico", c[0], `${ant(o.cantico_evangelico_antifona)}<p class="rubrica">Aquí se reza el ${esc(c[1])}.</p>`);
  }
  function preces(o) {
    if (!o.preces_contenido || !o.preces_contenido.length) return "";
    const items = o.preces_contenido.map((p) => `<li>${en(String(p).replace(/^-\s*/, ""))}</li>`).join("");
    const r = sinGuiones(o.preces_respuesta);
    return sec("preces", "Preces", `<p>${en(o.preces_intro)}</p>${r ? `<p class="resp-pueblo"><b>Respuesta:</b> <i>${en(r)}</i></p>` : ""}<ul class="preces">${items}</ul>`)
      + sec("padrenuestro", "Padrenuestro", `<p>${en(sinGuiones(o.invitacion_padrenuestro))}</p><p class="rubrica">Padre nuestro…</p>`);
  }

  /* ---------- cada hora ---------- */
  function htmlHora(h, o, fecha, estado, inv) {
    const e = estado;
    let x = "";
    const indice = [];
    const add = (id, nombre, html) => { if (html) { x += html; indice.push([id, nombre]); } };
    if (h.id === "oficio" || h.id === "laudes") add("inv", "Invitatorio", invitatorio(inv, e.inv));
    add("himno", "Himno", sec("himno", "Himno", bloque(o.himno)));
    add("salmos", "Salmos", sec("salmos", "Salmodia", salmodia(o)));
    if (h.id === "oficio") {
      const v = e.anio;
      const pick = (k) => o[`${k}_${v}`] ?? o[`${k}_a`] ?? "";
      const hayAnios = o.lectura_biblica_texto_i && o.lectura_biblica_texto_p && (o.lectura_biblica_texto_i !== o.lectura_biblica_texto_p
        || o.lectura_patristica_texto_i !== o.lectura_patristica_texto_p);
      const ctl = hayAnios ? `<div class="hr-opc" role="tablist" aria-label="Año de las lecturas">`
        + `<button type="button" role="tab" data-acc="anio" data-id="i" aria-selected="${v === "i"}">Año I</button>`
        + `<button type="button" role="tab" data-acc="anio" data-id="p" aria-selected="${v === "p"}">Año II</button></div>` : "";
      add("versiculo", "Versículo", sec("versiculo", "Versículo", resp(o.responsorio1)));
      const tit = (k) => pick(k);
      add("lectura1", "Lectura bíblica", sec("lectura1", "Primera lectura", ctl + `<p class="cita">${en(arreglaCita(tit("lectura_biblica_cita")))}</p><h4 class="titulo-lect">${en(tit("lectura_biblica_titulo"))}</h4>${bloque(pick("lectura_biblica_texto"))}`));
      add("resp1", "Responsorio", sec("resp1", "Responsorio", resp(o[`responsorio2_${v}`] || o.responsorio2_a)));
      add("lectura2", "Lectura de los Padres", sec("lectura2", "Segunda lectura", `<p class="cita">${en(tit("lectura_patristica_cita"))}</p><h4 class="titulo-lect">${en(tit("lectura_patristica_titulo"))}</h4>${bloque(pick("lectura_patristica_texto"))}`));
      add("resp2", "Responsorio", sec("resp2", "Responsorio", resp(o[`responsorio3_${v}`] || o.responsorio3_a)));
      add("oracion", "Oración", oracion(o.oracion_final));
    } else if (h.id === "completas") {
      const pascua = (e.info && (e.info.seasons || []).some((s) => /EASTER/.test(s))) && o.responsorio_pascua;
      add("lectura", "Lectura breve", lecturaBreve(o.lectura_biblica_cita, o.lectura_biblica_texto));
      add("resp", "Responsorio", sec("resp", "Responsorio breve", resp(pascua ? o.responsorio_pascua : o.responsorio)));
      add("cantico", "Cántico", cantico("completas", o));
      add("oracion", "Oración", sec("oracion", "Oración", bloque(o.final)));
    } else {
      add("lectura", "Lectura breve", lecturaBreve(o.lectura_biblica_cita, o.lectura_biblica));
      add("resp", "Responsorio", sec("resp", h.id === "laudes" || h.id === "visperas" ? "Responsorio breve" : "Versículo", resp(o.responsorios)));
      add("cantico", "Cántico", cantico(h.id, o));
      const p = preces(o);
      if (p) { add("preces", "Preces", p); }
      add("oracion", "Oración", oracion(o.oracion_final));
    }
    return { cuerpo: x, indice };
  }

  const TIPOS = { FIRSTLECTURE: "Primera lectura", PSALM: "Salmo responsorial", SECONDLECTURE: "Segunda lectura", SEQUENCE: "Secuencia", ACCLAMATION: "Aleluya", GOSPEL: "Evangelio" };
  const ORDEN = Object.keys(TIPOS);
  /* Las lecturas vienen mezcladas: las propias de la celebración (CELEBRATION_…) y las del día, a veces con huecos vacíos,
     y los domingos una por cada ciclo (A, B, C). Se separan en opciones. */
  function misaOpciones(datos) {
    const out = [];
    for (const e of datos || []) {
      const con = (e.lecturas || []).filter((l) => l.ref || l.texto);
      const prop = con.filter((l) => /^CELEBRATION_/.test(l.type)), com = con.filter((l) => !/^CELEBRATION_/.test(l.type));
      const ciclo = (/^YEAR_([ABC])$/.exec(e.cycle || "") || [])[1] || "";
      const sets = [prop, com].filter((x) => x.length);
      for (const set of sets) {
        const lecturas = set.map((l) => ({ ...l, tipo: String(l.type).replace(/^CELEBRATION_/, "") }))
          .sort((x, y) => ORDEN.indexOf(x.tipo) - ORDEN.indexOf(y.tipo));
        out.push({ lecturas, ciclo, etiqueta: ciclo ? `Ciclo ${ciclo}` : sets.length > 1 ? (set === prop ? "Celebración" : "Del día") : "Misa" });
      }
    }
    return out.sort((x, y) => (x.ciclo || "").localeCompare(y.ciclo || ""));
  }
  function htmlMisa(o) {
    let x = "";
    const indice = [];
    o.lecturas.forEach((l, i) => {
      const nombre = TIPOS[l.tipo] || "Lectura";
      indice.push([`m${i}`, nombre]);
      const cuerpo = l.tipo === "ACCLAMATION"
        ? `<p class="ant"><i>${en(sinGuiones(l.ref))}</i></p>${bloque(l.texto)}`
        : `<p class="cita">${citaTitulo(l.ref)}</p>${bloque(l.texto)}`;
      x += sec(`m${i}`, nombre, cuerpo);
    });
    return { cuerpo: x, indice };
  }

  /* ---------- pantallas ---------- */
  let ruta = { hora: null, fecha: iso(new Date()) };
  let ficha = 0;   // para descartar respuestas que llegan tarde
  const estado = { opcion: null, anio: null, inv: "psalm94" };
  const aj = () => ({ tam: 1, ...leerAj() });
  const hoyIso = () => iso(new Date());
  /* «Volver» lleva a la pestaña desde la que se entró (la gestiona app.js con la variable pestana). */
  function atras() {
    const p = typeof pestana !== "undefined" ? pestana : "inicio";
    return p === "apps" ? ["#apps", "Apps"] : p === "ajustes" ? ["#ajustes", "Ajustes"] : ["#", "Hoy"];
  }
  const flecha = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const hashLista = (f) => (f === hoyIso() ? "#horas" : `#horas/${f}`);
  const hashHora = (h, f) => `#horas/${h}${f === hoyIso() ? "" : "/" + f}`;

  function cabeceraDia(fecha, info, enlace) {
    const r = resumen(info);
    const hoy = fecha === hoyIso();
    const nav = `<div class="nav-semana hr-nav"><a href="${enlace(sumar(fecha, -1))}" aria-label="Día anterior">‹</a>`
      + `<div><b>${esc(largo(fecha))}</b><small>${hoy ? "Hoy" : `<a class="hr-hoy" href="${enlace(hoyIso())}">Volver a hoy</a>`}</small></div>`
      + `<a href="${enlace(sumar(fecha, 1))}" aria-label="Día siguiente">›</a></div>`;
    const tarjeta = info ? `<div class="hr-dia" data-color="${r.color}"><small>${esc([r.tiempo, r.rango].filter(Boolean).join(" · "))}</small>`
      + `<h2>${esc(r.nombre)}</h2><p><span class="color">${esc(r.color.charAt(0).toUpperCase() + r.color.slice(1))}</span>${r.salterio ? ` · ${esc(r.salterio)}` : ""}</p></div>`
      : `<div class="hr-dia hr-carga"><small>&nbsp;</small><h2>&nbsp;</h2><p>&nbsp;</p></div>`;
    return nav + tarjeta;
  }

  function filaHora(h, fecha, ahora) {
    return `<a class="hr-fila${ahora ? " ahora" : ""}" href="${hashHora(h.id, fecha)}"><span class="ico">${ico(h.id)}</span>`
      + `<span class="txt"><b>${esc(h.nombre)}</b><small>${esc(h.desc)}</small></span>`
      + `<span class="cuando">${ahora ? '<i class="pastilla-ahora">Ahora</i>' : esc(h.cuando)}</span></a>`;
  }

  function pintarLista(fecha, info, error) {
    const cont = $("horas");
    const sug = fecha === hoyIso() ? horaActual() : null;
    cont.innerHTML = `<a class="hr-volver" href="${atras()[0]}">${flecha}${atras()[1]}</a>`
      + `<h2 class="titulo-vista">Liturgia de las Horas</h2>` + cabeceraDia(fecha, info, hashLista)
      + (error ? errorHtml() : "")
      + `<div class="hr-lista">${HORAS.map((h) => filaHora(h, fecha, h.id === sug)).join("")}</div>`
      + `<h3 class="hr-sub">Eucaristía</h3><div class="hr-lista">${filaHora(MISA, fecha, false)}</div>`
      + `<p class="hr-pie">Textos: Liturgia de las Horas en español, a través de la librería abierta <a href="https://github.com/Breviarium-app/breviarium--core" rel="noopener">Breviarium</a>.</p>`;
  }

  const errorHtml = () => `<div class="panel hr-error"><h3>No se han podido cargar los textos</h3>`
    + `<p class="suave">La primera vez hace falta conexión; después quedan guardados en este dispositivo.</p>`
    + `<button type="button" class="instalar primario" data-acc="reintentar">Reintentar</button></div>`;

  async function lista(fecha) {
    const mi = ++ficha;
    pintarLista(fecha, null, false);
    try {
      const info = await infoDe(fecha);
      if (mi === ficha) pintarLista(fecha, info, false);
    } catch (e) { if (mi === ficha) pintarLista(fecha, null, true); }
  }

  async function hora(id, fecha) {
    const h = PORID[id];
    const mi = ++ficha;
    const cont = $("horas");
    const cab = (info) => `<a class="hr-volver" href="${hashLista(fecha)}">${flecha}Horas</a>`
      + `<header class="hr-cab"><span class="ico">${ico(h.id)}</span><div><h2 class="titulo-vista">${esc(h.nombre)}</h2><p class="suave">${esc(SUBTITULO[h.id] || "")}</p></div></header>`
      + cabeceraDia(fecha, info, (f) => hashHora(h.id, f));
    cont.innerHTML = cab(null) + `<div class="hr-esq"><div class="hr-sec hr-carga"></div><div class="hr-sec hr-carga"></div></div>`;
    try {
      const [info, datos, inv] = await Promise.all([infoDe(fecha), horaDe(fecha, h), (h.id === "oficio" || h.id === "laudes") ? invitatorioDe(fecha) : null]);
      if (mi !== ficha) return;
      estado.info = info;
      if (!estado.anio) estado.anio = anioDe(fecha);
      const opciones = h.id === "misa" ? misaOpciones(datos) : Array.isArray(datos) ? datos : null;
      if (opciones && !opciones.length) throw new Error("sin datos");
      let sel = estado.opcion;
      if (opciones && (sel === null || sel >= opciones.length)) { sel = Math.max(0, opciones.findIndex((x) => x.ciclo && info && x.ciclo === info.cycle)); estado.opcion = sel; }
      const o = opciones ? opciones[sel] : datos;
      if (!o) throw new Error("sin datos");
      const { cuerpo, indice } = h.id === "misa" ? htmlMisa(o) : htmlHora(h, o, fecha, estado, inv);
      const tabsOpc = opciones && opciones.length > 1 ? `<div class="hr-opc hr-opc-hora" role="tablist" aria-label="Opciones del día">${opciones.map((x, i) =>
        `<button type="button" role="tab" data-acc="opc" data-id="${i}" aria-selected="${i === sel}">${esc(x.etiqueta || nombreOpcion(x))}</button>`).join("")}</div>` : "";
      const chips = `<nav class="hr-indice" aria-label="Partes">${indice.map(([id, n]) => `<button type="button" data-acc="ir" data-id="${esc(id)}">${esc(n)}</button>`).join("")}</nav>`;
      const tam = `<div class="hr-tam" aria-label="Tamaño de la letra"><button type="button" data-acc="tam" data-id="-1" aria-label="Letra más pequeña">A<small>−</small></button><button type="button" data-acc="tam" data-id="1" aria-label="Letra más grande">A<small>+</small></button></div>`;
      cont.innerHTML = cab(info) + tabsOpc + `<div class="hr-barra">${chips}${tam}</div>`
        + `<article class="hr-texto t${aj().tam}">${cuerpo}<p class="hr-fin">✠</p></article>`
        + `<p class="hr-pie">Textos: Liturgia de las Horas en español, a través de la librería abierta <a href="https://github.com/Breviarium-app/breviarium--core" rel="noopener">Breviarium</a>.</p>`;
    } catch (e) {
      if (mi !== ficha) return;
      cont.innerHTML = cab(null) + errorHtml();
    }
  }
  function nombreOpcion(x) {
    const feria = /^(advent|lent|easter|christmas|ordinary_time|holy_week|octave)/.test(String(x && x.id));
    return feria ? "Feria" : "Memoria";
  }

  /* ---------- entrada desde la navegación de Seminarium ---------- */
  function abrir(a1, a2) {
    const esFecha = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");
    if (a1 && PORID[a1]) {
      const f = esFecha(a2) ? a2 : hoyIso();
      if (ruta.hora !== a1 || ruta.fecha !== f) { estado.opcion = null; estado.anio = null; }
      ruta = { hora: a1, fecha: f };
      hora(a1, f);
    } else {
      const f = esFecha(a1) ? a1 : hoyIso();
      ruta = { hora: null, fecha: f };
      lista(f);
    }
  }

  /* Clics: opciones, año, salmo del invitatorio, tamaño de letra, índice y reintentar. */
  $("horas").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-acc]");
    if (!b) return;
    const acc = b.dataset.acc, id = b.dataset.id;
    if (acc === "reintentar") { memo.clear(); abrir(ruta.hora, ruta.fecha); return; }
    if (acc === "ir") {
      const el = $("hr-" + id);
      if (el) el.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      return;
    }
    if (acc === "tam") {
      const t = Math.max(0, Math.min(3, aj().tam + Number(id)));
      guardarAj({ tam: t });
      const x = document.querySelector(".hr-texto"); if (x) x.className = `hr-texto t${t}`;
      return;
    }
    if (acc === "opc") estado.opcion = Number(id);
    if (acc === "anio") estado.anio = id;
    if (acc === "inv") estado.inv = id;
    const y = window.scrollY;
    hora(ruta.hora, ruta.fecha).then(() => window.scrollTo(0, y));
  });

  return { abrir };
})();
