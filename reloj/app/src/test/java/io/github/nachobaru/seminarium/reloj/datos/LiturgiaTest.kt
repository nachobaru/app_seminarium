package io.github.nachobaru.seminarium.reloj.datos

import org.junit.Assert.assertEquals
import org.junit.Test
import java.time.LocalDate

class LiturgiaTest {
    private val semana = """{"titulo": "Semana del 6 al 12 de diciembre", "salterio": "II", "tiempo": "Adviento", "avisos": "",
      "revisada": false, "dias": [
      {"fecha": "2026-12-07", "dia": "LUNES", "celebracion": "SAN AMBROSIO", "color": "blanco", "laudes_con_eucaristia": true,
       "laudes": {"himno": "Adviento", "salmodia": "Feria", "benedictus": "Propio"},
       "eucaristia": {"formulario": "San Ambrosio", "prefacio": "Adviento I"},
       "cantos": {"entrada": "18 · Me adelantaré", "ofertorio": "", "comunion": "68 · Yo soy el pan de vida (S. Toole)"},
       "visperas": {"de": "Inmaculada Concepción", "himno": "Propio", "salmodia": "Propia", "magnificat": "Propia"}},
      {"fecha": "2026-12-08", "dia": "MARTES", "celebracion": "INMACULADA", "color": "azul",
       "eucaristia": {"formulario": "Inmaculada", "prefacio": "Propio"}}
    ]}"""

    @Test fun leeLaHoja() {
        val h = Liturgia.hoja(LectorJs.leer(semana).mapa())
        assertEquals("Adviento", h.tiempo)
        assertEquals(2, h.dias.size)
        val d = h.dias[0]
        assertEquals(LocalDate.parse("2026-12-07"), d.fecha)
        assertEquals(listOf("Laudes y Eucaristía", "Cantos", "I Vísperas"), d.bloques.map { it.titulo })
        assertEquals(5, d.bloques[0].filas.size)
        assertEquals(listOf("Me adelantaré (n.º 18)", "Yo soy el pan de vida (S. Toole) (n.º 68)"), d.bloques[1].filas.map { it.valor })
        assertEquals(listOf("Eucaristía"), h.dias[1].bloques.map { it.titulo })
    }

    @Test fun semanasEmpiezanEnDomingo() {
        assertEquals(LocalDate.parse("2026-11-29"), Liturgia.domingoDe(LocalDate.parse("2026-12-01")))
        assertEquals(LocalDate.parse("2026-11-29"), Liturgia.domingoDe(LocalDate.parse("2026-11-29")))
        assertEquals(LocalDate.parse("2026-11-29"), Liturgia.domingoDe(LocalDate.parse("2026-12-05")))
    }

    @Test fun lectorAceptaJsSencillo() {
        val v = LectorJs.leerVariable("/* hola */ const X = { a: 1, 'b': [\"x\", 'y',], // fin\n c: { d: true, e: null }, };", "X").mapa()
        assertEquals(1.0, v["a"])
        assertEquals(listOf("x", "y"), v["b"])
        assertEquals(mapOf("d" to true, "e" to null), v["c"])
    }
}
