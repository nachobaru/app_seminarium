package io.github.nachobaru.seminarium.reloj.ui

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.wear.compose.material.Colors
import androidx.wear.compose.material.MaterialTheme
import java.time.LocalDate
import java.util.Locale

/** La paleta de Seminarium (granate y oro) en versión de reloj: fondo negro para ahorrar batería. */
object Paleta {
    val granate = Color(0xFF7B1E2B)
    val granateClaro = Color(0xFFC9566A)
    val oro = Color(0xFFB48A3C)
    val oroClaro = Color(0xFFE6CF95)
    val tinta = Color(0xFFEFE6DA)
    val suave = Color(0xFFB3A493)

    fun liturgico(color: String): Color = when (color.lowercase(Locale.ROOT)) {
        "verde" -> Color(0xFF4F8A5B)
        "rojo" -> Color(0xFFB3322F)
        "morado" -> Color(0xFF8A5AAD)
        "rosa" -> Color(0xFFD78AA6)
        "blanco" -> Color(0xFFD9CCAA)
        "azul" -> Color(0xFF4A6FA5)
        else -> oro
    }
}

@Composable
fun TemaSeminarium(contenido: @Composable () -> Unit) {
    MaterialTheme(
        colors = Colors(
            primary = Paleta.oroClaro, primaryVariant = Paleta.oro,
            secondary = Paleta.granateClaro, secondaryVariant = Paleta.granate,
            onPrimary = Color.Black, onSecondary = Color.White,
            surface = Color(0xFF221A17), onSurface = Paleta.tinta, onSurfaceVariant = Paleta.suave,
        ),
        content = contenido,
    )
}

/** Fechas en español, como en Seminarium. */
object Fechas {
    private val DIAS = listOf("lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo")
    private val MESES = listOf("enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
        "septiembre", "octubre", "noviembre", "diciembre")
    private val MES_CORTO = listOf("ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic")

    fun largo(d: LocalDate) = "${DIAS[d.dayOfWeek.value - 1]}, ${d.dayOfMonth} de ${MESES[d.monthValue - 1]}"
    fun largoMayuscula(d: LocalDate) = largo(d).replaceFirstChar { it.uppercase() }
    fun corto(d: LocalDate) = "${d.dayOfMonth} ${MES_CORTO[d.monthValue - 1]}"
}
