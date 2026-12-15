package io.github.nachobaru.seminarium.reloj.datos

/**
 * Las 30 preguntas de El Mundo de la Biblia (ISET) para estudiar en el reloj. El texto sale de los esquemas de
 * Seminarium Academia (assets/biblia.json, generado con scripts/generar_biblia.js) y va dentro de la app: funciona sin conexión.
 */
class Biblia(val preguntas: List<Pregunta>) {
    data class Idea(val etiqueta: String, val texto: String, val puntos: List<String>)
    data class Pregunta(
        val n: Int, val tema: String, val titulo: String, val breve: Boolean,
        val ideas: List<Idea>, val clave: String, val conTabla: Boolean,
    ) {
        /** Resumen para repasar: títulos de las ideas (o su arranque, si no tienen) y la frase clave. */
        fun resumen(): List<String> = ideas.map { i ->
            i.etiqueta.ifBlank { i.texto.trimEnd(':', '.', ' ') }.let { if (it.length > 60) it.take(57).trimEnd() + "…" else it }
        }
    }

    companion object {
        fun desdeJson(json: String): Biblia = Biblia(
            LectorJs.leer(json).lista().map { it.mapa() }.map { p ->
                Pregunta(
                    p.entero("n"), p.texto("tema"), p.texto("titulo"), p["breve"] == true,
                    p["ideas"].lista().map { it.mapa() }.map { i -> Idea(i.texto("e"), i.texto("t"), i.textos("s")) },
                    p.texto("clave"), p["tabla"] == true,
                )
            },
        )
    }
}
