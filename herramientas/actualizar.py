#!/usr/bin/env python3
"""Añade a la app el informe mensual de obra de CIMA (PDF). Lo ejecuta GitHub (.github/workflows/informe.yml)
cuando se sube un PDF a la rama «informes»; también vale en el Mac:

    python3 herramientas/actualizar.py ruta/al/informe.pdf [--resumen resumen.json]

Qué hace:
  1. Lee la página "AVANCE DE OBRA": el % de cada capítulo y el % general.
  2. Lee las páginas "SEGUIMIENTO DE LA OBRA": el comentario de cada capítulo.
  3. Extrae las fotos de obra y el render de portada a fotos/AAAA-MM/.
  4. Añade (o sustituye) ese mes en datos/avance.json, sin necesitar los PDF de meses anteriores.
  5. Comprueba que el resultado tiene sentido; si no, sale con error y no se publica nada.
El PDF no se copia a la app: así no queda publicado en la web.
Viene de actualizar.py, en la carpeta del proyecto del Mac (que necesitaba todos los PDF a la vez).
"""
import json, re, sys, unicodedata
from pathlib import Path

import fitz  # PyMuPDF

APP = Path(__file__).resolve().parent.parent      # raíz de la app publicada
DATOS_APP = APP / "datos" / "avance.json"
FOTOS_APP = APP / "fotos"

MESES = {"ENERO": 1, "FEBRERO": 2, "MARZO": 3, "ABRIL": 4, "MAYO": 5, "JUNIO": 6, "JULIO": 7,
         "AGOSTO": 8, "SEPTIEMBRE": 9, "SETIEMBRE": 9, "OCTUBRE": 10, "NOVIEMBRE": 11, "DICIEMBRE": 12}

# Los 32 capítulos del presupuesto, tal y como los escribe el informe.
CAPITULOS = [
    "MOVIMIENTO DE TIERRAS", "SANEAMIENTO", "CIMENTACION", "ESTRUCTURAS", "ALBAÑILERIA",
    "PREFABRICADOS", "AISLAMIENTO TERMICO Y ACUSTICO", "IMPERMEABILIZACIONES", "CUBIERTAS",
    "SOLADOS Y ALICATADOS", "CARPINTERIA INTERIOR", "CARPINTERIA EXTERIOR", "CERRAJERIA",
    "VIDRIERIA Y TRANSLUCIDOS", "INSTALACIONES DE CALIDAD DEL AIRE", "INSTALACIONES DE ELECTRICIDAD",
    "INSTALACIONES DE TELECOMUNICACIONES", "INSTALACIONES DE FONTANERIA", "APARATOS SANITARIOS",
    "INSTALACIONES DE CLIMATIZACION", "INSTALACIONES DE ELEVACION", "INSTALACIONES DE PCI",
    "INSTALACIONES DE EXTRACCION", "INSTALACION FOTOVOLTAICA", "PINTURAS", "URBANIZACION",
    "JARDINERIA", "VARIOS", "PISCINA", "CONTROL DE CALIDAD", "SEGURIDAD Y SALUD", "GESTION DE RESIDUOS",
]
# Apartados que salen en el seguimiento pero no tienen % propio.
EXTRA_SEGUIMIENTO = ["LOCAL COMUNIDAD Y GIMNASIO", "CERTIFICADO FINAL DE OBRA"]


def norm(s):
    """Mayúsculas sin tildes (conserva la Ñ) y espacios simples."""
    s = unicodedata.normalize("NFC", s.upper()).replace("Ñ", "\0")
    s = "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")
    return re.sub(r"\s+", " ", s.replace("\0", "Ñ")).strip()


CLAVES = {norm(c): c for c in CAPITULOS + EXTRA_SEGUIMIENTO}


def num(txt):
    return float(txt.replace(".", "").replace(",", "."))


def leer_informe(ruta):
    doc = fitz.open(ruta)
    todo = "\n".join(p.get_text() for p in doc)

    m = re.search(r"\b(ENERO|FEBRERO|MARZO|ABRIL|MAYO|JUNIO|JULIO|AGOSTO|SEPTIEMBRE|SETIEMBRE|OCTUBRE|NOVIEMBRE|DICIEMBRE)\s+(\d{4})", todo)
    if not m:
        sys.exit(f"No encuentro el mes en {ruta}")
    mes = f"{m.group(2)}-{MESES[m.group(1)]:02d}"
    etiqueta = f"{m.group(1).capitalize()} {m.group(2)}"
    n = re.search(r"Nº\s*(\d+)", todo)

    capitulos, general = {}, None
    for linea in todo.splitlines():
        mm = re.match(r"^\s*(\d{1,3},\d{1,2})%\s+(.+?)\s*$", linea)
        if not mm:
            continue
        nombre = norm(mm.group(2))
        if nombre in CLAVES and CLAVES[nombre] in CAPITULOS:
            capitulos[CLAVES[nombre]] = num(mm.group(1))
        elif "VPPL" in nombre or "PARCELA" in nombre:
            general = num(mm.group(1))
    leidos = set(capitulos)
    faltan = [c for c in CAPITULOS if c not in capitulos]
    if faltan:
        print(f"  ! Capítulos que no aparecen en el informe (se dejan en 0): {', '.join(faltan)}")
        for c in faltan:
            capitulos[c] = 0.0

    # Comentarios de "SEGUIMIENTO DE LA OBRA": cada línea de texto va al título que tiene justo encima.
    notas = {}
    for pag in doc:
        if "SEGUIMIENTO DE LA OBRA" not in pag.get_text():
            continue
        lineas = []
        for b in pag.get_text("dict")["blocks"]:
            for l in b.get("lines", []):
                t = "".join(s["text"] for s in l["spans"]).strip()
                if t:
                    lineas.append((round(l["bbox"][1]), l["bbox"][0], t))
        lineas.sort()
        actual = None
        for y, x, t in lineas:
            k = norm(t)
            if k in CLAVES:
                actual = CLAVES[k]
                continue
            if y < 120:  # cabecera de la página
                continue
            if actual:
                notas[actual] = (notas.get(actual, "") + " " + t).strip()

    fotos, portada = extraer_fotos(doc, mes)
    return {"n": int(n.group(1)) if n else None, "mes": mes, "etiqueta": etiqueta,
            "general": general, "capitulos": capitulos, "notas": notas,
            "fotos": fotos, "portada": portada, "fuente": Path(ruta).name, "_leidos": leidos}


def extraer_fotos(doc, mes):
    """Guarda en app/fotos/AAAA-MM/ las fotos de obra (páginas de FOTOGRAFIAS) y el render de la portada."""
    try:
        from PIL import Image
        import io
    except ImportError:
        print("  ! Sin Pillow: no se extraen fotos")
        return [], None
    destino = FOTOS_APP / mes
    destino.mkdir(parents=True, exist_ok=True)

    def guardar_img(xref, nombre, lado=1400):
        pix = fitz.Pixmap(doc, xref)
        if pix.n - pix.alpha >= 4:
            pix = fitz.Pixmap(fitz.csRGB, pix)
        im = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
        im.thumbnail((lado, lado))
        im.save(destino / nombre, quality=80, optimize=True)
        return f"fotos/{mes}/{nombre}"

    fotos, portada, vistos = [], None, set()
    for i, pag in enumerate(doc):
        grandes = [x for x in pag.get_images(full=True) if x[2] >= 500 and x[3] >= 300 and x[0] not in vistos]
        if i == 0 and grandes:
            x = max(grandes, key=lambda g: g[2] * g[3])
            vistos.add(x[0])
            portada = guardar_img(x[0], "portada.jpg", 1600)
        elif "FOTOGRAFIAS" in pag.get_text():
            for x in grandes:
                vistos.add(x[0])
                fotos.append(guardar_img(x[0], f"{len(fotos) + 1:02d}.jpg"))
    return fotos, portada


def comprobar(nuevo, anteriores):
    """Para antes de publicar si el informe no se ha leído bien. Devuelve la lista de problemas."""
    mal = []
    if not nuevo["n"]:
        mal.append("no encuentro el número del informe (Nº)")
    if nuevo["general"] is None:
        mal.append("no encuentro el % general de la obra")
    con_dato = sum(1 for c in CAPITULOS if c in nuevo.get("_leidos", ()))
    if con_dato < 25:
        mal.append(f"solo he leído {con_dato} de los 32 capítulos")
    previos = [r for r in anteriores if r["mes"] < nuevo["mes"]]
    if previos:
        ultimo = max(previos, key=lambda r: r["mes"])
        if nuevo["general"] is not None and ultimo["general"] is not None and nuevo["general"] + 0.01 < ultimo["general"]:
            mal.append(f"el avance general baja: {ultimo['general']} % en {ultimo['etiqueta']} y {nuevo['general']} % ahora")
        if nuevo["n"] and ultimo["n"] and nuevo["n"] <= ultimo["n"]:
            mal.append(f"el número de informe ({nuevo['n']}) no es mayor que el anterior ({ultimo['n']})")
    if not nuevo["fotos"]:
        mal.append("no he encontrado fotos de obra")
    return mal


def main():
    args = sys.argv[1:]
    resumen = None
    if "--resumen" in args:
        k = args.index("--resumen"); resumen = Path(args[k + 1]); del args[k:k + 2]
    pdfs = [Path(a).expanduser() for a in args]
    if not pdfs:
        sys.exit("Pasa la ruta del PDF: python3 herramientas/actualizar.py <informe.pdf>")
    registros = json.loads(DATOS_APP.read_text(encoding="utf-8"))["informes"] if DATOS_APP.exists() else []
    nuevos = []
    for pdf in pdfs:
        r = leer_informe(pdf)
        problemas = comprobar(r, registros)
        if problemas:
            sys.exit(f"No publico {pdf.name}:\n  - " + "\n  - ".join(problemas))
        r.pop("_leidos", None)
        registros = [x for x in registros if x["mes"] != r["mes"]] + [r]   # mismo mes: gana el nuevo
        nuevos.append(r)
    registros.sort(key=lambda x: x["mes"])
    DATOS_APP.write_text(json.dumps({"informes": registros}, ensure_ascii=False, indent=1), encoding="utf-8")
    ultimo = registros[-1]
    previo = registros[-2] if len(registros) > 1 else None
    for r in nuevos:
        activos = sum(1 for v in r["capitulos"].values() if v > 0)
        print(f"  Nº{r['n']} {r['etiqueta']}: general {r['general']} % · {activos} capítulos con avance · "
              f"{len(r['notas'])} comentarios · {len(r['fotos'])} fotos")
    if resumen:
        resumen.write_text(json.dumps({"n": ultimo["n"], "mes": ultimo["mes"], "etiqueta": ultimo["etiqueta"],
            "general": ultimo["general"], "anterior": previo["general"] if previo else None}, ensure_ascii=False), encoding="utf-8")


if __name__ == "__main__":
    main()
