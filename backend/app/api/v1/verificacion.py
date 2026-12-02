import uuid
from datetime import datetime

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.deps import get_db
from app.services import verificacion

router = APIRouter(tags=["verificacion"])


class VerificacionOut(BaseModel):
    valido: bool
    fecha: datetime | None = None
    resultado: str | None = None
    codigo_perfil: str | None = None
    version_modelo: str | None = None
    institucion: str | None = None
    hay_evaluacion_posterior: bool | None = None


@router.get("/verificar", response_model=VerificacionOut, response_model_exclude_none=True)
def verificar_por_codigos(
    perfil: str = Query(..., max_length=30, description="Código de perfil impreso en el informe (MIG-…)"),
    codigo: str = Query(..., max_length=20, description="Código de verificación (XXXX-XXXX-XXXX)"),
    db: Session = Depends(get_db),
):
    """Público: verificación manual con los dos códigos del informe."""
    return verificacion.por_codigos(db, perfil, codigo)


@router.get("/verificar/{prediccion_id}", response_model=VerificacionOut, response_model_exclude_none=True)
def verificar(prediccion_id: uuid.UUID, codigo: str = Query(..., max_length=20), db: Session = Depends(get_db)):
    """Público: verificación desde el QR del informe."""
    return verificacion.por_enlace(db, prediccion_id, codigo)