package io.github.nachobaru.seminarium

import android.content.Context
import androidx.work.CoroutineWorker
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.ExistingWorkPolicy
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

/**
 * Refresca el widget y los avisos: cada 15 minutos (lo mínimo que deja Android; con el móvil en reposo puede tardar más),
 * al salir de la app y cuando la web guarda algo (por ejemplo, al poner una colada).
 */
class Refresco(c: Context, p: WorkerParameters) : CoroutineWorker(c, p) {
    override suspend fun doWork(): Result {
        runCatching { Resumen.actualizar(applicationContext) }
        WidgetSeminarium.pintarTodos(applicationContext)
        return Result.success()
    }

    companion object {
        /** Deja programado el refresco periódico (si ya lo estaba, no hace nada). */
        fun programar(c: Context) {
            WorkManager.getInstance(c).enqueueUniquePeriodicWork(
                "refresco", ExistingPeriodicWorkPolicy.KEEP,
                PeriodicWorkRequestBuilder<Refresco>(15, TimeUnit.MINUTES).build(),
            )
        }

        /** Un refresco ya. */
        fun ahora(c: Context) {
            WorkManager.getInstance(c).enqueueUniqueWork(
                "ahora", ExistingWorkPolicy.REPLACE, OneTimeWorkRequestBuilder<Refresco>().build(),
            )
        }
    }
}
