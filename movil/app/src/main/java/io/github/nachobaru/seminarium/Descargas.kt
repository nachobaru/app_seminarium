package io.github.nachobaru.seminarium

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.widget.Toast
import androidx.core.app.NotificationCompat

/**
 * Ficheros que crea la web y que se quieren conservar (el PDF de la hoja de Liturgia): se guardan en
 * Descargas/Seminarium y sale una notificación para abrirlos. En Android 9 o anterior no hay carpeta propia sin
 * pedir permisos: ahí la web los ofrece por «Compartir».
 */
object Descargas {
    private const val CANAL = "descargas"
    const val CARPETA = "Descargas/Seminarium"

    fun disponible() = Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q

    /** Guarda el fichero y avisa. Devuelve false si no se ha podido (la web usa entonces «Compartir»). */
    fun guardar(c: Context, nombre: String, tipo: String, bytes: ByteArray): Boolean {
        if (!disponible()) return false
        val r = c.contentResolver
        val valores = ContentValues().apply {
            put(MediaStore.Downloads.DISPLAY_NAME, nombre)
            put(MediaStore.Downloads.MIME_TYPE, tipo)
            put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Seminarium")
            put(MediaStore.Downloads.IS_PENDING, 1)
        }
        val uri = runCatching { r.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, valores) }.getOrNull() ?: return false
        val ok = runCatching { r.openOutputStream(uri)?.use { it.write(bytes) } != null }.getOrDefault(false)
        if (!ok) { runCatching { r.delete(uri, null, null) }; return false }
        runCatching { r.update(uri, ContentValues().apply { put(MediaStore.Downloads.IS_PENDING, 0) }, null, null) }
        // Android puede haber cambiado el nombre si ya había uno igual («hoja (1).pdf»): se pregunta cuál quedó.
        val final = runCatching {
            r.query(uri, arrayOf(MediaStore.Downloads.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null }
        }.getOrNull() ?: nombre
        avisar(c, uri, tipo, final)
        return true
    }

    private fun avisar(c: Context, uri: Uri, tipo: String, nombre: String) {
        Toast.makeText(c, "Guardado en $CARPETA: $nombre", Toast.LENGTH_LONG).show()
        if (Build.VERSION.SDK_INT >= 33 &&
            c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CANAL, "Ficheros guardados", NotificationManager.IMPORTANCE_DEFAULT)
            .apply { description = "Cuando se guarda un PDF u otro fichero en Descargas, para abrirlo desde aquí" })
        val ver = Intent(Intent.ACTION_VIEW).setDataAndType(uri, tipo)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_GRANT_READ_URI_PERMISSION)
        val abrir = PendingIntent.getActivity(c, uri.hashCode(), Intent.createChooser(ver, "Abrir $nombre")
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK), PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
        val texto = "$nombre · guardado en $CARPETA. Toca para abrirlo."
        nm.notify(uri.hashCode(), NotificationCompat.Builder(c, CANAL)
            .setSmallIcon(R.drawable.ic_aviso)
            .setColor(Paleta.actual(c).principal)
            .setContentTitle("PDF guardado")
            .setContentText(texto)
            .setStyle(NotificationCompat.BigTextStyle().bigText(texto))
            .setContentIntent(abrir)
            .setAutoCancel(true)
            .build())
    }
}
