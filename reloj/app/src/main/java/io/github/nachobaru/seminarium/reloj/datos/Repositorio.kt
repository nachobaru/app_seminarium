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
    private val appContexto = contexto.applicationContext
    private val prefs = contexto.applicationContext.getSharedPreferences("seminarium", Context.MODE_PRIVATE)

    companion object {
        const val WEB = "https://nachobaru.github.io"
        const val TAREAS_JS = "$WEB/app_seminarium/tareas-datos.js"
        const val HOY_JSON = "$WEB/app_semiliturgy/hoy.json"
        const val LAVADORAS_JS = "$WEB/app_seminarium/lavadoras-datos.js"
    }

    /** Las lavadoras: máquinas, lo que pasa en cada una y la diferencia entre la hora del servidor y la del reloj. */
    data class EstadoLavadoras(
        val datos: Lavadoras, val hoja: Map<String, Lavadoras.Registro>?, val desfaseMs: Long, val sinConexion: Boolean,
    ) {
        fun ahora(): java.time.Instant = java.time.Instant.now().plusMillis(desfaseMs)
        fun todas() = hoja?.let { datos.todas(it, ahora()) }
    }

    enum class Origen { PUBLICADA, REVISADA, BORRADOR }
    data class SemanaLiturgia(val hoja: Liturgia.Hoja, val origen: Origen, val sinConexion: Boolean)

    /** Nombre elegido en el reloj (como en Tareas de Seminarium). */
    var yo: String?
        get() = prefs.getString("yo", null)
        set(v) { prefs.edit().putString("yo", v).apply() }

    /** Última duración de colada elegida en el reloj (minutos), para proponerla la próxima vez. */
    var ultimaDuracion: Int
        get() = prefs.getInt("ultima_duracion", 60)
        set(v) { prefs.edit().putInt("ultima_duracion", v).apply() }

    fun biblia(): Biblia = Biblia.desdeJson(appContexto.assets.open("biblia.json").bufferedReader(Charsets.UTF_8).use { it.readText() })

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

    /** POST al script de Google (texto JSON). El script responde con una redirección que hay que seguir con GET. */
    private fun enviar(url: String, cuerpo: String): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.connectTimeout = espera
        c.readTimeout = espera
        c.instanceFollowRedirects = false
        c.requestMethod = "POST"
        c.doOutput = true
        c.setRequestProperty("Content-Type", "text/plain;charset=utf-8")
        try {
            c.outputStream.use { it.write(cuerpo.toByteArray(Charsets.UTF_8)) }
            val codigo = c.responseCode
            if (codigo in 300..399) return descargar(c.getHeaderField("Location"))
            if (codigo !in 200..299) throw java.io.IOException("HTTP $codigo")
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

    suspend fun lavadoras(): EstadoLavadoras? = withContext(Dispatchers.IO) {
        val (js, _) = conCopia("lavadoras_js", LAVADORAS_JS) { runCatching { Lavadoras.desdeJs(it) }.isSuccess }
        val datos = js?.let { runCatching { Lavadoras.desdeJs(it) }.getOrNull() } ?: return@withContext null
        if (datos.scriptUrl.isBlank()) return@withContext EstadoLavadoras(datos, null, 0, false)
        val antes = System.currentTimeMillis()
        val (hoja, copia) = conCopia("lavadoras_hoja", datos.scriptUrl) { runCatching { Lavadoras.leerHoja(it) }.isSuccess }
        leerEstado(datos, hoja, copia, antes)
    }

    private fun leerEstado(datos: Lavadoras, json: String?, copia: Boolean, antes: Long): EstadoLavadoras {
        val leido = json?.let { runCatching { Lavadoras.leerHoja(it) }.getOrNull() }
        val desfase = if (!copia && leido?.second != null) {
            val d = leido.second!!.toEpochMilli() - (antes + System.currentTimeMillis()) / 2
            prefs.edit().putLong("lavadoras_desfase", d).apply(); d
        } else prefs.getLong("lavadoras_desfase", 0)
        return EstadoLavadoras(datos, leido?.first, desfase, copia)
    }

    /** Apuntarse en una máquina. Devuelve el estado nuevo, o null si no se ha podido (sin conexión). */
    suspend fun poner(datos: Lavadoras, maquina: String, programa: Lavadoras.Programa): EstadoLavadoras? =
        mandar(datos, org.json.JSONObject().put("accion", "poner").put("maquina", maquina).put("quien", yo ?: "")
            .put("programa", programa.nombre).put("minutos", programa.minutos))

    suspend fun sacar(datos: Lavadoras, maquina: String): EstadoLavadoras? =
        mandar(datos, org.json.JSONObject().put("accion", "sacar").put("maquina", maquina).put("quien", yo ?: ""))

    private suspend fun mandar(datos: Lavadoras, cuerpo: org.json.JSONObject): EstadoLavadoras? = withContext(Dispatchers.IO) {
        runCatching {
            val antes = System.currentTimeMillis()
            val r = enviar(datos.scriptUrl, cuerpo.toString())
            Lavadoras.leerHoja(r)   // si no es válida, falla aquí
            prefs.edit().putString("lavadoras_hoja", r).apply()
            leerEstado(datos, r, false, antes)
        }.getOrNull()
    }
}
