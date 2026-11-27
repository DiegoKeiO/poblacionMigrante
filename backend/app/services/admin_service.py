import csv
import io
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.catalogos import ETIQUETAS
from app.models.usuario import Usuario
from app.repositories import historial_repo
from app.repositories.historial_repo import LIMA, FiltrosHistorial
from app.schemas.admin import AdminEstadisticasOut, TrabajadorResumenOut
from app.services import historial_service
from app.services.admin_pdf import construir_informe
from app.services.prediccion_service import CLASES_LEGIBLES


def estadisticas(db: Session, admin: Usuario, f: FiltrosHistorial) -> AdminEstadisticasOut:
    base = historial_service.construir_estadisticas(db, admin.institucion_id, None, f)
    filas = historial_repo.por_trabajador(db, admin.institucion_id, f)
    return AdminEstadisticasOut(
        **base.model_dump(),
        por_trabajador=[TrabajadorResumenOut(usuario_id=i, nombre=n, perfiles_evaluados=c) for i, n, c in filas],
    )


def _grupo_edad(e) -> str:
    if e is None:
        return ""
    return "14-17" if e < 18 else "18-29" if e < 30 else "30-44" if e < 45 else "45-59" if e < 60 else "60+"


def exportar_csv(db: Session, admin: Usuario, f: FiltrosHistorial) -> bytes:
    historial_service._validar(f)
    filas = historial_repo.registros_anonimos(db, admin.institucion_id, f)
    buf = io.StringIO()
    w = csv.writer(buf)
    w.writerow(["mes_ultima_evaluacion", "sexo", "grupo_edad", "nacionalidad", "resultado",
                "nivel_riesgo_desempleo", "nivel_prob_formalidad", "veces_evaluado"])
    for r in filas:
        w.writerow([
            r["fecha_prediccion"].astimezone(LIMA).strftime("%Y-%m"),
            ETIQUETAS["sexo"].get(r["sexo"], ""), _grupo_edad(r["edad"]),
            ETIQUETAS["nacionalidad"].get(r["nacionalidad"], ""),
            CLASES_LEGIBLES.get(r["clase_predicha"], r["clase_predicha"]),
            r["nivel_riesgo_desempleo"], r["nivel_prob_formalidad"], r["n_eval"],
        ])
    return ("" + buf.getvalue()).encode("utf-8")


def _describir_filtros(f: FiltrosHistorial) -> list[str]:
    out = []
    if f.fecha_desde:
        out.append(f"desde {f.fecha_desde:%d/%m/%Y}")
    if f.fecha_hasta:
        out.append(f"hasta {f.fecha_hasta:%d/%m/%Y}")
    if f.resultado:
        out.append("resultado: " + CLASES_LEGIBLES.get(f.resultado, f.resultado))
    if f.sexo:
        out.append("sexo: " + ETIQUETAS["sexo"].get(f.sexo, f.sexo))
    if f.nacionalidad:
        out.append("nacionalidad: " + ETIQUETAS["nacionalidad"].get(f.nacionalidad, f.nacionalidad))
    if f.trabajador_id:
        out.append("un(a) trabajador(a) específico(a)")
    return out


def exportar_pdf(db: Session, admin: Usuario, f: FiltrosHistorial) -> bytes:
    stats = estadisticas(db, admin, f).model_dump()
    return construir_informe(stats, _describir_filtros(f), admin.institucion.nombre, datetime.now(timezone.utc))