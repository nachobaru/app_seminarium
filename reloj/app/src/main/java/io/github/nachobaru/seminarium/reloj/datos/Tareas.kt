package io.github.nachobaru.seminarium.reloj.datos

import java.time.DayOfWeek
import java.time.LocalDate

/**
 * Las tareas semanales, calculadas igual que tareas.js de Seminarium a partir de tareas-datos.js
 * (que se descarga de la web, así que no hay que mantener nada aparte).
 * Las semanas van de lunes a domingo; el domingo ya se enseña la semana siguiente.
 */
class Tareas(datos: Map<String, Any?>) {
    data class Pausa(val desde: LocalDate, val hasta: LocalDate, val nombre: String)
    data class Reparto(val tarea: String, val personas: List<String>)
    data class Cocina(val grupo: Int, val personas: List<String>)
    data class Semana(
        val lunes: LocalDate, val domingo: LocalDate,
        val pausa: Pausa? = null, val vuelta: LocalDate? = null,
        val numero: Int = 0, val ciclo: Int = 0,
        val reparto: List<Reparto> = emptyList(), val cocina: Cocina? = null,
    )
    data class MiTarea(val tarea: String, val con: List<String>, val cocina: Boolean)

    val personas: List<String> = datos.textos("personas")
    private val tareas = datos["tareas"].lista().map { it.mapa() }.map { it.texto("nombre") to it.entero("plazas") }
    private val cocinas = datos["cocina"].lista().map { g -> g.lista().map { it.toString() } }
    private val pausas = datos["pausas"].lista().map { it.mapa() }.map {
        Pausa(LocalDate.parse(it.texto("desde")), LocalDate.parse(it.texto("hasta")), it.texto("nombre"))
    }
    private val permutas = datos["permutas"].lista().map { it.mapa() }.map {
        LocalDate.parse(it.texto("lunes")) to it.textos("entre")
    }
    private val ref = datos["referencia"].mapa()
    private val refLunes = lunesDe(LocalDate.parse(ref.texto("lunes")))
    private val refSemana = ref.entero("semana")
    private val refGrupo = ref.entero("grupoCocina")
    private val plazas = tareas.flatMap { (n, p) -> List(p) { n } }

    init {
        require(plazas.size == personas.size) { "Hay ${plazas.size} plazas y ${personas.size} personas" }
    }

    companion object {
        fun desdeJs(js: String) = Tareas(LectorJs.leerVariable(js, "TAREAS_DATOS").mapa())
        fun lunesDe(d: LocalDate): LocalDate = d.minusDays((d.dayOfWeek.value - 1).toLong())
        /** La semana que se enseña hoy: el domingo ya es la siguiente. */
        fun lunesPorDefecto(hoy: LocalDate): LocalDate =
            lunesDe(hoy).plusWeeks(if (hoy.dayOfWeek == DayOfWeek.SUNDAY) 1 else 0)
        private fun mod(a: Int, n: Int) = ((a % n) + n) % n
    }

    private fun pausaDe(lunes: LocalDate) = pausas.firstOrNull { !lunes.isBefore(it.desde) && !lunes.isAfter(it.hasta) }

    private fun numero(lunes: LocalDate): Int {
        var n = refSemana
        if (!lunes.isBefore(refLunes)) {
            var l = refLunes.plusWeeks(1)
            while (!l.isAfter(lunes)) { if (pausaDe(l) == null) n++; l = l.plusWeeks(1) }
        } else {
            var l = lunes
            while (l.isBefore(refLunes)) { if (pausaDe(l) == null) n--; l = l.plusWeeks(1) }
        }
        return n
    }

    fun siguienteActiva(lunes: LocalDate): LocalDate {
        var l = lunes.plusWeeks(1)
        while (pausaDe(l) != null) l = l.plusWeeks(1)
        return l
    }

    fun semana(dia: LocalDate): Semana {
        val lunes = lunesDe(dia)
        val domingo = lunes.plusDays(6)
        pausaDe(lunes)?.let { return Semana(lunes, domingo, pausa = it, vuelta = siguienteActiva(lunes)) }
        val n = numero(lunes)
        val p = personas.size
        val giro = mod(n - 1, p)
        val grupos = LinkedHashMap<String, MutableList<String>>()
        tareas.forEach { (nombre, _) -> grupos.getOrPut(nombre) { mutableListOf() } }
        plazas.forEachIndexed { k, t -> grupos.getValue(t).add(personas[(k + giro) % p]) }
        val g = mod(refGrupo - 1 + n - refSemana, cocinas.size)
        var reparto = grupos.map { (t, ps) -> Reparto(t, ps.toList()) }
        var cocina = Cocina(g + 1, cocinas[g])
        for ((l, entre) in permutas) {
            if (l != lunes || entre.size != 2) continue
            val (a, b) = entre
            val cambia = { x: String -> if (x == a) b else if (x == b) a else x }
            reparto = reparto.map { it.copy(personas = it.personas.map(cambia)) }
            cocina = cocina.copy(personas = cocina.personas.map(cambia))
        }
        return Semana(lunes, domingo, numero = n, ciclo = mod(n - 1, p) + 1, reparto = reparto, cocina = cocina)
    }

    /** Lo que le toca a una persona en una semana ya calculada (null en vacaciones o si no está). */
    fun de(s: Semana, persona: String): MiTarea? {
        val r = s.reparto.firstOrNull { persona in it.personas } ?: return null
        return MiTarea(r.tarea, r.personas.filter { it != persona }, s.cocina?.personas?.contains(persona) == true)
    }
}
