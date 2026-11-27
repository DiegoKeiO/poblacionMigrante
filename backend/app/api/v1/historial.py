from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.deps import get_db, require_role
from app.models.usuario import Usuario
from app.repositories.historial_repo import FiltrosHistorial
from app.schemas.historial import EstadisticasOut, HistorialListOut
from app.services import historial_service

router = APIRouter(tags=["historial"])

trabajador = require_role("trabajador")


def filtros_historial(
    fecha_desde: date | None = Query(None, description="Última evaluación desde (YYYY-MM-DD, hora de Lima)"),
    fecha_hasta: date | None = Query(None, description="Última evaluación hasta (YYYY-MM-DD, incluida)"),
    resultado: str | None = Query(None, pattern="^(Desempleado|Empleado_Formal|Empleado_Informal)$"),
    nacionalidad: str | None = Query(None, pattern="^[234]$", description="Código: 2, 3 o 4"),
    sexo: str | None = Query(None, pattern="^[12]$", description="Código: 1 o 2"),
    q: str | None = Query(None, max_length=30, description="Buscar por código identificador"),
) -> FiltrosHistorial:
    return FiltrosHistorial(fecha_desde, fecha_hasta, resultado, nacionalidad, sexo, q)


@router.get("/historial", response_model=HistorialListOut)
def historial(
    filtros: FiltrosHistorial = Depends(filtros_historial),
    page: int = Query(1, ge=1),
    page_size: int = Query(20, ge=1, le=100),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(trabajador),
):
    """Perfiles evaluados por el trabajador, con su última predicción (más reciente primero)."""
    return historial_service.listar(db, usuario, filtros, page, page_size)


@router.get("/estadisticas", response_model=EstadisticasOut)
def estadisticas(
    filtros: FiltrosHistorial = Depends(filtros_historial),
    db: Session = Depends(get_db),
    usuario: Usuario = Depends(trabajador),
):
    """Estadísticas descriptivas de las evaluaciones del trabajador (aplican los mismos filtros del historial)."""
    return historial_service.estadisticas(db, usuario, filtros)