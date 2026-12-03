from __future__ import annotations

import re
import io
from datetime import datetime, timedelta, timezone

import qrcode
from reportlab.graphics.shapes import Drawing, Line, Rect, String
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import mm
from reportlab.lib.utils import ImageReader
from reportlab.platypus import (BaseDocTemplate, Frame, Image, KeepTogether, PageTemplate,
                                Paragraph, Spacer, Table, TableStyle)

from app.core.catalogos import ETIQUETAS

AZUL = colors.HexColor("#1F3A5F")
GRIS = colors.HexColor("#5B6573")
GRIS_CLARO = colors.HexColor("#EEF1F5")
LINEA = colors.HexColor("#D5DBE3")
ROJO = colors.HexColor("#C0504D")
VERDE = colors.HexColor("#3E8E5A")
AMBAR = colors.HexColor("#D9A21B")
COLOR_NIVEL = {"Bajo": VERDE, "Medio": AMBAR, "Alto": ROJO}
COLOR_NIVEL_FORMAL = {"Bajo": ROJO, "Medio": AMBAR, "Alto": VERDE}  # alto = bueno

ANCHO = A4[0] - 30 * mm

ss = getSampleStyleSheet()
H1 = ParagraphStyle("h1", parent=ss["Heading1"], fontName="Helvetica-Bold", fontSize=15, textColor=AZUL, spaceAfter=4)
H2 = ParagraphStyle("h2", parent=ss["Heading2"], fontName="Helvetica-Bold", fontSize=11.5, textColor=AZUL,
                    spaceBefore=10, spaceAfter=5)
TXT = ParagraphStyle("txt", parent=ss["BodyText"], fontName="Helvetica", fontSize=9, leading=12.5, textColor=colors.HexColor("#1B1F24"))
PEQ = ParagraphStyle("peq", parent=TXT, fontSize=8, leading=10.5, textColor=GRIS)
CELDA_K = ParagraphStyle("ck", parent=TXT, fontSize=8, leading=10, textColor=GRIS)
CELDA_V = ParagraphStyle("cv", parent=TXT, fontSize=9.5, leading=12, fontName="Helvetica-Bold")
CLASE = ParagraphStyle("clase", parent=TXT, fontName="Helvetica-Bold", fontSize=20, leading=24, textColor=AZUL)

NOMBRES = {
    "sexo": "Sexo", "edad": "Edad", "estado_civil": "Estado civil", "nacionalidad": "Nacionalidad",
    "nivel_educ_venezuela": "Nivel educativo en su país de origen", "nivel_educ_peru": "Nivel educativo en Perú",
    "obtuvo_titulo": "Obtuvo título", "homologo_titulo_peru": "Homologó título en Perú",
    "tipo_permiso_migratorio": "Permiso migratorio", "tiempo_residencia_anios": "Tiempo de residencia",
    "anios_escolaridad_venezuela": "Años de estudio en su país de origen",
    "anios_escolaridad_peru": "Años de estudio en Perú", "brecha_educativa_anios": "Brecha educativa",
}
ORDEN = list(NOMBRES)


def _num(v) -> str:
    f = float(v)
    return str(int(f)) if f == int(f) else f"{f:.1f}".rstrip("0").rstrip(".")


def _valor_legible(campo: str, v) -> str:
    if v is None:
        return "—"
    if campo in ETIQUETAS:
        return ETIQUETAS[campo].get(str(v), str(v))
    if campo == "edad":
        return f"{_num(v)} años"
    if campo == "tiempo_residencia_anios":
        return f"{_num(v)} año(s)"
    if campo.startswith("anios_") or campo.startswith("brecha"):
        return f"{_num(v)} año(s)"
    return str(v)


def _p(t, st=TXT):
    return Paragraph(t, st)


def _esc(t: str) -> str:
    return str(t).replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def medidor(nivel: str, paleta: dict, ancho: float = 75 * mm) -> Drawing:
    """Barra de 3 tramos (Bajo/Medio/Alto) con el nivel actual resaltado."""
    d = Drawing(ancho, 22)
    seg = ancho / 3
    for i, n in enumerate(("Bajo", "Medio", "Alto")):
        activo = n == nivel
        col = paleta[n]
        d.add(Rect(i * seg + 1, 8, seg - 2, 10, fillColor=col if activo else GRIS_CLARO,
                   strokeColor=col if activo else LINEA, strokeWidth=0.8))
        d.add(String(i * seg + seg / 2, 0, n, textAnchor="middle", fontSize=7.5,
                     fontName="Helvetica-Bold" if activo else "Helvetica",
                     fillColor=colors.black if activo else GRIS))
    return d

DESFAVORABLES = {"Desempleado", "Empleado_Informal"}
CLASE_TEXTO = {"Desempleado": "desempleo", "Empleado": "empleo",
               "Empleado_Formal": "empleo formal", "Empleado_Informal": "empleo informal"}
PARES_ETAPA = {"E1": ("Desempleado", "Empleado"), "E2": ("Empleado_Formal", "Empleado_Informal")}


def _polos(etapa: str, sentido: str) -> tuple[str, str]:
    par = PARES_ETAPA.get(etapa, ("", ""))
    m = re.search(r"hacia\s+(\w+)", sentido or "")
    pos = m.group(1) if m else par[1]
    neg = par[0] if pos == par[1] else par[1]
    return pos, neg


def grafico_shap(factores: list[dict], etapa: str, sentido: str, ancho: float = ANCHO) -> Drawing:
    n = len(factores)
    fila = 20
    alto = n * fila + 24
    d = Drawing(ancho, alto)
    col_txt = 62 * mm
    zona = ancho - col_txt - 4 * mm
    cx = col_txt + zona / 2
    m = max((abs(f["shap"]) for f in factores), default=1) or 1
    esc = (zona / 2 - 4) / m
    d.add(Line(cx, 14, cx, alto - 4, strokeColor=GRIS, strokeWidth=0.6))
    for i, f in enumerate(factores):
        y = alto - 18 - i * fila
        w = f["shap"] * esc
        col = GRIS if f["shap"] == 0 else (ROJO if f["empuja_hacia"] in DESFAVORABLES else VERDE)
        x0 = cx if w >= 0 else cx + w
        d.add(Rect(x0, y, max(abs(w), 0.8), 11, fillColor=col, strokeColor=None))
        d.add(String(col_txt - 4, y + 2.5, _recortar(f["nombre"], 34), textAnchor="end", fontSize=8,
                     fontName="Helvetica-Bold"))
    pos, neg = _polos(etapa, sentido)
    d.add(String(cx + zona / 4, 2, f"hacia {CLASE_TEXTO.get(pos, pos)} →", textAnchor="middle", fontSize=7,
                 fontName="Helvetica", fillColor=ROJO if pos in DESFAVORABLES else VERDE))
    d.add(String(cx - zona / 4, 2, f"← hacia {CLASE_TEXTO.get(neg, neg)}", textAnchor="middle", fontSize=7,
                 fontName="Helvetica", fillColor=ROJO if neg in DESFAVORABLES else VERDE))
    return d

def _recortar(t: str, n: int) -> str:
    return t if len(t) <= n else t[: n - 1] + "…"


def grafico_areas(areas: list[dict], ancho: float = ANCHO) -> Drawing:
    fila = 17
    alto = max(len(areas), 1) * fila + 4
    d = Drawing(ancho, alto)
    m = max((a["cantidad"] for a in areas), default=1)
    col_txt = 70 * mm
    zona = ancho - col_txt - 14 * mm
    for i, a in enumerate(areas):
        y = alto - 15 - i * fila
        w = zona * a["cantidad"] / m
        d.add(String(col_txt - 4, y + 2.5, _recortar(a["area"], 40), textAnchor="end", fontSize=8, fontName="Helvetica"))
        d.add(Rect(col_txt, y, w, 10, fillColor=AZUL, strokeColor=None))
        d.add(String(col_txt + w + 4, y + 2.5, str(a["cantidad"]), fontSize=8, fontName="Helvetica-Bold"))
    return d


def qr_imagen(url: str, lado: float = 26 * mm) -> Image:
    buf = io.BytesIO()
    qrcode.make(url, box_size=6, border=1).save(buf, format="PNG")
    buf.seek(0)
    return Image(buf, lado, lado)


def _fecha_lima(dt: datetime) -> str:
    return (dt.astimezone(timezone.utc) - timedelta(hours=5)).strftime("%d/%m/%Y %H:%M")


def _tabla_perfil(snapshot: dict) -> Table:
    celdas = []
    for c in ORDEN:
        if c in snapshot:
            celdas.append([_p(NOMBRES[c], CELDA_K), _p(_esc(_valor_legible(c, snapshot[c])), CELDA_V)])
    filas = []
    for i in range(0, len(celdas), 2):
        izq = celdas[i]
        der = celdas[i + 1] if i + 1 < len(celdas) else ["", ""]
        filas.append([izq[0], izq[1], der[0], der[1]])
    t = Table(filas, colWidths=[ANCHO * 0.20, ANCHO * 0.30, ANCHO * 0.20, ANCHO * 0.30])
    t.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"), ("BOX", (0, 0), (-1, -1), 0.6, LINEA),
        ("LINEBELOW", (0, 0), (-1, -2), 0.4, LINEA), ("BACKGROUND", (0, 0), (0, -1), GRIS_CLARO),
        ("BACKGROUND", (2, 0), (2, -1), GRIS_CLARO), ("TOPPADDING", (0, 0), (-1, -1), 4),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 4)]))
    return t


def _bloque_resultado(pred: dict) -> Table:
    n = pred["niveles_riesgo"]
    des, form = n["desempleo"], n["formalidad"]
    izq = [_p("Resultado orientativo del modelo", PEQ), Spacer(1, 2), _p(_esc(pred["clase_legible"]), CLASE)]
    def col(titulo, nivel, paleta, lectura):
        return [_p(f"<b>{titulo}</b>", TXT), medidor(nivel, paleta, 70 * mm), _p(_esc(lectura), PEQ)]
    c1 = col("Riesgo de desempleo", des["nivel"], COLOR_NIVEL, des["lectura"])
    c2 = col("Probabilidad de empleo formal", form["nivel"], COLOR_NIVEL_FORMAL, form["lectura"])
    t = Table([[izq, "", ""], [c1, "", c2]], colWidths=[ANCHO * 0.5, 0, ANCHO * 0.5])
    t.setStyle(TableStyle([("SPAN", (0, 0), (2, 0)), ("BOX", (0, 0), (-1, -1), 0.8, AZUL),
                           ("BACKGROUND", (0, 0), (-1, 0), GRIS_CLARO), ("VALIGN", (0, 0), (-1, -1), "TOP"),
                           ("LEFTPADDING", (0, 0), (-1, -1), 8), ("RIGHTPADDING", (0, 0), (-1, -1), 8),
                           ("TOPPADDING", (0, 0), (-1, -1), 6), ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]))
    return t


def grafico_areas_empleo(areas: list[dict], ancho: float = ANCHO) -> Drawing:
    """Barras horizontales: % de empleo formal entre migrantes con formación similar."""
    fila = 19
    alto = max(len(areas), 1) * fila + 4
    d = Drawing(ancho, alto)
    col_txt = 72 * mm
    zona = ancho - col_txt - 26 * mm
    m = max((a["pct_formal"] for a in areas), default=1) or 1
    for i, a in enumerate(areas):
        y = alto - 16 - i * fila
        w = zona * a["pct_formal"] / m
        d.add(String(col_txt - 4, y + 2.5, _recortar(a["nombre"], 40), textAnchor="end", fontSize=8, fontName="Helvetica"))
        d.add(Rect(col_txt, y, max(w, 1), 11, fillColor=VERDE, strokeColor=None))
        d.add(String(col_txt + w + 4, y + 2.5, f"{round(a['pct_formal'] * 100)} % formal", fontSize=8,
                     fontName="Helvetica-Bold"))
    return d


def _recomendaciones(recs: list[dict]) -> list:
    por_area: dict[str, list[dict]] = {}
    for r in recs:
        por_area.setdefault(r["area"], []).append(r)
    out = []
    for area, items in por_area.items():
        bloque = [_p(f"<b>{_esc(area)}</b>", ParagraphStyle("a", parent=TXT, textColor=AZUL, spaceBefore=6, spaceAfter=2))]
        for r in items:
            bloque.append(Paragraph(f"{r['orden']}. {_esc(r['texto'])}",
                                    ParagraphStyle("r", parent=TXT, leftIndent=14, firstLineIndent=-10, spaceAfter=2)))
        out.append(KeepTogether(bloque))
    return out


def _caja_verificacion(codigo: str, url: str, codigo_perfil: str, pred_id: str) -> Table:
    texto = [
        _p("<b>Verificación de autenticidad</b>", TXT),
        _p(f"Código de perfil: <b>{_esc(codigo_perfil)}</b> (el mismo que le entregó la institución).", PEQ),
        _p(f"Código de verificación: <font name='Courier-Bold' size='11'>{codigo}</font>", TXT),
        _p(f"Escanee el QR o ingrese a <b>{_esc(url.split('/verificar/')[0])}/verificar</b> y escriba el código de "
           f"perfil y el código de verificación para comprobar que este documento fue emitido por EmpleoIA Migrante. "
           f"La verificación solo muestra fecha, resultado e institución; no revela datos personales.", PEQ),
    ]
    t = Table([[qr_imagen(url), texto]], colWidths=[30 * mm, ANCHO - 30 * mm])
    t.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.8, AZUL), ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                           ("LEFTPADDING", (0, 0), (-1, -1), 6), ("TOPPADDING", (0, 0), (-1, -1), 5),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 5)]))
    return t


def construir_pdf(pred: dict, snapshot: dict, codigo: str, url_verificacion: str) -> bytes:
    """pred = PrediccionOut.model_dump(); snapshot = Prediccion.inputs_snapshot."""
    buf = io.BytesIO()
    fecha = pred["fecha_prediccion"]
    cod_perfil = pred["codigo_identificador"]

    def pie(canvas, doc):
        canvas.saveState()
        canvas.setStrokeColor(LINEA)
        canvas.line(15 * mm, 14 * mm, A4[0] - 15 * mm, 14 * mm)
        canvas.setFont("Helvetica", 7.5)
        canvas.setFillColor(GRIS)
        canvas.drawString(15 * mm, 9.5 * mm, f"Perfil {cod_perfil}  ·  Verificación {codigo}")
        canvas.drawRightString(A4[0] - 15 * mm, 9.5 * mm, f"Página {doc.page}")
        canvas.restoreState()

    def cabecera(canvas, doc):
        canvas.saveState()
        canvas.setFillColor(AZUL)
        canvas.rect(0, A4[1] - 22 * mm, A4[0], 22 * mm, stroke=0, fill=1)
        canvas.setFillColor(colors.white)
        canvas.setFont("Helvetica-Bold", 15)
        canvas.drawString(15 * mm, A4[1] - 11 * mm, "EmpleoIA Migrante")
        canvas.setFont("Helvetica", 9)
        canvas.drawString(15 * mm, A4[1] - 17 * mm, "Informe individual de orientación laboral")
        canvas.setFont("Helvetica", 8.5)
        canvas.drawRightString(A4[0] - 15 * mm, A4[1] - 10 * mm, f"Perfil: {cod_perfil}")
        canvas.drawRightString(A4[0] - 15 * mm, A4[1] - 15 * mm, f"Emitido: {_fecha_lima(fecha)} (hora de Lima)")
        canvas.drawRightString(A4[0] - 15 * mm, A4[1] - 20 * mm, f"Modelo {pred['version_modelo']}")
        canvas.restoreState()
        pie(canvas, doc)

    doc = BaseDocTemplate(buf, pagesize=A4, title=f"Informe {cod_perfil}", author="EmpleoIA Migrante",
                          leftMargin=15 * mm, rightMargin=15 * mm, topMargin=28 * mm, bottomMargin=18 * mm)
    doc.addPageTemplates([PageTemplate(id="p", frames=[Frame(15 * mm, 18 * mm, ANCHO, A4[1] - 46 * mm, id="f",
                                                              leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)],
                                       onPage=cabecera)])
    s = []
    s += [_bloque_resultado(pred), Spacer(1, 4)]
    adv = Table([[_p("<b>Importante.</b> " + _esc(pred["advertencia"]), PEQ)]], colWidths=[ANCHO])
    adv.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.6, AMBAR), ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#FFF8E5")),
                             ("LEFTPADDING", (0, 0), (-1, -1), 8), ("TOPPADDING", (0, 0), (-1, -1), 6),
                             ("BOTTOMPADDING", (0, 0), (-1, -1), 6)]))
    s += [adv, Spacer(1, 6)]
    s += [_p("Datos del perfil utilizados en la predicción", H2), _tabla_perfil(snapshot)]
    s += [_p("Factores que más influyeron en el resultado", H2),
          _p(_esc(pred["sentido_shap"]), PEQ), Spacer(1, 4)]
    s += [grafico_shap(pred["factores"], pred["etapa_explicada"], pred["sentido_shap"]), Spacer(1, 3)]
    filas = [[_p(_esc(f["nombre"]), CELDA_K), _p(_esc(f["etiqueta"]), TXT), _p(_esc(CLASE_TEXTO.get(f["empuja_hacia"], str(f["empuja_hacia"]))), PEQ)]
             for f in pred["factores"]]
    tf = Table([[_p("Variable", CELDA_K), _p("Valor del perfil", CELDA_K), _p("Efecto", CELDA_K)]] + filas,
               colWidths=[ANCHO * 0.34, ANCHO * 0.33, ANCHO * 0.33])
    tf.setStyle(TableStyle([("LINEBELOW", (0, 0), (-1, -1), 0.4, LINEA), ("BACKGROUND", (0, 0), (-1, 0), GRIS_CLARO),
                            ("VALIGN", (0, 0), (-1, -1), "TOP")]))
    s += [tf]
    ae = pred.get("areas_empleo")
    if ae and ae.get("areas"):
        s += [KeepTogether([_p("Áreas de empleo sugeridas", H2),
                            _p(f"Según migrantes con formación similar a la suya ({_esc(ae['descripcion_formacion'])}; "
                               f"{ae['casos_referencia']} casos de referencia). Cada barra muestra qué porcentaje de ellos tiene empleo formal en esa área.", PEQ), Spacer(1, 4),
                            grafico_areas_empleo(ae["areas"]), Spacer(1, 3), _p(_esc(ae["nota"]), PEQ)])]
    if pred["areas_recomendadas"]:
        s += [KeepTogether([_p("Áreas recomendadas de orientación", H2),
                            _p("Cantidad de recomendaciones por área.", PEQ), Spacer(1, 3),
                            grafico_areas(pred["areas_recomendadas"])])]
    s += [_p("Recomendaciones personalizadas", H2)] + _recomendaciones(pred["recomendaciones"])
    s += [Spacer(1, 10)]
    s += [KeepTogether([_caja_verificacion(codigo, url_verificacion, cod_perfil, str(pred["id"]))])]
    doc.build(s)
    return buf.getvalue()