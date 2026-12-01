package io.github.nachobaru.seminarium.reloj.datos

import java.time.DayOfWeek
import java.time.LocalDate

/** La hoja de liturgia de la semana, como la enseña «Hoy» en Seminarium. Las semanas empiezan en domingo. */
object Liturgia {
    data class Fila(val etiqueta: String, val valor: String)
    data class Bloque(val titulo: String, val filas: List<Fila>)
    data class Dia(
        val fecha: LocalDate, val celebracion: String, val color: String, val bloques: List<Bloque>,
    )
    data class Hoja(val titulo: String, val tiempo: String, val salterio: String, val avisos: String, val dias: List<Dia>)

    fun domingoDe(d: LocalDate): LocalDate = if (d.dayOfWeek == DayOfWeek.SUNDAY) d else d.minusDays(d.dayOfWeek.value.toLong())

    /** Quita el número del cantoral delante del título («18 · Me adelantaré» → «Me adelantaré (n.º 18)»). */
    fun canto(t: String): String {
        val m = Regex("""^\s*(\d{1,3})\s*·\s*""").find(t) ?: return t
        return t.substring(m.range.last + 1) + " (n.º ${m.groupValues[1]})"
    }

    fun hoja(h: Map<String, Any?>): Hoja = Hoja(
        h.texto("titulo"), h.texto("tiempo"), h.texto("salterio"), h.texto("avisos"),
        h["dias"].lista().map { dia(it.mapa()) }.filter { it.fecha != LocalDate.MIN },
    )

    private fun filas(m: Map<String, Any?>, vararg pares: Pair<String, String>, cantos: Boolean = false) =
        pares.mapNotNull { (k, e) -> m.texto(k).takeIf { it.isNotBlank() }?.let { Fila(e, if (cantos) canto(it) else it) } }

    private fun dia(d: Map<String, Any?>): Dia {
        val bloques = mutableListOf<Bloque>()
        val laudes = d["laudes"].mapa()
        val euc = d["eucaristia"].mapa()
        val juntas = d["laudes_con_eucaristia"] == true && euc.isNotEmpty()
        if (laudes.isNotEmpty()) bloques += Bloque(if (juntas) "Laudes y Eucaristía" else "Laudes",
            filas(laudes, "himno" to "Himno", "salmodia" to "Salmodia", "benedictus" to "Benedictus") +
                (if (juntas) filas(euc, "formulario" to "Formulario", "prefacio" to "Prefacio") else emptyList()))
        if (euc.isNotEmpty() && !(juntas && laudes.isNotEmpty()))
            bloques += Bloque("Eucaristía", filas(euc, "formulario" to "Formulario", "prefacio" to "Prefacio"))
        val cantos = filas(d["cantos"].mapa(), "entrada" to "Entrada", "ofertorio" to "Ofertorio", "comunion" to "Comunión", cantos = true)
        if (cantos.isNotEmpty()) bloques += Bloque("Cantos", cantos)
        val v = d["visperas"].mapa()
        if (v.isNotEmpty()) bloques += Bloque(if (v.texto("de").isNotBlank()) "I Vísperas" else "Vísperas",
            filas(v, "de" to "De", "himno" to "Himno", "salmodia" to "Salmodia", "magnificat" to "Magnificat"))
        val fecha = runCatching { LocalDate.parse(d.texto("fecha")) }.getOrDefault(LocalDate.MIN)
        return Dia(fecha, d.texto("celebracion"), d.texto("color"), bloques.filter { it.filas.isNotEmpty() })
    }
}
