package io.github.nachobaru.seminarium.reloj.datos

/**
 * Lee literales de JavaScript sencillos (lo que hay en tareas-datos.js) y JSON: objetos, listas, textos con
 * comillas simples o dobles, números, true/false/null, claves sin comillas, comas finales y comentarios.
 * Devuelve Map<String, Any?>, List<Any?>, String, Double, Boolean o null. Sin dependencias de Android.
 */
class LectorJs private constructor(private val t: String) {
    private var i = 0

    companion object {
        /** Lee un texto JSON (o un literal JS) completo. */
        fun leer(texto: String): Any? = LectorJs(texto).run { val v = valor(); blancos(); v }

        /** Busca `const NOMBRE = {...}` en un fichero .js y lee ese objeto. */
        fun leerVariable(js: String, nombre: String): Any? {
            val m = Regex("""\b${Regex.escape(nombre)}\s*=""").find(js)
                ?: throw IllegalArgumentException("No encuentro $nombre en el fichero")
            return LectorJs(js).also { it.i = m.range.last + 1 }.valor()
        }
    }

    private fun error(msg: String): Nothing = throw IllegalArgumentException("$msg (posición $i)")

    private fun blancos() {
        while (i < t.length) {
            val c = t[i]
            when {
                c.isWhitespace() -> i++
                t.startsWith("//", i) -> { while (i < t.length && t[i] != '\n') i++ }
                t.startsWith("/*", i) -> { val f = t.indexOf("*/", i + 2); i = if (f < 0) t.length else f + 2 }
                else -> return
            }
        }
    }

    private fun valor(): Any? {
        blancos()
        if (i >= t.length) error("Fin inesperado")
        return when (val c = t[i]) {
            '{' -> objeto()
            '[' -> lista()
            '"', '\'' -> texto(c)
            else -> when {
                c == '-' || c == '+' || c == '.' || c.isDigit() -> numero()
                else -> {
                    val p = palabra()
                    when (p) {
                        "true" -> true
                        "false" -> false
                        "null", "undefined" -> null
                        else -> error("Valor no esperado: $p")
                    }
                }
            }
        }
    }

    private fun palabra(): String {
        val ini = i
        while (i < t.length && (t[i].isLetterOrDigit() || t[i] == '_' || t[i] == '$')) i++
        if (ini == i) error("Carácter no esperado '${t[i]}'")
        return t.substring(ini, i)
    }

    private fun objeto(): Map<String, Any?> {
        i++ // {
        val m = LinkedHashMap<String, Any?>()
        while (true) {
            blancos()
            if (i >= t.length) error("Falta }")
            if (t[i] == '}') { i++; return m }
            val clave = when (t[i]) {
                '"', '\'' -> texto(t[i])
                else -> palabra()
            }
            blancos()
            if (i >= t.length || t[i] != ':') error("Falta : tras $clave")
            i++
            m[clave] = valor()
            blancos()
            if (i < t.length && t[i] == ',') i++
            else { blancos(); if (i < t.length && t[i] == '}') { i++; return m }; error("Falta , o }") }
        }
    }

    private fun lista(): List<Any?> {
        i++ // [
        val l = ArrayList<Any?>()
        while (true) {
            blancos()
            if (i >= t.length) error("Falta ]")
            if (t[i] == ']') { i++; return l }
            l.add(valor())
            blancos()
            if (i < t.length && t[i] == ',') i++
            else { if (i < t.length && t[i] == ']') { i++; return l }; error("Falta , o ]") }
        }
    }

    private fun texto(comilla: Char): String {
        i++
        val sb = StringBuilder()
        while (i < t.length) {
            val c = t[i++]
            when (c) {
                comilla -> return sb.toString()
                '\\' -> {
                    if (i >= t.length) break
                    when (val e = t[i++]) {
                        'n' -> sb.append('\n'); 't' -> sb.append('\t'); 'r' -> sb.append('\r')
                        'b' -> sb.append('\b'); 'f' -> sb.append('\u000C')
                        'u' -> { sb.append(t.substring(i, i + 4).toInt(16).toChar()); i += 4 }
                        '\n' -> {}
                        else -> sb.append(e)
                    }
                }
                else -> sb.append(c)
            }
        }
        error("Texto sin cerrar")
    }

    private fun numero(): Double {
        val ini = i
        while (i < t.length && (t[i].isDigit() || t[i] in "+-.eE")) i++
        return t.substring(ini, i).toDoubleOrNull() ?: error("Número no válido")
    }
}

// Ayudas para leer los mapas sin repetir conversiones.
@Suppress("UNCHECKED_CAST")
internal fun Any?.mapa(): Map<String, Any?> = this as? Map<String, Any?> ?: emptyMap()
internal fun Any?.lista(): List<Any?> = this as? List<Any?> ?: emptyList()
internal fun Map<String, Any?>.texto(k: String): String = (this[k] as? String) ?: ""
internal fun Map<String, Any?>.entero(k: String): Int = (this[k] as? Double)?.toInt() ?: 0
internal fun Map<String, Any?>.textos(k: String): List<String> = this[k].lista().map { it.toString() }
