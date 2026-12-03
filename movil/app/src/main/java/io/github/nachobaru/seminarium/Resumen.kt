package io.github.nachobaru.seminarium

import android.content.Context
import io.github.nachobaru.seminarium.reloj.datos.Repositorio
import io.github.nachobaru.seminarium.reloj.datos.Tareas
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL
import java.time.LocalDateTime

/**
 * Lo que enseñan el widget y los avisos. Se calcula con los mismos datos y reglas que la web (y que el reloj):
 * tareas-datos.js, hoy.json + la hoja publicada de Liturgia, lavadoras-datos.js + su hoja y cumpleanos-datos.js.
 * El último resultado se guarda para pintar el widget al momento y sin conexión.
 */
object Resumen {
    const val CUMPLEANOS_JS = "${Repositorio.WEB}/app_seminarium/cumpleanos-datos.js"
    private const val PREFS = "widget"

    data class Estado(
        val fecha: String, val celebracion: String, val color: String,
        val tarea: String, val lavadoras: String,
    )

    /** El nombre elegido en Seminarium (Tareas o Lavadoras). Lo copia la app desde la web; lo usan widget y avisos. */
    fun yo(c: Context): String? = Repositorio(c).yo?.takeIf { it.isNotBlank() }

    /** Devuelve true si ha cambiado. */
    fun guardarYo(c: Context, yo: String): Boolean {
        val r = Repositorio(c)
        if ((r.yo ?: "") == yo) return false
        r.yo = yo
        return true
    }

    fun guardado(c: Context): Estado? {
        val p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (!p.contains("fecha")) return null
        return Estado(
            p.getString("fecha", "")!!, p.getString("celebracion", "")!!, p.getString("color", "")!!,
            p.getString("tarea", "")!!, p.getString("lavadoras", "")!!,
        )
    }

    private fun guardar(c: Context, e: Estado) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
            .putString("fecha", e.fecha).putString("celebracion", e.celebracion).putString("color", e.color)
            .putString("tarea", e.tarea).putString("lavadoras", e.lavadoras).apply()
    }

    /** Descarga lo necesario, programa el aviso de la colada, lanza los avisos que toquen y guarda lo del widget. */
    suspend fun actualizar(c: Context): Estado = coroutineScope {
        val repo = Repositorio(c)
        val yo = yo(c)
        val ahora = LocalDateTime.now()
        val hoy = ahora.toLocalDate()

        val tareasA = async { runCatching { repo.tareas().first }.getOrNull() }
        val lavA = async { runCatching { repo.lavadoras() }.getOrNull() }
        val cumpleA = async { runCatching { cumpleanos(c) }.getOrNull() }
        val semana = runCatching { repo.liturgia(hoy) }.getOrNull()
        val tareas = tareasA.await()
        val lav = lavA.await()
        val cumple = cumpleA.await()

        // Lavadoras: el aviso de tu colada, a la hora en que acaba.
        Avisos.programarColada(c, lav, yo)

        // Tarea: el domingo ya se enseña la de la semana siguiente, como en la web.
        val textoTarea = when {
            tareas == null -> ""
            yo == null -> "Elige tu nombre en Tareas para ver la tuya"
            else -> {
                val s = tareas.semana(Tareas.lunesPorDefecto(hoy))
                val m = tareas.de(s, yo)
                val prefijo = if (hoy.dayOfWeek == java.time.DayOfWeek.SUNDAY) "Desde mañana: " else "Tu tarea: "
                when {
                    s.pausa != null -> "Tareas: ${s.pausa.nombre.ifBlank { "vacaciones" }}"
                    m == null -> ""
                    else -> prefijo + Reglas.textoTarea(m)
                }
            }
        }

        // Avisos de hoy (una vez cada uno).
        if (tareas != null && yo != null) Avisos.tareaSiToca(c, ahora, tareas, yo)
        if (cumple != null) Avisos.cumpleanosSiToca(c, ahora, Reglas.cumpleanosDe(cumple, hoy))

        val dia = semana?.hoja?.dias?.firstOrNull { it.fecha == hoy }
        val anterior = guardado(c)
        val estado = Estado(
            fecha = Reglas.fecha(hoy),
            celebracion = dia?.celebracion ?: if (anterior?.fecha == Reglas.fecha(hoy)) anterior.celebracion else "",
            color = dia?.color ?: if (anterior?.fecha == Reglas.fecha(hoy)) anterior.color else "",
            tarea = textoTarea,
            lavadoras = lav?.todas()?.let { Reglas.textoLavadoras(it, yo, lav.desfaseMs) } ?: "",
        )
        guardar(c, estado)
        estado
    }

    /** cumpleanos-datos.js, con copia para cuando no haya conexión. */
    private suspend fun cumpleanos(c: Context): List<Pair<String, String>>? = withContext(Dispatchers.IO) {
        val p = c.getSharedPreferences("seminarium", Context.MODE_PRIVATE)
        val js = try {
            val con = URL(CUMPLEANOS_JS).openConnection() as HttpURLConnection
            con.connectTimeout = 10_000; con.readTimeout = 10_000
            con.setRequestProperty("Cache-Control", "no-cache")
            try {
                if (con.responseCode !in 200..299) throw java.io.IOException("HTTP ${con.responseCode}")
                con.inputStream.bufferedReader(Charsets.UTF_8).use { it.readText() }
                    .also { t -> Reglas.cumpleanos(t); p.edit().putString("cumpleanos_js", t).apply() }
            } finally { con.disconnect() }
        } catch (e: Exception) {
            p.getString("cumpleanos_js", null)
        } ?: return@withContext null
        runCatching { Reglas.cumpleanos(js) }.getOrNull()
    }
}
