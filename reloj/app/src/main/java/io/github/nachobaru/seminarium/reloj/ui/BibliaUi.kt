package io.github.nachobaru.seminarium.reloj.ui

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.navigation.NavHostController
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import androidx.wear.compose.material.CompactChip
import androidx.wear.compose.material.ListHeader
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.Text
import io.github.nachobaru.seminarium.reloj.datos.Biblia
import io.github.nachobaru.seminarium.reloj.datos.Repositorio

/** La pregunta que se está leyendo (se guarda aquí porque las pantallas del reloj no llevan argumentos). */
private var preguntaElegida = 1

@Composable
internal fun BibliaLista(repo: Repositorio, nav: NavHostController) {
    val biblia = remember { repo.biblia() }
    Pantalla {
        item { ListHeader { Titulo("Mundo de la Biblia") } }
        item { Nota("Esquemas de las 30 preguntas", Paleta.suave) }
        var tema = ""
        for (p in biblia.preguntas) {
            if (p.tema != tema) { tema = p.tema; item { Nota(tema, Paleta.oro) } }
            item {
                Chip(
                    modifier = Modifier.fillMaxWidth(), colors = ChipDefaults.secondaryChipColors(),
                    onClick = { preguntaElegida = p.n; nav.navigate("biblia/leer") },
                    label = { Text("P${p.n}", color = Paleta.oroClaro) },
                    secondaryLabel = { Text(p.titulo, maxLines = 3, color = Paleta.tinta) },
                )
            }
        }
    }
}

@Composable
internal fun BibliaLeer(repo: Repositorio, nav: NavHostController) {
    val biblia = remember { repo.biblia() }
    var n by remember { mutableIntStateOf(preguntaElegida) }
    val p = biblia.preguntas.first { it.n == n }
    Pantalla {
        item { ListHeader { Titulo("Pregunta ${p.n}") } }
        item {
            Text(p.titulo, color = Paleta.oroClaro, fontFamily = FontFamily.Serif, fontWeight = FontWeight.SemiBold,
                fontSize = 15.sp, textAlign = TextAlign.Center, modifier = Modifier.fillMaxWidth().padding(horizontal = 10.dp))
        }
        item { Nota(p.tema + if (p.breve) " · breve" else " · desarrollo") }
        for (i in p.ideas) {
            item {
                Text(
                    if (i.etiqueta.isNotBlank()) "${i.etiqueta}: ${i.texto}" else i.texto,
                    color = Paleta.tinta, style = MaterialTheme.typography.body2,
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp),
                )
            }
            for (s in i.puntos) item {
                Text("• $s", color = Paleta.suave, style = MaterialTheme.typography.caption1,
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 18.dp))
            }
        }
        if (p.conTabla) item { Nota("La tabla de esta pregunta está en Academia (web).") }
        if (p.clave.isNotBlank()) {
            item { ListHeader { Text("Frase clave", color = Paleta.oro, fontFamily = FontFamily.Serif, fontSize = 16.sp) } }
            item {
                Text(p.clave, color = Paleta.oroClaro, style = MaterialTheme.typography.body2, textAlign = TextAlign.Center,
                    modifier = Modifier.fillMaxWidth().padding(horizontal = 14.dp))
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp), modifier = Modifier.padding(top = 6.dp)) {
                CompactChip(onClick = { if (n > 1) n-- }, enabled = n > 1, label = { Text("‹ Antes") }, colors = ChipDefaults.secondaryChipColors())
                CompactChip(onClick = { if (n < biblia.preguntas.size) n++ }, enabled = n < biblia.preguntas.size, label = { Text("Siguiente ›") }, colors = coloresChip)
            }
        }
    }
}
