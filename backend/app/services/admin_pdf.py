from __future__ import annotations

import io
from datetime import datetime, timedelta, timezone

from reportlab.graphics.shapes import Drawing, Rect, String
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.platypus import BaseDocTemplate, Frame, KeepTogether, PageTemplate, Spacer, Table, TableStyle

from app.services.pdf_service import (ANCHO, AMBAR, AZUL, COLOR_NIVEL, COLOR_NIVEL_FORMAL, GRIS, GRIS_CLARO, H2, LINEA,
                                      PEQ, ROJO, TXT, VERDE, CELDA_K, _esc, _p, _recortar)

COLOR_RESULTADO = {"Desempleado": ROJO, "Empleado_Informal": AMBAR, "Empleado_Formal": VERDE}


def _distribucion(items: list[dict], color_por_clave: dict | None = None, defecto=AZUL) -> Drawing:
    fila = 17
    d = Drawing(ANCHO, max(len(items), 1) * fila + 4)
    col_txt, zona = 50 * mm, ANCHO - 50 * mm - 34 * mm
    m = max((i["cantidad"] for i in items), default=0) or 1
    for k, it in enumerate(items):
        y = d.height - 15 - k * fila
        w = zona * it["cantidad"] / m
        d.add(String(col_txt - 4, y + 2.5, _recortar(it["etiqueta"], 30), textAnchor="end", fontSize=8, fontName="Helvetica"))
        d.add(Rect(col_txt, y, max(w, 0.8), 10, fillColor=(color_por_clave or {}).get(it["clave"], defecto), strokeColor=None))
        d.add(String(col_txt + w + 4, y + 2.5, f"{it['cantidad']}  ({it['porcentaje']:.1f} %)", fontSize=8,
                     fontName="Helvetica-Bold"))
    return d


def _actividad(meses: list[dict]) -> Drawing:
    alto, base_y = 70, 14
    d = Drawing(ANCHO, alto + 16)
    m = max((x["cantidad"] for x in meses), default=0) or 1
    paso = ANCHO / max(len(meses), 1)
    for i, x in enumerate(meses):
        h = (alto - 14) * x["cantidad"] / m
        d.add(Rect(i * paso + 4, base_y, paso - 8, max(h, 0.8), fillColor=AZUL, strokeColor=None))
        d.add(String(i * paso + paso / 2, base_y + h + 3, str(x["cantidad"]), textAnchor="middle", fontSize=7, fontName="Helvetica"))
        d.add(String(i * paso + paso / 2, 3, x["mes"][2:], textAnchor="middle", fontSize=6.5, fontName="Helvetica", fillColor=GRIS))
    return d


def _tiles(r: dict) -> Table:
    datos = [("Perfiles registrados", r["perfiles_registrados"]), ("Perfiles evaluados", r["perfiles_evaluados"]),
             ("Evaluaciones realizadas", r["evaluaciones_realizadas"]), ("Pendientes de evaluar", r["pendientes_de_evaluar"])]
    celdas = [[_p(f"<font size=17 color='#1F3A5F'><b>{v}</b></font>", TXT), ] for _, v in datos]
    t = Table([[ [_p(f"<font size=17 color='#1F3A5F'><b>{v}</b></font>", TXT), _p(k, CELDA_K)] for k, v in datos]],
              colWidths=[ANCHO / 4] * 4)
    t.setStyle(TableStyle([("BOX", (0, 0), (-1, -1), 0.6, LINEA), ("INNERGRID", (0, 0), (-1, -1), 0.4, LINEA),
                           ("BACKGROUND", (0, 0), (-1, -1), GRIS_CLARO), ("TOPPADDING", (0, 0), (-1, -1), 8),
                           ("BOTTOMPADDING", (0, 0), (-1, -1), 8)]))
    return t


def construir_informe(stats: dict, filtros: list[str], institucion: str, generado: datetime) -> bytes:
    buf = io.BytesIO()
    lima = (generado.astimezone(timezone.utc) - timedelta(hours=5)).strftime("%d/%m/%Y %H:%M")

    def hoja(c, doc):
        c.saveState()
        c.setFillColor(AZUL)
        c.rect(0, A4[1] - 22 * mm, A4[0], 22 * mm, stroke=0, fill=1)
        c.setFillColor(colors.white)
        c.setFont("Helvetica-Bold", 15)
        c.drawString(15 * mm, A4[1] - 11 * mm, "EmpleoIA Migrante")
        c.setFont("Helvetica", 9)
        c.drawString(15 * mm, A4[1] - 17 * mm, "Informe consolidado de la institución")
        c.setFont("Helvetica", 8.5)
        c.drawRightString(A4[0] - 15 * mm, A4[1] - 11 * mm, _recortar(institucion, 50))
        c.drawRightString(A4[0] - 15 * mm, A4[1] - 17 * mm, f"Emitido: {lima} (hora de Lima)")
        c.setStrokeColor(LINEA)
        c.setFillColor(GRIS)
        c.line(15 * mm, 14 * mm, A4[0] - 15 * mm, 14 * mm)
        c.setFont("Helvetica", 7.5)
        c.drawString(15 * mm, 9.5 * mm, "Datos agregados: no contiene nombres ni identificadores de migrantes.")
        c.drawRightString(A4[0] - 15 * mm, 9.5 * mm, f"Página {doc.page}")
        c.restoreState()

    doc = BaseDocTemplate(buf, pagesize=A4, title="Informe consolidado", author="EmpleoIA Migrante",
                          leftMargin=15 * mm, rightMargin=15 * mm, topMargin=28 * mm, bottomMargin=18 * mm)
    doc.addPageTemplates([PageTemplate(id="p", onPage=hoja, frames=[Frame(
        15 * mm, 18 * mm, ANCHO, A4[1] - 46 * mm, leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)])])

    def sec(titulo, nota, grafico):
        b = [_p(titulo, H2)]
        if nota:
            b += [_p(nota, PEQ), Spacer(1, 3)]
        return KeepTogether(b + [grafico])

    s = [_p("<b>Filtros aplicados:</b> " + (_esc("; ".join(filtros)) if filtros else "ninguno (toda la institución)"), PEQ),
         Spacer(1, 6), _tiles(stats["resumen"]), Spacer(1, 4),
         _p(f"Las distribuciones siguientes consideran <b>{stats['total_filtrado']}</b> perfiles evaluados "
            f"(se cuenta la última evaluación de cada perfil).", PEQ)]
    s += [sec("Resultado del modelo", None, _distribucion(stats["por_resultado"], COLOR_RESULTADO)),
          sec("Riesgo de desempleo", "Alto = mayor riesgo de estar desempleado(a).",
              _distribucion(stats["por_nivel_desempleo"], COLOR_NIVEL)),
          sec("Probabilidad de empleo formal", "Alto = mayor probabilidad de que el empleo sea formal.",
              _distribucion(stats["por_nivel_formalidad"], COLOR_NIVEL_FORMAL)),
          sec("Sexo", None, _distribucion(stats["por_sexo"])),
          sec("Nacionalidad", None, _distribucion(stats["por_nacionalidad"])),
          sec("Grupo de edad", None, _distribucion(stats["por_edad"]))]
    if stats["areas_recomendadas"]:
        s += [sec("Áreas de orientación más recomendadas", "Porcentaje de perfiles con al menos una recomendación del área.",
                  _distribucion(stats["areas_recomendadas"][:8]))]
    s += [sec("Actividad de los últimos 12 meses", "Evaluaciones realizadas por mes (sin aplicar filtros).",
              _actividad(stats["actividad_mensual"]))]
    if stats.get("por_trabajador"):
        filas = [[_p("Trabajador(a)", CELDA_K), _p("Perfiles evaluados", CELDA_K)]] + \
                [[_p(_esc(t["nombre"]), TXT), _p(str(t["perfiles_evaluados"]), TXT)] for t in stats["por_trabajador"]]
        t = Table(filas, colWidths=[ANCHO * 0.75, ANCHO * 0.25])
        t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), GRIS_CLARO), ("LINEBELOW", (0, 0), (-1, -1), 0.4, LINEA)]))
        s += [_p("Aporte por trabajador(a)", H2), t]
    s += [Spacer(1, 10), _p("Los resultados son orientativos y provienen de un modelo estadístico; no constituyen una decisión "
                            "sobre la situación laboral o migratoria de ninguna persona.", PEQ)]
    doc.build(s)
    return buf.getvalue()