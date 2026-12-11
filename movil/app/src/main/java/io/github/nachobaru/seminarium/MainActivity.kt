package io.github.nachobaru.seminarium

import android.Manifest
import android.annotation.SuppressLint
import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.webkit.PermissionRequest
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import org.json.JSONTokener

/**
 * Seminarium tal cual, en una WebView: la app carga https://nachobaru.github.io/app_seminarium/ cada vez, así que los
 * cambios de la web llegan sin reinstalar. Liturgia y Trayectos se abren dentro (mismo sitio); lo demás, fuera.
 * Lo que añade la app: el widget, los avisos y compartir ficheros (el Excel de Trayectos), que la WebView no trae.
 */
class MainActivity : ComponentActivity() {
    companion object {
        const val HOST = "nachobaru.github.io"
        const val INICIO = "https://$HOST/app_seminarium/"
        private const val RUTA = "ruta"

        /** Abrir la app en una pantalla de Seminarium («#tareas», «#lavadoras»...; vacío = como esté). */
        fun intento(c: Context, ruta: String): Intent =
            Intent(c, MainActivity::class.java).setAction("seminarium.abrir$ruta").putExtra(RUTA, ruta)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

        fun esNuestra(u: Uri?) = u != null && u.scheme == "https" && u.host == HOST

        /** Lo que deja el móvil compartir con la app: un enlace de Seminarium dentro de un texto. */
        private val ENLACE = Regex("""https://nachobaru\.github\.io/[^\s"'<>]+""")
    }

    private lateinit var web: WebView
    private val pedirPermiso = registerForActivityResult(ActivityResultContracts.RequestPermission()) { }

    /** Petición de micrófono de la web (afinador) a la espera de que el usuario responda al permiso de Android. */
    private var peticionMicro: PermissionRequest? = null
    private val pedirMicro = registerForActivityResult(ActivityResultContracts.RequestPermission()) { concedido ->
        val p = peticionMicro
        peticionMicro = null
        if (p != null) {
            if (concedido) p.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE)) else p.deny()
        }
    }

    @SuppressLint("SetJavaScriptEnabled", "JavascriptInterface")
    override fun onCreate(estado: Bundle?) {
        super.onCreate(estado)
        web = WebView(this)
        setContentView(web)
        with(web.settings) {
            javaScriptEnabled = true
            domStorageEnabled = true                       // localStorage: Tareas, Trayectos, Liturgia...
            userAgentString = "$userAgentString SeminariumAndroid/${BuildConfig.VERSION_CODE}"
            setSupportMultipleWindows(false)               // target="_blank" se abre en la misma vista
        }
        Paleta.actual(this).let { pintarBarras(it) }
        web.addJavascriptInterface(Puente(this), "SeminariumAndroid")
        web.webChromeClient = object : WebChromeClient() { // sin esto no salen los confirm() y prompt() de la web
            /** getUserMedia (afinador de Técnica de canto): solo micrófono y solo para páginas de Seminarium. */
            override fun onPermissionRequest(request: PermissionRequest) {
                runOnUiThread {
                    val quiereMicro = request.resources.contains(PermissionRequest.RESOURCE_AUDIO_CAPTURE)
                    if (!esNuestra(request.origin) || !quiereMicro) { request.deny(); return@runOnUiThread }
                    if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                        request.grant(arrayOf(PermissionRequest.RESOURCE_AUDIO_CAPTURE))
                    } else {
                        peticionMicro?.deny()
                        peticionMicro = request
                        pedirMicro.launch(Manifest.permission.RECORD_AUDIO)
                    }
                }
            }

            override fun onPermissionRequestCanceled(request: PermissionRequest) {
                if (peticionMicro === request) peticionMicro = null
            }
        }
        web.webViewClient = Cliente()
        web.loadUrl(destino(intent) ?: INICIO)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (web.canGoBack()) web.goBack()
                else { isEnabled = false; onBackPressedDispatcher.onBackPressed(); isEnabled = true }
            }
        })

        Avisos.crearCanales(this)
        if (Build.VERSION.SDK_INT >= 33 &&
            checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) pedirPermiso.launch(Manifest.permission.POST_NOTIFICATIONS)
        Refresco.programar(this)
    }

    override fun onNewIntent(i: Intent) {
        super.onNewIntent(i)
        setIntent(i)
        destino(i)?.let { web.loadUrl(it) }
    }

    override fun onResume() { super.onResume(); web.onResume() }

    /** Al salir: se copia el nombre elegido y se refrescan widget y avisos (por si se ha puesto una colada). */
    override fun onPause() {
        leerNombre(refrescar = true)
        web.onPause()
        super.onPause()
    }

    /** Barras del sistema del color elegido; si ha cambiado, también el widget. */
    fun cambiarPaleta(id: String?) {
        val cambiada = Paleta.guardar(this, id)
        pintarBarras(Paleta.actual(this))
        if (cambiada) WidgetSeminarium.pintarTodos(this)
    }

    private fun pintarBarras(p: Paleta.Colores) {
        window.statusBarColor = p.oscuro
        window.navigationBarColor = p.oscuro
    }

    private fun destino(i: Intent?): String? {
        if (i == null) return null
        i.getStringExtra(RUTA)?.let { return if (it.isEmpty()) null else INICIO + it }
        if (i.action == Intent.ACTION_VIEW && esNuestra(i.data)) return i.data.toString()
        if (i.action == Intent.ACTION_SEND) i.getStringExtra(Intent.EXTRA_TEXT)?.let { t -> ENLACE.find(t)?.let { return it.value } }
        return null
    }

    /**
     * El nombre que cada uno elige en Tareas (o en Lavadoras) vive en el localStorage de la web
     * (seminarium.v1.tareas → { yo }). Se copia a la app para el widget y los avisos.
     */
    fun leerNombre(refrescar: Boolean = false) {
        if (Uri.parse(web.url ?: "").host != HOST) { if (refrescar) Refresco.ahora(this); return }
        // Por si la web no ha avisado (página antigua en caché): el color también se lee de localStorage.
        web.evaluateJavascript(
            "(function(){try{return localStorage.getItem('seminarium.paleta')||'granate'}catch(e){return 'granate'}})()"
        ) { r -> cambiarPaleta(runCatching { JSONTokener(r).nextValue() as? String }.getOrNull()) }
        web.evaluateJavascript(
            "(function(){try{return (JSON.parse(localStorage.getItem('seminarium.v1.tareas')||'{}').yo)||''}catch(e){return ''}})()"
        ) { r ->
            val yo = runCatching { JSONTokener(r).nextValue() as? String }.getOrNull().orEmpty()
            val cambiado = yo.isNotBlank() && Resumen.guardarYo(this, yo)
            if (cambiado || refrescar) Refresco.ahora(this)
        }
    }

    private fun abrirFuera(u: Uri) {
        try {
            startActivity(Intent(Intent.ACTION_VIEW, u).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
        } catch (e: ActivityNotFoundException) { /* nada que lo abra */ }
    }

    private inner class Cliente : WebViewClient() {
        override fun shouldOverrideUrlLoading(v: WebView, r: WebResourceRequest): Boolean {
            if (esNuestra(r.url)) return false
            abrirFuera(r.url)          // Google Calendar, mapas, WhatsApp, correo...
            return true
        }

        override fun onPageFinished(v: WebView, url: String) {
            super.onPageFinished(v, url)
            if (Uri.parse(url).host == HOST) {
                v.evaluateJavascript(Puente.JS, null)
                leerNombre()
            }
        }

        /** Sin conexión y sin copia guardada (la primera vez): una página sencilla para reintentar. */
        override fun onReceivedError(v: WebView, r: WebResourceRequest, e: WebResourceError) {
            if (!r.isForMainFrame) return
            val volver = r.url.toString().takeIf { esNuestra(r.url) } ?: INICIO
            v.loadDataWithBaseURL(null, """
                <!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
                <style>body{font:17px/1.5 system-ui,sans-serif;margin:0;padding:48px 24px;text-align:center;background:#f7f2e8;color:#2a2420}
                @media (prefers-color-scheme:dark){body{background:#17110f;color:#efe6da}}
                h1{font-family:Georgia,serif;color:#7b1e2b;font-weight:600}@media (prefers-color-scheme:dark){h1{color:#c9566a}}
                a{display:inline-block;margin-top:16px;padding:12px 22px;border-radius:12px;background:#7b1e2b;color:#fff;text-decoration:none}</style></head>
                <body><h1>Sin conexión</h1><p>Seminarium necesita internet la primera vez que se abre.<br>Comprueba la wifi o los datos.</p>
                <a href="$volver">Volver a intentarlo</a></body></html>
            """.trimIndent(), "text/html", "utf-8", volver)
        }
    }
}
