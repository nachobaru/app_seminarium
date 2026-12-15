package io.github.nachobaru.seminarium.reloj.datos

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

class BibliaTest {
    private val json = generateSequence(File("").absoluteFile) { it.parentFile }
        .map { File(it, "app/src/main/assets/biblia.json") }.first { it.exists() }.readText()
    private val b = Biblia.desdeJson(json)

    @Test fun leeLas30() {
        assertEquals((1..30).toList(), b.preguntas.map { it.n })
        assertTrue(b.preguntas.all { it.titulo.isNotBlank() && it.ideas.isNotEmpty() })
    }
}
