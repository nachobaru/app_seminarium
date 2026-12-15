# Seminarium para el reloj (Wear OS)

App pequeña para relojes Wear OS (Galaxy Watch 4 o posterior) con:

- **Mi tarea**: la tarea de la semana de quien elijas (como en Tareas de Seminarium; el domingo ya sale la siguiente),
  con quién la haces, si te toca cocina y lo que viene después.
- **Oraciones del día**: celebración, color litúrgico, Laudes, Eucaristía, cantos y Vísperas, con la hoja que ha
  publicado el encargado de liturgia (o el borrador si aún no está). Se puede pasar a otros días.
- **Lavadoras**: si están libres, quién las ha puesto y cuándo acaban. Desde el reloj también se puede poner una colada
  o marcar «Ya la he sacado». Cuando acaba **tu** colada, el reloj te avisa con una notificación (puede llegar un
  par de minutos tarde: Wear OS agrupa las alarmas para ahorrar batería). La primera vez pide permiso para notificar.
- **Mundo de la Biblia**: esquemas de las 30 preguntas (ideas y frase clave), dentro de la app, sin conexión. El texto sale de
  Seminarium Academia: si cambia, regenerar con `node reloj/scripts/generar_biblia.js ruta/a/mundo-biblia/estudio-datos.js`.
- **Tile** (pantalla rápida al deslizar desde la esfera): celebración y color de hoy, tu tarea y las lavadoras.

Lee los mismos datos que la web, así que **no hay que mantener nada aparte**: `tareas-datos.js` y `lavadoras-datos.js`
de Seminarium (con la hoja de Google de las lavadoras) y `hoy.json` + la hoja publicada de Liturgia. Sin conexión enseña lo último que descargó.

## Instalarla (una vez, desde el PC con Windows)

1. **Descarga** `seminarium-reloj.apk` de la última versión en
   <https://github.com/nachobaru/app_seminarium/releases> y las *platform-tools* de Android
   (<https://developer.android.com/tools/releases/platform-tools>); descomprímelas, por ejemplo en `C:\platform-tools`.
2. **En el reloj**: Ajustes → Información del reloj → Software → toca 5 veces «Versión de software» hasta que diga que
   el modo de desarrollador está activado. Luego Ajustes → Opciones de desarrollador → activa **Depuración ADB** y
   **Depuración por Wi-Fi**. El reloj y el PC tienen que estar en la misma wifi.
3. En **Depuración por Wi-Fi** → **Vincular nuevo dispositivo**: salen una IP:puerto y un código de 6 cifras.
   En el PC abre «Símbolo del sistema» en la carpeta de platform-tools y escribe:
   ```
   adb pair IP:PUERTO
   ```
   (pide el código). Después, con la IP:puerto que sale en la pantalla principal de «Depuración por Wi-Fi»
   (es otro puerto):
   ```
   adb connect IP:PUERTO
   adb install -r ruta\a\seminarium-reloj.apk
   ```
   Si dice **«more than one device/emulator»**, ADB ve el reloj dos veces: mira `adb devices` y elige uno con
   `adb -s IP:PUERTO install -r ruta\a\seminarium-reloj.apk`.
4. Abre **Seminarium** en el reloj y elige tu nombre. Para el tile: desliza desde la esfera hasta el final → «+» →
   Seminarium.

Para **actualizar**, repite `adb connect` y `adb install -r` con el APK nuevo: se instala encima sin perder el nombre.
Cuando acabes, puedes desactivar la depuración ADB.

## Cómo está hecho

Kotlin con Compose para Wear OS y Tiles (ProtoLayout). La Action `.github/workflows/reloj.yml` pasa las pruebas
y publica el APK en *Releases* cada vez que cambia algo en `reloj/` o `tareas.js` en `main` (en las demás ramas solo compila y prueba).

| Fichero | Qué es |
|---|---|
| `app/src/main/java/.../datos/Tareas.kt` | El mismo cálculo que `tareas.js`. La prueba `TareasTest` lo compara semana a semana con la web (necesita Node). |
| `app/src/main/java/.../datos/LectorJs.kt` | Lee `tareas-datos.js` (literal JS) y los JSON. |
| `app/src/main/java/.../datos/Lavadoras.kt` | El mismo cálculo que `lavadoras.js` (prueba `LavadorasTest`, con los casos de `scripts/probar_lavadoras.js`). |
| `app/src/main/java/.../aviso/AvisoColada.kt` | Notificación «Tu colada ha terminado». |
| `app/src/main/java/.../datos/Liturgia.kt` | La hoja de la semana como la enseña «Hoy». |
| `app/src/main/java/.../datos/Repositorio.kt` | Descargas y copia sin conexión. |
| `app/src/main/java/.../ui/` | Pantallas del reloj. |
| `app/src/main/java/.../tile/` | El tile. |
| `firma/seminarium-reloj.jks` | Firma fija para que cada versión se instale encima de la anterior. Solo sirve para esta app instalada a mano. |

Si cambia el **formato** de `tareas-datos.js` o de la hoja de Liturgia (no los datos), hay que revisar `Tareas.kt` o `Liturgia.kt`.
