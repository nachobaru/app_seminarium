package io.github.nachobaru.seminarium.reloj.datos

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assume.assumeTrue
import org.junit.Test
import java.io.File
import java.time.LocalDate

/** El reloj tiene que repartir las tareas exactamente igual que la web (tareas.js). */
class TareasTest {
    private val raiz = generateSequence(File("").absoluteFile) { it.parentFile }.first { File(it, "tareas-datos.js").exists() }
    private val js = File(raiz, "tareas-datos.js").readText()

    private fun esperado(datos: File? = null): List<Map<String, Any?>> {
        val ordenes = listOf("node", File(raiz, "reloj/scripts/esperado_tareas.js").path) + listOfNotNull(datos?.path)
        val p = try { ProcessBuilder(ordenes).redirectError(ProcessBuilder.Redirect.INHERIT).start() } catch (e: Exception) { null }
        assumeTrue("Hace falta Node para comparar con tareas.js", p != null)
        val salida = p!!.inputStream.bufferedReader().readText()
        assertEquals(0, p.waitFor())
        return LectorJs.leer(salida).lista().map { it.mapa() }
    }

    private fun comparar(t: Tareas, filas: List<Map<String, Any?>>) {
        assert(filas.size > 200)
        for (f in filas) {
            val s = t.semana(LocalDate.parse(f.texto("dia")))
            val donde = f.texto("dia")
            assertEquals(donde, f.texto("lunes"), s.lunes.toString())
            if (f.containsKey("pausa")) {
                assertEquals(donde, f.texto("pausa"), s.pausa?.nombre)
                assertEquals(donde, f.texto("vuelta"), s.vuelta.toString())
                continue
            }
            assertNull(donde, s.pausa)
            assertEquals(donde, f.entero("numero"), s.numero)
            assertEquals(donde, f.entero("ciclo"), s.ciclo)
            val c = f["cocina"].mapa()
            assertEquals(donde, c.entero("grupo"), s.cocina?.grupo)
            assertEquals(donde, c.textos("personas"), s.cocina?.personas)
            assertEquals(donde, f["reparto"].lista().map { it.mapa().let { r -> r.texto("tarea") to r.textos("personas") } },
                s.reparto.map { it.tarea to it.personas })
            for ((persona, m) in f["de"].mapa()) {
                val mm = m.mapa()
                assertEquals("$donde $persona", Tareas.MiTarea(mm.texto("tarea"), mm.textos("con"), mm["cocina"] == true), t.de(s, persona))
            }
        }
    }

    @Test fun igualQueLaWeb() = comparar(Tareas.desdeJs(js), esperado())

    @Test fun igualQueLaWebConPermutas() {
        val otro = File.createTempFile("tareas-datos", ".js")
        otro.writeText(js.replace(Regex("""permutas:\s*\[\s*\]"""),
            """permutas: [ { lunes: "2026-11-30", entre: ["Henry", "Gorka"] }, { lunes: '2027-02-01', entre: ["Mario", "Elmer"], }, ]"""))
        assert(otro.readText().contains("Henry\", \"Gorka"))
        otro.appendText("\n")
        comparar(Tareas.desdeJs(otro.readText()), esperado(otro))
    }

    @Test fun casosDelExcel() {
        val t = Tareas.desdeJs(js)
        val s = t.semana(LocalDate.parse("2026-11-30"))
        assertEquals(11, s.numero)
        assertEquals(Tareas.MiTarea("Pasillo planta baja", listOf("Fernando"), false), t.de(s, "Mario"))
        assertEquals(Tareas.MiTarea("Auxiliar y cine", emptyList(), true), t.de(s, "Gorka"))
        // El domingo ya se enseña la semana siguiente.
        assertEquals(LocalDate.parse("2026-12-07"), Tareas.lunesPorDefecto(LocalDate.parse("2026-12-06")))
        assertEquals(LocalDate.parse("2026-11-30"), Tareas.lunesPorDefecto(LocalDate.parse("2026-12-05")))
        val navidad = t.semana(LocalDate.parse("2026-12-25"))
        assertEquals("Navidad", navidad.pausa?.nombre)
        assertEquals(LocalDate.parse("2027-01-11"), navidad.vuelta)
    }
}
