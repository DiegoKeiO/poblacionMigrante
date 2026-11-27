import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.api.v1.historial import filtros_historial
from app.core.deps import get_db, require_role
from app.models.usuario import Usuario
from app.repositories.historial_repo import FiltrosHistorial
from app.schemas.admin import AdminEstadisticasOut
from app.services import admin_service

router = APIRouter(prefix="/admin", tags=["administrador"])

administrador = require_role("administrador")


def filtros_admin(
    base: FiltrosHistorial = Depends(filtros_historial),
    trabajador_id: uuid.UUID | None = Query(None, description="Solo los perfiles registrados por este trabajador"),
) -> FiltrosHistorial:
    base.trabajador_id = trabajador_id
    return base


@router.get("/estadisticas", response_model=AdminEstadisticasOut)
def estadisticas(f: FiltrosHistorial = Depends(filtros_admin), db: Session = Depends(get_db),
                 admin: Usuario = Depends(administrador)):
    return admin_service.estadisticas(db, admin, f)


@router.get("/estadisticas/exportar")
def exportar(formato: str = Query("csv", pattern="^(csv|pdf)$"), f: FiltrosHistorial = Depends(filtros_admin),
             db: Session = Depends(get_db), admin: Usuario = Depends(administrador)):
    sello = datetime.now().strftime("%Y%m%d")
    if formato == "pdf":
        contenido, tipo = admin_service.exportar_pdf(db, admin, f), "application/pdf"
    else:
        contenido, tipo = admin_service.exportar_csv(db, admin, f), "text/csv; charset=utf-8"
    return Response(content=contenido, media_type=tipo,
                    headers={"Content-Disposition": f'attachment; filename="consolidado_{sello}.{formato}"'})