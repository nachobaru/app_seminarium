package io.github.nachobaru.seminarium.reloj.aviso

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
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import io.github.nachobaru.seminarium.reloj.R
import io.github.nachobaru.seminarium.reloj.datos.Lavadoras
import io.github.nachobaru.seminarium.reloj.datos.Repositorio
import io.github.nachobaru.seminarium.reloj.ui.MainActivity

/**
 * Aviso en el reloj cuando acaba tu colada. Cada vez que el reloj mira las lavadoras (app o tile), programa una
 * alarma para la hora en que acaba la tuya; si ya no hay ninguna tuya en marcha, la quita.
 * La alarma no es exacta al segundo (Wear OS la agrupa para ahorrar batería): puede llegar un par de minutos tarde.
 */
object AvisoColada {
    private const val CANAL = "colada"
    private const val EXTRA_MAQUINA = "maquina"
    private const val EXTRA_FIN = "fin"

    private fun pendiente(contexto: Context, maquina: String = "", fin: String = ""): PendingIntent =
        PendingIntent.getBroadcast(
            contexto, 0,
            Intent(contexto, Receptor::class.java).putExtra(EXTRA_MAQUINA, maquina).putExtra(EXTRA_FIN, fin),
            PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )

    fun programar(contexto: Context, estado: Repositorio.EstadoLavadoras?, yo: String?) {
        if (estado?.hoja == null) return   // sin datos: se deja lo que hubiera
        val am = contexto.getSystemService(AlarmManager::class.java) ?: return
        val prefs = contexto.getSharedPreferences("seminarium", Context.MODE_PRIVATE)
        val mia = estado.todas().orEmpty()
            .filter { yo != null && it.quien == yo && it.estado == Lavadoras.Est.EN_MARCHA && it.fin != null }
            .minByOrNull { it.fin!! }
        if (mia == null || prefs.getString("colada_avisada", null) == mia.fin.toString()) {
            am.cancel(pendiente(contexto)); return
        }
        val cuando = mia.fin!!.toEpochMilli() - estado.desfaseMs   // en la hora del reloj
        am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, pendiente(contexto, mia.maquina.nombre, mia.fin.toString()))
    }

    class Receptor : BroadcastReceiver() {
        override fun onReceive(contexto: Context, intent: Intent) {
            val maquina = intent.getStringExtra(EXTRA_MAQUINA).orEmpty()
            contexto.getSharedPreferences("seminarium", Context.MODE_PRIVATE).edit()
                .putString("colada_avisada", intent.getStringExtra(EXTRA_FIN)).apply()
            if (Build.VERSION.SDK_INT >= 33 &&
                contexto.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
            ) return
            val nm = contexto.getSystemService(NotificationManager::class.java)
            nm.createNotificationChannel(NotificationChannel(CANAL, "Lavadoras", NotificationManager.IMPORTANCE_HIGH)
                .apply { description = "Aviso cuando acaba tu colada" })
            val abrir = PendingIntent.getActivity(contexto, 1, Intent(contexto, MainActivity::class.java),
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            val n = NotificationCompat.Builder(contexto, CANAL)
                .setSmallIcon(R.drawable.ic_lavadora)
                .setContentTitle("Tu colada ha terminado")
                .setContentText(if (maquina.isNotBlank()) "$maquina: ya puedes sacar la ropa." else "Ya puedes sacar la ropa.")
                .setCategory(NotificationCompat.CATEGORY_REMINDER)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setContentIntent(abrir)
                .setAutoCancel(true)
                .build()
            runCatching { NotificationManagerCompat.from(contexto).notify(7, n) }
        }
    }
}
