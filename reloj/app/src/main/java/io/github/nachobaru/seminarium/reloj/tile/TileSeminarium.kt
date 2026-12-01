package io.github.nachobaru.seminarium.reloj.tile

import android.content.Context
import androidx.wear.protolayout.ActionBuilders
import androidx.wear.protolayout.ColorBuilders.argb
import androidx.wear.protolayout.DeviceParametersBuilders.DeviceParameters
import androidx.wear.protolayout.DimensionBuilders.dp
import androidx.wear.protolayout.LayoutElementBuilders
import androidx.wear.protolayout.ModifiersBuilders
import androidx.wear.protolayout.ResourceBuilders
import androidx.wear.protolayout.TimelineBuilders
import androidx.wear.protolayout.material.ChipColors
import androidx.wear.protolayout.material.CompactChip
import androidx.wear.protolayout.material.Text
import androidx.wear.protolayout.material.Typography
import androidx.wear.protolayout.material.layouts.PrimaryLayout
import androidx.wear.tiles.RequestBuilders
import androidx.wear.tiles.TileBuilders
import androidx.wear.tiles.TileService
import com.google.common.util.concurrent.Futures
import com.google.common.util.concurrent.ListenableFuture
import io.github.nachobaru.seminarium.reloj.aviso.AvisoColada
import io.github.nachobaru.seminarium.reloj.datos.Lavadoras
import io.github.nachobaru.seminarium.reloj.datos.Repositorio
import io.github.nachobaru.seminarium.reloj.datos.Tareas
import io.github.nachobaru.seminarium.reloj.ui.MainActivity
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.async
import kotlinx.coroutines.cancel
import kotlinx.coroutines.guava.future
import java.time.LocalDate

/** Pantalla rápida (tile): la celebración y el color de hoy, y tu tarea de la semana. */
class TileSeminarium : TileService() {
    private val alcance = CoroutineScope(SupervisorJob() + Dispatchers.Main.immediate)

    companion object {
        private const val RECURSOS = "1"
        private const val GRANATE = 0xFF7B1E2B.toInt()
        private const val ORO = 0xFFB48A3C.toInt()
        private const val ORO_CLARO = 0xFFE6CF95.toInt()
        private const val TINTA = 0xFFEFE6DA.toInt()
        private const val SUAVE = 0xFFB3A493.toInt()

        fun actualizar(contexto: Context) {
            runCatching { getUpdater(contexto).requestUpdate(TileSeminarium::class.java) }
        }

        fun colorLiturgico(c: String): Int = when (c.lowercase()) {
            "verde" -> 0xFF4F8A5B.toInt(); "rojo" -> 0xFFD0453F.toInt(); "morado" -> 0xFFA77BCB.toInt()
            "rosa" -> 0xFFD78AA6.toInt(); "blanco" -> 0xFFE9E0C8.toInt(); "azul" -> 0xFF6C93CC.toInt()
            else -> ORO
        }
    }

    override fun onTileRequest(requestParams: RequestBuilders.TileRequest): ListenableFuture<TileBuilders.Tile> =
        alcance.future {
            val repo = Repositorio(this@TileSeminarium, espera = 6_000)
            val hoy = LocalDate.now()
            val tareasAsync = async { repo.tareas().first }
            val lavAsync = async { runCatching { repo.lavadoras() }.getOrNull() }
            val semana = runCatching { repo.liturgia(hoy) }.getOrNull()
            val tareas = runCatching { tareasAsync.await() }.getOrNull()
            val dia = semana?.hoja?.dias?.firstOrNull { it.fecha == hoy }
            val tarea = repo.yo?.let { yo ->
                tareas?.let { t ->
                    var s = t.semana(Tareas.lunesPorDefecto(hoy))
                    if (s.pausa != null) s = t.semana(s.vuelta!!)
                    t.de(s, yo)?.let { m -> m.tarea + if (m.cocina) " · cocina" else "" }
                }
            }
            val textoTarea = when {
                repo.yo == null -> "Abre la app y elige tu nombre"
                tarea != null -> tarea
                else -> "Sin datos de tareas"
            }
            val lav = lavAsync.await()
            AvisoColada.programar(this@TileSeminarium, lav, repo.yo)
            val todas = lav?.todas()
            val disenho = disenho(requestParams.deviceConfiguration, dia?.celebracion, dia?.color.orEmpty(), textoTarea, hoy,
                todas?.let { textoLavadoras(it, repo.yo, lav!!.desfaseMs) })
            TileBuilders.Tile.Builder()
                .setResourcesVersion(RECURSOS)
                // Con alguna lavadora en marcha se refresca más a menudo
                .setFreshnessIntervalMillis((if (todas.orEmpty().any { it.estado != Lavadoras.Est.LIBRE }) 10 else 30) * 60 * 1000L)
                .setTileTimeline(TimelineBuilders.Timeline.fromLayoutElement(disenho))
                .build()
        }

    override fun onTileResourcesRequest(requestParams: RequestBuilders.ResourcesRequest): ListenableFuture<ResourceBuilders.Resources> =
        Futures.immediateFuture(ResourceBuilders.Resources.Builder().setVersion(RECURSOS).build())

    override fun onDestroy() {
        super.onDestroy()
        alcance.cancel()
    }

    private fun texto(t: String, tipo: Int, color: Int, lineas: Int = 1) =
        Text.Builder(this, t).setTypography(tipo).setColor(argb(color)).setMaxLines(lineas).build()

    /** Una línea: tu colada si tienes una puesta; si no, cuántas lavadoras hay libres. */
    private fun textoLavadoras(todas: List<Lavadoras.Estado>, yo: String?, desfase: Long): String {
        val mia = todas.firstOrNull { it.estado != Lavadoras.Est.LIBRE && it.quien == yo }
        if (mia != null) return if (mia.estado == Lavadoras.Est.EN_MARCHA)
            "Tu colada: " + mia.fin!!.minusMillis(desfase).atZone(java.time.ZoneId.systemDefault())
                .format(java.time.format.DateTimeFormatter.ofPattern("HH:mm"))
        else "Tu colada ha terminado"
        val libres = todas.count { it.estado == Lavadoras.Est.LIBRE }
        return "Lavadoras: " + when (libres) { 0 -> "ninguna libre"; todas.size -> "libres"; else -> "$libres libre" + if (libres > 1) "s" else "" }
    }

    private fun disenho(dp: DeviceParameters, celebracion: String?, color: String, tarea: String, hoy: LocalDate, lavadoras: String?): LayoutElementBuilders.LayoutElement {
        val abrir = ModifiersBuilders.Clickable.Builder()
            .setId("abrir")
            .setOnClick(
                ActionBuilders.LaunchAction.Builder()
                    .setAndroidActivity(
                        ActionBuilders.AndroidActivity.Builder()
                            .setPackageName(packageName)
                            .setClassName(MainActivity::class.java.name)
                            .build(),
                    ).build(),
            ).build()
        val espacio = { alto: Float -> LayoutElementBuilders.Spacer.Builder().setHeight(dp(alto)).build() }
        val columna = LayoutElementBuilders.Column.Builder()
            .setHorizontalAlignment(LayoutElementBuilders.HORIZONTAL_ALIGN_CENTER)
            .addContent(texto(celebracion ?: if (hoy.dayOfWeek.value == 7) "Domingo" else "Liturgia del día",
                Typography.TYPOGRAPHY_TITLE3, TINTA, 2))
        if (color.isNotBlank()) columna.addContent(espacio(2f)).addContent(texto("● $color", Typography.TYPOGRAPHY_CAPTION2, colorLiturgico(color)))
        columna.addContent(espacio(8f))
            .addContent(texto("Tu tarea", Typography.TYPOGRAPHY_CAPTION2, SUAVE))
            .addContent(texto(tarea, Typography.TYPOGRAPHY_BODY2, ORO_CLARO, if (lavadoras != null) 1 else 2))
        if (lavadoras != null) columna.addContent(espacio(4f)).addContent(texto(lavadoras, Typography.TYPOGRAPHY_CAPTION2, SUAVE))
        return PrimaryLayout.Builder(dp)
            .setResponsiveContentInsetEnabled(true)
            .setPrimaryLabelTextContent(texto("Seminarium", Typography.TYPOGRAPHY_CAPTION1, ORO))
            .setContent(columna.build())
            .setPrimaryChipContent(
                CompactChip.Builder(this, "Abrir", abrir, dp)
                    .setChipColors(ChipColors(GRANATE, 0xFFFFFFFF.toInt()))
                    .build(),
            )
            .build()
    }
}
