package io.github.nachobaru.seminarium

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import io.github.nachobaru.seminarium.reloj.datos.Lavadoras
import io.github.nachobaru.seminarium.reloj.datos.Repositorio
import io.github.nachobaru.seminarium.reloj.datos.Tareas
import java.time.LocalDate
import java.time.LocalDateTime

/**
 * Los avisos del móvil. Cada uno tiene su canal, así que se pueden apagar por separado en
 * Ajustes del móvil → Notificaciones → Seminarium (la web lleva ahí con el botón «Avisos del móvil»).
 *  - Tu tarea: el domingo desde las 19:00, la de la semana que empieza.
 *  - Cumpleaños: el mismo día, desde las 9:00.
 *  - Colada en marcha: aviso fijo con la cuenta atrás de cada lavadora tuya, hasta que acaba.
 *  - Tu colada: a la hora en que acaba (alarma).
 * Los dos primeros se comprueban cada vez que la app se refresca (cada 15 minutos más o menos), así que pueden llegar
 * unos minutos después de la hora.
 */
object Avisos {
    private const val CANAL_TAREA = "tarea"
    private const val CANAL_CUMPLEANOS = "cumpleanos"
    private const val CANAL_COLADA = "colada"
    private const val CANAL_EN_MARCHA = "colada_en_marcha"
    private const val ID_EN_MARCHA = 10   // 10..19: una por lavadora tuya en marcha
    private const val PREFS = "avisos"

    fun crearCanales(c: Context) {
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannels(listOf(
            NotificationChannel(CANAL_TAREA, "Tu tarea de la semana", NotificationManager.IMPORTANCE_DEFAULT)
                .apply { description = "El domingo por la tarde, la tarea que te toca la semana que empieza" },
            NotificationChannel(CANAL_CUMPLEANOS, "Cumpleaños", NotificationManager.IMPORTANCE_DEFAULT)
                .apply { description = "Por la mañana, quién cumple años hoy en la comunidad" },
            NotificationChannel(CANAL_EN_MARCHA, "Colada en marcha", NotificationManager.IMPORTANCE_LOW)
                .apply { description = "Aviso fijo con el tiempo que le falta a cada lavadora tuya hasta que acaba" },
            NotificationChannel(CANAL_COLADA, "Tu colada", NotificationManager.IMPORTANCE_HIGH)
                .apply { description = "Cuando acaba la lavadora o secadora que has puesto" },
        ))
    }

    /** Abre los ajustes de notificaciones de la app (para apagar o encender cada aviso). */
    fun abrirAjustes(c: Context) {
        val i = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
            .putExtra(Settings.EXTRA_APP_PACKAGE, c.packageName)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        c.startActivity(i)
    }

    private fun abrir(c: Context, ruta: String, codigo: Int): PendingIntent =
        PendingIntent.getActivity(c, codigo, MainActivity.intento(c, ruta),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    private fun puede(c: Context) = Build.VERSION.SDK_INT < 33 ||
        c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    private fun mostrar(c: Context, id: Int, canal: String, icono: Int, titulo: String, texto: String, ruta: String) {
        if (!puede(c)) return
        crearCanales(c)
        val n = NotificationCompat.Builder(c, canal)
            .setSmallIcon(icono)
            .setColor(Paleta.actual(c).principal)
            .setContentTitle(titulo)
            .setContentText(texto)
            .setStyle(NotificationCompat.BigTextStyle().bigText(texto))
            .setContentIntent(abrir(c, ruta, id))
            .setAutoCancel(true)
            .apply { if (canal == CANAL_COLADA) setCategory(NotificationCompat.CATEGORY_REMINDER).setPriority(NotificationCompat.PRIORITY_HIGH) }
            .build()
        runCatching { NotificationManagerCompat.from(c).notify(id, n) }
    }

    private fun ultimo(c: Context, clave: String): LocalDate? =
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(clave, null)?.let { runCatching { LocalDate.parse(it) }.getOrNull() }

    private fun marcar(c: Context, clave: String, d: LocalDate) =
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(clave, d.toString()).apply()

    fun tareaSiToca(c: Context, ahora: LocalDateTime, tareas: Tareas, yo: String) {
        if (!Reglas.tocaAvisoTarea(ahora, ultimo(c, "tarea"))) return
        marcar(c, "tarea", ahora.toLocalDate())
        val s = tareas.semana(Tareas.lunesPorDefecto(ahora.toLocalDate()))
        if (s.pausa != null) return
        val m = tareas.de(s, yo) ?: return
        mostrar(c, 1, CANAL_TAREA, R.drawable.ic_aviso, "Esta semana: ${m.tarea}",
            "Desde mañana te toca ${Reglas.textoTarea(m)}.", "#tareas")
    }

    fun cumpleanosSiToca(c: Context, ahora: LocalDateTime, quienes: List<String>) {
        if (!Reglas.tocaAvisoCumpleanos(ahora, ultimo(c, "cumpleanos"))) return
        marcar(c, "cumpleanos", ahora.toLocalDate())
        if (quienes.isEmpty()) return
        mostrar(c, 2, CANAL_CUMPLEANOS, R.drawable.ic_aviso, "Hoy es el cumpleaños de ${Reglas.unir(quienes)}",
            "¡Felicítale" + (if (quienes.size > 1) "s" else "") + "!", "#cumpleanos")
    }

    /* ---------- Tu colada: una alarma a la hora en que acaba la tuya (como en el reloj) ---------- */

    private const val EXTRA_MAQUINA = "maquina"
    private const val EXTRA_FIN = "fin"

    private fun alarma(c: Context, maquina: String = "", fin: String = ""): PendingIntent =
        PendingIntent.getBroadcast(c, 0,
            Intent(c, FinColada::class.java).putExtra(EXTRA_MAQUINA, maquina).putExtra(EXTRA_FIN, fin),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)

    fun programarColada(c: Context, estado: Repositorio.EstadoLavadoras?, yo: String?) {
        if (estado?.hoja == null) return   // sin datos: se deja lo que hubiera
        val am = c.getSystemService(AlarmManager::class.java) ?: return
        val mia = estado.todas().orEmpty()
            .filter { yo != null && it.quien == yo && it.estado == Lavadoras.Est.EN_MARCHA && it.fin != null }
            .minByOrNull { it.fin!! }
        enMarcha(c, estado, yo)
        val prefs = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        if (mia == null || prefs.getString("colada_avisada", null) == mia.fin.toString()) {
            am.cancel(alarma(c)); return
        }
        val cuando = mia.fin!!.toEpochMilli() - estado.desfaseMs   // en la hora del móvil
        val pi = alarma(c, mia.maquina.nombre, mia.fin.toString())
        val exacta = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
        if (exacta) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, pi)
        else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, pi)
    }

    /** Un aviso fijo por cada lavadora tuya en marcha, con cuenta atrás que Android actualiza solo; se quita al acabar. */
    private fun enMarcha(c: Context, estado: Repositorio.EstadoLavadoras, yo: String?) {
        val nm = NotificationManagerCompat.from(c)
        val mias = estado.todas().orEmpty()
            .filter { yo != null && it.quien == yo && it.estado == Lavadoras.Est.EN_MARCHA && it.fin != null }
            .sortedBy { it.fin!! }
            .take(10)
        val ahora = System.currentTimeMillis()
        val usados = HashSet<Int>()
        if (puede(c)) {
            crearCanales(c)
            mias.forEachIndexed { k, e ->
                val cuando = e.fin!!.toEpochMilli() - estado.desfaseMs
                if (cuando <= ahora) return@forEachIndexed
                val id = ID_EN_MARCHA + k
                usados += id
                val n = NotificationCompat.Builder(c, CANAL_EN_MARCHA)
                    .setSmallIcon(R.drawable.ic_lavadora)
                    .setColor(Paleta.actual(c).principal)
                    .setContentTitle("${e.maquina.nombre} en marcha")
                    .setContentText("Acaba a las " + java.time.Instant.ofEpochMilli(cuando)
                        .atZone(java.time.ZoneId.systemDefault()).toLocalTime().withSecond(0).withNano(0))
                    .setWhen(cuando)
                    .setShowWhen(true)
                    .setUsesChronometer(true)
                    .setChronometerCountDown(true)
                    .setOngoing(true)
                    .setOnlyAlertOnce(true)
                    .setSilent(true)
                    .setCategory(NotificationCompat.CATEGORY_PROGRESS)
                    .setContentIntent(abrir(c, "#lavadoras", id))
                    .setTimeoutAfter(cuando - ahora + 60_000)   // por si la app no vuelve a refrescar
                    .build()
                runCatching { nm.notify(id, n) }
            }
        }
        for (id in ID_EN_MARCHA until ID_EN_MARCHA + 10) if (id !in usados) nm.cancel(id)
    }

    class FinColada : BroadcastReceiver() {
        override fun onReceive(c: Context, intent: Intent) {
            val maquina = intent.getStringExtra(EXTRA_MAQUINA).orEmpty()
            NotificationManagerCompat.from(c).cancel(ID_EN_MARCHA)
            c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit()
                .putString("colada_avisada", intent.getStringExtra(EXTRA_FIN)).apply()
            mostrar(c, 3, CANAL_COLADA, R.drawable.ic_lavadora, "Tu colada ha terminado",
                if (maquina.isNotBlank()) "$maquina: ya puedes sacar la ropa." else "Ya puedes sacar la ropa.", "#lavadoras")
            Refresco.ahora(c)   // para que el widget lo diga también
        }
    }
}
