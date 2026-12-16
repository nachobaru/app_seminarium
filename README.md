# Seminarium

App instalable (PWA) que reúne las apps de la comunidad del Seminario Metropolitano de Oviedo:
<https://nachobaru.github.io/app_seminarium/>

- **Tres pestañas** en una barra fija abajo: **Hoy** (la portada: liturgia del día, tu tarea, calendario y lavadoras),
  **Apps** (`#apps`), con un acceso por módulo: **Liturgia** (antes *Ordo*, repo `app_semiliturgy`), **Trayectos**
  (antes *Semi Trips*, repo `app_seminarytrips`), Tareas, Calendario y Lavadoras; y **Ajustes** (`#ajustes`), donde
  cada uno puede ocultar las apps que no use (desaparecen de «Apps» y su tarjeta de «Hoy») y elegir el color.
- **Color**: Granate (el de siempre), Azul o Verde (sobrios, como el granate), siempre con el dorado. Se guarda en cada dispositivo
  (`seminarium.paleta`, atributo `data-paleta` en `<html>`) y lo siguen también Liturgia, Trayectos y la Academia
  (no ISET Academy, que va en su azul). Los colores están al final de `estilo.css`.
- **Tareas**: los encargos de la semana y la cocina. Cada uno elige su nombre una vez (se guarda en el
  móvil) y ve su tarea en la portada; el domingo ya sale la de la semana siguiente.
- **Ausencias** (dentro de Tareas): quien falta pulsa «Falto» (él u otro por él) y elige los días. El **auxiliar** de la
  semana (la tarea «Auxiliar y cine») ve en Tareas, en «Hoy» y en la portada «Cubres a X: su tarea», con los días.
  Se guarda en una hoja de Google, así que lo ve cualquiera, con el navegador o con la app. Sin avisos al móvil.
- **Calendario**: el calendario del ISET por meses (lectivo, festivos y vacaciones, exámenes, ejercicios) con sus
  avisos, y una sección de **Cumpleaños** de la comunidad que cada uno puede añadir a su calendario
  (Google Calendar, iPhone, Outlook) con la suscripción `cumpleanos.ics`. Lo de cada día sale también en la portada y en «Hoy».
- **Reloj** (`reloj/`): app para relojes Wear OS con tu tarea, las oraciones del día y un tile. Ver `reloj/README.md`.
- **Android** (`movil/`): la web dentro de una app, con widget y avisos (tarea, cumpleaños, colada). Guía para instalarla: `android.html`. Ver `movil/README.md`.
- **Lavadoras**: quién ha puesto cada lavadora y a qué hora acaba, igual para todos al momento.
  Se apunta uno poniendo cuánto dura, en horas y minutos (el nombre es el elegido en Tareas), y pulsa «Ya la he sacado» al recoger; si nadie lo
  pulsa, a los 15 minutos de acabar sale «Ropa dentro». Cada máquina lleva pegado un QR que abre directamente su
  ficha (`#lavadora/ID`). El resumen sale en la portada, en «Hoy» y en el reloj (que además avisa cuando acaba tu colada).
- **Horas**: la Liturgia de las Horas (Oficio de lectura, Laudes, Tercia, Sexta, Nona, Vísperas y Completas) y las
  lecturas de la misa de cada día, con día anterior/siguiente, índice por partes y tamaño de letra. Los textos y el
  calendario salen de la librería abierta [Breviarium](https://github.com/Breviarium-app/breviarium--core) y **no se copian
  al repositorio**: `horas.js` los carga de jsDelivr (versión fija en `FUENTE`) y el service worker los guarda en la caché
  `breviarium-1` para usarlos sin conexión después de la primera vez. Los textos en español son de la Liturgia de las Horas (CEE).
- **Hoy**: la liturgia del día (celebración, color, Laudes, Eucaristía, cantos y Vísperas) con la hoja que ha
  **publicado** el encargado de liturgia desde Liturgia → «Publicar». Si esa semana aún no está publicada,
  muestra el borrador calculado y lo avisa. Sin conexión, enseña lo último que se vio.

## Cómo está hecho

HTML, CSS y JavaScript sin dependencias ni compilación. GitHub Pages publica la rama `main` tal cual
(*Settings → Pages → Deploy from a branch → main / root*).

| Fichero | Qué es |
|---|---|
| `modulos.js` | Lista de módulos (tarjetas). Para añadir uno nuevo, p. ej. Tareas, se añade aquí. |
| `tareas-datos.js` | **Datos de las tareas**: personas, tareas, grupos de cocina, vacaciones y permutas. Lo que se edita. |
| `tareas.js` | Cálculo de la rotación (se prueba con `node scripts/probar_tareas.js`) |
| `ausencias-datos.js` | URL del script de ausencias y qué tarea es la del auxiliar. Lo que se edita. |
| `ausencias.js` | Quién falta y a quién cubre el auxiliar (se prueba con `node scripts/probar_ausencias.js`) |
| `scripts/ausencias-script.gs` | Script de la hoja de Google donde se apuntan las ausencias. Cómo montarlo: al principio del fichero. |
| `calendario-datos.js` | **Datos del calendario del ISET**: cuatrimestres y eventos (con su color). Lo que se edita. |
| `cumpleanos-datos.js` | **Cumpleaños**: solo nombre de pila (la web es pública). Tras editarlo: `node scripts/generar_ics.js` |
| `calendario.js` | Cálculo del calendario y del `.ics` (se prueba con `node scripts/probar_calendario.js`) |
| `cumpleanos.ics` | Calendario de cumpleaños para suscribirse; lo genera `scripts/generar_ics.js` |
| `lavadoras-datos.js` | **Máquinas** y la URL del script (la duración de cada colada la pone quien la pone). Lo que se edita. |
| `lavadoras.js` | Estado de cada máquina (se prueba con `node scripts/probar_lavadoras.js`) |
| `scripts/lavadoras-script.gs` | Script de la hoja de Google donde se apunta quién ha puesto cada máquina. Cómo montarlo: al principio del fichero. |
| `scripts/generar_qr_lavadoras.py` | Hoja con los QR de cada máquina para imprimir (`pip install segno reportlab`) |
| `app.js` | Pestañas «Hoy», «Apps» y «Ajustes», hoja del día, Lavadoras e instalación |
| `sw.js` | Funcionamiento sin conexión, solo dentro de `/app_seminarium/`. Al cambiar ficheros, sube `VERSION`. |
| `icono-*.png` | Escudo oficial del Seminario; se generan con `node scripts/generar_iconos.js` desde `scripts/escudo-seminario.png` |

De dónde salen los datos de «Hoy»: `../app_semiliturgy/hoy.json` (lo genera la Action de Liturgia) y, si en él
viene `publicacion_url`, la hoja publicada en la hoja de Google (`?semana=AAAA-MM-DD`).

## Reglas

- Todas las apps viven en el mismo sitio (`nachobaru.github.io`) y por eso comparten el almacenamiento del
  navegador. **No cambiar las direcciones de las apps ni sus claves de `localStorage`**
  (`kilometraje.*` de Trayectos, `semiliturgy:*` de Liturgia): se perderían los datos guardados.
- Seminarium solo usa claves `seminarium.v1.*`.

## Liturgia y Trayectos dentro de la app instalada

El `scope` del manifest es `/` (todo `nachobaru.github.io`), no `./`. Así, al abrir Liturgia
(`/app_semiliturgy/`) o Trayectos (`/app_seminarytrips/`) desde Seminarium instalada, se quedan
dentro de la misma ventana, sin la barra de dirección que el móvil pone al salir del ámbito de la app.
El `id` fijo (`./`) mantiene la identidad de la app ya instalada. El service worker sigue limitado a
`/app_seminarium/`; Liturgia y Trayectos no cambian de dirección ni de datos.
En iPhone, el cambio de ámbito solo se aplica al volver a añadir la app a la pantalla de inicio;
en Android, Chrome actualiza la app instalada sola (puede tardar uno o dos días tras abrirla).
