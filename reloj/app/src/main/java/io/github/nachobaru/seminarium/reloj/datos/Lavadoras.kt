package io.github.nachobaru.seminarium.reloj.datos

import java.time.Instant
import kotlin.math.ceil

/**
 * Las lavadoras, igual que lavadoras.js de Seminarium: las máquinas salen de lavadoras-datos.js y lo que pasa
 * en cada una (quién la ha puesto y cuándo acaba) de la hoja de Google, a través de su script.
 * Si cambian las reglas de lavadoras.js, hay que cambiarlas aquí (y los casos de LavadorasTest).
 */
class Lavadoras(datos: Map<String, Any?>) {
    data class Programa(val nombre: String, val minutos: Int)
    data class Maquina(val id: String, val nombre: String, val tipo: String, val programas: List<Programa>)
    data class Registro(val quien: String, val programa: String, val inicio: String, val fin: String, val sacada: String)

    enum class Est(val texto: String) { LIBRE("Libre"), EN_MARCHA("En marcha"), TERMINADA("Terminada"), ROPA_DENTRO("Ropa dentro") }
    data class Estado(
        val maquina: Maquina, val estado: Est, val quien: String = "", val programa: String = "",
        val fin: Instant? = null, val faltan: Int = 0, val desde: Int = 0,
    )

    val scriptUrl: String = datos.texto("script_url")
    private val avisoRopaDentro = (datos["aviso_ropa_dentro"] as? Double)?.toInt() ?: 15
    private val libreTrasHoras = (datos["libre_tras_horas"] as? Double) ?: 6.0
    val maquinas: List<Maquina> = datos["maquinas"].lista().map { it.mapa() }.map { m ->
        Maquina(m.texto("id"), m.texto("nombre"), m.texto("tipo").ifBlank { "lavadora" },
            m["programas"].lista().map { it.mapa() }.map { Programa(it.texto("nombre"), it.entero("minutos")) })
    }

    companion object {
        fun desdeJs(js: String) = Lavadoras(LectorJs.leerVariable(js, "LAVADORAS_DATOS").mapa())

        /** Lo que devuelve el script: { ok, ahora, maquinas: { id: { quien, programa, minutos, inicio, fin, sacada } } }. */
        fun leerHoja(json: String): Pair<Map<String, Registro>, Instant?> {
            val j = LectorJs.leer(json).mapa()
            require(j["ok"] == true) { "Respuesta no válida" }
            val m = j["maquinas"].mapa().mapValues { (_, v) ->
                val r = v.mapa()
                Registro(r.texto("quien"), r.texto("programa"), r.texto("inicio"), r.texto("fin"), r.texto("sacada"))
            }
            return m to runCatching { Instant.parse(j.texto("ahora")) }.getOrNull()
        }

        fun duracion(min: Int): String {
            val h = min / 60; val m = min % 60
            return if (h > 0) "$h h" + (if (m > 0) " $m min" else "") else "$m min"
        }
    }

    fun estado(maquina: Maquina, reg: Registro?, ahora: Instant): Estado {
        val libre = Estado(maquina, Est.LIBRE)
        if (reg == null || reg.fin.isBlank() || reg.sacada.isNotBlank()) return libre
        val fin = runCatching { Instant.parse(reg.fin) }.getOrNull() ?: return libre
        val ms = fin.toEpochMilli() - ahora.toEpochMilli()
        if (ms > 0) return Estado(maquina, Est.EN_MARCHA, reg.quien, reg.programa, fin, faltan = ceil(ms / 60000.0).toInt())
        val desde = ((-ms) / 60000).toInt()
        if (desde >= libreTrasHoras * 60) return libre
        return Estado(maquina, if (desde >= avisoRopaDentro) Est.ROPA_DENTRO else Est.TERMINADA, reg.quien, reg.programa, fin, desde = desde)
    }

    fun todas(hoja: Map<String, Registro>, ahora: Instant) = maquinas.map { estado(it, hoja[it.id], ahora) }
}
