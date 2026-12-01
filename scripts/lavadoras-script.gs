/**
 * Seminarium · Lavadoras: quién ha puesto cada lavadora y cuándo acaba, igual para todos al momento.
 *
 * Cómo se monta (una sola vez, lo hace quien vaya a ser dueño de la hoja):
 *  1. Crea una hoja de cálculo nueva en Google Drive, p. ej. «Lavadoras Seminarium».
 *  2. Extensiones → Apps Script. Borra lo que haya y pega este código. Guarda (icono del disquete).
 *  3. Implementar → Nueva implementación → tipo «Aplicación web».
 *     Ejecutar como: «Yo». Quién tiene acceso: «Cualquier usuario». Autoriza los permisos que pida.
 *  4. Copia la URL que acaba en /exec y ponla en lavadoras-datos.js (script_url) del repositorio app_seminarium.
 *
 * Si algún día cambias este código: Implementar → Gestionar implementaciones → lápiz → Versión: «Nueva versión».
 * Así la URL no cambia.
 *
 * Sin cuentas, como la hoja de papel: cualquiera con la app puede apuntarse o marcar «Ya la he sacado».
 * La pestaña «Estado» es lo que ve la app (una fila por máquina); «Registro» guarda todo lo que se ha hecho.
 */

const ESTADO = "Estado";
const REGISTRO = "Registro";
const COLUMNAS = ["Máquina", "Quién", "Programa", "Minutos", "Inicio", "Fin", "Sacada"];

function doGet() {
  return responder(estado());
}

function doPost(e) {
  let p;
  try { p = JSON.parse(e.postData.contents); } catch (err) { return responder({ error: "peticion" }); }
  const maquina = String((p && p.maquina) || "");
  if (!/^[\w-]{1,20}$/.test(maquina)) return responder({ error: "maquina" });
  const quien = String(p.quien || "").trim().slice(0, 40);

  const cerrojo = LockService.getScriptLock();
  cerrojo.waitLock(20000);
  try {
    const hoja = pestana(ESTADO, COLUMNAS);
    const ahora = new Date();
    const fila = buscar(hoja, maquina);
    if (p.accion === "poner") {
      const minutos = Math.round(Number(p.minutos));
      if (!quien) return responder({ error: "quien" });
      if (!(minutos >= 1 && minutos <= 600)) return responder({ error: "minutos" });
      const programa = String(p.programa || "").trim().slice(0, 40);
      const fin = new Date(ahora.getTime() + minutos * 60000);
      const valores = [maquina, quien, programa, minutos, ahora.toISOString(), fin.toISOString(), ""];
      if (fila) hoja.getRange(fila, 1, 1, valores.length).setValues([valores]);
      else hoja.appendRow(valores);
      apuntar(ahora, maquina, "Puesta", quien, programa, minutos);
    } else if (p.accion === "sacar") {
      if (fila) {
        hoja.getRange(fila, 7).setValue(ahora.toISOString());
        apuntar(ahora, maquina, "Sacada", quien, "", "");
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

/** Lo que ve la app: la hora del servidor (para que la cuenta atrás no dependa del reloj del móvil) y cada máquina. */
function estado() {
  const datos = pestana(ESTADO, COLUMNAS).getDataRange().getDisplayValues();
  const maquinas = {};
  for (let i = 1; i < datos.length; i++) {
    const f = datos[i];
    if (!f[0]) continue;
    maquinas[f[0]] = { quien: f[1], programa: f[2], minutos: Number(f[3]) || 0, inicio: f[4], fin: f[5], sacada: f[6] };
  }
  return { ok: true, ahora: new Date().toISOString(), maquinas: maquinas };
}

function apuntar(cuando, maquina, accion, quien, programa, minutos) {
  pestana(REGISTRO, ["Fecha", "Máquina", "Acción", "Quién", "Programa", "Minutos"])
    .appendRow([Utilities.formatDate(cuando, "Europe/Madrid", "yyyy-MM-dd HH:mm"), maquina, accion, quien, programa, minutos]);
}

function pestana(nombre, cabecera) {
  const libro = SpreadsheetApp.getActive();
  let hoja = libro.getSheetByName(nombre);
  if (!hoja) {
    const primera = libro.getSheets()[0];
    hoja = nombre === ESTADO && primera.getLastRow() === 0 ? primera.setName(nombre) : libro.insertSheet(nombre);
    hoja.getRange("A:Z").setNumberFormat("@");   // todo como texto: que la hoja no convierta fechas ni ids
    hoja.getRange(1, 1, 1, cabecera.length).setValues([cabecera])
      .setFontWeight("bold").setFontColor("#ffffff").setBackground("#7b1e2b");
    hoja.setFrozenRows(1);
    if (nombre === ESTADO) hoja.protect().setDescription("Se cambia desde Seminarium → Lavadoras").setWarningOnly(true);
  }
  return hoja;
}

function buscar(hoja, maquina) {
  const ids = hoja.getRange(1, 1, Math.max(hoja.getLastRow(), 1), 1).getDisplayValues();
  for (let i = 1; i < ids.length; i++) if (ids[i][0] === maquina) return i + 1;
  return 0;
}

function responder(objeto) {
  return ContentService.createTextOutput(JSON.stringify(objeto)).setMimeType(ContentService.MimeType.JSON);
}
