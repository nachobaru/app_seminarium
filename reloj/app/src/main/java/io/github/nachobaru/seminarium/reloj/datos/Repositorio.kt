package io.github.nachobaru.seminarium.reloj.datos

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder
import java.time.LocalDate

/**
 * Descarga los mismos datos que usa Seminarium y guarda la última copia para cuando el reloj no tenga conexión.
 * No toca nada de las apps web: solo lee sus ficheros publicados.
 */
class Repositorio(contexto: Context, private val espera: Int = 10_000) {
    private val prefs = contexto.applicationContext.getSharedPreferences("seminarium", Context.MODE_PRIVATE)

    companion object {
        const val WEB = "https://nachobaru.github.io"
        const val TAREAS_JS = "$WEB/app_seminarium/tareas-datos.js"
        const val HOY_JSON = "$WEB/app_semiliturgy/hoy.json"
    }

    enum class Origen { PUBLICADA, REVISADA, BORRADOR }
    data class SemanaLiturgia(val hoja: Liturgia.Hoja, val origen: Origen, val sinConexion: Boolean)

    /** Nombre elegido en el reloj (como en Tareas de Seminarium). */
    var yo: String?
        get() = prefs.getString("yo", null)
        set(v) { prefs.edit().putString("yo", v).apply() }

    private fun descargar(url: String): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = espera
        c.readTimeout = espera
        c.instanceFollowRedirects = true   // el script de Google redirige a googleusercontent.com
        c.setRequestProperty("Cache-Control", "no-cache")
        try {
            if (c.responseCode !in 200..299) throw java.io.IOException("HTTP ${c.responseCode}")
            return c.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
        } finally {
            c.disconnect()
        }
    }

    /** Descarga y guarda; si falla, devuelve la copia guardada (o null) y si vino de la copia. */
    private fun conCopia(clave: String, url: String, valida: (String) -> Boolean = { true }): Pair<String?, Boolean> =
        try {
            val t = descargar(url)
            if (!valida(t)) throw IllegalStateException("Respuesta no válida")
            prefs.edit().putString(clave, t).apply()
            t to false
        } catch (e: Exception) {
            prefs.getString(clave, null) to true
        }

    suspend fun tareas(): Pair<Tareas?, Boolean> = withContext(Dispatchers.IO) {
        val (js, copia) = conCopia("tareas_js", TAREAS_JS) { runCatching { Tareas.desdeJs(it) }.isSuccess }
        (js?.let { runCatching { Tareas.desdeJs(it) }.getOrNull() }) to copia
    }

    /** La hoja de la semana que contiene ese día: la publicada por el encargado manda; si no, la de Liturgia. */
    suspend fun liturgia(dia: LocalDate): SemanaLiturgia? = withContext(Dispatchers.IO) {
        val id = Liturgia.domingoDe(dia).toString()
        val (base, baseCopia) = conCopia("hoy_json", HOY_JSON) { runCatching { LectorJs.leer(it) }.isSuccess }
        val b = base?.let { runCatching { LectorJs.leer(it).mapa() }.getOrNull() } ?: emptyMap()
        val url = b.texto("publicacion_url")
        if (url.isNotBlank()) {
            val (pub, pubCopia) = conCopia("publicada_$id", "$url?semana=" + URLEncoder.encode(id, "UTF-8")) {
                LectorJs.leer(it).mapa()["hoja"].mapa()["dias"] != null
            }
            val hoja = pub?.let { runCatching { LectorJs.leer(it).mapa()["hoja"].mapa() }.getOrNull() }
            if (hoja != null && hoja["dias"] != null) return@withContext SemanaLiturgia(Liturgia.hoja(hoja), Origen.PUBLICADA, pubCopia)
        }
        val s = b["semanas"].mapa()[id]?.mapa() ?: return@withContext null
        SemanaLiturgia(Liturgia.hoja(s), if (s["revisada"] == true) Origen.REVISADA else Origen.BORRADOR, baseCopia)
    }
}
