package io.github.nachobaru.seminarium

import android.content.Context

/**
 * El color de la app que se elige en Ajustes de la web (clave «seminarium.paleta»: azul, verde; sin clave, granate).
 * La web se lo pasa a la app (Puente.paleta) y la app lo guarda aquí para la barra de estado y de navegación,
 * el widget y el color de acento de los avisos. Mismos colores que estilo.css.
 */
object Paleta {
    private const val PREFS = "paleta"

    /** [principal]: botones y acento de los avisos; [oscuro]: barras del sistema. */
    data class Colores(val id: String, val principal: Int, val oscuro: Int, val fondoWidget: Int)

    private val GRANATE = Colores("granate", 0xFF7B1E2B.toInt(), 0xFF5D1420.toInt(), R.drawable.fondo_widget)
    private val AZUL = Colores("azul", 0xFF324376.toInt(), 0xFF202D55.toInt(), R.drawable.fondo_widget_azul)
    private val VERDE = Colores("verde", 0xFF33663C.toInt(), 0xFF214A28.toInt(), R.drawable.fondo_widget_verde)

    fun de(id: String?): Colores = when (id) { "azul" -> AZUL; "verde" -> VERDE; else -> GRANATE }

    fun actual(c: Context): Colores = de(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("id", null))

    /** Guarda la paleta; devuelve si ha cambiado. */
    fun guardar(c: Context, id: String?): Boolean {
        val nuevo = de(id).id
        if (actual(c).id == nuevo) return false
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("id", nuevo).apply()
        return true
    }
}
