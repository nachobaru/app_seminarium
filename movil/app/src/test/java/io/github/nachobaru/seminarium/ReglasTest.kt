package io.github.nachobaru.seminarium

import io.github.nachobaru.seminarium.reloj.datos.Lavadoras
import io.github.nachobaru.seminarium.reloj.datos.Tareas
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

class ReglasTest {
    private val domingo = LocalDate.of(2026, 12, 6)

    @Test fun avisoDeTareaSoloElDomingoDesdeLas19UnaVez() {
        assertFalse(Reglas.tocaAvisoTarea(domingo.atTime(18, 59), null))
        assertTrue(Reglas.tocaAvisoTarea(domingo.atTime(19, 0), null))
        assertTrue(Reglas.tocaAvisoTarea(domingo.atTime(23, 30), domingo.minusDays(7)))
        assertFalse(Reglas.tocaAvisoTarea(domingo.atTime(21, 0), domingo))
        assertFalse(Reglas.tocaAvisoTarea(domingo.plusDays(1).atTime(20, 0), null))   // lunes
    }

    @Test fun avisoDeCumpleanosCadaDiaDesdeLas9() {
        val d = LocalDate.of(2027, 1, 21)
        assertFalse(Reglas.tocaAvisoCumpleanos(d.atTime(8, 59), null))
        assertTrue(Reglas.tocaAvisoCumpleanos(d.atTime(9, 0), d.minusDays(1)))
        assertFalse(Reglas.tocaAvisoCumpleanos(d.atTime(12, 0), d))
    }

    @Test fun unirNombres() {
        assertEquals("", Reglas.unir(emptyList()))
        assertEquals("Pedro", Reglas.unir(listOf("Pedro")))
        assertEquals("Pedro y Juan", Reglas.unir(listOf("Pedro", "Juan")))
        assertEquals("Pedro, Juan y Luis", Reglas.unir(listOf("Pedro", "Juan", "Luis")))
    }

    /** El fichero de la web tiene que poder leerse (si cambia su formato, falla aquí). */
    @Test fun leeLosCumpleanosDeLaWeb() {
        val lista = Reglas.cumpleanos(File("../../cumpleanos-datos.js").readText())
        assertTrue(lista.size > 10)
        assertTrue(lista.all { it.first.isNotBlank() && Regex("""\d\d-\d\d""").matches(it.second) })
        val julio31 = Reglas.cumpleanosDe(lista, LocalDate.of(2027, 7, 31))
        assertEquals(lista.filter { it.second == "07-31" }.map { it.first }, julio31)
    }

    /** Y el de tareas, con el mismo cálculo que el reloj. */
    @Test fun textoDeLaTarea() {
        val t = Tareas.desdeJs(File("../../tareas-datos.js").readText())
        val s = t.semana(Tareas.lunesPorDefecto(LocalDate.of(2026, 12, 2)))
        val r = s.reparto.first { it.personas.size > 1 }
        val m = t.de(s, r.personas[0])!!
        val texto = Reglas.textoTarea(m)
        assertTrue(texto.startsWith(r.tarea + ", con "))
        assertEquals(Reglas.textoTarea(Tareas.MiTarea("Refectorio", emptyList(), true)), "Refectorio · cocina")
    }

    @Test fun lineaDeLavadoras() {
        val l = Lavadoras(mapOf("maquinas" to listOf(
            mapOf("id" to "l1", "nombre" to "Lavadora 1", "programas" to emptyList<Any>()),
            mapOf("id" to "l2", "nombre" to "Lavadora 2", "programas" to emptyList<Any>()),
        )))
        val ahora = Instant.parse("2026-12-01T17:00:00Z")
        val enMarcha = Lavadoras.Registro("Pedro", "", "2026-12-01T16:30:00Z", "2026-12-01T17:40:00Z", "")
        val todas = l.todas(mapOf("l1" to enMarcha), ahora)
        val madrid = ZoneId.of("Europe/Madrid")
        assertEquals("Tu colada (Lavadora 1) acaba a las 18:40", Reglas.textoLavadoras(todas, "Pedro", 0, madrid))
        assertEquals("Lavadoras: 1 de 2 libres", Reglas.textoLavadoras(todas, "Juan", 0, madrid))
        assertEquals("Lavadoras: todas libres", Reglas.textoLavadoras(l.todas(emptyMap(), ahora), null, 0, madrid))
    }

    @Test fun fechaEnEspanol() {
        assertEquals("Martes, 1 de diciembre", Reglas.fecha(LocalDate.of(2026, 12, 1)))
    }
}
