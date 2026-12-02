from sqlalchemy.orm import Session

from app.core.catalogos import ETIQUETAS
from app.core.exceptions import AppError
from app.models.usuario import Usuario
from app.repositories import historial_repo
from app.repositories.historial_repo import FiltrosHistorial
from app.schemas.historial import (
    ActividadMes,
    EstadisticasOut,
    HistorialItemOut,
    HistorialListOut,
    ItemDistribucion,
    ResumenOut,
)
from app.services.prediccion_service import CLASES_LEGIBLES

# Orden fijo de las categorías, para que el frontend reciba siempre las mismas barras (con 0 si no hay).
ORDEN_RESULTADO = [(k, v) for k, v in CLASES_LEGIBLES.items()]
ORDEN_NIVEL = [("Bajo", "Bajo"), ("Medio", "Medio"), ("Alto", "Alto")]
ORDEN_EDAD = [(g, g) for g in ("14-17", "18-29", "30-44", "45-59", "60+")]


def _validar(f: FiltrosHistorial) -> None:
    if f.fecha_desde and f.fecha_hasta and f.fecha_desde > f.fecha_hasta:
        raise AppError(422, "La fecha 'desde' no puede ser posterior a la fecha 'hasta'.")


def _distribucion(conteos: dict, orden: list[tuple[str, str]], total: int) -> list[ItemDistribucion]:
    items = []
    for clave, etiqueta in orden:
        n = int(conteos.get(clave, 0))
        items.append(ItemDistribucion(clave=clave, etiqueta=etiqueta, cantidad=n,
                                      porcentaje=round(100 * n / total, 1) if total else 0.0))
    return items


def _orden_desde_etiquetas(campo: str) -> list[tuple[str, str]]:
    return list(ETIQUETAS[campo].items())


def listar(db: Session, usuario: Usuario, f: FiltrosHistorial, page: int, page_size: int) -> HistorialListOut:
    _validar(f)
    filas, total = historial_repo.listar(db, usuario.institucion_id, usuario.id, f, page, page_size)
    items = [
        HistorialItemOut(
            perfil_id=r["perfil_id"],
            codigo_identificador=r["codigo_identificador"],
            prediccion_id=r["prediccion_id"],
            fecha_ultima_evaluacion=r["fecha_prediccion"],
            n_evaluaciones=r["n_eval"],
            clase=r["clase_predicha"],
            clase_legible=CLASES_LEGIBLES.get(r["clase_predicha"], r["clase_predicha"]),
            nivel_riesgo_desempleo=r["nivel_riesgo_desempleo"],
            nivel_prob_formalidad=r["nivel_prob_formalidad"],
            sexo=r["sexo"],
            sexo_etiqueta=ETIQUETAS["sexo"].get(r["sexo"]) if r["sexo"] else None,
            edad=r["edad"],
            nacionalidad=r["nacionalidad"],
            nacionalidad_etiqueta=ETIQUETAS["nacionalidad"].get(r["nacionalidad"]) if r["nacionalidad"] else None,
            condicion_laboral_actual=r["condicion_laboral_actual"],
        )
        for r in filas
    ]
    return HistorialListOut(items=items, total=total, page=page, page_size=page_size)


def estadisticas(db: Session, usuario: Usuario, f: FiltrosHistorial) -> EstadisticasOut:
    return construir_estadisticas(db, usuario.institucion_id, usuario.id, f)


def construir_estadisticas(db: Session, institucion_id, usuario_id, f: FiltrosHistorial) -> EstadisticasOut:
    _validar(f)
    d = historial_repo.estadisticas(db, institucion_id, usuario_id, f)
    total = d["total_filtrado"]

    areas = [
        ItemDistribucion(clave=a, etiqueta=a, cantidad=n, porcentaje=round(100 * n / total, 1) if total else 0.0)
        for a, n in d["areas"]
    ]
    return EstadisticasOut(
        resumen=ResumenOut(**d["resumen"]),
        total_filtrado=total,
        por_resultado=_distribucion(d["por_resultado"], ORDEN_RESULTADO, total),
        por_nivel_desempleo=_distribucion(d["por_nivel_desempleo"], ORDEN_NIVEL, total),
        por_nivel_formalidad=_distribucion(d["por_nivel_formalidad"], ORDEN_NIVEL, total),
        por_sexo=_distribucion(d["por_sexo"], _orden_desde_etiquetas("sexo"), total),
        por_nacionalidad=_distribucion(d["por_nacionalidad"], _orden_desde_etiquetas("nacionalidad"), total),
        por_edad=_distribucion(d["por_edad"], ORDEN_EDAD, total),
        areas_recomendadas=areas,
        actividad_mensual=[ActividadMes(mes=m, cantidad=d["actividad"].get(m, 0)) for m in d["meses"]],
    )