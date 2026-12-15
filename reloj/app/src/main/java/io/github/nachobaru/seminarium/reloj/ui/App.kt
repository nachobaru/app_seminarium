package io.github.nachobaru.seminarium.reloj.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.foundation.lazy.ScalingLazyListScope
import androidx.wear.compose.foundation.lazy.rememberScalingLazyListState
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import androidx.wear.compose.material.CompactChip
import androidx.wear.compose.material.ListHeader
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.Picker
import androidx.wear.compose.material.rememberPickerState
import androidx.wear.compose.material.PositionIndicator
import androidx.wear.compose.material.Scaffold
import androidx.wear.compose.material.Text
import androidx.wear.compose.material.TimeText
import androidx.wear.compose.material.Vignette
import androidx.wear.compose.material.VignettePosition
import androidx.wear.compose.navigation.SwipeDismissableNavHost
import androidx.wear.compose.navigation.composable
import androidx.wear.compose.navigation.rememberSwipeDismissableNavController
import io.github.nachobaru.seminarium.reloj.aviso.AvisoColada
import io.github.nachobaru.seminarium.reloj.datos.Lavadoras
import io.github.nachobaru.seminarium.reloj.datos.Liturgia
import io.github.nachobaru.seminarium.reloj.datos.Repositorio
import io.github.nachobaru.seminarium.reloj.datos.Tareas
import io.github.nachobaru.seminarium.reloj.tile.TileSeminarium
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.text.Collator
import java.time.LocalDate
import java.util.Locale

/** Estado compartido por las pantallas. */
private class Estado {
    var yo by mutableStateOf<String?>(null)
    var tareas by mutableStateOf<Tareas?>(null)
    var tareasCopia by mutableStateOf(false)
    var cargandoTareas by mutableStateOf(true)
    val liturgia = mutableStateMapOf<LocalDate, Repositorio.SemanaLiturgia?>()   // por domingo de la semana
    var cargandoLiturgia by mutableStateOf(true)
    var lavadoras by mutableStateOf<Repositorio.EstadoLavadoras?>(null)
    var cargandoLavadoras by mutableStateOf(true)
    var lavElegida by mutableStateOf<String?>(null)    // id de la máquina que se está viendo
    var enviando by mutableStateOf(false)
    var errorEnvio by mutableStateOf(false)
    var tic by mutableIntStateOf(0)                       // para repintar la cuenta atrás
}

@Composable
fun App() {
    val contexto = LocalContext.current
    val repo = remember { Repositorio(contexto) }
    val estado = remember { Estado().also { it.yo = repo.yo } }
    val alcance = rememberCoroutineScope()
    val hoy = remember { LocalDate.now() }

    suspend fun cargarSemana(dia: LocalDate) {
        val id = Liturgia.domingoDe(dia)
        if (id !in estado.liturgia) estado.liturgia[id] = repo.liturgia(dia)
    }

    suspend fun cargarLavadoras() {
        repo.lavadoras()?.let { estado.lavadoras = it }
        estado.cargandoLavadoras = false
        AvisoColada.programar(contexto, estado.lavadoras, estado.yo)
    }
    fun mandar(accion: suspend (Lavadoras) -> Repositorio.EstadoLavadoras?) {
        val datos = estado.lavadoras?.datos ?: return
        alcance.launch {
            estado.enviando = true; estado.errorEnvio = false
            val nuevo = accion(datos)
            if (nuevo != null) {
                estado.lavadoras = nuevo
                AvisoColada.programar(contexto, nuevo, estado.yo)
                TileSeminarium.actualizar(contexto)
            } else estado.errorEnvio = true
            estado.enviando = false
        }
    }

    LaunchedEffect(Unit) {
        launch { cargarLavadoras() }
        launch {
            while (true) { delay(20_000); estado.tic++; if (estado.tic % 3 == 0) cargarLavadoras() }
        }
        launch {
            val (t, copia) = repo.tareas()
            estado.tareas = t; estado.tareasCopia = copia; estado.cargandoTareas = false
        }
        cargarSemana(hoy)
        estado.cargandoLiturgia = false
        TileSeminarium.actualizar(contexto)
    }

    val nav = rememberSwipeDismissableNavController()
    SwipeDismissableNavHost(navController = nav, startDestination = "inicio") {
        composable("inicio") {
            Inicio(estado, hoy,
                tarea = { nav.navigate(if (estado.yo == null) "nombre" else "tarea") },
                oraciones = { nav.navigate("oraciones") },
                lavadoras = { nav.navigate("lavadoras") },
                biblia = { nav.navigate("biblia/lista") },
                nombre = { nav.navigate("nombre") })
        }
        composable("lavadoras") {
            LaunchedEffect(Unit) { cargarLavadoras() }
            ListaLavadoras(estado) { id -> estado.lavElegida = id; estado.errorEnvio = false; nav.navigate("lavadora") }
        }
        composable("lavadora") {
            UnaLavadora(estado,
                poner = { if (estado.yo == null) nav.navigate("nombre") else nav.navigate("duracion") },
                sacar = { m -> mandar { repo.sacar(it, m) } })
        }
        composable("duracion") {
            ElegirDuracion(estado, repo.ultimaDuracion) { min ->
                val m = estado.lavElegida ?: return@ElegirDuracion
                repo.ultimaDuracion = min
                mandar { repo.poner(it, m, Lavadoras.Programa("", min)) }
                nav.popBackStack()
            }
        }
        composable("biblia/lista") { BibliaLista(repo, nav) }
        composable("biblia/leer") { BibliaLeer(repo, nav) }
        composable("tarea") { MiTarea(estado, hoy) }
        composable("oraciones") {
            Oraciones(estado, hoy) { dia -> alcance.launch { cargarSemana(dia) } }
        }
        composable("nombre") {
            ElegirNombre(estado) { n ->
                repo.yo = n; estado.yo = n
                TileSeminarium.actualizar(contexto)
                AvisoColada.programar(contexto, estado.lavadoras, n)
                nav.popBackStack()
                if (nav.currentDestination?.route == "inicio") nav.navigate("tarea")
            }
        }
    }
}

/** Lista con desplazamiento curvo, hora arriba e indicador de posición (se mueve con el bisel). */
@Composable
internal fun Pantalla(contenido: ScalingLazyListScope.() -> Unit) {
    val lista = rememberScalingLazyListState()
    Scaffold(
        timeText = { TimeText() },
        vignette = { Vignette(vignettePosition = VignettePosition.TopAndBottom) },
        positionIndicator = { PositionIndicator(scalingLazyListState = lista) },
    ) {
        ScalingLazyColumn(
            modifier = Modifier.fillMaxWidth(),
            state = lista,
            verticalArrangement = Arrangement.spacedBy(4.dp),
            content = contenido,
        )
    }
}

internal val coloresChip @Composable get() = ChipDefaults.chipColors(
    backgroundColor = Paleta.granate, contentColor = Color.White, secondaryContentColor = Paleta.oroClaro,
)

@Composable
internal fun Titulo(texto: String) = Text(
    texto, color = Paleta.oroClaro, fontFamily = FontFamily.Serif, fontWeight = FontWeight.SemiBold,
    fontSize = 20.sp, textAlign = TextAlign.Center,
)

@Composable
internal fun Nota(texto: String, color: Color = Paleta.suave) = Text(
    texto, color = color, style = MaterialTheme.typography.caption2, textAlign = TextAlign.Center,
    modifier = Modifier.fillMaxWidth().padding(horizontal = 12.dp),
)

@Composable
private fun Inicio(estado: Estado, hoy: LocalDate, tarea: () -> Unit, oraciones: () -> Unit, lavadoras: () -> Unit, biblia: () -> Unit, nombre: () -> Unit) {
    val dia = estado.liturgia[Liturgia.domingoDe(hoy)]?.hoja?.dias?.firstOrNull { it.fecha == hoy }
    Pantalla {
        item { ListHeader { Titulo("Seminarium") } }
        item { Nota(Fechas.largoMayuscula(hoy) + (estado.yo?.let { "\n¡Hola, $it!" } ?: "")) }
        item {
            Chip(
                modifier = Modifier.fillMaxWidth(), colors = coloresChip, onClick = tarea,
                label = { Text("Mi tarea") },
                secondaryLabel = { Text(resumenTarea(estado, hoy), maxLines = 2) },
            )
        }
        item {
            Chip(
                modifier = Modifier.fillMaxWidth(), colors = coloresChip, onClick = oraciones,
                label = { Text("Oraciones del día") },
                secondaryLabel = {
                    Text(
                        when {
                            dia != null -> dia.celebracion
                            estado.cargandoLiturgia -> "Cargando…"
                            else -> "Ver la hoja de la semana"
                        }, maxLines = 2,
                    )
                },
                icon = dia?.let { { Punto(Paleta.liturgico(it.color)) } },
            )
        }
        if (estado.lavadoras != null) item {
            Chip(
                modifier = Modifier.fillMaxWidth(), colors = coloresChip, onClick = lavadoras,
                label = { Text("Lavadoras") },
                secondaryLabel = { Text(resumenLavadoras(estado), maxLines = 2) },
            )
        }
        item {
            Chip(
                modifier = Modifier.fillMaxWidth(), colors = coloresChip, onClick = biblia,
                label = { Text("Mundo de la Biblia") },
                secondaryLabel = { Text("Esquemas de las 30 preguntas", maxLines = 2) },
            )
        }
        if (estado.yo != null) item {
            CompactChip(onClick = nombre, label = { Text("No soy ${estado.yo}") },
                colors = ChipDefaults.secondaryChipColors())
        }
    }
}

private fun resumenTarea(estado: Estado, hoy: LocalDate): String {
    val yo = estado.yo ?: return "Elige tu nombre"
    val t = estado.tareas ?: return if (estado.cargandoTareas) "Cargando…" else "Sin conexión"
    var s = t.semana(Tareas.lunesPorDefecto(hoy))
    if (s.pausa != null) s = t.semana(s.vuelta!!)
    return t.de(s, yo)?.tarea ?: "No estás en la lista"
}

@Composable
private fun Punto(color: Color) = Box(Modifier.size(14.dp).background(color, CircleShape))

private fun conQuien(m: Tareas.MiTarea) = if (m.con.isEmpty()) "tú solo" else "con " + m.con.joinToString(" y ")

@Composable
private fun MiTarea(estado: Estado, hoy: LocalDate) {
    val t = estado.tareas
    val yo = estado.yo ?: ""
    Pantalla {
        item { ListHeader { Titulo("Tu tarea") } }
        if (t == null) {
            item { Nota(if (estado.cargandoTareas) "Cargando…" else "No se han podido descargar las tareas. Comprueba la conexión del reloj.") }
            return@Pantalla
        }
        val domingo = hoy.dayOfWeek == java.time.DayOfWeek.SUNDAY
        var s = t.semana(Tareas.lunesPorDefecto(hoy))
        if (s.pausa != null) {
            val p = s.pausa!!
            item { Nota("${p.nombre.ifBlank { "Vacaciones" }}: esta semana no hay tareas. Se retoma el ${Fechas.largo(s.vuelta!!)}.", Paleta.oroClaro) }
            s = t.semana(s.vuelta!!)
        }
        val m = t.de(s, yo)
        item {
            Nota(
                (if (s.lunes != Tareas.lunesPorDefecto(hoy)) "A la vuelta" else if (domingo) "La semana que viene" else "Semana ${s.ciclo}") +
                    " · ${Fechas.corto(s.lunes)} – ${Fechas.corto(s.domingo)}",
            )
        }
        if (m == null) {
            item { Nota("«$yo» no está en la lista de tareas.") }
        } else {
            item {
                Text(m.tarea, color = Paleta.oroClaro, fontFamily = FontFamily.Serif, fontWeight = FontWeight.SemiBold,
                    fontSize = 22.sp, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 8.dp))
            }
            item { Nota(conQuien(m), Paleta.tinta) }
            if (m.cocina) item { Nota("También te toca cocina (grupo ${s.cocina?.grupo})", Paleta.granateClaro) }
        }
        // La semana siguiente, para ir viendo lo que viene.
        val sig = t.semana(t.siguienteActiva(s.lunes))
        t.de(sig, yo)?.let { n ->
            item { ListHeader { Text("Después · desde el ${Fechas.corto(sig.lunes)}", color = Paleta.oro) } }
            item { Nota(n.tarea + (if (n.cocina) " · cocina" else ""), Paleta.tinta) }
        }
        if (estado.tareasCopia) item { Nota("Sin conexión: datos de la última vez.") }
    }
}

@Composable
private fun Oraciones(estado: Estado, hoy: LocalDate, cargar: (LocalDate) -> Unit) {
    var desfase by remember { mutableIntStateOf(0) }
    val dia = hoy.plusDays(desfase.toLong())
    val idSemana = Liturgia.domingoDe(dia)
    LaunchedEffect(idSemana) { cargar(dia) }
    val semana = estado.liturgia[idSemana]
    val d = semana?.hoja?.dias?.firstOrNull { it.fecha == dia }
    Pantalla {
        item { ListHeader { Titulo(if (desfase == 0) "Hoy" else if (desfase == 1) "Mañana" else if (desfase == -1) "Ayer" else Fechas.corto(dia)) } }
        item { Nota(Fechas.largoMayuscula(dia)) }
        when {
            idSemana !in estado.liturgia -> item { Nota("Cargando…") }
            semana == null -> item { Nota("No hay hoja para esta semana (o el reloj no tiene conexión).") }
            d == null -> item { Nota("Los domingos no vienen en la hoja semanal.") }
            else -> {
                item {
                    Text(d.celebracion, color = Paleta.oroClaro, fontFamily = FontFamily.Serif, fontWeight = FontWeight.SemiBold,
                        fontSize = 17.sp, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp))
                }
                item {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.Center,
                        modifier = Modifier.fillMaxWidth()) {
                        Punto(Paleta.liturgico(d.color))
                        Text("  ${d.color.ifBlank { "—" }}", color = Paleta.tinta, style = MaterialTheme.typography.caption1)
                    }
                }
                val h = semana.hoja
                if (h.tiempo.isNotBlank()) item {
                    Nota((if (h.tiempo == "Ordinario") "Tiempo ordinario" else "Tiempo de ${h.tiempo}") +
                        (if (h.salterio.isNotBlank()) " · Salterio ${h.salterio}" else ""))
                }
                for (b in d.bloques) {
                    item { ListHeader { Text(b.titulo, color = Paleta.oro, fontFamily = FontFamily.Serif, fontSize = 16.sp) } }
                    for (f in b.filas) item {
                        Column(Modifier.fillMaxWidth().padding(horizontal = 14.dp)) {
                            Text(f.etiqueta, color = Paleta.suave, style = MaterialTheme.typography.caption2)
                            Text(f.valor, color = Paleta.tinta, style = MaterialTheme.typography.body2)
                        }
                    }
                }
                item {
                    Nota(when (semana.origen) {
                        Repositorio.Origen.PUBLICADA -> "Hoja publicada por el encargado de liturgia."
                        Repositorio.Origen.REVISADA -> "Hoja revisada de la semana."
                        Repositorio.Origen.BORRADOR -> "Borrador: aún no está publicada; los cantos pueden cambiar."
                    } + if (semana.sinConexion) " Sin conexión: última copia guardada." else "")
                }
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.padding(top = 6.dp)) {
                CompactChip(onClick = { desfase-- }, label = { Text("‹ Antes") }, colors = ChipDefaults.secondaryChipColors())
                CompactChip(onClick = { desfase++ }, label = { Text("Después ›") }, colors = coloresChip)
            }
        }
    }
}

@Composable
private fun ElegirNombre(estado: Estado, elegir: (String) -> Unit) {
    val personas = estado.tareas?.personas?.sortedWith(Collator.getInstance(Locale("es")))
    Pantalla {
        item { ListHeader { Titulo("¿Quién eres?") } }
        if (personas == null) item { Nota(if (estado.cargandoTareas) "Cargando…" else "Sin conexión: no se puede cargar la lista.") }
        else for (p in personas) item {
            Chip(
                modifier = Modifier.fillMaxWidth(), onClick = { elegir(p) }, label = { Text(p) },
                colors = if (p == estado.yo) coloresChip else ChipDefaults.secondaryChipColors(),
            )
        }
    }
}

/* ---------- lavadoras ---------- */

private val HORA = java.time.format.DateTimeFormatter.ofPattern("HH:mm")
/** Hora del servidor pasada a la hora del reloj, en su zona. */
private fun hora(estado: Estado, fin: java.time.Instant) =
    fin.minusMillis(estado.lavadoras?.desfaseMs ?: 0).atZone(java.time.ZoneId.systemDefault()).format(HORA)

private fun quien(estado: Estado, e: Lavadoras.Estado) = if (e.quien == estado.yo) "tuya" else e.quien

private fun lineaLavadora(estado: Estado, e: Lavadoras.Estado): String = when (e.estado) {
    Lavadoras.Est.LIBRE -> "Libre"
    Lavadoras.Est.EN_MARCHA -> "Acaba ${hora(estado, e.fin!!)} · ${quien(estado, e)}"
    Lavadoras.Est.TERMINADA -> "Terminada · ${quien(estado, e)}"
    Lavadoras.Est.ROPA_DENTRO -> "Ropa dentro · ${quien(estado, e)}"
}

private fun resumenLavadoras(estado: Estado): String {
    @Suppress("UNUSED_VARIABLE") val t = estado.tic
    val l = estado.lavadoras ?: return "Cargando…"
    val todas = l.todas() ?: return if (l.datos.scriptUrl.isBlank()) "Aún sin montar" else "Sin conexión"
    val mia = todas.firstOrNull { it.estado != Lavadoras.Est.LIBRE && it.quien == estado.yo }
    if (mia != null) return if (mia.estado == Lavadoras.Est.EN_MARCHA) "La tuya acaba a las ${hora(estado, mia.fin!!)}" else "Tu colada ha terminado"
    val libres = todas.count { it.estado == Lavadoras.Est.LIBRE }
    return when {
        libres == todas.size -> if (libres == 1) "Libre" else "Todas libres"
        libres == 0 -> "Ninguna libre"
        else -> "$libres libre" + (if (libres > 1) "s" else "") + " de ${todas.size}"
    }
}

private fun colorEstado(e: Lavadoras.Est) = when (e) {
    Lavadoras.Est.LIBRE -> Color(0xFF4F9A62)
    Lavadoras.Est.EN_MARCHA -> Paleta.granateClaro
    Lavadoras.Est.TERMINADA -> Paleta.oro
    Lavadoras.Est.ROPA_DENTRO -> Color(0xFFE0662F)
}

@Composable
private fun ListaLavadoras(estado: Estado, abrir: (String) -> Unit) {
    @Suppress("UNUSED_VARIABLE") val t = estado.tic
    val l = estado.lavadoras
    val todas = l?.todas()
    Pantalla {
        item { ListHeader { Titulo("Lavadoras") } }
        when {
            l == null -> item { Nota(if (estado.cargandoLavadoras) "Cargando…" else "No se han podido descargar. Comprueba la conexión del reloj.") }
            l.datos.scriptUrl.isBlank() -> item { Nota("Falta montar la hoja de Google de las lavadoras.") }
            todas == null -> item { Nota("Sin conexión.") }
            else -> {
                for (e in todas) item {
                    Chip(
                        modifier = Modifier.fillMaxWidth(), onClick = { abrir(e.maquina.id) },
                        colors = ChipDefaults.secondaryChipColors(),
                        label = { Text(e.maquina.nombre) },
                        secondaryLabel = { Text(lineaLavadora(estado, e), color = colorEstado(e.estado), maxLines = 2) },
                        icon = { Punto(colorEstado(e.estado)) },
                    )
                }
                if (l.sinConexion) item { Nota("Sin conexión: es lo último que se vio.") }
            }
        }
    }
}

@Composable
private fun UnaLavadora(estado: Estado, poner: () -> Unit, sacar: (String) -> Unit) {
    @Suppress("UNUSED_VARIABLE") val t = estado.tic
    val e = estado.lavadoras?.todas()?.firstOrNull { it.maquina.id == estado.lavElegida }
    Pantalla {
        if (e == null) { item { Nota("Sin datos.") }; return@Pantalla }
        item { ListHeader { Titulo(e.maquina.nombre) } }
        item {
            Text(e.estado.texto, color = colorEstado(e.estado), fontFamily = FontFamily.Serif, fontWeight = FontWeight.SemiBold,
                fontSize = 20.sp, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth())
        }
        when (e.estado) {
            Lavadoras.Est.LIBRE -> {}
            Lavadoras.Est.EN_MARCHA -> item {
                Nota("Acaba a las ${hora(estado, e.fin!!)} (quedan ${Lavadoras.duracion(e.faltan)})\n" +
                    (if (e.quien == estado.yo) "Es la tuya" else "La ha puesto ${e.quien}") +
                    (if (e.programa.isNotBlank()) " · ${e.programa}" else ""), Paleta.tinta)
            }
            else -> item {
                Nota((if (e.quien == estado.yo) "Es tu ropa" else "Ropa de ${e.quien}") +
                    " · acabó a las ${hora(estado, e.fin!!)}", Paleta.tinta)
            }
        }
        if (estado.enviando) item { Nota("Guardando…", Paleta.oroClaro) }
        if (estado.errorEnvio) item { Nota("No se ha podido guardar. Comprueba la conexión.", Paleta.granateClaro) }
        // En marcha, solo quien la ha puesto puede decir que ya ha acabado o corregirla.
        if (e.estado == Lavadoras.Est.EN_MARCHA && e.quien != estado.yo) {
            item { Nota("Solo ${e.quien} puede marcarla como acabada o corregirla.") }
            return@Pantalla
        }
        if (e.estado != Lavadoras.Est.LIBRE) item {
            Chip(
                modifier = Modifier.fillMaxWidth(), colors = coloresChip, enabled = !estado.enviando,
                onClick = { sacar(e.maquina.id) },
                label = { Text(if (e.estado == Lavadoras.Est.EN_MARCHA) "Ya ha acabado" else "Ya la he sacado") },
            )
        }
        if (estado.yo == null) item { Nota("Primero elige tu nombre.") }
        item {
            Chip(
                modifier = Modifier.fillMaxWidth(), enabled = !estado.enviando, onClick = poner,
                colors = if (e.estado == Lavadoras.Est.EN_MARCHA) ChipDefaults.secondaryChipColors() else coloresChip,
                label = { Text(if (e.estado == Lavadoras.Est.EN_MARCHA) "Corregir" else "Poner colada") },
                secondaryLabel = { Text("Elegir cuánto dura") },
            )
        }
    }
}

/** Dos ruedas, horas y minutos (de uno en uno), como un despertador. */
@Composable
private fun ElegirDuracion(estado: Estado, inicial: Int, elegir: (Int) -> Unit) {
    val horas = rememberPickerState(initialNumberOfOptions = 6, initiallySelectedOption = (inicial / 60).coerceIn(0, 5))
    val minutos = rememberPickerState(initialNumberOfOptions = 60, initiallySelectedOption = inicial % 60)
    @Suppress("UNUSED_VARIABLE") val t = estado.tic
    val total = horas.selectedOption * 60 + minutos.selectedOption
    Scaffold(timeText = { TimeText() }) {
        Column(
            modifier = Modifier.fillMaxSize().padding(top = 26.dp, bottom = 10.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.SpaceBetween,
        ) {
            Text("¿Cuánto dura?", color = Paleta.oro, style = MaterialTheme.typography.caption1)
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.height(100.dp)) {
                Picker(state = horas, contentDescription = "Horas", modifier = Modifier.width(52.dp).fillMaxHeight()) {
                    Text("$it", fontFamily = FontFamily.Serif, fontSize = 30.sp, color = Paleta.oroClaro)
                }
                Text("h", color = Paleta.suave, modifier = Modifier.padding(end = 8.dp))
                Picker(state = minutos, contentDescription = "Minutos", modifier = Modifier.width(60.dp).fillMaxHeight()) {
                    Text("%02d".format(it), fontFamily = FontFamily.Serif, fontSize = 30.sp, color = Paleta.oroClaro)
                }
                Text("min", color = Paleta.suave)
            }
            Text(
                if (total > 0 && estado.lavadoras != null) "Acaba a las " + hora(estado, estado.lavadoras!!.ahora().plusSeconds(total * 60L)) else "Elige la duración",
                color = Paleta.tinta, style = MaterialTheme.typography.caption2,
            )
            CompactChip(
                onClick = { if (total > 0) elegir(total) }, enabled = total > 0 && !estado.enviando,
                label = { Text("Empezar") }, colors = coloresChip,
            )
        }
    }
}
