package io.github.nachobaru.seminarium

import android.content.ClipData
import android.content.Intent
import android.net.Uri
import android.util.Base64
import android.webkit.JavascriptInterface
import androidx.core.content.FileProvider
import org.json.JSONObject
import java.io.File

/**
 * Lo que la web puede pedirle a la app (window.SeminariumAndroid). Solo se carga en páginas de nachobaru.github.io.
 *  - version(): para que la web sepa que está dentro de la app.
 *  - abrirAvisos(): ajustes de notificaciones de la app (botón «Avisos del móvil» en Ajustes de Seminarium).
 *  - paleta(id): el color elegido en Ajustes (azul, verde; vacío = granate).
 *  - datosCambiados(): refrescar widget y avisos (se llama solo tras cada envío a una hoja de Google).
 *  - guardarDescarga(json): guarda un fichero en Descargas/Seminarium y avisa con una notificación para abrirlo
 *    (el PDF de Liturgia). Devuelve false si no se pudo (Android 9 o anterior): la web usa entonces compartir.
 *  - compartir(json): el menú «Compartir» de Android con textos y ficheros (la WebView no trae navigator.share
 *    ni sabe descargar ficheros creados en la página, como el Excel de Trayectos).
 */
class Puente(private val a: MainActivity) {
    @JavascriptInterface fun version(): Int = BuildConfig.VERSION_CODE

    @JavascriptInterface fun abrirAvisos() { a.runOnUiThread { Avisos.abrirAjustes(a) } }

    /** La web avisa del color elegido (al cargar y al cambiarlo en Ajustes): barras, widget y avisos lo siguen. */
    @JavascriptInterface fun paleta(id: String) { a.runOnUiThread { a.cambiarPaleta(id) } }

    @JavascriptInterface fun datosCambiados() { a.runOnUiThread { a.leerNombre(refrescar = true) } }

    @JavascriptInterface fun guardarDescarga(json: String): Boolean {
        val j = runCatching { JSONObject(json) }.getOrNull() ?: return false
        val nombre = j.optString("nombre").replace(Regex("""[\\/:*?"<>|]"""), "_").ifBlank { "fichero" }
        val bytes = runCatching { Base64.decode(j.optString("datos"), Base64.DEFAULT) }.getOrNull() ?: return false
        if (!Descargas.disponible()) return false
        var ok = false
        val hecho = java.util.concurrent.CountDownLatch(1)
        a.runOnUiThread {   // el aviso (Toast) sale desde el hilo principal
            ok = Descargas.guardar(a, nombre, j.optString("tipo").ifBlank { "application/octet-stream" }, bytes); hecho.countDown()
        }
        hecho.await(15, java.util.concurrent.TimeUnit.SECONDS)
        return ok
    }

    @JavascriptInterface fun compartir(json: String) {
        val j = runCatching { JSONObject(json) }.getOrNull() ?: return
        val dir = File(a.cacheDir, "compartir").apply { mkdirs() }
        val uris = ArrayList<Uri>()
        var tipo = "text/plain"
        val fs = j.optJSONArray("ficheros")
        if (fs != null) for (k in 0 until fs.length()) {
            val f = fs.getJSONObject(k)
            val nombre = f.optString("nombre").replace(Regex("""[\\/:*?"<>|]"""), "_").ifBlank { "fichero" }
            val fichero = File(dir, nombre)
            fichero.writeBytes(Base64.decode(f.optString("datos"), Base64.DEFAULT))
            uris += FileProvider.getUriForFile(a, "${a.packageName}.ficheros", fichero)
            tipo = if (uris.size == 1) f.optString("tipo").ifBlank { "*/*" } else "*/*"
        }
        val i = Intent(if (uris.size > 1) Intent.ACTION_SEND_MULTIPLE else Intent.ACTION_SEND).setType(tipo)
        when (uris.size) {
            0 -> {}
            1 -> i.putExtra(Intent.EXTRA_STREAM, uris[0])
            else -> i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris)
        }
        j.optString("texto").takeIf { it.isNotBlank() }?.let { i.putExtra(Intent.EXTRA_TEXT, it) }
        j.optString("titulo").takeIf { it.isNotBlank() }?.let { i.putExtra(Intent.EXTRA_SUBJECT, it) }
        if (uris.isNotEmpty()) {
            i.clipData = ClipData.newRawUri("", uris[0]).apply { uris.drop(1).forEach { addItem(ClipData.Item(it)) } }
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        a.runOnUiThread { a.startActivity(Intent.createChooser(i, j.optString("titulo").ifBlank { "Compartir" })) }
    }

    companion object {
        /**
         * Se inyecta al acabar de cargar cada página de nachobaru.github.io. No cambia nada de la web en el navegador:
         * solo da a la WebView lo que le falta (navigator.share, descargar ficheros creados con URL.createObjectURL)
         * y avisa a la app cuando la web envía algo a una hoja de Google (colada puesta o sacada).
         */
        val JS = """
            (function () {
              var A = window.SeminariumAndroid;
              if (!A || window.__seminariumApp) return;
              window.__seminariumApp = true;
              function b64(blob) {
                return new Promise(function (ok, mal) {
                  var r = new FileReader();
                  r.onload = function () { ok(String(r.result).split(',')[1] || ''); };
                  r.onerror = mal; r.readAsDataURL(blob);
                });
              }
              async function enviar(titulo, texto, ficheros) {
                var fs = [];
                for (var f of ficheros) fs.push({ nombre: f.name || 'fichero', tipo: f.type || 'application/octet-stream', datos: await b64(f) });
                A.compartir(JSON.stringify({ titulo: titulo || '', texto: texto || '', ficheros: fs }));
              }
              navigator.canShare = function (d) { return !!d; };
              navigator.share = function (d) {
                d = d || {};
                return enviar(d.title, [d.text, d.url].filter(Boolean).join('\n'), Array.from(d.files || []));
              };
              var blobs = new Map(), crear = URL.createObjectURL;
              URL.createObjectURL = function (o) { var u = crear.call(URL, o); if (o instanceof Blob) blobs.set(u, o); return u; };
              function descarga(a) {
                var b = blobs.get(a.href);
                if (!b || !a.hasAttribute('download')) return false;
                var f = new File([b], a.getAttribute('download') || 'fichero', { type: b.type });
                if (f.type === 'application/pdf' && A.guardarDescarga) {   // PDF: a Descargas, con aviso para abrirlo
                  b64(f).then(function (d) {
                    var ok = A.guardarDescarga(JSON.stringify({ nombre: f.name, tipo: f.type, datos: d }));
                    if (!ok) enviar('', '', [f]);
                  });
                } else enviar('', '', [f]);
                return true;
              }
              var clic = HTMLAnchorElement.prototype.click;
              HTMLAnchorElement.prototype.click = function () { if (!descarga(this)) clic.call(this); };
              document.addEventListener('click', function (e) {
                var a = e.target.closest && e.target.closest('a[download]');
                if (a && descarga(a)) e.preventDefault();
              }, true);
              var f0 = window.fetch;
              window.fetch = function (r, o) {
                var post = String((o && o.method) || (r && r.method) || 'GET').toUpperCase() === 'POST';
                return f0.apply(this, arguments).then(function (x) { if (post) A.datosCambiados(); return x; });
              };
            })();
        """.trimIndent()
    }
}
