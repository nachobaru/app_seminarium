package io.github.nachobaru.seminarium

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.view.View
import android.widget.RemoteViews

/** Widget de pantalla de inicio: la celebración y el color de hoy, tu tarea y las lavadoras. */
class WidgetSeminarium : AppWidgetProvider() {
    override fun onUpdate(c: Context, am: AppWidgetManager, ids: IntArray) {
        pintar(c, am, ids)
        Refresco.programar(c)
        Refresco.ahora(c)
    }

    companion object {
        fun pintarTodos(c: Context) {
            val am = AppWidgetManager.getInstance(c)
            val ids = am.getAppWidgetIds(ComponentName(c, WidgetSeminarium::class.java))
            if (ids.isNotEmpty()) pintar(c, am, ids)
        }

        private fun abrir(c: Context, ruta: String, codigo: Int): PendingIntent =
            PendingIntent.getActivity(c, 100 + codigo, MainActivity.intento(c, ruta),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

        private fun pintar(c: Context, am: AppWidgetManager, ids: IntArray) {
            val e = Resumen.guardado(c)
            val v = RemoteViews(c.packageName, R.layout.widget_seminarium)
            v.setInt(R.id.w_raiz, "setBackgroundResource", Paleta.actual(c).fondoWidget)
            if (e != null) {
                v.setTextViewText(R.id.w_fecha, e.fecha)
                v.setTextViewText(R.id.w_celebracion, e.celebracion.ifBlank { "Liturgia del día" })
                v.setViewVisibility(R.id.w_color, if (e.color.isBlank()) View.GONE else View.VISIBLE)
                v.setTextColor(R.id.w_color, Reglas.colorLiturgico(e.color))
                v.setTextViewText(R.id.w_tarea, e.tarea)
                v.setViewVisibility(R.id.w_tarea, if (e.tarea.isBlank()) View.GONE else View.VISIBLE)
                v.setTextViewText(R.id.w_lavadoras, e.lavadoras)
                v.setViewVisibility(R.id.w_lavadoras, if (e.lavadoras.isBlank()) View.GONE else View.VISIBLE)
            }
            v.setOnClickPendingIntent(R.id.w_raiz, abrir(c, "", 0))
            v.setOnClickPendingIntent(R.id.w_hoy, abrir(c, "#hoy", 1))
            v.setOnClickPendingIntent(R.id.w_tarea, abrir(c, "#tareas", 2))
            v.setOnClickPendingIntent(R.id.w_lavadoras, abrir(c, "#lavadoras", 3))
            am.updateAppWidget(ids, v)
        }
    }
}
