"""Hoja para imprimir con el código QR de cada máquina (para pegarlo en la lavadora).

    pip install segno reportlab
    python scripts/generar_qr_lavadoras.py [salida.pdf]          # todas, dos por hoja A4
    python scripts/generar_qr_lavadoras.py --uno-por-pdf [carpeta] # un PDF por máquina (lavadora-ID.pdf)

Lee las máquinas de lavadoras-datos.js (con Node). Cada QR abre Seminarium en esa máquina:
https://nachobaru.github.io/app_seminarium/#lavadora/ID. Solo hay que reimprimir si cambia el id de una máquina.
"""
import io
import json
import subprocess
import sys
from pathlib import Path

import segno
from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.pdfgen import canvas

RAIZ = Path(__file__).resolve().parent.parent
WEB = "https://nachobaru.github.io/app_seminarium/"
GRANATE, ORO, SUAVE = HexColor("#7b1e2b"), HexColor("#b48a3c"), HexColor("#7b6f64")

datos = json.loads(subprocess.check_output(
    ["node", "-e", "process.stdout.write(JSON.stringify(require(process.argv[1])))", str(RAIZ / "lavadoras-datos.js")]))
separados = "--uno-por-pdf" in sys.argv
args = [x for x in sys.argv[1:] if x != "--uno-por-pdf"]
escudo = ImageReader(str(RAIZ / "icono-192.png"))
ancho, alto = A4
MEDIA = (ancho, alto / 2)   # media hoja A4: el tamaño de cada cartel


def cartel(c, m, arriba):
    """Dibuja el cartel de una máquina en la media hoja que empieza (por arriba) en esa altura."""
    cx = ancho / 2
    c.setStrokeColor(GRANATE); c.setLineWidth(2)
    c.roundRect(20 * mm, arriba - alto / 2 + 12 * mm, ancho - 40 * mm, alto / 2 - 24 * mm, 8 * mm)
    c.drawImage(escudo, cx - 9 * mm, arriba - 34 * mm, 18 * mm, 18 * mm, mask="auto")
    c.setFillColor(GRANATE); c.setFont("Times-Bold", 30)
    c.drawCentredString(cx, arriba - 47 * mm, m["nombre"])
    url = f"{WEB}#lavadora/{m['id']}"
    png = io.BytesIO(); segno.make(url, error="m").save(png, kind="png", scale=12, border=2, dark="#2a2420")
    png.seek(0)
    lado = 62 * mm
    c.drawImage(ImageReader(png), cx - lado / 2, arriba - 52 * mm - lado, lado, lado)
    c.setFillColor(HexColor("#2a2420")); c.setFont("Helvetica-Bold", 13)
    c.drawCentredString(cx, arriba - 122 * mm, "Escanéalo al poner la colada")
    c.setFillColor(SUAVE); c.setFont("Helvetica", 10)
    c.drawCentredString(cx, arriba - 128 * mm, "y pulsa «Ya la he sacado» al recogerla. Así todos saben cuándo queda libre.")
    c.setFillColor(ORO); c.setFont("Helvetica", 8)
    c.drawCentredString(cx, arriba - 133 * mm, "Seminarium → Lavadoras")


maquinas = datos["maquinas"]
if separados:
    carpeta = Path(args[0] if args else ".")
    carpeta.mkdir(parents=True, exist_ok=True)
    for m in maquinas:
        f = carpeta / f"lavadora-{m['id']}.pdf"
        c = canvas.Canvas(str(f), pagesize=MEDIA)
        c.setTitle(f"{m['nombre']} · código QR")
        cartel(c, m, alto / 2)
        c.showPage(); c.save()
        print(f)
    sys.exit(0)

salida = Path(args[0] if args else "lavadoras-qr.pdf")
c = canvas.Canvas(str(salida), pagesize=A4)
c.setTitle("Lavadoras · códigos QR")
for n, m in enumerate(maquinas):
    # Dos por página, cada una en media hoja (se recorta por la línea de puntos).
    cartel(c, m, alto - (n % 2) * alto / 2)
    if n % 2 == 0:
        c.setStrokeColor(SUAVE); c.setLineWidth(.5); c.setDash(2, 3)
        c.line(10 * mm, alto / 2, ancho - 10 * mm, alto / 2); c.setDash()
    if n % 2 == 1 or n == len(maquinas) - 1:
        c.showPage()
c.save()
print(f"{salida}: {len(maquinas)} máquinas")
