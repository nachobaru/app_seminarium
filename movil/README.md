# Seminarium para Android

App pequeña para móviles Android (8 o posterior) que **abre la web de Seminarium tal cual**
(<https://nachobaru.github.io/app_seminarium/>) en una WebView y le añade lo que la web no puede tener:

- **Widget** de pantalla de inicio: fecha, celebración y color litúrgico de hoy, tu tarea de la semana (el domingo ya
  la siguiente) y las lavadoras (tu colada y a qué hora acaba, o cuántas hay libres). Cada parte abre su pantalla.
- **Avisos**, cada uno en su canal para poder apagarlo aparte (Ajustes de Seminarium → «Avisos del móvil»):
  tu tarea el domingo desde las 19:00, los cumpleaños del día desde las 9:00 y «Tu colada ha terminado» a su hora.
- **Compartir ficheros**: el Excel de Trayectos y los archivos de hojas de Liturgia salen por el menú «Compartir» de Android
  (la WebView no sabe descargar ficheros creados en la página). El **PDF de Liturgia** se guarda en
  Descargas/Seminarium y sale una notificación para abrirlo (`Descargas.kt`; en Android 9 o anterior, por «Compartir»).

Como carga la web cada vez, **los cambios de la web llegan sin reinstalar**. Solo hace falta un APK nuevo si cambia
algo de esta carpeta (widget, avisos...).

Guía de instalación para los compañeros: [`android.html`](../android.html)
(<https://nachobaru.github.io/app_seminarium/android.html>). El APK está siempre en
<https://github.com/nachobaru/app_seminarium/releases/download/android/seminarium.apk>.

## Lo que hay que saber

- **Datos**: la app tiene su propio almacenamiento, separado del navegador. Lo que esté guardado solo en el navegador
  (Trayectos sin hoja de Google, cambios de Liturgia sin publicar) no pasa solo a la app. Ni el origen, ni las URLs, ni
  las claves de `localStorage` cambian.
- **El color**: la barra de estado y de navegación, el widget y el acento de los avisos siguen el color elegido en Ajustes
  (Granate, Azul o Verde, clave `seminarium.paleta`). La web se lo pasa a la app con `SeminariumAndroid.paleta(id)` al
  cargar y al cambiarlo (y la app lo relee de `localStorage` al cargar cada página y al salir). Código en `Paleta.kt`.
- **Tu nombre**: el widget y los avisos usan el nombre elegido en Tareas o Lavadoras (`seminarium.v1.tareas` → `yo`),
  que la app lee de la web al cargar cada página y al salir.
- **Enlaces**: dentro de la app se abre todo lo de `nachobaru.github.io` (Seminarium, Liturgia, Trayectos); lo demás
  (Google Calendar, mapas...) se abre fuera. Un enlace de Seminarium compartido con la app («Compartir → Seminarium»)
  se abre dentro: así se enlaza Trayectos con su hoja.
- **No funciona en la app**: imprimir la hoja de Liturgia (mejor desde el ordenador).
- La web sabe que está dentro de la app por `window.SeminariumAndroid` (y `SeminariumAndroid/N` en el *user agent*).

## Cómo está hecho

Kotlin sin Compose (WebView, `RemoteViews` para el widget, WorkManager para refrescar cada ~15 minutos).
Lo que se calcula igual que en la web (**tareas, liturgia, lavadoras**) es el código del reloj
(`reloj/app/src/main/java/.../reloj/datos/`), que esta app compila también: un solo sitio que mantener.

| Fichero | Qué es |
|---|---|
| `MainActivity.kt` | La WebView: qué se abre dentro y qué fuera, botón atrás, página «Sin conexión», lee tu nombre. |
| `Puente.kt` | `window.SeminariumAndroid` y el JavaScript que se inyecta (`navigator.share`, descargas, aviso al guardar en una hoja). |
| `Resumen.kt` | Descarga los datos, calcula lo del widget y lanza los avisos que toquen. |
| `Avisos.kt` | Canales, avisos de tarea y cumpleaños, y la alarma de la colada. |
| `Refresco.kt` | El refresco periódico (WorkManager). |
| `WidgetSeminarium.kt` | El widget. |
| `Reglas.kt` | Las reglas sin Android (horas de los avisos, textos); las prueba `ReglasTest`. |

## Compilar y publicar

La Action `.github/workflows/android.yml` pasa las pruebas y compila el APK en cada cambio de `movil/`, del código
compartido del reloj o de `tareas-datos.js`/`cumpleanos-datos.js`. Desde `main` lo publica en *Releases*, siempre en la
versión `android` (así el enlace de descarga no cambia).

**Firma**: para que cada APK se instale encima del anterior sin perder datos, todos tienen que ir firmados con la
misma llave. La llave **no está en el repositorio** (es público y la app guarda datos personales de Trayectos): vive
en el secreto `FIRMA_ANDROID` del repositorio (el `.jks` en base64; contraseña y alias `seminarium`). Sin ese secreto,
`main` no publica; en otras ramas se firma con una llave de prueba. Guarda una copia del `.jks`: si se pierde, la
siguiente versión obliga a desinstalar la app (y perder sus datos locales) para instalarla de nuevo.

Para compilar en el PC: Android Studio → abrir la carpeta `movil/` (o `gradle -p movil :app:assembleDebug`).
