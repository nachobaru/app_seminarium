package io.github.nachobaru.seminarium.reloj.datos

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File
import java.time.Instant

/** Los mismos casos que scripts/probar_lavadoras.js de la web, con el lavadoras-datos.js del repositorio. */
class LavadorasTest {
    private val datos = generateSequence(File("").absoluteFile) { it.parentFile }
        .map { File(it, "lavadoras-datos.js") }.first { it.exists() }.readText()
    private val l = Lavadoras.desdeJs(datos)
    private val m = l.maquinas[0]
    private val reg = Lavadoras.Registro("Nacho", "Mixto", "2026-12-01T10:00:00.000Z", "2026-12-01T11:00:00.000Z", "")
    private fun t(hm: String) = Instant.parse("2026-12-01T$hm:00Z")

    @Test fun leeLosDatos() {
        assertEquals(listOf("1", "2"), l.maquinas.map { it.id })
        assertEquals("Lavadora 1", m.nombre)
        assertTrue(m.programas.all { it.minutos in 1..600 })
    }

    @Test fun estados() {
        assertEquals(Lavadoras.Est.LIBRE, l.estado(m, null, t("10:00")).estado)
        val e = l.estado(m, reg, t("10:15"))
        assertEquals(Lavadoras.Est.EN_MARCHA, e.estado); assertEquals(45, e.faltan); assertEquals("Nacho", e.quien)
        assertEquals(1, l.estado(m, reg, t("10:59").plusSeconds(30)).faltan)
        assertEquals(Lavadoras.Est.TERMINADA, l.estado(m, reg, t("11:00")).estado)
        assertEquals(Lavadoras.Est.TERMINADA, l.estado(m, reg, t("11:14")).estado)
        assertEquals(Lavadoras.Est.ROPA_DENTRO, l.estado(m, reg, t("11:15")).estado)
        assertEquals(15, l.estado(m, reg, t("11:15")).desde)
        assertEquals(Lavadoras.Est.ROPA_DENTRO, l.estado(m, reg, t("16:59")).estado)
        assertEquals(Lavadoras.Est.LIBRE, l.estado(m, reg, t("17:00")).estado)
        assertEquals(Lavadoras.Est.LIBRE, l.estado(m, reg.copy(sacada = "2026-12-01T10:30:00.000Z"), t("10:40")).estado)
        assertEquals(Lavadoras.Est.LIBRE, l.estado(m, reg.copy(fin = ""), t("10:40")).estado)
    }

    @Test fun leeLaRespuestaDelScript() {
        val (hoja, ahora) = Lavadoras.leerHoja("""{"ok":true,"ahora":"2026-12-01T10:30:00.000Z","maquinas":{"2":
            {"quien":"Nacho","programa":"Mixto","minutos":60,"inicio":"2026-12-01T10:00:00.000Z","fin":"2026-12-01T11:00:00.000Z","sacada":""}}}""")
        assertEquals(t("10:30"), ahora)
        assertEquals(listOf(Lavadoras.Est.LIBRE, Lavadoras.Est.EN_MARCHA), l.todas(hoja, ahora!!).map { it.estado })
        assertEquals("1 h 20 min", Lavadoras.duracion(80)); assertEquals("45 min", Lavadoras.duracion(45))
    }
}
