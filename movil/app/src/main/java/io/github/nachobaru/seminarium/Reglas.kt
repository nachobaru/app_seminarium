package io.github.nachobaru.seminarium

import io.github.nachobaru.seminarium.reloj.datos.LectorJs
import io.github.nachobaru.seminarium.reloj.datos.Lavadoras
import io.github.nachobaru.seminarium.reloj.datos.Tareas
import io.github.nachobaru.seminarium.reloj.datos.lista
import io.github.nachobaru.seminarium.reloj.datos.mapa
import io.github.nachobaru.seminarium.reloj.datos.texto
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter

/** Las decisiones de la app que no dependen de Android (se prueban en ReglasTest). */
object Reglas {
    /** A qué hora salen los avisos: la tarea, el domingo por la tarde; los cumpleaños, por la mañana. */
    const val HORA_TAREA = 19
    const val HORA_CUMPLEANOS = 9

    /** El domingo desde las 19:00, una vez: la tarea de la semana que empieza al día siguiente. */
    fun tocaAvisoTarea(ahora: LocalDateTime, ultimo: LocalDate?): Boolean =
        ahora.dayOfWeek == DayOfWeek.SUNDAY && ahora.hour >= HORA_TAREA && ultimo != ahora.toLocalDate()

    /** Cada día desde las 9:00, una vez. */
    fun tocaAvisoCumpleanos(ahora: LocalDateTime, ultimo: LocalDate?): Boolean =
        ahora.hour >= HORA_CUMPLEANOS && ultimo != ahora.toLocalDate()

    /** «Pedro», «Pedro y Juan», «Pedro, Juan y Luis». */
    fun unir(nombres: List<String>): String = when (nombres.size) {
        0 -> ""
        1 -> nombres[0]
        else -> nombres.dropLast(1).joinToString(", ") + " y " + nombres.last()
    }

    /** cumpleanos-datos.js: [{ nombre, dia: "MM-DD" }]. */
    fun cumpleanos(js: String): List<Pair<String, String>> =
        LectorJs.leerVariable(js, "CUMPLEANOS_DATOS").lista().map { it.mapa() }.map { it.texto("nombre") to it.texto("dia") }

    fun cumpleanosDe(lista: List<Pair<String, String>>, dia: LocalDate): List<String> {
        val md = "%02d-%02d".format(dia.monthValue, dia.dayOfMonth)
        return lista.filter { it.second == md }.map { it.first }
    }

    /** «Refectorio, con Pedro y Juan · cocina». */
    fun textoTarea(m: Tareas.MiTarea): String =
        m.tarea + (if (m.con.isNotEmpty()) ", con " + unir(m.con) else "") + (if (m.cocina) " · cocina" else "")

    /** Una línea para el widget: tu colada si tienes una puesta; si no, cuántas lavadoras hay libres. */
    fun textoLavadoras(todas: List<Lavadoras.Estado>, yo: String?, desfaseMs: Long, zona: ZoneId = ZoneId.systemDefault()): String {
        val mia = todas.firstOrNull { it.estado != Lavadoras.Est.LIBRE && yo != null && it.quien == yo }
        if (mia != null) return when (mia.estado) {
            Lavadoras.Est.EN_MARCHA -> "Tu colada (${mia.maquina.nombre}) acaba a las " + hora(mia.fin!!.minusMillis(desfaseMs), zona)
            else -> "Tu colada ha terminado: ${mia.maquina.nombre}"
        }
        val libres = todas.count { it.estado == Lavadoras.Est.LIBRE }
        return "Lavadoras: " + when (libres) {
            0 -> "ninguna libre"
            todas.size -> if (libres == 1) "libre" else "todas libres"
            else -> "$libres de ${todas.size} libres"
        }
    }

    fun hora(i: Instant, zona: ZoneId = ZoneId.systemDefault()): String =
        i.atZone(zona).format(DateTimeFormatter.ofPattern("HH:mm"))

    private val DIAS = listOf("Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo")
    private val MESES = listOf("enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
        "septiembre", "octubre", "noviembre", "diciembre")

    fun fecha(d: LocalDate) = "${DIAS[d.dayOfWeek.value - 1]}, ${d.dayOfMonth} de ${MESES[d.monthValue - 1]}"

    /** Los colores litúrgicos como en estilo.css (sobre el granate del widget se ve el blanco como crema). */
    fun colorLiturgico(c: String): Int = when (c.lowercase()) {
        "verde" -> 0xFF6FAF7B.toInt()
        "rojo" -> 0xFFE0605A.toInt()
        "morado" -> 0xFFB58AD6.toInt()
        "rosa" -> 0xFFE7A3BC.toInt()
        "blanco" -> 0xFFF7F2E8.toInt()
        "azul" -> 0xFF8DB2E8.toInt()
        else -> 0xFFE6CF95.toInt()
    }
}
