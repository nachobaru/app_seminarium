/**
 * Seminarium · Ausencias: quién falta y cuándo, para que el auxiliar de la semana sepa a quién cubrir.
 *
 * Cómo se monta (una sola vez, lo hace quien vaya a ser dueño de la hoja):
 *  1. Crea una hoja de cálculo nueva en Google Drive, p. ej. «Ausencias Seminarium».
 *  2. Extensiones → Apps Script. Borra lo que haya y pega este código. Guarda (icono del disquete).
 *  3. Implementar → Nueva implementación → tipo «Aplicación web».
 *     Ejecutar como: «Yo». Quién tiene acceso: «Cualquier usuario». Autoriza los permisos que pida.
 *  4. Copia la URL que acaba en /exec y ponla en ausencias-datos.js (script_url) del repositorio app_seminarium.
 *
 * (Si el proyecto de Apps Script no se creó desde la hoja sino suelto en script.google.com, pon en ID_HOJA el
 * identificador de la hoja: lo que hay entre /d/ y /edit en su dirección.)
 *
 * Si algún día cambias este código: Implementar → Gestionar implementaciones → lápiz → Versión: «Nueva versión».
 * Así la URL no cambia.
 *
 * Sin cuentas, como Lavadoras: cualquiera con la app puede apuntar que falta (él u otro) o anular un aviso.
 * La pestaña «Ausencias» es lo que ve la app (una fila por aviso; al anular se rellena la columna «Anulada»);
 * «Registro» guarda todo lo que se ha hecho, con quién lo hizo.
 */

const ID_HOJA = "";   // vacío: la hoja a la que está unido el script
const AUSENCIAS = "Ausencias";
const REGISTRO = "Registro";
const COLUMNAS = ["Id", "Quién falta", "Desde", "Hasta", "Marcado por", "Creada", "Anulada"];
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function doGet() {
  return responder(estado());
}

function doPost(e) {
  let p;
  try { p = JSON.parse(e.postData.contents); } catch (err) { return responder({ error: "peticion" }); }
  const por = String(p.por || "").trim().slice(0, 40);

  const cerrojo = LockService.getScriptLock();
  cerrojo.waitLock(20000);
  try {
    const hoja = pestana(AUSENCIAS, COLUMNAS);
    const ahora = new Date();
    if (p.accion === "faltar") {
      const quien = String(p.quien || "").trim().slice(0, 40);
      const desde = String(p.desde || ""), hasta = String(p.hasta || "");
      if (!quien) return responder({ error: "quien" });
      if (!FECHA.test(desde) || !FECHA.test(hasta) || hasta < desde) return responder({ error: "fechas" });
      const id = Utilities.getUuid().slice(0, 8);
      hoja.appendRow([id, quien, desde, hasta, por, ahora.toISOString(), ""]);
      apuntar(ahora, "Falta", quien + " (" + desde + " a " + hasta + ")", por);
    } else if (p.accion === "anular") {
      const fila = buscar(hoja, String(p.id || ""));
      if (fila) {
        hoja.getRange(fila, 7).setValue(ahora.toISOString());
        apuntar(ahora, "Anulada", hoja.getRange(fila, 2).getDisplayValue() + " (" + hoja.getRange(fila, 3).getDisplayValue() + ")", por);
      }
    } else {
      return responder({ error: "accion" });
    }
    SpreadsheetApp.flush();
    return responder(estado());
  } finally {
    cerrojo.releaseLock();
  }
}

/** Lo que ve la app: las ausencias que no están anuladas y que no acabaron hace más de una semana. */
function estado() {
  const datos = pestana(AUSENCIAS, COLUMNAS).getDataRange().getDisplayValues();
  const limite = Utilities.formatDate(new Date(Date.now() - 7 * 86400000), "Europe/Madrid", "yyyy-MM-dd");
  const ausencias = [];
  for (let i = 1; i < datos.length; i++) {
    const f = datos[i];
    if (!f[0] || f[6] || f[3] < limite) continue;
    ausencias.push({ id: f[0], quien: f[1], desde: f[2], hasta: f[3], por: f[4] });
  }
  return { ok: true, ahora: new Date().toISOString(), ausencias: ausencias };
}

function apuntar(cuando, accion, detalle, por) {
  pestana(REGISTRO, ["Fecha", "Acción", "Detalle", "Quién lo hizo"])
    .appendRow([Utilities.formatDate(cuando, "Europe/Madrid", "yyyy-MM-dd HH:mm"), accion, detalle, por]);
}

function pestana(nombre, cabecera) {
  const libro = ID_HOJA ? SpreadsheetApp.openById(ID_HOJA) : SpreadsheetApp.getActive();
  let hoja = libro.getSheetByName(nombre);
  if (!hoja) {
    const primera = libro.getSheets()[0];
    hoja = nombre === AUSENCIAS && primera.getLastRow() === 0 ? primera.setName(nombre) : libro.insertSheet(nombre);
    hoja.getRange("A:Z").setNumberFormat("@");   // todo como texto: que la hoja no convierta fechas ni ids
    hoja.getRange(1, 1, 1, cabecera.length).setValues([cabecera])
      .setFontWeight("bold").setFontColor("#ffffff").setBackground("#7b1e2b");
    hoja.setFrozenRows(1);
    if (nombre === AUSENCIAS) hoja.protect().setDescription("Se cambia desde Seminarium → Tareas").setWarningOnly(true);
  }
  return hoja;
}

function buscar(hoja, id) {
  if (!id) return 0;
  const ids = hoja.getRange(1, 1, Math.max(hoja.getLastRow(), 1), 1).getDisplayValues();
  for (let i = 1; i < ids.length; i++) if (ids[i][0] === id) return i + 1;
  return 0;
}

function responder(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}
