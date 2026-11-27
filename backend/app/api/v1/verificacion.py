import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.deps import get_db
from app.models.prediccion import Prediccion
from app.services.prediccion_service import CLASES_LEGIBLES
from app.services.verificacion import es_valido

router = APIRouter(tags=["verificacion"])


@router.get("/verificar/{prediccion_id}")
def verificar(prediccion_id: uuid.UUID, codigo: str, db: Session = Depends(get_db)):
    p = db.get(Prediccion, prediccion_id)
    if p is None or not es_valido(codigo, p.id, p.fecha_prediccion, p.clase_predicha):
        return {"valido": False}
    return {
        "valido": True,
        "fecha": p.fecha_prediccion.isoformat(),
        "resultado": CLASES_LEGIBLES.get(p.clase_predicha, p.clase_predicha),
        "codigo_perfil": p.perfil.codigo_identificador,
        "version_modelo": p.version_modelo.codigo_version,
    }